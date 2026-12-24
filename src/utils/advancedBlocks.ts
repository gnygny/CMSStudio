import type {
  BlockResizableFrame,
  ContentBlock,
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
  PixelImageConfig,
  PixelImageGridPreset,
  ResizableBoxConfig,
  ResponsiveEmbedAspect,
  ResponsiveEmbedConfig,
  ShareButtonsConfig,
  ShareNetworkId,
  SocialEmbedConfig,
  SocialEmbedPlatform,
} from '../types/cms';
import { isPrivateOrReservedHost, sanitizeCssColor, sanitizeUrl } from './security';
import { getIconEntry, renderIconSvg } from './iconLibrary';

const VALID_HR_STYLES = new Set<HrSeparatorStyle>([
  'solid',
  'dashed',
  'dotted',
  'double',
  'gradient',
  'fade-center',
  'ornament',
  'wave',
]);

const VALID_ASPECTS = new Set<ResponsiveEmbedAspect>(['16/9', '4/3', '1/1', '9/16', '21/9', 'custom']);

const VALID_SOCIAL_PLATFORMS = new Set<SocialEmbedPlatform>([
  'youtube',
  'vimeo',
  'x',
  'instagram',
  'tiktok',
  'linkedin',
  'spotify',
  'soundcloud',
  'mastodon',
  'bluesky',
]);

const VALID_CTA_SHAPES = new Set<CtaButtonShape>(['pill', 'rounded', 'square', 'chamfer', 'soft-tab']);
const VALID_CTA_SHADOWS = new Set<CtaButtonShadow>(['none', 'soft', 'medium', 'deep', 'glow', 'hard-offset']);
const VALID_CTA_ANIMS = new Set<CtaButtonAnimation>([
  'none',
  'lift',
  'shimmer',
  'pulse',
  'bounce',
  'slide-arrow',
  'press-3d',
  'border-beam',
]);

const VALID_SHARE_NETWORKS = new Set<ShareNetworkId>([
  'x',
  'linkedin',
  'facebook',
  'mastodon',
  'whatsapp',
  'telegram',
  'reddit',
  'email',
  'copy',
  'native',
]);

const VALID_GRID_PRESETS: Record<LayoutGridPreset, number[]> = {
  '100': [12],
  '50-50': [6, 6],
  '66-34': [8, 4],
  '34-66': [4, 8],
  '33-33-33': [4, 4, 4],
  '25-50-25': [3, 6, 3],
  '25-25-25-25': [3, 3, 3, 3],
};

function clamp(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function isSafeHttpEmbedUrl(raw: string): boolean {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return false;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    if (u.username || u.password) return false;
    if (isPrivateOrReservedHost(u.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function createDefaultHrSeparator(): HrSeparatorConfig {
  return {
    style: 'gradient',
    color: '#2563eb',
    secondaryColor: '#06b6d4',
    thicknessPx: 2,
    widthPct: 100,
    spacingY: 28,
    align: 'center',
    label: '',
  };
}

export function normalizeHrSeparator(raw?: Partial<HrSeparatorConfig>): HrSeparatorConfig {
  const base = createDefaultHrSeparator();
  const r = raw || {};
  return {
    style: VALID_HR_STYLES.has(r.style as HrSeparatorStyle) ? (r.style as HrSeparatorStyle) : base.style,
    color: sanitizeCssColor(r.color || base.color, base.color),
    secondaryColor: sanitizeCssColor(r.secondaryColor || base.secondaryColor || '#06b6d4', '#06b6d4'),
    thicknessPx: Math.round(clamp(r.thicknessPx, 1, 12, base.thicknessPx)),
    widthPct: Math.round(clamp(r.widthPct, 15, 100, base.widthPct)),
    spacingY: Math.round(clamp(r.spacingY, 8, 96, base.spacingY)),
    align: r.align === 'left' || r.align === 'right' ? r.align : 'center',
    label: typeof r.label === 'string' ? r.label.slice(0, 60) : '',
  };
}

export function createDefaultResponsiveEmbed(): ResponsiveEmbedConfig {
  return {
    url: 'https://www.openstreetmap.org/export/embed.html?bbox=2.33%2C48.85%2C2.36%2C48.87&layer=mapnik',
    title: 'Interactive Web Embed',
    aspectRatio: '16/9',
    customHeightPx: 420,
    maxWidthPx: 960,
    rounded: true,
    bordered: true,
    caption: '',
  };
}

export function normalizeResponsiveEmbed(raw?: Partial<ResponsiveEmbedConfig>): ResponsiveEmbedConfig {
  const base = createDefaultResponsiveEmbed();
  const r = raw || {};
  return {
    url: typeof r.url === 'string' ? r.url.trim().slice(0, 1200) : base.url,
    title: typeof r.title === 'string' ? r.title.trim().slice(0, 160) : base.title,
    aspectRatio: VALID_ASPECTS.has(r.aspectRatio as ResponsiveEmbedAspect)
      ? (r.aspectRatio as ResponsiveEmbedAspect)
      : base.aspectRatio,
    customHeightPx: Math.round(clamp(r.customHeightPx, 160, 1200, base.customHeightPx)),
    maxWidthPx: Math.round(clamp(r.maxWidthPx, 280, 1600, base.maxWidthPx)),
    rounded: r.rounded !== false,
    bordered: r.bordered !== false,
    caption: typeof r.caption === 'string' ? r.caption.slice(0, 240) : '',
  };
}

export function createDefaultSocialEmbed(): SocialEmbedConfig {
  return {
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'Featured Editorial Featurette',
    authorHandle: '@verseliostudio',
    excerpt: 'Responsive privacy-first social embed with zero third-party tracking cookies.',
    aspectRatio: '16/9',
    compact: false,
    theme: 'auto',
  };
}

/**
 * Extracts a clean http(s) URL even if the author pastes raw social embed HTML
 * such as Twitter `<blockquote class="twitter-tweet">`, Instagram permalink, TikTok embed, or `<iframe>`.
 */
export function extractSocialUrlFromInput(rawInput: string): string {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return '';
  if (!trimmed.includes('<')) return trimmed;

  // Prefer explicit social post links inside pasted blockquote/embed HTML
  const attrPatterns = [
    /data-instgrm-permalink=["'](https?:\/\/[^"']+)["']/i,
    /cite=["'](https?:\/\/[^"']+)["']/i,
    /<iframe[^>]+src=["'](https?:\/\/[^"']+)["']/i,
  ];
  for (const re of attrPatterns) {
    const m = trimmed.match(re);
    if (m?.[1]) return m[1].trim();
  }

  // Twitter/X blockquote embeds place the canonical status link as the last <a href=".../status/...">
  const statusMatches = [
    ...trimmed.matchAll(/href=["'](https?:\/\/(?:mobile\.|www\.)?(?:twitter\.com|x\.com)\/[^"']*\/status\/\d+[^"']*)["']/gi),
  ];
  if (statusMatches.length > 0) {
    return statusMatches[statusMatches.length - 1][1].trim();
  }

  // General fallback: first https?:// URL inside href/src
  const anyHref = trimmed.match(/(?:href|src)=["'](https?:\/\/[^"']+)["']/i);
  if (anyHref?.[1]) return anyHref[1].trim();

  const bareUrl = trimmed.match(/https?:\/\/[^\s"'<>]+/i);
  return bareUrl?.[0] ? bareUrl[0].trim() : trimmed;
}

export function normalizeSocialEmbed(raw?: Partial<SocialEmbedConfig>): SocialEmbedConfig {
  const base = createDefaultSocialEmbed();
  const r = raw || {};
  const rawUrlStr = typeof r.url === 'string' ? extractSocialUrlFromInput(r.url).slice(0, 1200) : base.url;
  const detected = detectSocialPlatformFromUrl(rawUrlStr);
  const explicitPlatform = VALID_SOCIAL_PLATFORMS.has(r.platform as SocialEmbedPlatform)
    ? (r.platform as SocialEmbedPlatform)
    : null;
  return {
    platform: explicitPlatform || detected || base.platform,
    url: rawUrlStr,
    title: typeof r.title === 'string' ? r.title.slice(0, 160) : base.title,
    authorHandle: typeof r.authorHandle === 'string' ? r.authorHandle.slice(0, 80) : base.authorHandle,
    excerpt: typeof r.excerpt === 'string' ? r.excerpt.slice(0, 420) : base.excerpt,
    aspectRatio: VALID_ASPECTS.has(r.aspectRatio as ResponsiveEmbedAspect)
      ? (r.aspectRatio as ResponsiveEmbedAspect)
      : base.aspectRatio,
    compact: Boolean(r.compact),
    theme: r.theme === 'light' || r.theme === 'dark' ? r.theme : 'auto',
  };
}

export interface ParsedSocialEmbed {
  platform: SocialEmbedPlatform;
  platformLabel: string;
  brandColor: string;
  embedSrc: string | null;
  safeLinkUrl: string;
  defaultAspect: ResponsiveEmbedAspect;
  embedKind: 'video' | 'audio' | 'post';
  preferredHeightPx: number;
  blueskyResolve?: { handle: string; rkey: string } | null;
}

export const SOCIAL_PLATFORM_META: Record<
  SocialEmbedPlatform,
  {
    label: string;
    color: string;
    defaultAspect: ResponsiveEmbedAspect;
    embedKind: 'video' | 'audio' | 'post';
    preferredHeightPx: number;
  }
> = {
  youtube: { label: 'YouTube', color: '#dc2626', defaultAspect: '16/9', embedKind: 'video', preferredHeightPx: 420 },
  vimeo: { label: 'Vimeo', color: '#0ea5e9', defaultAspect: '16/9', embedKind: 'video', preferredHeightPx: 420 },
  x: { label: 'X / Twitter', color: '#0f172a', defaultAspect: '4/3', embedKind: 'post', preferredHeightPx: 520 },
  instagram: { label: 'Instagram', color: '#db2777', defaultAspect: '1/1', embedKind: 'post', preferredHeightPx: 620 },
  tiktok: { label: 'TikTok', color: '#111827', defaultAspect: '9/16', embedKind: 'post', preferredHeightPx: 740 },
  linkedin: { label: 'LinkedIn', color: '#0a66c2', defaultAspect: '4/3', embedKind: 'post', preferredHeightPx: 540 },
  spotify: { label: 'Spotify', color: '#16a34a', defaultAspect: '21/9', embedKind: 'audio', preferredHeightPx: 232 },
  soundcloud: { label: 'SoundCloud', color: '#ea580c', defaultAspect: '21/9', embedKind: 'audio', preferredHeightPx: 232 },
  mastodon: { label: 'Mastodon', color: '#6366f1', defaultAspect: '4/3', embedKind: 'post', preferredHeightPx: 460 },
  bluesky: { label: 'Bluesky', color: '#0284c7', defaultAspect: '4/3', embedKind: 'post', preferredHeightPx: 460 },
};

export function detectSocialPlatformFromUrl(rawUrl: string): SocialEmbedPlatform | null {
  const extracted = extractSocialUrlFromInput(rawUrl);
  const s = String(extracted || '').toLowerCase();
  if (s.includes('youtube.com') || s.includes('youtu.be') || s.includes('youtube-nocookie.com')) return 'youtube';
  if (s.includes('vimeo.com')) return 'vimeo';
  if (s.includes('twitter.com') || s.includes('x.com') || s.includes('platform.twitter.com')) return 'x';
  if (s.includes('instagram.com')) return 'instagram';
  if (s.includes('tiktok.com')) return 'tiktok';
  if (s.includes('linkedin.com')) return 'linkedin';
  if (s.includes('spotify.com')) return 'spotify';
  if (s.includes('soundcloud.com')) return 'soundcloud';
  if (s.includes('bsky.app')) return 'bluesky';
  if (s.includes('mastodon') || /https?:\/\/[^/]+\/@[^/]+\/\d+/.test(s) || /\/users\/[^/]+\/statuses\/\d+/.test(s)) {
    return 'mastodon';
  }
  return null;
}

export function resolveSocialEmbed(cfg: SocialEmbedConfig): ParsedSocialEmbed {
  const extractedUrl = extractSocialUrlFromInput(cfg.url);
  const detectedFromUrl = detectSocialPlatformFromUrl(extractedUrl);
  // If user pasted a valid link from another network without switching the dropdown, honor the link's network
  const activePlatform: SocialEmbedPlatform = detectedFromUrl || cfg.platform;
  const meta = SOCIAL_PLATFORM_META[activePlatform] || SOCIAL_PLATFORM_META.youtube;
  const safeLinkUrl = isSafeHttpEmbedUrl(extractedUrl) ? extractedUrl : '';
  let embedSrc: string | null = null;
  let blueskyResolve: { handle: string; rkey: string } | null = null;

  if (safeLinkUrl) {
    try {
      const u = new URL(safeLinkUrl);
      const host = u.hostname.toLowerCase();
      const themeParam = cfg.theme === 'dark' ? 'dark' : 'light';

      if (activePlatform === 'youtube') {
        let id = '';
        if (host.includes('youtu.be')) {
          id = u.pathname.replace(/^\//, '').split('/')[0] || '';
        } else if (u.pathname.startsWith('/shorts/')) {
          id = u.pathname.split('/')[2] || '';
        } else if (u.pathname.startsWith('/live/')) {
          id = u.pathname.split('/')[2] || '';
        } else if (u.pathname.startsWith('/embed/')) {
          id = u.pathname.split('/')[2] || '';
        } else {
          id = u.searchParams.get('v') || '';
        }
        if (/^[a-zA-Z0-9_-]{6,16}$/.test(id)) {
          embedSrc = `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
        }
      } else if (activePlatform === 'vimeo') {
        const m = u.pathname.match(/\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d{5,14})/);
        if (m) {
          embedSrc = `https://player.vimeo.com/video/${m[1]}?dnt=1`;
        }
      } else if (activePlatform === 'x') {
        // Supports x.com/<user>/status/<id>, twitter.com/<user>/status/<id>, /i/status/<id>, /i/web/status/<id>, or platform.twitter.com/embed/Tweet.html?id=<id>
        let tweetId = '';
        if (host === 'platform.twitter.com' && u.searchParams.get('id')) {
          tweetId = u.searchParams.get('id') || '';
        } else {
          const m = u.pathname.match(/\/status(?:es)?\/(\d{1,24})/i);
          if (m) tweetId = m[1];
        }
        if (/^\d{1,24}$/.test(tweetId)) {
          embedSrc = `https://platform.twitter.com/embed/Tweet.html?id=${tweetId}&dnt=true&theme=${themeParam}`;
        }
      } else if (activePlatform === 'instagram') {
        const m = u.pathname.match(/\/(p|reel|reels|tv)\/([a-zA-Z0-9_-]{5,32})/i);
        if (m) {
          const kind = m[1].toLowerCase() === 'reels' ? 'reel' : m[1].toLowerCase();
          embedSrc = `https://www.instagram.com/${kind}/${m[2]}/embed/captioned/`;
        }
      } else if (activePlatform === 'tiktok') {
        const m = u.pathname.match(/\/(?:video|embed\/v2|embed)\/(\d{6,24})/i);
        if (m) {
          embedSrc = `https://www.tiktok.com/embed/v2/${m[1]}`;
        }
      } else if (activePlatform === 'spotify') {
        const m = u.pathname.match(/\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/i);
        if (m) {
          embedSrc = `https://open.spotify.com/embed/${m[1].toLowerCase()}/${m[2]}?utm_source=generator${cfg.theme === 'dark' ? '&theme=0' : ''}`;
        }
      } else if (activePlatform === 'soundcloud') {
        if (host === 'w.soundcloud.com' && u.pathname.startsWith('/player')) {
          embedSrc = safeLinkUrl;
        } else if (host.endsWith('soundcloud.com') && u.pathname.length > 1) {
          embedSrc = `https://w.soundcloud.com/player/?url=${encodeURIComponent(safeLinkUrl)}&color=%232563eb&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`;
        }
      } else if (activePlatform === 'linkedin') {
        if (u.pathname.startsWith('/embed/feed/update/')) {
          embedSrc = `https://www.linkedin.com${u.pathname}`;
        } else {
          const urnMatch = u.pathname.match(/(urn:li:(?:activity|share|ugcPost):\d{8,24})/i);
          if (urnMatch) {
            embedSrc = `https://www.linkedin.com/embed/feed/update/${urnMatch[1]}`;
          } else {
            const postMatch = u.pathname.match(/-(activity|ugcPost|share)-(\d{8,24})/i);
            if (postMatch) {
              const kind =
                postMatch[1].toLowerCase() === 'ugcpost'
                  ? 'ugcPost'
                  : postMatch[1].toLowerCase();
              embedSrc = `https://www.linkedin.com/embed/feed/update/urn:li:${kind}:${postMatch[2]}`;
            }
          }
        }
      } else if (activePlatform === 'bluesky') {
        if (host === 'embed.bsky.app' && u.pathname.startsWith('/embed/')) {
          embedSrc = safeLinkUrl;
        } else {
          const m = u.pathname.match(/\/profile\/([^/]+)\/post\/([a-zA-Z0-9]+)/i);
          if (m) {
            const actor = m[1];
            const rkey = m[2];
            if (/^did:[a-z0-9]+:[a-zA-Z0-9._:%-]+$/i.test(actor)) {
              embedSrc = `https://embed.bsky.app/embed/${encodeURIComponent(actor)}/app.bsky.feed.post/${rkey}`;
            } else if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(actor)) {
              blueskyResolve = { handle: actor, rkey };
            }
          }
        }
      } else if (activePlatform === 'mastodon') {
        if (u.protocol === 'https:') {
          const mAt = u.pathname.match(/^\/(@[^/]+)\/(\d{6,24})(?:\/embed)?\/?$/i);
          const mUsers = u.pathname.match(/^\/users\/([^/]+)\/statuses\/(\d{6,24})(?:\/embed)?\/?$/i);
          if (mAt) {
            embedSrc = `https://${u.hostname}/${mAt[1]}/${mAt[2]}/embed`;
          } else if (mUsers) {
            embedSrc = `https://${u.hostname}/@${mUsers[1]}/${mUsers[2]}/embed`;
          }
        }
      }
    } catch {
      embedSrc = null;
    }
  }

  return {
    platform: activePlatform,
    platformLabel: meta.label,
    brandColor: meta.color,
    embedSrc,
    safeLinkUrl,
    defaultAspect: meta.defaultAspect,
    embedKind: meta.embedKind,
    preferredHeightPx: meta.preferredHeightPx,
    blueskyResolve,
  };
}

export interface CtaIconOption {
  id: CtaButtonConfig['icon'];
  label: string;
  svgPath: string;
}

export const CTA_ICON_OPTIONS: CtaIconOption[] = [
  { id: 'none', label: 'No Icon', svgPath: '' },
  { id: 'arrow-right', label: 'Arrow Right', svgPath: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>' },
  { id: 'arrow-up-right', label: 'Arrow Up-Right', svgPath: '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>' },
  { id: 'external', label: 'External Link', svgPath: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>' },
  { id: 'download', label: 'Download', svgPath: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>' },
  { id: 'sparkles', label: 'Sparkles', svgPath: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/>' },
  { id: 'cart', label: 'Shopping Cart', svgPath: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>' },
  { id: 'play', label: 'Play', svgPath: '<polygon points="6 3 20 12 6 21 6 3"/>' },
  { id: 'rocket', label: 'Rocket', svgPath: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>' },
  { id: 'star', label: 'Star', svgPath: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>' },
  { id: 'heart', label: 'Heart', svgPath: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>' },
  { id: 'zap', label: 'Lightning', svgPath: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>' },
  { id: 'shield', label: 'Shield', svgPath: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
  { id: 'lock', label: 'Lock', svgPath: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>' },
  { id: 'mail', label: 'Mail', svgPath: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>' },
  { id: 'calendar', label: 'Calendar', svgPath: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
  { id: 'bookmark', label: 'Bookmark', svgPath: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>' },
  { id: 'send', label: 'Send', svgPath: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>' },
  { id: 'globe', label: 'Globe', svgPath: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>' },
  { id: 'compass', label: 'Compass', svgPath: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>' },
  { id: 'gift', label: 'Gift', svgPath: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>' },
  { id: 'check-circle', label: 'Check Circle', svgPath: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>' },
  { id: 'file-text', label: 'Document', svgPath: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>' },
  { id: 'phone', label: 'Phone', svgPath: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>' },
];

const VALID_CTA_ICONS = new Set<string>(CTA_ICON_OPTIONS.map((i) => i.id));

export function renderCtaIconSvg(icon: CtaButtonConfig['icon'], sizePx = 16): string {
  if (!icon || icon === 'none') return '';
  const opt = CTA_ICON_OPTIONS.find((item) => item.id === icon);
  if (opt && opt.svgPath) {
    return `<svg width="${sizePx}" height="${sizePx}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${opt.svgPath}</svg>`;
  }
  const libIcon = getIconEntry(String(icon));
  if (libIcon) {
    return renderIconSvg(libIcon.id, { size: sizePx });
  }
  return '';
}

export const CTA_BORDER_BEAM_MODES: Array<{
  id: CtaButtonBorderBeamMode;
  label: string;
  description: string;
}> = [
  { id: 'none', label: 'Off', description: 'Standard customizable border' },
  { id: 'simple', label: 'Simple Color', description: 'Single luminous comet tracing the border' },
  { id: 'double', label: 'Double Colors', description: 'Dual-tone light tail chasing around the border' },
  { id: 'rainbow', label: 'Rainbow Beam', description: 'Full-spectrum prismatic beam with bright tail' },
];

export const CTA_GRADIENT_EFFECTS: Array<{
  id: CtaButtonGradientEffect;
  label: string;
  description: string;
}> = [
  { id: 'none', label: 'Static Gradient', description: 'Crisp fixed multi-point gradient' },
  { id: 'reverse', label: 'Reverse Flow', description: 'Smoothly sweeps forward then reverses back' },
  { id: 'fluid', label: 'Fluid Liquid', description: 'Organic multi-axis liquid gradient drift' },
  { id: 'wave', label: 'Ocean Wave', description: 'Undulating crest gliding across color stops' },
  { id: 'breathe', label: 'Luminance Breathe', description: 'Rhythmic expansion and color intensity pulse' },
  { id: 'orbit', label: 'Angle Orbit', description: 'Continuous 360° rotating gradient angle' },
  { id: 'shimmer', label: 'Silk Shimmer', description: 'Metallic directional sheen gliding across stops' },
  { id: 'prism', label: 'Prism Shift', description: 'Refractive chromatic hue sweep over the stops' },
  { id: 'aurora', label: 'Aurora Swell', description: 'Silky northern-lights multi-directional swell' },
  { id: 'liquid-drift', label: 'Liquid Drift', description: 'Viscous figure-eight drift with gentle glow' },
  { id: 'pulse-sweep', label: 'Pulse Sweep', description: 'Energetic surge sweeping across movable points' },
];

export const CTA_GRADIENT_PRESETS: Array<{
  id: string;
  label: string;
  angle: number;
  stops: Array<{ color: string; position: number }>;
}> = [
  {
    id: 'oceanic',
    label: 'Oceanic',
    angle: 135,
    stops: [
      { color: '#2563eb', position: 0 },
      { color: '#06b6d4', position: 52 },
      { color: '#10b981', position: 100 },
    ],
  },
  {
    id: 'sunset',
    label: 'Sunset Flare',
    angle: 120,
    stops: [
      { color: '#f43f5e', position: 0 },
      { color: '#f97316', position: 48 },
      { color: '#facc15', position: 100 },
    ],
  },
  {
    id: 'aurora',
    label: 'Aurora Violet',
    angle: 135,
    stops: [
      { color: '#4f46e5', position: 0 },
      { color: '#9333ea', position: 45 },
      { color: '#ec4899', position: 100 },
    ],
  },
  {
    id: 'cyber-mint',
    label: 'Cyber Mint',
    angle: 110,
    stops: [
      { color: '#0f172a', position: 0 },
      { color: '#0ea5e9', position: 55 },
      { color: '#2dd4bf', position: 100 },
    ],
  },
  {
    id: 'velvet-gold',
    label: 'Velvet Gold',
    angle: 140,
    stops: [
      { color: '#1e1b4b', position: 0 },
      { color: '#7e22ce', position: 50 },
      { color: '#f59e0b', position: 100 },
    ],
  },
];

const VALID_CTA_BEAM_MODES = new Set<CtaButtonBorderBeamMode>(['none', 'simple', 'double', 'rainbow']);
const VALID_CTA_GRADIENT_EFFECTS = new Set<CtaButtonGradientEffect>([
  'none',
  'reverse',
  'fluid',
  'wave',
  'breathe',
  'orbit',
  'shimmer',
  'prism',
  'aurora',
  'liquid-drift',
  'pulse-sweep',
]);

function clampCtaNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function normalizeCtaGradientStops(
  rawStops: unknown,
  fallbackFrom: string,
  fallbackTo: string
): CtaButtonGradientStop[] {
  if (Array.isArray(rawStops) && rawStops.length >= 2) {
    const cleaned = rawStops
      .slice(0, 6)
      .map((s, idx) => {
        const rec = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
        return {
          id: typeof rec.id === 'string' && rec.id.trim() ? rec.id.slice(0, 32) : `stop-${idx + 1}`,
          color: sanitizeCssColor(String(rec.color || fallbackFrom), fallbackFrom),
          position: Math.round(clampCtaNum(rec.position, 0, 100, idx === 0 ? 0 : 100)),
        };
      })
      .sort((a, b) => a.position - b.position);
    if (cleaned.length >= 2) return cleaned;
  }
  return [
    { id: 'stop-1', color: sanitizeCssColor(fallbackFrom, '#2563eb'), position: 0 },
    { id: 'stop-2', color: sanitizeCssColor(fallbackTo, '#06b6d4'), position: 100 },
  ];
}

export function buildCtaGradientCss(cfg: CtaButtonConfig, useAngleVar = false): string {
  const bg1 = sanitizeCssColor(cfg.bgColor, '#2563eb');
  if (!cfg.useGradient) return bg1;
  const stops = normalizeCtaGradientStops(cfg.gradientStops, bg1, cfg.bgGradientTo || '#06b6d4');
  const angleToken = useAngleVar
    ? 'var(--vsl-cta-grad-angle, 135deg)'
    : `${Math.round(clampCtaNum(cfg.gradientAngle, 0, 360, 135))}deg`;
  const stopList = stops.map((s) => `${s.color} ${s.position}%`).join(', ');
  return `linear-gradient(${angleToken}, ${stopList})`;
}

export function buildCtaBorderBeamConicCss(cfg: CtaButtonConfig): string {
  const mode = cfg.borderBeamMode || (cfg.animation === 'border-beam' ? 'simple' : 'none');
  if (mode === 'none') return 'none';
  const tail = Math.round(clampCtaNum(cfg.borderBeamTailPct, 12, 70, 34));
  const start = Math.max(0, 100 - tail);
  const p1 = +(start + tail * 0.25).toFixed(1);
  const p2 = +(start + tail * 0.55).toFixed(1);
  const p3 = +(start + tail * 0.82).toFixed(1);
  const head = 98.4;
  const tip = 99.6;
  const c1 = sanitizeCssColor(cfg.borderBeamColor || '#38bdf8', '#38bdf8');
  const c2 = sanitizeCssColor(cfg.borderBeamColor2 || '#f43f5e', '#f43f5e');

  if (mode === 'rainbow') {
    const r1 = +(start + tail * 0.16).toFixed(1);
    const r2 = +(start + tail * 0.34).toFixed(1);
    const r3 = +(start + tail * 0.52).toFixed(1);
    const r4 = +(start + tail * 0.7).toFixed(1);
    const r5 = +(start + tail * 0.86).toFixed(1);
    return `conic-gradient(from var(--vsl-cta-beam-angle, 0deg), transparent 0%, transparent ${start}%, #7c3aed ${r1}%, #00c2ff ${r2}%, #00e5a0 ${r3}%, #ffb800 ${r4}%, #ff3d77 ${r5}%, #ffffff ${tip}%, transparent 100%)`;
  }

  if (mode === 'double') {
    return `conic-gradient(from var(--vsl-cta-beam-angle, 0deg), transparent 0%, transparent ${start}%, color-mix(in srgb, ${c2} 28%, transparent) ${p1}%, ${c2} ${p2}%, ${c1} ${p3}%, ${c1} ${head}%, #ffffff ${tip}%, transparent 100%)`;
  }

  // simple
  return `conic-gradient(from var(--vsl-cta-beam-angle, 0deg), transparent 0%, transparent ${start}%, color-mix(in srgb, ${c1} 22%, transparent) ${p1}%, color-mix(in srgb, ${c1} 68%, transparent) ${p2}%, ${c1} ${p3}%, ${c1} ${head}%, #ffffff ${tip}%, transparent 100%)`;
}

export function createDefaultCtaButton(): CtaButtonConfig {
  return {
    label: 'Explore the Edition',
    sublabel: '',
    url: 'https://verselio.studio',
    openInNewTab: true,
    bgColor: '#2563eb',
    bgGradientTo: '#06b6d4',
    useGradient: true,
    textColor: '#ffffff',
    borderColor: '#1d4ed8',
    borderWidthPx: 1.5,
    borderBeamMode: 'none',
    borderBeamColor: '#38bdf8',
    borderBeamColor2: '#f43f5e',
    borderBeamSizePx: 3,
    borderBeamSpeedSec: 3.2,
    borderBeamTailPct: 34,
    gradientAngle: 135,
    gradientStops: [
      { id: 'stop-1', color: '#2563eb', position: 0 },
      { id: 'stop-2', color: '#06b6d4', position: 100 },
    ],
    gradientEffect: 'none',
    gradientSpeedSec: 5,
    shape: 'rounded',
    is3D: true,
    depthColor: '#1e3a8a',
    shadow: 'medium',
    animation: 'shimmer',
    size: 'md',
    align: 'center',
    icon: 'arrow-right',
    iconPosition: 'right',
    rainbowEffect: false,
    rippleEffect: false,
    rippleColor: '#ffffff',
  };
}

export function normalizeCtaButton(raw?: Partial<CtaButtonConfig>): CtaButtonConfig {
  const base = createDefaultCtaButton();
  const r = raw || {};
  const validSizes = new Set(['sm', 'md', 'lg', 'xl']);
  const validAligns = new Set(['left', 'center', 'right', 'full']);
  const bgColor = sanitizeCssColor(r.bgColor || base.bgColor, base.bgColor);
  const bgGradientTo = sanitizeCssColor(r.bgGradientTo || base.bgGradientTo || '#06b6d4', '#06b6d4');
  const animation = VALID_CTA_ANIMS.has(r.animation as CtaButtonAnimation)
    ? (r.animation as CtaButtonAnimation)
    : base.animation;
  const resolvedBeamMode: CtaButtonBorderBeamMode = VALID_CTA_BEAM_MODES.has(
    r.borderBeamMode as CtaButtonBorderBeamMode
  )
    ? (r.borderBeamMode as CtaButtonBorderBeamMode)
    : animation === 'border-beam'
    ? 'simple'
    : 'none';
  const gradientStops = normalizeCtaGradientStops(r.gradientStops, bgColor, bgGradientTo);

  return {
    label: typeof r.label === 'string' && r.label.trim() ? r.label.slice(0, 100) : base.label,
    sublabel: typeof r.sublabel === 'string' ? r.sublabel.slice(0, 80) : '',
    url: sanitizeUrl(typeof r.url === 'string' ? r.url : base.url),
    openInNewTab: Boolean(r.openInNewTab),
    bgColor,
    bgGradientTo,
    useGradient: Boolean(r.useGradient),
    textColor: sanitizeCssColor(r.textColor || base.textColor, base.textColor),
    borderColor: sanitizeCssColor(r.borderColor || base.borderColor, base.borderColor),
    borderWidthPx: Math.round(clampCtaNum(r.borderWidthPx, 0, 8, base.borderWidthPx ?? 1.5) * 2) / 2,
    borderBeamMode: resolvedBeamMode,
    borderBeamColor: sanitizeCssColor(r.borderBeamColor || base.borderBeamColor || '#38bdf8', '#38bdf8'),
    borderBeamColor2: sanitizeCssColor(r.borderBeamColor2 || base.borderBeamColor2 || '#f43f5e', '#f43f5e'),
    borderBeamSizePx: Math.round(clampCtaNum(r.borderBeamSizePx, 1, 8, base.borderBeamSizePx ?? 3) * 2) / 2,
    borderBeamSpeedSec: Math.round(clampCtaNum(r.borderBeamSpeedSec, 1, 10, base.borderBeamSpeedSec ?? 3.2) * 10) / 10,
    borderBeamTailPct: Math.round(clampCtaNum(r.borderBeamTailPct, 12, 70, base.borderBeamTailPct ?? 34)),
    gradientAngle: Math.round(clampCtaNum(r.gradientAngle, 0, 360, base.gradientAngle ?? 135)),
    gradientStops,
    gradientEffect: VALID_CTA_GRADIENT_EFFECTS.has(r.gradientEffect as CtaButtonGradientEffect)
      ? (r.gradientEffect as CtaButtonGradientEffect)
      : 'none',
    gradientSpeedSec: Math.round(clampCtaNum(r.gradientSpeedSec, 1.5, 12, base.gradientSpeedSec ?? 5) * 10) / 10,
    shape: VALID_CTA_SHAPES.has(r.shape as CtaButtonShape) ? (r.shape as CtaButtonShape) : base.shape,
    is3D: Boolean(r.is3D),
    depthColor: sanitizeCssColor(r.depthColor || base.depthColor || '#1e3a8a', '#1e3a8a'),
    shadow: VALID_CTA_SHADOWS.has(r.shadow as CtaButtonShadow) ? (r.shadow as CtaButtonShadow) : base.shadow,
    animation,
    size: validSizes.has(String(r.size)) ? (r.size as CtaButtonConfig['size']) : base.size,
    align: validAligns.has(String(r.align)) ? (r.align as CtaButtonConfig['align']) : base.align,
    icon:
      VALID_CTA_ICONS.has(String(r.icon)) || Boolean(getIconEntry(String(r.icon || '')))
        ? (r.icon as CtaButtonConfig['icon'])
        : base.icon,
    iconPosition: r.iconPosition === 'left' ? 'left' : 'right',
    rainbowEffect: Boolean(r.rainbowEffect),
    rippleEffect: Boolean(r.rippleEffect),
    rippleColor: sanitizeCssColor(r.rippleColor || base.rippleColor || '#ffffff', '#ffffff'),
  };
}

export const PIXEL_IMAGE_GRID_PRESETS: Record<
  PixelImageGridPreset,
  { label: string; rows: number; cols: number }
> = {
  '4x6': { label: '4 × 6 Editorial (24 tiles)', rows: 4, cols: 6 },
  '6x4': { label: '6 × 4 Portrait (24 tiles)', rows: 6, cols: 4 },
  '6x6': { label: '6 × 6 Balanced (36 tiles)', rows: 6, cols: 6 },
  '8x3': { label: '8 × 3 Vertical Strips (24 tiles)', rows: 8, cols: 3 },
  '8x8': { label: '8 × 8 Fine Mosaic (64 tiles)', rows: 8, cols: 8 },
};

const VALID_PIXEL_PRESETS = new Set<PixelImageGridPreset>(['4x6', '6x4', '6x6', '8x3', '8x8']);

export function createDefaultPixelImageConfig(): PixelImageConfig {
  return {
    enabled: false,
    gridPreset: '6x4',
    grayscaleAnimation: true,
    maxDelayMs: 900,
    colorRevealMs: 1200,
    triggerOnScroll: true,
  };
}

export function normalizePixelImageConfig(raw?: Partial<PixelImageConfig>): PixelImageConfig {
  const base = createDefaultPixelImageConfig();
  const r = raw || {};
  return {
    enabled: Boolean(r.enabled),
    gridPreset: VALID_PIXEL_PRESETS.has(r.gridPreset as PixelImageGridPreset)
      ? (r.gridPreset as PixelImageGridPreset)
      : base.gridPreset,
    grayscaleAnimation: r.grayscaleAnimation !== false,
    maxDelayMs: Math.round(clamp(r.maxDelayMs, 300, 2200, base.maxDelayMs)),
    colorRevealMs: Math.round(clamp(r.colorRevealMs, 400, 2600, base.colorRevealMs)),
    triggerOnScroll: r.triggerOnScroll !== false,
  };
}

export interface PixelGridTile {
  clipPath: string;
  delayMs: number;
}

export function computePixelImageTiles(
  cfg: PixelImageConfig,
  seedStr = 'vsl-pixel'
): PixelGridTile[] {
  const dims = PIXEL_IMAGE_GRID_PRESETS[cfg.gridPreset] || PIXEL_IMAGE_GRID_PRESETS['6x4'];
  const { rows, cols } = dims;
  const total = rows * cols;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const tiles: PixelGridTile[] = [];
  for (let idx = 0; idx < total; idx++) {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    // Slight 0.35% overlap prevents hairline seams on subpixel DPI scaling
    const x1 = Math.max(0, (c / cols) * 100 - (c > 0 ? 0.35 : 0));
    const y1 = Math.max(0, (r / rows) * 100 - (r > 0 ? 0.35 : 0));
    const x2 = Math.min(100, ((c + 1) / cols) * 100 + (c < cols - 1 ? 0.35 : 0));
    const y2 = Math.min(100, ((r + 1) / rows) * 100 + (r < rows - 1 ? 0.35 : 0));
    const prng = Math.abs(Math.imul(hash ^ (idx + 17), 2654435761)) % 1000;
    const delayMs = Math.round((prng / 1000) * cfg.maxDelayMs);
    tiles.push({
      clipPath: `polygon(${x1.toFixed(2)}% ${y1.toFixed(2)}%, ${x2.toFixed(2)}% ${y1.toFixed(2)}%, ${x2.toFixed(2)}% ${y2.toFixed(2)}%, ${x1.toFixed(2)}% ${y2.toFixed(2)}%)`,
      delayMs,
    });
  }
  return tiles;
}

export function createDefaultShareButtons(): ShareButtonsConfig {
  return {
    heading: 'Share this publication',
    networks: ['x', 'linkedin', 'mastodon', 'whatsapp', 'email', 'copy'],
    layout: 'pills',
    style: 'brand',
    accentColor: '#2563eb',
    customUrl: '',
    customTitle: '',
    transparentPillLogo: true,
    pillOpacityPct: 24,
    align: 'left',
  };
}

export function normalizeShareButtons(raw?: Partial<ShareButtonsConfig>): ShareButtonsConfig {
  const base = createDefaultShareButtons();
  const r = raw || {};
  const validLayouts = new Set(['row', 'pills', 'icons-only', 'card']);
  const validStyles = new Set(['brand', 'monochrome', 'outline', 'soft']);
  const nets = Array.isArray(r.networks)
    ? r.networks.filter((n): n is ShareNetworkId => VALID_SHARE_NETWORKS.has(n as ShareNetworkId))
    : base.networks;
  return {
    heading: typeof r.heading === 'string' ? r.heading.slice(0, 120) : base.heading,
    networks: nets.length > 0 ? nets : base.networks,
    layout: validLayouts.has(String(r.layout)) ? (r.layout as ShareButtonsConfig['layout']) : base.layout,
    style: validStyles.has(String(r.style)) ? (r.style as ShareButtonsConfig['style']) : base.style,
    accentColor: sanitizeCssColor(r.accentColor || base.accentColor, base.accentColor),
    customUrl: typeof r.customUrl === 'string' && r.customUrl.trim() ? sanitizeUrl(r.customUrl) : '',
    customTitle: typeof r.customTitle === 'string' ? r.customTitle.slice(0, 160) : '',
    transparentPillLogo: r.transparentPillLogo !== false,
    pillOpacityPct: Math.round(clamp(r.pillOpacityPct, 0, 100, base.pillOpacityPct ?? 24)),
    align: r.align === 'center' || r.align === 'right' ? r.align : 'left',
  };
}

export const SHARE_NETWORK_META: Record<
  ShareNetworkId,
  { label: string; color: string; short: string }
> = {
  x: { label: 'X / Twitter', color: '#64748b', short: 'X' },
  linkedin: { label: 'LinkedIn', color: '#0a66c2', short: 'in' },
  facebook: { label: 'Facebook', color: '#1877f2', short: 'f' },
  mastodon: { label: 'Mastodon', color: '#6366f1', short: 'M' },
  whatsapp: { label: 'WhatsApp', color: '#16a34a', short: 'WA' },
  telegram: { label: 'Telegram', color: '#0284c7', short: 'TG' },
  reddit: { label: 'Reddit', color: '#ea580c', short: 'r/' },
  email: { label: 'Email', color: '#475569', short: '@' },
  copy: { label: 'Copy Link', color: '#2563eb', short: 'Link' },
  native: { label: 'Share...', color: '#0f766e', short: 'Share' },
};

export const SHARE_NETWORK_SVGS: Record<ShareNetworkId, string> = {
  x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
  linkedin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>',
  facebook: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>',
  mastodon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.3 8.3c0-4.3-2.8-5.6-2.8-5.6-1.4-.6-3.9-.9-6.5-.9h-.1c-2.6 0-5.1.3-6.5.9 0 0-2.8 1.3-2.8 5.6 0 1 0 2.2.1 3.4.2 3.2.8 6.4 3.4 7.7 1.3.6 2.9.8 4.4.7 1.1-.1 2.2-.3 2.8-.6l-.1-1.6c-.9.2-2 .4-3 .3-1.6-.1-3.3-.2-3.5-2.1 0-.2 0-.4 0-.6 1 .2 2.2.4 3.4.4h1.1c1.2 0 2.5-.1 3.8-.3 2.5-.3 4.7-1.9 5-3.4.4-2.1.4-4.1.4-4.3zm-3.6 5.2h-2.1v-5c0-1.1-.4-1.6-1.3-1.6-1 0-1.5.6-1.5 1.9v2.7h-2.1V8.8c0-1.3-.5-1.9-1.5-1.9-.9 0-1.3.5-1.3 1.6v5H6.3V8.3c0-1.1.3-1.9.8-2.6.6-.7 1.3-1 2.3-1 1.1 0 1.9.4 2.5 1.3l.5.9.5-.9c.6-.9 1.4-1.3 2.5-1.3 1 0 1.7.3 2.3 1 .5.7.8 1.5.8 2.6v5.2z"/></svg>',
  whatsapp: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.8 14.08c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.36-5.15-4.56-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38h.58c.19 0 .44-.07.69.53.25.6.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.66-.08.18-.2.76-.89.96-1.19.2-.3.41-.25.68-.15.28.1 1.77.84 2.07.99.3.15.51.23.58.35.08.13.08.73-.17 1.41z"/></svg>',
  telegram: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/></svg>',
  reddit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm5.82-9.67a1.33 1.33 0 0 0-2.22-.99 6.67 6.67 0 0 0-3.25-1.08l.57-2.66 1.85.4a.95.95 0 1 0 .1-.45l-2.1-.45a.24.24 0 0 0-.28.18l-.64 3a6.72 6.72 0 0 0-3.32 1.07 1.33 1.33 0 1 0-1.45 2.15 2.57 2.57 0 0 0-.04.41c0 2.08 2.43 3.77 5.42 3.77s5.42-1.69 5.42-3.77a2.57 2.57 0 0 0-.04-.41 1.33 1.33 0 0 0 .98-1.17zM9.2 13.6a.95.95 0 1 1 1.9 0 .95.95 0 0 1-1.9 0zm5.47 2.54a3.94 3.94 0 0 1-5.34 0 .25.25 0 1 1 .34-.36 3.45 3.45 0 0 0 4.66 0 .25.25 0 1 1 .34.36zm-.17-1.59a.95.95 0 1 1 0-1.9.95.95 0 0 1 0 1.9z"/></svg>',
  email: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
  copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  native: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = String(hex || '#2563eb').replace('#', '').trim();
  const a = Math.max(0, Math.min(1, Number(alpha) || 0));
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a.toFixed(2)})`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r},${g},${b},${a.toFixed(2)})`;
  }
  return `rgba(37,99,235,${a.toFixed(2)})`;
}

export function buildShareHref(network: ShareNetworkId, url: string, title: string): string {
  const u = encodeURIComponent(url || '');
  const t = encodeURIComponent(title || '');
  switch (network) {
    case 'x':
      return `https://twitter.com/intent/tweet?text=${t}&url=${u}`;
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${u}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
    case 'mastodon':
      return `https://mastodonshare.com/?text=${t}&url=${u}`;
    case 'whatsapp':
      return `https://wa.me/?text=${t}%20${u}`;
    case 'telegram':
      return `https://t.me/share/url?url=${u}&text=${t}`;
    case 'reddit':
      return `https://www.reddit.com/submit?url=${u}&title=${t}`;
    case 'email':
      return `mailto:?subject=${t}&body=${t}%0A${u}`;
    default:
      return '#';
  }
}

export function createDefaultLayoutGrid(preset: LayoutGridPreset = '50-50'): LayoutGridConfig {
  const weights = VALID_GRID_PRESETS[preset] || [6, 6];
  return {
    preset,
    gapPx: 20,
    paddingPx: 16,
    verticalAlign: 'start',
    stackBelowPx: 768,
    surface: 'bordered',
    backgroundColor: '',
    columns: weights.map((weight, idx) => ({
      id: `col-${idx + 1}`,
      weight,
      blocks: [
        {
          id: `col-${idx + 1}-b1`,
          type: 'paragraph',
          data: {
            text:
              idx === 0
                ? 'Column 1 — edit this text or add headings, images, buttons, embeds, or QR blocks.'
                : `Column ${idx + 1} — responsive column that stacks cleanly on mobile viewports.`,
          },
        },
      ],
    })),
  };
}

export function normalizeLayoutGrid(raw?: Partial<LayoutGridConfig>): LayoutGridConfig {
  const preset: LayoutGridPreset =
    raw?.preset && raw.preset in VALID_GRID_PRESETS ? (raw.preset as LayoutGridPreset) : '50-50';
  const weights = VALID_GRID_PRESETS[preset];
  const rawCols = Array.isArray(raw?.columns) && raw.columns.length > 0 ? raw.columns : createDefaultLayoutGrid(preset).columns;
  const columns = rawCols.slice(0, 4).map((col, idx) => ({
    id: String(col?.id || `col-${idx + 1}`),
    weight: Math.round(clamp(col?.weight, 1, 12, weights[idx] ?? 4)),
    blocks: Array.isArray(col?.blocks)
      ? col.blocks.filter((b): b is ContentBlock => Boolean(b && b.type && b.type !== 'layout_grid'))
      : [],
  }));
  const validSurface = new Set(['transparent', 'subtle', 'bordered', 'card']);
  const stack = raw?.stackBelowPx === 640 || raw?.stackBelowPx === 960 ? raw.stackBelowPx : 768;
  return {
    preset,
    gapPx: Math.round(clamp(raw?.gapPx, 4, 64, 20)),
    paddingPx: Math.round(clamp(raw?.paddingPx, 0, 56, 16)),
    verticalAlign: raw?.verticalAlign === 'center' || raw?.verticalAlign === 'stretch' ? raw.verticalAlign : 'start',
    stackBelowPx: stack,
    surface: validSurface.has(String(raw?.surface)) ? (raw?.surface as LayoutGridConfig['surface']) : 'bordered',
    backgroundColor: raw?.backgroundColor ? sanitizeCssColor(raw.backgroundColor, '') : '',
    columns,
  };
}

export function applyLayoutGridPreset(current: LayoutGridConfig, preset: LayoutGridPreset): LayoutGridConfig {
  const weights = VALID_GRID_PRESETS[preset] || [6, 6];
  const nextColumns = weights.map((weight, idx) => {
    const existing = current.columns[idx];
    return existing
      ? { ...existing, weight }
      : {
          id: `col-${Date.now().toString(36)}-${idx + 1}`,
          weight,
          blocks: [
            {
              id: `cb-${Date.now().toString(36)}-${idx + 1}`,
              type: 'paragraph' as const,
              data: { text: `Column ${idx + 1} content.` },
            },
          ],
        };
  });
  return { ...current, preset, columns: nextColumns };
}

export function createDefaultResizableBox(): ResizableBoxConfig {
  return {
    title: 'Resizable Showcase Panel',
    initialWidthPct: 85,
    minWidthPx: 260,
    maxWidthPx: 1140,
    initialHeightPx: 220,
    align: 'center',
    surface: 'card',
    paddingPx: 20,
    allowVisitorResize: true,
    showSizePresets: true,
    blocks: [
      {
        id: 'rbox-b1',
        type: 'heading',
        data: { level: 3, text: 'Responsive Resizable Container' },
      },
      {
        id: 'rbox-b2',
        type: 'paragraph',
        data: {
          text: 'Drag the corner handle or pick a responsive width preset (Compact, Balanced, Wide, Full) to adapt this block cleanly across desktop and mobile.',
        },
      },
    ],
  };
}

export function normalizeResizableBox(raw?: Partial<ResizableBoxConfig>): ResizableBoxConfig {
  const base = createDefaultResizableBox();
  const r = raw || {};
  const validSurface = new Set(['card', 'bordered', 'subtle', 'transparent']);
  return {
    title: typeof r.title === 'string' ? r.title.slice(0, 120) : base.title,
    initialWidthPct: Math.round(clamp(r.initialWidthPct, 30, 100, base.initialWidthPct)),
    minWidthPx: Math.round(clamp(r.minWidthPx, 200, 900, base.minWidthPx)),
    maxWidthPx: Math.round(clamp(r.maxWidthPx, 320, 1600, base.maxWidthPx)),
    initialHeightPx: Math.round(clamp(r.initialHeightPx, 100, 1200, base.initialHeightPx)),
    align: r.align === 'left' || r.align === 'right' ? r.align : 'center',
    surface: validSurface.has(String(r.surface)) ? (r.surface as ResizableBoxConfig['surface']) : base.surface,
    paddingPx: Math.round(clamp(r.paddingPx, 0, 56, base.paddingPx)),
    allowVisitorResize: r.allowVisitorResize !== false,
    showSizePresets: r.showSizePresets !== false,
    blocks: Array.isArray(r.blocks)
      ? r.blocks.filter((b): b is ContentBlock => Boolean(b && b.type && b.type !== 'resizable_box'))
      : base.blocks,
  };
}

export function normalizeBlockFrame(raw?: Partial<BlockResizableFrame>): BlockResizableFrame {
  return {
    enabled: Boolean(raw?.enabled),
    widthPct: Math.round(clamp(raw?.widthPct, 25, 100, 100)),
    maxWidthPx: raw?.maxWidthPx ? Math.round(clamp(raw.maxWidthPx, 240, 1600, 960)) : undefined,
    minHeightPx: raw?.minHeightPx ? Math.round(clamp(raw.minHeightPx, 60, 1200, 160)) : undefined,
    align: raw?.align === 'left' || raw?.align === 'right' ? raw.align : 'center',
    interactiveResize: raw?.interactiveResize !== false,
  };
}

/**
 * Sanitizes administrator-supplied custom <head> HTML lines for static HTML5 export.
 * Allowlists safe metadata/head tags:
 *  - <meta ...> (name, property, content, charset, http-equiv=content-language)
 *  - <link ...> (safe rel values: canonical, icon, shortcut icon, apple-touch-icon, manifest, preconnect, dns-prefetch, stylesheet, alternate, me, webmention, humans, author; safe https/relative href)
 *  - <script type="application/ld+json">{...valid JSON...}</script>
 *  - <style>...</style> (stripped of javascript:, expression(), @import url(javascript:...))
 * Blocks arbitrary <script> execution, inline event handlers (on*), iframes, and dangerous protocols.
 */
export function sanitizeCustomHeadHtml(raw: string | undefined): {
  sanitized: string;
  acceptedCount: number;
  blockedLines: string[];
} {
  const input = String(raw || '').trim();
  if (!input) return { sanitized: '', acceptedCount: 0, blockedLines: [] };

  const accepted: string[] = [];
  const blockedLines: string[] = [];

  // Extract JSON-LD script blocks first
  let remainder = input.replace(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
    (full, attrs: string, body: string) => {
      const isJsonLd = /\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs) && !/\bsrc\s*=/i.test(attrs);
      if (isJsonLd) {
        try {
          const parsed = JSON.parse(body.trim());
          const safeJson = JSON.stringify(parsed).replace(/</g, '\\u003c');
          accepted.push(`<script type="application/ld+json">${safeJson}</script>`);
          return '';
        } catch {
          blockedLines.push('Invalid JSON in <script type="application/ld+json">');
          return '';
        }
      }
      blockedLines.push(`Blocked executable script tag: ${full.slice(0, 64)}...`);
      return '';
    }
  );

  // Extract safe <style> blocks
  remainder = remainder.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_full, cssBody: string) => {
    const cleaned = cssBody
      .replace(/<\/style/gi, '')
      .replace(/javascript\s*:/gi, '')
      .replace(/expression\s*\(/gi, '')
      .replace(/@import\b[^;]*;?/gi, '')
      .trim();
    if (cleaned) {
      accepted.push(`<style>${cleaned}</style>`);
    }
    return '';
  });

  // Match self-closing or void <meta ...> and <link ...> tags
  const ALLOWED_LINK_RELS = new Set([
    'canonical',
    'icon',
    'shortcut icon',
    'apple-touch-icon',
    'manifest',
    'preconnect',
    'dns-prefetch',
    'stylesheet',
    'alternate',
    'me',
    'author',
    'license',
    'webmention',
    'pingback',
    'preload',
  ]);
  const ALLOWED_META_ATTRS = new Set(['name', 'property', 'content', 'charset', 'media', 'itemprop']);
  const ALLOWED_LINK_ATTRS = new Set([
    'rel',
    'href',
    'type',
    'sizes',
    'media',
    'title',
    'hreflang',
    'crossorigin',
    'as',
    'color',
  ]);

  const attrRegex = /([a-zA-Z0-9:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  const tagRegex = /<(meta|link)\b([^>]*?)\/?>/gi;
  let match: RegExpExecArray | null;
  let consumed = '';

  while ((match = tagRegex.exec(remainder)) !== null) {
    consumed += match[0];
    const tag = match[1].toLowerCase();
    const rawAttrs = match[2];
    const allowAttrs = tag === 'meta' ? ALLOWED_META_ATTRS : ALLOWED_LINK_ATTRS;
    const attrs: Array<[string, string]> = [];
    let hasBadAttr = false;
    let relVal = '';
    let hrefVal = '';

    let am: RegExpExecArray | null;
    attrRegex.lastIndex = 0;
    while ((am = attrRegex.exec(rawAttrs)) !== null) {
      const key = am[1].toLowerCase();
      const val = (am[2] ?? am[3] ?? '').trim();
      if (key.startsWith('on') || !allowAttrs.has(key)) {
        hasBadAttr = true;
        continue;
      }
      if (key === 'rel') relVal = val.toLowerCase();
      if (key === 'href') hrefVal = val;
      attrs.push([key, val]);
    }

    if (tag === 'link') {
      if (!relVal || !ALLOWED_LINK_RELS.has(relVal)) {
        blockedLines.push(`Blocked <link> with unsupported rel="${relVal || '(missing)'}"`);
        continue;
      }
      if (hrefVal) {
        const safeHref = sanitizeUrl(hrefVal);
        if (!safeHref || (safeHref === '#' && hrefVal !== '#')) {
          blockedLines.push(`Blocked <link> with unsafe href="${hrefVal.slice(0, 48)}"`);
          continue;
        }
      }
    }

    if (attrs.length === 0) {
      if (hasBadAttr) blockedLines.push(`Blocked <${tag}> with disallowed attributes`);
      continue;
    }

    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const attrStr = attrs.map(([k, v]) => `${k}="${esc(v)}"`).join(' ');
    accepted.push(`<${tag} ${attrStr} />`);
  }

  // Detect any other leftover non-whitespace tags
  const leftover = remainder.replace(tagRegex, '').replace(/<!--[\s\S]*?-->/g, '').trim();
  if (leftover && consumed.length < remainder.trim().length) {
    blockedLines.push(`Ignored unsupported markup: ${leftover.slice(0, 72)}`);
  }

  return {
    sanitized: accepted.join('\n  '),
    acceptedCount: accepted.length,
    blockedLines,
  };
}
