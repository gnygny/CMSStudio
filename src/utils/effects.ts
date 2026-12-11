import type {
  ImageEffectPreset,
  ImageEffectsConfig,
  ImageFrameStyle,
  ImageHoverEffect,
  ScrollEffectsConfig,
  ThemeConfig,
  ThemeStylePresetId,
} from '../types/cms';

export const DEFAULT_IMAGE_EFFECTS: ImageEffectsConfig = {
  preset: 'none',
  brightness: 100,
  contrast: 100,
  saturate: 100,
  blur: 0,
  sepia: 0,
  grayscale: 0,
  hueRotate: 0,
  vignette: 0,
  hoverEffect: 'none',
  frame: 'none',
};

export const IMAGE_EFFECT_PRESETS: Record<
  ImageEffectPreset,
  { label: string; values: Partial<ImageEffectsConfig> }
> = {
  none: {
    label: 'Original',
    values: { brightness: 100, contrast: 100, saturate: 100, blur: 0, sepia: 0, grayscale: 0, hueRotate: 0, vignette: 0 },
  },
  noir: {
    label: 'Noir B&W',
    values: { brightness: 96, contrast: 132, saturate: 0, blur: 0, sepia: 0, grayscale: 100, hueRotate: 0, vignette: 35 },
  },
  'warm-film': {
    label: 'Warm Film',
    values: { brightness: 104, contrast: 108, saturate: 112, blur: 0, sepia: 24, grayscale: 0, hueRotate: -6, vignette: 20 },
  },
  'cool-editorial': {
    label: 'Cool Editorial',
    values: { brightness: 102, contrast: 112, saturate: 88, blur: 0, sepia: 0, grayscale: 10, hueRotate: 14, vignette: 12 },
  },
  vivid: {
    label: 'Vivid Studio',
    values: { brightness: 105, contrast: 116, saturate: 145, blur: 0, sepia: 0, grayscale: 0, hueRotate: 0, vignette: 0 },
  },
  matte: {
    label: 'Matte Paper',
    values: { brightness: 108, contrast: 86, saturate: 84, blur: 0, sepia: 12, grayscale: 8, hueRotate: 0, vignette: 18 },
  },
  grayscale: {
    label: 'Silver Grayscale',
    values: { brightness: 102, contrast: 108, saturate: 0, blur: 0, sepia: 0, grayscale: 100, hueRotate: 0, vignette: 0 },
  },
  sepia: {
    label: 'Archival Sepia',
    values: { brightness: 100, contrast: 106, saturate: 95, blur: 0, sepia: 78, grayscale: 0, hueRotate: 0, vignette: 24 },
  },
  duotone: {
    label: 'Cobalt Duotone',
    values: { brightness: 98, contrast: 124, saturate: 155, blur: 0, sepia: 35, grayscale: 0, hueRotate: 190, vignette: 22 },
  },
};

export function normalizeImageEffects(effects?: Partial<ImageEffectsConfig>): ImageEffectsConfig {
  return {
    ...DEFAULT_IMAGE_EFFECTS,
    ...(effects || {}),
  };
}

export function hasActiveImageEffects(effects?: Partial<ImageEffectsConfig>): boolean {
  if (!effects) return false;
  const e = normalizeImageEffects(effects);
  return (
    e.preset !== 'none' ||
    e.brightness !== 100 ||
    e.contrast !== 100 ||
    e.saturate !== 100 ||
    e.blur !== 0 ||
    e.sepia !== 0 ||
    e.grayscale !== 0 ||
    e.hueRotate !== 0 ||
    e.vignette !== 0 ||
    e.hoverEffect !== 'none' ||
    e.frame !== 'none'
  );
}

export function buildImageFilterCss(effects?: Partial<ImageEffectsConfig>): string {
  const e = normalizeImageEffects(effects);
  const parts: string[] = [];
  if (e.brightness !== 100) parts.push(`brightness(${e.brightness}%)`);
  if (e.contrast !== 100) parts.push(`contrast(${e.contrast}%)`);
  if (e.saturate !== 100) parts.push(`saturate(${e.saturate}%)`);
  if (e.blur > 0) parts.push(`blur(${e.blur}px)`);
  if (e.sepia > 0) parts.push(`sepia(${e.sepia}%)`);
  if (e.grayscale > 0) parts.push(`grayscale(${e.grayscale}%)`);
  if (e.hueRotate !== 0) parts.push(`hue-rotate(${e.hueRotate}deg)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function getImageHoverClass(hover?: ImageHoverEffect): string {
  switch (hover) {
    case 'zoom':
      return 'vsl-fx-hover-zoom';
    case 'lift':
      return 'vsl-fx-hover-lift';
    case 'color-reveal':
      return 'vsl-fx-hover-color';
    case 'ken-burns':
      return 'vsl-fx-hover-kenburns';
    case 'tilt':
      return 'vsl-fx-hover-tilt';
    default:
      return '';
  }
}

export function getImageFrameClass(frame?: ImageFrameStyle): string {
  switch (frame) {
    case 'rounded':
      return 'vsl-fx-frame-rounded';
    case 'editorial-border':
      return 'vsl-fx-frame-editorial';
    case 'polaroid':
      return 'vsl-fx-frame-polaroid';
    case 'circle':
      return 'vsl-fx-frame-circle';
    default:
      return '';
  }
}

export const DEFAULT_SCROLL_EFFECTS: ScrollEffectsConfig = {
  enabled: true,
  defaultReveal: 'fade-up',
  durationMs: 620,
  staggerMs: 80,
  distancePx: 28,
  easing: 'cubic-smooth',
  once: true,
  progressBar: true,
  progressBarHeightPx: 3,
  parallaxEnabled: true,
  parallaxIntensity: 18,
  respectReducedMotion: true,
};

export function normalizeScrollEffects(cfg?: Partial<ScrollEffectsConfig>): ScrollEffectsConfig {
  return {
    ...DEFAULT_SCROLL_EFFECTS,
    ...(cfg || {}),
  };
}

export function getScrollEasingCss(easing: ScrollEffectsConfig['easing']): string {
  switch (easing) {
    case 'spring':
      return 'cubic-bezier(0.34, 1.56, 0.64, 1)';
    case 'ease-out':
      return 'ease-out';
    case 'cubic-smooth':
    default:
      return 'cubic-bezier(0.16, 1, 0.3, 1)';
  }
}

export function buildScrollEffectsCss(cfg?: Partial<ScrollEffectsConfig>): string {
  const s = normalizeScrollEffects(cfg);
  const easingCss = getScrollEasingCss(s.easing);
  const d = Math.max(0, Math.min(80, s.distancePx));
  const dur = Math.max(150, Math.min(2000, s.durationMs));

  return `
.vsl-scroll-progress{position:fixed;top:0;left:0;height:${s.progressBarHeightPx}px;width:0%;background:var(--accent);z-index:60;pointer-events:none;transition:width 80ms linear}
[data-vsl-scroll]{will-change:transform,opacity,filter;transition:transform ${dur}ms ${easingCss},opacity ${dur}ms ${easingCss},filter ${dur}ms ${easingCss}}
html.vsl-scroll-ready [data-vsl-scroll]:not(.vsl-in-view){opacity:0}
html.vsl-scroll-ready [data-vsl-scroll="fade-up"]:not(.vsl-in-view){transform:translate3d(0,${d}px,0)}
html.vsl-scroll-ready [data-vsl-scroll="fade-down"]:not(.vsl-in-view){transform:translate3d(0,-${d}px,0)}
html.vsl-scroll-ready [data-vsl-scroll="slide-left"]:not(.vsl-in-view){transform:translate3d(${d}px,0,0)}
html.vsl-scroll-ready [data-vsl-scroll="slide-right"]:not(.vsl-in-view){transform:translate3d(-${d}px,0,0)}
html.vsl-scroll-ready [data-vsl-scroll="zoom-in"]:not(.vsl-in-view){transform:scale(0.93)}
html.vsl-scroll-ready [data-vsl-scroll="blur-reveal"]:not(.vsl-in-view){transform:translate3d(0,${Math.round(d * 0.5)}px,0);filter:blur(8px)}
html.vsl-scroll-ready [data-vsl-scroll].vsl-in-view{opacity:1;transform:none;filter:none}
.vsl-fx-wrap{position:relative;overflow:hidden;display:block}
.vsl-fx-wrap img{transition:transform 360ms cubic-bezier(0.16,1,0.3,1),filter 360ms ease}
.vsl-fx-hover-zoom:hover img{transform:scale(1.06)}
.vsl-fx-hover-lift{transition:transform 280ms cubic-bezier(0.16,1,0.3,1),box-shadow 280ms ease}
.vsl-fx-hover-lift:hover{transform:translateY(-4px);box-shadow:0 14px 28px -12px rgba(15,23,42,.28)}
.vsl-fx-hover-color img{filter:grayscale(100%)}
.vsl-fx-hover-color:hover img{filter:none}
.vsl-fx-hover-kenburns img{animation:vslKenBurns 14s ease-in-out infinite alternate}
.vsl-fx-hover-tilt:hover img{transform:scale(1.04) rotate(1.2deg)}
@keyframes vslKenBurns{0%{transform:scale(1)}100%{transform:scale(1.1) translate3d(-1.5%,-1.5%,0)}}
.vsl-fx-frame-rounded{border-radius:18px}
.vsl-fx-frame-editorial{padding:8px;background:var(--surface);border:1px solid rgba(15,23,42,.15)}
.vsl-fx-frame-polaroid{padding:10px 10px 30px;background:#fff;box-shadow:0 10px 26px -12px rgba(15,23,42,.25);color:#0f172a}
.vsl-fx-frame-circle{border-radius:9999px;aspect-ratio:1/1}
@media(prefers-reduced-motion:reduce){html.vsl-scroll-ready [data-vsl-scroll]:not(.vsl-in-view){opacity:1!important;transform:none!important;filter:none!important}.vsl-fx-hover-kenburns img{animation:none!important}}`.trim();
}

export interface ThemeStylePreset {
  id: ThemeStylePresetId;
  name: string;
  tagline: string;
  tokens: Partial<ThemeConfig>;
}

export const THEME_STYLE_PRESETS: ThemeStylePreset[] = [
  {
    id: 'swiss-editorial',
    name: 'Swiss Editorial',
    tagline: 'Crisp hairline grid, cool white canvas, cobalt accent',
    tokens: {
      stylePreset: 'swiss-editorial',
      canvasColor: '#ffffff',
      surfaceColor: '#f8fafc',
      inkColor: '#0f172a',
      accentColor: '#2563eb',
      containerMaxWidth: '1140px',
      borderRadius: '6px',
      shadowStyle: 'subtle',
      borderStyle: 'hairline',
      cardStyle: 'clean',
      buttonStyle: 'solid',
      headerStyle: 'classic',
      headingStyle: 'sans',
      density: 'comfortable',
    },
  },
  {
    id: 'nordic-dark',
    name: 'Nordic Obsidian',
    tagline: 'Deep charcoal studio canvas with ice-blue precision',
    tokens: {
      stylePreset: 'nordic-dark',
      canvasColor: '#0b1120',
      surfaceColor: '#131c31',
      inkColor: '#f1f5f9',
      accentColor: '#38bdf8',
      containerMaxWidth: '1280px',
      borderRadius: '12px',
      shadowStyle: 'elevated',
      borderStyle: 'hairline',
      cardStyle: 'tinted',
      buttonStyle: 'solid',
      headerStyle: 'glass-sticky',
      headingStyle: 'sans',
      density: 'comfortable',
    },
  },
  {
    id: 'warm-monograph',
    name: 'Warm Monograph',
    tagline: 'Gallery paper warmth, editorial serif headings, quiet elegance',
    tokens: {
      stylePreset: 'warm-monograph',
      canvasColor: '#faf8f5',
      surfaceColor: '#f2ede6',
      inkColor: '#1c1917',
      accentColor: '#9a3412',
      containerMaxWidth: '960px',
      borderRadius: '0px',
      shadowStyle: 'none',
      borderStyle: 'hairline',
      cardStyle: 'clean',
      buttonStyle: 'outline',
      headerStyle: 'centered',
      headingStyle: 'editorial-serif',
      density: 'airy',
    },
  },
  {
    id: 'brutalist-press',
    name: 'Brutalist Press',
    tagline: 'Zero radius, bold offset shadows, stark ink borders',
    tokens: {
      stylePreset: 'brutalist-press',
      canvasColor: '#fffdf7',
      surfaceColor: '#f4f1e8',
      inkColor: '#09090b',
      accentColor: '#dc2626',
      containerMaxWidth: '1140px',
      borderRadius: '0px',
      shadowStyle: 'crisp-offset',
      borderStyle: 'solid',
      cardStyle: 'outlined',
      buttonStyle: 'solid',
      headerStyle: 'classic',
      headingStyle: 'condensed',
      density: 'compact',
    },
  },
  {
    id: 'glass-studio',
    name: 'Glass Studio',
    tagline: 'Frosted translucent cards, soft 20px radii, airy breathing room',
    tokens: {
      stylePreset: 'glass-studio',
      canvasColor: '#eef2f7',
      surfaceColor: '#ffffff',
      inkColor: '#0f172a',
      accentColor: '#4f46e5',
      containerMaxWidth: '1280px',
      borderRadius: '20px',
      shadowStyle: 'elevated',
      borderStyle: 'hairline',
      cardStyle: 'glass',
      buttonStyle: 'soft',
      headerStyle: 'glass-sticky',
      headingStyle: 'sans',
      density: 'airy',
    },
  },
  {
    id: 'botanical-craft',
    name: 'Botanical Craft',
    tagline: 'Deep forest accents on crisp mineral stone surfaces',
    tokens: {
      stylePreset: 'botanical-craft',
      canvasColor: '#f7f9f7',
      surfaceColor: '#ebf0ec',
      inkColor: '#14261c',
      accentColor: '#15803d',
      containerMaxWidth: '1140px',
      borderRadius: '12px',
      shadowStyle: 'subtle',
      borderStyle: 'hairline',
      cardStyle: 'tinted',
      buttonStyle: 'solid',
      headerStyle: 'centered',
      headingStyle: 'editorial-serif',
      density: 'airy',
    },
  },
  {
    id: 'architectural-minimal',
    name: 'Architectural Minimal',
    tagline: 'Borderless monochrome minimalism with razor focus on imagery',
    tokens: {
      stylePreset: 'architectural-minimal',
      canvasColor: '#ffffff',
      surfaceColor: '#f4f4f5',
      inkColor: '#18181b',
      accentColor: '#18181b',
      containerMaxWidth: '1440px',
      borderRadius: '0px',
      shadowStyle: 'none',
      borderStyle: 'none',
      cardStyle: 'clean',
      buttonStyle: 'outline',
      headerStyle: 'minimal',
      headingStyle: 'sans',
      density: 'airy',
    },
  },
  {
    id: 'monospace-lab',
    name: 'Monospace Lab',
    tagline: 'Technical publication aesthetic with monospace headers & emerald accent',
    tokens: {
      stylePreset: 'monospace-lab',
      canvasColor: '#090d14',
      surfaceColor: '#111827',
      inkColor: '#e2e8f0',
      accentColor: '#10b981',
      containerMaxWidth: '1280px',
      borderRadius: '6px',
      shadowStyle: 'none',
      borderStyle: 'hairline',
      cardStyle: 'outlined',
      buttonStyle: 'outline',
      headerStyle: 'minimal',
      headingStyle: 'mono-tech',
      density: 'compact',
    },
  },
];
