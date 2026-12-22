import React, { useMemo, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ChevronDown,
  Layers,
  Menu as MenuIcon,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CategoryItem,
  MainMenuBlockConfig,
  MainMenuDesktopMode,
  MainMenuIndicatorStyle,
  MainMenuItemConfig,
  MainMenuMobileAccordionMode,
  MainMenuMobileDrawerSide,
  MainMenuSlotPosition,
  MainMenuSubLink,
  MainMenuSurfaceStyle,
  MainMenuThemeMode,
  MenuCollection,
  PageEntry,
  PostEntry,
  SiteSettings,
} from '../types/cms';
import {
  MAIN_MENU_SURFACE_STYLES,
  analyzeCmsStructureForMenu,
  normalizeMainMenuBlock,
  stripMacShortcuts,
} from '../utils/mainMenuBlock';

interface MainMenuBlockEditorProps {
  value?: Partial<MainMenuBlockConfig>;
  menus?: MenuCollection[];
  pages?: PageEntry[];
  posts?: PostEntry[];
  categories?: CategoryItem[];
  siteSettings?: Partial<SiteSettings>;
  onChange: (next: MainMenuBlockConfig) => void;
  titleLabel?: string;
}

function getPreviewBarStyles(
  cfg: MainMenuBlockConfig,
  isDarkPreview: boolean
): React.CSSProperties {
  const effectiveDark =
    cfg.surface === 'dark' ||
    cfg.themeMode === 'dark' ||
    (cfg.themeMode !== 'light' && isDarkPreview);
  const bg = effectiveDark ? cfg.darkBgColor || '#0f172a' : cfg.bgColor || '#ffffff';
  const ink = effectiveDark ? cfg.darkTextColor || '#f8fafc' : cfg.textColor || '#0f172a';
  const borderCol = effectiveDark ? 'rgba(148,163,184,0.24)' : 'rgba(148,163,184,0.32)';

  const base: React.CSSProperties = {
    color: ink,
    borderRadius: `${cfg.borderRadiusPx}px`,
    transition: 'all 180ms ease',
  };

  switch (cfg.surface) {
    case 'glass':
      return {
        ...base,
        backgroundColor: effectiveDark ? 'rgba(15,23,42,0.74)' : 'rgba(255,255,255,0.78)',
        backdropFilter: 'blur(16px)',
        border: `1px solid ${borderCol}`,
        boxShadow: '0 12px 30px -18px rgba(15,23,42,0.3)',
      };
    case 'dark':
      return {
        ...base,
        backgroundColor: cfg.darkBgColor || '#0b1120',
        color: cfg.darkTextColor || '#f8fafc',
        border: '1px solid rgba(148,163,184,0.22)',
        boxShadow: '0 14px 36px -18px rgba(2,6,23,0.55)',
      };
    case 'bordered':
      return {
        ...base,
        backgroundColor: effectiveDark ? 'rgba(15,23,42,0.35)' : 'rgba(255,255,255,0.4)',
        border: `1.5px solid ${cfg.accentColor}77`,
      };
    case 'minimal':
      return {
        ...base,
        backgroundColor: 'transparent',
        borderRadius: 0,
        borderBottom: `1px solid ${borderCol}`,
      };
    case 'floating-pill':
      return {
        ...base,
        backgroundColor: effectiveDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.94)',
        border: `1px solid ${borderCol}`,
        borderRadius: '999px',
        boxShadow: '0 16px 38px -16px rgba(15,23,42,0.36)',
      };
    case 'gradient-aurora':
      return {
        ...base,
        backgroundImage: effectiveDark
          ? `linear-gradient(125deg, ${cfg.accentColor}38, ${bg} 52%, ${cfg.accentColor}26)`
          : `linear-gradient(125deg, ${cfg.accentColor}22, ${bg} 52%, ${cfg.accentColor}16)`,
        border: `1px solid ${cfg.accentColor}44`,
        boxShadow: `0 14px 34px -20px ${cfg.accentColor}66`,
      };
    case 'elevated-card':
      return {
        ...base,
        backgroundColor: bg,
        border: `1px solid ${borderCol}`,
        boxShadow: '0 22px 44px -18px rgba(15,23,42,0.34), 0 4px 12px -4px rgba(15,23,42,0.12)',
      };
    case 'editorial-rule':
      return {
        ...base,
        backgroundColor: bg,
        borderRadius: 0,
        borderTop: `2px solid ${ink}`,
        borderBottom: `1px solid ${borderCol}`,
      };
    case 'frosted-dock':
      return {
        ...base,
        backgroundColor: effectiveDark ? 'rgba(15,23,42,0.68)' : 'rgba(248,250,252,0.78)',
        backdropFilter: 'blur(20px)',
        border: effectiveDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(255,255,255,0.65)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 16px 36px -18px rgba(15,23,42,0.35)',
      };
    case 'accent-bar':
      return {
        ...base,
        backgroundColor: bg,
        border: `1px solid ${borderCol}`,
        borderTop: `3px solid ${cfg.accentColor}`,
        boxShadow: '0 12px 28px -18px rgba(15,23,42,0.24)',
      };
    case 'translucent-ribbon':
      return {
        ...base,
        backgroundColor: effectiveDark ? 'rgba(2,6,23,0.58)' : 'rgba(241,245,249,0.64)',
        backdropFilter: 'blur(12px)',
        borderRadius: 0,
        borderBottom: `1px solid ${borderCol}`,
      };
    case 'solid':
    default:
      return {
        ...base,
        backgroundColor: bg,
        border: `1px solid ${borderCol}`,
        boxShadow: '0 10px 26px -18px rgba(15,23,42,0.22)',
      };
  }
}

export const MainMenuBlockEditor: React.FC<MainMenuBlockEditorProps> = ({
  value,
  menus = [],
  pages = [],
  posts = [],
  categories = [],
  siteSettings,
  onChange,
  titleLabel,
}) => {
  const cfg = useMemo(() => normalizeMainMenuBlock(value), [value]);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>('light');
  const [openDesktopIdx, setOpenDesktopIdx] = useState<number | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [openMobileAcc, setOpenMobileAcc] = useState<number[]>([0]);
  const [editingIdx, setEditingIdx] = useState<number>(0);

  const patch = (partial: Partial<MainMenuBlockConfig>) =>
    onChange(normalizeMainMenuBlock({ ...cfg, ...partial }));

  const structureAnalysis = useMemo(
    () =>
      analyzeCmsStructureForMenu({
        menus,
        pages,
        posts,
        categories,
        siteSettings,
        cmsMenuId: cfg.cmsMenuId,
        relativePrefix: '',
        defaultKind: cfg.desktopMode === 'dropdown-panels' ? 'dropdown' : 'viewport-panel',
      }),
    [menus, pages, posts, categories, siteSettings, cfg.cmsMenuId, cfg.desktopMode]
  );

  const effectiveItems: MainMenuItemConfig[] =
    cfg.syncFromCmsMenu && structureAnalysis.items.length > 0
      ? structureAnalysis.items
      : cfg.items;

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

  const importAnalyzedStructureToCustom = () => {
    if (structureAnalysis.items.length === 0) return;
    patch({
      syncFromCmsMenu: false,
      items: structureAnalysis.items,
      brandLabel: cfg.brandLabel || siteSettings?.siteName || 'Verselio',
    });
    setEditingIdx(0);
  };

  const editingItem = cfg.items[editingIdx] || cfg.items[0];
  const isDarkPreview = previewTheme === 'dark';
  const effectiveDarkSurface =
    cfg.surface === 'dark' ||
    cfg.themeMode === 'dark' ||
    (cfg.themeMode !== 'light' && isDarkPreview);
  const previewBarStyle = getPreviewBarStyles(cfg, isDarkPreview);
  const panelBg = effectiveDarkSurface ? cfg.darkBgColor || '#0f172a' : cfg.bgColor || '#ffffff';
  const panelInk = effectiveDarkSurface ? cfg.darkTextColor || '#f8fafc' : cfg.textColor || '#0f172a';

  const brandPos = cfg.brandPosition || 'left';
  const menuPos = cfg.menuPosition || 'center';

  const brandNode = cfg.showBrand ? (
    <span className="font-bold text-sm tracking-tight truncate shrink-0">
      {stripMacShortcuts(cfg.brandLabel || siteSettings?.siteName || 'Site')}
    </span>
  ) : null;

  const menuListNode =
    previewViewport === 'desktop' ? (
      <div className="flex items-center gap-1 flex-wrap">
        {effectiveItems.map((it, idx) => {
          const hasCh = Array.isArray(it.children) && it.children.length > 0;
          const isOpen = openDesktopIdx === idx;
          let activeStyle: React.CSSProperties | undefined;
          if (isOpen) {
            if (cfg.indicatorStyle === 'pill') {
              activeStyle = { backgroundColor: cfg.accentColor, color: '#ffffff' };
            } else if (cfg.indicatorStyle === 'underline') {
              activeStyle = {
                color: cfg.accentColor,
                boxShadow: `inset 0 -2px 0 ${cfg.accentColor}`,
                borderRadius: '4px 4px 0 0',
              };
            } else {
              activeStyle = { backgroundColor: `${cfg.accentColor}22`, color: cfg.accentColor };
            }
          }
          return (
            <button
              key={it.id}
              type="button"
              onClick={() => setOpenDesktopIdx(isOpen ? null : idx)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors text-[12px]"
              style={activeStyle}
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
    ) : null;

  const actionsNode = (
    <div className="flex items-center gap-1.5 shrink-0">
      {previewViewport === 'desktop' && siteSettings?.searchEnabled !== false && (
        <span
          className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] opacity-75 border"
          style={{ borderColor: effectiveDarkSurface ? 'rgba(148,163,184,0.3)' : 'rgba(148,163,184,0.38)' }}
        >
          <Search className="w-3 h-3" /> Search
        </span>
      )}
      {previewViewport === 'desktop' && cfg.ctaLabel && (
        <span
          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white shrink-0"
          style={{ backgroundColor: cfg.accentColor }}
        >
          {stripMacShortcuts(cfg.ctaLabel)}
        </span>
      )}
      {previewViewport === 'mobile' && (
        <button
          type="button"
          onClick={() => setMobileDrawerOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-400/35 cursor-pointer text-[11px] font-medium"
        >
          {mobileDrawerOpen ? <X className="w-3.5 h-3.5" /> : <MenuIcon className="w-3.5 h-3.5" />}
          <span>{mobileDrawerOpen ? 'Close' : 'Menu'}</span>
        </button>
      )}
    </div>
  );

  const leftSlotNodes: React.ReactNode[] = [];
  const centerSlotNodes: React.ReactNode[] = [];
  const rightSlotNodes: React.ReactNode[] = [];

  const placeNode = (pos: MainMenuSlotPosition, node: React.ReactNode) => {
    if (!node) return;
    if (pos === 'left') leftSlotNodes.push(node);
    else if (pos === 'center') centerSlotNodes.push(node);
    else rightSlotNodes.push(node);
  };

  placeNode(brandPos, brandNode);
  placeNode(menuPos, menuListNode);
  if (
    (brandPos === 'right' && menuPos === 'right') ||
    (brandPos === 'right' && menuPos === 'center') ||
    (brandPos === 'center' && menuPos === 'right')
  ) {
    leftSlotNodes.unshift(actionsNode);
  } else {
    rightSlotNodes.push(actionsNode);
  }

  return (
    <div className="space-y-3.5 text-xs" data-testid="main-menu-block-editor">
      {titleLabel && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-slate-800 dark:text-slate-100">{titleLabel}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Radix Navigation / Dropdown + Reka Mobile Drawer · 12 Styles · Light &amp; Dark Adaptive
          </span>
        </div>
      )}

      {/* Realtime Interactive Preview Stage (Desktop/Mobile + Light/Dark Theme Switcher) */}
      <div
        data-testid="main-menu-realtime-preview"
        className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
      >
        <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              Realtime Preview
            </span>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
              Title: {brandPos} · Menu: {menuPos} · Style: {cfg.surface}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Light / Dark Canvas Switcher */}
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
              <button
                type="button"
                data-testid="menu-preview-theme-light"
                onClick={() => setPreviewTheme('light')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                  previewTheme === 'light'
                    ? 'bg-amber-500 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sun className="w-3 h-3" /> Light
              </button>
              <button
                type="button"
                data-testid="menu-preview-theme-dark"
                onClick={() => setPreviewTheme('dark')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                  previewTheme === 'dark'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Moon className="w-3 h-3" /> Dark
              </button>
            </div>

            {/* Desktop / Mobile Switcher */}
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
              <button
                type="button"
                data-testid="menu-preview-vp-desktop"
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
                data-testid="menu-preview-vp-mobile"
                onClick={() => {
                  setPreviewViewport('mobile');
                  setMobileDrawerOpen(true);
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                  previewViewport === 'mobile'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Smartphone className="w-3 h-3" /> Mobile
              </button>
            </div>
          </div>
        </div>

        {/* Simulated Site Canvas Background */}
        <div
          data-preview-theme={previewTheme}
          className={`p-4 sm:p-5 transition-colors ${
            isDarkPreview
              ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100'
              : 'bg-gradient-to-br from-slate-100 via-white to-sky-50 text-slate-900'
          }`}
        >
          <div className={previewViewport === 'mobile' ? 'max-w-[360px] mx-auto' : 'w-full'}>
            {/* Header Bar */}
            <div style={previewBarStyle} data-testid="menu-preview-bar">
              {previewViewport === 'desktop' ? (
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 py-2.5">
                  <div className="flex items-center justify-start gap-3 min-w-0">
                    {leftSlotNodes.map((n, i) => (
                      <React.Fragment key={`l-${i}`}>{n}</React.Fragment>
                    ))}
                  </div>
                  <div className="flex items-center justify-center gap-3 min-w-0">
                    {centerSlotNodes.map((n, i) => (
                      <React.Fragment key={`c-${i}`}>{n}</React.Fragment>
                    ))}
                  </div>
                  <div className="flex items-center justify-end gap-3 min-w-0">
                    {rightSlotNodes.map((n, i) => (
                      <React.Fragment key={`r-${i}`}>{n}</React.Fragment>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  {brandNode || <span className="font-bold text-xs">Navigation</span>}
                  {actionsNode}
                </div>
              )}
            </div>

            {/* Desktop Open Dropdown / Viewport Panel Preview */}
            {previewViewport === 'desktop' &&
              openDesktopIdx !== null &&
              effectiveItems[openDesktopIdx]?.children &&
              (effectiveItems[openDesktopIdx].children?.length || 0) > 0 && (
                <div
                  className="mt-2 rounded-xl border p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] shadow-xl"
                  style={{
                    backgroundColor: panelBg,
                    color: panelInk,
                    borderColor: effectiveDarkSurface
                      ? 'rgba(148,163,184,0.24)'
                      : 'rgba(148,163,184,0.32)',
                    borderRadius: `${cfg.borderRadiusPx}px`,
                  }}
                >
                  {effectiveItems[openDesktopIdx].featuredTitle && (
                    <div
                      className="p-3 rounded-lg border"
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
                        className="p-2 rounded-lg hover:bg-slate-500/10 flex flex-col"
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
              <div
                className="mt-2 rounded-xl border p-3 space-y-1.5 shadow-xl"
                style={{
                  backgroundColor: panelBg,
                  color: panelInk,
                  borderColor: effectiveDarkSurface
                    ? 'rgba(148,163,184,0.24)'
                    : 'rgba(148,163,184,0.32)',
                }}
              >
                <div className="flex items-center justify-between pb-2 mb-1 border-b border-slate-400/20">
                  <span className="font-bold text-xs">
                    {stripMacShortcuts(cfg.brandLabel || siteSettings?.siteName || 'Navigation')}
                  </span>
                  <span className="text-[10px] font-mono opacity-65">
                    Drawer: {cfg.mobileDrawerSide}
                  </span>
                </div>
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
                        <div
                          className="mt-1.5 pl-2.5 border-l-2 space-y-1"
                          style={{ borderColor: cfg.accentColor }}
                        >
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

            {/* Subtle Simulated Hero Skeleton underneath so glass/translucent styles show depth */}
            <div className="mt-4 px-2 flex items-center justify-between opacity-45 pointer-events-none select-none">
              <div className="space-y-1.5">
                <div className="h-2.5 w-36 rounded bg-current opacity-30" />
                <div className="h-2 w-56 rounded bg-current opacity-20" />
              </div>
              <div className="h-6 w-20 rounded-md bg-current opacity-20" />
            </div>
          </div>
        </div>
      </div>

      {/* Independent Positions: CMS Title & Menu Links + Theme Adaptation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60">
        {/* CMS Title Position */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              CMS Title Position
            </span>
            <label className="inline-flex items-center gap-1 text-[10px] text-slate-500 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.showBrand}
                onChange={(e) => patch({ showBrand: e.target.checked })}
              />
              <span>Visible</span>
            </label>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(['left', 'center', 'right'] as MainMenuSlotPosition[]).map((pos) => (
              <button
                key={pos}
                type="button"
                data-testid={`brand-pos-${pos}`}
                disabled={!cfg.showBrand}
                onClick={() => patch({ brandPosition: pos })}
                className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium capitalize cursor-pointer disabled:opacity-40 ${
                  brandPos === pos
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {pos === 'left' ? (
                  <AlignLeft className="w-3 h-3" />
                ) : pos === 'center' ? (
                  <AlignCenter className="w-3 h-3" />
                ) : (
                  <AlignRight className="w-3 h-3" />
                )}
                <span>{pos}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Navigation Menu Position */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            Menu Links Position
          </span>
          <div className="grid grid-cols-3 gap-1">
            {(['left', 'center', 'right'] as MainMenuSlotPosition[]).map((pos) => (
              <button
                key={pos}
                type="button"
                data-testid={`menu-pos-${pos}`}
                onClick={() => patch({ menuPosition: pos })}
                className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium capitalize cursor-pointer ${
                  menuPos === pos
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {pos === 'left' ? (
                  <AlignLeft className="w-3 h-3" />
                ) : pos === 'center' ? (
                  <AlignCenter className="w-3 h-3" />
                ) : (
                  <AlignRight className="w-3 h-3" />
                )}
                <span>{pos}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Theme Mode Adaptation */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            Light / Dark Theme Mode
          </span>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 'light', label: 'Light' },
                { id: 'dark', label: 'Dark' },
              ] as Array<{ id: MainMenuThemeMode; label: string }>
            ).map((tm) => (
              <button
                key={tm.id}
                type="button"
                data-testid={`menu-theme-mode-${tm.id}`}
                onClick={() => {
                  patch({ themeMode: tm.id });
                  if (tm.id === 'light') setPreviewTheme('light');
                  if (tm.id === 'dark') setPreviewTheme('dark');
                }}
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer ${
                  (cfg.themeMode || 'auto') === tm.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {tm.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 12 Visual Surface Styles Grid */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>Menu Surface Styles ({MAIN_MENU_SURFACE_STYLES.length} Styles)</span>
          </span>
          <span className="text-[10px] text-slate-500">
            Click any style to update realtime preview
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {MAIN_MENU_SURFACE_STYLES.map((styleMeta) => {
            const active = cfg.surface === styleMeta.id;
            return (
              <button
                key={styleMeta.id}
                type="button"
                data-testid={`menu-style-${styleMeta.id}`}
                onClick={() => patch({ surface: styleMeta.id })}
                className={`text-left p-2 rounded-lg border transition-all cursor-pointer bg-white dark:bg-slate-900 ${
                  active
                    ? 'border-indigo-600 ring-2 ring-indigo-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    className="w-4 h-4 rounded border border-slate-300 dark:border-slate-600 shrink-0"
                    style={{ background: styleMeta.lightSwatch }}
                    title="Light swatch"
                  />
                  <span
                    className="w-4 h-4 rounded border border-slate-700 shrink-0"
                    style={{ background: styleMeta.darkSwatch }}
                    title="Dark swatch"
                  />
                  <span className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                    {styleMeta.label}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                  {styleMeta.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Menu Style, Theme Colors & Behavior Controls */}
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

        {/* Light & Dark Palette Swatches */}
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Light BG / Text</span>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              aria-label="Light background color"
              value={cfg.bgColor}
              onChange={(e) => patch({ bgColor: e.target.value })}
              className="w-1/2 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
            />
            <input
              type="color"
              aria-label="Light text color"
              value={cfg.textColor}
              onChange={(e) => patch({ textColor: e.target.value })}
              className="w-1/2 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
            />
          </div>
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Dark BG / Text</span>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              aria-label="Dark background color"
              value={cfg.darkBgColor || '#0f172a'}
              onChange={(e) => patch({ darkBgColor: e.target.value })}
              className="w-1/2 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
            />
            <input
              type="color"
              aria-label="Dark text color"
              value={cfg.darkTextColor || '#f8fafc'}
              onChange={(e) => patch({ darkTextColor: e.target.value })}
              className="w-1/2 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
            />
          </div>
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

      {/* Brand, CTA & CMS Structure Sync */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          type="text"
          value={cfg.brandLabel}
          onChange={(e) => patch({ brandLabel: stripMacShortcuts(e.target.value) })}
          placeholder="CMS Title / Brand label"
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
            <span>Sync Structure</span>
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

      {/* Analyzed CMS Structure Info & Sync Banner */}
      <div className="p-2.5 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5 text-[11px] text-blue-900 dark:text-blue-200">
          <div className="font-semibold">
            CMS Structure Analysis · Source: {structureAnalysis.stats.sourceMenuName}
          </div>
          <div className="opacity-85">
            {structureAnalysis.stats.topLevelCount} top items · {structureAnalysis.stats.subLinkCount} sub-links ·{' '}
            {structureAnalysis.stats.publishedPagesCount} published pages · {structureAnalysis.stats.publishedPostsCount} published posts
            {structureAnalysis.stats.filteredHiddenCount > 0
              ? ` · ${structureAnalysis.stats.filteredHiddenCount} hidden filtered`
              : ''}
            {structureAnalysis.stats.autoAttachedHierarchyCount > 0
              ? ` · ${structureAnalysis.stats.autoAttachedHierarchyCount} child pages linked`
              : ''}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {menus.length > 0 && cfg.syncFromCmsMenu && (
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
          )}
          <button
            type="button"
            onClick={importAnalyzedStructureToCustom}
            title="Copy the analyzed CMS menu structure into custom editable items"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 text-[11px] font-medium hover:bg-blue-100/60 dark:hover:bg-blue-900/40 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" /> Customize Structure
          </button>
        </div>
      </div>

      {/* Custom Items Editor (when not live-synced) */}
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
