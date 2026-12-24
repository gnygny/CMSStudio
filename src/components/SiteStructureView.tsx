import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  MapPin,
  Save,
  ArrowUp,
  ArrowDown,
  CornerDownRight,
  CornerUpLeft,
  RefreshCw,
  Search,
  EyeOff,
  Type,
  FolderTree,
  Sparkles,
  Layers,
  GripVertical,
} from 'lucide-react';
import { api } from '../api/client';
import type {
  AuthorItem,
  CmsStateBundle,
  MainMenuBlockConfig,
  MegaMenuMorphConfig,
  MenuItemNode,
} from '../types/cms';
import { slugify } from '../utils/blueprints';
import { IconPicker, InlineIconSvg } from './IconPicker';
import { AnimatedLottieIcon } from './AnimatedLottieIcon';
import { reorderArrayByIndex, reorderSubItemByIndex } from '../utils/dragReorder';
import { InteractionSoundsPanel } from './InteractionSoundsPanel';
import { CustomPointerStudio } from './CustomPointerStudio';
import { PageLoadingSpinnerStudio } from './PageLoadingSpinnerStudio';
import { MainMenuBlockEditor } from './MainMenuBlockEditor';
import { normalizeMainMenuBlock } from '../utils/mainMenuBlock';

interface SiteStructureViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

export const SiteStructureView: React.FC<SiteStructureViewProps> = ({ state, onStateChange }) => {
  const [tab, setTab] = useState<'menus' | 'sounds' | 'pointer' | 'loader' | 'authors' | 'footer' | 'fonts'>('menus');

  // Header Identity & Site Feature quick controls
  const [blogTitleDraft, setBlogTitleDraft] = useState(state.siteSettings.siteName || 'Verselio Studio');
  const [searchEnabledDraft, setSearchEnabledDraft] = useState(state.siteSettings.searchEnabled !== false);
  const [storeHiddenDraft, setStoreHiddenDraft] = useState(Boolean(state.siteSettings.storeHidden));
  const [homepagePostDisplayDraft, setHomepagePostDisplayDraft] = useState<'grid' | 'card-stack-roller'>(
    state.siteSettings.homepagePostDisplay === 'card-stack-roller' ? 'card-stack-roller' : 'grid'
  );
  const [topMenuStyleDraft, setTopMenuStyleDraft] = useState<'classic' | 'radix-reka'>(
    state.siteSettings.topMenuStyle === 'radix-reka' ? 'radix-reka' : 'classic'
  );
  const [topMenuConfigDraft, setTopMenuConfigDraft] = useState<MainMenuBlockConfig>(() =>
    normalizeMainMenuBlock(
      state.siteSettings.topMenuConfig || {
        syncFromCmsMenu: true,
        brandLabel: state.siteSettings.siteName || 'Verselio Studio',
      }
    )
  );
  const [savingSiteBar, setSavingSiteBar] = useState(false);
  const [savingTopMenu, setSavingTopMenu] = useState(false);

  useEffect(() => {
    setBlogTitleDraft(state.siteSettings.siteName || 'Verselio Studio');
    setSearchEnabledDraft(state.siteSettings.searchEnabled !== false);
    setStoreHiddenDraft(Boolean(state.siteSettings.storeHidden));
    setHomepagePostDisplayDraft(
      state.siteSettings.homepagePostDisplay === 'card-stack-roller' ? 'card-stack-roller' : 'grid'
    );
    setTopMenuStyleDraft(
      state.siteSettings.topMenuStyle === 'radix-reka' ? 'radix-reka' : 'classic'
    );
    if (state.siteSettings.topMenuConfig) {
      setTopMenuConfigDraft(normalizeMainMenuBlock(state.siteSettings.topMenuConfig));
    }
  }, [
    state.siteSettings.siteName,
    state.siteSettings.searchEnabled,
    state.siteSettings.storeHidden,
    state.siteSettings.homepagePostDisplay,
    state.siteSettings.topMenuStyle,
    state.siteSettings.topMenuConfig,
  ]);

  // Menu form
  const [selectedMenuId, setSelectedMenuId] = useState(state.menus[0]?.id || '');
  const [menuLabel, setMenuLabel] = useState('');
  const [menuTarget, setMenuTarget] = useState('/index');
  const [menuType, setMenuType] = useState<MenuItemNode['linkType']>('page');
  const [parentItemId, setParentItemId] = useState<string>('');
  const [menuIcon, setMenuIcon] = useState<string>('');
  const [menuDescription, setMenuDescription] = useState<string>('');
  const [menuBadge, setMenuBadge] = useState<string>('');
  const [morphPreviewParentId, setMorphPreviewParentId] = useState<string>('');
  const [dragMenuIdx, setDragMenuIdx] = useState<number | null>(null);
  const [dropMenuIdx, setDropMenuIdx] = useState<number | null>(null);
  const [dragSubItem, setDragSubItem] = useState<{ parentId: string; idx: number } | null>(null);
  const [dropSubItem, setDropSubItem] = useState<{ parentId: string; idx: number } | null>(null);

  // Author form
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [authorBio, setAuthorBio] = useState('');

  // Globals/Footer local draft
  const [globalsDraft, setGlobalsDraft] = useState(state.globals);
  const [fontsDraft, setFontsDraft] = useState(state.fonts);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const activeMenu = state.menus.find((m) => m.id === selectedMenuId) || state.menus[0];

  const notify = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2800);
  };

  const saveHeaderIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSiteBar(true);
    try {
      const nextTitle = blogTitleDraft.trim() || 'Verselio Studio';
      const res = await api.saveCollection('siteSettings', {
        ...state.siteSettings,
        siteName: nextTitle,
        searchEnabled: searchEnabledDraft,
        storeHidden: storeHiddenDraft,
        homepagePostDisplay: homepagePostDisplayDraft,
      });
      onStateChange(res.state);
      setBlogTitleDraft(nextTitle);
      notify('Blog title, homepage display & header features saved and preview rebuilt.');
    } finally {
      setSavingSiteBar(false);
    }
  };

  const saveTopMenuDesign = async (
    nextStyle: 'classic' | 'radix-reka' = topMenuStyleDraft,
    nextConfig: MainMenuBlockConfig = topMenuConfigDraft
  ) => {
    setSavingTopMenu(true);
    try {
      const normalizedCfg = normalizeMainMenuBlock(nextConfig);
      const res = await api.saveCollection('siteSettings', {
        ...state.siteSettings,
        topMenuStyle: nextStyle,
        topMenuConfig: normalizedCfg,
      });
      onStateChange(res.state);
      setTopMenuStyleDraft(nextStyle);
      setTopMenuConfigDraft(normalizedCfg);
      notify(
        nextStyle === 'radix-reka'
          ? 'Customizable Radix Navigation + Reka Mobile Top Menu applied to all exported Pages & Posts.'
          : 'Switched exported Pages & Posts back to Classic Header navigation.'
      );
    } finally {
      setSavingTopMenu(false);
    }
  };

  const persistActiveMenuPatch = async (
    patch: Partial<{ subMenuStyle: 'dropdown' | 'mega-morph'; megaMenuConfig: MegaMenuMorphConfig }>,
    message?: string
  ) => {
    if (!activeMenu) return;
    const nextMenus = state.menus.map((m) =>
      m.id === activeMenu.id ? { ...m, ...patch } : m
    );
    const res = await api.saveCollection('menus', nextMenus);
    onStateChange(res.state);
    if (message) notify(message);
  };

  const persistActiveMenuItems = async (nextItems: MenuItemNode[], message?: string) => {
    if (!activeMenu) return;
    const normalized = nextItems.map((it, idx) => ({
      ...it,
      order: idx,
      children: (it.children || []).map((c, cIdx) => ({ ...c, order: cIdx })),
    }));
    const nextMenus = state.menus.map((m) =>
      m.id === activeMenu.id ? { ...m, items: normalized } : m
    );
    const res = await api.saveCollection('menus', nextMenus);
    onStateChange(res.state);
    if (message) notify(message);
  };

  const handleLinkTypeChange = (nextType: MenuItemNode['linkType']) => {
    setMenuType(nextType);
    if (nextType === 'blog') {
      if (!menuLabel.trim()) setMenuLabel('Blog');
      setMenuTarget('/index');
    } else if (nextType === 'store') {
      if (!menuLabel.trim()) setMenuLabel('Store');
      setMenuTarget('/store');
    } else if (nextType === 'page') {
      const firstPage = state.pages.find((p) => !p.is404 && p.slug !== 'index');
      if (firstPage) {
        setMenuTarget(`/${firstPage.slug}`);
        if (!menuLabel.trim()) setMenuLabel(firstPage.title);
      }
    } else if (nextType === 'post') {
      const firstPost = state.posts[0];
      if (firstPost) {
        setMenuTarget(`/posts/${firstPost.slug}`);
        if (!menuLabel.trim()) setMenuLabel(firstPost.title);
      }
    } else if (nextType === 'custom') {
      setMenuTarget('#');
    }
  };

  const addMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMenu || !menuLabel.trim()) return;
    const node: MenuItemNode = {
      id: `mi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: menuLabel.trim(),
      linkType: menuType,
      target: menuTarget.trim() || (menuType === 'blog' ? '/index' : menuType === 'store' ? '/store' : '#'),
      openInNewTab: false,
      order: 0,
      icon: menuIcon || undefined,
      description: menuDescription.trim() || undefined,
      badge: menuBadge.trim() || undefined,
    };

    if (parentItemId) {
      const nextItems = activeMenu.items.map((it) =>
        it.id === parentItemId
          ? {
              ...it,
              children: [...(it.children || []), { ...node, order: (it.children || []).length }],
            }
          : it
      );
      await persistActiveMenuItems(nextItems, `Sub-menu item "${node.label}" added.`);
    } else {
      await persistActiveMenuItems(
        [...activeMenu.items, { ...node, order: activeMenu.items.length, children: [] }],
        `Top-level menu item "${node.label}" added.`
      );
    }
    setMenuLabel('');
    setMenuIcon('');
    setMenuDescription('');
    setMenuBadge('');
    setMenuTarget(menuType === 'blog' ? '/index' : menuType === 'store' ? '/store' : '/');
  };

  const reorderMenuItem = async (idx: number, delta: number) => {
    if (!activeMenu) return;
    const target = idx + delta;
    if (target < 0 || target >= activeMenu.items.length) return;
    const items = reorderArrayByIndex(activeMenu.items, idx, target);
    await persistActiveMenuItems(items, 'Top menu order updated.');
  };

  const reorderMenuItemTo = async (fromIdx: number, toIdx: number) => {
    if (!activeMenu || fromIdx === toIdx) return;
    const items = reorderArrayByIndex(activeMenu.items, fromIdx, toIdx);
    await persistActiveMenuItems(items, 'Top menu order updated.');
  };

  const reorderSubMenuItem = async (parentId: string, childIdx: number, delta: number) => {
    if (!activeMenu) return;
    const target = childIdx + delta;
    const nextItems = reorderSubItemByIndex(activeMenu.items, parentId, childIdx, target);
    await persistActiveMenuItems(nextItems, 'Sub-menu order updated.');
  };

  const reorderSubMenuItemTo = async (parentId: string, fromIdx: number, toIdx: number) => {
    if (!activeMenu || fromIdx === toIdx) return;
    const nextItems = reorderSubItemByIndex(activeMenu.items, parentId, fromIdx, toIdx);
    await persistActiveMenuItems(nextItems, 'Sub-menu order updated.');
  };

  const indentIntoPrevious = async (idx: number) => {
    if (!activeMenu || idx <= 0) return;
    const items = [...activeMenu.items];
    const item = items[idx];
    if (!item || (item.children && item.children.length > 0)) return;
    const parent = items[idx - 1];
    items.splice(idx, 1);
    items[idx - 1] = {
      ...parent,
      children: [...(parent.children || []), { ...item, children: undefined }],
    };
    await persistActiveMenuItems(items, `Moved "${item.label}" into "${parent.label}" sub-menu.`);
  };

  const promoteSubItemToTop = async (parentId: string, childId: string) => {
    if (!activeMenu) return;
    const items = [...activeMenu.items];
    const pIdx = items.findIndex((x) => x.id === parentId);
    if (pIdx === -1) return;
    const parent = items[pIdx];
    const child = (parent.children || []).find((c) => c.id === childId);
    if (!child) return;
    items[pIdx] = {
      ...parent,
      children: (parent.children || []).filter((c) => c.id !== childId),
    };
    items.splice(pIdx + 1, 0, { ...child, children: [] });
    await persistActiveMenuItems(items, `Promoted "${child.label}" to top-level menu.`);
  };

  const removeSubMenuItem = async (parentId: string, childId: string) => {
    if (!activeMenu) return;
    const nextItems = activeMenu.items.map((it) =>
      it.id === parentId
        ? { ...it, children: (it.children || []).filter((c) => c.id !== childId) }
        : it
    );
    await persistActiveMenuItems(nextItems, 'Sub-menu item removed.');
  };

  const syncBlogAndPagesIntoMenu = async () => {
    if (!activeMenu) return;
    const existingTargets = new Set<string>();
    for (const item of activeMenu.items) {
      existingTargets.add(item.target.replace(/^\/+/, '').replace(/\.html$/i, '') || 'index');
      for (const ch of item.children || []) {
        existingTargets.add(ch.target.replace(/^\/+/, '').replace(/\.html$/i, '') || 'index');
      }
    }
    const additions: MenuItemNode[] = [];
    if (!existingTargets.has('index')) {
      additions.push({
        id: `mi-blog-${Date.now()}`,
        label: 'Blog',
        linkType: 'blog',
        target: '/index',
        openInNewTab: false,
        order: 0,
        children: [],
      });
    }
    const visiblePages = [...state.pages]
      .filter((p) => p.status === 'published' && !p.hidden && !p.is404 && p.slug !== 'index')
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    for (const page of visiblePages) {
      if (!existingTargets.has(page.slug)) {
        additions.push({
          id: `mi-page-${page.id}-${Date.now().toString(36).slice(-3)}`,
          label: page.title,
          linkType: 'page',
          target: `/${page.slug}`,
          openInNewTab: false,
          order: 0,
          children: [],
        });
      }
    }
    if (additions.length === 0) {
      notify('Blog and all visible published pages are already in this menu.');
      return;
    }
    await persistActiveMenuItems(
      [...activeMenu.items, ...additions],
      `Synced ${additions.length} item(s) into ${activeMenu.name} — reorder freely!`
    );
  };

  const isTargetHidden = (node: MenuItemNode): boolean => {
    if (node.linkType === 'store') return Boolean(state.siteSettings.storeHidden);
    const clean = node.target.replace(/^\/+/, '').replace(/\.html$/i, '');
    if (node.linkType === 'page') {
      const p = state.pages.find((x) => x.slug === clean);
      return Boolean(p && (p.hidden || p.status !== 'published'));
    }
    if (node.linkType === 'post') {
      const slug = clean.replace(/^posts\//i, '');
      const p = state.posts.find((x) => x.slug === slug);
      return Boolean(p && (p.hidden || p.status !== 'published'));
    }
    return false;
  };

  const addAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim()) return;
    const author: AuthorItem = {
      id: `auth-${Date.now()}`,
      name: authorName.trim(),
      slug: slugify(authorName),
      email: authorEmail.trim() || 'author@verselio.studio',
      roleTitle: authorRole.trim() || 'Contributor',
      bio: authorBio.trim(),
      avatar: state.media.find((m) => m.kind === 'image')?.url || '',
      website: state.siteSettings.siteUrl,
      twitter: '',
      seoDescription: authorBio.trim(),
    };
    const res = await api.saveCollection('authors', [...state.authors, author]);
    onStateChange(res.state);
    setAuthorName('');
    setAuthorRole('');
    setAuthorEmail('');
    setAuthorBio('');
    notify('Author profile saved.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Menus, Authors, Footer &amp; Fonts
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Navigation menus, Publii author archives, Statamic global footer with map &amp; socials, and privacy-local fonts
        </p>
      </div>

      {savedNotice && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
          {savedNotice}
        </div>
      )}

      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
        {[
          { id: 'menus', label: 'Menus' },
          { id: 'sounds', label: 'Click Sounds' },
          { id: 'pointer', label: 'Custom Pointer' },
          { id: 'loader', label: 'Page Loader (40)' },
          { id: 'authors', label: `Authors (${state.authors.length})` },
          { id: 'footer', label: 'Footer & Map Globals' },
          { id: 'fonts', label: 'Fonts' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            data-testid={`site-structure-tab-${t.id}`}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* MENUS + BLOG TITLE & SEARCH TOGGLE */}
      {tab === 'menus' && activeMenu && (
        <div className="space-y-6">
          {/* Blog Title & Site Header Features Card */}
          <form
            onSubmit={saveHeaderIdentity}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Type className="w-4 h-4 text-blue-600" />
                  <span>Blog Title &amp; Header Features</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rename your blog (default &ldquo;Verselio Studio&rdquo;) and toggle Website Search or Store visibility in the top header
                </p>
              </div>
              <button
                type="submit"
                disabled={savingSiteBar}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium cursor-pointer shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingSiteBar ? 'Saving...' : 'Save Header Settings'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
              <div>
                <label htmlFor="structure-blog-title" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Blog Title
                </label>
                <input
                  id="structure-blog-title"
                  type="text"
                  value={blogTitleDraft}
                  onChange={(e) => setBlogTitleDraft(e.target.value)}
                  placeholder="Verselio Studio"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="structure-homepage-display" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Homepage Post Presentation
                </label>
                <select
                  id="structure-homepage-display"
                  value={homepagePostDisplayDraft}
                  onChange={(e) =>
                    setHomepagePostDisplayDraft(e.target.value as 'grid' | 'card-stack-roller')
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="grid">Standard Post Card Grid</option>
                  <option value="card-stack-roller">Card Stack Roller (Mouse Wheel)</option>
                </select>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 cursor-pointer">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-100">
                  <Search className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Enable Search Feature</span>
                </span>
                <input
                  id="structure-search-enabled"
                  type="checkbox"
                  checked={searchEnabledDraft}
                  onChange={(e) => setSearchEnabledDraft(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 cursor-pointer">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-100">
                  <EyeOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Hide Store from Site</span>
                </span>
                <input
                  id="structure-store-hidden"
                  type="checkbox"
                  checked={storeHiddenDraft}
                  onChange={(e) => setStoreHiddenDraft(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 cursor-pointer"
                />
              </label>
            </div>
          </form>

          {/* Customizable CMS Top Menu Bar (Pages & Posts — Radix Navigation/Dropdown + Reka Mobile Nav) */}
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
            data-testid="cms-top-menu-customizer"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>CMS Top Menu (Pages &amp; Posts) — Radix Navigation / Dropdown &amp; Reka Mobile Nav</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Customize the top navigation bar rendered across every exported Page and Post with Radix viewport/dropdown panels and a touch-friendly Reka mobile drawer (zero Mac shortcuts).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => void saveTopMenuDesign('classic', topMenuConfigDraft)}
                    className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                      topMenuStyleDraft === 'classic'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Classic Header
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveTopMenuDesign('radix-reka', topMenuConfigDraft)}
                    className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                      topMenuStyleDraft === 'radix-reka'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Radix + Reka Top Menu
                  </button>
                </div>
                {topMenuStyleDraft === 'radix-reka' && (
                  <button
                    type="button"
                    disabled={savingTopMenu}
                    onClick={() => void saveTopMenuDesign('radix-reka', topMenuConfigDraft)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingTopMenu ? 'Saving...' : 'Save Top Menu'}</span>
                  </button>
                )}
              </div>
            </div>

            {topMenuStyleDraft === 'radix-reka' && (
              <MainMenuBlockEditor
                value={topMenuConfigDraft}
                menus={state.menus}
                pages={state.pages}
                posts={state.posts}
                categories={state.categories}
                siteSettings={state.siteSettings}
                titleLabel="Global CMS Top Menu (Pages & Posts)"
                onChange={(nextCfg) => setTopMenuConfigDraft(nextCfg)}
              />
            )}
          </div>

          {/* Mega-Menu Morph Presentation Customizer */}
          {(() => {
            const subStyle = activeMenu.subMenuStyle || 'mega-morph';
            const srcMega = activeMenu.megaMenuConfig;
            const mm: MegaMenuMorphConfig = {
              enabled: srcMega?.enabled !== false,
              panelWidthPx: srcMega?.panelWidthPx ?? 560,
              columns: srcMega?.columns ?? 2,
              surface: srcMega?.surface ?? 'glass',
              borderRadiusPx: srcMega?.borderRadiusPx ?? 16,
              morphDurationMs: srcMega?.morphDurationMs ?? 280,
              accentColor: srcMega?.accentColor ?? '#2563eb',
              showIcons: srcMega?.showIcons !== false,
              showDescriptions: srcMega?.showDescriptions !== false,
              featuredEnabled: Boolean(srcMega?.featuredEnabled),
              featuredTitle: srcMega?.featuredTitle || 'Explore Verselio Studio',
              featuredDescription:
                srcMega?.featuredDescription ||
                'Fast static publishing with zero third-party trackers.',
              featuredCtaLabel: srcMega?.featuredCtaLabel || 'Read latest →',
              featuredCtaUrl: srcMega?.featuredCtaUrl || '/index',
            };
            const updateMM = (p: Partial<MegaMenuMorphConfig>) =>
              void persistActiveMenuPatch(
                { subMenuStyle: 'mega-morph', megaMenuConfig: { ...mm, ...p } },
                'Mega-Menu Morph settings saved.'
              );
            const parentsWithKids = activeMenu.items.filter((it) => (it.children || []).length > 0);
            const activePreviewParent =
              parentsWithKids.find((it) => it.id === morphPreviewParentId) || parentsWithKids[0];

            return (
              <div
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
                data-testid="mega-menu-morph-panel"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span>Sub-Menu Presentation: Mega-Menu Morph</span>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Smoothly morphing mega-menu stage with customizable columns, icons, descriptions, glass/solid/dark surface, and optional featured card
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        void persistActiveMenuPatch(
                          { subMenuStyle: 'mega-morph', megaMenuConfig: { ...mm, enabled: true } },
                          'Switched to Mega-Menu Morph presentation.'
                        )
                      }
                      className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                        subStyle === 'mega-morph'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Mega-Menu Morph
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void persistActiveMenuPatch(
                          { subMenuStyle: 'dropdown', megaMenuConfig: { ...mm, enabled: false } },
                          'Switched to Classic Dropdown sub-menus.'
                        )
                      }
                      className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                        subStyle === 'dropdown'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Classic Dropdown
                    </button>
                  </div>
                </div>

                {subStyle === 'mega-morph' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                      <label className="text-slate-600 dark:text-slate-400">
                        Surface
                        <select
                          value={mm.surface}
                          onChange={(e) =>
                            updateMM({ surface: e.target.value as MegaMenuMorphConfig['surface'] })
                          }
                          className="mt-1 w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                        >
                          <option value="glass">Frosted Glass</option>
                          <option value="solid">Solid Card</option>
                          <option value="dark">Obsidian Dark</option>
                          <option value="tinted">Accent Tinted</option>
                        </select>
                      </label>
                      <label className="text-slate-600 dark:text-slate-400">
                        Columns
                        <select
                          value={mm.columns}
                          onChange={(e) => updateMM({ columns: Number(e.target.value) as 1 | 2 | 3 })}
                          className="mt-1 w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                        >
                          <option value={1}>1 Column</option>
                          <option value={2}>2 Columns</option>
                          <option value={3}>3 Columns</option>
                        </select>
                      </label>
                      <label className="text-slate-600 dark:text-slate-400">
                        Width ({mm.panelWidthPx}px)
                        <input
                          type="range"
                          min={420}
                          max={780}
                          step={20}
                          value={mm.panelWidthPx}
                          onChange={(e) => updateMM({ panelWidthPx: Number(e.target.value) })}
                          className="mt-2.5 w-full accent-blue-600"
                        />
                      </label>
                      <label className="text-slate-600 dark:text-slate-400">
                        Radius ({mm.borderRadiusPx}px)
                        <input
                          type="range"
                          min={6}
                          max={28}
                          value={mm.borderRadiusPx}
                          onChange={(e) => updateMM({ borderRadiusPx: Number(e.target.value) })}
                          className="mt-2.5 w-full accent-blue-600"
                        />
                      </label>
                      <label className="text-slate-600 dark:text-slate-400">
                        Morph ({mm.morphDurationMs}ms)
                        <input
                          type="range"
                          min={140}
                          max={520}
                          step={20}
                          value={mm.morphDurationMs}
                          onChange={(e) => updateMM({ morphDurationMs: Number(e.target.value) })}
                          className="mt-2.5 w-full accent-blue-600"
                        />
                      </label>
                      <label className="text-slate-600 dark:text-slate-400">
                        Accent
                        <input
                          type="color"
                          value={mm.accentColor}
                          onChange={(e) => updateMM({ accentColor: e.target.value })}
                          className="mt-1 w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mm.showIcons}
                          onChange={(e) => updateMM({ showIcons: e.target.checked })}
                        />
                        Show item icons
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mm.showDescriptions}
                          onChange={(e) => updateMM({ showDescriptions: e.target.checked })}
                        />
                        Show item descriptions
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mm.featuredEnabled}
                          onChange={(e) => updateMM({ featuredEnabled: e.target.checked })}
                        />
                        Include Featured Promo Card
                      </label>
                    </div>

                    {mm.featuredEnabled && (
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs">
                        <input
                          value={mm.featuredTitle || ''}
                          onChange={(e) => updateMM({ featuredTitle: e.target.value })}
                          placeholder="Promo title"
                          className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <input
                          value={mm.featuredDescription || ''}
                          onChange={(e) => updateMM({ featuredDescription: e.target.value })}
                          placeholder="Promo subtitle"
                          className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <input
                          value={mm.featuredCtaLabel || ''}
                          onChange={(e) => updateMM({ featuredCtaLabel: e.target.value })}
                          placeholder="CTA label"
                          className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <input
                          value={mm.featuredCtaUrl || ''}
                          onChange={(e) => updateMM({ featuredCtaUrl: e.target.value })}
                          placeholder="/index"
                          className="px-2.5 py-1.5 rounded font-mono border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    )}

                    {/* Interactive Live Mega-Menu Morph Preview */}
                    <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
                          <Layers className="w-3 h-3" /> Live Morph Preview:
                        </span>
                        {parentsWithKids.length === 0 ? (
                          <span className="text-slate-500">
                            Add a sub-menu item to any top-level link below to preview the Mega-Menu Morph panel.
                          </span>
                        ) : (
                          parentsWithKids.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onMouseEnter={() => setMorphPreviewParentId(p.id)}
                              onClick={() => setMorphPreviewParentId(p.id)}
                              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                                activePreviewParent?.id === p.id
                                  ? 'text-white'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                              }`}
                              style={
                                activePreviewParent?.id === p.id
                                  ? { backgroundColor: mm.accentColor }
                                  : undefined
                              }
                            >
                              {p.label} ▾
                            </button>
                          ))
                        )}
                      </div>

                      {activePreviewParent && (
                        <div
                          className="p-4 border transition-all"
                          style={{
                            maxWidth: `${mm.panelWidthPx}px`,
                            borderRadius: `${mm.borderRadiusPx}px`,
                            transitionDuration: `${mm.morphDurationMs}ms`,
                            background:
                              mm.surface === 'dark'
                                ? '#0f172a'
                                : mm.surface === 'tinted'
                                  ? `${mm.accentColor}12`
                                  : mm.surface === 'glass'
                                    ? 'rgba(255,255,255,0.88)'
                                    : '#ffffff',
                            color: mm.surface === 'dark' ? '#f8fafc' : '#0f172a',
                            borderColor:
                              mm.surface === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)',
                          }}
                        >
                          <div
                            className="grid gap-2.5"
                            style={{
                              gridTemplateColumns: `repeat(${mm.columns}, minmax(0, 1fr))`,
                            }}
                          >
                            {(activePreviewParent.children || []).map((child) => (
                              <div
                                key={child.id}
                                className="flex items-start gap-2.5 p-2.5 rounded-lg border border-current/10"
                              >
                                {mm.showIcons && (
                                  <span
                                    className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
                                    style={{
                                      backgroundColor: `${mm.accentColor}1a`,
                                      color: mm.accentColor,
                                    }}
                                  >
                                    <InlineIconSvg
                                      iconId={child.icon || 'arrow-right'}
                                      size={14}
                                      color={mm.accentColor}
                                    />
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold flex items-center gap-1.5">
                                    <span>{child.label}</span>
                                    {child.badge && (
                                      <span
                                        className="text-[9px] px-1.5 py-0.5 rounded font-bold uppercase"
                                        style={{
                                          backgroundColor: `${mm.accentColor}20`,
                                          color: mm.accentColor,
                                        }}
                                      >
                                        {child.badge}
                                      </span>
                                    )}
                                  </div>
                                  {mm.showDescriptions && (
                                    <div className="text-[11px] opacity-65 mt-0.5 truncate">
                                      {child.description || child.target}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Add Menu / Sub-Menu Item Form */}
            <form
              onSubmit={addMenuItem}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
            >
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <FolderTree className="w-4 h-4 text-blue-600" />
                <span>Add Menu or Sub-Menu Link</span>
              </h2>
              <div>
                <label htmlFor="menu-select" className="block text-[11px] font-medium text-slate-500 mb-1">
                  Target Menu
                </label>
                <select
                  id="menu-select"
                  value={activeMenu.id}
                  onChange={(e) => {
                    setSelectedMenuId(e.target.value);
                    setParentItemId('');
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {state.menus.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.position})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="menu-parent-select" className="block text-[11px] font-medium text-slate-500 mb-1">
                  Placement (Top-Level or Sub-Menu)
                </label>
                <select
                  id="menu-parent-select"
                  value={parentItemId}
                  onChange={(e) => setParentItemId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="">Top-Level Menu Item</option>
                  {activeMenu.items.map((it) => (
                    <option key={it.id} value={it.id}>
                      Sub-Menu under: {it.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="menu-type-select" className="block text-[11px] font-medium text-slate-500 mb-1">
                  Destination Type
                </label>
                <select
                  id="menu-type-select"
                  value={menuType}
                  onChange={(e) => handleLinkTypeChange(e.target.value as MenuItemNode['linkType'])}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="blog">Blog (Home Posts)</option>
                  <option value="page">Page</option>
                  <option value="post">Post</option>
                  <option value="store">Store</option>
                  <option value="tag">Tag Archive</option>
                  <option value="custom">Custom URL / Dropdown Group</option>
                </select>
              </div>

              {menuType === 'page' && (
                <div>
                  <label htmlFor="menu-page-picker" className="block text-[11px] font-medium text-slate-500 mb-1">
                    Pick Existing Page
                  </label>
                  <select
                    id="menu-page-picker"
                    value={menuTarget}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMenuTarget(val);
                      const slug = val.replace(/^\/+/, '');
                      const matched = state.pages.find((p) => p.slug === slug);
                      if (matched) setMenuLabel(matched.title);
                    }}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="">— Choose a page —</option>
                    {state.pages
                      .filter((p) => !p.is404)
                      .map((p) => (
                        <option key={p.id} value={`/${p.slug}`}>
                          {p.title} (/{p.slug}){p.hidden ? ' [Hidden]' : ''}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {menuType === 'post' && (
                <div>
                  <label htmlFor="menu-post-picker" className="block text-[11px] font-medium text-slate-500 mb-1">
                    Pick Existing Post
                  </label>
                  <select
                    id="menu-post-picker"
                    value={menuTarget}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMenuTarget(val);
                      const slug = val.replace(/^\/?posts\//, '');
                      const matched = state.posts.find((p) => p.slug === slug);
                      if (matched) setMenuLabel(matched.title);
                    }}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="">— Choose a post —</option>
                    {state.posts.map((p) => (
                      <option key={p.id} value={`/posts/${p.slug}`}>
                        {p.title}
                        {p.hidden ? ' [Hidden]' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="menu-label-input" className="block text-[11px] font-medium text-slate-500 mb-1">
                  Link Label
                </label>
                <input
                  id="menu-label-input"
                  type="text"
                  value={menuLabel}
                  onChange={(e) => setMenuLabel(e.target.value)}
                  placeholder={parentItemId ? 'Sub-item label (e.g. Architecture)' : 'Link label (e.g. Blog or About)'}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label htmlFor="menu-target-input" className="block text-[11px] font-medium text-slate-500 mb-1">
                  Target Path or URL
                </label>
                <input
                  id="menu-target-input"
                  type="text"
                  value={menuTarget}
                  onChange={(e) => setMenuTarget(e.target.value)}
                  placeholder="/index, /about, # or https://..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Description (Mega-Menu)
                  </label>
                  <input
                    type="text"
                    value={menuDescription}
                    onChange={(e) => setMenuDescription(e.target.value)}
                    placeholder="Short subtitle..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Badge (Optional)
                  </label>
                  <input
                    type="text"
                    value={menuBadge}
                    onChange={(e) => setMenuBadge(e.target.value)}
                    placeholder="New / Pro"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <IconPicker
                label="Icon (Optional)"
                value={menuIcon}
                onChange={setMenuIcon}
                compact
              />

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{parentItemId ? 'Add Sub-Menu Item' : 'Add Top-Level Item'}</span>
              </button>
            </form>

            {/* Reorderable Menu Tree with Sub-Menus */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/70 flex items-center justify-center shrink-0">
                    <AnimatedLottieIcon name="compass" size={26} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {activeMenu.name}{' '}
                      <span className="font-mono font-normal text-slate-400">({activeMenu.position})</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Drag items by the grip handle or use arrows to reorder Blog, Pages &amp; sub-menus
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void syncBlogAndPagesIntoMenu()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync Blog &amp; Pages</span>
                </button>
              </div>

              {/* Live Top-Bar Preview */}
              <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <span className="font-display font-bold text-slate-900 dark:text-white">
                  {blogTitleDraft || 'Verselio Studio'}
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                {activeMenu.items.map((it) => {
                  const hidden = isTargetHidden(it);
                  const childCount = (it.children || []).length;
                  return (
                    <span
                      key={it.id}
                      className={`inline-flex items-center gap-1 ${
                        hidden
                          ? 'line-through text-slate-400'
                          : 'text-slate-700 dark:text-slate-200 font-medium'
                      }`}
                    >
                      <span>{it.label}</span>
                      {childCount > 0 && (
                        <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400">
                          ▾({childCount})
                        </span>
                      )}
                    </span>
                  );
                })}
                {searchEnabledDraft && (
                  <span className="text-slate-500 dark:text-slate-400">Search</span>
                )}
                {!storeHiddenDraft && (
                  <span className="ml-auto px-2 py-0.5 rounded bg-blue-600/10 text-blue-700 dark:text-blue-400 font-medium text-[11px]">
                    Store
                  </span>
                )}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeMenu.items.map((item, idx) => {
                  const children = item.children || [];
                  const hidden = isTargetHidden(item);
                  return (
                    <div
                      key={item.id}
                      draggable
                      data-menu-index={idx}
                      onDragStart={(e) => {
                        if (dragSubItem) return;
                        setDragMenuIdx(idx);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', `menu:${idx}`);
                      }}
                      onDragOver={(e) => {
                        if (dragMenuIdx === null || dragSubItem !== null) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dropMenuIdx !== idx) setDropMenuIdx(idx);
                      }}
                      onDrop={(e) => {
                        if (dragMenuIdx === null || dragSubItem !== null) return;
                        e.preventDefault();
                        if (dragMenuIdx !== idx) {
                          void reorderMenuItemTo(dragMenuIdx, idx);
                        }
                        setDragMenuIdx(null);
                        setDropMenuIdx(null);
                      }}
                      onDragEnd={() => {
                        setDragMenuIdx(null);
                        setDropMenuIdx(null);
                      }}
                      className={`vsl-dnd-row px-5 py-3.5 space-y-2.5 ${
                        dragMenuIdx === idx ? 'is-dragging' : ''
                      } ${dropMenuIdx === idx && dragMenuIdx !== idx ? 'is-drop-target' : ''}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className="vsl-dnd-handle mt-0.5 p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors shrink-0"
                            title="Drag to reorder menu item"
                            aria-label={`Drag ${item.label}`}
                          >
                            <GripVertical className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                                #{idx + 1}
                              </span>
                              <span className="text-sm font-medium text-slate-900 dark:text-white">
                                {item.label}
                              </span>
                            {children.length > 0 && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800">
                                {children.length} sub-item{children.length === 1 ? '' : 's'}
                              </span>
                            )}
                            {hidden && (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                Target hidden (omitted)
                              </span>
                            )}
                          </div>
                            <div className="text-xs font-mono text-slate-500 mt-0.5">
                              {item.linkType} · {item.target}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label={`Move ${item.label} up`}
                            title="Move left / up in menu order"
                            onClick={() => void reorderMenuItem(idx, -1)}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === activeMenu.items.length - 1}
                            aria-label={`Move ${item.label} down`}
                            title="Move right / down in menu order"
                            onClick={() => void reorderMenuItem(idx, 1)}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          {idx > 0 && children.length === 0 && (
                            <button
                              type="button"
                              aria-label={`Make ${item.label} a sub-menu item`}
                              title={`Nest under "${activeMenu.items[idx - 1].label}" as sub-menu`}
                              onClick={() => void indentIntoPrevious(idx)}
                              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-blue-600 cursor-pointer"
                            >
                              <CornerDownRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Add sub-menu item under ${item.label}`}
                            title={`Add a sub-menu link under ${item.label}`}
                            onClick={() => {
                              setParentItemId(item.id);
                              setMenuLabel('');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Sub-menu</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${item.label}`}
                            onClick={async () => {
                              await persistActiveMenuItems(
                                activeMenu.items.filter((x) => x.id !== item.id),
                                `Removed "${item.label}".`
                              );
                            }}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Nested Sub-Menu Children */}
                      {children.length > 0 && (
                        <div className="pl-6 ml-2 border-l-2 border-slate-200 dark:border-slate-800 space-y-2">
                          {children.map((child, cIdx) => {
                            const childHidden = isTargetHidden(child);
                            const isSubDragging =
                              dragSubItem?.parentId === item.id && dragSubItem.idx === cIdx;
                            const isSubDropTarget =
                              dropSubItem?.parentId === item.id &&
                              dropSubItem.idx === cIdx &&
                              !isSubDragging;
                            return (
                              <div
                                key={child.id}
                                draggable
                                onDragStart={(e) => {
                                  e.stopPropagation();
                                  setDragMenuIdx(null);
                                  setDragSubItem({ parentId: item.id, idx: cIdx });
                                  e.dataTransfer.effectAllowed = 'move';
                                  e.dataTransfer.setData('text/plain', `sub:${item.id}:${cIdx}`);
                                }}
                                onDragOver={(e) => {
                                  if (!dragSubItem || dragSubItem.parentId !== item.id) return;
                                  e.preventDefault();
                                  e.stopPropagation();
                                  e.dataTransfer.dropEffect = 'move';
                                  if (dropSubItem?.parentId !== item.id || dropSubItem.idx !== cIdx) {
                                    setDropSubItem({ parentId: item.id, idx: cIdx });
                                  }
                                }}
                                onDrop={(e) => {
                                  if (!dragSubItem || dragSubItem.parentId !== item.id) return;
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (dragSubItem.idx !== cIdx) {
                                    void reorderSubMenuItemTo(item.id, dragSubItem.idx, cIdx);
                                  }
                                  setDragSubItem(null);
                                  setDropSubItem(null);
                                }}
                                onDragEnd={(e) => {
                                  e.stopPropagation();
                                  setDragSubItem(null);
                                  setDropSubItem(null);
                                }}
                                className={`vsl-dnd-row flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 ${
                                  isSubDragging ? 'is-dragging' : ''
                                } ${isSubDropTarget ? 'is-drop-target' : ''}`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="vsl-dnd-handle p-0.5 rounded text-slate-400 hover:text-emerald-600 shrink-0"
                                    title="Drag to reorder sub-menu item"
                                    aria-label={`Drag sub-item ${child.label}`}
                                  >
                                    <GripVertical className="w-3.5 h-3.5" />
                                  </span>
                                  <CornerDownRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <div className="min-w-0">
                                    <div className="text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center gap-1.5 flex-wrap">
                                      <span>{child.label}</span>
                                      {childHidden && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                          Hidden
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-500">
                                      {child.linkType} · {child.target}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    disabled={cIdx === 0}
                                    aria-label={`Move sub-item ${child.label} up`}
                                    onClick={() => void reorderSubMenuItem(item.id, cIdx, -1)}
                                    className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 disabled:opacity-35 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={cIdx === children.length - 1}
                                    aria-label={`Move sub-item ${child.label} down`}
                                    onClick={() => void reorderSubMenuItem(item.id, cIdx, 1)}
                                    className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 disabled:opacity-35 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Promote ${child.label} to top-level`}
                                    title="Move back to top-level menu"
                                    onClick={() => void promoteSubItemToTop(item.id, child.id)}
                                    className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-blue-600 cursor-pointer"
                                  >
                                    <CornerUpLeft className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Remove sub-item ${child.label}`}
                                    onClick={() => void removeSubMenuItem(item.id, child.id)}
                                    className="p-1 rounded border border-slate-200 dark:border-slate-700 text-red-600 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AUTHORS */}
      {tab === 'authors' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={addAuthor}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Add Author Profile
            </h2>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Full name"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              required
            />
            <input
              type="text"
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              placeholder="Editorial role (e.g. Architecture Critic)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="email"
              value={authorEmail}
              onChange={(e) => setAuthorEmail(e.target.value)}
              placeholder="Email address"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <textarea
              rows={3}
              value={authorBio}
              onChange={(e) => setAuthorBio(e.target.value)}
              placeholder="Short biography"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              Create Author
            </button>
          </form>

          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 h-fit">
            {state.authors.map((a) => {
              const postCount = state.posts.filter((p) => p.authorId === a.id).length;
              return (
                <div
                  key={a.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5">
                    {a.avatar && (
                      <img
                        src={a.avatar}
                        alt={a.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{a.name}</div>
                      <div className="text-xs text-slate-500">
                        {a.roleTitle} · {postCount} post{postCount === 1 ? '' : 's'}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{a.bio}</p>
                  <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                    <span>/authors/{a.slug}</span>
                    {state.authors.length > 1 && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.saveCollection(
                            'authors',
                            state.authors.filter((x) => x.id !== a.id)
                          );
                          onStateChange(res.state);
                        }}
                        className="text-red-500 hover:underline font-sans cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* GLOBALS & FOOTER + MAP + SOCIAL */}
      {tab === 'footer' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Global Footer &amp; Social Links
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Copyright Notice
              </label>
              <input
                type="text"
                value={globalsDraft.copyrightText}
                onChange={(e) => setGlobalsDraft((g) => ({ ...g, copyrightText: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">Social Media Links</div>
              {globalsDraft.socialLinks.map((soc, idx) => (
                <div key={soc.id} className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={soc.label}
                    onChange={(e) => {
                      const next = [...globalsDraft.socialLinks];
                      next[idx] = { ...soc, label: e.target.value };
                      setGlobalsDraft((g) => ({ ...g, socialLinks: next }));
                    }}
                    className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    value={soc.url}
                    onChange={(e) => {
                      const next = [...globalsDraft.socialLinks];
                      next[idx] = { ...soc, url: e.target.value };
                      setGlobalsDraft((g) => ({ ...g, socialLinks: next }));
                    }}
                    className="col-span-2 px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={async () => {
                const res = await api.saveCollection('globals', globalsDraft);
                onStateChange(res.state);
                notify('Footer globals & map saved.');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Footer Globals
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-blue-600" />
                Footer Location Map (Zero-Tracker SVG)
              </h2>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={globalsDraft.map.enabled}
                  onChange={(e) =>
                    setGlobalsDraft((g) => ({ ...g, map: { ...g.map, enabled: e.target.checked } }))
                  }
                />
                <span>Show in footer</span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={globalsDraft.map.label}
                onChange={(e) =>
                  setGlobalsDraft((g) => ({ ...g, map: { ...g.map, label: e.target.value } }))
                }
                placeholder="Studio label"
                className="col-span-2 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={globalsDraft.map.address}
                onChange={(e) =>
                  setGlobalsDraft((g) => ({ ...g, map: { ...g.map, address: e.target.value } }))
                }
                placeholder="Street address"
                className="col-span-2 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                step="0.0001"
                value={globalsDraft.map.lat}
                onChange={(e) =>
                  setGlobalsDraft((g) => ({ ...g, map: { ...g.map, lat: Number(e.target.value) } }))
                }
                className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                step="0.0001"
                value={globalsDraft.map.lng}
                onChange={(e) =>
                  setGlobalsDraft((g) => ({ ...g, map: { ...g.map, lng: Number(e.target.value) } }))
                }
                className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            {/* Clean GDPR-safe vector coordinate map preview */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 p-4 relative overflow-hidden">
              <svg viewBox="0 0 400 130" className="w-full h-28 opacity-40">
                <g stroke="#334155" strokeWidth="1">
                  {[20, 60, 100, 140, 180, 220, 260, 300, 340, 380].map((x) => (
                    <line key={x} x1={x} y1={0} x2={x} y2={130} />
                  ))}
                  {[25, 65, 105].map((y) => (
                    <line key={y} x1={0} y1={y} x2={400} y2={y} />
                  ))}
                </g>
                <path d="M0 95 Q110 70 205 62 T400 45" fill="none" stroke="#3b82f6" strokeWidth="3" />
                <circle cx="205" cy="62" r="7" fill="#2563eb" stroke="#ffffff" strokeWidth="2.5" />
              </svg>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="font-medium">{globalsDraft.map.label}</span>
                <span className="font-mono text-slate-400">
                  {globalsDraft.map.lat.toFixed(4)}° N, {globalsDraft.map.lng.toFixed(4)}° E
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FONTS (Publii-style Privacy Local Fonts) */}
      {tab === 'fonts' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Typography &amp; GDPR Local Font Hosting
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Zero external font CDN tracking requests when Privacy Local Mode is enabled
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={fontsDraft.privacyLocalOnly}
                onChange={(e) => setFontsDraft((f) => ({ ...f, privacyLocalOnly: e.target.checked }))}
              />
              <span>Self-host / System stack only (GDPR)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Display / Heading Font
              </label>
              <select
                value={fontsDraft.displayFontId}
                onChange={(e) => setFontsDraft((f) => ({ ...f, displayFontId: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {fontsDraft.presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.source})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Body Prose Font
              </label>
              <select
                value={fontsDraft.bodyFontId}
                onChange={(e) => setFontsDraft((f) => ({ ...f, bodyFontId: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {fontsDraft.presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.source})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Base Size ({fontsDraft.baseSizePx}px) / Line Height ({fontsDraft.lineHeight})
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={14}
                  max={20}
                  value={fontsDraft.baseSizePx}
                  onChange={(e) => setFontsDraft((f) => ({ ...f, baseSizePx: Number(e.target.value) }))}
                  className="verselio-range flex-1"
                />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <h3
              style={{
                fontFamily: fontsDraft.presets.find((p) => p.id === fontsDraft.displayFontId)?.stack,
              }}
              className="text-xl font-bold text-slate-900 dark:text-white"
            >
              Quiet Architecture &amp; Fast Flat-File Typography
            </h3>
            <p
              style={{
                fontFamily: fontsDraft.presets.find((p) => p.id === fontsDraft.bodyFontId)?.stack,
                fontSize: `${fontsDraft.baseSizePx}px`,
                lineHeight: fontsDraft.lineHeight,
              }}
              className="text-slate-600 dark:text-slate-300"
            >
              Verselio compiles clean semantic HTML5 and CSS variables directly into your static ZIP export.
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              const res = await api.saveCollection('fonts', fontsDraft);
              onStateChange(res.state);
              notify('Font configuration updated.');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Font Settings
          </button>
        </div>
      )}

      {tab === 'sounds' && (
        <InteractionSoundsPanel state={state} onStateChange={onStateChange} />
      )}

      {tab === 'pointer' && (
        <CustomPointerStudio state={state} onStateChange={onStateChange} />
      )}

      {tab === 'loader' && (
        <PageLoadingSpinnerStudio state={state} onStateChange={onStateChange} />
      )}
    </div>
  );
};
