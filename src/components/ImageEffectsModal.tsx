import React, { useState } from 'react';
import { RotateCcw, Save, Scissors, Sliders, X } from 'lucide-react';
import type {
  ImageEffectPreset,
  ImageEffectsConfig,
  ImageFrameStyle,
  ImageHoverEffect,
} from '../types/cms';
import {
  buildImageFilterCss,
  DEFAULT_IMAGE_EFFECTS,
  getImageHoverClass,
  IMAGE_EFFECT_PRESETS,
  IMAGE_HOVER_EFFECT_OPTIONS,
  normalizeImageEffects,
} from '../utils/effects';
import { buildGeometricClipPath } from '../utils/masks';
import { GeometricMaskBuilder } from './GeometricMaskBuilder';

interface ImageEffectsModalProps {
  open: boolean;
  title: string;
  imageUrl: string;
  initialEffects?: ImageEffectsConfig;
  saving?: boolean;
  onSave: (effects: ImageEffectsConfig) => Promise<void> | void;
  onClose: () => void;
}

export const ImageEffectsModal: React.FC<ImageEffectsModalProps> = ({
  open,
  title,
  imageUrl,
  initialEffects,
  saving = false,
  onSave,
  onClose,
}) => {
  const [fx, setFx] = useState<ImageEffectsConfig>(() => normalizeImageEffects(initialEffects));
  const [activeTab, setActiveTab] = useState<'filters' | 'mask'>('filters');
  const [parallaxVars, setParallaxVars] = useState<React.CSSProperties>({});

  if (!open) return null;

  const filterCss = buildImageFilterCss(fx);
  const clipPathCss = buildGeometricClipPath(fx.geometricMask);

  const applyPreset = (preset: ImageEffectPreset) => {
    const p = IMAGE_EFFECT_PRESETS[preset];
    setFx((prev) => ({
      ...prev,
      preset,
      ...p.values,
    }));
  };

  const framePreviewClass =
    fx.frame === 'rounded'
      ? 'rounded-2xl overflow-hidden'
      : fx.frame === 'editorial-border'
        ? 'p-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700'
        : fx.frame === 'polaroid'
          ? 'p-3 pb-10 bg-white shadow-lg border border-slate-200 text-slate-900'
          : fx.frame === 'circle'
            ? 'rounded-full overflow-hidden aspect-square max-w-[260px] mx-auto'
            : 'rounded-lg overflow-hidden';

  const hoverCssClass = getImageHoverClass(fx.hoverEffect);

  const handlePreviewMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (fx.hoverEffect !== 'parallax') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setParallaxVars({
      ['--vsl-px' as string]: `${(-px * 16).toFixed(1)}px`,
      ['--vsl-py' as string]: `${(-py * 16).toFixed(1)}px`,
      ['--vsl-rx' as string]: `${(-py * 9).toFixed(1)}deg`,
      ['--vsl-ry' as string]: `${(px * 9).toFixed(1)}deg`,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Image Effects Studio for ${title}`}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Sliders className="w-4 h-4 text-blue-600 shrink-0" />
            <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
              Image Studio · {title}
            </h2>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('filters')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  activeTab === 'filters'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Filters &amp; Motion</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mask')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  activeTab === 'mask'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Geometric Mask</span>
                {fx.geometricMask?.enabled && (
                  <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400">ON</span>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFx({ ...DEFAULT_IMAGE_EFFECTS })}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset All</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => onSave(fx)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Apply & Save'}</span>
            </button>
            <button
              type="button"
              aria-label="Close image effects studio"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 max-h-[82vh] overflow-y-auto">
          {/* Live Interactive Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-100 dark:bg-slate-950 rounded-xl p-5 flex items-center justify-center min-h-[260px] sm:min-h-[320px] border border-slate-200 dark:border-slate-800">
              <div
                onMouseMove={handlePreviewMove}
                onMouseLeave={() => setParallaxVars({})}
                style={parallaxVars}
                className={`vsl-fx-wrap group relative w-full ${framePreviewClass} ${hoverCssClass}`}
              >
                <div className="relative overflow-hidden">
                  <img
                    src={imageUrl}
                    alt={title}
                    referrerPolicy="no-referrer"
                    style={{
                      filter: filterCss === 'none' ? undefined : filterCss,
                      clipPath: clipPathCss === 'none' ? undefined : clipPathCss,
                    }}
                    className="w-full max-h-72 object-cover transition-all duration-200"
                  />
                  {fx.vignette > 0 && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        clipPath: clipPathCss === 'none' ? undefined : clipPathCss,
                        boxShadow: `inset 0 0 ${Math.round(fx.vignette * 1.4)}px rgba(0,0,0,${(fx.vignette / 100).toFixed(2)})`,
                      }}
                    />
                  )}
                </div>
                {fx.frame === 'polaroid' && (
                  <div className="pt-2 text-center text-xs font-medium text-slate-700 truncate">
                    {title}
                  </div>
                )}
              </div>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div className="font-mono text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 break-all">
                filter: {filterCss}; · hover: {fx.hoverEffect} · frame: {fx.frame}
                {clipPathCss !== 'none' ? ` · mask: ${fx.geometricMask?.presetId || 'custom'}` : ''}
              </div>
              <p>Hover over the preview image to inspect interactive hover motion and mask clipping.</p>
            </div>
          </div>

          {/* Controls Column */}
          <div className="lg:col-span-7 space-y-5">
            {activeTab === 'mask' ? (
              <GeometricMaskBuilder
                imageUrl={imageUrl}
                imageAlt={title}
                filterCss={filterCss}
                mask={fx.geometricMask}
                onChange={(geometricMask) => setFx((prev) => ({ ...prev, geometricMask }))}
              />
            ) : (
              <>
                {/* Presets */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    Color &amp; Film Presets
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(IMAGE_EFFECT_PRESETS) as ImageEffectPreset[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => applyPreset(key)}
                        className={`px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          fx.preset === key
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {IMAGE_EFFECT_PRESETS[key].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tone & Filter Sliders */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {(
                    [
                      { key: 'brightness', label: 'Brightness', min: 50, max: 150, unit: '%' },
                      { key: 'contrast', label: 'Contrast', min: 50, max: 160, unit: '%' },
                      { key: 'saturate', label: 'Saturation', min: 0, max: 200, unit: '%' },
                      { key: 'blur', label: 'Soft Blur', min: 0, max: 10, unit: 'px' },
                      { key: 'grayscale', label: 'Grayscale', min: 0, max: 100, unit: '%' },
                      { key: 'sepia', label: 'Sepia Warmth', min: 0, max: 100, unit: '%' },
                      { key: 'hueRotate', label: 'Hue Shift', min: -180, max: 180, unit: '°' },
                      { key: 'vignette', label: 'Vignette', min: 0, max: 80, unit: '%' },
                    ] as const
                  ).map((ctrl) => (
                    <label key={ctrl.key} className="block text-xs text-slate-600 dark:text-slate-400">
                      <div className="flex items-center justify-between mb-1">
                        <span>{ctrl.label}</span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-900 dark:text-slate-200">
                          {fx[ctrl.key]}
                          {ctrl.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={ctrl.min}
                        max={ctrl.max}
                        value={fx[ctrl.key]}
                        onChange={(e) =>
                          setFx((prev) => ({
                            ...prev,
                            [ctrl.key]: Number(e.target.value),
                          }))
                        }
                        className="verselio-range w-full cursor-pointer"
                      />
                    </label>
                  ))}
                </div>

                {/* Hover Effect & Frame */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <label className="text-xs text-slate-600 dark:text-slate-400">
                    Hover Motion Effect
                    <select
                      value={fx.hoverEffect}
                      onChange={(e) =>
                        setFx((prev) => ({ ...prev, hoverEffect: e.target.value as ImageHoverEffect }))
                      }
                      className="mt-1 w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {IMAGE_HOVER_EFFECT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs text-slate-600 dark:text-slate-400">
                    Frame Presentation
                    <select
                      value={fx.frame}
                      onChange={(e) =>
                        setFx((prev) => ({ ...prev, frame: e.target.value as ImageFrameStyle }))
                      }
                      className="mt-1 w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="none">Edge-to-Edge</option>
                      <option value="rounded">Soft Rounded</option>
                      <option value="editorial-border">Editorial Mat Frame</option>
                      <option value="polaroid">Polaroid Print</option>
                      <option value="circle">Circular Portrait</option>
                    </select>
                  </label>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
