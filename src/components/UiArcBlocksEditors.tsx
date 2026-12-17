import React, { useState } from 'react';
import {
  ChevronDown,
  Image as ImageIcon,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AnnouncementBarConfig,
  BubbleAnimationConfig,
  BubblePlanItem,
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
import { IconPicker, InlineIconSvg } from './IconPicker';
import { MediaLibraryPickerModal } from './MediaLibraryPickerModal';

const inputCls =
  'w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100';
const labelCls = 'block text-[11px] font-medium text-slate-600 dark:text-slate-400';
const cardCls =
  'p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-3';

/* ============================================================================
 * 1. Split Button Block Editor
 * ==========================================================================*/
export const SplitButtonBlockEditor: React.FC<{
  value?: Partial<SplitButtonConfig>;
  onChange: (next: SplitButtonConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeSplitButtonConfig(value);
  const [previewOpen, setPreviewOpen] = useState(false);

  const patch = (p: Partial<SplitButtonConfig>) => onChange({ ...cfg, ...p });
  const updateOption = (id: string, p: Partial<SplitButtonOption>) =>
    patch({ options: cfg.options.map((o) => (o.id === id ? { ...o, ...p } : o)) });
  const addOption = () =>
    patch({
      options: [
        ...cfg.options,
        {
          id: `sbo-${Date.now()}`,
          label: 'New Action',
          description: 'Secondary destination',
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

  return (
    <div className={cardCls} data-testid="editor-split-button">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          Split Button (Primary Action + Dropdown Menu)
        </span>
        <button
          type="button"
          onClick={addOption}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
        >
          <Plus className="w-3 h-3" /> Add Option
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
          Primary URL
          <input
            value={cfg.primaryUrl}
            onChange={(e) => patch({ primaryUrl: e.target.value })}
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
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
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
          Button Color
          <input
            type="color"
            value={cfg.bgColor}
            onChange={(e) => patch({ bgColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className={labelCls}>
          Text Color
          <input
            type="color"
            value={cfg.textColor}
            onChange={(e) => patch({ textColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 pt-5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.primaryOpenInNewTab}
            onChange={(e) => patch({ primaryOpenInNewTab: e.target.checked })}
          />
          New tab
        </label>
      </div>

      {/* Dropdown Options */}
      <div className="space-y-2">
        {cfg.options.map((opt) => (
          <div
            key={opt.id}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
          >
            <div className="sm:col-span-3">
              <IconPicker
                compact
                value={opt.icon || 'arrow-right'}
                onChange={(icon) => updateOption(opt.id, { icon })}
              />
            </div>
            <input
              value={opt.label}
              onChange={(e) => updateOption(opt.id, { label: e.target.value })}
              placeholder="Label"
              className={`${inputCls} sm:col-span-3`}
            />
            <input
              value={opt.description || ''}
              onChange={(e) => updateOption(opt.id, { description: e.target.value })}
              placeholder="Short description"
              className={`${inputCls} sm:col-span-3`}
            />
            <input
              value={opt.url}
              onChange={(e) => updateOption(opt.id, { url: e.target.value })}
              placeholder="https://..."
              className={`${inputCls} sm:col-span-2 font-mono`}
            />
            <button
              type="button"
              onClick={() => removeOption(opt.id)}
              aria-label="Remove option"
              className="p-1.5 rounded text-slate-400 hover:text-red-600 sm:col-span-1 justify-self-end cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Interactive Live Preview */}
      <div
        className={`p-4 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex ${
          cfg.align === 'center'
            ? 'justify-center'
            : cfg.align === 'right'
              ? 'justify-end'
              : 'justify-start'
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
            <span className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold">
              <InlineIconSvg iconId={cfg.primaryIcon} size={14} />
              {cfg.primaryLabel}
            </span>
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
            <div className="absolute right-0 top-full mt-1.5 w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-1.5 z-20 space-y-0.5">
              {cfg.options.map((o) => (
                <div
                  key={o.id}
                  className="flex items-start gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                >
                  <InlineIconSvg iconId={o.icon || 'arrow-right'} size={14} color={cfg.bgColor} />
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{o.label}</div>
                    {o.description && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{o.description}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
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
  onChange: (next: ExpandableCardConfig) => void;
}> = ({ value, media, onChange }) => {
  const cfg = normalizeExpandableCardConfig(value);
  const [pickerItemId, setPickerItemId] = useState<string | null>(null);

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
        },
      ],
    });

  return (
    <div className={cardCls} data-testid="editor-expandable-card">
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={item.ctaLabel || ''}
                onChange={(e) => updateItem(item.id, { ctaLabel: e.target.value })}
                placeholder="CTA label"
                className={inputCls}
              />
              <input
                value={item.ctaUrl || ''}
                onChange={(e) => updateItem(item.id, { ctaUrl: e.target.value })}
                placeholder="CTA URL"
                className={`${inputCls} font-mono`}
              />
              {item.imageUrl ? (
                <div className="flex items-center gap-2 text-[11px] text-slate-500 truncate">
                  <img src={item.imageUrl} alt="" className="w-7 h-7 rounded object-cover shrink-0" />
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
                <span className="text-[11px] text-slate-400 self-center">No cover image</span>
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
 * 4. Floating Bubble Animation Block Editor (pamelys.com/tarifs style)
 * ==========================================================================*/
export const BubbleAnimationBlockEditor: React.FC<{
  value?: Partial<BubbleAnimationConfig>;
  onChange: (next: BubbleAnimationConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeBubbleAnimationConfig(value);
  const patch = (p: Partial<BubbleAnimationConfig>) => onChange({ ...cfg, ...p });

  const updatePlan = (id: string, p: Partial<BubblePlanItem>) =>
    patch({ plans: cfg.plans.map((pl) => (pl.id === id ? { ...pl, ...p } : pl)) });
  const addPlan = () =>
    patch({
      plans: [
        ...cfg.plans,
        {
          id: `bp-${Date.now()}`,
          name: 'Scale Plan',
          price: '€49',
          cadence: '/month',
          description: 'Designed for high-volume teams',
          features: ['Unlimited pages', 'Custom domain', 'Priority support'],
          ctaLabel: 'Choose plan',
          ctaUrl: '#signup',
          highlighted: false,
          icon: 'sparkles',
        },
      ],
    });

  return (
    <div className={cardCls} data-testid="editor-bubble-animation">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          Floating Bubble Animation Section
        </span>
        <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showPricingCards}
            onChange={(e) => patch({ showPricingCards: e.target.checked })}
          />
          Show Pricing Cards
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label className={labelCls}>
          Heading
          <input
            value={cfg.heading}
            onChange={(e) => patch({ heading: e.target.value })}
            className={`${inputCls} mt-1`}
          />
        </label>
        <label className={labelCls}>
          Subtitle
          <input
            value={cfg.subtitle}
            onChange={(e) => patch({ subtitle: e.target.value })}
            className={`${inputCls} mt-1`}
          />
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
        <label className={labelCls}>
          Bubbles ({cfg.bubbleCount})
          <input
            type="range"
            min={6}
            max={36}
            value={cfg.bubbleCount}
            onChange={(e) => patch({ bubbleCount: Number(e.target.value) })}
            className="w-full mt-2 accent-blue-600"
          />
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
          Max Size ({cfg.maxSizePx}px)
          <input
            type="range"
            min={30}
            max={110}
            value={cfg.maxSizePx}
            onChange={(e) => patch({ maxSizePx: Number(e.target.value) })}
            className="w-full mt-2 accent-blue-600"
          />
        </label>
        <label className={labelCls}>
          Opacity ({Math.round(cfg.opacity * 100)}%)
          <input
            type="range"
            min={0.15}
            max={0.9}
            step={0.05}
            value={cfg.opacity}
            onChange={(e) => patch({ opacity: Number(e.target.value) })}
            className="w-full mt-2 accent-blue-600"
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
          Text Color
          <input
            type="color"
            value={cfg.textColor}
            onChange={(e) => patch({ textColor: e.target.value })}
            className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 dark:text-slate-300">
        <span>Bubble Palette:</span>
        {cfg.bubbleColors.map((col, idx) => (
          <input
            key={idx}
            type="color"
            value={col}
            onChange={(e) => {
              const next = [...cfg.bubbleColors];
              next[idx] = e.target.value;
              patch({ bubbleColors: next });
            }}
            className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        ))}
        <label className="inline-flex items-center gap-1.5 ml-auto cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.interactiveRepel}
            onChange={(e) => patch({ interactiveRepel: e.target.checked })}
          />
          Pointer repel interaction
        </label>
      </div>

      {cfg.showPricingCards && (
        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Pricing Cards ({cfg.plans.length})
            </span>
            <button
              type="button"
              onClick={addPlan}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded bg-slate-900 dark:bg-blue-600 text-white cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Plan
            </button>
          </div>
          {cfg.plans.map((pl) => (
            <div
              key={pl.id}
              className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
                <input
                  value={pl.name}
                  onChange={(e) => updatePlan(pl.id, { name: e.target.value })}
                  placeholder="Plan name"
                  className={inputCls}
                />
                <input
                  value={pl.price}
                  onChange={(e) => updatePlan(pl.id, { price: e.target.value })}
                  placeholder="€29"
                  className={`${inputCls} font-mono`}
                />
                <input
                  value={pl.cadence}
                  onChange={(e) => updatePlan(pl.id, { cadence: e.target.value })}
                  placeholder="/mo"
                  className={inputCls}
                />
                <input
                  value={pl.ctaLabel}
                  onChange={(e) => updatePlan(pl.id, { ctaLabel: e.target.value })}
                  placeholder="CTA Label"
                  className={inputCls}
                />
                <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(pl.highlighted)}
                    onChange={(e) => updatePlan(pl.id, { highlighted: e.target.checked })}
                  />
                  Featured
                </label>
                <button
                  type="button"
                  onClick={() => patch({ plans: cfg.plans.filter((x) => x.id !== pl.id) })}
                  className="p-1 text-slate-400 hover:text-red-600 justify-self-end cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                value={pl.features.join(', ')}
                onChange={(e) =>
                  updatePlan(pl.id, {
                    features: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Comma-separated features"
                className={inputCls}
              />
            </div>
          ))}
        </div>
      )}

      {/* Live Preview Banner */}
      <div
        className="relative overflow-hidden rounded-xl p-5 text-center border border-slate-200 dark:border-slate-800"
        style={{ background: cfg.bgColor, color: cfg.textColor }}
      >
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {Array.from({ length: Math.min(8, cfg.bubbleCount) }).map((_, i) => (
            <span
              key={i}
              className="absolute rounded-full"
              style={{
                width: `${24 + (i % 4) * 14}px`,
                height: `${24 + (i % 4) * 14}px`,
                left: `${10 + i * 11}%`,
                top: `${15 + ((i * 29) % 60)}%`,
                background: cfg.bubbleColors[i % cfg.bubbleColors.length],
                opacity: cfg.opacity,
              }}
            />
          ))}
        </div>
        <div className="relative z-10">
          <div className="text-sm font-bold">{cfg.heading}</div>
          <div className="text-xs opacity-80 mt-0.5">{cfg.subtitle}</div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. Lottie / dotLottie Block Editor
 * ==========================================================================*/
export const LottieBlockEditor: React.FC<{
  value?: Partial<LottieBlockConfig>;
  onChange: (next: LottieBlockConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeLottieBlockConfig(value);
  const patch = (p: Partial<LottieBlockConfig>) => onChange({ ...cfg, ...p });

  return (
    <div className={cardCls} data-testid="editor-lottie">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          Lottie / dotLottie Animation Player
        </span>
        <span className="text-[10px] font-mono text-slate-500">Offline + dotlottie-web compatible</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <label className={labelCls}>
          Source Mode
          <select
            value={cfg.sourceMode}
            onChange={(e) => patch({ sourceMode: e.target.value as LottieBlockConfig['sourceMode'] })}
            className={`${inputCls} mt-1`}
          >
            <option value="preset">Built-in Offline Preset</option>
            <option value="url">.lottie / .json URL</option>
            <option value="json">Inline Lottie JSON</option>
          </select>
        </label>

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
            checked={cfg.showControls}
            onChange={(e) => patch({ showControls: e.target.checked })}
          />
          Show Playback Controls
        </label>
      </div>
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
  onChange: (next: AnnouncementBarConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeAnnouncementBarConfig(value);
  const patch = (p: Partial<AnnouncementBarConfig>) => onChange({ ...cfg, ...p });

  return (
    <div className={cardCls} data-testid="editor-announcement-bar">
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
            className={`${inputCls} mt-1`}
          />
        </label>
        <label className={`${labelCls} sm:col-span-2`}>
          CTA URL
          <input
            value={cfg.ctaUrl || ''}
            onChange={(e) => patch({ ctaUrl: e.target.value })}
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
          <span className="underline font-semibold">{cfg.ctaLabel} →</span>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 8. Countdown Block Editor
 * ==========================================================================*/
export const CountdownBlockEditor: React.FC<{
  value?: Partial<CountdownBlockConfig>;
  onChange: (next: CountdownBlockConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeCountdownBlockConfig(value);
  const patch = (p: Partial<CountdownBlockConfig>) => onChange({ ...cfg, ...p });

  const dtLocal = (() => {
    const d = new Date(cfg.targetIso);
    if (Number.isNaN(d.getTime())) return '';
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  })();

  return (
    <div className={cardCls} data-testid="editor-countdown">
      <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
        Live Countdown Timer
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
          Target Date & Time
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
            <option value="flip-cards">Flip Cards</option>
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
          placeholder="Optional CTA URL"
          className={`${inputCls} font-mono`}
        />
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
      <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
        <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
        Interactive Before / After Image Compare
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
  onChange: (next: CardStackConfig) => void;
}> = ({ value, media, onChange }) => {
  const cfg = normalizeCardStackConfig(value);
  const [pickerCardId, setPickerCardId] = useState<string | null>(null);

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
          badge: 'Story',
          icon: 'layers',
          ctaLabel: 'Read more',
          ctaUrl: '#story',
        },
      ],
    });

  return (
    <div className={cardCls} data-testid="editor-card-stack">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-blue-600" />
          Card Stack & Mouse-Wheel Post Roller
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
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  value={card.title}
                  onChange={(e) => updateCard(card.id, { title: e.target.value })}
                  placeholder="Card title"
                  className={`${inputCls} sm:col-span-4`}
                />
                <input
                  value={card.badge || ''}
                  onChange={(e) => updateCard(card.id, { badge: e.target.value })}
                  placeholder="Badge"
                  className={`${inputCls} sm:col-span-2`}
                />
                <input
                  value={card.ctaLabel || ''}
                  onChange={(e) => updateCard(card.id, { ctaLabel: e.target.value })}
                  placeholder="CTA label"
                  className={`${inputCls} sm:col-span-2`}
                />
                <input
                  value={card.ctaUrl || ''}
                  onChange={(e) => updateCard(card.id, { ctaUrl: e.target.value })}
                  placeholder="#url"
                  className={`${inputCls} sm:col-span-2 font-mono`}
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
