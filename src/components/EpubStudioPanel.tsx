import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Download,
  Eye,
  Layers,
  Layout,
  Shapes,
} from 'lucide-react';
import type {
  CmsStateBundle,
  ContentBlockType,
  EpubExportOptions,
  EpubImageShape,
  EpubPageLayout,
  EpubPageSize,
} from '../types/cms';
import {
  ALL_EPUB_BLOCK_TYPES,
  createDefaultEpubOptions,
  EPUB_BLOCK_TYPE_LABELS,
  EPUB_IMAGE_SHAPES,
  EPUB_LAYOUTS,
  EPUB_PAGE_SIZES,
} from '../utils/epub';

interface EpubStudioPanelProps {
  state: CmsStateBundle;
  onExportEpub: (options: EpubExportOptions) => Promise<void>;
}

export const EpubStudioPanel: React.FC<EpubStudioPanelProps> = ({ state, onExportEpub }) => {
  const activeTheme = state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const publishedPosts = useMemo(
    () => state.posts.filter((p) => p.status !== 'archived'),
    [state.posts]
  );
  const availablePages = useMemo(
    () => state.pages.filter((p) => !p.is404),
    [state.pages]
  );

  const [options, setOptions] = useState<EpubExportOptions>(() =>
    createDefaultEpubOptions(
      state.siteSettings,
      publishedPosts.filter((p) => p.status === 'published').map((p) => p.id),
      [],
      activeTheme?.accentColor || '#2563eb'
    )
  );
  const [previewMode, setPreviewMode] = useState<'cover' | 'chapter'>('chapter');
  const [exporting, setExporting] = useState(false);

  const imageMedia = state.media.filter((m) => m.kind === 'image' || m.kind === 'vector');
  const samplePost =
    state.posts.find((p) => options.selectedPostIds.includes(p.id)) || state.posts[0];
  const sampleHero = options.coverImageUrl || samplePost?.heroImage || imageMedia[0]?.url || '';

  const toggleId = (listKey: 'selectedPostIds' | 'selectedPageIds', id: string) => {
    const cur = options[listKey];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    setOptions({ ...options, [listKey]: next });
  };

  const movePostOrder = (id: string, dir: -1 | 1) => {
    const arr = [...options.selectedPostIds];
    const idx = arr.indexOf(id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    setOptions({ ...options, selectedPostIds: arr });
  };

  const toggleBlockType = (bt: ContentBlockType) => {
    const has = options.includedBlockTypes.includes(bt);
    const next = has
      ? options.includedBlockTypes.filter((t) => t !== bt)
      : [...options.includedBlockTypes, bt];
    setOptions({ ...options, includedBlockTypes: next.length > 0 ? next : ['paragraph'] });
  };

  const handleGenerate = async () => {
    setExporting(true);
    try {
      await onExportEpub(options);
    } finally {
      setExporting(false);
    }
  };

  const pageSpec = EPUB_PAGE_SIZES[options.pageSize];
  const shapeSpec = EPUB_IMAGE_SHAPES[options.imageShape];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              EPUB 3.0 Edition Studio
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select chapters &amp; blocks, choose trim size, image masks, page layout, and edition metadata before compiling.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={exporting || (options.selectedPostIds.length === 0 && options.selectedPageIds.length === 0)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{exporting ? 'Compiling EPUB…' : 'Compile & Download .epub'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Controls (7 cols) */}
        <div className="xl:col-span-7 space-y-5">
          {/* 1. Chapter & Entry Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" /> 1. Chapters &amp; Order ({options.selectedPostIds.length + options.selectedPageIds.length} selected)
              </span>
              <div className="flex gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    setOptions({
                      ...options,
                      selectedPostIds: publishedPosts.map((p) => p.id),
                      selectedPageIds: availablePages.map((p) => p.id),
                    })
                  }
                  className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setOptions({ ...options, selectedPostIds: [], selectedPageIds: [] })}
                  className="text-slate-500 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 max-h-44 overflow-y-auto space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500 mb-1">Posts</div>
                {publishedPosts.map((post) => {
                  const selected = options.selectedPostIds.includes(post.id);
                  return (
                    <div key={post.id} className="flex items-center justify-between gap-2 text-xs">
                      <label className="flex items-center gap-2 truncate cursor-pointer text-slate-800 dark:text-slate-200">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleId('selectedPostIds', post.id)}
                        />
                        <span className="truncate">{post.title}</span>
                      </label>
                      {selected && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => movePostOrder(post.id, -1)}
                            className="p-0.5 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                            aria-label="Move chapter up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePostOrder(post.id, 1)}
                            className="p-0.5 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                            aria-label="Move chapter down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 max-h-44 overflow-y-auto space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500 mb-1">Static Pages</div>
                {availablePages.map((pg) => (
                  <label
                    key={pg.id}
                    className="flex items-center gap-2 text-xs truncate cursor-pointer text-slate-800 dark:text-slate-200"
                  >
                    <input
                      type="checkbox"
                      checked={options.selectedPageIds.includes(pg.id)}
                      onChange={() => toggleId('selectedPageIds', pg.id)}
                    />
                    <span className="truncate">{pg.title}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Content Block Selection */}
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">
              2. Included Content Blocks ({options.includedBlockTypes.length}/{ALL_EPUB_BLOCK_TYPES.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_EPUB_BLOCK_TYPES.map((bt) => {
                const active = options.includedBlockTypes.includes(bt);
                return (
                  <button
                    key={bt}
                    type="button"
                    onClick={() => toggleBlockType(bt)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{EPUB_BLOCK_TYPE_LABELS[bt]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Trim Size, Page Layout & Image Mask Shape */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Trim / Page Size
              </label>
              <select
                value={options.pageSize}
                onChange={(e) => setOptions({ ...options, pageSize: e.target.value as EpubPageSize })}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {(Object.keys(EPUB_PAGE_SIZES) as EpubPageSize[]).map((sz) => (
                  <option key={sz} value={sz}>
                    {EPUB_PAGE_SIZES[sz].label} ({EPUB_PAGE_SIZES[sz].dimensions})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                <Layout className="w-3.5 h-3.5" /> Page Layout
              </label>
              <select
                value={options.layout}
                onChange={(e) => setOptions({ ...options, layout: e.target.value as EpubPageLayout })}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {(Object.keys(EPUB_LAYOUTS) as EpubPageLayout[]).map((ly) => (
                  <option key={ly} value={ly}>
                    {EPUB_LAYOUTS[ly].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                <Shapes className="w-3.5 h-3.5" /> Image Shape / Mask
              </label>
              <select
                value={options.imageShape}
                onChange={(e) => setOptions({ ...options, imageShape: e.target.value as EpubImageShape })}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {(Object.keys(EPUB_IMAGE_SHAPES) as EpubImageShape[]).map((sh) => (
                  <option key={sh} value={sh}>
                    {EPUB_IMAGE_SHAPES[sh].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4. Typography & Book Structure */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Typography</label>
              <select
                value={options.fontFamily}
                onChange={(e) =>
                  setOptions({ ...options, fontFamily: e.target.value as EpubExportOptions['fontFamily'] })
                }
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="serif">Literary Serif</option>
                <option value="editorial-mix">Sans + Serif Mix</option>
                <option value="sans">Modern Sans</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Body Size ({options.fontSizePx}px)
              </label>
              <input
                type="range"
                min={12}
                max={20}
                value={options.fontSizePx}
                onChange={(e) => setOptions({ ...options, fontSizePx: Number(e.target.value) })}
                className="w-full verselio-range"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Margins ({options.marginMm}mm)
              </label>
              <input
                type="range"
                min={8}
                max={28}
                value={options.marginMm}
                onChange={(e) => setOptions({ ...options, marginMm: Number(e.target.value) })}
                className="w-full verselio-range"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Cover Accent</label>
              <input
                type="color"
                value={options.coverAccentColor}
                onChange={(e) => setOptions({ ...options, coverAccentColor: e.target.value })}
                className="w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-700 dark:text-slate-300">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeCover}
                onChange={(e) => setOptions({ ...options, includeCover: e.target.checked })}
              />
              Generate Cover Page
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeToc}
                onChange={(e) => setOptions({ ...options, includeToc: e.target.checked })}
              />
              Table of Contents (nav.xhtml)
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeDropCaps}
                onChange={(e) => setOptions({ ...options, includeDropCaps: e.target.checked })}
              />
              Editorial Drop Caps
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeRunningHeader}
                onChange={(e) => setOptions({ ...options, includeRunningHeader: e.target.checked })}
              />
              Running Headers
            </label>
          </div>

          {/* 5. Edition Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <input
              value={options.bookTitle}
              onChange={(e) => setOptions({ ...options, bookTitle: e.target.value })}
              placeholder="Book Title"
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <input
              value={options.bookSubtitle}
              onChange={(e) => setOptions({ ...options, bookSubtitle: e.target.value })}
              placeholder="Subtitle"
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <input
              value={options.bookAuthor}
              onChange={(e) => setOptions({ ...options, bookAuthor: e.target.value })}
              placeholder="Author / Editor"
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <input
              value={options.publisher}
              onChange={(e) => setOptions({ ...options, publisher: e.target.value })}
              placeholder="Publisher"
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <input
              value={options.isbn}
              onChange={(e) => setOptions({ ...options, isbn: e.target.value })}
              placeholder="ISBN (optional)"
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <select
              value={options.coverImageUrl}
              onChange={(e) => setOptions({ ...options, coverImageUrl: e.target.value })}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              <option value="">Cover Image: Auto / Typographic</option>
              {imageMedia.map((m) => (
                <option key={m.id} value={m.url}>
                  {m.title}
                </option>
              ))}
            </select>
            <input
              value={options.dedication}
              onChange={(e) => setOptions({ ...options, dedication: e.target.value })}
              placeholder="Dedication line (optional)"
              className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <textarea
              rows={2}
              value={options.editionNote}
              onChange={(e) => setOptions({ ...options, editionNote: e.target.value })}
              placeholder="Colophon / Edition notice"
              className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Right Live EPUB Page Preview (5 cols) */}
        <div className="xl:col-span-5 flex flex-col items-center justify-start bg-slate-100/80 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
          <div className="w-full flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" /> Live Book Page ({pageSpec.dimensions})
            </span>
            <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-[11px]">
              <button
                type="button"
                onClick={() => setPreviewMode('cover')}
                className={`px-2.5 py-1 cursor-pointer ${
                  previewMode === 'cover'
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                Cover
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('chapter')}
                className={`px-2.5 py-1 cursor-pointer ${
                  previewMode === 'chapter'
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                Chapter
              </button>
            </div>
          </div>

          <div
            className="w-full max-w-[320px] bg-white text-slate-900 rounded-md shadow-xl border border-slate-200 overflow-hidden flex flex-col"
            style={{
              aspectRatio: pageSpec.aspectRatio,
              padding: `${Math.max(12, Math.round(options.marginMm * 0.9))}px`,
              fontFamily:
                options.fontFamily === 'sans'
                  ? 'system-ui, sans-serif'
                  : 'Georgia, serif',
            }}
          >
            {previewMode === 'cover' ? (
              <div
                className="flex-1 flex flex-col items-center justify-between text-center border border-slate-200 p-4"
                style={{ borderTop: `6px solid ${options.coverAccentColor}` }}
              >
                <div
                  className="text-[10px] uppercase tracking-[0.2em] font-semibold"
                  style={{ color: options.coverAccentColor }}
                >
                  {options.publisher || 'Verselio Press'}
                </div>
                <div className="space-y-2 w-full">
                  {sampleHero && (
                    <img
                      src={sampleHero}
                      alt="Cover plate"
                      className="w-32 h-32 mx-auto object-cover"
                      style={shapeSpec.previewStyle}
                    />
                  )}
                  <h4 className="text-lg font-bold leading-tight text-slate-900">
                    {options.bookTitle || 'Untitled Edition'}
                  </h4>
                  <p className="text-[11px] text-slate-500">{options.bookSubtitle}</p>
                </div>
                <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-700">
                  {options.bookAuthor}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden">
                {options.includeRunningHeader && (
                  <div className="flex justify-between text-[9px] uppercase tracking-widest text-slate-400 border-b border-slate-200 pb-1 mb-2.5">
                    <span className="truncate">{options.bookTitle}</span>
                    <span>CH. 01</span>
                  </div>
                )}
                <div
                  className={`mb-2 ${
                    options.layout === 'classic-book'
                      ? 'text-center'
                      : options.layout === 'magazine-split'
                        ? 'border-l-4 pl-2'
                        : ''
                  }`}
                  style={
                    options.layout === 'magazine-split'
                      ? { borderColor: options.coverAccentColor }
                      : undefined
                  }
                >
                  <div
                    className="text-[9px] uppercase tracking-widest font-semibold"
                    style={{ color: options.coverAccentColor }}
                  >
                    Chapter One
                  </div>
                  <h4 className="text-sm font-bold leading-snug text-slate-900">
                    {samplePost?.title || 'Editorial Chapter Preview'}
                  </h4>
                </div>
                {sampleHero && (
                  <img
                    src={sampleHero}
                    alt="Chapter figure"
                    className="w-full h-28 object-cover mb-2.5"
                    style={shapeSpec.previewStyle}
                  />
                )}
                <p
                  className={`text-slate-700 leading-relaxed ${
                    options.layout === 'classic-book' ? 'text-justify' : 'text-left'
                  }`}
                  style={{
                    fontSize: `${Math.max(10, Math.round(options.fontSizePx * 0.72))}px`,
                    lineHeight: options.lineHeight,
                  }}
                >
                  {options.includeDropCaps && (
                    <span
                      className="float-left text-2xl font-bold leading-none pr-1 pt-0.5"
                      style={{ color: options.coverAccentColor }}
                    >
                      {(samplePost?.excerpt || 'W').slice(0, 1)}
                    </span>
                  )}
                  {(samplePost?.excerpt || 'When architecture meets durable flat-file publishing, every typographic margin serves the reader.').slice(
                    options.includeDropCaps ? 1 : 0
                  )}
                </p>
              </div>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 text-center">
            {EPUB_LAYOUTS[options.layout].description}
          </p>
        </div>
      </div>
    </div>
  );
};
