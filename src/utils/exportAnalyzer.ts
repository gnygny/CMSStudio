import type { CmsStateBundle, ContentBlock, ContentBlockType } from '../types/cms';
import { POPUP_PLUGIN_ID, TICKER_PLUGIN_ID, TOP_TO_PAGE_PLUGIN_ID } from './sitePlugins';

export interface ExportModuleReport {
  id: string;
  label: string;
  kind: 'plugin' | 'block' | 'feature';
  included: boolean;
  reason: string;
  estimatedCssBytes: number;
  estimatedJsBytes: number;
}

export interface ExportFeatureManifest {
  enabledPluginIds: string[];
  disabledPluginIds: string[];
  usedBlockTypes: ContentBlockType[];
  hasPublishedStore: boolean;
  hasScrollProgressBar: boolean;
  hasScrollReveal: boolean;
  hasCaptcha: boolean;
  hasMusicPlayer: boolean;
  hasAssetTicker: boolean;
  hasStockTicker: boolean;
  hasPixelImage: boolean;
  hasChromaticImage: boolean;
  hasBackgroundBlock: boolean;
  hasLampEffect: boolean;
  hasPin3d: boolean;
  hasDisintegratingGallery: boolean;
  hasCtaRipple: boolean;
  hasQrCode: boolean;
  hasCharts: boolean;
  hasVisualTimeline: boolean;
  hasFlexGallery: boolean;
  hasGridMosaic: boolean;
  hasPackeryMasonry: boolean;
  hasFlickitySlider: boolean;
  hasInfiniteScroll: boolean;
  hasTabsBlock: boolean;
  hasPollBlock: boolean;
  hasGalleryLightbox: boolean;
  hasInteractiveShare: boolean;
  hasResizableBlocks: boolean;
  hasLayoutGrid: boolean;
  hasCtaButton: boolean;
  hasEmbeds: boolean;
  hasPopupPlugin: boolean;
  hasTopToPagePlugin: boolean;
  hasTickerPlugin: boolean;
  hasPostCardsFlip: boolean;
  modules: ExportModuleReport[];
  includedModulesCount: number;
  strippedModulesCount: number;
  estimatedSavedBytes: number;
  estimatedTotalOptionalBytes: number;
  estimatedSavingsPct: number;
}

function collectBlocksRecursive(
  blocks: ContentBlock[] | undefined,
  acc: Set<ContentBlockType>,
  flags: {
    resizable: boolean;
    packeryMasonry: boolean;
    pixelImage: boolean;
    chromaticImage: boolean;
    ctaRipple: boolean;
  }
) {
  if (!Array.isArray(blocks)) return;
  for (const b of blocks) {
    if (!b || !b.type) continue;
    acc.add(b.type);
    if (b.data?.blockFrame?.enabled) flags.resizable = true;
    if (b.type === 'grid_mosaic' && b.data?.mosaicDraggableMasonry) {
      flags.packeryMasonry = true;
    }
    if (b.type === 'image' && b.data?.pixelAnimation?.enabled) {
      flags.pixelImage = true;
    }
    if (b.type === 'image' && b.data?.chromaticEffect?.enabled) {
      flags.chromaticImage = true;
    }
    if (b.type === 'cta_button' && b.data?.ctaButton?.rippleEffect) {
      flags.ctaRipple = true;
    }
    if (b.type === 'layout_grid' && b.data?.layoutGrid?.columns) {
      for (const col of b.data.layoutGrid.columns) {
        collectBlocksRecursive(col.blocks, acc, flags);
      }
    }
    if (b.type === 'resizable_box') {
      flags.resizable = true;
      if (b.data?.resizableBox?.blocks) {
        collectBlocksRecursive(b.data.resizableBox.blocks, acc, flags);
      }
    }
    if (b.type === 'tabs' && b.data?.tabsBlock?.tabs) {
      for (const tab of b.data.tabsBlock.tabs) {
        collectBlocksRecursive(tab.blocks, acc, flags);
      }
    }
  }
}

export function analyzeExportFeatures(state: CmsStateBundle): ExportFeatureManifest {
  const plugins = state.plugins || [];
  const enabledSet = new Set(plugins.filter((p) => p.enabled).map((p) => p.id));
  const enabledPluginIds = plugins.filter((p) => p.enabled).map((p) => p.id);
  const disabledPluginIds = plugins.filter((p) => !p.enabled).map((p) => p.id);

  const publishedPosts = (state.posts || []).filter((p) => p.status === 'published');
  const publishedPages = (state.pages || []).filter((p) => p.status === 'published');
  const allPublished = [...publishedPosts, ...publishedPages];

  const blockSet = new Set<ContentBlockType>();
  const flags = {
    resizable: false,
    packeryMasonry: false,
    pixelImage: false,
    chromaticImage: false,
    ctaRipple: false,
  };
  for (const entry of allPublished) {
    collectBlocksRecursive(entry.blocks, blockSet, flags);
  }

  const activeTheme = (state.themes || []).find((t) => t.id === state.cmsSettings?.activeThemeId) || state.themes?.[0];
  const scrollFx = activeTheme?.scrollEffects;
  const hasScrollProgressBar = Boolean(
    state.siteSettings?.scrollProgressEnabled ?? scrollFx?.progressBar
  );
  const hasScrollReveal = Boolean(scrollFx?.enabled !== false);
  const hasCaptcha = allPublished.some((e) => Boolean(e.captcha?.enabled));
  const hasPublishedStore = (state.products || []).some((p) => p.active);

  const hasPopupPlugin = enabledSet.has(POPUP_PLUGIN_ID);
  const hasTopToPagePlugin = enabledSet.has(TOP_TO_PAGE_PLUGIN_ID);
  const hasTickerPlugin = enabledSet.has(TICKER_PLUGIN_ID);

  const hasMusicPlayer = blockSet.has('music_player');
  const hasAssetTicker = blockSet.has('asset_ticker');
  const hasStockTicker = blockSet.has('stock_ticker');
  const hasPixelImage = flags.pixelImage;
  const hasChromaticImage = flags.chromaticImage;
  const hasBackgroundBlock = blockSet.has('background');
  const hasLampEffect = blockSet.has('lamp_effect');
  const hasPin3d = blockSet.has('pin_3d');
  const hasDisintegratingGallery = blockSet.has('disintegrating_gallery');
  const hasCtaRipple = flags.ctaRipple;
  const hasQrCode = blockSet.has('qr_code');
  const hasCharts = blockSet.has('charts');
  const hasVisualTimeline = blockSet.has('visual_timeline') || blockSet.has('timeline');
  const hasFlexGallery = blockSet.has('flex_gallery');
  const hasGridMosaic = blockSet.has('grid_mosaic');
  const hasPackeryMasonry = flags.packeryMasonry;
  const hasFlickitySlider = blockSet.has('flickity_slider');
  const hasInfiniteScroll = blockSet.has('infinite_scroll');
  const hasTabsBlock = blockSet.has('tabs');
  const hasPollBlock = blockSet.has('poll');
  const hasGalleryLightbox = blockSet.has('gallery') || blockSet.has('grid_mosaic') || blockSet.has('image');
  const hasInteractiveShare = blockSet.has('share_buttons');
  const hasResizableBlocks = flags.resizable || blockSet.has('resizable_box');
  const hasLayoutGrid = blockSet.has('layout_grid');
  const hasCtaButton = blockSet.has('cta_button');
  const hasEmbeds = blockSet.has('responsive_embed') || blockSet.has('social_embed');

  const cardAnim = activeTheme?.postCardDesign?.animation || '';
  const hasPostCardsFlip = cardAnim === 'flip-flop-x' || cardAnim === 'flip-flop-y';

  const modules: ExportModuleReport[] = [
    {
      id: POPUP_PLUGIN_ID,
      label: 'Adaptive Popup Plugin',
      kind: 'plugin',
      included: hasPopupPlugin,
      reason: hasPopupPlugin ? 'Plugin enabled' : 'Plugin disabled — CSS & JS omitted',
      estimatedCssBytes: 3450,
      estimatedJsBytes: 4200,
    },
    {
      id: TOP_TO_PAGE_PLUGIN_ID,
      label: 'Top-to-Page Plugin',
      kind: 'plugin',
      included: hasTopToPagePlugin,
      reason: hasTopToPagePlugin ? 'Plugin enabled' : 'Plugin disabled — CSS & JS omitted',
      estimatedCssBytes: 680,
      estimatedJsBytes: 980,
    },
    {
      id: TICKER_PLUGIN_ID,
      label: 'Scrolling Ticker Plugin',
      kind: 'plugin',
      included: hasTickerPlugin,
      reason: hasTickerPlugin ? 'Plugin enabled' : 'Plugin disabled — CSS & JS omitted',
      estimatedCssBytes: 1250,
      estimatedJsBytes: 1650,
    },
    {
      id: 'mod-music-player',
      label: 'Music Player & Radio Engine',
      kind: 'block',
      included: hasMusicPlayer,
      reason: hasMusicPlayer ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 3900,
      estimatedJsBytes: 6800,
    },
    {
      id: 'mod-asset-ticker',
      label: 'Bank & Crypto Asset Ticker',
      kind: 'block',
      included: hasAssetTicker,
      reason: hasAssetTicker ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 4400,
      estimatedJsBytes: 3400,
    },
    {
      id: 'mod-qr-code',
      label: 'Animated QR Code Block',
      kind: 'block',
      included: hasQrCode,
      reason: hasQrCode ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1450,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-charts',
      label: 'Interactive Charts & World Maps',
      kind: 'block',
      included: hasCharts,
      reason: hasCharts ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1600,
      estimatedJsBytes: 2400,
    },
    {
      id: 'mod-visual-timeline',
      label: 'Visual Timeline & Roadmaps',
      kind: 'block',
      included: hasVisualTimeline,
      reason: hasVisualTimeline ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 2300,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-flex-gallery',
      label: 'Flex Expandable Gallery',
      kind: 'block',
      included: hasFlexGallery,
      reason: hasFlexGallery ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1200,
      estimatedJsBytes: 640,
    },
    {
      id: 'mod-grid-mosaic',
      label: 'CSS Grid Mosaic Gallery',
      kind: 'block',
      included: hasGridMosaic,
      reason: hasGridMosaic ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 850,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-captcha',
      label: 'Zero-Cookie Captcha Gate',
      kind: 'feature',
      included: hasCaptcha,
      reason: hasCaptcha ? 'Enabled on published entry' : 'No published entry uses Captcha — omitted',
      estimatedCssBytes: 1650,
      estimatedJsBytes: 4800,
    },
    {
      id: 'mod-cta-button',
      label: '3D / Animated Action Buttons',
      kind: 'block',
      included: hasCtaButton,
      reason: hasCtaButton ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1950,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-share-buttons',
      label: 'Social Share Bar Runtime',
      kind: 'block',
      included: hasInteractiveShare,
      reason: hasInteractiveShare ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 980,
      estimatedJsBytes: 920,
    },
    {
      id: 'mod-resizable-blocks',
      label: 'Interactive Resizable Containers',
      kind: 'block',
      included: hasResizableBlocks,
      reason: hasResizableBlocks ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1120,
      estimatedJsBytes: 1680,
    },
    {
      id: 'mod-layout-grid',
      label: 'Responsive Rows & Columns Grid',
      kind: 'block',
      included: hasLayoutGrid,
      reason: hasLayoutGrid ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 760,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-embeds',
      label: 'Responsive & Social Embeds',
      kind: 'block',
      included: hasEmbeds,
      reason: hasEmbeds ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 920,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-scroll-progress',
      label: 'Reading Scroll Progress Bar',
      kind: 'feature',
      included: hasScrollProgressBar,
      reason: hasScrollProgressBar ? 'Scroll progress bar enabled' : 'Disabled in Site Settings / Theme',
      estimatedCssBytes: 540,
      estimatedJsBytes: 620,
    },
    {
      id: 'mod-packery-masonry',
      label: 'Packery Draggable Masonry Runtime',
      kind: 'block',
      included: hasPackeryMasonry,
      reason: hasPackeryMasonry ? 'Enabled on Grid Mosaic block' : 'No published mosaic uses Packery mode — omitted',
      estimatedCssBytes: 980,
      estimatedJsBytes: 2150,
    },
    {
      id: 'mod-flickity-slider',
      label: 'Flickity Physics Slider Engine',
      kind: 'block',
      included: hasFlickitySlider,
      reason: hasFlickitySlider ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 2850,
      estimatedJsBytes: 4100,
    },
    {
      id: 'mod-infinite-scroll',
      label: 'Infinite Scroll Reader & Paywall Cards',
      kind: 'block',
      included: hasInfiniteScroll,
      reason: hasInfiniteScroll ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1850,
      estimatedJsBytes: 2750,
    },
    {
      id: 'mod-tabs-block',
      label: 'Interactive Tabbed Sections',
      kind: 'block',
      included: hasTabsBlock,
      reason: hasTabsBlock ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1420,
      estimatedJsBytes: 1180,
    },
    {
      id: 'mod-poll-block',
      label: 'Unique-IP Poll Engine (10 Designs)',
      kind: 'block',
      included: hasPollBlock,
      reason: hasPollBlock ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 3400,
      estimatedJsBytes: 3250,
    },
    {
      id: 'mod-stock-ticker',
      label: 'Customizable Stock Ticker (10 Themes)',
      kind: 'block',
      included: hasStockTicker,
      reason: hasStockTicker ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 2650,
      estimatedJsBytes: 480,
    },
    {
      id: 'mod-pixel-image',
      label: 'Pixel Image Reveal Animation',
      kind: 'feature',
      included: hasPixelImage,
      reason: hasPixelImage ? 'Enabled on published Picture block' : 'No published image uses Pixel Reveal — omitted',
      estimatedCssBytes: 860,
      estimatedJsBytes: 620,
    },
    {
      id: 'mod-cta-ripple',
      label: 'CTA Click Ripple Runtime',
      kind: 'feature',
      included: hasCtaRipple,
      reason: hasCtaRipple ? 'Enabled on published CTA button' : 'No published CTA button uses Ripple — omitted',
      estimatedCssBytes: 320,
      estimatedJsBytes: 540,
    },
    {
      id: 'mod-background-block',
      label: 'Background Studio (Video, Shaders, Grids & Ripple)',
      kind: 'block',
      included: hasBackgroundBlock,
      reason: hasBackgroundBlock ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 3800,
      estimatedJsBytes: 3400,
    },
    {
      id: 'mod-lamp-effect',
      label: 'Lamp Effect Conic Spotlight Section',
      kind: 'block',
      included: hasLampEffect,
      reason: hasLampEffect ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1650,
      estimatedJsBytes: 420,
    },
    {
      id: 'mod-chromatic-image',
      label: 'Chromatic Image RGB Aberration & 3D Tilt',
      kind: 'feature',
      included: hasChromaticImage,
      reason: hasChromaticImage ? 'Enabled on published Picture block' : 'No published image uses Chromatic Effect — omitted',
      estimatedCssBytes: 1280,
      estimatedJsBytes: 980,
    },
    {
      id: 'mod-pin-3d',
      label: '3D Pin Perspective Hover Card',
      kind: 'block',
      included: hasPin3d,
      reason: hasPin3d ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 2240,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-disintegrating-gallery',
      label: 'Disintegrating Canvas Particle Gallery',
      kind: 'block',
      included: hasDisintegratingGallery,
      reason: hasDisintegratingGallery ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1320,
      estimatedJsBytes: 4100,
    },
  ];

  let estimatedSavedBytes = 0;
  let estimatedTotalOptionalBytes = 0;
  let includedModulesCount = 0;
  let strippedModulesCount = 0;

  for (const m of modules) {
    const total = m.estimatedCssBytes + m.estimatedJsBytes;
    estimatedTotalOptionalBytes += total;
    if (m.included) {
      includedModulesCount++;
    } else {
      strippedModulesCount++;
      estimatedSavedBytes += total;
    }
  }

  const estimatedSavingsPct =
    estimatedTotalOptionalBytes > 0
      ? Math.round((estimatedSavedBytes / estimatedTotalOptionalBytes) * 100)
      : 0;

  return {
    enabledPluginIds,
    disabledPluginIds,
    usedBlockTypes: Array.from(blockSet),
    hasPublishedStore,
    hasScrollProgressBar,
    hasScrollReveal,
    hasCaptcha,
    hasMusicPlayer,
    hasAssetTicker,
    hasStockTicker,
    hasPixelImage,
    hasChromaticImage,
    hasBackgroundBlock,
    hasLampEffect,
    hasPin3d,
    hasDisintegratingGallery,
    hasCtaRipple,
    hasQrCode,
    hasCharts,
    hasVisualTimeline,
    hasFlexGallery,
    hasGridMosaic,
    hasPackeryMasonry,
    hasFlickitySlider,
    hasInfiniteScroll,
    hasTabsBlock,
    hasPollBlock,
    hasGalleryLightbox,
    hasInteractiveShare,
    hasResizableBlocks,
    hasLayoutGrid,
    hasCtaButton,
    hasEmbeds,
    hasPopupPlugin,
    hasTopToPagePlugin,
    hasTickerPlugin,
    hasPostCardsFlip,
    modules,
    includedModulesCount,
    strippedModulesCount,
    estimatedSavedBytes,
    estimatedTotalOptionalBytes,
    estimatedSavingsPct,
  };
}
