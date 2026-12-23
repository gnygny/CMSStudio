import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  VINYL_DECK_MODES,
  VINYL_TONEARM_FINISHES,
  VINYL_TURNTABLE_FINISHES,
  buildVinylPlayerStaticCss,
  buildVinylPlayerStaticJs,
  createDefaultVinylPlayerConfig,
  normalizeVinylPlayerConfig,
  renderTurntableDeckSvg,
  renderVinylPlayerStaticHtml,
} from '../src/utils/vinylMusicPlayer';
import {
  MUSIC_ANIMATOR_PALETTES,
  createDefaultMusicAnimatorConfig,
  normalizeMusicAnimatorConfig,
} from '../src/utils/musicAnimatorCatalog';
import {
  buildMusicAnimatorStaticCss,
  renderMusicAnimatorStaticHtml,
} from '../src/utils/musicAnimator';
import {
  AUDIO_READER_SPECTRUM_PRESETS,
  AUDIO_READER_SPECTRUM_STYLES,
  AUDIO_READER_TALKING_AVATARS,
  buildAudioReaderFallbackStaticJs,
  buildAudioReaderStaticCss,
  buildAudioReaderStaticModuleJs,
  createDefaultAudioReaderConfig,
  normalizeAudioReaderConfig,
  renderAudioReaderStaticHtml,
  resolveAudioReaderTalkingVideoUrl,
} from '../src/utils/audioReader';
import {
  createDefaultBubbleAnimationConfig,
  normalizeBubbleAnimationConfig,
  renderBubbleAnimationStaticHtml,
} from '../src/utils/uiArcBlocks';
import {
  buildUiArcStaticCss,
  buildUiArcStaticJs,
} from '../src/utils/uiArcExportAssets';
import { buildStaticSiteZip } from '../server/exporter';
import { FlatFileCmsStore } from '../server/storage';

test('Vinyl Player: supports full width and customizable Turntable Deck animation with moving tonearm', () => {
  assert.equal(VINYL_DECK_MODES.length, 2);
  assert.ok(VINYL_TURNTABLE_FINISHES.length >= 5);
  assert.ok(VINYL_TONEARM_FINISHES.length >= 3);

  const cfg = normalizeVinylPlayerConfig({
    ...createDefaultVinylPlayerConfig(),
    deckMode: 'turntable',
    fullWidth: true,
    turntableFinish: 'champagne-gold',
    turntableTonearmFinish: 'gold-brass',
    turntableStrobeColor: '#ff3344',
    turntablePowerLedColor: '#22c55e',
    turntableShowControls: true,
  });

  assert.equal(cfg.deckMode, 'turntable');
  assert.equal(cfg.fullWidth, true);
  assert.equal(cfg.turntableFinish, 'champagne-gold');
  assert.equal(cfg.turntableTonearmFinish, 'gold-brass');

  const svgs = renderTurntableDeckSvg(cfg, 'unit1');
  assert.ok(svgs.chassisSvg.includes('vsl-vp-tt-strobe-dots'));
  assert.ok(svgs.tonearmSvg.includes('vsl-vp-tt-arm-pivot'));

  const html = renderVinylPlayerStaticHtml(cfg, (u) => u);
  assert.ok(html.includes('is-full-width'));
  assert.ok(html.includes('vsl-vp-deckmode-turntable'));
  assert.ok(html.includes('data-deck-mode="turntable"'));
  assert.ok(html.includes('data-vsl-vp-tt-startstop="true"'));
  assert.ok(html.includes('data-vsl-vp-tt-pitch="true"'));
  assert.ok(html.includes('data-vsl-vp-tt-rpm="true"'));
  assert.ok(html.includes('data-vsl-vp-tt-power="true"'));

  const css = buildVinylPlayerStaticCss();
  assert.ok(css.includes('.vsl-vp-tt-arm-pivot'));
  assert.ok(css.includes('is-full-width'));
  assert.ok(css.includes('--vsl-vp-arm-track'));

  const js = buildVinylPlayerStaticJs();
  assert.ok(js.includes('data-vsl-vp-tt-startstop'));
  assert.ok(js.includes('--vsl-vp-arm-track'));
});

test('Music Animator: provides 40 unique curated palette themes and full-width support', () => {
  assert.equal(MUSIC_ANIMATOR_PALETTES.length, 40, 'Music Animator must ship exactly 40 color palettes');
  const uniqueIds = new Set(MUSIC_ANIMATOR_PALETTES.map((p) => p.id));
  assert.equal(uniqueIds.size, 40, 'All 40 palette IDs must be unique');

  for (const p of MUSIC_ANIMATOR_PALETTES) {
    assert.ok(p.label.length > 0);
    assert.match(p.bg, /^#[0-9a-fA-F]{6}$/);
    assert.match(p.primary, /^#[0-9a-fA-F]{6}$/);
    assert.match(p.accent, /^#[0-9a-fA-F]{6}$/);
    assert.match(p.secondary, /^#[0-9a-fA-F]{6}$/);
    assert.ok(['dark', 'vivid', 'cool', 'warm', 'editorial'].includes(p.category));
  }

  const lastPalette = MUSIC_ANIMATOR_PALETTES[39];
  const cfg = normalizeMusicAnimatorConfig({
    ...createDefaultMusicAnimatorConfig(),
    fullWidth: true,
    palettePreset: lastPalette.id,
    backgroundColor: lastPalette.bg,
    primaryColor: lastPalette.primary,
    accentColor: lastPalette.accent,
    secondaryColor: lastPalette.secondary,
  });
  assert.equal(cfg.fullWidth, true);
  assert.equal(cfg.palettePreset, lastPalette.id);

  const html = renderMusicAnimatorStaticHtml(cfg, (u) => u);
  assert.ok(html.includes('is-full-width'));
  const css = buildMusicAnimatorStaticCss();
  assert.ok(css.includes('.vsl-ma-root.is-full-width'));
});

test('Audio Reader: talking woman/man video button, hover transparent square, and 7-shape customizable LED matrix spectrum', () => {
  assert.equal(AUDIO_READER_TALKING_AVATARS.length, 2);
  assert.equal(AUDIO_READER_SPECTRUM_STYLES.length, 7);
  assert.ok(AUDIO_READER_SPECTRUM_PRESETS.length >= 6);

  // Built-in talking presenter MP4 files must exist on disk
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/assets/videos/talking-avatar-woman.mp4')));
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/assets/videos/talking-avatar-man.mp4')));

  const womanCfg = normalizeAudioReaderConfig({
    ...createDefaultAudioReaderConfig('/api/media/demo-audio', 'Morning Broadcast'),
    talkingAvatarEnabled: true,
    talkingAvatarGender: 'woman',
    spectrumStyle: 'squares',
    spectrumColumns: 32,
    spectrumRows: 4,
    spectrumBaseColor: '#14532d',
    spectrumMidColor: '#2ea86f',
    spectrumPeakColor: '#6ee7b7',
  });
  assert.equal(resolveAudioReaderTalkingVideoUrl(womanCfg), '/api/media/talking-avatar-woman.mp4');

  const manCfg = normalizeAudioReaderConfig({
    ...womanCfg,
    talkingAvatarGender: 'man',
    spectrumStyle: 'hexagons',
    spectrumMirror: true,
    spectrumGlow: true,
  });
  assert.equal(resolveAudioReaderTalkingVideoUrl(manCfg), '/api/media/talking-avatar-man.mp4');

  const htmlWoman = renderAudioReaderStaticHtml(womanCfg);
  assert.ok(htmlWoman.includes('data-has-avatar="true"'));
  assert.ok(htmlWoman.includes('data-avatar-gender="woman"'));
  assert.ok(htmlWoman.includes('data-spectrum-style="squares"'));
  assert.ok(htmlWoman.includes('data-vsl-ar-video="true"'));
  assert.ok(htmlWoman.includes('/api/media/talking-avatar-woman.mp4'));
  assert.ok(htmlWoman.includes('data-vsl-ar-hover-square="true"'));
  assert.ok(htmlWoman.includes('vsl-ar-hover-sq'));

  const htmlMan = renderAudioReaderStaticHtml(manCfg);
  assert.ok(htmlMan.includes('data-avatar-gender="man"'));
  assert.ok(htmlMan.includes('data-spectrum-style="hexagons"'));
  assert.ok(htmlMan.includes('/api/media/talking-avatar-man.mp4'));

  const css = buildAudioReaderStaticCss();
  assert.ok(css.includes('.vsl-ar-avatar-video'));
  assert.ok(css.includes('.vsl-ar-avatar-hover'));
  assert.ok(css.includes('.vsl-ar-hover-sq'));

  const modJs = buildAudioReaderStaticModuleJs();
  assert.ok(modJs.includes('vslArRenderMatrix'));
  assert.ok(modJs.includes('data-vsl-ar-video'));

  const fbJs = buildAudioReaderFallbackStaticJs();
  assert.ok(fbJs.includes('vslArRenderMatrix'));
  assert.ok(fbJs.includes('data-vsl-ar-video'));
});

test('Floating Pets Animation: optional Media Library click audio markup, CSS, and runtime handler', () => {
  const offCfg = createDefaultBubbleAnimationConfig();
  assert.equal(offCfg.clickAudioEnabled, false);
  const htmlOff = renderBubbleAnimationStaticHtml(offCfg);
  assert.ok(htmlOff.includes('data-click-audio="0"'));
  assert.ok(!htmlOff.includes('data-vsl-pet-audio="true"'));

  const onCfg = normalizeBubbleAnimationConfig({
    petType: 'fox',
    clickAudioEnabled: true,
    clickAudioUrl: '/api/media/sfx-button-click',
    clickAudioVolume: 0.9,
  });
  const htmlOn = renderBubbleAnimationStaticHtml(onCfg, (u) => `assets/media/${path.basename(u)}.wav`);
  assert.ok(htmlOn.includes('data-click-audio="1"'));
  assert.ok(htmlOn.includes('data-vsl-pet-trigger="true"'));
  assert.ok(htmlOn.includes('data-vsl-pet-audio="true"'));
  assert.ok(htmlOn.includes('assets/media/sfx-button-click.wav'));

  const css = buildUiArcStaticCss({
    splitButton: false,
    floatingButtons: false,
    expandableCard: false,
    bubbleAnimation: true,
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
    p5js: false,
    audioReader: false,
    mainMenu: false,
    megaMenuMorph: false,
    themeSwitchAnimation: 'none',
    themeSwitchDurationMs: 400,
    videoStories: false,
    carousel3d: false,
    kineticText: false,
    vfxImage: false,
    vinylPlayer: false,
    musicAnimator: false,
  });
  assert.ok(css.includes('.vsl-pam-actor-btn'));

  const js = buildUiArcStaticJs({
    splitButton: false,
    floatingButtons: false,
    expandableCard: false,
    bubbleAnimation: true,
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
    p5js: false,
    audioReader: false,
    mainMenu: false,
    megaMenuMorph: false,
    themeSwitchAnimation: 'none',
    themeSwitchDurationMs: 400,
    videoStories: false,
    carousel3d: false,
    kineticText: false,
    vfxImage: false,
    vinylPlayer: false,
    musicAnimator: false,
  });
  assert.ok(js.includes('data-vsl-pet-trigger'));
  assert.ok(js.includes('data-vsl-pet-audio'));
});

test('Static site export bundles talking presenter MP4 videos and Floating Pet click audio offline', async () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-upgrade4-'));
  const outDir = path.join(workDir, 'public');
  try {
    const store = new FlatFileCmsStore(workDir);
    const state = store.getState();
    state.pages.push({
      ...state.pages[0],
      id: 'pg-upgrade4',
      title: 'Showcase Four Upgrades',
      slug: 'showcase-four-upgrades',
      editorMode: 'blocks',
      contentMarkdown: '',
      status: 'published',
      hidden: false,
      is404: false,
      seo: {
        metaTitle: 'Showcase Four Upgrades',
        metaDescription: 'Test page',
        canonicalUrl: '',
        ogImage: '',
        focusKeyword: '',
        noIndex: false,
      },
      blocks: [
        {
          id: 'blk-vinyl-tt',
          type: 'vinyl_player',
          data: {
            vinylPlayer: {
              ...createDefaultVinylPlayerConfig(),
              deckMode: 'turntable',
              fullWidth: true,
            },
          },
        },
        {
          id: 'blk-ma-40',
          type: 'music_animator',
          data: {
            musicAnimator: {
              ...createDefaultMusicAnimatorConfig(),
              fullWidth: true,
              palettePreset: MUSIC_ANIMATOR_PALETTES[25].id,
            },
          },
        },
        {
          id: 'blk-ar-woman',
          type: 'audio_reader',
          data: {
            audioReader: {
              ...createDefaultAudioReaderConfig('/api/media/demo-audio', 'Woman Presenter Cut'),
              talkingAvatarEnabled: true,
              talkingAvatarGender: 'woman',
              spectrumStyle: 'squares',
            },
          },
        },
        {
          id: 'blk-ar-man',
          type: 'audio_reader',
          data: {
            audioReader: {
              ...createDefaultAudioReaderConfig('/api/media/demo-audio-2', 'Man Presenter Cut'),
              talkingAvatarEnabled: true,
              talkingAvatarGender: 'man',
              spectrumStyle: 'circles',
            },
          },
        },
        {
          id: 'blk-pet-sfx',
          type: 'bubble_animation',
          data: {
            bubbleAnimation: {
              ...createDefaultBubbleAnimationConfig(),
              petType: 'cat',
              clickAudioEnabled: true,
              clickAudioUrl: '/api/media/sfx-button-click',
              clickAudioVolume: 0.9,
            },
          },
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await buildStaticSiteZip(state, outDir);

    const pageHtml = fs.readFileSync(path.join(outDir, 'showcase-four-upgrades.html'), 'utf8');
    assert.ok(pageHtml.includes('data-deck-mode="turntable"'));
    assert.ok(pageHtml.includes('assets/media/talking-avatar-woman.mp4'));
    assert.ok(pageHtml.includes('assets/media/talking-avatar-man.mp4'));
    assert.ok(pageHtml.includes('assets/media/sfx-button-click.wav'));

    assert.ok(fs.existsSync(path.join(outDir, 'assets', 'media', 'talking-avatar-woman.mp4')));
    assert.ok(fs.existsSync(path.join(outDir, 'assets', 'media', 'talking-avatar-man.mp4')));
    assert.ok(fs.existsSync(path.join(outDir, 'assets', 'media', 'sfx-button-click.wav')));
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});
