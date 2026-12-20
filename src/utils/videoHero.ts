import type {
  VideoHeroConfig,
  VideoHeroEasing,
  VideoHeroHeightPreset,
  VideoHeroOverlayStyle,
  VideoHeroTextAlign,
  VideoHeroTextAnimation,
  VideoHeroTextFont,
  VideoHeroTextOverlayConfig,
  VideoHeroTextPosition,
  VideoHeroTransitionEffect,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor, sanitizeMediaUrl, sanitizeUrl } from './security';

export const VIDEO_HERO_TRANSITION_EFFECTS: Array<{
  id: VideoHeroTransitionEffect;
  label: string;
  hint: string;
}> = [
  { id: 'none', label: 'None (Clean Cut)', hint: 'Immediate display with no entrance motion' },
  { id: 'fade', label: 'Soft Fade', hint: 'Smooth cinematic opacity fade' },
  { id: 'zoom-in', label: 'Slow Zoom-In', hint: 'Subtle Ken Burns forward drift' },
  { id: 'zoom-out', label: 'Cinematic Pull-Out', hint: 'Starts slightly scaled and settles' },
  { id: 'blur-dissolve', label: 'Blur Dissolve', hint: 'Soft out-of-focus lens reveal' },
  { id: 'curtain-reveal', label: 'Curtain Wipe', hint: 'Horizontal editorial clip reveal' },
  { id: 'iris-reveal', label: 'Iris Reveal', hint: 'Expanding circular aperture mask' },
  { id: 'slide-up', label: 'Vertical Lift', hint: 'Subtle upward cinema glide' },
  { id: 'pan-drift', label: 'Ambient Pan Drift', hint: 'Gentle horizontal camera motion' },
  { id: 'crossfade-loop', label: 'Seamless Loop Dissolve', hint: 'Soft opacity crossfade across loop seam' },
];

export const VIDEO_HERO_TEXT_ANIMATIONS: Array<{
  id: VideoHeroTextAnimation;
  label: string;
  hint: string;
}> = [
  { id: 'none', label: 'Static (No Animation)', hint: 'Always visible without motion' },
  { id: 'fade-up', label: 'Fade & Rise Up', hint: 'Crisp editorial upward reveal' },
  { id: 'fade-down', label: 'Fade & Glide Down', hint: 'Soft downward title descent' },
  { id: 'blur-reveal', label: 'Cinema Blur Focus', hint: 'Focuses in from soft optical blur' },
  { id: 'letter-expand', label: 'Tracking Expand', hint: 'Letter-spacing settles like film titles' },
  { id: 'mask-slide', label: 'Clip-Mask Reveal', hint: 'Clean masked line sweep' },
  { id: 'scale-pop', label: 'Subtle Scale Reveal', hint: 'Smooth elastic presence' },
  { id: 'typewriter-glow', label: 'Editorial Sweep', hint: 'Left-to-right text reveal sweep' },
  { id: 'word-stagger', label: 'Word-by-Word Stagger', hint: 'Each headline word rises in sequence' },
];

export const VIDEO_HERO_OVERLAY_STYLES: Array<{
  id: VideoHeroOverlayStyle;
  label: string;
}> = [
  { id: 'none', label: 'None (Pure Video)' },
  { id: 'gradient-bottom', label: 'Bottom Gradient Scrim' },
  { id: 'gradient-top', label: 'Top Gradient Scrim' },
  { id: 'vignette', label: 'Cinematic Vignette' },
  { id: 'solid-tint', label: 'Uniform Tint Wash' },
];

export const VIDEO_HERO_HEIGHT_PRESETS: Array<{
  id: VideoHeroHeightPreset;
  label: string;
}> = [
  { id: 'compact', label: 'Compact (360px)' },
  { id: 'cinematic', label: 'Cinematic (520px)' },
  { id: 'tall', label: 'Tall Editorial (680px)' },
  { id: 'viewport', label: 'Full Viewport (88vh)' },
  { id: 'custom', label: 'Custom Pixels (px)' },
];

const VALID_TRANSITIONS = new Set<VideoHeroTransitionEffect>(
  VIDEO_HERO_TRANSITION_EFFECTS.map((t) => t.id)
);
const VALID_TEXT_ANIMATIONS = new Set<VideoHeroTextAnimation>(
  VIDEO_HERO_TEXT_ANIMATIONS.map((t) => t.id)
);
const VALID_OVERLAYS = new Set<VideoHeroOverlayStyle>(
  VIDEO_HERO_OVERLAY_STYLES.map((o) => o.id)
);
const VALID_HEIGHTS = new Set<VideoHeroHeightPreset>(
  VIDEO_HERO_HEIGHT_PRESETS.map((h) => h.id)
);
const VALID_EASINGS = new Set<VideoHeroEasing>(['cinematic', 'ease-out', 'ease-in-out', 'linear']);
const VALID_ALIGNS = new Set<VideoHeroTextAlign>(['left', 'center', 'right']);
const VALID_POSITIONS = new Set<VideoHeroTextPosition>(['top', 'center', 'bottom']);
const VALID_FONTS = new Set<VideoHeroTextFont>(['display', 'sans', 'serif', 'mono']);
const VALID_WEIGHTS = new Set(['400', '600', '700', '800']);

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

function sanitizeSafeHref(url: unknown): string {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  const cleaned = sanitizeUrl(raw);
  return cleaned === '#' ? '' : cleaned;
}

export function createDefaultVideoHeroTextOverlay(): VideoHeroTextOverlayConfig {
  return {
    enabled: false,
    kicker: '',
    headline: 'Stories in Motion',
    subtitle: 'Full-bleed visual storytelling without distractions.',
    ctaLabel: '',
    ctaUrl: '',
    ctaOpenInNewTab: false,
    animation: 'fade-up',
    animationDelayMs: 250,
    animationDurationMs: 900,
    staggerMs: 90,
    loopTextAnimation: false,
    align: 'center',
    position: 'center',
    fontFamily: 'display',
    headlineSizePx: 48,
    headlineWeight: '700',
    subtitleSizePx: 18,
    titleColor: '#ffffff',
    subtitleColor: '#e2e8f0',
    accentColor: '#38bdf8',
    textShadow: true,
    paddingX: 36,
    paddingY: 40,
    maxWidthPx: 760,
  };
}

export function createDefaultVideoHeroConfig(
  videoUrl = '',
  posterUrl = ''
): VideoHeroConfig {
  return {
    videoUrl: sanitizeSafeMedia(videoUrl),
    posterUrl: sanitizeSafeMedia(posterUrl),
    loop: true,
    fadeIn: true,
    fadeInDurationMs: 900,
    fadeOut: false,
    fadeOutDurationMs: 900,
    transitionEffect: 'fade',
    transitionDurationMs: 1200,
    transitionEasing: 'cinematic',
    playbackRate: 1,
    heightPreset: 'cinematic',
    customHeightPx: 520,
    objectFit: 'cover',
    borderRadiusPx: 16,
    fullBleed: false,
    overlayStyle: 'none',
    overlayColor: '#020617',
    overlayOpacity: 0.42,
    textOverlay: createDefaultVideoHeroTextOverlay(),
  };
}

export function normalizeVideoHeroConfig(raw?: Partial<VideoHeroConfig>): VideoHeroConfig {
  const base = createDefaultVideoHeroConfig();
  const baseText = base.textOverlay;
  const rawText: Partial<VideoHeroTextOverlayConfig> = raw?.textOverlay || {};

  const transitionEffect: VideoHeroTransitionEffect =
    raw?.transitionEffect && VALID_TRANSITIONS.has(raw.transitionEffect)
      ? raw.transitionEffect
      : base.transitionEffect;

  const transitionEasing: VideoHeroEasing =
    raw?.transitionEasing && VALID_EASINGS.has(raw.transitionEasing)
      ? raw.transitionEasing
      : base.transitionEasing;

  const heightPreset: VideoHeroHeightPreset =
    raw?.heightPreset && VALID_HEIGHTS.has(raw.heightPreset)
      ? raw.heightPreset
      : base.heightPreset;

  const overlayStyle: VideoHeroOverlayStyle =
    raw?.overlayStyle && VALID_OVERLAYS.has(raw.overlayStyle)
      ? raw.overlayStyle
      : base.overlayStyle;

  const textAnimation: VideoHeroTextAnimation =
    rawText.animation && VALID_TEXT_ANIMATIONS.has(rawText.animation)
      ? rawText.animation
      : baseText.animation;

  const align: VideoHeroTextAlign =
    rawText.align && VALID_ALIGNS.has(rawText.align) ? rawText.align : baseText.align;

  const position: VideoHeroTextPosition =
    rawText.position && VALID_POSITIONS.has(rawText.position) ? rawText.position : baseText.position;

  const fontFamily: VideoHeroTextFont =
    rawText.fontFamily && VALID_FONTS.has(rawText.fontFamily)
      ? rawText.fontFamily
      : baseText.fontFamily;

  const headlineWeight =
    rawText.headlineWeight && VALID_WEIGHTS.has(String(rawText.headlineWeight))
      ? (String(rawText.headlineWeight) as VideoHeroTextOverlayConfig['headlineWeight'])
      : baseText.headlineWeight;

  return {
    videoUrl: sanitizeSafeMedia(raw?.videoUrl ?? base.videoUrl),
    posterUrl: sanitizeSafeMedia(raw?.posterUrl ?? base.posterUrl),
    loop: raw?.loop !== undefined ? Boolean(raw.loop) : base.loop,
    fadeIn: raw?.fadeIn !== undefined ? Boolean(raw.fadeIn) : base.fadeIn,
    fadeInDurationMs: Math.round(clampNum(raw?.fadeInDurationMs, 200, 4000, base.fadeInDurationMs)),
    fadeOut: raw?.fadeOut !== undefined ? Boolean(raw.fadeOut) : base.fadeOut,
    fadeOutDurationMs: Math.round(
      clampNum(raw?.fadeOutDurationMs, 200, 4000, base.fadeOutDurationMs)
    ),
    transitionEffect,
    transitionDurationMs: Math.round(
      clampNum(raw?.transitionDurationMs, 300, 5000, base.transitionDurationMs)
    ),
    transitionEasing,
    playbackRate: Math.round(clampNum(raw?.playbackRate, 0.5, 2.0, base.playbackRate) * 100) / 100,
    heightPreset,
    customHeightPx: Math.round(clampNum(raw?.customHeightPx, 120, 2400, base.customHeightPx)),
    objectFit: raw?.objectFit === 'contain' ? 'contain' : 'cover',
    borderRadiusPx: Math.round(clampNum(raw?.borderRadiusPx, 0, 36, base.borderRadiusPx)),
    fullBleed: Boolean(raw?.fullBleed),
    overlayStyle,
    overlayColor: sanitizeCssColor(raw?.overlayColor, base.overlayColor),
    overlayOpacity: Math.round(clampNum(raw?.overlayOpacity, 0, 0.85, base.overlayOpacity) * 100) / 100,
    textOverlay: {
      enabled: Boolean(rawText.enabled),
      kicker: String(rawText.kicker ?? baseText.kicker).slice(0, 120),
      headline: String(rawText.headline ?? baseText.headline).slice(0, 220),
      subtitle: String(rawText.subtitle ?? baseText.subtitle).slice(0, 420),
      ctaLabel: String(rawText.ctaLabel ?? baseText.ctaLabel).slice(0, 80),
      ctaUrl: sanitizeSafeHref(rawText.ctaUrl ?? baseText.ctaUrl),
      ctaOpenInNewTab: Boolean(rawText.ctaOpenInNewTab),
      animation: textAnimation,
      animationDelayMs: Math.round(
        clampNum(rawText.animationDelayMs, 0, 3000, baseText.animationDelayMs)
      ),
      animationDurationMs: Math.round(
        clampNum(rawText.animationDurationMs, 250, 3000, baseText.animationDurationMs)
      ),
      staggerMs: Math.round(clampNum(rawText.staggerMs, 30, 260, baseText.staggerMs)),
      loopTextAnimation: Boolean(rawText.loopTextAnimation),
      align,
      position,
      fontFamily,
      headlineSizePx: Math.round(clampNum(rawText.headlineSizePx, 24, 96, baseText.headlineSizePx)),
      headlineWeight,
      subtitleSizePx: Math.round(clampNum(rawText.subtitleSizePx, 13, 30, baseText.subtitleSizePx)),
      titleColor: sanitizeCssColor(rawText.titleColor, baseText.titleColor),
      subtitleColor: sanitizeCssColor(rawText.subtitleColor, baseText.subtitleColor),
      accentColor: sanitizeCssColor(rawText.accentColor, baseText.accentColor),
      textShadow: rawText.textShadow !== undefined ? Boolean(rawText.textShadow) : baseText.textShadow,
      paddingX: Math.round(clampNum(rawText.paddingX, 12, 96, baseText.paddingX)),
      paddingY: Math.round(clampNum(rawText.paddingY, 12, 96, baseText.paddingY)),
      maxWidthPx: Math.round(clampNum(rawText.maxWidthPx, 360, 1200, baseText.maxWidthPx)),
    },
  };
}

export function resolveVideoHeroHeightCss(cfg: VideoHeroConfig): string {
  switch (cfg.heightPreset) {
    case 'compact':
      return '360px';
    case 'tall':
      return '680px';
    case 'viewport':
      return '88vh';
    case 'custom':
      return `${cfg.customHeightPx}px`;
    case 'cinematic':
    default:
      return '520px';
  }
}

export function resolveVideoHeroEasingCss(easing: VideoHeroEasing): string {
  switch (easing) {
    case 'ease-out':
      return 'ease-out';
    case 'ease-in-out':
      return 'ease-in-out';
    case 'linear':
      return 'linear';
    case 'cinematic':
    default:
      return 'cubic-bezier(0.16, 1, 0.3, 1)';
  }
}

export function resolveVideoHeroFontStack(fontFamily: VideoHeroTextFont): string {
  switch (fontFamily) {
    case 'serif':
      return 'var(--font-serif, "Playfair Display", Georgia, serif)';
    case 'mono':
      return 'var(--font-mono, "JetBrains Mono", ui-monospace, monospace)';
    case 'sans':
      return 'var(--font-body, "Plus Jakarta Sans", system-ui, sans-serif)';
    case 'display':
    default:
      return 'var(--font-display, "Plus Jakarta Sans", system-ui, sans-serif)';
  }
}

function hexToRgba(color: string, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  const m = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return color;
  let hex = m[1];
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}

export function resolveVideoHeroOverlayBackground(cfg: VideoHeroConfig): string {
  if (cfg.overlayStyle === 'none' || cfg.overlayOpacity <= 0) return 'none';
  const strong = hexToRgba(cfg.overlayColor, cfg.overlayOpacity);
  const mid = hexToRgba(cfg.overlayColor, cfg.overlayOpacity * 0.45);
  const soft = hexToRgba(cfg.overlayColor, 0);
  switch (cfg.overlayStyle) {
    case 'gradient-bottom':
      return `linear-gradient(to top, ${strong} 0%, ${mid} 48%, ${soft} 100%)`;
    case 'gradient-top':
      return `linear-gradient(to bottom, ${strong} 0%, ${mid} 48%, ${soft} 100%)`;
    case 'vignette':
      return `radial-gradient(ellipse at center, ${hexToRgba(cfg.overlayColor, cfg.overlayOpacity * 0.2)} 0%, ${strong} 100%)`;
    case 'solid-tint':
      return strong;
    default:
      return 'none';
  }
}

export function renderVideoHeroStaticHtml(raw?: Partial<VideoHeroConfig>): string {
  const cfg = normalizeVideoHeroConfig(raw);
  const heightCss = resolveVideoHeroHeightCss(cfg);
  const easingCss = resolveVideoHeroEasingCss(cfg.transitionEasing);
  const scrimBg = resolveVideoHeroOverlayBackground(cfg);
  const txt = cfg.textOverlay;

  const justifyContent =
    txt.position === 'top' ? 'flex-start' : txt.position === 'bottom' ? 'flex-end' : 'center';
  const alignItems =
    txt.align === 'left' ? 'flex-start' : txt.align === 'right' ? 'flex-end' : 'center';

  const sectionStyles = [
    `--vsl-vh-h:${heightCss}`,
    `--vsl-vh-radius:${cfg.fullBleed ? 0 : cfg.borderRadiusPx}px`,
    `--vsl-vh-fit:${cfg.objectFit}`,
    `--vsl-vh-tr-ms:${cfg.transitionDurationMs}ms`,
    `--vsl-vh-fade-in-ms:${cfg.fadeInDurationMs}ms`,
    `--vsl-vh-fade-out-ms:${cfg.fadeOutDurationMs}ms`,
    `--vsl-vh-ease:${easingCss}`,
    `--vsl-vh-txt-delay:${txt.animationDelayMs}ms`,
    `--vsl-vh-txt-dur:${txt.animationDurationMs}ms`,
    `--vsl-vh-txt-stagger:${txt.staggerMs}ms`,
    `--vsl-vh-txt-font:${resolveVideoHeroFontStack(txt.fontFamily)}`,
    `--vsl-vh-title-size:${txt.headlineSizePx}px`,
    `--vsl-vh-title-weight:${txt.headlineWeight}`,
    `--vsl-vh-sub-size:${txt.subtitleSizePx}px`,
    `--vsl-vh-title-color:${txt.titleColor}`,
    `--vsl-vh-sub-color:${txt.subtitleColor}`,
    `--vsl-vh-accent:${txt.accentColor}`,
    `--vsl-vh-pad-x:${txt.paddingX}px`,
    `--vsl-vh-pad-y:${txt.paddingY}px`,
    `--vsl-vh-max-w:${txt.maxWidthPx}px`,
  ].join(';');

  const classes = [
    'vsl-vh',
    `vsl-vh-tr-${cfg.transitionEffect}`,
    cfg.fadeIn ? 'vsl-vh-has-fade-in' : '',
    cfg.fadeOut ? 'vsl-vh-has-fade-out' : '',
    cfg.fullBleed ? 'vsl-vh-full-bleed' : '',
    txt.enabled ? `vsl-vh-txt-${txt.animation}` : '',
    txt.enabled && txt.textShadow ? 'vsl-vh-txt-shadow' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const videoMarkup = cfg.videoUrl
    ? `<video class="vsl-vh-video" src="${escapeHtml(cfg.videoUrl)}"${
        cfg.posterUrl ? ` poster="${escapeHtml(cfg.posterUrl)}"` : ''
      } autoplay muted playsinline${
        cfg.loop ? ' loop' : ''
      } disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" preload="auto" aria-hidden="true" tabindex="-1"></video>`
    : `<div class="vsl-vh-empty" aria-hidden="true"></div>`;

  const scrimMarkup =
    scrimBg !== 'none'
      ? `<div class="vsl-vh-scrim" style="background:${escapeHtml(scrimBg)}" aria-hidden="true"></div>`
      : '';

  let overlayMarkup = '';
  if (txt.enabled) {
    const headlineRaw = txt.headline.trim();
    const headlineInner =
      txt.animation === 'word-stagger' && headlineRaw
        ? headlineRaw
            .split(/\s+/)
            .map(
              (word, idx) =>
                `<span class="vsl-vh-word" style="--vsl-vh-wi:${idx}">${escapeHtml(word)}</span>`
            )
            .join('')
        : escapeHtml(headlineRaw);

    const kickerHtml = txt.kicker.trim()
      ? `<p class="vsl-vh-kicker vsl-vh-anim-item" style="--vsl-vh-step:0">${escapeHtml(txt.kicker.trim())}</p>`
      : '';
    const titleHtml = headlineRaw
      ? `<h2 class="vsl-vh-headline vsl-vh-anim-item" style="--vsl-vh-step:1">${headlineInner}</h2>`
      : '';
    const subtitleHtml = txt.subtitle.trim()
      ? `<p class="vsl-vh-subtitle vsl-vh-anim-item" style="--vsl-vh-step:2">${escapeHtml(txt.subtitle.trim())}</p>`
      : '';
    const ctaHtml =
      txt.ctaLabel.trim() && txt.ctaUrl
        ? `<div class="vsl-vh-cta-wrap vsl-vh-anim-item" style="--vsl-vh-step:3"><a class="vsl-vh-cta" href="${escapeHtml(txt.ctaUrl)}"${
            txt.ctaOpenInNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''
          }>${escapeHtml(txt.ctaLabel.trim())}</a></div>`
        : '';

    overlayMarkup = `<div class="vsl-vh-overlay" style="justify-content:${justifyContent};align-items:${alignItems};text-align:${txt.align}"><div class="vsl-vh-overlay-inner">${kickerHtml}${titleHtml}${subtitleHtml}${ctaHtml}</div></div>`;
  }

  return `<section class="${classes}" data-vsl-video-hero="true" data-vh-loop="${
    cfg.loop ? 'true' : 'false'
  }" data-vh-fade-in="${cfg.fadeIn ? 'true' : 'false'}" data-vh-fade-in-ms="${
    cfg.fadeInDurationMs
  }" data-vh-fade-out="${cfg.fadeOut ? 'true' : 'false'}" data-vh-fade-out-ms="${
    cfg.fadeOutDurationMs
  }" data-vh-transition="${escapeHtml(cfg.transitionEffect)}" data-vh-rate="${
    cfg.playbackRate
  }" data-vh-text-loop="${
    txt.enabled && txt.loopTextAnimation ? 'true' : 'false'
  }" style="${escapeHtml(sectionStyles)}"><div class="vsl-vh-stage">${videoMarkup}</div>${scrimMarkup}${overlayMarkup}</section>`;
}

export function buildVideoHeroStaticCss(): string {
  return `
/* === Verselio Video Hero Block === */
.vsl-vh {
  position: relative;
  width: 100%;
  min-height: var(--vsl-vh-h, 520px);
  border-radius: var(--vsl-vh-radius, 16px);
  overflow: hidden;
  background: #020617;
  margin: 1.5rem 0;
  isolation: isolate;
}
.vsl-vh.vsl-vh-full-bleed {
  width: 100vw;
  max-width: 100vw;
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
  border-radius: 0;
}
.vsl-vh-stage {
  position: absolute;
  inset: 0;
  overflow: hidden;
  z-index: 1;
}
.vsl-vh-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: var(--vsl-vh-fit, cover);
  pointer-events: none;
  user-select: none;
  opacity: 1;
  transition: opacity var(--vsl-vh-fade-in-ms, 900ms) var(--vsl-vh-ease, cubic-bezier(0.16,1,0.3,1)),
    transform var(--vsl-vh-tr-ms, 1200ms) var(--vsl-vh-ease, cubic-bezier(0.16,1,0.3,1)),
    filter var(--vsl-vh-tr-ms, 1200ms) var(--vsl-vh-ease, cubic-bezier(0.16,1,0.3,1));
  will-change: transform, opacity, filter;
}
.vsl-vh-video::-webkit-media-controls,
.vsl-vh-video::-webkit-media-controls-enclosure,
.vsl-vh-video::-webkit-media-controls-panel,
.vsl-vh-video::-webkit-media-controls-play-button,
.vsl-vh-video::-webkit-media-controls-start-playback-button {
  display: none !important;
  -webkit-appearance: none !important;
  opacity: 0 !important;
  pointer-events: none !important;
}
.vsl-vh-empty {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 30% 25%, #1e293b 0%, #020617 75%);
}
.vsl-vh-scrim {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}

/* Fade-In & Fade-Out States */
.vsl-vh.vsl-vh-has-fade-in:not(.is-vh-active) .vsl-vh-video {
  opacity: 0;
}
.vsl-vh.is-vh-fading-out .vsl-vh-video {
  opacity: 0 !important;
  transition-duration: var(--vsl-vh-fade-out-ms, 900ms);
}

/* Video Transition Effects */
.vsl-vh-tr-fade:not(.is-vh-active) .vsl-vh-stage {
  opacity: 0;
}
.vsl-vh-tr-fade .vsl-vh-stage {
  transition: opacity var(--vsl-vh-tr-ms, 1200ms) var(--vsl-vh-ease, cubic-bezier(0.16,1,0.3,1));
}
.vsl-vh-tr-zoom-in.is-vh-active .vsl-vh-video {
  animation: vsl-vh-ken-in 18s ease-in-out infinite alternate;
}
.vsl-vh-tr-zoom-out:not(.is-vh-active) .vsl-vh-video {
  transform: scale(1.16);
  opacity: 0;
}
.vsl-vh-tr-zoom-out.is-vh-active .vsl-vh-video {
  transform: scale(1);
  opacity: 1;
}
.vsl-vh-tr-blur-dissolve:not(.is-vh-active) .vsl-vh-video {
  filter: blur(18px);
  transform: scale(1.06);
  opacity: 0;
}
.vsl-vh-tr-blur-dissolve.is-vh-active .vsl-vh-video {
  filter: blur(0);
  transform: scale(1);
  opacity: 1;
}
.vsl-vh-tr-curtain-reveal:not(.is-vh-active) .vsl-vh-stage {
  clip-path: inset(0 50% 0 50%);
}
.vsl-vh-tr-curtain-reveal .vsl-vh-stage {
  clip-path: inset(0 0 0 0);
  transition: clip-path var(--vsl-vh-tr-ms, 1200ms) var(--vsl-vh-ease, cubic-bezier(0.16,1,0.3,1));
}
.vsl-vh-tr-iris-reveal:not(.is-vh-active) .vsl-vh-stage {
  clip-path: circle(0% at 50% 50%);
}
.vsl-vh-tr-iris-reveal .vsl-vh-stage {
  clip-path: circle(120% at 50% 50%);
  transition: clip-path var(--vsl-vh-tr-ms, 1200ms) var(--vsl-vh-ease, cubic-bezier(0.16,1,0.3,1));
}
.vsl-vh-tr-slide-up:not(.is-vh-active) .vsl-vh-stage {
  opacity: 0;
  transform: translate3d(0, 32px, 0);
}
.vsl-vh-tr-slide-up .vsl-vh-stage {
  transition: opacity var(--vsl-vh-tr-ms, 1200ms) var(--vsl-vh-ease, cubic-bezier(0.16,1,0.3,1)),
    transform var(--vsl-vh-tr-ms, 1200ms) var(--vsl-vh-ease, cubic-bezier(0.16,1,0.3,1));
}
.vsl-vh-tr-pan-drift.is-vh-active .vsl-vh-video {
  animation: vsl-vh-pan 20s ease-in-out infinite alternate;
}
.vsl-vh-tr-crossfade-loop.is-vh-seam-dip .vsl-vh-video {
  opacity: 0.08 !important;
  transition-duration: 450ms;
}

@keyframes vsl-vh-ken-in {
  from { transform: scale(1); }
  to { transform: scale(1.1); }
}
@keyframes vsl-vh-pan {
  0% { transform: scale(1.08) translate3d(-2.5%, 0, 0); }
  100% { transform: scale(1.08) translate3d(2.5%, 0, 0); }
}

/* Optional Text Animation Overlay */
.vsl-vh-overlay {
  position: relative;
  z-index: 3;
  min-height: var(--vsl-vh-h, 520px);
  display: flex;
  flex-direction: column;
  padding: var(--vsl-vh-pad-y, 40px) var(--vsl-vh-pad-x, 36px);
  box-sizing: border-box;
  font-family: var(--vsl-vh-txt-font, system-ui, sans-serif);
}
.vsl-vh-overlay-inner {
  width: 100%;
  max-width: var(--vsl-vh-max-w, 760px);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.vsl-vh-kicker {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--vsl-vh-accent, #38bdf8);
}
.vsl-vh-headline {
  margin: 0;
  font-size: clamp(1.75rem, 4.4vw, var(--vsl-vh-title-size, 48px));
  font-weight: var(--vsl-vh-title-weight, 700);
  line-height: 1.12;
  letter-spacing: -0.02em;
  color: var(--vsl-vh-title-color, #ffffff);
  text-wrap: balance;
}
.vsl-vh-subtitle {
  margin: 0;
  font-size: clamp(0.95rem, 1.8vw, var(--vsl-vh-sub-size, 18px));
  line-height: 1.55;
  color: var(--vsl-vh-sub-color, #e2e8f0);
}
.vsl-vh-txt-shadow .vsl-vh-headline,
.vsl-vh-txt-shadow .vsl-vh-subtitle,
.vsl-vh-txt-shadow .vsl-vh-kicker {
  text-shadow: 0 4px 24px rgba(0, 0, 0, 0.55);
}
.vsl-vh-cta-wrap {
  margin-top: 0.5rem;
}
.vsl-vh-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.7rem 1.45rem;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 600;
  text-decoration: none;
  background: var(--vsl-vh-accent, #38bdf8);
  color: #020617;
  transition: transform 180ms cubic-bezier(0.16,1,0.3,1), opacity 180ms ease;
}
.vsl-vh-cta:hover {
  transform: translateY(-2px);
  opacity: 0.94;
}

/* Text Animation Presets */
.vsl-vh.is-vh-active:not(.vsl-vh-txt-none) .vsl-vh-anim-item {
  animation-duration: var(--vsl-vh-txt-dur, 900ms);
  animation-timing-function: var(--vsl-vh-ease, cubic-bezier(0.16,1,0.3,1));
  animation-fill-mode: both;
  animation-delay: calc(var(--vsl-vh-txt-delay, 250ms) + var(--vsl-vh-step, 0) * var(--vsl-vh-txt-stagger, 90ms));
}
.vsl-vh:not(.is-vh-active):not(.vsl-vh-txt-none) .vsl-vh-anim-item {
  opacity: 0;
}

.vsl-vh-txt-fade-up.is-vh-active .vsl-vh-anim-item { animation-name: vsl-vh-txt-up; }
.vsl-vh-txt-fade-down.is-vh-active .vsl-vh-anim-item { animation-name: vsl-vh-txt-down; }
.vsl-vh-txt-blur-reveal.is-vh-active .vsl-vh-anim-item { animation-name: vsl-vh-txt-blur; }
.vsl-vh-txt-letter-expand.is-vh-active .vsl-vh-anim-item { animation-name: vsl-vh-txt-track; }
.vsl-vh-txt-mask-slide.is-vh-active .vsl-vh-anim-item { animation-name: vsl-vh-txt-mask; }
.vsl-vh-txt-scale-pop.is-vh-active .vsl-vh-anim-item { animation-name: vsl-vh-txt-scale; }
.vsl-vh-txt-typewriter-glow.is-vh-active .vsl-vh-anim-item { animation-name: vsl-vh-txt-sweep; }

.vsl-vh-txt-word-stagger .vsl-vh-headline.vsl-vh-anim-item {
  opacity: 1 !important;
  animation: none !important;
}
.vsl-vh-txt-word-stagger .vsl-vh-word {
  display: inline-block;
  opacity: 0;
  margin-right: 0.28em;
}
.vsl-vh-txt-word-stagger .vsl-vh-word:last-child {
  margin-right: 0;
}
.vsl-vh-txt-word-stagger.is-vh-active .vsl-vh-word {
  animation: vsl-vh-txt-up var(--vsl-vh-txt-dur, 900ms) var(--vsl-vh-ease, cubic-bezier(0.16,1,0.3,1)) both;
  animation-delay: calc(var(--vsl-vh-txt-delay, 250ms) + var(--vsl-vh-wi, 0) * var(--vsl-vh-txt-stagger, 90ms));
}
.vsl-vh-txt-word-stagger.is-vh-active .vsl-vh-kicker,
.vsl-vh-txt-word-stagger.is-vh-active .vsl-vh-subtitle,
.vsl-vh-txt-word-stagger.is-vh-active .vsl-vh-cta-wrap {
  animation-name: vsl-vh-txt-up;
}

@keyframes vsl-vh-txt-up {
  from { opacity: 0; transform: translate3d(0, 26px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes vsl-vh-txt-down {
  from { opacity: 0; transform: translate3d(0, -24px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes vsl-vh-txt-blur {
  from { opacity: 0; filter: blur(14px); transform: scale(1.04); }
  to { opacity: 1; filter: blur(0); transform: scale(1); }
}
@keyframes vsl-vh-txt-track {
  from { opacity: 0; letter-spacing: 0.22em; transform: translate3d(0, 10px, 0); }
  to { opacity: 1; letter-spacing: -0.02em; transform: translate3d(0, 0, 0); }
}
@keyframes vsl-vh-txt-mask {
  from { opacity: 0; clip-path: inset(0 0 100% 0); transform: translate3d(0, 18px, 0); }
  to { opacity: 1; clip-path: inset(0 0 0 0); transform: translate3d(0, 0, 0); }
}
@keyframes vsl-vh-txt-scale {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}
@keyframes vsl-vh-txt-sweep {
  from { opacity: 0; clip-path: inset(0 100% 0 0); }
  to { opacity: 1; clip-path: inset(0 0 0 0); }
}

@media (max-width: 640px) {
  .vsl-vh-overlay {
    padding: 24px 20px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .vsl-vh,
  .vsl-vh-stage,
  .vsl-vh-video,
  .vsl-vh-anim-item,
  .vsl-vh-word {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    transform: none !important;
    filter: none !important;
    clip-path: none !important;
  }
}
`;
}

export function buildVideoHeroStaticJs(): string {
  return `
  // === Video Hero Block Runtime (Controls-Free Playback, Transitions, Fade-In/Out & Text Loop) ===
  (function initVideoHeroBlocks() {
    var heroes = document.querySelectorAll('[data-vsl-video-hero="true"]');
    if (!heroes.length) return;
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function activateHero(section) {
      if (section.classList.contains('is-vh-active')) return;
      section.classList.add('is-vh-active');
      var video = section.querySelector('video.vsl-vh-video');
      if (!video) return;
      video.controls = false;
      video.removeAttribute('controls');
      video.muted = true;
      video.playsInline = true;
      var rate = parseFloat(section.getAttribute('data-vh-rate') || '1');
      if (Number.isFinite(rate) && rate >= 0.5 && rate <= 2) {
        try { video.playbackRate = rate; } catch (_) {}
      }
      var playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {});
      }
    }

    function bindVideoTransitions(section) {
      var video = section.querySelector('video.vsl-vh-video');
      if (!video) return;
      var hasFadeOut = section.getAttribute('data-vh-fade-out') === 'true';
      var fadeOutMs = parseInt(section.getAttribute('data-vh-fade-out-ms') || '900', 10) || 900;
      var isLoop = section.getAttribute('data-vh-loop') === 'true';
      var transition = section.getAttribute('data-vh-transition') || 'none';
      var loopText = section.getAttribute('data-vh-text-loop') === 'true';
      var prevTime = 0;

      video.addEventListener('timeupdate', function () {
        if (prefersReduced) return;
        var dur = video.duration;
        var cur = video.currentTime;
        if (!Number.isFinite(dur) || dur <= 0) return;

        // Detect loop restart
        if (isLoop && prevTime > dur * 0.6 && cur < Math.min(0.6, dur * 0.25)) {
          section.classList.remove('is-vh-fading-out');
          section.classList.remove('is-vh-seam-dip');
          if (loopText) {
            section.classList.remove('is-vh-active');
            void section.offsetWidth;
            section.classList.add('is-vh-active');
          }
        }
        prevTime = cur;

        var remainingMs = (dur - cur) * 1000;
        if (hasFadeOut) {
          if (remainingMs <= fadeOutMs) {
            section.classList.add('is-vh-fading-out');
          } else {
            section.classList.remove('is-vh-fading-out');
          }
        }
        if (transition === 'crossfade-loop' && isLoop) {
          if (remainingMs <= 480) {
            section.classList.add('is-vh-seam-dip');
          } else {
            section.classList.remove('is-vh-seam-dip');
          }
        }
      });

      if (!isLoop && hasFadeOut) {
        video.addEventListener('ended', function () {
          section.classList.add('is-vh-fading-out');
        });
      }
    }

    heroes.forEach(function (section) {
      bindVideoTransitions(section);
      if (prefersReduced || !('IntersectionObserver' in window)) {
        activateHero(section);
        return;
      }
      var rect = section.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.98 && rect.bottom > 0) {
        requestAnimationFrame(function () { activateHero(section); });
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            activateHero(section);
            io.unobserve(section);
          }
        });
      }, { rootMargin: '140px 0px', threshold: 0.01 });
      io.observe(section);
    });
  })();
`;
}
