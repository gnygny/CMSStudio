import type {
  CustomPointerBlendMode,
  CustomPointerConfig,
  CustomPointerParticleColorMode,
  CustomPointerParticleEffect,
  CustomPointerParticleTrigger,
  CustomPointerShape,
  CustomPointerTouchMode,
  CustomPointerTrailColorMode,
  CustomPointerTrailFadeCurve,
  CustomPointerTrailShapeMode,
} from '../types/cms';

export interface CustomPointerShapeMeta {
  id: CustomPointerShape;
  label: string;
  description: string;
  /** Normalized hotspot inside 0..1 of the 32x32 shape box */
  hotspotX: number;
  hotspotY: number;
}

export const CUSTOM_POINTER_SHAPES: CustomPointerShapeMeta[] = [
  { id: 'arrow', label: 'Arrow', description: 'Crisp classic arrow — supports transparent fill & outline', hotspotX: 0.14, hotspotY: 0.1 },
  { id: 'circle', label: 'Circle', description: 'Balanced circular disc or translucent orb', hotspotX: 0.5, hotspotY: 0.5 },
  { id: 'ring', label: 'Ring & Dot', description: 'Hollow editorial ring with precision center pinpoint', hotspotX: 0.5, hotspotY: 0.5 },
  { id: 'square', label: 'Square', description: 'Architectural square frame with sharp corners', hotspotX: 0.5, hotspotY: 0.5 },
  { id: 'triangle', label: 'Triangle', description: 'Directional geometric triangle pointer', hotspotX: 0.5, hotspotY: 0.16 },
  { id: 'diamond', label: 'Diamond', description: 'Rotated precision diamond / rhombus', hotspotX: 0.5, hotspotY: 0.5 },
  { id: 'crosshair', label: 'Crosshair', description: 'Technical reticle with open optical center', hotspotX: 0.5, hotspotY: 0.5 },
  { id: 'star', label: '5-Point Star', description: 'Crisp geometric star cursor', hotspotX: 0.5, hotspotY: 0.5 },
  { id: 'hexagon', label: 'Hexagon', description: 'Six-sided technical polygon pointer', hotspotX: 0.5, hotspotY: 0.5 },
  { id: 'chevron', label: 'Chevron', description: 'Minimal angled navigation chevron', hotspotX: 0.5, hotspotY: 0.25 },
];

export type ParticleEffectCategory = 'Celestial' | 'Nature' | 'Energy' | 'Geometric' | 'Playful';

export interface CustomPointerParticleMeta {
  id: Exclude<CustomPointerParticleEffect, 'none'>;
  label: string;
  category: ParticleEffectCategory;
  description: string;
  palette: string[];
}

/** Exactly 20 distinct physics-driven 2D Canvas particle effects */
export const CUSTOM_POINTER_PARTICLE_EFFECTS: CustomPointerParticleMeta[] = [
  { id: 'sparkles', label: 'Sparkle Dust', category: 'Celestial', description: 'Twinkling 4-point star glints drifting outward', palette: ['#f8fafc', '#fde047', '#38bdf8', '#c084fc'] },
  { id: 'confetti', label: 'Confetti Burst', category: 'Playful', description: 'Tumbling colorful celebration ribbons with gravity', palette: ['#f43f5e', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'] },
  { id: 'fireflies', label: 'Firefly Glow', category: 'Nature', description: 'Warm bioluminescent orbs drifting on gentle waves', palette: ['#fef08a', '#facc15', '#a3e635', '#fde047'] },
  { id: 'snowflakes', label: 'Winter Snowflakes', category: 'Nature', description: '6-arm crystalline flakes swaying softly downward', palette: ['#e0f2fe', '#bae6fd', '#ffffff', '#7dd3fc'] },
  { id: 'bubbles', label: 'Soap Bubbles', category: 'Playful', description: 'Iridescent translucent rings with specular glints rising up', palette: ['#38bdf8', '#818cf8', '#f472b6', '#67e8f9'] },
  { id: 'embers', label: 'Rising Embers', category: 'Energy', description: 'Glowing ember sparks ascending with heat turbulence', palette: ['#fb923c', '#f97316', '#ef4444', '#fde047'] },
  { id: 'neon-sparks', label: 'Electric Sparks', category: 'Energy', description: 'High-velocity directional streaks with crisp decay', palette: ['#22d3ee', '#38bdf8', '#a78bfa', '#f472b6'] },
  { id: 'petals', label: 'Sakura Petals', category: 'Nature', description: 'Curved botanical petals fluttering & spinning softly', palette: ['#fbcfe8', '#f9a8d4', '#f472b6', '#fda4af'] },
  { id: 'hearts', label: 'Floating Hearts', category: 'Playful', description: 'Vector hearts rising with playful sinusoidal sway', palette: ['#fb7185', '#f43f5e', '#ec4899', '#fda4af'] },
  { id: 'stars', label: 'Shooting Stars', category: 'Celestial', description: 'Rotating 5-point stars trailing bright motion tails', palette: ['#fde047', '#fbbf24', '#38bdf8', '#ffffff'] },
  { id: 'geometric-shards', label: 'Prism Shards', category: 'Geometric', description: 'Faceted triangles & diamonds spinning outward', palette: ['#6366f1', '#06b6d4', '#ec4899', '#14b8a6'] },
  { id: 'ink-splatter', label: 'Ink Droplets', category: 'Geometric', description: 'Organic watercolor ink droplets expanding smoothly', palette: ['#1e293b', '#334155', '#3b82f6', '#6366f1'] },
  { id: 'ripple-rings', label: 'Sonar Ripples', category: 'Geometric', description: 'Expanding concentric translucent rings from motion & clicks', palette: ['#38bdf8', '#6366f1', '#2dd4bf', '#94a3b8'] },
  { id: 'pixel-bits', label: '8-Bit Pixels', category: 'Playful', description: 'Crisp quantized retro square blocks scattering cleanly', palette: ['#22c55e', '#3b82f6', '#eab308', '#ef4444', '#a855f7'] },
  { id: 'matrix-glyphs', label: 'Digital Glyphs', category: 'Energy', description: 'Monospace micro-glyphs drifting downward like code rain', palette: ['#10b981', '#34d399', '#6ee7b7', '#22d3ee'] },
  { id: 'music-notes', label: 'Music Notes', category: 'Playful', description: 'Floating musical notes bobbing upward along a wave', palette: ['#6366f1', '#ec4899', '#f59e0b', '#06b6d4'] },
  { id: 'aurora-ribbons', label: 'Aurora Mist', category: 'Celestial', description: 'Soft luminous atmospheric clouds trailing motion', palette: ['#34d399', '#22d3ee', '#818cf8', '#c084fc'] },
  { id: 'lightning-arcs', label: 'Plasma Arcs', category: 'Energy', description: 'Jagged micro-lightning forks snapping from cursor speed', palette: ['#38bdf8', '#e0f2fe', '#818cf8', '#22d3ee'] },
  { id: 'orbiting-satellites', label: 'Orbital Motes', category: 'Celestial', description: 'Miniature luminous moons spiraling around their spawn point', palette: ['#38bdf8', '#c084fc', '#f472b6', '#fde047'] },
  { id: 'cosmic-comet', label: 'Comet Stardust', category: 'Celestial', description: 'Elongated comet tails streaming opposite cursor velocity', palette: ['#f8fafc', '#7dd3fc', '#a78bfa', '#38bdf8'] },
];

export interface CustomPointerPreset {
  id: string;
  name: string;
  description: string;
  config: Partial<CustomPointerConfig>;
}

export const DEFAULT_CUSTOM_POINTER_CONFIG: CustomPointerConfig = {
  enabled: false,
  applyInAdmin: false,
  hideNativeCursor: true,
  shape: 'arrow',
  sizePx: 26,
  fillColor: '#2563eb',
  fillOpacity: 24,
  strokeColor: '#0f172a',
  strokeOpacity: 95,
  strokeWidth: 2,
  pointerOpacity: 95,
  blendMode: 'normal',
  hoverScale: 1.35,
  clickScale: 0.85,
  rotationFollow: false,
  smoothness: 22,
  trail: {
    enabled: true,
    count: 10,
    opacityStart: 62,
    opacityEnd: 6,
    fadeCurve: 'ease-out',
    sizeScaleEnd: 35,
    lag: 0.36,
    shapeMode: 'match-pointer',
    colorMode: 'match-pointer',
    customColor: '#38bdf8',
  },
  particles: {
    effect: 'sparkles',
    count: 3,
    opacity: 85,
    size: 10,
    speed: 1.0,
    lifetimeMs: 850,
    trigger: 'both',
    colorMode: 'palette',
    customColor: '#38bdf8',
  },
  touchscreen: {
    enabled: true,
    mode: 'tap-and-drag',
    showPointerOnTouch: true,
    rippleOnTap: true,
    spawnParticlesOnTouch: true,
    fadeOutMs: 650,
  },
};

export const CUSTOM_POINTER_PRESETS: CustomPointerPreset[] = [
  {
    id: 'glass-arrow',
    name: 'Transparent Arrow',
    description: 'Frosted translucent arrow with crisp outline, ghost trail & sparkles',
    config: {
      shape: 'arrow',
      sizePx: 28,
      fillColor: '#3b82f6',
      fillOpacity: 18,
      strokeColor: '#1d4ed8',
      strokeOpacity: 95,
      strokeWidth: 2,
      pointerOpacity: 96,
      blendMode: 'normal',
      trail: {
        enabled: true,
        count: 10,
        opacityStart: 55,
        opacityEnd: 5,
        fadeCurve: 'ease-out',
        sizeScaleEnd: 40,
        lag: 0.34,
        shapeMode: 'match-pointer',
        colorMode: 'match-pointer',
        customColor: '#3b82f6',
      },
      particles: {
        effect: 'sparkles',
        count: 3,
        opacity: 85,
        size: 10,
        speed: 1,
        lifetimeMs: 800,
        trigger: 'both',
        colorMode: 'palette',
        customColor: '#38bdf8',
      },
    },
  },
  {
    id: 'editorial-ring',
    name: 'Editorial Ring',
    description: 'Hollow ring with difference blend, soft ripple trail & sonar rings',
    config: {
      shape: 'ring',
      sizePx: 30,
      fillColor: '#ffffff',
      fillOpacity: 0,
      strokeColor: '#ffffff',
      strokeOpacity: 95,
      strokeWidth: 2,
      pointerOpacity: 100,
      blendMode: 'difference',
      trail: {
        enabled: true,
        count: 8,
        opacityStart: 42,
        opacityEnd: 4,
        fadeCurve: 'exponential',
        sizeScaleEnd: 30,
        lag: 0.4,
        shapeMode: 'circle',
        colorMode: 'match-pointer',
        customColor: '#ffffff',
      },
      particles: {
        effect: 'ripple-rings',
        count: 2,
        opacity: 72,
        size: 14,
        speed: 1,
        lifetimeMs: 950,
        trigger: 'click',
        colorMode: 'palette',
        customColor: '#38bdf8',
      },
    },
  },
  {
    id: 'prism-triangle',
    name: 'Prism Triangle',
    description: 'Motion-aligned transparent triangle with rainbow trail & prism shards',
    config: {
      shape: 'triangle',
      sizePx: 26,
      fillColor: '#6366f1',
      fillOpacity: 25,
      strokeColor: '#4f46e5',
      strokeOpacity: 95,
      strokeWidth: 2,
      pointerOpacity: 95,
      blendMode: 'normal',
      rotationFollow: true,
      trail: {
        enabled: true,
        count: 14,
        opacityStart: 68,
        opacityEnd: 5,
        fadeCurve: 'ease-out',
        sizeScaleEnd: 28,
        lag: 0.32,
        shapeMode: 'triangle',
        colorMode: 'rainbow',
        customColor: '#6366f1',
      },
      particles: {
        effect: 'geometric-shards',
        count: 4,
        opacity: 88,
        size: 11,
        speed: 1.2,
        lifetimeMs: 850,
        trigger: 'both',
        colorMode: 'palette',
        customColor: '#6366f1',
      },
    },
  },
  {
    id: 'architect-square',
    name: 'Architect Square',
    description: 'Precision transparent square with 8-bit pixel trail & clean corners',
    config: {
      shape: 'square',
      sizePx: 24,
      fillColor: '#0ea5e9',
      fillOpacity: 14,
      strokeColor: '#0284c7',
      strokeOpacity: 95,
      strokeWidth: 2,
      pointerOpacity: 95,
      blendMode: 'normal',
      trail: {
        enabled: true,
        count: 12,
        opacityStart: 58,
        opacityEnd: 6,
        fadeCurve: 'linear',
        sizeScaleEnd: 40,
        lag: 0.35,
        shapeMode: 'square',
        colorMode: 'match-pointer',
        customColor: '#0ea5e9',
      },
      particles: {
        effect: 'pixel-bits',
        count: 4,
        opacity: 82,
        size: 9,
        speed: 1.1,
        lifetimeMs: 750,
        trigger: 'both',
        colorMode: 'palette',
        customColor: '#0ea5e9',
      },
    },
  },
  {
    id: 'sakura-breeze',
    name: 'Sakura Petals',
    description: 'Soft rose circle with gentle trailing orbs and fluttering petals',
    config: {
      shape: 'circle',
      sizePx: 22,
      fillColor: '#f472b6',
      fillOpacity: 35,
      strokeColor: '#db2777',
      strokeOpacity: 85,
      strokeWidth: 1.8,
      pointerOpacity: 92,
      blendMode: 'normal',
      trail: {
        enabled: true,
        count: 12,
        opacityStart: 52,
        opacityEnd: 5,
        fadeCurve: 'ease-out',
        sizeScaleEnd: 30,
        lag: 0.42,
        shapeMode: 'circle',
        colorMode: 'custom',
        customColor: '#f9a8d4',
      },
      particles: {
        effect: 'petals',
        count: 3,
        opacity: 88,
        size: 13,
        speed: 0.85,
        lifetimeMs: 1400,
        trigger: 'both',
        colorMode: 'palette',
        customColor: '#f472b6',
      },
    },
  },
  {
    id: 'cosmic-comet',
    name: 'Cosmic Comet',
    description: 'Luminous diamond pointer trailing stardust comet streaks',
    config: {
      shape: 'diamond',
      sizePx: 24,
      fillColor: '#38bdf8',
      fillOpacity: 30,
      strokeColor: '#7dd3fc',
      strokeOpacity: 100,
      strokeWidth: 2,
      pointerOpacity: 98,
      blendMode: 'normal',
      trail: {
        enabled: true,
        count: 18,
        opacityStart: 75,
        opacityEnd: 4,
        fadeCurve: 'exponential',
        sizeScaleEnd: 20,
        lag: 0.28,
        shapeMode: 'diamond',
        colorMode: 'custom',
        customColor: '#818cf8',
      },
      particles: {
        effect: 'cosmic-comet',
        count: 4,
        opacity: 90,
        size: 11,
        speed: 1.25,
        lifetimeMs: 900,
        trigger: 'both',
        colorMode: 'palette',
        customColor: '#38bdf8',
      },
    },
  },
  {
    id: 'plasma-reticle',
    name: 'Plasma Crosshair',
    description: 'Technical crosshair with electric lightning arcs on movement & click',
    config: {
      shape: 'crosshair',
      sizePx: 30,
      fillColor: '#22d3ee',
      fillOpacity: 15,
      strokeColor: '#06b6d4',
      strokeOpacity: 100,
      strokeWidth: 2,
      pointerOpacity: 96,
      blendMode: 'normal',
      trail: {
        enabled: true,
        count: 8,
        opacityStart: 48,
        opacityEnd: 6,
        fadeCurve: 'ease-out',
        sizeScaleEnd: 45,
        lag: 0.3,
        shapeMode: 'ring',
        colorMode: 'custom',
        customColor: '#22d3ee',
      },
      particles: {
        effect: 'lightning-arcs',
        count: 3,
        opacity: 90,
        size: 14,
        speed: 1.4,
        lifetimeMs: 520,
        trigger: 'both',
        colorMode: 'palette',
        customColor: '#22d3ee',
      },
    },
  },
  {
    id: 'aurora-bubbles',
    name: 'Soap Bubbles',
    description: 'Translucent circle with iridescent soap bubbles floating upward',
    config: {
      shape: 'circle',
      sizePx: 26,
      fillColor: '#67e8f9',
      fillOpacity: 16,
      strokeColor: '#38bdf8',
      strokeOpacity: 90,
      strokeWidth: 2,
      pointerOpacity: 92,
      blendMode: 'normal',
      trail: {
        enabled: true,
        count: 10,
        opacityStart: 45,
        opacityEnd: 4,
        fadeCurve: 'ease-out',
        sizeScaleEnd: 35,
        lag: 0.38,
        shapeMode: 'ring',
        colorMode: 'rainbow',
        customColor: '#67e8f9',
      },
      particles: {
        effect: 'bubbles',
        count: 3,
        opacity: 85,
        size: 13,
        speed: 0.9,
        lifetimeMs: 1300,
        trigger: 'both',
        colorMode: 'palette',
        customColor: '#67e8f9',
      },
    },
  },
];

const VALID_SHAPES = new Set<string>(CUSTOM_POINTER_SHAPES.map((s) => s.id));
const VALID_BLEND_MODES = new Set<string>(['normal', 'difference', 'exclusion', 'screen']);
const VALID_FADE_CURVES = new Set<string>(['linear', 'ease-out', 'exponential']);
const VALID_TRAIL_SHAPES = new Set<string>(['match-pointer', 'circle', 'square', 'triangle', 'diamond', 'ring']);
const VALID_TRAIL_COLORS = new Set<string>(['match-pointer', 'custom', 'rainbow']);
const VALID_PARTICLE_EFFECTS = new Set<string>(['none', ...CUSTOM_POINTER_PARTICLE_EFFECTS.map((e) => e.id)]);
const VALID_PARTICLE_TRIGGERS = new Set<string>(['move', 'click', 'both']);
const VALID_PARTICLE_COLORS = new Set<string>(['palette', 'single', 'rainbow']);
const VALID_TOUCH_MODES = new Set<string>(['tap-ripple', 'touch-follow', 'tap-and-drag']);

export function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeHexColor(val: unknown, fallback: string): string {
  const s = String(val || '').trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s)) return s;
  return fallback;
}

export function hexToRgba(hex: string, opacityPct: number): string {
  const clean = sanitizeHexColor(hex, '#2563eb').slice(1);
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const a = Math.max(0, Math.min(1, opacityPct / 100));
  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}

export function normalizeCustomPointerConfig(
  raw?: Partial<CustomPointerConfig> | null
): CustomPointerConfig {
  const d = DEFAULT_CUSTOM_POINTER_CONFIG;
  const r: Partial<CustomPointerConfig> = raw && typeof raw === 'object' ? raw : {};
  const rt: Partial<CustomPointerConfig['trail']> =
    r.trail && typeof r.trail === 'object' ? r.trail : {};
  const rp: Partial<CustomPointerConfig['particles']> =
    r.particles && typeof r.particles === 'object' ? r.particles : {};
  const rtouch: Partial<CustomPointerConfig['touchscreen']> =
    r.touchscreen && typeof r.touchscreen === 'object' ? r.touchscreen : {};

  return {
    enabled: Boolean(r.enabled),
    applyInAdmin: Boolean(r.applyInAdmin),
    hideNativeCursor: r.hideNativeCursor !== false,
    shape: VALID_SHAPES.has(String(r.shape)) ? (r.shape as CustomPointerShape) : d.shape,
    sizePx: Math.round(clampNum(r.sizePx, 12, 72, d.sizePx)),
    fillColor: sanitizeHexColor(r.fillColor, d.fillColor),
    fillOpacity: Math.round(clampNum(r.fillOpacity, 0, 100, d.fillOpacity)),
    strokeColor: sanitizeHexColor(r.strokeColor, d.strokeColor),
    strokeOpacity: Math.round(clampNum(r.strokeOpacity, 0, 100, d.strokeOpacity)),
    strokeWidth: Math.round(clampNum(r.strokeWidth, 0, 6, d.strokeWidth) * 10) / 10,
    pointerOpacity: Math.round(clampNum(r.pointerOpacity, 10, 100, d.pointerOpacity)),
    blendMode: VALID_BLEND_MODES.has(String(r.blendMode))
      ? (r.blendMode as CustomPointerBlendMode)
      : d.blendMode,
    hoverScale: Math.round(clampNum(r.hoverScale, 1, 2.4, d.hoverScale) * 100) / 100,
    clickScale: Math.round(clampNum(r.clickScale, 0.5, 1.3, d.clickScale) * 100) / 100,
    rotationFollow: Boolean(r.rotationFollow),
    smoothness: Math.round(clampNum(r.smoothness, 0, 90, d.smoothness)),
    trail: {
      enabled: rt.enabled !== undefined ? Boolean(rt.enabled) : d.trail.enabled,
      count: Math.round(clampNum(rt.count, 1, 36, d.trail.count)),
      opacityStart: Math.round(clampNum(rt.opacityStart, 5, 100, d.trail.opacityStart)),
      opacityEnd: Math.round(clampNum(rt.opacityEnd, 0, 90, d.trail.opacityEnd)),
      fadeCurve: VALID_FADE_CURVES.has(String(rt.fadeCurve))
        ? (rt.fadeCurve as CustomPointerTrailFadeCurve)
        : d.trail.fadeCurve,
      sizeScaleEnd: Math.round(clampNum(rt.sizeScaleEnd, 10, 120, d.trail.sizeScaleEnd)),
      lag: Math.round(clampNum(rt.lag, 0.12, 0.85, d.trail.lag) * 100) / 100,
      shapeMode: VALID_TRAIL_SHAPES.has(String(rt.shapeMode))
        ? (rt.shapeMode as CustomPointerTrailShapeMode)
        : d.trail.shapeMode,
      colorMode: VALID_TRAIL_COLORS.has(String(rt.colorMode))
        ? (rt.colorMode as CustomPointerTrailColorMode)
        : d.trail.colorMode,
      customColor: sanitizeHexColor(rt.customColor, d.trail.customColor),
    },
    particles: {
      effect: VALID_PARTICLE_EFFECTS.has(String(rp.effect))
        ? (rp.effect as CustomPointerParticleEffect)
        : d.particles.effect,
      count: Math.round(clampNum(rp.count, 1, 12, d.particles.count)),
      opacity: Math.round(clampNum(rp.opacity, 10, 100, d.particles.opacity)),
      size: Math.round(clampNum(rp.size, 4, 24, d.particles.size)),
      speed: Math.round(clampNum(rp.speed, 0.3, 2.5, d.particles.speed) * 100) / 100,
      lifetimeMs: Math.round(clampNum(rp.lifetimeMs, 300, 2200, d.particles.lifetimeMs)),
      trigger: VALID_PARTICLE_TRIGGERS.has(String(rp.trigger))
        ? (rp.trigger as CustomPointerParticleTrigger)
        : d.particles.trigger,
      colorMode: VALID_PARTICLE_COLORS.has(String(rp.colorMode))
        ? (rp.colorMode as CustomPointerParticleColorMode)
        : d.particles.colorMode,
      customColor: sanitizeHexColor(rp.customColor, d.particles.customColor),
    },
    touchscreen: {
      enabled: rtouch.enabled !== undefined ? Boolean(rtouch.enabled) : d.touchscreen.enabled,
      mode: VALID_TOUCH_MODES.has(String(rtouch.mode))
        ? (rtouch.mode as CustomPointerTouchMode)
        : d.touchscreen.mode,
      showPointerOnTouch:
        rtouch.showPointerOnTouch !== undefined
          ? Boolean(rtouch.showPointerOnTouch)
          : d.touchscreen.showPointerOnTouch,
      rippleOnTap:
        rtouch.rippleOnTap !== undefined ? Boolean(rtouch.rippleOnTap) : d.touchscreen.rippleOnTap,
      spawnParticlesOnTouch:
        rtouch.spawnParticlesOnTouch !== undefined
          ? Boolean(rtouch.spawnParticlesOnTouch)
          : d.touchscreen.spawnParticlesOnTouch,
      fadeOutMs: Math.round(clampNum(rtouch.fadeOutMs, 200, 1500, d.touchscreen.fadeOutMs)),
    },
  };
}

/**
 * Computes opacity (0..1) for trail item index `i` out of `count` items using the configured fade curve.
 */
export function computeTrailItemOpacity(
  index: number,
  count: number,
  opacityStartPct: number,
  opacityEndPct: number,
  fadeCurve: CustomPointerTrailFadeCurve
): number {
  const safeCount = Math.max(1, count);
  const t = safeCount <= 1 ? 0 : Math.max(0, Math.min(1, index / (safeCount - 1)));
  let eased = t;
  if (fadeCurve === 'ease-out') {
    eased = 1 - Math.pow(1 - t, 2);
  } else if (fadeCurve === 'exponential') {
    eased = Math.pow(t, 0.55);
  }
  const start = Math.max(0, Math.min(1, opacityStartPct / 100));
  const end = Math.max(0, Math.min(1, opacityEndPct / 100));
  return Math.max(0, Math.min(1, start + (end - start) * eased));
}

export function computeTrailItemScale(
  index: number,
  count: number,
  sizeScaleEndPct: number
): number {
  const safeCount = Math.max(1, count);
  const t = safeCount <= 1 ? 0 : Math.max(0, Math.min(1, index / (safeCount - 1)));
  const endScale = Math.max(0.1, Math.min(1.2, sizeScaleEndPct / 100));
  return 1 + (endScale - 1) * t;
}

export function getPointerHotspot(shape: CustomPointerShape): { x: number; y: number } {
  const meta = CUSTOM_POINTER_SHAPES.find((s) => s.id === shape);
  return { x: meta?.hotspotX ?? 0.5, y: meta?.hotspotY ?? 0.5 };
}

/**
 * Generates crisp inline SVG markup for any of the 10 pointer shapes (used in Studio preview icons).
 */
export function buildPointerSvgInner(
  shape: CustomPointerShape,
  fill: string,
  stroke: string,
  strokeWidth: number
): string {
  const sw = Math.max(0, Math.min(6, strokeWidth));
  const common = `fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  switch (shape) {
    case 'arrow':
      return `<path d="M4.5 3.2 L4.5 26.8 L10.8 20.8 L15.8 29.2 L19.4 27.2 L14.5 19.0 L23.8 18.8 Z" ${common}/>`;
    case 'circle':
      return `<circle cx="16" cy="16" r="11.5" ${common}/>`;
    case 'ring':
      return `<circle cx="16" cy="16" r="11.5" fill="${fill}" stroke="${stroke}" stroke-width="${Math.max(1.5, sw)}"/><circle cx="16" cy="16" r="2.6" fill="${stroke}"/>`;
    case 'square':
      return `<rect x="5" y="5" width="22" height="22" rx="2.5" ${common}/>`;
    case 'triangle':
      return `<polygon points="16,4 28,27 4,27" ${common}/>`;
    case 'diamond':
      return `<polygon points="16,3.5 28.5,16 16,28.5 3.5,16" ${common}/>`;
    case 'crosshair':
      return `<circle cx="16" cy="16" r="8.5" fill="${fill}" stroke="${stroke}" stroke-width="${Math.max(1.4, sw)}"/><line x1="16" y1="2.5" x2="16" y2="9.5" stroke="${stroke}" stroke-width="${Math.max(1.5, sw)}" stroke-linecap="round"/><line x1="16" y1="22.5" x2="16" y2="29.5" stroke="${stroke}" stroke-width="${Math.max(1.5, sw)}" stroke-linecap="round"/><line x1="2.5" y1="16" x2="9.5" y2="16" stroke="${stroke}" stroke-width="${Math.max(1.5, sw)}" stroke-linecap="round"/><line x1="22.5" y1="16" x2="29.5" y2="16" stroke="${stroke}" stroke-width="${Math.max(1.5, sw)}" stroke-linecap="round"/>`;
    case 'star':
      return `<polygon points="16,3.2 19.7,11.1 28.4,12.2 22,18.2 23.6,26.8 16,22.6 8.4,26.8 10,18.2 3.6,12.2 12.3,11.1" ${common}/>`;
    case 'hexagon':
      return `<polygon points="16,3.5 27,9.8 27,22.2 16,28.5 5,22.2 5,9.8" ${common}/>`;
    case 'chevron':
      return `<polygon points="16,5 28,24 22.5,24 16,14 9.5,24 4,24" ${common}/>`;
    default:
      return `<circle cx="16" cy="16" r="11.5" ${common}/>`;
  }
}

/**
 * Tree-shaken static CSS for the global Custom Pointer.
 * Emits empty string when disabled so zero bytes are added to the exported static site.
 */
export function buildCustomPointerStaticCss(
  rawConfig?: Partial<CustomPointerConfig> | null
): string {
  const cfg = normalizeCustomPointerConfig(rawConfig);
  if (!cfg.enabled) return '';

  const hideRules = cfg.hideNativeCursor
    ? `
html.vsl-cp-hide-cursor,
html.vsl-cp-hide-cursor body,
html.vsl-cp-hide-cursor a,
html.vsl-cp-hide-cursor button,
html.vsl-cp-hide-cursor [role="button"],
html.vsl-cp-hide-cursor label,
html.vsl-cp-hide-cursor summary,
html.vsl-cp-hide-cursor canvas { cursor: none !important; }
html.vsl-cp-hide-cursor input[type="text"],
html.vsl-cp-hide-cursor input[type="search"],
html.vsl-cp-hide-cursor input[type="email"],
html.vsl-cp-hide-cursor input[type="password"],
html.vsl-cp-hide-cursor input[type="url"],
html.vsl-cp-hide-cursor input[type="number"],
html.vsl-cp-hide-cursor textarea,
html.vsl-cp-hide-cursor [contenteditable="true"] { cursor: text !important; }
html.vsl-cp-hide-cursor iframe { cursor: auto !important; }`
    : '';

  return `
/* Global Custom Pointer, Trail & 20-Effect Particle Engine */
#vsl-custom-pointer-root {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none !important;
  z-index: 2147483640;
  overflow: hidden;
  contain: layout style;
}
#vsl-custom-pointer-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none !important;
}
${hideRules}
@media (prefers-reduced-motion: reduce) {
  #vsl-custom-pointer-root { opacity: 0.75; }
}
`;
}

function safeInlineConfigJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Tree-shaken self-contained Vanilla JS runtime for the exported static HTML5 CMS.
 * Renders all 10 customizable pointer shapes, variable-transparency trail, 20 particle effects,
 * and optional touchscreen tap ripples & drag tracking with 100% block compatibility (`pointer-events: none`).
 * Returns empty string when disabled.
 */
export function buildCustomPointerStaticJs(
  rawConfig?: Partial<CustomPointerConfig> | null
): string {
  const cfg = normalizeCustomPointerConfig(rawConfig);
  if (!cfg.enabled) return '';

  const paletteMap: Record<string, string[]> = {};
  for (const eff of CUSTOM_POINTER_PARTICLE_EFFECTS) {
    paletteMap[eff.id] = eff.palette;
  }

  return `
  // Global Custom Pointer, Trail & 20-Effect Particle Engine
  (function(){
    var cfg = ${safeInlineConfigJson(cfg)};
    if (!cfg || !cfg.enabled) return;
    if (document.getElementById('vsl-custom-pointer-root')) return;

    var PALETTES = ${safeInlineConfigJson(paletteMap)};
    var HOTSPOTS = {
      arrow: [0.14, 0.1],
      circle: [0.5, 0.5],
      ring: [0.5, 0.5],
      square: [0.5, 0.5],
      triangle: [0.5, 0.16],
      diamond: [0.5, 0.5],
      crosshair: [0.5, 0.5],
      star: [0.5, 0.5],
      hexagon: [0.5, 0.5],
      chevron: [0.5, 0.25]
    };

    var isCoarse = false;
    try { isCoarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch(_e) {}
    var reducedMotion = false;
    try { reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch(_e) {}

    if (isCoarse && (!cfg.touchscreen || !cfg.touchscreen.enabled)) return;

    var root = document.createElement('div');
    root.id = 'vsl-custom-pointer-root';
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('data-vsl-custom-pointer', 'active');
    root.setAttribute('data-pointer-shape', cfg.shape);
    root.setAttribute('data-particle-effect', cfg.particles.effect);
    root.setAttribute('data-touch-enabled', cfg.touchscreen.enabled ? 'true' : 'false');

    var canvas = document.createElement('canvas');
    canvas.id = 'vsl-custom-pointer-canvas';
    if (cfg.blendMode && cfg.blendMode !== 'normal') {
      canvas.style.mixBlendMode = cfg.blendMode;
    }
    root.appendChild(canvas);
    document.body.appendChild(root);

    var ctx = canvas.getContext('2d');
    if (!ctx) { root.remove(); return; }

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 720;

    function resizeCanvas() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      vw = window.innerWidth || 1280;
      vh = window.innerHeight || 720;
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    function hexRgb(hex) {
      var c = String(hex || '#2563eb').replace('#', '');
      if (c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
      var n = parseInt(c, 16);
      if (isNaN(n)) return [37, 99, 235];
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function rgbaStr(hex, alpha) {
      var rgb = hexRgb(hex);
      return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + Math.max(0, Math.min(1, alpha)).toFixed(3) + ')';
    }
    function hslRainbow(offset, alpha) {
      return 'hsla(' + Math.round((offset % 360 + 360) % 360) + ',90%,60%,' + Math.max(0, Math.min(1, alpha)).toFixed(3) + ')';
    }

    function trailAlpha(i, total) {
      var t = total <= 1 ? 0 : i / (total - 1);
      var eased = t;
      if (cfg.trail.fadeCurve === 'ease-out') eased = 1 - Math.pow(1 - t, 2);
      else if (cfg.trail.fadeCurve === 'exponential') eased = Math.pow(t, 0.55);
      var s = cfg.trail.opacityStart / 100;
      var e = cfg.trail.opacityEnd / 100;
      return Math.max(0, Math.min(1, s + (e - s) * eased));
    }

    function drawShape(c, shape, x, y, size, angle, fillStyle, strokeStyle, strokeWidth, alpha) {
      if (alpha <= 0.005 || size <= 0.5) return;
      var hs = HOTSPOTS[shape] || [0.5, 0.5];
      var sc = size / 32;
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.translate(x, y);
      if (angle) c.rotate(angle);
      c.scale(sc, sc);
      c.translate(-hs[0] * 32, -hs[1] * 32);
      c.fillStyle = fillStyle;
      c.strokeStyle = strokeStyle;
      c.lineWidth = strokeWidth;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.beginPath();
      if (shape === 'arrow') {
        c.moveTo(4.5, 3.2); c.lineTo(4.5, 26.8); c.lineTo(10.8, 20.8);
        c.lineTo(15.8, 29.2); c.lineTo(19.4, 27.2); c.lineTo(14.5, 19.0);
        c.lineTo(23.8, 18.8); c.closePath();
        c.fill(); if (strokeWidth > 0) c.stroke();
      } else if (shape === 'circle') {
        c.arc(16, 16, 11.5, 0, Math.PI * 2);
        c.fill(); if (strokeWidth > 0) c.stroke();
      } else if (shape === 'ring') {
        c.arc(16, 16, 11.5, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = Math.max(1.5, strokeWidth);
        c.stroke();
        c.beginPath();
        c.arc(16, 16, 2.5, 0, Math.PI * 2);
        c.fillStyle = strokeStyle;
        c.fill();
      } else if (shape === 'square') {
        c.rect(5, 5, 22, 22);
        c.fill(); if (strokeWidth > 0) c.stroke();
      } else if (shape === 'triangle') {
        c.moveTo(16, 4); c.lineTo(28, 27); c.lineTo(4, 27); c.closePath();
        c.fill(); if (strokeWidth > 0) c.stroke();
      } else if (shape === 'diamond') {
        c.moveTo(16, 3.5); c.lineTo(28.5, 16); c.lineTo(16, 28.5); c.lineTo(3.5, 16); c.closePath();
        c.fill(); if (strokeWidth > 0) c.stroke();
      } else if (shape === 'crosshair') {
        c.arc(16, 16, 8.5, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = Math.max(1.5, strokeWidth);
        c.stroke();
        c.beginPath();
        c.moveTo(16, 2.5); c.lineTo(16, 9.5);
        c.moveTo(16, 22.5); c.lineTo(16, 29.5);
        c.moveTo(2.5, 16); c.lineTo(9.5, 16);
        c.moveTo(22.5, 16); c.lineTo(29.5, 16);
        c.stroke();
      } else if (shape === 'star') {
        var pts = [[16,3.2],[19.7,11.1],[28.4,12.2],[22,18.2],[23.6,26.8],[16,22.6],[8.4,26.8],[10,18.2],[3.6,12.2],[12.3,11.1]];
        c.moveTo(pts[0][0], pts[0][1]);
        for (var sp = 1; sp < pts.length; sp++) c.lineTo(pts[sp][0], pts[sp][1]);
        c.closePath();
        c.fill(); if (strokeWidth > 0) c.stroke();
      } else if (shape === 'hexagon') {
        var hp = [[16,3.5],[27,9.8],[27,22.2],[16,28.5],[5,22.2],[5,9.8]];
        c.moveTo(hp[0][0], hp[0][1]);
        for (var hi = 1; hi < hp.length; hi++) c.lineTo(hp[hi][0], hp[hi][1]);
        c.closePath();
        c.fill(); if (strokeWidth > 0) c.stroke();
      } else if (shape === 'chevron') {
        var cp = [[16,5],[28,24],[22.5,24],[16,14],[9.5,24],[4,24]];
        c.moveTo(cp[0][0], cp[0][1]);
        for (var ci = 1; ci < cp.length; ci++) c.lineTo(cp[ci][0], cp[ci][1]);
        c.closePath();
        c.fill(); if (strokeWidth > 0) c.stroke();
      }
      c.restore();
    }

    var state = {
      visible: false,
      inTouch: false,
      touchAlpha: 0,
      touchFadeStart: 0,
      tx: -200, ty: -200,
      cx: -200, cy: -200,
      vx: 0, vy: 0,
      angle: 0,
      scale: 1,
      hovering: false,
      pressing: false,
      overIframe: false,
      hueTick: 0,
      lastSpawnDist: 0,
      trail: [],
      particles: [],
      ripples: []
    };

    var trailCount = cfg.trail.enabled ? Math.max(1, Math.min(36, cfg.trail.count)) : 0;
    for (var ti = 0; ti < trailCount; ti++) {
      state.trail.push({ x: -200, y: -200, angle: 0 });
    }

    function pickParticleColor(effect, idx) {
      if (cfg.particles.colorMode === 'single') return cfg.particles.customColor;
      if (cfg.particles.colorMode === 'rainbow') return 'hsl(' + Math.round((state.hueTick + idx * 37) % 360) + ',90%,60%)';
      var pal = PALETTES[effect] || ['#38bdf8', '#818cf8', '#f472b6'];
      return pal[Math.floor(Math.random() * pal.length)];
    }

    var GLYPHS = ['0', '1', '◇', '✦', '/', '+', '×', '7'];
    var NOTES = ['♪', '♫', '♬'];

    function spawnParticles(x, y, vx, vy, isBurst) {
      var eff = cfg.particles.effect;
      if (!eff || eff === 'none') return;
      if (reducedMotion && !isBurst) return;
      var maxCap = reducedMotion ? 45 : 220;
      var n = isBurst ? Math.min(18, Math.max(4, cfg.particles.count * 2)) : Math.max(1, cfg.particles.count);
      if (eff === 'ripple-rings') n = isBurst ? 2 : 1;
      if (eff === 'aurora-ribbons') n = isBurst ? 3 : 1;
      if (eff === 'lightning-arcs') n = isBurst ? 4 : Math.min(2, n);

      for (var i = 0; i < n; i++) {
        if (state.particles.length >= maxCap) state.particles.shift();
        var ang = Math.random() * Math.PI * 2;
        var spd = (0.45 + Math.random() * 1.45) * cfg.particles.speed * (isBurst ? 1.55 : 1);
        var pvx = Math.cos(ang) * spd;
        var pvy = Math.sin(ang) * spd;
        var life = cfg.particles.lifetimeMs * (0.7 + Math.random() * 0.6);
        var sz = cfg.particles.size * (0.65 + Math.random() * 0.7);
        var color = pickParticleColor(eff, i);

        if (eff === 'snowflakes' || eff === 'petals') {
          pvx = (Math.random() - 0.5) * 1.2 * cfg.particles.speed;
          pvy = (0.5 + Math.random() * 1.1) * cfg.particles.speed;
        } else if (eff === 'bubbles' || eff === 'embers' || eff === 'hearts' || eff === 'music-notes') {
          pvx = (Math.random() - 0.5) * 1.1 * cfg.particles.speed;
          pvy = -(0.7 + Math.random() * 1.5) * cfg.particles.speed;
        } else if (eff === 'matrix-glyphs') {
          pvx = (Math.random() - 0.5) * 0.3;
          pvy = (1.0 + Math.random() * 1.8) * cfg.particles.speed;
        } else if (eff === 'cosmic-comet') {
          pvx = -vx * 0.14 + (Math.random() - 0.5) * 1.2 * cfg.particles.speed;
          pvy = -vy * 0.14 + (Math.random() - 0.5) * 1.2 * cfg.particles.speed;
        } else if (eff === 'confetti') {
          pvx = Math.cos(ang) * spd * 1.6;
          pvy = Math.sin(ang) * spd * 1.4 - 1.2;
        }

        state.particles.push({
          eff: eff,
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          ox: x, oy: y,
          vx: pvx, vy: pvy,
          size: sz,
          age: 0,
          life: life,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.18,
          phase: Math.random() * Math.PI * 2,
          orbitR: 8 + Math.random() * 18,
          color: color,
          glyph: eff === 'music-notes'
            ? NOTES[Math.floor(Math.random() * NOTES.length)]
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          seed: Math.random()
        });
      }
    }

    function spawnTouchRipple(x, y) {
      state.ripples.push({ x: x, y: y, age: 0, life: 520, maxR: Math.max(36, cfg.sizePx * 1.9) });
    }

    function drawParticle(c, p) {
      var t = Math.min(1, p.age / Math.max(1, p.life));
      var alpha = (1 - t) * (cfg.particles.opacity / 100);
      if (alpha <= 0.01) return;
      c.save();
      c.globalAlpha = alpha;
      var eff = p.eff;

      if (eff === 'sparkles') {
        var twinkle = 0.55 + 0.45 * Math.sin(p.age * 0.025 + p.phase);
        c.globalAlpha = alpha * twinkle;
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        var r = p.size * 0.55 * (1 - t * 0.4);
        c.fillStyle = p.color;
        c.beginPath();
        c.moveTo(0, -r); c.quadraticCurveTo(0, 0, r, 0);
        c.quadraticCurveTo(0, 0, 0, r); c.quadraticCurveTo(0, 0, -r, 0);
        c.quadraticCurveTo(0, 0, 0, -r);
        c.fill();
      } else if (eff === 'confetti') {
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.scale(1, Math.cos(p.age * 0.015 + p.phase));
        c.fillStyle = p.color;
        c.fillRect(-p.size * 0.45, -p.size * 0.24, p.size * 0.9, p.size * 0.48);
      } else if (eff === 'fireflies') {
        var glow = p.size * (0.7 + 0.35 * Math.sin(p.age * 0.018 + p.phase));
        var g = c.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, glow);
        g.addColorStop(0, p.color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(p.x, p.y, glow, 0, Math.PI * 2);
        c.fill();
      } else if (eff === 'snowflakes') {
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.strokeStyle = p.color;
        c.lineWidth = Math.max(1, p.size * 0.11);
        c.lineCap = 'round';
        var sr = p.size * 0.5;
        for (var a = 0; a < 3; a++) {
          c.rotate(Math.PI / 3);
          c.beginPath(); c.moveTo(-sr, 0); c.lineTo(sr, 0); c.stroke();
        }
      } else if (eff === 'bubbles') {
        var br = p.size * 0.55 * (0.65 + t * 0.55);
        c.strokeStyle = p.color;
        c.lineWidth = 1.4;
        c.beginPath(); c.arc(p.x, p.y, br, 0, Math.PI * 2); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.65)';
        c.beginPath(); c.arc(p.x - br * 0.32, p.y - br * 0.32, Math.max(1, br * 0.22), 0, Math.PI * 2); c.fill();
      } else if (eff === 'embers') {
        var er = Math.max(1.2, p.size * 0.35 * (1 - t * 0.6));
        c.fillStyle = p.color;
        c.shadowColor = p.color;
        c.shadowBlur = 8;
        c.beginPath(); c.arc(p.x, p.y, er, 0, Math.PI * 2); c.fill();
      } else if (eff === 'neon-sparks') {
        c.strokeStyle = p.color;
        c.lineWidth = Math.max(1.5, p.size * 0.16);
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(p.x - p.vx * 4.5, p.y - p.vy * 4.5);
        c.stroke();
      } else if (eff === 'petals') {
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillStyle = p.color;
        c.beginPath();
        c.ellipse(0, 0, p.size * 0.52, p.size * 0.28, 0, 0, Math.PI * 2);
        c.fill();
      } else if (eff === 'hearts') {
        c.translate(p.x, p.y);
        var hs = p.size * 0.065 * (0.85 + t * 0.25);
        c.scale(hs, hs);
        c.fillStyle = p.color;
        c.beginPath();
        c.moveTo(0, 3);
        c.bezierCurveTo(0, -3, -8, -3, -8, 2);
        c.bezierCurveTo(-8, 6, 0, 10, 0, 12);
        c.bezierCurveTo(0, 10, 8, 6, 8, 2);
        c.bezierCurveTo(8, -3, 0, -3, 0, 3);
        c.fill();
      } else if (eff === 'stars') {
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillStyle = p.color;
        var stR = p.size * 0.55 * (1 - t * 0.35);
        c.beginPath();
        for (var k = 0; k < 10; k++) {
          var rad = k % 2 === 0 ? stR : stR * 0.44;
          var ka = (k * Math.PI) / 5 - Math.PI / 2;
          if (k === 0) c.moveTo(Math.cos(ka) * rad, Math.sin(ka) * rad);
          else c.lineTo(Math.cos(ka) * rad, Math.sin(ka) * rad);
        }
        c.closePath(); c.fill();
      } else if (eff === 'geometric-shards') {
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillStyle = p.color;
        var gr = p.size * 0.55 * (1 - t * 0.3);
        c.beginPath();
        if (p.seed > 0.5) {
          c.moveTo(0, -gr); c.lineTo(gr * 0.85, gr * 0.75); c.lineTo(-gr * 0.85, gr * 0.75);
        } else {
          c.moveTo(0, -gr); c.lineTo(gr * 0.7, 0); c.lineTo(0, gr); c.lineTo(-gr * 0.7, 0);
        }
        c.closePath(); c.fill();
      } else if (eff === 'ink-splatter') {
        var ir = p.size * (0.35 + t * 0.7);
        c.fillStyle = p.color;
        c.beginPath(); c.arc(p.x, p.y, ir, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(p.x + ir * 0.8, p.y - ir * 0.4, ir * 0.32, 0, Math.PI * 2); c.fill();
      } else if (eff === 'ripple-rings') {
        var rr = p.size * 0.4 + t * p.size * 2.6;
        c.strokeStyle = p.color;
        c.lineWidth = Math.max(1, 2.2 * (1 - t));
        c.beginPath(); c.arc(p.x, p.y, rr, 0, Math.PI * 2); c.stroke();
      } else if (eff === 'pixel-bits') {
        var px = Math.round(p.x / 4) * 4;
        var py = Math.round(p.y / 4) * 4;
        var ps = Math.max(3, Math.round(p.size * 0.55 * (1 - t * 0.35)));
        c.fillStyle = p.color;
        c.fillRect(px - ps / 2, py - ps / 2, ps, ps);
      } else if (eff === 'matrix-glyphs') {
        c.fillStyle = p.color;
        c.font = '700 ' + Math.round(Math.max(9, p.size)) + 'px ui-monospace, monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(p.glyph, p.x, p.y);
      } else if (eff === 'music-notes') {
        c.fillStyle = p.color;
        c.font = '700 ' + Math.round(Math.max(11, p.size * 1.15)) + 'px serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(p.glyph, p.x, p.y);
      } else if (eff === 'aurora-ribbons') {
        var ar = p.size * (1.2 + t * 1.6);
        var ag = c.createRadialGradient(p.x, p.y, 1, p.x, p.y, ar);
        ag.addColorStop(0, p.color);
        ag.addColorStop(1, 'rgba(255,255,255,0)');
        c.globalAlpha = alpha * 0.45;
        c.fillStyle = ag;
        c.beginPath(); c.arc(p.x, p.y, ar, 0, Math.PI * 2); c.fill();
      } else if (eff === 'lightning-arcs') {
        c.strokeStyle = p.color;
        c.lineWidth = Math.max(1.2, 2.2 * (1 - t));
        c.beginPath();
        var lx = p.x, ly = p.y;
        c.moveTo(lx, ly);
        for (var seg = 0; seg < 4; seg++) {
          lx += p.vx * 3.2 + (Math.random() - 0.5) * p.size * 0.9;
          ly += p.vy * 3.2 + (Math.random() - 0.5) * p.size * 0.9;
          c.lineTo(lx, ly);
        }
        c.stroke();
      } else if (eff === 'orbiting-satellites') {
        var oa = p.phase + p.age * 0.012 * cfg.particles.speed;
        var orad = p.orbitR * (0.4 + t * 0.9);
        var ox = p.ox + Math.cos(oa) * orad;
        var oy = p.oy + Math.sin(oa) * orad;
        c.fillStyle = p.color;
        c.beginPath(); c.arc(ox, oy, Math.max(1.8, p.size * 0.28 * (1 - t * 0.4)), 0, Math.PI * 2); c.fill();
      } else if (eff === 'cosmic-comet') {
        c.strokeStyle = p.color;
        c.lineWidth = Math.max(1.5, p.size * 0.22 * (1 - t * 0.6));
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(p.x - p.vx * 6, p.y - p.vy * 6);
        c.stroke();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(p.x, p.y, Math.max(1.2, p.size * 0.16 * (1 - t * 0.5)), 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }

    var rafId = 0;
    var lastTs = performance.now();

    function wake() {
      if (!rafId && document.visibilityState !== 'hidden') {
        lastTs = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    }

    function loop(now) {
      rafId = 0;
      if (document.visibilityState === 'hidden') return;
      var dt = Math.min(48, Math.max(4, now - lastTs));
      lastTs = now;
      state.hueTick = (state.hueTick + dt * 0.12) % 360;

      ctx.clearRect(0, 0, vw, vh);

      // Update touch fade
      if (state.touchFadeStart > 0) {
        var elapsed = now - state.touchFadeStart;
        var fadeDur = Math.max(150, cfg.touchscreen.fadeOutMs || 650);
        state.touchAlpha = Math.max(0, 1 - elapsed / fadeDur);
        if (state.touchAlpha <= 0.005) {
          state.visible = false;
          state.touchFadeStart = 0;
        }
      }

      // Smooth cursor interpolation
      var smoothFactor = cfg.smoothness <= 1 ? 1 : Math.max(0.08, 1 - (cfg.smoothness / 100) * 0.88);
      var k = 1 - Math.pow(1 - smoothFactor, dt / 16.67);
      var dx = state.tx - state.cx;
      var dy = state.ty - state.cy;
      state.cx += dx * k;
      state.cy += dy * k;

      if (cfg.rotationFollow && (Math.abs(state.vx) > 0.6 || Math.abs(state.vy) > 0.6)) {
        var targetAng = Math.atan2(state.vy, state.vx) + Math.PI / 2;
        var diff = targetAng - state.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.angle += diff * 0.22;
      } else if (!cfg.rotationFollow) {
        state.angle = 0;
      }

      var targetScale = state.pressing ? cfg.clickScale : (state.hovering ? cfg.hoverScale : 1);
      state.scale += (targetScale - state.scale) * 0.24;

      // Update trail chain
      if (state.trail.length > 0 && state.visible) {
        var lag = Math.max(0.12, Math.min(0.85, cfg.trail.lag));
        var stiffness = Math.max(0.10, 1 - lag * 0.88);
        var follow = 1 - Math.pow(1 - stiffness, dt / 16.67);
        state.trail[0].x += (state.cx - state.trail[0].x) * follow;
        state.trail[0].y += (state.cy - state.trail[0].y) * follow;
        state.trail[0].angle = state.angle;
        for (var j = 1; j < state.trail.length; j++) {
          state.trail[j].x += (state.trail[j - 1].x - state.trail[j].x) * follow;
          state.trail[j].y += (state.trail[j - 1].y - state.trail[j].y) * follow;
          state.trail[j].angle = state.trail[j - 1].angle;
        }
      }

      // Draw touch ripples
      for (var ri = state.ripples.length - 1; ri >= 0; ri--) {
        var rp = state.ripples[ri];
        rp.age += dt;
        if (rp.age >= rp.life) { state.ripples.splice(ri, 1); continue; }
        var rt = rp.age / rp.life;
        var ease = 1 - Math.pow(1 - rt, 3);
        ctx.save();
        ctx.strokeStyle = rgbaStr(cfg.strokeColor, (1 - rt) * 0.75);
        ctx.fillStyle = rgbaStr(cfg.fillColor, (1 - rt) * 0.16);
        ctx.lineWidth = Math.max(1, 2.5 * (1 - rt));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, 8 + ease * rp.maxR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw particles
      for (var pi = state.particles.length - 1; pi >= 0; pi--) {
        var p = state.particles[pi];
        p.age += dt;
        if (p.age >= p.life) { state.particles.splice(pi, 1); continue; }
        var step = dt / 16.67;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.rot += p.vrot * step;
        if (p.eff === 'confetti') { p.vy += 0.08 * step; p.vx *= 0.985; }
        else if (p.eff === 'snowflakes' || p.eff === 'petals') { p.x += Math.sin(p.age * 0.006 + p.phase) * 0.65 * step; }
        else if (p.eff === 'fireflies' || p.eff === 'hearts' || p.eff === 'music-notes') { p.x += Math.sin(p.age * 0.008 + p.phase) * 0.55 * step; }
        else if (p.eff === 'embers') { p.x += Math.sin(p.age * 0.015 + p.phase) * 0.75 * step; p.vy -= 0.015 * step; }
        else if (p.eff === 'neon-sparks' || p.eff === 'cosmic-comet') { p.vx *= 0.96; p.vy *= 0.96; }
        drawParticle(ctx, p);
      }

      var masterAlpha = (cfg.pointerOpacity / 100) * (state.inTouch ? state.touchAlpha : 1);
      var showCursorNow = state.visible && !state.overIframe && (!state.inTouch || cfg.touchscreen.showPointerOnTouch);

      // Draw trail items (back to front)
      if (showCursorNow && state.trail.length > 0) {
        var trailShape = cfg.trail.shapeMode === 'match-pointer' ? cfg.shape : cfg.trail.shapeMode;
        for (var kIdx = state.trail.length - 1; kIdx >= 0; kIdx--) {
          var node = state.trail[kIdx];
          var tAlpha = trailAlpha(kIdx, state.trail.length) * masterAlpha;
          var tRatio = state.trail.length <= 1 ? 0 : kIdx / (state.trail.length - 1);
          var tScale = 1 + (cfg.trail.sizeScaleEnd / 100 - 1) * tRatio;
          var tFill, tStroke;
          if (cfg.trail.colorMode === 'rainbow') {
            var h = state.hueTick + kIdx * 24;
            tFill = hslRainbow(h, cfg.fillOpacity / 100);
            tStroke = hslRainbow(h, cfg.strokeOpacity / 100);
          } else if (cfg.trail.colorMode === 'custom') {
            tFill = rgbaStr(cfg.trail.customColor, cfg.fillOpacity / 100);
            tStroke = rgbaStr(cfg.trail.customColor, cfg.strokeOpacity / 100);
          } else {
            tFill = rgbaStr(cfg.fillColor, cfg.fillOpacity / 100);
            tStroke = rgbaStr(cfg.strokeColor, cfg.strokeOpacity / 100);
          }
          drawShape(ctx, trailShape, node.x, node.y, cfg.sizePx * tScale * state.scale, node.angle, tFill, tStroke, cfg.strokeWidth, tAlpha);
        }
      }

      // Draw main pointer
      if (showCursorNow) {
        var pFill = rgbaStr(cfg.fillColor, cfg.fillOpacity / 100);
        var pStroke = rgbaStr(cfg.strokeColor, cfg.strokeOpacity / 100);
        drawShape(ctx, cfg.shape, state.cx, state.cy, cfg.sizePx * state.scale, state.angle, pFill, pStroke, cfg.strokeWidth, masterAlpha);
      }

      var trailMoving = state.visible && state.trail.length > 0 && (
        Math.hypot(state.cx - state.trail[state.trail.length - 1].x, state.cy - state.trail[state.trail.length - 1].y) > 0.45
      );
      var pointerMoving = state.visible && (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35 || Math.abs(targetScale - state.scale) > 0.01);
      if (pointerMoving || trailMoving || state.particles.length > 0 || state.ripples.length > 0 || state.touchFadeStart > 0) {
        rafId = requestAnimationFrame(loop);
      }
    }

    function syncHideCursor(active) {
      if (!cfg.hideNativeCursor) return;
      document.documentElement.classList.toggle('vsl-cp-hide-cursor', !!active);
    }

    function isInteractiveEl(el) {
      if (!el || !el.closest) return false;
      return !!el.closest('a,button,[role="button"],summary,label,select,input[type="submit"],input[type="button"],.vsl-card,.vsl-btn,[data-vsl-three-scene]');
    }

    function onMouseMove(x, y, target) {
      state.inTouch = false;
      state.touchFadeStart = 0;
      state.touchAlpha = 1;
      if (!state.visible) {
        state.cx = x; state.cy = y;
        for (var i = 0; i < state.trail.length; i++) { state.trail[i].x = x; state.trail[i].y = y; }
      }
      state.vx = x - state.tx;
      state.vy = y - state.ty;
      state.tx = x; state.ty = y;
      state.visible = true;
      state.overIframe = !!(target && target.tagName === 'IFRAME');
      state.hovering = isInteractiveEl(target);
      syncHideCursor(!state.overIframe);

      var dist = Math.hypot(state.vx, state.vy);
      state.lastSpawnDist += dist;
      if ((cfg.particles.trigger === 'move' || cfg.particles.trigger === 'both') && state.lastSpawnDist >= 14) {
        state.lastSpawnDist = 0;
        spawnParticles(x, y, state.vx, state.vy, false);
      }
      wake();
    }

    window.addEventListener('pointermove', function(e) {
      if (e.pointerType === 'touch') return;
      onMouseMove(e.clientX, e.clientY, e.target);
    }, { passive: true });

    window.addEventListener('pointerdown', function(e) {
      if (e.pointerType === 'touch') return;
      state.pressing = true;
      state.tx = e.clientX; state.ty = e.clientY;
      if (cfg.particles.trigger === 'click' || cfg.particles.trigger === 'both') {
        spawnParticles(e.clientX, e.clientY, 0, 0, true);
      }
      wake();
    }, { passive: true });

    window.addEventListener('pointerup', function(e) {
      if (e.pointerType === 'touch') return;
      state.pressing = false;
      wake();
    }, { passive: true });

    document.addEventListener('mouseleave', function() {
      state.visible = false;
      syncHideCursor(false);
      wake();
    });

    // Optional Touchscreen Support (tap ripples, drag pointer & particles)
    if (cfg.touchscreen && cfg.touchscreen.enabled) {
      window.addEventListener('touchstart', function(e) {
        var t = e.touches && e.touches[0];
        if (!t) return;
        state.inTouch = true;
        state.touchAlpha = 1;
        state.touchFadeStart = 0;
        state.tx = t.clientX; state.ty = t.clientY;
        state.cx = t.clientX; state.cy = t.clientY;
        for (var i = 0; i < state.trail.length; i++) { state.trail[i].x = t.clientX; state.trail[i].y = t.clientY; }
        state.visible = (cfg.touchscreen.mode === 'touch-follow' || cfg.touchscreen.mode === 'tap-and-drag') && cfg.touchscreen.showPointerOnTouch;
        if (cfg.touchscreen.rippleOnTap && (cfg.touchscreen.mode === 'tap-ripple' || cfg.touchscreen.mode === 'tap-and-drag')) {
          spawnTouchRipple(t.clientX, t.clientY);
        }
        if (cfg.touchscreen.spawnParticlesOnTouch) {
          spawnParticles(t.clientX, t.clientY, 0, 0, true);
        }
        wake();
      }, { passive: true });

      window.addEventListener('touchmove', function(e) {
        if (cfg.touchscreen.mode === 'tap-ripple') return;
        var t = e.touches && e.touches[0];
        if (!t) return;
        state.inTouch = true;
        state.touchAlpha = 1;
        state.touchFadeStart = 0;
        var dvx = t.clientX - state.tx;
        var dvy = t.clientY - state.ty;
        state.vx = dvx; state.vy = dvy;
        state.tx = t.clientX; state.ty = t.clientY;
        state.visible = cfg.touchscreen.showPointerOnTouch;
        state.lastSpawnDist += Math.hypot(dvx, dvy);
        if (cfg.touchscreen.spawnParticlesOnTouch && state.lastSpawnDist >= 18) {
          state.lastSpawnDist = 0;
          spawnParticles(t.clientX, t.clientY, dvx, dvy, false);
        }
        wake();
      }, { passive: true });

      window.addEventListener('touchend', function() {
        if (state.inTouch) {
          state.touchFadeStart = performance.now();
          wake();
        }
      }, { passive: true });
    }
  })();
`;
}
