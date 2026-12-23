import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  GripVertical,
  LayoutGrid,
  List,
  Lock,
  Palette,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import type { CmsStateBundle, EntryStatus, PostCardDesignConfig, PostCardTemplate, PostEntry } from '../types/cms';
import { normalizePostCardDesign, sortPostsByOrder } from '../utils/postCardDesign';
import { extractEntrySearchText } from '../utils/blockSearch';
import { EntryEditor } from './EntryEditor';
import { PostCardDesigner } from './PostCardDesigner';
import { PostCardPreview } from './PostCardPreview';

interface PostsViewProps {
  state: CmsStateBundle;
  initialOpenId?: string;
  onStateChange: (next: CmsStateBundle) => void;
  onOpenPreview?: (route: string) => void;
  registerLeaveGuard?: (guard: ((proceed: () => void) => void) | null) => void;
}

type PostsViewMode = 'list' | 'cards' | 'designer';

function makeBlankPost(state: CmsStateBundle): PostEntry {
  const now = new Date().toISOString();
  return {
    id: `post-${Date.now()}`,
    type: 'post',
    title: '',
    slug: '',
    monthFolder: now.slice(0, 7),
    status: 'draft',
    excerpt: '',
    editorMode: 'blocks',
    contentMarkdown: '',
    contentHtml: '',
    blocks: [{ id: `blk-${Date.now()}`, type: 'paragraph', data: { text: '' } }],
    heroImage: '',
    categoryIds: state.categories[0] ? [state.categories[0].id] : [],
    tags: [],
    authorId: state.authors[0]?.id || 'auth-claire',
    blueprintId: state.blueprints.find((b) => b.appliesTo === 'post')?.id || 'bp-editorial',
    customFields: { article_format: 'essay', reading_time_min: 5 },
    featured: false,
    order: 0,
    paywall: {
      enabled: false,
      price: 9,
      currency: 'USD',
      previewExcerpt: '',
      paypalReceiver: state.paymentGateways.paypal.merchantEmail,
    },
    seo: { metaTitle: '', metaDescription: '', canonicalUrl: '', noIndex: false, ogImage: '', focusKeyword: '' },
    workflow: { preCommitRewriteRule: 'none', revalidateOnPublish: true, notifyWebhookUrl: '' },
    revisions: [],
    revisionCounter: 0,
    createdAt: now,
    updatedAt: now,
    views: 0,
  };
}

export const PostsView: React.FC<PostsViewProps> = ({
  state,
  initialOpenId,
  onStateChange,
  onOpenPreview,
  registerLeaveGuard,
}) => {
  const [viewMode, setViewMode] = useState<PostsViewMode>('list');
  const [filter, setFilter] = useState<'all' | EntryStatus>('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ entry: PostEntry; isNew: boolean } | null>(null);

  // Drag-and-drop publication ordering state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [optimisticIds, setOptimisticIds] = useState<string[] | null>(null);
  const [reordering, setReordering] = useState(false);
  const [orderSavedFlash, setOrderSavedFlash] = useState(false);

  useEffect(() => {
    if (initialOpenId === '__new__') {
      setEditing({ entry: makeBlankPost(state), isNew: true });
    } else if (initialOpenId) {
      const found = state.posts.find((p) => p.id === initialOpenId);
      if (found) setEditing({ entry: found, isNew: false });
    }
  }, [initialOpenId]);

  const activeTheme = useMemo(
    () => state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0],
    [state.themes, state.cmsSettings.activeThemeId]
  );

  const cardDesign = useMemo(
    () => normalizePostCardDesign(activeTheme?.postCardDesign),
    [activeTheme?.postCardDesign]
  );

  const mediaByUrl = useMemo(
    () => new Map(state.media.map((m) => [m.url, m])),
    [state.media]
  );

  const orderedPosts = useMemo(() => {
    const baseSorted = sortPostsByOrder(state.posts);
    if (!optimisticIds) return baseSorted;
    const byId = new Map(baseSorted.map((p) => [p.id, p]));
    const result: PostEntry[] = [];
    for (const id of optimisticIds) {
      const found = byId.get(id);
      if (found) {
        result.push(found);
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      result.push(remaining);
    }
    return result;
  }, [state.posts, optimisticIds]);

  const canReorder = filter === 'all' && !query.trim();

  const filtered = useMemo(
    () =>
      orderedPosts.filter((p) => {
        if (filter !== 'all' && p.status !== filter) return false;
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          return (
            p.title.toLowerCase().includes(q) ||
            p.slug.toLowerCase().includes(q) ||
            (p.excerpt || '').toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q)) ||
            extractEntrySearchText(p).toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [orderedPosts, filter, query]
  );

  const commitOrder = async (nextOrderedPosts: PostEntry[]) => {
    const nextIds = nextOrderedPosts.map((p) => p.id);
    setOptimisticIds(nextIds);
    setReordering(true);
    try {
      const res = await api.reorderPosts(nextIds.map((id, idx) => ({ id, order: idx })));
      onStateChange(res.state);
      setOptimisticIds(null);
      setOrderSavedFlash(true);
      setTimeout(() => setOrderSavedFlash(false), 2200);
      // Refresh pre-built static preview in background so site reflects new order
      api.buildStaticSite().catch(() => {});
    } catch {
      setOptimisticIds(null);
    } finally {
      setReordering(false);
    }
  };

  const movePostByIds = async (sourceId: string, targetId: string) => {
    if (!canReorder || sourceId === targetId) return;
    const list = [...orderedPosts];
    const fromIdx = list.findIndex((p) => p.id === sourceId);
    const toIdx = list.findIndex((p) => p.id === targetId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    await commitOrder(list);
  };

  const shiftPostByDelta = async (postId: string, delta: -1 | 1) => {
    if (!canReorder) return;
    const list = [...orderedPosts];
    const idx = list.findIndex((p) => p.id === postId);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    await commitOrder(list);
  };

  const handleSaveCardDesign = async (design: PostCardDesignConfig) => {
    if (!activeTheme) return;
    const nextThemes = state.themes.map((t) =>
      t.id === activeTheme.id ? { ...t, postCardDesign: design } : t
    );
    const res = await api.saveCollection('themes', nextThemes);
    onStateChange(res.state);
    api.buildStaticSite().catch(() => {});
  };

  const handleSaveCardTemplates = async (templates: PostCardTemplate[]) => {
    const res = await api.saveCollection('postCardTemplates', templates);
    onStateChange(res.state);
  };

  if (editing) {
    return (
      <EntryEditor
        key={editing.entry.id}
        kind="post"
        entry={editing.entry}
        state={state}
        isNew={editing.isNew}
        onCancel={() => setEditing(null)}
        onOpenPreview={onOpenPreview}
        registerLeaveGuard={registerLeaveGuard}
        onSave={async (draft, note) => {
          const postDraft = draft as PostEntry;
          const res = editing.isNew
            ? await api.createPost({ ...postDraft, revisionNote: note })
            : await api.updatePost(postDraft.id, { ...postDraft, revisionNote: note });
          onStateChange(res.state);
          setEditing({ entry: res.post, isNew: false });
          return res.post;
        }}
        onUpdateRevisions={async (revs) => {
          if (editing.isNew) return;
          const res = await api.updatePostRevisions(editing.entry.id, revs);
          onStateChange(res.state);
          const refreshed = res.state.posts.find((p) => p.id === editing.entry.id);
          if (refreshed) setEditing({ entry: refreshed, isNew: false });
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800/70 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Posts
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Drag to set publication order, design interactive 3D post cards, and manage Block, Code &amp; Markdown entries
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {orderSavedFlash && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" />
              Order saved
            </span>
          )}
          <button
            type="button"
            onClick={() => setEditing({ entry: makeBlankPost(state), isNew: true })}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Post</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher: List & Order | Card Grid | Post Card Designer */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'list'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Publications &amp; Order</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'cards'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Card Preview Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('designer')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'designer'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Post Card Designer</span>
          </button>
        </div>

        {viewMode !== 'designer' && (
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {canReorder
              ? 'Drag handles or use arrow buttons to set publication order on your site'
              : 'Clear search or status filter to drag-and-drop publication order'}
          </div>
        )}
      </div>

      {/* Mode 3: Full Post Card Library (50+) & Creator */}
      {viewMode === 'designer' ? (
        <PostCardDesigner
          state={state}
          onSaveDesign={handleSaveCardDesign}
          onSaveTemplates={handleSaveCardTemplates}
        />
      ) : (
        <>
          {/* Filter Tabs + Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
              {(['all', 'published', 'draft', 'archived'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter posts by title, slug, tag..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center text-sm text-slate-500">
              No posts match your current filter.
            </div>
          ) : viewMode === 'list' ? (
            /* Mode 1: Draggable Publications List */
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((post, idx) => {
                  const author = state.authors.find((a) => a.id === post.authorId);
                  const isDragging = draggedId === post.id;
                  const isDropTarget = dropTargetId === post.id && draggedId !== post.id;

                  return (
                    <div
                      key={post.id}
                      draggable={canReorder}
                      onDragStart={(e) => {
                        if (!canReorder) return;
                        setDraggedId(post.id);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', post.id);
                      }}
                      onDragOver={(e) => {
                        if (!canReorder || !draggedId || draggedId === post.id) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dropTargetId !== post.id) setDropTargetId(post.id);
                      }}
                      onDragLeave={() => {
                        if (dropTargetId === post.id) setDropTargetId(null);
                      }}
                      onDrop={async (e) => {
                        e.preventDefault();
                        const sourceId = draggedId || e.dataTransfer.getData('text/plain');
                        setDraggedId(null);
                        setDropTargetId(null);
                        if (sourceId && sourceId !== post.id) {
                          await movePostByIds(sourceId, post.id);
                        }
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDropTargetId(null);
                      }}
                      className={`px-4 sm:px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
                        isDragging ? 'opacity-45 bg-slate-50 dark:bg-slate-800/60' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      } ${isDropTarget ? 'border-t-2 border-t-blue-600 bg-blue-50/40 dark:bg-blue-950/30' : ''}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Drag Grip + Position Index */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            title={canReorder ? 'Drag to reorder publication' : 'Clear filters to reorder'}
                            className={`p-1 rounded text-slate-400 ${
                              canReorder
                                ? 'cursor-grab active:cursor-grabbing hover:text-slate-700 dark:hover:text-slate-200'
                                : 'opacity-35 cursor-not-allowed'
                            }`}
                          >
                            <GripVertical className="w-4 h-4" />
                          </span>
                          <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                            #{idx + 1}
                          </span>
                        </div>

                        {post.heroImage ? (
                          <img
                            src={post.heroImage}
                            alt={post.title}
                            referrerPolicy="no-referrer"
                            className="w-16 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-mono text-slate-400 shrink-0">
                            MD
                          </div>
                        )}

                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setEditing({ entry: post, isNew: false })}
                            className="text-left text-sm font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 truncate block max-w-full cursor-pointer"
                          >
                            {post.title}
                          </button>
                          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center flex-wrap gap-x-2 gap-y-0.5">
                            <span
                              className={
                                post.status === 'published'
                                  ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                  : 'text-slate-500'
                              }
                            >
                              {post.status}
                            </span>
                            <span>·</span>
                            <span className="font-mono">content/{post.monthFolder}/</span>
                            <span>·</span>
                            <span>{author?.name || 'Author'}</span>
                            <span>·</span>
                            <span className="font-mono tabular-nums">Rev #{post.revisionCounter}</span>
                            {post.hidden && (
                              <>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                                  <EyeOff className="w-3 h-3" /> Hidden
                                </span>
                              </>
                            )}
                            {post.paywall.enabled && (
                              <>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400">
                                  <Lock className="w-3 h-3" /> PayPal ${post.paywall.price}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {canReorder && (
                          <div className="inline-flex items-center gap-1 mr-1">
                            <button
                              type="button"
                              disabled={reordering || idx === 0}
                              onClick={() => shiftPostByDelta(post.id, -1)}
                              aria-label={`Move ${post.title} earlier`}
                              title="Move up in publication order"
                              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={reordering || idx === filtered.length - 1}
                              onClick={() => shiftPostByDelta(post.id, 1)}
                              aria-label={`Move ${post.title} later`}
                              title="Move down in publication order"
                              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditing({ entry: post, isNew: false })}
                          aria-label={`Edit ${post.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const stamp = Date.now();
                            const res = await api.createPost({
                              ...post,
                              id: `post-${stamp}`,
                              title: `${post.title} (Copy)`,
                              slug: `${post.slug}-copy-${String(stamp).slice(-4)}`,
                              status: 'draft',
                              revisions: [],
                              revisionCounter: 1,
                              views: 0,
                            });
                            onStateChange(res.state);
                          }}
                          aria-label={`Duplicate ${post.title}`}
                          title="Duplicate post as draft"
                          className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const nextHidden = !post.hidden;
                            const res = await api.updatePost(post.id, {
                              hidden: nextHidden,
                              revisionNote: nextHidden ? 'Hidden from CMS output' : 'Restored visibility',
                            });
                            onStateChange(res.state);
                          }}
                          aria-label={post.hidden ? `Show ${post.title}` : `Hide ${post.title}`}
                          title={post.hidden ? 'Show in CMS output' : 'Hide from CMS output'}
                          className={`p-1.5 rounded-md border cursor-pointer ${
                            post.hidden
                              ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {post.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const nextStatus: EntryStatus = post.status === 'archived' ? 'draft' : 'archived';
                            const res = await api.updatePost(post.id, {
                              status: nextStatus,
                              revisionNote: `Marked ${nextStatus}`,
                            });
                            onStateChange(res.state);
                          }}
                          aria-label={`Archive ${post.title}`}
                          className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title={post.status === 'archived' ? 'Restore to draft' : 'Archive'}
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await api.deletePost(post.id);
                            onStateChange(res.state);
                          }}
                          aria-label={`Delete ${post.title}`}
                          className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Mode 2: Draggable Card Preview Grid */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Live preview using your active Post Card design ({cardDesign.preset}) — drag any card to rearrange publication order
                </span>
                <button
                  type="button"
                  onClick={() => setViewMode('designer')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Customize Card Design</span>
                </button>
              </div>

              <div
                className={`grid gap-6 ${
                  cardDesign.layout === 'horizontal-left' || cardDesign.layout === 'horizontal-right'
                    ? 'grid-cols-1 lg:grid-cols-2'
                    : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                }`}
              >
                {filtered.map((post, idx) => {
                  const isDragging = draggedId === post.id;
                  const isDropTarget = dropTargetId === post.id && draggedId !== post.id;
                  return (
                    <div
                      key={post.id}
                      draggable={canReorder}
                      onDragStart={(e) => {
                        if (!canReorder) return;
                        setDraggedId(post.id);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', post.id);
                      }}
                      onDragOver={(e) => {
                        if (!canReorder || !draggedId || draggedId === post.id) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dropTargetId !== post.id) setDropTargetId(post.id);
                      }}
                      onDragLeave={() => {
                        if (dropTargetId === post.id) setDropTargetId(null);
                      }}
                      onDrop={async (e) => {
                        e.preventDefault();
                        const sourceId = draggedId || e.dataTransfer.getData('text/plain');
                        setDraggedId(null);
                        setDropTargetId(null);
                        if (sourceId && sourceId !== post.id) {
                          await movePostByIds(sourceId, post.id);
                        }
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDropTargetId(null);
                      }}
                      className={`space-y-2 rounded-xl transition-all ${
                        isDragging ? 'opacity-45 scale-[0.98]' : ''
                      } ${isDropTarget ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-slate-950' : ''}`}
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
                        <div className="inline-flex items-center gap-1.5">
                          <GripVertical
                            className={`w-3.5 h-3.5 ${canReorder ? 'cursor-grab' : 'opacity-35'}`}
                          />
                          <span className="font-mono tabular-nums font-semibold">
                            Position #{idx + 1}
                          </span>
                          <span>·</span>
                          <span className="capitalize">{post.status}</span>
                        </div>
                        <div className="inline-flex items-center gap-1">
                          {canReorder && (
                            <>
                              <button
                                type="button"
                                disabled={reordering || idx === 0}
                                onClick={() => shiftPostByDelta(post.id, -1)}
                                aria-label={`Move ${post.title} earlier`}
                                className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={reordering || idx === filtered.length - 1}
                                onClick={() => shiftPostByDelta(post.id, 1)}
                                aria-label={`Move ${post.title} later`}
                                className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditing({ entry: post, isNew: false })}
                            className="px-2 py-0.5 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </div>

                      <PostCardPreview
                        post={post}
                        index={idx}
                        design={cardDesign}
                        theme={activeTheme}
                        author={state.authors.find((a) => a.id === post.authorId)}
                        siteUrl={state.siteSettings.siteUrl}
                        mediaByUrl={mediaByUrl}
                        onOpen={(p) => setEditing({ entry: p, isNew: false })}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
