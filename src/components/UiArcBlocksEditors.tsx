import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Link2,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AnnouncementBarConfig,
  BubbleAnimationConfig,
  BubbleMascotMood,
  CardStackConfig,
  CardStackItem,
  CountdownBlockConfig,
  ExpandableCardConfig,
  ExpandableCardItem,
  FloatingButtonAction,
  FloatingButtonsConfig,
  IconShowcaseConfig,
  IconShowcaseItem,
  ImageCompareConfig,
  LottieBlockConfig,
  LottiePresetId,
  MediaItem,
  MetricCardConfig,
  MetricCardItem,
  PageEntry,
  PostEntry,
  SplitButtonConfig,
  SplitButtonOption,
} from '../types/cms';
import {
  LOTTIE_PRESETS,
  normalizeAnnouncementBarConfig,
  normalizeBubbleAnimationConfig,
  normalizeCardStackConfig,
  normalizeCountdownBlockConfig,
  normalizeExpandableCardConfig,
  normalizeFloatingButtonsConfig,
  normalizeIconShowcaseConfig,
  normalizeImageCompareConfig,
  normalizeLottieBlockConfig,
  normalizeMetricCardConfig,
  normalizeSplitButtonConfig,
} from '../utils/uiArcBlocks';
import {
  parseLottieArrayBuffer,
  renderLottieDocFrame,
  type LottieJsonDoc,
} from '../utils/lottieRenderer';
import {
  FLOATING_PET_PRESETS,
  getFloatingPetPreset,
  normalizeFloatingPetType,
} from '../utils/floatingPets';
import { FloatingPetSvg } from './FloatingPetSvg';
import { IconPicker, InlineIconSvg } from './IconPicker';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

const inputCls =
  'w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100';
const labelCls = 'block text-[11px] font-medium text-slate-600 dark:text-slate-400';
const cardCls =
  'p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-3';

const LinkSuggestionsDatalist: React.FC<{
  id: string;
  pages?: PageEntry[];
  posts?: PostEntry[];
}> = ({ id, pages = [], posts = [] }) => {
  const options = useMemo(() => {
    const out: Array<{ value: string; label: string }> = [
      { value: '#section', label: 'Page anchor (#section)' },
      { value: '#contact', label: 'Page anchor (#contact)' },
      { value: '#pricing', label: 'Page anchor (#pricing)' },
      { value: 'index.html', label: 'Home (index.html)' },
      { value: 'store.html', label: 'Storefront (store.html)' },
    ];
    for (const p of pages) {
      if (p.status === 'published' && !p.hidden && p.slug) {
        const href = p.slug === 'index' ? 'index.html' : `${p.slug}.html`;
        out.push({ value: href, label: `Page: ${p.title}` });
      }
    }
    for (const post of posts.slice(0, 20)) {
      if (post.status === 'published' && !post.hidden && post.slug) {
        out.push({ value: `posts/${post.slug}.html`, label: `Post: ${post.title}` });
      }
    }
    return out;
  }, [pages, posts]);

  return (
    <datalist id={id}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </datalist>
  );
};

/* ============================================================================
 * 1. Split Button Block Editor
 * ==========================================================================*/
export const SplitButtonBlockEditor: React.FC<{
  value?: Partial<SplitButtonConfig>;
  pages?: PageEntry[];
  posts?: PostEntry[];
  onChange: (next: SplitButtonConfig) => void;
}> = ({ value, pages, posts, onChange }) => {
  const cfg = normalizeSplitButtonConfig(value);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewActive, setPreviewActive] = useState<{ label: string; url: string } | null>(null);
  const listId = useId();

  const patch = (p: Partial<SplitButtonConfig>) => onChange({ ...cfg, ...p });
  const updateOption = (id: string, p: Partial<SplitButtonOption>) =>
    patch({ options: cfg.options.map((o) => (o.id === id ? { ...o, ...p } : o)) });
  const addOption = () =>
    patch({
      options: [
        ...cfg.options,
        {
          id: `sbo-${Date.now()}`,
          label: 'New Linked Choice',
          description: 'Navigates to URL or #anchor',
          url: '#action',
          openInNewTab: false,
          icon: 'arrow-right',
        },
      ],
    });
  const removeOption = (id: string) =>
    patch({ options: cfg.options.filter((o) => o.id !== id) });

  const radiusCls =
    cfg.radius === 'full'
      ? 'rounded-full'
      : cfg.radius === 'lg'
        ? 'rounded-xl'
        : cfg.radius === 'sm'
          ? 'rounded-md'
          : 'rounded-lg';

  const activeLabel = previewActive?.label || cfg.primaryLabel;
  const activeUrl = previewActive?.url || cfg.primaryUrl;

  return (
    <div className={cardCls} data-testid="editor-split-button">
      <LinkSuggestionsDatalist id={listId} pages={pages} posts={posts} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          Split Button (Primary Action + Linked Choices)
        </span>
        <button
          type="button"
          onClick={addOption}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
        >
          <Plus className="w-3 h-3" /> Add Choice
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <label className={labelCls}>
          Primary Label
          <input
            value={cfg.primaryLabel}
            onChange={(e) => patch({ primaryLabel: e.target.value })}
            className={`${inputCls} mt-1`}
          />
        </label>
        <label className={labelCls}>
          Primary Link / #Anchor
          <input
            list={listId}
            value={cfg.primaryUrl}
            onChange={(e) => patch({ primaryUrl: e.target.value })}
            placeholder="https://... or #section"
            className={`${inputCls} mt-1 font-mono`}
          />
        </label>
        <div>
          <IconPicker
            label="Primary Icon"
            compact
            value={cfg.primaryIcon}
            onChange={(primaryIcon) => patch({ primaryIcon })}
          />
        </div>
        <label className={labelCls}>
          Choice Click Behavior
          <select
            value={cfg.selectionMode || 'navigate'}
            onChange={(e) =>
              patch({ selectionMode: e.target.value as SplitButtonConfig['selectionMode'] })
            }
            className={`${inputCls} mt-1`}
          >
            <option value="navigate">Open choice link directly</option>
            <option value="select-primary">Set choice as primary button link</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
        <label className={labelCls}>
          Variant
          <select
            value={cfg.variant}
            onChange={(e) => patch({ variant: e.target.value as SplitButtonConfig['variant'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="solid">Solid</option>
            <option value="outline">Outline</option>
            <option value="soft">Soft Tint</option>
            <option value="glass">Glass</option>
          </select>
        </label>
        <label className={labelCls}>
          Size
          <select
            value={cfg.size}
            onChange={(e) => patch({ size: e.target.value as SplitButtonConfig['size'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="sm">Small</option>
            <option value="md">Medium</option>
            <option value="lg">Large</option>
          </select>
        </label>
        <label className={labelCls}>
          Radius
          <select
            value={cfg.radius}
            onChange={(e) => patch({ radius: e.target.value as SplitButtonConfig['radius'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="sm">Small</option>
            <option value="md">Medium</option>
            <option value="lg">Large</option>
            <option value="full">Pill</option>
          </select>
        </label>
        <label className={labelCls}>
          Align
          <select
            value={cfg.align}
            onChange={(e) => patch({ align: e.target.value as SplitButtonConfig['align'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </label>
        <label className={labelCls}>
          Colors (Bg / Text)
          <div className="mt-1 flex items-center gap-1.5">
            <input
              type="color"
              value={cfg.bgColor}
              onChange={(e) => patch({ bgColor: e.target.value })}
              className="w-1/2 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
            />
            <input
              type="color"
              value={cfg.textColor}
              onChange={(e) => patch({ textColor: e.target.value })}
              className="w-1/2 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
            />
          </div>
        </label>
        <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 pt-5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.primaryOpenInNewTab}
            onChange={(e) => patch({ primaryOpenInNewTab: e.target.checked })}
          />
          Primary new tab
        </label>
      </div>

      {/* Linked Dropdown Choices */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Link2 className="w-3 h-3" /> Dropdown Choices &amp; Destination Links ({cfg.options.length})
        </div>
        {cfg.options.map((opt) => (
          <div
            key={opt.id}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
          >
            <div className="sm:col-span-2">
              <IconPicker
                compact
                value={opt.icon || 'arrow-right'}
                onChange={(icon) => updateOption(opt.id, { icon })}
              />
            </div>
            <input
              value={opt.label}
              onChange={(e) => updateOption(opt.id, { label: e.target.value })}
              placeholder="Choice label"
              className={`${inputCls} sm:col-span-3`}
            />
            <input
              value={opt.description || ''}
              onChange={(e) => updateOption(opt.id, { description: e.target.value })}
              placeholder="Short subtitle"
              className={`${inputCls} sm:col-span-2`}
            />
            <input
              list={listId}
              value={opt.url}
              onChange={(e) => updateOption(opt.id, { url: e.target.value })}
              placeholder="https://... or #anchor"
              className={`${inputCls} sm:col-span-3 font-mono`}
            />
            <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 sm:col-span-1 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={Boolean(opt.openInNewTab)}
                onChange={(e) => updateOption(opt.id, { openInNewTab: e.target.checked })}
              />
              Tab
            </label>
            <button
              type="button"
              onClick={() => removeOption(opt.id)}
              aria-label="Remove choice"
              className="p-1.5 rounded text-slate-400 hover:text-red-600 sm:col-span-1 justify-self-end cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Interactive Live Preview */}
      <div
        className={`p-4 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col gap-2 ${
          cfg.align === 'center'
            ? 'items-center'
            : cfg.align === 'right'
              ? 'items-end'
              : 'items-start'
        }`}
      >
        <div className="relative inline-flex">
          <div
            className={`inline-flex items-stretch overflow-hidden ${radiusCls}`}
            style={
              cfg.variant === 'outline'
                ? { border: `1.5px solid ${cfg.bgColor}`, color: cfg.bgColor, background: 'transparent' }
                : cfg.variant === 'soft'
                  ? { background: `${cfg.bgColor}1a`, color: cfg.bgColor }
                  : { background: cfg.bgColor, color: cfg.textColor }
            }
          >
            <a
              href={activeUrl || '#'}
              onClick={(e) => e.preventDefault()}
              title={`Destination: ${activeUrl || '#'}`}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold no-underline"
              style={{ color: 'inherit' }}
            >
              <InlineIconSvg iconId={cfg.primaryIcon} size={14} />
              {activeLabel}
            </a>
            <button
              type="button"
              onClick={() => setPreviewOpen((v) => !v)}
              aria-label="Preview split button menu"
              className="px-2.5 border-l border-current/20 hover:bg-black/10 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
          {previewOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-1.5 z-20 space-y-0.5">
              {cfg.options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    if (cfg.selectionMode === 'select-primary') {
                      setPreviewActive({ label: o.label, url: o.url });
                    }
                    setPreviewOpen(false);
                  }}
                  className="w-full text-left flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs cursor-pointer"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <InlineIconSvg iconId={o.icon || 'arrow-right'} size={14} color={cfg.bgColor} />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">{o.label}</div>
                      {o.description && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{o.description}</div>
                      )}
                      <div className="text-[10px] font-mono text-blue-600 dark:text-blue-400 truncate">{o.url}</div>
                    </div>
                  </div>
                  <ExternalLink className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
          Active link: <span className="text-blue-600 dark:text-blue-400">{activeUrl || '#'}</span>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Floating Buttons Group Block Editor
 * ==========================================================================*/
export const FloatingButtonsBlockEditor: React.FC<{
  value?: Partial<FloatingButtonsConfig>;
  onChange: (next: FloatingButtonsConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeFloatingButtonsConfig(value);
  const patch = (p: Partial<FloatingButtonsConfig>) => onChange({ ...cfg, ...p });

  const updateAction = (id: string, p: Partial<FloatingButtonAction>) =>
    patch({ actions: cfg.actions.map((a) => (a.id === id ? { ...a, ...p } : a)) });
  const addAction = () =>
    patch({
      actions: [
        ...cfg.actions,
        {
          id: `fba-${Date.now()}`,
          label: 'Quick Link',
          url: '#quick',
          icon: 'zap',
          color: cfg.accentColor,
        },
      ],
    });

  return (
    <div className={cardCls} data-testid="editor-floating-buttons">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          Floating Buttons Group
        </span>
        <button
          type="button"
          onClick={addAction}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
        >
          <Plus className="w-3 h-3" /> Add Button
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <label className={labelCls}>
          Trigger Label
          <input
            value={cfg.triggerLabel}
            onChange={(e) => patch({ triggerLabel: e.target.value })}
            className={`${inputCls} mt-1`}
          />
        </label>
        <div>
          <IconPicker
            label="Trigger Icon"
            compact
            value={cfg.triggerIcon}
            onChange={(triggerIcon) => patch({ triggerIcon })}
          />
        </div>
        <label className={labelCls}>
          Position
          <select
            value={cfg.position}
            onChange={(e) =>
              patch({ position: e.target.value as FloatingButtonsConfig['position'] })
            }
            className={`${inputCls} mt-1`}
          >
            <option value="inline-center">Inline Center</option>
            <option value="inline-right">Inline Right</option>
            <option value="bottom-right">Fixed Bottom-Right</option>
            <option value="bottom-left">Fixed Bottom-Left</option>
          </select>
        </label>
        <label className={labelCls}>
          Expand Direction
          <select
            value={cfg.direction}
            onChange={(e) =>
              patch({ direction: e.target.value as FloatingButtonsConfig['direction'] })
            }
            className={`${inputCls} mt-1`}
          >
            <option value="right">Right</option>
            <option value="left">Left</option>
            <option value="up">Upward</option>
            <option value="arc">Radial Arc</option>
          </select>
        </label>
        <label className={labelCls}>
          Style
          <select
            value={cfg.style}
            onChange={(e) => patch({ style: e.target.value as FloatingButtonsConfig['style'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="glass">Glass</option>
            <option value="solid">Solid</option>
            <option value="pill">Pill</option>
            <option value="outline">Outline</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
        <label className="inline-flex items-center gap-1.5">
          Accent
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.defaultOpen}
            onChange={(e) => patch({ defaultOpen: e.target.checked })}
          />
          Expanded by default
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showTooltips}
            onChange={(e) => patch({ showTooltips: e.target.checked })}
          />
          Show tooltips
        </label>
      </div>

      <div className="space-y-2">
        {cfg.actions.map((act) => (
          <div
            key={act.id}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
          >
            <div className="sm:col-span-3">
              <IconPicker
                compact
                value={act.icon}
                onChange={(icon) => updateAction(act.id, { icon })}
              />
            </div>
            <input
              value={act.label}
              onChange={(e) => updateAction(act.id, { label: e.target.value })}
              placeholder="Label"
              className={`${inputCls} sm:col-span-3`}
            />
            <input
              value={act.url}
              onChange={(e) => updateAction(act.id, { url: e.target.value })}
              placeholder="#link"
              className={`${inputCls} sm:col-span-4 font-mono`}
            />
            <input
              type="color"
              value={act.color || cfg.accentColor}
              onChange={(e) => updateAction(act.id, { color: e.target.value })}
              className="w-8 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer sm:col-span-1"
            />
            <button
              type="button"
              onClick={() => patch({ actions: cfg.actions.filter((x) => x.id !== act.id) })}
              aria-label="Delete action"
              className="p-1.5 text-slate-400 hover:text-red-600 sm:col-span-1 justify-self-end cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Preview Bar */}
      <div className="p-4 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2 flex-wrap">
        <span
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold shadow-sm"
          style={{ background: cfg.accentColor, color: cfg.textColor }}
        >
          <InlineIconSvg iconId={cfg.triggerIcon} size={14} />
          {cfg.triggerLabel}
        </span>
        {cfg.actions.map((a) => (
          <span
            key={a.id}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
          >
            <InlineIconSvg iconId={a.icon} size={13} color={a.color || cfg.accentColor} />
            {cfg.showTooltips && <span>{a.label}</span>}
          </span>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. Expandable Card Block Editor
 * ==========================================================================*/
export const ExpandableCardBlockEditor: React.FC<{
  value?: Partial<ExpandableCardConfig>;
  media: MediaItem[];
  pages?: PageEntry[];
  posts?: PostEntry[];
  onChange: (next: ExpandableCardConfig) => void;
}> = ({ value, media, pages, posts, onChange }) => {
  const cfg = normalizeExpandableCardConfig(value);
  const [pickerItemId, setPickerItemId] = useState<string | null>(null);
  const listId = useId();

  const patch = (p: Partial<ExpandableCardConfig>) => onChange({ ...cfg, ...p });
  const updateItem = (id: string, p: Partial<ExpandableCardItem>) =>
    patch({ items: cfg.items.map((it) => (it.id === id ? { ...it, ...p } : it)) });
  const addItem = () =>
    patch({
      items: [
        ...cfg.items,
        {
          id: `ec-${Date.now()}`,
          title: 'New Expandable Card',
          subtitle: 'Click to reveal full details',
          badge: 'Guide',
          icon: 'layers',
          imageUrl: '',
          summary: 'Concise preview copy shown in the collapsed state.',
          expandedContent: 'Rich details revealed smoothly when the reader expands this card.',
          ctaLabel: 'Learn more',
          ctaUrl: '#details',
          ctaOpenInNewTab: false,
        },
      ],
    });

  return (
    <div className={cardCls} data-testid="editor-expandable-card">
      <LinkSuggestionsDatalist id={listId} pages={pages} posts={posts} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-blue-600" />
          Expandable Cards ({cfg.items.length})
        </span>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
        >
          <Plus className="w-3 h-3" /> Add Card
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <label className={`${labelCls} sm:col-span-2`}>
          Section Heading
          <input
            value={cfg.heading || ''}
            onChange={(e) => patch({ heading: e.target.value })}
            placeholder="Optional heading"
            className={`${inputCls} mt-1`}
          />
        </label>
        <label className={labelCls}>
          Layout
          <select
            value={cfg.layout}
            onChange={(e) => patch({ layout: e.target.value as ExpandableCardConfig['layout'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="single">Single Column</option>
            <option value="grid-2">2 Columns</option>
            <option value="grid-3">3 Columns</option>
          </select>
        </label>
        <label className={labelCls}>
          Expand Mode
          <select
            value={cfg.expandMode}
            onChange={(e) =>
              patch({ expandMode: e.target.value as ExpandableCardConfig['expandMode'] })
            }
            className={`${inputCls} mt-1`}
          >
            <option value="inline">Inline Morph</option>
            <option value="modal">Modal Overlay</option>
          </select>
        </label>
        <label className={labelCls}>
          Surface
          <select
            value={cfg.surface}
            onChange={(e) => patch({ surface: e.target.value as ExpandableCardConfig['surface'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="clean">Clean</option>
            <option value="tinted">Tinted</option>
            <option value="dark">Dark</option>
            <option value="glass">Glass</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <label className={labelCls}>
          Corner Radius ({cfg.radiusPx}px)
          <input
            type="range"
            min={6}
            max={28}
            value={cfg.radiusPx}
            onChange={(e) => patch({ radiusPx: Number(e.target.value) })}
            className="w-full mt-2 accent-blue-600"
          />
        </label>
        <label className={labelCls}>
          Accent Color
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
      </div>

      <div className="space-y-2.5">
        {cfg.items.map((item) => (
          <div
            key={item.id}
            className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-3">
                <IconPicker
                  label="Icon"
                  compact
                  value={item.icon || 'layers'}
                  onChange={(icon) => updateItem(item.id, { icon })}
                />
              </div>
              <label className={`${labelCls} sm:col-span-4`}>
                Title
                <input
                  value={item.title}
                  onChange={(e) => updateItem(item.id, { title: e.target.value })}
                  className={`${inputCls} mt-1`}
                />
              </label>
              <label className={`${labelCls} sm:col-span-3`}>
                Badge
                <input
                  value={item.badge || ''}
                  onChange={(e) => updateItem(item.id, { badge: e.target.value })}
                  className={`${inputCls} mt-1`}
                />
              </label>
              <div className="sm:col-span-2 flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => setPickerItemId(item.id)}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <ImageIcon className="w-3 h-3" /> Image
                </button>
                {cfg.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => patch({ items: cfg.items.filter((x) => x.id !== item.id) })}
                    aria-label="Remove card"
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={item.subtitle}
                onChange={(e) => updateItem(item.id, { subtitle: e.target.value })}
                placeholder="Subtitle"
                className={inputCls}
              />
              <input
                value={item.summary}
                onChange={(e) => updateItem(item.id, { summary: e.target.value })}
                placeholder="Collapsed summary"
                className={inputCls}
              />
            </div>

            <textarea
              rows={2}
              value={item.expandedContent}
              onChange={(e) => updateItem(item.id, { expandedContent: e.target.value })}
              placeholder="Expanded content shown when opened..."
              className={inputCls}
            />

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                value={item.ctaLabel || ''}
                onChange={(e) => updateItem(item.id, { ctaLabel: e.target.value })}
                placeholder="CTA label (e.g. Open guide)"
                className={`${inputCls} sm:col-span-3`}
              />
              <input
                list={listId}
                value={item.ctaUrl || ''}
                onChange={(e) => updateItem(item.id, { ctaUrl: e.target.value })}
                placeholder="Card & CTA Link or #anchor"
                className={`${inputCls} font-mono sm:col-span-4`}
              />
              <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 sm:col-span-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(item.ctaOpenInNewTab)}
                  onChange={(e) => updateItem(item.id, { ctaOpenInNewTab: e.target.checked })}
                />
                New tab
              </label>
              {item.imageUrl ? (
                <div className="flex items-center gap-2 text-[11px] text-slate-500 truncate sm:col-span-3">
                  <img src={item.imageUrl} alt="" referrerPolicy="no-referrer" className="w-7 h-7 rounded object-cover shrink-0" />
                  <span className="truncate">{item.imageUrl}</span>
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, { imageUrl: '' })}
                    className="text-red-500 hover:underline shrink-0 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-slate-400 self-center sm:col-span-3">No cover image</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <MediaLibraryPickerModal
        open={Boolean(pickerItemId)}
        media={media}
        accept="image"
        title="Select Expandable Card Image"
        onClose={() => setPickerItemId(null)}
        onSelect={(items) => {
          if (pickerItemId && items[0]) {
            updateItem(pickerItemId, { imageUrl: items[0].url });
          }
          setPickerItemId(null);
        }}
      />
    </div>
  );
};

/* ============================================================================
 * 4. Floating Pets Animation Block Editor (6 animated customizable pets)
 * ==========================================================================*/
export const BubbleAnimationBlockEditor: React.FC<{
  value?: Partial<BubbleAnimationConfig>;
  media?: MediaItem[];
  onChange: (next: BubbleAnimationConfig) => void;
}> = ({ value, media = [], onChange }) => {
  const cfg = normalizeBubbleAnimationConfig(value);
  const patch = (p: Partial<BubbleAnimationConfig>) =>
    onChange(normalizeBubbleAnimationConfig({ ...cfg, ...p }));
  const [audioPickerOpen, setAudioPickerOpen] = useState(false);
  const [petChimePulse, setPetChimePulse] = useState(false);
  const petAudioRef = useRef<HTMLAudioElement | null>(null);
  const pulseTimerRef = useRef<number>(0);

  const activePet = normalizeFloatingPetType(cfg.petType);
  const activePreset = getFloatingPetPreset(activePet);
  const sphere = cfg.sphereColor || activePreset.defaultBodyColor;
  const accent = cfg.accentColor || activePreset.defaultAccentColor;
  const eyeColor = cfg.eyeColor || activePreset.defaultEyeColor;
  const size = Math.max(56, Math.min(220, cfg.bubbleSizePx || 104));
  const previewSize = Math.min(132, Math.max(64, size));
  const hasClickAudio = Boolean(cfg.clickAudioEnabled && cfg.clickAudioUrl);

  const audioItems = useMemo(
    () =>
      media.filter(
        (m) =>
          m.kind === 'audio' ||
          /\.(mp3|wav|ogg|m4a|flac|aac)(\?|$)/i.test(m.url) ||
          /demo-audio|sfx-/i.test(m.url)
      ),
    [media]
  );

  const selectedAudioItem = useMemo(
    () => audioItems.find((m) => m.url === cfg.clickAudioUrl) || null,
    [audioItems, cfg.clickAudioUrl]
  );

  const triggerPetClickAudio = () => {
    if (!hasClickAudio) return;
    const el = petAudioRef.current;
    if (el) {
      try {
        el.volume = Math.max(0.1, Math.min(1, cfg.clickAudioVolume ?? 0.85));
        el.currentTime = 0;
        el.play().catch(() => {});
      } catch {
        // ignore playback errors
      }
    }
    setPetChimePulse(true);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setPetChimePulse(false), 320);
  };

  const selectPet = (petId: typeof activePet) => {
    const nextPreset = getFloatingPetPreset(petId);
    const currentCaption = (cfg.speechText || '').trim();
    const isDefaultPetCaption =
      !currentCaption ||
      FLOATING_PET_PRESETS.some((p) => p.label.toLowerCase() === currentCaption.toLowerCase());
    patch({
      petType: petId,
      sphereColor: nextPreset.defaultBodyColor,
      accentColor: nextPreset.defaultAccentColor,
      eyeColor: nextPreset.defaultEyeColor,
      ...(isDefaultPetCaption ? { speechText: nextPreset.label } : {}),
    });
  };

  return (
    <div className={cardCls} data-testid="editor-bubble-animation">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-sky-500" />
          Floating Pets Animation
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          6 animated customizable pets · Pointer-tracking eyes
        </span>
      </div>

      {/* 6 Animated Pet Picker */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
            Choose Animated Pet
          </span>
          <button
            type="button"
            onClick={() =>
              patch({
                sphereColor: activePreset.defaultBodyColor,
                accentColor: activePreset.defaultAccentColor,
                eyeColor: activePreset.defaultEyeColor,
              })
            }
            className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            Reset Pet Palette
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {FLOATING_PET_PRESETS.map((preset) => {
            const isSelected = activePet === preset.id;
            const miniCfg: BubbleAnimationConfig = {
              ...cfg,
              petType: preset.id,
              sphereColor: isSelected ? sphere : preset.defaultBodyColor,
              accentColor: isSelected ? accent : preset.defaultAccentColor,
              eyeColor: isSelected ? eyeColor : preset.defaultEyeColor,
              speed: 0.9,
            };
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`floating-pet-option-${preset.id}`}
                aria-pressed={isSelected}
                onClick={() => selectPet(preset.id)}
                className={`p-2 rounded-xl border text-center flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15 ring-1 ring-indigo-500/40'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="h-12 flex items-center justify-center">
                  <FloatingPetSvg cfg={miniCfg} size={46} />
                </div>
                <span className="text-[11px] font-semibold text-slate-900 dark:text-white leading-tight whitespace-nowrap">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <label className={labelCls}>
          Pet Size ({size}px)
          <input
            type="range"
            min={56}
            max={220}
            value={size}
            onChange={(e) => patch({ bubbleSizePx: Number(e.target.value) })}
            className="w-full mt-2 accent-blue-600"
          />
        </label>
        <label className={labelCls}>
          Animation Mood
          <select
            value={cfg.mood || 'idle'}
            onChange={(e) => patch({ mood: e.target.value as BubbleMascotMood })}
            className={`${inputCls} mt-1`}
          >
            <option value="idle">Idle Gentle Float</option>
            <option value="wave">Wave &amp; Sway</option>
            <option value="happy">Happy Bounce</option>
            <option value="think">Thinking Tilt</option>
            <option value="talk">Talking Pulse</option>
          </select>
        </label>
        <label className={labelCls}>
          Speed ({cfg.speed.toFixed(1)}x)
          <input
            type="range"
            min={0.3}
            max={3}
            step={0.1}
            value={cfg.speed}
            onChange={(e) => patch({ speed: Number(e.target.value) })}
            className="w-full mt-2 accent-blue-600"
          />
        </label>
        <label className={labelCls}>
          Alignment
          <select
            value={cfg.align || 'center'}
            onChange={(e) => patch({ align: e.target.value as BubbleAnimationConfig['align'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <label className={labelCls}>
          Pet Body Color
          <input
            type="color"
            value={sphere}
            onChange={(e) => patch({ sphereColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className={labelCls}>
          Accent / Ears / Crest
          <input
            type="color"
            value={accent}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className={labelCls}>
          Eye Color
          <input
            type="color"
            value={eyeColor}
            onChange={(e) => patch({ eyeColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className={labelCls}>
          Container Background
          <input
            type="color"
            disabled={cfg.bgTransparent !== false}
            value={cfg.bgColor || '#f8fafc'}
            onChange={(e) => patch({ bgColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer disabled:opacity-40"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.pointerFollow !== false}
            onChange={(e) => patch({ pointerFollow: e.target.checked })}
          />
          Pointer-tracking eyes
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showEyes !== false}
            onChange={(e) => patch({ showEyes: e.target.checked })}
          />
          Show eyes
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showCrest !== false}
            onChange={(e) => patch({ showCrest: e.target.checked })}
          />
          Show crest / accessory
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showShadow !== false}
            onChange={(e) => patch({ showShadow: e.target.checked })}
          />
          Floating shadow
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.bgTransparent !== false}
            onChange={(e) => patch({ bgTransparent: e.target.checked })}
          />
          Transparent background
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(cfg.showSpeechBubble)}
            onChange={(e) => patch({ showSpeechBubble: e.target.checked })}
          />
          Optional caption bubble
        </label>
      </div>

      {cfg.showSpeechBubble && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className={`${labelCls} sm:col-span-2`}>
            Short Caption Text
            <input
              value={cfg.speechText || ''}
              onChange={(e) => patch({ speechText: e.target.value })}
              placeholder="Hello!"
              className={`${inputCls} mt-1`}
            />
          </label>
          <label className={labelCls}>
            Caption Side
            <select
              value={cfg.speechSide || 'right'}
              onChange={(e) =>
                patch({ speechSide: e.target.value as BubbleAnimationConfig['speechSide'] })
              }
              className={`${inputCls} mt-1`}
            >
              <option value="right">Right</option>
              <option value="left">Left</option>
            </select>
          </label>
        </div>
      )}

      {/* Optional Click-to-Play Audio from Media Library */}
      <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
            <input
              type="checkbox"
              data-testid="floating-pet-audio-toggle"
              checked={Boolean(cfg.clickAudioEnabled)}
              onChange={(e) => patch({ clickAudioEnabled: e.target.checked })}
              className="rounded accent-blue-600"
            />
            <Volume2 className="w-3.5 h-3.5 text-sky-500" />
            <span>Play audio file from Media Library when pet is clicked</span>
          </label>
          {hasClickAudio && (
            <button
              type="button"
              onClick={triggerPetClickAudio}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 cursor-pointer"
            >
              <Volume2 className="w-3 h-3" />
              <span>Test Sound</span>
            </button>
          )}
        </div>

        {cfg.clickAudioEnabled && (
          <div
            data-testid="floating-pet-audio-controls"
            className="space-y-2.5 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-950/70"
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="floating-pet-open-audio-library"
                onClick={() => setAudioPickerOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Select Audio from Library</span>
              </button>
              <button
                type="button"
                onClick={() => patch({ clickAudioUrl: '/api/media/sfx-button-click' })}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                <span>Chime SFX</span>
              </button>
              <button
                type="button"
                onClick={() => patch({ clickAudioUrl: '/api/media/demo-audio' })}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
                <span>Demo Track</span>
              </button>
              {cfg.clickAudioUrl && (
                <button
                  type="button"
                  onClick={() => patch({ clickAudioUrl: '' })}
                  aria-label="Clear pet audio"
                  title="Clear audio"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
              <label className={`${labelCls} sm:col-span-2`}>
                Audio File URL {selectedAudioItem ? `(${selectedAudioItem.filename})` : ''}
                <input
                  type="text"
                  data-testid="floating-pet-audio-url"
                  value={cfg.clickAudioUrl || ''}
                  onChange={(e) => patch({ clickAudioUrl: e.target.value })}
                  placeholder="/api/media/sfx-button-click or pick from Library"
                  className={`${inputCls} mt-1`}
                />
              </label>
              <label className={labelCls}>
                Volume ({Math.round((cfg.clickAudioVolume ?? 0.85) * 100)}%)
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={cfg.clickAudioVolume ?? 0.85}
                  onChange={(e) => patch({ clickAudioVolume: Number(e.target.value) })}
                  className="w-full mt-2 accent-blue-600"
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Live Floating Pet Preview */}
      <div
        data-testid="floating-pet-live-preview"
        data-pet={activePet}
        data-click-audio={hasClickAudio ? '1' : '0'}
        className={`rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex items-center gap-3 vsl-bub-mood-${cfg.mood || 'idle'} ${
          cfg.speechSide === 'left' ? 'flex-row-reverse' : ''
        } ${
          cfg.align === 'left'
            ? 'justify-start'
            : cfg.align === 'right'
              ? 'justify-end'
              : 'justify-center'
        }`}
        style={{
          background:
            cfg.bgTransparent !== false
              ? 'repeating-conic-gradient(rgba(148,163,184,0.12) 0% 25%, transparent 0% 50%) 50% / 16px 16px'
              : cfg.bgColor,
        }}
      >
        {hasClickAudio && (
          <audio
            ref={petAudioRef}
            src={cfg.clickAudioUrl}
            preload="metadata"
            className="hidden"
          />
        )}
        {hasClickAudio ? (
          <button
            type="button"
            data-testid="floating-pet-preview-trigger"
            onClick={triggerPetClickAudio}
            aria-label={`Click ${activePreset.label} to play audio`}
            title="Click pet to play audio"
            className={`flex flex-col items-center bg-transparent border-0 p-0 cursor-pointer transition-transform hover:scale-105 ${
              petChimePulse ? 'scale-95 -translate-y-1' : ''
            }`}
          >
            <FloatingPetSvg cfg={cfg} size={previewSize} />
            {cfg.showShadow !== false && (
              <div
                className="rounded-full bg-slate-900/20 dark:bg-black/45 blur-[2px]"
                style={{ width: `${Math.round(previewSize * 0.54)}px`, height: '9px', marginTop: '2px' }}
              />
            )}
          </button>
        ) : (
          <div className="flex flex-col items-center">
            <FloatingPetSvg cfg={cfg} size={previewSize} />
            {cfg.showShadow !== false && (
              <div
                className="rounded-full bg-slate-900/20 dark:bg-black/45 blur-[2px]"
                style={{ width: `${Math.round(previewSize * 0.54)}px`, height: '9px', marginTop: '2px' }}
              />
            )}
          </div>
        )}
        {cfg.showSpeechBubble && cfg.speechText && (
          <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 shadow-sm max-w-[200px]">
            {cfg.speechText}
          </div>
        )}
      </div>

      <MediaLibraryPickerModal
        open={audioPickerOpen}
        media={media}
        accept="audio"
        title="Select Click Audio for Floating Pet"
        subtitle="Pick an audio file from your Verselio Media Library to play when visitors click this pet."
        selectedUrls={cfg.clickAudioUrl ? [cfg.clickAudioUrl] : []}
        onClose={() => setAudioPickerOpen(false)}
        onSelect={(items) => {
          const picked = items[0];
          if (picked) {
            patch({ clickAudioEnabled: true, clickAudioUrl: picked.url });
          }
          setAudioPickerOpen(false);
        }}
      />
    </div>
  );
};

/* ============================================================================
 * 5. Lottie / dotLottie Block Editor (Media Library + Live Canvas Preview)
 * ==========================================================================*/
const LottieLiveCanvasPreview: React.FC<{
  cfg: LottieBlockConfig;
}> = ({ cfg }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let doc: LottieJsonDoc | null = null;

    const startLoop = (loadedDoc: LottieJsonDoc | null) => {
      if (cancelled) return;
      doc = loadedDoc;
      setStatus(doc ? 'ready' : 'fallback');
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      let startTs = performance.now();

      const drawFallback = (sec: number) => {
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        const cx = w / 2;
        const cy = h / 2;
        const r = Math.min(w, h) * 0.3;
        ctx.strokeStyle = `${cfg.accentColor}40`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const a = sec * 1.8 * cfg.speed + (i * Math.PI) / 2;
          ctx.fillStyle = i % 2 === 0 ? cfg.accentColor : '#38bdf8';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      const step = (now: number) => {
        if (cancelled) return;
        const elapsedSec = (now - startTs) / 1000;
        if (doc) {
          const fr = Number(doc.fr) || 30;
          const ip = Number(doc.ip) || 0;
          const op = Number(doc.op) || 60;
          const span = Math.max(1, op - ip);
          const raw = elapsedSec * fr * Math.max(0.2, cfg.speed);
          const frame = cfg.boomerang
            ? (() => {
                const cycle = raw % (span * 2);
                return ip + (cycle <= span ? cycle : span * 2 - cycle);
              })()
            : ip + (cfg.loop ? raw % span : Math.min(span, raw));
          renderLottieDocFrame(ctx, doc, frame, cfg.accentColor);
        } else {
          drawFallback(elapsedSec);
        }
        rafId = requestAnimationFrame(step);
      };
      rafId = requestAnimationFrame(step);
    };

    (async () => {
      try {
        if (cfg.sourceMode === 'json' && cfg.lottieJson?.trim()) {
          const parsed = JSON.parse(cfg.lottieJson);
          if (parsed && Array.isArray(parsed.layers)) {
            startLoop(parsed as LottieJsonDoc);
            return;
          }
        } else if ((cfg.sourceMode === 'media' || cfg.sourceMode === 'url') && cfg.srcUrl?.trim()) {
          const res = await fetch(cfg.srcUrl);
          if (res.ok) {
            const buf = await res.arrayBuffer();
            const parsed = await parseLottieArrayBuffer(buf);
            if (parsed) {
              startLoop(parsed);
              return;
            }
          }
        }
      } catch {
        // fall through to animated preset fallback
      }
      startLoop(null);
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [cfg.sourceMode, cfg.srcUrl, cfg.lottieJson, cfg.presetId, cfg.speed, cfg.loop, cfg.boomerang, cfg.accentColor]);

  return (
    <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <canvas
          ref={canvasRef}
          width={92}
          height={72}
          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 shrink-0"
        />
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
            {cfg.sourceMode === 'media'
              ? cfg.mediaTitle || cfg.srcUrl || 'Select a Lottie file from Media Library'
              : cfg.sourceMode === 'url'
                ? cfg.srcUrl || 'External Lottie URL'
                : cfg.sourceMode === 'json'
                  ? 'Inline Lottie JSON'
                  : `Preset: ${LOTTIE_PRESETS.find((p) => p.id === cfg.presetId)?.label || cfg.presetId}`}
          </div>
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {status === 'ready'
              ? 'Playing Lottie vector animation'
              : cfg.sourceMode === 'preset'
                ? 'Offline built-in vector preset'
                : 'Ready — attach a .json or .lottie file'}
          </div>
        </div>
      </div>
      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 shrink-0">
        {cfg.widthPx}×{cfg.heightPx}
      </span>
    </div>
  );
};

export const LottieBlockEditor: React.FC<{
  value?: Partial<LottieBlockConfig>;
  media?: MediaItem[];
  onChange: (next: LottieBlockConfig) => void;
}> = ({ value, media = [], onChange }) => {
  const cfg = normalizeLottieBlockConfig(value);
  const [pickerOpen, setPickerOpen] = useState(false);
  const patch = (p: Partial<LottieBlockConfig>) => onChange({ ...cfg, ...p });
  const lottieFiles = useMemo(
    () =>
      media.filter(
        (m) =>
          m.kind === 'lottie' ||
          /\.(lottie|json)(\?|$)/i.test(m.url) ||
          /\.(lottie|json)$/i.test(m.filename)
      ),
    [media]
  );

  return (
    <div className={cardCls} data-testid="editor-lottie">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
          Lottie / dotLottie Animation Player
        </span>
        <span className="text-[10px] font-mono text-slate-500">
          {lottieFiles.length} Lottie file{lottieFiles.length === 1 ? '' : 's'} in Media Library
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <label className={labelCls}>
          Source Mode
          <select
            value={cfg.sourceMode}
            onChange={(e) => patch({ sourceMode: e.target.value as LottieBlockConfig['sourceMode'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="media">Media Library Lottie File</option>
            <option value="preset">Built-in Offline Preset</option>
            <option value="url">External .lottie / .json URL</option>
            <option value="json">Inline Lottie JSON</option>
          </select>
        </label>

        {cfg.sourceMode === 'media' && (
          <div className="sm:col-span-2 flex flex-col justify-end gap-1">
            <span className={labelCls}>Media Library File (.json / .lottie)</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shrink-0"
              >
                <FolderOpen className="w-3.5 h-3.5" /> Choose Lottie File
              </button>
              <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate">
                {cfg.mediaTitle || cfg.srcUrl || 'None selected'}
              </span>
            </div>
          </div>
        )}

        {cfg.sourceMode === 'preset' && (
          <label className={`${labelCls} sm:col-span-2`}>
            Built-in Animation Preset
            <select
              value={cfg.presetId}
              onChange={(e) => patch({ presetId: e.target.value as LottiePresetId })}
              className={`${inputCls} mt-1`}
            >
              {LOTTIE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} — {p.description}
                </option>
              ))}
            </select>
          </label>
        )}

        {cfg.sourceMode === 'url' && (
          <label className={`${labelCls} sm:col-span-2`}>
            dotLottie / JSON URL
            <input
              value={cfg.srcUrl}
              onChange={(e) => patch({ srcUrl: e.target.value })}
              placeholder="https://assets.example.com/hero.lottie"
              className={`${inputCls} mt-1 font-mono`}
            />
          </label>
        )}

        <label className={labelCls}>
          Play Trigger
          <select
            value={cfg.trigger}
            onChange={(e) => patch({ trigger: e.target.value as LottieBlockConfig['trigger'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="always">Autoplay</option>
            <option value="hover">On Hover</option>
            <option value="click">On Click</option>
            <option value="scroll">On Scroll View</option>
          </select>
        </label>
      </div>

      {cfg.sourceMode === 'json' && (
        <label className={labelCls}>
          Inline Lottie JSON Payload
          <textarea
            rows={4}
            value={cfg.lottieJson || ''}
            onChange={(e) => patch({ lottieJson: e.target.value })}
            placeholder='{"v":"5.7.4","fr":60,"ip":0,"op":60,"w":240,"h":240,"layers":[]}'
            className={`${inputCls} mt-1 font-mono`}
          />
        </label>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
        <label className={labelCls}>
          Title
          <input
            value={cfg.title || ''}
            onChange={(e) => patch({ title: e.target.value })}
            className={`${inputCls} mt-1`}
          />
        </label>
        <label className={labelCls}>
          Width ({cfg.widthPx}px)
          <input
            type="number"
            min={120}
            max={960}
            value={cfg.widthPx}
            onChange={(e) => patch({ widthPx: Number(e.target.value) || 260 })}
            className={`${inputCls} mt-1 font-mono`}
          />
        </label>
        <label className={labelCls}>
          Height ({cfg.heightPx}px)
          <input
            type="number"
            min={120}
            max={720}
            value={cfg.heightPx}
            onChange={(e) => patch({ heightPx: Number(e.target.value) || 220 })}
            className={`${inputCls} mt-1 font-mono`}
          />
        </label>
        <label className={labelCls}>
          Speed ({cfg.speed.toFixed(2)}x)
          <input
            type="range"
            min={0.25}
            max={3}
            step={0.25}
            value={cfg.speed}
            onChange={(e) => patch({ speed: Number(e.target.value) })}
            className="w-full mt-2 accent-blue-600"
          />
        </label>
        <label className={labelCls}>
          Accent
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className={labelCls}>
          Align
          <select
            value={cfg.align}
            onChange={(e) => patch({ align: e.target.value as LottieBlockConfig['align'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.autoplay}
            onChange={(e) => patch({ autoplay: e.target.checked })}
          />
          Autoplay
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.loop}
            onChange={(e) => patch({ loop: e.target.checked })}
          />
          Loop
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.boomerang}
            onChange={(e) => patch({ boomerang: e.target.checked })}
          />
          Boomerang
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            data-testid="lottie-show-play-btn"
            checked={Boolean(cfg.showPlayButton)}
            onChange={(e) => {
              const showPlayButton = e.target.checked;
              patch({
                showPlayButton,
                showControls: showPlayButton || Boolean(cfg.showProgressBar),
              });
            }}
          />
          Show Play Button
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            data-testid="lottie-show-progress-bar"
            checked={Boolean(cfg.showProgressBar)}
            onChange={(e) => {
              const showProgressBar = e.target.checked;
              patch({
                showProgressBar,
                showControls: Boolean(cfg.showPlayButton) || showProgressBar,
              });
            }}
          />
          Show Progress Bar
        </label>
      </div>

      <LottieLiveCanvasPreview cfg={cfg} />
      {(cfg.showPlayButton || cfg.showProgressBar) && (
        <div
          data-testid="lottie-preview-controls"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-[11px]"
        >
          {cfg.showPlayButton && (
            <span
              className="px-2.5 py-0.5 rounded font-semibold text-white shrink-0"
              style={{ backgroundColor: cfg.accentColor }}
            >
              {cfg.autoplay ? 'Pause' : 'Play'}
            </span>
          )}
          {cfg.showProgressBar && (
            <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full w-2/5 rounded-full"
                style={{ backgroundColor: cfg.accentColor }}
              />
            </div>
          )}
          <span className="font-mono text-[10px] text-slate-500 shrink-0">
            {cfg.speed.toFixed(1)}x
          </span>
        </div>
      )}

      <MediaLibraryPickerModal
        open={pickerOpen}
        media={media}
        accept="lottie"
        title="Select Lottie Animation from Media Library"
        subtitle="Pick a .json or .lottie file uploaded to your Media Library."
        selectedUrls={cfg.srcUrl ? [cfg.srcUrl] : []}
        onClose={() => setPickerOpen(false)}
        onSelect={(items) => {
          const picked = items[0];
          if (picked) {
            patch({
              sourceMode: 'media',
              mediaId: picked.id,
              mediaTitle: picked.title || picked.filename,
              srcUrl: picked.url,
              title: cfg.title || picked.title,
            });
          }
          setPickerOpen(false);
        }}
      />
    </div>
  );
};

/* ============================================================================
 * 6. Customizable Icon Showcase Block Editor
 * ==========================================================================*/
export const IconShowcaseBlockEditor: React.FC<{
  value?: Partial<IconShowcaseConfig>;
  onChange: (next: IconShowcaseConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeIconShowcaseConfig(value);
  const patch = (p: Partial<IconShowcaseConfig>) => onChange({ ...cfg, ...p });

  const updateItem = (id: string, p: Partial<IconShowcaseItem>) =>
    patch({ items: cfg.items.map((it) => (it.id === id ? { ...it, ...p } : it)) });
  const addItem = () =>
    patch({
      items: [
        ...cfg.items,
        {
          id: `ic-${Date.now()}`,
          icon: 'star',
          label: 'Feature',
          caption: 'Short highlight',
          color: cfg.accentColor,
        },
      ],
    });

  return (
    <div className={cardCls} data-testid="editor-icon-showcase">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          Customizable SVG Icon Showcase ({cfg.items.length})
        </span>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
        >
          <Plus className="w-3 h-3" /> Add Icon
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
        <label className={`${labelCls} sm:col-span-2`}>
          Heading
          <input
            value={cfg.heading || ''}
            onChange={(e) => patch({ heading: e.target.value })}
            placeholder="Optional section heading"
            className={`${inputCls} mt-1`}
          />
        </label>
        <label className={labelCls}>
          Layout
          <select
            value={cfg.layout}
            onChange={(e) => patch({ layout: e.target.value as IconShowcaseConfig['layout'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="single">Single</option>
            <option value="row">Horizontal Row</option>
            <option value="grid-3">3-Col Grid</option>
            <option value="grid-4">4-Col Grid</option>
          </select>
        </label>
        <label className={labelCls}>
          Shape
          <select
            value={cfg.shape}
            onChange={(e) => patch({ shape: e.target.value as IconShowcaseConfig['shape'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="rounded">Rounded</option>
            <option value="circle">Circle</option>
            <option value="square">Square</option>
            <option value="diamond">Diamond</option>
            <option value="none">None</option>
          </select>
        </label>
        <label className={labelCls}>
          Surface
          <select
            value={cfg.surface}
            onChange={(e) => patch({ surface: e.target.value as IconShowcaseConfig['surface'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="soft">Soft Tint</option>
            <option value="solid">Solid</option>
            <option value="outline">Outline</option>
            <option value="glass">Glass</option>
          </select>
        </label>
        <label className={labelCls}>
          Hover Effect
          <select
            value={cfg.hoverAnimation}
            onChange={(e) =>
              patch({ hoverAnimation: e.target.value as IconShowcaseConfig['hoverAnimation'] })
            }
            className={`${inputCls} mt-1`}
          >
            <option value="lift">Lift</option>
            <option value="pulse">Pulse</option>
            <option value="spin">Spin</option>
            <option value="bounce">Bounce</option>
            <option value="none">None</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <label className={labelCls}>
          Icon Size ({cfg.sizePx}px)
          <input
            type="range"
            min={18}
            max={64}
            value={cfg.sizePx}
            onChange={(e) => patch({ sizePx: Number(e.target.value) })}
            className="w-full mt-2 accent-blue-600"
          />
        </label>
        <label className={labelCls}>
          Stroke ({cfg.strokeWidth.toFixed(2)})
          <input
            type="range"
            min={1.25}
            max={2.75}
            step={0.25}
            value={cfg.strokeWidth}
            onChange={(e) => patch({ strokeWidth: Number(e.target.value) })}
            className="w-full mt-2 accent-blue-600"
          />
        </label>
        <label className={labelCls}>
          Default Accent
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
      </div>

      <div className="space-y-2">
        {cfg.items.map((it) => (
          <div
            key={it.id}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
          >
            <div className="sm:col-span-3">
              <IconPicker
                compact
                value={it.icon}
                onChange={(icon) => updateItem(it.id, { icon })}
              />
            </div>
            <input
              value={it.label}
              onChange={(e) => updateItem(it.id, { label: e.target.value })}
              placeholder="Label"
              className={`${inputCls} sm:col-span-3`}
            />
            <input
              value={it.caption || ''}
              onChange={(e) => updateItem(it.id, { caption: e.target.value })}
              placeholder="Caption"
              className={`${inputCls} sm:col-span-4`}
            />
            <input
              type="color"
              value={it.color || cfg.accentColor}
              onChange={(e) => updateItem(it.id, { color: e.target.value })}
              className="w-8 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer sm:col-span-1"
            />
            <button
              type="button"
              onClick={() => patch({ items: cfg.items.filter((x) => x.id !== it.id) })}
              className="p-1.5 text-slate-400 hover:text-red-600 sm:col-span-1 justify-self-end cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. Announcement Bar Block Editor
 * ==========================================================================*/
export const AnnouncementBarBlockEditor: React.FC<{
  value?: Partial<AnnouncementBarConfig>;
  pages?: PageEntry[];
  posts?: PostEntry[];
  onChange: (next: AnnouncementBarConfig) => void;
}> = ({ value, pages, posts, onChange }) => {
  const cfg = normalizeAnnouncementBarConfig(value);
  const patch = (p: Partial<AnnouncementBarConfig>) => onChange({ ...cfg, ...p });
  const listId = useId();

  return (
    <div className={cardCls} data-testid="editor-announcement-bar">
      <LinkSuggestionsDatalist id={listId} pages={pages} posts={posts} />
      <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
        Announcement Bar
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <label className={labelCls}>
          Badge Label
          <input
            value={cfg.badge}
            onChange={(e) => patch({ badge: e.target.value })}
            className={`${inputCls} mt-1`}
          />
        </label>
        <div>
          <IconPicker
            label="Leading Icon"
            compact
            value={cfg.icon}
            onChange={(icon) => patch({ icon })}
          />
        </div>
        <label className={labelCls}>
          Theme
          <select
            value={cfg.theme}
            onChange={(e) => patch({ theme: e.target.value as AnnouncementBarConfig['theme'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="gradient">Gradient</option>
            <option value="dark">Dark</option>
            <option value="accent">Accent</option>
            <option value="glass">Glass</option>
            <option value="minimal">Minimal</option>
          </select>
        </label>
        <label className={labelCls}>
          Rotate Every ({cfg.rotateIntervalSec}s)
          <input
            type="number"
            min={0}
            max={30}
            value={cfg.rotateIntervalSec}
            onChange={(e) => patch({ rotateIntervalSec: Number(e.target.value) || 0 })}
            className={`${inputCls} mt-1 font-mono`}
          />
        </label>
      </div>

      <label className={labelCls}>
        Announcement Messages (one per line for auto-rotation)
        <textarea
          rows={2}
          value={cfg.messages.join('\n')}
          onChange={(e) =>
            patch({
              messages: e.target.value
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
          className={`${inputCls} mt-1`}
        />
      </label>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end">
        <label className={`${labelCls} sm:col-span-2`}>
          CTA Label
          <input
            value={cfg.ctaLabel || ''}
            onChange={(e) => patch({ ctaLabel: e.target.value })}
            placeholder="e.g. Read release notes"
            className={`${inputCls} mt-1`}
          />
        </label>
        <label className={`${labelCls} sm:col-span-2`}>
          CTA Link or #Anchor
          <input
            list={listId}
            value={cfg.ctaUrl || ''}
            onChange={(e) => patch({ ctaUrl: e.target.value })}
            placeholder="https://... or #section"
            className={`${inputCls} mt-1 font-mono`}
          />
        </label>
        <label className={labelCls}>
          Bg Start
          <input
            type="color"
            value={cfg.bgColor}
            onChange={(e) => patch({ bgColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className={labelCls}>
          Bg End
          <input
            type="color"
            value={cfg.bgGradientTo}
            onChange={(e) => patch({ bgGradientTo: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(cfg.ctaOpenInNewTab)}
            onChange={(e) => patch({ ctaOpenInNewTab: e.target.checked })}
          />
          Open CTA in new tab
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.dismissible}
            onChange={(e) => patch({ dismissible: e.target.checked })}
          />
          Dismissible
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.sticky}
            onChange={(e) => patch({ sticky: e.target.checked })}
          />
          Sticky top bar
        </label>
      </div>

      {/* Live Preview */}
      <div
        className="px-4 py-2.5 flex flex-wrap items-center justify-center gap-2.5 text-xs"
        style={{
          borderRadius: `${cfg.radiusPx}px`,
          color: cfg.textColor,
          background:
            cfg.theme === 'gradient'
              ? `linear-gradient(90deg, ${cfg.bgColor}, ${cfg.bgGradientTo})`
              : cfg.bgColor,
        }}
      >
        <InlineIconSvg iconId={cfg.icon} size={14} />
        {cfg.badge && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white/20">
            {cfg.badge}
          </span>
        )}
        <span className="font-medium">{cfg.messages[0] || 'Your announcement text'}</span>
        {cfg.ctaLabel && (
          <a
            href={cfg.ctaUrl || '#'}
            onClick={(e) => e.preventDefault()}
            title={`Forwards to: ${cfg.ctaUrl || '#'}`}
            className="underline font-semibold"
            style={{ color: 'inherit' }}
          >
            {cfg.ctaLabel} →
          </a>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 8. Countdown Block Editor (Airport Solari Split-Flap Live Preview)
 * ==========================================================================*/
const SplitFlapPreviewDigit: React.FC<{ digit: string }> = ({ digit }) => {
  const [prev, setPrev] = useState(digit);
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    if (digit === prev) return;
    setFlipping(true);
    const t = window.setTimeout(() => {
      setPrev(digit);
      setFlipping(false);
    }, 460);
    return () => window.clearTimeout(t);
  }, [digit, prev]);

  return (
    <span className="relative inline-block w-7 h-10 rounded bg-slate-950 text-amber-50 font-mono text-xl font-extrabold leading-none shadow-inner border border-white/10 overflow-hidden select-none">
      <span className="absolute inset-x-0 top-0 h-1/2 flex items-end justify-center overflow-hidden bg-slate-900">
        <span className="translate-y-[50%]">{digit}</span>
      </span>
      <span className="absolute inset-x-0 bottom-0 h-1/2 flex items-start justify-center overflow-hidden bg-slate-950">
        <span className="-translate-y-[50%]">{flipping ? prev : digit}</span>
      </span>
      {flipping && (
        <span
          className="absolute inset-x-0 top-0 h-1/2 flex items-end justify-center overflow-hidden bg-slate-800 origin-bottom transition-transform duration-300"
          style={{ transform: 'rotateX(-75deg)' }}
        >
          <span className="translate-y-[50%]">{prev}</span>
        </span>
      )}
      <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-black/85 pointer-events-none" />
      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-1.5 bg-slate-600 rounded-r" />
      <span className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-1.5 bg-slate-600 rounded-l" />
    </span>
  );
};

export const CountdownBlockEditor: React.FC<{
  value?: Partial<CountdownBlockConfig>;
  onChange: (next: CountdownBlockConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeCountdownBlockConfig(value);
  const patch = (p: Partial<CountdownBlockConfig>) => onChange({ ...cfg, ...p });
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dtLocal = (() => {
    const d = new Date(cfg.targetIso);
    if (Number.isNaN(d.getTime())) return '';
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  })();

  const targetMs = new Date(cfg.targetIso).getTime();
  const diffSec = Math.max(0, Math.floor((Number.isFinite(targetMs) ? targetMs - nowMs : 0) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));
  const previewUnits = [
    cfg.showDays ? { label: 'DAYS', val: pad2(days) } : null,
    cfg.showHours ? { label: 'HRS', val: pad2(hours) } : null,
    cfg.showMinutes ? { label: 'MIN', val: pad2(minutes) } : null,
    cfg.showSeconds ? { label: 'SEC', val: pad2(seconds) } : null,
  ].filter((u): u is { label: string; val: string } => Boolean(u));

  return (
    <div className={cardCls} data-testid="editor-countdown">
      <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
        Live Countdown Timer (Airport Split-Flap Display)
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <label className={labelCls}>
          Heading
          <input
            value={cfg.heading}
            onChange={(e) => patch({ heading: e.target.value })}
            className={`${inputCls} mt-1`}
          />
        </label>
        <label className={labelCls}>
          Target Date &amp; Time
          <input
            type="datetime-local"
            value={dtLocal}
            onChange={(e) => {
              const parsed = new Date(e.target.value);
              if (!Number.isNaN(parsed.getTime())) {
                patch({ targetIso: parsed.toISOString() });
              }
            }}
            className={`${inputCls} mt-1 font-mono`}
          />
        </label>
        <label className={labelCls}>
          Visual Style
          <select
            value={cfg.style}
            onChange={(e) => patch({ style: e.target.value as CountdownBlockConfig['style'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="flip-cards">Airport Split-Flap Board (Animated)</option>
            <option value="minimal-digits">Minimal Digits</option>
            <option value="circular-rings">Circular Rings</option>
            <option value="segmented-bar">Segmented Bar</option>
            <option value="glass-deck">Glass Deck</option>
          </select>
        </label>
        <div>
          <IconPicker
            label="Badge Icon"
            compact
            value={cfg.icon || 'clock'}
            onChange={(icon) => patch({ icon })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <label className={`${labelCls} sm:col-span-2`}>
          Subtitle
          <input
            value={cfg.subtitle || ''}
            onChange={(e) => patch({ subtitle: e.target.value })}
            className={`${inputCls} mt-1`}
          />
        </label>
        <label className={labelCls}>
          Accent
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className={labelCls}>
          Background
          <input
            type="color"
            value={cfg.bgColor}
            onChange={(e) => patch({ bgColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className={labelCls}>
          Text
          <input
            type="color"
            value={cfg.textColor}
            onChange={(e) => patch({ textColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
        {(
          [
            ['showDays', 'Days'],
            ['showHours', 'Hours'],
            ['showMinutes', 'Minutes'],
            ['showSeconds', 'Seconds'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg[key]}
              onChange={(e) => patch({ [key]: e.target.checked })}
            />
            {label}
          </label>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          value={cfg.completedMessage}
          onChange={(e) => patch({ completedMessage: e.target.value })}
          placeholder="Message when timer finishes"
          className={inputCls}
        />
        <input
          value={cfg.ctaLabel || ''}
          onChange={(e) => patch({ ctaLabel: e.target.value })}
          placeholder="Optional CTA label"
          className={inputCls}
        />
        <input
          value={cfg.ctaUrl || ''}
          onChange={(e) => patch({ ctaUrl: e.target.value })}
          placeholder="Optional CTA URL or #anchor"
          className={`${inputCls} font-mono`}
        />
      </div>

      {/* Live Ticking Split-Flap Preview */}
      <div
        className="rounded-xl p-4 text-center border border-slate-200 dark:border-slate-800 space-y-2.5"
        style={{ background: cfg.bgColor, color: cfg.textColor }}
      >
        <div className="text-xs font-bold tracking-tight">{cfg.heading}</div>
        <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-black/55 border border-white/10">
          {previewUnits.map((u, idx) => (
            <React.Fragment key={u.label}>
              {idx > 0 && <span className="font-mono font-black text-base opacity-45 -mt-3">:</span>}
              <div className="flex flex-col items-center gap-1">
                <div className="inline-flex gap-1">
                  {u.val.split('').map((ch, ci) => (
                    <SplitFlapPreviewDigit key={`${u.label}-${ci}`} digit={ch} />
                  ))}
                </div>
                <span className="text-[9px] font-mono tracking-[0.14em] opacity-70">{u.label}</span>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 9. Metric Card Block Editor
 * ==========================================================================*/
export const MetricCardBlockEditor: React.FC<{
  value?: Partial<MetricCardConfig>;
  onChange: (next: MetricCardConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeMetricCardConfig(value);
  const patch = (p: Partial<MetricCardConfig>) => onChange({ ...cfg, ...p });

  const updateItem = (id: string, p: Partial<MetricCardItem>) =>
    patch({ items: cfg.items.map((it) => (it.id === id ? { ...it, ...p } : it)) });
  const addItem = () =>
    patch({
      items: [
        ...cfg.items,
        {
          id: `mc-${Date.now()}`,
          label: 'New KPI',
          value: '99.9',
          suffix: '%',
          delta: '+1.4%',
          trend: 'up',
          periodLabel: 'vs last month',
          icon: 'trending-up',
          sparkline: [62, 68, 65, 74, 80, 88, 95],
          progressPct: 86,
        },
      ],
    });

  return (
    <div className={cardCls} data-testid="editor-metric-card">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          Metric Cards ({cfg.items.length})
        </span>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
        >
          <Plus className="w-3 h-3" /> Add KPI Card
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <label className={`${labelCls} sm:col-span-2`}>
          Heading
          <input
            value={cfg.heading || ''}
            onChange={(e) => patch({ heading: e.target.value })}
            placeholder="Optional section title"
            className={`${inputCls} mt-1`}
          />
        </label>
        <label className={labelCls}>
          Columns
          <select
            value={cfg.columns}
            onChange={(e) => patch({ columns: Number(e.target.value) as 1 | 2 | 3 | 4 })}
            className={`${inputCls} mt-1`}
          >
            <option value={1}>1 Col</option>
            <option value={2}>2 Cols</option>
            <option value={3}>3 Cols</option>
            <option value={4}>4 Cols</option>
          </select>
        </label>
        <label className={labelCls}>
          Theme
          <select
            value={cfg.theme}
            onChange={(e) => patch({ theme: e.target.value as MetricCardConfig['theme'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="minimal">Minimal</option>
            <option value="bordered">Bordered</option>
            <option value="dark">Dark</option>
            <option value="glass">Glass</option>
            <option value="accent-top">Accent Top</option>
            <option value="split">Split</option>
          </select>
        </label>
        <label className={labelCls}>
          Accent
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showSparkline}
            onChange={(e) => patch({ showSparkline: e.target.checked })}
          />
          Show Sparkline
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showProgress}
            onChange={(e) => patch({ showProgress: e.target.checked })}
          />
          Show Goal Bar
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.animateCountUp}
            onChange={(e) => patch({ animateCountUp: e.target.checked })}
          />
          Animate Count-Up
        </label>
      </div>

      <div className="space-y-2">
        {cfg.items.map((it) => (
          <div
            key={it.id}
            className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
          >
            <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center">
              <div className="sm:col-span-3">
                <IconPicker
                  compact
                  value={it.icon}
                  onChange={(icon) => updateItem(it.id, { icon })}
                />
              </div>
              <input
                value={it.label}
                onChange={(e) => updateItem(it.id, { label: e.target.value })}
                placeholder="Label"
                className={`${inputCls} sm:col-span-3`}
              />
              <input
                value={it.value}
                onChange={(e) => updateItem(it.id, { value: e.target.value })}
                placeholder="Value"
                className={`${inputCls} sm:col-span-2 font-mono`}
              />
              <input
                value={it.delta}
                onChange={(e) => updateItem(it.id, { delta: e.target.value })}
                placeholder="+12.4%"
                className={`${inputCls} sm:col-span-2 font-mono`}
              />
              <select
                value={it.trend}
                onChange={(e) =>
                  updateItem(it.id, { trend: e.target.value as MetricCardItem['trend'] })
                }
                className={`${inputCls} sm:col-span-1`}
              >
                <option value="up">Up</option>
                <option value="down">Down</option>
                <option value="neutral">Flat</option>
              </select>
              <button
                type="button"
                onClick={() => patch({ items: cfg.items.filter((x) => x.id !== it.id) })}
                className="p-1 text-slate-400 hover:text-red-600 sm:col-span-1 justify-self-end cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                value={it.periodLabel}
                onChange={(e) => updateItem(it.id, { periodLabel: e.target.value })}
                placeholder="Period (e.g. vs 30d)"
                className={inputCls}
              />
              <input
                value={(it.sparkline || []).join(', ')}
                onChange={(e) =>
                  updateItem(it.id, {
                    sparkline: e.target.value
                      .split(',')
                      .map((n) => Number(n.trim()))
                      .filter((n) => Number.isFinite(n)),
                  })
                }
                placeholder="Sparkline values: 12, 18, 22, 30"
                className={`${inputCls} font-mono`}
              />
              <input
                type="number"
                min={0}
                max={100}
                value={it.progressPct ?? 75}
                onChange={(e) => updateItem(it.id, { progressPct: Number(e.target.value) || 0 })}
                placeholder="Progress %"
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * 10. Image Compare Block Editor
 * ==========================================================================*/
export const ImageCompareBlockEditor: React.FC<{
  value?: Partial<ImageCompareConfig>;
  media: MediaItem[];
  onChange: (next: ImageCompareConfig) => void;
}> = ({ value, media, onChange }) => {
  const cfg = normalizeImageCompareConfig(value);
  const [pickSide, setPickSide] = useState<'before' | 'after' | null>(null);
  const [previewPos, setPreviewPos] = useState(cfg.initialPositionPct);

  const patch = (p: Partial<ImageCompareConfig>) => onChange({ ...cfg, ...p });

  return (
    <div className={cardCls} data-testid="editor-image-compare">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
          Interactive Before / After Image Compare
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(cfg.fullWidth)}
              onChange={(e) => patch({ fullWidth: e.target.checked })}
              className="accent-blue-600"
            />
            Full Width (100vw)
          </label>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.showLabels}
              onChange={(e) => patch({ showLabels: e.target.checked })}
              className="accent-blue-600"
            />
            Show Labels
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              Before Image
            </span>
            <button
              type="button"
              onClick={() => setPickSide('before')}
              className="px-2 py-1 rounded bg-blue-600 text-white text-[11px] cursor-pointer"
            >
              Choose from Library
            </button>
          </div>
          <input
            value={cfg.beforeUrl}
            onChange={(e) => patch({ beforeUrl: e.target.value })}
            placeholder="Before image URL"
            className={`${inputCls} font-mono`}
          />
          <input
            value={cfg.beforeLabel}
            onChange={(e) => patch({ beforeLabel: e.target.value })}
            placeholder="Before label"
            className={inputCls}
          />
        </div>

        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              After Image
            </span>
            <button
              type="button"
              onClick={() => setPickSide('after')}
              className="px-2 py-1 rounded bg-blue-600 text-white text-[11px] cursor-pointer"
            >
              Choose from Library
            </button>
          </div>
          <input
            value={cfg.afterUrl}
            onChange={(e) => patch({ afterUrl: e.target.value })}
            placeholder="After image URL"
            className={`${inputCls} font-mono`}
          />
          <input
            value={cfg.afterLabel}
            onChange={(e) => patch({ afterLabel: e.target.value })}
            placeholder="After label"
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
        <label className={labelCls}>
          Orientation
          <select
            value={cfg.orientation}
            onChange={(e) =>
              patch({ orientation: e.target.value as ImageCompareConfig['orientation'] })
            }
            className={`${inputCls} mt-1`}
          >
            <option value="horizontal">Horizontal</option>
            <option value="vertical">Vertical</option>
          </select>
        </label>
        <label className={labelCls}>
          Interaction
          <select
            value={cfg.interaction}
            onChange={(e) =>
              patch({ interaction: e.target.value as ImageCompareConfig['interaction'] })
            }
            className={`${inputCls} mt-1`}
          >
            <option value="drag">Drag Handle</option>
            <option value="hover">Pointer Hover</option>
          </select>
        </label>
        <label className={labelCls}>
          Handle Style
          <select
            value={cfg.handleStyle}
            onChange={(e) =>
              patch({ handleStyle: e.target.value as ImageCompareConfig['handleStyle'] })
            }
            className={`${inputCls} mt-1`}
          >
            <option value="circle-arrows">Circle Arrows</option>
            <option value="pill">Pill Handle</option>
            <option value="minimal-line">Minimal Line</option>
          </select>
        </label>
        <label className={labelCls}>
          Aspect Ratio
          <select
            value={cfg.aspectRatio}
            onChange={(e) =>
              patch({ aspectRatio: e.target.value as ImageCompareConfig['aspectRatio'] })
            }
            className={`${inputCls} mt-1`}
          >
            <option value="16/9">16:9</option>
            <option value="4/3">4:3</option>
            <option value="3/2">3:2</option>
            <option value="1/1">1:1</option>
          </select>
        </label>
        <label className={labelCls}>
          Start ({cfg.initialPositionPct}%)
          <input
            type="range"
            min={5}
            max={95}
            value={cfg.initialPositionPct}
            onChange={(e) => {
              const v = Number(e.target.value);
              patch({ initialPositionPct: v });
              setPreviewPos(v);
            }}
            className="w-full mt-2 accent-blue-600"
          />
        </label>
        <label className={labelCls}>
          Accent
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
      </div>

      {/* Live Preview Scrub */}
      <div className="space-y-1.5">
        <div className="relative h-40 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900">
          {cfg.afterUrl && (
            <img src={cfg.afterUrl} alt={cfg.afterAlt} className="absolute inset-0 w-full h-full object-cover" />
          )}
          {cfg.beforeUrl && (
            <img
              src={cfg.beforeUrl}
              alt={cfg.beforeAlt}
              className="absolute inset-0 w-full h-full object-cover"
              style={{
                clipPath:
                  cfg.orientation === 'vertical'
                    ? `inset(0 0 ${100 - previewPos}% 0)`
                    : `inset(0 ${100 - previewPos}% 0 0)`,
              }}
            />
          )}
          <div
            className="absolute inset-y-0 w-0.5 pointer-events-none"
            style={{ left: `${previewPos}%`, background: cfg.accentColor }}
          />
          {cfg.showLabels && (
            <>
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold">
                {cfg.beforeLabel}
              </span>
              <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold">
                {cfg.afterLabel}
              </span>
            </>
          )}
        </div>
        <input
          type="range"
          min={5}
          max={95}
          value={previewPos}
          onChange={(e) => setPreviewPos(Number(e.target.value))}
          aria-label="Preview compare slider"
          className="w-full accent-blue-600"
        />
      </div>

      <MediaLibraryPickerModal
        open={Boolean(pickSide)}
        media={media}
        accept="image"
        title={pickSide === 'before' ? 'Select Before Image' : 'Select After Image'}
        onClose={() => setPickSide(null)}
        onSelect={(items) => {
          if (items[0] && pickSide) {
            patch(
              pickSide === 'before'
                ? { beforeUrl: items[0].url, beforeAlt: items[0].alt || items[0].title }
                : { afterUrl: items[0].url, afterAlt: items[0].alt || items[0].title }
            );
          }
          setPickSide(null);
        }}
      />
    </div>
  );
};

/* ============================================================================
 * 11. Card Stack & Post Wheel Roller Block Editor
 * ==========================================================================*/
export const CardStackBlockEditor: React.FC<{
  value?: Partial<CardStackConfig>;
  media: MediaItem[];
  pages?: PageEntry[];
  posts?: PostEntry[];
  onChange: (next: CardStackConfig) => void;
}> = ({ value, media, pages, posts, onChange }) => {
  const cfg = normalizeCardStackConfig(value);
  const [pickerCardId, setPickerCardId] = useState<string | null>(null);
  const listId = useId();

  const patch = (p: Partial<CardStackConfig>) => onChange({ ...cfg, ...p });
  const updateCard = (id: string, p: Partial<CardStackItem>) =>
    patch({ cards: cfg.cards.map((c) => (c.id === id ? { ...c, ...p } : c)) });
  const addCard = () =>
    patch({
      cards: [
        ...cfg.cards,
        {
          id: `cs-${Date.now()}`,
          title: 'New Stacked Card',
          subtitle: 'Editorial highlight',
          excerpt: 'Use your mouse wheel or drag to roll through stacked cards.',
          imageUrl: media.find((m) => m.kind === 'image')?.url || '/src/assets/images/hero_architecture_studio_1796979379396.jpg',
          badge: 'Story',
          icon: 'layers',
          ctaLabel: 'Read more',
          ctaUrl: '#story',
        },
      ],
    });

  return (
    <div className={cardCls} data-testid="editor-card-stack">
      <LinkSuggestionsDatalist id={listId} pages={pages} posts={posts} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-blue-600" />
          Interactive Card Deck &amp; Mouse-Wheel Post Roller
        </span>
        {cfg.sourceMode === 'custom' && (
          <button
            type="button"
            onClick={addCard}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Add Card
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <label className={labelCls}>
          Content Source
          <select
            value={cfg.sourceMode}
            onChange={(e) => patch({ sourceMode: e.target.value as CardStackConfig['sourceMode'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="posts">Published Posts Feed</option>
            <option value="custom">Custom Cards</option>
          </select>
        </label>
        <label className={labelCls}>
          Surface Theme
          <select
            value={cfg.surface}
            onChange={(e) => patch({ surface: e.target.value as CardStackConfig['surface'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="editorial">Editorial</option>
            <option value="dark">Obsidian Dark</option>
            <option value="glass">Glass</option>
            <option value="minimal">Minimal</option>
          </select>
        </label>
        <label className={labelCls}>
          Stack Depth
          <select
            value={cfg.stackDepth}
            onChange={(e) => patch({ stackDepth: Number(e.target.value) as 3 | 4 | 5 })}
            className={`${inputCls} mt-1`}
          >
            <option value={3}>3 Cards</option>
            <option value={4}>4 Cards</option>
            <option value={5}>5 Cards</option>
          </select>
        </label>
        <label className={labelCls}>
          Card Height ({cfg.cardHeightPx}px)
          <input
            type="range"
            min={280}
            max={540}
            step={10}
            value={cfg.cardHeightPx}
            onChange={(e) => patch({ cardHeightPx: Number(e.target.value) })}
            className="w-full mt-2 accent-blue-600"
          />
        </label>
        <label className={labelCls}>
          Accent
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showPictures}
            onChange={(e) => patch({ showPictures: e.target.checked })}
          />
          Show card pictures
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.wheelScrollEnabled}
            onChange={(e) => patch({ wheelScrollEnabled: e.target.checked })}
          />
          Mouse-wheel roller navigation
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.dragEnabled}
            onChange={(e) => patch({ dragEnabled: e.target.checked })}
          />
          Drag / swipe cards
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showArrows}
            onChange={(e) => patch({ showArrows: e.target.checked })}
          />
          Show Prev / Next controls
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showCounter}
            onChange={(e) => patch({ showCounter: e.target.checked })}
          />
          Show index counter
        </label>
      </div>

      {cfg.sourceMode === 'posts' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <label className={labelCls}>
            Section Heading
            <input
              value={cfg.heading || ''}
              onChange={(e) => patch({ heading: e.target.value })}
              placeholder="Latest Publications"
              className={`${inputCls} mt-1`}
            />
          </label>
          <label className={labelCls}>
            Post Limit
            <input
              type="number"
              min={2}
              max={30}
              value={cfg.postLimit}
              onChange={(e) => patch({ postLimit: Number(e.target.value) || 8 })}
              className={`${inputCls} mt-1 font-mono`}
            />
          </label>
          <label className={labelCls}>
            Category Filter (optional slug)
            <input
              value={cfg.categoryFilter || ''}
              onChange={(e) => patch({ categoryFilter: e.target.value })}
              placeholder="All categories"
              className={`${inputCls} mt-1 font-mono`}
            />
          </label>
        </div>
      ) : (
        <div className="space-y-2">
          {cfg.cards.map((card) => (
            <div
              key={card.id}
              className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex items-start gap-2.5">
                {card.imageUrl ? (
                  <img
                    src={card.imageUrl}
                    alt={card.title}
                    referrerPolicy="no-referrer"
                    className="w-16 h-12 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-12 rounded-md bg-slate-100 dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center shrink-0 text-slate-400">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                )}
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    value={card.title}
                    onChange={(e) => updateCard(card.id, { title: e.target.value })}
                    placeholder="Card title (clickable link)"
                    className={`${inputCls} sm:col-span-4`}
                  />
                  <input
                    value={card.badge || ''}
                    onChange={(e) => updateCard(card.id, { badge: e.target.value })}
                    placeholder="Badge"
                    className={`${inputCls} sm:col-span-2`}
                  />
                  <input
                    list={listId}
                    value={card.ctaUrl || ''}
                    onChange={(e) => updateCard(card.id, { ctaUrl: e.target.value })}
                    placeholder="Title & CTA Link / #anchor"
                    className={`${inputCls} sm:col-span-3 font-mono`}
                  />
                  <input
                    value={card.ctaLabel || ''}
                    onChange={(e) => updateCard(card.id, { ctaLabel: e.target.value })}
                    placeholder="CTA label"
                    className={`${inputCls} sm:col-span-1`}
                  />
                  <div className="sm:col-span-2 flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setPickerCardId(card.id)}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] cursor-pointer"
                    >
                      Image
                    </button>
                    {cfg.cards.length > 1 && (
                      <button
                        type="button"
                        onClick={() => patch({ cards: cfg.cards.filter((x) => x.id !== card.id) })}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <textarea
                rows={2}
                value={card.excerpt}
                onChange={(e) => updateCard(card.id, { excerpt: e.target.value })}
                placeholder="Card excerpt..."
                className={inputCls}
              />
            </div>
          ))}
        </div>
      )}

      <MediaLibraryPickerModal
        open={Boolean(pickerCardId)}
        media={media}
        accept="image"
        title="Select Card Stack Picture"
        onClose={() => setPickerCardId(null)}
        onSelect={(items) => {
          if (pickerCardId && items[0]) {
            updateCard(pickerCardId, { imageUrl: items[0].url });
          }
          setPickerCardId(null);
        }}
      />
    </div>
  );
};
