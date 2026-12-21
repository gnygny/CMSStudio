import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FlatFileCmsStore } from '../server/storage';
import {
  createDefaultKineticTextConfig,
  normalizeKineticTextConfig,
  renderKineticTextStaticHtml,
  buildKineticTextStaticCss,
} from '../src/utils/kineticTextAnimation';
import { normalizeBackgroundBlock } from '../src/utils/visualBlocks';
import {
  createDefaultCarousel3dConfig,
  normalizeCarousel3d,
  renderCarousel3dStaticHtml,
  buildCarousel3dStaticCss,
} from '../src/utils/carousel3d';
import {
  createDefaultVideoStoriesConfig,
  normalizeVideoStories,
  computeVideoStoriesVerticalVolume,
  resolveVideoStoriesHorizontalSwipe,
  renderVideoStoriesStaticHtml,
  buildVideoStoriesStaticCss,
  buildVideoStoriesStaticJs,
} from '../src/utils/videoStories';
import {
  createDefaultThreeJsSceneConfig,
  renderThreeJsSceneStaticHtml,
  buildThreeJsStaticModuleJs,
} from '../src/utils/threeJsScene';
import { analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import { buildStaticSiteZip } from '../server/exporter';

// 1. Text Animation Block: Full Width, Transparent Background, and Background Generator
test('Kinetic Text normalizes and renders full-width, transparent, and Background Generator variants', () => {
  const base = createDefaultKineticTextConfig();
  assert.equal(base.fullWidth, false);
  assert.equal(base.transparentBackground, false);
  assert.equal(base.useBackgroundGenerator, false);
  assert.ok(base.backgroundGenerator);

  // Background Generator mode with mesh-gradient + fullWidth
  const genCfg = normalizeKineticTextConfig({
    ...base,
    fullWidth: true,
    transparentBackground: false,
    useBackgroundGenerator: true,
    backgroundGenerator: normalizeBackgroundBlock({ variant: 'mesh-gradient' }),
  });
  assert.equal(genCfg.fullWidth, true);
  assert.equal(genCfg.useBackgroundGenerator, true);
  assert.equal(genCfg.backgroundGenerator?.variant, 'mesh-gradient');

  const genHtml = renderKineticTextStaticHtml(genCfg, { blockId: 'kt-gen' });
  assert.match(genHtml, /is-full-width/);
  assert.match(genHtml, /vsl-kt-bg-host/);
  assert.match(genHtml, /data-vsl-background="true"/);
  assert.match(genHtml, /vsl-bg-v-mesh-gradient/);

  // Other background generator variants: spotlight-shader, ripple-boxes, video
  const shaderHtml = renderKineticTextStaticHtml(
    normalizeKineticTextConfig({
      ...base,
      useBackgroundGenerator: true,
      backgroundGenerator: normalizeBackgroundBlock({ variant: 'spotlight-shader' }),
    })
  );
  assert.match(shaderHtml, /vsl-bg-v-spotlight-shader/);

  const rippleHtml = renderKineticTextStaticHtml(
    normalizeKineticTextConfig({
      ...base,
      useBackgroundGenerator: true,
      backgroundGenerator: normalizeBackgroundBlock({ variant: 'ripple-boxes' }),
    })
  );
  assert.match(rippleHtml, /vsl-bg-v-ripple-boxes/);

  const videoBg = normalizeBackgroundBlock({ variant: 'video', videoUrl: '/media/reel.mp4' });
  const videoHtml = renderKineticTextStaticHtml(
    normalizeKineticTextConfig({
      ...base,
      useBackgroundGenerator: true,
      backgroundGenerator: videoBg,
    }),
    { mapUrl: (u) => `assets${u}` }
  );
  assert.match(videoHtml, /vsl-bg-v-video/);
  assert.match(videoHtml, /assets\/media\/reel\.mp4/);

  // Transparent background takes precedence over background generator
  const transHtml = renderKineticTextStaticHtml(
    normalizeKineticTextConfig({
      ...base,
      transparentBackground: true,
      useBackgroundGenerator: true,
      backgroundGenerator: normalizeBackgroundBlock({ variant: 'grain-gradient' }),
    })
  );
  assert.match(transHtml, /is-transparent/);
  assert.doesNotMatch(transHtml, /vsl-kt-bg-host/);

  const css = buildKineticTextStaticCss();
  assert.match(css, /\.vsl-kt-block\.is-full-width/);
  assert.match(css, /\.vsl-kt-block\.is-transparent/);
  assert.match(css, /\.vsl-kt-bg-host/);
});

test('Export analyzer enables background and animated-gradient runtimes when kinetic_text uses Background Generator', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-kt-bg-'));
  try {
    const store = new FlatFileCmsStore(tmpRoot);
    const state = store.getState();
    const ktCfg = normalizeKineticTextConfig({
      ...createDefaultKineticTextConfig(),
      useBackgroundGenerator: true,
      transparentBackground: false,
      backgroundGenerator: normalizeBackgroundBlock({ variant: 'mesh-gradient' }),
    });
    state.posts = [
      {
        ...state.posts[0],
        id: 'entry-kt-bg',
        slug: 'kt-bg-demo',
        status: 'published',
        editorMode: 'blocks',
        blocks: [
          {
            id: 'blk-kt-bg',
            type: 'kinetic_text',
            data: { kineticText: ktCfg },
          },
        ],
      },
    ];
    state.pages = [];
    const manifest = analyzeExportFeatures(state);
    assert.equal(manifest.hasKineticText, true);
    assert.equal(manifest.hasBackgroundBlock, true);
    assert.equal(manifest.hasAnimatedGradient, true);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

// 2. 3D Carousel Transparent Background
test('3D Carousel supports transparentBackground in normalization, static HTML, and CSS', () => {
  const def = createDefaultCarousel3dConfig([
    { url: '/img/1.webp', title: 'Item 1' },
    { url: '/img/2.webp', title: 'Item 2' },
  ]);
  assert.equal(def.transparentBackground, false);

  const cfg = normalizeCarousel3d({
    ...def,
    transparentBackground: true,
  });
  assert.equal(cfg.transparentBackground, true);

  const html = renderCarousel3dStaticHtml(cfg, { blockId: 'c3d-1' });
  assert.match(html, /is-transparent/);
  assert.match(html, /--vsl-c3d-bg:transparent/);

  const css = buildCarousel3dStaticCss();
  assert.match(css, /\.vsl-c3d-block\.is-transparent/);
});

// 3. Video Story Block: Vertical Swipe Volume, Left-to-Right Next Video, Full Width & Transparent
test('Video Stories vertical swipe volume increases on swipe UP and decreases to mute on swipe DOWN', () => {
  // Start at 50%, swipe UP (negative dy) -> increases volume, not muted
  const up = computeVideoStoriesVerticalVolume(50, -100, 400);
  assert.ok(up.volume > 50, `Expected volume > 50, got ${up.volume}`);
  assert.equal(up.muted, false);

  // Start muted (0%), swipe UP -> unmutes and rises above 0
  const unmute = computeVideoStoriesVerticalVolume(0, -60, 400);
  assert.ok(unmute.volume > 0, `Expected unmuted volume > 0, got ${unmute.volume}`);
  assert.equal(unmute.muted, false);

  // Start at 40%, swipe DOWN hard (positive dy) -> decreases down to 0 and mutes
  const mute = computeVideoStoriesVerticalVolume(40, 300, 400);
  assert.equal(mute.volume, 0);
  assert.equal(mute.muted, true);

  // Clamp upper bound to 100
  const maxVol = computeVideoStoriesVerticalVolume(80, -400, 400);
  assert.equal(maxVol.volume, 100);
  assert.equal(maxVol.muted, false);
});

test('Video Stories horizontal swipe jumps to NEXT video (+1) on Left-to-Right swipe and PREVIOUS (-1) on Right-to-Left', () => {
  // Left-to-Right swipe (dx > 0) -> NEXT (+1)
  assert.equal(resolveVideoStoriesHorizontalSwipe(80, 5, 36), 1);
  // Right-to-Left swipe (dx < 0) -> PREVIOUS (-1)
  assert.equal(resolveVideoStoriesHorizontalSwipe(-80, -8, 36), -1);
  // Too short -> 0
  assert.equal(resolveVideoStoriesHorizontalSwipe(20, 2, 36), 0);
  // Primarily vertical drag -> 0 (handled by vertical volume swipe instead)
  assert.equal(resolveVideoStoriesHorizontalSwipe(40, 120, 36), 0);
});

test('Video Stories removes audio UI, includes transient volume HUD, fullWidth, and transparentBackground', () => {
  const cfg = normalizeVideoStories({
    ...createDefaultVideoStoriesConfig([
      { url: '/media/s1.mp4', title: 'Story 1' },
      { url: '/media/s2.mp4', title: 'Story 2' },
    ]),
    fullWidth: true,
    transparentBackground: true,
  });
  assert.equal(cfg.fullWidth, true);
  assert.equal(cfg.transparentBackground, true);

  const html = renderVideoStoriesStaticHtml(cfg, { blockId: 'vs-test' });
  assert.match(html, /is-full-width/);
  assert.match(html, /is-transparent/);
  assert.match(html, /--vsl-vs-bg:transparent/);
  assert.match(html, /data-vs-vol-hud="true"/);
  assert.doesNotMatch(html, /data-vs-mute=/);
  assert.doesNotMatch(html, /data-vs-vol=/);
  assert.doesNotMatch(html, /vsl-vs-audio/);

  const css = buildVideoStoriesStaticCss();
  assert.match(css, /\.vsl-vs-wrap\.is-full-width/);
  assert.match(css, /\.vsl-vs-wrap\.is-transparent/);
  assert.match(css, /touch-action:\s*none/);

  const js = buildVideoStoriesStaticJs();
  assert.match(js, /dx > 0 \? active \+ 1 : active - 1/);
  assert.match(js, /data-vs-vol-hud/);
});

// 4. ThreeJS 3D Scene Animation Fix & Static Bundle
test('ThreeJS static module animates continuously on both GPU and software WebGL and exports bundled modules', async () => {
  const js = buildThreeJsStaticModuleJs();
  assert.match(js, /function afterSwDraw/);
  assert.match(js, /function swTick/);
  assert.match(js, /data-vsl-three-frames/);
  assert.match(js, /if \(cfg\.autoRotate && !dragging\)/);
  assert.match(js, /cfg\.bgMode !== 'transparent'/);

  const cfg = createDefaultThreeJsSceneConfig('orbital-orrery');
  cfg.autoRotate = true;
  const html = renderThreeJsSceneStaticHtml(cfg);
  assert.match(html, /data-vsl-three-scene="true"/);
  assert.match(html, /class="vsl-three-config"/);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-three-anim-'));
  try {
    const store = new FlatFileCmsStore(tmpRoot);
    const state = store.getState();
    state.posts = [
      {
        ...state.posts[0],
        id: 'entry-three-anim',
        slug: 'three-anim-demo',
        status: 'published',
        editorMode: 'blocks',
        blocks: [
          {
            id: 'blk-three-1',
            type: 'threejs_scene',
            data: { threeJsScene: cfg },
          },
        ],
      },
    ];
    const artifacts = await buildStaticSiteZip(state);
    assert.ok(artifacts.files['assets/three-scenes.js'], 'Expected assets/three-scenes.js in static export');
    assert.ok(artifacts.files['assets/three.module.js'], 'Expected assets/three.module.js in static export');
    assert.ok(artifacts.files['assets/three.core.js'], 'Expected assets/three.core.js in static export');
    const postHtml =
      artifacts.files['posts/three-anim-demo/index.html'] ||
      artifacts.files['blog/three-anim-demo/index.html'] ||
      artifacts.files['three-anim-demo/index.html'] ||
      artifacts.files['index.html'] ||
      '';
    assert.match(postHtml, /three-scenes\.js/);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
