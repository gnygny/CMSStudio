import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import type {
  MediaItem,
  VideoHeroConfig,
  VideoHeroEasing,
  VideoHeroHeightPreset,
  VideoHeroOverlayStyle,
  VideoHeroTextAlign,
  VideoHeroTextAnimation,
  VideoHeroTextFont,
  VideoHeroTextOverlayConfig,
  VideoHeroTextPosition,
  VideoHeroTransitionEffect,
} from '../types/cms';
import {
  VIDEO_HERO_HEIGHT_PRESETS,
  VIDEO_HERO_OVERLAY_STYLES,
  VIDEO_HERO_TEXT_ANIMATIONS,
  VIDEO_HERO_TRANSITION_EFFECTS,
  normalizeVideoHeroConfig,
  resolveVideoHeroEasingCss,
  resolveVideoHeroFontStack,
  resolveVideoHeroOverlayBackground,
} from '../utils/videoHero';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

const cardCls =
  'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4';
const sectionCls =
  'pt-3.5 border-t border-slate-200/80 dark:border-slate-800 space-y-3';
const inputCls =
  'w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-medium text-slate-600 dark:text-slate-300';

export interface VideoHeroBlockEditorProps {
  value?: Partial<VideoHeroConfig>;
  media: MediaItem[];
  onChange: (next: VideoHeroConfig) => void;
}

export const VideoHeroBlockEditor: React.FC<VideoHeroBlockEditorProps> = ({
  value,
  media,
  onChange,
}) => {
  const cfg = useMemo(() => normalizeVideoHeroConfig(value), [value]);
  const [pickerTarget, setPickerTarget] = useState<'video' | 'poster' | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);
  const [active, setActive] = useState(true);
  const [fadingOut, setFadingOut] = useState(false);
  const [seamDip, setSeamDip] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prevTimeRef = useRef(0);

  const patch = (partial: Partial<VideoHeroConfig>) =>
    onChange(normalizeVideoHeroConfig({ ...cfg, ...partial }));

  const patchText = (partial: Partial<VideoHeroTextOverlayConfig>) =>
    onChange(
      normalizeVideoHeroConfig({
        ...cfg,
        textOverlay: { ...cfg.textOverlay, ...partial },
      })
    );

  const libraryVideos = useMemo(
    () =>
      media.filter(
        (m) => m.kind === 'video' || /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(m.url)
      ),
    [media]
  );

  const selectedVideoItem = useMemo(
    () => media.find((m) => m.url === cfg.videoUrl),
    [media, cfg.videoUrl]
  );

  const triggerReplay = () => {
    setFadingOut(false);
    setSeamDip(false);
    setActive(false);
    setReplayNonce((n) => n + 1);
    const v = videoRef.current;
    if (v) {
      try {
        v.currentTime = 0;
        v.playbackRate = cfg.playbackRate;
        v.play().catch(() => {});
      } catch {
        // Ignore seek failures while video metadata is still loading
      }
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setActive(true);
      });
    });
  };

  // Re-trigger preview entrance when key transition or text animation settings change
  useEffect(() => {
    setFadingOut(false);
    setSeamDip(false);
    setActive(false);
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setActive(true));
    });
    return () => cancelAnimationFrame(id);
  }, [
    cfg.transitionEffect,
    cfg.fadeIn,
    cfg.textOverlay.enabled,
    cfg.textOverlay.animation,
    cfg.videoUrl,
  ]);

  // Keep preview playbackRate and muted controls-free state synced
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.controls = false;
    v.muted = true;
    try {
      v.playbackRate = cfg.playbackRate;
    } catch {
      // Ignore unsupported rate
    }
    v.play().catch(() => {});
  }, [cfg.videoUrl, cfg.playbackRate, cfg.loop, replayNonce]);

  const handleVideoTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    const dur = v.duration;
    const cur = v.currentTime;
    if (!Number.isFinite(dur) || dur <= 0) return;

    if (cfg.loop && prevTimeRef.current > dur * 0.6 && cur < Math.min(0.6, dur * 0.25)) {
      setFadingOut(false);
      setSeamDip(false);
      if (cfg.textOverlay.enabled && cfg.textOverlay.loopTextAnimation) {
        setActive(false);
        requestAnimationFrame(() => requestAnimationFrame(() => setActive(true)));
      }
    }
    prevTimeRef.current = cur;

    const remainingMs = (dur - cur) * 1000;
    if (cfg.fadeOut) {
      setFadingOut(remainingMs <= cfg.fadeOutDurationMs);
    } else if (fadingOut) {
      setFadingOut(false);
    }
    if (cfg.transitionEffect === 'crossfade-loop' && cfg.loop) {
      setSeamDip(remainingMs <= 480);
    } else if (seamDip) {
      setSeamDip(false);
    }
  };

  const txt = cfg.textOverlay;
  const scrimBg = resolveVideoHeroOverlayBackground(cfg);
  const previewHeight =
    cfg.heightPreset === 'custom'
      ? Math.max(140, Math.min(440, Math.round(cfg.customHeightPx * 0.6)))
      : cfg.heightPreset === 'compact'
        ? 240
        : cfg.heightPreset === 'tall' || cfg.heightPreset === 'viewport'
          ? 340
          : 290;

  const justifyContent =
    txt.position === 'top' ? 'flex-start' : txt.position === 'bottom' ? 'flex-end' : 'center';
  const alignItems =
    txt.align === 'left' ? 'flex-start' : txt.align === 'right' ? 'flex-end' : 'center';

  const previewVars = {
    '--vsl-vh-h': `${previewHeight}px`,
    '--vsl-vh-radius': `${cfg.fullBleed ? 0 : cfg.borderRadiusPx}px`,
    '--vsl-vh-fit': cfg.objectFit,
    '--vsl-vh-tr-ms': `${cfg.transitionDurationMs}ms`,
    '--vsl-vh-fade-in-ms': `${cfg.fadeInDurationMs}ms`,
    '--vsl-vh-fade-out-ms': `${cfg.fadeOutDurationMs}ms`,
    '--vsl-vh-ease': resolveVideoHeroEasingCss(cfg.transitionEasing),
    '--vsl-vh-txt-delay': `${txt.animationDelayMs}ms`,
    '--vsl-vh-txt-dur': `${txt.animationDurationMs}ms`,
    '--vsl-vh-txt-stagger': `${txt.staggerMs}ms`,
    '--vsl-vh-txt-font': resolveVideoHeroFontStack(txt.fontFamily),
    '--vsl-vh-title-size': `${Math.min(txt.headlineSizePx, 44)}px`,
    '--vsl-vh-title-weight': txt.headlineWeight,
    '--vsl-vh-sub-size': `${Math.min(txt.subtitleSizePx, 17)}px`,
    '--vsl-vh-title-color': txt.titleColor,
    '--vsl-vh-sub-color': txt.subtitleColor,
    '--vsl-vh-accent': txt.accentColor,
    '--vsl-vh-pad-x': `${Math.min(txt.paddingX, 36)}px`,
    '--vsl-vh-pad-y': `${Math.min(txt.paddingY, 32)}px`,
    '--vsl-vh-max-w': `${txt.maxWidthPx}px`,
  } as React.CSSProperties;

  const previewClassNames = [
    'vsl-vh',
    `vsl-vh-tr-${cfg.transitionEffect}`,
    cfg.fadeIn ? 'vsl-vh-has-fade-in' : '',
    cfg.fadeOut ? 'vsl-vh-has-fade-out' : '',
    txt.enabled ? `vsl-vh-txt-${txt.animation}` : '',
    txt.enabled && txt.textShadow ? 'vsl-vh-txt-shadow' : '',
    active ? 'is-vh-active' : '',
    fadingOut ? 'is-vh-fading-out' : '',
    seamDip ? 'is-vh-seam-dip' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const headlineWords = txt.headline.trim().split(/\s+/).filter(Boolean);

  return (
    <div className={cardCls} data-testid="editor-video-hero">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Film className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-900 dark:text-white">
            Video Hero
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            Controls-free Media Library video · Transitions · Optional animated text
          </span>
        </div>
        <button
          type="button"
          onClick={triggerReplay}
          data-testid="video-hero-replay-btn"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Replay Transition
        </button>
      </div>

      {/* Live Controls-Free Video Preview */}
      <div
        key={replayNonce}
        data-testid="video-hero-live-preview"
        className={`${previewClassNames} !my-0 border border-slate-200/80 dark:border-slate-800`}
        style={previewVars}
      >
        <div className="vsl-vh-stage">
          {cfg.videoUrl ? (
            <video
              ref={videoRef}
              className="vsl-vh-video"
              src={cfg.videoUrl}
              poster={cfg.posterUrl || undefined}
              autoPlay
              muted
              playsInline
              loop={cfg.loop}
              disablePictureInPicture
              disableRemotePlayback
              controlsList="nodownload noplaybackrate noremoteplayback"
              preload="auto"
              onTimeUpdate={handleVideoTimeUpdate}
              onEnded={() => {
                if (!cfg.loop && cfg.fadeOut) setFadingOut(true);
              }}
            />
          ) : (
            <div className="vsl-vh-empty flex flex-col items-center justify-center gap-2.5 px-6 text-center">
              <Film className="w-8 h-8 text-slate-400" />
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-slate-100">
                  No video selected yet
                </p>
                <p className="text-[11px] text-slate-400">
                  Pick a video from your Media Library. Only the clean video plays—zero player commands.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerTarget('video')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Choose Video from Media Library
              </button>
            </div>
          )}
        </div>

        {scrimBg !== 'none' && (
          <div className="vsl-vh-scrim" style={{ background: scrimBg }} aria-hidden="true" />
        )}

        {txt.enabled && (
          <div
            className="vsl-vh-overlay"
            style={{
              justifyContent,
              alignItems,
              textAlign: txt.align,
            }}
          >
            <div className="vsl-vh-overlay-inner">
              {txt.kicker.trim() && (
                <p
                  className="vsl-vh-kicker vsl-vh-anim-item"
                  style={{ '--vsl-vh-step': 0 } as React.CSSProperties}
                >
                  {txt.kicker.trim()}
                </p>
              )}
              {txt.headline.trim() && (
                <h3
                  className="vsl-vh-headline vsl-vh-anim-item"
                  style={{ '--vsl-vh-step': 1 } as React.CSSProperties}
                >
                  {txt.animation === 'word-stagger'
                    ? headlineWords.map((word, idx) => (
                        <span
                          key={`${word}-${idx}`}
                          className="vsl-vh-word"
                          style={{ '--vsl-vh-wi': idx } as React.CSSProperties}
                        >
                          {word}
                        </span>
                      ))
                    : txt.headline.trim()}
                </h3>
              )}
              {txt.subtitle.trim() && (
                <p
                  className="vsl-vh-subtitle vsl-vh-anim-item"
                  style={{ '--vsl-vh-step': 2 } as React.CSSProperties}
                >
                  {txt.subtitle.trim()}
                </p>
              )}
              {txt.ctaLabel.trim() && txt.ctaUrl && (
                <div
                  className="vsl-vh-cta-wrap vsl-vh-anim-item"
                  style={{ '--vsl-vh-step': 3 } as React.CSSProperties}
                >
                  <span className="vsl-vh-cta">{txt.ctaLabel.trim()}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 1. Media Library Video & Poster Source */}
      <div className={sectionCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
            Media Library Video Source
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="video-hero-pick-video"
              onClick={() => setPickerTarget('video')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              {cfg.videoUrl ? 'Change Video' : 'Select Video'}
            </button>
            <button
              type="button"
              onClick={() => setPickerTarget('poster')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              {cfg.posterUrl ? 'Change Poster' : 'Poster Frame'}
            </button>
            {cfg.posterUrl && (
              <button
                type="button"
                onClick={() => patch({ posterUrl: '' })}
                aria-label="Clear poster image"
                className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {cfg.videoUrl && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Film className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                {selectedVideoItem?.title || cfg.videoUrl}
              </span>
              {selectedVideoItem?.filename && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  · {selectedVideoItem.filename}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => patch({ videoUrl: '' })}
              aria-label="Remove selected video"
              className="text-[11px] text-slate-500 hover:text-rose-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}

        {libraryVideos.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">
              Quick pick:
            </span>
            {libraryVideos.slice(0, 6).map((vid) => {
              const isSelected = vid.url === cfg.videoUrl;
              return (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => patch({ videoUrl: vid.url })}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  {vid.title}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Playback, Loop, Fade-In / Fade-Out & Transition Effects */}
      <div className={sectionCls}>
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
            Loop, Fade &amp; Video Transition Effects
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700 dark:text-slate-300">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              data-testid="video-hero-loop-toggle"
              checked={cfg.loop}
              onChange={(e) => patch({ loop: e.target.checked })}
            />
            Loop continuously
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              data-testid="video-hero-fadein-toggle"
              checked={cfg.fadeIn}
              onChange={(e) => patch({ fadeIn: e.target.checked })}
            />
            Fade-in on start
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              data-testid="video-hero-fadeout-toggle"
              checked={cfg.fadeOut}
              onChange={(e) => patch({ fadeOut: e.target.checked })}
            />
            Fade-out at end
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              data-testid="video-hero-fullwidth-toggle"
              checked={cfg.fullBleed}
              onChange={(e) => patch({ fullBleed: e.target.checked })}
            />
            Full Width (Edge-to-Edge)
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className={labelCls}>
            Transition Effect
            <select
              data-testid="video-hero-transition-select"
              value={cfg.transitionEffect}
              onChange={(e) =>
                patch({ transitionEffect: e.target.value as VideoHeroTransitionEffect })
              }
              className={`${inputCls} mt-1`}
            >
              {VIDEO_HERO_TRANSITION_EFFECTS.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelCls}>
            Transition Duration (<span className="tabular-nums">{cfg.transitionDurationMs}ms</span>)
            <input
              type="range"
              min={300}
              max={4000}
              step={100}
              value={cfg.transitionDurationMs}
              onChange={(e) => patch({ transitionDurationMs: Number(e.target.value) })}
              className="w-full mt-2 accent-indigo-600"
            />
          </label>

          <label className={labelCls}>
            Transition Easing
            <select
              value={cfg.transitionEasing}
              onChange={(e) => patch({ transitionEasing: e.target.value as VideoHeroEasing })}
              className={`${inputCls} mt-1`}
            >
              <option value="cinematic">Cinematic Expo</option>
              <option value="ease-out">Ease Out</option>
              <option value="ease-in-out">Ease In-Out</option>
              <option value="linear">Linear</option>
            </select>
          </label>

          <label className={labelCls}>
            Playback Speed (<span className="tabular-nums">{cfg.playbackRate.toFixed(2)}x</span>)
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={cfg.playbackRate}
              onChange={(e) => patch({ playbackRate: Number(e.target.value) })}
              className="w-full mt-2 accent-indigo-600"
            />
          </label>
        </div>

        {(cfg.fadeIn || cfg.fadeOut) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {cfg.fadeIn && (
              <label className={labelCls}>
                Fade-In Duration (<span className="tabular-nums">{cfg.fadeInDurationMs}ms</span>)
                <input
                  type="range"
                  min={200}
                  max={3500}
                  step={100}
                  value={cfg.fadeInDurationMs}
                  onChange={(e) => patch({ fadeInDurationMs: Number(e.target.value) })}
                  className="w-full mt-2 accent-indigo-600"
                />
              </label>
            )}
            {cfg.fadeOut && (
              <label className={labelCls}>
                Fade-Out Duration (<span className="tabular-nums">{cfg.fadeOutDurationMs}ms</span>)
                <input
                  type="range"
                  min={200}
                  max={3500}
                  step={100}
                  value={cfg.fadeOutDurationMs}
                  onChange={(e) => patch({ fadeOutDurationMs: Number(e.target.value) })}
                  className="w-full mt-2 accent-indigo-600"
                />
              </label>
            )}
          </div>
        )}

        {/* Frame & Contrast Scrim */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className={labelCls}>
            Hero Height
            <select
              data-testid="video-hero-height-select"
              value={cfg.heightPreset}
              onChange={(e) => patch({ heightPreset: e.target.value as VideoHeroHeightPreset })}
              className={`${inputCls} mt-1`}
            >
              {VIDEO_HERO_HEIGHT_PRESETS.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.id === 'custom' ? `Custom Pixels (${cfg.customHeightPx}px)` : h.label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelCls}>
            Video Framing
            <select
              value={cfg.objectFit}
              onChange={(e) => patch({ objectFit: e.target.value as 'cover' | 'contain' })}
              className={`${inputCls} mt-1`}
            >
              <option value="cover">Cover (Fill Frame)</option>
              <option value="contain">Contain (Letterbox)</option>
            </select>
          </label>

          <label className={labelCls}>
            Corner Radius (<span className="tabular-nums">{cfg.borderRadiusPx}px</span>)
            <input
              type="range"
              min={0}
              max={36}
              value={cfg.borderRadiusPx}
              disabled={cfg.fullBleed}
              onChange={(e) => patch({ borderRadiusPx: Number(e.target.value) })}
              className="w-full mt-2 accent-indigo-600 disabled:opacity-40"
            />
          </label>

          <label className={labelCls}>
            Contrast Scrim
            <select
              value={cfg.overlayStyle}
              onChange={(e) => patch({ overlayStyle: e.target.value as VideoHeroOverlayStyle })}
              className={`${inputCls} mt-1`}
            >
              {VIDEO_HERO_OVERLAY_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {cfg.heightPreset === 'custom' && (
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="video-hero-custom-px" className={labelCls}>
                Custom Height (Pixels)
              </label>
              <div className="flex items-center gap-1.5">
                {[240, 420, 600, 800].map((px) => (
                  <button
                    key={px}
                    type="button"
                    onClick={() => patch({ customHeightPx: px })}
                    className={`px-2 py-0.5 text-[11px] font-medium tabular-nums rounded border transition-colors ${
                      cfg.customHeightPx === px
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    {px}px
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative w-28 shrink-0">
                <input
                  id="video-hero-custom-px"
                  data-testid="video-hero-custom-height-input"
                  type="number"
                  min={120}
                  max={2400}
                  step={10}
                  value={cfg.customHeightPx}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (Number.isFinite(parsed)) {
                      patch({ customHeightPx: parsed });
                    }
                  }}
                  onBlur={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    patch({
                      customHeightPx: Number.isFinite(parsed)
                        ? Math.max(120, Math.min(2400, parsed))
                        : 520,
                    });
                  }}
                  className={`${inputCls} pr-8 tabular-nums font-medium`}
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400">
                  px
                </span>
              </div>
              <input
                type="range"
                min={120}
                max={1400}
                step={10}
                value={Math.min(1400, Math.max(120, cfg.customHeightPx))}
                onChange={(e) => patch({ customHeightPx: Number(e.target.value) })}
                className="flex-1 accent-indigo-600"
                aria-label="Custom height in pixels"
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                120–2400px
              </span>
            </div>
          </div>
        )}

        {cfg.overlayStyle !== 'none' && (
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Scrim Color
              <input
                type="color"
                value={cfg.overlayColor}
                onChange={(e) => patch({ overlayColor: e.target.value })}
                className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              />
            </label>
            <label className={labelCls}>
              Scrim Opacity (<span className="tabular-nums">{Math.round(cfg.overlayOpacity * 100)}%</span>)
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.05}
                value={cfg.overlayOpacity}
                onChange={(e) => patch({ overlayOpacity: Number(e.target.value) })}
                className="w-full mt-2 accent-indigo-600"
              />
            </label>
          </div>
        )}
      </div>

      {/* 3. Optional Animated Text Overlay */}
      <div className={sectionCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Type className="w-3.5 h-3.5 text-indigo-500" />
            <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
              Optional Animated Text Overlay
            </span>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              data-testid="video-hero-text-toggle"
              checked={txt.enabled}
              onChange={(e) => {
                const nextEnabled = e.target.checked;
                onChange(
                  normalizeVideoHeroConfig({
                    ...cfg,
                    overlayStyle:
                      nextEnabled && cfg.overlayStyle === 'none'
                        ? 'gradient-bottom'
                        : cfg.overlayStyle,
                    textOverlay: { ...txt, enabled: nextEnabled },
                  })
                );
              }}
            />
            Display animated text on top of video
          </label>
        </div>

        {txt.enabled && (
          <div className="space-y-3 pt-1">
            {/* Copy & Optional CTA */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={labelCls}>
                Kicker / Eyebrow (Optional)
                <input
                  value={txt.kicker}
                  onChange={(e) => patchText({ kicker: e.target.value })}
                  placeholder="Autumn Monograph 2026"
                  className={`${inputCls} mt-1`}
                />
              </label>
              <label className={labelCls}>
                Headline
                <input
                  data-testid="video-hero-headline-input"
                  value={txt.headline}
                  onChange={(e) => patchText({ headline: e.target.value })}
                  placeholder="Stories in Motion"
                  className={`${inputCls} mt-1`}
                />
              </label>
            </div>

            <label className={labelCls}>
              Subtitle / Supporting Copy (Optional)
              <input
                value={txt.subtitle}
                onChange={(e) => patchText({ subtitle: e.target.value })}
                placeholder="Full-bleed visual storytelling without distractions."
                className={`${inputCls} mt-1`}
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <label className={labelCls}>
                CTA Button Label (Optional)
                <input
                  value={txt.ctaLabel}
                  onChange={(e) => patchText({ ctaLabel: e.target.value })}
                  placeholder="Explore Collection"
                  className={`${inputCls} mt-1`}
                />
              </label>
              <label className={labelCls}>
                CTA Link URL
                <input
                  value={txt.ctaUrl}
                  onChange={(e) => patchText({ ctaUrl: e.target.value })}
                  placeholder="/about.html or https://..."
                  className={`${inputCls} mt-1`}
                />
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 pb-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={txt.ctaOpenInNewTab}
                  onChange={(e) => patchText({ ctaOpenInNewTab: e.target.checked })}
                />
                Open link in new tab
              </label>
            </div>

            {/* Text Animation Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className={labelCls}>
                Text Animation
                <select
                  data-testid="video-hero-text-anim-select"
                  value={txt.animation}
                  onChange={(e) =>
                    patchText({ animation: e.target.value as VideoHeroTextAnimation })
                  }
                  className={`${inputCls} mt-1`}
                >
                  {VIDEO_HERO_TEXT_ANIMATIONS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={labelCls}>
                Delay (<span className="tabular-nums">{txt.animationDelayMs}ms</span>)
                <input
                  type="range"
                  min={0}
                  max={2500}
                  step={50}
                  value={txt.animationDelayMs}
                  onChange={(e) => patchText({ animationDelayMs: Number(e.target.value) })}
                  className="w-full mt-2 accent-indigo-600"
                />
              </label>

              <label className={labelCls}>
                Animation Speed (<span className="tabular-nums">{txt.animationDurationMs}ms</span>)
                <input
                  type="range"
                  min={250}
                  max={2500}
                  step={50}
                  value={txt.animationDurationMs}
                  onChange={(e) => patchText({ animationDurationMs: Number(e.target.value) })}
                  className="w-full mt-2 accent-indigo-600"
                />
              </label>

              <label className={labelCls}>
                Stagger (<span className="tabular-nums">{txt.staggerMs}ms</span>)
                <input
                  type="range"
                  min={30}
                  max={240}
                  step={10}
                  value={txt.staggerMs}
                  onChange={(e) => patchText({ staggerMs: Number(e.target.value) })}
                  className="w-full mt-2 accent-indigo-600"
                />
              </label>
            </div>

            {/* Alignment, Position, Typography & Colors */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className={labelCls}>
                <span>Horizontal Align</span>
                <div className="mt-1 grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {(['left', 'center', 'right'] as VideoHeroTextAlign[]).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => patchText({ align: a })}
                      aria-label={`Align ${a}`}
                      className={`py-1 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                        txt.align === a
                          ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {a === 'left' ? (
                        <AlignLeft className="w-3.5 h-3.5" />
                      ) : a === 'center' ? (
                        <AlignCenter className="w-3.5 h-3.5" />
                      ) : (
                        <AlignRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <label className={labelCls}>
                Vertical Position
                <select
                  value={txt.position}
                  onChange={(e) => patchText({ position: e.target.value as VideoHeroTextPosition })}
                  className={`${inputCls} mt-1`}
                >
                  <option value="top">Top</option>
                  <option value="center">Center</option>
                  <option value="bottom">Bottom</option>
                </select>
              </label>

              <label className={labelCls}>
                Font Family
                <select
                  value={txt.fontFamily}
                  onChange={(e) => patchText({ fontFamily: e.target.value as VideoHeroTextFont })}
                  className={`${inputCls} mt-1`}
                >
                  <option value="display">Display Sans</option>
                  <option value="sans">Editorial Sans</option>
                  <option value="serif">Luxury Serif</option>
                  <option value="mono">Monospace</option>
                </select>
              </label>

              <label className={labelCls}>
                Headline Weight
                <select
                  value={txt.headlineWeight}
                  onChange={(e) =>
                    patchText({
                      headlineWeight: e.target.value as VideoHeroTextOverlayConfig['headlineWeight'],
                    })
                  }
                  className={`${inputCls} mt-1`}
                >
                  <option value="400">Regular (400)</option>
                  <option value="600">SemiBold (600)</option>
                  <option value="700">Bold (700)</option>
                  <option value="800">ExtraBold (800)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <label className={labelCls}>
                Title Size (<span className="tabular-nums">{txt.headlineSizePx}px</span>)
                <input
                  type="range"
                  min={24}
                  max={96}
                  value={txt.headlineSizePx}
                  onChange={(e) => patchText({ headlineSizePx: Number(e.target.value) })}
                  className="w-full mt-2 accent-indigo-600"
                />
              </label>
              <label className={labelCls}>
                Subtitle (<span className="tabular-nums">{txt.subtitleSizePx}px</span>)
                <input
                  type="range"
                  min={13}
                  max={30}
                  value={txt.subtitleSizePx}
                  onChange={(e) => patchText({ subtitleSizePx: Number(e.target.value) })}
                  className="w-full mt-2 accent-indigo-600"
                />
              </label>
              <label className={labelCls}>
                Title Color
                <input
                  type="color"
                  value={txt.titleColor}
                  onChange={(e) => patchText({ titleColor: e.target.value })}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
              <label className={labelCls}>
                Subtitle Color
                <input
                  type="color"
                  value={txt.subtitleColor}
                  onChange={(e) => patchText({ subtitleColor: e.target.value })}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
              <label className={labelCls}>
                Accent / CTA
                <input
                  type="color"
                  value={txt.accentColor}
                  onChange={(e) => patchText({ accentColor: e.target.value })}
                  className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700 dark:text-slate-300">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={txt.textShadow}
                  onChange={(e) => patchText({ textShadow: e.target.checked })}
                />
                Legibility text shadow
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={txt.loopTextAnimation}
                  onChange={(e) => patchText({ loopTextAnimation: e.target.checked })}
                />
                Replay text animation on video loop
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <Layers className="w-3 h-3" />
                Max width {txt.maxWidthPx}px
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Media Library Picker Modal */}
      <MediaLibraryPickerModal
        open={pickerTarget !== null}
        media={media}
        accept={pickerTarget === 'poster' ? 'image' : 'video'}
        title={
          pickerTarget === 'poster'
            ? 'Select Poster Image from Media Library'
            : 'Select Hero Video from Media Library'
        }
        subtitle={
          pickerTarget === 'poster'
            ? 'Optional fallback frame displayed while the hero video buffers.'
            : 'The chosen video plays cleanly with zero visible player controls.'
        }
        selectedUrls={
          pickerTarget === 'poster'
            ? cfg.posterUrl
              ? [cfg.posterUrl]
              : []
            : cfg.videoUrl
              ? [cfg.videoUrl]
              : []
        }
        onClose={() => setPickerTarget(null)}
        onSelect={(items) => {
          const picked = items[0];
          if (picked) {
            if (pickerTarget === 'poster') {
              patch({ posterUrl: picked.url });
            } else {
              patch({ videoUrl: picked.url });
            }
          }
          setPickerTarget(null);
        }}
      />
    </div>
  );
};
