import type { ContentBlock, MenuCollection, MenuItemNode, PageEntry } from '../types/cms';

export interface StructureNodePosition {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StructureEdge {
  id: string;
  fromId: string;
  toId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'root-menu' | 'menu-submenu' | 'menu-page' | 'page-child';
  removableMenuItemId?: string;
  detachPageId?: string;
}

export function getPrimaryHeaderMenu(menus: MenuCollection[]): MenuCollection {
  const existing = menus.find((m) => m.position === 'header') || menus[0];
  if (existing) return existing;
  return {
    id: 'menu-header',
    name: 'Primary Header',
    position: 'header',
    subMenuStyle: 'dropdown',
    items: [],
  };
}

export function cloneMenuItems(items: MenuItemNode[]): MenuItemNode[] {
  return (items || []).map((item, idx) => ({
    ...item,
    order: typeof item.order === 'number' ? item.order : idx + 1,
    children: Array.isArray(item.children) ? cloneMenuItems(item.children) : [],
  }));
}

export function normalizeMenuOrders(items: MenuItemNode[]): MenuItemNode[] {
  return items.map((item, idx) => ({
    ...item,
    order: idx + 1,
    children: item.children ? normalizeMenuOrders(item.children) : [],
  }));
}

export function findMenuNodeById(items: MenuItemNode[], id: string): MenuItemNode | null {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children?.length) {
      const found = findMenuNodeById(item.children, id);
      if (found) return found;
    }
  }
  return null;
}

export function containsMenuNodeId(node: MenuItemNode, candidateId: string): boolean {
  if (node.id === candidateId) return true;
  if (!node.children?.length) return false;
  return node.children.some((c) => containsMenuNodeId(c, candidateId));
}

export function extractMenuNodeById(
  items: MenuItemNode[],
  id: string
): { extracted: MenuItemNode | null; remaining: MenuItemNode[] } {
  let extracted: MenuItemNode | null = null;
  const remaining: MenuItemNode[] = [];

  for (const item of items) {
    if (item.id === id) {
      extracted = { ...item, children: cloneMenuItems(item.children || []) };
      continue;
    }
    const childResult = extractMenuNodeById(item.children || [], id);
    if (childResult.extracted) {
      extracted = childResult.extracted;
    }
    remaining.push({
      ...item,
      children: childResult.remaining,
    });
  }

  return { extracted, remaining: normalizeMenuOrders(remaining) };
}

export function updatePrimaryHeaderMenus(
  menus: MenuCollection[],
  nextItems: MenuItemNode[]
): MenuCollection[] {
  const header = getPrimaryHeaderMenu(menus);
  const exists = menus.some((m) => m.id === header.id);
  const normalized = normalizeMenuOrders(nextItems);
  if (!exists) {
    return [{ ...header, items: normalized }, ...menus];
  }
  return menus.map((m) => (m.id === header.id ? { ...m, items: normalized } : m));
}

/**
 * Adds a new menu item (when parentMenuItemId is null) or sub-menu item (under parentMenuItemId).
 */
export function addMenuBranchNode(
  menus: MenuCollection[],
  parentMenuItemId: string | null,
  nodeInput: {
    id?: string;
    label: string;
    linkType: MenuItemNode['linkType'];
    target: string;
    description?: string;
  }
): { menus: MenuCollection[]; created: MenuItemNode } {
  const header = getPrimaryHeaderMenu(menus);
  const cloned = cloneMenuItems(header.items);
  const created: MenuItemNode = {
    id: nodeInput.id || `mi-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    label: nodeInput.label.trim() || 'New Menu Item',
    linkType: nodeInput.linkType,
    target: nodeInput.target.trim() || '/',
    openInNewTab: false,
    order: 999,
    description: nodeInput.description?.trim() || '',
    children: [],
  };

  if (!parentMenuItemId) {
    cloned.push(created);
    return { menus: updatePrimaryHeaderMenus(menus, cloned), created };
  }

  let inserted = false;
  const attach = (list: MenuItemNode[]): MenuItemNode[] =>
    list.map((item) => {
      if (item.id === parentMenuItemId) {
        inserted = true;
        return {
          ...item,
          children: [...(item.children || []), created],
        };
      }
      if (item.children?.length) {
        return { ...item, children: attach(item.children) };
      }
      return item;
    });

  const next = attach(cloned);
  if (!inserted) {
    next.push(created);
  }
  return { menus: updatePrimaryHeaderMenus(menus, next), created };
}

/**
 * Removes a menu or sub-menu node cleanly by ID.
 */
export function removeMenuBranchNode(menus: MenuCollection[], itemId: string): MenuCollection[] {
  const header = getPrimaryHeaderMenu(menus);
  const { remaining } = extractMenuNodeById(cloneMenuItems(header.items), itemId);
  return updatePrimaryHeaderMenus(menus, remaining);
}

/**
 * Moves an existing menu or sub-menu node to a new parent branch (or root when targetParentId === null).
 * Prevents cycles (cannot drop a node onto itself or any of its descendants).
 */
export function moveMenuBranchNode(
  menus: MenuCollection[],
  sourceItemId: string,
  targetParentId: string | null
): MenuCollection[] {
  if (sourceItemId === targetParentId) return menus;
  const header = getPrimaryHeaderMenu(menus);
  const cloned = cloneMenuItems(header.items);
  const sourceNode = findMenuNodeById(cloned, sourceItemId);
  if (!sourceNode) return menus;
  if (targetParentId && containsMenuNodeId(sourceNode, targetParentId)) {
    return menus;
  }

  const { extracted, remaining } = extractMenuNodeById(cloned, sourceItemId);
  if (!extracted) return menus;

  if (!targetParentId) {
    remaining.push(extracted);
    return updatePrimaryHeaderMenus(menus, remaining);
  }

  let placed = false;
  const place = (list: MenuItemNode[]): MenuItemNode[] =>
    list.map((item) => {
      if (item.id === targetParentId) {
        placed = true;
        return {
          ...item,
          children: [...(item.children || []), extracted],
        };
      }
      if (item.children?.length) {
        return { ...item, children: place(item.children) };
      }
      return item;
    });

  const next = place(remaining);
  if (!placed) {
    next.push(extracted);
  }
  return updatePrimaryHeaderMenus(menus, next);
}

/**
 * Resolves the PageEntry (if any) that a MenuItemNode links to.
 */
export function resolveLinkedPageForMenuItem(
  item: MenuItemNode,
  pages: PageEntry[]
): PageEntry | null {
  if (item.linkType === 'page') {
    const cleanTarget = String(item.target || '').replace(/^\/+|\/+$/g, '').replace(/\.html$/i, '');
    return (
      pages.find(
        (p) =>
          p.slug === cleanTarget ||
          p.id === cleanTarget ||
          ((cleanTarget === '' || cleanTarget === 'index') && (p.slug === 'index' || p.slug === 'home'))
      ) || null
    );
  }
  if (item.linkType === 'blog') {
    return pages.find((p) => p.slug === 'index' || p.slug === 'home') || null;
  }
  return null;
}

/**
 * Links an existing Page onto a menu branch (creates a new menu/sub-menu link if not already present,
 * or moves an existing link for that page into the target menu branch).
 */
export function linkPageToMenuBranch(
  menus: MenuCollection[],
  page: PageEntry,
  targetParentMenuItemId: string | null
): MenuCollection[] {
  const header = getPrimaryHeaderMenu(menus);
  const cloned = cloneMenuItems(header.items);

  // Check if a menu node already points to this page
  const findExistingPageMenuId = (list: MenuItemNode[]): string | null => {
    for (const item of list) {
      if (item.linkType === 'page' && item.target === page.slug) return item.id;
      if (item.children?.length) {
        const nested = findExistingPageMenuId(item.children);
        if (nested) return nested;
      }
    }
    return null;
  };

  const existingId = findExistingPageMenuId(cloned);
  if (existingId) {
    if (existingId === targetParentMenuItemId) return menus;
    return moveMenuBranchNode(menus, existingId, targetParentMenuItemId);
  }

  return addMenuBranchNode(menus, targetParentMenuItemId, {
    label: page.title || page.slug,
    linkType: 'page',
    target: page.slug,
    description: page.excerpt || '',
  }).menus;
}

/**
 * Checks whether candidateAncestorId is an ancestor of pageId in the page hierarchy.
 */
export function isPageAncestor(
  pages: PageEntry[],
  candidateAncestorId: string,
  pageId: string
): boolean {
  const byId = new Map(pages.map((p) => [p.id, p]));
  let cursor = byId.get(pageId);
  const visited = new Set<string>();
  while (cursor && cursor.parentId) {
    if (cursor.parentId === candidateAncestorId) return true;
    if (visited.has(cursor.parentId)) break;
    visited.add(cursor.parentId);
    cursor = byId.get(cursor.parentId);
  }
  return false;
}

/**
 * Moves a Page to a new parent Page branch (or detaches to top-level when newParentId === null).
 * Prevents self-parenting and ancestor cycles.
 */
export function reparentPageNode(
  pages: PageEntry[],
  pageId: string,
  newParentId: string | null
): PageEntry[] {
  if (pageId === newParentId) return pages;
  const moving = pages.find((p) => p.id === pageId);
  if (!moving || moving.is404) return pages;

  if (newParentId) {
    const target = pages.find((p) => p.id === newParentId);
    if (!target || target.is404) return pages;
    if (isPageAncestor(pages, pageId, newParentId)) return pages;
  }

  const now = new Date().toISOString();
  const siblingOrders = pages
    .filter((p) => p.id !== pageId && p.parentId === newParentId)
    .map((p) => p.order || 0);
  const nextOrder = siblingOrders.length > 0 ? Math.max(...siblingOrders) + 1 : 1;

  return pages.map((p) =>
    p.id === pageId
      ? {
          ...p,
          parentId: newParentId,
          order: nextOrder,
          updatedAt: now,
        }
      : p
  );
}

/**
 * Moves one or more ContentBlocks from sourcePageId into targetPageId (or reorders within the same page).
 */
export function moveBlocksBetweenPages(
  pages: PageEntry[],
  sourcePageId: string,
  targetPageId: string,
  blockIds: string[],
  insertIndex?: number
): { pages: PageEntry[]; movedCount: number } {
  const idSet = new Set(blockIds.filter(Boolean));
  if (idSet.size === 0) return { pages, movedCount: 0 };

  const sourcePage = pages.find((p) => p.id === sourcePageId);
  const targetPage = pages.find((p) => p.id === targetPageId);
  if (!sourcePage || !targetPage) return { pages, movedCount: 0 };

  const blocksToMove: ContentBlock[] = [];
  const remainingSourceBlocks: ContentBlock[] = [];

  for (const blk of sourcePage.blocks || []) {
    if (idSet.has(blk.id)) {
      blocksToMove.push(JSON.parse(JSON.stringify(blk)) as ContentBlock);
    } else {
      remainingSourceBlocks.push(blk);
    }
  }

  if (blocksToMove.length === 0) return { pages, movedCount: 0 };

  const now = new Date().toISOString();

  if (sourcePageId === targetPageId) {
    const clampedIdx =
      typeof insertIndex === 'number'
        ? Math.max(0, Math.min(remainingSourceBlocks.length, insertIndex))
        : remainingSourceBlocks.length;
    const reordered = [
      ...remainingSourceBlocks.slice(0, clampedIdx),
      ...blocksToMove,
      ...remainingSourceBlocks.slice(clampedIdx),
    ];
    return {
      movedCount: blocksToMove.length,
      pages: pages.map((p) =>
        p.id === sourcePageId ? { ...p, blocks: reordered, updatedAt: now } : p
      ),
    };
  }

  const existingTargetIds = new Set((targetPage.blocks || []).map((b) => b.id));
  const safeMovedBlocks = blocksToMove.map((blk, i) =>
    existingTargetIds.has(blk.id)
      ? { ...blk, id: `${blk.id}-mv-${Date.now().toString(36)}-${i}` }
      : blk
  );

  const targetBlocks = [...(targetPage.blocks || [])];
  const clampedIdx =
    typeof insertIndex === 'number'
      ? Math.max(0, Math.min(targetBlocks.length, insertIndex))
      : targetBlocks.length;
  targetBlocks.splice(clampedIdx, 0, ...safeMovedBlocks);

  return {
    movedCount: safeMovedBlocks.length,
    pages: pages.map((p) => {
      if (p.id === sourcePageId) {
        return { ...p, blocks: remainingSourceBlocks, updatedAt: now };
      }
      if (p.id === targetPageId) {
        return { ...p, blocks: targetBlocks, updatedAt: now };
      }
      return p;
    }),
  };
}

/**
 * Generates a human-friendly short summary for a ContentBlock inside page previews & zoomed block cards.
 */
export function summarizeBlockPreview(block: ContentBlock): {
  typeLabel: string;
  headline: string;
  detail: string;
} {
  const data = block.data || {};
  const typeLabel = block.type.replace(/_/g, ' ');
  switch (block.type) {
    case 'heading':
      return {
        typeLabel: `Heading H${data.level || 2}`,
        headline: data.text || 'Untitled Heading',
        detail: `Level ${data.level || 2} heading`,
      };
    case 'paragraph':
      return {
        typeLabel: 'Paragraph',
        headline: (data.text || '').slice(0, 72) || 'Text paragraph block',
        detail: `${(data.text || '').split(/\s+/).filter(Boolean).length} words`,
      };
    case 'image':
      return {
        typeLabel: 'Image',
        headline: data.caption || data.alt || 'Image block',
        detail: data.url ? data.url.split('/').pop() || 'Media image' : 'No image selected',
      };
    case 'quote':
      return {
        typeLabel: 'Quote',
        headline: (data.text || '').slice(0, 68) || 'Pull quote',
        detail: data.author || data.caption || 'Editorial quote',
      };
    case 'cta_button':
      return {
        typeLabel: 'Call to Action',
        headline: data.ctaButton?.label || data.text || 'Action Button',
        detail: data.ctaButton?.url || data.url || '#',
      };
    case 'array_list':
      return {
        typeLabel: 'Array List',
        headline: `${data.items?.length || 0} list item(s)`,
        detail: data.items?.[0] ? `${data.items[0].label}: ${data.items[0].value}`.slice(0, 52) : '',
      };
    default:
      return {
        typeLabel,
        headline: data.text || data.caption || data.alt || `${typeLabel} block`,
        detail: `Block · ${typeLabel}`,
      };
  }
}

/**
 * Builds a smooth cubic Bézier SVG path between two connection port circles (vertical top-down flow).
 */
export function buildSmoothBranchCurve(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): string {
  const dy = Math.max(28, Math.abs(y2 - y1) * 0.52);
  return `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
}

/**
 * Places the page matching originSlug (or id) first in the Destination list when adding a branch via `+`.
 */
export function orderDestinationPagesForOrigin(
  pages: PageEntry[],
  originSlug?: string | null
): PageEntry[] {
  if (!originSlug || pages.length <= 1) return pages;
  const clean = String(originSlug).trim().replace(/^\/+|\/+$/g, '').replace(/\.html$/i, '');
  if (!clean) return pages;
  const idx = pages.findIndex((p) => p.slug === clean || p.id === clean);
  if (idx <= 0) return pages;
  return [pages[idx], ...pages.slice(0, idx), ...pages.slice(idx + 1)];
}

