import React, { useEffect, useState } from 'react';
import {
  Download,
  FileJson2,
  Package,
  ArchiveRestore,
  Upload,
  Rss,
  Server,
  ShieldCheck,
  RefreshCw,
  Zap,
  CheckCircle2,
  Layers,
  Puzzle,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api/client';
import type { CmsStateBundle, EpubExportOptions, JsonExportOptions } from '../types/cms';
import { sanitizeJsonFilename } from '../utils/jsonExport';
import { analyzeDeepVaultExport } from '../utils/exportAnalyzer';
import { EpubStudioPanel } from './EpubStudioPanel';
import { JsonExportStudioPanel } from './JsonExportStudioPanel';
import { AnimatedLottieIcon } from './AnimatedLottieIcon';

interface ToolsAndExportViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
  onOpenPreview: () => void;
}

const SAMPLE_WXR = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:wp="http://wordpress.org/export/1.2/" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:excerpt="http://wordpress.org/export/1.2/excerpt/">
  <channel>
    <item>
      <title>Migrating from Legacy Database CMS to Verselio Static HTML5</title>
      <wp:post_type>post</wp:post_type>
      <wp:status>publish</wp:status>
      <wp:post_name>migrating-to-verselio-static</wp:post_name>
      <wp:post_date>2026-11-18 10:30:00</wp:post_date>
      <content:encoded><![CDATA[<h2>Zero-Downtime Migration</h2><p>Imported cleanly via WordPress WXR into compressed monthly Verselio flat files.</p>]]></content:encoded>
      <category domain="category"><![CDATA[Static Web & Security]]></category>
      <category domain="post_tag"><![CDATA[WordPress Migration]]></category>
    </item>
  </channel>
</rss>`;

export const ToolsAndExportView: React.FC<ToolsAndExportViewProps> = ({
  state,
  onStateChange,
  onOpenPreview,
}) => {
  const [tab, setTab] = useState<'export' | 'json-studio' | 'epub-studio' | 'backups' | 'import' | 'configs'>('export');
  const [artifacts, setArtifacts] = useState<{
    rssXml: string;
    sitemapXml: string;
    serverConfigs: Record<string, string>;
  } | null>(null);
  const [activeConfigKey, setActiveConfigKey] = useState<string>('.htaccess');
  const [wxXml, setWxXml] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Backup schedule draft
  const [cmsDraft, setCmsDraft] = useState(state.cmsSettings);

  useEffect(() => {
    setCmsDraft(state.cmsSettings);
  }, [state.cmsSettings]);

  useEffect(() => {
    api.getExportPreviewArtifacts().then(setArtifacts).catch(() => {});
  }, [state.posts.length, state.pages.length, state.aliases.length]);

  const flash = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 4000);
  };

  const handleDownload = async (format: 'zip' | 'epub' | 'json' | 'html' | 'txt' | 'rss', filename: string) => {
    setBusy(true);
    try {
      await api.downloadProtectedFile(`/api/export/${format}`, filename);
      flash(`Downloaded ${filename}.`);
    } catch (err) {
      flash((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleExportCustomEpub = async (options: EpubExportOptions) => {
    setBusy(true);
    try {
      const slugTitle = (options.bookTitle || 'verselio-edition')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      await api.exportCustomEpub(options, `${slugTitle || 'verselio-edition'}.epub`);
      flash(`Compiled custom EPUB 3.0 edition "${options.bookTitle}".`);
    } catch (err) {
      flash((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleExportCustomJson = async (options: JsonExportOptions) => {
    setBusy(true);
    try {
      const filename = sanitizeJsonFilename(options.filename, 'verselio-export');
      await api.exportCustomJson(options, filename);
      flash(`Downloaded structured JSON export "${filename}".`);
    } catch (err) {
      flash((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleBuildStatic = async () => {
    setBusy(true);
    try {
      const res = await api.buildStaticSite();
      const kbInfo = res.summary
        ? ` (${(res.summary.cssBytes / 1024).toFixed(1)} KB CSS, ${(res.summary.jsBytes / 1024).toFixed(1)} KB JS, ${res.summary.enabledPluginIds.length} active plugins)`
        : '';
      flash(`Analyzed vault & rendered ${res.builtFiles.length} optimized HTML5 files${kbInfo}.`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Static HTML5 build failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleWpImport = async () => {
    if (!wxXml.trim()) return;
    setBusy(true);
    try {
      const res = await api.importWordPress(wxXml);
      onStateChange(res.state);
      setWxXml('');
      flash(`Imported ${res.importedPostsCount} post(s) and ${res.importedPagesCount} page(s) from WordPress WXR.`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'WordPress WXR import failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBackupPolicy = async () => {
    try {
      const res = await api.saveCollection('cmsSettings', cmsDraft);
      onStateChange(res.state);
      flash('Backup schedule & retention policy saved.');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to save backup policy.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800/70 flex items-center justify-center shrink-0">
            <AnimatedLottieIcon name="rocket" size={34} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Static Export, WordPress Import &amp; PQ Backups
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Universal ZIP for Apache, Nginx, Caddy, IIS, Vercel, Netlify, Cloudflare &amp; GitHub Pages · Multi-format export · Encrypted backups
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={handleBuildStatic}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Rebuild Static HTML5</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleDownload('json', 'verselio-export.json')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileJson2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleDownload('zip', 'verselio-static-site.zip')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Package className="w-3.5 h-3.5" />
            <span>Download Universal ZIP</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
          {message}
        </div>
      )}

      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
        {[
          { id: 'export', label: 'Exports (ZIP, EPUB, JSON, HTML, TXT)' },
          { id: 'json-studio', label: 'JSON Export Studio' },
          { id: 'epub-studio', label: 'EPUB 3.0 Book Studio' },
          { id: 'configs', label: 'Webserver Configs & RSS' },
          { id: 'backups', label: `Encrypted Backups (${state.backups.length})` },
          { id: 'import', label: 'WordPress Importer' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* EXPORT TAB */}
      {tab === 'export' && (() => {
        const deep = analyzeDeepVaultExport(state);
        const activeModules = deep.manifest.modules.filter((m) => m.included);
        const activeKb = (deep.estimatedActiveBundleBytes / 1024).toFixed(1);
        return (
        <div className="space-y-5">
          {/* Pre-Export Deep Vault & Plugin Code Analysis */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Pre-Export Deep Vault &amp; Plugin Optimization Audit
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Deeply inspects every post, page, nested block, theme setting, store gateway, and enabled plugin so every active plugin is published while keeping static HTML5/CSS/JS as light as possible.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0 flex-wrap">
                <div className="text-right text-xs">
                  <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                    {deep.estimatedHtmlFilesCount} HTML5 files · ~{activeKb} KB active modules
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {deep.enabledPlugins.length} enabled plugins published · {deep.totalBlocksCount} blocks
                    {deep.nestedBlocksCount > 0 ? ` (${deep.nestedBlocksCount} nested)` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleBuildStatic}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                  <span>Analyze &amp; Render Code</span>
                </button>
              </div>
            </div>

            {/* Deep Section-by-Section Vault Analysis */}
            <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                <span>Deep Section Analysis Before Render ({deep.sections.length} Vault Sections)</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {deep.sections.map((sec) => (
                  <div
                    key={sec.id}
                    className="p-3.5 rounded-lg bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {sec.title}
                      </span>
                      {sec.status === 'ready' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-blue-700 dark:text-blue-400">
                      {sec.summary}
                    </div>
                    <ul className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      {sec.details.map((line, i) => (
                        <li key={i} className="leading-snug">
                          • {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Enabled Plugins — All Active Plugins Are Published */}
            <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Puzzle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Enabled Plugins Published in Build ({deep.enabledPlugins.length})</span>
              </div>
              {deep.enabledPlugins.length === 0 ? (
                <div className="text-xs text-slate-500">
                  No optional plugins enabled — exporting pure core HTML5/CSS/JS shell.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {deep.enabledPlugins.map((plg) => (
                    <div
                      key={plg.id}
                      className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {plg.name}
                        </span>
                        <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400 shrink-0">
                          v{plg.version} · Published
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {plg.usageDetail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Runtime Code Modules Included */}
            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Optimized Runtime Modules Rendered ({activeModules.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {activeModules.map((mod) => (
                  <div
                    key={mod.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-xs"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {mod.label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 shrink-0">
                      {((mod.estimatedCssBytes + mod.estimatedJsBytes) / 1024).toFixed(1)} KB
                    </span>
                  </div>
                ))}
                {activeModules.length === 0 && (
                  <div className="text-xs text-slate-500 col-span-full">
                    Core lightweight HTML5 shell only — zero optional runtime overhead.
                  </div>
                )}
              </div>
            </div>

            {deep.preflightNotes.length > 0 && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
                {deep.preflightNotes.map((note, idx) => (
                  <div
                    key={idx}
                    className="text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-1.5"
                  >
                    <span className="text-blue-600 dark:text-blue-400 font-bold">›</span>
                    <span>{note}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              format: 'zip' as const,
              title: 'Universal Static Website (.ZIP)',
              desc: 'Minified HTML5, CSS, JS, images, 404.html, rss.xml, sitemap.xml, search-index.json + Apache, Nginx, Caddy, IIS, Vercel, Netlify, Cloudflare & GitHub Pages configs.',
              file: 'verselio-static-site.zip',
              primary: true,
            },
            {
              format: 'epub' as const,
              title: 'EPUB 3.0 E-Book Archive (.EPUB)',
              desc: 'Compiles published articles into a valid DRM-free EPUB book package with OEBPS manifest and chapters.',
              file: 'verselio-archive.epub',
            },
            {
              format: 'json' as const,
              title: 'Structured JSON Export (.JSON)',
              desc: 'Complete portable JSON bundle of posts, pages, taxonomies, blueprints, menus, store, and settings.',
              file: 'verselio-export.json',
            },
            {
              format: 'html' as const,
              title: 'Single-File HTML5 Archive (.HTML)',
              desc: 'Self-contained semantic HTML5 publication archive ready for offline reading or archival printing.',
              file: 'verselio-archive.html',
            },
            {
              format: 'txt' as const,
              title: 'Plain Text Export (.TXT)',
              desc: 'Ultra-lightweight human-readable plain text manuscript of all posts and pages.',
              file: 'verselio-export.txt',
            },
            {
              format: 'rss' as const,
              title: 'RSS 2.0 Media Feed (.XML)',
              desc: `Includes title, description, and resized featured hero image enclosures (${state.siteSettings.rssImageWidth}×${state.siteSettings.rssImageHeight}).`,
              file: 'rss.xml',
            },
          ].map((item) => (
            <div
              key={item.format}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {item.desc}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDownload(item.format, item.file)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer ${
                    item.primary
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export {item.format.toUpperCase()}</span>
                </button>
                {item.format === 'epub' && (
                  <button
                    type="button"
                    onClick={() => setTab('epub-studio')}
                    className="px-3 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  >
                    Customize EPUB
                  </button>
                )}
                {item.format === 'json' && (
                  <button
                    type="button"
                    onClick={() => setTab('json-studio')}
                    className="px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                  >
                    Customize JSON
                  </button>
                )}
                {item.primary && (
                  <button
                    type="button"
                    onClick={onOpenPreview}
                    className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Preview Site
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        </div>
        );
      })()}

      {/* JSON EXPORT STUDIO TAB */}
      {tab === 'json-studio' && (
        <JsonExportStudioPanel state={state} busy={busy} onExportJson={handleExportCustomJson} />
      )}

      {/* EPUB 3.0 STUDIO TAB */}
      {tab === 'epub-studio' && (
        <EpubStudioPanel state={state} onExportEpub={handleExportCustomEpub} />
      )}

      {/* WEBSERVER CONFIGS & RSS PREVIEW */}
      {tab === 'configs' && artifacts && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Server className="w-4 h-4 text-blue-600" />
                Included Webserver Configurations
              </h2>
              <div className="flex gap-1 flex-wrap">
                {Object.keys(artifacts.serverConfigs).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setActiveConfigKey(k)}
                    className={`px-2 py-1 text-[11px] font-mono rounded cursor-pointer ${
                      activeConfigKey === k
                        ? 'bg-slate-900 text-white dark:bg-blue-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
            <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-80">
              {artifacts.serverConfigs[activeConfigKey]}
            </pre>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Rss className="w-4 h-4 text-amber-600" />
              Generated rss.xml (Resized Hero Enclosures)
            </h2>
            <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-80">
              {artifacts.rssXml}
            </pre>
          </div>
        </div>
      )}

      {/* POST-QUANTUM ENCRYPTED BACKUPS */}
      {tab === 'backups' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 h-fit">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Backup Schedule &amp; Retention
            </h2>
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span>Auto-backup whenever content is saved</span>
              <input
                type="checkbox"
                checked={cmsDraft.backupOnSave}
                onChange={(e) => setCmsDraft((c) => ({ ...c, backupOnSave: e.target.checked }))}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Every</label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={cmsDraft.backupScheduleValue}
                  onChange={(e) =>
                    setCmsDraft((c) => ({ ...c, backupScheduleValue: Math.max(1, Number(e.target.value)) }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Unit</label>
                <select
                  value={cmsDraft.backupScheduleUnit}
                  onChange={(e) =>
                    setCmsDraft((c) => ({ ...c, backupScheduleUnit: e.target.value as 'minutes' | 'hours' }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="minutes">Minutes</option>
                  <option value="hours">Hours</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Max Backups to Retain (Auto-Rotate)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={cmsDraft.maxBackups}
                onChange={(e) =>
                  setCmsDraft((c) => ({ ...c, maxBackups: Math.max(1, Number(e.target.value)) }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveBackupPolicy}
                className="flex-1 py-2 px-3 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-medium cursor-pointer"
              >
                Save Policy
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await api.createBackup();
                    onStateChange(res.state);
                    flash('Created compressed ML-KEM-768 encrypted backup snapshot.');
                  } catch (err) {
                    flash(err instanceof Error ? err.message : 'Backup creation failed.');
                  }
                }}
                className="flex-1 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                Backup Now
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            <div className="px-5 py-3.5 text-xs font-medium text-slate-500 flex justify-between">
              <span>Post-Quantum Encrypted Vault Snapshots (verselio-store/backups/)</span>
              <span className="font-mono">ML-KEM-768 + AES-256-GCM</span>
            </div>
            {state.backups.map((bak) => (
              <div key={bak.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    {bak.filename}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {new Date(bak.createdAt).toLocaleString()} · {bak.reason} · {(bak.sizeBytes / 1024).toFixed(1)} KB ({bak.compressionRatio}% compressed)
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => api.downloadProtectedFile(`/api/backups/${bak.id}/download`, bak.filename)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await api.restoreBackup(bak.id);
                        onStateChange(res.state);
                        flash(`Restored snapshot ${bak.filename}.`);
                      } catch (err) {
                        flash(err instanceof Error ? err.message : 'Restore failed.');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
                  >
                    <ArchiveRestore className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WORDPRESS WXR IMPORTER */}
      {tab === 'import' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                WordPress WXR / XML Importer
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Import posts, pages, categories, and tags directly from a WordPress export file into monthly Verselio folders
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWxXml(SAMPLE_WXR)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Load Sample WXR
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload .XML</span>
                <input
                  type="file"
                  accept=".xml"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => setWxXml(String(reader.result || ''));
                    reader.readAsText(f);
                  }}
                />
              </label>
            </div>
          </div>

          <textarea
            rows={10}
            value={wxXml}
            onChange={(e) => setWxXml(e.target.value)}
            placeholder="Paste WordPress WXR XML export here or upload an .xml file..."
            className="w-full px-3.5 py-3 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />

          <button
            type="button"
            disabled={busy || !wxXml.trim()}
            onClick={handleWpImport}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer"
          >
            Run WordPress Import
          </button>
        </div>
      )}
    </div>
  );
};
