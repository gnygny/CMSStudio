import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  GripVertical,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  KineticTextAnimationId,
  KineticTextCategory,
  KineticTextConfig,
  KineticTextEasing,
  KineticTextShadowPreset,
  KineticTextTimelineStep,
  KineticTextTrigger,
  MediaItem,
} from '../types/cms';
import {
  computeKineticTimelineSchedule,
  createKineticStep,
  KINETIC_COMBO_PRESETS,
  KINETIC_FONT_PRESETS,
  KINETIC_TEXT_ANIMATION_MAP,
  KINETIC_TEXT_ANIMATIONS,
  KINETIC_TEXT_CATEGORIES,
  normalizeKineticTextConfig,
} from '../utils/kineticTextAnimation';
import { normalizeBackgroundBlock } from '../utils/visualBlocks';
import { KineticSpecimenThumb, KineticStagePreview } from './KineticTextPreview';
import { BackgroundBlockEditor } from './VisualBlocksEditors';

const DRAG_NEW_MIME = 'application/x-verselio-kinetic-new';
const DRAG_CLIP_MIME = 'application/x-verselio-kinetic-clip';

const ACCENT_SWATCHES = [
  '#FF5722',
  '#171717',
  '#2563EB',
  '#16A34A',
  '#D97706',
  '#E11D48',
  '#7C3AED',
  '#0891B2',
];

const SURFACE_SWATCHES = [
  { label: 'Warm Paper', bg: '#F5F3EE', text: '#171717', border: '#E4DFD6' },
  { label: 'Pure White', bg: '#FFFFFF', text: '#111827', border: '#E5E7EB' },
  { label: 'Carbon Dark', bg: '#141416', text: '#F8FAFC', border: '#27272A' },
  { label: 'Deep Navy', bg: '#0F172A', text: '#F8FAFC', border: '#1E293B' },
  { label: 'Editorial Cream', bg: '#FAF7F0', text: '#1C1917', border: '#E7E0D2' },
];

const CATEGORY_ACCENT: Record<KineticTextCategory, string> = {
  reveal: '#2563EB',
  physics: '#FF5722',
  transform: '#7C3AED',
  stylized: '#D97706',
  morph: '#059669',
};

interface KineticTextBlockEditorProps {
  value?: Partial<KineticTextConfig>;
  media?: MediaItem[];
  onChange: (next: KineticTextConfig) => void;
}

export const KineticTextBlockEditor: React.FC<KineticTextBlockEditorProps> = ({
  value,
  media = [],
  onChange,
}) => {
  const cfg = useMemo(() => normalizeKineticTextConfig(value), [value]);
  const schedule = useMemo(
    () => computeKineticTimelineSchedule(cfg.steps, cfg.loopPauseMs, cfg.playbackSpeed),
    [cfg.steps, cfg.loopPauseMs, cfg.playbackSpeed]
  );

  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [specimenClockMs, setSpecimenClockMs] = useState(0);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(cfg.steps[0]?.id ?? null);
  const [hoveredAnimId, setHoveredAnimId] = useState<KineticTextAnimationId | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | KineticTextCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [styleTab, setStyleTab] = useState<'typography' | 'colors' | 'playback'>('typography');
  const [isTimelineDragOver, setIsTimelineDragOver] = useState(false);
  const [dragOverClipIndex, setDragOverClipIndex] = useState<number | null>(null);
  const [pointerDrag, setPointerDrag] = useState<{
    animationId: KineticTextAnimationId;
    startX: number;
    startY: number;
    x: number;
    y: number;
    active: boolean;
  } | null>(null);

  const draggingNewRef = useRef<KineticTextAnimationId | null>(null);
  const draggingClipIdxRef = useRef<number | null>(null);
  const timelineDropRef = useRef<HTMLDivElement | null>(null);
  const suppressNextClickRef = useRef(false);
  const cleanupDragListenersRef = useRef<(() => void) | null>(null);
  const addStepRef = useRef<(animationId: KineticTextAnimationId, insertAtIndex?: number) => void>(
    () => {}
  );

  // Clean up any active drag listeners on unmount
  useEffect(() => {
    return () => {
      cleanupDragListenersRef.current?.();
      cleanupDragListenersRef.current = null;
    };
  }, []);

  const startPointerDrag = (animationId: KineticTextAnimationId, startX: number, startY: number) => {
    cleanupDragListenersRef.current?.();

    const state = {
      animationId,
      startX,
      startY,
      x: startX,
      y: startY,
      active: false,
    };

    const isInsideTimeline = (clientX: number, clientY: number): boolean => {
      const rect = timelineDropRef.current?.getBoundingClientRect();
      if (!rect) return false;
      return (
        clientX >= rect.left - 16 &&
        clientX <= rect.right + 16 &&
        clientY >= rect.top - 16 &&
        clientY <= rect.bottom + 16
      );
    };

    const handleMove = (ev: PointerEvent) => {
      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;
      if (state.active || Math.hypot(dx, dy) > 8) {
        state.active = true;
        state.x = ev.clientX;
        state.y = ev.clientY;
        setPointerDrag({ ...state });
        setIsTimelineDragOver(isInsideTimeline(ev.clientX, ev.clientY));
      }
    };

    const finish = (ev?: PointerEvent) => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
      cleanupDragListenersRef.current = null;
      if (ev && state.active) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 120);
        if (isInsideTimeline(ev.clientX, ev.clientY)) {
          addStepRef.current(state.animationId);
        }
      }
      setIsTimelineDragOver(false);
      setPointerDrag(null);
    };

    const handleUp = (ev: PointerEvent) => finish(ev);
    const handleCancel = () => finish();

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    cleanupDragListenersRef.current = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  };

  // Keep selectedStepId synchronized when steps change
  useEffect(() => {
    if (selectedStepId && cfg.steps.some((s) => s.id === selectedStepId)) return;
    setSelectedStepId(cfg.steps[0]?.id ?? null);
  }, [cfg.steps, selectedStepId]);

  // Single lightweight clock driving both the Stage playhead and all 36 specimen thumbnails (~30fps)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let accMs = 0;
    const stepFrame = (now: number) => {
      const dt = Math.min(80, now - lastTs);
      lastTs = now;
      accMs += dt;
      if (accMs >= 32) {
        const delta = accMs;
        accMs = 0;
        setSpecimenClockMs((prev) => prev + delta);
        if (isPlaying) {
          setElapsedMs((prev) => {
            const next = prev + delta;
            if (next >= schedule.totalCycleMs) {
              return cfg.loop ? 0 : schedule.activeDurationMs;
            }
            return next;
          });
        }
      }
      rafId = window.requestAnimationFrame(stepFrame);
    };
    rafId = window.requestAnimationFrame(stepFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, cfg.loop, schedule.totalCycleMs, schedule.activeDurationMs]);

  const update = (patch: Partial<KineticTextConfig>) => {
    onChange(normalizeKineticTextConfig({ ...cfg, ...patch }));
  };

  const updateSteps = (nextSteps: KineticTextTimelineStep[], focusId?: string | null) => {
    onChange(normalizeKineticTextConfig({ ...cfg, steps: nextSteps }));
    if (focusId !== undefined) {
      setSelectedStepId(focusId);
    }
  };

  const addStepToTimeline = (
    animationId: KineticTextAnimationId,
    insertAtIndex?: number
  ) => {
    const newStep = createKineticStep(animationId);
    const next = [...cfg.steps];
    if (typeof insertAtIndex === 'number' && insertAtIndex >= 0 && insertAtIndex <= next.length) {
      next.splice(insertAtIndex, 0, newStep);
    } else {
      next.push(newStep);
    }
    updateSteps(next, newStep.id);
    setElapsedMs(0);
    setIsPlaying(true);
  };
  addStepRef.current = addStepToTimeline;

  const applySpecimenClick = (animationId: KineticTextAnimationId, shiftAppend: boolean) => {
    if (shiftAppend || cfg.steps.length === 0) {
      addStepToTimeline(animationId);
      return;
    }
    // Replace currently selected clip's animation (or first clip) for instant live audition
    const targetId = selectedStepId || cfg.steps[0].id;
    const meta = KINETIC_TEXT_ANIMATION_MAP[animationId];
    const next = cfg.steps.map((s) =>
      s.id === targetId
        ? { ...s, animationId, durationMs: meta?.defaultDurationMs || s.durationMs }
        : s
    );
    updateSteps(next, targetId);
    setElapsedMs(0);
    setIsPlaying(true);
  };

  const moveClip = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= cfg.steps.length || toIdx >= cfg.steps.length) {
      return;
    }
    const next = [...cfg.steps];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    updateSteps(next, moved.id);
  };

  const duplicateStep = (step: KineticTextTimelineStep) => {
    const idx = cfg.steps.findIndex((s) => s.id === step.id);
    const copy = createKineticStep(step.animationId, {
      durationMs: step.durationMs,
      delayMs: step.delayMs,
      overlapMs: step.overlapMs,
      intensity: step.intensity,
      easing: step.easing,
      mode: step.mode,
    });
    const next = [...cfg.steps];
    next.splice(idx + 1, 0, copy);
    updateSteps(next, copy.id);
  };

  const removeStep = (stepId: string) => {
    const next = cfg.steps.filter((s) => s.id !== stepId);
    updateSteps(next, next[0]?.id ?? null);
  };

  const patchStep = (stepId: string, patch: Partial<KineticTextTimelineStep>) => {
    const next = cfg.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s));
    updateSteps(next, stepId);
  };

  const applyComboPreset = (presetId: string) => {
    const preset = KINETIC_COMBO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const steps = preset.steps.map((s) => createKineticStep(s.animationId, s));
    updateSteps(steps, steps[0]?.id ?? null);
    setElapsedMs(0);
    setIsPlaying(true);
  };

  const filteredAnimations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return KINETIC_TEXT_ANIMATIONS.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.index.includes(q) ||
        item.category.includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  const selectedStep = cfg.steps.find((s) => s.id === selectedStepId) || null;
  const selectedStepMeta = selectedStep ? KINETIC_TEXT_ANIMATION_MAP[selectedStep.animationId] : null;
  const maxLane = schedule.items.reduce((m, it) => Math.max(m, it.lane), 0);
  const totalSec = (schedule.totalCycleMs / 1000).toFixed(2);
  const playheadPct =
    schedule.totalCycleMs > 0
      ? Math.min(100, Math.max(0, (elapsedMs / schedule.totalCycleMs) * 100))
      : 0;

  const activeNames = useMemo(() => {
    if (hoveredAnimId) {
      const m = KINETIC_TEXT_ANIMATION_MAP[hoveredAnimId];
      return m ? [`Previewing ${m.index} ${m.name}`] : [];
    }
    const list = schedule.items
      .filter((it) => elapsedMs >= it.startMs && elapsedMs <= it.endMs)
      .map((it) => {
        const m = KINETIC_TEXT_ANIMATION_MAP[it.step.animationId];
        return m ? `${m.index} ${m.name}` : it.step.animationId;
      });
    return list.length > 0 ? list : ['Hold / Settled'];
  }, [hoveredAnimId, schedule.items, elapsedMs]);

  const usesSecondaryInTimeline = cfg.steps.some(
    (s) => KINETIC_TEXT_ANIMATION_MAP[s.animationId]?.usesSecondaryText
  );

  // Drag & Drop Handlers for the Timeline
  const handleTimelineDrop = (e: React.DragEvent, insertIndex?: number) => {
    e.preventDefault();
    e.stopPropagation();
    setIsTimelineDragOver(false);
    setDragOverClipIndex(null);

    const rawText = e.dataTransfer.getData('text/plain');
    const parsedFromText = rawText.startsWith('kinetic-new:')
      ? (rawText.slice('kinetic-new:'.length) as KineticTextAnimationId)
      : null;

    const droppedNewId =
      (e.dataTransfer.getData(DRAG_NEW_MIME) as KineticTextAnimationId) ||
      parsedFromText ||
      draggingNewRef.current;
    if (droppedNewId && KINETIC_TEXT_ANIMATION_MAP[droppedNewId]) {
      addStepToTimeline(droppedNewId, insertIndex);
      draggingNewRef.current = null;
      return;
    }

    const rawClipIdx =
      e.dataTransfer.getData(DRAG_CLIP_MIME) ||
      (rawText.startsWith('kinetic-clip:') ? rawText.slice('kinetic-clip:'.length) : '');
    const fromIdx = rawClipIdx !== '' ? Number(rawClipIdx) : draggingClipIdxRef.current;
    if (typeof fromIdx === 'number' && !Number.isNaN(fromIdx)) {
      const targetIdx =
        typeof insertIndex === 'number' ? Math.min(cfg.steps.length - 1, insertIndex) : cfg.steps.length - 1;
      moveClip(fromIdx, targetIdx);
      draggingClipIdxRef.current = null;
    }
  };

  return (
    <div
      data-testid="kinetic-text-editor"
      data-no-block-drag="true"
      className="space-y-5 rounded-xl border border-neutral-200/90 bg-[#FAF8F4] p-4 text-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100"
    >
      {/* Editorial Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/80 pb-3 dark:border-neutral-800">
        <div>
          <div className="flex items-baseline gap-2.5">
            <h4 className="text-base font-extrabold tracking-tight text-neutral-950 dark:text-white">
              36 Ways to Move a Word
            </h4>
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#FF5722]">
              Kinetic Type Studio
            </span>
          </div>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Click any graphical button to preview, or drag &amp; drop buttons onto the timeline to combine animations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="kt-combo-preset">
            Load Multi-Animation Combo Preset
          </label>
          <select
            id="kt-combo-preset"
            aria-label="Load Multi-Animation Combo Preset"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                applyComboPreset(e.target.value);
                e.target.value = '';
              }
            }}
            className="h-8 rounded-lg border border-neutral-300 bg-white px-2.5 text-xs font-medium text-neutral-800 focus:border-[#FF5722] focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <option value="">Combo Presets…</option>
            {KINETIC_COMBO_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.subtitle})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            aria-label={isPlaying ? 'Pause animation playback' : 'Play animation playback'}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#171717] px-3 text-xs font-semibold text-white transition hover:bg-[#FF5722] dark:bg-[#FF5722] dark:hover:bg-[#e64a19]"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={() => {
              setElapsedMs(0);
              setIsPlaying(true);
            }}
            aria-label="Restart timeline from beginning"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 text-xs font-medium text-neutral-700 transition hover:border-neutral-400 hover:text-neutral-950 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay
          </button>
        </div>
      </div>

      {/* Live Stage Preview */}
      <div className="space-y-2">
        <KineticStagePreview
          config={cfg}
          elapsedMs={elapsedMs}
          auditionAnimationId={hoveredAnimId}
          auditionClockMs={specimenClockMs}
        />

        {/* Transport Scrubber & Active Motion Readout */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 text-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#FF5722]" />
            <span className="font-mono text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">
              {activeNames.join(' + ')}
            </span>
          </div>

          <div className="flex flex-1 items-center gap-2.5 min-w-[200px] max-w-md">
            <input
              type="range"
              aria-label="Scrub animation timeline playhead"
              min={0}
              max={Math.max(100, schedule.totalCycleMs)}
              value={Math.min(schedule.totalCycleMs, Math.round(elapsedMs))}
              onChange={(e) => {
                setIsPlaying(false);
                setElapsedMs(Number(e.target.value));
              }}
              className="h-1.5 w-full cursor-pointer accent-[#FF5722]"
            />
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
              {(elapsedMs / 1000).toFixed(2)}s / {totalSec}s
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Drag-and-Drop Multi-Animation Timeline */}
      <div
        ref={timelineDropRef}
        data-testid="kinetic-timeline-dropzone"
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = 'copy';
          if (!isTimelineDragOver) setIsTimelineDragOver(true);
        }}
        onDragLeave={(e) => {
          e.stopPropagation();
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsTimelineDragOver(false);
            setDragOverClipIndex(null);
          }
        }}
        onDrop={(e) => handleTimelineDrop(e)}
        className={`rounded-xl border p-3.5 transition-colors ${
          isTimelineDragOver
            ? 'border-[#FF5722] bg-[#FF5722]/8 ring-2 ring-[#FF5722]/25'
            : 'border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900/90'
        }`}
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#FF5722]" />
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
              Animation Timeline
            </span>
            <span
              data-testid="kinetic-timeline-count"
              className="font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400"
            >
              {cfg.steps.length} {cfg.steps.length === 1 ? 'clip' : 'clips'} · {totalSec}s total
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {isTimelineDragOver
                ? 'Release to drop animation onto timeline'
                : 'Drag specimen cards here to chain or layer animations'}
            </span>
            {cfg.steps.length > 0 && (
              <button
                type="button"
                onClick={() => updateSteps([], null)}
                aria-label="Clear all timeline clips"
                className="text-[11px] font-medium text-neutral-500 underline-offset-2 hover:text-red-600 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Time Ruler */}
        {cfg.steps.length > 0 && (
          <div className="relative mb-1.5 flex items-center justify-between border-b border-neutral-200 pb-1 font-mono text-[10px] tabular-nums text-neutral-400 dark:border-neutral-800">
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
              <span key={frac}>{((schedule.totalCycleMs * frac) / 1000).toFixed(1)}s</span>
            ))}
          </div>
        )}

        {/* Timeline Tracks Area */}
        {cfg.steps.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 py-6 text-center dark:border-neutral-700">
            <p className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
              Your animation timeline is empty
            </p>
            <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
              Drag any of the 36 graphical specimen buttons below into this box, or click + on a card.
            </p>
            <button
              type="button"
              onClick={() => addStepToTimeline('rise')}
              className="mt-3 inline-flex items-center gap-1 rounded-lg bg-[#FF5722] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e64a19]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Starter Clip (08 Rise)
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Visual Proportional Timeline Ruler Track */}
            <div
              className="relative overflow-hidden rounded-lg bg-[#F5F3EE] p-2 dark:bg-neutral-950"
              style={{ minHeight: `${Math.max(44, (maxLane + 1) * 38 + 12)}px` }}
            >
              {/* Playhead Needle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 top-0 z-20 w-0.5 bg-[#FF5722]"
                style={{ left: `${playheadPct.toFixed(2)}%` }}
              />

              {schedule.items.map((item) => {
                const meta = KINETIC_TEXT_ANIMATION_MAP[item.step.animationId];
                const leftPct = (item.startMs / schedule.totalCycleMs) * 100;
                const widthPct = Math.max(7, (item.durationMs / schedule.totalCycleMs) * 100);
                const isSelected = item.step.id === selectedStepId;
                const isActiveNow = elapsedMs >= item.startMs && elapsedMs <= item.endMs;
                const barColor = meta ? CATEGORY_ACCENT[meta.category] : '#FF5722';

                return (
                  <button
                    key={item.step.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      draggingClipIdxRef.current = item.index;
                      e.dataTransfer.setData(DRAG_CLIP_MIME, String(item.index));
                      e.dataTransfer.setData('text/plain', `kinetic-clip:${item.index}`);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverClipIndex(item.index);
                    }}
                    onDrop={(e) => handleTimelineDrop(e, item.index)}
                    onClick={() => setSelectedStepId(item.step.id)}
                    aria-label={`Select timeline clip ${item.index + 1}: ${meta?.name || item.step.animationId}`}
                    className={`absolute flex h-8 items-center gap-1.5 overflow-hidden rounded-md border px-2 text-left transition ${
                      isSelected
                        ? 'z-10 border-[#FF5722] bg-white shadow-sm ring-2 ring-[#FF5722]/25 dark:bg-neutral-800'
                        : isActiveNow
                          ? 'border-neutral-400 bg-white dark:border-neutral-600 dark:bg-neutral-800'
                          : 'border-neutral-300/90 bg-white/85 hover:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-900'
                    } ${dragOverClipIndex === item.index ? 'ring-2 ring-blue-500' : ''}`}
                    style={{
                      left: `${leftPct.toFixed(2)}%`,
                      width: `${Math.min(100 - leftPct, widthPct).toFixed(2)}%`,
                      top: `${item.lane * 38 + 6}px`,
                    }}
                  >
                    <span
                      className="h-full w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: barColor }}
                    />
                    <GripVertical className="h-3 w-3 shrink-0 text-neutral-400" />
                    <span className="font-mono text-[10px] font-bold text-neutral-400">
                      {meta?.index}
                    </span>
                    <span className="truncate text-[11px] font-semibold text-neutral-900 dark:text-neutral-100">
                      {meta?.name}
                    </span>
                    <span className="ml-auto shrink-0 font-mono text-[10px] tabular-nums text-neutral-400">
                      {(item.step.durationMs / 1000).toFixed(1)}s
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Ordered Clip Sequence Bar + Quick Reorder / Mode */}
            <div className="flex flex-wrap items-center gap-1.5">
              {cfg.steps.map((step, idx) => {
                const meta = KINETIC_TEXT_ANIMATION_MAP[step.animationId];
                const isSelected = step.id === selectedStepId;
                return (
                  <div
                    key={step.id}
                    data-testid={`kinetic-clip-chip-${idx}`}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs transition ${
                      isSelected
                        ? 'border-[#FF5722] bg-[#FF5722]/10 text-neutral-950 dark:text-white'
                        : 'border-neutral-200 bg-[#FAF8F4] text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800/70 dark:text-neutral-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedStepId(step.id)}
                      className="inline-flex items-center gap-1.5 font-medium"
                    >
                      <span className="font-mono text-[10px] font-bold text-[#FF5722]">
                        {meta?.index}
                      </span>
                      <span>{meta?.name}</span>
                      <span className="font-mono text-[10px] uppercase text-neutral-400">
                        {step.mode === 'parallel' ? 'LAYER' : 'SEQ'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStep(step.id)}
                      aria-label={`Remove ${meta?.name || step.animationId} clip`}
                      className="ml-0.5 rounded p-0.5 text-neutral-400 hover:bg-neutral-200/70 hover:text-red-600 dark:hover:bg-neutral-700"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Selected Clip Inspector */}
            {selectedStep && (
              <div
                data-testid="kinetic-clip-inspector"
                className="grid grid-cols-2 gap-3 rounded-lg border border-neutral-200 bg-[#FAF8F4] p-3 dark:border-neutral-800 dark:bg-neutral-950/70 sm:grid-cols-3"
              >
                <div className="col-span-2 sm:col-span-3 flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/80 pb-2 dark:border-neutral-800">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-[11px] font-bold text-[#FF5722]">
                      #{selectedStepMeta?.index}
                    </span>
                    <span className="font-bold text-neutral-900 dark:text-white">
                      {selectedStepMeta?.name}
                    </span>
                    <span className="text-neutral-500 dark:text-neutral-400">
                      — {selectedStepMeta?.description}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {(() => {
                      const idx = cfg.steps.findIndex((s) => s.id === selectedStep.id);
                      return (
                        <>
                          <button
                            type="button"
                            disabled={idx <= 0}
                            onClick={() => moveClip(idx, idx - 1)}
                            aria-label="Move clip earlier"
                            className="rounded border border-neutral-300 p-1 text-neutral-600 hover:bg-white disabled:opacity-35 dark:border-neutral-700 dark:text-neutral-300"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx >= cfg.steps.length - 1}
                            onClick={() => moveClip(idx, idx + 1)}
                            aria-label="Move clip later"
                            className="rounded border border-neutral-300 p-1 text-neutral-600 hover:bg-white disabled:opacity-35 dark:border-neutral-700 dark:text-neutral-300"
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateStep(selectedStep)}
                            aria-label="Duplicate selected clip"
                            className="rounded border border-neutral-300 p-1 text-neutral-600 hover:bg-white dark:border-neutral-700 dark:text-neutral-300"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Duration */}
                <label className="space-y-1 text-[11px]">
                  <span className="flex justify-between font-medium text-neutral-600 dark:text-neutral-300">
                    <span>Duration</span>
                    <span className="font-mono tabular-nums">{(selectedStep.durationMs / 1000).toFixed(2)}s</span>
                  </span>
                  <input
                    type="range"
                    min={300}
                    max={5000}
                    step={50}
                    value={selectedStep.durationMs}
                    onChange={(e) => patchStep(selectedStep.id, { durationMs: Number(e.target.value) })}
                    className="w-full accent-[#FF5722]"
                  />
                </label>

                {/* Delay / Pause before */}
                <label className="space-y-1 text-[11px]">
                  <span className="flex justify-between font-medium text-neutral-600 dark:text-neutral-300">
                    <span>Delay</span>
                    <span className="font-mono tabular-nums">{(selectedStep.delayMs / 1000).toFixed(2)}s</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={3000}
                    step={50}
                    value={selectedStep.delayMs}
                    onChange={(e) => patchStep(selectedStep.id, { delayMs: Number(e.target.value) })}
                    className="w-full accent-[#FF5722]"
                  />
                </label>

                {/* Overlap */}
                <label className="space-y-1 text-[11px]">
                  <span className="flex justify-between font-medium text-neutral-600 dark:text-neutral-300">
                    <span>Overlap</span>
                    <span className="font-mono tabular-nums">{(selectedStep.overlapMs / 1000).toFixed(2)}s</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1500}
                    step={50}
                    value={selectedStep.overlapMs}
                    disabled={selectedStep.mode === 'parallel'}
                    onChange={(e) => patchStep(selectedStep.id, { overlapMs: Number(e.target.value) })}
                    className="w-full accent-[#FF5722] disabled:opacity-40"
                  />
                </label>

                {/* Intensity */}
                <label className="space-y-1 text-[11px]">
                  <span className="flex justify-between font-medium text-neutral-600 dark:text-neutral-300">
                    <span>Intensity</span>
                    <span className="font-mono tabular-nums">{selectedStep.intensity.toFixed(2)}x</span>
                  </span>
                  <input
                    type="range"
                    min={0.3}
                    max={2}
                    step={0.05}
                    value={selectedStep.intensity}
                    onChange={(e) => patchStep(selectedStep.id, { intensity: Number(e.target.value) })}
                    className="w-full accent-[#FF5722]"
                  />
                </label>

                {/* Easing */}
                <label className="space-y-1 text-[11px]">
                  <span className="block font-medium text-neutral-600 dark:text-neutral-300">Easing</span>
                  <select
                    value={selectedStep.easing}
                    onChange={(e) => patchStep(selectedStep.id, { easing: e.target.value as KineticTextEasing })}
                    className="h-8 w-full rounded-md border border-neutral-300 bg-white px-2 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                  >
                    <option value="ease-out">Ease Out</option>
                    <option value="ease-in-out">Smooth In-Out</option>
                    <option value="spring">Spring Bounce</option>
                    <option value="snappy">Snappy Quart</option>
                    <option value="linear">Linear</option>
                  </select>
                </label>

                {/* Combine Mode */}
                <label className="space-y-1 text-[11px]">
                  <span className="block font-medium text-neutral-600 dark:text-neutral-300">Combine Mode</span>
                  <select
                    value={selectedStep.mode}
                    onChange={(e) =>
                      patchStep(selectedStep.id, {
                        mode: e.target.value === 'parallel' ? 'parallel' : 'sequence',
                      })
                    }
                    className="h-8 w-full rounded-md border border-neutral-300 bg-white px-2 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                  >
                    <option value="sequence">Chain After</option>
                    <option value="parallel">Layer Together</option>
                  </select>
                </label>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 36 Graphical Animated Specimen Buttons Grid (Matching Video Reference) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter animations by category">
            {KINETIC_TEXT_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#171717] text-white dark:bg-[#FF5722] dark:text-white'
                      : 'text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              aria-label="Search 36 kinetic animations"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 36 motions…"
              className="h-8 w-full rounded-lg border border-neutral-300 bg-white pl-8 pr-2.5 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#FF5722] focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </div>
        </div>

        {/* 6-column Swiss Specimen Grid */}
        <div
          data-testid="kinetic-specimen-grid"
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
        >
          {filteredAnimations.map((item) => {
            const isInTimeline = cfg.steps.some((s) => s.animationId === item.id);
            const isSelectedAnim = selectedStep?.animationId === item.id;
            return (
              <div
                key={item.id}
                data-testid={`kinetic-specimen-card-${item.id}`}
                onMouseEnter={() => setHoveredAnimId(item.id)}
                onMouseLeave={() => setHoveredAnimId((prev) => (prev === item.id ? null : prev))}
                className={`group relative flex h-[106px] flex-col justify-between overflow-hidden rounded-lg border transition ${
                  isSelectedAnim
                    ? 'border-[#FF5722] bg-[#F5F3EE] ring-2 ring-[#FF5722]/30 dark:bg-neutral-900'
                    : isInTimeline
                      ? 'border-[#171717] bg-[#F5F3EE] dark:border-neutral-500 dark:bg-neutral-900'
                      : 'border-[#E4DFD6] bg-[#F5F3EE] hover:border-[#171717] dark:border-neutral-800 dark:bg-neutral-900/90 dark:hover:border-neutral-600'
                }`}
              >
                {/* Top Row: Specimen Number + Quick Add to Timeline Button */}
                <div className="flex items-center justify-between px-2 pt-1.5">
                  <span className="font-mono text-[10px] font-semibold tabular-nums text-neutral-400">
                    {item.index}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      addStepToTimeline(item.id);
                    }}
                    aria-label={`Add ${item.name} to timeline`}
                    title="Add to timeline"
                    className="inline-flex h-5 w-5 items-center justify-center rounded border border-neutral-300/80 bg-white/90 text-neutral-700 transition hover:border-[#FF5722] hover:bg-[#FF5722] hover:text-white dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                {/* Main Graphical Clickable & Draggable Button Surface */}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    startPointerDrag(item.id, e.clientX, e.clientY);
                  }}
                  onClick={(e) => {
                    if (suppressNextClickRef.current) return;
                    applySpecimenClick(item.id, e.shiftKey);
                  }}
                  aria-label={`Select ${item.index} ${item.name} animation`}
                  className="flex flex-1 cursor-grab select-none touch-none items-center justify-center overflow-hidden px-1 active:cursor-grabbing focus:outline-none"
                >
                  <KineticSpecimenThumb
                    animationId={item.id}
                    clockMs={specimenClockMs}
                    accentColor={cfg.accentColor}
                    textColor="#171717"
                  />
                </button>

                {/* Bottom Row: Clean Specimen Title (Matches Video) */}
                <div className="flex items-center justify-between px-2 pb-1.5">
                  <span className="truncate text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                    {item.name}
                  </span>
                  {isInTimeline && (
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5722]"
                      title="Active on timeline"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Text, Typography, Colors, Shadow & Playback Customization Studio */}
      <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-4 flex flex-wrap items-center gap-1 border-b border-neutral-200 pb-2.5 dark:border-neutral-800">
          {(
            [
              { id: 'typography', label: 'Text & Typography' },
              { id: 'colors', label: 'Colors, Surface & Shadow' },
              { id: 'playback', label: 'Playback & Layout' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStyleTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                styleTab === tab.id
                  ? 'bg-[#171717] text-white dark:bg-[#FF5722] dark:text-white'
                  : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {styleTab === 'typography' && (
          <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Primary Text */}
            <label className="space-y-1 text-xs md:col-span-2">
              <span className="block font-semibold text-neutral-700 dark:text-neutral-200">
                Animated Text
              </span>
              <input
                type="text"
                data-testid="kinetic-text-input"
                value={cfg.text}
                onChange={(e) => update({ text: e.target.value })}
                placeholder="MOTION"
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm font-semibold text-neutral-950 focus:border-[#FF5722] focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-white"
              />
            </label>

            {/* Secondary / Morph Text */}
            <label className="space-y-1 text-xs md:col-span-2">
              <span className="flex items-center justify-between gap-2 font-semibold text-neutral-700 dark:text-neutral-200">
                <span className="shrink-0">Secondary Text</span>
                <span className="truncate text-[10px] font-normal text-neutral-400">
                  {usesSecondaryInTimeline ? 'Active on timeline' : 'Odometer · Morph · Retype'}
                </span>
              </span>
              <input
                type="text"
                data-testid="kinetic-secondary-text-input"
                value={cfg.secondaryText}
                onChange={(e) => update({ secondaryText: e.target.value })}
                placeholder="DRAFT"
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-[#FF5722] focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-white"
              />
            </label>

            {/* Font Family */}
            <label className="space-y-1 text-xs md:col-span-2">
              <span className="font-semibold text-neutral-700 dark:text-neutral-200">Font Family</span>
              <select
                data-testid="kinetic-font-select"
                value={cfg.fontFamily}
                onChange={(e) => update({ fontFamily: e.target.value })}
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-xs font-medium text-neutral-900 focus:border-[#FF5722] focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-white"
              >
                {KINETIC_FONT_PRESETS.map((fp) => (
                  <option key={fp.label} value={fp.value}>
                    {fp.label} — {fp.category}
                  </option>
                ))}
              </select>
            </label>

            {/* Text Transform */}
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-neutral-700 dark:text-neutral-200">Letter Case</span>
              <select
                value={cfg.textTransform}
                onChange={(e) =>
                  update({ textTransform: e.target.value as KineticTextConfig['textTransform'] })
                }
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:text-white"
              >
                <option value="uppercase">UPPERCASE</option>
                <option value="none">As Typed</option>
                <option value="capitalize">Title Case</option>
                <option value="lowercase">lowercase</option>
              </select>
            </label>

            {/* Alignment */}
            <div className="space-y-1 text-xs">
              <span className="block font-semibold text-neutral-700 dark:text-neutral-200">Alignment</span>
              <div className="grid h-9 grid-cols-3 gap-1 rounded-lg border border-neutral-300 bg-[#FAF8F4] p-1 dark:border-neutral-700 dark:bg-neutral-950">
                {(
                  [
                    { id: 'left', icon: AlignLeft, label: 'Align left' },
                    { id: 'center', icon: AlignCenter, label: 'Align center' },
                    { id: 'right', icon: AlignRight, label: 'Align right' },
                  ] as const
                ).map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    onClick={() => update({ textAlign: id })}
                    className={`flex items-center justify-center rounded-md transition ${
                      cfg.textAlign === id
                        ? 'bg-[#171717] text-white dark:bg-[#FF5722]'
                        : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>

            {/* Font Size */}
            <label className="space-y-1 text-xs">
              <span className="flex justify-between font-semibold text-neutral-700 dark:text-neutral-200">
                <span>Font Size</span>
                <span className="font-mono tabular-nums text-neutral-500">{cfg.fontSizePx}px</span>
              </span>
              <input
                type="range"
                data-testid="kinetic-size-slider"
                min={20}
                max={140}
                step={2}
                value={cfg.fontSizePx}
                onChange={(e) => update({ fontSizePx: Number(e.target.value) })}
                className="w-full accent-[#FF5722]"
              />
            </label>

            {/* Font Weight */}
            <label className="space-y-1 text-xs">
              <span className="flex justify-between font-semibold text-neutral-700 dark:text-neutral-200">
                <span>Weight</span>
                <span className="font-mono tabular-nums text-neutral-500">{cfg.fontWeight}</span>
              </span>
              <input
                type="range"
                min={300}
                max={900}
                step={100}
                value={cfg.fontWeight}
                onChange={(e) => update({ fontWeight: Number(e.target.value) })}
                className="w-full accent-[#FF5722]"
              />
            </label>

            {/* Letter Spacing */}
            <label className="space-y-1 text-xs">
              <span className="flex justify-between font-semibold text-neutral-700 dark:text-neutral-200">
                <span>Letter Spacing</span>
                <span className="font-mono tabular-nums text-neutral-500">{cfg.letterSpacingEm.toFixed(2)}em</span>
              </span>
              <input
                type="range"
                min={-0.08}
                max={0.3}
                step={0.01}
                value={cfg.letterSpacingEm}
                onChange={(e) => update({ letterSpacingEm: Number(e.target.value) })}
                className="w-full accent-[#FF5722]"
              />
            </label>

            {/* Line Height */}
            <label className="space-y-1 text-xs">
              <span className="flex justify-between font-semibold text-neutral-700 dark:text-neutral-200">
                <span>Line Height</span>
                <span className="font-mono tabular-nums text-neutral-500">{cfg.lineHeight.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0.9}
                max={2}
                step={0.04}
                value={cfg.lineHeight}
                onChange={(e) => update({ lineHeight: Number(e.target.value) })}
                className="w-full accent-[#FF5722]"
              />
            </label>
          </div>
        )}

        {styleTab === 'colors' && (
          <div className="space-y-4">
            {/* Background Mode & Full Width Quick Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-neutral-200 bg-[#FAF8F4] p-3 dark:border-neutral-800 dark:bg-neutral-950">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Background Mode
                </span>
                <div className="inline-flex overflow-hidden rounded-lg border border-neutral-300 bg-white text-xs dark:border-neutral-700 dark:bg-neutral-900">
                  {(
                    [
                      { id: 'solid', label: 'Solid Color' },
                      { id: 'transparent', label: 'Transparent' },
                      { id: 'generator', label: 'Background Generator' },
                    ] as const
                  ).map((mode) => {
                    const active =
                      mode.id === 'transparent'
                        ? cfg.transparentBackground
                        : mode.id === 'generator'
                          ? cfg.useBackgroundGenerator && !cfg.transparentBackground
                          : !cfg.transparentBackground && !cfg.useBackgroundGenerator;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        data-testid={`kinetic-bg-mode-${mode.id}`}
                        onClick={() => {
                          if (mode.id === 'transparent') {
                            update({
                              transparentBackground: true,
                              useBackgroundGenerator: false,
                            });
                          } else if (mode.id === 'generator') {
                            update({
                              transparentBackground: false,
                              useBackgroundGenerator: true,
                              backgroundGenerator:
                                cfg.backgroundGenerator ||
                                normalizeBackgroundBlock({
                                  variant: 'mesh-gradient',
                                  overlayOpacity: 0.15,
                                }),
                            });
                          } else {
                            update({
                              transparentBackground: false,
                              useBackgroundGenerator: false,
                            });
                          }
                        }}
                        className={`cursor-pointer px-3 py-1.5 font-semibold transition ${
                          active
                            ? 'bg-[#171717] text-white dark:bg-[#FF5722]'
                            : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
                <input
                  type="checkbox"
                  data-testid="kinetic-fullwidth-toggle"
                  checked={cfg.fullWidth}
                  onChange={(e) => update({ fullWidth: e.target.checked })}
                  className="accent-[#FF5722]"
                />
                <span>Full Width (Edge-to-Edge)</span>
              </label>
            </div>

            {/* Quick Editorial Surface Swatches */}
            {!cfg.useBackgroundGenerator && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  Surface Presets:
                </span>
                {SURFACE_SWATCHES.map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    onClick={() =>
                      update({
                        backgroundColor: sw.bg,
                        textColor: sw.text,
                        borderColor: sw.border,
                        transparentBackground: false,
                        useBackgroundGenerator: false,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:border-[#FF5722] dark:border-neutral-700 dark:text-neutral-200"
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-neutral-400/50"
                      style={{ backgroundColor: sw.bg }}
                    />
                    {sw.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Text Color */}
              <label className="space-y-1.5 text-xs">
                <span className="block font-semibold text-neutral-700 dark:text-neutral-200">Text Color</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={cfg.textColor}
                    onChange={(e) => update({ textColor: e.target.value })}
                    className="h-8 w-10 shrink-0 cursor-pointer rounded border border-neutral-300 bg-transparent"
                  />
                  <input
                    type="text"
                    value={cfg.textColor}
                    onChange={(e) => update({ textColor: e.target.value })}
                    className="h-8 min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 font-mono text-xs dark:border-neutral-700 dark:bg-neutral-950"
                  />
                </div>
              </label>

              {/* Accent Color */}
              <div className="space-y-1.5 text-xs">
                <span className="block font-semibold text-neutral-700 dark:text-neutral-200">
                  Kinetic Accent Color
                </span>
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    aria-label="Kinetic accent color picker"
                    value={cfg.accentColor}
                    onChange={(e) => update({ accentColor: e.target.value })}
                    className="h-8 w-10 shrink-0 cursor-pointer rounded border border-neutral-300 bg-transparent"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ACCENT_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Set accent color ${c}`}
                        onClick={() => update({ accentColor: c })}
                        className={`h-5 w-5 shrink-0 rounded-full border ${
                          cfg.accentColor.toLowerCase() === c.toLowerCase()
                            ? 'ring-2 ring-neutral-900 ring-offset-1 dark:ring-white'
                            : 'border-black/15'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Background Color (when Solid mode) */}
              {!cfg.useBackgroundGenerator && (
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-200">Background</span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-neutral-500">
                      <input
                        type="checkbox"
                        checked={cfg.transparentBackground}
                        onChange={(e) =>
                          update({
                            transparentBackground: e.target.checked,
                            useBackgroundGenerator: e.target.checked ? false : cfg.useBackgroundGenerator,
                          })
                        }
                        className="accent-[#FF5722]"
                      />
                      Transparent
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Background color picker"
                      disabled={cfg.transparentBackground}
                      value={cfg.backgroundColor}
                      onChange={(e) => update({ backgroundColor: e.target.value })}
                      className="h-8 w-10 shrink-0 cursor-pointer rounded border border-neutral-300 bg-transparent disabled:opacity-40"
                    />
                    <input
                      type="text"
                      disabled={cfg.transparentBackground}
                      value={cfg.backgroundColor}
                      onChange={(e) => update({ backgroundColor: e.target.value })}
                      className="h-8 min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 font-mono text-xs disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-950"
                    />
                  </div>
                </div>
              )}

              {/* Text Outline Stroke */}
              <div className="space-y-1.5 text-xs">
                <span className="flex justify-between font-semibold text-neutral-700 dark:text-neutral-200">
                  <span>Text Stroke</span>
                  <span className="font-mono tabular-nums text-neutral-500">{cfg.strokeWidthPx}px</span>
                </span>
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    aria-label="Text stroke color"
                    value={cfg.strokeColor}
                    onChange={(e) => update({ strokeColor: e.target.value })}
                    className="h-8 w-10 shrink-0 cursor-pointer rounded border border-neutral-300 bg-transparent"
                  />
                  <input
                    type="range"
                    aria-label="Text stroke width"
                    min={0}
                    max={6}
                    step={0.5}
                    value={cfg.strokeWidthPx}
                    onChange={(e) => update({ strokeWidthPx: Number(e.target.value) })}
                    className="w-full accent-[#FF5722]"
                  />
                </div>
              </div>
            </div>

            {/* Full Background Generator Studio (Exact Same Options as Background Block) */}
            {cfg.useBackgroundGenerator && !cfg.transparentBackground && (
              <div
                data-testid="kinetic-bg-generator-studio"
                className="rounded-xl border border-indigo-200 bg-indigo-50/25 p-3.5 dark:border-indigo-900/60 dark:bg-indigo-950/20"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Background Generator Studio</span>
                  </div>
                  <span className="text-[10.5px] text-neutral-500 dark:text-neutral-400">
                    All 21 animated gradients, mesh, shaders, video &amp; vector presets
                  </span>
                </div>
                <BackgroundBlockEditor
                  embeddedMode
                  value={cfg.backgroundGenerator}
                  media={media}
                  onChange={(nextBg) =>
                    update({
                      backgroundGenerator: nextBg,
                      useBackgroundGenerator: true,
                      transparentBackground: false,
                    })
                  }
                />
              </div>
            )}

            {/* Text Shadow Controls */}
            <div className="rounded-lg border border-neutral-200 bg-[#FAF8F4] p-3 dark:border-neutral-800 dark:bg-neutral-950">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-100">
                  Text Shadow
                </span>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'none', label: 'None' },
                      { id: 'soft', label: 'Soft Lift' },
                      { id: 'hard', label: 'Hard Accent' },
                      { id: 'glow', label: 'Accent Glow' },
                      { id: 'extrude-3d', label: '3D Block' },
                      { id: 'custom', label: 'Custom' },
                    ] as Array<{ id: KineticTextShadowPreset; label: string }>
                  ).map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => update({ shadowPreset: sh.id })}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                        cfg.shadowPreset === sh.id
                          ? 'bg-[#FF5722] text-white'
                          : 'bg-white text-neutral-600 hover:text-neutral-950 dark:bg-neutral-900 dark:text-neutral-300'
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>

              {cfg.shadowPreset === 'custom' && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <label className="space-y-1 text-[11px]">
                    <span className="flex justify-between">
                      <span>Offset X</span>
                      <span className="font-mono">{cfg.shadowX}px</span>
                    </span>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      value={cfg.shadowX}
                      onChange={(e) => update({ shadowX: Number(e.target.value) })}
                      className="w-full accent-[#FF5722]"
                    />
                  </label>
                  <label className="space-y-1 text-[11px]">
                    <span className="flex justify-between">
                      <span>Offset Y</span>
                      <span className="font-mono">{cfg.shadowY}px</span>
                    </span>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      value={cfg.shadowY}
                      onChange={(e) => update({ shadowY: Number(e.target.value) })}
                      className="w-full accent-[#FF5722]"
                    />
                  </label>
                  <label className="space-y-1 text-[11px]">
                    <span className="flex justify-between">
                      <span>Blur</span>
                      <span className="font-mono">{cfg.shadowBlur}px</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={cfg.shadowBlur}
                      onChange={(e) => update({ shadowBlur: Number(e.target.value) })}
                      className="w-full accent-[#FF5722]"
                    />
                  </label>
                  <label className="space-y-1 text-[11px]">
                    <span className="flex justify-between">
                      <span>Opacity</span>
                      <span className="font-mono">{Math.round(cfg.shadowOpacity * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={cfg.shadowOpacity}
                      onChange={(e) => update({ shadowOpacity: Number(e.target.value) })}
                      className="w-full accent-[#FF5722]"
                    />
                  </label>
                  <label className="space-y-1 text-[11px]">
                    <span className="block">Color</span>
                    <input
                      type="color"
                      value={cfg.shadowColor}
                      onChange={(e) => update({ shadowColor: e.target.value })}
                      className="h-7 w-full cursor-pointer rounded border border-neutral-300 bg-transparent"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        )}

        {styleTab === 'playback' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                Playback Trigger
              </span>
              <select
                value={cfg.trigger}
                onChange={(e) => update({ trigger: e.target.value as KineticTextTrigger })}
                className="h-9 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:text-white"
              >
                <option value="auto">Auto Play</option>
                <option value="on-scroll">Play When Scrolled Into View</option>
                <option value="on-hover">Replay On Hover</option>
                <option value="on-click">Replay On Click</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="flex justify-between font-semibold text-neutral-700 dark:text-neutral-200">
                <span>Global Speed</span>
                <span className="font-mono tabular-nums">{cfg.playbackSpeed.toFixed(2)}x</span>
              </span>
              <input
                type="range"
                min={0.4}
                max={2.2}
                step={0.1}
                value={cfg.playbackSpeed}
                onChange={(e) => update({ playbackSpeed: Number(e.target.value) })}
                className="w-full accent-[#FF5722]"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="flex justify-between font-semibold text-neutral-700 dark:text-neutral-200">
                <span>Pause Between Loops</span>
                <span className="font-mono tabular-nums">{(cfg.loopPauseMs / 1000).toFixed(1)}s</span>
              </span>
              <input
                type="range"
                min={0}
                max={4000}
                step={100}
                value={cfg.loopPauseMs}
                onChange={(e) => update({ loopPauseMs: Number(e.target.value) })}
                className="w-full accent-[#FF5722]"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="flex justify-between font-semibold text-neutral-700 dark:text-neutral-200">
                <span>Corner Radius</span>
                <span className="font-mono tabular-nums">{cfg.borderRadiusPx}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={36}
                step={2}
                value={cfg.borderRadiusPx}
                onChange={(e) => update({ borderRadiusPx: Number(e.target.value) })}
                className="w-full accent-[#FF5722]"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="flex justify-between font-semibold text-neutral-700 dark:text-neutral-200">
                <span>Vertical Padding</span>
                <span className="font-mono tabular-nums">{cfg.paddingY}px</span>
              </span>
              <input
                type="range"
                min={16}
                max={120}
                step={4}
                value={cfg.paddingY}
                onChange={(e) => update({ paddingY: Number(e.target.value) })}
                className="w-full accent-[#FF5722]"
              />
            </label>

            <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-3 pt-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-200">
                <input
                  type="checkbox"
                  checked={cfg.loop}
                  onChange={(e) => update({ loop: e.target.checked })}
                  className="h-4 w-4 accent-[#FF5722]"
                />
                Loop Continuously
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-200">
                <input
                  type="checkbox"
                  checked={cfg.showBorder}
                  onChange={(e) => update({ showBorder: e.target.checked })}
                  className="h-4 w-4 accent-[#FF5722]"
                />
                Show Stage Border
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-200">
                <input
                  type="checkbox"
                  checked={cfg.fullWidth}
                  onChange={(e) => update({ fullWidth: e.target.checked })}
                  className="h-4 w-4 accent-[#FF5722]"
                />
                Full Width Edge-to-Edge
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Floating Drag Ghost Badge during pointer drag */}
      {pointerDrag?.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 flex items-center gap-2 rounded-lg border border-[#FF5722] bg-[#171717] px-3 py-1.5 text-xs font-semibold text-white shadow-xl"
          style={{
            left: `${pointerDrag.x + 12}px`,
            top: `${pointerDrag.y - 16}px`,
          }}
        >
          <span className="font-mono text-[10px] font-bold text-[#FF5722]">
            {KINETIC_TEXT_ANIMATION_MAP[pointerDrag.animationId]?.index}
          </span>
          <span>{KINETIC_TEXT_ANIMATION_MAP[pointerDrag.animationId]?.name}</span>
          <span className="text-[10px] text-neutral-400">
            {isTimelineDragOver ? 'Drop to add' : 'Drag to Timeline'}
          </span>
        </div>
      )}
    </div>
  );
};
