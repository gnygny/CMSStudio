import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Monitor,
  MonitorSmartphone,
  Tablet,
  Smartphone,
  X,
  RefreshCw,
  Search,
  Home,
  ShoppingBag,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../api/client';
import type { CmsStateBundle } from '../types/cms';
import { slugify } from '../utils/blueprints';

interface LivePreviewModalProps {
  open: boolean;
  onClose: () => void;
  state?: CmsStateBundle | null;
  initialRoute?: string;
}

type PreviewViewport = 'large' | 'desktop' | 'tablet' | 'mobile';

function safePreviewSlug(raw: string, fallbackId: string): string {
  const cleaned = slugify(raw || '')
    .replace(/[^a-z0-9-]/gi, '')
    .replace(/^-+|-+$/g, '');
  if (cleaned) return cleaned;
  return slugify(fallbackId || 'entry') || 'entry';
}

export const LivePreviewModal: React.FC<LivePreviewModalProps> = ({
  open,
  onClose,
  state,
  initialRoute = 'index.html',
}) => {
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [route, setRoute] = useState<string>(initialRoute || 'index.html');
  const [buildStamp, setBuildStamp] = useState<number>(0);
  const [ready, setReady] = useState<boolean>(false);
  const [building, setBuilding] = useState<boolean>(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [buildInfo, setBuildInfo] = useState<{
    fileCount: number;
    builtAt: string;
    cssKb?: string;
    jsKb?: string;
    pluginsCount?: number;
  } | null>(null);

  const storeHidden = Boolean(state?.siteSettings?.storeHidden);
  const searchEnabled = state?.siteSettings?.searchEnabled !== false;

  const publishedPages = useMemo(
    () =>
      [...(state?.pages || [])]
        .filter((p) => p.status === 'published' && !p.hidden && !p.is404 && p.slug !== 'index')
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [state?.pages]
  );

  const publishedPosts = useMemo(
    () =>
      [...(state?.posts || [])]
        .filter((p) => p.status === 'published' && !p.hidden)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [state?.posts]
  );

  const triggerFreshBuild = useCallback(async () => {
    setBuilding(true);
    setBuildError(null);
    try {
      const res = await api.buildStaticSite();
      setBuildInfo({
        fileCount: res.builtFiles.length,
        builtAt: res.builtAt,
        cssKb: res.summary ? (res.summary.cssBytes / 1024).toFixed(1) : undefined,
        jsKb: res.summary ? (res.summary.jsBytes / 1024).toFixed(1) : undefined,
        pluginsCount: res.summary?.enabledPluginIds.length,
      });
      setBuildStamp(Date.now());
      setReady(true);
    } catch (err) {
      setBuildError(
        err instanceof Error ? err.message : 'Unable to rebuild static HTML5 preview.'
      );
      setBuildStamp(Date.now());
      setReady(true);
    } finally {
      setBuilding(false);
    }
  }, []);

  useEffect(() => {
    if (!open) {
      setReady(false);
      return;
    }
    setRoute(initialRoute || 'index.html');
    setReady(false);
    void triggerFreshBuild();
  }, [open, initialRoute, triggerFreshBuild]);

  if (!open) return null;

  const widthClass =
    viewport === 'mobile'
      ? 'max-w-[390px]'
      : viewport === 'tablet'
        ? 'max-w-[768px]'
        : viewport === 'desktop'
          ? 'max-w-[1280px]'
          : 'max-w-full';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live Static HTML5 Site Preview"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex flex-col p-2 sm:p-4 lg:p-5"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col flex-1 overflow-hidden shadow-2xl">
        <div className="px-3 sm:px-4 py-2.5 sm:py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <div className="text-xs sm:text-sm font-display font-semibold text-slate-900 dark:text-white truncate">
              Pre-Built Static HTML5 Preview
            </div>
            <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setRoute('index.html')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                  route === 'index.html'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Home className="w-3 h-3" />
                <span>Home</span>
              </button>
              {!storeHidden && (
                <button
                  type="button"
                  onClick={() => setRoute('store.html')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                    route === 'store.html'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <ShoppingBag className="w-3 h-3" />
                  <span>Store</span>
                </button>
              )}
              {searchEnabled && (
                <button
                  type="button"
                  onClick={() => setRoute('search.html')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                    route === 'search.html'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Search className="w-3 h-3" />
                  <span>Site Search</span>
                </button>
              )}
            </div>
            {(publishedPages.length > 0 || publishedPosts.length > 0) && (
              <select
                aria-label="Preview page or post"
                value={route}
                onChange={(e) => setRoute(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-medium text-slate-800 dark:text-slate-100 max-w-[240px]"
              >
                <option value="index.html">Home (index.html)</option>
                {!storeHidden && <option value="store.html">Store (store.html)</option>}
                {searchEnabled && <option value="search.html">Site Search (search.html)</option>}
                {publishedPages.length > 0 && (
                  <optgroup label="Published Pages">
                    {publishedPages.map((p) => {
                      const target = `${safePreviewSlug(p.slug, p.id)}.html`;
                      return (
                        <option key={p.id} value={target}>
                          Page: {p.title}
                        </option>
                      );
                    })}
                  </optgroup>
                )}
                {publishedPosts.length > 0 && (
                  <optgroup label="Published Posts">
                    {publishedPosts.map((p) => {
                      const target = `posts/${safePreviewSlug(p.slug, p.id)}.html`;
                      return (
                        <option key={p.id} value={target}>
                          Post: {p.title}
                        </option>
                      );
                    })}
                  </optgroup>
                )}
              </select>
            )}
            {buildInfo && !building && (
              <span className="hidden xl:inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3 h-3" />
                {buildInfo.fileCount} files
                {buildInfo.cssKb && buildInfo.jsKb ? ` · ${buildInfo.cssKb}KB CSS / ${buildInfo.jsKb}KB JS` : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              aria-label="Large display preview"
              title="Large Display (Full Width)"
              onClick={() => setViewport('large')}
              className={`px-2 py-1.5 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                viewport === 'large'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Wide</span>
            </button>
            <button
              type="button"
              aria-label="Desktop preview"
              title="Desktop (1280px)"
              onClick={() => setViewport('desktop')}
              className={`px-2 py-1.5 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                viewport === 'desktop'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <MonitorSmartphone className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Desktop</span>
            </button>
            <button
              type="button"
              aria-label="Tablet preview"
              title="Tablet (768px)"
              onClick={() => setViewport('tablet')}
              className={`px-2 py-1.5 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                viewport === 'tablet'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Tablet</span>
            </button>
            <button
              type="button"
              aria-label="Mobile preview"
              title="Mobile (390px)"
              onClick={() => setViewport('mobile')}
              className={`px-2 py-1.5 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                viewport === 'mobile'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Mobile</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={building}
              onClick={() => void triggerFreshBuild()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${building ? 'animate-spin' : ''}`} />
              <span>{building ? 'Rendering...' : 'Rebuild'}</span>
            </button>
            <button
              type="button"
              aria-label="Close site preview"
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {buildError && (
          <div
            role="alert"
            className="px-4 py-2 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-200 dark:border-rose-900 flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300"
          >
            <span className="inline-flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {buildError}
            </span>
            <button
              type="button"
              onClick={() => void triggerFreshBuild()}
              className="px-2 py-0.5 rounded bg-rose-600 text-white font-medium cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        <div className="flex-1 bg-slate-100 dark:bg-slate-950 p-2 sm:p-4 flex justify-center overflow-auto">
          {!ready ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Analyzing vault, plugins &amp; blocks...
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Rendering optimized static HTML5, CSS &amp; JavaScript for live preview.
              </p>
            </div>
          ) : (
            <iframe
              key={`${route}-${buildStamp}`}
              title="Verselio Pre-Built Static Site"
              src={`/site-preview/${route}?v=${buildStamp}`}
              allow="autoplay"
              className={`w-full ${widthClass} h-full bg-white rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-200`}
            />
          )}
        </div>
      </div>
    </div>
  );
};
