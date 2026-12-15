import React, { useMemo, useState } from 'react';
import {
  Download,
  Image as ImageIcon,
  QrCode,
  Sparkles,
  Wifi,
  UserSquare2,
  Mail,
  Phone,
  Bitcoin,
  Link as LinkIcon,
  Type,
  Check,
} from 'lucide-react';
import type {
  MediaItem,
  QrAnimationStyle,
  QrCodeConfig,
  QrDotStyle,
  QrEyeStyle,
  QrFrameStyle,
  QrPayloadType,
} from '../types/cms';
import { normalizeQrCodeConfig, renderQrCodeSvg } from '../utils/qrStudio';

interface QrCodeBlockEditorProps {
  value?: QrCodeConfig;
  media: MediaItem[];
  onChange: (next: QrCodeConfig) => void;
}

const PAYLOAD_TABS: Array<{ id: QrPayloadType; label: string; icon: React.ReactNode }> = [
  { id: 'url', label: 'URL', icon: <LinkIcon className="w-3.5 h-3.5" /> },
  { id: 'text', label: 'Text', icon: <Type className="w-3.5 h-3.5" /> },
  { id: 'wifi', label: 'Wi-Fi', icon: <Wifi className="w-3.5 h-3.5" /> },
  { id: 'vcard', label: 'vCard', icon: <UserSquare2 className="w-3.5 h-3.5" /> },
  { id: 'email', label: 'Email', icon: <Mail className="w-3.5 h-3.5" /> },
  { id: 'phone', label: 'Phone', icon: <Phone className="w-3.5 h-3.5" /> },
  { id: 'crypto', label: 'Crypto', icon: <Bitcoin className="w-3.5 h-3.5" /> },
];

const DOT_STYLES: Array<{ id: QrDotStyle; label: string }> = [
  { id: 'square', label: 'Classic Square' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'dots', label: 'Circular Dots' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'classy', label: 'Classy Leaf' },
];

const EYE_STYLES: Array<{ id: QrEyeStyle; label: string }> = [
  { id: 'square', label: 'Square' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'circle', label: 'Circle' },
  { id: 'leaf', label: 'Leaf' },
];

const FRAME_STYLES: Array<{ id: QrFrameStyle; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'card', label: 'Studio Card' },
  { id: 'badge-bottom', label: 'Bottom Badge' },
  { id: 'ticket', label: 'Editorial Ticket' },
  { id: 'minimal-border', label: 'Minimal Frame' },
];

const ANIM_STYLES: Array<{ id: QrAnimationStyle; label: string }> = [
  { id: 'none', label: 'Static' },
  { id: 'scan-laser', label: 'Scan Laser' },
  { id: 'float', label: 'Gentle Float' },
  { id: 'pulse-ring', label: 'Pulse Ring' },
  { id: 'shimmer', label: 'Specular Shimmer' },
  { id: 'tilt-3d', label: '3D Hover Tilt' },
];

export const QrCodeBlockEditor: React.FC<QrCodeBlockEditorProps> = ({ value, media, onChange }) => {
  const cfg = useMemo(() => normalizeQrCodeConfig(value), [value]);
  const [showLogoPicker, setShowLogoPicker] = useState(false);
  const [downloadedMsg, setDownloadedMsg] = useState('');

  const rendered = useMemo(() => renderQrCodeSvg(cfg, 'admin-qr-preview'), [cfg]);
  const imageMedia = useMemo(
    () => media.filter((m) => m.kind === 'image' || m.kind === 'vector' || m.kind === 'animated'),
    [media]
  );

  const patch = (next: Partial<QrCodeConfig>) => {
    onChange(normalizeQrCodeConfig({ ...cfg, ...next }));
  };

  const downloadSvg = () => {
    const blob = new Blob([rendered.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verselio-qr-${cfg.payloadType}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    setDownloadedMsg('SVG exported');
    window.setTimeout(() => setDownloadedMsg(''), 2000);
  };

  const downloadPng = () => {
    const svgBlob = new Blob([rendered.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const scale = 2;
      canvas.width = cfg.sizePx * scale;
      canvas.height = cfg.sizePx * scale;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = cfg.bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) return;
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `verselio-qr-${cfg.payloadType}.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1200);
          setDownloadedMsg('PNG exported');
          window.setTimeout(() => setDownloadedMsg(''), 2000);
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <QrCode className="w-4 h-4 text-[var(--accent)]" />
          <span className="text-xs font-semibold text-[var(--ink)]">QR Code Generator Studio</span>
          <span className="text-[11px] font-mono text-[var(--muted)]">
            v{rendered.version} · {rendered.moduleCount}×{rendered.moduleCount} · ECC {rendered.errorCorrection}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {downloadedMsg && (
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mr-1">
              <Check className="w-3 h-3" /> {downloadedMsg}
            </span>
          )}
          <button
            type="button"
            onClick={downloadSvg}
            className="btn-secondary px-2.5 py-1 text-[11px]"
          >
            <Download className="w-3 h-3" /> SVG
          </button>
          <button
            type="button"
            onClick={downloadPng}
            className="btn-secondary px-2.5 py-1 text-[11px]"
          >
            <Download className="w-3 h-3" /> PNG
          </button>
        </div>
      </div>

      {/* Payload Type Selector */}
      <div className="flex flex-wrap gap-1.5">
        {PAYLOAD_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => patch({ payloadType: t.id })}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 border transition-colors ${
              cfg.payloadType === t.id
                ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                : 'bg-[var(--canvas)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Controls */}
        <div className="lg:col-span-7 space-y-3">
          {/* Dynamic Payload Fields */}
          <div className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] space-y-2.5">
            {cfg.payloadType === 'url' && (
              <div>
                <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Target URL</label>
                <input
                  type="url"
                  value={cfg.value}
                  onChange={(e) => patch({ value: e.target.value })}
                  placeholder="https://example.com/edition"
                  className="input-base text-xs font-mono"
                />
              </div>
            )}

            {cfg.payloadType === 'text' && (
              <div>
                <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Encoded Text / Complex Payload</label>
                <textarea
                  rows={3}
                  value={cfg.value}
                  onChange={(e) => patch({ value: e.target.value })}
                  placeholder="Enter any multi-line text, serial token, or structured URI..."
                  className="input-base text-xs font-mono"
                />
              </div>
            )}

            {cfg.payloadType === 'wifi' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Wi-Fi SSID</label>
                  <input
                    value={cfg.wifiSsid || ''}
                    onChange={(e) => patch({ wifiSsid: e.target.value })}
                    placeholder="StudioGuest"
                    className="input-base text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Password</label>
                  <input
                    value={cfg.wifiPassword || ''}
                    onChange={(e) => patch({ wifiPassword: e.target.value })}
                    placeholder="••••••••"
                    className="input-base text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Security</label>
                  <select
                    value={cfg.wifiEncryption || 'WPA'}
                    onChange={(e) => patch({ wifiEncryption: e.target.value as QrCodeConfig['wifiEncryption'] })}
                    className="input-base text-xs"
                  >
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Open (No Password)</option>
                  </select>
                </div>
              </div>
            )}

            {cfg.payloadType === 'vcard' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={cfg.vcardName || ''}
                  onChange={(e) => patch({ vcardName: e.target.value })}
                  placeholder="Full Name"
                  className="input-base text-xs"
                />
                <input
                  value={cfg.vcardOrg || ''}
                  onChange={(e) => patch({ vcardOrg: e.target.value })}
                  placeholder="Organization"
                  className="input-base text-xs"
                />
                <input
                  value={cfg.vcardPhone || ''}
                  onChange={(e) => patch({ vcardPhone: e.target.value })}
                  placeholder="Phone (+41...)"
                  className="input-base text-xs"
                />
                <input
                  value={cfg.vcardEmail || ''}
                  onChange={(e) => patch({ vcardEmail: e.target.value })}
                  placeholder="Email"
                  className="input-base text-xs"
                />
                <input
                  value={cfg.vcardUrl || ''}
                  onChange={(e) => patch({ vcardUrl: e.target.value })}
                  placeholder="Website URL"
                  className="input-base text-xs sm:col-span-2"
                />
              </div>
            )}

            {cfg.payloadType === 'email' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={cfg.value}
                  onChange={(e) => patch({ value: e.target.value })}
                  placeholder="hello@verselio.studio"
                  className="input-base text-xs"
                />
                <input
                  value={cfg.emailSubject || ''}
                  onChange={(e) => patch({ emailSubject: e.target.value })}
                  placeholder="Email Subject"
                  className="input-base text-xs"
                />
              </div>
            )}

            {cfg.payloadType === 'phone' && (
              <input
                value={cfg.value}
                onChange={(e) => patch({ value: e.target.value })}
                placeholder="+41 44 555 0192"
                className="input-base text-xs font-mono"
              />
            )}

            {cfg.payloadType === 'crypto' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={cfg.cryptoScheme || 'bitcoin'}
                  onChange={(e) => patch({ cryptoScheme: e.target.value as QrCodeConfig['cryptoScheme'] })}
                  className="input-base text-xs"
                >
                  <option value="bitcoin">Bitcoin (BTC)</option>
                  <option value="ethereum">Ethereum (ETH)</option>
                  <option value="solana">Solana (SOL)</option>
                </select>
                <input
                  value={cfg.value}
                  onChange={(e) => patch({ value: e.target.value })}
                  placeholder="Wallet Address"
                  className="input-base text-xs font-mono"
                />
                <input
                  value={cfg.cryptoAmount || ''}
                  onChange={(e) => patch({ cryptoAmount: e.target.value })}
                  placeholder="Amount (optional)"
                  className="input-base text-xs font-mono"
                />
              </div>
            )}
          </div>

          {/* Geometry, Colors, Error Correction */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Dot Pattern</label>
              <select
                value={cfg.dotStyle}
                onChange={(e) => patch({ dotStyle: e.target.value as QrDotStyle })}
                className="input-base text-xs"
              >
                {DOT_STYLES.map((d) => (
                  <option key={d.id} value={d.id}>{d.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Finder Eyes</label>
              <select
                value={cfg.eyeStyle}
                onChange={(e) => patch({ eyeStyle: e.target.value as QrEyeStyle })}
                className="input-base text-xs"
              >
                {EYE_STYLES.map((e) => (
                  <option key={e.id} value={e.id}>{e.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Error Correction</label>
              <select
                value={cfg.errorCorrection}
                onChange={(e) => patch({ errorCorrection: e.target.value as QrCodeConfig['errorCorrection'] })}
                className="input-base text-xs"
              >
                <option value="L">L (7% Low)</option>
                <option value="M">M (15% Medium)</option>
                <option value="Q">Q (25% Quartile)</option>
                <option value="H">H (30% High / Logo)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Animation</label>
              <select
                value={cfg.animation}
                onChange={(e) => patch({ animation: e.target.value as QrAnimationStyle })}
                className="input-base text-xs"
              >
                {ANIM_STYLES.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Color Palette */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end">
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Foreground</label>
              <input
                type="color"
                value={cfg.fgColor}
                onChange={(e) => patch({ fgColor: e.target.value })}
                className="h-9 w-full rounded border border-[var(--border)] bg-[var(--canvas)] cursor-pointer p-0.5"
              />
            </div>
            <div>
              <label className="flex items-center justify-between text-[11px] font-medium text-[var(--muted)] mb-1">
                <span>Gradient End</span>
                <input
                  type="checkbox"
                  checked={cfg.useGradient}
                  onChange={(e) => patch({ useGradient: e.target.checked })}
                  aria-label="Enable QR gradient"
                />
              </label>
              <input
                type="color"
                value={cfg.fgGradientTo || '#2563eb'}
                disabled={!cfg.useGradient}
                onChange={(e) => patch({ fgGradientTo: e.target.value })}
                className="h-9 w-full rounded border border-[var(--border)] bg-[var(--canvas)] cursor-pointer p-0.5 disabled:opacity-40"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Finder Eyes</label>
              <input
                type="color"
                value={cfg.eyeColor}
                onChange={(e) => patch({ eyeColor: e.target.value })}
                className="h-9 w-full rounded border border-[var(--border)] bg-[var(--canvas)] cursor-pointer p-0.5"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Background</label>
              <input
                type="color"
                value={cfg.bgColor}
                onChange={(e) => patch({ bgColor: e.target.value })}
                className="h-9 w-full rounded border border-[var(--border)] bg-[var(--canvas)] cursor-pointer p-0.5"
              />
            </div>
          </div>

          {/* Embedded Center Picture / Logo */}
          <div className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--ink)] flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[var(--accent)]" /> Center Picture / Brand Logo
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLogoPicker((s) => !s)}
                  className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                >
                  {showLogoPicker ? 'Hide Media Library' : 'Pick from Media Library'}
                </button>
                {cfg.logoUrl && (
                  <button
                    type="button"
                    onClick={() => patch({ logoUrl: '' })}
                    className="text-[11px] text-rose-500 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={cfg.logoUrl || ''}
                onChange={(e) => patch({ logoUrl: e.target.value })}
                placeholder="Logo image URL or pick from library..."
                className="input-base text-xs sm:col-span-2"
              />
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-[var(--muted)] whitespace-nowrap">Size {cfg.logoSizePct}%</label>
                <input
                  type="range"
                  min={12}
                  max={28}
                  value={cfg.logoSizePct}
                  onChange={(e) => patch({ logoSizePct: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
            </div>
            {showLogoPicker && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-2 border-t border-[var(--border)] max-h-36 overflow-y-auto">
                {imageMedia.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      patch({ logoUrl: m.url, errorCorrection: 'H' });
                      setShowLogoPicker(false);
                    }}
                    className="group relative aspect-square rounded border border-[var(--border)] overflow-hidden hover:border-[var(--accent)]"
                    title={m.title}
                  >
                    <img src={m.url} alt={m.alt || m.title} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Frame, Size & Alignment */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Frame Style</label>
              <select
                value={cfg.frameStyle}
                onChange={(e) => patch({ frameStyle: e.target.value as QrFrameStyle })}
                className="input-base text-xs"
              >
                {FRAME_STYLES.map((f) => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Frame Label</label>
              <input
                value={cfg.frameLabel}
                onChange={(e) => patch({ frameLabel: e.target.value })}
                placeholder="SCAN ME"
                className="input-base text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Size ({cfg.sizePx}px)</label>
              <input
                type="range"
                min={140}
                max={420}
                step={10}
                value={cfg.sizePx}
                onChange={(e) => patch({ sizePx: Number(e.target.value) })}
                className="w-full mt-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Alignment</label>
              <select
                value={cfg.align}
                onChange={(e) => patch({ align: e.target.value as QrCodeConfig['align'] })}
                className="input-base text-xs"
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
          </div>

          <input
            value={cfg.caption || ''}
            onChange={(e) => patch({ caption: e.target.value })}
            placeholder="Optional caption displayed beneath the QR code..."
            className="input-base text-xs"
          />
        </div>

        {/* Live QR Preview */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-5 rounded-xl bg-[var(--canvas)] border border-[var(--border)]">
          <div
            className={`vsl-qr-card vsl-qr-frame-${cfg.frameStyle} vsl-qr-anim-${cfg.animation} relative inline-flex flex-col items-center p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-transform duration-300`}
            style={{ maxWidth: '100%' }}
          >
            <div className="relative overflow-hidden rounded-lg">
              <div
                className="max-w-full [&>svg]:max-w-full [&>svg]:h-auto [&>svg]:block"
                dangerouslySetInnerHTML={{ __html: rendered.svg }}
              />
              {cfg.animation === 'scan-laser' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-90 animate-pulse"
                  style={{ top: '50%', boxShadow: `0 0 12px ${cfg.eyeColor}` }}
                />
              )}
            </div>
            {cfg.frameStyle !== 'none' && cfg.frameLabel && (
              <div
                className="mt-3 px-3 py-1 rounded-md text-[11px] font-bold tracking-wider uppercase text-white"
                style={{ backgroundColor: cfg.eyeColor }}
              >
                {cfg.frameLabel}
              </div>
            )}
          </div>
          {cfg.caption && (
            <p className="mt-2.5 text-xs text-[var(--muted)] text-center">{cfg.caption}</p>
          )}
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
            <Sparkles className="w-3 h-3 text-[var(--accent)]" />
            <span>ISO/IEC 18004 scannable vector · {cfg.animation}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
