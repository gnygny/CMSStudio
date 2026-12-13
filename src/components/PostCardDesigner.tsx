import React, { useMemo, useState } from 'react';
import {
  Anchor,
  Box,
  Check,
  Compass,
  FileText,
  Heart,
  LayoutGrid,
  Moon,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Star,
  Sun,
  Tag,
} from 'lucide-react';
import type {
  CmsStateBundle,
  PostCard3DEffect,
  PostCardBorderRadius,
  PostCardBorderWidth,
  PostCardDesignConfig,
  PostCardLayout,
  PostCardSeparatorStyle,
  PostCardShadowDepth,
  PostCardShadowOrientation,
  PostCardSurfaceStyle,
} from '../types/cms';
import {
  DEFAULT_POST_CARD_DESIGN,
  normalizePostCardDesign,
  POST_CARD_PRESETS,
  sortPostsByOrder,
} from '../utils/postCardDesign';
import { PostCardPreview } from './PostCardPreview';

interface PostCardDesignerProps {
  state: CmsStateBundle;
  onSaveDesign: (design: PostCardDesignConfig) => Promise<void>;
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

export const PostCardDesigner: React.FC<PostCardDesignerProps> = ({ state, onSaveDesign }) => {
  const activeTheme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];

  const [draft, setDraft] = useState<PostCardDesignConfig>(() =>
    normalizePostCardDesign(activeTheme?.postCardDesign)
  );
  const [previewMode, setPreviewMode] = useState<'single' | 'grid'>('single');
  const [stageBackdrop, setStageBackdrop] = useState<'light' | 'dark'>('light');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const orderedPosts = useMemo(() => sortPostsByOrder(state.posts), [state.posts]);
  const samplePosts = orderedPosts.slice(0, 3);
  const mediaByUrl = useMemo(() => new Map(state.media.map((m) => [m.url, m])), [state.media]);

  const update = <K extends keyof PostCardDesignConfig>(key: K, value: PostCardDesignConfig[K]) => {
    setDraft((prev) => ({ ...prev, preset: 'custom', [key]: value }));
    setSavedNotice(false);
  };

  const applyPreset = (presetConfig: PostCardDesignConfig) => {
    setDraft({ ...presetConfig });
    setSavedNotice(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveDesign(draft);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2600);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Post Card Designer
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Design 3D perspective, borders, directional shadows, media separators, star voting, and anchor link sharing for published cards
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setDraft({ ...DEFAULT_POST_CARD_DESIGN });
              setSavedNotice(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white whitespace-nowrap cursor-pointer"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving...' : savedNotice ? 'Saved to Theme' : 'Save Card Design'}</span>
          </button>
        </div>
      </div>

      {/* One-Click Presets Row */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-900 dark:text-white">
            Card Style Presets
          </span>
          <span className="text-[11px] text-slate-500">
            Applies to static HTML5 export &amp; live preview
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
          {POST_CARD_PRESETS.map((preset) => {
            const active = draft.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.config)}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  {preset.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                  {preset.summary}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Studio: Controls (Left) + Sticky Interactive Stage (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-5 space-y-4">
          {/* 1. Layout & Surface */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
              <span>Layout, Surface &amp; Media</span>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Card Layout Structure
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'vertical', label: 'Vertical' },
                    { id: 'horizontal-left', label: 'Split Left' },
                    { id: 'horizontal-right', label: 'Split Right' },
                    { id: 'magazine-framed', label: 'Framed' },
                    { id: 'overlay', label: 'Image Overlay' },
                  ] as Array<{ id: PostCardLayout; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => update('layout', item.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                      draft.layout === item.id
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Card Surface
                </label>
                <select
                  value={draft.surfaceStyle}
                  onChange={(e) => update('surfaceStyle', e.target.value as PostCardSurfaceStyle)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="paper">Clean Paper</option>
                  <option value="tinted">Tinted Surface</option>
                  <option value="outlined">High-Contrast Outlined</option>
                  <option value="glass">Frosted Glass</option>
                  <option value="dark-contrast">Dark Obsidian Card</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Image Aspect Ratio
                </label>
                <select
                  value={draft.imageAspect}
                  onChange={(e) => update('imageAspect', e.target.value as PostCardDesignConfig['imageAspect'])}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="16/9">16:9 Widescreen</option>
                  <option value="3/2">3:2 Editorial</option>
                  <option value="4/3">4:3 Classic</option>
                  <option value="1/1">1:1 Square</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Image Hover Motion
                </label>
                <select
                  value={draft.imageHover}
                  onChange={(e) => update('imageHover', e.target.value as PostCardDesignConfig['imageHover'])}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="none">None</option>
                  <option value="zoom">Smooth Zoom</option>
                  <option value="color-reveal">Grayscale → Color</option>
                  <option value="pan">Editorial Pan</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Accent Ornament
                </label>
                <select
                  value={draft.accentOrnament}
                  onChange={(e) => update('accentOrnament', e.target.value as PostCardDesignConfig['accentOrnament'])}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="none">None</option>
                  <option value="top-bar">Top Accent Rule</option>
                  <option value="bottom-bar">Bottom Accent Rule</option>
                  <option value="corner-index">Editorial Index (01, 02)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. 3D Effects & Perspective */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <Box className="w-3.5 h-3.5 text-blue-600" />
              <span>3D Perspective &amp; Depth</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'none', label: 'Flat' },
                  { id: 'tilt-subtle', label: '3D Subtle Tilt' },
                  { id: 'tilt-deep', label: '3D Deep Tilt' },
                  { id: 'isometric-lift', label: 'Isometric Lift' },
                  { id: 'parallax-float', label: 'Float Elevate' },
                  { id: 'parallax-depth', label: '3D Depth Parallax' },
                ] as Array<{ id: PostCard3DEffect; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => update('effect3d', item.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                    draft.effect3d === item.id
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="flex items-center justify-between pt-1 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <span>Interactive 3D specular light glare on hover</span>
              <input
                type="checkbox"
                checked={draft.specularGlare}
                onChange={(e) => update('specularGlare', e.target.checked)}
                className="accent-blue-600 w-4 h-4"
              />
            </label>
          </div>

          {/* 3. Borders & Directional Shadows */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <Square className="w-3.5 h-3.5 text-blue-600" />
              <span>Borders &amp; Directional Shadows</span>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Corner Geometry (Square → Rounded)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {(
                  [
                    { id: 'square', label: 'Square' },
                    { id: 'subtle', label: 'Crisp' },
                    { id: 'rounded', label: 'Rounded' },
                    { id: 'soft', label: 'Soft' },
                    { id: 'pill-top', label: 'Arch Top' },
                  ] as Array<{ id: PostCardBorderRadius; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => update('borderRadius', item.id)}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                      draft.borderRadius === item.id
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Border Width
                </label>
                <select
                  value={draft.borderWidth}
                  onChange={(e) => update('borderWidth', e.target.value as PostCardBorderWidth)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="none">Borderless</option>
                  <option value="thin">1px Hairline</option>
                  <option value="medium">2px Medium</option>
                  <option value="thick">3px Bold Frame</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Shadow Depth
                </label>
                <select
                  value={draft.shadowDepth}
                  onChange={(e) => update('shadowDepth', e.target.value as PostCardShadowDepth)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="none">None</option>
                  <option value="soft">Soft Diffusion</option>
                  <option value="medium">Medium Elevation</option>
                  <option value="deep">Deep Studio</option>
                  <option value="hard-offset">Hard Offset</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Shadow Color Tint
                </label>
                <select
                  value={draft.shadowTint}
                  onChange={(e) => update('shadowTint', e.target.value as 'neutral' | 'accent')}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="neutral">Neutral Ink</option>
                  <option value="accent">Theme Accent</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <Compass className="w-3.5 h-3.5" />
                <span>Shadow Orientation</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {SHADOW_DIRECTIONS.map((dir) => (
                  <button
                    key={dir.id}
                    type="button"
                    onClick={() => update('shadowOrientation', dir.id)}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md border flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      draft.shadowOrientation === dir.id
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span aria-hidden="true">{dir.arrow}</span>
                    <span>{dir.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Picture-to-Text Separator & Interactive Features */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Media Separator &amp; Card Features</span>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                Separator Between Picture &amp; Text
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'none', label: 'None' },
                    { id: 'hairline', label: 'Hairline' },
                    { id: 'accent-bar', label: 'Accent Bar' },
                    { id: 'dashed', label: 'Dashed' },
                    { id: 'double-rule', label: 'Double Rule' },
                    { id: 'gradient-fade', label: 'Gradient' },
                    { id: 'notched-wave', label: 'Notched' },
                  ] as Array<{ id: PostCardSeparatorStyle; label: string }>
                ).map((sep) => (
                  <button
                    key={sep.id}
                    type="button"
                    onClick={() => update('separatorStyle', sep.id)}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                      draft.separatorStyle === sep.id
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sep.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Star className="w-3.5 h-3.5 text-amber-500" />
                  Optional Star Voting (Unique Per User)
                </span>
                <input
                  type="checkbox"
                  checked={draft.showStarVoting}
                  onChange={(e) => update('showStarVoting', e.target.checked)}
                  className="accent-blue-600 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Heart className="w-3.5 h-3.5 text-rose-500" />
                  Optional Heart Like Button (Unique Per User)
                </span>
                <input
                  type="checkbox"
                  checked={draft.showHeartLike}
                  onChange={(e) => update('showHeartLike', e.target.checked)}
                  className="accent-blue-600 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Anchor className="w-3.5 h-3.5 text-blue-600" />
                  Optional Anchor Copy-Link Button
                </span>
                <input
                  type="checkbox"
                  checked={draft.showCopyLink}
                  onChange={(e) => update('showCopyLink', e.target.checked)}
                  className="accent-blue-600 w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <span className="inline-flex items-center gap-2 font-medium">
                  <FileText className="w-3.5 h-3.5 text-emerald-600" />
                  Display Whole Post Content Under Picture (Optional)
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(draft.showFullContent)}
                  onChange={(e) => update('showFullContent', e.target.checked)}
                  className="accent-blue-600 w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Tag className="w-3.5 h-3.5 text-indigo-600" />
                  Show Tags on Post Card
                </span>
                <input
                  type="checkbox"
                  checked={draft.showTags}
                  onChange={(e) => update('showTags', e.target.checked)}
                  className="accent-blue-600 w-4 h-4"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showDate}
                  onChange={(e) => update('showDate', e.target.checked)}
                  className="accent-blue-600"
                />
                <span>Show Date</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showAuthor}
                  onChange={(e) => update('showAuthor', e.target.checked)}
                  className="accent-blue-600"
                />
                <span>Show Author</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showReadingTime}
                  onChange={(e) => update('showReadingTime', e.target.checked)}
                  className="accent-blue-600"
                />
                <span>Reading Time</span>
              </label>
            </div>

            <div className={`flex items-center justify-between pt-1 ${draft.showFullContent ? 'opacity-50' : ''}`}>
              <span className="text-xs text-slate-600 dark:text-slate-300">
                {draft.showFullContent ? 'Excerpt Length (Full post shown)' : 'Excerpt Length'}
              </span>
              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
                {([2, 3, 4] as const).map((lines) => (
                  <button
                    key={lines}
                    type="button"
                    disabled={Boolean(draft.showFullContent)}
                    onClick={() => update('excerptLines', lines)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer disabled:cursor-not-allowed ${
                      draft.excerptLines === lines
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {lines} lines
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Live Interactive Stage */}
        <div className="xl:col-span-7 xl:sticky xl:top-20 space-y-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                Live Interactive Card Stage
                <span className="ml-2 font-normal text-slate-500">
                  Move cursor over cards for 3D tilt, click stars to vote, or click Anchor to copy link
                </span>
              </div>

              <div className="flex items-center gap-1.5">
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
                    Single Focus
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
                    Grid ({samplePosts.length})
                  </button>
                </div>

                <button
                  type="button"
                  aria-label="Toggle stage backdrop"
                  onClick={() => setStageBackdrop((b) => (b === 'light' ? 'dark' : 'light'))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {stageBackdrop === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div
              className={`p-6 sm:p-10 transition-colors ${
                stageBackdrop === 'dark'
                  ? 'bg-slate-950'
                  : 'bg-slate-100/90'
              }`}
            >
              {samplePosts.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-500">
                  Create a post to preview your live card design.
                </div>
              ) : previewMode === 'single' ? (
                <div className={`mx-auto ${draft.layout === 'horizontal-left' || draft.layout === 'horizontal-right' ? 'max-w-2xl' : 'max-w-sm'}`}>
                  <PostCardPreview
                    post={samplePosts[0]}
                    index={0}
                    design={draft}
                    theme={activeTheme}
                    author={state.authors.find((a) => a.id === samplePosts[0].authorId)}
                    siteUrl={state.siteSettings.siteUrl}
                    mediaByUrl={mediaByUrl}
                  />
                </div>
              ) : (
                <div
                  className={`grid gap-6 ${
                    draft.layout === 'horizontal-left' || draft.layout === 'horizontal-right'
                      ? 'grid-cols-1'
                      : 'grid-cols-1 md:grid-cols-2'
                  }`}
                >
                  {samplePosts.map((post, idx) => (
                    <PostCardPreview
                      key={post.id}
                      post={post}
                      index={idx}
                      design={draft}
                      theme={activeTheme}
                      author={state.authors.find((a) => a.id === post.authorId)}
                      siteUrl={state.siteSettings.siteUrl}
                      mediaByUrl={mediaByUrl}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
