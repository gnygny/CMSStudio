import type {
  PluginItem,
  PopupAnimationType,
  PopupContentFormat,
  PopupHorizontalAlignment,
  PopupItemConfig,
  PopupLinkType,
  PopupMediaKind,
  PopupMediaPosition,
  PopupPluginConfig,
  PopupTargetType,
  PopupVerticalPosition,
  TickerItemConfig,
  TickerPluginConfig,
  TopToPagePluginConfig,
} from '../types/cms';
import { sanitizeCssColor, sanitizeCssFontStack, sanitizeUrl } from './security';

export const POPUP_PLUGIN_ID = 'plg-magnific-popup';
export const TOP_TO_PAGE_PLUGIN_ID = 'plg-top-to-page';
export const TICKER_PLUGIN_ID = 'plg-ticker';

export const POPUP_ANIMATION_OPTIONS: Array<{ id: PopupAnimationType; label: string; group: string }> = [
  { id: 'fade-zoom', label: 'Fade Zoom (Magnific)', group: 'Magnific' },
  { id: 'fade-slide', label: 'Fade Slide (Magnific)', group: 'Magnific' },
  { id: 'fade-in', label: 'Fade In', group: 'Fade' },
  { id: 'slide-left', label: 'Slide In from Left', group: 'Slide' },
  { id: 'slide-right', label: 'Slide In from Right', group: 'Slide' },
  { id: 'slide-top', label: 'Slide In from Top', group: 'Slide' },
  { id: 'slide-bottom', label: 'Slide In from Bottom', group: 'Slide' },
  { id: 'flip-vertical', label: 'Vertical 3D Flip', group: '3D Flip' },
  { id: 'flip-horizontal', label: 'Horizontal 3D Flip', group: '3D Flip' },
  { id: 'blink', label: 'Blinking Attention', group: 'Attention' },
];

export const TICKER_FONT_PRESETS: Array<{ label: string; stack: string }> = [
  { label: 'Modern Sans (Inter / System)', stack: "'Inter', system-ui, -apple-system, sans-serif" },
  { label: 'Editorial Serif (Georgia)', stack: "Georgia, 'Times New Roman', serif" },
  { label: 'Monospace Wire (JetBrains / Mono)', stack: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace" },
  { label: 'Display Condensed (Impact / Arial Narrow)', stack: "'Arial Narrow', 'Helvetica Neue', Arial, sans-serif" },
  { label: 'Humanist Sans (Trebuchet / Verdana)', stack: "'Trebuchet MS', Verdana, sans-serif" },
];

const VALID_POSITIONS = new Set<PopupVerticalPosition>(['center', 'top', 'bottom']);
const VALID_ALIGNMENTS = new Set<PopupHorizontalAlignment>(['left', 'center', 'right']);
const VALID_FORMATS = new Set<PopupContentFormat>(['text', 'html', 'markdown']);
const VALID_TARGETS = new Set<PopupTargetType>(['all', 'homepage', 'page', 'post']);
const VALID_MEDIA_POS = new Set<PopupMediaPosition>(['top', 'bottom', 'left', 'right']);
const VALID_MEDIA_KINDS = new Set<PopupMediaKind>(['image', 'vector', 'video', 'audio']);
const VALID_LINK_TYPES = new Set<PopupLinkType>(['none', 'url', 'post', 'page']);
const VALID_ANIMATIONS = new Set<PopupAnimationType>(POPUP_ANIMATION_OPTIONS.map((a) => a.id));

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function createDefaultPopupItem(overrides?: Partial<PopupItemConfig>): PopupItemConfig {
  const id = overrides?.id || `pop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    name: 'Editorial Announcement',
    selected: true,
    position: 'center',
    alignment: 'center',
    widthPx: 520,
    heightPx: 340,
    contentFormat: 'markdown',
    content: '### Welcome to Verselio\n\nExplore our latest architecture monographs, curated galleries, and zero-cookie editions.',
    targetType: 'homepage',
    targetSlug: '',
    displayBehavior: 'until-click',
    durationSec: 8,
    buttonText: 'Cancel',
    linkType: 'none',
    linkTarget: '',
    animation: 'fade-zoom',
    blinkFrequencyHz: 2,
    blinkDurationSec: 4,
    ...(overrides || {}),
    media: {
      enabled: false,
      url: '',
      kind: 'image',
      alt: 'Popup media',
      sizeMode: 'auto',
      widthPx: 220,
      heightPx: 180,
      position: 'top',
      ...(overrides?.media || {}),
    },
  };
}

export const DEFAULT_POPUP_PLUGIN_CONFIG: PopupPluginConfig = {
  popups: [
    createDefaultPopupItem({
      id: 'pop-welcome-edition',
      name: 'New Edition Welcome',
      selected: false,
      position: 'center',
      alignment: 'center',
      widthPx: 520,
      heightPx: 340,
      contentFormat: 'markdown',
      content: '### New Archival Monograph Available\n\nDiscover our limited print & digital editions crafted with zero trackers.',
      targetType: 'homepage',
      targetSlug: '',
      displayBehavior: 'until-click',
      durationSec: 8,
      buttonText: 'Cancel',
      linkType: 'none',
      linkTarget: '',
      animation: 'fade-zoom',
    }),
  ],
};

export const DEFAULT_TOP_TO_PAGE_CONFIG: TopToPagePluginConfig = {
  imageUrl: '',
  sizePx: 54,
  position: 'bottom-right',
  shape: 'circle',
  bottomThresholdPx: 220,
};

export const DEFAULT_TICKER_CONFIG: TickerPluginConfig = {
  items: [
    {
      id: 'tkr-1',
      text: 'Welcome to Verselio Studio — Zero-cookie Post-Quantum Flat-File Publishing',
      linkUrl: '',
      openInNewTab: false,
    },
    {
      id: 'tkr-2',
      text: 'Explore the new Architecture Monograph & Collector Prints in our Store',
      linkUrl: 'store.html',
      openInNewTab: false,
    },
  ],
  label: 'LATEST',
  position: 'top',
  fontFamily: TICKER_FONT_PRESETS[0].stack,
  fontSizePx: 14,
  bannerHeightPx: 40,
  speedPxPerSec: 70,
  backgroundColor: '#0f172a',
  textColor: '#f8fafc',
  accentColor: '#3b82f6',
  pauseOnHover: true,
  autoHideEnabled: false,
  autoHideAfterSec: 12,
  autoHideOnScroll: false,
  allowDismiss: true,
};

export function normalizePopupItem(raw: Partial<PopupItemConfig> | undefined, fallbackIdx = 0): PopupItemConfig {
  const base = createDefaultPopupItem({ id: `pop-${fallbackIdx + 1}` });
  const r = raw || {};
  const m = r.media || base.media;
  return {
    id: String(r.id || base.id).replace(/[^a-zA-Z0-9_-]/g, '') || base.id,
    name: String(r.name || `Popup ${fallbackIdx + 1}`).slice(0, 120),
    selected: Boolean(r.selected),
    position: VALID_POSITIONS.has(r.position as PopupVerticalPosition) ? (r.position as PopupVerticalPosition) : 'center',
    alignment: VALID_ALIGNMENTS.has(r.alignment as PopupHorizontalAlignment) ? (r.alignment as PopupHorizontalAlignment) : 'center',
    widthPx: Math.round(clampNum(r.widthPx, 240, 1200, 520)),
    heightPx: Math.round(clampNum(r.heightPx, 140, 900, 340)),
    contentFormat: VALID_FORMATS.has(r.contentFormat as PopupContentFormat) ? (r.contentFormat as PopupContentFormat) : 'markdown',
    content: typeof r.content === 'string' ? r.content : base.content,
    targetType: VALID_TARGETS.has(r.targetType as PopupTargetType) ? (r.targetType as PopupTargetType) : 'homepage',
    targetSlug: String(r.targetSlug || '').trim().slice(0, 160),
    media: {
      enabled: Boolean(m.enabled),
      mediaId: m.mediaId ? String(m.mediaId) : undefined,
      url: String(m.url || '').trim(),
      kind: VALID_MEDIA_KINDS.has(m.kind as PopupMediaKind) ? (m.kind as PopupMediaKind) : 'image',
      alt: String(m.alt || 'Popup media').slice(0, 160),
      sizeMode: m.sizeMode === 'custom' ? 'custom' : 'auto',
      widthPx: Math.round(clampNum(m.widthPx, 48, 960, 220)),
      heightPx: Math.round(clampNum(m.heightPx, 48, 720, 180)),
      position: VALID_MEDIA_POS.has(m.position as PopupMediaPosition) ? (m.position as PopupMediaPosition) : 'top',
    },
    displayBehavior: r.displayBehavior === 'auto-duration' ? 'auto-duration' : 'until-click',
    durationSec: clampNum(r.durationSec, 1, 120, 8),
    buttonText: String(r.buttonText || '').trim().slice(0, 60) || 'Cancel',
    linkType: VALID_LINK_TYPES.has(r.linkType as PopupLinkType) ? (r.linkType as PopupLinkType) : 'none',
    linkTarget: String(r.linkTarget || '').trim().slice(0, 300),
    animation: VALID_ANIMATIONS.has(r.animation as PopupAnimationType) ? (r.animation as PopupAnimationType) : 'fade-zoom',
    blinkFrequencyHz: clampNum(r.blinkFrequencyHz, 0.5, 8, 2),
    blinkDurationSec: clampNum(r.blinkDurationSec, 0.5, 30, 4),
  };
}

export function normalizePopupPluginConfig(config?: Record<string, unknown>): PopupPluginConfig {
  const rawPopups = config && Array.isArray(config.popups) ? config.popups : DEFAULT_POPUP_PLUGIN_CONFIG.popups;
  return {
    popups: rawPopups.map((item, idx) => normalizePopupItem(item as Partial<PopupItemConfig>, idx)),
  };
}

export function normalizeTopToPageConfig(config?: Record<string, unknown>): TopToPagePluginConfig {
  const c = config || {};
  const shape = c.shape === 'rounded' || c.shape === 'square' ? c.shape : 'circle';
  return {
    imageUrl: typeof c.imageUrl === 'string' ? c.imageUrl.trim() : '',
    mediaId: typeof c.mediaId === 'string' ? c.mediaId : undefined,
    sizePx: Math.round(clampNum(c.sizePx, 36, 128, DEFAULT_TOP_TO_PAGE_CONFIG.sizePx)),
    position: c.position === 'bottom-left' ? 'bottom-left' : 'bottom-right',
    shape,
    bottomThresholdPx: Math.round(clampNum(c.bottomThresholdPx, 40, 800, DEFAULT_TOP_TO_PAGE_CONFIG.bottomThresholdPx)),
  };
}

export function normalizeTickerConfig(config?: Record<string, unknown>): TickerPluginConfig {
  const c = config || {};
  const rawItems = Array.isArray(c.items) ? c.items : DEFAULT_TICKER_CONFIG.items;
  const items: TickerItemConfig[] = rawItems
    .map((it, idx) => {
      const obj = (it || {}) as Partial<TickerItemConfig>;
      return {
        id: String(obj.id || `tkr-${idx + 1}`),
        text: String(obj.text || '').trim().slice(0, 320),
        linkUrl: String(obj.linkUrl || '').trim().slice(0, 320),
        openInNewTab: Boolean(obj.openInNewTab),
      };
    })
    .filter((it) => it.text.length > 0);

  return {
    items,
    label: typeof c.label === 'string' ? c.label.trim().slice(0, 32) : DEFAULT_TICKER_CONFIG.label,
    position: c.position === 'bottom' ? 'bottom' : 'top',
    fontFamily: sanitizeCssFontStack(
      typeof c.fontFamily === 'string' ? c.fontFamily : DEFAULT_TICKER_CONFIG.fontFamily,
      DEFAULT_TICKER_CONFIG.fontFamily
    ),
    fontSizePx: Math.round(clampNum(c.fontSizePx, 11, 32, DEFAULT_TICKER_CONFIG.fontSizePx)),
    bannerHeightPx: Math.round(clampNum(c.bannerHeightPx, 28, 84, DEFAULT_TICKER_CONFIG.bannerHeightPx)),
    speedPxPerSec: Math.round(clampNum(c.speedPxPerSec, 15, 260, DEFAULT_TICKER_CONFIG.speedPxPerSec)),
    backgroundColor: sanitizeCssColor(
      typeof c.backgroundColor === 'string' ? c.backgroundColor : DEFAULT_TICKER_CONFIG.backgroundColor,
      DEFAULT_TICKER_CONFIG.backgroundColor
    ),
    textColor: sanitizeCssColor(
      typeof c.textColor === 'string' ? c.textColor : DEFAULT_TICKER_CONFIG.textColor,
      DEFAULT_TICKER_CONFIG.textColor
    ),
    accentColor: sanitizeCssColor(
      typeof c.accentColor === 'string' ? c.accentColor : DEFAULT_TICKER_CONFIG.accentColor,
      DEFAULT_TICKER_CONFIG.accentColor
    ),
    pauseOnHover: c.pauseOnHover !== false,
    autoHideEnabled: Boolean(c.autoHideEnabled),
    autoHideAfterSec: Math.round(clampNum(c.autoHideAfterSec, 3, 120, DEFAULT_TICKER_CONFIG.autoHideAfterSec || 12)),
    autoHideOnScroll: Boolean(c.autoHideOnScroll),
    allowDismiss: c.allowDismiss !== false,
  };
}

export function findPluginById(plugins: PluginItem[] | undefined, id: string): PluginItem | undefined {
  return (plugins || []).find((p) => p.id === id);
}

export function matchPopupToPage(
  popup: PopupItemConfig,
  pageContext: { kind: 'homepage' | 'page' | 'post' | 'store' | 'search'; slug: string }
): boolean {
  if (!popup.selected) return false;
  if (popup.targetType === 'all') return true;
  if (popup.targetType === 'homepage') return pageContext.kind === 'homepage';
  if (popup.targetType === 'page') {
    return pageContext.kind === 'page' && popup.targetSlug !== '' && popup.targetSlug === pageContext.slug;
  }
  if (popup.targetType === 'post') {
    return pageContext.kind === 'post' && popup.targetSlug !== '' && popup.targetSlug === pageContext.slug;
  }
  return false;
}

export function resolvePopupActionHref(
  popup: Pick<PopupItemConfig, 'linkType' | 'linkTarget'>,
  depthPrefix = ''
): string {
  if (popup.linkType === 'none' || !popup.linkTarget) return '';
  if (popup.linkType === 'post') {
    const clean = popup.linkTarget.replace(/^\/?(posts\/)?/, '').replace(/\.html$/i, '').replace(/[^a-zA-Z0-9._-]/g, '');
    return clean ? `${depthPrefix}posts/${clean}.html` : '';
  }
  if (popup.linkType === 'page') {
    const clean = popup.linkTarget.replace(/^\//, '').replace(/\.html$/i, '').replace(/[^a-zA-Z0-9._-]/g, '');
    if (!clean || clean === 'index') return `${depthPrefix}index.html`;
    return `${depthPrefix}${clean}.html`;
  }
  const raw = popup.linkTarget.trim();
  if (!raw) return '';
  const safe = sanitizeUrl(raw);
  if (!safe || (safe === '#' && raw !== '#')) return '';
  if (/^(https?:|mailto:|tel:|#)/i.test(safe)) return safe;
  return `${depthPrefix}${safe.replace(/^\//, '')}`;
}

export function resolveTickerLinkHref(rawUrl: string, depthPrefix = ''): string {
  const raw = String(rawUrl || '').trim();
  if (!raw) return '';
  const safe = sanitizeUrl(raw);
  if (!safe || (safe === '#' && raw !== '#')) return '';
  if (/^(https?:|mailto:|tel:|#)/i.test(safe)) return safe;
  return `${depthPrefix}${safe.replace(/^\//, '')}`;
}

export function buildSitePluginsCss(plugins: PluginItem[] | undefined): string {
  const popupPlg = findPluginById(plugins, POPUP_PLUGIN_ID);
  const topPlg = findPluginById(plugins, TOP_TO_PAGE_PLUGIN_ID);
  const tickerPlg = findPluginById(plugins, TICKER_PLUGIN_ID);

  const chunks: string[] = [];

  // 1. Magnific-Popup inspired adaptive popup styles (center/top/bottom, left/center/right, 10 animations, multi-stack)
  if (popupPlg?.enabled) {
    chunks.push(`
.mfp-bg{position:fixed;inset:0;z-index:2040;background:rgba(9,13,20,.64);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);opacity:0;transition:opacity 260ms ease;pointer-events:none}
.mfp-bg.mfp-ready{opacity:1;pointer-events:auto}
.mfp-bg.mfp-removing{opacity:0;pointer-events:none}
.vsl-mfp-stack{position:fixed;inset:0;z-index:2045;pointer-events:none;display:flex;flex-direction:column;gap:14px;padding:20px;overflow-y:auto}
.vsl-mfp-stack.vsl-pos-top{justify-content:flex-start}
.vsl-mfp-stack.vsl-pos-center{justify-content:center}
.vsl-mfp-stack.vsl-pos-bottom{justify-content:flex-end}
.vsl-mfp-stack.vsl-align-left{align-items:flex-start}
.vsl-mfp-stack.vsl-align-center{align-items:center}
.vsl-mfp-stack.vsl-align-right{align-items:flex-end}
.mfp-wrap{position:relative;pointer-events:auto;max-width:calc(100vw - 32px);max-height:calc(100vh - 40px);perspective:1200px}
.mfp-content{position:relative;display:flex;flex-direction:column;width:100%;height:100%;max-width:calc(100vw - 32px);max-height:calc(100vh - 48px);overflow:auto;background:var(--canvas,#ffffff);color:var(--ink,#0f172a);border:1px solid rgba(15,23,42,.18);border-color:color-mix(in srgb,var(--ink,#0f172a) 16%,transparent);border-radius:14px;box-shadow:0 28px 64px -20px rgba(9,13,20,.48);padding:22px;box-sizing:border-box;opacity:0;transition:transform 320ms cubic-bezier(0.16,1,0.3,1),opacity 280ms ease}
.mfp-close{position:absolute;top:10px;right:10px;width:30px;height:30px;border-radius:999px;border:1px solid rgba(15,23,42,.2);border-color:color-mix(in srgb,var(--ink,#0f172a) 18%,transparent);background:var(--surface,#f8fafc);background:color-mix(in srgb,var(--surface,#f8fafc) 88%,transparent);color:inherit;font-size:18px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;z-index:5}
.mfp-close:hover{border-color:var(--accent,#2563eb);color:var(--accent,#2563eb)}
.vsl-mfp-inner{display:flex;gap:16px;flex:1;min-height:0;padding-right:18px}
.vsl-mfp-inner.vsl-media-top{flex-direction:column}
.vsl-mfp-inner.vsl-media-bottom{flex-direction:column-reverse}
.vsl-mfp-inner.vsl-media-left{flex-direction:row;align-items:flex-start}
.vsl-mfp-inner.vsl-media-right{flex-direction:row-reverse;align-items:flex-start}
.vsl-mfp-media{flex-shrink:0;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:10px}
.vsl-mfp-media img,.vsl-mfp-media video{max-width:100%;height:auto;border-radius:10px;display:block;object-fit:cover}
.vsl-mfp-media audio{width:100%;min-width:220px}
.vsl-mfp-body{flex:1;min-width:0;font-size:.94rem;line-height:1.6}
.vsl-mfp-body h1,.vsl-mfp-body h2,.vsl-mfp-body h3{margin-top:0}
.vsl-mfp-footer{margin-top:16px;padding-top:12px;border-top:1px solid rgba(15,23,42,.12);border-top-color:color-mix(in srgb,var(--ink,#0f172a) 10%,transparent);display:flex;align-items:center;justify-content:flex-end;gap:10px}
.vsl-mfp-action-btn{display:inline-flex;align-items:center;justify-content:center;padding:8px 18px;border-radius:8px;border:none;background:var(--accent,#2563eb);color:#ffffff;font:inherit;font-size:.86rem;font-weight:600;text-decoration:none;cursor:pointer;transition:opacity 160ms ease,transform 160ms ease}
.vsl-mfp-action-btn:hover{opacity:.92;transform:translateY(-1px)}
.vsl-mfp-timer-bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--accent,#2563eb);transform-origin:left center;animation:vsl-mfp-countdown var(--mfp-dur,8s) linear forwards}
@keyframes vsl-mfp-countdown{from{transform:scaleX(1)}to{transform:scaleX(0)}}
.mfp-anim-fade-in .mfp-content{opacity:0}
.mfp-anim-fade-in.mfp-ready .mfp-content{opacity:1}
.mfp-anim-fade-zoom .mfp-content{opacity:0;transform:scale(0.8)}
.mfp-anim-fade-zoom.mfp-ready .mfp-content{opacity:1;transform:scale(1)}
.mfp-anim-fade-zoom.mfp-removing .mfp-content{opacity:0;transform:scale(0.84)}
.mfp-anim-fade-slide .mfp-content{opacity:0;transform:translateY(-22px) perspective(600px) rotateX(10deg)}
.mfp-anim-fade-slide.mfp-ready .mfp-content{opacity:1;transform:translateY(0) perspective(600px) rotateX(0deg)}
.mfp-anim-fade-slide.mfp-removing .mfp-content{opacity:0;transform:translateY(-16px)}
.mfp-anim-slide-left .mfp-content{opacity:0;transform:translateX(-72px)}
.mfp-anim-slide-left.mfp-ready .mfp-content{opacity:1;transform:translateX(0)}
.mfp-anim-slide-right .mfp-content{opacity:0;transform:translateX(72px)}
.mfp-anim-slide-right.mfp-ready .mfp-content{opacity:1;transform:translateX(0)}
.mfp-anim-slide-top .mfp-content{opacity:0;transform:translateY(-72px)}
.mfp-anim-slide-top.mfp-ready .mfp-content{opacity:1;transform:translateY(0)}
.mfp-anim-slide-bottom .mfp-content{opacity:0;transform:translateY(72px)}
.mfp-anim-slide-bottom.mfp-ready .mfp-content{opacity:1;transform:translateY(0)}
.mfp-anim-flip-vertical .mfp-content{opacity:0;transform:rotateX(-75deg)}
.mfp-anim-flip-vertical.mfp-ready .mfp-content{opacity:1;transform:rotateX(0deg)}
.mfp-anim-flip-horizontal .mfp-content{opacity:0;transform:rotateY(-75deg)}
.mfp-anim-flip-horizontal.mfp-ready .mfp-content{opacity:1;transform:rotateY(0deg)}
.mfp-anim-blink .mfp-content{opacity:0}
.mfp-anim-blink.mfp-ready .mfp-content{opacity:1;animation:vsl-mfp-blink var(--mfp-blink-period,0.5s) ease-in-out var(--mfp-blink-count,8)}
@keyframes vsl-mfp-blink{0%,100%{opacity:1}50%{opacity:.22}}
@media(max-width:640px){.vsl-mfp-inner.vsl-media-left,.vsl-mfp-inner.vsl-media-right{flex-direction:column}}
@media(prefers-reduced-motion:reduce){.mfp-content,.mfp-bg{transition:none!important;animation:none!important}}`.trim());
  }

  // 2. "Top to the Page" plugin button (hidden until bottom of page is reached; click scrolls to top, nothing else)
  if (topPlg?.enabled) {
    const cfg = normalizeTopToPageConfig(topPlg.config);
    const radius = cfg.shape === 'circle' ? '999px' : cfg.shape === 'rounded' ? '12px' : '0px';
    const sideCss = cfg.position === 'bottom-left' ? 'left:24px;' : 'right:24px;';
    chunks.push(`
.vsl-top-page-btn{position:fixed;bottom:24px;${sideCss}width:${cfg.sizePx}px;height:${cfg.sizePx}px;border-radius:${radius};border:1px solid rgba(15,23,42,.22);border-color:color-mix(in srgb,var(--ink,#0f172a) 22%,transparent);background:var(--canvas,#ffffff);color:var(--ink,#0f172a);box-shadow:0 12px 30px -10px rgba(15,23,42,.38);padding:0;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;z-index:1850;opacity:0;visibility:hidden;pointer-events:none;transform:translateY(14px);transition:opacity 220ms ease,transform 220ms ease,visibility 220ms ease}
.vsl-top-page-btn.vsl-top-visible{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(0)}
.vsl-top-page-btn:hover{transform:translateY(-2px)}
.vsl-top-page-btn img{width:100%;height:100%;object-fit:cover;display:block}`.trim());
  }

  // 3. "Ticker" scrolling news banner plugin (custom font, size, speed, colors, text + links)
  if (tickerPlg?.enabled) {
    const cfg = normalizeTickerConfig(tickerPlg.config);
    const posCss =
      cfg.position === 'bottom'
        ? 'position:fixed;left:0;right:0;bottom:0;z-index:1800;'
        : 'position:relative;z-index:60;';
    chunks.push(`
.vsl-ticker-bar{${posCss}height:${cfg.bannerHeightPx}px;background:${cfg.backgroundColor};color:${cfg.textColor};font-family:${cfg.fontFamily};font-size:${cfg.fontSizePx}px;display:flex;align-items:center;overflow:hidden;border-bottom:1px solid rgba(255,255,255,.12);contain:layout style paint;transition:transform 320ms cubic-bezier(0.16,1,0.3,1),opacity 260ms ease,max-height 300ms ease}
.vsl-ticker-bar.vsl-ticker-hidden{opacity:0;pointer-events:none;transform:translateY(${cfg.position === 'bottom' ? '100%' : '-100%'});max-height:0;border-width:0}
.vsl-ticker-close{flex-shrink:0;width:30px;height:100%;border:none;background:transparent;color:inherit;opacity:.7;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:16px;transition:opacity 150ms ease}
.vsl-ticker-close:hover{opacity:1;color:${cfg.accentColor}}
.vsl-ticker-label{flex-shrink:0;height:100%;display:inline-flex;align-items:center;padding:0 14px;background:${cfg.accentColor};color:#ffffff;font-weight:700;letter-spacing:.06em;font-size:.8em;text-transform:uppercase;z-index:2}
.vsl-ticker-viewport{flex:1;overflow:hidden;position:relative;height:100%;display:flex;align-items:center}
.vsl-ticker-track{display:inline-flex;align-items:center;white-space:nowrap;animation:vsl-ticker-marquee var(--vsl-ticker-dur,24s) linear infinite}
.vsl-ticker-bar[data-pause-hover="true"]:hover .vsl-ticker-track,.vsl-ticker-bar.vsl-ticker-paused .vsl-ticker-track,html.vsl-tab-hidden .vsl-ticker-track{animation-play-state:paused}
.vsl-ticker-item{display:inline-flex;align-items:center;gap:8px;padding:0 26px}
.vsl-ticker-item a{color:${cfg.textColor};text-decoration:underline;text-underline-offset:3px;font-weight:600}
.vsl-ticker-item a:hover{color:${cfg.accentColor}}
.vsl-ticker-dot{width:6px;height:6px;border-radius:999px;background:${cfg.accentColor};display:inline-block;flex-shrink:0}
@keyframes vsl-ticker-marquee{0%{transform:translate3d(0,0,0)}100%{transform:translate3d(-50%,0,0)}}
@media(prefers-reduced-motion:reduce){.vsl-ticker-track{animation:none!important}.vsl-ticker-bar{transition:none!important}}`.trim());
  }

  return chunks.join('\n');
}
