export type AuditCategory = 'auth' | 'security' | 'vault' | 'content' | 'export' | 'system';
export type AuditSeverity = 'info' | 'warn' | 'error';
export type ResponseOutcome = 'ok' | 'redirect' | 'client-error' | 'server-error';

export interface ServerResponseRecord {
  id: string;
  timestamp: string;
  method: string;
  path: string;
  status: number;
  contentType: string;
  durationMs: number;
  sizeBytes: number;
  outcome: ResponseOutcome;
  isJson: boolean;
  note?: string;
}

export interface SystemAuditEvent {
  id: string;
  timestamp: string;
  category: AuditCategory;
  severity: AuditSeverity;
  actor: string;
  action: string;
  detail: string;
}

export interface AuditLogSummary {
  totalResponses: number;
  okCount: number;
  errorCount: number;
  nonJsonCount: number;
  avgDurationMs: number;
  eventCount: number;
  startedAt: string;
}

export function classifyHttpStatus(status: number): ResponseOutcome {
  if (status >= 500) return 'server-error';
  if (status >= 400) return 'client-error';
  if (status >= 300) return 'redirect';
  return 'ok';
}

export function sanitizeAuditPath(rawPath: string): string {
  // Strip any query parameters that could accidentally contain tokens or sensitive data
  const idx = rawPath.indexOf('?');
  const clean = idx === -1 ? rawPath : rawPath.slice(0, idx);
  return clean.slice(0, 180) || '/';
}

export class SystemAuditLog {
  private readonly maxEntries: number;
  private responses: ServerResponseRecord[] = [];
  private events: SystemAuditEvent[] = [];
  private seq = 0;
  public readonly startedAt: string;

  constructor(maxEntries = 120) {
    this.maxEntries = Math.max(10, maxEntries);
    this.startedAt = new Date().toISOString();
  }

  public recordResponse(input: {
    method: string;
    path: string;
    status: number;
    contentType: string;
    durationMs: number;
    sizeBytes?: number;
    note?: string;
  }): ServerResponseRecord {
    const cleanType = (input.contentType || 'unknown').split(';')[0].trim().toLowerCase();
    const isJson = cleanType.includes('json');
    const rec: ServerResponseRecord = {
      id: `res-${Date.now()}-${++this.seq}`,
      timestamp: new Date().toISOString(),
      method: input.method.toUpperCase(),
      path: sanitizeAuditPath(input.path),
      status: input.status,
      contentType: cleanType || 'unknown',
      durationMs: Math.max(0, Math.round(input.durationMs * 10) / 10),
      sizeBytes: Math.max(0, Math.round(input.sizeBytes || 0)),
      outcome: classifyHttpStatus(input.status),
      isJson,
      note: input.note,
    };

    this.responses.unshift(rec);
    if (this.responses.length > this.maxEntries) {
      this.responses.length = this.maxEntries;
    }
    return rec;
  }

  public recordEvent(input: {
    category: AuditCategory;
    severity?: AuditSeverity;
    actor?: string;
    action: string;
    detail: string;
  }): SystemAuditEvent {
    const ev: SystemAuditEvent = {
      id: `evt-${Date.now()}-${++this.seq}`,
      timestamp: new Date().toISOString(),
      category: input.category,
      severity: input.severity || 'info',
      actor: input.actor || 'system',
      action: input.action,
      detail: input.detail.slice(0, 320),
    };
    this.events.unshift(ev);
    if (this.events.length > this.maxEntries) {
      this.events.length = this.maxEntries;
    }
    return ev;
  }

  public getSnapshot(): {
    summary: AuditLogSummary;
    responses: ServerResponseRecord[];
    events: SystemAuditEvent[];
  } {
    const total = this.responses.length;
    let okCount = 0;
    let errorCount = 0;
    let nonJsonCount = 0;
    let durationSum = 0;

    for (const r of this.responses) {
      if (r.outcome === 'ok') okCount++;
      if (r.outcome === 'client-error' || r.outcome === 'server-error') errorCount++;
      if (
        !r.isJson &&
        !r.path.startsWith('/api/media/') &&
        !r.path.startsWith('/api/export/') &&
        !r.path.startsWith('/api/vendor/')
      ) {
        nonJsonCount++;
      }
      durationSum += r.durationMs;
    }

    return {
      summary: {
        totalResponses: total,
        okCount,
        errorCount,
        nonJsonCount,
        avgDurationMs: total > 0 ? Math.round((durationSum / total) * 10) / 10 : 0,
        eventCount: this.events.length,
        startedAt: this.startedAt,
      },
      responses: [...this.responses],
      events: [...this.events],
    };
  }

  public clear(): void {
    this.responses = [];
    this.events = [];
    this.recordEvent({
      category: 'system',
      severity: 'info',
      actor: 'admin',
      action: 'audit.cleared',
      detail: 'System audit log and recent server response buffer cleared.',
    });
  }
}
