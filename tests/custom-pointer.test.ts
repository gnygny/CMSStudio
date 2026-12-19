import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  CUSTOM_POINTER_PARTICLE_EFFECTS,
  CUSTOM_POINTER_PRESETS,
  CUSTOM_POINTER_SHAPES,
  DEFAULT_CUSTOM_POINTER_CONFIG,
  buildCustomPointerStaticCss,
  buildCustomPointerStaticJs,
  buildPointerSvgInner,
  computeTrailItemOpacity,
  computeTrailItemScale,
  hexToRgba,
  normalizeCustomPointerConfig,
} from '../src/utils/customPointer';
import { analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import { buildStaticSiteZip } from '../server/exporter';
import { FlatFileCmsStore } from '../server/storage';

test('catalog defines exactly 20 unique particle effects and 10 pointer shapes', () => {
  assert.equal(CUSTOM_POINTER_PARTICLE_EFFECTS.length, 20);
  const effectIds = new Set(CUSTOM_POINTER_PARTICLE_EFFECTS.map((e) => e.id));
  assert.equal(effectIds.size, 20);
  for (const eff of CUSTOM_POINTER_PARTICLE_EFFECTS) {
    assert.ok(eff.palette.length >= 3, `Effect ${eff.id} should define a rich palette`);
  }

  assert.equal(CUSTOM_POINTER_SHAPES.length, 10);
  const shapeIds = new Set(CUSTOM_POINTER_SHAPES.map((s) => s.id));
  const requiredShapes = [
    'arrow',
    'circle',
    'square',
    'triangle',
    'ring',
    'diamond',
    'crosshair',
    'star',
    'hexagon',
    'chevron',
  ] as const;
  for (const req of requiredShapes) {
    assert.ok(shapeIds.has(req), `Missing expected pointer shape: ${req}`);
    const svg = buildPointerSvgInner(req, hexToRgba('#2563eb', 0), '#0f172a', 2);
    assert.ok(svg.includes('rgba(37,99,235,0.000)') || svg.includes('stroke="#0f172a"'));
  }
  assert.ok(CUSTOM_POINTER_PRESETS.length >= 6);
});

test('normalizeCustomPointerConfig clamps bounds, sanitizes colors, and preserves touchscreen options', () => {
  const cfg = normalizeCustomPointerConfig({
    enabled: true,
    shape: 'triangle',
    sizePx: 999,
    fillColor: 'javascript:alert(1)',
    fillOpacity: -40,
    strokeColor: '#00ff88',
    strokeOpacity: 180,
    strokeWidth: 99,
    pointerOpacity: 2,
    hoverScale: 9,
    clickScale: 0.1,
    smoothness: 150,
    trail: {
      enabled: true,
      count: 100,
      opacityStart: 120,
      opacityEnd: -10,
      fadeCurve: 'exponential',
      sizeScaleEnd: 5,
      lag: 2,
      shapeMode: 'triangle',
      colorMode: 'rainbow',
      customColor: 'bad',
    },
    particles: {
      effect: 'cosmic-comet',
      count: 50,
      opacity: 200,
      size: 99,
      speed: 20,
      lifetimeMs: 99999,
      trigger: 'both',
      colorMode: 'palette',
      customColor: '#fff',
    },
    touchscreen: {
      enabled: false,
      mode: 'tap-ripple',
      showPointerOnTouch: false,
      rippleOnTap: true,
      spawnParticlesOnTouch: false,
      fadeOutMs: 50,
    },
  });

  assert.equal(cfg.enabled, true);
  assert.equal(cfg.shape, 'triangle');
  assert.equal(cfg.sizePx, 72);
  assert.equal(cfg.fillColor, DEFAULT_CUSTOM_POINTER_CONFIG.fillColor);
  assert.equal(cfg.fillOpacity, 0);
  assert.equal(cfg.strokeColor, '#00ff88');
  assert.equal(cfg.strokeOpacity, 100);
  assert.equal(cfg.strokeWidth, 6);
  assert.equal(cfg.pointerOpacity, 10);
  assert.equal(cfg.hoverScale, 2.4);
  assert.equal(cfg.clickScale, 0.5);
  assert.equal(cfg.smoothness, 90);
  assert.equal(cfg.trail.count, 36);
  assert.equal(cfg.trail.opacityStart, 100);
  assert.equal(cfg.trail.opacityEnd, 0);
  assert.equal(cfg.trail.sizeScaleEnd, 10);
  assert.equal(cfg.trail.lag, 0.85);
  assert.equal(cfg.particles.effect, 'cosmic-comet');
  assert.equal(cfg.particles.count, 12);
  assert.equal(cfg.particles.size, 24);
  assert.equal(cfg.particles.speed, 2.5);
  assert.equal(cfg.particles.lifetimeMs, 2200);
  assert.equal(cfg.touchscreen.enabled, false);
  assert.equal(cfg.touchscreen.fadeOutMs, 200);
});

test('trail transparency curves and scale progression decrease monotonically', () => {
  for (const curve of ['linear', 'ease-out', 'exponential'] as const) {
    const first = computeTrailItemOpacity(0, 12, 80, 10, curve);
    const mid = computeTrailItemOpacity(5, 12, 80, 10, curve);
    const last = computeTrailItemOpacity(11, 12, 80, 10, curve);
    assert.ok(Math.abs(first - 0.8) < 0.001);
    assert.ok(Math.abs(last - 0.1) < 0.001);
    assert.ok(first > mid && mid > last, `Expected monotonic fade for ${curve}`);
  }
  assert.ok(Math.abs(computeTrailItemScale(0, 10, 30) - 1) < 0.001);
  assert.ok(Math.abs(computeTrailItemScale(9, 10, 30) - 0.3) < 0.001);
});

test('custom pointer emits zero CSS and JS when disabled (tree-shaking)', () => {
  const disabled = normalizeCustomPointerConfig({ enabled: false, shape: 'arrow' });
  assert.equal(buildCustomPointerStaticCss(disabled), '');
  assert.equal(buildCustomPointerStaticJs(disabled), '');
});

test('buildStaticSiteZip tree-shakes Custom Pointer when disabled and compiles valid runtime when enabled', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-cp-test-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const disabledState = store.getState();
    disabledState.siteSettings.customPointer = normalizeCustomPointerConfig({ enabled: false });

    const manifestOff = analyzeExportFeatures(disabledState);
    assert.equal(manifestOff.hasCustomPointer, false);
    const modOff = manifestOff.modules.find((m) => m.id === 'mod-custom-pointer');
    assert.ok(modOff && modOff.included === false);

    const zipOff = await buildStaticSiteZip(disabledState);
    assert.ok(!zipOff.files['assets/style.css'].includes('vsl-custom-pointer-root'));
    assert.ok(!zipOff.files['assets/site-fx.js'].includes('vsl-custom-pointer-root'));

    // Now enable with transparent arrow, 14 trail items, bubbles particles, and touchscreen enabled
    const enabledState = store.getState();
    enabledState.siteSettings.customPointer = normalizeCustomPointerConfig({
      enabled: true,
      hideNativeCursor: true,
      shape: 'arrow',
      fillOpacity: 0,
      strokeColor: '#2563eb',
      trail: {
        ...DEFAULT_CUSTOM_POINTER_CONFIG.trail,
        enabled: true,
        count: 14,
        opacityStart: 70,
        opacityEnd: 5,
        fadeCurve: 'ease-out',
      },
      particles: {
        ...DEFAULT_CUSTOM_POINTER_CONFIG.particles,
        effect: 'bubbles',
        count: 4,
      },
      touchscreen: {
        ...DEFAULT_CUSTOM_POINTER_CONFIG.touchscreen,
        enabled: true,
        mode: 'tap-and-drag',
      },
    });

    const manifestOn = analyzeExportFeatures(enabledState);
    assert.equal(manifestOn.hasCustomPointer, true);
    const modOn = manifestOn.modules.find((m) => m.id === 'mod-custom-pointer');
    assert.ok(modOn && modOn.included === true);

    const zipOn = await buildStaticSiteZip(enabledState);
    const css = zipOn.files['assets/style.css'];
    const js = zipOn.files['assets/site-fx.js'];

    assert.ok(css.includes('#vsl-custom-pointer-root'));
    assert.match(css, /pointer-events:\s*none\s*!important/);
    assert.ok(css.includes('vsl-cp-hide-cursor'));
    assert.ok(js.includes('vsl-custom-pointer-root'));
    assert.ok(js.includes('"effect":"bubbles"'));
    assert.ok(js.includes('"count":14'));
    assert.ok(js.includes('touchstart'));

    // Verify emitted static JS parses with zero syntax errors after optimizeJs
    assert.doesNotThrow(() => new Function(js), 'Compiled assets/site-fx.js must be syntactically valid JavaScript');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
