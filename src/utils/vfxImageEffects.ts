import type { VfxImageEffectConfig, VfxImageEffectId } from '../types/cms';
import { escapeHtml, sanitizeCssColor } from './security';

export interface VfxImageEffectPresetMeta {
  id: VfxImageEffectId;
  label: string;
  shortLabel: string;
  category: 'Glitch' | 'Optical' | 'Stylized' | 'Motion';
  description: string;
  defaultIntensity: number;
  defaultSpeed: number;
  defaultScale: number;
  defaultAngleDeg: number;
  defaultPrimaryColor: string;
  defaultSecondaryColor: string;
}

export const VFX_IMAGE_EFFECT_PRESETS: VfxImageEffectPresetMeta[] = [
  {
    id: 'vfx-glitch',
    label: 'Digital Glitch',
    shortLabel: 'Glitch',
    category: 'Glitch',
    description: 'Horizontal slice tears with temporal jitter bursts (vfx-js glitch)',
    defaultIntensity: 62,
    defaultSpeed: 1.2,
    defaultScale: 42,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#ff2a6d',
    defaultSecondaryColor: '#05d9e8',
  },
  {
    id: 'vfx-rgb-shift',
    label: 'RGB Channel Shift',
    shortLabel: 'RGB Shift',
    category: 'Optical',
    description: 'Directional red, green & blue channel separation (vfx-js rgbShift)',
    defaultIntensity: 55,
    defaultSpeed: 1.0,
    defaultScale: 38,
    defaultAngleDeg: 18,
    defaultPrimaryColor: '#ff3b30',
    defaultSecondaryColor: '#00c7ff',
  },
  {
    id: 'vfx-rgb-glitch',
    label: 'RGB Scan Glitch',
    shortLabel: 'RGB Glitch',
    category: 'Glitch',
    description: 'Chromatic channel tearing synchronized with signal spikes (vfx-js rgbGlitch)',
    defaultIntensity: 68,
    defaultSpeed: 1.4,
    defaultScale: 50,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#f43f5e',
    defaultSecondaryColor: '#38bdf8',
  },
  {
    id: 'vfx-halftone',
    label: 'Halftone Dots',
    shortLabel: 'Halftone',
    category: 'Stylized',
    description: 'Print-style luminance dot raster screen (vfx-js halftone)',
    defaultIntensity: 78,
    defaultSpeed: 0.6,
    defaultScale: 46,
    defaultAngleDeg: 22,
    defaultPrimaryColor: '#0f172a',
    defaultSecondaryColor: '#f8fafc',
  },
  {
    id: 'vfx-duotone',
    label: 'Duotone Ink Map',
    shortLabel: 'Duotone',
    category: 'Stylized',
    description: 'Two-tone shadow and highlight color grading (vfx-js duotone)',
    defaultIntensity: 85,
    defaultSpeed: 0.5,
    defaultScale: 50,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#1e1b4b',
    defaultSecondaryColor: '#38bdf8',
  },
  {
    id: 'vfx-sinewave',
    label: 'Sinewave Warp',
    shortLabel: 'Sinewave',
    category: 'Motion',
    description: 'Continuous liquid sinusoidal wave displacement (vfx-js sinewave)',
    defaultIntensity: 54,
    defaultSpeed: 1.3,
    defaultScale: 48,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#38bdf8',
    defaultSecondaryColor: '#818cf8',
  },
  {
    id: 'vfx-pixelate',
    label: 'Mosaic Pixelate',
    shortLabel: 'Pixelate',
    category: 'Stylized',
    description: 'Crisp retro mosaic pixel block quantization (vfx-js pixelate)',
    defaultIntensity: 64,
    defaultSpeed: 0.8,
    defaultScale: 45,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#2563eb',
    defaultSecondaryColor: '#0f172a',
  },
  {
    id: 'vfx-scanline',
    label: 'CRT Scanlines',
    shortLabel: 'Scanlines',
    category: 'Optical',
    description: 'Analog broadcast scanlines with rolling sync bar (vfx-js scanline)',
    defaultIntensity: 66,
    defaultSpeed: 1.1,
    defaultScale: 40,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#22d3ee',
    defaultSecondaryColor: '#020617',
  },
  {
    id: 'vfx-ascii',
    label: 'ASCII Glyph Matrix',
    shortLabel: 'ASCII',
    category: 'Stylized',
    description: 'Real-time luminance-mapped monospaced character art (vfx-js ascii)',
    defaultIntensity: 82,
    defaultSpeed: 0.8,
    defaultScale: 46,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#34d399',
    defaultSecondaryColor: '#020617',
  },
  {
    id: 'vfx-bloom',
    label: 'Luminous Bloom',
    shortLabel: 'Bloom',
    category: 'Optical',
    description: 'Soft-knee glowing highlight aura and dreamy exposure (vfx-js bloom)',
    defaultIntensity: 70,
    defaultSpeed: 0.9,
    defaultScale: 55,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#fde68a',
    defaultSecondaryColor: '#60a5fa',
  },
  {
    id: 'vfx-matrix',
    label: 'Digital Matrix Rain',
    shortLabel: 'Matrix',
    category: 'Motion',
    description: 'Falling neon phosphor glyph cascades masked by photo brightness',
    defaultIntensity: 74,
    defaultSpeed: 1.35,
    defaultScale: 44,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#22c55e',
    defaultSecondaryColor: '#020617',
  },
  {
    id: 'vfx-pixel-sort',
    label: 'Threshold Pixel Sort',
    shortLabel: 'Pixel Sort',
    category: 'Glitch',
    description: 'Directional luminance streaking across high-energy bands (vfx-js pixelSort)',
    defaultIntensity: 65,
    defaultSpeed: 0.9,
    defaultScale: 52,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#f472b6',
    defaultSecondaryColor: '#38bdf8',
  },
  {
    id: 'vfx-jpeg-glitch',
    label: 'Bad JPEG DCT',
    shortLabel: 'JPEG Glitch',
    category: 'Glitch',
    description: 'Corrupted macroblock offsets and chroma compression bands (vfx-js jpegGlitch)',
    defaultIntensity: 68,
    defaultSpeed: 1.15,
    defaultScale: 50,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#f97316',
    defaultSecondaryColor: '#06b6d4',
  },
  {
    id: 'vfx-voronoi',
    label: 'Voronoi Glass Cells',
    shortLabel: 'Voronoi',
    category: 'Stylized',
    description: 'Faceted stained-glass cellular refraction tessellation (vfx-js voronoi)',
    defaultIntensity: 72,
    defaultSpeed: 0.7,
    defaultScale: 46,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#a855f7',
    defaultSecondaryColor: '#0ea5e9',
  },
  {
    id: 'vfx-fluid',
    label: 'Interactive Fluid Ripple',
    shortLabel: 'Fluid',
    category: 'Motion',
    description: 'Swirling concentric liquid ripples reactive to pointer motion (vfx-js fluid)',
    defaultIntensity: 60,
    defaultSpeed: 1.25,
    defaultScale: 50,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#38bdf8',
    defaultSecondaryColor: '#c084fc',
  },
  {
    id: 'vfx-rainbow',
    label: 'Iridescent Rainbow',
    shortLabel: 'Rainbow',
    category: 'Optical',
    description: 'Animated prismatic spectrum sweep across highlights (vfx-js rainbow)',
    defaultIntensity: 62,
    defaultSpeed: 1.1,
    defaultScale: 48,
    defaultAngleDeg: 35,
    defaultPrimaryColor: '#f43f5e',
    defaultSecondaryColor: '#38bdf8',
  },
  {
    id: 'vfx-light-streak',
    label: 'Anamorphic Light Streaks',
    shortLabel: 'Light Streak',
    category: 'Optical',
    description: 'Cinematic directional lens flare streaks sweeping across highlights',
    defaultIntensity: 68,
    defaultSpeed: 1.0,
    defaultScale: 52,
    defaultAngleDeg: 24,
    defaultPrimaryColor: '#60a5fa',
    defaultSecondaryColor: '#fbbf24',
  },
  {
    id: 'vfx-vignette-film',
    label: 'Cinema Film & Vignette',
    shortLabel: 'Film Grain',
    category: 'Optical',
    description: 'Organic analog 35mm grain with warm vignette optical falloff',
    defaultIntensity: 66,
    defaultSpeed: 1.0,
    defaultScale: 44,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#f59e0b',
    defaultSecondaryColor: '#090d16',
  },
  {
    id: 'vfx-particle-burst',
    label: 'Luminous Particle Scatter',
    shortLabel: 'Particles',
    category: 'Motion',
    description: 'Floating luminous image-colored dots drifting gently over the frame',
    defaultIntensity: 66,
    defaultSpeed: 1.2,
    defaultScale: 48,
    defaultAngleDeg: 0,
    defaultPrimaryColor: '#38bdf8',
    defaultSecondaryColor: '#f472b6',
  },
  {
    id: 'vfx-invert-prism',
    label: 'Prism Solarize Invert',
    shortLabel: 'Solarize',
    category: 'Stylized',
    description: 'High-contrast solarized color inversion with neon edge tinting',
    defaultIntensity: 74,
    defaultSpeed: 0.9,
    defaultScale: 50,
    defaultAngleDeg: 140,
    defaultPrimaryColor: '#ec4899',
    defaultSecondaryColor: '#06b6d4',
  },
];

const VALID_VFX_IDS = new Set<VfxImageEffectId>(VFX_IMAGE_EFFECT_PRESETS.map((p) => p.id));

export function getVfxEffectPreset(id?: VfxImageEffectId): VfxImageEffectPresetMeta {
  return VFX_IMAGE_EFFECT_PRESETS.find((p) => p.id === id) || VFX_IMAGE_EFFECT_PRESETS[0];
}

export function createDefaultVfxImageEffect(
  effectId: VfxImageEffectId = 'vfx-glitch'
): VfxImageEffectConfig {
  const preset = getVfxEffectPreset(effectId);
  return {
    enabled: false,
    effectId: preset.id,
    intensity: preset.defaultIntensity,
    speed: preset.defaultSpeed,
    scale: preset.defaultScale,
    angleDeg: preset.defaultAngleDeg,
    primaryColor: preset.defaultPrimaryColor,
    secondaryColor: preset.defaultSecondaryColor,
    trigger: 'always',
    interactivePointer: true,
  };
}

export function normalizeVfxImageEffect(
  raw?: Partial<VfxImageEffectConfig>
): VfxImageEffectConfig {
  const effectId: VfxImageEffectId =
    raw?.effectId && VALID_VFX_IDS.has(raw.effectId) ? raw.effectId : 'vfx-glitch';
  const preset = getVfxEffectPreset(effectId);
  const trigger =
    raw?.trigger === 'hover' || raw?.trigger === 'scroll' || raw?.trigger === 'always'
      ? raw.trigger
      : 'always';
  return {
    enabled: Boolean(raw?.enabled),
    effectId,
    intensity: Math.max(0, Math.min(100, Math.round(Number(raw?.intensity ?? preset.defaultIntensity)))),
    speed: Math.max(0.1, Math.min(3, Number(raw?.speed ?? preset.defaultSpeed) || preset.defaultSpeed)),
    scale: Math.max(5, Math.min(100, Math.round(Number(raw?.scale ?? preset.defaultScale)))),
    angleDeg: ((Math.round(Number(raw?.angleDeg ?? preset.defaultAngleDeg)) % 360) + 360) % 360,
    primaryColor: sanitizeCssColor(raw?.primaryColor, preset.defaultPrimaryColor),
    secondaryColor: sanitizeCssColor(raw?.secondaryColor, preset.defaultSecondaryColor),
    trigger,
    interactivePointer: raw?.interactivePointer !== false,
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Renders any of the 20 VFX-JS image effects onto a Canvas 2D context.
 * Used both for the live editor preview AND thumbnail previews.
 */
export function renderVfxImageCanvasFrame(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLCanvasElement,
  w: number,
  h: number,
  cfg: VfxImageEffectConfig,
  timeSec: number,
  pointer: { x: number; y: number; active: boolean } = { x: 0.5, y: 0.5, active: false }
): void {
  if (w <= 0 || h <= 0) return;
  const k = cfg.intensity / 100;
  const t = timeSec * cfg.speed;
  const sc = cfg.scale / 100;
  const rad = (cfg.angleDeg * Math.PI) / 180;
  const px = pointer.active && cfg.interactivePointer ? pointer.x : 0.5;
  const py = pointer.active && cfg.interactivePointer ? pointer.y : 0.5;

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;

  const drawCover = (dx = 0, dy = 0, scaleMul = 1) => {
    const sw = 'naturalWidth' in source ? source.naturalWidth || w : source.width || w;
    const sh = 'naturalHeight' in source ? source.naturalHeight || h : source.height || h;
    const ratio = Math.max(w / sw, h / sh) * scaleMul;
    const dw = sw * ratio;
    const dh = sh * ratio;
    const ox = (w - dw) / 2 + dx;
    const oy = (h - dh) / 2 + dy;
    ctx.drawImage(source, ox, oy, dw, dh);
  };

  switch (cfg.effectId) {
    case 'vfx-glitch': {
      drawCover();
      const slices = Math.max(4, Math.round(6 + sc * 14));
      const burst = Math.sin(t * 5.2) * Math.cos(t * 2.7);
      const amp = (4 + k * 24) * (0.45 + 0.55 * Math.abs(burst));
      for (let i = 0; i < slices; i++) {
        const y = Math.floor((i / slices) * h);
        const sh = Math.max(2, Math.ceil(h / slices));
        const seed = Math.sin(i * 19.3 + Math.floor(t * 9) * 3.1);
        if (Math.abs(seed) > 0.35) {
          const shift = Math.round(seed * amp);
          ctx.drawImage(ctx.canvas, 0, y, w, sh, shift, y, w, sh);
          ctx.fillStyle = seed > 0 ? `${cfg.primaryColor}2b` : `${cfg.secondaryColor}2b`;
          ctx.fillRect(0, y, w, Math.min(sh, 3));
        }
      }
      break;
    }

    case 'vfx-rgb-shift': {
      const dist = (2 + k * 14) * (pointer.active ? 0.8 + Math.abs(px - 0.5) * 1.4 : 1);
      const dx = Math.cos(rad) * dist;
      const dy = Math.sin(rad) * dist;
      drawCover();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.58 * k + 0.15;
      ctx.filter = 'saturate(2.2) hue-rotate(-25deg)';
      drawCover(-dx, -dy);
      ctx.filter = 'saturate(2.2) hue-rotate(175deg)';
      drawCover(dx, dy);
      ctx.filter = 'none';
      break;
    }

    case 'vfx-rgb-glitch': {
      drawCover();
      const shift = 4 + k * 18;
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.6;
      ctx.filter = 'contrast(1.25) saturate(2.5) hue-rotate(-30deg)';
      drawCover(-shift * Math.sin(t * 4), 0);
      ctx.filter = 'contrast(1.25) saturate(2.5) hue-rotate(165deg)';
      drawCover(shift * Math.cos(t * 3.4), 0);
      ctx.filter = 'none';
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      const bands = Math.max(3, Math.round(4 + sc * 8));
      for (let i = 0; i < bands; i++) {
        const y = Math.floor(((i * 0.27 + t * 0.45) % 1) * h);
        const bh = Math.max(2, Math.round(3 + k * 9));
        const ox = Math.sin(t * 14 + i * 7) * shift * 1.3;
        ctx.drawImage(ctx.canvas, 0, y, w, bh, ox, y, w, bh);
      }
      break;
    }

    case 'vfx-halftone': {
      const step = Math.max(4, Math.round(14 - sc * 9));
      drawCover();
      const imgData = ctx.getImageData(0, 0, w, h).data;
      ctx.fillStyle = cfg.secondaryColor;
      ctx.fillRect(0, 0, w, h);
      const [pr, pg, pb] = hexToRgb(cfg.primaryColor);
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          const ix = (Math.floor(y) * w + Math.floor(x)) * 4;
          const r = imgData[ix] || 0;
          const g = imgData[ix + 1] || 0;
          const b = imgData[ix + 2] || 0;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const radius = Math.max(0.5, (1 - lum) * (step * 0.56) * (0.55 + k * 0.6));
          ctx.fillStyle = `rgb(${Math.round(r * 0.45 + pr * 0.55)},${Math.round(g * 0.45 + pg * 0.55)},${Math.round(b * 0.45 + pb * 0.55)})`;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'vfx-duotone': {
      drawCover();
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;
      const [r1, g1, b1] = hexToRgb(cfg.primaryColor);
      const [r2, g2, b2] = hexToRgb(cfg.secondaryColor);
      for (let i = 0; i < d.length; i += 4) {
        const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        const nr = r1 + (r2 - r1) * lum;
        const ng = g1 + (g2 - g1) * lum;
        const nb = b1 + (b2 - b1) * lum;
        d[i] = d[i] * (1 - k) + nr * k;
        d[i + 1] = d[i + 1] * (1 - k) + ng * k;
        d[i + 2] = d[i + 2] * (1 - k) + nb * k;
      }
      ctx.putImageData(img, 0, 0);
      break;
    }

    case 'vfx-sinewave': {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (octx) {
        const sw = 'naturalWidth' in source ? source.naturalWidth || w : source.width || w;
        const sh = 'naturalHeight' in source ? source.naturalHeight || h : source.height || h;
        const ratio = Math.max(w / sw, h / sh);
        octx.drawImage(source, (w - sw * ratio) / 2, (h - sh * ratio) / 2, sw * ratio, sh * ratio);
        const stripH = 2;
        const freq = 0.02 + sc * 0.08;
        const amp = 2 + k * 18;
        for (let y = 0; y < h; y += stripH) {
          const wave = Math.sin(y * freq + t * 3.4 + py * 4) * amp;
          ctx.drawImage(off, 0, y, w, stripH, wave, y, w, stripH);
        }
      }
      break;
    }

    case 'vfx-pixelate': {
      const block = Math.max(3, Math.round(3 + (1 - sc * 0.5) * k * 24));
      const pw = Math.max(8, Math.round(w / block));
      const ph = Math.max(8, Math.round(h / block));
      const off = document.createElement('canvas');
      off.width = pw;
      off.height = ph;
      const octx = off.getContext('2d');
      if (octx) {
        const sw = 'naturalWidth' in source ? source.naturalWidth || pw : source.width || pw;
        const sh = 'naturalHeight' in source ? source.naturalHeight || ph : source.height || ph;
        const ratio = Math.max(pw / sw, ph / sh);
        octx.drawImage(source, (pw - sw * ratio) / 2, (ph - sh * ratio) / 2, sw * ratio, sh * ratio);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, pw, ph, 0, 0, w, h);
      }
      break;
    }

    case 'vfx-scanline': {
      drawCover();
      const gap = Math.max(2, Math.round(7 - sc * 4));
      ctx.fillStyle = `rgba(2, 6, 23, ${(0.18 + k * 0.42).toFixed(2)})`;
      for (let y = 0; y < h; y += gap) {
        ctx.fillRect(0, y, w, Math.max(1, Math.floor(gap * 0.48)));
      }
      const barY = ((t * 55) % (h + 40)) - 20;
      const grad = ctx.createLinearGradient(0, barY - 16, 0, barY + 16);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(0.5, `${cfg.primaryColor}40`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, barY - 16, w, 32);
      break;
    }

    case 'vfx-ascii': {
      const cell = Math.max(6, Math.round(14 - sc * 7));
      drawCover();
      const data = ctx.getImageData(0, 0, w, h).data;
      ctx.fillStyle = cfg.secondaryColor;
      ctx.fillRect(0, 0, w, h);
      const chars = ' .:-=+*#%@';
      ctx.font = `700 ${cell}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textBaseline = 'top';
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          const ix = (Math.floor(y) * w + Math.floor(x)) * 4;
          const r = data[ix] || 0;
          const g = data[ix + 1] || 0;
          const b = data[ix + 2] || 0;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const ch = chars[Math.min(chars.length - 1, Math.floor(lum * chars.length))];
          ctx.fillStyle = k > 0.7 ? cfg.primaryColor : `rgb(${r},${g},${b})`;
          ctx.fillText(ch, x, y);
        }
      }
      break;
    }

    case 'vfx-bloom': {
      drawCover();
      ctx.globalCompositeOperation = 'screen';
      ctx.filter = `blur(${Math.round(4 + sc * 14)}px) brightness(${(1.05 + k * 0.65).toFixed(2)}) saturate(1.4)`;
      ctx.globalAlpha = 0.35 + k * 0.45;
      drawCover();
      ctx.filter = 'none';
      const glow = ctx.createRadialGradient(w * px, h * py, 8, w * px, h * py, Math.max(w, h) * 0.65);
      glow.addColorStop(0, `${cfg.primaryColor}45`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'vfx-matrix': {
      ctx.filter = 'brightness(0.55) contrast(1.25) saturate(0.5)';
      drawCover();
      ctx.filter = 'none';
      const colW = Math.max(8, Math.round(16 - sc * 7));
      const glyphs = '01アイウエオカキクケコ∑∆Ω';
      ctx.font = `700 ${colW - 1}px ui-monospace, monospace`;
      const cols = Math.ceil(w / colW);
      for (let c = 0; c < cols; c++) {
        const dropY = ((t * (50 + (c % 5) * 18) + c * 37) % (h + 80)) - 40;
        for (let j = 0; j < 6; j++) {
          const gy = dropY - j * colW;
          if (gy < -colW || gy > h) continue;
          const alpha = Math.max(0, (1 - j / 6) * (0.35 + k * 0.65));
          ctx.fillStyle = j === 0 ? '#ffffff' : cfg.primaryColor;
          ctx.globalAlpha = alpha;
          const ch = glyphs[(c * 7 + j + Math.floor(t * 6)) % glyphs.length];
          ctx.fillText(ch, c * colW, gy);
        }
      }
      break;
    }

    case 'vfx-pixel-sort': {
      drawCover();
      const bands = Math.max(12, Math.round(18 + sc * 42));
      const bandH = Math.max(1, h / bands);
      for (let i = 0; i < bands; i++) {
        const y = Math.floor(i * bandH);
        const sh = Math.max(1, Math.ceil(bandH));
        const wave = Math.sin(i * 0.75 + t * 1.8);
        if (wave > 0.12) {
          const stretch = Math.round(wave * k * (w * 0.28));
          const sx = Math.floor((0.2 + 0.5 * ((i * 0.19) % 1)) * w);
          ctx.drawImage(ctx.canvas, sx, y, Math.max(4, Math.round(w * 0.12)), sh, sx, y, stretch + 12, sh);
        }
      }
      break;
    }

    case 'vfx-jpeg-glitch': {
      drawCover();
      const block = Math.max(8, Math.round(28 - sc * 18));
      const count = Math.max(4, Math.round(6 + k * 24));
      for (let i = 0; i < count; i++) {
        const seed = Math.sin(i * 43.1 + Math.floor(t * 5) * 11.7);
        const bx = Math.floor(Math.abs(seed * 997) % Math.max(1, w - block));
        const by = Math.floor(Math.abs(Math.cos(i * 21.3 + Math.floor(t * 4)) * 991) % Math.max(1, h - block));
        const ox = Math.round(seed * (8 + k * 22));
        ctx.drawImage(ctx.canvas, bx, by, block * 2, block, bx + ox, by, block * 2, block);
        ctx.fillStyle = i % 2 === 0 ? `${cfg.primaryColor}33` : `${cfg.secondaryColor}33`;
        ctx.fillRect(bx + ox, by, block * 2, 2);
      }
      break;
    }

    case 'vfx-voronoi': {
      drawCover();
      const imgData = ctx.getImageData(0, 0, w, h).data;
      const cell = Math.max(10, Math.round(32 - sc * 18));
      const cols = Math.ceil(w / cell);
      const rows = Math.ceil(h / cell);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = Math.min(w - 1, Math.floor((c + 0.5 + Math.sin(r * 3.1 + t) * 0.18) * cell));
          const cy = Math.min(h - 1, Math.floor((r + 0.5 + Math.cos(c * 2.7 + t) * 0.18) * cell));
          const ix = (cy * w + cx) * 4;
          ctx.fillStyle = `rgb(${imgData[ix] || 0},${imgData[ix + 1] || 0},${imgData[ix + 2] || 0})`;
          ctx.beginPath();
          ctx.moveTo(c * cell, r * cell);
          ctx.lineTo((c + 1) * cell + Math.sin(r + t) * 3, r * cell);
          ctx.lineTo((c + 1) * cell, (r + 1) * cell + Math.cos(c + t) * 3);
          ctx.lineTo(c * cell, (r + 1) * cell);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${(0.14 + k * 0.24).toFixed(2)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
      break;
    }

    case 'vfx-fluid': {
      drawCover();
      const rings = Math.max(4, Math.round(5 + sc * 7));
      const cx = w * px;
      const cy = h * py;
      const maxR = Math.hypot(w, h) * 0.62;
      ctx.globalCompositeOperation = 'overlay';
      for (let i = 0; i < rings; i++) {
        const phase = ((i / rings + t * 0.28) % 1) * maxR;
        ctx.strokeStyle = i % 2 === 0 ? cfg.primaryColor : cfg.secondaryColor;
        ctx.globalAlpha = (1 - phase / maxR) * (0.28 + k * 0.5);
        ctx.lineWidth = 3 + k * 8;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(2, phase), 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'vfx-rainbow': {
      drawCover();
      const shift = (t * 60) % 360;
      const x1 = w / 2 + Math.cos(rad) * w;
      const y1 = h / 2 + Math.sin(rad) * h;
      const grad = ctx.createLinearGradient(w - x1, h - y1, x1, y1);
      for (let i = 0; i <= 6; i++) {
        grad.addColorStop(i / 6, `hsl(${(shift + i * 60) % 360}, 92%, 60%)`);
      }
      ctx.globalCompositeOperation = 'color';
      ctx.globalAlpha = 0.25 + k * 0.6;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'vfx-light-streak': {
      drawCover();
      ctx.globalCompositeOperation = 'screen';
      const count = Math.max(2, Math.round(2 + sc * 5));
      for (let i = 0; i < count; i++) {
        const pos = ((i / count + t * 0.18 + px * 0.25) % 1.4) - 0.2;
        const cx = pos * w;
        const cy = h * (0.25 + (i % 3) * 0.24);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rad);
        const g = ctx.createLinearGradient(-w * 0.6, 0, w * 0.6, 0);
        g.addColorStop(0, 'transparent');
        g.addColorStop(0.5, i % 2 === 0 ? cfg.primaryColor : cfg.secondaryColor);
        g.addColorStop(1, 'transparent');
        ctx.globalAlpha = 0.22 + k * 0.55;
        ctx.fillStyle = g;
        ctx.fillRect(-w * 0.6, -(3 + k * 8), w * 1.2, 6 + k * 16);
        ctx.restore();
      }
      break;
    }

    case 'vfx-vignette-film': {
      ctx.filter = `contrast(${(1.04 + k * 0.22).toFixed(2)}) sepia(${(k * 0.28).toFixed(2)})`;
      drawCover();
      ctx.filter = 'none';
      const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.22, w / 2, h / 2, Math.max(w, h) * 0.74);
      vg.addColorStop(0, 'transparent');
      vg.addColorStop(1, `rgba(5, 8, 18, ${(0.35 + k * 0.55).toFixed(2)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
      const specks = Math.round(45 + sc * 120);
      ctx.fillStyle = `rgba(255,255,255,${(0.08 + k * 0.16).toFixed(2)})`;
      for (let i = 0; i < specks; i++) {
        const gx = Math.abs(Math.sin(i * 12.9898 + t * 7.1) * 43758.5453) % 1;
        const gy = Math.abs(Math.cos(i * 78.233 + t * 5.3) * 19341.23) % 1;
        ctx.fillRect(gx * w, gy * h, 1.4, 1.4);
      }
      break;
    }

    case 'vfx-particle-burst': {
      ctx.globalAlpha = 1 - k * 0.35;
      drawCover();
      ctx.globalAlpha = 1;
      const dots = Math.max(24, Math.round(36 + sc * 85));
      for (let i = 0; i < dots; i++) {
        const bx = ((i * 0.6180339) % 1) * w;
        const by = ((i * 0.381966 + t * 0.08) % 1) * h;
        const driftX = Math.sin(t * 2.1 + i) * (4 + k * 14);
        const driftY = Math.cos(t * 1.7 + i * 1.3) * (4 + k * 14);
        ctx.fillStyle = i % 2 === 0 ? cfg.primaryColor : cfg.secondaryColor;
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * 3 + i);
        ctx.beginPath();
        ctx.arc(bx + driftX, by + driftY, 1.4 + (i % 3) * (0.6 + k * 0.9), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'vfx-invert-prism': {
      ctx.filter = `invert(${(0.35 + k * 0.65).toFixed(2)}) hue-rotate(${Math.round(cfg.angleDeg + t * 45)}deg) contrast(${(1.1 + k * 0.35).toFixed(2)}) saturate(1.5)`;
      drawCover();
      ctx.filter = 'none';
      break;
    }
  }

  ctx.restore();
}

export function renderVfxImageStaticHtml(params: {
  imgHtml: string;
  cfg: VfxImageEffectConfig;
  wrapClasses: string;
  parallaxAttr: string;
  vigHtml: string;
}): string {
  const safeCfg = JSON.stringify({
    effectId: params.cfg.effectId,
    intensity: params.cfg.intensity,
    speed: params.cfg.speed,
    scale: params.cfg.scale,
    angleDeg: params.cfg.angleDeg,
    primaryColor: params.cfg.primaryColor,
    secondaryColor: params.cfg.secondaryColor,
    trigger: params.cfg.trigger,
    interactivePointer: params.cfg.interactivePointer,
  });

  const classes = [
    params.wrapClasses,
    'vsl-vfx-wrap',
    `vsl-vfx-trigger-${params.cfg.trigger}`,
    `vsl-vfx-id-${params.cfg.effectId}`,
  ]
    .filter(Boolean)
    .join(' ');

  return `<span class="${classes}"${params.parallaxAttr} data-vsl-vfx-img="true" data-vfx-effect="${escapeHtml(params.cfg.effectId)}" data-vfx-trigger="${escapeHtml(params.cfg.trigger)}" data-vfx-config="${escapeHtml(safeCfg)}">${params.imgHtml}<canvas class="vsl-vfx-canvas" aria-hidden="true"></canvas>${params.vigHtml}</span>`;
}

export function buildVfxImageStaticCss(): string {
  return `
/* VFX-JS Inspired 20-Effect Image Display Engine */
.vsl-vfx-wrap{position:relative;display:block;overflow:hidden;border-radius:12px;isolation:isolate}
.vsl-vfx-wrap img{display:block;width:100%;height:auto}
.vsl-vfx-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .28s ease;z-index:3}
.vsl-vfx-wrap.is-vfx-active .vsl-vfx-canvas{opacity:1}
`;
}

export function buildVfxImageStaticJs(): string {
  return `
  /* VFX-JS Inspired 20-Effect Image Display Runtime (Zero-CDN, Canvas2D) */
  (function(){
    var wraps = document.querySelectorAll('[data-vsl-vfx-img="true"]');
    if(!wraps.length) return;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function hexRgb(hex){
      var c = String(hex || '#2563eb').replace('#','');
      if(c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
      var n = parseInt(c.slice(0,6), 16) || 0;
      return [(n>>16)&255, (n>>8)&255, n&255];
    }
    wraps.forEach(function(wrap){
      var img = wrap.querySelector('img');
      var canvas = wrap.querySelector('.vsl-vfx-canvas');
      if(!img || !canvas) return;
      var cfg;
      try { cfg = JSON.parse(wrap.getAttribute('data-vfx-config') || '{}'); } catch(_e) { return; }
      var ctx = canvas.getContext('2d');
      if(!ctx) return;
      var active = cfg.trigger === 'always';
      var inView = true;
      var pointer = { x: 0.5, y: 0.5, active: false };
      var raf = 0;
      var startTs = performance.now();
      var off = document.createElement('canvas');

      function syncSize(){
        var rect = img.getBoundingClientRect();
        var cw = Math.max(64, Math.min(960, Math.round(rect.width || img.naturalWidth || 480)));
        var ch = Math.max(48, Math.min(720, Math.round(rect.height || img.naturalHeight || 320)));
        if(canvas.width !== cw || canvas.height !== ch){ canvas.width = cw; canvas.height = ch; }
      }

      function drawFrame(now){
        if(!active || !inView){ raf = 0; return; }
        if(!img.complete || !img.naturalWidth){ raf = requestAnimationFrame(drawFrame); return; }
        syncSize();
        var w = canvas.width, h = canvas.height;
        var k = (Number(cfg.intensity) || 60) / 100;
        var sc = (Number(cfg.scale) || 48) / 100;
        var spd = reduced ? 0.12 : (Number(cfg.speed) || 1);
        var t = ((now - startTs) / 1000) * spd;
        var rad = ((Number(cfg.angleDeg) || 0) * Math.PI) / 180;
        var p1 = cfg.primaryColor || '#38bdf8';
        var p2 = cfg.secondaryColor || '#0f172a';
        var px = (pointer.active && cfg.interactivePointer !== false) ? pointer.x : 0.5;
        var py = (pointer.active && cfg.interactivePointer !== false) ? pointer.y : 0.5;

        ctx.save();
        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        var eff = cfg.effectId || 'vfx-glitch';
        function drawImg(dx, dy){ ctx.drawImage(img, dx || 0, dy || 0, w, h); }

        if(eff === 'vfx-glitch'){
          drawImg(0,0);
          var slices = Math.max(4, Math.round(6 + sc * 14));
          var amp = (4 + k * 24) * (0.45 + 0.55 * Math.abs(Math.sin(t * 5.2)));
          for(var i=0;i<slices;i++){
            var y = Math.floor((i/slices)*h), sh = Math.max(2, Math.ceil(h/slices));
            var sd = Math.sin(i*19.3 + Math.floor(t*9)*3.1);
            if(Math.abs(sd) > 0.35){
              ctx.drawImage(canvas, 0, y, w, sh, Math.round(sd*amp), y, w, sh);
              ctx.fillStyle = sd > 0 ? p1 + '33' : p2 + '33';
              ctx.fillRect(0, y, w, 2);
            }
          }
        } else if(eff === 'vfx-rgb-shift' || eff === 'vfx-rgb-glitch'){
          var dist = 3 + k * 15;
          var dx = Math.cos(rad)*dist, dy = Math.sin(rad)*dist;
          drawImg(0,0);
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.58 * k + 0.15;
          ctx.filter = 'saturate(2.2) hue-rotate(-25deg)';
          drawImg(-dx * (eff==='vfx-rgb-glitch' ? Math.sin(t*4) : 1), -dy);
          ctx.filter = 'saturate(2.2) hue-rotate(175deg)';
          drawImg(dx * (eff==='vfx-rgb-glitch' ? Math.cos(t*3.4) : 1), dy);
          ctx.filter = 'none';
        } else if(eff === 'vfx-sinewave'){
          off.width = w; off.height = h;
          var octx = off.getContext('2d');
          if(octx){
            octx.drawImage(img, 0, 0, w, h);
            var freq = 0.02 + sc * 0.08, amp2 = 2 + k * 18;
            for(var sy=0;sy<h;sy+=2){
              ctx.drawImage(off, 0, sy, w, 2, Math.sin(sy*freq + t*3.4 + py*4)*amp2, sy, w, 2);
            }
          }
        } else if(eff === 'vfx-pixelate'){
          var blk = Math.max(3, Math.round(3 + (1 - sc*0.5)*k*24));
          off.width = Math.max(8, Math.round(w/blk));
          off.height = Math.max(8, Math.round(h/blk));
          var pctx = off.getContext('2d');
          if(pctx){ pctx.drawImage(img, 0, 0, off.width, off.height); ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, off.width, off.height, 0, 0, w, h); }
        } else if(eff === 'vfx-scanline'){
          drawImg(0,0);
          var gap = Math.max(2, Math.round(7 - sc*4));
          ctx.fillStyle = 'rgba(2,6,23,' + (0.18 + k*0.42).toFixed(2) + ')';
          for(var ly=0;ly<h;ly+=gap){ ctx.fillRect(0, ly, w, Math.max(1, Math.floor(gap*0.48))); }
          var by = ((t*55)%(h+40))-20;
          ctx.fillStyle = p1 + '38';
          ctx.fillRect(0, by, w, 14);
        } else if(eff === 'vfx-duotone'){
          drawImg(0,0);
          try {
            var id = ctx.getImageData(0,0,w,h), d = id.data, c1 = hexRgb(p1), c2 = hexRgb(p2);
            for(var di=0;di<d.length;di+=4){
              var lum = (0.299*d[di] + 0.587*d[di+1] + 0.114*d[di+2])/255;
              d[di] = d[di]*(1-k) + (c1[0]+(c2[0]-c1[0])*lum)*k;
              d[di+1] = d[di+1]*(1-k) + (c1[1]+(c2[1]-c1[1])*lum)*k;
              d[di+2] = d[di+2]*(1-k) + (c1[2]+(c2[2]-c1[2])*lum)*k;
            }
            ctx.putImageData(id, 0, 0);
          } catch(_e) {}
        } else if(eff === 'vfx-halftone' || eff === 'vfx-ascii' || eff === 'vfx-voronoi'){
          drawImg(0,0);
          try {
            var id2 = ctx.getImageData(0,0,w,h).data;
            var step = Math.max(5, Math.round((eff === 'vfx-voronoi' ? 28 : 14) - sc*8));
            if(eff !== 'vfx-voronoi'){ ctx.fillStyle = p2; ctx.fillRect(0,0,w,h); }
            var chars = ' .:-=+*#%@';
            ctx.font = '700 ' + step + 'px ui-monospace,monospace';
            for(var hy=0;hy<h;hy+=step){
              for(var hx=0;hx<w;hx+=step){
                var idx = (Math.floor(hy)*w + Math.floor(hx))*4;
                var r=id2[idx]||0, g=id2[idx+1]||0, b=id2[idx+2]||0;
                var lm = (0.299*r + 0.587*g + 0.114*b)/255;
                if(eff === 'vfx-halftone'){
                  ctx.fillStyle = 'rgb('+r+','+g+','+b+')';
                  ctx.beginPath(); ctx.arc(hx+step/2, hy+step/2, Math.max(0.5,(1-lm)*step*0.56), 0, Math.PI*2); ctx.fill();
                } else if(eff === 'vfx-ascii'){
                  ctx.fillStyle = k > 0.7 ? p1 : 'rgb('+r+','+g+','+b+')';
                  ctx.fillText(chars[Math.min(chars.length-1, Math.floor(lm*chars.length))], hx, hy+step);
                } else {
                  ctx.fillStyle = 'rgb('+r+','+g+','+b+')';
                  ctx.fillRect(hx, hy, step, step);
                  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
                  ctx.strokeRect(hx, hy, step, step);
                }
              }
            }
          } catch(_e) {}
        } else if(eff === 'vfx-bloom'){
          drawImg(0,0);
          ctx.globalCompositeOperation = 'screen';
          ctx.filter = 'blur(' + Math.round(4 + sc*14) + 'px) brightness(' + (1.05 + k*0.65).toFixed(2) + ')';
          ctx.globalAlpha = 0.35 + k*0.45;
          drawImg(0,0);
          ctx.filter = 'none';
        } else if(eff === 'vfx-matrix'){
          ctx.filter = 'brightness(0.55) contrast(1.25)';
          drawImg(0,0);
          ctx.filter = 'none';
          var cw2 = Math.max(8, Math.round(16 - sc*7));
          var gl = '01アイウエオ∑∆Ω';
          ctx.font = '700 ' + (cw2-1) + 'px ui-monospace,monospace';
          for(var mc=0;mc<Math.ceil(w/cw2);mc++){
            var dy2 = ((t*(50+(mc%5)*18)+mc*37)%(h+80))-40;
            for(var mj=0;mj<6;mj++){
              ctx.fillStyle = mj===0 ? '#fff' : p1;
              ctx.globalAlpha = Math.max(0,(1-mj/6)*(0.35+k*0.65));
              ctx.fillText(gl[(mc*7+mj+Math.floor(t*6))%gl.length], mc*cw2, dy2-mj*cw2);
            }
          }
        } else if(eff === 'vfx-pixel-sort' || eff === 'vfx-jpeg-glitch'){
          drawImg(0,0);
          var cnt = Math.max(8, Math.round(12 + sc*24));
          for(var pi=0;pi<cnt;pi++){
            var py2 = Math.floor((pi/cnt)*h), ph2 = Math.max(2, Math.ceil(h/cnt));
            var sw2 = Math.sin(pi*1.7 + t*2.4);
            if(sw2 > 0.1){
              ctx.drawImage(canvas, Math.floor(w*0.2), py2, Math.floor(w*0.25), ph2, Math.floor(w*0.2 + sw2*k*40), py2, Math.floor(w*0.25 + sw2*k*50), ph2);
            }
          }
        } else if(eff === 'vfx-fluid'){
          drawImg(0,0);
          ctx.globalCompositeOperation = 'overlay';
          var mr = Math.hypot(w,h)*0.62;
          for(var ri=0;ri<6;ri++){
            var ph3 = ((ri/6 + t*0.28)%1)*mr;
            ctx.strokeStyle = ri%2===0 ? p1 : p2;
            ctx.globalAlpha = (1-ph3/mr)*(0.28+k*0.5);
            ctx.lineWidth = 3 + k*8;
            ctx.beginPath(); ctx.arc(w*px, h*py, Math.max(2,ph3), 0, Math.PI*2); ctx.stroke();
          }
        } else if(eff === 'vfx-rainbow'){
          drawImg(0,0);
          var g2 = ctx.createLinearGradient(0,0,w,h);
          for(var hi=0;hi<=6;hi++){ g2.addColorStop(hi/6, 'hsl(' + ((t*60 + hi*60)%360) + ',90%,60%)'); }
          ctx.globalCompositeOperation = 'color';
          ctx.globalAlpha = 0.25 + k*0.6;
          ctx.fillStyle = g2; ctx.fillRect(0,0,w,h);
        } else if(eff === 'vfx-light-streak'){
          drawImg(0,0);
          ctx.globalCompositeOperation = 'screen';
          for(var si=0;si<4;si++){
            ctx.save();
            ctx.translate(((si/4 + t*0.18)%1.2 - 0.1)*w, h*(0.25+(si%3)*0.24));
            ctx.rotate(rad);
            var g3 = ctx.createLinearGradient(-w*0.6,0,w*0.6,0);
            g3.addColorStop(0,'transparent'); g3.addColorStop(0.5, si%2===0 ? p1 : p2); g3.addColorStop(1,'transparent');
            ctx.globalAlpha = 0.25 + k*0.5;
            ctx.fillStyle = g3; ctx.fillRect(-w*0.6, -6, w*1.2, 12);
            ctx.restore();
          }
        } else if(eff === 'vfx-vignette-film'){
          ctx.filter = 'contrast(' + (1.05+k*0.2).toFixed(2) + ') sepia(' + (k*0.26).toFixed(2) + ')';
          drawImg(0,0);
          ctx.filter = 'none';
          var vg = ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*0.22,w/2,h/2,Math.max(w,h)*0.74);
          vg.addColorStop(0,'transparent'); vg.addColorStop(1,'rgba(5,8,18,'+(0.35+k*0.55).toFixed(2)+')');
          ctx.fillStyle = vg; ctx.fillRect(0,0,w,h);
        } else if(eff === 'vfx-particle-burst'){
          ctx.globalAlpha = 1 - k*0.3; drawImg(0,0); ctx.globalAlpha = 1;
          for(var bi=0;bi<48;bi++){
            ctx.fillStyle = bi%2===0 ? p1 : p2;
            ctx.globalAlpha = 0.4 + 0.45*Math.sin(t*3+bi);
            ctx.beginPath();
            ctx.arc(((bi*0.618)%1)*w + Math.sin(t*2+bi)*10*k, ((bi*0.381+t*0.08)%1)*h, 2 + (bi%3), 0, Math.PI*2);
            ctx.fill();
          }
        } else if(eff === 'vfx-invert-prism'){
          ctx.filter = 'invert(' + (0.35+k*0.65).toFixed(2) + ') hue-rotate(' + Math.round((Number(cfg.angleDeg)||140) + t*45) + 'deg) contrast(1.25) saturate(1.5)';
          drawImg(0,0);
          ctx.filter = 'none';
        }
        ctx.restore();
        raf = requestAnimationFrame(drawFrame);
      }

      function setActive(next){
        active = next;
        wrap.classList.toggle('is-vfx-active', next);
        if(next && !raf){ raf = requestAnimationFrame(drawFrame); }
      }

      if(cfg.trigger === 'hover'){
        wrap.addEventListener('pointerenter', function(){ pointer.active = true; setActive(true); });
        wrap.addEventListener('pointerleave', function(){ pointer.active = false; setActive(false); });
      } else if(cfg.trigger === 'scroll' && typeof IntersectionObserver !== 'undefined'){
        var sObs = new IntersectionObserver(function(entries){
          entries.forEach(function(en){ setActive(en.isIntersecting); });
        }, { threshold: 0.25 });
        sObs.observe(wrap);
      } else {
        setActive(true);
      }

      wrap.addEventListener('pointermove', function(ev){
        var r = wrap.getBoundingClientRect();
        if(!r.width || !r.height) return;
        pointer.x = (ev.clientX - r.left) / r.width;
        pointer.y = (ev.clientY - r.top) / r.height;
        pointer.active = true;
      }, { passive: true });
      wrap.addEventListener('pointerleave', function(){ pointer.active = false; });

      if(typeof IntersectionObserver !== 'undefined'){
        var vObs = new IntersectionObserver(function(entries){
          entries.forEach(function(en){
            inView = en.isIntersecting;
            if(inView && active && !raf){ raf = requestAnimationFrame(drawFrame); }
          });
        }, { threshold: 0.02 });
        vObs.observe(wrap);
      }
    });
  })();
`;
}
