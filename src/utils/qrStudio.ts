import QRCode from 'qrcode';
import type {
  QrAnimationStyle,
  QrCodeConfig,
  QrDotStyle,
  QrEyeStyle,
  QrFrameStyle,
  QrPayloadType,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor, sanitizeUrl } from './security';

const VALID_PAYLOADS = new Set<QrPayloadType>(['url', 'text', 'wifi', 'vcard', 'email', 'phone', 'crypto']);
const VALID_DOTS = new Set<QrDotStyle>(['square', 'rounded', 'dots', 'diamond', 'classy']);
const VALID_EYES = new Set<QrEyeStyle>(['square', 'rounded', 'circle', 'leaf']);
const VALID_ANIMS = new Set<QrAnimationStyle>(['none', 'scan-laser', 'float', 'pulse-ring', 'shimmer', 'tilt-3d']);
const VALID_FRAMES = new Set<QrFrameStyle>(['none', 'card', 'badge-bottom', 'ticket', 'minimal-border']);
const VALID_ECC = new Set(['L', 'M', 'Q', 'H']);

function clamp(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function createDefaultQrCodeConfig(): QrCodeConfig {
  return {
    payloadType: 'url',
    value: 'https://verselio.studio',
    wifiSsid: '',
    wifiPassword: '',
    wifiEncryption: 'WPA',
    vcardName: 'Verselio Editorial Studio',
    vcardOrg: 'Verselio Studio',
    vcardPhone: '+41 44 555 0192',
    vcardEmail: 'hello@verselio.studio',
    vcardUrl: 'https://verselio.studio',
    emailSubject: 'Editorial Inquiry',
    cryptoScheme: 'bitcoin',
    cryptoAmount: '',
    errorCorrection: 'H',
    sizePx: 260,
    marginModules: 3,
    fgColor: '#0f172a',
    fgGradientTo: '#2563eb',
    useGradient: true,
    bgColor: '#ffffff',
    eyeColor: '#2563eb',
    dotStyle: 'rounded',
    eyeStyle: 'rounded',
    logoUrl: '',
    logoSizePct: 22,
    logoRounded: true,
    logoBgColor: '#ffffff',
    frameStyle: 'badge-bottom',
    frameLabel: 'SCAN TO EXPLORE',
    caption: '',
    animation: 'scan-laser',
    align: 'center',
  };
}

export function normalizeQrCodeConfig(raw?: Partial<QrCodeConfig>): QrCodeConfig {
  const base = createDefaultQrCodeConfig();
  const r = raw || {};
  return {
    payloadType: VALID_PAYLOADS.has(r.payloadType as QrPayloadType) ? (r.payloadType as QrPayloadType) : base.payloadType,
    value: typeof r.value === 'string' ? r.value.slice(0, 1200) : base.value,
    wifiSsid: typeof r.wifiSsid === 'string' ? r.wifiSsid.slice(0, 120) : '',
    wifiPassword: typeof r.wifiPassword === 'string' ? r.wifiPassword.slice(0, 120) : '',
    wifiEncryption: r.wifiEncryption === 'WEP' || r.wifiEncryption === 'nopass' ? r.wifiEncryption : 'WPA',
    vcardName: typeof r.vcardName === 'string' ? r.vcardName.slice(0, 120) : base.vcardName,
    vcardOrg: typeof r.vcardOrg === 'string' ? r.vcardOrg.slice(0, 120) : base.vcardOrg,
    vcardPhone: typeof r.vcardPhone === 'string' ? r.vcardPhone.slice(0, 60) : base.vcardPhone,
    vcardEmail: typeof r.vcardEmail === 'string' ? r.vcardEmail.slice(0, 120) : base.vcardEmail,
    vcardUrl: typeof r.vcardUrl === 'string' ? r.vcardUrl.slice(0, 240) : base.vcardUrl,
    emailSubject: typeof r.emailSubject === 'string' ? r.emailSubject.slice(0, 140) : base.emailSubject,
    cryptoScheme: r.cryptoScheme === 'ethereum' || r.cryptoScheme === 'solana' ? r.cryptoScheme : 'bitcoin',
    cryptoAmount: typeof r.cryptoAmount === 'string' ? r.cryptoAmount.slice(0, 40) : '',
    errorCorrection: VALID_ECC.has(String(r.errorCorrection))
      ? (r.errorCorrection as QrCodeConfig['errorCorrection'])
      : base.errorCorrection,
    sizePx: Math.round(clamp(r.sizePx, 140, 520, base.sizePx)),
    marginModules: Math.round(clamp(r.marginModules, 1, 8, base.marginModules)),
    fgColor: sanitizeCssColor(r.fgColor || base.fgColor, base.fgColor),
    fgGradientTo: sanitizeCssColor(r.fgGradientTo || base.fgGradientTo || '#2563eb', '#2563eb'),
    useGradient: Boolean(r.useGradient),
    bgColor: sanitizeCssColor(r.bgColor || base.bgColor, base.bgColor),
    eyeColor: sanitizeCssColor(r.eyeColor || base.eyeColor, base.eyeColor),
    dotStyle: VALID_DOTS.has(r.dotStyle as QrDotStyle) ? (r.dotStyle as QrDotStyle) : base.dotStyle,
    eyeStyle: VALID_EYES.has(r.eyeStyle as QrEyeStyle) ? (r.eyeStyle as QrEyeStyle) : base.eyeStyle,
    logoUrl: typeof r.logoUrl === 'string' ? r.logoUrl.trim().slice(0, 600) : '',
    logoSizePct: Math.round(clamp(r.logoSizePct, 12, 28, base.logoSizePct)),
    logoRounded: r.logoRounded !== false,
    logoBgColor: sanitizeCssColor(r.logoBgColor || '#ffffff', '#ffffff'),
    frameStyle: VALID_FRAMES.has(r.frameStyle as QrFrameStyle) ? (r.frameStyle as QrFrameStyle) : base.frameStyle,
    frameLabel: typeof r.frameLabel === 'string' ? r.frameLabel.slice(0, 48) : base.frameLabel,
    caption: typeof r.caption === 'string' ? r.caption.slice(0, 180) : '',
    animation: VALID_ANIMS.has(r.animation as QrAnimationStyle) ? (r.animation as QrAnimationStyle) : base.animation,
    align: r.align === 'left' || r.align === 'right' ? r.align : 'center',
  };
}

function escapeWifiField(s: string): string {
  return s.replace(/([\\;,:"])/g, '\\$1');
}

export function buildQrPayloadString(cfg: QrCodeConfig): string {
  switch (cfg.payloadType) {
    case 'wifi': {
      const ssid = escapeWifiField(cfg.wifiSsid || 'StudioWiFi');
      const pass = escapeWifiField(cfg.wifiPassword || '');
      const enc = cfg.wifiEncryption || 'WPA';
      return `WIFI:T:${enc};S:${ssid};P:${pass};;`;
    }
    case 'vcard': {
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${(cfg.vcardName || 'Verselio Studio').replace(/\r?\n/g, ' ')}`,
      ];
      if (cfg.vcardOrg) lines.push(`ORG:${cfg.vcardOrg.replace(/\r?\n/g, ' ')}`);
      if (cfg.vcardPhone) lines.push(`TEL:${cfg.vcardPhone.replace(/\r?\n/g, ' ')}`);
      if (cfg.vcardEmail) lines.push(`EMAIL:${cfg.vcardEmail.replace(/\r?\n/g, ' ')}`);
      if (cfg.vcardUrl) lines.push(`URL:${cfg.vcardUrl.replace(/\r?\n/g, ' ')}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }
    case 'email': {
      const addr = (cfg.value || 'hello@verselio.studio').trim();
      const subj = cfg.emailSubject ? `?subject=${encodeURIComponent(cfg.emailSubject)}` : '';
      return `mailto:${addr}${subj}`;
    }
    case 'phone': {
      const tel = (cfg.value || '+41445550192').replace(/[^\d+]/g, '');
      return `tel:${tel}`;
    }
    case 'crypto': {
      const scheme = cfg.cryptoScheme || 'bitcoin';
      const addr = (cfg.value || 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh').trim();
      const amt = cfg.cryptoAmount?.trim();
      return amt ? `${scheme}:${addr}?amount=${encodeURIComponent(amt)}` : `${scheme}:${addr}`;
    }
    case 'text':
      return cfg.value.trim() || 'Verselio Studio';
    case 'url':
    default:
      return cfg.value.trim() || 'https://verselio.studio';
  }
}

function isFinderCell(row: number, col: number, size: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= size - 7;
  const inBottomLeft = row >= size - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function renderFinderEye(x: number, y: number, eyeStyle: QrEyeStyle, eyeColor: string, bgColor: string): string {
  const outerRx = eyeStyle === 'circle' ? 3.5 : eyeStyle === 'rounded' ? 1.6 : eyeStyle === 'leaf' ? 2.2 : 0;
  const innerRx = eyeStyle === 'circle' ? 2.5 : eyeStyle === 'rounded' ? 1.1 : eyeStyle === 'leaf' ? 1.4 : 0;
  const coreRx = eyeStyle === 'circle' ? 1.5 : eyeStyle === 'rounded' ? 0.7 : eyeStyle === 'leaf' ? 0.9 : 0;

  if (eyeStyle === 'leaf') {
    return `<g>
      <path d="M${x + 2.2},${y} H${x + 7} V${y + 4.8} Q${x + 7},${y + 7} ${x + 4.8},${y + 7} H${x} V${y + 2.2} Q${x},${y} ${x + 2.2},${y} Z" fill="${eyeColor}" />
      <rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="1.2" fill="${bgColor}" />
      <rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9" fill="${eyeColor}" />
    </g>`;
  }

  return `<g>
    <rect x="${x}" y="${y}" width="7" height="7" rx="${outerRx}" fill="${eyeColor}" />
    <rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="${innerRx}" fill="${bgColor}" />
    <rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${coreRx}" fill="${eyeColor}" />
  </g>`;
}

export interface RenderedQrSvg {
  svg: string;
  payload: string;
  version: number;
  moduleCount: number;
  errorCorrection: QrCodeConfig['errorCorrection'];
}

export function renderQrCodeSvg(rawCfg?: Partial<QrCodeConfig>, uid = 'vslqr'): RenderedQrSvg {
  const cfg = normalizeQrCodeConfig(rawCfg);
  const payload = buildQrPayloadString(cfg);
  // If user embeds a center logo, auto-upgrade ECC to at least 'Q' (prefer 'H') for scan reliability
  const effectiveEcc: QrCodeConfig['errorCorrection'] =
    cfg.logoUrl && (cfg.errorCorrection === 'L' || cfg.errorCorrection === 'M') ? 'H' : cfg.errorCorrection;

  let qr: ReturnType<typeof QRCode.create>;
  try {
    qr = QRCode.create(payload, { errorCorrectionLevel: effectiveEcc });
  } catch {
    qr = QRCode.create(payload.slice(0, 200) || 'https://verselio.studio', { errorCorrectionLevel: 'M' });
  }

  const count = qr.modules.size;
  const margin = cfg.marginModules;
  const viewSize = count + margin * 2;
  const gradId = `${uid.replace(/[^a-zA-Z0-9_-]/g, '')}-grad`;
  const clipId = `${uid.replace(/[^a-zA-Z0-9_-]/g, '')}-logo-clip`;
  const fillRef = cfg.useGradient ? `url(#${gradId})` : cfg.fgColor;

  // Center logo clear-zone (in module coordinates)
  const hasLogo = Boolean(cfg.logoUrl);
  const logoSpan = hasLogo ? Math.max(4, Math.round((count * cfg.logoSizePct) / 100)) : 0;
  const logoStart = Math.floor((count - logoSpan) / 2);
  const logoEnd = logoStart + logoSpan;

  const moduleShapes: string[] = [];
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!qr.modules.get(row, col)) continue;
      if (isFinderCell(row, col, count)) continue;
      if (hasLogo && row >= logoStart && row < logoEnd && col >= logoStart && col < logoEnd) {
        continue;
      }
      const x = col + margin;
      const y = row + margin;
      if (cfg.dotStyle === 'dots') {
        moduleShapes.push(`<circle cx="${(x + 0.5).toFixed(2)}" cy="${(y + 0.5).toFixed(2)}" r="0.43" />`);
      } else if (cfg.dotStyle === 'rounded') {
        moduleShapes.push(`<rect x="${(x + 0.06).toFixed(2)}" y="${(y + 0.06).toFixed(2)}" width="0.88" height="0.88" rx="0.28" />`);
      } else if (cfg.dotStyle === 'diamond') {
        moduleShapes.push(
          `<polygon points="${(x + 0.5).toFixed(2)},${(y + 0.04).toFixed(2)} ${(x + 0.96).toFixed(2)},${(y + 0.5).toFixed(2)} ${(x + 0.5).toFixed(2)},${(y + 0.96).toFixed(2)} ${(x + 0.04).toFixed(2)},${(y + 0.5).toFixed(2)}" />`
        );
      } else if (cfg.dotStyle === 'classy') {
        moduleShapes.push(
          `<path d="M${(x + 0.42).toFixed(2)},${(y + 0.06).toFixed(2)} H${(x + 0.94).toFixed(2)} V${(y + 0.58).toFixed(2)} Q${(x + 0.94).toFixed(2)},${(y + 0.94).toFixed(2)} ${(x + 0.58).toFixed(2)},${(y + 0.94).toFixed(2)} H${(x + 0.06).toFixed(2)} V${(y + 0.42).toFixed(2)} Q${(x + 0.06).toFixed(2)},${(y + 0.06).toFixed(2)} ${(x + 0.42).toFixed(2)},${(y + 0.06).toFixed(2)} Z" />`
        );
      } else {
        moduleShapes.push(`<rect x="${x}" y="${y}" width="1.02" height="1.02" />`);
      }
    }
  }

  const eyes = [
    renderFinderEye(margin, margin, cfg.eyeStyle, cfg.eyeColor, cfg.bgColor),
    renderFinderEye(margin + count - 7, margin, cfg.eyeStyle, cfg.eyeColor, cfg.bgColor),
    renderFinderEye(margin, margin + count - 7, cfg.eyeStyle, cfg.eyeColor, cfg.bgColor),
  ].join('');

  let logoMarkup = '';
  let logoDefs = '';
  if (hasLogo) {
    const safeLogo = sanitizeUrl(cfg.logoUrl || '');
    if (safeLogo && safeLogo !== '#') {
      const lx = margin + logoStart;
      const ly = margin + logoStart;
      const pad = 0.55;
      const bgRx = cfg.logoRounded ? logoSpan * 0.24 : 0.4;
      const imgRx = cfg.logoRounded ? (logoSpan - pad * 2) * 0.24 : 0.2;
      logoDefs = `<clipPath id="${clipId}"><rect x="${(lx + pad).toFixed(2)}" y="${(ly + pad).toFixed(2)}" width="${(logoSpan - pad * 2).toFixed(2)}" height="${(logoSpan - pad * 2).toFixed(2)}" rx="${imgRx.toFixed(2)}" /></clipPath>`;
      logoMarkup = `<g>
        <rect x="${lx}" y="${ly}" width="${logoSpan}" height="${logoSpan}" rx="${bgRx.toFixed(2)}" fill="${cfg.logoBgColor}" stroke="${cfg.eyeColor}" stroke-opacity="0.22" stroke-width="0.24" />
        <image href="${escapeHtml(safeLogo)}" x="${(lx + pad).toFixed(2)}" y="${(ly + pad).toFixed(2)}" width="${(logoSpan - pad * 2).toFixed(2)}" height="${(logoSpan - pad * 2).toFixed(2)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})" />
      </g>`;
    }
  }

  const gradDef = cfg.useGradient
    ? `<linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${cfg.fgColor}" /><stop offset="100%" stop-color="${cfg.fgGradientTo || cfg.fgColor}" /></linearGradient>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewSize} ${viewSize}" width="${cfg.sizePx}" height="${cfg.sizePx}" role="img" aria-label="QR code for ${escapeHtml(payload.slice(0, 80))}" shape-rendering="geometricPrecision">
    <defs>${gradDef}${logoDefs}</defs>
    <rect width="${viewSize}" height="${viewSize}" fill="${cfg.bgColor}" />
    <g fill="${fillRef}">${moduleShapes.join('')}</g>
    ${eyes}
    ${logoMarkup}
  </svg>`;

  return {
    svg,
    payload,
    version: qr.version,
    moduleCount: count,
    errorCorrection: effectiveEcc,
  };
}
