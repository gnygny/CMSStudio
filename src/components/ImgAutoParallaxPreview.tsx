import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Layers } from 'lucide-react';
import type {
  ImgAutoParallaxConfig,
  ImgAutoParallaxIdle,
  ImgAutoParallaxTrigger,
  ImgAutoParallaxZoom,
} from '../types/cms';
import {
  IMG_AUTO_PARALLAX_IDLES,
  IMG_AUTO_PARALLAX_TRIGGERS,
  IMG_AUTO_PARALLAX_ZOOMS,
  computeAutoParallaxScale,
  normalizeImgAutoParallaxConfig,
} from '../utils/imgAutoParallax';

export interface ImgAutoParallaxPreviewProps {
  src: string;
  alt: string;
  config?: Partial<ImgAutoParallaxConfig>;
  className?: string;
  style?: React.CSSProperties;
  imgClassName?: string;
  imgStyle?: React.CSSProperties;
}

/**
 * Interactive live studio preview for `img-auto-parallax` (made-in-common/img-auto-parallax).
 * Responds to pointer movement, scroll, and optional idle sway with exponential damping.
 */
export const ImgAutoParallaxPreview: React.FC<ImgAutoParallaxPreviewProps> = ({
  src,
  alt,
  config,
  className = '',
  style,
  imgClassName = 'w-full h-full object-cover block',
  imgStyle,
}) => {
  const cfg = useMemo(() => normalizeImgAutoParallaxConfig(config), [config]);
  const scale = useMemo(() => computeAutoParallaxScale(cfg), [cfg]);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0, hovering: false });
  const currentRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!cfg.enabled) {
      setOffset({ x: 0, y: 0 });
      return;
    }
    let rafId = 0;
    let alive = true;
    let lastTs = performance.now();

    const tick = (now: number) => {
      if (!alive) return;
      rafId = 0;
      const dt = Math.min(64, Math.max(4, now - lastTs));
      lastTs = now;

      let tx = targetRef.current.x;
      let ty = targetRef.current.y;
      if (!targetRef.current.hovering && cfg.idle === 'sway') {
        tx = Math.sin(now * 0.0012) * 0.42;
        ty = Math.cos(now * 0.00095) * 0.3;
      }

      const alpha = cfg.smoothing <= 4 ? 1 : 1 - Math.exp(-dt / cfg.smoothing);
      currentRef.current.x += (tx - currentRef.current.x) * alpha;
      currentRef.current.y += (ty - currentRef.current.y) * alpha;

      setOffset({
        x: Math.round(currentRef.current.x * 1000) / 1000,
        y: Math.round(currentRef.current.y * 1000) / 1000,
      });

      const moving =
        cfg.idle === 'sway' ||
        targetRef.current.hovering ||
        Math.abs(tx - currentRef.current.x) > 0.002 ||
        Math.abs(ty - currentRef.current.y) > 0.002;
      if (moving) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!rafId && alive) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const host = hostRef.current;
    const onMove = (e: PointerEvent) => {
      if (!host) return;
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetRef.current.hovering = true;
      targetRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      wake();
    };
    const onLeave = () => {
      targetRef.current.hovering = false;
      targetRef.current.x = 0;
      targetRef.current.y = 0;
      wake();
    };

    if (host) {
      host.addEventListener('pointermove', onMove);
      host.addEventListener('pointerleave', onLeave);
    }
    if (cfg.idle === 'sway') wake();

    return () => {
      alive = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (host) {
        host.removeEventListener('pointermove', onMove);
        host.removeEventListener('pointerleave', onLeave);
      }
    };
  }, [cfg.enabled, cfg.idle, cfg.smoothing]);

  const eff = Math.abs(cfg.strength * cfg.multiplier);
  const shiftX = offset.x * cfg.strength * cfg.multiplier * 100;
  const shiftY = offset.y * cfg.strength * cfg.multiplier * 100;
  const rx = -offset.y * eff * 16;
  const ry = offset.x * eff * 16;
  const blurPx =
    cfg.enabled && cfg.focusBlur > 0
      ? Math.max(0, Math.abs(0.5 - cfg.focusDepth) * cfg.focusBlur * 2.4)
      : 0;

  const combinedFilter = [
    imgStyle?.filter && imgStyle.filter !== 'none' ? imgStyle.filter : '',
    blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={hostRef}
      data-vsl-auto-parallax-preview={cfg.enabled ? 'true' : 'false'}
      className={`relative overflow-hidden ${className}`}
      style={{ perspective: '900px', ...style }}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className={imgClassName}
        style={{
          ...imgStyle,
          filter: combinedFilter || imgStyle?.filter,
          transform: cfg.enabled
            ? `scale(${scale.toFixed(3)}) translate3d(${shiftX.toFixed(2)}%, ${shiftY.toFixed(2)}%, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
            : imgStyle?.transform,
          transition: cfg.enabled ? 'none' : imgStyle?.transition,
          willChange: cfg.enabled ? 'transform' : undefined,
        }}
      />
      {cfg.enabled && (
        <span className="pointer-events-none absolute top-2 right-2 z-10 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/75 text-[10px] font-mono text-sky-300 border border-sky-400/30">
          <Compass className="w-2.5 h-2.5" />
          Auto-Parallax
        </span>
      )}
    </div>
  );
};

export interface ImgAutoParallaxControlsProps {
  value?: Partial<ImgAutoParallaxConfig>;
  onChange: (next: ImgAutoParallaxConfig) => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export const ImgAutoParallaxControls: React.FC<ImgAutoParallaxControlsProps> = ({
  value,
  onChange,
  title = 'Auto-Parallax Effect (img-auto-parallax)',
  subtitle = 'Depth-aware hover, scroll, and gyroscope image parallax.',
  compact = false,
}) => {
  const cfg = useMemo(() => normalizeImgAutoParallaxConfig(value), [value]);

  const patch = (partial: Partial<ImgAutoParallaxConfig>) =>
    onChange(normalizeImgAutoParallaxConfig({ ...cfg, ...partial }));

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 ${
        compact ? 'p-3 space-y-2.5' : 'p-3.5 space-y-3'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.enabled}
            onChange={(e) => patch({ enabled: e.target.checked })}
            className="mt-0.5 rounded border-slate-300 text-blue-600 cursor-pointer"
          />
          <span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
              <Layers className="w-3.5 h-3.5 text-sky-500" />
              {title}
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              {subtitle}
            </span>
          </span>
        </label>
        {cfg.enabled && (
          <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-mono text-[10px] font-semibold shrink-0">
            {Math.round(cfg.strength * 100)}%
          </span>
        )}
      </div>

      {cfg.enabled && (
        <div className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Trigger Mode
              </label>
              <select
                aria-label="Auto-parallax trigger mode"
                value={cfg.trigger}
                onChange={(e) => patch({ trigger: e.target.value as ImgAutoParallaxTrigger })}
                className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {IMG_AUTO_PARALLAX_TRIGGERS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Edge Zoom Mode
              </label>
              <select
                aria-label="Auto-parallax zoom mode"
                value={cfg.zoom}
                onChange={(e) => patch({ zoom: e.target.value as ImgAutoParallaxZoom })}
                className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {IMG_AUTO_PARALLAX_ZOOMS.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Idle Motion
              </label>
              <select
                aria-label="Auto-parallax idle motion"
                value={cfg.idle}
                onChange={(e) => patch({ idle: e.target.value as ImgAutoParallaxIdle })}
                className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {IMG_AUTO_PARALLAX_IDLES.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Strength</span>
                <span className="font-mono">{cfg.strength.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0.01}
                max={0.25}
                step={0.01}
                value={cfg.strength}
                onChange={(e) => patch({ strength: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Smoothing</span>
                <span className="font-mono">{cfg.smoothing}ms</span>
              </span>
              <input
                type="range"
                min={0}
                max={400}
                step={20}
                value={cfg.smoothing}
                onChange={(e) => patch({ smoothing: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Multiplier</span>
                <span className="font-mono">{cfg.multiplier.toFixed(1)}×</span>
              </span>
              <input
                type="range"
                min={-2}
                max={2}
                step={0.2}
                value={cfg.multiplier}
                onChange={(e) => patch({ multiplier: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Focus Blur</span>
                <span className="font-mono">{Math.round(cfg.focusBlur * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={cfg.focusBlur}
                onChange={(e) => patch({ focusBlur: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
