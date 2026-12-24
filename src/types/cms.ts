export type EntryStatus = 'published' | 'draft' | 'scheduled' | 'archived';
export type EditorMode = 'blocks' | 'wysiwyg' | 'markdown';

export type ContentBlockType =
  | 'heading'
  | 'paragraph'
  | 'image'
  | 'gallery'
  | 'flex_gallery'
  | 'grid_mosaic'
  | 'timeline'
  | 'visual_timeline'
  | 'map'
  | 'charts'
  | 'music_player'
  | 'media'
  | 'quote'
  | 'code'
  | 'callout'
  | 'array_list'
  | 'animation'
  | 'custom_file'
  | 'hr_separator'
  | 'responsive_embed'
  | 'social_embed'
  | 'cta_button'
  | 'share_buttons'
  | 'qr_code'
  | 'layout_grid'
  | 'resizable_box'
  | 'asset_ticker'
  | 'stock_ticker'
  | 'flickity_slider'
  | 'infinite_scroll'
  | 'tabs'
  | 'poll'
  | 'background'
  | 'lamp_effect'
  | 'pin_3d'
  | 'disintegrating_gallery'
  | 'split_button'
  | 'floating_buttons'
  | 'expandable_card'
  | 'bubble_animation'
  | 'lottie'
  | 'icon_showcase'
  | 'announcement_bar'
  | 'countdown'
  | 'metric_card'
  | 'image_compare'
  | 'card_stack'
  | 'video_hero'
  | 'fullscreen_media'
  | 'threejs_scene'
  | 'audio_reader'
  | 'main_menu'
  | 'video_stories'
  | 'carousel_3d'
  | 'kinetic_text'
  | 'p5js'
  | 'vinyl_player'
  | 'music_animator';

export interface FlexGallerySlide {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  alt: string;
  accentColor?: string;
}

export interface TimelineItem {
  id: string;
  date: string;
  title: string;
  subtitle?: string;
  description: string;
  imageUrl?: string;
  badge?: string;
}

export type VisualTimelineLayout =
  | 'alternating'
  | 'horizontal-cards'
  | 'vertical-showcase'
  | 'compact-roadmap';

export interface VisualTimelineItem {
  id: string;
  date: string;
  title: string;
  subtitle?: string;
  description: string;
  imageUrl?: string;
  badge?: string;
  accentColor?: string;
  highlight?: boolean;
  linkUrl?: string;
  linkLabel?: string;
}

export interface MosaicTile {
  id: string;
  url: string;
  alt: string;
  caption?: string;
  colSpan?: 1 | 2 | 3;
  rowSpan?: 1 | 2;
}

export type ChartBlockType =
  | 'area'
  | 'bar'
  | 'bubble'
  | 'doughnut'
  | 'pie'
  | 'line'
  | 'mixed'
  | 'polarArea'
  | 'radar'
  | 'scatter'
  | 'sankey'
  | 'chord'
  | 'worldmap'
  | 'streamgraph'
  | 'brush'
  | 'waffle'
  | 'slope'
  | 'sparkline'
  | 'activity_heatmap'
  | 'ridgeline'
  | 'treemap'
  | 'split_bar'
  | 'sunburst'
  | 'funnel';

export interface SankeyLinkItem {
  id?: string;
  source: string;
  target: string;
  value: number;
  color?: string;
}

export interface ChordNodeItem {
  id?: string;
  label: string;
  color?: string;
}

export interface ChordLinkItem {
  id?: string;
  source: number;
  target: number;
  value: number;
}

export type WorldMapDisplayMode =
  | 'choropleth'
  | 'bubbles'
  | 'both'
  | 'bars'
  | 'heatmap'
  | 'ranked';

export type WorldMapScope = 'world' | 'continent' | 'country';

export type WorldMapContinentId =
  | 'Europe'
  | 'North America'
  | 'South America'
  | 'Asia'
  | 'Africa'
  | 'Middle East'
  | 'Oceania';

export type WorldMapStyleId =
  | 'classic-atlas'
  | 'flat-modern'
  | 'night-radar'
  | 'vintage-parchment'
  | 'blueprint-tech'
  | 'topographic-relief'
  | 'dotted-matrix'
  | 'gold-luxury';

export interface WorldMapDatum {
  id?: string;
  code: string;
  name: string;
  value: number;
  color?: string;
  note?: string;
}

export interface ChartDatasetConfig {
  id: string;
  label: string;
  color: string;
  data: number[];
  points?: Array<{ x: number; y: number; r?: number }>;
  seriesType?: 'bar' | 'line';
}

export interface ChartBlockConfig {
  chartType: ChartBlockType;
  title: string;
  subtitle?: string;
  labels: string[];
  datasets: ChartDatasetConfig[];
  legendPosition: 'top' | 'bottom' | 'left' | 'right' | 'none';
  showGrid: boolean;
  smoothTension: number;
  heightPx: number;
  // Sankey flow data
  sankeyLinks?: SankeyLinkItem[];
  // Chord diagram data
  chordNodes?: ChordNodeItem[];
  chordLinks?: ChordLinkItem[];
  // World Map visualization data
  worldMapData?: WorldMapDatum[];
  worldMapMode?: WorldMapDisplayMode;
  worldMapStyle?: WorldMapStyleId;
  worldMapScope?: WorldMapScope;
  worldMapContinent?: WorldMapContinentId;
  worldMapCountry?: string;
  worldMapShowStats?: boolean;
  worldMapScaleColors?: [string, string];
  worldMapUnit?: string;
  // Enhanced UIArc chart customization options
  chartVariant?: 'default' | 'grouped' | 'stacked' | 'horizontal' | 'diverging';
  barRadiusPx?: number;
  showValues?: boolean;
  centerLabel?: string;
  waffleColumns?: number;
  brushStartPct?: number;
  brushEndPct?: number;
  heatmapWeeks?: number;
  sunburstItems?: Array<{ id?: string; parent: string; label: string; value: number; color?: string }>;
  treemapItems?: Array<{ id?: string; group: string; label: string; value: number; color?: string }>;
  funnelStages?: Array<{ id?: string; label: string; value: number; color?: string }>;
  slopeItems?: Array<{ id?: string; label: string; startValue: number; endValue: number; color?: string }>;
  slopeStartLabel?: string;
  slopeEndLabel?: string;
  heatmapValues?: Array<{ date: string; value: number }>;
}

export interface GallerySlideItem {
  id?: string;
  kind?: 'image' | 'video';
  url: string;
  posterUrl?: string;
  alt: string;
  caption?: string;
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
}

export interface ContentBlock {
  id: string;
  type: ContentBlockType;
  data: {
    text?: string;
    level?: 2 | 3 | 4;
    url?: string;
    alt?: string;
    caption?: string;
    mediaType?: 'audio' | 'video';
    fullWidth?: boolean;
    autoParallax?: ImgAutoParallaxConfig;
    images?: GallerySlideItem[];
    galleryId?: string;
    columns?: 2 | 3 | 4;
    imageEffects?: ImageEffectsConfig;
    scrollEffect?: ScrollEffectType;
    language?: string;
    author?: string;
    items?: Array<{ label: string; value: string }>;
    animationId?: string;
    fileName?: string;
    fileUrl?: string;
    // Flex Gallery block
    flexSlides?: FlexGallerySlide[];
    flexHeightPx?: number;
    // Timeline block
    timelineItems?: TimelineItem[];
    timelineOrientation?: 'vertical' | 'horizontal';
    timelineScrollable?: boolean;
    timelineMaxHeightPx?: number;
    // Visual Timeline block
    visualTimelineTitle?: string;
    visualTimelineSubtitle?: string;
    visualTimelineLayout?: VisualTimelineLayout;
    visualTimelineAccent?: string;
    visualTimelineShowProgress?: boolean;
    visualTimelineItems?: VisualTimelineItem[];
    // CSS Grid Mosaic Gallery block (with optional Packery draggable masonry)
    mosaicTiles?: MosaicTile[];
    mosaicColumns?: 2 | 3 | 4;
    mosaicGapPx?: number;
    mosaicRowHeightPx?: number;
    mosaicDraggableMasonry?: boolean;
    mosaicFullWidth?: boolean;
    mosaicAllowVisitorDrag?: boolean;
    mosaicStampFirst?: boolean;
    mosaicShiftPercent?: number;
    // OpenStreetMap block
    mapLat?: number;
    mapLng?: number;
    mapZoom?: number;
    mapLabel?: string;
    mapHeightPx?: number;
    // Interactive Charts block
    chartConfig?: ChartBlockConfig;
    // Reactive Music Player block
    musicPlayer?: MusicPlayerConfig;
    // HR Separator block
    hrSeparator?: HrSeparatorConfig;
    // Responsive Embed block
    responsiveEmbed?: ResponsiveEmbedConfig;
    // Responsive Social Media Embed block
    socialEmbed?: SocialEmbedConfig;
    // Action / CTA Button block
    ctaButton?: CtaButtonConfig;
    // Sharing Buttons block
    shareButtons?: ShareButtonsConfig;
    // Complex QR Code block
    qrCode?: QrCodeConfig;
    // Adjustable Responsive Rows & Columns Layout block
    layoutGrid?: LayoutGridConfig;
    // Responsive Resizable Wrapper block
    resizableBox?: ResizableBoxConfig;
    // Picture block optional Pixel Image reveal animation
    pixelAnimation?: PixelImageConfig;
    // Picture block optional Chromatic Image effect
    chromaticEffect?: ChromaticImageConfig;
    // Picture block optional VFX-JS shader/visual effect (20 presets)
    vfxEffect?: VfxImageEffectConfig;
    // Bank & Crypto Asset Ticker block
    assetTicker?: AssetTickerConfig;
    // Customizable Stock Ticker marquee block (10 themes)
    stockTicker?: StockTickerConfig;
    // Flickity-style Interactive Slider block
    flickitySlider?: FlickitySliderConfig;
    // Infinite Scroll Post Reader block (with Paywall card replacement)
    infiniteScroll?: InfiniteScrollConfig;
    // Tabbed Content Sections block
    tabsBlock?: TabsBlockConfig;
    // Interactive Poll block (10 designs, unique IP vote)
    pollBlock?: PollBlockConfig;
    // Customizable Background section block (video, shaders, grids, ripple, 20 themes)
    backgroundBlock?: BackgroundBlockConfig;
    // Aceternity-inspired Lamp Effect header block
    lampEffect?: LampEffectConfig;
    // Aceternity-inspired 3D Pin perspective card block
    pin3d?: Pin3dConfig;
    // Aceternity-inspired Disintegrating Gallery block
    disintegratingGallery?: DisintegratingGalleryConfig;
    // UIArc & Interactive Modern Blocks
    splitButton?: SplitButtonConfig;
    floatingButtons?: FloatingButtonsConfig;
    expandableCard?: ExpandableCardConfig;
    bubbleAnimation?: BubbleAnimationConfig;
    lottieBlock?: LottieBlockConfig;
    iconShowcase?: IconShowcaseConfig;
    announcementBar?: AnnouncementBarConfig;
    countdownBlock?: CountdownBlockConfig;
    metricCard?: MetricCardConfig;
    imageCompare?: ImageCompareConfig;
    cardStack?: CardStackConfig;
    videoHero?: VideoHeroConfig;
    fullscreenMedia?: FullscreenMediaConfig;
    threeJsScene?: ThreeJsSceneConfig;
    audioReader?: AudioReaderConfig;
    mainMenu?: MainMenuBlockConfig;
    videoStories?: VideoStoriesConfig;
    carousel3d?: Carousel3dConfig;
    kineticText?: KineticTextConfig;
    p5jsBlock?: P5jsBlockConfig;
    vinylPlayer?: VinylPlayerConfig;
    musicAnimator?: MusicAnimatorConfig;
    // Optional per-block responsive resizable frame settings
    blockFrame?: BlockResizableFrame;
  };
}

export type MainMenuDesktopMode = 'navigation-viewport' | 'dropdown-panels' | 'hybrid';
export type MainMenuSurfaceStyle =
  | 'solid'
  | 'glass'
  | 'dark'
  | 'minimal'
  | 'bordered'
  | 'floating-pill'
  | 'gradient-aurora'
  | 'elevated-card'
  | 'editorial-rule'
  | 'frosted-dock'
  | 'accent-bar'
  | 'translucent-ribbon';
export type MainMenuIndicatorStyle = 'caret' | 'pill' | 'underline' | 'none';
export type MainMenuMobileDrawerSide = 'right' | 'left' | 'top';
export type MainMenuMobileAccordionMode = 'single' | 'multiple';
export type MainMenuSlotPosition = 'left' | 'center' | 'right';
export type MainMenuThemeMode = 'auto' | 'light' | 'dark';

export interface MainMenuSubLink {
  id: string;
  label: string;
  href: string;
  description?: string;
  badge?: string;
  groupHeading?: string;
  separatorBefore?: boolean;
  openInNewTab?: boolean;
  nestedLinks?: Array<{
    id: string;
    label: string;
    href: string;
    openInNewTab?: boolean;
  }>;
}

export interface MainMenuItemConfig {
  id: string;
  label: string;
  href: string;
  kind: 'link' | 'viewport-panel' | 'dropdown';
  openInNewTab?: boolean;
  featuredTitle?: string;
  featuredDescription?: string;
  featuredHref?: string;
  featuredCtaLabel?: string;
  columns?: 1 | 2;
  children?: MainMenuSubLink[];
}

export interface MainMenuBlockConfig {
  brandLabel: string;
  brandHref: string;
  showBrand: boolean;
  brandPosition?: MainMenuSlotPosition;
  menuPosition?: MainMenuSlotPosition;
  themeMode?: MainMenuThemeMode;
  syncFromCmsMenu: boolean;
  cmsMenuId?: string;
  desktopMode: MainMenuDesktopMode;
  surface: MainMenuSurfaceStyle;
  indicatorStyle: MainMenuIndicatorStyle;
  align: 'left' | 'center' | 'between';
  sticky: boolean;
  fullWidth: boolean;
  accentColor: string;
  bgColor: string;
  textColor: string;
  darkBgColor?: string;
  darkTextColor?: string;
  borderRadiusPx: number;
  viewportWidthPx: number;
  mobileBreakpointPx: number;
  mobileDrawerSide: MainMenuMobileDrawerSide;
  mobileAccordionMode: MainMenuMobileAccordionMode;
  ctaLabel?: string;
  ctaHref?: string;
  items: MainMenuItemConfig[];
}

export interface P5jsSavedScript {
  id: string;
  name: string;
  description?: string;
  category?: string;
  code: string;
  backgroundColor?: string;
  heightPx?: number;
  createdAt: string;
  updatedAt: string;
}

export interface P5jsBlockConfig {
  title?: string;
  caption?: string;
  presetId?: string;
  libraryScriptId?: string;
  code: string;
  heightPx: number;
  fullWidth: boolean;
  showFullscreenControl: boolean;
  showRestartControl: boolean;
  transparentBackground: boolean;
  backgroundColor: string;
  borderRadiusPx: number;
  autoplay: boolean;
  pauseWhenOffscreen: boolean;
}

export type VfxImageEffectId =
  | 'vfx-glitch'
  | 'vfx-rgb-shift'
  | 'vfx-rgb-glitch'
  | 'vfx-halftone'
  | 'vfx-duotone'
  | 'vfx-sinewave'
  | 'vfx-pixelate'
  | 'vfx-scanline'
  | 'vfx-ascii'
  | 'vfx-bloom'
  | 'vfx-matrix'
  | 'vfx-pixel-sort'
  | 'vfx-jpeg-glitch'
  | 'vfx-voronoi'
  | 'vfx-fluid'
  | 'vfx-rainbow'
  | 'vfx-light-streak'
  | 'vfx-vignette-film'
  | 'vfx-particle-burst'
  | 'vfx-invert-prism';

export interface VfxImageEffectConfig {
  enabled: boolean;
  effectId: VfxImageEffectId;
  intensity: number; // 0 - 100
  speed: number; // 0.1 - 3
  scale: number; // 1 - 100 (tile size / frequency / density)
  angleDeg: number; // 0 - 360
  primaryColor: string;
  secondaryColor: string;
  trigger: 'always' | 'hover' | 'scroll';
  interactivePointer: boolean;
}

export type AnimatedGradientMode =
  | 'grain-gradient'
  | 'glass'
  | 'smoke'
  | 'swirl'
  | 'waves'
  | 'layer-linear'
  | 'mesh-gradient';

export interface MeshGradientPoint {
  id: string;
  x: number; // 0 - 100 (%)
  y: number; // 0 - 100 (%)
  color: string;
  size: number; // 24 - 88 (%)
  opacity: number; // 0.25 - 1
}

export interface AnimatedGradientConfig {
  enabled: boolean;
  mode: AnimatedGradientMode;
  colors: string[]; // 3 - 5 palette colors
  angleDeg: number; // 0 - 360
  speed: number; // 0.2 - 3
  intensity: number; // 10 - 100
  grainAmount: number; // 0 - 100
  glassBlurPx: number; // 4 - 40
  layerCount: number; // 2 - 6
  meshPoints: MeshGradientPoint[];
}

export type VideoStoriesOrientation =
  | 'vertical-9-16'
  | 'portrait-4-5'
  | 'square-1-1'
  | 'horizontal-16-9'
  | 'custom';

export type VideoStoriesTransition =
  | 'slide'
  | 'cube-3d'
  | 'fade'
  | 'zoom-cross'
  | 'flip-card'
  | 'blur-dissolve'
  | 'none';

export interface VideoStoryItem {
  id: string;
  videoUrl: string;
  posterUrl?: string;
  title?: string;
  subtitle?: string;
}

export interface VideoStoriesConfig {
  items: VideoStoryItem[];
  orientation: VideoStoriesOrientation;
  customWidthPx: number;
  customHeightPx: number;
  maxWidthPx: number;
  fullWidth: boolean;
  transition: VideoStoriesTransition;
  transitionDurationMs: number;
  autoplay: boolean;
  loopDeck: boolean;
  autoAdvanceOnEnd: boolean;
  startMuted: boolean;
  initialVolume: number; // 0 - 100
  progressHeightPx: number; // 2 - 8
  progressColor: string;
  progressTrackColor: string;
  borderRadiusPx: number; // 0 - 36
  backgroundColor: string;
  transparentBackground: boolean;
  showTitleOverlay: boolean;
  shadowPreset: 'none' | 'subtle' | 'elevated' | 'glow';
  accentColor: string;
}

export type Carousel3dCurvature = 'concave-arc' | 'convex-coverflow' | 'cylinder-ring';
export type Carousel3dLinkTargetType = 'none' | 'page' | 'post' | 'url';
export type Carousel3dClickAction = 'lightbox-with-link' | 'direct-navigate' | 'lightbox-only';

export interface Carousel3dSlide {
  id: string;
  imageUrl: string;
  title: string;
  subtitle?: string;
  alt: string;
  linkType: Carousel3dLinkTargetType;
  pageId?: string;
  postId?: string;
  customUrl?: string;
  ctaLabel?: string;
}

export interface Carousel3dConfig {
  heading?: string;
  subtitle?: string;
  slides: Carousel3dSlide[];
  curvature: Carousel3dCurvature;
  perspectivePx: number; // 700 - 2200
  curveAngleDeg: number; // 10 - 48
  cardWidthPx: number; // 180 - 420
  cardHeightPx: number; // 200 - 480
  cardGapPx: number; // 12 - 72
  borderRadiusPx: number; // 0 - 32
  heightPx: number; // 320 - 720
  backgroundColor: string;
  transparentBackground: boolean;
  accentColor: string;
  captionColor: string;
  showCaptions: boolean;
  showArrows: boolean;
  showDots: boolean;
  autoRotate: boolean;
  autoRotateIntervalMs: number; // 1800 - 9000
  enableWheel: boolean;
  enableFullscreenLightbox: boolean;
  clickAction: Carousel3dClickAction;
  fullWidth: boolean;
}

export type AudioReaderWidthPreset = 'compact' | 'medium' | 'wide' | 'full' | 'full-bleed';
export type AudioReaderButtonShape = 'circle' | 'rounded' | 'square' | 'pill';
export type AudioReaderButtonSize = 'sm' | 'md' | 'lg';
export type AudioReaderButtonStyle = 'solid' | 'outline' | 'soft' | 'gradient';
export type AudioReaderShadowPreset =
  | 'none'
  | 'subtle'
  | 'medium'
  | 'elevated'
  | 'colored-glow'
  | 'hard-offset';

export type AudioReaderSpectrumStyle =
  | 'squares'
  | 'circles'
  | 'diamonds'
  | 'hexagons'
  | 'pills'
  | 'triangles'
  | 'bars';

export type AudioReaderAvatarGender = 'woman' | 'man';

export interface AudioReaderConfig {
  audioUrl: string;
  title: string;
  subtitle: string;
  showTime: boolean;
  widthPreset: AudioReaderWidthPreset;
  waveformHeightPx: number;
  paddingPx: number;
  borderRadiusPx: number;
  barWidth: number;
  barGap: number;
  barRadius: number;
  cursorWidth: number;
  normalize: boolean;
  backgroundColor: string;
  borderColor: string;
  showBorder: boolean;
  textColor: string;
  waveColor: string;
  progressColor: string;
  cursorColor: string;
  buttonBgColor: string;
  buttonIconColor: string;
  buttonShape: AudioReaderButtonShape;
  buttonSize: AudioReaderButtonSize;
  buttonStyle: AudioReaderButtonStyle;
  buttonPosition: 'left' | 'right';
  shadowPreset: AudioReaderShadowPreset;
  shadowColor: string;
  // Talking person video play button
  talkingAvatarEnabled?: boolean;
  talkingAvatarGender?: AudioReaderAvatarGender;
  talkingAvatarCustomVideoUrl?: string;
  // Customizable animated LED matrix spectrum (squares, circles, diamonds, hexagons, pills, triangles, bars)
  spectrumStyle?: AudioReaderSpectrumStyle;
  spectrumColumns?: number; // 12 - 48
  spectrumRows?: number; // 3 - 10
  spectrumCellGap?: number; // 1 - 8
  spectrumCellRadius?: number; // 0 - 12
  spectrumBaseColor?: string;
  spectrumMidColor?: string;
  spectrumPeakColor?: string;
  spectrumGridColor?: string;
  spectrumShowGrid?: boolean;
  spectrumPeakHold?: boolean;
  spectrumMirror?: boolean;
  spectrumGlow?: boolean;
  spectrumPreset?: string;
}

export type ImgAutoParallaxTrigger = 'auto' | 'hover' | 'scroll' | 'gyro';
export type ImgAutoParallaxZoom = 'auto' | 'fixed' | 'none';
export type ImgAutoParallaxIdle = 'none' | 'sway';

export interface ImgAutoParallaxConfig {
  enabled: boolean;
  strength: number; // 0.01 - 0.30 (default 0.08)
  smoothing: number; // 0 - 500 ms (default 140)
  trigger: ImgAutoParallaxTrigger;
  zoom: ImgAutoParallaxZoom;
  idle: ImgAutoParallaxIdle;
  focusDepth: number; // 0 - 1 (default 0.5)
  focusBlur: number; // 0 - 1 (default 0)
  multiplier: number; // -2 to 2 (default 1)
}

export type FullscreenMediaType = 'video' | 'image';
export type FullscreenMediaBackdropMode = 'section' | 'fixed-page';

export interface FullscreenMediaConfig {
  mediaType: FullscreenMediaType;
  mediaUrl: string;
  posterUrl?: string;
  mediaOpacity: number; // 0.05 - 1
  overlayColor: string;
  overlayOpacity: number; // 0 - 0.95
  backdropMode: FullscreenMediaBackdropMode;
  contentSurfaceColor: string;
  contentSurfaceOpacity: number; // 0 - 0.95
  contentTextColor: string;
  contentMaxWidthPx: number; // 560 - 1400
  contentAlign: 'left' | 'center' | 'right';
  verticalAlign: 'top' | 'center' | 'bottom';
  minHeightVh: number; // 40 - 100
  objectFit: 'cover' | 'contain';
  loop: boolean;
  playbackRate: number; // 0.4 - 2.0
  blocks: ContentBlock[];
}

export type ThreeJsScenePreset =
  | 'architectural-pavilion'
  | 'orbital-orrery'
  | 'kinetic-sculpture'
  | 'crystalline-monolith'
  | 'topographic-waves';

export type ThreeJsLightingPreset = 'studio' | 'sunset' | 'noir' | 'arctic';
export type ThreeJsBgMode = 'solid' | 'gradient' | 'transparent';
export type ThreeJsSceneSourceMode = 'preset' | 'custom';

export interface ThreeJsSceneConfig {
  preset: ThreeJsScenePreset;
  sourceMode?: ThreeJsSceneSourceMode;
  customCode?: string;
  customCodeFilename?: string;
  fullWidth: boolean;
  heightPx: number; // 280 - 860
  bgMode: ThreeJsBgMode;
  bgColor: string;
  bgSecondaryColor: string;
  primaryColor: string;
  accentColor: string;
  metalness: number; // 0 - 1
  roughness: number; // 0.05 - 1
  wireframe: boolean;
  autoRotate: boolean;
  rotateSpeed: number; // 0 - 3
  enableOrbit: boolean;
  enableZoom: boolean;
  cameraFov: number; // 28 - 75
  lightingPreset: ThreeJsLightingPreset;
  fogDensity: number; // 0 - 0.12
  showHudBadge: boolean;
  title: string;
  subtitle: string;
}

// ============================================================================
// UIArc & Interactive Modern Block Types
// ============================================================================

export interface SplitButtonOption {
  id: string;
  label: string;
  description?: string;
  url: string;
  openInNewTab?: boolean;
  icon?: string;
}

export interface SplitButtonConfig {
  primaryLabel: string;
  primaryUrl: string;
  primaryOpenInNewTab: boolean;
  primaryIcon: string;
  selectionMode?: 'navigate' | 'select-primary';
  variant: 'solid' | 'outline' | 'soft' | 'glass';
  size: 'sm' | 'md' | 'lg';
  radius: 'sm' | 'md' | 'lg' | 'full';
  bgColor: string;
  textColor: string;
  accentColor: string;
  align: 'left' | 'center' | 'right';
  options: SplitButtonOption[];
}

export interface FloatingButtonAction {
  id: string;
  label: string;
  url: string;
  openInNewTab?: boolean;
  icon: string;
  color?: string;
}

export interface FloatingButtonsConfig {
  triggerLabel: string;
  triggerIcon: string;
  position: 'bottom-right' | 'bottom-left' | 'inline-center' | 'inline-right';
  direction: 'up' | 'left' | 'right' | 'arc';
  style: 'solid' | 'glass' | 'pill' | 'outline';
  accentColor: string;
  textColor: string;
  defaultOpen: boolean;
  showTooltips: boolean;
  actions: FloatingButtonAction[];
}

export interface ExpandableCardItem {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  icon?: string;
  imageUrl?: string;
  summary: string;
  expandedContent: string;
  ctaLabel?: string;
  ctaUrl?: string;
  ctaOpenInNewTab?: boolean;
  accentColor?: string;
}

export interface ExpandableCardConfig {
  heading?: string;
  layout: 'single' | 'grid-2' | 'grid-3';
  expandMode: 'inline' | 'modal';
  surface: 'clean' | 'tinted' | 'dark' | 'glass';
  accentColor: string;
  radiusPx: number;
  items: ExpandableCardItem[];
}

export interface BubblePlanItem {
  id: string;
  name: string;
  price: string;
  cadence: string;
  description: string;
  features: string[];
  badge?: string;
  ctaLabel: string;
  ctaUrl: string;
  highlighted?: boolean;
  icon?: string;
}

export type BubbleMascotMood = 'idle' | 'wave' | 'think' | 'happy' | 'talk';

export type FloatingPetType = 'bubble' | 'cat' | 'fox' | 'owl' | 'bot' | 'axolotl';

export interface BubbleAnimationConfig {
  // Standalone Floating Pets Animation (6 animated customizable pets — no plans/content)
  petType?: FloatingPetType;
  bubbleSizePx?: number; // 56 - 220
  mood?: BubbleMascotMood;
  sphereColor?: string;
  accentColor?: string;
  eyeColor?: string;
  speed: number; // 0.3 - 3
  pointerFollow?: boolean;
  showEyes?: boolean;
  showCrest?: boolean;
  showShadow?: boolean;
  showSpeechBubble?: boolean;
  speechText?: string;
  speechSide?: 'right' | 'left';
  align?: 'left' | 'center' | 'right';
  bgTransparent?: boolean;
  bgColor: string;
  textColor: string;
  // Optional click-to-play audio from Media Library
  clickAudioEnabled?: boolean;
  clickAudioUrl?: string;
  clickAudioVolume?: number; // 0.1 - 1.0
  // Legacy optional fields kept for backward compatibility with older saved drafts
  heading?: string;
  subtitle?: string;
  bubbleCount?: number;
  minSizePx?: number;
  maxSizePx?: number;
  opacity?: number;
  blurPx?: number;
  interactiveRepel?: boolean;
  bubbleColors?: string[];
  showPricingCards?: boolean;
  plans?: BubblePlanItem[];
}

export type LottiePresetId =
  | 'custom'
  | 'orbit-pulse'
  | 'success-check'
  | 'wave-bars'
  | 'spark-loader'
  | 'morph-cube'
  | 'signal-radar';

export interface LottieBlockConfig {
  sourceMode: 'media' | 'preset' | 'url' | 'json';
  mediaId?: string;
  mediaTitle?: string;
  presetId: LottiePresetId;
  srcUrl: string;
  lottieJson?: string;
  title?: string;
  caption?: string;
  autoplay: boolean;
  loop: boolean;
  boomerang: boolean;
  speed: number; // 0.25 - 3
  trigger: 'always' | 'hover' | 'click' | 'scroll';
  showControls: boolean;
  showPlayButton?: boolean;
  showProgressBar?: boolean;
  widthPx: number;
  heightPx: number;
  bgColor: string;
  accentColor: string;
  align: 'left' | 'center' | 'right';
}

export interface IconShowcaseItem {
  id: string;
  icon: string;
  label: string;
  caption?: string;
  url?: string;
  color?: string;
}

export interface IconShowcaseConfig {
  heading?: string;
  layout: 'single' | 'row' | 'grid-3' | 'grid-4';
  sizePx: number; // 18 - 72
  strokeWidth: number; // 1.25 - 2.75
  shape: 'none' | 'circle' | 'rounded' | 'square' | 'diamond';
  surface: 'soft' | 'solid' | 'outline' | 'glass';
  hoverAnimation: 'none' | 'lift' | 'pulse' | 'spin' | 'bounce';
  accentColor: string;
  align: 'left' | 'center' | 'right';
  items: IconShowcaseItem[];
}

export interface AnnouncementBarConfig {
  badge: string;
  icon: string;
  messages: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  ctaOpenInNewTab?: boolean;
  dismissible: boolean;
  sticky: boolean;
  rotateIntervalSec: number; // 0 = no rotation
  theme: 'gradient' | 'dark' | 'accent' | 'glass' | 'minimal';
  bgColor: string;
  bgGradientTo: string;
  textColor: string;
  radiusPx: number;
}

export interface CountdownBlockConfig {
  heading: string;
  subtitle?: string;
  targetIso: string;
  style: 'flip-cards' | 'minimal-digits' | 'circular-rings' | 'segmented-bar' | 'glass-deck';
  showDays: boolean;
  showHours: boolean;
  showMinutes: boolean;
  showSeconds: boolean;
  completedMessage: string;
  ctaLabel?: string;
  ctaUrl?: string;
  accentColor: string;
  bgColor: string;
  textColor: string;
  icon?: string;
}

export interface MetricCardItem {
  id: string;
  label: string;
  value: string;
  prefix?: string;
  suffix?: string;
  delta: string;
  trend: 'up' | 'down' | 'neutral';
  periodLabel: string;
  icon: string;
  sparkline?: number[];
  progressPct?: number;
  accentColor?: string;
}

export interface MetricCardConfig {
  heading?: string;
  columns: 1 | 2 | 3 | 4;
  theme: 'minimal' | 'bordered' | 'dark' | 'glass' | 'accent-top' | 'split';
  animateCountUp: boolean;
  showSparkline: boolean;
  showProgress: boolean;
  accentColor: string;
  items: MetricCardItem[];
}

export interface ImageCompareConfig {
  beforeUrl: string;
  beforeAlt: string;
  beforeLabel: string;
  afterUrl: string;
  afterAlt: string;
  afterLabel: string;
  orientation: 'horizontal' | 'vertical';
  initialPositionPct: number; // 5 - 95
  interaction: 'drag' | 'hover';
  handleStyle: 'circle-arrows' | 'pill' | 'minimal-line';
  aspectRatio: '16/9' | '4/3' | '3/2' | '1/1';
  accentColor: string;
  showLabels: boolean;
  caption?: string;
  fullWidth?: boolean;
}

export interface CardStackItem {
  id: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  imageUrl?: string;
  badge?: string;
  icon?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  accentColor?: string;
}

export interface CardStackConfig {
  heading?: string;
  sourceMode: 'custom' | 'posts';
  postLimit: number;
  categoryFilter?: string;
  wheelScrollEnabled: boolean;
  dragEnabled: boolean;
  autoPlayMs: number; // 0 = off
  stackDepth: 3 | 4 | 5;
  cardHeightPx: number; // 280 - 540
  showPictures: boolean;
  showArrows: boolean;
  showCounter: boolean;
  accentColor: string;
  surface: 'editorial' | 'dark' | 'glass' | 'minimal';
  cards: CardStackItem[];
}

export type PixelImageGridPreset = '4x6' | '6x4' | '6x6' | '8x3' | '8x8';

export interface PixelImageConfig {
  enabled: boolean;
  gridPreset: PixelImageGridPreset;
  grayscaleAnimation: boolean;
  maxDelayMs: number; // 400 - 2000
  colorRevealMs: number; // 500 - 2400
  triggerOnScroll: boolean;
}

export interface ChromaticImageConfig {
  enabled: boolean;
  intensity: number; // 2 - 24 px RGB channel split
  trigger: 'hover' | 'always' | 'scroll';
  tilt3d: boolean;
  displacementWave: boolean;
  angleDeg: number; // -180 to 180
  glowOnHover: boolean;
}

export type BackgroundBlockVariant =
  | 'video'
  | 'spotlight-shader'
  | 'ribbon-gradient-shader'
  | 'dot-distortion-shader'
  | 'line-gradient-shader'
  | 'vector-grid'
  | 'grid-dots'
  | 'dots-masked'
  | 'vector-dots'
  | 'vector-lines'
  | 'noise-grid'
  | 'ripple-boxes'
  | 'grain-gradient'
  | 'glass'
  | 'smoke'
  | 'swirl'
  | 'waves'
  | 'layer-linear'
  | 'mesh-gradient'
  | 'solid-color'
  | 'blank';

export interface BackgroundBlockConfig {
  variant: BackgroundBlockVariant;
  presetId?: string;
  animated: boolean;
  animationSpeed: number; // 0.25 - 3
  interactive: boolean;
  fullWidth?: boolean;
  baseColor: string;
  primaryColor: string;
  secondaryColor: string;
  tertiaryColor: string;
  patternScale: number; // 12 - 96 px
  patternOpacity: number; // 0.08 - 1
  overlayOpacity: number; // 0 - 0.85
  heightPx: number; // 180 - 820
  borderRadiusPx: number; // 0 - 32
  videoUrl: string;
  videoPosterUrl?: string;
  videoMuted: boolean;
  videoLoop: boolean;
  heading: string;
  subtitle: string;
  ctaLabel?: string;
  ctaUrl?: string;
  textColor: string;
  textAlign: 'left' | 'center' | 'right';
  animatedGradient?: AnimatedGradientConfig;
}

export interface LampEffectConfig {
  heading: string;
  subtitle: string;
  badgeText?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  lampColor: string;
  secondaryGlowColor: string;
  bgColor: string;
  textColor: string;
  beamWidthPct: number; // 35 - 90
  heightPx: number; // 280 - 720
  animateOnScroll: boolean;
  fullWidth?: boolean;
  textAlign: 'left' | 'center' | 'right';
}

export type Pin3dCardTheme = 'obsidian' | 'slate' | 'midnight' | 'emerald' | 'amber' | 'light';

export interface Pin3dConfig {
  pinLabel: string;
  href: string;
  openInNewTab: boolean;
  title: string;
  description: string;
  imageUrl?: string;
  metricLabel?: string;
  metricValue?: string;
  accentColor: string;
  theme: Pin3dCardTheme;
  tiltAngleDeg: number; // 20 - 55
  showPulseRings: boolean;
  align: 'left' | 'center' | 'right';
}

export interface DisintegratingGalleryItem {
  id: string;
  url: string;
  title: string;
  subtitle?: string;
  alt: string;
}

export type DisintegratingGalleryMode = 'edge-dissolve' | 'scroll-strip' | 'click-shatter';

export type DisintegratingParticleStyle =
  | 'dust'
  | 'lights'
  | 'waves'
  | 'sparks'
  | 'shards'
  | 'pixels'
  | 'vortex'
  | 'plasma-rings';

export type DisintegratingTransitionStyle =
  | 'dissolve-burst'
  | 'radial-wave'
  | 'directional-sweep'
  | 'zoom-shatter'
  | 'glitch-slice'
  | 'curtain-vaporize'
  | 'spiral-reassemble'
  | 'light-bloom';

export interface DisintegratingGalleryConfig {
  heading?: string;
  subtitle?: string;
  items: DisintegratingGalleryItem[];
  mode: DisintegratingGalleryMode;
  particleStyle: DisintegratingParticleStyle;
  transitionStyle: DisintegratingTransitionStyle;
  particleSize: number; // 3 - 14
  scatterSpread: number; // 20 - 160
  edgeThresholdPct: number; // 10 - 40
  speed: number; // 0.25 - 3
  direction: 'left' | 'right';
  heightPx: number; // 260 - 620
  cardWidthPx: number; // 200 - 440
  gapPx: number; // 12 - 48
  bgColor: string;
  accentColor: string;
  secondaryColor: string;
  glowIntensity: number; // 0 - 100
  waveFrequency: number; // 1 - 12
  showCaptions: boolean;
  pauseOnHover: boolean;
}

export interface HeroParallaxConfig {
  enabled: boolean;
  intensity: number; // 5 - 50
  direction: 'up' | 'down';
  scale: number; // 1.04 - 1.3
}

export interface BlockResizableFrame {
  enabled: boolean;
  widthPct: number; // 25 - 100
  maxWidthPx?: number;
  minHeightPx?: number;
  align: 'left' | 'center' | 'right';
  interactiveResize: boolean;
}

export type HrSeparatorStyle =
  | 'solid'
  | 'dashed'
  | 'dotted'
  | 'double'
  | 'gradient'
  | 'fade-center'
  | 'ornament'
  | 'wave';

export interface HrSeparatorConfig {
  style: HrSeparatorStyle;
  color: string;
  secondaryColor?: string;
  thicknessPx: number;
  widthPct: number;
  spacingY: number;
  align: 'left' | 'center' | 'right';
  label?: string;
}

export type ResponsiveEmbedAspect = '16/9' | '4/3' | '1/1' | '9/16' | '21/9' | 'custom';

export interface ResponsiveEmbedConfig {
  url: string;
  title: string;
  aspectRatio: ResponsiveEmbedAspect;
  customHeightPx: number;
  maxWidthPx: number;
  rounded: boolean;
  bordered: boolean;
  caption?: string;
}

export type SocialEmbedPlatform =
  | 'youtube'
  | 'vimeo'
  | 'x'
  | 'instagram'
  | 'tiktok'
  | 'linkedin'
  | 'spotify'
  | 'soundcloud'
  | 'mastodon'
  | 'bluesky';

export interface SocialEmbedConfig {
  platform: SocialEmbedPlatform;
  url: string;
  title?: string;
  authorHandle?: string;
  excerpt?: string;
  aspectRatio: ResponsiveEmbedAspect;
  compact: boolean;
  theme: 'auto' | 'light' | 'dark';
}

export type CtaButtonShape = 'pill' | 'rounded' | 'square' | 'chamfer' | 'soft-tab';
export type CtaButtonShadow = 'none' | 'soft' | 'medium' | 'deep' | 'glow' | 'hard-offset';
export type CtaButtonAnimation =
  | 'none'
  | 'lift'
  | 'shimmer'
  | 'pulse'
  | 'bounce'
  | 'slide-arrow'
  | 'press-3d'
  | 'border-beam';

export type CtaButtonIcon =
  | 'none'
  | 'arrow-right'
  | 'arrow-up-right'
  | 'external'
  | 'download'
  | 'sparkles'
  | 'cart'
  | 'play'
  | 'rocket'
  | 'star'
  | 'heart'
  | 'zap'
  | 'shield'
  | 'lock'
  | 'mail'
  | 'calendar'
  | 'bookmark'
  | 'send'
  | 'globe'
  | 'compass'
  | 'gift'
  | 'check-circle'
  | 'file-text'
  | 'phone'
  | (string & {});

export type CtaButtonBorderBeamMode = 'none' | 'simple' | 'double' | 'rainbow';

export interface CtaButtonGradientStop {
  id: string;
  color: string;
  position: number; // 0 - 100
}

export type CtaButtonGradientEffect =
  | 'none'
  | 'reverse'
  | 'fluid'
  | 'wave'
  | 'breathe'
  | 'orbit'
  | 'shimmer'
  | 'prism'
  | 'aurora'
  | 'liquid-drift'
  | 'pulse-sweep';

export interface CtaButtonConfig {
  label: string;
  sublabel?: string;
  url: string;
  openInNewTab: boolean;
  bgColor: string;
  bgGradientTo?: string;
  useGradient: boolean;
  textColor: string;
  borderColor: string;
  borderWidthPx?: number; // 0 - 8
  borderBeamMode?: CtaButtonBorderBeamMode;
  borderBeamColor?: string;
  borderBeamColor2?: string;
  borderBeamSizePx?: number; // 1 - 8
  borderBeamSpeedSec?: number; // 1 - 10
  borderBeamTailPct?: number; // 12 - 70
  gradientAngle?: number; // 0 - 360
  gradientStops?: CtaButtonGradientStop[];
  gradientEffect?: CtaButtonGradientEffect;
  gradientSpeedSec?: number; // 1.5 - 12
  shape: CtaButtonShape;
  is3D: boolean;
  depthColor?: string;
  shadow: CtaButtonShadow;
  animation: CtaButtonAnimation;
  size: 'sm' | 'md' | 'lg' | 'xl';
  align: 'left' | 'center' | 'right' | 'full';
  icon: CtaButtonIcon;
  iconPosition?: 'left' | 'right';
  rainbowEffect?: boolean;
  rippleEffect?: boolean;
  rippleColor?: string;
}

export type ShareNetworkId =
  | 'x'
  | 'linkedin'
  | 'facebook'
  | 'mastodon'
  | 'whatsapp'
  | 'telegram'
  | 'reddit'
  | 'email'
  | 'copy'
  | 'native';

export interface ShareButtonsConfig {
  heading: string;
  networks: ShareNetworkId[];
  layout: 'row' | 'pills' | 'icons-only' | 'card';
  style: 'brand' | 'monochrome' | 'outline' | 'soft';
  accentColor: string;
  customUrl?: string;
  customTitle?: string;
  showCountsHint?: boolean;
  transparentPillLogo?: boolean;
  pillOpacityPct?: number; // 0 - 100
  align: 'left' | 'center' | 'right';
}

export type QrPayloadType = 'url' | 'text' | 'wifi' | 'vcard' | 'email' | 'phone' | 'crypto';
export type QrDotStyle = 'square' | 'rounded' | 'dots' | 'diamond' | 'classy';
export type QrEyeStyle = 'square' | 'rounded' | 'circle' | 'leaf';
export type QrAnimationStyle = 'none' | 'scan-laser' | 'float' | 'pulse-ring' | 'shimmer' | 'tilt-3d';
export type QrFrameStyle = 'none' | 'card' | 'badge-bottom' | 'ticket' | 'minimal-border';

export interface QrCodeConfig {
  payloadType: QrPayloadType;
  value: string;
  wifiSsid?: string;
  wifiPassword?: string;
  wifiEncryption?: 'WPA' | 'WEP' | 'nopass';
  vcardName?: string;
  vcardOrg?: string;
  vcardPhone?: string;
  vcardEmail?: string;
  vcardUrl?: string;
  emailSubject?: string;
  cryptoScheme?: 'bitcoin' | 'ethereum' | 'solana';
  cryptoAmount?: string;
  errorCorrection: 'L' | 'M' | 'Q' | 'H';
  sizePx: number;
  marginModules: number;
  fgColor: string;
  fgGradientTo?: string;
  useGradient: boolean;
  bgColor: string;
  eyeColor: string;
  dotStyle: QrDotStyle;
  eyeStyle: QrEyeStyle;
  logoUrl?: string;
  logoSizePct: number; // 12 - 28
  logoRounded: boolean;
  logoBgColor: string;
  frameStyle: QrFrameStyle;
  frameLabel: string;
  caption?: string;
  animation: QrAnimationStyle;
  align: 'left' | 'center' | 'right';
}

export type LayoutGridPreset = '100' | '50-50' | '66-34' | '34-66' | '33-33-33' | '25-50-25' | '25-25-25-25';

export interface LayoutGridColumn {
  id: string;
  weight: number; // relative fr weight (1..12)
  blocks: ContentBlock[];
}

export interface LayoutGridConfig {
  preset: LayoutGridPreset;
  gapPx: number;
  paddingPx: number;
  verticalAlign: 'start' | 'center' | 'stretch';
  stackBelowPx: 640 | 768 | 960;
  surface: 'transparent' | 'subtle' | 'bordered' | 'card';
  backgroundColor?: string;
  columns: LayoutGridColumn[];
}

export interface ResizableBoxConfig {
  title?: string;
  initialWidthPct: number; // 30 - 100
  minWidthPx: number;
  maxWidthPx: number;
  initialHeightPx: number;
  align: 'left' | 'center' | 'right';
  surface: 'card' | 'bordered' | 'subtle' | 'transparent';
  paddingPx: number;
  allowVisitorResize: boolean;
  showSizePresets: boolean;
  blocks: ContentBlock[];
}

export type AssetTickerCategory = 'crypto' | 'bank-stablecoin' | 'bank-equity';

export type AssetTickerDesignId =
  | 'bloomberg-terminal'
  | 'swiss-private-bank'
  | 'glass-ribbon'
  | 'neo-crypto-dark'
  | 'editorial-broadsheet'
  | 'minimal-hairline'
  | 'metallic-vault'
  | 'ticker-tape-led'
  | 'bento-market-cards'
  | 'aurora-quant-deck'
  | 'carbon-matte'
  | 'ivory-ledger'
  | 'emerald-wealth'
  | 'cobalt-desk'
  | 'crimson-floor'
  | 'nordic-slate'
  | 'gold-bullion'
  | 'tokyo-neon-grid'
  | 'parchment-times'
  | 'frost-glass-dark';

export type AssetTickerAnimation = 'marquee' | 'pulse-ticks' | 'flip-cards' | 'slide-up' | 'none';

export type AssetHistoryPeriod = '24H' | '7D' | '1M' | '3M' | 'YTD' | '1Y' | 'MAX';

export interface AssetTickerItem {
  id: string;
  symbol: string;
  mic?: string; // ISO 10383 Market Identifier Code for bank equities/stablecoins (XNYS, XPAR, XLON...)
  coingeckoId?: string; // CoinGecko token ID for crypto assets (e.g., bitcoin, proton, ripple)
  exchangeLabel?: string;
  name: string;
  category: AssetTickerCategory;
  issuer?: string;
  priceUsd: number;
  change24hPct: number;
  marketCapUsd: number;
  volume24hUsd: number;
  athUsd: number;
  circulatingSupply: number;
  supplyUnit: string;
  marketRegime: 'bull' | 'bear' | 'neutral';
  sparkline?: number[];
  historicalSeries?: Partial<Record<AssetHistoryPeriod, number[]>>;
  historicalMeta?: Partial<
    Record<
      AssetHistoryPeriod,
      {
        timestamps: number[];
        source: string;
        fetchedAt: string;
        isReal: boolean;
      }
    >
  >;
}

export interface AssetTickerConfig {
  title: string;
  design: AssetTickerDesignId;
  animation: AssetTickerAnimation;
  accentColor: string;
  showCategories: AssetTickerCategory[];
  showMarketCap: boolean;
  showVolume24h: boolean;
  showAth: boolean;
  showCirculatingSupply: boolean;
  showBullBearBadge: boolean;
  showHistoricalChart?: boolean;
  defaultPeriod?: AssetHistoryPeriod;
  selectedChartAssetId?: string;
  displayMode?: 'single' | 'multiple';
  singleAssetId?: string;
  enableLiveRefresh: boolean;
  refreshIntervalSec: number;
  speedSec: number;
  compactMode: boolean;
  assets: AssetTickerItem[];
}

export type StockTickerThemeId =
  | 'wall-street-led'
  | 'bloomberg-amber'
  | 'swiss-editorial'
  | 'glass-ribbon'
  | 'minimal-slate'
  | 'emerald-desk'
  | 'obsidian-neon'
  | 'broadsheet-ink'
  | 'cobalt-pulse'
  | 'warm-monograph'
  | 'tokyo-exchange'
  | 'zurich-private'
  | 'london-ftse'
  | 'carbon-stripe'
  | 'emerald-tape'
  | 'amber-matrix'
  | 'frost-minimal'
  | 'midnight-indigo'
  | 'copper-desk'
  | 'rose-quartz';

export type StockTickerAssetClass = 'equity' | 'etf' | 'index' | 'commodity' | 'crypto';

export interface StockTickerAssetItem {
  id: string;
  symbol: string;
  name: string;
  exchange: string;
  assetClass: StockTickerAssetClass;
  price: number;
  change: number;
  changePct: number;
  currency?: string;
}

export interface StockTickerConfig {
  label?: string;
  theme: StockTickerThemeId;
  accentColor: string;
  direction: 'left' | 'right';
  speedSec: number; // 10 - 90
  pauseOnHover: boolean;
  size: 'compact' | 'normal' | 'large';
  showAssetName: boolean;
  showExchange: boolean;
  showDeltaValue: boolean;
  showLiveDot: boolean;
  displayStyle?: 'stock-tape' | 'metric-ticker';
  showSparkline?: boolean;
  separatorStyle?: 'dot' | 'divider' | 'pill' | 'none';
  metricCategoryLabel?: string;
  assets: StockTickerAssetItem[];
}

export type FlickitySelectorStyle = 'dots' | 'bars' | 'numbers' | 'thumbnails' | 'none';
export type FlickitySelectorPosition =
  | 'bottom-inside'
  | 'bottom-outside'
  | 'top-inside'
  | 'left'
  | 'right';

export interface FlickitySlideItem {
  id: string;
  imageUrl: string;
  alt: string;
  title?: string;
  subtitle?: string;
  linkUrl?: string;
  linkLabel?: string;
  badge?: string;
}

export interface FlickitySliderConfig {
  title?: string;
  slides: FlickitySlideItem[];
  selectorStyle: FlickitySelectorStyle;
  selectorPosition: FlickitySelectorPosition;
  parallax: boolean;
  groupCells: 1 | 2 | 3;
  autoPlayMs: number; // 0 = off
  pauseAutoPlayOnHover: boolean;
  wrapAround: boolean;
  freeScroll: boolean;
  fade: boolean;
  prevNextButtons: boolean;
  draggable: boolean;
  cellAlign: 'left' | 'center' | 'right';
  heightPx: number;
  gapPx: number;
  accentColor: string;
  showCaptionOverlay: boolean;
  fullWidth?: boolean;
}

export type InfiniteScrollLayout = 'cards' | 'editorial' | 'compact';

export interface InfiniteScrollConfig {
  heading: string;
  subtitle?: string;
  postsPerBatch: number;
  layout: InfiniteScrollLayout;
  categoryFilter: string; // '' = all categories
  loadMode: 'auto' | 'button';
  showExcerpt: boolean;
  showDate: boolean;
  showAuthor: boolean;
  showReadTime: boolean;
  paywallImageUrl: string; // empty => uses built-in architectural default illustration
  paywallBadgeLabel: string;
  paywallHeading: string;
  paywallDescription: string;
  paywallButtonLabel: string;
  endMessage: string;
  accentColor: string;
}

export type TabsLayoutStyle = 'underline' | 'pills' | 'boxed' | 'vertical';
export type TabsVisibilityMode = 'show-selected' | 'collapsible' | 'hidden-until-selected';

export interface TabSectionItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  content: string; // Markdown / plain text content
  blocks?: ContentBlock[];
}

export interface TabsBlockConfig {
  heading?: string;
  layout: TabsLayoutStyle;
  visibilityMode: TabsVisibilityMode;
  defaultActiveIndex: number; // -1 when starting collapsed/hidden
  allowHideContent: boolean;
  accentColor: string;
  tabs: TabSectionItem[];
}

export type PollDesignId =
  | 'editorial-card'
  | 'midnight-glass'
  | 'swiss-minimal'
  | 'gradient-aurora'
  | 'brutalist-ink'
  | 'emerald-ledger'
  | 'warm-monograph'
  | 'cobalt-modern'
  | 'compact-strip'
  | 'split-visual'
  | 'cyber-slate'
  | 'linen-journal'
  | 'forest-botanical'
  | 'royal-velvet'
  | 'solar-ember'
  | 'oceanic-depth'
  | 'monochrome-swiss'
  | 'pastel-studio'
  | 'copper-industrial'
  | 'arctic-frost';

export type PollBackgroundType = 'none' | 'color' | 'gradient' | 'image';

export type PollIconId =
  | 'none'
  | 'bar-chart'
  | 'vote'
  | 'sparkles'
  | 'flame'
  | 'globe'
  | 'lightbulb'
  | 'trophy'
  | 'heart'
  | 'message-circle'
  | 'shield'
  | 'compass';

export interface PollOptionItem {
  id: string;
  label: string;
  description?: string;
}

export interface PollBlockConfig {
  pollId: string;
  question: string;
  description?: string;
  options: PollOptionItem[];
  voteButtonLabel: string;
  design: PollDesignId;
  accentColor: string;
  icon: PollIconId;
  backgroundType: PollBackgroundType;
  backgroundColor: string;
  backgroundGradientTo: string;
  backgroundImageUrl?: string;
  backgroundOverlayOpacity: number; // 0 - 90
  showTotalVotes: boolean;
  showPercentages: boolean;
  oneVotePerIp: boolean;
  savedAt?: string;
}

export interface PollLedgerEntry {
  pollId: string;
  question: string;
  options?: PollOptionItem[];
  counts: Record<string, number>;
  voterIpHashes: string[];
  createdAt?: string;
  updatedAt: string;
}

export type MusicPlayerMode = 'playlist' | 'single';
export type MusicPlayerLoopMode = 'off' | 'playlist' | 'track';
export type MusicPlayerSizePreset = 'compact' | 'standard' | 'wide' | 'full';
export type RadioStreamProtocol = 'icecast' | 'shoutcast' | 'hls' | 'rtmp' | 'http-stream';

export interface MusicPlayerTrack {
  id: string;
  mediaId?: string;
  title: string;
  artist: string;
  album?: string;
  audioUrl: string;
  coverUrl?: string;
  durationSec: number;
  formatLabel?: string;
  genre?: string;
  year?: string;
  notes?: string;
}

export interface MusicPlayerRadioConfig {
  enabled: boolean;
  stationName: string;
  streamUrl: string;
  fallbackHttpUrl?: string;
  protocol: RadioStreamProtocol;
  coverUrl?: string;
  genre?: string;
  bitrateLabel?: string;
  description?: string;
}

export interface MusicPlayerConfig {
  mode: MusicPlayerMode;
  playlistTitle: string;
  tracks: MusicPlayerTrack[];
  radio: MusicPlayerRadioConfig;
  backgroundPresetId: string;
  customBackgroundUrl?: string;
  customBackgroundColor?: string;
  accentColor?: string;
  sizePreset: MusicPlayerSizePreset;
  widthPx: number;
  minHeightPx: number;
  resizable: boolean;
  showTrackListByDefault: boolean;
  defaultShuffle: boolean;
  defaultLoopMode: MusicPlayerLoopMode;
  defaultVolume: number;
  enableChromecast: boolean;
}

export interface SeoMeta {
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  noIndex: boolean;
  ogImage: string;
  focusKeyword: string;
}

export interface PaywallConfig {
  enabled: boolean;
  price: number;
  currency: string;
  previewExcerpt: string;
  paypalReceiver: string;
}

export interface EntryRevision {
  id: string;
  revNumber: number;
  createdAt: string;
  authorId: string;
  note: string;
  title: string;
  slug: string;
  status: EntryStatus;
  editorMode: EditorMode;
  contentMarkdown: string;
  contentHtml: string;
  blocks: ContentBlock[];
}

export interface WorkflowHookState {
  preCommitRewriteRule: string;
  revalidateOnPublish: boolean;
  notifyWebhookUrl: string;
  lastValidatedAt?: string;
  lastDeployedAt?: string;
}

export type CaptchaChallengeMode = 'math' | 'visual-code' | 'slider';
export type CaptchaDifficulty = 'easy' | 'medium' | 'hard';

export interface EntryCaptchaConfig {
  enabled: boolean;
  mode: CaptchaChallengeMode;
  difficulty: CaptchaDifficulty;
  title: string;
  description: string;
  buttonLabel: string;
  rememberSession?: boolean;
}

export interface BaseEntry {
  id: string;
  title: string;
  slug: string;
  monthFolder: string; // YYYY-MM
  status: EntryStatus;
  hidden?: boolean;
  scheduledAt?: string;
  excerpt: string;
  editorMode: EditorMode;
  contentMarkdown: string;
  contentHtml: string;
  blocks: ContentBlock[];
  heroImage: string;
  heroParallax?: HeroParallaxConfig;
  categoryIds: string[];
  tags: string[];
  showTagsAtEnd?: boolean;
  captcha?: EntryCaptchaConfig;
  authorId: string;
  blueprintId: string;
  customFields: Record<string, unknown>;
  customFile?: { name: string; url: string; mimeType: string };
  seo: SeoMeta;
  workflow: WorkflowHookState;
  revisions: EntryRevision[];
  revisionCounter: number;
  createdAt: string;
  updatedAt: string;
  views: number;
}

export interface PostEntry extends BaseEntry {
  type: 'post';
  order?: number;
  featured: boolean;
  showPostNavigation?: boolean;
  ratingAvg?: number;
  ratingCount?: number;
  starVotes?: Record<string, number>;
  likesCount?: number;
  likeVoters?: string[];
  paywall: PaywallConfig;
}

export interface PageEntry extends BaseEntry {
  type: 'page';
  parentId: string | null;
  order: number;
  template: 'default' | 'full-width' | 'landing' | 'error-404';
  is404?: boolean;
}

export interface UrlAlias {
  id: string;
  fromPath: string;
  toPath: string;
  entryId: string;
  entryType: 'post' | 'page';
  createdAt: string;
}

export type MediaKind = 'image' | 'animated' | 'vector' | 'lottie' | 'audio' | 'video' | 'document';

export type ImageEffectPreset =
  | 'none'
  | 'noir'
  | 'warm-film'
  | 'cool-editorial'
  | 'vivid'
  | 'matte'
  | 'grayscale'
  | 'sepia'
  | 'duotone';

export type ImageHoverEffect =
  | 'none'
  | 'zoom'
  | 'lift'
  | 'color-reveal'
  | 'ken-burns'
  | 'tilt'
  | 'blur'
  | 'color-shift'
  | 'opacity'
  | 'rotate'
  | 'parallax'
  | 'shape-morph'
  | 'glow'
  | 'glassmorphic';
export type ImageFrameStyle = 'none' | 'rounded' | 'editorial-border' | 'polaroid' | 'circle';

export type GeometricMaskPresetId =
  | 'custom'
  | 'hexagon'
  | 'octagon'
  | 'diamond'
  | 'star-5'
  | 'starburst-8'
  | 'shield'
  | 'arch'
  | 'chamfer'
  | 'parallelogram'
  | 'chevron'
  | 'cross'
  | 'triangle';

export interface GeometricMaskVertex {
  x: number; // 0 - 100 (%)
  y: number; // 0 - 100 (%)
}

export interface GeometricMaskConfig {
  enabled: boolean;
  presetId: GeometricMaskPresetId;
  vertices: GeometricMaskVertex[];
  rotationDeg: number; // -180 to 180
  scalePct: number;    // 50 to 120
}

export interface ImageEffectsConfig {
  preset: ImageEffectPreset;
  brightness: number; // 50 - 150
  contrast: number;   // 50 - 160
  saturate: number;   // 0 - 200
  blur: number;       // 0 - 10 px
  sepia: number;      // 0 - 100
  grayscale: number;  // 0 - 100
  hueRotate: number;  // -180 - 180 deg
  vignette: number;   // 0 - 80
  hoverEffect: ImageHoverEffect;
  frame: ImageFrameStyle;
  geometricMask?: GeometricMaskConfig;
}

export interface MediaItem {
  id: string;
  title: string;
  filename: string;
  url: string;
  posterUrl?: string;
  kind: MediaKind;
  mimeType: string;
  sizeBytes: number;
  compressedBytes: number;
  width?: number;
  height?: number;
  category: string;
  tags: string[];
  alt: string;
  caption: string;
  uploadedAt: string;
  effects?: ImageEffectsConfig;
  convertedFrom?: string;
  convertedTo?: 'webp' | 'avif';
  originalSizeBytes?: number;
}

export interface GalleryCollection {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  tags: string[];
  columns: 2 | 3 | 4;
  mediaIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  parentId: string | null;
  seoTitle: string;
  seoDescription: string;
}

export interface TagItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  heroImage: string;
  hidden: boolean;
  seoTitle: string;
  seoDescription: string;
}

export interface AuthorItem {
  id: string;
  name: string;
  slug: string;
  email: string;
  roleTitle: string;
  bio: string;
  avatar: string;
  website: string;
  twitter: string;
  seoDescription: string;
}

export type BlueprintFieldType = 'text' | 'textarea' | 'number' | 'select' | 'toggle' | 'array' | 'date';

export interface FieldCondition {
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'truthy';
  value: string;
}

export interface BlueprintField {
  id: string;
  handle: string;
  label: string;
  type: BlueprintFieldType;
  instructions: string;
  required?: boolean;
  options?: string[];
  defaultValue?: unknown;
  condition?: FieldCondition;
}

export interface Blueprint {
  id: string;
  name: string;
  handle: string;
  appliesTo: 'post' | 'page' | 'both';
  fields: BlueprintField[];
}

export interface MenuItemNode {
  id: string;
  label: string;
  linkType: 'blog' | 'page' | 'post' | 'tag' | 'category' | 'custom' | 'store';
  target: string;
  openInNewTab: boolean;
  order: number;
  description?: string;
  icon?: string;
  badge?: string;
  featuredTitle?: string;
  featuredDescription?: string;
  featuredUrl?: string;
  featuredCtaLabel?: string;
  children?: MenuItemNode[];
}

export interface MegaMenuMorphConfig {
  enabled: boolean;
  panelWidthPx: number; // 360 - 760
  columns: 1 | 2 | 3;
  surface: 'glass' | 'solid' | 'dark' | 'tinted';
  borderRadiusPx: number; // 6 - 24
  accentColor: string;
  morphDurationMs: number; // 140 - 480
  showDescriptions: boolean;
  showIcons: boolean;
  featuredEnabled?: boolean;
  featuredTitle?: string;
  featuredDescription?: string;
  featuredCtaLabel?: string;
  featuredCtaUrl?: string;
}

export interface MenuCollection {
  id: string;
  name: string;
  position: 'header' | 'footer' | 'sidebar';
  subMenuStyle?: 'dropdown' | 'mega-morph';
  megaMenuConfig?: MegaMenuMorphConfig;
  items: MenuItemNode[];
}

export interface GlobalsConfig {
  footerColumns: Array<{
    id: string;
    heading: string;
    links: Array<{ label: string; url: string }>;
  }>;
  copyrightText: string;
  map: {
    enabled: boolean;
    label: string;
    address: string;
    lat: number;
    lng: number;
    zoom: number;
  };
  socialLinks: Array<{
    id: string;
    network: 'github' | 'x' | 'mastodon' | 'linkedin' | 'instagram' | 'youtube' | 'rss';
    label: string;
    url: string;
  }>;
}

export interface FontPreset {
  id: string;
  name: string;
  stack: string;
  category: 'display' | 'body' | 'mono';
  source: 'system-local' | 'bundled-woff2';
  weights: string;
}

export interface FontsConfig {
  displayFontId: string;
  bodyFontId: string;
  monoFontId: string;
  baseSizePx: number;
  lineHeight: number;
  privacyLocalOnly: boolean;
  presets: FontPreset[];
}

export interface StoreProduct {
  id: string;
  title: string;
  slug: string;
  price: number;
  currency: string;
  image: string;
  description: string;
  sizes: string[];
  options: string[];
  stock: number;
  linkedPostId?: string;
  isDigital?: boolean;
  digitalFileUrl?: string;
  digitalFileName?: string;
  digitalSummary?: string;
  shopifyVariantId?: string;
  active: boolean;
}

export interface StoreCoupon {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  active: boolean;
}

export interface PaymentGatewaysConfig {
  stripe: { enabled: boolean; mode: 'test' | 'live'; label: string };
  paypal: { enabled: boolean; merchantEmail: string; label: string };
  shopify?: {
    enabled: boolean;
    label: string;
    storeDomain: string;
    checkoutMode: 'cart-permalink' | 'storefront-api';
    defaultVariantId?: string;
    notePrefix?: string;
  };
  applePay: { enabled: boolean; label: string };
  googlePay: { enabled: boolean; label: string };
  sepaBank: { enabled: boolean; ibanMask: string; label: string };
  klarna: { enabled: boolean; label: string };
}

export interface StoreDigitalDownload {
  productId: string;
  title: string;
  fileName: string;
  downloadUrl: string;
  summary?: string;
}

export interface StoreOrder {
  id: string;
  invoiceNumber?: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  customerCompany?: string;
  customerVat?: string;
  shippingAddress?: string;
  billingAddress?: string;
  items: Array<{
    productId: string;
    title: string;
    size?: string;
    option?: string;
    quantity: number;
    unitPrice: number;
    isDigital?: boolean;
  }>;
  digitalDownloads?: StoreDigitalDownload[];
  subtotal?: number;
  couponCode?: string;
  discount: number;
  total: number;
  currency: string;
  gateway: string;
  paymentMethodDetail?: string;
  paymentReference?: string;
  shopifyCheckoutUrl?: string;
  source?: 'admin-storefront' | 'public-store';
  status: 'paid' | 'pending' | 'fulfilled';
  pqTransactionSeal?: {
    algorithm: 'ML-KEM-768+AES-256-GCM';
    signature: string;
    gatewaySecretSealed: boolean;
    keyFingerprint: string;
    verifiedAt: string;
    idempotencyKey?: string;
  };
}

export interface ThemeBlock {
  id: string;
  type: 'navbar' | 'hero' | 'post-grid' | 'featured-split' | 'store-shelf' | 'gallery-strip' | 'footer';
  label: string;
  enabled: boolean;
  paddingY: 'compact' | 'normal' | 'spacious';
  columns: 1 | 2 | 3;
  surface: 'canvas' | 'surface' | 'contrast';
}

export type ScrollEffectType =
  | 'none'
  | 'fade-up'
  | 'fade-down'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in'
  | 'blur-reveal';

export interface ScrollEffectsConfig {
  enabled: boolean;
  defaultReveal: ScrollEffectType;
  durationMs: number;
  staggerMs: number;
  distancePx: number;
  easing: 'ease-out' | 'cubic-smooth' | 'spring';
  once: boolean;
  progressBar: boolean;
  progressBarHeightPx: number;
  progressBarColor?: string;
  progressBarPosition?: 'top' | 'bottom';
  progressBarStyle?: 'solid' | 'gradient' | 'glow';
  progressBarShowPercent?: boolean;
  parallaxEnabled: boolean;
  parallaxIntensity: number; // 0 - 40
  respectReducedMotion: boolean;
}

export type ThemeStylePresetId =
  | 'swiss-editorial'
  | 'architectural-minimal'
  | 'nordic-dark'
  | 'glass-studio'
  | 'brutalist-press'
  | 'warm-monograph'
  | 'botanical-craft'
  | 'monospace-lab'
  | 'midnight-aurora'
  | 'terracotta-atelier'
  | 'cyber-slate'
  | 'kyoto-paper'
  | 'oceanic-folio'
  | 'espresso-journal'
  | 'bauhaus-primary'
  | 'pastel-atelier'
  | 'parisian-gazette'
  | 'nordic-linen'
  | 'oxford-folio'
  | 'alpine-chronicle'
  | 'obsidian-gold'
  | 'velvet-noir'
  | 'deep-forest-night'
  | 'titanium-terminal'
  | 'cobalt-studio'
  | 'sage-minimal'
  | 'slate-horizon'
  | 'sandstone-modern'
  | 'vermilion-zine'
  | 'cobalt-poster'
  | 'sunset-editorial'
  | 'mint-pop'
  | 'random-custom';

export type PostCardPresetId = string;

export type PostCardCategory =
  | 'diagonal'
  | 'flip-flop'
  | 'circular-shapes'
  | 'covers-knockout'
  | 'material-catalog'
  | 'reflections-3d'
  | 'editorial'
  | 'custom';

export type PostCardLayout =
  | 'vertical'
  | 'horizontal-left'
  | 'horizontal-right'
  | 'diagonal-split'
  | 'diagonal-dark'
  | 'overlay'
  | 'numbered-cover'
  | 'inset-knockout'
  | 'material-avatar'
  | 'teaser-thumb'
  | 'color-panel'
  | 'mirror-reflect'
  | 'magazine-framed'
  | 'circular-showcase'
  | 'polaroid-print'
  | 'minimal-editorial';

export type PostCardSize =
  | 'compact'
  | 'standard'
  | 'featured'
  | 'tall-portrait'
  | 'wide-banner'
  | 'mini-square';

export type PostCardImageShape =
  | 'rect'
  | 'rounded'
  | 'circle'
  | 'arch'
  | 'squircle'
  | 'hexagon'
  | 'diamond'
  | 'diagonal-left'
  | 'diagonal-right'
  | 'blob'
  | 'pill';

export type PostCardAnimation =
  | 'none'
  | 'flip-flop-x'
  | 'flip-flop-y'
  | 'lift-hover'
  | 'float-bob'
  | 'bounce-pop'
  | 'slide-reveal'
  | 'glow-pulse'
  | 'swing-tilt'
  | 'zoom-card'
  | 'curtain-wipe'
  | 'mirror-rise';

export type PostCardTitleStyle = 'sans' | 'serif' | 'condensed' | 'mono' | 'knockout';
export type PostCardBorderRadius = 'square' | 'subtle' | 'rounded' | 'soft' | 'pill-top';
export type PostCardBorderWidth = 'none' | 'thin' | 'medium' | 'thick';
export type PostCardSurfaceStyle = 'paper' | 'tinted' | 'glass' | 'dark-contrast' | 'outlined';
export type PostCard3DEffect =
  | 'none'
  | 'tilt-subtle'
  | 'tilt-deep'
  | 'isometric-lift'
  | 'parallax-float'
  | 'parallax-depth';
export type PostCardShadowDepth = 'none' | 'soft' | 'medium' | 'deep' | 'hard-offset';
export type PostCardShadowOrientation =
  | 'bottom'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'
  | 'ambient';
export type PostCardSeparatorStyle =
  | 'none'
  | 'hairline'
  | 'accent-bar'
  | 'dashed'
  | 'double-rule'
  | 'gradient-fade'
  | 'notched-wave';

export type PostCardVideoFontFamily = 'sans' | 'serif' | 'mono' | 'display' | 'condensed';
export type PostCardVideoAlign = 'left' | 'center' | 'right';
export type PostCardVideoPosition = 'top' | 'center' | 'bottom' | 'space-between';
export type PostCardVideoOverlayStyle = 'solid' | 'gradient-bottom' | 'gradient-top' | 'vignette';

export interface PostCardVideoBackgroundConfig {
  enabled: boolean;
  videoUrl: string;
  posterUrl?: string;
  objectFit: 'cover' | 'contain';
  playbackRate: number;
  minHeightPx: number;
  overlayStyle: PostCardVideoOverlayStyle;
  overlayColor: string;
  overlayOpacity: number;
  contentAlign: PostCardVideoAlign;
  contentPosition: PostCardVideoPosition;
  paddingX: number;
  paddingY: number;
  contentGapPx: number;
  fontFamily: PostCardVideoFontFamily;
  showTitle: boolean;
  titleSizePx: number;
  titleWeight: '500' | '600' | '700' | '800' | '900';
  titleColor: string;
  titleMarginTopPx: number;
  titleMarginBottomPx: number;
  titleShadow: boolean;
  showContent: boolean;
  contentSizePx: number;
  contentColor: string;
  contentMarginTopPx: number;
  contentMarginBottomPx: number;
  contentMaxLines: 2 | 3 | 4 | 6;
  showTags: boolean;
  tagsSizePx: number;
  tagsMarginTopPx: number;
  tagsMarginBottomPx: number;
  tagTextColor: string;
  tagBgColor: string;
  tagBorderColor: string;
  tagRadiusPx: number;
  showMeta: boolean;
  metaColor: string;
  showFooterActions: boolean;
}

export interface PostCardDesignConfig {
  preset: PostCardPresetId;
  layout: PostCardLayout;
  size?: PostCardSize;
  imageShape?: PostCardImageShape;
  imageRing?: boolean;
  animation?: PostCardAnimation;
  flipTrigger?: 'hover' | 'click';
  useCustomColors?: boolean;
  bgColor?: string;
  bgGradientTo?: string;
  textColor?: string;
  accentColor?: string;
  borderColor?: string;
  titleStyle?: PostCardTitleStyle;
  titleAlign?: 'left' | 'center';
  paddingScale?: 'tight' | 'normal' | 'generous';
  borderRadius: PostCardBorderRadius;
  borderWidth: PostCardBorderWidth;
  surfaceStyle: PostCardSurfaceStyle;
  effect3d: PostCard3DEffect;
  specularGlare: boolean;
  shadowDepth: PostCardShadowDepth;
  shadowOrientation: PostCardShadowOrientation;
  shadowTint: 'neutral' | 'accent';
  imageAspect: '16/9' | '4/3' | '3/2' | '1/1';
  imageHover: 'none' | 'zoom' | 'color-reveal' | 'pan';
  separatorStyle: PostCardSeparatorStyle;
  accentOrnament: 'none' | 'top-bar' | 'bottom-bar' | 'corner-index';
  showStarVoting: boolean;
  showHeartLike: boolean;
  showCopyLink: boolean;
  showAuthor: boolean;
  showDate: boolean;
  showTags: boolean;
  showReadingTime: boolean;
  showFullContent?: boolean;
  enableCardLink?: boolean;
  excerptLines: 2 | 3 | 4;
  videoBackground?: PostCardVideoBackgroundConfig;
  autoParallax?: ImgAutoParallaxConfig;
}

export interface PostCardTemplate {
  id: string;
  name: string;
  category: PostCardCategory;
  summary: string;
  builtIn?: boolean;
  createdAt: string;
  updatedAt: string;
  config: PostCardDesignConfig;
}

export type GeneratedSiteColorMode = 'light' | 'dark' | 'system';

export type ThemeSwitchAnimation =
  | 'none'
  | 'crossfade'
  | 'circle-reveal'
  | 'curtain-wipe'
  | 'diagonal-sweep'
  | 'blur-morph'
  | 'iris-zoom';

export interface ThemeConfig {
  id: string;
  name: string;
  description: string;
  stylePreset?: ThemeStylePresetId;
  accentColor: string;
  canvasColor: string;
  surfaceColor: string;
  inkColor: string;
  colorModeDefault?: GeneratedSiteColorMode;
  allowThemeToggle?: boolean;
  themeSwitchAnimation?: ThemeSwitchAnimation;
  themeSwitchDurationMs?: number;
  darkCanvasColor?: string;
  darkSurfaceColor?: string;
  darkInkColor?: string;
  darkAccentColor?: string;
  containerMaxWidth: '960px' | '1140px' | '1280px' | '1440px';
  borderRadius: '0px' | '6px' | '12px' | '20px';
  shadowStyle?: 'none' | 'subtle' | 'elevated' | 'crisp-offset';
  borderStyle?: 'hairline' | 'solid' | 'none';
  cardStyle?: 'clean' | 'tinted' | 'outlined' | 'glass';
  buttonStyle?: 'solid' | 'outline' | 'soft';
  headerStyle?: 'classic' | 'centered' | 'glass-sticky' | 'minimal';
  headingStyle?: 'sans' | 'editorial-serif' | 'mono-tech' | 'condensed';
  density?: 'compact' | 'comfortable' | 'airy';
  scrollEffects?: ScrollEffectsConfig;
  postCardDesign?: PostCardDesignConfig;
  blocks: ThemeBlock[];
  updatedAt: string;
}

export interface AnimKeyframe {
  timeMs: number;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
}

export interface AnimDrawPathConfig {
  enabled: boolean;
  mode: 'draw-in' | 'draw-loop' | 'reverse';
  strokeWidth: number; // 1 - 14
  dashLength: number; // 120 - 2000
  lineCap: 'round' | 'square' | 'butt';
}

export interface AnimRasterEffects {
  blurPx: number; // 0 - 16
  dropShadowX: number; // -20 to 20
  dropShadowY: number; // -20 to 20
  dropShadowBlur: number; // 0 - 24
  dropShadowColor: string;
  brightness: number; // 50 - 180 (%)
  contrast: number; // 50 - 180 (%)
  saturate: number; // 0 - 220 (%)
  hueRotateDeg: number; // 0 - 360
  glowPx: number; // 0 - 24
  glowColor: string;
}

export interface AnimLayer {
  id: string;
  name: string;
  shape: 'rect' | 'circle' | 'polygon' | 'text' | 'path' | 'image';
  fill: string;
  stroke: string;
  width: number;
  height: number;
  text?: string;
  pathData?: string;
  pathPoints?: Array<{ x: number; y: number }>;
  pathClosed?: boolean;
  pathSmooth?: boolean;
  isMotionGuideOnly?: boolean;
  motionPathLayerId?: string;
  motionPathAutoOrient?: boolean;
  motionPathReverse?: boolean;
  imageUrl?: string;
  layerOpacity?: number; // 0 - 1 multiplier for transparency
  hidden?: boolean;
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay';
  drawPath?: AnimDrawPathConfig;
  rasterEffects?: AnimRasterEffects;
  animista?: {
    presetId: string;
    durationMs: number;
    delayMs: number;
    easing: string;
    iterationCount: '1' | '2' | '3' | 'infinite';
    direction: 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';
    fillMode: 'both' | 'forwards' | 'backwards' | 'none';
  };
  keyframes: AnimKeyframe[];
}

export interface AnimTrigger {
  id: string;
  event: 'idle' | 'hover' | 'click';
  targetState: 'play' | 'reverse' | 'pulse' | 'reset';
  speed: number;
}

export interface AnimationProject {
  id: string;
  name: string;
  width: number;
  height: number;
  durationMs: number;
  fps: number;
  background: string;
  animatedBackground?: AnimatedGradientConfig;
  layers: AnimLayer[];
  triggers: AnimTrigger[];
  updatedAt: string;
}

export type PopupVerticalPosition = 'center' | 'top' | 'bottom';
export type PopupHorizontalAlignment = 'left' | 'center' | 'right';
export type PopupContentFormat = 'text' | 'html' | 'markdown';
export type PopupTargetType = 'all' | 'homepage' | 'page' | 'post';
export type PopupMediaPosition = 'top' | 'bottom' | 'left' | 'right';
export type PopupMediaKind = 'image' | 'vector' | 'video' | 'audio';
export type PopupDisplayBehavior = 'auto-duration' | 'until-click';
export type PopupLinkType = 'none' | 'url' | 'post' | 'page';
export type PopupAnimationType =
  | 'slide-left'
  | 'slide-right'
  | 'slide-bottom'
  | 'slide-top'
  | 'flip-vertical'
  | 'flip-horizontal'
  | 'fade-in'
  | 'blink'
  | 'fade-zoom'
  | 'fade-slide';

export interface PopupMediaConfig {
  enabled: boolean;
  mediaId?: string;
  url: string;
  kind: PopupMediaKind;
  alt: string;
  sizeMode: 'auto' | 'custom';
  widthPx: number;
  heightPx: number;
  position: PopupMediaPosition;
}

export interface PopupItemConfig {
  id: string;
  name: string;
  selected: boolean;
  position: PopupVerticalPosition;
  alignment: PopupHorizontalAlignment;
  widthPx: number;
  heightPx: number;
  contentFormat: PopupContentFormat;
  content: string;
  targetType: PopupTargetType;
  targetSlug: string;
  media: PopupMediaConfig;
  displayBehavior: PopupDisplayBehavior;
  durationSec: number;
  buttonText: string;
  linkType: PopupLinkType;
  linkTarget: string;
  animation: PopupAnimationType;
  blinkFrequencyHz: number;
  blinkDurationSec: number;
}

export interface PopupPluginConfig {
  popups: PopupItemConfig[];
}

export interface TopToPagePluginConfig {
  imageUrl: string;
  mediaId?: string;
  sizePx: number;
  position: 'bottom-right' | 'bottom-left';
  shape: 'circle' | 'rounded' | 'square';
  bottomThresholdPx: number;
}

export interface TickerItemConfig {
  id: string;
  text: string;
  linkUrl: string;
  openInNewTab: boolean;
}

export interface TickerPluginConfig {
  items: TickerItemConfig[];
  label: string;
  position: 'top' | 'bottom';
  fontFamily: string;
  fontSizePx: number;
  bannerHeightPx: number;
  speedPxPerSec: number;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  pauseOnHover: boolean;
  autoHideEnabled?: boolean;
  autoHideAfterSec?: number;
  autoHideOnScroll?: boolean;
  allowDismiss?: boolean;
}

export interface PluginItem {
  id: string;
  name: string;
  version: string;
  author: string;
  category: 'media' | 'seo' | 'security' | 'search' | 'commerce' | 'content';
  description: string;
  enabled: boolean;
  config: Record<string, unknown>;
}

export type PermissionKey =
  | 'manage_posts'
  | 'manage_pages'
  | 'manage_media'
  | 'manage_taxonomies'
  | 'manage_store'
  | 'manage_themes'
  | 'manage_plugins'
  | 'manage_backups'
  | 'manage_users'
  | 'manage_settings';

export interface UserGroup {
  id: string;
  name: string;
  description: string;
  permissions: Record<PermissionKey, boolean>;
}

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  email: string;
  groupId: string;
  active: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export type InteractionSoundTarget = 'menu' | 'submenu' | 'link' | 'button' | 'search';

export interface InteractionSoundEffectConfig {
  enabled: boolean;
  audioUrl: string;
  audioTitle?: string;
  volume: number; // 0 - 100
}

export interface InteractionSoundsConfig {
  enabled: boolean;
  applyInAdmin?: boolean;
  menu: InteractionSoundEffectConfig;
  submenu: InteractionSoundEffectConfig;
  link: InteractionSoundEffectConfig;
  button: InteractionSoundEffectConfig;
  search: InteractionSoundEffectConfig;
}

export type CustomPointerShape =
  | 'arrow'
  | 'circle'
  | 'ring'
  | 'square'
  | 'triangle'
  | 'diamond'
  | 'crosshair'
  | 'star'
  | 'hexagon'
  | 'chevron';

export type CustomPointerBlendMode = 'normal' | 'difference' | 'exclusion' | 'screen';

export type CustomPointerTrailFadeCurve = 'linear' | 'ease-out' | 'exponential';

export type CustomPointerTrailShapeMode =
  | 'match-pointer'
  | 'circle'
  | 'square'
  | 'triangle'
  | 'diamond'
  | 'ring';

export type CustomPointerTrailColorMode = 'match-pointer' | 'custom' | 'rainbow';

export type CustomPointerParticleEffect =
  | 'none'
  | 'sparkles'
  | 'confetti'
  | 'fireflies'
  | 'snowflakes'
  | 'bubbles'
  | 'embers'
  | 'neon-sparks'
  | 'petals'
  | 'hearts'
  | 'stars'
  | 'geometric-shards'
  | 'ink-splatter'
  | 'ripple-rings'
  | 'pixel-bits'
  | 'matrix-glyphs'
  | 'music-notes'
  | 'aurora-ribbons'
  | 'lightning-arcs'
  | 'orbiting-satellites'
  | 'cosmic-comet';

export type CustomPointerParticleTrigger = 'move' | 'click' | 'both';

export type CustomPointerParticleColorMode = 'palette' | 'single' | 'rainbow';

export type CustomPointerTouchMode = 'tap-ripple' | 'touch-follow' | 'tap-and-drag';

export interface CustomPointerTrailConfig {
  enabled: boolean;
  count: number; // 1 - 36
  opacityStart: number; // 5 - 100
  opacityEnd: number; // 0 - 90
  fadeCurve: CustomPointerTrailFadeCurve;
  sizeScaleEnd: number; // 10 - 120 (%)
  lag: number; // 0.12 - 0.85
  shapeMode: CustomPointerTrailShapeMode;
  colorMode: CustomPointerTrailColorMode;
  customColor: string;
}

export interface CustomPointerParticlesConfig {
  effect: CustomPointerParticleEffect;
  count: number; // 1 - 12 per spawn impulse
  opacity: number; // 10 - 100
  size: number; // 4 - 24 px
  speed: number; // 0.3 - 2.5
  lifetimeMs: number; // 300 - 2200
  trigger: CustomPointerParticleTrigger;
  colorMode: CustomPointerParticleColorMode;
  customColor: string;
}

export interface CustomPointerTouchConfig {
  enabled: boolean;
  mode: CustomPointerTouchMode;
  showPointerOnTouch: boolean;
  rippleOnTap: boolean;
  spawnParticlesOnTouch: boolean;
  fadeOutMs: number; // 200 - 1500
}

export interface CustomPointerConfig {
  enabled: boolean;
  applyInAdmin: boolean;
  hideNativeCursor: boolean;
  shape: CustomPointerShape;
  sizePx: number; // 12 - 72
  fillColor: string;
  fillOpacity: number; // 0 - 100 (0 = fully transparent fill)
  strokeColor: string;
  strokeOpacity: number; // 0 - 100
  strokeWidth: number; // 0 - 6
  pointerOpacity: number; // 10 - 100
  blendMode: CustomPointerBlendMode;
  hoverScale: number; // 1.0 - 2.4
  clickScale: number; // 0.5 - 1.3
  rotationFollow: boolean;
  smoothness: number; // 0 - 90
  trail: CustomPointerTrailConfig;
  particles: CustomPointerParticlesConfig;
  touchscreen: CustomPointerTouchConfig;
}

export type PageLoadingBackdropMode = 'transparent' | 'subtle-glass' | 'tinted-blur';

export interface PageLoadingSpinnerConfig {
  enabled: boolean;
  spinnerId: string;
  sizePx: number; // 28 - 128
  speedSec: number; // 0.4 - 3.0
  strokeWidth: number; // 2 - 10
  autoThemeColors: boolean;
  lightPrimaryColor: string;
  lightSecondaryColor: string;
  darkPrimaryColor: string;
  darkSecondaryColor: string;
  backdropMode: PageLoadingBackdropMode;
  backdropOpacityPct: number; // 0 - 65
  minDisplayMs: number; // 0 - 1500
  maxTimeoutMs: number; // 1500 - 10000
  showLabel: boolean;
  labelText: string;
  applyToPages: boolean;
  applyToPosts: boolean;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  siteUrl: string;
  language: string;
  timezone: string;
  postsPerPage: number;
  rssEnabled: boolean;
  rssItemLimit: number;
  rssImageWidth: number;
  rssImageHeight: number;
  seoDefaultTitlePattern: string;
  seoDefaultDescription: string;
  robotsTxt: string;
  gdprCompliantMode: boolean;
  ccpaCompliantMode: boolean;
  pecrCompliantMode: boolean;
  zeroCookiesEnforced: boolean;
  zeroLocalStorageEnforced: boolean;
  storeHidden?: boolean;
  searchEnabled?: boolean;
  homepagePostDisplay?: 'grid' | 'card-stack-roller';
  showTagsAtPostEnd?: boolean;
  showTagsAtPageEnd?: boolean;
  postNavigationEnabled?: boolean;
  postNavigationStyle?: 'arrows' | 'numbered' | 'both';
  postNavigationShowTitles?: boolean;
  customHeadHtml?: string;
  scrollProgressEnabled?: boolean;
  scrollProgressColor?: string;
  scrollProgressHeightPx?: number;
  scrollProgressPosition?: 'top' | 'bottom';
  scrollProgressStyle?: 'solid' | 'gradient' | 'glow';
  scrollProgressShowPercent?: boolean;
  interactionSounds?: InteractionSoundsConfig;
  customPointer?: CustomPointerConfig;
  topMenuStyle?: 'classic' | 'radix-reka';
  topMenuConfig?: MainMenuBlockConfig;
  p5jsLibrary?: P5jsSavedScript[];
  pageLoader?: PageLoadingSpinnerConfig;
  plyrConfig: {
    version: string;
    controls: string[];
    defaultSpeed: number;
    autoplayMuted: boolean;
    captionsDefault: boolean;
    keyboardShortcuts: boolean;
  };
  lightboxConfig: {
    showCaptions: boolean;
    enableZoom: boolean;
    enableSlideshow: boolean;
    slideshowIntervalMs: number;
    showThumbnails: boolean;
    keyboardNav: boolean;
  };
}

export interface CmsSettings {
  controlPanelTheme: 'light' | 'dark';
  compressionMethod: 'gzip' | 'brotli';
  compressionLevel: number;
  monthlyFolderStorage: boolean;
  activeThemeId: string;
  backupOnSave: boolean;
  backupScheduleValue: number;
  backupScheduleUnit: 'minutes' | 'hours';
  maxBackups: number;
  minifyStaticHtml: boolean;
  stripObsoleteJs: boolean;
}

export interface SecuritySettings {
  inactivityLockMinutes: number;
  maxLoginAttempts: number;
  lockoutDurationMinutes: number;
  minPasswordLength: number;
  requireUpperLowerNumberSymbol: boolean;
  pqAlgorithm: 'ML-KEM-768 + AES-256-GCM';
  kdfAlgorithm: 'scrypt-N32768-r8-p1';
  keyFingerprint: string;
  lastKeyRotationAt: string;
}

export interface BackupRecord {
  id: string;
  filename: string;
  createdAt: string;
  reason: 'manual' | 'on-save' | 'scheduled';
  sizeBytes: number;
  rawBytes: number;
  compressionRatio: number;
  pqEncrypted: boolean;
}

export interface AnalyticsSnapshot {
  dailyViews: Array<{ date: string; views: number; visitors: number; staticHits: number }>;
  topPages: Array<{ path: string; title: string; views: number; avgLoadMs: number }>;
  storageStats: {
    rawBytes: number;
    compressedBytes: number;
    savingsPercent: number;
    monthlyFolders: Array<{ month: string; files: number; bytes: number }>;
    estimatedMemoryMb: number;
  };
}

export type EpubPageSize = '6x9' | '5.5x8.5' | 'a5' | 'a4' | 'kindle' | 'tablet';
export type EpubPageLayout = 'classic-book' | 'modern-editorial' | 'magazine-split' | 'illustrated-folio';
export type EpubImageShape = 'none' | 'rounded' | 'circle' | 'arch' | 'squircle' | 'diamond' | 'editorial-frame';

export interface EpubExportOptions {
  selectedPostIds: string[];
  selectedPageIds: string[];
  includedBlockTypes: ContentBlockType[];
  pageSize: EpubPageSize;
  layout: EpubPageLayout;
  imageShape: EpubImageShape;
  fontFamily: 'serif' | 'sans' | 'editorial-mix';
  fontSizePx: number;
  lineHeight: number;
  marginMm: number;
  includeCover: boolean;
  includeToc: boolean;
  includeDropCaps: boolean;
  includeRunningHeader: boolean;
  bookTitle: string;
  bookSubtitle: string;
  bookAuthor: string;
  publisher: string;
  isbn: string;
  language: string;
  editionNote: string;
  dedication: string;
  coverAccentColor: string;
  coverImageUrl: string;
}

export type JsonExportFormat = 'cms-bundle' | 'headless-api' | 'json-feed';

export type JsonExportCollectionKey =
  | 'posts'
  | 'pages'
  | 'categories'
  | 'tags'
  | 'authors'
  | 'media'
  | 'galleries'
  | 'menus'
  | 'globals'
  | 'blueprints'
  | 'themes'
  | 'fonts'
  | 'products'
  | 'coupons'
  | 'plugins'
  | 'animations'
  | 'siteSettings';

export interface JsonExportOptions {
  format: JsonExportFormat;
  collections: JsonExportCollectionKey[];
  publishedOnly: boolean;
  includeRevisions: boolean;
  includeBlocks: boolean;
  includeHtml: boolean;
  includeMarkdown: boolean;
  redactPrivateData: boolean;
  pretty: boolean;
  filename: string;
}

export interface CmsStateBundle {
  posts: PostEntry[];
  pages: PageEntry[];
  aliases: UrlAlias[];
  media: MediaItem[];
  galleries: GalleryCollection[];
  categories: CategoryItem[];
  tags: TagItem[];
  authors: AuthorItem[];
  blueprints: Blueprint[];
  menus: MenuCollection[];
  globals: GlobalsConfig;
  fonts: FontsConfig;
  products: StoreProduct[];
  coupons: StoreCoupon[];
  paymentGateways: PaymentGatewaysConfig;
  orders: StoreOrder[];
  themes: ThemeConfig[];
  postCardTemplates?: PostCardTemplate[];
  animations: AnimationProject[];
  plugins: PluginItem[];
  groups: UserGroup[];
  users: UserAccount[];
  siteSettings: SiteSettings;
  cmsSettings: CmsSettings;
  securitySettings: SecuritySettings;
  backups: BackupRecord[];
  analytics: AnalyticsSnapshot;
  pollLedger?: Record<string, PollLedgerEntry>;
}

export type VideoHeroTransitionEffect =
  | 'none'
  | 'fade'
  | 'zoom-in'
  | 'zoom-out'
  | 'blur-dissolve'
  | 'curtain-reveal'
  | 'iris-reveal'
  | 'slide-up'
  | 'pan-drift'
  | 'crossfade-loop';

export type VideoHeroEasing = 'cinematic' | 'ease-out' | 'ease-in-out' | 'linear';

export type VideoHeroHeightPreset = 'compact' | 'cinematic' | 'tall' | 'viewport' | 'custom';

export type VideoHeroOverlayStyle =
  | 'none'
  | 'gradient-bottom'
  | 'gradient-top'
  | 'vignette'
  | 'solid-tint';

export type VideoHeroTextAnimation =
  | 'none'
  | 'fade-up'
  | 'fade-down'
  | 'blur-reveal'
  | 'letter-expand'
  | 'mask-slide'
  | 'scale-pop'
  | 'typewriter-glow'
  | 'word-stagger';

export type VideoHeroTextAlign = 'left' | 'center' | 'right';
export type VideoHeroTextPosition = 'top' | 'center' | 'bottom';
export type VideoHeroTextFont = 'display' | 'sans' | 'serif' | 'mono';

export interface VideoHeroTextOverlayConfig {
  enabled: boolean;
  kicker: string;
  headline: string;
  subtitle: string;
  ctaLabel: string;
  ctaUrl: string;
  ctaOpenInNewTab: boolean;
  animation: VideoHeroTextAnimation;
  animationDelayMs: number;
  animationDurationMs: number;
  staggerMs: number;
  loopTextAnimation: boolean;
  align: VideoHeroTextAlign;
  position: VideoHeroTextPosition;
  fontFamily: VideoHeroTextFont;
  headlineSizePx: number;
  headlineWeight: '400' | '600' | '700' | '800';
  subtitleSizePx: number;
  titleColor: string;
  subtitleColor: string;
  accentColor: string;
  textShadow: boolean;
  paddingX: number;
  paddingY: number;
  maxWidthPx: number;
}

export interface VideoHeroConfig {
  videoUrl: string;
  posterUrl: string;
  loop: boolean;
  fadeIn: boolean;
  fadeInDurationMs: number;
  fadeOut: boolean;
  fadeOutDurationMs: number;
  transitionEffect: VideoHeroTransitionEffect;
  transitionDurationMs: number;
  transitionEasing: VideoHeroEasing;
  playbackRate: number;
  heightPreset: VideoHeroHeightPreset;
  customHeightPx: number;
  objectFit: 'cover' | 'contain';
  borderRadiusPx: number;
  fullBleed: boolean;
  overlayStyle: VideoHeroOverlayStyle;
  overlayColor: string;
  overlayOpacity: number;
  textOverlay: VideoHeroTextOverlayConfig;
}

export type KineticTextAnimationId =
  | 'typewriter'
  | 'decode'
  | 'wave'
  | 'glitch'
  | 'shine'
  | 'split-flap'
  | 'blur-in'
  | 'rise'
  | 'stretch'
  | 'outline'
  | 'odometer'
  | 'gooey-morph'
  | 'drop'
  | 'pop'
  | 'flip'
  | 'fold'
  | 'tracking'
  | 'marker'
  | 'squiggle'
  | 'block-reveal'
  | 'shuffle'
  | 'boil'
  | 'neon'
  | 'fall-apart'
  | 'converge'
  | 'particles'
  | 'swing'
  | 'weight-wave'
  | 'skew'
  | 'extrude'
  | 'pixelate'
  | 'retype'
  | 'hop'
  | 'split'
  | 'echo'
  | 'ring';

export type KineticTextCategory =
  | 'reveal'
  | 'physics'
  | 'transform'
  | 'stylized'
  | 'morph';

export type KineticTextEasing =
  | 'ease-out'
  | 'ease-in-out'
  | 'spring'
  | 'linear'
  | 'snappy';

export type KineticTextShadowPreset =
  | 'none'
  | 'soft'
  | 'hard'
  | 'glow'
  | 'extrude-3d'
  | 'custom';

export type KineticTextTrigger = 'auto' | 'on-scroll' | 'on-hover' | 'on-click';

export type KineticTextStepMode = 'sequence' | 'parallel';

export interface KineticTextTimelineStep {
  id: string;
  animationId: KineticTextAnimationId;
  durationMs: number;
  delayMs: number;
  overlapMs: number;
  intensity: number;
  easing: KineticTextEasing;
  mode: KineticTextStepMode;
}

export interface KineticTextConfig {
  text: string;
  secondaryText: string;
  steps: KineticTextTimelineStep[];
  fontFamily: string;
  fontSizePx: number;
  fontWeight: number;
  letterSpacingEm: number;
  lineHeight: number;
  textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  textAlign: 'left' | 'center' | 'right';
  textColor: string;
  accentColor: string;
  backgroundColor: string;
  transparentBackground: boolean;
  useBackgroundGenerator: boolean;
  backgroundGenerator?: BackgroundBlockConfig;
  borderColor: string;
  showBorder: boolean;
  paddingX: number;
  paddingY: number;
  borderRadiusPx: number;
  fullWidth: boolean;
  shadowPreset: KineticTextShadowPreset;
  shadowX: number;
  shadowY: number;
  shadowBlur: number;
  shadowColor: string;
  shadowOpacity: number;
  strokeWidthPx: number;
  strokeColor: string;
  trigger: KineticTextTrigger;
  loop: boolean;
  loopPauseMs: number;
  playbackSpeed: number;
}

export type VinylLabelStyle =
  | 'wave-s'
  | 'sunburst'
  | 'concentric'
  | 'monogram'
  | 'diamond'
  | 'editorial-ring';

export type VinylTransitionStyle =
  | 'slide-eject'
  | 'vertical-lift'
  | 'vinyl-glide'
  | 'turntable-flip'
  | 'crossfade-drift';

export type VinylSideMode =
  | 'switchable'
  | 'covers'
  | 'playlist'
  | 'split'
  | 'none';

export type VinylHighlightStyle =
  | 'shadow'
  | 'rainbow'
  | 'both'
  | 'minimal';

export type VinylThemePreset =
  | 'cream-editorial'
  | 'midnight-vinyl'
  | 'gallery-white'
  | 'obsidian-studio'
  | 'warm-linen';

export interface VinylTrackItem {
  id: string;
  title: string;
  subtitle: string;
  artist?: string;
  bpm?: number;
  durationSec?: number;
  durationLabel?: string;
  coverUrl: string;
  audioUrl: string;
  labelStyle: VinylLabelStyle;
  labelBgColor: string;
  labelAccentColor: string;
  labelInkColor: string;
  vinylColor?: string;
  monogram?: string;
  caption?: string;
}

export type VinylDeckMode = 'sleeve-vinyl' | 'turntable';

export type VinylTurntableFinish =
  | 'brushed-silver'
  | 'obsidian-black'
  | 'champagne-gold'
  | 'midnight-slate'
  | 'copper-studio';

export type VinylTonearmFinish = 'obsidian-chrome' | 'brushed-silver' | 'gold-brass';

export interface VinylPlayerConfig {
  themePreset: VinylThemePreset;
  deckMode?: VinylDeckMode;
  turntableFinish?: VinylTurntableFinish;
  turntableTonearmFinish?: VinylTonearmFinish;
  turntableStrobeColor?: string;
  turntablePowerLedColor?: string;
  turntableShowControls?: boolean;
  surfaceColor: string;
  inkColor: string;
  mutedColor: string;
  accentColor: string;
  waveformPlayedColor: string;
  waveformIdleColor: string;
  playButtonBg: string;
  playButtonInk: string;
  serifFont: string;
  transparentBackground: boolean;
  fullWidth: boolean;
  borderRadiusPx: number;
  sideMode: VinylSideMode;
  sidePosition: 'right' | 'left';
  defaultSideTab: 'covers' | 'playlist';
  coverGridTitle: string;
  playlistTitle: string;
  transitionStyle: VinylTransitionStyle;
  transitionDurationMs: number;
  activeTrackHighlight: VinylHighlightStyle;
  vinylReflectionIntensity: number;
  vinylSpinRpm: number;
  showFullscreenButton: boolean;
  showCoverExpandBadge: boolean;
  showBpm: boolean;
  showDuration: boolean;
  tracks: VinylTrackItem[];
}

export type MusicAnimatorVisualId =
  // 25 Core Signature Visuals (directly modeled on the user's reference illustrations, zero text)
  | 'dna_helix'
  | 'mixer_faders'
  | 'ridgeline_peaks'
  | 'radar_sweep'
  | 'radial_pie_meter'
  | 'internal_globe'
  | 'dotted_orb'
  | 'phase_vectorscope'
  | 'treemap_blocks'
  | 'tilted_grid_matrix'
  | 'event_lanes'
  | 'layered_dunes'
  | 'flow_ribbon_brush'
  | 'orbital_globe'
  | 'contour_vortex'
  | 'magnetic_dipoles'
  | 'karman_vortex_street'
  | 'polar_eq_rings'
  | 'arc_tachometer'
  | 'isometric_voxel_city'
  | 'neural_synapse'
  | 'target_array'
  | 'step_sequencer_score'
  | 'gravity_funnel'
  | 'grain_nebula'
  // 20 Additional Reactive Visuals built in the same calibrated aesthetic
  | 'harmonic_spirograph'
  | 'pendulum_wave_array'
  | 'cymatics_chladni'
  | 'voronoi_pulse_cells'
  | 'lissajous_ribbon_knot'
  | 'polar_aurora_curtain'
  | 'seismic_drum_recorder'
  | 'prism_refraction_beams'
  | 'hex_honeycomb_eq'
  | 'orbit_orrery_rings'
  | 'moire_interference'
  | 'waterfall_spectrogram'
  | 'oscilloscope_ribbon_3d'
  | 'constellation_mesh'
  | 'pulse_rings_sonar'
  | 'kinetic_bar_mirror'
  | 'radial_string_harp'
  | 'fluid_ripple_caustics'
  | 'quantum_lattice_cube'
  | 'laser_tunnel_rings';

export type MusicAnimatorCategory =
  | 'waves'
  | 'geometry'
  | 'meters'
  | 'organic';

export type MusicAnimatorPalettePreset =
  | 'obsidian-amber'
  | 'midnight-cyan'
  | 'solar-crimson'
  | 'emerald-telemetry'
  | 'ultraviolet-noir'
  | 'monochrome-lab'
  | 'warm-linen'
  | 'arctic-ice'
  | 'tokyo-neon'
  | 'blood-moon'
  | 'forest-moss'
  | 'sahara-gold'
  | 'cobalt-blueprint'
  | 'sakura-dusk'
  | 'acid-lime'
  | 'deep-abyss'
  | 'copper-foundry'
  | 'vapor-orchid'
  | 'glacier-mint'
  | 'terracotta-clay'
  | 'crimson-velvet'
  | 'electric-indigo'
  | 'phosphor-crt'
  | 'champagne-noir'
  | 'nordic-frost'
  | 'ember-forge'
  | 'teal-telemetry'
  | 'lavender-haze'
  | 'graphite-lime'
  | 'sunset-coral'
  | 'jade-dynasty'
  | 'royal-amethyst'
  | 'storm-slate'
  | 'golden-hour'
  | 'cyber-magenta'
  | 'olive-tactical'
  | 'iceberg-steel'
  | 'rose-quartz'
  | 'matrix-emerald'
  | 'ivory-charcoal';

export type MusicAnimatorTransition =
  | 'crossfade'
  | 'slide'
  | 'zoom-morph'
  | 'wipe'
  | 'iris';

export interface MusicAnimatorTimelineClip {
  id: string;
  visualId: MusicAnimatorVisualId;
  durationSec: number;
  beatCount: number;
  transition: MusicAnimatorTransition;
  intensity: number;
  speed: number;
}

export interface MusicAnimatorConfig {
  activeVisualId: MusicAnimatorVisualId;
  useTimeline: boolean;
  timelineTrigger: 'time' | 'beats';
  timelineLoop: boolean;
  timelineAutoplay: boolean;
  clips: MusicAnimatorTimelineClip[];
  transitionStyle: MusicAnimatorTransition;
  transitionDurationMs: number;
  palettePreset: MusicAnimatorPalettePreset;
  backgroundColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  transparentBackground: boolean;
  fullWidth: boolean;
  heightPx: number;
  borderRadiusPx: number;
  sensitivity: number;
  smoothing: number;
  beatPunch: number;
  motionSpeed: number;
  density: number;
  glowIntensity: number;
  ambientIdleMotion: boolean;
  enableSwipe: boolean;
  showNavArrows: boolean;
  showDotBar: boolean;
  showFullscreenButton: boolean;
  showAudioSourceBadge: boolean;
  listenToAllPageAudio: boolean;
  fallbackAudioUrl: string;
}




