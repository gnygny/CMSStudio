import type { CmsStateBundle, PageEntry, PostEntry, UserAccount, UserGroup } from '../types/cms';

export interface AuthStatusResponse {
  requiresSetup: boolean;
  envPasswordActive: boolean;
  pqAlgorithm: string;
  keyFingerprint: string;
  minPasswordLength: number;
  requireComplexity: boolean;
  maxLoginAttempts: number;
  inactivityLockMinutes: number;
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
  updatedAt?: string;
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

  public setToken(token: string | null): void {
    this.token = token;
  }

  public getToken(): string | null {
    return this.token;
  }

  public setOnLock(cb: () => void): void {
    this.onLockCallback = cb;
  }

  private async fetchWithRetry(
    url: string,
    init: RequestInit,
    expectJson = true
  ): Promise<Response> {
    const maxAttempts = 3;
    let lastErr: unknown = null;
    let lastResponse: Response | null = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        // Use same-origin credentials so reverse proxies / Cloud Run gateways preserve
        // platform authentication while Verselio itself sets zero application cookies.
        const res = await fetch(url, {
          ...init,
          credentials: 'same-origin',
          cache: 'no-store',
        });

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        const isTransientGateway = res.status === 502 || res.status === 503 || res.status === 504;
        const isUnexpectedHtml = expectJson && res.ok && contentType.includes('text/html');

        if ((isTransientGateway || isUnexpectedHtml) && attempt < maxAttempts - 1) {
          lastResponse = res;
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
          continue;
        }
        return res;
      } catch (err) {
        lastErr = err;
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        }
      }
    }

    if (lastResponse) return lastResponse;

    const msg =
      lastErr instanceof Error && lastErr.message
        ? `Connection interrupted (${lastErr.message}). Please retry.`
        : 'Unable to reach Verselio server. Please retry.';
    throw new ApiError(msg, 0);
  }

  private async request<T>(url: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers as Record<string, string> | undefined),
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await this.fetchWithRetry(url, { ...options, headers }, true);
    const rawText = await res.text();
    let parsed: Record<string, unknown> | null = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
    }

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

  public getAuthStatus(): Promise<AuthStatusResponse> {
    return this.request<AuthStatusResponse>('/api/auth/status');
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
    clearStripe?: boolean;
    clearPaypal?: boolean;
  }): Promise<PaymentSecretsStatus> {
    return this.request<PaymentSecretsStatus>('/api/settings/payment-secrets', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  public fetchState(): Promise<CmsStateBundle> {
    return this.request<CmsStateBundle>('/api/cms/state');
  }

  public createPost(post: Partial<PostEntry>): Promise<{ post: PostEntry; state: CmsStateBundle }> {
    return this.request('/api/posts', { method: 'POST', body: JSON.stringify(post) });
  }

  public updatePost(
    id: string,
    patch: Partial<PostEntry> & { revisionNote?: string }
  ): Promise<{ post: PostEntry; state: CmsStateBundle }> {
    return this.request(`/api/posts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  }

  public deletePost(id: string): Promise<{ state: CmsStateBundle }> {
    return this.request(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  public updatePostRevisions(
    id: string,
    revisions: PostEntry['revisions']
  ): Promise<{ state: CmsStateBundle }> {
    return this.request(`/api/posts/${encodeURIComponent(id)}/revisions`, {
      method: 'PUT',
      body: JSON.stringify({ revisions }),
    });
  }

  public reorderPosts(
    orderList: Array<{ id: string; order: number }>
  ): Promise<{ state: CmsStateBundle }> {
    return this.request('/api/posts/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderList }),
    });
  }

  public createPage(page: Partial<PageEntry>): Promise<{ page: PageEntry; state: CmsStateBundle }> {
    return this.request('/api/pages', { method: 'POST', body: JSON.stringify(page) });
  }

  public updatePage(id: string, patch: Partial<PageEntry>): Promise<{ page: PageEntry; state: CmsStateBundle }> {
    return this.request(`/api/pages/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  }

  public reorderPages(
    orderList: Array<{ id: string; parentId: string | null; order: number }>
  ): Promise<{ state: CmsStateBundle }> {
    return this.request('/api/pages/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderList }),
    });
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
    return this.request(`/api/collections/${encodeURIComponent(collection)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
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

  public buildStaticSite(): Promise<{ builtFiles: string[]; previewUrl: string; builtAt: string }> {
    return this.request('/api/export/build-static', { method: 'POST' });
  }

  public async downloadProtectedFile(url: string, fallbackFilename: string): Promise<void> {
    const headers: Record<string, string> = {};
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const res = await this.fetchWithRetry(url, { headers }, false);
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
}

export const api = new VerselioClient();
