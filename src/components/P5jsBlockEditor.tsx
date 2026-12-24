import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  Code2,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import type { P5jsBlockConfig, P5jsSavedScript, SiteSettings } from '../types/cms';
import {
  P5JS_BUILTIN_PRESETS,
  buildP5jsSandboxSrcdoc,
  deleteP5jsLibraryScript,
  normalizeP5jsBlockConfig,
  normalizeP5jsLibrary,
  upsertP5jsLibraryScript,
} from '../utils/p5jsBlock';

interface P5jsBlockEditorProps {
  value?: Partial<P5jsBlockConfig>;
  siteSettings?: SiteSettings;
  onChange: (next: P5jsBlockConfig) => void;
}

let cachedP5Source: string | null = null;
let inflightP5SourcePromise: Promise<string | null> | null = null;

function isValidP5Bundle(txt: unknown): txt is string {
  return (
    typeof txt === 'string' &&
    txt.length > 50_000 &&
    !txt.trimStart().startsWith('<') &&
    (txt.includes('p5') || txt.includes('createCanvas'))
  );
}

function loadP5VendorSource(): Promise<string | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (cachedP5Source) return Promise.resolve(cachedP5Source);
  if (!inflightP5SourcePromise) {
    inflightP5SourcePromise = (async () => {
      // Self-hosted Express vendor endpoints (works 100% offline, behind auth proxies, and in desktop/Electron builds)
      for (const endpoint of ['/api/vendor/p5.min.js', '/vendor/p5.min.js']) {
        try {
          const res = await fetch(endpoint, { credentials: 'same-origin', cache: 'force-cache' });
          if (res.ok) {
            const txt = await res.text();
            if (isValidP5Bundle(txt)) {
              cachedP5Source = txt;
              return cachedP5Source;
            }
          }
        } catch {
          // Try next endpoint
        }
      }
      return null;
    })().finally(() => {
      inflightP5SourcePromise = null;
    });
  }
  return inflightP5SourcePromise;
}

export const P5jsBlockEditor: React.FC<P5jsBlockEditorProps> = ({
  value,
  siteSettings,
  onChange,
}) => {
  const cfg = useMemo(() => normalizeP5jsBlockConfig(value), [value]);
  const [library, setLibrary] = useState<P5jsSavedScript[]>(() =>
    normalizeP5jsLibrary(siteSettings?.p5jsLibrary)
  );
  const [activeTab, setActiveTab] = useState<'code' | 'library' | 'presets'>('code');
  const [draftCode, setDraftCode] = useState<string>(cfg.code);
  const [activeCode, setActiveCode] = useState<string>(cfg.code);
  const [inlineP5Source, setInlineP5Source] = useState<string | null>(null);
  const [p5Loaded, setP5Loaded] = useState(false);
  const [runVersion, setRunVersion] = useState(1);
  const [sketchError, setSketchError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Library save form state
  const [saveName, setSaveName] = useState('');
  const [saveCategory, setSaveCategory] = useState('Generative');
  const [saveDescription, setSaveDescription] = useState('');
  const [libraryQuery, setLibraryQuery] = useState('');
  const [savingLib, setSavingLib] = useState(false);
  const [libNotice, setLibNotice] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const instanceIdRef = useRef(`p5-${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    let alive = true;
    void loadP5VendorSource().then((src) => {
      if (!alive) return;
      setInlineP5Source(src);
      setP5Loaded(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setLibrary(normalizeP5jsLibrary(siteSettings?.p5jsLibrary));
  }, [siteSettings?.p5jsLibrary]);

  useEffect(() => {
    setDraftCode(cfg.code);
    setActiveCode(cfg.code);
  }, [cfg.code]);

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const data = ev.data;
      if (!data || data.id !== instanceIdRef.current) return;
      if (data.type === 'vsl-p5js-error') {
        setSketchError(String(data.message || 'Sketch error'));
      } else if (data.type === 'vsl-p5js-ready') {
        setSketchError(null);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === stageRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Automatically pause live p5.js iframe when scrolled out of the editor viewport to keep UI responsive
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          try {
            iframeRef.current?.contentWindow?.postMessage(
              { type: 'vsl-p5js-control', action: entry.isIntersecting ? 'resume' : 'pause' },
              '*'
            );
          } catch {
            // ignore cross-origin postMessage
          }
        }
      },
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [runVersion]);

  const patch = (partial: Partial<P5jsBlockConfig>) => {
    onChange(normalizeP5jsBlockConfig({ ...cfg, ...partial }));
  };

  const p5VendorUrl = useMemo(() => {
    if (typeof window === 'undefined') return '/api/vendor/p5.min.js';
    return new URL('/api/vendor/p5.min.js', window.location.origin).href;
  }, []);

  const previewSrcdoc = useMemo(
    () =>
      buildP5jsSandboxSrcdoc(
        { ...cfg, code: activeCode },
        p5VendorUrl,
        instanceIdRef.current,
        inlineP5Source
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeCode, cfg.backgroundColor, cfg.transparentBackground, cfg.autoplay, p5VendorUrl, inlineP5Source]
  );

  const persistLibrary = async (nextLib: P5jsSavedScript[], message: string) => {
    setLibrary(nextLib);
    setSavingLib(true);
    setLibNotice(null);
    try {
      if (siteSettings) {
        await api.saveCollection('siteSettings', {
          ...siteSettings,
          p5jsLibrary: nextLib,
        });
      }
      setLibNotice(message);
    } catch (err) {
      setLibNotice(err instanceof Error ? err.message : 'Saved locally (sync failed)');
    } finally {
      setSavingLib(false);
    }
  };

  const handleApplyCode = () => {
    const nextCode = draftCode.trim() ? draftCode : cfg.code;
    setSketchError(null);
    setActiveCode(nextCode);
    patch({ code: nextCode });
    if (!inlineP5Source) {
      loadP5VendorSource().then((src) => {
        if (src) setInlineP5Source(src);
      });
    }
    setRunVersion((v) => v + 1);
  };

  const handleSaveToLibrary = async () => {
    const name = saveName.trim() || cfg.title?.trim() || `Custom Sketch ${library.length + 1}`;
    const existing = library.find((s) => s.id === cfg.libraryScriptId && s.name === name);
    const { library: nextLib, saved } = upsertP5jsLibraryScript(library, {
      id: existing?.id,
      name,
      category: saveCategory.trim() || 'Custom',
      description: saveDescription.trim(),
      code: draftCode,
      backgroundColor: cfg.backgroundColor,
      heightPx: cfg.heightPx,
    });
    setActiveCode(draftCode);
    patch({
      code: draftCode,
      libraryScriptId: saved.id,
      presetId: undefined,
      title: cfg.title || saved.name,
    });
    setRunVersion((v) => v + 1);
    setSaveName(saved.name);
    await persistLibrary(nextLib, `Saved "${saved.name}" to p5.js Script Library.`);
  };

  const handleRecallLibraryScript = (script: P5jsSavedScript) => {
    setSketchError(null);
    setDraftCode(script.code);
    setActiveCode(script.code);
    setSaveName(script.name);
    setSaveCategory(script.category || 'Custom');
    setSaveDescription(script.description || '');
    patch({
      code: script.code,
      libraryScriptId: script.id,
      presetId: undefined,
      title: script.name,
      backgroundColor: script.backgroundColor || cfg.backgroundColor,
      heightPx: script.heightPx || cfg.heightPx,
    });
    setRunVersion((v) => v + 1);
    setLibNotice(`Loaded "${script.name}" from library.`);
  };

  const handleDeleteLibraryScript = async (script: P5jsSavedScript) => {
    const nextLib = deleteP5jsLibraryScript(library, script.id);
    if (cfg.libraryScriptId === script.id) {
      patch({ libraryScriptId: undefined });
    }
    await persistLibrary(nextLib, `Removed "${script.name}" from library.`);
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = P5JS_BUILTIN_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSketchError(null);
    setDraftCode(preset.code);
    setActiveCode(preset.code);
    patch({
      presetId: preset.id,
      libraryScriptId: undefined,
      title: preset.name,
      code: preset.code,
      backgroundColor: preset.backgroundColor,
      heightPx: preset.heightPx,
    });
    setRunVersion((v) => v + 1);
  };

  const handleImportJsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 120_000) {
      setSketchError('Script exceeds 120 KB maximum size.');
      return;
    }
    const text = await file.text();
    const baseName = file.name.replace(/\.[^.]+$/, '');
    setDraftCode(text);
    setActiveCode(text);
    setSaveName(baseName);
    setSketchError(null);
    patch({ code: text, title: baseName, presetId: undefined });
    setRunVersion((v) => v + 1);
  };

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement === el) {
      void document.exitFullscreen?.();
    } else {
      void el.requestFullscreen?.();
    }
  };

  const filteredLibrary = useMemo(() => {
    const q = libraryQuery.trim().toLowerCase();
    if (!q) return library;
    return library.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q)
    );
  }, [library, libraryQuery]);

  return (
    <div
      data-testid="editor-p5js"
      className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-pink-600/15 text-pink-600 dark:text-pink-400">
            <Sparkles className="w-4 h-4" />
          </span>
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              p5.js Creative Canvas &amp; Script Library
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Self-hosted p5.js runtime · custom sketches · saved library recall · full width &amp; fullscreen
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="p5js-run-btn"
            onClick={handleApplyCode}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-pink-600 hover:bg-pink-700 text-white cursor-pointer"
          >
            <Play className="w-3 h-3" /> Run Sketch
          </button>
          <button
            type="button"
            onClick={() => setRunVersion((v) => v + 1)}
            title="Restart live canvas"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Restart
          </button>
        </div>
      </div>

      {/* Live Preview Stage */}
      <div
        ref={stageRef}
        data-testid="p5js-live-stage"
        className="relative w-full overflow-hidden border border-slate-200 dark:border-slate-800 shadow-inner"
        style={{
          height: isFullscreen ? '100vh' : `${Math.min(420, Math.max(220, cfg.heightPx))}px`,
          borderRadius: isFullscreen || cfg.fullWidth ? 0 : `${cfg.borderRadiusPx}px`,
          backgroundColor: cfg.transparentBackground ? 'transparent' : cfg.backgroundColor,
          backgroundImage: cfg.transparentBackground
            ? 'linear-gradient(45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.16) 75%)'
            : undefined,
          backgroundSize: cfg.transparentBackground ? '16px 16px' : undefined,
          backgroundPosition: cfg.transparentBackground ? '0 0, 0 8px, 8px -8px, -8px 0' : undefined,
        }}
      >
        {!p5Loaded ? (
          <div className="w-full h-full flex items-center justify-center text-xs font-mono text-slate-400">
            Loading p5.js runtime…
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            key={`${runVersion}-${inlineP5Source ? 'inline' : 'url'}`}
            title={cfg.title || 'p5.js live preview'}
            srcDoc={previewSrcdoc}
            sandbox="allow-scripts"
            className="w-full h-full border-0 block"
          />
        )}

        {/* Overlay badges & fullscreen/restart controls */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 pointer-events-none">
          {cfg.fullWidth && (
            <span className="px-2 py-0.5 rounded bg-slate-950/75 text-[10px] font-mono text-sky-300 border border-sky-500/30">
              Full Width (100vw)
            </span>
          )}
          {cfg.transparentBackground && (
            <span className="px-2 py-0.5 rounded bg-slate-950/75 text-[10px] font-mono text-emerald-300 border border-emerald-500/30">
              Transparent
            </span>
          )}
        </div>

        {(cfg.showRestartControl || cfg.showFullscreenControl) && (
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            {cfg.showRestartControl && (
              <button
                type="button"
                onClick={() => setRunVersion((v) => v + 1)}
                aria-label="Restart p5.js preview"
                className="w-8 h-8 rounded-lg bg-slate-950/75 hover:bg-pink-600 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            {cfg.showFullscreenControl && (
              <button
                type="button"
                data-testid="p5js-fullscreen-btn"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="w-8 h-8 rounded-lg bg-slate-950/75 hover:bg-pink-600 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {sketchError && (
        <div className="px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 font-mono">
          {sketchError}
        </div>
      )}

      {/* Quick Examples Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
          Examples:
        </span>
        {P5JS_BUILTIN_PRESETS.map((preset) => {
          const isSelected = cfg.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              data-testid={`p5js-quick-preset-${preset.id}`}
              onClick={() => handleApplyPreset(preset.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-pink-600 text-white border-pink-600'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-pink-400'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                style={{ backgroundColor: preset.backgroundColor }}
              />
              <span>{preset.name}</span>
            </button>
          );
        })}
      </div>

      {/* Layout & Display Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        <div>
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            Block Title (optional)
          </label>
          <input
            type="text"
            value={cfg.title || ''}
            onChange={(e) => patch({ title: e.target.value })}
            placeholder="Interactive p5.js Sketch"
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            Height ({cfg.heightPx}px)
          </label>
          <input
            type="range"
            min={200}
            max={900}
            step={10}
            value={cfg.heightPx}
            onChange={(e) => patch({ heightPx: Number(e.target.value) })}
            className="w-full accent-pink-600"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            Canvas Background
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              disabled={cfg.transparentBackground}
              value={cfg.backgroundColor}
              onChange={(e) => patch({ backgroundColor: e.target.value })}
              className="w-8 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer disabled:opacity-40"
            />
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.transparentBackground}
                onChange={(e) => patch({ transparentBackground: e.target.checked })}
              />
              <span>Transparent</span>
            </label>
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            Border Radius ({cfg.borderRadiusPx}px)
          </label>
          <input
            type="range"
            min={0}
            max={28}
            disabled={cfg.fullWidth}
            value={cfg.borderRadiusPx}
            onChange={(e) => patch({ borderRadiusPx: Number(e.target.value) })}
            className="w-full accent-pink-600 disabled:opacity-40"
          />
        </div>
      </div>

      {/* Feature toggles */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-700 dark:text-slate-300 pt-1">
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
          <input
            type="checkbox"
            data-testid="p5js-fullwidth-toggle"
            checked={cfg.fullWidth}
            onChange={(e) => patch({ fullWidth: e.target.checked })}
          />
          <span>Full Width (Edge-to-Edge)</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
          <input
            type="checkbox"
            data-testid="p5js-fullscreen-control-toggle"
            checked={cfg.showFullscreenControl}
            onChange={(e) => patch({ showFullscreenControl: e.target.checked })}
          />
          <span>Show Fullscreen Control</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showRestartControl}
            onChange={(e) => patch({ showRestartControl: e.target.checked })}
          />
          <span>Show Restart Button</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.pauseWhenOffscreen}
            onChange={(e) => patch({ pauseWhenOffscreen: e.target.checked })}
          />
          <span>Pause Offscreen</span>
        </label>
      </div>

      {/* Tabs: Custom Script | Saved Script Library | Built-in Starters */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            <button
              type="button"
              data-testid="p5js-tab-code"
              onClick={() => setActiveTab('code')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                activeTab === 'code'
                  ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" /> Custom Script
            </button>
            <button
              type="button"
              data-testid="p5js-tab-library"
              onClick={() => setActiveTab('library')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                activeTab === 'library'
                  ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <BookMarked className="w-3.5 h-3.5" /> Script Library ({library.length})
            </button>
            <button
              type="button"
              data-testid="p5js-tab-presets"
              onClick={() => setActiveTab('presets')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                activeTab === 'presets'
                  ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Starters ({P5JS_BUILTIN_PRESETS.length})
            </button>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".js,.txt"
              onChange={handleImportJsFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Upload className="w-3 h-3" /> Import .js
            </button>
          </div>
        </div>

        {libNotice && (
          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-700 dark:text-emerald-300">
            {libNotice}
          </div>
        )}

        {activeTab === 'code' && (
          <div className="space-y-2.5">
            <textarea
              data-testid="p5js-code-textarea"
              aria-label="Custom p5.js JavaScript sketch"
              rows={11}
              spellCheck={false}
              value={draftCode}
              onChange={(e) => setDraftCode(e.target.value)}
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-pink-500"
            />

            {/* Save to Script Library Bar */}
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-4">
                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Script Name (for Library)
                </label>
                <input
                  type="text"
                  data-testid="p5js-save-name-input"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="e.g. Neon Particle Vortex"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Category
                </label>
                <input
                  type="text"
                  value={saveCategory}
                  onChange={(e) => setSaveCategory(e.target.value)}
                  placeholder="Generative"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={saveDescription}
                  onChange={(e) => setSaveDescription(e.target.value)}
                  placeholder="Optional description"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  data-testid="p5js-save-library-btn"
                  disabled={savingLib}
                  onClick={handleSaveToLibrary}
                  className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-pink-600 hover:bg-slate-800 dark:hover:bg-pink-500 text-white disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingLib ? 'Saving…' : 'Save'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'library' && (
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={libraryQuery}
                onChange={(e) => setLibraryQuery(e.target.value)}
                placeholder="Search saved p5.js scripts..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            {filteredLibrary.length === 0 ? (
              <div className="py-6 px-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
                No saved scripts in your library yet. Write or tweak a sketch in <strong>Custom Script</strong> and click <strong>Save</strong> to recall and play it across any page or post.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredLibrary.map((script) => {
                  const isActive = cfg.libraryScriptId === script.id;
                  return (
                    <div
                      key={script.id}
                      data-testid={`p5js-library-item-${script.id}`}
                      className={`p-2.5 rounded-lg border flex items-start justify-between gap-2 bg-white dark:bg-slate-900 ${
                        isActive
                          ? 'border-pink-500 ring-1 ring-pink-500/30'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {script.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {script.category || 'Custom'} · {script.heightPx || 440}px
                        </div>
                        {script.description && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                            {script.description}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRecallLibraryScript(script)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md bg-pink-600 hover:bg-pink-700 text-white cursor-pointer"
                        >
                          <Play className="w-2.5 h-2.5" /> Play
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${script.name} from library`}
                          onClick={() => handleDeleteLibraryScript(script)}
                          className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'presets' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {P5JS_BUILTIN_PRESETS.map((preset) => {
              const isSelected = cfg.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`p5js-preset-card-${preset.id}`}
                  onClick={() => handleApplyPreset(preset.id)}
                  className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer bg-white dark:bg-slate-900 ${
                    isSelected
                      ? 'border-pink-500 ring-1 ring-pink-500/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-pink-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-sm border border-slate-300 dark:border-slate-600 shrink-0"
                        style={{ backgroundColor: preset.backgroundColor }}
                      />
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {preset.name}
                      </span>
                    </span>
                    <span className="text-[10px] font-mono text-pink-600 dark:text-pink-400 shrink-0">
                      {preset.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Optional caption */}
      <div>
        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
          Caption (optional)
        </label>
        <input
          type="text"
          value={cfg.caption || ''}
          onChange={(e) => patch({ caption: e.target.value })}
          placeholder="Interactive generative sketch powered by self-hosted p5.js"
          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
      </div>
    </div>
  );
};
