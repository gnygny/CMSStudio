import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Grid2x2, Layers, Sparkles, Wand2 } from 'lucide-react';
import type {
  ChromaticImageConfig,
  PixelImageConfig,
  VfxImageEffectConfig,
  VfxImageEffectId,
} from '../types/cms';
import {
  PIXEL_IMAGE_GRID_PRESETS,
  normalizePixelImageConfig,
} from '../utils/advancedBlocks';
import { normalizeChromaticImage } from '../utils/visualBlocks';
import { ChromaticImageControls } from './VisualBlocksEditors';
import {
  VFX_IMAGE_EFFECT_PRESETS,
  getVfxEffectPreset,
  normalizeVfxImageEffect,
  renderVfxImageCanvasFrame,
  type VfxImageEffectPresetMeta,
} from '../utils/vfxImageEffects';

interface ImageDisplayEffectsPanelProps {
  imageUrl?: string;
  pixelAnimation?: PixelImageConfig;
  chromaticEffect?: ChromaticImageConfig;
  vfxEffect?: VfxImageEffectConfig;
  onChangePixel: (next: PixelImageConfig) => void;
  onChangeChromatic: (next: ChromaticImageConfig) => void;
  onChangeVfx: (next: VfxImageEffectConfig) => void;
}

/**
 * Generates an offscreen vibrant studio photographic sample canvas so visual thumbnails
 * always look vivid even before an image URL is picked or if an external URL blocks Canvas readback.
 */
function createStudioSampleCanvas(width = 160, height = 104): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.5, '#1d4ed8');
  bg.addColorStop(1, '#7c3aed');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Warm sunset orb
  const sun = ctx.createRadialGradient(width * 0.72, height * 0.34, 4, width * 0.72, height * 0.34, width * 0.34);
  sun.addColorStop(0, '#fef08a');
  sun.addColorStop(0.45, '#f97316');
  sun.addColorStop(1, 'transparent');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, width, height);

  // Foreground geometric mountains & architectural silhouette
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.66);
  ctx.lineTo(width * 0.28, height * 0.38);
  ctx.lineTo(width * 0.56, height * 0.7);
  ctx.lineTo(width * 0.82, height * 0.44);
  ctx.lineTo(width, height * 0.62);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Crisp cyan horizon accent line
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width * 0.1, height * 0.78);
  ctx.lineTo(width * 0.9, height * 0.78);
  ctx.stroke();

  return c;
}

const VfxEffectThumbCanvas: React.FC<{
  preset: VfxImageEffectPresetMeta;
  source: HTMLImageElement | HTMLCanvasElement | null;
}> = ({ preset, source }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const thumbCfg = normalizeVfxImageEffect({
      enabled: true,
      effectId: preset.id,
      intensity: preset.defaultIntensity,
      speed: preset.defaultSpeed,
      scale: preset.defaultScale,
      angleDeg: preset.defaultAngleDeg,
      primaryColor: preset.defaultPrimaryColor,
      secondaryColor: preset.defaultSecondaryColor,
      trigger: 'always',
      interactivePointer: false,
    });
    try {
      renderVfxImageCanvasFrame(ctx, source, canvas.width, canvas.height, thumbCfg, 1.4, {
        x: 0.55,
        y: 0.45,
        active: false,
      });
    } catch {
      // Fallback safely if CORS image tainted readback
      const fallback = createStudioSampleCanvas(canvas.width, canvas.height);
      renderVfxImageCanvasFrame(ctx, fallback, canvas.width, canvas.height, thumbCfg, 1.4, {
        x: 0.55,
        y: 0.45,
        active: false,
      });
    }
  }, [preset, source]);

  return (
    <canvas
      ref={canvasRef}
      width={128}
      height={80}
      className="w-full h-14 object-cover rounded-md block bg-slate-950"
    />
  );
};

const VfxLiveStagePreview: React.FC<{
  cfg: VfxImageEffectConfig;
  source: HTMLImageElement | HTMLCanvasElement | null;
}> = ({ cfg, source }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    let lastDraw = 0;
    let isVisible = true;
    let fallbackCanvas: HTMLCanvasElement | null = null;

    let obs: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            isVisible = entry.isIntersecting;
          }
        },
        { threshold: 0.05 }
      );
      obs.observe(canvas);
    }

    const tick = (now: number) => {
      if (isVisible && (lastDraw === 0 || now - lastDraw >= 48)) {
        lastDraw = now;
        const elapsed = (now - start) / 1000;
        try {
          renderVfxImageCanvasFrame(
            ctx,
            fallbackCanvas || source,
            canvas.width,
            canvas.height,
            cfg,
            elapsed,
            pointerRef.current
          );
        } catch {
          if (!fallbackCanvas) {
            fallbackCanvas = createStudioSampleCanvas(canvas.width, canvas.height);
          }
          renderVfxImageCanvasFrame(
            ctx,
            fallbackCanvas,
            canvas.width,
            canvas.height,
            cfg,
            elapsed,
            pointerRef.current
          );
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      obs?.disconnect();
    };
  }, [cfg, source]);

  return (
    <div
      className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        if (!r.width || !r.height) return;
        pointerRef.current = {
          x: (e.clientX - r.left) / r.width,
          y: (e.clientY - r.top) / r.height,
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current = { ...pointerRef.current, active: false };
      }}
    >
      <canvas
        ref={canvasRef}
        width={480}
        height={220}
        data-testid="vfx-live-preview-canvas"
        className="w-full h-44 object-cover block"
      />
      <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-slate-950/75 text-[10px] font-mono text-sky-200 border border-white/15">
        {getVfxEffectPreset(cfg.effectId).label} · {cfg.intensity}% · {cfg.trigger}
      </div>
    </div>
  );
};

export const ImageDisplayEffectsPanel: React.FC<ImageDisplayEffectsPanelProps> = ({
  imageUrl,
  pixelAnimation,
  chromaticEffect,
  vfxEffect,
  onChangePixel,
  onChangeChromatic,
  onChangeVfx,
}) => {
  const pixelCfg = useMemo(() => normalizePixelImageConfig(pixelAnimation), [pixelAnimation]);
  const chromaticCfg = useMemo(() => normalizeChromaticImage(chromaticEffect), [chromaticEffect]);
  const vfxCfg = useMemo(() => normalizeVfxImageEffect(vfxEffect), [vfxEffect]);

  const anyActive = pixelCfg.enabled || chromaticCfg.enabled || vfxCfg.enabled;
  const [expanded, setExpanded] = useState<boolean>(anyActive);
  const [activeTab, setActiveTab] = useState<'vfx' | 'pixel' | 'chromatic'>(() =>
    vfxCfg.enabled ? 'vfx' : chromaticCfg.enabled ? 'chromatic' : pixelCfg.enabled ? 'pixel' : 'vfx'
  );
  const [vfxCategory, setVfxCategory] = useState<'All' | 'Glitch' | 'Optical' | 'Stylized' | 'Motion'>('All');
  const [sampleSource, setSampleSource] = useState<HTMLImageElement | HTMLCanvasElement | null>(null);

  // Load current image or fallback studio canvas for crisp thumbnails & live preview
  useEffect(() => {
    const fallback = createStudioSampleCanvas(240, 150);
    if (!imageUrl || !imageUrl.trim()) {
      setSampleSource(fallback);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setSampleSource(img);
    };
    img.onerror = () => {
      if (!cancelled) setSampleSource(fallback);
    };
    img.src = imageUrl;
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  const filteredPresets = useMemo(
    () =>
      vfxCategory === 'All'
        ? VFX_IMAGE_EFFECT_PRESETS
        : VFX_IMAGE_EFFECT_PRESETS.filter((p) => p.category === vfxCategory),
    [vfxCategory]
  );

  const selectVfxPreset = (effectId: VfxImageEffectId) => {
    const meta = getVfxEffectPreset(effectId);
    onChangeVfx(
      normalizeVfxImageEffect({
        ...vfxCfg,
        enabled: true,
        effectId: meta.id,
        intensity: meta.defaultIntensity,
        speed: meta.defaultSpeed,
        scale: meta.defaultScale,
        angleDeg: meta.defaultAngleDeg,
        primaryColor: meta.defaultPrimaryColor,
        secondaryColor: meta.defaultSecondaryColor,
      })
    );
  };

  const activeSummary = vfxCfg.enabled
    ? `VFX: ${getVfxEffectPreset(vfxCfg.effectId).label}`
    : chromaticCfg.enabled
      ? `Chromatic (${chromaticCfg.intensity}px)`
      : pixelCfg.enabled
        ? `Pixel Reveal (${pixelCfg.gridPreset})`
        : 'None active';

  return (
    <div
      data-testid="image-display-effects-group"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 overflow-hidden"
    >
      {/* Unified Group Header */}
      <button
        type="button"
        data-testid="image-display-effects-toggle"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 dark:hover:bg-slate-900/70 cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              Display Effects (VFX-JS 20 Shaders · Pixel Reveal · Chromatic RGB)
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Active: <span className="font-medium text-violet-700 dark:text-violet-300">{activeSummary}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 text-slate-500">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {expanded && (
        <div className="p-3.5 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
          {/* Grouped Effect Engine Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="display-fx-tab-vfx"
              onClick={() => setActiveTab('vfx')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                activeTab === 'vfx'
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>VFX-JS Effects (20)</span>
              {vfxCfg.enabled && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" aria-label="Enabled" />
              )}
            </button>
            <button
              type="button"
              data-testid="display-fx-tab-pixel"
              onClick={() => setActiveTab('pixel')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                activeTab === 'pixel'
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Grid2x2 className="w-3.5 h-3.5" />
              <span>Pixel Image Display</span>
              {pixelCfg.enabled && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" aria-label="Enabled" />
              )}
            </button>
            <button
              type="button"
              data-testid="display-fx-tab-chromatic"
              onClick={() => setActiveTab('chromatic')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                activeTab === 'chromatic'
                  ? 'bg-pink-600 border-pink-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Chromatic Image Effect</span>
              {chromaticCfg.enabled && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" aria-label="Enabled" />
              )}
            </button>
          </div>

          {/* TAB 1: 20 Customizable VFX-JS Effects with Visual Thumbnails */}
          {activeTab === 'vfx' && (
            <div className="space-y-3" data-testid="vfx-effects-panel">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid="vfx-enable-toggle"
                    checked={vfxCfg.enabled}
                    onChange={(e) => onChangeVfx({ ...vfxCfg, enabled: e.target.checked })}
                  />
                  <span>Enable VFX-JS Display Effect</span>
                </label>

                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-[11px]">
                  {(['All', 'Glitch', 'Optical', 'Stylized', 'Motion'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setVfxCategory(cat)}
                      className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                        vfxCategory === cat
                          ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Animated Preview */}
              {vfxCfg.enabled && (
                <VfxLiveStagePreview cfg={vfxCfg} source={sampleSource} />
              )}

              {/* Visual Thumbnail Selection Grid (20 VFX-JS Effects) */}
              <div
                data-testid="vfx-thumbnails-grid"
                className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2"
              >
                {filteredPresets.map((preset) => {
                  const selected = vfxCfg.enabled && vfxCfg.effectId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`vfx-thumb-${preset.id}`}
                      data-selected={selected ? 'true' : 'false'}
                      onClick={() => selectVfxPreset(preset.id)}
                      className={`group text-left p-1.5 rounded-lg border transition-all cursor-pointer bg-white dark:bg-slate-900 ${
                        selected
                          ? 'border-violet-600 ring-2 ring-violet-500/35'
                          : 'border-slate-200 dark:border-slate-800 hover:border-violet-400'
                      }`}
                    >
                      <VfxEffectThumbCanvas preset={preset} source={sampleSource} />
                      <div className="mt-1.5 px-0.5">
                        <div className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                          {preset.shortLabel}
                        </div>
                        <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          {preset.category}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Customization Sliders for Active VFX-JS Effect */}
              {vfxCfg.enabled && (
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      Customize: {getVfxEffectPreset(vfxCfg.effectId).label}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {getVfxEffectPreset(vfxCfg.effectId).description}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Intensity ({vfxCfg.intensity}%)
                      </label>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        value={vfxCfg.intensity}
                        onChange={(e) =>
                          onChangeVfx({ ...vfxCfg, intensity: Number(e.target.value) })
                        }
                        className="w-full accent-violet-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Speed ({vfxCfg.speed.toFixed(1)}x)
                      </label>
                      <input
                        type="range"
                        min={0.1}
                        max={3}
                        step={0.1}
                        value={vfxCfg.speed}
                        onChange={(e) =>
                          onChangeVfx({ ...vfxCfg, speed: Number(e.target.value) })
                        }
                        className="w-full accent-violet-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Scale / Density ({vfxCfg.scale})
                      </label>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        value={vfxCfg.scale}
                        onChange={(e) =>
                          onChangeVfx({ ...vfxCfg, scale: Number(e.target.value) })
                        }
                        className="w-full accent-violet-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Angle ({vfxCfg.angleDeg}°)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        value={vfxCfg.angleDeg}
                        onChange={(e) =>
                          onChangeVfx({ ...vfxCfg, angleDeg: Number(e.target.value) })
                        }
                        className="w-full accent-violet-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Primary Color</label>
                      <input
                        type="color"
                        value={vfxCfg.primaryColor}
                        onChange={(e) =>
                          onChangeVfx({ ...vfxCfg, primaryColor: e.target.value })
                        }
                        className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Secondary Color</label>
                      <input
                        type="color"
                        value={vfxCfg.secondaryColor}
                        onChange={(e) =>
                          onChangeVfx({ ...vfxCfg, secondaryColor: e.target.value })
                        }
                        className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Trigger Mode</label>
                      <select
                        value={vfxCfg.trigger}
                        onChange={(e) =>
                          onChangeVfx({
                            ...vfxCfg,
                            trigger: e.target.value as VfxImageEffectConfig['trigger'],
                          })
                        }
                        className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      >
                        <option value="always">Always Animated</option>
                        <option value="hover">On Hover</option>
                        <option value="scroll">Reveal on Scroll</option>
                      </select>
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={vfxCfg.interactivePointer}
                          onChange={(e) =>
                            onChangeVfx({ ...vfxCfg, interactivePointer: e.target.checked })
                          }
                        />
                        <span>Pointer Reactive</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Pixel Image Display Animation */}
          {activeTab === 'pixel' && (
            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pixelCfg.enabled}
                    onChange={(e) =>
                      onChangePixel({ ...pixelCfg, enabled: e.target.checked })
                    }
                  />
                  <span>Enable Pixel Image Display Animation</span>
                </label>
                {pixelCfg.enabled && (
                  <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400">
                    Grid {pixelCfg.gridPreset} · {pixelCfg.maxDelayMs}ms
                  </span>
                )}
              </div>
              {pixelCfg.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Pixel Grid</label>
                    <select
                      value={pixelCfg.gridPreset}
                      onChange={(e) =>
                        onChangePixel({
                          ...pixelCfg,
                          gridPreset: e.target.value as PixelImageConfig['gridPreset'],
                        })
                      }
                      className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    >
                      {Object.entries(PIXEL_IMAGE_GRID_PRESETS).map(([presetKey, meta]) => (
                        <option key={presetKey} value={presetKey}>
                          {meta.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Reveal Delay ({pixelCfg.maxDelayMs}ms)
                    </label>
                    <input
                      type="range"
                      min={200}
                      max={2000}
                      step={50}
                      value={pixelCfg.maxDelayMs}
                      onChange={(e) =>
                        onChangePixel({ ...pixelCfg, maxDelayMs: Number(e.target.value) })
                      }
                      className="w-full accent-blue-600"
                    />
                  </div>
                  <label className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer pt-4">
                    <input
                      type="checkbox"
                      checked={pixelCfg.grayscaleAnimation}
                      onChange={(e) =>
                        onChangePixel({ ...pixelCfg, grayscaleAnimation: e.target.checked })
                      }
                    />
                    <span>Grayscale → Color</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer pt-4">
                    <input
                      type="checkbox"
                      checked={pixelCfg.triggerOnScroll}
                      onChange={(e) =>
                        onChangePixel({ ...pixelCfg, triggerOnScroll: e.target.checked })
                      }
                    />
                    <span>Trigger on Scroll</span>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Chromatic Image Effect */}
          {activeTab === 'chromatic' && (
            <ChromaticImageControls
              value={chromaticCfg}
              onChange={(next) => onChangeChromatic(next)}
            />
          )}
        </div>
      )}
    </div>
  );
};
