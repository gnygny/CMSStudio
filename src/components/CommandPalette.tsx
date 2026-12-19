import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import type { CmsStateBundle } from '../types/cms';
import { fastSearch } from '../utils/content';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  state: CmsStateBundle;
  onNavigate: (section: string, itemId?: string) => void;
}

const QUICK_SECTIONS = [
  { id: 'dashboard', title: 'Dashboard & Analytics', subtitle: 'Overview, traffic, storage compression' },
  { id: 'posts', title: 'Posts', subtitle: 'Block, Code, and Markdown articles with revisions' },
  { id: 'pages', title: 'Pages & 404 Tree', subtitle: 'Drag-and-drop page structure and 404 error page' },
  { id: 'media', title: 'Media Library', subtitle: 'Uploads, bulk edit, Lightbox gallery, Plyr player' },
  { id: 'taxonomies', title: 'Categories, Tags & Blueprints', subtitle: 'Taxonomies, array fields, conditional logic' },
  { id: 'structure', title: 'Menus, Authors, Footer & Fonts', subtitle: 'Site navigation, globals map, privacy fonts' },
  { id: 'store', title: 'Store & Checkout', subtitle: 'Products, coupons, Stripe/PayPal gateways, cart' },
  { id: 'themes', title: 'Theme Designer', subtitle: 'Block-based layout builder (load, save, delete)' },
  { id: 'animator', title: 'Interactive Animator', subtitle: 'Rive-style keyframe & state machine canvas' },
  { id: 'pointer', title: 'Global Custom Pointer', subtitle: 'Transparent shapes, trails, 20 particle effects & touchscreen mode' },
  { id: 'tools', title: 'Export ZIP, RSS, WordPress & Backups', subtitle: 'Static build, EPUB/JSON/HTML/TXT, encrypted backups' },
  { id: 'system', title: 'Users, Security, Plugins & Settings', subtitle: 'RBAC groups, PQ keys, brute-force locker, GDPR' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  state,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const corpus = useMemo(() => {
    return [
      ...state.posts.map((p) => ({
        id: p.id,
        title: p.title,
        kind: 'post' as const,
        subtitle: `Post · ${p.monthFolder} · ${p.status}`,
        section: 'posts',
        searchText: `${p.slug} ${p.excerpt} ${p.tags.join(' ')}`,
      })),
      ...state.pages.map((p) => ({
        id: p.id,
        title: p.title,
        kind: 'page' as const,
        subtitle: `Page · /${p.slug}`,
        section: 'pages',
        searchText: `${p.slug} ${p.excerpt}`,
      })),
      ...state.media.map((m) => ({
        id: m.id,
        title: m.title,
        kind: 'media' as const,
        subtitle: `Media · ${m.category} · ${m.kind}`,
        section: 'media',
        searchText: `${m.filename} ${m.tags.join(' ')} ${m.alt}`,
      })),
      ...state.products.map((pr) => ({
        id: pr.id,
        title: pr.title,
        kind: 'product' as const,
        subtitle: `Product · $${pr.price.toFixed(2)}`,
        section: 'store',
        searchText: `${pr.description} ${pr.sizes.join(' ')}`,
      })),
      ...state.tags.map((t) => ({
        id: t.id,
        title: t.name,
        kind: 'tag' as const,
        subtitle: `Tag · /tags/${t.slug}`,
        section: 'taxonomies',
        searchText: t.description,
      })),
      ...state.categories.map((c) => ({
        id: c.id,
        title: c.name,
        kind: 'category' as const,
        subtitle: `Category · /categories/${c.slug}`,
        section: 'taxonomies',
        searchText: c.description,
      })),
    ];
  }, [state]);

  const results = useMemo(() => fastSearch(query, corpus), [query, corpus]);

  const matchedSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_SECTIONS;
    return QUICK_SECTIONS.filter(
      (s) => s.title.toLowerCase().includes(q) || s.subtitle.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global fast search"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-start justify-center pt-16 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts, pages, media, products, tags, or jump to a section..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {query.trim() && results.length > 0 && (
            <div className="p-2">
              <div className="px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                Matching Content ({results.length})
              </div>
              {results.map((hit) => (
                <button
                  key={`${hit.kind}-${hit.id}`}
                  type="button"
                  onClick={() => {
                    onNavigate(hit.section, hit.id);
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {hit.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {hit.subtitle}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}

          <div className="p-2">
            <div className="px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              Control Panel Sections
            </div>
            {matchedSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  onNavigate(sec.id);
                  onClose();
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {sec.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {sec.subtitle}
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
