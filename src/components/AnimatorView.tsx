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
} from 'lucide-react';
import { api } from '../api/client';
import type {
  AnimationProject,
  AnimKeyframe,
  AnimLayer,
  CmsStateBundle,
  ScrollEffectsConfig,
  ScrollEffectType,
} from '../types/cms';
import { renderAnimationToStaticSvg } from '../utils/content';
import {
  buildScrollEffectsCss,
  getScrollEasingCss,
  normalizeScrollEffects,
} from '../utils/effects';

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

  const activeLayer = project.layers.find((l) => l.id === selectedLayerId) || project.layers[0];

  const updateLayer = (id: string, mutator: (l: AnimLayer) => AnimLayer) => {
    setProject((p) => ({
      ...p,
      layers: p.layers.map((l) => (l.id === id ? mutator(l) : l)),
    }));
  };

  const addLayer = (shape: AnimLayer['shape']) => {
    const newLayer: AnimLayer = {
      id: `layer-${Date.now()}`,
      name: `${shape.charAt(0).toUpperCase() + shape.slice(1)} Layer`,
      shape,
      fill: '#3b82f6',
      stroke: '#93c5fd',
      width: shape === 'text' ? 180 : 72,
      height: shape === 'text' ? 32 : 72,
      text: shape === 'text' ? 'Verselio' : undefined,
      keyframes: [
        { timeMs: 0, x: 80, y: 100, scale: 1, rotation: 0, opacity: 1 },
        { timeMs: Math.round(project.durationMs / 2), x: 260, y: 100, scale: 1.15, rotation: 45, opacity: 1 },
        { timeMs: project.durationMs, x: 80, y: 100, scale: 1, rotation: 0, opacity: 1 },
      ],
    };
    setProject((p) => ({ ...p, layers: [...p.layers, newLayer] }));
    setSelectedLayerId(newLayer.id);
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
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Animator &amp; Scroll Effects Studio
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Vector keyframe animations and hardware-accelerated HTML5 scroll reveals, parallax &amp; reading progress
          </p>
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
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Stage + Timeline */}
          <div className="xl:col-span-2 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <input
                  type="text"
                  aria-label="Animation project name"
                  value={project.name}
                  onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
                  className="px-3 py-1.5 text-sm font-display font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <div className="text-xs text-slate-500">
                  Hover stage to accelerate · Click stage to reverse state
                </div>
              </div>

              {/* Interactive SVG Canvas */}
              <div
                data-testid="animator-stage"
                onMouseEnter={() => setSpeedMult(1.6)}
                onMouseLeave={() => setSpeedMult(1)}
                onClick={() => setReverse((r) => !r)}
                className="w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 cursor-pointer select-none"
              >
                <svg
                  viewBox={`0 0 ${project.width} ${project.height}`}
                  className="w-full h-64 sm:h-72 block"
                  style={{ background: project.background }}
                >
                  {project.layers.map((layer) => {
                    const pose = interpolateKeyframes(layer.keyframes, timeMs);
                    const transform = `translate(${pose.x}, ${pose.y}) rotate(${pose.rotation}, ${layer.width / 2}, ${layer.height / 2}) scale(${pose.scale})`;
                    return (
                      <g key={layer.id} transform={transform} opacity={pose.opacity}>
                        {layer.shape === 'circle' && (
                          <circle
                            cx={layer.width / 2}
                            cy={layer.height / 2}
                            r={Math.min(layer.width, layer.height) / 2}
                            fill={layer.fill}
                            stroke={layer.stroke}
                            strokeWidth={2}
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
                            strokeWidth={2}
                          />
                        )}
                        {layer.shape === 'polygon' && (
                          <polygon
                            points={`${layer.width / 2},0 ${layer.width},${layer.height} 0,${layer.height}`}
                            fill={layer.fill}
                            stroke={layer.stroke}
                            strokeWidth={2}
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
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Playback & Scrubber Bar */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label={playing ? 'Pause animation' : 'Play animation'}
                  onClick={() => setPlaying((p) => !p)}
                  className="p-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white cursor-pointer"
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
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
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
                  className="verselio-range flex-1 cursor-pointer"
                />
                <span className="font-mono text-xs tabular-nums text-slate-500 shrink-0">
                  {Math.round(timeMs)} / {project.durationMs} ms
                </span>
              </div>
            </div>

            {showCode && (
              <div className="bg-slate-950 text-slate-100 rounded-xl p-4 border border-slate-800">
                <div className="text-xs font-mono text-slate-400 mb-2">
                  Pure HTML5 SVG + CSS Keyframes Output (Zero JavaScript runtime)
                </div>
                <pre className="text-[11px] font-mono overflow-x-auto max-h-48 whitespace-pre-wrap">
                  {staticExportSnippet}
                </pre>
              </div>
            )}
          </div>

          {/* Layers & Keyframe Inspector */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 h-fit">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Layers ({project.layers.length})
              </h2>
              <div className="flex items-center gap-1 flex-wrap">
                {(['rect', 'circle', 'polygon', 'text'] as const).map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => addLayer(shape)}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 capitalize cursor-pointer"
                  >
                    +{shape}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              {project.layers.map((layer) => (
                <div
                  key={layer.id}
                  className={`px-3 py-2 rounded-lg border flex items-center justify-between text-xs ${
                    activeLayer?.id === layer.id
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 font-medium'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedLayerId(layer.id)}
                    className="text-left flex-1 truncate cursor-pointer"
                  >
                    {layer.name} ({layer.keyframes.length} kf)
                  </button>
                  {project.layers.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Delete layer ${layer.name}`}
                      onClick={() =>
                        setProject((p) => ({ ...p, layers: p.layers.filter((l) => l.id !== layer.id) }))
                      }
                      className="text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {activeLayer && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    Keyframes · {activeLayer.name}
                  </span>
                  <button
                    type="button"
                    onClick={addKeyframeAtCurrentTime}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Keyframe</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-slate-500">
                    Fill Color
                    <input
                      type="color"
                      value={activeLayer.fill}
                      onChange={(e) => updateLayer(activeLayer.id, (l) => ({ ...l, fill: e.target.value }))}
                      className="mt-1 w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    />
                  </label>
                  <label className="text-xs text-slate-500">
                    Duration (ms)
                    <input
                      type="number"
                      min={500}
                      max={10000}
                      step={200}
                      value={project.durationMs}
                      onChange={(e) =>
                        setProject((p) => ({ ...p, durationMs: Math.max(500, Number(e.target.value)) }))
                      }
                      className="mt-1 w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {activeLayer.keyframes.map((kf, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px] text-slate-500">
                        <span>t = {kf.timeMs}ms</span>
                        <span>rot {kf.rotation}°</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="number"
                          aria-label={`Keyframe ${idx + 1} X`}
                          value={kf.x}
                          onChange={(e) =>
                            updateLayer(activeLayer.id, (l) => ({
                              ...l,
                              keyframes: l.keyframes.map((k, i) => (i === idx ? { ...k, x: Number(e.target.value) } : k)),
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
                              keyframes: l.keyframes.map((k, i) => (i === idx ? { ...k, y: Number(e.target.value) } : k)),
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
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
