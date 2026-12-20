import React, { useState } from 'react';
import { ChevronDown, Menu as MenuIcon, Plus, Smartphone, Monitor, Trash2, X } from 'lucide-react';
import type {
  MainMenuBlockConfig,
  MainMenuDesktopMode,
  MainMenuIndicatorStyle,
  MainMenuItemConfig,
  MainMenuMobileAccordionMode,
  MainMenuMobileDrawerSide,
  MainMenuSubLink,
  MainMenuSurfaceStyle,
  MenuCollection,
} from '../types/cms';
import {
  buildMenuItemsFromCmsMenu,
  normalizeMainMenuBlock,
  stripMacShortcuts,
} from '../utils/mainMenuBlock';

interface MainMenuBlockEditorProps {
  value?: Partial<MainMenuBlockConfig>;
  menus?: MenuCollection[];
  onChange: (next: MainMenuBlockConfig) => void;
  titleLabel?: string;
}

export const MainMenuBlockEditor: React.FC<MainMenuBlockEditorProps> = ({
  value,
  menus = [],
  onChange,
  titleLabel,
}) => {
  const cfg = normalizeMainMenuBlock(value);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [openDesktopIdx, setOpenDesktopIdx] = useState<number | null>(0);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [openMobileAcc, setOpenMobileAcc] = useState<number[]>([0]);
  const [editingIdx, setEditingIdx] = useState<number>(0);

  const patch = (partial: Partial<MainMenuBlockConfig>) =>
    onChange(normalizeMainMenuBlock({ ...cfg, ...partial }));

  const effectiveItems: MainMenuItemConfig[] = (() => {
    if (cfg.syncFromCmsMenu && menus.length > 0) {
      const m =
        (cfg.cmsMenuId ? menus.find((x) => x.id === cfg.cmsMenuId) : undefined) ||
        menus.find((x) => x.position === 'header') ||
        menus[0];
      if (m && m.items.length > 0) {
        return buildMenuItemsFromCmsMenu(
          m,
          '',
          cfg.desktopMode === 'dropdown-panels' ? 'dropdown' : 'viewport-panel'
        );
      }
    }
    return cfg.items;
  })();

  const updateItem = (idx: number, partial: Partial<MainMenuItemConfig>) => {
    const next = cfg.items.map((it, i) => (i === idx ? { ...it, ...partial } : it));
    patch({ items: next });
  };

  const addItem = () => {
    const nextItem: MainMenuItemConfig = {
      id: `mm-${Date.now().toString(36)}`,
      label: `Section ${cfg.items.length + 1}`,
      href: '#section',
      kind: cfg.desktopMode === 'dropdown-panels' ? 'dropdown' : 'viewport-panel',
      columns: 1,
      children: [
        {
          id: `mm-sub-${Date.now().toString(36)}`,
          label: 'Overview',
          href: '#overview',
          description: 'Explore details',
        },
      ],
    };
    patch({ items: [...cfg.items, nextItem] });
    setEditingIdx(cfg.items.length);
  };

  const removeItem = (idx: number) => {
    if (cfg.items.length <= 1) return;
    const next = cfg.items.filter((_, i) => i !== idx);
    patch({ items: next });
    setEditingIdx(Math.max(0, idx - 1));
  };

  const addSubLink = (itemIdx: number) => {
    const target = cfg.items[itemIdx];
    if (!target) return;
    const sub: MainMenuSubLink = {
      id: `mm-c-${Date.now().toString(36)}`,
      label: 'New Link',
      href: '#link',
      description: 'Short description',
    };
    updateItem(itemIdx, { children: [...(target.children || []), sub] });
  };

  const updateSubLink = (itemIdx: number, subIdx: number, partial: Partial<MainMenuSubLink>) => {
    const target = cfg.items[itemIdx];
    if (!target) return;
    const nextChildren = (target.children || []).map((c, ci) =>
      ci === subIdx ? { ...c, ...partial } : c
    );
    updateItem(itemIdx, { children: nextChildren });
  };

  const removeSubLink = (itemIdx: number, subIdx: number) => {
    const target = cfg.items[itemIdx];
    if (!target) return;
    updateItem(itemIdx, {
      children: (target.children || []).filter((_, ci) => ci !== subIdx),
    });
  };

  const toggleMobileAcc = (idx: number) => {
    if (cfg.mobileAccordionMode === 'single') {
      setOpenMobileAcc((prev) => (prev.includes(idx) ? [] : [idx]));
    } else {
      setOpenMobileAcc((prev) =>
        prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
      );
    }
  };

  const editingItem = cfg.items[editingIdx] || cfg.items[0];
  const isDarkSurface = cfg.surface === 'dark';

  return (
    <div className="space-y-3 text-xs">
      {titleLabel && (
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-800 dark:text-slate-100">{titleLabel}</span>
          <span className="text-[11px] text-slate-500">Radix Navigation / Dropdown + Reka Mobile Drawer</span>
        </div>
      )}

      {/* Interactive Live Preview (Desktop + Mobile Drawer Switcher) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-950/60 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-500">
            Interactive Preview (No Mac shortcuts emitted)
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => {
                setPreviewViewport('desktop');
                setMobileDrawerOpen(false);
              }}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                previewViewport === 'desktop'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Monitor className="w-3 h-3" /> Desktop
            </button>
            <button
              type="button"
              onClick={() => setPreviewViewport('mobile')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                previewViewport === 'mobile'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Smartphone className="w-3 h-3" /> Mobile Drawer
            </button>
          </div>
        </div>

        <div
          className={`relative rounded-xl border transition-all ${
            previewViewport === 'mobile' ? 'max-w-[360px] mx-auto' : 'w-full'
          }`}
          style={{
            backgroundColor: isDarkSurface ? '#0b1120' : cfg.bgColor,
            color: isDarkSurface ? '#f8fafc' : cfg.textColor,
            borderRadius: `${cfg.borderRadiusPx}px`,
            borderColor: 'rgba(148,163,184,0.32)',
          }}
        >
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            {cfg.showBrand && (
              <span className="font-bold text-sm tracking-tight truncate">
                {stripMacShortcuts(cfg.brandLabel || 'Site')}
              </span>
            )}

            {previewViewport === 'desktop' ? (
              <div className="flex items-center gap-1 flex-wrap">
                {effectiveItems.map((it, idx) => {
                  const hasCh = Array.isArray(it.children) && it.children.length > 0;
                  const isOpen = openDesktopIdx === idx;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => setOpenDesktopIdx(isOpen ? null : idx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors"
                      style={
                        isOpen
                          ? { backgroundColor: `${cfg.accentColor}22`, color: cfg.accentColor }
                          : undefined
                      }
                    >
                      <span>{stripMacShortcuts(it.label)}</span>
                      {hasCh && (
                        <ChevronDown
                          className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setMobileDrawerOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-400/30 cursor-pointer"
              >
                {mobileDrawerOpen ? <X className="w-4 h-4" /> : <MenuIcon className="w-4 h-4" />}
                <span>{mobileDrawerOpen ? 'Close' : 'Menu'}</span>
              </button>
            )}

            {previewViewport === 'desktop' && cfg.ctaLabel && (
              <span
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white shrink-0"
                style={{ backgroundColor: cfg.accentColor }}
              >
                {stripMacShortcuts(cfg.ctaLabel)}
              </span>
            )}
          </div>

          {/* Desktop Open Panel Preview */}
          {previewViewport === 'desktop' &&
            openDesktopIdx !== null &&
            effectiveItems[openDesktopIdx]?.children &&
            (effectiveItems[openDesktopIdx].children?.length || 0) > 0 && (
              <div className="border-t border-slate-400/20 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                {effectiveItems[openDesktopIdx].featuredTitle && (
                  <div
                    className="p-2.5 rounded-lg border"
                    style={{
                      backgroundColor: `${cfg.accentColor}18`,
                      borderColor: `${cfg.accentColor}40`,
                    }}
                  >
                    <div className="font-bold">{effectiveItems[openDesktopIdx].featuredTitle}</div>
                    <div className="opacity-75 mt-1">
                      {effectiveItems[openDesktopIdx].featuredDescription}
                    </div>
                  </div>
                )}
                <div className="space-y-1">
                  {(effectiveItems[openDesktopIdx].children || []).map((ch) => (
                    <div
                      key={ch.id}
                      className="p-1.5 rounded-md hover:bg-slate-500/10 flex flex-col"
                    >
                      {ch.groupHeading && (
                        <span className="text-[9px] uppercase tracking-wider opacity-55 mb-0.5">
                          {ch.groupHeading}
                        </span>
                      )}
                      <span className="font-semibold flex items-center gap-1.5">
                        {stripMacShortcuts(ch.label)}
                        {ch.badge && (
                          <span
                            className="px-1.5 py-0.5 rounded-full text-[9px]"
                            style={{ backgroundColor: `${cfg.accentColor}22`, color: cfg.accentColor }}
                          >
                            {ch.badge}
                          </span>
                        )}
                      </span>
                      {ch.description && <span className="opacity-70 text-[10px]">{ch.description}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Mobile Drawer Accordion Preview */}
          {previewViewport === 'mobile' && mobileDrawerOpen && (
            <div className="border-t border-slate-400/25 p-3 space-y-1.5">
              {effectiveItems.map((it, idx) => {
                const hasCh = Array.isArray(it.children) && it.children.length > 0;
                const open = openMobileAcc.includes(idx);
                return (
                  <div key={it.id} className="rounded-lg border border-slate-400/20 px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => hasCh && toggleMobileAcc(idx)}
                      className="w-full flex items-center justify-between font-semibold cursor-pointer"
                    >
                      <span>{stripMacShortcuts(it.label)}</span>
                      {hasCh && (
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
                        />
                      )}
                    </button>
                    {hasCh && open && (
                      <div className="mt-1.5 pl-2.5 border-l-2 space-y-1" style={{ borderColor: cfg.accentColor }}>
                        {(it.children || []).map((ch) => (
                          <div key={ch.id} className="text-[11px] opacity-85">
                            {stripMacShortcuts(ch.label)}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Global Menu Style & Behavior Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60">
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Desktop Engine</span>
          <select
            value={cfg.desktopMode}
            onChange={(e) => patch({ desktopMode: e.target.value as MainMenuDesktopMode })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="hybrid">Hybrid (Viewport + Dropdown)</option>
            <option value="navigation-viewport">Radix Navigation Viewport</option>
            <option value="dropdown-panels">Radix Dropdown Panels</option>
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Surface Style</span>
          <select
            value={cfg.surface}
            onChange={(e) => patch({ surface: e.target.value as MainMenuSurfaceStyle })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="glass">Frosted Glass</option>
            <option value="solid">Solid Card</option>
            <option value="dark">Obsidian Dark</option>
            <option value="bordered">Outlined Border</option>
            <option value="minimal">Minimal Bottom Rule</option>
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Active Indicator</span>
          <select
            value={cfg.indicatorStyle}
            onChange={(e) => patch({ indicatorStyle: e.target.value as MainMenuIndicatorStyle })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="caret">Radix Caret Pointer</option>
            <option value="pill">Accent Pill</option>
            <option value="underline">Underline Bar</option>
            <option value="none">None</option>
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Mobile Drawer Side</span>
          <select
            value={cfg.mobileDrawerSide}
            onChange={(e) => patch({ mobileDrawerSide: e.target.value as MainMenuMobileDrawerSide })}
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="right">Slide from Right</option>
            <option value="left">Slide from Left</option>
            <option value="top">Drop from Top</option>
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Mobile Accordion</span>
          <select
            value={cfg.mobileAccordionMode}
            onChange={(e) =>
              patch({ mobileAccordionMode: e.target.value as MainMenuMobileAccordionMode })
            }
            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="single">Single Open Group</option>
            <option value="multiple">Multiple Open Groups</option>
          </select>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Mobile Breakpoint ({cfg.mobileBreakpointPx}px)</span>
          <input
            type="range"
            min={540}
            max={1120}
            step={20}
            value={cfg.mobileBreakpointPx}
            onChange={(e) => patch({ mobileBreakpointPx: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Accent Color</span>
          <input
            type="color"
            value={cfg.accentColor}
            onChange={(e) => patch({ accentColor: e.target.value })}
            className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Radius ({cfg.borderRadiusPx}px)</span>
          <input
            type="range"
            min={0}
            max={28}
            value={cfg.borderRadiusPx}
            onChange={(e) => patch({ borderRadiusPx: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
      </div>

      {/* Brand, CTA & CMS Menu Sync */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          type="text"
          value={cfg.brandLabel}
          onChange={(e) => patch({ brandLabel: stripMacShortcuts(e.target.value) })}
          placeholder="Brand label"
          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
        <input
          type="text"
          value={cfg.ctaLabel || ''}
          onChange={(e) => patch({ ctaLabel: stripMacShortcuts(e.target.value) })}
          placeholder="Optional CTA label"
          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
        <input
          type="text"
          value={cfg.ctaHref || ''}
          onChange={(e) => patch({ ctaHref: e.target.value })}
          placeholder="CTA URL (e.g. contact.html)"
          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.syncFromCmsMenu}
              onChange={(e) => patch({ syncFromCmsMenu: e.target.checked })}
            />
            <span>Sync CMS Menu</span>
          </label>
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
              checked={cfg.sticky}
              onChange={(e) => patch({ sticky: e.target.checked })}
            />
            <span>Sticky</span>
          </label>
        </div>
      </div>

      {cfg.syncFromCmsMenu && menus.length > 0 && (
        <div className="p-2 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 flex items-center justify-between gap-2">
          <span className="text-[11px] text-blue-800 dark:text-blue-200">
            Live-synced with your CMS Menu items (edit items in Site Structure → Menus or uncheck Sync for custom items).
          </span>
          <select
            value={cfg.cmsMenuId || menus.find((m) => m.position === 'header')?.id || menus[0].id}
            onChange={(e) => patch({ cmsMenuId: e.target.value })}
            className="px-2 py-1 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 text-[11px]"
          >
            {menus.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.position})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Custom Items Editor (when not synced) */}
      {!cfg.syncFromCmsMenu && (
        <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {cfg.items.map((it, idx) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setEditingIdx(idx)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    editingIdx === idx
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {it.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer shrink-0"
            >
              <Plus className="w-3 h-3" /> Add Top Item
            </button>
          </div>

          {editingItem && (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={editingItem.label}
                  onChange={(e) =>
                    updateItem(editingIdx, { label: stripMacShortcuts(e.target.value) })
                  }
                  placeholder="Item label"
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
                <input
                  type="text"
                  value={editingItem.href}
                  onChange={(e) => updateItem(editingIdx, { href: e.target.value })}
                  placeholder="Link URL"
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
                <select
                  value={editingItem.kind}
                  onChange={(e) =>
                    updateItem(editingIdx, {
                      kind: e.target.value as 'link' | 'viewport-panel' | 'dropdown',
                    })
                  }
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  <option value="viewport-panel">Radix Viewport Panel</option>
                  <option value="dropdown">Radix Dropdown Menu</option>
                  <option value="link">Direct Link</option>
                </select>
                <button
                  type="button"
                  onClick={() => removeItem(editingIdx)}
                  disabled={cfg.items.length <= 1}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded border border-rose-200 dark:border-rose-900 text-rose-600 disabled:opacity-40 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Remove Item
                </button>
              </div>

              {editingItem.kind !== 'link' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500">
                      Sub-Menu Links ({(editingItem.children || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() => addSubLink(editingIdx)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-[11px] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Sub-Link
                    </button>
                  </div>
                  {(editingItem.children || []).map((ch, cIdx) => (
                    <div
                      key={ch.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center p-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    >
                      <input
                        type="text"
                        value={ch.label}
                        onChange={(e) =>
                          updateSubLink(editingIdx, cIdx, {
                            label: stripMacShortcuts(e.target.value),
                          })
                        }
                        placeholder="Label"
                        className="sm:col-span-3 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        value={ch.href}
                        onChange={(e) => updateSubLink(editingIdx, cIdx, { href: e.target.value })}
                        placeholder="URL"
                        className="sm:col-span-3 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        value={ch.description || ''}
                        onChange={(e) =>
                          updateSubLink(editingIdx, cIdx, {
                            description: stripMacShortcuts(e.target.value),
                          })
                        }
                        placeholder="Description"
                        className="sm:col-span-3 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        value={ch.groupHeading || ''}
                        onChange={(e) =>
                          updateSubLink(editingIdx, cIdx, {
                            groupHeading: stripMacShortcuts(e.target.value),
                          })
                        }
                        placeholder="Group"
                        className="sm:col-span-2 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => removeSubLink(editingIdx, cIdx)}
                        className="sm:col-span-1 p-1 text-rose-500 hover:text-rose-700 cursor-pointer flex justify-center"
                        aria-label="Remove sub-link"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
