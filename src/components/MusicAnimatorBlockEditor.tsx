import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Copy,
  FolderOpen,
  GripVertical,
  Layers,
  Maximize2,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  MediaItem,
  MusicAnimatorCategory,
  MusicAnimatorConfig,
  MusicAnimatorPalettePreset,
  MusicAnimatorTimelineClip,
  MusicAnimatorTransition,
  MusicAnimatorVisualId,
} from '../types/cms';
import {
  MUSIC_ANIMATOR_COMBO_PRESETS,
  MUSIC_ANIMATOR_PALETTES,
  MUSIC_ANIMATOR_VISUALS,
  MUSIC_ANIMATOR_VISUAL_MAP,
  createMusicAnimatorClip,
  normalizeMusicAnimatorConfig,
  renderMusicAnimatorThumbSvg,
} from '../utils/musicAnimatorCatalog';
import {
  createVisualRenderState,
  ensureGlobalMusicAudioBus,
  renderMusicAnimatorVisual,
  sampleAudioFeatures,
  setGlobalDemoBeatActive,
} from '../utils/musicAnimatorEngine';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

interface MusicAnimatorBlockEditorProps {
  value?: Partial<MusicAnimatorConfig>;
  media: MediaItem[];
  onChange: (next: MusicAnimatorConfig) => void;
}

type GalleryFilter = 'all' | 'signature' | 'expanded' | MusicAnimatorCategory;

const TRANSITION_OPTIONS: Array<{ value: MusicAnimatorTransition; label: string }> = [
  { value: 'slide', label: 'Horizontal Slide' },
  { value: 'crossfade', label: 'Smooth Crossfade' },
  { value: 'zoom-morph', label: 'Zoom Morph' },
  { value: 'wipe', label: 'Curtain Wipe' },
  { value: 'iris', label: 'Radial Iris' },
];

const inputCls =
  'w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500';
const labelCls = 'block text-[11px] font-medium text-slate-600 dark:text-slate-300';

export const MusicAnimatorBlockEditor: React.FC<MusicAnimatorBlockEditorProps> = ({
  value,
  media,
  onChange,
}) => {
  const cfg = useMemo(() => normalizeMusicAnimatorConfig(value), [value]);

  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [paletteFilter, setPaletteFilter] = useState<'all' | 'dark' | 'vivid' | 'cool' | 'warm' | 'editorial'>('all');
  const [paletteSearch, setPaletteSearch] = useState('');
  const [settingsTab, setSettingsTab] = useState<'style' | 'audio' | 'layout'>('style');
  const [selectedClipIdx, setSelectedClipIdx] = useState<number>(0);
  const [timelinePlaying, setTimelinePlaying] = useState<boolean>(cfg.timelineAutoplay);
  const [demoBeatOn, setDemoBeatOn] = useState<boolean>(false);
  const [isDragOverTimeline, setIsDragOverTimeline] = useState<boolean>(false);
  const [draggedClipIndex, setDraggedClipIndex] = useState<number | null>(null);
  const [audioSourceLabel, setAudioSourceLabel] = useState<string>('Ambient');
  const [audioLive, setAudioLive] = useState<boolean>(false);
  const [meterLevels, setMeterLevels] = useState<number[]>([0.2, 0.3, 0.25, 0.2, 0.18, 0.15]);
  const [mediaPickerOpen, setMediaPickerOpen] = useState<boolean>(false);

  // Live preview stage state
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const localAudioRef = useRef<HTMLAudioElement | null>(null);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  const activeIndexRef = useRef<number>(0);
  const [activePreviewIndex, setActivePreviewIndex] = useState<number>(0);
  const currentVisualIdRef = useRef<MusicAnimatorVisualId>(
    cfg.useTimeline && cfg.clips.length > 0 ? cfg.clips[0].visualId : cfg.activeVisualId
  );
  const [activeVisualIdState, setActiveVisualIdState] = useState<MusicAnimatorVisualId>(
    currentVisualIdRef.current
  );

  const timelinePlayingRef = useRef(timelinePlaying);
  timelinePlayingRef.current = timelinePlaying;

  const stateCurRef = useRef(createVisualRenderState());
  const statePrevRef = useRef(createVisualRenderState());
  const offCurRef = useRef<HTMLCanvasElement | null>(null);
  const offPrevRef = useRef<HTMLCanvasElement | null>(null);
  const clipElapsedRef = useRef<number>(0);
  const clipBeatsRef = useRef<number>(0);
  const transRef = useRef<{
    active: boolean;
    fromId: MusicAnimatorVisualId;
    startMs: number;
    durMs: number;
    dir: number;
    style: MusicAnimatorTransition;
  }>({
    active: false,
    fromId: currentVisualIdRef.current,
    startMs: 0,
    durMs: cfg.transitionDurationMs,
    dir: 1,
    style: cfg.transitionStyle,
  });

  const dragStateRef = useRef<{ down: boolean; startX: number; startY: number }>({
    down: false,
    startX: 0,
    startY: 0,
  });

  const patch = useCallback(
    (partial: Partial<MusicAnimatorConfig>) => {
      onChange(normalizeMusicAnimatorConfig({ ...cfgRef.current, ...partial }));
    },
    [onChange]
  );

  // Clean up demo beat when unmounting
  useEffect(() => {
    ensureGlobalMusicAudioBus();
    return () => {
      setGlobalDemoBeatActive(false);
    };
  }, []);

  const toggleDemoBeat = () => {
    const next = !demoBeatOn;
    setDemoBeatOn(next);
    setGlobalDemoBeatActive(next);
  };

  const triggerVisualSwap = useCallback(
    (
      nextVisualId: MusicAnimatorVisualId,
      nextIdx: number,
      dir: number,
      overrideStyle?: MusicAnimatorTransition
    ) => {
      if (nextVisualId === currentVisualIdRef.current && nextIdx === activeIndexRef.current) {
        return;
      }
      transRef.current = {
        active: true,
        fromId: currentVisualIdRef.current,
        startMs: performance.now(),
        durMs: cfgRef.current.transitionDurationMs || 520,
        dir: dir >= 0 ? 1 : -1,
        style: overrideStyle || cfgRef.current.transitionStyle || 'slide',
      };
      const tmp = statePrevRef.current;
      statePrevRef.current = stateCurRef.current;
      stateCurRef.current = tmp;
      currentVisualIdRef.current = nextVisualId;
      activeIndexRef.current = nextIdx;
      clipElapsedRef.current = 0;
      clipBeatsRef.current = 0;
      setActiveVisualIdState(nextVisualId);
      setActivePreviewIndex(nextIdx);
    },
    []
  );

  const stepStage = useCallback(
    (delta: number) => {
      const c = cfgRef.current;
      if (c.useTimeline && c.clips.length > 0) {
        const len = c.clips.length;
        const nextIdx = ((activeIndexRef.current + delta) % len + len) % len;
        const clip = c.clips[nextIdx];
        triggerVisualSwap(clip.visualId, nextIdx, delta, clip.transition);
        setSelectedClipIdx(nextIdx);
      } else {
        const idx = MUSIC_ANIMATOR_VISUALS.findIndex((v) => v.id === currentVisualIdRef.current);
        const len = MUSIC_ANIMATOR_VISUALS.length;
        const nextIdx = (((idx >= 0 ? idx : 0) + delta) % len + len) % len;
        const nextVis = MUSIC_ANIMATOR_VISUALS[nextIdx].id;
        triggerVisualSwap(nextVis, nextIdx, delta);
        patch({ activeVisualId: nextVis });
      }
    },
    [patch, triggerVisualSwap]
  );

  // Sync when activeVisualId or clips change externally
  useEffect(() => {
    if (cfg.useTimeline && cfg.clips.length > 0) {
      const safeIdx = Math.min(activeIndexRef.current, cfg.clips.length - 1);
      const clip = cfg.clips[safeIdx];
      if (clip && clip.visualId !== currentVisualIdRef.current && !transRef.current.active) {
        currentVisualIdRef.current = clip.visualId;
        activeIndexRef.current = safeIdx;
        setActiveVisualIdState(clip.visualId);
        setActivePreviewIndex(safeIdx);
      }
    } else if (cfg.activeVisualId !== currentVisualIdRef.current) {
      const idx = MUSIC_ANIMATOR_VISUALS.findIndex((v) => v.id === cfg.activeVisualId);
      triggerVisualSwap(cfg.activeVisualId, Math.max(0, idx), 1);
    }
  }, [cfg.activeVisualId, cfg.clips, cfg.useTimeline, triggerVisualSwap]);

  // Main 60fps Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!offCurRef.current) offCurRef.current = document.createElement('canvas');
    if (!offPrevRef.current) offPrevRef.current = document.createElement('canvas');
    const offCur = offCurRef.current;
    const offPrev = offPrevRef.current;
    const offCurCtx = offCur.getContext('2d');
    const offPrevCtx = offPrev.getContext('2d');

    let cw = 640;
    let ch = 340;
    let dpr = 1;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cw = Math.max(160, Math.round(rect.width));
      ch = Math.max(160, Math.round(rect.height));
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      offCur.width = canvas.width;
      offCur.height = canvas.height;
      offPrev.width = canvas.width;
      offPrev.height = canvas.height;
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);

    let rafId = 0;
    let lastMs = performance.now();
    let lastUiSyncMs = 0;

    const loop = (nowMs: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.max(0.004, Math.min(0.08, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      const c = cfgRef.current;
      const audio = sampleAudioFeatures(c, nowMs / 1000, dt, localAudioRef.current);

      if (nowMs - lastUiSyncMs > 120) {
        lastUiSyncMs = nowMs;
        setAudioLive(audio.isLiveAudio);
        setAudioSourceLabel(audio.sourceLabel);
        setMeterLevels([
          audio.sub,
          audio.bass,
          audio.lowMid,
          audio.mid,
          audio.highMid,
          audio.high,
        ]);
      }

      if (c.useTimeline && timelinePlayingRef.current && c.clips.length > 1) {
        const curClip = c.clips[activeIndexRef.current] || c.clips[0];
        clipElapsedRef.current += dt;
        if (audio.beatTriggered) clipBeatsRef.current += 1;
        const done =
          c.timelineTrigger === 'beats'
            ? clipBeatsRef.current >= Math.max(4, curClip.beatCount)
            : clipElapsedRef.current >= Math.max(1.5, curClip.durationSec);
        if (done) {
          if (activeIndexRef.current + 1 < c.clips.length || c.timelineLoop) {
            const nextIdx = (activeIndexRef.current + 1) % c.clips.length;
            const nextClip = c.clips[nextIdx];
            triggerVisualSwap(nextClip.visualId, nextIdx, 1, nextClip.transition);
          } else {
            timelinePlayingRef.current = false;
            setTimelinePlaying(false);
          }
        }
      }

      const activeClip =
        c.useTimeline && c.clips.length > 0
          ? c.clips[activeIndexRef.current] || c.clips[0]
          : null;
      const cInt = activeClip ? activeClip.intensity : 1;
      const cSpd = activeClip ? activeClip.speed : 1;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const tr = transRef.current;
      if (tr.active && offCurCtx && offPrevCtx) {
        const prog = Math.max(0, Math.min(1, (nowMs - tr.startMs) / Math.max(140, tr.durMs)));
        const ease = 1 - Math.pow(1 - prog, 3);
        offPrevCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        offCurCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderMusicAnimatorVisual(
          offPrevCtx,
          tr.fromId,
          cw,
          ch,
          audio,
          c,
          statePrevRef.current,
          cInt,
          cSpd
        );
        renderMusicAnimatorVisual(
          offCurCtx,
          currentVisualIdRef.current,
          cw,
          ch,
          audio,
          c,
          stateCurRef.current,
          cInt,
          cSpd
        );
        ctx.clearRect(0, 0, cw, ch);

        if (tr.style === 'slide') {
          const ox = -tr.dir * ease * cw;
          ctx.drawImage(offPrev, 0, 0, offPrev.width, offPrev.height, ox, 0, cw, ch);
          ctx.drawImage(offCur, 0, 0, offCur.width, offCur.height, ox + tr.dir * cw, 0, cw, ch);
        } else if (tr.style === 'zoom-morph') {
          ctx.globalAlpha = 1 - ease;
          const s1 = 1 + ease * 0.15;
          ctx.save();
          ctx.translate(cw / 2, ch / 2);
          ctx.scale(s1, s1);
          ctx.drawImage(offPrev, 0, 0, offPrev.width, offPrev.height, -cw / 2, -ch / 2, cw, ch);
          ctx.restore();
          ctx.globalAlpha = ease;
          const s2 = 0.86 + ease * 0.14;
          ctx.save();
          ctx.translate(cw / 2, ch / 2);
          ctx.scale(s2, s2);
          ctx.drawImage(offCur, 0, 0, offCur.width, offCur.height, -cw / 2, -ch / 2, cw, ch);
          ctx.restore();
          ctx.globalAlpha = 1;
        } else if (tr.style === 'wipe') {
          ctx.drawImage(offPrev, 0, 0, offPrev.width, offPrev.height, 0, 0, cw, ch);
          ctx.save();
          const wx = tr.dir > 0 ? 0 : cw * (1 - ease);
          ctx.beginPath();
          ctx.rect(wx, 0, cw * ease, ch);
          ctx.clip();
          ctx.drawImage(offCur, 0, 0, offCur.width, offCur.height, 0, 0, cw, ch);
          ctx.restore();
        } else if (tr.style === 'iris') {
          ctx.drawImage(offPrev, 0, 0, offPrev.width, offPrev.height, 0, 0, cw, ch);
          ctx.save();
          ctx.beginPath();
          ctx.arc(cw / 2, ch / 2, Math.hypot(cw, ch) * 0.55 * ease, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(offCur, 0, 0, offCur.width, offCur.height, 0, 0, cw, ch);
          ctx.restore();
        } else {
          ctx.globalAlpha = 1 - ease;
          ctx.drawImage(offPrev, 0, 0, offPrev.width, offPrev.height, 0, 0, cw, ch);
          ctx.globalAlpha = ease;
          ctx.drawImage(offCur, 0, 0, offCur.width, offCur.height, 0, 0, cw, ch);
          ctx.globalAlpha = 1;
        }
        if (prog >= 1) tr.active = false;
      } else {
        renderMusicAnimatorVisual(
          ctx,
          currentVisualIdRef.current,
          cw,
          ch,
          audio,
          c,
          stateCurRef.current,
          cInt,
          cSpd
        );
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [triggerVisualSwap]);

  // Filtered visual gallery
  const filteredVisuals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MUSIC_ANIMATOR_VISUALS.filter((v) => {
      if (galleryFilter === 'signature' && v.group !== 'signature') return false;
      if (galleryFilter === 'expanded' && v.group !== 'expanded') return false;
      if (
        galleryFilter !== 'all' &&
        galleryFilter !== 'signature' &&
        galleryFilter !== 'expanded' &&
        v.category !== galleryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.shortName.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.reactivityTag.toLowerCase().includes(q)
      );
    });
  }, [galleryFilter, searchQuery]);

  // Timeline CRUD helpers
  const appendClipToTimeline = (visualId: MusicAnimatorVisualId, insertAt?: number) => {
    const newClip = createMusicAnimatorClip(visualId, {
      transition: cfg.transitionStyle,
    });
    const nextClips = [...cfg.clips];
    if (typeof insertAt === 'number' && insertAt >= 0 && insertAt <= nextClips.length) {
      nextClips.splice(insertAt, 0, newClip);
      setSelectedClipIdx(insertAt);
    } else {
      nextClips.push(newClip);
      setSelectedClipIdx(nextClips.length - 1);
    }
    patch({ useTimeline: true, clips: nextClips });
    const targetIdx = typeof insertAt === 'number' ? insertAt : nextClips.length - 1;
    triggerVisualSwap(visualId, targetIdx, 1, newClip.transition);
  };

  const updateClip = (idx: number, partial: Partial<MusicAnimatorTimelineClip>) => {
    const nextClips = cfg.clips.map((c, i) => (i === idx ? { ...c, ...partial } : c));
    patch({ clips: nextClips });
  };

  const duplicateClip = (idx: number) => {
    const src = cfg.clips[idx];
    if (!src) return;
    const dup = createMusicAnimatorClip(src.visualId, {
      durationSec: src.durationSec,
      beatCount: src.beatCount,
      transition: src.transition,
      intensity: src.intensity,
      speed: src.speed,
    });
    const nextClips = [...cfg.clips];
    nextClips.splice(idx + 1, 0, dup);
    patch({ clips: nextClips });
    setSelectedClipIdx(idx + 1);
  };

  const removeClip = (idx: number) => {
    if (cfg.clips.length <= 1) return;
    const nextClips = cfg.clips.filter((_, i) => i !== idx);
    const nextSel = Math.max(0, Math.min(selectedClipIdx, nextClips.length - 1));
    setSelectedClipIdx(nextSel);
    patch({ clips: nextClips });
  };

  const moveClip = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= cfg.clips.length) return;
    const nextClips = [...cfg.clips];
    const [item] = nextClips.splice(fromIdx, 1);
    nextClips.splice(toIdx, 0, item);
    setSelectedClipIdx(toIdx);
    patch({ clips: nextClips });
  };

  const applyPalettePreset = (presetId: MusicAnimatorPalettePreset) => {
    const p = MUSIC_ANIMATOR_PALETTES.find((x) => x.id === presetId);
    if (!p) return;
    patch({
      palettePreset: presetId,
      backgroundColor: p.bg,
      primaryColor: p.primary,
      secondaryColor: p.secondary,
      accentColor: p.accent,
    });
  };

  const applyComboPreset = (comboId: string) => {
    const combo = MUSIC_ANIMATOR_COMBO_PRESETS.find((c) => c.id === comboId);
    if (!combo) return;
    const clips = combo.clips.map((c) =>
      createMusicAnimatorClip(c.visualId, {
        durationSec: c.durationSec,
        beatCount: c.beatCount,
        transition: c.transition,
      })
    );
    patch({ useTimeline: true, clips });
    setSelectedClipIdx(0);
    if (clips[0]) {
      triggerVisualSwap(clips[0].visualId, 0, 1, clips[0].transition);
    }
  };

  const paletteColors = useMemo(
    () => ({
      bg: cfg.backgroundColor,
      primary: cfg.primaryColor,
      secondary: cfg.secondaryColor,
      accent: cfg.accentColor,
    }),
    [cfg.backgroundColor, cfg.primaryColor, cfg.secondaryColor, cfg.accentColor]
  );

  const activeMeta = MUSIC_ANIMATOR_VISUAL_MAP[activeVisualIdState] || MUSIC_ANIMATOR_VISUALS[0];
  const selectedClip = cfg.clips[selectedClipIdx] || cfg.clips[0];

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cfg.enableSwipe) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragStateRef.current = { down: true, startX: e.clientX, startY: e.clientY };
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.down) return;
    dragStateRef.current.down = false;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.1) {
      stepStage(dx < 0 ? 1 : -1);
    }
  };

  const handleTimelineDrop = (e: React.DragEvent, insertAt?: number) => {
    e.preventDefault();
    setIsDragOverTimeline(false);
    const visualId = (e.dataTransfer.getData('application/x-vsl-ma-visual') ||
      e.dataTransfer.getData('text/plain')) as MusicAnimatorVisualId;
    const clipFromRaw = e.dataTransfer.getData('application/x-vsl-ma-clip-idx');

    if (clipFromRaw !== '' && !Number.isNaN(Number(clipFromRaw))) {
      const fromIdx = Number(clipFromRaw);
      const targetIdx = typeof insertAt === 'number' ? insertAt : cfg.clips.length - 1;
      moveClip(fromIdx, targetIdx);
      setDraggedClipIndex(null);
      return;
    }

    if (visualId && MUSIC_ANIMATOR_VISUAL_MAP[visualId]) {
      appendClipToTimeline(visualId, insertAt);
    }
    setDraggedClipIndex(null);
  };

  return (
    <div
      data-testid="music-animator-editor"
      className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5"
    >
      {/* Top Stage Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-slate-950 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                Music Animator
              </span>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                #{String(activeMeta.index).padStart(2, '0')} {activeMeta.name}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              45 zero-text reactive displays · Swipe to swap · Reacts to all audio blocks
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Live 6-band frequency telemetry bars */}
          <div
            className="flex items-end gap-0.5 h-6 px-2 py-1 rounded-md bg-slate-900 border border-slate-700/80"
            title={`Audio input: ${audioSourceLabel}`}
          >
            {meterLevels.map((lvl, i) => (
              <span
                key={i}
                className="w-1 rounded-sm transition-all duration-75"
                style={{
                  height: `${Math.max(20, Math.min(100, Math.round(lvl * 100)))}%`,
                  backgroundColor: lvl > 0.62 ? cfg.accentColor : cfg.primaryColor,
                }}
              />
            ))}
            <span className="ml-1.5 text-[10px] font-mono text-slate-300">
              {audioLive ? audioSourceLabel : 'Idle'}
            </span>
          </div>

          <button
            type="button"
            data-testid="ma-demo-beat-btn"
            onClick={toggleDemoBeat}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition ${
              demoBeatOn
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-500/60'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            {demoBeatOn ? 'Stop Demo Beat' : 'Demo Beat'}
          </button>

          {cfg.useTimeline && cfg.clips.length > 1 && (
            <button
              type="button"
              onClick={() => setTimelinePlaying((p) => !p)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-amber-500/60"
            >
              {timelinePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {timelinePlaying ? 'Pause' : 'Play'}
            </button>
          )}

          <label
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 cursor-pointer hover:border-amber-500/60"
            title="Expand Music Animator edge-to-edge across the full viewport width"
          >
            <input
              type="checkbox"
              data-testid="ma-fullwidth-toggle"
              checked={cfg.fullWidth}
              onChange={(e) => patch({ fullWidth: e.target.checked })}
              className="rounded accent-amber-500"
            />
            <span>Full Width</span>
          </label>

          <button
            type="button"
            onClick={() => {
              if (stageRef.current?.requestFullscreen) {
                stageRef.current.requestFullscreen().catch(() => {});
              }
            }}
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:text-amber-500"
            title="Fullscreen preview"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Swipeable Canvas Stage */}
      <div
        ref={stageRef}
        data-testid="ma-live-stage"
        onPointerDown={handleStagePointerDown}
        onPointerUp={handleStagePointerUp}
        className={`relative w-full overflow-hidden border border-slate-800/80 select-none ${
          cfg.enableSwipe ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        style={{
          height: `${Math.min(400, Math.max(240, Math.round(cfg.heightPx * 0.72)))}px`,
          borderRadius: `${cfg.fullWidth ? 8 : Math.min(24, cfg.borderRadiusPx)}px`,
          backgroundColor: cfg.transparentBackground ? 'transparent' : cfg.backgroundColor,
          backgroundImage: cfg.transparentBackground
            ? 'radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px)'
            : undefined,
          backgroundSize: cfg.transparentBackground ? '14px 14px' : undefined,
        }}
      >
        <canvas
          ref={canvasRef}
          data-testid="ma-live-canvas"
          className="block w-full h-full"
        />

        {cfg.fallbackAudioUrl && (
          <audio
            ref={localAudioRef}
            src={cfg.fallbackAudioUrl}
            preload="none"
            loop
            crossOrigin="anonymous"
            className="hidden"
          />
        )}

        {cfg.showNavArrows && (
          <>
            <button
              type="button"
              data-testid="ma-stage-prev"
              onClick={() => stepStage(-1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-slate-950/70 hover:bg-slate-900 border border-slate-700/70 text-slate-200 hover:text-amber-400 flex items-center justify-center transition"
              title="Previous visualization (or swipe right)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              data-testid="ma-stage-next"
              onClick={() => stepStage(1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-slate-950/70 hover:bg-slate-900 border border-slate-700/70 text-slate-200 hover:text-amber-400 flex items-center justify-center transition"
              title="Next visualization (or swipe left)"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {cfg.showDotBar && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/70 border border-slate-700/60">
            {(cfg.useTimeline ? cfg.clips : MUSIC_ANIMATOR_VISUALS.slice(0, 10)).map((_, idx) => {
              const isAct = activePreviewIndex % (cfg.useTimeline ? cfg.clips.length : 10) === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (cfg.useTimeline && cfg.clips[idx]) {
                      triggerVisualSwap(
                        cfg.clips[idx].visualId,
                        idx,
                        idx >= activePreviewIndex ? 1 : -1,
                        cfg.clips[idx].transition
                      );
                      setSelectedClipIdx(idx);
                    } else if (MUSIC_ANIMATOR_VISUALS[idx]) {
                      const vId = MUSIC_ANIMATOR_VISUALS[idx].id;
                      triggerVisualSwap(vId, idx, idx >= activePreviewIndex ? 1 : -1);
                      patch({ activeVisualId: vId });
                    }
                  }}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: isAct ? '18px' : '6px',
                    backgroundColor: isAct ? cfg.accentColor : 'rgba(148,163,184,0.45)',
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Drag & Drop Combination Timeline */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Animation Timeline
            </span>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              ({cfg.clips.length} {cfg.clips.length === 1 ? 'clip' : 'clips'})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => patch({ useTimeline: !cfg.useTimeline })}
              className={`px-2 py-1 rounded-md text-[11px] font-medium border transition ${
                cfg.useTimeline
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              {cfg.useTimeline ? 'Sequence Mode' : 'Single Mode'}
            </button>

            <select
              value={cfg.timelineTrigger}
              onChange={(e) =>
                patch({ timelineTrigger: e.target.value as 'time' | 'beats' })
              }
              className="px-2 py-1 rounded-md text-[11px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              title="Advance clips by seconds or detected music beats"
            >
              <option value="time">Switch by Time (s)</option>
              <option value="beats">Switch by Beats</option>
            </select>

            <button
              type="button"
              onClick={() => patch({ timelineLoop: !cfg.timelineLoop })}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border transition ${
                cfg.timelineLoop
                  ? 'bg-slate-900 text-amber-400 border-amber-500/50'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
              title="Loop timeline continuously"
            >
              <Repeat className="w-3 h-3" />
              Loop
            </button>

            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) applyComboPreset(e.target.value);
                e.target.value = '';
              }}
              className="px-2 py-1 rounded-md text-[11px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
            >
              <option value="">Load Combo Preset…</option>
              {MUSIC_ANIMATOR_COMBO_PRESETS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({c.clips.length})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Timeline Track Dropzone */}
        <div
          data-testid="ma-timeline-dropzone"
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            if (!isDragOverTimeline) setIsDragOverTimeline(true);
          }}
          onDragLeave={() => setIsDragOverTimeline(false)}
          onDrop={(e) => handleTimelineDrop(e)}
          className={`flex items-stretch gap-2 overflow-x-auto pb-1.5 pt-1 px-1.5 rounded-lg border-2 border-dashed transition min-h-[86px] ${
            isDragOverTimeline
              ? 'border-amber-500 bg-amber-500/10'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
          }`}
        >
          {cfg.clips.map((clip, idx) => {
            const meta = MUSIC_ANIMATOR_VISUAL_MAP[clip.visualId] || MUSIC_ANIMATOR_VISUALS[0];
            const isSelected = idx === selectedClipIdx;
            const isPlayingThis = cfg.useTimeline && idx === activePreviewIndex;
            const svg = renderMusicAnimatorThumbSvg(clip.visualId, paletteColors);

            return (
              <div
                key={clip.id}
                data-testid="ma-timeline-clip"
                draggable
                onDragStart={(e) => {
                  setDraggedClipIndex(idx);
                  e.dataTransfer.setData('application/x-vsl-ma-clip-idx', String(idx));
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onDrop={(e) => {
                  e.stopPropagation();
                  handleTimelineDrop(e, idx);
                }}
                onDragEnd={() => setDraggedClipIndex(null)}
                onClick={() => {
                  setSelectedClipIdx(idx);
                  triggerVisualSwap(clip.visualId, idx, idx >= activePreviewIndex ? 1 : -1, clip.transition);
                }}
                className={`group relative flex items-center gap-2 shrink-0 w-44 p-1.5 rounded-lg border cursor-pointer transition ${
                  isSelected
                    ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/30'
                    : isPlayingThis
                      ? 'border-blue-500/70 bg-blue-50/40 dark:bg-blue-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600'
                } ${draggedClipIndex === idx ? 'opacity-45' : ''}`}
              >
                <GripVertical className="w-3 h-3 text-slate-400 shrink-0 cursor-grab" />
                <div
                  className="w-11 h-11 rounded-md overflow-hidden border border-slate-700/60 shrink-0"
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {idx + 1}. {meta.shortName}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    {cfg.timelineTrigger === 'beats' ? `${clip.beatCount} beats` : `${clip.durationSec}s`} · {clip.transition}
                  </div>
                  <div className="flex items-center gap-1 mt-1 opacity-80 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateClip(idx);
                      }}
                      className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
                      title="Duplicate clip"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    {cfg.clips.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeClip(idx);
                        }}
                        className="p-0.5 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-500"
                        title="Remove clip"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex flex-col items-center justify-center shrink-0 w-32 px-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-[10px] text-slate-500 dark:text-slate-400">
            <Plus className="w-3.5 h-3.5 mb-0.5 text-amber-500" />
            Drop square visual button here
          </div>
        </div>

        {/* Selected Clip Parameter Strip */}
        {selectedClip && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
            <div>
              <label className={labelCls}>
                {cfg.timelineTrigger === 'beats' ? 'Clip Beats' : 'Duration (sec)'}
              </label>
              {cfg.timelineTrigger === 'beats' ? (
                <input
                  type="number"
                  min={4}
                  max={128}
                  step={4}
                  value={selectedClip.beatCount}
                  onChange={(e) =>
                    updateClip(selectedClipIdx, { beatCount: Number(e.target.value) || 16 })
                  }
                  className={inputCls}
                />
              ) : (
                <input
                  type="number"
                  min={1.5}
                  max={120}
                  step={0.5}
                  value={selectedClip.durationSec}
                  onChange={(e) =>
                    updateClip(selectedClipIdx, { durationSec: Number(e.target.value) || 8 })
                  }
                  className={inputCls}
                />
              )}
            </div>

            <div>
              <label className={labelCls}>Entry Transition</label>
              <select
                value={selectedClip.transition}
                onChange={(e) =>
                  updateClip(selectedClipIdx, {
                    transition: e.target.value as MusicAnimatorTransition,
                  })
                }
                className={inputCls}
              >
                {TRANSITION_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelCls}>
                Reactivity ({selectedClip.intensity.toFixed(2)}×)
              </label>
              <input
                type="range"
                min={0.4}
                max={2.0}
                step={0.05}
                value={selectedClip.intensity}
                onChange={(e) =>
                  updateClip(selectedClipIdx, { intensity: Number(e.target.value) })
                }
                className="w-full accent-amber-500 mt-1.5"
              />
            </div>

            <div>
              <label className={labelCls}>
                Clip Speed ({selectedClip.speed.toFixed(2)}×)
              </label>
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.05}
                value={selectedClip.speed}
                onChange={(e) =>
                  updateClip(selectedClipIdx, { speed: Number(e.target.value) })
                }
                className="w-full accent-amber-500 mt-1.5"
              />
            </div>
          </div>
        )}
      </div>

      {/* 45 Square Illustrated Visual Buttons Gallery */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                ['all', 'All 45'],
                ['signature', 'Signature 25'],
                ['expanded', 'Expanded +20'],
                ['waves', 'Waves'],
                ['geometry', '3D & Geometry'],
                ['meters', 'Meters'],
                ['organic', 'Organic'],
              ] as Array<[GalleryFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setGalleryFilter(key)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition ${
                  galleryFilter === key
                    ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-44">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter 45 visuals…"
              className="w-full pl-8 pr-2.5 py-1 text-[11px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div
          data-testid="ma-visual-grid"
          className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9 gap-2 max-h-72 overflow-y-auto pr-1"
        >
          {filteredVisuals.map((v) => {
            const isActive = activeVisualIdState === v.id;
            const svg = renderMusicAnimatorThumbSvg(v.id, paletteColors);

            return (
              <div
                key={v.id}
                data-testid={`ma-visual-btn-${v.id}`}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-vsl-ma-visual', v.id);
                  e.dataTransfer.setData('text/plain', v.id);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => {
                  const idx = MUSIC_ANIMATOR_VISUALS.findIndex((x) => x.id === v.id);
                  triggerVisualSwap(v.id, idx, 1);
                  patch({ activeVisualId: v.id });
                }}
                title={`${v.name} — Click to preview, drag onto timeline or click + to add`}
                className={`group relative flex flex-col items-center cursor-grab active:cursor-grabbing rounded-lg p-1 border transition ${
                  isActive
                    ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/50'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <div
                  className="w-full aspect-square rounded-md overflow-hidden border border-slate-800/70"
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
                <button
                  type="button"
                  data-testid={`ma-add-clip-${v.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    appendClipToTimeline(v.id);
                  }}
                  title={`Add ${v.name} to timeline`}
                  className="absolute top-1.5 right-1.5 w-5 h-5 rounded bg-slate-950/85 text-amber-400 border border-amber-500/50 flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition hover:bg-amber-500 hover:text-slate-950"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <span className="mt-1 text-[10px] font-medium text-slate-700 dark:text-slate-300 truncate w-full text-center">
                  {v.shortName}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Customization Panel */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-3 space-y-3">
        <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 pb-2">
          {(
            [
              ['style', 'Colors & Palette', Palette],
              ['audio', 'Audio & Reactivity', Sliders],
              ['layout', 'Stage & Controls', Sparkles],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSettingsTab(id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition ${
                settingsTab === id
                  ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {settingsTab === 'style' && (
          <div className="space-y-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={labelCls}>
                    40 Color &amp; Palette Themes
                  </span>
                  {(
                    [
                      ['all', `All (${MUSIC_ANIMATOR_PALETTES.length})`],
                      ['dark', 'Studio Dark'],
                      ['vivid', 'Vivid'],
                      ['cool', 'Cool'],
                      ['warm', 'Warm'],
                      ['editorial', 'Editorial Light'],
                    ] as const
                  ).map(([cat, lbl]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPaletteFilter(cat)}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                        paletteFilter === cat
                          ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-40">
                  <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={paletteSearch}
                    onChange={(e) => setPaletteSearch(e.target.value)}
                    placeholder="Filter 40 palettes…"
                    className="w-full pl-6 pr-2 py-1 text-[11px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
              <div
                data-testid="ma-palette-grid"
                className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 gap-1.5 max-h-56 overflow-y-auto pr-1"
              >
                {MUSIC_ANIMATOR_PALETTES.filter((p) => {
                  if (paletteFilter !== 'all' && p.category !== paletteFilter) return false;
                  const q = paletteSearch.trim().toLowerCase();
                  return !q || p.label.toLowerCase().includes(q) || p.id.includes(q);
                }).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`ma-palette-btn-${p.id}`}
                    onClick={() => applyPalettePreset(p.id)}
                    className={`flex flex-col items-start gap-1 p-1.5 rounded-lg border text-left transition cursor-pointer ${
                      cfg.palettePreset === p.id
                        ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-0.5 w-full">
                      {[p.bg, p.primary, p.secondary, p.accent].map((col, idx) => (
                        <span
                          key={idx}
                          className="h-3.5 flex-1 rounded-sm border border-black/15"
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-medium text-slate-700 dark:text-slate-300 truncate w-full">
                      {p.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end">
              {(
                [
                  ['backgroundColor', 'Background'],
                  ['primaryColor', 'Primary Line'],
                  ['secondaryColor', 'Secondary Depth'],
                  ['accentColor', 'Beat Accent'],
                ] as const
              ).map(([field, lbl]) => (
                <div key={field}>
                  <label className={labelCls}>{lbl}</label>
                  <div className="flex items-center gap-1.5 mt-1">
                    <input
                      type="color"
                      value={cfg[field]}
                      onChange={(e) => patch({ [field]: e.target.value })}
                      className="w-7 h-7 rounded cursor-pointer border border-slate-300 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      type="text"
                      value={cfg[field]}
                      onChange={(e) => patch({ [field]: e.target.value })}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>
              ))}

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 py-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.transparentBackground}
                  onChange={(e) => patch({ transparentBackground: e.target.checked })}
                  className="rounded accent-amber-500"
                />
                Transparent BG
              </label>
            </div>
          </div>
        )}

        {settingsTab === 'audio' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>
                  Sensitivity <span className="font-mono">{cfg.sensitivity.toFixed(2)}×</span>
                </label>
                <input
                  type="range"
                  min={0.3}
                  max={3.0}
                  step={0.05}
                  value={cfg.sensitivity}
                  onChange={(e) => patch({ sensitivity: Number(e.target.value) })}
                  className="w-full accent-amber-500 mt-1"
                />
              </div>

              <div>
                <label className={labelCls}>
                  Smoothing <span className="font-mono">{Math.round(cfg.smoothing * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={0.1}
                  max={0.92}
                  step={0.02}
                  value={cfg.smoothing}
                  onChange={(e) => patch({ smoothing: Number(e.target.value) })}
                  className="w-full accent-amber-500 mt-1"
                />
              </div>

              <div>
                <label className={labelCls}>
                  Beat Punch <span className="font-mono">{cfg.beatPunch.toFixed(2)}×</span>
                </label>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.05}
                  value={cfg.beatPunch}
                  onChange={(e) => patch({ beatPunch: Number(e.target.value) })}
                  className="w-full accent-amber-500 mt-1"
                />
              </div>

              <div>
                <label className={labelCls}>
                  Motion Speed <span className="font-mono">{cfg.motionSpeed.toFixed(2)}×</span>
                </label>
                <input
                  type="range"
                  min={0.3}
                  max={2.5}
                  step={0.05}
                  value={cfg.motionSpeed}
                  onChange={(e) => patch({ motionSpeed: Number(e.target.value) })}
                  className="w-full accent-amber-500 mt-1"
                />
              </div>

              <div>
                <label className={labelCls}>
                  Visual Density <span className="font-mono">{cfg.density.toFixed(2)}×</span>
                </label>
                <input
                  type="range"
                  min={0.4}
                  max={1.8}
                  step={0.05}
                  value={cfg.density}
                  onChange={(e) => patch({ density: Number(e.target.value) })}
                  className="w-full accent-amber-500 mt-1"
                />
              </div>

              <div>
                <label className={labelCls}>
                  Atmosphere Glow <span className="font-mono">{Math.round(cfg.glowIntensity * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={cfg.glowIntensity}
                  onChange={(e) => patch({ glowIntensity: Number(e.target.value) })}
                  className="w-full accent-amber-500 mt-1"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.listenToAllPageAudio}
                  onChange={(e) => patch({ listenToAllPageAudio: e.target.checked })}
                  className="rounded accent-amber-500"
                />
                React to ALL audio &amp; video blocks on page
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.ambientIdleMotion}
                  onChange={(e) => patch({ ambientIdleMotion: e.target.checked })}
                  className="rounded accent-amber-500"
                />
                Gentle ambient motion when silent
              </label>
            </div>

            {/* Optional Fallback Audio Track */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className={labelCls}>Optional Built-In Audio Track (when no other player is active)</label>
              <div className="flex items-center gap-2 mt-1">
                <div className="relative flex-1">
                  <Music className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={cfg.fallbackAudioUrl}
                    onChange={(e) => patch({ fallbackAudioUrl: e.target.value })}
                    placeholder="Optional audio URL or choose from Media Library…"
                    className={`${inputCls} pl-8`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setMediaPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-amber-500"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Media
                </button>
                {cfg.fallbackAudioUrl && (
                  <button
                    type="button"
                    onClick={() => patch({ fallbackAudioUrl: '' })}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-500"
                    title="Clear fallback audio"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {settingsTab === 'layout' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className={labelCls}>
                  Stage Height <span className="font-mono">{cfg.heightPx}px</span>
                </label>
                <input
                  type="range"
                  min={240}
                  max={900}
                  step={10}
                  value={cfg.heightPx}
                  onChange={(e) => patch({ heightPx: Number(e.target.value) })}
                  className="w-full accent-amber-500 mt-1"
                />
              </div>

              <div>
                <label className={labelCls}>
                  Corner Radius <span className="font-mono">{cfg.borderRadiusPx}px</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={2}
                  value={cfg.borderRadiusPx}
                  onChange={(e) => patch({ borderRadiusPx: Number(e.target.value) })}
                  className="w-full accent-amber-500 mt-1"
                />
              </div>

              <div>
                <label className={labelCls}>Swipe Transition</label>
                <select
                  value={cfg.transitionStyle}
                  onChange={(e) =>
                    patch({ transitionStyle: e.target.value as MusicAnimatorTransition })
                  }
                  className={`${inputCls} mt-1`}
                >
                  {TRANSITION_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>
                  Transition Speed <span className="font-mono">{cfg.transitionDurationMs}ms</span>
                </label>
                <input
                  type="range"
                  min={150}
                  max={2200}
                  step={20}
                  value={cfg.transitionDurationMs}
                  onChange={(e) => patch({ transitionDurationMs: Number(e.target.value) })}
                  className="w-full accent-amber-500 mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              {(
                [
                  ['fullWidth', 'Full Width (Edge-to-Edge)'],
                  ['enableSwipe', 'Touch & Mouse Swipe Swap'],
                  ['showNavArrows', 'Show Prev / Next Arrows'],
                  ['showDotBar', 'Show Sequence Dots'],
                  ['showFullscreenButton', 'Show Fullscreen Button'],
                  ['showAudioSourceBadge', 'Show Audio-Link Indicator'],
                ] as const
              ).map(([field, lbl]) => (
                <label
                  key={field}
                  className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={cfg[field]}
                    onChange={(e) => patch({ [field]: e.target.checked })}
                    className="rounded accent-amber-500"
                  />
                  {lbl}
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      <MediaLibraryPickerModal
        open={mediaPickerOpen}
        title="Select Audio Track for Music Animator"
        media={media}
        accept="audio"
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(items) => {
          const first = items[0];
          if (first) {
            patch({ fallbackAudioUrl: first.url });
          }
          setMediaPickerOpen(false);
        }}
      />
    </div>
  );
};
