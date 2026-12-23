import type {
  ContentBlock,
  ContentBlockType,
  EpubExportOptions,
  EpubImageShape,
  EpubPageLayout,
  EpubPageSize,
  SiteSettings,
  ThemeConfig,
} from '../types/cms';
import { sanitizeCssColor } from './security';

export const EPUB_PAGE_SIZES: Record<
  EpubPageSize,
  { label: string; dimensions: string; widthMm: number; heightMm: number; cssPageSize: string; aspectRatio: string }
> = {
  '6x9': {
    label: 'Trade Paperback (6" × 9")',
    dimensions: '152 × 229 mm',
    widthMm: 152,
    heightMm: 229,
    cssPageSize: '6in 9in',
    aspectRatio: '6 / 9',
  },
  '5.5x8.5': {
    label: 'Digest Monograph (5.5" × 8.5")',
    dimensions: '140 × 216 mm',
    widthMm: 140,
    heightMm: 216,
    cssPageSize: '5.5in 8.5in',
    aspectRatio: '5.5 / 8.5',
  },
  a5: {
    label: 'ISO A5 Studio Book',
    dimensions: '148 × 210 mm',
    widthMm: 148,
    heightMm: 210,
    cssPageSize: 'A5',
    aspectRatio: '148 / 210',
  },
  a4: {
    label: 'ISO A4 Exhibition Folio',
    dimensions: '210 × 297 mm',
    widthMm: 210,
    heightMm: 297,
    cssPageSize: 'A4',
    aspectRatio: '210 / 297',
  },
  kindle: {
    label: 'E-Reader Compact (6")',
    dimensions: '90 × 122 mm',
    widthMm: 90,
    heightMm: 122,
    cssPageSize: '90mm 122mm',
    aspectRatio: '90 / 122',
  },
  tablet: {
    label: 'Tablet Editorial (8" × 10.5")',
    dimensions: '203 × 267 mm',
    widthMm: 203,
    heightMm: 267,
    cssPageSize: '8in 10.5in',
    aspectRatio: '8 / 10.5',
  },
};

export const EPUB_LAYOUTS: Record<
  EpubPageLayout,
  { label: string; description: string }
> = {
  'classic-book': {
    label: 'Classic Book',
    description: 'Centered chapter openers, justified serif copy, refined margins',
  },
  'modern-editorial': {
    label: 'Modern Editorial',
    description: 'Left-aligned architectural headings, accent rules, crisp spacing',
  },
  'magazine-split': {
    label: 'Magazine Folio',
    description: 'Bold deck headers, framed callouts, balanced visual rhythm',
  },
  'illustrated-folio': {
    label: 'Illustrated Monograph',
    description: 'Generous image plates with archival captions and minimal chrome',
  },
};

export const EPUB_IMAGE_SHAPES: Record<
  EpubImageShape,
  { label: string; cssRule: string; previewStyle: Record<string, string> }
> = {
  none: {
    label: 'Original Rectangle',
    cssRule: 'border-radius:0;',
    previewStyle: { borderRadius: '0px' },
  },
  rounded: {
    label: 'Soft Rounded',
    cssRule: 'border-radius:14px;',
    previewStyle: { borderRadius: '14px' },
  },
  circle: {
    label: 'Circular Medallion',
    cssRule: 'border-radius:50%;aspect-ratio:1/1;object-fit:cover;max-width:72%;margin-left:auto;margin-right:auto;',
    previewStyle: { borderRadius: '9999px', aspectRatio: '1 / 1', objectFit: 'cover' },
  },
  arch: {
    label: 'Architectural Arch',
    cssRule: 'border-radius:48% 48% 6px 6px / 34% 34% 6px 6px;object-fit:cover;',
    previewStyle: { borderRadius: '48% 48% 6px 6px / 34% 34% 6px 6px', objectFit: 'cover' },
  },
  squircle: {
    label: 'Organic Squircle',
    cssRule: 'border-radius:28% 22% 26% 24% / 24% 28% 22% 26%;object-fit:cover;',
    previewStyle: { borderRadius: '28% 22% 26% 24% / 24% 28% 22% 26%', objectFit: 'cover' },
  },
  diamond: {
    label: 'Octagon Mask',
    cssRule: 'clip-path:polygon(14% 0%,86% 0%,100% 14%,100% 86%,86% 100%,14% 100%,0% 86%,0% 14%);object-fit:cover;',
    previewStyle: {
      clipPath: 'polygon(14% 0%,86% 0%,100% 14%,100% 86%,86% 100%,14% 100%,0% 86%,0% 14%)',
      objectFit: 'cover',
    },
  },
  'editorial-frame': {
    label: 'Archival Matte Frame',
    cssRule: 'padding:8px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:4px;',
    previewStyle: { padding: '6px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '4px' },
  },
};

export const ALL_EPUB_BLOCK_TYPES: ContentBlockType[] = [
  'heading',
  'paragraph',
  'image',
  'gallery',
  'flex_gallery',
  'grid_mosaic',
  'timeline',
  'visual_timeline',
  'charts',
  'map',
  'quote',
  'code',
  'callout',
  'array_list',
  'animation',
  'music_player',
  'media',
  'custom_file',
  'hr_separator',
  'responsive_embed',
  'social_embed',
  'cta_button',
  'share_buttons',
  'qr_code',
  'layout_grid',
  'resizable_box',
  'asset_ticker',
  'stock_ticker',
  'flickity_slider',
  'infinite_scroll',
  'tabs',
  'poll',
  'background',
  'lamp_effect',
  'pin_3d',
  'disintegrating_gallery',
  'split_button',
  'floating_buttons',
  'expandable_card',
  'bubble_animation',
  'lottie',
  'icon_showcase',
  'announcement_bar',
  'countdown',
  'metric_card',
  'image_compare',
  'card_stack',
  'video_hero',
  'fullscreen_media',
  'p5js',
  'audio_reader',
  'main_menu',
  'video_stories',
  'carousel_3d',
  'kinetic_text',
  'vinyl_player',
  'music_animator',
];

export const EPUB_BLOCK_TYPE_LABELS: Record<ContentBlockType, string> = {
  heading: 'Headings',
  paragraph: 'Paragraphs',
  image: 'Images',
  gallery: 'Galleries',
  flex_gallery: 'Flex Galleries',
  grid_mosaic: 'Grid Mosaics',
  timeline: 'Timelines',
  visual_timeline: 'Visual Timelines',
  charts: 'Charts & Stats',
  map: 'OpenStreetMaps',
  quote: 'Quotes',
  code: 'Code Blocks',
  callout: 'Callouts',
  array_list: 'Spec Lists',
  animation: 'Vector Animations',
  music_player: 'Music Player Tracklists',
  media: 'Audio / Video Notes',
  custom_file: 'Attachments',
  hr_separator: 'HR Separators',
  responsive_embed: 'Responsive Embeds',
  social_embed: 'Social Media Embeds',
  cta_button: 'Action Buttons',
  share_buttons: 'Sharing Buttons',
  qr_code: 'QR Codes',
  layout_grid: 'Rows & Columns Grids',
  resizable_box: 'Resizable Containers',
  asset_ticker: 'Bank & Crypto Tickers',
  stock_ticker: 'Metric & Stock Tickers',
  flickity_slider: 'Flickity Sliders',
  infinite_scroll: 'Infinite Scroll Feeds',
  tabs: 'Tabbed Sections',
  poll: 'Interactive Polls',
  background: 'Background Canvases',
  lamp_effect: 'Lamp Effect Banners',
  pin_3d: '3D Pin Cards',
  disintegrating_gallery: 'Disintegrating Galleries',
  split_button: 'Split Buttons',
  floating_buttons: 'Floating Button Groups',
  expandable_card: 'Expandable Cards',
  bubble_animation: 'Floating Pets Animation',
  lottie: 'Lottie Animations',
  icon_showcase: 'Icon Showcases',
  announcement_bar: 'Announcement Bars',
  countdown: 'Countdowns',
  metric_card: 'Metric Cards',
  image_compare: 'Image Comparisons',
  card_stack: 'Card Stacks',
  video_hero: 'Video Heroes',
  fullscreen_media: 'Fullscreen Media Backgrounds',
  threejs_scene: 'Three.js 3D Scenes',
  p5js: 'p5.js Creative Sketches',
  audio_reader: 'Audio Readers',
  main_menu: 'Main Navigation Menus',
  video_stories: 'Swipeable Video Stories',
  carousel_3d: '3D Perspective Carousels',
  kinetic_text: 'Kinetic Text Animations',
  vinyl_player: 'Vinyl Record Music Players',
  music_animator: 'Music Animators',
};

export function createDefaultEpubOptions(
  siteSettings?: Partial<SiteSettings>,
  postIds: string[] = [],
  pageIds: string[] = [],
  accentColor = '#2563eb'
): EpubExportOptions {
  return {
    selectedPostIds: postIds,
    selectedPageIds: pageIds,
    includedBlockTypes: [...ALL_EPUB_BLOCK_TYPES],
    pageSize: '6x9',
    layout: 'modern-editorial',
    imageShape: 'rounded',
    fontFamily: 'serif',
    fontSizePx: 15,
    lineHeight: 1.65,
    marginMm: 16,
    includeCover: true,
    includeToc: true,
    includeDropCaps: true,
    includeRunningHeader: true,
    bookTitle: siteSettings?.siteName || 'Verselio Edition',
    bookSubtitle: siteSettings?.tagline || 'Curated Flat-File Monograph',
    bookAuthor: 'Verselio Editorial Studio',
    publisher: siteSettings?.siteName || 'Verselio Publishing',
    isbn: '',
    language: siteSettings?.language || 'en',
    editionNote: 'Compiled with Verselio EPUB Studio — DRM-free reflowable edition.',
    dedication: '',
    coverAccentColor: accentColor,
    coverImageUrl: '',
  };
}

export function normalizeEpubOptions(
  raw?: Partial<EpubExportOptions>,
  siteSettings?: Partial<SiteSettings>,
  fallbackPostIds: string[] = [],
  fallbackPageIds: string[] = [],
  accentColor = '#2563eb'
): EpubExportOptions {
  const base = createDefaultEpubOptions(siteSettings, fallbackPostIds, fallbackPageIds, accentColor);
  if (!raw) return base;
  return {
    ...base,
    ...raw,
    selectedPostIds: Array.isArray(raw.selectedPostIds) ? raw.selectedPostIds : base.selectedPostIds,
    selectedPageIds: Array.isArray(raw.selectedPageIds) ? raw.selectedPageIds : base.selectedPageIds,
    includedBlockTypes:
      Array.isArray(raw.includedBlockTypes) && raw.includedBlockTypes.length > 0
        ? raw.includedBlockTypes
        : base.includedBlockTypes,
    fontSizePx: Math.max(11, Math.min(24, Number(raw.fontSizePx) || base.fontSizePx)),
    lineHeight: Math.max(1.2, Math.min(2.2, Number(raw.lineHeight) || base.lineHeight)),
    marginMm: Math.max(6, Math.min(34, Number(raw.marginMm) || base.marginMm)),
  };
}

export function filterEntryBlocksForEpub(
  blocks: ContentBlock[],
  includedBlockTypes: ContentBlockType[]
): ContentBlock[] {
  const allowed = new Set(includedBlockTypes);
  return (blocks || []).filter((b) => allowed.has(b.type));
}

export function buildEpubStylesheet(options: EpubExportOptions, theme?: ThemeConfig): string {
  const pageSpec = EPUB_PAGE_SIZES[options.pageSize] || EPUB_PAGE_SIZES['6x9'];
  const shapeSpec = EPUB_IMAGE_SHAPES[options.imageShape] || EPUB_IMAGE_SHAPES.rounded;
  const accent = sanitizeCssColor(options.coverAccentColor || theme?.accentColor, '#2563eb');

  const bodyFont =
    options.fontFamily === 'sans'
      ? 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif'
      : options.fontFamily === 'editorial-mix'
        ? 'Georgia, "Times New Roman", serif'
        : 'Georgia, "Iowan Old Style", "Palatino Linotype", serif';

  const headingFont =
    options.fontFamily === 'editorial-mix' || options.fontFamily === 'sans'
      ? 'system-ui, -apple-system, "Segoe UI", Helvetica, sans-serif'
      : 'Georgia, "Palatino Linotype", serif';

  const layoutRules =
    options.layout === 'classic-book'
      ? `h1{text-align:center;font-size:1.75em;margin:1.2em 0 0.5em;letter-spacing:0.01em}
.chapter-kicker{text-align:center;text-transform:uppercase;font-size:0.72em;letter-spacing:0.14em;color:#64748b;margin-bottom:0.4em}
p{text-align:justify;hyphens:auto;margin:0 0 0.9em}`
      : options.layout === 'magazine-split'
        ? `h1{font-size:1.95em;border-left:4px solid ${accent};padding-left:0.6em;margin:0.8em 0 0.6em;line-height:1.18}
.chapter-kicker{font-size:0.75em;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:${accent};margin-bottom:0.35em}
p{text-align:left;margin:0 0 1em}`
        : options.layout === 'illustrated-folio'
          ? `h1{font-size:1.7em;font-weight:600;border-bottom:1px solid #cbd5e1;padding-bottom:0.4em;margin:0.8em 0 0.6em}
figure{margin:1.4em 0;text-align:center}
figcaption{font-size:0.82em;color:#475569;font-style:italic;margin-top:0.5em}
p{text-align:left;margin:0 0 0.95em}`
          : `h1{font-size:1.85em;font-weight:700;margin:0.7em 0 0.45em;line-height:1.2}
.chapter-rule{height:3px;width:54px;background:${accent};margin:0.6em 0 1.2em;border:none}
.chapter-kicker{font-size:0.74em;text-transform:uppercase;letter-spacing:0.1em;color:${accent};font-weight:600}
p{text-align:left;margin:0 0 0.95em}`;

  const dropCapCss = options.includeDropCaps
    ? `.chapter-body > p:first-of-type::first-letter{float:left;font-size:3.1em;line-height:0.86;padding-right:0.16em;padding-top:0.05em;font-weight:700;color:${accent};font-family:${headingFont}}`
    : '';

  const runningHeaderCss = options.includeRunningHeader
    ? `.running-header{font-size:0.72em;text-transform:uppercase;letter-spacing:0.1em;color:#64748b;border-bottom:1px solid #e2e8f0;padding-bottom:0.4em;margin-bottom:1.2em;display:flex;justify-content:space-between}`
    : '.running-header{display:none}';

  return `@page{size:${pageSpec.cssPageSize};margin:${options.marginMm}mm}
body{font-family:${bodyFont};font-size:${options.fontSizePx}px;line-height:${options.lineHeight};color:#111827;margin:${Math.max(4, Math.round(options.marginMm * 0.45))}mm;background:#ffffff}
h1,h2,h3,h4{font-family:${headingFont};color:#0f172a;page-break-after:avoid}
${layoutRules}
${dropCapCss}
${runningHeaderCss}
img{max-width:100%;height:auto;display:block;margin:1em auto;${shapeSpec.cssRule}}
.vsl-gallery,.vsl-mosaic-grid{display:block;margin:1.2em 0}
.vsl-gallery a,.vsl-mosaic-grid a{display:block;margin-bottom:0.9em;text-decoration:none;color:inherit}
.vsl-flex-gallery{display:block;margin:1.2em 0}
.vsl-flex-panel{margin-bottom:1em;border:1px solid #e2e8f0;padding:0.7em;border-radius:8px}
.vsl-timeline-item,.vsl-vtl-item{border-left:3px solid ${accent};padding-left:0.9em;margin-bottom:1.1em}
.vsl-timeline-date,.vsl-vtl-date{font-size:0.78em;font-weight:700;color:${accent};text-transform:uppercase}
blockquote{border-left:3px solid ${accent};margin:1.1em 0;padding:0.4em 1em;font-style:italic;color:#334155;background:#f8fafc}
pre{background:#f1f5f9;padding:0.8em;border-radius:6px;overflow-x:auto;font-size:0.84em;font-family:monospace}
.vsl-callout{border:1px solid #cbd5e1;border-left:4px solid ${accent};padding:0.8em 1em;background:#f8fafc;margin:1em 0}
.vsl-array-list{border-top:1px solid #e2e8f0;margin:1em 0;padding:0}
.vsl-array-list > div{display:flex;justify-content:space-between;gap:1em;border-bottom:1px solid #e2e8f0;padding:0.45em 0}
.vsl-array-list dt{font-weight:700}
.vsl-array-list dd{margin:0;color:#475569}
.cover-page{text-align:center;padding:2.4em 1.2em;border:1px solid #e2e8f0;border-top:8px solid ${accent};min-height:78vh}
.cover-title{font-size:2.3em;margin:0.6em 0 0.3em;line-height:1.12}
.cover-subtitle{font-size:1.1em;color:#475569;margin:0 0 1.4em}
.cover-author{font-size:0.95em;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${accent}}
.colophon{margin-top:2em;padding-top:1em;border-top:1px solid #cbd5e1;font-size:0.85em;color:#475569}
.toc-list{list-style:none;padding:0;margin:1em 0}
.toc-list li{padding:0.45em 0;border-bottom:1px dotted #cbd5e1}
.toc-list a{color:#0f172a;text-decoration:none;font-weight:600}`;
}
