import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  History,
  RotateCcw,
  Link2,
  CreditCard,
  Sliders,
  CheckCircle2,
  Paperclip,
  Send,
  Bold,
  Italic,
  Heading2,
  List,
  Quote,
  ChevronLeft,
  ChevronRight,
  X,
  Film,
  Play,
  FileJson2,
  ShieldCheck,
  Image as ImageIcon,
  Eye,
  EyeOff,
  AlertTriangle,
  FolderOpen,
  GripVertical,
} from 'lucide-react';
import type {
  BaseEntry,
  CaptchaChallengeMode,
  CaptchaDifficulty,
  CmsStateBundle,
  ContentBlock,
  ContentBlockType,
  EditorMode,
  EntryCaptchaConfig,
  EntryRevision,
  EntryStatus,
  ImageEffectsConfig,
  LayoutGridConfig,
  MediaItem,
  PageEntry,
  PostEntry,
  ResizableBoxConfig,
  ScrollEffectType,
  TabsBlockConfig,
} from '../types/cms';
import {
  computeInboundLinks,
  getVisibleBlueprintFields,
  normalizeArrayFieldValue,
  slugify,
} from '../utils/blueprints';
import { isVideoUrl, markdownToSafeHtml } from '../utils/content';
import { normalizeEntryCaptcha } from '../utils/captcha';
import { buildImageFilterCss, hasActiveImageEffects } from '../utils/effects';
import { buildGeometricClipPath } from '../utils/masks';
import { buildSingleEntryJson } from '../utils/jsonExport';
import { ChartBlockEditor, createDefaultChartConfig } from './ChartBlockEditor';
import { EmojiPickerButton } from './EmojiPicker';
import { ImageEffectsModal } from './ImageEffectsModal';
import { PlyrMediaPlayer } from './PlyrMediaPlayer';
import {
  FlexGalleryBlockEditor,
  GridMosaicBlockEditor,
  OsmMapBlockEditor,
  TimelineBlockEditor,
} from './RichBlockEditors';
import {
  VisualTimelineBlockEditor,
  createDefaultVisualTimelineData,
} from './VisualTimelineBlockEditor';
import { MusicPlayerBlockEditor } from './MusicPlayerBlock';
import { createDefaultMusicPlayerConfig } from '../utils/musicPlayer';
import { QrCodeBlockEditor } from './QrCodeBlockEditor';
import { AssetTickerBlockEditor } from './AssetTickerBlockEditor';
import { StockTickerBlockEditor } from './StockTickerBlockEditor';
import {
  CtaButtonBlockEditor,
  HrSeparatorBlockEditor,
  LayoutGridBlockEditor,
  ResizableBoxBlockEditor,
  ResponsiveEmbedBlockEditor,
  ShareButtonsBlockEditor,
  SocialEmbedBlockEditor,
} from './ModernBlocksEditors';
import { VideoHeroBlockEditor } from './VideoHeroBlockEditor';
import { createDefaultVideoHeroConfig } from '../utils/videoHero';
import { FullscreenMediaBlockEditor } from './FullscreenMediaBlockEditor';
import {
  createDefaultFullscreenMediaConfig,
  normalizeFullscreenMediaConfig,
} from '../utils/fullscreenMedia';
import { ThreeJsSceneBlockEditor } from './ThreeJsSceneBlockEditor';
import { createDefaultThreeJsSceneConfig } from '../utils/threeJsScene';
import { AudioReaderBlockEditor } from './AudioReaderBlockEditor';
import { createDefaultAudioReaderConfig } from '../utils/audioReader';
import { MainMenuBlockEditor } from './MainMenuBlockEditor';
import { createDefaultMainMenuBlock } from '../utils/mainMenuBlock';
import { VideoStoriesBlockEditor } from './VideoStoriesBlockEditor';
import { createDefaultVideoStoriesConfig } from '../utils/videoStories';
import { Carousel3dBlockEditor } from './Carousel3dBlockEditor';
import { createDefaultCarousel3dConfig } from '../utils/carousel3d';
import { KineticTextBlockEditor } from './KineticTextBlockEditor';
import { createDefaultKineticTextConfig } from '../utils/kineticTextAnimation';
import { buildRevisionBulletSummary } from '../utils/revisionDiff';
import { ImgAutoParallaxControls, ImgAutoParallaxPreview } from './ImgAutoParallaxPreview';
import { normalizeImgAutoParallaxConfig } from '../utils/imgAutoParallax';
import {
  PIXEL_IMAGE_GRID_PRESETS,
  computePixelImageTiles,
  createDefaultCtaButton,
  createDefaultHrSeparator,
  createDefaultLayoutGrid,
  createDefaultResizableBox,
  createDefaultResponsiveEmbed,
  createDefaultShareButtons,
  createDefaultSocialEmbed,
  normalizeBlockFrame,
  normalizePixelImageConfig,
} from '../utils/advancedBlocks';
import { createDefaultQrCodeConfig } from '../utils/qrStudio';
import { createDefaultAssetTickerConfig } from '../utils/assetTicker';
import { createDefaultStockTickerConfig } from '../utils/stockTicker';
import {
  FlickitySliderBlockEditor,
  InfiniteScrollBlockEditor,
  PollBlockEditor,
  TabsBlockEditor,
} from './InteractiveBlocksEditors';
import {
  createDefaultFlickitySlider,
  createDefaultInfiniteScroll,
  createDefaultPollBlock,
  createDefaultTabsBlock,
} from '../utils/interactiveBlocks';
import {
  AnnouncementBarBlockEditor,
  BubbleAnimationBlockEditor,
  CardStackBlockEditor,
  CountdownBlockEditor,
  ExpandableCardBlockEditor,
  FloatingButtonsBlockEditor,
  IconShowcaseBlockEditor,
  ImageCompareBlockEditor,
  LottieBlockEditor,
  MetricCardBlockEditor,
  SplitButtonBlockEditor,
} from './UiArcBlocksEditors';
import {
  createDefaultAnnouncementBarConfig,
  createDefaultBubbleAnimationConfig,
  createDefaultCardStackConfig,
  createDefaultCountdownBlockConfig,
  createDefaultExpandableCardConfig,
  createDefaultFloatingButtonsConfig,
  createDefaultIconShowcaseConfig,
  createDefaultImageCompareConfig,
  createDefaultLottieBlockConfig,
  createDefaultMetricCardConfig,
  createDefaultSplitButtonConfig,
} from '../utils/uiArcBlocks';
import {
  BackgroundBlockEditor,
  ChromaticImageControls,
  DisintegratingGalleryBlockEditor,
  LampEffectBlockEditor,
  Pin3dBlockEditor,
} from './VisualBlocksEditors';
import {
  normalizeBackgroundBlock,
  normalizeChromaticImage,
  normalizeDisintegratingGallery,
  normalizeHeroParallax,
  normalizeLampEffect,
  normalizePin3d,
} from '../utils/visualBlocks';

import {
  MediaLibraryPickerModal,
  type MediaPickerKind,
} from './MediaLibraryPickerModal';
import { AnimatedLottieIcon } from './AnimatedLottieIcon';
import { reorderArrayByIndex } from '../utils/dragReorder';

interface EntryEditorProps {
  kind: 'post' | 'page';
  entry: PostEntry | PageEntry;
  state: CmsStateBundle;
  isNew: boolean;
  onSave: (draft: PostEntry | PageEntry, revisionNote: string) => Promise<PostEntry | PageEntry | void>;
  onUpdateRevisions?: (revisions: EntryRevision[]) => Promise<void>;
  onCancel: () => void;
  onOpenPreview?: (route: string) => void;
  registerLeaveGuard?: (guard: ((proceed: () => void) => void) | null) => void;
}

function buildContentSnapshot(e: PostEntry | PageEntry): string {
  return JSON.stringify({
    title: e.title,
    slug: e.slug,
    monthFolder: e.monthFolder,
    status: e.type === 'post' && e.status === 'scheduled' ? 'draft' : e.status,
    hidden: Boolean(e.hidden),
    scheduledAt: e.type === 'page' ? e.scheduledAt || '' : '',
    excerpt: e.excerpt,
    editorMode: e.editorMode,
    contentMarkdown: e.contentMarkdown,
    contentHtml: e.contentHtml,
    blocks: e.blocks,
    heroImage: e.heroImage,
    heroParallax: e.heroParallax || null,
    categoryIds: e.categoryIds,
    tags: e.tags,
    showTagsAtEnd: e.showTagsAtEnd ?? null,
    authorId: e.authorId,
    blueprintId: e.blueprintId,
    customFields: e.customFields,
    customFile: e.customFile || null,
    captcha: e.captcha || null,
    seo: e.seo,
    workflow: {
      preCommitRewriteRule: e.workflow.preCommitRewriteRule,
      revalidateOnPublish: e.workflow.revalidateOnPublish,
      notifyWebhookUrl: e.workflow.notifyWebhookUrl,
    },
    ...(e.type === 'post'
      ? {
          featured: e.featured,
          showPostNavigation: e.showPostNavigation ?? null,
          paywall: e.paywall,
        }
      : {
          parentId: e.parentId,
          template: e.template,
        }),
  });
}

const BLOCK_OPTIONS: Array<{
  type: ContentBlockType;
  label: string;
  group: 'Core' | 'Layout & UI' | 'Media & Embeds' | 'Data & Finance';
  pluginId?: string;
}> = [
  { type: 'heading', label: 'Heading', group: 'Core' },
  { type: 'paragraph', label: 'Paragraph', group: 'Core' },
  { type: 'quote', label: 'Quote', group: 'Core' },
  { type: 'callout', label: 'Callout', group: 'Core' },
  { type: 'code', label: 'Code', group: 'Core' },
  { type: 'array_list', label: 'Key-Value List', group: 'Core' },
  { type: 'infinite_scroll', label: 'Infinite Scroll Posts', group: 'Core' },
  { type: 'kinetic_text', label: 'Text Animation (36 Kinetic)', group: 'Core' },
  { type: 'hr_separator', label: 'HR Separator', group: 'Layout & UI' },
  { type: 'main_menu', label: 'Main Menu (Radix + Reka)', group: 'Layout & UI' },
  { type: 'background', label: 'Background Studio', group: 'Layout & UI' },
  { type: 'lamp_effect', label: 'Lamp Effect', group: 'Layout & UI' },
  { type: 'pin_3d', label: '3D Pin Card', group: 'Layout & UI' },
  { type: 'layout_grid', label: 'Rows & Columns', group: 'Layout & UI' },
  { type: 'resizable_box', label: 'Resizable Box', group: 'Layout & UI' },
  { type: 'tabs', label: 'Tabbed Sections', group: 'Layout & UI' },
  { type: 'poll', label: 'Interactive Poll', group: 'Layout & UI' },
  { type: 'cta_button', label: 'Action Button', group: 'Layout & UI' },
  { type: 'split_button', label: 'Split Button', group: 'Layout & UI' },
  { type: 'floating_buttons', label: 'Floating Buttons', group: 'Layout & UI' },
  { type: 'expandable_card', label: 'Expandable Card', group: 'Layout & UI' },
  { type: 'card_stack', label: 'Card Stack & Roller', group: 'Layout & UI' },
  { type: 'bubble_animation', label: 'Floating Pets Animation', group: 'Layout & UI' },
  { type: 'announcement_bar', label: 'Announcement Bar', group: 'Layout & UI' },
  { type: 'countdown', label: 'Countdown Timer', group: 'Layout & UI' },
  { type: 'icon_showcase', label: 'Icon Library', group: 'Layout & UI' },
  { type: 'share_buttons', label: 'Sharing Buttons', group: 'Layout & UI' },
  { type: 'qr_code', label: 'QR Code Studio', group: 'Layout & UI' },
  { type: 'image', label: 'Image', group: 'Media & Embeds' },
  { type: 'video_hero', label: 'Video Hero', group: 'Media & Embeds' },
  { type: 'video_stories', label: 'Video Stories (Swipe)', group: 'Media & Embeds' },
  { type: 'carousel_3d', label: '3D Carousel', group: 'Media & Embeds' },
  { type: 'fullscreen_media', label: 'Fullscreen Media Background', group: 'Media & Embeds' },
  { type: 'threejs_scene', label: 'Three.js 3D Scene', group: 'Media & Embeds' },
  { type: 'image_compare', label: 'Image Compare', group: 'Media & Embeds' },
  { type: 'lottie', label: 'Lottie Animation', group: 'Media & Embeds' },
  { type: 'gallery', label: 'Media Gallery', group: 'Media & Embeds' },
  { type: 'flex_gallery', label: 'Flex Gallery', group: 'Media & Embeds', pluginId: 'plg-flex-gallery' },
  { type: 'grid_mosaic', label: 'Grid Mosaic', group: 'Media & Embeds', pluginId: 'plg-grid-mosaic' },
  { type: 'disintegrating_gallery', label: 'Disintegrating Gallery', group: 'Media & Embeds' },
  { type: 'flickity_slider', label: 'Flickity Slider', group: 'Media & Embeds' },
  { type: 'music_player', label: 'Music Player', group: 'Media & Embeds' },
  { type: 'audio_reader', label: 'Reader', group: 'Media & Embeds' },
  { type: 'media', label: 'Plyr Audio/Video', group: 'Media & Embeds' },
  { type: 'responsive_embed', label: 'Responsive Embed', group: 'Media & Embeds' },
  { type: 'social_embed', label: 'Social Embed', group: 'Media & Embeds' },
  { type: 'animation', label: 'Animator Embed', group: 'Media & Embeds' },
  { type: 'custom_file', label: 'Custom File', group: 'Media & Embeds' },
  { type: 'metric_card', label: 'Metric Card', group: 'Data & Finance' },
  { type: 'asset_ticker', label: 'Bank & Crypto Ticker', group: 'Data & Finance' },
  { type: 'stock_ticker', label: 'Metric & Stock Ticker', group: 'Data & Finance' },
  { type: 'charts', label: 'Charts & Maps', group: 'Data & Finance', pluginId: 'plg-charts' },
  { type: 'visual_timeline', label: 'Visual Timeline', group: 'Data & Finance' },
  { type: 'timeline', label: 'Timeline', group: 'Data & Finance', pluginId: 'plg-timeline' },
  { type: 'map', label: 'OpenStreetMap', group: 'Data & Finance', pluginId: 'plg-osm-map' },
];

export const EntryEditor: React.FC<EntryEditorProps> = ({
  kind,
  entry,
  state,
  isNew,
  onSave,
  onUpdateRevisions,
  onCancel,
  onOpenPreview,
  registerLeaveGuard,
}) => {
  const normalizedInitialEntry = useMemo<PostEntry | PageEntry>(
    () =>
      kind === 'post' && entry.status === 'scheduled'
        ? { ...entry, status: 'draft', scheduledAt: undefined }
        : entry,
    [entry, kind]
  );

  const [draft, setDraft] = useState<PostEntry | PageEntry>(normalizedInitialEntry);
  const [baselineSnapshot, setBaselineSnapshot] = useState<string>(() =>
    buildContentSnapshot(normalizedInitialEntry)
  );
  const [sideTab, setSideTab] = useState<'details' | 'blueprint' | 'seo' | 'revisions' | 'links'>('details');
  const [revisionNote, setRevisionNote] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [selectedRevIds, setSelectedRevIds] = useState<string[]>([]);
  const [editingRevId, setEditingRevId] = useState<string | null>(null);
  const [editingRevNote, setEditingRevNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [workflowMsg, setWorkflowMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [effectsTarget, setEffectsTarget] = useState<{
    blockId: string;
    title: string;
    url: string;
    initialEffects?: ImageEffectsConfig;
    onSaveEffects: (fx: ImageEffectsConfig) => void;
  } | null>(null);
  const [pixelReplaySeed, setPixelReplaySeed] = useState<Record<string, number>>({});
  const [videoDraftByBlock, setVideoDraftByBlock] = useState<
    Record<string, { url: string; posterUrl: string; caption: string }>
  >({});
  const [mediaPicker, setMediaPicker] = useState<{
    title: string;
    subtitle?: string;
    accept: MediaPickerKind;
    multiple?: boolean;
    selectedUrls?: string[];
    onSelect: (items: MediaItem[]) => void;
  } | null>(null);
  const [nestedAddTypeByContainer, setNestedAddTypeByContainer] = useState<
    Record<string, ContentBlockType>
  >({});
  const [pendingLeaveAction, setPendingLeaveAction] = useState<(() => void) | null>(null);
  const [dragBlockIdx, setDragBlockIdx] = useState<number | null>(null);
  const [dropBlockIdx, setDropBlockIdx] = useState<number | null>(null);

  const isDirty = useMemo(
    () => buildContentSnapshot(draft) !== baselineSnapshot,
    [draft, baselineSnapshot]
  );
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  // Sync draft whenever the server returns a newer persisted revision snapshot or entry changes
  useEffect(() => {
    setDraft(normalizedInitialEntry);
    setBaselineSnapshot(buildContentSnapshot(normalizedInitialEntry));
  }, [
    normalizedInitialEntry.id,
    normalizedInitialEntry.updatedAt,
    normalizedInitialEntry.revisionCounter,
    normalizedInitialEntry.revisions.length,
  ]);

  const requestLeave = useCallback((proceed: () => void) => {
    if (isDirtyRef.current) {
      setPendingLeaveAction(() => proceed);
    } else {
      proceed();
    }
  }, []);

  useEffect(() => {
    if (!registerLeaveGuard) return;
    registerLeaveGuard(requestLeave);
    return () => registerLeaveGuard(null);
  }, [registerLeaveGuard, requestLeave]);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const availableBlueprints = state.blueprints.filter(
    (bp) => bp.appliesTo === kind || bp.appliesTo === 'both'
  );
  const activeBlueprint =
    availableBlueprints.find((bp) => bp.id === draft.blueprintId) || availableBlueprints[0];

  const visibleBlueprintFields = useMemo(() => {
    if (!activeBlueprint) return [];
    return getVisibleBlueprintFields(activeBlueprint.fields, draft.customFields || {});
  }, [activeBlueprint, draft.customFields]);

  const inboundLinks = useMemo(
    () => computeInboundLinks(draft.id, draft.slug, kind, state.posts, state.pages),
    [draft.id, draft.slug, kind, state.posts, state.pages]
  );

  const entryAliases = useMemo(
    () => state.aliases.filter((a) => a.entryId === draft.id),
    [state.aliases, draft.id]
  );

  const setField = <K extends keyof BaseEntry>(key: K, val: BaseEntry[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const createBlockTemplate = (type: ContentBlockType): ContentBlock => {
    const visualMedia = state.media.filter(
      (m) => m.kind === 'image' || m.kind === 'vector' || m.kind === 'animated'
    );
    return {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      data:
        type === 'heading'
          ? { level: 2, text: 'Section Heading' }
          : type === 'paragraph'
            ? { text: '' }
            : type === 'image'
              ? { url: visualMedia[0]?.url || '', alt: '', caption: '' }
              : type === 'gallery'
                ? (state.galleries && state.galleries.length > 0
                    ? {
                        galleryId: state.galleries[0].id,
                        columns: state.galleries[0].columns || 3,
                        images: [],
                      }
                    : {
                        columns: 3,
                        images: visualMedia
                          .slice(0, 2)
                          .map((m) => ({ url: m.url, alt: m.alt, caption: m.caption })),
                      })
                : type === 'flex_gallery'
                  ? {
                      flexHeightPx: 420,
                      flexSlides: visualMedia.slice(0, 3).map((m, idx) => ({
                        id: `fg-${Date.now()}-${idx}`,
                        title: m.title,
                        subtitle: m.caption || 'Click or hover to expand panel',
                        url: m.url,
                        alt: m.alt || m.title,
                      })),
                    }
                  : type === 'grid_mosaic'
                    ? {
                        mosaicColumns: 4,
                        mosaicGapPx: 14,
                        mosaicRowHeightPx: 170,
                        mosaicTiles: visualMedia.slice(0, 4).map((m, idx) => ({
                          id: `mt-${Date.now()}-${idx}`,
                          url: m.url,
                          alt: m.alt || m.title,
                          caption: m.title,
                          colSpan: idx === 0 ? 2 : 1,
                          rowSpan: idx === 0 ? 2 : 1,
                        })),
                      }
                    : type === 'timeline'
                      ? {
                          timelineOrientation: 'vertical',
                          timelineScrollable: true,
                          timelineMaxHeightPx: 420,
                          timelineItems: [
                            {
                              id: `tl-${Date.now()}-1`,
                              date: '2025 Q1',
                              title: 'Concept & Material Studies',
                              subtitle: 'Initial architectural sketches',
                              description: 'Explored timber joinery, thermal envelope, and north-light apertures.',
                              badge: 'Phase 1',
                            },
                            {
                              id: `tl-${Date.now()}-2`,
                              date: '2025 Q4',
                              title: 'Fabrication & Completion',
                              subtitle: 'On-site assembly',
                              description: 'Completed cantilevered oak framing and published the companion monograph.',
                              badge: 'Launch',
                            },
                          ],
                        }
                      : type === 'visual_timeline'
                        ? createDefaultVisualTimelineData(state.media)
                        : type === 'map'
                        ? {
                            mapLat: state.globals.map?.lat ?? 47.3724,
                            mapLng: state.globals.map?.lng ?? 8.5423,
                            mapZoom: state.globals.map?.zoom ?? 14,
                            mapLabel: state.globals.map?.label || 'Verselio Studio — Zurich',
                            mapHeightPx: 360,
                          }
                        : type === 'charts'
                          ? { chartConfig: createDefaultChartConfig('bar') }
                          : type === 'music_player'
                            ? { musicPlayer: createDefaultMusicPlayerConfig(state.media) }
                            : type === 'hr_separator'
                              ? { hrSeparator: createDefaultHrSeparator() }
                              : type === 'responsive_embed'
                                ? { responsiveEmbed: createDefaultResponsiveEmbed() }
                                : type === 'social_embed'
                                  ? { socialEmbed: createDefaultSocialEmbed() }
                                  : type === 'cta_button'
                                    ? { ctaButton: createDefaultCtaButton() }
                                    : type === 'share_buttons'
                                      ? { shareButtons: createDefaultShareButtons() }
                                      : type === 'qr_code'
                                        ? { qrCode: createDefaultQrCodeConfig() }
                                        : type === 'layout_grid'
                                          ? { layoutGrid: createDefaultLayoutGrid('50-50') }
                                          : type === 'resizable_box'
                                            ? { resizableBox: createDefaultResizableBox() }
                                            : type === 'asset_ticker'
                                              ? { assetTicker: createDefaultAssetTickerConfig() }
                                              : type === 'stock_ticker'
                                                ? { stockTicker: createDefaultStockTickerConfig() }
                                                : type === 'flickity_slider'
                                                ? { flickitySlider: createDefaultFlickitySlider(state.media) }
                                                : type === 'infinite_scroll'
                                                  ? { infiniteScroll: createDefaultInfiniteScroll() }
                                                  : type === 'tabs'
                                                    ? { tabsBlock: createDefaultTabsBlock() }
                                                    : type === 'poll'
                                                      ? { pollBlock: createDefaultPollBlock() }
                                                      : type === 'background'
                                                        ? { backgroundBlock: normalizeBackgroundBlock() }
                                                        : type === 'lamp_effect'
                                                          ? { lampEffect: normalizeLampEffect() }
                                                          : type === 'pin_3d'
                                                            ? {
                                                                pin3d: normalizePin3d({
                                                                  imageUrl: visualMedia[0]?.url || '',
                                                                }),
                                                              }
                                                            : type === 'disintegrating_gallery'
                                                              ? {
                                                                  disintegratingGallery:
                                                                    normalizeDisintegratingGallery({
                                                                      items: visualMedia.slice(0, 4).map((m, idx) => ({
                                                                        id: `dg-${Date.now()}-${idx}`,
                                                                        url: m.url,
                                                                        title: m.title,
                                                                        subtitle: m.caption || '',
                                                                        alt: m.alt || m.title,
                                                                      })),
                                                                    }),
                                                                }
                                                              : type === 'split_button'
                                                                ? { splitButton: createDefaultSplitButtonConfig() }
                                                                : type === 'floating_buttons'
                                                                  ? { floatingButtons: createDefaultFloatingButtonsConfig() }
                                                                  : type === 'expandable_card'
                                                                    ? (() => {
                                                                        const ec = createDefaultExpandableCardConfig();
                                                                        if (visualMedia[0]?.url && ec.items[0]) {
                                                                          ec.items[0] = { ...ec.items[0], imageUrl: visualMedia[0].url };
                                                                        }
                                                                        return { expandableCard: ec };
                                                                      })()
                                                                    : type === 'bubble_animation'
                                                                      ? { bubbleAnimation: createDefaultBubbleAnimationConfig() }
                                                                      : type === 'lottie'
                                                                        ? { lottieBlock: createDefaultLottieBlockConfig() }
                                                                        : type === 'icon_showcase'
                                                                          ? { iconShowcase: createDefaultIconShowcaseConfig() }
                                                                          : type === 'announcement_bar'
                                                                            ? { announcementBar: createDefaultAnnouncementBarConfig() }
                                                                            : type === 'countdown'
                                                                              ? { countdownBlock: createDefaultCountdownBlockConfig() }
                                                                              : type === 'metric_card'
                                                                                ? { metricCard: createDefaultMetricCardConfig() }
                                                                                : type === 'image_compare'
                                                                                  ? {
                                                                                      imageCompare: {
                                                                                        ...createDefaultImageCompareConfig(),
                                                                                        beforeUrl: visualMedia[0]?.url || '',
                                                                                        afterUrl:
                                                                                          visualMedia[1]?.url ||
                                                                                          visualMedia[0]?.url ||
                                                                                          '',
                                                                                      },
                                                                                    }
                                                                                  : type === 'card_stack'
                                                                                    ? { cardStack: createDefaultCardStackConfig() }
                                                                                    : type === 'video_hero'
                                                                                      ? (() => {
                                                                                          const firstVideo = state.media.find(
                                                                                            (m) =>
                                                                                              m.kind === 'video' ||
                                                                                              /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(m.url)
                                                                                          );
                                                                                          return {
                                                                                            videoHero: createDefaultVideoHeroConfig(
                                                                                              firstVideo?.url || ''
                                                                                            ),
                                                                                          };
                                                                                        })()
                                                                                      : type === 'fullscreen_media'
                                                                                        ? (() => {
                                                                                            const firstVideo = state.media.find(
                                                                                              (m) =>
                                                                                                m.kind === 'video' ||
                                                                                                /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(m.url)
                                                                                            );
                                                                                            const firstImg = visualMedia[0];
                                                                                            return {
                                                                                              fullscreenMedia: createDefaultFullscreenMediaConfig(
                                                                                                firstVideo?.url || firstImg?.url || '',
                                                                                                firstVideo ? 'video' : 'image'
                                                                                              ),
                                                                                            };
                                                                                          })()
                                                                                        : type === 'threejs_scene'
                                                                                          ? {
                                                                                              threeJsScene: createDefaultThreeJsSceneConfig(),
                                                                                            }
                                                                                          : type === 'audio_reader'
                                                                                            ? (() => {
                                                                                                const firstAudio = state.media.find(
                                                                                                  (m) =>
                                                                                                    m.kind === 'audio' ||
                                                                                                    /\.(mp3|wav|ogg|m4a|flac|aac)(\?|$)/i.test(
                                                                                                      m.url
                                                                                                    )
                                                                                                );
                                                                                                 return {
                                                                                                  audioReader: createDefaultAudioReaderConfig(
                                                                                                    firstAudio?.url || '/api/media/demo-audio',
                                                                                                    firstAudio
                                                                                                      ? firstAudio.filename.replace(/\.[^.]+$/, '')
                                                                                                      : 'Audio Track'
                                                                                                  ),
                                                                                                };
                                                                                              })()
                                                                                            : type === 'main_menu'
                                                                                              ? {
                                                                                                  mainMenu: createDefaultMainMenuBlock(),
                                                                                                }
                                                                                              : type === 'video_stories'
                                                                                                ? (() => {
                                                                                                    const vids = state.media.filter(
                                                                                                      (m) =>
                                                                                                        m.kind === 'video' ||
                                                                                                        /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(
                                                                                                          m.url
                                                                                                        )
                                                                                                    );
                                                                                                    return {
                                                                                                      videoStories: createDefaultVideoStoriesConfig(
                                                                                                        vids
                                                                                                          .slice(0, 3)
                                                                                                          .map((v) => ({
                                                                                                            url: v.url,
                                                                                                            title: v.title || v.filename,
                                                                                                          }))
                                                                                                      ),
                                                                                                    };
                                                                                                  })()
                                                                                                : type === 'carousel_3d'
                                                                                                  ? {
                                                                                                      carousel3d: createDefaultCarousel3dConfig(
                                                                                                        visualMedia
                                                                                                          .slice(0, 5)
                                                                                                          .map((img) => ({
                                                                                                            url: img.url,
                                                                                                            title: img.title || img.filename,
                                                                                                          }))
                                                                                                      ),
                                                                                                    }
                                                                                                  : type === 'kinetic_text'
                                                                                                    ? {
                                                                                                        kineticText: createDefaultKineticTextConfig(),
                                                                                                      }
                                                                                                  : type === 'media'
                                                        ? { url: '/api/media/demo-audio', mediaType: 'audio', caption: 'Acoustic recording' }
                                                        : type === 'quote'
                                                          ? { text: '', author: '' }
                                                          : type === 'code'
                                                            ? { language: 'html', text: '' }
                                                            : type === 'callout'
                                                              ? { text: '' }
                                                              : type === 'array_list'
                                                                ? { items: [{ label: 'Key', value: 'Value' }] }
                                                                : type === 'animation'
                                                                  ? { animationId: state.animations[0]?.id || '' }
                                                                  : { fileName: 'specification.pdf', fileUrl: '' },
    };
  };

  const addBlock = (type: ContentBlockType) => {
    const newBlock = createBlockTemplate(type);
    setDraft((prev) => ({ ...prev, blocks: [...prev.blocks, newBlock] }));
  };

  const updateBlock = (id: string, patch: Partial<ContentBlock['data']>) => {
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? { ...b, data: { ...b.data, ...patch } } : b)),
    }));
  };

  const moveBlock = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= draft.blocks.length) return;
    setDraft((prev) => ({ ...prev, blocks: reorderArrayByIndex(prev.blocks, index, target) }));
  };

  const reorderBlock = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setDraft((prev) => ({ ...prev, blocks: reorderArrayByIndex(prev.blocks, fromIdx, toIdx) }));
  };

  const removeBlock = (id: string) => {
    setDraft((prev) => ({ ...prev, blocks: prev.blocks.filter((b) => b.id !== id) }));
  };

  const applyWysiwygWrap = (before: string, after = '') => {
    setDraft((prev) => ({
      ...prev,
      contentHtml: `${prev.contentHtml || ''}${before}text${after}`,
    }));
  };

  const insertEmoji = (emoji: string) => {
    if (draft.editorMode === 'markdown') {
      setDraft((prev) => ({ ...prev, contentMarkdown: `${prev.contentMarkdown} ${emoji}` }));
    } else if (draft.editorMode === 'wysiwyg') {
      setDraft((prev) => ({ ...prev, contentHtml: `${prev.contentHtml} ${emoji}` }));
    } else {
      const lastPara = [...draft.blocks].reverse().find((b) => b.type === 'paragraph' || b.type === 'heading');
      if (lastPara) {
        updateBlock(lastPara.id, { text: `${lastPara.data.text || ''} ${emoji}` });
      } else {
        setDraft((prev) => ({
          ...prev,
          blocks: [...prev.blocks, { id: `blk-${Date.now()}`, type: 'paragraph', data: { text: emoji } }],
        }));
      }
    }
  };

  const runPreCommitRewrite = async (): Promise<boolean> => {
    setSaveError(null);
    if (!draft.title.trim()) {
      setSaveError(`Please enter a ${kind} title before rewriting and validating.`);
      document.getElementById('entry-title')?.focus();
      return false;
    }
    const rule = draft.workflow.preCommitRewriteRule;
    let rewrittenMd = draft.contentMarkdown;
    let rewrittenHtml = draft.contentHtml;
    let rewrittenBlocks = draft.blocks;
    const rewriteBlocksRecursive = (
      list: ContentBlock[],
      mode: 'normalize-headings' | 'strip-obsolete-js'
    ): ContentBlock[] =>
      list.map((b) => {
        let nextData: Record<string, unknown> = { ...b.data };
        if (mode === 'normalize-headings') {
          if (b.type === 'heading' && (!nextData.level || Number(nextData.level) === 1)) {
            nextData.level = 2;
          }
        } else if (mode === 'strip-obsolete-js') {
          for (const key of ['text', 'html', 'code', 'caption', 'subtitle', 'label']) {
            if (typeof nextData[key] === 'string' && /<script/i.test(nextData[key] as string)) {
              nextData[key] = (nextData[key] as string).replace(/<script[\s\S]*?<\/script>/gi, '');
            }
          }
        }
        if (b.type === 'layout_grid' && nextData.layoutGrid && typeof nextData.layoutGrid === 'object') {
          const lg = nextData.layoutGrid as LayoutGridConfig;
          if (Array.isArray(lg.columns)) {
            nextData = {
              ...nextData,
              layoutGrid: {
                ...lg,
                columns: lg.columns.map((col) => ({
                  ...col,
                  blocks: Array.isArray(col.blocks) ? rewriteBlocksRecursive(col.blocks, mode) : col.blocks,
                })),
              },
            };
          }
        } else if (b.type === 'resizable_box' && nextData.resizableBox && typeof nextData.resizableBox === 'object') {
          const rb = nextData.resizableBox as ResizableBoxConfig;
          if (Array.isArray(rb.blocks)) {
            nextData = {
              ...nextData,
              resizableBox: {
                ...rb,
                blocks: rewriteBlocksRecursive(rb.blocks, mode),
              },
            };
          }
        } else if (b.type === 'tabs' && nextData.tabsBlock && typeof nextData.tabsBlock === 'object') {
          const tb = nextData.tabsBlock as TabsBlockConfig;
          if (Array.isArray(tb.tabs)) {
            nextData = {
              ...nextData,
              tabsBlock: {
                ...tb,
                tabs: tb.tabs.map((tab) => ({
                  ...tab,
                  blocks: Array.isArray(tab.blocks) ? rewriteBlocksRecursive(tab.blocks, mode) : tab.blocks,
                })),
              },
            };
          }
        }
        return { ...b, data: nextData };
      });

    if (rule === 'normalize-headings') {
      rewrittenMd = rewrittenMd.replace(/^#\s+/gm, '## ');
      rewrittenHtml = rewrittenHtml
        .replace(/<h1(\b[^>]*)>/gi, '<h2$1>')
        .replace(/<\/h1>/gi, '</h2>');
      rewrittenBlocks = rewriteBlocksRecursive(rewrittenBlocks, 'normalize-headings');
    } else if (rule === 'strip-obsolete-js') {
      rewrittenMd = rewrittenMd.replace(/<script[\s\S]*?<\/script>/gi, '');
      rewrittenHtml = rewrittenHtml.replace(/<script[\s\S]*?<\/script>/gi, '');
      rewrittenBlocks = rewriteBlocksRecursive(rewrittenBlocks, 'strip-obsolete-js');
    }
    const nowIso = new Date().toISOString();
    const safeStatus: EntryStatus =
      kind === 'post' && draft.status === 'scheduled' ? 'draft' : draft.status;
    const rewrittenDraft: PostEntry | PageEntry = {
      ...draft,
      status: safeStatus,
      ...(kind === 'post' ? { scheduledAt: undefined } : {}),
      contentMarkdown: rewrittenMd,
      contentHtml: rewrittenHtml,
      blocks: rewrittenBlocks,
      workflow: {
        ...draft.workflow,
        lastValidatedAt: nowIso,
      },
    };
    setDraft(rewrittenDraft);
    setSaving(true);
    try {
      const saved = await onSave(
        rewrittenDraft,
        revisionNote.trim() || `Rewrite & Validate (${rule === 'none' ? 'HTML5 check' : rule})`
      );
      const effective = saved || rewrittenDraft;
      setDraft(effective);
      setBaselineSnapshot(buildContentSnapshot(effective));
      setRevisionNote('');
      setWorkflowMsg(
        `Pre-commit rewrite, HTML5 validation & Revision #${effective.revisionCounter} saved.`
      );
      setTimeout(() => setWorkflowMsg(null), 4500);
      return true;
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save validated revision.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleCommit = async (overrideStatus?: EntryStatus): Promise<boolean> => {
    setSaveError(null);
    if (!draft.title.trim()) {
      setSaveError(`Please enter a ${kind} title before saving.`);
      document.getElementById('entry-title')?.focus();
      return false;
    }
    setSaving(true);
    try {
      const requestedStatus = overrideStatus ?? draft.status;
      const targetStatus: EntryStatus =
        kind === 'post' && requestedStatus === 'scheduled' ? 'draft' : requestedStatus;
      const toSave: PostEntry | PageEntry = {
        ...draft,
        status: targetStatus,
        ...(kind === 'post' ? { scheduledAt: undefined } : {}),
        workflow: {
          ...draft.workflow,
          lastDeployedAt: targetStatus === 'published' ? new Date().toISOString() : draft.workflow.lastDeployedAt,
        },
      };
      const saved = await onSave(
        toSave,
        revisionNote.trim() || `${targetStatus === 'published' ? 'Published' : 'Saved'} ${toSave.title}`
      );
      const effective = saved || toSave;
      setDraft(effective);
      setBaselineSnapshot(buildContentSnapshot(effective));
      setRevisionNote('');
      setWorkflowMsg(
        targetStatus === 'published'
          ? `Saved & published "${effective.title}" (Rev #${effective.revisionCounter}) and rendered optimized static HTML5.`
          : `Saved ${targetStatus} Revision #${effective.revisionCounter} for "${effective.title}".`
      );
      setTimeout(() => setWorkflowMsg(null), 4500);
      return true;
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : `Failed to save ${kind}.`);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewEntry = async () => {
    if (!onOpenPreview) return;
    if (isDirty && draft.title.trim()) {
      const ok = await handleCommit(draft.status);
      if (!ok) return;
    }
    const cleanSlug = slugify(draft.slug || draft.title || draft.id) || draft.id;
    const targetRoute =
      kind === 'post'
        ? `posts/${cleanSlug}.html`
        : cleanSlug === 'index'
          ? 'index.html'
          : `${cleanSlug}.html`;
    onOpenPreview(targetRoute);
  };

  const handleRecallRevision = (rev: EntryRevision) => {
    setDraft((prev) => ({
      ...prev,
      title: rev.title,
      slug: rev.slug,
      status: rev.status,
      editorMode: rev.editorMode,
      contentMarkdown: rev.contentMarkdown,
      contentHtml: rev.contentHtml,
      blocks: rev.blocks.length > 0 ? rev.blocks : prev.blocks,
    }));
    setRevisionNote(`Recalled Revision #${rev.revNumber}`);
  };

  const handleDeleteRevisions = async (ids: string[]) => {
    const idSet = new Set(ids);
    const remaining = draft.revisions.filter((r) => !idSet.has(r.id));
    setDraft((prev) => ({ ...prev, revisions: remaining }));
    setSelectedRevIds([]);
    if (onUpdateRevisions) await onUpdateRevisions(remaining);
  };

  const handleSaveRevNote = async (revId: string) => {
    const updated = draft.revisions.map((r) => (r.id === revId ? { ...r, note: editingRevNote } : r));
    setDraft((prev) => ({ ...prev, revisions: updated }));
    setEditingRevId(null);
    if (onUpdateRevisions) await onUpdateRevisions(updated);
  };

  const addTag = () => {
    const clean = tagInput.trim();
    if (!clean) return;
    if (!draft.tags.includes(clean)) {
      setDraft((prev) => ({ ...prev, tags: [...prev.tags, clean] }));
    }
    setTagInput('');
  };

  const handleCustomFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((prev) => ({
        ...prev,
        customFile: { name: file.name, url: String(reader.result || ''), mimeType: file.type || 'application/octet-stream' },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleExportEntryJson = () => {
    const { jsonString, filename } = buildSingleEntryJson(draft, state, {
      pretty: true,
      redactPrivateData: true,
    });
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const isPost = draft.type === 'post';

  const getMediaLabel = (url?: string): string => {
    if (!url) return 'No file selected';
    const found = state.media.find((m) => m.url === url);
    if (found) return `${found.title} (${found.filename})`;
    return url.length > 48 ? `${url.slice(0, 45)}...` : url;
  };

  const renderNestedBlocksSection = (
    nestedBlocks: ContentBlock[],
    onChangeBlocks: (next: ContentBlock[]) => void,
    disallowedTypes: ContentBlockType[],
    containerLabel: string,
    depth: number
  ): React.ReactNode => {
    const disallowed = new Set<ContentBlockType>(disallowedTypes);
    if (depth >= 2) {
      disallowed.add('layout_grid');
      disallowed.add('resizable_box');
    }
    const availableOpts = BLOCK_OPTIONS.filter((opt) => {
      if (disallowed.has(opt.type)) return false;
      if (!opt.pluginId) return true;
      const plugin = state.plugins.find((p) => p.id === opt.pluginId);
      return !plugin || plugin.enabled;
    });
    const pickerKey = `${containerLabel}-${depth}`;
    const selectedType = nestedAddTypeByContainer[pickerKey] || availableOpts[0]?.type || 'paragraph';

    const updateNested = (childId: string, patch: Partial<ContentBlock['data']>) => {
      onChangeBlocks(
        nestedBlocks.map((b) => (b.id === childId ? { ...b, data: { ...b.data, ...patch } } : b))
      );
    };

    const moveNested = (index: number, delta: number) => {
      const target = index + delta;
      if (target < 0 || target >= nestedBlocks.length) return;
      const next = [...nestedBlocks];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      onChangeBlocks(next);
    };

    return (
      <div className="space-y-2">
        {nestedBlocks.length === 0 ? (
          <div className="py-4 px-3 text-center text-[11px] text-slate-500 dark:text-slate-400 rounded-md border border-dashed border-slate-300 dark:border-slate-700">
            No blocks inside {containerLabel} yet. Choose any content block below to add it.
          </div>
        ) : (
          nestedBlocks.map((child, cIdx) => (
            <div
              key={child.id}
              className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 capitalize truncate">
                  {cIdx + 1}. {child.type === 'bubble_animation' ? 'Floating Pets Animation' : child.type === 'video_hero' ? 'Video Hero' : child.type === 'video_stories' ? 'Video Stories (Swipe)' : child.type === 'carousel_3d' ? '3D Carousel' : child.type === 'kinetic_text' ? 'Text Animation (36 Kinetic)' : child.type === 'main_menu' ? 'Main Menu (Radix + Reka)' : child.type === 'fullscreen_media' ? 'Fullscreen Media Background' : child.type === 'threejs_scene' ? 'Three.js 3D Scene' : child.type === 'audio_reader' ? 'Reader' : child.type.replace(/_/g, ' ')}
                </span>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={cIdx === 0}
                    onClick={() => moveNested(cIdx, -1)}
                    aria-label={`Move nested block ${cIdx + 1} up`}
                    className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={cIdx === nestedBlocks.length - 1}
                    onClick={() => moveNested(cIdx, 1)}
                    aria-label={`Move nested block ${cIdx + 1} down`}
                    className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeBlocks(nestedBlocks.filter((b) => b.id !== child.id))}
                    aria-label={`Remove nested ${child.type} block`}
                    className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
              {renderBlockBody(child, (patch) => updateNested(child.id, patch), depth)}
            </div>
          ))
        )}

        <div className="flex items-center gap-1.5 pt-1">
          <select
            aria-label={`Select block type to add inside ${containerLabel}`}
            value={selectedType}
            onChange={(e) =>
              setNestedAddTypeByContainer((prev) => ({
                ...prev,
                [pickerKey]: e.target.value as ContentBlockType,
              }))
            }
            className="flex-1 min-w-0 px-2 py-1.5 text-[11px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
          >
            {(['Core', 'Layout & UI', 'Media & Embeds', 'Data & Finance'] as const).map((group) => {
              const items = availableOpts.filter((o) => o.group === group);
              if (items.length === 0) return null;
              return (
                <optgroup key={group} label={group}>
                  {items.map((opt) => (
                    <option key={opt.type} value={opt.type}>
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
          <button
            type="button"
            onClick={() => onChangeBlocks([...nestedBlocks, createBlockTemplate(selectedType)])}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add Block</span>
          </button>
        </div>
      </div>
    );
  };

  const renderBlockBody = (
    block: ContentBlock,
    patchBlock: (patch: Partial<ContentBlock['data']>) => void,
    depth = 0
  ): React.ReactNode => {
    switch (block.type) {
      case 'heading':
        return (
          <div className="flex gap-2">
            <select
              aria-label="Heading level"
              value={block.data.level || 2}
              onChange={(e) => patchBlock({ level: Number(e.target.value) as 2 | 3 | 4 })}
              className="px-2 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value={2}>H2</option>
              <option value={3}>H3</option>
              <option value={4}>H4</option>
            </select>
            <input
              type="text"
              value={block.data.text || ''}
              onChange={(e) => patchBlock({ text: e.target.value })}
              className="w-full px-3 py-2 text-sm font-semibold rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        );

      case 'paragraph':
      case 'callout':
      case 'code':
        return (
          <textarea
            rows={block.type === 'code' ? 4 : 3}
            value={block.data.text || ''}
            onChange={(e) => patchBlock({ text: e.target.value })}
            placeholder={`Enter ${block.type} content...`}
            className={`w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 ${
              block.type === 'code' ? 'font-mono text-xs' : ''
            }`}
          />
        );

      case 'quote':
        return (
          <div className="space-y-2">
            <textarea
              rows={2}
              value={block.data.text || ''}
              onChange={(e) => patchBlock({ text: e.target.value })}
              placeholder="Quote text..."
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            <input
              type="text"
              value={block.data.author || ''}
              onChange={(e) => patchBlock({ author: e.target.value })}
              placeholder="Attribution"
              className="w-full px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        );

      case 'image': {
        const filterCss = buildImageFilterCss(block.data.imageEffects);
        const clipPathCss = buildGeometricClipPath(block.data.imageEffects?.geometricMask);
        const hasFx = hasActiveImageEffects(block.data.imageEffects);
        const pixelCfg = normalizePixelImageConfig(block.data.pixelAnimation);
        const replayTick = pixelReplaySeed[block.id] || 0;
        const previewTiles = pixelCfg.enabled
          ? computePixelImageTiles(pixelCfg, `${block.id}-${replayTick}`)
          : [];
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setMediaPicker({
                      title: 'Choose Image from Media Library',
                      subtitle: 'Select an image, vector, or animated visual to insert.',
                      accept: 'image',
                      multiple: false,
                      selectedUrls: block.data.url ? [block.data.url] : [],
                      onSelect: (items) => {
                        const picked = items[0];
                        if (!picked) return;
                        patchBlock({
                          url: picked.url,
                          alt: block.data.alt || picked.alt || picked.title,
                          caption: block.data.caption || picked.caption || '',
                        });
                      },
                    })
                  }
                  className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-md border border-blue-500/50 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 dark:hover:bg-blue-950/70 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {block.data.url ? getMediaLabel(block.data.url) : 'Choose from Media Library...'}
                  </span>
                </button>
                {block.data.url && (
                  <button
                    type="button"
                    aria-label="Clear image"
                    onClick={() => patchBlock({ url: '' })}
                    className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <input
                type="text"
                value={block.data.caption || ''}
                onChange={(e) => patchBlock({ caption: e.target.value })}
                placeholder="Image caption"
                className="px-2.5 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <button
                type="button"
                disabled={!block.data.url}
                onClick={() =>
                  setEffectsTarget({
                    blockId: block.id,
                    title: block.data.caption || 'Block Image',
                    url: block.data.url || '',
                    initialEffects: block.data.imageEffects,
                    onSaveEffects: (fx) => patchBlock({ imageEffects: fx }),
                  })
                }
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                  hasFx
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{hasFx ? 'Edit Effects & Mask' : 'Effects & Mask'}</span>
              </button>
            </div>

            {/* Optional Full Width (Edge-to-Edge) */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid={`image-fullwidth-toggle-${block.id}`}
                  checked={Boolean(block.data.fullWidth)}
                  onChange={(e) => patchBlock({ fullWidth: e.target.checked })}
                />
                <span>Full Width (Edge-to-Edge 100vw)</span>
              </label>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {block.data.fullWidth ? 'Spans full browser width' : 'Standard editorial column'}
              </span>
            </div>

            {/* Optional img-auto-parallax */}
            <ImgAutoParallaxControls
              value={block.data.autoParallax}
              onChange={(autoParallax) => patchBlock({ autoParallax })}
              compact
            />

            {/* Optional Pixel Image Display Animation */}
            <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pixelCfg.enabled}
                    onChange={(e) =>
                      patchBlock({
                        pixelAnimation: normalizePixelImageConfig({
                          ...pixelCfg,
                          enabled: e.target.checked,
                        }),
                      })
                    }
                  />
                  <span>Pixel Image Display Animation</span>
                </label>
                {pixelCfg.enabled && (
                  <button
                    type="button"
                    onClick={() =>
                      setPixelReplaySeed((prev) => ({
                        ...prev,
                        [block.id]: (prev[block.id] || 0) + 1,
                      }))
                    }
                    className="px-2 py-1 rounded text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
                  >
                    Replay Reveal
                  </button>
                )}
              </div>
              {pixelCfg.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center text-xs">
                  <select
                    value={pixelCfg.gridPreset}
                    onChange={(e) =>
                      patchBlock({
                        pixelAnimation: normalizePixelImageConfig({
                          ...pixelCfg,
                          gridPreset: e.target.value as typeof pixelCfg.gridPreset,
                        }),
                      })
                    }
                    className="px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {Object.entries(PIXEL_IMAGE_GRID_PRESETS).map(([k, meta]) => (
                      <option key={k} value={k}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={pixelCfg.grayscaleAnimation}
                      onChange={(e) =>
                        patchBlock({
                          pixelAnimation: normalizePixelImageConfig({
                            ...pixelCfg,
                            grayscaleAnimation: e.target.checked,
                          }),
                        })
                      }
                    />
                    Grayscale → Color
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <span className="text-[11px] whitespace-nowrap">Delay {pixelCfg.maxDelayMs}ms</span>
                    <input
                      type="range"
                      min={300}
                      max={1800}
                      step={100}
                      value={pixelCfg.maxDelayMs}
                      onChange={(e) =>
                        patchBlock({
                          pixelAnimation: normalizePixelImageConfig({
                            ...pixelCfg,
                            maxDelayMs: Number(e.target.value),
                          }),
                        })
                      }
                      className="w-full"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={pixelCfg.triggerOnScroll}
                      onChange={(e) =>
                        patchBlock({
                          pixelAnimation: normalizePixelImageConfig({
                            ...pixelCfg,
                            triggerOnScroll: e.target.checked,
                          }),
                        })
                      }
                    />
                    Reveal on scroll
                  </label>
                </div>
              )}
            </div>

            <ChromaticImageControls
              value={block.data.chromaticEffect}
              onChange={(chromaticEffect) => patchBlock({ chromaticEffect })}
            />

            {block.data.url && (() => {
              const chrCfg = block.data.chromaticEffect?.enabled
                ? normalizeChromaticImage(block.data.chromaticEffect)
                : null;
              return (
                <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 max-h-48 bg-slate-100 dark:bg-slate-950 p-1 flex justify-center">
                  {chrCfg ? (
                    <div className="relative w-full h-40 overflow-hidden rounded bg-slate-950">
                      <img
                        src={block.data.url}
                        alt={block.data.alt || block.data.caption || 'Chromatic preview'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-55"
                      />
                      <img
                        src={block.data.url}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-75 pointer-events-none"
                        style={{
                          transform: `translate3d(-${chrCfg.intensity}px, 0, 0)`,
                          filter: 'saturate(2.6) hue-rotate(-24deg)',
                        }}
                      />
                      <img
                        src={block.data.url}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-75 pointer-events-none"
                        style={{
                          transform: `translate3d(${chrCfg.intensity}px, 0, 0)`,
                          filter: 'saturate(2.6) hue-rotate(196deg)',
                        }}
                      />
                    </div>
                  ) : pixelCfg.enabled ? (
                    <div
                      key={`${block.id}-${replayTick}-${pixelCfg.gridPreset}`}
                      className="relative w-full h-40 overflow-hidden rounded"
                      style={{
                        clipPath: clipPathCss === 'none' ? undefined : clipPathCss,
                      }}
                    >
                      <img
                        src={block.data.url}
                        alt={block.data.alt || block.data.caption || 'Block image'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-0"
                      />
                      {previewTiles.map((tile, idx) => (
                        <div
                          key={idx}
                          className="absolute inset-0 vsl-admin-pixel-tile"
                          style={{
                            clipPath: tile.clipPath,
                            animationDelay: `${tile.delayMs}ms`,
                          }}
                        >
                          <img
                            src={block.data.url}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-cover ${
                              pixelCfg.grayscaleAnimation ? 'vsl-admin-pixel-color' : ''
                            }`}
                            style={{
                              filter: filterCss === 'none' ? undefined : filterCss,
                              animationDelay: `${Math.round(tile.delayMs * 0.6)}ms`,
                              animationDuration: `${pixelCfg.colorRevealMs}ms`,
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  ) : block.data.autoParallax?.enabled ? (
                    <div className="w-full h-44 rounded overflow-hidden">
                      <ImgAutoParallaxPreview
                        src={block.data.url}
                        alt={block.data.alt || block.data.caption || 'Block image'}
                        config={normalizeImgAutoParallaxConfig(block.data.autoParallax)}
                        className="w-full h-full rounded"
                        imgStyle={{
                          filter: filterCss === 'none' ? undefined : filterCss,
                          clipPath: clipPathCss === 'none' ? undefined : clipPathCss,
                        }}
                      />
                    </div>
                  ) : (
                    <img
                      src={block.data.url}
                      alt={block.data.alt || block.data.caption || 'Block image'}
                      referrerPolicy="no-referrer"
                      style={{
                        filter: filterCss === 'none' ? undefined : filterCss,
                        clipPath: clipPathCss === 'none' ? undefined : clipPathCss,
                      }}
                      className="w-full h-36 object-cover rounded"
                    />
                  )}
                </div>
              );
            })()}
          </div>
        );
      }

      case 'gallery': {
        const savedGalleries = state.galleries || [];
        const photoAssets = state.media.filter(
          (m) => m.kind === 'image' || m.kind === 'vector' || m.kind === 'animated'
        );
        const galleryAssets = state.media.filter(
          (m) =>
            m.kind === 'image' ||
            m.kind === 'vector' ||
            m.kind === 'animated' ||
            m.kind === 'video'
        );
        const linkedGallery = block.data.galleryId
          ? savedGalleries.find((g) => g.id === block.data.galleryId)
          : undefined;
        const linkedSlides = linkedGallery
          ? linkedGallery.mediaIds
              .map((id) => galleryAssets.find((m) => m.id === id))
              .filter((m): m is NonNullable<typeof m> => Boolean(m))
              .map((m) => ({
                kind: m.kind === 'video' ? ('video' as const) : ('image' as const),
                url: m.url,
                posterUrl: m.posterUrl,
                alt: m.alt,
                caption: m.caption,
              }))
          : [];
        const customImages = block.data.images || [];
        const displayImages = linkedGallery ? linkedSlides : customImages;
        const cols = block.data.columns || linkedGallery?.columns || 3;
        const vDraft = videoDraftByBlock[block.id] || {
          url: '',
          posterUrl: '',
          caption: '',
        };

        const setVideoDraft = (patch: Partial<{ url: string; posterUrl: string; caption: string }>) => {
          setVideoDraftByBlock((prev) => ({
            ...prev,
            [block.id]: { ...vDraft, ...patch },
          }));
        };

        const addInlineVideoSlide = () => {
          const cleanUrl = vDraft.url.trim();
          if (!cleanUrl) return;
          const nextImages = [
            ...customImages,
            {
              id: `vid-${Date.now()}`,
              kind: 'video' as const,
              url: cleanUrl,
              posterUrl: vDraft.posterUrl.trim() || undefined,
              alt: vDraft.caption.trim() || 'Gallery video',
              caption: vDraft.caption.trim() || undefined,
            },
          ];
          patchBlock({ galleryId: undefined, images: nextImages });
          setVideoDraft({ url: '', posterUrl: '', caption: '' });
        };

        const moveCustomImage = (idx: number, delta: number) => {
          const target = idx + delta;
          if (target < 0 || target >= customImages.length) return;
          const next = [...customImages];
          const [moved] = next.splice(idx, 1);
          next.splice(target, 0, moved);
          patchBlock({ galleryId: undefined, images: next });
        };

        const videoCount = displayImages.filter((s) => s.kind === 'video' || isVideoUrl(s.url)).length;
        const photoCount = displayImages.length - videoCount;

        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                aria-label="Gallery source"
                value={block.data.galleryId || ''}
                onChange={(e) => {
                  const gid = e.target.value;
                  if (!gid) {
                    patchBlock({
                      galleryId: undefined,
                      images: linkedSlides.length > 0 ? linkedSlides : customImages,
                    });
                  } else {
                    const picked = savedGalleries.find((g) => g.id === gid);
                    patchBlock({
                      galleryId: gid,
                      columns: picked?.columns || block.data.columns || 3,
                    });
                  }
                }}
                className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="">Custom Mixed Selection (Photos &amp; Videos)</option>
                {savedGalleries.map((g) => (
                  <option key={g.id} value={g.id}>
                    Saved Gallery: {g.name} ({g.mediaIds.length} items)
                  </option>
                ))}
              </select>

              <select
                aria-label="Gallery columns"
                value={cols}
                onChange={(e) => patchBlock({ columns: Number(e.target.value) as 2 | 3 | 4 })}
                className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value={2}>2 Columns</option>
                <option value={3}>3 Columns</option>
                <option value={4}>4 Columns</option>
              </select>
            </div>

            {displayImages.length > 0 ? (
              <div
                className={`grid gap-2 ${
                  cols === 2 ? 'grid-cols-2' : cols === 4 ? 'grid-cols-4' : 'grid-cols-3'
                }`}
              >
                {displayImages.map((img, i) => {
                  const isVid = img.kind === 'video' || isVideoUrl(img.url);
                  return (
                    <div
                      key={`${img.url}-${i}`}
                      className="relative rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950"
                    >
                      {isVid ? (
                        <div className="relative w-full h-20 bg-slate-950">
                          {img.posterUrl ? (
                            <img
                              src={img.posterUrl}
                              alt={img.alt}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <video
                              src={img.url}
                              muted
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover"
                            />
                          )}
                          <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35 pointer-events-none">
                            <span className="w-7 h-7 rounded-full bg-slate-900/85 text-white flex items-center justify-center">
                              <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                            </span>
                          </span>
                        </div>
                      ) : (
                        <img
                          src={img.url}
                          alt={img.alt}
                          referrerPolicy="no-referrer"
                          className="w-full h-20 object-cover"
                        />
                      )}
                      <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-slate-900/80 text-white font-mono text-[10px]">
                        #{i + 1}
                        {isVid ? ' · VID' : ''}
                      </span>
                      {!linkedGallery && (
                        <div className="absolute bottom-1 right-1 flex items-center gap-0.5 bg-slate-900/80 rounded px-0.5 py-0.5 text-white">
                          <button
                            type="button"
                            disabled={i === 0}
                            onClick={() => moveCustomImage(i, -1)}
                            aria-label="Move item left"
                            className="p-0.5 disabled:opacity-30 cursor-pointer"
                          >
                            <ChevronLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={i === customImages.length - 1}
                            onClick={() => moveCustomImage(i, 1)}
                            aria-label="Move item right"
                            className="p-0.5 disabled:opacity-30 cursor-pointer"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              patchBlock({ images: customImages.filter((_, idx) => idx !== i) })
                            }
                            aria-label="Remove item"
                            className="p-0.5 hover:text-red-300 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No media selected yet. Pick a saved gallery above or choose photos &amp; videos from the Media Library.
              </p>
            )}

            {!linkedGallery && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setMediaPicker({
                        title: 'Choose Photos & Videos from Media Library',
                        subtitle: 'Select one or multiple photos/videos to include in this gallery.',
                        accept: 'visual',
                        multiple: true,
                        selectedUrls: customImages.map((img) => img.url),
                        onSelect: (items) => {
                          const existingByUrl = new Map(customImages.map((img) => [img.url, img]));
                          const nextImages = items.map(
                            (asset) =>
                              existingByUrl.get(asset.url) || {
                                kind: asset.kind === 'video' ? ('video' as const) : ('image' as const),
                                url: asset.url,
                                posterUrl: asset.posterUrl,
                                alt: asset.alt || asset.title,
                                caption: asset.caption,
                              }
                          );
                          patchBlock({ galleryId: undefined, images: nextImages });
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-blue-500/50 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 dark:hover:bg-blue-950/70 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Choose Photos &amp; Videos from Library</span>
                  </button>
                </div>

                {/* Inline Video Slide Adder */}
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      <Film className="w-3.5 h-3.5 text-blue-600" />
                      <span>Add Video Slide to Mixed Gallery</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPicker({
                            title: 'Choose Video from Media Library',
                            accept: 'video',
                            multiple: false,
                            selectedUrls: vDraft.url ? [vDraft.url] : [],
                            onSelect: (items) => {
                              const picked = items[0];
                              if (picked) {
                                setVideoDraft({
                                  url: picked.url,
                                  caption: vDraft.caption || picked.title,
                                  posterUrl: vDraft.posterUrl || picked.posterUrl || '',
                                });
                              }
                            },
                          })
                        }
                        className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Pick Video from Library
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setVideoDraft({
                            url: '/api/media/demo-video',
                            posterUrl: photoAssets[0]?.url || '',
                            caption: 'Studio Reel Clip',
                          })
                        }
                        className="text-[11px] text-slate-500 hover:underline cursor-pointer"
                      >
                        Use Demo Video
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-1.5">
                    <input
                      type="text"
                      value={vDraft.url}
                      onChange={(e) => setVideoDraft({ url: e.target.value })}
                      placeholder="Video URL (.mp4 / .webm / /api/media/...)"
                      className="sm:col-span-2 px-2 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMediaPicker({
                          title: 'Choose Video Poster Image',
                          accept: 'image',
                          multiple: false,
                          selectedUrls: vDraft.posterUrl ? [vDraft.posterUrl] : [],
                          onSelect: (items) => {
                            if (items[0]) setVideoDraft({ posterUrl: items[0].url });
                          },
                        })
                      }
                      className="px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-left truncate hover:border-blue-500 cursor-pointer"
                    >
                      {vDraft.posterUrl ? `Poster: ${getMediaLabel(vDraft.posterUrl)}` : 'Pick Poster Image...'}
                    </button>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={vDraft.caption}
                        onChange={(e) => setVideoDraft({ caption: e.target.value })}
                        placeholder="Caption"
                        className="min-w-0 flex-1 px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        disabled={!vDraft.url.trim()}
                        onClick={addInlineVideoSlide}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <p className="text-xs text-slate-500">
              Unified Lightbox Gallery ({photoCount} {photoCount === 1 ? 'photo' : 'photos'}, {videoCount}{' '}
              {videoCount === 1 ? 'video' : 'videos'} · {cols} columns
              {linkedGallery ? ` · Linked to "${linkedGallery.name}"` : ' · Custom mix'})
            </p>
          </div>
        );
      }

      case 'media':
        return (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setMediaPicker({
                    title: 'Choose Audio or Video from Media Library',
                    subtitle: 'Select an audio track or video file for the Plyr player.',
                    accept: 'av',
                    multiple: false,
                    selectedUrls: block.data.url ? [block.data.url] : [],
                    onSelect: (items) => {
                      const picked = items[0];
                      if (!picked) return;
                      const detectedType: 'audio' | 'video' =
                        picked.kind === 'video' || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(picked.url)
                          ? 'video'
                          : 'audio';
                      patchBlock({
                        url: picked.url,
                        mediaType: detectedType,
                        caption: block.data.caption || picked.title,
                      });
                    },
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-blue-500/50 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 dark:hover:bg-blue-950/70 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Choose from Media Library</span>
              </button>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                {block.data.url ? getMediaLabel(block.data.url) : 'No audio/video selected'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                aria-label="Plyr media type"
                value={block.data.mediaType || 'audio'}
                onChange={(e) => patchBlock({ mediaType: e.target.value as 'audio' | 'video' })}
                className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="audio">HTML5 Audio (Plyr)</option>
                <option value="video">HTML5 Video (Plyr)</option>
              </select>
              <input
                type="text"
                value={block.data.url || ''}
                onChange={(e) => patchBlock({ url: e.target.value })}
                placeholder="/api/media/demo-audio"
                className="px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <input
                type="text"
                value={block.data.caption || ''}
                onChange={(e) => patchBlock({ caption: e.target.value })}
                placeholder="Player title / caption"
                className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid={`media-fullwidth-toggle-${block.id}`}
                  checked={Boolean(block.data.fullWidth)}
                  onChange={(e) => patchBlock({ fullWidth: e.target.checked })}
                />
                <span>Full Width (Edge-to-Edge 100vw)</span>
              </label>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {block.data.fullWidth ? 'Spans full browser width' : 'Standard editorial column'}
              </span>
            </div>
            {block.data.url && (
              <PlyrMediaPlayer
                src={block.data.url}
                mediaType={block.data.mediaType || 'audio'}
                title={block.data.caption || 'Embedded Media'}
                config={state.siteSettings.plyrConfig}
              />
            )}
          </div>
        );

      case 'array_list':
        return (
          <div className="space-y-2">
            {(block.data.items || []).map((row, rIdx) => (
              <div key={rIdx} className="flex gap-2">
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => {
                    const next = [...(block.data.items || [])];
                    next[rIdx] = { ...row, label: e.target.value };
                    patchBlock({ items: next });
                  }}
                  placeholder="Label"
                  className="w-1/3 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) => {
                    const next = [...(block.data.items || [])];
                    next[rIdx] = { ...row, value: e.target.value };
                    patchBlock({ items: next });
                  }}
                  placeholder="Value"
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() => patchBlock({ items: [...(block.data.items || []), { label: '', value: '' }] })}
              className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
            >
              + Add array row
            </button>
          </div>
        );

      case 'animation':
        return (
          <select
            value={block.data.animationId || ''}
            onChange={(e) => patchBlock({ animationId: e.target.value })}
            className="w-full px-2.5 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="">Select Animator project...</option>
            {state.animations.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.layers.length} layers · {a.durationMs}ms)
              </option>
            ))}
          </select>
        );

      case 'flex_gallery':
        return <FlexGalleryBlockEditor data={block.data} media={state.media} onChange={patchBlock} />;
      case 'grid_mosaic':
        return <GridMosaicBlockEditor data={block.data} media={state.media} onChange={patchBlock} />;
      case 'timeline':
        return <TimelineBlockEditor data={block.data} media={state.media} onChange={patchBlock} />;
      case 'visual_timeline':
        return <VisualTimelineBlockEditor data={block.data} media={state.media} onChange={patchBlock} />;
      case 'map':
        return <OsmMapBlockEditor data={block.data} onChange={patchBlock} />;
      case 'charts':
        return (
          <ChartBlockEditor
            config={block.data.chartConfig || createDefaultChartConfig('bar')}
            onChange={(chartConfig) => patchBlock({ chartConfig })}
          />
        );
      case 'music_player':
        return (
          <MusicPlayerBlockEditor
            config={block.data.musicPlayer || createDefaultMusicPlayerConfig(state.media)}
            media={state.media}
            onChange={(musicPlayer) => patchBlock({ musicPlayer })}
          />
        );
      case 'hr_separator':
        return (
          <HrSeparatorBlockEditor
            value={block.data.hrSeparator}
            onChange={(hrSeparator) => patchBlock({ hrSeparator })}
          />
        );
      case 'responsive_embed':
        return (
          <ResponsiveEmbedBlockEditor
            value={block.data.responsiveEmbed}
            onChange={(responsiveEmbed) => patchBlock({ responsiveEmbed })}
          />
        );
      case 'social_embed':
        return (
          <SocialEmbedBlockEditor
            value={block.data.socialEmbed}
            onChange={(socialEmbed) => patchBlock({ socialEmbed })}
          />
        );
      case 'cta_button':
        return (
          <CtaButtonBlockEditor
            value={block.data.ctaButton}
            onChange={(ctaButton) => patchBlock({ ctaButton })}
          />
        );
      case 'share_buttons':
        return (
          <ShareButtonsBlockEditor
            value={block.data.shareButtons}
            onChange={(shareButtons) => patchBlock({ shareButtons })}
          />
        );
      case 'qr_code':
        return (
          <QrCodeBlockEditor
            value={block.data.qrCode}
            media={state.media}
            onChange={(qrCode) => patchBlock({ qrCode })}
          />
        );
      case 'layout_grid':
        return (
          <LayoutGridBlockEditor
            value={block.data.layoutGrid}
            onChange={(layoutGrid) => patchBlock({ layoutGrid })}
            renderNestedBlocks={
              depth < 2
                ? (nested, onChangeNested, disallowed, label) =>
                    renderNestedBlocksSection(nested, onChangeNested, disallowed, label, depth + 1)
                : undefined
            }
          />
        );
      case 'resizable_box':
        return (
          <ResizableBoxBlockEditor
            value={block.data.resizableBox}
            onChange={(resizableBox) => patchBlock({ resizableBox })}
            renderNestedBlocks={
              depth < 2
                ? (nested, onChangeNested, disallowed, label) =>
                    renderNestedBlocksSection(nested, onChangeNested, disallowed, label, depth + 1)
                : undefined
            }
          />
        );
      case 'asset_ticker':
        return (
          <AssetTickerBlockEditor
            value={block.data.assetTicker}
            onChange={(assetTicker) => patchBlock({ assetTicker })}
          />
        );
      case 'stock_ticker':
        return (
          <StockTickerBlockEditor
            value={block.data.stockTicker}
            onChange={(stockTicker) => patchBlock({ stockTicker })}
          />
        );
      case 'flickity_slider':
        return (
          <FlickitySliderBlockEditor
            value={block.data.flickitySlider}
            media={state.media}
            onChange={(flickitySlider) => patchBlock({ flickitySlider })}
          />
        );
      case 'infinite_scroll':
        return (
          <InfiniteScrollBlockEditor
            value={block.data.infiniteScroll}
            posts={state.posts}
            categories={state.categories}
            media={state.media}
            onChange={(infiniteScroll) => patchBlock({ infiniteScroll })}
          />
        );
      case 'tabs':
        return (
          <TabsBlockEditor
            value={block.data.tabsBlock}
            onChange={(tabsBlock) => patchBlock({ tabsBlock })}
          />
        );
      case 'poll':
        return (
          <PollBlockEditor
            value={block.data.pollBlock}
            media={state.media}
            onChange={(pollBlock) => patchBlock({ pollBlock })}
          />
        );
      case 'background':
        return (
          <BackgroundBlockEditor
            value={block.data.backgroundBlock}
            media={state.media}
            onChange={(backgroundBlock) => patchBlock({ backgroundBlock })}
          />
        );
      case 'lamp_effect':
        return (
          <LampEffectBlockEditor
            value={block.data.lampEffect}
            onChange={(lampEffect) => patchBlock({ lampEffect })}
          />
        );
      case 'pin_3d':
        return (
          <Pin3dBlockEditor
            value={block.data.pin3d}
            media={state.media}
            onChange={(pin3d) => patchBlock({ pin3d })}
          />
        );
      case 'disintegrating_gallery':
        return (
          <DisintegratingGalleryBlockEditor
            value={block.data.disintegratingGallery}
            media={state.media}
            onChange={(disintegratingGallery) => patchBlock({ disintegratingGallery })}
          />
        );
      case 'split_button':
        return (
          <SplitButtonBlockEditor
            value={block.data.splitButton}
            pages={state.pages}
            posts={state.posts}
            onChange={(splitButton) => patchBlock({ splitButton })}
          />
        );
      case 'floating_buttons':
        return (
          <FloatingButtonsBlockEditor
            value={block.data.floatingButtons}
            onChange={(floatingButtons) => patchBlock({ floatingButtons })}
          />
        );
      case 'expandable_card':
        return (
          <ExpandableCardBlockEditor
            value={block.data.expandableCard}
            media={state.media}
            pages={state.pages}
            posts={state.posts}
            onChange={(expandableCard) => patchBlock({ expandableCard })}
          />
        );
      case 'bubble_animation':
        return (
          <BubbleAnimationBlockEditor
            value={block.data.bubbleAnimation}
            onChange={(bubbleAnimation) => patchBlock({ bubbleAnimation })}
          />
        );
      case 'lottie':
        return (
          <LottieBlockEditor
            value={block.data.lottieBlock}
            media={state.media}
            onChange={(lottieBlock) => patchBlock({ lottieBlock })}
          />
        );
      case 'icon_showcase':
        return (
          <IconShowcaseBlockEditor
            value={block.data.iconShowcase}
            onChange={(iconShowcase) => patchBlock({ iconShowcase })}
          />
        );
      case 'announcement_bar':
        return (
          <AnnouncementBarBlockEditor
            value={block.data.announcementBar}
            pages={state.pages}
            posts={state.posts}
            onChange={(announcementBar) => patchBlock({ announcementBar })}
          />
        );
      case 'countdown':
        return (
          <CountdownBlockEditor
            value={block.data.countdownBlock}
            onChange={(countdownBlock) => patchBlock({ countdownBlock })}
          />
        );
      case 'metric_card':
        return (
          <MetricCardBlockEditor
            value={block.data.metricCard}
            onChange={(metricCard) => patchBlock({ metricCard })}
          />
        );
      case 'image_compare':
        return (
          <ImageCompareBlockEditor
            value={block.data.imageCompare}
            media={state.media}
            onChange={(imageCompare) => patchBlock({ imageCompare })}
          />
        );
      case 'card_stack':
        return (
          <CardStackBlockEditor
            value={block.data.cardStack}
            media={state.media}
            pages={state.pages}
            posts={state.posts}
            onChange={(cardStack) => patchBlock({ cardStack })}
          />
        );
      case 'video_hero':
        return (
          <VideoHeroBlockEditor
            value={block.data.videoHero}
            media={state.media}
            onChange={(videoHero) => patchBlock({ videoHero })}
          />
        );
      case 'fullscreen_media': {
        const fmCfg = normalizeFullscreenMediaConfig(block.data.fullscreenMedia);
        return (
          <FullscreenMediaBlockEditor
            value={fmCfg}
            media={state.media}
            onChange={(fullscreenMedia) => patchBlock({ fullscreenMedia })}
            nestedBlocksSlot={renderNestedBlocksSection(
              fmCfg.blocks || [],
              (nextBlocks) =>
                patchBlock({
                  fullscreenMedia: { ...fmCfg, blocks: nextBlocks },
                }),
              ['fullscreen_media'],
              'Fullscreen Media Background',
              depth + 1
            )}
          />
        );
      }
      case 'threejs_scene':
        return (
          <ThreeJsSceneBlockEditor
            value={block.data.threeJsScene}
            onChange={(threeJsScene) => patchBlock({ threeJsScene })}
          />
        );
      case 'audio_reader':
        return (
          <AudioReaderBlockEditor
            value={block.data.audioReader}
            media={state.media}
            onChange={(audioReader) => patchBlock({ audioReader })}
          />
        );
      case 'main_menu':
        return (
          <MainMenuBlockEditor
            value={block.data.mainMenu}
            menus={state.menus}
            onChange={(mainMenu) => patchBlock({ mainMenu })}
          />
        );
      case 'video_stories':
        return (
          <VideoStoriesBlockEditor
            value={block.data.videoStories}
            media={state.media}
            onChange={(videoStories) => patchBlock({ videoStories })}
          />
        );
      case 'carousel_3d':
        return (
          <Carousel3dBlockEditor
            value={block.data.carousel3d}
            media={state.media}
            pages={state.pages}
            posts={state.posts}
            onChange={(carousel3d) => patchBlock({ carousel3d })}
          />
        );
      case 'kinetic_text':
        return (
          <KineticTextBlockEditor
            value={block.data.kineticText}
            media={state.media}
            onChange={(kineticText) => patchBlock({ kineticText })}
          />
        );
      case 'custom_file':
      default:
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setMediaPicker({
                    title: 'Choose File from Media Library',
                    accept: 'all',
                    multiple: false,
                    selectedUrls: block.data.fileUrl ? [block.data.fileUrl] : [],
                    onSelect: (items) => {
                      const picked = items[0];
                      if (!picked) return;
                      patchBlock({
                        fileName: picked.title || picked.filename,
                        fileUrl: picked.url,
                      });
                    },
                  })
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-blue-500/50 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Choose from Media Library</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={block.data.fileName || ''}
                onChange={(e) => patchBlock({ fileName: e.target.value })}
                placeholder="File display name"
                className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <input
                type="text"
                value={block.data.fileUrl || ''}
                onChange={(e) => patchBlock({ fileUrl: e.target.value })}
                placeholder="File URL or /api/media/..."
                className="px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Editor Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => requestLeave(onCancel)}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            aria-label="Back to list"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">
                {isNew ? `New ${kind === 'post' ? 'Post' : 'Page'}` : draft.title || 'Untitled'}
              </h1>
              {draft.hidden && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 shrink-0">
                  <EyeOff className="w-3 h-3" />
                  Hidden
                </span>
              )}
              {isDirty && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-800 shrink-0">
                  Unsaved changes
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2">
              <span>{draft.monthFolder} · Rev #{draft.revisionCounter} · {draft.status}</span>
              <span>·</span>
              <span>
                {(() => {
                  const textSource =
                    draft.editorMode === 'markdown'
                      ? draft.contentMarkdown
                      : draft.editorMode === 'wysiwyg'
                        ? draft.contentHtml.replace(/<[^>]+>/g, ' ')
                        : draft.blocks.map((b) => b.data.text || '').join(' ');
                  const words = (textSource || '').trim().split(/\s+/).filter(Boolean).length;
                  const readMin = Math.max(1, Math.round(words / 210));
                  return `${words} words · ~${readMin} min read`;
                })()}
              </span>
              <span>·</span>
              <span
                className={
                  draft.title.trim().length >= 8 && (draft.seo.metaDescription || draft.excerpt).trim().length >= 25
                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                    : 'text-amber-600 dark:text-amber-400 font-medium'
                }
              >
                SEO:{' '}
                {draft.title.trim().length >= 8 && (draft.seo.metaDescription || draft.excerpt).trim().length >= 25
                  ? 'Ready'
                  : 'Add title & excerpt'}
              </span>
              {inboundLinks.length > 0 && <span>· {inboundLinks.length} inbound link(s)</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onOpenPreview && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handlePreviewEntry()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-600" />
              <span>Preview</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportEntryJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileJson2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void runPreCommitRewrite()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Rewrite & Validate'}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleCommit('draft')}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void handleCommit(!isPost && draft.status === 'scheduled' ? 'scheduled' : 'published')
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {saving
                ? 'Saving...'
                : !isPost && draft.status === 'scheduled'
                  ? 'Save Schedule'
                  : 'Save & Publish'}
            </span>
          </button>
        </div>
      </div>

      {saveError && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-300"
        >
          {saveError}
        </div>
      )}

      {workflowMsg && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300"
        >
          {workflowMsg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main Content Column */}
        <div className="xl:col-span-2 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <label htmlFor="entry-title" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Title
              </label>
              <input
                id="entry-title"
                type="text"
                value={draft.title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    title: nextTitle,
                    slug: isNew ? slugify(nextTitle) : prev.slug,
                  }));
                }}
                placeholder="Enter a compelling headline..."
                className="w-full px-3.5 py-2.5 text-base font-display font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="entry-slug" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  URL Slug (renaming auto-creates 301 alias)
                </label>
                <input
                  id="entry-slug"
                  type="text"
                  value={draft.slug}
                  onChange={(e) => setField('slug', e.target.value)}
                  disabled={draft.type === 'page' && Boolean(draft.is404)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label htmlFor="entry-excerpt" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Description / Excerpt
                </label>
                <input
                  id="entry-excerpt"
                  type="text"
                  value={draft.excerpt}
                  onChange={(e) => setField('excerpt', e.target.value)}
                  placeholder="Short summary for RSS, cards, and SEO..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          {/* 3-Mode Editor Switcher + Emoji Picker */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg" role="tablist">
                {(['blocks', 'wysiwyg', 'markdown'] as EditorMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={draft.editorMode === mode}
                    onClick={() => setField('editorMode', mode)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      draft.editorMode === mode
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {mode === 'blocks' ? 'Block Editor' : mode === 'wysiwyg' ? 'Code' : 'Markdown'}
                  </button>
                ))}
              </div>
              <EmojiPickerButton onSelect={insertEmoji} />
            </div>

            {/* MODE 1: Block Editor */}
            {draft.editorMode === 'blocks' && (
              <div className="p-5 space-y-4">
                {draft.blocks.length === 0 && (
                  <div className="py-10 px-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/40 flex flex-col items-center gap-2.5">
                    <AnimatedLottieIcon name="blocks" size={44} />
                    <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Start composing your modular blocks
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                      Add a Heading, Paragraph, Gallery, Plyr Media, Charts, or UI block below, then drag any block by its grip handle to reorder.
                    </p>
                  </div>
                )}

                {draft.blocks.map((block, idx) => (
                  <div
                    key={block.id}
                    draggable={block.type !== 'kinetic_text'}
                    data-block-index={idx}
                    onDragStart={(e) => {
                      const targetEl = e.target as HTMLElement | null;
                      const tag = targetEl?.tagName;
                      if (
                        tag === 'INPUT' ||
                        tag === 'TEXTAREA' ||
                        tag === 'SELECT' ||
                        tag === 'OPTION' ||
                        Boolean(targetEl?.closest('[data-no-block-drag="true"]'))
                      ) {
                        e.preventDefault();
                        return;
                      }
                      setDragBlockIdx(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(idx));
                    }}
                    onDragOver={(e) => {
                      if (dragBlockIdx === null) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dropBlockIdx !== idx) setDropBlockIdx(idx);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragBlockIdx !== null && dragBlockIdx !== idx) {
                        reorderBlock(dragBlockIdx, idx);
                      }
                      setDragBlockIdx(null);
                      setDropBlockIdx(null);
                    }}
                    onDragEnd={() => {
                      setDragBlockIdx(null);
                      setDropBlockIdx(null);
                    }}
                    className={`vsl-dnd-row p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3 ${
                      dragBlockIdx === idx ? 'is-dragging' : ''
                    } ${dropBlockIdx === idx && dragBlockIdx !== idx ? 'is-drop-target' : ''}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="vsl-dnd-handle inline-flex items-center justify-center p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
                          title="Drag to reorder block"
                          aria-label={`Drag handle for block ${idx + 1}`}
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-semibold shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 capitalize truncate">
                          {block.type === 'bubble_animation' ? 'Floating Pets Animation' : block.type === 'video_hero' ? 'Video Hero' : block.type === 'video_stories' ? 'Video Stories (Swipe)' : block.type === 'carousel_3d' ? '3D Carousel' : block.type === 'kinetic_text' ? 'Text Animation (36 Kinetic)' : block.type === 'main_menu' ? 'Main Menu (Radix + Reka)' : block.type === 'fullscreen_media' ? 'Fullscreen Media Background' : block.type === 'threejs_scene' ? 'Three.js 3D Scene' : block.type === 'audio_reader' ? 'Reader' : `${block.type.replace(/_/g, ' ')} block`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 flex-wrap">
                        <select
                          aria-label={`Scroll animation for block ${idx + 1}`}
                          value={block.data.scrollEffect || 'none'}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              scrollEffect: e.target.value as ScrollEffectType,
                            })
                          }
                          className="px-1.5 py-0.5 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                        >
                          <option value="none">Scroll: Default</option>
                          <option value="fade-up">Scroll: Fade Up</option>
                          <option value="fade-down">Scroll: Fade Down</option>
                          <option value="slide-left">Scroll: Slide Left</option>
                          <option value="slide-right">Scroll: Slide Right</option>
                          <option value="zoom-in">Scroll: Zoom In</option>
                          <option value="blur-reveal">Scroll: Blur Reveal</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const cur = normalizeBlockFrame(block.data.blockFrame);
                            updateBlock(block.id, { blockFrame: { ...cur, enabled: !cur.enabled } });
                          }}
                          className={`px-2 py-0.5 text-[11px] rounded border transition-colors cursor-pointer ${
                            block.data.blockFrame?.enabled
                              ? 'border-blue-500 bg-blue-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-blue-400'
                          }`}
                          title="Make this block responsive & resizable"
                        >
                          {block.data.blockFrame?.enabled
                            ? `Resize ${block.data.blockFrame.widthPct}%`
                            : 'Resize'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Move block ${idx + 1} up`}
                          onClick={() => moveBlock(idx, -1)}
                          className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move block ${idx + 1} down`}
                          onClick={() => moveBlock(idx, 1)}
                          className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove block ${idx + 1}`}
                          onClick={() => removeBlock(block.id)}
                          className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {block.data.blockFrame?.enabled && (
                      <div className="p-2.5 rounded-md bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900 flex flex-wrap items-center gap-3 text-[11px]">
                        <span className="font-semibold text-blue-700 dark:text-blue-300">Responsive Resize Frame:</span>
                        <label className="inline-flex items-center gap-1.5">
                          Width {block.data.blockFrame.widthPct}%
                          <input
                            type="range"
                            min={30}
                            max={100}
                            value={block.data.blockFrame.widthPct}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                blockFrame: { ...normalizeBlockFrame(block.data.blockFrame), enabled: true, widthPct: Number(e.target.value) },
                              })
                            }
                            className="w-24"
                          />
                        </label>
                        <select
                          value={block.data.blockFrame.align}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              blockFrame: {
                                ...normalizeBlockFrame(block.data.blockFrame),
                                enabled: true,
                                align: e.target.value as 'left' | 'center' | 'right',
                              },
                            })
                          }
                          className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                        >
                          <option value="left">Align Left</option>
                          <option value="center">Align Center</option>
                          <option value="right">Align Right</option>
                        </select>
                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={block.data.blockFrame.interactiveResize}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                blockFrame: {
                                  ...normalizeBlockFrame(block.data.blockFrame),
                                  enabled: true,
                                  interactiveResize: e.target.checked,
                                },
                              })
                            }
                          />
                          Drag Handle on Site
                        </label>
                      </div>
                    )}

                    {renderBlockBody(block, (patch) => updateBlock(block.id, patch), 0)}
                  </div>
                ))}

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Insert Content Block
                  </div>
                  {(['Core', 'Layout & UI', 'Media & Embeds', 'Data & Finance'] as const).map((group) => {
                    const groupItems = BLOCK_OPTIONS.filter((opt) => {
                      if (opt.group !== group) return false;
                      if (!opt.pluginId) return true;
                      const plugin = state.plugins.find((p) => p.id === opt.pluginId);
                      return !plugin || plugin.enabled;
                    });
                    if (groupItems.length === 0) return null;
                    return (
                      <div key={group} className="space-y-1.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          {group}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {groupItems.map((opt) => (
                            <button
                              key={opt.type}
                              type="button"
                              onClick={() => addBlock(opt.type)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>{opt.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MODE 2: WYSIWYG Visual HTML5 Editor */}
            {draft.editorMode === 'wysiwyg' && (
              <div className="p-5 space-y-3">
                <div className="flex items-center gap-1.5 flex-wrap pb-2 border-b border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    aria-label="Bold"
                    onClick={() => applyWysiwygWrap('<strong>', '</strong>')}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Italic"
                    onClick={() => applyWysiwygWrap('<em>', '</em>')}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Heading 2"
                    onClick={() => applyWysiwygWrap('<h2>', '</h2>')}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Heading2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="List"
                    onClick={() => applyWysiwygWrap('<ul><li>', '</li></ul>')}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Blockquote"
                    onClick={() => applyWysiwygWrap('<blockquote>', '</blockquote>')}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Quote className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs text-slate-400 ml-2">
                    Semantic HTML5 output · Scripts automatically sanitized
                  </span>
                </div>
                <textarea
                  rows={12}
                  value={draft.contentHtml}
                  onChange={(e) => setField('contentHtml', e.target.value)}
                  placeholder="<h2>Start writing semantic HTML5...</h2><p>Your content here.</p>"
                  className="w-full px-3.5 py-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            {/* MODE 3: Markdown Split Live Preview */}
            {draft.editorMode === 'markdown' && (
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
                <div className="p-4">
                  <div className="text-xs font-medium text-slate-500 mb-2">Markdown Source</div>
                  <textarea
                    rows={14}
                    value={draft.contentMarkdown}
                    onChange={(e) => setField('contentMarkdown', e.target.value)}
                    placeholder="## Write in clean Markdown..."
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="p-4">
                  <div className="text-xs font-medium text-slate-500 mb-2">Safe HTML5 Preview</div>
                  <div
                    className="prose prose-sm dark:prose-invert max-w-none text-sm text-slate-700 dark:text-slate-300 space-y-2 overflow-auto max-h-80"
                    dangerouslySetInnerHTML={{ __html: markdownToSafeHtml(draft.contentMarkdown) }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Inspector Sidebar */}
        <div className="space-y-4">
          <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {[
              { id: 'details', label: 'Details' },
              { id: 'blueprint', label: 'Fields' },
              { id: 'seo', label: 'SEO' },
              { id: 'revisions', label: `Rev (${draft.revisions.length})` },
              { id: 'links', label: `Links (${inboundLinks.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSideTab(t.id as typeof sideTab)}
                className={`px-1.5 py-1.5 text-[11px] font-medium rounded-md text-center whitespace-nowrap truncate cursor-pointer ${
                  sideTab === t.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            {sideTab === 'details' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="entry-status" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Status
                    </label>
                    <select
                      id="entry-status"
                      value={isPost && draft.status === 'scheduled' ? 'draft' : draft.status}
                      onChange={(e) => setField('status', e.target.value as EntryStatus)}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      {!isPost && <option value="scheduled">Scheduled</option>}
                      <option value="archived">Archived (Hidden)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="entry-month" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Month Folder
                    </label>
                    <input
                      id="entry-month"
                      type="text"
                      value={draft.monthFolder}
                      onChange={(e) => setField('monthFolder', e.target.value)}
                      placeholder="YYYY-MM"
                      className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                <label className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 cursor-pointer">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <EyeOff className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>Hide {isPost ? 'Post' : 'Page'} from CMS Output</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      When hidden, this {isPost ? 'post' : 'page'} will not be rendered in exported HTML, menus, feeds, or search.
                    </p>
                  </div>
                  <input
                    id="entry-hidden-toggle"
                    type="checkbox"
                    checked={Boolean(draft.hidden)}
                    onChange={(e) => setField('hidden', e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-600 cursor-pointer shrink-0"
                  />
                </label>

                {!isPost && draft.status === 'scheduled' && (
                  <div>
                    <label htmlFor="entry-schedule" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Scheduled Publish Date &amp; Time
                    </label>
                    <input
                      id="entry-schedule"
                      type="datetime-local"
                      value={draft.scheduledAt || ''}
                      onChange={(e) => setField('scheduledAt', e.target.value)}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                )}

                <div>
                  <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Featured Hero Picture (RSS &amp; Header)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      id="entry-hero"
                      type="button"
                      onClick={() =>
                        setMediaPicker({
                          title: 'Choose Featured Hero Picture',
                          subtitle: 'Select an image from your Media Library for the header and RSS feed.',
                          accept: 'image',
                          multiple: false,
                          selectedUrls: draft.heroImage ? [draft.heroImage] : [],
                          onSelect: (items) => {
                            if (items[0]) setField('heroImage', items[0].url);
                          },
                        })
                      }
                      className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border border-blue-500/50 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 dark:hover:bg-blue-950/70 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {draft.heroImage ? getMediaLabel(draft.heroImage) : 'Choose from Media Library...'}
                      </span>
                    </button>
                    {draft.heroImage && (
                      <button
                        type="button"
                        aria-label="Remove hero image"
                        onClick={() => setField('heroImage', '')}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {draft.heroImage && (
                    <>
                      <img
                        src={draft.heroImage}
                        alt="Hero preview"
                        referrerPolicy="no-referrer"
                        className="mt-2 w-full h-28 object-cover rounded-lg border border-slate-200 dark:border-slate-800"
                      />
                      {(() => {
                        const hp = normalizeHeroParallax(draft.heroParallax);
                        return (
                          <div className="mt-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2 text-xs">
                            <label className="flex items-center justify-between gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-200">
                              <span>Hero Image Parallax</span>
                              <input
                                type="checkbox"
                                checked={hp.enabled}
                                onChange={(e) =>
                                  setField(
                                    'heroParallax',
                                    normalizeHeroParallax({ ...hp, enabled: e.target.checked })
                                  )
                                }
                              />
                            </label>
                            {hp.enabled && (
                              <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                                <label className="block space-y-0.5">
                                  <span className="flex justify-between text-[11px] text-slate-500">
                                    <span>Parallax Intensity</span>
                                    <span className="font-mono tabular-nums">{hp.intensity}%</span>
                                  </span>
                                  <input
                                    type="range"
                                    min={5}
                                    max={50}
                                    value={hp.intensity}
                                    onChange={(e) =>
                                      setField(
                                        'heroParallax',
                                        normalizeHeroParallax({
                                          ...hp,
                                          intensity: Number(e.target.value),
                                        })
                                      )
                                    }
                                    className="w-full accent-blue-600"
                                  />
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                  <label className="space-y-0.5">
                                    <span className="text-[11px] text-slate-500">Direction</span>
                                    <select
                                      value={hp.direction}
                                      onChange={(e) =>
                                        setField(
                                          'heroParallax',
                                          normalizeHeroParallax({
                                            ...hp,
                                            direction: e.target.value as 'up' | 'down',
                                          })
                                        )
                                      }
                                      className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                    >
                                      <option value="up">Scroll Up</option>
                                      <option value="down">Scroll Down</option>
                                    </select>
                                  </label>
                                  <label className="space-y-0.5">
                                    <span className="text-[11px] text-slate-500">
                                      Scale ({hp.scale.toFixed(2)}x)
                                    </span>
                                    <input
                                      type="range"
                                      min={1.04}
                                      max={1.3}
                                      step={0.02}
                                      value={hp.scale}
                                      onChange={(e) =>
                                        setField(
                                          'heroParallax',
                                          normalizeHeroParallax({
                                            ...hp,
                                            scale: Number(e.target.value),
                                          })
                                        )
                                      }
                                      className="w-full accent-blue-600 mt-1"
                                    />
                                  </label>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    Categories (Multi-select)
                  </span>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {state.categories.map((cat) => {
                      const checked = draft.categoryIds.includes(cat.id);
                      return (
                        <label key={cat.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const next = checked
                                ? draft.categoryIds.filter((id) => id !== cat.id)
                                : [...draft.categoryIds, cat.id];
                              setField('categoryIds', next);
                            }}
                          />
                          <span>{cat.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="entry-tags" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Tags
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="entry-tags"
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag();
                        }
                      }}
                      placeholder="Add tag..."
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={addTag}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                  {draft.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
                      {draft.tags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setField('tags', draft.tags.filter((x) => x !== t))}
                          className="underline decoration-slate-300 hover:text-red-600 cursor-pointer"
                          title="Remove tag"
                        >
                          #{t} ×
                        </button>
                      ))}
                    </div>
                  )}
                  <label className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <span>Show tags at the end of this {kind}</span>
                    <input
                      type="checkbox"
                      checked={
                        typeof draft.showTagsAtEnd === 'boolean'
                          ? draft.showTagsAtEnd
                          : kind === 'post'
                            ? state.siteSettings.showTagsAtPostEnd !== false
                            : state.siteSettings.showTagsAtPageEnd !== false
                      }
                      onChange={(e) => setField('showTagsAtEnd', e.target.checked)}
                      className="accent-blue-600 w-3.5 h-3.5"
                    />
                  </label>
                  {kind === 'post' && (
                    <label className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span>Show Next / Previous &amp; page-number navigation</span>
                      <input
                        type="checkbox"
                        checked={
                          typeof (draft as PostEntry).showPostNavigation === 'boolean'
                            ? Boolean((draft as PostEntry).showPostNavigation)
                            : state.siteSettings.postNavigationEnabled !== false
                        }
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            showPostNavigation: e.target.checked,
                          }))
                        }
                        className="accent-blue-600 w-3.5 h-3.5"
                      />
                    </label>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Custom File Attachment
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 text-xs rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                    <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">
                      {draft.customFile?.name || 'Attach custom PDF, SVG, or archive...'}
                    </span>
                    <input type="file" onChange={handleCustomFileAttach} className="hidden" />
                  </label>
                </div>

                {/* Optional CAPTCHA Gate (available for both Posts and Pages) */}
                {(() => {
                  const captchaCfg = normalizeEntryCaptcha(draft.captcha);
                  const updateCaptcha = (patch: Partial<EntryCaptchaConfig>) => {
                    setField('captcha', { ...captchaCfg, ...patch });
                  };
                  return (
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                      <label className="flex items-center justify-between text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                        <span className="flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          Protect this {kind} with CAPTCHA
                        </span>
                        <input
                          type="checkbox"
                          aria-label={`Protect this ${kind} with CAPTCHA`}
                          checked={captchaCfg.enabled}
                          onChange={(e) => updateCaptcha({ enabled: e.target.checked })}
                          className="accent-blue-600 w-3.5 h-3.5"
                        />
                      </label>
                      {captchaCfg.enabled && (
                        <div className="space-y-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                                Challenge Mode
                              </label>
                              <select
                                aria-label="CAPTCHA challenge mode"
                                value={captchaCfg.mode}
                                onChange={(e) =>
                                  updateCaptcha({
                                    mode: e.target.value as CaptchaChallengeMode,
                                  })
                                }
                                className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                              >
                                <option value="math">Math Puzzle</option>
                                <option value="visual-code">Visual Code (SVG)</option>
                                <option value="slider">Slide to Verify</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                                Difficulty
                              </label>
                              <select
                                aria-label="CAPTCHA difficulty"
                                value={captchaCfg.difficulty}
                                onChange={(e) =>
                                  updateCaptcha({
                                    difficulty: e.target.value as CaptchaDifficulty,
                                  })
                                }
                                className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                              >
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                              </select>
                            </div>
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                              Gate Heading
                            </label>
                            <input
                              type="text"
                              value={captchaCfg.title}
                              onChange={(e) => updateCaptcha({ title: e.target.value })}
                              placeholder="Human Verification Required"
                              className="w-full px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                              Prompt Message
                            </label>
                            <textarea
                              rows={2}
                              value={captchaCfg.description}
                              onChange={(e) => updateCaptcha({ description: e.target.value })}
                              placeholder="Complete this quick challenge to view the full content."
                              className="w-full px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          {captchaCfg.mode !== 'slider' && (
                            <div>
                              <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                                Submit Button Label
                              </label>
                              <input
                                type="text"
                                value={captchaCfg.buttonLabel}
                                onChange={(e) => updateCaptcha({ buttonLabel: e.target.value })}
                                placeholder="Verify & Unlock Content"
                                className="w-full px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                              />
                            </div>
                          )}
                          <label className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                            <span>Remember unlock in browser session</span>
                            <input
                              type="checkbox"
                              checked={Boolean(captchaCfg.rememberSession)}
                              onChange={(e) =>
                                updateCaptcha({ rememberSession: e.target.checked })
                              }
                              className="accent-blue-600 w-3.5 h-3.5"
                            />
                          </label>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800">
                            Zero-cookie static HTML5 challenge ({captchaCfg.mode === 'math' ? 'arithmetic equation' : captchaCfg.mode === 'visual-code' ? 'distorted SVG characters' : 'interactive drag/keyboard slider'}).
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {isPost && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <label className="flex items-center justify-between text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                      <span className="flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                        Restrict behind PayPal Paywall
                      </span>
                      <input
                        type="checkbox"
                        checked={draft.paywall.enabled}
                        onChange={(e) =>
                          setDraft((prev) =>
                            prev.type === 'post'
                              ? { ...prev, paywall: { ...prev.paywall, enabled: e.target.checked } }
                              : prev
                          )
                        }
                      />
                    </label>
                    {draft.paywall.enabled && (
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min={1}
                          value={draft.paywall.price}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev.type === 'post'
                                ? { ...prev, paywall: { ...prev.paywall, price: Number(e.target.value) } }
                                : prev
                            )
                          }
                          placeholder="Price"
                          className="px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <input
                          type="email"
                          value={draft.paywall.paypalReceiver}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev.type === 'post'
                                ? { ...prev, paywall: { ...prev.paywall, paypalReceiver: e.target.value } }
                                : prev
                            )
                          }
                          placeholder="PayPal receiver email"
                          className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="rev-note-input" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Revision Commit Note
                  </label>
                  <input
                    id="rev-note-input"
                    type="text"
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    placeholder="What changed in this revision?"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </>
            )}

            {/* BLUEPRINT & CONDITIONAL LOGIC TAB */}
            {sideTab === 'blueprint' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="bp-select" className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    <Sliders className="w-3.5 h-3.5" />
                    Active Blueprint
                  </label>
                  <select
                    id="bp-select"
                    value={draft.blueprintId}
                    onChange={(e) => setField('blueprintId', e.target.value)}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {availableBlueprints.map((bp) => (
                      <option key={bp.id} value={bp.id}>
                        {bp.name} ({bp.fields.length} fields)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {visibleBlueprintFields.map((field) => {
                    const currentVal = draft.customFields?.[field.handle] ?? field.defaultValue ?? '';
                    const setCustom = (val: unknown) =>
                      setDraft((prev) => ({
                        ...prev,
                        customFields: { ...prev.customFields, [field.handle]: val },
                      }));

                    return (
                      <div key={field.id} className="space-y-1">
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                          {field.label}
                          {field.condition && (
                            <span className="ml-1.5 text-[11px] font-normal text-blue-600 dark:text-blue-400">
                              (conditional)
                            </span>
                          )}
                        </label>
                        {field.instructions && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{field.instructions}</p>
                        )}

                        {field.type === 'select' && (
                          <select
                            aria-label={field.label}
                            value={String(currentVal)}
                            onChange={(e) => setCustom(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            {(field.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        )}

                        {field.type === 'toggle' && (
                          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(currentVal)}
                              onChange={(e) => setCustom(e.target.checked)}
                            />
                            <span>{Boolean(currentVal) ? 'Enabled' : 'Disabled'}</span>
                          </label>
                        )}

                        {field.type === 'array' && (
                          <div className="space-y-1.5">
                            {normalizeArrayFieldValue(currentVal).map((pair, idx) => (
                              <div key={idx} className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={pair.key}
                                  onChange={(e) => {
                                    const arr = normalizeArrayFieldValue(currentVal);
                                    arr[idx] = { ...pair, key: e.target.value };
                                    setCustom(arr);
                                  }}
                                  placeholder="Key"
                                  className="w-2/5 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                                <input
                                  type="text"
                                  value={pair.value}
                                  onChange={(e) => {
                                    const arr = normalizeArrayFieldValue(currentVal);
                                    arr[idx] = { ...pair, value: e.target.value };
                                    setCustom(arr);
                                  }}
                                  placeholder="Value"
                                  className="flex-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                setCustom([...normalizeArrayFieldValue(currentVal), { key: '', value: '' }])
                              }
                              className="text-xs text-blue-600 hover:underline cursor-pointer"
                            >
                              + Add array entry
                            </button>
                          </div>
                        )}

                        {(field.type === 'text' || field.type === 'number' || field.type === 'date') && (
                          <input
                            type={field.type}
                            aria-label={field.label}
                            value={String(currentVal)}
                            onChange={(e) =>
                              setCustom(field.type === 'number' ? Number(e.target.value) : e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        )}

                        {field.type === 'textarea' && (
                          <textarea
                            rows={2}
                            value={String(currentVal)}
                            onChange={(e) => setCustom(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SEO & WORKFLOW HOOKS TAB */}
            {sideTab === 'seo' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    SEO Meta Title
                  </label>
                  <input
                    type="text"
                    value={draft.seo.metaTitle}
                    onChange={(e) => setDraft((p) => ({ ...p, seo: { ...p.seo, metaTitle: e.target.value } }))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    SEO Meta Description
                  </label>
                  <textarea
                    rows={2}
                    value={draft.seo.metaDescription}
                    onChange={(e) => setDraft((p) => ({ ...p, seo: { ...p.seo, metaDescription: e.target.value } }))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Focus Keyword
                  </label>
                  <input
                    type="text"
                    value={draft.seo.focusKeyword}
                    onChange={(e) => setDraft((p) => ({ ...p, seo: { ...p.seo, focusKeyword: e.target.value } }))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.seo.noIndex}
                    onChange={(e) => setDraft((p) => ({ ...p, seo: { ...p.seo, noIndex: e.target.checked } }))}
                  />
                  <span>Exclude from search engines (noindex)</span>
                </label>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-blue-600" />
                    Pre-Commit Rewrite &amp; Deploy Hook
                  </div>
                  <select
                    value={draft.workflow.preCommitRewriteRule}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        workflow: { ...p.workflow, preCommitRewriteRule: e.target.value },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="none">No pre-commit transform</option>
                    <option value="normalize-headings">Normalize H1 → H2 before commit</option>
                    <option value="strip-obsolete-js">Strip inline scripts &amp; legacy JS</option>
                  </select>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.workflow.revalidateOnPublish}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          workflow: { ...p.workflow, revalidateOnPublish: e.target.checked },
                        }))
                      }
                    />
                    <span>Revalidate static build &amp; notify webhook on deploy</span>
                  </label>
                </div>
              </div>
            )}

            {/* REVISION HISTORY TAB (Structured Bullet List) */}
            {sideTab === 'revisions' && (
              <div className="space-y-3" data-testid="revisions-bullet-panel">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5" />
                    Revisions Counter: #{draft.revisionCounter}
                  </span>
                  {selectedRevIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteRevisions(selectedRevIds)}
                      className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                    >
                      Bulk delete ({selectedRevIds.length})
                    </button>
                  )}
                </div>

                {draft.revisions.length === 0 ? (
                  <p className="text-xs text-slate-500">Save this entry to start tracking revision history.</p>
                ) : (
                  <ul
                    className="list-disc pl-5 space-y-2.5 max-h-96 overflow-y-auto pr-1 marker:text-blue-500"
                    aria-label="Revision history bullet list"
                  >
                    {draft.revisions.map((rev, revIdx) => {
                      const checked = selectedRevIds.includes(rev.id);
                      const prevRev = draft.revisions[revIdx + 1];
                      const bullets = buildRevisionBulletSummary(rev, prevRev);
                      return (
                        <li
                          key={rev.id}
                          className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-2 font-mono font-semibold text-slate-900 dark:text-white cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedRevIds((prev) =>
                                    checked ? prev.filter((x) => x !== rev.id) : [...prev, rev.id]
                                  )
                                }
                              />
                              <span>Rev #{rev.revNumber}</span>
                            </label>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {new Date(rev.createdAt).toLocaleString()}
                            </span>
                          </div>

                          {editingRevId === rev.id ? (
                            <div className="flex gap-1">
                              <input
                                type="text"
                                value={editingRevNote}
                                onChange={(e) => setEditingRevNote(e.target.value)}
                                className="flex-1 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveRevNote(rev.id)}
                                className="px-2 py-1 rounded bg-blue-600 text-white text-[11px] cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          ) : (
                            <p className="font-medium text-slate-700 dark:text-slate-200">
                              {rev.note || 'Revision snapshot'}
                            </p>
                          )}

                          {bullets.length > 0 && (
                            <ul className="list-[circle] pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                              {bullets.map((line, bIdx) => (
                                <li key={`${rev.id}-b-${bIdx}`}>{line}</li>
                              ))}
                            </ul>
                          )}

                          <div className="flex items-center gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => handleRecallRevision(rev)}
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Recall
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRevId(rev.id);
                                setEditingRevNote(rev.note);
                              }}
                              className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              Edit note
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRevisions([rev.id])}
                              className="text-red-500 hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {/* INBOUND BACKLINKS & URL ALIASES TAB */}
            {sideTab === 'links' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mb-2">
                    <Link2 className="w-3.5 h-3.5" />
                    Entries Linking Here ({inboundLinks.length})
                  </h3>
                  {inboundLinks.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No other posts or pages link to this URL yet. Removing or moving it is safe.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {inboundLinks.map((m) => (
                        <div
                          key={m.sourceId}
                          className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                        >
                          <div className="font-medium text-slate-900 dark:text-slate-100">{m.sourceTitle}</div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {m.sourceType} · {m.sourcePath}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                    Preserved Old URL Aliases ({entryAliases.length})
                  </h3>
                  {entryAliases.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      If you rename this slug, Verselio automatically keeps the old path as a 301 redirect alias.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {entryAliases.map((a) => (
                        <div key={a.id} className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {a.fromPath} → {a.toPath}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {effectsTarget && (
        <ImageEffectsModal
          key={effectsTarget.blockId}
          open={true}
          title={effectsTarget.title}
          imageUrl={effectsTarget.url}
          initialEffects={effectsTarget.initialEffects}
          onClose={() => setEffectsTarget(null)}
          onSave={(fx) => {
            effectsTarget.onSaveEffects(fx);
            setEffectsTarget(null);
          }}
        />
      )}

      {mediaPicker && (
        <MediaLibraryPickerModal
          open={true}
          media={state.media}
          title={mediaPicker.title}
          subtitle={mediaPicker.subtitle}
          accept={mediaPicker.accept}
          multiple={mediaPicker.multiple}
          selectedUrls={mediaPicker.selectedUrls}
          onClose={() => setMediaPicker(null)}
          onSelect={(items) => {
            mediaPicker.onSelect(items);
            setMediaPicker(null);
          }}
        />
      )}

      {pendingLeaveAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Unsaved changes"
          className="fixed inset-0 z-[80] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  You have unsaved changes
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  This {kind} has been modified since your last save. Would you like to save your changes before leaving, or discard them?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPendingLeaveAction(null)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  const proceed = pendingLeaveAction;
                  setDraft(normalizedInitialEntry);
                  setBaselineSnapshot(buildContentSnapshot(normalizedInitialEntry));
                  setPendingLeaveAction(null);
                  proceed();
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                Discard Changes
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  const proceed = pendingLeaveAction;
                  const ok = await handleCommit(draft.status);
                  if (ok) {
                    setPendingLeaveAction(null);
                    proceed();
                  } else {
                    setPendingLeaveAction(null);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save & Leave'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
