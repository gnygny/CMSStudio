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
  MenuItemNode,
  PageEntry,
  PostEntry,
  SiteSettings,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor, sanitizeUrl } from './security';

export interface MainMenuSurfacePresetMeta {
  id: MainMenuSurfaceStyle;
  label: string;
  description: string;
  lightSwatch: string;
  darkSwatch: string;
  accentSwatch?: string;
}

export const MAIN_MENU_SURFACE_STYLES: MainMenuSurfacePresetMeta[] = [
  {
    id: 'glass',
    label: 'Frosted Glass',
    description: 'Translucent blur with subtle hairline border',
    lightSwatch: 'rgba(255,255,255,0.78)',
    darkSwatch: 'rgba(15,23,42,0.78)',
  },
  {
    id: 'solid',
    label: 'Solid Surface',
    description: 'Crisp opaque surface with balanced elevation',
    lightSwatch: '#ffffff',
    darkSwatch: '#0f172a',
  },
  {
    id: 'dark',
    label: 'Obsidian Dark',
    description: 'Always-dark executive command bar',
    lightSwatch: '#0b1120',
    darkSwatch: '#020617',
  },
  {
    id: 'bordered',
    label: 'Crisp Outlined',
    description: 'Clean transparent bar with accent-tinted frame',
    lightSwatch: '#f8fafc',
    darkSwatch: '#0f172a',
  },
  {
    id: 'minimal',
    label: 'Minimal Rule',
    description: 'Flat editorial header with hairline bottom divider',
    lightSwatch: '#ffffff',
    darkSwatch: '#0b1120',
  },
  {
    id: 'floating-pill',
    label: 'Floating Pill',
    description: 'Detached rounded capsule with soft ambient shadow',
    lightSwatch: '#ffffff',
    darkSwatch: '#111827',
  },
  {
    id: 'gradient-aurora',
    label: 'Aurora Gradient',
    description: 'Luminous accent-infused gradient backdrop',
    lightSwatch: 'linear-gradient(120deg,#eff6ff,#f5f3ff)',
    darkSwatch: 'linear-gradient(120deg,#0f172a,#1e1b4b)',
  },
  {
    id: 'elevated-card',
    label: 'Elevated Card',
    description: 'Layered card bar with deep floating shadow',
    lightSwatch: '#ffffff',
    darkSwatch: '#111827',
  },
  {
    id: 'editorial-rule',
    label: 'Editorial Double Rule',
    description: 'Classic publication double top-and-bottom borders',
    lightSwatch: '#fafaf9',
    darkSwatch: '#111318',
  },
  {
    id: 'frosted-dock',
    label: 'Frosted Dock',
    description: 'Compact studio dock with glass specular highlight',
    lightSwatch: 'rgba(248,250,252,0.84)',
    darkSwatch: 'rgba(15,23,42,0.84)',
  },
  {
    id: 'accent-bar',
    label: 'Accent Top Stripe',
    description: 'Signature 3px brand accent crown line',
    lightSwatch: '#ffffff',
    darkSwatch: '#0f172a',
  },
  {
    id: 'translucent-ribbon',
    label: 'Atmospheric Ribbon',
    description: 'Full-bleed soft tinted veil adapting to page content',
    lightSwatch: 'rgba(241,245,249,0.72)',
    darkSwatch: 'rgba(2,6,23,0.72)',
  },
];

const VALID_SURFACE_STYLES = new Set<MainMenuSurfaceStyle>(
  MAIN_MENU_SURFACE_STYLES.map((s) => s.id)
);

/**
 * Strips any macOS-specific keyboard shortcut tokens (⌘, ⌥, ⌃, ⇧, Cmd+, Command+, Opt+)
 * so rendered menus strictly exclude Mac shortcuts everywhere.
 */
export function stripMacShortcuts(raw: string | undefined): string {
  const s = String(raw || '');
  return s
    .replace(/[⌘⌥⌃⇧]+(?:\s*\+?\s*[A-Za-z0-9]+)?/g, '')
    .replace(/\b(?:Cmd|Command|Opt|Option)(?:\s*\+\s*(?:Shift|Alt|Ctrl|Control|Opt|Option|[A-Za-z0-9]+))+/gi, '')
    .replace(/\b(?:Cmd|Command|Opt|Option)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export const DEFAULT_MAIN_MENU_ITEMS: MainMenuItemConfig[] = [
  {
    id: 'mm-overview',
    label: 'Explore',
    href: '#explore',
    kind: 'viewport-panel',
    columns: 2,
    featuredTitle: 'Editorial Platform',
    featuredDescription: 'Navigate stories, guides, and interactive showcases with instant keyboard & mobile drawer support.',
    featuredHref: 'index.html',
    featuredCtaLabel: 'View all',
    children: [
      {
        id: 'mm-ov-1',
        label: 'Latest Articles',
        href: 'index.html',
        description: 'Fresh stories and feature dispatches.',
        badge: 'New',
        groupHeading: 'Publishing',
      },
      {
        id: 'mm-ov-2',
        label: 'Architecture',
        href: '#architecture',
        description: 'Zero-cookie flat-file static rendering.',
      },
      {
        id: 'mm-ov-3',
        label: 'Visual Blocks',
        href: '#blocks',
        description: 'Interactive galleries, sketches & media.',
        groupHeading: 'Capabilities',
        separatorBefore: true,
      },
      {
        id: 'mm-ov-4',
        label: 'Search Archive',
        href: 'search.html',
        description: 'Instant full-text discovery across pages.',
      },
    ],
  },
  {
    id: 'mm-resources',
    label: 'Resources',
    href: '#resources',
    kind: 'dropdown',
    columns: 1,
    children: [
      {
        id: 'mm-res-1',
        label: 'Documentation',
        href: '#docs',
        description: 'Setup and authoring guides',
        groupHeading: 'Learn',
      },
      {
        id: 'mm-res-2',
        label: 'Components',
        href: '#components',
        description: 'Reusable layouts & interactive blocks',
        nestedLinks: [
          { id: 'mm-sub-1', label: '3D Carousel', href: '#carousel-3d' },
          { id: 'mm-sub-2', label: 'Video Stories', href: '#video-stories' },
          { id: 'mm-sub-3', label: 'Animated Gradients', href: '#gradients' },
        ],
      },
      {
        id: 'mm-res-3',
        label: 'RSS Feed',
        href: 'rss.xml',
        separatorBefore: true,
        groupHeading: 'Syndication',
      },
    ],
  },
  {
    id: 'mm-about',
    label: 'About',
    href: '#about',
    kind: 'link',
  },
];

export function createDefaultMainMenuBlock(partial?: Partial<MainMenuBlockConfig>): MainMenuBlockConfig {
  return normalizeMainMenuBlock(partial);
}

function normalizeSlotPosition(
  val: unknown,
  fallback: MainMenuSlotPosition
): MainMenuSlotPosition {
  if (val === 'left' || val === 'center' || val === 'right') return val;
  return fallback;
}

export function normalizeMainMenuBlock(input?: Partial<MainMenuBlockConfig>): MainMenuBlockConfig {
  const desktopMode: MainMenuDesktopMode =
    input?.desktopMode === 'dropdown-panels' ||
    input?.desktopMode === 'hybrid' ||
    input?.desktopMode === 'navigation-viewport'
      ? input.desktopMode
      : 'hybrid';

  const surface: MainMenuSurfaceStyle =
    input?.surface && VALID_SURFACE_STYLES.has(input.surface)
      ? input.surface
      : 'glass';

  const indicatorStyle: MainMenuIndicatorStyle =
    input?.indicatorStyle === 'pill' ||
    input?.indicatorStyle === 'underline' ||
    input?.indicatorStyle === 'none' ||
    input?.indicatorStyle === 'caret'
      ? input.indicatorStyle
      : 'caret';

  const align =
    input?.align === 'left' || input?.align === 'center' || input?.align === 'between'
      ? input.align
      : 'between';

  const brandPosition = normalizeSlotPosition(input?.brandPosition, 'left');
  const menuPosition = normalizeSlotPosition(
    input?.menuPosition,
    align === 'left' ? 'left' : align === 'center' ? 'center' : 'center'
  );

  const themeMode: MainMenuThemeMode =
    input?.themeMode === 'light' || input?.themeMode === 'dark' || input?.themeMode === 'auto'
      ? input.themeMode
      : surface === 'dark'
        ? 'dark'
        : 'auto';

  const mobileDrawerSide: MainMenuMobileDrawerSide =
    input?.mobileDrawerSide === 'left' ||
    input?.mobileDrawerSide === 'top' ||
    input?.mobileDrawerSide === 'right'
      ? input.mobileDrawerSide
      : 'right';

  const mobileAccordionMode: MainMenuMobileAccordionMode =
    input?.mobileAccordionMode === 'multiple' ? 'multiple' : 'single';

  const rawItems = Array.isArray(input?.items) && input.items.length > 0
    ? input.items
    : DEFAULT_MAIN_MENU_ITEMS;

  const items: MainMenuItemConfig[] = rawItems.map((it, idx) => {
    const kind =
      it.kind === 'viewport-panel' || it.kind === 'dropdown' || it.kind === 'link'
        ? it.kind
        : Array.isArray(it.children) && it.children.length > 0
          ? 'viewport-panel'
          : 'link';
    const children: MainMenuSubLink[] = Array.isArray(it.children)
      ? it.children.map((ch, cIdx) => ({
          id: String(ch.id || `mm-c-${idx}-${cIdx}`),
          label: stripMacShortcuts(ch.label) || `Link ${cIdx + 1}`,
          href: String(ch.href || '#'),
          description: stripMacShortcuts(ch.description || ''),
          badge: stripMacShortcuts(ch.badge || ''),
          groupHeading: stripMacShortcuts(ch.groupHeading || ''),
          separatorBefore: Boolean(ch.separatorBefore),
          openInNewTab: Boolean(ch.openInNewTab),
          nestedLinks: Array.isArray(ch.nestedLinks)
            ? ch.nestedLinks.map((nl, nIdx) => ({
                id: String(nl.id || `mm-n-${idx}-${cIdx}-${nIdx}`),
                label: stripMacShortcuts(nl.label) || `Sub-item ${nIdx + 1}`,
                href: String(nl.href || '#'),
                openInNewTab: Boolean(nl.openInNewTab),
              }))
            : [],
        }))
      : [];

    return {
      id: String(it.id || `mm-item-${idx + 1}`),
      label: stripMacShortcuts(it.label) || `Menu ${idx + 1}`,
      href: String(it.href || '#'),
      kind,
      openInNewTab: Boolean(it.openInNewTab),
      featuredTitle: stripMacShortcuts(it.featuredTitle || ''),
      featuredDescription: stripMacShortcuts(it.featuredDescription || ''),
      featuredHref: String(it.featuredHref || ''),
      featuredCtaLabel: stripMacShortcuts(it.featuredCtaLabel || ''),
      columns: it.columns === 1 ? 1 : 2,
      children,
    };
  });

  return {
    brandLabel: stripMacShortcuts(input?.brandLabel ?? 'Verselio'),
    brandHref: String(input?.brandHref ?? 'index.html'),
    showBrand: input?.showBrand !== false,
    brandPosition,
    menuPosition,
    themeMode,
    syncFromCmsMenu: Boolean(input?.syncFromCmsMenu),
    cmsMenuId: input?.cmsMenuId ? String(input.cmsMenuId) : undefined,
    desktopMode,
    surface,
    indicatorStyle,
    align,
    sticky: Boolean(input?.sticky),
    fullWidth: Boolean(input?.fullWidth),
    accentColor: sanitizeCssColor(input?.accentColor, '#2563eb'),
    bgColor: sanitizeCssColor(input?.bgColor, surface === 'dark' ? '#0b1120' : '#ffffff'),
    textColor: sanitizeCssColor(input?.textColor, surface === 'dark' ? '#f8fafc' : '#0f172a'),
    darkBgColor: sanitizeCssColor(input?.darkBgColor, '#0f172a'),
    darkTextColor: sanitizeCssColor(input?.darkTextColor, '#f8fafc'),
    borderRadiusPx: Math.max(0, Math.min(28, Math.round(Number(input?.borderRadiusPx ?? 14)))),
    viewportWidthPx: Math.max(360, Math.min(760, Math.round(Number(input?.viewportWidthPx || 540)))),
    mobileBreakpointPx: Math.max(540, Math.min(1120, Math.round(Number(input?.mobileBreakpointPx || 820)))),
    mobileDrawerSide,
    mobileAccordionMode,
    ctaLabel: stripMacShortcuts(input?.ctaLabel || ''),
    ctaHref: String(input?.ctaHref || ''),
    items,
  };
}

function cleanSlug(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/^posts\//, '')
    .replace(/\.html$/i, '');
}

function resolveCmsMenuNodeHref(node: MenuItemNode, relativePrefix = ''): string {
  const raw = String(node.target || '').trim();
  if (node.linkType === 'blog') {
    return `${relativePrefix}index.html`;
  }
  if (node.linkType === 'store') {
    return `${relativePrefix}store.html`;
  }
  if (!raw) return '#';
  if (raw === '/' || raw === '/index' || raw === '/index.html') {
    return `${relativePrefix}index.html`;
  }
  if (/^https?:\/\//i.test(raw) || raw.startsWith('#') || raw.startsWith('mailto:')) return raw;
  if (node.linkType === 'post') {
    const clean = cleanSlug(raw);
    return `${relativePrefix}posts/${clean}.html`;
  }
  if (node.linkType === 'page') {
    const clean = cleanSlug(raw);
    return `${relativePrefix}${clean === 'index' || clean === 'home' ? 'index.html' : `${clean}.html`}`;
  }
  if (node.linkType === 'category') {
    return `${relativePrefix}index.html#category-${encodeURIComponent(raw)}`;
  }
  if (raw.startsWith('/')) {
    const clean = raw.slice(1);
    return `${relativePrefix}${clean || 'index.html'}`;
  }
  return raw;
}

export function buildMenuItemsFromCmsMenu(
  menu: MenuCollection,
  relativePrefix = '',
  defaultKind: 'viewport-panel' | 'dropdown' = 'viewport-panel'
): MainMenuItemConfig[] {
  return (menu.items || []).map((node, idx) => {
    const hasChildren = Array.isArray(node.children) && node.children.length > 0;
    const children: MainMenuSubLink[] = hasChildren
      ? (node.children || []).map((child, cIdx) => ({
          id: String(child.id || `cms-c-${idx}-${cIdx}`),
          label: stripMacShortcuts(child.label) || `Link ${cIdx + 1}`,
          href: resolveCmsMenuNodeHref(child, relativePrefix),
          description: stripMacShortcuts(child.description || ''),
          badge: stripMacShortcuts(child.badge || ''),
          openInNewTab: Boolean(child.openInNewTab),
          nestedLinks: Array.isArray(child.children)
            ? child.children.map((g, gIdx) => ({
                id: String(g.id || `cms-g-${idx}-${cIdx}-${gIdx}`),
                label: stripMacShortcuts(g.label) || `Sub ${gIdx + 1}`,
                href: resolveCmsMenuNodeHref(g, relativePrefix),
                openInNewTab: Boolean(g.openInNewTab),
              }))
            : [],
        }))
      : [];

    return {
      id: String(node.id || `cms-m-${idx}`),
      label: stripMacShortcuts(node.label) || `Item ${idx + 1}`,
      href: resolveCmsMenuNodeHref(node, relativePrefix),
      kind: hasChildren ? defaultKind : 'link',
      openInNewTab: Boolean(node.openInNewTab),
      featuredTitle: stripMacShortcuts(node.featuredTitle || ''),
      featuredDescription: stripMacShortcuts(node.featuredDescription || ''),
      featuredHref: node.featuredUrl ? String(node.featuredUrl) : '',
      featuredCtaLabel: stripMacShortcuts(node.featuredCtaLabel || ''),
      columns: children.length >= 4 ? 2 : 1,
      children,
    };
  });
}

export interface CmsMenuStructureAnalysis {
  items: MainMenuItemConfig[];
  stats: {
    sourceMenuName: string;
    topLevelCount: number;
    subLinkCount: number;
    publishedPagesCount: number;
    publishedPostsCount: number;
    filteredHiddenCount: number;
    autoAttachedHierarchyCount: number;
  };
}

/**
 * Analyzes the actual CMS structure (Menus + published Pages hierarchy + published Posts + Categories + Store visibility)
 * to accurately construct the navigation tree, filtering hidden/draft entries and enriching page/post excerpts.
 */
export function analyzeCmsStructureForMenu(params: {
  menus?: MenuCollection[];
  pages?: PageEntry[];
  posts?: PostEntry[];
  categories?: CategoryItem[];
  siteSettings?: Partial<SiteSettings>;
  cmsMenuId?: string;
  relativePrefix?: string;
  defaultKind?: 'viewport-panel' | 'dropdown';
}): CmsMenuStructureAnalysis {
  const rel = params.relativePrefix || '';
  const defaultKind = params.defaultKind || 'viewport-panel';
  const menus = Array.isArray(params.menus) ? params.menus : [];
  const allPages = Array.isArray(params.pages) ? params.pages : [];
  const allPosts = Array.isArray(params.posts) ? params.posts : [];
  const storeHidden = Boolean(params.siteSettings?.storeHidden);

  const visiblePages = allPages.filter((p) => p.status === 'published' && !p.hidden && !p.is404);
  const visiblePosts = allPosts.filter((p) => p.status === 'published' && !p.hidden);

  const pageBySlug = new Map<string, PageEntry>();
  const allPagesBySlug = new Map<string, PageEntry>();
  for (const p of allPages) {
    allPagesBySlug.set(cleanSlug(p.slug), p);
  }
  for (const p of visiblePages) {
    pageBySlug.set(cleanSlug(p.slug), p);
  }

  const postBySlug = new Map<string, PostEntry>();
  const allPostsBySlug = new Map<string, PostEntry>();
  for (const p of allPosts) {
    allPostsBySlug.set(cleanSlug(p.slug), p);
  }
  for (const p of visiblePosts) {
    postBySlug.set(cleanSlug(p.slug), p);
  }

  const childrenByParentPageId = new Map<string, PageEntry[]>();
  for (const p of visiblePages) {
    if (p.parentId) {
      const list = childrenByParentPageId.get(p.parentId) || [];
      list.push(p);
      childrenByParentPageId.set(p.parentId, list);
    }
  }

  let filteredHiddenCount = 0;
  let autoAttachedHierarchyCount = 0;

  const isNodeVisible = (node: MenuItemNode): boolean => {
    if (node.linkType === 'store' && storeHidden) {
      filteredHiddenCount += 1;
      return false;
    }
    if (node.linkType === 'page') {
      const slug = cleanSlug(node.target);
      if (slug && slug !== 'index' && slug !== 'home') {
        const known = allPagesBySlug.get(slug);
        if (known && (known.status !== 'published' || known.hidden || known.is404)) {
          filteredHiddenCount += 1;
          return false;
        }
      }
    }
    if (node.linkType === 'post') {
      const slug = cleanSlug(node.target);
      const known = allPostsBySlug.get(slug);
      if (known && (known.status !== 'published' || known.hidden)) {
        filteredHiddenCount += 1;
        return false;
      }
    }
    return true;
  };

  const enrichDescription = (node: MenuItemNode): string => {
    const manual = stripMacShortcuts(node.description || '');
    if (manual) return manual;
    if (node.linkType === 'page') {
      const page = pageBySlug.get(cleanSlug(node.target));
      if (page?.excerpt) return stripMacShortcuts(page.excerpt).slice(0, 110);
    }
    if (node.linkType === 'post') {
      const post = postBySlug.get(cleanSlug(node.target));
      if (post?.excerpt) return stripMacShortcuts(post.excerpt).slice(0, 110);
    }
    return '';
  };

  const matchedMenu =
    (params.cmsMenuId ? menus.find((m) => m.id === params.cmsMenuId) : undefined) ||
    menus.find((m) => m.position === 'header') ||
    menus[0];

  const constructed: MainMenuItemConfig[] = [];

  if (matchedMenu && Array.isArray(matchedMenu.items) && matchedMenu.items.length > 0) {
    for (let idx = 0; idx < matchedMenu.items.length; idx++) {
      const node = matchedMenu.items[idx];
      if (!isNodeVisible(node)) continue;

      const explicitChildren: MainMenuSubLink[] = [];
      const seenChildHrefs = new Set<string>();

      for (let cIdx = 0; cIdx < (node.children || []).length; cIdx++) {
        const ch = (node.children || [])[cIdx];
        if (!isNodeVisible(ch)) continue;
        const cHref = resolveCmsMenuNodeHref(ch, rel);
        seenChildHrefs.add(cHref);
        const nestedLinks = (ch.children || [])
          .filter(isNodeVisible)
          .map((g, gIdx) => ({
            id: String(g.id || `cms-g-${idx}-${cIdx}-${gIdx}`),
            label: stripMacShortcuts(g.label) || `Sub ${gIdx + 1}`,
            href: resolveCmsMenuNodeHref(g, rel),
            openInNewTab: Boolean(g.openInNewTab),
          }));
        explicitChildren.push({
          id: String(ch.id || `cms-c-${idx}-${cIdx}`),
          label: stripMacShortcuts(ch.label) || `Link ${cIdx + 1}`,
          href: cHref,
          description: enrichDescription(ch),
          badge: stripMacShortcuts(ch.badge || ''),
          openInNewTab: Boolean(ch.openInNewTab),
          nestedLinks,
        });
      }

      // Auto-attach published child pages from the CMS Page Hierarchy if parent page is linked here
      if (node.linkType === 'page') {
        const linkedPage = pageBySlug.get(cleanSlug(node.target));
        if (linkedPage) {
          const childPages = childrenByParentPageId.get(linkedPage.id) || [];
          for (const cp of childPages) {
            const cpHref = `${rel}${cleanSlug(cp.slug)}.html`;
            if (seenChildHrefs.has(cpHref)) continue;
            seenChildHrefs.add(cpHref);
            autoAttachedHierarchyCount += 1;
            explicitChildren.push({
              id: `cms-hier-${cp.id}`,
              label: stripMacShortcuts(cp.title),
              href: cpHref,
              description: stripMacShortcuts(cp.excerpt || '').slice(0, 110),
              groupHeading: explicitChildren.length === 0 ? 'Sub-Pages' : undefined,
            });
          }
        }
      }

      const hasChildren = explicitChildren.length > 0;
      constructed.push({
        id: String(node.id || `cms-m-${idx}`),
        label: stripMacShortcuts(node.label) || `Item ${idx + 1}`,
        href: resolveCmsMenuNodeHref(node, rel),
        kind: hasChildren ? defaultKind : 'link',
        openInNewTab: Boolean(node.openInNewTab),
        featuredTitle: stripMacShortcuts(node.featuredTitle || ''),
        featuredDescription: stripMacShortcuts(node.featuredDescription || ''),
        featuredHref: node.featuredUrl ? String(node.featuredUrl) : '',
        featuredCtaLabel: stripMacShortcuts(node.featuredCtaLabel || ''),
        columns: explicitChildren.length >= 4 ? 2 : 1,
        children: explicitChildren,
      });
    }
  }

  // Fallback: if no explicit menu items resolved, synthesize directly from Pages + Posts structure
  if (constructed.length === 0 && (visiblePages.length > 0 || visiblePosts.length > 0)) {
    constructed.push({
      id: 'cms-auto-home',
      label: 'Home',
      href: `${rel}index.html`,
      kind: 'link',
    });

    const rootPages = visiblePages.filter((p) => !p.parentId && cleanSlug(p.slug) !== 'index');
    for (const p of rootPages.slice(0, 6)) {
      const children = (childrenByParentPageId.get(p.id) || []).map((cp) => ({
        id: `cms-auto-cp-${cp.id}`,
        label: stripMacShortcuts(cp.title),
        href: `${rel}${cleanSlug(cp.slug)}.html`,
        description: stripMacShortcuts(cp.excerpt || '').slice(0, 110),
      }));
      constructed.push({
        id: `cms-auto-p-${p.id}`,
        label: stripMacShortcuts(p.title),
        href: `${rel}${cleanSlug(p.slug)}.html`,
        kind: children.length > 0 ? defaultKind : 'link',
        columns: children.length >= 4 ? 2 : 1,
        children,
      });
    }

    if (visiblePosts.length > 0) {
      constructed.push({
        id: 'cms-auto-posts',
        label: 'Articles',
        href: `${rel}index.html`,
        kind: defaultKind,
        featuredTitle: 'Latest Stories',
        featuredDescription: `Explore ${visiblePosts.length} published article${visiblePosts.length === 1 ? '' : 's'}.`,
        featuredHref: `${rel}index.html`,
        featuredCtaLabel: 'All posts',
        columns: visiblePosts.length >= 4 ? 2 : 1,
        children: visiblePosts.slice(0, 6).map((post) => ({
          id: `cms-auto-post-${post.id}`,
          label: stripMacShortcuts(post.title),
          href: `${rel}posts/${cleanSlug(post.slug)}.html`,
          description: stripMacShortcuts(post.excerpt || '').slice(0, 110),
        })),
      });
    }
  }

  const subLinkCount = constructed.reduce((sum, it) => sum + (it.children?.length || 0), 0);

  return {
    items: constructed,
    stats: {
      sourceMenuName: matchedMenu?.name || 'Auto-Generated Site Structure',
      topLevelCount: constructed.length,
      subLinkCount,
      publishedPagesCount: visiblePages.length,
      publishedPostsCount: visiblePosts.length,
      filteredHiddenCount,
      autoAttachedHierarchyCount,
    },
  };
}

function safeHref(href: string | undefined, relativePrefix = ''): string {
  const raw = String(href || '').trim();
  if (!raw) return '#';
  if (raw.startsWith('#') || raw.startsWith('mailto:')) return raw;
  if (/^https?:\/\//i.test(raw)) return sanitizeUrl(raw) || '#';
  if (relativePrefix && !raw.startsWith('/') && !raw.startsWith('../') && !raw.startsWith('./')) {
    return `${relativePrefix}${raw}`;
  }
  return sanitizeUrl(raw) || raw.replace(/["'<>`]/g, '');
}

export function renderMainMenuStaticHtml(
  input: Partial<MainMenuBlockConfig> | undefined,
  options?: {
    blockId?: string;
    menus?: MenuCollection[];
    pages?: PageEntry[];
    posts?: PostEntry[];
    categories?: CategoryItem[];
    siteSettings?: Partial<SiteSettings>;
    relativePrefix?: string;
    isSiteHeader?: boolean;
    extraActionsHtml?: string;
  }
): string {
  const cfg = normalizeMainMenuBlock(input);
  const rel = options?.relativePrefix || '';
  const safeId = `vsl-mm-${(options?.blockId || (options?.isSiteHeader ? 'site-top' : 'nav')).replace(/[^a-zA-Z0-9_-]/g, '')}`;

  let items = cfg.items;
  if (cfg.syncFromCmsMenu && (options?.menus?.length || options?.pages?.length || options?.posts?.length)) {
    const defKind = cfg.desktopMode === 'dropdown-panels' ? 'dropdown' : 'viewport-panel';
    const analyzed = analyzeCmsStructureForMenu({
      menus: options?.menus,
      pages: options?.pages,
      posts: options?.posts,
      categories: options?.categories,
      siteSettings: options?.siteSettings,
      cmsMenuId: cfg.cmsMenuId,
      relativePrefix: rel,
      defaultKind: defKind,
    });
    if (analyzed.items.length > 0) {
      items = analyzed.items;
    }
  }

  const chevronSvg = `<svg class="vsl-mm-chev" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;
  const subArrowSvg = `<svg class="vsl-mm-sub-arrow" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>`;
  const hamburgerSvg = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`;
  const closeSvg = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

  const viewportPanes: string[] = [];
  const desktopItemsHtml = items
    .map((item, idx) => {
      const hasChildren = Array.isArray(item.children) && item.children.length > 0;
      const effectiveMode =
        !hasChildren || item.kind === 'link'
          ? 'link'
          : cfg.desktopMode === 'navigation-viewport'
            ? 'viewport-panel'
            : cfg.desktopMode === 'dropdown-panels'
              ? 'dropdown'
              : item.kind;

      const label = escapeHtml(stripMacShortcuts(item.label));
      const href = escapeHtml(safeHref(item.href, rel));
      const targetAttr = item.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';

      if (effectiveMode === 'link') {
        return `<li class="vsl-mm-li"><a class="vsl-mm-link" href="${href}"${targetAttr}>${label}</a></li>`;
      }

      if (effectiveMode === 'viewport-panel') {
        const paneId = `${safeId}-pane-${idx}`;
        const cols = item.columns === 1 ? 1 : 2;
        const hasFeatured = Boolean(item.featuredTitle || item.featuredDescription);
        const linksHtml = (item.children || [])
          .map((ch) => {
            const cHref = escapeHtml(safeHref(ch.href, rel));
            const cTarget = ch.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
            const sep = ch.separatorBefore ? `<div class="vsl-mm-sep" role="separator"></div>` : '';
            const grp = ch.groupHeading ? `<div class="vsl-mm-group-lbl">${escapeHtml(stripMacShortcuts(ch.groupHeading))}</div>` : '';
            const badge = ch.badge ? `<span class="vsl-mm-badge">${escapeHtml(stripMacShortcuts(ch.badge))}</span>` : '';
            const desc = ch.description ? `<span class="vsl-mm-desc">${escapeHtml(stripMacShortcuts(ch.description))}</span>` : '';
            const nestedHtml =
              Array.isArray(ch.nestedLinks) && ch.nestedLinks.length > 0
                ? `<div class="vsl-mm-vp-nested">${ch.nestedLinks
                    .map(
                      (nl) =>
                        `<a class="vsl-mm-vp-nested-link" href="${escapeHtml(safeHref(nl.href, rel))}"${nl.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(stripMacShortcuts(nl.label))}</a>`
                    )
                    .join('')}</div>`
                : '';
            return `${sep}${grp}<div class="vsl-mm-vp-item"><a class="vsl-mm-vp-link" href="${cHref}"${cTarget}><span class="vsl-mm-vp-title">${escapeHtml(stripMacShortcuts(ch.label))}${badge}</span>${desc}</a>${nestedHtml}</div>`;
          })
          .join('');

        const featHtml = hasFeatured
          ? `<div class="vsl-mm-featured"><div><div class="vsl-mm-feat-title">${escapeHtml(stripMacShortcuts(item.featuredTitle || item.label))}</div>${item.featuredDescription ? `<p class="vsl-mm-feat-desc">${escapeHtml(stripMacShortcuts(item.featuredDescription))}</p>` : ''}</div>${item.featuredHref ? `<a class="vsl-mm-feat-cta" href="${escapeHtml(safeHref(item.featuredHref, rel))}">${escapeHtml(stripMacShortcuts(item.featuredCtaLabel || 'Explore'))} →</a>` : ''}</div>`
          : '';

        viewportPanes.push(
          `<div class="vsl-mm-vp-pane${hasFeatured ? ' has-featured' : ''}" id="${paneId}" data-mm-pane="${idx}" role="region" aria-label="${label} submenu">${featHtml}<div class="vsl-mm-vp-grid" style="--vsl-mm-cols:${cols}">${linksHtml}</div></div>`
        );

        return `<li class="vsl-mm-li"><button type="button" class="vsl-mm-trigger" data-mm-vp-trigger="${idx}" aria-expanded="false" aria-controls="${paneId}"><span>${label}</span>${chevronSvg}</button></li>`;
      }

      // Radix Dropdown Menu
      const ddId = `${safeId}-dd-${idx}`;
      const ddItemsHtml = (item.children || [])
        .map((ch, cIdx) => {
          const cHref = escapeHtml(safeHref(ch.href, rel));
          const cTarget = ch.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
          const sep = ch.separatorBefore ? `<div class="vsl-mm-dd-sep" role="separator"></div>` : '';
          const grp = ch.groupHeading ? `<div class="vsl-mm-dd-group">${escapeHtml(stripMacShortcuts(ch.groupHeading))}</div>` : '';
          const badge = ch.badge ? `<span class="vsl-mm-badge">${escapeHtml(stripMacShortcuts(ch.badge))}</span>` : '';
          const desc = ch.description ? `<span class="vsl-mm-dd-desc">${escapeHtml(stripMacShortcuts(ch.description))}</span>` : '';
          const hasNested = Array.isArray(ch.nestedLinks) && ch.nestedLinks.length > 0;

          if (hasNested) {
            const subId = `${ddId}-sub-${cIdx}`;
            const subLinks = (ch.nestedLinks || [])
              .map(
                (nl) =>
                  `<a class="vsl-mm-dd-item" role="menuitem" href="${escapeHtml(safeHref(nl.href, rel))}"${nl.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="vsl-mm-dd-row"><span>${escapeHtml(stripMacShortcuts(nl.label))}</span></span></a>`
              )
              .join('');
            return `${sep}${grp}<div class="vsl-mm-dd-subwrap" data-mm-dd-sub="true"><button type="button" class="vsl-mm-dd-item vsl-mm-dd-subtrigger" role="menuitem" aria-haspopup="menu" aria-expanded="false" aria-controls="${subId}"><span class="vsl-mm-dd-row"><span>${escapeHtml(stripMacShortcuts(ch.label))}${badge}</span>${subArrowSvg}</span>${desc}</button><div class="vsl-mm-dd-submenu" id="${subId}" role="menu">${subLinks}</div></div>`;
          }

          return `${sep}${grp}<a class="vsl-mm-dd-item" role="menuitem" href="${cHref}"${cTarget}><span class="vsl-mm-dd-row"><span>${escapeHtml(stripMacShortcuts(ch.label))}${badge}</span></span>${desc}</a>`;
        })
        .join('');

      return `<li class="vsl-mm-li is-dd-host" data-mm-dd-host="true"><button type="button" class="vsl-mm-trigger" data-mm-dd-trigger="${idx}" aria-haspopup="menu" aria-expanded="false" aria-controls="${ddId}"><span>${label}</span>${chevronSvg}</button><div class="vsl-mm-dropdown" id="${ddId}" role="menu" data-mm-dd-panel="${idx}">${ddItemsHtml}</div></li>`;
    })
    .join('');

  // Reka UI Mobile Drawer + Accordion Navigation
  const mobileItemsHtml = items
    .map((item, idx) => {
      const hasChildren = Array.isArray(item.children) && item.children.length > 0;
      const label = escapeHtml(stripMacShortcuts(item.label));
      const href = escapeHtml(safeHref(item.href, rel));
      const targetAttr = item.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';

      if (!hasChildren) {
        return `<li class="vsl-mm-mob-li"><a class="vsl-mm-mob-link" href="${href}"${targetAttr}>${label}</a></li>`;
      }

      const accId = `${safeId}-mob-acc-${idx}`;
      const subItems = (item.children || [])
        .map((ch) => {
          const cHref = escapeHtml(safeHref(ch.href, rel));
          const cTarget = ch.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
          const grp = ch.groupHeading ? `<div class="vsl-mm-mob-group">${escapeHtml(stripMacShortcuts(ch.groupHeading))}</div>` : '';
          const nested =
            Array.isArray(ch.nestedLinks) && ch.nestedLinks.length > 0
              ? `<div class="vsl-mm-mob-nested">${ch.nestedLinks
                  .map(
                    (nl) =>
                      `<a class="vsl-mm-mob-sublink is-nested" href="${escapeHtml(safeHref(nl.href, rel))}"${nl.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>↳ ${escapeHtml(stripMacShortcuts(nl.label))}</a>`
                  )
                  .join('')}</div>`
              : '';
          return `${grp}<a class="vsl-mm-mob-sublink" href="${cHref}"${cTarget}><span>${escapeHtml(stripMacShortcuts(ch.label))}</span>${ch.description ? `<small>${escapeHtml(stripMacShortcuts(ch.description))}</small>` : ''}</a>${nested}`;
        })
        .join('');

      return `<li class="vsl-mm-mob-li" data-mm-acc-item="true"><button type="button" class="vsl-mm-mob-acc-trigger" data-mm-acc-trigger="true" aria-expanded="false" aria-controls="${accId}"><span>${label}</span>${chevronSvg}</button><div class="vsl-mm-mob-acc-panel" id="${accId}" hidden>${subItems}</div></li>`;
    })
    .join('');

  const brandHtml = cfg.showBrand
    ? `<a class="vsl-mm-brand" href="${escapeHtml(safeHref(cfg.brandHref, rel))}">${escapeHtml(stripMacShortcuts(cfg.brandLabel || 'Site'))}</a>`
    : '';
  const navListHtml = `<ul class="vsl-mm-list" data-mm-list="true">${desktopItemsHtml}</ul>`;
  const ctaHtml =
    cfg.ctaLabel && cfg.ctaHref
      ? `<a class="vsl-mm-cta" href="${escapeHtml(safeHref(cfg.ctaHref, rel))}">${escapeHtml(stripMacShortcuts(cfg.ctaLabel))}</a>`
      : '';
  const actionsHtml = `<div class="vsl-mm-right">${options?.extraActionsHtml || ''}${ctaHtml}<button type="button" class="vsl-mm-burger" data-mm-burger="true" aria-label="Open navigation menu" aria-expanded="false" aria-controls="${safeId}-drawer">${hamburgerSvg}</button></div>`;

  // Independent 3-zone slot placement for CMS Title (Brand) & Navigation Menu
  const brandPos = cfg.brandPosition || 'left';
  const menuPos = cfg.menuPosition || 'center';
  const leftParts: string[] = [];
  const centerParts: string[] = [];
  const rightParts: string[] = [];

  const pushTo = (pos: MainMenuSlotPosition, html: string) => {
    if (!html) return;
    if (pos === 'left') leftParts.push(html);
    else if (pos === 'center') centerParts.push(html);
    else rightParts.push(html);
  };

  pushTo(brandPos, brandHtml);
  pushTo(menuPos, navListHtml);

  // Place site actions/burger on the right unless both brand & menu occupy right, or brand is right and center is occupied
  if (brandPos === 'right' && menuPos === 'right') {
    leftParts.unshift(actionsHtml);
  } else if (brandPos === 'right' && menuPos === 'center') {
    leftParts.unshift(actionsHtml);
  } else if (brandPos === 'center' && menuPos === 'right') {
    leftParts.unshift(actionsHtml);
  } else {
    rightParts.push(actionsHtml);
  }

  const viewportHtml =
    viewportPanes.length > 0
      ? `<div class="vsl-mm-viewport-wrap" data-mm-viewport-wrap="true"><div class="vsl-mm-indicator" data-mm-indicator="true" aria-hidden="true"></div><div class="vsl-mm-viewport" data-mm-viewport="true">${viewportPanes.join('')}</div></div>`
      : '';

  const styleVars = [
    `--vsl-mm-accent:${cfg.accentColor}`,
    `--vsl-mm-bg:${cfg.bgColor}`,
    `--vsl-mm-ink:${cfg.textColor}`,
    `--vsl-mm-dark-bg:${cfg.darkBgColor || '#0f172a'}`,
    `--vsl-mm-dark-ink:${cfg.darkTextColor || '#f8fafc'}`,
    `--vsl-mm-r:${cfg.borderRadiusPx}px`,
    `--vsl-mm-vp-w:${cfg.viewportWidthPx}px`,
  ].join(';');

  const classes = [
    'vsl-mm-root',
    `vsl-mm-surf-${cfg.surface}`,
    `vsl-mm-theme-${cfg.themeMode || 'auto'}`,
    `vsl-mm-ind-${cfg.indicatorStyle}`,
    `vsl-mm-brand-pos-${brandPos}`,
    `vsl-mm-menu-pos-${menuPos}`,
    cfg.sticky ? 'is-sticky' : '',
    cfg.fullWidth ? 'is-full-width' : '',
    options?.isSiteHeader ? 'is-site-header' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `<nav id="${safeId}" class="${classes}" data-vsl-main-menu="true" data-mm-bp="${cfg.mobileBreakpointPx}" data-mm-drawer-side="${escapeHtml(cfg.mobileDrawerSide)}" data-mm-acc-mode="${escapeHtml(cfg.mobileAccordionMode)}" data-mm-theme-mode="${escapeHtml(cfg.themeMode || 'auto')}" data-mm-brand-pos="${brandPos}" data-mm-menu-pos="${menuPos}" style="${styleVars}" aria-label="${options?.isSiteHeader ? 'Primary navigation' : 'Main menu navigation'}">
  <div class="vsl-mm-bar">
    <div class="vsl-mm-slot vsl-mm-slot-left">${leftParts.join('')}</div>
    <div class="vsl-mm-slot vsl-mm-slot-center">${centerParts.join('')}</div>
    <div class="vsl-mm-slot vsl-mm-slot-right">${rightParts.join('')}</div>
  </div>
  ${viewportHtml}
  <div class="vsl-mm-drawer-portal vsl-mm-theme-${cfg.themeMode || 'auto'}" id="${safeId}-drawer" data-mm-drawer="true" data-side="${escapeHtml(cfg.mobileDrawerSide)}" hidden>
    <div class="vsl-mm-drawer-backdrop" data-mm-drawer-close="true"></div>
    <div class="vsl-mm-drawer-panel" role="dialog" aria-modal="true" aria-label="Mobile navigation">
      <div class="vsl-mm-drawer-head">
        <span class="vsl-mm-drawer-title">${escapeHtml(stripMacShortcuts(cfg.brandLabel || 'Navigation'))}</span>
        <button type="button" class="vsl-mm-drawer-close" data-mm-drawer-close="true" aria-label="Close navigation menu">${closeSvg}</button>
      </div>
      <ul class="vsl-mm-mob-list">${mobileItemsHtml}</ul>
      ${ctaHtml ? `<div class="vsl-mm-drawer-foot">${ctaHtml}</div>` : ''}
    </div>
  </div>
</nav>`;
}

export function buildMainMenuStaticCss(): string {
  return `
/* Radix Navigation/Dropdown + Reka Mobile Drawer Main Menu (12 Styles + Light/Dark Adaptive) */
.vsl-mm-root {
  --vsl-mm-bg-eff: var(--vsl-mm-bg, #ffffff);
  --vsl-mm-ink-eff: var(--vsl-mm-ink, #0f172a);
  --vsl-mm-border-eff: rgba(148,163,184,0.28);
  position: relative;
  z-index: 40;
  margin: 1rem 0;
  font-family: inherit;
  color: var(--vsl-mm-ink-eff);
}
.vsl-mm-root.vsl-mm-theme-dark,
.vsl-mm-drawer-portal.vsl-mm-theme-dark,
html[data-theme="dark"] .vsl-mm-root.vsl-mm-theme-auto,
html.dark .vsl-mm-root.vsl-mm-theme-auto,
html[data-theme="dark"] .vsl-mm-drawer-portal.vsl-mm-theme-auto,
html.dark .vsl-mm-drawer-portal.vsl-mm-theme-auto {
  --vsl-mm-bg-eff: var(--vsl-mm-dark-bg, #0f172a);
  --vsl-mm-ink-eff: var(--vsl-mm-dark-ink, #f8fafc);
  --vsl-mm-border-eff: rgba(148,163,184,0.22);
}
@media (prefers-color-scheme: dark) {
  html:not([data-theme="light"]) .vsl-mm-root.vsl-mm-theme-auto,
  html:not([data-theme="light"]) .vsl-mm-drawer-portal.vsl-mm-theme-auto {
    --vsl-mm-bg-eff: var(--vsl-mm-dark-bg, #0f172a);
    --vsl-mm-ink-eff: var(--vsl-mm-dark-ink, #f8fafc);
    --vsl-mm-border-eff: rgba(148,163,184,0.22);
  }
}
.vsl-mm-root.is-site-header { margin: 0; padding: 0.5rem 1rem; }
.vsl-mm-root.is-site-header.is-full-width { padding: 0; }
.vsl-mm-root.is-sticky { position: sticky; top: 0; z-index: 60; }
.vsl-mm-root.is-full-width { width: 100vw; max-width: 100vw; margin-left: calc(50% - 50vw); margin-right: calc(50% - 50vw); }

.vsl-mm-bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 0.9rem;
  padding: 0.65rem 1.05rem;
  border-radius: var(--vsl-mm-r, 14px);
  color: var(--vsl-mm-ink-eff);
  transition: background-color .2s ease, border-color .2s ease, box-shadow .2s ease;
}
.vsl-mm-root.is-site-header:not(.is-full-width) .vsl-mm-bar { max-width: var(--max, 1180px); margin: 0 auto; }
.vsl-mm-root.is-site-header.is-full-width .vsl-mm-bar { border-radius: 0; padding-left: 1.5rem; padding-right: 1.5rem; }

.vsl-mm-slot { display: flex; align-items: center; gap: 0.85rem; min-width: 0; }
.vsl-mm-slot-left { justify-content: flex-start; }
.vsl-mm-slot-center { justify-content: center; }
.vsl-mm-slot-right { justify-content: flex-end; }
.vsl-mm-root.is-mobile-mode .vsl-mm-bar { display: flex; justify-content: space-between; }
.vsl-mm-root.is-mobile-mode .vsl-mm-slot-center:empty { display: none; }

/* 12 Distinct Surface Styles */
.vsl-mm-surf-solid .vsl-mm-bar { background: var(--vsl-mm-bg-eff); border: 1px solid var(--vsl-mm-border-eff); box-shadow: 0 10px 28px -18px rgba(15,23,42,0.22); }
.vsl-mm-surf-glass .vsl-mm-bar { background: color-mix(in srgb, var(--vsl-mm-bg-eff) 76%, transparent); backdrop-filter: blur(18px) saturate(165%); -webkit-backdrop-filter: blur(18px) saturate(165%); border: 1px solid var(--vsl-mm-border-eff); box-shadow: 0 12px 32px -20px rgba(15,23,42,0.28); }
.vsl-mm-surf-dark .vsl-mm-bar { background: var(--vsl-mm-dark-bg, #0b1120); color: var(--vsl-mm-dark-ink, #f8fafc); border: 1px solid rgba(148,163,184,0.2); box-shadow: 0 14px 36px -18px rgba(2,6,23,0.55); }
.vsl-mm-surf-bordered .vsl-mm-bar { background: color-mix(in srgb, var(--vsl-mm-bg-eff) 28%, transparent); border: 1.5px solid color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 42%, var(--vsl-mm-border-eff)); }
.vsl-mm-surf-minimal .vsl-mm-bar { background: transparent; border: none; border-bottom: 1px solid var(--vsl-mm-border-eff); border-radius: 0; box-shadow: none; }
.vsl-mm-surf-floating-pill .vsl-mm-bar { background: color-mix(in srgb, var(--vsl-mm-bg-eff) 92%, transparent); backdrop-filter: blur(14px); border: 1px solid var(--vsl-mm-border-eff); border-radius: 999px; padding: 0.55rem 1.25rem; box-shadow: 0 18px 42px -18px rgba(15,23,42,0.34); }
.vsl-mm-surf-gradient-aurora .vsl-mm-bar { background: linear-gradient(125deg, color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 18%, var(--vsl-mm-bg-eff)), var(--vsl-mm-bg-eff) 52%, color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 14%, var(--vsl-mm-bg-eff))); border: 1px solid color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 28%, var(--vsl-mm-border-eff)); box-shadow: 0 14px 36px -20px color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 45%, transparent); }
.vsl-mm-surf-elevated-card .vsl-mm-bar { background: var(--vsl-mm-bg-eff); border: 1px solid var(--vsl-mm-border-eff); box-shadow: 0 22px 46px -20px rgba(15,23,42,0.32), 0 4px 12px -4px rgba(15,23,42,0.1); }
.vsl-mm-surf-editorial-rule .vsl-mm-bar { background: var(--vsl-mm-bg-eff); border-top: 2px solid currentColor; border-bottom: 1px solid var(--vsl-mm-border-eff); border-left: none; border-right: none; border-radius: 0; padding: 0.8rem 0.6rem; }
.vsl-mm-surf-frosted-dock .vsl-mm-bar { background: color-mix(in srgb, var(--vsl-mm-bg-eff) 68%, transparent); backdrop-filter: blur(22px) saturate(180%); -webkit-backdrop-filter: blur(22px) saturate(180%); border: 1px solid rgba(255,255,255,0.28); box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), 0 16px 38px -18px rgba(15,23,42,0.35); }
.vsl-mm-surf-accent-bar .vsl-mm-bar { background: var(--vsl-mm-bg-eff); border: 1px solid var(--vsl-mm-border-eff); border-top: 3px solid var(--vsl-mm-accent, #2563eb); box-shadow: 0 12px 30px -18px rgba(15,23,42,0.22); }
.vsl-mm-surf-translucent-ribbon .vsl-mm-bar { background: color-mix(in srgb, var(--vsl-mm-bg-eff) 58%, transparent); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom: 1px solid var(--vsl-mm-border-eff); border-radius: 0; }

.vsl-mm-brand { font-weight: 800; font-size: 1.04rem; text-decoration: none; color: inherit; letter-spacing: -0.02em; white-space: nowrap; }
.vsl-mm-list { display: flex; align-items: center; gap: 0.25rem; list-style: none; margin: 0; padding: 0; flex-wrap: wrap; }
.vsl-mm-li { position: relative; }
.vsl-mm-link, .vsl-mm-trigger { display: inline-flex; align-items: center; gap: 0.32rem; padding: 0.45rem 0.78rem; border-radius: 9px; font-size: 0.88rem; font-weight: 600; color: inherit; text-decoration: none; background: transparent; border: none; cursor: pointer; transition: background-color .16s ease, color .16s ease; white-space: nowrap; }
.vsl-mm-link:hover, .vsl-mm-trigger:hover, .vsl-mm-trigger[aria-expanded="true"] { background: color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 14%, transparent); color: var(--vsl-mm-accent, #2563eb); }
.vsl-mm-ind-underline .vsl-mm-trigger[aria-expanded="true"] { background: transparent; box-shadow: inset 0 -2px 0 var(--vsl-mm-accent, #2563eb); border-radius: 4px 4px 0 0; }
.vsl-mm-ind-pill .vsl-mm-trigger[aria-expanded="true"] { background: var(--vsl-mm-accent, #2563eb); color: #ffffff; }
.vsl-mm-chev { transition: transform .2s cubic-bezier(0.22, 1, 0.36, 1); }
.vsl-mm-trigger[aria-expanded="true"] .vsl-mm-chev { transform: rotate(180deg); }
.vsl-mm-right { display: flex; align-items: center; gap: 0.6rem; }
.vsl-mm-cta { display: inline-flex; align-items: center; justify-content: center; padding: 0.46rem 0.95rem; border-radius: 9px; font-size: 0.84rem; font-weight: 600; background: var(--vsl-mm-accent, #2563eb); color: #fff; text-decoration: none; white-space: nowrap; transition: filter .16s ease; }
.vsl-mm-cta:hover { filter: brightness(1.08); }
.vsl-mm-burger { display: none; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; border: 1px solid var(--vsl-mm-border-eff); background: transparent; color: inherit; cursor: pointer; }
.vsl-mm-root.is-mobile-mode .vsl-mm-list { display: none; }
.vsl-mm-root.is-mobile-mode .vsl-mm-burger { display: inline-flex; }
.vsl-mm-root.is-mobile-mode .vsl-mm-right > .vsl-mm-cta { display: none; }

/* Radix Navigation Shared Animated Viewport */
.vsl-mm-viewport-wrap { position: absolute; left: 50%; top: calc(100% + 8px); transform: translateX(-50%) translateY(6px); opacity: 0; pointer-events: none; z-index: 80; transition: opacity .18s ease, transform .2s cubic-bezier(0.22, 1, 0.36, 1); }
.vsl-mm-viewport-wrap.is-open { opacity: 1; pointer-events: auto; transform: translateX(-50%) translateY(0); }
.vsl-mm-indicator { position: absolute; top: -6px; left: var(--vsl-mm-ind-x, 50%); width: 12px; height: 12px; background: var(--vsl-mm-bg-eff); border-left: 1px solid var(--vsl-mm-border-eff); border-top: 1px solid var(--vsl-mm-border-eff); transform: translateX(-50%) rotate(45deg); transition: left .22s cubic-bezier(0.22, 1, 0.36, 1); }
.vsl-mm-ind-none .vsl-mm-indicator, .vsl-mm-ind-underline .vsl-mm-indicator, .vsl-mm-ind-pill .vsl-mm-indicator { display: none; }
.vsl-mm-viewport { width: min(92vw, var(--vsl-mm-vp-w, 540px)); border-radius: var(--vsl-mm-r, 14px); background: var(--vsl-mm-bg-eff); color: var(--vsl-mm-ink-eff); border: 1px solid var(--vsl-mm-border-eff); box-shadow: 0 24px 56px -18px rgba(15,23,42,0.34); overflow: hidden; }
.vsl-mm-surf-dark .vsl-mm-viewport, .vsl-mm-surf-dark .vsl-mm-indicator, .vsl-mm-surf-dark .vsl-mm-dropdown, .vsl-mm-surf-dark .vsl-mm-dd-submenu { background: var(--vsl-mm-dark-bg, #0b1120); color: var(--vsl-mm-dark-ink, #f8fafc); border-color: rgba(148,163,184,0.24); }
.vsl-mm-vp-pane { display: none; padding: 14px; gap: 14px; animation: vslMmFade .18s ease both; }
.vsl-mm-vp-pane.is-active { display: grid; grid-template-columns: 1fr; }
.vsl-mm-vp-pane.has-featured { grid-template-columns: 185px minmax(0, 1fr); }
.vsl-mm-vp-grid { display: grid; grid-template-columns: repeat(var(--vsl-mm-cols, 2), minmax(0, 1fr)); gap: 6px; align-content: start; }
.vsl-mm-vp-link { display: block; padding: 9px 10px; border-radius: 9px; text-decoration: none; color: inherit; transition: background-color .15s ease; }
.vsl-mm-vp-link:hover { background: color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 12%, transparent); }
.vsl-mm-vp-title { display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; }
.vsl-mm-desc { display: block; font-size: 0.74rem; opacity: 0.72; margin-top: 2px; line-height: 1.35; }
.vsl-mm-badge { font-size: 0.65rem; font-weight: 700; padding: 1px 6px; border-radius: 999px; background: color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 16%, transparent); color: var(--vsl-mm-accent, #2563eb); }
.vsl-mm-group-lbl { grid-column: 1 / -1; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.55; padding: 4px 10px 0; }
.vsl-mm-sep { grid-column: 1 / -1; height: 1px; background: var(--vsl-mm-border-eff); margin: 4px 6px; }
.vsl-mm-vp-nested { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 10px 4px; }
.vsl-mm-vp-nested-link { font-size: 0.72rem; padding: 2px 7px; border-radius: 6px; text-decoration: none; color: var(--vsl-mm-accent, #2563eb); background: color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 12%, transparent); }
.vsl-mm-featured { border-radius: 10px; padding: 14px; background: linear-gradient(155deg, color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 18%, transparent), color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 5%, transparent)); border: 1px solid color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 24%, transparent); display: flex; flex-direction: column; justify-content: space-between; gap: 10px; }
.vsl-mm-feat-title { font-size: 0.88rem; font-weight: 700; }
.vsl-mm-feat-desc { font-size: 0.74rem; opacity: 0.78; margin: 4px 0 0; line-height: 1.4; }
.vsl-mm-feat-cta { font-size: 0.76rem; font-weight: 700; color: var(--vsl-mm-accent, #2563eb); text-decoration: none; }

/* Radix Dropdown Menu + Nested Sub-Menus */
.vsl-mm-dropdown { position: absolute; left: 0; top: calc(100% + 8px); min-width: 230px; padding: 6px; border-radius: 12px; background: var(--vsl-mm-bg-eff); color: var(--vsl-mm-ink-eff); border: 1px solid var(--vsl-mm-border-eff); box-shadow: 0 22px 46px -16px rgba(15,23,42,0.34); opacity: 0; pointer-events: none; transform: translateY(6px); transition: opacity .15s ease, transform .18s cubic-bezier(0.22, 1, 0.36, 1); z-index: 85; }
.vsl-mm-dropdown.is-open { opacity: 1; pointer-events: auto; transform: translateY(0); }
.vsl-mm-dd-group { font-size: 0.67rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.54; padding: 6px 9px 3px; }
.vsl-mm-dd-sep { height: 1px; background: var(--vsl-mm-border-eff); margin: 5px 4px; }
.vsl-mm-dd-item { display: block; width: 100%; text-align: left; padding: 7px 10px; border-radius: 8px; border: none; background: transparent; color: inherit; text-decoration: none; font-size: 0.83rem; font-weight: 500; cursor: pointer; transition: background-color .14s ease, color .14s ease; }
.vsl-mm-dd-item:hover, .vsl-mm-dd-item:focus-visible { background: color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 14%, transparent); color: var(--vsl-mm-accent, #2563eb); outline: none; }
.vsl-mm-dd-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.vsl-mm-dd-desc { display: block; font-size: 0.72rem; opacity: 0.68; margin-top: 1px; }
.vsl-mm-dd-subwrap { position: relative; }
.vsl-mm-dd-submenu { position: absolute; left: calc(100% + 6px); top: -6px; min-width: 196px; padding: 6px; border-radius: 12px; background: var(--vsl-mm-bg-eff); color: var(--vsl-mm-ink-eff); border: 1px solid var(--vsl-mm-border-eff); box-shadow: 0 20px 44px -16px rgba(15,23,42,0.34); opacity: 0; pointer-events: none; transform: translateX(4px); transition: opacity .15s ease, transform .16s ease; z-index: 90; }
.vsl-mm-dd-subwrap.is-sub-open > .vsl-mm-dd-submenu { opacity: 1; pointer-events: auto; transform: translateX(0); }

/* Reka Mobile Slide-Out Drawer + Accordion (Body-Portaled) */
.vsl-mm-drawer-portal { --vsl-mm-bg-eff: var(--vsl-mm-bg, #ffffff); --vsl-mm-ink-eff: var(--vsl-mm-ink, #0f172a); position: fixed; inset: 0; z-index: 99990; display: flex; }
.vsl-mm-drawer-portal[hidden] { display: none !important; }
.vsl-mm-drawer-backdrop { position: absolute; inset: 0; background: rgba(2,6,23,0.62); backdrop-filter: blur(4px); }
.vsl-mm-drawer-panel { position: relative; z-index: 2; width: min(86vw, 340px); height: 100%; background: var(--vsl-mm-bg-eff); color: var(--vsl-mm-ink-eff); box-shadow: 0 24px 64px rgba(2,6,23,0.45); display: flex; flex-direction: column; overflow-y: auto; padding: 16px; animation: vslMmDrawerIn .22s cubic-bezier(0.22, 1, 0.36, 1) both; }
.vsl-mm-drawer-portal[data-side="right"] { justify-content: flex-end; }
.vsl-mm-drawer-portal[data-side="left"] { justify-content: flex-start; }
.vsl-mm-drawer-portal[data-side="top"] { align-items: flex-start; }
.vsl-mm-drawer-portal[data-side="top"] .vsl-mm-drawer-panel { width: 100%; height: auto; max-height: 82vh; border-bottom-left-radius: 18px; border-bottom-right-radius: 18px; }
.vsl-mm-drawer-head { display: flex; align-items: center; justify-content: space-between; padding-bottom: 12px; border-bottom: 1px solid rgba(148,163,184,0.22); margin-bottom: 10px; }
.vsl-mm-drawer-title { font-weight: 800; font-size: 1rem; }
.vsl-mm-drawer-close { width: 36px; height: 36px; border-radius: 9px; border: 1px solid rgba(148,163,184,0.3); background: transparent; color: inherit; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.vsl-mm-mob-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.vsl-mm-mob-link, .vsl-mm-mob-acc-trigger { width: 100%; display: flex; align-items: center; justify-content: space-between; padding: 11px 10px; border-radius: 10px; font-size: 0.94rem; font-weight: 600; color: inherit; text-decoration: none; background: transparent; border: none; cursor: pointer; text-align: left; }
.vsl-mm-mob-link:hover, .vsl-mm-mob-acc-trigger:hover { background: color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 12%, transparent); }
.vsl-mm-mob-acc-trigger[aria-expanded="true"] .vsl-mm-chev { transform: rotate(180deg); }
.vsl-mm-mob-acc-panel { padding: 4px 0 8px 12px; border-left: 2px solid color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 32%, transparent); margin-left: 10px; display: flex; flex-direction: column; gap: 4px; }
.vsl-mm-mob-acc-panel[hidden] { display: none; }
.vsl-mm-mob-group { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.55; padding: 6px 8px 2px; }
.vsl-mm-mob-sublink { display: flex; flex-direction: column; padding: 7px 10px; border-radius: 8px; text-decoration: none; color: inherit; font-size: 0.86rem; font-weight: 500; }
.vsl-mm-mob-sublink:hover { background: color-mix(in srgb, var(--vsl-mm-accent, #2563eb) 12%, transparent); }
.vsl-mm-mob-sublink small { font-size: 0.74rem; opacity: 0.68; }
.vsl-mm-mob-sublink.is-nested { padding-left: 18px; font-size: 0.82rem; opacity: 0.88; }
.vsl-mm-drawer-foot { margin-top: auto; padding-top: 14px; border-top: 1px solid rgba(148,163,184,0.2); }
.vsl-mm-drawer-foot .vsl-mm-cta { width: 100%; padding: 0.65rem 1rem; }
@keyframes vslMmFade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
@keyframes vslMmDrawerIn { from { opacity: 0; transform: translateX(18px); } to { opacity: 1; transform: translateX(0); } }
`;
}

export function buildMainMenuStaticJs(): string {
  return `
  // Radix Navigation Menu + Radix Dropdown Menu + Reka Mobile Nav Drawer
  document.querySelectorAll('[data-vsl-main-menu="true"]').forEach(function(nav) {
    var bp = parseInt(nav.getAttribute('data-mm-bp') || '820', 10) || 820;
    var accMode = nav.getAttribute('data-mm-acc-mode') || 'single';
    var vpWrap = nav.querySelector('[data-mm-viewport-wrap="true"]');
    var vpIndicator = nav.querySelector('[data-mm-indicator="true"]');
    var vpTriggers = Array.prototype.slice.call(nav.querySelectorAll('[data-mm-vp-trigger]'));
    var vpPanes = Array.prototype.slice.call(nav.querySelectorAll('[data-mm-pane]'));
    var ddHosts = Array.prototype.slice.call(nav.querySelectorAll('[data-mm-dd-host="true"]'));
    var burger = nav.querySelector('[data-mm-burger="true"]');
    var drawer = nav.querySelector('[data-mm-drawer="true"]');
    var closeTimer = 0;

    // Portal mobile drawer to document.body while forwarding Light & Dark CSS variables
    if (drawer && drawer.parentNode !== document.body) {
      var cs = window.getComputedStyle(nav);
      drawer.style.setProperty('--vsl-mm-bg', cs.getPropertyValue('--vsl-mm-bg') || '#ffffff');
      drawer.style.setProperty('--vsl-mm-ink', cs.getPropertyValue('--vsl-mm-ink') || '#0f172a');
      drawer.style.setProperty('--vsl-mm-dark-bg', cs.getPropertyValue('--vsl-mm-dark-bg') || '#0f172a');
      drawer.style.setProperty('--vsl-mm-dark-ink', cs.getPropertyValue('--vsl-mm-dark-ink') || '#f8fafc');
      drawer.style.setProperty('--vsl-mm-accent', cs.getPropertyValue('--vsl-mm-accent') || '#2563eb');
      if (nav.classList.contains('vsl-mm-surf-dark')) {
        drawer.classList.add('vsl-mm-theme-dark');
      }
      document.body.appendChild(drawer);
    }

    function syncResponsive() {
      var isMob = window.innerWidth <= bp;
      nav.classList.toggle('is-mobile-mode', isMob);
      if (isMob) { closeViewport(); closeAllDropdowns(); }
    }

    function closeViewport() {
      if (vpWrap) vpWrap.classList.remove('is-open');
      vpTriggers.forEach(function(b) { b.setAttribute('aria-expanded', 'false'); });
      vpPanes.forEach(function(p) { p.classList.remove('is-active'); });
    }

    function openViewport(idx, btn) {
      clearTimeout(closeTimer);
      closeAllDropdowns();
      vpTriggers.forEach(function(b) { b.setAttribute('aria-expanded', b === btn ? 'true' : 'false'); });
      vpPanes.forEach(function(p) {
        p.classList.toggle('is-active', p.getAttribute('data-mm-pane') === String(idx));
      });
      if (vpWrap) {
        vpWrap.classList.add('is-open');
        if (vpIndicator && btn) {
          var bRect = btn.getBoundingClientRect();
          var wRect = vpWrap.getBoundingClientRect();
          var relX = Math.max(24, Math.min(wRect.width - 24, (bRect.left + bRect.width / 2) - wRect.left));
          vpIndicator.style.setProperty('--vsl-mm-ind-x', relX.toFixed(1) + 'px');
        }
      }
    }

    function closeAllDropdowns() {
      ddHosts.forEach(function(host) {
        var tr = host.querySelector('[data-mm-dd-trigger]');
        var pn = host.querySelector('[data-mm-dd-panel]');
        if (tr) tr.setAttribute('aria-expanded', 'false');
        if (pn) pn.classList.remove('is-open');
        host.querySelectorAll('[data-mm-dd-sub="true"]').forEach(function(s) {
          s.classList.remove('is-sub-open');
          var st = s.querySelector('.vsl-mm-dd-subtrigger');
          if (st) st.setAttribute('aria-expanded', 'false');
        });
      });
    }

    vpTriggers.forEach(function(btn) {
      var idx = btn.getAttribute('data-mm-vp-trigger');
      btn.addEventListener('pointerenter', function() {
        if (!nav.classList.contains('is-mobile-mode')) openViewport(idx, btn);
      });
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        var isOpen = btn.getAttribute('aria-expanded') === 'true';
        if (isOpen) closeViewport(); else openViewport(idx, btn);
      });
    });

    if (vpWrap) {
      vpWrap.addEventListener('pointerenter', function() { clearTimeout(closeTimer); });
      vpWrap.addEventListener('pointerleave', function() {
        closeTimer = setTimeout(closeViewport, 160);
      });
    }
    nav.addEventListener('pointerleave', function() {
      closeTimer = setTimeout(closeViewport, 180);
    });

    ddHosts.forEach(function(host) {
      var tr = host.querySelector('[data-mm-dd-trigger]');
      var pn = host.querySelector('[data-mm-dd-panel]');
      if (!tr || !pn) return;
      tr.addEventListener('click', function(e) {
        e.preventDefault();
        var wasOpen = pn.classList.contains('is-open');
        closeViewport();
        closeAllDropdowns();
        if (!wasOpen) {
          pn.classList.add('is-open');
          tr.setAttribute('aria-expanded', 'true');
        }
      });
      host.querySelectorAll('[data-mm-dd-sub="true"]').forEach(function(sub) {
        var subBtn = sub.querySelector('.vsl-mm-dd-subtrigger');
        sub.addEventListener('pointerenter', function() {
          sub.classList.add('is-sub-open');
          if (subBtn) subBtn.setAttribute('aria-expanded', 'true');
        });
        sub.addEventListener('pointerleave', function() {
          sub.classList.remove('is-sub-open');
          if (subBtn) subBtn.setAttribute('aria-expanded', 'false');
        });
        if (subBtn) {
          subBtn.addEventListener('click', function(e) {
            e.preventDefault();
            var next = !sub.classList.contains('is-sub-open');
            sub.classList.toggle('is-sub-open', next);
            subBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
          });
        }
      });
    });

    // Keyboard navigation (ArrowLeft / ArrowRight / Escape — no Mac shortcuts)
    var topFocusables = Array.prototype.slice.call(nav.querySelectorAll('.vsl-mm-list > .vsl-mm-li > a, .vsl-mm-list > .vsl-mm-li > button'));
    topFocusables.forEach(function(el, i) {
      el.addEventListener('keydown', function(e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); topFocusables[(i + 1) % topFocusables.length].focus(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); topFocusables[(i - 1 + topFocusables.length) % topFocusables.length].focus(); }
        if (e.key === 'Escape') { closeViewport(); closeAllDropdowns(); }
      });
    });

    function setDrawerOpen(open) {
      if (!drawer) return;
      drawer.hidden = !open;
      if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.documentElement.style.overflow = open ? 'hidden' : '';
    }

    if (burger && drawer) {
      burger.addEventListener('click', function() { setDrawerOpen(drawer.hidden); });
      drawer.querySelectorAll('[data-mm-drawer-close="true"]').forEach(function(c) {
        c.addEventListener('click', function() { setDrawerOpen(false); });
      });
      var accTriggers = Array.prototype.slice.call(drawer.querySelectorAll('[data-mm-acc-trigger="true"]'));
      accTriggers.forEach(function(tr) {
        tr.addEventListener('click', function() {
          var targetId = tr.getAttribute('aria-controls');
          var panel = targetId ? document.getElementById(targetId) : null;
          var nextOpen = tr.getAttribute('aria-expanded') !== 'true';
          if (accMode === 'single' && nextOpen) {
            accTriggers.forEach(function(other) {
              if (other !== tr) {
                other.setAttribute('aria-expanded', 'false');
                var oid = other.getAttribute('aria-controls');
                var op = oid ? document.getElementById(oid) : null;
                if (op) op.hidden = true;
              }
            });
          }
          tr.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
          if (panel) panel.hidden = !nextOpen;
        });
      });
    }

    document.addEventListener('click', function(e) {
      if (!nav.contains(e.target)) { closeViewport(); closeAllDropdowns(); }
    });
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        closeViewport();
        closeAllDropdowns();
        if (drawer && !drawer.hidden) setDrawerOpen(false);
      }
    });
    window.addEventListener('resize', syncResponsive, { passive: true });
    syncResponsive();
  });
`;
}
