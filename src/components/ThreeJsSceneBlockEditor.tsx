import React, { useMemo, useRef, useState } from 'react';
import {
  Box,
  Code2,
  FileCode2,
  Maximize2,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import type {
  ThreeJsBgMode,
  ThreeJsLightingPreset,
  ThreeJsSceneConfig,
  ThreeJsScenePreset,
  ThreeJsSceneSourceMode,
} from '../types/cms';
import {
  DEFAULT_CUSTOM_THREEJS_CODE,
  THREEJS_CUSTOM_CODE_MAX_CHARS,
  THREEJS_LIGHTING_PRESETS,
  THREEJS_SCENE_PRESETS,
  normalizeThreeJsSceneConfig,
} from '../utils/threeJsScene';
import { ThreeJsSceneCanvas } from './ThreeJsSceneCanvas';

const inputCls =
  'w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1';

export interface ThreeJsSceneBlockEditorProps {
  value?: Partial<ThreeJsSceneConfig>;
  onChange: (next: ThreeJsSceneConfig) => void;
}

export const ThreeJsSceneBlockEditor: React.FC<ThreeJsSceneBlockEditorProps> = ({
  value,
  onChange,
}) => {
  const cfg = useMemo(() => normalizeThreeJsSceneConfig(value), [value]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  const patch = (partial: Partial<ThreeJsSceneConfig>) =>
    onChange(normalizeThreeJsSceneConfig({ ...cfg, ...partial }));

  const switchSourceMode = (mode: ThreeJsSceneSourceMode) => {
    setImportNotice(null);
    if (mode === 'custom' && (!cfg.customCode || !cfg.customCode.trim())) {
      patch({
        sourceMode: 'custom',
        customCode: DEFAULT_CUSTOM_THREEJS_CODE,
        customCodeFilename: cfg.customCodeFilename || 'custom-scene.js',
      });
    } else {
      patch({ sourceMode: mode });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > THREEJS_CUSTOM_CODE_MAX_CHARS * 2) {
      setImportNotice('File exceeds the 64 KB custom Three.js script limit.');
      return;
    }
    try {
      const text = await file.text();
      if (!text.trim()) {
        setImportNotice('Selected file is empty.');
        return;
      }
      setImportNotice(`Imported "${file.name}" (${text.length.toLocaleString()} chars)`);
      patch({
        sourceMode: 'custom',
        customCode: text.slice(0, THREEJS_CUSTOM_CODE_MAX_CHARS),
        customCodeFilename: file.name,
      });
    } catch {
      setImportNotice('Could not read the selected file.');
    }
  };

  const isCustomMode = cfg.sourceMode === 'custom';

  return (
    <div className="space-y-4">
      {/* Live Interactive WebGL 3D Preview */}
      <ThreeJsSceneCanvas
        config={cfg}
        previewHeightPx={320}
        onRuntimeError={setRuntimeError}
      />

      {/* Scene Source Switcher (Built-in Presets vs Import Own Code) + Full Width Toggle */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5 text-indigo-500" />
              <span>3D Scene Source</span>
            </span>

            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-[11px]">
              <button
                type="button"
                onClick={() => switchSourceMode('preset')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 font-semibold cursor-pointer transition-colors ${
                  !isCustomMode
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>Built-in Presets</span>
              </button>
              <button
                type="button"
                onClick={() => switchSourceMode('custom')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 font-semibold cursor-pointer transition-colors ${
                  isCustomMode
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Code2 className="w-3 h-3" />
                <span>Import Own Code</span>
              </button>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-xs font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.fullWidth}
              onChange={(e) => patch({ fullWidth: e.target.checked })}
              className="rounded border-indigo-300 text-indigo-600 cursor-pointer"
            />
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Full Width (Edge-to-Edge)</span>
          </label>
        </div>

        {!isCustomMode ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {THREEJS_SCENE_PRESETS.map((p) => {
              const active = cfg.preset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => patch({ preset: p.id as ThreeJsScenePreset })}
                  className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100'
                      : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-semibold">{p.label}</div>
                  <div className="text-[10.5px] opacity-75 line-clamp-2 mt-0.5">{p.description}</div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".js,.mjs,.txt"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import .js / .mjs File</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImportNotice('Loaded interactive Torus Knot starter template.');
                    patch({
                      customCode: DEFAULT_CUSTOM_THREEJS_CODE,
                      customCodeFilename: 'starter-scene.js',
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Load Starter Template</span>
                </button>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {cfg.customCodeFilename && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    <FileCode2 className="w-3 h-3 text-indigo-500" />
                    {cfg.customCodeFilename}
                  </span>
                )}
                <span>{(cfg.customCode || '').length.toLocaleString()} / 64,000 chars</span>
              </div>
            </div>

            {importNotice && (
              <div className="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-700 dark:text-indigo-300">
                {importNotice}
              </div>
            )}

            {runtimeError && (
              <div
                role="alert"
                className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] font-mono text-rose-700 dark:text-rose-300"
              >
                {runtimeError}
              </div>
            )}

            <textarea
              aria-label="Custom Three.js JavaScript code"
              rows={11}
              spellCheck={false}
              value={cfg.customCode || ''}
              onChange={(e) => patch({ customCode: e.target.value })}
              placeholder={DEFAULT_CUSTOM_THREEJS_CODE}
              className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-950 text-sky-100 font-mono text-[11.5px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Variables in scope:{' '}
              <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                THREE, scene, camera, renderer, container, config, controls
              </code>
              . Standard <code className="font-mono">import * as THREE from &apos;three&apos;</code> lines are auto-handled. Return{' '}
              <code className="font-mono">(dt, elapsed) =&gt; {'{ ... }'}</code> or{' '}
              <code className="font-mono">{'{ update(dt, elapsed), dispose() }'}</code> for per-frame animation. Compiled directly into the exported <code className="font-mono">assets/three-scenes.js</code> module (zero eval, strict CSP).
            </p>
          </div>
        )}
      </div>

      {/* Materials, Colors & Background */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <Palette className="w-3.5 h-3.5 text-sky-500" />
            <span>Materials &amp; Surface Palette</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className={labelCls}>Primary Color</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={cfg.primaryColor}
                  onChange={(e) => patch({ primaryColor: e.target.value })}
                  className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={cfg.primaryColor}
                  onChange={(e) => patch({ primaryColor: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </label>
            <label className="block">
              <span className={labelCls}>Accent Emissive</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={cfg.accentColor}
                  onChange={(e) => patch({ accentColor: e.target.value })}
                  className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={cfg.accentColor}
                  onChange={(e) => patch({ accentColor: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-[11px]">
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Metalness</span>
                <span className="font-mono">{Math.round(cfg.metalness * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={cfg.metalness}
                onChange={(e) => patch({ metalness: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Roughness</span>
                <span className="font-mono">{Math.round(cfg.roughness * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={cfg.roughness}
                onChange={(e) => patch({ roughness: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>Background Mode</label>
              <select
                value={cfg.bgMode}
                onChange={(e) => patch({ bgMode: e.target.value as ThreeJsBgMode })}
                className={inputCls}
              >
                <option value="gradient">Radial Gradient</option>
                <option value="solid">Solid Color</option>
                <option value="transparent">Transparent</option>
              </select>
            </div>
            <label className="flex items-center gap-2 pt-5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.wireframe}
                onChange={(e) => patch({ wireframe: e.target.checked })}
              />
              <span>Wireframe Mode</span>
            </label>
          </div>

          {cfg.bgMode !== 'transparent' && (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className={labelCls}>Stage Color</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={cfg.bgColor}
                    onChange={(e) => patch({ bgColor: e.target.value })}
                    className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={cfg.bgColor}
                    onChange={(e) => patch({ bgColor: e.target.value })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </label>
              {cfg.bgMode === 'gradient' && (
                <label className="block">
                  <span className={labelCls}>Horizon Glow</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={cfg.bgSecondaryColor}
                      onChange={(e) => patch({ bgSecondaryColor: e.target.value })}
                      className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={cfg.bgSecondaryColor}
                      onChange={(e) => patch({ bgSecondaryColor: e.target.value })}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </label>
              )}
            </div>
          )}
        </div>

        {/* Lighting, Camera & HUD */}
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            <span>Lighting, Camera &amp; Motion</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>Lighting Rig</label>
              <select
                value={cfg.lightingPreset}
                onChange={(e) =>
                  patch({ lightingPreset: e.target.value as ThreeJsLightingPreset })
                }
                className={inputCls}
              >
                {THREEJS_LIGHTING_PRESETS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="space-y-1 text-[11px]">
              <span className="flex justify-between font-medium text-slate-600 dark:text-slate-300">
                <span>Height</span>
                <span className="font-mono">{cfg.heightPx}px</span>
              </span>
              <input
                type="range"
                min={280}
                max={820}
                step={20}
                value={cfg.heightPx}
                onChange={(e) => patch({ heightPx: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-[11px]">
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Rotation Speed</span>
                <span className="font-mono">{cfg.rotateSpeed.toFixed(2)}×</span>
              </span>
              <input
                type="range"
                min={0}
                max={2.5}
                step={0.05}
                value={cfg.rotateSpeed}
                onChange={(e) => patch({ rotateSpeed: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Camera FOV</span>
                <span className="font-mono">{cfg.cameraFov}°</span>
              </span>
              <input
                type="range"
                min={28}
                max={75}
                step={1}
                value={cfg.cameraFov}
                onChange={(e) => patch({ cameraFov: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-slate-700 dark:text-slate-200">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.autoRotate}
                onChange={(e) => patch({ autoRotate: e.target.checked })}
              />
              <span>Auto-Rotate</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.enableOrbit}
                onChange={(e) => patch({ enableOrbit: e.target.checked })}
              />
              <span>Drag Orbit</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.enableZoom}
                onChange={(e) => patch({ enableZoom: e.target.checked })}
              />
              <span>Scroll Zoom</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.showHudBadge}
                onChange={(e) => patch({ showHudBadge: e.target.checked })}
              />
              <span>Show HUD Label</span>
            </label>
          </div>

          {cfg.showHudBadge && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className={labelCls}>HUD Title</label>
                <input
                  type="text"
                  value={cfg.title}
                  onChange={(e) => patch({ title: e.target.value })}
                  placeholder="Interactive 3D Scene"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>HUD Subtitle</label>
                <input
                  type="text"
                  value={cfg.subtitle}
                  onChange={(e) => patch({ subtitle: e.target.value })}
                  placeholder="Drag to orbit · Scroll to zoom"
                  className={inputCls}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
        <Sliders className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
        <span>
          Exports with a self-contained local Three.js module — zero external CDN dependencies and strict CSP compliant.
        </span>
      </p>
    </div>
  );
};
