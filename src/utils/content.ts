import type {
  AnimationProject,
  AuthorItem,
  CategoryItem,
  ChartBlockConfig,
  ContentBlock,
  ContentBlockType,
  GalleryCollection,
  ImageEffectsConfig,
  MediaItem,
  MenuCollection,
  PageEntry,
  PollLedgerEntry,
  PostEntry,
} from '../types/cms';
import {
  buildImageFilterCss,
  getImageFrameClass,
  getImageHoverClass,
} from './effects';
import { buildGeometricClipPath } from './masks';
import { renderVideoHeroStaticHtml } from './videoHero';
import { renderFullscreenMediaStaticHtml } from './fullscreenMedia';
import { renderThreeJsSceneStaticHtml } from './threeJsScene';
import {
  renderAudioReaderStaticHtml,
  resolveAudioReaderTalkingVideoUrl,
} from './audioReader';
import {
  isAnimatedGradientVariant,
  renderAnimatedGradientLayerHtml,
} from './animatedGradients';
import { renderMainMenuStaticHtml } from './mainMenuBlock';
import { renderVideoStoriesStaticHtml } from './videoStories';
import { renderCarousel3dStaticHtml } from './carousel3d';
import { renderKineticTextStaticHtml } from './kineticTextAnimation';
import { renderP5jsBlockStaticHtml } from './p5jsBlock';
import { normalizeVfxImageEffect, renderVfxImageStaticHtml } from './vfxImageEffects';
import { renderVinylPlayerStaticHtml } from './vinylMusicPlayer';
import { renderMusicAnimatorStaticHtml } from './musicAnimator';
import {
  normalizeImgAutoParallaxConfig,
  wrapImgWithAutoParallax,
} from './imgAutoParallax';
import {
  isAdvancedChartType,
  isUiArcSvgChartType,
  renderChordChartSvg,
  renderSankeyChartSvg,
  renderUiArcChartSvg,
  renderWorldMapChartSvg,
} from './advancedCharts';
import {
  escapeHtml,
  safeInlineJsonString,
  sanitizeCssColor,
  sanitizeHtmlStrict,
  sanitizeMediaUrl,
  sanitizeUrl,
} from './security';
import {
  RADIO_PROTOCOL_LABELS,
  buildMusicPlayerBackgroundStyle,
  formatAudioTime,
  formatRemainingTime,
  normalizeMusicPlayerConfig,
  sanitizeStreamUrl,
} from './musicPlayer';
import {
  buildAnimRasterCssFilter,
  buildVectorPathFromPoints,
  normalizeAnimDrawPath,
  normalizeBackgroundBlock,
  normalizeChromaticImage,
  normalizeDisintegratingGallery,
  normalizeLampEffect,
  normalizePin3d,
  sanitizeSvgPathData,
} from './visualBlocks';
import {
  SHARE_NETWORK_META,
  SHARE_NETWORK_SVGS,
  buildCtaBorderBeamConicCss,
  buildCtaGradientCss,
  buildShareHref,
  computePixelImageTiles,
  hexToRgba,
  isSafeHttpEmbedUrl,
  normalizeBlockFrame,
  normalizeCtaButton,
  normalizeHrSeparator,
  normalizeLayoutGrid,
  normalizePixelImageConfig,
  normalizeResizableBox,
  normalizeResponsiveEmbed,
  normalizeShareButtons,
  normalizeSocialEmbed,
  renderCtaIconSvg,
  resolveSocialEmbed,
} from './advancedBlocks';
import {
  STOCK_TICKER_THEMES,
  buildStockSparklineSvg,
  formatStockTickerPrice,
  normalizeStockTickerConfig,
} from './stockTicker';
import { normalizeQrCodeConfig, renderQrCodeSvg } from './qrStudio';
import {
  ASSET_HISTORY_PERIODS,
  ASSET_TICKER_DESIGNS,
  computeAthDrawdownPct,
  computeOverallMarketSentiment,
  formatAssetPriceUsd,
  formatCirculatingSupply,
  formatCompactUsd,
  getAssetCategoryLabel,
  getAssetHistorySeries,
  normalizeAssetTickerConfig,
  renderAssetHistoryChartSvg,
  renderSparklineSvg,
  resolveCatalogCoinGeckoId,
  resolveDisplayedAssets,
} from './assetTicker';
import {
  DEFAULT_PAYWALL_ILLUSTRATION_DATA_URI,
  computePollResults,
  normalizeFlickitySlider,
  normalizeInfiniteScroll,
  normalizePollBlock,
  normalizeTabsBlock,
  renderPollIconSvg,
} from './interactiveBlocks';
import { buildAnimistaCssRule } from './animistaPresets';
import {
  renderAnnouncementBarStaticHtml,
  renderBubbleAnimationStaticHtml,
  renderCardStackStaticHtml,
  renderCountdownBlockStaticHtml,
  renderExpandableCardStaticHtml,
  renderFloatingButtonsStaticHtml,
  renderIconShowcaseStaticHtml,
  renderImageCompareStaticHtml,
  renderLottieBlockStaticHtml,
  renderMetricCardStaticHtml,
  renderSplitButtonStaticHtml,
} from './uiArcBlocks';

export { escapeHtml, sanitizeHtmlStrict, sanitizeMediaUrl, sanitizeUrl };

export function isVideoUrl(url: string): boolean {
  const clean = (url || '').trim().toLowerCase();
  return (
    /\.(?:mp4|webm|ogg|mov|m4v)(?:[?#].*)?$/.test(clean) ||
    clean.startsWith('data:video/') ||
    clean.includes('/api/media/demo-video')
  );
}

export function markdownToSafeHtml(markdown: string): string {
  const lines = (markdown || '').split(/\r?\n/);
  const out: string[] = [];
  let inList = false;
  let inCode = false;
  let codeLines: string[] = [];

  const formatInline = (text: string) => {
    let escaped = escapeHtml(text);
    escaped = escaped.replace(/`([^`]+)`/g, '<code>$1</code>');
    escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    escaped = escaped.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    escaped = escaped.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, href: string) => {
      const safeHref = escapeHtml(sanitizeUrl(href));
      return `<a href="${safeHref}">${label}</a>`;
    });
    return escaped;
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        codeLines = [];
        inCode = false;
      } else {
        if (inList) {
          out.push('</ul>');
          inList = false;
        }
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      continue;
    }

    if (trimmed.startsWith('### ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h3>${formatInline(trimmed.slice(4))}</h3>`);
    } else if (trimmed.startsWith('## ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h2>${formatInline(trimmed.slice(3))}</h2>`);
    } else if (trimmed.startsWith('# ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h1>${formatInline(trimmed.slice(2))}</h1>`);
    } else if (trimmed.startsWith('> ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<blockquote>${formatInline(trimmed.slice(2))}</blockquote>`);
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${formatInline(trimmed.slice(2))}</li>`);
    } else {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<p>${formatInline(trimmed)}</p>`);
    }
  }

  if (inList) out.push('</ul>');
  if (inCode) out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  return out.join('\n');
}

export function renderAnimationToStaticSvg(project: AnimationProject): string {
  const safeId = `vsl-anim-${project.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const styles: string[] = [];
  const shapes: string[] = [];

  const resolveAbsoluteMotionPathD = (pathLayer: AnimationProject['layers'][number]): string => {
    const firstKf = [...pathLayer.keyframes].sort((a, b) => a.timeMs - b.timeMs)[0] ?? {
      x: 0,
      y: 0,
    };
    if (Array.isArray(pathLayer.pathPoints) && pathLayer.pathPoints.length >= 2) {
      const absPts = pathLayer.pathPoints.map((pt) => ({
        x: pt.x + firstKf.x,
        y: pt.y + firstKf.y,
      }));
      return sanitizeSvgPathData(
        buildVectorPathFromPoints(absPts, Boolean(pathLayer.pathClosed), pathLayer.pathSmooth !== false)
      );
    }
    return sanitizeSvgPathData(pathLayer.pathData);
  };

  project.layers.forEach((layer, idx) => {
    if (layer.hidden || layer.isMotionGuideOnly) return;
    const kfs = [...layer.keyframes].sort((a, b) => a.timeMs - b.timeMs);
    const animName = `${safeId}-l${idx}`;
    const layerOpacity =
      typeof layer.layerOpacity === 'number'
        ? Math.max(0, Math.min(1, layer.layerOpacity))
        : 1;
    const filterCss = buildAnimRasterCssFilter(layer.rasterEffects);
    const blendMode =
      layer.blendMode && ['normal', 'multiply', 'screen', 'overlay'].includes(layer.blendMode)
        ? layer.blendMode
        : 'normal';
    const drawCfg = layer.drawPath?.enabled ? normalizeAnimDrawPath(layer.drawPath) : null;
    const motionPathLayer = layer.motionPathLayerId
      ? project.layers.find((p) => p.id === layer.motionPathLayerId && p.shape === 'path')
      : undefined;
    const motionPathD = motionPathLayer ? resolveAbsoluteMotionPathD(motionPathLayer) : '';
    const usesMotionPath = Boolean(motionPathLayer && motionPathD);

    const first = kfs[0] ?? { x: 40, y: 40, scale: 1, rotation: 0, opacity: 1 };
    const last = kfs[kfs.length - 1] ?? first;

    if (usesMotionPath) {
      const startDist = layer.motionPathReverse ? '100%' : '0%';
      const endDist = layer.motionPathReverse ? '0%' : '100%';
      const startOp = Number((Math.max(0, Math.min(1, first.opacity)) * layerOpacity).toFixed(3));
      const endOp = Number((Math.max(0, Math.min(1, last.opacity)) * layerOpacity).toFixed(3));
      const rotateRule = layer.motionPathAutoOrient !== false ? 'auto' : '0deg';
      const cssPathSafe = motionPathD.replace(/["\\]/g, '');
      styles.push(
        `@keyframes ${animName} { 0% { offset-distance: ${startDist}; opacity: ${startOp}; } 100% { offset-distance: ${endDist}; opacity: ${endOp}; } }`
      );
      styles.push(
        `.${animName} { offset-path: path("${cssPathSafe}"); offset-rotate: ${rotateRule}; offset-anchor: center; transform-box: fill-box; transform-origin: center; animation: ${animName} ${project.durationMs}ms linear infinite; }`
      );
    } else if (kfs.length >= 2) {
      const stops = kfs.map((kf) => {
        const pct = Math.min(100, Math.max(0, Math.round((kf.timeMs / Math.max(1, project.durationMs)) * 100)));
        const effOp = Number((Math.max(0, Math.min(1, kf.opacity)) * layerOpacity).toFixed(3));
        return `${pct}% { transform: translate(${kf.x}px, ${kf.y}px) scale(${kf.scale}) rotate(${kf.rotation}deg); opacity: ${effOp}; }`;
      });
      styles.push(`@keyframes ${animName} { ${stops.join(' ')} }`);
      styles.push(`.${animName} { transform-box: fill-box; transform-origin: center; animation: ${animName} ${project.durationMs}ms ease-in-out infinite alternate; }`);
    }

    let animistaClass = '';
    if (layer.animista?.presetId) {
      animistaClass = `${animName}-ani`;
      const aniRule = buildAnimistaCssRule({
        presetId: layer.animista.presetId,
        durationMs: layer.animista.durationMs,
        delayMs: layer.animista.delayMs,
        easing: layer.animista.easing,
        iterations:
          layer.animista.iterationCount === 'infinite'
            ? 'infinite'
            : layer.animista.iterationCount === '2'
              ? '2'
              : '1',
        direction:
          layer.animista.direction === 'reverse'
            ? 'reverse'
            : layer.animista.direction === 'alternate'
              ? 'alternate'
              : 'normal',
        selector: `.${animistaClass}`,
      });
      if (aniRule) {
        styles.push(aniRule);
      } else {
        animistaClass = '';
      }
    }

    let drawClass = '';
    if (drawCfg) {
      drawClass = `${animName}-draw`;
      const L = drawCfg.dashLength;
      if (drawCfg.mode === 'reverse') {
        styles.push(`@keyframes ${drawClass} { 0% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: ${L}; } }`);
        styles.push(`.${drawClass} { stroke-dasharray: ${L}; stroke-dashoffset: 0; animation: ${drawClass} ${project.durationMs}ms ease-in-out infinite alternate; }`);
      } else if (drawCfg.mode === 'draw-in') {
        styles.push(`@keyframes ${drawClass} { 0% { stroke-dashoffset: ${L}; } 75%, 100% { stroke-dashoffset: 0; } }`);
        styles.push(`.${drawClass} { stroke-dasharray: ${L}; stroke-dashoffset: ${L}; animation: ${drawClass} ${project.durationMs}ms ease-out infinite; }`);
      } else {
        styles.push(`@keyframes ${drawClass} { 0% { stroke-dashoffset: ${L}; } 45%, 65% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -${L}; } }`);
        styles.push(`.${drawClass} { stroke-dasharray: ${L}; stroke-dashoffset: ${L}; animation: ${drawClass} ${project.durationMs}ms ease-in-out infinite; }`);
      }
    }

    const staticStyleParts: string[] = [];
    if (!usesMotionPath && kfs.length < 2) {
      const effOp = Number((Math.max(0, Math.min(1, first.opacity)) * layerOpacity).toFixed(3));
      staticStyleParts.push(`transform:translate(${first.x}px,${first.y}px) scale(${first.scale}) rotate(${first.rotation}deg)`);
      staticStyleParts.push(`opacity:${effOp}`);
    }
    if (filterCss !== 'none') staticStyleParts.push(`filter:${filterCss}`);
    if (blendMode !== 'normal') staticStyleParts.push(`mix-blend-mode:${blendMode}`);
    const groupStyleAttr = staticStyleParts.length > 0 ? ` style="${escapeHtml(staticStyleParts.join(';'))}"` : '';

    const safeFill = escapeHtml(sanitizeCssColor(layer.fill, '#2563eb'));
    const safeStroke = escapeHtml(sanitizeCssColor(layer.stroke, drawCfg ? '#38bdf8' : 'none'));
    const strokeW = drawCfg ? drawCfg.strokeWidth : 2;
    const strokeCapAttr = drawCfg ? ` stroke-linecap="${drawCfg.lineCap}" stroke-linejoin="round"` : '';
    const innerClassAttr = drawClass ? ` class="${drawClass}"` : '';

    let innerEl = '';
    if (layer.shape === 'circle') {
      innerEl = `<circle${innerClassAttr} cx="${layer.width / 2}" cy="${layer.height / 2}" r="${Math.min(layer.width, layer.height) / 2}" fill="${drawCfg ? 'none' : safeFill}" stroke="${safeStroke}" stroke-width="${strokeW}"${strokeCapAttr} />`;
    } else if (layer.shape === 'polygon') {
      const w = layer.width;
      const h = layer.height;
      innerEl = `<polygon${innerClassAttr} points="${w / 2},0 ${w},${h} 0,${h}" fill="${drawCfg ? 'none' : safeFill}" stroke="${safeStroke}" stroke-width="${strokeW}"${strokeCapAttr} />`;
    } else if (layer.shape === 'path') {
      const computedD =
        Array.isArray(layer.pathPoints) && layer.pathPoints.length >= 2
          ? buildVectorPathFromPoints(layer.pathPoints, Boolean(layer.pathClosed), layer.pathSmooth !== false)
          : layer.pathData;
      const dStr = escapeHtml(sanitizeSvgPathData(computedD));
      const strokeCol = safeStroke === 'none' ? safeFill : safeStroke;
      const fillVal = drawCfg || !layer.pathClosed && layer.fill === 'none' ? 'none' : safeFill;
      const ghostPath = drawCfg
        ? `<path d="${dStr}" fill="none" stroke="${strokeCol}" stroke-opacity="0.16" stroke-width="${strokeW}"${strokeCapAttr} />`
        : '';
      innerEl = `${ghostPath}<path${innerClassAttr} d="${dStr}" fill="${fillVal}" stroke="${strokeCol}" stroke-width="${strokeW}"${strokeCapAttr} />`;
    } else if (layer.shape === 'image' && layer.imageUrl) {
      const safeImg = escapeHtml(sanitizeMediaUrl(layer.imageUrl));
      if (safeImg) {
        innerEl = `<image href="${safeImg}" x="0" y="0" width="${layer.width}" height="${layer.height}" preserveAspectRatio="xMidYMid slice" />`;
      }
    } else if (layer.shape === 'text') {
      innerEl = `<text x="0" y="${layer.height / 2}" fill="${safeFill}" font-size="22" font-weight="600">${escapeHtml(layer.text || layer.name)}</text>`;
    } else {
      innerEl = `<rect${innerClassAttr} x="0" y="0" width="${layer.width}" height="${layer.height}" rx="10" fill="${drawCfg ? 'none' : safeFill}" stroke="${safeStroke}" stroke-width="${strokeW}"${strokeCapAttr} />`;
    }

    if (innerEl) {
      const wrappedInner = usesMotionPath
        ? `<g transform="translate(${(-layer.width / 2).toFixed(1)}, ${(-layer.height / 2).toFixed(1)})">${innerEl}</g>`
        : innerEl;
      const gClasses = animistaClass ? `${animName} ${animistaClass}` : animName;
      shapes.push(`<g class="${gClasses}"${groupStyleAttr}>${wrappedInner}</g>`);
    }
  });

  const safeBg = escapeHtml(sanitizeCssColor(project.background, '#0f172a'));
  const safeW = Math.max(80, Math.min(2400, Math.round(Number(project.width) || 560)));
  const safeH = Math.max(80, Math.min(1800, Math.round(Number(project.height) || 280)));
  if (project.animatedBackground?.enabled) {
    const gradLayer = renderAnimatedGradientLayerHtml(project.animatedBackground, `${safeId}-bg`, true);
    return `<figure class="vsl-animation"><style>${styles.join(' ')}</style><div class="vsl-anim-stage-wrap" style="max-width:${safeW}px;aspect-ratio:${safeW}/${safeH}">${gradLayer}<svg viewBox="0 0 ${safeW} ${safeH}" width="100%" style="background:transparent;display:block;">${shapes.join('')}</svg></div><figcaption>${escapeHtml(project.name)}</figcaption></figure>`;
  }
  return `<figure class="vsl-animation"><style>${styles.join(' ')}</style><svg viewBox="0 0 ${safeW} ${safeH}" width="100%" style="max-width:${safeW}px;background:${safeBg};border-radius:10px;display:block;">${shapes.join('')}</svg><figcaption>${escapeHtml(project.name)}</figcaption></figure>`;
}

export function buildOpenStreetMapEmbedUrl(lat: number, lng: number, zoom = 14): { embedUrl: string; viewUrl: string } {
  const safeLat = Math.max(-85, Math.min(85, Number.isFinite(lat) ? lat : 47.3724));
  const safeLng = Math.max(-180, Math.min(180, Number.isFinite(lng) ? lng : 8.5423));
  const safeZoom = Math.max(2, Math.min(19, Math.round(Number.isFinite(zoom) ? zoom : 14)));
  const delta = Math.max(0.002, Math.min(30, 360 / Math.pow(2, safeZoom + 2)));
  const left = Math.max(-180, safeLng - delta).toFixed(5);
  const right = Math.min(180, safeLng + delta).toFixed(5);
  const bottom = Math.max(-85, safeLat - delta * 0.65).toFixed(5);
  const top = Math.min(85, safeLat + delta * 0.65).toFixed(5);
  const latStr = safeLat.toFixed(5);
  const lngStr = safeLng.toFixed(5);
  return {
    embedUrl: `https://www.openstreetmap.org/export/embed.html?bbox=${left}%2C${bottom}%2C${right}%2C${top}&layer=mapnik&marker=${latStr}%2C${lngStr}`,
    viewUrl: `https://www.openstreetmap.org/?mlat=${latStr}&mlon=${lngStr}#map=${safeZoom}/${latStr}/${lngStr}`,
  };
}

export function renderChartBlockToStaticSvg(config: ChartBlockConfig): string {
  const type = config.chartType || 'bar';
  if (type === 'sankey') return renderSankeyChartSvg(config);
  if (type === 'chord') return renderChordChartSvg(config);
  if (type === 'worldmap') return renderWorldMapChartSvg(config);
  if (isUiArcSvgChartType(type)) return renderUiArcChartSvg(config);

  const W = 680;
  const H = Math.max(220, Math.min(460, config.heightPx || 320));
  const padL = 48;
  const padR = 24;
  const padT = 26;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const palette = ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#e11d48', '#8b5cf6'];
  const datasets = config.datasets?.length ? config.datasets : [];
  const labels = config.labels?.length ? config.labels : ['Q1', 'Q2', 'Q3', 'Q4'];

  const parts: string[] = [];

  if (type === 'pie' || type === 'doughnut' || type === 'polarArea') {
    const firstData = datasets[0]?.data || [];
    const values = labels.map((_, idx) => Math.max(0, Number(firstData[idx]) || 0));
    const total = values.reduce((s, v) => s + v, 0) || 1;
    const maxVal = Math.max(...values, 1);
    const cx = W * 0.36;
    const cy = H * 0.5;
    const outerR = Math.min(W * 0.28, H * 0.39);
    const innerR = type === 'doughnut' ? outerR * 0.54 : 0;

    let angle = -Math.PI / 2;
    values.forEach((v, idx) => {
      const slice = type === 'polarArea' ? (Math.PI * 2) / Math.max(1, values.length) : (v / total) * Math.PI * 2;
      const r = type === 'polarArea' ? Math.max(18, (v / maxVal) * outerR) : outerR;
      const a1 = angle;
      const a2 = angle + slice;
      angle = a2;
      const x1 = cx + r * Math.cos(a1);
      const y1 = cy + r * Math.sin(a1);
      const x2 = cx + r * Math.cos(a2);
      const y2 = cy + r * Math.sin(a2);
      const largeArc = slice > Math.PI ? 1 : 0;
      const color = palette[idx % palette.length];

      if (innerR > 0) {
        const ix1 = cx + innerR * Math.cos(a2);
        const iy1 = cy + innerR * Math.sin(a2);
        const ix2 = cx + innerR * Math.cos(a1);
        const iy2 = cy + innerR * Math.sin(a1);
        parts.push(
          `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${ix1.toFixed(1)} ${iy1.toFixed(1)} A ${innerR.toFixed(1)} ${innerR.toFixed(1)} 0 ${largeArc} 0 ${ix2.toFixed(1)} ${iy2.toFixed(1)} Z" fill="${color}" fill-opacity="0.88" stroke="#ffffff" stroke-width="2" />`
        );
      } else {
        parts.push(
          `<path d="M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${color}" fill-opacity="0.86" stroke="#ffffff" stroke-width="2" />`
        );
      }
      // Legend column on the right
      const ly = 42 + idx * 24;
      if (ly < H - 16) {
        parts.push(`<rect x="${Math.round(W * 0.68)}" y="${ly - 10}" width="12" height="12" rx="3" fill="${color}" />`);
        parts.push(
          `<text x="${Math.round(W * 0.68) + 18}" y="${ly}" font-size="12" fill="currentColor" opacity="0.85">${escapeHtml(labels[idx] || '')} (${v})</text>`
        );
      }
    });
  } else if (type === 'radar') {
    const cx = W * 0.5;
    const cy = H * 0.52;
    const radius = Math.min(W * 0.34, H * 0.36);
    const n = Math.max(3, labels.length);
    const allVals = datasets.flatMap((ds) => ds.data || []);
    const maxVal = Math.max(...allVals, 1);

    for (let ring = 1; ring <= 4; ring++) {
      const rr = (radius * ring) / 4;
      const ringPts = Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
        return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
      }).join(' ');
      parts.push(`<polygon points="${ringPts}" fill="none" stroke="currentColor" stroke-opacity="0.16" />`);
    }

    labels.forEach((lbl, i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
      const lx = cx + (radius + 18) * Math.cos(a);
      const ly = cy + (radius + 18) * Math.sin(a);
      parts.push(`<line x1="${cx}" y1="${cy}" x2="${(cx + radius * Math.cos(a)).toFixed(1)}" y2="${(cy + radius * Math.sin(a)).toFixed(1)}" stroke="currentColor" stroke-opacity="0.15" />`);
      parts.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="11" text-anchor="middle" fill="currentColor" opacity="0.8">${escapeHtml(lbl)}</text>`);
    });

    datasets.forEach((ds, dIdx) => {
      const color = ds.color || palette[dIdx % palette.length];
      const pts = labels
        .map((_, i) => {
          const val = Math.max(0, Number(ds.data?.[i]) || 0);
          const rr = (val / maxVal) * radius;
          const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
          return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
        })
        .join(' ');
      parts.push(`<polygon points="${pts}" fill="${escapeHtml(color)}" fill-opacity="0.22" stroke="${escapeHtml(color)}" stroke-width="2.2" />`);
    });
  } else if (type === 'scatter' || type === 'bubble') {
    const allPts = datasets.flatMap((ds) =>
      ds.points && ds.points.length
        ? ds.points
        : (ds.data || []).map((y, idx) => ({ x: idx + 1, y, r: 8 }))
    );
    const maxX = Math.max(...allPts.map((p) => p.x), 10);
    const maxY = Math.max(...allPts.map((p) => p.y), 10);
    if (config.showGrid !== false) {
      for (let g = 0; g <= 4; g++) {
        const gy = padT + (plotH * g) / 4;
        parts.push(`<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="currentColor" stroke-opacity="0.12" />`);
      }
    }
    parts.push(`<line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="currentColor" stroke-opacity="0.3" />`);
    parts.push(`<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="currentColor" stroke-opacity="0.3" />`);

    datasets.forEach((ds, dIdx) => {
      const color = ds.color || palette[dIdx % palette.length];
      const pts = ds.points && ds.points.length ? ds.points : (ds.data || []).map((y, idx) => ({ x: idx + 1, y, r: 7 }));
      pts.forEach((pt) => {
        const px = padL + (Math.max(0, pt.x) / maxX) * plotW;
        const py = H - padB - (Math.max(0, pt.y) / maxY) * plotH;
        const rad = type === 'bubble' ? Math.max(5, Math.min(28, Number(pt.r) || 10)) : 5.5;
        parts.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${rad}" fill="${escapeHtml(color)}" fill-opacity="0.65" stroke="${escapeHtml(color)}" stroke-width="1.5" />`);
      });
    });
  } else {
    // bar, line, area, mixed
    const allVals = datasets.flatMap((ds) => ds.data || []);
    const maxVal = Math.max(...allVals, 1);
    const n = Math.max(1, labels.length);
    if (config.showGrid !== false) {
      for (let g = 0; g <= 4; g++) {
        const gy = padT + (plotH * g) / 4;
        const tickVal = Math.round(maxVal * (1 - g / 4));
        parts.push(`<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="currentColor" stroke-opacity="0.12" />`);
        parts.push(`<text x="${padL - 8}" y="${gy + 4}" font-size="10.5" text-anchor="end" fill="currentColor" opacity="0.65">${tickVal}</text>`);
      }
    }
    labels.forEach((lbl, idx) => {
      const lx = padL + ((idx + 0.5) * plotW) / n;
      parts.push(`<text x="${lx.toFixed(1)}" y="${H - 16}" font-size="11" text-anchor="middle" fill="currentColor" opacity="0.75">${escapeHtml(lbl)}</text>`);
    });

    const barDatasets = datasets.filter((ds, idx) =>
      type === 'bar' || (type === 'mixed' && (ds.seriesType || (idx === 0 ? 'bar' : 'line')) === 'bar')
    );
    const groupW = (plotW / n) * 0.72;
    const barW = Math.max(8, groupW / Math.max(1, barDatasets.length));

    datasets.forEach((ds, dIdx) => {
      const color = ds.color || palette[dIdx % palette.length];
      const seriesMode =
        type === 'mixed'
          ? ds.seriesType || (dIdx === 0 ? 'bar' : 'line')
          : type;

      if (seriesMode === 'bar') {
        const bIdx = Math.max(0, barDatasets.indexOf(ds));
        labels.forEach((_, idx) => {
          const val = Math.max(0, Number(ds.data?.[idx]) || 0);
          const bh = (val / maxVal) * plotH;
          const bx = padL + (idx * plotW) / n + (plotW / n - groupW) / 2 + bIdx * barW;
          const by = H - padB - bh;
          parts.push(`<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${Math.max(4, barW - 3).toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${escapeHtml(color)}" fill-opacity="0.88" />`);
        });
      } else {
        const coords = labels.map((_, idx) => {
          const val = Math.max(0, Number(ds.data?.[idx]) || 0);
          const x = padL + ((idx + 0.5) * plotW) / n;
          const y = H - padB - (val / maxVal) * plotH;
          return { x, y };
        });
        const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
        if (seriesMode === 'area') {
          const first = coords[0];
          const last = coords[coords.length - 1];
          if (first && last) {
            parts.push(
              `<path d="${linePath} L ${last.x.toFixed(1)} ${(H - padB).toFixed(1)} L ${first.x.toFixed(1)} ${(H - padB).toFixed(1)} Z" fill="${escapeHtml(color)}" fill-opacity="0.2" />`
            );
          }
        }
        parts.push(`<path d="${linePath}" fill="none" stroke="${escapeHtml(color)}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" />`);
        coords.forEach((c) => {
          parts.push(`<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.8" fill="${escapeHtml(color)}" stroke="#ffffff" stroke-width="1.5" />`);
        });
      }
    });
  }

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Chart')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

export interface ResolvedGallerySlide {
  kind: 'image' | 'video';
  url: string;
  posterUrl?: string;
  alt: string;
  caption?: string;
  effects?: ImageEffectsConfig;
  muted?: boolean;
  loop?: boolean;
}

export function resolveGallerySlides(
  data: ContentBlock['data'],
  galleries: GalleryCollection[] = [],
  media: MediaItem[] = []
): {
  slides: ResolvedGallerySlide[];
  columns: 2 | 3 | 4;
  galleryName?: string;
} {
  if (data.galleryId) {
    const gallery = galleries.find((g) => g.id === data.galleryId);
    if (gallery) {
      const mediaMap = new Map(media.map((m) => [m.id, m]));
      const slides: ResolvedGallerySlide[] = gallery.mediaIds
        .map((id) => mediaMap.get(id))
        .filter((m): m is MediaItem => Boolean(m))
        .map((m) => ({
          kind: m.kind === 'video' || isVideoUrl(m.url) ? 'video' : 'image',
          url: m.url,
          posterUrl: m.posterUrl,
          alt: m.alt || m.title,
          caption: m.caption || m.title,
          effects: m.effects,
        }));
      return {
        slides,
        columns: data.columns || gallery.columns || 3,
        galleryName: gallery.name,
      };
    }
  }
  const mediaByUrl = new Map(media.map((m) => [m.url, m]));
  return {
    slides: (data.images || []).map((item) => {
      const matched = mediaByUrl.get(item.url);
      const kind: 'image' | 'video' =
        item.kind === 'video' || matched?.kind === 'video' || isVideoUrl(item.url)
          ? 'video'
          : 'image';
      return {
        kind,
        url: item.url,
        posterUrl: item.posterUrl || matched?.posterUrl,
        alt: item.alt || matched?.alt || matched?.title || '',
        caption: item.caption || matched?.caption || '',
        effects: matched?.effects,
        muted: item.muted,
        loop: item.loop,
      };
    }),
    columns: data.columns || 3,
  };
}

export interface RenderBlocksOptions {
  resolveAssetUrl?: (url: string) => string;
  includedBlockTypes?: ContentBlockType[];
  publishedPosts?: PostEntry[];
  publishedPages?: PageEntry[];
  menus?: MenuCollection[];
  authors?: AuthorItem[];
  categories?: CategoryItem[];
  pollLedger?: Record<string, PollLedgerEntry>;
  relativePrefix?: string;
}

export function renderBlocksToStaticHtml(
  blocks: ContentBlock[],
  animations: AnimationProject[] = [],
  galleries: GalleryCollection[] = [],
  media: MediaItem[] = [],
  options: RenderBlocksOptions = {}
): string {
  const mediaByUrl = new Map(media.map((m) => [m.url, m]));
  const mapUrl = (u?: string) => {
    const raw = u || '';
    const mapped = options.resolveAssetUrl ? options.resolveAssetUrl(raw) : raw;
    return sanitizeMediaUrl(mapped);
  };
  const allowedTypes = options.includedBlockTypes ? new Set(options.includedBlockTypes) : null;

  const wrapWithBlockFrame = (block: ContentBlock, innerHtml: string): string => {
    if (!innerHtml) return '';
    if (!block.data.blockFrame?.enabled) return innerHtml;
    const frame = normalizeBlockFrame(block.data.blockFrame);
    const widthPct = frame.widthPct;
    const maxW = frame.maxWidthPx || 1140;
    const minH = frame.minHeightPx || 0;
    const marginStyle =
      frame.align === 'left'
        ? 'margin-left:0;margin-right:auto'
        : frame.align === 'right'
        ? 'margin-left:auto;margin-right:0'
        : 'margin-left:auto;margin-right:auto';
    const styleStr = `width:${widthPct}%;max-width:${maxW}px;${minH > 0 ? `min-height:${minH}px;` : ''}${marginStyle}`;
    const handleHtml = frame.interactiveResize
      ? `<button type="button" class="vsl-resize-handle" data-vsl-resize-handle="true" aria-label="Drag to resize block width" title="Drag horizontally to resize"><span></span></button>`
      : '';
    return `<div class="vsl-block-frame${frame.interactiveResize ? ' is-user-resizable' : ''}" data-vsl-resizable="${frame.interactiveResize ? 'true' : 'false'}" data-min-w="240" data-max-w="${maxW}" style="${styleStr}">${innerHtml}${handleHtml}</div>`;
  };

  return blocks
    .filter((b) => (!allowedTypes ? true : allowedTypes.has(b.type)))
    .map((block, blockIdx) => {
      const d = block.data;
      const scrollAttr =
        d.scrollEffect && d.scrollEffect !== 'none'
          ? ` data-vsl-scroll="${escapeHtml(d.scrollEffect)}" data-vsl-delay="${Math.min(400, blockIdx * 60)}"`
          : '';
      const rawHtml = (() => {
      switch (block.type) {
        case 'heading': {
          const level = d.level === 3 || d.level === 4 ? d.level : 2;
          return `<h${level}${scrollAttr}>${escapeHtml(d.text || '')}</h${level}>`;
        }
        case 'paragraph':
          return `<p${scrollAttr}>${escapeHtml(d.text || '')}</p>`;
        case 'image': {
          const fx = d.imageEffects || mediaByUrl.get(d.url || '')?.effects;
          const filterCss = buildImageFilterCss(fx);
          const clipCss = buildGeometricClipPath(fx?.geometricMask);
          const styleParts: string[] = [];
          if (filterCss !== 'none') styleParts.push(`filter:${filterCss}`);
          if (clipCss !== 'none') styleParts.push(`clip-path:${clipCss}`);
          const imgStyle = styleParts.length > 0 ? ` style="${escapeHtml(styleParts.join(';'))}"` : '';
          const pixelCfg = d.pixelAnimation?.enabled
            ? normalizePixelImageConfig(d.pixelAnimation)
            : null;
          const chromaticCfg = d.chromaticEffect?.enabled
            ? normalizeChromaticImage(d.chromaticEffect)
            : null;
          const wrapClasses = [
            'vsl-fx-wrap',
            clipCss !== 'none' ? 'vsl-fx-masked' : '',
            pixelCfg ? 'vsl-pixel-img-wrap' : '',
            pixelCfg?.grayscaleAnimation ? 'has-pixel-gray' : '',
            chromaticCfg ? 'vsl-chromatic-wrap' : '',
            chromaticCfg?.trigger === 'always' ? 'is-chromatic-always' : '',
            chromaticCfg?.displacementWave ? 'has-chromatic-wave' : '',
            chromaticCfg?.glowOnHover ? 'has-chromatic-glow' : '',
            getImageHoverClass(fx?.hoverEffect),
            getImageFrameClass(fx?.frame),
          ]
            .filter(Boolean)
            .join(' ');
          const parallaxAttr = fx?.hoverEffect === 'parallax' ? ' data-vsl-img-parallax="true"' : '';
          const vig =
            fx && fx.vignette > 0 && clipCss === 'none'
              ? `<span style="position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 ${Math.round(fx.vignette * 1.4)}px rgba(0,0,0,${(fx.vignette / 100).toFixed(2)})"></span>`
              : '';
          const imgSrc = escapeHtml(mapUrl(d.url));
          const figureCls = d.fullWidth ? 'vsl-figure vsl-full-width-media' : 'vsl-figure';
          const autoParallaxCfg = d.autoParallax?.enabled
            ? normalizeImgAutoParallaxConfig(d.autoParallax)
            : null;
          const vfxCfg = d.vfxEffect?.enabled
            ? normalizeVfxImageEffect(d.vfxEffect)
            : null;
          if (vfxCfg && imgSrc) {
            const baseImg = `<img src="${imgSrc}" alt="${escapeHtml(d.alt || '')}" loading="lazy" decoding="async"${imgStyle} />`;
            const renderedBase = autoParallaxCfg ? wrapImgWithAutoParallax(baseImg, autoParallaxCfg) : baseImg;
            const vfxSpan = renderVfxImageStaticHtml({
              imgHtml: renderedBase,
              cfg: vfxCfg,
              wrapClasses,
              parallaxAttr,
              vigHtml: vig,
            });
            return `<figure class="${figureCls}"${scrollAttr}>${vfxSpan}${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
          }
          if (chromaticCfg && imgSrc) {
            const rad = (chromaticCfg.angleDeg * Math.PI) / 180;
            const dx = (Math.cos(rad) * chromaticCfg.intensity).toFixed(1);
            const dy = (Math.sin(rad) * chromaticCfg.intensity).toFixed(1);
            const chrAttrs = ` data-vsl-chromatic="true" data-chromatic-trigger="${escapeHtml(chromaticCfg.trigger)}" data-chromatic-intensity="${chromaticCfg.intensity}" data-chromatic-tilt="${chromaticCfg.tilt3d ? 'true' : 'false'}" style="--vsl-chr-i:${chromaticCfg.intensity}px;--vsl-chr-dx:${dx}px;--vsl-chr-dy:${dy}px"`;
            const rgbChannels =
              `<span class="vsl-chr-layer is-r" aria-hidden="true"><img src="${imgSrc}" alt="" loading="lazy" decoding="async"${imgStyle} /></span>` +
              `<span class="vsl-chr-layer is-g" aria-hidden="true"><img src="${imgSrc}" alt="" loading="lazy" decoding="async"${imgStyle} /></span>` +
              `<span class="vsl-chr-layer is-b" aria-hidden="true"><img src="${imgSrc}" alt="" loading="lazy" decoding="async"${imgStyle} /></span>`;
            const baseImg = `<img class="vsl-chr-base" src="${imgSrc}" alt="${escapeHtml(d.alt || '')}" loading="lazy" decoding="async"${imgStyle} />`;
            const renderedBase = autoParallaxCfg ? wrapImgWithAutoParallax(baseImg, autoParallaxCfg) : baseImg;
            return `<figure class="${figureCls}"${scrollAttr}><span class="${wrapClasses}"${parallaxAttr}${chrAttrs}>${renderedBase}${rgbChannels}${vig}</span>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
          }
          if (pixelCfg && imgSrc) {
            const tiles = computePixelImageTiles(pixelCfg, block.id || imgSrc);
            const tilesHtml = tiles
              .map(
                (t) =>
                  `<span class="vsl-pixel-tile" aria-hidden="true" style="clip-path:${escapeHtml(t.clipPath)};--vsl-px-delay:${t.delayMs}ms"><img src="${imgSrc}" alt="" loading="lazy" decoding="async"${imgStyle} /></span>`
              )
              .join('');
            const pxDur = Math.max(240, Math.round(pixelCfg.maxDelayMs * 0.65));
            const pxAttrs = ` data-vsl-pixel-img="true" data-pixel-scroll="${pixelCfg.triggerOnScroll ? 'true' : 'false'}" style="--vsl-px-dur:${pxDur}ms;--vsl-px-color-dur:${pixelCfg.colorRevealMs}ms"`;
            return `<figure class="${figureCls}"${scrollAttr}><span class="${wrapClasses}"${parallaxAttr}${pxAttrs}><img class="vsl-pixel-base" src="${imgSrc}" alt="${escapeHtml(d.alt || '')}" loading="lazy" decoding="async"${imgStyle} />${tilesHtml}${vig}</span>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
          }
          const coreImg = `<img src="${imgSrc}" alt="${escapeHtml(d.alt || '')}" loading="lazy" decoding="async"${imgStyle} />`;
          const finalImg = autoParallaxCfg ? wrapImgWithAutoParallax(coreImg, autoParallaxCfg) : coreImg;
          return `<figure class="${figureCls}"${scrollAttr}><span class="${wrapClasses}"${parallaxAttr}>${finalImg}${vig}</span>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
        }
        case 'gallery': {
          const resolved = resolveGallerySlides(d, galleries, media);
          const playBadgeSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>`;
          const itemsHtml = resolved.slides
            .filter((item) => Boolean(item.url && item.url.trim()))
            .map((item) => {
              const filterCss = buildImageFilterCss(item.effects);
              const clipCss = buildGeometricClipPath(item.effects?.geometricMask);
              const styleParts: string[] = [];
              if (filterCss !== 'none') styleParts.push(`filter:${filterCss}`);
              if (clipCss !== 'none') styleParts.push(`clip-path:${clipCss}`);
              const mediaStyle = styleParts.length > 0 ? ` style="${escapeHtml(styleParts.join(';'))}"` : '';
              const extraClasses = [
                'vsl-lightbox-item',
                'vsl-fx-wrap',
                item.kind === 'video' ? 'vsl-gallery-video-item' : '',
                getImageHoverClass(item.effects?.hoverEffect),
                getImageFrameClass(item.effects?.frame),
              ]
                .filter(Boolean)
                .join(' ');
              const safeUrl = escapeHtml(mapUrl(item.url));
              const safePoster = item.posterUrl ? escapeHtml(mapUrl(item.posterUrl)) : '';
              const caption = item.caption || item.alt || '';

              if (item.kind === 'video') {
                const thumbMarkup = safePoster
                  ? `<img src="${safePoster}" alt="${escapeHtml(item.alt || caption || 'Video thumbnail')}" loading="lazy" decoding="async"${mediaStyle} />`
                  : `<video src="${safeUrl}" muted playsinline preload="metadata"${item.loop ? ' loop' : ''}${mediaStyle}></video>`;
                return `<a href="${safeUrl}" class="${extraClasses}" data-media-kind="video"${safePoster ? ` data-poster="${safePoster}"` : ''} data-caption="${escapeHtml(caption)}">${thumbMarkup}<span class="vsl-gallery-play-badge" aria-hidden="true">${playBadgeSvg}</span><span class="vsl-gallery-type-tag">VIDEO</span>${caption ? `<span class="vsl-gallery-cap">${escapeHtml(caption)}</span>` : ''}</a>`;
              }

              return `<a href="${safeUrl}" class="${extraClasses}" data-media-kind="image" data-caption="${escapeHtml(caption)}"><img src="${safeUrl}" alt="${escapeHtml(item.alt || caption)}" loading="lazy" decoding="async"${mediaStyle} />${caption ? `<span class="vsl-gallery-cap">${escapeHtml(caption)}</span>` : ''}</a>`;
            })
            .join('');
          const titleAttr = resolved.galleryName ? ` data-gallery-name="${escapeHtml(resolved.galleryName)}"` : '';
          return `<div class="vsl-gallery" data-vsl-lightbox="true" data-columns="${resolved.columns}"${titleAttr}${scrollAttr} style="grid-template-columns:repeat(${resolved.columns},minmax(0,1fr))">${itemsHtml}</div>`;
        }
        case 'flex_gallery': {
          const slides = (d.flexSlides || []).filter((s) => Boolean(s.url));
          if (slides.length === 0) return '';
          const height = Math.max(260, Math.min(720, Number(d.flexHeightPx) || 440));
          const panels = slides
            .map((slide, idx) => {
              const safeImg = escapeHtml(mapUrl(slide.url));
              const activeCls = idx === 0 ? ' is-active' : '';
              return `<div class="vsl-flex-panel${activeCls}" tabindex="0" role="button" aria-expanded="${idx === 0 ? 'true' : 'false'}"><img src="${safeImg}" alt="${escapeHtml(slide.alt || slide.title)}" class="vsl-flex-panel-img" loading="lazy" decoding="async" /><div class="vsl-flex-panel-overlay"><span class="vsl-flex-panel-index">${String(idx + 1).padStart(2, '0')}</span><div class="vsl-flex-panel-copy"><h3>${escapeHtml(slide.title)}</h3>${slide.subtitle ? `<p>${escapeHtml(slide.subtitle)}</p>` : ''}</div></div></div>`;
            })
            .join('');
          return `<div class="vsl-flex-gallery" data-vsl-flex-gallery="true" style="--vsl-flex-height:${height}px"${scrollAttr}>${panels}</div>`;
        }
        case 'grid_mosaic': {
          const tiles = (d.mosaicTiles || []).filter((t) => Boolean(t.url));
          if (tiles.length === 0) return '';
          const cols = d.mosaicColumns || 4;
          const gap = Math.max(4, Math.min(36, Number(d.mosaicGapPx) || 14));
          const rowH = Math.max(110, Math.min(340, Number(d.mosaicRowHeightPx) || 180));
          const isPackery = Boolean(d.mosaicDraggableMasonry);
          const isFullWidth = Boolean(d.mosaicFullWidth);
          const visitorDrag = isPackery && d.mosaicAllowVisitorDrag !== false;
          const stampFirst = isPackery && Boolean(d.mosaicStampFirst);
          const html = tiles
            .map((tile, tIdx) => {
              const safeImg = escapeHtml(mapUrl(tile.url));
              const cSpan = Math.max(1, Math.min(cols, Number(tile.colSpan) || 1));
              const rSpan = Math.max(1, Math.min(2, Number(tile.rowSpan) || 1));
              const isStamped = stampFirst && tIdx === 0;
              const dragAttrs = visitorDrag && !isStamped ? ' draggable="true" data-packery-tile="true"' : isStamped ? ' data-packery-stamped="true"' : '';
              const dragBadge =
                visitorDrag && !isStamped
                  ? '<span class="vsl-packery-handle" aria-hidden="true" title="Drag tile to reorder">⋮⋮</span>'
                  : isStamped
                    ? '<span class="vsl-packery-pin" aria-hidden="true">PINNED</span>'
                    : '';
              return `<a href="${safeImg}" class="vsl-mosaic-tile vsl-lightbox-item${isStamped ? ' is-stamped' : ''}" data-media-kind="image" data-tile-id="${escapeHtml(tile.id || `tile-${tIdx}`)}" data-caption="${escapeHtml(tile.caption || tile.alt)}"${dragAttrs} style="grid-column:span ${cSpan};grid-row:span ${rSpan}">${dragBadge}<img src="${safeImg}" alt="${escapeHtml(tile.alt || tile.caption || '')}" loading="lazy" decoding="async" />${tile.caption ? `<span class="vsl-mosaic-cap">${escapeHtml(tile.caption)}</span>` : ''}</a>`;
            })
            .join('');
          const packeryBar = visitorDrag
            ? `<div class="vsl-packery-toolbar${isFullWidth ? ' is-full-width' : ''}"><span>Packery Draggable Masonry · Drag tiles to rearrange</span><button type="button" class="vsl-packery-reset" data-vsl-packery-reset="true">Reset Order</button></div>`
            : '';
          return `${packeryBar}<div class="vsl-mosaic-grid${isPackery ? ' is-packery' : ''}${visitorDrag ? ' is-packery-draggable' : ''}${isFullWidth ? ' is-full-width' : ''}" data-vsl-lightbox="true"${isFullWidth ? ' data-mosaic-full-width="true"' : ''}${isPackery ? ` data-vsl-packery="true" data-packery-drag="${visitorDrag ? 'true' : 'false'}" data-packery-stamp="${stampFirst ? 'true' : 'false'}"` : ''} style="--vsl-mosaic-cols:${cols};--vsl-mosaic-gap:${gap}px;--vsl-mosaic-row:${rowH}px"${scrollAttr}>${html}</div>`;
        }
        case 'timeline': {
          const items = d.timelineItems || [];
          if (items.length === 0) return '';
          const orient = d.timelineOrientation === 'horizontal' ? 'horizontal' : 'vertical';
          const scrollable = Boolean(d.timelineScrollable);
          const maxH = Math.max(240, Math.min(900, Number(d.timelineMaxHeightPx) || 440));
          const styleAttr =
            scrollable && orient === 'vertical'
              ? ` style="max-height:${maxH}px;overflow-y:auto"`
              : '';
          const itemsHtml = items
            .map((item) => {
              const imgHtml = item.imageUrl
                ? `<img class="vsl-timeline-img" src="${escapeHtml(mapUrl(item.imageUrl))}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" />`
                : '';
              return `<article class="vsl-timeline-item"><div class="vsl-timeline-dot" aria-hidden="true"></div><div class="vsl-timeline-card"><div class="vsl-timeline-head"><span class="vsl-timeline-date">${escapeHtml(item.date)}</span>${item.badge ? `<span class="vsl-timeline-badge">${escapeHtml(item.badge)}</span>` : ''}</div><h3 class="vsl-timeline-title">${escapeHtml(item.title)}</h3>${item.subtitle ? `<p class="vsl-timeline-sub">${escapeHtml(item.subtitle)}</p>` : ''}<p class="vsl-timeline-desc">${escapeHtml(item.description)}</p>${imgHtml}</div></article>`;
            })
            .join('');
          return `<div class="vsl-timeline vsl-timeline-${orient}${scrollable ? ' vsl-timeline-scrollable' : ''}"${styleAttr}${scrollAttr}>${itemsHtml}</div>`;
        }
        case 'visual_timeline': {
          const items = d.visualTimelineItems || [];
          if (items.length === 0) return '';
          const layout = d.visualTimelineLayout || 'alternating';
          const accent = sanitizeCssColor(d.visualTimelineAccent, '#2563eb');
          const showProgress = d.visualTimelineShowProgress !== false;
          const headerHtml =
            d.visualTimelineTitle || d.visualTimelineSubtitle
              ? `<header class="vsl-vtl-header">${d.visualTimelineTitle ? `<h3>${escapeHtml(d.visualTimelineTitle)}</h3>` : ''}${d.visualTimelineSubtitle ? `<p>${escapeHtml(d.visualTimelineSubtitle)}</p>` : ''}</header>`
              : '';
          const navHtml =
            layout === 'horizontal-cards'
              ? `<div class="vsl-vtl-controls"><button type="button" class="vsl-vtl-nav-btn" data-vsl-vtl-prev="true" aria-label="Scroll timeline left">← Prev</button><button type="button" class="vsl-vtl-nav-btn" data-vsl-vtl-next="true" aria-label="Scroll timeline right">Next →</button></div>`
              : '';
          const itemsHtml = items
            .map((item, idx) => {
              const itemAccent = item.accentColor ? sanitizeCssColor(item.accentColor, accent) : accent;
              const imgHtml = item.imageUrl
                ? `<div class="vsl-vtl-media"><img src="${escapeHtml(mapUrl(item.imageUrl))}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" /></div>`
                : '';
              const linkHtml =
                item.linkUrl && item.linkUrl.trim()
                  ? `<a class="vsl-vtl-link" href="${escapeHtml(sanitizeUrl(item.linkUrl))}">${escapeHtml(item.linkLabel || 'Explore milestone')} →</a>`
                  : '';
              const sideCls = idx % 2 === 0 ? ' is-left' : ' is-right';
              const hiCls = item.highlight ? ' is-highlight' : '';
              return `<article class="vsl-vtl-item${sideCls}${hiCls}" style="--vtl-item-accent:${escapeHtml(itemAccent)}" data-vsl-vtl-item="true"><div class="vsl-vtl-node" aria-hidden="true"><span>${String(idx + 1).padStart(2, '0')}</span></div><div class="vsl-vtl-card">${imgHtml}<div class="vsl-vtl-body"><div class="vsl-vtl-meta"><span class="vsl-vtl-date">${escapeHtml(item.date)}</span>${item.badge ? `<span class="vsl-vtl-badge">${escapeHtml(item.badge)}</span>` : ''}</div><h4 class="vsl-vtl-title">${escapeHtml(item.title)}</h4>${item.subtitle ? `<p class="vsl-vtl-sub">${escapeHtml(item.subtitle)}</p>` : ''}<p class="vsl-vtl-desc">${escapeHtml(item.description)}</p>${linkHtml}</div></div></article>`;
            })
            .join('');
          return `<section class="vsl-visual-timeline vsl-vtl-${escapeHtml(layout)}${showProgress ? ' has-progress' : ''}" data-vsl-visual-timeline="true" style="--vtl-accent:${escapeHtml(accent)}"${scrollAttr}>${headerHtml}${navHtml}<div class="vsl-vtl-track" data-vsl-vtl-track="true">${itemsHtml}</div></section>`;
        }
        case 'map': {
          const lat = typeof d.mapLat === 'number' ? d.mapLat : 47.3724;
          const lng = typeof d.mapLng === 'number' ? d.mapLng : 8.5423;
          const zoom = typeof d.mapZoom === 'number' ? d.mapZoom : 14;
          const height = Math.max(220, Math.min(720, Number(d.mapHeightPx) || 360));
          const label = d.mapLabel || 'Location Map';
          const { embedUrl, viewUrl } = buildOpenStreetMapEmbedUrl(lat, lng, zoom);
          return `<figure class="vsl-map-block"${scrollAttr}><iframe title="${escapeHtml(label)}" src="${escapeHtml(embedUrl)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" sandbox="allow-scripts allow-same-origin" style="width:100%;height:${height}px;border:0;display:block"></iframe><figcaption><span>${escapeHtml(label)}</span><a href="${escapeHtml(viewUrl)}" target="_blank" rel="noopener noreferrer">Open in OpenStreetMap ↗</a></figcaption></figure>`;
        }
        case 'charts': {
          const cfg = d.chartConfig;
          if (!cfg) return '';
          const sanitizedCfg: ChartBlockConfig = {
            ...cfg,
            datasets: (cfg.datasets || []).map((ds) => ({
              ...ds,
              color: sanitizeCssColor(ds.color, '#2563eb'),
            })),
            sankeyLinks: cfg.sankeyLinks?.map((l) => ({
              ...l,
              color: l.color ? sanitizeCssColor(l.color, '#2563eb') : undefined,
            })),
            chordNodes: cfg.chordNodes?.map((n) => ({
              ...n,
              color: n.color ? sanitizeCssColor(n.color, '#2563eb') : undefined,
            })),
            worldMapData: cfg.worldMapData?.map((r) => ({
              ...r,
              color: r.color ? sanitizeCssColor(r.color, '') : undefined,
            })),
            worldMapScaleColors: cfg.worldMapScaleColors
              ? [
                  sanitizeCssColor(cfg.worldMapScaleColors[0], '#bfdbfe'),
                  sanitizeCssColor(cfg.worldMapScaleColors[1], '#1d4ed8'),
                ]
              : undefined,
          };
          const svg = renderChartBlockToStaticSvg(sanitizedCfg);
          const safeJson = safeInlineJsonString(sanitizedCfg);
          const legendHtml =
            sanitizedCfg.legendPosition !== 'none' &&
            sanitizedCfg.chartType !== 'pie' &&
            sanitizedCfg.chartType !== 'doughnut' &&
            sanitizedCfg.chartType !== 'polarArea' &&
            !isAdvancedChartType(sanitizedCfg.chartType) &&
            !isUiArcSvgChartType(sanitizedCfg.chartType)
              ? `<div class="vsl-chart-legend">${sanitizedCfg.datasets
                  .map(
                    (ds) =>
                      `<span class="vsl-chart-legend-item"><i style="background:${escapeHtml(ds.color)}"></i>${escapeHtml(ds.label)}</span>`
                  )
                  .join('')}</div>`
              : '';
          return `<figure class="vsl-chart-block" data-vsl-chart-type="${escapeHtml(sanitizedCfg.chartType)}"${scrollAttr}><div class="vsl-chart-header">${sanitizedCfg.title ? `<h3>${escapeHtml(sanitizedCfg.title)}</h3>` : ''}${sanitizedCfg.subtitle ? `<p>${escapeHtml(sanitizedCfg.subtitle)}</p>` : ''}</div>${legendHtml}<div class="vsl-chart-canvas">${svg}</div><script type="application/json" class="vsl-chart-config">${safeJson}</script></figure>`;
        }
        case 'music_player': {
          const cfg = normalizeMusicPlayerConfig(d.musicPlayer, media);
          const resolvedTracks = cfg.tracks.map((trk) => ({
            ...trk,
            audioUrl: trk.audioUrl ? mapUrl(sanitizeStreamUrl(trk.audioUrl)) : '',
            coverUrl: trk.coverUrl ? mapUrl(sanitizeMediaUrl(trk.coverUrl)) : '',
          }));
          const resolvedRadio = {
            ...cfg.radio,
            streamUrl: cfg.radio.streamUrl ? sanitizeStreamUrl(cfg.radio.streamUrl) : '',
            fallbackHttpUrl: cfg.radio.fallbackHttpUrl
              ? sanitizeStreamUrl(cfg.radio.fallbackHttpUrl)
              : '',
            coverUrl: cfg.radio.coverUrl ? mapUrl(sanitizeMediaUrl(cfg.radio.coverUrl)) : '',
          };
          const resolvedConfig = {
            ...cfg,
            tracks: resolvedTracks,
            radio: resolvedRadio,
            customBackgroundUrl: cfg.customBackgroundUrl
              ? mapUrl(sanitizeMediaUrl(cfg.customBackgroundUrl))
              : '',
          };
          const bgStyle = buildMusicPlayerBackgroundStyle(resolvedConfig);
          const visibleTracks =
            resolvedConfig.mode === 'single' ? resolvedTracks.slice(0, 1) : resolvedTracks;
          const isInitialRadio = resolvedRadio.enabled && visibleTracks.length === 0;
          const firstTrack = visibleTracks[0];
          const initTitle = isInitialRadio
            ? resolvedRadio.stationName
            : firstTrack?.title || 'No Track Selected';
          const initArtist = isInitialRadio
            ? RADIO_PROTOCOL_LABELS[resolvedRadio.protocol]
            : firstTrack?.artist || 'Unknown Musician';
          const initAlbum = isInitialRadio
            ? resolvedRadio.genre || 'Live Broadcast'
            : firstTrack?.album || '';
          const initCover = isInitialRadio
            ? resolvedRadio.coverUrl || ''
            : firstTrack?.coverUrl || '';
          const initFormat = isInitialRadio
            ? resolvedRadio.bitrateLabel || `${resolvedRadio.protocol.toUpperCase()} LIVE`
            : firstTrack?.formatLabel || 'MP3 260 kbps';
          const initDuration = isInitialRadio ? 0 : firstTrack?.durationSec || 0;
          const initAudioSrc = isInitialRadio
            ? resolvedRadio.protocol === 'rtmp' && resolvedRadio.fallbackHttpUrl
              ? resolvedRadio.fallbackHttpUrl
              : resolvedRadio.streamUrl
            : firstTrack?.audioUrl || '';

          const safeJson = safeInlineJsonString({
            mode: resolvedConfig.mode,
            playlistTitle: resolvedConfig.playlistTitle,
            tracks: visibleTracks,
            radio: resolvedRadio,
            accent: bgStyle.accent,
            widthPx: resolvedConfig.widthPx,
            resizable: resolvedConfig.resizable,
            showTrackListByDefault: resolvedConfig.showTrackListByDefault,
            defaultShuffle: resolvedConfig.defaultShuffle,
            defaultLoopMode: resolvedConfig.defaultLoopMode,
            defaultVolume: resolvedConfig.defaultVolume,
            enableChromecast: resolvedConfig.enableChromecast,
          });

          const trackRowsHtml = visibleTracks
            .map(
              (trk, idx) =>
                `<button type="button" class="vsl-mp-track-row${idx === 0 && !isInitialRadio ? ' is-active' : ''}" data-mp-track-idx="${idx}" aria-label="Play ${escapeHtml(trk.title)} by ${escapeHtml(trk.artist)}"><span class="vsl-mp-track-thumb">${trk.coverUrl ? `<img src="${escapeHtml(trk.coverUrl)}" alt="${escapeHtml(trk.title)}" loading="lazy" decoding="async" />` : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'}</span><span class="vsl-mp-track-meta"><strong>${escapeHtml(trk.title)}</strong><span>${escapeHtml(trk.artist)}</span></span><span class="vsl-mp-track-dur">${trk.durationSec > 0 ? escapeHtml(formatAudioTime(trk.durationSec)) : '--:--'}</span></button>`
            )
            .join('');

          const radioRowHtml =
            resolvedRadio.enabled && resolvedRadio.streamUrl
              ? `<button type="button" class="vsl-mp-track-row vsl-mp-radio-row${isInitialRadio ? ' is-active' : ''}" data-mp-select-radio="true" aria-label="Switch to live radio ${escapeHtml(resolvedRadio.stationName)}"><span class="vsl-mp-track-thumb is-radio"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="2"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/><path d="M7.76 16.24a6 6 0 0 1 0-8.48"/><path d="M16.24 7.76a6 6 0 0 1 0 8.48"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg></span><span class="vsl-mp-track-meta"><strong>${escapeHtml(resolvedRadio.stationName)}</strong><span>${escapeHtml(RADIO_PROTOCOL_LABELS[resolvedRadio.protocol])}</span></span><span class="vsl-mp-live-pill">LIVE</span></button>`
              : '';

          const radioToggleHtml = resolvedRadio.enabled
            ? `<button type="button" class="vsl-mp-radio-switch${isInitialRadio ? ' is-active' : ''}" data-mp-toggle-radio="true" aria-label="Toggle live radio stream"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="2"/><path d="M7.76 16.24a6 6 0 0 1 0-8.48"/><path d="M16.24 7.76a6 6 0 0 1 0 8.48"/></svg><span data-mp-radio-btn-label="true">${isInitialRadio ? 'LIVE' : 'Radio'}</span></button>`
            : '';

          const tracksTabBtnHtml =
            resolvedConfig.mode === 'playlist'
              ? `<button type="button" role="tab" class="vsl-mp-tab" data-mp-tab="tracks" aria-selected="false" aria-label="Tracks List View"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg></button>`
              : '';

          const castBtnHtml = resolvedConfig.enableChromecast
            ? `<button type="button" class="vsl-mp-icon-btn" data-mp-cast="true" aria-label="Cast to Chromecast or AirPlay"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 16.1A5 5 0 0 1 5.9 20M2 12.05A9 9 0 0 1 9.95 20M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/><line x1="2" y1="20" x2="2.01" y2="20"/></svg></button>`
            : '';

          const resizeHandleHtml = resolvedConfig.resizable
            ? `<button type="button" class="vsl-mp-resize-handle" data-mp-resize="true" aria-label="Drag to resize music player" title="Drag horizontally to resize"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg></button>`
            : '';

          const coverImgHtml = initCover
            ? `<img data-mp-cover-img="true" src="${escapeHtml(initCover)}" alt="${escapeHtml(initTitle)} cover artwork" loading="lazy" decoding="async" />`
            : `<img data-mp-cover-img="true" src="" alt="" hidden />`;

          return `<section class="vsl-mp-shell" data-vsl-music-player="true" data-mp-tone="${escapeHtml(bgStyle.tone)}" style="--mp-width:${resolvedConfig.widthPx}px;--mp-min-h:${resolvedConfig.minHeightPx}px;--mp-accent:${escapeHtml(bgStyle.accent)};--mp-surface:${escapeHtml(bgStyle.surfaceOverlay)};background:${escapeHtml(bgStyle.background)}"${scrollAttr}>
  <audio class="vsl-mp-audio" data-mp-audio="true" preload="metadata"${initAudioSrc && !(isInitialRadio && resolvedRadio.protocol === 'rtmp' && !resolvedRadio.fallbackHttpUrl) ? ` src="${escapeHtml(initAudioSrc)}"` : ''}></audio>
  <div class="vsl-mp-glass">
    <div class="vsl-mp-topbar">
      <div class="vsl-mp-spacer" aria-hidden="true"></div>
      <div class="vsl-mp-tabs" role="tablist" aria-label="Music player views">
        <button type="button" role="tab" class="vsl-mp-tab is-active" data-mp-tab="player" aria-selected="true" aria-label="Now Playing View"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg></button>
        ${tracksTabBtnHtml}
        <button type="button" role="tab" class="vsl-mp-tab" data-mp-tab="info" aria-selected="false" aria-label="Music Information View"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg></button>
      </div>
      <div class="vsl-mp-top-right">${radioToggleHtml}</div>
    </div>

    <div class="vsl-mp-layout" data-mp-layout="true">
      <div class="vsl-mp-main">
        <div class="vsl-mp-pane" data-mp-pane="player">
          <div class="vsl-mp-cover-wrap">
            <div class="vsl-mp-cover-box">
              ${coverImgHtml}
              <div class="vsl-mp-cover-fallback" data-mp-cover-fallback="true"${initCover ? ' hidden' : ''}><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></div>
              <span class="vsl-mp-cover-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none"/></svg></span>
            </div>
          </div>
          <div class="vsl-mp-meta-row">
            <div class="vsl-mp-meta-text">
              <h4 class="vsl-mp-title" data-mp-title="true">${escapeHtml(initTitle)}</h4>
              <p class="vsl-mp-artist" data-mp-artist="true">${escapeHtml(initArtist)}</p>
              <p class="vsl-mp-album" data-mp-album="true"${initAlbum ? '' : ' hidden'}>${escapeHtml(initAlbum)}</p>
            </div>
            <div class="vsl-mp-meta-actions">
              <button type="button" class="vsl-mp-icon-btn" data-mp-fav="true" aria-label="Favorite track" aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></button>
              <button type="button" class="vsl-mp-icon-btn" data-mp-share="true" aria-label="Share track link"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg></button>
              <button type="button" class="vsl-mp-icon-btn" data-mp-open-info="true" aria-label="Open track information"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button>
            </div>
          </div>
        </div>

        <div class="vsl-mp-pane vsl-mp-info-pane" data-mp-pane="info" hidden>
          <div class="vsl-mp-info-head">
            <h4 data-mp-info-title="true">${escapeHtml(initTitle)}</h4>
            <p data-mp-info-artist="true">${escapeHtml(initArtist)}</p>
          </div>
          <dl class="vsl-mp-info-grid">
            <div><dt>Source</dt><dd data-mp-info-source="true">${isInitialRadio ? escapeHtml(RADIO_PROTOCOL_LABELS[resolvedRadio.protocol]) : 'Media Library'}</dd></div>
            <div><dt>Format / Bitrate</dt><dd data-mp-info-format="true">${escapeHtml(initFormat)}</dd></div>
            <div><dt>Album / Stream</dt><dd data-mp-info-album="true">${escapeHtml(initAlbum || '—')}</dd></div>
            <div><dt>Genre</dt><dd data-mp-info-genre="true">${escapeHtml(isInitialRadio ? resolvedRadio.genre || 'Live Radio' : firstTrack?.genre || '—')}</dd></div>
          </dl>
          <p class="vsl-mp-info-notes" data-mp-info-notes="true">${escapeHtml(isInitialRadio ? resolvedRadio.description || '' : firstTrack?.notes || '')}</p>
        </div>

        <div class="vsl-mp-scrubber-wrap">
          <div class="vsl-mp-bar-track">
            <div class="vsl-mp-bar-fill" data-mp-bar-fill="true" style="width:0%"></div>
            <input type="range" class="vsl-mp-range" data-mp-scrubber="true" min="0" max="${Math.max(1, initDuration)}" step="0.1" value="0" aria-label="Seek playback position" />
          </div>
          <div class="vsl-mp-time-row">
            <span data-mp-elapsed="true">${isInitialRadio ? 'STANDBY' : '0:00'}</span>
            <span class="vsl-mp-format-badge" data-mp-format="true">${escapeHtml(initFormat)}</span>
            <span data-mp-remaining="true">${isInitialRadio ? escapeHtml(resolvedRadio.protocol.toUpperCase()) : escapeHtml(formatRemainingTime(0, initDuration))}</span>
          </div>
        </div>

        <div class="vsl-mp-notice" data-mp-notice="true" hidden></div>

        <div class="vsl-mp-transport">
          <button type="button" class="vsl-mp-ctrl-btn vsl-mp-seek-btn" data-mp-seek="-10" aria-label="Rewind 10 seconds"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg><span>10</span></button>
          <button type="button" class="vsl-mp-ctrl-btn" data-mp-prev="true" aria-label="Previous track"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><polygon points="19 20 9 12 19 4 19 20"/><rect x="5" y="4" width="2.5" height="16" rx="1"/></svg></button>
          <button type="button" class="vsl-mp-play-btn" data-mp-play="true" aria-label="Play audio"><svg data-mp-icon-play="true" viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><polygon points="7 4 20 12 7 20 7 4"/></svg><svg class="vsl-mp-is-hidden" data-mp-icon-pause="true" viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4.5" height="16" rx="1.2"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.2"/></svg></button>
          <button type="button" class="vsl-mp-ctrl-btn" data-mp-next="true" aria-label="Next track"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><polygon points="5 4 15 12 5 20 5 4"/><rect x="16.5" y="4" width="2.5" height="16" rx="1"/></svg></button>
          <button type="button" class="vsl-mp-ctrl-btn vsl-mp-seek-btn" data-mp-seek="10" aria-label="Forward 10 seconds"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg><span>10</span></button>
        </div>

        <div class="vsl-mp-utility">
          <div class="vsl-mp-util-group">
            <button type="button" class="vsl-mp-icon-btn${resolvedConfig.defaultShuffle ? ' is-active' : ''}" data-mp-shuffle="true" aria-label="Toggle random shuffle playlist" aria-pressed="${resolvedConfig.defaultShuffle ? 'true' : 'false'}"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg></button>
            <button type="button" class="vsl-mp-icon-btn${resolvedConfig.defaultLoopMode !== 'off' ? ' is-active' : ''}" data-mp-loop="true" aria-label="Loop mode: ${escapeHtml(resolvedConfig.defaultLoopMode)}" aria-pressed="${resolvedConfig.defaultLoopMode !== 'off' ? 'true' : 'false'}"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg><span class="vsl-mp-loop-badge" data-mp-loop-one="true"${resolvedConfig.defaultLoopMode === 'track' ? '' : ' hidden'}>1</span></button>
          </div>
          <div class="vsl-mp-util-group">
            ${castBtnHtml}
            <button type="button" class="vsl-mp-icon-btn" data-mp-mute="true" aria-label="Mute audio" aria-pressed="false"><svg data-mp-icon-vol="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg><svg class="vsl-mp-is-hidden" data-mp-icon-mute="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg></button>
            <input type="range" class="vsl-mp-vol-slider" data-mp-volume="true" min="0" max="1" step="0.02" value="${resolvedConfig.defaultVolume}" aria-label="Volume level" />
            <button type="button" class="vsl-mp-icon-btn" data-mp-more="true" aria-label="Toggle music information"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="12" r="0.8" fill="currentColor"/><circle cx="12" cy="12" r="0.8" fill="currentColor"/><circle cx="15.5" cy="12" r="0.8" fill="currentColor"/></svg></button>
          </div>
        </div>
      </div>

      <div class="vsl-mp-queue" data-mp-pane="tracks" hidden>
        <div class="vsl-mp-queue-head">
          <strong>${escapeHtml(resolvedConfig.playlistTitle || 'Songs')}</strong>
          <span>${visibleTracks.length} ${visibleTracks.length === 1 ? 'track' : 'tracks'}</span>
        </div>
        <div class="vsl-mp-queue-list">${trackRowsHtml}${radioRowHtml}</div>
      </div>
    </div>
  </div>

  <div class="vsl-mp-cast-dialog" data-mp-cast-dialog="true" role="dialog" aria-label="Chromecast and streaming options" hidden>
    <div class="vsl-mp-cast-head">
      <strong>Chromecast &amp; Streaming</strong>
      <button type="button" class="vsl-mp-icon-btn" data-mp-cast-close="true" aria-label="Close cast dialog">✕</button>
    </div>
    <p class="vsl-mp-cast-msg" data-mp-cast-msg="true">Select a Chromecast / AirPlay receiver in your browser menu or copy the stream URL below.</p>
    <div class="vsl-mp-cast-url-row">
      <code data-mp-cast-url="true">${escapeHtml(initAudioSrc)}</code>
      <button type="button" class="vsl-mp-cast-copy" data-mp-cast-copy="true">Copy URL</button>
    </div>
  </div>

  ${resizeHandleHtml}
  <script type="application/json" class="vsl-mp-config">${safeJson}</script>
  <noscript>${initAudioSrc ? `<audio controls preload="metadata" src="${escapeHtml(initAudioSrc)}"></audio>` : ''}</noscript>
</section>`;
        }
        case 'media': {
          const safeSrc = escapeHtml(mapUrl(d.url || ''));
          const mediaCls = d.fullWidth ? 'vsl-plyr-wrap vsl-full-width-media' : 'vsl-plyr-wrap';
          if (d.mediaType === 'audio') {
            return `<figure class="${mediaCls}"${scrollAttr}><audio controls preload="metadata" src="${safeSrc}"></audio>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
          }
          return `<figure class="${mediaCls}"${scrollAttr}><video controls playsinline preload="metadata" src="${safeSrc}"></video>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
        }
        case 'quote':
          return `<blockquote${scrollAttr}><p>${escapeHtml(d.text || '')}</p>${d.author ? `<cite>— ${escapeHtml(d.author)}</cite>` : ''}</blockquote>`;
        case 'code':
          return `<pre${scrollAttr}><code class="lang-${escapeHtml((d.language || 'text').replace(/[^a-zA-Z0-9_-]/g, ''))}">${escapeHtml(d.text || '')}</code></pre>`;
        case 'callout':
          return `<aside class="vsl-callout"${scrollAttr}><p>${escapeHtml(d.text || '')}</p></aside>`;
        case 'array_list': {
          const rows = (d.items || [])
            .map((it) => `<div><dt>${escapeHtml(it.label)}</dt><dd>${escapeHtml(it.value)}</dd></div>`)
            .join('');
          return `<dl class="vsl-array-list"${scrollAttr}>${rows}</dl>`;
        }
        case 'animation': {
          const project = animations.find((a) => a.id === d.animationId);
          return project ? `<div${scrollAttr}>${renderAnimationToStaticSvg(project)}</div>` : '';
        }
        case 'custom_file': {
          const rawFileUrl = String(d.fileUrl || '').trim();
          const resolvedFileUrl =
            rawFileUrl.startsWith('/api/media/') || rawFileUrl.startsWith('/src/assets/')
              ? mapUrl(rawFileUrl)
              : sanitizeUrl(rawFileUrl || '#');
          return `<p class="vsl-attachment"${scrollAttr}><a href="${escapeHtml(resolvedFileUrl || '#')}" download>${escapeHtml(d.fileName || 'Download attachment')}</a></p>`;
        }

        case 'hr_separator': {
          const cfg = normalizeHrSeparator(d.hrSeparator);
          const color = sanitizeCssColor(cfg.color, '#2563eb');
          const secondary = sanitizeCssColor(cfg.secondaryColor || '#06b6d4', '#06b6d4');
          const alignClass =
            cfg.align === 'left' ? ' is-left' : cfg.align === 'right' ? ' is-right' : ' is-center';
          const wrapStyle = `margin:${cfg.spacingY}px 0;`;
          const innerStyle = `width:${cfg.widthPct}%;--vsl-hr-color:${color};--vsl-hr-color-2:${secondary};--vsl-hr-h:${cfg.thicknessPx}px;`;
          const labelHtml = cfg.label
            ? `<span class="vsl-hr-label">${escapeHtml(cfg.label)}</span>`
            : '';
          if (cfg.style === 'wave') {
            return `<div class="vsl-hr-wrap vsl-hr-wave${alignClass}"${scrollAttr} style="${wrapStyle}"><div class="vsl-hr-inner" style="${innerStyle}"><svg viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8 Q 15 1, 30 8 T 60 8 T 90 8 T 120 8 T 150 8 T 180 8 T 210 8 T 240 8" fill="none" stroke="${escapeHtml(color)}" stroke-width="${Math.max(1.5, cfg.thicknessPx)}" stroke-linecap="round"/></svg>${labelHtml}</div></div>`;
          }
          if (cfg.style === 'ornament') {
            return `<div class="vsl-hr-wrap vsl-hr-ornament${alignClass}"${scrollAttr} style="${wrapStyle}"><div class="vsl-hr-inner" style="${innerStyle}"><span class="vsl-hr-line"></span><span class="vsl-hr-diamond" aria-hidden="true">◆</span>${labelHtml}<span class="vsl-hr-line"></span></div></div>`;
          }
          return `<div class="vsl-hr-wrap vsl-hr-${escapeHtml(cfg.style)}${alignClass}"${scrollAttr} style="${wrapStyle}"><div class="vsl-hr-inner" style="${innerStyle}">${
            cfg.label
              ? `<span class="vsl-hr-line"></span>${labelHtml}<span class="vsl-hr-line"></span>`
              : `<hr class="vsl-hr-rule" />`
          }</div></div>`;
        }

        case 'responsive_embed': {
          const cfg = normalizeResponsiveEmbed(d.responsiveEmbed);
          if (!isSafeHttpEmbedUrl(cfg.url)) return '';
          const ratioMap: Record<string, string> = {
            '16/9': '56.25%',
            '4/3': '75%',
            '1/1': '100%',
            '21/9': '42.857%',
            '9/16': '177.778%',
          };
          const padBottom = ratioMap[cfg.aspectRatio] || '56.25%';
          const styleBox =
            cfg.aspectRatio === 'custom'
              ? `height:${cfg.customHeightPx}px;padding-bottom:0;`
              : `padding-bottom:${padBottom};`;
          const radiusStyle = `border-radius:${cfg.rounded ? '12px' : '0px'};${cfg.bordered ? '' : 'border:0;'}`;
          return `<figure class="vsl-embed-figure"${scrollAttr} style="max-width:${cfg.maxWidthPx}px"><div class="vsl-embed-frame" style="${styleBox}${radiusStyle}"><iframe src="${escapeHtml(cfg.url)}" title="${escapeHtml(cfg.title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" allowfullscreen></iframe></div>${
            cfg.caption ? `<figcaption>${escapeHtml(cfg.caption)}</figcaption>` : ''
          }</figure>`;
        }

        case 'social_embed': {
          const cfg = normalizeSocialEmbed(d.socialEmbed);
          const resolved = resolveSocialEmbed(cfg);
          const themeCls = cfg.theme === 'dark' ? ' is-dark' : cfg.theme === 'light' ? ' is-light' : '';
          const safeLink = resolved.safeLinkUrl || '#';
          if (resolved.embedSrc) {
            const aspectMap: Record<string, string> = {
              '16/9': '56.25%',
              '4/3': '75%',
              '1/1': '100%',
              '9/16': '177.778%',
              '21/9': '42.857%',
            };
            const isAudioCard = resolved.embedKind === 'audio';
            const isPostCard = resolved.embedKind === 'post';
            const frameCls = isAudioCard
              ? `vsl-embed-frame is-audio is-platform-${escapeHtml(resolved.platform)}`
              : isPostCard
                ? `vsl-embed-frame is-post is-platform-${escapeHtml(resolved.platform)}`
                : `vsl-embed-frame is-video is-platform-${escapeHtml(resolved.platform)}`;
            const boxStyle = isAudioCard
              ? `height:${cfg.compact ? 152 : 232}px;padding-bottom:0;`
              : isPostCard
                ? `height:${cfg.compact ? Math.max(320, Math.round(resolved.preferredHeightPx * 0.8)) : resolved.preferredHeightPx}px;padding-bottom:0;`
                : `padding-bottom:${aspectMap[cfg.aspectRatio] || aspectMap[resolved.defaultAspect] || '56.25%'};`;
            const footerLinkHtml =
              isPostCard && resolved.safeLinkUrl
                ? `<div class="vsl-social-embed-meta"><a class="vsl-social-fallback-link" href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer">View original on ${escapeHtml(resolved.platformLabel)} →</a></div>`
                : '';
            return `<figure class="vsl-social-embed vsl-social-${escapeHtml(resolved.platform)}${themeCls}"${scrollAttr}><div class="${frameCls}" data-vsl-social-frame="${escapeHtml(resolved.platform)}" style="${boxStyle}"><iframe src="${escapeHtml(resolved.embedSrc)}" title="${escapeHtml(cfg.title || resolved.platformLabel)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>${footerLinkHtml}${
              cfg.excerpt ? `<figcaption>${escapeHtml(cfg.excerpt)}</figcaption>` : ''
            }</figure>`;
          }
          if (resolved.blueskyResolve) {
            const bskyHeight = cfg.compact ? 360 : resolved.preferredHeightPx;
            return `<figure class="vsl-social-embed vsl-social-bluesky${themeCls}" data-vsl-bsky-handle="${escapeHtml(resolved.blueskyResolve.handle)}" data-vsl-bsky-rkey="${escapeHtml(resolved.blueskyResolve.rkey)}" data-vsl-bsky-height="${bskyHeight}" data-vsl-bsky-title="${escapeHtml(cfg.title || 'Bluesky Post')}"${scrollAttr}><article class="vsl-social-card vsl-social-bluesky${themeCls}"><div class="vsl-social-card-head"><span class="vsl-social-badge" style="color:${escapeHtml(resolved.brandColor)}">${escapeHtml(resolved.platformLabel)}</span>${
              cfg.authorHandle ? `<span class="vsl-social-handle">${escapeHtml(cfg.authorHandle)}</span>` : ''
            }</div><div class="vsl-social-card-body"><h4>${escapeHtml(cfg.title || resolved.platformLabel)}</h4>${
              cfg.excerpt ? `<p>${escapeHtml(cfg.excerpt)}</p>` : ''
            }</div><div class="vsl-social-card-foot"><a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer">Open on ${escapeHtml(resolved.platformLabel)} →</a></div></article></figure>`;
          }
          return `<article class="vsl-social-card vsl-social-${escapeHtml(resolved.platform)}${themeCls}"${scrollAttr}><div class="vsl-social-card-head"><span class="vsl-social-badge" style="color:${escapeHtml(resolved.brandColor)}">${escapeHtml(resolved.platformLabel)}</span>${
            cfg.authorHandle ? `<span class="vsl-social-handle">${escapeHtml(cfg.authorHandle)}</span>` : ''
          }</div><div class="vsl-social-card-body"><h4>${escapeHtml(cfg.title || resolved.platformLabel)}</h4>${
            cfg.excerpt ? `<p>${escapeHtml(cfg.excerpt)}</p>` : ''
          }</div><div class="vsl-social-card-foot"><a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer">Open on ${escapeHtml(resolved.platformLabel)} →</a></div></article>`;
        }

        case 'cta_button': {
          const cfg = normalizeCtaButton(d.ctaButton);
          const safeHref = escapeHtml(sanitizeUrl(cfg.url || '#'));
          const textC = sanitizeCssColor(cfg.textColor, '#ffffff');
          const borderC = sanitizeCssColor(cfg.borderColor, '#1d4ed8');
          const depthC = sanitizeCssColor(cfg.depthColor || '#1e3a8a', '#1e3a8a');
          const gradEffect = cfg.useGradient ? cfg.gradientEffect || 'none' : 'none';
          const bgVal = buildCtaGradientCss(cfg, gradEffect === 'orbit');
          const beamMode = cfg.borderBeamMode || 'none';
          const hasBeam = beamMode !== 'none';
          const beamConic = hasBeam ? buildCtaBorderBeamConicCss(cfg) : 'none';
          const beamColor1 = sanitizeCssColor(cfg.borderBeamColor || '#38bdf8', '#38bdf8');
          const borderW = cfg.borderWidthPx ?? 1.5;
          const beamSize = cfg.borderBeamSizePx ?? 3;
          const beamSpeed = cfg.borderBeamSpeedSec ?? 3.2;
          const gradSpeed = cfg.gradientSpeedSec ?? 5;
          const gradAngle = cfg.gradientAngle ?? 135;
          const alignCls =
            cfg.align === 'center' ? ' is-center' : cfg.align === 'right' ? ' is-right' : ' is-left';
          const iconSize = cfg.size === 'sm' ? 14 : cfg.size === 'xl' ? 20 : cfg.size === 'lg' ? 18 : 16;
          const iconSvg = cfg.icon && cfg.icon !== 'none' ? renderCtaIconSvg(cfg.icon, iconSize) : '';
          const iconHtml = iconSvg
            ? `<span class="vsl-cta-icon" aria-hidden="true">${iconSvg}</span>`
            : '';
          const labelSpan = `<span>${escapeHtml(cfg.label)}${cfg.sublabel ? `<small class="vsl-cta-sub">${escapeHtml(cfg.sublabel)}</small>` : ''}</span>`;
          const innerContent = cfg.iconPosition === 'left' ? `${iconHtml}${labelSpan}` : `${labelSpan}${iconHtml}`;
          const rippleC = sanitizeCssColor(cfg.rippleColor || '#ffffff', '#ffffff');
          const classes = [
            'vsl-cta-btn',
            `vsl-cta-shape-${cfg.shape}`,
            `vsl-cta-size-${cfg.size}`,
            `vsl-cta-shadow-${cfg.shadow}`,
            `vsl-cta-anim-${cfg.animation}`,
            cfg.is3D ? 'is-3d' : '',
            cfg.rainbowEffect ? 'is-rainbow' : '',
            hasBeam ? `has-border-beam vsl-cta-beam-${beamMode}` : '',
            gradEffect !== 'none' ? `has-grad-fx vsl-cta-gefx-${gradEffect}` : '',
            cfg.rippleEffect ? 'has-ripple' : '',
            cfg.align === 'full' ? 'is-full' : '',
          ]
            .filter(Boolean)
            .join(' ');
          const targetAttr = cfg.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
          const rippleAttr = cfg.rippleEffect ? ' data-vsl-ripple="true"' : '';
          const styleAttr =
            `--vsl-cta-bg:${bgVal};` +
            `--vsl-cta-color:${textC};` +
            `--vsl-cta-border:${borderC};` +
            `--vsl-cta-border-w:${borderW}px;` +
            `--vsl-cta-depth:${depthC};` +
            `--vsl-cta-ripple:${rippleC};` +
            `--vsl-cta-grad-angle:${gradAngle}deg;` +
            `--vsl-cta-grad-speed:${gradSpeed}s;` +
            (hasBeam
              ? `--vsl-cta-beam-grad:${beamConic};--vsl-cta-beam-size:${beamSize}px;--vsl-cta-beam-speed:${beamSpeed}s;--vsl-cta-beam-glow:${beamColor1};`
              : '');
          const layersHtml =
            `<span class="vsl-cta-face" aria-hidden="true"></span>` +
            (hasBeam ? `<span class="vsl-cta-beam-ring" aria-hidden="true"></span>` : '') +
            `<span class="vsl-cta-content">${innerContent}</span>`;
          return `<div class="vsl-cta-wrap${alignCls}"${scrollAttr}><a href="${safeHref}" class="${classes}" style="${styleAttr}"${rippleAttr}${targetAttr}>${layersHtml}</a></div>`;
        }

        case 'share_buttons': {
          const cfg = normalizeShareButtons(d.shareButtons);
          const alignCls =
            cfg.align === 'center' ? ' is-center' : cfg.align === 'right' ? ' is-right' : ' is-left';
          const customTitle = cfg.customTitle || '';
          const customUrl = cfg.customUrl ? sanitizeUrl(cfg.customUrl) : '';
          const showLabels = cfg.layout !== 'icons-only';
          const useTransparentPill = cfg.transparentPillLogo !== false;
          const alpha = Math.max(0, Math.min(1, (cfg.pillOpacityPct ?? 18) / 100));
          const buttonsHtml = cfg.networks
            .map((net) => {
              const meta = SHARE_NETWORK_META[net];
              const label = meta ? meta.label : net;
              const brandHex = meta ? meta.color : sanitizeCssColor(cfg.accentColor, '#2563eb');
              const logoSvg = SHARE_NETWORK_SVGS[net] || '';
              const logoSpan = logoSvg ? `<span class="vsl-share-logo" aria-hidden="true">${logoSvg}</span>` : '';
              const textSpan = showLabels ? `<span class="vsl-share-text">${escapeHtml(label)}</span>` : '';
              const pillBg = useTransparentPill
                ? hexToRgba(cfg.style === 'brand' ? brandHex : sanitizeCssColor(cfg.accentColor, '#2563eb'), alpha)
                : '';
              const pillBorder = useTransparentPill
                ? hexToRgba(cfg.style === 'brand' ? brandHex : sanitizeCssColor(cfg.accentColor, '#2563eb'), Math.min(0.65, alpha + 0.24))
                : '';
              const styleParts: string[] = [];
              if (meta) styleParts.push(`--vsl-net-color:${escapeHtml(brandHex)}`);
              if (useTransparentPill) {
                styleParts.push(`--vsl-share-pill-bg:${pillBg}`);
                styleParts.push(`--vsl-share-pill-border:${pillBorder}`);
              }
              const btnColorStyle = styleParts.length ? ` style="${styleParts.join(';')}"` : '';
              const cls = `vsl-share-btn vsl-share-${escapeHtml(net)}${useTransparentPill ? ' is-transparent-pill' : ''}`;
              if (net === 'copy') {
                return `<button type="button" class="${cls}" data-vsl-share-copy="true" data-share-url="${escapeHtml(customUrl)}" aria-label="Copy page link"${btnColorStyle}>${logoSpan}${textSpan}</button>`;
              }
              if (net === 'native') {
                return `<button type="button" class="${cls}" data-vsl-share-native="true" data-share-title="${escapeHtml(customTitle)}" data-share-url="${escapeHtml(customUrl)}" aria-label="Share via device"${btnColorStyle}>${logoSpan}${textSpan}</button>`;
              }
              const href = buildShareHref(net, customUrl || 'https://verselio.studio', customTitle || 'Verselio Publication');
              return `<a href="${escapeHtml(href)}" class="${cls}" data-vsl-share-net="${escapeHtml(net)}" data-share-title="${escapeHtml(customTitle)}" data-share-url="${escapeHtml(customUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Share on ${escapeHtml(label)}"${btnColorStyle}>${logoSpan}${textSpan}</a>`;
            })
            .join('');
          const accent = sanitizeCssColor(cfg.accentColor, '#2563eb');
          return `<div class="vsl-share-bar vsl-share-layout-${escapeHtml(cfg.layout)} vsl-share-style-${escapeHtml(cfg.style)}${useTransparentPill ? ' has-transparent-pills' : ''}${alignCls}" data-vsl-share-bar="true"${scrollAttr} style="--vsl-share-accent:${accent};--vsl-share-pill-alpha:${alpha.toFixed(2)}">${
            cfg.heading ? `<span class="vsl-share-heading">${escapeHtml(cfg.heading)}</span>` : ''
          }<div class="vsl-share-list">${buttonsHtml}</div></div>`;
        }

        case 'qr_code': {
          const cfg = normalizeQrCodeConfig(d.qrCode);
          const resolvedCfg = cfg.logoUrl ? { ...cfg, logoUrl: mapUrl(cfg.logoUrl) } : cfg;
          const qrResult = renderQrCodeSvg(resolvedCfg, `vslqr-${block.id}`);
          const alignCls =
            cfg.align === 'left' ? ' is-left' : cfg.align === 'right' ? ' is-right' : ' is-center';
          const frameCls = `vsl-qr-frame-${escapeHtml(cfg.frameStyle)}`;
          const animCls = `vsl-qr-anim-${escapeHtml(cfg.animation)}`;
          const scanLineHtml =
            cfg.animation === 'scan-laser' ? '<span class="vsl-qr-scan-beam" aria-hidden="true"></span>' : '';
          const badgeHtml =
            cfg.frameStyle === 'badge-bottom' || cfg.frameStyle === 'ticket'
              ? `<div class="vsl-qr-frame-label">${escapeHtml(cfg.frameLabel || 'SCAN TO EXPLORE')}</div>`
              : '';
          return `<figure class="vsl-qr-wrap${alignCls}"${scrollAttr}><div class="vsl-qr-card ${frameCls} ${animCls}" data-vsl-qr-card="true" style="--vsl-qr-accent:${escapeHtml(sanitizeCssColor(cfg.eyeColor || cfg.fgColor, '#2563eb'))}"><div class="vsl-qr-stage">${qrResult.svg}${scanLineHtml}</div>${badgeHtml}${
            cfg.caption ? `<figcaption class="vsl-qr-caption">${escapeHtml(cfg.caption)}</figcaption>` : ''
          }<button type="button" class="vsl-qr-dl-btn" data-vsl-qr-download="true">Download QR (SVG)</button></div></figure>`;
        }

        case 'layout_grid': {
          const cfg = normalizeLayoutGrid(d.layoutGrid);
          const templateCols = cfg.columns.map((c) => `minmax(0, ${Math.max(1, c.weight)}fr)`).join(' ');
          const bg = cfg.backgroundColor
            ? `background:${sanitizeCssColor(cfg.backgroundColor, 'transparent')};`
            : '';
          const stackCls =
            cfg.stackBelowPx === 960
              ? 'vsl-stack-tablet'
              : cfg.stackBelowPx === 640
              ? 'vsl-stack-sm'
              : 'vsl-stack-mobile';
          const colsHtml = cfg.columns
            .map((col) => {
              const inner = renderBlocksToStaticHtml(col.blocks || [], animations, galleries, media, options);
              return `<div class="vsl-grid-col">${inner || '<div class="vsl-grid-empty"></div>'}</div>`;
            })
            .join('');
          return `<div class="vsl-layout-grid vsl-align-${escapeHtml(cfg.verticalAlign)} ${stackCls} vsl-surface-${escapeHtml(cfg.surface)}"${scrollAttr} style="--vsl-grid-cols:${templateCols};gap:${cfg.gapPx}px;padding:${cfg.paddingPx}px;${bg}">${colsHtml}</div>`;
        }

        case 'resizable_box': {
          const cfg = normalizeResizableBox(d.resizableBox);
          const inner = renderBlocksToStaticHtml(cfg.blocks || [], animations, galleries, media, options);
          const alignStyle =
            cfg.align === 'left'
              ? 'margin-left:0;margin-right:auto'
              : cfg.align === 'right'
              ? 'margin-left:auto;margin-right:0'
              : 'margin-left:auto;margin-right:auto';
          const toolbarHtml =
            cfg.allowVisitorResize || cfg.showSizePresets
              ? `<div class="vsl-rbox-bar"><span class="vsl-rbox-title">${escapeHtml(cfg.title || 'Resizable Container')}</span>${
                  cfg.showSizePresets
                    ? `<div class="vsl-rbox-presets" role="group" aria-label="Container width presets"><button type="button" data-vsl-rbox-width="50">50%</button><button type="button" data-vsl-rbox-width="75">75%</button><button type="button" data-vsl-rbox-width="100">100%</button></div>`
                    : ''
                }</div>`
              : '';
          const handleHtml = cfg.allowVisitorResize
            ? `<button type="button" class="vsl-resize-handle" data-vsl-resize-handle="true" aria-label="Drag to resize container width"><span></span></button>`
            : '';
          return `<section class="vsl-resizable-box vsl-rbox-surface-${escapeHtml(cfg.surface)}${cfg.allowVisitorResize ? ' is-user-resizable' : ''}" data-vsl-resizable="${cfg.allowVisitorResize ? 'true' : 'false'}" data-min-w="${cfg.minWidthPx}" data-max-w="${cfg.maxWidthPx}"${scrollAttr} style="width:${cfg.initialWidthPct}%;min-width:${Math.min(cfg.minWidthPx, 280)}px;max-width:${cfg.maxWidthPx}px;min-height:${cfg.initialHeightPx}px;padding:${cfg.paddingPx}px;${alignStyle}">${toolbarHtml}<div class="vsl-rbox-body">${inner}</div>${handleHtml}</section>`;
        }

        case 'asset_ticker': {
          const cfg = normalizeAssetTickerConfig(d.assetTicker);
          const designMeta = ASSET_TICKER_DESIGNS.find((x) => x.id === cfg.design) || ASSET_TICKER_DESIGNS[0];
          const visibleAssets = resolveDisplayedAssets(cfg);
          const isSingleDisplay = cfg.displayMode === 'single' || visibleAssets.length <= 1;
          const sentiment = computeOverallMarketSentiment(visibleAssets);
          const accent = sanitizeCssColor(cfg.accentColor || designMeta.accentDefault, '#2563eb');
          const defaultPeriod = cfg.defaultPeriod || '1M';
          const initialChartAsset =
            visibleAssets.find((a) => a.id === cfg.selectedChartAssetId) || visibleAssets[0];
          const isDarkTheme = designMeta.theme === 'dark';

          const safeConfigJson = safeInlineJsonString({
            enableLiveRefresh: cfg.enableLiveRefresh,
            refreshIntervalSec: cfg.refreshIntervalSec,
            animation: cfg.animation,
            speedSec: cfg.speedSec,
            currency: 'USD',
            showHistoricalChart: cfg.showHistoricalChart !== false,
            defaultPeriod,
            selectedAssetId: initialChartAsset?.id || '',
          });

          const renderAssetCard = (asset: (typeof visibleAssets)[number]) => {
            const drawdown = computeAthDrawdownPct(asset.priceUsd, asset.athUsd);
            const isUp = asset.change24hPct >= 0;
            const sparkSvg = renderSparklineSvg(asset.sparkline, isUp ? '#10b981' : '#f43f5e');
            const catLabel = getAssetCategoryLabel(asset.category);
            const isSelected = initialChartAsset && asset.id === initialChartAsset.id;
            const regimeHtml = cfg.showBullBearBadge
              ? `<span class="vsl-at-regime is-${asset.marketRegime}">${asset.marketRegime === 'bull' ? '▲ BULL' : asset.marketRegime === 'bear' ? '▼ BEAR' : '● PEG / NEUTRAL'}</span>`
              : '';
            const venueBadgeHtml =
              asset.category === 'crypto'
                ? `<span class="vsl-at-mic vsl-at-mic-crypto" title="Digital Asset / Crypto Token">CRYPTO</span>`
                : asset.mic
                  ? `<span class="vsl-at-mic" title="ISO 10383 Bank Market Identifier Code">${escapeHtml(asset.mic)}</span>`
                  : '';
            const cgId =
              asset.category === 'bank-equity'
                ? ''
                : asset.coingeckoId || resolveCatalogCoinGeckoId(asset.symbol);
            const metricsHtml = [
              cfg.showMarketCap
                ? `<div><dt>Mkt Cap</dt><dd data-at-mcap="true">${escapeHtml(formatCompactUsd(asset.marketCapUsd))}</dd></div>`
                : '',
              cfg.showVolume24h
                ? `<div><dt>24h Vol</dt><dd data-at-vol="true">${escapeHtml(formatCompactUsd(asset.volume24hUsd))}</dd></div>`
                : '',
              cfg.showAth
                ? `<div><dt>ATH</dt><dd>${escapeHtml(formatAssetPriceUsd(asset.athUsd))} <em>(${drawdown.toFixed(1)}%)</em></dd></div>`
                : '',
              cfg.showCirculatingSupply
                ? `<div><dt>Supply</dt><dd>${escapeHtml(formatCirculatingSupply(asset.circulatingSupply, asset.supplyUnit))}</dd></div>`
                : '',
            ]
              .filter(Boolean)
              .join('');
            return `<article class="vsl-at-item${isSelected ? ' is-chart-active' : ''}" data-at-asset-id="${escapeHtml(asset.id)}" data-at-cat="${escapeHtml(asset.category)}" data-at-symbol="${escapeHtml(asset.symbol)}" data-at-mic="${escapeHtml(asset.category === 'crypto' ? '' : asset.mic || '')}" data-at-cg="${escapeHtml(cgId)}" data-at-price="${asset.priceUsd}" data-at-chg="${asset.change24hPct}">
  <div class="vsl-at-head">
    <div class="vsl-at-id">
      <div class="vsl-at-sym-row"><strong class="vsl-at-sym">${escapeHtml(asset.symbol)}</strong>${venueBadgeHtml}</div>
      <span class="vsl-at-name">${escapeHtml(asset.name)}</span>
      <span class="vsl-at-cat">${escapeHtml(catLabel)}${asset.issuer ? ` · ${escapeHtml(asset.issuer)}` : ''}</span>
    </div>
    ${regimeHtml}
  </div>
  <div class="vsl-at-price-row">
    <span class="vsl-at-price" data-at-price-el="true">${escapeHtml(formatAssetPriceUsd(asset.priceUsd))}</span>
    <span class="vsl-at-chg ${isUp ? 'is-up' : 'is-down'}" data-at-chg-el="true">${isUp ? '+' : ''}${asset.change24hPct.toFixed(2)}%</span>
    ${sparkSvg}
  </div>
  ${metricsHtml ? `<dl class="vsl-at-metrics">${metricsHtml}</dl>` : ''}
</article>`;
          };

          const cardsHtml = visibleAssets.map(renderAssetCard).join('');
          const trackBody =
            cfg.animation === 'marquee' && !isSingleDisplay
              ? `<div class="vsl-at-marquee-viewport"><div class="vsl-at-marquee-track" style="--vsl-at-dur:${cfg.speedSec}s">${cardsHtml}${cardsHtml}</div></div>`
              : `<div class="vsl-at-grid${isSingleDisplay ? ' is-single' : ''}">${cardsHtml}</div>`;

          const filterHtml = isSingleDisplay
            ? ''
            : `<div class="vsl-at-filters" role="tablist" aria-label="Filter asset classes">
  <button type="button" class="is-active" data-at-filter="all">All (${visibleAssets.length})</button>
  ${cfg.showCategories.includes('crypto') ? `<button type="button" data-at-filter="crypto">Crypto</button>` : ''}
  ${cfg.showCategories.includes('bank-stablecoin') ? `<button type="button" data-at-filter="bank-stablecoin">Bank Stablecoins</button>` : ''}
  ${cfg.showCategories.includes('bank-equity') ? `<button type="button" data-at-filter="bank-equity">Bank Equities</button>` : ''}
</div>`;

          let historyChartHtml = '';
          let historyDataScript = '';
          if (cfg.showHistoricalChart !== false && initialChartAsset) {
            const initSeries = getAssetHistorySeries(initialChartAsset, defaultPeriod);
            const initSvg = renderAssetHistoryChartSvg(initialChartAsset, defaultPeriod, accent, isDarkTheme);
            const historyPayload: Record<
              string,
              {
                symbol: string;
                name: string;
                mic: string;
                priceUsd: number;
                periods: Record<
                  string,
                  {
                    labels: string[];
                    pointLabels: string[];
                    values: number[];
                    changePct: number;
                    high: number;
                    low: number;
                  }
                >;
              }
            > = {};
            for (const a of visibleAssets) {
              const per: Record<
                string,
                {
                  labels: string[];
                  pointLabels: string[];
                  values: number[];
                  changePct: number;
                  high: number;
                  low: number;
                }
              > = {};
              for (const p of ASSET_HISTORY_PERIODS) {
                const s = getAssetHistorySeries(a, p);
                per[p] = {
                  labels: s.labels,
                  pointLabels: s.pointLabels,
                  values: s.values,
                  changePct: s.changePct,
                  high: s.high,
                  low: s.low,
                };
              }
              historyPayload[a.id] = {
                symbol: a.symbol,
                name: a.name,
                mic: a.mic || '',
                priceUsd: a.priceUsd,
                periods: per,
              };
            }
            historyDataScript = `<script type="application/json" class="vsl-at-history-data">${safeInlineJsonString(historyPayload)}</script>`;
            const assetSelectOptions = visibleAssets
              .map(
                (a) =>
                  `<option value="${escapeHtml(a.id)}"${a.id === initialChartAsset.id ? ' selected' : ''}>${escapeHtml(a.symbol)} (${escapeHtml(a.category === 'crypto' ? 'CRYPTO' : a.mic || 'BANK')}) — ${escapeHtml(a.name)}</option>`
              )
              .join('');
            const periodButtons = ASSET_HISTORY_PERIODS.map(
              (p) =>
                `<button type="button" class="${p === defaultPeriod ? 'is-active' : ''}" data-at-period="${p}">${p}</button>`
            ).join('');
            const chartHeaderLabel = isSingleDisplay
              ? `<span class="vsl-at-chart-select" style="display:inline-flex;align-items:center;pointer-events:none">${escapeHtml(initialChartAsset.symbol)} (${escapeHtml(initialChartAsset.category === 'crypto' ? 'CRYPTO' : initialChartAsset.mic || 'BANK')}) — ${escapeHtml(initialChartAsset.name)}</span>`
              : `<select class="vsl-at-chart-select" data-at-chart-select="true" aria-label="Select asset for historical graph">${assetSelectOptions}</select>`;
            historyChartHtml = `<div class="vsl-at-chart-box" data-at-chart-box="true">
  <div class="vsl-at-chart-head">
    <div class="vsl-at-chart-meta">
      ${chartHeaderLabel}
      <span class="vsl-at-chart-chg ${initSeries.changePct >= 0 ? 'is-up' : 'is-down'}" data-at-chart-chg="true">${initSeries.changePct >= 0 ? '+' : ''}${initSeries.changePct.toFixed(2)}% (${defaultPeriod})</span>
      <span class="vsl-at-chart-range" data-at-chart-range="true">H ${escapeHtml(formatAssetPriceUsd(initSeries.high))} · L ${escapeHtml(formatAssetPriceUsd(initSeries.low))}</span>
    </div>
    <div class="vsl-at-periods" role="group" aria-label="Select historical period">${periodButtons}</div>
  </div>
  <div class="vsl-at-chart-stage" data-at-chart-stage="true">${initSvg}<div class="vsl-at-chart-tip" data-at-chart-tip="true" hidden></div></div>
</div>`;
          }

          const overallLabel =
            sentiment.regime === 'bull'
              ? 'Bull Market Bias'
              : sentiment.regime === 'bear'
              ? 'Bear Market Bias'
              : 'Balanced Market';

          return `<section class="vsl-asset-ticker vsl-at-design-${escapeHtml(designMeta.id)} vsl-at-anim-${escapeHtml(cfg.animation)}${cfg.compactMode ? ' is-compact' : ''} vsl-at-pause-hover" data-vsl-asset-ticker="true" data-display-mode="${escapeHtml(cfg.displayMode || 'multiple')}"${scrollAttr} style="--vsl-at-accent:${accent}">
  <header class="vsl-at-top">
    <div class="vsl-at-title-group">
      <h3 class="vsl-at-title">${escapeHtml(cfg.title)}</h3>
      <p class="vsl-at-sub">Total Mkt Cap ${escapeHtml(formatCompactUsd(sentiment.totalMarketCapUsd))} · 24h Vol ${escapeHtml(formatCompactUsd(sentiment.totalVolume24hUsd))}</p>
    </div>
    <div class="vsl-at-status">
      ${cfg.showBullBearBadge ? `<span class="vsl-at-overall is-${sentiment.regime}">${sentiment.regime === 'bull' ? '▲' : sentiment.regime === 'bear' ? '▼' : '●'} ${escapeHtml(overallLabel)} · ${sentiment.bullCount} Bull / ${sentiment.bearCount} Bear</span>` : ''}
      <span class="vsl-at-stamp" data-at-stamp="true">${cfg.enableLiveRefresh ? 'Live Feed Ready' : 'Snapshot Feed'}</span>
    </div>
  </header>
  ${filterHtml}
  ${historyChartHtml}
  ${trackBody}
  <script type="application/json" class="vsl-at-config">${safeConfigJson}</script>
  ${historyDataScript}
</section>`;
        }

        case 'flickity_slider': {
          const cfg = normalizeFlickitySlider(d.flickitySlider, media);
          if (cfg.slides.length === 0) return '';
          const accent = sanitizeCssColor(cfg.accentColor, '#2563eb');
          const groupCount = Math.max(1, Math.ceil(cfg.slides.length / cfg.groupCells));
          const safeCfgJson = JSON.stringify({
            selectorStyle: cfg.selectorStyle,
            selectorPosition: cfg.selectorPosition,
            parallax: cfg.parallax,
            groupCells: cfg.groupCells,
            autoPlayMs: cfg.autoPlayMs,
            pauseAutoPlayOnHover: cfg.pauseAutoPlayOnHover,
            wrapAround: cfg.wrapAround,
            freeScroll: cfg.freeScroll,
            fade: cfg.fade,
            draggable: cfg.draggable,
            cellAlign: cfg.cellAlign,
          }).replace(/</g, '\\u003c');

          const slidesHtml = cfg.slides
            .map((s, idx) => {
              const imgSrc = escapeHtml(mapUrl(s.imageUrl));
              const hasCaption = cfg.showCaptionOverlay && (s.title || s.subtitle || s.badge || s.linkUrl);
              const linkHtml =
                s.linkUrl && s.linkLabel
                  ? `<a class="vsl-flk-link" href="${escapeHtml(sanitizeUrl(s.linkUrl))}">${escapeHtml(s.linkLabel)} →</a>`
                  : '';
              const captionHtml = hasCaption
                ? `<div class="vsl-flk-caption">${s.badge ? `<span class="vsl-flk-badge">${escapeHtml(s.badge)}</span>` : ''}${s.title ? `<h4>${escapeHtml(s.title)}</h4>` : ''}${s.subtitle ? `<p>${escapeHtml(s.subtitle)}</p>` : ''}${linkHtml}</div>`
                : '';
              return `<div class="vsl-flk-cell${idx === 0 ? ' is-selected' : ''}" data-flk-idx="${idx}" role="group" aria-roledescription="slide" aria-label="Slide ${idx + 1} of ${cfg.slides.length}"><div class="vsl-flk-media">${imgSrc ? `<img src="${imgSrc}" alt="${escapeHtml(s.alt || s.title || '')}" loading="lazy" decoding="async" draggable="false" />` : ''}</div>${captionHtml}</div>`;
            })
            .join('');

          const selectorItems =
            cfg.selectorStyle === 'none'
              ? ''
              : Array.from({ length: groupCount }, (_, gIdx) => {
                  const thumbSlide = cfg.slides[gIdx * cfg.groupCells] || cfg.slides[0];
                  const activeCls = gIdx === 0 ? ' is-active' : '';
                  if (cfg.selectorStyle === 'numbers') {
                    return `<button type="button" class="vsl-flk-sel-btn vsl-flk-sel-num${activeCls}" data-flk-go="${gIdx}" aria-label="Go to slide group ${gIdx + 1}">${String(gIdx + 1).padStart(2, '0')}</button>`;
                  }
                  if (cfg.selectorStyle === 'thumbnails' && thumbSlide?.imageUrl) {
                    return `<button type="button" class="vsl-flk-sel-btn vsl-flk-sel-thumb${activeCls}" data-flk-go="${gIdx}" aria-label="Go to slide ${gIdx + 1}"><img src="${escapeHtml(mapUrl(thumbSlide.imageUrl))}" alt="" loading="lazy" /></button>`;
                  }
                  return `<button type="button" class="vsl-flk-sel-btn vsl-flk-sel-${escapeHtml(cfg.selectorStyle)}${activeCls}" data-flk-go="${gIdx}" aria-label="Go to slide ${gIdx + 1}"></button>`;
                }).join('');

          const selectorHtml =
            cfg.selectorStyle !== 'none'
              ? `<div class="vsl-flk-selectors is-style-${escapeHtml(cfg.selectorStyle)} is-pos-${escapeHtml(cfg.selectorPosition)}" role="tablist" aria-label="Slide selector">${selectorItems}</div>`
              : '';

          const prevNextHtml = cfg.prevNextButtons
            ? `<button type="button" class="vsl-flk-nav vsl-flk-prev" data-flk-prev="true" aria-label="Previous slide">‹</button><button type="button" class="vsl-flk-nav vsl-flk-next" data-flk-next="true" aria-label="Next slide">›</button>`
            : '';

          const isSideRail = cfg.selectorPosition === 'left' || cfg.selectorPosition === 'right';
          return `<section class="vsl-flickity is-sel-${escapeHtml(cfg.selectorPosition)}${cfg.parallax ? ' has-parallax' : ''}${cfg.fade ? ' is-fade' : ''}${cfg.freeScroll ? ' is-freescroll' : ''}${cfg.draggable ? ' is-draggable' : ''}${isSideRail ? ' has-side-rail' : ''}${cfg.fullWidth ? ' is-full-width' : ''}" data-vsl-flickity="true"${scrollAttr} style="--vsl-flk-h:${cfg.heightPx}px;--vsl-flk-gap:${cfg.gapPx}px;--vsl-flk-groups:${cfg.groupCells};--vsl-flk-accent:${accent}" tabindex="0" aria-roledescription="carousel" aria-label="${escapeHtml(cfg.title || 'Interactive media slider')}">
  ${cfg.title ? `<header class="vsl-flk-header"><h3>${escapeHtml(cfg.title)}</h3><span class="vsl-flk-counter" data-flk-counter="true">01 / ${String(groupCount).padStart(2, '0')}</span></header>` : ''}
  <div class="vsl-flk-frame">
    ${cfg.selectorPosition === 'left' ? selectorHtml : ''}
    <div class="vsl-flk-stage">
      <div class="vsl-flk-viewport" data-flk-viewport="true">
        <div class="vsl-flk-track" data-flk-track="true">${slidesHtml}</div>
      </div>
      ${prevNextHtml}
      ${cfg.selectorPosition === 'bottom-inside' || cfg.selectorPosition === 'top-inside' ? selectorHtml : ''}
    </div>
    ${cfg.selectorPosition === 'right' ? selectorHtml : ''}
  </div>
  ${cfg.selectorPosition === 'bottom-outside' ? selectorHtml : ''}
  <script type="application/json" class="vsl-flk-config">${safeCfgJson}</script>
</section>`;
        }

        case 'infinite_scroll': {
          const cfg = normalizeInfiniteScroll(d.infiniteScroll);
          const accent = sanitizeCssColor(cfg.accentColor, '#2563eb');
          const prefix = options.relativePrefix || '';
          const authorById = new Map((options.authors || []).map((a) => [a.id, a.name]));
          const allPosts = (options.publishedPosts || [])
            .filter((p) => p.status === 'published')
            .filter((p) => !cfg.categoryFilter || (p.categoryIds || []).includes(cfg.categoryFilter));

          const paywallImgResolved = cfg.paywallImageUrl
            ? mapUrl(cfg.paywallImageUrl)
            : DEFAULT_PAYWALL_ILLUSTRATION_DATA_URI;

          const serializedPosts = allPosts.map((p) => {
            const safeSlug = String(p.slug || p.id)
              .toLowerCase()
              .replace(/[^a-z0-9-_]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '') || p.id;
            const words = `${p.excerpt || ''} ${p.contentMarkdown || ''}`.trim().split(/\s+/).filter(Boolean).length;
            const readMin = Math.max(1, Math.round(words / 200));
            return {
              id: p.id,
              title: p.title,
              href: `${prefix}posts/${safeSlug}.html`,
              monthFolder: p.monthFolder,
              author: authorById.get(p.authorId) || 'Editorial',
              readMin,
              excerpt: p.excerpt || '',
              heroImage: p.heroImage ? mapUrl(p.heroImage) : '',
              paywalled: Boolean(p.paywall?.enabled),
              paywallPrice: p.paywall?.enabled ? Number(p.paywall.price || 0) : 0,
              paywallCurrency: p.paywall?.currency || 'USD',
              paywallPreview: p.paywall?.previewExcerpt || p.excerpt || '',
            };
          });

          const renderFeedItemHtml = (item: (typeof serializedPosts)[number]) => {
            if (item.paywalled) {
              return `<article class="vsl-inf-card vsl-inf-paywall-card">
  <div class="vsl-inf-pw-media">
    <img src="${escapeHtml(paywallImgResolved)}" alt="${escapeHtml(cfg.paywallHeading)}" loading="lazy" decoding="async" />
    <span class="vsl-inf-pw-badge">${escapeHtml(cfg.paywallBadgeLabel)} · $${item.paywallPrice.toFixed(2)} ${escapeHtml(item.paywallCurrency)}</span>
  </div>
  <div class="vsl-inf-body">
    <div class="vsl-inf-meta">${cfg.showDate ? `<span>${escapeHtml(item.monthFolder)}</span>` : ''}${cfg.showAuthor ? `<span>${escapeHtml(item.author)}</span>` : ''}</div>
    <h4 class="vsl-inf-title"><a href="${escapeHtml(item.href)}">${escapeHtml(item.title)}</a></h4>
    <p class="vsl-inf-pw-heading">${escapeHtml(cfg.paywallHeading)}</p>
    <p class="vsl-inf-excerpt">${escapeHtml(cfg.paywallDescription)}</p>
    <a class="vsl-inf-pw-btn" href="${escapeHtml(item.href)}">${escapeHtml(cfg.paywallButtonLabel)} →</a>
  </div>
</article>`;
            }
            return `<article class="vsl-inf-card">
  ${item.heroImage ? `<a class="vsl-inf-thumb" href="${escapeHtml(item.href)}"><img src="${escapeHtml(item.heroImage)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" /></a>` : ''}
  <div class="vsl-inf-body">
    <div class="vsl-inf-meta">${cfg.showDate ? `<span>${escapeHtml(item.monthFolder)}</span>` : ''}${cfg.showAuthor ? `<span>${escapeHtml(item.author)}</span>` : ''}${cfg.showReadTime ? `<span>${item.readMin} min read</span>` : ''}</div>
    <h4 class="vsl-inf-title"><a href="${escapeHtml(item.href)}">${escapeHtml(item.title)}</a></h4>
    ${cfg.showExcerpt && item.excerpt ? `<p class="vsl-inf-excerpt">${escapeHtml(item.excerpt)}</p>` : ''}
    <a class="vsl-inf-read" href="${escapeHtml(item.href)}">Read Article →</a>
  </div>
</article>`;
          };

          const initialSlice = serializedPosts.slice(0, cfg.postsPerBatch);
          const remainingCount = Math.max(0, serializedPosts.length - initialSlice.length);
          const payloadJson = safeInlineJsonString({
            posts: serializedPosts,
            batchSize: cfg.postsPerBatch,
            loadMode: cfg.loadMode,
            showExcerpt: cfg.showExcerpt,
            showDate: cfg.showDate,
            showAuthor: cfg.showAuthor,
            showReadTime: cfg.showReadTime,
            paywallImageUrl: paywallImgResolved,
            paywallBadgeLabel: cfg.paywallBadgeLabel,
            paywallHeading: cfg.paywallHeading,
            paywallDescription: cfg.paywallDescription,
            paywallButtonLabel: cfg.paywallButtonLabel,
            endMessage: cfg.endMessage,
          });

          return `<section class="vsl-inf-scroll vsl-inf-layout-${escapeHtml(cfg.layout)}" data-vsl-infinite-scroll="true" data-inf-rendered="${initialSlice.length}"${scrollAttr} style="--vsl-inf-accent:${accent}">
  ${cfg.heading || cfg.subtitle ? `<header class="vsl-inf-head">${cfg.heading ? `<h3>${escapeHtml(cfg.heading)}</h3>` : ''}${cfg.subtitle ? `<p>${escapeHtml(cfg.subtitle)}</p>` : ''}</header>` : ''}
  <div class="vsl-inf-list" data-inf-list="true">${initialSlice.map(renderFeedItemHtml).join('') || '<p class="vsl-inf-empty">No published posts match this feed yet.</p>'}</div>
  <div class="vsl-inf-footer">
    ${remainingCount > 0 ? `<button type="button" class="vsl-inf-more-btn" data-inf-more="true">Load More Posts (${remainingCount} remaining)</button>` : ''}
    <div class="vsl-inf-sentinel" data-inf-sentinel="true" aria-hidden="true"></div>
    <p class="vsl-inf-status" data-inf-status="true"${remainingCount > 0 ? ' hidden' : ''}>${escapeHtml(cfg.endMessage)}</p>
  </div>
  <script type="application/json" class="vsl-inf-data">${payloadJson}</script>
</section>`;
        }

        case 'tabs': {
          const cfg = normalizeTabsBlock(d.tabsBlock);
          const accent = sanitizeCssColor(cfg.accentColor, '#2563eb');
          const activeIdx = cfg.visibilityMode === 'hidden-until-selected' ? -1 : cfg.defaultActiveIndex;
          const groupId = `vsl-tabs-${escapeHtml(block.id || String(blockIdx))}`;

          const tabButtonsHtml = cfg.tabs
            .map((tab, idx) => {
              const isSelected = idx === activeIdx;
              const tId = `${groupId}-tab-${idx}`;
              const pId = `${groupId}-panel-${idx}`;
              return `<button type="button" id="${tId}" role="tab" class="vsl-tab-btn${isSelected ? ' is-active' : ''}" aria-selected="${isSelected ? 'true' : 'false'}" aria-controls="${pId}" data-vsl-tab-idx="${idx}">${tab.badge ? `<span class="vsl-tab-badge">${escapeHtml(tab.badge)}</span>` : ''}<span class="vsl-tab-label">${escapeHtml(tab.title)}</span>${tab.subtitle ? `<span class="vsl-tab-sub">${escapeHtml(tab.subtitle)}</span>` : ''}</button>`;
            })
            .join('');

          const panelsHtml = cfg.tabs
            .map((tab, idx) => {
              const isSelected = idx === activeIdx;
              const tId = `${groupId}-tab-${idx}`;
              const pId = `${groupId}-panel-${idx}`;
              const mdHtml = tab.content ? markdownToSafeHtml(tab.content) : '';
              const nestedHtml =
                Array.isArray(tab.blocks) && tab.blocks.length > 0
                  ? renderBlocksToStaticHtml(tab.blocks, animations, galleries, media, options)
                  : '';
              return `<div id="${pId}" role="tabpanel" aria-labelledby="${tId}" class="vsl-tab-panel${isSelected ? ' is-active' : ''}" data-vsl-panel-idx="${idx}"${isSelected ? '' : ' hidden'}>${mdHtml}${nestedHtml}</div>`;
            })
            .join('');

          const toggleHideBtn =
            cfg.allowHideContent || cfg.visibilityMode !== 'show-selected'
              ? `<button type="button" class="vsl-tabs-hide-btn" data-vsl-tabs-hide="true"${activeIdx === -1 ? ' hidden' : ''}>Hide Content</button>`
              : '';

          return `<section class="vsl-tabs vsl-tabs-layout-${escapeHtml(cfg.layout)}" data-vsl-tabs="true" data-tabs-mode="${escapeHtml(cfg.visibilityMode)}" data-allow-hide="${cfg.allowHideContent || cfg.visibilityMode !== 'show-selected' ? 'true' : 'false'}"${scrollAttr} style="--vsl-tabs-accent:${accent}">
  ${cfg.heading || toggleHideBtn ? `<header class="vsl-tabs-header">${cfg.heading ? `<h3>${escapeHtml(cfg.heading)}</h3>` : '<span></span>'}${toggleHideBtn}</header>` : ''}
  <div class="vsl-tabs-shell">
    <div class="vsl-tabs-list" role="tablist" aria-label="${escapeHtml(cfg.heading || 'Tabbed sections')}">${tabButtonsHtml}</div>
    <div class="vsl-tabs-panels">
      ${panelsHtml}
      <div class="vsl-tabs-placeholder" data-vsl-tabs-empty="true"${activeIdx === -1 ? '' : ' hidden'}>Select any tab above to display its content.</div>
    </div>
  </div>
</section>`;
        }

        case 'poll': {
          const cfg = normalizePollBlock(d.pollBlock);
          const accent = sanitizeCssColor(cfg.accentColor, '#2563eb');
          const ledgerEntry = options.pollLedger?.[cfg.pollId];
          const initialCounts: Record<string, number> = {};
          for (const opt of cfg.options) {
            initialCounts[opt.id] = Math.max(0, Number(ledgerEntry?.counts?.[opt.id]) || 0);
          }
          const initialResults = computePollResults(cfg.options, initialCounts);
          const iconSvg = cfg.icon !== 'none' ? renderPollIconSvg(cfg.icon, 22) : '';

          const bgStyles: string[] = [`--vsl-poll-accent:${accent}`];
          let hasCustomBg = false;
          if (cfg.backgroundType === 'color') {
            bgStyles.push(`background:${sanitizeCssColor(cfg.backgroundColor, '#0f172a')}`);
            hasCustomBg = true;
          } else if (cfg.backgroundType === 'gradient') {
            bgStyles.push(
              `background:linear-gradient(135deg,${sanitizeCssColor(cfg.backgroundColor, '#0f172a')},${sanitizeCssColor(cfg.backgroundGradientTo, '#1e3a8a')})`
            );
            hasCustomBg = true;
          } else if (cfg.backgroundType === 'image' && cfg.backgroundImageUrl) {
            const cleanBgUrl = sanitizeMediaUrl(cfg.backgroundImageUrl);
            if (cleanBgUrl && cleanBgUrl !== '#') {
              const safeImg = mapUrl(cleanBgUrl).replace(/["'()\\]/g, '');
              bgStyles.push(`background-image:url("${escapeHtml(safeImg)}")`);
              bgStyles.push('background-size:cover');
              bgStyles.push('background-position:center');
              hasCustomBg = true;
            }
          }
          const overlayAlpha = (Math.max(0, Math.min(90, cfg.backgroundOverlayOpacity)) / 100).toFixed(2);
          bgStyles.push(`--vsl-poll-scrim:rgba(2,6,23,${overlayAlpha})`);

          const optionsHtml = cfg.options
            .map(
              (opt) =>
                `<button type="button" role="radio" aria-checked="false" class="vsl-poll-opt" data-poll-opt-id="${escapeHtml(opt.id)}"><span class="vsl-poll-radio" aria-hidden="true"></span><span class="vsl-poll-opt-copy"><strong>${escapeHtml(opt.label)}</strong>${opt.description ? `<small>${escapeHtml(opt.description)}</small>` : ''}</span></button>`
            )
            .join('');

          const resultsRowsHtml = initialResults.rows
            .map(
              (row) =>
                `<div class="vsl-poll-res-row" data-poll-res-id="${escapeHtml(row.id)}"><div class="vsl-poll-res-top"><span class="vsl-poll-res-label">${escapeHtml(row.label)}</span><span class="vsl-poll-res-stat" data-poll-res-stat="true">${cfg.showPercentages ? `${row.pct}%` : ''} (${row.votes})</span></div><div class="vsl-poll-res-track"><div class="vsl-poll-res-fill" data-poll-res-fill="true" style="width:${row.pct}%"></div></div></div>`
            )
            .join('');

          const safePollData = safeInlineJsonString({
            pollId: cfg.pollId,
            question: cfg.question,
            options: cfg.options,
            counts: initialCounts,
            showTotalVotes: cfg.showTotalVotes,
            showPercentages: cfg.showPercentages,
            oneVotePerIp: cfg.oneVotePerIp,
          });

          return `<section class="vsl-poll vsl-poll-design-${escapeHtml(cfg.design)}${hasCustomBg ? ' has-custom-bg' : ''}${cfg.backgroundType === 'image' && cfg.backgroundImageUrl ? ' has-bg-image' : ''}" data-vsl-poll="true" data-poll-id="${escapeHtml(cfg.pollId)}"${scrollAttr} style="${bgStyles.join(';')}">
  ${cfg.backgroundType === 'image' && cfg.backgroundImageUrl ? '<div class="vsl-poll-scrim" aria-hidden="true"></div>' : ''}
  <div class="vsl-poll-inner">
    <header class="vsl-poll-head">
      ${iconSvg ? `<span class="vsl-poll-icon" aria-hidden="true">${iconSvg}</span>` : ''}
      <div class="vsl-poll-head-copy">
        <h3 class="vsl-poll-question">${escapeHtml(cfg.question)}</h3>
        ${cfg.description ? `<p class="vsl-poll-desc">${escapeHtml(cfg.description)}</p>` : ''}
      </div>
    </header>
    <div class="vsl-poll-ballot" data-poll-ballot="true" role="radiogroup" aria-label="${escapeHtml(cfg.question)}">
      ${optionsHtml}
      <div class="vsl-poll-actions">
        <button type="button" class="vsl-poll-submit" data-poll-submit="true" disabled>${escapeHtml(cfg.voteButtonLabel)}</button>
        <span class="vsl-poll-hint" data-poll-hint="true">Select an option — you can change it before clicking Vote.</span>
      </div>
    </div>
    <div class="vsl-poll-results" data-poll-results="true" hidden>
      ${resultsRowsHtml}
      <div class="vsl-poll-foot">
        <span class="vsl-poll-total" data-poll-total="true">${initialResults.totalVotes} vote${initialResults.totalVotes === 1 ? '' : 's'}</span>
        <span class="vsl-poll-msg" data-poll-msg="true">Vote recorded · One vote per unique IP</span>
      </div>
    </div>
  </div>
  <script type="application/json" class="vsl-poll-data">${safePollData}</script>
</section>`;
        }

        case 'stock_ticker': {
          const cfg = normalizeStockTickerConfig(d.stockTicker);
          const themeMeta =
            STOCK_TICKER_THEMES.find((t) => t.id === cfg.theme) || STOCK_TICKER_THEMES[0];
          const accent = sanitizeCssColor(cfg.accentColor || themeMeta.accentDefault, '#2563eb');
          const isMetricTicker = cfg.displayStyle !== 'stock-tape';
          const sepHtml =
            cfg.separatorStyle === 'none'
              ? ''
              : cfg.separatorStyle === 'divider'
                ? '<span class="vsl-st-sep is-divider" aria-hidden="true"></span>'
                : '<span class="vsl-st-sep" aria-hidden="true">•</span>';
          const itemsHtml = cfg.assets
            .map((a) => {
              const isUp = a.changePct >= 0;
              const sign = isUp ? '+' : '';
              const deltaVal =
                cfg.showDeltaValue && Number.isFinite(a.change)
                  ? ` (${sign}${a.change.toFixed(2)})`
                  : '';
              const chgHtml = `<span class="vsl-st-chg ${isUp ? 'is-up' : 'is-down'}">${isUp ? '▲' : '▼'} ${sign}${a.changePct.toFixed(2)}%${escapeHtml(deltaVal)}</span>`;
              const exHtml =
                cfg.showExchange && a.exchange
                  ? `<span class="vsl-st-ex">${escapeHtml(a.exchange)}</span>`
                  : '';
              const nameHtml =
                cfg.showAssetName && a.name
                  ? `<span class="vsl-st-name">${escapeHtml(a.name)}</span>`
                  : '';
              const sparkHtml =
                cfg.showSparkline !== false
                  ? `<span class="vsl-st-spark" aria-hidden="true">${buildStockSparklineSvg(a.symbol, a.changePct)}</span>`
                  : '';
              return `<span class="vsl-st-item"><strong class="vsl-st-sym">${escapeHtml(a.symbol)}</strong>${exHtml}${nameHtml}<span class="vsl-st-price">${escapeHtml(formatStockTickerPrice(a.price, a.currency))}</span>${sparkHtml}${chgHtml}</span>`;
            })
            .join(sepHtml);

          const liveBadgeHtml = cfg.showLiveDot
            ? `<span class="vsl-st-live"><i aria-hidden="true"></i>${escapeHtml(cfg.label || (isMetricTicker ? 'METRICS LIVE' : 'MARKET TAPE'))}</span>`
            : cfg.label
            ? `<span class="vsl-st-live is-static">${escapeHtml(cfg.label)}</span>`
            : '';

          return `<section class="vsl-stock-ticker vsl-st-theme-${escapeHtml(themeMeta.id)} vsl-st-size-${escapeHtml(cfg.size)}${isMetricTicker ? ' is-metric-ticker' : ''}${cfg.direction === 'right' ? ' is-reverse' : ''}${cfg.pauseOnHover ? ' is-pause-hover' : ''}" data-vsl-stock-ticker="true" data-display-style="${escapeHtml(cfg.displayStyle || 'metric-ticker')}" aria-label="${escapeHtml(cfg.label || 'Metric & Stock Ticker')}"${scrollAttr} style="--vsl-st-accent:${accent};--vsl-st-dur:${cfg.speedSec}s">
  ${liveBadgeHtml}
  <div class="vsl-st-viewport">
    <div class="vsl-st-track">
      <div class="vsl-st-group">${itemsHtml}</div>
      <div class="vsl-st-group" aria-hidden="true">${itemsHtml}</div>
    </div>
  </div>
</section>`;
        }

        case 'background': {
          const cfg = normalizeBackgroundBlock(d.backgroundBlock);
          const safeId = `vsl-bg-${(block.id || 'canvas').replace(/[^a-zA-Z0-9_-]/g, '')}`;
          const animClass = cfg.animated ? ' is-animated' : '';
          const interClass = cfg.interactive ? ' is-interactive' : '';
          const durSec = Number((12 / Math.max(0.25, cfg.animationSpeed)).toFixed(2));
          const styleVars = [
            `--vsl-bg-base:${cfg.baseColor}`,
            `--vsl-bg-c1:${cfg.primaryColor}`,
            `--vsl-bg-c2:${cfg.secondaryColor}`,
            `--vsl-bg-c3:${cfg.tertiaryColor}`,
            `--vsl-bg-scale:${cfg.patternScale}px`,
            `--vsl-bg-pop:${cfg.patternOpacity}`,
            `--vsl-bg-scrim:${cfg.overlayOpacity}`,
            `--vsl-bg-h:${cfg.heightPx}px`,
            `--vsl-bg-rad:${cfg.borderRadiusPx}px`,
            `--vsl-bg-ink:${cfg.textColor}`,
            `--vsl-bg-dur:${durSec}s`,
          ].join(';');

          let bgLayerHtml = '';
          if (isAnimatedGradientVariant(cfg.variant)) {
            bgLayerHtml = renderAnimatedGradientLayerHtml(
              {
                ...cfg.animatedGradient,
                enabled: true,
                mode: cfg.variant,
                speed: cfg.animatedGradient?.speed ?? cfg.animationSpeed,
              },
              `${safeId}-ag`,
              cfg.animated
            );
          } else if (cfg.variant === 'video') {
            const safeVid = cfg.videoUrl ? escapeHtml(mapUrl(cfg.videoUrl)) : '';
            const safePoster = cfg.videoPosterUrl ? escapeHtml(mapUrl(cfg.videoPosterUrl)) : '';
            bgLayerHtml = safeVid
              ? `<video class="vsl-bg-video" src="${safeVid}"${safePoster ? ` poster="${safePoster}"` : ''} autoplay playsinline${cfg.videoMuted ? ' muted' : ''}${cfg.videoLoop ? ' loop' : ''} preload="metadata"></video>`
              : `<div class="vsl-bg-layer vsl-bg-video-fallback" aria-hidden="true"></div>`;
          } else if (
            cfg.variant === 'dot-distortion-shader' ||
            cfg.variant === 'ribbon-gradient-shader' ||
            cfg.variant === 'line-gradient-shader'
          ) {
            const shaderPayload = safeInlineJsonString({
              variant: cfg.variant,
              animated: cfg.animated,
              speed: cfg.animationSpeed,
              interactive: cfg.interactive,
              base: cfg.baseColor,
              c1: cfg.primaryColor,
              c2: cfg.secondaryColor,
              c3: cfg.tertiaryColor,
              scale: cfg.patternScale,
              opacity: cfg.patternOpacity,
            });
            bgLayerHtml = `<div class="vsl-bg-layer vsl-bg-fallback-${escapeHtml(cfg.variant)}" aria-hidden="true"></div><canvas class="vsl-bg-canvas" data-vsl-bg-canvas="true" aria-hidden="true"></canvas><script type="application/json" class="vsl-bg-shader-cfg">${shaderPayload}</script>`;
          } else if (cfg.variant === 'spotlight-shader') {
            bgLayerHtml = `<div class="vsl-bg-layer vsl-bg-spotlight" aria-hidden="true"><span class="vsl-bg-spot-cone"></span><span class="vsl-bg-spot-orb"></span></div>`;
          } else if (cfg.variant === 'ripple-boxes') {
            const cells = Array.from({ length: 72 }, (_, i) => `<span class="vsl-bg-rbox" data-rbox="${i}"></span>`).join('');
            bgLayerHtml = `<div class="vsl-bg-layer vsl-bg-ripple-grid" data-vsl-bg-ripple-grid="true" aria-hidden="true">${cells}</div>`;
          } else if (cfg.variant === 'noise-grid') {
            bgLayerHtml = `<div class="vsl-bg-layer vsl-bg-pat-grid" aria-hidden="true"></div><svg class="vsl-bg-noise-svg" aria-hidden="true"><filter id="${safeId}-nf"><feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#${safeId}-nf)" opacity="0.24"/></svg>`;
          } else if (cfg.variant === 'solid-color' || cfg.variant === 'blank') {
            bgLayerHtml = '';
          } else {
            bgLayerHtml = `<div class="vsl-bg-layer vsl-bg-pat-${escapeHtml(cfg.variant)}" aria-hidden="true"></div>`;
          }

          const scrimHtml =
            cfg.overlayOpacity > 0 && cfg.variant !== 'blank'
              ? `<div class="vsl-bg-scrim" aria-hidden="true"></div>`
              : '';

          const safeCtaHref = cfg.ctaUrl ? sanitizeUrl(cfg.ctaUrl) : '';
          const ctaHtml =
            cfg.ctaLabel && safeCtaHref
              ? `<div class="vsl-bg-actions"><a class="vsl-bg-cta" href="${escapeHtml(safeCtaHref)}">${escapeHtml(cfg.ctaLabel)}</a></div>`
              : '';
          const contentHtml =
            cfg.heading || cfg.subtitle || ctaHtml
              ? `<div class="vsl-bg-content vsl-bg-align-${escapeHtml(cfg.textAlign)}">${cfg.heading ? `<h2 class="vsl-bg-title">${escapeHtml(cfg.heading)}</h2>` : ''}${cfg.subtitle ? `<p class="vsl-bg-sub">${escapeHtml(cfg.subtitle)}</p>` : ''}${ctaHtml}</div>`
              : '';

          return `<section class="vsl-bg-block vsl-bg-v-${escapeHtml(cfg.variant)}${animClass}${interClass}${cfg.fullWidth ? ' is-full-width' : ''}" data-vsl-background="true" data-bg-variant="${escapeHtml(cfg.variant)}" style="${styleVars}"${scrollAttr}>${bgLayerHtml}${scrimHtml}${contentHtml}</section>`;
        }

        case 'lamp_effect': {
          const cfg = normalizeLampEffect(d.lampEffect);
          const safeHref = cfg.ctaUrl ? sanitizeUrl(cfg.ctaUrl) : '';
          const styleVars = [
            `--vsl-lamp-c1:${cfg.lampColor}`,
            `--vsl-lamp-c2:${cfg.secondaryGlowColor}`,
            `--vsl-lamp-bg:${cfg.bgColor}`,
            `--vsl-lamp-ink:${cfg.textColor}`,
            `--vsl-lamp-w:${cfg.beamWidthPct}%`,
            `--vsl-lamp-h:${cfg.heightPx}px`,
          ].join(';');
          const ctaHtml =
            cfg.ctaLabel && safeHref
              ? `<div class="vsl-lamp-actions"><a class="vsl-lamp-cta" href="${escapeHtml(safeHref)}">${escapeHtml(cfg.ctaLabel)}</a></div>`
              : '';
          return `<section class="vsl-lamp-block${cfg.animateOnScroll ? '' : ' is-lit'}${cfg.fullWidth ? ' is-full-width' : ''}" data-vsl-lamp="true" data-lamp-scroll="${cfg.animateOnScroll ? 'true' : 'false'}" style="${styleVars}"${scrollAttr}>
  <div class="vsl-lamp-stage" aria-hidden="true">
    <div class="vsl-lamp-cone is-left"></div>
    <div class="vsl-lamp-cone is-right"></div>
    <div class="vsl-lamp-orb"></div>
    <div class="vsl-lamp-bar"></div>
    <div class="vsl-lamp-mask-top"></div>
    <div class="vsl-lamp-mask-bottom"></div>
  </div>
  <div class="vsl-lamp-content vsl-lamp-align-${escapeHtml(cfg.textAlign)}">
    ${cfg.badgeText ? `<p class="vsl-lamp-kicker">${escapeHtml(cfg.badgeText)}</p>` : ''}
    <h2 class="vsl-lamp-title">${escapeHtml(cfg.heading)}</h2>
    ${cfg.subtitle ? `<p class="vsl-lamp-sub">${escapeHtml(cfg.subtitle)}</p>` : ''}
    ${ctaHtml}
  </div>
</section>`;
        }

        case 'pin_3d': {
          const cfg = normalizePin3d(d.pin3d);
          const safeHref = sanitizeUrl(cfg.href) || '#';
          const targetAttr = cfg.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
          const mappedImg = cfg.imageUrl ? escapeHtml(mapUrl(cfg.imageUrl)) : '';
          const ringsHtml = cfg.showPulseRings
            ? `<span class="vsl-pin3d-ring is-r1"></span><span class="vsl-pin3d-ring is-r2"></span><span class="vsl-pin3d-ring is-r3"></span>`
            : '';
          const metricHtml =
            cfg.metricLabel || cfg.metricValue
              ? `<div class="vsl-pin3d-metric"><span>${escapeHtml(cfg.metricLabel || '')}</span><strong>${escapeHtml(cfg.metricValue || '')}</strong></div>`
              : '';
          const mediaHtml = mappedImg
            ? `<div class="vsl-pin3d-media"><img src="${mappedImg}" alt="${escapeHtml(cfg.title)}" loading="lazy" decoding="async" /></div>`
            : `<div class="vsl-pin3d-media is-art" aria-hidden="true"></div>`;

          return `<div class="vsl-pin3d-wrap vsl-pin3d-align-${escapeHtml(cfg.align)}"${scrollAttr}>
  <a class="vsl-pin3d-container vsl-pin3d-theme-${escapeHtml(cfg.theme)}" data-vsl-pin3d="true" href="${escapeHtml(safeHref)}"${targetAttr} style="--vsl-pin-accent:${cfg.accentColor};--vsl-pin-tilt:${cfg.tiltAngleDeg}deg">
    <div class="vsl-pin3d-beacon" aria-hidden="true">
      <span class="vsl-pin3d-badge">${escapeHtml(cfg.pinLabel)}</span>
      <span class="vsl-pin3d-beam"></span>
      <span class="vsl-pin3d-dot"></span>
      ${ringsHtml}
    </div>
    <div class="vsl-pin3d-stage">
      <article class="vsl-pin3d-card">
        <div class="vsl-pin3d-head">
          <h3>${escapeHtml(cfg.title)}</h3>
          ${metricHtml}
        </div>
        <p>${escapeHtml(cfg.description)}</p>
        ${mediaHtml}
      </article>
    </div>
  </a>
</div>`;
        }

        case 'disintegrating_gallery': {
          const cfg = normalizeDisintegratingGallery(d.disintegratingGallery);
          const resolvedItems = cfg.items
            .filter((it) => Boolean(it.url))
            .map((it) => ({
              id: it.id,
              url: mapUrl(it.url),
              title: it.title,
              subtitle: it.subtitle || '',
              alt: it.alt || it.title,
            }))
            .filter((it) => Boolean(it.url));

          const payload = safeInlineJsonString({
            items: resolvedItems,
            mode: cfg.mode,
            particleStyle: cfg.particleStyle,
            transitionStyle: cfg.transitionStyle,
            particleSize: cfg.particleSize,
            scatterSpread: cfg.scatterSpread,
            edgeThresholdPct: cfg.edgeThresholdPct,
            speed: cfg.speed,
            direction: cfg.direction,
            heightPx: cfg.heightPx,
            cardWidthPx: cfg.cardWidthPx,
            gapPx: cfg.gapPx,
            bgColor: cfg.bgColor,
            accentColor: cfg.accentColor,
            secondaryColor: cfg.secondaryColor,
            glowIntensity: cfg.glowIntensity,
            waveFrequency: cfg.waveFrequency,
            showCaptions: cfg.showCaptions,
            pauseOnHover: cfg.pauseOnHover,
          });

          const fallbackStrip = resolvedItems
            .map(
              (it) =>
                `<figure class="vsl-dg-fallback-card"><img src="${escapeHtml(it.url)}" alt="${escapeHtml(it.alt)}" loading="lazy" decoding="async" />${cfg.showCaptions ? `<figcaption><strong>${escapeHtml(it.title)}</strong>${it.subtitle ? `<span>${escapeHtml(it.subtitle)}</span>` : ''}</figcaption>` : ''}</figure>`
            )
            .join('');

          return `<section class="vsl-dg-block" data-vsl-disintegrating-gallery="true" data-dg-mode="${escapeHtml(cfg.mode)}" data-dg-particle="${escapeHtml(cfg.particleStyle)}" data-dg-transition="${escapeHtml(cfg.transitionStyle)}" style="--vsl-dg-bg:${cfg.bgColor};--vsl-dg-accent:${cfg.accentColor};--vsl-dg-h:${cfg.heightPx}px"${scrollAttr}>
  ${cfg.heading || cfg.subtitle ? `<div class="vsl-dg-header"><div>${cfg.heading ? `<h3>${escapeHtml(cfg.heading)}</h3>` : ''}${cfg.subtitle ? `<p>${escapeHtml(cfg.subtitle)}</p>` : ''}</div><div class="vsl-dg-controls"><button type="button" class="vsl-dg-btn" data-dg-action="prev" aria-label="Previous gallery frame">‹</button><button type="button" class="vsl-dg-btn" data-dg-action="toggle" aria-label="Pause or resume disintegration">Pause</button><button type="button" class="vsl-dg-btn" data-dg-action="next" aria-label="Next gallery frame">›</button></div></div>` : `<div class="vsl-dg-controls is-floating"><button type="button" class="vsl-dg-btn" data-dg-action="prev" aria-label="Previous gallery frame">‹</button><button type="button" class="vsl-dg-btn" data-dg-action="toggle" aria-label="Pause or resume disintegration">Pause</button><button type="button" class="vsl-dg-btn" data-dg-action="next" aria-label="Next gallery frame">›</button></div>`}
  <div class="vsl-dg-stage">
    <canvas class="vsl-dg-canvas" data-vsl-dg-canvas="true" aria-label="${escapeHtml(cfg.heading || 'Disintegrating Image Gallery')}"></canvas>
    <div class="vsl-dg-fallback-strip">${fallbackStrip}</div>
  </div>
  <script type="application/json" class="vsl-dg-data">${payload}</script>
</section>`;
        }

        case 'split_button':
          return renderSplitButtonStaticHtml(d.splitButton);

        case 'floating_buttons':
          return renderFloatingButtonsStaticHtml(d.floatingButtons);

        case 'expandable_card': {
          const ec = d.expandableCard
            ? {
                ...d.expandableCard,
                items: (d.expandableCard.items || []).map((it) => ({
                  ...it,
                  imageUrl: it.imageUrl ? mapUrl(it.imageUrl) : '',
                })),
              }
            : undefined;
          return renderExpandableCardStaticHtml(ec);
        }

        case 'bubble_animation':
          return renderBubbleAnimationStaticHtml(d.bubbleAnimation, mapUrl);

        case 'lottie': {
          const lb = d.lottieBlock
            ? {
                ...d.lottieBlock,
                srcUrl: d.lottieBlock.srcUrl ? mapUrl(d.lottieBlock.srcUrl) : '',
              }
            : undefined;
          return renderLottieBlockStaticHtml(lb);
        }

        case 'icon_showcase':
          return renderIconShowcaseStaticHtml(d.iconShowcase);

        case 'announcement_bar':
          return renderAnnouncementBarStaticHtml(d.announcementBar);

        case 'countdown':
          return renderCountdownBlockStaticHtml(d.countdownBlock);

        case 'metric_card':
          return renderMetricCardStaticHtml(d.metricCard);

        case 'image_compare': {
          const ic = d.imageCompare
            ? {
                ...d.imageCompare,
                beforeUrl: d.imageCompare.beforeUrl ? mapUrl(d.imageCompare.beforeUrl) : '',
                afterUrl: d.imageCompare.afterUrl ? mapUrl(d.imageCompare.afterUrl) : '',
              }
            : undefined;
          return renderImageCompareStaticHtml(ic);
        }

        case 'card_stack': {
          const cs = d.cardStack
            ? {
                ...d.cardStack,
                cards: (d.cardStack.cards || []).map((c) => ({
                  ...c,
                  imageUrl: c.imageUrl ? mapUrl(c.imageUrl) : '',
                })),
              }
            : undefined;
          const mappedPosts = (options.publishedPosts || []).map((p) => ({
            ...p,
            heroImage: p.heroImage ? mapUrl(p.heroImage) : '',
          }));
          return renderCardStackStaticHtml(cs, mappedPosts, {
            linkBasePrefix: options.relativePrefix ?? '',
          });
        }

        case 'video_hero': {
          const vh = d.videoHero
            ? {
                ...d.videoHero,
                videoUrl: d.videoHero.videoUrl ? mapUrl(d.videoHero.videoUrl) : '',
                posterUrl: d.videoHero.posterUrl ? mapUrl(d.videoHero.posterUrl) : '',
              }
            : undefined;
          return renderVideoHeroStaticHtml(vh);
        }

        case 'fullscreen_media': {
          const fm = d.fullscreenMedia
            ? {
                ...d.fullscreenMedia,
                mediaUrl: d.fullscreenMedia.mediaUrl ? mapUrl(d.fullscreenMedia.mediaUrl) : '',
                posterUrl: d.fullscreenMedia.posterUrl ? mapUrl(d.fullscreenMedia.posterUrl) : '',
              }
            : undefined;
          return renderFullscreenMediaStaticHtml(
            fm,
            (nested) => renderBlocksToStaticHtml(nested, animations, galleries, media, options),
            scrollAttr
          );
        }

        case 'threejs_scene': {
          return renderThreeJsSceneStaticHtml(d.threeJsScene, scrollAttr);
        }

        case 'p5js': {
          return renderP5jsBlockStaticHtml(d.p5jsBlock, scrollAttr, options.relativePrefix || '');
        }

        case 'audio_reader': {
          const ar = d.audioReader
            ? {
                ...d.audioReader,
                audioUrl: d.audioReader.audioUrl ? mapUrl(d.audioReader.audioUrl) : '',
              }
            : undefined;
          const rawAvatarUrl =
            ar && ar.talkingAvatarEnabled !== false
              ? resolveAudioReaderTalkingVideoUrl(ar)
              : '';
          const mappedAvatarUrl = rawAvatarUrl ? mapUrl(rawAvatarUrl) : undefined;
          return renderAudioReaderStaticHtml(ar, scrollAttr, mappedAvatarUrl);
        }

        case 'vinyl_player': {
          return renderVinylPlayerStaticHtml(d.vinylPlayer, mapUrl, scrollAttr);
        }

        case 'music_animator': {
          return renderMusicAnimatorStaticHtml(d.musicAnimator, mapUrl, scrollAttr);
        }

        case 'main_menu': {
          return renderMainMenuStaticHtml(d.mainMenu, {
            blockId: block.id,
            menus: options.menus,
            pages: options.publishedPages,
            posts: options.publishedPosts,
            relativePrefix: options.relativePrefix || '',
          });
        }

        case 'video_stories': {
          return renderVideoStoriesStaticHtml(d.videoStories, {
            blockId: block.id,
            mapUrl,
            scrollAttr,
          });
        }

        case 'carousel_3d': {
          return renderCarousel3dStaticHtml(d.carousel3d, {
            blockId: block.id,
            mapUrl,
            publishedPages: options.publishedPages,
            publishedPosts: options.publishedPosts,
            relativePrefix: options.relativePrefix || '',
            scrollAttr,
          });
        }

        case 'kinetic_text': {
          return renderKineticTextStaticHtml(d.kineticText, {
            blockId: block.id,
            mapUrl,
            scrollAttr,
          });
        }

        default:
          return '';
      }
      })();
      return wrapWithBlockFrame(block, rawHtml);
    })
    .filter(Boolean)
    .join('\n');
}

export function renderEntryBodyHtml(
  entry: PostEntry | PageEntry,
  animations: AnimationProject[] = [],
  galleries: GalleryCollection[] = [],
  media: MediaItem[] = [],
  options: RenderBlocksOptions = {}
): string {
  if (entry.editorMode === 'blocks') {
    if (Array.isArray(entry.blocks) && entry.blocks.length > 0) {
      return renderBlocksToStaticHtml(entry.blocks, animations, galleries, media, options);
    }
    return '';
  }
  if (entry.editorMode === 'markdown') {
    return markdownToSafeHtml(entry.contentMarkdown);
  }
  // Strict allowlist HTML sanitizer for Code/HTML content
  return sanitizeHtmlStrict(entry.contentHtml || markdownToSafeHtml(entry.contentMarkdown));
}

export interface SearchHit {
  id: string;
  title: string;
  kind: 'post' | 'page' | 'media' | 'product' | 'tag' | 'category';
  subtitle: string;
  section: string;
  score: number;
}

export function fastSearch(
  query: string,
  corpus: Array<Omit<SearchHit, 'score'> & { searchText: string }>
): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  const scored: SearchHit[] = [];

  for (const item of corpus) {
    const titleLower = item.title.toLowerCase();
    const hay = `${titleLower} ${item.subtitle.toLowerCase()} ${item.searchText.toLowerCase()}`;
    let score = 0;
    let allMatch = true;
    for (const tok of tokens) {
      if (titleLower === tok) score += 100;
      else if (titleLower.startsWith(tok)) score += 60;
      else if (titleLower.includes(tok)) score += 35;
      else if (hay.includes(tok)) score += 15;
      else {
        allMatch = false;
        break;
      }
    }
    if (allMatch && score > 0) {
      scored.push({
        id: item.id,
        title: item.title,
        kind: item.kind,
        subtitle: item.subtitle,
        section: item.section,
        score,
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, 20);
}
