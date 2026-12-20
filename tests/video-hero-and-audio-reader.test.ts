import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  VIDEO_HERO_HEIGHT_PRESETS,
  normalizeVideoHeroConfig,
  renderVideoHeroStaticHtml,
  resolveVideoHeroHeightCss,
} from '../src/utils/videoHero';
import {
  buildAudioReaderStaticCss,
  buildAudioReaderStaticModuleJs,
  createDefaultAudioReaderConfig,
  formatAudioReaderTime,
  normalizeAudioReaderConfig,
  renderAudioReaderStaticHtml,
  resolveAudioReaderMaxWidthCss,
  resolveAudioReaderShadowCss,
} from '../src/utils/audioReader';
import { buildUiArcStaticCss } from '../src/utils/uiArcExportAssets';
import { analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import { buildStaticSiteZip } from '../server/exporter';
import { FlatFileCmsStore } from '../server/storage';
import type { PageEntry } from '../src/types/cms';

test('Video Hero: Custom Pixels height preset label, 120–2400px clamp, and exported CSS variable', () => {
  const customPreset = VIDEO_HERO_HEIGHT_PRESETS.find((h) => h.id === 'custom');
  assert.ok(customPreset, 'custom height preset must exist in Hero Height menu');
  assert.match(customPreset.label, /Custom Pixels/i);

  const clampedLow = normalizeVideoHeroConfig({ heightPreset: 'custom', customHeightPx: 40 });
  assert.equal(clampedLow.customHeightPx, 120);
  assert.equal(resolveVideoHeroHeightCss(clampedLow), '120px');

  const clampedHigh = normalizeVideoHeroConfig({ heightPreset: 'custom', customHeightPx: 9999 });
  assert.equal(clampedHigh.customHeightPx, 2400);
  assert.equal(resolveVideoHeroHeightCss(clampedHigh), '2400px');

  const exact = normalizeVideoHeroConfig({
    videoUrl: '/api/media/demo-video.mp4',
    heightPreset: 'custom',
    customHeightPx: 410,
  });
  assert.equal(exact.customHeightPx, 410);
  assert.equal(resolveVideoHeroHeightCss(exact), '410px');

  const html = renderVideoHeroStaticHtml(exact);
  assert.ok(html.includes('--vsl-vh-h:410px'), 'rendered Video Hero should emit exact custom pixel height');
});

test('Audio Reader: normalization clamps bounds, sanitizes URLs/colors, and resolves shadows/widths', () => {
  const safe = normalizeAudioReaderConfig({
    audioUrl: 'javascript:alert(1)',
    title: '<b>Track</script>',
    waveformHeightPx: 999,
    paddingPx: 2,
    borderRadiusPx: -10,
    barWidth: 50,
    barGap: -3,
    barRadius: 99,
    cursorWidth: 25,
    backgroundColor: 'expression(evil)',
    progressColor: '#ec4899',
    buttonShape: 'pill',
    buttonSize: 'lg',
    buttonStyle: 'gradient',
    buttonPosition: 'right',
    shadowPreset: 'hard-offset',
    shadowColor: '#18181b',
    widthPreset: 'full-bleed',
  });

  assert.equal(safe.audioUrl, '');
  assert.equal(safe.waveformHeightPx, 180);
  assert.equal(safe.paddingPx, 10);
  assert.equal(safe.borderRadiusPx, 0);
  assert.equal(safe.barWidth, 10);
  assert.equal(safe.barGap, 0);
  assert.equal(safe.barRadius, 10);
  assert.equal(safe.cursorWidth, 6);
  assert.equal(safe.backgroundColor, '#0f172a');
  assert.equal(safe.progressColor, '#ec4899');
  assert.equal(safe.buttonShape, 'pill');
  assert.equal(safe.buttonSize, 'lg');
  assert.equal(safe.buttonStyle, 'gradient');
  assert.equal(safe.buttonPosition, 'right');
  assert.equal(safe.shadowPreset, 'hard-offset');
  assert.equal(safe.widthPreset, 'full-bleed');

  assert.equal(resolveAudioReaderShadowCss('hard-offset', '#18181b'), '6px 6px 0 0 #18181b');
  assert.equal(resolveAudioReaderShadowCss('none', '#000000'), 'none');
  assert.ok(resolveAudioReaderShadowCss('colored-glow', '#38bdf8').includes('rgba(56, 189, 248'));
  assert.equal(resolveAudioReaderMaxWidthCss('compact'), '460px');
  assert.equal(resolveAudioReaderMaxWidthCss('full-bleed'), '100vw');
  assert.equal(formatAudioReaderTime(0), '0:00');
  assert.equal(formatAudioReaderTime(125.9), '2:05');
  assert.equal(formatAudioReaderTime(-5), '0:00');
});

test('Audio Reader: static HTML emits single Play/Stop toggle button and escapes script payloads', () => {
  const html = renderAudioReaderStaticHtml({
    ...createDefaultAudioReaderConfig('/api/media/demo-audio', 'Field </script><script>alert(1)</script>'),
    buttonShape: 'pill',
    buttonPosition: 'right',
    shadowPreset: 'elevated',
    progressColor: '#22d3ee',
  });

  const buttonMatches = html.match(/<button\b/g) || [];
  assert.equal(buttonMatches.length, 1, 'Reader must expose exactly one unique Play/Stop button');
  assert.ok(html.includes('data-vsl-audio-reader="true"'));
  assert.ok(html.includes('data-vsl-ar-toggle="true"'));
  assert.ok(html.includes('data-vsl-ar-wave="true"'));
  assert.ok(html.includes('vsl-ar-ico-play') && html.includes('vsl-ar-ico-stop'));
  assert.ok(!html.includes('</script><script>alert(1)'), 'script tags in title must be escaped');

  const css = buildAudioReaderStaticCss();
  assert.ok(css.includes('.vsl-ar-btn'));
  assert.ok(css.includes('[data-state="playing"]'));

  const modJs = buildAudioReaderStaticModuleJs();
  assert.ok(modJs.includes("import WaveSurfer from './wavesurfer.esm.js'"));
  assert.ok(modJs.includes('ws.stop()'));
  assert.ok(modJs.includes('dragToSeek: true'));
});

test('Audio Reader: tree-shaking omits WaveSurfer when unused and bundles self-hosted assets when used', async () => {
  const cssOff = buildUiArcStaticCss({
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
    audioReader: false,
    megaMenuMorph: false,
    themeSwitchAnimation: 'none',
    themeSwitchDurationMs: 400,
  });
  assert.ok(!cssOff.includes('.vsl-ar-card'), 'Reader CSS must be stripped when audioReader is false');

  const cssOn = buildUiArcStaticCss({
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
    audioReader: true,
    megaMenuMorph: false,
    themeSwitchAnimation: 'none',
    themeSwitchDurationMs: 400,
  });
  assert.ok(cssOn.includes('.vsl-ar-card'), 'Reader CSS must be included when audioReader is true');

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-reader-test-'));
  try {
    const store = new FlatFileCmsStore(tmpRoot);
    const baseState = store.getState();

    // 1. Without audio_reader block -> assets must be omitted
    const cleanBuild = await buildStaticSiteZip(baseState);
    assert.equal(cleanBuild.files['assets/wavesurfer.esm.js'], undefined);
    assert.equal(cleanBuild.files['assets/audio-readers.js'], undefined);

    // 2. With published audio_reader + custom-height video_hero -> assets & media bundled
    const readerPage: PageEntry = {
      ...baseState.pages[0],
      id: 'page-reader-qa',
      title: 'Audio & Hero Showcase',
      slug: 'audio-showcase',
      excerpt: 'WaveSurfer Reader and Custom Pixel Video Hero',
      contentMarkdown: '',
      editorMode: 'blocks',
      status: 'published',
      hidden: false,
      is404: false,
      tags: ['audio'],
      seo: {
        metaTitle: 'Audio & Hero Showcase',
        metaDescription: 'WaveSurfer Reader and Custom Pixel Video Hero',
        canonicalUrl: '',
        ogImage: '',
        focusKeyword: 'audio reader',
        noIndex: false,
      },
      updatedAt: new Date().toISOString(),
      blocks: [
        {
          id: 'blk-vh-custom',
          type: 'video_hero',
          data: {
            videoHero: {
              ...normalizeVideoHeroConfig({
                videoUrl: '/api/media/demo-video.mp4',
                heightPreset: 'custom',
                customHeightPx: 410,
              }),
            },
          },
        },
        {
          id: 'blk-reader-1',
          type: 'audio_reader',
          data: {
            audioReader: {
              ...createDefaultAudioReaderConfig('/api/media/demo-audio', 'Acoustic Field Cut'),
              subtitle: 'Lossless Demo Track',
              buttonShape: 'rounded',
              buttonStyle: 'gradient',
              shadowPreset: 'colored-glow',
              shadowColor: '#38bdf8',
            },
          },
        },
      ],
    };

    const withReaderState = {
      ...baseState,
      pages: [...baseState.pages, readerPage],
    };

    const manifest = analyzeExportFeatures(withReaderState);
    assert.equal(manifest.hasAudioReader, true);
    assert.equal(manifest.hasVideoHero, true);

    const outDir = path.join(tmpRoot, 'public-build');
    const build = await buildStaticSiteZip(withReaderState, outDir);

    assert.ok(build.files['assets/wavesurfer.esm.js'], 'wavesurfer.esm.js must be bundled');
    assert.ok(build.files['assets/audio-readers.js'], 'audio-readers.js must be bundled');
    assert.ok(fs.existsSync(path.join(outDir, 'assets', 'wavesurfer.esm.js')));
    assert.ok(fs.existsSync(path.join(outDir, 'assets', 'audio-readers.js')));

    const pageHtml = build.files['audio-showcase.html'] || '';
    assert.ok(pageHtml.includes('--vsl-vh-h:410px'), 'exported page should apply 410px custom Video Hero height');
    assert.ok(pageHtml.includes('assets/audio-readers.js'), 'exported page should load audio-readers.js module');
    assert.ok(pageHtml.includes('assets/media/'), 'demo audio URL should be rewritten to local assets/media/');
    assert.ok(!pageHtml.includes('/api/media/demo-audio'), 'API media URL must be rewritten to relative static asset');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
