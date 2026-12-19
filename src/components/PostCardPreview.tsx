import React, { useEffect, useRef, useState } from 'react';
import { Anchor, Check, Heart, Lock, Repeat2, Star } from 'lucide-react';
import type { AuthorItem, MediaItem, PostCardDesignConfig, PostEntry, ThemeConfig } from '../types/cms';
import { buildImageFilterCss } from '../utils/effects';
import {
  applyUniqueStarVote,
  buildVideoOverlayBackgroundCss,
  estimateReadingMinutes,
  getCardBorderWidthPx,
  getCardPaddingPx,
  getCardRadiusCss,
  getCardShadowCss,
  getImageAspectCss,
  getImageShapeStyle,
  getTitleFontStyle,
  getVideoCardFontStack,
  hexToRgba,
  isFlipFlopAnimation,
  normalizePostCardDesign,
  normalizeVideoBackgroundConfig,
  resolveCardColors,
  toggleUniqueHeartLike,
} from '../utils/postCardDesign';
import { ImgAutoParallaxPreview } from './ImgAutoParallaxPreview';
import { normalizeImgAutoParallaxConfig } from '../utils/imgAutoParallax';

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
  compactPreview?: boolean;
  forceFlipped?: boolean;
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
  compactPreview = false,
  forceFlipped = false,
}) => {
  const cfg = normalizePostCardDesign(design);
  const colors = resolveCardColors(cfg, theme);
  const accent = colors.accent;
  const ink = theme?.inkColor || '#0f172a';
  const isDarkSurface = colors.isDarkSurface;

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, hovered: false });
  const [clickedFlipped, setClickedFlipped] = useState(false);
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

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoBg = cfg.videoBackground?.enabled
    ? normalizeVideoBackgroundConfig(cfg.videoBackground)
    : null;

  useEffect(() => {
    setUserVote(post.starVotes?.[voterId] ?? null);
    setRatingAvg(post.ratingAvg ?? 4.7);
    setRatingCount(post.ratingCount ?? 12);
    setUserLiked(Boolean(post.likeVoters?.includes(voterId)));
    setLikesCount(post.likesCount ?? 0);
  }, [post.id, post.ratingAvg, post.ratingCount, post.likesCount, post.starVotes, post.likeVoters, voterId]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoBg?.enabled || !videoBg.videoUrl) return;
    el.muted = true;
    el.loop = true;
    try {
      el.playbackRate = videoBg.playbackRate;
    } catch {
      // ignore unsupported playbackRate in headless engines
    }
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // autoplay may be deferred until media loads
      });
    }
  }, [videoBg?.enabled, videoBg?.videoUrl, videoBg?.playbackRate]);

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

  const isFlipCard = isFlipFlopAnimation(cfg.animation);
  const isParallaxDepth = cfg.effect3d === 'parallax-depth' && !isFlipCard;
  const isDiagonal = cfg.layout === 'diagonal-split' || cfg.layout === 'diagonal-dark';
  const isDiagonalReverse =
    isDiagonal &&
    (cfg.imageShape === 'diagonal-right' ? index % 2 === 0 : index % 2 === 1);
  const isHorizontal =
    cfg.layout === 'horizontal-left' ||
    cfg.layout === 'horizontal-right' ||
    isDiagonal;
  const isOverlay = cfg.layout === 'overlay' || cfg.layout === 'numbered-cover';
  const isNumberedCover = cfg.layout === 'numbered-cover';
  const isKnockout = cfg.layout === 'inset-knockout';
  const isMaterialAvatar = cfg.layout === 'material-avatar';
  const isTeaserThumb = cfg.layout === 'teaser-thumb';
  const isColorPanel = cfg.layout === 'color-panel';
  const isMirrorReflect = cfg.layout === 'mirror-reflect';
  const isCircularShowcase = cfg.layout === 'circular-showcase';
  const isPolaroid = cfg.layout === 'polaroid-print';
  const isFramed = cfg.layout === 'magazine-framed';

  const radius = getCardRadiusCss(cfg.borderRadius);
  const borderWidth = getCardBorderWidthPx(cfg.borderWidth);
  const shadow = getCardShadowCss(cfg.shadowDepth, cfg.shadowOrientation, cfg.shadowTint, accent, ink);
  const shapeInfo = getImageShapeStyle(cfg.imageShape);
  const titleFont = getTitleFontStyle(cfg.titleStyle);
  const padPx = compactPreview
    ? Math.max(11, Math.round(getCardPaddingPx(cfg.paddingScale) * 0.65))
    : getCardPaddingPx(cfg.paddingScale);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    const mx = Math.round(px * 100);
    const my = Math.round(py * 100);

    if (
      !isFlipCard &&
      (cfg.effect3d === 'tilt-subtle' ||
        cfg.effect3d === 'tilt-deep' ||
        cfg.effect3d === 'parallax-depth')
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

  let hoverTransform = 'none';
  if (tilt.hovered && !isFlipCard) {
    if (
      cfg.effect3d === 'tilt-subtle' ||
      cfg.effect3d === 'tilt-deep' ||
      cfg.effect3d === 'parallax-depth'
    ) {
      hoverTransform = `perspective(950px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(${cfg.effect3d === 'parallax-depth' ? '10px' : '4px'})`;
    } else if (cfg.effect3d === 'isometric-lift') {
      hoverTransform = 'translate3d(-3px, -6px, 0) scale(1.01)';
    } else if (cfg.effect3d === 'parallax-float' || cfg.animation === 'lift-hover') {
      hoverTransform = 'translate3d(0, -8px, 0)';
    } else if (cfg.animation === 'mirror-rise') {
      hoverTransform = 'translate3d(0, -11px, 0) scale(1.015)';
    } else if (cfg.animation === 'bounce-pop') {
      hoverTransform = 'translate3d(0, -5px, 0) scale(1.028)';
    } else if (cfg.animation === 'swing-tilt') {
      hoverTransform = 'rotate(-1.5deg) translate3d(0, -5px, 0)';
    } else if (cfg.animation === 'zoom-card') {
      hoverTransform = 'scale(1.028)';
    } else if (cfg.animation === 'float-bob') {
      hoverTransform = 'translate3d(0, -7px, 0)';
    }
  }

  const hoverBoxShadow =
    tilt.hovered && cfg.animation === 'glow-pulse'
      ? `0 0 0 3px ${hexToRgba(accent, 0.36)}, 0 18px 34px -10px ${hexToRgba(accent, 0.45)}`
      : shadow;

  const heroFilter = post.heroImage
    ? buildImageFilterCss(mediaByUrl?.get(post.heroImage)?.effects)
    : 'none';

  const imgTransform =
    tilt.hovered && cfg.imageHover === 'zoom'
      ? 'scale(1.07)'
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

  const metaItems: string[] = [];
  if (cfg.showDate) metaItems.push(post.monthFolder);
  if (cfg.showAuthor) metaItems.push(author?.name || 'Editorial');
  if (cfg.showReadingTime) metaItems.push(`${estimateReadingMinutes(post)} min read`);

  const authorInitials = (author?.name || 'ED')
    .split(/\s+/)
    .map((w) => w[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const clampClass = compactPreview
    ? 'line-clamp-2'
    : cfg.excerptLines === 2
      ? 'line-clamp-2'
      : cfg.excerptLines === 4
        ? 'line-clamp-4'
        : 'line-clamp-3';

  const cardTextColor = isOverlay || isMirrorReflect ? '#f8fafc' : isPolaroid ? '#0f172a' : colors.fg;
  const cardBgStyle: React.CSSProperties = isPolaroid
    ? { backgroundColor: '#ffffff' }
    : cfg.useCustomColors && cfg.bgGradientTo
      ? { backgroundImage: colors.bgCss }
      : { backgroundColor: colors.bg };

  const sizeMinHeight = compactPreview
    ? isOverlay || isMirrorReflect
      ? '215px'
      : isKnockout
        ? '210px'
        : isDiagonal
          ? '180px'
          : undefined
    : isOverlay || isMirrorReflect
      ? cfg.size === 'tall-portrait'
        ? '390px'
        : '320px'
      : isKnockout
        ? '300px'
        : cfg.size === 'tall-portrait'
          ? '400px'
          : cfg.size === 'featured'
            ? '350px'
            : undefined;

  const renderSeparator = () => {
    if (
      cfg.separatorStyle === 'none' ||
      isOverlay ||
      isMirrorReflect ||
      isKnockout ||
      isHorizontal ||
      isTeaserThumb ||
      isCircularShowcase ||
      isPolaroid ||
      isColorPanel ||
      shapeInfo.isShapedInset ||
      !post.heroImage
    ) {
      return null;
    }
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
          style={{
            borderTop: `2px dashed ${isDarkSurface ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.22)'}`,
          }}
        />
      );
    }
    if (cfg.separatorStyle === 'double-rule') {
      return (
        <div
          className="w-full h-1.5 shrink-0"
          style={{
            borderTop: `1px solid ${cardTextColor}`,
            borderBottom: `2px solid ${cardTextColor}`,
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

  const renderFooter = (forceDarkFooter = false) => {
    const darkFooter = forceDarkFooter || isOverlay || isMirrorReflect || isDarkSurface || isColorPanel;
    return (
      <div
        className="mt-auto pt-2.5 flex items-center justify-between gap-2 flex-wrap"
        style={{
          borderTop: `1px solid ${darkFooter ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.09)'}`,
          transform: isParallaxDepth && tilt.hovered ? 'translateZ(24px)' : undefined,
        }}
      >
        <div className="flex items-center gap-2 flex-wrap">
          {cfg.showStarVoting && !compactPreview && (
            <div className="inline-flex items-center gap-0.5" aria-label={`Rate ${post.title}`}>
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = (hoverStar || userVote || Math.round(ratingAvg)) >= star;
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
                {ratingAvg.toFixed(1)} ({ratingCount})
              </span>
            </div>
          )}

          {cfg.showHeartLike && !compactPreview && (
            <button
              type="button"
              onClick={handleHeartLike}
              aria-pressed={userLiked}
              aria-label={userLiked ? `Unlike ${post.title}` : `Like ${post.title}`}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                userLiked
                  ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                  : 'border-current/25 opacity-80 hover:border-rose-400 hover:text-rose-500'
              }`}
            >
              <Heart className={`w-3 h-3 ${userLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
              <span className="font-mono tabular-nums">{likesCount}</span>
            </button>
          )}

          {cfg.enableCardLink !== false && (compactPreview || (!cfg.showStarVoting && !cfg.showHeartLike)) && (
            <span
              className="text-[11px] font-semibold"
              style={{ color: isColorPanel ? '#ffffff' : isOverlay || isMirrorReflect ? '#93c5fd' : accent }}
            >
              Read more →
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {isFlipCard && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setClickedFlipped((prev) => !prev);
              }}
              aria-label={`Flip ${post.title} card`}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border border-current/25 hover:opacity-100 opacity-80 cursor-pointer"
            >
              <Repeat2 className="w-3 h-3" />
              <span>Flip</span>
            </button>
          )}
          {cfg.showCopyLink && !compactPreview && (
            <button
              type="button"
              onClick={handleCopyLink}
              aria-label={`Copy link to ${post.title}`}
              title="Copy direct post link"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer"
              style={{
                borderColor: copied
                  ? '#16a34a'
                  : darkFooter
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
    );
  };

  // Special Layout: Inset Knockout Panel (photo-through-text inspired by card12)
  const renderInsetKnockoutCard = () => (
    <article
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        borderRadius: radius,
        borderWidth: `${borderWidth}px`,
        borderStyle: 'solid',
        borderColor: colors.border,
        boxShadow: hoverBoxShadow,
        transform: hoverTransform,
        minHeight: sizeMinHeight || '290px',
        transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 240ms ease',
      }}
      className="relative overflow-hidden flex items-stretch p-3.5"
    >
      {post.heroImage && (
        <div className="absolute inset-0 z-0 overflow-hidden">
          {cfg.autoParallax?.enabled ? (
            <ImgAutoParallaxPreview
              src={post.heroImage}
              alt={post.title}
              config={normalizeImgAutoParallaxConfig(cfg.autoParallax)}
              className="w-full h-full"
              imgStyle={{ filter: imgFilter }}
            />
          ) : (
            <img
              src={post.heroImage}
              alt={post.title}
              referrerPolicy="no-referrer"
              style={{
                transform: imgTransform,
                filter: imgFilter,
                transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1), filter 360ms ease',
              }}
              className="w-full h-full object-cover block"
            />
          )}
        </div>
      )}

      <div
        className="relative z-10 flex flex-col justify-between gap-2.5 rounded-sm shadow-lg"
        style={{
          width: compactPreview ? '62%' : '54%',
          minWidth: compactPreview ? '140px' : '200px',
          backgroundColor: cfg.useCustomColors && cfg.bgColor ? colors.bg : '#ffffff',
          color: cfg.useCustomColors && cfg.textColor ? colors.fg : '#0f172a',
          padding: compactPreview ? '12px' : '20px 18px',
        }}
      >
        <h3
          className="font-black uppercase leading-tight tracking-widest"
          style={{
            fontSize: compactPreview ? '0.92rem' : '1.4rem',
            backgroundImage: post.heroImage ? `url(${post.heroImage})` : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            WebkitBackgroundClip: post.heroImage ? 'text' : undefined,
            backgroundClip: post.heroImage ? 'text' : undefined,
            color: post.heroImage ? 'transparent' : accent,
            fontFamily: titleFont.fontFamily,
          }}
        >
          {post.title || 'Untitled publication'}
        </h3>

        <p className={`text-[11px] leading-relaxed opacity-85 ${clampClass}`}>
          {post.excerpt || 'Editorial narrative framed over full-bleed photography.'}
        </p>

        {!compactPreview && (
          <div className="pt-1 flex items-center justify-between text-[11px] font-semibold" style={{ color: accent }}>
            <span>{post.monthFolder}</span>
            {cfg.enableCardLink !== false && <span>Read →</span>}
          </div>
        )}
      </div>
    </article>
  );

  // Core Card Face (used both standalone and as the Front face of 3D Flip-Flop cards)
  const renderCardFace = (insideFlip = false) => {
    if (isKnockout) {
      return renderInsetKnockoutCard();
    }

    const useShapedMedia =
      !isOverlay && !isMirrorReflect && !isDiagonal && !isTeaserThumb && (isCircularShowcase || shapeInfo.isShapedInset);
    const shapedDiameter = compactPreview ? 88 : 146;

    const diagonalClip = isDiagonal
      ? isDiagonalReverse
        ? 'polygon(14% 0, 100% 0, 100% 100%, 0% 100%)'
        : 'polygon(0 0, 100% 0, 86% 100%, 0% 100%)'
      : shapeInfo.clipPath;

    const flexDirClass = isDiagonal
      ? isDiagonalReverse
        ? 'flex-row-reverse'
        : 'flex-row'
      : cfg.layout === 'horizontal-left'
        ? 'flex-col sm:flex-row'
        : cfg.layout === 'horizontal-right'
          ? 'flex-col sm:flex-row-reverse'
          : 'flex-col';

    return (
      <article
        onMouseMove={insideFlip ? undefined : handleMouseMove}
        onMouseLeave={insideFlip ? undefined : handleMouseLeave}
        style={{
          borderRadius: radius,
          borderWidth: `${borderWidth}px`,
          borderStyle: 'solid',
          borderColor: colors.border,
          ...cardBgStyle,
          color: cardTextColor,
          boxShadow: insideFlip ? shadow : hoverBoxShadow,
          transform: insideFlip ? undefined : hoverTransform,
          transformStyle: isParallaxDepth ? 'preserve-3d' : undefined,
          backdropFilter: cfg.surfaceStyle === 'glass' ? 'blur(14px)' : undefined,
          minHeight: insideFlip ? '100%' : sizeMinHeight,
          padding: isPolaroid ? (compactPreview ? '8px 8px 12px' : '14px 14px 20px') : undefined,
          transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 240ms ease',
        }}
        className={`relative w-full h-full ${isParallaxDepth ? 'overflow-visible' : 'overflow-hidden'} flex ${flexDirClass} ${
          isOverlay || isMirrorReflect ? 'justify-end' : ''
        } ${isCircularShowcase ? 'items-center text-center pt-5' : ''}`}
      >
        {/* Top Accent Bar */}
        {cfg.accentOrnament === 'top-bar' && !isOverlay && !isMirrorReflect && !isPolaroid && (
          <div className="h-1 w-full shrink-0" style={{ backgroundColor: accent }} />
        )}

        {/* Corner Index Number */}
        {cfg.accentOrnament === 'corner-index' && !isNumberedCover && (
          <span
            className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded font-mono text-[10px] font-bold tabular-nums bg-slate-900/85 text-white"
            style={isParallaxDepth && tilt.hovered ? { transform: 'translateZ(42px)' } : undefined}
          >
            {String(index + 1).padStart(2, '0')}
          </span>
        )}

        {/* Numbered Cover top-right date (matches card3 reference) */}
        {isNumberedCover && cfg.showDate && (
          <span className="absolute top-3 right-3 z-10 text-[11px] font-medium text-white/90 tracking-tight">
            {post.monthFolder}
          </span>
        )}

        {/* Specular 3D Glare Sheen */}
        {cfg.specularGlare && cfg.effect3d !== 'none' && !insideFlip && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
            style={{
              opacity: tilt.hovered ? 1 : 0,
              background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(255,255,255,0.24), transparent 60%)`,
            }}
          />
        )}

        {/* Material Avatar Header (matches card7 left) */}
        {isMaterialAvatar && (
          <div
            className="flex items-center gap-2.5 shrink-0"
            style={{ padding: compactPreview ? '10px 12px 6px' : `14px ${padPx}px 10px` }}
          >
            <div
              className="rounded-full flex items-center justify-center font-bold text-white shrink-0"
              style={{
                width: compactPreview ? 28 : 36,
                height: compactPreview ? 28 : 36,
                fontSize: compactPreview ? '10px' : '12px',
                backgroundColor: accent,
              }}
            >
              {authorInitials}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-xs font-semibold truncate">{author?.name || 'Editorial Desk'}</div>
              <div className="text-[10px] opacity-65 truncate">{post.monthFolder}</div>
            </div>
          </div>
        )}

        {/* Teaser Thumb Header (matches card7 middle: title left + square photo right) */}
        {isTeaserThumb && (
          <div
            className="flex items-start justify-between gap-3 shrink-0"
            style={{ padding: compactPreview ? '11px 12px 4px' : `${padPx}px ${padPx}px 6px` }}
          >
            <div className="min-w-0 flex-1 space-y-1">
              <h3
                className="leading-snug"
                style={{
                  fontSize: compactPreview ? '0.84rem' : '1.08rem',
                  ...titleFont,
                }}
              >
                {post.title || 'Untitled publication'}
              </h3>
              <div className="text-[10.5px] opacity-65">{post.tags[0] || post.monthFolder}</div>
            </div>
            {post.heroImage && (
              <div
                className="shrink-0 overflow-hidden"
                style={{
                  width: compactPreview ? 58 : 84,
                  height: compactPreview ? 58 : 84,
                  borderRadius: shapeInfo.borderRadius || '8px',
                  clipPath: shapeInfo.clipPath,
                }}
              >
                <img
                  src={post.heroImage}
                  alt={post.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover block"
                />
              </div>
            )}
          </div>
        )}

        {/* Featured Image Slot (all standard, diagonal, overlay, shaped, circular, mirror, framed) */}
        {post.heroImage && !isTeaserThumb ? (
          <div
            style={
              useShapedMedia
                ? {
                    width: shapeInfo.isSquareFrame || isCircularShowcase ? shapedDiameter : '84%',
                    height: shapeInfo.isSquareFrame || isCircularShowcase ? shapedDiameter : undefined,
                    margin: isCircularShowcase ? '0 auto 4px' : '14px auto 4px',
                    borderRadius: isCircularShowcase ? '9999px' : shapeInfo.borderRadius,
                    clipPath: isCircularShowcase ? undefined : shapeInfo.clipPath,
                    boxShadow: cfg.imageRing
                      ? `0 0 0 3px ${accent}, 0 0 0 6px ${hexToRgba(accent, 0.22)}`
                      : undefined,
                  }
                : isParallaxDepth && tilt.hovered
                  ? {
                      transform: 'translateZ(26px)',
                      transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }
                  : undefined
            }
            className={`relative overflow-hidden shrink-0 ${
              isOverlay || isMirrorReflect
                ? 'absolute inset-0 z-0'
                : isDiagonal
                  ? compactPreview
                    ? 'w-[42%] min-h-[150px]'
                    : 'w-[44%] min-h-[210px]'
                  : isHorizontal
                    ? 'w-full sm:w-[44%] min-h-[160px]'
                    : isFramed
                      ? 'p-3 pb-0'
                      : useShapedMedia
                        ? ''
                        : 'w-full'
            }`}
          >
            <div
              className="w-full h-full overflow-hidden"
              style={{
                borderRadius: isFramed || isParallaxDepth
                  ? cfg.borderRadius !== 'square'
                    ? '10px'
                    : undefined
                  : !useShapedMedia && !isOverlay && !isMirrorReflect
                    ? shapeInfo.borderRadius
                    : undefined,
                clipPath: !useShapedMedia && !isOverlay && !isMirrorReflect ? diagonalClip : undefined,
              }}
            >
              {cfg.autoParallax?.enabled ? (
                <ImgAutoParallaxPreview
                  src={post.heroImage}
                  alt={post.title}
                  config={normalizeImgAutoParallaxConfig(cfg.autoParallax)}
                  className={`w-full ${
                    isOverlay || isMirrorReflect || isHorizontal || (useShapedMedia && (shapeInfo.isSquareFrame || isCircularShowcase))
                      ? 'h-full'
                      : ''
                  }`}
                  style={{
                    aspectRatio:
                      isOverlay || isMirrorReflect || isHorizontal
                        ? undefined
                        : useShapedMedia && (shapeInfo.isSquareFrame || isCircularShowcase)
                          ? '1 / 1'
                          : compactPreview
                            ? '16 / 10'
                            : getImageAspectCss(cfg.imageAspect),
                  }}
                  imgStyle={{ filter: imgFilter }}
                />
              ) : (
                <img
                  src={post.heroImage}
                  alt={post.title}
                  referrerPolicy="no-referrer"
                  style={{
                    aspectRatio:
                      isOverlay || isMirrorReflect || isHorizontal
                        ? undefined
                        : useShapedMedia && (shapeInfo.isSquareFrame || isCircularShowcase)
                          ? '1 / 1'
                          : compactPreview
                            ? '16 / 10'
                            : getImageAspectCss(cfg.imageAspect),
                    transform: imgTransform,
                    filter: imgFilter,
                    transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1), filter 360ms ease',
                  }}
                  className={`w-full object-cover block ${
                    isOverlay || isMirrorReflect || isHorizontal || (useShapedMedia && (shapeInfo.isSquareFrame || isCircularShowcase))
                      ? 'h-full'
                      : ''
                  }`}
                />
              )}
            </div>
            {(isOverlay || isMirrorReflect) && (
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background: isMirrorReflect
                    ? 'linear-gradient(to top, rgba(2,6,23,0.9) 0%, rgba(2,6,23,0.22) 55%, rgba(2,6,23,0.02) 100%)'
                    : 'linear-gradient(to top, rgba(9,13,20,0.92) 0%, rgba(9,13,20,0.48) 55%, rgba(9,13,20,0.14) 100%)',
                }}
              />
            )}
          </div>
        ) : null}

        {/* Picture-to-Text Separator */}
        {renderSeparator()}

        {/* Card Body */}
        <div
          style={{
            padding: isPolaroid
              ? compactPreview
                ? '10px 4px 2px'
                : '14px 4px 4px'
              : isTeaserThumb
                ? `6px ${padPx}px ${padPx}px`
                : `${padPx}px`,
            backgroundColor: isColorPanel ? accent : undefined,
            color: isColorPanel ? '#ffffff' : undefined,
            textAlign: cfg.titleAlign === 'center' || isCircularShowcase ? 'center' : 'left',
          }}
          className={`flex flex-col gap-2 flex-1 min-w-0 ${
            isOverlay || isMirrorReflect ? 'relative z-10' : ''
          }`}
        >
          {metaItems.length > 0 && !isMaterialAvatar && !isNumberedCover && (
            <div
              className={`text-[10.5px] opacity-75 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 ${
                cfg.titleAlign === 'center' || isCircularShowcase ? 'justify-center' : ''
              }`}
            >
              {metaItems.map((m, i) => (
                <React.Fragment key={`${m}-${i}`}>
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <span className="truncate">{m}</span>
                </React.Fragment>
              ))}
              {post.paywall.enabled && !compactPreview && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 font-medium" style={{ color: accent }}>
                    <Lock className="w-3 h-3" /> ${post.paywall.price}
                  </span>
                </>
              )}
            </div>
          )}

          {!isTeaserThumb && (
            <h3
              className="leading-snug"
              style={{
                fontSize: compactPreview
                  ? '0.86rem'
                  : cfg.size === 'featured'
                    ? '1.22rem'
                    : cfg.size === 'compact' || cfg.size === 'mini-square'
                      ? '0.94rem'
                      : '1.05rem',
                ...titleFont,
                transform: isParallaxDepth && tilt.hovered ? 'translateZ(32px)' : undefined,
                transition: isParallaxDepth ? 'transform 260ms ease' : undefined,
              }}
            >
              {onOpen && !compactPreview && cfg.enableCardLink !== false ? (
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
          )}

          {/* Diagonal inline accent bar (matches card1 emerald bar & card5 podcast underline) */}
          {isDiagonal && (
            <div
              className="h-1 w-9 rounded-full shrink-0"
              style={{ backgroundColor: accent }}
              aria-hidden="true"
            />
          )}

          {cfg.showFullContent && !compactPreview ? (
            <div className="text-xs leading-relaxed opacity-90 space-y-2 border-t border-current/15 pt-2">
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
            <p className={`text-[11.5px] leading-relaxed opacity-80 ${clampClass}`}>
              {post.excerpt || 'Crafted in Verselio flat-file storage with pure HTML5 output.'}
            </p>
          )}

          {cfg.showTags && post.tags.length > 0 && (
            <div
              className={`flex flex-wrap gap-1 pt-0.5 ${
                cfg.titleAlign === 'center' || isCircularShowcase ? 'justify-center' : ''
              }`}
              aria-label="Post tags"
            >
              {post.tags.slice(0, compactPreview ? 2 : 5).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold border"
                  style={{
                    borderColor:
                      isOverlay || isMirrorReflect || isDarkSurface || isColorPanel
                        ? 'rgba(255,255,255,0.28)'
                        : 'rgba(15,23,42,0.18)',
                    backgroundColor:
                      isOverlay || isMirrorReflect || isDarkSurface || isColorPanel
                        ? 'rgba(15,23,42,0.52)'
                        : 'rgba(148,163,184,0.1)',
                  }}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {renderFooter()}
        </div>

        {/* Bottom Accent Bar */}
        {cfg.accentOrnament === 'bottom-bar' && !isOverlay && !isMirrorReflect && !isPolaroid && (
          <div className="h-1 w-full shrink-0" style={{ backgroundColor: accent }} />
        )}
      </article>
    );
  };

  // 3D Flip-Flop Wrapper (Horizontal Y-axis or Vertical X-axis Double-Sided Card)
  if (isFlipCard) {
    const isFlipped =
      forceFlipped ||
      clickedFlipped ||
      (cfg.flipTrigger !== 'click' && tilt.hovered);
    const rotateAxis = cfg.animation === 'flip-flop-x' ? 'rotateX(180deg)' : 'rotateY(180deg)';
    const flipMinH = compactPreview ? '275px' : sizeMinHeight || '430px';

    return (
      <div
        onMouseEnter={() => setTilt((prev) => ({ ...prev, hovered: true }))}
        onMouseLeave={handleMouseLeave}
        onClick={
          cfg.flipTrigger === 'click'
            ? () => setClickedFlipped((prev) => !prev)
            : undefined
        }
        style={{ perspective: '1200px', minHeight: flipMinH }}
        className={`relative w-full ${cfg.flipTrigger === 'click' ? 'cursor-pointer' : ''}`}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            minHeight: flipMinH,
            transformStyle: 'preserve-3d',
            transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
            transform: isFlipped ? rotateAxis : 'none',
          }}
        >
          {/* Front Face */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            {renderCardFace(true)}
          </div>

          {/* Back Face */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: rotateAxis,
              borderRadius: radius,
              borderWidth: `${borderWidth}px`,
              borderStyle: 'solid',
              borderColor: colors.border,
              backgroundImage: `linear-gradient(145deg, ${colors.bg}, ${accent})`,
              color: '#ffffff',
              boxShadow: shadow,
              padding: `${padPx}px`,
            }}
            className="flex flex-col justify-between overflow-hidden"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-white/80">
                <span>{cfg.animation === 'flip-flop-x' ? 'Flip-Flop X · Back' : 'Flip-Flop Y · Back'}</span>
                <span>{post.monthFolder}</span>
              </div>
              <h4
                className="font-bold leading-snug text-white"
                style={{ fontSize: compactPreview ? '0.9rem' : '1.15rem', ...titleFont }}
              >
                {post.title || 'Untitled publication'}
              </h4>
              <p className="text-xs leading-relaxed text-white/90 line-clamp-4">
                {post.excerpt || 'Full editorial dossier, author insights, and static HTML5 publication details.'}
              </p>
              {post.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {post.tags.slice(0, 4).map((t) => (
                    <span
                      key={t}
                      className="px-1.5 py-0.5 rounded bg-black/25 text-[10px] font-mono text-white/95"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2.5 border-t border-white/20 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-white">
                {author?.name || 'Editorial'} · {estimateReadingMinutes(post)} min
              </span>
              {cfg.enableCardLink !== false && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setClickedFlipped(false);
                    if (onOpen && !compactPreview) onOpen(post);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white text-slate-900 text-[11px] font-bold hover:bg-white/90 cursor-pointer"
                >
                  <span>Open Post</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Numbered Editorial Cover Wrapper (large 01 / 02 floating above card, matches card3)
  if (isNumberedCover) {
    return (
      <div className="flex flex-col gap-1.5">
        <div
          className="font-display font-bold tabular-nums leading-none pl-1 opacity-85"
          style={{ fontSize: compactPreview ? '1.35rem' : '2rem' }}
        >
          {String(index + 1).padStart(2, '0')}
        </div>
        {renderCardFace(false)}
      </div>
    );
  }

  // Mirror Reflect Wrapper (glossy floor reflection below card, matches card11)
  if (isMirrorReflect) {
    return (
      <div className="flex flex-col">
        {renderCardFace(false)}
        {post.heroImage && (
          <div
            aria-hidden="true"
            style={{
              height: compactPreview ? 34 : 52,
              marginTop: 4,
              borderRadius: radius,
              backgroundImage: `url(${post.heroImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'bottom center',
              transform: 'scaleY(-1)',
              opacity: 0.38,
              filter: 'blur(1px)',
              WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.75), transparent)',
              maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.75), transparent)',
            }}
          />
        )}
      </div>
    );
  }

  // Background Video Post Card (Continuous silent loop with zero visible player controls)
  if (videoBg?.enabled) {
    const overlayBg = buildVideoOverlayBackgroundCss(
      videoBg.overlayColor,
      videoBg.overlayOpacity,
      videoBg.overlayStyle
    );
    const vFont = getVideoCardFontStack(videoBg.fontFamily);
    const justifyContent: React.CSSProperties['justifyContent'] =
      videoBg.contentPosition === 'top'
        ? 'flex-start'
        : videoBg.contentPosition === 'center'
          ? 'center'
          : videoBg.contentPosition === 'space-between'
            ? 'space-between'
            : 'flex-end';
    const alignItems: React.CSSProperties['alignItems'] =
      videoBg.contentAlign === 'center'
        ? 'center'
        : videoBg.contentAlign === 'right'
          ? 'flex-end'
          : 'flex-start';
    const scale = compactPreview ? 0.72 : 1;
    const effectiveMinHeight = Math.round(videoBg.minHeightPx * scale);
    const effectivePadX = Math.max(10, Math.round(videoBg.paddingX * scale));
    const effectivePadY = Math.max(10, Math.round(videoBg.paddingY * scale));
    const effectiveGap = Math.max(4, Math.round(videoBg.contentGapPx * scale));
    const effectiveTitleSize = Math.max(13, Math.round(videoBg.titleSizePx * scale));
    const effectiveContentSize = Math.max(11, Math.round(videoBg.contentSizePx * scale));
    const effectiveTagSize = Math.max(9, Math.round(videoBg.tagsSizePx * scale));
    const fallbackBackdrop = videoBg.posterUrl || post.heroImage || '';

    const renderTagsBlock = () =>
      videoBg.showTags && post.tags.length > 0 ? (
        <div
          data-testid="video-card-tags"
          className="flex flex-wrap gap-1.5 w-full"
          style={{
            justifyContent: alignItems,
            marginTop: `${Math.round(videoBg.tagsMarginTopPx * scale)}px`,
            marginBottom: `${Math.round(videoBg.tagsMarginBottomPx * scale)}px`,
          }}
        >
          {post.tags.slice(0, compactPreview ? 3 : 6).map((t) => (
            <span
              key={t}
              style={{
                fontFamily: vFont,
                fontSize: `${effectiveTagSize}px`,
                color: videoBg.tagTextColor,
                backgroundColor: videoBg.tagBgColor,
                border: `1px solid ${videoBg.tagBorderColor}`,
                borderRadius: `${videoBg.tagRadiusPx}px`,
                backdropFilter: 'blur(6px)',
              }}
              className="px-2.5 py-0.5 font-semibold leading-snug"
            >
              #{t}
            </span>
          ))}
        </div>
      ) : null;

    const renderTitleBlock = () =>
      videoBg.showTitle ? (
        <h3
          data-testid="video-card-title"
          onClick={() => {
            if (cfg.enableCardLink !== false && onOpen && !compactPreview) onOpen(post);
          }}
          style={{
            fontFamily: vFont,
            fontSize: `${effectiveTitleSize}px`,
            fontWeight: Number(videoBg.titleWeight),
            color: videoBg.titleColor,
            marginTop: `${Math.round(videoBg.titleMarginTopPx * scale)}px`,
            marginBottom: `${Math.round(videoBg.titleMarginBottomPx * scale)}px`,
            lineHeight: 1.2,
            textShadow: videoBg.titleShadow ? '0 2px 14px rgba(2, 6, 23, 0.58)' : 'none',
          }}
          className={cfg.enableCardLink !== false && onOpen && !compactPreview ? 'cursor-pointer hover:opacity-90' : ''}
        >
          {post.title || 'Untitled publication'}
        </h3>
      ) : null;

    const renderContentBlock = () =>
      videoBg.showContent ? (
        <p
          data-testid="video-card-content"
          style={{
            fontFamily: vFont,
            fontSize: `${effectiveContentSize}px`,
            color: videoBg.contentColor,
            marginTop: `${Math.round(videoBg.contentMarginTopPx * scale)}px`,
            marginBottom: `${Math.round(videoBg.contentMarginBottomPx * scale)}px`,
            lineHeight: 1.55,
            display: '-webkit-box',
            WebkitLineClamp: compactPreview ? 2 : videoBg.contentMaxLines,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            maxWidth: '58ch',
          }}
        >
          {post.excerpt || 'Editorial story rendered directly over a seamless looping background video.'}
        </p>
      ) : null;

    const isSplitLayout = videoBg.contentPosition === 'space-between';

    return (
      <article
        data-testid="video-bg-post-card"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          borderRadius: radius,
          borderWidth: `${borderWidth}px`,
          borderStyle: 'solid',
          borderColor: colors.border,
          boxShadow: hoverBoxShadow,
          transform: hoverTransform,
          minHeight: `${effectiveMinHeight}px`,
          fontFamily: vFont,
          transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 240ms ease',
        }}
        className="relative overflow-hidden flex flex-col bg-slate-950 isolate"
      >
        {/* Background Video Layer — Strictly looping, muted, zero player commands */}
        {videoBg.videoUrl ? (
          <video
            ref={videoRef}
            key={videoBg.videoUrl}
            src={videoBg.videoUrl}
            poster={fallbackBackdrop || undefined}
            autoPlay
            loop
            muted
            playsInline
            disablePictureInPicture
            tabIndex={-1}
            aria-hidden="true"
            data-testid="video-card-bg-video"
            style={{
              objectFit: videoBg.objectFit,
              pointerEvents: 'none',
            }}
            className="absolute inset-0 w-full h-full z-0 select-none"
          />
        ) : fallbackBackdrop ? (
          <img
            src={fallbackBackdrop}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            style={{ objectFit: videoBg.objectFit }}
            className="absolute inset-0 w-full h-full z-0 pointer-events-none select-none opacity-85"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 22% 24%, rgba(56,189,248,0.45), transparent 52%), radial-gradient(circle at 80% 78%, rgba(37,99,235,0.52), transparent 55%), linear-gradient(135deg, #020617 0%, #0f172a 55%, #172554 100%)',
            }}
          />
        )}

        {/* Customizable Overlay Scrim */}
        <div
          aria-hidden="true"
          data-testid="video-card-scrim"
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{ background: overlayBg }}
        />

        {/* Optional Specular Glare */}
        {cfg.specularGlare && cfg.effect3d !== 'none' && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[2] pointer-events-none transition-opacity duration-200"
            style={{
              opacity: tilt.hovered ? 1 : 0,
              background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(255,255,255,0.22), transparent 62%)`,
            }}
          />
        )}

        {/* Overlaid Content Layer: Title, Content & Tags */}
        <div
          data-testid="video-card-overlay"
          style={{
            padding: `${effectivePadY}px ${effectivePadX}px`,
            gap: `${effectiveGap}px`,
            justifyContent,
            alignItems,
            textAlign: videoBg.contentAlign,
            minHeight: `${effectiveMinHeight}px`,
          }}
          className="relative z-10 flex-1 flex flex-col w-full box-border"
        >
          {isSplitLayout ? (
            <>
              <div className="flex flex-col w-full" style={{ alignItems, gap: `${effectiveGap}px` }}>
                {videoBg.showMeta && metaItems.length > 0 && (
                  <div
                    className="text-[11px] font-semibold tracking-wide"
                    style={{ color: videoBg.metaColor }}
                  >
                    {metaItems.join(' · ')}
                  </div>
                )}
                {renderTagsBlock()}
              </div>
              <div className="flex flex-col w-full" style={{ alignItems, gap: `${effectiveGap}px` }}>
                {renderTitleBlock()}
                {renderContentBlock()}
                {videoBg.showFooterActions && !compactPreview && (
                  <div className="w-full" style={{ color: videoBg.titleColor }}>
                    {renderFooter(true)}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {videoBg.showMeta && metaItems.length > 0 && (
                <div
                  className="text-[11px] font-semibold tracking-wide"
                  style={{ color: videoBg.metaColor }}
                >
                  {metaItems.join(' · ')}
                </div>
              )}
              {renderTitleBlock()}
              {renderContentBlock()}
              {renderTagsBlock()}
              {videoBg.showFooterActions && !compactPreview && (
                <div className="w-full" style={{ color: videoBg.titleColor }}>
                  {renderFooter(true)}
                </div>
              )}
            </>
          )}
        </div>
      </article>
    );
  }

  return renderCardFace(false);
};
