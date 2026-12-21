import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  FolderOpen,
  Layers,
  Lightbulb,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import type {
  BackgroundBlockConfig,
  BackgroundBlockVariant,
  ChromaticImageConfig,
  DisintegratingGalleryConfig,
  DisintegratingGalleryMode,
  DisintegratingParticleStyle,
  DisintegratingTransitionStyle,
  LampEffectConfig,
  MediaItem,
  Pin3dCardTheme,
  Pin3dConfig,
} from '../types/cms';
import {
  BACKGROUND_THEME_PRESETS,
  BACKGROUND_VARIANT_LIST,
  DISINTEGRATING_PARTICLE_STYLES,
  DISINTEGRATING_TRANSITION_STYLES,
  normalizeBackgroundBlock,
  normalizeChromaticImage,
  normalizeDisintegratingGallery,
  normalizeLampEffect,
  normalizePin3d,
} from '../utils/visualBlocks';
import {
  isAnimatedGradientVariant,
  normalizeAnimatedGradient,
  renderAnimatedGradientLayerHtml,
} from '../utils/animatedGradients';
import { AnimatedGradientStudio } from './AnimatedGradientStudio';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

// ============================================================================
// 1. Background Studio Block Editor (14 variants + 20 customizable presets)
// ============================================================================

export function buildBackgroundPreviewStyle(cfg: BackgroundBlockConfig): React.CSSProperties {
  const base: React.CSSProperties = {
    backgroundColor: cfg.variant === 'blank' ? 'transparent' : cfg.baseColor,
    color: cfg.textColor,
    borderRadius: `${cfg.borderRadiusPx}px`,
  };
  if (cfg.variant === 'vector-grid') {
    base.backgroundImage = `linear-gradient(to right, ${cfg.primaryColor}44 1px, transparent 1px), linear-gradient(to bottom, ${cfg.primaryColor}44 1px, transparent 1px)`;
    base.backgroundSize = `${Math.max(14, Math.round(cfg.patternScale * 0.7))}px ${Math.max(14, Math.round(cfg.patternScale * 0.7))}px`;
  } else if (cfg.variant === 'grid-dots') {
    const s = Math.max(14, Math.round(cfg.patternScale * 0.7));
    base.backgroundImage = `radial-gradient(circle, ${cfg.secondaryColor} 1.6px, transparent 1.6px), linear-gradient(to right, ${cfg.primaryColor}33 1px, transparent 1px), linear-gradient(to bottom, ${cfg.primaryColor}33 1px, transparent 1px)`;
    base.backgroundSize = `${s}px ${s}px`;
  } else if (cfg.variant === 'vector-dots' || cfg.variant === 'dots-masked' || cfg.variant === 'dot-distortion-shader') {
    const s = Math.max(12, Math.round(cfg.patternScale * 0.65));
    base.backgroundImage = `radial-gradient(circle, ${cfg.primaryColor}cc 1.5px, transparent 1.5px)`;
    base.backgroundSize = `${s}px ${s}px`;
  } else if (cfg.variant === 'vector-lines' || cfg.variant === 'line-gradient-shader') {
    base.backgroundImage = `repeating-linear-gradient(-35deg, ${cfg.primaryColor}66 0 1.5px, transparent 1.5px ${Math.max(12, Math.round(cfg.patternScale * 0.65))}px)`;
  } else if (cfg.variant === 'spotlight-shader') {
    base.backgroundImage = `radial-gradient(ellipse 75% 65% at 50% 0%, ${cfg.primaryColor}88, ${cfg.secondaryColor}33 48%, transparent 78%)`;
  } else if (cfg.variant === 'ribbon-gradient-shader') {
    base.backgroundImage = `radial-gradient(ellipse 70% 50% at 22% 32%, ${cfg.primaryColor}80, transparent 62%), radial-gradient(ellipse 70% 50% at 80% 72%, ${cfg.secondaryColor}77, transparent 62%), linear-gradient(125deg, ${cfg.baseColor}, ${cfg.tertiaryColor}22)`;
  } else if (cfg.variant === 'noise-grid') {
    base.backgroundImage = `linear-gradient(to right, ${cfg.primaryColor}33 1px, transparent 1px), linear-gradient(to bottom, ${cfg.primaryColor}33 1px, transparent 1px), radial-gradient(circle at 50% 35%, ${cfg.secondaryColor}30, transparent 70%)`;
    base.backgroundSize = `22px 22px, 22px 22px, 100% 100%`;
  }
  return base;
}

export const BackgroundBlockEditor: React.FC<{
  value?: Partial<BackgroundBlockConfig>;
  media?: MediaItem[];
  embeddedMode?: boolean;
  onChange: (next: BackgroundBlockConfig) => void;
}> = ({ value, media = [], embeddedMode = false, onChange }) => {
  const cfg = normalizeBackgroundBlock(value);
  const [presetCat, setPresetCat] = useState<'All' | 'Shader' | 'Vector' | 'Grid' | 'Video' | 'Minimal'>('All');
  const [rippleHit, setRippleHit] = useState<number | null>(null);
  const [mediaPickTarget, setMediaPickTarget] = useState<'video' | 'poster' | null>(null);

  const patch = (partial: Partial<BackgroundBlockConfig>) =>
    onChange(normalizeBackgroundBlock({ ...cfg, ...partial }));

  const filteredPresets =
    presetCat === 'All'
      ? BACKGROUND_THEME_PRESETS
      : BACKGROUND_THEME_PRESETS.filter((p) => p.category === presetCat);

  const isAnimatedGrad = isAnimatedGradientVariant(cfg.variant);
  const resolvedAnimGrad = isAnimatedGrad
    ? normalizeAnimatedGradient({
        ...(cfg.animatedGradient || {}),
        mode: cfg.variant as import('../types/cms').AnimatedGradientMode,
        colors:
          cfg.animatedGradient?.colors && cfg.animatedGradient.colors.length >= 4
            ? cfg.animatedGradient.colors
            : [cfg.baseColor, cfg.primaryColor, cfg.secondaryColor, cfg.tertiaryColor],
        speed: cfg.animatedGradient?.speed ?? cfg.animationSpeed,
      })
    : null;

  const isShaderOrAnimated =
    cfg.variant !== 'solid-color' &&
    cfg.variant !== 'blank' &&
    cfg.variant !== 'video' &&
    !isAnimatedGrad;

  return (
    <div className="space-y-3">
      {/* Live Preview */}
      {!embeddedMode && (
      <div
        className={`relative overflow-hidden border border-slate-200 dark:border-slate-700 min-h-[168px] flex items-center justify-center p-5 ${
          cfg.variant === 'blank' ? 'border-dashed bg-slate-50/40 dark:bg-slate-950/30' : ''
        }`}
        style={buildBackgroundPreviewStyle(cfg)}
      >
        {resolvedAnimGrad && (
          <div
            className="absolute inset-0 pointer-events-none"
            dangerouslySetInnerHTML={{
              __html: renderAnimatedGradientLayerHtml(resolvedAnimGrad, `bg-ed-${cfg.variant}`),
            }}
          />
        )}
        {cfg.variant === 'video' && cfg.videoUrl && (
          <video
            src={cfg.videoUrl}
            poster={cfg.videoPosterUrl || undefined}
            muted
            loop
            playsInline
            autoPlay
            className="absolute inset-0 w-full h-full object-cover opacity-85"
          />
        )}
        {cfg.variant === 'ripple-boxes' && (
          <div className="absolute inset-0 grid grid-cols-10 grid-rows-4 gap-0.5 p-1">
            {Array.from({ length: 40 }, (_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Trigger ripple cell ${idx + 1}`}
                onClick={() => {
                  setRippleHit(idx);
                  window.setTimeout(() => setRippleHit(null), 350);
                }}
                className="rounded-sm border transition-all cursor-pointer"
                style={{
                  borderColor: `${cfg.primaryColor}33`,
                  backgroundColor:
                    rippleHit === idx ? `${cfg.primaryColor}77` : `${cfg.primaryColor}10`,
                  transform: rippleHit === idx ? 'scale(0.92)' : undefined,
                }}
              />
            ))}
          </div>
        )}
        {cfg.overlayOpacity > 0 && cfg.variant !== 'blank' && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundColor: '#020617', opacity: cfg.overlayOpacity }}
          />
        )}
        <div
          className={`relative z-10 max-w-md pointer-events-none ${
            cfg.textAlign === 'left'
              ? 'mr-auto text-left'
              : cfg.textAlign === 'right'
                ? 'ml-auto text-right'
                : 'mx-auto text-center'
          }`}
        >
          {cfg.heading && (
            <div className="text-base font-bold tracking-tight" style={{ color: cfg.textColor }}>
              {cfg.heading}
            </div>
          )}
          {cfg.subtitle && (
            <p className="text-xs opacity-85 mt-1 leading-relaxed" style={{ color: cfg.textColor }}>
              {cfg.subtitle}
            </p>
          )}
          {cfg.ctaLabel && (
            <span
              className="inline-block mt-2.5 px-3 py-1 rounded-md text-[11px] font-semibold"
              style={{ backgroundColor: cfg.primaryColor, color: '#090d16' }}
            >
              {cfg.ctaLabel}
            </span>
          )}
        </div>
      </div>
      )}

      {/* Variant & Behavior Row */}
      <div className={`grid grid-cols-1 ${embeddedMode ? 'sm:grid-cols-2' : 'sm:grid-cols-4'} gap-2 text-xs items-end`}>
        <label className="space-y-1 sm:col-span-2">
          <span className="font-medium text-slate-600 dark:text-slate-300">Background Type</span>
          <select
            value={cfg.variant}
            onChange={(e) => {
              const nextVariant = e.target.value as BackgroundBlockVariant;
              if (isAnimatedGradientVariant(nextVariant)) {
                patch({
                  variant: nextVariant,
                  animatedGradient: normalizeAnimatedGradient({
                    ...(cfg.animatedGradient || {}),
                    mode: nextVariant,
                  }),
                });
              } else {
                patch({ variant: nextVariant });
              }
            }}
            className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {(['Animated Gradients', 'Shaders & Video', 'Vectors & Grids', 'Interactive & Simple'] as const).map(
              (grp) => (
                <optgroup key={grp} label={grp}>
                  {BACKGROUND_VARIANT_LIST.filter((v) => v.group === grp).map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </optgroup>
              )
            )}
          </select>
        </label>

        {!embeddedMode && (
          <>
            <label className="space-y-1">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Height ({cfg.heightPx}px)
              </span>
              <input
                type="range"
                min={180}
                max={760}
                step={20}
                value={cfg.heightPx}
                onChange={(e) => patch({ heightPx: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-slate-600 dark:text-slate-300">Text Align</span>
              <select
                value={cfg.textAlign}
                onChange={(e) => patch({ textAlign: e.target.value as 'left' | 'center' | 'right' })}
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </label>
          </>
        )}
      </div>

      {/* Full Width Toggle */}
      {!embeddedMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={Boolean(cfg.fullWidth)}
              onChange={(e) => patch({ fullWidth: e.target.checked })}
            />
            <span>Full Width (Edge-to-Edge 100vw Breakout)</span>
          </label>
          <span className="text-[11px] text-slate-500">
            {cfg.fullWidth ? 'Spans entire viewport width on exported pages' : 'Matches article container width'}
          </span>
        </div>
      )}

      {/* Animated Gradient & Mesh Generator Studio */}
      {isAnimatedGrad && resolvedAnimGrad && (
        <div className="p-3 rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/20">
          <AnimatedGradientStudio
            value={resolvedAnimGrad}
            showModeSelector
            showPreview={false}
            compact
            onChange={(nextAg) =>
              patch({
                variant: nextAg.mode,
                animatedGradient: nextAg,
                baseColor: nextAg.colors[0] || cfg.baseColor,
                primaryColor: nextAg.colors[1] || cfg.primaryColor,
                secondaryColor: nextAg.colors[2] || cfg.secondaryColor,
                tertiaryColor: nextAg.colors[3] || cfg.tertiaryColor,
                animated: nextAg.speed > 0,
                animationSpeed: nextAg.speed,
              })
            }
          />
        </div>
      )}

      {/* Video URL Settings */}
      {cfg.variant === 'video' && (
        <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 space-y-2 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className="font-medium text-slate-600 dark:text-slate-300 block">
                Background Video URL (MP4 / WebM)
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="url"
                  value={cfg.videoUrl || ''}
                  onChange={(e) => patch({ videoUrl: e.target.value })}
                  placeholder="https://cdn.example.com/ambient-loop.mp4"
                  className="flex-1 min-w-0 px-2.5 py-1.5 font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setMediaPickTarget('video')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 whitespace-nowrap cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-blue-600" /> Library
                </button>
              </div>
            </div>
            <div className="space-y-1">
              <span className="font-medium text-slate-600 dark:text-slate-300 block">
                Poster Image URL (optional)
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="url"
                  value={cfg.videoPosterUrl || ''}
                  onChange={(e) => patch({ videoPosterUrl: e.target.value })}
                  placeholder="https://cdn.example.com/poster.jpg"
                  className="flex-1 min-w-0 px-2.5 py-1.5 font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setMediaPickTarget('poster')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 whitespace-nowrap cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-blue-600" /> Library
                </button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.videoMuted}
                onChange={(e) => patch({ videoMuted: e.target.checked })}
              />
              <span>Muted (required for autoplay)</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.videoLoop}
                onChange={(e) => patch({ videoLoop: e.target.checked })}
              />
              <span>Loop continuously</span>
            </label>
          </div>
        </div>
      )}

      {/* Animation & Pattern Controls */}
      {isShaderOrAnimated && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.animated}
              onChange={(e) => patch({ animated: e.target.checked })}
            />
            <span>Animated</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.interactive}
              onChange={(e) => patch({ interactive: e.target.checked })}
            />
            <span>Pointer Reactive</span>
          </label>
          <label className="space-y-0.5">
            <span className="text-[11px] text-slate-500">Speed ({cfg.animationSpeed}x)</span>
            <input
              type="range"
              min={0.25}
              max={2.5}
              step={0.15}
              value={cfg.animationSpeed}
              onChange={(e) => patch({ animationSpeed: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>
          <label className="space-y-0.5">
            <span className="text-[11px] text-slate-500">Scale ({cfg.patternScale}px)</span>
            <input
              type="range"
              min={14}
              max={72}
              step={2}
              value={cfg.patternScale}
              onChange={(e) => patch({ patternScale: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>
        </div>
      )}

      {/* Colors & Scrim */}
      <div className={`grid grid-cols-2 ${embeddedMode ? 'sm:grid-cols-5' : 'sm:grid-cols-6'} gap-2 text-xs`}>
        {[
          { key: 'baseColor' as const, label: 'Base' },
          { key: 'primaryColor' as const, label: 'Primary' },
          { key: 'secondaryColor' as const, label: 'Secondary' },
          { key: 'tertiaryColor' as const, label: 'Accent' },
          ...(!embeddedMode ? [{ key: 'textColor' as const, label: 'Text' }] : []),
        ].map((c) => (
          <label key={c.key} className="space-y-1">
            <span className="text-[11px] text-slate-500">{c.label}</span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={cfg[c.key].startsWith('#') ? cfg[c.key] : '#0f172a'}
                onChange={(e) => patch({ [c.key]: e.target.value })}
                className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
              />
              <span className="font-mono text-[10px] text-slate-500 truncate">{cfg[c.key]}</span>
            </div>
          </label>
        ))}
        <label className="space-y-1">
          <span className="text-[11px] text-slate-500">
            Scrim ({Math.round(cfg.overlayOpacity * 100)}%)
          </span>
          <input
            type="range"
            min={0}
            max={0.8}
            step={0.05}
            value={cfg.overlayOpacity}
            onChange={(e) => patch({ overlayOpacity: Number(e.target.value) })}
            className="w-full accent-blue-600 mt-1.5"
          />
        </label>
      </div>

      {/* Overlay Copy & CTA */}
      {!embeddedMode && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <input
            type="text"
            value={cfg.heading || ''}
            onChange={(e) => patch({ heading: e.target.value })}
            placeholder="Overlay heading (optional)"
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <input
            type="text"
            value={cfg.subtitle || ''}
            onChange={(e) => patch({ subtitle: e.target.value })}
            placeholder="Overlay subtitle (optional)"
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <input
            type="text"
            value={cfg.ctaLabel || ''}
            onChange={(e) => patch({ ctaLabel: e.target.value })}
            placeholder="CTA button label (optional)"
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <input
            type="text"
            value={cfg.ctaUrl || ''}
            onChange={(e) => patch({ ctaUrl: e.target.value })}
            placeholder="CTA URL (e.g. /store.html)"
            className="px-2.5 py-1.5 font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>
      )}

      {/* 20 Ready-Made Customizable Themed Backgrounds */}
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Layers className="w-3.5 h-3.5 text-blue-600" />
            <span>20 Ready-Made Themed Backgrounds</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {(['All', 'Shader', 'Vector', 'Grid', 'Video', 'Minimal'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setPresetCat(cat)}
                className={`px-2 py-0.5 text-[11px] font-medium rounded border cursor-pointer whitespace-nowrap shrink-0 ${
                  presetCat === cat
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
          {filteredPresets.map((preset) => {
            const pCfg = normalizeBackgroundBlock(preset.config);
            const active = cfg.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onChange(
                    normalizeBackgroundBlock({
                      ...cfg,
                      ...preset.config,
                      presetId: preset.id,
                    })
                  )
                }
                className={`text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                  active
                    ? 'border-blue-600 ring-2 ring-blue-500/25'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                }`}
              >
                <div
                  className="h-10 w-full border-b border-slate-200/30"
                  style={buildBackgroundPreviewStyle(pCfg)}
                />
                <div className="p-1.5 bg-white dark:bg-slate-900">
                  <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {preset.name}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">{preset.category}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      <MediaLibraryPickerModal
        open={mediaPickTarget !== null}
        media={media}
        accept={mediaPickTarget === 'video' ? 'video' : 'image'}
        title={
          mediaPickTarget === 'video'
            ? 'Choose Background Video from Media Library'
            : 'Choose Video Poster Image from Media Library'
        }
        selectedUrls={
          mediaPickTarget === 'video' && cfg.videoUrl
            ? [cfg.videoUrl]
            : mediaPickTarget === 'poster' && cfg.videoPosterUrl
              ? [cfg.videoPosterUrl]
              : []
        }
        onClose={() => setMediaPickTarget(null)}
        onSelect={(picked) => {
          if (!picked[0]) return;
          if (mediaPickTarget === 'video') patch({ videoUrl: picked[0].url });
          if (mediaPickTarget === 'poster') patch({ videoPosterUrl: picked[0].url });
        }}
      />
    </div>
  );
};

// ============================================================================
// 2. Lamp Effect Block Editor (Aceternity-inspired dual conic spotlight)
// ============================================================================

export const LampEffectBlockEditor: React.FC<{
  value?: Partial<LampEffectConfig>;
  onChange: (next: LampEffectConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeLampEffect(value);
  const patch = (partial: Partial<LampEffectConfig>) =>
    onChange(normalizeLampEffect({ ...cfg, ...partial }));

  return (
    <div className="space-y-3">
      {/* Live Lamp Preview */}
      <div
        className="relative overflow-hidden rounded-xl border border-slate-800 min-h-[175px] flex flex-col items-center justify-end p-5"
        style={{ backgroundColor: cfg.bgColor, color: cfg.textColor }}
      >
        {cfg.fullWidth && (
          <span className="absolute top-2.5 right-2.5 z-20 px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
            Full Width
          </span>
        )}
        <div
          className="absolute top-6 left-1/2 -translate-x-1/2 h-0.5 rounded-full"
          style={{
            width: `${Math.min(82, cfg.beamWidthPct)}%`,
            backgroundColor: cfg.lampColor,
            boxShadow: `0 0 24px 4px ${cfg.lampColor}, 0 0 56px 12px ${cfg.secondaryGlowColor}88`,
          }}
        />
        <div
          className="absolute top-6 left-1/2 -translate-x-1/2 w-3/4 h-28 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse 65% 85% at 50% 0%, ${cfg.lampColor}66, ${cfg.secondaryGlowColor}22 52%, transparent 80%)`,
            filter: 'blur(14px)',
          }}
        />
        <div
          className={`relative z-10 max-w-md w-full pt-12 ${
            cfg.textAlign === 'left'
              ? 'text-left'
              : cfg.textAlign === 'right'
                ? 'text-right'
                : 'text-center'
          }`}
        >
          {cfg.badgeText && (
            <div
              className="text-[10px] font-bold uppercase tracking-widest mb-1"
              style={{ color: cfg.secondaryGlowColor }}
            >
              {cfg.badgeText}
            </div>
          )}
          <div className="text-lg font-bold tracking-tight">{cfg.heading}</div>
          {cfg.subtitle && <p className="text-xs opacity-75 mt-1">{cfg.subtitle}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <label className="space-y-1">
          <span className="font-medium text-slate-600 dark:text-slate-300">Headline</span>
          <input
            type="text"
            value={cfg.heading}
            onChange={(e) => patch({ heading: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </label>
        <label className="space-y-1">
          <span className="font-medium text-slate-600 dark:text-slate-300">Kicker (optional)</span>
          <input
            type="text"
            value={cfg.badgeText || ''}
            onChange={(e) => patch({ badgeText: e.target.value })}
            placeholder="e.g. ARCHITECTURE SERIES"
            className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </label>
        <label className="space-y-1 sm:col-span-2">
          <span className="font-medium text-slate-600 dark:text-slate-300">Subtitle</span>
          <input
            type="text"
            value={cfg.subtitle || ''}
            onChange={(e) => patch({ subtitle: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </label>
        <input
          type="text"
          value={cfg.ctaLabel || ''}
          onChange={(e) => patch({ ctaLabel: e.target.value })}
          placeholder="CTA label (optional)"
          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
        <input
          type="text"
          value={cfg.ctaUrl || ''}
          onChange={(e) => patch({ ctaUrl: e.target.value })}
          placeholder="CTA URL (optional)"
          className="px-2.5 py-1.5 font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {[
          { key: 'lampColor' as const, label: 'Lamp Beam' },
          { key: 'secondaryGlowColor' as const, label: 'Glow Edge' },
          { key: 'bgColor' as const, label: 'Stage BG' },
          { key: 'textColor' as const, label: 'Text' },
        ].map((c) => (
          <label key={c.key} className="space-y-1">
            <span className="text-[11px] text-slate-500">{c.label}</span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={cfg[c.key]}
                onChange={(e) => patch({ [c.key]: e.target.value })}
                className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
              />
              <span className="font-mono text-[10px] text-slate-500">{cfg[c.key]}</span>
            </div>
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs items-center">
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Beam Width ({cfg.beamWidthPct}%)</span>
          <input
            type="range"
            min={35}
            max={90}
            value={cfg.beamWidthPct}
            onChange={(e) => patch({ beamWidthPct: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Height ({cfg.heightPx}px)</span>
          <input
            type="range"
            min={280}
            max={680}
            step={20}
            value={cfg.heightPx}
            onChange={(e) => patch({ heightPx: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <select
          aria-label="Lamp text alignment"
          value={cfg.textAlign}
          onChange={(e) => patch({ textAlign: e.target.value as 'left' | 'center' | 'right' })}
          className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          <option value="left">Align Left</option>
          <option value="center">Align Center</option>
          <option value="right">Align Right</option>
        </select>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.animateOnScroll}
            onChange={(e) => patch({ animateOnScroll: e.target.checked })}
          />
          <span>Illuminate on scroll</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer sm:col-span-2">
          <input
            type="checkbox"
            checked={Boolean(cfg.fullWidth)}
            onChange={(e) => patch({ fullWidth: e.target.checked })}
          />
          <span>Full Width (Edge-to-Edge)</span>
        </label>
      </div>
    </div>
  );
};

// ============================================================================
// 3. 3D Pin Perspective Card Editor (Aceternity-inspired)
// ============================================================================

const PIN_THEMES: Array<{ id: Pin3dCardTheme; label: string; bg: string; ink: string }> = [
  { id: 'obsidian', label: 'Obsidian', bg: '#090d16', ink: '#f8fafc' },
  { id: 'slate', label: 'Slate', bg: '#1e293b', ink: '#f8fafc' },
  { id: 'midnight', label: 'Midnight', bg: '#1e1b4b', ink: '#f8fafc' },
  { id: 'emerald', label: 'Emerald', bg: '#064e3b', ink: '#ecfdf5' },
  { id: 'amber', label: 'Amber', bg: '#451a03', ink: '#fffbeb' },
  { id: 'light', label: 'Gallery Light', bg: '#ffffff', ink: '#0f172a' },
];

export const Pin3dBlockEditor: React.FC<{
  value?: Partial<Pin3dConfig>;
  media: MediaItem[];
  onChange: (next: Pin3dConfig) => void;
}> = ({ value, media, onChange }) => {
  const cfg = normalizePin3d(value);
  const [hovered, setHovered] = useState(false);
  const [visualPickerOpen, setVisualPickerOpen] = useState(false);
  const patch = (partial: Partial<Pin3dConfig>) => onChange(normalizePin3d({ ...cfg, ...partial }));
  const themeMeta = PIN_THEMES.find((t) => t.id === cfg.theme) || PIN_THEMES[0];

  return (
    <div className="space-y-3">
      {/* Interactive 3D Hover Preview */}
      <div
        className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950/90 py-10 px-4 flex justify-center overflow-hidden"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="relative w-full max-w-[300px]" style={{ perspective: '900px' }}>
          <div
            className="flex flex-col items-center pointer-events-none transition-all duration-300 mb-1"
            style={{
              opacity: hovered ? 1 : 0.72,
              transform: hovered ? 'translateY(-6px)' : 'translateY(6px)',
            }}
          >
            <span
              className="px-3 py-0.5 rounded-full text-[11px] font-semibold bg-slate-950 text-white border"
              style={{ borderColor: cfg.accentColor }}
            >
              {cfg.pinLabel}
            </span>
            <span
              className="w-0.5 h-8"
              style={{
                background: `linear-gradient(to bottom, ${cfg.accentColor}, transparent)`,
              }}
            />
          </div>
          <div
            className="rounded-xl p-4 border transition-transform duration-500"
            style={{
              backgroundColor: themeMeta.bg,
              color: themeMeta.ink,
              borderColor: hovered ? cfg.accentColor : 'rgba(148,163,184,0.28)',
              transform: hovered ? `rotateX(${cfg.tiltAngleDeg}deg) scale(0.9)` : 'rotateX(0deg)',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-sm font-bold leading-snug">{cfg.title}</div>
              {(cfg.metricLabel || cfg.metricValue) && (
                <div className="text-right shrink-0">
                  <div className="text-[10px] opacity-70">{cfg.metricLabel}</div>
                  <div
                    className="text-xs font-mono font-bold tabular-nums"
                    style={{ color: cfg.accentColor }}
                  >
                    {cfg.metricValue}
                  </div>
                </div>
              )}
            </div>
            <p className="text-[11px] opacity-75 mt-1 mb-3 line-clamp-2">{cfg.description}</p>
            <div className="h-20 rounded-lg overflow-hidden border border-white/10">
              {cfg.imageUrl ? (
                <img
                  src={cfg.imageUrl}
                  alt={cfg.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full"
                  style={{
                    background: `linear-gradient(135deg, ${cfg.accentColor}, #4f46e5, #0f172a)`,
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <label className="space-y-1">
          <span className="font-medium text-slate-600 dark:text-slate-300">Pin Beacon Label</span>
          <input
            type="text"
            value={cfg.pinLabel}
            onChange={(e) => patch({ pinLabel: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </label>
        <label className="space-y-1">
          <span className="font-medium text-slate-600 dark:text-slate-300">Destination Link URL</span>
          <input
            type="text"
            value={cfg.href}
            onChange={(e) => patch({ href: e.target.value })}
            className="w-full px-2.5 py-1.5 font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </label>
        <label className="space-y-1">
          <span className="font-medium text-slate-600 dark:text-slate-300">Card Title</span>
          <input
            type="text"
            value={cfg.title}
            onChange={(e) => patch({ title: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </label>
        <div className="space-y-1">
          <span className="font-medium text-slate-600 dark:text-slate-300 block">Card Visual (optional)</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setVisualPickerOpen(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
              <span className="truncate">{cfg.imageUrl ? 'Change Visual from Library' : 'Choose Visual from Library'}</span>
            </button>
            {cfg.imageUrl && (
              <button
                type="button"
                onClick={() => patch({ imageUrl: '' })}
                className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <label className="space-y-1 sm:col-span-2">
          <span className="font-medium text-slate-600 dark:text-slate-300">Description</span>
          <input
            type="text"
            value={cfg.description}
            onChange={(e) => patch({ description: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </label>
        <input
          type="text"
          value={cfg.metricLabel || ''}
          onChange={(e) => patch({ metricLabel: e.target.value })}
          placeholder="Metric label (optional)"
          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
        <input
          type="text"
          value={cfg.metricValue || ''}
          onChange={(e) => patch({ metricValue: e.target.value })}
          placeholder="Metric value (optional)"
          className="px-2.5 py-1.5 font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs items-center">
        <select
          aria-label="3D Pin theme"
          value={cfg.theme}
          onChange={(e) => patch({ theme: e.target.value as Pin3dCardTheme })}
          className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          {PIN_THEMES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5">
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
          />
          <span className="text-[11px] text-slate-500">Accent</span>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Tilt ({cfg.tiltAngleDeg}°)</span>
          <input
            type="range"
            min={20}
            max={55}
            value={cfg.tiltAngleDeg}
            onChange={(e) => patch({ tiltAngleDeg: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <select
          aria-label="3D Pin alignment"
          value={cfg.align}
          onChange={(e) => patch({ align: e.target.value as 'left' | 'center' | 'right' })}
          className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          <option value="left">Left</option>
          <option value="center">Center</option>
          <option value="right">Right</option>
        </select>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showPulseRings}
            onChange={(e) => patch({ showPulseRings: e.target.checked })}
          />
          <span>Pulse rings</span>
        </label>
      </div>
      <MediaLibraryPickerModal
        open={visualPickerOpen}
        media={media}
        accept="image"
        title="Choose 3D Pin Card Visual"
        selectedUrls={cfg.imageUrl ? [cfg.imageUrl] : []}
        onClose={() => setVisualPickerOpen(false)}
        onSelect={(picked) => {
          if (picked[0]) patch({ imageUrl: picked[0].url });
        }}
      />
    </div>
  );
};

// ============================================================================
// 4. Disintegrating Gallery Block Editor
// ============================================================================

export const DisintegratingGalleryBlockEditor: React.FC<{
  value?: Partial<DisintegratingGalleryConfig>;
  media: MediaItem[];
  onChange: (next: DisintegratingGalleryConfig) => void;
}> = ({ value, media, onChange }) => {
  const cfg = normalizeDisintegratingGallery(value);
  const [pickerState, setPickerState] = useState<{ open: boolean; targetIdx: number | 'add' }>({
    open: false,
    targetIdx: 'add',
  });
  const [previewActive, setPreviewActive] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [dissolveTick, setDissolveTick] = useState(0);
  const [shattering, setShattering] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const patch = (partial: Partial<DisintegratingGalleryConfig>) =>
    onChange(normalizeDisintegratingGallery({ ...cfg, ...partial }));

  const addFromMediaList = (picked: MediaItem[]) => {
    const appended = picked.map((m, idx) => ({
      id: `dg-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      url: m.url,
      title: m.title,
      subtitle: m.caption || '',
      alt: m.alt || m.title,
    }));
    patch({ items: [...cfg.items, ...appended] });
  };

  const updateItem = (idx: number, field: 'title' | 'subtitle' | 'url', val: string) => {
    patch({
      items: cfg.items.map((it, i) => (i === idx ? { ...it, [field]: val } : it)),
    });
  };

  const moveItem = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= cfg.items.length) return;
    const next = [...cfg.items];
    const [picked] = next.splice(idx, 1);
    next.splice(target, 0, picked);
    patch({ items: next });
  };

  const removeItem = (idx: number) => {
    patch({ items: cfg.items.filter((_, i) => i !== idx) });
  };

  // Interactive canvas particle disintegration animation when Preview is open
  useEffect(() => {
    if (!previewActive || !canvasRef.current || cfg.items.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = (canvas.width = 480);
    const h = (canvas.height = 220);
    let rafId = 0;
    let progress = 0;
    const pSize = Math.max(3, Math.min(14, cfg.particleSize));
    const spread = Math.max(20, Math.min(150, cfg.scatterSpread));
    const dirSign = cfg.direction === 'right' ? 1 : -1;
    const pStyle = cfg.particleStyle || 'dust';
    const tStyle = cfg.transitionStyle || 'dissolve-burst';
    const glowAmt = cfg.glowIntensity ?? 0.65;
    const waveFreq = cfg.waveFrequency ?? 2.2;
    const primaryCol = cfg.accentColor || '#38bdf8';
    const secondaryCol = cfg.secondaryColor || '#a855f7';

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      phase: number;
      alt: boolean;
      delay: number;
    }> = [];
    const stepSize = pStyle === 'waves' ? pSize + 6 : pSize + 4;
    for (let y = 14; y < h - 14; y += stepSize) {
      for (let x = 20; x < w - 20; x += stepSize) {
        const edgeBias = cfg.direction === 'right' ? x / w : 1 - x / w;
        const radialBias = Math.hypot(x - w / 2, y - h / 2) / Math.hypot(w / 2, h / 2);
        const delay =
          tStyle === 'radial-wave' || tStyle === 'spiral-reassemble'
            ? radialBias * 0.55 + Math.random() * 0.15
            : edgeBias * 0.52 + Math.random() * 0.22;
        particles.push({
          x,
          y,
          vx: dirSign * (0.45 + Math.random() * 1.35) * (spread / 36),
          vy: (Math.random() - 0.5) * 1.55 * (spread / 45),
          phase: Math.random() * Math.PI * 2,
          alt: (x + y) % 2 === 0,
          delay,
        });
      }
    }

    const step = () => {
      ctx.clearRect(0, 0, w, h);
      progress += 0.017 * Math.max(0.35, cfg.speed);
      if (progress > 1.38) {
        setShattering(false);
        return;
      }
      if (pStyle === 'lights' || pStyle === 'plasma-rings' || tStyle === 'light-bloom') {
        ctx.globalCompositeOperation = 'lighter';
      } else {
        ctx.globalCompositeOperation = 'source-over';
      }
      for (const p of particles) {
        const local = Math.max(0, (progress - p.delay) / 0.72);
        if (local <= 0 || local >= 1) continue;
        const alpha = Math.max(0, (1 - local) * 0.92);
        let px = p.x + p.vx * local * 42;
        let py = p.y + p.vy * local * 38;
        if (tStyle === 'spiral-reassemble' || pStyle === 'vortex') {
          const ang = local * 5.2 + p.phase;
          px = p.x + Math.cos(ang) * local * spread * 0.45;
          py = p.y + Math.sin(ang) * local * spread * 0.45;
        } else if (tStyle === 'radial-wave' || pStyle === 'waves') {
          py += Math.sin(p.x * 0.04 * waveFreq + progress * 9 + p.phase) * 18 * local;
        } else if (tStyle === 'glitch-slice') {
          px += (Math.floor(p.y / 14) % 2 === 0 ? 1 : -1) * local * 48;
        }
        ctx.globalAlpha = alpha;
        const col = p.alt ? primaryCol : secondaryCol;
        if (pStyle === 'lights') {
          const rad = pSize * (1.1 + glowAmt * 1.2);
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * Math.min(0.45, 0.18 + glowAmt * 0.22);
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = alpha * 0.9;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1.2, rad * 0.36), 0, Math.PI * 2);
          ctx.fill();
        } else if (pStyle === 'waves') {
          ctx.strokeStyle = col;
          ctx.lineWidth = Math.max(1.5, pSize * 0.35);
          ctx.beginPath();
          ctx.moveTo(px - pSize, py);
          ctx.quadraticCurveTo(px, py - pSize * 0.8, px + pSize, py);
          ctx.stroke();
        } else if (pStyle === 'sparks') {
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - p.vx * 8, py - p.vy * 8);
          ctx.stroke();
        } else if (pStyle === 'shards') {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(px, py - pSize * 0.7);
          ctx.lineTo(px + pSize * 0.7, py + pSize * 0.5);
          ctx.lineTo(px - pSize * 0.6, py + pSize * 0.3);
          ctx.closePath();
          ctx.fill();
        } else if (pStyle === 'plasma-rings') {
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(px, py, pSize * (0.6 + local * 1.1), 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = col;
          ctx.fillRect(px, py, pSize, pSize);
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = requestAnimationFrame(step);
    };

    if (shattering) {
      rafId = requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, w, h);
    }

    return () => cancelAnimationFrame(rafId);
  }, [
    previewActive,
    shattering,
    dissolveTick,
    cfg.particleSize,
    cfg.scatterSpread,
    cfg.speed,
    cfg.direction,
    cfg.particleStyle,
    cfg.transitionStyle,
    cfg.accentColor,
    cfg.secondaryColor,
    cfg.glowIntensity,
    cfg.waveFrequency,
    cfg.items.length,
  ]);

  const triggerDisintegratePreview = (nextIndex?: number) => {
    setShattering(true);
    setDissolveTick((t) => t + 1);
    if (typeof nextIndex === 'number' && cfg.items.length > 0) {
      window.setTimeout(() => {
        setPreviewIdx(((nextIndex % cfg.items.length) + cfg.items.length) % cfg.items.length);
      }, 220);
    }
  };

  const activePreviewItem = cfg.items[previewIdx % Math.max(1, cfg.items.length)];

  return (
    <div className="space-y-3">
      {/* Live Strip Preview + Interactive Preview Button */}
      <div
        className="relative rounded-xl overflow-hidden border border-slate-800 p-4"
        style={{ backgroundColor: cfg.bgColor }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <div className="text-sm font-semibold text-white">{cfg.heading}</div>
            {cfg.subtitle && <div className="text-[11px] text-slate-400">{cfg.subtitle}</div>}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-slate-300 tabular-nums">
              {cfg.items.length} frames · {cfg.particleStyle || 'dust'} · {cfg.transitionStyle || 'dissolve-burst'}
            </span>
            <button
              type="button"
              onClick={() => {
                const nextOpen = !previewActive;
                setPreviewActive(nextOpen);
                if (nextOpen && cfg.items.length > 0) {
                  setShattering(true);
                  setDissolveTick((t) => t + 1);
                }
              }}
              aria-pressed={previewActive}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                previewActive
                  ? 'bg-blue-600 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{previewActive ? 'Close Preview' : 'Preview'}</span>
            </button>
          </div>
        </div>

        {previewActive ? (
          <div className="space-y-2.5">
            <div className="relative rounded-xl overflow-hidden border border-white/15 bg-slate-950 h-56 flex items-center justify-center">
              {activePreviewItem ? (
                <>
                  <img
                    src={activePreviewItem.url}
                    alt={activePreviewItem.alt || activePreviewItem.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-all duration-500 ${
                      shattering ? 'opacity-35 scale-105 blur-[2px]' : 'opacity-100 scale-100'
                    }`}
                  />
                  <canvas
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  />
                  {cfg.showCaptions && (
                    <div className="absolute inset-x-0 bottom-0 px-3.5 py-2 bg-gradient-to-t from-slate-950/90 to-transparent text-white flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold">{activePreviewItem.title}</div>
                        <div className="text-[10px] font-mono text-slate-300">
                          Mode: {cfg.mode} · Frame {(previewIdx % cfg.items.length) + 1} / {cfg.items.length}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => triggerDisintegratePreview()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          <Play className="w-3 h-3" /> Dissolve
                        </button>
                        {cfg.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => triggerDisintegratePreview(previewIdx + 1)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-[11px] font-medium text-white cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Next Frame
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xs text-slate-400">
                  Add at least one image from the Media Library to preview disintegration.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="relative flex items-center gap-3 overflow-x-auto pb-1">
            {cfg.items.length === 0 ? (
              <div className="w-full py-8 text-center text-xs text-slate-400 border border-dashed border-slate-700 rounded-lg">
                Add images from your Media Library below to build the disintegrating gallery.
              </div>
            ) : (
              cfg.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="shrink-0 w-36 rounded-lg overflow-hidden border border-white/15 bg-slate-900"
                  style={{
                    opacity: idx === 0 || idx === cfg.items.length - 1 ? 0.68 : 1,
                  }}
                >
                  <img
                    src={item.url}
                    alt={item.alt || item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-24 object-cover"
                  />
                  {cfg.showCaptions && (
                    <div className="px-2 py-1 text-[11px] text-slate-200 truncate">{item.title}</div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <input
          type="text"
          value={cfg.heading || ''}
          onChange={(e) => patch({ heading: e.target.value })}
          placeholder="Gallery title"
          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
        <input
          type="text"
          value={cfg.subtitle || ''}
          onChange={(e) => patch({ subtitle: e.target.value })}
          placeholder="Gallery subtitle"
          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
      </div>

      {/* Customizable Particle Styles, Transitions & Motion Settings */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60">
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Interaction Mode</span>
          <select
            value={cfg.mode}
            onChange={(e) => patch({ mode: e.target.value as DisintegratingGalleryMode })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="edge-dissolve">Edge Dissolve Stream</option>
            <option value="scroll-strip">Continuous Drift Strip</option>
            <option value="click-shatter">Click to Shatter</option>
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Particle Style</span>
          <select
            value={cfg.particleStyle || 'dust'}
            onChange={(e) => patch({ particleStyle: e.target.value as DisintegratingParticleStyle })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {DISINTEGRATING_PARTICLE_STYLES.map((st) => (
              <option key={st.id} value={st.id}>
                {st.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Transition Style</span>
          <select
            value={cfg.transitionStyle || 'dissolve-burst'}
            onChange={(e) =>
              patch({ transitionStyle: e.target.value as DisintegratingTransitionStyle })
            }
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {DISINTEGRATING_TRANSITION_STYLES.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Direction</span>
          <select
            value={cfg.direction}
            onChange={(e) => patch({ direction: e.target.value as 'left' | 'right' })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="left">Right → Left</option>
            <option value="right">Left → Right</option>
          </select>
        </label>

        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Particle Size ({cfg.particleSize}px)</span>
          <input
            type="range"
            min={3}
            max={14}
            value={cfg.particleSize}
            onChange={(e) => patch({ particleSize: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Scatter ({cfg.scatterSpread}px)</span>
          <input
            type="range"
            min={20}
            max={150}
            step={4}
            value={cfg.scatterSpread}
            onChange={(e) => patch({ scatterSpread: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Edge Zone ({cfg.edgeThresholdPct}%)</span>
          <input
            type="range"
            min={10}
            max={40}
            value={cfg.edgeThresholdPct}
            onChange={(e) => patch({ edgeThresholdPct: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Speed ({cfg.speed}x)</span>
          <input
            type="range"
            min={0.25}
            max={2.5}
            step={0.15}
            value={cfg.speed}
            onChange={(e) => patch({ speed: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>

        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">
            Light Glow ({Math.round((cfg.glowIntensity ?? 0.65) * 100)}%)
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={cfg.glowIntensity ?? 0.65}
            onChange={(e) => patch({ glowIntensity: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">
            Wave Frequency ({(cfg.waveFrequency ?? 2.2).toFixed(1)})
          </span>
          <input
            type="range"
            min={0.5}
            max={6}
            step={0.1}
            value={cfg.waveFrequency ?? 2.2}
            onChange={(e) => patch({ waveFrequency: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Stage Height ({cfg.heightPx}px)</span>
          <input
            type="range"
            min={260}
            max={560}
            step={20}
            value={cfg.heightPx}
            onChange={(e) => patch({ heightPx: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <div className="flex items-center gap-2 pt-3">
          <label className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <span>Glow</span>
            <input
              type="color"
              value={cfg.accentColor || '#38bdf8'}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="w-6 h-6 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
            />
          </label>
          <label className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <span>2nd</span>
            <input
              type="color"
              value={cfg.secondaryColor || '#a855f7'}
              onChange={(e) => patch({ secondaryColor: e.target.value })}
              className="w-6 h-6 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
            />
          </label>
        </div>

        <div className="col-span-2 sm:col-span-4 flex flex-wrap items-center gap-4 pt-1 border-t border-slate-200/70 dark:border-slate-800">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.showCaptions}
              onChange={(e) => patch({ showCaptions: e.target.checked })}
            />
            <span>Captions</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.pauseOnHover}
              onChange={(e) => patch({ pauseOnHover: e.target.checked })}
            />
            <span>Hover pause</span>
          </label>
        </div>
      </div>

      {/* Add from Media Library Popup */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[11px] font-medium text-slate-500">
          Frames ({cfg.items.length}) — select one or several images from your Media Library
        </span>
        <button
          type="button"
          onClick={() => setPickerState({ open: true, targetIdx: 'add' })}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>Add Frames from Media Library</span>
        </button>
      </div>

      {/* Items List */}
      {cfg.items.length > 0 && (
        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
          {cfg.items.map((it, idx) => (
            <div
              key={it.id}
              className="flex items-center gap-2 p-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            >
              <img
                src={it.url}
                alt={it.title}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded object-cover shrink-0 border border-slate-200 dark:border-slate-700"
              />
              <input
                type="text"
                value={it.title}
                onChange={(e) => updateItem(idx, 'title', e.target.value)}
                placeholder="Frame title"
                className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => setPickerState({ open: true, targetIdx: idx })}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer whitespace-nowrap"
              >
                <FolderOpen className="w-3 h-3 text-blue-600" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                aria-label={`Move frame ${idx + 1} up`}
                onClick={() => moveItem(idx, -1)}
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Move frame ${idx + 1} down`}
                onClick={() => moveItem(idx, 1)}
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Remove frame ${it.title}`}
                onClick={() => removeItem(idx)}
                className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <MediaLibraryPickerModal
        open={pickerState.open}
        media={media}
        accept="image"
        multiple={pickerState.targetIdx === 'add'}
        title={
          pickerState.targetIdx === 'add'
            ? 'Add Disintegrating Gallery Frames'
            : `Replace Frame #${Number(pickerState.targetIdx) + 1}`
        }
        selectedUrls={
          typeof pickerState.targetIdx === 'number' && cfg.items[pickerState.targetIdx]?.url
            ? [cfg.items[pickerState.targetIdx].url]
            : []
        }
        onClose={() => setPickerState((p) => ({ ...p, open: false }))}
        onSelect={(picked) => {
          if (pickerState.targetIdx === 'add') {
            addFromMediaList(picked);
          } else if (picked[0]) {
            updateItem(pickerState.targetIdx, 'url', picked[0].url);
          }
        }}
      />
    </div>
  );
};

// ============================================================================
// 5. Chromatic Image Effect Controls (embedded inside Picture block)
// ============================================================================

export const ChromaticImageControls: React.FC<{
  value?: Partial<ChromaticImageConfig>;
  onChange: (next: ChromaticImageConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeChromaticImage(value);
  const patch = (partial: Partial<ChromaticImageConfig>) =>
    onChange(normalizeChromaticImage({ ...cfg, ...partial }));

  return (
    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-100 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.enabled}
            onChange={(e) => patch({ enabled: e.target.checked })}
          />
          <Sparkles className="w-3.5 h-3.5 text-fuchsia-500" />
          <span>Chromatic Image Effect (RGB Aberration &amp; 3D Shift)</span>
        </label>
        {cfg.enabled && (
          <span className="text-[11px] font-mono text-fuchsia-600 dark:text-fuchsia-400 tabular-nums">
            {cfg.intensity}px · {cfg.trigger}
          </span>
        )}
      </div>

      {cfg.enabled && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
          <label className="space-y-0.5">
            <span className="text-[11px] text-slate-500">Trigger</span>
            <select
              value={cfg.trigger}
              onChange={(e) => patch({ trigger: e.target.value as 'hover' | 'always' | 'scroll' })}
              className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="hover">On Hover / Pointer</option>
              <option value="always">Always Active</option>
              <option value="scroll">Reveal on Scroll</option>
            </select>
          </label>
          <label className="space-y-0.5">
            <span className="text-[11px] text-slate-500">RGB Split ({cfg.intensity}px)</span>
            <input
              type="range"
              min={2}
              max={24}
              value={cfg.intensity}
              onChange={(e) => patch({ intensity: Number(e.target.value) })}
              className="w-full accent-fuchsia-600"
            />
          </label>
          <label className="space-y-0.5">
            <span className="text-[11px] text-slate-500">Split Angle ({cfg.angleDeg}°)</span>
            <input
              type="range"
              min={-180}
              max={180}
              step={5}
              value={cfg.angleDeg}
              onChange={(e) => patch({ angleDeg: Number(e.target.value) })}
              className="w-full accent-fuchsia-600"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.tilt3d}
              onChange={(e) => patch({ tilt3d: e.target.checked })}
            />
            <span>3D Pointer Tilt</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.displacementWave}
              onChange={(e) => patch({ displacementWave: e.target.checked })}
            />
            <span>Wave Drift</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.glowOnHover}
              onChange={(e) => patch({ glowOnHover: e.target.checked })}
            />
            <span>Chromatic Glow</span>
          </label>
        </div>
      )}
    </div>
  );
};

// Unused icons kept exported for clean tree-shakeable palette headers if needed
export const VISUAL_BLOCK_ICONS = {
  background: Layers,
  lamp_effect: Lightbulb,
  pin_3d: MapPin,
  disintegrating_gallery: Wand2,
};
