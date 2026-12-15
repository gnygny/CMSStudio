import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  FileText,
  Layers,
  HardDrive,
  ShieldCheck,
  Plus,
  Download,
  FolderOpen,
  ArrowUpRight,
} from 'lucide-react';
import type { CmsStateBundle } from '../types/cms';

interface DashboardViewProps {
  state: CmsStateBundle;
  onNavigate: (section: string, itemId?: string) => void;
  onExportZip: () => void;
}

function formatKb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onExportZip,
}) => {
  const publishedPosts = state.posts.filter((p) => p.status === 'published').length;
  const scheduledPosts = state.posts.filter((p) => p.status === 'scheduled').length;
  const totalViews = state.analytics.dailyViews.reduce((sum, d) => sum + d.views, 0);
  const storage = state.analytics.storageStats;

  return (
    <div className="space-y-8">
      {/* Top welcome & quick actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {state.siteSettings.siteName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Flat-file static site overview · {state.securitySettings.pqAlgorithm} · Zero cookies
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onNavigate('posts', '__new__')}
            className="vsl-btn-spring inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Post</span>
          </button>
          <button
            type="button"
            onClick={onExportZip}
            className="vsl-btn-spring inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Static ZIP</span>
          </button>
        </div>
      </div>

      {/* KPI Strip — 4-column single elevation hairline cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('posts')}
          className="vsl-modern-card group text-left p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-blue-500/50 dark:hover:border-blue-500/40 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Posts &amp; Essays</span>
            <FileText className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {state.posts.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {publishedPosts} published · {scheduledPosts} scheduled
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pages')}
          className="vsl-modern-card group text-left p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-blue-500/50 dark:hover:border-blue-500/40 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Pages &amp; Aliases</span>
            <Layers className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {state.pages.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {state.aliases.length} preserved URL redirect{state.aliases.length === 1 ? '' : 's'}
          </div>
        </button>

        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Compressed Vault</span>
            <HardDrive className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatKb(storage.compressedBytes)}
          </div>
          <div className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
            {storage.savingsPercent}% saved via {state.cmsSettings.compressionMethod.toUpperCase()} ({formatKb(storage.rawBytes)} raw)
          </div>
          <div
            className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
            title={`Vault uses ${Math.max(4, Math.min(100, Math.round((storage.compressedBytes / Math.max(1, storage.rawBytes)) * 100)))}% of raw size`}
          >
            <div
              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
              style={{
                width: `${Math.max(4, Math.min(100, Math.round((storage.compressedBytes / Math.max(1, storage.rawBytes)) * 100)))}%`,
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('tools')}
          className="vsl-modern-card group text-left p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-blue-500/50 dark:hover:border-blue-500/40 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>PQ Backups &amp; Views</span>
            <ShieldCheck className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {totalViews.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            14-day static views · {state.backups.length}/{state.cmsSettings.maxBackups} encrypted backups
          </div>
        </button>
      </div>

      {/* Analytics Chart + Flat-File Monthly Folders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Static Delivery Analytics
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Privacy-preserving server hit metrics without cookies or visitor tracking
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              14-day total · {totalViews.toLocaleString()} hits
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={state.analytics.dailyViews} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="vslViewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-200 dark:text-slate-800" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area isAnimationActive={false} type="monotone" dataKey="views" name="Page Views" stroke="#2563eb" strokeWidth={2} fill="url(#vslViewsGrad)" />
                <Area isAnimationActive={false} type="monotone" dataKey="visitors" name="Unique Reads" stroke="#64748b" strokeWidth={1.5} fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Flat-File Architecture
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Separated directories &amp; monthly content vaults
            </p>
            <div className="space-y-2.5 text-xs">
              {['content/', 'themes/', 'plugins/', 'data/', 'config/', 'backups/'].map((dir) => (
                <div
                  key={dir}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                >
                  <span className="font-mono text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
                    verselio-store/{dir}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">PQ + {state.cmsSettings.compressionMethod}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Monthly Content Folders
            </div>
            <div className="space-y-1.5">
              {storage.monthlyFolders.map((mf) => (
                <div key={mf.month} className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-slate-600 dark:text-slate-400">content/{mf.month}/</span>
                  <span className="text-slate-900 dark:text-slate-200">
                    {mf.files} files · {formatKb(mf.bytes)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Recent Entries + Top Static Pages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Recent &amp; Scheduled Posts
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('posts')}
              className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
            >
              Manage all
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.posts.slice(0, 5).map((post) => {
              const statusTone =
                post.status === 'published'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : post.status === 'scheduled'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400';
              const statusLabel =
                post.status.charAt(0).toUpperCase() + post.status.slice(1);
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onNavigate('posts', post.id)}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center justify-between gap-4 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {post.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      <span className={`font-medium ${statusTone}`}>{statusLabel}</span>
                      {' · '}
                      {post.monthFolder} · Rev #{post.revisionCounter}
                      {post.paywall.enabled ? ` · PayPal $${post.paywall.price}` : ''}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Top Pre-Built Static Routes
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Avg response</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.analytics.topPages.map((row) => (
              <div key={row.path} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {row.title}
                  </div>
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                    {row.path}
                  </div>
                </div>
                <div className="text-right font-mono text-xs tabular-nums shrink-0">
                  <div className="text-slate-900 dark:text-slate-100 font-medium">
                    {row.views.toLocaleString()} views
                  </div>
                  <div className="text-emerald-700 dark:text-emerald-400">{row.avgLoadMs} ms</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
