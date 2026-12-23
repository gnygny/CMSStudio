import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  MUSIC_ANIMATOR_COMBO_PRESETS,
  MUSIC_ANIMATOR_PALETTES,
  MUSIC_ANIMATOR_VISUALS,
  MUSIC_ANIMATOR_VISUAL_IDS,
  MUSIC_ANIMATOR_VISUAL_MAP,
  computeMusicAnimatorTimelineSchedule,
  createDefaultMusicAnimatorConfig,
  createMusicAnimatorClip,
  normalizeMusicAnimatorConfig,
  renderMusicAnimatorThumbSvg,
  resolveMusicAnimatorClipAtTime,
} from '../src/utils/musicAnimatorCatalog';
import {
  createVisualRenderState,
  hexToRgb,
  renderMusicAnimatorVisual,
  type AudioFrameFeatures,
} from '../src/utils/musicAnimatorEngine';
import {
  buildMusicAnimatorStaticCss,
  buildMusicAnimatorStaticJs,
  renderMusicAnimatorStaticHtml,
} from '../src/utils/musicAnimator';
import { FlatFileCmsStore } from '../server/storage';
import { buildStaticSiteZip } from '../server/exporter';

function createMockCanvasContext() {
  let drawOps = 0;
  let textOps = 0;
  const grad = { addColorStop() {} };
  const ctx: Record<string, unknown> = {
    fillStyle: '#000',
    strokeStyle: '#fff',
    lineWidth: 1,
    globalAlpha: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    shadowBlur: 0,
    shadowColor: 'transparent',
    save() {},
    restore() {},
    clearRect() {},
    fillRect() { drawOps++; },
    strokeRect() { drawOps++; },
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    arc() {},
    ellipse() {},
    rect() {},
    stroke() { drawOps++; },
    fill() { drawOps++; },
    clip() {},
    translate() {},
    rotate() {},
    scale() {},
    setLineDash() {},
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    fillText() { textOps++; },
    strokeText() { textOps++; },
  };
  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    getDrawOps: () => drawOps,
    getTextOps: () => textOps,
  };
}

function makeSampleAudio(t = 1.5): AudioFrameFeatures {
  const bins = new Float32Array(64);
  const wave = new Float32Array(64);
  for (let i = 0; i < 64; i++) {
    bins[i] = 0.35 + 0.45 * Math.abs(Math.sin(t * 2.5 + i * 0.27));
    wave[i] = Math.sin(t * 9 + (i / 64) * Math.PI * 6) * 0.7;
  }
  return {
    time: t,
    dt: 0.016,
    sub: 0.72,
    bass: 0.81,
    lowMid: 0.56,
    mid: 0.64,
    highMid: 0.48,
    high: 0.52,
    level: 0.65,
    kick: 0.85,
    snare: 0.42,
    hat: 0.36,
    beatCount: 8,
    beatTriggered: true,
    centroid: 0.48,
    bins,
    wave,
    isLiveAudio: true,
    sourceLabel: 'Vinyl Player',
  };
}

test('Music Animator catalog defines 45 unique visuals (25 signature + 20 expanded) with zero-text SVG thumbnails', () => {
  assert.equal(MUSIC_ANIMATOR_VISUALS.length, 45);
  assert.equal(MUSIC_ANIMATOR_VISUAL_IDS.length, 45);
  assert.equal(new Set(MUSIC_ANIMATOR_VISUAL_IDS).size, 45);

  const signatureCount = MUSIC_ANIMATOR_VISUALS.filter((v) => v.group === 'signature').length;
  const expandedCount = MUSIC_ANIMATOR_VISUALS.filter((v) => v.group === 'expanded').length;
  assert.equal(signatureCount, 25);
  assert.equal(expandedCount, 20);
  assert.ok(MUSIC_ANIMATOR_PALETTES.length >= 7);
  assert.ok(MUSIC_ANIMATOR_COMBO_PRESETS.length >= 4);

  const colors = { bg: '#0b0e14', primary: '#6f87c4', secondary: '#374c7c', accent: '#e5a324' };
  for (const v of MUSIC_ANIMATOR_VISUALS) {
    assert.ok(MUSIC_ANIMATOR_VISUAL_MAP[v.id], `Missing map entry for ${v.id}`);
    const svg = renderMusicAnimatorThumbSvg(v.id, colors);
    assert.ok(svg.startsWith('<svg '), `Thumbnail for ${v.id} should be valid SVG`);
    assert.ok(svg.includes('viewBox="0 0 64 64"'), `Thumbnail for ${v.id} should be square 64x64`);
    assert.equal(/<text\b/i.test(svg), false, `Thumbnail for ${v.id} MUST NOT contain <text>`);
  }
});

test('Music Animator config normalization and timeline scheduling clamp values and resolve clips accurately', () => {
  const def = createDefaultMusicAnimatorConfig();
  assert.equal(def.activeVisualId, 'dna_helix');
  assert.ok(def.clips.length >= 3);

  const normalized = normalizeMusicAnimatorConfig({
    activeVisualId: 'unknown_id' as never,
    heightPx: 9999,
    sensitivity: 99,
    smoothing: 5,
    clips: [
      createMusicAnimatorClip('dna_helix', { durationSec: 4 }),
      createMusicAnimatorClip('radar_sweep', { durationSec: 6 }),
      createMusicAnimatorClip('orbital_globe', { durationSec: 5 }),
    ],
  });
  assert.equal(normalized.activeVisualId, 'dna_helix');
  assert.equal(normalized.heightPx, 900);
  assert.equal(normalized.sensitivity, 3.0);
  assert.ok(normalized.smoothing <= 0.94);

  const schedule = computeMusicAnimatorTimelineSchedule(normalized.clips);
  assert.equal(schedule.totalSec, 15);
  assert.equal(schedule.segments.length, 3);

  const at0 = resolveMusicAnimatorClipAtTime(normalized.clips, 1.0, true);
  assert.equal(at0.clip.visualId, 'dna_helix');
  const at5 = resolveMusicAnimatorClipAtTime(normalized.clips, 5.5, true);
  assert.equal(at5.clip.visualId, 'radar_sweep');
  const at12 = resolveMusicAnimatorClipAtTime(normalized.clips, 12.0, true);
  assert.equal(at12.clip.visualId, 'orbital_globe');
  const looped = resolveMusicAnimatorClipAtTime(normalized.clips, 16.5, true);
  assert.equal(looped.clip.visualId, 'dna_helix');
});

test('hexToRgb accurately parses 6-digit and 3-digit hex colors without truncation', () => {
  assert.deepEqual(hexToRgb('#0b0e14'), [11, 14, 20]);
  assert.deepEqual(hexToRgb('#6f87c4'), [111, 135, 196]);
  assert.deepEqual(hexToRgb('#374c7c'), [55, 76, 124]);
  assert.deepEqual(hexToRgb('#e5a324'), [229, 163, 36]);
  assert.deepEqual(hexToRgb('#f80'), [255, 136, 0]);
});

test('All 45 reactive Canvas 2D visualizations render cleanly with ZERO text calls', () => {
  const cfg = createDefaultMusicAnimatorConfig();
  const audio = makeSampleAudio(2.25);

  for (const v of MUSIC_ANIMATOR_VISUALS) {
    const mock = createMockCanvasContext();
    const state = createVisualRenderState();
    assert.doesNotThrow(() => {
      renderMusicAnimatorVisual(mock.ctx, v.id, 800, 460, audio, cfg, state, 1, 1);
      // Run a second frame to exercise stateful trails/history/ripples
      renderMusicAnimatorVisual(mock.ctx, v.id, 800, 460, makeSampleAudio(2.4), cfg, state, 1.1, 1);
    }, `Visual ${v.id} threw during render`);
    assert.ok(mock.getDrawOps() > 0, `Visual ${v.id} should produce draw operations`);
    assert.equal(mock.getTextOps(), 0, `Visual ${v.id} MUST NOT draw any text (fillText/strokeText)`);
  }
});

test('Music Animator static HTML, CSS, and strict-CSP JS runtime parse cleanly and cover all 45 visuals', () => {
  const cfg = normalizeMusicAnimatorConfig({
    fullWidth: true,
    transparentBackground: true,
    fallbackAudioUrl: '/api/media/demo-audio',
    clips: [
      createMusicAnimatorClip('dna_helix', { durationSec: 6, transition: 'slide' }),
      createMusicAnimatorClip('quantum_lattice_cube', { durationSec: 6, transition: 'iris' }),
    ],
  });

  const html = renderMusicAnimatorStaticHtml(cfg, (u) => u.replace('/api/media/', 'assets/media/'));
  assert.ok(html.includes('data-vsl-music-animator="true"'));
  assert.ok(html.includes('is-full-width'));
  assert.ok(html.includes('is-transparent'));
  assert.ok(html.includes('data-vsl-ma-canvas="true"'));
  assert.ok(html.includes('assets/media/demo-audio'));
  assert.equal(/<script\b/i.test(html), false, 'Static HTML must be strict-CSP safe with no inline <script>');

  const css = buildMusicAnimatorStaticCss();
  assert.ok(css.includes('.vsl-ma-root'));
  assert.ok(css.includes('.vsl-ma-root.is-full-width'));
  assert.ok(css.includes('.vsl-ma-root.is-transparent'));
  assert.ok(css.includes(':fullscreen'));

  const js = buildMusicAnimatorStaticJs();
  assert.ok(js.includes('__vslMusicAudioBus'));
  assert.ok(js.includes('pointerdown'));
  assert.equal(/fillText|strokeText/.test(js), false, 'Static canvas runtime MUST NOT call fillText or strokeText');
  for (const id of MUSIC_ANIMATOR_VISUAL_IDS) {
    assert.ok(js.includes(`case '${id}':`), `Static runtime missing visual case '${id}'`);
  }
  // Verify syntactically valid JavaScript
  assert.doesNotThrow(() => new Function(js), 'Static JS runtime must be valid JavaScript');
});

test('Static site exporter bundles assets/music-animator.js when used and tree-shakes it when unused', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-ma-test-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const baseState = store.getState();

    const stateWithout = structuredClone(baseState);
    stateWithout.posts = stateWithout.posts.map((p) => ({
      ...p,
      blocks: (p.blocks || []).filter((b) => b.type !== 'music_animator'),
    }));
    stateWithout.pages = stateWithout.pages.map((p) => ({
      ...p,
      blocks: (p.blocks || []).filter((b) => b.type !== 'music_animator'),
    }));
    const buildWithout = await buildStaticSiteZip(stateWithout);
    assert.equal(Boolean(buildWithout.files['assets/music-animator.js']), false);

    const stateWith = structuredClone(baseState);
    const homePage = stateWith.pages.find((p) => p.slug === 'index') || stateWith.pages[0];
    homePage.status = 'published';
    homePage.hidden = false;
    homePage.editorMode = 'blocks';
    homePage.blocks = [
      ...(homePage.blocks || []),
      {
        id: 'blk-ma-test',
        type: 'music_animator',
        data: {
          musicAnimator: createDefaultMusicAnimatorConfig(),
        },
      },
    ];
    const buildWith = await buildStaticSiteZip(stateWith);
    assert.ok(buildWith.files['assets/music-animator.js'], 'assets/music-animator.js must be bundled when used');
    assert.ok(buildWith.files['assets/style.css'].includes('.vsl-ma-root'));
    assert.ok(buildWith.files['index.html'].includes('assets/music-animator.js'));
    assert.ok(buildWith.files['index.html'].includes('data-vsl-music-animator="true"'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
