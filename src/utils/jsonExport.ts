import type {
  AuthorItem,
  CmsStateBundle,
  ContentBlock,
  JsonExportCollectionKey,
  JsonExportFormat,
  JsonExportOptions,
  PageEntry,
  PostEntry,
} from '../types/cms';

export const ALL_JSON_EXPORT_COLLECTIONS: Array<{
  key: JsonExportCollectionKey;
  label: string;
  group: 'content' | 'structure' | 'design' | 'commerce';
}> = [
  { key: 'posts', label: 'Posts', group: 'content' },
  { key: 'pages', label: 'Pages', group: 'content' },
  { key: 'categories', label: 'Categories', group: 'content' },
  { key: 'tags', label: 'Tags', group: 'content' },
  { key: 'authors', label: 'Authors', group: 'content' },
  { key: 'media', label: 'Media Library', group: 'content' },
  { key: 'galleries', label: 'Galleries', group: 'content' },
  { key: 'menus', label: 'Navigation Menus', group: 'structure' },
  { key: 'globals', label: 'Footer & Globals', group: 'structure' },
  { key: 'blueprints', label: 'Field Blueprints', group: 'structure' },
  { key: 'siteSettings', label: 'Site Settings', group: 'structure' },
  { key: 'themes', label: 'Themes & Post Cards', group: 'design' },
  { key: 'fonts', label: 'Typography & Fonts', group: 'design' },
  { key: 'animations', label: 'SVG Animations', group: 'design' },
  { key: 'plugins', label: 'Plugins', group: 'design' },
  { key: 'products', label: 'Store Products', group: 'commerce' },
  { key: 'coupons', label: 'Store Coupons', group: 'commerce' },
];

const VALID_COLLECTION_SET = new Set<JsonExportCollectionKey>(
  ALL_JSON_EXPORT_COLLECTIONS.map((c) => c.key)
);

const VALID_FORMATS = new Set<JsonExportFormat>(['cms-bundle', 'headless-api', 'json-feed']);

export const DEFAULT_JSON_EXPORT_OPTIONS: JsonExportOptions = {
  format: 'cms-bundle',
  collections: [
    'posts',
    'pages',
    'categories',
    'tags',
    'authors',
    'media',
    'galleries',
    'menus',
    'globals',
    'blueprints',
    'themes',
    'fonts',
    'products',
    'coupons',
    'plugins',
    'animations',
    'siteSettings',
  ],
  publishedOnly: false,
  includeRevisions: false,
  includeBlocks: true,
  includeHtml: true,
  includeMarkdown: true,
  redactPrivateData: true,
  pretty: true,
  filename: 'verselio-export',
};

export function sanitizeJsonFilename(raw: string | undefined, fallback = 'verselio-export'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/\.json$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${cleaned || fallback}.json`;
}

export function normalizeJsonExportOptions(
  raw?: Partial<JsonExportOptions> | null,
  siteName?: string
): JsonExportOptions {
  const src = raw && typeof raw === 'object' ? raw : {};
  const format: JsonExportFormat = VALID_FORMATS.has(src.format as JsonExportFormat)
    ? (src.format as JsonExportFormat)
    : DEFAULT_JSON_EXPORT_OPTIONS.format;

  const collections = Array.isArray(src.collections)
    ? Array.from(
        new Set(
          src.collections.filter((c): c is JsonExportCollectionKey =>
            VALID_COLLECTION_SET.has(c as JsonExportCollectionKey)
          )
        )
      )
    : [...DEFAULT_JSON_EXPORT_OPTIONS.collections];

  const defaultSlug = String(siteName || 'verselio')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const rawFilename =
    typeof src.filename === 'string' && src.filename.trim()
      ? src.filename
      : format === 'json-feed'
        ? `${defaultSlug || 'verselio'}-feed`
        : format === 'headless-api'
          ? `${defaultSlug || 'verselio'}-headless-api`
          : `${defaultSlug || 'verselio'}-export`;

  return {
    format,
    collections,
    publishedOnly: typeof src.publishedOnly === 'boolean' ? src.publishedOnly : DEFAULT_JSON_EXPORT_OPTIONS.publishedOnly,
    includeRevisions:
      typeof src.includeRevisions === 'boolean' ? src.includeRevisions : DEFAULT_JSON_EXPORT_OPTIONS.includeRevisions,
    includeBlocks: typeof src.includeBlocks === 'boolean' ? src.includeBlocks : DEFAULT_JSON_EXPORT_OPTIONS.includeBlocks,
    includeHtml: typeof src.includeHtml === 'boolean' ? src.includeHtml : DEFAULT_JSON_EXPORT_OPTIONS.includeHtml,
    includeMarkdown:
      typeof src.includeMarkdown === 'boolean' ? src.includeMarkdown : DEFAULT_JSON_EXPORT_OPTIONS.includeMarkdown,
    redactPrivateData:
      typeof src.redactPrivateData === 'boolean' ? src.redactPrivateData : DEFAULT_JSON_EXPORT_OPTIONS.redactPrivateData,
    pretty: typeof src.pretty === 'boolean' ? src.pretty : DEFAULT_JSON_EXPORT_OPTIONS.pretty,
    filename: sanitizeJsonFilename(rawFilename, 'verselio-export').replace(/\.json$/i, ''),
  };
}

function extractPlainTextFromBlocks(blocks: ContentBlock[]): string {
  const parts: string[] = [];
  for (const b of blocks || []) {
    if (b.data?.text) parts.push(String(b.data.text));
    if (b.data?.caption) parts.push(String(b.data.caption));
    if (b.data?.kineticText?.text) parts.push(String(b.data.kineticText.text));
    if (Array.isArray(b.data?.items)) {
      for (const item of b.data.items) {
        if (item.label || item.value) parts.push(`${item.label}: ${item.value}`);
      }
    }
    if (Array.isArray(b.data?.timelineItems)) {
      for (const item of b.data.timelineItems) {
        parts.push([item.date, item.title, item.description].filter(Boolean).join(' — '));
      }
    }
    if (Array.isArray(b.data?.visualTimelineItems)) {
      for (const item of b.data.visualTimelineItems) {
        parts.push([item.date, item.title, item.subtitle, item.description].filter(Boolean).join(' — '));
      }
    }
  }
  return parts.join('\n\n').trim();
}

function estimateReadingMinutes(entry: PostEntry | PageEntry): number {
  const source = [
    entry.excerpt || '',
    entry.contentMarkdown || '',
    extractPlainTextFromBlocks(entry.blocks || []),
  ]
    .join(' ')
    .trim();
  const words = source ? source.split(/\s+/).length : 0;
  return Math.max(1, Math.round(words / 220));
}

function sanitizePostEntry(post: PostEntry, opts: JsonExportOptions): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: post.id,
    type: post.type,
    title: post.title,
    slug: post.slug,
    monthFolder: post.monthFolder,
    status: post.status,
    hidden: Boolean(post.hidden),
    scheduledAt: post.scheduledAt,
    order: post.order,
    featured: post.featured,
    excerpt: post.excerpt,
    editorMode: post.editorMode,
    heroImage: post.heroImage,
    categoryIds: post.categoryIds,
    tags: post.tags,
    showTagsAtEnd: post.showTagsAtEnd,
    showPostNavigation: post.showPostNavigation,
    captcha: post.captcha,
    authorId: post.authorId,
    blueprintId: post.blueprintId,
    customFields: post.customFields,
    seo: post.seo,
    ratingAvg: post.ratingAvg ?? 0,
    ratingCount: post.ratingCount ?? 0,
    likesCount: post.likesCount ?? 0,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    views: post.views,
  };

  if (opts.includeBlocks) out.blocks = post.blocks;
  if (opts.includeMarkdown) out.contentMarkdown = post.contentMarkdown;
  if (opts.includeHtml) out.contentHtml = post.contentHtml;
  if (opts.includeRevisions) out.revisions = post.revisions;

  out.paywall = opts.redactPrivateData
    ? {
        enabled: post.paywall.enabled,
        price: post.paywall.price,
        currency: post.paywall.currency,
        previewExcerpt: post.paywall.previewExcerpt,
      }
    : post.paywall;

  if (!opts.redactPrivateData) {
    out.workflow = post.workflow;
    if (post.customFile) out.customFile = post.customFile;
  }

  return out;
}

function sanitizePageEntry(page: PageEntry, opts: JsonExportOptions): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: page.id,
    type: page.type,
    title: page.title,
    slug: page.slug,
    monthFolder: page.monthFolder,
    status: page.status,
    hidden: Boolean(page.hidden),
    scheduledAt: page.scheduledAt,
    parentId: page.parentId,
    order: page.order,
    template: page.template,
    is404: page.is404,
    excerpt: page.excerpt,
    editorMode: page.editorMode,
    heroImage: page.heroImage,
    categoryIds: page.categoryIds,
    tags: page.tags,
    showTagsAtEnd: page.showTagsAtEnd,
    captcha: page.captcha,
    authorId: page.authorId,
    blueprintId: page.blueprintId,
    customFields: page.customFields,
    seo: page.seo,
    createdAt: page.createdAt,
    updatedAt: page.updatedAt,
    views: page.views,
  };

  if (opts.includeBlocks) out.blocks = page.blocks;
  if (opts.includeMarkdown) out.contentMarkdown = page.contentMarkdown;
  if (opts.includeHtml) out.contentHtml = page.contentHtml;
  if (opts.includeRevisions) out.revisions = page.revisions;

  if (!opts.redactPrivateData) {
    out.workflow = page.workflow;
    if (page.customFile) out.customFile = page.customFile;
  }

  return out;
}

function sanitizeAuthor(author: AuthorItem, redactPrivateData: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: author.id,
    name: author.name,
    slug: author.slug,
    roleTitle: author.roleTitle,
    bio: author.bio,
    avatar: author.avatar,
    website: author.website,
    twitter: author.twitter,
    seoDescription: author.seoDescription,
  };
  if (!redactPrivateData) {
    out.email = author.email;
  }
  return out;
}

function sortPostsForExport(posts: PostEntry[]): PostEntry[] {
  return [...posts].sort((a, b) => {
    const ao = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER;
    const bo = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER;
    if (ao !== bo) return ao - bo;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function normalizeBaseUrl(siteUrl: string | undefined): string {
  const clean = String(siteUrl || 'https://verselio.local').trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(clean) ? clean : 'https://verselio.local';
}

export function buildJsonFeed11(
  state: CmsStateBundle,
  options?: { resolveAssetUrl?: (url: string) => string }
): Record<string, unknown> {
  const baseUrl = normalizeBaseUrl(state.siteSettings.siteUrl);
  const authorById = new Map(state.authors.map((a) => [a.id, a]));
  const publishedPosts = sortPostsForExport(state.posts).filter((p) => p.status === 'published' && !p.hidden);

  const toAbsoluteFeedUrl = (rawUrl: string | undefined): string | undefined => {
    if (!rawUrl) return undefined;
    const mapped = options?.resolveAssetUrl ? options.resolveAssetUrl(rawUrl) : rawUrl;
    if (!mapped) return undefined;
    if (/^https?:\/\//i.test(mapped)) return mapped;
    return `${baseUrl}/${mapped.replace(/^\/+/, '')}`;
  };

  return {
    version: 'https://jsonfeed.org/version/1.1',
    title: state.siteSettings.siteName,
    home_page_url: `${baseUrl}/`,
    feed_url: `${baseUrl}/feed.json`,
    description: state.siteSettings.seoDefaultDescription || state.siteSettings.tagline,
    language: state.siteSettings.language || 'en',
    items: publishedPosts.map((post) => {
      const author = authorById.get(post.authorId);
      const safeSlug = encodeURIComponent(post.slug || post.id);
      const itemUrl = `${baseUrl}/posts/${safeSlug}.html`;
      const publicText = post.paywall.enabled
        ? post.paywall.previewExcerpt || post.excerpt
        : extractPlainTextFromBlocks(post.blocks) || post.contentMarkdown || post.excerpt;

      return {
        id: post.id,
        url: itemUrl,
        title: post.title,
        summary: post.excerpt,
        content_text: publicText,
        image: toAbsoluteFeedUrl(post.heroImage),
        date_published: post.createdAt,
        date_modified: post.updatedAt,
        tags: (post.tags || []).map((t) => String(t || '').trim()).filter(Boolean),
        authors: author
          ? [
              {
                name: author.name,
                url: author.website || undefined,
                avatar: toAbsoluteFeedUrl(author.avatar),
              },
            ]
          : undefined,
      };
    }),
  };
}

export function buildJsonExportPayload(
  state: CmsStateBundle,
  rawOptions?: Partial<JsonExportOptions> | null
): {
  payload: Record<string, unknown>;
  options: JsonExportOptions;
  counts: Record<string, number>;
} {
  const opts = normalizeJsonExportOptions(rawOptions, state.siteSettings.siteName);
  const exportedAt = new Date().toISOString();
  const baseUrl = normalizeBaseUrl(state.siteSettings.siteUrl);
  const selected = new Set(opts.collections);

  const filteredPosts = sortPostsForExport(state.posts).filter((p) =>
    opts.publishedOnly ? p.status === 'published' && !p.hidden : true
  );
  const filteredPages = [...state.pages]
    .sort((a, b) => a.order - b.order)
    .filter((p) => (opts.publishedOnly ? p.status === 'published' && !p.hidden : true));

  if (opts.format === 'json-feed') {
    const feed = buildJsonFeed11(state);
    const items = Array.isArray(feed.items) ? feed.items : [];
    return {
      payload: feed,
      options: opts,
      counts: { posts: items.length },
    };
  }

  const authorById = new Map(state.authors.map((a) => [a.id, a]));
  const categoryById = new Map(state.categories.map((c) => [c.id, c]));

  if (opts.format === 'headless-api') {
    const data: Record<string, unknown> = {};
    const counts: Record<string, number> = {};

    if (selected.has('posts')) {
      const items = filteredPosts.map((post) => {
        const author = authorById.get(post.authorId);
        const categories = post.categoryIds
          .map((id) => categoryById.get(id))
          .filter((c): c is NonNullable<typeof c> => Boolean(c))
          .map((c) => ({ id: c.id, name: c.name, slug: c.slug }));
        const base = sanitizePostEntry(post, opts);
        return {
          ...base,
          path: `/posts/${post.slug}.html`,
          url: `${baseUrl}/posts/${encodeURIComponent(post.slug)}.html`,
          readingTimeMinutes: estimateReadingMinutes(post),
          author: author ? sanitizeAuthor(author, opts.redactPrivateData) : null,
          categories,
        };
      });
      data.posts = items;
      counts.posts = items.length;
    }

    if (selected.has('pages')) {
      const items = filteredPages.map((page) => {
        const author = authorById.get(page.authorId);
        const base = sanitizePageEntry(page, opts);
        return {
          ...base,
          path: page.is404 ? '/404.html' : page.slug === 'index' ? '/' : `/${page.slug}.html`,
          url: page.is404
            ? `${baseUrl}/404.html`
            : page.slug === 'index'
              ? `${baseUrl}/`
              : `${baseUrl}/${encodeURIComponent(page.slug)}.html`,
          readingTimeMinutes: estimateReadingMinutes(page),
          author: author ? sanitizeAuthor(author, opts.redactPrivateData) : null,
        };
      });
      data.pages = items;
      counts.pages = items.length;
    }

    if (selected.has('categories')) {
      data.categories = state.categories;
      counts.categories = state.categories.length;
    }
    if (selected.has('tags')) {
      data.tags = state.tags;
      counts.tags = state.tags.length;
    }
    if (selected.has('authors')) {
      data.authors = state.authors.map((a) => sanitizeAuthor(a, opts.redactPrivateData));
      counts.authors = state.authors.length;
    }
    if (selected.has('media')) {
      data.media = state.media;
      counts.media = state.media.length;
    }
    if (selected.has('galleries')) {
      data.galleries = state.galleries;
      counts.galleries = state.galleries.length;
    }
    if (selected.has('menus')) {
      data.menus = state.menus;
      counts.menus = state.menus.length;
    }
    if (selected.has('globals')) {
      data.globals = state.globals;
      counts.globals = 1;
    }
    if (selected.has('products')) {
      const products = opts.publishedOnly ? state.products.filter((p) => p.active) : state.products;
      data.products = products;
      counts.products = products.length;
    }
    if (selected.has('siteSettings')) {
      data.siteSettings = state.siteSettings;
      counts.siteSettings = 1;
    }

    return {
      payload: {
        schema: 'verselio.headless.api/v1',
        exportedAt,
        site: {
          name: state.siteSettings.siteName,
          tagline: state.siteSettings.tagline,
          url: baseUrl,
          language: state.siteSettings.language,
          timezone: state.siteSettings.timezone,
        },
        counts,
        data,
      },
      options: opts,
      counts,
    };
  }

  // Default: 'cms-bundle' — Portable CMS JSON export (strictly excludes users, orders, paymentGateways, securitySettings, backups)
  const collections: Record<string, unknown> = {};
  const counts: Record<string, number> = {};

  if (selected.has('posts')) {
    const posts = filteredPosts.map((p) => sanitizePostEntry(p, opts));
    collections.posts = posts;
    counts.posts = posts.length;
  }
  if (selected.has('pages')) {
    const pages = filteredPages.map((p) => sanitizePageEntry(p, opts));
    collections.pages = pages;
    counts.pages = pages.length;
  }
  if (selected.has('categories')) {
    collections.categories = state.categories;
    counts.categories = state.categories.length;
  }
  if (selected.has('tags')) {
    collections.tags = state.tags;
    counts.tags = state.tags.length;
  }
  if (selected.has('authors')) {
    collections.authors = state.authors.map((a) => sanitizeAuthor(a, opts.redactPrivateData));
    counts.authors = state.authors.length;
  }
  if (selected.has('media')) {
    collections.media = state.media;
    counts.media = state.media.length;
  }
  if (selected.has('galleries')) {
    collections.galleries = state.galleries;
    counts.galleries = state.galleries.length;
  }
  if (selected.has('menus')) {
    collections.menus = state.menus;
    counts.menus = state.menus.length;
  }
  if (selected.has('globals')) {
    collections.globals = state.globals;
    counts.globals = 1;
  }
  if (selected.has('blueprints')) {
    collections.blueprints = state.blueprints;
    counts.blueprints = state.blueprints.length;
  }
  if (selected.has('themes')) {
    collections.themes = state.themes;
    counts.themes = state.themes.length;
  }
  if (selected.has('fonts')) {
    collections.fonts = state.fonts;
    counts.fonts = state.fonts.presets.length;
  }
  if (selected.has('products')) {
    const products = opts.publishedOnly ? state.products.filter((p) => p.active) : state.products;
    collections.products = products;
    counts.products = products.length;
  }
  if (selected.has('coupons')) {
    const coupons = opts.publishedOnly ? state.coupons.filter((c) => c.active) : state.coupons;
    collections.coupons = coupons;
    counts.coupons = coupons.length;
  }
  if (selected.has('plugins')) {
    collections.plugins = state.plugins;
    counts.plugins = state.plugins.length;
  }
  if (selected.has('animations')) {
    collections.animations = state.animations;
    counts.animations = state.animations.length;
  }
  if (selected.has('siteSettings')) {
    collections.siteSettings = state.siteSettings;
    counts.siteSettings = 1;
  }

  return {
    payload: {
      schema: 'verselio.cms.export/v1',
      generator: 'Verselio Flat-File CMS',
      exportedAt,
      redacted: opts.redactPrivateData,
      publishedOnly: opts.publishedOnly,
      site: {
        name: state.siteSettings.siteName,
        tagline: state.siteSettings.tagline,
        url: baseUrl,
        language: state.siteSettings.language,
      },
      counts,
      collections,
    },
    options: opts,
    counts,
  };
}

export function serializeJsonExport(
  state: CmsStateBundle,
  rawOptions?: Partial<JsonExportOptions> | null
): {
  jsonString: string;
  byteSize: number;
  filename: string;
  counts: Record<string, number>;
  options: JsonExportOptions;
} {
  const { payload, options, counts } = buildJsonExportPayload(state, rawOptions);
  const jsonString = options.pretty ? JSON.stringify(payload, null, 2) : JSON.stringify(payload);
  const byteSize = new TextEncoder().encode(jsonString).length;
  const filename = sanitizeJsonFilename(options.filename, 'verselio-export');
  return { jsonString, byteSize, filename, counts, options };
}

export function buildSingleEntryJson(
  entry: PostEntry | PageEntry,
  state: CmsStateBundle,
  options: { pretty?: boolean; redactPrivateData?: boolean } = {}
): { jsonString: string; filename: string } {
  const pretty = options.pretty !== false;
  const redactPrivateData = options.redactPrivateData !== false;
  const opts = normalizeJsonExportOptions({
    format: 'headless-api',
    redactPrivateData,
    includeBlocks: true,
    includeHtml: true,
    includeMarkdown: true,
    includeRevisions: false,
    pretty,
  });

  const author = state.authors.find((a) => a.id === entry.authorId);
  const categories = entry.categoryIds
    .map((id) => state.categories.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .map((c) => ({ id: c.id, name: c.name, slug: c.slug }));

  const sanitized =
    entry.type === 'post' ? sanitizePostEntry(entry, opts) : sanitizePageEntry(entry, opts);

  const payload = {
    schema: 'verselio.entry.export/v1',
    exportedAt: new Date().toISOString(),
    redacted: redactPrivateData,
    entry: {
      ...sanitized,
      readingTimeMinutes: estimateReadingMinutes(entry),
      author: author ? sanitizeAuthor(author, redactPrivateData) : null,
      categories,
    },
  };

  return {
    jsonString: pretty ? JSON.stringify(payload, null, 2) : JSON.stringify(payload),
    filename: sanitizeJsonFilename(`${entry.type}-${entry.slug || entry.id}`, `${entry.type}-export`),
  };
}
