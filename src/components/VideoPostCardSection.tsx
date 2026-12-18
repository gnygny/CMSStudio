import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  Type,
  Video,
} from 'lucide-react';
import type {
  CmsStateBundle,
  PostCardBorderRadius,
  PostCardDesignConfig,
  PostCardVideoAlign,
  PostCardVideoBackgroundConfig,
  PostCardVideoFontFamily,
  PostCardVideoOverlayStyle,
  PostCardVideoPosition,
  PostEntry,
  ThemeConfig,
} from '../types/cms';
import {
  DEFAULT_VIDEO_BACKGROUND_CONFIG,
  normalizeVideoBackgroundConfig,
} from '../utils/postCardDesign';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';
import { PostCardPreview } from './PostCardPreview';

interface VideoPostCardSectionProps {
  state: CmsStateBundle;
  activeTheme?: ThemeConfig;
  samplePosts: PostEntry[];
  mediaByUrl: Map<string, CmsStateBundle['media'][number]>;
  draft: PostCardDesignConfig;
  cardName: string;
  busy: boolean;
  onCardNameChange: (name: string) => void;
  onUpdateDraft: (updater: (prev: PostCardDesignConfig) => PostCardDesignConfig) => void;
  onSaveAsNewCard: () => Promise<void>;
  onApplyToSite: (config: PostCardDesignConfig, label?: string) => Promise<void>;
}

const VIDEO_CARD_PRESETS: Array<{
  id: string;
  name: string;
  hint: string;
  patch: Partial<PostCardVideoBackgroundConfig>;
}> = [
  {
    id: 'cinematic-bottom',
    name: 'Cinematic Bottom',
    hint: 'Bottom fade · bold white sans',
    patch: {
      enabled: true,
      minHeightPx: 380,
      overlayStyle: 'gradient-bottom',
      overlayColor: '#020617',
      overlayOpacity: 0.62,
      contentAlign: 'left',
      contentPosition: 'bottom',
      paddingX: 26,
      paddingY: 26,
      contentGapPx: 10,
      fontFamily: 'sans',
      titleSizePx: 26,
      titleWeight: '800',
      titleColor: '#ffffff',
      titleShadow: true,
      contentSizePx: 14,
      contentColor: '#e2e8f0',
      tagTextColor: '#f8fafc',
      tagBgColor: 'rgba(15, 23, 42, 0.58)',
      tagBorderColor: 'rgba(255, 255, 255, 0.28)',
      tagRadiusPx: 999,
    },
  },
  {
    id: 'editorial-center',
    name: 'Editorial Center',
    hint: 'Vignette · centered serif',
    patch: {
      enabled: true,
      minHeightPx: 400,
      overlayStyle: 'vignette',
      overlayColor: '#0f172a',
      overlayOpacity: 0.6,
      contentAlign: 'center',
      contentPosition: 'center',
      paddingX: 30,
      paddingY: 30,
      contentGapPx: 12,
      fontFamily: 'serif',
      titleSizePx: 28,
      titleWeight: '700',
      titleColor: '#ffffff',
      titleShadow: true,
      contentSizePx: 14,
      contentColor: '#f1f5f9',
      tagTextColor: '#fef3c7',
      tagBgColor: 'rgba(180, 83, 9, 0.42)',
      tagBorderColor: 'rgba(253, 224, 71, 0.42)',
      tagRadiusPx: 999,
    },
  },
  {
    id: 'split-showcase',
    name: 'Split Top/Bottom',
    hint: 'Tags top · headline bottom',
    patch: {
      enabled: true,
      minHeightPx: 410,
      overlayStyle: 'gradient-bottom',
      overlayColor: '#0c1e4a',
      overlayOpacity: 0.58,
      contentAlign: 'left',
      contentPosition: 'space-between',
      paddingX: 24,
      paddingY: 24,
      contentGapPx: 8,
      fontFamily: 'display',
      titleSizePx: 25,
      titleWeight: '800',
      titleColor: '#ffffff',
      titleShadow: true,
      contentSizePx: 13,
      contentColor: '#dbeafe',
      tagTextColor: '#ffffff',
      tagBgColor: 'rgba(37, 99, 235, 0.62)',
      tagBorderColor: 'rgba(147, 197, 253, 0.5)',
      tagRadiusPx: 8,
    },
  },
  {
    id: 'noir-mono-right',
    name: 'Noir Mono Right',
    hint: 'Right-aligned · monospace',
    patch: {
      enabled: true,
      minHeightPx: 360,
      overlayStyle: 'solid',
      overlayColor: '#09090b',
      overlayOpacity: 0.54,
      contentAlign: 'right',
      contentPosition: 'bottom',
      paddingX: 28,
      paddingY: 24,
      contentGapPx: 9,
      fontFamily: 'mono',
      titleSizePx: 22,
      titleWeight: '700',
      titleColor: '#f8fafc',
      titleShadow: true,
      contentSizePx: 13,
      contentColor: '#cbd5e1',
      tagTextColor: '#38bdf8',
      tagBgColor: 'rgba(2, 6, 23, 0.72)',
      tagBorderColor: 'rgba(56, 189, 248, 0.45)',
      tagRadiusPx: 4,
    },
  },
];

const FONT_OPTIONS: Array<{ id: PostCardVideoFontFamily; label: string }> = [
  { id: 'sans', label: 'Sans' },
  { id: 'display', label: 'Display' },
  { id: 'serif', label: 'Serif' },
  { id: 'condensed', label: 'Condensed' },
  { id: 'mono', label: 'Mono' },
];

const POSITION_OPTIONS: Array<{ id: PostCardVideoPosition; label: string }> = [
  { id: 'top', label: 'Top' },
  { id: 'center', label: 'Center' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'space-between', label: 'Split Top/Bottom' },
];

const OVERLAY_STYLES: Array<{ id: PostCardVideoOverlayStyle; label: string }> = [
  { id: 'gradient-bottom', label: 'Bottom Fade' },
  { id: 'gradient-top', label: 'Top Fade' },
  { id: 'vignette', label: 'Vignette' },
  { id: 'solid', label: 'Solid Tint' },
];

function safeColorInputValue(color: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;
}

export const VideoPostCardSection: React.FC<VideoPostCardSectionProps> = ({
  state,
  activeTheme,
  samplePosts,
  mediaByUrl,
  draft,
  cardName,
  busy,
  onCardNameChange,
  onUpdateDraft,
  onSaveAsNewCard,
  onApplyToSite,
}) => {
  const [previewMode, setPreviewMode] = useState<'single' | 'grid'>('single');
  const [stageBackdrop, setStageBackdrop] = useState<'light' | 'dark'>('dark');
  const [videoPickerOpen, setVideoPickerOpen] = useState(false);
  const [posterPickerOpen, setPosterPickerOpen] = useState(false);

  const vb = normalizeVideoBackgroundConfig({
    ...DEFAULT_VIDEO_BACKGROUND_CONFIG,
    ...(draft.videoBackground || {}),
    enabled: draft.videoBackground ? draft.videoBackground.enabled : true,
  });

  const previewConfig: PostCardDesignConfig = {
    ...draft,
    videoBackground: vb,
  };

  const patchVideo = (patch: Partial<PostCardVideoBackgroundConfig>) => {
    onUpdateDraft((prev) => {
      const current = normalizeVideoBackgroundConfig({
        ...DEFAULT_VIDEO_BACKGROUND_CONFIG,
        ...(prev.videoBackground || {}),
        enabled: prev.videoBackground ? prev.videoBackground.enabled : true,
      });
      return {
        ...prev,
        preset: 'custom',
        videoBackground: normalizeVideoBackgroundConfig({ ...current, ...patch }),
      };
    });
  };

  const applyPreset = (preset: (typeof VIDEO_CARD_PRESETS)[number]) => {
    patchVideo(preset.patch);
  };

  const resetVideoCard = () => {
    onUpdateDraft((prev) => ({
      ...prev,
      preset: 'custom',
      videoBackground: {
        ...DEFAULT_VIDEO_BACKGROUND_CONFIG,
        enabled: true,
        videoUrl: vb.videoUrl,
        posterUrl: vb.posterUrl,
      },
    }));
  };

  const videoMediaCount = state.media.filter(
    (m) => m.kind === 'video' || /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(m.url)
  ).length;

  return (
    <div data-testid="video-post-card-section" className="space-y-5">
      {/* Top Action & Preset Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Video className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Background Video Post Card Studio
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ambient looping background video with zero visible player commands — customize overlaid Title, Content &amp; Tags
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
              <input
                type="checkbox"
                data-testid="video-card-enabled-toggle"
                checked={vb.enabled}
                onChange={(e) => patchVideo({ enabled: e.target.checked })}
                className="rounded border-slate-300 text-blue-600 cursor-pointer"
              />
              <span>Enable Video Card</span>
            </label>

            <button
              type="button"
              onClick={resetVideoCard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void onSaveAsNewCard()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save to Library</span>
            </button>

            <button
              type="button"
              disabled={busy}
              data-testid="apply-video-card-btn"
              onClick={() => void onApplyToSite(previewConfig, cardName || 'Background Video Card')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Apply to Active Theme</span>
            </button>
          </div>
        </div>

        {/* Name + Quick Presets */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 items-end">
          <div className="lg:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Card Template Name
            </label>
            <input
              type="text"
              value={cardName}
              onChange={(e) => onCardNameChange(e.target.value)}
              placeholder="Cinematic Video Post Card"
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="lg:col-span-9">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-blue-500" />
              <span>One-Click Video Card Presets</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {VIDEO_CARD_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="text-left px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:border-blue-500 dark:hover:border-blue-500 transition-colors cursor-pointer"
                >
                  <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                    {preset.name}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {preset.hint}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Controls (Left) + Sticky Interactive Preview (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 space-y-4">
          {/* 1. Background Video Source & Playback */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white whitespace-nowrap">
                <Film className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Background Video &amp; Frame</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                Loop · Muted · No Controls
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Video Source (MP4 / WebM / OGG)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  data-testid="video-card-url-input"
                  value={vb.videoUrl}
                  onChange={(e) => patchVideo({ videoUrl: e.target.value, enabled: true })}
                  placeholder="/api/media/file/ambient-loop.mp4 or https://..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  data-testid="pick-video-media-btn"
                  onClick={() => setVideoPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Library{videoMediaCount > 0 ? ` (${videoMediaCount})` : ''}</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Optional Poster / Fallback Image
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={vb.posterUrl || ''}
                  onChange={(e) => patchVideo({ posterUrl: e.target.value })}
                  placeholder="Defaults to each post's hero image if empty"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setPosterPickerOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Pick</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Video Fit
                </label>
                <div className="grid grid-cols-2 gap-1">
                  {(['cover', 'contain'] as const).map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      onClick={() => patchVideo({ objectFit: fit })}
                      className={`py-1.5 text-[11px] font-medium rounded-md border capitalize cursor-pointer ${
                        vb.objectFit === fit
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {fit}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Corner Radius
                </label>
                <select
                  value={draft.borderRadius}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({
                      ...prev,
                      borderRadius: e.target.value as PostCardBorderRadius,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="square">Square (0px)</option>
                  <option value="subtle">Subtle (6px)</option>
                  <option value="rounded">Rounded (14px)</option>
                  <option value="soft">Soft (22px)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  <span>Card Height</span>
                  <span className="font-mono text-slate-700 dark:text-slate-200">{vb.minHeightPx}px</span>
                </div>
                <input
                  type="range"
                  min={220}
                  max={600}
                  step={10}
                  value={vb.minHeightPx}
                  onChange={(e) => patchVideo({ minHeightPx: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  <span>Loop Speed</span>
                  <span className="font-mono text-slate-700 dark:text-slate-200">{vb.playbackRate.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.1}
                  value={vb.playbackRate}
                  onChange={(e) => patchVideo({ playbackRate: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 2. Overlay Scrim & Tint */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              <span>Video Overlay Scrim &amp; Contrast</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-1.5">
              {OVERLAY_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => patchVideo({ overlayStyle: st.id })}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                    vb.overlayStyle === st.id
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <label className="block">
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Overlay Color
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={safeColorInputValue(vb.overlayColor, '#020617')}
                    onChange={(e) => patchVideo({ overlayColor: e.target.value })}
                    className="w-8 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={vb.overlayColor}
                    onChange={(e) => patchVideo({ overlayColor: e.target.value })}
                    className="w-full min-w-0 px-2 py-1.5 text-[11px] font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </label>

              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  <span>Overlay Opacity</span>
                  <span className="font-mono text-slate-700 dark:text-slate-200">
                    {Math.round(vb.overlayOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.92}
                  step={0.02}
                  value={vb.overlayOpacity}
                  onChange={(e) => patchVideo({ overlayOpacity: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 3. Position, Alignment & Spacing Margins */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-600" />
              <span>Alignment, Position &amp; Padding</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Horizontal Align
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'left', icon: AlignLeft, label: 'Left' },
                      { id: 'center', icon: AlignCenter, label: 'Center' },
                      { id: 'right', icon: AlignRight, label: 'Right' },
                    ] as Array<{ id: PostCardVideoAlign; icon: React.ComponentType<{ className?: string }>; label: string }>
                  ).map((al) => {
                    const Icon = al.icon;
                    return (
                      <button
                        key={al.id}
                        type="button"
                        data-testid={`video-align-${al.id}`}
                        onClick={() => patchVideo({ contentAlign: al.id })}
                        className={`inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                          vb.contentAlign === al.id
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{al.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Vertical Position
                </label>
                <select
                  data-testid="video-position-select"
                  value={vb.contentPosition}
                  onChange={(e) => patchVideo({ contentPosition: e.target.value as PostCardVideoPosition })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {POSITION_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  <span>Pad X</span>
                  <span className="font-mono">{vb.paddingX}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={56}
                  value={vb.paddingX}
                  onChange={(e) => patchVideo({ paddingX: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  <span>Pad Y</span>
                  <span className="font-mono">{vb.paddingY}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={56}
                  value={vb.paddingY}
                  onChange={(e) => patchVideo({ paddingY: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  <span>Gap</span>
                  <span className="font-mono">{vb.contentGapPx}px</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={32}
                  value={vb.contentGapPx}
                  onChange={(e) => patchVideo({ contentGapPx: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 4. Title & Content Typography, Margins & Colors */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <Type className="w-3.5 h-3.5 text-blue-600" />
                <span>Title &amp; Content Overlay</span>
              </div>
              <select
                data-testid="video-font-select"
                value={vb.fontFamily}
                onChange={(e) => patchVideo({ fontFamily: e.target.value as PostCardVideoFontFamily })}
                aria-label="Overlay Font Family"
                className="px-2 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    Font: {f.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Title block */}
            <div className="p-3 rounded-lg bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vb.showTitle}
                    onChange={(e) => patchVideo({ showTitle: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                  <span>Title</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vb.titleShadow}
                    onChange={(e) => patchVideo({ titleShadow: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                  <span>Text Shadow</span>
                </label>
              </div>

              {vb.showTitle && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="block">
                      <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">Color</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="color"
                          value={safeColorInputValue(vb.titleColor, '#ffffff')}
                          onChange={(e) => patchVideo({ titleColor: e.target.value })}
                          className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={vb.titleColor}
                          onChange={(e) => patchVideo({ titleColor: e.target.value })}
                          className="w-full min-w-0 px-1.5 py-1 text-[10px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                        />
                      </div>
                    </label>
                    <label className="block">
                      <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        Size ({vb.titleSizePx}px)
                      </span>
                      <input
                        type="range"
                        min={14}
                        max={42}
                        value={vb.titleSizePx}
                        onChange={(e) => patchVideo({ titleSizePx: Number(e.target.value) })}
                        className="w-full accent-blue-600 mt-1.5 cursor-pointer"
                      />
                    </label>
                    <label className="block">
                      <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">Weight</span>
                      <select
                        value={vb.titleWeight}
                        onChange={(e) =>
                          patchVideo({
                            titleWeight: e.target.value as PostCardVideoBackgroundConfig['titleWeight'],
                          })
                        }
                        className="w-full px-1.5 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      >
                        <option value="500">500</option>
                        <option value="600">600</option>
                        <option value="700">700</option>
                        <option value="800">800</option>
                        <option value="900">900</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500">
                        <span>Margin Top</span>
                        <span className="font-mono">{vb.titleMarginTopPx}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={44}
                        value={vb.titleMarginTopPx}
                        onChange={(e) => patchVideo({ titleMarginTopPx: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500">
                        <span>Margin Bottom</span>
                        <span className="font-mono">{vb.titleMarginBottomPx}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={44}
                        value={vb.titleMarginBottomPx}
                        onChange={(e) => patchVideo({ titleMarginBottomPx: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Content / Excerpt block */}
            <div className="p-3 rounded-lg bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vb.showContent}
                    onChange={(e) => patchVideo({ showContent: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                  <span>Content / Excerpt</span>
                </label>
                {vb.showContent && (
                  <select
                    value={vb.contentMaxLines}
                    onChange={(e) =>
                      patchVideo({ contentMaxLines: Number(e.target.value) as 2 | 3 | 4 | 6 })
                    }
                    className="px-1.5 py-0.5 text-[10.5px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value={2}>2 lines</option>
                    <option value={3}>3 lines</option>
                    <option value={4}>4 lines</option>
                    <option value={6}>6 lines</option>
                  </select>
                )}
              </div>

              {vb.showContent && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">Color</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="color"
                          value={safeColorInputValue(vb.contentColor, '#e2e8f0')}
                          onChange={(e) => patchVideo({ contentColor: e.target.value })}
                          className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={vb.contentColor}
                          onChange={(e) => patchVideo({ contentColor: e.target.value })}
                          className="w-full min-w-0 px-1.5 py-1 text-[10px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                        />
                      </div>
                    </label>
                    <label className="block">
                      <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        Size ({vb.contentSizePx}px)
                      </span>
                      <input
                        type="range"
                        min={11}
                        max={22}
                        value={vb.contentSizePx}
                        onChange={(e) => patchVideo({ contentSizePx: Number(e.target.value) })}
                        className="w-full accent-blue-600 mt-1.5 cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500">
                        <span>Margin Top</span>
                        <span className="font-mono">{vb.contentMarginTopPx}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={36}
                        value={vb.contentMarginTopPx}
                        onChange={(e) => patchVideo({ contentMarginTopPx: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500">
                        <span>Margin Bottom</span>
                        <span className="font-mono">{vb.contentMarginBottomPx}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={36}
                        value={vb.contentMarginBottomPx}
                        onChange={(e) => patchVideo({ contentMarginBottomPx: Number(e.target.value) })}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* 5. Tags & Metadata Overlay Styling */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <Tag className="w-3.5 h-3.5 text-emerald-600" />
                <span>Tags, Meta &amp; Colors</span>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={vb.showTags}
                  onChange={(e) => patchVideo({ showTags: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 cursor-pointer"
                />
                <span>Show Tags</span>
              </label>
            </div>

            {vb.showTags && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'tagTextColor', label: 'Tag Text', fallback: '#f8fafc' },
                      { key: 'tagBgColor', label: 'Tag Bg', fallback: '#0f172a' },
                      { key: 'tagBorderColor', label: 'Tag Border', fallback: '#ffffff' },
                    ] as const
                  ).map((f) => (
                    <label key={f.key} className="block">
                      <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">{f.label}</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="color"
                          value={safeColorInputValue(vb[f.key], f.fallback)}
                          onChange={(e) => patchVideo({ [f.key]: e.target.value })}
                          className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={vb[f.key]}
                          onChange={(e) => patchVideo({ [f.key]: e.target.value })}
                          className="w-full min-w-0 px-1 py-1 text-[10px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                        />
                      </div>
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Tag Font Size</span>
                      <span className="font-mono">{vb.tagsSizePx}px</span>
                    </div>
                    <input
                      type="range"
                      min={9}
                      max={16}
                      value={vb.tagsSizePx}
                      onChange={(e) => patchVideo({ tagsSizePx: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Tag Radius</span>
                      <span className="font-mono">{vb.tagRadiusPx > 30 ? 'Pill' : `${vb.tagRadiusPx}px`}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      value={Math.min(24, vb.tagRadiusPx)}
                      onChange={(e) =>
                        patchVideo({
                          tagRadiusPx: Number(e.target.value) >= 24 ? 999 : Number(e.target.value),
                        })
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Tags Margin Top</span>
                      <span className="font-mono">{vb.tagsMarginTopPx}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={36}
                      value={vb.tagsMarginTopPx}
                      onChange={(e) => patchVideo({ tagsMarginTopPx: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Tags Margin Bottom</span>
                      <span className="font-mono">{vb.tagsMarginBottomPx}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={36}
                      value={vb.tagsMarginBottomPx}
                      onChange={(e) => patchVideo({ tagsMarginBottomPx: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vb.showMeta}
                    onChange={(e) => patchVideo({ showMeta: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                  <span>Show Date &amp; Author Meta</span>
                </label>
                {vb.showMeta && (
                  <input
                    type="color"
                    value={safeColorInputValue(vb.metaColor, '#cbd5e1')}
                    onChange={(e) => patchVideo({ metaColor: e.target.value })}
                    title="Meta text color"
                    className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                  />
                )}
              </div>

              <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <span>Show Footer Actions (Stars, Heart, Copy Link)</span>
                <input
                  type="checkbox"
                  checked={vb.showFooterActions}
                  onChange={(e) => patchVideo({ showFooterActions: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <span>Enable Clickable Post Link</span>
                <input
                  type="checkbox"
                  checked={draft.enableCardLink !== false}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({ ...prev, enableCardLink: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-blue-600 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Right Sticky Live Preview Stage */}
        <div className="xl:col-span-7 xl:sticky xl:top-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-blue-500" />
              <span>Live Video Background Card Preview</span>
            </div>

            <div className="flex items-center gap-2">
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
                  Grid
                </button>
              </div>

              <button
                type="button"
                onClick={() => setStageBackdrop((b) => (b === 'light' ? 'dark' : 'light'))}
                aria-label="Toggle preview backdrop"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {stageBackdrop === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 sm:p-8 transition-colors ${
              stageBackdrop === 'dark'
                ? 'bg-slate-950 border-slate-800 text-slate-100'
                : 'bg-slate-100/90 border-slate-200 text-slate-900'
            }`}
          >
            {samplePosts.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-12">
                Create a post to preview your background video card live.
              </p>
            ) : previewMode === 'single' ? (
              <div className="max-w-md mx-auto">
                <PostCardPreview
                  post={samplePosts[0]}
                  index={0}
                  design={previewConfig}
                  theme={activeTheme}
                  author={state.authors.find((a) => a.id === samplePosts[0].authorId)}
                  siteUrl={state.siteSettings.siteUrl}
                  mediaByUrl={mediaByUrl}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {samplePosts.slice(0, 2).map((post, i) => (
                  <PostCardPreview
                    key={post.id}
                    post={post}
                    index={i}
                    design={previewConfig}
                    theme={activeTheme}
                    author={state.authors.find((a) => a.id === post.authorId)}
                    siteUrl={state.siteSettings.siteUrl}
                    mediaByUrl={mediaByUrl}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
            <span>
              Video Playback:{' '}
              <strong className="text-slate-900 dark:text-white">
                {vb.enabled ? 'Autoplay Loop · Muted · No Player Controls' : 'Disabled'}
              </strong>
            </span>
            <span className="font-mono text-[11px]">
              {vb.contentAlign} · {vb.contentPosition} · {vb.fontFamily}
            </span>
          </div>
        </div>
      </div>

      {/* Media Library Video Picker */}
      <MediaLibraryPickerModal
        open={videoPickerOpen}
        media={state.media}
        accept="video"
        title="Choose Background Video"
        subtitle="Select an MP4, WebM, or OGG video to loop silently behind your Post Card"
        selectedUrls={vb.videoUrl ? [vb.videoUrl] : []}
        onClose={() => setVideoPickerOpen(false)}
        onSelect={(items) => {
          if (items[0]) {
            patchVideo({ videoUrl: items[0].url, enabled: true });
          }
          setVideoPickerOpen(false);
        }}
      />

      {/* Media Library Poster Image Picker */}
      <MediaLibraryPickerModal
        open={posterPickerOpen}
        media={state.media}
        accept="image"
        title="Choose Fallback Poster Image"
        subtitle="Displayed instantaneously while the looping background video loads"
        selectedUrls={vb.posterUrl ? [vb.posterUrl] : []}
        onClose={() => setPosterPickerOpen(false)}
        onSelect={(items) => {
          if (items[0]) {
            patchVideo({ posterUrl: items[0].url });
          }
          setPosterPickerOpen(false);
        }}
      />
    </div>
  );
};
