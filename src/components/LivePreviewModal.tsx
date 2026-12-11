import React, { useEffect, useState } from 'react';
import { Monitor, MonitorSmartphone, Tablet, Smartphone, X, RefreshCw, Search, Home, ShoppingBag } from 'lucide-react';
import { api } from '../api/client';

interface LivePreviewModalProps {
  open: boolean;
  onClose: () => void;
}

type PreviewViewport = 'large' | 'desktop' | 'tablet' | 'mobile';
type PreviewRoute = 'index.html' | 'store.html' | 'search.html';

export const LivePreviewModal: React.FC<LivePreviewModalProps> = ({ open, onClose }) => {
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [route, setRoute] = useState<PreviewRoute>('index.html');
  const [reloadKey, setReloadKey] = useState(0);
  const [building, setBuilding] = useState(false);

  useEffect(() => {
    if (!open) return;
    setBuilding(true);
    api
      .buildStaticSite()
      .then(() => setReloadKey((k) => k + 1))
      .catch(() => {})
      .finally(() => setBuilding(false));
  }, [open]);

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
          <div className="flex items-center gap-3 min-w-0">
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
            </div>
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
              onClick={async () => {
                setBuilding(true);
                try {
                  await api.buildStaticSite();
                  setReloadKey((k) => k + 1);
                } catch {
                  // Keep current preview visible if rebuild fails transiently
                } finally {
                  setBuilding(false);
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${building ? 'animate-spin' : ''}`} />
              <span>Rebuild</span>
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

        <div className="flex-1 bg-slate-100 dark:bg-slate-950 p-2 sm:p-4 flex justify-center overflow-auto">
          <iframe
            key={`${route}-${reloadKey}`}
            title="Verselio Pre-Built Static Site"
            src={`/site-preview/${route}?v=${reloadKey}`}
            className={`w-full ${widthClass} h-full bg-white rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-200`}
          />
        </div>
      </div>
    </div>
  );
};
