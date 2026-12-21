import type {
  Carousel3dClickAction,
  Carousel3dConfig,
  Carousel3dCurvature,
  Carousel3dSlide,
  PageEntry,
  PostEntry,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor, sanitizeUrl } from './security';

export const CAROUSEL_3D_CURVATURES: Array<{
  id: Carousel3dCurvature;
  label: string;
  description: string;
}> = [
  {
    id: 'concave-arc',
    label: 'Concave Studio Arc',
    description: 'Inward-curving panoramic arc matching the studio gallery showcase',
  },
  {
    id: 'convex-coverflow',
    label: 'Convex Coverflow',
    description: 'Outward-angled perspective deck with bold center focus',
  },
  {
    id: 'cylinder-ring',
    label: '3D Cylinder Ring',
    description: 'Deep 360-degree spatial orbital ring rotation',
  },
];

export function createDefaultCarousel3dConfig(
  seedImages: Array<{ url: string; title?: string }> = []
): Carousel3dConfig {
  const slides = seedImages.map((img, idx) => ({
    id: `c3d-seed-${idx + 1}`,
    imageUrl: img.url,
    title: img.title || `Slide ${idx + 1}`,
    subtitle: '',
    alt: img.title || `Slide ${idx + 1}`,
    linkType: 'none' as const,
    pageId: undefined,
    postId: undefined,
    customUrl: '',
    ctaLabel: '',
  }));
  return normalizeCarousel3d({ slides });
}

export function normalizeCarousel3d(input?: Partial<Carousel3dConfig>): Carousel3dConfig {
  const curvature: Carousel3dCurvature =
    input?.curvature === 'convex-coverflow' ||
    input?.curvature === 'cylinder-ring' ||
    input?.curvature === 'concave-arc'
      ? input.curvature
      : 'concave-arc';

  const clickAction: Carousel3dClickAction =
    input?.clickAction === 'direct-navigate' ||
    input?.clickAction === 'lightbox-only' ||
    input?.clickAction === 'lightbox-with-link'
      ? input.clickAction
      : 'lightbox-with-link';

  const rawSlides = Array.isArray(input?.slides) ? input.slides : [];
  const slides: Carousel3dSlide[] = rawSlides.map((s, idx) => ({
    id: String(s.id || `c3d-${idx + 1}`),
    imageUrl: String(s.imageUrl || '').trim(),
    title: String(s.title || `Item ${idx + 1}`),
    subtitle: String(s.subtitle || ''),
    alt: String(s.alt || s.title || `Carousel item ${idx + 1}`),
    linkType:
      s.linkType === 'page' || s.linkType === 'post' || s.linkType === 'url'
        ? s.linkType
        : 'none',
    pageId: s.pageId ? String(s.pageId) : undefined,
    postId: s.postId ? String(s.postId) : undefined,
    customUrl: s.customUrl ? String(s.customUrl).trim() : '',
    ctaLabel: s.ctaLabel ? String(s.ctaLabel) : '',
  }));

  return {
    heading: String(input?.heading ?? ''),
    subtitle: String(input?.subtitle ?? ''),
    slides,
    curvature,
    perspectivePx: Math.max(700, Math.min(2200, Math.round(Number(input?.perspectivePx || 1280)))),
    curveAngleDeg: Math.max(10, Math.min(48, Math.round(Number(input?.curveAngleDeg || 24)))),
    cardWidthPx: Math.max(180, Math.min(420, Math.round(Number(input?.cardWidthPx || 270)))),
    cardHeightPx: Math.max(200, Math.min(480, Math.round(Number(input?.cardHeightPx || 310)))),
    cardGapPx: Math.max(12, Math.min(72, Math.round(Number(input?.cardGapPx || 32)))),
    borderRadiusPx: Math.max(0, Math.min(32, Math.round(Number(input?.borderRadiusPx ?? 14)))),
    heightPx: Math.max(320, Math.min(720, Math.round(Number(input?.heightPx || 440)))),
    backgroundColor: sanitizeCssColor(input?.backgroundColor, '#050507'),
    transparentBackground: Boolean(input?.transparentBackground),
    accentColor: sanitizeCssColor(input?.accentColor, '#38bdf8'),
    captionColor: sanitizeCssColor(input?.captionColor, '#f8fafc'),
    showCaptions: input?.showCaptions !== false,
    showArrows: input?.showArrows !== false,
    showDots: input?.showDots !== false,
    autoRotate: Boolean(input?.autoRotate),
    autoRotateIntervalMs: Math.max(1800, Math.min(9000, Math.round(Number(input?.autoRotateIntervalMs || 3800)))),
    enableWheel: input?.enableWheel !== false,
    enableFullscreenLightbox: input?.enableFullscreenLightbox !== false,
    clickAction,
    fullWidth: Boolean(input?.fullWidth),
  };
}

/**
 * Pure 3D geometry helper used by both Studio preview and unit tests.
 * Concave Arc reproduces the exact inward-angled gallery perspective where
 * side cards angle toward the viewer and curve gently around the center stage.
 */
export function computeCarousel3dCardTransform(
  offset: number,
  cfg: Pick<Carousel3dConfig, 'curvature' | 'curveAngleDeg' | 'cardWidthPx' | 'cardGapPx'>
): {
  translateX: number;
  translateZ: number;
  rotateY: number;
  scale: number;
  opacity: number;
  zIndex: number;
} {
  const absOff = Math.abs(offset);
  const stepX = cfg.cardWidthPx + cfg.cardGapPx;

  if (cfg.curvature === 'cylinder-ring') {
    const angleDeg = offset * Math.min(44, cfg.curveAngleDeg + 8);
    const rad = (angleDeg * Math.PI) / 180;
    const radius = Math.max(360, stepX * 1.85);
    const tx = Math.sin(rad) * radius;
    const tz = (Math.cos(rad) - 1) * radius * 0.72;
    return {
      translateX: Number(tx.toFixed(1)),
      translateZ: Number(tz.toFixed(1)),
      rotateY: Number((-angleDeg).toFixed(2)),
      scale: Number(Math.max(0.74, 1 - absOff * 0.06).toFixed(3)),
      opacity: absOff > 3.2 ? 0 : Number(Math.max(0.28, 1 - absOff * 0.22).toFixed(3)),
      zIndex: Math.round(50 - absOff * 10),
    };
  }

  if (cfg.curvature === 'convex-coverflow') {
    const tx = offset * (stepX * 0.86);
    const tz = -absOff * 95;
    const ry = Math.max(-55, Math.min(55, -offset * cfg.curveAngleDeg));
    return {
      translateX: Number(tx.toFixed(1)),
      translateZ: Number(tz.toFixed(1)),
      rotateY: Number(ry.toFixed(2)),
      scale: Number(Math.max(0.76, 1 - absOff * 0.08).toFixed(3)),
      opacity: absOff > 3.2 ? 0 : Number(Math.max(0.32, 1 - absOff * 0.2).toFixed(3)),
      zIndex: Math.round(50 - absOff * 10),
    };
  }

  // Default: 'concave-arc' — matches reference studio showcase:
  // Center card sits flush & sharp (0deg), left cards angle inward (+rotateY) and curve forward slightly on Z,
  // right cards angle inward (-rotateY), producing the signature concave gallery wall.
  const clamped = Math.max(-3.5, Math.min(3.5, offset));
  const tx = clamped * (stepX * 0.94);
  const ry = Math.max(-54, Math.min(54, -clamped * cfg.curveAngleDeg));
  const tz = Math.pow(absOff, 1.35) * 44;
  const scale = Math.max(0.84, 1.0 - absOff * 0.025);
  const opacity = absOff > 3.1 ? 0 : Math.max(0.38, 1 - absOff * 0.14);
  return {
    translateX: Number(tx.toFixed(1)),
    translateZ: Number(tz.toFixed(1)),
    rotateY: Number(ry.toFixed(2)),
    scale: Number(scale.toFixed(3)),
    opacity: Number(opacity.toFixed(3)),
    zIndex: Math.round(50 - absOff * 8),
  };
}

export function resolveCarousel3dSlideHref(
  slide: Carousel3dSlide,
  options?: {
    publishedPages?: PageEntry[];
    publishedPosts?: PostEntry[];
    relativePrefix?: string;
  }
): { href: string; label: string } {
  const rel = options?.relativePrefix || '';
  if (slide.linkType === 'page' && slide.pageId) {
    const page = (options?.publishedPages || []).find(
      (p) => p.id === slide.pageId || p.slug === slide.pageId
    );
    if (page) {
      const slug = page.slug === 'index' ? 'index.html' : `${page.slug}.html`;
      return { href: `${rel}${slug}`, label: slide.ctaLabel || `Open ${page.title}` };
    }
  }
  if (slide.linkType === 'post' && slide.postId) {
    const post = (options?.publishedPosts || []).find(
      (p) => p.id === slide.postId || p.slug === slide.postId
    );
    if (post) {
      return {
        href: `${rel}posts/${post.slug}.html`,
        label: slide.ctaLabel || `Read ${post.title}`,
      };
    }
  }
  if (slide.linkType === 'url' && slide.customUrl) {
    const clean = sanitizeUrl(slide.customUrl);
    if (clean) return { href: clean, label: slide.ctaLabel || 'Open link' };
  }
  return { href: '', label: '' };
}

export function renderCarousel3dStaticHtml(
  input: Partial<Carousel3dConfig> | undefined,
  options?: {
    blockId?: string;
    mapUrl?: (u: string) => string;
    publishedPages?: PageEntry[];
    publishedPosts?: PostEntry[];
    relativePrefix?: string;
    scrollAttr?: string;
  }
): string {
  const cfg = normalizeCarousel3d(input);
  const mapUrl = options?.mapUrl || ((u: string) => u);
  const scrollAttr = options?.scrollAttr || '';
  const safeId = `vsl-c3d-${(options?.blockId || 'deck').replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const validSlides = cfg.slides.filter((s) => Boolean(s.imageUrl));
  if (validSlides.length === 0) {
    return `<section class="vsl-c3d-empty" data-vsl-carousel-3d="true"${scrollAttr}><p>Add images from your Media Library to display the interactive 3D Carousel.</p></section>`;
  }

  const cardsHtml = validSlides
    .map((slide, idx) => {
      const imgUrl = escapeHtml(mapUrl(slide.imageUrl));
      const resolved = resolveCarousel3dSlideHref(slide, options);
      const captionHtml = cfg.showCaptions
        ? `<div class="vsl-c3d-scrim"><div class="vsl-c3d-cap-title">${escapeHtml(slide.title)}</div>${slide.subtitle ? `<div class="vsl-c3d-cap-sub">${escapeHtml(slide.subtitle)}</div>` : ''}</div>`
        : '';
      return `<figure class="vsl-c3d-card${idx === 0 ? ' is-active' : ''}" data-c3d-card="${idx}" data-c3d-src="${imgUrl}" data-c3d-title="${escapeHtml(slide.title)}" data-c3d-sub="${escapeHtml(slide.subtitle || '')}" data-c3d-href="${escapeHtml(resolved.href)}" data-c3d-cta="${escapeHtml(resolved.label)}" role="button" tabindex="0" aria-label="${escapeHtml(slide.title)}">
  <img src="${imgUrl}" alt="${escapeHtml(slide.alt || slide.title)}" loading="lazy" decoding="async" draggable="false" />
  ${captionHtml}
</figure>`;
    })
    .join('');

  const dotsHtml = cfg.showDots
    ? `<div class="vsl-c3d-dots" role="tablist" aria-label="Carousel slides">${validSlides
        .map(
          (s, idx) =>
            `<button type="button" class="vsl-c3d-dot${idx === 0 ? ' is-active' : ''}" data-c3d-dot="${idx}" aria-label="Select ${escapeHtml(s.title)}" aria-selected="${idx === 0 ? 'true' : 'false'}"></button>`
        )
        .join('')}</div>`
    : '';

  const arrowsHtml = cfg.showArrows
    ? `<button type="button" class="vsl-c3d-nav is-prev" data-c3d-prev="true" aria-label="Previous slide"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg></button><button type="button" class="vsl-c3d-nav is-next" data-c3d-next="true" aria-label="Next slide"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg></button>`
    : '';

  const headerHtml =
    cfg.heading || cfg.subtitle
      ? `<div class="vsl-c3d-head">${cfg.heading ? `<h3>${escapeHtml(cfg.heading)}</h3>` : ''}${cfg.subtitle ? `<p>${escapeHtml(cfg.subtitle)}</p>` : ''}</div>`
      : '';

  const styleVars = [
    `--vsl-c3d-bg:${cfg.transparentBackground ? 'transparent' : cfg.backgroundColor}`,
    `--vsl-c3d-accent:${cfg.accentColor}`,
    `--vsl-c3d-cap:${cfg.captionColor}`,
    `--vsl-c3d-persp:${cfg.perspectivePx}px`,
    `--vsl-c3d-cw:${cfg.cardWidthPx}px`,
    `--vsl-c3d-ch:${cfg.cardHeightPx}px`,
    `--vsl-c3d-r:${cfg.borderRadiusPx}px`,
    `--vsl-c3d-h:${cfg.heightPx}px`,
  ].join(';');

  return `<section id="${safeId}" class="vsl-c3d-block${cfg.fullWidth ? ' is-full-width' : ''}${cfg.transparentBackground ? ' is-transparent' : ''}" data-vsl-carousel-3d="true" data-c3d-curvature="${escapeHtml(cfg.curvature)}" data-c3d-angle="${cfg.curveAngleDeg}" data-c3d-cw="${cfg.cardWidthPx}" data-c3d-gap="${cfg.cardGapPx}" data-c3d-autorotate="${cfg.autoRotate ? cfg.autoRotateIntervalMs : 0}" data-c3d-wheel="${cfg.enableWheel ? '1' : '0'}" data-c3d-lightbox="${cfg.enableFullscreenLightbox ? '1' : '0'}" data-c3d-action="${escapeHtml(cfg.clickAction)}" style="${styleVars}"${scrollAttr}>
  ${headerHtml}
  <div class="vsl-c3d-viewport" data-c3d-viewport="true">
    <div class="vsl-c3d-stage" data-c3d-stage="true">${cardsHtml}</div>
    ${arrowsHtml}
  </div>
  ${dotsHtml}
  <div class="vsl-c3d-lb" id="${safeId}-lb" data-c3d-lb="true" hidden>
    <div class="vsl-c3d-lb-backdrop" data-c3d-lb-close="true"></div>
    <div class="vsl-c3d-lb-shell" role="dialog" aria-modal="true" aria-label="Fullscreen image preview">
      <button type="button" class="vsl-c3d-lb-close" data-c3d-lb-close="true" aria-label="Close fullscreen image">✕</button>
      <button type="button" class="vsl-c3d-lb-arrow is-prev" data-c3d-lb-prev="true" aria-label="Previous image">‹</button>
      <img class="vsl-c3d-lb-img" data-c3d-lb-img="true" src="" alt="" />
      <button type="button" class="vsl-c3d-lb-arrow is-next" data-c3d-lb-next="true" aria-label="Next image">›</button>
      <div class="vsl-c3d-lb-bar">
        <div class="vsl-c3d-lb-meta">
          <strong data-c3d-lb-title="true"></strong>
          <span data-c3d-lb-sub="true"></span>
        </div>
        <a class="vsl-c3d-lb-cta" data-c3d-lb-cta="true" href="#" hidden>Open Page →</a>
      </div>
    </div>
  </div>
</section>`;
}

export function buildCarousel3dStaticCss(): string {
  return `
/* 3D Perspective Rotative Carousel + Fullscreen Lightbox */
.vsl-c3d-block { position: relative; margin: 1.75rem 0; padding: 2rem 0 1.65rem; background: var(--vsl-c3d-bg, #050507); color: var(--vsl-c3d-cap, #f8fafc); border-radius: 18px; overflow: hidden; user-select: none; -webkit-user-select: none; }
.vsl-c3d-block.is-transparent { background: transparent; color: inherit; }
.vsl-c3d-block.is-transparent .vsl-c3d-dot { background: rgba(100,116,139,0.45); }
.vsl-c3d-block.is-full-width { width: 100vw; max-width: 100vw; margin-left: calc(50% - 50vw); margin-right: calc(50% - 50vw); border-radius: 0; }
.vsl-c3d-head { text-align: center; padding: 0 1.25rem 0.85rem; }
.vsl-c3d-head h3 { margin: 0; font-size: 1.35rem; font-weight: 700; letter-spacing: -0.02em; }
.vsl-c3d-head p { margin: 0.3rem auto 0; max-width: 540px; font-size: 0.88rem; opacity: 0.72; }
.vsl-c3d-viewport { position: relative; height: var(--vsl-c3d-h, 440px); width: 100%; overflow: hidden; perspective: var(--vsl-c3d-persp, 1280px); perspective-origin: 50% 50%; touch-action: pan-y; cursor: grab; }
.vsl-c3d-viewport:active { cursor: grabbing; }
.vsl-c3d-stage { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; }
.vsl-c3d-card { position: absolute; left: 50%; top: 50%; width: var(--vsl-c3d-cw, 270px); height: var(--vsl-c3d-ch, 310px); margin: calc(var(--vsl-c3d-ch, 310px) * -0.5) 0 0 calc(var(--vsl-c3d-cw, 270px) * -0.5); border-radius: var(--vsl-c3d-r, 14px); overflow: hidden; background: #111318; box-shadow: 0 24px 52px -16px rgba(0,0,0,0.78), 0 0 0 1px rgba(255,255,255,0.08); cursor: pointer; will-change: transform, opacity; transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 340ms ease, box-shadow 260ms ease; }
.vsl-c3d-viewport.is-dragging .vsl-c3d-card { transition: none; }
.vsl-c3d-card.is-active { box-shadow: 0 30px 70px -16px rgba(0,0,0,0.88), 0 0 0 1px rgba(255,255,255,0.18); }
.vsl-c3d-card img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
.vsl-c3d-scrim { position: absolute; left: 0; right: 0; bottom: 0; padding: 2.2rem 0.9rem 0.8rem; background: linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.28) 55%, transparent 100%); color: var(--vsl-c3d-cap, #f8fafc); pointer-events: none; }
.vsl-c3d-cap-title { font-size: 0.84rem; font-weight: 500; letter-spacing: 0.01em; line-height: 1.25; }
.vsl-c3d-cap-sub { font-size: 0.72rem; opacity: 0.72; margin-top: 2px; }
.vsl-c3d-nav { position: absolute; top: 50%; transform: translateY(-50%); z-index: 60; width: 42px; height: 42px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.2); background: rgba(10,12,18,0.68); backdrop-filter: blur(8px); color: #fff; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: background-color .16s ease, transform .16s ease; }
.vsl-c3d-nav:hover { background: rgba(255,255,255,0.16); transform: translateY(-50%) scale(1.06); }
.vsl-c3d-nav.is-prev { left: 16px; }
.vsl-c3d-nav.is-next { right: 16px; }
.vsl-c3d-dots { display: flex; align-items: center; justify-content: center; gap: 7px; padding-top: 0.65rem; }
.vsl-c3d-dot { width: 8px; height: 8px; border-radius: 999px; border: none; padding: 0; background: rgba(255,255,255,0.28); cursor: pointer; transition: width .22s ease, background-color .22s ease; }
.vsl-c3d-dot.is-active { width: 24px; background: var(--vsl-c3d-accent, #38bdf8); }
.vsl-c3d-empty { padding: 2rem; text-align: center; border-radius: 14px; border: 1px dashed rgba(148,163,184,0.35); opacity: 0.75; }

/* Fullscreen Image Viewer Lightbox (Body-Portaled) */
.vsl-c3d-lb { position: fixed; inset: 0; z-index: 99995; display: flex; align-items: center; justify-content: center; }
.vsl-c3d-lb[hidden] { display: none !important; }
.vsl-c3d-lb-backdrop { position: absolute; inset: 0; background: rgba(3,4,8,0.92); backdrop-filter: blur(12px); }
.vsl-c3d-lb-shell { position: relative; z-index: 2; width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 3.5rem 4rem 4.5rem; box-sizing: border-box; }
.vsl-c3d-lb-img { max-width: min(92vw, 1360px); max-height: calc(100vh - 9.5rem); object-fit: contain; border-radius: 14px; box-shadow: 0 32px 90px rgba(0,0,0,0.75); }
.vsl-c3d-lb-close { position: absolute; top: 18px; right: 20px; width: 42px; height: 42px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.24); background: rgba(15,23,42,0.75); color: #fff; font-size: 1.1rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.vsl-c3d-lb-arrow { position: absolute; top: 50%; transform: translateY(-50%); width: 46px; height: 46px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.22); background: rgba(15,23,42,0.72); color: #fff; font-size: 1.7rem; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.vsl-c3d-lb-arrow.is-prev { left: 18px; }
.vsl-c3d-lb-arrow.is-next { right: 18px; }
.vsl-c3d-lb-bar { position: absolute; left: 24px; right: 24px; bottom: 18px; display: flex; align-items: center; justify-content: space-between; gap: 1rem; max-width: 1120px; margin: 0 auto; padding: 0.75rem 1.1rem; border-radius: 14px; background: rgba(15,23,42,0.82); border: 1px solid rgba(255,255,255,0.14); color: #f8fafc; backdrop-filter: blur(10px); }
.vsl-c3d-lb-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.vsl-c3d-lb-meta strong { font-size: 0.95rem; font-weight: 700; }
.vsl-c3d-lb-meta span { font-size: 0.78rem; opacity: 0.72; }
.vsl-c3d-lb-cta { padding: 0.5rem 1rem; border-radius: 999px; background: var(--vsl-c3d-accent, #38bdf8); color: #04101a; font-size: 0.82rem; font-weight: 700; text-decoration: none; white-space: nowrap; }
.vsl-c3d-lb-cta[hidden] { display: none; }
@media (max-width: 640px) { .vsl-c3d-lb-shell { padding: 3rem 1rem 5.5rem; } .vsl-c3d-lb-arrow { width: 38px; height: 38px; } .vsl-c3d-lb-bar { flex-direction: column; align-items: flex-start; } }
`;
}

export function buildCarousel3dStaticJs(): string {
  return `
  // 3D Rotative & Touch-Reactive Carousel + Body-Portaled Fullscreen Lightbox
  document.querySelectorAll('[data-vsl-carousel-3d="true"]').forEach(function(root) {
    var viewport = root.querySelector('[data-c3d-viewport="true"]');
    var cards = Array.prototype.slice.call(root.querySelectorAll('[data-c3d-card]'));
    var dots = Array.prototype.slice.call(root.querySelectorAll('[data-c3d-dot]'));
    var prevBtn = root.querySelector('[data-c3d-prev="true"]');
    var nextBtn = root.querySelector('[data-c3d-next="true"]');
    var lb = root.querySelector('[data-c3d-lb="true"]');
    if (!viewport || !cards.length) return;

    var curvature = root.getAttribute('data-c3d-curvature') || 'concave-arc';
    var curveAngle = parseFloat(root.getAttribute('data-c3d-angle') || '24') || 24;
    var cardW = parseFloat(root.getAttribute('data-c3d-cw') || '270') || 270;
    var cardGap = parseFloat(root.getAttribute('data-c3d-gap') || '32') || 32;
    var autoMs = parseInt(root.getAttribute('data-c3d-autorotate') || '0', 10) || 0;
    var wheelOn = root.getAttribute('data-c3d-wheel') !== '0';
    var lbEnabled = root.getAttribute('data-c3d-lightbox') !== '0';
    var clickAction = root.getAttribute('data-c3d-action') || 'lightbox-with-link';

    if (lb && lb.parentNode !== document.body) {
      var cs = window.getComputedStyle(root);
      lb.style.setProperty('--vsl-c3d-accent', cs.getPropertyValue('--vsl-c3d-accent') || '#38bdf8');
      document.body.appendChild(lb);
    }

    var total = cards.length;
    var active = Math.floor(total / 2);
    var dragDelta = 0;
    var autoTimer = 0;
    var lbIndex = 0;

    function shortestOffset(i, center) {
      var diff = i - center;
      if (total > 2) {
        while (diff > total / 2) diff -= total;
        while (diff < -total / 2) diff += total;
      }
      return diff;
    }

    function layout(fracCenter) {
      var stepX = cardW + cardGap;
      cards.forEach(function(card, idx) {
        var off = shortestOffset(idx, fracCenter);
        var absOff = Math.abs(off);
        var tx = 0, tz = 0, ry = 0, sc = 1, op = 1, zi = 10;

        if (curvature === 'cylinder-ring') {
          var aDeg = off * Math.min(44, curveAngle + 8);
          var rad = aDeg * Math.PI / 180;
          var radR = Math.max(360, stepX * 1.85);
          tx = Math.sin(rad) * radR;
          tz = (Math.cos(rad) - 1) * radR * 0.72;
          ry = -aDeg;
          sc = Math.max(0.74, 1 - absOff * 0.06);
          op = absOff > 3.2 ? 0 : Math.max(0.28, 1 - absOff * 0.22);
          zi = Math.round(50 - absOff * 10);
        } else if (curvature === 'convex-coverflow') {
          tx = off * (stepX * 0.86);
          tz = -absOff * 95;
          ry = Math.max(-55, Math.min(55, -off * curveAngle));
          sc = Math.max(0.76, 1 - absOff * 0.08);
          op = absOff > 3.2 ? 0 : Math.max(0.32, 1 - absOff * 0.2);
          zi = Math.round(50 - absOff * 10);
        } else {
          var cl = Math.max(-3.5, Math.min(3.5, off));
          tx = cl * (stepX * 0.94);
          ry = Math.max(-54, Math.min(54, -cl * curveAngle));
          tz = Math.pow(absOff, 1.35) * 44;
          sc = Math.max(0.84, 1 - absOff * 0.025);
          op = absOff > 3.1 ? 0 : Math.max(0.38, 1 - absOff * 0.14);
          zi = Math.round(50 - absOff * 8);
        }

        card.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, 0, ' + tz.toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
        card.style.opacity = op.toFixed(3);
        card.style.zIndex = String(zi);
        card.classList.toggle('is-active', Math.round(absOff * 10) === 0);
        card.style.pointerEvents = op > 0.05 ? 'auto' : 'none';
      });
      var snapIdx = ((Math.round(fracCenter) % total) + total) % total;
      dots.forEach(function(d, i) {
        d.classList.toggle('is-active', i === snapIdx);
        d.setAttribute('aria-selected', i === snapIdx ? 'true' : 'false');
      });
    }

    function goTo(idx) {
      active = ((idx % total) + total) % total;
      dragDelta = 0;
      layout(active);
    }

    function openLightbox(idx) {
      if (!lb) return;
      lbIndex = ((idx % total) + total) % total;
      var card = cards[lbIndex];
      var img = lb.querySelector('[data-c3d-lb-img="true"]');
      var titleEl = lb.querySelector('[data-c3d-lb-title="true"]');
      var subEl = lb.querySelector('[data-c3d-lb-sub="true"]');
      var ctaEl = lb.querySelector('[data-c3d-lb-cta="true"]');
      if (img) {
        img.src = card.getAttribute('data-c3d-src') || '';
        img.alt = card.getAttribute('data-c3d-title') || '';
      }
      if (titleEl) titleEl.textContent = card.getAttribute('data-c3d-title') || '';
      if (subEl) subEl.textContent = card.getAttribute('data-c3d-sub') || '';
      var href = card.getAttribute('data-c3d-href') || '';
      var ctaTxt = card.getAttribute('data-c3d-cta') || 'Open Page';
      if (ctaEl) {
        if (href && clickAction !== 'lightbox-only') {
          ctaEl.href = href;
          ctaEl.textContent = ctaTxt + ' →';
          ctaEl.hidden = false;
        } else {
          ctaEl.hidden = true;
        }
      }
      lb.hidden = false;
      document.documentElement.style.overflow = 'hidden';
    }

    function closeLightbox() {
      if (!lb) return;
      lb.hidden = true;
      document.documentElement.style.overflow = '';
    }

    if (lb) {
      lb.querySelectorAll('[data-c3d-lb-close="true"]').forEach(function(el) {
        el.addEventListener('click', closeLightbox);
      });
      var lPrev = lb.querySelector('[data-c3d-lb-prev="true"]');
      var lNext = lb.querySelector('[data-c3d-lb-next="true"]');
      if (lPrev) lPrev.addEventListener('click', function() { openLightbox(lbIndex - 1); goTo(lbIndex); });
      if (lNext) lNext.addEventListener('click', function() { openLightbox(lbIndex + 1); goTo(lbIndex); });
      document.addEventListener('keydown', function(e) {
        if (lb.hidden) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') { openLightbox(lbIndex - 1); goTo(lbIndex); }
        if (e.key === 'ArrowRight') { openLightbox(lbIndex + 1); goTo(lbIndex); }
      });
    }

    function handleCardSelect(idx) {
      if (idx !== active) {
        goTo(idx);
        return;
      }
      var card = cards[idx];
      var href = card.getAttribute('data-c3d-href') || '';
      if (clickAction === 'direct-navigate' && href) {
        window.location.href = href;
        return;
      }
      if (lbEnabled) openLightbox(idx);
      else if (href) window.location.href = href;
    }

    // Touch & pointer drag rotation with snap
    var down = false, startX = 0, moved = false;
    viewport.addEventListener('pointerdown', function(e) {
      if (e.target && e.target.closest && e.target.closest('button')) return;
      down = true; moved = false; startX = e.clientX; dragDelta = 0;
      viewport.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', function(e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 6) moved = true;
      dragDelta = -dx / Math.max(120, cardW * 0.85);
      layout(active + dragDelta);
    });
    window.addEventListener('pointerup', function() {
      if (!down) return;
      down = false;
      viewport.classList.remove('is-dragging');
      if (moved) {
        var step = Math.abs(dragDelta) > 0.22 ? (dragDelta > 0 ? Math.ceil(dragDelta) : Math.floor(dragDelta)) : 0;
        goTo(active + step);
      }
    });

    cards.forEach(function(card, idx) {
      card.addEventListener('click', function() {
        if (moved) { moved = false; return; }
        handleCardSelect(idx);
      });
      card.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCardSelect(idx); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
      });
    });

    if (prevBtn) prevBtn.addEventListener('click', function() { goTo(active - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function() { goTo(active + 1); });
    dots.forEach(function(dot, idx) {
      dot.addEventListener('click', function() { goTo(idx); });
    });

    if (wheelOn) {
      var wLock = 0;
      viewport.addEventListener('wheel', function(e) {
        var mag = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (Math.abs(mag) < 10) return;
        e.preventDefault();
        var now = Date.now();
        if (now - wLock < 260) return;
        wLock = now;
        goTo(active + (mag > 0 ? 1 : -1));
      }, { passive: false });
    }

    if (autoMs > 0) {
      autoTimer = setInterval(function() {
        if (!down && (!lb || lb.hidden) && !document.hidden) goTo(active + 1);
      }, autoMs);
      root.addEventListener('pointerenter', function() { clearInterval(autoTimer); });
      root.addEventListener('pointerleave', function() {
        clearInterval(autoTimer);
        autoTimer = setInterval(function() {
          if (!down && (!lb || lb.hidden) && !document.hidden) goTo(active + 1);
        }, autoMs);
      });
    }

    layout(active);
  });
`;
}
