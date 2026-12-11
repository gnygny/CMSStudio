import React, { useState } from 'react';
import { Anchor, Check, Lock, Star } from 'lucide-react';
import type { AuthorItem, MediaItem, PostCardDesignConfig, PostEntry, ThemeConfig } from '../types/cms';
import { buildImageFilterCss } from '../utils/effects';
import {
  estimateReadingMinutes,
  getCardBorderWidthPx,
  getCardRadiusCss,
  getCardShadowCss,
  getImageAspectCss,
  normalizePostCardDesign,
} from '../utils/postCardDesign';

interface PostCardPreviewProps {
  post: PostEntry;
  index: number;
  design?: Partial<PostCardDesignConfig>;
  theme?: ThemeConfig;
  author?: AuthorItem;
  siteUrl?: string;
  mediaByUrl?: Map<string, MediaItem>;
  onOpen?: (post: PostEntry) => void;
}

export const PostCardPreview: React.FC<PostCardPreviewProps> = ({
  post,
  index,
  design,
  theme,
  author,
  siteUrl = 'https://verselio.studio',
  mediaByUrl,
  onOpen,
}) => {
  const cfg = normalizePostCardDesign(design);
  const accent = theme?.accentColor || '#2563eb';
  const ink = theme?.inkColor || '#0f172a';
  const canvas = theme?.canvasColor || '#ffffff';
  const surface = theme?.surfaceColor || '#f8fafc';

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, hovered: false });
  const [userVote, setUserVote] = useState<number | null>(null);
  const [hoverStar, setHoverStar] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  const baseCount = post.ratingCount ?? 12;
  const baseAvg = post.ratingAvg ?? 4.7;
  const displayCount = userVote ? baseCount + 1 : baseCount;
  const displayAvg = userVote
    ? (baseAvg * baseCount + userVote) / displayCount
    : baseAvg;

  const isHorizontal = cfg.layout === 'horizontal-left' || cfg.layout === 'horizontal-right';
  const isOverlay = cfg.layout === 'overlay';
  const isFramed = cfg.layout === 'magazine-framed';

  const radius = getCardRadiusCss(cfg.borderRadius);
  const borderWidth = getCardBorderWidthPx(cfg.borderWidth);
  const shadow = getCardShadowCss(cfg.shadowDepth, cfg.shadowOrientation, cfg.shadowTint, accent, ink);

  const cardBg =
    cfg.surfaceStyle === 'dark-contrast'
      ? '#0f172a'
      : cfg.surfaceStyle === 'tinted'
        ? surface
        : cfg.surfaceStyle === 'glass'
          ? 'rgba(255, 255, 255, 0.76)'
          : canvas;
  const cardColor = isOverlay || cfg.surfaceStyle === 'dark-contrast' ? '#f8fafc' : ink;
  const borderColor =
    cfg.surfaceStyle === 'outlined' || cfg.borderWidth === 'thick'
      ? ink
      : cfg.surfaceStyle === 'dark-contrast'
        ? 'rgba(255,255,255,0.16)'
        : 'rgba(15,23,42,0.14)';

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    const mx = Math.round(px * 100);
    const my = Math.round(py * 100);

    if (cfg.effect3d === 'tilt-subtle' || cfg.effect3d === 'tilt-deep') {
      const maxAngle = cfg.effect3d === 'tilt-deep' ? 11 : 5;
      const ry = (px - 0.5) * maxAngle * 2;
      const rx = (0.5 - py) * maxAngle * 2;
      setTilt({ rx, ry, mx, my, hovered: true });
    } else {
      setTilt((prev) => ({ ...prev, mx, my, hovered: true }));
    }
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, hovered: false });
  };

  let transform = 'none';
  if (tilt.hovered) {
    if (cfg.effect3d === 'tilt-subtle' || cfg.effect3d === 'tilt-deep') {
      transform = `perspective(950px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(4px)`;
    } else if (cfg.effect3d === 'isometric-lift') {
      transform = 'translate3d(-3px, -6px, 0) scale(1.01)';
    } else if (cfg.effect3d === 'parallax-float') {
      transform = 'translate3d(0, -8px, 0)';
    }
  }

  const handleCopyLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const canonical = `${siteUrl.replace(/\/$/, '')}/posts/${post.slug}.html`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(canonical);
      } else {
        const ta = document.createElement('textarea');
        ta.value = canonical;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const heroFilter = post.heroImage
    ? buildImageFilterCss(mediaByUrl?.get(post.heroImage)?.effects)
    : 'none';

  const imgTransform =
    tilt.hovered && cfg.imageHover === 'zoom'
      ? 'scale(1.06)'
      : cfg.imageHover === 'pan'
        ? tilt.hovered
          ? 'scale(1.08) translateX(2%)'
          : 'scale(1.08) translateX(-2%)'
        : 'none';

  const imgFilter =
    cfg.imageHover === 'color-reveal' && !tilt.hovered
      ? heroFilter !== 'none'
        ? `${heroFilter} grayscale(95%)`
        : 'grayscale(95%)'
      : heroFilter !== 'none'
        ? heroFilter
        : 'none';

  const renderSeparator = () => {
    if (cfg.separatorStyle === 'none' || isOverlay || isHorizontal || !post.heroImage) return null;
    if (cfg.separatorStyle === 'hairline') {
      return <div className="w-full h-px shrink-0" style={{ background: 'rgba(148,163,184,0.35)' }} />;
    }
    if (cfg.separatorStyle === 'accent-bar') {
      return <div className="w-full h-[3px] shrink-0" style={{ background: accent }} />;
    }
    if (cfg.separatorStyle === 'dashed') {
      return (
        <div
          className="w-full shrink-0"
          style={{ borderTop: `2px dashed ${cfg.surfaceStyle === 'dark-contrast' ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.22)'}` }}
        />
      );
    }
    if (cfg.separatorStyle === 'double-rule') {
      return (
        <div
          className="w-full h-1.5 shrink-0"
          style={{
            borderTop: `1px solid ${cardColor}`,
            borderBottom: `2px solid ${cardColor}`,
            opacity: 0.25,
          }}
        />
      );
    }
    if (cfg.separatorStyle === 'gradient-fade') {
      return (
        <div
          className="w-full h-[3px] shrink-0"
          style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }}
        />
      );
    }
    if (cfg.separatorStyle === 'notched-wave') {
      return (
        <div
          className="w-full h-2.5 shrink-0"
          style={{
            background: `radial-gradient(circle at 8px 0, transparent 5px, ${accent} 5.5px, transparent 6.5px) repeat-x`,
            backgroundSize: '16px 10px',
            opacity: 0.7,
          }}
        />
      );
    }
    return null;
  };

  const metaItems: string[] = [];
  if (cfg.showDate) metaItems.push(post.monthFolder);
  if (cfg.showAuthor) metaItems.push(author?.name || 'Editorial');
  if (cfg.showReadingTime) metaItems.push(`${estimateReadingMinutes(post)} min read`);
  if (cfg.showTags && post.tags.length > 0) metaItems.push(post.tags.slice(0, 2).join(', '));

  const clampClass =
    cfg.excerptLines === 2
      ? 'line-clamp-2'
      : cfg.excerptLines === 4
        ? 'line-clamp-4'
        : 'line-clamp-3';

  return (
    <article
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        borderRadius: radius,
        borderWidth: `${borderWidth}px`,
        borderStyle: 'solid',
        borderColor,
        backgroundColor: cardBg,
        color: cardColor,
        boxShadow: shadow,
        transform,
        backdropFilter: cfg.surfaceStyle === 'glass' ? 'blur(14px)' : undefined,
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 220ms ease',
      }}
      className={`relative overflow-hidden flex ${
        cfg.layout === 'horizontal-left'
          ? 'flex-col sm:flex-row'
          : cfg.layout === 'horizontal-right'
            ? 'flex-col sm:flex-row-reverse'
            : 'flex-col'
      } ${isOverlay ? 'min-h-[320px] justify-end' : ''}`}
    >
      {/* Top Accent Bar */}
      {cfg.accentOrnament === 'top-bar' && !isOverlay && (
        <div className="h-1 w-full shrink-0" style={{ backgroundColor: accent }} />
      )}

      {/* Corner Index Number */}
      {cfg.accentOrnament === 'corner-index' && (
        <span className="absolute top-3 left-3 z-10 px-2 py-0.5 rounded font-mono text-[11px] font-bold tabular-nums bg-slate-900/85 text-white">
          {String(index + 1).padStart(2, '0')}
        </span>
      )}

      {/* Specular 3D Glare Sheen */}
      {cfg.specularGlare && cfg.effect3d !== 'none' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          style={{
            opacity: tilt.hovered ? 1 : 0,
            background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(255,255,255,0.24), transparent 60%)`,
          }}
        />
      )}

      {/* Featured Image Slot */}
      {post.heroImage ? (
        <div
          className={`relative overflow-hidden shrink-0 ${
            isOverlay
              ? 'absolute inset-0 z-0'
              : isHorizontal
                ? 'w-full sm:w-[44%] min-h-[180px]'
                : isFramed
                  ? 'p-3.5 pb-0'
                  : 'w-full'
          }`}
        >
          <div
            className="w-full h-full overflow-hidden"
            style={{
              borderRadius: isFramed && cfg.borderRadius !== 'square' ? '10px' : undefined,
            }}
          >
            <img
              src={post.heroImage}
              alt={post.title}
              referrerPolicy="no-referrer"
              style={{
                aspectRatio: isOverlay || isHorizontal ? undefined : getImageAspectCss(cfg.imageAspect),
                transform: imgTransform,
                filter: imgFilter,
                transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1), filter 360ms ease',
              }}
              className={`w-full object-cover block ${isOverlay || isHorizontal ? 'h-full' : ''}`}
            />
          </div>
          {isOverlay && (
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(to top, rgba(9,13,20,0.92) 0%, rgba(9,13,20,0.48) 55%, rgba(9,13,20,0.12) 100%)',
              }}
            />
          )}
        </div>
      ) : null}

      {/* Picture-to-Text Separator */}
      {renderSeparator()}

      {/* Card Body */}
      <div className={`p-5 flex flex-col gap-2.5 flex-1 min-w-0 ${isOverlay ? 'relative z-10' : ''}`}>
        {metaItems.length > 0 && (
          <div className="text-[11px] opacity-75 flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
            {metaItems.map((m, i) => (
              <React.Fragment key={`${m}-${i}`}>
                {i > 0 && <span aria-hidden="true">·</span>}
                <span className="truncate">{m}</span>
              </React.Fragment>
            ))}
            {post.paywall.enabled && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5 font-medium" style={{ color: accent }}>
                  <Lock className="w-3 h-3" /> ${post.paywall.price}
                </span>
              </>
            )}
          </div>
        )}

        <h3 className="font-display text-base font-bold leading-snug tracking-tight">
          {onOpen ? (
            <button
              type="button"
              onClick={() => onOpen(post)}
              className="text-left hover:underline cursor-pointer"
            >
              {post.title || 'Untitled publication'}
            </button>
          ) : (
            <span>{post.title || 'Untitled publication'}</span>
          )}
        </h3>

        <p className={`text-xs leading-relaxed opacity-80 ${clampClass}`}>
          {post.excerpt || 'Crafted in Verselio flat-file storage with pure HTML5 output.'}
        </p>

        {/* Interactive Footer: Star Voting + Anchor Copy Link + Read link */}
        <div
          className="mt-auto pt-3 flex items-center justify-between gap-2 flex-wrap"
          style={{
            borderTop: `1px solid ${isOverlay || cfg.surfaceStyle === 'dark-contrast' ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.09)'}`,
          }}
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            {cfg.showStarVoting && (
              <div className="inline-flex items-center gap-0.5" aria-label={`Rate ${post.title}`}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = (hoverStar || userVote || Math.round(displayAvg)) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Vote ${star} star${star > 1 ? 's' : ''}`}
                      onMouseEnter={() => setHoverStar(star)}
                      onMouseLeave={() => setHoverStar(0)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setUserVote(star);
                      }}
                      className="p-0.5 transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          filled ? 'fill-amber-400 text-amber-400' : 'text-slate-400/60'
                        }`}
                      />
                    </button>
                  );
                })}
                <span className="ml-1 font-mono text-[11px] tabular-nums opacity-75">
                  {displayAvg.toFixed(1)} ({displayCount})
                </span>
              </div>
            )}

            {!cfg.showStarVoting && (
              <span className="text-xs font-semibold" style={{ color: isOverlay ? '#93c5fd' : accent }}>
                Read article →
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {cfg.showCopyLink && (
              <button
                type="button"
                onClick={handleCopyLink}
                aria-label={`Copy link to ${post.title}`}
                title="Copy direct post link"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer"
                style={{
                  borderColor: copied
                    ? '#16a34a'
                    : isOverlay || cfg.surfaceStyle === 'dark-contrast'
                      ? 'rgba(255,255,255,0.25)'
                      : 'rgba(15,23,42,0.18)',
                  color: copied ? '#16a34a' : 'inherit',
                }}
              >
                {copied ? <Check className="w-3 h-3" /> : <Anchor className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Link'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Accent Bar */}
      {cfg.accentOrnament === 'bottom-bar' && !isOverlay && (
        <div className="h-1 w-full shrink-0" style={{ backgroundColor: accent }} />
      )}
    </article>
  );
};
