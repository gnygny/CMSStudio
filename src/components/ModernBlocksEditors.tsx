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
  CtaButtonBorderBeamMode,
  CtaButtonConfig,
  CtaButtonGradientEffect,
  CtaButtonGradientStop,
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
  CTA_BORDER_BEAM_MODES,
  CTA_GRADIENT_EFFECTS,
  CTA_GRADIENT_PRESETS,
  CTA_ICON_OPTIONS,
  SHARE_NETWORK_META,
  SHARE_NETWORK_SVGS,
  SOCIAL_PLATFORM_META,
  applyLayoutGridPreset,
  buildCtaBorderBeamConicCss,
  buildCtaGradientCss,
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
import { IconPicker } from './IconPicker';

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

  const handleUrlChange = (rawVal: string) => {
    const detected = detectSocialPlatformFromUrl(rawVal);
    patch({ url: rawVal, ...(detected ? { platform: detected } : {}) });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Social Network</label>
          <select
            value={parsed.platform}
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
          <label className="block text-[11px] text-[var(--muted)] mb-1">
            Post URL or Embed Code (X/Twitter, YouTube, Instagram, TikTok, LinkedIn, Bluesky, Mastodon, Spotify, SoundCloud, Vimeo)
          </label>
          <input
            type="text"
            value={cfg.url}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="https://x.com/user/status/... or paste <blockquote> embed HTML"
            className="input-base text-xs font-mono"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          value={cfg.title || ''}
          onChange={(e) => patch({ title: e.target.value })}
          placeholder="Card Title / Accessible Label"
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
        <select
          aria-label="Social embed theme"
          value={cfg.theme}
          onChange={(e) => patch({ theme: e.target.value as 'auto' | 'light' | 'dark' })}
          className="input-base text-xs"
        >
          <option value="auto">Theme: Auto</option>
          <option value="light">Theme: Light</option>
          <option value="dark">Theme: Dark</option>
        </select>
      </div>

      <textarea
        rows={2}
        value={cfg.excerpt || ''}
        onChange={(e) => patch({ excerpt: e.target.value })}
        placeholder="Optional caption or fallback summary shown below the embed..."
        className="input-base text-xs"
      />

      {/* Preview Card */}
      <div className="p-3.5 rounded-xl bg-[var(--canvas)] border border-[var(--border)] flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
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
            {parsed.embedSrc
              ? `Live ${parsed.platformLabel} Iframe Ready`
              : parsed.blueskyResolve
                ? 'Live Bluesky Auto-Resolve Embed Ready'
                : 'Responsive Social Card'}
          </span>
        </div>
        {parsed.embedSrc && (
          <div className="text-[11px] font-mono text-[var(--muted)] truncate">
            {parsed.embedSrc}
          </div>
        )}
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
  const stops: CtaButtonGradientStop[] = cfg.gradientStops && cfg.gradientStops.length >= 2
    ? cfg.gradientStops
    : [
        { id: 'stop-1', color: cfg.bgColor, position: 0 },
        { id: 'stop-2', color: cfg.bgGradientTo || '#06b6d4', position: 100 },
      ];
  const [selectedStopId, setSelectedStopId] = React.useState<string>(stops[0]?.id || 'stop-1');
  const [draggingStopId, setDraggingStopId] = React.useState<string | null>(null);
  const railRef = React.useRef<HTMLDivElement | null>(null);

  const activeStop = stops.find((s) => s.id === selectedStopId) || stops[0];

  const updateStops = (nextStops: CtaButtonGradientStop[]) => {
    const sorted = [...nextStops].sort((a, b) => a.position - b.position);
    patch({
      gradientStops: sorted,
      bgColor: sorted[0]?.color || cfg.bgColor,
      bgGradientTo: sorted[sorted.length - 1]?.color || cfg.bgGradientTo,
    });
  };

  const handleRailPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingStopId || !railRef.current) return;
    const rect = railRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    updateStops(stops.map((s) => (s.id === draggingStopId ? { ...s, position: pct } : s)));
  };

  const handleRailClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (stops.length >= 6 || !railRef.current) return;
    if ((e.target as HTMLElement).closest('button[data-stop-handle]')) return;
    const rect = railRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const newId = `stop-${Date.now().toString(36).slice(-4)}`;
    const neighbor = stops.reduce((best, cur) =>
      Math.abs(cur.position - pct) < Math.abs(best.position - pct) ? cur : best
    );
    const next = [...stops, { id: newId, color: neighbor?.color || '#38bdf8', position: pct }];
    setSelectedStopId(newId);
    updateStops(next);
  };

  const removeStop = (id: string) => {
    if (stops.length <= 2) return;
    const next = stops.filter((s) => s.id !== id);
    if (selectedStopId === id && next[0]) setSelectedStopId(next[0].id);
    updateStops(next);
  };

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

  const beamMode = cfg.borderBeamMode || 'none';
  const hasBeam = beamMode !== 'none';
  const beamConic = hasBeam ? buildCtaBorderBeamConicCss(cfg) : 'none';
  const gradEffect = cfg.useGradient ? cfg.gradientEffect || 'none' : 'none';
  const previewBgCss = buildCtaGradientCss(cfg, gradEffect === 'orbit');
  const railPreviewCss = `linear-gradient(90deg, ${stops.map((s) => `${s.color} ${s.position}%`).join(', ')})`;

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
          <label className="block text-[11px] text-[var(--muted)] mb-1">Hover / Motion</label>
          <select
            value={cfg.animation}
            onChange={(e) => {
              const nextAnim = e.target.value as CtaButtonAnimation;
              patch({
                animation: nextAnim,
                ...(nextAnim === 'border-beam' && beamMode === 'none' ? { borderBeamMode: 'simple' } : {}),
              });
            }}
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

      {/* Base Colors & Toggles */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        {!cfg.useGradient && (
          <label className="inline-flex items-center gap-1.5">
            Fill:
            <input
              type="color"
              value={cfg.bgColor}
              onChange={(e) => patch({ bgColor: e.target.value })}
              className="h-7 w-9 rounded border border-[var(--border)] cursor-pointer"
            />
          </label>
        )}
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
          <input type="checkbox" checked={cfg.useGradient} onChange={(e) => patch({ useGradient: e.target.checked })} />
          Multi-Point Gradient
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
        <label className="inline-flex items-center gap-1.5">
          Border:
          <input
            type="color"
            value={cfg.borderColor}
            onChange={(e) => patch({ borderColor: e.target.value })}
            className="h-7 w-9 rounded border border-[var(--border)] cursor-pointer"
          />
        </label>
        <label className="inline-flex items-center gap-1.5">
          Border Size ({cfg.borderWidthPx ?? 1.5}px):
          <input
            type="range"
            min={0}
            max={8}
            step={0.5}
            value={cfg.borderWidthPx ?? 1.5}
            onChange={(e) => patch({ borderWidthPx: Number(e.target.value) })}
            className="w-20 accent-[var(--accent)]"
          />
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
          <input type="checkbox" checked={cfg.is3D} onChange={(e) => patch({ is3D: e.target.checked })} />
          3D Raised
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
          <input
            type="checkbox"
            checked={Boolean(cfg.rippleEffect)}
            onChange={(e) => patch({ rippleEffect: e.target.checked })}
          />
          Ripple
        </label>
        {cfg.rippleEffect && (
          <label className="inline-flex items-center gap-1.5 text-[var(--ink)]">
            <input
              type="color"
              value={cfg.rippleColor || '#ffffff'}
              onChange={(e) => patch({ rippleColor: e.target.value })}
              className="h-7 w-8 rounded border border-[var(--border)] cursor-pointer"
              aria-label="Ripple color"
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

      {/* Animated Color Border Beam Studio */}
      <div className="p-3 rounded-xl bg-[var(--canvas)] border border-[var(--border)] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Color Border Beam (Moving Light Tail)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {CTA_BORDER_BEAM_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => patch({ borderBeamMode: m.id as CtaButtonBorderBeamMode })}
                title={m.description}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                  beamMode === m.id
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {hasBeam && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1 border-t border-[var(--border)] text-xs">
            {(beamMode === 'simple' || beamMode === 'double') && (
              <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <span className="text-[11px] text-[var(--muted)]">
                  {beamMode === 'double' ? 'Head Color' : 'Beam Color'}
                </span>
                <input
                  type="color"
                  value={cfg.borderBeamColor || '#38bdf8'}
                  onChange={(e) => patch({ borderBeamColor: e.target.value })}
                  className="h-6 w-9 rounded border border-[var(--border)] cursor-pointer"
                />
              </label>
            )}
            {beamMode === 'double' && (
              <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <span className="text-[11px] text-[var(--muted)]">Tail Color</span>
                <input
                  type="color"
                  value={cfg.borderBeamColor2 || '#f43f5e'}
                  onChange={(e) => patch({ borderBeamColor2: e.target.value })}
                  className="h-6 w-9 rounded border border-[var(--border)] cursor-pointer"
                />
              </label>
            )}
            <label className="flex flex-col gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
              <span className="text-[11px] text-[var(--muted)]">
                Beam Thickness: <strong className="text-[var(--ink)]">{cfg.borderBeamSizePx ?? 3}px</strong>
              </span>
              <input
                type="range"
                min={1}
                max={8}
                step={0.5}
                value={cfg.borderBeamSizePx ?? 3}
                onChange={(e) => patch({ borderBeamSizePx: Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
              <span className="text-[11px] text-[var(--muted)]">
                Light Tail Length: <strong className="text-[var(--ink)]">{cfg.borderBeamTailPct ?? 34}%</strong>
              </span>
              <input
                type="range"
                min={12}
                max={70}
                step={2}
                value={cfg.borderBeamTailPct ?? 34}
                onChange={(e) => patch({ borderBeamTailPct: Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
              <span className="text-[11px] text-[var(--muted)]">
                Orbit Speed: <strong className="text-[var(--ink)]">{cfg.borderBeamSpeedSec ?? 3.2}s</strong>
              </span>
              <input
                type="range"
                min={1}
                max={10}
                step={0.2}
                value={cfg.borderBeamSpeedSec ?? 3.2}
                onChange={(e) => patch({ borderBeamSpeedSec: Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </label>
          </div>
        )}
      </div>

      {/* Configurable Multi-Stop Gradient Studio with Movable Points + 10 Effects */}
      {cfg.useGradient && (
        <div className="p-3 rounded-xl bg-[var(--canvas)] border border-[var(--border)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Interactive Gradient Points ({stops.length}/6)
              </span>
              <span className="ml-2 text-[10px] text-[var(--muted)]">
                Drag handles to move · Click bar to add point
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {CTA_GRADIENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    const mapped = preset.stops.map((s, idx) => ({
                      id: `stop-${preset.id}-${idx}`,
                      color: s.color,
                      position: s.position,
                    }));
                    setSelectedStopId(mapped[0].id);
                    patch({
                      gradientAngle: preset.angle,
                      gradientStops: mapped,
                      bgColor: mapped[0].color,
                      bgGradientTo: mapped[mapped.length - 1].color,
                    });
                  }}
                  className="px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] text-[10px] font-medium text-[var(--ink)] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Draggable Multi-Point Gradient Rail */}
          <div
            ref={railRef}
            onClick={handleRailClick}
            onPointerMove={handleRailPointerMove}
            onPointerUp={() => setDraggingStopId(null)}
            onPointerCancel={() => setDraggingStopId(null)}
            className="relative h-9 rounded-lg border border-[var(--border)] cursor-crosshair select-none touch-none shadow-inner"
            style={{ background: railPreviewCss }}
          >
            {stops.map((stop, idx) => {
              const isSelected = activeStop?.id === stop.id;
              return (
                <button
                  key={stop.id}
                  type="button"
                  data-stop-handle={stop.id}
                  aria-label={`Gradient point ${idx + 1} at ${stop.position}%`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setSelectedStopId(stop.id);
                    setDraggingStopId(stop.id);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedStopId(stop.id);
                  }}
                  className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-7 rounded-md border-2 shadow-md cursor-ew-resize transition-transform ${
                    isSelected
                      ? 'border-white ring-2 ring-[var(--accent)] scale-110 z-20'
                      : 'border-white/90 hover:scale-105 z-10'
                  }`}
                  style={{ left: `${stop.position}%`, backgroundColor: stop.color }}
                />
              );
            })}
          </div>

          {/* Selected Stop Controls + Angle & Speed */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            {activeStop && (
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <input
                  type="color"
                  value={activeStop.color}
                  onChange={(e) =>
                    updateStops(stops.map((s) => (s.id === activeStop.id ? { ...s, color: e.target.value } : s)))
                  }
                  className="h-6 w-8 rounded border border-[var(--border)] cursor-pointer shrink-0"
                  aria-label="Selected gradient point color"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-[10px] text-[var(--muted)]">
                    <span>Point Position</span>
                    <span className="font-mono text-[var(--ink)]">{activeStop.position}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={activeStop.position}
                    onChange={(e) =>
                      updateStops(
                        stops.map((s) =>
                          s.id === activeStop.id ? { ...s, position: Number(e.target.value) } : s
                        )
                      )
                    }
                    className="w-full accent-[var(--accent)]"
                  />
                </div>
                {stops.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeStop(activeStop.id)}
                    title="Remove point"
                    aria-label="Remove gradient point"
                    className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <label className="flex flex-col justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
              <span className="text-[11px] text-[var(--muted)]">
                Angle: <strong className="text-[var(--ink)]">{cfg.gradientAngle ?? 135}°</strong>
              </span>
              <input
                type="range"
                min={0}
                max={360}
                step={5}
                value={cfg.gradientAngle ?? 135}
                onChange={(e) => patch({ gradientAngle: Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </label>

            <label className="flex flex-col justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
              <span className="text-[11px] text-[var(--muted)]">
                Effect Speed: <strong className="text-[var(--ink)]">{cfg.gradientSpeedSec ?? 5}s</strong>
              </span>
              <input
                type="range"
                min={1.5}
                max={12}
                step={0.5}
                value={cfg.gradientSpeedSec ?? 5}
                onChange={(e) => patch({ gradientSpeedSec: Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </label>
          </div>

          {/* 10 Animated Gradient Effects Picker */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Gradient Animation Effect (10 Effects)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-1.5">
              {CTA_GRADIENT_EFFECTS.map((efx) => (
                <button
                  key={efx.id}
                  type="button"
                  onClick={() => patch({ gradientEffect: efx.id as CtaButtonGradientEffect })}
                  title={efx.description}
                  className={`px-2 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                    gradEffect === efx.id
                      ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-sm'
                      : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  <div className="text-[11px] font-semibold leading-tight truncate">{efx.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full 66-Icon Library Picker + Position */}
      <div className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Button Icon ({CTA_ICON_OPTIONS.find((i) => i.id === cfg.icon)?.label || cfg.icon || 'None'})
          </span>
          <div className="inline-flex items-center gap-1 text-[11px]">
            <span className="text-[var(--muted)] mr-1">Position:</span>
            {(['left', 'right'] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => patch({ iconPosition: pos })}
                className={`px-2 py-0.5 rounded border text-[11px] capitalize cursor-pointer ${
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
        <IconPicker
          value={cfg.icon === 'none' ? '' : String(cfg.icon)}
          onChange={(iconId) => patch({ icon: (iconId || 'none') as CtaButtonConfig['icon'] })}
          allowNone
          compact
        />
      </div>

      {/* Live Preview (Border Beam + Movable Multi-Stop Gradient Effects + Click Ripple) */}
      <div
        className="p-6 rounded-xl bg-[var(--canvas)] border border-[var(--border)] flex flex-col gap-2"
        style={{
          alignItems:
            cfg.align === 'left' ? 'flex-start' : cfg.align === 'right' ? 'flex-end' : 'center',
        }}
      >
        <button
          type="button"
          onClick={triggerPreviewRipple}
          className={`relative overflow-hidden inline-flex items-center justify-center gap-2 font-semibold transition-transform hover:-translate-y-0.5 select-none cursor-pointer isolation-auto ${
            cfg.rainbowEffect && !hasBeam ? 'vsl-admin-rainbow-btn' : ''
          } ${gradEffect !== 'none' ? `vsl-cta-gefx-${gradEffect}` : ''}`}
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
            color: cfg.textColor,
            borderRadius: radiusCss,
            border: hasBeam ? 'none' : `${cfg.borderWidthPx ?? 1.5}px solid ${cfg.borderColor}`,
            borderBottom: cfg.is3D
              ? `4px solid ${cfg.depthColor || '#1e3a8a'}`
              : hasBeam
              ? 'none'
              : `${cfg.borderWidthPx ?? 1.5}px solid ${cfg.borderColor}`,
            boxShadow: shadowCss,
            clipPath:
              cfg.shape === 'chamfer'
                ? 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)'
                : undefined,
            ['--vsl-cta-bg' as string]: previewBgCss,
            ['--vsl-cta-grad-angle' as string]: `${cfg.gradientAngle ?? 135}deg`,
            ['--vsl-cta-grad-speed' as string]: `${cfg.gradientSpeedSec ?? 5}s`,
            ['--vsl-cta-beam-grad' as string]: beamConic,
            ['--vsl-cta-beam-size' as string]: `${cfg.borderBeamSizePx ?? 3}px`,
            ['--vsl-cta-beam-speed' as string]: `${cfg.borderBeamSpeedSec ?? 3.2}s`,
            ['--vsl-cta-beam-glow' as string]: cfg.borderBeamColor || '#38bdf8',
          }}
        >
          <span
            className="vsl-cta-face"
            aria-hidden="true"
            style={
              hasBeam
                ? { boxShadow: `inset 0 0 0 ${cfg.borderWidthPx ?? 1.5}px ${cfg.borderColor}` }
                : undefined
            }
          />
          {hasBeam && <span className="vsl-cta-beam-ring" aria-hidden="true" />}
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
              className="pointer-events-none absolute rounded-full animate-ping z-20"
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
        {(hasBeam || gradEffect !== 'none' || cfg.rippleEffect) && (
          <span className="text-[10px] font-mono text-[var(--muted)]">
            {[
              hasBeam ? `Border Beam: ${beamMode}` : '',
              gradEffect !== 'none' ? `Gradient FX: ${gradEffect}` : '',
              cfg.rippleEffect ? 'Click preview to test ripple' : '',
            ]
              .filter(Boolean)
              .join(' · ')}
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
