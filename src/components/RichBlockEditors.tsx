import React, { useState } from 'react';
import {
  Clock,
  Columns,
  FolderOpen,
  Grid,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  ContentBlock,
  FlexGallerySlide,
  MediaItem,
  MosaicTile,
  TimelineItem,
} from '../types/cms';
import { buildOpenStreetMapEmbedUrl } from '../utils/content';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

interface FlexGalleryEditorProps {
  data: ContentBlock['data'];
  media: MediaItem[];
  onChange: (patch: Partial<ContentBlock['data']>) => void;
}

export const FlexGalleryBlockEditor: React.FC<FlexGalleryEditorProps> = ({
  data,
  media,
  onChange,
}) => {
  const slides = data.flexSlides || [];
  const [activeIdx, setActiveIdx] = useState(0);
  const [pickerState, setPickerState] = useState<{ open: boolean; targetIdx: number | 'add' }>({
    open: false,
    targetIdx: 'add',
  });
  const imageMedia = media.filter((m) => m.kind === 'image' || m.kind === 'vector');

  const updateSlide = (idx: number, patch: Partial<FlexGallerySlide>) => {
    const next = [...slides];
    next[idx] = { ...next[idx], ...patch };
    onChange({ flexSlides: next });
  };

  const addSlide = () => {
    const fallbackImg = imageMedia[slides.length % Math.max(1, imageMedia.length)]?.url || '';
    onChange({
      flexSlides: [
        ...slides,
        {
          id: `fg-${Date.now()}`,
          title: `Panel ${slides.length + 1}`,
          subtitle: 'Expanding flex gallery panel',
          url: fallbackImg,
          alt: `Panel ${slides.length + 1}`,
        },
      ],
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Columns className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Flex Gallery Accordion</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="text-slate-500">Height:</label>
          <input
            type="number"
            min={260}
            max={680}
            step={20}
            value={data.flexHeightPx || 420}
            onChange={(e) => onChange({ flexHeightPx: Number(e.target.value) || 420 })}
            className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={() => setPickerState({ open: true, targetIdx: 'add' })}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-medium hover:border-blue-500 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-blue-600" /> Add from Library
          </button>
          <button
            type="button"
            onClick={addSlide}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Panel
          </button>
        </div>
      </div>

      {/* Live Expanding Flex Accordion Preview */}
      {slides.length > 0 && (
        <div
          className="flex gap-2 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 p-2 bg-slate-950"
          style={{ height: `${Math.min(300, data.flexHeightPx || 420)}px` }}
        >
          {slides.map((slide, idx) => {
            const expanded = idx === activeIdx;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                onMouseEnter={() => setActiveIdx(idx)}
                className="relative rounded-lg overflow-hidden transition-all duration-500 ease-out text-left cursor-pointer"
                style={{ flex: expanded ? 5 : 1, minWidth: '48px' }}
              >
                {slide.url ? (
                  <img
                    src={slide.url}
                    alt={slide.alt || slide.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-slate-800" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                  <span className="text-[10px] font-mono opacity-80 block">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className={`font-semibold text-sm truncate ${expanded ? 'opacity-100' : 'opacity-80'}`}>
                    {slide.title}
                  </div>
                  {expanded && slide.subtitle && (
                    <p className="text-xs text-slate-200 line-clamp-2 mt-0.5">{slide.subtitle}</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Slide Controls */}
      <div className="space-y-2">
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className="grid grid-cols-1 md:grid-cols-12 gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 items-center"
          >
            <input
              value={slide.title}
              onChange={(e) => updateSlide(idx, { title: e.target.value })}
              placeholder="Panel title"
              className="md:col-span-3 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <input
              value={slide.subtitle || ''}
              onChange={(e) => updateSlide(idx, { subtitle: e.target.value })}
              placeholder="Subtitle / caption"
              className="md:col-span-3 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <input
              value={slide.url}
              onChange={(e) => updateSlide(idx, { url: e.target.value })}
              placeholder="Image URL"
              className="md:col-span-3 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => setPickerState({ open: true, targetIdx: idx })}
              className="md:col-span-2 inline-flex items-center justify-center gap-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <FolderOpen className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="truncate">Library…</span>
            </button>
            <button
              type="button"
              onClick={() => onChange({ flexSlides: slides.filter((_, i) => i !== idx) })}
              className="md:col-span-1 justify-self-end p-1 text-slate-400 hover:text-red-500 cursor-pointer"
              aria-label="Remove flex slide"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <MediaLibraryPickerModal
        open={pickerState.open}
        media={media}
        accept="image"
        multiple={pickerState.targetIdx === 'add'}
        title={
          pickerState.targetIdx === 'add'
            ? 'Add Panels from Media Library'
            : `Choose Image for Panel #${Number(pickerState.targetIdx) + 1}`
        }
        selectedUrls={
          typeof pickerState.targetIdx === 'number' && slides[pickerState.targetIdx]?.url
            ? [slides[pickerState.targetIdx].url]
            : []
        }
        onClose={() => setPickerState((p) => ({ ...p, open: false }))}
        onSelect={(picked) => {
          if (pickerState.targetIdx === 'add') {
            const appended: FlexGallerySlide[] = picked.map((m, idx) => ({
              id: `fg-${Date.now()}-${idx}`,
              title: m.title || `Panel ${slides.length + idx + 1}`,
              subtitle: m.caption || 'Expanding flex gallery panel',
              url: m.url,
              alt: m.alt || m.title,
            }));
            onChange({ flexSlides: [...slides, ...appended] });
          } else if (picked[0]) {
            updateSlide(pickerState.targetIdx, {
              url: picked[0].url,
              alt: picked[0].alt || picked[0].title,
            });
          }
        }}
      />
    </div>
  );
};

interface TimelineEditorProps {
  data: ContentBlock['data'];
  media: MediaItem[];
  onChange: (patch: Partial<ContentBlock['data']>) => void;
}

export const TimelineBlockEditor: React.FC<TimelineEditorProps> = ({
  data,
  media,
  onChange,
}) => {
  const items = data.timelineItems || [];
  const orientation = data.timelineOrientation || 'vertical';
  const scrollable = Boolean(data.timelineScrollable);
  const [pickerIdx, setPickerIdx] = useState<number | null>(null);

  const updateItem = (idx: number, patch: Partial<TimelineItem>) => {
    const next = [...items];
    next[idx] = { ...next[idx], ...patch };
    onChange({ timelineItems: next });
  };

  const addItem = () => {
    onChange({
      timelineItems: [
        ...items,
        {
          id: `tl-${Date.now()}`,
          date: `${new Date().getFullYear()}`,
          title: `Milestone ${items.length + 1}`,
          subtitle: 'Phase update',
          description: 'Describe what happened at this stage of the story or project.',
          badge: 'Milestone',
        },
      ],
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Customizable Timeline</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={orientation}
            onChange={(e) =>
              onChange({ timelineOrientation: e.target.value as 'vertical' | 'horizontal' })
            }
            className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value="vertical">Vertical</option>
            <option value="horizontal">Horizontal Track</option>
          </select>
          <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={scrollable}
              onChange={(e) => onChange({ timelineScrollable: e.target.checked })}
            />
            Scrollable container
          </label>
          {scrollable && orientation === 'vertical' && (
            <input
              type="number"
              min={220}
              max={800}
              step={20}
              value={data.timelineMaxHeightPx || 420}
              onChange={(e) => onChange({ timelineMaxHeightPx: Number(e.target.value) || 420 })}
              className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              title="Max height (px)"
            />
          )}
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Event
          </button>
        </div>
      </div>

      {/* Live Preview */}
      {items.length > 0 && (
        <div
          className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-3 ${
            orientation === 'horizontal'
              ? 'flex gap-3 overflow-x-auto'
              : scrollable
                ? 'overflow-y-auto space-y-3'
                : 'space-y-3'
          }`}
          style={
            scrollable && orientation === 'vertical'
              ? { maxHeight: `${Math.min(340, data.timelineMaxHeightPx || 420)}px` }
              : undefined
          }
        >
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 border-l-4 border-l-blue-600 ${
                orientation === 'horizontal' ? 'min-w-[240px] shrink-0' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-blue-600 dark:text-blue-400">
                <span>{item.date}</span>
                {item.badge && (
                  <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                    {item.badge}
                  </span>
                )}
              </div>
              <div className="font-semibold text-sm text-slate-900 dark:text-white mt-1">
                {item.title}
              </div>
              {item.subtitle && (
                <div className="text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</div>
              )}
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{item.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* Event Inputs */}
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                value={item.date}
                onChange={(e) => updateItem(idx, { date: e.target.value })}
                placeholder="Date (e.g. 2025 Q2)"
                className="sm:col-span-3 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <input
                value={item.title}
                onChange={(e) => updateItem(idx, { title: e.target.value })}
                placeholder="Event title"
                className="sm:col-span-4 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <input
                value={item.badge || ''}
                onChange={(e) => updateItem(idx, { badge: e.target.value })}
                placeholder="Badge (optional)"
                className="sm:col-span-2 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setPickerIdx(idx)}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
              >
                <FolderOpen className="w-3 h-3 text-blue-600 shrink-0" />
                <span className="truncate">{item.imageUrl ? 'Change' : 'Image…'}</span>
              </button>
              <button
                type="button"
                onClick={() => onChange({ timelineItems: items.filter((_, i) => i !== idx) })}
                className="sm:col-span-1 justify-self-end p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                aria-label="Remove timeline item"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <textarea
              rows={2}
              value={item.description}
              onChange={(e) => updateItem(idx, { description: e.target.value })}
              placeholder="Milestone description"
              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
        ))}
      </div>

      <MediaLibraryPickerModal
        open={pickerIdx !== null}
        media={media}
        accept="image"
        title={pickerIdx !== null ? `Choose Image for Event #${pickerIdx + 1}` : 'Choose Event Image'}
        selectedUrls={pickerIdx !== null && items[pickerIdx]?.imageUrl ? [items[pickerIdx].imageUrl!] : []}
        onClose={() => setPickerIdx(null)}
        onSelect={(picked) => {
          if (pickerIdx !== null && picked[0]) {
            updateItem(pickerIdx, { imageUrl: picked[0].url });
          }
        }}
      />
    </div>
  );
};

interface GridMosaicEditorProps {
  data: ContentBlock['data'];
  media: MediaItem[];
  onChange: (patch: Partial<ContentBlock['data']>) => void;
}

export const GridMosaicBlockEditor: React.FC<GridMosaicEditorProps> = ({
  data,
  media,
  onChange,
}) => {
  const tiles = data.mosaicTiles || [];
  const cols = data.mosaicColumns || 4;
  const gap = data.mosaicGapPx ?? 14;
  const rowH = data.mosaicRowHeightPx ?? 160;
  const draggableMasonry = Boolean(data.mosaicDraggableMasonry);
  const allowVisitorDrag = data.mosaicAllowVisitorDrag !== false;
  const stampFirst = Boolean(data.mosaicStampFirst);
  const [dragIdx, setDragIdx] = React.useState<number | null>(null);
  const [overIdx, setOverIdx] = React.useState<number | null>(null);
  const [pickerState, setPickerState] = useState<{ open: boolean; targetIdx: number | 'add' }>({
    open: false,
    targetIdx: 'add',
  });
  const imageMedia = media.filter((m) => m.kind === 'image' || m.kind === 'vector');

  const updateTile = (idx: number, patch: Partial<MosaicTile>) => {
    const next = [...tiles];
    next[idx] = { ...next[idx], ...patch };
    onChange({ mosaicTiles: next });
  };

  const reorderTiles = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= tiles.length || toIdx >= tiles.length) return;
    const next = [...tiles];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange({ mosaicTiles: next });
  };

  const addTile = () => {
    const fallback = imageMedia[tiles.length % Math.max(1, imageMedia.length)];
    onChange({
      mosaicTiles: [
        ...tiles,
        {
          id: `mt-${Date.now()}`,
          url: fallback?.url || '',
          alt: fallback?.alt || `Tile ${tiles.length + 1}`,
          caption: fallback?.title || `Mosaic Tile ${tiles.length + 1}`,
          colSpan: tiles.length === 0 ? 2 : 1,
          rowSpan: tiles.length === 0 ? 2 : 1,
        },
      ],
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Grid className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>CSS Grid Mosaic Gallery</span>
          {draggableMasonry && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-600/10 text-blue-600 dark:text-blue-400">
              Packery Masonry
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={cols}
            onChange={(e) => onChange({ mosaicColumns: Number(e.target.value) as 2 | 3 | 4 })}
            className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value={2}>2 Columns</option>
            <option value={3}>3 Columns</option>
            <option value={4}>4 Columns</option>
          </select>
          <label className="text-slate-500">Gap:</label>
          <input
            type="number"
            min={4}
            max={32}
            value={gap}
            onChange={(e) => onChange({ mosaicGapPx: Number(e.target.value) || 14 })}
            className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={() => setPickerState({ open: true, targetIdx: 'add' })}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-medium hover:border-blue-500 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-blue-600" /> Add from Library
          </button>
          <button
            type="button"
            onClick={addTile}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Tile
          </button>
        </div>
      </div>

      {/* Optional Full Width & Packery Draggable Masonry Controls */}
      <div className="flex flex-wrap items-center gap-4 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs">
        <label className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            data-testid="mosaic-fullwidth-toggle"
            checked={Boolean(data.mosaicFullWidth)}
            onChange={(e) => onChange({ mosaicFullWidth: e.target.checked })}
          />
          Full Width (Edge-to-Edge)
        </label>
        <label className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={draggableMasonry}
            onChange={(e) => onChange({ mosaicDraggableMasonry: e.target.checked })}
          />
          Enable Draggable Masonry Layout (Packery-style bin-packing)
        </label>
        {draggableMasonry && (
          <>
            <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={allowVisitorDrag}
                onChange={(e) => onChange({ mosaicAllowVisitorDrag: e.target.checked })}
              />
              Allow visitors to drag &amp; rearrange tiles
            </label>
            <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={stampFirst}
                onChange={(e) => onChange({ mosaicStampFirst: e.target.checked })}
              />
              Stamp first tile (pinned corner)
            </label>
          </>
        )}
      </div>

      {/* Live CSS Grid / Packery Draggable Preview */}
      {tiles.length > 0 && (
        <div className="space-y-1">
          {draggableMasonry && (
            <div className="text-[11px] text-slate-500">
              Drag any tile below to rearrange the masonry packing order.
            </div>
          )}
          <div
            className="grid rounded-xl border border-slate-200 dark:border-slate-800 p-2 bg-slate-50 dark:bg-slate-950"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gridAutoRows: `${Math.min(130, rowH)}px`,
              gridAutoFlow: draggableMasonry ? 'dense' : undefined,
              gap: `${gap}px`,
            }}
          >
            {tiles.map((tile, idx) => {
              const isPinned = draggableMasonry && stampFirst && idx === 0;
              return (
                <div
                  key={tile.id}
                  draggable={draggableMasonry && !isPinned}
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => {
                    if (!draggableMasonry) return;
                    e.preventDefault();
                    setOverIdx(idx);
                  }}
                  onDrop={() => {
                    if (dragIdx !== null && !isPinned) reorderTiles(dragIdx, idx);
                    setDragIdx(null);
                    setOverIdx(null);
                  }}
                  onDragEnd={() => {
                    setDragIdx(null);
                    setOverIdx(null);
                  }}
                  className={`relative rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 transition-all ${
                    draggableMasonry && !isPinned ? 'cursor-grab active:cursor-grabbing' : ''
                  } ${overIdx === idx && dragIdx !== idx ? 'ring-2 ring-blue-500 scale-[0.98]' : ''}`}
                  style={{
                    gridColumn: `span ${Math.min(cols, tile.colSpan || 1)}`,
                    gridRow: `span ${tile.rowSpan || 1}`,
                  }}
                >
                  {tile.url && (
                    <img
                      src={tile.url}
                      alt={tile.alt}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  )}
                  {draggableMasonry && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-950/75 text-[10px] font-mono text-white">
                      {isPinned ? 'STAMP' : 'DRAG'}
                    </span>
                  )}
                  {tile.caption && (
                    <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-slate-950/70 text-[11px] text-white truncate">
                      {tile.caption}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tile List */}
      <div className="space-y-2">
        {tiles.map((tile, idx) => (
          <div
            key={tile.id}
            className="grid grid-cols-1 md:grid-cols-12 gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 items-center"
          >
            <input
              value={tile.url}
              onChange={(e) => updateTile(idx, { url: e.target.value })}
              placeholder="Image URL"
              className="md:col-span-3 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <input
              value={tile.caption || ''}
              onChange={(e) => updateTile(idx, { caption: e.target.value })}
              placeholder="Caption"
              className="md:col-span-3 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <select
              value={tile.colSpan || 1}
              onChange={(e) => updateTile(idx, { colSpan: Number(e.target.value) as 1 | 2 | 3 })}
              className="md:col-span-2 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value={1}>Width: 1 col</option>
              <option value={2}>Width: 2 cols</option>
              {cols >= 3 && <option value={3}>Width: 3 cols</option>}
            </select>
            <select
              value={tile.rowSpan || 1}
              onChange={(e) => updateTile(idx, { rowSpan: Number(e.target.value) as 1 | 2 })}
              className="md:col-span-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value={1}>1 row</option>
              <option value={2}>2 rows</option>
            </select>
            <button
              type="button"
              onClick={() => setPickerState({ open: true, targetIdx: idx })}
              className="md:col-span-2 inline-flex items-center justify-center gap-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              <FolderOpen className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="truncate">Library…</span>
            </button>
            <button
              type="button"
              onClick={() => onChange({ mosaicTiles: tiles.filter((_, i) => i !== idx) })}
              className="md:col-span-1 justify-self-end p-1 text-slate-400 hover:text-red-500 cursor-pointer"
              aria-label="Remove mosaic tile"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <MediaLibraryPickerModal
        open={pickerState.open}
        media={media}
        accept="image"
        multiple={pickerState.targetIdx === 'add'}
        title={
          pickerState.targetIdx === 'add'
            ? 'Add Mosaic Tiles from Media Library'
            : `Choose Image for Tile #${Number(pickerState.targetIdx) + 1}`
        }
        selectedUrls={
          typeof pickerState.targetIdx === 'number' && tiles[pickerState.targetIdx]?.url
            ? [tiles[pickerState.targetIdx].url]
            : []
        }
        onClose={() => setPickerState((p) => ({ ...p, open: false }))}
        onSelect={(picked) => {
          if (pickerState.targetIdx === 'add') {
            const appended: MosaicTile[] = picked.map((m, idx) => ({
              id: `mt-${Date.now()}-${idx}`,
              url: m.url,
              alt: m.alt || m.title,
              caption: m.title,
              colSpan: tiles.length === 0 && idx === 0 ? 2 : 1,
              rowSpan: tiles.length === 0 && idx === 0 ? 2 : 1,
            }));
            onChange({ mosaicTiles: [...tiles, ...appended] });
          } else if (picked[0]) {
            updateTile(pickerState.targetIdx, {
              url: picked[0].url,
              alt: picked[0].alt || picked[0].title,
            });
          }
        }}
      />
    </div>
  );
};

interface OsmMapEditorProps {
  data: ContentBlock['data'];
  onChange: (patch: Partial<ContentBlock['data']>) => void;
}

const CITY_PRESETS = [
  { label: 'Zurich', lat: 47.3724, lng: 8.5423, zoom: 14 },
  { label: 'Paris', lat: 48.8566, lng: 2.3522, zoom: 13 },
  { label: 'Tokyo', lat: 35.6762, lng: 139.6503, zoom: 13 },
  { label: 'New York', lat: 40.7128, lng: -74.006, zoom: 13 },
];

export const OsmMapBlockEditor: React.FC<OsmMapEditorProps> = ({ data, onChange }) => {
  const lat = typeof data.mapLat === 'number' ? data.mapLat : 47.3724;
  const lng = typeof data.mapLng === 'number' ? data.mapLng : 8.5423;
  const zoom = typeof data.mapZoom === 'number' ? data.mapZoom : 14;
  const height = typeof data.mapHeightPx === 'number' ? data.mapHeightPx : 340;
  const label = data.mapLabel || 'OpenStreetMap Location';
  const { embedUrl } = buildOpenStreetMapEmbedUrl(lat, lng, zoom);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>OpenStreetMap Embed</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {CITY_PRESETS.map((city) => (
            <button
              key={city.label}
              type="button"
              onClick={() =>
                onChange({
                  mapLat: city.lat,
                  mapLng: city.lng,
                  mapZoom: city.zoom,
                  mapLabel: `${city.label} — OpenStreetMap`,
                })
              }
              className="px-2 py-0.5 rounded text-[11px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
            >
              {city.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <input
          value={label}
          onChange={(e) => onChange({ mapLabel: e.target.value })}
          placeholder="Map caption / label"
          className="col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
        />
        <input
          type="number"
          step="0.0001"
          value={lat}
          onChange={(e) => onChange({ mapLat: Number(e.target.value) })}
          placeholder="Latitude"
          className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
        />
        <input
          type="number"
          step="0.0001"
          value={lng}
          onChange={(e) => onChange({ mapLng: Number(e.target.value) })}
          placeholder="Longitude"
          className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
        />
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={2}
            max={19}
            value={zoom}
            onChange={(e) => onChange({ mapZoom: Number(e.target.value) || 14 })}
            title="Zoom level (2–19)"
            className="w-1/2 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
          <input
            type="number"
            min={220}
            max={680}
            step={20}
            value={height}
            onChange={(e) => onChange({ mapHeightPx: Number(e.target.value) || 340 })}
            title="Height (px)"
            className="w-1/2 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
        <iframe
          title={label}
          src={embedUrl}
          style={{ width: '100%', height: `${Math.min(260, height)}px`, border: 0 }}
          loading="lazy"
        />
      </div>
    </div>
  );
};
