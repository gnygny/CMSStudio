import type {
  AnimDrawPathConfig,
  AnimKeyframe,
  AnimLayer,
  AnimRasterEffects,
  BackgroundBlockConfig,
  BackgroundBlockVariant,
  ChromaticImageConfig,
  DisintegratingGalleryConfig,
  DisintegratingGalleryItem,
  DisintegratingParticleStyle,
  DisintegratingTransitionStyle,
  HeroParallaxConfig,
  LampEffectConfig,
  Pin3dCardTheme,
  Pin3dConfig,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor, isPrivateOrReservedHost } from './security';
import {
  isAnimatedGradientVariant,
  normalizeAnimatedGradient,
  renderAnimatedGradientLayerHtml,
} from './animatedGradients';

export interface BackgroundThemePreset {
  id: string;
  name: string;
  category: 'Shader' | 'Vector' | 'Grid' | 'Video' | 'Minimal';
  description: string;
  config: Partial<BackgroundBlockConfig>;
}

export const BACKGROUND_VARIANT_LIST: Array<{
  id: BackgroundBlockVariant;
  label: string;
  group: 'Animated Gradients' | 'Shaders & Video' | 'Vectors & Grids' | 'Interactive & Simple';
}> = [
  { id: 'mesh-gradient', label: 'Mesh Gradient Generator', group: 'Animated Gradients' },
  { id: 'grain-gradient', label: 'Grain Gradient', group: 'Animated Gradients' },
  { id: 'glass', label: 'Glass Refraction', group: 'Animated Gradients' },
  { id: 'smoke', label: 'Atmospheric Smoke', group: 'Animated Gradients' },
  { id: 'swirl', label: 'Kinetic Swirl', group: 'Animated Gradients' },
  { id: 'waves', label: 'Fluid Waves', group: 'Animated Gradients' },
  { id: 'layer-linear', label: 'Layer Linear', group: 'Animated Gradients' },
  { id: 'video', label: 'Video Background (URL)', group: 'Shaders & Video' },
  { id: 'spotlight-shader', label: 'Spotlight Shader', group: 'Shaders & Video' },
  { id: 'ribbon-gradient-shader', label: 'Ribbon Gradient Shader', group: 'Shaders & Video' },
  { id: 'dot-distortion-shader', label: 'Dot Distortion Shader', group: 'Shaders & Video' },
  { id: 'line-gradient-shader', label: 'Line Gradient Shader', group: 'Shaders & Video' },
  { id: 'vector-grid', label: 'Vector Grid', group: 'Vectors & Grids' },
  { id: 'grid-dots', label: 'Grid with Dots', group: 'Vectors & Grids' },
  { id: 'dots-masked', label: 'Dots Masked', group: 'Vectors & Grids' },
  { id: 'vector-dots', label: 'Vector Dots', group: 'Vectors & Grids' },
  { id: 'vector-lines', label: 'Vector Lines', group: 'Vectors & Grids' },
  { id: 'noise-grid', label: 'Noise Grid', group: 'Vectors & Grids' },
  { id: 'ripple-boxes', label: 'Background Boxes (Ripple)', group: 'Interactive & Simple' },
  { id: 'solid-color', label: 'Simple Solid Color', group: 'Interactive & Simple' },
  { id: 'blank', label: 'Blank Canvas', group: 'Interactive & Simple' },
];

export const BACKGROUND_THEME_PRESETS: BackgroundThemePreset[] = [
  {
    id: 'obsidian-spotlight',
    name: 'Obsidian Spotlight',
    category: 'Shader',
    description: 'Deep slate stage with sweeping cool white spotlight beam',
    config: {
      variant: 'spotlight-shader',
      animated: true,
      animationSpeed: 1,
      baseColor: '#020617',
      primaryColor: '#38bdf8',
      secondaryColor: '#6366f1',
      tertiaryColor: '#f8fafc',
      textColor: '#f8fafc',
      patternOpacity: 0.85,
    },
  },
  {
    id: 'amber-stage-spot',
    name: 'Gallery Amber Spotlight',
    category: 'Shader',
    description: 'Warm tungsten gallery spotlight over charcoal matte surface',
    config: {
      variant: 'spotlight-shader',
      animated: true,
      animationSpeed: 0.85,
      baseColor: '#0c0a09',
      primaryColor: '#f59e0b',
      secondaryColor: '#ea580c',
      tertiaryColor: '#fef3c7',
      textColor: '#fafaf9',
      patternOpacity: 0.82,
    },
  },
  {
    id: 'aurora-ribbon',
    name: 'Aurora Silk Ribbon',
    category: 'Shader',
    description: 'Flowing northern-lights silk ribbons across dark indigo sky',
    config: {
      variant: 'ribbon-gradient-shader',
      animated: true,
      animationSpeed: 1.1,
      baseColor: '#060918',
      primaryColor: '#22d3ee',
      secondaryColor: '#818cf8',
      tertiaryColor: '#34d399',
      textColor: '#f8fafc',
      patternOpacity: 0.9,
    },
  },
  {
    id: 'sunset-ribbon',
    name: 'Solstice Velvet Ribbon',
    category: 'Shader',
    description: 'Warm coral, rose, and gold gradient ribbons in fluid motion',
    config: {
      variant: 'ribbon-gradient-shader',
      animated: true,
      animationSpeed: 0.9,
      baseColor: '#1a0b14',
      primaryColor: '#fb7185',
      secondaryColor: '#f59e0b',
      tertiaryColor: '#c084fc',
      textColor: '#fff7ed',
      patternOpacity: 0.88,
    },
  },
  {
    id: 'kinetic-dot-field',
    name: 'Kinetic Dot Distortion',
    category: 'Shader',
    description: 'Pointer-reactive wave field of glowing sapphire dots',
    config: {
      variant: 'dot-distortion-shader',
      animated: true,
      interactive: true,
      animationSpeed: 1,
      baseColor: '#070b14',
      primaryColor: '#3b82f6',
      secondaryColor: '#06b6d4',
      tertiaryColor: '#e2e8f0',
      patternScale: 26,
      patternOpacity: 0.9,
      textColor: '#f8fafc',
    },
  },
  {
    id: 'emerald-pulse-dots',
    name: 'Emerald Matrix Distortion',
    category: 'Shader',
    description: 'Organic undulating emerald dot topography on midnight teal',
    config: {
      variant: 'dot-distortion-shader',
      animated: true,
      interactive: true,
      animationSpeed: 0.95,
      baseColor: '#041210',
      primaryColor: '#10b981',
      secondaryColor: '#14b8a6',
      tertiaryColor: '#a7f3d0',
      patternScale: 28,
      patternOpacity: 0.88,
      textColor: '#ecfdf5',
    },
  },
  {
    id: 'prism-line-wave',
    name: 'Luminous Line Gradient',
    category: 'Shader',
    description: 'Sweeping multi-color horizontal spectrum wave lines',
    config: {
      variant: 'line-gradient-shader',
      animated: true,
      animationSpeed: 1.15,
      baseColor: '#090d16',
      primaryColor: '#60a5fa',
      secondaryColor: '#a855f7',
      tertiaryColor: '#ec4899',
      patternScale: 24,
      patternOpacity: 0.85,
      textColor: '#f8fafc',
    },
  },
  {
    id: 'copper-contour-lines',
    name: 'Copper Frequency Lines',
    category: 'Shader',
    description: 'Architectural bronze and champagne gradient signal curves',
    config: {
      variant: 'line-gradient-shader',
      animated: true,
      animationSpeed: 0.8,
      baseColor: '#120e0b',
      primaryColor: '#d97706',
      secondaryColor: '#fbbf24',
      tertiaryColor: '#92400e',
      patternScale: 22,
      patternOpacity: 0.82,
      textColor: '#fef3c7',
    },
  },
  {
    id: 'swiss-architect-grid',
    name: 'Swiss Architect Grid',
    category: 'Grid',
    description: 'Crisp drafting-paper vector grid on cool gallery white',
    config: {
      variant: 'vector-grid',
      animated: false,
      baseColor: '#f8fafc',
      primaryColor: '#cbd5e1',
      secondaryColor: '#2563eb',
      tertiaryColor: '#0f172a',
      patternScale: 36,
      patternOpacity: 0.72,
      textColor: '#0f172a',
    },
  },
  {
    id: 'blueprint-engineering',
    name: 'Blueprint CAD Grid',
    category: 'Grid',
    description: 'Technical cobalt blueprint drafting grid with subtle drift',
    config: {
      variant: 'vector-grid',
      animated: true,
      animationSpeed: 0.6,
      baseColor: '#0c2340',
      primaryColor: '#60a5fa',
      secondaryColor: '#93c5fd',
      tertiaryColor: '#dbeafe',
      patternScale: 32,
      patternOpacity: 0.34,
      textColor: '#f0f9ff',
    },
  },
  {
    id: 'precision-grid-dots',
    name: 'Precision Grid + Dots',
    category: 'Grid',
    description: 'Hairline graph lattice accented with crisp vertex pins',
    config: {
      variant: 'grid-dots',
      animated: false,
      baseColor: '#ffffff',
      primaryColor: '#cbd5e1',
      secondaryColor: '#2563eb',
      tertiaryColor: '#1e293b',
      patternScale: 34,
      patternOpacity: 0.68,
      textColor: '#0f172a',
    },
  },
  {
    id: 'carbon-grid-dots',
    name: 'Carbon Technical Matrix',
    category: 'Grid',
    description: 'Dark graphite hairline grid with cyan intersection nodes',
    config: {
      variant: 'grid-dots',
      animated: true,
      animationSpeed: 0.75,
      baseColor: '#0f172a',
      primaryColor: '#334155',
      secondaryColor: '#38bdf8',
      tertiaryColor: '#e2e8f0',
      patternScale: 32,
      patternOpacity: 0.75,
      textColor: '#f8fafc',
    },
  },
  {
    id: 'radial-dots-light',
    name: 'Radial Masked Studio',
    category: 'Vector',
    description: 'Clean dot canvas softly vignetted toward perimeter edges',
    config: {
      variant: 'dots-masked',
      animated: false,
      baseColor: '#ffffff',
      primaryColor: '#64748b',
      secondaryColor: '#2563eb',
      tertiaryColor: '#0f172a',
      patternScale: 20,
      patternOpacity: 0.45,
      textColor: '#0f172a',
    },
  },
  {
    id: 'midnight-dots-masked',
    name: 'Midnight Vignette Dots',
    category: 'Vector',
    description: 'Concentrated starlight dot cluster fading into obsidian',
    config: {
      variant: 'dots-masked',
      animated: true,
      animationSpeed: 0.8,
      baseColor: '#020617',
      primaryColor: '#38bdf8',
      secondaryColor: '#818cf8',
      tertiaryColor: '#f8fafc',
      patternScale: 22,
      patternOpacity: 0.62,
      textColor: '#f8fafc',
    },
  },
  {
    id: 'minimal-vector-dots',
    name: 'Editorial Halftone Dots',
    category: 'Vector',
    description: 'Warm alabaster editorial background with crisp micro-dots',
    config: {
      variant: 'vector-dots',
      animated: false,
      baseColor: '#fafaf9',
      primaryColor: '#78716c',
      secondaryColor: '#d97706',
      tertiaryColor: '#1c1917',
      patternScale: 24,
      patternOpacity: 0.36,
      textColor: '#1c1917',
    },
  },
  {
    id: 'diagonal-vector-lines',
    name: 'Atelier Diagonal Stripes',
    category: 'Vector',
    description: 'Refined 45-degree architectural vector line hatching',
    config: {
      variant: 'vector-lines',
      animated: true,
      animationSpeed: 0.65,
      baseColor: '#0b1120',
      primaryColor: '#475569',
      secondaryColor: '#38bdf8',
      tertiaryColor: '#e2e8f0',
      patternScale: 24,
      patternOpacity: 0.44,
      textColor: '#f8fafc',
    },
  },
  {
    id: 'analog-noise-grid',
    name: 'Analog Film Noise Grid',
    category: 'Grid',
    description: 'Tactile fine film-grain texture layered over hairline grid',
    config: {
      variant: 'noise-grid',
      animated: true,
      animationSpeed: 0.9,
      baseColor: '#111827',
      primaryColor: '#9ca3af',
      secondaryColor: '#6366f1',
      tertiaryColor: '#f9fafb',
      patternScale: 32,
      patternOpacity: 0.45,
      textColor: '#f9fafb',
    },
  },
  {
    id: 'interactive-ripple-boxes',
    name: 'Interactive Ripple Tiles',
    category: 'Grid',
    description: 'Interactive geometric box matrix that ripples on hover & click',
    config: {
      variant: 'ripple-boxes',
      animated: true,
      interactive: true,
      animationSpeed: 1,
      baseColor: '#020617',
      primaryColor: '#38bdf8',
      secondaryColor: '#818cf8',
      tertiaryColor: '#1e293b',
      patternScale: 42,
      patternOpacity: 0.85,
      textColor: '#f8fafc',
    },
  },
  {
    id: 'cinema-video-backdrop',
    name: 'Cinema Video Scrim',
    category: 'Video',
    description: 'Full-bleed looping URL video canvas with balanced contrast scrim',
    config: {
      variant: 'video',
      animated: true,
      baseColor: '#09090b',
      primaryColor: '#2563eb',
      secondaryColor: '#0ea5e9',
      tertiaryColor: '#f8fafc',
      overlayOpacity: 0.48,
      textColor: '#ffffff',
      videoMuted: true,
      videoLoop: true,
    },
  },
  {
    id: 'studio-solid-ivory',
    name: 'Pure Studio Matte',
    category: 'Minimal',
    description: 'Clean high-contrast solid surface for focused editorial typography',
    config: {
      variant: 'solid-color',
      animated: false,
      baseColor: '#f1f5f9',
      primaryColor: '#2563eb',
      secondaryColor: '#64748b',
      tertiaryColor: '#0f172a',
      overlayOpacity: 0,
      textColor: '#0f172a',
    },
  },
];

export function sanitizeVideoUrl(raw: string | undefined): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  // Allow safe relative media paths (e.g., /api/media/file/..., assets/...)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.replace(/[\s"'<>`]/g, '');
  }
  if (/^assets\/[a-zA-Z0-9._/-]+$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    if (isPrivateOrReservedHost(u.hostname)) return '';
    return u.toString();
  } catch {
    return '';
  }
}

export function normalizeBackgroundBlock(
  input?: Partial<BackgroundBlockConfig>
): BackgroundBlockConfig {
  const allowedVariants = new Set<BackgroundBlockVariant>(BACKGROUND_VARIANT_LIST.map((v) => v.id));
  const variant: BackgroundBlockVariant =
    input?.variant && allowedVariants.has(input.variant) ? input.variant : 'spotlight-shader';

  const align =
    input?.textAlign === 'left' || input?.textAlign === 'right' || input?.textAlign === 'center'
      ? input.textAlign
      : 'center';

  const baseColor = sanitizeCssColor(input?.baseColor, variant === 'blank' ? 'transparent' : '#020617');
  const primaryColor = sanitizeCssColor(input?.primaryColor, '#38bdf8');
  const secondaryColor = sanitizeCssColor(input?.secondaryColor, '#6366f1');
  const tertiaryColor = sanitizeCssColor(input?.tertiaryColor, '#f8fafc');
  const animationSpeed = Math.max(0.25, Math.min(3, Number(input?.animationSpeed) || 1));

  const animatedGradient =
    isAnimatedGradientVariant(variant) || input?.animatedGradient
      ? normalizeAnimatedGradient(
          {
            ...input?.animatedGradient,
            enabled: isAnimatedGradientVariant(variant) ? true : Boolean(input?.animatedGradient?.enabled),
            mode: isAnimatedGradientVariant(variant)
              ? variant
              : input?.animatedGradient?.mode || 'mesh-gradient',
            speed: input?.animatedGradient?.speed ?? animationSpeed,
          },
          [baseColor, primaryColor, secondaryColor, tertiaryColor]
        )
      : undefined;

  return {
    variant,
    presetId: input?.presetId || undefined,
    animated: input?.animated !== false,
    animationSpeed,
    interactive: input?.interactive !== false,
    fullWidth: Boolean(input?.fullWidth),
    baseColor,
    primaryColor,
    secondaryColor,
    tertiaryColor,
    patternScale: Math.max(12, Math.min(96, Math.round(Number(input?.patternScale) || 32))),
    patternOpacity: Math.max(0.08, Math.min(1, Number(input?.patternOpacity ?? 0.78))),
    overlayOpacity: Math.max(0, Math.min(0.85, Number(input?.overlayOpacity ?? 0.32))),
    heightPx: Math.max(180, Math.min(820, Math.round(Number(input?.heightPx) || 380))),
    borderRadiusPx: Math.max(0, Math.min(32, Math.round(Number(input?.borderRadiusPx ?? 16)))),
    videoUrl: sanitizeVideoUrl(input?.videoUrl),
    videoPosterUrl: sanitizeVideoUrl(input?.videoPosterUrl),
    videoMuted: input?.videoMuted !== false,
    videoLoop: input?.videoLoop !== false,
    heading: String(input?.heading ?? 'Immersive Visual Canvas'),
    subtitle: String(
      input?.subtitle ?? 'Craft reactive shader, animated gradient, mesh, vector, and video backdrops.'
    ),
    ctaLabel: String(input?.ctaLabel ?? ''),
    ctaUrl: String(input?.ctaUrl ?? ''),
    textColor: sanitizeCssColor(input?.textColor, variant === 'blank' ? '#0f172a' : '#f8fafc'),
    textAlign: align,
    animatedGradient,
  };
}

export function normalizeLampEffect(input?: Partial<LampEffectConfig>): LampEffectConfig {
  const textAlign =
    input?.textAlign === 'left' || input?.textAlign === 'right' || input?.textAlign === 'center'
      ? input.textAlign
      : 'center';
  return {
    heading: String(input?.heading ?? 'Build Luminous Editorial Stories'),
    subtitle: String(
      input?.subtitle ?? 'Focused overhead light cone inspired by precision studio architecture.'
    ),
    badgeText: String(input?.badgeText ?? ''),
    ctaLabel: String(input?.ctaLabel ?? ''),
    ctaUrl: String(input?.ctaUrl ?? ''),
    lampColor: sanitizeCssColor(input?.lampColor, '#06b6d4'),
    secondaryGlowColor: sanitizeCssColor(input?.secondaryGlowColor, '#38bdf8'),
    bgColor: sanitizeCssColor(input?.bgColor, '#020617'),
    textColor: sanitizeCssColor(input?.textColor, '#f8fafc'),
    beamWidthPct: Math.max(35, Math.min(90, Math.round(Number(input?.beamWidthPct) || 64))),
    heightPx: Math.max(280, Math.min(720, Math.round(Number(input?.heightPx) || 440))),
    animateOnScroll: input?.animateOnScroll !== false,
    textAlign,
    fullWidth: Boolean(input?.fullWidth),
  };
}

export function normalizeChromaticImage(input?: Partial<ChromaticImageConfig>): ChromaticImageConfig {
  const trigger =
    input?.trigger === 'always' || input?.trigger === 'scroll' || input?.trigger === 'hover'
      ? input.trigger
      : 'hover';
  return {
    enabled: Boolean(input?.enabled),
    intensity: Math.max(2, Math.min(24, Math.round(Number(input?.intensity) || 8))),
    trigger,
    tilt3d: input?.tilt3d !== false,
    displacementWave: Boolean(input?.displacementWave),
    angleDeg: Math.max(-180, Math.min(180, Math.round(Number(input?.angleDeg ?? 18)))),
    glowOnHover: input?.glowOnHover !== false,
  };
}

export function normalizePin3d(input?: Partial<Pin3dConfig>): Pin3dConfig {
  const allowedThemes: Pin3dCardTheme[] = [
    'obsidian',
    'slate',
    'midnight',
    'emerald',
    'amber',
    'light',
  ];
  const theme =
    input?.theme && allowedThemes.includes(input.theme) ? input.theme : 'obsidian';
  const align =
    input?.align === 'left' || input?.align === 'right' || input?.align === 'center'
      ? input.align
      : 'center';

  return {
    pinLabel: String(input?.pinLabel ?? 'verselio.studio'),
    href: String(input?.href ?? 'https://verselio.studio'),
    openInNewTab: input?.openInNewTab !== false,
    title: String(input?.title ?? 'Interactive 3D Perspective Card'),
    description: String(
      input?.description ?? 'Hover to tilt the surface into 3D space while elevating the beacon pin.'
    ),
    imageUrl: String(input?.imageUrl ?? ''),
    metricLabel: String(input?.metricLabel ?? 'Latency'),
    metricValue: String(input?.metricValue ?? '12 ms'),
    accentColor: sanitizeCssColor(input?.accentColor, '#38bdf8'),
    theme,
    tiltAngleDeg: Math.max(20, Math.min(55, Math.round(Number(input?.tiltAngleDeg) || 40))),
    showPulseRings: input?.showPulseRings !== false,
    align,
  };
}

export const DISINTEGRATING_PARTICLE_STYLES: Array<{
  id: DisintegratingParticleStyle;
  label: string;
  description: string;
}> = [
  { id: 'lights', label: 'Luminous Lights & Bokeh', description: 'Glowing additive orbs & luminous light flares' },
  { id: 'waves', label: 'Liquid Waves', description: 'Rippling sine-wave strips & fluid horizontal undulation' },
  { id: 'dust', label: 'Fine Dust / Sand', description: 'Organic micro-grain sand drift' },
  { id: 'sparks', label: 'Electric Sparks', description: 'Streaking luminous ember trails & sparks' },
  { id: 'shards', label: 'Prism Shards', description: 'Rotating angular crystalline glass triangles' },
  { id: 'pixels', label: 'Cyber Pixels', description: 'Crisp quantized digital mosaic blocks' },
  { id: 'vortex', label: 'Vortex Swirl', description: 'Orbital spiral galaxy particle dispersion' },
  { id: 'plasma-rings', label: 'Plasma Rings', description: 'Expanding hollow energy halo rings' },
];

export const DISINTEGRATING_TRANSITION_STYLES: Array<{
  id: DisintegratingTransitionStyle;
  label: string;
}> = [
  { id: 'dissolve-burst', label: 'Dissolve Burst' },
  { id: 'radial-wave', label: 'Radial Wave Ripple' },
  { id: 'directional-sweep', label: 'Directional Wind Sweep' },
  { id: 'zoom-shatter', label: 'Depth Zoom Shatter' },
  { id: 'glitch-slice', label: 'Glitch Scanline Slice' },
  { id: 'curtain-vaporize', label: 'Curtain Vaporize' },
  { id: 'spiral-reassemble', label: 'Spiral Reassemble' },
  { id: 'light-bloom', label: 'Luminous Light Bloom' },
];

export function normalizeDisintegratingGallery(
  input?: Partial<DisintegratingGalleryConfig>
): DisintegratingGalleryConfig {
  const mode =
    input?.mode === 'scroll-strip' || input?.mode === 'click-shatter' || input?.mode === 'edge-dissolve'
      ? input.mode
      : 'edge-dissolve';
  const allowedPStyles = new Set<DisintegratingParticleStyle>(
    DISINTEGRATING_PARTICLE_STYLES.map((s) => s.id)
  );
  const particleStyle: DisintegratingParticleStyle =
    input?.particleStyle && allowedPStyles.has(input.particleStyle)
      ? input.particleStyle
      : 'lights';

  const allowedTStyles = new Set<DisintegratingTransitionStyle>(
    DISINTEGRATING_TRANSITION_STYLES.map((s) => s.id)
  );
  const transitionStyle: DisintegratingTransitionStyle =
    input?.transitionStyle && allowedTStyles.has(input.transitionStyle)
      ? input.transitionStyle
      : 'radial-wave';

  const direction = input?.direction === 'right' ? 'right' : 'left';
  const rawItems = Array.isArray(input?.items) ? input.items : [];
  const items: DisintegratingGalleryItem[] = rawItems.map((it, idx) => ({
    id: String(it.id || `dg-${idx + 1}`),
    url: String(it.url || '').trim(),
    title: String(it.title || `Frame ${idx + 1}`),
    subtitle: String(it.subtitle || ''),
    alt: String(it.alt || it.title || `Gallery frame ${idx + 1}`),
  }));

  return {
    heading: String(input?.heading ?? 'Disintegrating Visual Stream'),
    subtitle: String(
      input?.subtitle ?? 'Images dissolve into luminous particles, waves, and shards along viewport edges.'
    ),
    items,
    mode,
    particleStyle,
    transitionStyle,
    particleSize: Math.max(3, Math.min(14, Math.round(Number(input?.particleSize) || 6))),
    scatterSpread: Math.max(20, Math.min(160, Math.round(Number(input?.scatterSpread) || 72))),
    edgeThresholdPct: Math.max(10, Math.min(40, Math.round(Number(input?.edgeThresholdPct) || 24))),
    speed: Math.max(0.25, Math.min(3, Number(input?.speed) || 1)),
    direction,
    heightPx: Math.max(260, Math.min(620, Math.round(Number(input?.heightPx) || 380))),
    cardWidthPx: Math.max(200, Math.min(440, Math.round(Number(input?.cardWidthPx) || 290))),
    gapPx: Math.max(12, Math.min(48, Math.round(Number(input?.gapPx) || 24))),
    bgColor: sanitizeCssColor(input?.bgColor, '#050814'),
    accentColor: sanitizeCssColor(input?.accentColor, '#38bdf8'),
    secondaryColor: sanitizeCssColor(input?.secondaryColor, '#a855f7'),
    glowIntensity: Math.max(0, Math.min(100, Math.round(Number(input?.glowIntensity ?? 65)))),
    waveFrequency: Math.max(1, Math.min(12, Math.round(Number(input?.waveFrequency ?? 4)))),
    showCaptions: input?.showCaptions !== false,
    pauseOnHover: input?.pauseOnHover !== false,
  };
}

export function normalizeHeroParallax(input?: Partial<HeroParallaxConfig>): HeroParallaxConfig {
  return {
    enabled: Boolean(input?.enabled),
    intensity: Math.max(5, Math.min(50, Math.round(Number(input?.intensity) || 24))),
    direction: input?.direction === 'down' ? 'down' : 'up',
    scale: Math.max(1.04, Math.min(1.3, Number(input?.scale) || 1.12)),
  };
}

// ============================================================================
// Upgraded Animator Studio Pure Helpers (Paths, Draw Path, Raster, Align)
// ============================================================================

export const ANIMATOR_PATH_PRESETS: Array<{ id: string; label: string; d: string; width: number; height: number }> = [
  {
    id: 'sine-wave',
    label: 'Harmonic Wave',
    d: 'M 4 40 C 34 4, 66 76, 96 40 C 126 4, 158 76, 188 40',
    width: 192,
    height: 80,
  },
  {
    id: 'signature-loop',
    label: 'Signature Ribbon',
    d: 'M 10 64 C 44 6, 98 6, 94 42 C 90 78, 36 74, 52 38 C 68 4, 134 10, 178 52',
    width: 190,
    height: 80,
  },
  {
    id: 'orbit-arc',
    label: 'Orbital Arc',
    d: 'M 12 58 A 82 40 0 1 1 174 58',
    width: 186,
    height: 80,
  },
  {
    id: 'infinity',
    label: 'Infinity Loop',
    d: 'M 46 40 C 46 16, 14 16, 14 40 C 14 64, 46 64, 92 40 C 138 16, 170 16, 170 40 C 170 64, 138 64, 92 40 Z',
    width: 184,
    height: 80,
  },
  {
    id: 'pulse-line',
    label: 'Heartbeat Pulse',
    d: 'M 4 44 L 46 44 L 60 12 L 78 72 L 96 24 L 110 44 L 180 44',
    width: 184,
    height: 80,
  },
  {
    id: 'bolt',
    label: 'Kinetic Bolt',
    d: 'M 64 4 L 20 46 L 54 46 L 38 86 L 94 38 L 58 38 Z',
    width: 108,
    height: 90,
  },
];

export function sanitizeSvgPathData(raw: string | undefined): string {
  const s = String(raw || '').trim();
  if (!s) return ANIMATOR_PATH_PRESETS[0].d;
  // Allow strictly valid SVG path command characters & numbers
  const cleaned = s.replace(/[^MLHVCSQTAZmlhvcsqtaz0-9.,\s+-]/g, '');
  return cleaned || ANIMATOR_PATH_PRESETS[0].d;
}

export function normalizeAnimDrawPath(input?: Partial<AnimDrawPathConfig>): AnimDrawPathConfig {
  const mode =
    input?.mode === 'draw-loop' || input?.mode === 'reverse' || input?.mode === 'draw-in'
      ? input.mode
      : 'draw-loop';
  const lineCap =
    input?.lineCap === 'square' || input?.lineCap === 'butt' || input?.lineCap === 'round'
      ? input.lineCap
      : 'round';
  return {
    enabled: Boolean(input?.enabled),
    mode,
    strokeWidth: Math.max(1, Math.min(14, Number(input?.strokeWidth) || 3)),
    dashLength: Math.max(120, Math.min(2000, Math.round(Number(input?.dashLength) || 460))),
    lineCap,
  };
}

export function normalizeAnimRasterEffects(
  input?: Partial<AnimRasterEffects>
): AnimRasterEffects {
  return {
    blurPx: Math.max(0, Math.min(16, Number(input?.blurPx) || 0)),
    dropShadowX: Math.max(-20, Math.min(20, Math.round(Number(input?.dropShadowX) || 0))),
    dropShadowY: Math.max(-20, Math.min(20, Math.round(Number(input?.dropShadowY) || 0))),
    dropShadowBlur: Math.max(0, Math.min(24, Math.round(Number(input?.dropShadowBlur) || 0))),
    dropShadowColor: sanitizeCssColor(input?.dropShadowColor, '#0f172a'),
    brightness: Math.max(50, Math.min(180, Math.round(Number(input?.brightness ?? 100)))),
    contrast: Math.max(50, Math.min(180, Math.round(Number(input?.contrast ?? 100)))),
    saturate: Math.max(0, Math.min(220, Math.round(Number(input?.saturate ?? 100)))),
    hueRotateDeg: Math.max(0, Math.min(360, Math.round(Number(input?.hueRotateDeg) || 0))),
    glowPx: Math.max(0, Math.min(24, Math.round(Number(input?.glowPx) || 0))),
    glowColor: sanitizeCssColor(input?.glowColor, '#38bdf8'),
  };
}

export function buildAnimRasterCssFilter(fx?: Partial<AnimRasterEffects>): string {
  if (!fx) return 'none';
  const r = normalizeAnimRasterEffects(fx);
  const parts: string[] = [];
  if (r.blurPx > 0) parts.push(`blur(${r.blurPx}px)`);
  if (r.brightness !== 100) parts.push(`brightness(${r.brightness}%)`);
  if (r.contrast !== 100) parts.push(`contrast(${r.contrast}%)`);
  if (r.saturate !== 100) parts.push(`saturate(${r.saturate}%)`);
  if (r.hueRotateDeg !== 0) parts.push(`hue-rotate(${r.hueRotateDeg}deg)`);
  if (r.dropShadowBlur > 0 || r.dropShadowX !== 0 || r.dropShadowY !== 0) {
    parts.push(`drop-shadow(${r.dropShadowX}px ${r.dropShadowY}px ${r.dropShadowBlur}px ${r.dropShadowColor})`);
  }
  if (r.glowPx > 0) {
    parts.push(`drop-shadow(0 0 ${r.glowPx}px ${r.glowColor})`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export type AnimatorAlignAction =
  | 'left'
  | 'center-h'
  | 'right'
  | 'top'
  | 'center-v'
  | 'bottom'
  | 'center-both';

export function computeAlignedCoords(
  action: AnimatorAlignAction,
  layer: Pick<AnimLayer, 'width' | 'height'>,
  stageWidth: number,
  stageHeight: number,
  current: Pick<AnimKeyframe, 'x' | 'y'>,
  padding = 20
): { x: number; y: number } {
  let x = current.x;
  let y = current.y;
  const cx = Math.round((stageWidth - layer.width) / 2);
  const cy = Math.round((stageHeight - layer.height) / 2);
  if (action === 'left') x = padding;
  if (action === 'center-h' || action === 'center-both') x = cx;
  if (action === 'right') x = Math.max(padding, Math.round(stageWidth - layer.width - padding));
  if (action === 'top') y = padding;
  if (action === 'center-v' || action === 'center-both') y = cy;
  if (action === 'bottom') y = Math.max(padding, Math.round(stageHeight - layer.height - padding));
  return { x, y };
}

export interface AnimPathPoint {
  x: number;
  y: number;
}

/**
 * Converts an array of user-drawn anchor points into a clean SVG path `d` string.
 * Supports smooth Catmull-Rom cubic Bézier curves or crisp straight segments,
 * as well as open paths and closed shapes.
 */
export function buildVectorPathFromPoints(
  points: AnimPathPoint[],
  closed = false,
  smooth = true,
  tension = 0.5
): string {
  if (!Array.isArray(points) || points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  }
  const n = points.length;
  if (!smooth || n === 2) {
    const segs = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    return closed && n >= 3 ? `${segs} Z` : segs;
  }

  const getPt = (idx: number): AnimPathPoint => {
    if (closed) return points[((idx % n) + n) % n];
    return points[Math.max(0, Math.min(n - 1, idx))];
  };

  const count = closed ? n : n - 1;
  const parts: string[] = [`M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`];
  const k = tension / 3;
  for (let i = 0; i < count; i++) {
    const p0 = getPt(i - 1);
    const p1 = getPt(i);
    const p2 = getPt(i + 1);
    const p3 = getPt(i + 2);
    const cp1x = p1.x + (p2.x - p0.x) * k;
    const cp1y = p1.y + (p2.y - p0.y) * k;
    const cp2x = p2.x - (p3.x - p1.x) * k;
    const cp2y = p2.y - (p3.y - p1.y) * k;
    parts.push(
      `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)} ${cp2x.toFixed(1)} ${cp2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
    );
  }
  if (closed) parts.push('Z');
  return parts.join(' ');
}

/**
 * Computes bounding box and normalized local points (relative to minX/minY)
 * for a mouse-drawn vector path so it integrates cleanly with stage coordinates.
 */
export function computePathBounds(points: AnimPathPoint[]): {
  minX: number;
  minY: number;
  width: number;
  height: number;
  localPoints: AnimPathPoint[];
} {
  if (!points.length) {
    return { minX: 0, minY: 0, width: 100, height: 100, localPoints: [] };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const width = Math.max(24, Math.round(maxX - minX));
  const height = Math.max(24, Math.round(maxY - minY));
  const localPoints = points.map((p) => ({
    x: Number((p.x - minX).toFixed(1)),
    y: Number((p.y - minY).toFixed(1)),
  }));
  return {
    minX: Math.round(minX),
    minY: Math.round(minY),
    width,
    height,
    localPoints,
  };
}

/**
 * Evaluates a position and tangent angle (in degrees) at progress t in [0, 1]
 * along a vector path defined by anchor points (Catmull-Rom cubic or polyline).
 */
export function samplePointOnPathPoints(
  points: AnimPathPoint[],
  tInput: number,
  closed = false,
  smooth = true,
  tension = 0.5
): { x: number; y: number; angleDeg: number } {
  if (!points.length) return { x: 0, y: 0, angleDeg: 0 };
  if (points.length === 1) return { x: points[0].x, y: points[0].y, angleDeg: 0 };
  const t = Math.max(0, Math.min(1, tInput));
  const n = points.length;
  const segCount = closed && n >= 3 ? n : n - 1;
  const getPt = (idx: number): AnimPathPoint => {
    if (closed && n >= 3) return points[((idx % n) + n) % n];
    return points[Math.max(0, Math.min(n - 1, idx))];
  };

  // Approximate arc-length parameterization across segments for constant speed
  const samplesPerSeg = 12;
  const lut: Array<{ x: number; y: number; dx: number; dy: number; dist: number }> = [];
  const k = tension / 3;
  let totalDist = 0;

  const evalSeg = (i: number, u: number): { x: number; y: number; dx: number; dy: number } => {
    const p1 = getPt(i);
    const p2 = getPt(i + 1);
    if (!smooth || n === 2) {
      return {
        x: p1.x + (p2.x - p1.x) * u,
        y: p1.y + (p2.y - p1.y) * u,
        dx: p2.x - p1.x,
        dy: p2.y - p1.y,
      };
    }
    const p0 = getPt(i - 1);
    const p3 = getPt(i + 2);
    const c1x = p1.x + (p2.x - p0.x) * k;
    const c1y = p1.y + (p2.y - p0.y) * k;
    const c2x = p2.x - (p3.x - p1.x) * k;
    const c2y = p2.y - (p3.y - p1.y) * k;
    const mt = 1 - u;
    const mt2 = mt * mt;
    const u2 = u * u;
    const x = mt2 * mt * p1.x + 3 * mt2 * u * c1x + 3 * mt * u2 * c2x + u2 * u * p2.x;
    const y = mt2 * mt * p1.y + 3 * mt2 * u * c1y + 3 * mt * u2 * c2y + u2 * u * p2.y;
    const dx =
      3 * mt2 * (c1x - p1.x) +
      6 * mt * u * (c2x - c1x) +
      3 * u2 * (p2.x - c2x);
    const dy =
      3 * mt2 * (c1y - p1.y) +
      6 * mt * u * (c2y - c1y) +
      3 * u2 * (p2.y - c2y);
    return { x, y, dx, dy };
  };

  for (let s = 0; s < segCount; s++) {
    const startStep = s === 0 ? 0 : 1;
    for (let step = startStep; step <= samplesPerSeg; step++) {
      const u = step / samplesPerSeg;
      const pt = evalSeg(s, u);
      if (lut.length > 0) {
        const prev = lut[lut.length - 1];
        totalDist += Math.hypot(pt.x - prev.x, pt.y - prev.y);
      }
      lut.push({ ...pt, dist: totalDist });
    }
  }

  if (totalDist <= 0.0001 || lut.length === 1) {
    return { x: lut[0].x, y: lut[0].y, angleDeg: 0 };
  }
  const targetDist = t * totalDist;
  for (let i = 1; i < lut.length; i++) {
    if (lut[i].dist >= targetDist || i === lut.length - 1) {
      const a = lut[i - 1];
      const b = lut[i];
      const span = Math.max(0.0001, b.dist - a.dist);
      const ratio = Math.max(0, Math.min(1, (targetDist - a.dist) / span));
      const x = a.x + (b.x - a.x) * ratio;
      const y = a.y + (b.y - a.y) * ratio;
      const dx = a.dx + (b.dx - a.dx) * ratio;
      const dy = a.dy + (b.dy - a.dy) * ratio;
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      return { x, y, angleDeg };
    }
  }
  const last = lut[lut.length - 1];
  return { x: last.x, y: last.y, angleDeg: (Math.atan2(last.dy, last.dx) * 180) / Math.PI };
}

function safeInlineJsonForBg(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/<\/script/gi, '<\\/script');
}

export function buildBackgroundBlockStyleVars(cfg: BackgroundBlockConfig): string {
  const durSec = Number((12 / Math.max(0.25, cfg.animationSpeed)).toFixed(2));
  return [
    `--vsl-bg-base:${cfg.baseColor}`,
    `--vsl-bg-c1:${cfg.primaryColor}`,
    `--vsl-bg-c2:${cfg.secondaryColor}`,
    `--vsl-bg-c3:${cfg.tertiaryColor}`,
    `--vsl-bg-scale:${cfg.patternScale}px`,
    `--vsl-bg-pop:${cfg.patternOpacity}`,
    `--vsl-bg-scrim:${cfg.overlayOpacity}`,
    `--vsl-bg-h:${cfg.heightPx}px`,
    `--vsl-bg-rad:${cfg.borderRadiusPx}px`,
    `--vsl-bg-ink:${cfg.textColor}`,
    `--vsl-bg-dur:${durSec}s`,
  ].join(';');
}

export function renderBackgroundGeneratorLayerHtml(
  rawCfg: Partial<BackgroundBlockConfig> | undefined,
  safeId: string,
  mapUrl: (url: string) => string = (u) => u
): { layerHtml: string; scrimHtml: string; cfg: BackgroundBlockConfig } {
  const cfg = normalizeBackgroundBlock(rawCfg);
  let layerHtml = '';
  if (isAnimatedGradientVariant(cfg.variant)) {
    layerHtml = renderAnimatedGradientLayerHtml(
      {
        ...cfg.animatedGradient,
        enabled: true,
        mode: cfg.variant,
        speed: cfg.animatedGradient?.speed ?? cfg.animationSpeed,
      },
      `${safeId}-ag`,
      cfg.animated
    );
  } else if (cfg.variant === 'video') {
    const safeVid = cfg.videoUrl ? escapeHtml(mapUrl(cfg.videoUrl)) : '';
    const safePoster = cfg.videoPosterUrl ? escapeHtml(mapUrl(cfg.videoPosterUrl)) : '';
    layerHtml = safeVid
      ? `<video class="vsl-bg-video" src="${safeVid}"${safePoster ? ` poster="${safePoster}"` : ''} autoplay playsinline${cfg.videoMuted ? ' muted' : ''}${cfg.videoLoop ? ' loop' : ''} preload="metadata"></video>`
      : `<div class="vsl-bg-layer vsl-bg-video-fallback" aria-hidden="true"></div>`;
  } else if (
    cfg.variant === 'dot-distortion-shader' ||
    cfg.variant === 'ribbon-gradient-shader' ||
    cfg.variant === 'line-gradient-shader'
  ) {
    const shaderPayload = safeInlineJsonForBg({
      variant: cfg.variant,
      animated: cfg.animated,
      speed: cfg.animationSpeed,
      interactive: cfg.interactive,
      base: cfg.baseColor,
      c1: cfg.primaryColor,
      c2: cfg.secondaryColor,
      c3: cfg.tertiaryColor,
      scale: cfg.patternScale,
      opacity: cfg.patternOpacity,
    });
    layerHtml = `<div class="vsl-bg-layer vsl-bg-fallback-${escapeHtml(cfg.variant)}" aria-hidden="true"></div><canvas class="vsl-bg-canvas" data-vsl-bg-canvas="true" aria-hidden="true"></canvas><script type="application/json" class="vsl-bg-shader-cfg">${shaderPayload}</script>`;
  } else if (cfg.variant === 'spotlight-shader') {
    layerHtml = `<div class="vsl-bg-layer vsl-bg-spotlight" aria-hidden="true"><span class="vsl-bg-spot-cone"></span><span class="vsl-bg-spot-orb"></span></div>`;
  } else if (cfg.variant === 'ripple-boxes') {
    const cells = Array.from({ length: 72 }, (_, i) => `<span class="vsl-bg-rbox" data-rbox="${i}"></span>`).join('');
    layerHtml = `<div class="vsl-bg-layer vsl-bg-ripple-grid" data-vsl-bg-ripple-grid="true" aria-hidden="true">${cells}</div>`;
  } else if (cfg.variant === 'noise-grid') {
    layerHtml = `<div class="vsl-bg-layer vsl-bg-pat-grid" aria-hidden="true"></div><svg class="vsl-bg-noise-svg" aria-hidden="true"><filter id="${safeId}-nf"><feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#${safeId}-nf)" opacity="0.24"/></svg>`;
  } else if (cfg.variant === 'solid-color' || cfg.variant === 'blank') {
    layerHtml = '';
  } else {
    layerHtml = `<div class="vsl-bg-layer vsl-bg-pat-${escapeHtml(cfg.variant)}" aria-hidden="true"></div>`;
  }

  const scrimHtml =
    cfg.overlayOpacity > 0 && cfg.variant !== 'blank'
      ? `<div class="vsl-bg-scrim" aria-hidden="true"></div>`
      : '';

  return { layerHtml, scrimHtml, cfg };
}
