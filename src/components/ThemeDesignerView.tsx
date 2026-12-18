import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Save,
  Copy,
  Trash2,
  Check,
  Monitor,
  Tablet,
  Smartphone,
  Search,
  Sparkles,
  Sun,
  Moon,
  Dices,
  GripVertical,
} from 'lucide-react';
import { api } from '../api/client';
import type { CmsStateBundle, GeneratedSiteColorMode, ThemeBlock, ThemeConfig } from '../types/cms';
import {
  generateRandomThemeStyle,
  resolveThemeColorModes,
  THEME_STYLE_PRESETS,
  type ThemeStylePreset,
} from '../utils/effects';
import { AnimatedLottieIcon } from './AnimatedLottieIcon';
import { reorderArrayByIndex } from '../utils/dragReorder';

interface ThemeDesignerViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

export const ThemeDesignerView: React.FC<ThemeDesignerViewProps> = ({ state, onStateChange }) => {
  const initial =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const [draft, setDraft] = useState<ThemeConfig>(initial);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewColorScheme, setPreviewColorScheme] = useState<'light' | 'dark'>(() =>
    resolveThemeColorModes(initial).colorModeDefault === 'dark' ? 'dark' : 'light'
  );
  const [presetCategory, setPresetCategory] = useState<'All' | 'Editorial' | 'Dark' | 'Modern' | 'Creative'>('All');
  const [notice, setNotice] = useState<string | null>(null);
  const [dragBlockIdx, setDragBlockIdx] = useState<number | null>(null);
  const [dropBlockIdx, setDropBlockIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!state.themes.some((t) => t.id === draft.id)) {
      const fallback =
        state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
      if (fallback) {
        setDraft(fallback);
        setPreviewColorScheme(
          resolveThemeColorModes(fallback).colorModeDefault === 'dark' ? 'dark' : 'light'
        );
      }
    }
  }, [state.themes, state.cmsSettings.activeThemeId, draft.id]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const loadTheme = (id: string) => {
    const found = state.themes.find((t) => t.id === id);
    if (found) {
      setDraft(found);
      setPreviewColorScheme(
        resolveThemeColorModes(found).colorModeDefault === 'dark' ? 'dark' : 'light'
      );
    }
  };

  const applyStylePreset = (preset: ThemeStylePreset) => {
    setDraft((prev) => {
      const merged: ThemeConfig = {
        ...prev,
        ...preset.tokens,
        colorModeDefault: preset.category === 'Dark' ? 'dark' : 'light',
        allowThemeToggle: prev.allowThemeToggle !== false,
      };
      const modes = resolveThemeColorModes(merged);
      return {
        ...merged,
        darkCanvasColor: modes.dark.canvas,
        darkSurfaceColor: modes.dark.surface,
        darkInkColor: modes.dark.ink,
        darkAccentColor: modes.dark.accent,
      };
    });
    setPreviewColorScheme(preset.category === 'Dark' ? 'dark' : 'light');
    flash(`Applied "${preset.name}" style tokens. Save theme to persist.`);
  };

  const applyRandomStyle = () => {
    const generated = generateRandomThemeStyle();
    setDraft((prev) => ({
      ...prev,
      ...generated.tokens,
      allowThemeToggle: prev.allowThemeToggle !== false,
    }));
    setPreviewColorScheme(generated.isDark ? 'dark' : 'light');
    flash(`Generated random style (${generated.label}). Save theme to persist.`);
  };

  const saveTheme = async (asNew = false) => {
    const now = new Date().toISOString();
    const target: ThemeConfig = asNew
      ? {
          ...draft,
          id: `theme-${Date.now()}`,
          name: `${draft.name} Copy`,
          updatedAt: now,
        }
      : { ...draft, updatedAt: now };

    const nextThemes = asNew
      ? [...state.themes, target]
      : state.themes.map((t) => (t.id === target.id ? target : t));

    const res = await api.saveCollection('themes', nextThemes);
    onStateChange(res.state);
    setDraft(target);
    flash(asNew ? `Saved new theme "${target.name}".` : `Saved theme "${target.name}".`);
  };

  const activateTheme = async (id: string) => {
    const res = await api.saveCollection('cmsSettings', {
      ...state.cmsSettings,
      activeThemeId: id,
    });
    onStateChange(res.state);
    flash('Active static export theme updated.');
  };

  const deleteTheme = async (id: string) => {
    if (state.themes.length <= 1) return;
    const remaining = state.themes.filter((t) => t.id !== id);
    const res = await api.saveCollection('themes', remaining);
    onStateChange(res.state);
    setDraft(remaining[0]);
    flash('Theme deleted from verselio-store/themes/.');
  };

  const moveBlock = (idx: number, delta: number) => {
    const to = idx + delta;
    if (to < 0 || to >= draft.blocks.length) return;
    setDraft((prev) => ({ ...prev, blocks: reorderArrayByIndex(prev.blocks, idx, to) }));
  };

  const reorderThemeBlock = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setDraft((prev) => ({ ...prev, blocks: reorderArrayByIndex(prev.blocks, fromIdx, toIdx) }));
  };

  const updateBlockField = <K extends keyof ThemeBlock>(
    id: string,
    key: K,
    value: ThemeBlock[K]
  ) => {
    setDraft((d) => ({
      ...d,
      blocks: d.blocks.map((b) => (b.id === id ? { ...b, [key]: value } : b)),
    }));
  };

  const isActive = state.cmsSettings.activeThemeId === draft.id;
  const resolvedModes = resolveThemeColorModes(draft);
  const activePalette = previewColorScheme === 'dark' ? resolvedModes.dark : resolvedModes.light;

  const headingFontClass =
    draft.headingStyle === 'editorial-serif'
      ? 'font-serif'
      : draft.headingStyle === 'mono-tech'
        ? 'font-mono tracking-tight'
        : draft.headingStyle === 'condensed'
          ? 'font-display tracking-tighter uppercase'
          : 'font-display';

  const cardShadowStyle =
    draft.shadowStyle === 'crisp-offset'
      ? `4px 4px 0px ${activePalette.ink}`
      : draft.shadowStyle === 'elevated'
        ? previewColorScheme === 'dark'
          ? '0 14px 32px -14px rgba(0,0,0,0.55)'
          : '0 14px 32px -14px rgba(15,23,42,0.22)'
        : draft.shadowStyle === 'subtle'
          ? previewColorScheme === 'dark'
            ? '0 2px 10px -2px rgba(0,0,0,0.4)'
            : '0 2px 8px -2px rgba(15,23,42,0.08)'
          : 'none';

  const borderCss =
    draft.borderStyle === 'solid'
      ? `2px solid ${activePalette.ink}`
      : draft.borderStyle === 'none'
        ? 'none'
        : `1px solid ${activePalette.ink}26`;

  const sectionPadClass =
    draft.density === 'compact'
      ? 'px-4 py-3.5'
      : draft.density === 'airy'
        ? 'px-7 py-7'
        : 'px-6 py-5';

  const previewButtonStyle = (solidOverride = false): React.CSSProperties => {
    if (!solidOverride && draft.buttonStyle === 'outline') {
      return {
        border: `1.5px solid ${activePalette.accent}`,
        color: activePalette.accent,
        backgroundColor: 'transparent',
        borderRadius: draft.borderRadius,
      };
    }
    if (!solidOverride && draft.buttonStyle === 'soft') {
      return {
        backgroundColor: `${activePalette.accent}22`,
        color: activePalette.accent,
        borderRadius: draft.borderRadius,
      };
    }
    return {
      backgroundColor: activePalette.accent,
      color: '#ffffff',
      borderRadius: draft.borderRadius,
    };
  };

  const previewCardStyle = (): React.CSSProperties => ({
    borderRadius: draft.borderRadius,
    border: borderCss,
    boxShadow: cardShadowStyle,
    backgroundColor:
      draft.cardStyle === 'tinted'
        ? activePalette.surface
        : draft.cardStyle === 'glass'
          ? `${activePalette.surface}cc`
          : activePalette.canvas,
    color: activePalette.ink,
    backdropFilter: draft.cardStyle === 'glass' ? 'blur(10px)' : undefined,
  });

  const previewWidthClass =
    previewMode === 'mobile'
      ? 'max-w-[375px] mx-auto'
      : previewMode === 'tablet'
        ? 'max-w-[720px] mx-auto'
        : 'w-full';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-fuchsia-50 dark:bg-fuchsia-950/50 border border-fuchsia-200/80 dark:border-fuchsia-800/70 flex items-center justify-center shrink-0">
            <AnimatedLottieIcon name="palette" size={34} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Block-Based Theme Designer
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Choose curated design systems, drag layout sections to reorder, and preview across screen sizes
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => saveTheme(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Save As New</span>
          </button>
          <button
            type="button"
            onClick={() => saveTheme(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Theme</span>
          </button>
          {!isActive && (
            <button
              type="button"
              onClick={() => activateTheme(draft.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Set Active</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Saved Themes Selector */}
      <div className="flex items-center gap-2 flex-wrap">
        {state.themes.map((t) => (
          <div
            key={t.id}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs ${
              draft.id === t.id
                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 text-blue-900 dark:text-blue-200 font-semibold'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-slate-300"
              style={{ backgroundColor: t.accentColor }}
            />
            <button type="button" onClick={() => loadTheme(t.id)} className="cursor-pointer">
              {t.name} {state.cmsSettings.activeThemeId === t.id ? '(Active)' : ''}
            </button>
            {state.themes.length > 1 && (
              <button
                type="button"
                aria-label={`Delete theme ${t.name}`}
                onClick={() => deleteTheme(t.id)}
                className="text-red-500 hover:text-red-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Curated Style Presets Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Design Style Presets ({THEME_STYLE_PRESETS.length})
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Editorial', 'Dark', 'Modern', 'Creative'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setPresetCategory(cat)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  presetCategory === cat
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
            <button
              type="button"
              onClick={applyRandomStyle}
              title="Generate a random cohesive theme style"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border border-blue-600/30 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Dices className="w-3.5 h-3.5" />
              <span>Random Style</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {THEME_STYLE_PRESETS.filter(
            (p) => presetCategory === 'All' || p.category === presetCategory
          ).map((preset) => {
            const selected = draft.stylePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyStylePreset(preset)}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  selected
                    ? 'border-blue-600 ring-1 ring-blue-600 bg-blue-50/40 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-950/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {preset.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {[
                      preset.tokens.canvasColor,
                      preset.tokens.surfaceColor,
                      preset.tokens.inkColor,
                      preset.tokens.accentColor,
                    ].map((col, idx) => (
                      <span
                        key={idx}
                        className="w-3.5 h-3.5 rounded-sm border border-slate-300/70"
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                  {preset.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Controls + Responsive Live Canvas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Controls Column */}
        <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Color Palette &amp; Geometry
            </h2>
            <input
              type="text"
              aria-label="Theme name"
              value={draft.name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Accent
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => setDraft((d) => ({ ...d, accentColor: e.target.value }))}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Canvas
                <input
                  type="color"
                  value={draft.canvasColor}
                  onChange={(e) => setDraft((d) => ({ ...d, canvasColor: e.target.value }))}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Surface
                <input
                  type="color"
                  value={draft.surfaceColor}
                  onChange={(e) => setDraft((d) => ({ ...d, surfaceColor: e.target.value }))}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Ink / Text
                <input
                  type="color"
                  value={draft.inkColor}
                  onChange={(e) => setDraft((d) => ({ ...d, inkColor: e.target.value }))}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Generated Website Light & Dark Theme Configuration */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-blue-600" />
                <span>Generated Site Light &amp; Dark Theme</span>
              </h2>
            </div>

            <div className="space-y-2">
              <span className="block text-xs text-slate-600 dark:text-slate-400">
                Default Visitor Mode
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'light', label: 'Light' },
                    { id: 'dark', label: 'Dark' },
                    { id: 'system', label: 'System Auto' },
                  ] as Array<{ id: GeneratedSiteColorMode; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setDraft((d) => ({ ...d, colorModeDefault: mode.id }));
                      if (mode.id === 'dark' || mode.id === 'light') {
                        setPreviewColorScheme(mode.id);
                      }
                    }}
                    className={`py-1.5 text-xs rounded-md border cursor-pointer ${
                      (draft.colorModeDefault || 'light') === mode.id
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-medium'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.allowThemeToggle !== false}
                onChange={(e) => setDraft((d) => ({ ...d, allowThemeToggle: e.target.checked }))}
              />
              <span>Show Light / Dark Switcher button in generated website header</span>
            </label>

            {/* Customizable Light ↔ Dark Switch Animation */}
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Dark ↔ Light Switch Animation
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextMode = previewColorScheme === 'dark' ? 'light' : 'dark';
                    const anim = draft.themeSwitchAnimation || 'circle-reveal';
                    const dur = draft.themeSwitchDurationMs || 520;
                    const root = document.documentElement;
                    root.setAttribute('data-vsl-theme-anim', anim);
                    root.style.setProperty('--vsl-theme-switch-ms', `${dur}ms`);
                    const docWithVT = document as Document & {
                      startViewTransition?: (cb: () => void) => unknown;
                    };
                    if (anim !== 'none' && typeof docWithVT.startViewTransition === 'function') {
                      docWithVT.startViewTransition(() => setPreviewColorScheme(nextMode));
                    } else {
                      setPreviewColorScheme(nextMode);
                    }
                  }}
                  className="px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px] font-medium hover:bg-blue-100 dark:hover:bg-blue-950/70 cursor-pointer"
                >
                  Test Switch
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-slate-600 dark:text-slate-400">
                  Transition Effect
                  <select
                    aria-label="Dark light switch animation"
                    value={draft.themeSwitchAnimation || 'circle-reveal'}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        themeSwitchAnimation: e.target.value as ThemeConfig['themeSwitchAnimation'],
                      }))
                    }
                    className="mt-1 w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="circle-reveal">Circle Reveal</option>
                    <option value="curtain-wipe">Curtain Wipe</option>
                    <option value="diagonal-sweep">Diagonal Sweep</option>
                    <option value="iris-zoom">Iris Zoom</option>
                    <option value="blur-morph">Blur Morph</option>
                    <option value="crossfade">Smooth Crossfade</option>
                    <option value="none">Instant (No Animation)</option>
                  </select>
                </label>
                <label className="text-[11px] text-slate-600 dark:text-slate-400">
                  Duration ({draft.themeSwitchDurationMs || 520}ms)
                  <input
                    type="range"
                    min={200}
                    max={1200}
                    step={40}
                    value={draft.themeSwitchDurationMs || 520}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        themeSwitchDurationMs: Number(e.target.value),
                      }))
                    }
                    className="mt-2.5 w-full accent-blue-600"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Dark Accent
                <input
                  type="color"
                  value={resolvedModes.dark.accent}
                  onChange={(e) => setDraft((d) => ({ ...d, darkAccentColor: e.target.value }))}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Dark Canvas
                <input
                  type="color"
                  value={resolvedModes.dark.canvas}
                  onChange={(e) => setDraft((d) => ({ ...d, darkCanvasColor: e.target.value }))}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Dark Surface
                <input
                  type="color"
                  value={resolvedModes.dark.surface}
                  onChange={(e) => setDraft((d) => ({ ...d, darkSurfaceColor: e.target.value }))}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Dark Ink / Text
                <input
                  type="color"
                  value={resolvedModes.dark.ink}
                  onChange={(e) => setDraft((d) => ({ ...d, darkInkColor: e.target.value }))}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Component &amp; Surface Styles
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Container Width
                <select
                  value={draft.containerMaxWidth}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      containerMaxWidth: e.target.value as ThemeConfig['containerMaxWidth'],
                    }))
                  }
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="960px">960px Editorial</option>
                  <option value="1140px">1140px Standard</option>
                  <option value="1280px">1280px Wide</option>
                  <option value="1440px">1440px Large Display</option>
                </select>
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Corner Radius
                <select
                  value={draft.borderRadius}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      borderRadius: e.target.value as ThemeConfig['borderRadius'],
                    }))
                  }
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="0px">0px Sharp</option>
                  <option value="6px">6px Crisp</option>
                  <option value="12px">12px Soft</option>
                  <option value="20px">20px Rounded</option>
                </select>
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Elevation Shadow
                <select
                  value={draft.shadowStyle || 'subtle'}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      shadowStyle: e.target.value as ThemeConfig['shadowStyle'],
                    }))
                  }
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="none">Flat (None)</option>
                  <option value="subtle">Subtle Hairline</option>
                  <option value="elevated">Soft Elevated</option>
                  <option value="crisp-offset">Crisp Brutalist Offset</option>
                </select>
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Border Treatment
                <select
                  value={draft.borderStyle || 'hairline'}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      borderStyle: e.target.value as ThemeConfig['borderStyle'],
                    }))
                  }
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="hairline">1px Hairline</option>
                  <option value="solid">2px High-Contrast</option>
                  <option value="none">Borderless</option>
                </select>
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Card Surface
                <select
                  value={draft.cardStyle || 'clean'}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      cardStyle: e.target.value as ThemeConfig['cardStyle'],
                    }))
                  }
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="clean">Clean Canvas</option>
                  <option value="tinted">Tinted Surface</option>
                  <option value="outlined">Strong Outlined</option>
                  <option value="glass">Frosted Glass</option>
                </select>
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Button Style
                <select
                  value={draft.buttonStyle || 'solid'}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      buttonStyle: e.target.value as ThemeConfig['buttonStyle'],
                    }))
                  }
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="solid">Solid Filled</option>
                  <option value="outline">Architectural Outline</option>
                  <option value="soft">Soft Tinted</option>
                </select>
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Header Layout
                <select
                  value={draft.headerStyle || 'classic'}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      headerStyle: e.target.value as ThemeConfig['headerStyle'],
                    }))
                  }
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="classic">Classic Left-Right</option>
                  <option value="centered">Centered Editorial</option>
                  <option value="glass-sticky">Frosted Glass Sticky</option>
                  <option value="minimal">Minimal Compact</option>
                </select>
              </label>
              <label className="text-xs text-slate-600 dark:text-slate-400">
                Heading Feel
                <select
                  value={draft.headingStyle || 'sans'}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      headingStyle: e.target.value as ThemeConfig['headingStyle'],
                    }))
                  }
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="sans">Geometric Sans</option>
                  <option value="editorial-serif">Editorial Serif</option>
                  <option value="mono-tech">Monospace Technical</option>
                  <option value="condensed">Condensed Display</option>
                </select>
              </label>
            </div>

            <label className="block text-xs text-slate-600 dark:text-slate-400">
              Section Rhythm &amp; Spacing Density
              <div className="grid grid-cols-3 gap-1.5 mt-1">
                {(['compact', 'comfortable', 'airy'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, density: d }))}
                    className={`py-1.5 text-xs rounded-md border capitalize cursor-pointer ${
                      (draft.density || 'comfortable') === d
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-medium'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Layout Sections ({draft.blocks.filter((b) => b.enabled).length} enabled)
              </h2>
              <span className="text-[10px] font-medium text-slate-400">Drag to reorder</span>
            </div>
            {draft.blocks.map((blk, idx) => (
              <div
                key={blk.id}
                draggable
                data-theme-block-index={idx}
                onDragStart={(e) => {
                  const tag = (e.target as HTMLElement | null)?.tagName;
                  if (tag === 'SELECT' || tag === 'INPUT') {
                    e.preventDefault();
                    return;
                  }
                  setDragBlockIdx(idx);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(idx));
                }}
                onDragOver={(e) => {
                  if (dragBlockIdx === null) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dropBlockIdx !== idx) setDropBlockIdx(idx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragBlockIdx !== null && dragBlockIdx !== idx) {
                    reorderThemeBlock(dragBlockIdx, idx);
                  }
                  setDragBlockIdx(null);
                  setDropBlockIdx(null);
                }}
                onDragEnd={() => {
                  setDragBlockIdx(null);
                  setDropBlockIdx(null);
                }}
                className={`vsl-dnd-row p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs ${
                  dragBlockIdx === idx ? 'is-dragging' : ''
                } ${dropBlockIdx === idx && dragBlockIdx !== idx ? 'is-drop-target' : ''}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="vsl-dnd-handle text-slate-400 hover:text-fuchsia-600 shrink-0"
                    title="Drag to reorder section"
                    aria-label={`Drag ${blk.label}`}
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                  </span>
                  <label className="flex items-center gap-2 cursor-pointer min-w-0">
                    <input
                      type="checkbox"
                      checked={blk.enabled}
                      onChange={(e) => updateBlockField(blk.id, 'enabled', e.target.checked)}
                    />
                    <span className="truncate font-medium">{blk.label}</span>
                  </label>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <select
                    aria-label={`${blk.label} surface`}
                    value={blk.surface}
                    onChange={(e) =>
                      updateBlockField(blk.id, 'surface', e.target.value as ThemeBlock['surface'])
                    }
                    className="px-1.5 py-0.5 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="canvas">Canvas</option>
                    <option value="surface">Surface</option>
                    <option value="contrast">Dark</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`Move ${blk.label} up`}
                    onClick={() => moveBlock(idx, -1)}
                    className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${blk.label} down`}
                    onClick={() => moveBlock(idx, 1)}
                    className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Visual Block Canvas */}
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              <span className="font-medium text-slate-900 dark:text-white">{draft.name}</span>
              {' · '}
              <span className="font-mono">
                {draft.containerMaxWidth} · r {draft.borderRadius} · {draft.cardStyle || 'clean'}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  aria-label="Preview light theme"
                  onClick={() => setPreviewColorScheme('light')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md whitespace-nowrap cursor-pointer ${
                    previewColorScheme === 'light'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  aria-label="Preview dark theme"
                  onClick={() => setPreviewColorScheme('dark')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md whitespace-nowrap cursor-pointer ${
                    previewColorScheme === 'dark'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(
                  [
                    { id: 'desktop', icon: Monitor, label: 'Desktop' },
                    { id: 'tablet', icon: Tablet, label: 'Tablet' },
                    { id: 'mobile', icon: Smartphone, label: 'Mobile' },
                  ] as const
                ).map((vp) => {
                  const Icon = vp.icon;
                  return (
                    <button
                      key={vp.id}
                      type="button"
                      aria-label={`${vp.label} theme preview`}
                      onClick={() => setPreviewMode(vp.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                        previewMode === vp.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{vp.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className={`transition-all duration-200 ${previewWidthClass}`}>
            <div
              style={{
                backgroundColor: activePalette.canvas,
                color: activePalette.ink,
                borderRadius: draft.borderRadius,
                border: borderCss,
              }}
              className="overflow-hidden shadow-xs"
            >
              {draft.blocks
                .filter((b) => b.enabled)
                .map((blk) => (
                  <div
                    key={blk.id}
                    style={{
                      backgroundColor:
                        blk.surface === 'contrast'
                          ? '#0f172a'
                          : blk.surface === 'surface'
                            ? activePalette.surface
                            : activePalette.canvas,
                      color: blk.surface === 'contrast' ? '#f8fafc' : activePalette.ink,
                      borderBottom: `1px solid ${activePalette.ink}18`,
                    }}
                    className={`${sectionPadClass} last:border-b-0`}
                  >
                    {blk.type === 'navbar' && (
                      <div
                        className={`flex gap-3 ${
                          draft.headerStyle === 'centered'
                            ? 'flex-col items-center text-center'
                            : 'items-center justify-between flex-wrap'
                        }`}
                      >
                        <span className={`${headingFontClass} font-bold text-sm`}>
                          {state.siteSettings.siteName}
                        </span>
                        <div className="flex items-center gap-3 text-xs opacity-85 flex-wrap justify-center">
                          <span>Journal</span>
                          <span>About</span>
                          <span
                            style={{
                              borderRadius: draft.borderRadius,
                              border: `1px solid ${activePalette.ink}28`,
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] opacity-80"
                          >
                            <Search className="w-3 h-3" />
                            <span>Search site...</span>
                          </span>
                          {draft.allowThemeToggle !== false && (
                            <span
                              style={{
                                borderRadius: draft.borderRadius,
                                border: `1px solid ${activePalette.ink}28`,
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px]"
                            >
                              {previewColorScheme === 'dark' ? (
                                <Sun className="w-3 h-3" />
                              ) : (
                                <Moon className="w-3 h-3" />
                              )}
                              <span>{previewColorScheme === 'dark' ? 'Light' : 'Dark'}</span>
                            </span>
                          )}
                          <span
                            style={previewButtonStyle()}
                            className="px-2.5 py-1 font-medium opacity-100"
                          >
                            Store
                          </span>
                        </div>
                      </div>
                    )}

                    {(blk.type === 'hero' || blk.type === 'featured-split') && (
                      <div
                        className={`grid gap-5 items-center ${
                          previewMode === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="text-[11px] opacity-60">Featured Edition</div>
                          <div className={`${headingFontClass} text-lg font-bold leading-snug`}>
                            {state.posts[0]?.title || 'Editorial Headline'}
                          </div>
                          <p className="text-xs opacity-75 line-clamp-2">{state.posts[0]?.excerpt}</p>
                          <span
                            style={previewButtonStyle()}
                            className="inline-block px-3.5 py-1.5 text-xs font-medium"
                          >
                            Read Essay
                          </span>
                        </div>
                        {state.posts[0]?.heroImage && (
                          <img
                            src={state.posts[0].heroImage}
                            alt="Theme hero preview"
                            referrerPolicy="no-referrer"
                            style={{
                              borderRadius: draft.borderRadius,
                              boxShadow: cardShadowStyle,
                              border: borderCss,
                            }}
                            className="w-full h-36 object-cover"
                          />
                        )}
                      </div>
                    )}

                    {blk.type === 'post-grid' && (
                      <div className="space-y-3">
                        <div className={`${headingFontClass} text-sm font-semibold`}>
                          Latest Publications
                        </div>
                        <div
                          className={`grid gap-3 ${
                            previewMode === 'mobile'
                              ? 'grid-cols-1'
                              : previewMode === 'tablet'
                                ? 'grid-cols-2'
                                : 'grid-cols-1 sm:grid-cols-3'
                          }`}
                        >
                          {state.posts.slice(0, 3).map((p) => (
                            <div key={p.id} style={previewCardStyle()} className="p-3.5 space-y-1">
                              <div className={`${headingFontClass} text-xs font-semibold line-clamp-2`}>
                                {p.title}
                              </div>
                              <div className="text-[10px] opacity-60">{p.monthFolder}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {blk.type === 'store-shelf' && (
                      <div className="space-y-3">
                        <div className={`${headingFontClass} text-sm font-semibold`}>
                          Studio Editions Store
                        </div>
                        <div
                          className={`grid gap-3 ${
                            previewMode === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'
                          }`}
                        >
                          {state.products.slice(0, 3).map((pr) => (
                            <div key={pr.id} style={previewCardStyle()} className="p-3 text-xs">
                              <div className="font-medium truncate">{pr.title}</div>
                              <div className="font-mono text-[11px] opacity-70 mt-0.5">
                                ${pr.price.toFixed(2)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {blk.type === 'footer' && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs opacity-80">
                        <span>{state.globals.copyrightText}</span>
                        <span>{state.globals.map.label}</span>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
