import React, { useEffect, useState } from 'react';
import { Anchor, Check, Heart, Lock, Star } from 'lucide-react';
import type { AuthorItem, MediaItem, PostCardDesignConfig, PostEntry, ThemeConfig } from '../types/cms';
import { buildImageFilterCss } from '../utils/effects';
import {
  applyUniqueStarVote,
  estimateReadingMinutes,
  getCardBorderWidthPx,
  getCardRadiusCss,
  getCardShadowCss,
  getImageAspectCss,
  normalizePostCardDesign,
  toggleUniqueHeartLike,
} from '../utils/postCardDesign';

function getOrCreateVoterId(): string {
  try {
    const key = 'verselio_voter_id';
    const existing = window.localStorage.getItem(key);
    if (existing && existing.length >= 6) return existing;
    const generated = `vsl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(key, generated);
    return generated;
  } catch {
    return 'vsl-session-voter';
  }
}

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
  const [voterId] = useState<string>(() => getOrCreateVoterId());
  const [userVote, setUserVote] = useState<number | null>(
    () => post.starVotes?.[voterId] ?? null
  );
  const [ratingAvg, setRatingAvg] = useState<number>(() => post.ratingAvg ?? 4.7);
  const [ratingCount, setRatingCount] = useState<number>(() => post.ratingCount ?? 12);
  const [userLiked, setUserLiked] = useState<boolean>(() =>
    Boolean(post.likeVoters?.includes(voterId))
  );
  const [likesCount, setLikesCount] = useState<number>(() => post.likesCount ?? 0);
  const [hoverStar, setHoverStar] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setUserVote(post.starVotes?.[voterId] ?? null);
    setRatingAvg(post.ratingAvg ?? 4.7);
    setRatingCount(post.ratingCount ?? 12);
    setUserLiked(Boolean(post.likeVoters?.includes(voterId)));
    setLikesCount(post.likesCount ?? 0);
  }, [post.id, post.ratingAvg, post.ratingCount, post.likesCount, post.starVotes, post.likeVoters, voterId]);

  const handleStarVote = async (star: number) => {
    const simulated = applyUniqueStarVote(
      { ratingAvg, ratingCount, starVotes: userVote ? { [voterId]: userVote } : post.starVotes },
      voterId,
      star
    );
    setUserVote(star);
    setRatingAvg(simulated.ratingAvg);
    setRatingCount(simulated.ratingCount);
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(post.id)}/vote`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voterId, rating: star }),
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.ratingAvg === 'number') setRatingAvg(data.ratingAvg);
        if (typeof data.ratingCount === 'number') setRatingCount(data.ratingCount);
      }
    } catch {
      // keep optimistic unique vote locally
    }
  };

  const handleHeartLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const simulated = toggleUniqueHeartLike(
      { likesCount, likeVoters: userLiked ? [voterId] : [] },
      voterId
    );
    setUserLiked(simulated.liked);
    setLikesCount(simulated.likesCount);
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(post.id)}/like`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voterId }),
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.likesCount === 'number') setLikesCount(data.likesCount);
        if (typeof data.liked === 'boolean') setUserLiked(data.liked);
      }
    } catch {
      // keep optimistic unique like locally
    }
  };

  const displayCount = ratingCount;
  const displayAvg = ratingAvg;
  const isParallaxDepth = cfg.effect3d === 'parallax-depth';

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

    if (
      cfg.effect3d === 'tilt-subtle' ||
      cfg.effect3d === 'tilt-deep' ||
      cfg.effect3d === 'parallax-depth'
    ) {
      const maxAngle = cfg.effect3d === 'tilt-deep' || cfg.effect3d === 'parallax-depth' ? 12 : 5;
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
    if (
      cfg.effect3d === 'tilt-subtle' ||
      cfg.effect3d === 'tilt-deep' ||
      cfg.effect3d === 'parallax-depth'
    ) {
      transform = `perspective(950px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(${cfg.effect3d === 'parallax-depth' ? '10px' : '4px'})`;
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
        transformStyle: isParallaxDepth ? 'preserve-3d' : undefined,
        backdropFilter: cfg.surfaceStyle === 'glass' ? 'blur(14px)' : undefined,
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 220ms ease',
      }}
      className={`relative ${isParallaxDepth ? 'overflow-visible' : 'overflow-hidden'} flex ${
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
        <span
          className="absolute top-3 left-3 z-10 px-2 py-0.5 rounded font-mono text-[11px] font-bold tabular-nums bg-slate-900/85 text-white"
          style={isParallaxDepth && tilt.hovered ? { transform: 'translateZ(42px)' } : undefined}
        >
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
          style={
            isParallaxDepth && tilt.hovered
              ? {
                  transform: 'translateZ(26px)',
                  transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
                }
              : undefined
          }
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
              borderRadius: isFramed || isParallaxDepth ? (cfg.borderRadius !== 'square' ? '10px' : undefined) : undefined,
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

        <h3
          className="font-display text-base font-bold leading-snug tracking-tight"
          style={
            isParallaxDepth && tilt.hovered
              ? { transform: 'translateZ(32px)', transition: 'transform 260ms ease' }
              : undefined
          }
        >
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

        {cfg.showFullContent ? (
          <div className="text-xs leading-relaxed opacity-90 space-y-2 border-t border-slate-200/40 dark:border-slate-700/40 pt-2">
            {post.editorMode === 'blocks' && post.blocks.length > 0 ? (
              post.blocks.map((block) => {
                const d = block.data;
                if (block.type === 'heading') {
                  return (
                    <h4 key={block.id} className="font-semibold text-[13px] pt-1">
                      {d.text}
                    </h4>
                  );
                }
                if (block.type === 'paragraph') {
                  return <p key={block.id}>{d.text}</p>;
                }
                if (block.type === 'quote') {
                  return (
                    <blockquote
                      key={block.id}
                      className="pl-2.5 border-l-2 italic opacity-85"
                      style={{ borderColor: accent }}
                    >
                      <p>{d.text}</p>
                      {d.author && <footer className="text-[11px] opacity-75">— {d.author}</footer>}
                    </blockquote>
                  );
                }
                if (block.type === 'callout') {
                  return (
                    <div
                      key={block.id}
                      className="p-2 rounded-md border text-[11px]"
                      style={{ borderColor: accent }}
                    >
                      {d.text}
                    </div>
                  );
                }
                if (block.type === 'code') {
                  return (
                    <pre
                      key={block.id}
                      className="p-2 rounded bg-slate-900/10 dark:bg-white/10 font-mono text-[11px] overflow-x-auto"
                    >
                      <code>{d.text}</code>
                    </pre>
                  );
                }
                if (block.type === 'image' && d.url) {
                  return (
                    <figure key={block.id} className="space-y-1">
                      <img
                        src={d.url}
                        alt={d.alt || ''}
                        referrerPolicy="no-referrer"
                        className="w-full rounded-md object-cover max-h-48"
                      />
                      {d.caption && <figcaption className="text-[10px] opacity-70">{d.caption}</figcaption>}
                    </figure>
                  );
                }
                if (block.type === 'array_list' && Array.isArray(d.items)) {
                  return (
                    <dl key={block.id} className="space-y-1 text-[11px]">
                      {d.items.map((it, idx) => (
                        <div key={idx} className="flex gap-1.5">
                          <dt className="font-semibold">{it.label}:</dt>
                          <dd className="opacity-85">{it.value}</dd>
                        </div>
                      ))}
                    </dl>
                  );
                }
                return null;
              })
            ) : (
              (post.contentMarkdown || post.excerpt || '')
                .split(/\n{2,}/)
                .map((para) => para.trim())
                .filter(Boolean)
                .map((para, idx) =>
                  para.startsWith('#') ? (
                    <h4 key={idx} className="font-semibold text-[13px] pt-1">
                      {para.replace(/^#+\s*/, '')}
                    </h4>
                  ) : (
                    <p key={idx}>{para.replace(/<[^>]+>/g, '')}</p>
                  )
                )
            )}
          </div>
        ) : (
          <p className={`text-xs leading-relaxed opacity-80 ${clampClass}`}>
            {post.excerpt || 'Crafted in Verselio flat-file storage with pure HTML5 output.'}
          </p>
        )}

        {cfg.showTags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1" aria-label="Post tags">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center px-2 py-0.5 rounded font-mono text-[10.5px] font-semibold border"
                style={{
                  borderColor:
                    isOverlay || cfg.surfaceStyle === 'dark-contrast'
                      ? 'rgba(255,255,255,0.28)'
                      : 'rgba(15,23,42,0.18)',
                  backgroundColor:
                    isOverlay || cfg.surfaceStyle === 'dark-contrast'
                      ? 'rgba(15,23,42,0.55)'
                      : 'rgba(148,163,184,0.1)',
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Interactive Footer: Star Voting + Optional Heart Like + Anchor Copy Link */}
        <div
          className="mt-auto pt-3 flex items-center justify-between gap-2 flex-wrap"
          style={{
            borderTop: `1px solid ${isOverlay || cfg.surfaceStyle === 'dark-contrast' ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.09)'}`,
            transform: isParallaxDepth && tilt.hovered ? 'translateZ(24px)' : undefined,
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
                        void handleStarVote(star);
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

            {cfg.showHeartLike && (
              <button
                type="button"
                onClick={handleHeartLike}
                aria-pressed={userLiked}
                aria-label={userLiked ? `Unlike ${post.title}` : `Like ${post.title}`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                  userLiked
                    ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : 'border-slate-300/60 dark:border-slate-700 opacity-80 hover:border-rose-400 hover:text-rose-500'
                }`}
              >
                <Heart className={`w-3 h-3 ${userLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                <span className="font-mono tabular-nums">{likesCount}</span>
              </button>
            )}

            {!cfg.showStarVoting && !cfg.showHeartLike && (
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
