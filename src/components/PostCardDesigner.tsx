import React, { useMemo, useState } from 'react';
import {
  Anchor,
  Box,
  Check,
  CheckSquare,
  Compass,
  Copy,
  Dices,
  Edit3,
  FileText,
  Heart,
  LayoutGrid,
  Link2,
  Moon,
  Palette,
  Plus,
  Repeat2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Square,
  Star,
  Sun,
  Tag,
  Trash2,
  Video,
  Wand2,
} from 'lucide-react';
import type {
  CmsStateBundle,
  PostCard3DEffect,
  PostCardAnimation,
  PostCardBorderRadius,
  PostCardBorderWidth,
  PostCardCategory,
  PostCardDesignConfig,
  PostCardImageShape,
  PostCardLayout,
  PostCardSeparatorStyle,
  PostCardShadowDepth,
  PostCardShadowOrientation,
  PostCardSize,
  PostCardSurfaceStyle,
  PostCardTemplate,
  PostCardTitleStyle,
} from '../types/cms';
import {
  BUILT_IN_POST_CARD_TEMPLATES,
  CARD_CATEGORY_META,
  CURATED_CARD_PALETTES,
  createCustomCardTemplate,
  deleteCardTemplates,
  duplicateCardTemplates,
  getInitialPostCardTemplates,
  mutatePostCardDesign,
  randomizePostCardDesign,
  restoreBuiltInCardTemplates,
  updateCardTemplate,
} from '../utils/postCardCatalog';
import {
  DEFAULT_POST_CARD_DESIGN,
  DEFAULT_VIDEO_BACKGROUND_CONFIG,
  isFlipFlopAnimation,
  normalizePostCardDesign,
  normalizeVideoBackgroundConfig,
  sortPostsByOrder,
} from '../utils/postCardDesign';
import { PostCardPreview } from './PostCardPreview';
import { ImgAutoParallaxControls } from './ImgAutoParallaxPreview';
import { VideoPostCardSection } from './VideoPostCardSection';

interface PostCardDesignerProps {
  state: CmsStateBundle;
  onSaveDesign: (design: PostCardDesignConfig) => Promise<void>;
  onSaveTemplates: (templates: PostCardTemplate[]) => Promise<void>;
}

const SHADOW_DIRECTIONS: Array<{
  id: PostCardShadowOrientation;
  label: string;
  arrow: string;
}> = [
  { id: 'top-left', label: 'Top Left', arrow: '↖' },
  { id: 'ambient', label: 'Center', arrow: '◎' },
  { id: 'top-right', label: 'Top Right', arrow: '↗' },
  { id: 'bottom-left', label: 'Bottom Left', arrow: '↙' },
  { id: 'bottom', label: 'Bottom', arrow: '↓' },
  { id: 'bottom-right', label: 'Bottom Right', arrow: '↘' },
];

const LAYOUT_OPTIONS: Array<{ id: PostCardLayout; label: string }> = [
  { id: 'vertical', label: 'Vertical' },
  { id: 'diagonal-split', label: 'Diagonal Split' },
  { id: 'diagonal-dark', label: 'Dark Diagonal' },
  { id: 'numbered-cover', label: 'Numbered Cover' },
  { id: 'inset-knockout', label: 'Inset Knockout' },
  { id: 'material-avatar', label: 'Material Avatar' },
  { id: 'teaser-thumb', label: 'Teaser Thumb' },
  { id: 'color-panel', label: 'Color Panel' },
  { id: 'mirror-reflect', label: 'Mirror Reflect' },
  { id: 'circular-showcase', label: 'Circular Hero' },
  { id: 'polaroid-print', label: 'Polaroid Print' },
  { id: 'minimal-editorial', label: 'Minimal Catalog' },
  { id: 'horizontal-left', label: 'Split Left' },
  { id: 'horizontal-right', label: 'Split Right' },
  { id: 'magazine-framed', label: 'Gallery Frame' },
  { id: 'overlay', label: 'Full Overlay' },
];

const SIZE_OPTIONS: Array<{ id: PostCardSize; label: string }> = [
  { id: 'compact', label: 'Compact' },
  { id: 'standard', label: 'Standard' },
  { id: 'featured', label: 'Featured' },
  { id: 'tall-portrait', label: 'Tall Portrait' },
  { id: 'wide-banner', label: 'Wide Banner' },
  { id: 'mini-square', label: 'Mini Square' },
];

const SHAPE_OPTIONS: Array<{ id: PostCardImageShape; label: string }> = [
  { id: 'rect', label: 'Rectangle' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'circle', label: 'Circle' },
  { id: 'arch', label: 'Arch' },
  { id: 'squircle', label: 'Squircle' },
  { id: 'hexagon', label: 'Hexagon' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'diagonal-left', label: 'Diagonal L' },
  { id: 'diagonal-right', label: 'Diagonal R' },
  { id: 'blob', label: 'Organic Blob' },
  { id: 'pill', label: 'Capsule Pill' },
];

const ANIMATION_OPTIONS: Array<{ id: PostCardAnimation; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'flip-flop-y', label: 'Flip-Flop Y (3D)' },
  { id: 'flip-flop-x', label: 'Flip-Flop X (3D)' },
  { id: 'lift-hover', label: 'Lift Hover' },
  { id: 'float-bob', label: 'Float Bob' },
  { id: 'bounce-pop', label: 'Bounce Pop' },
  { id: 'slide-reveal', label: 'Slide Reveal' },
  { id: 'glow-pulse', label: 'Glow Pulse' },
  { id: 'swing-tilt', label: 'Swing Tilt' },
  { id: 'zoom-card', label: 'Zoom Scale' },
  { id: 'curtain-wipe', label: 'Curtain Sheen' },
  { id: 'mirror-rise', label: 'Mirror Rise' },
];

const TITLE_STYLE_OPTIONS: Array<{ id: PostCardTitleStyle; label: string }> = [
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'condensed', label: 'Condensed' },
  { id: 'mono', label: 'Mono' },
  { id: 'knockout', label: 'Knockout' },
];

const CATEGORY_CHOICES: Array<{ id: PostCardCategory; label: string }> = CARD_CATEGORY_META.filter(
  (c): c is { id: PostCardCategory; label: string } => c.id !== 'all'
);

export const PostCardDesigner: React.FC<PostCardDesignerProps> = ({
  state,
  onSaveDesign,
  onSaveTemplates,
}) => {
  const activeTheme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];

  const templates = useMemo(
    () => getInitialPostCardTemplates(state.postCardTemplates),
    [state.postCardTemplates]
  );

  const [studioMode, setStudioMode] = useState<'library' | 'creator' | 'video'>('library');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PostCardCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Creator state
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [cardName, setCardName] = useState('Custom Post Card');
  const [cardCategory, setCardCategory] = useState<PostCardCategory>('custom');
  const [cardSummary, setCardSummary] = useState('Bespoke post card design with custom layout and motion');
  const [draft, setDraft] = useState<PostCardDesignConfig>(() =>
    normalizePostCardDesign(activeTheme?.postCardDesign)
  );
  const [previewMode, setPreviewMode] = useState<'single' | 'grid'>('single');
  const [stageBackdrop, setStageBackdrop] = useState<'light' | 'dark'>('light');
  const [previewFlipped, setPreviewFlipped] = useState(false);

  const [busy, setBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 2800);
  };

  const orderedPosts = useMemo(() => sortPostsByOrder(state.posts), [state.posts]);
  const samplePosts = orderedPosts.slice(0, 3);
  const primarySamplePost = samplePosts[0] || state.posts[0];
  const mediaByUrl = useMemo(() => new Map(state.media.map((m) => [m.url, m])), [state.media]);

  const missingBuiltInCount = useMemo(() => {
    const existingIds = new Set(templates.map((t) => t.id));
    return BUILT_IN_POST_CARD_TEMPLATES.filter((b) => !existingIds.has(b.id)).length;
  }, [templates]);

  const visibleTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (categoryFilter !== 'all' && tpl.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.summary.toLowerCase().includes(q) ||
        tpl.config.layout.toLowerCase().includes(q) ||
        (tpl.config.imageShape || '').toLowerCase().includes(q) ||
        (tpl.config.animation || '').toLowerCase().includes(q)
      );
    });
  }, [templates, categoryFilter, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: templates.length };
    for (const tpl of templates) {
      counts[tpl.category] = (counts[tpl.category] || 0) + 1;
    }
    return counts;
  }, [templates]);

  const updateDraft = <K extends keyof PostCardDesignConfig>(
    key: K,
    value: PostCardDesignConfig[K]
  ) => {
    setDraft((prev) => ({ ...prev, preset: editingTemplateId || 'custom', [key]: value }));
  };

  const openCreatorForTemplate = (tpl: PostCardTemplate) => {
    setEditingTemplateId(tpl.id);
    setCardName(tpl.name);
    setCardCategory(tpl.category);
    setCardSummary(tpl.summary);
    setDraft(normalizePostCardDesign(tpl.config));
    setPreviewFlipped(false);
    setStudioMode('creator');
  };

  const openCreatorNew = () => {
    setEditingTemplateId(null);
    setCardName(`Custom Card #${templates.length + 1}`);
    setCardCategory('custom');
    setCardSummary('Flexible custom post card design');
    setDraft(normalizePostCardDesign(activeTheme?.postCardDesign));
    setPreviewFlipped(false);
    setStudioMode('creator');
  };

  const handleDiceRoll = (openCreator = false) => {
    const rolled = randomizePostCardDesign();
    setDraft(rolled.config);
    setCardName(rolled.name);
    setCardCategory(rolled.category);
    setCardSummary(rolled.summary);
    setPreviewFlipped(false);
    if (openCreator) {
      setEditingTemplateId(null);
      setStudioMode('creator');
    }
    showToast(`Rolled "${rolled.name}" (${rolled.config.animation || 'none'})`);
  };

  const handleEvolveCurrent = () => {
    const evolved = mutatePostCardDesign(draft);
    setDraft(evolved);
    setPreviewFlipped(false);
    showToast('Evolved palette, shape & motion');
  };

  const handleApplyToSite = async (configToApply: PostCardDesignConfig, label?: string) => {
    setBusy(true);
    try {
      await onSaveDesign(configToApply);
      showToast(label ? `Applied "${label}" to active theme` : 'Applied card design to active theme');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAsNewCard = async () => {
    setBusy(true);
    try {
      const { templates: nextList, created } = createCustomCardTemplate(templates, {
        name: cardName,
        category: cardCategory,
        summary: cardSummary,
        config: draft,
      });
      await onSaveTemplates(nextList);
      setEditingTemplateId(created.id);
      setCardName(created.name);
      showToast(`Saved "${created.name}" to library (${nextList.length} total)`);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateExistingCard = async () => {
    if (!editingTemplateId) {
      await handleSaveAsNewCard();
      return;
    }
    setBusy(true);
    try {
      const nextList = updateCardTemplate(templates, editingTemplateId, {
        name: cardName,
        category: cardCategory,
        summary: cardSummary,
        config: draft,
      });
      await onSaveTemplates(nextList);
      showToast(`Updated "${cardName}"`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCards = async (ids: string[]) => {
    if (ids.length === 0) return;
    setBusy(true);
    try {
      const nextList = deleteCardTemplates(templates, ids);
      await onSaveTemplates(nextList);
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
      if (editingTemplateId && ids.includes(editingTemplateId)) {
        setEditingTemplateId(null);
      }
      showToast(ids.length === 1 ? 'Deleted 1 card' : `Deleted ${ids.length} cards`);
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicateCards = async (ids: string[]) => {
    if (ids.length === 0) return;
    setBusy(true);
    try {
      const nextList = duplicateCardTemplates(templates, ids);
      await onSaveTemplates(nextList);
      setSelectedIds([]);
      showToast(ids.length === 1 ? 'Duplicated 1 card' : `Duplicated ${ids.length} cards`);
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreBuiltIns = async () => {
    setBusy(true);
    try {
      const nextList = restoreBuiltInCardTemplates(templates);
      await onSaveTemplates(nextList);
      showToast(`Restored built-in templates (${nextList.length} cards in library)`);
    } finally {
      setBusy(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allVisibleSelected =
    visibleTemplates.length > 0 && visibleTemplates.every((t) => selectedIds.includes(t.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleTemplates.map((t) => t.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...visibleTemplates.map((t) => t.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const activePresetId = activeTheme?.postCardDesign?.preset;

  return (
    <div className="space-y-5">
      {/* Studio Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Post Cards Library &amp; Creator
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Browse 50+ customizable post cards (diagonal splits, 3D flip-flop, circular/geometric frames, knockout, mirror &amp; material), roll random designs, or craft &amp; bulk-manage your own
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {toastMsg && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" />
              <span>{toastMsg}</span>
            </span>
          )}

          {/* Mode Toggle */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setStudioMode('library')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                studioMode === 'library'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Card Library ({templates.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setStudioMode('creator')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                studioMode === 'creator'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Card Creator</span>
            </button>
            <button
              type="button"
              data-testid="post-card-video-tab"
              onClick={() => {
                setDraft((prev) => ({
                  ...prev,
                  videoBackground: normalizeVideoBackgroundConfig({
                    ...DEFAULT_VIDEO_BACKGROUND_CONFIG,
                    ...(prev.videoBackground || {}),
                    enabled: true,
                  }),
                }));
                setStudioMode('video');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                studioMode === 'video'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-sky-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Background Video Card</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleDiceRoll(true)}
            aria-label="Roll dice for random post card design"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Dices className="w-4 h-4" />
            <span>Random Dice</span>
          </button>

          <button
            type="button"
            onClick={openCreatorNew}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Card</span>
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* VIEW 1: 50+ CUSTOMIZABLE POST CARDS LIBRARY + GROUP MANAGEMENT      */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {studioMode === 'library' ? (
        <div className="space-y-4">
          {/* Category Filter + Search Bar */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {CARD_CATEGORY_META.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                      categoryFilter === cat.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {cat.label} ({categoryCounts[cat.id] || 0})
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="relative w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search cards, flip-flop, circle..."
                    aria-label="Search post card templates"
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                {missingBuiltInCount > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRestoreBuiltIns}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore Missing ({missingBuiltInCount})</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Bulk / Group Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70">
            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              <button
                type="button"
                onClick={toggleSelectAllVisible}
                className="inline-flex items-center gap-1.5 font-medium hover:text-slate-900 dark:hover:text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                {allVisibleSelected ? (
                  <CheckSquare className="w-4 h-4 text-blue-600" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
                <span>
                  {allVisibleSelected ? 'Deselect Visible' : `Select All Visible (${visibleTemplates.length})`}
                </span>
              </button>

              {selectedIds.length > 0 && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                    {selectedIds.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-slate-500 hover:text-slate-900 dark:hover:text-white underline cursor-pointer"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>

            {selectedIds.length > 0 ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDuplicateCards(selectedIds)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicate Selected ({selectedIds.length})</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDeleteCards(selectedIds)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Selected ({selectedIds.length})</span>
                </button>
              </div>
            ) : (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Check cards to duplicate or delete in group · Hover Flip-Flop cards to preview 3D rotation
              </span>
            )}
          </div>

          {/* 50+ Cards Interactive Gallery Grid */}
          {visibleTemplates.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No post cards match your current search or category filter.
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => handleDiceRoll(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Roll Random Card</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              data-testid="post-cards-library-grid"
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
            >
              {visibleTemplates.map((tpl, idx) => {
                const isSelected = selectedIds.includes(tpl.id);
                const isActiveOnSite = activePresetId === tpl.id;
                const sampleForCard = samplePosts[idx % Math.max(1, samplePosts.length)] || primarySamplePost;
                const isDarkStageCard =
                  tpl.config.layout === 'mirror-reflect' ||
                  tpl.config.layout === 'diagonal-dark' ||
                  tpl.config.surfaceStyle === 'dark-contrast';

                return (
                  <div
                    key={tpl.id}
                    className={`rounded-xl border flex flex-col overflow-hidden transition-colors bg-white dark:bg-slate-900 ${
                      isSelected
                        ? 'border-blue-500 ring-2 ring-blue-500/25'
                        : isActiveOnSite
                          ? 'border-emerald-500 dark:border-emerald-500/80'
                          : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {/* Card Top Metadata & Group Checkbox */}
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800">
                      <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(tpl.id)}
                          aria-label={`Select ${tpl.name}`}
                          className="rounded border-slate-300 dark:border-slate-600 text-blue-600 cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {tpl.name}
                          </div>
                          <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400 truncate">
                            {tpl.config.layout} · {tpl.config.imageShape || 'rect'} · {tpl.config.animation || 'none'}
                          </div>
                        </div>
                      </label>

                      {isActiveOnSite && (
                        <span className="text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0">
                          Active
                        </span>
                      )}
                    </div>

                    {/* Live Rendered Card Preview Stage */}
                    <div
                      className={`p-4 flex-1 flex flex-col justify-center ${
                        isDarkStageCard
                          ? 'bg-slate-950'
                          : 'bg-slate-100/80 dark:bg-slate-950/60'
                      }`}
                    >
                      {sampleForCard && (
                        <PostCardPreview
                          post={sampleForCard}
                          index={idx}
                          design={tpl.config}
                          theme={activeTheme}
                          author={state.authors.find((a) => a.id === sampleForCard.authorId)}
                          siteUrl={state.siteSettings.siteUrl}
                          mediaByUrl={mediaByUrl}
                          compactPreview
                        />
                      )}
                    </div>

                    {/* Card Action Bar */}
                    <div className="px-3.5 py-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-white dark:bg-slate-900">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApplyToSite(tpl.config, tpl.name)}
                        aria-label={`Apply ${tpl.name} to site`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Use on Site</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openCreatorForTemplate(tpl)}
                          aria-label={`Edit ${tpl.name}`}
                          className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDuplicateCards([tpl.id])}
                          aria-label={`Duplicate ${tpl.name}`}
                          title="Duplicate card"
                          className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteCards([tpl.id])}
                          aria-label={`Delete ${tpl.name}`}
                          title="Delete card"
                          className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : studioMode === 'video' ? (
        /* ═══════════════════════════════════════════════════════════════════ */
        /* VIEW 3: BACKGROUND VIDEO POST CARD STUDIO                           */
        /* ═══════════════════════════════════════════════════════════════════ */
        <VideoPostCardSection
          state={state}
          activeTheme={activeTheme}
          samplePosts={samplePosts}
          mediaByUrl={mediaByUrl}
          draft={draft}
          cardName={cardName}
          busy={busy}
          onCardNameChange={setCardName}
          onUpdateDraft={(updater) => setDraft(updater)}
          onSaveAsNewCard={handleSaveAsNewCard}
          onApplyToSite={handleApplyToSite}
        />
      ) : (
        /* ═══════════════════════════════════════════════════════════════════ */
        /* VIEW 2: FLEXIBLE EVOLVING POST CARD CREATOR                         */
        /* ═══════════════════════════════════════════════════════════════════ */
        <div className="space-y-5">
          {/* Creator Identity & Save Toolbar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Card Name
                </label>
                <input
                  type="text"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  aria-label="Card Name"
                  placeholder="e.g. Obsidian Flip Showcase"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Category
                </label>
                <select
                  value={cardCategory}
                  onChange={(e) => setCardCategory(e.target.value as PostCardCategory)}
                  aria-label="Card Category"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {CATEGORY_CHOICES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-5">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Summary
                </label>
                <input
                  type="text"
                  value={cardSummary}
                  onChange={(e) => setCardSummary(e.target.value)}
                  aria-label="Card Summary"
                  placeholder="Short description of layout, colors, and animation"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleDiceRoll(false)}
                  aria-label="Roll dice to randomize design and animation"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Roll Dice Random</span>
                </button>
                <button
                  type="button"
                  onClick={handleEvolveCurrent}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Evolve Style</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft({ ...DEFAULT_POST_CARD_DESIGN });
                    setPreviewFlipped(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {editingTemplateId && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleUpdateExistingCard}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveAsNewCard}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Save as New Card</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleApplyToSite(draft, cardName)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Apply to Active Theme</span>
                </button>
              </div>
            </div>
          </div>

          {/* Main Split: Flexible Controls (Left) + Sticky Interactive Stage (Right) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-5 space-y-4">
              {/* 1. Layout, Size & Padding */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
                  <span>Layout Architecture, Size &amp; Spacing</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Card Layout (16 Archetypes)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-1.5">
                    {LAYOUT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateDraft('layout', opt.id)}
                        className={`px-2 py-1.5 text-[11px] font-medium rounded-md border text-left truncate cursor-pointer ${
                          draft.layout === opt.id
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Card Size
                    </label>
                    <select
                      value={draft.size || 'standard'}
                      onChange={(e) => updateDraft('size', e.target.value as PostCardSize)}
                      aria-label="Card Size"
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {SIZE_OPTIONS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Inner Padding
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {(['tight', 'normal', 'generous'] as const).map((pad) => (
                        <button
                          key={pad}
                          type="button"
                          onClick={() => updateDraft('paddingScale', pad)}
                          className={`py-1.5 text-[11px] font-medium rounded-md border capitalize cursor-pointer ${
                            (draft.paddingScale || 'normal') === pad
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {pad}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Image Shape (Circular, Geometric, Diagonal) & Motion */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>Image Shape &amp; Framing</span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.imageRing)}
                      onChange={(e) => updateDraft('imageRing', e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                    <span>Accent Ring</span>
                  </label>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-3 gap-1.5">
                  {SHAPE_OPTIONS.map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => updateDraft('imageShape', sh.id)}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-md border truncate cursor-pointer ${
                        (draft.imageShape || 'rect') === sh.id
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Aspect Ratio
                    </label>
                    <div className="grid grid-cols-4 gap-1">
                      {(['16/9', '4/3', '3/2', '1/1'] as const).map((ar) => (
                        <button
                          key={ar}
                          type="button"
                          onClick={() => updateDraft('imageAspect', ar)}
                          className={`py-1.5 text-[10.5px] font-mono rounded-md border cursor-pointer ${
                            draft.imageAspect === ar
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {ar}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Image Hover
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                      {(['none', 'zoom', 'pan', 'color-reveal'] as const).map((ih) => (
                        <button
                          key={ih}
                          type="button"
                          onClick={() => updateDraft('imageHover', ih)}
                          className={`py-1 text-[10.5px] font-medium rounded-md border capitalize cursor-pointer ${
                            draft.imageHover === ih
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {ih === 'color-reveal' ? 'B&W→Color' : ih}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <ImgAutoParallaxControls
                    value={draft.autoParallax}
                    onChange={(autoParallax) => updateDraft('autoParallax', autoParallax)}
                    title="Post Card Auto-Parallax (img-auto-parallax)"
                    compact
                  />
                </div>
              </div>

              {/* 3. Animation (including 3D Flip-Flop) & Perspective */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Box className="w-3.5 h-3.5 text-blue-600" />
                  <span>Animations, 3D Flip-Flop &amp; Depth</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Card Animation
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-1.5">
                    {ANIMATION_OPTIONS.map((anim) => (
                      <button
                        key={anim.id}
                        type="button"
                        onClick={() => {
                          updateDraft('animation', anim.id);
                          setPreviewFlipped(false);
                        }}
                        className={`px-2 py-1.5 text-[11px] font-medium rounded-md border text-left truncate cursor-pointer ${
                          (draft.animation || 'none') === anim.id
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {anim.label}
                      </button>
                    ))}
                  </div>
                </div>

                {isFlipFlopAnimation(draft.animation) && (
                  <div className="p-2.5 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-indigo-800 dark:text-indigo-200">
                      Flip-Flop Trigger
                    </span>
                    <div className="inline-flex gap-1">
                      {(['hover', 'click'] as const).map((trig) => (
                        <button
                          key={trig}
                          type="button"
                          onClick={() => updateDraft('flipTrigger', trig)}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded capitalize cursor-pointer ${
                            (draft.flipTrigger || 'hover') === trig
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {trig}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'none', label: 'Flat 2D' },
                      { id: 'tilt-subtle', label: 'Subtle 3D Tilt' },
                      { id: 'tilt-deep', label: 'Deep 3D Tilt' },
                      { id: 'parallax-depth', label: '3D Depth Parallax' },
                      { id: 'isometric-lift', label: 'Isometric Lift' },
                      { id: 'parallax-float', label: 'Hover Float' },
                    ] as Array<{ id: PostCard3DEffect; label: string }>
                  ).map((fx) => (
                    <button
                      key={fx.id}
                      type="button"
                      onClick={() => updateDraft('effect3d', fx.id)}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-md border text-left cursor-pointer ${
                        draft.effect3d === fx.id
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {fx.label}
                    </button>
                  ))}
                </div>

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 pt-1 cursor-pointer">
                  <span>Specular cursor glare sheen</span>
                  <input
                    type="checkbox"
                    checked={draft.specularGlare}
                    onChange={(e) => updateDraft('specularGlare', e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                </label>
              </div>

              {/* 4. Colors, Curated Palettes & Typography */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Palette className="w-3.5 h-3.5 text-blue-600" />
                    <span>Colors, Palettes &amp; Typography</span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.useCustomColors)}
                      onChange={(e) => updateDraft('useCustomColors', e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                    <span>Custom Colors</span>
                  </label>
                </div>

                {/* Curated One-Click Palettes */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Curated Palettes
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CURATED_CARD_PALETTES.map((pal) => (
                      <button
                        key={pal.name}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            useCustomColors: true,
                            bgColor: pal.bgColor,
                            bgGradientTo: pal.bgGradientTo,
                            textColor: pal.textColor,
                            accentColor: pal.accentColor,
                            borderColor: pal.borderColor,
                            surfaceStyle: pal.surfaceStyle,
                          }))
                        }
                        className="flex items-center gap-1.5 px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-[10.5px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                          style={{
                            background: pal.bgGradientTo
                              ? `linear-gradient(135deg, ${pal.bgColor}, ${pal.accentColor})`
                              : pal.accentColor,
                          }}
                        />
                        <span className="truncate">{pal.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {draft.useCustomColors && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                    {(
                      [
                        { key: 'bgColor', label: 'Background', fallback: '#ffffff' },
                        { key: 'bgGradientTo', label: 'Gradient To', fallback: '' },
                        { key: 'textColor', label: 'Text', fallback: '#0f172a' },
                        { key: 'accentColor', label: 'Accent', fallback: '#2563eb' },
                        { key: 'borderColor', label: 'Border', fallback: '#e2e8f0' },
                      ] as const
                    ).map((field) => (
                      <label key={field.key} className="block">
                        <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                          {field.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={draft[field.key] || field.fallback || '#1e293b'}
                            onChange={(e) => updateDraft(field.key, e.target.value)}
                            className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={draft[field.key] || ''}
                            onChange={(e) => updateDraft(field.key, e.target.value)}
                            placeholder={field.fallback || 'none'}
                            className="w-full min-w-0 px-1.5 py-1 text-[10.5px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                          />
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Title Typography
                    </label>
                    <select
                      value={draft.titleStyle || 'sans'}
                      onChange={(e) => updateDraft('titleStyle', e.target.value as PostCardTitleStyle)}
                      aria-label="Title Typography"
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {TITLE_STYLE_OPTIONS.map((ts) => (
                        <option key={ts.id} value={ts.id}>
                          {ts.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Text Align
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                      {(['left', 'center'] as const).map((al) => (
                        <button
                          key={al}
                          type="button"
                          onClick={() => updateDraft('titleAlign', al)}
                          className={`py-1.5 text-[11px] font-medium rounded-md border capitalize cursor-pointer ${
                            (draft.titleAlign || 'left') === al
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {al}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 5. Borders, Shadows & Separators */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Compass className="w-3.5 h-3.5 text-blue-600" />
                  <span>Borders, Shadows &amp; Separators</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Corner Radius
                    </label>
                    <select
                      value={draft.borderRadius}
                      onChange={(e) => updateDraft('borderRadius', e.target.value as PostCardBorderRadius)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="square">Square (0px)</option>
                      <option value="subtle">Subtle (6px)</option>
                      <option value="rounded">Rounded (14px)</option>
                      <option value="soft">Soft (22px)</option>
                      <option value="pill-top">Arch Top</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Border Weight
                    </label>
                    <select
                      value={draft.borderWidth}
                      onChange={(e) => updateDraft('borderWidth', e.target.value as PostCardBorderWidth)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="none">None</option>
                      <option value="thin">Thin (1px)</option>
                      <option value="medium">Medium (2px)</option>
                      <option value="thick">Thick (3px)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Surface Style
                    </label>
                    <select
                      value={draft.surfaceStyle}
                      onChange={(e) => updateDraft('surfaceStyle', e.target.value as PostCardSurfaceStyle)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="paper">Paper</option>
                      <option value="tinted">Tinted</option>
                      <option value="glass">Frosted Glass</option>
                      <option value="outlined">Outlined</option>
                      <option value="dark-contrast">Dark Contrast</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Shadow Depth
                    </label>
                    <select
                      value={draft.shadowDepth}
                      onChange={(e) => updateDraft('shadowDepth', e.target.value as PostCardShadowDepth)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="none">None</option>
                      <option value="soft">Soft</option>
                      <option value="medium">Medium</option>
                      <option value="deep">Deep</option>
                      <option value="hard-offset">Hard Offset</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Shadow Direction
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {SHADOW_DIRECTIONS.map((dir) => (
                      <button
                        key={dir.id}
                        type="button"
                        onClick={() => updateDraft('shadowOrientation', dir.id)}
                        className={`px-2 py-1 text-[10.5px] font-medium rounded-md border cursor-pointer ${
                          draft.shadowOrientation === dir.id
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {dir.arrow} {dir.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Media Separator
                    </label>
                    <select
                      value={draft.separatorStyle}
                      onChange={(e) =>
                        updateDraft('separatorStyle', e.target.value as PostCardSeparatorStyle)
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="none">None</option>
                      <option value="hairline">Hairline</option>
                      <option value="accent-bar">Accent Bar</option>
                      <option value="dashed">Dashed</option>
                      <option value="double-rule">Double Rule</option>
                      <option value="gradient-fade">Gradient Fade</option>
                      <option value="notched-wave">Notched Wave</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Accent Ornament
                    </label>
                    <select
                      value={draft.accentOrnament}
                      onChange={(e) =>
                        updateDraft(
                          'accentOrnament',
                          e.target.value as PostCardDesignConfig['accentOrnament']
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="none">None</option>
                      <option value="top-bar">Top Bar</option>
                      <option value="bottom-bar">Bottom Bar</option>
                      <option value="corner-index">Index #01</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 6. Interactive Features & Metadata */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Star className="w-3.5 h-3.5 text-amber-500" />
                  <span>Interactive Features &amp; Metadata</span>
                </div>

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-blue-600" /> Enable Post Card Link
                  </span>
                  <input
                    id="postcard-enable-link"
                    type="checkbox"
                    checked={draft.enableCardLink !== false}
                    onChange={(e) => updateDraft('enableCardLink', e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-500" /> 5-Star Reader Voting
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.showStarVoting}
                    onChange={(e) => updateDraft('showStarVoting', e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-500" /> Heart Like Counter
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.showHeartLike}
                    onChange={(e) => updateDraft('showHeartLike', e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <Anchor className="w-3.5 h-3.5 text-blue-600" /> Anchor Copy-Link Button
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.showCopyLink}
                    onChange={(e) => updateDraft('showCopyLink', e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-indigo-600" /> Display Whole Post Content
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(draft.showFullContent)}
                    onChange={(e) => updateDraft('showFullContent', e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-emerald-600" /> Display Post Tags
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.showTags !== false}
                    onChange={(e) => updateDraft('showTags', e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                </label>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'showDate', label: 'Date' },
                      { key: 'showAuthor', label: 'Author' },
                      { key: 'showReadingTime', label: 'Read Time' },
                    ] as const
                  ).map((m) => (
                    <label
                      key={m.key}
                      className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={draft[m.key]}
                        onChange={(e) => updateDraft(m.key, e.target.checked)}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>{m.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Sticky Live Interactive Stage */}
            <div className="xl:col-span-7 xl:sticky xl:top-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Live Interactive Stage — hover or click to test 3D motion &amp; flip-flop
                </div>

                <div className="flex items-center gap-2">
                  {isFlipFlopAnimation(draft.animation) && (
                    <button
                      type="button"
                      onClick={() => setPreviewFlipped((prev) => !prev)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                        previewFlipped
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300'
                      }`}
                    >
                      <Repeat2 className="w-3.5 h-3.5" />
                      <span>{previewFlipped ? 'Show Front' : 'Flip Back'}</span>
                    </button>
                  )}

                  <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('single')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                        previewMode === 'single'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      Single
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('grid')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                        previewMode === 'grid'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      3-Card Grid
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStageBackdrop((b) => (b === 'light' ? 'dark' : 'light'))}
                    aria-label="Toggle preview stage light or dark backdrop"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {stageBackdrop === 'light' ? (
                      <Moon className="w-3.5 h-3.5" />
                    ) : (
                      <Sun className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div
                className={`rounded-2xl border p-6 sm:p-8 transition-colors ${
                  stageBackdrop === 'dark' || draft.layout === 'mirror-reflect'
                    ? 'bg-slate-950 border-slate-800 text-slate-100'
                    : 'bg-slate-100/90 border-slate-200 text-slate-900'
                }`}
              >
                {samplePosts.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-12">
                    Create a post to preview your card design live.
                  </p>
                ) : previewMode === 'single' ? (
                  <div
                    className={`mx-auto ${
                      draft.layout === 'horizontal-left' ||
                      draft.layout === 'horizontal-right' ||
                      draft.layout === 'diagonal-split' ||
                      draft.layout === 'diagonal-dark' ||
                      draft.layout === 'inset-knockout'
                        ? 'max-w-2xl'
                        : 'max-w-sm'
                    }`}
                  >
                    <PostCardPreview
                      post={samplePosts[0]}
                      index={0}
                      design={draft}
                      theme={activeTheme}
                      author={state.authors.find((a) => a.id === samplePosts[0].authorId)}
                      siteUrl={state.siteSettings.siteUrl}
                      mediaByUrl={mediaByUrl}
                      forceFlipped={previewFlipped}
                    />
                  </div>
                ) : (
                  <div
                    className={`grid gap-6 ${
                      draft.layout === 'horizontal-left' ||
                      draft.layout === 'horizontal-right' ||
                      draft.layout === 'diagonal-split' ||
                      draft.layout === 'diagonal-dark' ||
                      draft.layout === 'inset-knockout'
                        ? 'grid-cols-1'
                        : 'grid-cols-1 md:grid-cols-2'
                    }`}
                  >
                    {samplePosts.map((post, i) => (
                      <PostCardPreview
                        key={post.id}
                        post={post}
                        index={i}
                        design={draft}
                        theme={activeTheme}
                        author={state.authors.find((a) => a.id === post.authorId)}
                        siteUrl={state.siteSettings.siteUrl}
                        mediaByUrl={mediaByUrl}
                        forceFlipped={previewFlipped}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Editing:{' '}
                  <strong className="text-slate-900 dark:text-white">{cardName}</strong>
                  {' · '}
                  <span className="font-mono">
                    {draft.layout} · {draft.imageShape || 'rect'} · {draft.animation || 'none'}
                  </span>
                </span>
                <span>Zero-dependency pure HTML5 + CSS3 export ready</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
