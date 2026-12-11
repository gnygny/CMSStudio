import type {
  AnimationProject,
  ContentBlock,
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

export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '#';
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:')
  ) {
    return trimmed;
  }
  return '#';
}

export function sanitizeMediaUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '#';
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('data:image/svg+xml')) {
    const decoded = (() => {
      try {
        return decodeURIComponent(trimmed);
      } catch {
        return trimmed;
      }
    })();
    if (/<script|on\w+\s*=|javascript:/i.test(decoded)) {
      return '#';
    }
    return trimmed;
  }
  return sanitizeUrl(trimmed);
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

    if (layer.shape === 'circle') {
      shapes.push(`<circle class="${animName}" ${baseStyle} cx="${layer.width / 2}" cy="${layer.height / 2}" r="${Math.min(layer.width, layer.height) / 2}" fill="${escapeHtml(layer.fill)}" stroke="${escapeHtml(layer.stroke)}" stroke-width="2" />`);
    } else if (layer.shape === 'polygon') {
      const w = layer.width;
      const h = layer.height;
      shapes.push(`<polygon class="${animName}" ${baseStyle} points="${w / 2},0 ${w},${h} 0,${h}" fill="${escapeHtml(layer.fill)}" stroke="${escapeHtml(layer.stroke)}" stroke-width="2" />`);
    } else if (layer.shape === 'text') {
      shapes.push(`<text class="${animName}" ${baseStyle} x="0" y="${layer.height / 2}" fill="${escapeHtml(layer.fill)}" font-size="22" font-weight="600">${escapeHtml(layer.text || layer.name)}</text>`);
    } else {
      shapes.push(`<rect class="${animName}" ${baseStyle} x="0" y="0" width="${layer.width}" height="${layer.height}" rx="10" fill="${escapeHtml(layer.fill)}" stroke="${escapeHtml(layer.stroke)}" stroke-width="2" />`);
    }
  });

  return `<figure class="vsl-animation"><style>${styles.join(' ')}</style><svg viewBox="0 0 ${project.width} ${project.height}" width="100%" style="max-width:${project.width}px;background:${escapeHtml(project.background)};border-radius:10px;display:block;">${shapes.join('')}</svg><figcaption>${escapeHtml(project.name)}</figcaption></figure>`;
}

export function resolveGallerySlides(
  data: ContentBlock['data'],
  galleries: GalleryCollection[] = [],
  media: MediaItem[] = []
): {
  slides: Array<{ url: string; alt: string; caption?: string; effects?: ImageEffectsConfig }>;
  columns: 2 | 3 | 4;
  galleryName?: string;
} {
  if (data.galleryId) {
    const gallery = galleries.find((g) => g.id === data.galleryId);
    if (gallery) {
      const mediaMap = new Map(media.map((m) => [m.id, m]));
      const slides = gallery.mediaIds
        .map((id) => mediaMap.get(id))
        .filter((m): m is MediaItem => Boolean(m))
        .map((m) => ({
          url: m.url,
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
    slides: (data.images || []).map((img) => ({
      ...img,
      effects: mediaByUrl.get(img.url)?.effects,
    })),
    columns: data.columns || 3,
  };
}

export function renderBlocksToStaticHtml(
  blocks: ContentBlock[],
  animations: AnimationProject[] = [],
  galleries: GalleryCollection[] = [],
  media: MediaItem[] = []
): string {
  const mediaByUrl = new Map(media.map((m) => [m.url, m]));
  return blocks
    .map((block, blockIdx) => {
      const d = block.data;
      const scrollAttr =
        d.scrollEffect && d.scrollEffect !== 'none'
          ? ` data-vsl-scroll="${escapeHtml(d.scrollEffect)}" data-vsl-delay="${Math.min(400, blockIdx * 60)}"`
          : '';
      switch (block.type) {
        case 'heading': {
          const level = d.level || 2;
          return `<h${level}${scrollAttr}>${escapeHtml(d.text || '')}</h${level}>`;
        }
        case 'paragraph':
          return `<p${scrollAttr}>${escapeHtml(d.text || '')}</p>`;
        case 'image': {
          const fx = d.imageEffects || mediaByUrl.get(d.url || '')?.effects;
          const filterCss = buildImageFilterCss(fx);
          const filterStyle = filterCss !== 'none' ? ` style="filter:${escapeHtml(filterCss)}"` : '';
          const wrapClasses = ['vsl-fx-wrap', getImageHoverClass(fx?.hoverEffect), getImageFrameClass(fx?.frame)]
            .filter(Boolean)
            .join(' ');
          const vig =
            fx && fx.vignette > 0
              ? `<span style="position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 ${Math.round(fx.vignette * 1.4)}px rgba(0,0,0,${(fx.vignette / 100).toFixed(2)})"></span>`
              : '';
          return `<figure class="vsl-figure"${scrollAttr}><span class="${wrapClasses}"><img src="${escapeHtml(sanitizeMediaUrl(d.url || ''))}" alt="${escapeHtml(d.alt || '')}" loading="lazy"${filterStyle} />${vig}</span>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
        }
        case 'gallery': {
          const resolved = resolveGallerySlides(d, galleries, media);
          const imgs = resolved.slides
            .map((img) => {
              const filterCss = buildImageFilterCss(img.effects);
              const filterStyle = filterCss !== 'none' ? ` style="filter:${escapeHtml(filterCss)}"` : '';
              const extraClasses = ['vsl-lightbox-item', 'vsl-fx-wrap', getImageHoverClass(img.effects?.hoverEffect), getImageFrameClass(img.effects?.frame)]
                .filter(Boolean)
                .join(' ');
              return `<a href="${escapeHtml(sanitizeMediaUrl(img.url))}" class="${extraClasses}" data-caption="${escapeHtml(img.caption || img.alt)}"><img src="${escapeHtml(sanitizeMediaUrl(img.url))}" alt="${escapeHtml(img.alt)}" loading="lazy"${filterStyle} /></a>`;
            })
            .join('');
          const titleAttr = resolved.galleryName ? ` data-gallery-name="${escapeHtml(resolved.galleryName)}"` : '';
          return `<div class="vsl-gallery" data-vsl-lightbox="true" data-columns="${resolved.columns}"${titleAttr}${scrollAttr} style="grid-template-columns:repeat(${resolved.columns},minmax(0,1fr))">${imgs}</div>`;
        }
        case 'media': {
          const safeSrc = escapeHtml(sanitizeUrl(d.url || ''));
          if (d.mediaType === 'audio') {
            return `<figure class="vsl-plyr-wrap"${scrollAttr}><audio controls preload="metadata" src="${safeSrc}"></audio>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
          }
          return `<figure class="vsl-plyr-wrap"${scrollAttr}><video controls playsinline preload="metadata" src="${safeSrc}"></video>${d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : ''}</figure>`;
        }
        case 'quote':
          return `<blockquote${scrollAttr}><p>${escapeHtml(d.text || '')}</p>${d.author ? `<cite>— ${escapeHtml(d.author)}</cite>` : ''}</blockquote>`;
        case 'code':
          return `<pre${scrollAttr}><code class="lang-${escapeHtml(d.language || 'text')}">${escapeHtml(d.text || '')}</code></pre>`;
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
  media: MediaItem[] = []
): string {
  if (entry.editorMode === 'blocks' && entry.blocks.length > 0) {
    return renderBlocksToStaticHtml(entry.blocks, animations, galleries, media);
  }
  if (entry.editorMode === 'markdown') {
    return markdownToSafeHtml(entry.contentMarkdown);
  }
  // Safe WYSIWYG fallback: strip script/event handler tags
  return (entry.contentHtml || markdownToSafeHtml(entry.contentMarkdown))
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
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
