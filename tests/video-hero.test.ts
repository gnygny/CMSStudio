import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildVideoHeroStaticCss,
  buildVideoHeroStaticJs,
  createDefaultVideoHeroConfig,
  normalizeVideoHeroConfig,
  renderVideoHeroStaticHtml,
} from '../src/utils/videoHero';
import { analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import { FlatFileCmsStore } from '../server/storage';
import { buildStaticSiteZip } from '../server/exporter';

test('normalizeVideoHeroConfig clamps numeric bounds, preserves valid transitions, and strips unsafe URLs', () => {
  const defaults = createDefaultVideoHeroConfig();
  assert.equal(defaults.loop, true);
  assert.equal(defaults.fadeIn, true);
  assert.equal(defaults.fadeOut, false);
  assert.equal(defaults.textOverlay.enabled, false);

  const normalized = normalizeVideoHeroConfig({
    videoUrl: 'javascript:alert(1)',
    posterUrl: 'data:text/html,<script>alert(1)</script>',
    loop: false,
    fadeIn: true,
    fadeInDurationMs: 99999,
    fadeOut: true,
    fadeOutDurationMs: 50,
    transitionEffect: 'blur-dissolve',
    transitionDurationMs: 1800,
    playbackRate: 4.5,
    overlayStyle: 'vignette',
    overlayColor: 'expression(alert(1))',
    overlayOpacity: 2.5,
    textOverlay: {
      ...defaults.textOverlay,
      enabled: true,
      animation: 'word-stagger',
      ctaUrl: 'javascript:evil()',
      headlineSizePx: 250,
      titleColor: '#ffffff',
    },
  });

  assert.equal(normalized.videoUrl, '');
  assert.equal(normalized.posterUrl, '');
  assert.equal(normalized.loop, false);
  assert.equal(normalized.fadeInDurationMs, 4000);
  assert.equal(normalized.fadeOutDurationMs, 200);
  assert.equal(normalized.transitionEffect, 'blur-dissolve');
  assert.equal(normalized.playbackRate, 2);
  assert.equal(normalized.overlayColor, '#020617');
  assert.equal(normalized.overlayOpacity, 0.85);
  assert.equal(normalized.textOverlay.enabled, true);
  assert.equal(normalized.textOverlay.animation, 'word-stagger');
  assert.equal(normalized.textOverlay.ctaUrl, '');
  assert.equal(normalized.textOverlay.headlineSizePx, 96);
});

test('renderVideoHeroStaticHtml emits controls-free video markup, transition hooks, and optional animated text safely', () => {
  // 1. Video-only mode (no text overlay, loop enabled, fade-in + fade-out + curtain-reveal)
  const videoOnlyHtml = renderVideoHeroStaticHtml({
    videoUrl: 'assets/media/reel.mp4',
    loop: true,
    fadeIn: true,
    fadeInDurationMs: 1100,
    fadeOut: true,
    fadeOutDurationMs: 800,
    transitionEffect: 'curtain-reveal',
    textOverlay: {
      ...createDefaultVideoHeroConfig().textOverlay,
      enabled: false,
    },
  });

  assert.match(videoOnlyHtml, /<video[^>]+class="vsl-vh-video"/);
  assert.match(videoOnlyHtml, /\bautoplay\b/);
  assert.match(videoOnlyHtml, /\bmuted\b/);
  assert.match(videoOnlyHtml, /\bplaysinline\b/);
  assert.match(videoOnlyHtml, /\bloop\b/);
  assert.match(videoOnlyHtml, /disablepictureinpicture/);
  assert.doesNotMatch(videoOnlyHtml, /\scontrols(?:\s|=|>)/i);
  assert.match(videoOnlyHtml, /vsl-vh-tr-curtain-reveal/);
  assert.match(videoOnlyHtml, /data-vh-fade-in="true"/);
  assert.match(videoOnlyHtml, /data-vh-fade-out="true"/);
  assert.doesNotMatch(videoOnlyHtml, /vsl-vh-overlay/);

  // 2. Animated text overlay mode (word-stagger, loop disabled, XSS escaped)
  const withTextHtml = renderVideoHeroStaticHtml({
    videoUrl: '/api/media/file/showcase.webm',
    loop: false,
    transitionEffect: 'zoom-in',
    overlayStyle: 'gradient-bottom',
    overlayOpacity: 0.55,
    textOverlay: {
      ...createDefaultVideoHeroConfig().textOverlay,
      enabled: true,
      kicker: 'Issue 04',
      headline: 'Motion <script>alert(1)</script> Craft',
      subtitle: 'Pure visual storytelling.',
      ctaLabel: 'Explore Now',
      ctaUrl: '/about.html',
      animation: 'word-stagger',
      loopTextAnimation: true,
    },
  });

  assert.doesNotMatch(withTextHtml, /<video[^>]*\sloop(?:\s|>)/);
  assert.match(withTextHtml, /data-vh-loop="false"/);
  assert.match(withTextHtml, /vsl-vh-overlay/);
  assert.match(withTextHtml, /vsl-vh-txt-word-stagger/);
  assert.match(withTextHtml, /class="vsl-vh-word"/);
  assert.match(withTextHtml, /data-vh-text-loop="true"/);
  assert.match(withTextHtml, /href="\/about\.html"/);
  assert.doesNotMatch(withTextHtml, /<script>/i);
  assert.match(withTextHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);

  // CSS hides webkit controls, preserves word spacing under HTML minification & supports prefers-reduced-motion
  const css = buildVideoHeroStaticCss();
  assert.match(css, /::-webkit-media-controls/);
  assert.match(css, /\.vsl-vh-word[\s\S]*?margin-right:\s*0\.28em/);
  assert.match(css, /prefers-reduced-motion/);
  const js = buildVideoHeroStaticJs();
  assert.match(js, /initVideoHeroBlocks/);
  assert.match(js, /video\.controls = false/);
});

test('static HTML5 export tree-shakes Video Hero when unused and bundles CSS/JS + media when used', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-vh-test-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();

    // Baseline without Video Hero -> tree-shaken out
    const manifestOff = analyzeExportFeatures(state);
    assert.equal(manifestOff.hasVideoHero, false);
    const artifactsOff = await buildStaticSiteZip(state);
    assert.doesNotMatch(artifactsOff.files['assets/style.css'] || '', /vsl-vh-video/);
    assert.doesNotMatch(artifactsOff.files['assets/site-fx.js'] || '', /initVideoHeroBlocks/);

    // Add a published page with a Video Hero block
    const aboutPage = state.pages.find((p) => p.slug === 'about') || state.pages[0];
    aboutPage.status = 'published';
    aboutPage.hidden = false;
    aboutPage.editorMode = 'blocks';
    aboutPage.blocks = [
      {
        id: 'blk-vh-1',
        type: 'video_hero',
        data: {
          videoHero: normalizeVideoHeroConfig({
            videoUrl: 'assets/media/demo-hero.mp4',
            loop: true,
            fadeIn: true,
            fadeOut: true,
            transitionEffect: 'blur-dissolve',
            overlayStyle: 'gradient-bottom',
            overlayOpacity: 0.48,
            textOverlay: {
              ...createDefaultVideoHeroConfig().textOverlay,
              enabled: true,
              kicker: 'Studio Reel',
              headline: 'Cinema Without Controls',
              subtitle: 'Seamless looping hero video with staggered typography.',
              animation: 'word-stagger',
            },
          }),
        },
      },
    ];

    const manifestOn = analyzeExportFeatures(state);
    assert.equal(manifestOn.hasVideoHero, true);
    const artifactsOn = await buildStaticSiteZip(state);

    const css = artifactsOn.files['assets/style.css'] || '';
    const js = artifactsOn.files['assets/site-fx.js'] || '';
    const pageHtml = artifactsOn.files[`${aboutPage.slug}.html`] || '';

    assert.match(css, /\.vsl-vh-video/);
    assert.match(css, /vsl-vh-tr-blur-dissolve/);
    assert.match(js, /initVideoHeroBlocks/);
    assert.match(pageHtml, /data-vsl-video-hero="true"/);
    assert.match(pageHtml, /<video[^>]+class="vsl-vh-video"/);
    assert.doesNotMatch(pageHtml, /<video[^>]*\scontrols(?:\s|=|>)/i);
    assert.match(pageHtml, /Cinema/);
    assert.match(pageHtml, /vsl-vh-word/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
