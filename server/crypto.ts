import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { ml_kem768 } from '@noble/post-quantum/ml-kem.js';

export interface PqKeyPair {
  publicKey: Uint8Array;
  secretKey: Uint8Array;
  fingerprint: string;
}

export interface PqEnvelope {
  v: 'vsl-pq1';
  alg: 'ML-KEM-768+AES-256-GCM';
  comp: 'gzip' | 'brotli';
  kemCt: string; // base64 ML-KEM-768 ciphertext
  iv: string;    // base64 12-byte GCM IV
  tag: string;   // base64 16-byte GCM auth tag
  data: string;  // base64 ciphertext of compressed bytes
  rawBytes: number;
  compressedBytes: number;
}

export function deriveDeterministicPqKeyPair(masterSeed: string): PqKeyPair {
  // Derive deterministic 64-byte seed for ML-KEM-768 keygen using HKDF-SHA512
  const seedBuf = Buffer.from(
    crypto.hkdfSync(
      'sha512',
      Buffer.from(masterSeed, 'utf8'),
      Buffer.from('verselio-pq-mlkem768-salt-v1', 'utf8'),
      Buffer.from('verselio-vault-keypair', 'utf8'),
      64
    )
  );
  const { publicKey, secretKey } = ml_kem768.keygen(new Uint8Array(seedBuf));
  const fingerprint = crypto
    .createHash('sha256')
    .update(publicKey)
    .digest('hex')
    .slice(0, 24)
    .toUpperCase()
    .match(/.{1,4}/g)!
    .join('-');
  return { publicKey, secretKey, fingerprint };
}

export function compressBuffer(buf: Buffer, method: 'gzip' | 'brotli' = 'gzip', level = 6): Buffer {
  if (method === 'brotli') {
    return zlib.brotliCompressSync(buf, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: Math.min(11, Math.max(1, level)),
      },
    });
  }
  return zlib.gzipSync(buf, { level: Math.min(9, Math.max(1, level)) });
}

export function decompressBuffer(buf: Buffer, method: 'gzip' | 'brotli' = 'gzip'): Buffer {
  return method === 'brotli' ? zlib.brotliDecompressSync(buf) : zlib.gunzipSync(buf);
}

export function pqEncryptJson(
  payload: unknown,
  publicKey: Uint8Array,
  method: 'gzip' | 'brotli' = 'gzip',
  level = 6
): PqEnvelope {
  const rawBuf = Buffer.from(JSON.stringify(payload), 'utf8');
  const compressedBuf = compressBuffer(rawBuf, method, level);

  // Post-Quantum FIPS 203 ML-KEM-768 encapsulation -> 32-byte shared secret
  const { cipherText, sharedSecret } = ml_kem768.encapsulate(publicKey);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(sharedSecret), iv);
  cipher.setAAD(Buffer.from(`vsl-pq1:${method}`, 'utf8'));

  const encrypted = Buffer.concat([cipher.update(compressedBuf), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    v: 'vsl-pq1',
    alg: 'ML-KEM-768+AES-256-GCM',
    comp: method,
    kemCt: Buffer.from(cipherText).toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64'),
    rawBytes: rawBuf.length,
    compressedBytes: compressedBuf.length,
  };
}

export function pqDecryptJson<T>(envelope: PqEnvelope, secretKey: Uint8Array): T {
  if (!envelope || envelope.v !== 'vsl-pq1') {
    throw new Error('Invalid Verselio PQ envelope header');
  }
  const kemCt = new Uint8Array(Buffer.from(envelope.kemCt, 'base64'));
  const sharedSecret = ml_kem768.decapsulate(kemCt, secretKey);

  const iv = Buffer.from(envelope.iv, 'base64');
  const tag = Buffer.from(envelope.tag, 'base64');
  const data = Buffer.from(envelope.data, 'base64');

  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(sharedSecret), iv);
  decipher.setAAD(Buffer.from(`vsl-pq1:${envelope.comp}`, 'utf8'));
  decipher.setAuthTag(tag);

  const compressed = Buffer.concat([decipher.update(data), decipher.final()]);
  const raw = decompressBuffer(compressed, envelope.comp);
  return JSON.parse(raw.toString('utf8')) as T;
}

export type PaymentSecretGateway = 'stripe' | 'paypal' | 'shopify';

export interface PqGatewaySecretEnvelope {
  v: 'vsl-pq-pay1';
  alg: 'ML-KEM-768+AES-256-GCM';
  gateway: PaymentSecretGateway;
  kemCt: string;
  iv: string;
  tag: string;
  data: string;
  sealedAt: string;
}

/**
 * Seals a single payment gateway secret (Stripe, PayPal, or Shopify) using
 * FIPS 203 ML-KEM-768 + AES-256-GCM with domain-separated AAD and immediate
 * zeroization of ephemeral key material.
 */
export function pqEncryptGatewaySecret(
  gateway: PaymentSecretGateway,
  plaintext: string,
  publicKey: Uint8Array
): PqGatewaySecretEnvelope {
  const secretBuf = Buffer.from(plaintext, 'utf8');
  const { cipherText, sharedSecret } = ml_kem768.encapsulate(publicKey);
  const sharedBuf = Buffer.from(sharedSecret);
  try {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', sharedBuf, iv);
    cipher.setAAD(Buffer.from(`vsl-pq-pay1:${gateway}`, 'utf8'));
    const encrypted = Buffer.concat([cipher.update(secretBuf), cipher.final()]);
    const tag = cipher.getAuthTag();
    return {
      v: 'vsl-pq-pay1',
      alg: 'ML-KEM-768+AES-256-GCM',
      gateway,
      kemCt: Buffer.from(cipherText).toString('base64'),
      iv: iv.toString('base64'),
      tag: tag.toString('base64'),
      data: encrypted.toString('base64'),
      sealedAt: new Date().toISOString(),
    };
  } finally {
    secretBuf.fill(0);
    sharedBuf.fill(0);
    sharedSecret.fill(0);
  }
}

/**
 * Ephemerally decapsulates a sealed payment gateway secret solely for the
 * duration of an active payment transaction and zeroes intermediate buffers.
 */
export function pqDecryptGatewaySecret(
  envelope: PqGatewaySecretEnvelope,
  expectedGateway: PaymentSecretGateway,
  secretKey: Uint8Array
): string {
  if (!envelope || envelope.v !== 'vsl-pq-pay1' || envelope.gateway !== expectedGateway) {
    throw new Error(`Invalid or mismatched PQ payment envelope for ${expectedGateway}`);
  }
  const kemCt = new Uint8Array(Buffer.from(envelope.kemCt, 'base64'));
  const sharedSecret = ml_kem768.decapsulate(kemCt, secretKey);
  const sharedBuf = Buffer.from(sharedSecret);
  let decryptedBuf: Buffer | null = null;
  try {
    const iv = Buffer.from(envelope.iv, 'base64');
    const tag = Buffer.from(envelope.tag, 'base64');
    const data = Buffer.from(envelope.data, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', sharedBuf, iv);
    decipher.setAAD(Buffer.from(`vsl-pq-pay1:${expectedGateway}`, 'utf8'));
    decipher.setAuthTag(tag);
    decryptedBuf = Buffer.concat([decipher.update(data), decipher.final()]);
    return decryptedBuf.toString('utf8');
  } finally {
    sharedBuf.fill(0);
    sharedSecret.fill(0);
    if (decryptedBuf) decryptedBuf.fill(0);
  }
}

function deriveTxHmacKey(secretKey: Uint8Array): Buffer {
  return Buffer.from(
    crypto.hkdfSync(
      'sha256',
      Buffer.from(secretKey),
      Buffer.from('verselio-tx-hmac-salt-v1', 'utf8'),
      Buffer.from('verselio-payment-transaction-integrity', 'utf8'),
      32
    )
  );
}

export function signTransactionPayload(payload: string, secretKey: Uint8Array): string {
  const key = deriveTxHmacKey(secretKey);
  try {
    return crypto.createHmac('sha256', key).update(payload, 'utf8').digest('hex');
  } finally {
    key.fill(0);
  }
}

export function verifyTransactionSignature(
  payload: string,
  signature: string,
  secretKey: Uint8Array
): boolean {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = signTransactionPayload(payload, secretKey);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signature, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface PasswordHashRecord {
  alg: 'scrypt-N32768-r8-p1';
  salt: string;
  hash: string;
}

export function hashPassword(password: string): PasswordHashRecord {
  const salt = crypto.randomBytes(24).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return {
    alg: 'scrypt-N32768-r8-p1',
    salt,
    hash: derived.toString('hex'),
  };
}

export function verifyPassword(password: string, record: PasswordHashRecord): boolean {
  if (!password || !record?.salt || !record?.hash) return false;
  const derived = crypto.scryptSync(password, record.salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  const stored = Buffer.from(record.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function validatePasswordStrength(
  password: string,
  minLength = 10,
  requireComplexity = true
): { valid: boolean; score: number; errors: string[] } {
  const errors: string[] = [];
  let score = 0;

  if (password.length >= minLength) score += 25;
  else errors.push(`At least ${minLength} characters required`);

  if (password.length >= 16) score += 15;

  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNum = /\d/.test(password);
  const hasSym = /[^A-Za-z0-9]/.test(password);

  if (hasUpper) score += 15;
  if (hasLower) score += 15;
  if (hasNum) score += 15;
  if (hasSym) score += 15;

  if (requireComplexity) {
    if (!hasUpper) errors.push('Include an uppercase letter');
    if (!hasLower) errors.push('Include a lowercase letter');
    if (!hasNum) errors.push('Include a number');
    if (!hasSym) errors.push('Include a symbol');
  }

  return {
    valid: errors.length === 0,
    score: Math.min(100, score),
    errors,
  };
}

export interface BruteForceRecord {
  attempts: number;
  lockedUntil: number;
}

export class BruteForceGuard {
  private map = new Map<string, BruteForceRecord>();

  check(key: string): { allowed: boolean; retryAfterSec: number; attempts: number } {
    const now = Date.now();
    const rec = this.map.get(key);
    if (!rec) return { allowed: true, retryAfterSec: 0, attempts: 0 };
    if (rec.lockedUntil > now) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((rec.lockedUntil - now) / 1000),
        attempts: rec.attempts,
      };
    }
    if (rec.lockedUntil > 0 && rec.lockedUntil <= now) {
      this.map.delete(key);
      return { allowed: true, retryAfterSec: 0, attempts: 0 };
    }
    return { allowed: true, retryAfterSec: 0, attempts: rec.attempts };
  }

  recordFailure(
    key: string,
    maxAttempts: number,
    lockoutMinutes: number
  ): { locked: boolean; remainingAttempts: number; retryAfterSec: number } {
    const current = this.map.get(key) ?? { attempts: 0, lockedUntil: 0 };
    current.attempts += 1;
    if (current.attempts >= maxAttempts) {
      current.lockedUntil = Date.now() + lockoutMinutes * 60 * 1000;
      this.map.set(key, current);
      return {
        locked: true,
        remainingAttempts: 0,
        retryAfterSec: lockoutMinutes * 60,
      };
    }
    this.map.set(key, current);
    return {
      locked: false,
      remainingAttempts: Math.max(0, maxAttempts - current.attempts),
      retryAfterSec: 0,
    };
  }

  recordSuccess(key: string): void {
    this.map.delete(key);
  }
}
