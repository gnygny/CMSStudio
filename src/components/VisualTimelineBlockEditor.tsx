import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  FolderOpen,
  GitCommitHorizontal,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ContentBlock,
  MediaItem,
  VisualTimelineItem,
  VisualTimelineLayout,
} from '../types/cms';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

const LAYOUT_OPTIONS: Array<{ id: VisualTimelineLayout; label: string; hint: string }> = [
  { id: 'alternating', label: 'Alternating Spine', hint: 'Left & right cards along a central timeline' },
  { id: 'horizontal-cards', label: 'Horizontal Rail', hint: 'Scrollable visual chapters with step track' },
  { id: 'vertical-showcase', label: 'Vertical Showcase', hint: 'Editorial wide cards with media & date rail' },
  { id: 'compact-roadmap', label: 'Compact Roadmap', hint: 'Multi-column milestone grid with connectors' },
];

export function createDefaultVisualTimelineData(
  media: MediaItem[] = []
): Partial<ContentBlock['data']> {
  const visualMedia = media.filter(
    (m) => m.kind === 'image' || m.kind === 'vector' || m.kind === 'animated'
  );
  const ts = Date.now();
  return {
    visualTimelineTitle: 'Project & Editorial Milestones',
    visualTimelineSubtitle: 'Key visual chapters from concept to publication',
    visualTimelineLayout: 'alternating',
    visualTimelineAccent: '#2563eb',
    visualTimelineShowProgress: true,
    visualTimelineItems: [
      {
        id: `vtl-${ts}-1`,
        date: '2025 Q1',
        title: 'Research & Visual Direction',
        subtitle: 'Foundational typography & spatial grid',
        description:
          'Established the archival design system, palette contrast ratios, and photography direction.',
        imageUrl: visualMedia[0]?.url || '',
        badge: 'Discovery',
        accentColor: '#2563eb',
        highlight: true,
      },
      {
        id: `vtl-${ts}-2`,
        date: '2025 Q3',
        title: 'Production & Interactive Craft',
        subtitle: 'Static HTML5 architecture',
        description:
          'Engineered zero-dependency galleries, vector diagrams, and responsive reading surfaces.',
        imageUrl: visualMedia[1]?.url || '',
        badge: 'Build',
        accentColor: '#0ea5e9',
        highlight: false,
      },
      {
        id: `vtl-${ts}-3`,
        date: '2026 Q1',
        title: 'Global Edition Release',
        subtitle: 'Multi-format launch',
        description:
          'Published static web, EPUB monograph, and portable JSON feeds across regional mirrors.',
        imageUrl: visualMedia[2]?.url || '',
        badge: 'Launch',
        accentColor: '#10b981',
        highlight: false,
      },
    ],
  };
}

interface VisualTimelineBlockEditorProps {
  data: ContentBlock['data'];
  media: MediaItem[];
  onChange: (patch: Partial<ContentBlock['data']>) => void;
}

export const VisualTimelineBlockEditor: React.FC<VisualTimelineBlockEditorProps> = ({
  data,
  media,
  onChange,
}) => {
  const items = data.visualTimelineItems || [];
  const layout: VisualTimelineLayout = data.visualTimelineLayout || 'alternating';
  const accent = data.visualTimelineAccent || '#2563eb';
  const showProgress = data.visualTimelineShowProgress !== false;
  const [pickerIdx, setPickerIdx] = useState<number | null>(null);
  const imageMedia = media.filter(
    (m) => m.kind === 'image' || m.kind === 'vector' || m.kind === 'animated'
  );

  const updateItem = (idx: number, patch: Partial<VisualTimelineItem>) => {
    const next = [...items];
    next[idx] = { ...next[idx], ...patch };
    onChange({ visualTimelineItems: next });
  };

  const addItem = () => {
    const fallbackImg = imageMedia[items.length % Math.max(1, imageMedia.length)]?.url || '';
    onChange({
      visualTimelineItems: [
        ...items,
        {
          id: `vtl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          date: `${new Date().getFullYear()}`,
          title: `Chapter ${items.length + 1}`,
          subtitle: 'Milestone summary',
          description: 'Describe this visual milestone, key outcome, or editorial highlight.',
          imageUrl: fallbackImg,
          badge: `Stage ${items.length + 1}`,
          accentColor: accent,
          highlight: false,
        },
      ],
    });
  };

  const moveItem = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange({ visualTimelineItems: next });
  };

  const duplicateItem = (idx: number) => {
    const src = items[idx];
    if (!src) return;
    const next = [...items];
    next.splice(idx + 1, 0, {
      ...src,
      id: `vtl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${src.title} (Copy)`,
    });
    onChange({ visualTimelineItems: next });
  };

  return (
    <div className="space-y-3">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <GitCommitHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Visual Timeline Studio</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span>Accent</span>
            <input
              type="color"
              aria-label="Visual timeline accent color"
              value={accent}
              onChange={(e) => onChange({ visualTimelineAccent: e.target.value })}
              className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showProgress}
              onChange={(e) => onChange({ visualTimelineShowProgress: e.target.checked })}
            />
            <span>Connector Spine</span>
          </label>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Milestone
          </button>
        </div>
      </div>

      {/* Layout Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {LAYOUT_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange({ visualTimelineLayout: opt.id })}
            title={opt.hint}
            className={`px-2.5 py-1.5 rounded-lg text-left border transition-colors cursor-pointer ${
              layout === opt.id
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400'
            }`}
          >
            <div className="text-[11px] font-semibold truncate">{opt.label}</div>
          </button>
        ))}
      </div>

      {/* Section Title & Subtitle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          value={data.visualTimelineTitle || ''}
          onChange={(e) => onChange({ visualTimelineTitle: e.target.value })}
          placeholder="Timeline heading (optional)"
          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
        />
        <input
          value={data.visualTimelineSubtitle || ''}
          onChange={(e) => onChange({ visualTimelineSubtitle: e.target.value })}
          placeholder="Timeline subtitle / caption (optional)"
          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
        />
      </div>

      {/* Live Visual Timeline Preview */}
      {items.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950 p-4 overflow-hidden">
          {(data.visualTimelineTitle || data.visualTimelineSubtitle) && (
            <div className="mb-3">
              {data.visualTimelineTitle && (
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {data.visualTimelineTitle}
                </h4>
              )}
              {data.visualTimelineSubtitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {data.visualTimelineSubtitle}
                </p>
              )}
            </div>
          )}

          {layout === 'alternating' && (
            <div className="relative space-y-3 py-1">
              {showProgress && (
                <div
                  className="hidden sm:block absolute left-1/2 top-2 bottom-2 w-0.5 -translate-x-1/2 opacity-30"
                  style={{ background: accent }}
                />
              )}
              {items.map((item, idx) => {
                const isLeft = idx % 2 === 0;
                const itemCol = item.accentColor || accent;
                return (
                  <div
                    key={item.id}
                    className={`relative grid grid-cols-1 sm:grid-cols-2 gap-3 items-start ${
                      isLeft ? '' : ''
                    }`}
                  >
                    <div
                      className={`rounded-lg border bg-white dark:bg-slate-900 overflow-hidden ${
                        isLeft ? 'sm:col-start-1 sm:mr-4' : 'sm:col-start-2 sm:ml-4'
                      } ${
                        item.highlight
                          ? 'border-blue-500 ring-1 ring-blue-500/30'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-24 object-cover"
                        />
                      )}
                      <div className="p-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono font-semibold" style={{ color: itemCol }}>
                            {item.date}
                          </span>
                          {item.badge && (
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5">
                          {item.title}
                        </div>
                        {item.subtitle && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.subtitle}
                          </div>
                        )}
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <div
                      className="hidden sm:flex items-center justify-center absolute left-1/2 top-3 -translate-x-1/2 w-6 h-6 rounded-full text-[10px] font-mono font-bold text-white shadow-xs"
                      style={{ background: itemCol }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {layout === 'horizontal-cards' && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {items.map((item, idx) => {
                const itemCol = item.accentColor || accent;
                return (
                  <div
                    key={item.id}
                    className="w-56 shrink-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                  >
                    <div className="h-1 w-full" style={{ background: itemCol }} />
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-24 object-cover"
                      />
                    )}
                    <div className="p-2.5">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                        <span className="font-bold" style={{ color: itemCol }}>
                          {String(idx + 1).padStart(2, '0')} · {item.date}
                        </span>
                        {item.badge && (
                          <span className="text-slate-500 dark:text-slate-400">{item.badge}</span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white mt-1 truncate">
                        {item.title}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {layout === 'vertical-showcase' && (
            <div className="space-y-2.5">
              {items.map((item, idx) => {
                const itemCol = item.accentColor || accent;
                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 items-center"
                  >
                    <div className="sm:col-span-2 flex sm:flex-col items-center sm:items-start gap-2">
                      <span
                        className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-mono font-bold text-white"
                        style={{ background: itemCol }}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-xs font-mono font-bold" style={{ color: itemCol }}>
                        {item.date}
                      </span>
                    </div>
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="sm:col-span-3 w-full h-20 object-cover rounded-md"
                      />
                    )}
                    <div className={item.imageUrl ? 'sm:col-span-7' : 'sm:col-span-10'}>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.subtitle}
                        </div>
                      )}
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {layout === 'compact-roadmap' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {items.map((item, idx) => {
                const itemCol = item.accentColor || accent;
                return (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-mono font-bold"
                        style={{ color: itemCol }}
                      >
                        STEP {String(idx + 1).padStart(2, '0')} · {item.date}
                      </span>
                      {item.badge && (
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Milestone Editor List */}
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                <span>Milestone #{idx + 1}</span>
                <label className="inline-flex items-center gap-1 font-sans font-normal cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(item.highlight)}
                    onChange={(e) => updateItem(idx, { highlight: e.target.checked })}
                  />
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>Highlight</span>
                </label>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  aria-label={`Milestone ${idx + 1} accent color`}
                  value={item.accentColor || accent}
                  onChange={(e) => updateItem(idx, { accentColor: e.target.value })}
                  className="w-5 h-5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move milestone ${idx + 1} up`}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === items.length - 1}
                  aria-label={`Move milestone ${idx + 1} down`}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => duplicateItem(idx)}
                  aria-label={`Duplicate milestone ${idx + 1}`}
                  className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ visualTimelineItems: items.filter((_, i) => i !== idx) })
                  }
                  aria-label={`Remove milestone ${idx + 1}`}
                  className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                value={item.date}
                onChange={(e) => updateItem(idx, { date: e.target.value })}
                placeholder="Date / Year (e.g. 2026 Q1)"
                className="sm:col-span-3 px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <input
                value={item.title}
                onChange={(e) => updateItem(idx, { title: e.target.value })}
                placeholder="Milestone title"
                className="sm:col-span-4 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <input
                value={item.subtitle || ''}
                onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
                placeholder="Subtitle (optional)"
                className="sm:col-span-3 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <input
                value={item.badge || ''}
                onChange={(e) => updateItem(idx, { badge: e.target.value })}
                placeholder="Tag / Phase"
                className="sm:col-span-2 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <textarea
              rows={2}
              value={item.description}
              onChange={(e) => updateItem(idx, { description: e.target.value })}
              placeholder="Milestone narrative description"
              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                value={item.imageUrl || ''}
                onChange={(e) => updateItem(idx, { imageUrl: e.target.value })}
                placeholder="Image URL (optional)"
                className="sm:col-span-4 px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setPickerIdx(idx)}
                aria-label={`Choose library image for milestone ${idx + 1}`}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
              >
                <FolderOpen className="w-3 h-3 text-blue-600 shrink-0" />
                <span className="truncate">{item.imageUrl ? 'Change' : 'Library…'}</span>
              </button>
              <input
                value={item.linkUrl || ''}
                onChange={(e) => updateItem(idx, { linkUrl: e.target.value })}
                placeholder="Optional link URL (/posts/...)"
                className="sm:col-span-3 px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <input
                value={item.linkLabel || ''}
                onChange={(e) => updateItem(idx, { linkLabel: e.target.value })}
                placeholder="Link label (e.g. Read case study)"
                className="sm:col-span-3 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        ))}
      </div>

      <MediaLibraryPickerModal
        open={pickerIdx !== null}
        media={media}
        accept="image"
        title={pickerIdx !== null ? `Choose Image for Milestone #${pickerIdx + 1}` : 'Choose Milestone Image'}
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
