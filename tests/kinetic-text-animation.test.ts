import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KINETIC_TEXT_ANIMATIONS,
  KINETIC_TEXT_ANIMATION_MAP,
  KINETIC_COMBO_PRESETS,
  createDefaultKineticTextConfig,
  createKineticStep,
  normalizeKineticTextConfig,
  computeKineticTimelineSchedule,
  buildKineticTextShadowCss,
  sanitizeKineticColor,
  sanitizeKineticFontFamily,
  renderKineticTextStaticHtml,
  buildKineticTextStaticCss,
  buildKineticTextStaticJs,
} from '../src/utils/kineticTextAnimation';
import { analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import { buildUiArcStaticCss, buildUiArcStaticJs } from '../src/utils/uiArcExportAssets';
import type { CmsStateBundle } from '../src/types/cms';

test('catalog defines all 36 unique specimen animations matching the video (01..36)', () => {
  assert.equal(KINETIC_TEXT_ANIMATIONS.length, 36);
  const ids = new Set(KINETIC_TEXT_ANIMATIONS.map((a) => a.id));
  assert.equal(ids.size, 36);

  KINETIC_TEXT_ANIMATIONS.forEach((item, i) => {
    const expectedIdx = String(i + 1).padStart(2, '0');
    assert.equal(item.index, expectedIdx, `expected index ${expectedIdx} for ${item.name}`);
    assert.equal(KINETIC_TEXT_ANIMATION_MAP[item.id].name, item.name);
  });

  // Verify first, middle, and final specimen names from video
  assert.equal(KINETIC_TEXT_ANIMATIONS[0].name, 'Typewriter');
  assert.equal(KINETIC_TEXT_ANIMATIONS[17].name, 'Marker');
  assert.equal(KINETIC_TEXT_ANIMATIONS[31].name, 'Retype');
  assert.equal(KINETIC_TEXT_ANIMATIONS[35].name, 'Ring');
  assert.ok(KINETIC_COMBO_PRESETS.length >= 4);
});

test('timeline scheduler chains sequential steps, overlaps, parallel layers, and speed scaling', () => {
  const s1 = createKineticStep('rise', { durationMs: 1000, delayMs: 0, mode: 'sequence' });
  const s2 = createKineticStep('marker', { durationMs: 1200, delayMs: 200, mode: 'sequence' });
  const s3 = createKineticStep('neon', { durationMs: 1200, delayMs: 0, mode: 'parallel' });
  const s4 = createKineticStep('shine', { durationMs: 1000, overlapMs: 300, mode: 'sequence' });

  const schedule = computeKineticTimelineSchedule([s1, s2, s3, s4], 500, 1);
  assert.equal(schedule.items.length, 4);

  // s1: 0..1000 (lane 0)
  assert.equal(schedule.items[0].startMs, 0);
  assert.equal(schedule.items[0].endMs, 1000);
  assert.equal(schedule.items[0].lane, 0);

  // s2: 1200..2400 (lane 0)
  assert.equal(schedule.items[1].startMs, 1200);
  assert.equal(schedule.items[1].endMs, 2400);
  assert.equal(schedule.items[1].lane, 0);

  // s3 (parallel with s2): 1200..2400 (assigned to lane 1 so it never visually collides)
  assert.equal(schedule.items[2].startMs, 1200);
  assert.equal(schedule.items[2].endMs, 2400);
  assert.equal(schedule.items[2].lane, 1);

  // s4 (overlap 300ms with end 2400): 2100..3100 (overlaps lanes 0 & 1 so gets lane 2)
  assert.equal(schedule.items[3].startMs, 2100);
  assert.equal(schedule.items[3].endMs, 3100);
  assert.equal(schedule.items[3].lane, 2);

  assert.equal(schedule.activeDurationMs, 3100);
  assert.equal(schedule.totalCycleMs, 3600);

  // 2x speed halves durations
  const fast = computeKineticTimelineSchedule([s1], 400, 2);
  assert.equal(fast.items[0].durationMs, 500);
  assert.equal(fast.totalCycleMs, 700);
});

test('sanitizes dangerous CSS/XSS inputs and clamps config values', () => {
  assert.equal(sanitizeKineticColor('#FF5722', '#000'), '#FF5722');
  assert.equal(sanitizeKineticColor('javascript:alert(1)', '#171717'), '#171717');
  assert.equal(sanitizeKineticColor('rgb(255, 87, 34)', '#000'), 'rgb(255, 87, 34)');

  const safeFont = sanitizeKineticFontFamily("Inter; } body { background: url(evil.js) }");
  assert.ok(!safeFont.includes(';'));
  assert.ok(!safeFont.includes('{'));
  assert.ok(!safeFont.toLowerCase().includes('url('));

  const normalized = normalizeKineticTextConfig({
    text: '<script>alert("xss")</script>',
    fontSizePx: 999,
    playbackSpeed: 99,
    shadowPreset: 'custom',
    shadowX: 8,
    shadowY: 12,
    shadowBlur: 20,
    shadowColor: '#ff5722',
    shadowOpacity: 0.5,
  });

  assert.equal(normalized.fontSizePx, 160);
  assert.equal(normalized.playbackSpeed, 3);

  const shadow = buildKineticTextShadowCss(normalized);
  assert.equal(shadow, '8px 12px 20px rgba(255, 87, 34, 0.5)');

  const html = renderKineticTextStaticHtml(normalized, { blockId: 'blk-1' });
  assert.ok(html.includes('data-vsl-kinetic-text="true"'));
  assert.ok(!html.includes('<script>alert'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('static export tree-shakes kinetic_text CSS and JS cleanly', () => {
  const baseState = {
    posts: [],
    pages: [],
    themes: [],
    menus: [],
    plugins: [],
    animations: [],
    cmsSettings: { activeThemeId: '' },
    siteSettings: {},
  } as unknown as CmsStateBundle;

  const manifestUnused = analyzeExportFeatures(baseState);
  assert.equal(manifestUnused.hasKineticText, false);
  const modUnused = manifestUnused.modules.find((m) => m.id === 'mod-kinetic-text');
  assert.ok(modUnused);
  assert.equal(modUnused.included, false);

  const cssUnused = buildUiArcStaticCss({
    splitButton: false,
    floatingButtons: false,
    expandableCard: false,
    bubbleAnimation: false,
    lottie: false,
    iconShowcase: false,
    announcementBar: false,
    countdown: false,
    metricCard: false,
    imageCompare: false,
    cardStack: false,
    megaMenuMorph: false,
    kineticText: false,
    themeSwitchAnimation: 'none',
    themeSwitchDurationMs: 400,
  });
  const jsUnused = buildUiArcStaticJs({
    splitButton: false,
    floatingButtons: false,
    expandableCard: false,
    bubbleAnimation: false,
    lottie: false,
    iconShowcase: false,
    announcementBar: false,
    countdown: false,
    metricCard: false,
    imageCompare: false,
    cardStack: false,
    megaMenuMorph: false,
    kineticText: false,
    themeSwitchAnimation: 'none',
    themeSwitchDurationMs: 400,
  });
  assert.ok(!cssUnused.includes('vsl-kt-stage'));
  assert.ok(!jsUnused.includes('data-vsl-kinetic-text'));

  const usedState = {
    ...baseState,
    posts: [
      {
        id: 'p1',
        title: 'Kinetic Demo',
        slug: 'kinetic-demo',
        status: 'published',
        editorMode: 'blocks',
        blocks: [
          {
            id: 'b1',
            type: 'kinetic_text',
            data: { kineticText: createDefaultKineticTextConfig() },
          },
        ],
      },
    ],
  } as unknown as CmsStateBundle;

  const manifestUsed = analyzeExportFeatures(usedState);
  assert.equal(manifestUsed.hasKineticText, true);
  assert.ok(buildKineticTextStaticCss().includes('.vsl-kt-stage'));
  assert.ok(buildKineticTextStaticJs().includes("data-vsl-kinetic-text"));
});
