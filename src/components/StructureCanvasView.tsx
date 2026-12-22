import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Compass,
  Eye,
  GitBranch,
  GripVertical,
  Home,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Minus,
  MoveRight,
  Plus,
  RotateCcw,
  Save,
  ShoppingBag,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { api } from '../api/client';
import type {
  CmsStateBundle,
  MenuCollection,
  MenuItemNode,
  PageEntry,
} from '../types/cms';
import { VerselioLogo } from './VerselioLogo';
import {
  addMenuBranchNode,
  buildSmoothBranchCurve,
  cloneMenuItems,
  getPrimaryHeaderMenu,
  linkPageToMenuBranch,
  moveBlocksBetweenPages,
  moveMenuBranchNode,
  orderDestinationPagesForOrigin,
  removeMenuBranchNode,
  reparentPageNode,
  resolveLinkedPageForMenuItem,
  summarizeBlockPreview,
} from '../utils/siteStructureGraph';

interface StructureCanvasViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
  onOpenPreview: (route?: string) => void;
  registerLeaveGuard?: (guard: ((proceed: () => void) => void) | null) => void;
}

type DragPayload =
  | { kind: 'menu'; itemId: string }
  | { kind: 'page'; pageId: string }
  | { kind: 'block'; sourcePageId: string; blockIds: string[] };

interface VisualTreeNode {
  key: string;
  kind: 'root' | 'menu' | 'page';
  depth: number;
  width: number;
  height: number;
  menuItem?: MenuItemNode;
  page?: PageEntry;
  linkedMenuId?: string;
  parentVisualKey?: string;
  alreadyLinkedPageSlug?: string;
  children: VisualTreeNode[];
}

interface PositionedNode {
  node: VisualTreeNode;
  x: number;
  y: number;
}

interface ComputedEdge {
  id: string;
  fromKey: string;
  toKey: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'root-menu' | 'menu-submenu' | 'menu-page' | 'page-child';
}

interface AddMenuModalState {
  parentMenuItemId: string | null;
  parentTitle: string;
  label: string;
  linkType: MenuItemNode['linkType'];
  target: string;
  defaultPageSlug?: string;
}

const ROOT_SIZE = { width: 264, height: 96 };
const MENU_SIZE = { width: 224, height: 94 };
const PAGE_SIZE = { width: 244, height: 186 };
const HORIZONTAL_GAP = 34;
const VERTICAL_GAP = 68;
const CANVAS_PAD_X = 64;
const CANVAS_PAD_Y = 44;

function clonePages(pages: PageEntry[]): PageEntry[] {
  return JSON.parse(JSON.stringify(pages)) as PageEntry[];
}

function cloneMenus(menus: MenuCollection[]): MenuCollection[] {
  return menus.map((m) => ({
    ...m,
    items: cloneMenuItems(m.items || []),
  }));
}

function countAllMenuItems(items: MenuItemNode[]): { top: number; sub: number } {
  let sub = 0;
  const walkSub = (list: MenuItemNode[]) => {
    for (const item of list) {
      sub += 1;
      if (item.children?.length) walkSub(item.children);
    }
  };
  for (const topItem of items) {
    if (topItem.children?.length) walkSub(topItem.children);
  }
  return { top: items.length, sub };
}

function findMenuItemForPage(items: MenuItemNode[], page: PageEntry): MenuItemNode | null {
  for (const item of items) {
    if (item.linkType === 'page') {
      const clean = String(item.target || '').replace(/^\/+|\/+$/g, '').replace(/\.html$/i, '');
      if (
        clean === page.slug ||
        clean === page.id ||
        ((clean === '' || clean === 'index') && (page.slug === 'index' || page.slug === 'home'))
      ) {
        return item;
      }
    }
    if (item.linkType === 'blog' && (page.slug === 'index' || page.slug === 'home')) {
      return item;
    }
    if (item.children?.length) {
      const nested = findMenuItemForPage(item.children, page);
      if (nested) return nested;
    }
  }
  return null;
}

/**
 * Miniature visual preview of a Page and its ContentBlocks inside a Page node card.
 */
const PageMiniPreview: React.FC<{
  page: PageEntry;
  accentColor: string;
  compact?: boolean;
}> = ({ page, accentColor, compact = false }) => {
  const previewBlocks = (page.blocks || []).slice(0, compact ? 3 : 4);
  return (
    <div className="rounded-lg border border-slate-200/90 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Mini browser bar */}
      <div className="px-2 py-1 bg-slate-100/90 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400/80" />
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80" />
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
        </div>
        <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate">
          /{page.slug === 'home' ? '' : page.slug}
        </span>
        <span className="text-[9px] font-medium tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
          {page.blocks?.length || 0}b
        </span>
      </div>

      {/* Mini hero & block strips */}
      <div className="p-2 space-y-1.5">
        {page.heroImage ? (
          <div className="relative h-10 rounded overflow-hidden bg-slate-200 dark:bg-slate-800">
            <img
              src={page.heroImage}
              alt=""
              className="w-full h-full object-cover opacity-90"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent flex items-end p-1.5">
              <span className="text-[9px] font-semibold text-white truncate leading-none">
                {page.title}
              </span>
            </div>
          </div>
        ) : (
          <div
            className="h-7 rounded px-2 flex items-center justify-between"
            style={{
              background: `linear-gradient(135deg, ${accentColor}22, ${accentColor}0d)`,
              borderLeft: `2px solid ${accentColor}`,
            }}
          >
            <span className="text-[10px] font-semibold text-slate-800 dark:text-slate-100 truncate">
              {page.title}
            </span>
          </div>
        )}

        {previewBlocks.length === 0 ? (
          page.excerpt || page.contentMarkdown ? (
            <div className="space-y-1">
              <div className="px-1.5 py-1 rounded bg-white/90 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 text-[8.5px] leading-snug text-slate-600 dark:text-slate-300 line-clamp-2">
                {(page.excerpt || page.contentMarkdown || '').replace(/[#*_`>\[\]]+/g, '').trim()}
              </div>
              <div className="flex items-center gap-1 text-[8px] text-slate-400 dark:text-slate-500">
                <span className="h-1 flex-1 rounded-full bg-slate-200 dark:bg-slate-800" />
                <span className="h-1 w-10 rounded-full bg-slate-200/80 dark:bg-slate-800/80" />
              </div>
            </div>
          ) : (
            <div className="py-2 text-center text-[9px] text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded">
              Empty page canvas
            </div>
          )
        ) : (
          <div className="space-y-1">
            {previewBlocks.map((blk) => {
              const info = summarizeBlockPreview(blk);
              if (blk.type === 'heading') {
                return (
                  <div
                    key={blk.id}
                    className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 text-[9px] font-bold text-slate-800 dark:text-slate-100 truncate"
                  >
                    {info.headline}
                  </div>
                );
              }
              if (blk.type === 'image' && blk.data?.url) {
                return (
                  <div
                    key={blk.id}
                    className="h-6 rounded bg-slate-200/80 dark:bg-slate-800 overflow-hidden flex items-center gap-1.5 px-1.5"
                  >
                    <ImageIcon className="w-2.5 h-2.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                    <span className="text-[8.5px] text-slate-600 dark:text-slate-300 truncate">
                      {info.headline}
                    </span>
                  </div>
                );
              }
              if (blk.type === 'cta_button') {
                return (
                  <div key={blk.id} className="flex items-center">
                    <span
                      className="px-2 py-0.5 rounded text-[8.5px] font-semibold text-white truncate max-w-full"
                      style={{ backgroundColor: accentColor }}
                    >
                      {info.headline}
                    </span>
                  </div>
                );
              }
              return (
                <div
                  key={blk.id}
                  className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900/70 text-[8.5px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1"
                >
                  <span className="w-1 h-1 rounded-full bg-slate-400 dark:bg-slate-600 shrink-0" />
                  <span className="truncate">{info.headline}</span>
                </div>
              );
            })}
            {(page.blocks?.length || 0) > previewBlocks.length && (
              <div className="text-[8.5px] text-slate-400 dark:text-slate-500 text-right tabular-nums">
                +{(page.blocks?.length || 0) - previewBlocks.length} more block
                {(page.blocks?.length || 0) - previewBlocks.length === 1 ? '' : 's'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const StructureCanvasView: React.FC<StructureCanvasViewProps> = ({
  state,
  onStateChange,
  onOpenPreview,
  registerLeaveGuard,
}) => {
  const [draftMenus, setDraftMenus] = useState<MenuCollection[]>(() => cloneMenus(state.menus));
  const [draftPages, setDraftPages] = useState<PageEntry[]>(() => clonePages(state.pages));
  const [changeCount, setChangeCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    kind: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const [canvasZoom, setCanvasZoom] = useState(1);
  const [zoomedPageId, setZoomedPageId] = useState<string | null>(null);
  const [selectedBlockIds, setSelectedBlockIds] = useState<string[]>([]);
  const [quickMoveTargetPageId, setQuickMoveTargetPageId] = useState<string>('');
  const [addMenuModal, setAddMenuModal] = useState<AddMenuModalState | null>(null);

  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dropHoverKey, setDropHoverKey] = useState<string | null>(null);

  const isDirty = changeCount > 0;
  const isDirtyRef = useRef(isDirty);
  const draftMenusRef = useRef(draftMenus);
  const draftPagesRef = useRef(draftPages);
  const savingRef = useRef(saving);
  const canvasScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);
  useEffect(() => {
    draftMenusRef.current = draftMenus;
  }, [draftMenus]);
  useEffect(() => {
    draftPagesRef.current = draftPages;
  }, [draftPages]);
  useEffect(() => {
    savingRef.current = saving;
  }, [saving]);

  // Keep synced when external state changes and user has no unsaved local edits
  useEffect(() => {
    if (!isDirtyRef.current) {
      setDraftMenus(cloneMenus(state.menus));
      setDraftPages(clonePages(state.pages));
    }
  }, [state.menus, state.pages]);

  const activeTheme = useMemo(
    () => state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0],
    [state.themes, state.cmsSettings.activeThemeId]
  );
  const accentColor = activeTheme?.accentColor || '#4f46e5';

  const primaryHeaderMenu = useMemo(() => getPrimaryHeaderMenu(draftMenus), [draftMenus]);
  const menuCounts = useMemo(
    () => countAllMenuItems(primaryHeaderMenu.items || []),
    [primaryHeaderMenu.items]
  );
  const non404Pages = useMemo(
    () => draftPages.filter((p) => !p.is404).sort((a, b) => (a.order || 0) - (b.order || 0)),
    [draftPages]
  );
  const totalBlocksCount = useMemo(
    () => non404Pages.reduce((sum, p) => sum + (p.blocks?.length || 0), 0),
    [non404Pages]
  );

  const markChanged = useCallback((feedbackText?: string) => {
    setChangeCount((c) => c + 1);
    if (feedbackText) {
      setStatusNotice({ kind: 'info', text: feedbackText });
    }
  }, []);

  // Save & rebuild static CMS code
  const saveAndRenderStructure = useCallback(async (): Promise<boolean> => {
    if (savingRef.current) return false;
    setSaving(true);
    setStatusNotice(null);
    try {
      const res = await api.saveSiteStructure({
        menus: draftMenusRef.current,
        pages: draftPagesRef.current,
      });
      onStateChange(res.state);
      setDraftMenus(cloneMenus(res.state.menus));
      setDraftPages(clonePages(res.state.pages));
      setChangeCount(0);
      const buildInfoObj = res.buildInfo as { fileCount?: number; filesCount?: number } | undefined;
      const renderedCount = buildInfoObj?.fileCount ?? buildInfoObj?.filesCount ?? 0;
      setStatusNotice({
        kind: 'success',
        text:
          renderedCount > 0
            ? `Site structure saved & CMS re-rendered (${renderedCount} static files ready).`
            : 'Site structure saved & CMS re-rendered.',
      });
      return true;
    } catch (err) {
      setStatusNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to save site structure.',
      });
      return false;
    } finally {
      setSaving(false);
    }
  }, [onStateChange]);

  // Register leave guard: leaving while dirty automatically saves & re-renders the CMS site
  useEffect(() => {
    if (!registerLeaveGuard) return;
    registerLeaveGuard((proceed) => {
      if (!isDirtyRef.current) {
        proceed();
        return;
      }
      void saveAndRenderStructure().then((ok) => {
        if (ok) {
          proceed();
        }
      });
    });
    return () => registerLeaveGuard(null);
  }, [registerLeaveGuard, saveAndRenderStructure]);

  // Guard accidental browser tab reload when dirty
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  // Center the scrollable tree canvas horizontally on mount, zoom exit, or resize
  useEffect(() => {
    if (zoomedPageId) return;
    const el = canvasScrollRef.current;
    if (!el) return;
    const centerCanvas = () => {
      if (el.scrollWidth > el.clientWidth) {
        el.scrollLeft = Math.round((el.scrollWidth - el.clientWidth) / 2);
      }
    };
    const raf = window.requestAnimationFrame(centerCanvas);
    window.addEventListener('resize', centerCanvas);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', centerCanvas);
    };
  }, [zoomedPageId, canvasZoom]);

  const discardDraftChanges = () => {
    setDraftMenus(cloneMenus(state.menus));
    setDraftPages(clonePages(state.pages));
    setChangeCount(0);
    setSelectedBlockIds([]);
    setStatusNotice({ kind: 'info', text: 'Reverted unsaved structure changes.' });
  };

  // Build hierarchical visual tree + unlinked pages list
  const { positionedNodes, edges, canvasWidth, canvasHeight, unlinkedPages } = useMemo(() => {
    const placedPageIds = new Set<string>();
    const pagesByParent = new Map<string, PageEntry[]>();

    for (const p of non404Pages) {
      if (p.parentId) {
        const list = pagesByParent.get(p.parentId) || [];
        list.push(p);
        pagesByParent.set(p.parentId, list);
      }
    }

    const buildPageVisualNode = (
      page: PageEntry,
      depth: number,
      parentVisualKey: string,
      linkedMenuId?: string
    ): VisualTreeNode => {
      placedPageIds.add(page.id);
      const key = `page:${page.id}`;
      const childPages = (pagesByParent.get(page.id) || []).filter(
        (child) => !placedPageIds.has(child.id)
      );
      const children: VisualTreeNode[] = childPages.map((child) =>
        buildPageVisualNode(child, depth + 1, key)
      );
      return {
        key,
        kind: 'page',
        depth,
        width: PAGE_SIZE.width,
        height: PAGE_SIZE.height,
        page,
        linkedMenuId,
        parentVisualKey,
        children,
      };
    };

    const buildMenuVisualNode = (
      item: MenuItemNode,
      depth: number,
      parentVisualKey: string
    ): VisualTreeNode => {
      const key = `menu:${item.id}`;
      const children: VisualTreeNode[] = [];

      // 1. Sub-menu items first
      for (const sub of item.children || []) {
        children.push(buildMenuVisualNode(sub, depth + 1, key));
      }

      // 2. Linked page preview directly under this menu / sub-menu item
      let alreadyLinkedPageSlug: string | undefined;
      const linkedPage = resolveLinkedPageForMenuItem(item, non404Pages);
      if (linkedPage) {
        if (!placedPageIds.has(linkedPage.id)) {
          children.push(buildPageVisualNode(linkedPage, depth + 1, key, item.id));
        } else {
          alreadyLinkedPageSlug = linkedPage.slug;
        }
      }

      return {
        key,
        kind: 'menu',
        depth,
        width: MENU_SIZE.width,
        height: MENU_SIZE.height,
        menuItem: item,
        parentVisualKey,
        alreadyLinkedPageSlug,
        children,
      };
    };

    const rootNode: VisualTreeNode = {
      key: 'root',
      kind: 'root',
      depth: 0,
      width: ROOT_SIZE.width,
      height: ROOT_SIZE.height,
      children: (primaryHeaderMenu.items || []).map((item) =>
        buildMenuVisualNode(item, 1, 'root')
      ),
    };

    // Subtree widths bottom-up
    const subtreeWidths = new Map<string, number>();
    const measureSubtree = (node: VisualTreeNode): number => {
      if (node.children.length === 0) {
        subtreeWidths.set(node.key, node.width);
        return node.width;
      }
      const childrenSum =
        node.children.reduce((acc, child) => acc + measureSubtree(child), 0) +
        HORIZONTAL_GAP * (node.children.length - 1);
      const w = Math.max(node.width, childrenSum);
      subtreeWidths.set(node.key, w);
      return w;
    };

    const totalTreeW = measureSubtree(rootNode);
    const placed: PositionedNode[] = [];
    const computedEdges: ComputedEdge[] = [];
    let maxY = CANVAS_PAD_Y + ROOT_SIZE.height;

    const placeNode = (node: VisualTreeNode, leftX: number, topY: number) => {
      const allocW = subtreeWidths.get(node.key) || node.width;
      const x = Math.round(leftX + (allocW - node.width) / 2);
      const y = Math.round(topY);
      placed.push({ node, x, y });
      maxY = Math.max(maxY, y + node.height);

      if (node.children.length === 0) return;

      const childrenTotalW =
        node.children.reduce((acc, c) => acc + (subtreeWidths.get(c.key) || c.width), 0) +
        HORIZONTAL_GAP * (node.children.length - 1);
      let cursorX = leftX + (allocW - childrenTotalW) / 2;
      const childTopY = y + node.height + VERTICAL_GAP;

      for (const child of node.children) {
        const childAllocW = subtreeWidths.get(child.key) || child.width;
        const childX = Math.round(cursorX + (childAllocW - child.width) / 2);
        const edgeKind: ComputedEdge['kind'] =
          node.kind === 'root'
            ? 'root-menu'
            : node.kind === 'menu' && child.kind === 'menu'
              ? 'menu-submenu'
              : node.kind === 'menu' && child.kind === 'page'
                ? 'menu-page'
                : 'page-child';

        computedEdges.push({
          id: `${node.key}->${child.key}`,
          fromKey: node.key,
          toKey: child.key,
          x1: Math.round(x + node.width / 2),
          y1: y + node.height,
          x2: Math.round(childX + child.width / 2),
          y2: childTopY,
          kind: edgeKind,
        });

        placeNode(child, cursorX, childTopY);
        cursorX += childAllocW + HORIZONTAL_GAP;
      }
    };

    placeNode(rootNode, CANVAS_PAD_X, CANVAS_PAD_Y);

    const remainingUnlinked = non404Pages.filter((p) => !placedPageIds.has(p.id));

    return {
      positionedNodes: placed,
      edges: computedEdges,
      canvasWidth: Math.max(880, Math.round(totalTreeW + CANVAS_PAD_X * 2)),
      canvasHeight: Math.max(420, Math.round(maxY + CANVAS_PAD_Y + 24)),
      unlinkedPages: remainingUnlinked,
    };
  }, [primaryHeaderMenu.items, non404Pages]);

  // Actions: Add menu / sub-menu via little `+` circle
  const openAddMenuModal = (
    parentMenuItemId: string | null,
    parentTitle: string,
    defaultPageSlug?: string
  ) => {
    const ordered = orderDestinationPagesForOrigin(non404Pages, defaultPageSlug);
    const resolvedDefault = ordered[0]?.slug || defaultPageSlug || 'home';
    setAddMenuModal({
      parentMenuItemId,
      parentTitle,
      label: '',
      linkType: 'page',
      target: resolvedDefault,
      defaultPageSlug: resolvedDefault,
    });
  };

  const confirmAddMenuBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addMenuModal) return;
    const label = addMenuModal.label.trim();
    if (!label) return;
    const target =
      addMenuModal.linkType === 'blog'
        ? '/index.html'
        : addMenuModal.linkType === 'store'
          ? '/store.html'
          : addMenuModal.target.trim() || '/';

    const { menus: nextMenus } = addMenuBranchNode(draftMenus, addMenuModal.parentMenuItemId, {
      label,
      linkType: addMenuModal.linkType,
      target,
    });
    setDraftMenus(nextMenus);
    setAddMenuModal(null);
    markChanged(
      addMenuModal.parentMenuItemId
        ? `Added sub-menu "${label}" under ${addMenuModal.parentTitle}.`
        : `Added top-level menu "${label}".`
    );
  };

  const handleRemoveMenuNode = (item: MenuItemNode) => {
    const nextMenus = removeMenuBranchNode(draftMenus, item.id);
    setDraftMenus(nextMenus);
    markChanged(`Removed menu branch "${item.label}".`);
  };

  const handleDetachPage = (page: PageEntry, linkedMenuId?: string) => {
    if (page.parentId) {
      const nextPages = reparentPageNode(draftPages, page.id, null);
      setDraftPages(nextPages);
      markChanged(`Detached "${page.title}" from its parent page.`);
      return;
    }
    if (linkedMenuId) {
      const nextMenus = removeMenuBranchNode(draftMenus, linkedMenuId);
      setDraftMenus(nextMenus);
      markChanged(`Removed navigation link to "${page.title}".`);
    }
  };

  // Drag & Drop Handlers (Tree nodes)
  const beginDrag = (e: React.DragEvent, payload: DragPayload) => {
    e.stopPropagation();
    setDragPayload(payload);
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('application/x-verselio-structure', JSON.stringify(payload));
      e.dataTransfer.setData('text/plain', JSON.stringify(payload));
    } catch {
      // ignore synthetic events
    }
  };

  const readDragPayload = (e: React.DragEvent): DragPayload | null => {
    if (dragPayload) return dragPayload;
    try {
      const raw =
        e.dataTransfer.getData('application/x-verselio-structure') ||
        e.dataTransfer.getData('text/plain');
      if (raw) return JSON.parse(raw) as DragPayload;
    } catch {
      // ignore
    }
    return null;
  };

  const clearDrag = () => {
    setDragPayload(null);
    setDropHoverKey(null);
  };

  const handleDropOnRoot = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = readDragPayload(e);
    clearDrag();
    if (!payload) return;

    if (payload.kind === 'menu') {
      const nextMenus = moveMenuBranchNode(draftMenus, payload.itemId, null);
      if (nextMenus !== draftMenus) {
        setDraftMenus(nextMenus);
        markChanged('Promoted menu branch to top-level navigation.');
      }
    } else if (payload.kind === 'page') {
      const page = draftPages.find((p) => p.id === payload.pageId);
      if (!page) return;
      const nextMenus = linkPageToMenuBranch(draftMenus, page, null);
      const nextPages = page.parentId ? reparentPageNode(draftPages, page.id, null) : draftPages;
      setDraftMenus(nextMenus);
      setDraftPages(nextPages);
      markChanged(`Linked "${page.title}" to top-level navigation.`);
    }
  };

  const handleDropOnMenu = (e: React.DragEvent, targetMenu: MenuItemNode) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = readDragPayload(e);
    clearDrag();
    if (!payload) return;

    if (payload.kind === 'menu') {
      if (payload.itemId === targetMenu.id) return;
      const nextMenus = moveMenuBranchNode(draftMenus, payload.itemId, targetMenu.id);
      if (nextMenus !== draftMenus) {
        setDraftMenus(nextMenus);
        markChanged(`Moved menu branch under "${targetMenu.label}".`);
      }
    } else if (payload.kind === 'page') {
      const page = draftPages.find((p) => p.id === payload.pageId);
      if (!page) return;
      const nextMenus = linkPageToMenuBranch(draftMenus, page, targetMenu.id);
      setDraftMenus(nextMenus);
      markChanged(`Linked "${page.title}" under "${targetMenu.label}".`);
    }
  };

  const handleDropOnPage = (e: React.DragEvent, targetPage: PageEntry) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = readDragPayload(e);
    clearDrag();
    if (!payload) return;

    if (payload.kind === 'page') {
      if (payload.pageId === targetPage.id) return;
      const movingPage = draftPages.find((p) => p.id === payload.pageId);
      if (!movingPage) return;
      const nextPages = reparentPageNode(draftPages, payload.pageId, targetPage.id);
      if (nextPages !== draftPages) {
        setDraftPages(nextPages);
        markChanged(`Nested "${movingPage.title}" as a child page of "${targetPage.title}".`);
      }
    } else if (payload.kind === 'menu') {
      const targetMenu = findMenuItemForPage(primaryHeaderMenu.items || [], targetPage);
      if (targetMenu && targetMenu.id !== payload.itemId) {
        const nextMenus = moveMenuBranchNode(draftMenus, payload.itemId, targetMenu.id);
        if (nextMenus !== draftMenus) {
          setDraftMenus(nextMenus);
          markChanged(`Moved menu branch under "${targetPage.title}".`);
        }
      }
    } else if (payload.kind === 'block') {
      const { pages: nextPages, movedCount } = moveBlocksBetweenPages(
        draftPages,
        payload.sourcePageId,
        targetPage.id,
        payload.blockIds
      );
      if (movedCount > 0) {
        setDraftPages(nextPages);
        setSelectedBlockIds([]);
        markChanged(
          `Moved ${movedCount} block${movedCount === 1 ? '' : 's'} to "${targetPage.title}".`
        );
      }
    }
  };

  // Zoomed Page mode helpers
  const zoomedPage = useMemo(
    () => (zoomedPageId ? draftPages.find((p) => p.id === zoomedPageId) || null : null),
    [draftPages, zoomedPageId]
  );

  const otherPagesForZoom = useMemo(
    () => non404Pages.filter((p) => p.id !== zoomedPageId),
    [non404Pages, zoomedPageId]
  );

  const openZoomedPage = (pageId: string) => {
    setZoomedPageId(pageId);
    setSelectedBlockIds([]);
    const fallbackTarget = non404Pages.find((p) => p.id !== pageId)?.id || '';
    setQuickMoveTargetPageId(fallbackTarget);
  };

  const toggleBlockSelected = (blockId: string) => {
    setSelectedBlockIds((prev) =>
      prev.includes(blockId) ? prev.filter((id) => id !== blockId) : [...prev, blockId]
    );
  };

  const handleQuickMoveBlocks = () => {
    if (!zoomedPage || !quickMoveTargetPageId || selectedBlockIds.length === 0) return;
    const target = draftPages.find((p) => p.id === quickMoveTargetPageId);
    if (!target) return;
    const { pages: nextPages, movedCount } = moveBlocksBetweenPages(
      draftPages,
      zoomedPage.id,
      target.id,
      selectedBlockIds
    );
    if (movedCount > 0) {
      setDraftPages(nextPages);
      setSelectedBlockIds([]);
      markChanged(
        `Moved ${movedCount} block${movedCount === 1 ? '' : 's'} from "${zoomedPage.title}" to "${target.title}".`
      );
    }
  };

  const handleReorderBlockInZoomedPage = (
    e: React.DragEvent,
    targetIndex: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = readDragPayload(e);
    clearDrag();
    if (!payload || payload.kind !== 'block' || !zoomedPage) return;
    if (payload.sourcePageId !== zoomedPage.id) return;
    const { pages: nextPages, movedCount } = moveBlocksBetweenPages(
      draftPages,
      zoomedPage.id,
      zoomedPage.id,
      payload.blockIds,
      targetIndex
    );
    if (movedCount > 0) {
      setDraftPages(nextPages);
      markChanged(`Reordered block inside "${zoomedPage.title}".`);
    }
  };

  const getEdgeStrokeColor = (kind: ComputedEdge['kind']) => {
    switch (kind) {
      case 'root-menu':
        return '#4f46e5';
      case 'menu-submenu':
        return '#0284c7';
      case 'menu-page':
        return '#059669';
      case 'page-child':
        return '#7c3aed';
    }
  };

  return (
    <div className="space-y-5" data-testid="structure-studio-view">
      {/* Studio Top Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Site Structure
            </h1>
            {isDirty && (
              <span
                data-testid="structure-unsaved-badge"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300"
              >
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                {changeCount} unsaved change{changeCount === 1 ? '' : 's'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {menuCounts.top} menus · {menuCounts.sub} sub-menus · {non404Pages.length} pages ·{' '}
            {totalBlocksCount} blocks — Drag any node to re-branch, click + / − ports, or zoom a
            page to move blocks.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {!zoomedPage && (
            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5">
              <button
                type="button"
                aria-label="Zoom out structure canvas"
                onClick={() => setCanvasZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200 select-none">
                {Math.round(canvasZoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in structure canvas"
                onClick={() => setCanvasZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Reset zoom"
                title="Reset zoom to 100%"
                onClick={() => setCanvasZoom(1)}
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {isDirty && (
            <button
              type="button"
              onClick={discardDraftChanges}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Discard</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenPreview(zoomedPage ? `${zoomedPage.slug === 'home' ? 'index' : zoomedPage.slug}.html` : 'index.html')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Site</span>
          </button>

          <button
            type="button"
            data-testid="structure-save-btn"
            onClick={() => void saveAndRenderStructure()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white shadow-xs whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 transition-all"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>
              {saving
                ? 'Saving & Rendering...'
                : isDirty
                  ? `Save & Render CMS (${changeCount})`
                  : 'Save & Render CMS'}
            </span>
          </button>
        </div>
      </div>

      {/* Live Feedback Banner */}
      {statusNotice && (
        <div
          role="status"
          data-testid="structure-status-banner"
          className={`px-4 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            statusNotice.kind === 'success'
              ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-200'
              : statusNotice.kind === 'error'
                ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-200'
                : 'bg-sky-50/90 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/80 text-sky-800 dark:text-sky-200'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{statusNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            aria-label="Dismiss notice"
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* MODE A: ZOOMED PAGE BLOCK MOVER */}
      {zoomedPage ? (
        <div
          data-testid="structure-zoomed-page-view"
          className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
        >
          {/* Zoomed Page Sub-header */}
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                data-testid="structure-exit-zoom-btn"
                onClick={() => {
                  setZoomedPageId(null);
                  setSelectedBlockIds([]);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Full Structure</span>
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                    {zoomedPage.title}
                  </h2>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    /{zoomedPage.slug === 'home' ? '' : zoomedPage.slug}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select one or more blocks and drag them onto another page on the right, or use Quick Move.
                </p>
              </div>
            </div>

            {/* Quick Move Bar for click/touch accessibility */}
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <select
                aria-label="Destination page for selected blocks"
                data-testid="structure-quick-move-select"
                value={quickMoveTargetPageId}
                onChange={(e) => setQuickMoveTargetPageId(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100"
              >
                {otherPagesForZoom.map((p) => (
                  <option key={p.id} value={p.id}>
                    Move to: {p.title} (/{p.slug})
                  </option>
                ))}
              </select>
              <button
                type="button"
                data-testid="structure-quick-move-btn"
                disabled={selectedBlockIds.length === 0 || !quickMoveTargetPageId}
                onClick={handleQuickMoveBlocks}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
              >
                <MoveRight className="w-3.5 h-3.5" />
                <span>Move Selected ({selectedBlockIds.length})</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/90 dark:divide-slate-800">
            {/* Left 7 Cols: Zoomed Page Blocks Canvas */}
            <div className="lg:col-span-7 p-4 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                  Page Blocks ({zoomedPage.blocks?.length || 0})
                </div>
                {(zoomedPage.blocks?.length || 0) > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedBlockIds((zoomedPage.blocks || []).map((b) => b.id))
                      }
                      className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Select all
                    </button>
                    {selectedBlockIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedBlockIds([])}
                        className="text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}
              </div>

              {(zoomedPage.blocks || []).length === 0 ? (
                <div className="p-10 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-1.5">
                  <Layers className="w-6 h-6 mx-auto text-slate-400" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    No blocks on this page
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Inspect another page on the right to drag blocks here, or edit this page in Pages &amp; 404.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(zoomedPage.blocks || []).map((blk, idx) => {
                    const selected = selectedBlockIds.includes(blk.id);
                    const info = summarizeBlockPreview(blk);
                    const dragBlockIds =
                      selected && selectedBlockIds.length > 1 ? selectedBlockIds : [blk.id];
                    const isHoveringSlot = dropHoverKey === `slot:${blk.id}`;

                    return (
                      <div
                        key={blk.id}
                        data-testid={`structure-block-item-${blk.id}`}
                        draggable
                        onDragStart={(e) =>
                          beginDrag(e, {
                            kind: 'block',
                            sourcePageId: zoomedPage.id,
                            blockIds: dragBlockIds,
                          })
                        }
                        onDragEnd={clearDrag}
                        onDragOver={(e) => {
                          if (dragPayload?.kind === 'block' && dragPayload.sourcePageId === zoomedPage.id) {
                            e.preventDefault();
                            setDropHoverKey(`slot:${blk.id}`);
                          }
                        }}
                        onDragLeave={() => {
                          if (dropHoverKey === `slot:${blk.id}`) setDropHoverKey(null);
                        }}
                        onDrop={(e) => handleReorderBlockInZoomedPage(e, idx)}
                        onClick={() => toggleBlockSelected(blk.id)}
                        className={`group p-3.5 rounded-xl border transition-all cursor-grab active:cursor-grabbing ${
                          selected
                            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/35 ring-2 ring-indigo-500/25'
                            : isHoveringSlot
                              ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/20'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 hover:border-indigo-300 dark:hover:border-indigo-700'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex items-center gap-2 pt-0.5 shrink-0">
                            <GripVertical className="w-4 h-4 text-slate-400 group-hover:text-indigo-500" />
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                                selected
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                              }`}
                            >
                              {selected && <Check className="w-3 h-3" />}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                                {info.typeLabel}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                                #{idx + 1}
                              </span>
                            </div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5 truncate">
                              {info.headline}
                            </p>
                            {info.detail && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                {info.detail}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right 5 Cols: Drop Target Pages Rail */}
            <div className="lg:col-span-5 p-4 sm:p-6 bg-slate-50/50 dark:bg-slate-950/30 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Drop onto Another Page ({otherPagesForZoom.length})
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Drag blocks here
                </span>
              </div>

              <div className="space-y-3">
                {otherPagesForZoom.map((target) => {
                  const isHover = dropHoverKey === `drop-page:${target.id}`;
                  return (
                    <div
                      key={target.id}
                      data-testid={`structure-drop-page-${target.id}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDropHoverKey(`drop-page:${target.id}`);
                      }}
                      onDragLeave={() => {
                        if (dropHoverKey === `drop-page:${target.id}`) setDropHoverKey(null);
                      }}
                      onDrop={(e) => handleDropOnPage(e, target)}
                      className={`p-3 rounded-xl border transition-all ${
                        isHover
                          ? 'border-indigo-500 bg-indigo-50/90 dark:bg-indigo-950/50 ring-2 ring-indigo-500/35 scale-[1.01]'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {target.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            /{target.slug} · {target.blocks?.length || 0} blocks
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openZoomedPage(target.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ZoomIn className="w-3 h-3" />
                          <span>Zoom</span>
                        </button>
                      </div>

                      <PageMiniPreview page={target} accentColor={accentColor} compact />

                      {isHover && (
                        <div className="mt-2 py-1.5 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold text-center">
                          Release to move block(s) into {target.title}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* MODE B: INTERACTIVE HIERARCHICAL SITE TREE CANVAS */
        <>
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {/* Legend Strip */}
            <div className="px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-between gap-3 flex-wrap text-[11px] text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-4 flex-wrap">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                  Menu Branch
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                  Sub-Menu
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                  Linked Page
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-600" />
                  Child Page
                </span>
              </div>
              <span className="text-slate-500 dark:text-slate-400">
                Double-click any page card or click <strong className="font-semibold">Zoom</strong> to move blocks between pages
              </span>
            </div>

            {/* Scrollable Dot-Grid Canvas */}
            <div
              ref={canvasScrollRef}
              className="relative overflow-auto min-h-[500px] max-h-[74vh] bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:20px_20px] bg-slate-50/60 dark:bg-slate-950/70"
              data-testid="structure-tree-canvas"
            >
              <div
                style={{
                  width: Math.round(canvasWidth * canvasZoom),
                  height: Math.round(canvasHeight * canvasZoom),
                  margin: '0 auto',
                }}
              >
                <div
                  className="relative"
                  style={{
                    width: canvasWidth,
                    height: canvasHeight,
                    transform: `scale(${canvasZoom})`,
                    transformOrigin: 'top left',
                  }}
                >
                  {/* SVG Connection Curves + Small Connection Port Circles */}
                  <svg
                    width={canvasWidth}
                    height={canvasHeight}
                    className="absolute inset-0 pointer-events-none"
                    aria-hidden="true"
                  >
                    {edges.map((edge) => {
                      const stroke = getEdgeStrokeColor(edge.kind);
                      const pathD = buildSmoothBranchCurve(edge.x1, edge.y1, edge.x2, edge.y2);
                      return (
                        <g key={edge.id}>
                          <path
                            d={pathD}
                            fill="none"
                            stroke={stroke}
                            strokeWidth={2}
                            strokeOpacity={0.65}
                            strokeLinecap="round"
                          />
                          {/* Top source port circle */}
                          <circle
                            cx={edge.x1}
                            cy={edge.y1}
                            r={4.5}
                            fill="#ffffff"
                            stroke={stroke}
                            strokeWidth={2}
                          />
                          {/* Bottom target port circle */}
                          <circle
                            cx={edge.x2}
                            cy={edge.y2}
                            r={4.5}
                            fill={stroke}
                            stroke="#ffffff"
                            strokeWidth={1.75}
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* Positioned Hierarchy Nodes */}
                  {positionedNodes.map(({ node, x, y }) => {
                    const isDropHovered = dropHoverKey === node.key;

                    /* 1. SITE ROOT NODE */
                    if (node.kind === 'root') {
                      return (
                        <div
                          key={node.key}
                          data-testid="structure-root-node"
                          style={{ left: x, top: y, width: node.width, height: node.height }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDropHoverKey(node.key);
                          }}
                          onDragLeave={() => {
                            if (dropHoverKey === node.key) setDropHoverKey(null);
                          }}
                          onDrop={handleDropOnRoot}
                          className={`absolute rounded-2xl border bg-white dark:bg-slate-900 px-4 py-3 shadow-sm transition-all flex items-center gap-3 ${
                            isDropHovered
                              ? 'border-indigo-500 ring-2 ring-indigo-500/35 bg-indigo-50/40 dark:bg-indigo-950/30'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <VerselioLogo size={38} label={state.siteSettings.siteName} />
                          <div className="min-w-0 flex-1">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                              Site Root
                            </div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {state.siteSettings.siteName}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                              {state.siteSettings.siteUrl}
                            </div>
                          </div>

                          {/* Small circular + action near bottom connection port */}
                          <button
                            type="button"
                            data-testid="structure-add-root-menu"
                            title="Add new top-level menu"
                            aria-label="Add new top-level menu"
                            onClick={() => openAddMenuModal(null, state.siteSettings.siteName)}
                            className="absolute -bottom-3 right-5 w-6 h-6 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white border-2 border-white dark:border-slate-900 shadow-sm inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-110 z-10"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    }

                    /* 2. MENU / SUB-MENU NODE */
                    if (node.kind === 'menu' && node.menuItem) {
                      const item = node.menuItem;
                      const isSubMenu = node.depth > 1;
                      const badgeTone =
                        item.linkType === 'store'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                          : item.linkType === 'blog'
                            ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                            : isSubMenu
                              ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300'
                              : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300';

                      return (
                        <div
                          key={node.key}
                          data-testid={`structure-menu-node-${item.id}`}
                          draggable
                          onDragStart={(e) => beginDrag(e, { kind: 'menu', itemId: item.id })}
                          onDragEnd={clearDrag}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDropHoverKey(node.key);
                          }}
                          onDragLeave={() => {
                            if (dropHoverKey === node.key) setDropHoverKey(null);
                          }}
                          onDrop={(e) => handleDropOnMenu(e, item)}
                          style={{ left: x, top: y, width: node.width, height: node.height }}
                          className={`group absolute rounded-2xl border bg-white dark:bg-slate-900 px-3.5 py-2.5 shadow-sm transition-all cursor-grab active:cursor-grabbing ${
                            isDropHovered
                              ? 'border-sky-500 ring-2 ring-sky-500/35 bg-sky-50/40 dark:bg-sky-950/30'
                              : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${badgeTone}`}
                              >
                                {item.linkType === 'store' ? (
                                  <ShoppingBag className="w-3.5 h-3.5" />
                                ) : item.linkType === 'blog' ? (
                                  <Home className="w-3.5 h-3.5" />
                                ) : isSubMenu ? (
                                  <GitBranch className="w-3.5 h-3.5" />
                                ) : (
                                  <Compass className="w-3.5 h-3.5" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                                  {isSubMenu ? 'Sub-Menu' : 'Menu'} · {item.linkType}
                                </div>
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {item.label}
                                </div>
                              </div>
                            </div>
                            <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-indigo-500 shrink-0 mt-1" />
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            <span className="truncate">{item.target || '/'}</span>
                            {node.alreadyLinkedPageSlug && (
                              <span className="text-emerald-600 dark:text-emerald-400 shrink-0">
                                ↗ /{node.alreadyLinkedPageSlug}
                              </span>
                            )}
                          </div>

                          {/* Small circular - button (remove link) */}
                          <button
                            type="button"
                            data-testid={`structure-remove-menu-${item.id}`}
                            title={`Remove "${item.label}" link`}
                            aria-label={`Remove ${item.label} menu link`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveMenuNode(item);
                            }}
                            className="absolute -bottom-3 left-5 w-6 h-6 rounded-full bg-rose-500 hover:bg-rose-600 text-white border-2 border-white dark:border-slate-900 shadow-sm inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-110 z-10"
                          >
                            <Minus className="w-3 h-3" />
                          </button>

                          {/* Small circular + button (create sub-menu) */}
                          <button
                            type="button"
                            data-testid={`structure-add-sub-${item.id}`}
                            title={`Add sub-menu under "${item.label}"`}
                            aria-label={`Add sub-menu under ${item.label}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              const linked = resolveLinkedPageForMenuItem(item, non404Pages);
                              openAddMenuModal(item.id, item.label, linked?.slug);
                            }}
                            className="absolute -bottom-3 right-5 w-6 h-6 rounded-full bg-sky-600 hover:bg-sky-700 text-white border-2 border-white dark:border-slate-900 shadow-sm inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-110 z-10"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    }

                    /* 3. PAGE NODE WITH LIVE MINI PREVIEW */
                    if (node.kind === 'page' && node.page) {
                      const page = node.page;
                      return (
                        <div
                          key={node.key}
                          data-testid={`structure-page-node-${page.id}`}
                          draggable
                          onDragStart={(e) => beginDrag(e, { kind: 'page', pageId: page.id })}
                          onDragEnd={clearDrag}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDropHoverKey(node.key);
                          }}
                          onDragLeave={() => {
                            if (dropHoverKey === node.key) setDropHoverKey(null);
                          }}
                          onDrop={(e) => handleDropOnPage(e, page)}
                          onDoubleClick={() => openZoomedPage(page.id)}
                          style={{ left: x, top: y, width: node.width, height: node.height }}
                          className={`group absolute rounded-2xl border bg-white dark:bg-slate-900 p-2.5 shadow-sm transition-all cursor-grab active:cursor-grabbing flex flex-col justify-between ${
                            isDropHovered
                              ? 'border-emerald-500 ring-2 ring-emerald-500/35 bg-emerald-50/40 dark:bg-emerald-950/30'
                              : 'border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 mb-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-emerald-500 shrink-0" />
                              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {page.title}
                              </span>
                            </div>
                            <button
                              type="button"
                              data-testid={`structure-zoom-page-${page.id}`}
                              title="Zoom page to select & move blocks"
                              onClick={(e) => {
                                e.stopPropagation();
                                openZoomedPage(page.id);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-md bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <ZoomIn className="w-2.5 h-2.5" />
                              <span>Zoom</span>
                            </button>
                          </div>

                          <div className="flex-1 overflow-hidden">
                            <PageMiniPreview page={page} accentColor={accentColor} compact />
                          </div>

                          {/* Small circular - button (detach child page or unlink menu) */}
                          {(page.parentId || node.linkedMenuId) && (
                            <button
                              type="button"
                              data-testid={`structure-detach-page-${page.id}`}
                              title={
                                page.parentId
                                  ? `Detach "${page.title}" from parent page`
                                  : `Unlink "${page.title}" from navigation`
                              }
                              aria-label={`Detach ${page.title}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDetachPage(page, node.linkedMenuId);
                              }}
                              className="absolute -bottom-3 left-5 w-6 h-6 rounded-full bg-rose-500 hover:bg-rose-600 text-white border-2 border-white dark:border-slate-900 shadow-sm inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-110 z-10"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                          )}

                          {/* Small circular + button (create sub-menu under linked menu or root) */}
                          <button
                            type="button"
                            data-testid={`structure-add-page-sub-${page.id}`}
                            title={`Add sub-menu under "${page.title}"`}
                            aria-label={`Add sub-menu under ${page.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              openAddMenuModal(node.linkedMenuId || null, page.title, page.slug);
                            }}
                            className="absolute -bottom-3 right-5 w-6 h-6 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white border-2 border-white dark:border-slate-900 shadow-sm inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-110 z-10"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    }

                    return null;
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Unlinked Pages Tray (Draggable onto Root, Menus, or Pages + Zoomable) */}
          <div
            data-testid="structure-unlinked-tray"
            className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Unlinked &amp; Standalone Pages ({unlinkedPages.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Drag any page card above onto Site Root, a Menu, or another Page to connect it, or click Zoom to move its blocks.
                </p>
              </div>
              {unlinkedPages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const first = unlinkedPages[0];
                    if (!first) return;
                    const nextMenus = linkPageToMenuBranch(draftMenus, first, null);
                    setDraftMenus(nextMenus);
                    markChanged(`Linked "${first.title}" into primary navigation.`);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Quick-link next page</span>
                </button>
              )}
            </div>

            {unlinkedPages.length === 0 ? (
              <div className="py-4 px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 text-center">
                All active site pages are connected inside the hierarchy tree above.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {unlinkedPages.map((page) => (
                  <div
                    key={page.id}
                    data-testid={`structure-unlinked-page-${page.id}`}
                    draggable
                    onDragStart={(e) => beginDrag(e, { kind: 'page', pageId: page.id })}
                    onDragEnd={clearDrag}
                    onDoubleClick={() => openZoomedPage(page.id)}
                    className="group p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 hover:border-indigo-400 dark:hover:border-indigo-600 transition-all cursor-grab active:cursor-grabbing space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <GripVertical className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 shrink-0" />
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {page.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        data-testid={`structure-zoom-page-${page.id}`}
                        onClick={() => openZoomedPage(page.id)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-md bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ZoomIn className="w-2.5 h-2.5" />
                        <span>Zoom</span>
                      </button>
                    </div>
                    <PageMiniPreview page={page} accentColor={accentColor} compact />
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Quick-Add Menu / Sub-Menu Modal (Triggered from circular + buttons) */}
      {addMenuModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add navigation branch"
          data-testid="structure-add-menu-modal"
        >
          <form
            onSubmit={confirmAddMenuBranch}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {addMenuModal.parentMenuItemId ? 'Create Sub-Menu Branch' : 'Create Menu Branch'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Connected under <span className="font-medium">{addMenuModal.parentTitle}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddMenuModal(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Menu Label
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  data-testid="structure-new-menu-label"
                  placeholder="e.g. Documentation, Pricing, Journal"
                  value={addMenuModal.label}
                  onChange={(e) =>
                    setAddMenuModal((prev) => (prev ? { ...prev, label: e.target.value } : prev))
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    Link Type
                  </label>
                  <select
                    data-testid="structure-new-menu-type"
                    value={addMenuModal.linkType}
                    onChange={(e) => {
                      const nextType = e.target.value as MenuItemNode['linkType'];
                      setAddMenuModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              linkType: nextType,
                              target:
                                nextType === 'page'
                                  ? prev.defaultPageSlug || non404Pages[0]?.slug || 'home'
                                  : nextType === 'blog'
                                    ? '/index.html'
                                    : nextType === 'store'
                                      ? '/store.html'
                                      : 'https://',
                            }
                          : prev
                      );
                    }}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  >
                    <option value="page">Site Page</option>
                    <option value="blog">Blog Index</option>
                    <option value="store">Storefront</option>
                    <option value="custom">Custom URL</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    Destination
                  </label>
                  {addMenuModal.linkType === 'page' ? (
                    <select
                      data-testid="structure-new-menu-target"
                      value={addMenuModal.target}
                      onChange={(e) =>
                        setAddMenuModal((prev) =>
                          prev ? { ...prev, target: e.target.value } : prev
                        )
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      {orderDestinationPagesForOrigin(non404Pages, addMenuModal.defaultPageSlug).map(
                        (p) => (
                          <option key={p.id} value={p.slug}>
                            {p.title} (/{p.slug})
                          </option>
                        )
                      )}
                    </select>
                  ) : (
                    <input
                      type="text"
                      data-testid="structure-new-menu-target"
                      value={addMenuModal.target}
                      onChange={(e) =>
                        setAddMenuModal((prev) =>
                          prev ? { ...prev, target: e.target.value } : prev
                        )
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddMenuModal(null)}
                className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="structure-confirm-add-menu-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Branch</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
