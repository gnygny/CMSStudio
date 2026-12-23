import type {
  AudioReaderButtonShape,
  AudioReaderButtonSize,
  AudioReaderButtonStyle,
  AudioReaderConfig,
  AudioReaderShadowPreset,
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
  { id: 'sm', label: 'Small (44px)' },
  { id: 'md', label: 'Medium (52px)' },
  { id: 'lg', label: 'Large (62px)' },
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
    progressColor: '#38bdf8',
    cursorColor: '#f8fafc',
    buttonBgColor: '#38bdf8',
    buttonIconColor: '#0f172a',
    buttonShape: 'circle',
    buttonSize: 'md',
    buttonStyle: 'solid',
    buttonPosition: 'left',
    shadowPreset: 'medium',
    shadowColor: '#0f172a',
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
  };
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
  scrollAttr = ''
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

  return `<section class="${classes.join(' ')}" data-vsl-audio-reader="true" data-state="idle" data-button-pos="${cfg.buttonPosition}" data-button-shape="${cfg.buttonShape}" data-button-size="${cfg.buttonSize}" data-button-style="${cfg.buttonStyle}" data-width-preset="${cfg.widthPreset}" data-current-time="0" data-duration="0" style="${escapeHtml(styleInline)}"${scrollAttr}>
  <div class="vsl-ar-card">
    ${headerHtml}
    <div class="vsl-ar-stage">
      <button type="button" class="vsl-ar-btn" data-vsl-ar-toggle="true" aria-label="Play ${escapeHtml(accessibleName)}" aria-pressed="false"${!cfg.audioUrl ? ' disabled' : ''}>
        <svg class="vsl-ar-ico vsl-ar-ico-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.15-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z"/></svg>
        <svg class="vsl-ar-ico vsl-ar-ico-stop" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
        ${pillLabelHtml}
      </button>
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
/* === VERSILIO AUDIO READER (WAVESURFER.JS + CANVAS SPECTRUM FALLBACK) === */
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
.vsl-ar-btn {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-width: 44px;
  min-height: 44px;
  padding: 0;
  border: 2px solid transparent;
  background: var(--vsl-ar-btn-bg, #38bdf8);
  color: var(--vsl-ar-btn-icon, #0f172a);
  cursor: pointer;
  font-family: inherit;
  font-weight: 600;
  line-height: 1;
  transition: transform 160ms ease, filter 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
  box-shadow: 0 6px 16px -4px var(--vsl-ar-btn-glow, rgba(56, 189, 248, 0.35));
}
.vsl-ar-btn:hover:not(:disabled) {
  transform: scale(1.04);
  filter: brightness(1.06);
}
.vsl-ar-btn:active:not(:disabled) {
  transform: scale(0.96);
}
.vsl-ar-btn:focus-visible {
  outline: 2px solid var(--vsl-ar-progress, #38bdf8);
  outline-offset: 3px;
}
.vsl-ar-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}

/* Sizes */
.vsl-ar[data-button-size="sm"] .vsl-ar-btn {
  width: 44px;
  height: 44px;
  font-size: 0.8125rem;
}
.vsl-ar[data-button-size="sm"] .vsl-ar-ico { width: 18px; height: 18px; }

.vsl-ar[data-button-size="md"] .vsl-ar-btn {
  width: 52px;
  height: 52px;
  font-size: 0.875rem;
}
.vsl-ar[data-button-size="md"] .vsl-ar-ico { width: 22px; height: 22px; }

.vsl-ar[data-button-size="lg"] .vsl-ar-btn {
  width: 62px;
  height: 62px;
  font-size: 0.9375rem;
}
.vsl-ar[data-button-size="lg"] .vsl-ar-ico { width: 26px; height: 26px; }

/* Shapes */
.vsl-ar[data-button-shape="circle"] .vsl-ar-btn { border-radius: 9999px; }
.vsl-ar[data-button-shape="rounded"] .vsl-ar-btn { border-radius: 14px; }
.vsl-ar[data-button-shape="square"] .vsl-ar-btn { border-radius: 4px; }
.vsl-ar[data-button-shape="pill"] .vsl-ar-btn {
  width: auto;
  padding: 0 1.15rem;
  border-radius: 9999px;
}

/* Styles */
.vsl-ar[data-button-style="outline"] .vsl-ar-btn {
  background: transparent;
  border-color: var(--vsl-ar-btn-bg, #38bdf8);
  color: var(--vsl-ar-btn-bg, #38bdf8);
  box-shadow: none;
}
.vsl-ar[data-button-style="outline"] .vsl-ar-btn:hover:not(:disabled) {
  background: var(--vsl-ar-btn-soft, rgba(56, 189, 248, 0.16));
}
.vsl-ar[data-button-style="soft"] .vsl-ar-btn {
  background: var(--vsl-ar-btn-soft, rgba(56, 189, 248, 0.16));
  color: var(--vsl-ar-btn-bg, #38bdf8);
  box-shadow: none;
}
.vsl-ar[data-button-style="soft"] .vsl-ar-btn:hover:not(:disabled) {
  background: var(--vsl-ar-btn-soft-hover, rgba(56, 189, 248, 0.26));
}
.vsl-ar[data-button-style="gradient"] .vsl-ar-btn {
  background: linear-gradient(135deg, var(--vsl-ar-btn-bg, #38bdf8), var(--vsl-ar-progress, #38bdf8));
  color: var(--vsl-ar-btn-icon, #0f172a);
}

/* Play / Stop unique button state */
.vsl-ar-ico-stop,
.vsl-ar-lbl-stop {
  display: none;
}
.vsl-ar[data-state="playing"] .vsl-ar-ico-play,
.vsl-ar[data-state="playing"] .vsl-ar-lbl-play {
  display: none;
}
.vsl-ar[data-state="playing"] .vsl-ar-ico-stop,
.vsl-ar[data-state="playing"] .vsl-ar-lbl-stop {
  display: inline-block;
}
.vsl-ar-ico-play {
  transform: translateX(1px);
}

/* Waveform spectrum container */
.vsl-ar-wave-wrap {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  min-height: var(--vsl-ar-wave-h, 68px);
}
.vsl-ar-wave {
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
.vsl-ar[data-ar-mode="wavesurfer"] .vsl-ar-canvas {
  display: none;
}
.vsl-ar[data-ar-mode="canvas"] .vsl-ar-wave {
  display: none;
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
  .vsl-ar-btn {
    transition: none !important;
  }
}
`;
}

/**
 * Self-hosted static ES module (`assets/audio-readers.js`) for exported Verselio sites.
 * Imports `./wavesurfer.esm.js` bundled locally in `assets/` — zero external CDN calls,
 * 100% strict CSP `script-src 'self'` compliant, with resilient native `<audio>` + Canvas
 * bar-spectrum rendering so spectrum display and audio playback never fail after render.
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

function buildSeededPeaks(seedText, count) {
  let h = 2166136261;
  const str = String(seedText || 'verselio-audio');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const peaks = [];
  for (let i = 0; i < count; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const rnd = ((h >>> 0) % 1000) / 1000;
    const env = Math.sin((i / Math.max(1, count - 1)) * Math.PI);
    const wave = 0.22 + 0.52 * env + 0.26 * Math.abs(Math.sin(i * 0.37 + rnd * 3.1));
    peaks.push(Math.max(0.12, Math.min(0.98, wave * (0.68 + rnd * 0.42))));
  }
  return peaks;
}

function drawRoundedBar(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
  ctx.fill();
}

function initReader(section) {
  if (!section || section.dataset.vslArMounted === '1') return;
  section.dataset.vslArMounted = '1';

  const cfgEl = section.querySelector('script.vsl-ar-config');
  const waveEl = section.querySelector('[data-vsl-ar-wave="true"]');
  const canvasEl = section.querySelector('[data-vsl-ar-canvas="true"]');
  const audioEl = section.querySelector('[data-vsl-ar-audio="true"]');
  const btnEl = section.querySelector('[data-vsl-ar-toggle="true"]');
  const timeEl = section.querySelector('[data-vsl-ar-time="true"]');
  const statusEl = section.querySelector('[data-vsl-ar-status="true"]');

  if (!cfgEl || !waveEl || !btnEl) return;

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

  let duration = 0;
  let useCanvasFallback = true;
  let peaks = buildSeededPeaks(audioUrl + '|' + title, 96);
  let ws = null;
  let rafId = 0;
  let dragging = false;

  section.setAttribute('data-ar-mode', 'canvas');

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
  };

  const renderCanvasSpectrum = () => {
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const cssW = Math.max(120, Math.round(rect.width || waveEl.clientWidth || 320));
    const cssH = Math.max(32, Number(cfg.waveformHeightPx) || 68);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvasEl.width !== Math.round(cssW * dpr) || canvasEl.height !== Math.round(cssH * dpr)) {
      canvasEl.width = Math.round(cssW * dpr);
      canvasEl.height = Math.round(cssH * dpr);
    }
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    const bw = Math.max(1, Number(cfg.barWidth) || 3);
    const gap = Math.max(0, Number.isFinite(Number(cfg.barGap)) ? Number(cfg.barGap) : 2);
    const rad = Math.max(0, Number.isFinite(Number(cfg.barRadius)) ? Number(cfg.barRadius) : 3);
    const step = bw + gap;
    const barCount = Math.max(12, Math.floor((cssW + gap) / step));
    const totalW = barCount * step - gap;
    const offsetX = Math.max(0, (cssW - totalW) / 2);

    const cur = audioEl ? audioEl.currentTime || 0 : 0;
    const dur = (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) ? audioEl.duration : duration;
    const ratio = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;
    const isPlaying = Boolean(audioEl && !audioEl.paused && !audioEl.ended);
    const nowSec = performance.now() * 0.004;

    for (let i = 0; i < barCount; i++) {
      const pIdx = Math.min(peaks.length - 1, Math.floor((i / barCount) * peaks.length));
      let amp = peaks[pIdx] || 0.3;
      if (isPlaying) {
        const pulse = 0.08 * Math.sin(nowSec * 2.4 + i * 0.45);
        amp = Math.max(0.1, Math.min(0.98, amp + pulse));
      }
      const barH = Math.max(4, Math.round(amp * (cssH - 6)));
      const x = offsetX + i * step;
      const y = (cssH - barH) / 2;
      const barProgress = (i + 0.5) / barCount;
      ctx.fillStyle = barProgress <= ratio ? (cfg.progressColor || '#38bdf8') : (cfg.waveColor || '#64748b');
      drawRoundedBar(ctx, x, y, bw, barH, rad);
    }

    const cursorW = Number.isFinite(Number(cfg.cursorWidth)) ? Number(cfg.cursorWidth) : 2;
    if (cursorW > 0 && ratio > 0) {
      ctx.fillStyle = cfg.cursorColor || '#f8fafc';
      ctx.fillRect(Math.round(offsetX + ratio * totalW), 0, cursorW, cssH);
    }
    ctx.restore();
  };

  const stopRaf = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tickCanvas = () => {
    if (!useCanvasFallback) {
      rafId = 0;
      return;
    }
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
      const ro = new ResizeObserver(() => {
        if (useCanvasFallback) renderCanvasSpectrum();
      });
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
      if (ws && !useCanvasFallback) {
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
      if (useCanvasFallback) renderCanvasSpectrum();
    },
  };
  activeControllers.add(controller);

  if (audioEl) {
    audioEl.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        duration = audioEl.duration;
        updateTimeDisplay(audioEl.currentTime || 0, duration);
        if (useCanvasFallback) renderCanvasSpectrum();
      }
    });
    audioEl.addEventListener('play', () => {
      activeControllers.forEach((other) => {
        if (other !== controller) other.stop();
      });
      setPlayingState(true);
      if (useCanvasFallback) {
        stopRaf();
        rafId = requestAnimationFrame(tickCanvas);
      }
    });
    audioEl.addEventListener('pause', () => {
      stopRaf();
      setPlayingState(false);
      if (useCanvasFallback) renderCanvasSpectrum();
    });
    audioEl.addEventListener('ended', () => {
      stopRaf();
      try { audioEl.currentTime = 0; } catch {}
      setPlayingState(false);
      updateTimeDisplay(0, duration);
      if (useCanvasFallback) renderCanvasSpectrum();
    });
    audioEl.addEventListener('timeupdate', () => {
      if (useCanvasFallback) {
        updateTimeDisplay(audioEl.currentTime || 0, audioEl.duration || duration);
        renderCanvasSpectrum();
      }
    });
  }

  try {
    ws = WaveSurfer.create({
      container: waveEl,
      media: audioEl || undefined,
      url: audioUrl,
      height: Number(cfg.waveformHeightPx) || 68,
      waveColor: cfg.waveColor || '#64748b',
      progressColor: cfg.progressColor || '#38bdf8',
      cursorColor: cfg.cursorColor || '#f8fafc',
      cursorWidth: Number.isFinite(Number(cfg.cursorWidth)) ? Number(cfg.cursorWidth) : 2,
      barWidth: Number(cfg.barWidth) || 3,
      barGap: Number.isFinite(Number(cfg.barGap)) ? Number(cfg.barGap) : 2,
      barRadius: Number.isFinite(Number(cfg.barRadius)) ? Number(cfg.barRadius) : 3,
      normalize: cfg.normalize !== false,
      interact: true,
      dragToSeek: true,
      fillParent: true,
    });
  } catch {
    ws = null;
  }

  if (ws) {
    ws.on('ready', (dur) => {
      duration = Number.isFinite(dur) && dur > 0 ? dur : (ws.getDuration() || (audioEl ? audioEl.duration : 0) || 0);
      try {
        const decoded = ws.getDecodedData && ws.getDecodedData();
        if (decoded && decoded.numberOfChannels > 0) {
          const ch = decoded.getChannelData(0);
          const buckets = 96;
          const blockSize = Math.max(1, Math.floor(ch.length / buckets));
          const realPeaks = [];
          let maxVal = 0.01;
          for (let i = 0; i < buckets; i++) {
            let peak = 0;
            const start = i * blockSize;
            const end = Math.min(ch.length, start + blockSize);
            for (let j = start; j < end; j += 4) {
              const v = Math.abs(ch[j]);
              if (v > peak) peak = v;
            }
            if (peak > maxVal) maxVal = peak;
            realPeaks.push(peak);
          }
          peaks = realPeaks.map((v) => Math.max(0.08, v / maxVal));
        }
      } catch {}
      useCanvasFallback = false;
      section.setAttribute('data-ar-mode', 'wavesurfer');
      if (statusEl) statusEl.textContent = '';
      btnEl.disabled = false;
      updateTimeDisplay(ws.getCurrentTime() || 0, duration);
    });

    ws.on('play', () => {
      activeControllers.forEach((other) => {
        if (other !== controller) other.stop();
      });
      setPlayingState(true);
    });

    ws.on('pause', () => {
      setPlayingState(false);
    });

    ws.on('finish', () => {
      try { ws.setTime(0); } catch {}
      setPlayingState(false);
      updateTimeDisplay(0, duration);
    });

    ws.on('timeupdate', (cur) => {
      updateTimeDisplay(cur, duration || ws.getDuration() || 0);
    });

    ws.on('seeking', (cur) => {
      updateTimeDisplay(cur, duration || ws.getDuration() || 0);
    });

    ws.on('interaction', (newTime) => {
      updateTimeDisplay(newTime, duration || ws.getDuration() || 0);
    });

    ws.on('error', () => {
      useCanvasFallback = true;
      section.setAttribute('data-ar-mode', 'canvas');
      if (statusEl) statusEl.textContent = '';
      btnEl.disabled = false;
      renderCanvasSpectrum();
    });
  }

  btnEl.addEventListener('click', () => {
    const playingNow = section.dataset.state === 'playing';
    if (playingNow) {
      controller.stop();
      return;
    }
    if (ws && !useCanvasFallback) {
      const p = ws.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (audioEl) {
            useCanvasFallback = true;
            section.setAttribute('data-ar-mode', 'canvas');
            renderCanvasSpectrum();
            const ap = audioEl.play();
            if (ap && typeof ap.catch === 'function') ap.catch(() => setPlayingState(false));
          } else {
            setPlayingState(false);
          }
        });
      }
    } else if (audioEl) {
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
 * Classic ES5-safe fallback embedded in `assets/site-fx.js` so Audio Reader spectrum &
 * playback ALSO work if the exported HTML is opened directly via `file://` (where ES
 * module `<script type="module">` is blocked by browser CORS policy).
 */
export function buildAudioReaderFallbackStaticJs(): string {
  return `
  /* Audio Reader Classic Zero-CORS Fallback (ensures spectrum & playback even on file://) */
  (function(){
    function fmtTime(sec){
      if(!isFinite(sec) || sec < 0) return '0:00';
      var t = Math.floor(sec), m = Math.floor(t / 60), s = t % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }
    function seededPeaks(seed, count){
      var h = 2166136261, str = String(seed || 'audio');
      for(var i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      var out = [];
      for(var k = 0; k < count; k++){
        h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
        var r = ((h >>> 0) % 1000) / 1000;
        var env = Math.sin((k / Math.max(1, count - 1)) * Math.PI);
        out.push(Math.max(0.12, Math.min(0.96, (0.22 + 0.52 * env + 0.24 * Math.abs(Math.sin(k * 0.37 + r * 3.1))) * (0.68 + r * 0.42))));
      }
      return out;
    }
    function mountFallback(section){
      if(!section || section.dataset.vslArMounted === '1') return;
      section.dataset.vslArMounted = '1';
      section.setAttribute('data-ar-mode', 'canvas');
      var cfgEl = section.querySelector('script.vsl-ar-config');
      var canvasEl = section.querySelector('[data-vsl-ar-canvas="true"]');
      var audioEl = section.querySelector('[data-vsl-ar-audio="true"]');
      var btnEl = section.querySelector('[data-vsl-ar-toggle="true"]');
      var timeEl = section.querySelector('[data-vsl-ar-time="true"]');
      if(!cfgEl || !canvasEl || !audioEl || !btnEl) return;
      var cfg = {};
      try { cfg = JSON.parse(cfgEl.textContent || '{}'); } catch(_e) { return; }
      var url = typeof cfg.audioUrl === 'string' ? cfg.audioUrl.trim() : '';
      if(!url) return;
      if(!audioEl.getAttribute('src')) audioEl.setAttribute('src', url);
      var peaks = seededPeaks(url + '|' + (cfg.title || ''), 96);
      var raf = 0;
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
        ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, h);
        var bw = Math.max(1, Number(cfg.barWidth) || 3);
        var gap = Math.max(0, isFinite(Number(cfg.barGap)) ? Number(cfg.barGap) : 2);
        var step = bw + gap;
        var cnt = Math.max(12, Math.floor((w + gap) / step));
        var dur = isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 0;
        var ratio = dur > 0 ? Math.max(0, Math.min(1, (audioEl.currentTime || 0) / dur)) : 0;
        var playing = !audioEl.paused && !audioEl.ended;
        var t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.008;
        for(var i = 0; i < cnt; i++){
          var amp = peaks[Math.min(peaks.length - 1, Math.floor((i / cnt) * peaks.length))] || 0.3;
          if(playing) amp = Math.max(0.1, Math.min(0.98, amp + 0.08 * Math.sin(t + i * 0.45)));
          var bh = Math.max(4, Math.round(amp * (h - 6)));
          ctx.fillStyle = ((i + 0.5) / cnt) <= ratio ? (cfg.progressColor || '#38bdf8') : (cfg.waveColor || '#64748b');
          ctx.fillRect(i * step, (h - bh) / 2, bw, bh);
        }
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
      audioEl.addEventListener('play', function(){ section.dataset.state = 'playing'; btnEl.setAttribute('aria-pressed', 'true'); if(!raf) raf = requestAnimationFrame(tick); });
      audioEl.addEventListener('pause', function(){ section.dataset.state = 'idle'; btnEl.setAttribute('aria-pressed', 'false'); if(raf){ cancelAnimationFrame(raf); raf = 0; } draw(); });
      audioEl.addEventListener('ended', function(){ audioEl.currentTime = 0; section.dataset.state = 'idle'; btnEl.setAttribute('aria-pressed', 'false'); syncTime(); draw(); });
      canvasEl.addEventListener('click', function(ev){
        var rect = canvasEl.getBoundingClientRect();
        var pct = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
        if(isFinite(audioEl.duration) && audioEl.duration > 0){ audioEl.currentTime = pct * audioEl.duration; syncTime(); draw(); }
      });
      btnEl.disabled = false;
      btnEl.addEventListener('click', function(){
        if(!audioEl.paused){ audioEl.pause(); audioEl.currentTime = 0; syncTime(); draw(); }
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

