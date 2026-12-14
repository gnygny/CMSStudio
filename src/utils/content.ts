import type {
  AnimationProject,
  ChartBlockConfig,
  ContentBlock,
  ContentBlockType,
  GalleryCollection,
  ImageEffectsConfig,
  MediaItem,
  PageEntry,
  PostEntry,
} from '../types/cms';
import {
  buildImageFilterCss,
  getImageFrameClass,
  getImageHoverClass,
} from './effects';
import { buildGeometricClipPath } from './masks';
import {
  isAdvancedChartType,
  renderChordChartSvg,
  renderSankeyChartSvg,
  renderWorldMapChartSvg,
} from './advancedCharts';
import {
  escapeHtml,
  sanitizeCssColor,
  sanitizeHtmlStrict,
  sanitizeMediaUrl,
  sanitizeUrl,
} from './security';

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

  project.layers.forEach((layer, idx) => {
    const kfs = [...layer.keyframes].sort((a, b) => a.timeMs - b.timeMs);
    const animName = `${safeId}-l${idx}`;
    if (kfs.length >= 2) {
      const stops = kfs.map((kf) => {
        const pct = Math.min(100, Math.max(0, Math.round((kf.timeMs / Math.max(1, project.durationMs)) * 100)));
        return `${pct}% { transform: translate(${kf.x}px, ${kf.y}px) scale(${kf.scale}) rotate(${kf.rotation}deg); opacity: ${kf.opacity}; }`;
      });
      styles.push(`@keyframes ${animName} { ${stops.join(' ')} }`);
      styles.push(`.${animName} { transform-box: fill-box; transform-origin: center; animation: ${animName} ${project.durationMs}ms ease-in-out infinite alternate; }`);
    }

    const first = kfs[0] ?? { x: 40, y: 40, scale: 1, rotation: 0, opacity: 1 };
    const baseStyle = kfs.length < 2
      ? `style="transform: translate(${first.x}px, ${first.y}px) scale(${first.scale}) rotate(${first.rotation}deg); opacity: ${first.opacity};"`
      : '';

    const safeFill = escapeHtml(sanitizeCssColor(layer.fill, '#2563eb'));
    const safeStroke = escapeHtml(sanitizeCssColor(layer.stroke, 'none'));

    if (layer.shape === 'circle') {
      shapes.push(`<circle class="${animName}" ${baseStyle} cx="${layer.width / 2}" cy="${layer.height / 2}" r="${Math.min(layer.width, layer.height) / 2}" fill="${safeFill}" stroke="${safeStroke}" stroke-width="2" />`);
    } else if (layer.shape === 'polygon') {
      const w = layer.width;
      const h = layer.height;
      shapes.push(`<polygon class="${animName}" ${baseStyle} points="${w / 2},0 ${w},${h} 0,${h}" fill="${safeFill}" stroke="${safeStroke}" stroke-width="2" />`);
    } else if (layer.shape === 'text') {
      shapes.push(`<text class="${animName}" ${baseStyle} x="0" y="${layer.height / 2}" fill="${safeFill}" font-size="22" font-weight="600">${escapeHtml(layer.text || layer.name)}</text>`);
    } else {
      shapes.push(`<rect class="${animName}" ${baseStyle} x="0" y="0" width="${layer.width}" height="${layer.height}" rx="10" fill="${safeFill}" stroke="${safeStroke}" stroke-width="2" />`);
    }
  });

  const safeBg = escapeHtml(sanitizeCssColor(project.background, '#0f172a'));
  const safeW = Math.max(80, Math.min(2400, Math.round(Number(project.width) || 560)));
  const safeH = Math.max(80, Math.min(1800, Math.round(Number(project.height) || 280)));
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

  return blocks
    .filter((b) => (!allowedTypes ? true : allowedTypes.has(b.type)))
    .map((block, blockIdx) => {
      const d = block.data;
      const scrollAttr =
        d.scrollEffect && d.scrollEffect !== 'none'
          ? ` data-vsl-scroll="${escapeHtml(d.scrollEffect)}" data-vsl-delay="${Math.min(400, blockIdx * 60)}"`
          : '';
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
          const wrapClasses = [
            'vsl-fx-wrap',
            clipCss !== 'none' ? 'vsl-fx-masked' : '',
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
          return `<figure class="vsl-figure"${scrollAttr}><span class="${wrapClasses}"${parallaxAttr}><img src="${imgSrc}" alt="${escapeHtml(d.alt || '')}" loading="lazy" decoding="async"${imgStyle} />${vig}</span>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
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
          const html = tiles
            .map((tile) => {
              const safeImg = escapeHtml(mapUrl(tile.url));
              const cSpan = Math.max(1, Math.min(cols, Number(tile.colSpan) || 1));
              const rSpan = Math.max(1, Math.min(2, Number(tile.rowSpan) || 1));
              return `<a href="${safeImg}" class="vsl-mosaic-tile vsl-lightbox-item" data-media-kind="image" data-caption="${escapeHtml(tile.caption || tile.alt)}" style="grid-column:span ${cSpan};grid-row:span ${rSpan}"><img src="${safeImg}" alt="${escapeHtml(tile.alt || tile.caption || '')}" loading="lazy" decoding="async" />${tile.caption ? `<span class="vsl-mosaic-cap">${escapeHtml(tile.caption)}</span>` : ''}</a>`;
            })
            .join('');
          return `<div class="vsl-mosaic-grid" data-vsl-lightbox="true" style="--vsl-mosaic-cols:${cols};--vsl-mosaic-gap:${gap}px;--vsl-mosaic-row:${rowH}px"${scrollAttr}>${html}</div>`;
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
          const safeJson = JSON.stringify(sanitizedCfg)
            .replace(/</g, '\\u003c')
            .replace(/>/g, '\\u003e')
            .replace(/&/g, '\\u0026');
          const legendHtml =
            sanitizedCfg.legendPosition !== 'none' &&
            sanitizedCfg.chartType !== 'pie' &&
            sanitizedCfg.chartType !== 'doughnut' &&
            sanitizedCfg.chartType !== 'polarArea' &&
            !isAdvancedChartType(sanitizedCfg.chartType)
              ? `<div class="vsl-chart-legend">${sanitizedCfg.datasets
                  .map(
                    (ds) =>
                      `<span class="vsl-chart-legend-item"><i style="background:${escapeHtml(ds.color)}"></i>${escapeHtml(ds.label)}</span>`
                  )
                  .join('')}</div>`
              : '';
          return `<figure class="vsl-chart-block" data-vsl-chart-type="${escapeHtml(sanitizedCfg.chartType)}"${scrollAttr}><div class="vsl-chart-header">${sanitizedCfg.title ? `<h3>${escapeHtml(sanitizedCfg.title)}</h3>` : ''}${sanitizedCfg.subtitle ? `<p>${escapeHtml(sanitizedCfg.subtitle)}</p>` : ''}</div>${legendHtml}<div class="vsl-chart-canvas">${svg}</div><script type="application/json" class="vsl-chart-config">${safeJson}</script></figure>`;
        }
        case 'media': {
          const safeSrc = escapeHtml(mapUrl(d.url || ''));
          if (d.mediaType === 'audio') {
            return `<figure class="vsl-plyr-wrap"${scrollAttr}><audio controls preload="metadata" src="${safeSrc}"></audio>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
          }
          return `<figure class="vsl-plyr-wrap"${scrollAttr}><video controls playsinline preload="metadata" src="${safeSrc}"></video>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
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
        case 'custom_file':
          return `<p class="vsl-attachment"${scrollAttr}><a href="${escapeHtml(sanitizeUrl(d.fileUrl || '#'))}" download>${escapeHtml(d.fileName || 'Download attachment')}</a></p>`;
        default:
          return '';
      }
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
  if (entry.editorMode === 'blocks' && entry.blocks.length > 0) {
    return renderBlocksToStaticHtml(entry.blocks, animations, galleries, media, options);
  }
  if (entry.editorMode === 'markdown') {
    return markdownToSafeHtml(entry.contentMarkdown);
  }
  // Strict allowlist HTML sanitizer for WYSIWYG content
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
