import type { CmsStateBundle, MediaItem, PageEntry, PostEntry, StoreOrder, UserAccount, UserGroup } from '../types/cms';
import type { MediaConversionOptions, MediaConversionTarget } from '../utils/mediaConversion';
import { trackSaveRender } from '../utils/saveProgress';

export interface MediaImportJobProgress {
  jobId: string;
  status: 'queued' | 'converting' | 'saving' | 'done' | 'error';
  percent: number;
  stage: string;
  filename: string;
  outputFilename: string;
  targetFormat: MediaConversionTarget;
  originalBytes: number;
  convertedBytes?: number;
  error?: string;
  item?: MediaItem;
  state?: CmsStateBundle;
}

export interface CmsWorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  folderName: string;
  isDefault: boolean;
  createdAt: string;
  lastOpenedAt: string;
  postCount: number;
  pageCount: number;
  mediaCount: number;
  requiresSetup: boolean;
  active: boolean;
}

export interface WorkspacesListResponse {
  activeWorkspaceId: string;
  workspaces: CmsWorkspaceSummary[];
}

export interface WorkspaceSwitchResponse extends WorkspacesListResponse {
  workspace: CmsWorkspaceSummary;
  authStatus: AuthStatusResponse;
}

export interface AuthStatusResponse {
  requiresSetup: boolean;
  envPasswordActive: boolean;
  pqAlgorithm: string;
  keyFingerprint: string;
  minPasswordLength: number;
  requireComplexity: boolean;
  maxLoginAttempts: number;
  inactivityLockMinutes: number;
  activeWorkspace?: {
    id: string;
    name: string;
    slug: string;
    folderName: string;
    isDefault: boolean;
  };
}

export interface AuthSessionResponse {
  token: string;
  user: UserAccount;
  group: UserGroup;
}

export interface PaymentSecretsStatus {
  stripeConfigured: boolean;
  stripeHint: string;
  stripeSource: 'vault' | 'env' | 'none';
  paypalConfigured: boolean;
  paypalHint: string;
  paypalSource: 'vault' | 'env' | 'none';
  shopifyConfigured?: boolean;
  shopifyHint?: string;
  shopifySource?: 'vault' | 'env' | 'none';
  stripePqSealed?: boolean;
  paypalPqSealed?: boolean;
  shopifyPqSealed?: boolean;
  pqAlgorithm?: 'ML-KEM-768+AES-256-GCM';
  keyFingerprint?: string;
  decryptOnTransactionOnly?: boolean;
  updatedAt?: string;
}

export interface ClientResponseTrace {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  attempt: number;
  status: number;
  ok: boolean;
  contentType: string;
  redirected: boolean;
  finalUrl: string;
  durationMs: number;
  jsonValid: boolean;
  bodyPreview: string;
  error?: string;
}

export interface ServerAuditResponseRecord {
  id: string;
  timestamp: string;
  method: string;
  path: string;
  status: number;
  contentType: string;
  durationMs: number;
  sizeBytes: number;
  outcome: 'ok' | 'redirect' | 'client-error' | 'server-error';
  isJson: boolean;
  note?: string;
}

export interface ServerAuditEventRecord {
  id: string;
  timestamp: string;
  category: 'auth' | 'security' | 'vault' | 'content' | 'export' | 'system';
  severity: 'info' | 'warn' | 'error';
  actor: string;
  action: string;
  detail: string;
}

export interface SystemAuditSnapshot {
  summary: {
    totalResponses: number;
    okCount: number;
    errorCount: number;
    nonJsonCount: number;
    avgDurationMs: number;
    eventCount: number;
    startedAt: string;
  };
  responses: ServerAuditResponseRecord[];
  events: ServerAuditEventRecord[];
  serverTime: string;
  uptimeSec: number;
}

export interface HealthPingResponse {
  ok: boolean;
  service: string;
  timestamp: string;
  uptimeSec: number;
  pqAlgorithm: string;
}

const SENSITIVE_PREVIEW_PATHS = [
  '/api/auth/login',
  '/api/auth/setup',
  '/api/auth/unlock',
  '/api/auth/change-password',
  '/api/settings/payment-secrets',
];

function isSensitiveEndpoint(url: string): boolean {
  if (SENSITIVE_PREVIEW_PATHS.some((p) => url.startsWith(p))) return true;
  if (/^\/api\/workspaces\/[^/]+\/(unlock-delete|delete|clone)(?:\?|$)/.test(url)) return true;
  return false;
}

function buildSafeBodyPreview(url: string, rawText: string, jsonValid: boolean): string {
  if (!rawText) return '(empty response body)';
  if (jsonValid && isSensitiveEndpoint(url)) {
    return 'JSON payload (sensitive fields redacted)';
  }
  return rawText.replace(/\s+/g, ' ').trim().slice(0, 280);
}

export class ApiError extends Error {
  status: number;
  locked?: boolean;
  retryAfterSec?: number;

  constructor(message: string, status: number, extra?: { locked?: boolean; retryAfterSec?: number }) {
    super(message);
    this.status = status;
    this.locked = extra?.locked;
    this.retryAfterSec = extra?.retryAfterSec;
  }
}

export class VerselioClient {
  private token: string | null = null;
  private onLockCallback: (() => void) | null = null;
  private traces: ClientResponseTrace[] = [];
  private traceListeners = new Set<() => void>();
  private traceSeq = 0;

  public setToken(token: string | null): void {
    this.token = token;
  }

  public getToken(): string | null {
    return this.token;
  }

  public setOnLock(cb: () => void): void {
    this.onLockCallback = cb;
  }

  public getClientTraces(): ClientResponseTrace[] {
    return [...this.traces];
  }

  public clearClientTraces(): void {
    this.traces = [];
    this.notifyTraceListeners();
  }

  public subscribeTraces(listener: () => void): () => void {
    this.traceListeners.add(listener);
    return () => {
      this.traceListeners.delete(listener);
    };
  }

  private notifyTraceListeners(): void {
    this.traceListeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignore subscriber errors
      }
    });
  }

  private recordTrace(trace: Omit<ClientResponseTrace, 'id' | 'timestamp'>): void {
    this.traces.unshift({
      ...trace,
      id: `cli-${Date.now()}-${++this.traceSeq}`,
      timestamp: new Date().toISOString(),
    });
    if (this.traces.length > 60) {
      this.traces.length = 60;
    }
    this.notifyTraceListeners();
  }

  private async fetchWithRetry(
    url: string,
    init: RequestInit,
    expectJson = true
  ): Promise<{ res: Response; attempt: number; durationMs: number }> {
    const maxAttempts = 3;
    const method = (init.method || 'GET').toUpperCase();
    let lastErr: unknown = null;
    let lastResult: { res: Response; attempt: number; durationMs: number } | null = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
      try {
        // Use same-origin credentials so reverse proxies / Cloud Run gateways preserve
        // platform authentication while Verselio itself sets zero application cookies.
        const res = await fetch(url, {
          ...init,
          credentials: 'same-origin',
          cache: 'no-store',
        });
        const durationMs = Math.round(
          ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started) * 10
        ) / 10;

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        const isTransientGateway = res.status === 502 || res.status === 503 || res.status === 504;
        const isUnexpectedHtml = expectJson && res.ok && contentType.includes('text/html');

        if ((isTransientGateway || isUnexpectedHtml) && attempt < maxAttempts - 1) {
          let snippet = '';
          try {
            snippet = (await res.clone().text()).replace(/\s+/g, ' ').trim().slice(0, 220);
          } catch {
            snippet = '';
          }
          this.recordTrace({
            method,
            url,
            attempt: attempt + 1,
            status: res.status,
            ok: res.ok,
            contentType: contentType || 'unknown',
            redirected: res.redirected,
            finalUrl: res.url || url,
            durationMs,
            jsonValid: false,
            bodyPreview: snippet || '(non-JSON gateway response)',
            error: isUnexpectedHtml
              ? 'Proxy returned HTML instead of JSON — retrying'
              : `Gateway HTTP ${res.status} — retrying`,
          });
          lastResult = { res, attempt: attempt + 1, durationMs };
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
          continue;
        }
        return { res, attempt: attempt + 1, durationMs };
      } catch (err) {
        const durationMs = Math.round(
          ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started) * 10
        ) / 10;
        const errMsg = err instanceof Error ? err.message : 'Network error';
        this.recordTrace({
          method,
          url,
          attempt: attempt + 1,
          status: 0,
          ok: false,
          contentType: 'network-error',
          redirected: false,
          finalUrl: url,
          durationMs,
          jsonValid: false,
          bodyPreview: '(request failed before receiving HTTP response)',
          error: errMsg,
        });
        lastErr = err;
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        }
      }
    }

    if (lastResult) return lastResult;

    const msg =
      lastErr instanceof Error && lastErr.message
        ? `Connection interrupted (${lastErr.message}). Please retry.`
        : 'Unable to reach Verselio server. Please retry.';
    throw new ApiError(msg, 0);
  }

  private async request<T>(url: string, options: RequestInit = {}): Promise<T> {
    const method = (options.method || 'GET').toUpperCase();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers as Record<string, string> | undefined),
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const { res, attempt, durationMs } = await this.fetchWithRetry(url, { ...options, headers }, true);
    const contentType = (res.headers.get('content-type') || 'unknown').split(';')[0].trim().toLowerCase();
    const rawText = await res.text();
    let parsed: Record<string, unknown> | null = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
    }

    const jsonValid = parsed !== null;
    const errorDetail = !res.ok
      ? typeof parsed?.error === 'string'
        ? parsed.error
        : `HTTP ${res.status}`
      : !jsonValid
        ? 'Unexpected non-JSON response'
        : undefined;

    this.recordTrace({
      method,
      url,
      attempt,
      status: res.status,
      ok: res.ok,
      contentType,
      redirected: res.redirected,
      finalUrl: res.url || url,
      durationMs,
      jsonValid,
      bodyPreview: buildSafeBodyPreview(url, rawText, jsonValid),
      error: errorDetail,
    });

    if (res.status === 423) {
      this.onLockCallback?.();
      throw new ApiError(
        typeof parsed?.error === 'string' ? parsed.error : 'Vault locked',
        423,
        { locked: true }
      );
    }
    if (!res.ok) {
      throw new ApiError(
        typeof parsed?.error === 'string' ? parsed.error : `Request failed (${res.status})`,
        res.status,
        {
          retryAfterSec: typeof parsed?.retryAfterSec === 'number' ? parsed.retryAfterSec : undefined,
        }
      );
    }
    if (parsed === null) {
      throw new ApiError('Server returned an unexpected non-JSON response. Please retry.', res.status);
    }
    return parsed as T;
  }

  public pingHealth(): Promise<HealthPingResponse> {
    return this.request<HealthPingResponse>('/api/system/health');
  }

  public fetchSystemAudit(): Promise<SystemAuditSnapshot> {
    return this.request<SystemAuditSnapshot>('/api/system/audit');
  }

  public clearSystemAudit(): Promise<SystemAuditSnapshot> {
    return this.request<SystemAuditSnapshot>('/api/system/audit/clear', { method: 'POST' });
  }

  public getAuthStatus(): Promise<AuthStatusResponse> {
    return this.request<AuthStatusResponse>('/api/auth/status');
  }

  public listWorkspaces(): Promise<WorkspacesListResponse> {
    return this.request<WorkspacesListResponse>('/api/workspaces');
  }

  public selectWorkspace(workspaceId: string): Promise<WorkspaceSwitchResponse> {
    return this.request<WorkspaceSwitchResponse>('/api/workspaces/select', {
      method: 'POST',
      body: JSON.stringify({ workspaceId }),
    });
  }

  public createWorkspace(name: string, slug?: string): Promise<WorkspaceSwitchResponse> {
    return this.request<WorkspaceSwitchResponse>('/api/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name, ...(slug ? { slug } : {}) }),
    });
  }

  public unlockDeleteWorkspace(
    workspaceId: string,
    passphrase: string
  ): Promise<{
    unlocked: boolean;
    deleteToken: string;
    expiresInSec: number;
    workspace: {
      id: string;
      name: string;
      folderName: string;
      postCount: number;
      pageCount: number;
      mediaCount: number;
    };
  }> {
    return this.request(`/api/workspaces/${encodeURIComponent(workspaceId)}/unlock-delete`, {
      method: 'POST',
      body: JSON.stringify({ passphrase }),
    });
  }

  public deleteWorkspace(
    workspaceId: string,
    deleteToken: string
  ): Promise<WorkspacesListResponse & { deletedId: string; deletedName: string; authStatus: AuthStatusResponse }> {
    return this.request(`/api/workspaces/${encodeURIComponent(workspaceId)}/delete`, {
      method: 'POST',
      body: JSON.stringify({ deleteToken, confirm: true }),
    });
  }

  public cloneWorkspace(
    workspaceId: string,
    passphrase: string,
    name: string,
    slug?: string
  ): Promise<WorkspaceSwitchResponse> {
    return this.request<WorkspaceSwitchResponse>(
      `/api/workspaces/${encodeURIComponent(workspaceId)}/clone`,
      {
        method: 'POST',
        body: JSON.stringify({ passphrase, name, ...(slug ? { slug } : {}) }),
      }
    );
  }

  public setupAdmin(username: string, password: string): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  public login(username: string, password: string): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  public lockSession(): Promise<{ locked: boolean }> {
    return this.request('/api/auth/lock', { method: 'POST' });
  }

  public unlockSession(password: string): Promise<{ unlocked: boolean }> {
    return this.request('/api/auth/unlock', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  }

  public logout(): Promise<{ ok: boolean }> {
    return this.request('/api/auth/logout', { method: 'POST' });
  }

  public changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; token: string; updatedAt: string }> {
    return this.request('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  public getPaymentSecretsStatus(): Promise<PaymentSecretsStatus> {
    return this.request<PaymentSecretsStatus>('/api/settings/payment-secrets');
  }

  public savePaymentSecrets(payload: {
    stripeSecretKey?: string;
    paypalClientSecret?: string;
    shopifyStorefrontToken?: string;
    clearStripe?: boolean;
    clearPaypal?: boolean;
    clearShopify?: boolean;
  }): Promise<PaymentSecretsStatus> {
    return this.request<PaymentSecretsStatus>('/api/settings/payment-secrets', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  public requestCheckoutToken(): Promise<{
    txToken: string;
    idempotencyKey: string;
    expiresAt: string;
    pqAlgorithm: 'ML-KEM-768+AES-256-GCM';
  }> {
    return this.request('/api/store/checkout-token', { method: 'POST' });
  }

  public fetchState(): Promise<CmsStateBundle> {
    return this.request<CmsStateBundle>('/api/cms/state');
  }

  public resetAnalytics(): Promise<{ ok: boolean; state: CmsStateBundle }> {
    return this.request('/api/analytics/reset', { method: 'POST' });
  }

  public createPost(
    post: Partial<PostEntry> & { revisionNote?: string }
  ): Promise<{ post: PostEntry; state: CmsStateBundle }> {
    return trackSaveRender(
      'Saving & Rendering Post',
      () => this.request('/api/posts', { method: 'POST', body: JSON.stringify(post) }),
      {
        startDetail: 'Encrypting new post into vault...',
        midDetail: 'Rendering static post & homepage...',
        doneDetail: 'Post saved and rendered',
      }
    );
  }

  public updatePost(
    id: string,
    patch: Partial<PostEntry> & { revisionNote?: string }
  ): Promise<{ post: PostEntry; state: CmsStateBundle }> {
    return trackSaveRender(
      'Saving & Rendering Post',
      () =>
        this.request(`/api/posts/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(patch),
        }),
      {
        startDetail: 'Encrypting post revision into vault...',
        midDetail: 'Rebuilding static HTML, search index & feeds...',
        doneDetail: 'Post saved and site rendered',
      }
    );
  }

  public deletePost(id: string): Promise<{ state: CmsStateBundle }> {
    return this.request(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  public updatePostRevisions(
    id: string,
    revisions: PostEntry['revisions']
  ): Promise<{ state: CmsStateBundle }> {
    return trackSaveRender(
      'Updating Post Revisions',
      () =>
        this.request(`/api/posts/${encodeURIComponent(id)}/revisions`, {
          method: 'PUT',
          body: JSON.stringify({ revisions }),
        }),
      {
        startDetail: 'Persisting revision list...',
        midDetail: 'Syncing encrypted vault...',
        doneDetail: 'Revisions updated',
      }
    );
  }

  public reorderPosts(
    orderList: Array<{ id: string; order: number }>
  ): Promise<{ state: CmsStateBundle }> {
    return this.request('/api/posts/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderList }),
    });
  }

  public createPage(
    page: Partial<PageEntry> & { revisionNote?: string }
  ): Promise<{ page: PageEntry; state: CmsStateBundle }> {
    return trackSaveRender(
      'Saving & Rendering Page',
      () => this.request('/api/pages', { method: 'POST', body: JSON.stringify(page) }),
      {
        startDetail: 'Encrypting new page into vault...',
        midDetail: 'Rendering static page & navigation...',
        doneDetail: 'Page saved and rendered',
      }
    );
  }

  public updatePage(
    id: string,
    patch: Partial<PageEntry> & { revisionNote?: string }
  ): Promise<{ page: PageEntry; state: CmsStateBundle }> {
    return trackSaveRender(
      'Saving & Rendering Page',
      () =>
        this.request(`/api/pages/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(patch),
        }),
      {
        startDetail: 'Encrypting page revision into vault...',
        midDetail: 'Rebuilding static HTML & site menus...',
        doneDetail: 'Page saved and site rendered',
      }
    );
  }

  public updatePageRevisions(
    id: string,
    revisions: PageEntry['revisions']
  ): Promise<{ state: CmsStateBundle }> {
    return trackSaveRender(
      'Updating Page Revisions',
      () =>
        this.request(`/api/pages/${encodeURIComponent(id)}/revisions`, {
          method: 'PUT',
          body: JSON.stringify({ revisions }),
        }),
      {
        startDetail: 'Persisting revision list...',
        midDetail: 'Syncing encrypted vault...',
        doneDetail: 'Revisions updated',
      }
    );
  }

  public reorderPages(
    orderList: Array<{ id: string; parentId: string | null; order: number }>
  ): Promise<{ state: CmsStateBundle }> {
    return this.request('/api/pages/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderList }),
    });
  }

  public saveSiteStructure(payload: {
    menus: CmsStateBundle['menus'];
    pages: Array<{
      id: string;
      parentId: string | null;
      order: number;
      blocks: PageEntry['blocks'];
    }>;
  }): Promise<{ ok: boolean; state: CmsStateBundle; buildInfo?: unknown }> {
    return trackSaveRender(
      'Saving Structure & Rendering CMS',
      () =>
        this.request('/api/structure/save', {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
      {
        startDetail: 'Saving sitemap, menus & pages...',
        midDetail: 'Rendering static HTML & navigation...',
        doneDetail: 'Site structure saved and rendered',
      }
    );
  }

  public deletePage(id: string): Promise<{ state: CmsStateBundle }> {
    return this.request(`/api/pages/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  public uploadMedia(payload: {
    filename: string;
    base64Data: string;
    title: string;
    kind: string;
    mimeType: string;
    category: string;
    tags: string[];
    alt: string;
    caption: string;
  }): Promise<{ state: CmsStateBundle }> {
    return this.request('/api/media/upload', { method: 'POST', body: JSON.stringify(payload) });
  }

  public startMediaImportConvert(payload: {
    filename: string;
    base64Data: string;
    title: string;
    kind: string;
    mimeType: string;
    category: string;
    tags: string[];
    alt: string;
    caption: string;
    conversionOptions?: Partial<MediaConversionOptions>;
  }): Promise<{ job: MediaImportJobProgress }> {
    return this.request('/api/media/import-convert', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public getMediaImportJob(jobId: string): Promise<{ job: MediaImportJobProgress }> {
    return this.request(`/api/media/import-jobs/${encodeURIComponent(jobId)}`);
  }

  public async importMediaWithProgress(
    payload: {
      filename: string;
      base64Data: string;
      title: string;
      kind: string;
      mimeType: string;
      category: string;
      tags: string[];
      alt: string;
      caption: string;
      conversionOptions?: Partial<MediaConversionOptions>;
    },
    onProgress?: (job: MediaImportJobProgress) => void
  ): Promise<{ item: MediaItem; state: CmsStateBundle; job: MediaImportJobProgress }> {
    const started = await this.startMediaImportConvert(payload);
    let current = started.job;
    onProgress?.(current);

    while (current.status !== 'done' && current.status !== 'error') {
      await new Promise((r) => setTimeout(r, 160));
      const polled = await this.getMediaImportJob(current.jobId);
      current = polled.job;
      onProgress?.(current);
    }

    if (current.status === 'error') {
      throw new ApiError(current.error || 'Media conversion failed', 500);
    }
    if (!current.item || !current.state) {
      throw new ApiError('Conversion completed without returning media item', 500);
    }
    return {
      item: current.item,
      state: current.state,
      job: current,
    };
  }

  public bulkEditMedia(payload: {
    ids: string[];
    category?: string;
    addTags?: string[];
    altPrefix?: string;
    deleteItems?: boolean;
  }): Promise<{ state: CmsStateBundle }> {
    return this.request('/api/media/bulk', { method: 'PUT', body: JSON.stringify(payload) });
  }

  public saveMediaEffects(
    id: string,
    effects: unknown
  ): Promise<{ state: CmsStateBundle }> {
    return this.request(`/api/media/${encodeURIComponent(id)}/effects`, {
      method: 'PUT',
      body: JSON.stringify(effects),
    });
  }

  public saveCollection(collection: string, data: unknown): Promise<{ state: CmsStateBundle }> {
    const labelMap: Record<string, string> = {
      siteSettings: 'Saving Site Settings & Rendering CMS',
      menus: 'Saving Menus & Rendering CMS',
      themes: 'Saving Theme & Rendering CMS',
      animations: 'Saving Animation & Rendering CMS',
      globals: 'Saving Globals & Rendering CMS',
    };
    return trackSaveRender(
      labelMap[collection] || `Saving ${collection}`,
      () =>
        this.request(`/api/collections/${encodeURIComponent(collection)}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        }),
      {
        startDetail: `Encrypting ${collection} into vault...`,
        midDetail: 'Rendering static CMS bundle...',
        doneDetail: `${collection} saved and rendered`,
      }
    );
  }

  public submitStoreCheckout(payload: {
    items: Array<{ productId: string; size?: string; option?: string; quantity: number }>;
    couponCode?: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    customerCompany?: string;
    customerVat?: string;
    shippingAddress?: string;
    billingAddress?: string;
    gatewayId: string;
    paymentMethodDetail?: string;
    source?: 'admin-storefront' | 'public-store';
    txToken?: string;
    idempotencyKey?: string;
  }): Promise<{ ok: boolean; order: StoreOrder; state?: CmsStateBundle }> {
    return this.request('/api/store/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public getExportAnalysis(): Promise<import('../utils/exportAnalyzer').ExportFeatureManifest> {
    return this.request('/api/export/analyze');
  }

  public rotatePqKeys(): Promise<{ fingerprint: string; state: CmsStateBundle }> {
    return this.request('/api/security/rotate-pq-keys', { method: 'POST' });
  }

  public createBackup(): Promise<{ state: CmsStateBundle }> {
    return this.request('/api/backups', { method: 'POST' });
  }

  public restoreBackup(id: string): Promise<{ state: CmsStateBundle }> {
    return this.request(`/api/backups/${encodeURIComponent(id)}/restore`, { method: 'POST' });
  }

  public importWordPress(xml: string): Promise<{
    importedPostsCount: number;
    importedPagesCount: number;
    state: CmsStateBundle;
  }> {
    return this.request('/api/import/wordpress', { method: 'POST', body: JSON.stringify({ xml }) });
  }

  public getExportPreviewArtifacts(): Promise<{
    rssXml: string;
    sitemapXml: string;
    serverConfigs: Record<string, string>;
  }> {
    return this.request('/api/export/preview-artifacts');
  }

  public buildStaticSite(): Promise<{
    builtFiles: string[];
    previewUrl: string;
    builtAt: string;
    vaultVersion?: number;
    summary?: {
      builtAt: string;
      fileCount: number;
      publishedPostsCount: number;
      publishedPagesCount: number;
      enabledPluginIds: string[];
      usedBlockTypes: string[];
      nestedBlocksCount: number;
      cssBytes: number;
      jsBytes: number;
    };
  }> {
    return trackSaveRender(
      'Rendering Static CMS',
      () => this.request('/api/export/build-static', { method: 'POST' }),
      {
        startDetail: 'Analyzing blocks, tree-shaking CSS & JS...',
        midDetail: 'Rendering static pages, posts, menus & assets...',
        doneDetail: 'Static CMS render complete',
      }
    );
  }

  public async downloadProtectedFile(url: string, fallbackFilename: string): Promise<void> {
    const headers: Record<string, string> = {};
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const { res } = await this.fetchWithRetry(url, { headers }, false);
    if (!res.ok) throw new ApiError('Download failed', res.status);
    const blob = await res.blob();
    const disp = res.headers.get('Content-Disposition') || '';
    const match = disp.match(/filename="([^"]+)"/);
    const filename = match ? match[1] : fallbackFilename;
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }

  public async exportCustomEpub(options: unknown, fallbackFilename = 'verselio-edition.epub'): Promise<void> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const { res } = await this.fetchWithRetry(
      '/api/export/epub',
      {
        method: 'POST',
        headers,
        body: JSON.stringify(options),
      },
      false
    );
    if (!res.ok) throw new ApiError('Custom EPUB compilation failed', res.status);
    const blob = await res.blob();
    const disp = res.headers.get('Content-Disposition') || '';
    const match = disp.match(/filename="([^"]+)"/);
    const filename = match ? match[1] : fallbackFilename;
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }

  public async exportCustomJson(options: unknown, fallbackFilename = 'verselio-export.json'): Promise<void> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const { res } = await this.fetchWithRetry(
      '/api/export/json',
      {
        method: 'POST',
        headers,
        body: JSON.stringify(options),
      },
      false
    );
    if (!res.ok) throw new ApiError('JSON export failed', res.status);
    const blob = await res.blob();
    const disp = res.headers.get('Content-Disposition') || '';
    const match = disp.match(/filename="([^"]+)"/);
    const filename = match ? match[1] : fallbackFilename;
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }

  public async savePoll(
    pollId: string,
    payload: { question: string; options: Array<{ id: string; label: string; description?: string }>; resetCounts?: boolean }
  ): Promise<{ pollId: string; counts: Record<string, number>; totalVotes: number; updatedAt: string }> {
    return this.request(`/api/polls/${encodeURIComponent(pollId)}/save`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
}

export const api = new VerselioClient();
