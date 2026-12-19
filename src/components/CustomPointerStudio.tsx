import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Hand,
  Layers,
  MousePointer2,
  Power,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  Wand2,
} from 'lucide-react';
import { api } from '../api/client';
import type {
  CmsStateBundle,
  CustomPointerBlendMode,
  CustomPointerConfig,
  CustomPointerParticleColorMode,
  CustomPointerParticleEffect,
  CustomPointerParticleTrigger,
  CustomPointerShape,
  CustomPointerTouchMode,
  CustomPointerTrailColorMode,
  CustomPointerTrailFadeCurve,
  CustomPointerTrailShapeMode,
} from '../types/cms';
import {
  CUSTOM_POINTER_PARTICLE_EFFECTS,
  CUSTOM_POINTER_PRESETS,
  CUSTOM_POINTER_SHAPES,
  DEFAULT_CUSTOM_POINTER_CONFIG,
  type ParticleEffectCategory,
  buildPointerSvgInner,
  computeTrailItemOpacity,
  hexToRgba,
  normalizeCustomPointerConfig,
} from '../utils/customPointer';
import {
  CustomPointerOverlay,
  type CustomPointerOverlayHandle,
} from './CustomPointerOverlay';

interface CustomPointerStudioProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

type StudioTab = 'pointer' | 'trail' | 'particles' | 'touchscreen';

const PARTICLE_CATEGORIES: Array<'All' | ParticleEffectCategory> = [
  'All',
  'Celestial',
  'Nature',
  'Energy',
  'Geometric',
  'Playful',
];

export const CustomPointerStudio: React.FC<CustomPointerStudioProps> = ({
  state,
  onStateChange,
}) => {
  const [draft, setDraft] = useState<CustomPointerConfig>(() =>
    normalizeCustomPointerConfig(state.siteSettings.customPointer)
  );
  const [activeTab, setActiveTab] = useState<StudioTab>('pointer');
  const [particleCategory, setParticleCategory] = useState<'All' | ParticleEffectCategory>('All');
  const [stageTheme, setStageTheme] = useState<'light' | 'dark'>('dark');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const overlayHandleRef = useRef<CustomPointerOverlayHandle | null>(null);

  useEffect(() => {
    setDraft(normalizeCustomPointerConfig(state.siteSettings.customPointer));
  }, [state.siteSettings.customPointer]);

  const savedNormalized = useMemo(
    () => normalizeCustomPointerConfig(state.siteSettings.customPointer),
    [state.siteSettings.customPointer]
  );
  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedNormalized),
    [draft, savedNormalized]
  );

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3200);
  };

  const patchRoot = (patch: Partial<CustomPointerConfig>) => {
    setDraft((prev) => normalizeCustomPointerConfig({ ...prev, ...patch }));
  };

  const patchTrail = (patch: Partial<CustomPointerConfig['trail']>) => {
    setDraft((prev) =>
      normalizeCustomPointerConfig({
        ...prev,
        trail: { ...prev.trail, ...patch },
      })
    );
  };

  const patchParticles = (patch: Partial<CustomPointerConfig['particles']>) => {
    setDraft((prev) =>
      normalizeCustomPointerConfig({
        ...prev,
        particles: { ...prev.particles, ...patch },
      })
    );
  };

  const patchTouch = (patch: Partial<CustomPointerConfig['touchscreen']>) => {
    setDraft((prev) =>
      normalizeCustomPointerConfig({
        ...prev,
        touchscreen: { ...prev.touchscreen, ...patch },
      })
    );
  };

  const applyPreset = (presetId: string) => {
    const preset = CUSTOM_POINTER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setDraft((prev) =>
      normalizeCustomPointerConfig({
        ...prev,
        ...preset.config,
        enabled: true,
        trail: { ...prev.trail, ...(preset.config.trail || {}) },
        particles: { ...prev.particles, ...(preset.config.particles || {}) },
        touchscreen: { ...prev.touchscreen, ...(preset.config.touchscreen || {}) },
      })
    );
    setTimeout(() => overlayHandleRef.current?.triggerBurst(), 40);
  };

  const saveConfig = async (override?: CustomPointerConfig) => {
    setSaving(true);
    try {
      const normalized = normalizeCustomPointerConfig(override || draft);
      const res = await api.saveCollection('siteSettings', {
        ...state.siteSettings,
        customPointer: normalized,
      });
      onStateChange(res.state);
      setDraft(normalized);
      flash(
        normalized.enabled
          ? 'Global Custom Pointer saved and compiled into the CMS static render.'
          : 'Custom Pointer disabled — CSS & JS stripped from static CMS output.'
      );
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = () => {
    setDraft(
      normalizeCustomPointerConfig({
        ...DEFAULT_CUSTOM_POINTER_CONFIG,
        enabled: draft.enabled,
      })
    );
    flash('Reset pointer settings to defaults. Click Save to publish.');
  };

  const filteredParticles = useMemo(() => {
    if (particleCategory === 'All') return CUSTOM_POINTER_PARTICLE_EFFECTS;
    return CUSTOM_POINTER_PARTICLE_EFFECTS.filter((p) => p.category === particleCategory);
  }, [particleCategory]);

  const activeParticleMeta = CUSTOM_POINTER_PARTICLE_EFFECTS.find(
    (e) => e.id === draft.particles.effect
  );
  const activeShapeMeta = CUSTOM_POINTER_SHAPES.find((s) => s.id === draft.shape);

  const previewFill = hexToRgba(draft.fillColor, draft.fillOpacity);
  const previewStroke = hexToRgba(draft.strokeColor, draft.strokeOpacity);

  return (
    <div className="space-y-6">
      {/* Header & Master Enable/Disable Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Global Custom Pointer
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Design a site-wide transparent cursor, variable-opacity trail, 20 particle effects, and optional touchscreen ripples — compatible with every CMS block.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="custom-pointer-master-toggle"
            role="switch"
            aria-checked={draft.enabled}
            onClick={() => patchRoot({ enabled: !draft.enabled })}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              draft.enabled
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{draft.enabled ? 'Pointer Enabled' : 'Pointer Disabled'}</span>
          </button>

          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            data-testid="custom-pointer-save-btn"
            disabled={saving}
            onClick={() => void saveConfig()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : isDirty ? 'Save & Rebuild Site' : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Disabled Notice Banner with Quick Enable */}
      {!draft.enabled && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Custom Pointer is currently disabled for your published site
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              While disabled, zero pointer CSS or JavaScript is emitted into your final CMS export. You can still test all shapes, trails, and 20 particle effects live in the stage below before turning it on.
            </p>
          </div>
          <button
            type="button"
            onClick={() => patchRoot({ enabled: true })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Power className="w-3.5 h-3.5" />
            <span>Enable Global Pointer</span>
          </button>
        </div>
      )}

      {/* Curated Starter Presets */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Quick Pointer Presets
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click any preset to load &amp; preview immediately
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
          {CUSTOM_POINTER_PRESETS.map((preset) => {
            const shape = (preset.config.shape || 'arrow') as CustomPointerShape;
            const fill = hexToRgba(
              preset.config.fillColor || '#3b82f6',
              preset.config.fillOpacity ?? 25
            );
            const stroke = hexToRgba(
              preset.config.strokeColor || '#1d4ed8',
              preset.config.strokeOpacity ?? 95
            );
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                title={preset.description}
                className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-600 transition-colors text-center cursor-pointer"
              >
                <span className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 inline-flex items-center justify-center">
                  <svg
                    viewBox="0 0 32 32"
                    className="w-6 h-6"
                    dangerouslySetInnerHTML={{
                      __html: buildPointerSvgInner(shape, fill, stroke, preset.config.strokeWidth ?? 2),
                    }}
                  />
                </span>
                <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workspace: Left Controls (7 cols) + Right Sticky Live Playground (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Configuration Tabs */}
        <div className="lg:col-span-7 space-y-4">
          {/* Segmented Tabs */}
          <div
            role="tablist"
            aria-label="Custom pointer customization sections"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
          >
            {(
              [
                { id: 'pointer', label: 'Pointer & Opacity', icon: MousePointer2 },
                { id: 'trail', label: `Trail (${draft.trail.enabled ? draft.trail.count : 'Off'})`, icon: Layers },
                { id: 'particles', label: '20 Particle Effects', icon: Sparkles },
                { id: 'touchscreen', label: 'Touchscreen', icon: Hand },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`cp-tab-${t.id}`}
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: POINTER SHAPE & TRANSPARENCY */}
          {activeTab === 'pointer' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
                  Pointer Shape (10 Vector Geometries)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {CUSTOM_POINTER_SHAPES.map((s) => {
                    const selected = draft.shape === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        data-testid={`cp-shape-${s.id}`}
                        onClick={() => patchRoot({ shape: s.id })}
                        title={s.description}
                        className={`flex flex-col items-center gap-1.5 p-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <svg
                          viewBox="0 0 32 32"
                          className="w-7 h-7"
                          dangerouslySetInnerHTML={{
                            __html: buildPointerSvgInner(s.id, previewFill, previewStroke, draft.strokeWidth),
                          }}
                        />
                        <span className="truncate">{s.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Colors & Transparency Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label htmlFor="cp-fill-color" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Fill Color &amp; Transparency
                    </label>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {draft.fillOpacity === 0 ? '0% (Transparent)' : `${draft.fillOpacity}%`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="cp-fill-color"
                      type="color"
                      value={draft.fillColor}
                      onChange={(e) => patchRoot({ fillColor: e.target.value })}
                      className="w-9 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                    />
                    <input
                      aria-label="Pointer fill opacity percentage"
                      type="range"
                      min={0}
                      max={100}
                      value={draft.fillOpacity}
                      onChange={(e) => patchRoot({ fillOpacity: Number(e.target.value) })}
                      className="flex-1 accent-blue-600"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label htmlFor="cp-stroke-color" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Outline Color &amp; Opacity
                    </label>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {draft.strokeOpacity}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="cp-stroke-color"
                      type="color"
                      value={draft.strokeColor}
                      onChange={(e) => patchRoot({ strokeColor: e.target.value })}
                      className="w-9 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                    />
                    <input
                      aria-label="Pointer stroke opacity percentage"
                      type="range"
                      min={0}
                      max={100}
                      value={draft.strokeOpacity}
                      onChange={(e) => patchRoot({ strokeOpacity: Number(e.target.value) })}
                      className="flex-1 accent-blue-600"
                    />
                  </div>
                </div>
              </div>

              {/* Dimensions, Master Opacity, Stroke Width & Motion */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Size</span>
                    <span className="font-mono tabular-nums text-slate-500">{draft.sizePx}px</span>
                  </div>
                  <input
                    aria-label="Pointer size in pixels"
                    type="range"
                    min={12}
                    max={72}
                    value={draft.sizePx}
                    onChange={(e) => patchRoot({ sizePx: Number(e.target.value) })}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Master Opacity</span>
                    <span className="font-mono tabular-nums text-slate-500">{draft.pointerOpacity}%</span>
                  </div>
                  <input
                    aria-label="Master pointer opacity"
                    type="range"
                    min={10}
                    max={100}
                    value={draft.pointerOpacity}
                    onChange={(e) => patchRoot({ pointerOpacity: Number(e.target.value) })}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Outline Width</span>
                    <span className="font-mono tabular-nums text-slate-500">{draft.strokeWidth}px</span>
                  </div>
                  <input
                    aria-label="Pointer outline width"
                    type="range"
                    min={0}
                    max={6}
                    step={0.5}
                    value={draft.strokeWidth}
                    onChange={(e) => patchRoot({ strokeWidth: Number(e.target.value) })}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Hover Scale</span>
                    <span className="font-mono tabular-nums text-slate-500">{draft.hoverScale.toFixed(2)}×</span>
                  </div>
                  <input
                    aria-label="Hover scale multiplier"
                    type="range"
                    min={1}
                    max={2.4}
                    step={0.05}
                    value={draft.hoverScale}
                    onChange={(e) => patchRoot({ hoverScale: Number(e.target.value) })}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Click Scale</span>
                    <span className="font-mono tabular-nums text-slate-500">{draft.clickScale.toFixed(2)}×</span>
                  </div>
                  <input
                    aria-label="Click press scale multiplier"
                    type="range"
                    min={0.5}
                    max={1.3}
                    step={0.05}
                    value={draft.clickScale}
                    onChange={(e) => patchRoot({ clickScale: Number(e.target.value) })}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Follow Smoothness</span>
                    <span className="font-mono tabular-nums text-slate-500">{draft.smoothness}%</span>
                  </div>
                  <input
                    aria-label="Pointer follow smoothness"
                    type="range"
                    min={0}
                    max={90}
                    value={draft.smoothness}
                    onChange={(e) => patchRoot({ smoothness: Number(e.target.value) })}
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>

              {/* Blend Mode & Behavior Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label htmlFor="cp-blend-mode" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Optical Blend Mode
                  </label>
                  <select
                    id="cp-blend-mode"
                    value={draft.blendMode}
                    onChange={(e) => patchRoot({ blendMode: e.target.value as CustomPointerBlendMode })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="normal">Normal (True Colors)</option>
                    <option value="difference">Difference (Editorial Auto-Invert)</option>
                    <option value="exclusion">Exclusion (Soft Invert)</option>
                    <option value="screen">Screen (Luminous Glow)</option>
                  </select>
                </div>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.hideNativeCursor}
                      onChange={(e) => patchRoot({ hideNativeCursor: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                    <span>Hide native system cursor (keeps I-beam inside text inputs)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.rotationFollow}
                      onChange={(e) => patchRoot({ rotationFollow: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                    <span>Rotate pointer toward movement direction</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.applyInAdmin}
                      onChange={(e) => patchRoot({ applyInAdmin: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                    <span>Also preview custom pointer across Verselio Studio</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TRAIL & TRANSPARENCY RAMP */}
          {activeTab === 'trail' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Motion Trail &amp; Multi-Step Transparency
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Configure how many trailing elements follow your pointer and how transparency fades across each step.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid="cp-trail-toggle"
                    checked={draft.trail.enabled}
                    onChange={(e) => patchTrail({ enabled: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                  <span>Enable Trail</span>
                </label>
              </div>

              {draft.trail.enabled && (
                <>
                  {/* Visual Transparency Ramp Strip */}
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Trail Transparency Progression ({draft.trail.count} items)</span>
                      <span className="font-mono tabular-nums">
                        {draft.trail.opacityStart}% → {draft.trail.opacityEnd}% ({draft.trail.fadeCurve})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                      {Array.from({ length: Math.min(20, draft.trail.count) }).map((_, i) => {
                        const visibleTotal = Math.min(20, draft.trail.count);
                        const op = computeTrailItemOpacity(
                          i,
                          visibleTotal,
                          draft.trail.opacityStart,
                          draft.trail.opacityEnd,
                          draft.trail.fadeCurve
                        );
                        const trailBg =
                          draft.trail.colorMode === 'rainbow'
                            ? `hsl(${(i * 28) % 360}, 85%, 58%)`
                            : draft.trail.colorMode === 'custom'
                              ? draft.trail.customColor
                              : draft.fillColor;
                        return (
                          <span
                            key={i}
                            className="w-4 h-4 rounded-full shrink-0 border border-slate-400/40"
                            style={{
                              backgroundColor: trailBg,
                              opacity: Math.max(0.05, op),
                              transform: `scale(${0.45 + 0.55 * (1 - i / Math.max(1, visibleTotal))})`,
                            }}
                          />
                        );
                      })}
                      {draft.trail.count > 20 && (
                        <span className="text-[11px] font-mono text-slate-400 pl-1">
                          +{draft.trail.count - 20}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Number of Trail Items</span>
                        <span className="font-mono tabular-nums text-slate-500">{draft.trail.count}</span>
                      </div>
                      <input
                        aria-label="Number of trail items"
                        data-testid="cp-trail-count"
                        type="range"
                        min={1}
                        max={36}
                        value={draft.trail.count}
                        onChange={(e) => patchTrail({ count: Number(e.target.value) })}
                        className="w-full accent-blue-600"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Follow Lag / Spacing</span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {Math.round(draft.trail.lag * 100)}%
                        </span>
                      </div>
                      <input
                        aria-label="Trail follow lag"
                        type="range"
                        min={0.12}
                        max={0.85}
                        step={0.02}
                        value={draft.trail.lag}
                        onChange={(e) => patchTrail({ lag: Number(e.target.value) })}
                        className="w-full accent-blue-600"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Lead Item Opacity</span>
                        <span className="font-mono tabular-nums text-slate-500">{draft.trail.opacityStart}%</span>
                      </div>
                      <input
                        aria-label="Lead trail item opacity"
                        type="range"
                        min={5}
                        max={100}
                        value={draft.trail.opacityStart}
                        onChange={(e) => patchTrail({ opacityStart: Number(e.target.value) })}
                        className="w-full accent-blue-600"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Tail End Opacity</span>
                        <span className="font-mono tabular-nums text-slate-500">{draft.trail.opacityEnd}%</span>
                      </div>
                      <input
                        aria-label="Tail end opacity"
                        type="range"
                        min={0}
                        max={90}
                        value={draft.trail.opacityEnd}
                        onChange={(e) => patchTrail({ opacityEnd: Number(e.target.value) })}
                        className="w-full accent-blue-600"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Tail End Scale</span>
                        <span className="font-mono tabular-nums text-slate-500">{draft.trail.sizeScaleEnd}%</span>
                      </div>
                      <input
                        aria-label="Tail end scale percentage"
                        type="range"
                        min={10}
                        max={120}
                        value={draft.trail.sizeScaleEnd}
                        onChange={(e) => patchTrail({ sizeScaleEnd: Number(e.target.value) })}
                        className="w-full accent-blue-600"
                      />
                    </div>

                    <div>
                      <label htmlFor="cp-trail-curve" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Transparency Fade Curve
                      </label>
                      <select
                        id="cp-trail-curve"
                        value={draft.trail.fadeCurve}
                        onChange={(e) =>
                          patchTrail({ fadeCurve: e.target.value as CustomPointerTrailFadeCurve })
                        }
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      >
                        <option value="linear">Linear Step Fade</option>
                        <option value="ease-out">Smooth Ease-Out Fade</option>
                        <option value="exponential">Exponential Ghost Tail</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="cp-trail-shape" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Trail Item Shape
                      </label>
                      <select
                        id="cp-trail-shape"
                        value={draft.trail.shapeMode}
                        onChange={(e) =>
                          patchTrail({ shapeMode: e.target.value as CustomPointerTrailShapeMode })
                        }
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      >
                        <option value="match-pointer">Match Main Pointer</option>
                        <option value="circle">Circles</option>
                        <option value="ring">Hollow Rings</option>
                        <option value="square">Squares</option>
                        <option value="triangle">Triangles</option>
                        <option value="diamond">Diamonds</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="cp-trail-color-mode" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Trail Color Mode
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          id="cp-trail-color-mode"
                          value={draft.trail.colorMode}
                          onChange={(e) =>
                            patchTrail({ colorMode: e.target.value as CustomPointerTrailColorMode })
                          }
                          className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                        >
                          <option value="match-pointer">Match Pointer</option>
                          <option value="custom">Custom Color</option>
                          <option value="rainbow">Rainbow Spectrum</option>
                        </select>
                        {draft.trail.colorMode === 'custom' && (
                          <input
                            aria-label="Custom trail color"
                            type="color"
                            value={draft.trail.customColor}
                            onChange={(e) => patchTrail({ customColor: e.target.value })}
                            className="w-8 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 3: 20 PARTICLE EFFECTS */}
          {activeTab === 'particles' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    20 Interactive Particle Effects
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Choose any of the 20 physics-driven Canvas 2D effects or disable particles.
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="cp-particle-none"
                  onClick={() => patchParticles({ effect: 'none' })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                    draft.particles.effect === 'none'
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  No Particles (Off)
                </button>
              </div>

              {/* Category Filter */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {PARTICLE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setParticleCategory(cat)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      particleCategory === cat
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {cat === 'All' ? `All (${CUSTOM_POINTER_PARTICLE_EFFECTS.length})` : cat}
                  </button>
                ))}
              </div>

              {/* 20-Effect Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                {filteredParticles.map((eff) => {
                  const selected = draft.particles.effect === eff.id;
                  return (
                    <button
                      key={eff.id}
                      type="button"
                      data-testid={`cp-particle-${eff.id}`}
                      onClick={() => {
                        patchParticles({ effect: eff.id as CustomPointerParticleEffect });
                        setTimeout(() => overlayHandleRef.current?.triggerBurst(), 40);
                      }}
                      className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {eff.label}
                        </span>
                        <span className="inline-flex items-center gap-0.5 shrink-0" aria-hidden="true">
                          {eff.palette.slice(0, 4).map((hex, i) => (
                            <span
                              key={i}
                              className="w-2.5 h-2.5 rounded-full border border-black/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {eff.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Particle Tuning Parameters */}
              {draft.particles.effect !== 'none' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">Density / Burst</span>
                      <span className="font-mono tabular-nums text-slate-500">{draft.particles.count}</span>
                    </div>
                    <input
                      aria-label="Particle density"
                      type="range"
                      min={1}
                      max={12}
                      value={draft.particles.count}
                      onChange={(e) => patchParticles({ count: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">Opacity</span>
                      <span className="font-mono tabular-nums text-slate-500">{draft.particles.opacity}%</span>
                    </div>
                    <input
                      aria-label="Particle opacity"
                      type="range"
                      min={10}
                      max={100}
                      value={draft.particles.opacity}
                      onChange={(e) => patchParticles({ opacity: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">Particle Size</span>
                      <span className="font-mono tabular-nums text-slate-500">{draft.particles.size}px</span>
                    </div>
                    <input
                      aria-label="Particle size"
                      type="range"
                      min={4}
                      max={24}
                      value={draft.particles.size}
                      onChange={(e) => patchParticles({ size: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">Velocity</span>
                      <span className="font-mono tabular-nums text-slate-500">{draft.particles.speed.toFixed(1)}×</span>
                    </div>
                    <input
                      aria-label="Particle velocity"
                      type="range"
                      min={0.3}
                      max={2.5}
                      step={0.1}
                      value={draft.particles.speed}
                      onChange={(e) => patchParticles({ speed: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">Lifetime</span>
                      <span className="font-mono tabular-nums text-slate-500">{draft.particles.lifetimeMs}ms</span>
                    </div>
                    <input
                      aria-label="Particle lifetime in milliseconds"
                      type="range"
                      min={300}
                      max={2200}
                      step={50}
                      value={draft.particles.lifetimeMs}
                      onChange={(e) => patchParticles({ lifetimeMs: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <label htmlFor="cp-particle-trigger" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Spawn Trigger
                    </label>
                    <select
                      id="cp-particle-trigger"
                      value={draft.particles.trigger}
                      onChange={(e) =>
                        patchParticles({ trigger: e.target.value as CustomPointerParticleTrigger })
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="both">Move + Click Burst</option>
                      <option value="move">On Move Only</option>
                      <option value="click">On Click Burst Only</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label htmlFor="cp-particle-color-mode" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Particle Color Mode
                    </label>
                    <div className="flex items-center gap-2 max-w-md">
                      <select
                        id="cp-particle-color-mode"
                        value={draft.particles.colorMode}
                        onChange={(e) =>
                          patchParticles({
                            colorMode: e.target.value as CustomPointerParticleColorMode,
                          })
                        }
                        className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      >
                        <option value="palette">Curated Effect Palette</option>
                        <option value="single">Single Custom Color</option>
                        <option value="rainbow">Dynamic Rainbow</option>
                      </select>
                      {draft.particles.colorMode === 'single' && (
                        <input
                          aria-label="Single particle color"
                          type="color"
                          value={draft.particles.customColor}
                          onChange={(e) => patchParticles({ customColor: e.target.value })}
                          className="w-8 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: OPTIONAL TOUCHSCREEN SUPPORT */}
          {activeTab === 'touchscreen' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Optional Touchscreen Experience
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Enable tap ripples, touch-follow pointers, and finger particle bursts on phones &amp; tablets — or disable completely for zero touch overhead.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    data-testid="cp-touch-toggle"
                    checked={draft.touchscreen.enabled}
                    onChange={(e) => patchTouch({ enabled: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                  <span>Enable Touch</span>
                </label>
              </div>

              {draft.touchscreen.enabled ? (
                <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <label htmlFor="cp-touch-mode" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Touch Interaction Mode
                    </label>
                    <select
                      id="cp-touch-mode"
                      value={draft.touchscreen.mode}
                      onChange={(e) => patchTouch({ mode: e.target.value as CustomPointerTouchMode })}
                      className="w-full max-w-sm px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="tap-and-drag">Tap Ripples + Drag Trail &amp; Particles</option>
                      <option value="tap-ripple">Tap Ripples &amp; Burst Only (Lightest)</option>
                      <option value="touch-follow">Follow Finger Drag Only</option>
                    </select>
                  </div>

                  <div className="space-y-2.5">
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.touchscreen.rippleOnTap}
                        onChange={(e) => patchTouch({ rippleOnTap: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Show expanding translucent tap ripple ring on finger tap</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.touchscreen.showPointerOnTouch}
                        onChange={(e) => patchTouch({ showPointerOnTouch: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Show custom pointer shape &amp; trail while dragging finger</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.touchscreen.spawnParticlesOnTouch}
                        onChange={(e) => patchTouch({ spawnParticlesOnTouch: e.target.checked })}
                        className="rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                      <span>Emit selected particle effect on tap &amp; swipe</span>
                    </label>
                  </div>

                  <div className="max-w-sm">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">Release Fade-Out</span>
                      <span className="font-mono tabular-nums text-slate-500">{draft.touchscreen.fadeOutMs}ms</span>
                    </div>
                    <input
                      aria-label="Touch release fade-out duration"
                      type="range"
                      min={200}
                      max={1500}
                      step={50}
                      value={draft.touchscreen.fadeOutMs}
                      onChange={(e) => patchTouch({ fadeOutMs: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  Touchscreen effects are disabled. Visitors on phones and tablets will use standard native touch interaction with zero canvas animation.
                </p>
              )}
            </div>
          )}

          {/* Compatibility & Static Render Guarantee */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <div className="font-semibold text-slate-900 dark:text-white">
                Full Block Compatibility &amp; Tree-Shaken Static Export
              </div>
              <p>
                Rendered on a non-blocking <code className="font-mono text-[11px]">pointer-events: none</code> Canvas 2D layer so clicks, drag sliders, Three.js 3D orbit controls, Auto-Parallax cards, Fullscreen Media, Video Hero, forms, and embedded iframes work without interference. Disabling this feature omits 100% of its CSS &amp; JS from your final static CMS build.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Sticky Live Interactive Playground */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Live Interactive Test Stage
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Move, click, hover controls, or simulate touch taps inside
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Preview on light surface"
                  onClick={() => setStageTheme('light')}
                  className={`p-1.5 rounded-md cursor-pointer ${
                    stageTheme === 'light'
                      ? 'bg-slate-200 text-slate-900'
                      : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Preview on dark surface"
                  onClick={() => setStageTheme('dark')}
                  className={`p-1.5 rounded-md cursor-pointer ${
                    stageTheme === 'dark'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive Canvas Playground */}
            <div
              ref={stageRef}
              data-testid="custom-pointer-live-stage"
              className={`relative h-[360px] p-5 flex flex-col justify-between select-none overflow-hidden transition-colors ${
                draft.hideNativeCursor ? 'cursor-none' : ''
              } ${
                stageTheme === 'dark'
                  ? 'bg-slate-950 text-slate-100'
                  : 'bg-slate-50 text-slate-900'
              }`}
            >
              <CustomPointerOverlay
                config={draft}
                scope="container"
                containerRef={stageRef}
                forceActive={true}
                overlayRef={overlayHandleRef}
              />

              {/* Subtle backdrop grid so transparency is immediately visible */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    stageTheme === 'dark'
                      ? 'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.45) 1px, transparent 0)'
                      : 'radial-gradient(circle at 1px 1px, rgba(15,23,42,0.25) 1px, transparent 0)',
                  backgroundSize: '20px 20px',
                }}
              />

              <div className="relative z-10 space-y-2">
                <div className="text-[11px] font-medium opacity-70">
                  {activeShapeMeta?.label || draft.shape} · Fill {draft.fillOpacity}% ·{' '}
                  {draft.trail.enabled ? `${draft.trail.count} trail items` : 'No trail'} ·{' '}
                  {activeParticleMeta ? activeParticleMeta.label : 'Particles off'}
                </div>
                <h3 className="font-display text-lg font-bold tracking-tight max-w-xs">
                  Move cursor &amp; click anywhere to test physics
                </h3>
              </div>

              {/* Real interactive elements to prove hover scaling & block compatibility */}
              <div className="relative z-10 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-cp-interactive="true"
                    onClick={() => overlayHandleRef.current?.triggerBurst()}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                      draft.hideNativeCursor ? 'cursor-none' : 'cursor-pointer'
                    } ${
                      stageTheme === 'dark'
                        ? 'bg-blue-600 hover:bg-blue-500 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    Hover &amp; Click Burst
                  </button>
                  <a
                    href="#pointer-demo-link"
                    onClick={(e) => {
                      e.preventDefault();
                      overlayHandleRef.current?.triggerBurst();
                    }}
                    className={`text-xs font-medium underline underline-offset-4 ${
                      draft.hideNativeCursor ? 'cursor-none' : 'cursor-pointer'
                    } ${stageTheme === 'dark' ? 'text-sky-300' : 'text-blue-700'}`}
                  >
                    Sample Editorial Link
                  </a>
                </div>

                <input
                  type="text"
                  aria-label="Test text input inside pointer stage"
                  placeholder="Text inputs keep native text cursor..."
                  className={`w-full px-3 py-2 text-xs rounded-lg border cursor-text ${
                    stageTheme === 'dark'
                      ? 'bg-slate-900/90 border-slate-700 text-slate-100 placeholder:text-slate-500'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>
            </div>

            {/* Stage Quick Action Bar */}
            <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="cp-demo-burst-btn"
                  onClick={() => overlayHandleRef.current?.triggerBurst()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Particle Burst</span>
                </button>
                <button
                  type="button"
                  data-testid="cp-demo-touch-btn"
                  disabled={!draft.touchscreen.enabled}
                  onClick={() => overlayHandleRef.current?.triggerTouchDemo()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 cursor-pointer"
                >
                  <Hand className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Simulate Touch Tap</span>
                </button>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                {draft.enabled ? 'Active in Export' : 'Preview Only'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
