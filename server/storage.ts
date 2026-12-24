import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  deriveDeterministicPqKeyPair,
  pqDecryptGatewaySecret,
  pqDecryptJson,
  pqEncryptGatewaySecret,
  pqEncryptJson,
  signTransactionPayload,
  verifyTransactionSignature,
  type PasswordHashRecord,
  type PaymentSecretGateway,
  type PqEnvelope,
  type PqGatewaySecretEnvelope,
  type PqKeyPair,
} from './crypto';
import type {
  AnalyticsSnapshot,
  AnimationProject,
  AuthorItem,
  BackupRecord,
  Blueprint,
  CategoryItem,
  CmsSettings,
  CmsStateBundle,
  ContentBlock,
  FontsConfig,
  GalleryCollection,
  GlobalsConfig,
  MediaItem,
  MenuCollection,
  PageEntry,
  PaymentGatewaysConfig,
  PluginItem,
  PollLedgerEntry,
  PollOptionItem,
  PostCardTemplate,
  PostEntry,
  SecuritySettings,
  SiteSettings,
  StoreCoupon,
  StoreOrder,
  StoreProduct,
  TagItem,
  ThemeConfig,
  UrlAlias,
  UserAccount,
  UserGroup,
} from '../src/types/cms';
import {
  DEFAULT_POPUP_PLUGIN_CONFIG,
  DEFAULT_TICKER_CONFIG,
  DEFAULT_TOP_TO_PAGE_CONFIG,
  POPUP_PLUGIN_ID,
  TICKER_PLUGIN_ID,
  TOP_TO_PAGE_PLUGIN_ID,
} from '../src/utils/sitePlugins';
import { getInitialPostCardTemplates } from '../src/utils/postCardCatalog';
import { sortPostsByOrder } from '../src/utils/postCardDesign';
import { resetStaticDeliveryAnalytics } from '../src/utils/analytics';
import { sanitizeSvgMarkup } from '../src/utils/security';

export interface AdminVaultAuth {
  claimed: boolean;
  adminUsername: string;
  passwordHash?: PasswordHashRecord;
  claimedAt?: string;
  passwordUpdatedAt?: string;
  overriddenByAdmin?: boolean;
}

export interface PaymentSecretsVault {
  stripeSecretKey?: string;
  paypalClientSecret?: string;
  shopifyStorefrontToken?: string;
  updatedAt?: string;
}

interface SealedPaymentSecretsDiskRecord {
  v: 'vsl-pq-payvault-2';
  alg: 'ML-KEM-768+AES-256-GCM';
  sealedStripe?: PqGatewaySecretEnvelope;
  stripeHint?: string;
  sealedPaypal?: PqGatewaySecretEnvelope;
  paypalHint?: string;
  sealedShopify?: PqGatewaySecretEnvelope;
  shopifyHint?: string;
  updatedAt?: string;
}

export interface PaymentSecretsStatus {
  stripeConfigured: boolean;
  stripeHint: string;
  stripeSource: 'vault' | 'env' | 'none';
  stripePqSealed: boolean;
  paypalConfigured: boolean;
  paypalHint: string;
  paypalSource: 'vault' | 'env' | 'none';
  paypalPqSealed: boolean;
  shopifyConfigured: boolean;
  shopifyHint: string;
  shopifySource: 'vault' | 'env' | 'none';
  shopifyPqSealed: boolean;
  pqAlgorithm: 'ML-KEM-768+AES-256-GCM';
  keyFingerprint: string;
  decryptOnTransactionOnly: boolean;
  updatedAt?: string;
}

function maskSecretHint(secret: string): string {
  const trimmed = secret.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 8) return '••••••••';
  const prefixMatch = trimmed.match(/^(sk_live_|sk_test_|rk_live_|rk_test_|shpat_|shpca_)/);
  const prefix = prefixMatch ? prefixMatch[1] : '';
  const tail = trimmed.slice(-4);
  return `${prefix}••••${tail}`;
}

const DEFAULT_IMAGES = {
  heroArch: '/src/assets/images/hero_architecture_studio_1796979379396.jpg',
  heroDesk: '/src/assets/images/hero_editorial_desk_1796979379167.jpg',
  productBook: '/src/assets/images/product_monograph_book_1796979378710.jpg',
  avatarEditor: '/src/assets/images/avatar_chief_editor_1796979382318.jpg',
};

export function safeResolve(baseDir: string, ...segments: string[]): string {
  const base = path.resolve(baseDir);
  const resolved = path.resolve(base, ...segments);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new Error('Path traversal blocked by Verselio flat-file confinement');
  }
  return resolved;
}

/**
 * Losslessly migrates legacy "FlatCMS Studio" / "FlatCMS" branding inside persisted vaults
 * and restored backups to "Verselio Studio" / "Verselio".
 */
export function migrateLegacyBranding<T>(input: T): { value: T; changed: boolean } {
  let changed = false;

  const walk = (node: unknown): unknown => {
    if (typeof node === 'string') {
      if (!/flatcms/i.test(node)) return node;
      const next = node
        .replace(/FlatCMS\s+Studio/gi, 'Verselio Studio')
        .replace(/\bFlatCMS\b/gi, 'Verselio');
      if (next !== node) changed = true;
      return next;
    }
    if (Array.isArray(node)) {
      let arrChanged = false;
      const mapped = node.map((item) => {
        const next = walk(item);
        if (next !== item) arrChanged = true;
        return next;
      });
      return arrChanged ? mapped : node;
    }
    if (node && typeof node === 'object') {
      let objChanged = false;
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        const next = walk(v);
        if (next !== v) objChanged = true;
        out[k] = next;
      }
      return objChanged ? out : node;
    }
    return node;
  };

  return { value: walk(input) as T, changed };
}

export class FlatFileCmsStore {
  public readonly rootDir: string;
  public readonly dirs: {
    content: string;
    themes: string;
    plugins: string;
    data: string;
    media: string;
    config: string;
    backups: string;
    publicBuild: string;
  };
  private keyPair: PqKeyPair;
  private stateCache: CmsStateBundle | null = null;
  public vaultVersion: number = Date.now();
  private scheduledTimer: ReturnType<typeof setInterval> | null = null;

  constructor(rootDir = path.resolve(process.cwd(), 'verselio-store')) {
    this.rootDir = rootDir;
    this.dirs = {
      content: safeResolve(rootDir, 'content'),
      themes: safeResolve(rootDir, 'themes'),
      plugins: safeResolve(rootDir, 'plugins'),
      data: safeResolve(rootDir, 'data'),
      media: safeResolve(rootDir, 'data', 'media'),
      config: safeResolve(rootDir, 'config'),
      backups: safeResolve(rootDir, 'backups'),
      publicBuild: safeResolve(rootDir, 'public-build'),
    };
    this.ensureDirectories();
    const vaultSeed = this.loadOrCreateVaultSeed();
    this.keyPair = deriveDeterministicPqKeyPair(vaultSeed);
    this.ensureSeeded();
    this.refreshBackupScheduler();
  }

  private ensureDirectories(): void {
    Object.values(this.dirs).forEach((d) => {
      fs.mkdirSync(d, { recursive: true });
    });
  }

  private loadOrCreateVaultSeed(): string {
    const rotFile = safeResolve(this.dirs.config, 'vault-epoch.txt');
    const rotNonce = fs.existsSync(rotFile) ? fs.readFileSync(rotFile, 'utf8').trim() : '';

    if (process.env.VERSELIO_VAULT_SECRET && process.env.VERSELIO_VAULT_SECRET.length >= 16) {
      return rotNonce
        ? `${process.env.VERSELIO_VAULT_SECRET}:${rotNonce}`
        : process.env.VERSELIO_VAULT_SECRET;
    }
    const keyFile = safeResolve(this.dirs.config, 'vault-key.bin');
    const legacyKeyFile = safeResolve(this.dirs.config, '.vault-key.bin');
    if (fs.existsSync(keyFile)) {
      const existing = fs.readFileSync(keyFile, 'utf8').trim();
      if (existing.length >= 16) return existing;
    }
    if (fs.existsSync(legacyKeyFile)) {
      const legacy = fs.readFileSync(legacyKeyFile, 'utf8').trim();
      if (legacy.length >= 16) {
        fs.writeFileSync(keyFile, legacy, { mode: 0o600 });
        try {
          fs.unlinkSync(legacyKeyFile);
        } catch {
          // ignore cleanup failure
        }
        return legacy;
      }
    }
    const generated = crypto.randomBytes(48).toString('hex');
    fs.writeFileSync(keyFile, generated, { mode: 0o600 });
    return generated;
  }

  public getKeyFingerprint(): string {
    return this.keyPair.fingerprint;
  }

  public rotatePqKeyPair(): string {
    const state = this.getState();
    const existingAuth = this.getAuthRecord();
    const existingPaymentSecrets = this.getPaymentSecrets();
    const existingBackups = this.listBackups();
    const decryptedSnapshots: Array<{ record: BackupRecord; payload: CmsStateBundle }> = [];
    for (const rec of existingBackups) {
      const bakPath = safeResolve(this.dirs.backups, rec.filename);
      const payload = this.readEncryptedFile<CmsStateBundle>(bakPath);
      if (payload) {
        decryptedSnapshots.push({ record: rec, payload });
      }
    }

    const newNonce = crypto.randomBytes(32).toString('hex');
    let nextSeed: string;
    if (process.env.VERSELIO_VAULT_SECRET && process.env.VERSELIO_VAULT_SECRET.length >= 16) {
      fs.writeFileSync(safeResolve(this.dirs.config, 'vault-epoch.txt'), newNonce, { mode: 0o600 });
      nextSeed = `${process.env.VERSELIO_VAULT_SECRET}:${newNonce}`;
    } else {
      nextSeed = crypto.randomBytes(48).toString('hex');
      fs.writeFileSync(safeResolve(this.dirs.config, 'vault-key.bin'), nextSeed, { mode: 0o600 });
    }
    this.keyPair = deriveDeterministicPqKeyPair(nextSeed);
    state.securitySettings.keyFingerprint = this.keyPair.fingerprint;
    state.securitySettings.lastKeyRotationAt = new Date().toISOString();
    this.persistAll(state);

    // Re-encrypt auth vault record under the rotated PQ keypair
    if (existingAuth.claimed && existingAuth.passwordHash) {
      this.saveAuthRecord(existingAuth);
    }

    // Re-encrypt payment secrets vault under the rotated PQ keypair
    if (
      existingPaymentSecrets.stripeSecretKey ||
      existingPaymentSecrets.paypalClientSecret ||
      existingPaymentSecrets.shopifyStorefrontToken
    ) {
      this.savePaymentSecrets(existingPaymentSecrets);
    }

    // Re-encrypt backup snapshots & manifest under the rotated PQ keypair
    const keptRecords: BackupRecord[] = [];
    for (const item of decryptedSnapshots) {
      const bakPath = safeResolve(this.dirs.backups, item.record.filename);
      this.writeEncryptedFile(
        bakPath,
        item.payload,
        state.cmsSettings.compressionMethod,
        state.cmsSettings.compressionLevel
      );
      keptRecords.push(item.record);
    }
    this.writeEncryptedFile(safeResolve(this.dirs.backups, 'manifest.vsl.pq'), keptRecords, 'gzip', 6);
    if (this.stateCache) {
      this.stateCache.backups = keptRecords;
    }

    return this.keyPair.fingerprint;
  }

  private writeEncryptedFile(targetPath: string, payload: unknown, method: 'gzip' | 'brotli' = 'gzip', level = 6): PqEnvelope {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    const env = pqEncryptJson(payload, this.keyPair.publicKey, method, level);
    fs.writeFileSync(targetPath, JSON.stringify(env), 'utf8');
    return env;
  }

  private readEncryptedFile<T>(targetPath: string): T | null {
    if (!fs.existsSync(targetPath)) return null;
    try {
      const raw = fs.readFileSync(targetPath, 'utf8');
      const env = JSON.parse(raw) as PqEnvelope;
      return pqDecryptJson<T>(env, this.keyPair.secretKey);
    } catch {
      return null;
    }
  }

  public getAuthRecord(): AdminVaultAuth {
    const authPath = safeResolve(this.dirs.config, 'auth.vsl.pq');
    const existing = this.readEncryptedFile<AdminVaultAuth>(authPath);
    if (existing) return existing;
    return { claimed: false, adminUsername: 'admin' };
  }

  public saveAuthRecord(record: AdminVaultAuth): void {
    const authPath = safeResolve(this.dirs.config, 'auth.vsl.pq');
    this.writeEncryptedFile(authPath, record, 'gzip', 6);
  }

  private readSealedPaymentRecord(): SealedPaymentSecretsDiskRecord {
    const secPath = safeResolve(this.dirs.config, 'payment-secrets.vsl.pq');
    const raw = this.readEncryptedFile<SealedPaymentSecretsDiskRecord | PaymentSecretsVault>(secPath);
    if (!raw) {
      return { v: 'vsl-pq-payvault-2', alg: 'ML-KEM-768+AES-256-GCM' };
    }
    if ('v' in raw && raw.v === 'vsl-pq-payvault-2') {
      return raw;
    }
    // Transparently migrate legacy plaintext-inside-outer-vault record to per-gateway ML-KEM-768 sealed envelopes
    const legacy = raw as PaymentSecretsVault;
    const migrated: SealedPaymentSecretsDiskRecord = {
      v: 'vsl-pq-payvault-2',
      alg: 'ML-KEM-768+AES-256-GCM',
      updatedAt: legacy.updatedAt || new Date().toISOString(),
    };
    if (legacy.stripeSecretKey?.trim()) {
      const clean = legacy.stripeSecretKey.trim();
      migrated.sealedStripe = pqEncryptGatewaySecret('stripe', clean, this.keyPair.publicKey);
      migrated.stripeHint = maskSecretHint(clean);
    }
    if (legacy.paypalClientSecret?.trim()) {
      const clean = legacy.paypalClientSecret.trim();
      migrated.sealedPaypal = pqEncryptGatewaySecret('paypal', clean, this.keyPair.publicKey);
      migrated.paypalHint = maskSecretHint(clean);
    }
    if (legacy.shopifyStorefrontToken?.trim()) {
      const clean = legacy.shopifyStorefrontToken.trim();
      migrated.sealedShopify = pqEncryptGatewaySecret('shopify', clean, this.keyPair.publicKey);
      migrated.shopifyHint = maskSecretHint(clean);
    }
    this.writeEncryptedFile(secPath, migrated, 'gzip', 6);
    return migrated;
  }

  public getPaymentSecrets(): PaymentSecretsVault {
    const rec = this.readSealedPaymentRecord();
    const out: PaymentSecretsVault = { updatedAt: rec.updatedAt };
    if (rec.sealedStripe) {
      out.stripeSecretKey = pqDecryptGatewaySecret(rec.sealedStripe, 'stripe', this.keyPair.secretKey);
    }
    if (rec.sealedPaypal) {
      out.paypalClientSecret = pqDecryptGatewaySecret(rec.sealedPaypal, 'paypal', this.keyPair.secretKey);
    }
    if (rec.sealedShopify) {
      out.shopifyStorefrontToken = pqDecryptGatewaySecret(rec.sealedShopify, 'shopify', this.keyPair.secretKey);
    }
    return out;
  }

  public savePaymentSecrets(vault: PaymentSecretsVault): void {
    const secPath = safeResolve(this.dirs.config, 'payment-secrets.vsl.pq');
    const sealed: SealedPaymentSecretsDiskRecord = {
      v: 'vsl-pq-payvault-2',
      alg: 'ML-KEM-768+AES-256-GCM',
      updatedAt: vault.updatedAt || new Date().toISOString(),
    };
    if (vault.stripeSecretKey?.trim()) {
      const clean = vault.stripeSecretKey.trim();
      sealed.sealedStripe = pqEncryptGatewaySecret('stripe', clean, this.keyPair.publicKey);
      sealed.stripeHint = maskSecretHint(clean);
    }
    if (vault.paypalClientSecret?.trim()) {
      const clean = vault.paypalClientSecret.trim();
      sealed.sealedPaypal = pqEncryptGatewaySecret('paypal', clean, this.keyPair.publicKey);
      sealed.paypalHint = maskSecretHint(clean);
    }
    if (vault.shopifyStorefrontToken?.trim()) {
      const clean = vault.shopifyStorefrontToken.trim();
      sealed.sealedShopify = pqEncryptGatewaySecret('shopify', clean, this.keyPair.publicKey);
      sealed.shopifyHint = maskSecretHint(clean);
    }
    this.writeEncryptedFile(secPath, sealed, 'gzip', 6);
  }

  /**
   * Decrypts a single gateway's ML-KEM-768 sealed secret strictly for the duration
   * of a live payment transaction callback, never caching plaintext in memory.
   */
  public async withDecryptedPaymentSecret<T>(
    gateway: PaymentSecretGateway,
    transactionFn: (ctx: {
      secret: string | null;
      source: 'vault' | 'env' | 'none';
      pqSealed: boolean;
      keyFingerprint: string;
    }) => Promise<T> | T
  ): Promise<T> {
    const rec = this.readSealedPaymentRecord();
    let secret: string | null = null;
    let source: 'vault' | 'env' | 'none' = 'none';
    let pqSealed = false;

    try {
      if (gateway === 'stripe') {
        if (rec.sealedStripe) {
          secret = pqDecryptGatewaySecret(rec.sealedStripe, 'stripe', this.keyPair.secretKey);
          source = 'vault';
          pqSealed = true;
        } else if (process.env.STRIPE_SECRET_KEY?.trim()) {
          secret = process.env.STRIPE_SECRET_KEY.trim();
          source = 'env';
        }
      } else if (gateway === 'paypal') {
        if (rec.sealedPaypal) {
          secret = pqDecryptGatewaySecret(rec.sealedPaypal, 'paypal', this.keyPair.secretKey);
          source = 'vault';
          pqSealed = true;
        } else if (process.env.PAYPAL_CLIENT_SECRET?.trim()) {
          secret = process.env.PAYPAL_CLIENT_SECRET.trim();
          source = 'env';
        }
      } else if (gateway === 'shopify') {
        if (rec.sealedShopify) {
          secret = pqDecryptGatewaySecret(rec.sealedShopify, 'shopify', this.keyPair.secretKey);
          source = 'vault';
          pqSealed = true;
        } else if (process.env.SHOPIFY_STOREFRONT_TOKEN?.trim()) {
          secret = process.env.SHOPIFY_STOREFRONT_TOKEN.trim();
          source = 'env';
        }
      }
      return await transactionFn({
        secret,
        source,
        pqSealed,
        keyFingerprint: this.keyPair.fingerprint,
      });
    } finally {
      secret = null;
    }
  }

  public signTransaction(payload: string): string {
    return signTransactionPayload(payload, this.keyPair.secretKey);
  }

  public verifyTransaction(payload: string, signature: string): boolean {
    return verifyTransactionSignature(payload, signature, this.keyPair.secretKey);
  }

  public getPaymentSecretsStatus(): PaymentSecretsStatus {
    // Reads ONLY masked metadata hints — NEVER decrypts Stripe/PayPal/Shopify secrets during status checks
    const rec = this.readSealedPaymentRecord();
    const envStripe = process.env.STRIPE_SECRET_KEY?.trim() || '';
    const envPaypal = process.env.PAYPAL_CLIENT_SECRET?.trim() || '';
    const envShopify = process.env.SHOPIFY_STOREFRONT_TOKEN?.trim() || '';

    const stripeInVault = Boolean(rec.sealedStripe);
    const stripeSource: 'vault' | 'env' | 'none' = stripeInVault
      ? 'vault'
      : envStripe
        ? 'env'
        : 'none';

    const paypalInVault = Boolean(rec.sealedPaypal);
    const paypalSource: 'vault' | 'env' | 'none' = paypalInVault
      ? 'vault'
      : envPaypal
        ? 'env'
        : 'none';

    const shopifyInVault = Boolean(rec.sealedShopify);
    const shopifySource: 'vault' | 'env' | 'none' = shopifyInVault
      ? 'vault'
      : envShopify
        ? 'env'
        : 'none';

    return {
      stripeConfigured: stripeSource !== 'none',
      stripeHint: stripeInVault ? rec.stripeHint || '••••' : envStripe ? maskSecretHint(envStripe) : '',
      stripeSource,
      stripePqSealed: stripeInVault,
      paypalConfigured: paypalSource !== 'none',
      paypalHint: paypalInVault ? rec.paypalHint || '••••' : envPaypal ? maskSecretHint(envPaypal) : '',
      paypalSource,
      paypalPqSealed: paypalInVault,
      shopifyConfigured: shopifySource !== 'none',
      shopifyHint: shopifyInVault ? rec.shopifyHint || '••••' : envShopify ? maskSecretHint(envShopify) : '',
      shopifySource,
      shopifyPqSealed: shopifyInVault,
      pqAlgorithm: 'ML-KEM-768+AES-256-GCM',
      keyFingerprint: this.keyPair.fingerprint,
      decryptOnTransactionOnly: true,
      updatedAt: rec.updatedAt,
    };
  }

  public createDefaultStartupMedia(
    now = new Date().toISOString(),
    prevDate = new Date(Date.now() - 32 * 86400_000).toISOString()
  ): MediaItem[] {
    return [
      {
        id: 'med-arch',
        title: 'Forest Concrete Pavilion',
        filename: 'hero_architecture_studio.jpg',
        url: DEFAULT_IMAGES.heroArch,
        kind: 'image',
        mimeType: 'image/jpeg',
        sizeBytes: 342000,
        compressedBytes: 218000,
        width: 1600,
        height: 900,
        category: 'Architecture',
        tags: ['hero', 'pavilion', 'forest'],
        alt: 'Concrete and oak timber pavilion in misty pine forest at dawn',
        caption: 'Primary architectural hero photography',
        uploadedAt: prevDate,
      },
      {
        id: 'med-desk',
        title: 'North Light Studio Desk',
        filename: 'hero_editorial_desk.jpg',
        url: DEFAULT_IMAGES.heroDesk,
        kind: 'image',
        mimeType: 'image/jpeg',
        sizeBytes: 289000,
        compressedBytes: 184000,
        width: 1600,
        height: 900,
        category: 'Editorial',
        tags: ['desk', 'sketchbook', 'minimal'],
        alt: 'Minimalist studio desk with open architectural sketchbook and pen',
        caption: 'Editorial workspace study',
        uploadedAt: prevDate,
      },
      {
        id: 'med-book',
        title: 'Monograph 01 Hardcover',
        filename: 'product_monograph_book.jpg',
        url: DEFAULT_IMAGES.productBook,
        kind: 'image',
        mimeType: 'image/jpeg',
        sizeBytes: 254000,
        compressedBytes: 161000,
        width: 1200,
        height: 900,
        category: 'Store',
        tags: ['book', 'product', 'monograph'],
        alt: 'Cloth-bound minimalist architecture monograph on travertine pedestal',
        caption: 'Limited edition monograph volume',
        uploadedAt: now,
      },
      {
        id: 'med-avatar',
        title: 'Claire Vasseur Portrait',
        filename: 'avatar_chief_editor.jpg',
        url: DEFAULT_IMAGES.avatarEditor,
        kind: 'image',
        mimeType: 'image/jpeg',
        sizeBytes: 198000,
        compressedBytes: 124000,
        width: 1024,
        height: 1024,
        category: 'Authors',
        tags: ['portrait', 'editor'],
        alt: 'Editorial headshot portrait of Claire Vasseur',
        caption: 'Chief Editor author portrait',
        uploadedAt: now,
      },
      {
        id: 'med-vector-mark',
        title: 'Verselio Vector Logomark',
        filename: 'verselio-emblem.svg',
        url: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="20" fill="#0f172a"/><path d="M28 34 L60 90 L92 34" fill="none" stroke="#3b82f6" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="60" cy="36" r="7" fill="#f8fafc"/></svg>'),
        kind: 'vector',
        mimeType: 'image/svg+xml',
        sizeBytes: 420,
        compressedBytes: 245,
        width: 120,
        height: 120,
        category: 'Brand',
        tags: ['svg', 'vector', 'logo'],
        alt: 'Verselio geometric vector emblem',
        caption: 'Scalable SVG brand identity asset',
        uploadedAt: now,
      },
      {
        id: 'med-ambient-audio',
        title: 'Welcome Home',
        filename: 'welcome-home-acoustic.wav',
        url: '/api/media/demo-audio',
        kind: 'audio',
        mimeType: 'audio/wav',
        sizeBytes: 352844,
        compressedBytes: 124600,
        category: 'Audio',
        tags: ['music', 'acoustic', 'artist:Said The Sky'],
        alt: 'Warm harmonic acoustic progression for the Music Player and audio blocks',
        caption: 'Icarus & I',
        uploadedAt: now,
      },
      {
        id: 'med-ambient-audio-2',
        title: 'Studio Acoustic Field Recording',
        filename: 'studio-acoustic-session.wav',
        url: '/api/media/demo-audio-2',
        kind: 'audio',
        mimeType: 'audio/wav',
        sizeBytes: 441044,
        compressedBytes: 158200,
        category: 'Audio',
        tags: ['music', 'ambient', 'artist:Claire Vasseur'],
        alt: 'Atmospheric minor-seventh harmonic sketch from the Verselio Media Library',
        caption: 'Quiet Structures OST',
        uploadedAt: now,
      },
      {
        id: 'med-ambient-audio-3',
        title: 'Midnight Glass & Rain',
        filename: 'midnight-glass-rain.wav',
        url: '/api/media/demo-audio-3',
        kind: 'audio',
        mimeType: 'audio/wav',
        sizeBytes: 396944,
        compressedBytes: 141900,
        category: 'Audio',
        tags: ['music', 'electronic', 'artist:Nordic Acoustic Ensemble'],
        alt: 'Evening shimmer chords recorded for multi-track playlists and radio mixes',
        caption: 'Field Recordings Vol. I',
        uploadedAt: now,
      },
      {
        id: 'med-lottie-orbit',
        title: 'Orbital Pulse Lottie',
        filename: 'orbital-pulse.lottie.json',
        url: '/api/media/demo-lottie',
        kind: 'lottie',
        mimeType: 'application/json',
        sizeBytes: 2480,
        compressedBytes: 1420,
        category: 'Animations',
        tags: ['lottie', 'vector', 'animation'],
        alt: 'Built-in Orbital Pulse Lottie vector animation from the Media Library',
        caption: 'Ready-to-use Lottie JSON animation for Lottie blocks',
        uploadedAt: now,
      },
      {
        id: 'med-talking-avatar-woman',
        title: 'Talking Presenter — Woman',
        filename: 'talking-avatar-woman.mp4',
        url: '/api/media/talking-avatar-woman.mp4',
        kind: 'video',
        mimeType: 'video/mp4',
        sizeBytes: 24576,
        compressedBytes: 24576,
        width: 480,
        height: 480,
        category: 'Presenters',
        tags: ['video', 'presenter', 'woman', 'reader', 'loop'],
        alt: 'Realistic looping talking woman presenter video for the Audio Reader block',
        caption: 'Default Woman Talking Presenter video',
        uploadedAt: now,
      },
      {
        id: 'med-talking-avatar-man',
        title: 'Talking Presenter — Man',
        filename: 'talking-avatar-man.mp4',
        url: '/api/media/talking-avatar-man.mp4',
        kind: 'video',
        mimeType: 'video/mp4',
        sizeBytes: 24576,
        compressedBytes: 24576,
        width: 480,
        height: 480,
        category: 'Presenters',
        tags: ['video', 'presenter', 'man', 'reader', 'loop'],
        alt: 'Realistic looping talking man presenter video for the Audio Reader block',
        caption: 'Default Man Talking Presenter video',
        uploadedAt: now,
      },
      ...this.createBuiltInClickSoundMedia(now),
    ];
  }

  public ensureDefaultStartupMedia(persistIfChanged = false): MediaItem[] {
    const state = this.getState();
    const defaults = this.createDefaultStartupMedia();
    const existingIds = new Set((state.media || []).map((m) => m.id));
    const existingUrls = new Set((state.media || []).map((m) => m.url));
    const missing = defaults.filter((m) => !existingIds.has(m.id) && !existingUrls.has(m.url));
    if (missing.length > 0) {
      if (persistIfChanged) {
        this.updateState((draft) => {
          const ids = new Set((draft.media || []).map((m) => m.id));
          const urls = new Set((draft.media || []).map((m) => m.url));
          const toAdd = defaults.filter((m) => !ids.has(m.id) && !urls.has(m.url));
          if (toAdd.length > 0) {
            draft.media = [...(draft.media || []), ...toAdd];
          }
        });
        return this.getState().media;
      }
      state.media = [...(state.media || []), ...missing];
    }
    return state.media;
  }

  private createInitialSeedState(): CmsStateBundle {
    const now = new Date().toISOString();
    const currentMonth = now.slice(0, 7); // YYYY-MM
    const prevDate = new Date(Date.now() - 32 * 86400_000).toISOString();
    const prevMonth = prevDate.slice(0, 7);

    const authors: AuthorItem[] = [
      {
        id: 'auth-claire',
        name: 'Claire Vasseur',
        slug: 'claire-vasseur',
        email: 'claire@verselio.studio',
        roleTitle: 'Editor-in-Chief',
        bio: 'Architectural critic and flat-file publishing specialist focusing on resilient, low-carbon web systems.',
        avatar: DEFAULT_IMAGES.avatarEditor,
        website: 'https://verselio.studio',
        twitter: '@clairevasseur',
        seoDescription: 'Articles and essays by Claire Vasseur.',
      },
      {
        id: 'auth-julian',
        name: 'Julian Mercer',
        slug: 'julian-mercer',
        email: 'julian@verselio.studio',
        roleTitle: 'Systems Architect',
        bio: 'Security researcher writing on post-quantum cryptography, static publishing, and zero-tracker web architecture.',
        avatar: DEFAULT_IMAGES.heroDesk,
        website: 'https://verselio.studio',
        twitter: '@julianmercer',
        seoDescription: 'Technical deep-dives by Julian Mercer.',
      },
    ];

    const categories: CategoryItem[] = [
      {
        id: 'cat-arch',
        name: 'Architecture',
        slug: 'architecture',
        description: 'Timber, concrete, and light-first spatial studies.',
        parentId: null,
        seoTitle: 'Architecture Essays — Verselio',
        seoDescription: 'Essays on contemporary architecture and material craft.',
      },
      {
        id: 'cat-systems',
        name: 'Static Web & Security',
        slug: 'static-web-security',
        description: 'Post-quantum publishing, flat-file compression, and zero-cookie engineering.',
        parentId: null,
        seoTitle: 'Static Web & Security — Verselio',
        seoDescription: 'Engineering notes on fast, secure flat-file publishing.',
      },
      {
        id: 'cat-editions',
        name: 'Print Editions',
        slug: 'print-editions',
        description: 'Monographs, studio notebooks, and physical releases.',
        parentId: null,
        seoTitle: 'Print Editions — Verselio',
        seoDescription: 'Physical books and editions from the studio.',
      },
    ];

    const tags: TagItem[] = [
      {
        id: 'tag-minimalism',
        name: 'Minimalism',
        slug: 'minimalism',
        description: 'Essential geometry and stripped-back design language.',
        heroImage: DEFAULT_IMAGES.heroArch,
        hidden: false,
        seoTitle: 'Minimalism — Verselio',
        seoDescription: 'Tagged Minimalism.',
      },
      {
        id: 'tag-pqc',
        name: 'Post-Quantum',
        slug: 'post-quantum',
        description: 'FIPS 203 ML-KEM-768 and future-proof encryption.',
        heroImage: DEFAULT_IMAGES.heroDesk,
        hidden: false,
        seoTitle: 'Post-Quantum — Verselio',
        seoDescription: 'Tagged Post-Quantum.',
      },
      {
        id: 'tag-html5',
        name: 'HTML5 Native',
        slug: 'html5-native',
        description: 'Zero bloat static HTML5 markup without legacy JS.',
        heroImage: DEFAULT_IMAGES.heroDesk,
        hidden: false,
        seoTitle: 'HTML5 Native — Verselio',
        seoDescription: 'Tagged HTML5 Native.',
      },
      {
        id: 'tag-monograph',
        name: 'Monograph',
        slug: 'monograph',
        description: 'Limited edition hardcover monographs.',
        heroImage: DEFAULT_IMAGES.productBook,
        hidden: false,
        seoTitle: 'Monograph — Verselio',
        seoDescription: 'Tagged Monograph.',
      },
    ];

    const blueprints: Blueprint[] = [
      {
        id: 'bp-editorial',
        name: 'Editorial Essay',
        handle: 'editorial_essay',
        appliesTo: 'post',
        fields: [
          {
            id: 'f-readtime',
            handle: 'reading_time_min',
            label: 'Reading Time (Minutes)',
            type: 'number',
            instructions: 'Estimated reading duration shown in metadata.',
            defaultValue: 6,
          },
          {
            id: 'f-format',
            handle: 'article_format',
            label: 'Article Format',
            type: 'select',
            instructions: 'Choose essay format to reveal conditional metadata.',
            options: ['essay', 'case_study', 'audio_episode'],
            defaultValue: 'essay',
          },
          {
            id: 'f-location',
            handle: 'project_location',
            label: 'Architectural Site Location',
            type: 'text',
            instructions: 'Displayed only when Article Format equals Case Study.',
            condition: { field: 'article_format', operator: 'equals', value: 'case_study' },
          },
          {
            id: 'f-episode',
            handle: 'episode_duration',
            label: 'Audio Episode Duration',
            type: 'text',
            instructions: 'Displayed only when Article Format equals Audio Episode.',
            condition: { field: 'article_format', operator: 'equals', value: 'audio_episode' },
          },
          {
            id: 'f-specs',
            handle: 'specifications',
            label: 'Specifications Array',
            type: 'array',
            instructions: 'Structured key-value array field rendered in static exports.',
            defaultValue: [
              { key: 'Location', value: 'Cascade Foothills, OR' },
              { key: 'Materiality', value: 'Board-formed Concrete & White Oak' },
            ],
          },
        ],
      },
      {
        id: 'bp-standard-page',
        name: 'Standard Page Blueprint',
        handle: 'standard_page',
        appliesTo: 'page',
        fields: [
          {
            id: 'f-subtitle',
            handle: 'page_subtitle',
            label: 'Page Subtitle',
            type: 'text',
            instructions: 'Short lead sentence displayed below the H1 heading.',
            defaultValue: '',
          },
          {
            id: 'f-cta-toggle',
            handle: 'show_contact_callout',
            label: 'Show Studio Inquiry Callout',
            type: 'toggle',
            instructions: 'Enable to reveal custom CTA label.',
            defaultValue: true,
          },
          {
            id: 'f-cta-label',
            handle: 'callout_label',
            label: 'Callout Action Label',
            type: 'text',
            instructions: 'Visible only when Studio Inquiry Callout is enabled.',
            defaultValue: 'Commission a Monograph',
            condition: { field: 'show_contact_callout', operator: 'truthy', value: 'true' },
          },
        ],
      },
    ];

    const animations: AnimationProject[] = [
      {
        id: 'anim-pavilion-emblem',
        name: 'Verselio Orbital Emblem',
        width: 560,
        height: 280,
        durationMs: 2800,
        fps: 60,
        background: '#0f172a',
        layers: [
          {
            id: 'layer-ring',
            name: 'Architectural Frame',
            shape: 'rect',
            fill: '#2563eb',
            stroke: '#93c5fd',
            width: 110,
            height: 110,
            keyframes: [
              { timeMs: 0, x: 90, y: 85, scale: 0.9, rotation: 0, opacity: 0.85 },
              { timeMs: 1400, x: 225, y: 85, scale: 1.08, rotation: 45, opacity: 1 },
              { timeMs: 2800, x: 360, y: 85, scale: 0.9, rotation: 90, opacity: 0.85 },
            ],
          },
          {
            id: 'layer-orb',
            name: 'Solar Node',
            shape: 'circle',
            fill: '#f8fafc',
            stroke: '#cbd5e1',
            width: 56,
            height: 56,
            keyframes: [
              { timeMs: 0, x: 400, y: 112, scale: 1, rotation: 0, opacity: 0.95 },
              { timeMs: 1400, x: 252, y: 55, scale: 1.25, rotation: 0, opacity: 1 },
              { timeMs: 2800, x: 110, y: 112, scale: 1, rotation: 0, opacity: 0.95 },
            ],
          },
          {
            id: 'layer-word',
            name: 'Caption Mark',
            shape: 'text',
            fill: '#e2e8f0',
            stroke: 'none',
            width: 240,
            height: 40,
            text: 'VERSELIO STATIC MOTION',
            keyframes: [
              { timeMs: 0, x: 145, y: 235, scale: 1, rotation: 0, opacity: 0.65 },
              { timeMs: 1400, x: 145, y: 225, scale: 1.03, rotation: 0, opacity: 1 },
              { timeMs: 2800, x: 145, y: 235, scale: 1, rotation: 0, opacity: 0.65 },
            ],
          },
        ],
        triggers: [
          { id: 'tr-1', event: 'idle', targetState: 'play', speed: 1 },
          { id: 'tr-2', event: 'hover', targetState: 'pulse', speed: 1.5 },
          { id: 'tr-3', event: 'click', targetState: 'reverse', speed: 1 },
        ],
        updatedAt: now,
      },
    ];

    const posts: PostEntry[] = [
      {
        id: 'post-forest-pavilion',
        type: 'post',
        title: 'Timber, Concrete & Morning Mist: Designing Quiet Structures',
        slug: 'timber-concrete-morning-mist',
        monthFolder: currentMonth,
        status: 'published',
        excerpt: 'How cantilevered oak decks and board-formed concrete frames hold silence inside dense Pacific Northwest evergreens.',
        editorMode: 'blocks',
        contentMarkdown: `## Architecture of Restraint\n\nWhen a pavilion sits above mossy forest floor on a minimal concrete plinth, every joint becomes part of the landscape. See our [Studio Philosophy](/about) and [Monograph Store](/store) for companion print notes.\n\n> True minimalism removes friction so material honesty speaks first.\n\n- Zero thermal bridging across the cedar facade\n- Locally milled Douglas fir ceiling slats\n- Passive morning solar capture`,
        contentHtml: '<h2>Architecture of Restraint</h2><p>When a pavilion sits above mossy forest floor on a minimal concrete plinth, every joint becomes part of the landscape. See our <a href="/about">Studio Philosophy</a> for companion notes.</p>',
        blocks: [
          { id: 'b1', type: 'heading', data: { level: 2, text: 'Architecture of Restraint' } },
          {
            id: 'b2',
            type: 'paragraph',
            data: {
              text: 'When a pavilion sits above mossy forest floor on a minimal concrete plinth, every joint becomes part of the landscape. Read our companion essay in /about or explore the printed monograph edition.',
            },
          },
          {
            id: 'b3',
            type: 'gallery',
            data: {
              images: [
                { url: DEFAULT_IMAGES.heroArch, alt: 'Forest pavilion at dawn', caption: 'Cantilevered concrete and timber deck' },
                { url: DEFAULT_IMAGES.heroDesk, alt: 'Architectural studio sketchbook', caption: 'Early elevation drawings in natural north light' },
                { url: DEFAULT_IMAGES.productBook, alt: 'Cloth-bound monograph', caption: 'Volume 01 cloth-bound studio monograph' },
              ],
            },
          },
          {
            id: 'b4',
            type: 'quote',
            data: {
              text: 'Simplicity in architecture and software shares the same law: subtract until only durable structure remains.',
              author: 'Claire Vasseur',
            },
          },
          {
            id: 'b5',
            type: 'array_list',
            data: {
              items: [
                { label: 'Floor Area', value: '148 sqm' },
                { label: 'Primary Envelope', value: 'Board-formed concrete & kiln-dried white oak' },
                { label: 'Static Delivery Budget', value: '18 KB gzipped HTML5' },
              ],
            },
          },
          {
            id: 'b6',
            type: 'animation',
            data: { animationId: 'anim-pavilion-emblem' },
          },
        ],
        heroImage: DEFAULT_IMAGES.heroArch,
        categoryIds: ['cat-arch'],
        tags: ['Minimalism', 'HTML5 Native'],
        authorId: 'auth-claire',
        blueprintId: 'bp-editorial',
        customFields: {
          reading_time_min: 7,
          article_format: 'case_study',
          project_location: 'Hood River, Oregon',
          specifications: [
            { key: 'Structural Span', value: '6.4m Cantilever' },
            { key: 'Glazing', value: 'Triple-pane low-iron' },
          ],
        },
        featured: true,
        paywall: {
          enabled: false,
          price: 9,
          currency: 'USD',
          previewExcerpt: 'Unlock the complete architectural blueprint dossier and high-resolution section drawings.',
          paypalReceiver: 'payments@verselio.studio',
        },
        seo: {
          metaTitle: 'Timber, Concrete & Morning Mist — Verselio Journal',
          metaDescription: 'An architectural case study on cantilevered oak and concrete pavilions.',
          canonicalUrl: 'https://verselio.studio/posts/timber-concrete-morning-mist',
          noIndex: false,
          ogImage: DEFAULT_IMAGES.heroArch,
          focusKeyword: 'minimalist timber pavilion',
        },
        workflow: {
          preCommitRewriteRule: 'normalize-headings',
          revalidateOnPublish: true,
          notifyWebhookUrl: '',
          lastValidatedAt: now,
          lastDeployedAt: now,
        },
        revisions: [
          {
            id: 'rev-1',
            revNumber: 1,
            createdAt: prevDate,
            authorId: 'auth-claire',
            note: 'Initial architectural draft with gallery blocks',
            title: 'Timber & Concrete: Designing Quiet Structures',
            slug: 'timber-concrete-morning-mist',
            status: 'draft',
            editorMode: 'blocks',
            contentMarkdown: 'Initial draft notes on cantilevered timber.',
            contentHtml: '<p>Initial draft notes on cantilevered timber.</p>',
            blocks: [],
          },
          {
            id: 'rev-2',
            revNumber: 2,
            createdAt: now,
            authorId: 'auth-claire',
            note: 'Published edition with Lightbox gallery and specs array',
            title: 'Timber, Concrete & Morning Mist: Designing Quiet Structures',
            slug: 'timber-concrete-morning-mist',
            status: 'published',
            editorMode: 'blocks',
            contentMarkdown: 'Published edition.',
            contentHtml: '<p>Published edition.</p>',
            blocks: [],
          },
        ],
        revisionCounter: 2,
        createdAt: prevDate,
        updatedAt: now,
        views: 4820,
      },
      {
        id: 'post-pq-flatfile',
        type: 'post',
        title: 'Why Post-Quantum Flat-File Publishing Outperforms Database CMSs',
        slug: 'post-quantum-flat-file-publishing',
        monthFolder: currentMonth,
        status: 'published',
        excerpt: 'Pairing FIPS 203 ML-KEM-768 key encapsulation with compressed monthly flat files and pure HTML5 static bundles.',
        editorMode: 'markdown',
        contentMarkdown: `## Zero Database Surface, Zero Cookies\n\nTraditional database-driven CMS engines run dozens of SQL queries per page view and track visitors with session cookies. Verselio compiles pure HTML5 once and encrypts every flat-file vault at rest using **ML-KEM-768 + AES-256-GCM**.\n\n### Universal Webserver Portability\n\nExport a single ZIP archive containing \`.htaccess\` for Apache, \`nginx.conf\` for Nginx, \`Caddyfile\`, and \`web.config\` for IIS. Cross-reference our [Security Architecture](/security) page or read [Timber, Concrete & Morning Mist](/posts/timber-concrete-morning-mist).\n\n\`\`\`nginx\nlocation / {\n  try_files $uri $uri/ /404.html;\n}\n\`\`\``,
        contentHtml: '<h2>Zero Database Surface, Zero Cookies</h2><p>Verselio compiles pure HTML5 once and encrypts every flat-file vault at rest using ML-KEM-768 + AES-256-GCM.</p>',
        blocks: [
          { id: 'b2-1', type: 'heading', data: { level: 2, text: 'Zero Database Surface, Zero Cookies' } },
          { id: 'b2-2', type: 'paragraph', data: { text: 'Verselio stores compressed, post-quantum encrypted records in monthly folders and publishes ultra-light static HTML5.' } },
        ],
        heroImage: DEFAULT_IMAGES.heroDesk,
        categoryIds: ['cat-systems'],
        tags: ['Post-Quantum', 'HTML5 Native'],
        authorId: 'auth-julian',
        blueprintId: 'bp-editorial',
        customFields: {
          reading_time_min: 9,
          article_format: 'essay',
          specifications: [
            { key: 'KEM Algorithm', value: 'FIPS 203 ML-KEM-768' },
            { key: 'Symmetric Cipher', value: 'AES-256-GCM' },
          ],
        },
        featured: true,
        paywall: {
          enabled: true,
          price: 12,
          currency: 'USD',
          previewExcerpt: 'Read the full cryptographic threat model, benchmark suite, and Nginx/Apache hardening configs after PayPal unlock.',
          paypalReceiver: 'payments@verselio.studio',
        },
        seo: {
          metaTitle: 'Post-Quantum Flat-File Publishing — Verselio',
          metaDescription: 'How ML-KEM-768 encryption and static HTML5 exports eliminate database attack surfaces.',
          canonicalUrl: 'https://verselio.studio/posts/post-quantum-flat-file-publishing',
          noIndex: false,
          ogImage: DEFAULT_IMAGES.heroDesk,
          focusKeyword: 'post quantum flat file cms',
        },
        workflow: {
          preCommitRewriteRule: 'strip-obsolete-js',
          revalidateOnPublish: true,
          notifyWebhookUrl: '',
          lastValidatedAt: now,
          lastDeployedAt: now,
        },
        revisions: [
          {
            id: 'rev-pq-1',
            revNumber: 1,
            createdAt: now,
            authorId: 'auth-julian',
            note: 'Published initial security analysis',
            title: 'Why Post-Quantum Flat-File Publishing Outperforms Database CMSs',
            slug: 'post-quantum-flat-file-publishing',
            status: 'published',
            editorMode: 'markdown',
            contentMarkdown: 'Initial published version.',
            contentHtml: '<p>Initial published version.</p>',
            blocks: [],
          },
        ],
        revisionCounter: 1,
        createdAt: now,
        updatedAt: now,
        views: 3690,
      },
      {
        id: 'post-monograph-release',
        type: 'post',
        title: 'Monograph 01: Field Notes on Quiet Digital Craft',
        slug: 'monograph-01-field-notes',
        monthFolder: prevMonth,
        status: 'draft',
        excerpt: 'A preview of our upcoming cloth-bound volume documenting resilient typography and offline-first publishing.',
        editorMode: 'wysiwyg',
        contentMarkdown: '## Upcoming Print Release\n\nScheduled for next week. Includes full archival photography and open specifications.',
        contentHtml: '<h2>Upcoming Print Release</h2><p>Scheduled for next week. Includes full archival photography and open specifications linked to <a href="/about">About the Studio</a>.</p>',
        blocks: [],
        heroImage: DEFAULT_IMAGES.productBook,
        categoryIds: ['cat-editions', 'cat-arch'],
        tags: ['Monograph', 'Minimalism'],
        authorId: 'auth-claire',
        blueprintId: 'bp-editorial',
        customFields: {
          reading_time_min: 4,
          article_format: 'essay',
        },
        featured: false,
        paywall: {
          enabled: false,
          price: 0,
          currency: 'USD',
          previewExcerpt: '',
          paypalReceiver: 'payments@verselio.studio',
        },
        seo: {
          metaTitle: 'Monograph 01 Release Notes — Verselio',
          metaDescription: 'Cloth-bound hardcover monograph on quiet digital craft.',
          canonicalUrl: 'https://verselio.studio/posts/monograph-01-field-notes',
          noIndex: false,
          ogImage: DEFAULT_IMAGES.productBook,
          focusKeyword: 'minimalist architecture monograph',
        },
        workflow: {
          preCommitRewriteRule: 'none',
          revalidateOnPublish: true,
          notifyWebhookUrl: '',
        },
        revisions: [],
        revisionCounter: 1,
        createdAt: prevDate,
        updatedAt: now,
        views: 840,
      },
    ];

    const pages: PageEntry[] = [
      {
        id: 'page-home',
        type: 'page',
        title: 'Home',
        slug: 'index',
        monthFolder: currentMonth,
        status: 'published',
        excerpt: 'Verselio independent publishing journal & architectural monograph house.',
        editorMode: 'blocks',
        contentMarkdown: 'Welcome to the Verselio editorial edition. Browse our [About](/about) page or latest [Timber & Concrete](/posts/timber-concrete-morning-mist) essay.',
        contentHtml: '<p>Welcome to the Verselio editorial edition. Browse our <a href="/about">About</a> page or latest <a href="/posts/timber-concrete-morning-mist">Timber &amp; Concrete</a> essay.</p>',
        blocks: [
          { id: 'hp1', type: 'heading', data: { level: 2, text: 'Built for Permanence, Delivered in Milliseconds' } },
          { id: 'hp2', type: 'paragraph', data: { text: 'Every essay, gallery, and edition published here is compiled into clean HTML5 with zero tracking cookies and full post-quantum backup integrity.' } },
        ],
        heroImage: DEFAULT_IMAGES.heroArch,
        categoryIds: [],
        tags: [],
        authorId: 'auth-claire',
        blueprintId: 'bp-standard-page',
        customFields: { page_subtitle: 'Independent publishing powered by Verselio.', show_contact_callout: true, callout_label: 'Explore Editions' },
        seo: {
          metaTitle: 'Verselio Studio — Architecture & Resilient Publishing',
          metaDescription: 'Independent journal and monograph publisher powered by Verselio Flat-File CMS.',
          canonicalUrl: 'https://verselio.studio/',
          noIndex: false,
          ogImage: DEFAULT_IMAGES.heroArch,
          focusKeyword: 'verselio studio',
        },
        workflow: { preCommitRewriteRule: 'none', revalidateOnPublish: true, notifyWebhookUrl: '' },
        revisions: [],
        revisionCounter: 1,
        parentId: null,
        order: 0,
        template: 'landing',
        createdAt: prevDate,
        updatedAt: now,
        views: 9120,
      },
      {
        id: 'page-about',
        type: 'page',
        title: 'About the Studio',
        slug: 'about',
        monthFolder: currentMonth,
        status: 'published',
        excerpt: 'Our editorial principles, zero-cookie pledge, and studio team.',
        editorMode: 'markdown',
        contentMarkdown: '## Quiet Craft & Open Standards\n\nWe publish long-form architectural writing and cryptographic engineering notes without ad trackers, cookies, or database bloat. Review our [Security Standards](/security) or browse [Post-Quantum Flat-File Publishing](/posts/post-quantum-flat-file-publishing).',
        contentHtml: '<h2>Quiet Craft &amp; Open Standards</h2><p>We publish long-form architectural writing and cryptographic engineering notes without ad trackers, cookies, or database bloat.</p>',
        blocks: [],
        heroImage: DEFAULT_IMAGES.heroDesk,
        categoryIds: [],
        tags: [],
        authorId: 'auth-claire',
        blueprintId: 'bp-standard-page',
        customFields: { page_subtitle: 'Independent publishing without trackers.', show_contact_callout: true, callout_label: 'Contact Editorial' },
        seo: {
          metaTitle: 'About — Verselio Studio',
          metaDescription: 'Learn about our studio and flat-file publishing ethos.',
          canonicalUrl: 'https://verselio.studio/about',
          noIndex: false,
          ogImage: DEFAULT_IMAGES.heroDesk,
          focusKeyword: 'about verselio',
        },
        workflow: { preCommitRewriteRule: 'none', revalidateOnPublish: true, notifyWebhookUrl: '' },
        revisions: [],
        revisionCounter: 1,
        parentId: null,
        order: 1,
        template: 'default',
        createdAt: prevDate,
        updatedAt: now,
        views: 2740,
      },
      {
        id: 'page-security',
        type: 'page',
        title: 'Security & Privacy Pledge',
        slug: 'security',
        monthFolder: currentMonth,
        status: 'published',
        excerpt: 'GDPR, CCPA, and PECR compliance achieved natively with zero cookies and zero localStorage.',
        editorMode: 'markdown',
        contentMarkdown: '## Zero Cookies, Zero Local Storage\n\nThis publication sets **zero cookies** and stores **zero data in localStorage or sessionStorage**. All editorial archives are compressed and sealed with FIPS 203 ML-KEM-768 post-quantum encryption.',
        contentHtml: '<h2>Zero Cookies, Zero Local Storage</h2><p>This publication sets zero cookies and stores zero data in localStorage.</p>',
        blocks: [],
        heroImage: '',
        categoryIds: [],
        tags: ['Post-Quantum'],
        authorId: 'auth-julian',
        blueprintId: 'bp-standard-page',
        customFields: { page_subtitle: 'Privacy by architecture, not banners.', show_contact_callout: false },
        seo: {
          metaTitle: 'Security & Privacy — Verselio Studio',
          metaDescription: 'GDPR, CCPA, and PECR compliance without cookies or tracking.',
          canonicalUrl: 'https://verselio.studio/security',
          noIndex: false,
          ogImage: '',
          focusKeyword: 'zero cookie gdpr cms',
        },
        workflow: { preCommitRewriteRule: 'none', revalidateOnPublish: true, notifyWebhookUrl: '' },
        revisions: [],
        revisionCounter: 1,
        parentId: 'page-about',
        order: 2,
        template: 'default',
        createdAt: prevDate,
        updatedAt: now,
        views: 1580,
      },
      {
        id: 'page-404',
        type: 'page',
        title: '404 — Page Not Found',
        slug: '404',
        monthFolder: currentMonth,
        status: 'published',
        excerpt: 'The requested page could not be located on this static server.',
        editorMode: 'markdown',
        contentMarkdown: '## Entry Not Found\n\nThe URL you followed may have moved or been archived. Use the site search or return to [Home](/).',
        contentHtml: '<h2>Entry Not Found</h2><p>The URL you followed may have moved or been archived. Return to <a href="/">Home</a>.</p>',
        blocks: [],
        heroImage: '',
        categoryIds: [],
        tags: [],
        authorId: 'auth-claire',
        blueprintId: 'bp-standard-page',
        customFields: { page_subtitle: 'HTTP 404 Static Fallback Page' },
        seo: {
          metaTitle: '404 Not Found — Verselio Studio',
          metaDescription: 'Custom static 404 error page.',
          canonicalUrl: 'https://verselio.studio/404.html',
          noIndex: true,
          ogImage: '',
          focusKeyword: '',
        },
        workflow: { preCommitRewriteRule: 'none', revalidateOnPublish: false, notifyWebhookUrl: '' },
        revisions: [],
        revisionCounter: 1,
        parentId: null,
        order: 3,
        template: 'error-404',
        is404: true,
        createdAt: prevDate,
        updatedAt: now,
        views: 142,
      },
    ];

    const aliases: UrlAlias[] = [
      {
        id: 'alias-1',
        fromPath: '/studio-manifesto',
        toPath: '/about',
        entryId: 'page-about',
        entryType: 'page',
        createdAt: prevDate,
      },
    ];

    const media: MediaItem[] = this.createDefaultStartupMedia(now, prevDate);

    const galleries = this.createDefaultGalleries(now, prevDate);

    const menus: MenuCollection[] = [
      {
        id: 'menu-header',
        name: 'Primary Header Navigation',
        position: 'header',
        items: [
          { id: 'mi-1', label: 'Blog', linkType: 'blog', target: '/index', openInNewTab: false, order: 0 },
          { id: 'mi-2', label: 'About', linkType: 'page', target: '/about', openInNewTab: false, order: 1 },
          { id: 'mi-3', label: 'Security', linkType: 'page', target: '/security', openInNewTab: false, order: 2 },
          { id: 'mi-4', label: 'Editions Store', linkType: 'store', target: '/store', openInNewTab: false, order: 3 },
        ],
      },
      {
        id: 'menu-footer',
        name: 'Footer Legal & Feeds',
        position: 'footer',
        items: [
          { id: 'mf-1', label: 'RSS Feed', linkType: 'custom', target: '/rss.xml', openInNewTab: false, order: 0 },
          { id: 'mf-2', label: 'Zero-Cookie Privacy', linkType: 'page', target: '/security', openInNewTab: false, order: 1 },
          { id: 'mf-3', label: 'Sitemap', linkType: 'custom', target: '/sitemap.xml', openInNewTab: false, order: 2 },
        ],
      },
    ];

    const globals: GlobalsConfig = {
      footerColumns: [
        {
          id: 'fc-1',
          heading: 'Editorial',
          links: [
            { label: 'Architecture', url: '/categories/architecture' },
            { label: 'Static Web & Security', url: '/categories/static-web-security' },
            { label: 'RSS Feed', url: '/rss.xml' },
          ],
        },
        {
          id: 'fc-2',
          heading: 'Studio',
          links: [
            { label: 'About Verselio', url: '/about' },
            { label: 'Privacy & GDPR', url: '/security' },
            { label: 'Print Store', url: '/store' },
          ],
        },
      ],
      copyrightText: '© 2026 Verselio Studio. Compiled statically with zero cookies.',
      map: {
        enabled: true,
        label: 'Verselio Editorial Studio — Zurich',
        address: 'Limmatquai 84, 8001 Zürich, Switzerland',
        lat: 47.3724,
        lng: 8.5423,
        zoom: 14,
      },
      socialLinks: [
        { id: 'soc-1', network: 'github', label: 'GitHub', url: 'https://github.com/verselio' },
        { id: 'soc-2', network: 'mastodon', label: 'Mastodon', url: 'https://mastodon.social/@verselio' },
        { id: 'soc-3', network: 'rss', label: 'RSS 2.0', url: '/rss.xml' },
      ],
    };

    const fonts: FontsConfig = {
      displayFontId: 'font-jakarta',
      bodyFontId: 'font-public',
      monoFontId: 'font-jetbrains',
      baseSizePx: 16,
      lineHeight: 1.65,
      privacyLocalOnly: true,
      presets: [
        { id: 'font-jakarta', name: 'Plus Jakarta Sans', stack: '"Plus Jakarta Sans", system-ui, sans-serif', category: 'display', source: 'bundled-woff2', weights: '500, 600, 700' },
        { id: 'font-fraunces', name: 'Fraunces Editorial', stack: '"Fraunces", Georgia, serif', category: 'display', source: 'bundled-woff2', weights: '500, 600, 700' },
        { id: 'font-system-sans', name: 'System UI Native (0 KB)', stack: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', category: 'body', source: 'system-local', weights: '400, 600' },
        { id: 'font-public', name: 'Public Sans', stack: '"Public Sans", system-ui, sans-serif', category: 'body', source: 'bundled-woff2', weights: '400, 500, 600' },
        { id: 'font-jetbrains', name: 'JetBrains Mono', stack: '"JetBrains Mono", ui-monospace, monospace', category: 'mono', source: 'bundled-woff2', weights: '400, 500' },
      ],
    };

    const products: StoreProduct[] = [
      {
        id: 'prod-monograph-01',
        title: 'Minimalist Architecture Monograph / 01',
        slug: 'minimalist-architecture-monograph-01',
        price: 68,
        currency: 'USD',
        image: DEFAULT_IMAGES.productBook,
        description: '240-page linen-bound hardcover monograph printed on 150gsm archival matte stock, documenting 12 quiet timber and concrete pavilions.',
        sizes: ['Standard Hardcover', 'Collector Slipcase', 'Digital EPUB + PDF'],
        options: ['Unsigned', 'Signed by Claire Vasseur'],
        stock: 42,
        linkedPostId: 'post-forest-pavilion',
        active: true,
      },
      {
        id: 'prod-blueprint-folio',
        title: 'Archival Elevation Print Folio',
        slug: 'archival-elevation-print-folio',
        price: 115,
        currency: 'USD',
        image: DEFAULT_IMAGES.heroArch,
        description: 'Set of four A3 pigment prints on museum cotton rag paper, numbered and packed in a rigid charcoal clamshell portfolio.',
        sizes: ['A3 Portfolio', 'A2 Gallery Framed'],
        options: ['Warm White Rag', 'Natural Cotton'],
        stock: 18,
        linkedPostId: 'post-forest-pavilion',
        active: true,
      },
      {
        id: 'prod-pqc-handbook',
        title: 'Resilient Static Web Engineering Handbook (Digital)',
        slug: 'resilient-static-web-handbook',
        price: 34,
        currency: 'USD',
        image: DEFAULT_IMAGES.heroDesk,
        description: 'Practical field manual covering post-quantum flat-file vaults, Nginx/Apache hardening, and zero-cookie compliance. Instant digital download upon payment.',
        sizes: ['DRM-Free PDF + EPUB', 'Studio 5-Seat Digital Pack'],
        options: ['Instant Download', 'Includes Config Templates'],
        stock: 999,
        linkedPostId: 'post-pq-flatfile',
        isDigital: true,
        digitalFileName: 'Resilient-Static-Web-Handbook.pdf',
        digitalSummary: 'DRM-free PDF edition + Nginx/Apache/Caddy hardened config templates',
        active: true,
      },
      {
        id: 'prod-digital-starter-kit',
        title: 'Verselio Editorial Design System & UI Kit (Digital)',
        slug: 'verselio-editorial-design-kit',
        price: 29,
        currency: 'USD',
        image: DEFAULT_IMAGES.heroArch,
        description: 'Complete digital typography scale, architectural grid templates, and high-resolution studio textures delivered immediately after checkout.',
        sizes: ['Single Creator License', 'Agency Team License'],
        options: ['Instant ZIP / PDF Guide'],
        stock: 999,
        isDigital: true,
        digitalFileName: 'Verselio-Editorial-Design-Kit.pdf',
        digitalSummary: 'Design tokens reference PDF, Swiss grid layouts, and studio asset license',
        active: true,
      },
    ];

    const coupons: StoreCoupon[] = [
      { id: 'cpn-1', code: 'VERSELIO15', discountType: 'percent', value: 15, minSubtotal: 30, active: true },
      { id: 'cpn-2', code: 'STUDIO20', discountType: 'fixed', value: 20, minSubtotal: 100, active: true },
    ];

    const paymentGateways: PaymentGatewaysConfig = {
      stripe: { enabled: true, mode: 'test', label: 'Stripe Cards' },
      paypal: { enabled: true, merchantEmail: 'payments@verselio.studio', label: 'PayPal Express & Paywall' },
      applePay: { enabled: true, label: 'Apple Pay' },
      googlePay: { enabled: true, label: 'Google Pay' },
      sepaBank: { enabled: true, ibanMask: 'CH93 •••• •••• 0041', label: 'SEPA Instant Transfer' },
      klarna: { enabled: false, label: 'Klarna Pay Later' },
      shopify: {
        enabled: false,
        storeDomain: '',
        checkoutMode: 'cart-permalink',
        defaultVariantId: '',
        notePrefix: 'Verselio Store',
        label: 'Shopify Checkout',
      },
    };

    const orders: StoreOrder[] = [
      {
        id: 'ord-1001',
        invoiceNumber: 'INV-2026-001001',
        createdAt: prevDate,
        customerName: 'Henrik Lindqvist',
        customerEmail: 'henrik@nordicform.se',
        customerCompany: 'NordicForm Architects AB',
        shippingAddress: 'Sveavägen 44, 111 34 Stockholm, Sweden',
        items: [{ productId: 'prod-monograph-01', title: 'Minimalist Architecture Monograph / 01', size: 'Collector Slipcase', option: 'Signed by Claire Vasseur', quantity: 1, unitPrice: 68 }],
        couponCode: 'VERSELIO15',
        discount: 10.2,
        total: 57.8,
        currency: 'USD',
        gateway: 'Stripe Cards',
        status: 'fulfilled',
      },
    ];

    const themes: ThemeConfig[] = [
      {
        id: 'theme-swiss-editorial',
        name: 'Swiss Editorial Grid',
        description: 'Crisp high-contrast architectural layout with generous whitespace and hairline rules.',
        accentColor: '#2563eb',
        canvasColor: '#ffffff',
        surfaceColor: '#f8fafc',
        inkColor: '#0f172a',
        containerMaxWidth: '1140px',
        borderRadius: '6px',
        blocks: [
          { id: 'tb-1', type: 'navbar', label: 'Header Navigation', enabled: true, paddingY: 'compact', columns: 1, surface: 'canvas' },
          { id: 'tb-2', type: 'hero', label: 'Editorial Hero Feature', enabled: true, paddingY: 'spacious', columns: 2, surface: 'surface' },
          { id: 'tb-3', type: 'post-grid', label: 'Latest Essays Grid', enabled: true, paddingY: 'normal', columns: 3, surface: 'canvas' },
          { id: 'tb-4', type: 'store-shelf', label: 'Editions Storefront', enabled: true, paddingY: 'normal', columns: 3, surface: 'surface' },
          { id: 'tb-5', type: 'footer', label: 'Global Footer & Map', enabled: true, paddingY: 'normal', columns: 3, surface: 'contrast' },
        ],
        updatedAt: now,
      },
      {
        id: 'theme-minimal-broadsheet',
        name: 'Monochrome Broadsheet',
        description: 'Single-column reader-first typography for long-form essays and low-bandwidth servers.',
        accentColor: '#0f172a',
        canvasColor: '#fafafa',
        surfaceColor: '#ffffff',
        inkColor: '#111827',
        containerMaxWidth: '960px',
        borderRadius: '0px',
        blocks: [
          { id: 'tb2-1', type: 'navbar', label: 'Minimal Top Bar', enabled: true, paddingY: 'compact', columns: 1, surface: 'canvas' },
          { id: 'tb2-2', type: 'featured-split', label: 'Lead Feature Split', enabled: true, paddingY: 'normal', columns: 2, surface: 'surface' },
          { id: 'tb2-3', type: 'post-grid', label: 'Chronological Archive', enabled: true, paddingY: 'normal', columns: 2, surface: 'canvas' },
          { id: 'tb2-4', type: 'footer', label: 'Colophon Footer', enabled: true, paddingY: 'compact', columns: 2, surface: 'surface' },
        ],
        updatedAt: prevDate,
      },
    ];

    const plugins: PluginItem[] = this.createBuiltInPlugins();

    const groups: UserGroup[] = [
      {
        id: 'grp-admin',
        name: 'Administrator',
        description: 'Full access to flat-file vault, post-quantum keys, backups, plugins, users, and publishing.',
        permissions: {
          manage_posts: true,
          manage_pages: true,
          manage_media: true,
          manage_taxonomies: true,
          manage_store: true,
          manage_themes: true,
          manage_plugins: true,
          manage_backups: true,
          manage_users: true,
          manage_settings: true,
        },
      },
      {
        id: 'grp-editor',
        name: 'Editorial Director',
        description: 'Can create, publish, schedule, and manage posts, pages, media, and taxonomies.',
        permissions: {
          manage_posts: true,
          manage_pages: true,
          manage_media: true,
          manage_taxonomies: true,
          manage_store: false,
          manage_themes: true,
          manage_plugins: false,
          manage_backups: false,
          manage_users: false,
          manage_settings: false,
        },
      },
      {
        id: 'grp-author',
        name: 'Contributor',
        description: 'Can draft and revise assigned posts and upload media assets.',
        permissions: {
          manage_posts: true,
          manage_pages: false,
          manage_media: true,
          manage_taxonomies: false,
          manage_store: false,
          manage_themes: false,
          manage_plugins: false,
          manage_backups: false,
          manage_users: false,
          manage_settings: false,
        },
      },
    ];

    const users: UserAccount[] = [
      {
        id: 'usr-admin',
        username: 'admin',
        displayName: 'Claire Vasseur',
        email: 'claire@verselio.studio',
        groupId: 'grp-admin',
        active: true,
        lastLoginAt: now,
        createdAt: prevDate,
      },
      {
        id: 'usr-julian',
        username: 'jmercer',
        displayName: 'Julian Mercer',
        email: 'julian@verselio.studio',
        groupId: 'grp-editor',
        active: true,
        lastLoginAt: prevDate,
        createdAt: prevDate,
      },
    ];

    const siteSettings: SiteSettings = {
      siteName: 'Verselio Studio',
      tagline: 'Architecture, Typography & Resilient Static Publishing',
      siteUrl: 'https://verselio.studio',
      language: 'en-US',
      timezone: 'Europe/Zurich',
      postsPerPage: 12,
      rssEnabled: true,
      rssItemLimit: 20,
      rssImageWidth: 800,
      rssImageHeight: 450,
      seoDefaultTitlePattern: '{title} — {siteName}',
      seoDefaultDescription: 'Independent flat-file publication built with Verselio CMS.',
      robotsTxt: 'User-agent: *\nAllow: /\nSitemap: https://verselio.studio/sitemap.xml',
      gdprCompliantMode: true,
      ccpaCompliantMode: true,
      pecrCompliantMode: true,
      zeroCookiesEnforced: true,
      zeroLocalStorageEnforced: true,
      storeHidden: false,
      searchEnabled: true,
      showTagsAtPostEnd: true,
      showTagsAtPageEnd: true,
      postNavigationEnabled: true,
      postNavigationStyle: 'both',
      postNavigationShowTitles: true,
      plyrConfig: {
        version: '3.7.8-vsl',
        controls: ['play', 'progress', 'current-time', 'mute', 'volume', 'captions', 'settings', 'pip', 'fullscreen'],
        defaultSpeed: 1,
        autoplayMuted: false,
        captionsDefault: true,
        keyboardShortcuts: true,
      },
      lightboxConfig: {
        showCaptions: true,
        enableZoom: true,
        enableSlideshow: true,
        slideshowIntervalMs: 4000,
        showThumbnails: true,
        keyboardNav: true,
      },
    };

    const cmsSettings: CmsSettings = {
      controlPanelTheme: 'light',
      compressionMethod: 'gzip',
      compressionLevel: 6,
      monthlyFolderStorage: true,
      activeThemeId: 'theme-swiss-editorial',
      backupOnSave: true,
      backupScheduleValue: 6,
      backupScheduleUnit: 'hours',
      maxBackups: 10,
      minifyStaticHtml: true,
      stripObsoleteJs: true,
    };

    const securitySettings: SecuritySettings = {
      inactivityLockMinutes: 15,
      maxLoginAttempts: 5,
      lockoutDurationMinutes: 10,
      minPasswordLength: 10,
      requireUpperLowerNumberSymbol: true,
      pqAlgorithm: 'ML-KEM-768 + AES-256-GCM',
      kdfAlgorithm: 'scrypt-N32768-r8-p1',
      keyFingerprint: this.keyPair.fingerprint,
      lastKeyRotationAt: now,
    };

    const analytics: AnalyticsSnapshot = {
      dailyViews: [
        { date: 'Day -13', views: 1120, visitors: 740, staticHits: 1120 },
        { date: 'Day -12', views: 1380, visitors: 890, staticHits: 1380 },
        { date: 'Day -11', views: 1290, visitors: 830, staticHits: 1290 },
        { date: 'Day -10', views: 1640, visitors: 1090, staticHits: 1640 },
        { date: 'Day -9', views: 1920, visitors: 1240, staticHits: 1920 },
        { date: 'Day -8', views: 1780, visitors: 1180, staticHits: 1780 },
        { date: 'Day -7', views: 2150, visitors: 1410, staticHits: 2150 },
        { date: 'Day -6', views: 2390, visitors: 1590, staticHits: 2390 },
        { date: 'Day -5', views: 2210, visitors: 1480, staticHits: 2210 },
        { date: 'Day -4', views: 2680, visitors: 1760, staticHits: 2680 },
        { date: 'Day -3', views: 2940, visitors: 1930, staticHits: 2940 },
        { date: 'Day -2', views: 2810, visitors: 1850, staticHits: 2810 },
        { date: 'Yesterday', views: 3190, visitors: 2110, staticHits: 3190 },
        { date: 'Today', views: 3420, visitors: 2260, staticHits: 3420 },
      ],
      topPages: [
        { path: '/', title: 'Home', views: 9120, avgLoadMs: 14 },
        { path: '/posts/timber-concrete-morning-mist', title: 'Timber, Concrete & Morning Mist', views: 4820, avgLoadMs: 19 },
        { path: '/posts/post-quantum-flat-file-publishing', title: 'Post-Quantum Flat-File Publishing', views: 3690, avgLoadMs: 16 },
        { path: '/about', title: 'About the Studio', views: 2740, avgLoadMs: 12 },
        { path: '/security', title: 'Security & Privacy Pledge', views: 1580, avgLoadMs: 11 },
      ],
      storageStats: {
        rawBytes: 0,
        compressedBytes: 0,
        savingsPercent: 0,
        monthlyFolders: [],
        estimatedMemoryMb: 0,
      },
    };

    return {
      posts,
      pages,
      aliases,
      media,
      galleries,
      categories,
      tags,
      authors,
      blueprints,
      menus,
      globals,
      fonts,
      products,
      coupons,
      paymentGateways,
      orders,
      themes,
      postCardTemplates: getInitialPostCardTemplates(),
      animations,
      plugins,
      groups,
      users,
      siteSettings,
      cmsSettings,
      securitySettings,
      backups: [],
      analytics,
      pollLedger: {},
    };
  }

  private createBuiltInClickSoundMedia(now = new Date().toISOString()): MediaItem[] {
    return [
      {
        id: 'med-sfx-menu-click',
        title: 'UI Menu Tap (Warm Wood)',
        filename: 'sfx-menu-click.wav',
        url: '/api/media/sfx-menu-click',
        kind: 'audio',
        mimeType: 'audio/wav',
        sizeBytes: 6218,
        compressedBytes: 3120,
        category: 'Sound Effects',
        tags: ['sfx', 'ui', 'menu', 'click'],
        alt: 'Warm soft-wood tactile click sound effect for top-level navigation menus',
        caption: 'Built-in Menu Click SFX (140ms)',
        uploadedAt: now,
      },
      {
        id: 'med-sfx-submenu-click',
        title: 'UI Sub-Menu Chime (Glass)',
        filename: 'sfx-submenu-click.wav',
        url: '/api/media/sfx-submenu-click',
        kind: 'audio',
        mimeType: 'audio/wav',
        sizeBytes: 7100,
        compressedBytes: 3480,
        category: 'Sound Effects',
        tags: ['sfx', 'ui', 'submenu', 'chime'],
        alt: 'Airy two-step glass harmonic tap for dropdown and mega-menu sub-items',
        caption: 'Built-in Sub-Menu Click SFX (160ms)',
        uploadedAt: now,
      },
      {
        id: 'med-sfx-link-click',
        title: 'UI Link Pluck (Soft Crystal)',
        filename: 'sfx-link-click.wav',
        url: '/api/media/sfx-link-click',
        kind: 'audio',
        mimeType: 'audio/wav',
        sizeBytes: 5776,
        compressedBytes: 2890,
        category: 'Sound Effects',
        tags: ['sfx', 'ui', 'link', 'pluck'],
        alt: 'Subtle crystalline pluck sound effect for editorial links and anchors',
        caption: 'Built-in Link Click SFX (130ms)',
        uploadedAt: now,
      },
      {
        id: 'med-sfx-button-click',
        title: 'UI Button Snap (Tactile)',
        filename: 'sfx-button-click.wav',
        url: '/api/media/sfx-button-click',
        kind: 'audio',
        mimeType: 'audio/wav',
        sizeBytes: 7982,
        compressedBytes: 3920,
        category: 'Sound Effects',
        tags: ['sfx', 'ui', 'button', 'snap'],
        alt: 'Confident mechanical snap-click sound effect for CTA buttons and controls',
        caption: 'Built-in Button Click SFX (180ms)',
        uploadedAt: now,
      },
      {
        id: 'med-sfx-search-click',
        title: 'UI Search Ping (Radar)',
        filename: 'sfx-search-click.wav',
        url: '/api/media/sfx-search-click',
        kind: 'audio',
        mimeType: 'audio/wav',
        sizeBytes: 10186,
        compressedBytes: 4960,
        category: 'Sound Effects',
        tags: ['sfx', 'ui', 'search', 'ping'],
        alt: 'Crisp ascending dual-tone radar ping sound effect for search actions',
        caption: 'Built-in Search Click SFX (230ms)',
        uploadedAt: now,
      },
    ];
  }

  private createDefaultGalleries(
    now = new Date().toISOString(),
    prevDate = new Date(Date.now() - 86400 * 1000 * 14).toISOString()
  ): GalleryCollection[] {
    return [
      {
        id: 'gal-architecture-study',
        name: 'Timber & Concrete Study',
        slug: 'timber-concrete-study',
        description: 'Curated editorial photography featuring the forest concrete pavilion, north-light desk, and printed monograph.',
        category: 'Architecture',
        tags: ['architecture', 'editorial', 'lightbox'],
        columns: 3,
        mediaIds: ['med-arch', 'med-desk', 'med-book'],
        createdAt: prevDate,
        updatedAt: now,
      },
      {
        id: 'gal-studio-identity',
        name: 'Studio Identity & Print Editions',
        slug: 'studio-identity-print-editions',
        description: 'Visual identity emblem, hardcover edition photography, and editorial portrait set.',
        category: 'Brand',
        tags: ['brand', 'monograph', 'vector'],
        columns: 2,
        mediaIds: ['med-vector-mark', 'med-book', 'med-avatar'],
        createdAt: now,
        updatedAt: now,
      },
    ];
  }

  private ensureSeeded(): void {
    const configPath = safeResolve(this.dirs.config, 'site.vsl.pq');
    const collectionsPath = safeResolve(this.dirs.data, 'collections.vsl.pq');
    const configValid = fs.existsSync(configPath) && this.readEncryptedFile(configPath) !== null;
    const collectionsValid = fs.existsSync(collectionsPath) && this.readEncryptedFile(collectionsPath) !== null;

    if (!configValid || !collectionsValid) {
      // If existing vault files were sealed under a different/missing key, clear stale encrypted artifacts cleanly
      if (fs.existsSync(this.dirs.backups)) {
        fs.rmSync(this.dirs.backups, { recursive: true, force: true });
        fs.mkdirSync(this.dirs.backups, { recursive: true });
      }
      const authPath = safeResolve(this.dirs.config, 'auth.vsl.pq');
      if (fs.existsSync(authPath) && this.readEncryptedFile(authPath) === null) {
        fs.unlinkSync(authPath);
      }
      const payPath = safeResolve(this.dirs.config, 'payment-secrets.vsl.pq');
      if (fs.existsSync(payPath) && this.readEncryptedFile(payPath) === null) {
        fs.unlinkSync(payPath);
      }
      const seed = this.createInitialSeedState();
      this.persistAll(seed);
      this.createBackup('manual', seed);
    }
  }

  public persistAll(state: CmsStateBundle): void {
    const comp = state.cmsSettings.compressionMethod;
    const lvl = state.cmsSettings.compressionLevel;

    // 1. Global Separation: Content in monthly folders (content/YYYY-MM/)
    // Write current encrypted files first, then prune stale files so no window has an empty content tree
    const writtenContentPaths = new Set<string>();
    for (const post of state.posts) {
      const month = /^\d{4}-\d{2}$/.test(post.monthFolder) ? post.monthFolder : new Date().toISOString().slice(0, 7);
      const safeId = post.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const target = safeResolve(this.dirs.content, month, `post_${safeId}.vsl.pq`);
      this.writeEncryptedFile(target, post, comp, lvl);
      writtenContentPaths.add(target);
    }
    for (const page of state.pages) {
      const month = /^\d{4}-\d{2}$/.test(page.monthFolder) ? page.monthFolder : new Date().toISOString().slice(0, 7);
      const safeId = page.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const target = safeResolve(this.dirs.content, month, `page_${safeId}.vsl.pq`);
      this.writeEncryptedFile(target, page, comp, lvl);
      writtenContentPaths.add(target);
    }
    if (fs.existsSync(this.dirs.content)) {
      for (const monthEntry of fs.readdirSync(this.dirs.content, { withFileTypes: true })) {
        if (!monthEntry.isDirectory()) continue;
        const mDir = path.join(this.dirs.content, monthEntry.name);
        for (const fname of fs.readdirSync(mDir)) {
          if (!fname.endsWith('.vsl.pq')) continue;
          const full = path.join(mDir, fname);
          if (!writtenContentPaths.has(full)) {
            try { fs.unlinkSync(full); } catch { /* ignore */ }
          }
        }
        try {
          if (fs.readdirSync(mDir).length === 0) fs.rmdirSync(mDir);
        } catch { /* ignore */ }
      }
    }

    // 2. Global Separation: Themes in themes/
    const writtenThemePaths = new Set<string>();
    for (const theme of state.themes) {
      const safeId = theme.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const target = safeResolve(this.dirs.themes, `${safeId}.vsl.pq`);
      this.writeEncryptedFile(target, theme, comp, lvl);
      writtenThemePaths.add(target);
    }
    if (fs.existsSync(this.dirs.themes)) {
      for (const fname of fs.readdirSync(this.dirs.themes)) {
        if (!fname.endsWith('.vsl.pq')) continue;
        const full = path.join(this.dirs.themes, fname);
        if (!writtenThemePaths.has(full)) {
          try { fs.unlinkSync(full); } catch { /* ignore */ }
        }
      }
    }

    // 3. Global Separation: Plugins in plugins/
    this.writeEncryptedFile(safeResolve(this.dirs.plugins, 'registry.vsl.pq'), state.plugins, comp, lvl);

    // 4. Global Separation: Data in data/
    this.writeEncryptedFile(
      safeResolve(this.dirs.data, 'collections.vsl.pq'),
      {
        aliases: state.aliases,
        media: state.media,
        galleries: state.galleries ?? [],
        categories: state.categories,
        tags: state.tags,
        authors: state.authors,
        blueprints: state.blueprints,
        menus: state.menus,
        globals: state.globals,
        fonts: state.fonts,
        products: state.products,
        coupons: state.coupons,
        paymentGateways: state.paymentGateways,
        orders: state.orders,
        postCardTemplates: state.postCardTemplates ?? [],
        animations: state.animations,
        analytics: state.analytics,
        pollLedger: state.pollLedger ?? {},
      },
      comp,
      lvl
    );

    // 5. Global Separation: Config in config/
    this.writeEncryptedFile(
      safeResolve(this.dirs.config, 'site.vsl.pq'),
      {
        siteSettings: state.siteSettings,
        cmsSettings: state.cmsSettings,
        securitySettings: state.securitySettings,
        groups: state.groups,
        users: state.users,
      },
      comp,
      lvl
    );

    // Refresh storage metrics, bump monotonic vault version, and update cache
    state.analytics.storageStats = this.computeStorageStats();
    this.vaultVersion = Math.max(this.vaultVersion + 1, Date.now());
    this.stateCache = state;
  }

  public computeStorageStats(): AnalyticsSnapshot['storageStats'] {
    let rawBytes = 0;
    let compressedBytes = 0;
    const monthlyFolders: Array<{ month: string; files: number; bytes: number }> = [];

    const scanEnvelopeDir = (dir: string) => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          scanEnvelopeDir(full);
        } else if (entry.name.endsWith('.vsl.pq')) {
          try {
            const parsed = JSON.parse(fs.readFileSync(full, 'utf8')) as PqEnvelope;
            rawBytes += parsed.rawBytes || 0;
            compressedBytes += parsed.compressedBytes || 0;
          } catch {
            // ignore corrupted or non-envelope files
          }
        }
      }
    };

    scanEnvelopeDir(this.dirs.content);
    scanEnvelopeDir(this.dirs.themes);
    scanEnvelopeDir(this.dirs.plugins);
    scanEnvelopeDir(this.dirs.data);
    scanEnvelopeDir(this.dirs.config);

    if (fs.existsSync(this.dirs.content)) {
      for (const entry of fs.readdirSync(this.dirs.content, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          const mDir = path.join(this.dirs.content, entry.name);
          const files = fs.readdirSync(mDir).filter((f) => f.endsWith('.vsl.pq'));
          const bytes = files.reduce((sum, f) => sum + fs.statSync(path.join(mDir, f)).size, 0);
          monthlyFolders.push({ month: entry.name, files: files.length, bytes });
        }
      }
    }
    monthlyFolders.sort((a, b) => b.month.localeCompare(a.month));

    const savingsPercent = rawBytes > 0 ? Math.max(0, Math.round(((rawBytes - compressedBytes) / rawBytes) * 100)) : 0;
    const memMb = Math.round((process.memoryUsage().rss / (1024 * 1024)) * 10) / 10;

    return {
      rawBytes,
      compressedBytes,
      savingsPercent,
      monthlyFolders,
      estimatedMemoryMb: memMb,
    };
  }

  public listBackups(): BackupRecord[] {
    const manifestPath = safeResolve(this.dirs.backups, 'manifest.vsl.pq');
    const records = this.readEncryptedFile<BackupRecord[]>(manifestPath);
    return records ?? [];
  }

  public createBackup(reason: 'manual' | 'on-save' | 'scheduled', stateOverride?: CmsStateBundle): BackupRecord {
    const state = stateOverride ?? this.getState();
    const id = `bak-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const filename = `${id}.vsl.bak`;
    const filePath = safeResolve(this.dirs.backups, filename);
    const snapshotPayload = { ...state, backups: [] };
    const env = this.writeEncryptedFile(
      filePath,
      snapshotPayload,
      state.cmsSettings.compressionMethod,
      state.cmsSettings.compressionLevel
    );

    const record: BackupRecord = {
      id,
      filename,
      createdAt: new Date().toISOString(),
      reason,
      sizeBytes: env.compressedBytes,
      rawBytes: env.rawBytes,
      compressionRatio: env.rawBytes > 0 ? Math.round(((env.rawBytes - env.compressedBytes) / env.rawBytes) * 100) : 0,
      pqEncrypted: true,
    };

    const existing = this.listBackups();
    const updated = [record, ...existing];
    const maxCount = Math.max(1, state.cmsSettings.maxBackups || 10);

    // Rotate old backups beyond maxBackups
    const removed = updated.slice(maxCount);
    for (const old of removed) {
      const oldPath = safeResolve(this.dirs.backups, old.filename);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const kept = updated.slice(0, maxCount);
    this.writeEncryptedFile(safeResolve(this.dirs.backups, 'manifest.vsl.pq'), kept, 'gzip', 6);
    if (this.stateCache) {
      this.stateCache.backups = kept;
    }
    return record;
  }

  public restoreBackup(backupId: string): CmsStateBundle {
    const records = this.listBackups();
    const target = records.find((b) => b.id === backupId);
    if (!target) {
      throw new Error('Backup snapshot not found');
    }
    const filePath = safeResolve(this.dirs.backups, target.filename);
    const restoredRaw = this.readEncryptedFile<CmsStateBundle>(filePath);
    if (!restoredRaw) {
      throw new Error('Backup snapshot unreadable');
    }
    const { value: restored } = migrateLegacyBranding(restoredRaw);
    restored.galleries = Array.isArray(restored.galleries) ? restored.galleries : [];
    if (!Array.isArray(restored.themes) || restored.themes.length === 0) {
      restored.themes = this.createInitialSeedState().themes;
    }
    restored.backups = records;
    this.persistAll(restored);
    return this.getState();
  }

  public getBackupRawBuffer(backupId: string): { filename: string; buffer: Buffer } {
    const records = this.listBackups();
    const target = records.find((b) => b.id === backupId);
    if (!target) throw new Error('Backup not found');
    const filePath = safeResolve(this.dirs.backups, target.filename);
    return { filename: target.filename, buffer: fs.readFileSync(filePath) };
  }

  public getState(): CmsStateBundle {
    if (this.stateCache) {
      this.stateCache.analytics.storageStats = this.computeStorageStats();
      this.stateCache.backups = this.listBackups();
      return this.stateCache;
    }

    const posts: PostEntry[] = [];
    const pages: PageEntry[] = [];

    if (fs.existsSync(this.dirs.content)) {
      for (const monthEntry of fs.readdirSync(this.dirs.content, { withFileTypes: true })) {
        if (!monthEntry.isDirectory()) continue;
        const mDir = path.join(this.dirs.content, monthEntry.name);
        for (const f of fs.readdirSync(mDir)) {
          if (!f.endsWith('.vsl.pq')) continue;
          const item = this.readEncryptedFile<PostEntry | PageEntry>(path.join(mDir, f));
          if (!item) continue;
          if (item.type === 'post') posts.push(item);
          else pages.push(item);
        }
      }
    }

    const orderedPosts = sortPostsByOrder(posts);
    posts.length = 0;
    posts.push(...orderedPosts);
    pages.sort((a, b) => a.order - b.order);

    const themes: ThemeConfig[] = [];
    if (fs.existsSync(this.dirs.themes)) {
      for (const f of fs.readdirSync(this.dirs.themes)) {
        if (!f.endsWith('.vsl.pq')) continue;
        const t = this.readEncryptedFile<ThemeConfig>(path.join(this.dirs.themes, f));
        if (t) themes.push(t);
      }
    }

    const storedPlugins =
      this.readEncryptedFile<PluginItem[]>(safeResolve(this.dirs.plugins, 'registry.vsl.pq')) ?? [];
    const builtInPlugins = this.createBuiltInPlugins();
    const existingPluginIds = new Set(storedPlugins.map((p) => p.id));
    const plugins: PluginItem[] = [
      ...storedPlugins,
      ...builtInPlugins.filter((p) => !existingPluginIds.has(p.id)),
    ];
    const collections = this.readEncryptedFile<{
      aliases: UrlAlias[];
      media: MediaItem[];
      galleries?: GalleryCollection[];
      categories: CategoryItem[];
      tags: TagItem[];
      authors: AuthorItem[];
      blueprints: Blueprint[];
      menus: MenuCollection[];
      globals: GlobalsConfig;
      fonts: FontsConfig;
      products: StoreProduct[];
      coupons: StoreCoupon[];
      paymentGateways: PaymentGatewaysConfig;
      orders: StoreOrder[];
      postCardTemplates?: PostCardTemplate[];
      animations: AnimationProject[];
      analytics: AnalyticsSnapshot;
      pollLedger?: Record<string, PollLedgerEntry>;
    }>(safeResolve(this.dirs.data, 'collections.vsl.pq'));

    const config = this.readEncryptedFile<{
      siteSettings: SiteSettings;
      cmsSettings: CmsSettings;
      securitySettings: SecuritySettings;
      groups: UserGroup[];
      users: UserAccount[];
    }>(safeResolve(this.dirs.config, 'site.vsl.pq'));

    if (!collections || !config) {
      const seed = this.createInitialSeedState();
      this.persistAll(seed);
      return seed;
    }

    const defaultStartupMedia = this.createDefaultStartupMedia();
    const existingMediaIds = new Set((collections.media || []).map((m) => m.id));
    const existingMediaUrls = new Set((collections.media || []).map((m) => m.url));
    const hydratedMedia = [
      ...(collections.media || []),
      ...defaultStartupMedia.filter((m) => !existingMediaIds.has(m.id) && !existingMediaUrls.has(m.url)),
    ];

    const bundle: CmsStateBundle = {
      posts,
      pages,
      aliases: collections.aliases,
      media: hydratedMedia,
      galleries: Array.isArray(collections.galleries)
        ? collections.galleries
        : this.createDefaultGalleries(),
      categories: collections.categories,
      tags: collections.tags,
      authors: collections.authors,
      blueprints: collections.blueprints,
      menus: collections.menus,
      globals: collections.globals,
      fonts: collections.fonts,
      products: collections.products,
      coupons: collections.coupons,
      paymentGateways: {
        ...collections.paymentGateways,
        shopify: collections.paymentGateways?.shopify ?? {
          enabled: false,
          storeDomain: '',
          checkoutMode: 'cart-permalink',
          defaultVariantId: '',
          notePrefix: 'Verselio Store',
          label: 'Shopify Checkout',
        },
      },
      orders: collections.orders,
      themes: themes.length > 0 ? themes : this.createInitialSeedState().themes,
      postCardTemplates: Array.isArray(collections.postCardTemplates)
        ? collections.postCardTemplates
        : getInitialPostCardTemplates(),
      animations: collections.animations,
      plugins,
      groups: config.groups,
      users: config.users,
      siteSettings: config.siteSettings,
      cmsSettings: config.cmsSettings,
      securitySettings: {
        ...config.securitySettings,
        keyFingerprint: this.keyPair.fingerprint,
      },
      backups: this.listBackups(),
      analytics: {
        ...collections.analytics,
        storageStats: this.computeStorageStats(),
      },
      pollLedger: collections.pollLedger && typeof collections.pollLedger === 'object' ? collections.pollLedger : {},
    };

    const migrated = migrateLegacyBranding(bundle);
    if (migrated.changed) {
      this.persistAll(migrated.value);
      return migrated.value;
    }

    this.stateCache = migrated.value;
    return migrated.value;
  }

  private createBuiltInPlugins(): PluginItem[] {
    return [
      {
        id: 'plg-static-search',
        name: 'Fast Static Search Indexer',
        version: '2.4.0',
        author: 'Verselio Core',
        category: 'search',
        description: 'Builds a compressed JSON inverted index exported inside the static ZIP for millisecond client search.',
        enabled: true,
        config: { minQueryLength: 2, maxResults: 12, includeTags: true },
      },
      {
        id: 'plg-plyr-engine',
        name: 'Plyr HTML5 Media Engine',
        version: '3.7.8',
        author: 'Verselio Core',
        category: 'media',
        description: 'Updatable accessible HTML5 audio & video player with playback speed, captions, and keyboard controls.',
        enabled: true,
        config: { defaultSpeed: 1, captionsEnabled: true, seekStepSeconds: 10 },
      },
      {
        id: 'plg-core-lightbox',
        name: 'Core Lightbox Gallery',
        version: '1.9.2',
        author: 'Verselio Core',
        category: 'media',
        description: 'Zero-dependency HTML5 image gallery lightbox with zoom, captions, slideshow, and touch swipe.',
        enabled: true,
        config: { enableZoom: true, slideshowMs: 4000, showThumbnails: true },
      },
      {
        id: 'plg-flex-gallery',
        name: 'Flex Gallery Accordion',
        version: '1.0.0',
        author: 'Verselio Media',
        category: 'media',
        description: 'Interactive expanding flex-panel showcase block with smooth CSS transitions, hover/click expand, and vertical label strips.',
        enabled: true,
        config: { defaultHeightPx: 440, expandOnHover: true, showNumbers: true },
      },
      {
        id: 'plg-grid-mosaic',
        name: 'CSS Grid Mosaic Gallery',
        version: '1.0.0',
        author: 'Verselio Media',
        category: 'media',
        description: 'Responsive CSS Grid mosaic block supporting custom column counts, tile column/row spans, and caption overlays.',
        enabled: true,
        config: { defaultColumns: 4, defaultRowHeightPx: 170, defaultGapPx: 12 },
      },
      {
        id: 'plg-timeline',
        name: 'Scrollable Timeline Block',
        version: '1.0.0',
        author: 'Verselio Editorial',
        category: 'content',
        description: 'Customizable chronological timeline block supporting vertical or horizontal layouts and optional scroll containers.',
        enabled: true,
        config: { defaultOrientation: 'vertical', scrollableByDefault: true, defaultMaxHeightPx: 420 },
      },
      {
        id: 'plg-osm-map',
        name: 'OpenStreetMap Embed Block',
        version: '1.0.0',
        author: 'Verselio Geo',
        category: 'content',
        description: 'Zero-API-key OpenStreetMap interactive embed block with latitude/longitude marker, zoom, and custom height.',
        enabled: true,
        config: { defaultZoom: 13, defaultHeightPx: 380, showMarker: true },
      },
      {
        id: 'plg-charts',
        name: 'Interactive Charts & World Map Block',
        version: '4.6.0',
        author: 'Verselio Data',
        category: 'content',
        description: 'Interactive statistics & data visualizations: area, bar, bubble, doughnut, pie, line, mixed, polar area, radar, scatter, Sankey flow, Chord diagrams, and World Map visualizations.',
        enabled: true,
        config: { defaultHeightPx: 340, showLegend: true, showGrid: true },
      },
      {
        id: 'plg-rss-resizer',
        name: 'RSS 2.0 Resized Media Feed',
        version: '1.5.0',
        author: 'Verselio Core',
        category: 'seo',
        description: 'Generates standards-compliant rss.xml with title, description, and resized hero image enclosures.',
        enabled: true,
        config: { width: 800, height: 450, itemLimit: 20 },
      },
      {
        id: 'plg-paypal-paywall',
        name: 'PayPal Content Paywall',
        version: '1.3.1',
        author: 'Verselio Commerce',
        category: 'commerce',
        description: 'Gates premium posts behind a one-time PayPal unlock while keeping teaser excerpts crawlable.',
        enabled: true,
        config: { currency: 'USD', previewParagraphs: 1 },
      },
      {
        id: 'plg-gdpr-shield',
        name: 'Zero-Cookie GDPR / CCPA / PECR Shield',
        version: '3.0.0',
        author: 'Verselio Security',
        category: 'security',
        description: 'Strips third-party beacons, enforces zero cookies & zero localStorage, and injects strict CSP headers.',
        enabled: true,
        config: { strictCsp: true, stripReferrers: true },
      },
      {
        id: POPUP_PLUGIN_ID,
        name: 'Magnific Popup Manager',
        version: '1.2.0',
        author: 'Verselio Studio (Magnific-Popup)',
        category: 'content',
        description: 'Multi-popup overlay builder inspired by Magnific-Popup with custom dimensions, positioning, text/HTML/Markdown, CMS media (image/SVG/video/audio), timed or click-to-dismiss redirects, and 10 animations.',
        enabled: true,
        config: DEFAULT_POPUP_PLUGIN_CONFIG as unknown as Record<string, unknown>,
      },
      {
        id: TOP_TO_PAGE_PLUGIN_ID,
        name: 'Top to the Page',
        version: '1.0.0',
        author: 'Verselio UI',
        category: 'content',
        description: 'Configurable floating picture button that appears only upon reaching the bottom of a page and scrolls back to the top when clicked.',
        enabled: true,
        config: DEFAULT_TOP_TO_PAGE_CONFIG as unknown as Record<string, unknown>,
      },
      {
        id: TICKER_PLUGIN_ID,
        name: 'Ticker',
        version: '1.0.0',
        author: 'Verselio Editorial',
        category: 'content',
        description: 'Scrolling news ticker banner supporting text and links with configurable font, size, speed, position, and colors.',
        enabled: true,
        config: DEFAULT_TICKER_CONFIG as unknown as Record<string, unknown>,
      },
    ];
  }

  public updateState(mutator: (state: CmsStateBundle) => void, triggerSaveBackup = false): CmsStateBundle {
    const state = this.getState();
    mutator(state);
    this.persistAll(state);
    if (triggerSaveBackup && state.cmsSettings.backupOnSave) {
      this.createBackup('on-save', state);
    }
    this.refreshBackupScheduler();
    return this.getState();
  }

  public hashVoterIp(pollId: string, clientIp: string): string {
    const cleanIp = String(clientIp || 'unknown').trim().toLowerCase().replace(/^::ffff:/, '');
    return crypto
      .createHash('sha256')
      .update(`${this.keyPair.fingerprint}:poll:${pollId}:${cleanIp}`)
      .digest('hex');
  }

  public getPollPublicStatus(
    pollId: string,
    clientIp: string
  ): {
    pollId: string;
    question: string;
    counts: Record<string, number>;
    totalVotes: number;
    hasVoted: boolean;
    updatedAt: string;
  } {
    const state = this.getState();
    const entry = state.pollLedger?.[pollId];
    const ipHash = this.hashVoterIp(pollId, clientIp);
    const counts = entry?.counts ? { ...entry.counts } : {};
    const totalVotes = Object.values(counts).reduce((sum, n) => sum + Math.max(0, Number(n) || 0), 0);
    return {
      pollId,
      question: entry?.question || '',
      counts,
      totalVotes,
      hasVoted: Boolean(entry?.voterIpHashes?.includes(ipHash)),
      updatedAt: entry?.updatedAt || new Date().toISOString(),
    };
  }

  public savePollDefinition(
    pollId: string,
    question: string,
    options: PollOptionItem[],
    resetCounts = false
  ): { pollId: string; counts: Record<string, number>; totalVotes: number; updatedAt: string } {
    const cleanId = String(pollId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const now = new Date().toISOString();
    let countsOut: Record<string, number> = {};
    this.updateState((s) => {
      if (!s.pollLedger) s.pollLedger = {};
      const prev = s.pollLedger[cleanId];
      const nextCounts: Record<string, number> = {};
      for (const opt of options) {
        const oid = String(opt?.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
        if (!oid) continue;
        nextCounts[oid] = resetCounts ? 0 : Math.max(0, Number(prev?.counts?.[oid]) || 0);
      }
      s.pollLedger[cleanId] = {
        pollId: cleanId,
        question: String(question || prev?.question || '').slice(0, 200),
        counts: nextCounts,
        voterIpHashes: resetCounts ? [] : Array.isArray(prev?.voterIpHashes) ? [...prev.voterIpHashes] : [],
        createdAt: prev?.createdAt || now,
        updatedAt: now,
      };
      countsOut = { ...nextCounts };
    });
    const totalVotes = Object.values(countsOut).reduce((sum, n) => sum + n, 0);
    return { pollId: cleanId, counts: countsOut, totalVotes, updatedAt: now };
  }

  public syncPollBlocksIntoLedger(state: CmsStateBundle, blocks: ContentBlock[] | undefined): void {
    if (!Array.isArray(blocks) || blocks.length === 0) return;
    if (!state.pollLedger) state.pollLedger = {};
    const now = new Date().toISOString();
    const walk = (list: ContentBlock[] | undefined) => {
      if (!Array.isArray(list)) return;
      for (const blk of list) {
        if (!blk) continue;
        if (blk.type === 'poll' && blk.data?.pollBlock?.pollId) {
          const p = blk.data.pollBlock;
          const cleanId = String(p.pollId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
          if (!cleanId) continue;
          const prev = state.pollLedger![cleanId];
          const nextCounts: Record<string, number> = {};
          for (const opt of p.options || []) {
            nextCounts[opt.id] = Math.max(0, Number(prev?.counts?.[opt.id]) || 0);
          }
          state.pollLedger![cleanId] = {
            pollId: cleanId,
            question: p.question || prev?.question || '',
            counts: nextCounts,
            voterIpHashes: Array.isArray(prev?.voterIpHashes) ? [...prev.voterIpHashes] : [],
            createdAt: prev?.createdAt || now,
            updatedAt: now,
          };
        }
        if (blk.type === 'layout_grid' && blk.data?.layoutGrid?.columns) {
          for (const col of blk.data.layoutGrid.columns) walk(col.blocks);
        }
        if (blk.type === 'resizable_box' && blk.data?.resizableBox?.blocks) {
          walk(blk.data.resizableBox.blocks);
        }
        if (blk.type === 'tabs' && blk.data?.tabsBlock?.tabs) {
          for (const tab of blk.data.tabsBlock.tabs) walk(tab.blocks);
        }
      }
    };
    walk(blocks);
  }

  public recordPollVote(
    pollId: string,
    optionId: string,
    clientIp: string,
    meta?: { question?: string; options?: PollOptionItem[] }
  ): {
    accepted: boolean;
    alreadyVoted: boolean;
    pollId: string;
    votedOptionId?: string;
    counts: Record<string, number>;
    totalVotes: number;
    updatedAt: string;
  } {
    const cleanPollId = String(pollId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const cleanOptId = String(optionId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    const ipHash = this.hashVoterIp(cleanPollId, clientIp);
    const now = new Date().toISOString();

    let accepted = false;
    let alreadyVoted = false;
    let countsOut: Record<string, number> = {};

    this.updateState((s) => {
      if (!s.pollLedger) s.pollLedger = {};
      let entry = s.pollLedger[cleanPollId];
      if (!entry) {
        const initCounts: Record<string, number> = {};
        if (Array.isArray(meta?.options)) {
          for (const o of meta.options) {
            const oid = String(o?.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
            if (oid) initCounts[oid] = 0;
          }
        }
        if (!(cleanOptId in initCounts)) initCounts[cleanOptId] = 0;
        entry = {
          pollId: cleanPollId,
          question: String(meta?.question || '').slice(0, 200),
          counts: initCounts,
          voterIpHashes: [],
          createdAt: now,
          updatedAt: now,
        };
        s.pollLedger[cleanPollId] = entry;
      }

      if (entry.voterIpHashes.includes(ipHash)) {
        alreadyVoted = true;
        countsOut = { ...entry.counts };
        return;
      }

      if (Array.isArray(meta?.options)) {
        for (const o of meta.options) {
          const oid = String(o?.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
          if (oid && !(oid in entry.counts)) entry.counts[oid] = 0;
        }
      }
      entry.counts[cleanOptId] = (Number(entry.counts[cleanOptId]) || 0) + 1;
      entry.voterIpHashes.push(ipHash);
      entry.updatedAt = now;
      accepted = true;
      countsOut = { ...entry.counts };
    });

    const totalVotes = Object.values(countsOut).reduce((sum, n) => sum + Math.max(0, Number(n) || 0), 0);
    return {
      accepted,
      alreadyVoted,
      pollId: cleanPollId,
      votedOptionId: accepted ? cleanOptId : undefined,
      counts: countsOut,
      totalVotes,
      updatedAt: now,
    };
  }

  public saveUploadedMediaBuffer(
    filename: string,
    rawBuf: Buffer,
    maxBytes = 24 * 1024 * 1024
  ): { url: string; sizeBytes: number; storedFilename: string } {
    const cleanBase = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const ext = path.extname(cleanBase).toLowerCase();
    const allowedExtensions = new Set([
      '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg',
      '.mp4', '.webm', '.ogg', '.ogv', '.mov', '.m4v', '.mkv', '.avi', '.mp3', '.wav', '.m4a', '.flac',
      '.pdf', '.txt', '.csv', '.json', '.lottie', '.epub', '.zip',
    ]);
    if (!ext || !allowedExtensions.has(ext)) {
      throw new Error(`Unsupported or unsafe file extension "${ext || '(none)'}".`);
    }
    let buf: Buffer = rawBuf;
    if (buf.length === 0) {
      throw new Error('Uploaded file is empty.');
    }
    if (buf.length > maxBytes) {
      throw new Error(`Uploaded file exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`);
    }
    if (ext === '.svg') {
      const sanitizedSvg = sanitizeSvgMarkup(buf.toString('utf8'));
      buf = Buffer.from(sanitizedSvg, 'utf8');
    } else if (ext === '.json') {
      // Validate well-formed JSON so malformed payloads are rejected
      try {
        JSON.parse(buf.toString('utf8'));
      } catch {
        throw new Error('Invalid JSON / Lottie file payload.');
      }
    } else if (ext === '.lottie') {
      // dotLottie (.lottie) is either a ZIP container (PK\x03\x04) or raw Lottie JSON
      const isZip = buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b;
      if (!isZip) {
        try {
          JSON.parse(buf.toString('utf8'));
        } catch {
          throw new Error('Invalid .lottie archive (expected dotLottie ZIP or Lottie JSON).');
        }
      }
    }
    const uniqueName = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}_${cleanBase}`;
    const dest = safeResolve(this.dirs.media, uniqueName);
    fs.writeFileSync(dest, buf);
    return {
      url: `/api/media/file/${encodeURIComponent(uniqueName)}`,
      sizeBytes: buf.length,
      storedFilename: uniqueName,
    };
  }

  public saveUploadedMedia(filename: string, base64Data: string): { url: string; sizeBytes: number } {
    const stripped = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const buf: Buffer = Buffer.from(stripped, 'base64');
    const saved = this.saveUploadedMediaBuffer(filename, buf, 10 * 1024 * 1024);
    return {
      url: saved.url,
      sizeBytes: saved.sizeBytes,
    };
  }

  public resetAnalytics(): CmsStateBundle {
    return this.updateState((state) => {
      state.analytics = resetStaticDeliveryAnalytics(state.analytics);
    });
  }

  public resolveMediaFile(filename: string): string {
    const cleanName = path.basename(filename);
    return safeResolve(this.dirs.media, cleanName);
  }

  public refreshBackupScheduler(): void {
    if (this.scheduledTimer) {
      clearInterval(this.scheduledTimer);
      this.scheduledTimer = null;
    }
    const state = this.getState();
    const val = Math.max(1, state.cmsSettings.backupScheduleValue || 6);
    const ms =
      state.cmsSettings.backupScheduleUnit === 'minutes'
        ? val * 60 * 1000
        : val * 60 * 60 * 1000;

    // Keep timer unref'd so Node process / unit tests exit cleanly
    this.scheduledTimer = setInterval(() => {
      try {
        this.createBackup('scheduled');
      } catch {
        // silent background rotation guard
      }
    }, Math.min(ms, 24 * 60 * 60 * 1000));
    this.scheduledTimer.unref?.();
  }
}
