import type {
  FlickitySelectorPosition,
  FlickitySelectorStyle,
  FlickitySliderConfig,
  FlickitySlideItem,
  InfiniteScrollConfig,
  InfiniteScrollLayout,
  MediaItem,
  PollBackgroundType,
  PollBlockConfig,
  PollDesignId,
  PollIconId,
  PollOptionItem,
  TabsBlockConfig,
  TabSectionItem,
  TabsLayoutStyle,
  TabsVisibilityMode,
} from '../types/cms';
import { sanitizeCssColor, sanitizeMediaUrl, sanitizeUrl } from './security';

function clamp(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

// ============================================================================
// 1. FLICKITY-STYLE INTERACTIVE SLIDER BLOCK
// ============================================================================

export const FLICKITY_SELECTOR_STYLES: Array<{ id: FlickitySelectorStyle; label: string }> = [
  { id: 'dots', label: 'Dots' },
  { id: 'bars', label: 'Progress Bars' },
  { id: 'numbers', label: 'Numbers (01 / 04)' },
  { id: 'thumbnails', label: 'Thumbnails' },
  { id: 'none', label: 'Hidden' },
];

export const FLICKITY_SELECTOR_POSITIONS: Array<{ id: FlickitySelectorPosition; label: string }> = [
  { id: 'bottom-outside', label: 'Bottom Outside' },
  { id: 'bottom-inside', label: 'Bottom Overlay' },
  { id: 'top-inside', label: 'Top Overlay' },
  { id: 'left', label: 'Left Rail' },
  { id: 'right', label: 'Right Rail' },
];

const VALID_FLICKITY_STYLES = new Set<FlickitySelectorStyle>(['dots', 'bars', 'numbers', 'thumbnails', 'none']);
const VALID_FLICKITY_POSITIONS = new Set<FlickitySelectorPosition>([
  'bottom-inside',
  'bottom-outside',
  'top-inside',
  'left',
  'right',
]);

export function createDefaultFlickitySlider(media: MediaItem[] = []): FlickitySliderConfig {
  const visual = media.filter((m) => m.kind === 'image' || m.kind === 'vector');
  const fallbackSlides: FlickitySlideItem[] =
    visual.length >= 2
      ? visual.slice(0, 4).map((m, idx) => ({
          id: `flk-s-${idx + 1}`,
          imageUrl: m.url,
          alt: m.alt || m.title,
          title: m.title,
          subtitle: m.caption || 'Drag, swipe, or use controls to navigate this tactile carousel.',
          badge: `0${idx + 1}`,
          linkUrl: '',
          linkLabel: '',
        }))
      : [
          {
            id: 'flk-s-1',
            imageUrl: '/src/assets/images/hero_architecture_studio_1796979379396.jpg',
            alt: 'Cantilevered timber and concrete pavilion in forest mist',
            title: 'Architectural Light & Timber Studies',
            subtitle: 'Touch-friendly physics carousel with parallax depth and grouped cells.',
            badge: '01',
            linkUrl: '',
            linkLabel: '',
          },
          {
            id: 'flk-s-2',
            imageUrl: '/src/assets/images/hero_editorial_desk_1796979379167.jpg',
            alt: 'Editorial architecture desk with sketchbook',
            title: 'Materiality & Editorial Craft',
            subtitle: 'Switch between dots, bars, numbers, or thumbnail selectors at any edge.',
            badge: '02',
            linkUrl: '',
            linkLabel: '',
          },
          {
            id: 'flk-s-3',
            imageUrl: '/src/assets/images/product_monograph_book_1796979378710.jpg',
            alt: 'Cloth-bound hardcover architecture monograph',
            title: 'Printed Monograph Series',
            subtitle: 'Smooth wrap-around looping, optional autoplay, and keyboard support.',
            badge: '03',
            linkUrl: '',
            linkLabel: '',
          },
        ];

  return {
    title: '',
    slides: fallbackSlides,
    selectorStyle: 'dots',
    selectorPosition: 'bottom-outside',
    parallax: true,
    groupCells: 1,
    autoPlayMs: 4500,
    pauseAutoPlayOnHover: true,
    wrapAround: true,
    freeScroll: false,
    fade: false,
    prevNextButtons: true,
    draggable: true,
    cellAlign: 'center',
    heightPx: 420,
    gapPx: 14,
    accentColor: '#2563eb',
    showCaptionOverlay: true,
    fullWidth: false,
  };
}

export function normalizeFlickitySlider(
  raw?: Partial<FlickitySliderConfig>,
  media: MediaItem[] = []
): FlickitySliderConfig {
  const base = createDefaultFlickitySlider(media);
  const r = raw || {};
  const slides: FlickitySlideItem[] =
    Array.isArray(r.slides) && r.slides.length > 0
      ? r.slides.slice(0, 24).map((s, idx) => ({
          id: String(s?.id || `flk-s-${idx + 1}`),
          imageUrl: sanitizeMediaUrl(String(s?.imageUrl || '')),
          alt: String(s?.alt || s?.title || `Slide ${idx + 1}`).slice(0, 160),
          title: typeof s?.title === 'string' ? s.title.slice(0, 140) : '',
          subtitle: typeof s?.subtitle === 'string' ? s.subtitle.slice(0, 260) : '',
          badge: typeof s?.badge === 'string' ? s.badge.slice(0, 24) : '',
          linkUrl: typeof s?.linkUrl === 'string' && s.linkUrl.trim() ? sanitizeUrl(s.linkUrl) : '',
          linkLabel: typeof s?.linkLabel === 'string' ? s.linkLabel.slice(0, 48) : '',
        }))
      : base.slides;

  const groupCells: 1 | 2 | 3 = r.groupCells === 2 ? 2 : r.groupCells === 3 ? 3 : 1;
  const cellAlign: 'left' | 'center' | 'right' =
    r.cellAlign === 'left' || r.cellAlign === 'right' ? r.cellAlign : 'center';

  return {
    title: typeof r.title === 'string' ? r.title.slice(0, 120) : '',
    slides,
    selectorStyle: VALID_FLICKITY_STYLES.has(r.selectorStyle as FlickitySelectorStyle)
      ? (r.selectorStyle as FlickitySelectorStyle)
      : base.selectorStyle,
    selectorPosition: VALID_FLICKITY_POSITIONS.has(r.selectorPosition as FlickitySelectorPosition)
      ? (r.selectorPosition as FlickitySelectorPosition)
      : base.selectorPosition,
    parallax: r.parallax !== false,
    groupCells,
    autoPlayMs: Math.round(clamp(r.autoPlayMs, 0, 20000, base.autoPlayMs)),
    pauseAutoPlayOnHover: r.pauseAutoPlayOnHover !== false,
    wrapAround: r.wrapAround !== false,
    freeScroll: Boolean(r.freeScroll),
    fade: Boolean(r.fade),
    prevNextButtons: r.prevNextButtons !== false,
    draggable: r.draggable !== false,
    cellAlign,
    heightPx: Math.round(clamp(r.heightPx, 220, 760, base.heightPx)),
    gapPx: Math.round(clamp(r.gapPx, 0, 40, base.gapPx)),
    accentColor: sanitizeCssColor(r.accentColor || base.accentColor, base.accentColor),
    showCaptionOverlay: r.showCaptionOverlay !== false,
    fullWidth: Boolean(r.fullWidth),
  };
}

// ============================================================================
// 2. INFINITE SCROLL POST READER BLOCK (WITH PAYWALL REPLACEMENT CARD)
// ============================================================================

export const DEFAULT_PAYWALL_ILLUSTRATION_DATA_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320">' +
      '<defs>' +
      '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#0f172a"/>' +
      '<stop offset="55%" stop-color="#1e293b"/>' +
      '<stop offset="100%" stop-color="#0f172a"/>' +
      '</linearGradient>' +
      '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#fbbf24"/>' +
      '<stop offset="100%" stop-color="#d97706"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<rect width="640" height="320" fill="url(#bg)"/>' +
      '<g opacity="0.14" stroke="#94a3b8" stroke-width="1">' +
      '<line x1="0" y1="64" x2="640" y2="64"/><line x1="0" y1="128" x2="640" y2="128"/>' +
      '<line x1="0" y1="192" x2="640" y2="192"/><line x1="0" y1="256" x2="640" y2="256"/>' +
      '<line x1="128" y1="0" x2="128" y2="320"/><line x1="256" y1="0" x2="256" y2="320"/>' +
      '<line x1="384" y1="0" x2="384" y2="320"/><line x1="512" y1="0" x2="512" y2="320"/>' +
      '</g>' +
      '<circle cx="320" cy="146" r="64" fill="rgba(251,191,36,0.12)" stroke="url(#gold)" stroke-width="2"/>' +
      '<rect x="296" y="142" width="48" height="38" rx="8" fill="url(#gold)"/>' +
      '<path d="M306 142v-14a14 14 0 0 1 28 0v14" fill="none" stroke="#fde68a" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="320" cy="159" r="4.5" fill="#0f172a"/>' +
      '<rect x="318.2" y="161" width="3.6" height="10" rx="1.8" fill="#0f172a"/>' +
      '<text x="320" y="252" text-anchor="middle" fill="#f8fafc" font-family="system-ui,sans-serif" font-size="14" font-weight="700" letter-spacing="3">SUBSCRIBER EDITION · LOCKED ARTICLE</text>' +
      '</svg>'
  );

const VALID_INF_LAYOUTS = new Set<InfiniteScrollLayout>(['cards', 'editorial', 'compact']);

export function createDefaultInfiniteScroll(): InfiniteScrollConfig {
  return {
    heading: 'Continuous Journal Feed',
    subtitle: 'Scroll seamlessly through every published article. Premium paywalled articles display an unlock invitation.',
    postsPerBatch: 3,
    layout: 'editorial',
    categoryFilter: '',
    loadMode: 'auto',
    showExcerpt: true,
    showDate: true,
    showAuthor: true,
    showReadTime: true,
    paywallImageUrl: '',
    paywallBadgeLabel: 'Premium Member Edition',
    paywallHeading: 'Unlock this exclusive article',
    paywallDescription: 'This publication is reserved for supporters. Unlock full access to read the complete dossier and technical appendices.',
    paywallButtonLabel: 'Unlock Full Article',
    endMessage: 'You have reached the end of the publication archive.',
    accentColor: '#2563eb',
  };
}

export function normalizeInfiniteScroll(raw?: Partial<InfiniteScrollConfig>): InfiniteScrollConfig {
  const base = createDefaultInfiniteScroll();
  const r = raw || {};
  return {
    heading: typeof r.heading === 'string' ? r.heading.slice(0, 120) : base.heading,
    subtitle: typeof r.subtitle === 'string' ? r.subtitle.slice(0, 240) : base.subtitle,
    postsPerBatch: Math.round(clamp(r.postsPerBatch, 1, 20, base.postsPerBatch)),
    layout: VALID_INF_LAYOUTS.has(r.layout as InfiniteScrollLayout)
      ? (r.layout as InfiniteScrollLayout)
      : base.layout,
    categoryFilter: typeof r.categoryFilter === 'string' ? r.categoryFilter.slice(0, 80) : '',
    loadMode: r.loadMode === 'button' ? 'button' : 'auto',
    showExcerpt: r.showExcerpt !== false,
    showDate: r.showDate !== false,
    showAuthor: r.showAuthor !== false,
    showReadTime: r.showReadTime !== false,
    paywallImageUrl: typeof r.paywallImageUrl === 'string' && r.paywallImageUrl.trim()
      ? sanitizeMediaUrl(r.paywallImageUrl.trim())
      : '',
    paywallBadgeLabel: typeof r.paywallBadgeLabel === 'string' && r.paywallBadgeLabel.trim()
      ? r.paywallBadgeLabel.slice(0, 60)
      : base.paywallBadgeLabel,
    paywallHeading: typeof r.paywallHeading === 'string' && r.paywallHeading.trim()
      ? r.paywallHeading.slice(0, 140)
      : base.paywallHeading,
    paywallDescription: typeof r.paywallDescription === 'string' && r.paywallDescription.trim()
      ? r.paywallDescription.slice(0, 320)
      : base.paywallDescription,
    paywallButtonLabel: typeof r.paywallButtonLabel === 'string' && r.paywallButtonLabel.trim()
      ? r.paywallButtonLabel.slice(0, 60)
      : base.paywallButtonLabel,
    endMessage: typeof r.endMessage === 'string' && r.endMessage.trim()
      ? r.endMessage.slice(0, 180)
      : base.endMessage,
    accentColor: sanitizeCssColor(r.accentColor || base.accentColor, base.accentColor),
  };
}

// ============================================================================
// 3. TABS CONTENT BLOCK (SHOW-SELECTED / COLLAPSIBLE / HIDDEN-UNTIL-SELECTED)
// ============================================================================

const VALID_TABS_LAYOUTS = new Set<TabsLayoutStyle>(['underline', 'pills', 'boxed', 'vertical']);
const VALID_TABS_MODES = new Set<TabsVisibilityMode>([
  'show-selected',
  'collapsible',
  'hidden-until-selected',
]);

export function createDefaultTabsBlock(): TabsBlockConfig {
  return {
    heading: '',
    layout: 'underline',
    visibilityMode: 'show-selected',
    defaultActiveIndex: 0,
    allowHideContent: true,
    accentColor: '#2563eb',
    tabs: [
      {
        id: 'tab-1',
        title: 'Overview',
        subtitle: 'Architecture & specification',
        badge: '01',
        content:
          'Organize complex documentation, specifications, FAQs, or comparative sections into clean, accessible tabbed panels.',
      },
      {
        id: 'tab-2',
        title: 'Technical Details',
        subtitle: 'Performance & standards',
        badge: '02',
        content:
          'Each tab panel supports Markdown formatting, keyboard arrow navigation, and optional click-to-collapse or hidden-until-selected behavior.',
      },
      {
        id: 'tab-3',
        title: 'Release Notes',
        subtitle: 'Changelog & milestones',
        badge: '03',
        content:
          'Switch between Underline, Pills, Boxed, and Vertical sidebar layouts while keeping zero runtime bloat.',
      },
    ],
  };
}

export function normalizeTabsBlock(raw?: Partial<TabsBlockConfig>): TabsBlockConfig {
  const base = createDefaultTabsBlock();
  const r = raw || {};
  const tabs: TabSectionItem[] =
    Array.isArray(r.tabs) && r.tabs.length > 0
      ? r.tabs.slice(0, 16).map((t, idx) => ({
          id: String(t?.id || `tab-${idx + 1}`),
          title: String(t?.title || `Section ${idx + 1}`).slice(0, 80),
          subtitle: typeof t?.subtitle === 'string' ? t.subtitle.slice(0, 120) : '',
          badge: typeof t?.badge === 'string' ? t.badge.slice(0, 20) : '',
          content: typeof t?.content === 'string' ? t.content.slice(0, 6000) : '',
          blocks: Array.isArray(t?.blocks) ? t.blocks : undefined,
        }))
      : base.tabs;

  const visibilityMode: TabsVisibilityMode = VALID_TABS_MODES.has(r.visibilityMode as TabsVisibilityMode)
    ? (r.visibilityMode as TabsVisibilityMode)
    : base.visibilityMode;

  const rawDefault = Number(r.defaultActiveIndex);
  const defaultActiveIndex =
    visibilityMode === 'hidden-until-selected'
      ? -1
      : Number.isFinite(rawDefault)
        ? Math.max(-1, Math.min(tabs.length - 1, Math.round(rawDefault)))
        : 0;

  return {
    heading: typeof r.heading === 'string' ? r.heading.slice(0, 120) : '',
    layout: VALID_TABS_LAYOUTS.has(r.layout as TabsLayoutStyle)
      ? (r.layout as TabsLayoutStyle)
      : base.layout,
    visibilityMode,
    defaultActiveIndex,
    allowHideContent: visibilityMode !== 'show-selected' ? true : Boolean(r.allowHideContent),
    accentColor: sanitizeCssColor(r.accentColor || base.accentColor, base.accentColor),
    tabs,
  };
}

// ============================================================================
// 4. INTERACTIVE POLL BLOCK (20 CUSTOMIZABLE DESIGNS + UNIQUE IP VOTE)
// ============================================================================

export interface PollDesignMeta {
  id: PollDesignId;
  name: string;
  summary: string;
  theme: 'light' | 'dark' | 'gradient';
  defaultAccent: string;
}

export const POLL_DESIGNS: PollDesignMeta[] = [
  {
    id: 'editorial-card',
    name: 'Editorial Card',
    summary: 'Crisp publication card with refined border and animated progress bars.',
    theme: 'light',
    defaultAccent: '#2563eb',
  },
  {
    id: 'midnight-glass',
    name: 'Midnight Glass',
    summary: 'Deep slate obsidian glass card with luminous cyan telemetry bars.',
    theme: 'dark',
    defaultAccent: '#06b6d4',
  },
  {
    id: 'swiss-minimal',
    name: 'Swiss Minimal',
    summary: 'Ultra-clean typographic grid with sharp hairline dividers and red accent.',
    theme: 'light',
    defaultAccent: '#dc2626',
  },
  {
    id: 'gradient-aurora',
    name: 'Gradient Aurora',
    summary: 'Rich indigo-violet gradient card with crisp white option tiles.',
    theme: 'gradient',
    defaultAccent: '#a855f7',
  },
  {
    id: 'brutalist-ink',
    name: 'Brutalist Ink',
    summary: 'Bold 2px ink borders with offset architectural shadow and stark contrast.',
    theme: 'light',
    defaultAccent: '#0f172a',
  },
  {
    id: 'emerald-ledger',
    name: 'Emerald Ledger',
    summary: 'Financial journal aesthetic with sage accents and tabular vote shares.',
    theme: 'light',
    defaultAccent: '#059669',
  },
  {
    id: 'warm-monograph',
    name: 'Warm Monograph',
    summary: 'Ivory archival paper card with amber brass rules and serif title.',
    theme: 'light',
    defaultAccent: '#b45309',
  },
  {
    id: 'cobalt-modern',
    name: 'Cobalt Modern',
    summary: 'Structured blue-tinted modern dashboard surface with pill percentage badges.',
    theme: 'light',
    defaultAccent: '#1d4ed8',
  },
  {
    id: 'compact-strip',
    name: 'Compact Strip',
    summary: 'Streamlined horizontal-feeling compact survey ideal for sidebars or end of posts.',
    theme: 'light',
    defaultAccent: '#4f46e5',
  },
  {
    id: 'split-visual',
    name: 'Split Showcase',
    summary: 'Two-zone header band with prominent icon emblem and spacious voting rows.',
    theme: 'dark',
    defaultAccent: '#f59e0b',
  },
  {
    id: 'cyber-slate',
    name: 'Cyber Slate',
    summary: 'Precision carbon-slate card with electric teal highlights and monospace tallies.',
    theme: 'dark',
    defaultAccent: '#14b8a6',
  },
  {
    id: 'linen-journal',
    name: 'Linen Journal',
    summary: 'Soft woven cream paper aesthetic with olive-sage voting strips and quiet borders.',
    theme: 'light',
    defaultAccent: '#4d7c0f',
  },
  {
    id: 'forest-botanical',
    name: 'Forest Botanical',
    summary: 'Deep evergreen botanical card with sunlit mint progress tracks and crisp ivory type.',
    theme: 'dark',
    defaultAccent: '#34d399',
  },
  {
    id: 'royal-velvet',
    name: 'Royal Velvet',
    summary: 'Regal plum-obsidian gradient panel with champagne gold vote bars.',
    theme: 'gradient',
    defaultAccent: '#eab308',
  },
  {
    id: 'solar-ember',
    name: 'Solar Ember',
    summary: 'Warm sunset ember gradient with burnt orange glow and bold white typography.',
    theme: 'gradient',
    defaultAccent: '#f97316',
  },
  {
    id: 'oceanic-depth',
    name: 'Oceanic Depth',
    summary: 'Deep marine navy card with azure horizon highlights and translucent option rows.',
    theme: 'dark',
    defaultAccent: '#38bdf8',
  },
  {
    id: 'monochrome-swiss',
    name: 'Monochrome Swiss',
    summary: 'Pure gallery grayscale layout with ultra-sharp tabular bars and high legibility.',
    theme: 'light',
    defaultAccent: '#334155',
  },
  {
    id: 'pastel-studio',
    name: 'Pastel Studio',
    summary: 'Airy lavender-blush editorial surface with soft pill borders and rose accent.',
    theme: 'light',
    defaultAccent: '#db2777',
  },
  {
    id: 'copper-industrial',
    name: 'Copper Industrial',
    summary: 'Matte anthracite steel plate accented with warm brushed copper rules.',
    theme: 'dark',
    defaultAccent: '#d97706',
  },
  {
    id: 'arctic-frost',
    name: 'Arctic Frost',
    summary: 'Glacial ice-blue translucent card with crystalline borders and sky-blue fills.',
    theme: 'light',
    defaultAccent: '#0284c7',
  },
];

export const POLL_ICONS: Array<{ id: PollIconId; label: string; svgPath: string }> = [
  { id: 'none', label: 'No Icon', svgPath: '' },
  { id: 'bar-chart', label: 'Bar Chart', svgPath: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>' },
  { id: 'vote', label: 'Ballot Box', svgPath: '<path d="m9 12 2 2 4-4"/><path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z"/><path d="M22 19H2"/>' },
  { id: 'sparkles', label: 'Sparkles', svgPath: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/>' },
  { id: 'flame', label: 'Trending', svgPath: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>' },
  { id: 'globe', label: 'Global', svgPath: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>' },
  { id: 'lightbulb', label: 'Idea', svgPath: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>' },
  { id: 'trophy', label: 'Award', svgPath: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>' },
  { id: 'heart', label: 'Favorite', svgPath: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>' },
  { id: 'message-circle', label: 'Feedback', svgPath: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>' },
  { id: 'shield', label: 'Verified', svgPath: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
  { id: 'compass', label: 'Direction', svgPath: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>' },
];

const VALID_POLL_DESIGNS = new Set<PollDesignId>(POLL_DESIGNS.map((d) => d.id));
const VALID_POLL_ICONS = new Set<PollIconId>(POLL_ICONS.map((i) => i.id));
const VALID_POLL_BG_TYPES = new Set<PollBackgroundType>(['none', 'color', 'gradient', 'image']);

export function renderPollIconSvg(icon: PollIconId, sizePx = 20): string {
  if (!icon || icon === 'none') return '';
  const found = POLL_ICONS.find((i) => i.id === icon);
  if (!found || !found.svgPath) return '';
  return `<svg width="${sizePx}" height="${sizePx}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${found.svgPath}</svg>`;
}

export function createDefaultPollBlock(pollId?: string): PollBlockConfig {
  const id = pollId || `poll-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    pollId: id,
    question: 'Which topic should our next studio monograph explore?',
    description: 'Select your preferred option below. You can change your selection before clicking Vote. One vote per unique IP.',
    options: [
      { id: 'opt-1', label: 'Passive Timber & Low-Carbon Structures' },
      { id: 'opt-2', label: 'Post-Quantum Cryptography for Independent Publishing' },
      { id: 'opt-3', label: 'Swiss Editorial Typography & Grid Systems' },
      { id: 'opt-4', label: 'Offline-First Static Web Engineering' },
    ],
    voteButtonLabel: 'Cast Vote',
    design: 'editorial-card',
    accentColor: '#2563eb',
    icon: 'vote',
    backgroundType: 'none',
    backgroundColor: '#0f172a',
    backgroundGradientTo: '#1e3a8a',
    backgroundImageUrl: '',
    backgroundOverlayOpacity: 62,
    showTotalVotes: true,
    showPercentages: true,
    oneVotePerIp: true,
  };
}

export function normalizePollBlock(raw?: Partial<PollBlockConfig>): PollBlockConfig {
  const base = createDefaultPollBlock(raw?.pollId);
  const r = raw || {};
  const cleanId = String(r.pollId || base.pollId)
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64) || base.pollId;

  const options: PollOptionItem[] =
    Array.isArray(r.options) && r.options.length >= 2
      ? r.options.slice(0, 12).map((o, idx) => ({
          id: String(o?.id || `opt-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `opt-${idx + 1}`,
          label: String(o?.label || `Option ${idx + 1}`).slice(0, 140),
          description: typeof o?.description === 'string' ? o.description.slice(0, 180) : '',
        }))
      : base.options;

  return {
    pollId: cleanId,
    question: typeof r.question === 'string' && r.question.trim() ? r.question.slice(0, 200) : base.question,
    description: typeof r.description === 'string' ? r.description.slice(0, 320) : base.description,
    options,
    voteButtonLabel:
      typeof r.voteButtonLabel === 'string' && r.voteButtonLabel.trim()
        ? r.voteButtonLabel.slice(0, 48)
        : base.voteButtonLabel,
    design: VALID_POLL_DESIGNS.has(r.design as PollDesignId) ? (r.design as PollDesignId) : base.design,
    accentColor: sanitizeCssColor(r.accentColor || base.accentColor, base.accentColor),
    icon: VALID_POLL_ICONS.has(r.icon as PollIconId) ? (r.icon as PollIconId) : base.icon,
    backgroundType: VALID_POLL_BG_TYPES.has(r.backgroundType as PollBackgroundType)
      ? (r.backgroundType as PollBackgroundType)
      : base.backgroundType,
    backgroundColor: sanitizeCssColor(r.backgroundColor || base.backgroundColor, base.backgroundColor),
    backgroundGradientTo: sanitizeCssColor(
      r.backgroundGradientTo || base.backgroundGradientTo,
      base.backgroundGradientTo
    ),
    backgroundImageUrl:
      typeof r.backgroundImageUrl === 'string' && r.backgroundImageUrl.trim()
        ? sanitizeMediaUrl(r.backgroundImageUrl.trim())
        : '',
    backgroundOverlayOpacity: Math.round(clamp(r.backgroundOverlayOpacity, 0, 90, base.backgroundOverlayOpacity)),
    showTotalVotes: r.showTotalVotes !== false,
    showPercentages: r.showPercentages !== false,
    oneVotePerIp: r.oneVotePerIp !== false,
    savedAt: typeof r.savedAt === 'string' ? r.savedAt : undefined,
  };
}

export function computePollResults(
  options: PollOptionItem[],
  counts: Record<string, number>
): { totalVotes: number; rows: Array<{ id: string; label: string; votes: number; pct: number }> } {
  const totalVotes = options.reduce((sum, opt) => sum + Math.max(0, Number(counts[opt.id]) || 0), 0);
  const rows = options.map((opt) => {
    const votes = Math.max(0, Number(counts[opt.id]) || 0);
    const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 1000) / 10 : 0;
    return { id: opt.id, label: opt.label, votes, pct };
  });
  return { totalVotes, rows };
}
