import React, { useState } from 'react';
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
  Image as ImageIcon,
  Palette,
  Sparkles,
  Compass,
  ShoppingBag,
  Package,
  RotateCcw,
  Check,
  X,
} from 'lucide-react';
import type { CmsStateBundle } from '../types/cms';
import { api } from '../api/client';
import { getAnalyticsTrafficTotals } from '../utils/analytics';
import { AnimatedLottieIcon } from './AnimatedLottieIcon';

interface DashboardViewProps {
  state: CmsStateBundle;
  onNavigate: (section: string, itemId?: string) => void;
  onExportZip: () => void;
  onStateChange?: (next: CmsStateBundle) => void;
}

function formatKb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

const VAULT_DIR_COLORS: Record<string, string> = {
  'content/': 'text-sky-600 dark:text-sky-400',
  'themes/': 'text-fuchsia-600 dark:text-fuchsia-400',
  'plugins/': 'text-violet-600 dark:text-violet-400',
  'data/': 'text-cyan-600 dark:text-cyan-400',
  'config/': 'text-amber-600 dark:text-amber-400',
  'backups/': 'text-emerald-600 dark:text-emerald-400',
};

const QUICK_STUDIOS: Array<{
  id: string;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  hoverBorder: string;
}> = [
  {
    id: 'media',
    label: 'Media Library',
    hint: 'Images, video & Lottie',
    icon: ImageIcon,
    badge: 'bg-cyan-100/90 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-300',
    hoverBorder: 'hover:border-cyan-400/60',
  },
  {
    id: 'structure',
    label: 'Menus & Fonts',
    hint: 'Drag-and-drop navigation',
    icon: Compass,
    badge: 'bg-emerald-100/90 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
    hoverBorder: 'hover:border-emerald-400/60',
  },
  {
    id: 'themes',
    label: 'Theme Designer',
    hint: 'Colors, layout & motion',
    icon: Palette,
    badge: 'bg-fuchsia-100/90 text-fuchsia-600 dark:bg-fuchsia-500/20 dark:text-fuchsia-300',
    hoverBorder: 'hover:border-fuchsia-400/60',
  },
  {
    id: 'animator',
    label: 'Animator Studio',
    hint: 'Paths & timeline effects',
    icon: Sparkles,
    badge: 'bg-orange-100/90 text-orange-600 dark:bg-orange-500/20 dark:text-orange-300',
    hoverBorder: 'hover:border-orange-400/60',
  },
  {
    id: 'store',
    label: 'Store & Checkout',
    hint: 'Stripe, PayPal & Shopify',
    icon: ShoppingBag,
    badge: 'bg-rose-100/90 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300',
    hoverBorder: 'hover:border-rose-400/60',
  },
  {
    id: 'tools',
    label: 'Export & Backups',
    hint: 'Static ZIP & EPUB build',
    icon: Package,
    badge: 'bg-teal-100/90 text-teal-600 dark:bg-teal-500/20 dark:text-teal-300',
    hoverBorder: 'hover:border-teal-400/60',
  },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onExportZip,
  onStateChange,
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resettingAnalytics, setResettingAnalytics] = useState(false);
  const [resetNotice, setResetNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const publishedPosts = state.posts.filter((p) => p.status === 'published').length;
  const draftPosts = state.posts.filter((p) => p.status === 'draft').length;
  const { totalViews, hasTraffic } = getAnalyticsTrafficTotals(state.analytics);
  const storage = state.analytics.storageStats;

  const handleConfirmResetAnalytics = async () => {
    setResettingAnalytics(true);
    setResetNotice(null);
    try {
      const res = await api.resetAnalytics();
      onStateChange?.(res.state);
      setConfirmingReset(false);
      setResetNotice({ kind: 'success', text: 'Static delivery analytics reset to zero.' });
      setTimeout(() => {
        setResetNotice((prev) => (prev?.kind === 'success' ? null : prev));
      }, 4000);
    } catch (err) {
      setResetNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to reset analytics.',
      });
    } finally {
      setResettingAnalytics(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Friendly Studio Welcome Header with Animated Lottie Icon */}
      <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-white via-indigo-50/40 to-sky-50/40 dark:from-slate-900 dark:via-indigo-950/20 dark:to-slate-900 border border-slate-200/90 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-950 border border-indigo-200/70 dark:border-indigo-500/30 flex items-center justify-center shrink-0 shadow-xs">
            <AnimatedLottieIcon name="spark" size={38} label="Verselio Studio" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
              {state.siteSettings.siteName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Flat-file static site studio · {state.securitySettings.pqAlgorithm} · Zero cookies
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onNavigate('posts', '__new__')}
            className="vsl-btn-spring inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Post</span>
          </button>
          <button
            type="button"
            onClick={onExportZip}
            className="vsl-btn-spring inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Export Static ZIP</span>
          </button>
        </div>
      </div>

      {/* KPI Strip — 4-column hairline cards with colorful domain icon badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('posts')}
          className="vsl-modern-card group text-left p-5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl hover:border-sky-400/60 dark:hover:border-sky-500/40 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Posts &amp; Essays</span>
            <span className="w-9 h-9 rounded-xl bg-sky-100/90 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300 inline-flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {state.posts.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="text-sky-700 dark:text-sky-400 font-medium">{publishedPosts} published</span> · {draftPosts} draft
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pages')}
          className="vsl-modern-card group text-left p-5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl hover:border-violet-400/60 dark:hover:border-violet-500/40 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Pages &amp; Aliases</span>
            <span className="w-9 h-9 rounded-xl bg-violet-100/90 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300 inline-flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {state.pages.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {state.aliases.length} preserved URL redirect{state.aliases.length === 1 ? '' : 's'}
          </div>
        </button>

        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Compressed Vault</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-100/90 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300 inline-flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4" />
            </span>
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
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
              style={{
                width: `${Math.max(4, Math.min(100, Math.round((storage.compressedBytes / Math.max(1, storage.rawBytes)) * 100)))}%`,
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('tools')}
          className="vsl-modern-card group text-left p-5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl hover:border-amber-400/60 dark:hover:border-amber-500/40 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>PQ Backups &amp; Views</span>
            <span className="w-9 h-9 rounded-xl bg-amber-100/90 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300 inline-flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {totalViews.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            14-day static views · {state.backups.length}/{state.cmsSettings.maxBackups} encrypted backups
          </div>
        </button>
      </div>

      {/* Quick Studio Shortcuts — Responsive 2/3/6 colorful tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6 gap-3">
        {QUICK_STUDIOS.map((studio) => {
          const Icon = studio.icon;
          return (
            <button
              key={studio.id}
              type="button"
              onClick={() => onNavigate(studio.id)}
              className={`group text-left p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 ${studio.hoverBorder} transition-all flex items-center gap-3 cursor-pointer`}
            >
              <span
                className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${studio.badge}`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {studio.label}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {studio.hint}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Analytics Chart + Flat-File Monthly Folders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Static Delivery Analytics
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Privacy-preserving server hit metrics without cookies or visitor tracking
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                data-testid="analytics-total-hits"
                className="font-mono text-xs tabular-nums text-indigo-600 dark:text-indigo-400 font-medium"
              >
                14-day total · {totalViews.toLocaleString()} hits
              </span>
              {!confirmingReset ? (
                <button
                  type="button"
                  data-testid="reset-analytics-btn"
                  disabled={resettingAnalytics || !hasTraffic}
                  onClick={() => {
                    setResetNotice(null);
                    setConfirmingReset(true);
                  }}
                  title={hasTraffic ? 'Reset Static Delivery Analytics counters to zero' : 'Analytics counters are already at zero'}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-rose-300 dark:hover:border-rose-700 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50/70 dark:hover:bg-rose-950/30 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Analytics</span>
                </button>
              ) : (
                <div
                  data-testid="reset-analytics-confirm-bar"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800/80 bg-rose-50/80 dark:bg-rose-950/40"
                >
                  <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300 whitespace-nowrap">
                    Zero all metrics?
                  </span>
                  <button
                    type="button"
                    data-testid="confirm-reset-analytics-btn"
                    disabled={resettingAnalytics}
                    onClick={() => void handleConfirmResetAnalytics()}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-3 h-3" />
                    <span>{resettingAnalytics ? 'Resetting…' : 'Confirm Reset'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="cancel-reset-analytics-btn"
                    disabled={resettingAnalytics}
                    onClick={() => setConfirmingReset(false)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    <span>Cancel</span>
                  </button>
                </div>
              )}
            </div>
          </div>
          {resetNotice && (
            <div
              role="status"
              data-testid="analytics-reset-notice"
              className={`mb-4 px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 ${
                resetNotice.kind === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70'
              }`}
            >
              {resetNotice.kind === 'success' ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0" />}
              <span>{resetNotice.text}</span>
            </div>
          )}
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={state.analytics.dailyViews} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="vslViewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-200 dark:text-slate-800" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '10px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area isAnimationActive={false} type="monotone" dataKey="views" name="Page Views" stroke="#4f46e5" strokeWidth={2.2} fill="url(#vslViewsGrad)" />
                <Area isAnimationActive={false} type="monotone" dataKey="visitors" name="Unique Reads" stroke="#0ea5e9" strokeWidth={1.6} fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Flat-File Architecture
              </h2>
              <AnimatedLottieIcon name="layers" size={26} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Separated directories &amp; monthly content vaults
            </p>
            <div className="space-y-2 text-xs">
              {['content/', 'themes/', 'plugins/', 'data/', 'config/', 'backups/'].map((dir) => (
                <div
                  key={dir}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                >
                  <span className="font-mono text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <FolderOpen className={`w-3.5 h-3.5 ${VAULT_DIR_COLORS[dir] || 'text-slate-400'}`} />
                    verselio-store/{dir}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">PQ + {state.cmsSettings.compressionMethod}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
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
        <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-sky-100/90 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300 inline-flex items-center justify-center">
                <FileText className="w-3.5 h-3.5" />
              </span>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Recent Posts
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('posts')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Manage all
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.posts.slice(0, 5).map((post) => {
              const statusTone =
                post.status === 'published'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400';
              const statusLabel =
                post.status.charAt(0).toUpperCase() + post.status.slice(1);
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onNavigate('posts', post.id)}
                  className="group w-full text-left px-5 py-3.5 hover:bg-slate-50/90 dark:hover:bg-slate-800/60 flex items-center justify-between gap-4 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                      {post.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      <span className={`font-medium ${statusTone}`}>{statusLabel}</span>
                      {' · '}
                      {post.monthFolder} · Rev #{post.revisionCounter}
                      {post.paywall.enabled ? ` · PayPal $${post.paywall.price}` : ''}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 transition-colors shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-emerald-100/90 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300 inline-flex items-center justify-center">
                <Layers className="w-3.5 h-3.5" />
              </span>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Top Pre-Built Static Routes
              </h2>
            </div>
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
