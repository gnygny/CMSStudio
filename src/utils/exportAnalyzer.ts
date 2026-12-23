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
  hasSearchFeature: boolean;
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
  hasSplitButton: boolean;
  hasFloatingButtons: boolean;
  hasExpandableCard: boolean;
  hasBubbleAnimation: boolean;
  hasLottie: boolean;
  hasIconShowcase: boolean;
  hasAnnouncementBar: boolean;
  hasCountdown: boolean;
  hasMetricCard: boolean;
  hasImageCompare: boolean;
  hasCardStack: boolean;
  hasVideoHero: boolean;
  hasFullscreenMedia: boolean;
  hasThreeJsScene: boolean;
  hasAudioReader: boolean;
  hasImgAutoParallax: boolean;
  hasFullWidthMedia: boolean;
  hasMegaMenuMorph: boolean;
  hasCustomPointer: boolean;
  hasMainMenu: boolean;
  hasAnimatedGradient: boolean;
  hasVideoStories: boolean;
  hasCarousel3d: boolean;
  hasKineticText: boolean;
  hasP5js: boolean;
  hasVfxImageEffects: boolean;
  hasVinylPlayer: boolean;
  hasMusicAnimator: boolean;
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
    vfxImage: boolean;
    ctaRipple: boolean;
    imgAutoParallax: boolean;
    fullWidthMedia: boolean;
    animatedGradient: boolean;
    kineticBackgroundGenerator: boolean;
  }
) {
  if (!Array.isArray(blocks)) return;
  for (const b of blocks) {
    if (!b || !b.type) continue;
    acc.add(b.type);
    if (b.data?.blockFrame?.enabled) flags.resizable = true;
    if (b.data?.fullWidth && (b.type === 'image' || b.type === 'media')) {
      flags.fullWidthMedia = true;
    }
    if (b.type === 'background') {
      const v = b.data?.backgroundBlock?.variant;
      if (
        b.data?.backgroundBlock?.fullWidth ||
        b.data?.backgroundBlock?.animatedGradient?.enabled ||
        v === 'grain-gradient' ||
        v === 'glass' ||
        v === 'smoke' ||
        v === 'swirl' ||
        v === 'waves' ||
        v === 'layer-linear' ||
        v === 'mesh-gradient'
      ) {
        flags.animatedGradient = true;
      }
    }
    if (
      b.type === 'kinetic_text' &&
      b.data?.kineticText?.useBackgroundGenerator &&
      !b.data?.kineticText?.transparentBackground
    ) {
      flags.kineticBackgroundGenerator = true;
      const v = b.data.kineticText.backgroundGenerator?.variant;
      if (
        b.data.kineticText.backgroundGenerator?.animatedGradient?.enabled ||
        v === 'grain-gradient' ||
        v === 'glass' ||
        v === 'smoke' ||
        v === 'swirl' ||
        v === 'waves' ||
        v === 'layer-linear' ||
        v === 'mesh-gradient'
      ) {
        flags.animatedGradient = true;
      }
    }
    if (b.type === 'grid_mosaic' && b.data?.mosaicDraggableMasonry) {
      flags.packeryMasonry = true;
    }
    if (b.type === 'image' && b.data?.pixelAnimation?.enabled) {
      flags.pixelImage = true;
    }
    if (b.type === 'image' && b.data?.chromaticEffect?.enabled) {
      flags.chromaticImage = true;
    }
    if (b.type === 'image' && b.data?.vfxEffect?.enabled) {
      flags.vfxImage = true;
    }
    if (b.type === 'image' && b.data?.autoParallax?.enabled) {
      flags.imgAutoParallax = true;
    }
    if (b.type === 'cta_button' && b.data?.ctaButton?.rippleEffect) {
      flags.ctaRipple = true;
    }
    if (b.type === 'layout_grid') {
      if (b.data?.layoutGrid?.columns) {
        for (const col of b.data.layoutGrid.columns) {
          collectBlocksRecursive(col.blocks, acc, flags);
        }
      }
      const legacyCells = (b.data?.layoutGrid as { cells?: Array<{ blocks?: ContentBlock[] }> } | undefined)?.cells;
      if (Array.isArray(legacyCells)) {
        for (const cell of legacyCells) {
          collectBlocksRecursive(cell.blocks, acc, flags);
        }
      }
    }
    const bgNestedBlocks = (b.data?.backgroundBlock as { blocks?: ContentBlock[] } | undefined)?.blocks;
    if (b.type === 'background' && Array.isArray(bgNestedBlocks)) {
      collectBlocksRecursive(bgNestedBlocks, acc, flags);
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
    if (b.type === 'fullscreen_media' && b.data?.fullscreenMedia?.blocks) {
      collectBlocksRecursive(b.data.fullscreenMedia.blocks, acc, flags);
    }
  }
}

export function analyzeExportFeatures(state: CmsStateBundle): ExportFeatureManifest {
  const plugins = state.plugins || [];
  const enabledSet = new Set(plugins.filter((p) => p.enabled).map((p) => p.id));
  const enabledPluginIds = plugins.filter((p) => p.enabled).map((p) => p.id);
  const disabledPluginIds = plugins.filter((p) => !p.enabled).map((p) => p.id);

  const publishedPosts = (state.posts || []).filter((p) => p.status === 'published' && !p.hidden);
  const publishedPages = (state.pages || []).filter((p) => p.status === 'published' && !p.hidden);
  const allPublished = [...publishedPosts, ...publishedPages];

  const blockSet = new Set<ContentBlockType>();
  const flags = {
    resizable: false,
    packeryMasonry: false,
    pixelImage: false,
    chromaticImage: false,
    vfxImage: false,
    ctaRipple: false,
    imgAutoParallax: false,
    fullWidthMedia: false,
    animatedGradient: false,
    kineticBackgroundGenerator: false,
  };
  for (const entry of allPublished) {
    if (entry.editorMode === 'blocks') {
      collectBlocksRecursive(entry.blocks, blockSet, flags);
    }
  }

  const activeTheme = (state.themes || []).find((t) => t.id === state.cmsSettings?.activeThemeId) || state.themes?.[0];
  const scrollFx = activeTheme?.scrollEffects;
  const hasScrollProgressBar = Boolean(
    state.siteSettings?.scrollProgressEnabled ?? scrollFx?.progressBar
  );
  const hasScrollReveal = Boolean(scrollFx?.enabled !== false);
  const hasCaptcha = allPublished.some((e) => Boolean(e.captcha?.enabled));
  const hasPublishedStore = !state.siteSettings?.storeHidden && (state.products || []).some((p) => p.active);
  const hasSearchFeature = state.siteSettings?.searchEnabled !== false;

  const hasPopupPlugin = enabledSet.has(POPUP_PLUGIN_ID);
  const hasTopToPagePlugin = enabledSet.has(TOP_TO_PAGE_PLUGIN_ID);
  const hasTickerPlugin = enabledSet.has(TICKER_PLUGIN_ID);

  const hasMusicPlayer = blockSet.has('music_player');
  const hasAssetTicker = blockSet.has('asset_ticker');
  const hasStockTicker = blockSet.has('stock_ticker');
  const hasPixelImage = flags.pixelImage;
  const hasChromaticImage = flags.chromaticImage;
  const hasBackgroundBlock = blockSet.has('background') || flags.kineticBackgroundGenerator;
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

  const hasSplitButton = blockSet.has('split_button');
  const hasFloatingButtons = blockSet.has('floating_buttons');
  const hasExpandableCard = blockSet.has('expandable_card');
  const hasBubbleAnimation = blockSet.has('bubble_animation');
  const hasLottie = blockSet.has('lottie');
  const hasIconShowcase = blockSet.has('icon_showcase');
  const hasAnnouncementBar = blockSet.has('announcement_bar');
  const hasCountdown = blockSet.has('countdown');
  const hasMetricCard = blockSet.has('metric_card');
  const hasImageCompare = blockSet.has('image_compare');
  const hasCardStack =
    blockSet.has('card_stack') ||
    state.siteSettings?.homepagePostDisplay === 'card-stack-roller';
  const hasVideoHero = blockSet.has('video_hero');
  const hasFullscreenMedia = blockSet.has('fullscreen_media');
  const hasThreeJsScene = blockSet.has('threejs_scene');
  const hasAudioReader = blockSet.has('audio_reader');
  const hasImgAutoParallax =
    flags.imgAutoParallax || Boolean(activeTheme?.postCardDesign?.autoParallax?.enabled);
  const hasFullWidthMedia = flags.fullWidthMedia;
  const hasMegaMenuMorph = (state.menus || []).some(
    (m) =>
      m.position === 'header' &&
      m.subMenuStyle !== 'dropdown' &&
      (m.items || []).some((it) => Array.isArray(it.children) && it.children.length > 0)
  );
  const hasCustomPointer = Boolean(state.siteSettings?.customPointer?.enabled);
  const hasMainMenu =
    blockSet.has('main_menu') || state.siteSettings?.topMenuStyle === 'radix-reka';
  const hasAnimatedGradient =
    flags.animatedGradient ||
    (state.animations || []).some((a) => Boolean(a.animatedBackground?.enabled));
  const hasVideoStories = blockSet.has('video_stories');
  const hasCarousel3d = blockSet.has('carousel_3d');
  const hasKineticText = blockSet.has('kinetic_text');
  const hasP5js = blockSet.has('p5js');
  const hasVfxImageEffects = flags.vfxImage;
  const hasVinylPlayer = blockSet.has('vinyl_player');
  const hasMusicAnimator = blockSet.has('music_animator');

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
      label: 'Unique-IP Poll Engine (20 Designs)',
      kind: 'block',
      included: hasPollBlock,
      reason: hasPollBlock ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 3400,
      estimatedJsBytes: 3250,
    },
    {
      id: 'mod-stock-ticker',
      label: 'Customizable Stock Ticker (20 Themes)',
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
    {
      id: 'mod-split-button',
      label: 'Split Action Button & Dropdown Menu',
      kind: 'block',
      included: hasSplitButton,
      reason: hasSplitButton ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1180,
      estimatedJsBytes: 740,
    },
    {
      id: 'mod-floating-buttons',
      label: 'Floating Action Button Dock',
      kind: 'block',
      included: hasFloatingButtons,
      reason: hasFloatingButtons ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1340,
      estimatedJsBytes: 620,
    },
    {
      id: 'mod-expandable-card',
      label: 'Expandable Detail Card',
      kind: 'block',
      included: hasExpandableCard,
      reason: hasExpandableCard ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1480,
      estimatedJsBytes: 860,
    },
    {
      id: 'mod-bubble-animation',
      label: 'Floating Pets Animation',
      kind: 'block',
      included: hasBubbleAnimation,
      reason: hasBubbleAnimation ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1750,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-lottie',
      label: 'Lottie / dotLottie Motion Player',
      kind: 'block',
      included: hasLottie,
      reason: hasLottie ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 820,
      estimatedJsBytes: 2450,
    },
    {
      id: 'mod-icon-showcase',
      label: 'Customizable SVG Icon Showcase',
      kind: 'block',
      included: hasIconShowcase,
      reason: hasIconShowcase ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 980,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-announcement-bar',
      label: 'Dismissible Announcement Bar',
      kind: 'block',
      included: hasAnnouncementBar,
      reason: hasAnnouncementBar ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1120,
      estimatedJsBytes: 540,
    },
    {
      id: 'mod-countdown',
      label: 'Live Countdown Timer Block',
      kind: 'block',
      included: hasCountdown,
      reason: hasCountdown ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1360,
      estimatedJsBytes: 1180,
    },
    {
      id: 'mod-metric-card',
      label: 'KPI Metric Card & Sparkline',
      kind: 'block',
      included: hasMetricCard,
      reason: hasMetricCard ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1290,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-image-compare',
      label: 'Before / After Image Compare Slider',
      kind: 'block',
      included: hasImageCompare,
      reason: hasImageCompare ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1240,
      estimatedJsBytes: 1120,
    },
    {
      id: 'mod-card-stack',
      label: 'Interactive Card Stack & Roller Post Deck',
      kind: 'block',
      included: hasCardStack,
      reason: hasCardStack
        ? 'Used in published content or Homepage Card Stack Roller'
        : 'Not used in published entries — omitted',
      estimatedCssBytes: 2150,
      estimatedJsBytes: 2350,
    },
    {
      id: 'mod-video-hero',
      label: 'Video Hero (Transitions & Animated Text)',
      kind: 'block',
      included: hasVideoHero,
      reason: hasVideoHero ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 2450,
      estimatedJsBytes: 1450,
    },
    {
      id: 'mod-fullscreen-media',
      label: 'Fullscreen Media Background (Video / Photo + Transparency)',
      kind: 'block',
      included: hasFullscreenMedia,
      reason: hasFullscreenMedia
        ? 'Used in published content'
        : 'Not used in published entries — omitted',
      estimatedCssBytes: 1480,
      estimatedJsBytes: 420,
    },
    {
      id: 'mod-threejs-scene',
      label: 'Three.js Embedded 3D Scene Runtime',
      kind: 'block',
      included: hasThreeJsScene,
      reason: hasThreeJsScene
        ? 'Used in published content (self-hosted three.module.js + three.core.js)'
        : 'Not used in published entries — omitted',
      estimatedCssBytes: 1120,
      estimatedJsBytes: 12800,
    },
    {
      id: 'mod-audio-reader',
      label: 'Audio Reader Waveform Player (wavesurfer.js)',
      kind: 'block',
      included: hasAudioReader,
      reason: hasAudioReader
        ? 'Used in published content (self-hosted wavesurfer.esm.js + audio-readers.js)'
        : 'Not used in published entries — omitted',
      estimatedCssBytes: 1850,
      estimatedJsBytes: 56000,
    },
    {
      id: 'mod-img-auto-parallax',
      label: 'Auto-Parallax Image Depth (img-auto-parallax)',
      kind: 'feature',
      included: hasImgAutoParallax,
      reason: hasImgAutoParallax
        ? 'Enabled on Picture block or Post Card'
        : 'Not enabled on published images or Post Cards — omitted',
      estimatedCssBytes: 420,
      estimatedJsBytes: 5600,
    },
    {
      id: 'mod-fullwidth-media',
      label: 'Full-Width Edge-to-Edge Picture & Video Layout',
      kind: 'feature',
      included: hasFullWidthMedia,
      reason: hasFullWidthMedia
        ? 'Enabled on published Picture or Video block'
        : 'No published Picture/Video uses Full Width — omitted',
      estimatedCssBytes: 360,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-mega-menu-morph',
      label: 'Mega-Menu Morph Navigation Engine',
      kind: 'feature',
      included: hasMegaMenuMorph,
      reason: hasMegaMenuMorph
        ? 'Active on header sub-menu navigation'
        : 'No header sub-menus use Mega-Menu Morph — omitted',
      estimatedCssBytes: 2180,
      estimatedJsBytes: 1640,
    },
    {
      id: 'mod-custom-pointer',
      label: 'Global Custom Pointer, Trail & 20-Effect Particle Engine',
      kind: 'feature',
      included: hasCustomPointer,
      reason: hasCustomPointer
        ? `Enabled globally (${state.siteSettings?.customPointer?.shape || 'arrow'}, ${state.siteSettings?.customPointer?.particles?.effect || 'none'})`
        : 'Disabled in Global Custom Pointer settings — CSS & JS omitted',
      estimatedCssBytes: 760,
      estimatedJsBytes: 6400,
    },
    {
      id: 'mod-main-menu',
      label: 'Radix Navigation/Dropdown & Reka Mobile Drawer Menu',
      kind: 'block',
      included: hasMainMenu,
      reason: hasMainMenu
        ? 'Active on CMS Top Menu or Main Menu block'
        : 'Not used in published entries or Top Menu — omitted',
      estimatedCssBytes: 3100,
      estimatedJsBytes: 2900,
    },
    {
      id: 'mod-animated-gradient',
      label: 'Animated Gradient & Mesh Generator (7 Modes + Full Width)',
      kind: 'feature',
      included: hasAnimatedGradient,
      reason: hasAnimatedGradient
        ? 'Active on Background block or Animator stage'
        : 'Not used in published entries — omitted',
      estimatedCssBytes: 2800,
      estimatedJsBytes: 0,
    },
    {
      id: 'mod-video-stories',
      label: 'Swipeable Video Stories (Instagram Progress & Audio-Only)',
      kind: 'block',
      included: hasVideoStories,
      reason: hasVideoStories ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 1850,
      estimatedJsBytes: 2450,
    },
    {
      id: 'mod-carousel-3d',
      label: '3D Perspective Rotative Carousel & Fullscreen Lightbox',
      kind: 'block',
      included: hasCarousel3d,
      reason: hasCarousel3d ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 2350,
      estimatedJsBytes: 3200,
    },
    {
      id: 'mod-kinetic-text',
      label: 'Kinetic Text Animation (36 Specimen Effects & Timeline)',
      kind: 'block',
      included: hasKineticText,
      reason: hasKineticText ? 'Used in published content' : 'Not used in published entries — omitted',
      estimatedCssBytes: 2150,
      estimatedJsBytes: 6850,
    },
    {
      id: 'mod-p5js',
      label: 'p5.js Creative Coding Sandbox (Self-Hosted)',
      kind: 'block',
      included: hasP5js,
      reason: hasP5js
        ? 'Used in published content (bundles self-hosted p5.min.js + sketch files)'
        : 'Not used in published entries — omitted',
      estimatedCssBytes: 1120,
      estimatedJsBytes: 1450,
    },
    {
      id: 'mod-vfx-image',
      label: 'VFX-JS Image Display Effects (20 Shaders)',
      kind: 'feature',
      included: hasVfxImageEffects,
      reason: hasVfxImageEffects
        ? 'Enabled on published Image block'
        : 'No published image uses VFX-JS effects — omitted',
      estimatedCssBytes: 420,
      estimatedJsBytes: 6400,
    },
    {
      id: 'mod-vinyl-player',
      label: 'Vinyl Atelier Music Player (Animated Disc, Rise-Up Covers & Magnetic Rail)',
      kind: 'block',
      included: hasVinylPlayer,
      reason: hasVinylPlayer
        ? 'Used in published content'
        : 'Not used in published entries — omitted',
      estimatedCssBytes: 6400,
      estimatedJsBytes: 5800,
    },
    {
      id: 'mod-music-animator',
      label: 'Music Animator (45 Zero-Text Reactive Visualizations & Timeline)',
      kind: 'block',
      included: hasMusicAnimator,
      reason: hasMusicAnimator
        ? 'Used in published content (bundles assets/music-animator.js)'
        : 'Not used in published entries — omitted',
      estimatedCssBytes: 2800,
      estimatedJsBytes: 24000,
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
    hasSearchFeature,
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
    hasSplitButton,
    hasFloatingButtons,
    hasExpandableCard,
    hasBubbleAnimation,
    hasLottie,
    hasIconShowcase,
    hasAnnouncementBar,
    hasCountdown,
    hasMetricCard,
    hasImageCompare,
    hasCardStack,
    hasVideoHero,
    hasFullscreenMedia,
    hasThreeJsScene,
    hasAudioReader,
    hasImgAutoParallax,
    hasFullWidthMedia,
    hasMegaMenuMorph,
    hasCustomPointer,
    hasMainMenu,
    hasAnimatedGradient,
    hasVideoStories,
    hasCarousel3d,
    hasKineticText,
    hasP5js,
    hasVfxImageEffects,
    hasVinylPlayer,
    hasMusicAnimator,
    modules,
    includedModulesCount,
    strippedModulesCount,
    estimatedSavedBytes,
    estimatedTotalOptionalBytes,
    estimatedSavingsPct,
  };
}

export interface DeepExportSectionReport {
  id: string;
  title: string;
  summary: string;
  itemCount: number;
  details: string[];
  status: 'ready' | 'attention';
}

export interface DeepExportPluginReport {
  id: string;
  name: string;
  version: string;
  category: string;
  enabled: boolean;
  published: boolean;
  usageDetail: string;
}

export interface DeepExportAudit {
  manifest: ExportFeatureManifest;
  publishedPostsCount: number;
  draftPostsCount: number;
  publishedPagesCount: number;
  draftPagesCount: number;
  totalBlocksCount: number;
  nestedBlocksCount: number;
  blockTypeCounts: Record<string, number>;
  enabledPlugins: DeepExportPluginReport[];
  sections: DeepExportSectionReport[];
  preflightNotes: string[];
  estimatedHtmlFilesCount: number;
  estimatedActiveBundleBytes: number;
}

function countBlocksDeep(
  blocks: ContentBlock[] | undefined,
  counts: Record<string, number>,
  totals: { total: number; nested: number },
  depth = 0
): void {
  if (!Array.isArray(blocks)) return;
  for (const b of blocks) {
    if (!b || !b.type) continue;
    totals.total += 1;
    if (depth > 0) totals.nested += 1;
    counts[b.type] = (counts[b.type] || 0) + 1;
    if (b.type === 'layout_grid') {
      if (b.data?.layoutGrid?.columns) {
        for (const col of b.data.layoutGrid.columns) {
          countBlocksDeep(col.blocks, counts, totals, depth + 1);
        }
      }
      const legacyCells = (b.data?.layoutGrid as { cells?: Array<{ blocks?: ContentBlock[] }> } | undefined)?.cells;
      if (Array.isArray(legacyCells)) {
        for (const cell of legacyCells) {
          countBlocksDeep(cell.blocks, counts, totals, depth + 1);
        }
      }
    }
    const bgNestedBlocks = (b.data?.backgroundBlock as { blocks?: ContentBlock[] } | undefined)?.blocks;
    if (b.type === 'background' && Array.isArray(bgNestedBlocks)) {
      countBlocksDeep(bgNestedBlocks, counts, totals, depth + 1);
    }
    if (b.type === 'resizable_box' && b.data?.resizableBox?.blocks) {
      countBlocksDeep(b.data.resizableBox.blocks, counts, totals, depth + 1);
    }
    if (b.type === 'tabs' && b.data?.tabsBlock?.tabs) {
      for (const tab of b.data.tabsBlock.tabs) {
        countBlocksDeep(tab.blocks, counts, totals, depth + 1);
      }
    }
    if (b.type === 'fullscreen_media' && b.data?.fullscreenMedia?.blocks) {
      countBlocksDeep(b.data.fullscreenMedia.blocks, counts, totals, depth + 1);
    }
  }
}

export function analyzeDeepVaultExport(state: CmsStateBundle): DeepExportAudit {
  const manifest = analyzeExportFeatures(state);
  const posts = state.posts || [];
  const pages = state.pages || [];
  const storeHidden = Boolean(state.siteSettings?.storeHidden);
  const searchEnabled = state.siteSettings?.searchEnabled !== false;
  const publishedPosts = posts.filter((p) => p.status === 'published' && !p.hidden);
  const hiddenPostsCount = posts.filter((p) => p.hidden).length;
  const draftPosts = posts.filter((p) => p.status !== 'published' || p.hidden);
  const publishedPages = pages.filter((p) => p.status === 'published' && !p.hidden);
  const hiddenPagesCount = pages.filter((p) => p.hidden).length;
  const draftPages = pages.filter((p) => p.status !== 'published' || p.hidden);

  const blockTypeCounts: Record<string, number> = {};
  const totals = { total: 0, nested: 0 };
  for (const entry of [...publishedPosts, ...publishedPages]) {
    if (entry.editorMode === 'blocks') {
      countBlocksDeep(entry.blocks, blockTypeCounts, totals, 0);
    }
  }

  const pluginUsageMap: Record<string, string> = {
    'plg-static-search': searchEnabled
      ? 'Publishes search.html & compressed search-index.json'
      : 'Search disabled in Site Settings — search.html & index omitted',
    'plg-plyr-engine':
      blockTypeCounts.media > 0
        ? `Used by ${blockTypeCounts.media} Plyr audio/video block(s)`
        : 'Enabled — ready for HTML5 audio/video playback',
    'plg-core-lightbox':
      manifest.hasGalleryLightbox
        ? 'Active on published image & gallery blocks'
        : 'Enabled — zero-dependency lightbox engine published',
    'plg-flex-gallery':
      blockTypeCounts.flex_gallery > 0
        ? `Used by ${blockTypeCounts.flex_gallery} Flex Gallery block(s)`
        : 'Enabled — accordion gallery CSS/JS published when referenced',
    'plg-grid-mosaic':
      blockTypeCounts.grid_mosaic > 0
        ? `Used by ${blockTypeCounts.grid_mosaic} Grid Mosaic block(s)`
        : 'Enabled — responsive mosaic grid ready',
    'plg-timeline':
      (blockTypeCounts.timeline || 0) + (blockTypeCounts.visual_timeline || 0) > 0
        ? `Used by ${(blockTypeCounts.timeline || 0) + (blockTypeCounts.visual_timeline || 0)} Timeline block(s)`
        : 'Enabled — chronological timeline block ready',
    'plg-osm-map':
      blockTypeCounts.map > 0
        ? `Used by ${blockTypeCounts.map} OpenStreetMap embed(s)`
        : 'Enabled — zero-key map embed ready',
    'plg-charts':
      blockTypeCounts.charts > 0
        ? `Used by ${blockTypeCounts.charts} Chart / World Map block(s)`
        : 'Enabled — SVG charts & Natural Earth map ready',
    'plg-rss-resizer': `Publishes rss.xml (${state.siteSettings?.rssImageWidth || 800}×${state.siteSettings?.rssImageHeight || 450} hero enclosures) & feed.json`,
    'plg-paypal-paywall':
      publishedPosts.some((p) => p.paywall?.enabled)
        ? `Active on ${publishedPosts.filter((p) => p.paywall?.enabled).length} gated post(s)`
        : 'Enabled — ready for paywalled posts',
    'plg-gdpr-shield': 'Publishes strict CSP headers, zero cookies, and referrer sanitization',
    [POPUP_PLUGIN_ID]: 'Published globally into matching HTML5 pages (CSS + JS controller)',
    [TOP_TO_PAGE_PLUGIN_ID]: 'Published globally as floating scroll-to-top button',
    [TICKER_PLUGIN_ID]: 'Published globally as scrolling news ticker with auto-hide',
  };

  const enabledPlugins: DeepExportPluginReport[] = (state.plugins || [])
    .filter((p) => p.enabled)
    .map((p) => ({
      id: p.id,
      name: p.name,
      version: p.version,
      category: p.category,
      enabled: true,
      published: true,
      usageDetail: pluginUsageMap[p.id] || 'Enabled plugin published in static build',
    }));

  const activeTheme =
    (state.themes || []).find((t) => t.id === state.cmsSettings?.activeThemeId) || state.themes?.[0];
  const activeProducts = (state.products || []).filter((p) => p.active);
  const digitalProducts = activeProducts.filter((p) => p.isDigital);
  const enabledGateways: string[] = [];
  if (state.paymentGateways?.stripe?.enabled) enabledGateways.push('Stripe');
  if (state.paymentGateways?.paypal?.enabled) enabledGateways.push('PayPal');
  if (state.paymentGateways?.shopify?.enabled) enabledGateways.push('Shopify Checkout');
  if (state.paymentGateways?.applePay?.enabled) enabledGateways.push('Apple Pay');
  if (state.paymentGateways?.googlePay?.enabled) enabledGateways.push('Google Pay');

  const homePage = publishedPages.find((p) => p.slug === 'index');
  const page404 = publishedPages.find((p) => p.is404);
  const customHeadLines = (state.siteSettings?.customHeadHtml || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean).length;

  const sections: DeepExportSectionReport[] = [
    {
      id: 'sec-posts',
      title: 'Posts & Editorial Articles',
      summary: `${publishedPosts.length} published · ${draftPosts.length} unpublished`,
      itemCount: publishedPosts.length,
      details: [
        `${publishedPosts.filter((p) => p.editorMode === 'blocks').length} Block Editor · ${publishedPosts.filter((p) => p.editorMode === 'wysiwyg').length} Code · ${publishedPosts.filter((p) => p.editorMode === 'markdown').length} Markdown`,
        `${publishedPosts.filter((p) => p.heroParallax?.enabled).length} Hero Parallax · ${publishedPosts.filter((p) => p.captcha?.enabled).length} CAPTCHA · ${publishedPosts.filter((p) => p.paywall?.enabled).length} Paywall`,
      ],
      status: publishedPosts.length > 0 ? 'ready' : 'attention',
    },
    {
      id: 'sec-pages',
      title: 'Pages, Navigation & Aliases',
      summary: `${publishedPages.length} published page(s) · ${(state.aliases || []).length} 301 redirect(s)`,
      itemCount: publishedPages.length,
      details: [
        `Homepage (index): ${homePage ? `"${homePage.title}"` : 'Auto-generated feed'} · 404 Page: ${page404 ? 'Custom' : 'Default'}`,
        `${(state.menus || []).length} menu(s) · ${(state.categories || []).length} categories · ${(state.tags || []).length} tags`,
      ],
      status: 'ready',
    },
    {
      id: 'sec-blocks',
      title: 'Content Blocks & Nested Layouts',
      summary: `${totals.total} block(s) across ${Object.keys(blockTypeCounts).length} type(s)`,
      itemCount: totals.total,
      details: [
        totals.nested > 0
          ? `${totals.nested} nested block(s) inside Rows/Columns, Resizable Boxes & Tabs`
          : 'All published blocks scanned recursively for minimal CSS/JS emission',
        Object.keys(blockTypeCounts).length > 0
          ? `Types: ${Object.entries(blockTypeCounts)
              .slice(0, 6)
              .map(([k, n]) => `${k} (${n})`)
              .join(', ')}${Object.keys(blockTypeCounts).length > 6 ? ` +${Object.keys(blockTypeCounts).length - 6} more` : ''}`
          : 'No block-editor blocks in published entries yet',
      ],
      status: 'ready',
    },
    {
      id: 'sec-theme',
      title: 'Theme, Typography & Custom Header',
      summary: `${activeTheme?.name || 'Default Theme'} · ${state.cmsSettings?.minifyStaticHtml ? 'Minified HTML5/CSS/JS' : 'Readable HTML5/CSS/JS'}`,
      itemCount: (state.themes || []).length,
      details: [
        `Post Cards: ${activeTheme?.postCardDesign?.preset || 'editorial'} · Scroll Progress: ${manifest.hasScrollProgressBar ? 'Enabled' : 'Off'} · Custom Pointer: ${manifest.hasCustomPointer ? 'Enabled' : 'Off'}`,
        customHeadLines > 0
          ? `Custom <head> HTML: ${customHeadLines} sanitized line(s) injected`
          : 'Custom <head> HTML: None configured',
      ],
      status: 'ready',
    },
    {
      id: 'sec-store',
      title: 'Store, Checkout & Digital Delivery',
      summary: storeHidden
        ? 'Hidden — omitted from exported CMS code'
        : `${activeProducts.length} active product(s) · ${enabledGateways.length} gateway(s)`,
      itemCount: storeHidden ? 0 : activeProducts.length,
      details: storeHidden
        ? [
            'Store visibility is set to Hidden — store.html, store-data.json, and storefront scripts are not emitted.',
            'Public checkout API is locked while the store is hidden.',
          ]
        : [
            `Gateways: ${enabledGateways.length > 0 ? enabledGateways.join(', ') : 'None enabled'}`,
            `${digitalProducts.length} digital download product(s) · ${(state.coupons || []).filter((c) => c.active).length} active coupon(s) · ML-KEM-768 transaction sealing active`,
          ],
      status: 'ready',
    },
    {
      id: 'sec-media',
      title: 'Media Assets, Syndication & Server Configs',
      summary: `${(state.media || []).length} library item(s) · ${(state.galleries || []).length} gallery collection(s)`,
      itemCount: (state.media || []).length,
      details: [
        searchEnabled
          ? 'Generates rss.xml, feed.json, sitemap.xml, robots.txt, and search-index.json'
          : 'Generates rss.xml, feed.json, sitemap.xml, and robots.txt (Search disabled — search-index.json omitted)',
        'Universal server configs: .htaccess, nginx.conf, Caddyfile, web.config, _redirects, vercel.json',
      ],
      status: 'ready',
    },
  ];

  const preflightNotes: string[] = [];
  if (publishedPosts.length === 0 && publishedPages.length === 0) {
    preflightNotes.push('No published posts or pages found yet — publish at least one entry so visitors see content.');
  }
  if (hiddenPostsCount > 0 || hiddenPagesCount > 0) {
    preflightNotes.push(
      `${hiddenPostsCount} post(s) and ${hiddenPagesCount} page(s) are marked Hidden and completely excluded from exported HTML, feeds, menus, and search.`
    );
  }
  if (storeHidden) {
    preflightNotes.push('Store is Hidden — store.html, store-data.json, and checkout scripts are omitted from the static build.');
  }
  if (!searchEnabled) {
    preflightNotes.push('Website Search is disabled — search.html, search-index.json, and search UI are omitted from the build.');
  }
  if (draftPosts.length - hiddenPostsCount > 0) {
    preflightNotes.push(`${draftPosts.length - hiddenPostsCount} post(s) are currently draft or archived and excluded from the public build.`);
  }
  if (manifest.hasPollBlock) {
    preflightNotes.push('Interactive Polls detected — unique-IP voting ledger synced for static + live endpoints.');
  }
  if (totals.nested > 0) {
    preflightNotes.push(`Deep scan detected ${totals.nested} nested block(s) inside layout grids, resizable containers, or tabs — all styles & scripts included.`);
  }

  const nonIndexPublishedPages = publishedPages.filter((p) => p.slug !== 'index' && !p.is404);
  const baseStaticPages = 1 + (storeHidden ? 0 : 1) + (searchEnabled ? 1 : 0);
  const estimatedHtmlFilesCount = baseStaticPages + publishedPosts.length + nonIndexPublishedPages.length + (page404 ? 1 : 0);
  const estimatedActiveBundleBytes = manifest.modules
    .filter((m) => m.included)
    .reduce((sum, m) => sum + m.estimatedCssBytes + m.estimatedJsBytes, 0);

  return {
    manifest,
    publishedPostsCount: publishedPosts.length,
    draftPostsCount: draftPosts.length,
    publishedPagesCount: publishedPages.length,
    draftPagesCount: draftPages.length,
    totalBlocksCount: totals.total,
    nestedBlocksCount: totals.nested,
    blockTypeCounts,
    enabledPlugins,
    sections,
    preflightNotes,
    estimatedHtmlFilesCount,
    estimatedActiveBundleBytes,
  };
}

