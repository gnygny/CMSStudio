import type {
  PageLoadingBackdropMode,
  PageLoadingSpinnerConfig,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor } from './security';

export type PageLoadingSpinnerCategory =
  | 'Rings & Arcs'
  | 'Dots & Pulses'
  | 'Bars & Waves'
  | 'Geometric'
  | 'Mechanical & Orbit';

export interface PageLoadingSpinnerDef {
  id: string;
  name: string;
  category: PageLoadingSpinnerCategory;
  description: string;
}

export const PAGE_LOADING_SPINNER_CATEGORIES: PageLoadingSpinnerCategory[] = [
  'Rings & Arcs',
  'Dots & Pulses',
  'Bars & Waves',
  'Geometric',
  'Mechanical & Orbit',
];

export const PAGE_LOADING_SPINNERS: PageLoadingSpinnerDef[] = [
  // Rings & Arcs (10)
  { id: 'rolling', name: 'Rolling Ring', category: 'Rings & Arcs', description: 'Crisp open arc rotating smoothly' },
  { id: 'dual-ring', name: 'Dual Ring', category: 'Rings & Arcs', description: 'Two opposing balanced rotating arcs' },
  { id: 'eclipse', name: 'Eclipse Crescent', category: 'Rings & Arcs', description: 'Tapered crescent orbiting a soft halo' },
  { id: 'interwind', name: 'Interwind Arcs', category: 'Rings & Arcs', description: 'Two counter-spinning dual-tone arcs' },
  { id: 'comet-arc', name: 'Comet Tail', category: 'Rings & Arcs', description: 'Luminous leading dot with fading arc trail' },
  { id: 'segmented-ring', name: 'Segmented Ring', category: 'Rings & Arcs', description: 'Six crisp segmented dashes rotating' },
  { id: 'triple-ring', name: 'Concentric Rings', category: 'Rings & Arcs', description: 'Three nested counter-rotating orbits' },
  { id: 'pulse-ring', name: 'Pulse Ring', category: 'Rings & Arcs', description: 'Expanding pulse ring around a steady core' },
  { id: 'ripple', name: 'Double Ripple', category: 'Rings & Arcs', description: 'Two staggered expanding water ripples' },
  { id: 'triple-ripple', name: 'Triple Sonar', category: 'Rings & Arcs', description: 'Three concentric sonar shockwaves' },

  // Dots & Pulses (8)
  { id: 'ellipsis', name: 'Sliding Ellipsis', category: 'Dots & Pulses', description: 'Four-dot kinetic sliding sequence' },
  { id: 'typing-dots', name: 'Wave Dots', category: 'Dots & Pulses', description: 'Three rhythmic bouncing dots' },
  { id: 'circle-dots', name: 'Orbiting Dots', category: 'Dots & Pulses', description: 'Eight-dot fading circular trail' },
  { id: 'dna-helix', name: 'DNA Helix', category: 'Dots & Pulses', description: 'Dual-strand oscillating harmonic beads' },
  { id: 'ball-bounce', name: 'Gravity Ball', category: 'Dots & Pulses', description: 'Bouncing sphere with subtle floor shadow' },
  { id: 'newton-cradle', name: 'Pendulum Cradle', category: 'Dots & Pulses', description: 'Four-sphere kinetic pendulum transfer' },
  { id: 'dot-chase', name: 'Chasing Twin Dots', category: 'Dots & Pulses', description: 'Two pulsing dots orbiting in tandem' },
  { id: 'grid-pulse', name: '3×3 Dot Matrix', category: 'Dots & Pulses', description: 'Nine-dot staggered opacity pulse grid' },

  // Bars & Waves (7)
  { id: 'spinner-blades', name: '12-Blade Spinner', category: 'Bars & Waves', description: 'Classic 12-spoke cascading fade wheel' },
  { id: 'facebook-bars', name: 'Editorial Bars', category: 'Bars & Waves', description: 'Three staggered vertical pulse bars' },
  { id: 'wave-bars', name: 'Wave Bars', category: 'Bars & Waves', description: 'Five harmonic sine-wave columns' },
  { id: 'equalizer', name: 'Audio Equalizer', category: 'Bars & Waves', description: 'Seven-bar rhythmic sound meter' },
  { id: 'radial-bars', name: 'Sunburst Rays', category: 'Bars & Waves', description: 'Eight radial spokes pulsing outward' },
  { id: 'barcode-scan', name: 'Horizon Sweep', category: 'Bars & Waves', description: 'Minimal dual-tone capsule progress sweep' },
  { id: 'heartbeat', name: 'Pulse Trace', category: 'Bars & Waves', description: 'Continuous cardiogram line sweep' },

  // Geometric (8)
  { id: 'cube-grid', name: '3×3 Cube Grid', category: 'Geometric', description: 'Nine-tile staggered scale mosaic' },
  { id: 'blocks-chase', name: 'Chasing Blocks', category: 'Geometric', description: 'Four corner tiles pulsing clockwise' },
  { id: 'folding-cube', name: 'Folding Diamond', category: 'Geometric', description: 'Four rotated diamond petals blinking' },
  { id: 'hex-spin', name: 'Hexagon Trace', category: 'Geometric', description: 'Continuous laser-traced hexagon perimeter' },
  { id: 'prism-tri', name: 'Rotating Prism', category: 'Geometric', description: 'Dual counter-spinning wireframe triangles' },
  { id: 'morph-square', name: 'Shape Morph', category: 'Geometric', description: 'Rotating tile morphing square to circle' },
  { id: 'diamond-pulse', name: 'Layered Diamonds', category: 'Geometric', description: 'Nested diamonds breathing in phase' },
  { id: 'wedges', name: 'Spinning Wedges', category: 'Geometric', description: 'Four translucent staggered quadrants' },

  // Mechanical & Orbit (7)
  { id: 'infinity', name: 'Infinity Loop', category: 'Mechanical & Orbit', description: 'Continuous figure-eight light trace' },
  { id: 'gear', name: 'Precision Gear', category: 'Mechanical & Orbit', description: 'Rotating 8-tooth mechanical cog' },
  { id: 'dual-gears', name: 'Interlocking Gears', category: 'Mechanical & Orbit', description: 'Two meshed counter-rotating gears' },
  { id: 'atom', name: '3-Ring Atom', category: 'Mechanical & Orbit', description: 'Triple elliptical orbitals with nucleus' },
  { id: 'orbit-satellites', name: 'Planetary Orbit', category: 'Mechanical & Orbit', description: 'Central planet with orbiting satellite' },
  { id: 'hourglass', name: 'Hourglass Flip', category: 'Mechanical & Orbit', description: 'Geometric hourglass rotating in steps' },
  { id: 'radar-sweep', name: 'Radar Sweep', category: 'Mechanical & Orbit', description: '360° scanner beam over concentric rings' },
];

const VALID_SPINNER_IDS = new Set(PAGE_LOADING_SPINNERS.map((s) => s.id));
const VALID_BACKDROP_MODES = new Set<PageLoadingBackdropMode>([
  'transparent',
  'subtle-glass',
  'tinted-blur',
]);

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function createDefaultPageLoadingSpinnerConfig(): PageLoadingSpinnerConfig {
  return {
    enabled: false,
    spinnerId: 'rolling',
    sizePx: 56,
    speedSec: 1.1,
    strokeWidth: 6,
    autoThemeColors: true,
    lightPrimaryColor: '#2563eb',
    lightSecondaryColor: '#06b6d4',
    darkPrimaryColor: '#38bdf8',
    darkSecondaryColor: '#a78bfa',
    backdropMode: 'transparent',
    backdropOpacityPct: 0,
    minDisplayMs: 180,
    maxTimeoutMs: 4500,
    showLabel: false,
    labelText: 'Loading...',
    applyToPages: true,
    applyToPosts: true,
  };
}

export function normalizePageLoadingSpinnerConfig(
  raw?: Partial<PageLoadingSpinnerConfig>
): PageLoadingSpinnerConfig {
  const base = createDefaultPageLoadingSpinnerConfig();
  const r = raw || {};
  const spinnerId =
    typeof r.spinnerId === 'string' && VALID_SPINNER_IDS.has(r.spinnerId)
      ? r.spinnerId
      : base.spinnerId;
  const backdropMode: PageLoadingBackdropMode = VALID_BACKDROP_MODES.has(
    r.backdropMode as PageLoadingBackdropMode
  )
    ? (r.backdropMode as PageLoadingBackdropMode)
    : base.backdropMode;
  return {
    enabled: Boolean(r.enabled),
    spinnerId,
    sizePx: Math.round(clampNum(r.sizePx, 28, 128, base.sizePx)),
    speedSec: Math.round(clampNum(r.speedSec, 0.4, 3.0, base.speedSec) * 10) / 10,
    strokeWidth: Math.round(clampNum(r.strokeWidth, 2, 10, base.strokeWidth)),
    autoThemeColors: r.autoThemeColors !== false,
    lightPrimaryColor: sanitizeCssColor(r.lightPrimaryColor || base.lightPrimaryColor, base.lightPrimaryColor),
    lightSecondaryColor: sanitizeCssColor(r.lightSecondaryColor || base.lightSecondaryColor, base.lightSecondaryColor),
    darkPrimaryColor: sanitizeCssColor(r.darkPrimaryColor || base.darkPrimaryColor, base.darkPrimaryColor),
    darkSecondaryColor: sanitizeCssColor(r.darkSecondaryColor || base.darkSecondaryColor, base.darkSecondaryColor),
    backdropMode,
    backdropOpacityPct: Math.round(clampNum(r.backdropOpacityPct, 0, 65, base.backdropOpacityPct)),
    minDisplayMs: Math.round(clampNum(r.minDisplayMs, 0, 1500, base.minDisplayMs)),
    maxTimeoutMs: Math.round(clampNum(r.maxTimeoutMs, 1500, 10000, base.maxTimeoutMs)),
    showLabel: Boolean(r.showLabel),
    labelText:
      typeof r.labelText === 'string' && r.labelText.trim()
        ? r.labelText.trim().slice(0, 48)
        : base.labelText,
    applyToPages: r.applyToPages !== false,
    applyToPosts: r.applyToPosts !== false,
  };
}

export function shouldRenderPageLoaderForKind(
  raw: Partial<PageLoadingSpinnerConfig> | undefined,
  kind: 'homepage' | 'page' | 'post' | 'store' | 'search' | undefined
): boolean {
  const cfg = normalizePageLoadingSpinnerConfig(raw);
  if (!cfg.enabled) return false;
  if (kind === 'post') return cfg.applyToPosts;
  // homepage, page, store, search
  return cfg.applyToPages;
}

function buildGearPath(cx: number, cy: number, rOuter: number, rInner: number, teeth: number): string {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.45;
    const a3 = a0 + step * 0.63;
    pts.push(
      `${(cx + Math.cos(a0) * rInner).toFixed(1)},${(cy + Math.sin(a0) * rInner).toFixed(1)}`,
      `${(cx + Math.cos(a1) * rOuter).toFixed(1)},${(cy + Math.sin(a1) * rOuter).toFixed(1)}`,
      `${(cx + Math.cos(a2) * rOuter).toFixed(1)},${(cy + Math.sin(a2) * rOuter).toFixed(1)}`,
      `${(cx + Math.cos(a3) * rInner).toFixed(1)},${(cy + Math.sin(a3) * rInner).toFixed(1)}`
    );
  }
  return `M${pts[0]} L${pts.slice(1).join(' L')} Z`;
}

/**
 * Generates pure transparent-background inline SVG for any of the 40 spinners.
 * All animations are driven by CSS classes (`.vsl-pl-s-*`) and CSS variables
 * (`--vsl-pl-primary`, `--vsl-pl-secondary`, `--vsl-pl-speed`, `--vsl-pl-stroke`)
 * for strict CSP compliance and seamless Light/Dark theme compatibility.
 */
export function renderPageLoadingSpinnerSvg(
  spinnerId: string,
  sizePx = 56,
  strokeWidth = 6
): string {
  const id = VALID_SPINNER_IDS.has(spinnerId) ? spinnerId : 'rolling';
  const sw = Math.max(2, Math.min(10, Math.round(strokeWidth)));
  const s = Math.max(20, Math.min(140, Math.round(sizePx)));
  const p = 'var(--vsl-pl-primary, #2563eb)';
  const q = 'var(--vsl-pl-secondary, #06b6d4)';

  let body = '';
  switch (id) {
    case 'rolling':
      body = `<circle cx="50" cy="50" r="34" fill="none" stroke="${p}" stroke-opacity="0.16" stroke-width="${sw}" />
        <circle class="vsl-pl-spin" cx="50" cy="50" r="34" fill="none" stroke="${p}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="135 90" />`;
      break;
    case 'dual-ring':
      body = `<circle class="vsl-pl-spin" cx="50" cy="50" r="34" fill="none" stroke="${p}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="68 42 68 42" />`;
      break;
    case 'eclipse':
      body = `<circle cx="50" cy="50" r="35" fill="none" stroke="${q}" stroke-opacity="0.14" stroke-width="2" />
        <path class="vsl-pl-spin" d="M 14 50 A 36 36 0 0 0 86 50 A 36 38.6 0 0 1 14 50 Z" fill="${p}" />`;
      break;
    case 'interwind':
      body = `<circle class="vsl-pl-spin" cx="50" cy="50" r="35" fill="none" stroke="${p}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="95 130" />
        <circle class="vsl-pl-spin-rev" cx="50" cy="50" r="23" fill="none" stroke="${q}" stroke-width="${Math.max(2, sw - 1)}" stroke-linecap="round" stroke-dasharray="68 85" />`;
      break;
    case 'comet-arc':
      body = `<g class="vsl-pl-spin">
        <circle cx="50" cy="50" r="34" fill="none" stroke="${q}" stroke-opacity="0.22" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="105 115" stroke-dashoffset="16" />
        <circle cx="50" cy="50" r="34" fill="none" stroke="${p}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="54 166" />
        <circle cx="84" cy="50" r="${Math.max(4, sw * 0.78).toFixed(1)}" fill="${p}" />
      </g>`;
      break;
    case 'segmented-ring':
      body = `<circle class="vsl-pl-spin" cx="50" cy="50" r="34" fill="none" stroke="${p}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="22 13.6" />
        <circle class="vsl-pl-spin-rev" cx="50" cy="50" r="22" fill="none" stroke="${q}" stroke-opacity="0.72" stroke-width="${Math.max(2, sw - 2)}" stroke-linecap="round" stroke-dasharray="14 14" />`;
      break;
    case 'triple-ring':
      body = `<circle class="vsl-pl-spin" cx="50" cy="50" r="38" fill="none" stroke="${p}" stroke-width="${Math.max(2, sw - 1)}" stroke-linecap="round" stroke-dasharray="90 155" />
        <circle class="vsl-pl-spin-rev" cx="50" cy="50" r="27" fill="none" stroke="${q}" stroke-width="${Math.max(2, sw - 1)}" stroke-linecap="round" stroke-dasharray="68 106" />
        <circle class="vsl-pl-spin-fast" cx="50" cy="50" r="16" fill="none" stroke="${p}" stroke-opacity="0.75" stroke-width="${Math.max(2, sw - 2)}" stroke-linecap="round" stroke-dasharray="40 65" />`;
      break;
    case 'pulse-ring':
      body = `<circle class="vsl-pl-ripple-a" cx="50" cy="50" r="36" fill="none" stroke="${p}" stroke-width="${sw}" />
        <circle class="vsl-pl-breathe" cx="50" cy="50" r="14" fill="${q}" />`;
      break;
    case 'ripple':
      body = `<circle class="vsl-pl-ripple-a" cx="50" cy="50" r="38" fill="none" stroke="${p}" stroke-width="${sw}" />
        <circle class="vsl-pl-ripple-b" cx="50" cy="50" r="38" fill="none" stroke="${q}" stroke-width="${sw}" />`;
      break;
    case 'triple-ripple':
      body = `<circle class="vsl-pl-ripple-a" cx="50" cy="50" r="38" fill="none" stroke="${p}" stroke-width="${Math.max(2, sw - 1)}" />
        <circle class="vsl-pl-ripple-b" cx="50" cy="50" r="38" fill="none" stroke="${q}" stroke-width="${Math.max(2, sw - 1)}" />
        <circle class="vsl-pl-ripple-c" cx="50" cy="50" r="38" fill="none" stroke="${p}" stroke-width="${Math.max(2, sw - 2)}" />`;
      break;

    // Dots & Pulses (8)
    case 'ellipsis':
      body = [0, 1, 2, 3]
        .map(
          (i) =>
            `<circle class="vsl-pl-dot-pulse" style="animation-delay:${(i * -0.22).toFixed(2)}s" cx="${20 + i * 20}" cy="50" r="8" fill="${i % 2 === 0 ? p : q}" />`
        )
        .join('');
      break;
    case 'typing-dots':
      body = [0, 1, 2]
        .map(
          (i) =>
            `<circle class="vsl-pl-bounce" style="animation-delay:${(i * 0.16).toFixed(2)}s" cx="${26 + i * 24}" cy="54" r="9" fill="${i === 1 ? q : p}" />`
        )
        .join('');
      break;
    case 'circle-dots':
      body = Array.from({ length: 8 }, (_, i) => {
        const ang = (i * Math.PI * 2) / 8 - Math.PI / 2;
        const cx = (50 + Math.cos(ang) * 34).toFixed(1);
        const cy = (50 + Math.sin(ang) * 34).toFixed(1);
        return `<circle class="vsl-pl-fade" style="animation-delay:${((i / 8) * -1).toFixed(2)}s" cx="${cx}" cy="${cy}" r="6.5" fill="${i % 2 === 0 ? p : q}" />`;
      }).join('');
      break;
    case 'dna-helix':
      body = [0, 1, 2, 3, 4]
        .map((i) => {
          const x = 18 + i * 16;
          const d1 = (i * -0.18).toFixed(2);
          const d2 = (i * -0.18 - 0.5).toFixed(2);
          return `<circle class="vsl-pl-wave-y" style="animation-delay:${d1}s" cx="${x}" cy="50" r="5.5" fill="${p}" />
            <circle class="vsl-pl-wave-y" style="animation-delay:${d2}s" cx="${x}" cy="50" r="5.5" fill="${q}" />`;
        })
        .join('');
      break;
    case 'ball-bounce':
      body = `<ellipse class="vsl-pl-shadow-pulse" cx="50" cy="82" rx="18" ry="4.5" fill="${q}" fill-opacity="0.32" />
        <circle class="vsl-pl-ball-drop" cx="50" cy="36" r="14" fill="${p}" />`;
      break;
    case 'newton-cradle':
      body = `<circle class="vsl-pl-cradle-l" cx="22" cy="54" r="8.5" fill="${p}" />
        <circle cx="40.5" cy="54" r="8.5" fill="${q}" />
        <circle cx="59.5" cy="54" r="8.5" fill="${q}" />
        <circle class="vsl-pl-cradle-r" cx="78" cy="54" r="8.5" fill="${p}" />`;
      break;
    case 'dot-chase':
      body = `<g class="vsl-pl-spin">
        <circle class="vsl-pl-breathe" cx="50" cy="18" r="11" fill="${p}" />
        <circle class="vsl-pl-breathe-alt" cx="50" cy="82" r="11" fill="${q}" />
      </g>`;
      break;
    case 'grid-pulse': {
      const delays = [0, 0.15, 0.3, 0.15, 0.3, 0.45, 0.3, 0.45, 0.6];
      body = delays
        .map((d, idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          return `<circle class="vsl-pl-dot-pulse" style="animation-delay:${(-d).toFixed(2)}s" cx="${26 + col * 24}" cy="${26 + row * 24}" r="7.5" fill="${idx % 2 === 0 ? p : q}" />`;
        })
        .join('');
      break;
    }

    // Bars & Waves (7)
    case 'spinner-blades':
      body = Array.from({ length: 12 }, (_, i) => {
        const deg = i * 30;
        const delay = ((i / 12) * -1).toFixed(3);
        return `<rect class="vsl-pl-fade" style="animation-delay:${delay}s" x="46.5" y="10" width="7" height="20" rx="3.5" fill="${i % 3 === 0 ? q : p}" transform="rotate(${deg} 50 50)" />`;
      }).join('');
      break;
    case 'facebook-bars':
      body = [0, 1, 2]
        .map(
          (i) =>
            `<rect class="vsl-pl-bar-scale" style="animation-delay:${(i * 0.16).toFixed(2)}s" x="${21 + i * 22}" y="22" width="14" height="56" rx="4" fill="${i === 1 ? q : p}" />`
        )
        .join('');
      break;
    case 'wave-bars':
      body = [0, 1, 2, 3, 4]
        .map(
          (i) =>
            `<rect class="vsl-pl-bar-scale" style="animation-delay:${(i * 0.12).toFixed(2)}s" x="${14 + i * 16}" y="24" width="9" height="52" rx="4.5" fill="${i % 2 === 0 ? p : q}" />`
        )
        .join('');
      break;
    case 'equalizer':
      body = [0, 1, 2, 3, 4, 5, 6]
        .map(
          (i) =>
            `<rect class="vsl-pl-eq-bar" style="animation-delay:${((i * 0.17) % 0.85).toFixed(2)}s" x="${11 + i * 12}" y="22" width="7" height="56" rx="3.5" fill="${i % 2 === 0 ? p : q}" />`
        )
        .join('');
      break;
    case 'radial-bars':
      body = Array.from({ length: 8 }, (_, i) => {
        const deg = i * 45;
        return `<line class="vsl-pl-fade" style="animation-delay:${((i / 8) * -1).toFixed(2)}s" x1="50" y1="14" x2="50" y2="30" stroke="${i % 2 === 0 ? p : q}" stroke-width="${sw}" stroke-linecap="round" transform="rotate(${deg} 50 50)" />`;
      }).join('');
      break;
    case 'barcode-scan':
      body = `<rect x="10" y="43" width="80" height="14" rx="7" fill="${p}" fill-opacity="0.16" />
        <rect class="vsl-pl-slide-x" x="14" y="45" width="32" height="10" rx="5" fill="${p}" />
        <rect class="vsl-pl-slide-x-rev" x="54" y="45" width="18" height="10" rx="5" fill="${q}" fill-opacity="0.85" />`;
      break;
    case 'heartbeat':
      body = `<polyline points="8,54 26,54 34,32 45,74 56,22 66,64 74,54 92,54" fill="none" stroke="${q}" stroke-opacity="0.22" stroke-width="${Math.max(2, sw - 1)}" stroke-linecap="round" stroke-linejoin="round" />
        <polyline class="vsl-pl-dash-flow" points="8,54 26,54 34,32 45,74 56,22 66,64 74,54 92,54" fill="none" stroke="${p}" stroke-width="${Math.max(2, sw - 1)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="55 150" />`;
      break;

    // Geometric (8)
    case 'cube-grid': {
      const delays = [0.2, 0.3, 0.4, 0.1, 0.2, 0.3, 0, 0.1, 0.2];
      body = delays
        .map((d, idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          return `<rect class="vsl-pl-cube-pop" style="animation-delay:${d.toFixed(2)}s" x="${17 + col * 23}" y="${17 + row * 23}" width="19" height="19" rx="3.5" fill="${idx % 2 === 0 ? p : q}" />`;
        })
        .join('');
      break;
    }
    case 'blocks-chase':
      body = [
        { x: 18, y: 18, d: 0 },
        { x: 54, y: 18, d: -0.25 },
        { x: 54, y: 54, d: -0.5 },
        { x: 18, y: 54, d: -0.75 },
      ]
        .map(
          (b, i) =>
            `<rect class="vsl-pl-fade" style="animation-delay:${b.d}s" x="${b.x}" y="${b.y}" width="28" height="28" rx="6" fill="${i % 2 === 0 ? p : q}" />`
        )
        .join('');
      break;
    case 'folding-cube':
      body = `<g transform="rotate(45 50 50)">
        <rect class="vsl-pl-fade" style="animation-delay:0s" x="23" y="23" width="24" height="24" rx="3" fill="${p}" />
        <rect class="vsl-pl-fade" style="animation-delay:-0.25s" x="53" y="23" width="24" height="24" rx="3" fill="${q}" />
        <rect class="vsl-pl-fade" style="animation-delay:-0.5s" x="53" y="53" width="24" height="24" rx="3" fill="${p}" />
        <rect class="vsl-pl-fade" style="animation-delay:-0.75s" x="23" y="53" width="24" height="24" rx="3" fill="${q}" />
      </g>`;
      break;
    case 'hex-spin':
      body = `<polygon points="50,12 83,31 83,69 50,88 17,69 17,31" fill="none" stroke="${q}" stroke-opacity="0.2" stroke-width="${sw}" stroke-linejoin="round" />
        <polygon class="vsl-pl-dash-flow" points="50,12 83,31 83,69 50,88 17,69 17,31" fill="none" stroke="${p}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="86 150" />`;
      break;
    case 'prism-tri':
      body = `<polygon class="vsl-pl-spin" points="50,14 84,74 16,74" fill="none" stroke="${p}" stroke-width="${Math.max(2, sw - 1)}" stroke-linejoin="round" />
        <polygon class="vsl-pl-spin-rev" points="50,84 18,28 82,28" fill="none" stroke="${q}" stroke-opacity="0.82" stroke-width="${Math.max(2, sw - 2)}" stroke-linejoin="round" />`;
      break;
    case 'morph-square':
      body = `<rect class="vsl-pl-morph" x="24" y="24" width="52" height="52" rx="8" fill="none" stroke="${p}" stroke-width="${sw}" />
        <circle class="vsl-pl-breathe" cx="50" cy="50" r="10" fill="${q}" />`;
      break;
    case 'diamond-pulse':
      body = `<rect class="vsl-pl-breathe" x="23" y="23" width="54" height="54" rx="6" fill="none" stroke="${p}" stroke-width="${sw}" transform="rotate(45 50 50)" />
        <rect class="vsl-pl-breathe-alt" x="34" y="34" width="32" height="32" rx="4" fill="${q}" fill-opacity="0.82" transform="rotate(45 50 50)" />`;
      break;
    case 'wedges':
      body = `<g opacity="0.9">
        <path class="vsl-pl-spin" d="M50 50 L50 14 A36 36 0 0 1 86 50 Z" fill="${p}" fill-opacity="0.82" />
        <path class="vsl-pl-spin-med" d="M50 50 L86 50 A36 36 0 0 1 50 86 Z" fill="${q}" fill-opacity="0.72" />
        <path class="vsl-pl-spin-slow" d="M50 50 L50 86 A36 36 0 0 1 14 50 Z" fill="${p}" fill-opacity="0.52" />
        <path class="vsl-pl-spin-rev" d="M50 50 L14 50 A36 36 0 0 1 50 14 Z" fill="${q}" fill-opacity="0.4" />
      </g>`;
      break;

    // Mechanical & Orbit (7)
    case 'infinity': {
      const d =
        'M24.3 30C11.4 30 5 43.3 5 50s6.4 20 19.3 20c19.3 0 32.1-40 51.4-40C88.6 30 95 43.3 95 50s-6.4 20-19.3 20C56.4 70 43.6 30 24.3 30z';
      body = `<path d="${d}" fill="none" stroke="${q}" stroke-opacity="0.2" stroke-width="${sw}" stroke-linecap="round" />
        <path class="vsl-pl-infinity" d="${d}" fill="none" stroke="${p}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="105 151.6" />`;
      break;
    }
    case 'gear': {
      const gp = buildGearPath(50, 50, 38, 29, 8);
      body = `<g class="vsl-pl-spin-slow">
        <path d="${gp}" fill="${p}" />
        <circle cx="50" cy="50" r="15" fill="none" stroke="${q}" stroke-width="${Math.max(3, sw)}" />
        <circle cx="50" cy="50" r="11" fill="transparent" />
      </g>`;
      break;
    }
    case 'dual-gears': {
      const g1 = buildGearPath(36, 40, 24, 18, 8);
      const g2 = buildGearPath(67, 63, 20, 15, 7);
      body = `<g class="vsl-pl-spin-slow" style="transform-origin:36px 40px">
          <path d="${g1}" fill="${p}" />
          <circle cx="36" cy="40" r="7" fill="var(--vsl-pl-cutout, rgba(15,23,42,0.18))" />
        </g>
        <g class="vsl-pl-spin-rev" style="transform-origin:67px 63px">
          <path d="${g2}" fill="${q}" />
          <circle cx="67" cy="63" r="6" fill="var(--vsl-pl-cutout, rgba(15,23,42,0.18))" />
        </g>`;
      break;
    }
    case 'atom':
      body = `<g class="vsl-pl-spin-slow">
          <ellipse cx="50" cy="50" rx="38" ry="15" fill="none" stroke="${p}" stroke-width="${Math.max(2, sw - 2)}" />
          <ellipse cx="50" cy="50" rx="38" ry="15" fill="none" stroke="${q}" stroke-width="${Math.max(2, sw - 2)}" transform="rotate(60 50 50)" />
          <ellipse cx="50" cy="50" rx="38" ry="15" fill="none" stroke="${p}" stroke-opacity="0.72" stroke-width="${Math.max(2, sw - 2)}" transform="rotate(120 50 50)" />
        </g>
        <circle class="vsl-pl-breathe" cx="50" cy="50" r="8" fill="${q}" />`;
      break;
    case 'orbit-satellites':
      body = `<circle cx="50" cy="50" r="35" fill="none" stroke="${p}" stroke-opacity="0.22" stroke-width="2" stroke-dasharray="4 5" />
        <circle cx="50" cy="50" r="14" fill="${p}" />
        <g class="vsl-pl-spin">
          <circle cx="85" cy="50" r="7" fill="${q}" />
        </g>
        <g class="vsl-pl-spin-rev">
          <circle cx="24" cy="50" r="4.5" fill="${p}" fill-opacity="0.85" />
        </g>`;
      break;
    case 'hourglass':
      body = `<g class="vsl-pl-hourglass">
        <path d="M26 16 H74 L55 48 L74 84 H26 L45 48 Z" fill="none" stroke="${p}" stroke-width="${Math.max(3, sw - 1)}" stroke-linejoin="round" />
        <polygon points="34,22 66,22 50,45" fill="${q}" fill-opacity="0.85" />
        <polygon points="41,78 59,78 50,62" fill="${p}" fill-opacity="0.75" />
      </g>`;
      break;
    case 'radar-sweep':
      body = `<circle cx="50" cy="50" r="38" fill="none" stroke="${p}" stroke-opacity="0.24" stroke-width="2" />
        <circle cx="50" cy="50" r="24" fill="none" stroke="${p}" stroke-opacity="0.18" stroke-width="1.5" />
        <line x1="50" y1="12" x2="50" y2="88" stroke="${p}" stroke-opacity="0.14" stroke-width="1.5" />
        <line x1="12" y1="50" x2="88" y2="50" stroke="${p}" stroke-opacity="0.14" stroke-width="1.5" />
        <g class="vsl-pl-spin">
          <path d="M50 50 L50 12 A38 38 0 0 1 83 31 Z" fill="${q}" fill-opacity="0.45" />
          <line x1="50" y1="50" x2="50" y2="12" stroke="${p}" stroke-width="3" stroke-linecap="round" />
        </g>
        <circle class="vsl-pl-fade" cx="66" cy="34" r="3.5" fill="${q}" />
        <circle cx="50" cy="50" r="4" fill="${p}" />`;
      break;
  }

  return `<svg class="vsl-pl-svg vsl-pl-id-${id}" width="${s}" height="${s}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" style="background:transparent">${body}</svg>`;
}

export function renderPageLoaderOverlayHtml(raw?: Partial<PageLoadingSpinnerConfig>): string {
  const cfg = normalizePageLoadingSpinnerConfig(raw);
  if (!cfg.enabled) return '';
  const svg = renderPageLoadingSpinnerSvg(cfg.spinnerId, cfg.sizePx, cfg.strokeWidth);
  const labelHtml = cfg.showLabel
    ? `<span class="vsl-pl-label">${escapeHtml(cfg.labelText)}</span>`
    : '';
  return `<div id="vsl-page-loader" class="vsl-page-loader vsl-pl-bg-${cfg.backdropMode}" data-vsl-page-loader="true" data-spinner-id="${escapeHtml(cfg.spinnerId)}" data-min-ms="${cfg.minDisplayMs}" data-max-ms="${cfg.maxTimeoutMs}" role="status" aria-live="polite" aria-label="${escapeHtml(cfg.labelText || 'Loading page')}"><div class="vsl-pl-inner">${svg}${labelHtml}</div></div>`;
}

/** Shared CSS keyframes for all 40 transparent-background spinners (used in BOTH Studio preview and static export) */
export function buildPageLoaderSpinnerKeyframesCss(): string {
  return `
.vsl-pl-svg{display:block;overflow:visible;background:transparent}
.vsl-pl-spin{transform-origin:50px 50px;animation:vslPlSpin var(--vsl-pl-speed,1.1s) linear infinite}
.vsl-pl-spin-rev{transform-origin:50px 50px;animation:vslPlSpinRev calc(var(--vsl-pl-speed,1.1s) * 1.25) linear infinite}
.vsl-pl-spin-fast{transform-origin:50px 50px;animation:vslPlSpin calc(var(--vsl-pl-speed,1.1s) * 0.72) linear infinite}
.vsl-pl-spin-med{transform-origin:50px 50px;animation:vslPlSpin calc(var(--vsl-pl-speed,1.1s) * 1.55) linear infinite}
.vsl-pl-spin-slow{transform-origin:50px 50px;animation:vslPlSpin calc(var(--vsl-pl-speed,1.1s) * 2.2) linear infinite}
.vsl-pl-ripple-a{transform-origin:50px 50px;animation:vslPlRipple var(--vsl-pl-speed,1.1s) cubic-bezier(0,.2,.8,1) infinite}
.vsl-pl-ripple-b{transform-origin:50px 50px;animation:vslPlRipple var(--vsl-pl-speed,1.1s) cubic-bezier(0,.2,.8,1) calc(var(--vsl-pl-speed,1.1s) * -0.5) infinite}
.vsl-pl-ripple-c{transform-origin:50px 50px;animation:vslPlRipple var(--vsl-pl-speed,1.1s) cubic-bezier(0,.2,.8,1) calc(var(--vsl-pl-speed,1.1s) * -0.33) infinite}
.vsl-pl-breathe{transform-origin:50px 50px;animation:vslPlBreathe var(--vsl-pl-speed,1.1s) ease-in-out infinite}
.vsl-pl-breathe-alt{transform-origin:50px 50px;animation:vslPlBreathe var(--vsl-pl-speed,1.1s) ease-in-out calc(var(--vsl-pl-speed,1.1s) * -0.5) infinite}
.vsl-pl-dot-pulse{transform-box:fill-box;transform-origin:center;animation:vslPlDotPulse var(--vsl-pl-speed,1.1s) ease-in-out infinite}
.vsl-pl-bounce{animation:vslPlBounce var(--vsl-pl-speed,1.1s) ease-in-out infinite}
.vsl-pl-fade{animation:vslPlFade var(--vsl-pl-speed,1.1s) linear infinite}
.vsl-pl-wave-y{animation:vslPlWaveY var(--vsl-pl-speed,1.1s) ease-in-out infinite}
.vsl-pl-ball-drop{animation:vslPlBallDrop var(--vsl-pl-speed,1.1s) cubic-bezier(.45,.05,.55,.95) infinite}
.vsl-pl-shadow-pulse{transform-box:fill-box;transform-origin:center;animation:vslPlShadowPulse var(--vsl-pl-speed,1.1s) cubic-bezier(.45,.05,.55,.95) infinite}
.vsl-pl-cradle-l{animation:vslPlCradleL var(--vsl-pl-speed,1.1s) ease-in-out infinite}
.vsl-pl-cradle-r{animation:vslPlCradleR var(--vsl-pl-speed,1.1s) ease-in-out infinite}
.vsl-pl-bar-scale{transform-box:fill-box;transform-origin:center;animation:vslPlBarScale var(--vsl-pl-speed,1.1s) ease-in-out infinite}
.vsl-pl-eq-bar{transform-box:fill-box;transform-origin:center bottom;animation:vslPlEqBar var(--vsl-pl-speed,1.1s) ease-in-out infinite}
.vsl-pl-slide-x{animation:vslPlSlideX var(--vsl-pl-speed,1.1s) ease-in-out infinite alternate}
.vsl-pl-slide-x-rev{animation:vslPlSlideXRev var(--vsl-pl-speed,1.1s) ease-in-out infinite alternate}
.vsl-pl-dash-flow{animation:vslPlDashFlow calc(var(--vsl-pl-speed,1.1s) * 1.4) linear infinite}
.vsl-pl-infinity{animation:vslPlInfinity calc(var(--vsl-pl-speed,1.1s) * 1.5) linear infinite}
.vsl-pl-cube-pop{transform-box:fill-box;transform-origin:center;animation:vslPlCubePop var(--vsl-pl-speed,1.1s) ease-in-out infinite}
.vsl-pl-morph{transform-origin:50px 50px;animation:vslPlMorph calc(var(--vsl-pl-speed,1.1s) * 1.6) ease-in-out infinite}
.vsl-pl-hourglass{transform-origin:50px 50px;animation:vslPlHourglass calc(var(--vsl-pl-speed,1.1s) * 1.8) cubic-bezier(.65,0,.35,1) infinite}
@keyframes vslPlSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes vslPlSpinRev{from{transform:rotate(360deg)}to{transform:rotate(0deg)}}
@keyframes vslPlRipple{0%{transform:scale(0.08);opacity:1}100%{transform:scale(1);opacity:0}}
@keyframes vslPlBreathe{0%,100%{transform:scale(0.72);opacity:.72}50%{transform:scale(1.12);opacity:1}}
@keyframes vslPlDotPulse{0%,100%{transform:scale(0.5);opacity:.35}50%{transform:scale(1.12);opacity:1}}
@keyframes vslPlBounce{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-18px)}}
@keyframes vslPlFade{0%{opacity:1}100%{opacity:.14}}
@keyframes vslPlWaveY{0%,100%{transform:translateY(-18px) scale(0.75);opacity:.5}50%{transform:translateY(18px) scale(1.15);opacity:1}}
@keyframes vslPlBallDrop{0%,100%{transform:translateY(0) scaleY(1)}46%{transform:translateY(34px) scale(1.12,.86)}55%{transform:translateY(34px) scale(1.16,.82)}}
@keyframes vslPlShadowPulse{0%,100%{transform:scaleX(0.55);opacity:.2}50%{transform:scaleX(1.2);opacity:.55}}
@keyframes vslPlCradleL{0%,50%,100%{transform:translate(0,0)}25%{transform:translate(-13px,-8px)}}
@keyframes vslPlCradleR{0%,50%,100%{transform:translate(0,0)}75%{transform:translate(13px,-8px)}}
@keyframes vslPlBarScale{0%,100%{transform:scaleY(0.38);opacity:.5}50%{transform:scaleY(1);opacity:1}}
@keyframes vslPlEqBar{0%,100%{transform:scaleY(0.22)}35%{transform:scaleY(1)}65%{transform:scaleY(0.55)}}
@keyframes vslPlSlideX{0%{transform:translateX(0)}100%{transform:translateX(40px)}}
@keyframes vslPlSlideXRev{0%{transform:translateX(0)}100%{transform:translateX(-34px)}}
@keyframes vslPlDashFlow{from{stroke-dashoffset:205}to{stroke-dashoffset:0}}
@keyframes vslPlInfinity{from{stroke-dashoffset:256.6}to{stroke-dashoffset:0}}
@keyframes vslPlCubePop{0%,70%,100%{transform:scale(1);opacity:1}35%{transform:scale(0.2);opacity:.22}}
@keyframes vslPlMorph{0%,100%{transform:rotate(0deg);rx:6px}50%{transform:rotate(180deg) scale(0.84);rx:26px}}
@keyframes vslPlHourglass{0%{transform:rotate(0deg)}45%,55%{transform:rotate(180deg)}95%,100%{transform:rotate(360deg)}}`;
}

export function buildPageLoaderStaticCss(raw?: Partial<PageLoadingSpinnerConfig>): string {
  const cfg = normalizePageLoadingSpinnerConfig(raw);
  if (!cfg.enabled) return '';

  const lightPrimary = cfg.autoThemeColors ? 'var(--accent, #2563eb)' : cfg.lightPrimaryColor;
  const lightSecondary = cfg.autoThemeColors ? 'var(--ink, #0f172a)' : cfg.lightSecondaryColor;
  const darkPrimary = cfg.autoThemeColors ? 'var(--accent, #38bdf8)' : cfg.darkPrimaryColor;
  const darkSecondary = cfg.autoThemeColors ? 'var(--ink, #e2e8f0)' : cfg.darkSecondaryColor;
  const alpha = Math.max(0, Math.min(0.65, cfg.backdropOpacityPct / 100));

  const bgLight =
    cfg.backdropMode === 'transparent'
      ? 'transparent'
      : cfg.backdropMode === 'subtle-glass'
      ? `rgba(255,255,255,${Math.max(0.08, alpha).toFixed(2)})`
      : `rgba(248,250,252,${Math.max(0.25, alpha).toFixed(2)})`;
  const bgDark =
    cfg.backdropMode === 'transparent'
      ? 'transparent'
      : cfg.backdropMode === 'subtle-glass'
      ? `rgba(2,6,23,${Math.max(0.12, alpha).toFixed(2)})`
      : `rgba(2,6,23,${Math.max(0.32, alpha).toFixed(2)})`;
  const blurCss =
    cfg.backdropMode === 'transparent'
      ? ''
      : 'backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);';

  return `
:root{--vsl-pl-primary:${lightPrimary};--vsl-pl-secondary:${lightSecondary};--vsl-pl-speed:${cfg.speedSec}s;--vsl-pl-stroke:${cfg.strokeWidth};--vsl-pl-bg:${bgLight};--vsl-pl-ink:var(--ink,#0f172a);--vsl-pl-cutout:rgba(255,255,255,0.65)}
html[data-theme="dark"],.dark{--vsl-pl-primary:${darkPrimary};--vsl-pl-secondary:${darkSecondary};--vsl-pl-bg:${bgDark};--vsl-pl-ink:var(--ink,#f1f5f9);--vsl-pl-cutout:rgba(2,6,23,0.75)}
.vsl-page-loader{position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;background:var(--vsl-pl-bg,transparent);${blurCss}pointer-events:none;opacity:1;visibility:visible;transition:opacity .32s cubic-bezier(.22,1,.36,1),visibility .32s ease}
.vsl-page-loader.is-loaded{opacity:0;visibility:hidden}
.vsl-pl-inner{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px;background:transparent}
.vsl-pl-label{font-size:.78rem;font-weight:600;letter-spacing:.04em;color:var(--vsl-pl-ink,#0f172a);background:transparent}
${buildPageLoaderSpinnerKeyframesCss()}`;
}

export function buildPageLoaderStaticJs(raw?: Partial<PageLoadingSpinnerConfig>): string {
  const cfg = normalizePageLoadingSpinnerConfig(raw);
  if (!cfg.enabled) return '';
  return `
  (function initPageLoader(){
    var el = document.getElementById('vsl-page-loader');
    if (!el) return;
    var startedAt = Date.now();
    var minMs = parseInt(el.getAttribute('data-min-ms') || '${cfg.minDisplayMs}', 10) || 0;
    var maxMs = parseInt(el.getAttribute('data-max-ms') || '${cfg.maxTimeoutMs}', 10) || 4500;
    var dismissed = false;
    function hideLoader(){
      if (dismissed) return;
      dismissed = true;
      el.classList.add('is-loaded');
      el.setAttribute('aria-hidden', 'true');
    }
    function scheduleHide(){
      var elapsed = Date.now() - startedAt;
      var wait = Math.max(0, minMs - elapsed);
      if (wait > 0) {
        window.setTimeout(hideLoader, wait);
      } else {
        hideLoader();
      }
    }
    if (document.readyState === 'complete') {
      scheduleHide();
    } else {
      window.addEventListener('load', scheduleHide, { once: true });
      window.setTimeout(hideLoader, maxMs);
    }
    window.addEventListener('pageshow', function(ev){
      if (ev && ev.persisted) hideLoader();
    });
    document.addEventListener('click', function(ev){
      var target = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!target) return;
      if (target.target === '_blank' || target.hasAttribute('download')) return;
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.defaultPrevented) return;
      var href = target.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#' || /^mailto:|^tel:|^javascript:/i.test(href)) return;
      try {
        var resolved = new URL(href, window.location.href);
        if (resolved.origin !== window.location.origin) return;
        if (resolved.pathname === window.location.pathname && resolved.search === window.location.search) return;
        dismissed = false;
        el.removeAttribute('aria-hidden');
        el.classList.remove('is-loaded');
        window.setTimeout(hideLoader, maxMs);
      } catch (_e) {}
    }, true);
  })();`;
}
