import type {
  PostCardAnimation,
  PostCardBorderRadius,
  PostCardBorderWidth,
  PostCardDesignConfig,
  PostCardImageShape,
  PostCardPresetId,
  PostCardShadowDepth,
  PostCardShadowOrientation,
  PostCardSize,
  PostCardTitleStyle,
  PostCardVideoAlign,
  PostCardVideoBackgroundConfig,
  PostCardVideoFontFamily,
  PostCardVideoOverlayStyle,
  PostCardVideoPosition,
  PostEntry,
  ThemeConfig,
} from '../types/cms';
import { sanitizeCssColor, sanitizeMediaUrl } from './security';
import { normalizeImgAutoParallaxConfig } from './imgAutoParallax';

const MAX_VOTERS_PER_POST = 2000;

export const DEFAULT_VIDEO_BACKGROUND_CONFIG: PostCardVideoBackgroundConfig = {
  enabled: false,
  videoUrl: '',
  posterUrl: '',
  objectFit: 'cover',
  playbackRate: 1,
  minHeightPx: 360,
  overlayStyle: 'gradient-bottom',
  overlayColor: '#020617',
  overlayOpacity: 0.56,
  contentAlign: 'left',
  contentPosition: 'bottom',
  paddingX: 24,
  paddingY: 24,
  contentGapPx: 10,
  fontFamily: 'sans',
  showTitle: true,
  titleSizePx: 24,
  titleWeight: '800',
  titleColor: '#ffffff',
  titleMarginTopPx: 0,
  titleMarginBottomPx: 4,
  titleShadow: true,
  showContent: true,
  contentSizePx: 14,
  contentColor: '#e2e8f0',
  contentMarginTopPx: 0,
  contentMarginBottomPx: 6,
  contentMaxLines: 3,
  showTags: true,
  tagsSizePx: 11,
  tagsMarginTopPx: 4,
  tagsMarginBottomPx: 0,
  tagTextColor: '#f8fafc',
  tagBgColor: 'rgba(15, 23, 42, 0.58)',
  tagBorderColor: 'rgba(255, 255, 255, 0.28)',
  tagRadiusPx: 999,
  showMeta: true,
  metaColor: '#cbd5e1',
  showFooterActions: true,
};

export const DEFAULT_POST_CARD_DESIGN: PostCardDesignConfig = {
  preset: 'swiss-editorial',
  layout: 'vertical',
  size: 'standard',
  borderRadius: 'rounded',
  borderWidth: 'thin',
  surfaceStyle: 'paper',
  effect3d: 'tilt-subtle',
  specularGlare: true,
  shadowDepth: 'soft',
  shadowOrientation: 'bottom',
  shadowTint: 'neutral',
  imageAspect: '16/9',
  imageShape: 'rect',
  imageRing: false,
  imageHover: 'zoom',
  animation: 'none',
  flipTrigger: 'hover',
  useCustomColors: false,
  titleStyle: 'sans',
  titleAlign: 'left',
  paddingScale: 'normal',
  separatorStyle: 'hairline',
  accentOrnament: 'none',
  showStarVoting: true,
  showHeartLike: true,
  showCopyLink: true,
  showAuthor: true,
  showDate: true,
  showTags: true,
  showReadingTime: true,
  excerptLines: 3,
  showFullContent: false,
  enableCardLink: true,
};

export interface PostCardPresetDefinition {
  id: Exclude<PostCardPresetId, 'custom'>;
  name: string;
  summary: string;
  config: PostCardDesignConfig;
}

export const POST_CARD_PRESETS: PostCardPresetDefinition[] = [
  {
    id: 'swiss-editorial',
    name: 'Swiss Editorial',
    summary: 'Crisp hairline border, subtle bottom shadow, hairline media divider',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'swiss-editorial',
      layout: 'vertical',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      effect3d: 'none',
      specularGlare: false,
      shadowDepth: 'soft',
      shadowOrientation: 'bottom',
      separatorStyle: 'hairline',
      accentOrnament: 'none',
    },
  },
  {
    id: 'studio-3d',
    name: '3D Studio Float',
    summary: 'Interactive perspective tilt, specular sheen, deep directional shadow',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'studio-3d',
      layout: 'vertical',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      effect3d: 'tilt-deep',
      specularGlare: true,
      shadowDepth: 'deep',
      shadowOrientation: 'bottom-right',
      shadowTint: 'accent',
      separatorStyle: 'gradient-fade',
      accentOrnament: 'top-bar',
      showStarVoting: true,
      showHeartLike: true,
      showCopyLink: true,
    },
  },
  {
    id: 'parallax-depth-card',
    name: '3D Depth Parallax',
    summary: 'Multi-layer Z-axis parallax depth, floating media & title layers, heart + star votes',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'parallax-depth-card',
      layout: 'vertical',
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
      showStarVoting: true,
      showHeartLike: true,
      showCopyLink: true,
    },
  },
  {
    id: 'brutalist-offset',
    name: 'Brutalist Press',
    summary: 'Square 0px corners, thick ink frame, crisp directional hard shadow',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'brutalist-offset',
      layout: 'vertical',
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
      showStarVoting: true,
      showCopyLink: true,
    },
  },
  {
    id: 'glass-horizon',
    name: 'Glass Horizon',
    summary: 'Horizontal split card, frosted glass surface, soft rounded corners',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'glass-horizon',
      layout: 'horizontal-left',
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
      accentOrnament: 'none',
    },
  },
  {
    id: 'gallery-frame',
    name: 'Gallery Frame',
    summary: 'Inset magazine frame, dashed archival divider, color-reveal image',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'gallery-frame',
      layout: 'magazine-framed',
      borderRadius: 'pill-top',
      borderWidth: 'medium',
      surfaceStyle: 'tinted',
      effect3d: 'tilt-subtle',
      specularGlare: false,
      shadowDepth: 'soft',
      shadowOrientation: 'ambient',
      imageAspect: '3/2',
      imageHover: 'color-reveal',
      separatorStyle: 'dashed',
      accentOrnament: 'bottom-bar',
    },
  },
  {
    id: 'noir-overlay',
    name: 'Noir Overlay',
    summary: 'Full-bleed editorial image card with measured dark contrast scrim',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'noir-overlay',
      layout: 'overlay',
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
    },
  },
];

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizePostCardVideoUrl(raw: unknown): string {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return '';
  const safe = sanitizeMediaUrl(trimmed);
  return safe === '#' ? '' : safe;
}

export function normalizeVideoBackgroundConfig(
  raw?: Partial<PostCardVideoBackgroundConfig>
): PostCardVideoBackgroundConfig {
  const v = raw || {};
  const allowedAlign: PostCardVideoAlign[] = ['left', 'center', 'right'];
  const allowedPosition: PostCardVideoPosition[] = ['top', 'center', 'bottom', 'space-between'];
  const allowedOverlay: PostCardVideoOverlayStyle[] = ['solid', 'gradient-bottom', 'gradient-top', 'vignette'];
  const allowedFonts: PostCardVideoFontFamily[] = ['sans', 'serif', 'mono', 'display', 'condensed'];
  const allowedWeights: PostCardVideoBackgroundConfig['titleWeight'][] = ['500', '600', '700', '800', '900'];
  const allowedLines: PostCardVideoBackgroundConfig['contentMaxLines'][] = [2, 3, 4, 6];

  const contentAlign = allowedAlign.includes(v.contentAlign as PostCardVideoAlign)
    ? (v.contentAlign as PostCardVideoAlign)
    : DEFAULT_VIDEO_BACKGROUND_CONFIG.contentAlign;
  const contentPosition = allowedPosition.includes(v.contentPosition as PostCardVideoPosition)
    ? (v.contentPosition as PostCardVideoPosition)
    : DEFAULT_VIDEO_BACKGROUND_CONFIG.contentPosition;
  const overlayStyle = allowedOverlay.includes(v.overlayStyle as PostCardVideoOverlayStyle)
    ? (v.overlayStyle as PostCardVideoOverlayStyle)
    : DEFAULT_VIDEO_BACKGROUND_CONFIG.overlayStyle;
  const fontFamily = allowedFonts.includes(v.fontFamily as PostCardVideoFontFamily)
    ? (v.fontFamily as PostCardVideoFontFamily)
    : DEFAULT_VIDEO_BACKGROUND_CONFIG.fontFamily;
  const titleWeight = allowedWeights.includes(v.titleWeight as PostCardVideoBackgroundConfig['titleWeight'])
    ? (v.titleWeight as PostCardVideoBackgroundConfig['titleWeight'])
    : DEFAULT_VIDEO_BACKGROUND_CONFIG.titleWeight;
  const contentMaxLines = allowedLines.includes(Number(v.contentMaxLines) as 2 | 3 | 4 | 6)
    ? (Number(v.contentMaxLines) as 2 | 3 | 4 | 6)
    : DEFAULT_VIDEO_BACKGROUND_CONFIG.contentMaxLines;

  return {
    enabled: Boolean(v.enabled),
    videoUrl: sanitizePostCardVideoUrl(v.videoUrl),
    posterUrl: sanitizePostCardVideoUrl(v.posterUrl),
    objectFit: v.objectFit === 'contain' ? 'contain' : 'cover',
    playbackRate: Math.round(clampNumber(v.playbackRate, 0.4, 2.0, DEFAULT_VIDEO_BACKGROUND_CONFIG.playbackRate) * 100) / 100,
    minHeightPx: Math.round(clampNumber(v.minHeightPx, 220, 640, DEFAULT_VIDEO_BACKGROUND_CONFIG.minHeightPx)),
    overlayStyle,
    overlayColor: sanitizeCssColor(v.overlayColor, DEFAULT_VIDEO_BACKGROUND_CONFIG.overlayColor),
    overlayOpacity: Math.round(clampNumber(v.overlayOpacity, 0, 0.92, DEFAULT_VIDEO_BACKGROUND_CONFIG.overlayOpacity) * 100) / 100,
    contentAlign,
    contentPosition,
    paddingX: Math.round(clampNumber(v.paddingX, 8, 56, DEFAULT_VIDEO_BACKGROUND_CONFIG.paddingX)),
    paddingY: Math.round(clampNumber(v.paddingY, 8, 56, DEFAULT_VIDEO_BACKGROUND_CONFIG.paddingY)),
    contentGapPx: Math.round(clampNumber(v.contentGapPx, 2, 32, DEFAULT_VIDEO_BACKGROUND_CONFIG.contentGapPx)),
    fontFamily,
    showTitle: v.showTitle !== false,
    titleSizePx: Math.round(clampNumber(v.titleSizePx, 14, 44, DEFAULT_VIDEO_BACKGROUND_CONFIG.titleSizePx)),
    titleWeight,
    titleColor: sanitizeCssColor(v.titleColor, DEFAULT_VIDEO_BACKGROUND_CONFIG.titleColor),
    titleMarginTopPx: Math.round(clampNumber(v.titleMarginTopPx, 0, 48, DEFAULT_VIDEO_BACKGROUND_CONFIG.titleMarginTopPx)),
    titleMarginBottomPx: Math.round(clampNumber(v.titleMarginBottomPx, 0, 48, DEFAULT_VIDEO_BACKGROUND_CONFIG.titleMarginBottomPx)),
    titleShadow: v.titleShadow !== false,
    showContent: v.showContent !== false,
    contentSizePx: Math.round(clampNumber(v.contentSizePx, 11, 24, DEFAULT_VIDEO_BACKGROUND_CONFIG.contentSizePx)),
    contentColor: sanitizeCssColor(v.contentColor, DEFAULT_VIDEO_BACKGROUND_CONFIG.contentColor),
    contentMarginTopPx: Math.round(clampNumber(v.contentMarginTopPx, 0, 40, DEFAULT_VIDEO_BACKGROUND_CONFIG.contentMarginTopPx)),
    contentMarginBottomPx: Math.round(clampNumber(v.contentMarginBottomPx, 0, 40, DEFAULT_VIDEO_BACKGROUND_CONFIG.contentMarginBottomPx)),
    contentMaxLines,
    showTags: v.showTags !== false,
    tagsSizePx: Math.round(clampNumber(v.tagsSizePx, 9, 18, DEFAULT_VIDEO_BACKGROUND_CONFIG.tagsSizePx)),
    tagsMarginTopPx: Math.round(clampNumber(v.tagsMarginTopPx, 0, 40, DEFAULT_VIDEO_BACKGROUND_CONFIG.tagsMarginTopPx)),
    tagsMarginBottomPx: Math.round(clampNumber(v.tagsMarginBottomPx, 0, 40, DEFAULT_VIDEO_BACKGROUND_CONFIG.tagsMarginBottomPx)),
    tagTextColor: sanitizeCssColor(v.tagTextColor, DEFAULT_VIDEO_BACKGROUND_CONFIG.tagTextColor),
    tagBgColor: sanitizeCssColor(v.tagBgColor, DEFAULT_VIDEO_BACKGROUND_CONFIG.tagBgColor),
    tagBorderColor: sanitizeCssColor(v.tagBorderColor, DEFAULT_VIDEO_BACKGROUND_CONFIG.tagBorderColor),
    tagRadiusPx: Math.round(clampNumber(v.tagRadiusPx, 0, 999, DEFAULT_VIDEO_BACKGROUND_CONFIG.tagRadiusPx)),
    showMeta: v.showMeta !== false,
    metaColor: sanitizeCssColor(v.metaColor, DEFAULT_VIDEO_BACKGROUND_CONFIG.metaColor),
    showFooterActions: v.showFooterActions !== false,
  };
}

export function getVideoCardFontStack(fontFamily: PostCardVideoFontFamily): string {
  switch (fontFamily) {
    case 'serif':
      return 'Georgia, "Times New Roman", serif';
    case 'mono':
      return 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    case 'display':
      return '"Plus Jakarta Sans", "Inter", system-ui, -apple-system, sans-serif';
    case 'condensed':
      return '"Arial Narrow", "Impact", "Oswald", system-ui, sans-serif';
    case 'sans':
    default:
      return 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  }
}

export function buildVideoOverlayBackgroundCss(
  overlayColor: string,
  overlayOpacity: number,
  overlayStyle: PostCardVideoOverlayStyle
): string {
  const safeColor = sanitizeCssColor(overlayColor, '#020617');
  const op = Math.max(0, Math.min(0.95, overlayOpacity));
  const softOp = Math.round(op * 0.28 * 100) / 100;
  const midOp = Math.round(op * 0.65 * 100) / 100;
  const strongOp = Math.min(0.96, Math.round(op * 1.15 * 100) / 100);

  const solidRgba = safeColor.startsWith('#') ? hexToRgba(safeColor, op) : safeColor;
  const softRgba = safeColor.startsWith('#') ? hexToRgba(safeColor, softOp) : safeColor;
  const midRgba = safeColor.startsWith('#') ? hexToRgba(safeColor, midOp) : safeColor;
  const strongRgba = safeColor.startsWith('#') ? hexToRgba(safeColor, strongOp) : safeColor;

  switch (overlayStyle) {
    case 'solid':
      return solidRgba;
    case 'gradient-top':
      return `linear-gradient(180deg, ${strongRgba} 0%, ${midRgba} 46%, ${softRgba} 100%)`;
    case 'vignette':
      return `radial-gradient(circle at 50% 45%, ${softRgba} 0%, ${midRgba} 58%, ${strongRgba} 100%)`;
    case 'gradient-bottom':
    default:
      return `linear-gradient(180deg, ${softRgba} 0%, ${midRgba} 52%, ${strongRgba} 100%)`;
  }
}

export function normalizePostCardDesign(cfg?: Partial<PostCardDesignConfig>): PostCardDesignConfig {
  return {
    ...DEFAULT_POST_CARD_DESIGN,
    ...(cfg || {}),
    enableCardLink: cfg?.enableCardLink !== false,
    videoBackground: cfg?.videoBackground
      ? normalizeVideoBackgroundConfig(cfg.videoBackground)
      : undefined,
    autoParallax: cfg?.autoParallax
      ? normalizeImgAutoParallaxConfig(cfg.autoParallax)
      : undefined,
  };
}

export function isFlipFlopAnimation(animation?: PostCardAnimation): boolean {
  return animation === 'flip-flop-x' || animation === 'flip-flop-y';
}

export function getImageShapeStyle(shape?: PostCardImageShape): {
  borderRadius?: string;
  clipPath?: string;
  isShapedInset?: boolean;
  isSquareFrame?: boolean;
} {
  switch (shape) {
    case 'rounded':
      return { borderRadius: '14px' };
    case 'circle':
      return { borderRadius: '9999px', isShapedInset: true, isSquareFrame: true };
    case 'arch':
      return { borderRadius: '9999px 9999px 10px 10px', isShapedInset: true };
    case 'squircle':
      return { borderRadius: '28% 28% 28% 28% / 28% 28% 28% 28%', isShapedInset: true, isSquareFrame: true };
    case 'hexagon':
      return {
        clipPath: 'polygon(25% 4%, 75% 4%, 98% 50%, 75% 96%, 25% 96%, 2% 50%)',
        isShapedInset: true,
        isSquareFrame: true,
      };
    case 'diamond':
      return {
        clipPath: 'polygon(50% 2%, 98% 50%, 50% 98%, 2% 50%)',
        isShapedInset: true,
        isSquareFrame: true,
      };
    case 'diagonal-left':
      return { clipPath: 'polygon(0 0, 100% 0, 86% 100%, 0% 100%)' };
    case 'diagonal-right':
      return { clipPath: 'polygon(14% 0, 100% 0, 100% 100%, 0% 100%)' };
    case 'blob':
      return {
        borderRadius: '60% 40% 58% 42% / 44% 58% 42% 56%',
        isShapedInset: true,
        isSquareFrame: true,
      };
    case 'pill':
      return { borderRadius: '9999px', isShapedInset: true };
    case 'rect':
    default:
      return {};
  }
}

export function getTitleFontStyle(titleStyle?: PostCardTitleStyle): {
  fontFamily: string;
  textTransform?: 'uppercase';
  letterSpacing?: string;
  fontWeight?: number;
} {
  switch (titleStyle) {
    case 'serif':
      return {
        fontFamily: 'Georgia, "Times New Roman", serif',
        letterSpacing: '-0.01em',
        fontWeight: 700,
      };
    case 'condensed':
      return {
        fontFamily: '"Arial Narrow", "Impact", "Oswald", system-ui, sans-serif',
        textTransform: 'uppercase',
        letterSpacing: '0.03em',
        fontWeight: 800,
      };
    case 'mono':
      return {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        letterSpacing: '-0.02em',
        fontWeight: 700,
      };
    case 'knockout':
      return {
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        textTransform: 'uppercase',
        letterSpacing: '0.1em',
        fontWeight: 900,
      };
    case 'sans':
    default:
      return {
        fontFamily: 'inherit',
        letterSpacing: '-0.02em',
        fontWeight: 700,
      };
  }
}

export function getCardSizeConfig(size?: PostCardSize, layout?: PostCardDesignConfig['layout']): {
  gridMinWidth: string;
  minHeight?: string;
} {
  if (
    layout === 'horizontal-left' ||
    layout === 'horizontal-right' ||
    layout === 'diagonal-split' ||
    layout === 'diagonal-dark' ||
    layout === 'inset-knockout'
  ) {
    return {
      gridMinWidth: size === 'wide-banner' ? '520px' : '460px',
      minHeight: layout === 'inset-knockout' ? '300px' : '240px',
    };
  }
  switch (size) {
    case 'compact':
      return { gridMinWidth: '250px' };
    case 'mini-square':
      return { gridMinWidth: '235px' };
    case 'featured':
      return { gridMinWidth: '350px', minHeight: '360px' };
    case 'tall-portrait':
      return { gridMinWidth: '275px', minHeight: '420px' };
    case 'wide-banner':
      return { gridMinWidth: '460px' };
    case 'standard':
    default:
      return { gridMinWidth: '300px' };
  }
}

export function getCardPaddingPx(paddingScale?: PostCardDesignConfig['paddingScale']): number {
  switch (paddingScale) {
    case 'tight':
      return 14;
    case 'generous':
      return 26;
    case 'normal':
    default:
      return 20;
  }
}

export function resolveCardColors(
  cfg: PostCardDesignConfig,
  theme?: ThemeConfig
): {
  bg: string;
  bgCss: string;
  fg: string;
  accent: string;
  border: string;
  isDarkSurface: boolean;
} {
  const themeAccent = sanitizeCssColor(theme?.accentColor, '#2563eb');
  const themeInk = sanitizeCssColor(theme?.inkColor, '#0f172a');
  const themeCanvas = sanitizeCssColor(theme?.canvasColor, '#ffffff');
  const themeSurface = sanitizeCssColor(theme?.surfaceColor, '#f8fafc');

  const isOverlayLike =
    cfg.layout === 'overlay' ||
    cfg.layout === 'numbered-cover' ||
    cfg.layout === 'mirror-reflect' ||
    cfg.layout === 'diagonal-dark';

  const accent = cfg.useCustomColors && cfg.accentColor
    ? sanitizeCssColor(cfg.accentColor, themeAccent)
    : themeAccent;

  const baseBg = cfg.useCustomColors && cfg.bgColor
    ? sanitizeCssColor(cfg.bgColor, themeCanvas)
    : cfg.surfaceStyle === 'dark-contrast' || isOverlayLike
      ? '#0f172a'
      : cfg.surfaceStyle === 'tinted'
        ? themeSurface
        : cfg.surfaceStyle === 'glass'
          ? 'rgba(255, 255, 255, 0.78)'
          : themeCanvas;

  const gradTo = cfg.useCustomColors && cfg.bgGradientTo
    ? sanitizeCssColor(cfg.bgGradientTo, '')
    : '';

  const bgCss = gradTo ? `linear-gradient(135deg, ${baseBg}, ${gradTo})` : baseBg;

  const isDarkSurface = Boolean(
    cfg.surfaceStyle === 'dark-contrast' ||
      isOverlayLike ||
      cfg.layout === 'color-panel' ||
      (cfg.useCustomColors && isHexDark(baseBg))
  );

  const fg = cfg.useCustomColors && cfg.textColor
    ? sanitizeCssColor(cfg.textColor, isDarkSurface ? '#f8fafc' : themeInk)
    : isDarkSurface
      ? '#f8fafc'
      : themeInk;

  const border = cfg.useCustomColors && cfg.borderColor
    ? sanitizeCssColor(cfg.borderColor, isDarkSurface ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.14)')
    : cfg.surfaceStyle === 'outlined' || cfg.borderWidth === 'thick'
      ? themeInk
      : isDarkSurface
        ? 'rgba(255,255,255,0.16)'
        : 'rgba(15,23,42,0.14)';

  return { bg: baseBg, bgCss, fg, accent, border, isDarkSurface };
}

function isHexDark(color: string): boolean {
  const clean = color.replace('#', '').trim();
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
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.48;
}

export function sortPostsByOrder(posts: PostEntry[]): PostEntry[] {
  return [...posts]
    .map((p, idx) => ({ p, idx }))
    .sort((a, b) => {
      const oa = typeof a.p.order === 'number' ? a.p.order : a.idx;
      const ob = typeof b.p.order === 'number' ? b.p.order : b.idx;
      if (oa !== ob) return oa - ob;
      return a.idx - b.idx;
    })
    .map((x) => x.p);
}

export function estimateReadingMinutes(post: PostEntry): number {
  const custom = Number(post.customFields?.reading_time_min);
  if (Number.isFinite(custom) && custom > 0) return Math.round(custom);
  const text = [
    post.excerpt,
    post.contentMarkdown,
    ...post.blocks.map((b) => b.data.text || ''),
  ].join(' ');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}

export function getCardRadiusCss(radius: PostCardBorderRadius): string {
  switch (radius) {
    case 'square':
      return '0px';
    case 'subtle':
      return '6px';
    case 'rounded':
      return '14px';
    case 'soft':
      return '22px';
    case 'pill-top':
      return '24px 24px 6px 6px';
    default:
      return '14px';
  }
}

export function getCardBorderWidthPx(width: PostCardBorderWidth): number {
  switch (width) {
    case 'none':
      return 0;
    case 'thin':
      return 1;
    case 'medium':
      return 2;
    case 'thick':
      return 3;
    default:
      return 1;
  }
}

export function getShadowOffsetVector(
  orientation: PostCardShadowOrientation,
  distance: number
): { x: number; y: number } {
  switch (orientation) {
    case 'bottom':
      return { x: 0, y: distance };
    case 'bottom-right':
      return { x: Math.round(distance * 0.75), y: distance };
    case 'bottom-left':
      return { x: -Math.round(distance * 0.75), y: distance };
    case 'top-right':
      return { x: Math.round(distance * 0.75), y: -distance };
    case 'top-left':
      return { x: -Math.round(distance * 0.75), y: -distance };
    case 'ambient':
    default:
      return { x: 0, y: 0 };
  }
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(15, 23, 42, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getCardShadowCss(
  depth: PostCardShadowDepth,
  orientation: PostCardShadowOrientation,
  tint: 'neutral' | 'accent',
  accentColor = '#2563eb',
  inkColor = '#0f172a'
): string {
  if (depth === 'none') return 'none';

  const safeAccent = sanitizeCssColor(accentColor, '#2563eb');
  const safeInk = sanitizeCssColor(inkColor, '#0f172a');
  const colorBase = tint === 'accent' ? safeAccent : safeInk;

  if (depth === 'hard-offset') {
    const vec = getShadowOffsetVector(orientation === 'ambient' ? 'bottom-right' : orientation, 8);
    const ox = vec.x === 0 ? 0 : vec.x;
    const oy = vec.y === 0 ? 8 : vec.y;
    return `${ox}px ${oy}px 0 0 ${colorBase}`;
  }

  const preset =
    depth === 'soft'
      ? { dist: 8, blur: 20, spread: -6, alpha: tint === 'accent' ? 0.22 : 0.12 }
      : depth === 'medium'
        ? { dist: 14, blur: 30, spread: -8, alpha: tint === 'accent' ? 0.28 : 0.18 }
        : { dist: 22, blur: 48, spread: -10, alpha: tint === 'accent' ? 0.34 : 0.26 };

  const vec = getShadowOffsetVector(orientation, preset.dist);
  return `${vec.x}px ${vec.y}px ${preset.blur}px ${preset.spread}px ${hexToRgba(colorBase, preset.alpha)}`;
}

export function getImageAspectCss(aspect: PostCardDesignConfig['imageAspect']): string {
  switch (aspect) {
    case '16/9':
      return '16 / 9';
    case '4/3':
      return '4 / 3';
    case '3/2':
      return '3 / 2';
    case '1/1':
      return '1 / 1';
    default:
      return '16 / 9';
  }
}

export function buildPostCardCss(theme?: ThemeConfig): string {
  const cfg = normalizePostCardDesign(theme?.postCardDesign);
  const resolved = resolveCardColors(cfg, theme);
  const accent = resolved.accent;
  const ink = sanitizeCssColor(theme?.inkColor, '#0f172a');
  const radius = getCardRadiusCss(cfg.borderRadius);
  const bw = getCardBorderWidthPx(cfg.borderWidth);
  const shadow = getCardShadowCss(cfg.shadowDepth, cfg.shadowOrientation, cfg.shadowTint, accent, ink);
  const aspect = getImageAspectCss(cfg.imageAspect);
  const padPx = getCardPaddingPx(cfg.paddingScale);
  const sizeCfg = getCardSizeConfig(cfg.size, cfg.layout);
  const shapeInfo = getImageShapeStyle(cfg.imageShape);
  const titleFont = getTitleFontStyle(cfg.titleStyle);

  const bgValue = cfg.useCustomColors
    ? resolved.bgCss
    : cfg.surfaceStyle === 'dark-contrast' || cfg.layout === 'diagonal-dark' || cfg.layout === 'mirror-reflect'
      ? '#0f172a'
      : cfg.surfaceStyle === 'tinted'
        ? 'var(--surface)'
        : cfg.surfaceStyle === 'glass'
          ? 'rgba(255,255,255,0.74)'
          : 'var(--canvas)';

  const fgValue = cfg.useCustomColors
    ? resolved.fg
    : resolved.isDarkSurface
      ? '#f8fafc'
      : 'var(--ink)';

  const borderColorValue = cfg.useCustomColors
    ? resolved.border
    : cfg.surfaceStyle === 'outlined' || cfg.borderWidth === 'thick'
      ? 'var(--ink)'
      : resolved.isDarkSurface
        ? 'rgba(255,255,255,0.14)'
        : 'color-mix(in srgb,var(--ink) 14%,transparent)';

  const tiltHover =
    cfg.effect3d === 'isometric-lift'
      ? '.vsl-post-card:hover{transform:translate3d(-3px,-6px,0) scale(1.01)}'
      : cfg.effect3d === 'parallax-float'
        ? '.vsl-post-card:hover{transform:translate3d(0,-10px,0)}'
        : cfg.effect3d === 'parallax-depth'
          ? '.vsl-post-card.vsl-3d-parallax-depth{transform-style:preserve-3d;overflow:visible}.vsl-post-card.vsl-3d-parallax-depth .vsl-card-media{transform:translateZ(26px);border-radius:calc(' +
            (radius === '0px' ? '0px' : '12px') +
            ');overflow:hidden;box-shadow:0 18px 34px -18px rgba(15,23,42,.38);transition:transform 320ms cubic-bezier(0.16,1,0.3,1)}.vsl-post-card.vsl-3d-parallax-depth .vsl-card-title{transform:translateZ(34px);transition:transform 320ms cubic-bezier(0.16,1,0.3,1)}.vsl-post-card.vsl-3d-parallax-depth .vsl-card-excerpt{transform:translateZ(18px)}.vsl-post-card.vsl-3d-parallax-depth .vsl-card-footer{transform:translateZ(28px)}.vsl-post-card.vsl-3d-parallax-depth .vsl-card-index{transform:translateZ(48px)}'
          : '';

  const hasAutoParallax = Boolean(cfg.autoParallax?.enabled);
  const imgHover = hasAutoParallax
    ? cfg.imageHover === 'color-reveal'
      ? '.vsl-post-card .vsl-card-media img{filter:grayscale(95%)}.vsl-post-card:hover .vsl-card-media img{filter:none}'
      : ''
    : cfg.imageHover === 'zoom'
      ? '.vsl-post-card:hover .vsl-card-media img{transform:scale(1.07)}'
      : cfg.imageHover === 'color-reveal'
        ? '.vsl-post-card .vsl-card-media img{filter:grayscale(95%)}.vsl-post-card:hover .vsl-card-media img{filter:none}'
        : cfg.imageHover === 'pan'
          ? '.vsl-post-card .vsl-card-media img{transform:scale(1.08) translateX(-2%)}.vsl-post-card:hover .vsl-card-media img{transform:scale(1.08) translateX(2%)}'
          : '';

  const animCss = (() => {
    switch (cfg.animation) {
      case 'lift-hover':
        return '.vsl-post-card:hover{transform:translateY(-8px);box-shadow:0 24px 44px -14px rgba(15,23,42,.32)}';
      case 'float-bob':
        return '@keyframes vsl-card-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}.vsl-post-card{animation:vsl-card-bob 4.2s ease-in-out infinite}.vsl-post-card:hover{animation-play-state:paused;transform:translateY(-9px)}';
      case 'bounce-pop':
        return '.vsl-post-card:hover{transform:translateY(-6px) scale(1.028);transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)}';
      case 'slide-reveal':
        return '.vsl-post-card .vsl-card-body{transition:transform 300ms ease}.vsl-post-card:hover .vsl-card-body{transform:translateY(-4px)}';
      case 'glow-pulse':
        return `@keyframes vsl-card-glow{0%,100%{box-shadow:${shadow}}50%{box-shadow:0 0 0 3px ${hexToRgba(accent, 0.35)},0 18px 36px -10px ${hexToRgba(accent, 0.45)}}}.vsl-post-card:hover{animation:vsl-card-glow 1.8s ease-in-out infinite}`;
      case 'swing-tilt':
        return '.vsl-post-card:hover{transform:rotate(-1.6deg) translateY(-5px)}';
      case 'zoom-card':
        return '.vsl-post-card:hover{transform:scale(1.03)}';
      case 'curtain-wipe':
        return '.vsl-post-card::after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,transparent 30%,rgba(255,255,255,.16) 50%,transparent 70%);transform:translateX(-110%);transition:transform 620ms ease;pointer-events:none;z-index:6}.vsl-post-card:hover::after{transform:translateX(110%)}';
      case 'mirror-rise':
        return '.vsl-post-card:hover{transform:translateY(-12px) scale(1.015)}';
      default:
        return '';
    }
  })();

  const shapeMediaCss = [
    shapeInfo.borderRadius ? `border-radius:${shapeInfo.borderRadius}` : '',
    shapeInfo.clipPath ? `clip-path:${shapeInfo.clipPath}` : '',
  ]
    .filter(Boolean)
    .join(';');

  const flipRotateAxis = cfg.animation === 'flip-flop-x' ? 'rotateX(180deg)' : 'rotateY(180deg)';
  const flipHoverRule =
    cfg.flipTrigger === 'click'
      ? `.vsl-flip-card.vsl-flipped .vsl-flip-inner{transform:${flipRotateAxis}}`
      : `.vsl-flip-card:hover .vsl-flip-inner,.vsl-flip-card:focus-within .vsl-flip-inner,.vsl-flip-card.vsl-flipped .vsl-flip-inner{transform:${flipRotateAxis}}`;

  const gridCols = `grid-template-columns:repeat(auto-fill,minmax(min(${sizeCfg.gridMinWidth},100%),1fr))`;

  return `
.vsl-posts-grid{display:grid;${gridCols};gap:28px;perspective:1200px}
.vsl-post-card{position:relative;display:flex;flex-direction:column;border-radius:${radius};border:${bw}px solid ${borderColorValue};background:${bgValue};color:${fgValue};box-shadow:${shadow};overflow:hidden;transform-style:preserve-3d;transition:transform 320ms cubic-bezier(0.16,1,0.3,1),box-shadow 280ms ease;${cfg.surfaceStyle === 'glass' ? 'backdrop-filter:blur(14px);' : ''}${sizeCfg.minHeight ? `min-height:${sizeCfg.minHeight};` : ''}--vsl-card-accent:${accent}}
${tiltHover}
${animCss}
/* 3D Flip-Flop Cards */
.vsl-flip-card{perspective:1200px;min-height:${sizeCfg.minHeight || '420px'};background:transparent;border:none;box-shadow:none;overflow:visible}
.vsl-flip-inner{position:relative;width:100%;height:100%;min-height:${sizeCfg.minHeight || '420px'};transform-style:preserve-3d;transition:transform 680ms cubic-bezier(0.22,1,0.36,1)}
${flipHoverRule}
.vsl-flip-front,.vsl-flip-back{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:${radius};border:${bw}px solid ${borderColorValue};background:${bgValue};color:${fgValue};box-shadow:${shadow};overflow:hidden;display:flex;flex-direction:column}
.vsl-flip-back{transform:${flipRotateAxis};justify-content:space-between;padding:${padPx}px}
.vsl-flip-toggle-btn{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:6px;border:1px solid color-mix(in srgb,currentColor 24%,transparent);background:transparent;color:inherit;font:inherit;font-size:.74rem;font-weight:600;cursor:pointer}
.vsl-flip-toggle-btn:hover{border-color:var(--vsl-card-accent);color:var(--vsl-card-accent)}
/* Horizontal & Diagonal Splits */
.vsl-post-card.vsl-layout-horizontal-left,.vsl-post-card.vsl-layout-diagonal-split,.vsl-post-card.vsl-layout-diagonal-dark{flex-direction:row}
.vsl-post-card.vsl-layout-horizontal-right,.vsl-post-card.vsl-alt-reverse{flex-direction:row-reverse}
.vsl-post-card.vsl-layout-horizontal-left .vsl-card-media,.vsl-post-card.vsl-layout-horizontal-right .vsl-card-media,.vsl-post-card.vsl-layout-diagonal-split .vsl-card-media,.vsl-post-card.vsl-layout-diagonal-dark .vsl-card-media{width:44%;min-width:190px;flex-shrink:0}
.vsl-post-card.vsl-layout-diagonal-split .vsl-card-media,.vsl-post-card.vsl-layout-diagonal-dark .vsl-card-media{clip-path:polygon(0 0,100% 0,86% 100%,0 100%)}
.vsl-post-card.vsl-layout-diagonal-split.vsl-alt-reverse .vsl-card-media,.vsl-post-card.vsl-layout-diagonal-dark.vsl-alt-reverse .vsl-card-media{clip-path:polygon(14% 0,100% 0,100% 100%,0 100%)}
.vsl-post-card.vsl-layout-diagonal-split .vsl-card-media img,.vsl-post-card.vsl-layout-diagonal-dark .vsl-card-media img{height:100%;aspect-ratio:auto}
.vsl-card-accent-bar-inline{width:40px;height:4px;border-radius:2px;background:var(--vsl-card-accent);margin:2px 0 4px}
/* Numbered Editorial Cover */
.vsl-numbered-wrap{display:flex;flex-direction:column;gap:8px}
.vsl-numbered-index{font-size:2.1rem;font-weight:700;line-height:1;letter-spacing:-0.04em;opacity:.88;font-variant-numeric:tabular-nums;padding-left:4px}
.vsl-post-card.vsl-layout-numbered-cover,.vsl-post-card.vsl-layout-overlay{min-height:340px;justify-content:flex-end}
.vsl-post-card.vsl-layout-numbered-cover .vsl-card-media,.vsl-post-card.vsl-layout-overlay .vsl-card-media{position:absolute;inset:0;z-index:0}
.vsl-post-card.vsl-layout-numbered-cover .vsl-card-media img,.vsl-post-card.vsl-layout-overlay .vsl-card-media img{height:100%;aspect-ratio:auto}
.vsl-post-card.vsl-layout-numbered-cover .vsl-card-media::after,.vsl-post-card.vsl-layout-overlay .vsl-card-media::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(9,13,20,.92) 0%,rgba(9,13,20,.5) 55%,rgba(9,13,20,.14) 100%)}
.vsl-post-card.vsl-layout-numbered-cover .vsl-card-body,.vsl-post-card.vsl-layout-overlay .vsl-card-body{position:relative;z-index:2;color:#f8fafc}
/* Inset Knockout Panel */
.vsl-post-card.vsl-layout-inset-knockout{min-height:310px;padding:18px;justify-content:flex-start;align-items:stretch}
.vsl-post-card.vsl-layout-inset-knockout .vsl-card-media{position:absolute;inset:0;z-index:0}
.vsl-post-card.vsl-layout-inset-knockout .vsl-card-media img{height:100%;aspect-ratio:auto}
.vsl-post-card.vsl-layout-inset-knockout .vsl-knockout-panel{position:relative;z-index:2;width:54%;min-width:210px;background:#ffffff;color:#0f172a;padding:22px 20px;display:flex;flex-direction:column;gap:12px;border-radius:4px;box-shadow:0 16px 32px -12px rgba(15,23,42,.35)}
.vsl-knockout-title{margin:0;font-size:1.55rem;line-height:1.12;font-weight:900;text-transform:uppercase;letter-spacing:.09em;background-size:cover;background-position:center;-webkit-background-clip:text;background-clip:text;color:transparent}
/* Material Avatar & Teaser Thumb & Color Panel */
.vsl-material-head{display:flex;align-items:center;gap:10px;padding:14px ${padPx}px 10px}
.vsl-material-avatar{width:36px;height:36px;border-radius:9999px;background:var(--vsl-card-accent);color:#fff;font-weight:700;font-size:.82rem;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.vsl-teaser-top{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:${padPx}px ${padPx}px 8px}
.vsl-teaser-thumb{width:88px;height:88px;flex-shrink:0;border-radius:8px;overflow:hidden}
.vsl-teaser-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.vsl-post-card.vsl-layout-color-panel .vsl-card-body{background:var(--vsl-card-accent);color:#ffffff}
/* Mirror Reflect */
.vsl-mirror-wrap{display:flex;flex-direction:column;padding-bottom:36px}
.vsl-post-card.vsl-layout-mirror-reflect{min-height:360px;justify-content:flex-end;overflow:hidden}
.vsl-post-card.vsl-layout-mirror-reflect .vsl-card-media{position:absolute;inset:0;z-index:0}
.vsl-post-card.vsl-layout-mirror-reflect .vsl-card-media img{height:100%;aspect-ratio:auto}
.vsl-post-card.vsl-layout-mirror-reflect .vsl-card-media::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(2,6,23,.88) 0%,rgba(2,6,23,.18) 52%,transparent 100%)}
.vsl-post-card.vsl-layout-mirror-reflect .vsl-card-body{position:relative;z-index:2;color:#f8fafc}
.vsl-mirror-reflection{height:58px;margin-top:4px;border-radius:${radius};background-size:cover;background-position:bottom center;transform:scaleY(-1);opacity:.38;filter:blur(1px);mask-image:linear-gradient(to bottom,rgba(0,0,0,.75),transparent);-webkit-mask-image:linear-gradient(to bottom,rgba(0,0,0,.75),transparent);pointer-events:none}
/* Circular Showcase & Polaroid & Magazine Framed */
.vsl-post-card.vsl-layout-circular-showcase{align-items:center;text-align:center;padding-top:24px}
.vsl-post-card.vsl-layout-circular-showcase .vsl-card-media{width:148px;height:148px;flex-shrink:0;margin:0 auto;border-radius:9999px;${cfg.imageRing ? `box-shadow:0 0 0 4px ${accent},0 0 0 7px ${hexToRgba(accent, 0.22)};` : ''}}
.vsl-post-card.vsl-layout-circular-showcase .vsl-card-media img{width:100%;height:100%;aspect-ratio:1/1}
.vsl-post-card.vsl-layout-polaroid-print{padding:14px 14px 20px;background:#ffffff;color:#0f172a}
.vsl-post-card.vsl-layout-polaroid-print .vsl-card-body{padding:14px 6px 4px}
.vsl-post-card.vsl-layout-magazine-framed .vsl-card-media{padding:14px 14px 0}
.vsl-post-card.vsl-layout-magazine-framed .vsl-card-media img{border-radius:calc(${radius === '0px' ? '0px' : '10px'})}
/* Shaped Image Frame (Circle, Arch, Hexagon, Diamond, Blob, Squircle, Pill) */
${shapeInfo.isShapedInset ? `.vsl-post-card:not(.vsl-layout-overlay):not(.vsl-layout-numbered-cover):not(.vsl-layout-inset-knockout):not(.vsl-layout-mirror-reflect) .vsl-card-media{margin:18px auto 4px;flex-shrink:0;${shapeInfo.isSquareFrame ? 'width:148px;height:148px;' : 'width:86%;'}${shapeMediaCss};${cfg.imageRing ? `box-shadow:0 0 0 3px ${accent};` : ''}}` : shapeMediaCss ? `.vsl-post-card:not(.vsl-layout-overlay):not(.vsl-layout-numbered-cover):not(.vsl-layout-inset-knockout):not(.vsl-layout-mirror-reflect):not(.vsl-layout-diagonal-split):not(.vsl-layout-diagonal-dark) .vsl-card-media{${shapeMediaCss}}` : ''}
.vsl-card-media{position:relative;overflow:hidden;display:block;flex-shrink:0}
.vsl-card-media img-auto-parallax{display:block;width:100%;height:100%;overflow:hidden;position:relative}
.vsl-card-media img{width:100%;aspect-ratio:${shapeInfo.isSquareFrame ? '1 / 1' : aspect};object-fit:cover;display:block;transition:transform 420ms cubic-bezier(0.16,1,0.3,1),filter 420ms ease}
${imgHover}
.vsl-card-glare{position:absolute;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity 240ms ease;border-radius:inherit;background:radial-gradient(circle at var(--mx,50%) var(--my,50%),rgba(255,255,255,.26),transparent 62%)}
.vsl-post-card:hover .vsl-card-glare{opacity:1}
.vsl-card-ornament-top{height:4px;width:100%;background:var(--vsl-card-accent)}
.vsl-card-ornament-bottom{height:4px;width:100%;background:var(--vsl-card-accent);margin-top:auto}
.vsl-card-index{position:absolute;top:12px;left:12px;z-index:5;background:rgba(15,23,42,.82);color:#fff;font-family:monospace;font-size:.72rem;font-weight:700;padding:3px 8px;border-radius:4px}
.vsl-card-sep{width:100%;display:block;flex-shrink:0}
.vsl-card-sep-hairline{height:1px;background:rgba(15,23,42,.12)}
.vsl-card-sep-accent-bar{height:3px;background:var(--vsl-card-accent)}
.vsl-card-sep-dashed{height:0;border-top:2px dashed rgba(15,23,42,.2)}
.vsl-card-sep-double-rule{height:6px;border-top:1px solid currentColor;border-bottom:2px solid currentColor;opacity:.22}
.vsl-card-sep-gradient-fade{height:3px;background:linear-gradient(90deg,var(--vsl-card-accent),transparent)}
.vsl-card-sep-notched-wave{height:10px;background:radial-gradient(circle at 8px 0,transparent 5px,var(--vsl-card-accent) 5.5px,transparent 6.5px) repeat-x;background-size:16px 10px;opacity:.65}
.vsl-card-body{padding:${padPx}px;display:flex;flex-direction:column;gap:10px;flex:1;transform-style:preserve-3d;text-align:${cfg.titleAlign === 'center' ? 'center' : 'left'}}
.vsl-card-title{margin:0;font-size:${cfg.size === 'compact' || cfg.size === 'mini-square' ? '1.02rem' : cfg.size === 'featured' ? '1.32rem' : '1.15rem'};line-height:1.28;font-family:${titleFont.fontFamily};font-weight:${titleFont.fontWeight || 700};${titleFont.textTransform ? `text-transform:${titleFont.textTransform};` : ''}${titleFont.letterSpacing ? `letter-spacing:${titleFont.letterSpacing};` : ''}}
.vsl-card-title a{color:inherit;text-decoration:none}
.vsl-card-title a:hover{color:var(--vsl-card-accent)}
.vsl-card-excerpt{margin:0;font-size:.9rem;opacity:.82;display:-webkit-box;-webkit-line-clamp:${cfg.excerptLines};-webkit-box-orient:vertical;overflow:hidden}
.vsl-card-full-content{margin:4px 0 0;font-size:.9rem;line-height:1.68;opacity:.92}
.vsl-card-full-content>*:first-child{margin-top:0}
.vsl-card-full-content>*:last-child{margin-bottom:0}
.vsl-card-full-content img,.vsl-card-full-content video{max-width:100%;height:auto;border-radius:8px}
.vsl-card-full-content h1,.vsl-card-full-content h2,.vsl-card-full-content h3,.vsl-card-full-content h4{font-size:1rem;margin:.85em 0 .35em}
.vsl-card-full-content blockquote{margin:.75em 0;padding-left:12px;border-left:3px solid var(--vsl-card-accent);opacity:.88}
.vsl-card-full-content pre{overflow:auto;padding:10px;border-radius:6px;background:rgba(15,23,42,.08);font-size:.82rem}
.vsl-card-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;${cfg.titleAlign === 'center' ? 'justify-content:center;' : ''}}
.vsl-tag-chip{display:inline-flex;align-items:center;padding:3px 9px;border-radius:4px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:color-mix(in srgb,currentColor 6%,transparent);color:inherit;text-decoration:none;font-family:var(--font-mono,monospace);font-size:.73rem;font-weight:600;letter-spacing:.01em;transition:border-color 150ms ease,color 150ms ease,background 150ms ease}
.vsl-tag-chip:hover{border-color:var(--vsl-card-accent);color:var(--vsl-card-accent)}
.vsl-post-card.vsl-layout-overlay .vsl-tag-chip,.vsl-post-card.vsl-layout-numbered-cover .vsl-tag-chip{background:rgba(15,23,42,.62);border-color:rgba(255,255,255,.28);color:#f8fafc}
.vsl-card-footer{margin-top:auto;padding-top:10px;border-top:1px solid color-mix(in srgb,currentColor 12%,transparent);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.vsl-card-actions{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.vsl-card-stars{display:inline-flex;align-items:center;gap:2px}
.vsl-star-btn{background:none;border:none;padding:2px;cursor:pointer;color:rgba(148,163,184,.55);font-size:1rem;line-height:1;transition:transform 120ms ease,color 120ms ease}
.vsl-star-btn.active,.vsl-star-btn:hover{color:#f59e0b;transform:scale(1.12)}
.vsl-star-score{font-family:monospace;font-size:.76rem;opacity:.75;margin-left:4px}
.vsl-heart-btn{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;border:1px solid rgba(148,163,184,.35);background:transparent;color:inherit;font:inherit;font-size:.76rem;font-weight:600;cursor:pointer;transition:transform 140ms ease,border-color 150ms ease,color 150ms ease,background 150ms ease}
.vsl-heart-btn:hover{border-color:#e11d48;color:#e11d48;transform:scale(1.04)}
.vsl-heart-btn.liked{border-color:#e11d48;background:rgba(225,29,72,.12);color:#e11d48}
.vsl-heart-btn svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2}
.vsl-heart-btn.liked svg{fill:#e11d48;stroke:#e11d48}
.vsl-copy-link-btn{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:6px;border:1px solid rgba(148,163,184,.35);background:transparent;color:inherit;font:inherit;font-size:.76rem;font-weight:500;cursor:pointer;transition:background 150ms ease,border-color 150ms ease}
.vsl-copy-link-btn:hover{border-color:var(--vsl-card-accent);color:var(--vsl-card-accent)}
.vsl-copy-link-btn.copied{border-color:#16a34a;color:#16a34a}
/* Background Video Post Card (Looping muted ambient video without player controls) */
${(() => {
  const vb = normalizeVideoBackgroundConfig(cfg.videoBackground);
  if (!vb.enabled) return '';
  const overlayBg = buildVideoOverlayBackgroundCss(vb.overlayColor, vb.overlayOpacity, vb.overlayStyle);
  const vFont = getVideoCardFontStack(vb.fontFamily);
  const justify =
    vb.contentPosition === 'top'
      ? 'flex-start'
      : vb.contentPosition === 'center'
        ? 'center'
        : vb.contentPosition === 'space-between'
          ? 'space-between'
          : 'flex-end';
  const alignItems =
    vb.contentAlign === 'center' ? 'center' : vb.contentAlign === 'right' ? 'flex-end' : 'flex-start';
  const tagsJustify = alignItems;
  const titleShadowCss = vb.titleShadow ? 'text-shadow:0 2px 14px rgba(2,6,23,.55);' : '';
  return `
.vsl-post-card.vsl-video-bg-card{position:relative;min-height:${vb.minHeightPx}px;background:#020617;color:${vb.titleColor};overflow:hidden;isolation:isolate;font-family:${vFont}}
.vsl-post-card.vsl-video-bg-card .vsl-card-bg-video{position:absolute;inset:0;width:100%;height:100%;object-fit:${vb.objectFit};pointer-events:none;user-select:none;z-index:0;display:block}
.vsl-post-card.vsl-video-bg-card .vsl-card-bg-video::-webkit-media-controls,.vsl-post-card.vsl-video-bg-card .vsl-card-bg-video::-webkit-media-controls-enclosure,.vsl-post-card.vsl-video-bg-card .vsl-card-bg-video::-webkit-media-controls-panel{display:none!important;-webkit-appearance:none}
.vsl-post-card.vsl-video-bg-card .vsl-card-video-scrim{position:absolute;inset:0;background:${overlayBg};pointer-events:none;z-index:1}
.vsl-post-card.vsl-video-bg-card .vsl-card-video-overlay{position:relative;z-index:2;flex:1;min-height:${vb.minHeightPx}px;display:flex;flex-direction:column;justify-content:${justify};align-items:${alignItems};text-align:${vb.contentAlign};padding:${vb.paddingY}px ${vb.paddingX}px;gap:${vb.contentGapPx}px;width:100%;box-sizing:border-box}
.vsl-post-card.vsl-video-bg-card .vsl-card-video-content-stack{display:flex;flex-direction:column;align-items:${alignItems};gap:${vb.contentGapPx}px;width:100%}
.vsl-post-card.vsl-video-bg-card .vsl-card-video-meta{color:${vb.metaColor};font-size:.76rem;font-weight:600;letter-spacing:.02em;opacity:.92}
.vsl-post-card.vsl-video-bg-card .vsl-card-title{margin:${vb.titleMarginTopPx}px 0 ${vb.titleMarginBottomPx}px;font-family:${vFont};font-size:${vb.titleSizePx}px;font-weight:${vb.titleWeight};line-height:1.2;color:${vb.titleColor};${titleShadowCss}}
.vsl-post-card.vsl-video-bg-card .vsl-card-title a{color:inherit;text-decoration:none}
.vsl-post-card.vsl-video-bg-card .vsl-card-title a:hover{opacity:.88;color:${vb.titleColor}}
.vsl-post-card.vsl-video-bg-card .vsl-card-excerpt{margin:${vb.contentMarginTopPx}px 0 ${vb.contentMarginBottomPx}px;font-family:${vFont};font-size:${vb.contentSizePx}px;line-height:1.55;color:${vb.contentColor};opacity:.96;-webkit-line-clamp:${vb.contentMaxLines};max-width:60ch}
.vsl-post-card.vsl-video-bg-card .vsl-card-tags{display:flex;flex-wrap:wrap;gap:6px;justify-content:${tagsJustify};margin:${vb.tagsMarginTopPx}px 0 ${vb.tagsMarginBottomPx}px}
.vsl-post-card.vsl-video-bg-card .vsl-tag-chip{font-family:${vFont};font-size:${vb.tagsSizePx}px;color:${vb.tagTextColor};background:${vb.tagBgColor};border:1px solid ${vb.tagBorderColor};border-radius:${vb.tagRadiusPx}px;padding:3px 10px;backdrop-filter:blur(6px)}
.vsl-post-card.vsl-video-bg-card .vsl-card-footer{width:100%;margin-top:${vb.contentPosition === 'space-between' ? '0' : '6px'};padding-top:10px;border-top:1px solid rgba(255,255,255,.18);color:${vb.titleColor}}
.vsl-post-card.vsl-video-bg-card .vsl-heart-btn,.vsl-post-card.vsl-video-bg-card .vsl-copy-link-btn{border-color:rgba(255,255,255,.28);color:${vb.titleColor};background:rgba(15,23,42,.35)}`.trim();
})()}
@media(max-width:680px){.vsl-post-card.vsl-layout-horizontal-left,.vsl-post-card.vsl-layout-horizontal-right,.vsl-post-card.vsl-layout-diagonal-split,.vsl-post-card.vsl-layout-diagonal-dark,.vsl-post-card.vsl-alt-reverse{flex-direction:column}.vsl-post-card.vsl-layout-horizontal-left .vsl-card-media,.vsl-post-card.vsl-layout-horizontal-right .vsl-card-media,.vsl-post-card.vsl-layout-diagonal-split .vsl-card-media,.vsl-post-card.vsl-layout-diagonal-dark .vsl-card-media{width:100%;clip-path:none}.vsl-post-card.vsl-layout-inset-knockout .vsl-knockout-panel{width:100%;min-width:0}}
@media(prefers-reduced-motion:reduce){.vsl-post-card,.vsl-card-media img,.vsl-flip-inner{transition:none!important;animation:none!important;transform:none!important}}`.trim();
}

export function sanitizeVoterId(raw: string): string {
  const cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9._:-]/g, '').slice(0, 80);
  return cleaned.length >= 4 ? cleaned : '';
}

export function applyUniqueStarVote(
  post: Pick<PostEntry, 'ratingAvg' | 'ratingCount' | 'starVotes'>,
  voterId: string,
  rating: number
): {
  starVotes: Record<string, number>;
  ratingAvg: number;
  ratingCount: number;
  userVote: number;
  updatedExisting: boolean;
} {
  const cleanVoter = sanitizeVoterId(voterId);
  if (!cleanVoter) {
    throw new Error('Invalid voter identifier.');
  }
  const clamped = Math.max(1, Math.min(5, Math.round(Number(rating) || 0)));
  const existingVotes: Record<string, number> = { ...(post.starVotes || {}) };
  const updatedExisting = Object.prototype.hasOwnProperty.call(existingVotes, cleanVoter);

  // Preserve historical seed average before voter-keyed votes existed
  const recordedCount = Object.keys(existingVotes).length;
  const baseCount = Math.max(0, (post.ratingCount || 0) - recordedCount);
  const baseSum =
    baseCount > 0 && typeof post.ratingAvg === 'number'
      ? post.ratingAvg * (post.ratingCount || 0) -
        Object.values(existingVotes).reduce((sum, v) => sum + v, 0)
      : 0;

  if (!updatedExisting && Object.keys(existingVotes).length >= MAX_VOTERS_PER_POST) {
    throw new Error('Voting capacity reached for this post.');
  }

  existingVotes[cleanVoter] = clamped;

  const newRecordedSum = Object.values(existingVotes).reduce((sum, v) => sum + v, 0);
  const totalCount = baseCount + Object.keys(existingVotes).length;
  const totalSum = Math.max(0, baseSum) + newRecordedSum;
  const ratingAvg = totalCount > 0 ? Math.round((totalSum / totalCount) * 10) / 10 : clamped;

  return {
    starVotes: existingVotes,
    ratingAvg,
    ratingCount: totalCount,
    userVote: clamped,
    updatedExisting,
  };
}

export function toggleUniqueHeartLike(
  post: Pick<PostEntry, 'likesCount' | 'likeVoters'>,
  voterId: string
): {
  likeVoters: string[];
  likesCount: number;
  liked: boolean;
} {
  const cleanVoter = sanitizeVoterId(voterId);
  if (!cleanVoter) {
    throw new Error('Invalid voter identifier.');
  }
  const existingVoters = Array.isArray(post.likeVoters) ? [...new Set(post.likeVoters)] : [];
  const baseCount = Math.max(0, (post.likesCount || 0) - existingVoters.length);
  const alreadyLiked = existingVoters.includes(cleanVoter);

  if (!alreadyLiked && existingVoters.length >= MAX_VOTERS_PER_POST) {
    throw new Error('Like capacity reached for this post.');
  }

  const nextVoters = alreadyLiked
    ? existingVoters.filter((v) => v !== cleanVoter)
    : [...existingVoters, cleanVoter];

  return {
    likeVoters: nextVoters,
    likesCount: baseCount + nextVoters.length,
    liked: !alreadyLiked,
  };
}
