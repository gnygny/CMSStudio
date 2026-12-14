import type {
  GeneratedSiteColorMode,
  ImageEffectPreset,
  ImageEffectsConfig,
  ImageFrameStyle,
  ImageHoverEffect,
  ScrollEffectsConfig,
  ThemeConfig,
  ThemeStylePresetId,
} from '../types/cms';
import { normalizeGeometricMask } from './masks';
import { sanitizeCssColor } from './security';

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
    geometricMask: effects?.geometricMask ? normalizeGeometricMask(effects.geometricMask) : undefined,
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
    e.frame !== 'none' ||
    Boolean(e.geometricMask?.enabled)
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

export const IMAGE_HOVER_EFFECT_OPTIONS: Array<{
  id: ImageHoverEffect;
  label: string;
  description: string;
}> = [
  { id: 'none', label: 'None', description: 'Static image with no hover motion' },
  { id: 'zoom', label: 'Smooth Zoom', description: 'Subtle cinematic scale-in on hover' },
  { id: 'lift', label: 'Card Lift', description: 'Elevates frame with soft ambient shadow' },
  { id: 'color-reveal', label: 'Color Reveal', description: 'Grayscale at rest, full color on hover' },
  { id: 'ken-burns', label: 'Ken Burns Pan', description: 'Slow ambient zoom and directional pan' },
  { id: 'tilt', label: 'Editorial Tilt', description: 'Gentle scale with editorial rotation' },
  { id: 'blur', label: 'Focus Blur', description: 'Soft frosted blur clearing sharply on hover' },
  { id: 'color-shift', label: 'Chromatic Shift', description: 'Warm hue & saturation bloom on hover' },
  { id: 'opacity', label: 'Editorial Fade', description: 'Muted translucency brightening to crisp 100%' },
  { id: 'rotate', label: 'Kinetic Rotate', description: 'Dynamic angle turn with scale pop' },
  { id: 'parallax', label: 'Pointer Parallax', description: 'Multi-axis pointer-tracked 3D depth shift' },
  { id: 'shape-morph', label: 'Shape Morph', description: 'Organic border-radius & arch silhouette morph' },
  { id: 'glow', label: 'Aura Glow', description: 'Luminous accent rim glow and gentle lift' },
  { id: 'glassmorphic', label: 'Glassmorphic Frost', description: 'Translucent glass sheen sweep with inner border' },
];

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
    case 'blur':
      return 'vsl-fx-hover-blur';
    case 'color-shift':
      return 'vsl-fx-hover-colorshift';
    case 'opacity':
      return 'vsl-fx-hover-opacity';
    case 'rotate':
      return 'vsl-fx-hover-rotate';
    case 'parallax':
      return 'vsl-fx-hover-parallax';
    case 'shape-morph':
      return 'vsl-fx-hover-shapemorph';
    case 'glow':
      return 'vsl-fx-hover-glow';
    case 'glassmorphic':
      return 'vsl-fx-hover-glassmorphic';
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
.vsl-scroll-progress{position:fixed;top:0;left:0;height:${s.progressBarHeightPx}px;width:100%;background:var(--accent);z-index:60;pointer-events:none;transform-origin:0 50%;transform:scaleX(0);transition:transform 80ms linear}
[data-vsl-scroll]{transition:transform ${dur}ms ${easingCss},opacity ${dur}ms ${easingCss},filter ${dur}ms ${easingCss}}
html.vsl-scroll-ready [data-vsl-scroll]:not(.vsl-in-view){opacity:0;will-change:transform,opacity}
html.vsl-scroll-ready [data-vsl-scroll="fade-up"]:not(.vsl-in-view){transform:translate3d(0,${d}px,0)}
html.vsl-scroll-ready [data-vsl-scroll="fade-down"]:not(.vsl-in-view){transform:translate3d(0,-${d}px,0)}
html.vsl-scroll-ready [data-vsl-scroll="slide-left"]:not(.vsl-in-view){transform:translate3d(${d}px,0,0)}
html.vsl-scroll-ready [data-vsl-scroll="slide-right"]:not(.vsl-in-view){transform:translate3d(-${d}px,0,0)}
html.vsl-scroll-ready [data-vsl-scroll="zoom-in"]:not(.vsl-in-view){transform:scale(0.93)}
html.vsl-scroll-ready [data-vsl-scroll="blur-reveal"]:not(.vsl-in-view){transform:translate3d(0,${Math.round(d * 0.5)}px,0);filter:blur(6px)}
html.vsl-scroll-ready [data-vsl-scroll].vsl-in-view{opacity:1;transform:none;filter:none;will-change:auto}
.vsl-fx-wrap{position:relative;overflow:hidden;display:block;transition:transform 320ms cubic-bezier(0.16,1,0.3,1),box-shadow 320ms ease,border-radius 360ms cubic-bezier(0.16,1,0.3,1)}
.vsl-fx-wrap img{transition:transform 380ms cubic-bezier(0.16,1,0.3,1),filter 340ms ease,opacity 300ms ease,border-radius 360ms cubic-bezier(0.16,1,0.3,1)}
.vsl-fx-hover-zoom:hover img{transform:scale(1.07)}
.vsl-fx-hover-lift:hover{transform:translateY(-5px);box-shadow:0 16px 32px -12px rgba(15,23,42,.3)}
.vsl-fx-hover-color img{filter:grayscale(100%)}
.vsl-fx-hover-color:hover img{filter:none}
.vsl-fx-hover-kenburns img{animation:vslKenBurns 14s ease-in-out infinite alternate}
html.vsl-tab-hidden .vsl-fx-hover-kenburns img{animation-play-state:paused}
.vsl-fx-hover-tilt:hover img{transform:scale(1.04) rotate(1.4deg)}
.vsl-fx-hover-blur img{filter:blur(3.5px) scale(1.04)}
.vsl-fx-hover-blur:hover img{filter:blur(0px) scale(1)}
.vsl-fx-hover-colorshift img{filter:saturate(82%) hue-rotate(-14deg)}
.vsl-fx-hover-colorshift:hover img{filter:saturate(148%) contrast(106%) hue-rotate(12deg);transform:scale(1.03)}
.vsl-fx-hover-opacity img{opacity:.72}
.vsl-fx-hover-opacity:hover img{opacity:1;transform:scale(1.02)}
.vsl-fx-hover-rotate:hover img{transform:scale(1.1) rotate(-3.5deg)}
.vsl-fx-hover-parallax{perspective:900px;transform-style:preserve-3d}
.vsl-fx-hover-parallax img{transform:scale(1.07) translate3d(var(--vsl-px,0px),var(--vsl-py,0px),0)}
.vsl-fx-hover-parallax:hover{transform:perspective(900px) rotateX(var(--vsl-rx,0deg)) rotateY(var(--vsl-ry,0deg))}
.vsl-fx-hover-shapemorph{border-radius:10px}
.vsl-fx-hover-shapemorph:hover{border-radius:42% 58% 36% 64% / 44% 38% 62% 56%}
.vsl-fx-hover-shapemorph:hover img{transform:scale(1.06)}
.vsl-fx-hover-glow:hover{transform:translateY(-3px);box-shadow:0 0 0 2px var(--accent,#2563eb),0 0 28px -4px rgba(37,99,235,.48);box-shadow:0 0 0 2px var(--accent,#2563eb),0 0 34px -4px color-mix(in srgb,var(--accent,#2563eb) 65%,transparent)}
.vsl-fx-hover-glow:hover img{filter:brightness(106%) contrast(105%)}
.vsl-fx-hover-glassmorphic::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(125deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.08) 44%,rgba(255,255,255,0) 64%);-webkit-backdrop-filter:blur(0px);backdrop-filter:blur(0px);border:1px solid rgba(255,255,255,.22);opacity:0;transition:opacity 320ms ease}
.vsl-fx-hover-glassmorphic:hover::after{opacity:1;-webkit-backdrop-filter:blur(2.5px) saturate(140%);backdrop-filter:blur(2.5px) saturate(140%)}
.vsl-fx-hover-glassmorphic:hover{box-shadow:0 18px 36px -14px rgba(15,23,42,.35),inset 0 1px 0 rgba(255,255,255,.55)}
.vsl-fx-hover-glassmorphic:hover img{transform:scale(1.04)}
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
  category: 'Editorial' | 'Dark' | 'Modern' | 'Creative';
  tagline: string;
  tokens: Partial<ThemeConfig>;
}

export const THEME_STYLE_PRESETS: ThemeStylePreset[] = [
  {
    id: 'swiss-editorial',
    name: 'Swiss Editorial',
    category: 'Editorial',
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
    category: 'Dark',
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
    category: 'Editorial',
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
    category: 'Creative',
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
    category: 'Modern',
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
    category: 'Editorial',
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
    category: 'Modern',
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
    category: 'Dark',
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
  {
    id: 'midnight-aurora',
    name: 'Midnight Aurora',
    category: 'Dark',
    tagline: 'Deep indigo night canvas paired with luminous violet-cyan accents',
    tokens: {
      stylePreset: 'midnight-aurora',
      canvasColor: '#070b18',
      surfaceColor: '#111a33',
      inkColor: '#f8fafc',
      accentColor: '#818cf8',
      containerMaxWidth: '1280px',
      borderRadius: '20px',
      shadowStyle: 'elevated',
      borderStyle: 'hairline',
      cardStyle: 'glass',
      buttonStyle: 'solid',
      headerStyle: 'glass-sticky',
      headingStyle: 'sans',
      density: 'airy',
    },
  },
  {
    id: 'terracotta-atelier',
    name: 'Terracotta Atelier',
    category: 'Creative',
    tagline: 'Sun-baked clay warmth, generous editorial serif typography',
    tokens: {
      stylePreset: 'terracotta-atelier',
      canvasColor: '#fdf8f3',
      surfaceColor: '#f5eae0',
      inkColor: '#2c1810',
      accentColor: '#c2410c',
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
    id: 'cyber-slate',
    name: 'Cyber Slate',
    category: 'Dark',
    tagline: 'High-contrast carbon slate with electric amber accents and crisp grid',
    tokens: {
      stylePreset: 'cyber-slate',
      canvasColor: '#0d1015',
      surfaceColor: '#161b24',
      inkColor: '#f3f4f6',
      accentColor: '#f59e0b',
      containerMaxWidth: '1440px',
      borderRadius: '6px',
      shadowStyle: 'none',
      borderStyle: 'solid',
      cardStyle: 'outlined',
      buttonStyle: 'solid',
      headerStyle: 'classic',
      headingStyle: 'condensed',
      density: 'compact',
    },
  },
  {
    id: 'kyoto-paper',
    name: 'Kyoto Washi',
    category: 'Editorial',
    tagline: 'Calm rice-paper canvas, sumi ink, vermilion seal accent',
    tokens: {
      stylePreset: 'kyoto-paper',
      canvasColor: '#f9f6f0',
      surfaceColor: '#f0ebe1',
      inkColor: '#1f1d1a',
      accentColor: '#b91c1c',
      containerMaxWidth: '960px',
      borderRadius: '0px',
      shadowStyle: 'none',
      borderStyle: 'hairline',
      cardStyle: 'clean',
      buttonStyle: 'outline',
      headerStyle: 'minimal',
      headingStyle: 'editorial-serif',
      density: 'airy',
    },
  },
  {
    id: 'oceanic-folio',
    name: 'Oceanic Folio',
    category: 'Modern',
    tagline: 'Coastal mist canvas, deep maritime teal accents, sleek cards',
    tokens: {
      stylePreset: 'oceanic-folio',
      canvasColor: '#f3f8fa',
      surfaceColor: '#e4f0f4',
      inkColor: '#0c2330',
      accentColor: '#0284c7',
      containerMaxWidth: '1280px',
      borderRadius: '12px',
      shadowStyle: 'elevated',
      borderStyle: 'hairline',
      cardStyle: 'clean',
      buttonStyle: 'solid',
      headerStyle: 'glass-sticky',
      headingStyle: 'sans',
      density: 'comfortable',
    },
  },
  {
    id: 'espresso-journal',
    name: 'Espresso Journal',
    category: 'Dark',
    tagline: 'Rich dark roast backdrop, warm parchment ink, antique brass accent',
    tokens: {
      stylePreset: 'espresso-journal',
      canvasColor: '#181310',
      surfaceColor: '#241c17',
      inkColor: '#f5ece4',
      accentColor: '#d97706',
      containerMaxWidth: '1140px',
      borderRadius: '6px',
      shadowStyle: 'subtle',
      borderStyle: 'hairline',
      cardStyle: 'tinted',
      buttonStyle: 'outline',
      headerStyle: 'centered',
      headingStyle: 'editorial-serif',
      density: 'comfortable',
    },
  },
  {
    id: 'bauhaus-primary',
    name: 'Bauhaus Primary',
    category: 'Creative',
    tagline: 'Geometric modernism with crisp offset shadows and cobalt structure',
    tokens: {
      stylePreset: 'bauhaus-primary',
      canvasColor: '#f9f9f6',
      surfaceColor: '#ffffff',
      inkColor: '#111111',
      accentColor: '#1d4ed8',
      containerMaxWidth: '1140px',
      borderRadius: '0px',
      shadowStyle: 'crisp-offset',
      borderStyle: 'solid',
      cardStyle: 'outlined',
      buttonStyle: 'solid',
      headerStyle: 'classic',
      headingStyle: 'condensed',
      density: 'comfortable',
    },
  },
  {
    id: 'pastel-atelier',
    name: 'Pastel Atelier',
    category: 'Creative',
    tagline: 'Soft blush-ivory studio canvas, plum ink, gentle rounded silhouettes',
    tokens: {
      stylePreset: 'pastel-atelier',
      canvasColor: '#fdf7fb',
      surfaceColor: '#f6ebf3',
      inkColor: '#2d1b2e',
      accentColor: '#be185d',
      containerMaxWidth: '1280px',
      borderRadius: '20px',
      shadowStyle: 'subtle',
      borderStyle: 'hairline',
      cardStyle: 'tinted',
      buttonStyle: 'soft',
      headerStyle: 'centered',
      headingStyle: 'sans',
      density: 'airy',
    },
  },
  // --- 16 New Curated Design Style Presets (Total: 32) ---
  {
    id: 'parisian-gazette',
    name: 'Parisian Gazette',
    category: 'Editorial',
    tagline: 'Ivory newsprint broadsheet, deep charcoal type, burgundy accents',
    tokens: {
      stylePreset: 'parisian-gazette',
      canvasColor: '#fcfaf5',
      surfaceColor: '#f3efe6',
      inkColor: '#1a1816',
      accentColor: '#881337',
      containerMaxWidth: '960px',
      borderRadius: '0px',
      shadowStyle: 'none',
      borderStyle: 'hairline',
      cardStyle: 'clean',
      buttonStyle: 'outline',
      headerStyle: 'centered',
      headingStyle: 'editorial-serif',
      density: 'comfortable',
    },
  },
  {
    id: 'nordic-linen',
    name: 'Nordic Linen',
    category: 'Editorial',
    tagline: 'Raw flax canvas, warm stone surfaces, Baltic slate blue links',
    tokens: {
      stylePreset: 'nordic-linen',
      canvasColor: '#f8f6f2',
      surfaceColor: '#edeae2',
      inkColor: '#22252a',
      accentColor: '#335c81',
      containerMaxWidth: '1140px',
      borderRadius: '6px',
      shadowStyle: 'none',
      borderStyle: 'hairline',
      cardStyle: 'tinted',
      buttonStyle: 'soft',
      headerStyle: 'minimal',
      headingStyle: 'editorial-serif',
      density: 'airy',
    },
  },
  {
    id: 'oxford-folio',
    name: 'Oxford Folio',
    category: 'Editorial',
    tagline: 'Academic monograph balance with navy ink and brass accents',
    tokens: {
      stylePreset: 'oxford-folio',
      canvasColor: '#ffffff',
      surfaceColor: '#f4f6f9',
      inkColor: '#102138',
      accentColor: '#a16207',
      containerMaxWidth: '960px',
      borderRadius: '6px',
      shadowStyle: 'subtle',
      borderStyle: 'hairline',
      cardStyle: 'clean',
      buttonStyle: 'solid',
      headerStyle: 'classic',
      headingStyle: 'editorial-serif',
      density: 'comfortable',
    },
  },
  {
    id: 'alpine-chronicle',
    name: 'Alpine Chronicle',
    category: 'Editorial',
    tagline: 'Crisp glacier white, pine shadow ink, spruce green highlights',
    tokens: {
      stylePreset: 'alpine-chronicle',
      canvasColor: '#fbfdfc',
      surfaceColor: '#eef4f1',
      inkColor: '#132620',
      accentColor: '#0f766e',
      containerMaxWidth: '1140px',
      borderRadius: '12px',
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
    id: 'obsidian-gold',
    name: 'Obsidian & Gold',
    category: 'Dark',
    tagline: 'Matte onyx gallery canvas with warm champagne-gold serif typography',
    tokens: {
      stylePreset: 'obsidian-gold',
      canvasColor: '#0c0c0e',
      surfaceColor: '#17171b',
      inkColor: '#f5efe2',
      accentColor: '#d4a13e',
      containerMaxWidth: '1140px',
      borderRadius: '6px',
      shadowStyle: 'elevated',
      borderStyle: 'hairline',
      cardStyle: 'tinted',
      buttonStyle: 'outline',
      headerStyle: 'centered',
      headingStyle: 'editorial-serif',
      density: 'airy',
    },
  },
  {
    id: 'velvet-noir',
    name: 'Velvet Noir',
    category: 'Dark',
    tagline: 'Deep aubergine night surfaces paired with luminous rose-coral',
    tokens: {
      stylePreset: 'velvet-noir',
      canvasColor: '#120d17',
      surfaceColor: '#1e1626',
      inkColor: '#f5effa',
      accentColor: '#f43f5e',
      containerMaxWidth: '1280px',
      borderRadius: '12px',
      shadowStyle: 'elevated',
      borderStyle: 'hairline',
      cardStyle: 'glass',
      buttonStyle: 'solid',
      headerStyle: 'glass-sticky',
      headingStyle: 'sans',
      density: 'comfortable',
    },
  },
  {
    id: 'deep-forest-night',
    name: 'Deep Forest Night',
    category: 'Dark',
    tagline: 'Nocturnal spruce canvas with misty sage text and moss-mint glow',
    tokens: {
      stylePreset: 'deep-forest-night',
      canvasColor: '#0a1410',
      surfaceColor: '#13231d',
      inkColor: '#e6f2ec',
      accentColor: '#34d399',
      containerMaxWidth: '1140px',
      borderRadius: '12px',
      shadowStyle: 'subtle',
      borderStyle: 'hairline',
      cardStyle: 'tinted',
      buttonStyle: 'soft',
      headerStyle: 'minimal',
      headingStyle: 'editorial-serif',
      density: 'airy',
    },
  },
  {
    id: 'titanium-terminal',
    name: 'Titanium Terminal',
    category: 'Dark',
    tagline: 'Precision gunmetal workspace with monospace headers and cyan focus',
    tokens: {
      stylePreset: 'titanium-terminal',
      canvasColor: '#111317',
      surfaceColor: '#1a1e25',
      inkColor: '#e5e9f0',
      accentColor: '#06b6d4',
      containerMaxWidth: '1440px',
      borderRadius: '6px',
      shadowStyle: 'none',
      borderStyle: 'solid',
      cardStyle: 'outlined',
      buttonStyle: 'outline',
      headerStyle: 'classic',
      headingStyle: 'mono-tech',
      density: 'compact',
    },
  },
  {
    id: 'cobalt-studio',
    name: 'Cobalt Studio',
    category: 'Modern',
    tagline: 'Bright architectural white, crisp silver cards, royal cobalt CTA',
    tokens: {
      stylePreset: 'cobalt-studio',
      canvasColor: '#ffffff',
      surfaceColor: '#f1f5fb',
      inkColor: '#0f172a',
      accentColor: '#1d4ed8',
      containerMaxWidth: '1280px',
      borderRadius: '12px',
      shadowStyle: 'elevated',
      borderStyle: 'hairline',
      cardStyle: 'clean',
      buttonStyle: 'solid',
      headerStyle: 'glass-sticky',
      headingStyle: 'sans',
      density: 'comfortable',
    },
  },
  {
    id: 'sage-minimal',
    name: 'Sage Minimal',
    category: 'Modern',
    tagline: 'Soft botanical gray-green surface, airy cards, calm eucalyptus accent',
    tokens: {
      stylePreset: 'sage-minimal',
      canvasColor: '#f6f8f6',
      surfaceColor: '#e9efe9',
      inkColor: '#1d2b24',
      accentColor: '#2f855a',
      containerMaxWidth: '1280px',
      borderRadius: '20px',
      shadowStyle: 'subtle',
      borderStyle: 'none',
      cardStyle: 'tinted',
      buttonStyle: 'soft',
      headerStyle: 'minimal',
      headingStyle: 'sans',
      density: 'airy',
    },
  },
  {
    id: 'slate-horizon',
    name: 'Slate Horizon',
    category: 'Modern',
    tagline: 'Structured steel-mist workspace with sharp geometry and indigo focus',
    tokens: {
      stylePreset: 'slate-horizon',
      canvasColor: '#f4f6f9',
      surfaceColor: '#ffffff',
      inkColor: '#1e293b',
      accentColor: '#4338ca',
      containerMaxWidth: '1440px',
      borderRadius: '6px',
      shadowStyle: 'subtle',
      borderStyle: 'hairline',
      cardStyle: 'outlined',
      buttonStyle: 'solid',
      headerStyle: 'classic',
      headingStyle: 'sans',
      density: 'compact',
    },
  },
  {
    id: 'sandstone-modern',
    name: 'Sandstone Modern',
    category: 'Modern',
    tagline: 'Warm travertine neutrals, rounded tactile cards, burnt umber accent',
    tokens: {
      stylePreset: 'sandstone-modern',
      canvasColor: '#f9f5ef',
      surfaceColor: '#ffffff',
      inkColor: '#29221d',
      accentColor: '#b45309',
      containerMaxWidth: '1280px',
      borderRadius: '20px',
      shadowStyle: 'elevated',
      borderStyle: 'hairline',
      cardStyle: 'clean',
      buttonStyle: 'solid',
      headerStyle: 'glass-sticky',
      headingStyle: 'sans',
      density: 'comfortable',
    },
  },
  {
    id: 'vermilion-zine',
    name: 'Vermilion Zine',
    category: 'Creative',
    tagline: 'Independent print zine energy with stark borders & punchy vermilion',
    tokens: {
      stylePreset: 'vermilion-zine',
      canvasColor: '#fffcf7',
      surfaceColor: '#f7efe3',
      inkColor: '#14110f',
      accentColor: '#ea580c',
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
    id: 'cobalt-poster',
    name: 'Cobalt Poster',
    category: 'Creative',
    tagline: 'Exhibition poster contrast with electric blue accents & crisp grid',
    tokens: {
      stylePreset: 'cobalt-poster',
      canvasColor: '#f4f7ff',
      surfaceColor: '#e5ecff',
      inkColor: '#0b1942',
      accentColor: '#2563eb',
      containerMaxWidth: '1280px',
      borderRadius: '0px',
      shadowStyle: 'crisp-offset',
      borderStyle: 'solid',
      cardStyle: 'tinted',
      buttonStyle: 'solid',
      headerStyle: 'minimal',
      headingStyle: 'condensed',
      density: 'comfortable',
    },
  },
  {
    id: 'sunset-editorial',
    name: 'Sunset Editorial',
    category: 'Creative',
    tagline: 'Warm apricot-cream canvas, espresso ink, magenta-rose statement buttons',
    tokens: {
      stylePreset: 'sunset-editorial',
      canvasColor: '#fff7f2',
      surfaceColor: '#fceae0',
      inkColor: '#2a1612',
      accentColor: '#db2777',
      containerMaxWidth: '1140px',
      borderRadius: '20px',
      shadowStyle: 'elevated',
      borderStyle: 'hairline',
      cardStyle: 'glass',
      buttonStyle: 'solid',
      headerStyle: 'centered',
      headingStyle: 'editorial-serif',
      density: 'airy',
    },
  },
  {
    id: 'mint-pop',
    name: 'Mint Pop Studio',
    category: 'Creative',
    tagline: 'Playful fresh mint-ice surface, charcoal ink, bold emerald structure',
    tokens: {
      stylePreset: 'mint-pop',
      canvasColor: '#f2fcf8',
      surfaceColor: '#e0f6ec',
      inkColor: '#0d261e',
      accentColor: '#059669',
      containerMaxWidth: '1280px',
      borderRadius: '12px',
      shadowStyle: 'crisp-offset',
      borderStyle: 'solid',
      cardStyle: 'clean',
      buttonStyle: 'solid',
      headerStyle: 'classic',
      headingStyle: 'sans',
      density: 'comfortable',
    },
  },
];

function isHexDark(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  // Relative luminance heuristic
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 110;
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60) [r1, g1, b1] = [c, x, 0];
  else if (hue < 120) [r1, g1, b1] = [x, c, 0];
  else if (hue < 180) [r1, g1, b1] = [0, c, x];
  else if (hue < 240) [r1, g1, b1] = [0, x, c];
  else if (hue < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

export interface GeneratedRandomThemeStyle {
  label: string;
  isDark: boolean;
  tokens: Partial<ThemeConfig>;
}

/**
 * Generates a cohesive, high-contrast Light or Dark Theme Style configuration for the
 * Block-Based Theme Designer random dice button.
 */
export function generateRandomThemeStyle(seed?: number): GeneratedRandomThemeStyle {
  let state = (seed !== undefined ? Math.floor(seed) : Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  const nextRand = () => {
    state = (Math.imul(state ^ (state >>> 15), 1 | state) + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 7), 61 | state);
    t = (t ^ (t >>> 14)) >>> 0;
    return t / 4294967296;
  };
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(nextRand() * arr.length)];

  const isDark = nextRand() < 0.38;
  const baseHue = Math.floor(nextRand() * 360);
  const accentOffset = pick([0, 28, 165, 200, 330]);
  const accentHue = (baseHue + accentOffset) % 360;

  const canvasColor = isDark
    ? hslToHex(baseHue, 16 + Math.floor(nextRand() * 14), 6 + Math.floor(nextRand() * 4))
    : hslToHex(baseHue, 14 + Math.floor(nextRand() * 16), 97 + Math.floor(nextRand() * 3));
  const surfaceColor = isDark
    ? hslToHex(baseHue, 18 + Math.floor(nextRand() * 14), 11 + Math.floor(nextRand() * 5))
    : hslToHex(baseHue, 16 + Math.floor(nextRand() * 16), 92 + Math.floor(nextRand() * 4));
  const inkColor = isDark
    ? hslToHex(baseHue, 14, 93 + Math.floor(nextRand() * 4))
    : hslToHex(baseHue, 24, 10 + Math.floor(nextRand() * 6));
  const accentColor = isDark
    ? hslToHex(accentHue, 68 + Math.floor(nextRand() * 20), 56 + Math.floor(nextRand() * 12))
    : hslToHex(accentHue, 64 + Math.floor(nextRand() * 22), 36 + Math.floor(nextRand() * 12));

  const darkCanvasColor = isDark ? canvasColor : hslToHex(baseHue, 22, 8);
  const darkSurfaceColor = isDark ? surfaceColor : hslToHex(baseHue, 22, 13);
  const darkInkColor = isDark ? inkColor : hslToHex(baseHue, 15, 94);
  const darkAccentColor = isDark ? accentColor : hslToHex(accentHue, 74, 62);

  const containerMaxWidth = pick(['960px', '1140px', '1280px', '1440px'] as const);
  const borderRadius = pick(['0px', '6px', '12px', '20px'] as const);
  const shadowStyle =
    borderRadius === '0px'
      ? pick(['none', 'crisp-offset', 'subtle'] as const)
      : pick(['none', 'subtle', 'elevated'] as const);
  const borderStyle =
    shadowStyle === 'crisp-offset'
      ? 'solid'
      : pick(['hairline', 'solid', 'none'] as const);
  const cardStyle = pick(['clean', 'tinted', 'outlined', 'glass'] as const);
  const buttonStyle = pick(['solid', 'outline', 'soft'] as const);
  const headerStyle = pick(['classic', 'centered', 'glass-sticky', 'minimal'] as const);
  const headingStyle = pick(['sans', 'editorial-serif', 'mono-tech', 'condensed'] as const);
  const density = pick(['compact', 'comfortable', 'airy'] as const);

  const moodNames = ['Atelier', 'Chronicle', 'Monolith', 'Horizon', 'Folio', 'Edition', 'Studio', 'Prism'] as const;
  const label = `${pick(moodNames)} · ${isDark ? 'Dark' : 'Light'}`;

  return {
    label,
    isDark,
    tokens: {
      stylePreset: 'random-custom',
      canvasColor,
      surfaceColor,
      inkColor,
      accentColor,
      darkCanvasColor,
      darkSurfaceColor,
      darkInkColor,
      darkAccentColor,
      colorModeDefault: isDark ? 'dark' : 'light',
      containerMaxWidth,
      borderRadius,
      shadowStyle,
      borderStyle,
      cardStyle,
      buttonStyle,
      headerStyle,
      headingStyle,
      density,
    },
  };
}

export interface ResolvedThemeColorModes {
  colorModeDefault: GeneratedSiteColorMode;
  allowThemeToggle: boolean;
  light: { canvas: string; surface: string; ink: string; accent: string };
  dark: { canvas: string; surface: string; ink: string; accent: string };
}

export function resolveThemeColorModes(theme?: Partial<ThemeConfig>): ResolvedThemeColorModes {
  const baseCanvas = sanitizeCssColor(theme?.canvasColor, '#ffffff');
  const baseSurface = sanitizeCssColor(theme?.surfaceColor, '#f8fafc');
  const baseInk = sanitizeCssColor(theme?.inkColor, '#0f172a');
  const baseAccent = sanitizeCssColor(theme?.accentColor, '#2563eb');
  const baseIsDark = isHexDark(baseCanvas);

  const light = baseIsDark
    ? {
        canvas: '#ffffff',
        surface: '#f1f5f9',
        ink: '#0f172a',
        accent: baseAccent,
      }
    : {
        canvas: baseCanvas,
        surface: baseSurface,
        ink: baseInk,
        accent: baseAccent,
      };

  const dark = {
    canvas: sanitizeCssColor(theme?.darkCanvasColor, baseIsDark ? baseCanvas : '#0b1120'),
    surface: sanitizeCssColor(theme?.darkSurfaceColor, baseIsDark ? baseSurface : '#131c31'),
    ink: sanitizeCssColor(theme?.darkInkColor, baseIsDark ? baseInk : '#f1f5f9'),
    accent: sanitizeCssColor(theme?.darkAccentColor, baseIsDark ? baseAccent : '#60a5fa'),
  };

  const colorModeDefault: GeneratedSiteColorMode =
    theme?.colorModeDefault === 'dark' || theme?.colorModeDefault === 'system' || theme?.colorModeDefault === 'light'
      ? theme.colorModeDefault
      : baseIsDark
        ? 'dark'
        : 'light';

  return {
    colorModeDefault,
    allowThemeToggle: theme?.allowThemeToggle !== false,
    light,
    dark,
  };
}

