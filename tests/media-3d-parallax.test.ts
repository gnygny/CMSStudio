import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildImgAutoParallaxAttrs,
  buildImgAutoParallaxStaticCss,
  buildImgAutoParallaxStaticJs,
  computeAutoParallaxScale,
  normalizeImgAutoParallaxConfig,
  wrapImgWithAutoParallax,
} from '../src/utils/imgAutoParallax';
import {
  buildFullscreenMediaStaticCss,
  buildFullscreenMediaStaticJs,
  createDefaultFullscreenMediaConfig,
  normalizeFullscreenMediaConfig,
  renderFullscreenMediaStaticHtml,
} from '../src/utils/fullscreenMedia';
import {
  THREEJS_SCENE_PRESETS,
  buildThreeJsSceneStaticCss,
  buildThreeJsStaticModuleJs,
  createDefaultThreeJsSceneConfig,
  normalizeThreeJsSceneConfig,
  renderThreeJsSceneStaticHtml,
} from '../src/utils/threeJsScene';
import { renderBlocksToStaticHtml } from '../src/utils/content';
import { analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import { buildUiArcStaticCss, buildUiArcStaticJs } from '../src/utils/uiArcExportAssets';
import { normalizePostCardDesign } from '../src/utils/postCardDesign';
import { buildStaticSiteZip } from '../server/exporter';
import { FlatFileCmsStore } from '../server/storage';
import type { ContentBlock } from '../src/types/cms';

test('imgAutoParallax normalizes and clamps values including negative multiplier', () => {
  const cfg = normalizeImgAutoParallaxConfig({
    enabled: true,
    strength: 9,
    smoothing: 999,
    trigger: 'scroll',
    zoom: 'fixed',
    idle: 'sway',
    focusDepth: -2,
    focusBlur: 10,
    multiplier: -1.5,
  });
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.strength, 0.3);
  assert.equal(cfg.smoothing, 500);
  assert.equal(cfg.trigger, 'scroll');
  assert.equal(cfg.zoom, 'fixed');
  assert.equal(cfg.idle, 'sway');
  assert.equal(cfg.focusDepth, 0);
  assert.equal(cfg.focusBlur, 1);
  assert.equal(cfg.multiplier, -1.5);

  assert.equal(computeAutoParallaxScale({ ...cfg, zoom: 'none' }), 1);
  assert.ok(computeAutoParallaxScale({ ...cfg, zoom: 'auto', strength: 0.16, multiplier: 1 }) > 1.05);
});

test('wrapImgWithAutoParallax wraps img tag with sanitized custom element attributes', () => {
  const img = '<img src="assets/media/hero.jpg" alt="Hero" />';
  const disabled = wrapImgWithAutoParallax(img, { enabled: false });
  assert.equal(disabled, img);

  const wrapped = wrapImgWithAutoParallax(img, {
    enabled: true,
    strength: 0.18,
    smoothing: 180,
    trigger: 'hover',
    zoom: 'auto',
    idle: 'sway',
    focusDepth: 0.6,
    focusBlur: 0.25,
    multiplier: 1.2,
  });
  assert.ok(wrapped.startsWith('<img-auto-parallax '));
  assert.ok(wrapped.includes('strength="0.18"'));
  assert.ok(wrapped.includes('smoothing="180"'));
  assert.ok(wrapped.includes('trigger="hover"'));
  assert.ok(wrapped.includes('idle="sway"'));
  assert.ok(wrapped.includes('focus-depth="0.6"'));
  assert.ok(wrapped.includes('focus-blur="0.25"'));
  assert.ok(wrapped.includes(img));
  assert.ok(wrapped.endsWith('</img-auto-parallax>'));

  const attrs = buildImgAutoParallaxAttrs({ enabled: true, trigger: 'auto' });
  assert.ok(attrs.includes('trigger="auto"'));
  assert.ok(buildImgAutoParallaxStaticCss().includes('img-auto-parallax'));
  assert.ok(buildImgAutoParallaxStaticJs().includes('initImgAutoParallax'));
});

test('fullscreenMedia renders controls-free video, image, transparency vars, and nested blocks', () => {
  const videoCfg = normalizeFullscreenMediaConfig({
    ...createDefaultFullscreenMediaConfig('/api/media/demo-video.mp4', 'video'),
    mediaOpacity: 0.72,
    overlayColor: '#020617',
    overlayOpacity: 0.4,
    contentSurfaceOpacity: 0.35,
    backdropMode: 'section',
    blocks: [
      { id: 'b1', type: 'heading', data: { level: 2, text: 'Layered Headline' } },
    ],
  });
  const html = renderFullscreenMediaStaticHtml(
    videoCfg,
    (nested) => renderBlocksToStaticHtml(nested),
    ''
  );
  assert.ok(html.includes('vsl-fullscreen-media is-section'));
  assert.ok(html.includes('--vsl-fsm-media-op:0.72'));
  assert.ok(html.includes('<video '));
  assert.ok(html.includes('autoplay'));
  assert.ok(html.includes('muted'));
  assert.ok(html.includes('loop'));
  assert.ok(!/<video[^>]*\scontrols(?:\s|=|>)/i.test(html));
  assert.ok(html.includes('Layered Headline'));

  const fixedImgCfg = normalizeFullscreenMediaConfig({
    ...createDefaultFullscreenMediaConfig('/src/assets/images/forest-pavilion.jpg', 'image'),
    backdropMode: 'fixed-page',
    overlayOpacity: 0.25,
  });
  const fixedHtml = renderFullscreenMediaStaticHtml(fixedImgCfg, () => '');
  assert.ok(fixedHtml.includes('is-fixed-page'));
  assert.ok(fixedHtml.includes('data-fsm-mode="fixed-page"'));
  assert.ok(fixedHtml.includes('<img '));
  assert.ok(buildFullscreenMediaStaticCss().includes('.vsl-fullscreen-media'));
  assert.ok(buildFullscreenMediaStaticJs().includes('data-vsl-fullscreen-media'));
});

test('threeJsScene normalizes all presets, supports fullWidth, and safely encodes config', () => {
  assert.equal(THREEJS_SCENE_PRESETS.length, 5);
  for (const preset of THREEJS_SCENE_PRESETS) {
    const cfg = normalizeThreeJsSceneConfig({
      ...createDefaultThreeJsSceneConfig(),
      preset: preset.id,
      fullWidth: true,
      title: 'Test </script><script>alert(1)</script>',
      primaryColor: 'javascript:alert(1)',
    });
    assert.equal(cfg.preset, preset.id);
    assert.equal(cfg.fullWidth, true);
    assert.equal(cfg.primaryColor, '#38bdf8');
    const html = renderThreeJsSceneStaticHtml(cfg);
    assert.ok(html.includes('is-full-width'));
    assert.ok(html.includes('data-vsl-three-scene="true"'));
    assert.ok(!html.includes('<script>alert(1)</script>'));
  }
  assert.ok(buildThreeJsSceneStaticCss().includes('.vsl-three-block.is-full-width'));
  assert.ok(buildThreeJsStaticModuleJs().includes("import * as THREE from './three.module.js';"));
});

test('renderBlocksToStaticHtml supports fullWidth image/video, image autoParallax, fullscreen_media, and threejs_scene', () => {
  const blocks: ContentBlock[] = [
    {
      id: 'img-1',
      type: 'image',
      data: {
        url: '/src/assets/images/forest-pavilion.jpg',
        alt: 'Forest',
        caption: 'Edge-to-edge parallax photo',
        fullWidth: true,
        autoParallax: normalizeImgAutoParallaxConfig({ enabled: true, strength: 0.14, trigger: 'auto' }),
      },
    },
    {
      id: 'vid-1',
      type: 'media',
      data: {
        url: '/api/media/demo-video.mp4',
        mediaType: 'video',
        caption: 'Full-width video',
        fullWidth: true,
      },
    },
    {
      id: 'fm-1',
      type: 'fullscreen_media',
      data: {
        fullscreenMedia: {
          ...createDefaultFullscreenMediaConfig('/src/assets/images/forest-pavilion.jpg', 'image'),
          mediaOpacity: 0.8,
          blocks: [
            { id: 'inner-h', type: 'heading', data: { level: 2, text: 'Inside Fullscreen' } },
          ],
        },
      },
    },
    {
      id: 'three-1',
      type: 'threejs_scene',
      data: {
        threeJsScene: {
          ...createDefaultThreeJsSceneConfig('orbital-orrery'),
          fullWidth: true,
        },
      },
    },
  ];
  const html = renderBlocksToStaticHtml(blocks);
  assert.ok(html.includes('class="vsl-figure vsl-full-width-media"'));
  assert.ok(html.includes('<img-auto-parallax '));
  assert.ok(html.includes('class="vsl-plyr-wrap vsl-full-width-media"'));
  assert.ok(html.includes('Inside Fullscreen'));
  assert.ok(html.includes('data-vsl-three-scene="true"'));
});

test('uiArcExportAssets stays empty when all flags are false (tree-shaking invariant)', () => {
  const emptyFlags = {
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
    videoHero: false,
    fullscreenMedia: false,
    threeJsScene: false,
    imgAutoParallax: false,
    fullWidthMedia: false,
    megaMenuMorph: false,
    themeSwitchAnimation: 'none' as const,
    themeSwitchDurationMs: 520,
  };
  assert.equal(buildUiArcStaticCss(emptyFlags).trim(), '');
  assert.equal(buildUiArcStaticJs(emptyFlags).trim(), '');
});

test('exportAnalyzer and buildStaticSiteZip tree-shake Three.js and bundle modules + Post Card parallax when enabled', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-m3d-test-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const baseState = store.getState();
    const baseManifest = analyzeExportFeatures(baseState);
    assert.equal(baseManifest.hasThreeJsScene, false);
    assert.equal(baseManifest.hasFullscreenMedia, false);
    assert.equal(baseManifest.hasImgAutoParallax, false);
    assert.equal(baseManifest.hasFullWidthMedia, false);

    const baseZip = await buildStaticSiteZip(baseState);
    assert.equal(Boolean(baseZip.files['assets/three.module.js']), false);
    assert.equal(Boolean(baseZip.files['assets/three.core.js']), false);
    assert.equal(Boolean(baseZip.files['assets/three-scenes.js']), false);
    assert.ok(!baseZip.files['index.html'].includes('three-scenes.js'));

    // Now enable Post Card autoParallax AND add fullscreen_media with nested threejs_scene + fullWidth image
    const richState = store.getState();
    const activeTheme =
      richState.themes.find((t) => t.id === richState.cmsSettings.activeThemeId) || richState.themes[0];
    activeTheme.postCardDesign = normalizePostCardDesign({
      ...(activeTheme.postCardDesign || {}),
      autoParallax: {
        enabled: true,
        strength: 0.14,
        smoothing: 140,
        trigger: 'hover',
        zoom: 'auto',
        idle: 'none',
        focusDepth: 0.5,
        focusBlur: 0,
        multiplier: 1,
      },
    });
    const targetPage = richState.pages.find((p) => p.status === 'published' && !p.is404) || richState.pages[0];
    targetPage.editorMode = 'blocks';
    targetPage.blocks = [
      {
        id: 'fm-wrap',
        type: 'fullscreen_media',
        data: {
          fullscreenMedia: {
            ...createDefaultFullscreenMediaConfig('/src/assets/images/forest-pavilion.jpg', 'image'),
            mediaOpacity: 0.78,
            blocks: [
              {
                id: 'nested-3d',
                type: 'threejs_scene',
                data: {
                  threeJsScene: {
                    ...createDefaultThreeJsSceneConfig('architectural-pavilion'),
                    fullWidth: true,
                  },
                },
              },
            ],
          },
        },
      },
      {
        id: 'fw-img',
        type: 'image',
        data: {
          url: '/src/assets/images/forest-pavilion.jpg',
          alt: 'Full width photo',
          fullWidth: true,
          autoParallax: normalizeImgAutoParallaxConfig({ enabled: true, strength: 0.12, trigger: 'auto' }),
        },
      },
    ];

    const richManifest = analyzeExportFeatures(richState);
    assert.equal(richManifest.hasFullscreenMedia, true);
    assert.equal(richManifest.hasThreeJsScene, true);
    assert.equal(richManifest.hasImgAutoParallax, true);
    assert.equal(richManifest.hasFullWidthMedia, true);

    const richZip = await buildStaticSiteZip(richState);
    assert.ok(Boolean(richZip.files['assets/three.module.js']));
    assert.ok(Boolean(richZip.files['assets/three.core.js']));
    assert.ok(Boolean(richZip.files['assets/three-scenes.js']));
    assert.ok(richZip.files['index.html'].includes('<img-auto-parallax '));
    assert.ok(richZip.files['index.html'].includes('assets/three-scenes.js'));
    assert.ok(richZip.files['assets/style.css'].includes('.vsl-full-width-media'));
    assert.ok(richZip.files['assets/style.css'].includes('.vsl-three-block'));
    assert.ok(richZip.files['assets/style.css'].includes('.vsl-fullscreen-media'));
    assert.ok(richZip.files['assets/site-fx.js'].includes('initImgAutoParallax'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
