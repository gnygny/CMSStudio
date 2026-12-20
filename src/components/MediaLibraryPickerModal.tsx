import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Film,
  Image as ImageIcon,
  Layers,
  Music,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { MediaItem } from '../types/cms';

export type MediaPickerKind = 'all' | 'image' | 'video' | 'audio' | 'lottie' | 'visual' | 'av';

export interface MediaLibraryPickerModalProps {
  open: boolean;
  media: MediaItem[];
  title?: string;
  subtitle?: string;
  accept?: MediaPickerKind;
  multiple?: boolean;
  selectedUrls?: string[];
  onClose: () => void;
  onSelect: (items: MediaItem[]) => void;
}

function isLottieMedia(item: MediaItem): boolean {
  return (
    item.kind === 'lottie' ||
    /\.(lottie|json)(\?|$)/i.test(item.url) ||
    /\.(lottie|json)$/i.test(item.filename) ||
    /demo-lottie/i.test(item.url)
  );
}

function isConvertedVideoAvif(item: MediaItem): boolean {
  return item.convertedTo === 'avif' && Boolean(item.convertedFrom?.toLowerCase().startsWith('video/'));
}

function matchesAccept(item: MediaItem, accept: MediaPickerKind): boolean {
  if (accept === 'all') return true;
  if (accept === 'image') return item.kind === 'image' || item.kind === 'vector' || item.kind === 'animated';
  if (accept === 'visual') return item.kind === 'image' || item.kind === 'vector' || item.kind === 'animated' || item.kind === 'video';
  if (accept === 'video') {
    return item.kind === 'video' || isConvertedVideoAvif(item) || /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(item.url);
  }
  if (accept === 'audio') return item.kind === 'audio' || /\.(mp3|wav|ogg|m4a|flac|aac)(\?|$)/i.test(item.url);
  if (accept === 'lottie') return isLottieMedia(item);
  if (accept === 'av') {
    return (
      item.kind === 'audio' ||
      item.kind === 'video' ||
      isConvertedVideoAvif(item) ||
      /\.(mp3|wav|ogg|m4a|flac|aac|mp4|webm|mov|m4v)(\?|$)/i.test(item.url)
    );
  }
  return true;
}

function formatSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export const MediaLibraryPickerModal: React.FC<MediaLibraryPickerModalProps> = ({
  open,
  media,
  title = 'Select from Media Library',
  subtitle,
  accept = 'all',
  multiple = false,
  selectedUrls = [],
  onClose,
  onSelect,
}) => {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'image' | 'video' | 'audio' | 'lottie'>(() =>
    accept === 'image'
      ? 'image'
      : accept === 'video'
        ? 'video'
        : accept === 'audio'
          ? 'audio'
          : accept === 'lottie'
            ? 'lottie'
            : 'all'
  );
  const [pickedIds, setPickedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setTab(
      accept === 'image'
        ? 'image'
        : accept === 'video'
          ? 'video'
          : accept === 'audio'
            ? 'audio'
            : accept === 'lottie'
              ? 'lottie'
              : 'all'
    );
    if (selectedUrls.length > 0) {
      const urlSet = new Set(selectedUrls);
      setPickedIds(media.filter((m) => urlSet.has(m.url) || urlSet.has(m.id)).map((m) => m.id));
    } else {
      setPickedIds([]);
    }
  }, [open, accept, media, selectedUrls]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const eligible = useMemo(() => media.filter((m) => matchesAccept(m, accept)), [media, accept]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return eligible.filter((m) => {
      if (tab === 'image' && m.kind !== 'image' && m.kind !== 'vector' && m.kind !== 'animated') return false;
      if (tab === 'video' && m.kind !== 'video' && !isConvertedVideoAvif(m)) return false;
      if (tab === 'audio' && m.kind !== 'audio') return false;
      if (tab === 'lottie' && !isLottieMedia(m)) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.filename.toLowerCase().includes(q) ||
        (m.alt || '').toLowerCase().includes(q) ||
        (m.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [eligible, tab, query]);

  if (!open) return null;

  const toggleItem = (item: MediaItem) => {
    if (!multiple) {
      onSelect([item]);
      onClose();
      return;
    }
    setPickedIds((prev) =>
      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
    );
  };

  const confirmMultiple = () => {
    const picked = pickedIds
      .map((id) => media.find((m) => m.id === id))
      .filter((m): m is MediaItem => Boolean(m));
    if (picked.length > 0) {
      onSelect(picked);
    }
    onClose();
  };

  const showFilterTabs = accept === 'all' || accept === 'visual' || accept === 'av';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[86vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              {title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {subtitle ||
                (multiple
                  ? 'Click one or more files from your Media Library, then confirm.'
                  : 'Click any file from your Media Library to attach it immediately.')}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close media library picker"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Kind Filters */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, filename, alt text, or tag..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>
          {showFilterTabs && (
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-xs">
              {(
                [
                  { id: 'all', label: 'All', show: true },
                  { id: 'image', label: 'Images', show: accept === 'all' || accept === 'visual' },
                  { id: 'video', label: 'Video', show: accept === 'all' || accept === 'visual' || accept === 'av' },
                  { id: 'audio', label: 'Audio', show: accept === 'all' || accept === 'av' },
                  { id: 'lottie', label: 'Lottie', show: accept === 'all' },
                ] as const
              )
                .filter((t) => t.show)
                .map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                      tab === t.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
            </div>
          )}
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {filtered.length} {filtered.length === 1 ? 'file' : 'files'}
          </span>
        </div>

        {/* Visual Media Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-slate-500 dark:text-slate-400">
              <Layers className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No matching media files found
              </p>
              <p className="text-xs">
                Upload images, audio, or video files in the Media Library section, or clear your search filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filtered.map((item) => {
                const isSelected = pickedIds.includes(item.id);
                const isImg = item.kind === 'image' || item.kind === 'vector' || item.kind === 'animated';
                const isVid = item.kind === 'video';
                const isAud = item.kind === 'audio';
                const isLottie = isLottieMedia(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item)}
                    className={`group relative text-left rounded-xl border overflow-hidden transition-all cursor-pointer flex flex-col bg-slate-50 dark:bg-slate-950 ${
                      isSelected
                        ? 'border-blue-600 ring-2 ring-blue-500/40'
                        : 'border-slate-200 dark:border-slate-800 hover:border-blue-500/70'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                      {isImg ? (
                        <img
                          src={item.url}
                          alt={item.alt || item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : isLottie ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-cyan-950 to-slate-950 text-cyan-300">
                          <Sparkles className="w-8 h-8" />
                          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/30">
                            Lottie JSON
                          </span>
                        </div>
                      ) : isVid ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-slate-800 to-slate-950 text-sky-300">
                          <Film className="w-8 h-8" />
                          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/30">
                            Video
                          </span>
                        </div>
                      ) : isAud ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-indigo-950 to-slate-950 text-violet-300">
                          <Music className="w-8 h-8" />
                          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-violet-500/20 border border-violet-400/30">
                            Audio
                          </span>
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-400">
                          <Sparkles className="w-7 h-7" />
                          <span className="text-[10px] font-mono uppercase">{item.kind}</span>
                        </div>
                      )}

                      {/* Type badge */}
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-950/75 text-white backdrop-blur-xs">
                        {isImg ? (
                          <ImageIcon className="w-2.5 h-2.5" />
                        ) : isLottie ? (
                          <Sparkles className="w-2.5 h-2.5" />
                        ) : isVid ? (
                          <Film className="w-2.5 h-2.5" />
                        ) : (
                          <Music className="w-2.5 h-2.5" />
                        )}
                        {isLottie ? 'lottie' : item.convertedTo ? item.convertedTo : item.kind}
                      </span>

                      {isSelected && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <div className="p-2.5 space-y-0.5">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        <span className="truncate">{item.filename}</span>
                        {item.sizeBytes > 0 && <span className="shrink-0">{formatSize(item.sizeBytes)}</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {multiple
              ? `${pickedIds.length} file${pickedIds.length === 1 ? '' : 's'} selected`
              : 'Single-click any file to insert it'}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            {multiple && (
              <button
                type="button"
                disabled={pickedIds.length === 0}
                onClick={confirmMultiple}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 cursor-pointer"
              >
                Use Selected ({pickedIds.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
