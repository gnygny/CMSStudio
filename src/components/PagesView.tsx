import React, { useEffect, useState } from 'react';
import {
  Plus,
  GripVertical,
  ArrowUp,
  ArrowDown,
  CornerDownRight,
  CornerUpLeft,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Trash2,
  FileWarning,
  Link2,
  Layers,
} from 'lucide-react';
import { api } from '../api/client';
import type { CmsStateBundle, PageEntry } from '../types/cms';
import { computeInboundLinks } from '../utils/blueprints';
import { EntryEditor } from './EntryEditor';

interface PagesViewProps {
  state: CmsStateBundle;
  initialOpenId?: string;
  onStateChange: (next: CmsStateBundle) => void;
  onOpenPreview?: (route: string) => void;
  registerLeaveGuard?: (guard: ((proceed: () => void) => void) | null) => void;
}

function makeBlankPage(state: CmsStateBundle): PageEntry {
  const now = new Date().toISOString();
  return {
    id: `page-${Date.now()}`,
    type: 'page',
    title: '',
    slug: '',
    monthFolder: now.slice(0, 7),
    status: 'published',
    excerpt: '',
    editorMode: 'blocks',
    contentMarkdown: '',
    contentHtml: '',
    blocks: [{ id: `blk-${Date.now()}`, type: 'paragraph', data: { text: '' } }],
    heroImage: '',
    categoryIds: [],
    tags: [],
    authorId: state.authors[0]?.id || 'auth-claire',
    blueprintId: 'bp-standard-page',
    customFields: { show_contact_callout: true },
    seo: { metaTitle: '', metaDescription: '', canonicalUrl: '', noIndex: false, ogImage: '', focusKeyword: '' },
    workflow: { preCommitRewriteRule: 'none', revalidateOnPublish: true, notifyWebhookUrl: '' },
    revisions: [],
    revisionCounter: 0,
    parentId: null,
    order: state.pages.length,
    template: 'default',
    createdAt: now,
    updatedAt: now,
    views: 0,
  };
}

export const PagesView: React.FC<PagesViewProps> = ({
  state,
  initialOpenId,
  onStateChange,
  onOpenPreview,
  registerLeaveGuard,
}) => {
  const [editing, setEditing] = useState<{ entry: PageEntry; isNew: boolean } | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialOpenId) {
      const found = state.pages.find((p) => p.id === initialOpenId);
      if (found) setEditing({ entry: found, isNew: false });
    }
  }, [initialOpenId]);

  const sortedPages = [...state.pages].sort((a, b) => a.order - b.order);
  const page404 = state.pages.find((p) => p.is404);

  const persistOrder = async (nextPages: PageEntry[]) => {
    const orderList = nextPages.map((p, idx) => ({
      id: p.id,
      parentId: p.parentId,
      order: idx,
    }));
    const res = await api.reorderPages(orderList);
    onStateChange(res.state);
  };

  const moveIndex = async (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= sortedPages.length) return;
    const copy = [...sortedPages];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    await persistOrder(copy);
  };

  const handleDropOn = async (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const fromIdx = sortedPages.findIndex((p) => p.id === draggedId);
    const toIdx = sortedPages.findIndex((p) => p.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const copy = [...sortedPages];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDraggedId(null);
    await persistOrder(copy);
  };

  const toggleIndent = async (idx: number, indent: boolean) => {
    const page = sortedPages[idx];
    if (!page || page.is404) return;
    const copy = [...sortedPages];
    if (indent && idx > 0) {
      const above = copy[idx - 1];
      copy[idx] = { ...page, parentId: above.parentId ?? above.id };
    } else if (!indent) {
      copy[idx] = { ...page, parentId: null };
    }
    await persistOrder(copy);
  };

  if (editing) {
    return (
      <EntryEditor
        key={editing.entry.id}
        kind="page"
        entry={editing.entry}
        state={state}
        isNew={editing.isNew}
        onCancel={() => setEditing(null)}
        onOpenPreview={onOpenPreview}
        registerLeaveGuard={registerLeaveGuard}
        onSave={async (draft, note) => {
          const pageDraft = draft as PageEntry;
          const res = editing.isNew
            ? await api.createPage({ ...pageDraft, revisionNote: note })
            : await api.updatePage(pageDraft.id, { ...pageDraft, revisionNote: note });
          onStateChange(res.state);
          setEditing({ entry: res.page, isNew: false });
          return res.page;
        }}
        onUpdateRevisions={async (revs) => {
          if (editing.isNew) return;
          const res = await api.updatePageRevisions(editing.entry.id, revs);
          onStateChange(res.state);
          const refreshed = res.state.pages.find((p) => p.id === editing.entry.id);
          if (refreshed) setEditing({ entry: refreshed, isNew: false });
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200/80 dark:border-violet-800/70 flex items-center justify-center text-violet-600 dark:text-violet-400 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Pages &amp; Navigation Tree
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Drag to reorder pages, nest hierarchy, preserve URL aliases, and customize your static 404 page
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {page404 && (
            <button
              type="button"
              onClick={() => setEditing({ entry: page404, isNew: false })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileWarning className="w-3.5 h-3.5 text-amber-500" />
              <span>Edit 404 Page</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditing({ entry: makeBlankPage(state), isNew: true })}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Page</span>
          </button>
        </div>
      </div>

      {/* Statamic-style Drag & Drop Hierarchical Page Tree */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>Drag handles or use arrows to reorder &amp; nest page hierarchy</span>
          <span className="font-mono">{sortedPages.length} pages</span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {sortedPages.map((page, idx) => {
            const isChild = Boolean(page.parentId);
            const inbound = computeInboundLinks(page.id, page.slug, 'page', state.posts, state.pages);

            return (
              <div
                key={page.id}
                draggable
                onDragStart={() => setDraggedId(page.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOn(page.id)}
                className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                  draggedId === page.id ? 'opacity-50' : ''
                }`}
              >
                <div className={`flex items-center gap-3 min-w-0 ${isChild ? 'sm:pl-8' : ''}`}>
                  <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => setEditing({ entry: page, isNew: false })}
                      className="text-left text-sm font-semibold text-slate-900 dark:text-white hover:text-blue-600 truncate block cursor-pointer"
                    >
                      {page.title}
                      {page.is404 ? ' (HTTP 404)' : ''}
                    </button>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center flex-wrap gap-x-2 mt-0.5">
                      <span className="font-mono">/{page.slug === 'index' ? '' : page.slug}</span>
                      <span>·</span>
                      <span>{page.status}</span>
                      <span>·</span>
                      <span>{page.template}</span>
                      {page.hidden && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                            <EyeOff className="w-3 h-3" /> Hidden
                          </span>
                        </>
                      )}
                      {inbound.length > 0 && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                            <Link2 className="w-3 h-3" /> {inbound.length} inbound
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move ${page.title} up`}
                    onClick={() => moveIndex(idx, -1)}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${page.title} down`}
                    onClick={() => moveIndex(idx, 1)}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  {!page.is404 && (
                    <button
                      type="button"
                      aria-label={isChild ? `Outdent ${page.title}` : `Nest ${page.title}`}
                      onClick={() => toggleIndent(idx, !isChild)}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      title={isChild ? 'Move to root level' : 'Nest under page above'}
                    >
                      {isChild ? <CornerUpLeft className="w-3.5 h-3.5" /> : <CornerDownRight className="w-3.5 h-3.5" />}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Edit ${page.title}`}
                    onClick={() => setEditing({ entry: page, isNew: false })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  {!page.is404 && (
                    <button
                      type="button"
                      aria-label={page.hidden ? `Show ${page.title}` : `Hide ${page.title}`}
                      title={page.hidden ? 'Show page in CMS output' : 'Hide page from CMS output'}
                      onClick={async () => {
                        const nextHidden = !page.hidden;
                        const res = await api.updatePage(page.id, {
                          hidden: nextHidden,
                          revisionNote: nextHidden ? 'Hidden from CMS output' : 'Restored visibility',
                        });
                        onStateChange(res.state);
                      }}
                      className={`p-1.5 rounded border cursor-pointer ${
                        page.hidden
                          ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {page.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  )}
                  {!page.is404 && (
                    <button
                      type="button"
                      aria-label={`Duplicate ${page.title}`}
                      title="Duplicate page as draft"
                      onClick={async () => {
                        const stamp = Date.now();
                        const res = await api.createPage({
                          ...page,
                          id: `page-${stamp}`,
                          title: `${page.title} (Copy)`,
                          slug: `${page.slug}-copy-${String(stamp).slice(-4)}`,
                          status: 'draft',
                          revisions: [],
                          revisionCounter: 1,
                          order: state.pages.length,
                        });
                        onStateChange(res.state);
                      }}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {!page.is404 && (
                    <button
                      type="button"
                      aria-label={`Delete ${page.title}`}
                      onClick={async () => {
                        const res = await api.deletePage(page.id);
                        onStateChange(res.state);
                      }}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Preserved URL Aliases Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-1">
          Preserved URL Aliases (Automatic 301 Redirects)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          Exported automatically into Apache .htaccess, Nginx rewrite rules, and Netlify _redirects.
        </p>
        {state.aliases.length === 0 ? (
          <p className="text-xs text-slate-500">No redirects recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.aliases.map((al) => (
              <div key={al.id} className="py-2 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-700 dark:text-slate-300">
                  {al.fromPath} → {al.toPath}
                </span>
                <span className="text-slate-400">{al.entryType}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
