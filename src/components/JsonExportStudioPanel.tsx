import React, { useMemo, useState } from 'react';
import {
  Braces,
  Check,
  Copy,
  Download,
  FileJson2,
  ShieldCheck,
} from 'lucide-react';
import type {
  CmsStateBundle,
  JsonExportCollectionKey,
  JsonExportFormat,
  JsonExportOptions,
} from '../types/cms';
import {
  ALL_JSON_EXPORT_COLLECTIONS,
  DEFAULT_JSON_EXPORT_OPTIONS,
  sanitizeJsonFilename,
  serializeJsonExport,
} from '../utils/jsonExport';

interface JsonExportStudioPanelProps {
  state: CmsStateBundle;
  busy?: boolean;
  onExportJson: (options: JsonExportOptions) => Promise<void>;
}

const FORMAT_CARDS: Array<{
  id: JsonExportFormat;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'cms-bundle',
    title: 'Portable CMS Bundle',
    subtitle: 'Versioned Verselio schema with all selected collections for migration or archival.',
  },
  {
    id: 'headless-api',
    title: 'Headless API Feed',
    subtitle: 'Frontend-ready JSON with resolved authors, categories, paths, and reading times.',
  },
  {
    id: 'json-feed',
    title: 'JSON Feed 1.1',
    subtitle: 'Standard jsonfeed.org/version/1.1 syndication feed of published posts.',
  },
];

const CONTENT_ONLY_KEYS: JsonExportCollectionKey[] = [
  'posts',
  'pages',
  'categories',
  'tags',
  'authors',
  'media',
  'galleries',
];

export const JsonExportStudioPanel: React.FC<JsonExportStudioPanelProps> = ({
  state,
  busy = false,
  onExportJson,
}) => {
  const defaultSlug = useMemo(
    () =>
      (state.siteSettings.siteName || 'verselio')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'verselio',
    [state.siteSettings.siteName]
  );

  const [options, setOptions] = useState<JsonExportOptions>({
    ...DEFAULT_JSON_EXPORT_OPTIONS,
    filename: `${defaultSlug}-export`,
  });
  const [copied, setCopied] = useState(false);

  const preview = useMemo(() => serializeJsonExport(state, options), [state, options]);

  const totalItems = useMemo(
    () => Object.values(preview.counts).reduce((sum, n) => sum + n, 0),
    [preview.counts]
  );

  const previewSnippet = useMemo(() => {
    const maxChars = 14000;
    if (preview.jsonString.length <= maxChars) return preview.jsonString;
    return `${preview.jsonString.slice(0, maxChars)}\n... (${(
      (preview.jsonString.length - maxChars) /
      1024
    ).toFixed(1)} KB more in downloaded file)`;
  }, [preview.jsonString]);

  const toggleCollection = (key: JsonExportCollectionKey) => {
    setOptions((prev) => {
      const exists = prev.collections.includes(key);
      return {
        ...prev,
        collections: exists
          ? prev.collections.filter((k) => k !== key)
          : [...prev.collections, key],
      };
    });
  };

  const handleFormatChange = (format: JsonExportFormat) => {
    setOptions((prev) => ({
      ...prev,
      format,
      filename:
        format === 'json-feed'
          ? `${defaultSlug}-feed`
          : format === 'headless-api'
            ? `${defaultSlug}-headless-api`
            : `${defaultSlug}-export`,
    }));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(preview.jsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted frames
    }
  };

  const isFeedFormat = options.format === 'json-feed';
  const headlessExcluded = new Set<JsonExportCollectionKey>([
    'blueprints',
    'themes',
    'fonts',
    'coupons',
    'plugins',
    'animations',
  ]);
  const eligibleCollections =
    options.format === 'headless-api'
      ? ALL_JSON_EXPORT_COLLECTIONS.filter((c) => !headlessExcluded.has(c.key))
      : ALL_JSON_EXPORT_COLLECTIONS;
  const activeSelectedCount = eligibleCollections.filter((c) =>
    options.collections.includes(c.key)
  ).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Configuration Controls */}
      <div className="lg:col-span-6 space-y-5">
        {/* Format Selector */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <FileJson2 className="w-4 h-4 text-blue-600" />
              <span>Export Schema &amp; Format</span>
            </h2>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              UTF-8 JSON
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {FORMAT_CARDS.map((card) => {
              const active = options.format === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleFormatChange(card.id)}
                  className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {card.title}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                    {card.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Collections Selector */}
        {!isFeedFormat && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Collections to Include ({activeSelectedCount}/{eligibleCollections.length})
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setOptions((prev) => ({
                      ...prev,
                      collections: ALL_JSON_EXPORT_COLLECTIONS.map((c) => c.key),
                    }))
                  }
                  className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setOptions((prev) => ({
                      ...prev,
                      collections: [...CONTENT_ONLY_KEYS],
                    }))
                  }
                  className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Content Only
                </button>
                <button
                  type="button"
                  onClick={() => setOptions((prev) => ({ ...prev, collections: [] }))}
                  className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ALL_JSON_EXPORT_COLLECTIONS.map((col) => {
                const checked = options.collections.includes(col.key);
                const disabledInHeadless =
                  options.format === 'headless-api' &&
                  ['blueprints', 'themes', 'fonts', 'coupons', 'plugins', 'animations'].includes(col.key);
                return (
                  <label
                    key={col.key}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                      disabledInHeadless
                        ? 'opacity-45 cursor-not-allowed border-slate-200 dark:border-slate-800'
                        : checked
                          ? 'border-blue-500/60 bg-blue-50/40 dark:bg-blue-950/20 text-slate-900 dark:text-white cursor-pointer'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={disabledInHeadless}
                      checked={checked && !disabledInHeadless}
                      onChange={() => toggleCollection(col.key)}
                    />
                    <span className="truncate">{col.label}</span>
                  </label>
                );
              })}
            </div>
          </section>
        )}

        {/* Content & Privacy Options */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Filtering, Formatting &amp; Privacy
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {!isFeedFormat && (
              <>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.publishedOnly}
                    onChange={(e) => setOptions((p) => ({ ...p, publishedOnly: e.target.checked }))}
                  />
                  <span>Published entries only</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeBlocks}
                    onChange={(e) => setOptions((p) => ({ ...p, includeBlocks: e.target.checked }))}
                  />
                  <span>Include content blocks</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeHtml}
                    onChange={(e) => setOptions((p) => ({ ...p, includeHtml: e.target.checked }))}
                  />
                  <span>Include HTML body</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeMarkdown}
                    onChange={(e) => setOptions((p) => ({ ...p, includeMarkdown: e.target.checked }))}
                  />
                  <span>Include Markdown body</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeRevisions}
                    onChange={(e) => setOptions((p) => ({ ...p, includeRevisions: e.target.checked }))}
                  />
                  <span>Include revision history</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.redactPrivateData}
                    onChange={(e) => setOptions((p) => ({ ...p, redactPrivateData: e.target.checked }))}
                  />
                  <span>Redact emails &amp; webhooks</span>
                </label>
              </>
            )}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={options.pretty}
                onChange={(e) => setOptions((p) => ({ ...p, pretty: e.target.checked }))}
              />
              <span>Pretty-print (2-space indent)</span>
            </label>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Output Filename
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={options.filename}
                onChange={(e) => setOptions((p) => ({ ...p, filename: e.target.value }))}
                placeholder="verselio-export"
                className="flex-1 px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">.json</span>
            </div>
            <div className="flex items-start gap-2 text-[11px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900 rounded-lg px-3 py-2">
              <ShieldCheck className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                Admin accounts, customer orders, payment gateway credentials, and encrypted vault keys are always excluded from JSON exports.
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Right: Live Preview & Download */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col gap-4 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Braces className="w-4 h-4 text-blue-600" />
                <span>Live JSON Preview</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                {sanitizeJsonFilename(options.filename)} · {(preview.byteSize / 1024).toFixed(1)} KB · {totalItems} record(s)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy JSON'}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onExportJson(options)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .JSON</span>
              </button>
            </div>
          </div>

          <pre
            data-testid="json-export-preview"
            className="flex-1 min-h-[380px] max-h-[540px] p-4 rounded-lg bg-slate-950 text-emerald-300 text-[11px] leading-relaxed font-mono overflow-auto border border-slate-800"
          >
            {previewSnippet}
          </pre>
        </section>
      </div>
    </div>
  );
};
