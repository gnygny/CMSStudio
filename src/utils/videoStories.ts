import type {
  VideoStoriesConfig,
  VideoStoriesOrientation,
  VideoStoriesTransition,
  VideoStoryItem,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor } from './security';
import { sanitizeVideoUrl } from './visualBlocks';

export const VIDEO_STORIES_ORIENTATIONS: Array<{
  id: VideoStoriesOrientation;
  label: string;
  aspectCss: string;
  defaultMaxW: number;
}> = [
  { id: 'vertical-9-16', label: 'Vertical Story (9:16)', aspectCss: '9 / 16', defaultMaxW: 390 },
  { id: 'portrait-4-5', label: 'Portrait Feed (4:5)', aspectCss: '4 / 5', defaultMaxW: 460 },
  { id: 'square-1-1', label: 'Square (1:1)', aspectCss: '1 / 1', defaultMaxW: 520 },
  { id: 'horizontal-16-9', label: 'Horizontal Cinema (16:9)', aspectCss: '16 / 9', defaultMaxW: 860 },
  { id: 'custom', label: 'Custom Dimensions', aspectCss: 'auto', defaultMaxW: 540 },
];

export const VIDEO_STORIES_TRANSITIONS: Array<{
  id: VideoStoriesTransition;
  label: string;
}> = [
  { id: 'slide', label: 'Smooth Slide' },
  { id: 'cube-3d', label: '3D Story Cube' },
  { id: 'fade', label: 'Crossfade' },
  { id: 'zoom-cross', label: 'Zoom Cross' },
  { id: 'flip-card', label: '3D Card Flip' },
  { id: 'blur-dissolve', label: 'Blur Dissolve' },
  { id: 'none', label: 'Instant Cut' },
];

export function createDefaultVideoStoriesConfig(
  seedVideos: Array<{ url: string; title?: string }> = []
): VideoStoriesConfig {
  const items = seedVideos.map((v, idx) => ({
    id: `vs-seed-${idx + 1}`,
    videoUrl: v.url,
    title: v.title || `Story ${idx + 1}`,
    subtitle: '',
  }));
  return normalizeVideoStories({ items });
}

export function normalizeVideoStories(input?: Partial<VideoStoriesConfig>): VideoStoriesConfig {
  const allowedOrient = new Set<VideoStoriesOrientation>(VIDEO_STORIES_ORIENTATIONS.map((o) => o.id));
  const orientation: VideoStoriesOrientation =
    input?.orientation && allowedOrient.has(input.orientation) ? input.orientation : 'vertical-9-16';

  const allowedTrans = new Set<VideoStoriesTransition>(VIDEO_STORIES_TRANSITIONS.map((t) => t.id));
  const transition: VideoStoriesTransition =
    input?.transition && allowedTrans.has(input.transition) ? input.transition : 'slide';

  const shadowPreset =
    input?.shadowPreset === 'none' ||
    input?.shadowPreset === 'subtle' ||
    input?.shadowPreset === 'glow' ||
    input?.shadowPreset === 'elevated'
      ? input.shadowPreset
      : 'elevated';

  const rawItems = Array.isArray(input?.items) ? input.items : [];
  const items: VideoStoryItem[] = rawItems.map((it, idx) => ({
    id: String(it.id || `vs-${idx + 1}`),
    videoUrl: sanitizeVideoUrl(it.videoUrl),
    posterUrl: it.posterUrl ? sanitizeVideoUrl(it.posterUrl) : '',
    title: String(it.title || ''),
    subtitle: String(it.subtitle || ''),
  }));

  const orientMeta = VIDEO_STORIES_ORIENTATIONS.find((o) => o.id === orientation);

  return {
    items,
    orientation,
    customWidthPx: Math.max(240, Math.min(1280, Math.round(Number(input?.customWidthPx || 420)))),
    customHeightPx: Math.max(240, Math.min(920, Math.round(Number(input?.customHeightPx || 680)))),
    maxWidthPx: Math.max(
      260,
      Math.min(1440, Math.round(Number(input?.maxWidthPx || orientMeta?.defaultMaxW || 390)))
    ),
    fullWidth: Boolean(input?.fullWidth),
    transition,
    transitionDurationMs: Math.max(150, Math.min(1200, Math.round(Number(input?.transitionDurationMs || 420)))),
    autoplay: input?.autoplay !== false,
    loopDeck: input?.loopDeck !== false,
    autoAdvanceOnEnd: input?.autoAdvanceOnEnd !== false,
    startMuted: input?.startMuted !== false,
    initialVolume: Math.max(0, Math.min(100, Math.round(Number(input?.initialVolume ?? 75)))),
    progressHeightPx: Math.max(2, Math.min(8, Math.round(Number(input?.progressHeightPx || 3)))),
    progressColor: sanitizeCssColor(input?.progressColor, '#ffffff'),
    progressTrackColor: sanitizeCssColor(input?.progressTrackColor, 'rgba(255,255,255,0.3)'),
    borderRadiusPx: Math.max(0, Math.min(36, Math.round(Number(input?.borderRadiusPx ?? 20)))),
    backgroundColor: sanitizeCssColor(input?.backgroundColor, '#050507'),
    transparentBackground: Boolean(input?.transparentBackground),
    showTitleOverlay: Boolean(input?.showTitleOverlay),
    shadowPreset,
    accentColor: sanitizeCssColor(input?.accentColor, '#38bdf8'),
  };
}

/**
 * Pure vertical-swipe volume calculation:
 * Swiping UP (dyPx < 0) increases volume; swiping DOWN (dyPx > 0) decreases volume down to mute (0).
 */
export function computeVideoStoriesVerticalVolume(
  startVolume: number,
  dyPx: number,
  stageHeightPx = 360
): { volume: number; muted: boolean } {
  const base = Math.max(0, Math.min(100, Number(startVolume) || 0));
  const travel = Math.max(120, Math.min(260, (Number(stageHeightPx) || 360) * 0.65));
  const delta = (-dyPx / travel) * 100;
  const volume = Math.max(0, Math.min(100, Math.round(base + delta)));
  return { volume, muted: volume === 0 };
}

/**
 * Pure horizontal-swipe direction helper:
 * Left-to-Right swipe (dxPx >= threshold) jumps to NEXT video (+1).
 * Right-to-Left swipe (dxPx <= -threshold) jumps to PREVIOUS video (-1).
 */
export function resolveVideoStoriesHorizontalSwipe(
  dxPx: number,
  dyPx: number,
  thresholdPx = 36
): -1 | 0 | 1 {
  if (Math.abs(dxPx) >= thresholdPx && Math.abs(dxPx) >= Math.abs(dyPx)) {
    return dxPx > 0 ? 1 : -1;
  }
  return 0;
}

/**
 * Renders an Instagram-style swipeable video story deck.
 * Hides ALL video controls & persistent audio UI — volume is controlled via vertical swipe
 * (up to increase, down to decrease until mute) and Left-to-Right swipe jumps to the next video.
 */
export function renderVideoStoriesStaticHtml(
  input: Partial<VideoStoriesConfig> | undefined,
  options?: {
    blockId?: string;
    mapUrl?: (u: string) => string;
    scrollAttr?: string;
  }
): string {
  const cfg = normalizeVideoStories(input);
  const mapUrl = options?.mapUrl || ((u: string) => u);
  const scrollAttr = options?.scrollAttr || '';
  const validItems = cfg.items.filter((it) => Boolean(it.videoUrl));

  if (validItems.length === 0) {
    return `<section class="vsl-vs-empty" data-vsl-video-stories="true"${scrollAttr}><p>Add one or more videos from your Media Library to publish this Swipeable Video Stories block.</p></section>`;
  }

  const orientMeta = VIDEO_STORIES_ORIENTATIONS.find((o) => o.id === cfg.orientation);
  const aspectRule =
    cfg.orientation === 'custom'
      ? cfg.fullWidth
        ? `width:100%;height:${cfg.customHeightPx}px;max-width:100%`
        : `width:${cfg.customWidthPx}px;height:${cfg.customHeightPx}px;max-width:100%`
      : `aspect-ratio:${orientMeta?.aspectCss || '9 / 16'};width:100%`;

  const styleVars = [
    `--vsl-vs-max-w:${cfg.fullWidth ? '100%' : `${cfg.maxWidthPx}px`}`,
    `--vsl-vs-bg:${cfg.transparentBackground ? 'transparent' : cfg.backgroundColor}`,
    `--vsl-vs-r:${cfg.fullWidth ? 0 : cfg.borderRadiusPx}px`,
    `--vsl-vs-prog-h:${cfg.progressHeightPx}px`,
    `--vsl-vs-prog-fg:${cfg.progressColor}`,
    `--vsl-vs-prog-bg:${cfg.progressTrackColor}`,
    `--vsl-vs-dur:${cfg.transitionDurationMs}ms`,
    `--vsl-vs-accent:${cfg.accentColor}`,
  ].join(';');

  const barsHtml = validItems
    .map(
      (_, idx) =>
        `<span class="vsl-vs-seg${idx === 0 ? ' is-active' : ''}" data-vs-seg="${idx}"><span class="vsl-vs-seg-fill" data-vs-seg-fill="${idx}"></span></span>`
    )
    .join('');

  const slidesHtml = validItems
    .map((item, idx) => {
      const src = escapeHtml(mapUrl(item.videoUrl));
      const poster = item.posterUrl ? ` poster="${escapeHtml(mapUrl(item.posterUrl))}"` : '';
      const titleHtml =
        cfg.showTitleOverlay && (item.title || item.subtitle)
          ? `<div class="vsl-vs-caption">${item.title ? `<strong>${escapeHtml(item.title)}</strong>` : ''}${item.subtitle ? `<span>${escapeHtml(item.subtitle)}</span>` : ''}</div>`
          : '';
      // Strictly NO controls attribute on <video>; disablePictureInPicture & playsinline
      return `<div class="vsl-vs-slide${idx === 0 ? ' is-active' : ''}" data-vs-slide="${idx}" aria-hidden="${idx === 0 ? 'false' : 'true'}">
  <video class="vsl-vs-video" data-vs-video="${idx}" src="${src}"${poster} playsinline webkit-playsinline disablepictureinpicture preload="${idx === 0 ? 'auto' : 'metadata'}"${cfg.startMuted ? ' muted' : ''}${validItems.length === 1 && cfg.loopDeck ? ' loop' : ''}></video>
  ${titleHtml}
</div>`;
    })
    .join('');

  return `<section class="vsl-vs-wrap${cfg.fullWidth ? ' is-full-width' : ''}${cfg.transparentBackground ? ' is-transparent' : ''} vsl-vs-sh-${escapeHtml(cfg.shadowPreset)}" data-vsl-video-stories="true" data-vs-transition="${escapeHtml(cfg.transition)}" data-vs-autoplay="${cfg.autoplay ? '1' : '0'}" data-vs-loop="${cfg.loopDeck ? '1' : '0'}" data-vs-autoadvance="${cfg.autoAdvanceOnEnd ? '1' : '0'}" data-vs-muted="${cfg.startMuted ? '1' : '0'}" data-vs-volume="${cfg.initialVolume}" style="${styleVars}"${scrollAttr}>
  <div class="vsl-vs-stage" data-vs-stage="true" style="${aspectRule}" tabindex="0" role="region" aria-roledescription="video stories" aria-label="Swipeable video stories">
    <div class="vsl-vs-progress" aria-hidden="true">${barsHtml}</div>
    <div class="vsl-vs-slides" data-vs-slides="true">${slidesHtml}</div>
    <div class="vsl-vs-vol-hud" data-vs-vol-hud="true" aria-live="polite" aria-hidden="true">
      <div class="vsl-vs-vol-bar"><span class="vsl-vs-vol-fill" data-vs-vol-fill="true"></span></div>
      <span class="vsl-vs-vol-label" data-vs-vol-label="true">${cfg.startMuted ? 'Muted' : `${cfg.initialVolume}%`}</span>
    </div>
  </div>
</section>`;
}

export function buildVideoStoriesStaticCss(): string {
  return `
/* Instagram-Style Swipeable Video Stories (Swipe Volume + Left-to-Right Next Video) */
.vsl-vs-wrap { display: flex; justify-content: center; margin: 1.5rem auto; width: 100%; }
.vsl-vs-wrap.is-full-width { width: 100vw; max-width: 100vw; margin-left: calc(50% - 50vw); margin-right: calc(50% - 50vw); }
.vsl-vs-stage { position: relative; max-width: var(--vsl-vs-max-w, 390px); background: var(--vsl-vs-bg, #050507); border-radius: var(--vsl-vs-r, 20px); overflow: hidden; user-select: none; -webkit-user-select: none; touch-action: none; cursor: grab; perspective: 1200px; }
.vsl-vs-wrap.is-full-width .vsl-vs-stage { width: 100%; max-width: 100%; border-radius: 0; }
.vsl-vs-wrap.is-transparent .vsl-vs-stage { background: transparent; }
.vsl-vs-stage:active { cursor: grabbing; }
.vsl-vs-sh-subtle .vsl-vs-stage { box-shadow: 0 10px 26px -12px rgba(2,6,23,0.4); }
.vsl-vs-sh-elevated .vsl-vs-stage { box-shadow: 0 28px 64px -22px rgba(2,6,23,0.68); }
.vsl-vs-sh-glow .vsl-vs-stage { box-shadow: 0 22px 60px -16px color-mix(in srgb, var(--vsl-vs-accent, #38bdf8) 55%, rgba(2,6,23,0.7)); }
.vsl-vs-wrap.is-transparent.vsl-vs-sh-none .vsl-vs-stage { box-shadow: none; }
.vsl-vs-progress { position: absolute; top: 0; left: 0; right: 0; padding: 12px 12px 20px; background: linear-gradient(to bottom, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0) 100%); z-index: 10; display: flex; gap: 5px; pointer-events: none; }
.vsl-vs-seg { flex: 1; height: var(--vsl-vs-prog-h, 3px); border-radius: 999px; background: var(--vsl-vs-prog-bg, rgba(255,255,255,0.34)); box-shadow: 0 1px 2px rgba(0,0,0,0.35); overflow: hidden; }
.vsl-vs-seg-fill { display: block; width: 0%; height: 100%; background: var(--vsl-vs-prog-fg, #ffffff); border-radius: inherit; transition: width 80ms linear; }
.vsl-vs-seg.is-done .vsl-vs-seg-fill { width: 100% !important; transition: none; }
.vsl-vs-slides { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; }
.vsl-vs-slide { position: absolute; inset: 0; opacity: 0; pointer-events: none; transition: transform var(--vsl-vs-dur, 420ms) cubic-bezier(0.22, 1, 0.36, 1), opacity var(--vsl-vs-dur, 420ms) ease, filter var(--vsl-vs-dur, 420ms) ease; }
.vsl-vs-slide.is-active { opacity: 1; pointer-events: auto; z-index: 2; transform: none; filter: none; }
.vsl-vs-video { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
.vsl-vs-video::-webkit-media-controls { display: none !important; }
.vsl-vs-caption { position: absolute; left: 14px; right: 24px; bottom: 16px; z-index: 6; color: #fff; text-shadow: 0 2px 10px rgba(0,0,0,0.65); display: flex; flex-direction: column; gap: 2px; pointer-events: none; }
.vsl-vs-caption strong { font-size: 0.92rem; font-weight: 700; }
.vsl-vs-caption span { font-size: 0.76rem; opacity: 0.85; }

/* Transition Variants */
[data-vs-transition="slide"] .vsl-vs-slide.is-prev { transform: translateX(-100%); opacity: 0.25; }
[data-vs-transition="slide"] .vsl-vs-slide.is-next { transform: translateX(100%); opacity: 0.25; }
[data-vs-transition="cube-3d"] .vsl-vs-slide.is-prev { transform: rotateY(-78deg) translateZ(120px) translateX(-45%); opacity: 0; }
[data-vs-transition="cube-3d"] .vsl-vs-slide.is-next { transform: rotateY(78deg) translateZ(120px) translateX(45%); opacity: 0; }
[data-vs-transition="fade"] .vsl-vs-slide { transform: none; }
[data-vs-transition="zoom-cross"] .vsl-vs-slide.is-prev { transform: scale(1.12); opacity: 0; }
[data-vs-transition="zoom-cross"] .vsl-vs-slide.is-next { transform: scale(0.88); opacity: 0; }
[data-vs-transition="flip-card"] .vsl-vs-slide.is-prev { transform: rotateY(-180deg); opacity: 0; backface-visibility: hidden; }
[data-vs-transition="flip-card"] .vsl-vs-slide.is-next { transform: rotateY(180deg); opacity: 0; backface-visibility: hidden; }
[data-vs-transition="blur-dissolve"] .vsl-vs-slide.is-prev,
[data-vs-transition="blur-dissolve"] .vsl-vs-slide.is-next { filter: blur(18px); transform: scale(1.04); opacity: 0; }
[data-vs-transition="none"] .vsl-vs-slide { transition: none; }

/* Transient Vertical-Swipe Volume HUD (hidden at rest, visible ONLY during vertical swipe) */
.vsl-vs-vol-hud { position: absolute; right: 14px; top: 50%; transform: translateY(-50%) scale(0.94); z-index: 14; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 8px; border-radius: 14px; background: rgba(5,8,16,0.72); border: 1px solid rgba(255,255,255,0.2); color: #fff; opacity: 0; pointer-events: none; transition: opacity 180ms ease, transform 180ms ease; }
.vsl-vs-vol-hud.is-visible { opacity: 1; transform: translateY(-50%) scale(1); }
.vsl-vs-vol-bar { width: 6px; height: 92px; border-radius: 999px; background: rgba(255,255,255,0.24); overflow: hidden; display: flex; align-items: flex-end; }
.vsl-vs-vol-fill { display: block; width: 100%; height: 0%; background: var(--vsl-vs-prog-fg, #ffffff); border-radius: inherit; transition: height 50ms linear; }
.vsl-vs-vol-label { font-size: 0.68rem; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: 0.01em; min-width: 34px; text-align: center; }
.vsl-vs-empty { padding: 1.5rem; text-align: center; border-radius: 14px; border: 1px dashed rgba(148,163,184,0.4); opacity: 0.75; }
`;
}

export function buildVideoStoriesStaticJs(): string {
  return `
  // Instagram-Style Swipeable Video Stories Runtime (Vertical Swipe Volume + Left-to-Right Next Video)
  document.querySelectorAll('[data-vsl-video-stories="true"]').forEach(function(wrap) {
    var stage = wrap.querySelector('[data-vs-stage="true"]');
    var slides = Array.prototype.slice.call(wrap.querySelectorAll('[data-vs-slide]'));
    var segs = Array.prototype.slice.call(wrap.querySelectorAll('[data-vs-seg]'));
    var fills = Array.prototype.slice.call(wrap.querySelectorAll('[data-vs-seg-fill]'));
    var volHud = wrap.querySelector('[data-vs-vol-hud="true"]');
    var volFill = wrap.querySelector('[data-vs-vol-fill="true"]');
    var volLabel = wrap.querySelector('[data-vs-vol-label="true"]');
    if (!stage || !slides.length) return;

    var autoplay = wrap.getAttribute('data-vs-autoplay') !== '0';
    var loopDeck = wrap.getAttribute('data-vs-loop') !== '0';
    var autoAdvance = wrap.getAttribute('data-vs-autoadvance') !== '0';
    var muted = wrap.getAttribute('data-vs-muted') !== '0';
    var volPct = muted ? 0 : Math.max(0, Math.min(100, parseInt(wrap.getAttribute('data-vs-volume') || '75', 10) || 75));
    var active = 0;
    var rafId = 0;
    var hudTimer = 0;

    function showVolumeHud() {
      if (!volHud) return;
      if (volFill) volFill.style.height = (muted ? 0 : volPct) + '%';
      if (volLabel) volLabel.textContent = (muted || volPct === 0) ? 'Muted' : (volPct + '%');
      volHud.classList.add('is-visible');
      volHud.setAttribute('aria-hidden', 'false');
      if (hudTimer) clearTimeout(hudTimer);
      hudTimer = setTimeout(function() {
        volHud.classList.remove('is-visible');
        volHud.setAttribute('aria-hidden', 'true');
      }, 900);
    }

    function applyAudio() {
      var effectiveVol = muted ? 0 : volPct;
      var vNorm = effectiveVol / 100;
      slides.forEach(function(sl) {
        var vid = sl.querySelector('video');
        if (!vid) return;
        vid.muted = muted || effectiveVol === 0;
        vid.volume = Math.max(0, Math.min(1, vNorm));
      });
      stage.setAttribute('data-vs-current-vol', String(effectiveVol));
      stage.setAttribute('data-vs-current-muted', (muted || effectiveVol === 0) ? '1' : '0');
    }

    function syncProgressOnce() {
      var curSlide = slides[active];
      var vid = curSlide ? curSlide.querySelector('video') : null;
      if (vid && vid.duration && isFinite(vid.duration) && vid.duration > 0) {
        var pct = Math.max(0, Math.min(100, (vid.currentTime / vid.duration) * 100));
        if (fills[active]) fills[active].style.width = pct.toFixed(2) + '%';
      }
    }

    function updateProgressLoop() {
      rafId = 0;
      syncProgressOnce();
      var curSlide = slides[active];
      var vid = curSlide ? curSlide.querySelector('video') : null;
      if (vid && !vid.paused && !vid.ended && !document.hidden) {
        rafId = requestAnimationFrame(updateProgressLoop);
      }
    }

    function startProgressLoop() {
      if (!rafId) rafId = requestAnimationFrame(updateProgressLoop);
    }

    function goTo(nextIdx) {
      var total = slides.length;
      if (nextIdx >= total) {
        if (!loopDeck) return;
        nextIdx = 0;
      } else if (nextIdx < 0) {
        if (!loopDeck) return;
        nextIdx = total - 1;
      }
      active = nextIdx;
      stage.setAttribute('data-vs-active-idx', String(active));
      slides.forEach(function(sl, i) {
        var vid = sl.querySelector('video');
        sl.classList.remove('is-active', 'is-prev', 'is-next');
        if (i === active) {
          sl.classList.add('is-active');
          sl.setAttribute('aria-hidden', 'false');
          if (vid) {
            try { vid.currentTime = 0; } catch (_e) {}
            if (autoplay) {
              var p = vid.play();
              if (p && p.catch) p.catch(function(){});
            }
          }
        } else {
          sl.classList.add(i < active ? 'is-prev' : 'is-next');
          sl.setAttribute('aria-hidden', 'true');
          if (vid) { try { vid.pause(); } catch (_e) {} }
        }
      });
      segs.forEach(function(seg, i) {
        seg.classList.toggle('is-done', i < active);
        seg.classList.toggle('is-active', i === active);
        if (fills[i]) fills[i].style.width = i < active ? '100%' : '0%';
      });
      applyAudio();
    }

    slides.forEach(function(sl, i) {
      var vid = sl.querySelector('video');
      if (!vid) return;
      vid.addEventListener('play', function() {
        if (i === active) startProgressLoop();
      });
      vid.addEventListener('timeupdate', function() {
        if (i === active) syncProgressOnce();
      });
      vid.addEventListener('ended', function() {
        if (i !== active) return;
        if (slides.length > 1 && autoAdvance) {
          goTo(active + 1);
        } else if (loopDeck) {
          try { vid.currentTime = 0; vid.play(); } catch (_e) {}
        }
      });
    });

    // Vertical swipe controls audio level (UP increases, DOWN decreases until mute).
    // Horizontal Left-to-Right swipe jumps to NEXT video (Right-to-Left = previous).
    var down = false, startX = 0, startY = 0, startVol = 0, axis = '';
    stage.addEventListener('pointerdown', function(e) {
      down = true;
      axis = '';
      startX = e.clientX;
      startY = e.clientY;
      startVol = muted ? 0 : volPct;
      if (stage.setPointerCapture) {
        try { stage.setPointerCapture(e.pointerId); } catch (_pc) {}
      }
    });
    stage.addEventListener('pointermove', function(e) {
      if (!down) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (!axis) {
        if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
          axis = 'v';
        } else if (Math.abs(dx) > 12 && Math.abs(dx) >= Math.abs(dy)) {
          axis = 'h';
        }
      }
      if (axis === 'v') {
        var rect = stage.getBoundingClientRect();
        var travel = Math.max(120, Math.min(260, (rect.height || 360) * 0.65));
        var nextV = Math.max(0, Math.min(100, Math.round(startVol + (-dy / travel) * 100)));
        volPct = nextV;
        muted = nextV === 0;
        applyAudio();
        showVolumeHud();
      }
    });
    function finishPointer(e) {
      if (!down) return;
      down = false;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (axis === 'v') {
        axis = '';
        return;
      }
      axis = '';
      if (Math.abs(dx) >= 36 && Math.abs(dx) >= Math.abs(dy)) {
        // Left-to-Right swipe (dx > 0) jumps to NEXT video
        goTo(dx > 0 ? active + 1 : active - 1);
        return;
      }
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
        var r = stage.getBoundingClientRect();
        var relX = (e.clientX - r.left) / Math.max(1, r.width);
        if (relX < 0.34) goTo(active - 1);
        else goTo(active + 1);
      }
    }
    stage.addEventListener('pointerup', finishPointer);
    stage.addEventListener('pointercancel', function() { down = false; axis = ''; });
    stage.addEventListener('keydown', function(e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        volPct = Math.min(100, (muted ? 0 : volPct) + 10);
        muted = volPct === 0;
        applyAudio();
        showVolumeHud();
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        volPct = Math.max(0, (muted ? 0 : volPct) - 10);
        muted = volPct === 0;
        applyAudio();
        showVolumeHud();
      }
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function(entries) {
        var vis = Boolean(entries[0] && entries[0].isIntersecting);
        var curVid = slides[active] && slides[active].querySelector('video');
        if (!curVid) return;
        if (vis && autoplay) { var p = curVid.play(); if (p && p.catch) p.catch(function(){}); }
        else if (!vis) { try { curVid.pause(); } catch (_e) {} }
      }, { threshold: 0.25 });
      io.observe(stage);
    }

    goTo(0);
    rafId = requestAnimationFrame(updateProgressLoop);
  });
`;
}
