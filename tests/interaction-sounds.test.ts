import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import {
  buildStaticInteractionSoundsRuntimeJs,
  clampVolumePercent,
  DEFAULT_INTERACTION_SOUNDS_CONFIG,
  hasAnyActiveInteractionSound,
  normalizeInteractionSoundsConfig,
  sanitizeAudioMediaUrl,
} from '../src/utils/interactionSounds';
import {
  FLOATING_PET_PRESETS,
  normalizeFloatingPetType,
  renderFloatingPetSvgMarkup,
} from '../src/utils/floatingPets';
import {
  normalizeBubbleAnimationConfig,
  renderBubbleAnimationStaticHtml,
} from '../src/utils/uiArcBlocks';
import { getDemoAudioBuffer, resolveDemoAudioIdFromUrl } from '../server/demoAudio';
import { FlatFileCmsStore } from '../server/storage';
import { buildStaticSiteZip } from '../server/exporter';

test('built-in UI click SFX generate 5 distinct valid RIFF/WAVE audio buffers including search', () => {
  const ids = [
    'sfx-menu-click',
    'sfx-submenu-click',
    'sfx-link-click',
    'sfx-button-click',
    'sfx-search-click',
  ] as const;

  const buffers = ids.map((id) => getDemoAudioBuffer(id));
  for (let i = 0; i < ids.length; i++) {
    const buf = buffers[i];
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WAVE');
    assert.ok(buf.length > 6000, `${ids[i]} should contain PCM audio payload`);
    assert.equal(resolveDemoAudioIdFromUrl(`/api/media/${ids[i]}`), ids[i]);
  }

  // Confirm all 5 click sounds are genuinely distinct audio waveforms
  for (let i = 0; i < buffers.length; i++) {
    for (let j = i + 1; j < buffers.length; j++) {
      assert.ok(
        !buffers[i].equals(buffers[j]),
        `${ids[i]} and ${ids[j]} must have distinct waveforms`
      );
    }
  }
});

test('normalizeInteractionSoundsConfig clamps volumes, sanitizes URLs, includes search, and supports optional disable', () => {
  assert.equal(clampVolumePercent(-20), 0);
  assert.equal(clampVolumePercent(145), 100);
  assert.equal(sanitizeAudioMediaUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeAudioMediaUrl('data:text/html,<script>1</script>'), '');
  assert.equal(sanitizeAudioMediaUrl('/api/media/sfx-search-click'), '/api/media/sfx-search-click');
  assert.equal(sanitizeAudioMediaUrl('data:audio/wav;base64,UklGRg=='), 'data:audio/wav;base64,UklGRg==');

  const cfg = normalizeInteractionSoundsConfig({
    enabled: true,
    menu: { enabled: true, audioUrl: '/api/media/sfx-menu-click', volume: 120 },
    submenu: { enabled: true, audioUrl: 'javascript:evil()', volume: -5 },
    link: { enabled: false, audioUrl: '/api/media/sfx-link-click', volume: 42 },
    button: { enabled: true, audioUrl: '/api/media/sfx-button-click', volume: 85 },
    search: { enabled: true, audioUrl: '/api/media/sfx-search-click', volume: 78 },
  });

  assert.equal(cfg.enabled, true);
  assert.equal(cfg.menu.volume, 100);
  assert.equal(cfg.submenu.audioUrl, '');
  assert.equal(cfg.submenu.volume, 0);
  assert.equal(cfg.link.enabled, false);
  assert.equal(cfg.button.volume, 85);
  assert.equal(cfg.search.volume, 78);
  assert.equal(hasAnyActiveInteractionSound(cfg), true);

  // Disabled master toggle yields zero emitted static JS
  const disabledJs = buildStaticInteractionSoundsRuntimeJs(
    { ...DEFAULT_INTERACTION_SOUNDS_CONFIG, enabled: false },
    (u) => u
  );
  assert.equal(disabledJs, '');
});

test('static HTML5 export tree-shakes sounds when disabled and emits Web Audio + search + navigation deferral when enabled', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-sfx-export-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const initial = store.getState();

    // Verify all 5 built-in click SFX exist in Media Library
    const mediaUrls = new Set(initial.media.map((m) => m.url));
    assert.ok(mediaUrls.has('/api/media/sfx-menu-click'));
    assert.ok(mediaUrls.has('/api/media/sfx-submenu-click'));
    assert.ok(mediaUrls.has('/api/media/sfx-link-click'));
    assert.ok(mediaUrls.has('/api/media/sfx-button-click'));
    assert.ok(mediaUrls.has('/api/media/sfx-search-click'));

    // 1. Export when disabled -> zero SFX assets & zero sound runtime
    const disabledArtifacts = await buildStaticSiteZip(initial);
    const disabledZip = await JSZip.loadAsync(disabledArtifacts.zipBuffer);
    assert.equal(disabledZip.file('assets/media/sfx-menu-click.wav'), null);
    assert.equal(disabledZip.file('assets/media/sfx-search-click.wav'), null);
    assert.ok(!(disabledArtifacts.files['assets/site-fx.js'] || '').includes('sfxMap'));

    // 2. Enable with all 5 distinct Media Library sounds and custom per-effect volumes
    const enabledState = store.updateState((s) => {
      s.siteSettings.interactionSounds = {
        enabled: true,
        applyInAdmin: true,
        menu: { enabled: true, audioUrl: '/api/media/sfx-menu-click', volume: 80 },
        submenu: { enabled: true, audioUrl: '/api/media/sfx-submenu-click', volume: 55 },
        link: { enabled: true, audioUrl: '/api/media/sfx-link-click', volume: 40 },
        button: { enabled: true, audioUrl: '/api/media/sfx-button-click', volume: 95 },
        search: { enabled: true, audioUrl: '/api/media/sfx-search-click', volume: 75 },
      };
    });

    const enabledArtifacts = await buildStaticSiteZip(enabledState);
    const enabledZip = await JSZip.loadAsync(enabledArtifacts.zipBuffer);
    const runtimeJs = enabledArtifacts.files['assets/site-fx.js'] || '';

    assert.ok(enabledZip.file('assets/media/sfx-menu-click.wav'), 'menu WAV bundled');
    assert.ok(enabledZip.file('assets/media/sfx-submenu-click.wav'), 'submenu WAV bundled');
    assert.ok(enabledZip.file('assets/media/sfx-link-click.wav'), 'link WAV bundled');
    assert.ok(enabledZip.file('assets/media/sfx-button-click.wav'), 'button WAV bundled');
    assert.ok(enabledZip.file('assets/media/sfx-search-click.wav'), 'search WAV bundled');
    assert.ok(runtimeJs.includes('assets/media/sfx-menu-click.wav'));
    assert.ok(runtimeJs.includes('assets/media/sfx-submenu-click.wav'));
    assert.ok(runtimeJs.includes('assets/media/sfx-link-click.wav'));
    assert.ok(runtimeJs.includes('assets/media/sfx-button-click.wav'));
    assert.ok(runtimeJs.includes('assets/media/sfx-search-click.wav'));
    assert.ok(runtimeJs.includes('decodeAudioData'), 'uses Web Audio API decoding in exported CMS');
    assert.ok(runtimeJs.includes('shouldDeferNavigation'), 'defers same-tab link navigation so click audio finishes');
    assert.ok(runtimeJs.includes('0.75'), 'search volume 75% serialized');
    assert.ok(runtimeJs.includes('0.95'), 'button volume 95% serialized');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Floating Pets Animation supports 6 distinct customizable animated pets with clean static HTML', () => {
  assert.equal(FLOATING_PET_PRESETS.length, 6);
  const expectedIds = ['bubble', 'cat', 'fox', 'owl', 'bot', 'axolotl'] as const;
  assert.deepEqual(
    FLOATING_PET_PRESETS.map((p) => p.id),
    [...expectedIds]
  );
  assert.equal(normalizeFloatingPetType('unknown-pet'), 'bubble');
  assert.equal(normalizeFloatingPetType('axolotl'), 'axolotl');

  const renderedSvgs = new Set<string>();
  for (const petType of expectedIds) {
    const cfg = normalizeBubbleAnimationConfig({
      petType,
      bubbleSizePx: 120,
      sphereColor: '#fde68a',
      accentColor: '#7c3aed',
      eyeColor: '#0f172a',
      mood: 'happy',
      speed: 1.4,
      showSpeechBubble: true,
      speechText: `Hello from ${petType}!`,
    });
    assert.equal(cfg.petType, petType);
    const svg = renderFloatingPetSvgMarkup(cfg, `test_${petType}`);
    assert.ok(svg.includes(`vsl-pet-${petType}`), `${petType} SVG must carry pet class`);
    renderedSvgs.add(svg);

    const html = renderBubbleAnimationStaticHtml(cfg);
    assert.ok(html.includes(`data-pet="${petType}"`), `${petType} static HTML must declare data-pet`);
    assert.ok(html.includes(`Hello from ${petType}!`), `${petType} speech text rendered`);
    assert.ok(!html.includes('vsl-bub-plan'), 'must never emit legacy pricing cards');
  }

  assert.equal(renderedSvgs.size, 6, 'all 6 pets must produce genuinely distinct SVG geometry');
});
