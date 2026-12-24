import React, { useMemo, useState } from 'react';
import {
  Check,
  Loader2,
  Moon,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import type {
  CmsStateBundle,
  PageLoadingBackdropMode,
  PageLoadingSpinnerConfig,
} from '../types/cms';
import { api } from '../api/client';
import {
  PAGE_LOADING_SPINNERS,
  PAGE_LOADING_SPINNER_CATEGORIES,
  createDefaultPageLoadingSpinnerConfig,
  normalizePageLoadingSpinnerConfig,
  renderPageLoadingSpinnerSvg,
  type PageLoadingSpinnerCategory,
} from '../utils/pageLoadingSpinner';

interface PageLoadingSpinnerStudioProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

export const PageLoadingSpinnerStudio: React.FC<PageLoadingSpinnerStudioProps> = ({
  state,
  onStateChange,
}) => {
  const [cfg, setCfg] = useState<PageLoadingSpinnerConfig>(() =>
    normalizePageLoadingSpinnerConfig(state.siteSettings.pageLoader)
  );
  const [category, setCategory] = useState<'All' | PageLoadingSpinnerCategory>('All');
  const [query, setQuery] = useState('');
  const [showChecker, setShowChecker] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const patch = (u: Partial<PageLoadingSpinnerConfig>) => {
    setCfg((prev) => normalizePageLoadingSpinnerConfig({ ...prev, ...u }));
  };

  const activeTheme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const themeLightAccent = activeTheme?.accentColor || '#2563eb';
  const themeLightInk = activeTheme?.inkColor || '#0f172a';
  const themeDarkAccent = activeTheme?.darkAccentColor || '#38bdf8';
  const themeDarkInk = activeTheme?.darkInkColor || '#e2e8f0';

  const effectiveLightPrimary = cfg.autoThemeColors ? themeLightAccent : cfg.lightPrimaryColor;
  const effectiveLightSecondary = cfg.autoThemeColors ? themeLightInk : cfg.lightSecondaryColor;
  const effectiveDarkPrimary = cfg.autoThemeColors ? themeDarkAccent : cfg.darkPrimaryColor;
  const effectiveDarkSecondary = cfg.autoThemeColors ? themeDarkInk : cfg.darkSecondaryColor;

  const filteredSpinners = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PAGE_LOADING_SPINNERS.filter((sp) => {
      if (category !== 'All' && sp.category !== category) return false;
      if (!q) return true;
      return (
        sp.name.toLowerCase().includes(q) ||
        sp.id.toLowerCase().includes(q) ||
        sp.category.toLowerCase().includes(q) ||
        sp.description.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const activeSpinnerDef =
    PAGE_LOADING_SPINNERS.find((s) => s.id === cfg.spinnerId) || PAGE_LOADING_SPINNERS[0];

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await api.saveCollection('siteSettings', {
        ...state.siteSettings,
        pageLoader: cfg,
      });
      onStateChange(res.state);
      setNotice('Page & post loading spinner saved. Render/export the site to apply immediately.');
      setTimeout(() => setNotice(null), 3200);
    } catch (err) {
      setNotice((err as Error).message || 'Failed to save loading spinner settings.');
    } finally {
      setSaving(false);
    }
  };

  const lightPreviewStyle: React.CSSProperties = {
    ['--vsl-pl-primary' as string]: effectiveLightPrimary,
    ['--vsl-pl-secondary' as string]: effectiveLightSecondary,
    ['--vsl-pl-speed' as string]: `${cfg.speedSec}s`,
    ['--vsl-pl-stroke' as string]: String(cfg.strokeWidth),
    ['--vsl-pl-cutout' as string]: 'rgba(255,255,255,0.8)',
  };

  const darkPreviewStyle: React.CSSProperties = {
    ['--vsl-pl-primary' as string]: effectiveDarkPrimary,
    ['--vsl-pl-secondary' as string]: effectiveDarkSecondary,
    ['--vsl-pl-speed' as string]: `${cfg.speedSec}s`,
    ['--vsl-pl-stroke' as string]: String(cfg.strokeWidth),
    ['--vsl-pl-cutout' as string]: 'rgba(2,6,23,0.85)',
  };

  return (
    <div className="space-y-5" data-testid="page-loading-spinner-studio">
      {/* Header Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Custom Page &amp; Post Loading Spinner (40 Transparent Spinners)
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Displays a lightweight transparent-background SVG spinner while pages and posts load,
            automatically fading out once the page finishes loading. Compatible with Light &amp; Dark themes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.enabled}
              onChange={(e) => patch({ enabled: e.target.checked })}
              className="accent-blue-600"
            />
            <span>{cfg.enabled ? 'Spinner Enabled' : 'Enable Spinner'}</span>
          </label>
          <button
            type="button"
            onClick={() => setCfg(createDefaultPageLoadingSpinnerConfig())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Loader Settings'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Dual Light & Dark Transparent-Background Live Preview */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              Live Dual-Theme Preview — {activeSpinnerDef.name}
            </span>
            <span className="ml-2 text-[11px] text-slate-500 dark:text-slate-400">
              ({activeSpinnerDef.category}) · Transparent Background
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showChecker}
              onChange={(e) => setShowChecker(e.target.checked)}
              className="accent-blue-600"
            />
            Show transparency grid
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Light Mode Preview */}
          <div
            className="rounded-xl border border-slate-200 p-6 flex flex-col items-center justify-center min-h-[170px] relative overflow-hidden"
            style={{
              ...lightPreviewStyle,
              backgroundColor: '#f8fafc',
              backgroundImage: showChecker
                ? 'linear-gradient(45deg,#e2e8f0 25%,transparent 25%),linear-gradient(-45deg,#e2e8f0 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e2e8f0 75%),linear-gradient(-45deg,transparent 75%,#e2e8f0 75%)'
                : undefined,
              backgroundSize: showChecker ? '16px 16px' : undefined,
              backgroundPosition: showChecker ? '0 0, 0 8px, 8px -8px, -8px 0' : undefined,
            }}
          >
            <span className="absolute top-2.5 left-3 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600 bg-white/85 px-2 py-0.5 rounded-md border border-slate-200">
              <Sun className="w-3 h-3 text-amber-500" />
              Light Theme
            </span>
            <div
              className="flex flex-col items-center justify-center gap-2.5"
              dangerouslySetInnerHTML={{
                __html: renderPageLoadingSpinnerSvg(cfg.spinnerId, cfg.sizePx, cfg.strokeWidth),
              }}
            />
            {cfg.showLabel && (
              <span className="mt-2 text-xs font-semibold text-slate-900">{cfg.labelText}</span>
            )}
          </div>

          {/* Dark Mode Preview */}
          <div
            className="rounded-xl border border-slate-800 p-6 flex flex-col items-center justify-center min-h-[170px] relative overflow-hidden"
            style={{
              ...darkPreviewStyle,
              backgroundColor: '#020617',
              backgroundImage: showChecker
                ? 'linear-gradient(45deg,#1e293b 25%,transparent 25%),linear-gradient(-45deg,#1e293b 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#1e293b 75%),linear-gradient(-45deg,transparent 75%,#1e293b 75%)'
                : undefined,
              backgroundSize: showChecker ? '16px 16px' : undefined,
              backgroundPosition: showChecker ? '0 0, 0 8px, 8px -8px, -8px 0' : undefined,
            }}
          >
            <span className="absolute top-2.5 left-3 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-200 bg-slate-900/85 px-2 py-0.5 rounded-md border border-slate-700">
              <Moon className="w-3 h-3 text-sky-400" />
              Dark Theme
            </span>
            <div
              className="flex flex-col items-center justify-center gap-2.5"
              dangerouslySetInnerHTML={{
                __html: renderPageLoadingSpinnerSvg(cfg.spinnerId, cfg.sizePx, cfg.strokeWidth),
              }}
            />
            {cfg.showLabel && (
              <span className="mt-2 text-xs font-semibold text-slate-100">{cfg.labelText}</span>
            )}
          </div>
        </div>
      </div>

      {/* Customization Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            Spinner Customization &amp; Theme Colors
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={cfg.applyToPages}
                onChange={(e) => patch({ applyToPages: e.target.checked })}
                className="accent-blue-600"
              />
              Show on Pages
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={cfg.applyToPosts}
                onChange={(e) => patch({ applyToPosts: e.target.checked })}
                className="accent-blue-600"
              />
              Show on Posts
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={cfg.autoThemeColors}
                onChange={(e) => patch({ autoThemeColors: e.target.checked })}
                className="accent-blue-600"
              />
              Auto-Match CMS Light/Dark Theme
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="block p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1">
              <span>Spinner Size</span>
              <strong className="text-slate-900 dark:text-white font-mono">{cfg.sizePx}px</strong>
            </div>
            <input
              type="range"
              min={28}
              max={128}
              step={2}
              value={cfg.sizePx}
              onChange={(e) => patch({ sizePx: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>

          <label className="block p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1">
              <span>Animation Cycle</span>
              <strong className="text-slate-900 dark:text-white font-mono">{cfg.speedSec}s</strong>
            </div>
            <input
              type="range"
              min={0.4}
              max={3.0}
              step={0.1}
              value={cfg.speedSec}
              onChange={(e) => patch({ speedSec: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>

          <label className="block p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1">
              <span>Stroke Weight</span>
              <strong className="text-slate-900 dark:text-white font-mono">{cfg.strokeWidth}px</strong>
            </div>
            <input
              type="range"
              min={2}
              max={10}
              step={1}
              value={cfg.strokeWidth}
              onChange={(e) => patch({ strokeWidth: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>

          <label className="block p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-600 dark:text-slate-400 mb-1">Overlay Backdrop</div>
            <select
              value={cfg.backdropMode}
              onChange={(e) => patch({ backdropMode: e.target.value as PageLoadingBackdropMode })}
              className="input-base text-xs"
            >
              <option value="transparent">Fully Transparent (Default)</option>
              <option value="subtle-glass">Subtle Frosted Glass</option>
              <option value="tinted-blur">Soft Tinted Blur</option>
            </select>
          </label>
        </div>

        {!cfg.autoThemeColors && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-600 dark:text-slate-300">Light Primary</span>
              <input
                type="color"
                value={cfg.lightPrimaryColor}
                onChange={(e) => patch({ lightPrimaryColor: e.target.value })}
                className="h-6 w-9 rounded border border-slate-300 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-600 dark:text-slate-300">Light Secondary</span>
              <input
                type="color"
                value={cfg.lightSecondaryColor}
                onChange={(e) => patch({ lightSecondaryColor: e.target.value })}
                className="h-6 w-9 rounded border border-slate-300 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-600 dark:text-slate-300">Dark Primary</span>
              <input
                type="color"
                value={cfg.darkPrimaryColor}
                onChange={(e) => patch({ darkPrimaryColor: e.target.value })}
                className="h-6 w-9 rounded border border-slate-300 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-600 dark:text-slate-300">Dark Secondary</span>
              <input
                type="color"
                value={cfg.darkSecondaryColor}
                onChange={(e) => patch({ darkSecondaryColor: e.target.value })}
                className="h-6 w-9 rounded border border-slate-300 cursor-pointer"
              />
            </label>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.showLabel}
                onChange={(e) => patch({ showLabel: e.target.checked })}
                className="accent-blue-600"
              />
              Label
            </label>
            <input
              type="text"
              value={cfg.labelText}
              disabled={!cfg.showLabel}
              onChange={(e) => patch({ labelText: e.target.value })}
              placeholder="Loading..."
              className="input-base text-xs disabled:opacity-40"
            />
          </div>
          <label className="block p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1">
              <span>Min Display (Smoothness)</span>
              <strong className="text-slate-900 dark:text-white font-mono">{cfg.minDisplayMs}ms</strong>
            </div>
            <input
              type="range"
              min={0}
              max={1200}
              step={40}
              value={cfg.minDisplayMs}
              onChange={(e) => patch({ minDisplayMs: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>
          <label className="block p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1">
              <span>Safety Timeout</span>
              <strong className="text-slate-900 dark:text-white font-mono">
                {(cfg.maxTimeoutMs / 1000).toFixed(1)}s
              </strong>
            </div>
            <input
              type="range"
              min={1500}
              max={10000}
              step={500}
              value={cfg.maxTimeoutMs}
              onChange={(e) => patch({ maxTimeoutMs: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>
        </div>
      </div>

      {/* 40-Spinner Visual Gallery Picker */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['All', ...PAGE_LOADING_SPINNER_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                }`}
              >
                {cat === 'All' ? `All (${PAGE_LOADING_SPINNERS.length})` : cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 40 spinners..."
              className="input-base pl-8 text-xs"
            />
          </div>
        </div>

        <div
          className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 gap-2.5"
          style={lightPreviewStyle}
        >
          {filteredSpinners.map((sp) => {
            const selected = cfg.spinnerId === sp.id;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => patch({ spinnerId: sp.id })}
                title={sp.description}
                aria-pressed={selected}
                className={`group flex flex-col items-center justify-between gap-2 p-3 rounded-xl border transition-all cursor-pointer ${
                  selected
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-500/30 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60 hover:border-blue-400 hover:bg-white dark:hover:bg-slate-900'
                }`}
              >
                <div
                  className="w-12 h-12 flex items-center justify-center"
                  dangerouslySetInnerHTML={{
                    __html: renderPageLoadingSpinnerSvg(sp.id, 42, Math.min(7, cfg.strokeWidth)),
                  }}
                />
                <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 text-center leading-tight line-clamp-2">
                  {sp.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
