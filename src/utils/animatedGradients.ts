import type {
  AnimatedGradientConfig,
  AnimatedGradientMode,
  BackgroundBlockVariant,
  MeshGradientPoint,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor } from './security';

export const ANIMATED_GRADIENT_MODES: Array<{
  id: AnimatedGradientMode;
  label: string;
  description: string;
}> = [
  {
    id: 'grain-gradient',
    label: 'Grain Gradient',
    description: 'Tactile film-grain noise layered over luminous drifting color fields',
  },
  {
    id: 'glass',
    label: 'Glass Refraction',
    description: 'Frosted refractive glass prism panes sliding over glowing caustic orbs',
  },
  {
    id: 'smoke',
    label: 'Atmospheric Smoke',
    description: 'Soft volumetric smoke plumes drifting organically across the canvas',
  },
  {
    id: 'swirl',
    label: 'Kinetic Swirl',
    description: 'Conic spiral vortex with silky multi-stop chromatic rotation',
  },
  {
    id: 'waves',
    label: 'Fluid Waves',
    description: 'Layered undulating liquid wave ribbons with smooth phase drift',
  },
  {
    id: 'layer-linear',
    label: 'Layer Linear',
    description: 'Stacked directional linear-gradient curtains shifting in harmonic parallax',
  },
  {
    id: 'mesh-gradient',
    label: 'Mesh Gradient',
    description: 'Multi-point organic color mesh with customizable movable control nodes',
  },
];

export const ANIMATED_GRADIENT_PALETTES: Array<{
  id: string;
  name: string;
  colors: string[];
}> = [
  { id: 'obsidian-aurora', name: 'Obsidian Aurora', colors: ['#060916', '#3b82f6', '#8b5cf6', '#06b6d4'] },
  { id: 'sunset-silk', name: 'Sunset Silk', colors: ['#1a0b1e', '#f43f5e', '#f59e0b', '#ec4899'] },
  { id: 'emerald-mist', name: 'Emerald Mist', colors: ['#041513', '#10b981', '#14b8a6', '#38bdf8'] },
  { id: 'arctic-glass', name: 'Arctic Glass', colors: ['#f1f5f9', '#60a5fa', '#a78bfa', '#38bdf8'] },
  { id: 'amber-ember', name: 'Amber Ember', colors: ['#140a05', '#f97316', '#eab308', '#ef4444'] },
  { id: 'velvet-iris', name: 'Velvet Iris', colors: ['#0d061c', '#6366f1', '#d946ef', '#22d3ee'] },
  { id: 'nordic-chalk', name: 'Nordic Chalk', colors: ['#f8fafc', '#cbd5e1', '#93c5fd', '#c4b5fd'] },
  { id: 'crimson-noir', name: 'Crimson Noir', colors: ['#09090b', '#e11d48', '#7c3aed', '#fb7185'] },
];

export function isAnimatedGradientVariant(variant?: string): variant is AnimatedGradientMode {
  return (
    variant === 'grain-gradient' ||
    variant === 'glass' ||
    variant === 'smoke' ||
    variant === 'swirl' ||
    variant === 'waves' ||
    variant === 'layer-linear' ||
    variant === 'mesh-gradient'
  );
}

export function buildDefaultMeshPoints(colors: string[]): MeshGradientPoint[] {
  const c1 = sanitizeCssColor(colors[1] || colors[0], '#3b82f6');
  const c2 = sanitizeCssColor(colors[2] || colors[1], '#8b5cf6');
  const c3 = sanitizeCssColor(colors[3] || colors[2], '#06b6d4');
  const c4 = sanitizeCssColor(colors[1] || '#f43f5e', '#f43f5e');
  return [
    { id: 'mp-1', x: 18, y: 24, color: c1, size: 62, opacity: 0.9 },
    { id: 'mp-2', x: 80, y: 22, color: c2, size: 64, opacity: 0.85 },
    { id: 'mp-3', x: 26, y: 80, color: c3, size: 58, opacity: 0.82 },
    { id: 'mp-4', x: 76, y: 76, color: c4, size: 56, opacity: 0.78 },
  ];
}

export function generateRandomMeshPoints(colors: string[], count = 5): MeshGradientPoint[] {
  const palette = colors.length >= 2 ? colors.slice(1) : ['#3b82f6', '#8b5cf6', '#06b6d4', '#f43f5e'];
  const n = Math.max(3, Math.min(7, count));
  const pts: MeshGradientPoint[] = [];
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2 + Math.random() * 0.9;
    const radius = 24 + Math.random() * 24;
    const x = Math.max(8, Math.min(92, Math.round(50 + Math.cos(angle) * radius)));
    const y = Math.max(8, Math.min(92, Math.round(50 + Math.sin(angle) * radius)));
    pts.push({
      id: `mp-${Date.now().toString(36)}-${i}`,
      x,
      y,
      color: sanitizeCssColor(palette[i % palette.length], '#3b82f6'),
      size: Math.round(44 + Math.random() * 30),
      opacity: Number((0.65 + Math.random() * 0.3).toFixed(2)),
    });
  }
  return pts;
}

export function normalizeAnimatedGradient(
  input?: Partial<AnimatedGradientConfig>,
  fallbackColors?: string[]
): AnimatedGradientConfig {
  const allowedModes = new Set<AnimatedGradientMode>(ANIMATED_GRADIENT_MODES.map((m) => m.id));
  const mode: AnimatedGradientMode =
    input?.mode && allowedModes.has(input.mode) ? input.mode : 'mesh-gradient';

  const rawColors =
    Array.isArray(input?.colors) && input.colors.length >= 3
      ? input.colors
      : fallbackColors && fallbackColors.length >= 3
        ? fallbackColors
        : ['#060916', '#3b82f6', '#8b5cf6', '#06b6d4'];

  const colors = rawColors
    .slice(0, 5)
    .map((c, i) => sanitizeCssColor(c, ['#060916', '#3b82f6', '#8b5cf6', '#06b6d4', '#f43f5e'][i] || '#3b82f6'));
  while (colors.length < 4) {
    colors.push(['#060916', '#3b82f6', '#8b5cf6', '#06b6d4'][colors.length]);
  }

  const rawPoints = Array.isArray(input?.meshPoints) && input.meshPoints.length >= 2
    ? input.meshPoints
    : buildDefaultMeshPoints(colors);

  const meshPoints: MeshGradientPoint[] = rawPoints.slice(0, 8).map((pt, idx) => ({
    id: String(pt.id || `mp-${idx + 1}`),
    x: Math.max(0, Math.min(100, Math.round(Number(pt.x) || 50))),
    y: Math.max(0, Math.min(100, Math.round(Number(pt.y) || 50))),
    color: sanitizeCssColor(pt.color, colors[(idx % (colors.length - 1)) + 1] || '#3b82f6'),
    size: Math.max(24, Math.min(92, Math.round(Number(pt.size) || 58))),
    opacity: Math.max(0.2, Math.min(1, Number(pt.opacity ?? 0.85))),
  }));

  return {
    enabled: Boolean(input?.enabled),
    mode,
    colors,
    angleDeg: ((Math.round(Number(input?.angleDeg ?? 135)) % 360) + 360) % 360,
    speed: Math.max(0.2, Math.min(3, Number(input?.speed) || 1)),
    intensity: Math.max(10, Math.min(100, Math.round(Number(input?.intensity ?? 76)))),
    grainAmount: Math.max(0, Math.min(100, Math.round(Number(input?.grainAmount ?? 38)))),
    glassBlurPx: Math.max(4, Math.min(40, Math.round(Number(input?.glassBlurPx ?? 18)))),
    layerCount: Math.max(2, Math.min(6, Math.round(Number(input?.layerCount ?? 4)))),
    meshPoints,
  };
}

export function buildAnimatedGradientCssVars(
  cfg: AnimatedGradientConfig
): Record<string, string> {
  const dur = Number((14 / Math.max(0.2, cfg.speed)).toFixed(2));
  const vars: Record<string, string> = {
    '--vsl-ag-c0': cfg.colors[0] || '#060916',
    '--vsl-ag-c1': cfg.colors[1] || '#3b82f6',
    '--vsl-ag-c2': cfg.colors[2] || '#8b5cf6',
    '--vsl-ag-c3': cfg.colors[3] || '#06b6d4',
    '--vsl-ag-angle': `${cfg.angleDeg}deg`,
    '--vsl-ag-dur': `${dur}s`,
    '--vsl-ag-intensity': (cfg.intensity / 100).toFixed(2),
    '--vsl-ag-grain': (cfg.grainAmount / 100).toFixed(2),
    '--vsl-ag-glass-blur': `${cfg.glassBlurPx}px`,
  };
  return vars;
}

export function buildMeshBackgroundImage(cfg: AnimatedGradientConfig): string {
  const stops = cfg.meshPoints.map(
    (pt) =>
      `radial-gradient(circle at ${pt.x}% ${pt.y}%, color-mix(in srgb, ${pt.color} ${Math.round(pt.opacity * 100)}%, transparent) 0%, transparent ${pt.size}%)`
  );
  return stops.join(', ');
}

/**
 * Generates self-contained static HTML layers for any of the 7 animated gradient modes.
 * Works identically inside Background blocks and Animator stages (strict CSP safe).
 */
export function renderAnimatedGradientLayerHtml(
  input: Partial<AnimatedGradientConfig>,
  uniqueId: string,
  animated = true
): string {
  const cfg = normalizeAnimatedGradient(input);
  const safeId = uniqueId.replace(/[^a-zA-Z0-9_-]/g, '');
  const vars = buildAnimatedGradientCssVars(cfg);
  const styleInline = Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';');
  const animCls = animated ? ' is-animated' : '';

  if (cfg.mode === 'mesh-gradient') {
    const orbs = cfg.meshPoints
      .map(
        (pt, idx) =>
          `<span class="vsl-ag-mesh-orb vsl-ag-mo-${(idx % 5) + 1}" style="left:${pt.x}%;top:${pt.y}%;width:${pt.size}%;height:${pt.size}%;background:radial-gradient(circle, ${escapeHtml(pt.color)} 0%, transparent 72%);opacity:${pt.opacity.toFixed(2)}"></span>`
      )
      .join('');
    return `<div class="vsl-ag-stage vsl-ag-mode-mesh-gradient${animCls}" style="${styleInline}" aria-hidden="true">${orbs}<span class="vsl-ag-mesh-sheen"></span></div>`;
  }

  if (cfg.mode === 'grain-gradient') {
    return `<div class="vsl-ag-stage vsl-ag-mode-grain-gradient${animCls}" style="${styleInline}" aria-hidden="true"><span class="vsl-ag-grain-base"></span><span class="vsl-ag-grain-bloom"></span><svg class="vsl-ag-grain-svg" width="100%" height="100%"><filter id="${safeId}-grain"><feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#${safeId}-grain)"/></svg></div>`;
  }

  if (cfg.mode === 'glass') {
    return `<div class="vsl-ag-stage vsl-ag-mode-glass${animCls}" style="${styleInline}" aria-hidden="true"><span class="vsl-ag-glass-orb is-a"></span><span class="vsl-ag-glass-orb is-b"></span><span class="vsl-ag-glass-orb is-c"></span><span class="vsl-ag-glass-pane is-p1"></span><span class="vsl-ag-glass-pane is-p2"></span><span class="vsl-ag-glass-pane is-p3"></span></div>`;
  }

  if (cfg.mode === 'smoke') {
    return `<div class="vsl-ag-stage vsl-ag-mode-smoke${animCls}" style="${styleInline}" aria-hidden="true"><span class="vsl-ag-smoke-plume is-s1"></span><span class="vsl-ag-smoke-plume is-s2"></span><span class="vsl-ag-smoke-plume is-s3"></span></div>`;
  }

  if (cfg.mode === 'swirl') {
    return `<div class="vsl-ag-stage vsl-ag-mode-swirl${animCls}" style="${styleInline}" aria-hidden="true"><span class="vsl-ag-swirl-core"></span><span class="vsl-ag-swirl-ring"></span></div>`;
  }

  if (cfg.mode === 'waves') {
    return `<div class="vsl-ag-stage vsl-ag-mode-waves${animCls}" style="${styleInline}" aria-hidden="true"><span class="vsl-ag-wave is-w1"></span><span class="vsl-ag-wave is-w2"></span><span class="vsl-ag-wave is-w3"></span></div>`;
  }

  // layer-linear
  const count = Math.max(2, Math.min(6, cfg.layerCount));
  const strips = Array.from({ length: count }, (_, idx) => {
    const angle = (cfg.angleDeg + idx * 32) % 360;
    const cA = cfg.colors[(idx % (cfg.colors.length - 1)) + 1] || cfg.colors[1];
    const cB = cfg.colors[((idx + 1) % (cfg.colors.length - 1)) + 1] || cfg.colors[2];
    const op = Number((0.45 + (idx / count) * 0.35).toFixed(2));
    return `<span class="vsl-ag-layer-strip is-l${idx + 1}" style="background:linear-gradient(${angle}deg, transparent 10%, ${escapeHtml(cA)} 48%, ${escapeHtml(cB)} 72%, transparent 95%);opacity:${op}"></span>`;
  }).join('');
  return `<div class="vsl-ag-stage vsl-ag-mode-layer-linear${animCls}" style="${styleInline}" aria-hidden="true">${strips}</div>`;
}

export function buildAnimatedGradientStaticCss(): string {
  return `
/* Animated Gradient & Mesh Generator (Grain, Glass, Smoke, Swirl, Waves, Layer Linear, Mesh) + Full-Width Background */
.vsl-bg-block.is-full-width { width: 100vw; max-width: 100vw; margin-left: calc(50% - 50vw); margin-right: calc(50% - 50vw); border-radius: 0 !important; }
.vsl-anim-stage-wrap { position: relative; overflow: hidden; border-radius: 12px; display: block; width: 100%; }
.vsl-anim-stage-wrap > svg { position: relative; z-index: 2; display: block; width: 100%; height: auto; }
.vsl-ag-stage { position: absolute; inset: 0; overflow: hidden; background: var(--vsl-ag-c0, #060916); z-index: 0; pointer-events: none; }
.vsl-ag-stage > span { position: absolute; display: block; will-change: transform, opacity; }

/* 1. Grain Gradient */
.vsl-ag-grain-base { inset: -25%; background: linear-gradient(var(--vsl-ag-angle, 135deg), var(--vsl-ag-c0), var(--vsl-ag-c1), var(--vsl-ag-c2), var(--vsl-ag-c3)); background-size: 260% 260%; opacity: var(--vsl-ag-intensity, 0.85); }
.vsl-ag-grain-bloom { inset: -20%; background: radial-gradient(circle at 28% 34%, var(--vsl-ag-c1), transparent 56%), radial-gradient(circle at 76% 68%, var(--vsl-ag-c3), transparent 58%); filter: blur(42px); opacity: 0.72; }
.vsl-ag-grain-svg { position: absolute; inset: 0; width: 100%; height: 100%; opacity: calc(var(--vsl-ag-grain, 0.38) * 0.58); mix-blend-mode: overlay; pointer-events: none; }
.vsl-ag-mode-grain-gradient.is-animated .vsl-ag-grain-base { animation: vslAgPan var(--vsl-ag-dur, 14s) ease-in-out infinite alternate; }
.vsl-ag-mode-grain-gradient.is-animated .vsl-ag-grain-bloom { animation: vslAgDrift calc(var(--vsl-ag-dur, 14s) * 1.15) ease-in-out infinite alternate; }

/* 2. Glass Refraction */
.vsl-ag-glass-orb { width: 58%; height: 68%; border-radius: 999px; filter: blur(44px); opacity: calc(var(--vsl-ag-intensity, 0.8) * 0.92); }
.vsl-ag-glass-orb.is-a { left: -8%; top: -12%; background: var(--vsl-ag-c1); }
.vsl-ag-glass-orb.is-b { right: -10%; bottom: -16%; background: var(--vsl-ag-c2); }
.vsl-ag-glass-orb.is-c { left: 32%; top: 18%; width: 44%; height: 52%; background: var(--vsl-ag-c3); opacity: 0.68; }
.vsl-ag-glass-pane { top: -20%; bottom: -20%; width: 34%; background: linear-gradient(115deg, rgba(255,255,255,0.22), rgba(255,255,255,0.04) 48%, rgba(255,255,255,0.16)); border-left: 1px solid rgba(255,255,255,0.24); border-right: 1px solid rgba(255,255,255,0.12); backdrop-filter: blur(var(--vsl-ag-glass-blur, 18px)) saturate(155%); -webkit-backdrop-filter: blur(var(--vsl-ag-glass-blur, 18px)) saturate(155%); transform: skewX(-16deg); }
.vsl-ag-glass-pane.is-p1 { left: 6%; }
.vsl-ag-glass-pane.is-p2 { left: 38%; width: 28%; }
.vsl-ag-glass-pane.is-p3 { left: 68%; width: 30%; }
.vsl-ag-mode-glass.is-animated .vsl-ag-glass-orb.is-a { animation: vslAgDrift var(--vsl-ag-dur, 14s) ease-in-out infinite alternate; }
.vsl-ag-mode-glass.is-animated .vsl-ag-glass-orb.is-b { animation: vslAgDriftRev calc(var(--vsl-ag-dur, 14s) * 1.15) ease-in-out infinite alternate; }
.vsl-ag-mode-glass.is-animated .vsl-ag-glass-pane.is-p2 { animation: vslAgGlassShift calc(var(--vsl-ag-dur, 14s) * 1.3) ease-in-out infinite alternate; }

/* 3. Atmospheric Smoke */
.vsl-ag-smoke-plume { width: 78%; height: 78%; border-radius: 44% 56% 52% 48% / 48% 42% 58% 52%; filter: blur(56px); mix-blend-mode: screen; opacity: calc(var(--vsl-ag-intensity, 0.78) * 0.72); }
.vsl-ag-smoke-plume.is-s1 { left: -16%; top: 4%; background: radial-gradient(circle, var(--vsl-ag-c1), transparent 68%); }
.vsl-ag-smoke-plume.is-s2 { right: -18%; top: -8%; background: radial-gradient(circle, var(--vsl-ag-c2), transparent 68%); }
.vsl-ag-smoke-plume.is-s3 { left: 18%; bottom: -22%; background: radial-gradient(circle, var(--vsl-ag-c3), transparent 70%); }
.vsl-ag-mode-smoke.is-animated .vsl-ag-smoke-plume.is-s1 { animation: vslAgSmoke1 var(--vsl-ag-dur, 14s) ease-in-out infinite alternate; }
.vsl-ag-mode-smoke.is-animated .vsl-ag-smoke-plume.is-s2 { animation: vslAgSmoke2 calc(var(--vsl-ag-dur, 14s) * 1.25) ease-in-out infinite alternate; }
.vsl-ag-mode-smoke.is-animated .vsl-ag-smoke-plume.is-s3 { animation: vslAgDrift calc(var(--vsl-ag-dur, 14s) * 0.9) ease-in-out infinite alternate; }

/* 4. Kinetic Swirl */
.vsl-ag-swirl-core { left: 50%; top: 50%; width: 170%; height: 170%; margin-left: -85%; margin-top: -85%; background: conic-gradient(from var(--vsl-ag-angle, 0deg), var(--vsl-ag-c0), var(--vsl-ag-c1), var(--vsl-ag-c2), var(--vsl-ag-c3), var(--vsl-ag-c1), var(--vsl-ag-c0)); filter: blur(36px) saturate(135%); opacity: var(--vsl-ag-intensity, 0.85); }
.vsl-ag-swirl-ring { left: 50%; top: 50%; width: 120%; height: 120%; margin-left: -60%; margin-top: -60%; background: conic-gradient(from 180deg, transparent, var(--vsl-ag-c3), transparent 40%, var(--vsl-ag-c2), transparent 80%); filter: blur(28px); mix-blend-mode: screen; opacity: 0.6; }
.vsl-ag-mode-swirl.is-animated .vsl-ag-swirl-core { animation: vslAgSpin var(--vsl-ag-dur, 14s) linear infinite; }
.vsl-ag-mode-swirl.is-animated .vsl-ag-swirl-ring { animation: vslAgSpinRev calc(var(--vsl-ag-dur, 14s) * 1.4) linear infinite; }

/* 5. Fluid Waves */
.vsl-ag-wave { left: -30%; right: -30%; height: 85%; border-radius: 42% 48% 45% 44%; filter: blur(24px); opacity: calc(var(--vsl-ag-intensity, 0.8) * 0.72); }
.vsl-ag-wave.is-w1 { bottom: -36%; background: linear-gradient(90deg, var(--vsl-ag-c1), var(--vsl-ag-c2), var(--vsl-ag-c1)); }
.vsl-ag-wave.is-w2 { bottom: -46%; background: linear-gradient(90deg, var(--vsl-ag-c2), var(--vsl-ag-c3), var(--vsl-ag-c2)); mix-blend-mode: screen; }
.vsl-ag-wave.is-w3 { top: -48%; background: linear-gradient(90deg, var(--vsl-ag-c3), var(--vsl-ag-c1), var(--vsl-ag-c3)); opacity: 0.55; }
.vsl-ag-mode-waves.is-animated .vsl-ag-wave.is-w1 { animation: vslAgWave1 var(--vsl-ag-dur, 14s) ease-in-out infinite alternate; }
.vsl-ag-mode-waves.is-animated .vsl-ag-wave.is-w2 { animation: vslAgWave2 calc(var(--vsl-ag-dur, 14s) * 1.2) ease-in-out infinite alternate; }
.vsl-ag-mode-waves.is-animated .vsl-ag-wave.is-w3 { animation: vslAgWave1 calc(var(--vsl-ag-dur, 14s) * 1.35) ease-in-out infinite alternate-reverse; }

/* 6. Layer Linear */
.vsl-ag-layer-strip { inset: -25%; background-size: 200% 200%; mix-blend-mode: screen; filter: blur(18px); }
.vsl-ag-mode-layer-linear.is-animated .is-l1 { animation: vslAgPan var(--vsl-ag-dur, 14s) ease-in-out infinite alternate; }
.vsl-ag-mode-layer-linear.is-animated .is-l2 { animation: vslAgPanRev calc(var(--vsl-ag-dur, 14s) * 1.18) ease-in-out infinite alternate; }
.vsl-ag-mode-layer-linear.is-animated .is-l3 { animation: vslAgDrift calc(var(--vsl-ag-dur, 14s) * 1.35) ease-in-out infinite alternate; }
.vsl-ag-mode-layer-linear.is-animated .is-l4,
.vsl-ag-mode-layer-linear.is-animated .is-l5,
.vsl-ag-mode-layer-linear.is-animated .is-l6 { animation: vslAgDriftRev calc(var(--vsl-ag-dur, 14s) * 1.5) ease-in-out infinite alternate; }

/* 7. Mesh Gradient */
.vsl-ag-mesh-orb { transform: translate(-50%, -50%); border-radius: 999px; filter: blur(46px); mix-blend-mode: screen; }
.vsl-ag-mesh-sheen { inset: 0; background: linear-gradient(var(--vsl-ag-angle, 135deg), rgba(255,255,255,0.06), transparent 60%); }
.vsl-ag-mode-mesh-gradient.is-animated .vsl-ag-mo-1 { animation: vslAgMesh1 var(--vsl-ag-dur, 14s) ease-in-out infinite alternate; }
.vsl-ag-mode-mesh-gradient.is-animated .vsl-ag-mo-2 { animation: vslAgMesh2 calc(var(--vsl-ag-dur, 14s) * 1.15) ease-in-out infinite alternate; }
.vsl-ag-mode-mesh-gradient.is-animated .vsl-ag-mo-3 { animation: vslAgMesh3 calc(var(--vsl-ag-dur, 14s) * 1.28) ease-in-out infinite alternate; }
.vsl-ag-mode-mesh-gradient.is-animated .vsl-ag-mo-4 { animation: vslAgMesh2 calc(var(--vsl-ag-dur, 14s) * 0.92) ease-in-out infinite alternate-reverse; }
.vsl-ag-mode-mesh-gradient.is-animated .vsl-ag-mo-5 { animation: vslAgMesh1 calc(var(--vsl-ag-dur, 14s) * 1.35) ease-in-out infinite alternate-reverse; }

@keyframes vslAgPan { 0% { background-position: 0% 50%; transform: scale(1); } 100% { background-position: 100% 50%; transform: scale(1.06); } }
@keyframes vslAgPanRev { 0% { background-position: 100% 20%; transform: scale(1.04); } 100% { background-position: 0% 80%; transform: scale(1); } }
@keyframes vslAgDrift { 0% { transform: translate3d(-4%, -3%, 0) scale(1); } 100% { transform: translate3d(6%, 5%, 0) scale(1.1); } }
@keyframes vslAgDriftRev { 0% { transform: translate3d(5%, 4%, 0) scale(1.08); } 100% { transform: translate3d(-6%, -5%, 0) scale(0.96); } }
@keyframes vslAgGlassShift { 0% { transform: skewX(-16deg) translateX(-8%); } 100% { transform: skewX(-16deg) translateX(10%); } }
@keyframes vslAgSmoke1 { 0% { transform: translate3d(-6%, 4%, 0) rotate(0deg) scale(1); } 100% { transform: translate3d(12%, -8%, 0) rotate(22deg) scale(1.18); } }
@keyframes vslAgSmoke2 { 0% { transform: translate3d(8%, -4%, 0) rotate(0deg) scale(1.08); } 100% { transform: translate3d(-10%, 10%, 0) rotate(-18deg) scale(0.95); } }
@keyframes vslAgSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes vslAgSpinRev { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
@keyframes vslAgWave1 { 0% { transform: translate3d(-6%, 0, 0) rotate(-3deg) scaleY(1); } 100% { transform: translate3d(6%, -7%, 0) rotate(4deg) scaleY(1.12); } }
@keyframes vslAgWave2 { 0% { transform: translate3d(5%, 2%, 0) rotate(3deg); } 100% { transform: translate3d(-7%, -6%, 0) rotate(-4deg); } }
@keyframes vslAgMesh1 { 0% { transform: translate(-50%, -50%) translate3d(-6%, -4%, 0) scale(1); } 100% { transform: translate(-50%, -50%) translate3d(8%, 6%, 0) scale(1.12); } }
@keyframes vslAgMesh2 { 0% { transform: translate(-50%, -50%) translate3d(5%, -5%, 0) scale(1.08); } 100% { transform: translate(-50%, -50%) translate3d(-7%, 7%, 0) scale(0.94); } }
@keyframes vslAgMesh3 { 0% { transform: translate(-50%, -50%) translate3d(-4%, 6%, 0) scale(0.96); } 100% { transform: translate(-50%, -50%) translate3d(7%, -5%, 0) scale(1.14); } }
@media (prefers-reduced-motion: reduce) { .vsl-ag-stage * { animation: none !important; } }
`;
}

export const ANIMATED_GRADIENT_BG_VARIANTS: Array<{
  id: BackgroundBlockVariant;
  label: string;
  group: 'Animated Gradients';
}> = ANIMATED_GRADIENT_MODES.map((m) => ({
  id: m.id,
  label: m.label,
  group: 'Animated Gradients',
}));
