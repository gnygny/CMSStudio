import type {
  AnnouncementBarConfig,
  BubbleAnimationConfig,
  CardStackConfig,
  CountdownBlockConfig,
  ExpandableCardConfig,
  FloatingButtonsConfig,
  IconShowcaseConfig,
  ImageCompareConfig,
  LottieBlockConfig,
  LottiePresetId,
  MetricCardConfig,
  PostEntry,
  SplitButtonConfig,
} from '../types/cms';
import {
  getFloatingPetPreset,
  normalizeFloatingPetType,
  renderFloatingPetSvgMarkup,
} from './floatingPets';
import { renderIconSvg } from './iconLibrary';
import { sanitizeCssColor, sanitizeMediaUrl, sanitizeUrl } from './security';

function esc(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function safeColor(color: string | undefined, fallback: string): string {
  return sanitizeCssColor(color || '', fallback);
}

function safeUrl(url: string | undefined, fallback = '#'): string {
  if (!url) return fallback;
  const clean = sanitizeUrl(url);
  return clean || fallback;
}

function safeImg(url: string | undefined): string {
  if (!url) return '';
  return sanitizeMediaUrl(url) || '';
}

const REAL_DEFAULT_IMAGES = {
  arch: '/src/assets/images/hero_architecture_studio_1796979379396.jpg',
  desk: '/src/assets/images/hero_editorial_desk_1796979379167.jpg',
  book: '/src/assets/images/product_monograph_book_1796979378710.jpg',
};

function remapLegacyBrokenAssetUrl(url: string | undefined, fallback: string): string {
  const clean = safeImg(url);
  if (!clean) return fallback;
  if (/\/src\/assets\/images\/(?:architecture-01|hero-arch)\.jpg$/i.test(clean)) return REAL_DEFAULT_IMAGES.arch;
  if (/\/src\/assets\/images\/architecture-02\.jpg$/i.test(clean)) return REAL_DEFAULT_IMAGES.desk;
  if (/\/src\/assets\/images\/editorial-01\.jpg$/i.test(clean)) return REAL_DEFAULT_IMAGES.book;
  return clean;
}

// ============================================================================
// 1. SPLIT-BUTTON BLOCK (https://uiarc.dev/components/split-button)
// ============================================================================

export function createDefaultSplitButtonConfig(): SplitButtonConfig {
  return {
    primaryLabel: 'Publish Release',
    primaryUrl: '#publish',
    primaryOpenInNewTab: false,
    primaryIcon: 'rocket',
    selectionMode: 'navigate',
    variant: 'solid',
    size: 'md',
    radius: 'md',
    bgColor: '#2563eb',
    textColor: '#ffffff',
    accentColor: '#1d4ed8',
    align: 'left',
    options: [
      {
        id: 'sb-1',
        label: 'Save as Draft',
        description: 'Store changes without updating the live static build',
        url: '#draft',
        openInNewTab: false,
        icon: 'file-text',
      },
      {
        id: 'sb-2',
        label: 'Export Static ZIP',
        description: 'Compile an offline-ready HTML5 bundle',
        url: '#export',
        openInNewTab: false,
        icon: 'download',
      },
      {
        id: 'sb-3',
        label: 'Open Live Preview',
        description: 'Inspect rendered pages in a clean viewport',
        url: '#preview',
        openInNewTab: false,
        icon: 'external',
      },
    ],
  };
}

export function normalizeSplitButtonConfig(raw?: Partial<SplitButtonConfig>): SplitButtonConfig {
  const def = createDefaultSplitButtonConfig();
  return {
    ...def,
    ...raw,
    selectionMode: raw?.selectionMode === 'select-primary' ? 'select-primary' : 'navigate',
    bgColor: safeColor(raw?.bgColor, def.bgColor),
    textColor: safeColor(raw?.textColor, def.textColor),
    accentColor: safeColor(raw?.accentColor, def.accentColor),
    options:
      Array.isArray(raw?.options) && raw.options.length > 0
        ? raw.options.slice(0, 12).map((o, i) => ({
            id: o.id || `sb-${i + 1}`,
            label: String(o.label || `Option ${i + 1}`),
            description: o.description ? String(o.description) : '',
            url: String(o.url || '#'),
            openInNewTab: Boolean(o.openInNewTab),
            icon: o.icon || 'arrow-right',
          }))
        : def.options,
  };
}

export function renderSplitButtonStaticHtml(raw?: Partial<SplitButtonConfig>): string {
  const cfg = normalizeSplitButtonConfig(raw);
  const href = safeUrl(cfg.primaryUrl, '#');
  const targetAttr = cfg.primaryOpenInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
  const radiusVal =
    cfg.radius === 'full' ? '9999px' : cfg.radius === 'lg' ? '14px' : cfg.radius === 'sm' ? '6px' : '10px';
  const iconHtml =
    cfg.primaryIcon && cfg.primaryIcon !== 'none'
      ? `<span class="vsl-sb-ico">${renderIconSvg(cfg.primaryIcon, { size: 16 })}</span>`
      : '';

  const menuItems = cfg.options
    .map((opt) => {
      const optHref = safeUrl(opt.url, '#');
      const optTarget = opt.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
      const optIco =
        opt.icon && opt.icon !== 'none'
          ? `<span class="vsl-sb-item-ico">${renderIconSvg(opt.icon, { size: 15 })}</span>`
          : '';
      return `<a class="vsl-sb-item" href="${esc(optHref)}"${optTarget} data-sb-label="${esc(opt.label)}" data-sb-url="${esc(optHref)}" data-sb-newtab="${opt.openInNewTab ? '1' : '0'}" role="menuitem">
        ${optIco}
        <span class="vsl-sb-item-body">
          <span class="vsl-sb-item-title">${esc(opt.label)}</span>
          ${opt.description ? `<span class="vsl-sb-item-desc">${esc(opt.description)}</span>` : ''}
        </span>
        <span class="vsl-sb-item-arrow" aria-hidden="true">${opt.openInNewTab ? '&#8599;' : '&rarr;'}</span>
      </a>`;
    })
    .join('');

  return `<div class="vsl-sb-wrap vsl-sb-align-${esc(cfg.align)}" data-vsl-split-btn="true" data-select-mode="${esc(cfg.selectionMode || 'navigate')}">
    <div class="vsl-sb-group vsl-sb-v-${esc(cfg.variant)} vsl-sb-sz-${esc(cfg.size)}" style="--vsl-sb-bg:${esc(cfg.bgColor)};--vsl-sb-fg:${esc(cfg.textColor)};--vsl-sb-accent:${esc(cfg.accentColor)};--vsl-sb-r:${radiusVal};">
      <a class="vsl-sb-main" href="${esc(href)}"${targetAttr}>${iconHtml}<span class="vsl-sb-main-lbl">${esc(cfg.primaryLabel)}</span></a>
      <button type="button" class="vsl-sb-toggle" aria-haspopup="menu" aria-expanded="false" aria-label="More actions">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <div class="vsl-sb-menu" role="menu" hidden>${menuItems}</div>
    </div>
  </div>`;
}

// ============================================================================
// 2. FLOATING-BUTTONS GROUP (https://uiarc.dev/components/floating-button-group)
// ============================================================================

export function createDefaultFloatingButtonsConfig(): FloatingButtonsConfig {
  return {
    triggerLabel: 'Quick Actions',
    triggerIcon: 'plus',
    position: 'inline-right',
    direction: 'up',
    style: 'glass',
    accentColor: '#2563eb',
    textColor: '#ffffff',
    defaultOpen: false,
    showTooltips: true,
    actions: [
      { id: 'fb-1', label: 'Contact Studio', url: '#contact', icon: 'mail', color: '#2563eb' },
      { id: 'fb-2', label: 'Share Page', url: '#share', icon: 'share', color: '#0f766e' },
      { id: 'fb-3', label: 'Explore Store', url: 'store.html', icon: 'bag', color: '#7c3aed' },
    ],
  };
}

export function normalizeFloatingButtonsConfig(raw?: Partial<FloatingButtonsConfig>): FloatingButtonsConfig {
  const def = createDefaultFloatingButtonsConfig();
  return {
    ...def,
    ...raw,
    accentColor: safeColor(raw?.accentColor, def.accentColor),
    textColor: safeColor(raw?.textColor, def.textColor),
    actions:
      Array.isArray(raw?.actions) && raw.actions.length > 0
        ? raw.actions.slice(0, 8).map((a, i) => ({
            id: a.id || `fb-${i + 1}`,
            label: String(a.label || `Action ${i + 1}`),
            url: String(a.url || '#'),
            openInNewTab: Boolean(a.openInNewTab),
            icon: a.icon || 'sparkles',
            color: safeColor(a.color, def.accentColor),
          }))
        : def.actions,
  };
}

export function renderFloatingButtonsStaticHtml(raw?: Partial<FloatingButtonsConfig>): string {
  const cfg = normalizeFloatingButtonsConfig(raw);
  const actionsHtml = cfg.actions
    .map((act, idx) => {
      const href = safeUrl(act.url, '#');
      const target = act.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
      const angleDeg = cfg.actions.length > 1 ? 180 + (idx / (cfg.actions.length - 1)) * 90 : 225;
      const rad = (angleDeg * Math.PI) / 180;
      const arcX = Math.round(Math.cos(rad) * 76);
      const arcY = Math.round(Math.sin(rad) * 76);
      return `<a class="vsl-fab-item" href="${esc(href)}"${target} style="--vsl-fab-i:${idx};--vsl-fab-color:${esc(act.color || cfg.accentColor)};--vsl-arc-x:${arcX}px;--vsl-arc-y:${arcY}px;" title="${esc(act.label)}">
        <span class="vsl-fab-ico">${renderIconSvg(act.icon, { size: 16 })}</span>
        ${cfg.showTooltips ? `<span class="vsl-fab-tip">${esc(act.label)}</span>` : ''}
      </a>`;
    })
    .join('');

  return `<div class="vsl-fab-wrap vsl-fab-pos-${esc(cfg.position)} vsl-fab-dir-${esc(cfg.direction)} vsl-fab-style-${esc(cfg.style)}${cfg.defaultOpen ? ' is-open' : ''}" data-vsl-fab-group="true" style="--vsl-fab-accent:${esc(cfg.accentColor)};--vsl-fab-fg:${esc(cfg.textColor)};">
    <div class="vsl-fab-stage">
      <div class="vsl-fab-actions" role="group" aria-label="${esc(cfg.triggerLabel)}">${actionsHtml}</div>
      <button type="button" class="vsl-fab-trigger" aria-expanded="${cfg.defaultOpen ? 'true' : 'false'}" aria-label="${esc(cfg.triggerLabel)}">
        <span class="vsl-fab-trig-ico">${renderIconSvg(cfg.triggerIcon, { size: 18 })}</span>
        ${cfg.style === 'pill' ? `<span class="vsl-fab-trig-lbl">${esc(cfg.triggerLabel)}</span>` : ''}
      </button>
    </div>
  </div>`;
}

// ============================================================================
// 3. EXPANDABLE CARD BLOCK (https://uiarc.dev/components/expandable-card)
// ============================================================================

export function createDefaultExpandableCardConfig(): ExpandableCardConfig {
  return {
    heading: 'Interactive Case Studies',
    layout: 'grid-2',
    expandMode: 'inline',
    surface: 'clean',
    accentColor: '#2563eb',
    radiusPx: 14,
    items: [
      {
        id: 'ec-1',
        title: 'Post-Quantum Static Vault',
        subtitle: 'ML-KEM-768 + AES-256-GCM',
        badge: 'Security',
        icon: 'shield-check',
        imageUrl: '',
        summary: 'Zero-database architecture with instant offline builds and per-gateway secret sealing.',
        expandedContent:
          'Every content file, media catalog entry, and payment credential is sealed on disk with hybrid post-quantum key encapsulation. Static exports contain zero database credentials and run natively on Apache, Nginx, Caddy, or edge CDNs.',
        ctaLabel: 'Read Technical Notes',
        ctaUrl: '#architecture',
        accentColor: '#2563eb',
      },
      {
        id: 'ec-2',
        title: 'Zero-Dependency Runtime',
        subtitle: 'Tree-Shaken Static HTML5',
        badge: 'Performance',
        icon: 'zap',
        imageUrl: '',
        summary: 'Only the CSS and vanilla JS for blocks actually used on your site are included in the final bundle.',
        expandedContent:
          'Before exporting, the optimizer inspects every published post, page, nested layout column, and enabled plugin. Unused widgets add 0 bytes to the generated stylesheet and runtime script.',
        ctaLabel: 'Explore Export Audit',
        ctaUrl: '#export',
        accentColor: '#0f766e',
      },
    ],
  };
}

export function normalizeExpandableCardConfig(raw?: Partial<ExpandableCardConfig>): ExpandableCardConfig {
  const def = createDefaultExpandableCardConfig();
  return {
    ...def,
    ...raw,
    accentColor: safeColor(raw?.accentColor, def.accentColor),
    radiusPx: clamp(Number(raw?.radiusPx ?? def.radiusPx), 0, 28),
    items:
      Array.isArray(raw?.items) && raw.items.length > 0
        ? raw.items.slice(0, 12).map((it, i) => ({
            id: it.id || `ec-${i + 1}`,
            title: String(it.title || `Card ${i + 1}`),
            subtitle: String(it.subtitle || ''),
            badge: it.badge ? String(it.badge) : '',
            icon: it.icon || 'sparkles',
            imageUrl: it.imageUrl ? safeImg(it.imageUrl) : '',
            summary: String(it.summary || ''),
            expandedContent: String(it.expandedContent || ''),
            ctaLabel: it.ctaLabel ? String(it.ctaLabel) : '',
            ctaUrl: it.ctaUrl ? String(it.ctaUrl) : '',
            ctaOpenInNewTab: Boolean(it.ctaOpenInNewTab),
            accentColor: safeColor(it.accentColor, raw?.accentColor || def.accentColor),
          }))
        : def.items,
  };
}

export function renderExpandableCardStaticHtml(raw?: Partial<ExpandableCardConfig>): string {
  const cfg = normalizeExpandableCardConfig(raw);
  const cardsHtml = cfg.items
    .map((item) => {
      const ico =
        item.icon && item.icon !== 'none'
          ? `<span class="vsl-ec-ico">${renderIconSvg(item.icon, { size: 17 })}</span>`
          : '';
      const img = item.imageUrl
        ? `<div class="vsl-ec-media"><img src="${esc(item.imageUrl)}" alt="${esc(item.title)}" loading="lazy" referrerpolicy="no-referrer" /></div>`
        : '';
      const cleanHref = item.ctaUrl && item.ctaUrl.trim() ? safeUrl(item.ctaUrl.trim(), '') : '';
      const targetAttr = item.ctaOpenInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
      const titleInner = cleanHref
        ? `<a class="vsl-ec-title-link" href="${esc(cleanHref)}"${targetAttr}>${esc(item.title)}</a>`
        : esc(item.title);
      const cta = cleanHref
        ? `<a class="vsl-ec-cta" href="${esc(cleanHref)}"${targetAttr}>${esc(item.ctaLabel || 'Explore link')} ${item.ctaOpenInNewTab ? '&#8599;' : '&rarr;'}</a>`
        : '';
      return `<article class="vsl-ec-card" data-vsl-ec-item="true"${cleanHref ? ` data-ec-href="${esc(cleanHref)}"` : ''} style="--vsl-ec-accent:${esc(item.accentColor || cfg.accentColor)};">
        ${img}
        <div class="vsl-ec-head">
          <div class="vsl-ec-meta">
            ${ico}
            <div>
              ${item.badge ? `<span class="vsl-ec-badge">${esc(item.badge)}</span>` : ''}
              <h4 class="vsl-ec-title">${titleInner}</h4>
              ${item.subtitle ? `<div class="vsl-ec-sub">${esc(item.subtitle)}</div>` : ''}
            </div>
          </div>
          <button type="button" class="vsl-ec-btn" aria-expanded="false" aria-label="Expand ${esc(item.title)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path class="vsl-ec-plus-v" d="M12 5v14"/></svg>
          </button>
        </div>
        <p class="vsl-ec-summary">${esc(item.summary)}</p>
        <div class="vsl-ec-body" hidden>
          <div class="vsl-ec-body-inner">
            <p>${esc(item.expandedContent)}</p>
            ${cta}
          </div>
        </div>
      </article>`;
    })
    .join('');

  return `<section class="vsl-ec-wrap vsl-ec-surface-${esc(cfg.surface)} vsl-ec-mode-${esc(cfg.expandMode)}" data-vsl-expandable-cards="${esc(cfg.expandMode)}" style="--vsl-ec-r:${cfg.radiusPx}px;--vsl-ec-accent:${esc(cfg.accentColor)};">
    ${cfg.heading ? `<h3 class="vsl-ec-heading">${esc(cfg.heading)}</h3>` : ''}
    <div class="vsl-ec-grid vsl-ec-layout-${esc(cfg.layout)}">${cardsHtml}</div>
  </section>`;
}

// ============================================================================
// 4. FLOATING PETS ANIMATION (6 animated customizable pets — no plans/content)
// ============================================================================

export function createDefaultBubbleAnimationConfig(): BubbleAnimationConfig {
  return {
    petType: 'bubble',
    bubbleSizePx: 104,
    mood: 'idle',
    sphereColor: '#f8fafc',
    accentColor: '#3b82f6',
    eyeColor: '#0f172a',
    speed: 1,
    pointerFollow: true,
    showEyes: true,
    showCrest: true,
    showShadow: true,
    showSpeechBubble: false,
    speechText: '',
    speechSide: 'right',
    align: 'center',
    bgTransparent: true,
    bgColor: '#f8fafc',
    textColor: '#0f172a',
    clickAudioEnabled: false,
    clickAudioUrl: '',
    clickAudioVolume: 0.85,
    showPricingCards: false,
    plans: [],
  };
}

export function normalizeBubbleAnimationConfig(raw?: Partial<BubbleAnimationConfig>): BubbleAnimationConfig {
  const def = createDefaultBubbleAnimationConfig();
  const petType = normalizeFloatingPetType(raw?.petType);
  const rawMood = String(raw?.mood || '');
  const mappedMood = rawMood === 'thinking' ? 'think' : rawMood === 'talking' ? 'talk' : rawMood;
  const validMoods = new Set(['idle', 'wave', 'think', 'happy', 'talk']);
  const mood = validMoods.has(mappedMood) ? (mappedMood as BubbleAnimationConfig['mood']) : def.mood;
  const align =
    raw?.align === 'left' || raw?.align === 'right' || raw?.align === 'center' ? raw.align : def.align;
  const speechSide = raw?.speechSide === 'left' ? 'left' : 'right';
  const rawAudioUrl = typeof raw?.clickAudioUrl === 'string' ? raw.clickAudioUrl.trim() : '';
  const cleanedAudio = rawAudioUrl ? sanitizeMediaUrl(rawAudioUrl) : '';
  const safeAudioUrl = cleanedAudio === '#' ? '' : cleanedAudio;

  return {
    ...def,
    ...raw,
    petType,
    bubbleSizePx: clamp(Math.round(Number(raw?.bubbleSizePx ?? def.bubbleSizePx)), 56, 220),
    mood,
    sphereColor: safeColor(raw?.sphereColor, def.sphereColor!),
    accentColor: safeColor(raw?.accentColor, def.accentColor!),
    eyeColor: safeColor(raw?.eyeColor, def.eyeColor!),
    speed: clamp(Number(raw?.speed ?? def.speed), 0.3, 3),
    pointerFollow: raw?.pointerFollow !== false,
    showEyes: raw?.showEyes !== false,
    showCrest: raw?.showCrest !== false,
    showShadow: raw?.showShadow !== false,
    showSpeechBubble: Boolean(raw?.showSpeechBubble),
    speechText: typeof raw?.speechText === 'string' ? raw.speechText.slice(0, 140) : '',
    speechSide,
    align,
    bgTransparent: raw?.bgTransparent !== false,
    bgColor: safeColor(raw?.bgColor, def.bgColor),
    textColor: safeColor(raw?.textColor, def.textColor),
    clickAudioEnabled: Boolean(raw?.clickAudioEnabled),
    clickAudioUrl: safeAudioUrl,
    clickAudioVolume: clamp(Number(raw?.clickAudioVolume ?? def.clickAudioVolume ?? 0.85), 0.1, 1),
    // Never render legacy pricing cards inside Floating Pets Animation
    showPricingCards: false,
    plans: [],
  };
}

export function renderBubbleAnimationStaticHtml(
  raw?: Partial<BubbleAnimationConfig>,
  mapUrl?: (url: string) => string
): string {
  const cfg = normalizeBubbleAnimationConfig(raw);
  const pet = normalizeFloatingPetType(cfg.petType);
  const preset = getFloatingPetPreset(pet);
  const size = cfg.bubbleSizePx || 104;
  const floatDur = (3.4 / (cfg.speed || 1)).toFixed(2);
  const uid = `pet_${pet}_${Math.abs(size * 31 + (cfg.accentColor || '').charCodeAt(1) * 17 + (cfg.sphereColor || '').charCodeAt(1) * 13)}`;
  const bgStyle = cfg.bgTransparent
    ? 'background:transparent;'
    : `background:${esc(cfg.bgColor)};padding:1.5rem;border-radius:16px;`;

  const svgHtml = renderFloatingPetSvgMarkup(cfg, uid, size);
  const shadowHtml = cfg.showShadow ? `<div class="vsl-pam-shadow" aria-hidden="true"></div>` : '';
  const speechHtml =
    cfg.showSpeechBubble && cfg.speechText && cfg.speechText.trim()
      ? `<div class="vsl-pam-speech vsl-pam-speech-${esc(cfg.speechSide || 'right')}">${esc(cfg.speechText.trim())}</div>`
      : '';

  const rawResolvedAudio =
    cfg.clickAudioEnabled && cfg.clickAudioUrl
      ? mapUrl
        ? mapUrl(cfg.clickAudioUrl)
        : cfg.clickAudioUrl
      : '';
  const audioSrc = rawResolvedAudio ? sanitizeMediaUrl(rawResolvedAudio) : '';
  const hasClickAudio = Boolean(cfg.clickAudioEnabled && audioSrc && audioSrc !== '#');
  const vol = clamp(Number(cfg.clickAudioVolume ?? 0.85), 0.1, 1).toFixed(2);

  const actorHtml = hasClickAudio
    ? `<button type="button" class="vsl-pam-actor vsl-pam-actor-btn has-audio" data-vsl-pet-trigger="true" aria-label="Click ${esc(preset.label)} to play audio" title="Click to play audio">
        ${svgHtml}
        ${shadowHtml}
      </button>
      <audio class="vsl-pam-audio" data-vsl-pet-audio="true" preload="metadata" src="${esc(audioSrc)}"></audio>`
    : `<div class="vsl-pam-actor" role="img" aria-label="Animated ${esc(preset.label)}">
        ${svgHtml}
        ${shadowHtml}
      </div>`;

  return `<div class="vsl-bub-wrap vsl-bub-align-${esc(cfg.align || 'center')} vsl-bub-mood-${esc(cfg.mood || 'idle')}" data-vsl-bubbles="true" data-pet="${esc(pet)}" data-follow="${cfg.pointerFollow ? '1' : '0'}" data-mood="${esc(cfg.mood || 'idle')}" data-click-audio="${hasClickAudio ? '1' : '0'}"${hasClickAudio ? ` data-audio-volume="${vol}"` : ''} style="${bgStyle}--vsl-pam-size:${size}px;--vsl-pam-dur:${floatDur}s;--vsl-pam-accent:${esc(cfg.accentColor)};--vsl-pam-fg:${esc(cfg.textColor)};">
    <div class="vsl-pam-stage vsl-pam-dir-${esc(cfg.speechSide || 'right')}">
      ${actorHtml}
      ${speechHtml}
    </div>
  </div>`;
}

// ============================================================================
// 5. LOTTIE / dotLottie ANIMATION BLOCK (https://github.com/LottieFiles/dotlottie-web)
// ============================================================================

export const LOTTIE_PRESETS: Array<{ id: LottiePresetId; label: string; description: string }> = [
  { id: 'orbit-pulse', label: 'Orbital Pulse Rings', description: 'Smooth concentric orbital satellites & pulse' },
  { id: 'success-check', label: 'Verified Checkmark', description: 'Elastic ring draw & confirmation stroke' },
  { id: 'wave-bars', label: 'Audio Spectrum Waves', description: 'Harmonized multi-bar kinetic waveform' },
  { id: 'spark-loader', label: 'Kinetic Spark', description: 'Rotating geometric star & particle trail' },
  { id: 'morph-cube', label: 'Isometric Cube Morph', description: 'Floating isometric wireframe morph loop' },
  { id: 'signal-radar', label: 'Quantum Radar Sweep', description: 'Radar sweep arc with telemetry pings' },
  { id: 'custom', label: 'Custom .lottie / JSON', description: 'Use your own uploaded Lottie JSON or HTTPS URL' },
];

export function createDefaultLottieBlockConfig(): LottieBlockConfig {
  return {
    sourceMode: 'preset',
    presetId: 'orbit-pulse',
    srcUrl: '',
    lottieJson: '',
    title: 'Interactive Vector Motion',
    caption: 'dotLottie-compatible motion player with zero-CDN offline playback',
    autoplay: true,
    loop: true,
    boomerang: false,
    speed: 1,
    trigger: 'always',
    showControls: true,
    showPlayButton: true,
    showProgressBar: true,
    widthPx: 320,
    heightPx: 240,
    bgColor: '#0f172a',
    accentColor: '#38bdf8',
    align: 'center',
  };
}

export function normalizeLottieBlockConfig(raw?: Partial<LottieBlockConfig>): LottieBlockConfig {
  const def = createDefaultLottieBlockConfig();
  const validModes = new Set(['media', 'preset', 'url', 'json']);
  const sourceMode = validModes.has(String(raw?.sourceMode))
    ? (raw!.sourceMode as LottieBlockConfig['sourceMode'])
    : def.sourceMode;
  const legacyControls = raw?.showControls !== false;
  const showPlayButton =
    typeof raw?.showPlayButton === 'boolean' ? raw.showPlayButton : legacyControls;
  const showProgressBar =
    typeof raw?.showProgressBar === 'boolean' ? raw.showProgressBar : legacyControls;
  return {
    ...def,
    ...raw,
    sourceMode,
    mediaId: raw?.mediaId ? String(raw.mediaId) : '',
    mediaTitle: raw?.mediaTitle ? String(raw.mediaTitle) : '',
    showPlayButton,
    showProgressBar,
    showControls: showPlayButton || showProgressBar,
    speed: clamp(Number(raw?.speed ?? def.speed), 0.25, 3),
    widthPx: clamp(Math.round(Number(raw?.widthPx ?? def.widthPx)), 140, 880),
    heightPx: clamp(Math.round(Number(raw?.heightPx ?? def.heightPx)), 120, 640),
    bgColor: safeColor(raw?.bgColor, def.bgColor),
    accentColor: safeColor(raw?.accentColor, def.accentColor),
    srcUrl: raw?.srcUrl ? safeImg(raw.srcUrl) || safeUrl(raw.srcUrl, '') : '',
    lottieJson: typeof raw?.lottieJson === 'string' ? raw.lottieJson.slice(0, 120000) : '',
  };
}

export function renderLottieBlockStaticHtml(raw?: Partial<LottieBlockConfig>): string {
  const cfg = normalizeLottieBlockConfig(raw);
  const safeJsonPayload =
    cfg.sourceMode === 'json' && cfg.lottieJson
      ? esc(cfg.lottieJson.replace(/<\/script/gi, '<\\/script'))
      : '';
  const dataAttrs = [
    `data-vsl-lottie="true"`,
    `data-mode="${esc(cfg.sourceMode)}"`,
    `data-preset="${esc(cfg.presetId)}"`,
    `data-src="${esc(cfg.srcUrl)}"`,
    cfg.mediaTitle ? `data-media-title="${esc(cfg.mediaTitle)}"` : '',
    `data-autoplay="${cfg.autoplay ? '1' : '0'}"`,
    `data-loop="${cfg.loop ? '1' : '0'}"`,
    `data-boomerang="${cfg.boomerang ? '1' : '0'}"`,
    `data-speed="${cfg.speed}"`,
    `data-trigger="${esc(cfg.trigger)}"`,
    `data-accent="${esc(cfg.accentColor)}"`,
  ]
    .filter(Boolean)
    .join(' ');

  const showAnyControl = Boolean(cfg.showPlayButton || cfg.showProgressBar);

  return `<figure class="vsl-lottie-wrap vsl-lottie-align-${esc(cfg.align)}" ${dataAttrs} style="--vsl-lt-bg:${esc(cfg.bgColor)};--vsl-lt-accent:${esc(cfg.accentColor)};--vsl-lt-w:${cfg.widthPx}px;--vsl-lt-h:${cfg.heightPx}px;">
    ${cfg.title ? `<div class="vsl-lottie-title">${esc(cfg.title)}</div>` : ''}
    <div class="vsl-lottie-stage">
      <canvas class="vsl-lottie-canvas" width="${cfg.widthPx * 2}" height="${cfg.heightPx * 2}" aria-label="${esc(cfg.title || cfg.mediaTitle || 'Lottie animation')}"></canvas>
      ${safeJsonPayload ? `<script type="application/json" class="vsl-lottie-json">${safeJsonPayload}</script>` : ''}
    </div>
    ${
      showAnyControl
        ? `<div class="vsl-lottie-ctrl">
            ${cfg.showPlayButton ? `<button type="button" class="vsl-lt-play" aria-label="Play or pause animation">${cfg.autoplay ? 'Pause' : 'Play'}</button>` : ''}
            ${cfg.showProgressBar ? `<input type="range" class="vsl-lt-scrub" min="0" max="100" value="0" aria-label="Animation progress" />` : ''}
            <span class="vsl-lt-speed">${cfg.speed.toFixed(1)}x</span>
          </div>`
        : ''
    }
    ${cfg.caption ? `<figcaption class="vsl-lottie-cap">${esc(cfg.caption)}</figcaption>` : ''}
  </figure>`;
}

// ============================================================================
// 6. CUSTOMIZABLE ICON / ICON GRID BLOCK
// ============================================================================

export function createDefaultIconShowcaseConfig(): IconShowcaseConfig {
  return {
    heading: 'Core Capabilities',
    layout: 'grid-4',
    sizePx: 26,
    strokeWidth: 1.9,
    shape: 'rounded',
    surface: 'soft',
    hoverAnimation: 'lift',
    accentColor: '#2563eb',
    align: 'center',
    items: [
      { id: 'ic-1', icon: 'shield-check', label: 'Post-Quantum', caption: 'ML-KEM-768 vault' },
      { id: 'ic-2', icon: 'zap', label: 'Static Speed', caption: 'Sub-50ms edge HTML5' },
      { id: 'ic-3', icon: 'layers', label: 'Modular Blocks', caption: 'Composable sections' },
      { id: 'ic-4', icon: 'globe', label: 'Any Webserver', caption: 'Zero runtime lock-in' },
    ],
  };
}

export function normalizeIconShowcaseConfig(raw?: Partial<IconShowcaseConfig>): IconShowcaseConfig {
  const def = createDefaultIconShowcaseConfig();
  return {
    ...def,
    ...raw,
    sizePx: clamp(Math.round(Number(raw?.sizePx ?? def.sizePx)), 16, 72),
    strokeWidth: clamp(Number(raw?.strokeWidth ?? def.strokeWidth), 1.1, 3),
    accentColor: safeColor(raw?.accentColor, def.accentColor),
    items:
      Array.isArray(raw?.items) && raw.items.length > 0
        ? raw.items.slice(0, 24).map((it, i) => ({
            id: it.id || `ic-${i + 1}`,
            icon: it.icon || 'sparkles',
            label: String(it.label || ''),
            caption: it.caption ? String(it.caption) : '',
            url: it.url ? String(it.url) : '',
            color: it.color ? safeColor(it.color, raw?.accentColor || def.accentColor) : undefined,
          }))
        : def.items,
  };
}

export function renderIconShowcaseStaticHtml(raw?: Partial<IconShowcaseConfig>): string {
  const cfg = normalizeIconShowcaseConfig(raw);
  const itemsHtml = cfg.items
    .map((it) => {
      const col = it.color || cfg.accentColor;
      const svg = renderIconSvg(it.icon, { size: cfg.sizePx, strokeWidth: cfg.strokeWidth });
      const inner = `<span class="vsl-ics-badge vsl-ics-shape-${esc(cfg.shape)} vsl-ics-surf-${esc(cfg.surface)}" style="--vsl-ics-col:${esc(col)};">${svg}</span>
        ${it.label ? `<span class="vsl-ics-lbl">${esc(it.label)}</span>` : ''}
        ${it.caption ? `<span class="vsl-ics-cap">${esc(it.caption)}</span>` : ''}`;
      if (it.url && it.url.trim()) {
        return `<a class="vsl-ics-item vsl-ics-anim-${esc(cfg.hoverAnimation)}" href="${esc(safeUrl(it.url, '#'))}">${inner}</a>`;
      }
      return `<div class="vsl-ics-item vsl-ics-anim-${esc(cfg.hoverAnimation)}">${inner}</div>`;
    })
    .join('');

  return `<section class="vsl-ics-wrap vsl-ics-align-${esc(cfg.align)}">
    ${cfg.heading ? `<h3 class="vsl-ics-heading">${esc(cfg.heading)}</h3>` : ''}
    <div class="vsl-ics-grid vsl-ics-layout-${esc(cfg.layout)}">${itemsHtml}</div>
  </section>`;
}

// ============================================================================
// 7. ANNOUNCEMENT BAR BLOCK (https://uiarc.dev/components/announcement-bar)
// ============================================================================

export function createDefaultAnnouncementBarConfig(): AnnouncementBarConfig {
  return {
    badge: 'NEW RELEASE',
    icon: 'megaphone',
    messages: [
      'Verselio Studio now supports multi-CMS workspaces, Mega-Menu Morph, and 14 new interactive charts.',
      'Zero cookies, zero database dependencies — deploy static HTML5 anywhere in seconds.',
    ],
    ctaLabel: 'Explore Release',
    ctaUrl: '#release',
    ctaOpenInNewTab: false,
    dismissible: true,
    sticky: false,
    rotateIntervalSec: 5,
    theme: 'gradient',
    bgColor: '#1d4ed8',
    bgGradientTo: '#7c3aed',
    textColor: '#ffffff',
    radiusPx: 12,
  };
}

export function normalizeAnnouncementBarConfig(raw?: Partial<AnnouncementBarConfig>): AnnouncementBarConfig {
  const def = createDefaultAnnouncementBarConfig();
  const messages =
    Array.isArray(raw?.messages) && raw.messages.filter((m) => String(m || '').trim()).length > 0
      ? raw.messages.map((m) => String(m).trim()).filter(Boolean).slice(0, 8)
      : def.messages;
  return {
    ...def,
    ...raw,
    messages,
    rotateIntervalSec: clamp(Math.round(Number(raw?.rotateIntervalSec ?? def.rotateIntervalSec)), 0, 30),
    bgColor: safeColor(raw?.bgColor, def.bgColor),
    bgGradientTo: safeColor(raw?.bgGradientTo, def.bgGradientTo),
    textColor: safeColor(raw?.textColor, def.textColor),
    radiusPx: clamp(Math.round(Number(raw?.radiusPx ?? def.radiusPx)), 0, 28),
  };
}

export function renderAnnouncementBarStaticHtml(raw?: Partial<AnnouncementBarConfig>): string {
  const cfg = normalizeAnnouncementBarConfig(raw);
  const ico =
    cfg.icon && cfg.icon !== 'none'
      ? `<span class="vsl-ab-ico">${renderIconSvg(cfg.icon, { size: 15 })}</span>`
      : '';
  const msgsHtml = cfg.messages
    .map(
      (msg, idx) =>
        `<span class="vsl-ab-msg${idx === 0 ? ' is-active' : ''}" data-msg-idx="${idx}">${esc(msg)}</span>`
    )
    .join('');
  const ctaHref = cfg.ctaUrl && cfg.ctaUrl.trim() ? safeUrl(cfg.ctaUrl.trim(), '#') : '#';
  const cta = cfg.ctaLabel && cfg.ctaLabel.trim()
    ? `<a class="vsl-ab-cta" href="${esc(ctaHref)}"${
        cfg.ctaOpenInNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''
      }>${esc(cfg.ctaLabel)} ${cfg.ctaOpenInNewTab ? '&#8599;' : '&rarr;'}</a>`
    : '';
  const dismiss = cfg.dismissible
    ? `<button type="button" class="vsl-ab-close" aria-label="Dismiss announcement">&times;</button>`
    : '';

  return `<aside class="vsl-ab-bar vsl-ab-theme-${esc(cfg.theme)}${cfg.sticky ? ' is-sticky' : ''}" data-vsl-announcement="true" data-rotate-sec="${cfg.rotateIntervalSec}" style="--vsl-ab-bg:${esc(cfg.bgColor)};--vsl-ab-bg2:${esc(cfg.bgGradientTo)};--vsl-ab-fg:${esc(cfg.textColor)};--vsl-ab-r:${cfg.radiusPx}px;" role="region" aria-label="Announcement">
    <div class="vsl-ab-inner">
      ${ico}
      ${cfg.badge ? `<span class="vsl-ab-badge">${esc(cfg.badge)}</span>` : ''}
      <div class="vsl-ab-msgs">${msgsHtml}</div>
      ${cta}
    </div>
    ${dismiss}
  </aside>`;
}

// ============================================================================
// 8. COUNTDOWN BLOCK (Airport Split-Flap Mechanical Display + styles)
// ============================================================================

export function createDefaultCountdownBlockConfig(): CountdownBlockConfig {
  const future = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  future.setMinutes(0, 0, 0);
  return {
    heading: 'Next Edition Launch',
    subtitle: 'Reserve early access before the live publication window opens.',
    targetIso: future.toISOString().slice(0, 16),
    style: 'flip-cards',
    showDays: true,
    showHours: true,
    showMinutes: true,
    showSeconds: true,
    completedMessage: 'The edition is now live!',
    ctaLabel: 'Notify Me',
    ctaUrl: '#notify',
    accentColor: '#f59e0b',
    bgColor: '#0b0f17',
    textColor: '#f8fafc',
    icon: 'clock',
  };
}

export function normalizeCountdownBlockConfig(raw?: Partial<CountdownBlockConfig>): CountdownBlockConfig {
  const def = createDefaultCountdownBlockConfig();
  return {
    ...def,
    ...raw,
    accentColor: safeColor(raw?.accentColor, def.accentColor),
    bgColor: safeColor(raw?.bgColor, def.bgColor),
    textColor: safeColor(raw?.textColor, def.textColor),
    targetIso: String(raw?.targetIso || def.targetIso),
  };
}

function renderSplitFlapDigitHtml(digit: string, posIdx: number): string {
  const ch = esc(digit);
  return `<span class="vsl-sf-digit" data-sf-idx="${posIdx}" data-sf-val="${ch}">
    <span class="vsl-sf-half vsl-sf-top"><span>${ch}</span></span>
    <span class="vsl-sf-half vsl-sf-bottom"><span>${ch}</span></span>
    <span class="vsl-sf-half vsl-sf-flap-top" aria-hidden="true"><span>${ch}</span></span>
    <span class="vsl-sf-half vsl-sf-flap-bottom" aria-hidden="true"><span>${ch}</span></span>
    <span class="vsl-sf-seam" aria-hidden="true"></span>
    <span class="vsl-sf-hinge vsl-sf-hinge-l" aria-hidden="true"></span>
    <span class="vsl-sf-hinge vsl-sf-hinge-r" aria-hidden="true"></span>
  </span>`;
}

export function renderCountdownBlockStaticHtml(raw?: Partial<CountdownBlockConfig>): string {
  const cfg = normalizeCountdownBlockConfig(raw);
  const units: Array<{ key: 'days' | 'hours' | 'minutes' | 'seconds'; label: string; enabled: boolean }> = [
    { key: 'days', label: 'Days', enabled: cfg.showDays },
    { key: 'hours', label: 'Hours', enabled: cfg.showHours },
    { key: 'minutes', label: 'Minutes', enabled: cfg.showMinutes },
    { key: 'seconds', label: 'Seconds', enabled: cfg.showSeconds },
  ];
  const activeUnits = units.filter((u) => u.enabled);
  const shownUnits = activeUnits.length > 0 ? activeUnits : units;
  const ico =
    cfg.icon && cfg.icon !== 'none'
      ? `<span class="vsl-cd-ico">${renderIconSvg(cfg.icon, { size: 17 })}</span>`
      : '';

  const targetMs = Date.parse(cfg.targetIso);
  const diff = Number.isFinite(targetMs) ? Math.max(0, targetMs - Date.now()) : 0;
  const initVals: Record<'days' | 'hours' | 'minutes' | 'seconds', string> = {
    days: String(Math.floor(diff / 86400000)).padStart(2, '0'),
    hours: String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0'),
    minutes: String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0'),
    seconds: String(Math.floor((diff % 60000) / 1000)).padStart(2, '0'),
  };

  const isSplitFlap = cfg.style === 'flip-cards';

  const cellsHtml = shownUnits
    .map((u, idx) => {
      const valStr = initVals[u.key];
      if (isSplitFlap) {
        const digitsHtml = valStr
          .split('')
          .map((ch, dIdx) => renderSplitFlapDigitHtml(ch, dIdx))
          .join('');
        const sepHtml =
          idx < shownUnits.length - 1
            ? `<span class="vsl-sf-sep" aria-hidden="true"><span></span><span></span></span>`
            : '';
        return `<div class="vsl-cd-unit vsl-sf-unit" data-unit="${u.key}">
          <div class="vsl-sf-group" data-sf-group="true">${digitsHtml}</div>
          <span class="vsl-cd-lbl">${u.label}</span>
        </div>${sepHtml}`;
      }
      if (cfg.style === 'circular-rings') {
        return `<div class="vsl-cd-unit vsl-cd-ring" data-unit="${u.key}">
          <svg viewBox="0 0 80 80" class="vsl-cd-svg" aria-hidden="true">
            <circle cx="40" cy="40" r="34" class="vsl-cd-track" />
            <circle cx="40" cy="40" r="34" class="vsl-cd-arc" stroke-dasharray="213.6" stroke-dashoffset="0" />
          </svg>
          <span class="vsl-cd-val">${esc(valStr)}</span>
          <span class="vsl-cd-lbl">${u.label}</span>
        </div>`;
      }
      return `<div class="vsl-cd-unit" data-unit="${u.key}">
        <span class="vsl-cd-val">${esc(valStr)}</span>
        <span class="vsl-cd-lbl">${u.label}</span>
      </div>`;
    })
    .join('');

  const cta =
    cfg.ctaLabel && cfg.ctaUrl
      ? `<a class="vsl-cd-cta" href="${esc(safeUrl(cfg.ctaUrl, '#'))}">${esc(cfg.ctaLabel)} &rarr;</a>`
      : '';

  return `<section class="vsl-cd-wrap vsl-cd-style-${esc(cfg.style)}" data-vsl-countdown="true" data-cd-style="${esc(cfg.style)}" data-target="${esc(cfg.targetIso)}" data-done="${esc(cfg.completedMessage)}" style="--vsl-cd-bg:${esc(cfg.bgColor)};--vsl-cd-fg:${esc(cfg.textColor)};--vsl-cd-accent:${esc(cfg.accentColor)};">
    <div class="vsl-cd-head">
      ${ico}
      <div>
        <h3>${esc(cfg.heading)}</h3>
        ${cfg.subtitle ? `<p>${esc(cfg.subtitle)}</p>` : ''}
      </div>
    </div>
    <div class="vsl-cd-grid${isSplitFlap ? ' vsl-sf-board' : ''}">${cellsHtml}</div>
    <div class="vsl-cd-done" hidden>${esc(cfg.completedMessage)}</div>
    ${cta ? `<div class="vsl-cd-foot">${cta}</div>` : ''}
  </section>`;
}

// ============================================================================
// 9. METRIC CARD BLOCK (https://uiarc.dev/components/metric-card)
// ============================================================================

export function createDefaultMetricCardConfig(): MetricCardConfig {
  return {
    heading: 'Performance Highlights',
    columns: 3,
    theme: 'bordered',
    animateCountUp: true,
    showSparkline: true,
    showProgress: false,
    accentColor: '#2563eb',
    items: [
      {
        id: 'mc-1',
        label: 'Monthly Readers',
        value: '48,920',
        delta: '+18.4%',
        trend: 'up',
        periodLabel: 'vs last 30 days',
        icon: 'users',
        sparkline: [22, 28, 25, 34, 39, 44, 49],
        progressPct: 78,
        accentColor: '#2563eb',
      },
      {
        id: 'mc-2',
        label: 'Avg. Page Load',
        value: '42',
        suffix: 'ms',
        delta: '-14.2%',
        trend: 'up',
        periodLabel: 'Edge static HTML5',
        icon: 'zap',
        sparkline: [68, 62, 58, 54, 49, 46, 42],
        progressPct: 92,
        accentColor: '#059669',
      },
      {
        id: 'mc-3',
        label: 'Store Conversion',
        value: '4.86',
        suffix: '%',
        delta: '+0.9%',
        trend: 'up',
        periodLabel: 'Checkout completion',
        icon: 'trending-up',
        sparkline: [3.2, 3.6, 3.8, 4.1, 4.3, 4.6, 4.86],
        progressPct: 68,
        accentColor: '#7c3aed',
      },
    ],
  };
}

export function normalizeMetricCardConfig(raw?: Partial<MetricCardConfig>): MetricCardConfig {
  const def = createDefaultMetricCardConfig();
  return {
    ...def,
    ...raw,
    columns: ([1, 2, 3, 4].includes(Number(raw?.columns)) ? Number(raw?.columns) : def.columns) as 1 | 2 | 3 | 4,
    accentColor: safeColor(raw?.accentColor, def.accentColor),
    items:
      Array.isArray(raw?.items) && raw.items.length > 0
        ? raw.items.slice(0, 12).map((it, i) => ({
            id: it.id || `mc-${i + 1}`,
            label: String(it.label || `Metric ${i + 1}`),
            value: String(it.value ?? '0'),
            prefix: it.prefix ? String(it.prefix) : '',
            suffix: it.suffix ? String(it.suffix) : '',
            delta: String(it.delta || ''),
            trend: it.trend === 'down' || it.trend === 'neutral' ? it.trend : 'up',
            periodLabel: String(it.periodLabel || ''),
            icon: it.icon || 'activity',
            sparkline: Array.isArray(it.sparkline) && it.sparkline.length >= 2 ? it.sparkline.map(Number) : [10, 16, 14, 22, 26],
            progressPct: clamp(Number(it.progressPct ?? 65), 0, 100),
            accentColor: safeColor(it.accentColor, raw?.accentColor || def.accentColor),
          }))
        : def.items,
  };
}

function buildMiniSparklineSvg(values: number[], color: string): string {
  const nums = values.filter((v) => Number.isFinite(v));
  if (nums.length < 2) return '';
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || 1;
  const w = 112;
  const h = 30;
  const pts = nums.map((v, i) => {
    const x = (i / (nums.length - 1)) * (w - 4) + 2;
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const area = `M 2,${h} L ${pts.join(' L ')} L ${(w - 2).toFixed(1)},${h} Z`;
  return `<svg class="vsl-mc-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <path d="${area}" fill="${esc(color)}" fill-opacity="0.14" />
    <polyline points="${pts.join(' ')}" fill="none" stroke="${esc(color)}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
  </svg>`;
}

export function renderMetricCardStaticHtml(raw?: Partial<MetricCardConfig>): string {
  const cfg = normalizeMetricCardConfig(raw);
  const cardsHtml = cfg.items
    .map((it) => {
      const col = it.accentColor || cfg.accentColor;
      const ico =
        it.icon && it.icon !== 'none'
          ? `<span class="vsl-mc-ico">${renderIconSvg(it.icon, { size: 16 })}</span>`
          : '';
      const spark = cfg.showSparkline && it.sparkline ? buildMiniSparklineSvg(it.sparkline, col) : '';
      const prog = cfg.showProgress
        ? `<div class="vsl-mc-prog"><span style="width:${clamp(it.progressPct ?? 65, 0, 100)}%"></span></div>`
        : '';
      const trendSym = it.trend === 'down' ? '&#9660;' : it.trend === 'neutral' ? '&#8226;' : '&#9650;';
      return `<article class="vsl-mc-card" style="--vsl-mc-accent:${esc(col)};">
        <div class="vsl-mc-top">
          <span class="vsl-mc-lbl">${esc(it.label)}</span>
          ${ico}
        </div>
        <div class="vsl-mc-val-row">
          <div class="vsl-mc-val" data-vsl-countup="${cfg.animateCountUp ? '1' : '0'}" data-raw="${esc(it.value)}">${esc(it.prefix || '')}<span class="vsl-mc-num">${esc(it.value)}</span>${esc(it.suffix || '')}</div>
          ${spark}
        </div>
        <div class="vsl-mc-foot">
          ${it.delta ? `<span class="vsl-mc-delta is-${esc(it.trend)}"><span aria-hidden="true">${trendSym}</span> ${esc(it.delta)}</span>` : ''}
          ${it.periodLabel ? `<span class="vsl-mc-period">${esc(it.periodLabel)}</span>` : ''}
        </div>
        ${prog}
      </article>`;
    })
    .join('');

  return `<section class="vsl-mc-wrap vsl-mc-theme-${esc(cfg.theme)}" data-vsl-metric-cards="true" style="--vsl-mc-cols:${cfg.columns};--vsl-mc-accent:${esc(cfg.accentColor)};">
    ${cfg.heading ? `<h3 class="vsl-mc-heading">${esc(cfg.heading)}</h3>` : ''}
    <div class="vsl-mc-grid">${cardsHtml}</div>
  </section>`;
}

// ============================================================================
// 10. IMAGE COMPARE BLOCK (https://uiarc.dev/components/image-compare)
// ============================================================================

export function createDefaultImageCompareConfig(): ImageCompareConfig {
  return {
    beforeUrl: REAL_DEFAULT_IMAGES.arch,
    beforeAlt: 'Before edit',
    beforeLabel: 'Before',
    afterUrl: REAL_DEFAULT_IMAGES.desk,
    afterAlt: 'After edit',
    afterLabel: 'After',
    orientation: 'horizontal',
    initialPositionPct: 50,
    interaction: 'drag',
    handleStyle: 'circle-arrows',
    aspectRatio: '16/9',
    accentColor: '#2563eb',
    showLabels: true,
    caption: 'Drag the handle or use arrow keys to compare both images.',
    fullWidth: false,
  };
}

export function normalizeImageCompareConfig(raw?: Partial<ImageCompareConfig>): ImageCompareConfig {
  const def = createDefaultImageCompareConfig();
  return {
    ...def,
    ...raw,
    beforeUrl: remapLegacyBrokenAssetUrl(raw?.beforeUrl, def.beforeUrl),
    afterUrl: remapLegacyBrokenAssetUrl(raw?.afterUrl, def.afterUrl),
    initialPositionPct: clamp(Math.round(Number(raw?.initialPositionPct ?? def.initialPositionPct)), 5, 95),
    accentColor: safeColor(raw?.accentColor, def.accentColor),
    fullWidth: Boolean(raw?.fullWidth),
  };
}

export function renderImageCompareStaticHtml(raw?: Partial<ImageCompareConfig>): string {
  const cfg = normalizeImageCompareConfig(raw);
  const ratioMap: Record<string, string> = { '16/9': '16 / 9', '4/3': '4 / 3', '3/2': '3 / 2', '1/1': '1 / 1' };
  const aspectCss = ratioMap[cfg.aspectRatio] || '16 / 9';
  const fullCls = cfg.fullWidth ? ' is-full-width' : '';
  return `<figure class="vsl-ic-wrap vsl-ic-ori-${esc(cfg.orientation)} vsl-ic-handle-${esc(cfg.handleStyle)}${fullCls}" data-vsl-image-compare="true" data-orientation="${esc(cfg.orientation)}" data-interaction="${esc(cfg.interaction)}" data-pos="${cfg.initialPositionPct}" data-full-width="${cfg.fullWidth ? 'true' : 'false'}" style="--vsl-ic-pos:${cfg.initialPositionPct}%;--vsl-ic-accent:${esc(cfg.accentColor)};--vsl-ic-aspect:${aspectCss};">
    <div class="vsl-ic-stage" tabindex="0" role="slider" aria-label="Image comparison slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${cfg.initialPositionPct}">
      <img class="vsl-ic-img vsl-ic-after" src="${esc(cfg.afterUrl)}" alt="${esc(cfg.afterAlt)}" loading="lazy" referrerpolicy="no-referrer" draggable="false" />
      <div class="vsl-ic-before-clip">
        <img class="vsl-ic-img vsl-ic-before" src="${esc(cfg.beforeUrl)}" alt="${esc(cfg.beforeAlt)}" loading="lazy" referrerpolicy="no-referrer" draggable="false" />
      </div>
      ${cfg.showLabels ? `<span class="vsl-ic-lbl vsl-ic-lbl-before">${esc(cfg.beforeLabel)}</span><span class="vsl-ic-lbl vsl-ic-lbl-after">${esc(cfg.afterLabel)}</span>` : ''}
      <div class="vsl-ic-divider" aria-hidden="true">
        <span class="vsl-ic-knob">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 9-3 3 3 3"/><path d="m16 9 3 3-3 3"/></svg>
        </span>
      </div>
    </div>
    ${cfg.caption ? `<figcaption class="vsl-ic-cap">${esc(cfg.caption)}</figcaption>` : ''}
  </figure>`;
}

// ============================================================================
// 11. CARD STACK BLOCK (https://uiarc.dev/components/card-stack + Mouse Wheel Post Roller)
// ============================================================================

export function createDefaultCardStackConfig(): CardStackConfig {
  return {
    heading: 'Interactive Card Deck',
    sourceMode: 'custom',
    postLimit: 6,
    categoryFilter: '',
    wheelScrollEnabled: true,
    dragEnabled: true,
    autoPlayMs: 0,
    stackDepth: 4,
    cardHeightPx: 380,
    showPictures: true,
    showArrows: true,
    showCounter: true,
    accentColor: '#2563eb',
    surface: 'editorial',
    cards: [
      {
        id: 'cs-1',
        title: 'Flat-File Architecture',
        subtitle: 'Chapter 01 · Engineering',
        excerpt: 'Store every publication in post-quantum encrypted flat files with zero database overhead.',
        imageUrl: REAL_DEFAULT_IMAGES.arch,
        badge: 'Featured',
        icon: 'layers',
        ctaLabel: 'Explore Guide',
        ctaUrl: '#flat-file',
      },
      {
        id: 'cs-2',
        title: 'Visual Motion & Shaders',
        subtitle: 'Chapter 02 · Craft',
        excerpt: 'Combine GPU-friendly shaders, Animista choreography, and dotLottie motion directly in articles.',
        imageUrl: REAL_DEFAULT_IMAGES.desk,
        badge: 'Design',
        icon: 'sparkles',
        ctaLabel: 'View Demos',
        ctaUrl: '#motion',
      },
      {
        id: 'cs-3',
        title: 'Independent Digital Store',
        subtitle: 'Chapter 03 · Commerce',
        excerpt: 'Sell editions and downloads with encrypted Stripe, PayPal, and Shopify credentials.',
        imageUrl: REAL_DEFAULT_IMAGES.book,
        badge: 'Commerce',
        icon: 'bag',
        ctaLabel: 'Open Store',
        ctaUrl: 'store.html',
      },
    ],
  };
}

export function normalizeCardStackConfig(raw?: Partial<CardStackConfig>): CardStackConfig {
  const def = createDefaultCardStackConfig();
  return {
    ...def,
    ...raw,
    postLimit: clamp(Math.round(Number(raw?.postLimit ?? def.postLimit)), 2, 24),
    autoPlayMs: clamp(Math.round(Number(raw?.autoPlayMs ?? def.autoPlayMs)), 0, 15000),
    stackDepth: ([3, 4, 5].includes(Number(raw?.stackDepth)) ? Number(raw?.stackDepth) : def.stackDepth) as 3 | 4 | 5,
    cardHeightPx: clamp(Math.round(Number(raw?.cardHeightPx ?? def.cardHeightPx)), 240, 560),
    accentColor: safeColor(raw?.accentColor, def.accentColor),
    cards:
      Array.isArray(raw?.cards) && raw.cards.length > 0
        ? raw.cards.slice(0, 20).map((c, i) => ({
            id: c.id || `cs-${i + 1}`,
            title: String(c.title || `Card ${i + 1}`),
            subtitle: c.subtitle ? String(c.subtitle) : '',
            excerpt: String(c.excerpt || ''),
            imageUrl: c.imageUrl ? remapLegacyBrokenAssetUrl(c.imageUrl, '') : '',
            badge: c.badge ? String(c.badge) : '',
            icon: c.icon || '',
            ctaLabel: c.ctaLabel ? String(c.ctaLabel) : '',
            ctaUrl: c.ctaUrl ? String(c.ctaUrl) : '',
            accentColor: c.accentColor ? safeColor(c.accentColor, raw?.accentColor || def.accentColor) : undefined,
          }))
        : def.cards,
  };
}

export function renderCardStackStaticHtml(
  raw?: Partial<CardStackConfig>,
  publishedPosts?: PostEntry[],
  opts: { linkBasePrefix?: string; enablePostLinks?: boolean } = {}
): string {
  const cfg = normalizeCardStackConfig(raw);
  const prefix = opts.linkBasePrefix ?? '';
  const allowPostLinks = opts.enablePostLinks !== false;

  let resolvedCards = cfg.cards;
  if (cfg.sourceMode === 'posts' && Array.isArray(publishedPosts) && publishedPosts.length > 0) {
    const filtered = publishedPosts
      .filter((p) => p.status === 'published' && !p.hidden)
      .filter((p) => !cfg.categoryFilter || p.categoryIds.includes(cfg.categoryFilter))
      .slice(0, cfg.postLimit);
    if (filtered.length > 0) {
      resolvedCards = filtered.map((p) => ({
        id: p.id,
        title: p.title,
        subtitle: p.monthFolder,
        excerpt: p.excerpt || '',
        imageUrl: cfg.showPictures && p.heroImage ? remapLegacyBrokenAssetUrl(p.heroImage, REAL_DEFAULT_IMAGES.arch) : '',
        badge: p.featured ? 'Featured Post' : 'Article',
        icon: 'file-text',
        ctaLabel: allowPostLinks ? 'Read Article' : '',
        ctaUrl: allowPostLinks ? `${prefix}posts/${encodeURIComponent(p.slug)}.html` : '',
      }));
    }
  }

  const cardsHtml = resolvedCards
    .map((card, idx) => {
      const img =
        cfg.showPictures && card.imageUrl
          ? `<div class="vsl-cs-media"><img src="${esc(card.imageUrl)}" alt="${esc(card.title)}" loading="eager" referrerpolicy="no-referrer" draggable="false" /></div>`
          : '';
      const ico =
        card.icon && card.icon !== 'none'
          ? `<span class="vsl-cs-ico">${renderIconSvg(card.icon, { size: 14 })}</span>`
          : '';
      const cardHref = card.ctaUrl && card.ctaUrl.trim() ? safeUrl(card.ctaUrl.trim(), '') : '';
      const titleHtml = cardHref
        ? `<h4 class="vsl-cs-title"><a class="vsl-cs-title-link" href="${esc(cardHref)}">${esc(card.title)}</a></h4>`
        : `<h4 class="vsl-cs-title">${esc(card.title)}</h4>`;
      const cta =
        card.ctaLabel && cardHref
          ? `<a class="vsl-cs-cta" href="${esc(cardHref)}">${esc(card.ctaLabel)} &rarr;</a>`
          : '';
      return `<article class="vsl-cs-card" data-cs-idx="${idx}" style="--vsl-cs-accent:${esc(card.accentColor || cfg.accentColor)};">
        ${img}
        <div class="vsl-cs-body">
          <div class="vsl-cs-meta">
            ${card.badge ? `<span class="vsl-cs-badge">${ico}${esc(card.badge)}</span>` : ''}
            ${card.subtitle ? `<span class="vsl-cs-sub">${esc(card.subtitle)}</span>` : ''}
          </div>
          ${titleHtml}
          ${card.excerpt ? `<p class="vsl-cs-excerpt">${esc(card.excerpt)}</p>` : ''}
          ${cta}
        </div>
      </article>`;
    })
    .join('');

  return `<section class="vsl-cs-wrap vsl-cs-surf-${esc(cfg.surface)}" data-vsl-card-stack="true" data-wheel="${cfg.wheelScrollEnabled ? '1' : '0'}" data-drag="${cfg.dragEnabled ? '1' : '0'}" data-autoplay="${cfg.autoPlayMs}" data-depth="${cfg.stackDepth}" style="--vsl-cs-h:${cfg.cardHeightPx}px;--vsl-cs-accent:${esc(cfg.accentColor)};">
    ${
      cfg.heading || cfg.wheelScrollEnabled
        ? `<div class="vsl-cs-top">
            ${cfg.heading ? `<h3 class="vsl-cs-heading">${esc(cfg.heading)}</h3>` : '<span></span>'}
            ${
              cfg.wheelScrollEnabled
                ? `<span class="vsl-cs-hint">Scroll mouse wheel or drag cards</span>`
                : ''
            }
          </div>`
        : ''
    }
    <div class="vsl-cs-stage" tabindex="0" role="region" aria-label="${esc(cfg.heading || 'Interactive card stack')}">
      ${cardsHtml}
    </div>
    ${
      cfg.showArrows || cfg.showCounter
        ? `<div class="vsl-cs-controls">
            ${cfg.showArrows ? `<button type="button" class="vsl-cs-prev" aria-label="Previous card">&larr; Prev</button>` : ''}
            ${cfg.showCounter ? `<span class="vsl-cs-counter">1 / ${resolvedCards.length}</span>` : ''}
            ${cfg.showArrows ? `<button type="button" class="vsl-cs-next" aria-label="Next card">Next &rarr;</button>` : ''}
          </div>`
        : ''
    }
  </section>`;
}
