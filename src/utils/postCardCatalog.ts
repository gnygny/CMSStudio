import type {
  PostCard3DEffect,
  PostCardAnimation,
  PostCardBorderRadius,
  PostCardBorderWidth,
  PostCardCategory,
  PostCardDesignConfig,
  PostCardImageShape,
  PostCardLayout,
  PostCardSeparatorStyle,
  PostCardShadowDepth,
  PostCardShadowOrientation,
  PostCardSize,
  PostCardSurfaceStyle,
  PostCardTemplate,
  PostCardTitleStyle,
} from '../types/cms';
import { DEFAULT_POST_CARD_DESIGN } from './postCardDesign';

const SEED_ISO = '2026-12-13T00:00:00.000Z';

function makePreset(
  id: string,
  name: string,
  category: PostCardCategory,
  summary: string,
  overrides: Partial<PostCardDesignConfig>
): PostCardTemplate {
  return {
    id,
    name,
    category,
    summary,
    builtIn: true,
    createdAt: SEED_ISO,
    updatedAt: SEED_ISO,
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      size: 'standard',
      imageShape: 'rect',
      imageRing: false,
      animation: 'none',
      flipTrigger: 'hover',
      useCustomColors: false,
      titleStyle: 'sans',
      titleAlign: 'left',
      paddingScale: 'normal',
      ...overrides,
      preset: id,
    },
  };
}

/**
 * 50 distinct, customizable Post Card templates spanning:
 * - Diagonal & slanted splits (inspired by alternating editorial & podcast cards)
 * - 3D Flip-Flop cards (horizontal Y-axis & vertical X-axis double-sided reveals)
 * - Circular & geometric photo shapes (circle, arch, hexagon, diamond, blob, squircle, pill)
 * - Full-bleed numbered covers & knockout floating panels
 * - Material avatar, compact thumbnail teaser, catalog & split-color panels
 * - Mirror reflections, 3D depth parallax, Polaroid prints & brutalist editions
 */
export const BUILT_IN_POST_CARD_TEMPLATES: PostCardTemplate[] = [
  // ── GROUP A: Diagonal & Slanted Splits (1–7) ──────────────────────────────
  makePreset(
    'diagonal-emerald-split',
    'Slanted Editorial Split',
    'diagonal',
    'Alternating left/right diagonal photo slice with emerald accent bar and crisp white body',
    {
      layout: 'diagonal-split',
      size: 'wide-banner',
      imageShape: 'diagonal-left',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#ffffff',
      textColor: '#1e293b',
      accentColor: '#10b981',
      borderColor: '#e2e8f0',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'medium',
      shadowOrientation: 'bottom',
      imageHover: 'zoom',
      separatorStyle: 'accent-bar',
      titleStyle: 'sans',
    }
  ),
  makePreset(
    'midnight-podcast-slice',
    'Midnight Podcast Slice',
    'diagonal',
    'Deep obsidian slate card with slanted side photograph and electric blue rule',
    {
      layout: 'diagonal-dark',
      size: 'wide-banner',
      imageShape: 'diagonal-right',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#0f172a',
      bgGradientTo: '#1e293b',
      textColor: '#f8fafc',
      accentColor: '#3b82f6',
      borderColor: '#1e293b',
      borderRadius: 'rounded',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      shadowOrientation: 'bottom',
      imageHover: 'zoom',
      separatorStyle: 'accent-bar',
      titleStyle: 'sans',
    }
  ),
  makePreset(
    'crimson-cinema-slice',
    'Crimson Cinema Slice',
    'diagonal',
    'Noir burgundy-tinted diagonal split with bold crimson divider bar and high-contrast type',
    {
      layout: 'diagonal-dark',
      size: 'wide-banner',
      imageShape: 'diagonal-left',
      animation: 'glow-pulse',
      useCustomColors: true,
      bgColor: '#141118',
      bgGradientTo: '#26141c',
      textColor: '#fef2f2',
      accentColor: '#ef4444',
      borderColor: '#3f1d28',
      borderRadius: 'rounded',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      shadowOrientation: 'bottom-right',
      shadowTint: 'accent',
      imageHover: 'pan',
      separatorStyle: 'accent-bar',
      titleStyle: 'condensed',
    }
  ),
  makePreset(
    'amber-studio-diagonal',
    'Amber Studio Diagonal',
    'diagonal',
    'Warm charcoal diagonal feature card accented in golden amber',
    {
      layout: 'diagonal-dark',
      size: 'featured',
      imageShape: 'diagonal-right',
      animation: 'curtain-wipe',
      useCustomColors: true,
      bgColor: '#1c1917',
      bgGradientTo: '#292524',
      textColor: '#fafaf9',
      accentColor: '#f59e0b',
      borderColor: '#44403c',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'medium',
      shadowOrientation: 'bottom',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'botanical-wedge-split',
    'Botanical Wedge Split',
    'diagonal',
    'Organic sage-cream diagonal card with forest green rule and gentle zoom',
    {
      layout: 'diagonal-split',
      size: 'wide-banner',
      imageShape: 'diagonal-left',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#f3f7f2',
      textColor: '#1a2e1f',
      accentColor: '#15803d',
      borderColor: '#cde0cd',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'tinted',
      shadowDepth: 'soft',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'solaris-gradient-slash',
    'Solaris Gradient Slash',
    'diagonal',
    'Deep indigo-to-violet gradient diagonal card with bright sky accent',
    {
      layout: 'diagonal-dark',
      size: 'wide-banner',
      imageShape: 'diagonal-right',
      animation: 'zoom-card',
      useCustomColors: true,
      bgColor: '#1e1b4b',
      bgGradientTo: '#3b0764',
      textColor: '#eef2ff',
      accentColor: '#38bdf8',
      borderColor: '#4338ca',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      shadowTint: 'accent',
      titleStyle: 'sans',
    }
  ),
  makePreset(
    'swiss-monochrome-slash',
    'Swiss Monochrome Slash',
    'diagonal',
    'Sharp 0px corners, stark black-and-white diagonal cut with grayscale-to-color hover',
    {
      layout: 'diagonal-split',
      size: 'wide-banner',
      imageShape: 'diagonal-left',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#ffffff',
      textColor: '#09090b',
      accentColor: '#09090b',
      borderColor: '#09090b',
      borderRadius: 'square',
      borderWidth: 'medium',
      surfaceStyle: 'outlined',
      shadowDepth: 'hard-offset',
      shadowOrientation: 'bottom-right',
      imageHover: 'color-reveal',
      titleStyle: 'condensed',
    }
  ),

  // ── GROUP B: 3D Flip-Flop Cards (8–15) ────────────────────────────────────
  makePreset(
    'horizon-flip-flop-x',
    'Horizon 3D Flip-Flop',
    'flip-flop',
    'Smooth 180° horizontal Y-axis flip revealing full excerpt, tags, and action bar on back',
    {
      layout: 'overlay',
      size: 'standard',
      imageShape: 'rounded',
      animation: 'flip-flop-x',
      flipTrigger: 'hover',
      useCustomColors: true,
      bgColor: '#0f172a',
      bgGradientTo: '#1d4ed8',
      textColor: '#f8fafc',
      accentColor: '#60a5fa',
      borderColor: '#334155',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      imageAspect: '4/3',
      titleStyle: 'sans',
    }
  ),
  makePreset(
    'origami-flip-flop-y',
    'Origami Vertical Flip',
    'flip-flop',
    'Vertical X-axis 180° somersault flip with warm ivory front and terracotta back face',
    {
      layout: 'vertical',
      size: 'standard',
      imageShape: 'rounded',
      animation: 'flip-flop-y',
      flipTrigger: 'hover',
      useCustomColors: true,
      bgColor: '#fdf8f3',
      bgGradientTo: '#9a3412',
      textColor: '#292524',
      accentColor: '#ea580c',
      borderColor: '#fed7aa',
      borderRadius: 'rounded',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'medium',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'circular-portrait-flip',
    'Circular Portrait Flip-Flop',
    'flip-flop',
    'Centered circular photo on front that flips horizontally into an editorial summary back',
    {
      layout: 'circular-showcase',
      size: 'standard',
      imageShape: 'circle',
      imageRing: true,
      animation: 'flip-flop-x',
      flipTrigger: 'hover',
      useCustomColors: true,
      bgColor: '#ffffff',
      bgGradientTo: '#0f172a',
      textColor: '#0f172a',
      accentColor: '#6366f1',
      borderColor: '#e2e8f0',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'medium',
      titleStyle: 'sans',
      titleAlign: 'center',
    }
  ),
  makePreset(
    'obsidian-gold-flip',
    'Obsidian Gold Flip-Flop',
    'flip-flop',
    'Luxury jet-black and brushed-gold 3D click-or-hover flip card',
    {
      layout: 'overlay',
      size: 'tall-portrait',
      imageShape: 'rect',
      animation: 'flip-flop-x',
      flipTrigger: 'click',
      useCustomColors: true,
      bgColor: '#0a0a0c',
      bgGradientTo: '#1c1917',
      textColor: '#fef9c3',
      accentColor: '#eab308',
      borderColor: '#854d0e',
      borderRadius: 'rounded',
      borderWidth: 'medium',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      shadowTint: 'accent',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'emerald-glass-flip',
    'Emerald Glass Flip',
    'flip-flop',
    'Frosted translucent front surface that flips horizontally to a velvet emerald story card',
    {
      layout: 'magazine-framed',
      size: 'standard',
      imageShape: 'rounded',
      animation: 'flip-flop-x',
      flipTrigger: 'hover',
      useCustomColors: true,
      bgColor: '#ecfdf5',
      bgGradientTo: '#065f46',
      textColor: '#064e3b',
      accentColor: '#10b981',
      borderColor: '#a7f3d0',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'glass',
      shadowDepth: 'medium',
      titleStyle: 'sans',
    }
  ),
  makePreset(
    'archway-vertical-flip',
    'Archway Vertical Flip',
    'flip-flop',
    'Arch-framed photograph flipping vertically into full metadata and reading summary',
    {
      layout: 'circular-showcase',
      size: 'tall-portrait',
      imageShape: 'arch',
      imageRing: true,
      animation: 'flip-flop-y',
      flipTrigger: 'hover',
      useCustomColors: true,
      bgColor: '#faf5ff',
      bgGradientTo: '#4c1d95',
      textColor: '#2e1065',
      accentColor: '#7c3aed',
      borderColor: '#ddd6fe',
      borderRadius: 'pill-top',
      borderWidth: 'thin',
      surfaceStyle: 'tinted',
      shadowDepth: 'soft',
      titleStyle: 'serif',
      titleAlign: 'center',
    }
  ),
  makePreset(
    'brutalist-double-flip',
    'Brutalist Double-Sided',
    'flip-flop',
    'Square 0px thick-bordered poster card with high-impact yellow-and-black horizontal flip',
    {
      layout: 'vertical',
      size: 'standard',
      imageShape: 'rect',
      animation: 'flip-flop-x',
      flipTrigger: 'hover',
      useCustomColors: true,
      bgColor: '#fef08a',
      bgGradientTo: '#111827',
      textColor: '#111827',
      accentColor: '#111827',
      borderColor: '#111827',
      borderRadius: 'square',
      borderWidth: 'thick',
      surfaceStyle: 'outlined',
      shadowDepth: 'hard-offset',
      shadowOrientation: 'bottom-right',
      titleStyle: 'condensed',
    }
  ),
  makePreset(
    'hexagon-tech-flip',
    'Hexagon Studio Flip',
    'flip-flop',
    'Hexagonal cropped cover flipping vertically to a dark monospace dossier back',
    {
      layout: 'circular-showcase',
      size: 'compact',
      imageShape: 'hexagon',
      animation: 'flip-flop-y',
      flipTrigger: 'click',
      useCustomColors: true,
      bgColor: '#0f172a',
      bgGradientTo: '#020617',
      textColor: '#e2e8f0',
      accentColor: '#06b6d4',
      borderColor: '#1e293b',
      borderRadius: 'rounded',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      titleStyle: 'mono',
      titleAlign: 'center',
    }
  ),

  // ── GROUP C: Circular & Geometric Photo Shapes (16–24) ────────────────────
  makePreset(
    'circular-spotlight-portrait',
    'Circular Spotlight',
    'circular-shapes',
    'Large centered circular photograph with crisp accent halo ring and balanced typography',
    {
      layout: 'circular-showcase',
      size: 'standard',
      imageShape: 'circle',
      imageRing: true,
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#ffffff',
      textColor: '#0f172a',
      accentColor: '#2563eb',
      borderColor: '#e2e8f0',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'medium',
      imageAspect: '1/1',
      titleStyle: 'sans',
      titleAlign: 'center',
      paddingScale: 'generous',
    }
  ),
  makePreset(
    'velvet-halo-circle',
    'Velvet Halo Circle',
    'circular-shapes',
    'Deep plum evening card with golden-ringed circular photograph and gentle levitation',
    {
      layout: 'circular-showcase',
      size: 'standard',
      imageShape: 'circle',
      imageRing: true,
      animation: 'float-bob',
      useCustomColors: true,
      bgColor: '#2e1035',
      bgGradientTo: '#1a091f',
      textColor: '#fdf4ff',
      accentColor: '#f59e0b',
      borderColor: '#581c87',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      shadowTint: 'accent',
      imageAspect: '1/1',
      titleStyle: 'serif',
      titleAlign: 'center',
    }
  ),
  makePreset(
    'pastel-mint-circle',
    'Pastel Mint Circle',
    'circular-shapes',
    'Airy soft-mint surface featuring a circular picture, serif headline, and subtle bounce',
    {
      layout: 'circular-showcase',
      size: 'compact',
      imageShape: 'circle',
      imageRing: true,
      animation: 'bounce-pop',
      useCustomColors: true,
      bgColor: '#ecfdf5',
      textColor: '#064e3b',
      accentColor: '#059669',
      borderColor: '#a7f3d0',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'tinted',
      shadowDepth: 'soft',
      imageAspect: '1/1',
      titleStyle: 'serif',
      titleAlign: 'center',
    }
  ),
  makePreset(
    'roman-arch-gallery',
    'Roman Arch Gallery',
    'circular-shapes',
    'Architectural rounded-arch photograph set on warm alabaster linen with double rule',
    {
      layout: 'circular-showcase',
      size: 'tall-portrait',
      imageShape: 'arch',
      imageRing: false,
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#f8f5ef',
      textColor: '#292524',
      accentColor: '#b45309',
      borderColor: '#e7dfd3',
      borderRadius: 'pill-top',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'soft',
      separatorStyle: 'double-rule',
      titleStyle: 'serif',
      titleAlign: 'center',
    }
  ),
  makePreset(
    'honeycomb-hexagon-card',
    'Honeycomb Hexagon',
    'circular-shapes',
    'Precision hexagonal photo mask paired with crisp monospace metadata and subtle glow',
    {
      layout: 'circular-showcase',
      size: 'standard',
      imageShape: 'hexagon',
      animation: 'glow-pulse',
      useCustomColors: true,
      bgColor: '#fffbeb',
      textColor: '#451a03',
      accentColor: '#d97706',
      borderColor: '#fde68a',
      borderRadius: 'rounded',
      borderWidth: 'thin',
      surfaceStyle: 'tinted',
      shadowDepth: 'medium',
      titleStyle: 'mono',
      titleAlign: 'center',
    }
  ),
  makePreset(
    'faceted-diamond-showcase',
    'Faceted Diamond',
    'circular-shapes',
    'Jewel-cut diamond image silhouette inside a deep emerald dark frame',
    {
      layout: 'circular-showcase',
      size: 'standard',
      imageShape: 'diamond',
      animation: 'zoom-card',
      useCustomColors: true,
      bgColor: '#052e2b',
      bgGradientTo: '#022c22',
      textColor: '#ecfdf5',
      accentColor: '#34d399',
      borderColor: '#065f46',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      titleStyle: 'serif',
      titleAlign: 'center',
    }
  ),
  makePreset(
    'organic-blob-studio',
    'Organic Blob Studio',
    'circular-shapes',
    'Sculptural fluid blob image shape with warm coral accent and playful spring hover',
    {
      layout: 'circular-showcase',
      size: 'standard',
      imageShape: 'blob',
      animation: 'swing-tilt',
      useCustomColors: true,
      bgColor: '#fff7ed',
      textColor: '#431407',
      accentColor: '#f97316',
      borderColor: '#fed7aa',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'tinted',
      shadowDepth: 'soft',
      titleStyle: 'sans',
      titleAlign: 'center',
    }
  ),
  makePreset(
    'squircle-soft-touch',
    'Squircle Soft Touch',
    'circular-shapes',
    'Super-elliptical squircle photo with silky elevation and clean Scandinavian balance',
    {
      layout: 'circular-showcase',
      size: 'compact',
      imageShape: 'squircle',
      imageRing: true,
      animation: 'bounce-pop',
      useCustomColors: true,
      bgColor: '#f8fafc',
      textColor: '#0f172a',
      accentColor: '#0ea5e9',
      borderColor: '#e2e8f0',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'medium',
      titleStyle: 'sans',
      titleAlign: 'center',
    }
  ),
  makePreset(
    'capsule-pill-horizon',
    'Capsule Pill Horizon',
    'circular-shapes',
    'Elongated pill-masked photo floating inside a translucent sky-tinted glass card',
    {
      layout: 'vertical',
      size: 'featured',
      imageShape: 'pill',
      animation: 'float-bob',
      useCustomColors: true,
      bgColor: '#f0f9ff',
      textColor: '#0c4a6e',
      accentColor: '#0284c7',
      borderColor: '#bae6fd',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'glass',
      shadowDepth: 'medium',
      shadowTint: 'accent',
      titleStyle: 'sans',
      titleAlign: 'center',
    }
  ),

  // ── GROUP D: Full-Bleed, Numbered & Knockout Panels (25–32) ───────────────
  makePreset(
    'numbered-editorial-cover',
    'Numbered Editorial Cover',
    'covers-knockout',
    'Bold floating index (01, 02) above a thick-framed dark overlay cover with top-right date',
    {
      layout: 'numbered-cover',
      size: 'tall-portrait',
      imageShape: 'rounded',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#111827',
      textColor: '#ffffff',
      accentColor: '#94a3b8',
      borderColor: '#e5e7eb',
      borderRadius: 'soft',
      borderWidth: 'thick',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      imageHover: 'zoom',
      accentOrnament: 'corner-index',
      titleStyle: 'sans',
    }
  ),
  makePreset(
    'knockout-moment-panel',
    'Knockout Moment Panel',
    'covers-knockout',
    'Full-bleed backdrop photo with floating crisp white vertical panel and photo-knockout title',
    {
      layout: 'inset-knockout',
      size: 'featured',
      imageShape: 'rect',
      animation: 'zoom-card',
      useCustomColors: true,
      bgColor: '#ffffff',
      textColor: '#1e293b',
      accentColor: '#0f172a',
      borderColor: '#e2e8f0',
      borderRadius: 'square',
      borderWidth: 'none',
      surfaceStyle: 'paper',
      shadowDepth: 'deep',
      imageHover: 'pan',
      titleStyle: 'knockout',
    }
  ),
  makePreset(
    'oceanic-knockout-poster',
    'Oceanic Knockout Poster',
    'covers-knockout',
    'Deep marine photo framing an inset white typographic block with ocean-wave letter cutout',
    {
      layout: 'inset-knockout',
      size: 'wide-banner',
      imageShape: 'rect',
      animation: 'curtain-wipe',
      useCustomColors: true,
      bgColor: '#ffffff',
      textColor: '#0c4a6e',
      accentColor: '#0284c7',
      borderColor: '#cbd5e1',
      borderRadius: 'subtle',
      borderWidth: 'none',
      surfaceStyle: 'paper',
      shadowDepth: 'deep',
      imageHover: 'zoom',
      titleStyle: 'knockout',
    }
  ),
  makePreset(
    'noir-overlay',
    'Noir Cinema Overlay',
    'covers-knockout',
    'Full-bleed cinematic photography with measured dark contrast scrim and 3D tilt glare',
    {
      layout: 'overlay',
      size: 'standard',
      imageShape: 'rect',
      animation: 'lift-hover',
      borderRadius: 'rounded',
      borderWidth: 'none',
      surfaceStyle: 'dark-contrast',
      effect3d: 'tilt-subtle',
      specularGlare: true,
      shadowDepth: 'deep',
      shadowOrientation: 'bottom',
      imageAspect: '4/3',
      imageHover: 'zoom',
      separatorStyle: 'none',
      accentOrnament: 'corner-index',
    }
  ),
  makePreset(
    'golden-hour-curtain',
    'Golden Hour Slide Reveal',
    'covers-knockout',
    'Editorial full-bleed cover that smoothly slides up the summary tray on hover',
    {
      layout: 'overlay',
      size: 'tall-portrait',
      imageShape: 'rect',
      animation: 'slide-reveal',
      useCustomColors: true,
      bgColor: '#1c1917',
      textColor: '#fffbeb',
      accentColor: '#f59e0b',
      borderRadius: 'soft',
      borderWidth: 'none',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      imageHover: 'zoom',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'framed-archival-cover',
    'Framed Archival Cover',
    'covers-knockout',
    'Numbered editorial cover wrapped in a warm museum-bone mat border with serif typography',
    {
      layout: 'numbered-cover',
      size: 'tall-portrait',
      imageShape: 'rounded',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#1c1917',
      textColor: '#fafaf9',
      accentColor: '#d97706',
      borderColor: '#e7e5e4',
      borderRadius: 'rounded',
      borderWidth: 'thick',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'medium',
      accentOrnament: 'corner-index',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'cobalt-poster-overlay',
    'Cobalt Poster Overlay',
    'covers-knockout',
    'Bold condensed display headline over royal-cobalt tinted cover photography',
    {
      layout: 'overlay',
      size: 'featured',
      imageShape: 'rect',
      animation: 'glow-pulse',
      useCustomColors: true,
      bgColor: '#1e3a8a',
      textColor: '#ffffff',
      accentColor: '#38bdf8',
      borderColor: '#3b82f6',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      shadowTint: 'accent',
      titleStyle: 'condensed',
    }
  ),
  makePreset(
    'velvet-night-portrait',
    'Velvet Night Portrait',
    'covers-knockout',
    'Tall poster-ratio overlay card with ambient crimson glow on hover',
    {
      layout: 'overlay',
      size: 'tall-portrait',
      imageShape: 'rect',
      animation: 'glow-pulse',
      useCustomColors: true,
      bgColor: '#18181b',
      textColor: '#fafafa',
      accentColor: '#f43f5e',
      borderColor: '#3f3f46',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      shadowTint: 'accent',
      titleStyle: 'serif',
    }
  ),

  // ── GROUP E: Material, Teasers, Catalog & Color Panels (33–40) ────────────
  makePreset(
    'material-avatar-standard',
    'Material Avatar Standard',
    'material-catalog',
    'Circular author avatar header above edge-to-edge photography and clean Material footer',
    {
      layout: 'material-avatar',
      size: 'standard',
      imageShape: 'rect',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#ffffff',
      textColor: '#1f2937',
      accentColor: '#0284c7',
      borderColor: '#e5e7eb',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'medium',
      imageHover: 'zoom',
      titleStyle: 'sans',
    }
  ),
  makePreset(
    'compact-teaser-thumb',
    'Compact Teaser Thumb',
    'material-catalog',
    'Crisp Material feed teaser with right-aligned square thumbnail and bottom action row',
    {
      layout: 'teaser-thumb',
      size: 'compact',
      imageShape: 'rounded',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#ffffff',
      textColor: '#111827',
      accentColor: '#4f46e5',
      borderColor: '#e5e7eb',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'soft',
      imageAspect: '1/1',
      titleStyle: 'sans',
      paddingScale: 'tight',
    }
  ),
  makePreset(
    'royal-plum-panel',
    'Royal Plum Feature Panel',
    'material-catalog',
    'Full-width cover photo stacked above a rich imperial-plum content panel with white copy',
    {
      layout: 'color-panel',
      size: 'standard',
      imageShape: 'rect',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#4a306d',
      bgGradientTo: '#352052',
      textColor: '#faf5ff',
      accentColor: '#e9d5ff',
      borderColor: '#5b3c84',
      borderRadius: 'subtle',
      borderWidth: 'none',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      titleStyle: 'sans',
    }
  ),
  makePreset(
    'forest-monograph-panel',
    'Forest Monograph Panel',
    'material-catalog',
    'Editorial photography paired with a deep hunter-green lower panel and gold typography',
    {
      layout: 'color-panel',
      size: 'standard',
      imageShape: 'rect',
      animation: 'curtain-wipe',
      useCustomColors: true,
      bgColor: '#14332a',
      bgGradientTo: '#0c211b',
      textColor: '#ecfdf5',
      accentColor: '#fbbf24',
      borderColor: '#1f4a3d',
      borderRadius: 'rounded',
      borderWidth: 'none',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'medium',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'industrial-catalog-grid',
    'Industrial Catalog Grid',
    'material-catalog',
    'Bold condensed uppercase headings, high-contrast rectangular photography, crisp shadow lift',
    {
      layout: 'minimal-editorial',
      size: 'standard',
      imageShape: 'rect',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#ffffff',
      textColor: '#18181b',
      accentColor: '#eab308',
      borderColor: '#e4e4e7',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'soft',
      imageAspect: '4/3',
      imageHover: 'zoom',
      separatorStyle: 'none',
      titleStyle: 'condensed',
    }
  ),
  makePreset(
    'terracotta-split-panel',
    'Terracotta Split Panel',
    'material-catalog',
    'Warm burnt-sienna lower panel under crisp photography with airy editorial rhythm',
    {
      layout: 'color-panel',
      size: 'standard',
      imageShape: 'rect',
      animation: 'bounce-pop',
      useCustomColors: true,
      bgColor: '#9a3412',
      bgGradientTo: '#7c2d12',
      textColor: '#fff7ed',
      accentColor: '#fed7aa',
      borderColor: '#c2410c',
      borderRadius: 'rounded',
      borderWidth: 'none',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'medium',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'teal-travel-report',
    'Teal Travel Report',
    'material-catalog',
    'Avatar-anchored feature report with deep oceanic teal footer panel',
    {
      layout: 'material-avatar',
      size: 'featured',
      imageShape: 'rect',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#0f3d4c',
      bgGradientTo: '#0b2b36',
      textColor: '#ecfeff',
      accentColor: '#22d3ee',
      borderColor: '#155e75',
      borderRadius: 'rounded',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      titleStyle: 'sans',
    }
  ),
  makePreset(
    'mini-square-digest',
    'Mini Square Digest',
    'material-catalog',
    'Ultra-compact square digest card with right thumbnail and snappy pop animation',
    {
      layout: 'teaser-thumb',
      size: 'mini-square',
      imageShape: 'squircle',
      animation: 'bounce-pop',
      useCustomColors: true,
      bgColor: '#f8fafc',
      textColor: '#0f172a',
      accentColor: '#ec4899',
      borderColor: '#e2e8f0',
      borderRadius: 'rounded',
      borderWidth: 'thin',
      surfaceStyle: 'tinted',
      shadowDepth: 'soft',
      imageAspect: '1/1',
      paddingScale: 'tight',
      excerptLines: 2,
      titleStyle: 'sans',
    }
  ),

  // ── GROUP F: Mirror Reflections, 3D Depth & Artistic Editions (41–50) ─────
  makePreset(
    'obsidian-mirror-showcase',
    'Obsidian Mirror Showcase',
    'reflections-3d',
    'Dark portrait showcase with glossy floor mirror reflection that lifts cleanly on hover',
    {
      layout: 'mirror-reflect',
      size: 'tall-portrait',
      imageShape: 'rect',
      animation: 'mirror-rise',
      useCustomColors: true,
      bgColor: '#07090e',
      bgGradientTo: '#111827',
      textColor: '#f8fafc',
      accentColor: '#38bdf8',
      borderColor: '#1e293b',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      imageAspect: '4/3',
      imageHover: 'zoom',
      titleStyle: 'sans',
    }
  ),
  makePreset(
    'aurora-reflection-gallery',
    'Aurora Reflection Gallery',
    'reflections-3d',
    'Midnight indigo showcase card with glowing emerald-teal mirror reflection beneath',
    {
      layout: 'mirror-reflect',
      size: 'tall-portrait',
      imageShape: 'rounded',
      animation: 'mirror-rise',
      useCustomColors: true,
      bgColor: '#081226',
      bgGradientTo: '#0f2942',
      textColor: '#e0f2fe',
      accentColor: '#2dd4bf',
      borderColor: '#164e63',
      borderRadius: 'rounded',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      shadowDepth: 'deep',
      shadowTint: 'accent',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'polaroid-darkroom-print',
    'Polaroid Darkroom Print',
    'editorial',
    'Classic matte white instant-film photo frame with thick bottom margin and playful tilt',
    {
      layout: 'polaroid-print',
      size: 'compact',
      imageShape: 'rect',
      animation: 'swing-tilt',
      useCustomColors: true,
      bgColor: '#ffffff',
      textColor: '#1c1917',
      accentColor: '#e11d48',
      borderColor: '#e7e5e4',
      borderRadius: 'square',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'deep',
      shadowOrientation: 'bottom-right',
      imageAspect: '1/1',
      titleStyle: 'serif',
      titleAlign: 'center',
    }
  ),
  makePreset(
    'parallax-depth-card',
    '3D Depth Parallax',
    'reflections-3d',
    'Multi-layer Z-axis parallax depth with floating media, headline, and specular glare',
    {
      layout: 'vertical',
      size: 'standard',
      imageShape: 'rounded',
      animation: 'lift-hover',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      effect3d: 'parallax-depth',
      specularGlare: true,
      shadowDepth: 'deep',
      shadowOrientation: 'bottom-right',
      shadowTint: 'accent',
      imageAspect: '16/9',
      imageHover: 'zoom',
      separatorStyle: 'gradient-fade',
      accentOrnament: 'corner-index',
    }
  ),
  makePreset(
    'swiss-editorial',
    'Swiss Editorial Classic',
    'editorial',
    'Crisp hairline border, subtle bottom shadow, hairline media divider, timeless grid balance',
    {
      layout: 'vertical',
      size: 'standard',
      imageShape: 'rect',
      animation: 'none',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      effect3d: 'none',
      specularGlare: false,
      shadowDepth: 'soft',
      shadowOrientation: 'bottom',
      separatorStyle: 'hairline',
      accentOrnament: 'none',
    }
  ),
  makePreset(
    'brutalist-offset',
    'Brutalist Offset Press',
    'editorial',
    'Square 0px corners, thick ink frame, crisp hard-offset shadow and isometric lift',
    {
      layout: 'vertical',
      size: 'standard',
      imageShape: 'rect',
      animation: 'lift-hover',
      borderRadius: 'square',
      borderWidth: 'thick',
      surfaceStyle: 'outlined',
      effect3d: 'isometric-lift',
      specularGlare: false,
      shadowDepth: 'hard-offset',
      shadowOrientation: 'bottom-right',
      shadowTint: 'neutral',
      separatorStyle: 'double-rule',
      accentOrnament: 'corner-index',
      titleStyle: 'condensed',
    }
  ),
  makePreset(
    'glass-horizon',
    'Frosted Glass Horizon',
    'reflections-3d',
    'Horizontal split card with frosted glass surface, soft corners, and floating elevation',
    {
      layout: 'horizontal-left',
      size: 'wide-banner',
      imageShape: 'rounded',
      animation: 'float-bob',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'glass',
      effect3d: 'parallax-float',
      specularGlare: true,
      shadowDepth: 'medium',
      shadowOrientation: 'bottom-left',
      shadowTint: 'accent',
      imageAspect: '4/3',
      separatorStyle: 'accent-bar',
    }
  ),
  makePreset(
    'wide-banner-feature',
    'Wide Banner Feature',
    'editorial',
    'Generous horizontal right-media hero card with accent curtain wipe and deep typography',
    {
      layout: 'horizontal-right',
      size: 'wide-banner',
      imageShape: 'rect',
      animation: 'curtain-wipe',
      useCustomColors: true,
      bgColor: '#ffffff',
      textColor: '#0f172a',
      accentColor: '#2563eb',
      borderColor: '#cbd5e1',
      borderRadius: 'rounded',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      shadowDepth: 'medium',
      paddingScale: 'generous',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'kyoto-washi-editorial',
    'Kyoto Washi Editorial',
    'editorial',
    'Warm hand-pressed paper tint, archival inset frame, monochrome-to-color hover reveal',
    {
      layout: 'magazine-framed',
      size: 'standard',
      imageShape: 'rounded',
      animation: 'lift-hover',
      useCustomColors: true,
      bgColor: '#f6f2ea',
      textColor: '#2c2520',
      accentColor: '#9f1239',
      borderColor: '#dfd7c8',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'tinted',
      shadowDepth: 'soft',
      imageHover: 'color-reveal',
      separatorStyle: 'dashed',
      accentOrnament: 'bottom-bar',
      titleStyle: 'serif',
    }
  ),
  makePreset(
    'cyber-slate-neon-edge',
    'Cyber Slate Neon Edge',
    'reflections-3d',
    'Deep slate-950 studio card with electric cyan hairline glow and monospace headlines',
    {
      layout: 'vertical',
      size: 'standard',
      imageShape: 'rounded',
      animation: 'glow-pulse',
      useCustomColors: true,
      bgColor: '#020617',
      bgGradientTo: '#0f172a',
      textColor: '#e2e8f0',
      accentColor: '#06b6d4',
      borderColor: '#0891b2',
      borderRadius: 'rounded',
      borderWidth: 'thin',
      surfaceStyle: 'dark-contrast',
      effect3d: 'tilt-deep',
      specularGlare: true,
      shadowDepth: 'deep',
      shadowTint: 'accent',
      separatorStyle: 'gradient-fade',
      accentOrnament: 'top-bar',
      titleStyle: 'mono',
    }
  ),
];

export const CARD_CATEGORY_META: Array<{ id: PostCardCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All Cards' },
  { id: 'diagonal', label: 'Diagonal & Slanted' },
  { id: 'flip-flop', label: '3D Flip-Flop' },
  { id: 'circular-shapes', label: 'Circular & Shapes' },
  { id: 'covers-knockout', label: 'Covers & Knockout' },
  { id: 'material-catalog', label: 'Material & Panels' },
  { id: 'reflections-3d', label: 'Mirror & 3D Depth' },
  { id: 'editorial', label: 'Editorial & Print' },
  { id: 'custom', label: 'My Custom Cards' },
];

export interface CuratedCardPalette {
  id: string;
  name: string;
  bgColor: string;
  bgGradientTo?: string;
  textColor: string;
  accentColor: string;
  borderColor: string;
  surfaceStyle: PostCardSurfaceStyle;
}

export const CURATED_CARD_PALETTES: CuratedCardPalette[] = [
  {
    id: 'swiss-paper',
    name: 'Swiss Paper',
    bgColor: '#ffffff',
    textColor: '#0f172a',
    accentColor: '#2563eb',
    borderColor: '#e2e8f0',
    surfaceStyle: 'paper',
  },
  {
    id: 'emerald-editorial',
    name: 'Emerald Editorial',
    bgColor: '#ffffff',
    textColor: '#1e293b',
    accentColor: '#10b981',
    borderColor: '#d1fae5',
    surfaceStyle: 'paper',
  },
  {
    id: 'obsidian-cobalt',
    name: 'Obsidian Cobalt',
    bgColor: '#0f172a',
    bgGradientTo: '#1e293b',
    textColor: '#f8fafc',
    accentColor: '#38bdf8',
    borderColor: '#334155',
    surfaceStyle: 'dark-contrast',
  },
  {
    id: 'crimson-noir',
    name: 'Crimson Noir',
    bgColor: '#141118',
    bgGradientTo: '#2b131d',
    textColor: '#fef2f2',
    accentColor: '#f43f5e',
    borderColor: '#4c1d2d',
    surfaceStyle: 'dark-contrast',
  },
  {
    id: 'royal-plum',
    name: 'Royal Plum',
    bgColor: '#4a306d',
    bgGradientTo: '#2e1a4a',
    textColor: '#faf5ff',
    accentColor: '#e9d5ff',
    borderColor: '#6b469c',
    surfaceStyle: 'dark-contrast',
  },
  {
    id: 'kyoto-washi',
    name: 'Kyoto Washi',
    bgColor: '#f6f2ea',
    textColor: '#292524',
    accentColor: '#b45309',
    borderColor: '#e5dccb',
    surfaceStyle: 'tinted',
  },
  {
    id: 'botanical-sage',
    name: 'Botanical Sage',
    bgColor: '#eef6ef',
    textColor: '#14332a',
    accentColor: '#15803d',
    borderColor: '#c6e2ca',
    surfaceStyle: 'tinted',
  },
  {
    id: 'sunset-terracotta',
    name: 'Terracotta Clay',
    bgColor: '#9a3412',
    bgGradientTo: '#7c2d12',
    textColor: '#fff7ed',
    accentColor: '#fdba74',
    borderColor: '#c2410c',
    surfaceStyle: 'dark-contrast',
  },
  {
    id: 'velvet-gold',
    name: 'Velvet Gold',
    bgColor: '#1c1917',
    bgGradientTo: '#0c0a09',
    textColor: '#fef9c3',
    accentColor: '#eab308',
    borderColor: '#713f12',
    surfaceStyle: 'dark-contrast',
  },
  {
    id: 'arctic-glass',
    name: 'Arctic Glass',
    bgColor: '#f0f9ff',
    textColor: '#0c4a6e',
    accentColor: '#0284c7',
    borderColor: '#bae6fd',
    surfaceStyle: 'glass',
  },
  {
    id: 'brutalist-signal',
    name: 'Brutalist Yellow',
    bgColor: '#fef08a',
    textColor: '#111827',
    accentColor: '#111827',
    borderColor: '#111827',
    surfaceStyle: 'outlined',
  },
  {
    id: 'deep-aurora',
    name: 'Deep Aurora',
    bgColor: '#081226',
    bgGradientTo: '#0f2942',
    textColor: '#ecfeff',
    accentColor: '#2dd4bf',
    borderColor: '#155e75',
    surfaceStyle: 'dark-contrast',
  },
];

const RANDOM_ADJECTIVES = [
  'Solaris',
  'Velvet',
  'Nordic',
  'Kinetic',
  'Prism',
  'Aether',
  'Cinder',
  'Verdant',
  'Cobalt',
  'Lumen',
  'Atelier',
  'Mirage',
  'Kanso',
  'Onyx',
  'Vesper',
  'Tectonic',
];

const RANDOM_NOUNS = [
  'Flip',
  'Halo',
  'Slice',
  'Folio',
  'Monolith',
  'Orbit',
  'Frame',
  'Canvas',
  'Vignette',
  'Plinth',
  'Mosaic',
  'Deck',
];

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

/**
 * Generates a brand-new, visually harmonious random Post Card design & animation (Dice button).
 */
export function randomizePostCardDesign(rng: () => number = Math.random): {
  name: string;
  category: PostCardCategory;
  summary: string;
  config: PostCardDesignConfig;
} {
  const layouts: PostCardLayout[] = [
    'vertical',
    'horizontal-left',
    'horizontal-right',
    'diagonal-split',
    'diagonal-dark',
    'overlay',
    'numbered-cover',
    'inset-knockout',
    'material-avatar',
    'teaser-thumb',
    'color-panel',
    'mirror-reflect',
    'magazine-framed',
    'circular-showcase',
    'polaroid-print',
    'minimal-editorial',
  ];
  const layout = pick(layouts, rng);
  const palette = pick(CURATED_CARD_PALETTES, rng);

  const shapePool: PostCardImageShape[] =
    layout === 'circular-showcase'
      ? ['circle', 'arch', 'hexagon', 'diamond', 'blob', 'squircle', 'pill']
      : layout === 'diagonal-split' || layout === 'diagonal-dark'
        ? ['diagonal-left', 'diagonal-right']
        : ['rect', 'rounded', 'circle', 'arch', 'squircle', 'hexagon', 'blob'];
  const imageShape = pick(shapePool, rng);

  const animations: PostCardAnimation[] = [
    'flip-flop-x',
    'flip-flop-y',
    'lift-hover',
    'float-bob',
    'bounce-pop',
    'slide-reveal',
    'glow-pulse',
    'swing-tilt',
    'zoom-card',
    'curtain-wipe',
    'mirror-rise',
  ];
  const animation: PostCardAnimation =
    layout === 'mirror-reflect' ? 'mirror-rise' : pick(animations, rng);

  const sizes: PostCardSize[] =
    layout === 'diagonal-split' ||
    layout === 'diagonal-dark' ||
    layout === 'horizontal-left' ||
    layout === 'horizontal-right'
      ? ['featured', 'wide-banner']
      : layout === 'teaser-thumb'
        ? ['compact', 'mini-square']
        : ['compact', 'standard', 'featured', 'tall-portrait'];
  const size = pick(sizes, rng);

  const radii: PostCardBorderRadius[] = ['square', 'subtle', 'rounded', 'soft', 'pill-top'];
  const widths: PostCardBorderWidth[] = ['none', 'thin', 'medium', 'thick'];
  const shadows: PostCardShadowDepth[] = ['soft', 'medium', 'deep', 'hard-offset'];
  const orientations: PostCardShadowOrientation[] = [
    'bottom',
    'bottom-right',
    'bottom-left',
    'ambient',
  ];
  const effects3d: PostCard3DEffect[] =
    animation === 'flip-flop-x' || animation === 'flip-flop-y'
      ? ['none']
      : ['none', 'tilt-subtle', 'tilt-deep', 'isometric-lift', 'parallax-float', 'parallax-depth'];
  const separators: PostCardSeparatorStyle[] = [
    'none',
    'hairline',
    'accent-bar',
    'dashed',
    'double-rule',
    'gradient-fade',
    'notched-wave',
  ];
  const titleStyles: PostCardTitleStyle[] =
    layout === 'inset-knockout'
      ? ['knockout']
      : ['sans', 'serif', 'condensed', 'mono'];

  const isFlip = animation === 'flip-flop-x' || animation === 'flip-flop-y';
  const category: PostCardCategory = isFlip
    ? 'flip-flop'
    : layout === 'diagonal-split' || layout === 'diagonal-dark'
      ? 'diagonal'
      : imageShape === 'circle' ||
          imageShape === 'arch' ||
          imageShape === 'hexagon' ||
          imageShape === 'diamond' ||
          imageShape === 'blob'
        ? 'circular-shapes'
        : layout === 'mirror-reflect'
          ? 'reflections-3d'
          : 'custom';

  const config: PostCardDesignConfig = {
    ...DEFAULT_POST_CARD_DESIGN,
    preset: `custom-${Date.now().toString(36)}`,
    layout,
    size,
    imageShape,
    imageRing: imageShape === 'circle' || imageShape === 'arch' || rng() > 0.65,
    animation,
    flipTrigger: rng() > 0.72 ? 'click' : 'hover',
    useCustomColors: true,
    bgColor: palette.bgColor,
    bgGradientTo: palette.bgGradientTo,
    textColor: palette.textColor,
    accentColor: palette.accentColor,
    borderColor: palette.borderColor,
    surfaceStyle: palette.surfaceStyle,
    titleStyle: pick(titleStyles, rng),
    titleAlign: layout === 'circular-showcase' || layout === 'polaroid-print' ? 'center' : rng() > 0.7 ? 'center' : 'left',
    paddingScale: pick(['tight', 'normal', 'generous'] as const, rng),
    borderRadius: pick(radii, rng),
    borderWidth: pick(widths, rng),
    effect3d: pick(effects3d, rng),
    specularGlare: rng() > 0.4,
    shadowDepth: pick(shadows, rng),
    shadowOrientation: pick(orientations, rng),
    shadowTint: rng() > 0.5 ? 'accent' : 'neutral',
    imageAspect: imageShape === 'circle' ? '1/1' : pick(['16/9', '4/3', '3/2', '1/1'] as const, rng),
    imageHover: pick(['zoom', 'color-reveal', 'pan', 'none'] as const, rng),
    separatorStyle: pick(separators, rng),
    accentOrnament: pick(['none', 'top-bar', 'bottom-bar', 'corner-index'] as const, rng),
    showStarVoting: rng() > 0.2,
    showHeartLike: rng() > 0.2,
    showCopyLink: true,
    showTags: rng() > 0.15,
    showDate: true,
    showAuthor: true,
    showReadingTime: true,
    excerptLines: pick([2, 3, 4] as const, rng),
    showFullContent: false,
  };

  const name = `${pick(RANDOM_ADJECTIVES, rng)} ${pick(RANDOM_NOUNS, rng)}`;
  const summary = `${palette.name} palette · ${layout.replace(/-/g, ' ')} · ${imageShape} media · ${animation.replace(/-/g, ' ')}`;

  return { name, category, summary, config };
}

/**
 * Evolves an existing card design by mutating 2–3 visual traits while preserving overall identity.
 */
export function mutatePostCardDesign(
  current: PostCardDesignConfig,
  rng: () => number = Math.random
): PostCardDesignConfig {
  const palette = pick(CURATED_CARD_PALETTES, rng);
  const shapes: PostCardImageShape[] = [
    'rect',
    'rounded',
    'circle',
    'arch',
    'squircle',
    'hexagon',
    'diamond',
    'blob',
    'pill',
  ];
  const animations: PostCardAnimation[] = [
    'flip-flop-x',
    'flip-flop-y',
    'lift-hover',
    'float-bob',
    'bounce-pop',
    'slide-reveal',
    'glow-pulse',
    'swing-tilt',
    'zoom-card',
    'curtain-wipe',
  ];
  return {
    ...current,
    preset: 'custom',
    useCustomColors: true,
    bgColor: palette.bgColor,
    bgGradientTo: palette.bgGradientTo,
    textColor: palette.textColor,
    accentColor: palette.accentColor,
    borderColor: palette.borderColor,
    surfaceStyle: palette.surfaceStyle,
    imageShape: rng() > 0.35 ? pick(shapes, rng) : current.imageShape,
    animation: rng() > 0.3 ? pick(animations, rng) : current.animation,
    borderRadius: pick(['square', 'subtle', 'rounded', 'soft', 'pill-top'] as const, rng),
    titleStyle: pick(['sans', 'serif', 'condensed', 'mono'] as const, rng),
  };
}

/**
 * Pure CRUD & Bulk Group Management Helpers for PostCardTemplate library.
 */
export function getInitialPostCardTemplates(existing?: PostCardTemplate[]): PostCardTemplate[] {
  if (Array.isArray(existing) && existing.length > 0) {
    return existing;
  }
  return BUILT_IN_POST_CARD_TEMPLATES.map((t) => ({
    ...t,
    config: { ...t.config },
  }));
}

export function createCustomCardTemplate(
  templates: PostCardTemplate[],
  input: {
    name: string;
    category?: PostCardCategory;
    summary?: string;
    config: PostCardDesignConfig;
  }
): { templates: PostCardTemplate[]; created: PostCardTemplate } {
  const now = new Date().toISOString();
  const id = `card-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const cleanName = String(input.name || '').trim() || `Custom Card #${templates.length + 1}`;
  const created: PostCardTemplate = {
    id,
    name: cleanName,
    category: input.category || 'custom',
    summary:
      String(input.summary || '').trim() ||
      `${input.config.layout.replace(/-/g, ' ')} · ${input.config.imageShape || 'rect'} media · ${input.config.animation || 'none'}`,
    builtIn: false,
    createdAt: now,
    updatedAt: now,
    config: { ...input.config, preset: id },
  };
  return {
    templates: [created, ...templates],
    created,
  };
}

export function updateCardTemplate(
  templates: PostCardTemplate[],
  id: string,
  patch: Partial<Pick<PostCardTemplate, 'name' | 'category' | 'summary' | 'config'>>
): PostCardTemplate[] {
  const now = new Date().toISOString();
  return templates.map((t) =>
    t.id === id
      ? {
          ...t,
          name: patch.name !== undefined ? String(patch.name).trim() || t.name : t.name,
          category: patch.category ?? t.category,
          summary: patch.summary !== undefined ? String(patch.summary).trim() : t.summary,
          config: patch.config ? { ...patch.config, preset: id } : t.config,
          updatedAt: now,
        }
      : t
  );
}

export function deleteCardTemplates(
  templates: PostCardTemplate[],
  ids: string[]
): PostCardTemplate[] {
  const removeSet = new Set(ids);
  return templates.filter((t) => !removeSet.has(t.id));
}

export function duplicateCardTemplates(
  templates: PostCardTemplate[],
  ids: string[]
): PostCardTemplate[] {
  const idSet = new Set(ids);
  const now = new Date().toISOString();
  const copies: PostCardTemplate[] = [];
  for (const t of templates) {
    if (!idSet.has(t.id)) continue;
    const copyId = `card-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    copies.push({
      ...t,
      id: copyId,
      name: `${t.name} (Copy)`,
      builtIn: false,
      createdAt: now,
      updatedAt: now,
      config: { ...t.config, preset: copyId },
    });
  }
  return [...copies, ...templates];
}

export function restoreBuiltInCardTemplates(
  existing: PostCardTemplate[]
): PostCardTemplate[] {
  const existingIds = new Set(existing.map((t) => t.id));
  const missingBuiltIns = BUILT_IN_POST_CARD_TEMPLATES.filter((b) => !existingIds.has(b.id)).map(
    (b) => ({ ...b, config: { ...b.config } })
  );
  return [...existing, ...missingBuiltIns];
}
