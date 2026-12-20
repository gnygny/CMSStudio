import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  Save,
  Code2,
  Sparkles,
  ScrollText,
  RefreshCw,
  Eye,
  EyeOff,
  AlignHorizontalJustifyStart,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  Crosshair,
  Image as ImageIcon,
  PenTool,
  Sliders,
  Layers,
  MousePointer2,
  Route,
  Undo2,
  Check,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { AnimatedLottieIcon } from './AnimatedLottieIcon';
import type {
  AnimationProject,
  AnimKeyframe,
  AnimLayer,
  AnimRasterEffects,
  CmsStateBundle,
  MediaItem,
  ScrollEffectsConfig,
  ScrollEffectType,
} from '../types/cms';
import { renderAnimationToStaticSvg } from '../utils/content';
import {
  buildScrollEffectsCss,
  getScrollEasingCss,
  normalizeScrollEffects,
} from '../utils/effects';
import {
  type AnimPathPoint,
  type AnimatorAlignAction,
  buildAnimRasterCssFilter,
  buildVectorPathFromPoints,
  computeAlignedCoords,
  computePathBounds,
  normalizeAnimDrawPath,
  normalizeAnimRasterEffects,
  samplePointOnPathPoints,
  sanitizeSvgPathData,
} from '../utils/visualBlocks';
import {
  ANIMISTA_CATEGORIES,
  ANIMISTA_PRESETS,
  buildAnimistaCssRule,
  getAnimistaPresetById,
  type AnimistaCategory,
} from '../utils/animistaPresets';
import {
  computeTimelineMsFromPointer,
  sortLayerKeyframes,
  updateKeyframeTimeInLayer,
} from '../utils/animatorTimeline';
import {
  normalizeAnimatedGradient,
  renderAnimatedGradientLayerHtml,
} from '../utils/animatedGradients';
import { AnimatedGradientStudio } from './AnimatedGradientStudio';

interface AnimatorViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

function interpolateKeyframes(keyframes: AnimKeyframe[], timeMs: number): AnimKeyframe {
  const sorted = [...keyframes].sort((a, b) => a.timeMs - b.timeMs);
  if (sorted.length === 0) return { timeMs: 0, x: 40, y: 40, scale: 1, rotation: 0, opacity: 1 };
  if (timeMs <= sorted[0].timeMs) return sorted[0];
  if (timeMs >= sorted[sorted.length - 1].timeMs) return sorted[sorted.length - 1];

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (timeMs >= a.timeMs && timeMs <= b.timeMs) {
      const span = Math.max(1, b.timeMs - a.timeMs);
      const t = (timeMs - a.timeMs) / span;
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      return {
        timeMs,
        x: a.x + (b.x - a.x) * e,
        y: a.y + (b.y - a.y) * e,
        scale: a.scale + (b.scale - a.scale) * e,
        rotation: a.rotation + (b.rotation - a.rotation) * e,
        opacity: a.opacity + (b.opacity - a.opacity) * e,
      };
    }
  }
  return sorted[0];
}

const SCROLL_REVEAL_OPTIONS: Array<{ value: ScrollEffectType; label: string; desc: string }> = [
  { value: 'fade-up', label: 'Fade Up', desc: 'Rises gently into view' },
  { value: 'fade-down', label: 'Fade Down', desc: 'Descends smoothly from above' },
  { value: 'slide-left', label: 'Slide Left', desc: 'Glides in from the right edge' },
  { value: 'slide-right', label: 'Slide Right', desc: 'Glides in from the left edge' },
  { value: 'zoom-in', label: 'Zoom In', desc: 'Subtle scale expansion on enter' },
  { value: 'blur-reveal', label: 'Blur Reveal', desc: 'Focuses sharply from soft blur' },
  { value: 'none', label: 'None', desc: 'Instant static visibility' },
];

export const AnimatorView: React.FC<AnimatorViewProps> = ({ state, onStateChange }) => {
  const [modeTab, setModeTab] = useState<'vector' | 'scroll'>('vector');

  // Vector Keyframe Animator state
  const [project, setProject] = useState<AnimationProject>(state.animations[0]);
  const [selectedLayerId, setSelectedLayerId] = useState<string>(
    state.animations[0]?.layers[0]?.id || ''
  );
  const [timeMs, setTimeMs] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [reverse, setReverse] = useState(false);
  const [speedMult, setSpeedMult] = useState(1);
  const [showCode, setShowCode] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<
    'transform' | 'path' | 'raster' | 'keyframes' | 'animista'
  >('transform');
  const [animistaCategory, setAnimistaCategory] = useState<AnimistaCategory>('Swirl Entrances');
  const [animistaReplayKey, setAnimistaReplayKey] = useState(0);
  const [assetLibraryTab, setAssetLibraryTab] = useState<'shapes' | 'media'>('shapes');
  const [showAnimBgStudio, setShowAnimBgStudio] = useState(
    Boolean(state.animations[0]?.animatedBackground?.enabled)
  );

  // Interactive Mouse Vector Path Pen Tool & Motion Path state
  const [canvasTool, setCanvasTool] = useState<'select' | 'pen'>('select');
  const [penPoints, setPenPoints] = useState<AnimPathPoint[]>([]);
  const [penCursor, setPenCursor] = useState<AnimPathPoint | null>(null);
  const [penSmooth, setPenSmooth] = useState(true);
  const [penBindTargetLayerId, setPenBindTargetLayerId] = useState<string | null>(null);
  const [draggingVertex, setDraggingVertex] = useState<{ layerId: string; pointIdx: number } | null>(null);
  const [draggingMarker, setDraggingMarker] = useState<{
    layerId: string;
    kfIdx: number;
    trackLeft: number;
    trackWidth: number;
    currentMs: number;
    moved: boolean;
  } | null>(null);
  const [draggingPlayhead, setDraggingPlayhead] = useState<{
    trackLeft: number;
    trackWidth: number;
  } | null>(null);
  const suppressLaneClickRef = useRef(false);
  const stageSvgRef = useRef<SVGSVGElement | null>(null);

  // Scroll Animator & Effects state (persisted on active Theme)
  const activeTheme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const [scrollCfg, setScrollCfg] = useState<ScrollEffectsConfig>(() =>
    normalizeScrollEffects(activeTheme?.scrollEffects)
  );
  const [scrollProgress, setScrollProgress] = useState(0);
  const [visibleCards, setVisibleCards] = useState<Record<number, boolean>>({ 0: true, 1: true });
  const scrollSandboxRef = useRef<HTMLDivElement | null>(null);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);

  useEffect(() => {
    if (!playing || modeTab !== 'vector') {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    lastTsRef.current = performance.now();
    const tick = (now: number) => {
      // Pause animation work completely while tab is backgrounded
      if (document.hidden) {
        lastTsRef.current = now;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const rawDt = now - lastTsRef.current;
      // Pace React timeline updates to ~30fps (~32ms) to save CPU/GPU while keeping motion fluid
      if (rawDt >= 32) {
        const clampedDt = Math.min(rawDt, 120) * speedMult;
        lastTsRef.current = now;
        setTimeMs((prev) => {
          const next = reverse ? prev - clampedDt : prev + clampedDt;
          if (next >= project.durationMs) return next % project.durationMs;
          if (next < 0) return project.durationMs + (next % project.durationMs);
          return next;
        });
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, reverse, speedMult, project.durationMs, modeTab]);

  // Drag timeline keyframe markers & playhead scrubber
  useEffect(() => {
    if (!draggingMarker && !draggingPlayhead) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (draggingMarker) {
        const nextMs = computeTimelineMsFromPointer(
          e.clientX,
          draggingMarker.trackLeft,
          draggingMarker.trackWidth,
          project.durationMs,
          10
        );
        setTimeMs(nextMs);
        setDraggingMarker((prev) =>
          prev ? { ...prev, currentMs: nextMs, moved: true } : null
        );
        setProject((p) => ({
          ...p,
          layers: p.layers.map((l) =>
            l.id === draggingMarker.layerId
              ? {
                  ...l,
                  keyframes: updateKeyframeTimeInLayer(
                    l.keyframes,
                    draggingMarker.kfIdx,
                    nextMs,
                    p.durationMs
                  ),
                }
              : l
          ),
        }));
      } else if (draggingPlayhead) {
        const nextMs = computeTimelineMsFromPointer(
          e.clientX,
          draggingPlayhead.trackLeft,
          draggingPlayhead.trackWidth,
          project.durationMs,
          10
        );
        setTimeMs(nextMs);
      }
    };

    const handlePointerUp = () => {
      if (draggingMarker) {
        const targetLayerId = draggingMarker.layerId;
        suppressLaneClickRef.current = true;
        window.setTimeout(() => {
          suppressLaneClickRef.current = false;
        }, 0);
        setProject((p) => ({
          ...p,
          layers: p.layers.map((l) =>
            l.id === targetLayerId
              ? { ...l, keyframes: sortLayerKeyframes(l.keyframes) }
              : l
          ),
        }));
        setDraggingMarker(null);
      }
      if (draggingPlayhead) {
        setDraggingPlayhead(null);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingMarker, draggingPlayhead, project.durationMs]);

  const activeLayer = project.layers.find((l) => l.id === selectedLayerId) || project.layers[0];

  const updateLayer = (id: string, mutator: (l: AnimLayer) => AnimLayer) => {
    setProject((p) => ({
      ...p,
      layers: p.layers.map((l) => (l.id === id ? mutator(l) : l)),
    }));
  };

  const addLayer = (shape: Exclude<AnimLayer['shape'], 'path'>, opts?: { mediaItem?: MediaItem }) => {
    const m = opts?.mediaItem;
    const isImg = shape === 'image';
    const newLayer: AnimLayer = {
      id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: isImg
        ? m?.title || 'Media Image'
        : `${shape.charAt(0).toUpperCase() + shape.slice(1)} Layer`,
      shape,
      fill: '#3b82f6',
      stroke: '#93c5fd',
      width: isImg ? 128 : shape === 'text' ? 180 : 72,
      height: isImg ? 92 : shape === 'text' ? 32 : 72,
      text: shape === 'text' ? 'Verselio' : undefined,
      imageUrl: isImg ? m?.url || state.media.find((it) => it.kind === 'image')?.url || '' : undefined,
      layerOpacity: 1,
      hidden: false,
      blendMode: 'normal',
      rasterEffects: normalizeAnimRasterEffects(),
      keyframes: [
        { timeMs: 0, x: 64, y: 92, scale: 1, rotation: 0, opacity: 1 },
        {
          timeMs: Math.round(project.durationMs / 2),
          x: 250,
          y: 92,
          scale: 1.12,
          rotation: isImg ? 0 : 45,
          opacity: 1,
        },
        { timeMs: project.durationMs, x: 64, y: 92, scale: 1, rotation: 0, opacity: 1 },
      ],
    };
    setProject((p) => ({ ...p, layers: [...p.layers, newLayer] }));
    setSelectedLayerId(newLayer.id);
  };

  const getStagePointFromPointer = (e: React.PointerEvent<SVGSVGElement>): AnimPathPoint | null => {
    const svg = stageSvgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = Math.max(0, Math.min(project.width, ((e.clientX - rect.left) / rect.width) * project.width));
    const y = Math.max(0, Math.min(project.height, ((e.clientY - rect.top) / rect.height) * project.height));
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  };

  const startPenDrawing = (bindToLayerId: string | null = null) => {
    setPlaying(false);
    setCanvasTool('pen');
    setPenPoints([]);
    setPenCursor(null);
    setPenBindTargetLayerId(bindToLayerId);
  };

  const cancelPenDrawing = () => {
    setPenPoints([]);
    setPenCursor(null);
    setPenBindTargetLayerId(null);
    setCanvasTool('select');
  };

  const commitPenPath = (closed: boolean, pointsOverride?: AnimPathPoint[]) => {
    const pts = pointsOverride || penPoints;
    if (pts.length < 2) {
      cancelPenDrawing();
      return;
    }
    const finalClosed = closed && pts.length >= 3;
    const bounds = computePathBounds(pts);
    const dStr = buildVectorPathFromPoints(bounds.localPoints, finalClosed, penSmooth);
    const isMotionGuide = Boolean(penBindTargetLayerId);
    const pathIndex = project.layers.filter((l) => l.shape === 'path').length + 1;
    const newPathLayer: AnimLayer = {
      id: `path-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: isMotionGuide
        ? `Motion Path ${pathIndex}`
        : finalClosed
          ? `Vector Shape ${pathIndex}`
          : `Vector Path ${pathIndex}`,
      shape: 'path',
      fill: finalClosed && !isMotionGuide ? '#3b82f6' : 'none',
      stroke: isMotionGuide ? '#f59e0b' : '#38bdf8',
      width: bounds.width,
      height: bounds.height,
      pathData: dStr,
      pathPoints: bounds.localPoints,
      pathClosed: finalClosed,
      pathSmooth: penSmooth,
      isMotionGuideOnly: isMotionGuide,
      layerOpacity: 1,
      hidden: false,
      blendMode: 'normal',
      drawPath: isMotionGuide
        ? undefined
        : normalizeAnimDrawPath({ enabled: !finalClosed, mode: 'draw-loop', strokeWidth: 3.5, dashLength: 520 }),
      rasterEffects: normalizeAnimRasterEffects(),
      keyframes: [{ timeMs: 0, x: bounds.minX, y: bounds.minY, scale: 1, rotation: 0, opacity: 1 }],
    };

    const bindId = penBindTargetLayerId;
    setProject((p) => {
      const nextLayers = [...p.layers, newPathLayer];
      if (!bindId) return { ...p, layers: nextLayers };
      return {
        ...p,
        layers: nextLayers.map((l) =>
          l.id === bindId
            ? {
                ...l,
                motionPathLayerId: newPathLayer.id,
                motionPathAutoOrient: true,
                motionPathReverse: false,
              }
            : l
        ),
      };
    });

    setSelectedLayerId(bindId || newPathLayer.id);
    setInspectorTab('path');
    setPenPoints([]);
    setPenCursor(null);
    setPenBindTargetLayerId(null);
    setCanvasTool('select');
    if (bindId) setPlaying(true);
  };

  const handleStagePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (canvasTool !== 'pen') return;
    if (e.button !== 0) return;
    const pt = getStagePointFromPointer(e);
    if (!pt) return;
    // Close shape automatically when clicking back onto the first anchor node
    if (penPoints.length >= 3) {
      const first = penPoints[0];
      if (Math.hypot(pt.x - first.x, pt.y - first.y) <= 12) {
        commitPenPath(true);
        return;
      }
    }
    setPenPoints((prev) => [...prev, pt]);
  };

  const handleStagePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = getStagePointFromPointer(e);
    if (!pt) return;
    if (canvasTool === 'pen') {
      setPenCursor(pt);
      return;
    }
    if (draggingVertex) {
      const targetLayer = project.layers.find((l) => l.id === draggingVertex.layerId);
      if (!targetLayer || !targetLayer.pathPoints) return;
      const origin = interpolateKeyframes(targetLayer.keyframes, timeMs);
      const localX = Number((pt.x - origin.x).toFixed(1));
      const localY = Number((pt.y - origin.y).toFixed(1));
      updateLayer(targetLayer.id, (l) => {
        const nextPts = (l.pathPoints || []).map((p, idx) =>
          idx === draggingVertex.pointIdx ? { x: localX, y: localY } : p
        );
        return {
          ...l,
          pathPoints: nextPts,
          pathData: buildVectorPathFromPoints(nextPts, Boolean(l.pathClosed), l.pathSmooth !== false),
        };
      });
    }
  };

  const handleStagePointerUp = () => {
    if (draggingVertex) setDraggingVertex(null);
  };

  const handleStageDoubleClick = () => {
    if (canvasTool === 'pen' && penPoints.length >= 2) {
      // Remove duplicate last click point from dblclick if identical
      const trimmed =
        penPoints.length >= 3 &&
        Math.hypot(
          penPoints[penPoints.length - 1].x - penPoints[penPoints.length - 2].x,
          penPoints[penPoints.length - 1].y - penPoints[penPoints.length - 2].y
        ) < 2
          ? penPoints.slice(0, -1)
          : penPoints;
      commitPenPath(false, trimmed);
    }
  };

  const vectorPathLayers = project.layers.filter((l) => l.shape === 'path');

  const alignActiveLayer = (action: AnimatorAlignAction) => {
    if (!activeLayer) return;
    const snap = interpolateKeyframes(activeLayer.keyframes, timeMs);
    const coords = computeAlignedCoords(action, activeLayer, project.width, project.height, snap, 18);
    // Snap nearest keyframe within 120ms, or update all if single, or insert at current time
    updateLayer(activeLayer.id, (l) => {
      const nearestIdx = l.keyframes.findIndex((k) => Math.abs(k.timeMs - timeMs) <= 120);
      if (nearestIdx >= 0) {
        return {
          ...l,
          keyframes: l.keyframes.map((k, i) => (i === nearestIdx ? { ...k, x: coords.x, y: coords.y } : k)),
        };
      }
      const nextKf: AnimKeyframe = {
        timeMs: Math.round(timeMs),
        x: coords.x,
        y: coords.y,
        scale: Number(snap.scale.toFixed(2)),
        rotation: Math.round(snap.rotation),
        opacity: Number(snap.opacity.toFixed(2)),
      };
      return {
        ...l,
        keyframes: [...l.keyframes, nextKf].sort((a, b) => a.timeMs - b.timeMs),
      };
    });
  };

  const computeLiveDashOffset = (layer: AnimLayer): number | undefined => {
    const dp = layer.drawPath?.enabled ? normalizeAnimDrawPath(layer.drawPath) : null;
    if (!dp) return undefined;
    const ratio = project.durationMs > 0 ? (timeMs % project.durationMs) / project.durationMs : 0;
    if (dp.mode === 'reverse') return Math.round(dp.dashLength * ratio);
    if (dp.mode === 'draw-in') return Math.round(dp.dashLength * Math.max(0, 1 - ratio * 1.15));
    // draw-loop: draw in (0..0.55), hold (0.55..0.75), erase (0.75..1)
    if (ratio <= 0.55) return Math.round(dp.dashLength * (1 - ratio / 0.55));
    if (ratio <= 0.75) return 0;
    return Math.round(dp.dashLength * ((ratio - 0.75) / 0.25));
  };

  const addKeyframeAtCurrentTime = () => {
    if (!activeLayer) return;
    const snap = interpolateKeyframes(activeLayer.keyframes, timeMs);
    const kf: AnimKeyframe = {
      timeMs: Math.round(timeMs),
      x: Math.round(snap.x),
      y: Math.round(snap.y),
      scale: Number(snap.scale.toFixed(2)),
      rotation: Math.round(snap.rotation),
      opacity: Number(snap.opacity.toFixed(2)),
    };
    updateLayer(activeLayer.id, (l) => ({
      ...l,
      keyframes: [...l.keyframes.filter((k) => Math.abs(k.timeMs - kf.timeMs) > 40), kf].sort(
        (a, b) => a.timeMs - b.timeMs
      ),
    }));
  };

  const updateRasterEffect = <K extends keyof AnimRasterEffects>(key: K, val: AnimRasterEffects[K]) => {
    if (!activeLayer) return;
    updateLayer(activeLayer.id, (l) => ({
      ...l,
      rasterEffects: normalizeAnimRasterEffects({ ...(l.rasterEffects || {}), [key]: val }),
    }));
  };

  const saveProject = async () => {
    const updated: AnimationProject = { ...project, updatedAt: new Date().toISOString() };
    const exists = state.animations.some((a) => a.id === updated.id);
    const nextList = exists
      ? state.animations.map((a) => (a.id === updated.id ? updated : a))
      : [...state.animations, updated];
    const res = await api.saveCollection('animations', nextList);
    onStateChange(res.state);
    setSavedMsg('Vector animation saved & ready for Post/Page blocks.');
    setTimeout(() => setSavedMsg(null), 3000);
  };

  const saveScrollEffects = async () => {
    if (!activeTheme) return;
    const nextThemes = state.themes.map((t) =>
      t.id === activeTheme.id
        ? { ...t, scrollEffects: scrollCfg, updatedAt: new Date().toISOString() }
        : t
    );
    const res = await api.saveCollection('themes', nextThemes);
    onStateChange(res.state);
    setSavedMsg(`Scroll Animator settings saved to active theme "${activeTheme.name}".`);
    setTimeout(() => setSavedMsg(null), 3000);
  };

  const handleSandboxScroll = () => {
    const el = scrollSandboxRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    const pct = Math.min(100, Math.max(0, (el.scrollTop / maxScroll) * 100));
    setScrollProgress(pct);

    const cards = el.querySelectorAll<HTMLElement>('[data-sandbox-card]');
    const nextVis: Record<number, boolean> = scrollCfg.once ? { ...visibleCards } : {};
    cards.forEach((card) => {
      const idx = Number(card.dataset.sandboxCard);
      const rect = card.getBoundingClientRect();
      const parentRect = el.getBoundingClientRect();
      const inView = rect.top < parentRect.bottom - 28 && rect.bottom > parentRect.top + 10;
      if (inView) nextVis[idx] = true;
      else if (!scrollCfg.once) nextVis[idx] = false;
    });
    setVisibleCards(nextVis);
  };

  const replayScrollDemo = () => {
    const el = scrollSandboxRef.current;
    if (el) el.scrollTo({ top: 0, behavior: 'smooth' });
    setScrollProgress(0);
    setVisibleCards({});
    setTimeout(() => {
      setVisibleCards({ 0: true });
      setTimeout(() => setVisibleCards({ 0: true, 1: true }), Math.max(120, scrollCfg.staggerMs * 2));
      setTimeout(() => setVisibleCards({ 0: true, 1: true, 2: true, 3: true }), Math.max(260, scrollCfg.staggerMs * 4));
    }, 180);
  };

  const getSandboxRevealStyle = (idx: number): React.CSSProperties => {
    const isVis = Boolean(visibleCards[idx]) || !scrollCfg.enabled || scrollCfg.defaultReveal === 'none';
    const d = scrollCfg.distancePx;
    const easing = getScrollEasingCss(scrollCfg.easing);
    const delay = `${Math.min(450, idx * scrollCfg.staggerMs)}ms`;

    if (isVis) {
      return {
        opacity: 1,
        transform: 'none',
        filter: 'none',
        transition: `transform ${scrollCfg.durationMs}ms ${easing} ${delay}, opacity ${scrollCfg.durationMs}ms ${easing} ${delay}, filter ${scrollCfg.durationMs}ms ${easing} ${delay}`,
      };
    }

    let hiddenTransform = `translate3d(0, ${d}px, 0)`;
    let hiddenFilter: string | undefined;
    switch (scrollCfg.defaultReveal) {
      case 'fade-down':
        hiddenTransform = `translate3d(0, -${d}px, 0)`;
        break;
      case 'slide-left':
        hiddenTransform = `translate3d(${d}px, 0, 0)`;
        break;
      case 'slide-right':
        hiddenTransform = `translate3d(-${d}px, 0, 0)`;
        break;
      case 'zoom-in':
        hiddenTransform = 'scale(0.92)';
        break;
      case 'blur-reveal':
        hiddenTransform = `translate3d(0, ${Math.round(d * 0.5)}px, 0)`;
        hiddenFilter = 'blur(8px)';
        break;
      default:
        break;
    }

    return {
      opacity: 0,
      transform: hiddenTransform,
      filter: hiddenFilter,
      transition: `transform ${scrollCfg.durationMs}ms ${easing}, opacity ${scrollCfg.durationMs}ms ${easing}, filter ${scrollCfg.durationMs}ms ${easing}`,
    };
  };

  const staticExportSnippet =
    modeTab === 'vector'
      ? renderAnimationToStaticSvg(project)
      : buildScrollEffectsCss(scrollCfg);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-orange-50 dark:bg-orange-950/50 border border-orange-200/80 dark:border-orange-800/70 flex items-center justify-center shrink-0">
            <AnimatedLottieIcon name="motion" size={34} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Animator &amp; Scroll Effects Studio
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Vector keyframe animations and hardware-accelerated HTML5 scroll reveals, parallax &amp; reading progress
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowCode((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{showCode ? 'Hide Export Code' : modeTab === 'vector' ? 'HTML5 SVG Code' : 'Scroll CSS Code'}</span>
          </button>
          <button
            type="button"
            onClick={modeTab === 'vector' ? saveProject : saveScrollEffects}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{modeTab === 'vector' ? 'Save Animation' : 'Save Scroll Effects'}</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setModeTab('vector')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
            modeTab === 'vector'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Vector Keyframe Animator</span>
        </button>
        <button
          type="button"
          onClick={() => setModeTab('scroll')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
            modeTab === 'scroll'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <ScrollText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Scrolling Animator &amp; Effects</span>
        </button>
      </div>

      {savedMsg && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
          {savedMsg}
        </div>
      )}

      {modeTab === 'scroll' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Scroll Effects Controls */}
          <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Site-Wide Scroll Motion
              </h2>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={scrollCfg.enabled}
                  onChange={(e) => setScrollCfg((c) => ({ ...c, enabled: e.target.checked }))}
                />
                <span>Enabled</span>
              </label>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Default Section Reveal Animation
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SCROLL_REVEAL_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setScrollCfg((c) => ({ ...c, defaultReveal: opt.value }));
                      setTimeout(replayScrollDemo, 30);
                    }}
                    className={`p-2.5 text-left rounded-lg border transition-colors cursor-pointer ${
                      scrollCfg.defaultReveal === opt.value
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <label className="text-xs text-slate-600 dark:text-slate-400">
                <div className="flex justify-between mb-1">
                  <span>Duration</span>
                  <span className="font-mono tabular-nums">{scrollCfg.durationMs}ms</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={1200}
                  step={40}
                  value={scrollCfg.durationMs}
                  onChange={(e) => setScrollCfg((c) => ({ ...c, durationMs: Number(e.target.value) }))}
                  className="verselio-range w-full cursor-pointer"
                />
              </label>

              <label className="text-xs text-slate-600 dark:text-slate-400">
                <div className="flex justify-between mb-1">
                  <span>Stagger Delay</span>
                  <span className="font-mono tabular-nums">{scrollCfg.staggerMs}ms</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  step={20}
                  value={scrollCfg.staggerMs}
                  onChange={(e) => setScrollCfg((c) => ({ ...c, staggerMs: Number(e.target.value) }))}
                  className="verselio-range w-full cursor-pointer"
                />
              </label>

              <label className="text-xs text-slate-600 dark:text-slate-400">
                <div className="flex justify-between mb-1">
                  <span>Travel Distance</span>
                  <span className="font-mono tabular-nums">{scrollCfg.distancePx}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={64}
                  step={4}
                  value={scrollCfg.distancePx}
                  onChange={(e) => setScrollCfg((c) => ({ ...c, distancePx: Number(e.target.value) }))}
                  className="verselio-range w-full cursor-pointer"
                />
              </label>

              <label className="text-xs text-slate-600 dark:text-slate-400">
                Easing Curve
                <select
                  value={scrollCfg.easing}
                  onChange={(e) =>
                    setScrollCfg((c) => ({
                      ...c,
                      easing: e.target.value as ScrollEffectsConfig['easing'],
                    }))
                  }
                  className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="cubic-smooth">Editorial Smooth Out</option>
                  <option value="ease-out">Standard Ease Out</option>
                  <option value="spring">Spring Overshoot</option>
                </select>
              </label>
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={scrollCfg.progressBar}
                      onChange={(e) => setScrollCfg((c) => ({ ...c, progressBar: e.target.checked }))}
                    />
                    <span>Reading Scroll Progress Bar</span>
                  </label>
                  <span className="font-mono text-[11px] text-slate-500">
                    {scrollCfg.progressBarHeightPx}px
                  </span>
                </div>
                {scrollCfg.progressBar && (
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <input
                      type="range"
                      min={2}
                      max={8}
                      value={scrollCfg.progressBarHeightPx}
                      onChange={(e) =>
                        setScrollCfg((c) => ({ ...c, progressBarHeightPx: Number(e.target.value) }))
                      }
                      className="verselio-range w-full cursor-pointer self-center"
                    />
                    <select
                      value={scrollCfg.progressBarPosition || 'top'}
                      onChange={(e) =>
                        setScrollCfg((c) => ({
                          ...c,
                          progressBarPosition: e.target.value as 'top' | 'bottom',
                        }))
                      }
                      className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="top">Top</option>
                      <option value="bottom">Bottom</option>
                    </select>
                    <select
                      value={scrollCfg.progressBarStyle || 'gradient'}
                      onChange={(e) =>
                        setScrollCfg((c) => ({
                          ...c,
                          progressBarStyle: e.target.value as 'solid' | 'gradient' | 'glow',
                        }))
                      }
                      className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="solid">Solid</option>
                      <option value="gradient">Gradient</option>
                      <option value="glow">Glow</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={scrollCfg.parallaxEnabled}
                      onChange={(e) =>
                        setScrollCfg((c) => ({ ...c, parallaxEnabled: e.target.checked }))
                      }
                    />
                    <span>Hero Image Scroll Parallax</span>
                  </label>
                  <span className="font-mono text-[11px] text-slate-500">
                    {scrollCfg.parallaxIntensity}%
                  </span>
                </div>
                {scrollCfg.parallaxEnabled && (
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={scrollCfg.parallaxIntensity}
                    onChange={(e) =>
                      setScrollCfg((c) => ({ ...c, parallaxIntensity: Number(e.target.value) }))
                    }
                    className="verselio-range w-full cursor-pointer"
                  />
                )}
              </div>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={scrollCfg.once}
                  onChange={(e) => setScrollCfg((c) => ({ ...c, once: e.target.checked }))}
                />
                <span>Animate each element once on first reveal</span>
              </label>
            </div>
          </div>

          {/* Interactive Live Scroll Sandbox */}
          <div className="xl:col-span-7 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Interactive Scroll Sandbox — Scroll inside container to preview live effects
                </div>
                <button
                  type="button"
                  onClick={replayScrollDemo}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Replay</span>
                </button>
              </div>

              <div className="relative">
                {/* Live Reading Progress Bar */}
                {scrollCfg.progressBar && (
                  <div className="sticky top-0 left-0 right-0 z-10 bg-slate-200/40 dark:bg-slate-800/40">
                    <div
                      style={{
                        width: `${scrollProgress}%`,
                        height: `${scrollCfg.progressBarHeightPx}px`,
                        backgroundColor: activeTheme?.accentColor || '#2563eb',
                      }}
                      className="transition-[width] duration-75"
                    />
                  </div>
                )}

                <div
                  ref={scrollSandboxRef}
                  onScroll={handleSandboxScroll}
                  className="h-[440px] overflow-y-auto p-5 space-y-6 bg-slate-50 dark:bg-slate-950"
                >
                  {/* Parallax Hero Sample */}
                  <div
                    data-sandbox-card="0"
                    style={getSandboxRevealStyle(0)}
                    className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  >
                    {state.posts[0]?.heroImage && (
                      <div className="h-44 overflow-hidden">
                        <img
                          src={state.posts[0].heroImage}
                          alt="Parallax scroll preview"
                          referrerPolicy="no-referrer"
                          style={{
                            transform: scrollCfg.parallaxEnabled
                              ? `translate3d(0, ${(scrollProgress * scrollCfg.parallaxIntensity) / 65}px, 0) scale(1.08)`
                              : undefined,
                          }}
                          className="w-full h-full object-cover transition-transform duration-100"
                        />
                      </div>
                    )}
                    <div className="p-4 space-y-1">
                      <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400">
                        Scroll progress: {Math.round(scrollProgress)}% · Reveal: {scrollCfg.defaultReveal}
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {state.posts[0]?.title || 'Editorial Hero Section'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Scroll down inside this preview frame to test staggered card entrances and parallax motion.
                      </p>
                    </div>
                  </div>

                  {/* Staggered Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((n) => {
                      const post = state.posts[n % Math.max(1, state.posts.length)];
                      return (
                        <div
                          key={n}
                          data-sandbox-card={n}
                          style={getSandboxRevealStyle(n)}
                          className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                        >
                          <div className="text-[11px] font-mono text-slate-400">
                            Section 0{n} · +{n * scrollCfg.staggerMs}ms stagger
                          </div>
                          <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                            {post?.title || `Curated Story ${n}`}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                            {post?.excerpt || 'Hardware-accelerated CSS transform & opacity reveal.'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {showCode && (
              <div className="bg-slate-950 text-slate-100 rounded-xl p-4 border border-slate-800">
                <div className="text-xs font-mono text-slate-400 mb-2">
                  Generated Scroll Effects CSS (Emitted automatically in exported static sites)
                </div>
                <pre className="text-[11px] font-mono overflow-x-auto max-h-48 whitespace-pre-wrap">
                  {staticExportSnippet}
                </pre>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Stage + Align Toolbar + Multi-Track Timeline */}
          <div className="xl:col-span-8 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    aria-label="Animation project name"
                    value={project.name}
                    onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
                    className="px-3 py-1.5 text-sm font-display font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <span>BG</span>
                    <input
                      type="color"
                      aria-label="Stage background color"
                      value={project.background.startsWith('#') ? project.background : '#0f172a'}
                      onChange={(e) => setProject((p) => ({ ...p, background: e.target.value }))}
                      className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const currentlyEnabled = Boolean(project.animatedBackground?.enabled);
                      if (!currentlyEnabled) {
                        setProject((p) => ({
                          ...p,
                          animatedBackground: {
                            ...normalizeAnimatedGradient(p.animatedBackground),
                            enabled: true,
                          },
                        }));
                        setShowAnimBgStudio(true);
                      } else {
                        setShowAnimBgStudio((v) => !v);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                      project.animatedBackground?.enabled
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {project.animatedBackground?.enabled
                        ? `Gradient: ${project.animatedBackground.mode}`
                        : 'Animated Gradient / Mesh'}
                    </span>
                  </button>
                </div>

                {/* Tool Switcher (Select vs Vector Path Pen Tool) + Align Toolbar */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div
                    className="inline-flex items-center gap-1 p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    role="toolbar"
                    aria-label="Canvas drawing tools"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (canvasTool === 'pen') cancelPenDrawing();
                        else setCanvasTool('select');
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                        canvasTool === 'select'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <MousePointer2 className="w-3.5 h-3.5" />
                      <span>Select</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startPenDrawing(null)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                        canvasTool === 'pen'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      <span>Vector Path Pen</span>
                    </button>
                  </div>

                  {/* Align Toolbar */}
                  <div
                    className="inline-flex items-center gap-1 p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    role="toolbar"
                    aria-label="Layer alignment options"
                  >
                    <span className="px-1.5 text-[11px] font-medium text-slate-500 hidden sm:inline">
                      Align
                    </span>
                    {(
                      [
                        { action: 'left' as const, label: 'Align left', Icon: AlignHorizontalJustifyStart },
                        { action: 'center-h' as const, label: 'Align horizontal center', Icon: AlignHorizontalJustifyCenter },
                        { action: 'right' as const, label: 'Align right', Icon: AlignHorizontalJustifyEnd },
                        { action: 'top' as const, label: 'Align top', Icon: AlignVerticalJustifyStart },
                        { action: 'center-v' as const, label: 'Align vertical middle', Icon: AlignVerticalJustifyCenter },
                        { action: 'bottom' as const, label: 'Align bottom', Icon: AlignVerticalJustifyEnd },
                        { action: 'center-both' as const, label: 'Center on stage', Icon: Crosshair },
                      ] as const
                    ).map(({ action, label, Icon }) => (
                      <button
                        key={action}
                        type="button"
                        title={label}
                        aria-label={label}
                        onClick={() => alignActiveLayer(action)}
                        className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Active Pen Tool Control Bar */}
              {canvasTool === 'pen' && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs">
                  <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200">
                    <PenTool className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {penBindTargetLayerId
                        ? 'Click point-by-point on the canvas to draw an Animation Motion Path.'
                        : 'Click point-by-point on the canvas to draw a vector path or click the first point to close a shape.'}{' '}
                      <strong className="font-mono">({penPoints.length} pts)</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/80 dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={penSmooth}
                        onChange={(e) => setPenSmooth(e.target.checked)}
                      />
                      <span>Smooth Curves</span>
                    </label>
                    <button
                      type="button"
                      disabled={penPoints.length === 0}
                      onClick={() => setPenPoints((prev) => prev.slice(0, -1))}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      <Undo2 className="w-3 h-3" />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      disabled={penPoints.length < 2}
                      onClick={() => commitPenPath(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 text-white font-medium disabled:opacity-40 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Finish Path</span>
                    </button>
                    <button
                      type="button"
                      disabled={penPoints.length < 3}
                      onClick={() => commitPenPath(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white font-medium disabled:opacity-40 cursor-pointer"
                    >
                      <span>Close Shape</span>
                    </button>
                    <button
                      type="button"
                      onClick={cancelPenDrawing}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Collapsible Animated Gradient & Mesh Generator for Animator Stage */}
              {showAnimBgStudio && (
                <div className="p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(project.animatedBackground?.enabled)}
                        onChange={(e) =>
                          setProject((p) => ({
                            ...p,
                            animatedBackground: {
                              ...normalizeAnimatedGradient(p.animatedBackground),
                              enabled: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>Enable Animated Gradient / Mesh Stage Background</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAnimBgStudio(false)}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      Hide Generator
                    </button>
                  </div>
                  {project.animatedBackground?.enabled && (
                    <AnimatedGradientStudio
                      value={project.animatedBackground}
                      showModeSelector
                      showPreview={false}
                      compact
                      onChange={(nextAg) =>
                        setProject((p) => ({
                          ...p,
                          animatedBackground: { ...nextAg, enabled: true },
                        }))
                      }
                    />
                  )}
                </div>
              )}

              {/* Interactive SVG Canvas */}
              <div
                data-testid="animator-stage"
                onMouseEnter={() => {
                  if (canvasTool !== 'pen') setSpeedMult(1.4);
                }}
                onMouseLeave={() => {
                  setSpeedMult(1);
                  setPenCursor(null);
                  setDraggingVertex(null);
                }}
                className="w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 select-none relative"
              >
                {project.animatedBackground?.enabled && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    dangerouslySetInnerHTML={{
                      __html: renderAnimatedGradientLayerHtml(
                        project.animatedBackground,
                        `anim-live-${project.id}`
                      ),
                    }}
                  />
                )}
                <svg
                  ref={stageSvgRef}
                  viewBox={`0 0 ${project.width} ${project.height}`}
                  className={`relative z-10 w-full h-64 sm:h-72 block ${canvasTool === 'pen' ? 'cursor-crosshair' : ''}`}
                  style={{
                    background: project.animatedBackground?.enabled ? 'transparent' : project.background,
                  }}
                  onPointerDown={handleStagePointerDown}
                  onPointerMove={handleStagePointerMove}
                  onPointerUp={handleStagePointerUp}
                  onDoubleClick={handleStageDoubleClick}
                >
                  {project.layers.map((layer) => {
                    if (layer.hidden) return null;
                    const pose = interpolateKeyframes(layer.keyframes, timeMs);
                    const layerAlpha = typeof layer.layerOpacity === 'number' ? layer.layerOpacity : 1;
                    const finalOpacity = Math.max(0, Math.min(1, pose.opacity * layerAlpha));

                    // Evaluate Animation Motion Path if bound to a drawn vector path layer
                    let renderX = pose.x;
                    let renderY = pose.y;
                    let renderRot = pose.rotation;
                    const motionTarget = layer.motionPathLayerId
                      ? project.layers.find((p) => p.id === layer.motionPathLayerId && p.shape === 'path')
                      : undefined;
                    if (motionTarget && motionTarget.pathPoints && motionTarget.pathPoints.length >= 2) {
                      const pathOrigin = interpolateKeyframes(motionTarget.keyframes, timeMs);
                      const absPoints = motionTarget.pathPoints.map((pt) => ({
                        x: pt.x + pathOrigin.x,
                        y: pt.y + pathOrigin.y,
                      }));
                      const rawProg = project.durationMs > 0 ? (timeMs % project.durationMs) / project.durationMs : 0;
                      const prog = layer.motionPathReverse ? 1 - rawProg : rawProg;
                      const sampled = samplePointOnPathPoints(
                        absPoints,
                        prog,
                        Boolean(motionTarget.pathClosed),
                        motionTarget.pathSmooth !== false
                      );
                      renderX = sampled.x - layer.width / 2;
                      renderY = sampled.y - layer.height / 2;
                      if (layer.motionPathAutoOrient !== false) {
                        renderRot = sampled.angleDeg;
                      }
                    }

                    const transform = `translate(${renderX.toFixed(1)}, ${renderY.toFixed(1)}) rotate(${renderRot.toFixed(1)}, ${layer.width / 2}, ${layer.height / 2}) scale(${pose.scale})`;
                    const filterCss = buildAnimRasterCssFilter(layer.rasterEffects);
                    const dp = layer.drawPath?.enabled ? normalizeAnimDrawPath(layer.drawPath) : null;
                    const dashOffset = computeLiveDashOffset(layer);
                    const isSelected = activeLayer?.id === layer.id;
                    const pathD =
                      layer.shape === 'path'
                        ? sanitizeSvgPathData(
                            Array.isArray(layer.pathPoints) && layer.pathPoints.length >= 2
                              ? buildVectorPathFromPoints(
                                  layer.pathPoints,
                                  Boolean(layer.pathClosed),
                                  layer.pathSmooth !== false
                                )
                              : layer.pathData
                          )
                        : '';

                    return (
                      <g
                        key={layer.id}
                        transform={transform}
                        opacity={layer.isMotionGuideOnly ? 0.65 : finalOpacity}
                        onClick={(ev) => {
                          if (canvasTool === 'pen') return;
                          ev.stopPropagation();
                          setSelectedLayerId(layer.id);
                        }}
                        className={canvasTool === 'pen' ? 'pointer-events-none' : 'cursor-pointer'}
                        style={{
                          filter: filterCss !== 'none' ? filterCss : undefined,
                          mixBlendMode:
                            layer.blendMode && layer.blendMode !== 'normal'
                              ? layer.blendMode
                              : undefined,
                        }}
                      >
                        {layer.shape === 'circle' && (
                          <circle
                            cx={layer.width / 2}
                            cy={layer.height / 2}
                            r={Math.min(layer.width, layer.height) / 2}
                            fill={layer.fill}
                            stroke={layer.stroke}
                            strokeWidth={dp ? dp.strokeWidth : 2}
                            strokeDasharray={dp ? dp.dashLength : undefined}
                            strokeDashoffset={dashOffset}
                            strokeLinecap={dp ? dp.lineCap : undefined}
                          />
                        )}
                        {layer.shape === 'rect' && (
                          <rect
                            x={0}
                            y={0}
                            width={layer.width}
                            height={layer.height}
                            rx={10}
                            fill={layer.fill}
                            stroke={layer.stroke}
                            strokeWidth={dp ? dp.strokeWidth : 2}
                            strokeDasharray={dp ? dp.dashLength : undefined}
                            strokeDashoffset={dashOffset}
                            strokeLinecap={dp ? dp.lineCap : undefined}
                          />
                        )}
                        {layer.shape === 'polygon' && (
                          <polygon
                            points={`${layer.width / 2},0 ${layer.width},${layer.height} 0,${layer.height}`}
                            fill={layer.fill}
                            stroke={layer.stroke}
                            strokeWidth={dp ? dp.strokeWidth : 2}
                            strokeDasharray={dp ? dp.dashLength : undefined}
                            strokeDashoffset={dashOffset}
                            strokeLinecap={dp ? dp.lineCap : undefined}
                          />
                        )}
                        {layer.shape === 'path' && (
                          <path
                            d={pathD}
                            fill={layer.isMotionGuideOnly || layer.fill === 'none' ? 'none' : layer.fill}
                            stroke={layer.stroke || '#38bdf8'}
                            strokeWidth={layer.isMotionGuideOnly ? 2 : dp ? dp.strokeWidth : 3}
                            strokeLinecap={dp ? dp.lineCap : 'round'}
                            strokeLinejoin="round"
                            strokeDasharray={
                              layer.isMotionGuideOnly ? '6 4' : dp ? dp.dashLength : undefined
                            }
                            strokeDashoffset={layer.isMotionGuideOnly ? undefined : dashOffset}
                          />
                        )}
                        {layer.shape === 'image' && layer.imageUrl && (
                          <image
                            href={layer.imageUrl}
                            x={0}
                            y={0}
                            width={layer.width}
                            height={layer.height}
                            preserveAspectRatio="xMidYMid slice"
                          />
                        )}
                        {layer.shape === 'text' && (
                          <text
                            x={0}
                            y={layer.height / 2}
                            fill={layer.fill}
                            fontSize="20"
                            fontWeight="600"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {layer.text || layer.name}
                          </text>
                        )}
                        {isSelected && canvasTool === 'select' && (
                          <rect
                            x={-4}
                            y={-4}
                            width={layer.width + 8}
                            height={layer.height + 8}
                            rx={6}
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth={1.2}
                            strokeDasharray="4 3"
                            pointerEvents="none"
                          />
                        )}
                        {/* Draggable vertex handles for selected mouse-drawn vector paths */}
                        {isSelected &&
                          canvasTool === 'select' &&
                          layer.shape === 'path' &&
                          Array.isArray(layer.pathPoints) &&
                          layer.pathPoints.map((pt, ptIdx) => (
                            <circle
                              key={ptIdx}
                              cx={pt.x}
                              cy={pt.y}
                              r={4.5}
                              fill={ptIdx === 0 ? '#10b981' : '#ffffff'}
                              stroke="#2563eb"
                              strokeWidth={1.8}
                              className="cursor-move"
                              onPointerDown={(ev) => {
                                ev.stopPropagation();
                                setPlaying(false);
                                setDraggingVertex({ layerId: layer.id, pointIdx: ptIdx });
                              }}
                            />
                          ))}
                      </g>
                    );
                  })}

                  {/* Live Pen Tool Preview Overlay */}
                  {canvasTool === 'pen' && penPoints.length > 0 && (
                    <g pointerEvents="none">
                      {penPoints.length >= 2 && (
                        <path
                          d={buildVectorPathFromPoints(penPoints, false, penSmooth)}
                          fill="none"
                          stroke={penBindTargetLayerId ? '#f59e0b' : '#38bdf8'}
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                      {penCursor && (
                        <line
                          x1={penPoints[penPoints.length - 1].x}
                          y1={penPoints[penPoints.length - 1].y}
                          x2={penCursor.x}
                          y2={penCursor.y}
                          stroke="#93c5fd"
                          strokeWidth={1.5}
                          strokeDasharray="4 4"
                        />
                      )}
                      {penPoints.map((pt, idx) => {
                        const isCloseTarget =
                          idx === 0 &&
                          penPoints.length >= 3 &&
                          penCursor &&
                          Math.hypot(penCursor.x - pt.x, penCursor.y - pt.y) <= 12;
                        return (
                          <g key={idx}>
                            {isCloseTarget && (
                              <circle cx={pt.x} cy={pt.y} r={10} fill="#10b981" fillOpacity={0.28} />
                            )}
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={idx === 0 ? 5.5 : 4.2}
                              fill={idx === 0 ? '#10b981' : '#ffffff'}
                              stroke={penBindTargetLayerId ? '#f59e0b' : '#2563eb'}
                              strokeWidth={2}
                            />
                          </g>
                        );
                      })}
                    </g>
                  )}
                </svg>
              </div>

              {/* Playback & Scrubber Bar */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  aria-label={playing ? 'Pause animation' : 'Play animation'}
                  onClick={() => setPlaying((p) => !p)}
                  className="p-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white cursor-pointer shrink-0"
                >
                  {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  aria-label="Reset timeline"
                  onClick={() => {
                    setTimeMs(0);
                    setReverse(false);
                  }}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setReverse((r) => !r)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap shrink-0 ${
                    reverse
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {reverse ? 'Reverse' : 'Forward'}
                </button>
                <input
                  type="range"
                  aria-label="Animation timeline scrubber"
                  min={0}
                  max={project.durationMs}
                  value={Math.round(timeMs)}
                  onChange={(e) => {
                    setPlaying(false);
                    setTimeMs(Number(e.target.value));
                  }}
                  className="verselio-range flex-1 min-w-[120px] cursor-pointer"
                />
                <span className="font-mono text-xs tabular-nums text-slate-500 shrink-0">
                  {Math.round(timeMs)} / {project.durationMs} ms
                </span>
                <button
                  type="button"
                  onClick={addKeyframeAtCurrentTime}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-blue-600" />
                  <span>Keyframe</span>
                </button>
              </div>

              {/* Multi-Track Visual Timeline */}
              <div
                data-testid="animator-timeline"
                className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/70 dark:bg-slate-950/70"
              >
                {/* Time Ruler (draggable playhead scrubber) */}
                <div className="grid grid-cols-12 border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900 text-[10px] font-mono text-slate-500 select-none">
                  <div className="col-span-4 px-3 py-1.5 font-sans font-semibold text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1">
                    <span>Timeline Tracks ({project.layers.length})</span>
                    <span className="text-[10px] font-normal text-slate-400">Drag markers</span>
                  </div>
                  <div
                    className="col-span-8 relative px-2 py-1.5 flex justify-between tabular-nums cursor-ew-resize touch-none"
                    title="Drag along ruler to scrub playhead"
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const nextMs = computeTimelineMsFromPointer(
                        e.clientX,
                        rect.left,
                        rect.width,
                        project.durationMs,
                        10
                      );
                      setPlaying(false);
                      setTimeMs(nextMs);
                      setDraggingPlayhead({ trackLeft: rect.left, trackWidth: rect.width });
                    }}
                  >
                    <span>0ms</span>
                    <span>{Math.round(project.durationMs * 0.25)}ms</span>
                    <span>{Math.round(project.durationMs * 0.5)}ms</span>
                    <span>{Math.round(project.durationMs * 0.75)}ms</span>
                    <span>{project.durationMs}ms</span>
                    <div
                      className="absolute bottom-0 -translate-x-1/2 w-2.5 h-2 bg-rose-500 rounded-t-sm pointer-events-none"
                      style={{
                        left: `${Math.max(0, Math.min(100, (timeMs / Math.max(1, project.durationMs)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Track Rows */}
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800 max-h-56 overflow-y-auto select-none">
                  {project.layers.map((layer) => {
                    const isSel = activeLayer?.id === layer.id;
                    const playheadPct = Math.max(
                      0,
                      Math.min(100, (timeMs / Math.max(1, project.durationMs)) * 100)
                    );
                    const opacityPct = Math.round(
                      (typeof layer.layerOpacity === 'number' ? layer.layerOpacity : 1) * 100
                    );
                    return (
                      <div
                        key={layer.id}
                        className={`grid grid-cols-12 items-center text-xs transition-colors ${
                          isSel
                            ? 'bg-blue-50/70 dark:bg-blue-950/30'
                            : 'hover:bg-white/70 dark:hover:bg-slate-900/60'
                        }`}
                      >
                        <div className="col-span-4 flex items-center gap-1.5 px-2.5 py-2 border-r border-slate-200 dark:border-slate-800 min-w-0">
                          <button
                            type="button"
                            aria-label={layer.hidden ? `Show ${layer.name}` : `Hide ${layer.name}`}
                            onClick={() => updateLayer(layer.id, (l) => ({ ...l, hidden: !l.hidden }))}
                            className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer shrink-0"
                          >
                            {layer.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedLayerId(layer.id)}
                            className="flex-1 min-w-0 flex items-center justify-between gap-1.5 text-left cursor-pointer"
                          >
                            <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                              {layer.name}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                              {layer.shape} · {opacityPct}%
                            </span>
                          </button>
                          {project.layers.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Delete layer ${layer.name}`}
                              onClick={() =>
                                setProject((p) => ({
                                  ...p,
                                  layers: p.layers.filter((l) => l.id !== layer.id),
                                }))
                              }
                              className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {/* Interactive Keyframe Lane */}
                        <div
                          data-testid={`timeline-lane-${layer.id}`}
                          className="col-span-8 relative h-10 px-2 flex items-center cursor-crosshair"
                          onClick={(e) => {
                            if (suppressLaneClickRef.current) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const nextMs = computeTimelineMsFromPointer(
                              e.clientX,
                              rect.left,
                              rect.width,
                              project.durationMs,
                              10
                            );
                            setSelectedLayerId(layer.id);
                            setPlaying(false);
                            setTimeMs(nextMs);
                          }}
                        >
                          {/* Track Bar */}
                          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 relative">
                            <div
                              className="absolute top-0 bottom-0 rounded-full bg-blue-500/35"
                              style={{ left: '0%', width: '100%' }}
                            />
                          </div>
                          {/* Playhead Indicator */}
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-rose-500 pointer-events-none z-10"
                            style={{ left: `${playheadPct}%` }}
                          />
                          {/* Draggable Keyframe Diamonds */}
                          {layer.keyframes.map((kf, kfIdx) => {
                            const pct = Math.max(
                              1,
                              Math.min(99, (kf.timeMs / Math.max(1, project.durationMs)) * 100)
                            );
                            const isDraggingThis =
                              draggingMarker?.layerId === layer.id &&
                              draggingMarker?.kfIdx === kfIdx;
                            return (
                              <div
                                key={kfIdx}
                                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
                                style={{ left: `${pct}%` }}
                              >
                                {isDraggingThis && (
                                  <span className="absolute -top-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-mono text-[10px] font-bold shadow whitespace-nowrap pointer-events-none">
                                    {draggingMarker.currentMs}ms
                                  </span>
                                )}
                                <button
                                  type="button"
                                  data-testid="timeline-marker"
                                  data-layer-id={layer.id}
                                  data-kf-index={kfIdx}
                                  data-time-ms={kf.timeMs}
                                  title={`Drag to move · ${layer.name} @ ${kf.timeMs}ms (x:${kf.x}, y:${kf.y}, op:${Math.round(kf.opacity * 100)}%) · Arrow keys nudge`}
                                  aria-label={`Move keyframe ${kfIdx + 1} on ${layer.name} (${kf.timeMs}ms)`}
                                  onPointerDown={(e) => {
                                    if (e.button !== 0) return;
                                    e.stopPropagation();
                                    const laneEl = e.currentTarget.closest('[data-testid^="timeline-lane-"]') as HTMLElement | null;
                                    const rect = laneEl?.getBoundingClientRect();
                                    setSelectedLayerId(layer.id);
                                    setPlaying(false);
                                    setTimeMs(kf.timeMs);
                                    if (rect && rect.width > 0) {
                                      setDraggingMarker({
                                        layerId: layer.id,
                                        kfIdx,
                                        trackLeft: rect.left,
                                        trackWidth: rect.width,
                                        currentMs: kf.timeMs,
                                        moved: false,
                                      });
                                    }
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedLayerId(layer.id);
                                    setPlaying(false);
                                    setTimeMs(kf.timeMs);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                                    e.preventDefault();
                                    e.stopPropagation();
                                    const step = e.shiftKey ? 100 : 25;
                                    const delta = e.key === 'ArrowRight' ? step : -step;
                                    const nextMs = Math.max(
                                      0,
                                      Math.min(project.durationMs, kf.timeMs + delta)
                                    );
                                    setSelectedLayerId(layer.id);
                                    setPlaying(false);
                                    setTimeMs(nextMs);
                                    updateLayer(layer.id, (l) => ({
                                      ...l,
                                      keyframes: sortLayerKeyframes(
                                        updateKeyframeTimeInLayer(
                                          l.keyframes,
                                          kfIdx,
                                          nextMs,
                                          project.durationMs
                                        )
                                      ),
                                    }));
                                  }}
                                  className={`block w-3.5 h-3.5 rotate-45 border touch-none transition-transform ${
                                    isDraggingThis
                                      ? 'bg-amber-400 border-slate-900 scale-125 cursor-grabbing ring-2 ring-amber-400/50'
                                      : isSel
                                        ? 'bg-blue-600 border-white dark:border-slate-900 cursor-grab hover:scale-125'
                                        : 'bg-slate-500 border-white dark:border-slate-900 cursor-grab hover:scale-125'
                                  }`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selectable Assets Picker for Timeline (Shapes, Text & Media Library — Vector Paths are drawn with the Pen Tool) */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    <span>Add Selectable Asset to Timeline</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: 'shapes' as const, label: 'Shapes & Text' },
                        { id: 'media' as const, label: 'Media Library' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setAssetLibraryTab(t.id)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer whitespace-nowrap shrink-0 ${
                          assetLibraryTab === t.id
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {assetLibraryTab === 'shapes' && (
                  <div className="flex flex-wrap gap-2">
                    {(['rect', 'circle', 'polygon', 'text'] as const).map((shape) => (
                      <button
                        key={shape}
                        type="button"
                        onClick={() => addLayer(shape)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-blue-500 capitalize cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 text-blue-600" />
                        <span>{shape}</span>
                      </button>
                    ))}
                  </div>
                )}

                {assetLibraryTab === 'media' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto pr-1">
                    {state.media
                      .filter((m) => m.kind === 'image' || m.kind === 'animated' || m.kind === 'vector')
                      .slice(0, 8)
                      .map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => addLayer('image', { mediaItem: m })}
                          className="flex items-center gap-2 p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-blue-500 text-left cursor-pointer"
                        >
                          <img
                            src={m.url}
                            alt={m.title}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded object-cover shrink-0 border border-slate-200 dark:border-slate-800"
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-medium text-slate-800 dark:text-slate-100 truncate">
                              {m.title}
                            </div>
                            <div className="text-[10px] text-slate-400">Insert image</div>
                          </div>
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>

            {showCode && (
              <div className="bg-slate-950 text-slate-100 rounded-xl p-4 border border-slate-800">
                <div className="text-xs font-mono text-slate-400 mb-2">
                  Pure HTML5 SVG + CSS Keyframes Output (Transparency, Draw Path &amp; Raster Filters included)
                </div>
                <pre className="text-[11px] font-mono overflow-x-auto max-h-48 whitespace-pre-wrap">
                  {staticExportSnippet}
                </pre>
              </div>
            )}
          </div>

          {/* Right Inspector Panel: Transform/Transparency, Path/Draw Path, Raster Effects, Keyframes */}
          <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 h-fit">
            {activeLayer ? (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label="Selected layer name"
                      value={activeLayer.name}
                      onChange={(e) => updateLayer(activeLayer.id, (l) => ({ ...l, name: e.target.value }))}
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                    <span className="text-[11px] font-mono uppercase text-slate-500 shrink-0">
                      {activeLayer.shape}
                    </span>
                  </div>

                  {/* Inspector Section Tabs */}
                  <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-medium">
                    {(
                      [
                        { id: 'transform' as const, label: 'Style', Icon: Sliders },
                        { id: 'path' as const, label: 'Path', Icon: PenTool },
                        { id: 'raster' as const, label: 'Raster', Icon: Sparkles },
                        { id: 'keyframes' as const, label: 'Keys', Icon: ImageIcon },
                        { id: 'animista' as const, label: 'Animista', Icon: Sparkles },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setInspectorTab(tab.id)}
                        className={`py-1.5 px-1 rounded-md text-center cursor-pointer transition-colors whitespace-nowrap ${
                          inspectorTab === tab.id
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* TAB 1: Style & Transparency */}
                {inspectorTab === 'transform' && (
                  <div className="space-y-3 text-xs">
                    <label className="block space-y-1">
                      <span className="flex justify-between font-medium text-slate-700 dark:text-slate-200">
                        <span>Layer Transparency (Opacity)</span>
                        <span className="font-mono tabular-nums">
                          {Math.round((activeLayer.layerOpacity ?? 1) * 100)}%
                        </span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round((activeLayer.layerOpacity ?? 1) * 100)}
                        onChange={(e) =>
                          updateLayer(activeLayer.id, (l) => ({
                            ...l,
                            layerOpacity: Number(e.target.value) / 100,
                          }))
                        }
                        className="verselio-range w-full cursor-pointer"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-slate-500">Blend Mode</span>
                        <select
                          value={activeLayer.blendMode || 'normal'}
                          onChange={(e) =>
                            updateLayer(activeLayer.id, (l) => ({
                              ...l,
                              blendMode: e.target.value as AnimLayer['blendMode'],
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="normal">Normal</option>
                          <option value="multiply">Multiply</option>
                          <option value="screen">Screen</option>
                          <option value="overlay">Overlay</option>
                          <option value="lighten">Lighten</option>
                          <option value="darken">Darken</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-500">Duration (ms)</span>
                        <input
                          type="number"
                          min={500}
                          max={12000}
                          step={200}
                          value={project.durationMs}
                          onChange={(e) =>
                            setProject((p) => ({
                              ...p,
                              durationMs: Math.max(500, Number(e.target.value)),
                            }))
                          }
                          className="w-full px-2 py-1.5 font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-slate-500">Fill Color</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={activeLayer.fill.startsWith('#') ? activeLayer.fill : '#3b82f6'}
                            onChange={(e) => updateLayer(activeLayer.id, (l) => ({ ...l, fill: e.target.value }))}
                            className="w-8 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() => updateLayer(activeLayer.id, (l) => ({ ...l, fill: 'none' }))}
                            className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            None
                          </button>
                        </div>
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-500">Stroke Color</span>
                        <input
                          type="color"
                          value={activeLayer.stroke.startsWith('#') ? activeLayer.stroke : '#93c5fd'}
                          onChange={(e) => updateLayer(activeLayer.id, (l) => ({ ...l, stroke: e.target.value }))}
                          className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-slate-500">Width (px)</span>
                        <input
                          type="number"
                          min={16}
                          max={480}
                          value={activeLayer.width}
                          onChange={(e) =>
                            updateLayer(activeLayer.id, (l) => ({
                              ...l,
                              width: Math.max(16, Number(e.target.value)),
                            }))
                          }
                          className="w-full px-2 py-1 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-500">Height (px)</span>
                        <input
                          type="number"
                          min={16}
                          max={320}
                          value={activeLayer.height}
                          onChange={(e) =>
                            updateLayer(activeLayer.id, (l) => ({
                              ...l,
                              height: Math.max(16, Number(e.target.value)),
                            }))
                          }
                          className="w-full px-2 py-1 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                    </div>

                    {activeLayer.shape === 'text' && (
                      <label className="block space-y-1">
                        <span className="text-slate-500">Text Content</span>
                        <input
                          type="text"
                          value={activeLayer.text || ''}
                          onChange={(e) => updateLayer(activeLayer.id, (l) => ({ ...l, text: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                    )}
                  </div>
                )}

                {/* TAB 2: Vector Path Tool, Animation Motion Path & Draw Path */}
                {inspectorTab === 'path' && (() => {
                  const dp = normalizeAnimDrawPath(activeLayer.drawPath);
                  const selectableMotionPaths = vectorPathLayers.filter((p) => p.id !== activeLayer.id);
                  return (
                    <div className="space-y-3 text-xs">
                      {/* Animation Motion Path Binding (available for every layer) */}
                      <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                            <Route className="w-3.5 h-3.5 text-amber-500" />
                            <span>Animation Motion Path</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => startPenDrawing(activeLayer.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium cursor-pointer"
                          >
                            <PenTool className="w-3 h-3" />
                            <span>Draw Motion Path</span>
                          </button>
                        </div>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-slate-500">Follow Drawn Vector Path</span>
                          <select
                            aria-label="Follow Drawn Vector Path"
                            value={activeLayer.motionPathLayerId || ''}
                            onChange={(e) =>
                              updateLayer(activeLayer.id, (l) => ({
                                ...l,
                                motionPathLayerId: e.target.value || undefined,
                                motionPathAutoOrient: l.motionPathAutoOrient ?? true,
                              }))
                            }
                            className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="">None (Use Keyframe X/Y)</option>
                            {selectableMotionPaths.map((mp) => (
                              <option key={mp.id} value={mp.id}>
                                {mp.name} ({mp.pathPoints?.length || 0} pts)
                              </option>
                            ))}
                          </select>
                        </label>
                        {activeLayer.motionPathLayerId && (
                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={activeLayer.motionPathAutoOrient !== false}
                                onChange={(e) =>
                                  updateLayer(activeLayer.id, (l) => ({
                                    ...l,
                                    motionPathAutoOrient: e.target.checked,
                                  }))
                                }
                              />
                              <span>Auto-orient along curve</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(activeLayer.motionPathReverse)}
                                onChange={(e) =>
                                  updateLayer(activeLayer.id, (l) => ({
                                    ...l,
                                    motionPathReverse: e.target.checked,
                                  }))
                                }
                              />
                              <span>Reverse direction</span>
                            </label>
                          </div>
                        )}
                      </div>

                      {/* Vector Path Geometry Controls (when editing a drawn path layer) */}
                      {activeLayer.shape === 'path' ? (
                        <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-800 dark:text-slate-100">
                              Drawn Path ({activeLayer.pathPoints?.length || 0} nodes)
                            </span>
                            <button
                              type="button"
                              onClick={() => startPenDrawing(null)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] hover:border-blue-500 cursor-pointer"
                            >
                              <PenTool className="w-3 h-3" />
                              <span>Draw New Path</span>
                            </button>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            Drag any blue node directly on the canvas to reshape this vector path.
                          </p>
                          <div className="flex flex-wrap gap-3">
                            <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(activeLayer.pathClosed)}
                                onChange={(e) =>
                                  updateLayer(activeLayer.id, (l) => {
                                    const closed = e.target.checked;
                                    return {
                                      ...l,
                                      pathClosed: closed,
                                      pathData: l.pathPoints?.length
                                        ? buildVectorPathFromPoints(l.pathPoints, closed, l.pathSmooth !== false)
                                        : l.pathData,
                                    };
                                  })
                                }
                              />
                              <span>Closed Shape</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={activeLayer.pathSmooth !== false}
                                onChange={(e) =>
                                  updateLayer(activeLayer.id, (l) => {
                                    const smooth = e.target.checked;
                                    return {
                                      ...l,
                                      pathSmooth: smooth,
                                      pathData: l.pathPoints?.length
                                        ? buildVectorPathFromPoints(l.pathPoints, Boolean(l.pathClosed), smooth)
                                        : l.pathData,
                                    };
                                  })
                                }
                              />
                              <span>Smooth Bézier</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(activeLayer.isMotionGuideOnly)}
                                onChange={(e) =>
                                  updateLayer(activeLayer.id, (l) => ({
                                    ...l,
                                    isMotionGuideOnly: e.target.checked,
                                  }))
                                }
                              />
                              <span>Motion Guide Only (hide in export)</span>
                            </label>
                          </div>
                          <label className="block space-y-1">
                            <span className="text-[11px] text-slate-500">SVG Path Data (d)</span>
                            <textarea
                              rows={2}
                              value={activeLayer.pathData || ''}
                              onChange={(e) =>
                                updateLayer(activeLayer.id, (l) => ({ ...l, pathData: e.target.value }))
                              }
                              className="w-full px-2 py-1.5 font-mono text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                            />
                          </label>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between gap-2">
                          <span>Use the Vector Path Pen tool to draw custom shapes or motion trajectories.</span>
                          <button
                            type="button"
                            onClick={() => startPenDrawing(null)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-900 dark:bg-blue-600 text-white font-medium shrink-0 cursor-pointer"
                          >
                            <PenTool className="w-3 h-3" />
                            <span>Open Pen Tool</span>
                          </button>
                        </div>
                      )}

                      {/* Draw Path Stroke Animation */}
                      <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2.5">
                        <label className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
                          <span>Draw Path Stroke Animation</span>
                          <input
                            type="checkbox"
                            checked={dp.enabled}
                            onChange={(e) =>
                              updateLayer(activeLayer.id, (l) => ({
                                ...l,
                                drawPath: normalizeAnimDrawPath({ ...dp, enabled: e.target.checked }),
                              }))
                            }
                          />
                        </label>
                        {dp.enabled && (
                          <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                            <div className="grid grid-cols-2 gap-2">
                              <label className="space-y-0.5">
                                <span className="text-[11px] text-slate-500">Draw Mode</span>
                                <select
                                  value={dp.mode}
                                  onChange={(e) =>
                                    updateLayer(activeLayer.id, (l) => ({
                                      ...l,
                                      drawPath: normalizeAnimDrawPath({
                                        ...dp,
                                        mode: e.target.value as 'draw-in' | 'draw-loop' | 'reverse',
                                      }),
                                    }))
                                  }
                                  className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                >
                                  <option value="draw-loop">Draw &amp; Loop</option>
                                  <option value="draw-in">Draw In</option>
                                  <option value="reverse">Reverse Erase</option>
                                </select>
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-[11px] text-slate-500">Line Cap</span>
                                <select
                                  value={dp.lineCap}
                                  onChange={(e) =>
                                    updateLayer(activeLayer.id, (l) => ({
                                      ...l,
                                      drawPath: normalizeAnimDrawPath({
                                        ...dp,
                                        lineCap: e.target.value as 'round' | 'square' | 'butt',
                                      }),
                                    }))
                                  }
                                  className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                >
                                  <option value="round">Round</option>
                                  <option value="square">Square</option>
                                  <option value="butt">Flat</option>
                                </select>
                              </label>
                            </div>
                            <label className="block space-y-0.5">
                              <span className="flex justify-between text-[11px] text-slate-500">
                                <span>Stroke Width</span>
                                <span className="font-mono tabular-nums">{dp.strokeWidth}px</span>
                              </span>
                              <input
                                type="range"
                                min={1}
                                max={12}
                                step={0.5}
                                value={dp.strokeWidth}
                                onChange={(e) =>
                                  updateLayer(activeLayer.id, (l) => ({
                                    ...l,
                                    drawPath: normalizeAnimDrawPath({
                                      ...dp,
                                      strokeWidth: Number(e.target.value),
                                    }),
                                  }))
                                }
                                className="verselio-range w-full cursor-pointer"
                              />
                            </label>
                            <label className="block space-y-0.5">
                              <span className="flex justify-between text-[11px] text-slate-500">
                                <span>Dash Length</span>
                                <span className="font-mono tabular-nums">{dp.dashLength}</span>
                              </span>
                              <input
                                type="range"
                                min={140}
                                max={1400}
                                step={20}
                                value={dp.dashLength}
                                onChange={(e) =>
                                  updateLayer(activeLayer.id, (l) => ({
                                    ...l,
                                    drawPath: normalizeAnimDrawPath({
                                      ...dp,
                                      dashLength: Number(e.target.value),
                                    }),
                                  }))
                                }
                                className="verselio-range w-full cursor-pointer"
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* TAB 3: Raster Effects */}
                {inspectorTab === 'raster' && (() => {
                  const r = normalizeAnimRasterEffects(activeLayer.rasterEffects);
                  return (
                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          Raster Filters &amp; Glow
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateLayer(activeLayer.id, (l) => ({
                              ...l,
                              rasterEffects: normalizeAnimRasterEffects(),
                            }))
                          }
                          className="text-[11px] text-blue-600 hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      </div>

                      {(
                        [
                          { key: 'blurPx' as const, label: 'Gaussian Blur', min: 0, max: 14, unit: 'px' },
                          { key: 'glowPx' as const, label: 'Neon Glow', min: 0, max: 24, unit: 'px' },
                          { key: 'dropShadowBlur' as const, label: 'Shadow Blur', min: 0, max: 24, unit: 'px' },
                          { key: 'dropShadowY' as const, label: 'Shadow Offset Y', min: -16, max: 16, unit: 'px' },
                          { key: 'brightness' as const, label: 'Brightness', min: 50, max: 180, unit: '%' },
                          { key: 'contrast' as const, label: 'Contrast', min: 50, max: 180, unit: '%' },
                          { key: 'saturate' as const, label: 'Saturation', min: 0, max: 220, unit: '%' },
                          { key: 'hueRotateDeg' as const, label: 'Hue Rotate', min: 0, max: 360, unit: '°' },
                        ] as const
                      ).map((ctrl) => (
                        <label key={ctrl.key} className="block space-y-0.5">
                          <span className="flex justify-between text-[11px] text-slate-500">
                            <span>{ctrl.label}</span>
                            <span className="font-mono tabular-nums">
                              {r[ctrl.key]}
                              {ctrl.unit}
                            </span>
                          </span>
                          <input
                            type="range"
                            min={ctrl.min}
                            max={ctrl.max}
                            value={r[ctrl.key]}
                            onChange={(e) => updateRasterEffect(ctrl.key, Number(e.target.value))}
                            className="verselio-range w-full cursor-pointer"
                          />
                        </label>
                      ))}

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <label className="space-y-1">
                          <span className="text-[11px] text-slate-500">Glow Color</span>
                          <input
                            type="color"
                            value={r.glowColor}
                            onChange={(e) => updateRasterEffect('glowColor', e.target.value)}
                            className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] text-slate-500">Shadow Color</span>
                          <input
                            type="color"
                            value={r.dropShadowColor}
                            onChange={(e) => updateRasterEffect('dropShadowColor', e.target.value)}
                            className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })()}

                {/* TAB 4: Keyframes Table (with X, Y, Rotation, Scale & Opacity) */}
                {inspectorTab === 'keyframes' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Keyframes ({activeLayer.keyframes.length})
                      </span>
                      <button
                        type="button"
                        onClick={addKeyframeAtCurrentTime}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add @ {Math.round(timeMs)}ms</span>
                      </button>
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {activeLayer.keyframes.map((kf, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between font-mono text-[11px] text-slate-500 tabular-nums">
                            <span>t = {kf.timeMs}ms</span>
                            <span>op {Math.round(kf.opacity * 100)}%</span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            <input
                              type="number"
                              aria-label={`Keyframe ${idx + 1} X`}
                              value={kf.x}
                              onChange={(e) =>
                                updateLayer(activeLayer.id, (l) => ({
                                  ...l,
                                  keyframes: l.keyframes.map((k, i) =>
                                    i === idx ? { ...k, x: Number(e.target.value) } : k
                                  ),
                                }))
                              }
                              className="px-1.5 py-1 font-mono text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              placeholder="X"
                            />
                            <input
                              type="number"
                              aria-label={`Keyframe ${idx + 1} Y`}
                              value={kf.y}
                              onChange={(e) =>
                                updateLayer(activeLayer.id, (l) => ({
                                  ...l,
                                  keyframes: l.keyframes.map((k, i) =>
                                    i === idx ? { ...k, y: Number(e.target.value) } : k
                                  ),
                                }))
                              }
                              className="px-1.5 py-1 font-mono text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              placeholder="Y"
                            />
                            <input
                              type="number"
                              aria-label={`Keyframe ${idx + 1} Rotation`}
                              value={kf.rotation}
                              onChange={(e) =>
                                updateLayer(activeLayer.id, (l) => ({
                                  ...l,
                                  keyframes: l.keyframes.map((k, i) =>
                                    i === idx ? { ...k, rotation: Number(e.target.value) } : k
                                  ),
                                }))
                              }
                              className="px-1.5 py-1 font-mono text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              placeholder="Rot"
                            />
                            <input
                              type="number"
                              aria-label={`Keyframe ${idx + 1} Opacity`}
                              min={0}
                              max={1}
                              step={0.1}
                              value={kf.opacity}
                              onChange={(e) =>
                                updateLayer(activeLayer.id, (l) => ({
                                  ...l,
                                  keyframes: l.keyframes.map((k, i) =>
                                    i === idx
                                      ? { ...k, opacity: Math.max(0, Math.min(1, Number(e.target.value))) }
                                      : k
                                  ),
                                }))
                              }
                              className="px-1.5 py-1 font-mono text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              placeholder="Op"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 5: Animista CSS Motion Presets (Swirl-In-Bottom-Bck, Tilt, Roll, Slit, Puff, Text Focus) */}
                {inspectorTab === 'animista' && (() => {
                  const cfg = activeLayer.animista;
                  const activePreset = getAnimistaPresetById(cfg?.presetId || 'swirl-in-bottom-bck') || ANIMISTA_PRESETS[0];
                  const durMs = cfg?.durationMs ?? activePreset.defaultDurationMs;
                  const delayMs = cfg?.delayMs ?? 0;
                  const easing = cfg?.easing || activePreset.defaultEasing;
                  const iterationCount = cfg?.iterationCount || '1';
                  const direction = cfg?.direction || 'normal';
                  const fillMode = cfg?.fillMode || 'both';
                  const cssCode = buildAnimistaCssRule({
                    presetId: activePreset.id,
                    durationMs: durMs,
                    delayMs,
                    easing,
                    iterations:
                      iterationCount === 'infinite' ? 'infinite' : iterationCount === '2' ? '2' : '1',
                    direction: direction === 'alternate-reverse' ? 'alternate' : direction,
                    selector: '.vsl-animista-demo',
                  });

                  const applyAnimista = (
                    patch: Partial<NonNullable<AnimLayer['animista']>>
                  ) => {
                    updateLayer(activeLayer.id, (l) => ({
                      ...l,
                      animista: {
                        presetId: activePreset.id,
                        durationMs: durMs,
                        delayMs,
                        easing,
                        iterationCount,
                        direction,
                        fillMode,
                        ...l.animista,
                        ...patch,
                      },
                    }));
                    setAnimistaReplayKey((k) => k + 1);
                  };

                  return (
                    <div className="space-y-3 text-xs" data-testid="animator-animista-panel">
                      <style>{cssCode}</style>

                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          Animista Presets ({ANIMISTA_PRESETS.length})
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAnimistaReplayKey((k) => k + 1)}
                            className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium cursor-pointer"
                          >
                            Replay
                          </button>
                          {cfg && (
                            <button
                              type="button"
                              onClick={() =>
                                updateLayer(activeLayer.id, (l) => ({ ...l, animista: undefined }))
                              }
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 hover:text-red-500 cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Live Animista Stage Preview */}
                      <div className="h-24 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 flex items-center justify-center overflow-hidden">
                        <div
                          key={`${activePreset.id}-${animistaReplayKey}`}
                          className="vsl-animista-demo px-4 py-2 rounded-lg text-xs font-bold text-white shadow-md"
                          style={{
                            background: activeLayer.fill || '#2563eb',
                          }}
                        >
                          {activeLayer.name} · {activePreset.id}
                        </div>
                      </div>

                      {/* Category Tabs */}
                      <div className="flex flex-wrap gap-1">
                        {ANIMISTA_CATEGORIES.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setAnimistaCategory(cat)}
                            className={`px-2 py-1 rounded text-[10px] font-medium border cursor-pointer ${
                              animistaCategory === cat
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>

                      {/* Presets Grid */}
                      <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                        {ANIMISTA_PRESETS.filter((p) => p.category === animistaCategory).map((p) => {
                          const selected = cfg?.presetId === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() =>
                                applyAnimista({
                                  presetId: p.id,
                                  durationMs: p.defaultDurationMs,
                                  easing: p.defaultEasing,
                                })
                              }
                              className={`px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                                selected
                                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                              }`}
                            >
                              <div className="text-[11px] truncate">{p.name}</div>
                              <div className="text-[9px] font-mono opacity-60 truncate">{p.id}</div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Timing & Easing Controls */}
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                        <label className="text-[11px] text-slate-500">
                          Duration ({durMs}ms)
                          <input
                            type="range"
                            min={150}
                            max={3000}
                            step={50}
                            value={durMs}
                            onChange={(e) => applyAnimista({ durationMs: Number(e.target.value) })}
                            className="w-full mt-1 accent-blue-600"
                          />
                        </label>
                        <label className="text-[11px] text-slate-500">
                          Delay ({delayMs}ms)
                          <input
                            type="range"
                            min={0}
                            max={2000}
                            step={50}
                            value={delayMs}
                            onChange={(e) => applyAnimista({ delayMs: Number(e.target.value) })}
                            className="w-full mt-1 accent-blue-600"
                          />
                        </label>
                        <label className="text-[11px] text-slate-500">
                          Iterations
                          <select
                            value={iterationCount}
                            onChange={(e) =>
                              applyAnimista({
                                iterationCount: e.target.value as '1' | '2' | '3' | 'infinite',
                              })
                            }
                            className="mt-1 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-[11px]"
                          >
                            <option value="1">Once (1)</option>
                            <option value="2">Twice (2)</option>
                            <option value="3">Three times (3)</option>
                            <option value="infinite">Loop (infinite)</option>
                          </select>
                        </label>
                        <label className="text-[11px] text-slate-500">
                          Direction
                          <select
                            value={direction}
                            onChange={(e) =>
                              applyAnimista({
                                direction: e.target.value as
                                  | 'normal'
                                  | 'reverse'
                                  | 'alternate'
                                  | 'alternate-reverse',
                              })
                            }
                            className="mt-1 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-[11px]"
                          >
                            <option value="normal">Normal</option>
                            <option value="reverse">Reverse</option>
                            <option value="alternate">Alternate</option>
                            <option value="alternate-reverse">Alternate Reverse</option>
                          </select>
                        </label>
                      </div>

                      <div className="p-2 rounded bg-slate-900 text-slate-200 font-mono text-[10px] overflow-x-auto whitespace-pre-wrap">
                        {cssCode}
                      </div>
                    </div>
                  );
                })()}
              </>
            ) : (
              <div className="text-xs text-slate-500 py-8 text-center">
                Select or add an asset on the timeline to inspect properties.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
