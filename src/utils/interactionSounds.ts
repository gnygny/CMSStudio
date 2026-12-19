import type {
  InteractionSoundEffectConfig,
  InteractionSoundsConfig,
  InteractionSoundTarget,
} from '../types/cms';
import { safeInlineJsonString } from './security';

export const INTERACTION_SOUND_TARGETS: ReadonlyArray<{
  key: InteractionSoundTarget;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    key: 'menu',
    label: 'Menu Click',
    shortLabel: 'Menu',
    description: 'Top-level navigation menus and primary sidebar sections',
  },
  {
    key: 'submenu',
    label: 'Sub-Menu Click',
    shortLabel: 'Sub-Menu',
    description: 'Dropdown menu items and mega-menu sub-navigation links',
  },
  {
    key: 'link',
    label: 'Link Click',
    shortLabel: 'Link',
    description: 'Inline editorial links, post cards, and page anchors',
  },
  {
    key: 'button',
    label: 'Button Click',
    shortLabel: 'Button',
    description: 'Action buttons, CTAs, form submits, and interactive controls',
  },
  {
    key: 'search',
    label: 'Search Click',
    shortLabel: 'Search',
    description: 'Search bar triggers, search submit buttons, filters, and search navigation',
  },
];

export const DEFAULT_INTERACTION_SOUNDS_CONFIG: InteractionSoundsConfig = {
  enabled: false,
  applyInAdmin: true,
  menu: {
    enabled: true,
    audioUrl: '/api/media/sfx-menu-click',
    audioTitle: 'UI Menu Tap (Warm Wood)',
    volume: 65,
  },
  submenu: {
    enabled: true,
    audioUrl: '/api/media/sfx-submenu-click',
    audioTitle: 'UI Sub-Menu Chime (Glass)',
    volume: 60,
  },
  link: {
    enabled: true,
    audioUrl: '/api/media/sfx-link-click',
    audioTitle: 'UI Link Pluck (Soft Crystal)',
    volume: 55,
  },
  button: {
    enabled: true,
    audioUrl: '/api/media/sfx-button-click',
    audioTitle: 'UI Button Snap (Tactile)',
    volume: 70,
  },
  search: {
    enabled: true,
    audioUrl: '/api/media/sfx-search-click',
    audioTitle: 'UI Search Ping (Radar)',
    volume: 65,
  },
};

const ALL_SOUND_KEYS: ReadonlyArray<InteractionSoundTarget> = [
  'menu',
  'submenu',
  'link',
  'button',
  'search',
];

export function clampVolumePercent(value: unknown, fallback = 65): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function sanitizeAudioMediaUrl(raw: unknown): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  const lower = val.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    (lower.startsWith('data:') && !lower.startsWith('data:audio/'))
  ) {
    return '';
  }
  if (
    val.startsWith('/') ||
    val.startsWith('assets/') ||
    val.startsWith('./') ||
    val.startsWith('../') ||
    /^https?:\/\//i.test(val) ||
    lower.startsWith('data:audio/')
  ) {
    return val;
  }
  return '';
}

function normalizeEffect(
  raw: Partial<InteractionSoundEffectConfig> | undefined,
  defaults: InteractionSoundEffectConfig
): InteractionSoundEffectConfig {
  const audioUrl =
    raw && raw.audioUrl !== undefined
      ? sanitizeAudioMediaUrl(raw.audioUrl)
      : defaults.audioUrl;
  return {
    enabled: raw?.enabled !== undefined ? Boolean(raw.enabled) : defaults.enabled,
    audioUrl,
    audioTitle:
      typeof raw?.audioTitle === 'string' && raw.audioTitle.trim()
        ? raw.audioTitle.trim()
        : audioUrl === defaults.audioUrl
          ? defaults.audioTitle
          : audioUrl
            ? audioUrl.split('/').pop() || 'Audio clip'
            : '',
    volume: clampVolumePercent(raw?.volume, defaults.volume),
  };
}

export function normalizeInteractionSoundsConfig(
  raw?: Partial<InteractionSoundsConfig> | null
): InteractionSoundsConfig {
  return {
    enabled: Boolean(raw?.enabled),
    applyInAdmin: raw?.applyInAdmin !== undefined ? Boolean(raw.applyInAdmin) : true,
    menu: normalizeEffect(raw?.menu, DEFAULT_INTERACTION_SOUNDS_CONFIG.menu),
    submenu: normalizeEffect(raw?.submenu, DEFAULT_INTERACTION_SOUNDS_CONFIG.submenu),
    link: normalizeEffect(raw?.link, DEFAULT_INTERACTION_SOUNDS_CONFIG.link),
    button: normalizeEffect(raw?.button, DEFAULT_INTERACTION_SOUNDS_CONFIG.button),
    search: normalizeEffect(raw?.search, DEFAULT_INTERACTION_SOUNDS_CONFIG.search),
  };
}

export function hasAnyActiveInteractionSound(config: InteractionSoundsConfig): boolean {
  if (!config.enabled) return false;
  return ALL_SOUND_KEYS.some((key) => {
    const fx = config[key];
    return Boolean(fx.enabled && fx.audioUrl && fx.volume > 0);
  });
}

/**
 * Classifies a clicked DOM element into one of the 5 distinct sound categories:
 * explicit -> search -> submenu -> menu -> button -> link.
 * Returns null if the element is non-interactive or explicitly opted out via data-vsl-sound="none".
 */
export function classifyInteractionElement(el: Element | null): InteractionSoundTarget | null {
  if (!el || typeof el.closest !== 'function') return null;

  if (el.closest('[data-vsl-sound="none"]')) return null;

  const explicit = el.closest('[data-vsl-sound]');
  if (explicit) {
    const val = explicit.getAttribute('data-vsl-sound');
    if (
      val === 'menu' ||
      val === 'submenu' ||
      val === 'link' ||
      val === 'button' ||
      val === 'search'
    ) {
      return val;
    }
  }

  // 1. Search triggers, search bar inputs, search buttons, search filters & search page links
  if (
    el.closest(
      '.vsl-search-box, [data-vsl-search-input], [data-vsl-search-submit], [data-vsl-page-search-input], [data-vsl-page-search-submit], [data-vsl-search-filter], .vsl-search-btn, .vsl-page-search-submit, input[type="search"], a[href*="search.html"]'
    )
  ) {
    return 'search';
  }

  // 2. Sub-menu links / triggers (dropdown panels, mega-menu panels, nested nav lists)
  if (
    el.closest(
      '.vsl-mega-item, .vsl-mega-panel a, .vsl-mega-panel button, .vsl-dropdown-panel a, .vsl-dropdown-panel button, .vsl-nav-dropdown a, .vsl-nav-dropdown button, nav ul ul a, nav ul ul button, [data-vsl-submenu-item]'
    )
  ) {
    return 'submenu';
  }

  // 3. Top-level menu links / triggers (site header nav, mega nav, sidebar nav)
  if (
    el.closest(
      'header nav a, header nav button, .site-header nav a, .site-header nav button, .vsl-mega-nav a, .vsl-mega-nav button, aside nav button, aside nav a, nav[aria-label="Mobile quick navigation"] button'
    )
  ) {
    return 'menu';
  }

  // 4. Buttons & CTA controls
  if (
    el.closest(
      'button, [role="button"], input[type="button"], input[type="submit"], .btn, .vsl-btn, .vsl-cta-btn'
    )
  ) {
    return 'button';
  }

  // 5. Standard links
  if (el.closest('a[href]')) {
    return 'link';
  }

  return null;
}

let sharedAudioCtx: AudioContext | null = null;
const decodedAudioBufferCache = new Map<string, Promise<AudioBuffer | null>>();

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function loadDecodedBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  const cached = decodedAudioBufferCache.get(url);
  if (cached) return cached;

  const task = fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((arrayBuf) => ctx.decodeAudioData(arrayBuf.slice(0)))
    .catch(() => {
      decodedAudioBufferCache.delete(url);
      return null;
    });

  decodedAudioBufferCache.set(url, task);
  return task;
}

function playViaHtmlAudio(safeUrl: string, vol: number): void {
  if (typeof Audio === 'undefined') return;
  try {
    const audio = new Audio(safeUrl);
    audio.volume = vol;
    audio.preload = 'auto';
    const promise = audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
        // Ignore browser autoplay policy rejections before gesture
      });
    }
  } catch {
    // Ignore unsupported audio contexts
  }
}

/**
 * Plays a short UI interaction audio clip in the browser at the requested volume (0..100).
 * Uses Web Audio API (zero-latency cached AudioBuffer + GainNode) for crisp short SFX,
 * automatically falling back to HTMLAudioElement for cross-origin or legacy environments.
 */
export function playInteractionSound(audioUrl: string, volumePercent: number): void {
  if (typeof window === 'undefined') return;
  const safeUrl = sanitizeAudioMediaUrl(audioUrl);
  if (!safeUrl) return;
  const vol = clampVolumePercent(volumePercent, 65) / 100;
  if (vol <= 0) return;

  const ctx = getSharedAudioContext();
  if (ctx && typeof fetch === 'function') {
    const resumeTask =
      ctx.state === 'suspended' ? ctx.resume().catch(() => {}) : Promise.resolve();
    void Promise.all([resumeTask, loadDecodedBuffer(ctx, safeUrl)]).then(([, buffer]) => {
      if (!buffer) {
        playViaHtmlAudio(safeUrl, vol);
        return;
      }
      try {
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        gain.gain.setValueAtTime(vol, ctx.currentTime);
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(0);
      } catch {
        playViaHtmlAudio(safeUrl, vol);
      }
    });
    return;
  }

  playViaHtmlAudio(safeUrl, vol);
}

/**
 * Builds a lightweight, CSP-compliant JS snippet appended to assets/site-fx.js
 * ONLY when interaction sounds are enabled. Returns empty string when disabled
 * so zero unnecessary bytes are emitted into exported static sites.
 *
 * Uses Web Audio API (with eager preloading + GainNode volume + HTMLAudio fallback)
 * AND briefly defers same-tab <a href> navigation (~190ms) so menu, sub-menu, search,
 * and post link click sounds are clearly heard before the browser unloads the page.
 */
export function buildStaticInteractionSoundsRuntimeJs(
  rawConfig: Partial<InteractionSoundsConfig> | undefined,
  resolveUrl: (url: string) => string
): string {
  const cfg = normalizeInteractionSoundsConfig(rawConfig);
  if (!hasAnyActiveInteractionSound(cfg)) return '';

  const resolvedMap: Record<InteractionSoundTarget, { url: string; vol: number } | null> = {
    menu: null,
    submenu: null,
    link: null,
    button: null,
    search: null,
  };

  for (const key of ALL_SOUND_KEYS) {
    const fx = cfg[key];
    if (fx.enabled && fx.audioUrl && fx.volume > 0) {
      const mapped = sanitizeAudioMediaUrl(resolveUrl(fx.audioUrl));
      if (mapped) {
        resolvedMap[key] = {
          url: mapped,
          vol: Number((clampVolumePercent(fx.volume) / 100).toFixed(2)),
        };
      }
    }
  }

  if (
    !resolvedMap.menu &&
    !resolvedMap.submenu &&
    !resolvedMap.link &&
    !resolvedMap.button &&
    !resolvedMap.search
  ) {
    return '';
  }

  const serializedMap = safeInlineJsonString(resolvedMap);

  return `
  /* Verselio Optional UI Interaction Click Sounds */
  (function(){
    var sfxMap = ${serializedMap};
    var scriptEl = document.currentScript || document.querySelector('script[src*="site-fx.js"]');
    var siteRootUrl = '';
    var basePrefix = '';
    if (scriptEl) {
      var fullSrc = scriptEl.src || '';
      var rootCut = fullSrc.indexOf('assets/site-fx.js');
      if (rootCut > 0) siteRootUrl = fullSrc.slice(0, rootCut);
      var srcAttr = scriptEl.getAttribute('src') || '';
      var idx = srcAttr.indexOf('assets/site-fx.js');
      if (idx > 0) basePrefix = srcAttr.slice(0, idx);
    }
    function resolveSfxUrl(u) {
      if (!u) return '';
      if (/^(https?:\\/\\/|\\/|data:audio\\/)/i.test(u)) return u;
      if (siteRootUrl) return siteRootUrl + u;
      return basePrefix + u;
    }
    var AudioCtx = window.AudioContext || window.webkitAudioContext || null;
    var sharedCtx = null;
    var decodedBuffers = {};
    var pendingDecodes = {};
    var htmlPool = {};
    function ensureCtx() {
      if (!AudioCtx) return null;
      if (!sharedCtx) {
        try { sharedCtx = new AudioCtx(); } catch (e) { return null; }
      }
      if (sharedCtx && sharedCtx.state === 'suspended' && sharedCtx.resume) {
        try { sharedCtx.resume().catch(function(){}); } catch (e) {}
      }
      return sharedCtx;
    }
    function fetchAndDecode(url) {
      if (!url) return Promise.resolve(null);
      if (decodedBuffers[url]) return Promise.resolve(decodedBuffers[url]);
      if (pendingDecodes[url]) return pendingDecodes[url];
      var ctx = ensureCtx();
      if (!ctx || typeof fetch !== 'function' || /^data:audio\\//i.test(url)) {
        return Promise.resolve(null);
      }
      var task = fetch(url)
        .then(function(res){
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.arrayBuffer();
        })
        .then(function(ab){
          return ctx.decodeAudioData(ab.slice(0));
        })
        .then(function(buf){
          decodedBuffers[url] = buf;
          delete pendingDecodes[url];
          return buf;
        })
        .catch(function(){
          delete pendingDecodes[url];
          return null;
        });
      pendingDecodes[url] = task;
      return task;
    }
    function warmAllClips() {
      var keys = ['menu', 'submenu', 'link', 'button', 'search'];
      for (var i = 0; i < keys.length; i++) {
        var entry = sfxMap[keys[i]];
        if (!entry || !entry.url || entry.vol <= 0) continue;
        var resolved = resolveSfxUrl(entry.url);
        if (!resolved) continue;
        fetchAndDecode(resolved);
        if (!htmlPool[resolved] && typeof Audio !== 'undefined') {
          try {
            var a = new Audio(resolved);
            a.preload = 'auto';
            htmlPool[resolved] = a;
          } catch (e) {}
        }
      }
    }
    function playHtmlFallback(url, vol) {
      if (typeof Audio === 'undefined') return;
      try {
        var base = htmlPool[url];
        var a = base && base.cloneNode ? base.cloneNode(true) : new Audio(url);
        a.volume = Math.max(0, Math.min(1, vol));
        var p = a.play();
        if (p && p.catch) p.catch(function(){});
      } catch (e) {}
    }
    function playClip(kind) {
      var entry = sfxMap[kind];
      if (!entry || !entry.url || entry.vol <= 0) return false;
      var resolved = resolveSfxUrl(entry.url);
      if (!resolved) return false;
      var vol = Math.max(0, Math.min(1, entry.vol));
      var ctx = ensureCtx();
      if (ctx && typeof fetch === 'function' && !/^data:audio\\//i.test(resolved)) {
        var resumeP = ctx.state === 'suspended' && ctx.resume ? ctx.resume().catch(function(){}) : Promise.resolve();
        var buf = decodedBuffers[resolved];
        if (buf && ctx.state === 'running') {
          try {
            var srcNow = ctx.createBufferSource();
            var gainNow = ctx.createGain();
            srcNow.buffer = buf;
            gainNow.gain.setValueAtTime(vol, ctx.currentTime);
            srcNow.connect(gainNow);
            gainNow.connect(ctx.destination);
            srcNow.start(0);
            return true;
          } catch (e) {}
        }
        Promise.all([resumeP, fetchAndDecode(resolved)]).then(function(res){
          var decoded = res[1];
          if (!decoded) {
            playHtmlFallback(resolved, vol);
            return;
          }
          try {
            var src = ctx.createBufferSource();
            var gain = ctx.createGain();
            src.buffer = decoded;
            gain.gain.setValueAtTime(vol, ctx.currentTime);
            src.connect(gain);
            gain.connect(ctx.destination);
            src.start(0);
          } catch (e) {
            playHtmlFallback(resolved, vol);
          }
        });
        return true;
      }
      playHtmlFallback(resolved, vol);
      return true;
    }
    function classify(el) {
      if (!el || !el.closest) return null;
      if (el.closest('[data-vsl-sound="none"]')) return null;
      var exp = el.closest('[data-vsl-sound]');
      if (exp) {
        var v = exp.getAttribute('data-vsl-sound');
        if (v === 'menu' || v === 'submenu' || v === 'link' || v === 'button' || v === 'search') return v;
      }
      if (el.closest('.vsl-search-box, [data-vsl-search-input], [data-vsl-search-submit], [data-vsl-page-search-input], [data-vsl-page-search-submit], [data-vsl-search-filter], .vsl-search-btn, .vsl-page-search-submit, input[type="search"], a[href*="search.html"]')) return 'search';
      if (el.closest('.vsl-mega-item, .vsl-mega-panel a, .vsl-mega-panel button, .vsl-dropdown-panel a, .vsl-dropdown-panel button, .vsl-nav-dropdown a, .vsl-nav-dropdown button, nav ul ul a, nav ul ul button')) return 'submenu';
      if (el.closest('header nav a, header nav button, .site-header nav a, .site-header nav button, .vsl-mega-nav a, .vsl-mega-nav button')) return 'menu';
      if (el.closest('button, [role="button"], input[type="button"], input[type="submit"], .btn, .vsl-btn, .vsl-cta-btn')) return 'button';
      if (el.closest('a[href]')) return 'link';
      return null;
    }
    function shouldDeferNavigation(ev, anchor) {
      if (!anchor || ev.defaultPrevented) return false;
      if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return false;
      if (anchor.hasAttribute('download')) return false;
      var targetAttr = (anchor.getAttribute('target') || '').trim().toLowerCase();
      if (targetAttr && targetAttr !== '_self') return false;
      var rawHref = (anchor.getAttribute('href') || '').trim();
      if (!rawHref || rawHref.charAt(0) === '#') return false;
      if (/^(javascript:|mailto:|tel:|data:|blob:)/i.test(rawHref)) return false;
      return true;
    }
    var warmed = false;
    function warmOnce() {
      if (warmed) return;
      warmed = true;
      warmAllClips();
    }
    document.addEventListener('pointerdown', warmOnce, { capture: true, passive: true });
    document.addEventListener('keydown', function(ev) {
      warmOnce();
      if (ev.key === 'Enter') {
        var t = ev.target && ev.target.nodeType === 1 ? ev.target : null;
        if (t && t.closest && t.closest('[data-vsl-search-input], [data-vsl-page-search-input], input[type="search"]')) {
          playClip('search');
        }
      }
    }, true);
    document.addEventListener('click', function(ev) {
      warmOnce();
      var target = ev.target && ev.target.nodeType === 1 ? ev.target : ev.target && ev.target.parentElement;
      var kind = classify(target);
      if (!kind) return;
      var played = playClip(kind);
      if (!played) return;
      var anchor = target && target.closest ? target.closest('a[href]') : null;
      if (anchor && shouldDeferNavigation(ev, anchor)) {
        var destHref = anchor.href;
        if (destHref) {
          ev.preventDefault();
          window.setTimeout(function() {
            window.location.assign(destHref);
          }, 190);
        }
      }
    }, true);
  })();
`;
}
