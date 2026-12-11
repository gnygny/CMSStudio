import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Trash2,
  Wifi,
} from 'lucide-react';
import {
  api,
  type ClientResponseTrace,
  type SystemAuditSnapshot,
} from '../api/client';

function formatClock(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatBytes(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function statusTone(status: number, jsonValid = true): string {
  if (status === 0 || status >= 500 || !jsonValid) {
    return 'text-red-600 dark:text-red-400';
  }
  if (status >= 400) {
    return 'text-amber-600 dark:text-amber-400';
  }
  return 'text-emerald-600 dark:text-emerald-400';
}

interface SystemAuditLogViewProps {
  compact?: boolean;
}

export const SystemAuditLogView: React.FC<SystemAuditLogViewProps> = ({ compact = false }) => {
  const [audit, setAudit] = useState<SystemAuditSnapshot | null>(null);
  const [clientTraces, setClientTraces] = useState<ClientResponseTrace[]>(() =>
    api.getClientTraces()
  );
  const [loading, setLoading] = useState(true);
  const [probing, setProbing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [probeSummary, setProbeSummary] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const [sourceTab, setSourceTab] = useState<'client' | 'server' | 'events'>('client');
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | 'issues' | 'ok'>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const refreshAudit = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const snap = await api.fetchSystemAudit();
      setAudit(snap);
    } catch (err) {
      setLoadError((err as Error).message || 'Could not load server audit log.');
    } finally {
      setClientTraces(api.getClientTraces());
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAudit();
    const unsub = api.subscribeTraces(() => {
      setClientTraces(api.getClientTraces());
    });
    return unsub;
  }, [refreshAudit]);

  const runConnectionProbe = async () => {
    setProbing(true);
    setProbeSummary(null);
    const t0 = performance.now();
    try {
      const [health, auth] = await Promise.all([api.pingHealth(), api.getAuthStatus()]);
      const elapsed = Math.round(performance.now() - t0);
      setProbeSummary(
        `Connection healthy (${elapsed} ms) · ${health.service} · JSON verified · ${auth.pqAlgorithm}`
      );
      await refreshAudit();
    } catch (err) {
      setProbeSummary(`Probe failed: ${(err as Error).message}`);
      setClientTraces(api.getClientTraces());
    } finally {
      setProbing(false);
    }
  };

  const handleCopyReport = async () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      origin: typeof window !== 'undefined' ? window.location.origin : '',
      serverSummary: audit?.summary || null,
      recentClientResponses: clientTraces.slice(0, 20),
      recentServerResponses: (audit?.responses || []).slice(0, 20),
      recentAuditEvents: (audit?.events || []).slice(0, 20),
    };
    const text = JSON.stringify(payload, null, 2);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 1800);
  };

  const clientIssueCount = useMemo(
    () => clientTraces.filter((t) => !t.ok || !t.jsonValid || t.status === 0).length,
    [clientTraces]
  );

  const filteredClientTraces = useMemo(() => {
    return clientTraces.filter((t) => {
      const isIssue = !t.ok || !t.jsonValid || t.status === 0;
      if (outcomeFilter === 'issues' && !isIssue) return false;
      if (outcomeFilter === 'ok' && isIssue) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          t.url.toLowerCase().includes(q) ||
          t.contentType.toLowerCase().includes(q) ||
          String(t.status).includes(q) ||
          (t.error || '').toLowerCase().includes(q) ||
          t.bodyPreview.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [clientTraces, outcomeFilter, query]);

  const filteredServerResponses = useMemo(() => {
    return (audit?.responses || []).filter((r) => {
      const isIssue = r.outcome === 'client-error' || r.outcome === 'server-error' || !r.isJson;
      if (outcomeFilter === 'issues' && !isIssue) return false;
      if (outcomeFilter === 'ok' && isIssue) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.path.toLowerCase().includes(q) ||
          r.contentType.toLowerCase().includes(q) ||
          String(r.status).includes(q) ||
          r.method.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [audit?.responses, outcomeFilter, query]);

  const filteredEvents = useMemo(() => {
    return (audit?.events || []).filter((ev) => {
      if (outcomeFilter === 'issues' && ev.severity === 'info') return false;
      if (outcomeFilter === 'ok' && ev.severity !== 'info') return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          ev.action.toLowerCase().includes(q) ||
          ev.detail.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q) ||
          ev.actor.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [audit?.events, outcomeFilter, query]);

  return (
    <div className="space-y-6">
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              System Audit Log &amp; Server Responses
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Inspect recent browser-to-vault HTTP responses, server API telemetry, non-JSON proxy errors, and security audit events
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={probing}
              onClick={() => void runConnectionProbe()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white whitespace-nowrap cursor-pointer"
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>{probing ? 'Probing Vault...' : 'Run Connection Probe'}</span>
            </button>
            <button
              type="button"
              onClick={() => void refreshAudit()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyReport()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedReport ? 'Copied JSON' : 'Copy Report'}</span>
            </button>
          </div>
        </div>
      )}

      {compact && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              System Audit Log &amp; Recent Server Responses
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live trace of browser fetch responses, Express API outcomes, and security audit events
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={probing}
              onClick={() => void runConnectionProbe()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white whitespace-nowrap cursor-pointer"
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>{probing ? 'Probing...' : 'Probe Connection'}</span>
            </button>
            <button
              type="button"
              onClick={() => void refreshAudit()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      )}

      {probeSummary && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs ${
            probeSummary.startsWith('Probe failed')
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
          }`}
        >
          {probeSummary.startsWith('Probe failed') ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span className="font-mono">{probeSummary}</span>
        </div>
      )}

      {loadError && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Diagnostic KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Browser Responses</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {clientTraces.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {clientIssueCount === 0 ? 'All valid JSON' : `${clientIssueCount} error / non-JSON`}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Server API Responses</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {audit?.summary.totalResponses ?? '—'}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {audit ? `${audit.summary.okCount} OK · ${audit.summary.errorCount} errors` : 'Loading server ring buffer'}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Avg Server Latency</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {audit ? `${audit.summary.avgDurationMs} ms` : '—'}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {audit ? `Uptime ${audit.uptimeSec}s` : 'In-memory Express timing'}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Audit Events</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {audit?.summary.eventCount ?? '—'}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Auth, vault, security &amp; API
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          {[
            { id: 'client', label: `Recent Client Responses (${clientTraces.length})`, icon: Activity },
            { id: 'server', label: `Server HTTP Log (${audit?.responses.length ?? 0})`, icon: Server },
            { id: 'events', label: `Security Audit Events (${audit?.events.length ?? 0})`, icon: ShieldAlert },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSourceTab(item.id as typeof sourceTab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                sourceTab === item.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <item.icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {([
              { id: 'all', label: 'All' },
              { id: 'issues', label: 'Issues' },
              { id: 'ok', label: 'OK' },
            ] as const).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOutcomeFilter(f.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  outcomeFilter === f.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-[190px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter path, status, type..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>

          <button
            type="button"
            onClick={async () => {
              api.clearClientTraces();
              setClientTraces([]);
              try {
                const cleared = await api.clearSystemAudit();
                setAudit(cleared);
              } catch {
                // ignore if read-only permission
              }
            }}
            title="Clear diagnostic buffers"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Main Inspection Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {sourceTab === 'client' && (
          filteredClientTraces.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No client responses match this filter. Click &ldquo;Run Connection Probe&rdquo; to inspect a fresh response.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredClientTraces.map((trace) => {
                const expanded = expandedId === trace.id;
                return (
                  <div key={trace.id} className="text-xs">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : trace.id)}
                      className="w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {expanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="font-mono text-slate-400 tabular-nums shrink-0">
                          {formatClock(trace.timestamp)}
                        </span>
                        <span className={`font-mono font-bold tabular-nums w-9 shrink-0 ${statusTone(trace.status, trace.jsonValid)}`}>
                          {trace.status || 'ERR'}
                        </span>
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                          {trace.method}
                        </span>
                        <span className="font-mono text-slate-900 dark:text-white truncate">
                          {trace.url}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500 shrink-0">
                        <span>{trace.contentType}</span>
                        <span>·</span>
                        <span className={trace.jsonValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                          {trace.jsonValid ? 'JSON OK' : 'NON-JSON'}
                        </span>
                        <span>·</span>
                        <span className="tabular-nums">{trace.durationMs} ms</span>
                      </div>
                    </button>

                    {expanded && (
                      <div className="px-10 pb-4 pt-1 space-y-2 bg-slate-50/70 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 font-mono text-[11px]">
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-600 dark:text-slate-400">
                          <span>Attempt #{trace.attempt}</span>
                          <span>Redirected: {trace.redirected ? `Yes → ${trace.finalUrl}` : 'No'}</span>
                          {trace.error && <span className="text-red-600 dark:text-red-400">Error: {trace.error}</span>}
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-900 text-slate-100 overflow-x-auto whitespace-pre-wrap break-all">
                          {trace.bodyPreview}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}

        {sourceTab === 'server' && (
          filteredServerResponses.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No server HTTP responses match this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2.5 px-4 font-medium">Time</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                    <th className="py-2.5 px-3 font-medium">Method &amp; Endpoint</th>
                    <th className="py-2.5 px-3 font-medium">Content-Type</th>
                    <th className="py-2.5 px-3 font-medium text-right">Size</th>
                    <th className="py-2.5 px-4 font-medium text-right">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {filteredServerResponses.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 text-slate-400 tabular-nums whitespace-nowrap">
                        {formatClock(r.timestamp)}
                      </td>
                      <td className={`py-2.5 px-3 font-bold tabular-nums ${statusTone(r.status, r.isJson || r.path.startsWith('/api/media/') || r.path.startsWith('/api/export/'))}`}>
                        {r.status}
                      </td>
                      <td className="py-2.5 px-3 text-slate-900 dark:text-white">
                        <span className="font-semibold text-slate-500 mr-2">{r.method}</span>
                        <span>{r.path}</span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">{r.contentType}</td>
                      <td className="py-2.5 px-3 text-right text-slate-500 tabular-nums">
                        {formatBytes(r.sizeBytes)}
                      </td>
                      <td className="py-2.5 px-4 text-right text-slate-700 dark:text-slate-300 tabular-nums">
                        {r.durationMs} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {sourceTab === 'events' && (
          filteredEvents.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No security or system audit events match this filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-slate-400 tabular-nums">
                        {formatClock(ev.timestamp)}
                      </span>
                      <span
                        className={`font-mono font-semibold uppercase text-[11px] ${
                          ev.severity === 'error'
                            ? 'text-red-600 dark:text-red-400'
                            : ev.severity === 'warn'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-blue-600 dark:text-blue-400'
                        }`}
                      >
                        {ev.category}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {ev.action}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">{ev.detail}</p>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">
                    actor: {ev.actor}
                  </span>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
};

export const ConnectionDiagnosticsPanel: React.FC<{ onRetry: () => void }> = ({ onRetry }) => {
  const [traces, setTraces] = useState<ClientResponseTrace[]>(() => api.getClientTraces());
  const [probing, setProbing] = useState(false);

  useEffect(() => {
    setTraces(api.getClientTraces());
    return api.subscribeTraces(() => setTraces(api.getClientTraces()));
  }, []);

  const probeHealth = async () => {
    setProbing(true);
    try {
      await api.pingHealth();
    } catch {
      // recorded in traces automatically
    } finally {
      setTraces(api.getClientTraces());
      setProbing(false);
    }
  };

  return (
    <div className="mt-5 text-left border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
          Recent Server Responses ({traces.length})
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={probing}
            onClick={() => void probeHealth()}
            className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            {probing ? 'Probing...' : 'Probe Health'}
          </button>
          <button
            type="button"
            onClick={onRetry}
            className="px-2.5 py-1 text-[11px] font-medium rounded bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>

      {traces.length === 0 ? (
        <div className="text-[11px] text-slate-500">No responses captured yet.</div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {traces.slice(0, 6).map((t) => (
            <div
              key={t.id}
              className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate">
                  <strong className={statusTone(t.status, t.jsonValid)}>
                    {t.status || 'NET_ERR'}
                  </strong>{' '}
                  {t.method} {t.url}
                </span>
                <span className="text-slate-400 shrink-0">{t.durationMs}ms</span>
              </div>
              <div className="text-slate-500">
                type: {t.contentType} · {t.jsonValid ? 'JSON OK' : 'NON-JSON'}
                {t.redirected ? ` · redirected` : ''}
              </div>
              {t.bodyPreview && (
                <div className="text-slate-700 dark:text-slate-300 break-all line-clamp-2">
                  {t.bodyPreview}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
