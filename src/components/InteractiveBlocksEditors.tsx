import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Infinity as InfinityIcon,
  Lock,
  FolderKanban,
  BarChart3,
  Check,
  RotateCcw,
  Save,
  Image as ImageIcon,
  FolderOpen,
  Palette,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import type {
  CategoryItem,
  FlickitySelectorPosition,
  FlickitySelectorStyle,
  FlickitySliderConfig,
  FlickitySlideItem,
  InfiniteScrollConfig,
  InfiniteScrollLayout,
  MediaItem,
  PollBackgroundType,
  PollBlockConfig,
  PollDesignId,
  PollIconId,
  PostEntry,
  TabsBlockConfig,
  TabsLayoutStyle,
  TabsVisibilityMode,
} from '../types/cms';
import {
  DEFAULT_PAYWALL_ILLUSTRATION_DATA_URI,
  FLICKITY_SELECTOR_POSITIONS,
  FLICKITY_SELECTOR_STYLES,
  POLL_DESIGNS,
  POLL_ICONS,
  computePollResults,
  normalizeFlickitySlider,
  normalizeInfiniteScroll,
  normalizePollBlock,
  normalizeTabsBlock,
  renderPollIconSvg,
} from '../utils/interactiveBlocks';
import { api } from '../api/client';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

/* ═══════════════════════════════════════════════════════════════════════════
   1. FLICKITY-STYLE INTERACTIVE SLIDER BLOCK EDITOR
   ═══════════════════════════════════════════════════════════════════════════ */
export const FlickitySliderBlockEditor: React.FC<{
  value?: FlickitySliderConfig;
  media: MediaItem[];
  onChange: (next: FlickitySliderConfig) => void;
}> = ({ value, media, onChange }) => {
  const cfg = normalizeFlickitySlider(value, media);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pickerState, setPickerState] = useState<null | { mode: 'add-multi' } | { mode: 'replace'; idx: number }>(null);
  const visualMedia = media.filter((m) => m.kind === 'image' || m.kind === 'vector');

  const patch = (u: Partial<FlickitySliderConfig>) =>
    onChange(normalizeFlickitySlider({ ...cfg, ...u }, media));

  const updateSlide = (idx: number, u: Partial<FlickitySlideItem>) => {
    const next = cfg.slides.map((s, i) => (i === idx ? { ...s, ...u } : s));
    patch({ slides: next });
  };

  const addSlide = () => {
    const fallback = visualMedia[cfg.slides.length % Math.max(1, visualMedia.length)];
    patch({
      slides: [
        ...cfg.slides,
        {
          id: `flk-s-${Date.now().toString(36)}`,
          imageUrl: fallback?.url || '',
          alt: fallback?.alt || `Slide ${cfg.slides.length + 1}`,
          title: fallback?.title || `Featured Slide ${cfg.slides.length + 1}`,
          subtitle: fallback?.caption || 'Responsive swipeable slide cell.',
          badge: String(cfg.slides.length + 1).padStart(2, '0'),
        },
      ],
    });
  };

  const removeSlide = (idx: number) => {
    if (cfg.slides.length <= 1) return;
    const next = cfg.slides.filter((_, i) => i !== idx);
    patch({ slides: next });
    setActiveIdx((cur) => Math.min(cur, next.length - 1));
  };

  const totalPages = Math.max(1, Math.ceil(cfg.slides.length / cfg.groupCells));
  const safePage = Math.min(activeIdx, totalPages - 1);
  const visibleSlides = cfg.slides.slice(
    safePage * cfg.groupCells,
    safePage * cfg.groupCells + cfg.groupCells
  );

  const stepPage = (dir: -1 | 1) => {
    if (totalPages <= 1) return;
    setActiveIdx((cur) => {
      const next = cur + dir;
      if (next < 0) return cfg.wrapAround ? totalPages - 1 : 0;
      if (next >= totalPages) return cfg.wrapAround ? 0 : totalPages - 1;
      return next;
    });
  };

  const renderSelectorPreview = () => {
    if (cfg.selectorStyle === 'none') return null;
    const isRail = cfg.selectorPosition === 'left' || cfg.selectorPosition === 'right';
    return (
      <div
        className={`flex items-center justify-center gap-1.5 ${
          isRail ? 'flex-col py-2 px-1.5' : 'flex-row py-1.5 px-2'
        } ${
          cfg.selectorPosition === 'bottom-inside'
            ? 'absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 rounded-full bg-slate-950/60 backdrop-blur px-3'
            : cfg.selectorPosition === 'top-inside'
            ? 'absolute top-2.5 left-1/2 -translate-x-1/2 z-10 rounded-full bg-slate-950/60 backdrop-blur px-3'
            : cfg.selectorPosition === 'left'
            ? 'absolute left-2.5 top-1/2 -translate-y-1/2 z-10 rounded-full bg-slate-950/60 backdrop-blur'
            : cfg.selectorPosition === 'right'
            ? 'absolute right-2.5 top-1/2 -translate-y-1/2 z-10 rounded-full bg-slate-950/60 backdrop-blur'
            : 'mt-2'
        }`}
      >
        {cfg.selectorStyle === 'numbers' ? (
          <span className="text-[11px] font-mono font-bold text-white bg-slate-900/80 px-2 py-0.5 rounded">
            {String(safePage + 1).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
          </span>
        ) : cfg.selectorStyle === 'thumbnails' ? (
          cfg.slides.slice(0, 6).map((s, idx) => {
            const pIdx = Math.floor(idx / cfg.groupCells);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveIdx(pIdx)}
                className={`w-10 h-7 rounded overflow-hidden border-2 transition-all ${
                  safePage === pIdx ? 'scale-105 opacity-100' : 'border-transparent opacity-60 hover:opacity-100'
                }`}
                style={safePage === pIdx ? { borderColor: cfg.accentColor } : undefined}
              >
                {s.imageUrl && <img src={s.imageUrl} alt={s.alt} className="w-full h-full object-cover" />}
              </button>
            );
          })
        ) : (
          Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Go to slide ${idx + 1}`}
              onClick={() => setActiveIdx(idx)}
              className="transition-all rounded-full"
              style={{
                width: cfg.selectorStyle === 'bars' ? (safePage === idx ? 26 : 14) : safePage === idx ? 10 : 8,
                height: cfg.selectorStyle === 'bars' ? 4 : safePage === idx ? 10 : 8,
                backgroundColor: safePage === idx ? cfg.accentColor : 'rgba(148,163,184,0.55)',
              }}
            />
          ))
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
          <SlidersHorizontal className="w-4 h-4 text-[var(--accent)]" />
          <span>Flickity Interactive Slider</span>
          <span className="text-[11px] font-mono text-[var(--muted)]">{cfg.slides.length} slides</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPickerState({ mode: 'add-multi' })}
            className="btn-secondary px-2.5 py-1 text-xs"
          >
            <FolderOpen className="w-3.5 h-3.5" /> Add from Media Library
          </button>
          <button type="button" onClick={addSlide} className="btn-primary px-2.5 py-1 text-xs">
            <Plus className="w-3.5 h-3.5" /> Add Slide
          </button>
        </div>
      </div>

      {/* Selector & Physics Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Selector Visual</label>
          <select
            value={cfg.selectorStyle}
            onChange={(e) => patch({ selectorStyle: e.target.value as FlickitySelectorStyle })}
            className="input-base text-xs"
          >
            {FLICKITY_SELECTOR_STYLES.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Selector Position</label>
          <select
            value={cfg.selectorPosition}
            onChange={(e) => patch({ selectorPosition: e.target.value as FlickitySelectorPosition })}
            className="input-base text-xs"
          >
            {FLICKITY_SELECTOR_POSITIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Group Cells</label>
          <select
            value={cfg.groupCells}
            onChange={(e) => patch({ groupCells: Number(e.target.value) as 1 | 2 | 3 })}
            className="input-base text-xs"
          >
            <option value={1}>1 Slide per View</option>
            <option value={2}>2 Grouped Cells</option>
            <option value={3}>3 Grouped Cells</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Auto Play</label>
          <select
            value={cfg.autoPlayMs}
            onChange={(e) => patch({ autoPlayMs: Number(e.target.value) })}
            className="input-base text-xs"
          >
            <option value={0}>Off (Manual)</option>
            <option value={3000}>Every 3.0s</option>
            <option value={4500}>Every 4.5s</option>
            <option value={6000}>Every 6.0s</option>
            <option value={8000}>Every 8.0s</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 p-2.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)] text-xs">
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={cfg.parallax} onChange={(e) => patch({ parallax: e.target.checked })} />
          Parallax Depth
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={cfg.wrapAround} onChange={(e) => patch({ wrapAround: e.target.checked })} />
          Wrap Around Loop
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={cfg.freeScroll} onChange={(e) => patch({ freeScroll: e.target.checked })} />
          Free Scroll
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={cfg.fade} onChange={(e) => patch({ fade: e.target.checked })} />
          Fade Transition
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.prevNextButtons}
            onChange={(e) => patch({ prevNextButtons: e.target.checked })}
          />
          Prev / Next Arrows
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showCaptionOverlay}
            onChange={(e) => patch({ showCaptionOverlay: e.target.checked })}
          />
          Captions
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
          <input
            type="checkbox"
            data-testid="flickity-fullwidth-toggle"
            checked={Boolean(cfg.fullWidth)}
            onChange={(e) => patch({ fullWidth: e.target.checked })}
          />
          Full Width
        </label>
        <label className="inline-flex items-center gap-1.5">
          Height:
          <input
            type="number"
            min={220}
            max={720}
            value={cfg.heightPx}
            onChange={(e) => patch({ heightPx: Number(e.target.value) || 420 })}
            className="w-16 px-1.5 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] font-mono"
          />
          px
        </label>
        <label className="inline-flex items-center gap-1.5">
          Accent:
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="h-6 w-8 rounded border border-[var(--border)] cursor-pointer"
          />
        </label>
      </div>

      {/* Live Carousel Preview */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-3">
        <div className="relative rounded-lg overflow-hidden bg-slate-900" style={{ height: Math.min(260, cfg.heightPx) }}>
          <div
            className="grid h-full w-full"
            style={{
              gridTemplateColumns: `repeat(${visibleSlides.length}, minmax(0, 1fr))`,
              gap: `${cfg.gapPx}px`,
            }}
          >
            {visibleSlides.map((slide) => (
              <div key={slide.id} className="relative h-full overflow-hidden bg-slate-800">
                {slide.imageUrl ? (
                  <img
                    src={slide.imageUrl}
                    alt={slide.alt}
                    className={`w-full h-full object-cover transition-transform duration-500 ${
                      cfg.parallax ? 'scale-110' : ''
                    }`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                    Select slide image
                  </div>
                )}
                {cfg.showCaptionOverlay && (slide.title || slide.subtitle) && (
                  <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent text-white">
                    {slide.badge && (
                      <span
                        className="inline-block text-[10px] font-mono font-bold px-1.5 py-0.5 rounded mb-1"
                        style={{ backgroundColor: cfg.accentColor }}
                      >
                        {slide.badge}
                      </span>
                    )}
                    {slide.title && <div className="text-sm font-bold leading-snug">{slide.title}</div>}
                    {slide.subtitle && <div className="text-[11px] text-slate-200/90 line-clamp-2">{slide.subtitle}</div>}
                  </div>
                )}
              </div>
            ))}
          </div>

          {cfg.prevNextButtons && totalPages > 1 && (
            <>
              <button
                type="button"
                onClick={() => stepPage(-1)}
                aria-label="Previous slide"
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-950/70 text-white flex items-center justify-center hover:bg-slate-950"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => stepPage(1)}
                aria-label="Next slide"
                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-950/70 text-white flex items-center justify-center hover:bg-slate-950"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {cfg.selectorPosition !== 'bottom-outside' && renderSelectorPreview()}
        </div>
        {cfg.selectorPosition === 'bottom-outside' && renderSelectorPreview()}
      </div>

      {/* Slides Manager */}
      <div className="space-y-2">
        {cfg.slides.map((slide, idx) => (
          <div
            key={slide.id}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-lg border border-[var(--border)] bg-[var(--canvas)] items-center"
          >
            <input
              value={slide.title || ''}
              onChange={(e) => updateSlide(idx, { title: e.target.value })}
              placeholder={`Slide ${idx + 1} title`}
              className="input-base text-xs sm:col-span-3"
            />
            <input
              value={slide.subtitle || ''}
              onChange={(e) => updateSlide(idx, { subtitle: e.target.value })}
              placeholder="Caption / subtitle"
              className="input-base text-xs sm:col-span-3"
            />
            <input
              value={slide.imageUrl}
              onChange={(e) => updateSlide(idx, { imageUrl: e.target.value })}
              placeholder="Image URL"
              className="input-base text-xs font-mono sm:col-span-3"
            />
            <button
              type="button"
              onClick={() => setPickerState({ mode: 'replace', idx })}
              className="btn-secondary px-2 py-1.5 text-xs sm:col-span-2 justify-center"
            >
              <FolderOpen className="w-3.5 h-3.5" /> Media Library
            </button>
            <button
              type="button"
              onClick={() => removeSlide(idx)}
              aria-label={`Remove slide ${idx + 1}`}
              className="sm:col-span-1 justify-self-end p-1 text-rose-500 hover:bg-rose-500/10 rounded"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <MediaLibraryPickerModal
        open={Boolean(pickerState)}
        media={media}
        accept="image"
        multiple={pickerState?.mode === 'add-multi'}
        title={pickerState?.mode === 'add-multi' ? 'Select Slide Images from Media Library' : 'Choose Slide Image'}
        onClose={() => setPickerState(null)}
        onSelect={(items) => {
          if (!pickerState || items.length === 0) return;
          if (pickerState.mode === 'add-multi') {
            const added = items.map((m, i) => ({
              id: `flk-s-${Date.now().toString(36)}-${i}`,
              imageUrl: m.url,
              alt: m.alt || m.title,
              title: m.title,
              subtitle: m.caption || '',
              badge: String(cfg.slides.length + i + 1).padStart(2, '0'),
            }));
            patch({ slides: [...cfg.slides, ...added] });
          } else {
            const m = items[0];
            updateSlide(pickerState.idx, { imageUrl: m.url, alt: m.alt || m.title });
          }
          setPickerState(null);
        }}
      />
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   2. INFINITE SCROLL POST FEED BLOCK EDITOR (WITH PAYWALL CARD REPLACEMENT)
   ═══════════════════════════════════════════════════════════════════════════ */
export const InfiniteScrollBlockEditor: React.FC<{
  value?: InfiniteScrollConfig;
  media: MediaItem[];
  categories: CategoryItem[];
  posts: PostEntry[];
  onChange: (next: InfiniteScrollConfig) => void;
}> = ({ value, media, categories, posts, onChange }) => {
  const cfg = normalizeInfiniteScroll(value);
  const [paywallPickerOpen, setPaywallPickerOpen] = useState(false);
  const patch = (u: Partial<InfiniteScrollConfig>) => onChange(normalizeInfiniteScroll({ ...cfg, ...u }));

  const publishedPosts = posts.filter((p) => {
    if (p.status !== 'published') return false;
    if (cfg.categoryFilter && !p.categoryIds.includes(cfg.categoryFilter)) return false;
    return true;
  });
  const paywallCount = publishedPosts.filter((p) => p.paywall?.enabled).length;
  const previewPaywallImg = cfg.paywallImageUrl || DEFAULT_PAYWALL_ILLUSTRATION_DATA_URI;

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
          <InfinityIcon className="w-4 h-4 text-[var(--accent)]" />
          <span>Infinite Scroll Post Feed</span>
          <span className="text-[11px] font-mono text-[var(--muted)]">
            {publishedPosts.length} published · {paywallCount} paywalled
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Feed Heading</label>
          <input
            value={cfg.heading}
            onChange={(e) => patch({ heading: e.target.value })}
            className="input-base text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Layout Style</label>
          <select
            value={cfg.layout}
            onChange={(e) => patch({ layout: e.target.value as InfiniteScrollLayout })}
            className="input-base text-xs"
          >
            <option value="editorial">Editorial Stream (Full-Width)</option>
            <option value="cards">Responsive Card Grid</option>
            <option value="compact">Compact Reading List</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Category Filter</label>
          <select
            value={cfg.categoryFilter}
            onChange={(e) => patch({ categoryFilter: e.target.value })}
            className="input-base text-xs"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Posts per Batch</label>
          <input
            type="number"
            min={1}
            max={20}
            value={cfg.postsPerBatch}
            onChange={(e) => patch({ postsPerBatch: Number(e.target.value) || 3 })}
            className="input-base text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Scroll Trigger</label>
          <select
            value={cfg.loadMode}
            onChange={(e) => patch({ loadMode: e.target.value as 'auto' | 'button' })}
            className="input-base text-xs"
          >
            <option value="auto">Auto Infinite Scroll</option>
            <option value="button">Load More Button</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Accent Color</label>
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="h-9 w-full rounded border border-[var(--border)] bg-[var(--canvas)] p-0.5 cursor-pointer"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">End-of-Feed Message</label>
          <input
            value={cfg.endMessage}
            onChange={(e) => patch({ endMessage: e.target.value })}
            className="input-base text-xs"
          />
        </div>
      </div>

      {/* Paywall Replacement Card Settings */}
      <div className="p-3 rounded-xl bg-[var(--canvas)] border border-[var(--border)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
            <Lock className="w-3.5 h-3.5 text-amber-500" />
            Paywalled Post Replacement Card
          </div>
          {cfg.paywallImageUrl && (
            <button
              type="button"
              onClick={() => patch({ paywallImageUrl: '' })}
              className="text-[11px] text-[var(--accent)] hover:underline"
            >
              Reset to Default Illustration
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <input
            value={cfg.paywallImageUrl}
            onChange={(e) => patch({ paywallImageUrl: e.target.value })}
            placeholder="Custom paywall image URL (blank = default art)"
            className="input-base text-xs font-mono sm:col-span-2"
          />
          <button
            type="button"
            onClick={() => setPaywallPickerOpen(true)}
            className="btn-secondary px-3 py-1.5 text-xs justify-center"
          >
            <FolderOpen className="w-3.5 h-3.5" /> Choose Picture from Library
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <input
            value={cfg.paywallBadgeLabel}
            onChange={(e) => patch({ paywallBadgeLabel: e.target.value })}
            placeholder="Badge (e.g. Premium Member Edition)"
            className="input-base text-xs"
          />
          <input
            value={cfg.paywallHeading}
            onChange={(e) => patch({ paywallHeading: e.target.value })}
            placeholder="Invitation heading"
            className="input-base text-xs"
          />
          <input
            value={cfg.paywallButtonLabel}
            onChange={(e) => patch({ paywallButtonLabel: e.target.value })}
            placeholder="CTA Button label"
            className="input-base text-xs"
          />
        </div>
        <textarea
          rows={2}
          value={cfg.paywallDescription}
          onChange={(e) => patch({ paywallDescription: e.target.value })}
          placeholder="Invitation message encouraging readers to unlock paywalled posts..."
          className="input-base text-xs"
        />

        {/* Preview of Paywall Replacement Card */}
        <div className="rounded-lg overflow-hidden border border-amber-500/30 bg-slate-950 text-slate-100 grid grid-cols-1 sm:grid-cols-12">
          <div className="sm:col-span-5 h-36 sm:h-auto bg-slate-900 overflow-hidden">
            <img
              src={previewPaywallImg}
              alt="Paywall invitation visual"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="sm:col-span-7 p-3.5 flex flex-col justify-center gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
              {cfg.paywallBadgeLabel}
            </span>
            <div className="text-sm font-bold">{cfg.paywallHeading}</div>
            <p className="text-xs text-slate-300 leading-relaxed">{cfg.paywallDescription}</p>
            <div className="pt-1">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold text-white"
                style={{ backgroundColor: cfg.accentColor }}
              >
                <Lock className="w-3 h-3" /> {cfg.paywallButtonLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      <MediaLibraryPickerModal
        open={paywallPickerOpen}
        media={media}
        accept="image"
        title="Choose Paywall Card Picture"
        onClose={() => setPaywallPickerOpen(false)}
        onSelect={(items) => {
          if (items[0]) patch({ paywallImageUrl: items[0].url });
          setPaywallPickerOpen(false);
        }}
      />
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   3. TABS CONTENT SECTIONS BLOCK EDITOR
   ═══════════════════════════════════════════════════════════════════════════ */
export const TabsBlockEditor: React.FC<{
  value?: TabsBlockConfig;
  onChange: (next: TabsBlockConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeTabsBlock(value);
  const [previewIdx, setPreviewIdx] = useState<number>(cfg.defaultActiveIndex);

  const patch = (u: Partial<TabsBlockConfig>) => onChange(normalizeTabsBlock({ ...cfg, ...u }));

  const addTab = () => {
    const n = cfg.tabs.length + 1;
    patch({
      tabs: [
        ...cfg.tabs,
        {
          id: `tab-${Date.now().toString(36)}`,
          title: `Section ${n}`,
          subtitle: '',
          badge: String(n).padStart(2, '0'),
          content: `Content for tab section ${n}. Supports concise editorial text and Markdown links.`,
        },
      ],
    });
  };

  const updateTab = (idx: number, u: Partial<TabsBlockConfig['tabs'][number]>) => {
    patch({ tabs: cfg.tabs.map((t, i) => (i === idx ? { ...t, ...u } : t)) });
  };

  const moveTab = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= cfg.tabs.length) return;
    const next = [...cfg.tabs];
    [next[idx], next[target]] = [next[target], next[idx]];
    patch({ tabs: next });
  };

  const removeTab = (idx: number) => {
    if (cfg.tabs.length <= 1) return;
    const next = cfg.tabs.filter((_, i) => i !== idx);
    patch({ tabs: next });
    setPreviewIdx((cur) => (cur >= next.length ? next.length - 1 : cur));
  };

  const handlePreviewClick = (idx: number) => {
    if (previewIdx === idx && (cfg.allowHideContent || cfg.visibilityMode !== 'show-selected')) {
      setPreviewIdx(-1);
    } else {
      setPreviewIdx(idx);
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
          <FolderKanban className="w-4 h-4 text-[var(--accent)]" />
          <span>Tabbed Sections Block</span>
          <span className="text-[11px] font-mono text-[var(--muted)]">{cfg.tabs.length} tabs</span>
        </div>
        <button type="button" onClick={addTab} className="btn-primary px-2.5 py-1 text-xs">
          <Plus className="w-3.5 h-3.5" /> Add Tab
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Optional Heading</label>
          <input
            value={cfg.heading || ''}
            onChange={(e) => patch({ heading: e.target.value })}
            placeholder="e.g. Specifications"
            className="input-base text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Tab Style</label>
          <select
            value={cfg.layout}
            onChange={(e) => patch({ layout: e.target.value as TabsLayoutStyle })}
            className="input-base text-xs"
          >
            <option value="underline">Underline Bar</option>
            <option value="pills">Modern Pills</option>
            <option value="boxed">Boxed Folder</option>
            <option value="vertical">Vertical Sidebar</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Content Visibility Mode</label>
          <select
            value={cfg.visibilityMode}
            onChange={(e) => {
              const mode = e.target.value as TabsVisibilityMode;
              const nextDefault = mode === 'hidden-until-selected' ? -1 : 0;
              setPreviewIdx(nextDefault);
              patch({
                visibilityMode: mode,
                defaultActiveIndex: nextDefault,
                allowHideContent: mode !== 'show-selected' ? true : cfg.allowHideContent,
              });
            }}
            className="input-base text-xs"
          >
            <option value="show-selected">Show Selected Tab</option>
            <option value="collapsible">Collapsible (Click Active to Hide)</option>
            <option value="hidden-until-selected">Hidden Initially (Reveal on Click)</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Accent Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={cfg.accentColor}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="h-9 w-12 rounded border border-[var(--border)] bg-[var(--canvas)] p-0.5 cursor-pointer"
            />
            <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.allowHideContent}
                onChange={(e) => patch({ allowHideContent: e.target.checked })}
              />
              Toggle Hide
            </label>
          </div>
        </div>
      </div>

      {/* Live Interactive Tabs Preview */}
      <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--canvas)] space-y-2.5">
        <div
          className={`flex gap-1.5 ${
            cfg.layout === 'vertical' ? 'flex-col sm:flex-row' : 'flex-col'
          }`}
        >
          <div
            className={`flex flex-wrap gap-1.5 ${
              cfg.layout === 'vertical'
                ? 'sm:flex-col sm:w-44 shrink-0 border-b sm:border-b-0 sm:border-r border-[var(--border)] pb-2 sm:pb-0 sm:pr-3'
                : 'border-b border-[var(--border)] pb-2'
            }`}
          >
            {cfg.tabs.map((tab, idx) => {
              const active = previewIdx === idx;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handlePreviewClick(idx)}
                  className={`px-3 py-1.5 text-xs font-semibold transition-all text-left ${
                    cfg.layout === 'pills' ? 'rounded-full' : 'rounded-md'
                  } ${
                    active
                      ? 'text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] bg-[var(--surface)] border border-[var(--border)]'
                  }`}
                  style={active ? { backgroundColor: cfg.accentColor } : undefined}
                >
                  {tab.title}
                </button>
              );
            })}
          </div>
          <div className="flex-1 min-w-0 pt-1">
            {previewIdx >= 0 && cfg.tabs[previewIdx] ? (
              <div className="text-xs text-[var(--ink)] leading-relaxed space-y-1">
                {cfg.tabs[previewIdx].subtitle && (
                  <div className="text-[11px] font-semibold text-[var(--muted)]">
                    {cfg.tabs[previewIdx].subtitle}
                  </div>
                )}
                <p className="whitespace-pre-wrap">{cfg.tabs[previewIdx].content}</p>
              </div>
            ) : (
              <div className="text-xs italic text-[var(--muted)] py-2">
                Content is currently hidden. Click any tab above to reveal its section.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tab Sections Editor */}
      <div className="space-y-2">
        {cfg.tabs.map((tab, idx) => (
          <div
            key={tab.id}
            className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--canvas)] space-y-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono text-[var(--muted)]">#{idx + 1}</span>
              <input
                value={tab.title}
                onChange={(e) => updateTab(idx, { title: e.target.value })}
                placeholder="Tab label"
                className="input-base text-xs flex-1 min-w-[140px]"
              />
              <input
                value={tab.subtitle || ''}
                onChange={(e) => updateTab(idx, { subtitle: e.target.value })}
                placeholder="Optional subtitle"
                className="input-base text-xs flex-1 min-w-[140px]"
              />
              <button
                type="button"
                onClick={() => moveTab(idx, -1)}
                disabled={idx === 0}
                className="p-1 text-[var(--muted)] hover:text-[var(--ink)] disabled:opacity-30"
                aria-label="Move tab up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => moveTab(idx, 1)}
                disabled={idx === cfg.tabs.length - 1}
                className="p-1 text-[var(--muted)] hover:text-[var(--ink)] disabled:opacity-30"
                aria-label="Move tab down"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => removeTab(idx)}
                disabled={cfg.tabs.length <= 1}
                className="p-1 text-rose-500 hover:bg-rose-500/10 rounded disabled:opacity-30"
                aria-label="Remove tab"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="w-full">
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1">
                Tab Content
              </label>
              <textarea
                rows={6}
                value={tab.content}
                onChange={(e) => updateTab(idx, { content: e.target.value })}
                placeholder="Write section text or Markdown content..."
                className="input-base w-full min-h-[156px] resize-y text-xs leading-relaxed"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   4. INTERACTIVE POLL BLOCK EDITOR (20 CUSTOMIZABLE DESIGNS + UNIQUE IP VOTE)
   ═══════════════════════════════════════════════════════════════════════════ */
export const PollBlockEditor: React.FC<{
  value?: PollBlockConfig;
  media: MediaItem[];
  onChange: (next: PollBlockConfig) => void;
}> = ({ value, media, onChange }) => {
  const cfg = normalizePollBlock(value);
  const [selectedPreviewOpt, setSelectedPreviewOpt] = useState<string>('');
  const [previewSubmitted, setPreviewSubmitted] = useState(false);
  const [previewCounts, setPreviewCounts] = useState<Record<string, number>>({});
  const [saveNotice, setSaveNotice] = useState<string>('');
  const [bgPickerOpen, setBgPickerOpen] = useState(false);

  const patch = (u: Partial<PollBlockConfig>) => onChange(normalizePollBlock({ ...cfg, ...u }));

  const addOption = () => {
    const n = cfg.options.length + 1;
    patch({
      options: [
        ...cfg.options,
        { id: `opt-${Date.now().toString(36).slice(-4)}-${n}`, label: `Option ${n}` },
      ],
    });
  };

  const updateOption = (idx: number, label: string) => {
    patch({ options: cfg.options.map((o, i) => (i === idx ? { ...o, label } : o)) });
  };

  const removeOption = (idx: number) => {
    if (cfg.options.length <= 2) return;
    patch({ options: cfg.options.filter((_, i) => i !== idx) });
  };

  const savePollNow = async () => {
    const ts = new Date().toISOString();
    patch({ savedAt: ts });
    try {
      const saved = await api.savePoll(cfg.pollId, {
        question: cfg.question,
        options: cfg.options,
      });
      setPreviewCounts(saved.counts || {});
      setSaveNotice(`Poll "${cfg.pollId}" saved to encrypted vault (${saved.totalVotes} votes)`);
    } catch {
      setSaveNotice(`Poll "${cfg.pollId}" saved on block`);
    }
    setTimeout(() => setSaveNotice(''), 3000);
  };

  const castPreviewVote = () => {
    if (!selectedPreviewOpt) return;
    setPreviewCounts((prev) => ({
      ...prev,
      [selectedPreviewOpt]: (prev[selectedPreviewOpt] || 0) + 1,
    }));
    setPreviewSubmitted(true);
  };

  const resetPreviewVote = () => {
    setPreviewSubmitted(false);
    setSelectedPreviewOpt('');
  };

  const designMeta = POLL_DESIGNS.find((d) => d.id === cfg.design) || POLL_DESIGNS[0];
  const results = computePollResults(cfg.options, previewCounts);
  const isDarkCard =
    designMeta.theme === 'dark' ||
    designMeta.theme === 'gradient' ||
    cfg.backgroundType === 'image' ||
    cfg.backgroundType === 'gradient';

  const designPreviewStyle: React.CSSProperties =
    designMeta.id === 'gradient-aurora'
      ? { background: `linear-gradient(135deg, #1e1b4b, #4c1d95, ${cfg.accentColor})` }
      : designMeta.id === 'royal-velvet'
      ? { background: 'linear-gradient(135deg, #240a34, #431156, #1b0b29)' }
      : designMeta.id === 'solar-ember'
      ? { background: 'linear-gradient(135deg, #7c2d12, #c2410c, #9a3412)' }
      : designMeta.id === 'forest-botanical'
      ? { background: 'linear-gradient(135deg, #052117, #0a3625)' }
      : designMeta.id === 'oceanic-depth'
      ? { background: 'linear-gradient(135deg, #082032, #0c3554)' }
      : designMeta.id === 'cyber-slate'
      ? { backgroundColor: '#0b1117' }
      : designMeta.id === 'copper-industrial'
      ? { backgroundColor: '#181615' }
      : designMeta.id === 'linen-journal'
      ? { backgroundColor: '#f7f4ec' }
      : designMeta.id === 'pastel-studio'
      ? { background: 'linear-gradient(135deg, #fdf2f8, #f5f3ff)' }
      : designMeta.id === 'arctic-frost'
      ? { background: 'linear-gradient(135deg, #f0f9ff, #e0f2fe)' }
      : designMeta.theme === 'dark'
      ? { backgroundColor: '#0f172a' }
      : {};

  const bgStyle: React.CSSProperties =
    cfg.backgroundType === 'color'
      ? { backgroundColor: cfg.backgroundColor }
      : cfg.backgroundType === 'gradient'
      ? { background: `linear-gradient(135deg, ${cfg.backgroundColor}, ${cfg.backgroundGradientTo})` }
      : cfg.backgroundType === 'image' && cfg.backgroundImageUrl
      ? {
          backgroundImage: `linear-gradient(rgba(15,23,42,${(cfg.backgroundOverlayOpacity / 100).toFixed(2)}), rgba(15,23,42,${(cfg.backgroundOverlayOpacity / 100).toFixed(2)})), url(${cfg.backgroundImageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : designPreviewStyle;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
          <BarChart3 className="w-4 h-4 text-[var(--accent)]" />
          <span>Interactive Poll Block</span>
          <span className="text-[11px] font-mono text-[var(--muted)]">
            ID: {cfg.pollId} · 1 Vote / Unique IP
          </span>
        </div>
        <div className="flex items-center gap-2">
          {saveNotice && (
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              {saveNotice}
            </span>
          )}
          <button type="button" onClick={savePollNow} className="btn-primary px-2.5 py-1 text-xs">
            <Save className="w-3.5 h-3.5" /> Save Poll
          </button>
        </div>
      </div>

      {/* 20 Customizable Designs Grid */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" /> 20 Customizable Poll Designs
          </label>
          <span className="text-[11px] text-[var(--muted)]">{designMeta.summary}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {POLL_DESIGNS.map((d, idx) => (
            <button
              key={d.id}
              type="button"
              onClick={() => patch({ design: d.id as PollDesignId, accentColor: d.defaultAccent })}
              className={`px-2.5 py-2 rounded-lg text-left border transition-all ${
                cfg.design === d.id
                  ? 'border-[var(--accent)] bg-[var(--accent)]/10 ring-1 ring-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--canvas)] hover:border-[var(--accent)]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-mono text-[var(--muted)]">{String(idx + 1).padStart(2, '0')}</span>
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: d.defaultAccent }}
                />
              </div>
              <div className="text-[11px] font-semibold text-[var(--ink)] truncate mt-0.5">{d.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Poll Question, Description, Button Label & Accent */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
        <div className="sm:col-span-2">
          <label className="block text-[11px] text-[var(--muted)] mb-1">Poll Question</label>
          <input
            value={cfg.question}
            onChange={(e) => patch({ question: e.target.value })}
            className="input-base text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Vote Button Label</label>
          <input
            value={cfg.voteButtonLabel}
            onChange={(e) => patch({ voteButtonLabel: e.target.value })}
            className="input-base text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Accent Color</label>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={cfg.accentColor}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="h-9 w-11 rounded border border-[var(--border)] bg-[var(--canvas)] p-0.5 cursor-pointer"
            />
            <input
              value={cfg.accentColor}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="input-base text-xs font-mono"
            />
          </div>
        </div>
      </div>

      <input
        value={cfg.description || ''}
        onChange={(e) => patch({ description: e.target.value })}
        placeholder="Optional helper text shown beneath the question..."
        className="input-base text-xs"
      />

      {/* Optional Icon & Optional Background */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] text-xs">
        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold text-[var(--muted)]">Optional Poll Icon</label>
          <div className="grid grid-cols-6 gap-1">
            {POLL_ICONS.map((ic) => (
              <button
                key={ic.id}
                type="button"
                title={ic.label}
                onClick={() => patch({ icon: ic.id as PollIconId })}
                className={`h-8 rounded border flex items-center justify-center transition-colors ${
                  cfg.icon === ic.id
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                {ic.id === 'none' ? (
                  <span className="text-[10px] font-mono">Off</span>
                ) : (
                  <span
                    className="inline-flex"
                    dangerouslySetInnerHTML={{ __html: renderPollIconSvg(ic.id, 15) }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[11px] font-semibold text-[var(--muted)] flex items-center gap-1">
            <ImageIcon className="w-3.5 h-3.5" /> Optional Background
          </label>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={cfg.backgroundType}
              onChange={(e) => patch({ backgroundType: e.target.value as PollBackgroundType })}
              className="input-base text-xs"
            >
              <option value="none">Theme Default</option>
              <option value="color">Solid Color</option>
              <option value="gradient">Custom Gradient</option>
              <option value="image">Background Image</option>
            </select>
            {cfg.backgroundType === 'color' && (
              <input
                type="color"
                value={cfg.backgroundColor}
                onChange={(e) => patch({ backgroundColor: e.target.value })}
                className="h-9 w-full rounded border border-[var(--border)] p-0.5 cursor-pointer"
              />
            )}
            {cfg.backgroundType === 'gradient' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={cfg.backgroundColor}
                  onChange={(e) => patch({ backgroundColor: e.target.value })}
                  className="h-9 flex-1 rounded border border-[var(--border)] p-0.5 cursor-pointer"
                />
                <input
                  type="color"
                  value={cfg.backgroundGradientTo}
                  onChange={(e) => patch({ backgroundGradientTo: e.target.value })}
                  className="h-9 flex-1 rounded border border-[var(--border)] p-0.5 cursor-pointer"
                />
              </div>
            )}
            {cfg.backgroundType === 'image' && (
              <button
                type="button"
                onClick={() => setBgPickerOpen(true)}
                className="btn-secondary px-2.5 py-1.5 text-xs justify-center"
              >
                <FolderOpen className="w-3.5 h-3.5" /> Media Library
              </button>
            )}
          </div>
          {cfg.backgroundType === 'image' && (
            <div className="flex items-center gap-2">
              <input
                value={cfg.backgroundImageUrl || ''}
                onChange={(e) => patch({ backgroundImageUrl: e.target.value })}
                placeholder="Background image URL"
                className="input-base text-xs font-mono flex-1"
              />
              <label className="text-[10px] text-[var(--muted)] whitespace-nowrap">
                Scrim {cfg.backgroundOverlayOpacity}%
                <input
                  type="range"
                  min={0}
                  max={90}
                  value={cfg.backgroundOverlayOpacity}
                  onChange={(e) => patch({ backgroundOverlayOpacity: Number(e.target.value) })}
                  className="w-16 ml-1 align-middle"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Options CRUD */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Poll Choices ({cfg.options.length})
          </span>
          <button type="button" onClick={addOption} className="btn-secondary px-2 py-1 text-[11px]">
            <Plus className="w-3 h-3" /> Add Choice
          </button>
        </div>
        {cfg.options.map((opt, idx) => (
          <div key={opt.id} className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-[var(--muted)] w-5">{idx + 1}.</span>
            <input
              value={opt.label}
              onChange={(e) => updateOption(idx, e.target.value)}
              className="input-base text-xs flex-1"
            />
            <button
              type="button"
              onClick={() => removeOption(idx)}
              disabled={cfg.options.length <= 2}
              className="p-1 text-rose-500 hover:bg-rose-500/10 rounded disabled:opacity-30"
              aria-label={`Remove option ${idx + 1}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Interactive Live Poll Preview (Modify selection before clicking Vote -> Show Results) */}
      <div
        className={`rounded-xl border p-5 transition-all ${
          isDarkCard
            ? 'text-white border-white/15'
            : 'bg-white text-slate-900 border-slate-200'
        }`}
        style={{
          ...bgStyle,
          borderTop: `3px solid ${cfg.accentColor}`,
        }}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-start gap-3">
            {cfg.icon !== 'none' && (
              <span
                className="w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 text-white"
                style={{ backgroundColor: cfg.accentColor }}
                dangerouslySetInnerHTML={{ __html: renderPollIconSvg(cfg.icon, 18) }}
              />
            )}
            <div>
              <div className="text-sm font-bold leading-snug">{cfg.question}</div>
              {cfg.description && <p className="text-xs opacity-75 mt-0.5">{cfg.description}</p>}
            </div>
          </div>
          {previewSubmitted && (
            <button
              type="button"
              onClick={resetPreviewVote}
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-black/15 hover:bg-black/25 shrink-0"
            >
              <RotateCcw className="w-3 h-3" /> Test Again
            </button>
          )}
        </div>

        {!previewSubmitted ? (
          <div className="space-y-2">
            {cfg.options.map((opt) => {
              const selected = selectedPreviewOpt === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedPreviewOpt(opt.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-left text-xs font-medium transition-all ${
                    isDarkCard
                      ? selected
                        ? 'bg-white/15 border-white'
                        : 'bg-white/5 border-white/15 hover:bg-white/10'
                      : selected
                      ? 'bg-blue-50/70'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-400'
                  }`}
                  style={selected ? { borderColor: cfg.accentColor } : undefined}
                >
                  <span>{opt.label}</span>
                  <span
                    className="w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0"
                    style={{
                      borderColor: selected ? cfg.accentColor : 'currentColor',
                      backgroundColor: selected ? cfg.accentColor : 'transparent',
                    }}
                  >
                    {selected && <Check className="w-2.5 h-2.5 text-white" />}
                  </span>
                </button>
              );
            })}
            <div className="pt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] opacity-70">
                {selectedPreviewOpt
                  ? 'You can change your choice before clicking Vote.'
                  : 'Select an option to enable the Vote button.'}
              </span>
              <button
                type="button"
                disabled={!selectedPreviewOpt}
                onClick={castPreviewVote}
                className="px-4 py-2 rounded-lg text-xs font-bold text-white transition-opacity disabled:opacity-40"
                style={{ backgroundColor: cfg.accentColor }}
              >
                {cfg.voteButtonLabel}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {results.rows.map((row) => (
              <div key={row.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    {row.label}
                    {selectedPreviewOpt === row.id && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                        Your Vote
                      </span>
                    )}
                  </span>
                  <span className="font-mono tabular-nums">
                    {cfg.showPercentages ? `${row.pct}%` : ''} ({row.votes})
                  </span>
                </div>
                <div className="h-2.5 rounded-full overflow-hidden bg-current/10">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(2, row.pct)}%`, backgroundColor: cfg.accentColor }}
                  />
                </div>
              </div>
            ))}
            {cfg.showTotalVotes && (
              <div className="pt-1 text-[11px] font-mono opacity-75">
                Total votes recorded: {results.totalVotes} · Enforced 1 vote per unique IP on server
              </div>
            )}
          </div>
        )}
      </div>

      <MediaLibraryPickerModal
        open={bgPickerOpen}
        media={media}
        accept="image"
        title="Choose Poll Background Image"
        onClose={() => setBgPickerOpen(false)}
        onSelect={(items) => {
          if (items[0]) patch({ backgroundImageUrl: items[0].url });
          setBgPickerOpen(false);
        }}
      />
    </div>
  );
};
