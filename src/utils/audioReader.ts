import type {
  AudioReaderAvatarGender,
  AudioReaderButtonShape,
  AudioReaderButtonSize,
  AudioReaderButtonStyle,
  AudioReaderConfig,
  AudioReaderShadowPreset,
  AudioReaderSpectrumStyle,
  AudioReaderWidthPreset,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor, sanitizeMediaUrl } from './security';

export const AUDIO_READER_WIDTH_PRESETS: Array<{
  id: AudioReaderWidthPreset;
  label: string;
  maxWidth: string;
}> = [
  { id: 'compact', label: 'Compact (460px)', maxWidth: '460px' },
  { id: 'medium', label: 'Balanced (680px)', maxWidth: '680px' },
  { id: 'wide', label: 'Wide (920px)', maxWidth: '920px' },
  { id: 'full', label: 'Full Content Width', maxWidth: '100%' },
  { id: 'full-bleed', label: 'Full Viewport Width', maxWidth: '100vw' },
];

export const AUDIO_READER_BUTTON_SHAPES: Array<{
  id: AudioReaderButtonShape;
  label: string;
}> = [
  { id: 'circle', label: 'Circle' },
  { id: 'rounded', label: 'Rounded Square' },
  { id: 'square', label: 'Sharp Square' },
  { id: 'pill', label: 'Labeled Pill' },
];

export const AUDIO_READER_BUTTON_SIZES: Array<{
  id: AudioReaderButtonSize;
  label: string;
}> = [
  { id: 'sm', label: 'Small (48px)' },
  { id: 'md', label: 'Medium (56px)' },
  { id: 'lg', label: 'Large (68px)' },
];

export const AUDIO_READER_BUTTON_STYLES: Array<{
  id: AudioReaderButtonStyle;
  label: string;
}> = [
  { id: 'solid', label: 'Solid Fill' },
  { id: 'gradient', label: 'Gradient Gloss' },
  { id: 'outline', label: 'Outlined Ring' },
  { id: 'soft', label: 'Soft Tint' },
];

export const AUDIO_READER_SHADOW_PRESETS: Array<{
  id: AudioReaderShadowPreset;
  label: string;
}> = [
  { id: 'none', label: 'None (Flat)' },
  { id: 'subtle', label: 'Subtle Lift' },
  { id: 'medium', label: 'Soft Elevation' },
  { id: 'elevated', label: 'Deep Floating' },
  { id: 'colored-glow', label: 'Colored Glow' },
  { id: 'hard-offset', label: 'Editorial Offset' },
];

export const AUDIO_READER_SPECTRUM_STYLES: Array<{
  id: AudioReaderSpectrumStyle;
  label: string;
  description: string;
}> = [
  { id: 'squares', label: 'Squares Matrix', description: 'Stacked rounded LED squares like studio signal meters' },
  { id: 'circles', label: 'LED Dots', description: 'Crisp circular dot-matrix columns' },
  { id: 'diamonds', label: 'Diamonds', description: 'Faceted diamond signal cells' },
  { id: 'hexagons', label: 'Hexagons', description: 'Honeycomb hexagonal matrix cells' },
  { id: 'pills', label: 'Capsule Pills', description: 'Stacked horizontal capsule segments' },
  { id: 'triangles', label: 'Prisms', description: 'Upward geometric prism chevrons' },
  { id: 'bars', label: 'Classic Bars', description: 'Continuous vertical spectrum bars' },
];

export const AUDIO_READER_SPECTRUM_PRESETS: Array<{
  id: string;
  label: string;
  baseColor: string;
  midColor: string;
  peakColor: string;
  gridColor: string;
}> = [
  {
    id: 'emerald-signal',
    label: 'Emerald Signal',
    baseColor: '#14532d',
    midColor: '#2ea86f',
    peakColor: '#6ee7b7',
    gridColor: '#e2e8f0',
  },
  {
    id: 'ocean-matrix',
    label: 'Ocean Telemetry',
    baseColor: '#1e3a8a',
    midColor: '#0284c7',
    peakColor: '#7dd3fc',
    gridColor: '#cbd5e1',
  },
  {
    id: 'amber-vu',
    label: 'Studio VU Amber',
    baseColor: '#78350f',
    midColor: '#f59e0b',
    peakColor: '#fde68a',
    gridColor: '#e7e5e4',
  },
  {
    id: 'crimson-pulse',
    label: 'Broadcast Crimson',
    baseColor: '#7f1d1d',
    midColor: '#ef4444',
    peakColor: '#fca5a5',
    gridColor: '#e2e8f0',
  },
  {
    id: 'violet-prism',
    label: 'Violet Prism',
    baseColor: '#4c1d95',
    midColor: '#8b5cf6',
    peakColor: '#ddd6fe',
    gridColor: '#e2e8f0',
  },
  {
    id: 'monochrome-ink',
    label: 'Editorial Ink',
    baseColor: '#0f172a',
    midColor: '#475569',
    peakColor: '#94a3b8',
    gridColor: '#e2e8f0',
  },
];

export const AUDIO_READER_TALKING_AVATARS: Array<{
  gender: AudioReaderAvatarGender;
  label: string;
  videoUrl: string;
  posterUrl: string;
}> = [
  {
    gender: 'woman',
    label: 'Woman Presenter',
    videoUrl: '/api/media/talking-avatar-woman.mp4',
    posterUrl: '/src/assets/images/avatar_chief_editor_1796979382318.jpg',
  },
  {
    gender: 'man',
    label: 'Man Presenter',
    videoUrl: '/api/media/talking-avatar-man.mp4',
    posterUrl: '/src/assets/images/avatar_male_presenter_1798034975510.jpg',
  },
];

const VALID_WIDTHS = new Set<AudioReaderWidthPreset>(
  AUDIO_READER_WIDTH_PRESETS.map((w) => w.id)
);
const VALID_SHAPES = new Set<AudioReaderButtonShape>(
  AUDIO_READER_BUTTON_SHAPES.map((s) => s.id)
);
const VALID_SIZES = new Set<AudioReaderButtonSize>(
  AUDIO_READER_BUTTON_SIZES.map((s) => s.id)
);
const VALID_STYLES = new Set<AudioReaderButtonStyle>(
  AUDIO_READER_BUTTON_STYLES.map((s) => s.id)
);
const VALID_SHADOWS = new Set<AudioReaderShadowPreset>(
  AUDIO_READER_SHADOW_PRESETS.map((s) => s.id)
);
const VALID_SPECTRUM_STYLES = new Set<AudioReaderSpectrumStyle>(
  AUDIO_READER_SPECTRUM_STYLES.map((s) => s.id)
);

function clampNum(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeSafeAudioUrl(url: unknown): string {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  const cleaned = sanitizeMediaUrl(raw);
  return cleaned === '#' ? '' : cleaned;
}

export function resolveAudioReaderTalkingVideoUrl(
  cfg: Partial<AudioReaderConfig> | undefined
): string {
  const custom = sanitizeSafeAudioUrl(cfg?.talkingAvatarCustomVideoUrl);
  if (custom) return custom;
  const gender: AudioReaderAvatarGender = cfg?.talkingAvatarGender === 'man' ? 'man' : 'woman';
  return gender === 'man'
    ? '/api/media/talking-avatar-man.mp4'
    : '/api/media/talking-avatar-woman.mp4';
}

export function createDefaultAudioReaderConfig(
  audioUrl = '',
  title = 'Audio Track'
): AudioReaderConfig {
  return {
    audioUrl: sanitizeSafeAudioUrl(audioUrl),
    title: String(title || '').slice(0, 140),
    subtitle: '',
    showTime: true,
    widthPreset: 'medium',
    waveformHeightPx: 68,
    paddingPx: 20,
    borderRadiusPx: 16,
    barWidth: 3,
    barGap: 2,
    barRadius: 3,
    cursorWidth: 2,
    normalize: true,
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    showBorder: true,
    textColor: '#f8fafc',
    waveColor: '#64748b',
    progressColor: '#2ea86f',
    cursorColor: '#6ee7b7',
    buttonBgColor: '#2ea86f',
    buttonIconColor: '#ffffff',
    buttonShape: 'rounded',
    buttonSize: 'md',
    buttonStyle: 'solid',
    buttonPosition: 'left',
    shadowPreset: 'medium',
    shadowColor: '#0f172a',
    talkingAvatarEnabled: true,
    talkingAvatarGender: 'woman',
    talkingAvatarCustomVideoUrl: '',
    spectrumStyle: 'squares',
    spectrumColumns: 28,
    spectrumRows: 4,
    spectrumCellGap: 3,
    spectrumCellRadius: 3,
    spectrumBaseColor: '#14532d',
    spectrumMidColor: '#2ea86f',
    spectrumPeakColor: '#6ee7b7',
    spectrumGridColor: '#94a3b8',
    spectrumShowGrid: true,
    spectrumPeakHold: true,
    spectrumMirror: false,
    spectrumGlow: false,
    spectrumPreset: 'emerald-signal',
  };
}

export function normalizeAudioReaderConfig(
  raw?: Partial<AudioReaderConfig>
): AudioReaderConfig {
  const base = createDefaultAudioReaderConfig();

  const widthPreset: AudioReaderWidthPreset =
    raw?.widthPreset && VALID_WIDTHS.has(raw.widthPreset)
      ? raw.widthPreset
      : base.widthPreset;

  const buttonShape: AudioReaderButtonShape =
    raw?.buttonShape && VALID_SHAPES.has(raw.buttonShape)
      ? raw.buttonShape
      : base.buttonShape;

  const buttonSize: AudioReaderButtonSize =
    raw?.buttonSize && VALID_SIZES.has(raw.buttonSize)
      ? raw.buttonSize
      : base.buttonSize;

  const buttonStyle: AudioReaderButtonStyle =
    raw?.buttonStyle && VALID_STYLES.has(raw.buttonStyle)
      ? raw.buttonStyle
      : base.buttonStyle;

  const shadowPreset: AudioReaderShadowPreset =
    raw?.shadowPreset && VALID_SHADOWS.has(raw.shadowPreset)
      ? raw.shadowPreset
      : base.shadowPreset;

  const spectrumStyle: AudioReaderSpectrumStyle =
    raw?.spectrumStyle && VALID_SPECTRUM_STYLES.has(raw.spectrumStyle)
      ? raw.spectrumStyle
      : base.spectrumStyle || 'squares';

  const talkingAvatarGender: AudioReaderAvatarGender =
    raw?.talkingAvatarGender === 'man' ? 'man' : 'woman';

  return {
    audioUrl: sanitizeSafeAudioUrl(raw?.audioUrl ?? base.audioUrl),
    title: String(raw?.title ?? base.title).slice(0, 140),
    subtitle: String(raw?.subtitle ?? base.subtitle).slice(0, 200),
    showTime: raw?.showTime !== undefined ? Boolean(raw.showTime) : base.showTime,
    widthPreset,
    waveformHeightPx: Math.round(
      clampNum(raw?.waveformHeightPx, 32, 180, base.waveformHeightPx)
    ),
    paddingPx: Math.round(clampNum(raw?.paddingPx, 10, 44, base.paddingPx)),
    borderRadiusPx: Math.round(
      clampNum(raw?.borderRadiusPx, 0, 36, base.borderRadiusPx)
    ),
    barWidth: Math.round(clampNum(raw?.barWidth, 1, 10, base.barWidth)),
    barGap: Math.round(clampNum(raw?.barGap, 0, 8, base.barGap)),
    barRadius: Math.round(clampNum(raw?.barRadius, 0, 10, base.barRadius)),
    cursorWidth: Math.round(clampNum(raw?.cursorWidth, 0, 6, base.cursorWidth)),
    normalize: raw?.normalize !== undefined ? Boolean(raw.normalize) : base.normalize,
    backgroundColor: sanitizeCssColor(raw?.backgroundColor, base.backgroundColor),
    borderColor: sanitizeCssColor(raw?.borderColor, base.borderColor),
    showBorder: raw?.showBorder !== undefined ? Boolean(raw.showBorder) : base.showBorder,
    textColor: sanitizeCssColor(raw?.textColor, base.textColor),
    waveColor: sanitizeCssColor(raw?.waveColor, base.waveColor),
    progressColor: sanitizeCssColor(raw?.progressColor, base.progressColor),
    cursorColor: sanitizeCssColor(raw?.cursorColor, base.cursorColor),
    buttonBgColor: sanitizeCssColor(raw?.buttonBgColor, base.buttonBgColor),
    buttonIconColor: sanitizeCssColor(raw?.buttonIconColor, base.buttonIconColor),
    buttonShape,
    buttonSize,
    buttonStyle,
    buttonPosition: raw?.buttonPosition === 'right' ? 'right' : 'left',
    shadowPreset,
    shadowColor: sanitizeCssColor(raw?.shadowColor, base.shadowColor),
    talkingAvatarEnabled:
      raw?.talkingAvatarEnabled !== undefined ? Boolean(raw.talkingAvatarEnabled) : true,
    talkingAvatarGender,
    talkingAvatarCustomVideoUrl: sanitizeSafeAudioUrl(raw?.talkingAvatarCustomVideoUrl ?? ''),
    spectrumStyle,
    spectrumColumns: Math.round(clampNum(raw?.spectrumColumns, 12, 48, 28)),
    spectrumRows: Math.round(clampNum(raw?.spectrumRows, 3, 10, 4)),
    spectrumCellGap: Math.round(clampNum(raw?.spectrumCellGap, 1, 8, 3)),
    spectrumCellRadius: Math.round(clampNum(raw?.spectrumCellRadius, 0, 12, 3)),
    spectrumBaseColor: sanitizeCssColor(raw?.spectrumBaseColor, '#14532d'),
    spectrumMidColor: sanitizeCssColor(raw?.spectrumMidColor, '#2ea86f'),
    spectrumPeakColor: sanitizeCssColor(raw?.spectrumPeakColor, '#6ee7b7'),
    spectrumGridColor: sanitizeCssColor(raw?.spectrumGridColor, '#94a3b8'),
    spectrumShowGrid:
      raw?.spectrumShowGrid !== undefined ? Boolean(raw.spectrumShowGrid) : true,
    spectrumPeakHold:
      raw?.spectrumPeakHold !== undefined ? Boolean(raw.spectrumPeakHold) : true,
    spectrumMirror:
      raw?.spectrumMirror !== undefined ? Boolean(raw.spectrumMirror) : false,
    spectrumGlow:
      raw?.spectrumGlow !== undefined ? Boolean(raw.spectrumGlow) : false,
    spectrumPreset: typeof raw?.spectrumPreset === 'string' ? raw.spectrumPreset.slice(0, 40) : 'emerald-signal',
  };
}

export function formatAudioReaderTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.trim().replace(/^#/, '');
  let r = 15;
  let g = 23;
  let b = 42;
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    r = parseInt(cleaned[0] + cleaned[0], 16);
    g = parseInt(cleaned[1] + cleaned[1], 16);
    b = parseInt(cleaned[2] + cleaned[2], 16);
  } else if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    r = parseInt(cleaned.slice(0, 2), 16);
    g = parseInt(cleaned.slice(2, 4), 16);
    b = parseInt(cleaned.slice(4, 6), 16);
  }
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function resolveAudioReaderShadowCss(
  preset: AudioReaderShadowPreset,
  shadowColor: string
): string {
  const color = sanitizeCssColor(shadowColor, '#0f172a');
  switch (preset) {
    case 'none':
      return 'none';
    case 'subtle':
      return `0 2px 10px ${hexToRgba(color, 0.14)}, 0 1px 3px ${hexToRgba(color, 0.08)}`;
    case 'medium':
      return `0 12px 28px -6px ${hexToRgba(color, 0.28)}, 0 4px 10px -2px ${hexToRgba(color, 0.14)}`;
    case 'elevated':
      return `0 24px 50px -12px ${hexToRgba(color, 0.42)}, 0 10px 20px -6px ${hexToRgba(color, 0.22)}`;
    case 'colored-glow':
      return `0 0 0 1px ${hexToRgba(color, 0.26)}, 0 14px 36px -4px ${hexToRgba(color, 0.48)}`;
    case 'hard-offset':
      return `6px 6px 0 0 ${color}`;
    default:
      return 'none';
  }
}

export function resolveAudioReaderMaxWidthCss(preset: AudioReaderWidthPreset): string {
  const found = AUDIO_READER_WIDTH_PRESETS.find((p) => p.id === preset);
  return found ? found.maxWidth : '680px';
}

export function resolveAudioReaderStyleVars(cfg: AudioReaderConfig): Record<string, string> {
  const shadow = resolveAudioReaderShadowCss(cfg.shadowPreset, cfg.shadowColor);
  const radius = cfg.widthPreset === 'full-bleed' ? 0 : cfg.borderRadiusPx;
  const maxW = resolveAudioReaderMaxWidthCss(cfg.widthPreset);
  const softBtnBg = hexToRgba(cfg.buttonBgColor, 0.16);
  const softBtnHover = hexToRgba(cfg.buttonBgColor, 0.26);
  const btnGlow = hexToRgba(cfg.buttonBgColor, 0.35);

  return {
    '--vsl-ar-bg': cfg.backgroundColor,
    '--vsl-ar-border': cfg.showBorder ? `1px solid ${cfg.borderColor}` : '1px solid transparent',
    '--vsl-ar-text': cfg.textColor,
    '--vsl-ar-pad': `${cfg.paddingPx}px`,
    '--vsl-ar-radius': `${radius}px`,
    '--vsl-ar-max-w': maxW,
    '--vsl-ar-shadow': shadow,
    '--vsl-ar-wave-h': `${cfg.waveformHeightPx}px`,
    '--vsl-ar-btn-bg': cfg.buttonBgColor,
    '--vsl-ar-btn-icon': cfg.buttonIconColor,
    '--vsl-ar-btn-soft': softBtnBg,
    '--vsl-ar-btn-soft-hover': softBtnHover,
    '--vsl-ar-btn-glow': btnGlow,
    '--vsl-ar-progress': cfg.progressColor,
    '--vsl-ar-spec-peak': cfg.spectrumPeakColor || cfg.progressColor || '#6ee7b7',
  };
}

/**
 * Shared deterministic cell shape drawer used by Studio Editor live preview
 * so it matches the exported static Audio Reader matrix canvas 1-to-1.
 */
function drawMatrixShape(
  ctx: CanvasRenderingContext2D,
  style: AudioReaderSpectrumStyle,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  if (w <= 0.5 || h <= 0.5) return;
  if (style === 'circles') {
    const r = Math.max(1, Math.min(w, h) * 0.48);
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h * 0.5, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (style === 'diamonds') {
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const rx = w * 0.5;
    const ry = h * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (style === 'hexagons') {
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const rx = w * 0.5;
    const ry = h * 0.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (style === 'triangles') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    return;
  }
  const rad =
    style === 'pills'
      ? Math.min(w, h) * 0.5
      : Math.max(0, Math.min(radius, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
  ctx.fill();
}

export function drawAudioReaderMatrixSpectrum(
  ctx: CanvasRenderingContext2D,
  cssW: number,
  cssH: number,
  cfg: AudioReaderConfig,
  levels: number[],
  peakCaps: number[],
  progressRatio: number,
  isPlaying: boolean
): void {
  ctx.clearRect(0, 0, cssW, cssH);
  const style: AudioReaderSpectrumStyle = cfg.spectrumStyle || 'squares';
  const cols = Math.max(12, Math.min(48, cfg.spectrumColumns || 28));
  const rows = Math.max(3, Math.min(10, cfg.spectrumRows || 4));
  const gap = Math.max(1, Math.min(8, cfg.spectrumCellGap ?? 3));
  const rad = Math.max(0, Math.min(12, cfg.spectrumCellRadius ?? 3));
  const baseCol = cfg.spectrumBaseColor || '#14532d';
  const midCol = cfg.spectrumMidColor || '#2ea86f';
  const peakCol = cfg.spectrumPeakColor || '#6ee7b7';
  const gridCol = cfg.spectrumGridColor || '#94a3b8';
  const showGrid = cfg.spectrumShowGrid !== false;
  const peakHold = cfg.spectrumPeakHold !== false;
  const mirror = Boolean(cfg.spectrumMirror);
  const glow = Boolean(cfg.spectrumGlow);

  const padY = 4;
  const availH = Math.max(20, cssH - padY * 2);
  const cellW = Math.max(4, (cssW - gap * (cols - 1)) / cols);
  const cellH = Math.max(4, (availH - gap * (rows - 1)) / rows);
  const totalW = cols * cellW + (cols - 1) * gap;
  const startX = Math.max(0, (cssW - totalW) * 0.5);

  if (style === 'bars') {
    for (let c = 0; c < cols; c++) {
      const lv = Math.max(0.06, Math.min(1, levels[c] ?? 0.25));
      const x = startX + c * (cellW + gap);
      const isPlayed = progressRatio > 0.005 && (c + 0.5) / cols <= progressRatio;
      if (showGrid) {
        ctx.fillStyle = hexToRgba(gridCol, 0.16);
        drawMatrixShape(ctx, 'squares', x, padY, cellW, availH, rad);
      }
      const bh = Math.max(4, lv * availH);
      const y = mirror ? padY + (availH - bh) * 0.5 : padY + availH - bh;
      const grad = ctx.createLinearGradient(x, y + bh, x, y);
      grad.addColorStop(0, baseCol);
      grad.addColorStop(0.55, midCol);
      grad.addColorStop(1, peakCol);
      ctx.save();
      if (glow && (isPlaying || isPlayed)) {
        ctx.shadowColor = midCol;
        ctx.shadowBlur = 8;
      }
      ctx.fillStyle = grad;
      ctx.globalAlpha = isPlaying || progressRatio <= 0.005 || isPlayed ? 1 : 0.72;
      drawMatrixShape(ctx, 'squares', x, y, cellW, bh, rad);
      ctx.restore();
    }
  } else {
    for (let c = 0; c < cols; c++) {
      const lv = Math.max(0.08, Math.min(1, levels[c] ?? 0.35));
      const litCount = Math.max(1, Math.min(rows, Math.round(lv * rows)));
      const capRow = Math.max(0, Math.min(rows - 1, Math.round((peakCaps[c] ?? lv) * rows) - 1));
      const x = startX + c * (cellW + gap);
      const isPlayed = progressRatio > 0.005 && (c + 0.5) / cols <= progressRatio;

      for (let r = 0; r < rows; r++) {
        // r = 0 is bottom row, r = rows - 1 is top row
        const y = padY + (rows - 1 - r) * (cellH + gap);
        let active = false;
        let isBaseAnchor = false;
        let isTopCell = false;

        if (mirror) {
          const midIdx = (rows - 1) * 0.5;
          const dist = Math.abs(r - midIdx);
          const halfSpan = (litCount / rows) * (rows * 0.5);
          active = dist <= halfSpan;
          isBaseAnchor = dist < 0.75 && litCount >= Math.ceil(rows * 0.65);
          isTopCell = active && dist >= halfSpan - 0.85;
        } else {
          active = r < litCount;
          isBaseAnchor = r === 0 && litCount >= Math.max(3, Math.ceil(rows * 0.68));
          isTopCell = r === litCount - 1;
        }

        const isPeakCap = !mirror && peakHold && !active && r === capRow && capRow >= litCount;

        if (!active && !isPeakCap) {
          if (showGrid) {
            ctx.fillStyle = hexToRgba(gridCol, 0.16);
            drawMatrixShape(ctx, style, x, y, cellW, cellH, rad);
          }
          continue;
        }

        let fill = midCol;
        if (isPeakCap) {
          fill = peakCol;
        } else if (isBaseAnchor) {
          fill = baseCol;
        } else if (isTopCell && litCount >= 2) {
          fill = peakCol;
        }

        ctx.save();
        if (glow && (isPlaying || isPlayed)) {
          ctx.shadowColor = fill;
          ctx.shadowBlur = 7;
        }
        ctx.fillStyle = fill;
        ctx.globalAlpha = isPeakCap
          ? 0.82
          : isPlaying || progressRatio <= 0.005 || isPlayed
            ? 1
            : 0.74;
        drawMatrixShape(ctx, style, x, y, cellW, cellH, rad);
        ctx.restore();
      }
    }
  }

  // Optional slim playback position indicator line
  const cursorW = Number.isFinite(Number(cfg.cursorWidth)) ? Number(cfg.cursorWidth) : 2;
  if (cursorW > 0 && progressRatio > 0.005) {
    ctx.fillStyle = cfg.cursorColor || peakCol;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(Math.round(startX + progressRatio * totalW), 2, cursorW, Math.max(8, cssH - 4));
    ctx.globalAlpha = 1;
  }
}

function escapeJsonForScriptTag(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function renderAudioReaderStaticHtml(
  raw?: Partial<AudioReaderConfig>,
  scrollAttr = '',
  mappedAvatarVideoUrl?: string
): string {
  const cfg = normalizeAudioReaderConfig(raw);
  const vars = resolveAudioReaderStyleVars(cfg);
  const styleInline = Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';');

  const classes = ['vsl-ar'];
  if (cfg.widthPreset === 'full-bleed') classes.push('vsl-ar-bleed');

  const hasHeader = Boolean(cfg.title.trim() || cfg.subtitle.trim() || cfg.showTime);
  const accessibleName = cfg.title.trim() || 'audio track';
  const hasAvatar = cfg.talkingAvatarEnabled !== false;
  const avatarVideoUrl = hasAvatar
    ? sanitizeSafeAudioUrl(mappedAvatarVideoUrl || resolveAudioReaderTalkingVideoUrl(cfg))
    : '';

  const runtimeConfig = {
    audioUrl: cfg.audioUrl,
    title: accessibleName,
    waveformHeightPx: cfg.waveformHeightPx,
    waveColor: cfg.waveColor,
    progressColor: cfg.progressColor,
    cursorColor: cfg.cursorColor,
    cursorWidth: cfg.cursorWidth,
    barWidth: cfg.barWidth,
    barGap: cfg.barGap,
    barRadius: cfg.barRadius,
    normalize: cfg.normalize,
    talkingAvatarEnabled: hasAvatar && Boolean(avatarVideoUrl),
    talkingAvatarGender: cfg.talkingAvatarGender || 'woman',
    talkingAvatarVideoUrl: avatarVideoUrl,
    spectrumStyle: cfg.spectrumStyle || 'squares',
    spectrumColumns: cfg.spectrumColumns || 28,
    spectrumRows: cfg.spectrumRows || 4,
    spectrumCellGap: cfg.spectrumCellGap ?? 3,
    spectrumCellRadius: cfg.spectrumCellRadius ?? 3,
    spectrumBaseColor: cfg.spectrumBaseColor || '#14532d',
    spectrumMidColor: cfg.spectrumMidColor || '#2ea86f',
    spectrumPeakColor: cfg.spectrumPeakColor || '#6ee7b7',
    spectrumGridColor: cfg.spectrumGridColor || '#94a3b8',
    spectrumShowGrid: cfg.spectrumShowGrid !== false,
    spectrumPeakHold: cfg.spectrumPeakHold !== false,
    spectrumMirror: Boolean(cfg.spectrumMirror),
    spectrumGlow: Boolean(cfg.spectrumGlow),
  };

  const headerHtml = hasHeader
    ? `<div class="vsl-ar-head">
        <div class="vsl-ar-meta">
          ${cfg.title.trim() ? `<div class="vsl-ar-title">${escapeHtml(cfg.title.trim())}</div>` : ''}
          ${cfg.subtitle.trim() ? `<div class="vsl-ar-subtitle">${escapeHtml(cfg.subtitle.trim())}</div>` : ''}
        </div>
        ${cfg.showTime ? `<div class="vsl-ar-time" data-vsl-ar-time="true">0:00 / 0:00</div>` : ''}
      </div>`
    : '';

  const pillLabelHtml =
    cfg.buttonShape === 'pill'
      ? `<span class="vsl-ar-btn-text vsl-ar-lbl-play">Play</span><span class="vsl-ar-btn-text vsl-ar-lbl-stop">Stop</span>`
      : '';

  const avatarVideoHtml =
    hasAvatar && avatarVideoUrl
      ? `<video class="vsl-ar-avatar-video" data-vsl-ar-video="true" src="${escapeHtml(avatarVideoUrl)}" muted loop playsinline preload="metadata" aria-hidden="true"></video>`
      : '';
  const avatarHoverHtml =
    hasAvatar && avatarVideoUrl
      ? `<span class="vsl-ar-avatar-hover" data-vsl-ar-hover-square="true" aria-hidden="true"><span class="vsl-ar-hover-sq"></span></span>`
      : '';

  return `<section class="${classes.join(' ')}" data-vsl-audio-reader="true" data-state="idle" data-ar-mode="canvas" data-has-avatar="${hasAvatar && avatarVideoUrl ? 'true' : 'false'}" data-avatar-gender="${escapeHtml(cfg.talkingAvatarGender || 'woman')}" data-spectrum-style="${escapeHtml(cfg.spectrumStyle || 'squares')}" data-button-pos="${cfg.buttonPosition}" data-button-shape="${cfg.buttonShape}" data-button-size="${cfg.buttonSize}" data-button-style="${cfg.buttonStyle}" data-width-preset="${cfg.widthPreset}" data-current-time="0" data-duration="0" style="${escapeHtml(styleInline)}"${scrollAttr}>
  <div class="vsl-ar-card">
    ${headerHtml}
    <div class="vsl-ar-stage">
      <div class="vsl-ar-btn-wrap" data-vsl-ar-btn-wrap="true">
        <span class="vsl-ar-glow-halo" data-vsl-ar-glow-halo="true" aria-hidden="true"></span>
        <span class="vsl-ar-glow-ring" data-vsl-ar-glow-ring="true" aria-hidden="true"></span>
        <button type="button" class="vsl-ar-btn${hasAvatar && avatarVideoUrl ? ' has-avatar' : ''}" data-vsl-ar-toggle="true" aria-label="Play ${escapeHtml(accessibleName)}" aria-pressed="false"${!cfg.audioUrl ? ' disabled' : ''}>
          ${avatarVideoHtml}
          <svg class="vsl-ar-ico vsl-ar-ico-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.15-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z"/></svg>
          <svg class="vsl-ar-ico vsl-ar-ico-stop" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
          ${pillLabelHtml}
          ${avatarHoverHtml}
        </button>
      </div>
      <div class="vsl-ar-wave-wrap">
        <div class="vsl-ar-wave" data-vsl-ar-wave="true"></div>
        <canvas class="vsl-ar-canvas" data-vsl-ar-canvas="true" aria-label="Audio spectrum scrubber for ${escapeHtml(accessibleName)}"></canvas>
        <audio class="vsl-ar-media" data-vsl-ar-audio="true" preload="metadata"${cfg.audioUrl ? ` src="${escapeHtml(cfg.audioUrl)}"` : ''}></audio>
        <div class="vsl-ar-status" data-vsl-ar-status="true" aria-live="polite">${cfg.audioUrl ? '' : 'Select an audio file from the Media Library.'}</div>
      </div>
    </div>
  </div>
  <script type="application/json" class="vsl-ar-config">${escapeJsonForScriptTag(runtimeConfig)}</script>
</section>`;
}

export function buildAudioReaderStaticCss(): string {
  return `
/* === VERSILIO AUDIO READER (TALKING PRESENTER VIDEO + ANIMATED MATRIX SPECTRUM) === */
html, body {
  overflow-x: clip;
}
.vsl-ar {
  position: relative;
  width: 100%;
  max-width: var(--vsl-ar-max-w, 680px);
  margin: 1.5rem auto;
  box-sizing: border-box;
}
.vsl-ar.vsl-ar-bleed {
  width: 100vw;
  max-width: 100vw;
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
}
.vsl-ar-card {
  position: relative;
  background: var(--vsl-ar-bg, #0f172a);
  color: var(--vsl-ar-text, #f8fafc);
  border: var(--vsl-ar-border, 1px solid #334155);
  border-radius: var(--vsl-ar-radius, 16px);
  padding: var(--vsl-ar-pad, 20px);
  box-shadow: var(--vsl-ar-shadow, none);
  box-sizing: border-box;
  transition: box-shadow 220ms ease, transform 220ms ease;
}
.vsl-ar-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.85rem;
}
.vsl-ar-meta {
  min-width: 0;
  flex: 1 1 auto;
}
.vsl-ar-title {
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.01em;
  color: var(--vsl-ar-text, #f8fafc);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.vsl-ar-subtitle {
  margin-top: 0.15rem;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--vsl-ar-text, #f8fafc);
  opacity: 0.72;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.vsl-ar-time {
  flex: 0 0 auto;
  font-size: 0.8125rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--vsl-ar-text, #f8fafc);
  opacity: 0.82;
  white-space: nowrap;
}
.vsl-ar-stage {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.vsl-ar[data-button-pos="right"] .vsl-ar-stage {
  flex-direction: row-reverse;
}
@keyframes vsl-ar-glow-spin {
  from { transform: translate(-50%, -50%) rotate(0deg); }
  to { transform: translate(-50%, -50%) rotate(360deg); }
}
.vsl-ar-btn-wrap {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  isolation: isolate;
  transition: transform 180ms ease;
}
.vsl-ar-btn-wrap:hover {
  transform: scale(1.04);
}
.vsl-ar-btn-wrap:active {
  transform: scale(0.96);
}
.vsl-ar-glow-halo,
.vsl-ar-glow-ring {
  position: absolute;
  pointer-events: none;
  overflow: hidden;
  opacity: 0;
  transition: opacity 240ms ease;
}
.vsl-ar-glow-halo {
  inset: -6px;
  z-index: 0;
  filter: blur(9px);
}
.vsl-ar-glow-ring {
  inset: -3px;
  z-index: 1;
  background: var(--vsl-ar-btn-soft, rgba(46, 168, 111, 0.24));
}
.vsl-ar-glow-halo::before,
.vsl-ar-glow-ring::before {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  width: 240%;
  aspect-ratio: 1 / 1;
  transform: translate(-50%, -50%) rotate(0deg);
  background: conic-gradient(
    from 0deg,
    transparent 0deg,
    transparent 115deg,
    var(--vsl-ar-btn-bg, #2ea86f) 210deg,
    var(--vsl-ar-spec-peak, #6ee7b7) 302deg,
    #ffffff 346deg,
    transparent 360deg
  );
  animation: vsl-ar-glow-spin 2.1s linear infinite;
  animation-play-state: paused;
  will-change: transform;
}
.vsl-ar[data-state="playing"] .vsl-ar-glow-halo {
  opacity: 0.85;
}
.vsl-ar[data-state="playing"] .vsl-ar-glow-ring {
  opacity: 1;
}
.vsl-ar[data-state="playing"] .vsl-ar-glow-halo::before,
.vsl-ar[data-state="playing"] .vsl-ar-glow-ring::before {
  animation-play-state: running;
}
@media (prefers-reduced-motion: reduce) {
  .vsl-ar-glow-halo::before,
  .vsl-ar-glow-ring::before {
    animation: none;
  }
}
.vsl-ar-btn {
  position: relative;
  z-index: 2;
  isolation: isolate;
  overflow: hidden;
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-width: 48px;
  min-height: 48px;
  padding: 0;
  border: 2px solid transparent;
  background: var(--vsl-ar-btn-bg, #2ea86f);
  color: var(--vsl-ar-btn-icon, #ffffff);
  cursor: pointer;
  font-family: inherit;
  font-weight: 600;
  line-height: 1;
  transition: filter 180ms ease, background-color 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
  box-shadow: 0 6px 16px -4px var(--vsl-ar-btn-glow, rgba(46, 168, 111, 0.35));
}
.vsl-ar-btn:hover:not(:disabled) {
  filter: brightness(1.05);
}
.vsl-ar-btn:focus-visible {
  outline: 2px solid var(--vsl-ar-progress, #2ea86f);
  outline-offset: 4px;
}
.vsl-ar-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}

/* Sizes */
.vsl-ar[data-button-size="sm"] .vsl-ar-btn {
  width: 48px;
  height: 48px;
  font-size: 0.8125rem;
}
.vsl-ar[data-button-size="sm"] .vsl-ar-ico { width: 18px; height: 18px; }

.vsl-ar[data-button-size="md"] .vsl-ar-btn {
  width: 56px;
  height: 56px;
  font-size: 0.875rem;
}
.vsl-ar[data-button-size="md"] .vsl-ar-ico { width: 22px; height: 22px; }

.vsl-ar[data-button-size="lg"] .vsl-ar-btn {
  width: 68px;
  height: 68px;
  font-size: 0.9375rem;
}
.vsl-ar[data-button-size="lg"] .vsl-ar-ico { width: 26px; height: 26px; }

/* Shapes (exact same dimensions & concentric glow border radii in both idle and playing states) */
.vsl-ar[data-button-shape="circle"] .vsl-ar-btn,
.vsl-ar[data-button-shape="circle"] .vsl-ar-btn-wrap,
.vsl-ar[data-button-shape="circle"] .vsl-ar-glow-ring,
.vsl-ar[data-button-shape="circle"] .vsl-ar-glow-halo { border-radius: 9999px; }

.vsl-ar[data-button-shape="rounded"] .vsl-ar-btn,
.vsl-ar[data-button-shape="rounded"] .vsl-ar-btn-wrap { border-radius: 14px; }
.vsl-ar[data-button-shape="rounded"] .vsl-ar-glow-ring { border-radius: 17px; }
.vsl-ar[data-button-shape="rounded"] .vsl-ar-glow-halo { border-radius: 20px; }

.vsl-ar[data-button-shape="square"] .vsl-ar-btn,
.vsl-ar[data-button-shape="square"] .vsl-ar-btn-wrap { border-radius: 6px; }
.vsl-ar[data-button-shape="square"] .vsl-ar-glow-ring { border-radius: 9px; }
.vsl-ar[data-button-shape="square"] .vsl-ar-glow-halo { border-radius: 12px; }

.vsl-ar[data-button-shape="pill"] .vsl-ar-btn {
  width: auto;
  min-width: 108px;
  padding: 0 1.15rem;
  border-radius: 9999px;
}
.vsl-ar[data-button-shape="pill"] .vsl-ar-btn-wrap,
.vsl-ar[data-button-shape="pill"] .vsl-ar-glow-ring,
.vsl-ar[data-button-shape="pill"] .vsl-ar-glow-halo { border-radius: 9999px; }
.vsl-ar[data-button-shape="pill"][data-button-size="sm"] .vsl-ar-btn {
  min-width: 96px;
}
.vsl-ar[data-button-shape="pill"][data-button-size="lg"] .vsl-ar-btn {
  min-width: 124px;
}

/* Styles */
.vsl-ar[data-button-style="outline"] .vsl-ar-btn {
  background: transparent;
  border-color: var(--vsl-ar-btn-bg, #2ea86f);
  color: var(--vsl-ar-btn-bg, #2ea86f);
  box-shadow: none;
}
.vsl-ar[data-button-style="outline"] .vsl-ar-btn:hover:not(:disabled) {
  background: var(--vsl-ar-btn-soft, rgba(46, 168, 111, 0.16));
}
.vsl-ar[data-button-style="soft"] .vsl-ar-btn {
  background: var(--vsl-ar-btn-soft, rgba(46, 168, 111, 0.16));
  color: var(--vsl-ar-btn-bg, #2ea86f);
  box-shadow: none;
}
.vsl-ar[data-button-style="soft"] .vsl-ar-btn:hover:not(:disabled) {
  background: var(--vsl-ar-btn-soft-hover, rgba(46, 168, 111, 0.26));
}
.vsl-ar[data-button-style="gradient"] .vsl-ar-btn {
  background: linear-gradient(135deg, var(--vsl-ar-btn-bg, #2ea86f), var(--vsl-ar-progress, #6ee7b7));
  color: var(--vsl-ar-btn-icon, #ffffff);
}

/* Play / Stop unique button state */
.vsl-ar-ico,
.vsl-ar-btn-text {
  position: relative;
  z-index: 1;
  transition: opacity 180ms ease;
}
.vsl-ar-ico-stop,
.vsl-ar-lbl-stop {
  display: none;
}
.vsl-ar[data-state="playing"]:not([data-has-avatar="true"]) .vsl-ar-ico-play,
.vsl-ar[data-state="playing"]:not([data-has-avatar="true"]) .vsl-ar-lbl-play {
  display: none;
}
.vsl-ar[data-state="playing"]:not([data-has-avatar="true"]) .vsl-ar-ico-stop,
.vsl-ar[data-state="playing"]:not([data-has-avatar="true"]) .vsl-ar-lbl-stop {
  display: inline-block;
}
/* When Talking Presenter video plays in the button background, fade Play icon/label without collapsing button width */
.vsl-ar[data-state="playing"][data-has-avatar="true"] .vsl-ar-ico-play,
.vsl-ar[data-state="playing"][data-has-avatar="true"] .vsl-ar-lbl-play {
  opacity: 0;
  pointer-events: none;
}
.vsl-ar-ico-play {
  transform: translateX(1px);
}

/* Realistic Talking Presenter Video in Button Background + Transparent Hover Square Overlay */
.vsl-ar-avatar-video {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
  object-position: center 36%;
  opacity: 0;
  pointer-events: none;
  transform: scale(1.04);
  transition: opacity 220ms ease, transform 240ms ease;
}
.vsl-ar-avatar-hover {
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: inherit;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.26);
  backdrop-filter: blur(1.5px);
  opacity: 0;
  pointer-events: none;
  transition: opacity 170ms ease;
}
.vsl-ar-hover-sq {
  height: 44%;
  aspect-ratio: 1 / 1;
  max-width: 44%;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.44);
  border: 2px solid rgba(255, 255, 255, 0.88);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
  transition: transform 170ms ease;
  transform: scale(0.86);
}
.vsl-ar[data-state="playing"] .vsl-ar-btn {
  border-color: rgba(255, 255, 255, 0.22);
  box-shadow: 0 6px 18px -6px rgba(15, 23, 42, 0.5);
}
.vsl-ar[data-state="playing"][data-has-avatar="true"] .vsl-ar-avatar-video {
  opacity: 1;
  transform: scale(1);
}
.vsl-ar[data-state="playing"][data-has-avatar="true"] .vsl-ar-btn.has-avatar:hover .vsl-ar-avatar-hover,
.vsl-ar[data-state="playing"][data-has-avatar="true"] .vsl-ar-btn.has-avatar:focus-visible .vsl-ar-avatar-hover {
  opacity: 1;
}
.vsl-ar[data-state="playing"][data-has-avatar="true"] .vsl-ar-btn.has-avatar:hover .vsl-ar-hover-sq,
.vsl-ar[data-state="playing"][data-has-avatar="true"] .vsl-ar-btn.has-avatar:focus-visible .vsl-ar-hover-sq {
  transform: scale(1);
}

/* Spectrum container */
.vsl-ar-wave-wrap {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  min-height: var(--vsl-ar-wave-h, 68px);
}
.vsl-ar-wave {
  display: none;
  width: 100%;
  min-height: var(--vsl-ar-wave-h, 68px);
  cursor: pointer;
}
.vsl-ar-canvas {
  display: block;
  width: 100%;
  height: var(--vsl-ar-wave-h, 68px);
  cursor: pointer;
  touch-action: none;
}
.vsl-ar-media {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.vsl-ar-status {
  font-size: 0.75rem;
  color: var(--vsl-ar-text, #f8fafc);
  opacity: 0.72;
  margin-top: 0.25rem;
}
.vsl-ar-status:empty {
  display: none;
}

@media (max-width: 560px) {
  .vsl-ar-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }
  .vsl-ar-stage {
    gap: 0.75rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .vsl-ar-card,
  .vsl-ar-btn,
  .vsl-ar-avatar-video,
  .vsl-ar-avatar-hover,
  .vsl-ar-hover-sq {
    transition: none !important;
  }
}
`;
}

/**
 * Shared ES5-compatible matrix spectrum & talking video core script body
 * used by both ES module (`assets/audio-readers.js`) and `file://` fallback (`assets/site-fx.js`).
 */
function buildSharedMatrixRuntimeSnippet(): string {
  return `
function vslArHexRgba(hex, alpha) {
  var c = String(hex || '#94a3b8').trim().replace(/^#/, '');
  var r = 148, g = 163, b = 184;
  if (/^[0-9a-fA-F]{3}$/.test(c)) {
    r = parseInt(c[0] + c[0], 16); g = parseInt(c[1] + c[1], 16); b = parseInt(c[2] + c[2], 16);
  } else if (/^[0-9a-fA-F]{6}$/.test(c)) {
    r = parseInt(c.slice(0, 2), 16); g = parseInt(c.slice(2, 4), 16); b = parseInt(c.slice(4, 6), 16);
  }
  return 'rgba(' + r + ',' + g + ',' + b + ',' + Math.max(0, Math.min(1, alpha)) + ')';
}
function vslArDrawCell(ctx, style, x, y, w, h, rad) {
  if (w <= 0.5 || h <= 0.5) return;
  if (style === 'circles') {
    var rr = Math.max(1, Math.min(w, h) * 0.48);
    ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.5, rr, 0, Math.PI * 2); ctx.fill(); return;
  }
  if (style === 'diamonds') {
    var cx = x + w * 0.5, cy = y + h * 0.5;
    ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(x + w, cy); ctx.lineTo(cx, y + h); ctx.lineTo(x, cy); ctx.closePath(); ctx.fill(); return;
  }
  if (style === 'hexagons') {
    var hx = x + w * 0.5, hy = y + h * 0.5, rx = w * 0.5, ry = h * 0.5;
    ctx.beginPath();
    for (var k = 0; k < 6; k++) {
      var a = (Math.PI / 3) * k - Math.PI / 6;
      var px = hx + Math.cos(a) * rx, py = hy + Math.sin(a) * ry;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); return;
  }
  if (style === 'triangles') {
    ctx.beginPath(); ctx.moveTo(x + w * 0.5, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill(); return;
  }
  var r = style === 'pills' ? Math.min(w, h) * 0.5 : Math.max(0, Math.min(rad, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath(); ctx.fill();
}
function vslArSeedPeaks(seed, count) {
  var h = 2166136261, str = String(seed || 'verselio-audio');
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  var out = [];
  for (var k = 0; k < count; k++) {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    var rnd = ((h >>> 0) % 1000) / 1000;
    var burst = (k % 5 === 1 || k % 7 === 2) ? 0.42 : 0.14;
    var v = 0.24 + burst + 0.34 * rnd;
    out.push(Math.max(0.16, Math.min(0.98, v)));
  }
  return out;
}
function vslArRenderMatrix(ctx, w, h, cfg, levels, caps, ratio, playing) {
  ctx.clearRect(0, 0, w, h);
  var style = cfg.spectrumStyle || 'squares';
  var cols = Math.max(12, Math.min(48, Number(cfg.spectrumColumns) || 28));
  var rows = Math.max(3, Math.min(10, Number(cfg.spectrumRows) || 4));
  var gap = Math.max(1, Math.min(8, isFinite(Number(cfg.spectrumCellGap)) ? Number(cfg.spectrumCellGap) : 3));
  var rad = Math.max(0, Math.min(12, isFinite(Number(cfg.spectrumCellRadius)) ? Number(cfg.spectrumCellRadius) : 3));
  var baseCol = cfg.spectrumBaseColor || '#14532d';
  var midCol = cfg.spectrumMidColor || '#2ea86f';
  var peakCol = cfg.spectrumPeakColor || '#6ee7b7';
  var gridCol = cfg.spectrumGridColor || '#94a3b8';
  var showGrid = cfg.spectrumShowGrid !== false;
  var peakHold = cfg.spectrumPeakHold !== false;
  var mirror = Boolean(cfg.spectrumMirror);
  var glow = Boolean(cfg.spectrumGlow);
  var padY = 4;
  var availH = Math.max(20, h - padY * 2);
  var cellW = Math.max(4, (w - gap * (cols - 1)) / cols);
  var cellH = Math.max(4, (availH - gap * (rows - 1)) / rows);
  var totalW = cols * cellW + (cols - 1) * gap;
  var startX = Math.max(0, (w - totalW) * 0.5);

  if (style === 'bars') {
    for (var bc = 0; bc < cols; bc++) {
      var lv = Math.max(0.06, Math.min(1, levels[bc] || 0.25));
      var bx = startX + bc * (cellW + gap);
      var playedB = ratio > 0.005 && ((bc + 0.5) / cols) <= ratio;
      if (showGrid) {
        ctx.fillStyle = vslArHexRgba(gridCol, 0.16);
        vslArDrawCell(ctx, 'squares', bx, padY, cellW, availH, rad);
      }
      var bh = Math.max(4, lv * availH);
      var by = mirror ? padY + (availH - bh) * 0.5 : padY + availH - bh;
      var gr = ctx.createLinearGradient(bx, by + bh, bx, by);
      gr.addColorStop(0, baseCol); gr.addColorStop(0.55, midCol); gr.addColorStop(1, peakCol);
      ctx.save();
      if (glow && (playing || playedB)) { ctx.shadowColor = midCol; ctx.shadowBlur = 8; }
      ctx.fillStyle = gr;
      ctx.globalAlpha = (playing || ratio <= 0.005 || playedB) ? 1 : 0.72;
      vslArDrawCell(ctx, 'squares', bx, by, cellW, bh, rad);
      ctx.restore();
    }
  } else {
    for (var c = 0; c < cols; c++) {
      var amp = Math.max(0.08, Math.min(1, levels[c] || 0.32));
      var lit = Math.max(1, Math.min(rows, Math.round(amp * rows)));
      var capR = Math.max(0, Math.min(rows - 1, Math.round((caps[c] || amp) * rows) - 1));
      var x = startX + c * (cellW + gap);
      var played = ratio > 0.005 && ((c + 0.5) / cols) <= ratio;
      for (var r = 0; r < rows; r++) {
        var y = padY + (rows - 1 - r) * (cellH + gap);
        var active = false, isBase = false, isTop = false;
        if (mirror) {
          var midIdx = (rows - 1) * 0.5;
          var dist = Math.abs(r - midIdx);
          var halfSpan = (lit / rows) * (rows * 0.5);
          active = dist <= halfSpan;
          isBase = dist < 0.75 && lit >= Math.ceil(rows * 0.65);
          isTop = active && dist >= halfSpan - 0.85;
        } else {
          active = r < lit;
          isBase = r === 0 && lit >= Math.max(3, Math.ceil(rows * 0.68));
          isTop = r === lit - 1;
        }
        var isCap = !mirror && peakHold && !active && r === capR && capR >= lit;
        if (!active && !isCap) {
          if (showGrid) {
            ctx.fillStyle = vslArHexRgba(gridCol, 0.16);
            vslArDrawCell(ctx, style, x, y, cellW, cellH, rad);
          }
          continue;
        }
        var fill = isCap ? peakCol : (isBase ? baseCol : (isTop && lit >= 2 ? peakCol : midCol));
        ctx.save();
        if (glow && (playing || played)) { ctx.shadowColor = fill; ctx.shadowBlur = 7; }
        ctx.fillStyle = fill;
        ctx.globalAlpha = isCap ? 0.82 : ((playing || ratio <= 0.005 || played) ? 1 : 0.74);
        vslArDrawCell(ctx, style, x, y, cellW, cellH, rad);
        ctx.restore();
      }
    }
  }
  var cw = isFinite(Number(cfg.cursorWidth)) ? Number(cfg.cursorWidth) : 2;
  if (cw > 0 && ratio > 0.005) {
    ctx.fillStyle = cfg.cursorColor || peakCol;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(Math.round(startX + ratio * totalW), 2, cw, Math.max(8, h - 4));
    ctx.globalAlpha = 1;
  }
}
`;
}

/**
 * Self-hosted static ES module (`assets/audio-readers.js`) for exported Verselio sites.
 * Zero external CDN calls, 100% strict CSP `script-src 'self'` compliant, featuring
 * talking presenter video playback button with hover transparent stop square and
 * customizable animated LED matrix spectrum (Web Audio AnalyserNode + smooth fallback).
 */
export function buildAudioReaderStaticModuleJs(): string {
  return `import WaveSurfer from './wavesurfer.esm.js';

const activeControllers = new Set();

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m + ':' + String(s).padStart(2, '0');
}
${buildSharedMatrixRuntimeSnippet()}

function initReader(section) {
  if (!section || section.dataset.vslArMounted === '1') return;
  section.dataset.vslArMounted = '1';

  const cfgEl = section.querySelector('script.vsl-ar-config');
  const waveEl = section.querySelector('[data-vsl-ar-wave="true"]');
  const canvasEl = section.querySelector('[data-vsl-ar-canvas="true"]');
  const audioEl = section.querySelector('[data-vsl-ar-audio="true"]');
  const videoEl = section.querySelector('[data-vsl-ar-video="true"]');
  const btnEl = section.querySelector('[data-vsl-ar-toggle="true"]');
  const timeEl = section.querySelector('[data-vsl-ar-time="true"]');
  const statusEl = section.querySelector('[data-vsl-ar-status="true"]');

  if (!cfgEl || !btnEl) return;

  let cfg = {};
  try {
    cfg = JSON.parse(cfgEl.textContent || '{}');
  } catch {
    return;
  }

  const audioUrl = typeof cfg.audioUrl === 'string' ? cfg.audioUrl.trim() : '';
  const title = typeof cfg.title === 'string' && cfg.title.trim() ? cfg.title.trim() : 'audio track';

  if (!audioUrl) {
    btnEl.disabled = true;
    return;
  }

  if (audioEl && !audioEl.getAttribute('src')) {
    audioEl.setAttribute('src', audioUrl);
  }

  const cols = Math.max(12, Math.min(48, Number(cfg.spectrumColumns) || 28));
  let duration = 0;
  let basePeaks = vslArSeedPeaks(audioUrl + '|' + title, cols);
  let liveLevels = basePeaks.slice();
  let peakCaps = basePeaks.slice();
  let ws = null;
  let rafId = 0;
  let dragging = false;
  let audioCtx = null;
  let analyser = null;
  let freqBins = null;

  section.setAttribute('data-ar-mode', 'canvas');

  const ensureAnalyser = () => {
    if (analyser || !audioEl) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
      const srcNode = audioCtx.createMediaElementSource(audioEl);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.72;
      srcNode.connect(analyser);
      analyser.connect(audioCtx.destination);
      freqBins = new Uint8Array(analyser.frequencyBinCount);
    } catch {
      analyser = null;
    }
  };

  const syncAvatarVideo = (playing) => {
    if (!videoEl) return;
    try {
      if (playing) {
        videoEl.muted = true;
        videoEl.loop = true;
        const p = videoEl.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        videoEl.pause();
        videoEl.currentTime = 0;
      }
    } catch {}
  };

  const updateTimeDisplay = (cur, dur) => {
    const safeCur = Number.isFinite(cur) && cur >= 0 ? cur : 0;
    const safeDur = Number.isFinite(dur) && dur > 0 ? dur : duration;
    if (safeDur > 0) duration = safeDur;
    section.dataset.currentTime = safeCur.toFixed(2);
    section.dataset.duration = safeDur.toFixed(2);
    if (timeEl) {
      timeEl.textContent = formatTime(safeCur) + ' / ' + formatTime(safeDur);
    }
  };

  const setPlayingState = (playing) => {
    section.dataset.state = playing ? 'playing' : 'idle';
    btnEl.setAttribute('aria-pressed', playing ? 'true' : 'false');
    btnEl.setAttribute('aria-label', (playing ? 'Stop ' : 'Play ') + title);
    syncAvatarVideo(playing);
  };

  const renderCanvasSpectrum = () => {
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const cssW = Math.max(120, Math.round(rect.width || (waveEl ? waveEl.clientWidth : 0) || 320));
    const cssH = Math.max(32, Number(cfg.waveformHeightPx) || 68);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvasEl.width !== Math.round(cssW * dpr) || canvasEl.height !== Math.round(cssH * dpr)) {
      canvasEl.width = Math.round(cssW * dpr);
      canvasEl.height = Math.round(cssH * dpr);
    }
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;

    const cur = audioEl ? audioEl.currentTime || 0 : 0;
    const dur = (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) ? audioEl.duration : duration;
    const ratio = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;
    const isPlaying = Boolean(audioEl && !audioEl.paused && !audioEl.ended);
    const nowSec = performance.now() * 0.006;

    let hasRealEnergy = false;
    let avgEnergy = 0;
    if (isPlaying && analyser && freqBins) {
      try {
        analyser.getByteFrequencyData(freqBins);
        const activeSpan = Math.max(8, Math.floor(freqBins.length * 0.42));
        let sum = 0;
        for (let i = 0; i < activeSpan; i++) {
          sum += freqBins[i];
          if (freqBins[i] > 3) hasRealEnergy = true;
        }
        avgEnergy = sum / (activeSpan * 255);
      } catch {}
    }

    for (let c = 0; c < cols; c++) {
      let target = basePeaks[c] || 0.32;
      if (isPlaying) {
        const beat = 0.5 + 0.5 * Math.sin(nowSec * 2.1 + c * 0.62);
        const harmonic = 0.5 + 0.5 * Math.cos(nowSec * 3.4 - c * 0.38);
        if (hasRealEnergy && freqBins) {
          const maxBin = Math.max(8, Math.floor(freqBins.length * 0.38));
          const frac = c / Math.max(1, cols - 1);
          const logBin = Math.min(maxBin - 1, Math.floor(Math.pow(maxBin, frac) - 1));
          const neighbor = Math.min(maxBin - 1, logBin + 1);
          const rawBand = ((freqBins[logBin] + freqBins[neighbor]) * 0.5) / 255;
          const energyPulse = Math.min(1, avgEnergy * 2.6);
          const musicalFloor = energyPulse * (0.22 + 0.46 * (basePeaks[c] || 0.35) + 0.34 * beat * harmonic);
          target = Math.max(0.18, Math.min(0.99, Math.max(rawBand * 1.28, musicalFloor)));
        } else {
          target = Math.max(0.18, Math.min(0.99, basePeaks[c] * 0.48 + beat * 0.34 + harmonic * 0.24));
        }
      }
      liveLevels[c] = isPlaying ? liveLevels[c] * 0.52 + target * 0.48 : basePeaks[c];
      if (liveLevels[c] >= peakCaps[c]) {
        peakCaps[c] = liveLevels[c];
      } else {
        peakCaps[c] = Math.max(liveLevels[c], peakCaps[c] - (isPlaying ? 0.018 : 0.04));
      }
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    vslArRenderMatrix(ctx, cssW, cssH, cfg, liveLevels, peakCaps, ratio, isPlaying);
    ctx.restore();
  };

  const stopRaf = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tickCanvas = () => {
    renderCanvasSpectrum();
    if (audioEl && !audioEl.paused && !audioEl.ended) {
      updateTimeDisplay(audioEl.currentTime || 0, audioEl.duration || duration);
      rafId = requestAnimationFrame(tickCanvas);
    } else {
      rafId = 0;
    }
  };

  renderCanvasSpectrum();
  if (typeof ResizeObserver !== 'undefined' && canvasEl) {
    try {
      const ro = new ResizeObserver(() => renderCanvasSpectrum());
      ro.observe(canvasEl);
    } catch {}
  }

  const seekCanvasFromClientX = (clientX) => {
    if (!canvasEl || !audioEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const dur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : duration;
    if (dur > 0) {
      audioEl.currentTime = pct * dur;
      updateTimeDisplay(audioEl.currentTime, dur);
      renderCanvasSpectrum();
    }
  };

  if (canvasEl) {
    canvasEl.addEventListener('pointerdown', (ev) => {
      dragging = true;
      try { canvasEl.setPointerCapture(ev.pointerId); } catch {}
      seekCanvasFromClientX(ev.clientX);
    });
    canvasEl.addEventListener('pointermove', (ev) => {
      if (dragging) seekCanvasFromClientX(ev.clientX);
    });
    const endDrag = () => { dragging = false; };
    canvasEl.addEventListener('pointerup', endDrag);
    canvasEl.addEventListener('pointercancel', endDrag);
  }

  const controller = {
    stop() {
      stopRaf();
      if (ws) {
        try { ws.stop(); } catch {}
      }
      if (audioEl) {
        try {
          audioEl.pause();
          audioEl.currentTime = 0;
        } catch {}
      }
      setPlayingState(false);
      updateTimeDisplay(0, duration);
      renderCanvasSpectrum();
    },
  };
  activeControllers.add(controller);

  if (audioEl) {
    audioEl.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        duration = audioEl.duration;
        updateTimeDisplay(audioEl.currentTime || 0, duration);
        renderCanvasSpectrum();
      }
    });
    audioEl.addEventListener('play', () => {
      activeControllers.forEach((other) => {
        if (other !== controller) other.stop();
      });
      setPlayingState(true);
      stopRaf();
      rafId = requestAnimationFrame(tickCanvas);
    });
    audioEl.addEventListener('pause', () => {
      stopRaf();
      setPlayingState(false);
      renderCanvasSpectrum();
    });
    audioEl.addEventListener('ended', () => {
      stopRaf();
      try { audioEl.currentTime = 0; } catch {}
      setPlayingState(false);
      updateTimeDisplay(0, duration);
      renderCanvasSpectrum();
    });
    audioEl.addEventListener('timeupdate', () => {
      updateTimeDisplay(audioEl.currentTime || 0, audioEl.duration || duration);
    });
  }

  // Optional WaveSurfer peak decoder (keeps custom matrix canvas visible at all times)
  if (waveEl) {
    try {
      ws = WaveSurfer.create({
        container: waveEl,
        media: audioEl || undefined,
        url: audioUrl,
        height: Number(cfg.waveformHeightPx) || 68,
        waveColor: cfg.waveColor || '#64748b',
        progressColor: cfg.progressColor || '#2ea86f',
        dragToSeek: true,
        interact: false,
      });
      ws.on('ready', (dur) => {
        duration = Number.isFinite(dur) && dur > 0 ? dur : (ws.getDuration() || (audioEl ? audioEl.duration : 0) || 0);
        try {
          const decoded = ws.getDecodedData && ws.getDecodedData();
          if (decoded && decoded.numberOfChannels > 0) {
            const ch = decoded.getChannelData(0);
            const blockSize = Math.max(1, Math.floor(ch.length / cols));
            const realPeaks = [];
            let maxVal = 0.01;
            for (let i = 0; i < cols; i++) {
              let peak = 0;
              const start = i * blockSize;
              const end = Math.min(ch.length, start + blockSize);
              for (let j = start; j < end; j += 8) {
                const v = Math.abs(ch[j]);
                if (v > peak) peak = v;
              }
              if (peak > maxVal) maxVal = peak;
              realPeaks.push(peak);
            }
            basePeaks = realPeaks.map((v) => Math.max(0.16, Math.min(0.98, v / maxVal)));
            liveLevels = basePeaks.slice();
            peakCaps = basePeaks.slice();
          }
        } catch {}
        if (statusEl) statusEl.textContent = '';
        btnEl.disabled = false;
        updateTimeDisplay(audioEl ? audioEl.currentTime || 0 : 0, duration);
        renderCanvasSpectrum();
      });
      ws.on('error', () => {
        if (statusEl) statusEl.textContent = '';
        btnEl.disabled = false;
      });
    } catch {
      ws = null;
    }
  }

  btnEl.addEventListener('click', () => {
    const playingNow = section.dataset.state === 'playing';
    if (playingNow) {
      controller.stop();
      return;
    }
    ensureAnalyser();
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (audioEl) {
      const ap = audioEl.play();
      if (ap && typeof ap.catch === 'function') {
        ap.catch(() => setPlayingState(false));
      }
    }
  });
}

function bootAll() {
  document.querySelectorAll('[data-vsl-audio-reader="true"]').forEach(initReader);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootAll, { once: true });
} else {
  bootAll();
}
`;
}

/**
 * Classic ES5-safe fallback embedded in `assets/site-fx.js` so Audio Reader matrix spectrum,
 * talking presenter video, and playback ALSO work if opened directly via `file://`.
 */
export function buildAudioReaderFallbackStaticJs(): string {
  return `
  /* Audio Reader Classic Zero-CORS Fallback (talking video + animated matrix spectrum even on file://) */
  (function(){
    function fmtTime(sec){
      if(!isFinite(sec) || sec < 0) return '0:00';
      var t = Math.floor(sec), m = Math.floor(t / 60), s = t % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }
    ${buildSharedMatrixRuntimeSnippet()}
    function mountFallback(section){
      if(!section || section.dataset.vslArMounted === '1') return;
      section.dataset.vslArMounted = '1';
      section.setAttribute('data-ar-mode', 'canvas');
      var cfgEl = section.querySelector('script.vsl-ar-config');
      var canvasEl = section.querySelector('[data-vsl-ar-canvas="true"]');
      var audioEl = section.querySelector('[data-vsl-ar-audio="true"]');
      var videoEl = section.querySelector('[data-vsl-ar-video="true"]');
      var btnEl = section.querySelector('[data-vsl-ar-toggle="true"]');
      var timeEl = section.querySelector('[data-vsl-ar-time="true"]');
      if(!cfgEl || !canvasEl || !audioEl || !btnEl) return;
      var cfg = {};
      try { cfg = JSON.parse(cfgEl.textContent || '{}'); } catch(_e) { return; }
      var url = typeof cfg.audioUrl === 'string' ? cfg.audioUrl.trim() : '';
      if(!url) return;
      if(!audioEl.getAttribute('src')) audioEl.setAttribute('src', url);
      var cols = Math.max(12, Math.min(48, Number(cfg.spectrumColumns) || 28));
      var basePeaks = vslArSeedPeaks(url + '|' + (cfg.title || ''), cols);
      var levels = basePeaks.slice();
      var caps = basePeaks.slice();
      var raf = 0;
      function syncVideo(playing){
        if(!videoEl) return;
        try {
          if(playing){ videoEl.muted = true; videoEl.loop = true; var vp = videoEl.play(); if(vp && vp.catch) vp.catch(function(){}); }
          else { videoEl.pause(); videoEl.currentTime = 0; }
        } catch(_e){}
      }
      function draw(){
        var rect = canvasEl.getBoundingClientRect();
        var w = Math.max(120, Math.round(rect.width || 320));
        var h = Math.max(32, Number(cfg.waveformHeightPx) || 68);
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        if(canvasEl.width !== Math.round(w * dpr) || canvasEl.height !== Math.round(h * dpr)){
          canvasEl.width = Math.round(w * dpr);
          canvasEl.height = Math.round(h * dpr);
        }
        var ctx = canvasEl.getContext('2d');
        if(!ctx) return;
        var dur = isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 0;
        var ratio = dur > 0 ? Math.max(0, Math.min(1, (audioEl.currentTime || 0) / dur)) : 0;
        var playing = !audioEl.paused && !audioEl.ended;
        var t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.006;
        for(var c = 0; c < cols; c++){
          var target = basePeaks[c];
          if(playing){
            var b1 = 0.5 + 0.5 * Math.sin(t * 2.1 + c * 0.62);
            var b2 = 0.5 + 0.5 * Math.cos(t * 3.4 - c * 0.38);
            target = Math.max(0.14, Math.min(0.99, basePeaks[c] * 0.48 + b1 * 0.34 + b2 * 0.24));
          }
          levels[c] = playing ? levels[c] * 0.52 + target * 0.48 : basePeaks[c];
          if(levels[c] >= caps[c]) caps[c] = levels[c];
          else caps[c] = Math.max(levels[c], caps[c] - (playing ? 0.018 : 0.04));
        }
        ctx.save(); ctx.scale(dpr, dpr);
        vslArRenderMatrix(ctx, w, h, cfg, levels, caps, ratio, playing);
        ctx.restore();
      }
      function syncTime(){
        var cur = audioEl.currentTime || 0;
        var dur = isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 0;
        section.dataset.currentTime = cur.toFixed(2);
        section.dataset.duration = dur.toFixed(2);
        if(timeEl) timeEl.textContent = fmtTime(cur) + ' / ' + fmtTime(dur);
      }
      function tick(){
        draw(); syncTime();
        if(!audioEl.paused && !audioEl.ended) raf = requestAnimationFrame(tick); else raf = 0;
      }
      draw();
      audioEl.addEventListener('loadedmetadata', function(){ syncTime(); draw(); });
      audioEl.addEventListener('play', function(){ section.dataset.state = 'playing'; btnEl.setAttribute('aria-pressed', 'true'); syncVideo(true); if(!raf) raf = requestAnimationFrame(tick); });
      audioEl.addEventListener('pause', function(){ section.dataset.state = 'idle'; btnEl.setAttribute('aria-pressed', 'false'); syncVideo(false); if(raf){ cancelAnimationFrame(raf); raf = 0; } draw(); });
      audioEl.addEventListener('ended', function(){ audioEl.currentTime = 0; section.dataset.state = 'idle'; btnEl.setAttribute('aria-pressed', 'false'); syncVideo(false); syncTime(); draw(); });
      canvasEl.addEventListener('click', function(ev){
        var rect = canvasEl.getBoundingClientRect();
        var pct = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
        if(isFinite(audioEl.duration) && audioEl.duration > 0){ audioEl.currentTime = pct * audioEl.duration; syncTime(); draw(); }
      });
      btnEl.disabled = false;
      btnEl.addEventListener('click', function(){
        if(!audioEl.paused){ audioEl.pause(); audioEl.currentTime = 0; syncVideo(false); syncTime(); draw(); }
        else { var p = audioEl.play(); if(p && p.catch) p.catch(function(){}); }
      });
    }
    setTimeout(function(){
      document.querySelectorAll('[data-vsl-audio-reader="true"]').forEach(function(sec){
        if(sec.dataset.vslArMounted !== '1') mountFallback(sec);
      });
    }, 450);
  })();
`;
}
