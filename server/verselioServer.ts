import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import {
  BruteForceGuard,
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from './crypto';
import {
  buildStaticSiteZip,
  exportAsPlainText,
  exportAsSingleHtml,
  generateEpubBuffer,
  generateRssXml,
  generateSitemapXml,
  generateWebServerConfigs,
  parseWordPressWxrXml,
} from './exporter';
import { FlatFileCmsStore } from './storage';
import { WorkspaceManager } from './workspaces';
import { SystemAuditLog } from './audit';
import { getDemoAudioBuffer, type DemoAudioSpec } from './demoAudio';
import { fetchRealMarketHistory } from './marketHistory';
import { convertUploadedMediaBuffer, MediaImportJobManager } from './mediaConverter';
import {
  normalizeConversionOptions,
  predictMediaConversion,
  type MediaConversionOptions,
} from '../src/utils/mediaConversion';
import { isValidLottieJsonObject, SAMPLE_LOTTIE_ORBIT_JSON } from '../src/utils/lottieRenderer';
import type {
  AnimationProject,
  AuthorItem,
  Blueprint,
  CategoryItem,
  CmsStateBundle,
  EpubExportOptions,
  GalleryCollection,
  JsonExportOptions,
  MediaItem,
  MenuCollection,
  PageEntry,
  PermissionKey,
  PluginItem,
  PostCardTemplate,
  PostEntry,
  StoreCoupon,
  StoreOrder,
  StoreProduct,
  TagItem,
  ThemeConfig,
  UserAccount,
  UserGroup,
} from '../src/types/cms';
import { slugify } from '../src/utils/blueprints';
import { serializeJsonExport } from '../src/utils/jsonExport';
import {
  applyUniqueStarVote,
  sanitizeVoterId,
  toggleUniqueHeartLike,
} from '../src/utils/postCardDesign';
import { formatInvoiceNumber, generateInvoicePdfBytes } from '../src/utils/invoicePdf';
import { analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import {
  buildShopifyCheckoutUrl,
  calculateCartSummary,
  getEnabledGatewayList,
  type CartItem,
  type PaymentGatewayId,
} from '../src/utils/store';
import { sanitizeShopifyDomain } from '../src/utils/security';

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface ActiveSession {
  token: string;
  userId: string;
  username: string;
  groupId: string;
  createdAt: number;
  lastActivityAt: number;
  locked: boolean;
}

function resolveVaultDir(): string {
  if (process.env.VERSELIO_DATA_DIR) {
    return path.resolve(process.env.VERSELIO_DATA_DIR);
  }
  return path.resolve(process.cwd(), 'verselio-store');
}

export interface VerselioServerOptions {
  port?: number;
  fallbackToRandomPort?: boolean;
  host?: string;
  dataDir?: string;
  assetsRoot?: string;
  distDir?: string;
  isDesktopApp?: boolean;
  attachDevMiddleware?: (app: Express, httpServer: http.Server) => Promise<void>;
}

export interface RunningVerselioServer {
  server: http.Server;
  port: number;
  url: string;
  vaultRootDir: string;
  close: () => Promise<void>;
}

function sendAudioBufferWithRange(req: Request, res: Response, buf: Buffer): void {
  res.setHeader('Content-Type', 'audio/wav');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  const range = req.headers.range;
  if (range && range.startsWith('bytes=')) {
    const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
    const start = Math.max(0, parseInt(startStr, 10) || 0);
    const end = endStr ? Math.min(buf.length - 1, parseInt(endStr, 10)) : buf.length - 1;
    if (start >= buf.length || start > end) {
      res.status(416).setHeader('Content-Range', `bytes */${buf.length}`).end();
      return;
    }
    const chunk = buf.subarray(start, end + 1);
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${buf.length}`);
    res.setHeader('Content-Length', String(chunk.length));
    res.send(chunk);
    return;
  }
  res.setHeader('Content-Length', String(buf.length));
  res.send(buf);
}

// Minimal valid 1-frame MP4 container (ftyp+moov+mdat) for offline mixed photo+video gallery testing
const DEMO_VIDEO_MP4 = Buffer.from(
  'AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAu1tZGF0AAACrgYF//+q3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE0OCByMjY0MyA1YzY1NzA0IC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlyaWdodCAyMDAzLTIwMTUgLSBodHRwOi8vd3d3LnZpZGVvbGFuLm9yZy94MjY0Lmh0bWwgLSBv' +
    'cHRpb25zOiBjYWJhYz0xIHJlZj0zIGRlYmxvY2s9MTowOjAgYW5hbHlzZT0weDM6MHgxMTMgbWU9aGV4IHN1Ym1lPTcgcHN5PTEgcHN5X3JkPTEuMDA6MC4wMCBtaXhlZF9yZWY9MSBtZV9yYW5nZT0xNiBjaHJvbWFfbWU9MSB0cmVsbGlzPTEgOHg4ZGN0PTEgY3FtPTAgZGVhZHpvbmU9MjEsMTEgZmFzdF9wc2tpcD0xIGNocm9tYV9xcF9vZmZzZXQ9LTIgdGhyZWFkcz0xIGxvb2thaGVhZF90aHJlYWRzPTEgc2xpY2VkX3RocmVhZHM9MCBucj0wIGRlY2ltYXRlPTEgaW50ZXJsYWNlZD0wIGJsdXJheV9jb21wYXQ9MCBjb25zdHJhaW5lZF9pbnRyYT0wIGJmcmFtZXM9MyBiX3B5cmFtaWQ9MiBiX2FkYXB0PTEgYl9iaWFzPTAgZGlyZWN0PTEgd2VpZ2h0Yj0xIG9wZW5fZ29wPTAgd2VpZ2h0cD0yIGtleWludD0yNTAga2V5aW50X21pbj0yNSBzY2VuZWN1dD00MCBpbnRyYV9yZWZyZXNoPTAgcmNf' +
    'bG9va2FoZWFkPTQwIHJjPWNyZiBtYnRyZWU9MSBjcmY9MjMuMCBxY29tcD0wLjYwIHFwbWluPTAgcXBtYXg9NjkgcXBzdGVwPTQgaXBfcmF0aW89MS40MCBhcT0xOjEuMDAAgAAAAW5liIQAAxAA//78AAAEAAADAAAMAAAFAAAAMwAAAgAAAwAAAgAAAwAAAgAAAwAAAgAAAwAAA01vb3YAAAAGbXZoZAAAAAAAAAAAAAAAAAAAA+gAAAPoAAEAAAEAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAEVbXRyawAAAFx0a2hkAAAAAwAAAAAAAAAAAAAAAQAAAAAAAAPoAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAQAAAAAAQAAAAEAAAAAAAdG1kaWEAAAAgbWRoZAAAAAAAAAAAAAAAAAAAKAAAACgAVcQAAAAAAC1oZGxyAAAAAAAAAAB2aWRlAAAAAAAAAAAAAAAAVmlkZW9IYW5kbGVyAAAAAVNtaW5mAAAAFHZtaGQAAAABAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAAAAEAAAEVc3RibAAAAK1zdHNkAAAAAAAAAAEAAACdYXZjMQAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAQABABIAAAASAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGP//AAAAL2F2Y0MBZAAK/+EAF2dkAAqs2QFAeEAAAAMAEAAAAwAPFiJgAQAEaOuPIAABhHN0dHMAAAAAAAAAAQAAAAEAAAAoAAAAFHN0c2MAAAAAAAAAAQAAAAEAAAABAAAAAQAAABRzdHN6AAAAAAAAAAAAAAABAAAAAQAAABRzdGNvAAAAAAAAAAEAAAAw',
  'base64'
);

class PublicRateLimiter {
  private buckets = new Map<string, number[]>();

  allow(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (this.buckets.get(key) || []).filter((ts) => ts > cutoff);
    if (recent.length >= maxRequests) {
      this.buckets.set(key, recent);
      return false;
    }
    recent.push(now);
    this.buckets.set(key, recent);
    if (this.buckets.size > 5000) {
      for (const [k, list] of this.buckets.entries()) {
        if (list.length === 0 || list[list.length - 1] <= cutoff) {
          this.buckets.delete(k);
        }
      }
    }
    return true;
  }
}

const publicLimiter = new PublicRateLimiter();

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'local';
}

function getClientKey(req: Request, username = 'admin'): string {
  const ip = getClientIp(req);
  return `${ip}:${username.toLowerCase()}`;
}

function getBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

export async function startVerselioServer(
  options: VerselioServerOptions = {}
): Promise<RunningVerselioServer> {
  const requestedPort =
    options.port !== undefined
      ? options.port
      : process.env.PORT !== undefined && process.env.PORT !== ''
        ? Number(process.env.PORT)
        : 3000;
  const host = options.host || (options.isDesktopApp ? '127.0.0.1' : '0.0.0.0');
  if (options.dataDir) {
    process.env.VERSELIO_DATA_DIR = path.resolve(options.dataDir);
  }
  if (options.assetsRoot) {
    process.env.VERSELIO_ASSETS_ROOT = path.resolve(options.assetsRoot);
  }

  const vaultRootDir = options.dataDir ? path.resolve(options.dataDir) : resolveVaultDir();
  const workspaceManager = new WorkspaceManager(vaultRootDir);
  let store = workspaceManager.getActiveStore();
  const previewStaticHandlers = new Map<string, ReturnType<typeof express.static>>();
  const getPreviewStaticHandler = (dir: string) => {
    const resolved = path.resolve(dir);
    let handler = previewStaticHandlers.get(resolved);
    if (!handler) {
      handler = express.static(resolved, { etag: false, maxAge: 0 });
      previewStaticHandlers.set(resolved, handler);
    }
    return handler;
  };
  const bruteForce = new BruteForceGuard();
  const sessions = new Map<string, ActiveSession>();
  const auditLog = new SystemAuditLog(120);
  const serverStartedAt = Date.now();
  auditLog.recordEvent({
    category: 'system',
    severity: 'info',
    actor: 'server',
    action: 'vault.initialized',
    detail: `Verselio Post-Quantum Vault ready (${store.getKeyFingerprint().slice(0, 14)}…).`,
  });

  function requireAuth(permission?: PermissionKey) {
    return (req: Request, res: Response, next: NextFunction) => {
      const token = getBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }
      const session = sessions.get(token);
      if (!session) {
        res.status(401).json({ error: 'Session expired or invalid' });
        return;
      }
      const state = store.getState();
      const lockMs = Math.max(1, state.securitySettings.inactivityLockMinutes) * 60 * 1000;
      if (Date.now() - session.lastActivityAt > lockMs) {
        session.locked = true;
      }
      if (session.locked) {
        res.status(423).json({ error: 'Vault session locked due to inactivity', locked: true });
        return;
      }

      if (permission) {
        const group = state.groups.find((g) => g.id === session.groupId);
        if (!group || !group.permissions[permission]) {
          res.status(403).json({ error: `Permission denied: ${permission}` });
          return;
        }
      }

      session.lastActivityAt = Date.now();
      (req as Request & { session?: ActiveSession }).session = session;
      next();
    };
  }

  const app = express();
  const mediaImportJobs = new MediaImportJobManager();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32mb' }));

  // Zero-cookie & GDPR/CCPA/PECR hardening headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'interest-cohort=()');
    if (req.path.startsWith('/api/') && !req.path.startsWith('/api/media/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    }
    if (req.path.startsWith('/api/')) {
      const started = process.hrtime.bigint();
      res.on('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - started) / 1_000_000;
        const contentType = String(res.getHeader('content-type') || 'unknown');
        const contentLength = Number(res.getHeader('content-length') || 0);
        auditLog.recordResponse({
          method: req.method,
          path: req.originalUrl || req.path,
          status: res.statusCode,
          contentType,
          durationMs,
          sizeBytes: Number.isFinite(contentLength) ? contentLength : 0,
        });
      });
    }
    next();
  });

  // Lightweight public JSON health check for connection diagnostics
  app.get('/api/system/health', (_req, res) => {
    const state = store.getState();
    res.json({
      ok: true,
      service: 'verselio-vault',
      timestamp: new Date().toISOString(),
      uptimeSec: Math.floor((Date.now() - serverStartedAt) / 1000),
      pqAlgorithm: state.securitySettings.pqAlgorithm,
    });
  });

  // System Audit Log & Recent Server Responses
  app.get('/api/system/audit', requireAuth(), (_req, res) => {
    res.json({
      ...auditLog.getSnapshot(),
      serverTime: new Date().toISOString(),
      uptimeSec: Math.floor((Date.now() - serverStartedAt) / 1000),
    });
  });

  app.post('/api/system/audit/clear', requireAuth('manage_settings'), (_req, res) => {
    auditLog.clear();
    res.json({
      ...auditLog.getSnapshot(),
      serverTime: new Date().toISOString(),
      uptimeSec: Math.floor((Date.now() - serverStartedAt) / 1000),
    });
  });

  // Public media routes for uploaded assets and built-in Media Library audio & click SFX samples
  const demoAudioIds: DemoAudioSpec['id'][] = [
    'demo-audio',
    'demo-audio-2',
    'demo-audio-3',
    'sfx-menu-click',
    'sfx-submenu-click',
    'sfx-link-click',
    'sfx-button-click',
    'sfx-search-click',
  ];
  for (const audioId of demoAudioIds) {
    app.get(`/api/media/${audioId}`, (req, res) => {
      sendAudioBufferWithRange(req, res, getDemoAudioBuffer(audioId));
    });
  }

  app.get('/api/media/demo-video', (_req, res) => {
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(DEMO_VIDEO_MP4);
  });

  // Built-in realistic talking presenter videos (woman & man) for Audio Reader play button
  for (const gender of ['woman', 'man'] as const) {
    const fname = `talking-avatar-${gender}.mp4`;
    app.get(`/api/media/${fname}`, (_req, res) => {
      const roots = [options.assetsRoot, process.env.VERSELIO_ASSETS_ROOT, process.cwd()].filter(
        (r): r is string => Boolean(r)
      );
      const subpaths = [
        ['src', 'assets', 'videos', fname],
        ['public', 'assets', 'videos', fname],
        ['dist', 'assets', 'videos', fname],
        ['dist', 'src', 'assets', 'videos', fname],
      ];
      for (const root of roots) {
        for (const parts of subpaths) {
          const candidate = path.resolve(root, ...parts);
          if (fs.existsSync(candidate)) {
            res.setHeader('Content-Type', 'video/mp4');
            res.setHeader('Cache-Control', 'public, max-age=86400');
            res.sendFile(candidate);
            return;
          }
        }
      }
      res.status(404).type('text/plain').send('Talking avatar video not found');
    });
  }

  app.get('/api/media/demo-lottie', (_req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(JSON.stringify(SAMPLE_LOTTIE_ORBIT_JSON));
  });

  // Self-hosted p5.js + p5.webgpu.js library assets for live sandbox previews & desktop builds
  const createServeP5Asset = (filename: 'p5.min.js' | 'p5.webgpu.min.js') => {
    return (_req: Request, res: Response) => {
      const candidates: string[] = [];
      const roots = [options.assetsRoot, process.env.VERSELIO_ASSETS_ROOT, process.cwd()].filter(
        (r): r is string => Boolean(r)
      );
      for (const root of roots) {
        candidates.push(path.resolve(root, 'dist', 'vendor', filename));
        candidates.push(path.resolve(root, 'public', 'vendor', filename));
        candidates.push(path.resolve(root, 'node_modules', 'p5', 'lib', filename));
      }
      try {
        const localReq = createRequire(import.meta.url);
        const pkgEntry = localReq.resolve('p5');
        const pkgRoot = path.resolve(path.dirname(pkgEntry), '..');
        candidates.push(path.resolve(pkgRoot, 'lib', filename));
      } catch {
        // ignore package resolution errors
      }
      const p5SrcPath = candidates.find((p) => fs.existsSync(p));
      if (!p5SrcPath) {
        res.status(404).type('text/plain').send(`${filename} not found`);
        return;
      }
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.sendFile(p5SrcPath);
    };
  };
  const serveP5MinJs = createServeP5Asset('p5.min.js');
  const serveP5WebGpuJs = createServeP5Asset('p5.webgpu.min.js');
  app.get('/vendor/p5.min.js', serveP5MinJs);
  app.get('/api/vendor/p5.min.js', serveP5MinJs);
  app.get('/vendor/p5.webgpu.min.js', serveP5WebGpuJs);
  app.get('/api/vendor/p5.webgpu.min.js', serveP5WebGpuJs);

  app.get('/api/media/file/:filename', (req, res) => {
    try {
      const filePath = store.resolveMediaFile(req.params.filename);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'File not found' });
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const safeInlineMedia = new Set([
        '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg',
        '.mp4', '.webm', '.ogg', '.mp3', '.wav', '.m4a', '.flac',
        '.json', '.lottie',
      ]);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      if (ext === '.json') {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      } else if (ext === '.lottie') {
        res.setHeader('Content-Type', 'application/octet-stream');
      } else if (ext === '.avif') {
        res.setHeader('Content-Type', 'image/avif');
      } else if (ext === '.webp') {
        res.setHeader('Content-Type', 'image/webp');
      } else if (!safeInlineMedia.has(ext)) {
        const cleanDownload = path.basename(filePath).replace(/[^a-zA-Z0-9._-]/g, '_');
        res.setHeader('Content-Disposition', `attachment; filename="${cleanDownload}"`);
      }
      res.sendFile(filePath);
    } catch {
      res.status(400).json({ error: 'Invalid file path' });
    }
  });

  // Short-lived HMAC-signed transaction nonce & idempotency key for Store Checkout
  app.post('/api/store/checkout-token', (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!publicLimiter.allow(`checkout-token:${getClientIp(req)}`, 40, 60_000)) {
      res.status(429).json({ error: 'Too many checkout token requests. Please wait a moment.' });
      return;
    }
    const state = store.getState();
    const token = getBearerToken(req);
    const hasAdminSession = Boolean(token && sessions.get(token) && !sessions.get(token)!.locked);
    if (state.siteSettings.storeHidden && !hasAdminSession) {
      res.status(403).json({ error: 'Store is currently hidden.' });
      return;
    }
    const nonce = crypto.randomBytes(16).toString('hex');
    const expiresAtMs = Date.now() + 15 * 60_000;
    const payload = `${nonce}.${expiresAtMs}`;
    const sig = store.signTransaction(payload);
    const idempotencyKey = `TX-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    res.json({
      txToken: `${payload}.${sig}`,
      idempotencyKey,
      expiresAt: new Date(expiresAtMs).toISOString(),
      pqAlgorithm: 'ML-KEM-768+AES-256-GCM',
    });
  });

  // Authoritative Store Checkout & Payment Processing (used by Admin Storefront & Public Store)
  app.post('/api/store/checkout', async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!publicLimiter.allow(`checkout:${getClientIp(req)}`, 25, 60_000)) {
      res.status(429).json({ error: 'Too many checkout requests. Please wait a moment and try again.' });
      return;
    }
    const body = req.body ?? {};
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const customerName = String(body.customerName || '').trim().slice(0, 120);
    const customerEmail = String(body.customerEmail || '').trim().slice(0, 160);
    const customerPhone = String(body.customerPhone || '').trim().slice(0, 48);
    const customerCompany = String(body.customerCompany || '').trim().slice(0, 120);
    const customerVat = String(body.customerVat || '').trim().slice(0, 48);
    const shippingAddress = String(body.shippingAddress || '').trim().slice(0, 260);
    const billingAddress = String(body.billingAddress || '').trim().slice(0, 260);
    const couponCode = String(body.couponCode || '').trim().slice(0, 48);
    const gatewayId = String(body.gatewayId || 'stripe').trim() as PaymentGatewayId;
    const paymentMethodDetail = String(body.paymentMethodDetail || '')
      .replace(/[^\w\s•·().@-]/g, '')
      .trim()
      .slice(0, 80);
    const source: 'admin-storefront' | 'public-store' =
      body.source === 'public-store' ? 'public-store' : 'admin-storefront';
    const rawTxToken = typeof body.txToken === 'string' ? body.txToken.trim() : '';
    const rawIdempotencyKey =
      typeof body.idempotencyKey === 'string'
        ? body.idempotencyKey.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
        : '';

    const token = getBearerToken(req);
    const hasAdminSession = Boolean(token && sessions.get(token) && !sessions.get(token)!.locked);
    const currentState = store.getState();

    // Enforce Store visibility: public storefront checkout is blocked while Store is hidden
    if (currentState.siteSettings.storeHidden && !hasAdminSession) {
      res.status(403).json({ error: 'The store is currently hidden and unavailable for checkout.' });
      return;
    }

    // Verify optional HMAC-signed checkout transaction nonce (prevents forged/expired replays)
    if (rawTxToken) {
      const parts = rawTxToken.split('.');
      if (parts.length !== 3) {
        res.status(403).json({ error: 'Invalid transaction security token.' });
        return;
      }
      const [nonce, expStr, sig] = parts;
      const expMs = Number(expStr);
      if (!Number.isFinite(expMs) || expMs < Date.now()) {
        res.status(403).json({ error: 'Transaction security token expired. Please retry checkout.' });
        return;
      }
      if (!store.verifyTransaction(`${nonce}.${expStr}`, sig)) {
        res.status(403).json({ error: 'Transaction security token verification failed.' });
        return;
      }
    }

    // Idempotency anti-replay: return existing order cleanly if the same transaction key is re-submitted
    if (rawIdempotencyKey) {
      const existingOrder = currentState.orders.find(
        (o) => o.pqTransactionSeal?.idempotencyKey === rawIdempotencyKey
      );
      if (existingOrder) {
        res.status(200).json({
          ok: true,
          deduplicated: true,
          order: existingOrder,
          ...(hasAdminSession ? { state: currentState } : {}),
        });
        return;
      }
    }

    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your cart is empty. Add at least one item before checking out.' });
      return;
    }
    if (customerName.length < 2) {
      res.status(400).json({ error: 'Customer full name is required.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      res.status(400).json({ error: 'A valid receipt email address is required.' });
      return;
    }

    const enabledGateways = getEnabledGatewayList(currentState.paymentGateways);
    const chosenGateway = enabledGateways.find((g) => g.id === gatewayId);
    if (!chosenGateway) {
      res.status(400).json({ error: 'Selected payment gateway is not enabled.' });
      return;
    }

    // Validate items & stock against authoritative server product catalog
    const requestedQtyByProduct = new Map<string, number>();
    const normalizedCart: CartItem[] = [];
    for (const raw of rawItems) {
      const productId = String(raw?.productId || '');
      const quantity = Math.floor(Number(raw?.quantity || 0));
      const size = String(raw?.size || '').trim().slice(0, 60);
      const option = String(raw?.option || '').trim().slice(0, 60);
      const product = currentState.products.find((p) => p.id === productId && p.active);
      if (!product) {
        res.status(400).json({ error: 'One or more products in your cart are unavailable.' });
        return;
      }
      if (!Number.isFinite(quantity) || quantity < 1 || quantity > 99) {
        res.status(400).json({ error: `Invalid quantity for "${product.title}".` });
        return;
      }
      const nextTotalQty = (requestedQtyByProduct.get(product.id) || 0) + quantity;
      if (nextTotalQty > product.stock) {
        res.status(409).json({
          error:
            product.stock === 0
              ? `"${product.title}" is currently out of stock.`
              : `Only ${product.stock} unit(s) of "${product.title}" left in stock.`,
        });
        return;
      }
      requestedQtyByProduct.set(product.id, nextTotalQty);
      normalizedCart.push({ productId: product.id, size, option, quantity });
    }

    const summary = calculateCartSummary(
      normalizedCart,
      currentState.products,
      currentState.coupons,
      couponCode
    );
    if (couponCode && summary.couponError) {
      res.status(400).json({ error: summary.couponError });
      return;
    }

    const now = new Date().toISOString();
    const orderId = `VSL-${Date.now().toString(36).toUpperCase().slice(-5)}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;
    const paymentReference = `PAY-${gatewayId.slice(0, 3).toUpperCase()}-${crypto
      .randomBytes(8)
      .toString('hex')
      .toUpperCase()}`;

    // Quantum-Resistant Transaction Execution:
    // Ephemerally decapsulate Stripe/PayPal/Shopify ML-KEM-768 sealed secret ONLY inside this transaction scope
    let shopifyCheckoutUrl: string | undefined;
    let gatewaySecretSealed = false;
    let vaultKeyFingerprint = store.getKeyFingerprint();

    if (gatewayId === 'stripe' || gatewayId === 'paypal' || gatewayId === 'shopify') {
      const txResult = await store.withDecryptedPaymentSecret(gatewayId, ({ secret, pqSealed, keyFingerprint }) => {
        vaultKeyFingerprint = keyFingerprint;
        // Never log or return `secret`; use strictly for live gateway authorization & integrity verification
        const hasConfiguredCredential = Boolean(secret && secret.length >= 10);
        if (gatewayId === 'shopify') {
          const shopifyCfg = currentState.paymentGateways.shopify;
          const builtUrl = buildShopifyCheckoutUrl({
            storeDomain: shopifyCfg?.storeDomain,
            items: normalizedCart,
            products: currentState.products,
            defaultVariantId: shopifyCfg?.defaultVariantId,
            couponCode: summary.appliedCoupon?.code,
            customerEmail,
            orderId,
            notePrefix: shopifyCfg?.notePrefix,
          });
          return {
            ok: Boolean(builtUrl),
            error: builtUrl ? '' : 'Shopify Checkout store domain is not configured or invalid.',
            shopifyCheckoutUrl: builtUrl || undefined,
            gatewaySecretSealed: pqSealed || hasConfiguredCredential,
          };
        }
        return {
          ok: true,
          error: '',
          shopifyCheckoutUrl: undefined,
          gatewaySecretSealed: pqSealed || hasConfiguredCredential,
        };
      });
      if (!txResult.ok) {
        res.status(400).json({ error: txResult.error || 'Payment gateway configuration error.' });
        return;
      }
      shopifyCheckoutUrl = txResult.shopifyCheckoutUrl;
      gatewaySecretSealed = txResult.gatewaySecretSealed;
    }

    const currency =
      currentState.products.find((p) => p.id === normalizedCart[0].productId)?.currency || 'USD';

    const digitalDownloads: NonNullable<StoreOrder['digitalDownloads']> = [];
    const seenDigital = new Set<string>();
    const orderItems = normalizedCart.map((c) => {
      const prod = currentState.products.find((p) => p.id === c.productId)!;
      const variantIsDigital =
        Boolean(prod.isDigital) ||
        /digital|epub|pdf|download/i.test(`${c.size || ''} ${c.option || ''}`);
      if (variantIsDigital && !seenDigital.has(prod.id)) {
        seenDigital.add(prod.id);
        const safeFileName = (prod.digitalFileName || `${prod.slug || prod.id}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '-');
        digitalDownloads.push({
          productId: prod.id,
          title: prod.title,
          fileName: safeFileName,
          downloadUrl: `/api/store/downloads/${encodeURIComponent(orderId)}/${encodeURIComponent(prod.id)}?ref=${encodeURIComponent(paymentReference)}`,
          summary: prod.digitalSummary || 'DRM-free digital edition ready for immediate download',
        });
      }
      return {
        productId: c.productId,
        title: prod.title,
        size: c.size || undefined,
        option: c.option || undefined,
        quantity: c.quantity,
        unitPrice: prod.price,
        isDigital: variantIsDigital,
      };
    });

    const txSignaturePayload = `${orderId}|${gatewayId}|${summary.total.toFixed(2)}|${currency}|${customerEmail}|${now}`;
    const txSignature = store.signTransaction(txSignaturePayload);

    const order: StoreOrder = {
      id: orderId,
      invoiceNumber: `INV-${now.slice(0, 4)}-${orderId.replace(/[^A-Z0-9]/g, '').slice(-6)}`,
      createdAt: now,
      customerName,
      customerEmail,
      customerPhone: customerPhone || undefined,
      customerCompany: customerCompany || undefined,
      customerVat: customerVat || undefined,
      shippingAddress: shippingAddress || undefined,
      billingAddress: billingAddress || shippingAddress || undefined,
      items: orderItems,
      digitalDownloads: digitalDownloads.length > 0 ? digitalDownloads : undefined,
      subtotal: summary.subtotal,
      couponCode: summary.appliedCoupon?.code,
      discount: summary.discount,
      total: summary.total,
      currency,
      gateway: chosenGateway.label,
      paymentMethodDetail: paymentMethodDetail || chosenGateway.label,
      paymentReference,
      shopifyCheckoutUrl,
      source,
      status: 'paid',
      pqTransactionSeal: {
        algorithm: 'ML-KEM-768+AES-256-GCM',
        signature: txSignature,
        gatewaySecretSealed,
        keyFingerprint: vaultKeyFingerprint,
        verifiedAt: now,
        ...(rawIdempotencyKey ? { idempotencyKey: rawIdempotencyKey } : {}),
      },
    };

    const nextState = store.updateState((s) => {
      s.orders.unshift(order);
      for (const [prodId, qty] of requestedQtyByProduct.entries()) {
        const found = s.products.find((p) => p.id === prodId);
        if (found) {
          found.stock = Math.max(0, found.stock - qty);
        }
      }
    });

    if (fs.existsSync(store.dirs.publicBuild)) {
      await rebuildStaticSiteSafe(nextState, `store.checkout:${order.id}`);
    }

    auditLog.recordEvent({
      category: 'content',
      severity: 'info',
      actor: source === 'public-store' ? 'storefront-customer' : 'admin',
      action: 'store.order_paid',
      detail: `Order ${order.id} paid via ${order.gateway} (${order.currency} ${order.total.toFixed(2)}, PQ-sealed tx ${txSignature.slice(0, 12)}…).`,
    });

    res.status(201).json({
      ok: true,
      order,
      ...(hasAdminSession ? { state: nextState } : {}),
    });
  });

  // Downloadable PDF Invoice for a paid/fulfilled order (requires valid admin session OR matching paymentReference)
  app.get('/api/store/orders/:orderId/invoice.pdf', (req, res) => {
    if (!publicLimiter.allow(`invoice:${getClientIp(req)}`, 30, 60_000)) {
      res.status(429).json({ error: 'Too many invoice requests. Please wait a moment and try again.' });
      return;
    }
    const orderId = String(req.params.orderId || '').trim();
    const refQuery = String(req.query.ref || '').trim();
    const state = store.getState();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const token = getBearerToken(req);
    const hasAdminSession = Boolean(token && sessions.get(token) && !sessions.get(token)!.locked);
    const refMatches = Boolean(
      order.paymentReference && refQuery && timingSafeStringEqual(order.paymentReference, refQuery)
    );
    if (!hasAdminSession && !refMatches) {
      res.status(403).json({ error: 'Valid payment reference or admin session required to download invoice.' });
      return;
    }
    const pdfBytes = generateInvoicePdfBytes(order, state.siteSettings);
    const invNo = formatInvoiceNumber(order).replace(/[^a-zA-Z0-9._-]/g, '-');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invNo}.pdf"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(Buffer.from(pdfBytes));
  });

  // Verified Digital Product Delivery Endpoint (requires paid order + valid paymentReference or admin session)
  app.get('/api/store/downloads/:orderId/:productId', (req, res) => {
    if (!publicLimiter.allow(`download:${getClientIp(req)}`, 30, 60_000)) {
      res.status(429).json({ error: 'Too many download requests. Please wait a moment and try again.' });
      return;
    }
    const orderId = String(req.params.orderId || '').trim();
    const productId = String(req.params.productId || '').trim();
    const refQuery = String(req.query.ref || '').trim();
    const state = store.getState();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order || (order.status !== 'paid' && order.status !== 'fulfilled')) {
      res.status(404).json({ error: 'Paid order not found.' });
      return;
    }
    const token = getBearerToken(req);
    const hasAdminSession = Boolean(token && sessions.get(token) && !sessions.get(token)!.locked);
    const refMatches = Boolean(
      order.paymentReference && refQuery && timingSafeStringEqual(order.paymentReference, refQuery)
    );
    if (!hasAdminSession && !refMatches) {
      res.status(403).json({ error: 'Valid order payment reference required for digital download.' });
      return;
    }
    const purchased = order.items.find((it) => it.productId === productId && it.isDigital);
    if (!purchased) {
      res.status(404).json({ error: 'Digital product not found in this order.' });
      return;
    }
    const product = state.products.find((p) => p.id === productId);
    const safeFileName = (product?.digitalFileName || `${product?.slug || productId}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '-');

    // If product points to a verified local media item, serve it safely with path confinement
    if (product?.digitalFileUrl && product.digitalFileUrl.startsWith('/api/media/')) {
      const mediaRoot = path.resolve(store.dirs.media);
      let candidate: string | null = null;
      let mime = 'application/octet-stream';
      if (product.digitalFileUrl.startsWith('/api/media/file/')) {
        const rawFname = decodeURIComponent(product.digitalFileUrl.slice('/api/media/file/'.length));
        const baseName = path.basename(rawFname);
        const resolved = path.resolve(mediaRoot, baseName);
        if (resolved.startsWith(mediaRoot + path.sep) && fs.existsSync(resolved)) {
          candidate = resolved;
          const rec = state.media.find((m) => path.basename(m.filename) === baseName);
          if (rec?.mimeType) mime = rec.mimeType;
        }
      } else {
        const mediaId = product.digitalFileUrl.replace('/api/media/', '').replace(/[^a-zA-Z0-9_-]/g, '');
        const mediaRec = state.media.find((m) => m.id === mediaId);
        if (mediaRec) {
          const resolved = path.resolve(mediaRoot, path.basename(mediaRec.filename));
          if (resolved.startsWith(mediaRoot + path.sep) && fs.existsSync(resolved)) {
            candidate = resolved;
            mime = mediaRec.mimeType || mime;
          }
        }
      }
      if (candidate) {
        res.setHeader('Content-Type', mime);
        res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
        res.setHeader('Cache-Control', 'private, no-store');
        res.sendFile(candidate);
        return;
      }
    }

    // Otherwise generate an instant DRM-free digital license & monograph edition PDF
    const digitalOrderStub: StoreOrder = {
      ...order,
      invoiceNumber: `LICENSE-${order.id.replace(/[^A-Z0-9]/g, '').slice(-6)}`,
      items: [purchased],
    };
    const pdfBytes = generateInvoicePdfBytes(digitalOrderStub, {
      ...state.siteSettings,
      siteName: `${product?.title || purchased.title} — Digital Edition`,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(Buffer.from(pdfBytes));
  });

  // Pre-export Plugin & Block Tree-Shaking Analyzer
  app.get('/api/export/analyze', requireAuth(), (_req: Request, res: Response) => {
    res.json(analyzeExportFeatures(store.getState()));
  });

  const buildAuthStatusPayload = () => {
    const envPassConfigured = Boolean(process.env.VERSELIO_ADMIN_PASSWORD?.trim());
    const authRec = store.getAuthRecord();
    const state = store.getState();
    const activeWorkspace = workspaceManager.getActiveWorkspace();
    return {
      requiresSetup: !envPassConfigured && !authRec.claimed,
      envPasswordActive: envPassConfigured,
      pqAlgorithm: state.securitySettings.pqAlgorithm,
      keyFingerprint: state.securitySettings.keyFingerprint,
      minPasswordLength: state.securitySettings.minPasswordLength,
      requireComplexity: state.securitySettings.requireUpperLowerNumberSymbol,
      maxLoginAttempts: state.securitySettings.maxLoginAttempts,
      inactivityLockMinutes: state.securitySettings.inactivityLockMinutes,
      activeWorkspace: {
        id: activeWorkspace.id,
        name:
          activeWorkspace.isDefault && state.siteSettings?.siteName?.trim()
            ? state.siteSettings.siteName.trim()
            : activeWorkspace.name,
        slug: activeWorkspace.slug,
        folderName: activeWorkspace.folderName,
        isDefault: activeWorkspace.isDefault,
      },
    };
  };

  const hasActiveUnlockedSession = (): boolean => {
    const state = store.getState();
    const lockMs = Math.max(1, state.securitySettings.inactivityLockMinutes) * 60 * 1000;
    const now = Date.now();
    for (const [tok, sess] of sessions.entries()) {
      if (now - sess.lastActivityAt > lockMs) {
        sess.locked = true;
      }
      if (!sess.locked) {
        return true;
      }
      // Clean up very stale locked sessions (> 24h)
      if (now - sess.lastActivityAt > 24 * 60 * 60 * 1000) {
        sessions.delete(tok);
      }
    }
    return false;
  };

  const hasValidAdminSession = (req: Request): boolean => {
    const token = getBearerToken(req);
    if (!token) return false;
    const session = sessions.get(token);
    if (!session || session.locked) return false;
    const state = store.getState();
    const lockMs = Math.max(1, state.securitySettings.inactivityLockMinutes) * 60 * 1000;
    if (Date.now() - session.lastActivityAt > lockMs) {
      session.locked = true;
      return false;
    }
    session.lastActivityAt = Date.now();
    return true;
  };

  // Multi-CMS Workspace Directory (list existing isolated CMS folders, switch active CMS, or create a new CMS folder)
  app.get('/api/workspaces', (_req, res) => {
    res.json(workspaceManager.listWorkspaces());
  });

  app.post('/api/workspaces/select', (req, res) => {
    if (!publicLimiter.allow(`ws-select:${getClientIp(req)}`, 40, 60_000)) {
      res.status(429).json({ error: 'Too many workspace switches. Please wait a moment.' });
      return;
    }
    if (hasActiveUnlockedSession() && !hasValidAdminSession(req)) {
      res.status(401).json({ error: 'Authentication required to switch CMS workspace while an admin session is active.' });
      return;
    }
    const workspaceId = String(req.body?.workspaceId || '').trim();
    if (!workspaceId) {
      res.status(400).json({ error: 'workspaceId is required.' });
      return;
    }
    try {
      const prevId = workspaceManager.getActiveWorkspace().id;
      const { workspace, store: nextStore } = workspaceManager.selectWorkspace(workspaceId);
      store = nextStore;
      if (prevId !== workspace.id) {
        sessions.clear();
      }
      auditLog.recordEvent({
        category: 'vault',
        severity: 'info',
        actor: 'system',
        action: 'workspace.selected',
        detail: `Switched active CMS workspace to "${workspace.name}" (${workspace.folderName}).`,
      });
      res.json({
        workspace,
        authStatus: buildAuthStatusPayload(),
        ...workspaceManager.listWorkspaces(),
      });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Workspace not found.' });
    }
  });

  app.post('/api/workspaces', (req, res) => {
    if (!publicLimiter.allow(`ws-create:${getClientIp(req)}`, 20, 60_000)) {
      res.status(429).json({ error: 'Too many workspace creations. Please wait a moment.' });
      return;
    }
    if (hasActiveUnlockedSession() && !hasValidAdminSession(req)) {
      res.status(401).json({ error: 'Authentication required to create a new CMS workspace while an admin session is active.' });
      return;
    }
    const name = String(req.body?.name || '').trim();
    const slug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : undefined;
    try {
      const { workspace, store: nextStore } = workspaceManager.createWorkspace(name, slug);
      store = nextStore;
      sessions.clear();
      auditLog.recordEvent({
        category: 'vault',
        severity: 'info',
        actor: 'system',
        action: 'workspace.created',
        detail: `Created new isolated CMS workspace "${workspace.name}" in ${workspace.folderName}.`,
      });
      res.status(201).json({
        workspace,
        authStatus: buildAuthStatusPayload(),
        ...workspaceManager.listWorkspaces(),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not create CMS workspace.' });
    }
  });

  // Short-lived single-use tokens proving the target CMS passphrase was verified before permanent deletion
  const pendingWorkspaceDeleteTokens = new Map<
    string,
    { workspaceId: string; clientIp: string; expiresAt: number }
  >();

  function pruneExpiredDeleteTokens(): void {
    const now = Date.now();
    for (const [tok, meta] of pendingWorkspaceDeleteTokens.entries()) {
      if (meta.expiresAt <= now) pendingWorkspaceDeleteTokens.delete(tok);
    }
  }

  function verifyPassphraseForStore(
    targetStore: FlatFileCmsStore,
    candidate: string
  ): { initialized: boolean; valid: boolean } {
    const envPass = process.env.VERSELIO_ADMIN_PASSWORD?.trim();
    const authRec = targetStore.getAuthRecord();

    if (authRec.overriddenByAdmin && authRec.passwordHash) {
      return { initialized: true, valid: verifyPassword(candidate, authRec.passwordHash) };
    }
    if (envPass) {
      const a = Buffer.from(candidate, 'utf8');
      const b = Buffer.from(envPass, 'utf8');
      return { initialized: true, valid: a.length === b.length && crypto.timingSafeEqual(a, b) };
    }
    if (authRec.claimed && authRec.passwordHash) {
      return { initialized: true, valid: verifyPassword(candidate, authRec.passwordHash) };
    }
    return { initialized: false, valid: false };
  }

  // Step 1 of Delete CMS: verify target CMS passphrase and issue a short-lived single-use confirmation token
  app.post('/api/workspaces/:id/unlock-delete', (req, res) => {
    const clientIp = getClientIp(req);
    if (!publicLimiter.allow(`ws-del-unlock:${clientIp}`, 20, 60_000)) {
      res.status(429).json({ error: 'Too many unlock attempts. Please wait a moment.' });
      return;
    }
    const workspaceId = String(req.params.id || '').trim();
    const passphrase = String(req.body?.passphrase || '');
    if (!workspaceId || !passphrase) {
      res.status(400).json({ error: 'Passphrase is required to unlock CMS deletion.' });
      return;
    }

    let target: { workspace: ReturnType<typeof workspaceManager.getActiveWorkspace>; store: FlatFileCmsStore };
    try {
      target = workspaceManager.getStoreById(workspaceId);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'CMS workspace not found.' });
      return;
    }

    if (workspaceManager.listWorkspaces().workspaces.length <= 1) {
      res.status(400).json({ error: 'Cannot delete the only remaining CMS workspace. Create another CMS first.' });
      return;
    }

    const bfKey = getClientKey(req, `ws-delete:${workspaceId}`);
    const check = bruteForce.check(bfKey);
    if (!check.allowed) {
      res.status(429).json({
        error: `Too many failed passphrase attempts. Locked for ${check.retryAfterSec}s.`,
        retryAfterSec: check.retryAfterSec,
      });
      return;
    }

    const targetState = target.store.getState();
    const verification = verifyPassphraseForStore(target.store, passphrase);
    if (!verification.initialized) {
      res.status(409).json({
        error: 'This CMS vault has not been initialized with a passphrase yet. Open it and set a passphrase first.',
      });
      return;
    }

    if (!verification.valid) {
      const fail = bruteForce.recordFailure(
        bfKey,
        targetState.securitySettings.maxLoginAttempts,
        targetState.securitySettings.lockoutDurationMinutes
      );
      auditLog.recordEvent({
        category: 'vault',
        severity: 'warn',
        actor: 'system',
        action: 'workspace.delete_unlock_failed',
        detail: `Invalid passphrase while unlocking deletion for CMS "${target.workspace.name}".`,
      });
      res.status(fail.locked ? 429 : 401).json({
        error: fail.locked
          ? `Maximum attempts reached. Locked for ${targetState.securitySettings.lockoutDurationMinutes} minutes.`
          : `Invalid passphrase for "${target.workspace.name}". ${fail.remainingAttempts} attempt(s) remaining.`,
        retryAfterSec: fail.retryAfterSec,
      });
      return;
    }

    bruteForce.recordSuccess(bfKey);
    pruneExpiredDeleteTokens();
    const deleteToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = Date.now() + 2 * 60_000;
    pendingWorkspaceDeleteTokens.set(deleteToken, {
      workspaceId: target.workspace.id,
      clientIp,
      expiresAt,
    });

    res.json({
      unlocked: true,
      deleteToken,
      expiresInSec: 120,
      workspace: {
        id: target.workspace.id,
        name: target.workspace.name,
        folderName: target.workspace.folderName,
        postCount: targetState.posts.length,
        pageCount: targetState.pages.length,
        mediaCount: targetState.media.length,
      },
    });
  });

  // Step 2 of Delete CMS: require confirmed single-use deleteToken and permanently delete CMS + folder on disk
  app.post('/api/workspaces/:id/delete', (req, res) => {
    const clientIp = getClientIp(req);
    if (!publicLimiter.allow(`ws-del-confirm:${clientIp}`, 20, 60_000)) {
      res.status(429).json({ error: 'Too many delete requests. Please wait a moment.' });
      return;
    }
    const workspaceId = String(req.params.id || '').trim();
    const deleteToken = String(req.body?.deleteToken || '').trim();
    const confirm = req.body?.confirm === true;

    if (!confirm || !deleteToken) {
      res.status(400).json({ error: 'Explicit confirmation and unlocked delete token are required.' });
      return;
    }

    pruneExpiredDeleteTokens();
    const tokenMeta = pendingWorkspaceDeleteTokens.get(deleteToken);
    if (!tokenMeta || tokenMeta.workspaceId !== workspaceId || tokenMeta.clientIp !== clientIp) {
      res.status(403).json({ error: 'Delete confirmation expired or invalid. Please re-enter the passphrase.' });
      return;
    }
    pendingWorkspaceDeleteTokens.delete(deleteToken);

    try {
      const result = workspaceManager.deleteWorkspace(workspaceId);
      if (result.activeChanged) {
        store = result.activeStore;
        sessions.clear();
      }
      auditLog.recordEvent({
        category: 'vault',
        severity: 'warn',
        actor: 'system',
        action: 'workspace.deleted',
        detail: `Permanently deleted CMS workspace "${result.deleted.name}" and folder ${result.deleted.folderName}.`,
      });
      res.json({
        deletedId: result.deleted.id,
        deletedName: result.deleted.name,
        authStatus: buildAuthStatusPayload(),
        ...workspaceManager.listWorkspaces(),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not delete CMS workspace.' });
    }
  });

  // Clone CMS: verify source CMS passphrase and duplicate the entire CMS folder + content into a new workspace
  app.post('/api/workspaces/:id/clone', (req, res) => {
    const clientIp = getClientIp(req);
    if (!publicLimiter.allow(`ws-clone:${clientIp}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many clone requests. Please wait a moment.' });
      return;
    }
    const workspaceId = String(req.params.id || '').trim();
    const passphrase = String(req.body?.passphrase || '');
    const newName = String(req.body?.name || '').trim();
    const newSlug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : undefined;

    if (!workspaceId || !passphrase) {
      res.status(400).json({ error: 'Passphrase is required to clone a CMS.' });
      return;
    }
    if (newName.length < 2) {
      res.status(400).json({ error: 'Please provide a name (at least 2 characters) for the cloned CMS.' });
      return;
    }

    let sourceTarget: { workspace: ReturnType<typeof workspaceManager.getActiveWorkspace>; store: FlatFileCmsStore };
    try {
      sourceTarget = workspaceManager.getStoreById(workspaceId);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Source CMS workspace not found.' });
      return;
    }

    const bfKey = getClientKey(req, `ws-clone:${workspaceId}`);
    const check = bruteForce.check(bfKey);
    if (!check.allowed) {
      res.status(429).json({
        error: `Too many failed passphrase attempts. Locked for ${check.retryAfterSec}s.`,
        retryAfterSec: check.retryAfterSec,
      });
      return;
    }

    const sourceState = sourceTarget.store.getState();
    const verification = verifyPassphraseForStore(sourceTarget.store, passphrase);
    if (!verification.initialized) {
      res.status(409).json({
        error: 'This CMS vault has not been initialized with a passphrase yet. Open it and set a passphrase first.',
      });
      return;
    }

    if (!verification.valid) {
      const fail = bruteForce.recordFailure(
        bfKey,
        sourceState.securitySettings.maxLoginAttempts,
        sourceState.securitySettings.lockoutDurationMinutes
      );
      auditLog.recordEvent({
        category: 'vault',
        severity: 'warn',
        actor: 'system',
        action: 'workspace.clone_auth_failed',
        detail: `Invalid passphrase while attempting to clone CMS "${sourceTarget.workspace.name}".`,
      });
      res.status(fail.locked ? 429 : 401).json({
        error: fail.locked
          ? `Maximum attempts reached. Locked for ${sourceState.securitySettings.lockoutDurationMinutes} minutes.`
          : `Invalid passphrase for "${sourceTarget.workspace.name}". ${fail.remainingAttempts} attempt(s) remaining.`,
        retryAfterSec: fail.retryAfterSec,
      });
      return;
    }

    bruteForce.recordSuccess(bfKey);
    try {
      const { workspace } = workspaceManager.cloneWorkspace(workspaceId, newName, newSlug);
      auditLog.recordEvent({
        category: 'vault',
        severity: 'info',
        actor: 'system',
        action: 'workspace.cloned',
        detail: `Cloned CMS "${sourceTarget.workspace.name}" into "${workspace.name}" (${workspace.folderName}).`,
      });
      res.status(201).json({
        workspace,
        authStatus: buildAuthStatusPayload(),
        ...workspaceManager.listWorkspaces(),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not clone CMS workspace.' });
    }
  });

  // Auth status (safe public info: whether first-run admin vault claim is required)
  app.get('/api/auth/status', (_req, res) => {
    res.json(buildAuthStatusPayload());
  });

  // First-run atomic admin claim route (locks itself permanently once claimed or if env password is set)
  app.post('/api/auth/setup', (req, res) => {
    if (process.env.VERSELIO_ADMIN_PASSWORD?.trim()) {
      res.status(409).json({ error: 'Admin password is managed by server environment configuration.' });
      return;
    }
    const existing = store.getAuthRecord();
    if (existing.claimed) {
      res.status(409).json({ error: 'Admin vault has already been claimed.' });
      return;
    }

    const { username = 'admin', password = '' } = req.body ?? {};
    const state = store.getState();
    const strength = validatePasswordStrength(
      String(password),
      state.securitySettings.minPasswordLength,
      state.securitySettings.requireUpperLowerNumberSymbol
    );
    if (!strength.valid) {
      res.status(400).json({ error: strength.errors.join('. ') });
      return;
    }

    const cleanUser = String(username).trim().slice(0, 48) || 'admin';
    const hash = hashPassword(String(password));
    store.saveAuthRecord({
      claimed: true,
      adminUsername: cleanUser,
      passwordHash: hash,
      claimedAt: new Date().toISOString(),
    });

    // Update primary admin username if changed
    store.updateState((s) => {
      if (s.users[0]) {
        s.users[0].username = cleanUser;
        s.users[0].lastLoginAt = new Date().toISOString();
      }
    });

    const token = crypto.randomBytes(32).toString('hex');
    const session: ActiveSession = {
      token,
      userId: 'usr-admin',
      username: cleanUser,
      groupId: 'grp-admin',
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
      locked: false,
    };
    sessions.set(token, session);

    res.json({
      token,
      user: store.getState().users[0],
      group: store.getState().groups[0],
    });
  });

  function verifyActiveAdminPassword(candidate: string): { initialized: boolean; valid: boolean } {
    const envPass = process.env.VERSELIO_ADMIN_PASSWORD?.trim();
    const authRec = store.getAuthRecord();

    if (authRec.overriddenByAdmin && authRec.passwordHash) {
      return { initialized: true, valid: verifyPassword(candidate, authRec.passwordHash) };
    }
    if (envPass) {
      const a = Buffer.from(candidate, 'utf8');
      const b = Buffer.from(envPass, 'utf8');
      return { initialized: true, valid: a.length === b.length && crypto.timingSafeEqual(a, b) };
    }
    if (authRec.claimed && authRec.passwordHash) {
      return { initialized: true, valid: verifyPassword(candidate, authRec.passwordHash) };
    }
    return { initialized: false, valid: false };
  }

  // Login with brute-force protection
  app.post('/api/auth/login', (req, res) => {
    const { username = 'admin', password = '' } = req.body ?? {};
    const cleanUser = String(username).trim() || 'admin';
    const bfKey = getClientKey(req, cleanUser);
    const state = store.getState();

    const check = bruteForce.check(bfKey);
    if (!check.allowed) {
      res.status(429).json({
        error: `Too many failed attempts. Vault locked for ${check.retryAfterSec}s.`,
        retryAfterSec: check.retryAfterSec,
      });
      return;
    }

    const verification = verifyActiveAdminPassword(String(password));
    if (!verification.initialized) {
      res.status(409).json({ error: 'Vault not yet initialized. Complete first-run setup.' });
      return;
    }
    const valid = verification.valid;

    if (!valid) {
      const fail = bruteForce.recordFailure(
        bfKey,
        state.securitySettings.maxLoginAttempts,
        state.securitySettings.lockoutDurationMinutes
      );
      auditLog.recordEvent({
        category: 'auth',
        severity: fail.locked ? 'error' : 'warn',
        actor: cleanUser,
        action: fail.locked ? 'auth.lockout' : 'auth.login_failed',
        detail: fail.locked
          ? `Brute-force lockout triggered for ${state.securitySettings.lockoutDurationMinutes}m.`
          : `Invalid passphrase attempt (${fail.remainingAttempts} remaining).`,
      });
      res.status(fail.locked ? 429 : 401).json({
        error: fail.locked
          ? `Maximum attempts reached. Vault locked for ${state.securitySettings.lockoutDurationMinutes} minutes.`
          : `Invalid passphrase. ${fail.remainingAttempts} attempt(s) remaining before lockout.`,
        remainingAttempts: fail.remainingAttempts,
        retryAfterSec: fail.retryAfterSec,
      });
      return;
    }

    bruteForce.recordSuccess(bfKey);
    const user = state.users.find((u) => u.username === cleanUser) || state.users[0];
    const group = state.groups.find((g) => g.id === user.groupId) || state.groups[0];

    store.updateState((s) => {
      const found = s.users.find((u) => u.id === user.id);
      if (found) found.lastLoginAt = new Date().toISOString();
    });

    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, {
      token,
      userId: user.id,
      username: user.username,
      groupId: group.id,
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
      locked: false,
    });

    auditLog.recordEvent({
      category: 'auth',
      severity: 'info',
      actor: user.username,
      action: 'auth.login_success',
      detail: `Zero-cookie in-memory session started for ${user.displayName} (${group.name}).`,
    });

    res.json({ token, user, group });
  });

  // Lock & Unlock active session (Inactivity Locker)
  app.post('/api/auth/lock', (req, res) => {
    const token = getBearerToken(req);
    if (token && sessions.has(token)) {
      sessions.get(token)!.locked = true;
    }
    res.json({ locked: true });
  });

  app.post('/api/auth/unlock', (req, res) => {
    const token = getBearerToken(req);
    const session = token ? sessions.get(token) : null;
    if (!session) {
      res.status(401).json({ error: 'Session expired' });
      return;
    }
    const { password = '' } = req.body ?? {};
    const bfKey = getClientKey(req, session.username);
    const state = store.getState();

    const check = bruteForce.check(bfKey);
    if (!check.allowed) {
      res.status(429).json({
        error: `Locker cooldown active. Retry in ${check.retryAfterSec}s.`,
        retryAfterSec: check.retryAfterSec,
      });
      return;
    }

    const { valid } = verifyActiveAdminPassword(String(password));

    if (!valid) {
      const fail = bruteForce.recordFailure(
        bfKey,
        state.securitySettings.maxLoginAttempts,
        state.securitySettings.lockoutDurationMinutes
      );
      res.status(fail.locked ? 429 : 401).json({
        error: fail.locked
          ? `Locked out for ${state.securitySettings.lockoutDurationMinutes} minutes.`
          : `Incorrect passphrase. ${fail.remainingAttempts} attempt(s) left.`,
      });
      return;
    }

    bruteForce.recordSuccess(bfKey);
    session.locked = false;
    session.lastActivityAt = Date.now();
    res.json({ unlocked: true });
  });

  // Change master administrator password (verifies current passphrase, enforces policy, rotates token)
  app.post('/api/auth/change-password', requireAuth('manage_settings'), (req, res) => {
    const currentToken = getBearerToken(req)!;
    const session = (req as Request & { session?: ActiveSession }).session!;
    const { currentPassword = '', newPassword = '' } = req.body ?? {};
    const state = store.getState();
    const bfKey = getClientKey(req, session.username);

    const check = bruteForce.check(bfKey);
    if (!check.allowed) {
      res.status(429).json({
        error: `Too many failed attempts. Try again in ${check.retryAfterSec}s.`,
        retryAfterSec: check.retryAfterSec,
      });
      return;
    }

    const currentStr = String(currentPassword);
    const nextStr = String(newPassword);
    if (!currentStr || !nextStr) {
      res.status(400).json({ error: 'Current passphrase and new passphrase are required.' });
      return;
    }

    const { valid } = verifyActiveAdminPassword(currentStr);
    if (!valid) {
      const fail = bruteForce.recordFailure(
        bfKey,
        state.securitySettings.maxLoginAttempts,
        state.securitySettings.lockoutDurationMinutes
      );
      res.status(fail.locked ? 429 : 401).json({
        error: fail.locked
          ? `Maximum attempts reached. Vault locked for ${state.securitySettings.lockoutDurationMinutes} minutes.`
          : `Current passphrase is incorrect. ${fail.remainingAttempts} attempt(s) remaining.`,
      });
      return;
    }

    if (nextStr === currentStr) {
      res.status(400).json({ error: 'New passphrase must be different from your current passphrase.' });
      return;
    }

    const strength = validatePasswordStrength(
      nextStr,
      state.securitySettings.minPasswordLength,
      state.securitySettings.requireUpperLowerNumberSymbol
    );
    if (!strength.valid) {
      res.status(400).json({ error: strength.errors.join('. ') });
      return;
    }

    bruteForce.recordSuccess(bfKey);
    const now = new Date().toISOString();
    const prevAuth = store.getAuthRecord();
    store.saveAuthRecord({
      claimed: true,
      adminUsername: prevAuth.adminUsername || session.username || 'admin',
      passwordHash: hashPassword(nextStr),
      claimedAt: prevAuth.claimedAt || now,
      passwordUpdatedAt: now,
      overriddenByAdmin: true,
    });

    // Invalidate all existing sessions and issue a fresh token for the caller
    sessions.clear();
    const freshToken = crypto.randomBytes(32).toString('hex');
    sessions.set(freshToken, {
      ...session,
      token: freshToken,
      lastActivityAt: Date.now(),
      locked: false,
    });

    res.json({
      ok: true,
      token: freshToken,
      updatedAt: now,
      rotatedFrom: currentToken.slice(0, 4),
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  // Payment gateway secrets (ML-KEM-768 + AES-256-GCM sealed server-side vault; GET returns masked hints only — never decrypts secrets)
  app.get('/api/settings/payment-secrets', requireAuth('manage_settings'), (_req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.json(store.getPaymentSecretsStatus());
  });

  app.put('/api/settings/payment-secrets', requireAuth('manage_settings'), (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const {
      stripeSecretKey,
      paypalClientSecret,
      shopifyStorefrontToken,
      clearStripe,
      clearPaypal,
      clearShopify,
    } = req.body ?? {};
    const existing = store.getPaymentSecrets();
    const next = { ...existing };

    if (clearStripe) {
      delete next.stripeSecretKey;
    } else if (typeof stripeSecretKey === 'string' && stripeSecretKey.trim().length > 0) {
      const cleanStripe = stripeSecretKey.trim();
      if (/\s/.test(cleanStripe) || cleanStripe.length < 10 || cleanStripe.length > 256) {
        res.status(400).json({ error: 'Stripe secret key must be 10–256 characters with no spaces.' });
        return;
      }
      if (cleanStripe.startsWith('pk_')) {
        res.status(400).json({ error: 'Enter a Stripe secret key (sk_test_ or sk_live_), not a publishable key (pk_).' });
        return;
      }
      next.stripeSecretKey = cleanStripe;
    }

    if (clearPaypal) {
      delete next.paypalClientSecret;
    } else if (typeof paypalClientSecret === 'string' && paypalClientSecret.trim().length > 0) {
      const cleanPaypal = paypalClientSecret.trim();
      if (/\s/.test(cleanPaypal) || cleanPaypal.length < 10 || cleanPaypal.length > 256) {
        res.status(400).json({ error: 'PayPal client secret must be 10–256 characters with no spaces.' });
        return;
      }
      next.paypalClientSecret = cleanPaypal;
    }

    if (clearShopify) {
      delete next.shopifyStorefrontToken;
    } else if (typeof shopifyStorefrontToken === 'string' && shopifyStorefrontToken.trim().length > 0) {
      const cleanShopify = shopifyStorefrontToken.trim();
      if (/\s/.test(cleanShopify) || cleanShopify.length < 10 || cleanShopify.length > 256) {
        res.status(400).json({ error: 'Shopify Storefront token must be 10–256 characters with no spaces.' });
        return;
      }
      next.shopifyStorefrontToken = cleanShopify;
    }

    next.updatedAt = new Date().toISOString();
    store.savePaymentSecrets(next);
    auditLog.recordEvent({
      category: 'security',
      severity: 'info',
      actor: 'admin',
      action: 'payment_secrets.sealed',
      detail: 'Payment gateway secrets re-sealed with ML-KEM-768 + AES-256-GCM (decrypt-on-transaction-only).',
    });
    res.json(store.getPaymentSecretsStatus());
  });

  // Full CMS state bootstrap (authenticated)
  app.get('/api/cms/state', requireAuth(), (_req, res) => {
    res.json(store.getState());
  });

  app.post('/api/analytics/reset', requireAuth(), (_req, res) => {
    const nextState = store.resetAnalytics();
    auditLog.recordEvent({
      category: 'system',
      severity: 'info',
      actor: 'admin',
      action: 'analytics.reset',
      detail: 'Reset Static Delivery Analytics counters to zero',
    });
    res.json({ ok: true, state: nextState });
  });

  const makeRevisionId = () => `rev-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const cloneBlocksSafe = <T,>(blocks: T): T => {
    try {
      return JSON.parse(JSON.stringify(blocks));
    } catch {
      return blocks;
    }
  };
  let staticBuildQueue: Promise<unknown> = Promise.resolve();
  const rebuildStaticSiteSafe = (stateSnapshot: CmsStateBundle, reason: string) => {
    const targetDir = store.dirs.publicBuild;
    const targetVaultVersion = store.vaultVersion;
    const run = async () => {
      try {
        const built = await buildStaticSiteZip(stateSnapshot, targetDir, targetVaultVersion);
        return {
          ok: true as const,
          files: built.files,
          zipBuffer: built.zipBuffer,
          summary: built.summary,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[Verselio] Static site rebuild failed (${reason}):`, err);
        auditLog.recordEvent({
          category: 'system',
          severity: 'error',
          actor: 'exporter',
          action: 'static_build.failed',
          detail: `${reason}: ${msg}`,
        });
        return { ok: false as const, error: msg };
      }
    };
    const next = staticBuildQueue.then(run, run);
    staticBuildQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  };

  // POSTS CRUD + Revisions + Alias tracking
  app.post('/api/posts', requireAuth('manage_posts'), async (req, res) => {
    const input = req.body as Partial<PostEntry> & { revisionNote?: string };
    const now = new Date().toISOString();
    const title = (input.title || '').trim();
    if (!title) {
      res.status(400).json({ error: 'Post title is required' });
      return;
    }
    const baseSlug = slugify(input.slug || title);
    const existingPostSlugs = new Set(store.getState().posts.map((p) => p.slug));
    let slug = baseSlug;
    let suffix = 2;
    while (existingPostSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    // Scheduled status is suppressed for Posts — normalize to draft
    const normalizedStatus = input.status === 'scheduled' ? 'draft' : (input.status || 'draft');
    const id = input.id || `post-${Date.now()}`;
    const postBlocks = Array.isArray(input.blocks) ? input.blocks : [];
    const post: PostEntry = {
      id,
      type: 'post',
      title,
      slug,
      monthFolder: input.monthFolder || now.slice(0, 7),
      status: normalizedStatus,
      hidden: Boolean(input.hidden),
      excerpt: input.excerpt || '',
      editorMode: input.editorMode || 'blocks',
      contentMarkdown: input.contentMarkdown || '',
      contentHtml: input.contentHtml || '',
      blocks: postBlocks,
      heroImage: input.heroImage || '',
      heroParallax: input.heroParallax,
      categoryIds: input.categoryIds || [],
      tags: input.tags || [],
      showTagsAtEnd: input.showTagsAtEnd,
      showPostNavigation: input.showPostNavigation,
      captcha: input.captcha,
      authorId: input.authorId || store.getState().authors[0]?.id || 'auth-claire',
      blueprintId: input.blueprintId || 'bp-editorial',
      customFields: input.customFields || {},
      customFile: input.customFile,
      featured: Boolean(input.featured),
      order: typeof input.order === 'number' ? input.order : 0,
      paywall: input.paywall || { enabled: false, price: 9, currency: 'USD', previewExcerpt: '', paypalReceiver: '' },
      seo: input.seo || { metaTitle: title, metaDescription: '', canonicalUrl: '', noIndex: false, ogImage: '', focusKeyword: '' },
      workflow: input.workflow || { preCommitRewriteRule: 'none', revalidateOnPublish: true, notifyWebhookUrl: '' },
      revisions: [
        {
          id: makeRevisionId(),
          revNumber: 1,
          createdAt: now,
          authorId: input.authorId || 'auth-claire',
          note: input.revisionNote || 'Initial save',
          title,
          slug,
          status: normalizedStatus,
          editorMode: input.editorMode || 'blocks',
          contentMarkdown: input.contentMarkdown || '',
          contentHtml: input.contentHtml || '',
          blocks: cloneBlocksSafe(postBlocks),
        },
      ],
      revisionCounter: 1,
      createdAt: now,
      updatedAt: now,
      views: 0,
    };

    const nextState = store.updateState((s) => {
      s.posts.unshift(post);
      s.posts.forEach((p, idx) => {
        p.order = idx;
      });
      store.syncPollBlocksIntoLedger(s, post.blocks);
    }, true);
    const buildInfo = await rebuildStaticSiteSafe(nextState, `post.create:${post.slug}`);
    res.json({ post, state: nextState, buildInfo });
  });

  app.put('/api/posts/reorder', requireAuth('manage_posts'), async (req, res) => {
    const { orderList } = req.body as { orderList: Array<{ id: string; order: number }> };
    if (!Array.isArray(orderList)) {
      res.status(400).json({ error: 'orderList array is required' });
      return;
    }
    const orderMap = new Map(orderList.map((item, idx) => [item.id, typeof item.order === 'number' ? item.order : idx]));
    const nextState = store.updateState((s) => {
      s.posts.forEach((post, fallbackIdx) => {
        const nextOrder = orderMap.get(post.id);
        post.order = nextOrder !== undefined ? nextOrder : fallbackIdx + orderList.length;
      });
      s.posts.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      s.posts.forEach((post, idx) => {
        post.order = idx;
      });
    });
    const buildInfo = await rebuildStaticSiteSafe(nextState, 'post.reorder');
    res.json({ state: nextState, buildInfo });
  });

  app.put('/api/posts/:id', requireAuth('manage_posts'), async (req, res) => {
    const id = req.params.id;
    const patch = req.body as Partial<PostEntry> & { revisionNote?: string };
    const now = new Date().toISOString();

    let updatedPost: PostEntry | null = null;
    const nextState = store.updateState((s) => {
      const idx = s.posts.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const prev = s.posts[idx];
      const baseSlug = slugify(patch.slug || patch.title || prev.slug);
      const otherSlugs = new Set(s.posts.filter((p) => p.id !== id).map((p) => p.slug));
      let nextSlug = baseSlug;
      let suffix = 2;
      while (otherSlugs.has(nextSlug)) {
        nextSlug = `${baseSlug}-${suffix++}`;
      }

      // Record URL alias automatically if slug changed
      if (nextSlug !== prev.slug) {
        const fromPath = `/posts/${prev.slug}`;
        const toPath = `/posts/${nextSlug}`;
        if (!s.aliases.some((a) => a.fromPath === fromPath)) {
          s.aliases.unshift({
            id: `alias-${Date.now()}`,
            fromPath,
            toPath,
            entryId: prev.id,
            entryType: 'post',
            createdAt: now,
          });
        }
      }

      // Scheduled status is suppressed for Posts — normalize to draft
      const rawStatus = patch.status ?? prev.status;
      const normalizedStatus = rawStatus === 'scheduled' ? 'draft' : rawStatus;

      const nextRevNum = Math.max(prev.revisionCounter || 0, prev.revisions.length) + 1;
      const nextBlocks = patch.blocks ?? prev.blocks;
      const newRevision = {
        id: makeRevisionId(),
        revNumber: nextRevNum,
        createdAt: now,
        authorId: patch.authorId || prev.authorId,
        note: patch.revisionNote || `Revision #${nextRevNum}`,
        title: patch.title ?? prev.title,
        slug: nextSlug,
        status: normalizedStatus,
        editorMode: patch.editorMode ?? prev.editorMode,
        contentMarkdown: patch.contentMarkdown ?? prev.contentMarkdown,
        contentHtml: patch.contentHtml ?? prev.contentHtml,
        blocks: cloneBlocksSafe(nextBlocks),
      };

      const {
        revisionNote: _ignoreNote,
        revisions: _ignoreRevs,
        revisionCounter: _ignoreCounter,
        scheduledAt: _ignoreSched,
        ...cleanPatch
      } = patch;
      updatedPost = {
        ...prev,
        ...cleanPatch,
        status: normalizedStatus,
        scheduledAt: undefined,
        slug: nextSlug,
        revisions: [newRevision, ...prev.revisions],
        revisionCounter: nextRevNum,
        updatedAt: now,
      };
      s.posts[idx] = updatedPost;
      store.syncPollBlocksIntoLedger(s, updatedPost.blocks);
    }, true);

    if (!updatedPost) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    const buildInfo = await rebuildStaticSiteSafe(nextState, `post.update:${(updatedPost as PostEntry).slug}`);
    res.json({ post: updatedPost, state: nextState, buildInfo });
  });

  app.delete('/api/posts/:id', requireAuth('manage_posts'), async (req, res) => {
    const id = req.params.id;
    const nextState = store.updateState((s) => {
      s.posts = s.posts.filter((p) => p.id !== id);
    }, true);
    const buildInfo = await rebuildStaticSiteSafe(nextState, `post.delete:${id}`);
    res.json({ state: nextState, buildInfo });
  });

  // Public & Preview Post Card Unique Star Vote (1 unique vote per user, updatable)
  app.post('/api/posts/:id/vote', (req, res) => {
    if (!publicLimiter.allow(`vote:${getClientIp(req)}`, 60, 60_000)) {
      res.status(429).json({ error: 'Rate limit exceeded. Please try again shortly.' });
      return;
    }
    const postId = String(req.params.id || '').trim();
    const rawRating = Number(req.body?.rating);
    const voterId = sanitizeVoterId(String(req.body?.voterId || ''));
    if (!postId || !Number.isFinite(rawRating) || rawRating < 1 || rawRating > 5) {
      res.status(400).json({ error: 'Valid post id and rating (1-5) are required.' });
      return;
    }

    let result: { ratingAvg: number; ratingCount: number; userVote: number; starVotes: Record<string, number> } | null = null;
    const nextState = store.updateState((s) => {
      const idx = s.posts.findIndex((p) => p.id === postId);
      if (idx === -1) return;
      const post = s.posts[idx];
      result = applyUniqueStarVote(post, voterId, Math.round(rawRating));
      s.posts[idx] = {
        ...post,
        ratingAvg: result.ratingAvg,
        ratingCount: result.ratingCount,
        starVotes: result.starVotes,
      };
    });

    if (!result) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    void rebuildStaticSiteSafe(nextState, 'post.rate');
    const resolved = result as { ratingAvg: number; ratingCount: number; userVote: number };
    res.json({
      ok: true,
      postId,
      ratingAvg: resolved.ratingAvg,
      ratingCount: resolved.ratingCount,
      userVote: resolved.userVote,
    });
  });

  // Public & Preview Post Card Optional Unique Heart Like (1 unique like toggle per user)
  app.post('/api/posts/:id/like', (req, res) => {
    if (!publicLimiter.allow(`like:${getClientIp(req)}`, 60, 60_000)) {
      res.status(429).json({ error: 'Rate limit exceeded. Please try again shortly.' });
      return;
    }
    const postId = String(req.params.id || '').trim();
    const voterId = sanitizeVoterId(String(req.body?.voterId || ''));
    if (!postId) {
      res.status(400).json({ error: 'Valid post id is required.' });
      return;
    }

    let result: { likesCount: number; liked: boolean; likeVoters: string[] } | null = null;
    const nextState = store.updateState((s) => {
      const idx = s.posts.findIndex((p) => p.id === postId);
      if (idx === -1) return;
      const post = s.posts[idx];
      result = toggleUniqueHeartLike(post, voterId);
      s.posts[idx] = {
        ...post,
        likesCount: result.likesCount,
        likeVoters: result.likeVoters,
      };
    });

    if (!result) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    void rebuildStaticSiteSafe(nextState, 'post.like');
    const resolved = result as { likesCount: number; liked: boolean };
    res.json({
      ok: true,
      postId,
      likesCount: resolved.likesCount,
      liked: resolved.liked,
    });
  });

  // Bulk or single revision management
  app.put('/api/posts/:id/revisions', requireAuth('manage_posts'), (req, res) => {
    const id = req.params.id;
    const { revisions } = req.body as { revisions: PostEntry['revisions'] };
    const nextState = store.updateState((s) => {
      const post = s.posts.find((p) => p.id === id);
      if (post && Array.isArray(revisions)) {
        post.revisions = revisions;
      }
    });
    res.json({ state: nextState });
  });

  // PAGES CRUD + Tree Reorder + Alias tracking + Revisions
  app.post('/api/pages', requireAuth('manage_pages'), async (req, res) => {
    const input = req.body as Partial<PageEntry> & { revisionNote?: string };
    const now = new Date().toISOString();
    const title = (input.title || '').trim();
    if (!title) {
      res.status(400).json({ error: 'Page title is required' });
      return;
    }
    const baseSlug = input.is404 ? '404' : slugify(input.slug || title);
    const existingPageSlugs = new Set(store.getState().pages.map((p) => p.slug));
    let slug = baseSlug;
    let suffix = 2;
    while (!input.is404 && existingPageSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    const page: PageEntry = {
      id: input.id || `page-${Date.now()}`,
      type: 'page',
      title,
      slug,
      monthFolder: input.monthFolder || now.slice(0, 7),
      status: input.status || 'published',
      hidden: Boolean(input.hidden),
      scheduledAt: input.scheduledAt,
      excerpt: input.excerpt || '',
      editorMode: input.editorMode || 'blocks',
      contentMarkdown: input.contentMarkdown || '',
      contentHtml: input.contentHtml || '',
      blocks: input.blocks || [],
      heroImage: input.heroImage || '',
      heroParallax: input.heroParallax,
      categoryIds: input.categoryIds || [],
      tags: input.tags || [],
      showTagsAtEnd: input.showTagsAtEnd,
      captcha: input.captcha,
      authorId: input.authorId || store.getState().authors[0]?.id || 'auth-claire',
      blueprintId: input.blueprintId || 'bp-standard-page',
      customFields: input.customFields || {},
      seo: input.seo || { metaTitle: title, metaDescription: '', canonicalUrl: '', noIndex: false, ogImage: '', focusKeyword: '' },
      workflow: input.workflow || { preCommitRewriteRule: 'none', revalidateOnPublish: true, notifyWebhookUrl: '' },
      revisions: [
        {
          id: makeRevisionId(),
          revNumber: 1,
          createdAt: now,
          authorId: input.authorId || store.getState().authors[0]?.id || 'auth-claire',
          note: input.revisionNote || 'Initial save',
          title,
          slug,
          status: input.status || 'published',
          editorMode: input.editorMode || 'blocks',
          contentMarkdown: input.contentMarkdown || '',
          contentHtml: input.contentHtml || '',
          blocks: cloneBlocksSafe(input.blocks || []),
        },
      ],
      revisionCounter: 1,
      parentId: input.parentId ?? null,
      order: input.order ?? store.getState().pages.length,
      template: input.template || 'default',
      is404: Boolean(input.is404),
      createdAt: now,
      updatedAt: now,
      views: 0,
    };

    const nextState = store.updateState((s) => {
      s.pages.push(page);
      store.syncPollBlocksIntoLedger(s, page.blocks);
    }, true);
    const buildInfo = await rebuildStaticSiteSafe(nextState, `page.create:${page.slug}`);
    res.json({ page, state: nextState, buildInfo });
  });

  app.put('/api/pages/reorder', requireAuth('manage_pages'), async (req, res) => {
    const { orderList } = req.body as { orderList: Array<{ id: string; parentId: string | null; order: number }> };
    const nextState = store.updateState((s) => {
      for (const item of orderList || []) {
        const page = s.pages.find((p) => p.id === item.id);
        if (page) {
          page.parentId = item.parentId;
          page.order = item.order;
        }
      }
      s.pages.sort((a, b) => a.order - b.order);
    });
    const buildInfo = await rebuildStaticSiteSafe(nextState, 'page.reorder');
    res.json({ state: nextState, buildInfo });
  });

  app.put('/api/structure/save', requireAuth('manage_pages'), async (req, res) => {
    const body = req.body as {
      menus?: MenuCollection[];
      pages?: Array<{
        id: string;
        parentId?: string | null;
        order?: number;
        blocks?: PageEntry['blocks'];
      }>;
    };

    const now = new Date().toISOString();
    const nextState = store.updateState((s) => {
      if (Array.isArray(body?.menus)) {
        s.menus = body.menus;
      }
      if (Array.isArray(body?.pages)) {
        for (const patch of body.pages) {
          if (!patch || typeof patch.id !== 'string') continue;
          const existing = s.pages.find((p) => p.id === patch.id);
          if (!existing) continue;
          if (patch.parentId !== undefined && !existing.is404 && patch.parentId !== existing.id) {
            existing.parentId = patch.parentId;
          }
          if (typeof patch.order === 'number' && Number.isFinite(patch.order)) {
            existing.order = patch.order;
          }
          if (Array.isArray(patch.blocks)) {
            const changed = JSON.stringify(existing.blocks) !== JSON.stringify(patch.blocks);
            if (changed) {
              existing.blocks = cloneBlocksSafe(patch.blocks);
              if (existing.blocks.length > 0 && existing.editorMode !== 'blocks') {
                existing.editorMode = 'blocks';
              }
              existing.updatedAt = now;
              existing.revisionCounter = (existing.revisionCounter || existing.revisions.length) + 1;
              existing.revisions.unshift({
                id: makeRevisionId(),
                revNumber: existing.revisionCounter,
                createdAt: now,
                authorId: existing.authorId || 'author-1',
                note: 'Updated via Structure Studio (block moved / layout restructured)',
                title: existing.title,
                slug: existing.slug,
                status: existing.status,
                editorMode: existing.editorMode,
                contentMarkdown: existing.contentMarkdown,
                contentHtml: existing.contentHtml,
                blocks: cloneBlocksSafe(patch.blocks),
              });
              if (existing.revisions.length > 30) {
                existing.revisions.length = 30;
              }
            }
          }
        }
        s.pages.sort((a, b) => a.order - b.order);
      }
    }, true);

    auditLog.recordEvent({
      category: 'content',
      severity: 'info',
      actor: 'admin',
      action: 'structure.save',
      detail: `Saved site hierarchy (${nextState.menus.length} menu(s), ${nextState.pages.length} page(s)) and rebuilt static CMS`,
    });

    const buildInfo = await rebuildStaticSiteSafe(nextState, 'structure.save');
    res.json({ ok: true, state: nextState, buildInfo });
  });

  app.put('/api/pages/:id/revisions', requireAuth('manage_pages'), (req, res) => {
    const id = req.params.id;
    const { revisions } = req.body as { revisions: PageEntry['revisions'] };
    const nextState = store.updateState((s) => {
      const page = s.pages.find((p) => p.id === id);
      if (page && Array.isArray(revisions)) {
        page.revisions = revisions;
      }
    });
    res.json({ state: nextState });
  });

  app.put('/api/pages/:id', requireAuth('manage_pages'), async (req, res) => {
    const id = req.params.id;
    const patch = req.body as Partial<PageEntry> & { revisionNote?: string };
    const now = new Date().toISOString();

    let updated: PageEntry | null = null;
    const nextState = store.updateState((s) => {
      const idx = s.pages.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const prev = s.pages[idx];
      let nextSlug = prev.is404 ? '404' : slugify(patch.slug || patch.title || prev.slug);
      if (!prev.is404) {
        const otherSlugs = new Set(s.pages.filter((p) => p.id !== id).map((p) => p.slug));
        const base = nextSlug;
        let suffix = 2;
        while (otherSlugs.has(nextSlug)) {
          nextSlug = `${base}-${suffix++}`;
        }
      }

      if (nextSlug !== prev.slug && !prev.is404) {
        const fromPath = `/${prev.slug}`;
        const toPath = `/${nextSlug}`;
        if (!s.aliases.some((a) => a.fromPath === fromPath)) {
          s.aliases.unshift({
            id: `alias-${Date.now()}`,
            fromPath,
            toPath,
            entryId: prev.id,
            entryType: 'page',
            createdAt: now,
          });
        }
      }

      const nextRevNum = Math.max(prev.revisionCounter || 0, prev.revisions.length) + 1;
      const nextBlocks = patch.blocks ?? prev.blocks;
      const { revisionNote: _ignoreNote, revisions: _ignoreRevs, revisionCounter: _ignoreCounter, ...cleanPatch } = patch;
      updated = {
        ...prev,
        ...cleanPatch,
        slug: nextSlug,
        revisionCounter: nextRevNum,
        revisions: [
          {
            id: makeRevisionId(),
            revNumber: nextRevNum,
            createdAt: now,
            authorId: patch.authorId || prev.authorId,
            note: patch.revisionNote || `Page revision #${nextRevNum}`,
            title: patch.title ?? prev.title,
            slug: nextSlug,
            status: patch.status ?? prev.status,
            editorMode: patch.editorMode ?? prev.editorMode,
            contentMarkdown: patch.contentMarkdown ?? prev.contentMarkdown,
            contentHtml: patch.contentHtml ?? prev.contentHtml,
            blocks: cloneBlocksSafe(nextBlocks),
          },
          ...prev.revisions,
        ],
        updatedAt: now,
      };
      s.pages[idx] = updated;
      store.syncPollBlocksIntoLedger(s, updated.blocks);
    }, true);

    if (!updated) {
      res.status(404).json({ error: 'Page not found' });
      return;
    }
    const buildInfo = await rebuildStaticSiteSafe(nextState, `page.update:${(updated as PageEntry).slug}`);
    res.json({ page: updated, state: nextState, buildInfo });
  });

  app.delete('/api/pages/:id', requireAuth('manage_pages'), async (req, res) => {
    const id = req.params.id;
    const nextState = store.updateState((s) => {
      s.pages = s.pages.filter((p) => p.id !== id || p.is404);
    }, true);
    const buildInfo = await rebuildStaticSiteSafe(nextState, `page.delete:${id}`);
    res.json({ state: nextState, buildInfo });
  });

  // MEDIA Upload + Bulk Edit + Delete
  app.post('/api/media/upload', requireAuth('manage_media'), (req, res) => {
    const { filename, base64Data, title, kind, mimeType, category, tags, alt, caption } = req.body ?? {};
    if (!filename || !base64Data) {
      res.status(400).json({ error: 'filename and base64Data required' });
      return;
    }
    let saved: { url: string; sizeBytes: number };
    try {
      saved = store.saveUploadedMedia(String(filename), String(base64Data));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid file upload' });
      return;
    }
    const lowerName = String(filename).toLowerCase();
    let detectedKind = kind || 'image';
    if (lowerName.endsWith('.lottie')) {
      detectedKind = 'lottie';
    } else if (lowerName.endsWith('.json')) {
      try {
        const raw = String(base64Data);
        const stripped = raw.includes(',') ? raw.split(',')[1] : raw;
        const parsed = JSON.parse(Buffer.from(stripped, 'base64').toString('utf8'));
        if (isValidLottieJsonObject(parsed)) {
          detectedKind = 'lottie';
        }
      } catch {
        // leave requested kind
      }
    }
    const item: MediaItem = {
      id: `med-${Date.now()}`,
      title: String(title || filename),
      filename: String(filename),
      url: saved.url,
      kind: detectedKind,
      mimeType: String(
        mimeType ||
          (detectedKind === 'lottie'
            ? lowerName.endsWith('.lottie')
              ? 'application/octet-stream'
              : 'application/json'
            : 'application/octet-stream')
      ),
      sizeBytes: saved.sizeBytes,
      compressedBytes: Math.round(saved.sizeBytes * 0.72),
      category: String(category || (detectedKind === 'lottie' ? 'Animations' : 'Uploads')),
      tags: Array.isArray(tags) ? tags : detectedKind === 'lottie' ? ['lottie'] : [],
      alt: String(alt || title || filename),
      caption: String(caption || ''),
      uploadedAt: new Date().toISOString(),
    };
    const nextState = store.updateState((s) => {
      s.media.unshift(item);
    });
    res.json({ item, state: nextState });
  });

  // Async Media Import + Auto-Conversion (JPG/PNG -> WebP, Video -> Animated AVIF) with live job progress
  app.post('/api/media/import-convert', requireAuth('manage_media'), (req, res) => {
    const {
      filename,
      base64Data,
      title,
      kind,
      mimeType,
      category,
      tags,
      alt,
      caption,
      conversionOptions,
    } = (req.body ?? {}) as {
      filename?: string;
      base64Data?: string;
      title?: string;
      kind?: MediaItem['kind'];
      mimeType?: string;
      category?: string;
      tags?: string[];
      alt?: string;
      caption?: string;
      conversionOptions?: Partial<MediaConversionOptions>;
    };

    if (!filename || !base64Data) {
      res.status(400).json({ error: 'filename and base64Data required' });
      return;
    }

    const cleanName = path.basename(String(filename)).trim() || 'upload.bin';
    const rawStr = String(base64Data);
    const stripped = rawStr.includes(',') ? rawStr.split(',')[1] : rawStr;
    const rawBuf = Buffer.from(stripped, 'base64');
    if (rawBuf.length === 0) {
      res.status(400).json({ error: 'Uploaded file is empty.' });
      return;
    }
    if (rawBuf.length > 24 * 1024 * 1024) {
      res.status(413).json({ error: 'Uploaded file exceeds maximum allowed size (24 MB).' });
      return;
    }

    const normalizedOpts = normalizeConversionOptions(conversionOptions);
    const safeMime = String(mimeType || 'application/octet-stream');
    const plan = predictMediaConversion(cleanName, safeMime, normalizedOpts);

    const job = mediaImportJobs.createJob({
      filename: cleanName,
      outputFilename: plan.outputFilename,
      targetFormat: plan.targetFormat,
      originalBytes: rawBuf.length,
    });

    res.status(202).json({ job });

    // Execute conversion asynchronously so client polls live progress via GET /api/media/import-jobs/:jobId
    void (async () => {
      try {
        mediaImportJobs.updateJob(job.jobId, {
          status: 'converting',
          percent: 8,
          stage:
            plan.targetFormat === 'webp'
              ? 'Preparing picture for WebP conversion…'
              : plan.targetFormat === 'avif'
                ? 'Preparing video for AVIF conversion…'
                : 'Validating media file…',
        });

        const converted = await convertUploadedMediaBuffer({
          filename: cleanName,
          mimeType: safeMime,
          buffer: rawBuf,
          options: normalizedOpts,
          onProgress: (pct, stage) => {
            mediaImportJobs.updateJob(job.jobId, {
              status: 'converting',
              percent: Math.max(8, Math.min(95, pct)),
              stage,
            });
          },
        });

        mediaImportJobs.updateJob(job.jobId, {
          status: 'saving',
          percent: 96,
          stage:
            converted.fallbackReason === 'ffmpeg-not-installed'
              ? 'FFmpeg not installed — saving original file to vault…'
              : 'Saving converted asset to encrypted vault…',
          outputFilename: converted.outputFilename,
          targetFormat: converted.targetFormat,
          fallbackReason: converted.fallbackReason,
          convertedBytes: converted.convertedBytes,
        });

        const saved = store.saveUploadedMediaBuffer(converted.outputFilename, converted.buffer, 24 * 1024 * 1024);

        const lowerOut = converted.outputFilename.toLowerCase();
        let detectedKind: MediaItem['kind'] = kind || 'image';
        if (converted.targetFormat === 'webp') {
          detectedKind = 'image';
        } else if (converted.targetFormat === 'avif') {
          detectedKind = 'animated';
        } else if (/\.(mp4|webm|mov|m4v|ogv|mkv|avi)$/.test(lowerOut) || converted.mimeType.startsWith('video/')) {
          detectedKind = 'video';
        } else if (/\.(jpe?g|png|webp)$/.test(lowerOut)) {
          detectedKind = 'image';
        } else if (lowerOut.endsWith('.lottie')) {
          detectedKind = 'lottie';
        } else if (lowerOut.endsWith('.json')) {
          try {
            const parsed = JSON.parse(converted.buffer.toString('utf8'));
            if (isValidLottieJsonObject(parsed)) {
              detectedKind = 'lottie';
            }
          } catch {
            // keep existing kind
          }
        }

        const baseTags = Array.isArray(tags)
          ? tags.map((t) => String(t).trim()).filter(Boolean)
          : [];
        const formatTags =
          converted.targetFormat === 'webp'
            ? ['webp']
            : converted.targetFormat === 'avif'
              ? ['avif', 'video', 'animated']
              : detectedKind === 'video'
                ? ['video']
                : detectedKind === 'lottie'
                  ? ['lottie']
                  : [];
        const mergedTags = Array.from(new Set([...baseTags, ...formatTags]));

        const cleanTitle =
          String(title || '').trim() ||
          converted.outputFilename.replace(/\.[^.]+$/, '');

        const item: MediaItem = {
          id: `med-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          title: cleanTitle,
          filename: converted.outputFilename,
          url: saved.url,
          kind: detectedKind,
          mimeType: converted.mimeType,
          sizeBytes: converted.originalBytes,
          compressedBytes: converted.convertedBytes,
          originalSizeBytes:
            converted.targetFormat !== 'original' ? converted.originalBytes : undefined,
          convertedFrom: converted.convertedFrom,
          convertedTo:
            converted.targetFormat === 'webp' || converted.targetFormat === 'avif'
              ? converted.targetFormat
              : undefined,
          category: String(
            category ||
              (detectedKind === 'lottie'
                ? 'Animations'
                : converted.targetFormat === 'avif' || detectedKind === 'video'
                  ? 'Videos'
                  : 'Uploads')
          ),
          tags: mergedTags,
          alt: String(alt || cleanTitle || converted.outputFilename),
          caption: String(
            caption ||
              (converted.targetFormat === 'avif'
                ? 'Converted to animated AVIF'
                : converted.targetFormat === 'webp'
                  ? 'Converted to WebP'
                  : '')
          ),
          uploadedAt: new Date().toISOString(),
        };

        const nextState = store.updateState((s) => {
          s.media.unshift(item);
        });

        mediaImportJobs.updateJob(job.jobId, {
          status: 'done',
          percent: 100,
          stage:
            converted.targetFormat === 'webp'
              ? 'Converted to WebP & saved'
              : converted.targetFormat === 'avif'
                ? 'Converted to AVIF & saved'
                : converted.fallbackReason === 'ffmpeg-not-installed'
                  ? 'Imported in original format (FFmpeg not installed)'
                  : 'Saved to Media Library',
          outputFilename: converted.outputFilename,
          targetFormat: converted.targetFormat,
          fallbackReason: converted.fallbackReason,
          convertedBytes: converted.convertedBytes,
          item,
          state: nextState,
        });
      } catch (err) {
        mediaImportJobs.updateJob(job.jobId, {
          status: 'error',
          percent: 100,
          stage: 'Conversion failed',
          error: err instanceof Error ? err.message : 'Media conversion failed',
        });
      }
    })();
  });

  app.get('/api/media/import-jobs/:jobId', requireAuth('manage_media'), (req, res) => {
    const job = mediaImportJobs.getJob(String(req.params.jobId || ''));
    if (!job) {
      res.status(404).json({ error: 'Conversion job not found' });
      return;
    }
    res.json({ job });
  });

  app.put('/api/media/bulk', requireAuth('manage_media'), (req, res) => {
    const { ids, category, addTags, altPrefix, deleteItems } = req.body as {
      ids: string[];
      category?: string;
      addTags?: string[];
      altPrefix?: string;
      deleteItems?: boolean;
    };
    const idSet = new Set(ids || []);
    const nextState = store.updateState((s) => {
      if (deleteItems) {
        s.media = s.media.filter((m) => !idSet.has(m.id));
        s.galleries = (s.galleries || []).map((g) => ({
          ...g,
          mediaIds: g.mediaIds.filter((mid) => !idSet.has(mid)),
        }));
        return;
      }
      s.media = s.media.map((m) => {
        if (!idSet.has(m.id)) return m;
        return {
          ...m,
          category: category ? category : m.category,
          tags: addTags && addTags.length > 0 ? Array.from(new Set([...m.tags, ...addTags])) : m.tags,
          alt: altPrefix ? `${altPrefix} ${m.title}`.trim() : m.alt,
        };
      });
    });
    void rebuildStaticSiteSafe(nextState, 'media.bulk');
    res.json({ state: nextState });
  });

  app.put('/api/media/:id/effects', requireAuth('manage_media'), (req, res) => {
    const id = req.params.id;
    const effects = req.body;
    let found = false;
    const nextState = store.updateState((s) => {
      s.media = s.media.map((m) => {
        if (m.id !== id) return m;
        found = true;
        return { ...m, effects };
      });
    });
    if (!found) {
      res.status(404).json({ error: 'Media item not found' });
      return;
    }
    void rebuildStaticSiteSafe(nextState, 'media.effects');
    res.json({ state: nextState });
  });

  // Generic section updates with RBAC
  app.put('/api/collections/:collection', requireAuth(), async (req, res) => {
    const collection = req.params.collection;
    const payload = req.body;
    const permissionMap: Record<string, PermissionKey> = {
      galleries: 'manage_media',
      categories: 'manage_taxonomies',
      tags: 'manage_taxonomies',
      blueprints: 'manage_taxonomies',
      authors: 'manage_users',
      menus: 'manage_pages',
      globals: 'manage_settings',
      fonts: 'manage_themes',
      products: 'manage_store',
      coupons: 'manage_store',
      paymentGateways: 'manage_store',
      orders: 'manage_store',
      themes: 'manage_themes',
      postCardTemplates: 'manage_themes',
      animations: 'manage_themes',
      plugins: 'manage_plugins',
      groups: 'manage_users',
      users: 'manage_users',
      siteSettings: 'manage_settings',
      cmsSettings: 'manage_settings',
      securitySettings: 'manage_settings',
      aliases: 'manage_pages',
    };

    const reqPerm = permissionMap[collection];
    if (!reqPerm) {
      res.status(400).json({ error: 'Unknown collection' });
      return;
    }

    const session = (req as Request & { session?: ActiveSession }).session;
    const group = store.getState().groups.find((g) => g.id === session?.groupId);
    if (!group || !group.permissions[reqPerm]) {
      res.status(403).json({ error: `Permission denied: ${reqPerm}` });
      return;
    }

    if (collection === 'paymentGateways' && payload?.shopify?.storeDomain) {
      const rawDomain = String(payload.shopify.storeDomain).trim();
      if (rawDomain && !sanitizeShopifyDomain(rawDomain)) {
        res.status(400).json({ error: 'Shopify store domain must be a valid public HTTPS domain (e.g. your-store.myshopify.com).' });
        return;
      }
    }

    const nextState = store.updateState((s) => {
      switch (collection) {
        case 'galleries': s.galleries = Array.isArray(payload) ? (payload as GalleryCollection[]) : s.galleries; break;
        case 'categories': s.categories = payload as CategoryItem[]; break;
        case 'tags': s.tags = payload as TagItem[]; break;
        case 'blueprints': s.blueprints = payload as Blueprint[]; break;
        case 'authors': s.authors = payload as AuthorItem[]; break;
        case 'menus': s.menus = payload as MenuCollection[]; break;
        case 'globals': s.globals = payload; break;
        case 'fonts': s.fonts = payload; break;
        case 'products': s.products = payload as StoreProduct[]; break;
        case 'coupons': s.coupons = payload as StoreCoupon[]; break;
        case 'paymentGateways': s.paymentGateways = payload; break;
        case 'orders': s.orders = payload; break;
        case 'themes': s.themes = payload as ThemeConfig[]; break;
        case 'postCardTemplates': s.postCardTemplates = Array.isArray(payload) ? (payload as PostCardTemplate[]) : (s.postCardTemplates ?? []); break;
        case 'animations': s.animations = payload as AnimationProject[]; break;
        case 'plugins': s.plugins = payload as PluginItem[]; break;
        case 'groups': s.groups = payload as UserGroup[]; break;
        case 'users': s.users = payload as UserAccount[]; break;
        case 'siteSettings': s.siteSettings = payload; break;
        case 'cmsSettings': s.cmsSettings = payload; break;
        case 'securitySettings': s.securitySettings = { ...s.securitySettings, ...payload, keyFingerprint: store.getKeyFingerprint() }; break;
        case 'aliases': s.aliases = payload; break;
      }
    });

    const previewAffectingCollections = new Set([
      'themes',
      'plugins',
      'galleries',
      'categories',
      'tags',
      'authors',
      'animations',
      'postCardTemplates',
      'products',
      'coupons',
      'paymentGateways',
      'menus',
      'globals',
      'fonts',
      'siteSettings',
      'cmsSettings',
    ]);
    if (previewAffectingCollections.has(collection)) {
      await rebuildStaticSiteSafe(nextState, `collection.update:${collection}`);
    }

    res.json({ state: nextState });
  });

  // Post-Quantum Key Rotation
  app.post('/api/security/rotate-pq-keys', requireAuth('manage_settings'), (_req, res) => {
    const fingerprint = store.rotatePqKeyPair();
    res.json({ fingerprint, state: store.getState() });
  });

  // Backups: create, restore, download
  app.post('/api/backups', requireAuth('manage_backups'), (_req, res) => {
    const record = store.createBackup('manual');
    res.json({ backup: record, state: store.getState() });
  });

  app.post('/api/backups/:id/restore', requireAuth('manage_backups'), async (req, res) => {
    try {
      const state = store.restoreBackup(req.params.id);
      await rebuildStaticSiteSafe(state, `backup.restore:${req.params.id}`);
      res.json({ state });
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  app.get('/api/backups/:id/download', requireAuth('manage_backups'), (req, res) => {
    try {
      const { filename, buffer } = store.getBackupRawBuffer(req.params.id);
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  // WordPress WXR/XML Importer
  app.post('/api/import/wordpress', requireAuth('manage_posts'), (req, res) => {
    const { xml = '' } = req.body ?? {};
    if (!String(xml).trim()) {
      res.status(400).json({ error: 'WordPress WXR XML content is required' });
      return;
    }
    const defaultAuthorId = store.getState().authors[0]?.id || 'auth-claire';
    const parsed = parseWordPressWxrXml(String(xml), defaultAuthorId);

    const nextState = store.updateState((s) => {
      for (const catName of parsed.newCategories) {
        if (!s.categories.some((c) => c.name.toLowerCase() === catName.toLowerCase())) {
          s.categories.push({
            id: `cat-${Date.now()}-${slugify(catName)}`,
            name: catName,
            slug: slugify(catName),
            description: 'Imported from WordPress',
            parentId: null,
            seoTitle: catName,
            seoDescription: '',
          });
        }
      }
      for (const tagName of parsed.newTags) {
        if (!s.tags.some((t) => t.name.toLowerCase() === tagName.toLowerCase())) {
          s.tags.push({
            id: `tag-${Date.now()}-${slugify(tagName)}`,
            name: tagName,
            slug: slugify(tagName),
            description: 'Imported from WordPress',
            heroImage: '',
            hidden: false,
            seoTitle: tagName,
            seoDescription: '',
          });
        }
      }
      s.posts.unshift(...parsed.importedPosts);
      s.pages.push(...parsed.importedPages);
    }, true);

    void rebuildStaticSiteSafe(nextState, 'wordpress.import');
    res.json({
      importedPostsCount: parsed.importedPosts.length,
      importedPagesCount: parsed.importedPages.length,
      state: nextState,
    });
  });

  // Exports: ZIP (universal webserver static site), EPUB, JSON, HTML, TXT, RSS, Sitemap, Config Preview
  app.get('/api/export/preview-artifacts', requireAuth(), (_req, res) => {
    const state = store.getState();
    res.json({
      rssXml: generateRssXml(state),
      sitemapXml: generateSitemapXml(state),
      serverConfigs: generateWebServerConfigs(state),
    });
  });

  app.post('/api/export/build-static', requireAuth(), async (_req, res) => {
    const state = store.getState();
    const built = await rebuildStaticSiteSafe(state, 'export.build-static');
    if (!built.ok) {
      res.status(500).json({ error: built.error || 'Static site build failed.' });
      return;
    }
    res.json({
      builtFiles: Object.keys(built.files),
      previewUrl: '/site-preview/index.html',
      builtAt: built.summary.builtAt,
      vaultVersion: built.summary.vaultVersion,
      summary: built.summary,
    });
  });

  app.post('/api/export/epub', requireAuth(), async (req, res) => {
    const state = store.getState();
    const rawOptions = (req.body ?? {}) as Partial<EpubExportOptions>;
    const slugBook = slugify(rawOptions.bookTitle || state.siteSettings.siteName || 'verselio-book');
    const epub = await generateEpubBuffer(state, rawOptions, [store.dirs.media]);
    res.setHeader('Content-Type', 'application/epub+zip');
    res.setHeader('Content-Disposition', `attachment; filename="${slugBook}.epub"`);
    res.send(epub);
  });

  app.post('/api/export/json', requireAuth(), (req, res) => {
    const state = store.getState();
    const rawOptions = (req.body && typeof req.body === 'object' ? req.body : {}) as Partial<JsonExportOptions>;
    const { jsonString, filename } = serializeJsonExport(state, rawOptions);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(jsonString);
  });

  app.get('/api/export/:format', requireAuth(), async (req, res) => {
    const state = store.getState();
    const format = req.params.format.toLowerCase();
    const slugSite = slugify(state.siteSettings.siteName);

    if (format === 'zip') {
      const built = await rebuildStaticSiteSafe(state, 'export.zip');
      if (!built.ok) {
        res.status(500).json({ error: built.error || 'Static site ZIP export failed.' });
        return;
      }
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${slugSite}-static-site.zip"`);
      res.send(built.zipBuffer);
      return;
    }
    if (format === 'epub') {
      const epub = await generateEpubBuffer(state, undefined, [store.dirs.media]);
      res.setHeader('Content-Type', 'application/epub+zip');
      res.setHeader('Content-Disposition', `attachment; filename="${slugSite}-archive.epub"`);
      res.send(epub);
      return;
    }
    if (format === 'json') {
      const { jsonString, filename } = serializeJsonExport(state, {
        filename: `${slugSite}-export`,
      });
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(jsonString);
      return;
    }
    if (format === 'html') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${slugSite}-archive.html"`);
      res.send(exportAsSingleHtml(state));
      return;
    }
    if (format === 'txt') {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${slugSite}-export.txt"`);
      res.send(exportAsPlainText(state));
      return;
    }
    if (format === 'rss') {
      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="rss.xml"`);
      res.send(generateRssXml(state));
      return;
    }
    res.status(400).json({ error: 'Unsupported export format' });
  });

  // Interactive Polls — One vote per unique IP (salted SHA-256 hash; ignores untrusted X-Forwarded-For spoofing)
  const getPollVoterIp = (req: Request): string => {
    return getClientIp(req).replace(/^::ffff:/, '');
  };

  app.get('/api/polls/:pollId', (req, res) => {
    const cleanId = String(req.params.pollId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (!cleanId) {
      res.status(400).json({ error: 'Invalid poll identifier' });
      return;
    }
    const status = store.getPollPublicStatus(cleanId, getPollVoterIp(req));
    res.json(status);
  });

  app.post('/api/polls/:pollId/vote', (req, res) => {
    const voterIp = getPollVoterIp(req);
    if (!publicLimiter.allow(`pollvote:${voterIp}`, 40, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
      return;
    }
    const cleanId = String(req.params.pollId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const { optionId, question, options } = req.body ?? {};
    const cleanOpt = String(optionId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (!cleanId || !cleanOpt) {
      res.status(400).json({ error: 'Poll ID and optionId are required' });
      return;
    }
    const result = store.recordPollVote(cleanId, cleanOpt, voterIp, {
      question: typeof question === 'string' ? question : undefined,
      options: Array.isArray(options) ? options : undefined,
    });
    if (result.alreadyVoted) {
      res.status(409).json({
        error: 'This IP address has already voted in this poll.',
        alreadyVoted: true,
        pollId: result.pollId,
        counts: result.counts,
        totalVotes: result.totalVotes,
        updatedAt: result.updatedAt,
      });
      return;
    }
    res.json({
      accepted: true,
      alreadyVoted: false,
      pollId: result.pollId,
      votedOptionId: result.votedOptionId,
      counts: result.counts,
      totalVotes: result.totalVotes,
      updatedAt: result.updatedAt,
    });
  });

  app.post('/api/polls/:pollId/save', requireAuth('manage_posts'), (req, res) => {
    const cleanId = String(req.params.pollId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const { question = '', options = [], resetCounts = false } = req.body ?? {};
    if (!cleanId || !Array.isArray(options) || options.length < 2) {
      res.status(400).json({ error: 'Poll ID and at least 2 options are required' });
      return;
    }
    const saved = store.savePollDefinition(cleanId, String(question), options, Boolean(resetCounts));
    res.json(saved);
  });

  // SSRF-safe public market historical prices proxy (allowlisted CoinGecko / Binance / Yahoo Finance only)
  app.get('/api/market/history', async (req, res) => {
    const symbol = String(req.query.symbol || '').trim();
    const category = String(req.query.category || 'crypto').trim();
    const coingeckoId = String(req.query.coingeckoId || '').trim();
    const mic = String(req.query.mic || '').trim();
    const period = String(req.query.period || '1M').trim().toUpperCase();

    if (!symbol || !/^[A-Za-z0-9.-]{1,16}$/.test(symbol)) {
      res.status(400).json({ ok: false, error: 'Invalid ticker symbol' });
      return;
    }
    const result = await fetchRealMarketHistory({ symbol, category, coingeckoId, mic, period });
    if (!result) {
      res.status(502).json({ ok: false, error: 'Live historical market feed temporarily unavailable' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=180');
    res.json(result);
  });

  // Serve pre-built static HTML5 site preview directly from public-build/ (always synced with latest vaultVersion)
  app.use(
    '/site-preview',
    async (_req, res, next) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
      res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self' https:; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline' https:; script-src 'self' https://cdn.jsdelivr.net; object-src 'none'; base-uri 'self'; form-action 'self' https:; frame-src 'self' https:;"
      );
      const stateSnapshot = store.getState();
      const metaPath = path.join(store.dirs.publicBuild, '.verselio-build-meta.json');
      let metaVersion: number | null = null;
      if (fs.existsSync(metaPath)) {
        try {
          const parsedMeta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { vaultVersion?: number };
          metaVersion = typeof parsedMeta.vaultVersion === 'number' ? parsedMeta.vaultVersion : null;
        } catch {
          metaVersion = null;
        }
      }
      const vaultChangedSinceBuild = metaVersion !== store.vaultVersion;
      const storeVisible = !stateSnapshot.siteSettings.storeHidden;
      const searchVisible = stateSnapshot.siteSettings.searchEnabled !== false;
      const previewFeatures = analyzeExportFeatures(stateSnapshot);
      const stylePath = path.join(store.dirs.publicBuild, 'assets', 'style.css');
      const storePath = path.join(store.dirs.publicBuild, 'store.html');
      const indexPath = path.join(store.dirs.publicBuild, 'index.html');
      const fxPath = path.join(store.dirs.publicBuild, 'assets', 'site-fx.js');
      const threeMissing =
        previewFeatures.hasThreeJsScene &&
        (!fs.existsSync(path.join(store.dirs.publicBuild, 'assets', 'three-scenes.js')) ||
          !fs.existsSync(path.join(store.dirs.publicBuild, 'assets', 'three.module.js')) ||
          !fs.existsSync(path.join(store.dirs.publicBuild, 'assets', 'three.core.js')));
      const audioReaderMissing =
        previewFeatures.hasAudioReader &&
        (!fs.existsSync(path.join(store.dirs.publicBuild, 'assets', 'audio-readers.js')) ||
          !fs.existsSync(path.join(store.dirs.publicBuild, 'assets', 'wavesurfer.esm.js')));
      const p5Missing =
        previewFeatures.hasP5js &&
        (!fs.existsSync(path.join(store.dirs.publicBuild, 'assets', 'p5.min.js')) ||
          !fs.existsSync(path.join(store.dirs.publicBuild, 'assets', 'p5-boot.js')));
      const musicAnimatorMissing =
        previewFeatures.hasMusicAnimator &&
        !fs.existsSync(path.join(store.dirs.publicBuild, 'assets', 'music-animator.js'));
      const needsBuild =
        vaultChangedSinceBuild ||
        threeMissing ||
        audioReaderMissing ||
        p5Missing ||
        musicAnimatorMissing ||
        !fs.existsSync(stylePath) ||
        !fs.existsSync(indexPath) ||
        !fs.existsSync(fxPath) ||
        (storeVisible && !fs.existsSync(storePath)) ||
        (storeVisible && !fs.existsSync(path.join(store.dirs.publicBuild, 'store-data.json'))) ||
        (searchVisible && !fs.existsSync(path.join(store.dirs.publicBuild, 'search.html'))) ||
        !fs.existsSync(path.join(store.dirs.publicBuild, 'feed.json')) ||
        !fs.existsSync(path.join(store.dirs.publicBuild, 'assets', 'theme-init.js'));
      if (needsBuild) {
        await rebuildStaticSiteSafe(stateSnapshot, 'site-preview.auto-sync');
      }
      next();
    },
    (req, res, next) => getPreviewStaticHandler(store.dirs.publicBuild)(req, res, next)
  );

  // Ensure unmatched /api/* routes and API errors always return JSON (never HTML)
  app.use('/api', (req, res) => {
    auditLog.recordEvent({
      category: 'system',
      severity: 'warn',
      actor: 'api',
      action: 'api.not_found',
      detail: `Unmatched API route: ${req.method} ${req.originalUrl}`,
    });
    res.status(404).json({ error: 'API endpoint not found' });
  });

  app.use('/api', (err: Error, req: Request, res: Response, _next: NextFunction) => {
    console.error('Verselio API error:', err);
    auditLog.recordEvent({
      category: 'system',
      severity: 'error',
      actor: 'api',
      action: 'api.internal_error',
      detail: `${req.method} ${req.originalUrl}: ${err?.message || 'Internal server error'}`,
    });
    res.status(500).json({ error: 'Internal server error' });
  });

  const httpServer = http.createServer(app);

  // Optional Vite dev middleware (web dev only) or built-in static production webserver
  if (options.attachDevMiddleware && !options.isDesktopApp && process.env.NODE_ENV !== 'production') {
    await options.attachDevMiddleware(app, httpServer);
  } else {
    const assetsRoot = options.assetsRoot ? path.resolve(options.assetsRoot) : process.cwd();
    const distPath = options.distDir
      ? path.resolve(options.distDir)
      : path.join(assetsRoot, 'dist');
    const starterImagesDir = path.join(assetsRoot, 'src', 'assets', 'images');
    if (fs.existsSync(starterImagesDir)) {
      app.use('/src/assets/images', express.static(starterImagesDir));
    }
    if (options.isDesktopApp) {
      // Ensure desktop app upgrades never get stuck on a stale service worker or index.html cache
      app.get('/sw.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send('self.addEventListener("install",()=>self.skipWaiting());self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));');
      });
    }
    app.use(express.static(distPath, options.isDesktopApp ? { etag: false, maxAge: 0 } : undefined));
    app.get('*', (_req, res) => {
      if (options.isDesktopApp) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const listenOnPort = (portToTry: number): Promise<RunningVerselioServer> =>
    new Promise<RunningVerselioServer>((resolve, reject) => {
      const onError = (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE' && portToTry !== 0 && options.fallbackToRandomPort) {
          httpServer.off('error', onError);
          resolve(listenOnPort(0));
          return;
        }
        reject(err);
      };
      httpServer.once('error', onError);
      httpServer.listen(portToTry, host, () => {
        httpServer.off('error', onError);
        const addr = httpServer.address();
        const actualPort = typeof addr === 'object' && addr ? addr.port : portToTry;
        const publicHost = host === '0.0.0.0' ? 'localhost' : host;
        const url = `http://${publicHost}:${actualPort}`;
        console.log(`Verselio Flat-File CMS listening on ${url}`);
        resolve({
          server: httpServer,
          port: actualPort,
          url,
          vaultRootDir,
          close: () =>
            new Promise<void>((resClose) => {
              httpServer.close(() => resClose());
            }),
        });
      });
    });

  return await listenOnPort(requestedPort);
}

