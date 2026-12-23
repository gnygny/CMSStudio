import type { MusicAnimatorConfig } from '../types/cms';
import {
  MUSIC_ANIMATOR_VISUAL_IDS,
  normalizeMusicAnimatorConfig,
} from './musicAnimatorCatalog';

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderMusicAnimatorStaticHtml(
  rawCfg?: Partial<MusicAnimatorConfig>,
  mapUrl?: (u: string) => string,
  scrollAttr = ''
): string {
  const cfg = normalizeMusicAnimatorConfig(rawCfg);
  const resolvedFallbackAudio = cfg.fallbackAudioUrl
    ? mapUrl
      ? mapUrl(cfg.fallbackAudioUrl)
      : cfg.fallbackAudioUrl
    : '';

  const payload = {
    activeVisualId: cfg.activeVisualId,
    timelineMode: cfg.useTimeline,
    timelineTrigger: cfg.timelineTrigger,
    loopTimeline: cfg.timelineLoop,
    autoplayTimeline: cfg.timelineAutoplay,
    timeline: cfg.clips,
    bgColor: cfg.backgroundColor,
    transparentBackground: cfg.transparentBackground,
    primaryColor: cfg.primaryColor,
    secondaryColor: cfg.secondaryColor,
    accentColor: cfg.accentColor,
    sensitivity: cfg.sensitivity,
    smoothing: cfg.smoothing,
    beatPunch: cfg.beatPunch,
    motionSpeed: cfg.motionSpeed,
    density: cfg.density,
    glowIntensity: cfg.glowIntensity,
    ambientIdleMotion: cfg.ambientIdleMotion,
    swipeEnabled: cfg.enableSwipe,
    swipeTransition: cfg.transitionStyle,
    transitionDurationMs: cfg.transitionDurationMs,
    showNavArrows: cfg.showNavArrows,
    showDotBar: cfg.showDotBar,
    showFullscreenButton: cfg.showFullscreenButton,
    showAudioSourceBadge: cfg.showAudioSourceBadge,
    listenToAllPageAudio: cfg.listenToAllPageAudio,
    fallbackAudioUrl: resolvedFallbackAudio,
    allVisualIds: MUSIC_ANIMATOR_VISUAL_IDS,
  };

  const initialVisualId =
    cfg.useTimeline && cfg.clips.length > 0
      ? cfg.clips[0].visualId
      : cfg.activeVisualId;

  const styleVars = [
    `--vsl-ma-h:${cfg.heightPx}px`,
    `--vsl-ma-r:${cfg.fullWidth ? 0 : cfg.borderRadiusPx}px`,
    `--vsl-ma-bg:${cfg.transparentBackground ? 'transparent' : cfg.backgroundColor}`,
    `--vsl-ma-primary:${cfg.primaryColor}`,
    `--vsl-ma-accent:${cfg.accentColor}`,
  ].join(';');

  const rootClasses = [
    'vsl-ma-root',
    cfg.fullWidth ? 'is-full-width' : '',
    cfg.transparentBackground ? 'is-transparent' : '',
    cfg.enableSwipe ? 'is-swipeable' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const dotCount =
    cfg.useTimeline && cfg.clips.length > 1 ? cfg.clips.length : Math.min(12, MUSIC_ANIMATOR_VISUAL_IDS.length);
  const dotsHtml = cfg.showDotBar
    ? `<div class="vsl-ma-dots" data-vsl-ma-dots="true" role="tablist" aria-label="Visualization sequence">${Array.from(
        { length: dotCount },
        (_, i) =>
          `<button type="button" class="vsl-ma-dot${i === 0 ? ' is-active' : ''}" data-vsl-ma-dot="${i}" aria-label="Switch visualization ${i + 1}"></button>`
      ).join('')}</div>`
    : '';

  const navArrowsHtml = cfg.showNavArrows
    ? `<button type="button" class="vsl-ma-nav vsl-ma-prev" data-vsl-ma-prev="true" aria-label="Previous visualization"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></button>
      <button type="button" class="vsl-ma-nav vsl-ma-next" data-vsl-ma-next="true" aria-label="Next visualization"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg></button>`
    : '';

  const fallbackAudioHtml = resolvedFallbackAudio
    ? `<audio class="vsl-ma-fallback-audio" data-vsl-ma-audio="true" preload="none" loop crossorigin="anonymous" src="${escapeHtml(resolvedFallbackAudio)}"></audio>`
    : '';

  const fallbackBtnHtml = resolvedFallbackAudio
    ? `<button type="button" class="vsl-ma-ctrl-btn" data-vsl-ma-audio-toggle="true" aria-label="Play or pause built-in audio track" title="Play / Pause track"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg></button>`
    : '';

  const timelinePlayBtnHtml =
    cfg.useTimeline && cfg.clips.length > 1
      ? `<button type="button" class="vsl-ma-ctrl-btn is-active" data-vsl-ma-timeline-toggle="true" aria-label="Play or pause sequence timeline" title="Play / Pause sequence"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg></button>`
      : '';

  const fullscreenBtnHtml = cfg.showFullscreenButton
    ? `<button type="button" class="vsl-ma-ctrl-btn" data-vsl-ma-fullscreen="true" aria-label="Toggle fullscreen visualization" title="Fullscreen"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg></button>`
    : '';

  const audioBadgeHtml = cfg.showAudioSourceBadge
    ? `<div class="vsl-ma-audio-badge" data-vsl-ma-badge="true" aria-live="polite"><span class="vsl-ma-audio-dot"></span><span class="vsl-ma-audio-label" data-vsl-ma-badge-text="true">Listening</span></div>`
    : '';

  return `<section class="${rootClasses}" data-vsl-music-animator="true" data-audio-live="false" data-audio-source="Idle" data-active-visual="${escapeHtml(initialVisualId)}" data-active-index="0" data-vsl-ma-config="${escapeHtml(JSON.stringify(payload))}" style="${escapeHtml(styleVars)}" tabindex="0"${scrollAttr}>
  <div class="vsl-ma-stage" data-vsl-ma-stage="true">
    <canvas class="vsl-ma-canvas" data-vsl-ma-canvas="true" aria-label="Reactive music visualization"></canvas>
    ${fallbackAudioHtml}
    ${navArrowsHtml}
    <div class="vsl-ma-top-controls">${fallbackBtnHtml}${timelinePlayBtnHtml}${fullscreenBtnHtml}</div>
    ${audioBadgeHtml}
    ${dotsHtml}
  </div>
</section>`;
}

export function buildMusicAnimatorStaticCss(): string {
  return `
/* Music Animator — 45 Zero-Text Reactive Visualizations */
.vsl-ma-root {
  position: relative;
  width: 100%;
  margin: 2rem auto;
  border-radius: var(--vsl-ma-r, 16px);
  overflow: hidden;
  background: var(--vsl-ma-bg, #0b0e14);
  outline: none;
  box-shadow: 0 24px 60px -28px rgba(4, 8, 18, 0.55);
  border: 1px solid rgba(111, 135, 196, 0.16);
}
.vsl-ma-root.is-transparent {
  background: transparent;
  box-shadow: none;
  border-color: transparent;
}
.vsl-ma-root.is-full-width {
  width: 100vw;
  max-width: 100vw;
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
  border-radius: 0;
  border-left: none;
  border-right: none;
}
.vsl-ma-stage {
  position: relative;
  width: 100%;
  height: var(--vsl-ma-h, 460px);
  min-height: 240px;
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
  touch-action: pan-y;
}
.vsl-ma-root.is-swipeable .vsl-ma-stage {
  cursor: grab;
}
.vsl-ma-root.is-swipeable .vsl-ma-stage.is-dragging {
  cursor: grabbing;
}
.vsl-ma-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
.vsl-ma-fallback-audio {
  display: none;
}
.vsl-ma-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.24);
  background: rgba(11, 14, 20, 0.54);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: #e2e8f0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.22s ease, transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
  z-index: 6;
}
.vsl-ma-root:hover .vsl-ma-nav,
.vsl-ma-root:focus-within .vsl-ma-nav {
  opacity: 0.92;
}
.vsl-ma-nav:hover {
  opacity: 1;
  background: rgba(15, 23, 42, 0.85);
  border-color: var(--vsl-ma-accent, #e5a324);
  color: #ffffff;
}
.vsl-ma-prev { left: 14px; }
.vsl-ma-next { right: 14px; }
.vsl-ma-top-controls {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  z-index: 6;
  opacity: 0.32;
  transition: opacity 0.22s ease;
}
.vsl-ma-root:hover .vsl-ma-top-controls,
.vsl-ma-root:focus-within .vsl-ma-top-controls {
  opacity: 1;
}
.vsl-ma-ctrl-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.24);
  background: rgba(11, 14, 20, 0.62);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: #e2e8f0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}
.vsl-ma-ctrl-btn:hover,
.vsl-ma-ctrl-btn.is-active {
  border-color: var(--vsl-ma-accent, #e5a324);
  color: #ffffff;
  background: rgba(15, 23, 42, 0.85);
}
.vsl-ma-audio-badge {
  position: absolute;
  bottom: 12px;
  left: 14px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.78);
  border: 1px solid rgba(148, 163, 184, 0.28);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: #f1f5f9;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.04em;
  z-index: 6;
  opacity: 0.72;
  transition: opacity 0.25s ease, border-color 0.25s ease;
  pointer-events: none;
}
.vsl-ma-root[data-audio-live="true"] .vsl-ma-audio-badge,
.vsl-ma-root:hover .vsl-ma-audio-badge {
  opacity: 0.94;
}
.vsl-ma-root[data-audio-live="true"] .vsl-ma-audio-badge {
  border-color: rgba(229, 163, 36, 0.5);
  color: #f8fafc;
}
.vsl-ma-audio-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #64748b;
  transition: background-color 0.2s ease, box-shadow 0.2s ease;
}
.vsl-ma-root[data-audio-live="true"] .vsl-ma-audio-dot {
  background: var(--vsl-ma-accent, #e5a324);
  box-shadow: 0 0 8px var(--vsl-ma-accent, #e5a324);
}
.vsl-ma-dots {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(11, 14, 20, 0.52);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(148, 163, 184, 0.16);
  z-index: 6;
  opacity: 0.45;
  transition: opacity 0.22s ease;
}
.vsl-ma-root:hover .vsl-ma-dots,
.vsl-ma-root:focus-within .vsl-ma-dots {
  opacity: 1;
}
.vsl-ma-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  border: none;
  padding: 0;
  background: rgba(148, 163, 184, 0.45);
  cursor: pointer;
  transition: width 0.22s ease, background-color 0.22s ease;
}
.vsl-ma-dot.is-active {
  width: 20px;
  background: var(--vsl-ma-accent, #e5a324);
}
.vsl-ma-root:fullscreen,
.vsl-ma-root:-webkit-full-screen {
  width: 100vw !important;
  height: 100vh !important;
  max-width: none !important;
  margin: 0 !important;
  border-radius: 0 !important;
  border: none !important;
}
.vsl-ma-root:fullscreen .vsl-ma-stage,
.vsl-ma-root:-webkit-full-screen .vsl-ma-stage {
  height: 100vh !important;
}
@media (max-width: 640px) {
  .vsl-ma-stage {
    height: min(var(--vsl-ma-h, 460px), 70vh);
  }
  .vsl-ma-nav {
    opacity: 0.78;
    width: 34px;
    height: 34px;
  }
  .vsl-ma-top-controls {
    opacity: 0.85;
  }
}
`;
}

/**
 * Self-contained strict-CSP runtime (`assets/music-animator.js`).
 * - Global shared Web Audio bus hooking ALL `<audio>` & `<video>` blocks on the page
 *   (Vinyl Player, Audio Reader, Music Player, Plyr Media, Video Hero, Video Stories, Fullscreen Media)
 * - Touch swipe & mouse drag-slide transitions (`crossfade`, `slide`, `zoom-morph`, `wipe`, `iris`)
 * - Timeline sequencer (seconds or beat-count trigger, loop, autoplay)
 * - All 45 zero-text reactive Canvas 2D visualizations (25 signature + 20 expanded)
 */
export function buildMusicAnimatorStaticJs(): string {
  return `(function(){
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__vslMusicAnimatorInit) return;
  window.__vslMusicAnimatorInit = true;

  var ALL_VISUAL_IDS = ${JSON.stringify(MUSIC_ANIMATOR_VISUAL_IDS)};

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function hexToRgb(hex) {
    var clean = String(hex || '#6f87c4').trim();
    var m = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(clean);
    if (!m) return [111, 135, 196];
    var r = m[1];
    if (r.length === 3) return [parseInt(r[0]+r[0],16), parseInt(r[1]+r[1],16), parseInt(r[2]+r[2],16)];
    return [parseInt(r.slice(0,2),16), parseInt(r.slice(2,4),16), parseInt(r.slice(4,6),16)];
  }
  function rgba(rgb, a) {
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  }
  function lerpRgb(a, b, t) {
    var k = clamp(t, 0, 1);
    return [Math.round(a[0]+(b[0]-a[0])*k), Math.round(a[1]+(b[1]-a[1])*k), Math.round(a[2]+(b[2]-a[2])*k)];
  }
  function hash01(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }
  function noise2(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y);
    var fx = x - ix, fy = y - iy;
    var u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    var a = hash01(ix + iy * 57), b = hash01(ix + 1 + iy * 57);
    var c = hash01(ix + (iy + 1) * 57), d = hash01(ix + 1 + (iy + 1) * 57);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function detectLabel(el) {
    if (!el || !el.closest) return 'Page Audio';
    if (el.closest('[data-vsl-vinyl-player]')) return 'Vinyl Player';
    if (el.closest('[data-vsl-audio-reader]')) return 'Audio Reader';
    if (el.closest('.vsl-music-player, .music-player')) return 'Music Player';
    if (el.closest('[data-vsl-video-stories]')) return 'Video Stories';
    if (el.closest('[data-vsl-video-hero]')) return 'Video Hero';
    if (el.closest('[data-vsl-music-animator]')) return 'Animator Track';
    return el.tagName === 'VIDEO' ? 'Page Video' : 'Page Audio';
  }

  function getBus() {
    if (window.__vslMusicAudioBus) return window.__vslMusicAudioBus;
    var bus = {
      ctx: null,
      hooked: new WeakMap(),
      elements: new Set(),
      activeElement: null,
      prevBass: 0.15,
      prevMid: 0.15,
      prevHigh: 0.12,
      kickEnv: 0,
      snareEnv: 0,
      hatEnv: 0,
      beatCount: 0,
      lastBeatAt: 0,
      smoothedBins: new Float32Array(64),
      smoothedWave: new Float32Array(64)
    };

    function ensureCtx() {
      if (bus.ctx) {
        if (bus.ctx.state === 'suspended') {
          try { bus.ctx.resume().catch(function(){}); } catch(e) {}
        }
        return bus.ctx;
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { bus.ctx = new AC(); return bus.ctx; } catch(e) { return null; }
    }

    function hookMedia(el) {
      if (!el || bus.hooked.has(el)) return;
      bus.elements.add(el);
      var ctx = ensureCtx();
      if (!ctx) return;
      try {
        var src = ctx.createMediaElementSource(el);
        var analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;
        src.connect(analyser);
        analyser.connect(ctx.destination);
        bus.hooked.set(el, {
          analyser: analyser,
          freq: new Uint8Array(analyser.frequencyBinCount),
          wave: new Uint8Array(analyser.frequencyBinCount),
          label: detectLabel(el)
        });
      } catch(e) {
        // Fallback clock envelope handles CORS/already-captured media
      }
    }

    document.addEventListener('play', function(ev) {
      var t = ev.target;
      if (t && (t.tagName === 'AUDIO' || t.tagName === 'VIDEO')) {
        bus.elements.add(t);
        bus.activeElement = t;
        hookMedia(t);
      }
    }, true);

    var scan = function() {
      document.querySelectorAll('audio, video').forEach(function(el) {
        bus.elements.add(el);
        if (!el.paused && !el.ended && el.readyState >= 2) {
          bus.activeElement = el;
          hookMedia(el);
        }
      });
    };
    scan();
    try {
      var mo = new MutationObserver(scan);
      mo.observe(document.documentElement, { childList: true, subtree: true });
    } catch(e) {}

    window.__vslMusicAudioBus = bus;
    return bus;
  }

  function sampleAudio(cfg, nowSec, dt, localAudio) {
    var bus = getBus();
    var bins = new Float32Array(64);
    var wave = new Float32Array(64);
    var isLive = false;
    var sourceLabel = 'Ambient';
    var playing = null;

    if (cfg.listenToAllPageAudio) {
      if (bus.activeElement && !bus.activeElement.paused && !bus.activeElement.ended) {
        playing = bus.activeElement;
      } else {
        bus.elements.forEach(function(el) {
          if (!playing && el && !el.paused && !el.ended && el.readyState >= 1) {
            playing = el;
          }
        });
      }
    } else if (localAudio && !localAudio.paused && !localAudio.ended) {
      playing = localAudio;
    }

    var sens = clamp(cfg.sensitivity || 1.25, 0.3, 3.0);

    if (playing) {
      isLive = true;
      sourceLabel = detectLabel(playing);
      var rec = bus.hooked.get(playing);
      var gotFft = false;
      if (rec) {
        rec.analyser.getByteFrequencyData(rec.freq);
        rec.analyser.getByteTimeDomainData(rec.wave);
        var sum = 0;
        for (var i = 0; i < 64; i++) {
          var v = (rec.freq[Math.min(rec.freq.length - 1, Math.floor(i * 1.4))] / 255) * sens;
          bins[i] = clamp(v, 0, 1);
          sum += bins[i];
          var wi = Math.min(rec.wave.length - 1, Math.floor((i / 64) * rec.wave.length));
          wave[i] = clamp(((rec.wave[wi] - 128) / 128) * sens, -1, 1);
        }
        gotFft = sum > 0.04;
      }
      if (!gotFft) {
        var pt = playing.currentTime || nowSec;
        var beatPhase = (pt * 2.0) % 1;
        var kick = Math.pow(Math.max(0, 1 - beatPhase * 4.0), 2.1);
        var snare = Math.pow(Math.max(0, 1 - Math.abs(((pt * 2.0) % 2) - 1) * 4.5), 2.2);
        for (var j = 0; j < 64; j++) {
          var u = j / 63;
          var e = (u < 0.2 ? kick * 0.92 : 0) +
                  (u >= 0.16 && u < 0.55 ? snare * 0.72 + Math.abs(Math.sin(pt * 5.2 + j * 0.37)) * 0.42 : 0) +
                  (u >= 0.5 ? Math.abs(Math.sin(pt * 11 + j * 0.65)) * 0.44 : 0);
          bins[j] = clamp(e * sens, 0, 1);
          wave[j] = clamp(Math.sin(pt * 14 + u * 16) * (0.35 + kick * 0.55), -1, 1);
        }
      }
    } else if (cfg.ambientIdleMotion !== false) {
      var sp = clamp(cfg.motionSpeed || 1, 0.25, 2.5);
      var t = nowSec * sp;
      var idleBeat = Math.pow(Math.max(0, 1 - ((t * 1.15) % 1) * 3.8), 2.3);
      for (var k = 0; k < 64; k++) {
        var uk = k / 63;
        var env = 0.16 + idleBeat * (1 - uk) * 0.34 + 0.14 * Math.sin(t * 1.9 + k * 0.31) * Math.cos(t * 0.7 + k * 0.17);
        bins[k] = clamp(env * Math.min(1.4, sens), 0.04, 0.85);
        wave[k] = Math.sin(t * 4.2 + uk * 11) * (0.2 + idleBeat * 0.22);
      }
    }

    var sm = clamp(cfg.smoothing != null ? cfg.smoothing : 0.72, 0.05, 0.94);
    for (var m = 0; m < 64; m++) {
      bus.smoothedBins[m] = bus.smoothedBins[m] * sm + bins[m] * (1 - sm);
      bus.smoothedWave[m] = bus.smoothedWave[m] * (sm * 0.8) + wave[m] * (1 - sm * 0.8);
    }

    var avg = function(a, b) {
      var s = 0;
      for (var i = a; i < b; i++) s += bus.smoothedBins[i];
      return s / Math.max(1, b - a);
    };
    var sub = avg(0, 4), bass = avg(4, 10), lowMid = avg(10, 18), mid = avg(18, 32), highMid = avg(32, 48), high = avg(48, 64);
    var level = clamp(sub * 0.22 + bass * 0.24 + lowMid * 0.18 + mid * 0.16 + highMid * 0.12 + high * 0.08, 0, 1);

    var bassRaw = (sub + bass) * 0.5;
    var flux = bassRaw - bus.prevBass;
    bus.prevBass = bus.prevBass * 0.82 + bassRaw * 0.18;
    var beatTriggered = false;
    if (flux > 0.065 && nowSec - bus.lastBeatAt > 0.24) {
      bus.kickEnv = 1;
      bus.beatCount += 1;
      bus.lastBeatAt = nowSec;
      beatTriggered = true;
    } else {
      bus.kickEnv = Math.max(0, bus.kickEnv - dt * 3.6);
    }
    var mFlux = mid - bus.prevMid;
    bus.prevMid = bus.prevMid * 0.84 + mid * 0.16;
    if (mFlux > 0.055) bus.snareEnv = Math.min(1, bus.snareEnv + 0.7);
    else bus.snareEnv = Math.max(0, bus.snareEnv - dt * 4.2);

    var hFlux = high - bus.prevHigh;
    bus.prevHigh = bus.prevHigh * 0.85 + high * 0.15;
    if (hFlux > 0.05) bus.hatEnv = Math.min(1, bus.hatEnv + 0.75);
    else bus.hatEnv = Math.max(0, bus.hatEnv - dt * 6.0);

    var num = 0, den = 0.001;
    for (var c = 0; c < 64; c++) { num += (c / 63) * bus.smoothedBins[c]; den += bus.smoothedBins[c]; }

    return {
      time: nowSec, dt: dt,
      sub: sub, bass: bass, lowMid: lowMid, mid: mid, highMid: highMid, high: high, level: level,
      kick: clamp(bus.kickEnv * (cfg.beatPunch || 1.15), 0, 1.5),
      snare: clamp(bus.snareEnv * (cfg.beatPunch || 1.15), 0, 1.5),
      hat: clamp(bus.hatEnv * (cfg.beatPunch || 1.15), 0, 1.5),
      beatCount: bus.beatCount,
      beatTriggered: beatTriggered,
      centroid: clamp(num / den, 0, 1),
      bins: bus.smoothedBins,
      wave: bus.smoothedWave,
      isLiveAudio: isLive,
      sourceLabel: sourceLabel
    };
  }

  function createState() {
    var ridgeline = [];
    for (var i = 0; i < 24; i++) ridgeline.push(new Float32Array(44));
    var flow = [];
    for (var f = 0; f < 130; f++) flow.push({ x: Math.random(), y: Math.random(), life: Math.random() });
    var spec = [];
    for (var s = 0; s < 36; s++) spec.push(new Float32Array(44));
    var osc = [];
    for (var o = 0; o < 12; o++) osc.push(new Float32Array(44));
    var seq = [];
    for (var q = 0; q < 6; q++) seq.push(new Array(24).fill(0));
    return {
      ridgeline: ridgeline,
      blips: [],
      events: [],
      flow: flow,
      peaks: new Float32Array(48),
      spec: spec,
      osc: osc,
      ripples: [],
      seq: seq,
      seqCur: 0,
      seqTimer: 0
    };
  }

  // Pure Canvas 2D renderer for all 45 zero-text visualizations
  function renderVisual(ctx, id, w, h, a, cfg, st, cInt, cSpd) {
    if (w <= 2 || h <= 2) return;
    var bgRgb = hexToRgb(cfg.bgColor || '#0b0e14');
    var pRgb = hexToRgb(cfg.primaryColor || '#6f87c4');
    var sRgb = hexToRgb(cfg.secondaryColor || '#374c7c');
    var aRgb = hexToRgb(cfg.accentColor || '#e5a324');
    var wRgb = [238, 244, 255];

    var spd = clamp((cfg.motionSpeed || 1) * (cSpd || 1), 0.2, 3.5);
    var amp = clamp(cInt || 1, 0.25, 2.2);
    var dens = clamp(cfg.density || 1, 0.4, 1.8);
    var glow = clamp(cfg.glowIntensity != null ? cfg.glowIntensity : 0.7, 0, 1.6);
    var t = a.time * spd;
    var cx = w * 0.5, cy = h * 0.5, minD = Math.min(w, h);
    var beat = a.kick * amp, snare = a.snare * amp, hat = a.hat * amp, lvl = a.level * amp;

    ctx.save();
    ctx.clearRect(0, 0, w, h);
    if (!cfg.transparentBackground) {
      ctx.fillStyle = cfg.bgColor || '#0b0e14';
      ctx.fillRect(0, 0, w, h);
    }

    var i, j, k, x, y, r, ang, v;

    switch (id) {
      case 'dna_helix': {
        var rungs = Math.round(34 * dens);
        var ampY = h * (0.26 + lvl * 0.12);
        var p1 = [], p2 = [];
        for (i = 0; i <= rungs; i++) {
          var u = i / rungs;
          var px = w * 0.03 + u * w * 0.94;
          var ph = u * Math.PI * 6.5 - t * 2.1;
          var bv = a.bins[Math.min(63, Math.floor(u * 52))] * amp;
          var y1 = cy + Math.sin(ph) * (ampY + bv * h * 0.08);
          var y2 = cy - Math.sin(ph) * (ampY + bv * h * 0.08);
          p1.push([px, y1, Math.cos(ph), bv]);
          p2.push([px, y2, -Math.cos(ph), bv]);
          var acc = bv > 0.55 || (beat > 0.45 && i % 5 === 0);
          ctx.strokeStyle = acc ? rgba(aRgb, 0.85) : rgba(sRgb, 0.34 + Math.abs(Math.sin(ph)) * 0.3);
          ctx.lineWidth = acc ? 1.8 : 1;
          ctx.beginPath(); ctx.moveTo(px, y1); ctx.lineTo(px, y2); ctx.stroke();
        }
        [p1, p2].forEach(function(pts, idx) {
          ctx.beginPath();
          for (i = 0; i < pts.length; i++) { if (i===0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]); }
          ctx.strokeStyle = idx === 0 ? rgba(pRgb, 0.92) : rgba(sRgb, 0.72);
          ctx.lineWidth = idx === 0 ? 2.4 : 1.4;
          ctx.stroke();
          for (i = 0; i < pts.length; i++) {
            var nd = pts[i];
            ctx.fillStyle = nd[3] > 0.56 ? rgba(aRgb, 0.96) : nd[2] > 0.3 ? rgba(wRgb, 0.85) : rgba(pRgb, 0.86);
            ctx.beginPath(); ctx.arc(nd[0], nd[1], 2.5 + Math.max(0, nd[2]) * 2.4 + nd[3] * 2.4, 0, Math.PI * 2); ctx.fill();
          }
        });
        break;
      }
      case 'mixer_faders': {
        var ch = [a.sub, a.bass, a.lowMid, a.mid, a.highMid, a.high, a.level];
        var padX = w * 0.06, padY = h * 0.12, uW = w - padX * 2, uH = h - padY * 2, colW = uW / ch.length;
        var segs = Math.round(24 * dens);
        for (i = 0; i < ch.length; i++) {
          var cx0 = padX + i * colW, val = clamp(ch[i] * amp * 1.15, 0.04, 1);
          if (i > 0) {
            ctx.strokeStyle = rgba(sRgb, 0.25); ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(cx0, padY); ctx.lineTo(cx0, padY + uH); ctx.stroke();
          }
          var mX = cx0 + colW * 0.14, mW = Math.max(7, colW * 0.16), sH = uH / segs;
          for (j = 0; j < segs; j++) {
            var frac = (j + 1) / segs, sy = padY + uH - (j + 1) * sH + 1;
            var lit = frac <= val;
            ctx.fillStyle = lit ? (frac > 0.82 ? rgba(aRgb, 0.95) : i === 3 ? rgba(wRgb, 0.92) : rgba(pRgb, 0.9)) : rgba(sRgb, 0.2);
            ctx.fillRect(mX, sy, mW, Math.max(2, sH - 2.4));
          }
          if (i < ch.length - 1) {
            var trX = cx0 + colW * 0.62;
            ctx.strokeStyle = rgba(sRgb, 0.55); ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(trX, padY + 8); ctx.lineTo(trX, padY + uH - 8); ctx.stroke();
            var knY = padY + uH - 14 - val * (uH - 28), knW = Math.min(34, colW * 0.38);
            ctx.fillStyle = rgba(wRgb, 0.94);
            ctx.fillRect(trX - knW * 0.5, knY - 7, knW, 14);
            ctx.fillStyle = rgba(bgRgb, 0.85);
            ctx.fillRect(trX - knW * 0.5, knY - 1, knW, 2);
          } else {
            var m2X = mX + mW + 4;
            for (j = 0; j < segs; j++) {
              var f2 = (j + 1) / segs, sy2 = padY + uH - (j + 1) * sH + 1;
              ctx.fillStyle = f2 <= val * 0.95 ? rgba(pRgb, 0.88) : rgba(sRgb, 0.18);
              ctx.fillRect(m2X, sy2, mW, Math.max(2, sH - 2.4));
            }
          }
        }
        break;
      }
      case 'ridgeline_peaks': {
        var rows = st.ridgeline, cols = rows[0].length;
        for (i = rows.length - 1; i > 0; i--) rows[i].set(rows[i - 1]);
        for (j = 0; j < cols; j++) rows[0][j] = clamp(a.bins[Math.floor((j / cols) * 58)] * amp, 0, 1);
        var lP = w * 0.04, rP = w * 0.14, tP = h * 0.1, bP = h * 0.06, plotW = w - lP - rP, plotH = h - tP - bP;
        var hl = Math.floor(rows.length * 0.52);
        for (i = rows.length - 1; i >= 0; i--) {
          var by = tP + (1 - i / (rows.length - 1)) * plotH;
          var rAmp = (h / rows.length) * 3.1;
          ctx.beginPath(); ctx.moveTo(lP, by);
          for (j = 0; j < cols; j++) {
            x = lP + (j / (cols - 1)) * plotW;
            var pk = rows[i][j] * Math.sin((j / (cols - 1)) * Math.PI);
            ctx.lineTo(x, by - pk * rAmp);
          }
          ctx.lineTo(lP + plotW, by);
          if (!cfg.transparentBackground) { ctx.fillStyle = rgba(bgRgb, 0.92); ctx.fill(); }
          ctx.strokeStyle = i === hl ? rgba(aRgb, 0.96) : rgba(pRgb, 0.34 + (1 - i / rows.length) * 0.54);
          ctx.lineWidth = i === hl ? 2.1 : 1.1;
          ctx.stroke();
          var rSum = 0; for (j = 0; j < cols; j++) rSum += rows[i][j];
          ctx.fillStyle = i === hl ? rgba(aRgb, 0.9) : rgba(pRgb, 0.65);
          ctx.fillRect(lP + plotW + 14, by - 2.5, Math.max(4, (rSum / cols) * rP * 1.4), 4);
        }
        break;
      }
      case 'radar_sweep': {
        r = minD * 0.42;
        var sw = (t * 1.35) % (Math.PI * 2);
        for (i = 1; i <= 4; i++) {
          ctx.strokeStyle = rgba(sRgb, i === 4 ? 0.55 : 0.28); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(cx, cy, (r * i) / 4, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.strokeStyle = rgba(sRgb, 0.32);
        ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
        for (i = 0; i < 16; i++) {
          var a0 = sw - (i / 16) * 0.72, a1 = sw - ((i + 1) / 16) * 0.72;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a1, a0); ctx.closePath();
          ctx.fillStyle = rgba(pRgb, (1 - i / 16) * 0.2); ctx.fill();
        }
        ctx.strokeStyle = rgba(pRgb, 0.95); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(sw) * r, cy + Math.sin(sw) * r); ctx.stroke();
        if (a.beatTriggered || (Math.random() < 0.22 + lvl * 0.35 && st.blips.length < 44)) {
          st.blips.push({ ang: sw + (Math.random() - 0.5) * 0.14, rad: (0.18 + Math.random() * 0.76) * r, life: 1, sz: 2.5 + beat * 4, acc: beat > 0.4 || Math.random() < 0.22 });
        }
        for (i = st.blips.length - 1; i >= 0; i--) {
          var b = st.blips[i]; b.life -= a.dt * 0.45;
          if (b.life <= 0) { st.blips.splice(i, 1); continue; }
          var bx = cx + Math.cos(b.ang) * b.rad, by = cy + Math.sin(b.ang) * b.rad;
          ctx.fillStyle = b.acc ? rgba(aRgb, b.life) : rgba(pRgb, b.life * 0.9);
          ctx.beginPath(); ctx.arc(bx, by, b.sz * (0.6 + b.life * 0.5), 0, Math.PI * 2); ctx.fill();
          if (b.life > 0.55) {
            ctx.strokeStyle = rgba(wRgb, (b.life - 0.55) * 1.1); ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.arc(bx, by, b.sz * 2.4 * (1.2 - b.life), 0, Math.PI * 2); ctx.stroke();
          }
        }
        break;
      }
      case 'radial_pie_meter': {
        r = minD * 0.42;
        for (i = 1; i <= 5; i++) {
          ctx.strokeStyle = rgba(sRgb, 0.24); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(cx, cy, (r * i) / 5, 0, Math.PI * 2); ctx.stroke();
        }
        var sectors = [a.sub, a.bass, a.lowMid, a.mid, a.highMid, a.high];
        var step = (Math.PI * 2) / sectors.length, rot = -Math.PI * 0.5 + t * 0.16;
        for (i = 0; i < sectors.length; i++) {
          var sv = clamp(sectors[i] * amp * 1.15, 0.14, 1);
          var sr = r * (0.2 + sv * 0.8);
          var sa0 = rot + i * step + 0.04, sa1 = rot + (i + 1) * step - 0.04;
          var hi = i === 1 || i === 4;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, sr, sa0, sa1); ctx.closePath();
          ctx.fillStyle = hi ? rgba(aRgb, 0.38 + sv * 0.35) : rgba(pRgb, 0.24 + sv * 0.34); ctx.fill();
          ctx.strokeStyle = hi ? rgba(aRgb, 0.95) : rgba(pRgb, 0.88); ctx.lineWidth = 1.6; ctx.stroke();
        }
        ctx.fillStyle = rgba(bgRgb, cfg.transparentBackground ? 0.4 : 0.95);
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgba(aRgb, 0.9); ctx.lineWidth = 1.6; ctx.stroke();
        break;
      }
      case 'internal_globe': {
        r = minD * (0.37 + beat * 0.045);
        var pts = [];
        for (i = 0; i < 18; i++) {
          var phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
          var th = Math.PI * (1 + Math.sqrt(5)) * i + t * 0.65;
          var bv = a.bins[(i * 3) % 64] * amp;
          var rr = r * (0.72 + bv * 0.34);
          var x3 = rr * Math.sin(phi) * Math.cos(th), y3 = rr * Math.cos(phi), z3 = rr * Math.sin(phi) * Math.sin(th);
          var sc = 1 / (2.4 - z3 / (r * 1.2));
          pts.push([cx + x3 * sc * 1.8, cy + y3 * sc * 1.8, z3, bv]);
        }
        ctx.strokeStyle = rgba(sRgb, 0.42); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        for (i = 0; i < pts.length; i++) {
          for (j = i + 1; j < pts.length; j++) {
            var d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
            if (d < r * 0.95) {
              var ac = (pts[i][3] + pts[j][3]) > 1.05;
              ctx.strokeStyle = ac ? rgba(aRgb, 0.72) : rgba(pRgb, 0.36);
              ctx.lineWidth = ac ? 1.5 : 0.85;
              ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke();
            }
          }
        }
        for (i = 0; i < pts.length; i++) {
          ctx.fillStyle = pts[i][3] > 0.55 ? rgba(aRgb, 0.96) : rgba(wRgb, 0.85);
          ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], 2.5 + pts[i][3] * 3.2, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'dotted_orb': {
        var N = Math.round(280 * dens), rad = minD * (0.37 + beat * 0.05);
        var ry = t * 0.52, rx = Math.sin(t * 0.35) * 0.45;
        for (i = 0; i < N; i++) {
          var y0 = 1 - (i / (N - 1)) * 2, rr0 = Math.sqrt(Math.max(0, 1 - y0 * y0));
          var th = 2.3999632 * i + ry;
          var bv = a.bins[i % 64] * amp;
          var mr = rad * (1 + bv * 0.16);
          var x1 = Math.cos(th) * rr0 * mr, z1 = Math.sin(th) * rr0 * mr, y1 = y0 * mr;
          var y2 = y1 * Math.cos(rx) - z1 * Math.sin(rx), z2 = y1 * Math.sin(rx) + z1 * Math.cos(rx);
          var dp = (z2 + rad) / (2 * rad);
          ctx.fillStyle = bv > 0.58 ? rgba(aRgb, 0.35 + dp * 0.65) : rgba(lerpRgb(sRgb, pRgb, dp), 0.25 + dp * 0.75);
          ctx.beginPath(); ctx.arc(cx + x1, cy + y2, Math.max(0.8, (1.2 + dp * 2.4 + bv * 1.8)), 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'phase_vectorscope': {
        r = minD * 0.41;
        ctx.strokeStyle = rgba(sRgb, 0.32); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r); ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r); ctx.stroke();
        ctx.beginPath();
        for (i = 0; i < 64; i++) {
          var l = a.wave[i], rv = a.wave[(i + 11) % 64];
          var px = cx + (l - rv) * r * 0.68, py = cy - (l + rv) * r * 0.68;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = rgba(pRgb, 0.9); ctx.lineWidth = 1.9; ctx.stroke();
        for (i = 0; i < 64; i += 2) {
          var l2 = a.wave[i], r2 = a.wave[(i + 11) % 64];
          var px2 = cx + (l2 - r2) * r * 0.68, py2 = cy - (l2 + r2) * r * 0.68;
          ctx.fillStyle = Math.abs(l2) > 0.45 ? rgba(aRgb, 0.92) : rgba(wRgb, 0.72);
          ctx.beginPath(); ctx.arc(px2, py2, 1.8 + beat * 2, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'treemap_blocks': {
        var vals = [a.sub, a.bass, a.lowMid, a.mid, a.highMid, a.high, (a.sub+a.mid)*0.5, (a.bass+a.high)*0.5, a.level];
        var pad = 16, x0 = pad, y0 = pad, rw = w - pad * 2, rh = h - pad * 2;
        var rects = [];
        var split = function(rx, ry, rW, rH, idxList, horiz) {
          if (idxList.length === 1) { rects.push({ x: rx, y: ry, w: rW, h: rH, idx: idxList[0] }); return; }
          var half = Math.ceil(idxList.length / 2);
          var left = idxList.slice(0, half), right = idxList.slice(half);
          var sL = 0, sR = 0;
          left.forEach(function(ix){ sL += 0.12 + vals[ix] * amp; });
          right.forEach(function(ix){ sR += 0.12 + vals[ix] * amp; });
          var ratio = sL / (sL + sR);
          if (horiz) {
            split(rx, ry, rW * ratio, rH, left, false);
            split(rx + rW * ratio, ry, rW * (1 - ratio), rH, right, false);
          } else {
            split(rx, ry, rW, rH * ratio, left, true);
            split(rx, ry + rH * ratio, rW, rH * (1 - ratio), right, true);
          }
        };
        split(x0, y0, rw, rh, [0,1,2,3,4,5,6,7,8], w >= h);
        for (i = 0; i < rects.length; i++) {
          var rc = rects[i], en = clamp(vals[rc.idx] * amp, 0.08, 1);
          var ac = rc.idx === 1 || rc.idx === 4 || en > 0.62;
          ctx.fillStyle = ac ? rgba(aRgb, 0.18 + en * 0.44) : rgba(pRgb, 0.12 + en * 0.35);
          ctx.fillRect(rc.x + 3, rc.y + 3, Math.max(2, rc.w - 6), Math.max(2, rc.h - 6));
          ctx.strokeStyle = ac ? rgba(aRgb, 0.9) : rgba(pRgb, 0.65);
          ctx.lineWidth = 1.4;
          ctx.strokeRect(rc.x + 3, rc.y + 3, Math.max(2, rc.w - 6), Math.max(2, rc.h - 6));
        }
        break;
      }
      case 'tilted_grid_matrix': {
        var cols = Math.round(11 * dens), rows = Math.round(7 * dens);
        var cw = (w * 0.84) / cols, ch = (h * 0.78) / rows;
        var ox = w * 0.08, oy = h * 0.11;
        for (i = 0; i < rows; i++) {
          for (j = 0; j < cols; j++) {
            var idx = (i * cols + j) % 64;
            var en = clamp(a.bins[idx] * amp, 0, 1);
            var waveT = Math.sin(t * 2.2 - Math.hypot(j - cols/2, i - rows/2) * 0.55) * 0.5 + 0.5;
            var tilt = (en * 0.8 + waveT * 0.4) * 0.9;
            ctx.save();
            ctx.translate(ox + (j + 0.5) * cw, oy + (i + 0.5) * ch);
            ctx.rotate(tilt);
            var tw = cw * (0.48 + en * 0.34), th = ch * (0.48 + en * 0.34);
            ctx.fillStyle = en > 0.52 ? rgba(aRgb, 0.35 + en * 0.55) : rgba(pRgb, 0.18 + en * 0.55);
            ctx.strokeStyle = en > 0.52 ? rgba(aRgb, 0.95) : rgba(pRgb, 0.7);
            ctx.lineWidth = 1.2;
            ctx.fillRect(-tw/2, -th/2, tw, th);
            ctx.strokeRect(-tw/2, -th/2, tw, th);
            ctx.restore();
          }
        }
        break;
      }
      case 'event_lanes': {
        st.events.unshift([a.kick, a.snare, a.hat, a.level]);
        if (st.events.length > 84) st.events.pop();
        var padY = h * 0.12, lH = (h - padY * 2) / 4;
        for (i = 0; i < 4; i++) {
          var ly = padY + (i + 0.5) * lH;
          ctx.strokeStyle = rgba(sRgb, 0.35); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(w * 0.05, ly); ctx.lineTo(w * 0.95, ly); ctx.stroke();
          for (j = 0; j < st.events.length; j++) {
            var ev = st.events[j][i];
            if (ev < 0.14) continue;
            x = w * 0.94 - (j / 84) * w * 0.88;
            var bh = Math.min(lH * 0.78, ev * lH * 0.9);
            ctx.strokeStyle = i === 0 ? rgba(aRgb, 0.92) : i === 2 ? rgba(wRgb, 0.85) : rgba(pRgb, 0.85);
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(x, ly - bh * 0.5); ctx.lineTo(x, ly + bh * 0.5); ctx.stroke();
          }
        }
        break;
      }
      case 'layered_dunes': {
        var layers = Math.round(7 * dens);
        for (i = 0; i < layers; i++) {
          var f = i / Math.max(1, layers - 1);
          var baseY = h * (0.28 + f * 0.58);
          var en = a.bins[Math.min(63, i * 8)] * amp;
          ctx.beginPath(); ctx.moveTo(0, h);
          for (j = 0; j <= 48; j++) {
            var u = j / 48;
            var wy = baseY - Math.sin(u * Math.PI * (2.2 + i * 0.4) + t * (0.7 + f * 0.5) + i) * (22 + en * 64) - Math.cos(u * 9 - t) * (8 + a.sub * 22);
            ctx.lineTo(u * w, wy);
          }
          ctx.lineTo(w, h); ctx.closePath();
          var col = i === layers - 2 ? aRgb : lerpRgb(sRgb, pRgb, f);
          ctx.fillStyle = rgba(col, 0.22 + f * 0.38); ctx.fill();
          ctx.strokeStyle = rgba(col, 0.85); ctx.lineWidth = i === layers - 2 ? 2 : 1.2; ctx.stroke();
        }
        break;
      }
      case 'flow_ribbon_brush': {
        for (i = 0; i < st.flow.length; i++) {
          var fp = st.flow[i];
          var angF = noise2(fp.x * 3.4 + t * 0.25, fp.y * 3.4 - t * 0.18) * Math.PI * 4;
          var spF = (0.004 + lvl * 0.012 + beat * 0.008) * spd;
          var nx = fp.x + Math.cos(angF) * spF, ny = fp.y + Math.sin(angF) * spF;
          ctx.strokeStyle = i % 6 === 0 ? rgba(aRgb, 0.78) : rgba(pRgb, 0.55);
          ctx.lineWidth = i % 6 === 0 ? 2.2 : 1.3;
          ctx.beginPath(); ctx.moveTo(fp.x * w, fp.y * h); ctx.lineTo(nx * w, ny * h); ctx.stroke();
          fp.x = (nx + 1) % 1; fp.y = (ny + 1) % 1;
        }
        break;
      }
      case 'orbital_globe': {
        r = minD * (0.37 + beat * 0.04);
        ctx.strokeStyle = rgba(sRgb, 0.4); ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        for (i = -3; i <= 3; i++) {
          var lat = (i / 4) * (Math.PI * 0.48);
          ctx.strokeStyle = rgba(pRgb, 0.32);
          ctx.beginPath(); ctx.ellipse(cx, cy + Math.sin(lat) * r, Math.cos(lat) * r, Math.cos(lat) * r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
        }
        for (i = 0; i < 6; i++) {
          var lon = (i / 6) * Math.PI + t * 0.35;
          var en = a.bins[i * 8] * amp;
          ctx.strokeStyle = i === 0 ? rgba(aRgb, 0.85) : rgba(pRgb, 0.45 + en * 0.4);
          ctx.lineWidth = i === 0 ? 2 : 1.1;
          ctx.beginPath(); ctx.ellipse(cx, cy, Math.abs(Math.cos(lon)) * r + 2, r, 0, 0, Math.PI * 2); ctx.stroke();
          var satA = t * (1.2 + i * 0.25) + i;
          ctx.fillStyle = i % 2 === 0 ? rgba(aRgb, 0.95) : rgba(wRgb, 0.9);
          ctx.beginPath(); ctx.arc(cx + Math.cos(satA) * r * (1.06 + en * 0.14), cy + Math.sin(satA) * r * 0.35, 3 + en * 3, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'contour_vortex': {
        var rings = Math.round(14 * dens);
        for (i = 1; i <= rings; i++) {
          var baseR = (i / rings) * minD * 0.46;
          var bv = a.bins[(i * 4) % 64] * amp;
          ctx.beginPath();
          for (j = 0; j <= 64; j++) {
            ang = (j / 64) * Math.PI * 2;
            var dR = Math.sin(ang * 3 + t * 1.4 + i * 0.45) * (10 + bv * 26) + Math.cos(ang * 5 - t) * (6 + beat * 12);
            x = cx + Math.cos(ang) * (baseR + dR);
            y = cy + Math.sin(ang) * (baseR + dR);
            if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.strokeStyle = i % 5 === 0 ? rgba(aRgb, 0.88) : rgba(pRgb, 0.28 + (i / rings) * 0.56);
          ctx.lineWidth = i % 5 === 0 ? 2 : 1.15;
          ctx.stroke();
        }
        break;
      }
      case 'magnetic_dipoles': {
        var p1x = cx - w * 0.22, p2x = cx + w * 0.22;
        var lines = Math.round(14 * dens);
        for (i = 1; i <= lines; i++) {
          var spread = (i / lines) * h * (0.44 + lvl * 0.14);
          var bv = a.bins[(i * 3) % 64] * amp;
          for (var sign = -1; sign <= 1; sign += 2) {
            ctx.beginPath(); ctx.moveTo(p1x, cy);
            ctx.bezierCurveTo(p1x + w * 0.08, cy + sign * spread * (1 + bv * 0.3), p2x - w * 0.08, cy + sign * spread * (1 + bv * 0.3), p2x, cy);
            ctx.strokeStyle = i % 4 === 0 ? rgba(aRgb, 0.82) : rgba(pRgb, 0.3 + (1 - i / lines) * 0.55);
            ctx.lineWidth = i % 4 === 0 ? 1.8 : 1.1; ctx.stroke();
          }
        }
        [p1x, p2x].forEach(function(px, idx) {
          ctx.fillStyle = idx === 0 ? rgba(aRgb, 0.95) : rgba(pRgb, 0.95);
          ctx.beginPath(); ctx.arc(px, cy, 8 + beat * 8, 0, Math.PI * 2); ctx.fill();
        });
        break;
      }
      case 'karman_vortex_street': {
        var obsX = w * 0.2, obsR = minD * (0.075 + beat * 0.02);
        var streams = Math.round(13 * dens);
        for (i = 0; i < streams; i++) {
          var y0 = h * (0.1 + (i / Math.max(1, streams - 1)) * 0.8);
          var en = a.bins[(i * 4) % 64] * amp;
          ctx.beginPath();
          for (j = 0; j <= 60; j++) {
            x = (j / 60) * w;
            var dx = x - obsX, wake = dx > 0 ? Math.min(1, dx / (w * 0.18)) : 0;
            var swirl = wake * Math.sin(dx * 0.045 - t * 4.2 + (i % 2) * Math.PI) * (14 + en * 38) * Math.exp(-Math.abs(y0 - cy) / (h * 0.36));
            var defl = Math.exp(-(dx * dx + (y0 - cy) * (y0 - cy)) / (obsR * obsR * 4.2)) * (y0 < cy ? -obsR * 1.4 : obsR * 1.4);
            y = y0 + swirl + defl;
            if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = Math.abs(i - streams / 2) < 1.5 ? rgba(aRgb, 0.86) : rgba(pRgb, 0.42 + en * 0.45);
          ctx.lineWidth = Math.abs(i - streams / 2) < 1.5 ? 2 : 1.2; ctx.stroke();
        }
        ctx.fillStyle = rgba(bgRgb, 0.92); ctx.strokeStyle = rgba(aRgb, 0.92); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(obsX, cy, obsR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }
      case 'polar_eq_rings': {
        var bars = 48, inR = minD * 0.19, maxR = minD * 0.25;
        for (i = 0; i < bars; i++) {
          ang = (i / bars) * Math.PI * 2 - Math.PI * 0.5 + t * 0.14;
          v = clamp(a.bins[Math.floor((i / bars) * 60)] * amp, 0.05, 1);
          st.peaks[i] = Math.max(v, st.peaks[i] - a.dt * 0.75);
          var r1 = inR, r2 = inR + v * maxR, rP = inR + st.peaks[i] * maxR + 4;
          ctx.strokeStyle = v > 0.58 ? rgba(aRgb, 0.95) : rgba(pRgb, 0.84);
          ctx.lineWidth = Math.max(2, (minD * 0.011));
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
          ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2); ctx.stroke();
          ctx.fillStyle = rgba(wRgb, 0.9);
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rP, cy + Math.sin(ang) * rP, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = rgba(sRgb, 0.45); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(cx, cy, inR * 0.82, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case 'arc_tachometer': {
        r = minD * 0.4;
        var aStart = Math.PI * 0.78, aSpan = Math.PI * 1.44;
        var ticks = 42, fillV = clamp(lvl * 1.15 + beat * 0.25, 0.08, 1);
        for (i = 0; i <= ticks; i++) {
          var f = i / ticks, ta = aStart + f * aSpan;
          var lit = f <= fillV;
          ctx.strokeStyle = lit ? (f > 0.76 ? rgba(aRgb, 0.96) : rgba(pRgb, 0.92)) : rgba(sRgb, 0.28);
          ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
          var ir = i % 5 === 0 ? r * 0.8 : r * 0.87;
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(ta) * ir, cy + Math.sin(ta) * ir);
          ctx.lineTo(cx + Math.cos(ta) * r, cy + Math.sin(ta) * r); ctx.stroke();
        }
        var na = aStart + fillV * aSpan;
        ctx.strokeStyle = rgba(aRgb, 0.96); ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(na) * r * 0.76, cy + Math.sin(na) * r * 0.76); ctx.stroke();
        ctx.fillStyle = rgba(wRgb, 0.95); ctx.beginPath(); ctx.arc(cx, cy, 6 + beat * 4, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'isometric_voxel_city': {
        var g = Math.round(7 * dens), tw = minD * 0.058, th = tw * 0.52;
        for (i = 0; i < g; i++) {
          for (j = 0; j < g; j++) {
            var radD = Math.hypot(i - (g - 1) * 0.5, j - (g - 1) * 0.5) / (g * 0.72);
            var ix = Math.min(58, Math.floor(radD * 36) + ((i + j) % 6));
            var en = clamp(a.bins[ix] * amp, 0.08, 1);
            var wb = 0.5 + 0.5 * Math.sin(i * 0.75 - t * 2.2 + j * 0.65);
            var sx = cx + (j - i) * tw, sy = cy + (i + j - g + 1) * th + h * 0.1;
            var bh = 10 + (en * 0.76 + wb * 0.28) * minD * 0.31;
            var isHot = en > 0.52 || ((i + j) % 5 === Math.floor(t * 1.8) % 5);
            var topCol = isHot ? aRgb : pRgb;
            ctx.fillStyle = rgba(lerpRgb(topCol, wRgb, 0.2), 0.94);
            ctx.beginPath(); ctx.moveTo(sx, sy - bh - th); ctx.lineTo(sx + tw, sy - bh); ctx.lineTo(sx, sy - bh + th); ctx.lineTo(sx - tw, sy - bh); ctx.closePath(); ctx.fill();
            ctx.fillStyle = rgba(lerpRgb(sRgb, topCol, 0.42), 0.92);
            ctx.beginPath(); ctx.moveTo(sx - tw, sy - bh); ctx.lineTo(sx, sy - bh + th); ctx.lineTo(sx, sy + th); ctx.lineTo(sx - tw, sy); ctx.closePath(); ctx.fill();
            ctx.fillStyle = rgba(lerpRgb(bgRgb, topCol, 0.58), 0.94);
            ctx.beginPath(); ctx.moveTo(sx + tw, sy - bh); ctx.lineTo(sx, sy - bh + th); ctx.lineTo(sx, sy + th); ctx.lineTo(sx + tw, sy); ctx.closePath(); ctx.fill();
          }
        }
        break;
      }
      case 'neural_synapse': {
        var layersN = [5, 7, 7, 5], nodes = [];
        for (i = 0; i < layersN.length; i++) {
          var arr = [], lx = w * (0.14 + (i / (layersN.length - 1)) * 0.72);
          for (j = 0; j < layersN[i]; j++) {
            var ly = h * (0.14 + ((j + 0.5) / layersN[i]) * 0.72);
            arr.push([lx, ly, clamp(a.bins[(i * 14 + j * 3) % 64] * amp, 0.05, 1)]);
          }
          nodes.push(arr);
        }
        for (i = 0; i < nodes.length - 1; i++) {
          for (j = 0; j < nodes[i].length; j++) {
            for (k = 0; k < nodes[i + 1].length; k++) {
              var act = (nodes[i][j][2] + nodes[i + 1][k][2]) * 0.5;
              var fire = act > 0.54;
              ctx.strokeStyle = fire ? rgba(aRgb, 0.82) : rgba(sRgb, 0.16 + act * 0.28);
              ctx.lineWidth = fire ? 1.8 : 0.8;
              ctx.beginPath(); ctx.moveTo(nodes[i][j][0], nodes[i][j][1]); ctx.lineTo(nodes[i + 1][k][0], nodes[i + 1][k][1]); ctx.stroke();
            }
          }
        }
        for (i = 0; i < nodes.length; i++) {
          for (j = 0; j < nodes[i].length; j++) {
            var nd = nodes[i][j];
            ctx.fillStyle = nd[2] > 0.54 ? rgba(aRgb, 0.96) : rgba(pRgb, 0.88);
            ctx.beginPath(); ctx.arc(nd[0], nd[1], 3.5 + nd[2] * 5, 0, Math.PI * 2); ctx.fill();
          }
        }
        break;
      }
      case 'target_array': {
        var spots = [[0.28,0.36,0.16],[0.68,0.3,0.12],[0.6,0.68,0.14],[0.24,0.72,0.1],[0.46,0.48,0.11],[0.82,0.62,0.09]];
        for (i = 0; i < spots.length; i++) {
          var sx = spots[i][0] * w, sy = spots[i][1] * h;
          var en = clamp(a.bins[i * 9] * amp, 0.1, 1);
          var tr = spots[i][2] * minD * (0.78 + en * 0.45);
          var ac = i % 2 === 0;
          for (j = 3; j >= 1; j--) {
            ctx.fillStyle = j % 2 === 1 ? (ac ? rgba(aRgb, 0.88) : rgba(pRgb, 0.84)) : rgba(bgRgb, cfg.transparentBackground ? 0.45 : 0.95);
            ctx.beginPath(); ctx.arc(sx, sy, (tr * j) / 3, 0, Math.PI * 2); ctx.fill();
          }
        }
        break;
      }
      case 'step_sequencer_score': {
        st.seqTimer += a.dt * (4 + lvl * 4);
        if (st.seqTimer >= 1) {
          st.seqTimer = 0;
          st.seqCur = (st.seqCur + 1) % 24;
          var bands = [a.sub, a.bass, a.lowMid, a.mid, a.highMid, a.high];
          for (i = 0; i < 6; i++) st.seq[i][st.seqCur] = bands[i] * amp > 0.28 ? clamp(bands[i] * amp, 0.2, 1) : 0;
        }
        var pX = w * 0.06, pY = h * 0.12, uW = w - pX * 2, uH = h - pY * 2, cW = uW / 24, rH = uH / 6;
        for (i = 0; i < 6; i++) {
          var ry = pY + i * rH;
          ctx.strokeStyle = rgba(sRgb, 0.25); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(pX, ry + rH * 0.5); ctx.lineTo(pX + uW, ry + rH * 0.5); ctx.stroke();
          for (j = 0; j < 24; j++) {
            var sv = st.seq[i][j];
            if (sv <= 0) continue;
            ctx.fillStyle = i < 2 ? rgba(aRgb, 0.9) : i < 4 ? rgba(pRgb, 0.88) : rgba(wRgb, 0.82);
            ctx.fillRect(pX + j * cW + 2, ry + rH * 0.2, Math.max(4, cW - 4), rH * 0.6);
          }
        }
        var curX = pX + (st.seqCur + 0.5) * cW;
        ctx.strokeStyle = rgba(aRgb, 0.96); ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(curX, pY - 8); ctx.lineTo(curX, pY + uH + 8); ctx.stroke();
        break;
      }
      case 'gravity_funnel': {
        var ringsF = Math.round(14 * dens);
        for (i = 0; i < ringsF; i++) {
          var u = i / (ringsF - 1), z = Math.pow(u, 1.55);
          var rx = minD * (0.48 - z * 0.4) * (1 + a.bins[i * 3 % 64] * amp * 0.14);
          var ry = rx * 0.34, fy = h * 0.18 + z * h * 0.68;
          ctx.strokeStyle = u > 0.65 ? rgba(aRgb, 0.9) : rgba(pRgb, 0.4 + u * 0.5);
          ctx.lineWidth = 1.2 + u * 1.1;
          ctx.beginPath(); ctx.ellipse(cx, fy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
        }
        for (i = 0; i < 8; i++) {
          ang = (i / 8) * Math.PI * 2 + t * 0.55;
          ctx.beginPath();
          for (j = 0; j <= 16; j++) {
            var u2 = j / 16, z2 = Math.pow(u2, 1.55);
            var rx2 = minD * (0.48 - z2 * 0.4);
            var px = cx + Math.cos(ang + u2 * 1.6) * rx2, py = h * 0.18 + z2 * h * 0.68 + Math.sin(ang + u2 * 1.6) * rx2 * 0.34;
            if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = i % 2 === 0 ? rgba(aRgb, 0.65) : rgba(pRgb, 0.45); ctx.lineWidth = 1; ctx.stroke();
        }
        break;
      }
      case 'grain_nebula': {
        var count = Math.round(320 * dens);
        var gr = ctx.createRadialGradient(cx, cy, 8, cx, cy, minD * (0.48 + beat * 0.12));
        gr.addColorStop(0, rgba(pRgb, 0.42 + lvl * 0.25));
        gr.addColorStop(0.55, rgba(sRgb, 0.24));
        gr.addColorStop(1, rgba(bgRgb, 0));
        ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
        for (i = 0; i < count; i++) {
          var s1 = hash01(i * 1.37), s2 = hash01(i * 2.91);
          ang = s1 * Math.PI * 2 + t * (0.18 + s2 * 0.35);
          var dr = Math.pow(s2, 0.72) * minD * (0.45 + a.bins[i % 64] * amp * 0.16);
          ctx.fillStyle = i % 9 === 0 ? rgba(aRgb, 0.85) : i % 3 === 0 ? rgba(wRgb, 0.58) : rgba(pRgb, 0.66);
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * dr, cy + Math.sin(ang) * dr * 0.76, 1 + hash01(i * 5.1) * 2.2, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      // === 20 EXPANDED REACTIVE VISUALS ===
      case 'harmonic_spirograph': {
        var petals = 3 + Math.round(a.centroid * 5), R = minD * 0.36;
        for (j = 0; j < 3; j++) {
          ctx.beginPath();
          for (i = 0; i <= 180; i++) {
            ang = (i / 180) * Math.PI * 2;
            var rad = R * (0.55 + 0.35 * Math.cos(petals * ang + t * (1 + j * 0.4)) + a.bins[i % 64] * amp * 0.15);
            x = cx + Math.cos(ang + j * 0.6) * rad; y = cy + Math.sin(ang + j * 0.6) * rad;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.strokeStyle = j === 2 ? rgba(aRgb, 0.92) : rgba(pRgb, 0.6 + j * 0.2); ctx.lineWidth = j === 2 ? 2 : 1.3; ctx.stroke();
        }
        break;
      }
      case 'pendulum_wave_array': {
        var nP = Math.round(16 * dens), topY = h * 0.12;
        ctx.strokeStyle = rgba(sRgb, 0.45); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(w * 0.1, topY); ctx.lineTo(w * 0.9, topY); ctx.stroke();
        for (i = 0; i < nP; i++) {
          var u = i / Math.max(1, nP - 1), px0 = w * (0.12 + u * 0.76);
          var en = a.bins[Math.floor(u * 56)] * amp;
          var len = h * (0.28 + u * 0.44);
          var swing = Math.sin(t * (1.8 + i * 0.14)) * (0.42 + en * 0.55);
          var bx = px0 + Math.sin(swing) * len * 0.45, by = topY + Math.cos(swing) * len;
          ctx.strokeStyle = rgba(pRgb, 0.48); ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(px0, topY); ctx.lineTo(bx, by); ctx.stroke();
          ctx.fillStyle = en > 0.5 ? rgba(aRgb, 0.96) : rgba(pRgb, 0.92);
          ctx.beginPath(); ctx.arc(bx, by, 4 + en * 6, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'cymatics_chladni': {
        var M = 2 + Math.floor(a.bass * 4), N2 = 3 + Math.floor(a.mid * 5);
        var grid = Math.round(32 * dens), size = minD * 0.82;
        for (i = 0; i < grid; i++) {
          for (j = 0; j < grid; j++) {
            var ux = (i / (grid - 1)) * 2 - 1, uy = (j / (grid - 1)) * 2 - 1;
            var val = Math.cos(M * Math.PI * ux + t * 0.4) * Math.cos(N2 * Math.PI * uy) - Math.cos(N2 * Math.PI * ux) * Math.cos(M * Math.PI * uy - t * 0.4);
            if (Math.abs(val) < 0.24 + beat * 0.15) {
              ctx.fillStyle = Math.abs(val) < 0.08 ? rgba(aRgb, 0.94) : rgba(pRgb, 0.75);
              ctx.beginPath(); ctx.arc(cx + ux * size * 0.5, cy + uy * size * 0.5, 1.5 + beat * 2, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
        break;
      }
      case 'voronoi_pulse_cells': {
        var ptsV = [];
        for (i = 0; i < 14; i++) {
          ptsV.push([
            cx + Math.cos(t * (0.4 + (i % 5) * 0.12) + i * 1.7) * w * 0.36,
            cy + Math.sin(t * (0.35 + (i % 4) * 0.14) + i * 2.3) * h * 0.36,
            clamp(a.bins[(i * 4) % 64] * amp, 0.1, 1)
          ]);
        }
        for (i = 0; i < ptsV.length; i++) {
          for (j = i + 1; j < ptsV.length; j++) {
            var dd = Math.hypot(ptsV[i][0] - ptsV[j][0], ptsV[i][1] - ptsV[j][1]);
            if (dd < minD * 0.52) {
              ctx.strokeStyle = (ptsV[i][2] + ptsV[j][2]) > 1.0 ? rgba(aRgb, 0.85) : rgba(pRgb, 0.45);
              ctx.lineWidth = 1.4;
              ctx.beginPath(); ctx.moveTo(ptsV[i][0], ptsV[i][1]); ctx.lineTo(ptsV[j][0], ptsV[j][1]); ctx.stroke();
            }
          }
          ctx.fillStyle = ptsV[i][2] > 0.52 ? rgba(aRgb, 0.9) : rgba(pRgb, 0.8);
          ctx.beginPath(); ctx.arc(ptsV[i][0], ptsV[i][1], 4 + ptsV[i][2] * 10, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'lissajous_ribbon_knot': {
        var fx = 3, fy = 4;
        for (j = 0; j < 4; j++) {
          ctx.beginPath();
          for (i = 0; i <= 180; i++) {
            var u = (i / 180) * Math.PI * 2;
            var rx = cx + Math.sin(fx * u + t * 0.9 + j * 0.25) * w * (0.34 + beat * 0.05);
            var ry = cy + Math.sin(fy * u + t * 0.65) * h * (0.36 + a.mid * 0.06);
            if (i === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
          }
          ctx.strokeStyle = j === 0 ? rgba(aRgb, 0.92) : rgba(pRgb, 0.32 + j * 0.18); ctx.lineWidth = j === 0 ? 2.4 : 1.2; ctx.stroke();
        }
        break;
      }
      case 'polar_aurora_curtain': {
        var ribbons = 5;
        for (i = 0; i < ribbons; i++) {
          var colsA = 44;
          for (j = 0; j < colsA; j++) {
            var u = j / (colsA - 1), px = u * w;
            var bv = a.bins[Math.floor(u * 58)] * amp;
            var top = h * (0.14 + i * 0.08) + Math.sin(u * 5 + t * 0.9 + i) * 32;
            var ht = h * (0.18 + bv * 0.42);
            var gA = ctx.createLinearGradient(px, top, px, top + ht);
            var cA = i === 1 ? aRgb : pRgb;
            gA.addColorStop(0, rgba(cA, 0));
            gA.addColorStop(0.35, rgba(cA, 0.5 + bv * 0.4));
            gA.addColorStop(1, rgba(sRgb, 0));
            ctx.strokeStyle = gA; ctx.lineWidth = Math.max(3, w / colsA);
            ctx.beginPath(); ctx.moveTo(px, top); ctx.lineTo(px, top + ht); ctx.stroke();
          }
        }
        break;
      }
      case 'seismic_drum_recorder': {
        var tr = 6;
        for (i = 0; i < tr; i++) {
          var baseY = h * (0.12 + (i / (tr - 1)) * 0.76);
          ctx.beginPath();
          for (j = 0; j < 64; j++) {
            x = w * 0.04 + (j / 63) * w * 0.92;
            var wv = a.wave[(j + i * 7) % 64] * (12 + a.bins[(j + i * 5) % 64] * amp * 48);
            y = baseY + wv;
            if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = i === 2 ? rgba(aRgb, 0.95) : rgba(pRgb, 0.42 + (i / tr) * 0.46); ctx.lineWidth = i === 2 ? 2 : 1.2; ctx.stroke();
        }
        break;
      }
      case 'prism_refraction_beams': {
        var sP = minD * 0.34;
        var v1 = [cx, cy - sP * 0.8], v2 = [cx + sP * 0.78, cy + sP * 0.62], v3 = [cx - sP * 0.78, cy + sP * 0.62];
        ctx.strokeStyle = rgba(wRgb, 0.92); ctx.lineWidth = 3 + beat * 3;
        ctx.beginPath(); ctx.moveTo(0, cy + h * 0.08); ctx.lineTo(cx - sP * 0.36, cy); ctx.stroke();
        var beams = 9;
        for (i = 0; i < beams; i++) {
          var f = i / (beams - 1), en = a.bins[Math.floor(f * 56)] * amp;
          var col = i < 3 ? aRgb : i < 6 ? pRgb : wRgb;
          ctx.strokeStyle = rgba(col, 0.4 + en * 0.58); ctx.lineWidth = 2 + en * 5;
          ctx.beginPath(); ctx.moveTo(cx + sP * 0.34, cy - 14 + f * 34); ctx.lineTo(w, h * (0.1 + f * 0.8) + Math.sin(t + i) * 14); ctx.stroke();
        }
        ctx.fillStyle = rgba(sRgb, 0.25); ctx.strokeStyle = rgba(pRgb, 0.92); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(v1[0], v1[1]); ctx.lineTo(v2[0], v2[1]); ctx.lineTo(v3[0], v3[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }
      case 'hex_honeycomb_eq': {
        var rH = minD * 0.068, dxH = rH * 1.78, dyH = rH * 1.54;
        var colsH = Math.ceil(w / dxH), rowsH = Math.ceil(h / dyH);
        for (i = 0; i <= rowsH; i++) {
          for (j = 0; j <= colsH; j++) {
            var hx = j * dxH + (i % 2 ? dxH * 0.5 : 0), hy = i * dyH;
            var dist = Math.hypot(hx - cx, hy - cy) / (minD * 0.65);
            var en = clamp(a.bins[Math.min(63, Math.floor(dist * 48))] * amp, 0.05, 1);
            var rrH = rH * (0.45 + en * 0.5);
            ctx.beginPath();
            for (k = 0; k < 6; k++) {
              ang = (k / 6) * Math.PI * 2 + Math.PI / 6;
              var px = hx + Math.cos(ang) * rrH, py = hy + Math.sin(ang) * rrH;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fillStyle = en > 0.55 ? rgba(aRgb, 0.35 + en * 0.4) : rgba(pRgb, 0.14 + en * 0.34); ctx.fill();
            ctx.strokeStyle = en > 0.55 ? rgba(aRgb, 0.92) : rgba(pRgb, 0.55); ctx.lineWidth = 1.1; ctx.stroke();
          }
        }
        break;
      }
      case 'orbit_orrery_rings': {
        var orbs = 7;
        ctx.fillStyle = rgba(aRgb, 0.95); ctx.beginPath(); ctx.arc(cx, cy, 8 + beat * 8, 0, Math.PI * 2); ctx.fill();
        for (i = 1; i <= orbs; i++) {
          var orR = (i / orbs) * minD * 0.44, en = a.bins[i * 7] * amp;
          ctx.strokeStyle = rgba(sRgb, 0.38); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(cx, cy, orR, 0, Math.PI * 2); ctx.stroke();
          ang = t * (1.6 / Math.sqrt(i)) + i * 1.4;
          ctx.fillStyle = i % 3 === 0 ? rgba(aRgb, 0.96) : rgba(pRgb, 0.92);
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * orR, cy + Math.sin(ang) * orR, 3.5 + en * 6, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'moire_interference': {
        var off = minD * (0.08 + lvl * 0.14), ringsM = Math.round(18 * dens);
        var c1x = cx - Math.cos(t * 0.8) * off, c1y = cy - Math.sin(t * 0.6) * off * 0.6;
        var c2x = cx + Math.cos(t * 0.8) * off, c2y = cy + Math.sin(t * 0.6) * off * 0.6;
        for (i = 1; i <= ringsM; i++) {
          var mr = (i / ringsM) * minD * 0.48;
          ctx.strokeStyle = rgba(pRgb, 0.52); ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(c1x, c1y, mr, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = rgba(aRgb, 0.48);
          ctx.beginPath(); ctx.arc(c2x, c2y, mr, 0, Math.PI * 2); ctx.stroke();
        }
        break;
      }
      case 'waterfall_spectrogram': {
        for (i = st.spec.length - 1; i > 0; i--) st.spec[i].set(st.spec[i - 1]);
        for (j = 0; j < 44; j++) st.spec[0][j] = clamp(a.bins[Math.floor((j / 44) * 60)] * amp, 0, 1);
        var rH2 = h / st.spec.length, cW2 = w / 44;
        for (i = 0; i < st.spec.length; i++) {
          for (j = 0; j < 44; j++) {
            v = st.spec[i][j];
            if (v < 0.08) continue;
            var colS = v > 0.62 ? aRgb : lerpRgb(sRgb, pRgb, v);
            ctx.fillStyle = rgba(colS, v * 0.92);
            ctx.fillRect(j * cW2, i * rH2, cW2 + 0.5, rH2 + 0.5);
          }
        }
        break;
      }
      case 'oscilloscope_ribbon_3d': {
        for (i = st.osc.length - 1; i > 0; i--) st.osc[i].set(st.osc[i - 1]);
        for (j = 0; j < 44; j++) st.osc[0][j] = a.wave[Math.floor((j / 44) * 63)];
        for (i = st.osc.length - 1; i >= 0; i--) {
          var f = i / (st.osc.length - 1);
          var yB = h * (0.22 + (1 - f) * 0.58);
          ctx.beginPath();
          for (j = 0; j < 44; j++) {
            x = w * 0.05 + (j / 43) * w * 0.9;
            y = yB + st.osc[i][j] * h * 0.18 * (1.2 - f * 0.6);
            if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = i === 0 ? rgba(aRgb, 0.96) : rgba(pRgb, 0.22 + (1 - f) * 0.65);
          ctx.lineWidth = i === 0 ? 2.4 : 1.2; ctx.stroke();
        }
        break;
      }
      case 'constellation_mesh': {
        var stars = 26, sp = [];
        for (i = 0; i < stars; i++) {
          sp.push([
            cx + Math.cos(i * 2.4 + t * (0.22 + (i % 5) * 0.06)) * w * (0.14 + (i % 7) * 0.05),
            cy + Math.sin(i * 1.9 - t * (0.18 + (i % 4) * 0.07)) * h * (0.14 + (i % 6) * 0.055),
            clamp(a.bins[(i * 2) % 64] * amp, 0.1, 1)
          ]);
        }
        for (i = 0; i < stars; i++) {
          for (j = i + 1; j < stars; j++) {
            var dS = Math.hypot(sp[i][0] - sp[j][0], sp[i][1] - sp[j][1]);
            if (dS < minD * 0.34) {
              ctx.strokeStyle = (sp[i][2] + sp[j][2]) > 1.05 ? rgba(aRgb, 0.72) : rgba(pRgb, (1 - dS / (minD * 0.34)) * 0.65);
              ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(sp[i][0], sp[i][1]); ctx.lineTo(sp[j][0], sp[j][1]); ctx.stroke();
            }
          }
          ctx.fillStyle = sp[i][2] > 0.58 ? rgba(aRgb, 0.96) : rgba(wRgb, 0.9);
          ctx.beginPath(); ctx.arc(sp[i][0], sp[i][1], 2.2 + sp[i][2] * 3.5, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'pulse_rings_sonar': {
        if (a.beatTriggered || (st.ripples.length < 3 && Math.random() < 0.08)) {
          st.ripples.push({ x: cx + (Math.random() - 0.5) * w * 0.42, y: cy + (Math.random() - 0.5) * h * 0.36, r: 8, life: 1, acc: beat > 0.45 });
        }
        for (i = st.ripples.length - 1; i >= 0; i--) {
          var rp = st.ripples[i];
          rp.r += a.dt * minD * (0.45 + lvl * 0.4); rp.life -= a.dt * 0.6;
          if (rp.life <= 0) { st.ripples.splice(i, 1); continue; }
          ctx.strokeStyle = rp.acc ? rgba(aRgb, rp.life) : rgba(pRgb, rp.life);
          ctx.lineWidth = 1.5 + rp.life * 2;
          ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
        }
        break;
      }
      case 'kinetic_bar_mirror': {
        var bN = 36, bW = (w * 0.88) / bN;
        ctx.strokeStyle = rgba(sRgb, 0.4); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(w * 0.06, cy); ctx.lineTo(w * 0.94, cy); ctx.stroke();
        for (i = 0; i < bN; i++) {
          var en = clamp(a.bins[Math.floor((i / bN) * 60)] * amp, 0.05, 1);
          var bh = en * h * 0.42;
          ctx.fillStyle = en > 0.58 ? rgba(aRgb, 0.94) : rgba(pRgb, 0.85);
          ctx.fillRect(w * 0.06 + i * bW + 2, cy - bh, Math.max(2, bW - 4), bh * 2);
        }
        break;
      }
      case 'radial_string_harp': {
        var pins = 32, R2 = minD * 0.41, mult = 2 + Math.floor(t * 0.45) % 5 + a.mid * 0.6;
        ctx.strokeStyle = rgba(sRgb, 0.35); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, R2, 0, Math.PI * 2); ctx.stroke();
        for (i = 0; i < pins; i++) {
          var a1 = (i / pins) * Math.PI * 2, a2 = ((i * mult) % pins / pins) * Math.PI * 2;
          var en = a.bins[(i * 2) % 64] * amp;
          ctx.strokeStyle = en > 0.56 ? rgba(aRgb, 0.78) : rgba(pRgb, 0.3 + en * 0.5);
          ctx.lineWidth = 1 + en * 1.4;
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(a1) * R2, cy + Math.sin(a1) * R2);
          ctx.lineTo(cx + Math.cos(a2) * R2, cy + Math.sin(a2) * R2); ctx.stroke();
        }
        break;
      }
      case 'fluid_ripple_caustics': {
        var ringsC = Math.round(14 * dens);
        for (i = 0; i < ringsC; i++) {
          var f = ((i / ringsC) + t * 0.35) % 1;
          var rxC = f * minD * 0.48, ryC = rxC * 0.44;
          ctx.strokeStyle = i % 4 === 0 ? rgba(aRgb, (1 - f) * 0.92) : rgba(pRgb, (1 - f) * 0.85);
          ctx.lineWidth = 1.2 + (1 - f) * 2.2;
          ctx.beginPath(); ctx.ellipse(cx, cy + (1 - f) * 14, rxC, ryC, 0, 0, Math.PI * 2); ctx.stroke();
        }
        break;
      }
      case 'quantum_lattice_cube': {
        var verts = [];
        for (i = 0; i < 16; i++) verts.push([(i&1)?1:-1, (i&2)?1:-1, (i&4)?1:-1, (i&8)?1:-1]);
        var a1 = t * 0.75, a2 = t * 0.52, sc4 = minD * (0.28 + beat * 0.05);
        var proj = verts.map(function(vt) {
          var x1 = vt[0]*Math.cos(a1) - vt[3]*Math.sin(a1), w1 = vt[0]*Math.sin(a1) + vt[3]*Math.cos(a1);
          var y1 = vt[1]*Math.cos(a2) - vt[2]*Math.sin(a2), z1 = vt[1]*Math.sin(a2) + vt[2]*Math.cos(a2);
          var p4 = 1 / (2.6 - w1), p3 = 1 / (2.2 - z1 * p4);
          return [cx + x1 * p4 * sc4 * 2.4 * p3, cy + y1 * p4 * sc4 * 2.4 * p3];
        });
        for (i = 0; i < 16; i++) {
          for (j = i + 1; j < 16; j++) {
            var df = i ^ j;
            if (df && (df & (df - 1)) === 0) {
              var inn = (i & 8) && (j & 8);
              ctx.strokeStyle = inn ? rgba(aRgb, 0.92) : rgba(pRgb, 0.65); ctx.lineWidth = inn ? 2 : 1.2;
              ctx.beginPath(); ctx.moveTo(proj[i][0], proj[i][1]); ctx.lineTo(proj[j][0], proj[j][1]); ctx.stroke();
            }
          }
        }
        for (i = 0; i < 16; i++) {
          ctx.fillStyle = (i & 8) ? rgba(aRgb, 0.95) : rgba(wRgb, 0.85);
          ctx.beginPath(); ctx.arc(proj[i][0], proj[i][1], 3 + beat * 3, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'laser_tunnel_rings': {
        var rT = Math.round(14 * dens), sides = 8;
        for (i = 0; i < rT; i++) {
          var zT = (i / rT + t * (0.35 + lvl * 0.45)) % 1;
          var radT = Math.pow(zT, 1.85) * minD * 0.62;
          if (radT < 6) continue;
          var rotT = t * 0.4 + zT * 1.4;
          ctx.beginPath();
          for (j = 0; j <= sides; j++) {
            ang = (j / sides) * Math.PI * 2 + rotT;
            x = cx + Math.cos(ang) * radT; y = cy + Math.sin(ang) * radT;
            if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.strokeStyle = i % 4 === 0 ? rgba(aRgb, zT * 0.95) : rgba(pRgb, zT * 0.82);
          ctx.lineWidth = 1 + zT * 2.2; ctx.stroke();
        }
        break;
      }
      default: {
        // Fallback safety ring
        ctx.strokeStyle = rgba(pRgb, 0.85); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, minD * (0.28 + lvl * 0.15), 0, Math.PI * 2); ctx.stroke();
        break;
      }
    }

    if (glow > 0.05 && !cfg.transparentBackground) {
      var vg = ctx.createRadialGradient(cx, cy, minD * 0.14, cx, cy, minD * 0.68);
      vg.addColorStop(0, rgba(aRgb, 0.04 * glow * (0.4 + beat)));
      vg.addColorStop(1, rgba(bgRgb, 0.2));
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  function mountAnimator(root) {
    if (root.__vslMaMounted) return;
    root.__vslMaMounted = true;
    var raw = root.getAttribute('data-vsl-ma-config');
    if (!raw) return;
    var cfg;
    try { cfg = JSON.parse(raw); } catch(e) { return; }

    var stage = root.querySelector('[data-vsl-ma-stage="true"]');
    var canvas = root.querySelector('[data-vsl-ma-canvas="true"]');
    if (!stage || !canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var localAudio = root.querySelector('[data-vsl-ma-audio="true"]');
    var audioToggleBtn = root.querySelector('[data-vsl-ma-audio-toggle="true"]');
    var timelineToggleBtn = root.querySelector('[data-vsl-ma-timeline-toggle="true"]');
    var fsBtn = root.querySelector('[data-vsl-ma-fullscreen="true"]');
    var prevBtn = root.querySelector('[data-vsl-ma-prev="true"]');
    var nextBtn = root.querySelector('[data-vsl-ma-next="true"]');
    var badgeText = root.querySelector('[data-vsl-ma-badge-text="true"]');
    var dots = Array.prototype.slice.call(root.querySelectorAll('[data-vsl-ma-dot]'));

    var visualList = Array.isArray(cfg.allVisualIds) && cfg.allVisualIds.length ? cfg.allVisualIds : ALL_VISUAL_IDS;
    var timeline = Array.isArray(cfg.timeline) ? cfg.timeline : [];
    var useTimeline = Boolean(cfg.timelineMode && timeline.length > 0);
    var timelinePlaying = Boolean(useTimeline && cfg.autoplayTimeline !== false);

    var currentIndex = useTimeline ? 0 : Math.max(0, visualList.indexOf(cfg.activeVisualId));
    var currentVisualId = useTimeline ? timeline[0].visualId : visualList[currentIndex];
    var clipElapsed = 0;
    var clipBeats = 0;

    var stateCur = createState();
    var statePrev = createState();
    var offCur = document.createElement('canvas');
    var offPrev = document.createElement('canvas');
    var offCurCtx = offCur.getContext('2d');
    var offPrevCtx = offPrev.getContext('2d');

    var trans = { active: false, fromId: currentVisualId, startMs: 0, durMs: cfg.transitionDurationMs || 520, dir: 1, style: cfg.swipeTransition || 'slide' };

    function updateDomIndicators() {
      root.setAttribute('data-active-visual', currentVisualId);
      root.setAttribute('data-active-index', String(currentIndex));
      if (dots.length) {
        var activeDot = currentIndex % dots.length;
        for (var i = 0; i < dots.length; i++) {
          if (i === activeDot) dots[i].classList.add('is-active');
          else dots[i].classList.remove('is-active');
        }
      }
    }

    function switchToIndex(nextIdx, dir, overrideTransition) {
      var len = useTimeline ? timeline.length : visualList.length;
      if (len <= 0) return;
      var wrapped = ((nextIdx % len) + len) % len;
      var nextId = useTimeline ? timeline[wrapped].visualId : visualList[wrapped];
      if (nextId === currentVisualId && wrapped === currentIndex) return;
      trans.active = true;
      trans.fromId = currentVisualId;
      trans.startMs = performance.now();
      trans.durMs = clamp(cfg.transitionDurationMs || 520, 140, 1400);
      trans.dir = dir >= 0 ? 1 : -1;
      trans.style = overrideTransition || (useTimeline && timeline[wrapped].transition) || cfg.swipeTransition || 'slide';
      var tmp = statePrev; statePrev = stateCur; stateCur = tmp;
      currentIndex = wrapped;
      currentVisualId = nextId;
      clipElapsed = 0;
      clipBeats = 0;
      updateDomIndicators();
    }

    function step(delta) {
      switchToIndex(currentIndex + delta, delta);
    }

    if (prevBtn) prevBtn.addEventListener('click', function(e) { e.stopPropagation(); step(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function(e) { e.stopPropagation(); step(1); });
    dots.forEach(function(dot, idx) {
      dot.addEventListener('click', function(e) {
        e.stopPropagation();
        switchToIndex(idx, idx >= currentIndex ? 1 : -1);
      });
    });

    if (audioToggleBtn && localAudio) {
      audioToggleBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (localAudio.paused) {
          localAudio.play().catch(function(){});
          audioToggleBtn.classList.add('is-active');
        } else {
          localAudio.pause();
          audioToggleBtn.classList.remove('is-active');
        }
      });
    }

    if (timelineToggleBtn) {
      timelineToggleBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        timelinePlaying = !timelinePlaying;
        if (timelinePlaying) timelineToggleBtn.classList.add('is-active');
        else timelineToggleBtn.classList.remove('is-active');
      });
    }

    if (fsBtn) {
      fsBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (document.fullscreenElement === root) {
          document.exitFullscreen().catch(function(){});
        } else if (root.requestFullscreen) {
          root.requestFullscreen().catch(function(){});
        }
      });
    }

    root.addEventListener('keydown', function(e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });

    if (cfg.swipeEnabled !== false) {
      var dragDown = false, startX = 0, startY = 0;
      stage.addEventListener('pointerdown', function(e) {
        if (e.target && e.target.closest && e.target.closest('button,a')) return;
        dragDown = true; startX = e.clientX; startY = e.clientY;
        stage.classList.add('is-dragging');
      });
      var finishDrag = function(e) {
        if (!dragDown) return;
        dragDown = false;
        stage.classList.remove('is-dragging');
        var dx = e.clientX - startX, dy = e.clientY - startY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.1) {
          step(dx < 0 ? 1 : -1);
        }
      };
      stage.addEventListener('pointerup', finishDrag);
      stage.addEventListener('pointercancel', function() { dragDown = false; stage.classList.remove('is-dragging'); });
    }

    var cw = 0, ch = 0, dpr = 1;
    function resize() {
      var r = stage.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cw = Math.max(100, Math.round(r.width));
      ch = Math.max(100, Math.round(r.height));
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      offCur.width = canvas.width; offCur.height = canvas.height;
      offPrev.width = canvas.width; offPrev.height = canvas.height;
    }
    resize();
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resize).observe(stage);
    } else {
      window.addEventListener('resize', resize);
    }

    updateDomIndicators();
    var lastMs = performance.now();
    var lastLiveAttr = '';

    function frame(nowMs) {
      requestAnimationFrame(frame);
      var dt = clamp((nowMs - lastMs) / 1000, 0.004, 0.08);
      lastMs = nowMs;
      var audio = sampleAudio(cfg, nowMs / 1000, dt, localAudio);

      var liveKey = audio.isLiveAudio ? 'true:' + audio.sourceLabel : 'false:Ambient';
      if (liveKey !== lastLiveAttr) {
        lastLiveAttr = liveKey;
        root.setAttribute('data-audio-live', audio.isLiveAudio ? 'true' : 'false');
        root.setAttribute('data-audio-source', audio.sourceLabel);
        if (badgeText) badgeText.textContent = audio.isLiveAudio ? audio.sourceLabel : 'Listening';
      }

      if (useTimeline && timelinePlaying && timeline.length > 1) {
        var activeClip = timeline[currentIndex] || timeline[0];
        clipElapsed += dt;
        if (audio.beatTriggered) clipBeats += 1;
        var shouldAdvance = cfg.timelineTrigger === 'beats'
          ? clipBeats >= Math.max(4, activeClip.beatCount || 16)
          : clipElapsed >= Math.max(1.5, activeClip.durationSec || 8);
        if (shouldAdvance) {
          if (currentIndex + 1 < timeline.length || cfg.loopTimeline !== false) {
            step(1);
          } else {
            timelinePlaying = false;
          }
        }
      }

      var activeClipObj = useTimeline ? timeline[currentIndex] : null;
      var cInt = activeClipObj ? (activeClipObj.intensity || 1) : 1;
      var cSpd = activeClipObj ? (activeClipObj.speed || 1) : 1;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (trans.active && offCurCtx && offPrevCtx) {
        var prog = clamp((nowMs - trans.startMs) / trans.durMs, 0, 1);
        var ease = 1 - Math.pow(1 - prog, 3);
        offPrevCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        offCurCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderVisual(offPrevCtx, trans.fromId, cw, ch, audio, cfg, statePrev, cInt, cSpd);
        renderVisual(offCurCtx, currentVisualId, cw, ch, audio, cfg, stateCur, cInt, cSpd);
        ctx.clearRect(0, 0, cw, ch);

        if (trans.style === 'slide') {
          var ox = -trans.dir * ease * cw;
          ctx.drawImage(offPrev, 0, 0, offPrev.width, offPrev.height, ox, 0, cw, ch);
          ctx.drawImage(offCur, 0, 0, offCur.width, offCur.height, ox + trans.dir * cw, 0, cw, ch);
        } else if (trans.style === 'zoom-morph') {
          ctx.globalAlpha = 1 - ease;
          var s1 = 1 + ease * 0.16;
          ctx.save(); ctx.translate(cw/2, ch/2); ctx.scale(s1, s1); ctx.drawImage(offPrev, 0, 0, offPrev.width, offPrev.height, -cw/2, -ch/2, cw, ch); ctx.restore();
          ctx.globalAlpha = ease;
          var s2 = 0.86 + ease * 0.14;
          ctx.save(); ctx.translate(cw/2, ch/2); ctx.scale(s2, s2); ctx.drawImage(offCur, 0, 0, offCur.width, offCur.height, -cw/2, -ch/2, cw, ch); ctx.restore();
          ctx.globalAlpha = 1;
        } else if (trans.style === 'wipe') {
          ctx.drawImage(offPrev, 0, 0, offPrev.width, offPrev.height, 0, 0, cw, ch);
          ctx.save();
          var wx = trans.dir > 0 ? 0 : cw * (1 - ease);
          ctx.beginPath(); ctx.rect(wx, 0, cw * ease, ch); ctx.clip();
          ctx.drawImage(offCur, 0, 0, offCur.width, offCur.height, 0, 0, cw, ch);
          ctx.restore();
        } else if (trans.style === 'iris') {
          ctx.drawImage(offPrev, 0, 0, offPrev.width, offPrev.height, 0, 0, cw, ch);
          ctx.save();
          ctx.beginPath(); ctx.arc(cw / 2, ch / 2, Math.hypot(cw, ch) * 0.55 * ease, 0, Math.PI * 2); ctx.clip();
          ctx.drawImage(offCur, 0, 0, offCur.width, offCur.height, 0, 0, cw, ch);
          ctx.restore();
        } else {
          ctx.globalAlpha = 1 - ease;
          ctx.drawImage(offPrev, 0, 0, offPrev.width, offPrev.height, 0, 0, cw, ch);
          ctx.globalAlpha = ease;
          ctx.drawImage(offCur, 0, 0, offCur.width, offCur.height, 0, 0, cw, ch);
          ctx.globalAlpha = 1;
        }
        if (prog >= 1) trans.active = false;
      } else {
        renderVisual(ctx, currentVisualId, cw, ch, audio, cfg, stateCur, cInt, cSpd);
      }

      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  function boot() {
    document.querySelectorAll('[data-vsl-music-animator="true"]').forEach(mountAnimator);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();`;
}
