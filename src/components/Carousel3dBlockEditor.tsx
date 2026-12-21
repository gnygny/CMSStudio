import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderOpen,
  Maximize2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Carousel3dClickAction,
  Carousel3dConfig,
  Carousel3dCurvature,
  Carousel3dLinkTargetType,
  Carousel3dSlide,
  MediaItem,
  PageEntry,
  PostEntry,
} from '../types/cms';
import {
  CAROUSEL_3D_CURVATURES,
  computeCarousel3dCardTransform,
  normalizeCarousel3d,
} from '../utils/carousel3d';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

export const Carousel3dBlockEditor: React.FC<{
  value?: Partial<Carousel3dConfig>;
  media?: MediaItem[];
  pages?: PageEntry[];
  posts?: PostEntry[];
  onChange: (next: Carousel3dConfig) => void;
}> = ({ value, media = [], pages = [], posts = [], onChange }) => {
  const cfg = normalizeCarousel3d(value);
  const [activeIdx, setActiveIdx] = useState(Math.floor(Math.max(0, cfg.slides.length - 1) / 2));
  const [lightboxSlideIdx, setLightboxSlideIdx] = useState<number | null>(null);
  const [pickerState, setPickerState] = useState<{ open: boolean; targetIdx: 'add' | number }>({
    open: false,
    targetIdx: 'add',
  });
  const dragStartX = useRef<number | null>(null);

  const patch = (partial: Partial<Carousel3dConfig>) =>
    onChange(normalizeCarousel3d({ ...cfg, ...partial }));

  const total = cfg.slides.length;
  const safeActive = total > 0 ? ((activeIdx % total) + total) % total : 0;

  const step = (delta: number) => {
    if (total === 0) return;
    setActiveIdx((prev) => (prev + delta + total) % total);
  };

  const shortestOffset = (idx: number) => {
    let diff = idx - safeActive;
    if (total > 2) {
      while (diff > total / 2) diff -= total;
      while (diff < -total / 2) diff += total;
    }
    return diff;
  };

  const addSlidesFromMedia = (picked: MediaItem[]) => {
    const added: Carousel3dSlide[] = picked.map((m, i) => ({
      id: `c3d-${Date.now().toString(36)}-${i}`,
      imageUrl: m.url,
      title: m.title || m.filename || `Slide ${cfg.slides.length + i + 1}`,
      subtitle: '',
      alt: m.alt || m.title || `Slide ${cfg.slides.length + i + 1}`,
      linkType: 'none',
    }));
    const next = [...cfg.slides, ...added];
    patch({ slides: next });
    setActiveIdx(Math.floor(next.length / 2));
  };

  const updateSlide = (idx: number, partial: Partial<Carousel3dSlide>) => {
    patch({
      slides: cfg.slides.map((s, i) => (i === idx ? { ...s, ...partial } : s)),
    });
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const t = idx + dir;
    if (t < 0 || t >= cfg.slides.length) return;
    const copy = [...cfg.slides];
    const [el] = copy.splice(idx, 1);
    copy.splice(t, 0, el);
    patch({ slides: copy });
  };

  const removeSlide = (idx: number) => {
    patch({ slides: cfg.slides.filter((_, i) => i !== idx) });
  };

  const lightboxSlide =
    lightboxSlideIdx !== null && cfg.slides[lightboxSlideIdx] ? cfg.slides[lightboxSlideIdx] : null;

  return (
    <div className="space-y-3 text-xs">
      {/* Live Interactive 3D Perspective Concave Carousel Preview */}
      <div
        data-testid="carousel3d-preview-stage"
        data-transparent={cfg.transparentBackground ? 'true' : 'false'}
        className={`relative rounded-xl overflow-hidden border select-none ${
          cfg.transparentBackground
            ? 'border-dashed border-slate-300 dark:border-slate-700'
            : 'border-slate-800'
        }`}
        style={{
          backgroundColor: cfg.transparentBackground ? 'transparent' : cfg.backgroundColor,
          backgroundImage: cfg.transparentBackground
            ? 'repeating-conic-gradient(rgba(148,163,184,0.16) 0% 25%, transparent 0% 50%)'
            : undefined,
          backgroundSize: cfg.transparentBackground ? '16px 16px' : undefined,
          color: cfg.captionColor,
        }}
      >
        <div
          onPointerDown={(e) => {
            dragStartX.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (dragStartX.current === null) return;
            const dx = e.clientX - dragStartX.current;
            dragStartX.current = null;
            if (Math.abs(dx) > 32) step(dx < 0 ? 1 : -1);
          }}
          className="relative h-64 w-full overflow-hidden cursor-grab active:cursor-grabbing"
          style={{ perspective: `${Math.round(cfg.perspectivePx * 0.72)}px` }}
        >
          {total === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2 p-6 text-center">
              <span className="text-xs">
                Add images from your Media Library to preview the 3D Concave Carousel.
              </span>
            </div>
          ) : (
            <div className="relative w-full h-full" style={{ transformStyle: 'preserve-3d' }}>
              {cfg.slides.map((slide, idx) => {
                const off = shortestOffset(idx);
                const t = computeCarousel3dCardTransform(off, {
                  curvature: cfg.curvature,
                  curveAngleDeg: cfg.curveAngleDeg,
                  cardWidthPx: 148,
                  cardGapPx: Math.round(cfg.cardGapPx * 0.55),
                });
                const isCenter = idx === safeActive;
                return (
                  <div
                    key={slide.id}
                    onClick={() => {
                      if (!isCenter) {
                        setActiveIdx(idx);
                      } else if (cfg.enableFullscreenLightbox) {
                        setLightboxSlideIdx(idx);
                      }
                    }}
                    className={`absolute left-1/2 top-1/2 w-[148px] h-[176px] -ml-[74px] -mt-[88px] overflow-hidden cursor-pointer transition-all duration-300 ${
                      isCenter ? 'ring-1 ring-white/25 shadow-2xl' : 'shadow-xl'
                    }`}
                    style={{
                      borderRadius: `${cfg.borderRadiusPx}px`,
                      transform: `translate3d(${t.translateX}px, 0, ${t.translateZ * 0.6}px) rotateY(${t.rotateY}deg) scale(${t.scale})`,
                      opacity: t.opacity,
                      zIndex: t.zIndex,
                    }}
                  >
                    <img
                      src={slide.imageUrl}
                      alt={slide.alt || slide.title}
                      draggable={false}
                      className="w-full h-full object-cover"
                    />
                    {cfg.showCaptions && (
                      <div className="absolute inset-x-0 bottom-0 px-2.5 pt-6 pb-2 bg-gradient-to-t from-black/80 via-black/30 to-transparent">
                        <div className="text-[11px] font-medium truncate">{slide.title}</div>
                      </div>
                    )}
                    {isCenter && cfg.enableFullscreenLightbox && (
                      <span
                        title="Click selected card for fullscreen preview"
                        className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/55 text-white flex items-center justify-center"
                      >
                        <Maximize2 className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {cfg.showArrows && total > 1 && (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous 3D slide"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 z-50 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next 3D slide"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-50 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {cfg.showDots && total > 1 && (
          <div className="flex items-center justify-center gap-1.5 pb-2.5">
            {cfg.slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className="h-1.5 rounded-full transition-all cursor-pointer"
                style={{
                  width: idx === safeActive ? '18px' : '6px',
                  backgroundColor: idx === safeActive ? cfg.accentColor : 'rgba(255,255,255,0.28)',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox Preview inside Studio */}
      {lightboxSlide && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-6">
          <button
            type="button"
            onClick={() => setLightboxSlideIdx(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            aria-label="Close fullscreen preview"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxSlide.imageUrl}
            alt={lightboxSlide.alt || lightboxSlide.title}
            className="max-w-[90vw] max-h-[75vh] object-contain rounded-xl shadow-2xl"
          />
          <div className="mt-4 flex items-center gap-4 px-4 py-2 rounded-xl bg-slate-900/90 border border-white/15 text-white">
            <div>
              <div className="font-bold text-sm">{lightboxSlide.title}</div>
              {lightboxSlide.subtitle && (
                <div className="text-xs text-slate-300">{lightboxSlide.subtitle}</div>
              )}
            </div>
            {lightboxSlide.linkType !== 'none' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-400 text-slate-950 font-semibold text-xs">
                <ExternalLink className="w-3 h-3" />
                {lightboxSlide.ctaLabel || `Linked to ${lightboxSlide.linkType}`}
              </span>
            )}
          </div>
        </div>
      )}

      {/* 3D Geometry & Interaction Settings */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60">
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">3D Curvature Style</span>
          <select
            value={cfg.curvature}
            onChange={(e) => patch({ curvature: e.target.value as Carousel3dCurvature })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {CAROUSEL_3D_CURVATURES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Curve Angle ({cfg.curveAngleDeg}°)</span>
          <input
            type="range"
            min={10}
            max={48}
            value={cfg.curveAngleDeg}
            onChange={(e) => patch({ curveAngleDeg: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Card Width ({cfg.cardWidthPx}px)</span>
          <input
            type="range"
            min={180}
            max={420}
            step={10}
            value={cfg.cardWidthPx}
            onChange={(e) => patch({ cardWidthPx: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Card Height ({cfg.cardHeightPx}px)</span>
          <input
            type="range"
            min={200}
            max={480}
            step={10}
            value={cfg.cardHeightPx}
            onChange={(e) => patch({ cardHeightPx: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Selected Card Action</span>
          <select
            value={cfg.clickAction}
            onChange={(e) => patch({ clickAction: e.target.value as Carousel3dClickAction })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="lightbox-with-link">Fullscreen Image + Page/Post Link</option>
            <option value="direct-navigate">Forward Directly to Page/Post</option>
            <option value="lightbox-only">Fullscreen Image Only</option>
          </select>
        </label>
        <div className="space-y-0.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] text-slate-500">Backdrop Color</span>
            <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                data-testid="carousel3d-transparent-toggle"
                checked={cfg.transparentBackground}
                onChange={(e) => patch({ transparentBackground: e.target.checked })}
              />
              <span>Transparent</span>
            </label>
          </div>
          <input
            type="color"
            aria-label="3D Carousel backdrop color"
            disabled={cfg.transparentBackground}
            value={cfg.backgroundColor}
            onChange={(e) => patch({ backgroundColor: e.target.value })}
            className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer disabled:opacity-40"
          />
        </div>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Radius ({cfg.borderRadiusPx}px)</span>
          <input
            type="range"
            min={0}
            max={32}
            value={cfg.borderRadiusPx}
            onChange={(e) => patch({ borderRadiusPx: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.fullWidth}
              onChange={(e) => patch({ fullWidth: e.target.checked })}
            />
            <span>Full Width</span>
          </label>
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.autoRotate}
              onChange={(e) => patch({ autoRotate: e.target.checked })}
            />
            <span>Auto-Rotate</span>
          </label>
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.showCaptions}
              onChange={(e) => patch({ showCaptions: e.target.checked })}
            />
            <span>Captions</span>
          </label>
        </div>
      </div>

      {/* Add Slides from Media Library */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500">
          Carousel Slides ({cfg.slides.length}) — click selected picture for fullscreen or Page/Post link
        </span>
        <button
          type="button"
          onClick={() => setPickerState({ open: true, targetIdx: 'add' })}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>Add Images from Media Library</span>
        </button>
      </div>

      {/* Per-Slide Caption & Page / Post Forwarder */}
      {cfg.slides.length > 0 && (
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {cfg.slides.map((slide, idx) => (
            <div
              key={slide.id}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <img
                  src={slide.imageUrl}
                  alt={slide.title}
                  className="w-10 h-10 rounded object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="text"
                  value={slide.title}
                  onChange={(e) => updateSlide(idx, { title: e.target.value })}
                  placeholder="Card caption (e.g. Rotary Phone)"
                  className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={() => setPickerState({ open: true, targetIdx: idx })}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => moveSlide(idx, -1)}
                  className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  aria-label="Move slide up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSlide(idx, 1)}
                  className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  aria-label="Move slide down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeSlide(idx)}
                  className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                  aria-label="Remove slide"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Optional Forward to Page / Post / URL */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pl-12">
                <select
                  value={slide.linkType}
                  onChange={(e) =>
                    updateSlide(idx, { linkType: e.target.value as Carousel3dLinkTargetType })
                  }
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  <option value="none">No Page/Post Forward</option>
                  <option value="page">Forward to CMS Page</option>
                  <option value="post">Forward to CMS Post</option>
                  <option value="url">Forward to Custom URL</option>
                </select>

                {slide.linkType === 'page' && (
                  <select
                    value={slide.pageId || ''}
                    onChange={(e) => updateSlide(idx, { pageId: e.target.value })}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="">Select Page…</option>
                    {pages.map((pg) => (
                      <option key={pg.id} value={pg.id}>
                        {pg.title} (/{pg.slug})
                      </option>
                    ))}
                  </select>
                )}

                {slide.linkType === 'post' && (
                  <select
                    value={slide.postId || ''}
                    onChange={(e) => updateSlide(idx, { postId: e.target.value })}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="">Select Post…</option>
                    {posts.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        {pt.title}
                      </option>
                    ))}
                  </select>
                )}

                {slide.linkType === 'url' && (
                  <input
                    type="url"
                    value={slide.customUrl || ''}
                    onChange={(e) => updateSlide(idx, { customUrl: e.target.value })}
                    placeholder="https://example.com"
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                )}

                {slide.linkType !== 'none' && (
                  <input
                    type="text"
                    value={slide.ctaLabel || ''}
                    onChange={(e) => updateSlide(idx, { ctaLabel: e.target.value })}
                    placeholder="Button label (e.g. Open Story)"
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                )}
              </div>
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
            ? 'Add Images to 3D Carousel'
            : `Replace Slide #${Number(pickerState.targetIdx) + 1}`
        }
        onClose={() => setPickerState((p) => ({ ...p, open: false }))}
        onSelect={(picked) => {
          if (pickerState.targetIdx === 'add') {
            addSlidesFromMedia(picked);
          } else if (picked[0]) {
            updateSlide(pickerState.targetIdx, {
              imageUrl: picked[0].url,
              alt: picked[0].alt || picked[0].title || '',
            });
          }
        }}
      />
    </div>
  );
};
