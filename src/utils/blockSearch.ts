import type { ContentBlock } from '../types/cms';

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function pushText(bucket: string[], value: unknown): void {
  if (typeof value !== 'string') return;
  const cleaned = stripHtmlTags(value).replace(/\s+/g, ' ').trim();
  if (!cleaned) return;
  // Skip bare URLs, data URIs, hex colors, CSS snippets, and opaque technical tokens
  if (/^(https?:\/\/|data:|blob:|\/api\/|\/assets\/|\/src\/|#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$)/i.test(cleaned)) {
    return;
  }
  if (/^(rgba?|hsla?|linear-gradient|radial-gradient|conic-gradient)\(/i.test(cleaned)) {
    return;
  }
  if (/^[a-z0-9_-]+$/i.test(cleaned) && (cleaned.startsWith('blk_') || cleaned.startsWith('tr_') || cleaned.startsWith('col_'))) {
    return;
  }
  bucket.push(cleaned);
}

const SKIP_KEYS = new Set<string>([
  'id',
  'type',
  'url',
  'src',
  'href',
  'linkUrl',
  'ctaUrl',
  'secondaryCtaUrl',
  'targetUrl',
  'coverUrl',
  'audioUrl',
  'videoUrl',
  'posterUrl',
  'imageUrl',
  'beforeUrl',
  'afterUrl',
  'lottieUrl',
  'fileUrl',
  'avatarUrl',
  'iconUrl',
  'thumbnailUrl',
  'bgImageUrl',
  'backgroundImage',
  'color',
  'bgColor',
  'backgroundColor',
  'textColor',
  'accentColor',
  'borderColor',
  'shadowColor',
  'waveColor',
  'progressColor',
  'cursorColor',
  'buttonColor',
  'buttonTextColor',
  'surfaceColor',
  'primaryColor',
  'secondaryColor',
  'labelColor',
  'labelAccentColor',
  'labelInkColor',
  'labelStyle',
  'fontFamily',
  'fontWeight',
  'alignment',
  'align',
  'layout',
  'variant',
  'theme',
  'themePreset',
  'preset',
  'style',
  'shape',
  'size',
  'aspectRatio',
  'heightPreset',
  'shadowPreset',
  'transitionStyle',
  'activeTrackHighlight',
  'sidePanelMode',
  'sidePanelPosition',
  'animation',
  'effect',
  'sketchCode',
  'jsCode',
  'cssCode',
  'customCss',
  'embedHtml',
  'svg',
  'svgCode',
  'lottieJson',
  'dataJson',
  'icon',
  'iconName',
  'language',
  'currency',
  'targetEntryId',
  'targetEntryType',
  'targetSlug',
  'createdAt',
  'updatedAt',
  'dateIso',
  'targetDate',
]);

function isTechnicalKey(key: string): boolean {
  if (SKIP_KEYS.has(key)) return true;
  if (/(Url|Href|Color|Style|Preset|Mode|Variant|Align|Position|Shape|Ratio|Size|Px|Ms|Deg|Opacity|Radius|Shadow|Gradient|Font|Icon|Code|Json|Svg|Html)$/i.test(key)) {
    return true;
  }
  return false;
}

function isEnumLikeToken(val: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val) && val.length <= 28 && !/\s/.test(val) && (val.includes('-') || /^(true|false|auto|none|left|right|center|top|bottom|dark|light|solid|outline|ghost|small|medium|large|normal|cover|contain|grid|list|both|hidden|rounded|square|pill|circle|shadow|rainbow|minimal)$/i.test(val));
}

function collectFromValue(value: unknown, bucket: string[], depth: number): void {
  if (value == null || depth > 10) return;
  if (typeof value === 'string') {
    if (!isEnumLikeToken(value.trim())) {
      pushText(bucket, value);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectFromValue(item, bucket, depth + 1);
    }
    return;
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    for (const [key, val] of Object.entries(obj)) {
      if (val == null) continue;
      if (key === 'blocks' && Array.isArray(val)) {
        collectFromBlocks(val as ContentBlock[], bucket, depth + 1);
        continue;
      }
      if (isTechnicalKey(key)) continue;
      if (typeof val === 'string') {
        // Explicit human text keys are always kept even if single lowercase/hyphenated token (e.g. search probe tokens)
        if (
          key === 'text' ||
          key === 'title' ||
          key === 'subtitle' ||
          key === 'heading' ||
          key === 'subheading' ||
          key === 'eyebrow' ||
          key === 'caption' ||
          key === 'description' ||
          key === 'summary' ||
          key === 'details' ||
          key === 'excerpt' ||
          key === 'alt' ||
          key === 'label' ||
          key === 'name' ||
          key === 'artist' ||
          key === 'album' ||
          key === 'question' ||
          key === 'quoteAuthor' ||
          key === 'calloutTitle' ||
          key === 'symbol' ||
          key === 'badge' ||
          key === 'code'
        ) {
          pushText(bucket, val);
        } else if (!isEnumLikeToken(val.trim())) {
          pushText(bucket, val);
        }
      } else if (typeof val === 'object') {
        collectFromValue(val, bucket, depth + 1);
      }
    }
  }
}

function collectFromBlocks(blocks: ContentBlock[] | undefined, bucket: string[], depth = 0): void {
  if (!Array.isArray(blocks) || depth > 10) return;
  for (const block of blocks) {
    if (!block || !block.data) continue;
    collectFromValue(block.data, bucket, depth + 1);
  }
}

export function extractBlocksSearchText(blocks: ContentBlock[] | undefined, maxLength = 12000): string {
  const bucket: string[] = [];
  collectFromBlocks(blocks, bucket, 0);
  const joined = bucket.join(' ').replace(/\s+/g, ' ').trim();
  return joined.length > maxLength ? joined.slice(0, maxLength).trim() : joined;
}

export interface SearchableEntryLike {
  editorMode?: string;
  blocks?: ContentBlock[];
  contentMarkdown?: string;
  contentHtml?: string;
  markdown?: string;
  html?: string;
  excerpt?: string;
}

export function extractEntrySearchText(entry: SearchableEntryLike): string {
  const parts: string[] = [];
  if (Array.isArray(entry.blocks) && entry.blocks.length > 0 && (!entry.editorMode || entry.editorMode === 'blocks')) {
    const blocksText = extractBlocksSearchText(entry.blocks);
    if (blocksText) parts.push(blocksText);
  }
  const mdSource = entry.contentMarkdown || entry.markdown || '';
  if (mdSource && (entry.editorMode === 'markdown' || parts.length === 0)) {
    const mdText = mdSource
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[#>*_`~\[\]()!-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (mdText) parts.push(mdText);
  }
  const htmlSource = entry.contentHtml || entry.html || '';
  if (htmlSource && (entry.editorMode === 'wysiwyg' || parts.length === 0)) {
    const htmlText = stripHtmlTags(htmlSource).replace(/\s+/g, ' ').trim();
    if (htmlText) parts.push(htmlText);
  }
  if (parts.length === 0 && entry.excerpt) {
    pushText(parts, entry.excerpt);
  }
  const combined = parts.join(' ').replace(/\s+/g, ' ').trim();
  return combined.length > 14000 ? combined.slice(0, 14000).trim() : combined;
}

export interface SearchIndexItem {
  title: string;
  url: string;
  excerpt: string;
  content?: string;
  tags?: string[];
  type: string;
}

export function scoreSearchIndexItem(item: SearchIndexItem, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;
  const title = (item.title || '').toLowerCase();
  const excerpt = (item.excerpt || '').toLowerCase();
  const tags = (item.tags || []).join(' ').toLowerCase();
  const content = (item.content || '').toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);

  let score = 0;
  if (title.includes(q)) score += title.startsWith(q) ? 16 : 10;
  if (tags.includes(q)) score += 7;
  if (excerpt.includes(q)) score += 5;
  if (content.includes(q)) score += 4;

  if (tokens.length > 1) {
    let matchedTokens = 0;
    for (const tok of tokens) {
      let tokMatched = false;
      if (title.includes(tok)) {
        score += 4;
        tokMatched = true;
      }
      if (tags.includes(tok)) {
        score += 2.5;
        tokMatched = true;
      }
      if (excerpt.includes(tok)) {
        score += 1.5;
        tokMatched = true;
      }
      if (content.includes(tok)) {
        score += 1.5;
        tokMatched = true;
      }
      if (tokMatched) matchedTokens++;
    }
    if (matchedTokens === tokens.length) {
      score += 4;
    } else if (score === 0) {
      return 0;
    }
  }
  return score;
}

export function buildSearchMatchSnippet(item: SearchIndexItem, rawQuery: string, maxLen = 150): string {
  const q = rawQuery.trim().toLowerCase();
  const content = (item.content || '').trim();
  const excerpt = (item.excerpt || '').trim();
  if (!q) return excerpt || content.slice(0, maxLen);

  const tokens = q.split(/\s+/).filter(Boolean);
  const findPos = (haystack: string): number => {
    const low = haystack.toLowerCase();
    const exact = low.indexOf(q);
    if (exact !== -1) return exact;
    for (const tok of tokens) {
      const idx = low.indexOf(tok);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  if (content) {
    const pos = findPos(content);
    if (pos !== -1) {
      const start = Math.max(0, pos - 42);
      const end = Math.min(content.length, start + maxLen);
      const prefix = start > 0 ? '…' : '';
      const suffix = end < content.length ? '…' : '';
      return `${prefix}${content.slice(start, end).trim()}${suffix}`;
    }
  }
  return excerpt || content.slice(0, maxLen);
}
