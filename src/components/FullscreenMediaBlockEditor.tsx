import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Film,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Sliders,
  X,
} from 'lucide-react';
import type {
  FullscreenMediaBackdropMode,
  FullscreenMediaConfig,
  FullscreenMediaType,
  MediaItem,
} from '../types/cms';
import {
  normalizeFullscreenMediaConfig,
  resolveFullscreenMediaSurfaceRgba,
} from '../utils/fullscreenMedia';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

const inputCls =
  'w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1';

export interface FullscreenMediaBlockEditorProps {
  value?: Partial<FullscreenMediaConfig>;
  media: MediaItem[];
  onChange: (next: FullscreenMediaConfig) => void;
  nestedBlocksSlot: React.ReactNode;
}

export const FullscreenMediaBlockEditor: React.FC<FullscreenMediaBlockEditorProps> = ({
  value,
  media,
  onChange,
  nestedBlocksSlot,
}) => {
  const cfg = useMemo(() => normalizeFullscreenMediaConfig(value), [value]);
  const [pickerTarget, setPickerTarget] = useState<'media' | 'poster' | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const patch = (partial: Partial<FullscreenMediaConfig>) =>
    onChange(normalizeFullscreenMediaConfig({ ...cfg, ...partial }));

  useEffect(() => {
    const v = videoRef.current;
    if (!v || cfg.mediaType !== 'video' || !cfg.mediaUrl) return;
    v.controls = false;
    v.muted = true;
    try {
      v.playbackRate = cfg.playbackRate;
    } catch {
      // ignore unsupported playback rate
    }
    v.play().catch(() => {});
  }, [cfg.mediaType, cfg.mediaUrl, cfg.playbackRate, cfg.loop]);

  const selectedMedia = useMemo(
    () => media.find((m) => m.url === cfg.mediaUrl),
    [media, cfg.mediaUrl]
  );

  const overlayRgba = resolveFullscreenMediaSurfaceRgba(cfg.overlayColor, cfg.overlayOpacity);
  const surfaceRgba = resolveFullscreenMediaSurfaceRgba(
    cfg.contentSurfaceColor,
    cfg.contentSurfaceOpacity
  );
  const justifyContent =
    cfg.verticalAlign === 'top'
      ? 'flex-start'
      : cfg.verticalAlign === 'bottom'
        ? 'flex-end'
        : 'center';
  const alignItems =
    cfg.contentAlign === 'left'
      ? 'flex-start'
      : cfg.contentAlign === 'right'
        ? 'flex-end'
        : 'center';

  return (
    <div className="space-y-4">
      {/* Live Layered Preview */}
      <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950 min-h-[240px] flex flex-col">
        {cfg.mediaUrl ? (
          cfg.mediaType === 'video' ? (
            <video
              ref={videoRef}
              src={cfg.mediaUrl}
              poster={cfg.posterUrl || undefined}
              autoPlay
              muted
              playsInline
              loop={cfg.loop}
              disablePictureInPicture
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
              style={{ objectFit: cfg.objectFit, opacity: cfg.mediaOpacity }}
            />
          ) : (
            <img
              src={cfg.mediaUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
              style={{ objectFit: cfg.objectFit, opacity: cfg.mediaOpacity }}
            />
          )
        ) : (
          <div
            className="absolute inset-0"
            style={{
              opacity: cfg.mediaOpacity,
              background:
                'radial-gradient(circle at 22% 24%, rgba(56,189,248,0.28), transparent 55%), linear-gradient(135deg, #020617, #0f172a 55%, #1e1b4b)',
            }}
          />
        )}

        {/* Customizable Transparency Overlay Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{ background: overlayRgba }}
        />

        {/* Top Badges */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-3 pt-2.5 text-[10px] font-mono">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/75 text-white border border-white/15">
            <Maximize2 className="w-3 h-3 text-sky-400" />
            {cfg.backdropMode === 'fixed-page'
              ? 'Fixed Full-Page Backdrop'
              : `Fullscreen Section (${cfg.minHeightVh}vh)`}
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-950/75 text-slate-200 border border-white/15">
            Media {Math.round(cfg.mediaOpacity * 100)}% · Scrim {Math.round(cfg.overlayOpacity * 100)}%
          </span>
        </div>

        {/* Foreground Translucent Content Preview */}
        <div
          className="relative z-10 flex-1 flex flex-col p-5"
          style={{ justifyContent, alignItems, textAlign: cfg.contentAlign }}
        >
          <div
            className="w-full max-w-lg rounded-xl px-4 py-3.5 transition-all"
            style={{
              backgroundColor: surfaceRgba,
              color: cfg.contentTextColor,
              border: cfg.contentSurfaceOpacity > 0 ? '1px solid rgba(255,255,255,0.18)' : 'none',
            }}
          >
            <div className="text-xs font-semibold opacity-95">
              {cfg.blocks.length === 0
                ? 'Empty Foreground Stage — add any blocks below'
                : `${cfg.blocks.length} compatible nested ${cfg.blocks.length === 1 ? 'block' : 'blocks'} layered on top`}
            </div>
            <div className="mt-1 text-[11px] opacity-80 truncate">
              {cfg.blocks
                .slice(0, 4)
                .map((b) => b.data.text || b.type.replace(/_/g, ' '))
                .join(' · ') || 'Headings, buttons, galleries, 3D scenes, or cards'}
            </div>
          </div>
        </div>
      </div>

      {/* Media Source & Backdrop Mode */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              {cfg.mediaType === 'video' ? (
                <Film className="w-3.5 h-3.5 text-indigo-500" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5 text-sky-500" />
              )}
              Background Media
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-[11px]">
              {(['image', 'video'] as FullscreenMediaType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => patch({ mediaType: t })}
                  className={`px-2.5 py-1 font-medium capitalize cursor-pointer ${
                    cfg.mediaType === t
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPickerTarget('media')}
              className="flex-1 min-w-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-indigo-500/50 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {selectedMedia?.title ||
                  (cfg.mediaUrl
                    ? cfg.mediaUrl.split('/').pop()
                    : `Select ${cfg.mediaType === 'video' ? 'Video' : 'Picture'} from Library...`)}
              </span>
            </button>
            {cfg.mediaUrl && (
              <button
                type="button"
                aria-label="Clear background media"
                onClick={() => patch({ mediaUrl: '' })}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <input
            type="text"
            value={cfg.mediaUrl}
            onChange={(e) => patch({ mediaUrl: e.target.value })}
            placeholder={
              cfg.mediaType === 'video'
                ? '/api/media/demo-video or library video URL'
                : '/src/assets/images/... or library image URL'
            }
            className={`${inputCls} font-mono`}
          />

          {cfg.mediaType === 'video' && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPickerTarget('poster')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-indigo-500 cursor-pointer"
              >
                <ImageIcon className="w-3 h-3" />
                <span>{cfg.posterUrl ? 'Change Poster Image' : 'Optional Poster Image'}</span>
              </button>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.loop}
                  onChange={(e) => patch({ loop: e.target.checked })}
                />
                <span>Loop silently</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                <span>Speed {cfg.playbackRate.toFixed(1)}×</span>
                <input
                  type="range"
                  min={0.4}
                  max={2}
                  step={0.1}
                  value={cfg.playbackRate}
                  onChange={(e) => patch({ playbackRate: Number(e.target.value) })}
                  className="w-16"
                />
              </label>
            </div>
          )}
        </div>

        {/* Compatibility Mode & Dimensions */}
        <div className="space-y-2.5">
          <div>
            <label className={labelCls}>Block Compatibility Mode</label>
            <select
              aria-label="Fullscreen media compatibility mode"
              value={cfg.backdropMode}
              onChange={(e) =>
                patch({ backdropMode: e.target.value as FullscreenMediaBackdropMode })
              }
              className={inputCls}
            >
              <option value="section">
                Fullscreen Section (Hosts nested blocks inside)
              </option>
              <option value="fixed-page">
                Fixed Full-Page Backdrop (Compatible behind all page blocks)
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Min Height ({cfg.minHeightVh}vh)</label>
              <input
                type="range"
                min={40}
                max={100}
                step={2}
                value={cfg.minHeightVh}
                onChange={(e) => patch({ minHeightVh: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div>
              <label className={labelCls}>Object Fit</label>
              <select
                aria-label="Fullscreen media object fit"
                value={cfg.objectFit}
                onChange={(e) => patch({ objectFit: e.target.value as 'cover' | 'contain' })}
                className={inputCls}
              >
                <option value="cover">Cover (Edge-to-Edge)</option>
                <option value="contain">Contain (Full Frame)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Align</label>
              <select
                value={cfg.contentAlign}
                onChange={(e) =>
                  patch({ contentAlign: e.target.value as 'left' | 'center' | 'right' })
                }
                className={inputCls}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Vertical</label>
              <select
                value={cfg.verticalAlign}
                onChange={(e) =>
                  patch({ verticalAlign: e.target.value as 'top' | 'center' | 'bottom' })
                }
                className={inputCls}
              >
                <option value="top">Top</option>
                <option value="center">Center</option>
                <option value="bottom">Bottom</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Max Width</label>
              <input
                type="number"
                min={560}
                max={1400}
                step={40}
                value={cfg.contentMaxWidthPx}
                onChange={(e) => patch({ contentMaxWidthPx: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Transparency & Surface Controls */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
          <Sliders className="w-3.5 h-3.5 text-sky-500" />
          <span>Transparency &amp; Contrast Layers</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="flex justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300">
              <span>Media Opacity</span>
              <span className="font-mono">{Math.round(cfg.mediaOpacity * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={cfg.mediaOpacity}
              onChange={(e) => patch({ mediaOpacity: Number(e.target.value) })}
              className="w-full"
            />
          </label>

          <label className="space-y-1">
            <span className="flex justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300">
              <span>Tint Scrim Transparency</span>
              <span className="font-mono">{Math.round(cfg.overlayOpacity * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={0.95}
              step={0.05}
              value={cfg.overlayOpacity}
              onChange={(e) => patch({ overlayOpacity: Number(e.target.value) })}
              className="w-full"
            />
          </label>

          <label className="space-y-1">
            <span className="flex justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300">
              <span>Content Panel Opacity</span>
              <span className="font-mono">{Math.round(cfg.contentSurfaceOpacity * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={0.95}
              step={0.05}
              value={cfg.contentSurfaceOpacity}
              onChange={(e) => patch({ contentSurfaceOpacity: Number(e.target.value) })}
              className="w-full"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <label className="block">
            <span className={labelCls}>Overlay Tint Color</span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={cfg.overlayColor}
                onChange={(e) => patch({ overlayColor: e.target.value })}
                className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={cfg.overlayColor}
                onChange={(e) => patch({ overlayColor: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
          </label>
          <label className="block">
            <span className={labelCls}>Content Panel Color</span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={cfg.contentSurfaceColor}
                onChange={(e) => patch({ contentSurfaceColor: e.target.value })}
                className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={cfg.contentSurfaceColor}
                onChange={(e) => patch({ contentSurfaceColor: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
          </label>
          <label className="block">
            <span className={labelCls}>Foreground Text Color</span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={cfg.contentTextColor}
                onChange={(e) => patch({ contentTextColor: e.target.value })}
                className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={cfg.contentTextColor}
                onChange={(e) => patch({ contentTextColor: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
          </label>
        </div>
      </div>

      {/* Nested Compatible Blocks Section */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
            <span>Foreground Blocks Layered on Background ({cfg.blocks.length})</span>
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Compatible with all Verselio blocks
          </span>
        </div>
        {nestedBlocksSlot}
      </div>

      {pickerTarget && (
        <MediaLibraryPickerModal
          open={true}
          media={media}
          title={
            pickerTarget === 'poster'
              ? 'Select Video Poster Image'
              : cfg.mediaType === 'video'
                ? 'Select Fullscreen Background Video'
                : 'Select Fullscreen Background Picture'
          }
          accept={pickerTarget === 'poster' ? 'image' : cfg.mediaType === 'video' ? 'video' : 'image'}
          multiple={false}
          selectedUrls={
            pickerTarget === 'poster'
              ? cfg.posterUrl
                ? [cfg.posterUrl]
                : []
              : cfg.mediaUrl
                ? [cfg.mediaUrl]
                : []
          }
          onClose={() => setPickerTarget(null)}
          onSelect={(items) => {
            const picked = items[0];
            if (picked) {
              if (pickerTarget === 'poster') {
                patch({ posterUrl: picked.url });
              } else {
                const detectedType: FullscreenMediaType =
                  picked.kind === 'video' || /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(picked.url)
                    ? 'video'
                    : 'image';
                patch({
                  mediaType: detectedType,
                  mediaUrl: picked.url,
                  posterUrl: detectedType === 'video' ? picked.posterUrl || cfg.posterUrl : '',
                });
              }
            }
            setPickerTarget(null);
          }}
        />
      )}
    </div>
  );
};
