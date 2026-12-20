import type {
  ContentBlock,
  FullscreenMediaBackdropMode,
  FullscreenMediaConfig,
  FullscreenMediaType,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor, sanitizeMediaUrl } from './security';

function clampNum(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeSafeMedia(url: unknown): string {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  const cleaned = sanitizeMediaUrl(raw);
  return cleaned === '#' ? '' : cleaned;
}

export function createDefaultFullscreenMediaConfig(
  mediaUrl = '',
  mediaType: FullscreenMediaType = 'image'
): FullscreenMediaConfig {
  return {
    mediaType,
    mediaUrl,
    posterUrl: '',
    mediaOpacity: 0.85,
    overlayColor: '#020617',
    overlayOpacity: 0.38,
    backdropMode: 'section',
    contentSurfaceColor: '#0f172a',
    contentSurfaceOpacity: 0.22,
    contentTextColor: '#f8fafc',
    contentMaxWidthPx: 1040,
    contentAlign: 'center',
    verticalAlign: 'center',
    minHeightVh: 88,
    objectFit: 'cover',
    loop: true,
    playbackRate: 1,
    blocks: [
      {
        id: `fsm-h-${Date.now().toString(36)}`,
        type: 'heading',
        data: { level: 2, text: 'Immersive Fullscreen Backdrop' },
      },
      {
        id: `fsm-p-${Date.now().toString(36)}`,
        type: 'paragraph',
        data: {
          text: 'Layer any Verselio blocks—headings, buttons, cards, galleries, or 3D scenes—over a customizable translucent video or image canvas.',
        },
      },
    ],
  };
}

export function normalizeFullscreenMediaConfig(
  raw?: Partial<FullscreenMediaConfig> | null
): FullscreenMediaConfig {
  const src: Partial<FullscreenMediaConfig> = raw || {};
  const mediaType: FullscreenMediaType = src.mediaType === 'video' ? 'video' : 'image';
  const backdropMode: FullscreenMediaBackdropMode =
    src.backdropMode === 'fixed-page' ? 'fixed-page' : 'section';
  const contentAlign =
    src.contentAlign === 'left' || src.contentAlign === 'right' ? src.contentAlign : 'center';
  const verticalAlign =
    src.verticalAlign === 'top' || src.verticalAlign === 'bottom' ? src.verticalAlign : 'center';
  const objectFit = src.objectFit === 'contain' ? 'contain' : 'cover';

  return {
    mediaType,
    mediaUrl: sanitizeSafeMedia(src.mediaUrl),
    posterUrl: sanitizeSafeMedia(src.posterUrl),
    mediaOpacity: Math.round(clampNum(src.mediaOpacity, 0.05, 1, 0.85) * 100) / 100,
    overlayColor: sanitizeCssColor(src.overlayColor, '#020617'),
    overlayOpacity: Math.round(clampNum(src.overlayOpacity, 0, 0.95, 0.38) * 100) / 100,
    backdropMode,
    contentSurfaceColor: sanitizeCssColor(src.contentSurfaceColor, '#0f172a'),
    contentSurfaceOpacity: Math.round(clampNum(src.contentSurfaceOpacity, 0, 0.95, 0.22) * 100) / 100,
    contentTextColor: sanitizeCssColor(src.contentTextColor, '#f8fafc'),
    contentMaxWidthPx: Math.round(clampNum(src.contentMaxWidthPx, 560, 1400, 1040)),
    contentAlign,
    verticalAlign,
    minHeightVh: Math.round(clampNum(src.minHeightVh, 40, 100, 88)),
    objectFit,
    loop: src.loop !== false,
    playbackRate: Math.round(clampNum(src.playbackRate, 0.4, 2, 1) * 100) / 100,
    blocks: Array.isArray(src.blocks) ? src.blocks : [],
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(2, 6, 23, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveFullscreenMediaSurfaceRgba(color: string, opacity: number): string {
  const safe = sanitizeCssColor(color, '#0f172a');
  const op = Math.max(0, Math.min(0.95, opacity));
  if (op <= 0) return 'transparent';
  return safe.startsWith('#') ? hexToRgba(safe, op) : safe;
}

export function renderFullscreenMediaStaticHtml(
  raw?: Partial<FullscreenMediaConfig> | null,
  renderNestedBlocks?: (blocks: ContentBlock[]) => string,
  scrollAttr = ''
): string {
  const cfg = normalizeFullscreenMediaConfig(raw);
  const nestedHtml = renderNestedBlocks ? renderNestedBlocks(cfg.blocks) : '';
  const overlayBg = resolveFullscreenMediaSurfaceRgba(cfg.overlayColor, cfg.overlayOpacity);
  const surfaceBg = resolveFullscreenMediaSurfaceRgba(cfg.contentSurfaceColor, cfg.contentSurfaceOpacity);

  const mediaEl = cfg.mediaUrl
    ? cfg.mediaType === 'video'
      ? `<video class="vsl-fsm-media" src="${escapeHtml(cfg.mediaUrl)}"${cfg.posterUrl ? ` poster="${escapeHtml(cfg.posterUrl)}"` : ''} autoplay muted playsinline${cfg.loop ? ' loop' : ''} disablepictureinpicture controlslist="nodownload nofullscreen noremoteplayback" data-vsl-fsm-rate="${cfg.playbackRate}" tabindex="-1" aria-hidden="true"></video>`
      : `<img class="vsl-fsm-media" src="${escapeHtml(cfg.mediaUrl)}" alt="" loading="eager" decoding="async" aria-hidden="true" />`
    : `<div class="vsl-fsm-fallback" aria-hidden="true"></div>`;

  const vars = [
    `--vsl-fsm-min-h:${cfg.minHeightVh}vh`,
    `--vsl-fsm-media-op:${cfg.mediaOpacity}`,
    `--vsl-fsm-fit:${cfg.objectFit}`,
    `--vsl-fsm-overlay:${overlayBg}`,
    `--vsl-fsm-surf-bg:${surfaceBg}`,
    `--vsl-fsm-fg:${cfg.contentTextColor}`,
    `--vsl-fsm-max-w:${cfg.contentMaxWidthPx}px`,
  ].join(';');

  const modeCls = cfg.backdropMode === 'fixed-page' ? ' is-fixed-page' : ' is-section';
  const alignCls = ` is-align-${cfg.contentAlign} is-valign-${cfg.verticalAlign}`;

  if (cfg.backdropMode === 'fixed-page') {
    const fgBlock = nestedHtml
      ? `<div class="vsl-fsm-stage"${scrollAttr}><div class="vsl-fsm-content${cfg.contentSurfaceOpacity > 0 ? ' has-surface' : ''}">${nestedHtml}</div></div>`
      : '';
    // Omit scrollAttr on the outer fixed-page section so scroll-reveal transforms cannot trap position:fixed.
    // Inline CSS variables directly on .vsl-fsm-fixed-layer so they persist after portaling to document.body.
    return `<section class="vsl-fullscreen-media${modeCls}${alignCls}" data-vsl-fullscreen-media="true" data-fsm-mode="fixed-page" style="${escapeHtml(vars)}"><div class="vsl-fsm-fixed-layer" data-vsl-fsm-fixed-layer="true" style="${escapeHtml(vars)}" aria-hidden="true">${mediaEl}<div class="vsl-fsm-overlay"></div></div>${fgBlock}</section>`;
  }

  return `<section class="vsl-fullscreen-media${modeCls}${alignCls}" data-vsl-fullscreen-media="true" data-fsm-mode="section"${scrollAttr} style="${escapeHtml(vars)}"><div class="vsl-fsm-bg-layer" aria-hidden="true">${mediaEl}<div class="vsl-fsm-overlay"></div></div><div class="vsl-fsm-stage"><div class="vsl-fsm-content${cfg.contentSurfaceOpacity > 0 ? ' has-surface' : ''}">${nestedHtml}</div></div></section>`;
}

export function buildFullscreenMediaStaticCss(): string {
  return `
/* Fullscreen Media Background Block (Video / Image with Transparency & Nested Block Compatibility) */
html, body {
  overflow-x: clip;
}
.vsl-fullscreen-media {
  position: relative;
  width: 100vw;
  max-width: 100vw;
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
  margin-top: 1.75rem;
  margin-bottom: 1.75rem;
  min-height: var(--vsl-fsm-min-h, 88vh);
  display: flex;
  flex-direction: column;
  justify-content: center;
  color: var(--vsl-fsm-fg, #f8fafc);
}
.vsl-fullscreen-media.is-section {
  overflow: hidden;
  background: #020617;
  isolation: isolate;
}
.vsl-fullscreen-media.is-fixed-page {
  min-height: auto;
  background: transparent;
  isolation: auto;
  transform: none !important;
  opacity: 1 !important;
  margin-top: 0;
  margin-bottom: 0;
}
.vsl-fsm-bg-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}
.vsl-fsm-fixed-layer {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background: #020617;
}
.vsl-fsm-media {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: var(--vsl-fsm-fit, cover);
  opacity: var(--vsl-fsm-media-op, 0.85);
  display: block;
  pointer-events: none;
  user-select: none;
}
.vsl-fsm-media::-webkit-media-controls,
.vsl-fsm-media::-webkit-media-controls-enclosure,
.vsl-fsm-media::-webkit-media-controls-panel,
.vsl-fsm-media::-webkit-media-controls-play-button,
.vsl-fsm-media::-webkit-media-controls-start-playback-button {
  display: none !important;
  opacity: 0 !important;
  -webkit-appearance: none !important;
}
.vsl-fsm-fallback {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 22% 24%, rgba(56,189,248,0.28), transparent 55%), linear-gradient(135deg, #020617, #0f172a 55%, #1e1b4b);
  opacity: var(--vsl-fsm-media-op, 0.85);
}
.vsl-fsm-overlay {
  position: absolute;
  inset: 0;
  background: var(--vsl-fsm-overlay, rgba(2,6,23,0.38));
  pointer-events: none;
}
.vsl-fsm-stage {
  position: relative;
  z-index: 2;
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: clamp(2rem, 5vw, 4.5rem) clamp(1rem, 4vw, 2.5rem);
  box-sizing: border-box;
}
.vsl-fullscreen-media.is-valign-top .vsl-fsm-stage { justify-content: flex-start; }
.vsl-fullscreen-media.is-valign-center .vsl-fsm-stage { justify-content: center; }
.vsl-fullscreen-media.is-valign-bottom .vsl-fsm-stage { justify-content: flex-end; }
.vsl-fullscreen-media.is-align-left .vsl-fsm-stage { align-items: flex-start; text-align: left; }
.vsl-fullscreen-media.is-align-center .vsl-fsm-stage { align-items: center; text-align: center; }
.vsl-fullscreen-media.is-align-right .vsl-fsm-stage { align-items: flex-end; text-align: right; }
.vsl-fsm-content {
  width: min(100%, var(--vsl-fsm-max-w, 1040px));
  box-sizing: border-box;
}
.vsl-fsm-content.has-surface {
  background: var(--vsl-fsm-surf-bg, rgba(15,23,42,0.22));
  border: 1px solid rgba(255,255,255,0.16);
  border-radius: 18px;
  padding: clamp(1.25rem, 3vw, 2.5rem);
  box-shadow: 0 24px 60px -28px rgba(2,6,23,0.65);
}
.vsl-fsm-content > *:first-child { margin-top: 0; }
.vsl-fsm-content > *:last-child { margin-bottom: 0; }
.vsl-fsm-content h1, .vsl-fsm-content h2, .vsl-fsm-content h3, .vsl-fsm-content h4, .vsl-fsm-content p {
  color: inherit;
}
html.vsl-has-fixed-media-html,
html:has([data-fsm-mode="fixed-page"]) {
  background: #020617;
}
body.vsl-has-fixed-media-bg,
body:has([data-fsm-mode="fixed-page"]) {
  background: transparent !important;
  position: relative;
}
body.vsl-has-fixed-media-bg header.site-header,
body:has([data-fsm-mode="fixed-page"]) header.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
}
body.vsl-has-fixed-media-bg main#main-content,
body:has([data-fsm-mode="fixed-page"]) main#main-content {
  position: relative;
  z-index: 10;
  background: transparent !important;
}
body.vsl-has-fixed-media-bg footer.site-footer,
body:has([data-fsm-mode="fixed-page"]) footer.site-footer {
  position: relative;
  z-index: 10;
}
@media (max-width: 640px) {
  .vsl-fullscreen-media.is-section {
    min-height: max(54vh, calc(var(--vsl-fsm-min-h, 88vh) * 0.72));
  }
}
`;
}

export function buildFullscreenMediaStaticJs(): string {
  return `
  // Fullscreen Media Background Runtime (controls-free video playback + fixed-page backdrop portal)
  document.querySelectorAll('[data-vsl-fullscreen-media="true"]').forEach(function(section) {
    var mediaRoot = section;
    if (section.getAttribute('data-fsm-mode') === 'fixed-page') {
      document.documentElement.classList.add('vsl-has-fixed-media-html');
      document.body.classList.add('vsl-has-fixed-media-bg');
      var fixedLayer = section.querySelector('.vsl-fsm-fixed-layer');
      if (fixedLayer && fixedLayer.parentNode !== document.body) {
        document.body.insertBefore(fixedLayer, document.body.firstChild);
        mediaRoot = fixedLayer;
      }
    }
    var vid = mediaRoot.querySelector('video.vsl-fsm-media');
    if (!vid) return;
    vid.controls = false;
    vid.muted = true;
    var rate = parseFloat(vid.getAttribute('data-vsl-fsm-rate') || '1');
    if (isFinite(rate) && rate >= 0.4 && rate <= 2) {
      try { vid.playbackRate = rate; } catch (_e) {}
    }
    try {
      var p = vid.play();
      if (p && typeof p.catch === 'function') p.catch(function(){});
    } catch (_e) {}
  });
`;
}
