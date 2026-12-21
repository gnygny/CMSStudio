import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, FolderOpen, Trash2 } from 'lucide-react';
import type {
  MediaItem,
  VideoStoriesConfig,
  VideoStoriesOrientation,
  VideoStoriesTransition,
  VideoStoryItem,
} from '../types/cms';
import {
  VIDEO_STORIES_ORIENTATIONS,
  VIDEO_STORIES_TRANSITIONS,
  computeVideoStoriesVerticalVolume,
  normalizeVideoStories,
  resolveVideoStoriesHorizontalSwipe,
} from '../utils/videoStories';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

export const VideoStoriesBlockEditor: React.FC<{
  value?: Partial<VideoStoriesConfig>;
  media?: MediaItem[];
  onChange: (next: VideoStoriesConfig) => void;
}> = ({ value, media = [], onChange }) => {
  const cfg = normalizeVideoStories(value);
  const [activeIdx, setActiveIdx] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [muted, setMuted] = useState(cfg.startMuted);
  const [volume, setVolume] = useState(cfg.startMuted ? 0 : cfg.initialVolume);
  const [showVolHud, setShowVolHud] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startVol: number;
    axis: '' | 'h' | 'v';
  }>({ active: false, startX: 0, startY: 0, startVol: 0, axis: '' });
  const hudTimerRef = useRef<number | null>(null);

  const patch = (partial: Partial<VideoStoriesConfig>) =>
    onChange(normalizeVideoStories({ ...cfg, ...partial }));

  const safeActive = Math.min(activeIdx, Math.max(0, cfg.items.length - 1));
  const currentItem = cfg.items[safeActive];

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = muted || volume === 0;
    vid.volume = Math.max(0, Math.min(1, volume / 100));
  }, [muted, volume, safeActive]);

  useEffect(() => {
    return () => {
      if (hudTimerRef.current !== null) window.clearTimeout(hudTimerRef.current);
    };
  }, []);

  const flashVolHud = () => {
    setShowVolHud(true);
    if (hudTimerRef.current !== null) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => {
      setShowVolHud(false);
      hudTimerRef.current = null;
    }, 900);
  };

  const step = (delta: number) => {
    if (cfg.items.length <= 1) return;
    setActiveIdx((prev) => (prev + delta + cfg.items.length) % cfg.items.length);
    setProgressPct(0);
  };

  const handleAddMedia = (picked: MediaItem[]) => {
    const added: VideoStoryItem[] = picked.map((m, i) => ({
      id: `vs-${Date.now().toString(36)}-${i}`,
      videoUrl: m.url,
      title: m.title || m.filename || `Story ${cfg.items.length + i + 1}`,
      subtitle: '',
    }));
    patch({ items: [...cfg.items, ...added] });
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= cfg.items.length) return;
    const copy = [...cfg.items];
    const [el] = copy.splice(idx, 1);
    copy.splice(target, 0, el);
    patch({ items: copy });
  };

  const removeItem = (idx: number) => {
    patch({ items: cfg.items.filter((_, i) => i !== idx) });
  };

  const updateItem = (idx: number, partial: Partial<VideoStoryItem>) => {
    patch({ items: cfg.items.map((it, i) => (i === idx ? { ...it, ...partial } : it)) });
  };

  const isHorizontal = cfg.orientation === 'horizontal-16-9';

  return (
    <div className="space-y-3 text-xs">
      {/* Live Instagram-Style Swipeable Preview (Zero persistent audio controls; vertical swipe volume + L→R next) */}
      <div
        className={`p-3 rounded-xl border flex flex-col items-center gap-2 ${
          cfg.transparentBackground
            ? 'border-dashed border-slate-300 dark:border-slate-700'
            : 'border-slate-200 dark:border-slate-700 bg-slate-950/90'
        }`}
        style={
          cfg.transparentBackground
            ? {
                backgroundImage:
                  'repeating-conic-gradient(rgba(148,163,184,0.16) 0% 25%, transparent 0% 50%)',
                backgroundSize: '16px 16px',
              }
            : undefined
        }
      >
        <div
          data-testid="video-stories-preview-stage"
          data-transparent={cfg.transparentBackground ? 'true' : 'false'}
          data-full-width={cfg.fullWidth ? 'true' : 'false'}
          data-current-vol={muted ? '0' : String(volume)}
          data-current-muted={muted || volume === 0 ? '1' : '0'}
          data-active-idx={String(safeActive)}
          draggable={false}
          onDragStart={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              startVol: muted ? 0 : volume,
              axis: '',
            };
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore capture error
            }
          }}
          onPointerMove={(e) => {
            const st = dragRef.current;
            if (!st.active) return;
            const dx = e.clientX - st.startX;
            const dy = e.clientY - st.startY;
            if (!st.axis) {
              if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
                st.axis = 'v';
              } else if (Math.abs(dx) > 10 && Math.abs(dx) >= Math.abs(dy)) {
                st.axis = 'h';
              }
            }
            if (st.axis === 'v') {
              const rect = e.currentTarget.getBoundingClientRect();
              const res = computeVideoStoriesVerticalVolume(st.startVol, dy, rect.height || 320);
              setVolume(res.volume);
              setMuted(res.muted);
              flashVolHud();
            }
          }}
          onPointerUp={(e) => {
            const st = dragRef.current;
            if (!st.active) return;
            st.active = false;
            const dx = e.clientX - st.startX;
            const dy = e.clientY - st.startY;
            const lockedAxis = st.axis;
            st.axis = '';
            if (lockedAxis === 'v') return;
            const dir = resolveVideoStoriesHorizontalSwipe(dx, dy, 30);
            if (dir !== 0) {
              step(dir);
            } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
              step(relX < 0.35 ? -1 : 1);
            }
          }}
          onPointerCancel={() => {
            dragRef.current.active = false;
            dragRef.current.axis = '';
          }}
          className="relative overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing border border-white/10"
          style={{
            width: cfg.fullWidth ? '100%' : isHorizontal ? '100%' : '220px',
            maxWidth: cfg.fullWidth ? '100%' : isHorizontal ? '440px' : '240px',
            aspectRatio:
              cfg.orientation === 'horizontal-16-9'
                ? '16 / 9'
                : cfg.orientation === 'square-1-1'
                  ? '1 / 1'
                  : cfg.orientation === 'portrait-4-5'
                    ? '4 / 5'
                    : '9 / 16',
            maxHeight: cfg.fullWidth ? '320px' : undefined,
            borderRadius: cfg.fullWidth ? '0px' : `${cfg.borderRadiusPx}px`,
            backgroundColor: cfg.transparentBackground ? 'transparent' : cfg.backgroundColor,
          }}
        >
          {/* Top Segmented Progress Bar */}
          {cfg.items.length > 0 && (
            <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex gap-1 pointer-events-none">
              {cfg.items.map((it, idx) => (
                <div
                  key={it.id}
                  className="flex-1 rounded-full overflow-hidden"
                  style={{
                    height: `${cfg.progressHeightPx}px`,
                    backgroundColor: cfg.progressTrackColor,
                  }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-100"
                    style={{
                      backgroundColor: cfg.progressColor,
                      width:
                        idx < safeActive
                          ? '100%'
                          : idx === safeActive
                            ? `${Math.max(4, progressPct)}%`
                            : '0%',
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {currentItem?.videoUrl ? (
            <video
              key={currentItem.id}
              ref={videoRef}
              src={currentItem.videoUrl}
              autoPlay
              playsInline
              muted={muted || volume === 0}
              loop={cfg.items.length === 1 && cfg.loopDeck}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration > 0) setProgressPct((v.currentTime / v.duration) * 100);
              }}
              onEnded={() => {
                if (cfg.items.length > 1 && cfg.autoAdvanceOnEnd) step(1);
              }}
              className="w-full h-full object-cover pointer-events-none"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4 text-center gap-2">
              <span className="text-[11px]">Select videos from Media Library to preview swipeable stories</span>
            </div>
          )}

          {cfg.showTitleOverlay && currentItem && (currentItem.title || currentItem.subtitle) && (
            <div className="absolute left-3 right-6 bottom-3 z-10 text-white drop-shadow pointer-events-none">
              {currentItem.title && <div className="font-bold text-xs truncate">{currentItem.title}</div>}
              {currentItem.subtitle && (
                <div className="text-[10px] opacity-80 truncate">{currentItem.subtitle}</div>
              )}
            </div>
          )}

          {/* Transient Vertical-Swipe Volume HUD (appears ONLY while swiping up/down) */}
          <div
            data-testid="video-stories-vol-hud"
            className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-1.5 px-2 py-2.5 rounded-xl bg-black/75 border border-white/20 text-white transition-opacity duration-150 ${
              showVolHud ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="w-1.5 h-20 rounded-full bg-white/25 overflow-hidden flex items-end">
              <div
                className="w-full rounded-full bg-white transition-all duration-75"
                style={{ height: `${muted ? 0 : volume}%` }}
              />
            </div>
            <span className="text-[10px] font-bold tabular-nums min-w-[30px] text-center">
              {muted || volume === 0 ? 'Muted' : `${volume}%`}
            </span>
          </div>
        </div>
        <span className="text-[11px] text-slate-400 text-center">
          Swipe Left → Right for next video · Swipe Up/Down for volume (down to mute) · Story{' '}
          {cfg.items.length ? safeActive + 1 : 0}/{cfg.items.length}
        </span>
      </div>

      {/* Add Videos from Media Library */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500">
          Videos from Media Library ({cfg.items.length})
        </span>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>Add Videos from Media Library</span>
        </button>
      </div>

      {/* Video List */}
      {cfg.items.length > 0 && (
        <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
          {cfg.items.map((it, idx) => (
            <div
              key={it.id}
              className="flex items-center gap-2 p-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <span className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <input
                type="text"
                value={it.title || ''}
                onChange={(e) => updateItem(idx, { title: e.target.value })}
                placeholder="Optional story title"
                className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => moveItem(idx, -1)}
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                aria-label="Move video up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => moveItem(idx, 1)}
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                aria-label="Move video down"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => removeItem(idx)}
                className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                aria-label="Remove video"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Customization Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60">
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Orientation / Aspect</span>
          <select
            value={cfg.orientation}
            onChange={(e) => {
              const nextOrient = e.target.value as VideoStoriesOrientation;
              const meta = VIDEO_STORIES_ORIENTATIONS.find((o) => o.id === nextOrient);
              patch({
                orientation: nextOrient,
                maxWidthPx: meta?.defaultMaxW || cfg.maxWidthPx,
              });
            }}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {VIDEO_STORIES_ORIENTATIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Swap Transition</span>
          <select
            value={cfg.transition}
            onChange={(e) => patch({ transition: e.target.value as VideoStoriesTransition })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {VIDEO_STORIES_TRANSITIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Max Width ({cfg.maxWidthPx}px)</span>
          <input
            type="range"
            min={260}
            max={1200}
            step={20}
            value={cfg.maxWidthPx}
            onChange={(e) => patch({ maxWidthPx: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Corner Radius ({cfg.borderRadiusPx}px)</span>
          <input
            type="range"
            min={0}
            max={36}
            value={cfg.borderRadiusPx}
            onChange={(e) => patch({ borderRadiusPx: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Progress Bar Color</span>
          <input
            type="color"
            value={cfg.progressColor}
            onChange={(e) => patch({ progressColor: e.target.value })}
            className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Progress Height ({cfg.progressHeightPx}px)</span>
          <input
            type="range"
            min={2}
            max={8}
            value={cfg.progressHeightPx}
            onChange={(e) => patch({ progressHeightPx: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Shadow</span>
          <select
            value={cfg.shadowPreset}
            onChange={(e) =>
              patch({ shadowPreset: e.target.value as 'none' | 'subtle' | 'elevated' | 'glow' })
            }
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="elevated">Elevated Cinema</option>
            <option value="glow">Accent Glow</option>
            <option value="subtle">Subtle</option>
            <option value="none">None</option>
          </select>
        </label>
        <div className="space-y-0.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] text-slate-500">Backdrop Color</span>
            <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                data-testid="video-stories-transparent-toggle"
                checked={cfg.transparentBackground}
                onChange={(e) => patch({ transparentBackground: e.target.checked })}
              />
              <span>Transparent</span>
            </label>
          </div>
          <input
            type="color"
            aria-label="Video story backdrop color"
            disabled={cfg.transparentBackground}
            value={cfg.backgroundColor}
            onChange={(e) => patch({ backgroundColor: e.target.value })}
            className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer disabled:opacity-40"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-3 col-span-2 sm:col-span-3">
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              data-testid="video-stories-fullwidth-toggle"
              checked={cfg.fullWidth}
              onChange={(e) => patch({ fullWidth: e.target.checked })}
            />
            <span>Full Width</span>
          </label>
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.autoAdvanceOnEnd}
              onChange={(e) => patch({ autoAdvanceOnEnd: e.target.checked })}
            />
            <span>Auto-Next</span>
          </label>
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.showTitleOverlay}
              onChange={(e) => patch({ showTitleOverlay: e.target.checked })}
            />
            <span>Title</span>
          </label>
        </div>
      </div>

      <MediaLibraryPickerModal
        open={pickerOpen}
        media={media}
        accept="video"
        multiple
        title="Select Story Videos from Media Library"
        onClose={() => setPickerOpen(false)}
        onSelect={handleAddMedia}
      />
    </div>
  );
};
