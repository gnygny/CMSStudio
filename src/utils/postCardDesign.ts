import type {
  PostCardBorderRadius,
  PostCardBorderWidth,
  PostCardDesignConfig,
  PostCardPresetId,
  PostCardShadowDepth,
  PostCardShadowOrientation,
  PostEntry,
  ThemeConfig,
} from '../types/cms';
import { sanitizeCssColor } from './security';

const MAX_VOTERS_PER_POST = 2000;

export const DEFAULT_POST_CARD_DESIGN: PostCardDesignConfig = {
  preset: 'swiss-editorial',
  layout: 'vertical',
  borderRadius: 'rounded',
  borderWidth: 'thin',
  surfaceStyle: 'paper',
  effect3d: 'tilt-subtle',
  specularGlare: true,
  shadowDepth: 'soft',
  shadowOrientation: 'bottom',
  shadowTint: 'neutral',
  imageAspect: '16/9',
  imageHover: 'zoom',
  separatorStyle: 'hairline',
  accentOrnament: 'none',
  showStarVoting: true,
  showHeartLike: true,
  showCopyLink: true,
  showAuthor: true,
  showDate: true,
  showTags: true,
  showReadingTime: true,
  excerptLines: 3,
  showFullContent: false,
};

export interface PostCardPresetDefinition {
  id: Exclude<PostCardPresetId, 'custom'>;
  name: string;
  summary: string;
  config: PostCardDesignConfig;
}

export const POST_CARD_PRESETS: PostCardPresetDefinition[] = [
  {
    id: 'swiss-editorial',
    name: 'Swiss Editorial',
    summary: 'Crisp hairline border, subtle bottom shadow, hairline media divider',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'swiss-editorial',
      layout: 'vertical',
      borderRadius: 'subtle',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      effect3d: 'none',
      specularGlare: false,
      shadowDepth: 'soft',
      shadowOrientation: 'bottom',
      separatorStyle: 'hairline',
      accentOrnament: 'none',
    },
  },
  {
    id: 'studio-3d',
    name: '3D Studio Float',
    summary: 'Interactive perspective tilt, specular sheen, deep directional shadow',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'studio-3d',
      layout: 'vertical',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      effect3d: 'tilt-deep',
      specularGlare: true,
      shadowDepth: 'deep',
      shadowOrientation: 'bottom-right',
      shadowTint: 'accent',
      separatorStyle: 'gradient-fade',
      accentOrnament: 'top-bar',
      showStarVoting: true,
      showHeartLike: true,
      showCopyLink: true,
    },
  },
  {
    id: 'parallax-depth-card',
    name: '3D Depth Parallax',
    summary: 'Multi-layer Z-axis parallax depth, floating media & title layers, heart + star votes',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'parallax-depth-card',
      layout: 'vertical',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'paper',
      effect3d: 'parallax-depth',
      specularGlare: true,
      shadowDepth: 'deep',
      shadowOrientation: 'bottom-right',
      shadowTint: 'accent',
      imageAspect: '16/9',
      imageHover: 'zoom',
      separatorStyle: 'gradient-fade',
      accentOrnament: 'corner-index',
      showStarVoting: true,
      showHeartLike: true,
      showCopyLink: true,
    },
  },
  {
    id: 'brutalist-offset',
    name: 'Brutalist Press',
    summary: 'Square 0px corners, thick ink frame, crisp directional hard shadow',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'brutalist-offset',
      layout: 'vertical',
      borderRadius: 'square',
      borderWidth: 'thick',
      surfaceStyle: 'outlined',
      effect3d: 'isometric-lift',
      specularGlare: false,
      shadowDepth: 'hard-offset',
      shadowOrientation: 'bottom-right',
      shadowTint: 'neutral',
      separatorStyle: 'double-rule',
      accentOrnament: 'corner-index',
      showStarVoting: true,
      showCopyLink: true,
    },
  },
  {
    id: 'glass-horizon',
    name: 'Glass Horizon',
    summary: 'Horizontal split card, frosted glass surface, soft rounded corners',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'glass-horizon',
      layout: 'horizontal-left',
      borderRadius: 'soft',
      borderWidth: 'thin',
      surfaceStyle: 'glass',
      effect3d: 'parallax-float',
      specularGlare: true,
      shadowDepth: 'medium',
      shadowOrientation: 'bottom-left',
      shadowTint: 'accent',
      imageAspect: '4/3',
      separatorStyle: 'accent-bar',
      accentOrnament: 'none',
    },
  },
  {
    id: 'gallery-frame',
    name: 'Gallery Frame',
    summary: 'Inset magazine frame, dashed archival divider, color-reveal image',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'gallery-frame',
      layout: 'magazine-framed',
      borderRadius: 'pill-top',
      borderWidth: 'medium',
      surfaceStyle: 'tinted',
      effect3d: 'tilt-subtle',
      specularGlare: false,
      shadowDepth: 'soft',
      shadowOrientation: 'ambient',
      imageAspect: '3/2',
      imageHover: 'color-reveal',
      separatorStyle: 'dashed',
      accentOrnament: 'bottom-bar',
    },
  },
  {
    id: 'noir-overlay',
    name: 'Noir Overlay',
    summary: 'Full-bleed editorial image card with measured dark contrast scrim',
    config: {
      ...DEFAULT_POST_CARD_DESIGN,
      preset: 'noir-overlay',
      layout: 'overlay',
      borderRadius: 'rounded',
      borderWidth: 'none',
      surfaceStyle: 'dark-contrast',
      effect3d: 'tilt-subtle',
      specularGlare: true,
      shadowDepth: 'deep',
      shadowOrientation: 'bottom',
      imageAspect: '4/3',
      imageHover: 'zoom',
      separatorStyle: 'none',
      accentOrnament: 'corner-index',
    },
  },
];

export function normalizePostCardDesign(cfg?: Partial<PostCardDesignConfig>): PostCardDesignConfig {
  return {
    ...DEFAULT_POST_CARD_DESIGN,
    ...(cfg || {}),
  };
}

export function sortPostsByOrder(posts: PostEntry[]): PostEntry[] {
  return [...posts]
    .map((p, idx) => ({ p, idx }))
    .sort((a, b) => {
      const oa = typeof a.p.order === 'number' ? a.p.order : a.idx;
      const ob = typeof b.p.order === 'number' ? b.p.order : b.idx;
      if (oa !== ob) return oa - ob;
      return a.idx - b.idx;
    })
    .map((x) => x.p);
}

export function estimateReadingMinutes(post: PostEntry): number {
  const custom = Number(post.customFields?.reading_time_min);
  if (Number.isFinite(custom) && custom > 0) return Math.round(custom);
  const text = [
    post.excerpt,
    post.contentMarkdown,
    ...post.blocks.map((b) => b.data.text || ''),
  ].join(' ');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}

export function getCardRadiusCss(radius: PostCardBorderRadius): string {
  switch (radius) {
    case 'square':
      return '0px';
    case 'subtle':
      return '6px';
    case 'rounded':
      return '14px';
    case 'soft':
      return '22px';
    case 'pill-top':
      return '24px 24px 6px 6px';
    default:
      return '14px';
  }
}

export function getCardBorderWidthPx(width: PostCardBorderWidth): number {
  switch (width) {
    case 'none':
      return 0;
    case 'thin':
      return 1;
    case 'medium':
      return 2;
    case 'thick':
      return 3;
    default:
      return 1;
  }
}

export function getShadowOffsetVector(
  orientation: PostCardShadowOrientation,
  distance: number
): { x: number; y: number } {
  switch (orientation) {
    case 'bottom':
      return { x: 0, y: distance };
    case 'bottom-right':
      return { x: Math.round(distance * 0.75), y: distance };
    case 'bottom-left':
      return { x: -Math.round(distance * 0.75), y: distance };
    case 'top-right':
      return { x: Math.round(distance * 0.75), y: -distance };
    case 'top-left':
      return { x: -Math.round(distance * 0.75), y: -distance };
    case 'ambient':
    default:
      return { x: 0, y: 0 };
  }
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(15, 23, 42, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getCardShadowCss(
  depth: PostCardShadowDepth,
  orientation: PostCardShadowOrientation,
  tint: 'neutral' | 'accent',
  accentColor = '#2563eb',
  inkColor = '#0f172a'
): string {
  if (depth === 'none') return 'none';

  const safeAccent = sanitizeCssColor(accentColor, '#2563eb');
  const safeInk = sanitizeCssColor(inkColor, '#0f172a');
  const colorBase = tint === 'accent' ? safeAccent : safeInk;

  if (depth === 'hard-offset') {
    const vec = getShadowOffsetVector(orientation === 'ambient' ? 'bottom-right' : orientation, 8);
    const ox = vec.x === 0 ? 0 : vec.x;
    const oy = vec.y === 0 ? 8 : vec.y;
    return `${ox}px ${oy}px 0 0 ${colorBase}`;
  }

  const preset =
    depth === 'soft'
      ? { dist: 8, blur: 20, spread: -6, alpha: tint === 'accent' ? 0.22 : 0.12 }
      : depth === 'medium'
        ? { dist: 14, blur: 30, spread: -8, alpha: tint === 'accent' ? 0.28 : 0.18 }
        : { dist: 22, blur: 48, spread: -10, alpha: tint === 'accent' ? 0.34 : 0.26 };

  const vec = getShadowOffsetVector(orientation, preset.dist);
  return `${vec.x}px ${vec.y}px ${preset.blur}px ${preset.spread}px ${hexToRgba(colorBase, preset.alpha)}`;
}

export function getImageAspectCss(aspect: PostCardDesignConfig['imageAspect']): string {
  switch (aspect) {
    case '16/9':
      return '16 / 9';
    case '4/3':
      return '4 / 3';
    case '3/2':
      return '3 / 2';
    case '1/1':
      return '1 / 1';
    default:
      return '16 / 9';
  }
}

export function buildPostCardCss(theme?: ThemeConfig): string {
  const cfg = normalizePostCardDesign(theme?.postCardDesign);
  const accent = sanitizeCssColor(theme?.accentColor, '#2563eb');
  const ink = sanitizeCssColor(theme?.inkColor, '#0f172a');
  const radius = getCardRadiusCss(cfg.borderRadius);
  const bw = getCardBorderWidthPx(cfg.borderWidth);
  const borderColor =
    cfg.surfaceStyle === 'outlined' || cfg.borderWidth === 'thick'
      ? 'var(--ink)'
      : cfg.surfaceStyle === 'dark-contrast'
        ? 'rgba(255,255,255,0.14)'
        : 'color-mix(in srgb,var(--ink) 14%,transparent)';
  const shadow = getCardShadowCss(cfg.shadowDepth, cfg.shadowOrientation, cfg.shadowTint, accent, ink);
  const aspect = getImageAspectCss(cfg.imageAspect);

  const bg =
    cfg.surfaceStyle === 'dark-contrast'
      ? '#0f172a'
      : cfg.surfaceStyle === 'tinted'
        ? 'var(--surface)'
        : cfg.surfaceStyle === 'glass'
          ? 'rgba(255,255,255,0.74)'
          : 'var(--canvas)';
  const fg = cfg.surfaceStyle === 'dark-contrast' ? '#f8fafc' : 'var(--ink)';

  const tiltHover =
    cfg.effect3d === 'isometric-lift'
      ? '.vsl-post-card:hover{transform:translate3d(-3px,-6px,0) scale(1.01)}'
      : cfg.effect3d === 'parallax-float'
        ? '.vsl-post-card:hover{transform:translate3d(0,-10px,0)}'
        : cfg.effect3d === 'parallax-depth'
          ? '.vsl-post-card.vsl-3d-parallax-depth{transform-style:preserve-3d;overflow:visible}.vsl-post-card.vsl-3d-parallax-depth .vsl-card-media{transform:translateZ(26px);border-radius:calc(' +
            (radius === '0px' ? '0px' : '12px') +
            ');overflow:hidden;box-shadow:0 18px 34px -18px rgba(15,23,42,.38);transition:transform 320ms cubic-bezier(0.16,1,0.3,1)}.vsl-post-card.vsl-3d-parallax-depth .vsl-card-title{transform:translateZ(34px);transition:transform 320ms cubic-bezier(0.16,1,0.3,1)}.vsl-post-card.vsl-3d-parallax-depth .vsl-card-excerpt{transform:translateZ(18px)}.vsl-post-card.vsl-3d-parallax-depth .vsl-card-footer{transform:translateZ(28px)}.vsl-post-card.vsl-3d-parallax-depth .vsl-card-index{transform:translateZ(48px)}'
          : '';

  const imgHover =
    cfg.imageHover === 'zoom'
      ? '.vsl-post-card:hover .vsl-card-media img{transform:scale(1.07)}'
      : cfg.imageHover === 'color-reveal'
        ? '.vsl-post-card .vsl-card-media img{filter:grayscale(95%)}.vsl-post-card:hover .vsl-card-media img{filter:none}'
        : cfg.imageHover === 'pan'
          ? '.vsl-post-card .vsl-card-media img{transform:scale(1.08) translateX(-2%)}.vsl-post-card:hover .vsl-card-media img{transform:scale(1.08) translateX(2%)}'
          : '';

  const gridCols =
    cfg.layout === 'horizontal-left' || cfg.layout === 'horizontal-right'
      ? 'grid-template-columns:repeat(auto-fill,minmax(min(480px,100%),1fr))'
      : 'grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr))';

  return `
.vsl-posts-grid{display:grid;${gridCols};gap:26px;perspective:1100px}
.vsl-post-card{position:relative;display:flex;flex-direction:column;border-radius:${radius};border:${bw}px solid ${borderColor};background:${bg};color:${fg};box-shadow:${shadow};overflow:hidden;transform-style:preserve-3d;transition:transform 260ms cubic-bezier(0.16,1,0.3,1),box-shadow 260ms ease;${cfg.surfaceStyle === 'glass' ? 'backdrop-filter:blur(14px);' : ''}}
${tiltHover}
.vsl-post-card.vsl-layout-horizontal-left{flex-direction:row}
.vsl-post-card.vsl-layout-horizontal-right{flex-direction:row-reverse}
.vsl-post-card.vsl-layout-horizontal-left .vsl-card-media,.vsl-post-card.vsl-layout-horizontal-right .vsl-card-media{width:44%;min-width:180px;flex-shrink:0}
.vsl-post-card.vsl-layout-magazine-framed .vsl-card-media{padding:14px 14px 0}
.vsl-post-card.vsl-layout-magazine-framed .vsl-card-media img{border-radius:calc(${radius === '0px' ? '0px' : '10px'})}
.vsl-post-card.vsl-layout-overlay{min-height:340px;justify-content:flex-end}
.vsl-post-card.vsl-layout-overlay .vsl-card-media{position:absolute;inset:0;z-index:0}
.vsl-post-card.vsl-layout-overlay .vsl-card-media img{height:100%;aspect-ratio:auto}
.vsl-post-card.vsl-layout-overlay .vsl-card-media::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(9,13,20,.92) 0%,rgba(9,13,20,.48) 55%,rgba(9,13,20,.14) 100%)}
.vsl-post-card.vsl-layout-overlay .vsl-card-body{position:relative;z-index:2;color:#f8fafc}
.vsl-card-media{position:relative;overflow:hidden;display:block}
.vsl-card-media img{width:100%;aspect-ratio:${aspect};object-fit:cover;display:block;transition:transform 420ms cubic-bezier(0.16,1,0.3,1),filter 420ms ease}
${imgHover}
.vsl-card-glare{position:absolute;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity 240ms ease;border-radius:inherit;background:radial-gradient(circle at var(--mx,50%) var(--my,50%),rgba(255,255,255,.26),transparent 62%)}
.vsl-post-card:hover .vsl-card-glare{opacity:1}
.vsl-card-ornament-top{height:4px;width:100%;background:var(--accent)}
.vsl-card-ornament-bottom{height:4px;width:100%;background:var(--accent);margin-top:auto}
.vsl-card-index{position:absolute;top:12px;left:12px;z-index:5;background:rgba(15,23,42,.82);color:#fff;font-family:monospace;font-size:.72rem;font-weight:700;padding:3px 8px;border-radius:4px}
.vsl-card-sep{width:100%;display:block;flex-shrink:0}
.vsl-card-sep-hairline{height:1px;background:rgba(15,23,42,.12)}
.vsl-card-sep-accent-bar{height:3px;background:var(--accent)}
.vsl-card-sep-dashed{height:0;border-top:2px dashed rgba(15,23,42,.2)}
.vsl-card-sep-double-rule{height:6px;border-top:1px solid currentColor;border-bottom:2px solid currentColor;opacity:.22}
.vsl-card-sep-gradient-fade{height:3px;background:linear-gradient(90deg,var(--accent),transparent)}
.vsl-card-sep-notched-wave{height:10px;background:radial-gradient(circle at 8px 0,transparent 5px,var(--accent) 5.5px,transparent 6.5px) repeat-x;background-size:16px 10px;opacity:.65}
.vsl-card-body{padding:20px;display:flex;flex-direction:column;gap:10px;flex:1;transform-style:preserve-3d}
.vsl-card-title{margin:0;font-size:1.15rem;line-height:1.3}
.vsl-card-title a{color:inherit;text-decoration:none}
.vsl-card-title a:hover{color:var(--accent)}
.vsl-card-excerpt{margin:0;font-size:.9rem;opacity:.82;display:-webkit-box;-webkit-line-clamp:${cfg.excerptLines};-webkit-box-orient:vertical;overflow:hidden}
.vsl-card-full-content{margin:4px 0 0;font-size:.9rem;line-height:1.68;opacity:.92}
.vsl-card-full-content>*:first-child{margin-top:0}
.vsl-card-full-content>*:last-child{margin-bottom:0}
.vsl-card-full-content img,.vsl-card-full-content video{max-width:100%;height:auto;border-radius:8px}
.vsl-card-full-content h1,.vsl-card-full-content h2,.vsl-card-full-content h3,.vsl-card-full-content h4{font-size:1rem;margin:.85em 0 .35em}
.vsl-card-full-content blockquote{margin:.75em 0;padding-left:12px;border-left:3px solid var(--accent);opacity:.88}
.vsl-card-full-content pre{overflow:auto;padding:10px;border-radius:6px;background:rgba(15,23,42,.08);font-size:.82rem}
.vsl-card-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.vsl-tag-chip{display:inline-flex;align-items:center;padding:3px 9px;border-radius:4px;border:1px solid color-mix(in srgb,var(--ink,#0f172a) 18%,transparent);background:color-mix(in srgb,var(--surface,#f8fafc) 82%,transparent);color:inherit;text-decoration:none;font-family:var(--font-mono,monospace);font-size:.73rem;font-weight:600;letter-spacing:.01em;transition:border-color 150ms ease,color 150ms ease,background 150ms ease}
.vsl-tag-chip:hover{border-color:var(--accent,#2563eb);color:var(--accent,#2563eb)}
.vsl-post-card.vsl-layout-overlay .vsl-tag-chip{background:rgba(15,23,42,.62);border-color:rgba(255,255,255,.28);color:#f8fafc}
.vsl-card-footer{margin-top:auto;padding-top:10px;border-top:1px solid rgba(15,23,42,.08);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.vsl-card-actions{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.vsl-card-stars{display:inline-flex;align-items:center;gap:2px}
.vsl-star-btn{background:none;border:none;padding:2px;cursor:pointer;color:rgba(148,163,184,.55);font-size:1rem;line-height:1;transition:transform 120ms ease,color 120ms ease}
.vsl-star-btn.active,.vsl-star-btn:hover{color:#f59e0b;transform:scale(1.12)}
.vsl-star-score{font-family:monospace;font-size:.76rem;opacity:.75;margin-left:4px}
.vsl-heart-btn{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;border:1px solid rgba(148,163,184,.35);background:transparent;color:inherit;font:inherit;font-size:.76rem;font-weight:600;cursor:pointer;transition:transform 140ms ease,border-color 150ms ease,color 150ms ease,background 150ms ease}
.vsl-heart-btn:hover{border-color:#e11d48;color:#e11d48;transform:scale(1.04)}
.vsl-heart-btn.liked{border-color:#e11d48;background:rgba(225,29,72,.12);color:#e11d48}
.vsl-heart-btn svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2}
.vsl-heart-btn.liked svg{fill:#e11d48;stroke:#e11d48}
.vsl-copy-link-btn{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:6px;border:1px solid rgba(148,163,184,.35);background:transparent;color:inherit;font:inherit;font-size:.76rem;font-weight:500;cursor:pointer;transition:background 150ms ease,border-color 150ms ease}
.vsl-copy-link-btn:hover{border-color:var(--accent);color:var(--accent)}
.vsl-copy-link-btn.copied{border-color:#16a34a;color:#16a34a}
@media(max-width:680px){.vsl-post-card.vsl-layout-horizontal-left,.vsl-post-card.vsl-layout-horizontal-right{flex-direction:column}.vsl-post-card.vsl-layout-horizontal-left .vsl-card-media,.vsl-post-card.vsl-layout-horizontal-right .vsl-card-media{width:100%}}
@media(prefers-reduced-motion:reduce){.vsl-post-card,.vsl-card-media img{transition:none!important;transform:none!important}}`.trim();
}

export function sanitizeVoterId(raw: string): string {
  const cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9._:-]/g, '').slice(0, 80);
  return cleaned.length >= 4 ? cleaned : '';
}

export function applyUniqueStarVote(
  post: Pick<PostEntry, 'ratingAvg' | 'ratingCount' | 'starVotes'>,
  voterId: string,
  rating: number
): {
  starVotes: Record<string, number>;
  ratingAvg: number;
  ratingCount: number;
  userVote: number;
  updatedExisting: boolean;
} {
  const cleanVoter = sanitizeVoterId(voterId);
  if (!cleanVoter) {
    throw new Error('Invalid voter identifier.');
  }
  const clamped = Math.max(1, Math.min(5, Math.round(Number(rating) || 0)));
  const existingVotes: Record<string, number> = { ...(post.starVotes || {}) };
  const updatedExisting = Object.prototype.hasOwnProperty.call(existingVotes, cleanVoter);

  // Preserve historical seed average before voter-keyed votes existed
  const recordedCount = Object.keys(existingVotes).length;
  const baseCount = Math.max(0, (post.ratingCount || 0) - recordedCount);
  const baseSum =
    baseCount > 0 && typeof post.ratingAvg === 'number'
      ? post.ratingAvg * (post.ratingCount || 0) -
        Object.values(existingVotes).reduce((sum, v) => sum + v, 0)
      : 0;

  if (!updatedExisting && Object.keys(existingVotes).length >= MAX_VOTERS_PER_POST) {
    throw new Error('Voting capacity reached for this post.');
  }

  existingVotes[cleanVoter] = clamped;

  const newRecordedSum = Object.values(existingVotes).reduce((sum, v) => sum + v, 0);
  const totalCount = baseCount + Object.keys(existingVotes).length;
  const totalSum = Math.max(0, baseSum) + newRecordedSum;
  const ratingAvg = totalCount > 0 ? Math.round((totalSum / totalCount) * 10) / 10 : clamped;

  return {
    starVotes: existingVotes,
    ratingAvg,
    ratingCount: totalCount,
    userVote: clamped,
    updatedExisting,
  };
}

export function toggleUniqueHeartLike(
  post: Pick<PostEntry, 'likesCount' | 'likeVoters'>,
  voterId: string
): {
  likeVoters: string[];
  likesCount: number;
  liked: boolean;
} {
  const cleanVoter = sanitizeVoterId(voterId);
  if (!cleanVoter) {
    throw new Error('Invalid voter identifier.');
  }
  const existingVoters = Array.isArray(post.likeVoters) ? [...new Set(post.likeVoters)] : [];
  const baseCount = Math.max(0, (post.likesCount || 0) - existingVoters.length);
  const alreadyLiked = existingVoters.includes(cleanVoter);

  if (!alreadyLiked && existingVoters.length >= MAX_VOTERS_PER_POST) {
    throw new Error('Like capacity reached for this post.');
  }

  const nextVoters = alreadyLiked
    ? existingVoters.filter((v) => v !== cleanVoter)
    : [...existingVoters, cleanVoter];

  return {
    likeVoters: nextVoters,
    likesCount: baseCount + nextVoters.length,
    liked: !alreadyLiked,
  };
}
