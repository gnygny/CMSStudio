import React from 'react';
import {
  Columns,
  Globe,
  Maximize2,
  Minus,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import type {
  ContentBlock,
  ContentBlockType,
  CtaButtonAnimation,
  CtaButtonConfig,
  CtaButtonShadow,
  CtaButtonShape,
  HrSeparatorConfig,
  HrSeparatorStyle,
  LayoutGridConfig,
  LayoutGridPreset,
  ResizableBoxConfig,
  ResponsiveEmbedAspect,
  ResponsiveEmbedConfig,
  ShareButtonsConfig,
  ShareNetworkId,
  SocialEmbedConfig,
  SocialEmbedPlatform,
} from '../types/cms';
import {
  CTA_ICON_OPTIONS,
  SHARE_NETWORK_META,
  SHARE_NETWORK_SVGS,
  SOCIAL_PLATFORM_META,
  applyLayoutGridPreset,
  detectSocialPlatformFromUrl,
  hexToRgba,
  isSafeHttpEmbedUrl,
  normalizeCtaButton,
  normalizeHrSeparator,
  normalizeLayoutGrid,
  normalizeResizableBox,
  normalizeResponsiveEmbed,
  normalizeShareButtons,
  normalizeSocialEmbed,
  renderCtaIconSvg,
  resolveSocialEmbed,
} from '../utils/advancedBlocks';

/* ── 1. HR Separator Block Editor ─────────────────────────────────────── */
export const HrSeparatorBlockEditor: React.FC<{
  value?: HrSeparatorConfig;
  onChange: (next: HrSeparatorConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeHrSeparator(value);
  const patch = (u: Partial<HrSeparatorConfig>) => onChange(normalizeHrSeparator({ ...cfg, ...u }));

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Line Style</label>
          <select
            value={cfg.style}
            onChange={(e) => patch({ style: e.target.value as HrSeparatorStyle })}
            className="input-base text-xs"
          >
            <option value="solid">Solid Rule</option>
            <option value="dashed">Dashed</option>
            <option value="dotted">Dotted</option>
            <option value="double">Double Editorial</option>
            <option value="gradient">Color Gradient</option>
            <option value="fade-center">Center Fade</option>
            <option value="ornament">Ornamental Center</option>
            <option value="wave">Wave Rule</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Width ({cfg.widthPct}%)</label>
          <input
            type="range"
            min={20}
            max={100}
            value={cfg.widthPct}
            onChange={(e) => patch({ widthPct: Number(e.target.value) })}
            className="w-full mt-2"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Thickness ({cfg.thicknessPx}px)</label>
          <input
            type="range"
            min={1}
            max={10}
            value={cfg.thicknessPx}
            onChange={(e) => patch({ thicknessPx: Number(e.target.value) })}
            className="w-full mt-2"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Vertical Space ({cfg.spacingY}px)</label>
          <input
            type="range"
            min={8}
            max={72}
            value={cfg.spacingY}
            onChange={(e) => patch({ spacingY: Number(e.target.value) })}
            className="w-full mt-2"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Primary Color</label>
          <input
            type="color"
            value={cfg.color}
            onChange={(e) => patch({ color: e.target.value })}
            className="h-9 w-full rounded border border-[var(--border)] bg-[var(--canvas)] p-0.5 cursor-pointer"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Secondary Color</label>
          <input
            type="color"
            value={cfg.secondaryColor || '#06b6d4'}
            onChange={(e) => patch({ secondaryColor: e.target.value })}
            className="h-9 w-full rounded border border-[var(--border)] bg-[var(--canvas)] p-0.5 cursor-pointer"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Alignment</label>
          <select
            value={cfg.align}
            onChange={(e) => patch({ align: e.target.value as HrSeparatorConfig['align'] })}
            className="input-base text-xs"
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Optional Center Label</label>
          <input
            value={cfg.label || ''}
            onChange={(e) => patch({ label: e.target.value })}
            placeholder="SECTION II"
            className="input-base text-xs"
          />
        </div>
      </div>

      {/* Live Preview */}
      <div className="p-4 rounded-lg bg-[var(--canvas)] border border-[var(--border)] flex items-center" style={{ justifyContent: cfg.align === 'left' ? 'flex-start' : cfg.align === 'right' ? 'flex-end' : 'center' }}>
        <div className="flex items-center gap-3" style={{ width: `${cfg.widthPct}%` }}>
          <div
            className="flex-1"
            style={{
              height: cfg.style === 'gradient' || cfg.style === 'fade-center' ? `${cfg.thicknessPx}px` : undefined,
              background:
                cfg.style === 'gradient'
                  ? `linear-gradient(90deg, ${cfg.color}, ${cfg.secondaryColor || cfg.color})`
                  : cfg.style === 'fade-center'
                  ? `linear-gradient(90deg, transparent, ${cfg.color}, transparent)`
                  : undefined,
              borderTop:
                cfg.style !== 'gradient' && cfg.style !== 'fade-center'
                  ? `${cfg.thicknessPx}px ${
                      cfg.style === 'dashed' || cfg.style === 'dotted' || cfg.style === 'double'
                        ? cfg.style
                        : 'solid'
                    } ${cfg.color}`
                  : undefined,
            }}
          />
          {(cfg.label || cfg.style === 'ornament') && (
            <span className="text-[11px] font-semibold tracking-widest uppercase" style={{ color: cfg.color }}>
              {cfg.label || '✦'}
            </span>
          )}
          {(cfg.label || cfg.style === 'ornament') && (
            <div
              className="flex-1"
              style={{
                height: `${cfg.thicknessPx}px`,
                background:
                  cfg.style === 'gradient'
                    ? `linear-gradient(90deg, ${cfg.secondaryColor || cfg.color}, ${cfg.color})`
                    : cfg.color,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};

/* ── 2. Responsive Embed Block Editor ─────────────────────────────────── */
export const ResponsiveEmbedBlockEditor: React.FC<{
  value?: ResponsiveEmbedConfig;
  onChange: (next: ResponsiveEmbedConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeResponsiveEmbed(value);
  const patch = (u: Partial<ResponsiveEmbedConfig>) => onChange(normalizeResponsiveEmbed({ ...cfg, ...u }));
  const validUrl = isSafeHttpEmbedUrl(cfg.url);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="sm:col-span-2">
          <label className="block text-[11px] text-[var(--muted)] mb-1">HTTPS Embed URL</label>
          <input
            type="url"
            value={cfg.url}
            onChange={(e) => patch({ url: e.target.value })}
            placeholder="https://..."
            className="input-base text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Aspect Ratio</label>
          <select
            value={cfg.aspectRatio}
            onChange={(e) => patch({ aspectRatio: e.target.value as ResponsiveEmbedAspect })}
            className="input-base text-xs"
          >
            <option value="16/9">16:9 Widescreen</option>
            <option value="4/3">4:3 Standard</option>
            <option value="1/1">1:1 Square</option>
            <option value="9/16">9:16 Vertical</option>
            <option value="21/9">21:9 Cinema</option>
            <option value="custom">Custom Height (px)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
        <input
          value={cfg.title}
          onChange={(e) => patch({ title: e.target.value })}
          placeholder="Accessible iframe title"
          className="input-base text-xs"
        />
        <input
          value={cfg.caption || ''}
          onChange={(e) => patch({ caption: e.target.value })}
          placeholder="Optional caption"
          className="input-base text-xs"
        />
        <div className="flex items-center gap-3 text-xs text-[var(--ink)]">
          {cfg.aspectRatio === 'custom' && (
            <input
              type="number"
              min={160}
              max={1200}
              value={cfg.customHeightPx}
              onChange={(e) => patch({ customHeightPx: Number(e.target.value) })}
              className="input-base text-xs w-24"
            />
          )}
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={cfg.rounded} onChange={(e) => patch({ rounded: e.target.checked })} />
            Rounded
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={cfg.bordered} onChange={(e) => patch({ bordered: e.target.checked })} />
            Border
          </label>
        </div>
      </div>

      <div className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Globe className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <div className="truncate">
            <div className="font-semibold text-[var(--ink)] truncate">{cfg.title || 'Responsive Embed'}</div>
            <div className="text-[11px] font-mono text-[var(--muted)] truncate">{cfg.url || 'No URL set'}</div>
          </div>
        </div>
        <span
          className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
            validUrl ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-500'
          }`}
        >
          {validUrl ? `Sandboxed ${cfg.aspectRatio}` : 'HTTPS Public URL Required'}
        </span>
      </div>
    </div>
  );
};

/* ── 3. Responsive Social Media Embed Editor ──────────────────────────── */
export const SocialEmbedBlockEditor: React.FC<{
  value?: SocialEmbedConfig;
  onChange: (next: SocialEmbedConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeSocialEmbed(value);
  const patch = (u: Partial<SocialEmbedConfig>) => onChange(normalizeSocialEmbed({ ...cfg, ...u }));
  const parsed = resolveSocialEmbed(cfg);

  const handleUrlChange = (url: string) => {
    const detected = detectSocialPlatformFromUrl(url);
    patch({ url, ...(detected ? { platform: detected } : {}) });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Social Network</label>
          <select
            value={cfg.platform}
            onChange={(e) => patch({ platform: e.target.value as SocialEmbedPlatform })}
            className="input-base text-xs"
          >
            {(Object.keys(SOCIAL_PLATFORM_META) as SocialEmbedPlatform[]).map((p) => (
              <option key={p} value={p}>
                {SOCIAL_PLATFORM_META[p].label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[11px] text-[var(--muted)] mb-1">Post / Video / Audio URL (auto-detects network)</label>
          <input
            type="url"
            value={cfg.url}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... or https://x.com/..."
            className="input-base text-xs font-mono"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          value={cfg.title || ''}
          onChange={(e) => patch({ title: e.target.value })}
          placeholder="Card Title / Headline"
          className="input-base text-xs"
        />
        <input
          value={cfg.authorHandle || ''}
          onChange={(e) => patch({ authorHandle: e.target.value })}
          placeholder="@handle or channel"
          className="input-base text-xs"
        />
        <select
          value={cfg.aspectRatio}
          onChange={(e) => patch({ aspectRatio: e.target.value as ResponsiveEmbedAspect })}
          className="input-base text-xs"
        >
          <option value="16/9">16:9 Video</option>
          <option value="4/3">4:3 Post</option>
          <option value="1/1">1:1 Square</option>
          <option value="9/16">9:16 Reel / Short</option>
          <option value="21/9">Compact Audio Bar</option>
        </select>
      </div>

      <textarea
        rows={2}
        value={cfg.excerpt || ''}
        onChange={(e) => patch({ excerpt: e.target.value })}
        placeholder="Summary / quote preview shown on privacy-first social embed cards..."
        className="input-base text-xs"
      />

      {/* Preview Card */}
      <div className="p-3.5 rounded-xl bg-[var(--canvas)] border border-[var(--border)] flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="px-2 py-0.5 rounded text-[10px] font-bold text-white uppercase tracking-wider"
              style={{ backgroundColor: parsed.brandColor }}
            >
              {parsed.platformLabel}
            </span>
            <span className="text-xs font-semibold text-[var(--ink)]">{cfg.authorHandle || '@channel'}</span>
          </div>
          <span className="text-[11px] font-mono text-[var(--muted)]">
            {parsed.embedSrc ? 'Privacy-Enhanced Iframe Ready' : 'Responsive Social Card'}
          </span>
        </div>
        {cfg.title && <div className="text-sm font-semibold text-[var(--ink)]">{cfg.title}</div>}
        {cfg.excerpt && <p className="text-xs text-[var(--muted)] leading-relaxed">{cfg.excerpt}</p>}
      </div>
    </div>
  );
};

/* ── 4. Action / CTA Button Block Editor ──────────────────────────────── */
export const CtaButtonBlockEditor: React.FC<{
  value?: CtaButtonConfig;
  onChange: (next: CtaButtonConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeCtaButton(value);
  const patch = (u: Partial<CtaButtonConfig>) => onChange(normalizeCtaButton({ ...cfg, ...u }));
  const [previewRipples, setPreviewRipples] = React.useState<Array<{ id: number; x: number; y: number; size: number }>>([]);

  const triggerPreviewRipple = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!cfg.rippleEffect) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.4;
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    const id = Date.now() + Math.random();
    setPreviewRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);
    setTimeout(() => {
      setPreviewRipples((prev) => prev.filter((r) => r.id !== id));
    }, 620);
  };

  const radiusCss =
    cfg.shape === 'pill'
      ? '999px'
      : cfg.shape === 'square'
      ? '2px'
      : cfg.shape === 'soft-tab'
      ? '14px 14px 4px 4px'
      : '10px';

  const shadowCss =
    cfg.shadow === 'soft'
      ? '0 6px 18px -6px rgba(15,23,42,0.28)'
      : cfg.shadow === 'medium'
      ? '0 12px 26px -8px rgba(15,23,42,0.36)'
      : cfg.shadow === 'deep'
      ? '0 20px 38px -10px rgba(15,23,42,0.48)'
      : cfg.shadow === 'glow'
      ? `0 0 24px -2px ${cfg.bgColor}`
      : cfg.shadow === 'hard-offset'
      ? `5px 5px 0 0 ${cfg.depthColor || '#0f172a'}`
      : 'none';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Button Text</label>
          <input
            value={cfg.label}
            onChange={(e) => patch({ label: e.target.value })}
            placeholder="Get Started"
            className="input-base text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Target URL</label>
          <input
            value={cfg.url}
            onChange={(e) => patch({ url: e.target.value })}
            placeholder="https://... or store.html"
            className="input-base text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Optional Sublabel</label>
          <input
            value={cfg.sublabel || ''}
            onChange={(e) => patch({ sublabel: e.target.value })}
            placeholder="Free instant download"
            className="input-base text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Shape</label>
          <select
            value={cfg.shape}
            onChange={(e) => patch({ shape: e.target.value as CtaButtonShape })}
            className="input-base text-xs"
          >
            <option value="rounded">Rounded</option>
            <option value="pill">Pill</option>
            <option value="square">Architectural Square</option>
            <option value="chamfer">Chamfer Cut</option>
            <option value="soft-tab">Soft Tab</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Shadow</label>
          <select
            value={cfg.shadow}
            onChange={(e) => patch({ shadow: e.target.value as CtaButtonShadow })}
            className="input-base text-xs"
          >
            <option value="none">None</option>
            <option value="soft">Soft</option>
            <option value="medium">Medium</option>
            <option value="deep">Deep Elevated</option>
            <option value="glow">Color Glow</option>
            <option value="hard-offset">Hard Offset</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Animation</label>
          <select
            value={cfg.animation}
            onChange={(e) => patch({ animation: e.target.value as CtaButtonAnimation })}
            className="input-base text-xs"
          >
            <option value="none">None</option>
            <option value="lift">Smooth Lift</option>
            <option value="shimmer">Specular Shimmer</option>
            <option value="pulse">Pulse Attention</option>
            <option value="bounce">Spring Bounce</option>
            <option value="slide-arrow">Slide Arrow</option>
            <option value="press-3d">3D Tactile Press</option>
            <option value="border-beam">Border Beam</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Size</label>
          <select
            value={cfg.size}
            onChange={(e) => patch({ size: e.target.value as CtaButtonConfig['size'] })}
            className="input-base text-xs"
          >
            <option value="sm">Small</option>
            <option value="md">Medium</option>
            <option value="lg">Large</option>
            <option value="xl">Hero XL</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Alignment</label>
          <select
            value={cfg.align}
            onChange={(e) => patch({ align: e.target.value as CtaButtonConfig['align'] })}
            className="input-base text-xs"
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
            <option value="full">Full Width</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="inline-flex items-center gap-1.5">
          Fill:
          <input
            type="color"
            value={cfg.bgColor}
            onChange={(e) => patch({ bgColor: e.target.value })}
            className="h-7 w-9 rounded border border-[var(--border)] cursor-pointer"
          />
        </label>
        <label className="inline-flex items-center gap-1.5">
          <input type="checkbox" checked={cfg.useGradient} onChange={(e) => patch({ useGradient: e.target.checked })} />
          Gradient To:
          <input
            type="color"
            value={cfg.bgGradientTo || '#06b6d4'}
            disabled={!cfg.useGradient}
            onChange={(e) => patch({ bgGradientTo: e.target.value })}
            className="h-7 w-9 rounded border border-[var(--border)] cursor-pointer disabled:opacity-40"
          />
        </label>
        <label className="inline-flex items-center gap-1.5">
          Text:
          <input
            type="color"
            value={cfg.textColor}
            onChange={(e) => patch({ textColor: e.target.value })}
            className="h-7 w-9 rounded border border-[var(--border)] cursor-pointer"
          />
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
          <input type="checkbox" checked={cfg.is3D} onChange={(e) => patch({ is3D: e.target.checked })} />
          3D Raised Effect
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
          <input
            type="checkbox"
            checked={Boolean(cfg.rainbowEffect)}
            onChange={(e) => patch({ rainbowEffect: e.target.checked })}
          />
          Rainbow Effect
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
          <input
            type="checkbox"
            checked={Boolean(cfg.rippleEffect)}
            onChange={(e) => patch({ rippleEffect: e.target.checked })}
          />
          Ripple on Click
        </label>
        {cfg.rippleEffect && (
          <label className="inline-flex items-center gap-1.5 text-[var(--ink)]">
            Ripple:
            <input
              type="color"
              value={cfg.rippleColor || '#ffffff'}
              onChange={(e) => patch({ rippleColor: e.target.value })}
              className="h-7 w-9 rounded border border-[var(--border)] cursor-pointer"
            />
          </label>
        )}
        <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink)]">
          <input
            type="checkbox"
            checked={cfg.openInNewTab}
            onChange={(e) => patch({ openInNewTab: e.target.checked })}
          />
          New Tab
        </label>
      </div>

      {/* Curated 24-Icon Picker + Position */}
      <div className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Button Icon ({CTA_ICON_OPTIONS.find((i) => i.id === cfg.icon)?.label || 'None'})
          </span>
          <div className="inline-flex items-center gap-1 text-[11px]">
            <span className="text-[var(--muted)] mr-1">Position:</span>
            {(['left', 'right'] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => patch({ iconPosition: pos })}
                className={`px-2 py-0.5 rounded border text-[11px] capitalize ${
                  (cfg.iconPosition || 'right') === pos
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)]'
                }`}
              >
                {pos}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
          {CTA_ICON_OPTIONS.map((opt) => {
            const active = cfg.icon === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                title={opt.label}
                aria-label={opt.label}
                onClick={() => patch({ icon: opt.id })}
                className={`h-8 rounded-md border flex items-center justify-center transition-colors ${
                  active
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                {opt.id === 'none' ? (
                  <span className="text-[10px] font-mono">Off</span>
                ) : (
                  <span
                    className="inline-flex"
                    dangerouslySetInnerHTML={{ __html: renderCtaIconSvg(opt.id, 15) }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Preview (Click to test Ripple Effect) */}
      <div
        className="p-5 rounded-xl bg-[var(--canvas)] border border-[var(--border)] flex flex-col gap-2"
        style={{
          alignItems:
            cfg.align === 'left' ? 'flex-start' : cfg.align === 'right' ? 'flex-end' : 'center',
        }}
      >
        <button
          type="button"
          onClick={triggerPreviewRipple}
          className={`relative overflow-hidden inline-flex items-center justify-center gap-2 font-semibold transition-transform hover:-translate-y-0.5 select-none cursor-pointer ${
            cfg.rainbowEffect ? 'vsl-admin-rainbow-btn' : ''
          }`}
          style={{
            width: cfg.align === 'full' ? '100%' : undefined,
            padding:
              cfg.size === 'sm'
                ? '8px 16px'
                : cfg.size === 'lg'
                ? '14px 28px'
                : cfg.size === 'xl'
                ? '18px 34px'
                : '11px 22px',
            fontSize: cfg.size === 'sm' ? '13px' : cfg.size === 'xl' ? '17px' : '15px',
            background: cfg.rainbowEffect
              ? `linear-gradient(${cfg.bgColor}, ${cfg.bgColor}) padding-box, linear-gradient(90deg,#ff3b30,#ff9500,#ffd60a,#34c759,#00c7be,#007aff,#af52de,#ff2d55,#ff3b30) border-box`
              : cfg.useGradient
              ? `linear-gradient(135deg, ${cfg.bgColor}, ${cfg.bgGradientTo || cfg.bgColor})`
              : cfg.bgColor,
            backgroundSize: cfg.rainbowEffect ? '200% 200%' : undefined,
            color: cfg.textColor,
            borderRadius: radiusCss,
            border: cfg.rainbowEffect ? '2px solid transparent' : `1px solid ${cfg.borderColor}`,
            borderBottom: cfg.is3D
              ? `4px solid ${cfg.depthColor || '#1e3a8a'}`
              : cfg.rainbowEffect
              ? '2px solid transparent'
              : `1px solid ${cfg.borderColor}`,
            boxShadow: cfg.rainbowEffect
              ? '0 10px 26px -8px rgba(168,85,247,0.48), 0 0 18px -4px rgba(14,165,233,0.42)'
              : shadowCss,
            clipPath:
              cfg.shape === 'chamfer'
                ? 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)'
                : undefined,
          }}
        >
          {cfg.icon !== 'none' && (cfg.iconPosition || 'right') === 'left' && (
            <span
              className="inline-flex shrink-0 relative z-10"
              dangerouslySetInnerHTML={{ __html: renderCtaIconSvg(cfg.icon, 16) }}
            />
          )}
          <span className="flex flex-col text-left leading-tight relative z-10">
            <span>{cfg.label}</span>
            {cfg.sublabel && <span className="text-[11px] opacity-80 font-normal">{cfg.sublabel}</span>}
          </span>
          {cfg.icon !== 'none' && (cfg.iconPosition || 'right') === 'right' && (
            <span
              className="inline-flex shrink-0 relative z-10"
              dangerouslySetInnerHTML={{ __html: renderCtaIconSvg(cfg.icon, 16) }}
            />
          )}
          {previewRipples.map((r) => (
            <span
              key={r.id}
              className="pointer-events-none absolute rounded-full animate-ping"
              style={{
                left: r.x,
                top: r.y,
                width: r.size,
                height: r.size,
                backgroundColor: cfg.rippleColor || '#ffffff',
                opacity: 0.42,
              }}
            />
          ))}
        </button>
        {(cfg.rainbowEffect || cfg.rippleEffect) && (
          <span className="text-[10px] font-mono text-[var(--muted)]">
            {cfg.rainbowEffect ? 'Rainbow border glow active' : ''}
            {cfg.rainbowEffect && cfg.rippleEffect ? ' · ' : ''}
            {cfg.rippleEffect ? 'Click preview button to test ripple wave' : ''}
          </span>
        )}
      </div>
    </div>
  );
};

/* ── 5. Sharing Buttons Block Editor ──────────────────────────────────── */
export const ShareButtonsBlockEditor: React.FC<{
  value?: ShareButtonsConfig;
  onChange: (next: ShareButtonsConfig) => void;
}> = ({ value, onChange }) => {
  const cfg = normalizeShareButtons(value);
  const patch = (u: Partial<ShareButtonsConfig>) => onChange(normalizeShareButtons({ ...cfg, ...u }));

  const toggleNet = (net: ShareNetworkId) => {
    const exists = cfg.networks.includes(net);
    const next = exists ? cfg.networks.filter((n) => n !== net) : [...cfg.networks, net];
    if (next.length > 0) patch({ networks: next });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          value={cfg.heading}
          onChange={(e) => patch({ heading: e.target.value })}
          placeholder="Share heading"
          className="input-base text-xs"
        />
        <select
          value={cfg.layout}
          onChange={(e) => patch({ layout: e.target.value as ShareButtonsConfig['layout'] })}
          className="input-base text-xs"
        >
          <option value="pills">Rounded Pills</option>
          <option value="row">Compact Row</option>
          <option value="icons-only">Compact Badges</option>
          <option value="card">Framed Share Card</option>
        </select>
        <select
          value={cfg.style}
          onChange={(e) => patch({ style: e.target.value as ShareButtonsConfig['style'] })}
          className="input-base text-xs"
        >
          <option value="brand">Network Brand Colors</option>
          <option value="monochrome">Monochrome Ink</option>
          <option value="outline">Minimal Outline</option>
          <option value="soft">Soft Accent Tint</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(SHARE_NETWORK_META) as ShareNetworkId[]).map((net) => {
          const active = cfg.networks.includes(net);
          return (
            <button
              key={net}
              type="button"
              onClick={() => toggleNet(net)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                active
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'bg-[var(--canvas)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--ink)]'
              }`}
            >
              {SHARE_NETWORK_META[net].label}
            </button>
          );
        })}
      </div>

      {/* Transparent Logo Pill Controls */}
      <div className="flex flex-wrap items-center gap-4 p-2.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)] text-xs">
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
          <input
            type="checkbox"
            checked={cfg.transparentPillLogo !== false}
            onChange={(e) => patch({ transparentPillLogo: e.target.checked })}
          />
          Transparent Pill Logo Badge
        </label>
        {cfg.transparentPillLogo !== false && (
          <label className="inline-flex items-center gap-2 flex-1 min-w-[200px]">
            <span className="text-[11px] text-[var(--muted)] whitespace-nowrap">
              Pill Opacity: <strong className="font-mono text-[var(--ink)]">{cfg.pillOpacityPct ?? 24}%</strong>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={cfg.pillOpacityPct ?? 24}
              onChange={(e) => patch({ pillOpacityPct: Number(e.target.value) })}
              className="flex-1 accent-[var(--accent)]"
            />
          </label>
        )}
      </div>

      {/* Live Preview */}
      <div className="p-3.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)] space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
          <Share2 className="w-3.5 h-3.5 text-[var(--accent)]" /> {cfg.heading || 'Share'}
        </div>
        <div className="flex flex-wrap gap-2">
          {cfg.networks.map((net) => {
            const meta = SHARE_NETWORK_META[net];
            const isBrand = cfg.style === 'brand';
            const alpha = (cfg.pillOpacityPct ?? 24) / 100;
            const usePillLogo = cfg.transparentPillLogo !== false;
            return (
              <span
                key={net}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold ${
                  cfg.layout === 'pills' || usePillLogo ? 'rounded-full' : 'rounded-md'
                } ${
                  cfg.style === 'outline'
                    ? 'border border-[var(--border)] text-[var(--ink)]'
                    : cfg.style === 'monochrome'
                    ? 'bg-[var(--ink)] text-[var(--canvas)]'
                    : cfg.style === 'soft'
                    ? 'text-[var(--ink)]'
                    : 'text-white'
                }`}
                style={
                  usePillLogo
                    ? {
                        backgroundColor: hexToRgba(
                          cfg.style === 'monochrome' ? '#64748b' : meta.color,
                          alpha
                        ),
                        border: `1px solid ${hexToRgba(
                          cfg.style === 'monochrome' ? '#64748b' : meta.color,
                          Math.min(0.75, alpha + 0.25)
                        )}`,
                        color:
                          alpha >= 0.55
                            ? '#ffffff'
                            : net === 'x' || cfg.style === 'monochrome'
                            ? '#94a3b8'
                            : meta.color,
                        backdropFilter: 'blur(8px)',
                      }
                    : isBrand
                    ? { backgroundColor: meta.color }
                    : undefined
                }
              >
                <span
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full shrink-0"
                  style={{
                    backgroundColor: usePillLogo
                      ? hexToRgba(meta.color, Math.min(0.95, alpha + 0.14))
                      : 'rgba(255,255,255,0.16)',
                    color: '#ffffff',
                  }}
                  dangerouslySetInnerHTML={{ __html: SHARE_NETWORK_SVGS[net] }}
                />
                {cfg.layout !== 'icons-only' && <span>{meta.label}</span>}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ── 6. Adjustable Responsive Rows & Columns Layout Editor ────────────── */
const GRID_PRESET_OPTIONS: Array<{ id: LayoutGridPreset; label: string }> = [
  { id: '100', label: '1 Col (100%)' },
  { id: '50-50', label: '2 Cols (50 / 50)' },
  { id: '66-34', label: '2 Cols (66 / 34)' },
  { id: '34-66', label: '2 Cols (34 / 66)' },
  { id: '33-33-33', label: '3 Cols (Equal)' },
  { id: '25-50-25', label: '3 Cols (25 / 50 / 25)' },
  { id: '25-25-25-25', label: '4 Cols (Equal)' },
];

export type NestedBlocksRenderer = (
  blocks: ContentBlock[],
  onChangeBlocks: (next: ContentBlock[]) => void,
  disallowedTypes: ContentBlockType[],
  containerLabel: string
) => React.ReactNode;

export const LayoutGridBlockEditor: React.FC<{
  value?: LayoutGridConfig;
  onChange: (next: LayoutGridConfig) => void;
  renderNestedBlocks?: NestedBlocksRenderer;
}> = ({ value, onChange, renderNestedBlocks }) => {
  const cfg = normalizeLayoutGrid(value);
  const patch = (u: Partial<LayoutGridConfig>) => onChange(normalizeLayoutGrid({ ...cfg, ...u }));

  const addChildBlock = (colId: string, type: 'heading' | 'paragraph' | 'image' | 'cta_button' | 'callout') => {
    const newBlock: ContentBlock = {
      id: `gb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      data:
        type === 'heading'
          ? { level: 3, text: 'Column Heading' }
          : type === 'image'
          ? { url: '', alt: 'Column visual', caption: '' }
          : type === 'cta_button'
          ? { ctaButton: normalizeCtaButton({ label: 'Learn More', align: 'left' }) }
          : type === 'callout'
          ? { text: 'Key highlight inside this column.' }
          : { text: 'Column body paragraph...' },
    };
    patch({
      columns: cfg.columns.map((c) => (c.id === colId ? { ...c, blocks: [...c.blocks, newBlock] } : c)),
    });
  };

  const updateChildBlock = (colId: string, blockId: string, dataPatch: Partial<ContentBlock['data']>) => {
    patch({
      columns: cfg.columns.map((c) =>
        c.id === colId
          ? { ...c, blocks: c.blocks.map((b) => (b.id === blockId ? { ...b, data: { ...b.data, ...dataPatch } } : b)) }
          : c
      ),
    });
  };

  const removeChildBlock = (colId: string, blockId: string) => {
    patch({
      columns: cfg.columns.map((c) =>
        c.id === colId ? { ...c, blocks: c.blocks.filter((b) => b.id !== blockId) } : c
      ),
    });
  };

  const updateColumnWeight = (colId: string, weight: number) => {
    patch({
      columns: cfg.columns.map((c) => (c.id === colId ? { ...c, weight: Math.max(1, Math.min(12, weight)) } : c)),
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-[var(--muted)] flex items-center gap-1 mr-1">
          <Columns className="w-3.5 h-3.5" /> Row Preset:
        </span>
        {GRID_PRESET_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(applyLayoutGridPreset(cfg, opt.id))}
            className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
              cfg.preset === opt.id
                ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                : 'bg-[var(--canvas)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Gap ({cfg.gapPx}px)</label>
          <input
            type="range"
            min={8}
            max={48}
            value={cfg.gapPx}
            onChange={(e) => patch({ gapPx: Number(e.target.value) })}
            className="w-full mt-1.5"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Padding ({cfg.paddingPx}px)</label>
          <input
            type="range"
            min={0}
            max={40}
            value={cfg.paddingPx}
            onChange={(e) => patch({ paddingPx: Number(e.target.value) })}
            className="w-full mt-1.5"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Surface</label>
          <select
            value={cfg.surface}
            onChange={(e) => patch({ surface: e.target.value as LayoutGridConfig['surface'] })}
            className="input-base text-xs"
          >
            <option value="transparent">Transparent</option>
            <option value="subtle">Subtle Tint</option>
            <option value="bordered">Bordered Frame</option>
            <option value="card">Elevated Card</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Mobile Stack</label>
          <select
            value={cfg.stackBelowPx}
            onChange={(e) => patch({ stackBelowPx: Number(e.target.value) as LayoutGridConfig['stackBelowPx'] })}
            className="input-base text-xs"
          >
            <option value={640}>Stack &lt; 640px</option>
            <option value={768}>Stack &lt; 768px</option>
            <option value={960}>Stack &lt; 960px</option>
          </select>
        </div>
      </div>

      {/* Live Multi-Column Canvas */}
      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns: cfg.columns.map((c) => `minmax(0, ${c.weight}fr)`).join(' '),
        }}
      >
        {cfg.columns.map((col, idx) => (
          <div
            key={col.id}
            className="p-3 rounded-lg bg-[var(--canvas)] border border-dashed border-[var(--border)] space-y-2 min-w-0"
          >
            <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-[var(--border)]">
              <span className="text-[11px] font-semibold text-[var(--ink)]">Col {idx + 1}</span>
              <div className="flex items-center gap-1 text-[10px] font-mono text-[var(--muted)]">
                <span>Weight</span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={col.weight}
                  onChange={(e) => updateColumnWeight(col.id, Number(e.target.value))}
                  className="w-11 px-1 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] text-center text-[11px]"
                />
              </div>
            </div>

            {renderNestedBlocks ? (
              renderNestedBlocks(
                col.blocks,
                (nextBlocks) =>
                  patch({
                    columns: cfg.columns.map((c) => (c.id === col.id ? { ...c, blocks: nextBlocks } : c)),
                  }),
                ['layout_grid'],
                `Column ${idx + 1}`
              )
            ) : (
              <>
                {col.blocks.map((cb) => (
                  <div key={cb.id} className="p-2 rounded bg-[var(--surface)] border border-[var(--border)] space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] uppercase font-mono text-[var(--muted)]">
                      <span>{cb.type}</span>
                      <button
                        type="button"
                        onClick={() => removeChildBlock(col.id, cb.id)}
                        aria-label={`Remove ${cb.type}`}
                        className="text-rose-500 hover:opacity-80"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    {(cb.type === 'heading' || cb.type === 'paragraph' || cb.type === 'callout') && (
                      <textarea
                        rows={cb.type === 'heading' ? 1 : 2}
                        value={cb.data.text || ''}
                        onChange={(e) => updateChildBlock(col.id, cb.id, { text: e.target.value })}
                        className="input-base text-xs"
                      />
                    )}
                    {cb.type === 'image' && (
                      <input
                        value={cb.data.url || ''}
                        onChange={(e) => updateChildBlock(col.id, cb.id, { url: e.target.value })}
                        placeholder="Image URL..."
                        className="input-base text-xs font-mono"
                      />
                    )}
                    {cb.type === 'cta_button' && (
                      <div className="space-y-1">
                        <input
                          value={cb.data.ctaButton?.label || ''}
                          onChange={(e) =>
                            updateChildBlock(col.id, cb.id, {
                              ctaButton: normalizeCtaButton({ ...cb.data.ctaButton, label: e.target.value }),
                            })
                          }
                          placeholder="Button label"
                          className="input-base text-xs"
                        />
                        <input
                          value={cb.data.ctaButton?.url || ''}
                          onChange={(e) =>
                            updateChildBlock(col.id, cb.id, {
                              ctaButton: normalizeCtaButton({ ...cb.data.ctaButton, url: e.target.value }),
                            })
                          }
                          placeholder="https://..."
                          className="input-base text-xs font-mono"
                        />
                      </div>
                    )}
                  </div>
                ))}

                <div className="flex flex-wrap gap-1 pt-1">
                  {(['heading', 'paragraph', 'image', 'cta_button', 'callout'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => addChildBlock(col.id, t)}
                      className="px-1.5 py-0.5 rounded text-[10px] font-medium border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] inline-flex items-center gap-0.5"
                    >
                      <Plus className="w-2.5 h-2.5" /> {t === 'cta_button' ? 'Button' : t}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── 7. Responsive Resizable Container Block Editor ───────────────────── */
export const ResizableBoxBlockEditor: React.FC<{
  value?: ResizableBoxConfig;
  onChange: (next: ResizableBoxConfig) => void;
  renderNestedBlocks?: NestedBlocksRenderer;
}> = ({ value, onChange, renderNestedBlocks }) => {
  const cfg = normalizeResizableBox(value);
  const patch = (u: Partial<ResizableBoxConfig>) => onChange(normalizeResizableBox({ ...cfg, ...u }));

  const addInnerBlock = (type: 'heading' | 'paragraph' | 'callout') => {
    patch({
      blocks: [
        ...cfg.blocks,
        {
          id: `rb-${Date.now().toString(36)}`,
          type,
          data: {
            level: type === 'heading' ? 3 : undefined,
            text: type === 'heading' ? 'Resizable Section Title' : 'Editable content inside the resizable container.',
          },
        },
      ],
    });
  };

  const updateInner = (id: string, text: string) => {
    patch({
      blocks: cfg.blocks.map((b) => (b.id === id ? { ...b, data: { ...b.data, text } } : b)),
    });
  };

  const removeInner = (id: string) => {
    patch({ blocks: cfg.blocks.filter((b) => b.id !== id) });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Width ({cfg.initialWidthPct}%)</label>
          <input
            type="range"
            min={35}
            max={100}
            value={cfg.initialWidthPct}
            onChange={(e) => patch({ initialWidthPct: Number(e.target.value) })}
            className="w-full mt-1.5"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Min Height ({cfg.initialHeightPx}px)</label>
          <input
            type="range"
            min={120}
            max={640}
            step={10}
            value={cfg.initialHeightPx}
            onChange={(e) => patch({ initialHeightPx: Number(e.target.value) })}
            className="w-full mt-1.5"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Surface</label>
          <select
            value={cfg.surface}
            onChange={(e) => patch({ surface: e.target.value as ResizableBoxConfig['surface'] })}
            className="input-base text-xs"
          >
            <option value="card">Card</option>
            <option value="bordered">Bordered</option>
            <option value="subtle">Subtle Tint</option>
            <option value="transparent">Transparent</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Alignment</label>
          <select
            value={cfg.align}
            onChange={(e) => patch({ align: e.target.value as ResizableBoxConfig['align'] })}
            className="input-base text-xs"
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.allowVisitorResize}
              onChange={(e) => patch({ allowVisitorResize: e.target.checked })}
            />
            Interactive Drag Handle on Published Site
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.showSizePresets}
              onChange={(e) => patch({ showSizePresets: e.target.checked })}
            />
            Show Width Presets (50% / 75% / 100%)
          </label>
        </div>
        <div className="flex items-center gap-1">
          {[50, 75, 100].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => patch({ initialWidthPct: pct })}
              className={`px-2 py-0.5 rounded text-[11px] font-mono border ${
                cfg.initialWidthPct === pct
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--canvas)]'
              }`}
            >
              {pct}%
            </button>
          ))}
        </div>
      </div>

      {/* Live Resizable Preview Container */}
      <div
        className="p-3 rounded-lg bg-[var(--canvas)] border border-dashed border-[var(--border)] flex"
        style={{
          justifyContent: cfg.align === 'left' ? 'flex-start' : cfg.align === 'right' ? 'flex-end' : 'center',
        }}
      >
        <div
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] space-y-2 transition-all"
          style={{
            width: `${cfg.initialWidthPct}%`,
            minHeight: `${Math.min(cfg.initialHeightPx, 240)}px`,
            padding: `${cfg.paddingPx}px`,
          }}
        >
          <div className="flex items-center justify-between text-[11px] text-[var(--muted)] pb-1 border-b border-[var(--border)]">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--ink)]">
              <Maximize2 className="w-3 h-3 text-[var(--accent)]" /> {cfg.title || 'Resizable Container'} ({cfg.initialWidthPct}%)
            </span>
            {!renderNestedBlocks && (
              <div className="flex items-center gap-1">
                {(['heading', 'paragraph', 'callout'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addInnerBlock(t)}
                    className="px-1.5 py-0.5 rounded text-[10px] border border-[var(--border)] hover:border-[var(--accent)]"
                  >
                    + {t}
                  </button>
                ))}
              </div>
            )}
          </div>

          {renderNestedBlocks ? (
            renderNestedBlocks(
              cfg.blocks,
              (nextBlocks) => patch({ blocks: nextBlocks }),
              ['resizable_box'],
              cfg.title || 'Resizable Container'
            )
          ) : (
            cfg.blocks.map((b) => (
              <div key={b.id} className="flex items-start gap-2">
                <textarea
                  rows={b.type === 'heading' ? 1 : 2}
                  value={b.data.text || ''}
                  onChange={(e) => updateInner(b.id, e.target.value)}
                  className={`input-base text-xs flex-1 ${b.type === 'heading' ? 'font-bold' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => removeInner(b.id)}
                  aria-label="Remove inner block"
                  className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
