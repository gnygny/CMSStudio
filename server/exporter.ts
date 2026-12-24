import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import JSZip from 'jszip';
import { DEMO_AUDIO_SPECS, getDemoAudioBuffer, resolveDemoAudioIdFromUrl } from './demoAudio';
import { SAMPLE_LOTTIE_ORBIT_JSON } from '../src/utils/lottieRenderer';
import type { ContentBlock, CmsStateBundle, EpubExportOptions, MenuItemNode, PageEntry, PostEntry } from '../src/types/cms';
import { escapeHtml, markdownToSafeHtml, renderEntryBodyHtml, sanitizeUrl } from '../src/utils/content';
import {
  buildImageFilterCss,
  buildScrollEffectsCss,
  normalizeScrollEffects,
  resolveThemeColorModes,
} from '../src/utils/effects';
import { buildGeometricClipPath } from '../src/utils/masks';
import { normalizeHeroParallax } from '../src/utils/visualBlocks';
import { slugify } from '../src/utils/blueprints';
import {
  buildPostCardCss,
  estimateReadingMinutes,
  isFlipFlopAnimation,
  normalizePostCardDesign,
  normalizeVideoBackgroundConfig,
  sortPostsByOrder,
} from '../src/utils/postCardDesign';
import { getEnabledGatewayList, sanitizeShopifyVariantId } from '../src/utils/store';
import {
  buildEpubStylesheet,
  normalizeEpubOptions,
} from '../src/utils/epub';
import { buildJsonFeed11 } from '../src/utils/jsonExport';
import { buildEntryCaptchaGateHtml } from '../src/utils/captcha';
import { renderPostNavigationHtml } from '../src/utils/postNavigation';
import { optimizeCss, optimizeHtml, optimizeJs } from '../src/utils/exportOptimizer';
import {
  safeExportSlug,
  sanitizeAliasPath,
  sanitizeCssColor,
  sanitizeCssFontStack,
  sanitizeCssLength,
  sanitizeHtmlStrict,
  sanitizeMediaUrl,
  sanitizeShopifyDomain,
} from '../src/utils/security';
import {
  buildSitePluginsCss,
  findPluginById,
  matchPopupToPage,
  normalizePopupPluginConfig,
  normalizeTickerConfig,
  normalizeTopToPageConfig,
  POPUP_PLUGIN_ID,
  resolvePopupActionHref,
  resolveTickerLinkHref,
  TICKER_PLUGIN_ID,
  TOP_TO_PAGE_PLUGIN_ID,
} from '../src/utils/sitePlugins';
import {
  isSafeHttpEmbedUrl,
  normalizeResponsiveEmbed,
  normalizeSocialEmbed,
  resolveSocialEmbed,
  sanitizeCustomHeadHtml,
} from '../src/utils/advancedBlocks';
import { analyzeDeepVaultExport, analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import {
  buildClientPdfInvoiceHelperJs,
  buildModernBlocksRuntimeJs,
  buildModernBlocksStaticCss,
} from '../src/utils/modernBlocksExportAssets';
import {
  buildUiArcStaticCss,
  buildUiArcStaticJs,
  type UiArcExportFeatureFlags,
} from '../src/utils/uiArcExportAssets';
import { extractEntrySearchText } from '../src/utils/blockSearch';
import { renderIconSvg } from '../src/utils/iconLibrary';
import { renderCardStackStaticHtml } from '../src/utils/uiArcBlocks';
import { buildStaticInteractionSoundsRuntimeJs } from '../src/utils/interactionSounds';
import {
  buildThreeJsStaticModuleJs,
  extractCustomThreeJsScenesFromState,
} from '../src/utils/threeJsScene';
import { buildAudioReaderStaticModuleJs } from '../src/utils/audioReader';
import { wrapImgWithAutoParallax } from '../src/utils/imgAutoParallax';
import {
  buildCustomPointerStaticCss,
  buildCustomPointerStaticJs,
} from '../src/utils/customPointer';
import {
  buildPageLoaderStaticCss,
  buildPageLoaderStaticJs,
  renderPageLoaderOverlayHtml,
  shouldRenderPageLoaderForKind,
} from '../src/utils/pageLoadingSpinner';
import { renderMainMenuStaticHtml } from '../src/utils/mainMenuBlock';
import { collectP5jsExportFiles } from '../src/utils/p5jsBlock';
import { buildMusicAnimatorStaticJs } from '../src/utils/musicAnimator';

function resolveUiArcExportFlags(
  state: CmsStateBundle,
  manifest: ReturnType<typeof analyzeExportFeatures>
): UiArcExportFeatureFlags {
  const theme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  return {
    splitButton: manifest.hasSplitButton,
    floatingButtons: manifest.hasFloatingButtons,
    expandableCard: manifest.hasExpandableCard,
    bubbleAnimation: manifest.hasBubbleAnimation,
    lottie: manifest.hasLottie,
    iconShowcase: manifest.hasIconShowcase,
    announcementBar: manifest.hasAnnouncementBar,
    countdown: manifest.hasCountdown,
    metricCard: manifest.hasMetricCard,
    imageCompare: manifest.hasImageCompare,
    cardStack: manifest.hasCardStack,
    videoHero: manifest.hasVideoHero,
    fullscreenMedia: manifest.hasFullscreenMedia,
    threeJsScene: manifest.hasThreeJsScene,
    audioReader: manifest.hasAudioReader,
    imgAutoParallax: manifest.hasImgAutoParallax,
    fullWidthMedia: manifest.hasFullWidthMedia,
    megaMenuMorph: manifest.hasMegaMenuMorph,
    mainMenu: manifest.hasMainMenu,
    animatedGradient: manifest.hasAnimatedGradient,
    videoStories: manifest.hasVideoStories,
    carousel3d: manifest.hasCarousel3d,
    kineticText: manifest.hasKineticText,
    p5js: manifest.hasP5js,
    vfxImage: manifest.hasVfxImageEffects,
    vinylPlayer: manifest.hasVinylPlayer,
    musicAnimator: manifest.hasMusicAnimator,
    themeSwitchAnimation: theme?.themeSwitchAnimation || 'circle-reveal',
    themeSwitchDurationMs: theme?.themeSwitchDurationMs || 520,
  };
}

function safeInlineJson(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
    .replace(/<\/script/gi, '<\\/script');
}

function stripXmlCtrl(str: string): string {
  return String(str ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function resolveDiskMediaPath(url: string, extraMediaDirs: string[] = []): string | null {
  if (!url) return null;
  if (url.startsWith('/src/assets/images/')) {
    const rel = url.replace(/^\//, '');
    const roots = [process.env.VERSELIO_ASSETS_ROOT, process.cwd()].filter((r): r is string => Boolean(r));
    for (const root of roots) {
      const base = path.resolve(root, 'src', 'assets', 'images');
      const candidate = path.resolve(root, rel);
      if (candidate.startsWith(base + path.sep) && fs.existsSync(candidate)) {
        return candidate;
      }
    }
  }
  if (
    url.startsWith('/src/assets/videos/') ||
    url === '/api/media/talking-avatar-woman.mp4' ||
    url === '/api/media/talking-avatar-man.mp4'
  ) {
    const fname = path.basename(url);
    if (!fname || fname === '.' || fname === '..') return null;
    const roots = [process.env.VERSELIO_ASSETS_ROOT, process.cwd()].filter((r): r is string => Boolean(r));
    const relDirs = [
      ['src', 'assets', 'videos'],
      ['public', 'assets', 'videos'],
      ['dist', 'assets', 'videos'],
      ['dist', 'src', 'assets', 'videos'],
    ];
    for (const root of roots) {
      for (const parts of relDirs) {
        const base = path.resolve(root, ...parts);
        const candidate = path.resolve(base, fname);
        if (candidate.startsWith(base + path.sep) && fs.existsSync(candidate)) {
          return candidate;
        }
      }
    }
  }
  if (url.startsWith('/api/media/file/')) {
    let rawName = '';
    try {
      rawName = decodeURIComponent(url.slice('/api/media/file/'.length));
    } catch {
      return null;
    }
    const fname = path.basename(rawName);
    if (!fname || fname === '.' || fname === '..') return null;
    const mediaDirs = Array.from(
      new Set(
        [
          ...extraMediaDirs.map((d) => (d ? path.resolve(d) : '')),
          process.env.VERSELIO_DATA_DIR ? path.resolve(process.env.VERSELIO_DATA_DIR, 'data', 'media') : '',
          path.resolve(process.cwd(), 'verselio-store', 'data', 'media'),
          path.resolve(process.cwd(), 'verselio-vault', 'media'),
        ].filter(Boolean)
      )
    );
    for (const dir of mediaDirs) {
      const candidate = path.resolve(dir, fname);
      if (candidate.startsWith(dir + path.sep) && fs.existsSync(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

function guessImageMime(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.avif') return 'image/avif';
  if (ext === '.mp4' || ext === '.m4v') return 'video/mp4';
  if (ext === '.webm') return 'video/webm';
  if (ext === '.ogg' || ext === '.ogv') return 'video/ogg';
  if (ext === '.json') return 'application/json';
  if (ext === '.lottie') return 'application/octet-stream';
  return 'image/jpeg';
}

export function generateRssXml(state: CmsStateBundle): string {
  const { siteSettings, posts, authors } = state;
  const safeSiteUrl = sanitizeUrl(siteSettings.siteUrl || 'https://example.com');
  const baseUrl = safeSiteUrl === '#' ? 'https://example.com' : safeSiteUrl.replace(/\/$/, '');
  const published = sortPostsByOrder(posts)
    .filter((p) => p.status === 'published' && !p.hidden)
    .slice(0, siteSettings.rssItemLimit || 20);

  const itemsXml = published
    .map((post) => {
      const author = authors.find((a) => a.id === post.authorId);
      const link = `${baseUrl}/posts/${encodeURIComponent(post.slug)}.html`;
      const rawHero = post.heroImage ? sanitizeMediaUrl(post.heroImage) : '';
      const heroUrl =
        rawHero && rawHero !== '#'
          ? rawHero.startsWith('http')
            ? rawHero
            : `${baseUrl}${rawHero.startsWith('/') ? '' : '/'}${rawHero}`
          : '';
      const enclosure = heroUrl
        ? `\n      <media:content url="${escapeHtml(stripXmlCtrl(heroUrl))}" medium="image" width="${siteSettings.rssImageWidth}" height="${siteSettings.rssImageHeight}" />\n      <enclosure url="${escapeHtml(stripXmlCtrl(heroUrl))}" type="image/jpeg" length="0" />`
        : '';
      return `    <item>
      <title>${escapeHtml(stripXmlCtrl(post.title))}</title>
      <link>${escapeHtml(stripXmlCtrl(link))}</link>
      <guid isPermaLink="true">${escapeHtml(stripXmlCtrl(link))}</guid>
      <pubDate>${new Date(post.updatedAt).toUTCString()}</pubDate>
      <author>${escapeHtml(stripXmlCtrl(author?.email || 'editorial@verselio.studio'))} (${escapeHtml(stripXmlCtrl(author?.name || 'Verselio'))})</author>
      <description>${escapeHtml(stripXmlCtrl(post.excerpt || post.seo.metaDescription))}</description>${enclosure}
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeHtml(stripXmlCtrl(siteSettings.siteName))}</title>
    <link>${escapeHtml(stripXmlCtrl(baseUrl))}</link>
    <description>${escapeHtml(stripXmlCtrl(siteSettings.tagline))}</description>
    <language>${escapeHtml(stripXmlCtrl(siteSettings.language))}</language>
    <generator>Verselio Flat-File CMS</generator>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;
}

export function generateSitemapXml(state: CmsStateBundle): string {
  const base = state.siteSettings.siteUrl.replace(/\/$/, '');
  const urls: Array<{ loc: string; lastmod: string }> = [
    { loc: `${base}/`, lastmod: new Date().toISOString() },
  ];

  for (const post of sortPostsByOrder(state.posts).filter((p) => p.status === 'published' && !p.hidden && !p.seo.noIndex)) {
    urls.push({ loc: `${base}/posts/${post.slug}.html`, lastmod: post.updatedAt });
  }
  for (const page of state.pages.filter((p) => p.status === 'published' && !p.hidden && !p.is404 && !p.seo.noIndex)) {
    const pLoc = page.slug === 'index' ? `${base}/` : `${base}/${page.slug}.html`;
    urls.push({ loc: pLoc, lastmod: page.updatedAt });
  }
  if (!state.siteSettings.storeHidden) {
    urls.push({ loc: `${base}/store.html`, lastmod: new Date().toISOString() });
  }
  if (state.siteSettings.searchEnabled !== false) {
    urls.push({ loc: `${base}/search.html`, lastmod: new Date().toISOString() });
  }

  const body = urls
    .map(
      (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${escapeHtml(u.lastmod)}</lastmod>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;
}

const BASE_SOCIAL_FRAME_ORIGINS = [
  'https://www.openstreetmap.org',
  'https://platform.twitter.com',
  'https://syndication.twitter.com',
  'https://www.youtube-nocookie.com',
  'https://www.youtube.com',
  'https://player.vimeo.com',
  'https://www.instagram.com',
  'https://www.tiktok.com',
  'https://open.spotify.com',
  'https://w.soundcloud.com',
  'https://www.linkedin.com',
  'https://embed.bsky.app',
];

function collectEmbedOriginsFromBlocks(
  blocks: ContentBlock[] | undefined,
  frameOrigins: Set<string>,
  connectOrigins: Set<string>,
  depth = 0
): void {
  if (!Array.isArray(blocks) || depth > 4) return;
  for (const b of blocks) {
    if (!b || typeof b !== 'object') continue;
    if (b.type === 'social_embed') {
      const cfg = normalizeSocialEmbed(b.data?.socialEmbed);
      const resolved = resolveSocialEmbed(cfg);
      if (resolved.embedSrc && isSafeHttpEmbedUrl(resolved.embedSrc)) {
        try {
          const parsed = new URL(resolved.embedSrc);
          if (parsed.protocol === 'https:') frameOrigins.add(parsed.origin);
        } catch {
          // ignore malformed URL
        }
      }
      if (resolved.blueskyResolve) {
        connectOrigins.add('https://public.api.bsky.app');
      }
    } else if (b.type === 'responsive_embed') {
      const cfg = normalizeResponsiveEmbed(b.data?.responsiveEmbed);
      if (cfg.url && isSafeHttpEmbedUrl(cfg.url)) {
        try {
          const parsed = new URL(cfg.url);
          if (parsed.protocol === 'https:') frameOrigins.add(parsed.origin);
        } catch {
          // ignore malformed URL
        }
      }
    } else if (b.type === 'layout_grid' && Array.isArray(b.data?.layoutGrid?.columns)) {
      for (const col of b.data.layoutGrid.columns) {
        collectEmbedOriginsFromBlocks(col?.blocks, frameOrigins, connectOrigins, depth + 1);
      }
    } else if (b.type === 'fullscreen_media' && Array.isArray(b.data?.fullscreenMedia?.blocks)) {
      collectEmbedOriginsFromBlocks(b.data.fullscreenMedia.blocks, frameOrigins, connectOrigins, depth + 1);
    } else if (b.type === 'resizable_box' && Array.isArray(b.data?.resizableBox?.blocks)) {
      collectEmbedOriginsFromBlocks(b.data.resizableBox.blocks, frameOrigins, connectOrigins, depth + 1);
    } else if (b.type === 'tabs' && Array.isArray(b.data?.tabsBlock?.tabs)) {
      for (const tab of b.data.tabsBlock.tabs) {
        collectEmbedOriginsFromBlocks(tab?.blocks, frameOrigins, connectOrigins, depth + 1);
      }
    }
  }
}

export function buildExportedStrictCsp(state?: CmsStateBundle): string {
  const frameOrigins = new Set<string>(BASE_SOCIAL_FRAME_ORIGINS);
  const connectOrigins = new Set<string>(['https://api.coingecko.com']);
  if (state) {
    for (const p of state.posts || []) {
      if (p.status === 'published' && !p.hidden) {
        collectEmbedOriginsFromBlocks(p.blocks, frameOrigins, connectOrigins);
      }
    }
    for (const pg of state.pages || []) {
      if (pg.status === 'published' && !pg.hidden) {
        collectEmbedOriginsFromBlocks(pg.blocks, frameOrigins, connectOrigins);
      }
    }
  }
  const connectList = ['\'self\'', ...connectOrigins].join(' ');
  const frameList = ['\'self\'', ...frameOrigins].join(' ');
  return `default-src 'self'; img-src 'self' data: https:; media-src 'self' data: blob: https:; font-src 'self' data: https:; connect-src ${connectList}; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-src ${frameList}; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'`;
}

function escapeNginxRegex(pathStr: string): string {
  return pathStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function generateWebServerConfigs(state: CmsStateBundle): Record<string, string> {
  const exportedCsp = buildExportedStrictCsp(state);
  const safeAliases = (state.aliases || [])
    .map((a) => ({
      fromPath: sanitizeAliasPath(a.fromPath),
      toPath: sanitizeAliasPath(a.toPath),
    }))
    .filter(
      (a): a is { fromPath: string; toPath: string } =>
        Boolean(a.fromPath && a.toPath)
    );

  const aliasRulesApache = safeAliases
    .map((a) => `Redirect 301 ${a.fromPath} ${a.toPath}`)
    .join('\n');

  const aliasRulesNginx = safeAliases
    .map((a) => `    rewrite ^${escapeNginxRegex(a.fromPath)}/?$ ${a.toPath} permanent;`)
    .join('\n');

  const aliasRulesNetlify = safeAliases
    .map((a) => `${a.fromPath} ${a.toPath} 301`)
    .join('\n');

  const aliasRulesCaddy = safeAliases
    .map((a) => `    redir ${a.fromPath} ${a.toPath} permanent`)
    .join('\n');

  const aliasRulesIis = safeAliases
    .map(
      (a, idx) =>
        `        <rule name="VerselioAlias${idx + 1}" stopProcessing="true">\n          <match url="^${escapeHtml(a.fromPath.replace(/^\//, ''))}/?$" />\n          <action type="Redirect" url="${escapeHtml(a.toPath)}" redirectType="Permanent" />\n        </rule>`
    )
    .join('\n');

  const vercelConfig = JSON.stringify(
    {
      cleanUrls: true,
      trailingSlash: false,
      headers: [
        {
          source: '/(.*)',
          headers: [
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
            { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
            { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
            { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
            { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
            {
              key: 'Permissions-Policy',
              value: 'interest-cohort=(), camera=(), microphone=(), geolocation=()',
            },
            { key: 'Content-Security-Policy', value: exportedCsp },
          ],
        },
        {
          source: '/assets/(.*)',
          headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
        },
      ],
      redirects: safeAliases.map((a) => ({
        source: a.fromPath,
        destination: a.toPath,
        permanent: true,
      })),
    },
    null,
    2
  );

  const apache = `# Verselio Static Site — Apache & LiteSpeed .htaccess
Options -Indexes
AddDefaultCharset UTF-8
RewriteEngine On
ErrorDocument 404 /404.html

# Modern MIME Types (Cross-Browser Static Delivery)
<IfModule mod_mime.c>
  AddType text/css .css
  AddType application/javascript .js
  AddType application/json .json
  AddType image/svg+xml .svg
  AddType image/webp .webp
  AddType image/avif .avif
  AddType font/woff2 .woff2
  AddType application/rss+xml .xml
</IfModule>

# Security Headers (Strict CSP, No Inline Scripts, Zero-Cookie Mode)
<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Cross-Origin-Opener-Policy "same-origin"
  Header always set Cross-Origin-Resource-Policy "same-origin"
  Header always set X-Permitted-Cross-Domain-Policies "none"
  Header always set Permissions-Policy "interest-cohort=(), camera=(), microphone=(), geolocation=()"
  Header always set Content-Security-Policy "${exportedCsp}"
  <FilesMatch "\\.(css|js|svg|webp|avif|png|jpe?g|gif|woff2)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "\\.(html|xml|json)$">
    Header set Cache-Control "public, max-age=0, must-revalidate"
  </FilesMatch>
</IfModule>

# Brotli & Gzip Compression
<IfModule mod_brotli.c>
  AddOutputFilterByType BROTLI_COMPRESS text/html text/css application/json application/xml text/plain image/svg+xml application/javascript
</IfModule>
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/json application/xml text/plain image/svg+xml application/javascript
</IfModule>

# Clean Extensionless HTML Routing
RewriteCond %{REQUEST_FILENAME} !-d
RewriteCond %{REQUEST_FILENAME}.html -f
RewriteRule ^([^.]+)$ $1.html [L]

# Preserved URL Aliases
${aliasRulesApache || '# No aliases configured'}
`;

  const nginx = `# Verselio Static Site — Nginx Configuration
server {
    listen 80;
    listen [::]:80;
    server_name _;
    root /var/www/verselio;
    index index.html;
    charset utf-8;
    server_tokens off;

    error_page 404 /404.html;
    gzip on;
    gzip_static on;
    gzip_vary on;
    gzip_comp_level 6;
    gzip_min_length 256;
    gzip_types text/html text/css application/json application/xml text/plain image/svg+xml application/javascript;

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Cross-Origin-Opener-Policy "same-origin" always;
    add_header Cross-Origin-Resource-Policy "same-origin" always;
    add_header X-Permitted-Cross-Domain-Policies "none" always;
    add_header Permissions-Policy "interest-cohort=(), camera=(), microphone=(), geolocation=()" always;
    add_header Content-Security-Policy "${exportedCsp}" always;

${aliasRulesNginx || '    # No aliases configured'}

    location ^~ /assets/ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable" always;
        add_header X-Content-Type-Options "nosniff" always;
        try_files $uri =404;
    }

    location / {
        add_header Cache-Control "public, max-age=0, must-revalidate" always;
        try_files $uri $uri.html $uri/ =404;
    }
}
`;

  const caddy = `# Verselio Static Site — Caddyfile
:80 {
    root * /srv/verselio
    encode zstd gzip
    header {
        X-Content-Type-Options "nosniff"
        X-Frame-Options "SAMEORIGIN"
        Referrer-Policy "strict-origin-when-cross-origin"
        Cross-Origin-Opener-Policy "same-origin"
        Cross-Origin-Resource-Policy "same-origin"
        X-Permitted-Cross-Domain-Policies "none"
        Permissions-Policy "interest-cohort=(), camera=(), microphone=(), geolocation=()"
        Content-Security-Policy "${exportedCsp}"
    }
    @assets path /assets/*
    header @assets Cache-Control "public, max-age=31536000, immutable"
${aliasRulesCaddy || '    # No aliases configured'}
    try_files {path} {path}.html {path}/index.html
    file_server
    handle_errors {
        rewrite * /404.html
        file_server
    }
}
`;

  const iis = `<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <urlCompression doStaticCompression="true" doDynamicCompression="true" />
    <staticContent>
      <clientCache cacheControlMode="UseMaxAge" cacheControlMaxAge="30.00:00:00" />
      <remove fileExtension=".webp" />
      <mimeMap fileExtension=".webp" mimeType="image/webp" />
      <remove fileExtension=".avif" />
      <mimeMap fileExtension=".avif" mimeType="image/avif" />
      <remove fileExtension=".woff2" />
      <mimeMap fileExtension=".woff2" mimeType="font/woff2" />
      <remove fileExtension=".json" />
      <mimeMap fileExtension=".json" mimeType="application/json" />
      <remove fileExtension=".svg" />
      <mimeMap fileExtension=".svg" mimeType="image/svg+xml" />
    </staticContent>
    <httpErrors errorMode="Custom" existingResponse="Replace">
      <remove statusCode="404" />
      <error statusCode="404" path="/404.html" responseMode="ExecuteURL" />
    </httpErrors>
    <httpProtocol>
      <customHeaders>
        <add name="X-Content-Type-Options" value="nosniff" />
        <add name="X-Frame-Options" value="SAMEORIGIN" />
        <add name="Referrer-Policy" value="strict-origin-when-cross-origin" />
        <add name="Cross-Origin-Opener-Policy" value="same-origin" />
        <add name="Cross-Origin-Resource-Policy" value="same-origin" />
        <add name="X-Permitted-Cross-Domain-Policies" value="none" />
        <add name="Permissions-Policy" value="interest-cohort=(), camera=(), microphone=(), geolocation=()" />
        <add name="Content-Security-Policy" value="${escapeHtml(exportedCsp)}" />
      </customHeaders>
    </httpProtocol>${
      aliasRulesIis
        ? `\n    <rewrite>\n      <rules>\n${aliasRulesIis}\n      </rules>\n    </rewrite>`
        : ''
    }
  </system.webServer>
</configuration>
`;

  const netlifyHeaders = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  X-Permitted-Cross-Domain-Policies: none
  Permissions-Policy: interest-cohort=(), camera=(), microphone=(), geolocation=()
  Content-Security-Policy: ${exportedCsp}

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/*.html
  Cache-Control: public, max-age=0, must-revalidate
`;

  return {
    '.htaccess': apache,
    'nginx.conf.sample': nginx,
    'Caddyfile': caddy,
    'web.config': iis,
    'vercel.json': vercelConfig,
    '_redirects': aliasRulesNetlify || '# Verselio redirects\n',
    '_headers': netlifyHeaders,
    '.nojekyll': '',
  };
}

function buildThemeInitScript(): string {
  return optimizeJs(`(function(){
  try {
    var root = document.documentElement;
    var defMode = root.getAttribute('data-default-theme') || 'light';
    var saved = null;
    try { saved = window.localStorage.getItem('verselio_site_theme'); } catch (_e) {}
    var mode = (saved === 'dark' || saved === 'light') ? saved : defMode;
    if (mode === 'system') {
      mode = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }
    if (mode !== 'dark' && mode !== 'light') mode = 'light';
    root.setAttribute('data-theme', mode);
    root.style.colorScheme = mode;
  } catch (_err) {}
})();`);
}

function buildStaticStylesheet(state: CmsStateBundle): string {
  const manifest = analyzeExportFeatures(state);
  const theme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const modes = resolveThemeColorModes(theme);

  const displayFont = sanitizeCssFontStack(
    state.fonts.presets.find((f) => f.id === state.fonts.displayFontId)?.stack,
    'system-ui, sans-serif'
  );
  const bodyFont = sanitizeCssFontStack(
    state.fonts.presets.find((f) => f.id === state.fonts.bodyFontId)?.stack,
    'system-ui, sans-serif'
  );
  const monoFont = sanitizeCssFontStack(
    state.fonts.presets.find((f) => f.id === state.fonts.monoFontId)?.stack,
    'ui-monospace, monospace'
  );

  const headingFont =
    theme?.headingStyle === 'editorial-serif'
      ? 'Georgia, "Times New Roman", serif'
      : theme?.headingStyle === 'mono-tech'
        ? monoFont
        : displayFont;

  const radiusCss = sanitizeCssLength(theme?.borderRadius, ['0px', '6px', '12px', '20px'], '6px');
  const maxWidthCss = sanitizeCssLength(theme?.containerMaxWidth, ['960px', '1140px', '1280px', '1440px'], '1140px');
  const baseSizePx = Math.max(12, Math.min(24, Number(state.fonts.baseSizePx) || 16));
  const lineHeight = Math.max(1.2, Math.min(2.2, Number(state.fonts.lineHeight) || 1.65));

  const lightInk = sanitizeCssColor(modes.light.ink, '#0f172a');
  const darkInk = sanitizeCssColor(modes.dark.ink, '#f1f5f9');

  const shadowCss =
    theme?.shadowStyle === 'crisp-offset'
      ? `4px 4px 0 ${lightInk}`
      : theme?.shadowStyle === 'elevated'
        ? '0 16px 36px -16px rgba(15,23,42,.22)'
        : theme?.shadowStyle === 'subtle'
          ? '0 2px 10px -2px rgba(15,23,42,.08)'
          : 'none';

  const darkShadowCss =
    theme?.shadowStyle === 'crisp-offset'
      ? `4px 4px 0 ${darkInk}`
      : theme?.shadowStyle === 'elevated'
        ? '0 18px 40px -16px rgba(0,0,0,.62)'
        : theme?.shadowStyle === 'subtle'
          ? '0 2px 12px -2px rgba(0,0,0,.45)'
          : 'none';

  const borderCss =
    theme?.borderStyle === 'solid'
      ? `2px solid ${lightInk}`
      : theme?.borderStyle === 'none'
        ? 'none'
        : '1px solid rgba(15,23,42,.12)';

  const darkBorderCss =
    theme?.borderStyle === 'solid'
      ? `2px solid ${darkInk}`
      : theme?.borderStyle === 'none'
        ? 'none'
        : '1px solid rgba(241,245,249,.16)';

  const cardBg =
    theme?.cardStyle === 'tinted'
      ? 'var(--surface)'
      : theme?.cardStyle === 'glass'
        ? 'var(--surface);background:color-mix(in srgb,var(--surface) 78%,transparent)'
        : 'var(--canvas)';

  const btnBg =
    theme?.buttonStyle === 'outline'
      ? 'transparent'
      : theme?.buttonStyle === 'soft'
        ? 'rgba(37,99,235,.14);background:color-mix(in srgb, var(--accent) 15%, transparent)'
        : 'var(--accent)';
  const btnColor =
    theme?.buttonStyle === 'outline' || theme?.buttonStyle === 'soft' ? 'var(--accent)' : '#fff';
  const btnBorder = theme?.buttonStyle === 'outline' ? '1.5px solid var(--accent)' : 'none';

  const sectionGap =
    theme?.density === 'compact' ? '32px' : theme?.density === 'airy' ? '64px' : '48px';

  const headerGlass =
    theme?.headerStyle === 'glass-sticky'
      ? '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);background:var(--canvas);background:color-mix(in srgb,var(--canvas) 86%,transparent);'
      : 'background:var(--canvas);';

  const headerCentered =
    theme?.headerStyle === 'centered'
      ? 'header .row{flex-direction:column;text-align:center}'
      : '';

  const scrollCss = buildScrollEffectsCss(theme?.scrollEffects);
  const postCardCss = buildPostCardCss(theme);

  const rawCss = `:root{color-scheme:light;--canvas:${modes.light.canvas};--surface:${modes.light.surface};--ink:${modes.light.ink};--accent:${modes.light.accent};--radius:${radiusCss};--maxw:${maxWidthCss};--shadow:${shadowCss};--border:${borderCss};--muted-line:rgba(15,23,42,.08);--vsl-map-ocean-1:#dff0fc;--vsl-map-ocean-2:#c5e1f7;--vsl-map-sphere-stroke:rgba(71,85,105,.36);--vsl-map-graticule:rgba(51,88,128,.14);--vsl-map-equator:rgba(51,88,128,.28);--vsl-map-land:#f4f1ea;--vsl-map-land-active:#e2e8f0;--vsl-map-border:#b8c5d3;--vsl-map-bubble-stroke:#ffffff;--vsl-map-legend-bg:rgba(255,255,255,.94);}
:root[data-theme="dark"]{color-scheme:dark;--canvas:${modes.dark.canvas};--surface:${modes.dark.surface};--ink:${modes.dark.ink};--accent:${modes.dark.accent};--shadow:${darkShadowCss};--border:${darkBorderCss};--muted-line:rgba(241,245,249,.12);--vsl-map-ocean-1:#0c1829;--vsl-map-ocean-2:#08111f;--vsl-map-sphere-stroke:rgba(148,163,184,.28);--vsl-map-graticule:rgba(148,163,184,.14);--vsl-map-equator:rgba(148,163,184,.28);--vsl-map-land:#243347;--vsl-map-land-active:#324661;--vsl-map-border:#0f172a;--vsl-map-bubble-stroke:#0f172a;--vsl-map-legend-bg:rgba(15,23,42,.90);}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--canvas);color:var(--ink);font-family:${bodyFont};font-size:${baseSizePx}px;line-height:${lineHeight};overflow-x:hidden;transition:background-color .2s ease,color .2s ease}
h1,h2,h3,h4{font-family:${headingFont};line-height:1.2;letter-spacing:${theme?.headingStyle === 'condensed' ? '-0.03em' : '-0.02em'};text-transform:${theme?.headingStyle === 'condensed' ? 'uppercase' : 'none'};text-wrap:balance}
code,pre{font-family:${monoFont};font-variant-numeric:tabular-nums}
a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.vsl-skip-link{position:fixed;top:-64px;left:14px;z-index:2200;padding:8px 14px;border-radius:var(--radius);background:var(--accent);color:#fff;font-size:.86rem;font-weight:600;text-decoration:none;transition:top .15s ease}
.vsl-skip-link:focus{top:12px}
.container{max-width:var(--maxw);margin:0 auto;padding:0 clamp(16px,3vw,32px)}
header.site-header{border-bottom:var(--border);padding:14px 0;${headerGlass}position:sticky;top:0;z-index:30;transition:background-color .2s ease,border-color .2s ease}
header .row{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
${headerCentered}
header .brand{font-family:${headingFont};font-weight:700;font-size:1.15rem;color:var(--ink);text-decoration:none;white-space:nowrap}
header nav{display:flex;gap:18px;flex-wrap:wrap;align-items:center}
header nav a{color:var(--ink);text-decoration:none;font-size:.92rem;opacity:.84}
header nav a:hover{opacity:1;color:var(--accent)}
.vsl-nav-group{position:relative;display:inline-flex;align-items:center;gap:4px}
.vsl-nav-caret{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:none;border-radius:6px;background:transparent;color:var(--ink);opacity:.72;cursor:pointer;font-size:.72rem;line-height:1;transition:transform .18s ease,opacity .15s,background .15s}
.vsl-nav-caret:hover,.vsl-nav-group.is-open .vsl-nav-caret{opacity:1;background:var(--surface);color:var(--accent)}
.vsl-nav-group.is-open .vsl-nav-caret{transform:rotate(180deg)}
.vsl-nav-submenu{position:absolute;top:calc(100% + 8px);left:0;min-width:190px;padding:6px;border-radius:var(--radius);border:var(--border);background:var(--canvas);box-shadow:0 16px 36px -14px rgba(15,23,42,.28);display:none;flex-direction:column;gap:2px;z-index:60}
.vsl-nav-group:hover>.vsl-nav-submenu,.vsl-nav-group:focus-within>.vsl-nav-submenu,.vsl-nav-group.is-open>.vsl-nav-submenu{display:flex}
.vsl-nav-submenu a{display:block;padding:8px 11px;border-radius:calc(var(--radius) * 0.7);font-size:.86rem;opacity:.88;white-space:nowrap}
.vsl-nav-submenu a:hover{background:var(--surface);opacity:1;color:var(--accent)}
.site-actions{display:flex;align-items:center;gap:10px;position:relative;flex-wrap:wrap}
.vsl-theme-toggle{display:inline-flex;align-items:center;gap:6px;padding:8px 11px;border-radius:var(--radius);border:var(--border);background:var(--surface);color:var(--ink);font:inherit;font-size:.82rem;font-weight:600;cursor:pointer;white-space:nowrap;transition:border-color .15s,color .15s,background-color .15s}
.vsl-theme-toggle:hover{border-color:var(--accent);color:var(--accent)}
.vsl-theme-toggle .vsl-icon-sun{display:none}
.vsl-theme-toggle .vsl-icon-moon{display:inline-flex}
:root[data-theme="dark"] .vsl-theme-toggle .vsl-icon-sun{display:inline-flex}
:root[data-theme="dark"] .vsl-theme-toggle .vsl-icon-moon{display:none}
.vsl-search-box{position:relative;display:flex;align-items:center}
.search-input{padding:8px 38px 8px 12px;border:var(--border);border-radius:var(--radius);font:inherit;font-size:.86rem;background:var(--surface);color:var(--ink);min-width:200px;max-width:100%}
.search-input:focus{outline:2px solid var(--accent);outline-offset:1px}
.vsl-search-btn{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:none;border-radius:calc(var(--radius) * 0.7);background:transparent;color:var(--ink);opacity:.72;cursor:pointer;transition:background .15s,color .15s,opacity .15s}
.vsl-search-btn:hover{background:rgba(37,99,235,.14);background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent);opacity:1}
.vsl-page-search-row{display:flex;align-items:center;gap:8px;max-width:560px;margin-top:12px}
.vsl-page-search-row .search-input{flex:1;padding:12px 16px;font-size:1rem}
.vsl-page-search-submit{display:inline-flex;align-items:center;gap:6px;padding:12px 18px;border-radius:var(--radius);border:none;background:var(--accent);color:#fff;font:inherit;font-size:.9rem;font-weight:600;cursor:pointer;white-space:nowrap}
.vsl-page-search-submit:hover{filter:brightness(1.06)}
.vsl-search-results{position:absolute;top:calc(100% + 6px);right:0;width:min(360px,90vw);max-height:380px;overflow-y:auto;background:var(--canvas);color:var(--ink);border:var(--border);border-radius:var(--radius);box-shadow:0 18px 40px -14px rgba(15,23,42,.28);z-index:50;display:none;padding:6px}
.vsl-search-results.open{display:block}
.vsl-search-item{display:block;padding:10px 12px;border-radius:calc(var(--radius) * 0.75);text-decoration:none;color:var(--ink);border-bottom:1px solid var(--muted-line)}
.vsl-search-item:last-child{border-bottom:none}
.vsl-search-item:hover{background:var(--surface)}
.vsl-search-item strong{display:block;font-size:.88rem}
.vsl-search-item small{display:block;font-size:.76rem;opacity:.68;margin-top:2px}
.vsl-search-hl{background:rgba(37,99,235,.16);background:color-mix(in srgb,var(--accent) 20%,transparent);color:inherit;padding:0 2px;border-radius:3px;font-weight:600}
.vsl-search-filters{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 24px}
.vsl-filter-btn{padding:6px 14px;border-radius:var(--radius);border:var(--border);background:var(--surface);color:var(--ink);font:inherit;font-size:.84rem;cursor:pointer}
.vsl-filter-btn.active{background:var(--accent);color:#fff;border-color:var(--accent)}
main{padding:${sectionGap} 0}
.hero{display:grid;grid-template-columns:1.1fr 1fr;gap:36px;align-items:center;padding:clamp(20px,4vw,40px);background:var(--surface);border:var(--border);border-radius:var(--radius);box-shadow:var(--shadow);margin-bottom:${sectionGap};overflow:hidden}
.hero img{width:100%;height:clamp(220px,32vw,340px);object-fit:cover;border-radius:var(--radius)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr));gap:24px}
.card{border:var(--border);border-radius:var(--radius);box-shadow:var(--shadow);overflow:hidden;background:${cardBg};${theme?.cardStyle === 'glass' ? '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);' : ''}display:flex;flex-direction:column}
.card img{width:100%;height:190px;object-fit:cover}
.card-body{padding:20px;display:flex;flex-direction:column;gap:8px;flex:1}
.meta{font-size:.8rem;opacity:.68}
.btn{display:inline-block;padding:10px 18px;border-radius:var(--radius);background:${btnBg};color:${btnColor};border:${btnBorder};text-decoration:none;font-weight:600;font-size:.88rem;cursor:pointer;white-space:nowrap}
article.prose{max-width:760px;margin:0 auto}
article.prose img{max-width:100%;border-radius:var(--radius)}
.vsl-fx-masked{overflow:visible}
blockquote{margin:24px 0;padding:16px 20px;background:var(--surface);border:var(--border);border-radius:var(--radius)}
pre{padding:16px;background:#0f172a;color:#f8fafc;border-radius:var(--radius);overflow-x:auto}
/* Unified Mixed Photo & Video Gallery */
.vsl-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:14px;margin:24px 0}
.vsl-gallery a{position:relative;display:block;overflow:hidden;border-radius:var(--radius);border:var(--border);background:var(--surface);text-decoration:none;color:inherit}
.vsl-gallery img,.vsl-gallery video{display:block;width:100%;height:200px;object-fit:cover;border-radius:var(--radius);transition:transform .38s ease}
.vsl-gallery a:hover img,.vsl-gallery a:hover video{transform:scale(1.04)}
.vsl-gallery-play-badge{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:48px;height:48px;border-radius:999px;background:rgba(15,23,42,.82);color:#fff;display:inline-flex;align-items:center;justify-content:center;border:2px solid rgba(255,255,255,.85);box-shadow:0 10px 24px rgba(0,0,0,.35);transition:transform .2s ease,background-color .2s ease;pointer-events:none}
.vsl-gallery a:hover .vsl-gallery-play-badge{transform:translate(-50%,-50%) scale(1.08);background:var(--accent)}
.vsl-gallery-type-tag{position:absolute;top:10px;left:10px;padding:3px 7px;border-radius:4px;background:rgba(15,23,42,.82);color:#fff;font-family:${monoFont};font-size:.66rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;pointer-events:none}
.vsl-gallery-cap{position:absolute;left:0;right:0;bottom:0;padding:8px 10px;background:linear-gradient(to top,rgba(15,23,42,.78),transparent);color:#fff;font-size:.76rem;font-weight:500;opacity:0;transition:opacity .25s ease}
.vsl-gallery a:hover .vsl-gallery-cap{opacity:1}
/* Zero-Dependency Mixed Photo & Video Lightbox */
.vsl-lightbox-backdrop{position:fixed;inset:0;background:rgba(2,6,23,.88);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);z-index:120;display:none;align-items:center;justify-content:center;padding:20px}
.vsl-lightbox-backdrop.open{display:flex}
.vsl-lightbox-dialog{position:relative;max-width:min(1040px,94vw);max-height:90vh;display:flex;flex-direction:column;align-items:center;gap:12px}
.vsl-lightbox-dialog img,.vsl-lightbox-dialog video{max-width:100%;max-height:76vh;object-fit:contain;border-radius:var(--radius);box-shadow:0 24px 60px rgba(0,0,0,.5);background:#020617}
.vsl-lightbox-caption{color:#e2e8f0;font-size:.88rem;text-align:center}
.vsl-lightbox-nav{display:flex;align-items:center;gap:10px}
.vsl-lightbox-btn{padding:8px 14px;border-radius:var(--radius);border:1px solid rgba(255,255,255,.22);background:rgba(15,23,42,.78);color:#fff;font:inherit;font-size:.82rem;cursor:pointer}
.vsl-lightbox-btn:hover{background:var(--accent);border-color:var(--accent)}
/* Flex Gallery Accordion (Darko Komericki inspired) */
.vsl-flex-gallery{display:flex;gap:10px;height:var(--vsl-flex-height,440px);margin:28px 0;width:100%}
.vsl-flex-panel{position:relative;flex:1;min-width:56px;border-radius:calc(var(--radius) * 1.4);overflow:hidden;cursor:pointer;background-size:cover;background-position:center;transition:flex .65s cubic-bezier(.22,1,.36,1),filter .45s ease;box-shadow:var(--shadow);border:var(--border);outline:none}
.vsl-flex-panel.is-active{flex:5}
.vsl-flex-panel-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .7s cubic-bezier(.22,1,.36,1)}
.vsl-flex-panel:hover .vsl-flex-panel-img,.vsl-flex-panel.is-active .vsl-flex-panel-img{transform:scale(1.04)}
.vsl-flex-panel::after{content:'';position:absolute;inset:0;background:linear-gradient(to top,rgba(2,6,23,.84) 0%,rgba(2,6,23,.22) 55%,rgba(2,6,23,.1) 100%);pointer-events:none}
.vsl-flex-panel-overlay{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;justify-content:flex-end;padding:20px;color:#fff}
.vsl-flex-panel-index{position:absolute;top:14px;left:14px;font-family:${monoFont};font-size:.76rem;font-weight:700;padding:4px 8px;border-radius:999px;background:rgba(15,23,42,.66);border:1px solid rgba(255,255,255,.22);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.vsl-flex-panel-copy{transition:opacity .35s ease,transform .45s ease}
.vsl-flex-panel:not(.is-active) .vsl-flex-panel-copy h3{writing-mode:vertical-rl;transform:rotate(180deg);margin:0;font-size:.95rem;white-space:nowrap;opacity:.92}
.vsl-flex-panel:not(.is-active) .vsl-flex-panel-copy p{display:none}
.vsl-flex-panel.is-active .vsl-flex-panel-copy h3{margin:0 0 6px;font-size:1.3rem;color:#fff}
.vsl-flex-panel.is-active .vsl-flex-panel-copy p{margin:0;font-size:.88rem;color:rgba(241,245,249,.88);max-width:46ch}
/* CSS Grid Mosaic Gallery */
.vsl-mosaic-grid{display:grid;grid-template-columns:repeat(var(--vsl-mosaic-cols,4),minmax(0,1fr));grid-auto-rows:var(--vsl-mosaic-row,180px);grid-auto-flow:dense;gap:var(--vsl-mosaic-gap,14px);margin:28px 0}
.vsl-mosaic-grid.is-full-width,.vsl-packery-toolbar.is-full-width{width:100vw;max-width:100vw;margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw);padding-left:var(--vsl-mosaic-gap,14px);padding-right:var(--vsl-mosaic-gap,14px);box-sizing:border-box}
.vsl-mosaic-tile{position:relative;display:block;overflow:hidden;border-radius:var(--radius);border:var(--border);background:var(--surface);text-decoration:none}
.vsl-mosaic-tile img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .45s ease}
.vsl-mosaic-tile:hover img{transform:scale(1.06)}
.vsl-mosaic-cap{position:absolute;left:0;right:0;bottom:0;padding:10px 12px;background:linear-gradient(to top,rgba(2,6,23,.82),transparent);color:#fff;font-size:.78rem;font-weight:600}
/* Customizable Scrollable Timeline */
.vsl-timeline{position:relative;margin:28px 0;padding:8px 0}
.vsl-timeline-vertical{display:flex;flex-direction:column;gap:18px;padding-left:26px;border-left:2px solid rgba(37,99,235,.32);border-left-color:color-mix(in srgb,var(--accent) 32%,transparent)}
.vsl-timeline-vertical.vsl-timeline-scrollable{padding-right:10px;scrollbar-width:thin}
.vsl-timeline-horizontal{display:flex;flex-direction:row;gap:18px;overflow-x:auto;padding-bottom:14px;scroll-snap-type:x mandatory}
.vsl-timeline-horizontal .vsl-timeline-item{flex:0 0 min(320px,82vw);scroll-snap-align:start}
.vsl-timeline-item{position:relative}
.vsl-timeline-vertical .vsl-timeline-dot{position:absolute;left:-34px;top:18px;width:14px;height:14px;border-radius:999px;background:var(--accent);border:3px solid var(--canvas);box-shadow:0 0 0 2px rgba(37,99,235,.35);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 35%,transparent)}
.vsl-timeline-horizontal .vsl-timeline-dot{width:12px;height:12px;border-radius:999px;background:var(--accent);margin-bottom:10px}
.vsl-timeline-card{padding:16px 18px;background:var(--surface);border:var(--border);border-radius:var(--radius);box-shadow:var(--shadow)}
.vsl-timeline-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap}
.vsl-timeline-date{font-family:${monoFont};font-size:.76rem;font-weight:700;color:var(--accent)}
.vsl-timeline-badge{font-size:.72rem;font-weight:600;padding:2px 8px;border-radius:4px;background:rgba(37,99,235,.14);background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent)}
.vsl-timeline-title{margin:0 0 4px;font-size:1.05rem}
.vsl-timeline-sub{margin:0 0 8px;font-size:.84rem;opacity:.75;font-weight:600}
.vsl-timeline-desc{margin:0;font-size:.9rem;opacity:.88}
.vsl-timeline-img{width:100%;height:150px;object-fit:cover;border-radius:calc(var(--radius) * 0.8);margin-top:12px}
/* OpenStreetMap Embed Block */
.vsl-map-block{margin:28px 0;border:var(--border);border-radius:var(--radius);overflow:hidden;background:var(--surface);box-shadow:var(--shadow);content-visibility:auto;contain-intrinsic-size:auto 360px}
.vsl-map-block figcaption{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;font-size:.82rem;border-top:var(--border)}
.vsl-map-block figcaption a{color:var(--accent);font-weight:600;text-decoration:none}
/* Interactive Charts Block */
.vsl-chart-block{margin:28px 0;padding:20px;background:var(--surface);border:var(--border);border-radius:var(--radius);box-shadow:var(--shadow);content-visibility:auto;contain-intrinsic-size:auto 460px}
.vsl-chart-header h3{margin:0 0 4px;font-size:1.1rem}
.vsl-chart-header p{margin:0 0 12px;font-size:.86rem;opacity:.75}
.vsl-chart-legend{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:12px;font-size:.8rem}
.vsl-chart-legend-item{display:inline-flex;align-items:center;gap:6px}
.vsl-chart-legend-item i{display:inline-block;width:10px;height:10px;border-radius:3px}
.vsl-chart-canvas{width:100%;overflow-x:auto}
.vsl-sankey-link,.vsl-chord-ribbon{transition:fill-opacity .18s ease,stroke-opacity .18s ease;cursor:pointer}
.vsl-sankey-link:hover,.vsl-chord-ribbon:hover{fill-opacity:.72;stroke-opacity:.92}
.vsl-sankey-node,.vsl-chord-arc,.vsl-worldmap-region,.vsl-worldmap-bubble{transition:opacity .18s ease,filter .18s ease,stroke-width .15s ease;cursor:pointer}
.vsl-worldmap-sphere{transition:fill .22s ease}
.vsl-worldmap-card{border-radius:14px;overflow:hidden}
.vsl-worldmap-region:hover{filter:brightness(.94)}
:root[data-theme="dark"] .vsl-worldmap-region:hover{filter:brightness(1.18)}
.vsl-worldmap-region.has-data:hover,.vsl-worldmap-bubble:hover{filter:brightness(1.08)}
.vsl-chart-tooltip{position:fixed;top:0;left:0;z-index:95;pointer-events:none;padding:7px 11px;border-radius:8px;background:rgba(15,23,42,.94);color:#f8fafc;font-size:.78rem;line-height:1.35;box-shadow:0 12px 28px rgba(2,6,23,.32);max-width:280px;opacity:0;transform:translate3d(-9999px,-9999px,0);transition:opacity .12s ease}
.vsl-chart-tooltip.visible{opacity:1}
/* Visual Timeline Block */
.vsl-visual-timeline{margin:34px 0;--vtl-accent:var(--accent,#2563eb);content-visibility:auto;contain-intrinsic-size:auto 420px}
.vsl-vtl-header{margin-bottom:20px}
.vsl-vtl-header h3{margin:0 0 6px;font-size:1.3rem}
.vsl-vtl-header p{margin:0;font-size:.9rem;opacity:.76}
.vsl-vtl-controls{display:flex;justify-content:flex-end;gap:8px;margin-bottom:12px}
.vsl-vtl-nav-btn{padding:6px 12px;border-radius:var(--radius);border:var(--border);background:var(--surface);color:var(--ink);font:inherit;font-size:.8rem;font-weight:600;cursor:pointer}
.vsl-vtl-nav-btn:hover{border-color:var(--vtl-accent);color:var(--vtl-accent)}
.vsl-vtl-card{background:var(--surface);border:var(--border);border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow);transition:transform .22s ease,border-color .22s ease}
.vsl-vtl-item.is-highlight .vsl-vtl-card{border-color:var(--vtl-item-accent,var(--vtl-accent));box-shadow:0 0 0 1.5px rgba(37,99,235,.35),var(--shadow);box-shadow:0 0 0 1.5px color-mix(in srgb,var(--vtl-item-accent,var(--vtl-accent)) 35%,transparent),var(--shadow)}
.vsl-vtl-media img{width:100%;height:175px;object-fit:cover;display:block}
.vsl-vtl-body{padding:16px 18px}
.vsl-vtl-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.vsl-vtl-date{font-family:${monoFont};font-size:.76rem;font-weight:700;color:var(--vtl-item-accent,var(--vtl-accent))}
.vsl-vtl-badge{font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;opacity:.72}
.vsl-vtl-title{margin:0 0 4px;font-size:1.05rem}
.vsl-vtl-sub{margin:0 0 8px;font-size:.84rem;opacity:.75;font-weight:600}
.vsl-vtl-desc{margin:0;font-size:.9rem;opacity:.88;line-height:1.58}
.vsl-vtl-link{display:inline-flex;align-items:center;gap:4px;margin-top:10px;font-size:.82rem;font-weight:600;color:var(--vtl-item-accent,var(--vtl-accent));text-decoration:none}
.vsl-vtl-link:hover{text-decoration:underline}
.vsl-vtl-node{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:999px;background:var(--vtl-item-accent,var(--vtl-accent));color:#fff;font-family:${monoFont};font-size:.72rem;font-weight:700;box-shadow:0 0 0 4px var(--canvas)}
/* Visual Timeline Layout 1: Alternating Spine */
.vsl-vtl-alternating .vsl-vtl-track{position:relative;display:flex;flex-direction:column;gap:26px;padding:8px 0}
.vsl-vtl-alternating.has-progress .vsl-vtl-track::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;transform:translateX(-50%);background:rgba(37,99,235,.32);background:color-mix(in srgb,var(--vtl-accent) 32%,transparent)}
.vsl-vtl-alternating .vsl-vtl-item{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:36px;align-items:start}
.vsl-vtl-alternating .vsl-vtl-item.is-left .vsl-vtl-card{grid-column:1}
.vsl-vtl-alternating .vsl-vtl-item.is-right .vsl-vtl-card{grid-column:2}
.vsl-vtl-alternating .vsl-vtl-node{position:absolute;left:50%;top:18px;transform:translateX(-50%);z-index:2}
/* Visual Timeline Layout 2: Horizontal Rail */
.vsl-vtl-horizontal-cards .vsl-vtl-track{position:relative;display:flex;gap:18px;overflow-x:auto;padding:16px 6px 14px;scroll-snap-type:x mandatory;scrollbar-width:thin}
.vsl-vtl-horizontal-cards .vsl-vtl-item{flex:0 0 min(300px,82vw);scroll-snap-align:start;position:relative;padding-top:24px}
.vsl-vtl-horizontal-cards.has-progress .vsl-vtl-item::before{content:"";position:absolute;left:0;right:-18px;top:15px;height:2px;background:rgba(37,99,235,.28);background:color-mix(in srgb,var(--vtl-accent) 28%,transparent)}
.vsl-vtl-horizontal-cards .vsl-vtl-item:last-child::before{right:0}
.vsl-vtl-horizontal-cards .vsl-vtl-node{position:absolute;left:16px;top:0;z-index:2}
.vsl-vtl-horizontal-cards .vsl-vtl-card{border-top:3px solid var(--vtl-item-accent,var(--vtl-accent));height:100%}
/* Visual Timeline Layout 3: Vertical Showcase */
.vsl-vtl-vertical-showcase .vsl-vtl-track{position:relative;display:flex;flex-direction:column;gap:22px;padding-left:44px}
.vsl-vtl-vertical-showcase.has-progress .vsl-vtl-track::before{content:"";position:absolute;left:14px;top:8px;bottom:8px;width:2px;background:rgba(37,99,235,.3);background:color-mix(in srgb,var(--vtl-accent) 30%,transparent)}
.vsl-vtl-vertical-showcase .vsl-vtl-item{position:relative}
.vsl-vtl-vertical-showcase .vsl-vtl-node{position:absolute;left:-44px;top:18px;z-index:2}
.vsl-vtl-vertical-showcase .vsl-vtl-card{display:grid;grid-template-columns:240px 1fr;align-items:stretch}
.vsl-vtl-vertical-showcase .vsl-vtl-media img{height:100%;min-height:170px}
/* Visual Timeline Layout 4: Compact Roadmap */
.vsl-vtl-compact-roadmap .vsl-vtl-track{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}
.vsl-vtl-compact-roadmap .vsl-vtl-item{position:relative;padding-top:16px}
.vsl-vtl-compact-roadmap .vsl-vtl-node{position:absolute;left:16px;top:0;z-index:2}
.vsl-vtl-compact-roadmap .vsl-vtl-card{padding-top:14px;height:100%}
/* Optional Entry CAPTCHA Gate */
.vsl-captcha-gate{margin:28px 0}
.vsl-captcha-card{max-width:540px;margin:0 auto;padding:24px;border-radius:calc(var(--radius) * 1.2);background:var(--surface);border:var(--border);box-shadow:var(--shadow)}
.vsl-captcha-head{display:flex;align-items:flex-start;gap:14px;margin-bottom:18px}
.vsl-captcha-icon{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:10px;background:rgba(37,99,235,.14);background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent);flex-shrink:0}
.vsl-captcha-title{margin:0 0 4px;font-size:1.15rem}
.vsl-captcha-desc{margin:0;font-size:.88rem;opacity:.78;line-height:1.5}
.vsl-captcha-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none}
.vsl-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.vsl-captcha-challenge-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 14px;border-radius:var(--radius);border:var(--border);background:var(--canvas);margin-bottom:12px}
.vsl-captcha-prompt{font-family:${monoFont};font-size:1.15rem;font-weight:700;letter-spacing:.04em}
.vsl-captcha-refresh{padding:6px 10px;border-radius:var(--radius);border:var(--border);background:var(--surface);color:var(--ink);font:inherit;font-size:.78rem;font-weight:600;cursor:pointer}
.vsl-captcha-refresh:hover{border-color:var(--accent);color:var(--accent)}
.vsl-captcha-input-row{display:flex;gap:8px;flex-wrap:wrap}
.vsl-captcha-input{flex:1;min-width:160px;padding:10px 12px;border-radius:var(--radius);border:var(--border);background:var(--canvas);color:var(--ink);font-family:${monoFont};font-size:.92rem}
.vsl-captcha-submit{padding:10px 18px;border-radius:var(--radius);border:none;background:var(--accent);color:#fff;font:inherit;font-size:.86rem;font-weight:600;cursor:pointer;white-space:nowrap}
.vsl-captcha-submit:hover{filter:brightness(1.06)}
.vsl-captcha-status{margin:10px 0 0;font-size:.82rem;min-height:1.2em}
.vsl-captcha-status.is-error{color:#dc2626}
.vsl-captcha-status.is-ok{color:#059669}
.vsl-captcha-slider-wrap{display:flex;flex-direction:column;gap:10px}
.vsl-captcha-slider-label{font-size:.8rem;opacity:.78}
.vsl-captcha-slider-track{position:relative;height:46px;border-radius:999px;border:var(--border);background:var(--canvas);overflow:hidden;user-select:none;touch-action:none;display:flex;align-items:center;justify-content:center}
.vsl-captcha-slider-fill{position:absolute;left:0;top:0;bottom:0;width:44px;background:rgba(37,99,235,.22);background:color-mix(in srgb,var(--accent) 22%,transparent);pointer-events:none}
.vsl-captcha-slider-thumb{position:absolute;left:3px;top:3px;width:38px;height:38px;border-radius:999px;border:none;background:var(--accent);color:#fff;font-weight:700;font-size:1rem;cursor:grab;z-index:2;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(2,6,23,.2)}
.vsl-captcha-slider-thumb:active{cursor:grabbing}
.vsl-captcha-slider-hint{font-size:.82rem;font-weight:600;opacity:.68;pointer-events:none;z-index:1}
.vsl-captcha-noscript{margin-top:12px;font-size:.84rem;color:#b45309;text-align:center}
.vsl-array-list{display:grid;gap:8px;padding:16px;background:var(--surface);border-radius:var(--radius);border:var(--border)}
.vsl-array-list>div{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid rgba(15,23,42,.06);padding-bottom:6px}
.vsl-array-list dt{font-weight:600}
.vsl-callout{margin:20px 0;padding:16px 20px;border-radius:var(--radius);border:var(--border);border-left:4px solid var(--accent);background:var(--surface);color:var(--ink)}
.vsl-callout>:first-child{margin-top:0}
.vsl-callout>:last-child{margin-bottom:0}
.vsl-attachment{margin:18px 0;padding:14px 18px;border-radius:var(--radius);border:var(--border);background:var(--surface);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
.vsl-attachment a{font-weight:600;color:var(--accent);text-decoration:none}
.vsl-attachment a:hover{text-decoration:underline}
.vsl-plyr-wrap{margin:22px 0;border-radius:var(--radius);overflow:hidden;border:var(--border);background:var(--surface)}
.vsl-plyr-wrap video,.vsl-plyr-wrap audio{display:block;width:100%;max-width:100%}
.vsl-plyr-wrap figcaption{padding:10px 14px;font-size:.82rem;opacity:.78;border-top:var(--border)}
.vsl-figure{margin:22px 0}
.vsl-figure img{display:block;max-width:100%;height:auto;border-radius:var(--radius)}
.vsl-figure figcaption{margin-top:8px;font-size:.84rem;opacity:.75;text-align:center}
.vsl-animation{margin:22px 0;text-align:center}
.vsl-animation svg{max-width:100%;height:auto;display:inline-block}
.vsl-theme-label{font-size:.78rem;line-height:1}
.vsl-post-nav-step{font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;opacity:.68;display:block;margin-bottom:4px}
.vsl-lightbox-item{cursor:zoom-in}
footer.site-footer{margin-top:${sectionGap};padding:48px 0;background:#0f172a;color:#e2e8f0}
footer a{color:#cbd5e1;text-decoration:none}
/* Interactive Store, Cart Drawer & Payment Modal */
.vsl-store-header{display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:16px;margin-bottom:28px}
.vsl-store-header h1{margin:0 0 6px}
.vsl-cart-trigger{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:var(--radius);background:var(--ink);color:var(--canvas);border:none;font:inherit;font-size:.88rem;font-weight:600;cursor:pointer}
.vsl-cart-trigger:hover{opacity:.92}
.vsl-cart-badge{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:var(--accent);color:#fff;font-size:.76rem;font-weight:700}
.vsl-product-card{position:relative}
.vsl-stock-pill{position:absolute;top:10px;right:10px;padding:3px 8px;border-radius:4px;background:rgba(15,23,42,.82);color:#fff;font-size:.72rem;font-family:${monoFont}}
.vsl-variant-label{font-size:.72rem;font-weight:600;text-transform:uppercase;letter-spacing:.04em;opacity:.68;margin:8px 0 4px}
.vsl-variant-row{display:flex;flex-wrap:wrap;gap:6px}
.vsl-variant-chip{padding:5px 10px;border-radius:calc(var(--radius) * 0.75);border:var(--border);background:var(--surface);color:var(--ink);font:inherit;font-size:.78rem;font-weight:500;cursor:pointer;transition:all .15s}
.vsl-variant-chip.active{background:var(--ink);color:var(--canvas);border-color:var(--ink)}
.vsl-product-actions{display:flex;align-items:center;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid rgba(15,23,42,.08)}
.vsl-qty-stepper{display:inline-flex;align-items:center;border:var(--border);border-radius:var(--radius);background:var(--surface);overflow:hidden}
.vsl-qty-stepper button{width:30px;height:36px;border:none;background:transparent;color:var(--ink);font-size:1rem;font-weight:600;cursor:pointer}
.vsl-qty-stepper button:disabled{opacity:.35;cursor:not-allowed}
.vsl-qty-stepper span{min-width:28px;text-align:center;font-family:${monoFont};font-size:.82rem;font-weight:600}
.vsl-add-btn{flex:1;padding:10px 14px;border-radius:var(--radius);border:none;background:var(--accent);color:#fff;font:inherit;font-size:.84rem;font-weight:600;cursor:pointer;transition:background .15s}
.vsl-add-btn:hover{filter:brightness(1.06)}
.vsl-add-btn:disabled{opacity:.45;cursor:not-allowed}
.vsl-add-btn.added{background:#059669}
.vsl-cart-backdrop,.vsl-checkout-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.58);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);z-index:80;display:none}
.vsl-cart-backdrop.open{display:flex;justify-content:flex-end}
.vsl-checkout-backdrop.open{display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto}
.vsl-cart-drawer{width:min(430px,100vw);height:100%;background:var(--canvas);color:var(--ink);border-left:var(--border);display:flex;flex-direction:column;box-shadow:-20px 0 50px rgba(15,23,42,.25)}
.vsl-drawer-head,.vsl-modal-head{padding:18px 20px;border-bottom:var(--border);display:flex;align-items:center;justify-content:space-between;gap:12px}
.vsl-drawer-body{flex:1;overflow-y:auto;padding:18px 20px;display:flex;flex-direction:column;gap:14px}
.vsl-drawer-foot{padding:18px 20px;border-top:var(--border);background:var(--surface);display:flex;flex-direction:column;gap:10px}
.vsl-icon-close{width:32px;height:32px;border-radius:var(--radius);border:var(--border);background:transparent;color:var(--ink);font-size:1.1rem;cursor:pointer}
.vsl-cart-line{padding:12px 0;border-bottom:1px solid rgba(15,23,42,.08);display:flex;flex-direction:column;gap:8px}
.vsl-cart-line-top{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
.vsl-cart-line-controls{display:flex;justify-content:space-between;align-items:center}
.vsl-remove-link{border:none;background:none;color:#dc2626;font:inherit;font-size:.78rem;cursor:pointer;padding:2px 4px}
.vsl-coupon-row{display:flex;gap:8px}
.vsl-coupon-row input,.vsl-field input{width:100%;padding:9px 11px;border:var(--border);border-radius:var(--radius);background:var(--canvas);color:var(--ink);font:inherit;font-size:.86rem}
.vsl-coupon-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.vsl-coupon-chip{padding:3px 8px;border-radius:4px;border:var(--border);background:var(--canvas);color:var(--ink);font-family:${monoFont};font-size:.74rem;cursor:pointer}
.vsl-totals-row{display:flex;justify-content:space-between;font-family:${monoFont};font-size:.84rem}
.vsl-totals-row.grand{font-size:1rem;font-weight:700;padding-top:8px;border-top:var(--border)}
.vsl-checkout-modal{width:min(760px,100%);max-height:92vh;overflow-y:auto;background:var(--canvas);color:var(--ink);border:var(--border);border-radius:calc(var(--radius) * 1.4);box-shadow:0 28px 60px rgba(15,23,42,.35)}
.vsl-steps{display:flex;gap:12px;flex-wrap:wrap;padding:12px 20px;background:var(--surface);border-bottom:var(--border);font-size:.8rem}
.vsl-step{display:inline-flex;align-items:center;gap:6px;opacity:.55;font-weight:600}
.vsl-step.active{opacity:1;color:var(--accent)}
.vsl-step.done{opacity:1;color:#059669}
.vsl-modal-body{padding:20px;display:grid;grid-template-columns:1.35fr 1fr;gap:22px}
.vsl-field-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.vsl-field{display:flex;flex-direction:column;gap:4px;margin-bottom:10px}
.vsl-field label{font-size:.78rem;font-weight:600;opacity:.85}
.vsl-field-err{font-size:.74rem;color:#dc2626}
.vsl-gw-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px}
.vsl-gw-card{text-align:left;padding:10px 12px;border-radius:var(--radius);border:var(--border);background:var(--surface);color:var(--ink);cursor:pointer;font:inherit}
.vsl-gw-card.active{border-color:var(--accent);box-shadow:0 0 0 1.5px var(--accent)}
.vsl-gw-card strong{display:block;font-size:.84rem}
.vsl-gw-card small{display:block;font-size:.72rem;opacity:.7;margin-top:2px}
.vsl-gw-panel{padding:14px;border-radius:var(--radius);background:var(--surface);border:var(--border);margin-bottom:14px}
.vsl-summary-box{padding:16px;border-radius:var(--radius);background:var(--surface);border:var(--border);display:flex;flex-direction:column;gap:10px;height:fit-content}
.vsl-receipt-box{padding:16px;border-radius:var(--radius);background:rgba(5,150,105,.09);border:1px solid rgba(5,150,105,.32);margin-bottom:14px}
.vsl-btn-secondary{padding:10px 14px;border-radius:var(--radius);border:var(--border);background:transparent;color:var(--ink);font:inherit;font-size:.84rem;font-weight:600;cursor:pointer}
.vsl-modal-actions{display:flex;justify-content:space-between;gap:10px;margin-top:12px;flex-wrap:wrap}
.vsl-entry-tags{margin-top:36px;padding-top:18px;border-top:1px solid var(--muted-line,rgba(15,23,42,.12));border-top-color:color-mix(in srgb,var(--ink,#0f172a) 14%,transparent);display:flex;align-items:center;flex-wrap:wrap;gap:10px}
.vsl-entry-tags-label{font-family:var(--font-mono,monospace);font-size:.74rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;opacity:.65}
.vsl-entry-tags-list{display:flex;flex-wrap:wrap;gap:8px}
.vsl-post-nav{margin-top:44px;padding-top:24px;border-top:1px solid var(--muted-line,rgba(15,23,42,.12));border-top-color:color-mix(in srgb,var(--ink,#0f172a) 14%,transparent);display:flex;flex-direction:column;gap:18px}
.vsl-post-nav-arrows{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.vsl-post-nav-card{display:flex;flex-direction:column;gap:4px;padding:16px 18px;border-radius:var(--radius,10px);background:var(--surface,#fff);border:var(--border,1px solid rgba(15,23,42,.12));text-decoration:none;color:var(--ink,#0f172a);transition:border-color .18s ease,transform .18s ease,box-shadow .18s ease}
.vsl-post-nav-card.is-next{text-align:right;align-items:flex-end}
.vsl-post-nav-card:not(.is-disabled):hover{border-color:var(--accent,#2563eb);transform:translateY(-2px);box-shadow:0 8px 20px rgba(15,23,42,.08)}
.vsl-post-nav-card.is-disabled{opacity:.42;cursor:default;pointer-events:none}
.vsl-post-nav-dir{display:inline-flex;align-items:center;gap:6px;font-family:var(--font-mono,monospace);font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--accent,#2563eb)}
.vsl-post-nav-card.is-disabled .vsl-post-nav-dir{color:var(--ink,#0f172a)}
.vsl-post-nav-title{font-size:.96rem;font-weight:600;line-height:1.35;color:var(--ink,#0f172a)}
.vsl-post-nav-pages{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
.vsl-post-nav-pages-list{display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px}
.vsl-post-nav-num{display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:36px;padding:0 10px;border-radius:var(--radius,8px);border:var(--border,1px solid rgba(15,23,42,.14));background:var(--surface,#fff);color:var(--ink,#0f172a);text-decoration:none;font-size:.84rem;font-weight:600;font-variant-numeric:tabular-nums;transition:border-color .16s ease,background .16s ease,color .16s ease}
.vsl-post-nav-num:hover:not(.is-current):not(.is-disabled){border-color:var(--accent,#2563eb);color:var(--accent,#2563eb)}
.vsl-post-nav-num.is-current{background:var(--accent,#2563eb);border-color:var(--accent,#2563eb);color:#ffffff;font-weight:700}
.vsl-post-nav-num.is-disabled{opacity:.38;pointer-events:none}
.vsl-post-nav-ellipsis{padding:0 4px;opacity:.55;font-size:.86rem}
.vsl-post-nav-counter{font-family:var(--font-mono,monospace);font-size:.76rem;opacity:.68;font-variant-numeric:tabular-nums}
${manifest.hasMusicPlayer ? `.vsl-mp-shell{--mp-ink:#ffffff;--mp-sub:rgba(255,255,255,.78);--mp-muted:rgba(255,255,255,.58);--mp-border:rgba(255,255,255,.12);--mp-pill:rgba(255,255,255,.14);--mp-hover:rgba(255,255,255,.10);--mp-play-bg:#ffffff;--mp-play-ink:#09090b;position:relative;width:100%;max-width:var(--mp-width,460px);min-height:min(var(--mp-min-h,540px),680px);margin:28px auto;border-radius:28px;overflow:hidden;border:1px solid var(--mp-border);box-shadow:0 24px 52px rgba(0,0,0,.28);color:var(--mp-ink);font-family:var(--font-body,system-ui,-apple-system,sans-serif);box-sizing:border-box}
.vsl-mp-shell [hidden],.vsl-mp-is-hidden{display:none!important}
.vsl-mp-shell[data-mp-tone="light"]{--mp-ink:#0f172a;--mp-sub:#334155;--mp-muted:#64748b;--mp-border:rgba(15,23,42,.14);--mp-pill:rgba(15,23,42,.10);--mp-hover:rgba(15,23,42,.08);--mp-play-bg:#0f172a;--mp-play-ink:#ffffff;box-shadow:0 20px 44px rgba(15,23,42,.14)}
.vsl-mp-glass{position:relative;min-height:inherit;padding:20px 22px 34px;display:flex;flex-direction:column;gap:16px;background:var(--mp-surface,rgba(24,24,27,.84));-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-sizing:border-box}
.vsl-mp-topbar{display:flex;align-items:center;justify-content:space-between;gap:8px}` : ''}${manifest.hasMusicPlayer ? `
.vsl-mp-spacer{width:36px;flex-shrink:0}
.vsl-mp-tabs{display:inline-flex;align-items:center;gap:6px}
.vsl-mp-tab{width:44px;height:36px;border-radius:999px;border:0;background:transparent;color:var(--mp-muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background .16s ease,color .16s ease}
.vsl-mp-tab:hover{background:var(--mp-hover);color:var(--mp-ink)}
.vsl-mp-tab.is-active{background:var(--mp-pill);color:var(--mp-ink)}
.vsl-mp-top-right{min-width:36px;display:flex;justify-content:flex-end}
.vsl-mp-radio-switch{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;border:1px solid var(--mp-border);background:transparent;color:var(--mp-sub);font-size:11px;font-weight:700;cursor:pointer;transition:background .16s ease,color .16s ease}
.vsl-mp-radio-switch:hover{background:var(--mp-hover)}
.vsl-mp-radio-switch.is-active{background:rgba(244,63,94,.22);border-color:var(--mp-accent,#f43f5e);color:var(--mp-accent,#f43f5e)}
.vsl-mp-layout{display:block}
.vsl-mp-queue{margin-top:14px;padding-top:14px;border-top:1px solid var(--mp-border)}
.vsl-mp-shell.is-wide .vsl-mp-layout{display:grid;grid-template-columns:minmax(0,1fr) 248px;gap:22px;align-items:start}
.vsl-mp-shell.is-wide .vsl-mp-queue{display:block!important;margin-top:0;padding-top:0;border-top:0;border-left:1px solid var(--mp-border);padding-left:18px}
.vsl-mp-cover-wrap{display:flex;justify-content:center;padding:6px 0 14px}
.vsl-mp-cover-box{position:relative;width:min(220px,64vw);height:min(220px,64vw);border-radius:20px;overflow:hidden;border:1px solid var(--mp-border);background:rgba(0,0,0,.28);box-shadow:0 18px 36px rgba(0,0,0,.42)}
.vsl-mp-cover-box img{width:100%;height:100%;object-fit:cover;display:block}
.vsl-mp-cover-fallback{width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--mp-muted);background:linear-gradient(145deg,rgba(255,255,255,.08),rgba(0,0,0,.35))}
.vsl-mp-cover-badge{position:absolute;right:10px;bottom:10px;width:28px;height:28px;border-radius:8px;background:rgba(0,0,0,.62);color:#fff;display:inline-flex;align-items:center;justify-content:center}
.vsl-mp-meta-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.vsl-mp-meta-text{min-width:0;flex:1}
.vsl-mp-title{margin:0;font-size:1.22rem;font-weight:700;line-height:1.25;letter-spacing:-.01em;color:var(--mp-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vsl-mp-artist{margin:3px 0 0;font-size:.9rem;font-weight:500;color:var(--mp-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vsl-mp-album{margin:2px 0 0;font-size:.78rem;color:var(--mp-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vsl-mp-meta-actions{display:inline-flex;align-items:center;gap:2px;flex-shrink:0}
.vsl-mp-icon-btn{position:relative;width:38px;height:38px;border-radius:999px;border:0;background:transparent;color:var(--mp-sub);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background .15s ease,color .15s ease}
.vsl-mp-icon-btn:hover:not(:disabled){background:var(--mp-hover);color:var(--mp-ink)}
.vsl-mp-icon-btn:disabled{opacity:.35;cursor:default}
.vsl-mp-icon-btn.is-active{color:var(--mp-accent,#f43f5e)}
.vsl-mp-icon-btn.is-fav svg{fill:currentColor}
.vsl-mp-loop-badge{position:absolute;font-size:9px;font-weight:800;bottom:4px;right:5px;line-height:1}
.vsl-mp-scrubber-wrap{margin-top:16px}
.vsl-mp-bar-track{position:relative;height:18px;display:flex;align-items:center}
.vsl-mp-bar-track::before{content:"";position:absolute;left:0;right:0;height:5px;border-radius:999px;background:var(--mp-pill)}
.vsl-mp-bar-fill{position:relative;height:5px;border-radius:999px;background:var(--mp-ink);pointer-events:none;z-index:1}
.vsl-mp-range{position:absolute;inset:0;width:100%;margin:0;opacity:0;cursor:pointer;z-index:2}
.vsl-mp-range:disabled{cursor:default}
.vsl-mp-time-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;font-size:.72rem;font-variant-numeric:tabular-nums;color:var(--mp-muted)}
.vsl-mp-format-badge{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vsl-mp-notice{margin-top:10px;padding:7px 10px;border-radius:10px;font-size:.76rem;background:rgba(244,63,94,.18);border:1px solid rgba(244,63,94,.35);color:var(--mp-ink)}
.vsl-mp-notice.is-ok{background:rgba(16,185,129,.18);border-color:rgba(16,185,129,.35)}
.vsl-mp-transport{margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.vsl-mp-ctrl-btn{position:relative;width:44px;height:44px;border-radius:999px;border:0;background:transparent;color:var(--mp-ink);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background .15s ease,transform .12s ease}
.vsl-mp-ctrl-btn:hover:not(:disabled){background:var(--mp-hover)}
.vsl-mp-ctrl-btn:disabled{opacity:.35;cursor:default}
.vsl-mp-seek-btn span{position:absolute;font-size:8px;font-weight:800;margin-top:2px;pointer-events:none}
.vsl-mp-play-btn{width:56px;height:56px;border-radius:999px;border:0;background:var(--mp-play-bg);color:var(--mp-play-ink);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 10px 24px rgba(0,0,0,.32);transition:transform .12s ease}
.vsl-mp-play-btn:active{transform:scale(.95)}
.vsl-mp-utility{margin-top:14px;padding-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.vsl-mp-util-group{display:inline-flex;align-items:center;gap:4px}
.vsl-mp-vol-slider{width:68px;accent-color:var(--mp-accent,#f43f5e);cursor:pointer}
.vsl-mp-queue-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-size:.82rem;color:var(--mp-muted)}
.vsl-mp-queue-head strong{font-size:.9rem;color:var(--mp-ink)}
.vsl-mp-queue-list{display:flex;flex-direction:column;gap:4px;max-height:290px;overflow-y:auto}
.vsl-mp-track-row{width:100%;display:flex;align-items:center;gap:10px;padding:7px 8px;border:0;border-radius:12px;background:transparent;color:var(--mp-ink);text-align:left;cursor:pointer;transition:background .14s ease}
.vsl-mp-track-row:hover{background:var(--mp-hover)}
.vsl-mp-track-row.is-active{background:var(--mp-pill)}
.vsl-mp-track-row.is-active .vsl-mp-track-meta strong{color:var(--mp-accent,#f43f5e)}
.vsl-mp-track-thumb{width:40px;height:40px;border-radius:9px;overflow:hidden;flex-shrink:0;background:rgba(0,0,0,.28);border:1px solid var(--mp-border);display:inline-flex;align-items:center;justify-content:center;color:var(--mp-muted)}
.vsl-mp-track-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.vsl-mp-track-thumb.is-radio{color:var(--mp-accent,#f43f5e)}
.vsl-mp-track-meta{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.vsl-mp-track-meta strong{font-size:.84rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vsl-mp-track-meta span{font-size:.74rem;color:var(--mp-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vsl-mp-track-dur{font-size:.74rem;font-variant-numeric:tabular-nums;color:var(--mp-muted);flex-shrink:0}
.vsl-mp-live-pill{font-size:10px;font-weight:800;letter-spacing:.06em;padding:2px 6px;border-radius:6px;background:rgba(244,63,94,.22);color:var(--mp-accent,#f43f5e)}
.vsl-mp-info-pane{padding:4px 0}
.vsl-mp-info-head h4{margin:0;font-size:1.05rem;font-weight:700;color:var(--mp-ink)}
.vsl-mp-info-head p{margin:2px 0 12px;font-size:.84rem;color:var(--mp-sub)}
.vsl-mp-info-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0;padding:12px;border-radius:14px;border:1px solid var(--mp-border);background:rgba(0,0,0,.14)}
.vsl-mp-info-grid dt{font-size:.66rem;text-transform:uppercase;letter-spacing:.06em;color:var(--mp-muted)}
.vsl-mp-info-grid dd{margin:3px 0 0;font-size:.82rem;font-weight:600;color:var(--mp-ink);word-break:break-word}
.vsl-mp-info-notes{margin:12px 0 0;font-size:.8rem;line-height:1.5;color:var(--mp-sub)}
.vsl-mp-cast-dialog{position:absolute;left:14px;right:14px;bottom:14px;z-index:20;padding:14px 16px;border-radius:18px;background:rgba(9,9,11,.95);color:#ffffff;border:1px solid rgba(255,255,255,.16);box-shadow:0 18px 36px rgba(0,0,0,.5)}
.vsl-mp-cast-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.84rem}
.vsl-mp-cast-msg{margin:8px 0 10px;font-size:.76rem;line-height:1.45;color:rgba(255,255,255,.78)}
.vsl-mp-cast-url-row{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12)}
.vsl-mp-cast-url-row code{flex:1;min-width:0;font-size:.72rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e2e8f0}
.vsl-mp-cast-copy{border:0;border-radius:8px;padding:5px 10px;font-size:.72rem;font-weight:700;background:var(--mp-accent,#f43f5e);color:#fff;cursor:pointer;flex-shrink:0}
.vsl-mp-resize-handle{position:absolute;right:8px;bottom:7px;width:22px;height:22px;border-radius:999px;border:0;background:var(--mp-pill);color:var(--mp-sub);display:inline-flex;align-items:center;justify-content:center;cursor:ew-resize;opacity:.65;transition:opacity .15s ease}
.vsl-mp-resize-handle:hover{opacity:1}
.vsl-mp-shell button:focus-visible,.vsl-mp-shell input:focus-visible{outline:2px solid var(--mp-accent,#f43f5e);outline-offset:2px}` : ''}
.vsl-hero-parallax-stage{position:relative;overflow:hidden;border-radius:var(--radius,12px);margin-bottom:24px}
.vsl-hero-parallax-stage img{display:block;width:100%;max-height:460px;object-fit:cover;will-change:transform}
${scrollCss}
${postCardCss}
${buildSitePluginsCss(state.plugins)}
${buildModernBlocksStaticCss(manifest)}
${manifest.hasStockTicker ? `.vsl-stock-ticker.is-metric-ticker .vsl-st-item{padding:4px 12px;border-radius:10px;background:rgba(148,163,184,.11);border:1px solid rgba(148,163,184,.2);gap:8px}.vsl-st-spark{display:inline-flex;align-items:center;vertical-align:middle}.vsl-st-sep.is-divider{display:inline-block;width:1px;height:18px;background:currentColor;opacity:.22;margin:0 8px}` : ''}
${buildUiArcStaticCss(resolveUiArcExportFlags(state, manifest))}
${buildCustomPointerStaticCss(state.siteSettings.customPointer)}
${buildPageLoaderStaticCss(state.siteSettings.pageLoader)}
@media(max-width:768px){.hero{grid-template-columns:1fr}.search-input{min-width:140px;width:100%}.vsl-post-nav-arrows{grid-template-columns:1fr}.vsl-post-nav-card.is-next{text-align:left;align-items:flex-start}.vsl-mp-shell.is-wide .vsl-mp-layout{grid-template-columns:1fr}.vsl-mp-shell.is-wide .vsl-mp-queue{border-left:0;padding-left:0;margin-top:14px;padding-top:14px;border-top:1px solid var(--mp-border)}.vsl-mp-glass{padding:16px 16px 34px}.vsl-mp-vol-slider{width:54px}.vsl-gallery{grid-template-columns:repeat(2,minmax(0,1fr))!important}.vsl-mosaic-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}.vsl-flex-gallery{flex-direction:column;height:auto}.vsl-flex-panel{min-height:110px;flex:none}.vsl-flex-panel.is-active{min-height:260px}.vsl-flex-panel:not(.is-active) .vsl-flex-panel-copy h3{writing-mode:horizontal-tb;transform:none}.vsl-modal-body,.vsl-field-grid,.vsl-gw-grid{grid-template-columns:1fr}.vsl-vtl-alternating.has-progress .vsl-vtl-track::before{left:14px;transform:none}.vsl-vtl-alternating .vsl-vtl-track{padding-left:44px}.vsl-vtl-alternating .vsl-vtl-item{grid-template-columns:1fr;gap:12px}.vsl-vtl-alternating .vsl-vtl-item.is-left .vsl-vtl-card,.vsl-vtl-alternating .vsl-vtl-item.is-right .vsl-vtl-card{grid-column:1}.vsl-vtl-alternating .vsl-vtl-node{left:-44px;transform:none}.vsl-vtl-vertical-showcase .vsl-vtl-card{grid-template-columns:1fr}}
@media(max-width:480px){.vsl-gallery,.vsl-mosaic-grid{grid-template-columns:1fr!important}}`;
  return `/*vsl-tree-shaken:v6*/\n${optimizeCss(rawCss)}`;
}

function buildStaticRuntimeScript(
  state: CmsStateBundle,
  resolveAssetUrl: (url: string) => string = (u) => u
): string {
  const manifest = analyzeExportFeatures(state);
  const searchEnabled = state.siteSettings.searchEnabled !== false;
  const storeVisible = !state.siteSettings.storeHidden;
  const theme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const scroll = normalizeScrollEffects(theme?.scrollEffects);

  const runtimeJs = `(function(){
  /*vsl-tree-shaken:v6*/
  var vslSiteName = ${safeInlineJson(state.siteSettings.siteName || 'Verselio Store')};
  var cfg = ${safeInlineJson(scroll)};
  var depth = document.documentElement.getAttribute('data-depth') || '';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raf = window.requestAnimationFrame || function(fn){ return setTimeout(fn, 16); };

  // Cross-browser safe NodeList/Array iterator (works on older Safari & Edge)
  function each(list, fn){
    if (!list) return;
    for (var i = 0; i < list.length; i++) fn(list[i], i);
  }

  // Pause continuous CSS animations when tab is hidden (0% background GPU/CPU)
  function syncVisibilityState(){
    document.documentElement.classList.toggle('vsl-tab-hidden', Boolean(document.hidden));
  }
  if ('hidden' in document) {
    document.addEventListener('visibilitychange', syncVisibilityState);
    syncVisibilityState();
  }

  // Unified rAF-coalesced scroll & debounced resize scheduler (zero forced layout thrashing)
  var cachedDocHeight = 0;
  var cachedWinHeight = 0;
  var scrollJobs = [];
  var resizeJobs = [];
  var scrollScheduled = false;
  var resizeTimer = 0;

  function measureViewport(){
    cachedWinHeight = window.innerHeight || document.documentElement.clientHeight || 0;
    cachedDocHeight = Math.max(
      document.documentElement.scrollHeight || 0,
      document.body ? document.body.scrollHeight : 0
    );
  }
  measureViewport();

  function runScrollJobs(){
    scrollScheduled = false;
    var top = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    for (var i = 0; i < scrollJobs.length; i++) {
      scrollJobs[i](top, cachedDocHeight, cachedWinHeight);
    }
  }
  function onGlobalScroll(){
    if (!scrollScheduled && scrollJobs.length) {
      scrollScheduled = true;
      raf(runScrollJobs);
    }
  }
  function onGlobalResize(){
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function(){
      measureViewport();
      for (var i = 0; i < resizeJobs.length; i++) resizeJobs[i]();
      if (scrollJobs.length) runScrollJobs();
    }, 120);
  }
  window.addEventListener('scroll', onGlobalScroll, { passive: true });
  window.addEventListener('resize', onGlobalResize, { passive: true });
  window.addEventListener('load', function(){
    measureViewport();
    if (scrollJobs.length) runScrollJobs();
  }, { passive: true });

  // 0. Generated Website Light & Dark Theme Switcher (with Customizable Switch Animation)
  var themeToggleBtns = document.querySelectorAll('[data-vsl-site-theme-toggle]');
  var themeSwitchAnim = ${safeInlineJson(theme?.themeSwitchAnimation || 'circle-reveal')};
  var themeSwitchMs = ${Math.max(150, Math.min(1400, Math.round(Number(theme?.themeSwitchDurationMs) || 520)))};
  function syncThemeToggleUI(mode){
    each(themeToggleBtns, function(btn){
      var isDark = mode === 'dark';
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
      btn.setAttribute('title', isDark ? 'Switch to light theme' : 'Switch to dark theme');
      var lbl = btn.querySelector('.vsl-theme-label');
      if (lbl) lbl.textContent = isDark ? 'Light' : 'Dark';
    });
  }
  function commitSiteTheme(safeMode, persist){
    document.documentElement.setAttribute('data-theme', safeMode);
    document.documentElement.style.colorScheme = safeMode;
    if (persist) {
      try { window.localStorage.setItem('verselio_site_theme', safeMode); } catch (_e) {}
    }
    syncThemeToggleUI(safeMode);
  }
  function applySiteTheme(mode, persist, originEl){
    var safeMode = mode === 'dark' ? 'dark' : 'light';
    if (!persist || reduce || themeSwitchAnim === 'none') {
      commitSiteTheme(safeMode, persist);
      return;
    }
    var root = document.documentElement;
    if (originEl && originEl.getBoundingClientRect) {
      var rect = originEl.getBoundingClientRect();
      var x = Math.round(rect.left + rect.width / 2);
      var y = Math.round(rect.top + rect.height / 2);
      var maxR = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)));
      root.style.setProperty('--vsl-theme-x', x + 'px');
      root.style.setProperty('--vsl-theme-y', y + 'px');
      root.style.setProperty('--vsl-theme-r', maxR + 'px');
    }
    root.style.setProperty('--vsl-theme-ms', themeSwitchMs + 'ms');
    root.setAttribute('data-vsl-theme-anim', themeSwitchAnim);
    if (typeof document.startViewTransition === 'function') {
      try {
        document.startViewTransition(function(){ commitSiteTheme(safeMode, true); });
        return;
      } catch (_vtErr) {}
    }
    root.classList.add('vsl-theme-transitioning');
    commitSiteTheme(safeMode, true);
    setTimeout(function(){ root.classList.remove('vsl-theme-transitioning'); }, themeSwitchMs + 60);
  }
  if (themeToggleBtns.length) {
    var initTheme = document.documentElement.getAttribute('data-theme') || 'light';
    syncThemeToggleUI(initTheme);
    each(themeToggleBtns, function(btn){
      btn.addEventListener('click', function(){
        var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        applySiteTheme(cur === 'dark' ? 'light' : 'dark', true, btn);
      });
    });
  }

  // 1. Scroll Animator & Compositor-Only Reading Progress Bar
  if (cfg.enabled && !reduce) {
    document.documentElement.classList.add('vsl-scroll-ready');
    var nodes = document.querySelectorAll('[data-vsl-scroll]');
    if ('IntersectionObserver' in window && nodes.length) {
      var io = new IntersectionObserver(function(entries){
        each(entries, function(entry){
          var el = entry.target;
          var delay = Number(el.getAttribute('data-vsl-delay') || 0);
          if (entry.isIntersecting) {
            if (delay) el.style.transitionDelay = delay + 'ms';
            el.classList.add('vsl-in-view');
            if (cfg.once) io.unobserve(el);
          } else if (!cfg.once) {
            el.classList.remove('vsl-in-view');
          }
        });
      }, { threshold: 0.12 });
      each(nodes, function(n){ io.observe(n); });
    } else {
      each(nodes, function(n){ n.classList.add('vsl-in-view'); });
    }

    var parallaxEls = document.querySelectorAll('[data-vsl-parallax]');
    if (parallaxEls.length) {
      scrollJobs.push(function(top){
        each(parallaxEls, function(img){
          var customInt = parseFloat(img.getAttribute('data-parallax-intensity') || '');
          var isPerEntry = !isNaN(customInt) && customInt > 0;
          if (!isPerEntry && (!cfg.parallaxEnabled || !(cfg.parallaxIntensity > 0))) return;
          var intensity = isPerEntry ? customInt : cfg.parallaxIntensity;
          var dir = img.getAttribute('data-parallax-dir') === 'down' ? -1 : 1;
          var scale = parseFloat(img.getAttribute('data-parallax-scale') || '1.08') || 1.08;
          var maxShift = Math.max(24, intensity * 2.2);
          var shift = Math.max(-maxShift, Math.min(maxShift, (top * intensity * dir) / 130));
          img.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0) scale(' + scale.toFixed(2) + ')';
        });
      });
    }
  }
  ${manifest.hasScrollProgressBar ? `
  var progressBarEl = document.querySelector('.vsl-scroll-progress');
  var progressPctEl = document.querySelector('.vsl-scroll-pct');
  if (progressBarEl) {
    scrollJobs.push(function(top, docH, winH){
      var max = Math.max(1, docH - winH);
      var ratio = Math.min(1, Math.max(0, top / max));
      progressBarEl.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      if (progressPctEl) {
        var pct = Math.round(ratio * 100);
        progressPctEl.textContent = pct + '%';
        progressPctEl.classList.toggle('is-visible', top > 40);
      }
    });
  }` : ''}

  function esc(str){
    return String(str || '')
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;')
      .replace(/'/g,'&#39;');
  }

  function safeSiteUrl(raw){
    var s = String(raw || '').replace(/[\\u0000-\\u001f\\u007f]/g, '').trim();
    if (!s) return '#';
    if (/^\\/\\//.test(s)) return '#';
    if (/^(https?:\\/\\/|\\/|\\.\\.\\/|\\.\\/|#|assets\\/|posts\\/|data:(?:image|video)\\/(?:png|jpe?g|webp|gif|avif|mp4|webm|ogg);base64,)/i.test(s)) {
      return s;
    }
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) {
      return s;
    }
    return '#';
  }

  // Accessible top navigation sub-menus (touch/click/Escape support)
  var navGroups = document.querySelectorAll('.vsl-nav-group');
  if (navGroups.length) {
    each(navGroups, function(group){
      var toggle = group.querySelector('[data-vsl-submenu-toggle]');
      var parentLink = group.querySelector('.vsl-nav-parent');
      function setOpen(next){
        group.classList.toggle('is-open', next);
        if (toggle) toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
      }
      if (toggle) {
        toggle.addEventListener('click', function(e){
          e.preventDefault();
          e.stopPropagation();
          var willOpen = !group.classList.contains('is-open');
          each(navGroups, function(g){ if (g !== group) { g.classList.remove('is-open'); var t = g.querySelector('[data-vsl-submenu-toggle]'); if (t) t.setAttribute('aria-expanded', 'false'); } });
          setOpen(willOpen);
        });
      }
      if (parentLink && parentLink.getAttribute('href') === '#') {
        parentLink.addEventListener('click', function(e){
          e.preventDefault();
          setOpen(!group.classList.contains('is-open'));
        });
      }
    });
    document.addEventListener('click', function(e){
      each(navGroups, function(group){
        if (!group.contains(e.target)) {
          group.classList.remove('is-open');
          var t = group.querySelector('[data-vsl-submenu-toggle]');
          if (t) t.setAttribute('aria-expanded', 'false');
        }
      });
    });
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape') {
        each(navGroups, function(group){
          group.classList.remove('is-open');
          var t = group.querySelector('[data-vsl-submenu-toggle]');
          if (t) t.setAttribute('aria-expanded', 'false');
        });
      }
    });
  }

  ${searchEnabled ? `
  // 2. Built-In Website Search Engine (inline bootstrap + live JSON fallback + magnifying glass trigger)
  var bootstrapSearchEl = document.getElementById('vsl-search-bootstrap');
  var bootstrapSearchItems = null;
  if (bootstrapSearchEl && bootstrapSearchEl.textContent) {
    try { bootstrapSearchItems = JSON.parse(bootstrapSearchEl.textContent); } catch (_e) { bootstrapSearchItems = null; }
  }
  var indexPromise = null;
  function loadIndex(){
    if (Array.isArray(bootstrapSearchItems)) {
      return Promise.resolve(bootstrapSearchItems);
    }
    if (!indexPromise) {
      indexPromise = fetch(depth + 'search-index.json', { credentials: 'same-origin', cache: 'no-store' })
        .then(function(r){ return r.json(); })
        .catch(function(){ return []; });
    }
    return indexPromise;
  }

  function scoreHit(item, q){
    var clean = String(q || '').trim().toLowerCase();
    if (!clean) return 0;
    var s = 0;
    var title = (item.title || '').toLowerCase();
    var excerpt = (item.excerpt || '').toLowerCase();
    var tags = (item.tags || []).join(' ').toLowerCase();
    var content = (item.content || '').toLowerCase();
    if (title.indexOf(clean) !== -1) s += title.indexOf(clean) === 0 ? 16 : 10;
    if (tags.indexOf(clean) !== -1) s += 7;
    if (excerpt.indexOf(clean) !== -1) s += 5;
    if (content.indexOf(clean) !== -1) s += 4;
    var tokens = clean.split(/\\s+/).filter(Boolean);
    if (tokens.length > 1) {
      var matched = 0;
      for (var i = 0; i < tokens.length; i++) {
        var tok = tokens[i];
        var hit = false;
        if (title.indexOf(tok) !== -1) { s += 4; hit = true; }
        if (tags.indexOf(tok) !== -1) { s += 2.5; hit = true; }
        if (excerpt.indexOf(tok) !== -1) { s += 1.5; hit = true; }
        if (content.indexOf(tok) !== -1) { s += 1.5; hit = true; }
        if (hit) matched++;
      }
      if (matched === tokens.length) s += 4;
      else if (s === 0) return 0;
    }
    return s;
  }

  function buildSnippetHtml(item, q, maxLen){
    var limit = maxLen || 145;
    var clean = String(q || '').trim().toLowerCase();
    var content = String(item.content || '').trim();
    var excerpt = String(item.excerpt || '').trim();
    var base = excerpt || content.slice(0, limit);
    if (clean && content) {
      var low = content.toLowerCase();
      var pos = low.indexOf(clean);
      var tokens = clean.split(/\\s+/).filter(Boolean);
      if (pos === -1) {
        for (var i = 0; i < tokens.length; i++) {
          var p = low.indexOf(tokens[i]);
          if (p !== -1) { pos = p; break; }
        }
      }
      if (pos !== -1) {
        var start = Math.max(0, pos - 38);
        var end = Math.min(content.length, start + limit);
        base = (start > 0 ? '…' : '') + content.slice(start, end).trim() + (end < content.length ? '…' : '');
      }
    }
    var safeText = esc(base);
    if (!clean) return safeText;
    var parts = clean.split(/\\s+/).filter(function(t){ return t.length >= 2; });
    if (!parts.length) return safeText;
    try {
      var re = new RegExp('(' + parts.map(function(t){ return t.replace(/[.*+?^\\x24{}()|[\\]\\\\]/g, '\\\\$&'); }).join('|') + ')', 'gi');
      return safeText.replace(re, '<mark class="vsl-search-hl">$1</mark>');
    } catch (e) {
      return safeText;
    }
  }

  var headerInput = document.querySelector('[data-vsl-search-input]');
  var headerSubmit = document.querySelector('[data-vsl-search-submit]');
  var headerDropdown = document.querySelector('[data-vsl-search-results]');
  if (headerInput && headerDropdown) {
    function openHeaderDropdown(q){
      loadIndex().then(function(items){
        var hits = q
          ? items.map(function(it){ return { it: it, s: scoreHit(it, q) }; })
              .filter(function(x){ return x.s > 0; })
              .sort(function(a,b){ return b.s - a.s; })
              .slice(0, 8)
          : items.slice(0, 6).map(function(it){ return { it: it, s: 1 }; });
        if (!hits.length) {
          headerDropdown.innerHTML = '<div class="vsl-search-item"><small>No matching content found for "' + esc(q) + '".</small></div>';
        } else {
          headerDropdown.innerHTML = hits.map(function(h){
            var it = h.it;
            return '<a class="vsl-search-item" href="' + esc(safeSiteUrl(depth + it.url)) + '"><strong>' + esc(it.title) + '</strong><small>' + esc(it.type) + ' · ' + buildSnippetHtml(it, q, 120) + '</small></a>';
          }).join('') + '<a class="vsl-search-item" href="' + esc(safeSiteUrl(depth + 'search.html' + (q ? '?q=' + encodeURIComponent(q) : ''))) + '"><strong>View all results →</strong></a>';
        }
        headerDropdown.classList.add('open');
      });
    }

    function launchHeaderSearch(){
      var raw = headerInput.value.trim();
      if (raw) {
        window.location.href = depth + 'search.html?q=' + encodeURIComponent(raw);
      } else {
        headerInput.focus();
        openHeaderDropdown('');
      }
    }

    headerInput.addEventListener('input', function(){
      var q = headerInput.value.trim().toLowerCase();
      if (!q) { headerDropdown.classList.remove('open'); headerDropdown.innerHTML = ''; return; }
      openHeaderDropdown(q);
    });

    headerInput.addEventListener('keydown', function(e){
      if (e.key === 'Enter') {
        e.preventDefault();
        launchHeaderSearch();
      } else if (e.key === 'Escape') {
        headerDropdown.classList.remove('open');
      }
    });

    if (headerSubmit) {
      headerSubmit.addEventListener('click', function(e){
        e.preventDefault();
        launchHeaderSearch();
      });
    }

    document.addEventListener('click', function(e){
      if (!headerDropdown.contains(e.target) && e.target !== headerInput && (!headerSubmit || !headerSubmit.contains(e.target))) {
        headerDropdown.classList.remove('open');
      }
    });

    document.addEventListener('keydown', function(e){
      if (e.key === '/' && document.activeElement && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        headerInput.focus();
      }
    });
  }

  // Dedicated search.html page hydration
  var pageInput = document.querySelector('[data-vsl-page-search-input]');
  var pageSubmit = document.querySelector('[data-vsl-page-search-submit]');
  var pageResults = document.querySelector('[data-vsl-page-search-results]');
  var pageFilterBtns = document.querySelectorAll('[data-vsl-search-filter]');
  if (pageInput && pageResults) {
    var activeType = 'all';
    var params = new URLSearchParams(window.location.search);
    if (params.get('q')) pageInput.value = params.get('q');

    function renderPageResults(){
      var q = pageInput.value.trim().toLowerCase();
      loadIndex().then(function(items){
        var filtered = items.filter(function(it){
          if (activeType !== 'all' && it.type !== activeType) return false;
          return !q || scoreHit(it, q) > 0;
        });
        if (q) filtered.sort(function(a,b){ return scoreHit(b, q) - scoreHit(a, q); });
        if (!filtered.length) {
          pageResults.innerHTML = '<p class="meta">No results matched your search.</p>';
          return;
        }
        pageResults.innerHTML = '<div class="grid">' + filtered.map(function(it){
          return '<article class="card"><div class="card-body"><span class="meta">' + esc(it.type) + (it.tags && it.tags.length ? ' · ' + esc(it.tags.join(', ')) : '') + '</span><h3 style="margin:0">' + esc(it.title) + '</h3><p style="margin:0;opacity:.85;font-size:.9rem">' + buildSnippetHtml(it, q, 180) + '</p><a style="margin-top:auto;color:var(--accent);font-weight:600;text-decoration:none" href="' + esc(safeSiteUrl(depth + it.url)) + '">Open →</a></div></article>';
        }).join('') + '</div>';
      });
    }

    pageInput.addEventListener('input', renderPageResults);
    pageInput.addEventListener('keydown', function(e){
      if (e.key === 'Enter') {
        e.preventDefault();
        renderPageResults();
      }
    });
    if (pageSubmit) {
      pageSubmit.addEventListener('click', function(){
        renderPageResults();
      });
    }
    pageFilterBtns.forEach(function(btn){
      btn.addEventListener('click', function(){
        activeType = btn.getAttribute('data-vsl-search-filter') || 'all';
        pageFilterBtns.forEach(function(b){ b.classList.toggle('active', b === btn); });
        renderPageResults();
      });
    });
    renderPageResults();
  }` : ''}

  // 3. Post Card 3D Perspective Tilt, 3D Depth Parallax & Image Pointer Parallax
  if (!reduce) {
    document.querySelectorAll('[data-vsl-tilt]').forEach(function(card){
      var mode = card.getAttribute('data-vsl-tilt');
      var maxAngle = mode === 'parallax-depth' ? 13 : mode === 'tilt-deep' ? 11 : 5;
      card.addEventListener('mousemove', function(e){
        var rect = card.getBoundingClientRect();
        var px = (e.clientX - rect.left) / Math.max(1, rect.width);
        var py = (e.clientY - rect.top) / Math.max(1, rect.height);
        card.style.setProperty('--mx', Math.round(px * 100) + '%');
        card.style.setProperty('--my', Math.round(py * 100) + '%');
        card.style.setProperty('--px', (px - 0.5).toFixed(3));
        card.style.setProperty('--py', (py - 0.5).toFixed(3));
        var ry = ((px - 0.5) * maxAngle * 2).toFixed(2);
        var rx = ((0.5 - py) * maxAngle * 2).toFixed(2);
        var tz = mode === 'parallax-depth' ? '10px' : '4px';
        card.style.transform = 'perspective(1050px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateZ(' + tz + ')';
      });
      card.addEventListener('mouseleave', function(){
        card.style.transform = '';
      });
    });

    document.querySelectorAll('[data-vsl-img-parallax="true"]').forEach(function(wrap){
      var img = wrap.querySelector('img');
      if (!img) return;
      wrap.addEventListener('mousemove', function(e){
        var rect = wrap.getBoundingClientRect();
        var nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) - 0.5;
        var ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) - 0.5;
        img.style.transform = 'translate3d(' + (-nx * 18).toFixed(1) + 'px,' + (-ny * 14).toFixed(1) + 'px,0) scale(1.09)';
      });
      wrap.addEventListener('mouseleave', function(){
        img.style.transform = '';
      });
    });
  }

  // 4. Unique Per-User Voter ID & Persistent Star Voting + Optional Heart Likes
  var memStore = {};
  function readStore(key, fallback){
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_e) {
      return memStore[key] !== undefined ? memStore[key] : fallback;
    }
  }
  function writeStore(key, val){
    memStore[key] = val;
    try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (_e) {}
  }
  function getVoterId(){
    var id = readStore('verselio_voter_id', '');
    if (!id || typeof id !== 'string') {
      id = 'usr-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      writeStore('verselio_voter_id', id);
    }
    return id;
  }

  var savedStarVotes = readStore('verselio_star_votes', {});
  document.querySelectorAll('[data-vsl-stars]').forEach(function(group){
    var postId = group.getAttribute('data-post-id') || '';
    var baseAvg = Number(group.getAttribute('data-avg') || 0);
    var baseCount = Number(group.getAttribute('data-count') || 0);
    var btns = group.querySelectorAll('.vsl-star-btn');
    var scoreEl = group.querySelector('.vsl-star-score');
    var userVote = postId && savedStarVotes[postId] ? Number(savedStarVotes[postId]) : 0;

    function paint(stars){
      btns.forEach(function(b){
        var v = Number(b.getAttribute('data-star') || 0);
        b.classList.toggle('active', v <= stars);
      });
    }
    paint(userVote || Math.round(baseAvg));

    btns.forEach(function(btn){
      btn.addEventListener('click', function(){
        var vote = Math.max(1, Math.min(5, Number(btn.getAttribute('data-star') || 5)));
        var hadPrev = userVote > 0;
        var prevTotal = baseAvg * baseCount;
        var nextCount = hadPrev ? baseCount : baseCount + 1;
        var nextTotal = hadPrev ? (prevTotal - userVote + vote) : (prevTotal + vote);
        var nextAvg = Math.round((nextTotal / Math.max(1, nextCount)) * 10) / 10;

        baseAvg = nextAvg;
        baseCount = nextCount;
        userVote = vote;
        if (postId) {
          savedStarVotes[postId] = vote;
          writeStore('verselio_star_votes', savedStarVotes);
        }
        paint(vote);
        if (scoreEl) scoreEl.textContent = nextAvg.toFixed(1) + ' (' + nextCount + ')';

        if (postId) {
          fetch('/api/posts/' + encodeURIComponent(postId) + '/vote', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ voterId: getVoterId(), rating: vote })
          }).then(function(r){ return r.ok ? r.json() : null; }).then(function(data){
            if (data && typeof data.ratingAvg === 'number' && typeof data.ratingCount === 'number') {
              baseAvg = data.ratingAvg;
              baseCount = data.ratingCount;
              if (scoreEl) scoreEl.textContent = data.ratingAvg.toFixed(1) + ' (' + data.ratingCount + ')';
            }
          }).catch(function(){});
        }
      });
    });
  });

  var savedHeartLikes = readStore('verselio_heart_likes', {});
  document.querySelectorAll('[data-vsl-heart-btn]').forEach(function(btn){
    var postId = btn.getAttribute('data-post-id') || '';
    var count = Math.max(0, Number(btn.getAttribute('data-likes') || 0));
    var countEl = btn.querySelector('.vsl-heart-count');
    var liked = Boolean(postId && savedHeartLikes[postId]);

    function renderHeart(){
      btn.classList.toggle('liked', liked);
      btn.setAttribute('aria-pressed', liked ? 'true' : 'false');
      if (countEl) countEl.textContent = String(count);
    }
    renderHeart();

    btn.addEventListener('click', function(){
      liked = !liked;
      count = Math.max(0, count + (liked ? 1 : -1));
      if (postId) {
        if (liked) savedHeartLikes[postId] = true;
        else delete savedHeartLikes[postId];
        writeStore('verselio_heart_likes', savedHeartLikes);
      }
      renderHeart();

      if (postId) {
        fetch('/api/posts/' + encodeURIComponent(postId) + '/like', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ voterId: getVoterId() })
        }).then(function(r){ return r.ok ? r.json() : null; }).then(function(data){
          if (data && typeof data.likesCount === 'number') {
            count = data.likesCount;
            liked = Boolean(data.liked);
            if (liked) savedHeartLikes[postId] = true;
            else delete savedHeartLikes[postId];
            writeStore('verselio_heart_likes', savedHeartLikes);
            renderHeart();
          }
        }).catch(function(){});
      }
    });
  });

  // 4b. Flex Gallery Accordion Interaction
  document.querySelectorAll('[data-vsl-flex-gallery="true"]').forEach(function(gal){
    var panels = gal.querySelectorAll('.vsl-flex-panel');
    function activate(target){
      panels.forEach(function(p){
        var isOn = p === target;
        p.classList.toggle('is-active', isOn);
        p.setAttribute('aria-expanded', isOn ? 'true' : 'false');
      });
    }
    panels.forEach(function(panel){
      panel.addEventListener('click', function(){ activate(panel); });
      panel.addEventListener('mouseenter', function(){ activate(panel); });
      panel.addEventListener('keydown', function(e){
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate(panel);
        }
      });
    });
  });

  // 4c. Zero-Dependency Mixed Photo & Video Gallery Lightbox
  var lbGalleries = document.querySelectorAll('[data-vsl-lightbox="true"]');
  if (lbGalleries.length) {
    var lbBackdrop = document.createElement('div');
    lbBackdrop.className = 'vsl-lightbox-backdrop';
    lbBackdrop.setAttribute('role', 'dialog');
    lbBackdrop.setAttribute('aria-modal', 'true');
    lbBackdrop.setAttribute('aria-label', 'Media Lightbox');
    lbBackdrop.innerHTML = '<div class="vsl-lightbox-dialog"><img class="vsl-lb-img" src="" alt="" /><video class="vsl-lb-video" controls playsinline style="display:none"></video><div class="vsl-lightbox-caption"></div><div class="vsl-lightbox-nav"><button type="button" class="vsl-lightbox-btn" data-lb-prev="true">← Prev</button><button type="button" class="vsl-lightbox-btn" data-lb-close="true">Close ×</button><button type="button" class="vsl-lightbox-btn" data-lb-next="true">Next →</button></div></div>';
    document.body.appendChild(lbBackdrop);
    var lbImg = lbBackdrop.querySelector('.vsl-lb-img');
    var lbVideo = lbBackdrop.querySelector('.vsl-lb-video');
    var lbCap = lbBackdrop.querySelector('.vsl-lightbox-caption');
    var lbItems = [];
    var lbIndex = 0;

    function stopLbVideo(){
      if (!lbVideo) return;
      try { lbVideo.pause(); } catch (_e) {}
      lbVideo.removeAttribute('src');
      lbVideo.removeAttribute('poster');
      lbVideo.load();
    }

    function closeLb(){
      stopLbVideo();
      lbBackdrop.classList.remove('open');
    }

    function showLb(idx){
      if (!lbItems.length) return;
      lbIndex = (idx + lbItems.length) % lbItems.length;
      var cur = lbItems[lbIndex];
      var safeHref = safeSiteUrl(cur.href);
      var safePoster = cur.poster ? safeSiteUrl(cur.poster) : '';
      if (cur.kind === 'video' && lbVideo) {
        lbImg.style.display = 'none';
        lbVideo.style.display = 'block';
        if (safePoster && safePoster !== '#') lbVideo.setAttribute('poster', safePoster);
        else lbVideo.removeAttribute('poster');
        lbVideo.src = safeHref;
        lbVideo.play().catch(function(){});
      } else {
        stopLbVideo();
        if (lbVideo) lbVideo.style.display = 'none';
        lbImg.style.display = 'block';
        lbImg.src = safeHref;
        lbImg.alt = cur.caption;
      }
      var tagPrefix = cur.kind === 'video' ? '[Video] ' : '';
      lbCap.textContent = cur.caption
        ? tagPrefix + cur.caption + ' (' + (lbIndex + 1) + ' / ' + lbItems.length + ')'
        : tagPrefix + (lbIndex + 1) + ' / ' + lbItems.length;
      lbBackdrop.classList.add('open');
    }

    lbGalleries.forEach(function(gal){
      var anchors = Array.prototype.slice.call(gal.querySelectorAll('a.vsl-lightbox-item'));
      anchors.forEach(function(a, i){
        a.addEventListener('click', function(e){
          e.preventDefault();
          lbItems = anchors.map(function(el){
            var im = el.querySelector('img');
            var vid = el.querySelector('video');
            var kind = el.getAttribute('data-media-kind') || (vid ? 'video' : 'image');
            return {
              kind: kind,
              href: el.getAttribute('href') || (vid ? vid.getAttribute('src') : '') || (im ? im.src : ''),
              poster: el.getAttribute('data-poster') || (im && kind === 'video' ? im.src : ''),
              caption: el.getAttribute('data-caption') || (im ? im.alt : '')
            };
          });
          showLb(i);
        });
      });
    });

    lbBackdrop.querySelector('[data-lb-prev]').addEventListener('click', function(){ showLb(lbIndex - 1); });
    lbBackdrop.querySelector('[data-lb-next]').addEventListener('click', function(){ showLb(lbIndex + 1); });
    lbBackdrop.querySelector('[data-lb-close]').addEventListener('click', closeLb);
    lbBackdrop.addEventListener('click', function(e){ if (e.target === lbBackdrop) closeLb(); });
    document.addEventListener('keydown', function(e){
      if (!lbBackdrop.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') showLb(lbIndex - 1);
      else if (e.key === 'ArrowRight') showLb(lbIndex + 1);
    });
  }

  // 5. Post Card Anchor Copy-Link Button
  document.querySelectorAll('[data-vsl-copy-link]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var url = btn.getAttribute('data-vsl-copy-link') || window.location.href;
      var label = btn.querySelector('span');
      var finish = function(){
        btn.classList.add('copied');
        if (label) label.textContent = 'Copied';
        setTimeout(function(){
          btn.classList.remove('copied');
          if (label) label.textContent = 'Link';
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(finish, finish);
      } else {
        try {
          var ta = document.createElement('textarea');
          ta.value = url;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        } catch (_err) {}
        finish();
      }
    });
  });

  ${storeVisible ? `
  // 6. Interactive Public Store: Variant Selection, Shopping Cart Drawer & 3-Step Payment Process
  var storeRoot = document.querySelector('[data-vsl-store-root]');
  if (storeRoot) {
    var storeData = { products: [], coupons: [], gateways: [] };
    var cart = [];
    var couponCode = '';
    var checkoutStep = 'shipping';
    var selectedGateway = 'stripe';
    var lastOrder = null;
    var customer = { customerName: '', customerEmail: '', customerPhone: '', customerCompany: '', customerVat: '', shippingAddress: '', city: '', postalCode: '', country: 'United States' };
    var payFields = { cardholderName: '', cardNumber: '', cardExpiry: '', cardCvc: '', paypalEmail: '', sepaIban: '' };
    var checkoutError = '';
    var submitting = false;
    ${buildClientPdfInvoiceHelperJs()}

    function fmtMoney(n, cur){
      var sym = cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : '$';
      return sym + Number(n || 0).toFixed(2);
    }

    function luhnOk(raw){
      var d = String(raw || '').replace(/\\D/g, '');
      if (d.length < 13 || d.length > 19) return false;
      var sum = 0, dbl = false;
      for (var i = d.length - 1; i >= 0; i--) {
        var n = Number(d[i]);
        if (dbl) { n *= 2; if (n > 9) n -= 9; }
        sum += n;
        dbl = !dbl;
      }
      return sum % 10 === 0;
    }

    function expiryOk(raw){
      var m = String(raw || '').trim().match(/^(\\d{2})\\/(\\d{2})$/);
      if (!m) return false;
      var mo = Number(m[1]), yr = 2000 + Number(m[2]);
      if (mo < 1 || mo > 12) return false;
      var now = new Date();
      return yr > now.getFullYear() || (yr === now.getFullYear() && mo >= now.getMonth() + 1);
    }

    function computeSummary(){
      var sub = 0, count = 0;
      cart.forEach(function(item){
        var p = storeData.products.find(function(x){ return x.id === item.productId; });
        if (!p || item.quantity <= 0) return;
        sub += p.price * item.quantity;
        count += item.quantity;
      });
      sub = Math.round(sub * 100) / 100;
      var code = couponCode.trim().toUpperCase();
      var discount = 0, applied = null, err = '';
      if (code) {
        var found = storeData.coupons.find(function(c){ return c.code.toUpperCase() === code && c.active; });
        if (!found) err = 'Coupon code is invalid or inactive.';
        else if (sub < found.minSubtotal) err = 'Minimum subtotal of ' + fmtMoney(found.minSubtotal) + ' required.';
        else {
          applied = found;
          var rawD = found.discountType === 'percent' ? (sub * found.value) / 100 : found.value;
          discount = Math.min(sub, Math.round(rawD * 100) / 100);
        }
      }
      return { subtotal: sub, discount: discount, total: Math.max(0, Math.round((sub - discount) * 100) / 100), itemCount: count, applied: applied, couponError: err };
    }

    function inCartQty(productId){
      return cart.filter(function(c){ return c.productId === productId; }).reduce(function(s, c){ return s + c.quantity; }, 0);
    }

    function updateBadges(){
      var s = computeSummary();
      document.querySelectorAll('[data-vsl-cart-count]').forEach(function(el){ el.textContent = String(s.itemCount); });
    }

    function syncProductCardStock(){
      document.querySelectorAll('[data-vsl-product-card]').forEach(function(card){
        var pid = card.getAttribute('data-product-id');
        var prod = storeData.products.find(function(p){ return p.id === pid; });
        if (!prod) return;
        var pill = card.querySelector('[data-vsl-stock-pill]');
        if (pill) pill.textContent = prod.stock <= 0 ? 'Out of stock' : prod.stock + ' in stock';
        var addBtn = card.querySelector('[data-vsl-add-to-cart]');
        var rem = Math.max(0, prod.stock - inCartQty(prod.id));
        if (addBtn) {
          addBtn.disabled = prod.stock <= 0 || rem === 0;
          if (prod.stock <= 0) addBtn.textContent = 'Out of Stock';
          else if (rem === 0) addBtn.textContent = 'Max in Cart';
          else if (!addBtn.classList.contains('added')) addBtn.textContent = 'Add to Cart';
        }
      });
    }

    var cartBackdrop = document.querySelector('[data-vsl-cart-backdrop]');
    var cartBody = document.querySelector('[data-vsl-cart-body]');
    var cartFoot = document.querySelector('[data-vsl-cart-foot]');
    var checkoutBackdrop = document.querySelector('[data-vsl-checkout-backdrop]');
    var checkoutHost = document.querySelector('[data-vsl-checkout-host]');

    function renderCartDrawer(){
      updateBadges();
      syncProductCardStock();
      if (!cartBody || !cartFoot) return;
      var s = computeSummary();
      if (!cart.length) {
        cartBody.innerHTML = '<div style="text-align:center;padding:36px 16px;border:1px dashed rgba(15,23,42,.18);border-radius:var(--radius)"><p style="margin:0 0 6px;font-weight:600">Your cart is empty</p><p class="meta" style="margin:0">Select a format or option on any store item and click Add to Cart.</p></div>';
      } else {
        cartBody.innerHTML = cart.map(function(c, idx){
          var p = storeData.products.find(function(x){ return x.id === c.productId; });
          if (!p) return '';
          var variant = [c.size, c.option].filter(Boolean).join(' · ') || 'Standard';
          return '<div class="vsl-cart-line"><div class="vsl-cart-line-top"><div><strong>' + esc(p.title) + '</strong><div class="meta">' + esc(variant) + '</div></div><strong style="font-family:monospace">' + esc(fmtMoney(p.price * c.quantity, p.currency)) + '</strong></div><div class="vsl-cart-line-controls"><div class="vsl-qty-stepper"><button type="button" data-vsl-cart-dec="' + idx + '" aria-label="Decrease quantity of ' + esc(p.title) + '">−</button><span>' + c.quantity + '</span><button type="button" data-vsl-cart-inc="' + idx + '" aria-label="Increase quantity of ' + esc(p.title) + '"' + (inCartQty(p.id) >= p.stock ? ' disabled' : '') + '>+</button></div><button type="button" class="vsl-remove-link" data-vsl-cart-rm="' + idx + '" aria-label="Remove ' + esc(p.title) + ' from cart">Remove</button></div></div>';
        }).join('');
      }

      var couponChips = storeData.coupons.filter(function(c){ return c.active; }).slice(0, 3).map(function(c){
        return '<button type="button" class="vsl-coupon-chip" data-vsl-apply-chip="' + esc(c.code) + '">' + esc(c.code) + '</button>';
      }).join('');

      cartFoot.innerHTML =
        '<div><label for="vsl-drawer-coupon" style="display:block;font-size:.76rem;font-weight:600;margin-bottom:4px">Promo Code</label><div class="vsl-coupon-row"><input id="vsl-drawer-coupon" type="text" value="' + esc(couponCode) + '" placeholder="VERSELIO15" data-vsl-coupon-input="true" /><button type="button" class="vsl-btn-secondary" data-vsl-coupon-apply="true">Apply</button></div>' +
        (couponChips ? '<div class="vsl-coupon-chips"><span class="meta" style="align-self:center">Try:</span>' + couponChips + '</div>' : '') +
        (s.couponError ? '<div class="vsl-field-err" style="margin-top:4px">' + esc(s.couponError) + '</div>' : '') +
        (s.applied ? '<div style="font-size:.76rem;color:#059669;margin-top:4px;font-weight:600">Applied ' + esc(s.applied.code) + ' (−' + esc(fmtMoney(s.discount)) + ')</div>' : '') +
        '</div>' +
        '<div class="vsl-totals-row"><span>Subtotal</span><span>' + esc(fmtMoney(s.subtotal)) + '</span></div>' +
        '<div class="vsl-totals-row"><span>Shipping</span><span style="color:#059669">Free</span></div>' +
        (s.discount > 0 ? '<div class="vsl-totals-row" style="color:#059669"><span>Discount</span><span>−' + esc(fmtMoney(s.discount)) + '</span></div>' : '') +
        '<div class="vsl-totals-row grand"><span>Total</span><span>' + esc(fmtMoney(s.total)) + '</span></div>' +
        '<button type="button" class="vsl-add-btn" data-vsl-start-checkout="true"' + (!cart.length ? ' disabled' : '') + '>Proceed to Payment (' + esc(fmtMoney(s.total)) + ')</button>';

      cartBody.querySelectorAll('[data-vsl-cart-dec]').forEach(function(b){
        b.addEventListener('click', function(){
          var idx = Number(b.getAttribute('data-vsl-cart-dec'));
          if (cart[idx].quantity <= 1) cart.splice(idx, 1); else cart[idx].quantity -= 1;
          renderCartDrawer();
        });
      });
      cartBody.querySelectorAll('[data-vsl-cart-inc]').forEach(function(b){
        b.addEventListener('click', function(){
          var idx = Number(b.getAttribute('data-vsl-cart-inc'));
          var p = storeData.products.find(function(x){ return x.id === cart[idx].productId; });
          if (p && inCartQty(p.id) < p.stock) { cart[idx].quantity += 1; renderCartDrawer(); }
        });
      });
      cartBody.querySelectorAll('[data-vsl-cart-rm]').forEach(function(b){
        b.addEventListener('click', function(){
          cart.splice(Number(b.getAttribute('data-vsl-cart-rm')), 1);
          renderCartDrawer();
        });
      });
      var cInput = cartFoot.querySelector('[data-vsl-coupon-input]');
      var cBtn = cartFoot.querySelector('[data-vsl-coupon-apply]');
      if (cBtn && cInput) {
        cBtn.addEventListener('click', function(){ couponCode = cInput.value.trim().toUpperCase(); renderCartDrawer(); });
        cInput.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); couponCode = cInput.value.trim().toUpperCase(); renderCartDrawer(); } });
      }
      cartFoot.querySelectorAll('[data-vsl-apply-chip]').forEach(function(ch){
        ch.addEventListener('click', function(){ couponCode = ch.getAttribute('data-vsl-apply-chip') || ''; renderCartDrawer(); });
      });
      var startBtn = cartFoot.querySelector('[data-vsl-start-checkout]');
      if (startBtn) {
        startBtn.addEventListener('click', function(){
          if (!cart.length) return;
          if (cartBackdrop) cartBackdrop.classList.remove('open');
          checkoutStep = 'shipping';
          checkoutError = '';
          if (storeData.gateways.length && !storeData.gateways.some(function(g){ return g.id === selectedGateway; })) {
            selectedGateway = storeData.gateways[0].id;
          }
          if (checkoutBackdrop) checkoutBackdrop.classList.add('open');
          renderCheckoutModal();
        });
      }
    }

    function renderCheckoutModal(){
      if (!checkoutHost) return;
      var s = computeSummary();
      var summaryItems = (lastOrder && checkoutStep === 'confirmation' ? lastOrder.items : cart.map(function(c){
        var p = storeData.products.find(function(x){ return x.id === c.productId; });
        return p ? { title: p.title, size: c.size, option: c.option, quantity: c.quantity, unitPrice: p.price } : null;
      }).filter(Boolean));

      var summaryHtml = '<div class="vsl-summary-box"><strong style="font-size:.82rem;text-transform:uppercase;letter-spacing:.04em;opacity:.7">Order Summary</strong>' +
        summaryItems.map(function(it){
          return '<div style="display:flex;justify-content:space-between;gap:8px;font-size:.84rem;border-bottom:1px solid rgba(15,23,42,.06);padding-bottom:6px"><div><strong>' + esc(it.title) + '</strong><div class="meta">' + esc([it.size, it.option].filter(Boolean).join(' · ') || 'Standard') + ' × ' + it.quantity + '</div></div><span style="font-family:monospace">' + esc(fmtMoney(it.unitPrice * it.quantity)) + '</span></div>';
        }).join('') +
        '<div class="vsl-totals-row"><span>Subtotal</span><span>' + esc(fmtMoney(lastOrder && checkoutStep === 'confirmation' ? lastOrder.subtotal : s.subtotal)) + '</span></div>' +
        '<div class="vsl-totals-row"><span>Shipping</span><span style="color:#059669">Free</span></div>' +
        ((lastOrder && checkoutStep === 'confirmation' ? lastOrder.discount : s.discount) > 0 ? '<div class="vsl-totals-row" style="color:#059669"><span>Discount</span><span>−' + esc(fmtMoney(lastOrder && checkoutStep === 'confirmation' ? lastOrder.discount : s.discount)) + '</span></div>' : '') +
        '<div class="vsl-totals-row grand"><span>Total</span><span>' + esc(fmtMoney(lastOrder && checkoutStep === 'confirmation' ? lastOrder.total : s.total)) + '</span></div></div>';

      var mainHtml = '';
      if (checkoutStep === 'shipping') {
        mainHtml = '<form data-vsl-shipping-form="true" novalidate>' +
          '<h3 style="margin:0 0 12px">1. Customer & Billing Details</h3>' +
          '<div class="vsl-field-grid">' +
          '<div class="vsl-field"><label for="vsl-ship-name">Full Name *</label><input id="vsl-ship-name" name="customerName" value="' + esc(customer.customerName) + '" placeholder="Claire Laurent" required /></div>' +
          '<div class="vsl-field"><label for="vsl-ship-email">Receipt Email *</label><input id="vsl-ship-email" type="email" name="customerEmail" value="' + esc(customer.customerEmail) + '" placeholder="claire@studio.example" required /></div>' +
          '</div>' +
          '<div class="vsl-field-grid">' +
          '<div class="vsl-field"><label for="vsl-ship-phone">Phone (optional)</label><input id="vsl-ship-phone" name="customerPhone" value="' + esc(customer.customerPhone) + '" placeholder="+33 1 42 68 53 00" /></div>' +
          '<div class="vsl-field"><label for="vsl-ship-company">Company / Studio</label><input id="vsl-ship-company" name="customerCompany" value="' + esc(customer.customerCompany) + '" placeholder="Atelier Nord SAS" /></div>' +
          '</div>' +
          '<div class="vsl-field-grid">' +
          '<div class="vsl-field"><label for="vsl-ship-addr">Street Address *</label><input id="vsl-ship-addr" name="shippingAddress" value="' + esc(customer.shippingAddress) + '" placeholder="42 Rue de Rivoli" required /></div>' +
          '<div class="vsl-field"><label for="vsl-ship-vat">VAT / Tax ID (optional)</label><input id="vsl-ship-vat" name="customerVat" value="' + esc(customer.customerVat) + '" placeholder="FR12345678901" /></div>' +
          '</div>' +
          '<div class="vsl-field-grid">' +
          '<div class="vsl-field"><label for="vsl-ship-city">City *</label><input id="vsl-ship-city" name="city" value="' + esc(customer.city) + '" placeholder="Paris" required /></div>' +
          '<div class="vsl-field"><label for="vsl-ship-zip">Postal Code *</label><input id="vsl-ship-zip" name="postalCode" value="' + esc(customer.postalCode) + '" placeholder="75001" required /></div>' +
          '</div>' +
          '<div class="vsl-field"><label for="vsl-ship-country">Country *</label><input id="vsl-ship-country" name="country" value="' + esc(customer.country) + '" placeholder="France" required /></div>' +
          (checkoutError ? '<div class="vsl-field-err" style="margin:8px 0">' + esc(checkoutError) + '</div>' : '') +
          '<div class="vsl-modal-actions"><button type="button" class="vsl-btn-secondary" data-vsl-close-checkout="true">Back to Store</button><button type="submit" class="vsl-add-btn" style="flex:0 1 auto;padding:10px 20px">Continue to Payment →</button></div>' +
          '</form>';
      } else if (checkoutStep === 'payment') {
        var gwButtons = storeData.gateways.map(function(g){
          return '<button type="button" class="vsl-gw-card' + (selectedGateway === g.id ? ' active' : '') + '" data-vsl-select-gw="' + esc(g.id) + '"><strong>' + esc(g.label) + '</strong><small>' + esc(g.subtitle) + '</small></button>';
        }).join('');
        var gwPanel = '';
        if (selectedGateway === 'stripe') {
          gwPanel = '<div class="vsl-gw-panel"><div class="vsl-field"><label for="vsl-pay-holder">Name on Card *</label><input id="vsl-pay-holder" name="cardholderName" value="' + esc(payFields.cardholderName || customer.customerName) + '" placeholder="Claire Laurent" /></div><div class="vsl-field"><label for="vsl-pay-num">Card Number *</label><input id="vsl-pay-num" name="cardNumber" inputmode="numeric" value="' + esc(payFields.cardNumber) + '" placeholder="4242 4242 4242 4242" /></div><div class="vsl-field-grid"><div class="vsl-field"><label for="vsl-pay-exp">Expiry (MM/YY) *</label><input id="vsl-pay-exp" name="cardExpiry" inputmode="numeric" value="' + esc(payFields.cardExpiry) + '" placeholder="12/29" /></div><div class="vsl-field"><label for="vsl-pay-cvc">CVC *</label><input id="vsl-pay-cvc" name="cardCvc" type="password" inputmode="numeric" maxlength="4" value="' + esc(payFields.cardCvc) + '" placeholder="424" /></div></div></div>';
        } else if (selectedGateway === 'paypal') {
          gwPanel = '<div class="vsl-gw-panel"><div class="vsl-field"><label for="vsl-pay-pp">PayPal Account Email *</label><input id="vsl-pay-pp" name="paypalEmail" type="email" value="' + esc(payFields.paypalEmail || customer.customerEmail) + '" placeholder="buyer@paypal.example" /></div></div>';
        } else if (selectedGateway === 'sepaBank') {
          gwPanel = '<div class="vsl-gw-panel"><div class="vsl-field"><label for="vsl-pay-iban">SEPA IBAN *</label><input id="vsl-pay-iban" name="sepaIban" value="' + esc(payFields.sepaIban) + '" placeholder="DE89 3704 0044 0532 0130 00" /></div></div>';
        } else if (selectedGateway === 'shopify') {
          var shopDom = storeData.shopify && storeData.shopify.storeDomain ? storeData.shopify.storeDomain : '';
          gwPanel = '<div class="vsl-gw-panel"><p style="margin:0 0 6px;font-size:.86rem"><strong>Shopify Hosted Checkout</strong></p><p style="margin:0;font-size:.82rem;opacity:.85">' + (shopDom ? ('Redirects securely to <code>https://' + esc(shopDom) + '</code> with your cart items and discount code attached.') : 'Configure your Shopify store domain in Store settings to complete checkout.') + '</p></div>';
        } else {
          gwPanel = '<div class="vsl-gw-panel"><p style="margin:0;font-size:.84rem">Authorize <strong>' + esc(fmtMoney(s.total)) + '</strong> instantly for ' + esc(customer.customerEmail) + '.</p></div>';
        }
        mainHtml = '<form data-vsl-payment-form="true" novalidate>' +
          '<h3 style="margin:0 0 12px">2. Payment Method</h3>' +
          '<div class="vsl-gw-grid">' + gwButtons + '</div>' +
          gwPanel +
          (checkoutError ? '<div class="vsl-field-err" style="margin:8px 0">' + esc(checkoutError) + '</div>' : '') +
          '<p class="meta" style="margin:0 0 10px">Raw card numbers and CVCs are validated locally and never stored on the server.</p>' +
          '<div class="vsl-modal-actions"><button type="button" class="vsl-btn-secondary" data-vsl-back-shipping="true">← Edit Shipping</button><button type="submit" class="vsl-add-btn" style="flex:0 1 auto;padding:10px 20px;background:#059669"' + (submitting ? ' disabled' : '') + '>' + (submitting ? 'Authorizing...' : (selectedGateway === 'shopify' ? 'Continue with Shopify (' + esc(fmtMoney(s.total)) + ')' : 'Pay ' + esc(fmtMoney(s.total)) + ' Now')) + '</button></div>' +
          '</form>';
      } else if (checkoutStep === 'confirmation' && lastOrder) {
        var dlList = Array.isArray(lastOrder.digitalDownloads) ? lastOrder.digitalDownloads : [];
        var digitalHtml = dlList.length > 0
          ? '<div style="padding:12px;border-radius:10px;border:1px solid rgba(37,99,235,.32);background:rgba(37,99,235,.07);margin:12px 0"><strong style="display:block;font-size:.82rem;margin-bottom:8px;color:#1d4ed8">Instant Digital Downloads Ready</strong>' +
            dlList.map(function(dl){
              return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid rgba(37,99,235,.12)"><div><div style="font-size:.84rem;font-weight:600">' + esc(dl.title) + '</div><div class="meta">' + esc(dl.fileName || 'Digital file') + '</div></div><a href="' + esc(safeSiteUrl(dl.downloadUrl)) + '" download class="vsl-add-btn" style="flex:0 0 auto;padding:6px 12px;text-decoration:none;font-size:.76rem">Download Item</a></div>';
            }).join('') +
            '</div>'
          : '';
        var shopifyUrl = (lastOrder.shopifyCheckoutUrl && /^https:\\/\\//i.test(String(lastOrder.shopifyCheckoutUrl))) ? String(lastOrder.shopifyCheckoutUrl) : '';
        var shopifyHtml = shopifyUrl
          ? '<div style="padding:12px;border-radius:10px;border:1px solid rgba(16,185,129,.35);background:rgba(16,185,129,.08);margin:12px 0;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px"><div><strong style="display:block;font-size:.84rem;color:#047857">Shopify Hosted Checkout Ready</strong><div class="meta">Complete payment securely on Shopify.</div></div><a href="' + esc(shopifyUrl) + '" target="_blank" rel="noopener noreferrer" class="vsl-add-btn" style="flex:0 0 auto;padding:8px 14px;background:#059669;text-decoration:none;font-size:.8rem" data-vsl-shopify-checkout-link="true">Open Shopify Checkout ↗</a></div>'
          : '';
        mainHtml = '<div><div class="vsl-receipt-box"><h3 style="margin:0 0 6px;color:#059669">Payment Confirmed ✓</h3><p style="margin:0;font-size:.88rem">Order <strong>' + esc(lastOrder.id) + '</strong> (' + esc(lastOrder.invoiceNumber || ('INV-' + lastOrder.id)) + ') via <strong>' + esc(lastOrder.gateway) + '</strong>.</p></div>' +
          '<p style="font-size:.86rem;margin:0 0 6px"><strong>Payment Reference:</strong> <code>' + esc(lastOrder.paymentReference || lastOrder.id) + '</code></p>' +
          '<p style="font-size:.86rem;margin:0 0 6px"><strong>Customer:</strong> ' + esc(lastOrder.customerName) + ' (' + esc(lastOrder.customerEmail) + ')</p>' +
          (lastOrder.customerCompany ? '<p style="font-size:.86rem;margin:0 0 6px"><strong>Company:</strong> ' + esc(lastOrder.customerCompany) + (lastOrder.customerVat ? ' · VAT ' + esc(lastOrder.customerVat) : '') + '</p>' : '') +
          (lastOrder.shippingAddress ? '<p style="font-size:.86rem;margin:0 0 12px"><strong>Address:</strong> ' + esc(lastOrder.shippingAddress) + '</p>' : '') +
          shopifyHtml +
          digitalHtml +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">' +
          '<button type="button" class="vsl-add-btn" style="background:#0f172a" data-vsl-download-invoice="true">Download Invoice PDF</button>' +
          '<button type="button" class="vsl-btn-secondary" data-vsl-close-checkout="true">Continue Shopping</button>' +
          '</div></div>';
      }

      checkoutHost.innerHTML =
        '<div class="vsl-modal-head"><strong>Secure Store Checkout</strong><button type="button" class="vsl-icon-close" data-vsl-close-checkout="true" aria-label="Close checkout">×</button></div>' +
        '<div class="vsl-steps">' +
        '<span class="vsl-step ' + (checkoutStep === 'shipping' ? 'active' : 'done') + '">1. Details</span>' +
        '<span class="vsl-step ' + (checkoutStep === 'payment' ? 'active' : checkoutStep === 'confirmation' ? 'done' : '') + '">2. Payment</span>' +
        '<span class="vsl-step ' + (checkoutStep === 'confirmation' ? 'active' : '') + '">3. Invoice & Downloads</span>' +
        '</div>' +
        '<div class="vsl-modal-body"><div>' + mainHtml + '</div>' + summaryHtml + '</div>';

      checkoutHost.querySelectorAll('[data-vsl-close-checkout]').forEach(function(b){
        b.addEventListener('click', function(){
          if (checkoutBackdrop) checkoutBackdrop.classList.remove('open');
        });
      });

      var invBtn = checkoutHost.querySelector('[data-vsl-download-invoice]');
      if (invBtn && lastOrder) {
        invBtn.addEventListener('click', function(){
          vslDownloadInvoicePdf(lastOrder, vslSiteName);
        });
      }

      var shipForm = checkoutHost.querySelector('[data-vsl-shipping-form]');
      if (shipForm) {
        shipForm.addEventListener('submit', function(e){
          e.preventDefault();
          var fd = new FormData(shipForm);
          customer.customerName = String(fd.get('customerName') || '').trim();
          customer.customerEmail = String(fd.get('customerEmail') || '').trim();
          customer.customerPhone = String(fd.get('customerPhone') || '').trim();
          customer.customerCompany = String(fd.get('customerCompany') || '').trim();
          customer.customerVat = String(fd.get('customerVat') || '').trim();
          customer.shippingAddress = String(fd.get('shippingAddress') || '').trim();
          customer.city = String(fd.get('city') || '').trim();
          customer.postalCode = String(fd.get('postalCode') || '').trim();
          customer.country = String(fd.get('country') || '').trim();
          if (customer.customerName.length < 2) { checkoutError = 'Please enter your full name.'; renderCheckoutModal(); return; }
          if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(customer.customerEmail)) { checkoutError = 'Please enter a valid receipt email address.'; renderCheckoutModal(); return; }
          if (customer.shippingAddress.length < 4 || !customer.city || !customer.postalCode || !customer.country) { checkoutError = 'Please complete all billing & shipping address fields.'; renderCheckoutModal(); return; }
          checkoutError = '';
          checkoutStep = 'payment';
          renderCheckoutModal();
        });
      }

      checkoutHost.querySelectorAll('[data-vsl-select-gw]').forEach(function(b){
        b.addEventListener('click', function(){
          selectedGateway = b.getAttribute('data-vsl-select-gw') || 'stripe';
          checkoutError = '';
          renderCheckoutModal();
        });
      });

      var backBtn = checkoutHost.querySelector('[data-vsl-back-shipping]');
      if (backBtn) {
        backBtn.addEventListener('click', function(){ checkoutStep = 'shipping'; checkoutError = ''; renderCheckoutModal(); });
      }

      var cardNumInput = checkoutHost.querySelector('#vsl-pay-num');
      if (cardNumInput) {
        cardNumInput.addEventListener('input', function(){
          var d = cardNumInput.value.replace(/\\D/g, '').slice(0, 19);
          cardNumInput.value = d.replace(/(\\d{4})(?=\\d)/g, '$1 ');
        });
      }
      var expInput = checkoutHost.querySelector('#vsl-pay-exp');
      if (expInput) {
        expInput.addEventListener('input', function(){
          var d = expInput.value.replace(/\\D/g, '').slice(0, 4);
          expInput.value = d.length <= 2 ? d : d.slice(0, 2) + '/' + d.slice(2);
        });
      }

      var payForm = checkoutHost.querySelector('[data-vsl-payment-form]');
      if (payForm) {
        payForm.addEventListener('submit', function(e){
          e.preventDefault();
          var fd = new FormData(payForm);
          payFields.cardholderName = String(fd.get('cardholderName') || '').trim();
          payFields.cardNumber = String(fd.get('cardNumber') || '').trim();
          payFields.cardExpiry = String(fd.get('cardExpiry') || '').trim();
          payFields.cardCvc = String(fd.get('cardCvc') || '').trim();
          payFields.paypalEmail = String(fd.get('paypalEmail') || '').trim();
          payFields.sepaIban = String(fd.get('sepaIban') || '').trim().toUpperCase();

          var methodDetail = selectedGateway;
          if (selectedGateway === 'stripe') {
            if (!payFields.cardholderName) { checkoutError = 'Cardholder name is required.'; renderCheckoutModal(); return; }
            if (!luhnOk(payFields.cardNumber)) { checkoutError = 'Enter a valid card number.'; renderCheckoutModal(); return; }
            if (!expiryOk(payFields.cardExpiry)) { checkoutError = 'Enter a valid future expiry (MM/YY).'; renderCheckoutModal(); return; }
            if (!/^\\d{3,4}$/.test(payFields.cardCvc)) { checkoutError = 'Enter a 3 or 4 digit CVC.'; renderCheckoutModal(); return; }
            var digits = payFields.cardNumber.replace(/\\D/g, '');
            methodDetail = (digits[0] === '4' ? 'Visa' : 'Card') + ' •••• ' + digits.slice(-4);
          } else if (selectedGateway === 'paypal') {
            if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(payFields.paypalEmail)) { checkoutError = 'Enter a valid PayPal email.'; renderCheckoutModal(); return; }
            methodDetail = 'PayPal (' + payFields.paypalEmail + ')';
          } else if (selectedGateway === 'sepaBank') {
            var iban = payFields.sepaIban.replace(/\\s+/g, '');
            if (!/^[A-Z]{2}\\d{2}[A-Z0-9]{10,28}$/.test(iban)) { checkoutError = 'Enter a valid IBAN.'; renderCheckoutModal(); return; }
            methodDetail = 'SEPA ' + iban.slice(0, 4) + ' •••• ' + iban.slice(-4);
          } else {
            var gwObj = storeData.gateways.find(function(g){ return g.id === selectedGateway; });
            methodDetail = gwObj ? gwObj.label : selectedGateway;
          }

          submitting = true;
          checkoutError = '';
          renderCheckoutModal();

          var addr = [customer.shippingAddress, customer.city, customer.postalCode, customer.country].filter(Boolean).join(', ');
          var payload = {
            items: cart.map(function(c){ return { productId: c.productId, size: c.size, option: c.option, quantity: c.quantity }; }),
            couponCode: s.applied ? s.applied.code : '',
            customerName: customer.customerName,
            customerEmail: customer.customerEmail,
            customerPhone: customer.customerPhone,
            customerCompany: customer.customerCompany,
            customerVat: customer.customerVat,
            shippingAddress: addr,
            billingAddress: addr,
            gatewayId: selectedGateway,
            paymentMethodDetail: methodDetail,
            source: 'public-store'
          };

          function finishOrder(ord){
            lastOrder = ord;
            cart.forEach(function(item){
              var pr = storeData.products.find(function(x){ return x.id === item.productId; });
              if (pr) pr.stock = Math.max(0, pr.stock - item.quantity);
            });
            cart = [];
            couponCode = '';
            submitting = false;
            checkoutStep = 'confirmation';
            renderCartDrawer();
            renderCheckoutModal();
          }

          fetch('/api/store/checkout-token', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: '{}'
          }).then(function(tr){
            return tr.ok ? tr.json() : null;
          }).catch(function(){ return null; }).then(function(tok){
            var securedPayload = Object.assign({}, payload, tok && tok.txToken ? { txToken: tok.txToken, idempotencyKey: tok.idempotencyKey } : {});
            return fetch('/api/store/checkout', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify(securedPayload)
            });
          }).then(function(r){
            return r.json().then(function(d){ return { ok: r.ok, status: r.status, data: d }; });
          }).then(function(res){
            if (res.ok && res.data && res.data.order) {
              finishOrder(res.data.order);
            } else if (res.status >= 400 && res.status < 500 && res.data && res.data.error) {
              submitting = false;
              checkoutError = res.data.error;
              renderCheckoutModal();
            } else {
              throw new Error('offline');
            }
          }).catch(function(){
            // Graceful offline static export fallback when hosted without Node server
            var gwObj = storeData.gateways.find(function(g){ return g.id === selectedGateway; });
            var ordId = 'VSL-' + Date.now().toString(36).toUpperCase().slice(-5);
            var offlineDownloads = [];
            var mappedItems = cart.map(function(c){
              var p = storeData.products.find(function(x){ return x.id === c.productId; });
              if (p && p.isDigital && p.digitalFileUrl) {
                offlineDownloads.push({
                  productId: p.id,
                  title: p.title,
                  fileName: p.digitalFileName || (p.slug + '-download'),
                  downloadUrl: p.digitalFileUrl
                });
              }
              return { productId: c.productId, title: p ? p.title : c.productId, size: c.size, option: c.option, quantity: c.quantity, unitPrice: p ? p.price : 0, isDigital: Boolean(p && p.isDigital) };
            });
            var offlineShopifyUrl = '';
            if (selectedGateway === 'shopify' && storeData.shopify && storeData.shopify.storeDomain) {
              var segs = [];
              cart.forEach(function(c){
                var p = storeData.products.find(function(x){ return x.id === c.productId; });
                var vid = (p && p.shopifyVariantId) || storeData.shopify.defaultVariantId || '';
                if (/^\\d{4,24}$/.test(String(vid))) {
                  segs.push(String(vid) + ':' + Math.max(1, Math.min(99, Number(c.quantity) || 1)));
                }
              });
              var q = [];
              if (s.applied && s.applied.code) q.push('discount=' + encodeURIComponent(s.applied.code));
              if (customer.customerEmail) q.push('checkout[email]=' + encodeURIComponent(customer.customerEmail));
              q.push('note=' + encodeURIComponent((storeData.shopify.notePrefix || 'Verselio Store') + ' ' + ordId));
              offlineShopifyUrl = 'https://' + storeData.shopify.storeDomain + (segs.length ? ('/cart/' + segs.join(',')) : '/cart') + (q.length ? ('?' + q.join('&')) : '');
            }
            finishOrder({
              id: ordId,
              invoiceNumber: 'INV-' + new Date().getFullYear() + '-' + ordId.slice(-5),
              paymentReference: 'PAY-' + selectedGateway.slice(0, 3).toUpperCase() + '-' + Math.floor(100000 + Math.random() * 899999),
              createdAt: new Date().toISOString(),
              status: 'paid',
              currency: 'USD',
              customerName: customer.customerName,
              customerEmail: customer.customerEmail,
              customerPhone: customer.customerPhone,
              customerCompany: customer.customerCompany,
              customerVat: customer.customerVat,
              shippingAddress: addr,
              gateway: gwObj ? gwObj.label : selectedGateway,
              shopifyCheckoutUrl: offlineShopifyUrl || undefined,
              subtotal: s.subtotal,
              discount: s.discount,
              total: s.total,
              items: mappedItems,
              digitalDownloads: offlineDownloads
            });
          });
        });
      }
    }

    function wireProductCards(){
      document.querySelectorAll('[data-vsl-product-card]').forEach(function(card){
        var pid = card.getAttribute('data-product-id');
        var qtyEl = card.querySelector('[data-vsl-card-qty]');
        var getQty = function(){ return Math.max(1, Number(qtyEl ? qtyEl.textContent : 1) || 1); };
        var setQty = function(v){ if (qtyEl) qtyEl.textContent = String(Math.max(1, v)); };

        card.querySelectorAll('[data-vsl-size-btn]').forEach(function(btn){
          btn.addEventListener('click', function(){
            card.querySelectorAll('[data-vsl-size-btn]').forEach(function(b){ b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');
            card.setAttribute('data-selected-size', btn.getAttribute('data-vsl-size-btn') || '');
          });
        });

        card.querySelectorAll('[data-vsl-option-btn]').forEach(function(btn){
          btn.addEventListener('click', function(){
            card.querySelectorAll('[data-vsl-option-btn]').forEach(function(b){ b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');
            card.setAttribute('data-selected-option', btn.getAttribute('data-vsl-option-btn') || '');
          });
        });

        var decBtn = card.querySelector('[data-vsl-card-qty-dec]');
        var incBtn = card.querySelector('[data-vsl-card-qty-inc]');
        if (decBtn) decBtn.addEventListener('click', function(){ setQty(getQty() - 1); });
        if (incBtn) incBtn.addEventListener('click', function(){
          var prod = storeData.products.find(function(p){ return p.id === pid; });
          var max = prod ? Math.max(1, prod.stock - inCartQty(prod.id)) : 10;
          setQty(Math.min(max, getQty() + 1));
        });

        var addBtn = card.querySelector('[data-vsl-add-to-cart]');
        if (addBtn) {
          addBtn.addEventListener('click', function(){
            var prod = storeData.products.find(function(p){ return p.id === pid; });
            if (!prod || prod.stock <= 0) return;
            var avail = Math.max(0, prod.stock - inCartQty(prod.id));
            if (avail <= 0) return;
            var size = card.getAttribute('data-selected-size') || (prod.sizes && prod.sizes[0]) || '';
            var opt = card.getAttribute('data-selected-option') || (prod.options && prod.options[0]) || '';
            var qty = Math.min(avail, getQty());
            var existing = cart.find(function(c){ return c.productId === prod.id && c.size === size && c.option === opt; });
            if (existing) existing.quantity += qty;
            else cart.push({ productId: prod.id, size: size, option: opt, quantity: qty });
            setQty(1);
            addBtn.classList.add('added');
            addBtn.textContent = 'Added to Cart ✓';
            setTimeout(function(){ addBtn.classList.remove('added'); syncProductCardStock(); }, 1200);
            renderCartDrawer();
          });
        }
      });

      document.querySelectorAll('[data-vsl-open-cart]').forEach(function(btn){
        btn.addEventListener('click', function(){
          renderCartDrawer();
          if (cartBackdrop) cartBackdrop.classList.add('open');
        });
      });
      document.querySelectorAll('[data-vsl-close-cart]').forEach(function(btn){
        btn.addEventListener('click', function(){
          if (cartBackdrop) cartBackdrop.classList.remove('open');
        });
      });
      if (cartBackdrop) {
        cartBackdrop.addEventListener('click', function(e){
          if (e.target === cartBackdrop) cartBackdrop.classList.remove('open');
        });
      }
    }

    var bootstrapStoreEl = document.getElementById('vsl-store-bootstrap');
    if (bootstrapStoreEl && bootstrapStoreEl.textContent) {
      try {
        var parsedStore = JSON.parse(bootstrapStoreEl.textContent);
        if (parsedStore && Array.isArray(parsedStore.products)) {
          storeData = parsedStore;
        }
      } catch (_e) {}
    }

    wireProductCards();
    renderCartDrawer();

    fetch(depth + 'store-data.json', { credentials: 'same-origin', cache: 'no-store' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(data){
        if (data && Array.isArray(data.products)) {
          storeData = data;
          renderCartDrawer();
        }
      })
      .catch(function(){});
  }` : ''}

  ${manifest.hasPopupPlugin ? `
  // 10. Magnific-Popup inspired multi-popup controller (timers, animations, Esc/click dismiss, redirect)
  var mfpPopups = Array.prototype.slice.call(document.querySelectorAll('[data-vsl-mfp-popup]'));
  var mfpBg = document.querySelector('[data-vsl-mfp-bg]');
  if (mfpPopups.length > 0) {
    var openCount = mfpPopups.length;
    function dismissMfpPopup(wrap){
      if (!wrap || wrap.getAttribute('data-mfp-closed') === 'true') return;
      wrap.setAttribute('data-mfp-closed', 'true');
      wrap.classList.remove('mfp-ready');
      wrap.classList.add('mfp-removing');
      openCount = Math.max(0, openCount - 1);
      if (openCount === 0 && mfpBg) {
        mfpBg.classList.remove('mfp-ready');
        mfpBg.classList.add('mfp-removing');
      }
      setTimeout(function(){
        wrap.style.display = 'none';
        var stack = wrap.parentElement;
        if (stack && stack.classList.contains('vsl-mfp-stack')) {
          var remaining = stack.querySelectorAll('[data-vsl-mfp-popup]:not([data-mfp-closed="true"])').length;
          if (remaining === 0) stack.style.display = 'none';
        }
        if (openCount === 0 && mfpBg) mfpBg.style.display = 'none';
      }, reduce ? 0 : 280);
    }

    requestAnimationFrame(function(){
      if (mfpBg) mfpBg.classList.add('mfp-ready');
      mfpPopups.forEach(function(wrap){
        wrap.classList.add('mfp-ready');
        var behavior = wrap.getAttribute('data-mfp-behavior');
        var durSec = Number(wrap.getAttribute('data-mfp-duration')) || 0;
        if (behavior === 'auto-duration' && durSec > 0) {
          setTimeout(function(){ dismissMfpPopup(wrap); }, durSec * 1000);
        }
      });
    });

    mfpPopups.forEach(function(wrap){
      wrap.querySelectorAll('[data-mfp-close],[data-mfp-dismiss]').forEach(function(btn){
        btn.addEventListener('click', function(){ dismissMfpPopup(wrap); });
      });
    });

    if (mfpBg) {
      mfpBg.addEventListener('click', function(){
        mfpPopups.forEach(function(wrap){ dismissMfpPopup(wrap); });
      });
    }

    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape' && openCount > 0) {
        mfpPopups.forEach(function(wrap){ dismissMfpPopup(wrap); });
      }
    });
  }` : ''}

  ${manifest.hasTopToPagePlugin ? `
  // 11. "Top to the Page" plugin (coalesced into shared rAF scroll loop; click scrolls to top)
  var topPageBtn = document.querySelector('[data-vsl-top-page]');
  if (topPageBtn) {
    var bottomThreshold = Math.max(40, Number(topPageBtn.getAttribute('data-threshold')) || 220);
    var lastTopVisible = false;
    scrollJobs.push(function(scrollY, docHeight, winHeight){
      var atBottom = scrollY > 60 && (scrollY + winHeight >= docHeight - bottomThreshold);
      if (atBottom !== lastTopVisible) {
        lastTopVisible = atBottom;
        topPageBtn.classList.toggle('vsl-top-visible', atBottom);
      }
    });
    topPageBtn.addEventListener('click', function(){
      try {
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      } catch (_e) {
        window.scrollTo(0, 0);
      }
    });
  }` : ''}

  if (scrollJobs.length) runScrollJobs();

  ${manifest.hasTickerPlugin ? `
  // 12. "Ticker" scrolling news banner (calibration, off-screen GPU pause, Auto-Hide & Dismiss)
  var tickerBars = document.querySelectorAll('[data-vsl-ticker]');
  if (tickerBars.length) {
    var tickerIo = ('IntersectionObserver' in window) ? new IntersectionObserver(function(entries){
      each(entries, function(entry){
        entry.target.classList.toggle('vsl-ticker-paused', !entry.isIntersecting);
      });
    }, { threshold: 0.01 }) : null;

    each(tickerBars, function(bar){
      var speed = Math.max(15, Number(bar.getAttribute('data-speed')) || 70);
      var track = bar.querySelector('.vsl-ticker-track');
      if (!track) return;
      function syncTickerDuration(){
        var halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          var durSec = Math.max(4, halfWidth / speed);
          track.style.setProperty('--vsl-ticker-dur', durSec.toFixed(2) + 's');
        }
      }
      syncTickerDuration();
      resizeJobs.push(syncTickerDuration);
      if (tickerIo) tickerIo.observe(bar);

      function hideTicker(){
        bar.classList.add('vsl-ticker-hidden', 'vsl-ticker-paused');
        bar.setAttribute('aria-hidden', 'true');
      }
      var closeBtn = bar.querySelector('[data-vsl-ticker-close]');
      if (closeBtn) closeBtn.addEventListener('click', hideTicker);

      var autoHideSec = Number(bar.getAttribute('data-autohide-sec')) || 0;
      if (autoHideSec > 0) {
        setTimeout(hideTicker, autoHideSec * 1000);
      }
      if (bar.getAttribute('data-autohide-scroll') === 'true') {
        var lastY = window.pageYOffset || 0;
        scrollJobs.push(function(scrollY){
          if (bar.getAttribute('aria-hidden') === 'true') return;
          if (scrollY > 120 && scrollY > lastY) bar.classList.add('vsl-ticker-hidden');
          else if (scrollY < lastY - 12 || scrollY <= 40) bar.classList.remove('vsl-ticker-hidden');
          lastY = scrollY;
        });
      }
    });
  }` : ''}

  // 13. 3D Flip-Flop Post Cards click/button toggle
  each(document.querySelectorAll('[data-vsl-flip-toggle]'), function(btn){
    btn.addEventListener('click', function(ev){
      ev.preventDefault();
      ev.stopPropagation();
      var card = btn.closest ? btn.closest('.vsl-flip-card') : null;
      if (card) card.classList.toggle('vsl-flipped');
    });
  });
  each(document.querySelectorAll('.vsl-flip-card[data-flip-trigger="click"]'), function(card){
    card.addEventListener('click', function(ev){
      if (ev.target && ev.target.closest && ev.target.closest('a,button')) return;
      card.classList.toggle('vsl-flipped');
    });
  });

  ${manifest.hasCharts ? `
  // 14. Delegated GPU-Composited Chart Tooltips (Sankey, Chord, World Map — 3 listeners total)
  var chartTipEl = null;
  var chartTipActiveEl = null;
  var tipRafPending = false;
  var tipClientX = 0;
  var tipClientY = 0;
  function getChartTipEl(){
    if (!chartTipEl) {
      chartTipEl = document.createElement('div');
      chartTipEl.className = 'vsl-chart-tooltip';
      chartTipEl.setAttribute('role', 'tooltip');
      document.body.appendChild(chartTipEl);
    }
    return chartTipEl;
  }
  function paintChartTip(){
    tipRafPending = false;
    if (!chartTipEl || !chartTipActiveEl) return;
    var tx = Math.max(8, Math.min((window.innerWidth || 1024) - 290, tipClientX + 14));
    var ty = Math.max(8, tipClientY - 38);
    chartTipEl.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
  }
  function findTipTarget(node){
    var cur = node;
    while (cur && cur !== document) {
      if (cur.getAttribute && cur.getAttribute('data-vsl-tip')) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  var chartTipDelegated = false;
  function wireChartTooltips(){
    if (chartTipDelegated) return;
    if (!document.querySelector('[data-vsl-tip]')) return;
    chartTipDelegated = true;
    document.addEventListener('mouseover', function(ev){
      var target = findTipTarget(ev.target);
      if (!target) return;
      var tip = target.getAttribute('data-vsl-tip');
      if (!tip) return;
      chartTipActiveEl = target;
      var box = getChartTipEl();
      box.textContent = tip;
      tipClientX = ev.clientX || 0;
      tipClientY = ev.clientY || 0;
      paintChartTip();
      box.classList.add('visible');
    }, { passive: true });
    document.addEventListener('mousemove', function(ev){
      if (!chartTipActiveEl) return;
      tipClientX = ev.clientX || 0;
      tipClientY = ev.clientY || 0;
      if (!tipRafPending) {
        tipRafPending = true;
        raf(paintChartTip);
      }
    }, { passive: true });
    document.addEventListener('mouseout', function(ev){
      if (!chartTipActiveEl) return;
      var related = findTipTarget(ev.relatedTarget);
      if (related === chartTipActiveEl) return;
      chartTipActiveEl = null;
      if (chartTipEl) chartTipEl.classList.remove('visible');
    }, { passive: true });
  }
  wireChartTooltips();` : ''}

  ${manifest.hasVisualTimeline ? `
  // 15. Visual Timeline Horizontal Rail Controls (with legacy Safari scrollLeft fallback)
  function wireVisualTimelines(root){
    var scope = root || document;
    each(scope.querySelectorAll('[data-vsl-visual-timeline]'), function(sec){
      if (sec.getAttribute('data-vsl-vtl-bound') === '1') return;
      sec.setAttribute('data-vsl-vtl-bound', '1');
      var track = sec.querySelector('[data-vsl-vtl-track]');
      var prevBtn = sec.querySelector('[data-vsl-vtl-prev]');
      var nextBtn = sec.querySelector('[data-vsl-vtl-next]');
      function shiftTrack(dx){
        if (!track) return;
        try {
          if (track.scrollBy) track.scrollBy({ left: dx, behavior: reduce ? 'auto' : 'smooth' });
          else track.scrollLeft += dx;
        } catch (_e) {
          track.scrollLeft += dx;
        }
      }
      if (track && prevBtn) prevBtn.addEventListener('click', function(){ shiftTrack(-330); });
      if (track && nextBtn) nextBtn.addEventListener('click', function(){ shiftTrack(330); });
    });
  }
  wireVisualTimelines(document);` : ''}

  ${manifest.hasCaptcha ? `
  // 16. Optional Entry CAPTCHA Gate (Math, SVG Visual Code, Interactive Slider — zero cookies, strict CSP)
  function captchaRand(max){
    var bound = Math.max(1, max);
    if (window.crypto && window.crypto.getRandomValues) {
      var u = new Uint32Array(1);
      window.crypto.getRandomValues(u);
      return u[0] % bound;
    }
    return Math.floor(Math.random() * bound);
  }
  function decodeBase64Utf8(b64){
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(bytes);
    return decodeURIComponent(escape(bin));
  }
  function buildVisualCodeSvgDoc(code, difficulty){
    var W = 220, H = 64;
    var noise = difficulty === 'easy' ? 3 : difficulty === 'hard' ? 8 : 5;
    var cols = ['#1e3a8a','#0f766e','#7c2d12','#4c1d95','#be123c','#0f172a'];
    var parts = ['<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="8" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1"/>'];
    for (var i = 0; i < noise; i++) {
      parts.push('<line x1="' + captchaRand(W) + '" y1="' + captchaRand(H) + '" x2="' + captchaRand(W) + '" y2="' + captchaRand(H) + '" stroke="' + cols[captchaRand(cols.length)] + '" stroke-opacity="0.22" stroke-width="' + (1 + captchaRand(2)) + '"/>');
    }
    var step = (W - 36) / code.length;
    for (var j = 0; j < code.length; j++) {
      var x = Math.round(22 + j * step + captchaRand(5));
      var y = Math.round(38 + (captchaRand(13) - 6));
      var rot = captchaRand(34) - 17;
      parts.push('<text x="' + x + '" y="' + y + '" font-family="ui-monospace,monospace" font-size="25" font-weight="800" fill="' + cols[captchaRand(cols.length)] + '" transform="rotate(' + rot + ' ' + x + ' ' + y + ')">' + code[j] + '</text>');
    }
    var svgStr = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Verification code">' + parts.join('') + '</svg>';
    var parsed = new DOMParser().parseFromString(svgStr, 'image/svg+xml');
    return parsed.documentElement;
  }

  document.querySelectorAll('[data-vsl-captcha-gate]').forEach(function(gate){
    var cid = gate.getAttribute('data-captcha-id') || '';
    var mode = gate.getAttribute('data-captcha-mode') || 'math';
    var diff = gate.getAttribute('data-captcha-difficulty') || 'medium';
    var remember = gate.getAttribute('data-captcha-remember') === 'true';
    var target = null;
    each(document.querySelectorAll('[data-vsl-captcha-target]'), function(node){
      if (!target && node.getAttribute('data-vsl-captcha-target') === cid) target = node;
    });
    var payloadEl = gate.querySelector('.vsl-captcha-payload');
    var form = gate.querySelector('[data-vsl-captcha-form]');
    var promptEl = gate.querySelector('[data-vsl-captcha-prompt]');
    var inputEl = gate.querySelector('[data-vsl-captcha-input]');
    var hpEl = gate.querySelector('[data-vsl-captcha-hp]');
    var refreshBtn = gate.querySelector('[data-vsl-captcha-refresh]');
    var statusEl = gate.querySelector('[data-vsl-captcha-status]');
    if (!target || !payloadEl) return;

    function sanitizeDecodedNodeTree(root){
      var blocked = root.querySelectorAll('script,iframe,object,embed,applet,meta,base,link,form,template');
      each(blocked, function(el){ if (el.parentNode) el.parentNode.removeChild(el); });
      each(root.querySelectorAll('*'), function(el){
        if (!el.attributes) return;
        var toRemove = [];
        for (var i = 0; i < el.attributes.length; i++) {
          var attr = el.attributes[i];
          var name = attr.name.toLowerCase();
          var val = String(attr.value || '').trim();
          if (name.indexOf('on') === 0 || name === 'srcdoc' || name === 'formaction') {
            toRemove.push(attr.name);
          } else if ((name === 'href' || name === 'src' || name === 'xlink:href' || name === 'poster') && /^(?:javascript|vbscript|data:text\/html)/i.test(val.replace(/[\u0000-\u0020]+/g, ''))) {
            toRemove.push(attr.name);
          }
        }
        for (var j = 0; j < toRemove.length; j++) el.removeAttribute(toRemove[j]);
      });
    }

    function unlockGate(){
      try {
        var parsed = JSON.parse(payloadEl.textContent || '{}');
        var html = parsed && parsed.htmlB64 ? decodeBase64Utf8(parsed.htmlB64) : '';
        var parsedDoc = new DOMParser().parseFromString(html, 'text/html');
        sanitizeDecodedNodeTree(parsedDoc.body);
        var frag = document.createDocumentFragment();
        while (parsedDoc.body.firstChild) frag.appendChild(parsedDoc.body.firstChild);
        target.replaceChildren(frag);
        target.hidden = false;
        gate.hidden = true;
        if (remember) {
          try { sessionStorage.setItem('vsl-captcha-ok:' + cid, '1'); } catch (_e) {}
        }
        wireChartTooltips(target);
        wireVisualTimelines(target);
      } catch (_err) {
        if (statusEl) {
          statusEl.textContent = 'Unable to decode protected content.';
          statusEl.className = 'vsl-captcha-status is-error';
        }
      }
    }

    if (remember) {
      try {
        if (sessionStorage.getItem('vsl-captcha-ok:' + cid) === '1') {
          unlockGate();
          return;
        }
      } catch (_e) {}
    }

    var expectedAnswer = '';
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    function rollChallenge(){
      if (statusEl) {
        statusEl.textContent = '';
        statusEl.className = 'vsl-captcha-status';
      }
      if (inputEl) inputEl.value = '';
      if (mode === 'math' && promptEl) {
        if (diff === 'easy') {
          var a = 2 + captchaRand(8), b = 1 + captchaRand(8);
          expectedAnswer = String(a + b);
          promptEl.textContent = a + ' + ' + b + ' = ?';
        } else if (diff === 'hard') {
          var ha = 3 + captchaRand(7), hb = 3 + captchaRand(7), hc = 1 + captchaRand(9);
          expectedAnswer = String(ha * hb + hc);
          promptEl.textContent = '(' + ha + ' × ' + hb + ') + ' + hc + ' = ?';
        } else {
          var ma = 6 + captchaRand(14), mb = 2 + captchaRand(11);
          if (captchaRand(2) === 1 && ma > mb) {
            expectedAnswer = String(ma - mb);
            promptEl.textContent = ma + ' − ' + mb + ' = ?';
          } else {
            expectedAnswer = String(ma + mb);
            promptEl.textContent = ma + ' + ' + mb + ' = ?';
          }
        }
      } else if (mode === 'visual-code' && promptEl) {
        var len = diff === 'easy' ? 4 : diff === 'hard' ? 7 : 5;
        var code = '';
        for (var i = 0; i < len; i++) code += alphabet[captchaRand(alphabet.length)];
        expectedAnswer = code;
        promptEl.replaceChildren(document.importNode(buildVisualCodeSvgDoc(code, diff), true));
      }
    }

    if (mode === 'slider') {
      var track = gate.querySelector('[data-vsl-captcha-slider-track]');
      var fill = gate.querySelector('[data-vsl-captcha-slider-fill]');
      var thumb = gate.querySelector('[data-vsl-captcha-slider-thumb]');
      var hint = gate.querySelector('[data-vsl-captcha-slider-hint]');
      if (track && thumb) {
        var pct = 0;
        var dragging = false;
        function applySlider(nextPct){
          pct = Math.max(0, Math.min(100, nextPct));
          var maxPx = Math.max(1, track.clientWidth - thumb.offsetWidth - 6);
          var leftPx = 3 + (maxPx * pct) / 100;
          thumb.style.left = leftPx + 'px';
          if (fill) fill.style.width = (leftPx + thumb.offsetWidth / 2) + 'px';
          thumb.setAttribute('aria-valuenow', String(Math.round(pct)));
          if (pct >= 92) {
            if (hpEl && hpEl.value) return;
            dragging = false;
            if (hint) hint.textContent = 'Verified ✓';
            if (statusEl) {
              statusEl.textContent = 'Verified! Unlocking content…';
              statusEl.className = 'vsl-captcha-status is-ok';
            }
            setTimeout(unlockGate, 180);
          }
        }
        function pctFromClientX(clientX){
          var rect = track.getBoundingClientRect();
          var maxPx = Math.max(1, rect.width - thumb.offsetWidth - 6);
          return ((clientX - rect.left - thumb.offsetWidth / 2) / maxPx) * 100;
        }
        thumb.addEventListener('pointerdown', function(ev){
          dragging = true;
          if (thumb.setPointerCapture) {
            try { thumb.setPointerCapture(ev.pointerId); } catch (_e) {}
          }
        });
        window.addEventListener('pointermove', function(ev){
          if (!dragging) return;
          applySlider(pctFromClientX(ev.clientX));
        });
        window.addEventListener('pointerup', function(){
          if (!dragging) return;
          dragging = false;
          if (pct < 92) applySlider(0);
        });
        thumb.addEventListener('keydown', function(ev){
          if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') {
            ev.preventDefault();
            applySlider(pct + 20);
          } else if (ev.key === 'End' || ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            applySlider(100);
          } else if (ev.key === 'ArrowLeft' || ev.key === 'Home') {
            ev.preventDefault();
            applySlider(0);
          }
        });
      }
    } else {
      rollChallenge();
      if (refreshBtn) refreshBtn.addEventListener('click', rollChallenge);
      if (form) {
        form.addEventListener('submit', function(ev){
          ev.preventDefault();
          if (hpEl && hpEl.value) {
            if (statusEl) {
              statusEl.textContent = 'Verification rejected.';
              statusEl.className = 'vsl-captcha-status is-error';
            }
            return;
          }
          var val = inputEl ? String(inputEl.value || '').trim().toUpperCase() : '';
          if (!val || val !== expectedAnswer.toUpperCase()) {
            if (statusEl) {
              statusEl.textContent = 'Incorrect answer — please try the new challenge.';
              statusEl.className = 'vsl-captcha-status is-error';
            }
            rollChallenge();
            if (inputEl) inputEl.focus();
            return;
          }
          if (statusEl) {
            statusEl.textContent = 'Verified! Unlocking content…';
            statusEl.className = 'vsl-captcha-status is-ok';
          }
          unlockGate();
        });
      }
    }
  });` : ''}

  ${manifest.hasMusicPlayer ? `
  // Reactive & Resizable Music Player Hydration (zero external deps, strict CSP safe)
  var allMpAudios = [];
  function mpFmt(sec){
    if (!isFinite(sec) || sec < 0) return '0:00';
    var t = Math.floor(sec), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return h > 0 ? h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') : m + ':' + String(s).padStart(2, '0');
  }
  document.querySelectorAll('[data-vsl-music-player="true"]').forEach(function(shell){
    var cfgScript = shell.querySelector('.vsl-mp-config');
    var audio = shell.querySelector('[data-mp-audio="true"]');
    if (!cfgScript || !audio) return;
    var mpCfg = null;
    try { mpCfg = JSON.parse(cfgScript.textContent || '{}'); } catch (_e) { return; }
    allMpAudios.push(audio);

    var tracks = Array.isArray(mpCfg.tracks) ? mpCfg.tracks : [];
    var radio = mpCfg.radio || { enabled: false };
    var mode = mpCfg.mode === 'single' ? 'single' : 'playlist';
    var isRadio = Boolean(radio.enabled && tracks.length === 0);
    var curIdx = 0;
    var shuffle = Boolean(mpCfg.defaultShuffle);
    var loopMode = mpCfg.defaultLoopMode || 'playlist';
    var volume = typeof mpCfg.defaultVolume === 'number' ? mpCfg.defaultVolume : 0.85;
    var muted = false;
    var favMap = {};
    var activeTab = mpCfg.showTrackListByDefault && mode === 'playlist' ? 'tracks' : 'player';

    var elTitle = shell.querySelector('[data-mp-title]');
    var elArtist = shell.querySelector('[data-mp-artist]');
    var elAlbum = shell.querySelector('[data-mp-album]');
    var elCoverImg = shell.querySelector('[data-mp-cover-img]');
    var elCoverFb = shell.querySelector('[data-mp-cover-fallback]');
    var elFormat = shell.querySelector('[data-mp-format]');
    var elElapsed = shell.querySelector('[data-mp-elapsed]');
    var elRem = shell.querySelector('[data-mp-remaining]');
    var elFill = shell.querySelector('[data-mp-bar-fill]');
    var elScrub = shell.querySelector('[data-mp-scrubber]');
    var elNotice = shell.querySelector('[data-mp-notice]');
    var elPlayBtn = shell.querySelector('[data-mp-play]');
    var elIconPlay = shell.querySelector('[data-mp-icon-play]');
    var elIconPause = shell.querySelector('[data-mp-icon-pause]');
    var elShuffle = shell.querySelector('[data-mp-shuffle]');
    var elLoop = shell.querySelector('[data-mp-loop]');
    var elLoopOne = shell.querySelector('[data-mp-loop-one]');
    var elMute = shell.querySelector('[data-mp-mute]');
    var elIconVol = shell.querySelector('[data-mp-icon-vol]');
    var elIconMute = shell.querySelector('[data-mp-icon-mute]');
    var elVolSlider = shell.querySelector('[data-mp-volume]');
    var elFav = shell.querySelector('[data-mp-fav]');
    var elShare = shell.querySelector('[data-mp-share]');
    var elRadioToggle = shell.querySelector('[data-mp-toggle-radio]');
    var elRadioBtnLabel = shell.querySelector('[data-mp-radio-btn-label]');
    var elCastBtn = shell.querySelector('[data-mp-cast]');
    var elCastDialog = shell.querySelector('[data-mp-cast-dialog]');
    var elCastMsg = shell.querySelector('[data-mp-cast-msg]');
    var elCastUrl = shell.querySelector('[data-mp-cast-url]');
    var elCastCopy = shell.querySelector('[data-mp-cast-copy]');
    var elCastClose = shell.querySelector('[data-mp-cast-close]');
    var elResize = shell.querySelector('[data-mp-resize]');

    var elInfoTitle = shell.querySelector('[data-mp-info-title]');
    var elInfoArtist = shell.querySelector('[data-mp-info-artist]');
    var elInfoSource = shell.querySelector('[data-mp-info-source]');
    var elInfoFormat = shell.querySelector('[data-mp-info-format]');
    var elInfoAlbum = shell.querySelector('[data-mp-info-album]');
    var elInfoGenre = shell.querySelector('[data-mp-info-genre]');
    var elInfoNotes = shell.querySelector('[data-mp-info-notes]');

    var noticeTimer = null;
    function showNotice(msg, ok){
      if (!elNotice) return;
      if (noticeTimer) clearTimeout(noticeTimer);
      if (!msg) { elNotice.hidden = true; return; }
      elNotice.textContent = msg;
      elNotice.className = 'vsl-mp-notice' + (ok ? ' is-ok' : '');
      elNotice.hidden = false;
      if (ok) noticeTimer = setTimeout(function(){ elNotice.hidden = true; }, 2200);
    }

    function getActiveUrl(){
      if (isRadio) {
        if (radio.protocol === 'rtmp' && radio.fallbackHttpUrl) return radio.fallbackHttpUrl;
        return radio.streamUrl || '';
      }
      var trk = tracks[curIdx];
      return trk ? (trk.audioUrl || '') : '';
    }

    function syncWideMode(){
      var w = shell.getBoundingClientRect().width;
      var wide = w >= 620 && mode === 'playlist' && tracks.length > 1;
      shell.classList.toggle('is-wide', wide);
      syncTabs();
    }

    function syncTabs(){
      var isWide = shell.classList.contains('is-wide');
      shell.querySelectorAll('[data-mp-tab]').forEach(function(btn){
        var tab = btn.getAttribute('data-mp-tab');
        var active = tab === activeTab;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      var panePlayer = shell.querySelector('[data-mp-pane="player"]');
      var paneInfo = shell.querySelector('[data-mp-pane="info"]');
      var paneTracks = shell.querySelector('[data-mp-pane="tracks"]');
      if (panePlayer) panePlayer.hidden = (!isWide && activeTab === 'tracks') || activeTab === 'info';
      if (paneInfo) paneInfo.hidden = activeTab !== 'info';
      if (paneTracks) paneTracks.hidden = isWide ? false : activeTab !== 'tracks';
    }

    function syncPlayIcons(){
      var playing = !audio.paused && !audio.ended;
      if (elIconPlay) elIconPlay.classList.toggle('vsl-mp-is-hidden', playing);
      if (elIconPause) elIconPause.classList.toggle('vsl-mp-is-hidden', !playing);
      if (elPlayBtn) elPlayBtn.setAttribute('aria-label', playing ? 'Pause audio' : 'Play audio');
    }

    function syncVolumeUi(){
      audio.volume = muted ? 0 : volume;
      audio.muted = muted;
      if (elVolSlider) elVolSlider.value = String(muted ? 0 : volume);
      if (elIconVol) elIconVol.classList.toggle('vsl-mp-is-hidden', muted || volume === 0);
      if (elIconMute) elIconMute.classList.toggle('vsl-mp-is-hidden', !(muted || volume === 0));
      if (elMute) {
        elMute.classList.toggle('is-active', muted);
        elMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
        elMute.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
      }
    }

    function syncProgress(){
      if (isRadio) {
        if (elFill) elFill.style.width = audio.paused ? '0%' : '100%';
        if (elElapsed) elElapsed.textContent = audio.paused ? 'STANDBY' : 'LIVE';
        if (elRem) elRem.textContent = String(radio.protocol || 'LIVE').toUpperCase();
        if (elScrub) { elScrub.disabled = true; elScrub.value = audio.paused ? '0' : '100'; }
        return;
      }
      var trk = tracks[curIdx] || {};
      var dur = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration : (trk.durationSec || 0);
      var cur = isFinite(audio.currentTime) ? audio.currentTime : 0;
      var pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
      if (elFill) elFill.style.width = pct.toFixed(2) + '%';
      if (elElapsed) elElapsed.textContent = mpFmt(cur);
      if (elRem) elRem.textContent = '-' + mpFmt(Math.max(0, dur - cur));
      if (elScrub) {
        elScrub.disabled = false;
        elScrub.max = String(Math.max(1, dur));
        elScrub.value = String(Math.min(dur || 1, cur));
      }
    }

    function syncTrackRows(){
      shell.querySelectorAll('[data-mp-track-idx]').forEach(function(row){
        var idx = Number(row.getAttribute('data-mp-track-idx'));
        row.classList.toggle('is-active', !isRadio && idx === curIdx);
      });
      var radioRow = shell.querySelector('[data-mp-select-radio]');
      if (radioRow) radioRow.classList.toggle('is-active', isRadio);
    }

    function loadSource(autoplay){
      showNotice('');
      var trk = tracks[curIdx] || {};
      var title = isRadio ? (radio.stationName || 'Live Radio') : (trk.title || 'No Track Selected');
      var artist = isRadio ? String(radio.protocol || 'radio').toUpperCase() + ' Live' : (trk.artist || 'Unknown Musician');
      var album = isRadio ? (radio.genre || 'Live Broadcast') : (trk.album || '');
      var cover = isRadio ? (radio.coverUrl || trk.coverUrl || '') : (trk.coverUrl || '');
      var fmt = isRadio ? (radio.bitrateLabel || 'LIVE STREAM') : (trk.formatLabel || 'MP3 260 kbps');
      var url = getActiveUrl();

      if (elTitle) elTitle.textContent = title;
      if (elArtist) elArtist.textContent = artist;
      if (elAlbum) { elAlbum.textContent = album; elAlbum.hidden = !album; }
      if (elFormat) elFormat.textContent = fmt;
      if (elInfoTitle) elInfoTitle.textContent = title;
      if (elInfoArtist) elInfoArtist.textContent = artist;
      if (elInfoSource) elInfoSource.textContent = isRadio ? String(radio.protocol || 'radio').toUpperCase() + ' Radio' : 'Media Library';
      if (elInfoFormat) elInfoFormat.textContent = fmt;
      if (elInfoAlbum) elInfoAlbum.textContent = album || '—';
      if (elInfoGenre) elInfoGenre.textContent = isRadio ? (radio.genre || 'Live Radio') : (trk.genre || '—');
      if (elInfoNotes) elInfoNotes.textContent = isRadio ? (radio.description || '') : (trk.notes || '');
      if (elCastUrl) elCastUrl.textContent = url || 'No active stream URL';

      if (elCoverImg && elCoverFb) {
        if (cover) {
          elCoverImg.src = cover;
          elCoverImg.alt = title + ' cover artwork';
          elCoverImg.hidden = false;
          elCoverFb.hidden = true;
        } else {
          elCoverImg.hidden = true;
          elCoverFb.hidden = false;
        }
      }
      if (elRadioToggle) elRadioToggle.classList.toggle('is-active', isRadio);
      if (elRadioBtnLabel) elRadioBtnLabel.textContent = isRadio ? 'LIVE' : 'Radio';

      var favKey = isRadio ? 'radio' : (trk.id || String(curIdx));
      if (elFav) {
        var f = Boolean(favMap[favKey]);
        elFav.classList.toggle('is-active', f);
        elFav.classList.toggle('is-fav', f);
        elFav.setAttribute('aria-pressed', f ? 'true' : 'false');
      }

      shell.querySelectorAll('[data-mp-seek],[data-mp-prev],[data-mp-next]').forEach(function(b){
        b.disabled = isRadio;
      });
      syncTrackRows();

      if (isRadio && radio.protocol === 'rtmp' && !radio.fallbackHttpUrl) {
        audio.pause();
        audio.removeAttribute('src');
        syncPlayIcons();
        syncProgress();
        if (autoplay) showNotice('RTMP streams require an external player or an HTTP/HLS fallback URL.', false);
        return;
      }

      if (url && audio.getAttribute('data-loaded-src') !== url) {
        audio.src = url;
        audio.setAttribute('data-loaded-src', url);
        audio.load();
      } else if (!url) {
        audio.pause();
      }
      syncProgress();
      if (autoplay && url) {
        allMpAudios.forEach(function(other){ if (other !== audio && !other.paused) other.pause(); });
        audio.play().then(syncPlayIcons).catch(function(){
          syncPlayIcons();
          showNotice('Playback blocked or stream unavailable.', false);
        });
      } else {
        syncPlayIcons();
      }
    }

    function stepTrack(dir, auto){
      if (isRadio || tracks.length === 0) return;
      if (tracks.length === 1) { audio.currentTime = 0; if (auto) audio.play().catch(function(){}); return; }
      if (shuffle) {
        var cand = Math.floor(Math.random() * tracks.length);
        if (cand === curIdx) cand = (curIdx + 1) % tracks.length;
        curIdx = cand;
      } else {
        var next = curIdx + dir;
        if (next >= tracks.length) next = loopMode === 'playlist' ? 0 : tracks.length - 1;
        if (next < 0) next = loopMode === 'playlist' ? tracks.length - 1 : 0;
        curIdx = next;
      }
      loadSource(Boolean(auto || !audio.paused));
    }

    shell.querySelectorAll('[data-mp-tab]').forEach(function(btn){
      btn.addEventListener('click', function(){
        activeTab = btn.getAttribute('data-mp-tab') || 'player';
        syncTabs();
      });
    });

    shell.querySelectorAll('[data-mp-track-idx]').forEach(function(row){
      row.addEventListener('click', function(){
        isRadio = false;
        curIdx = Number(row.getAttribute('data-mp-track-idx')) || 0;
        if (!shell.classList.contains('is-wide')) activeTab = 'player';
        syncTabs();
        loadSource(true);
      });
    });

    var elSelectRadio = shell.querySelector('[data-mp-select-radio]');
    if (elSelectRadio) {
      elSelectRadio.addEventListener('click', function(){
        isRadio = true;
        if (!shell.classList.contains('is-wide')) activeTab = 'player';
        syncTabs();
        loadSource(true);
      });
    }

    if (elRadioToggle) {
      elRadioToggle.addEventListener('click', function(){
        isRadio = !isRadio;
        activeTab = 'player';
        syncTabs();
        loadSource(false);
      });
    }

    if (elPlayBtn) {
      elPlayBtn.addEventListener('click', function(){
        if (isRadio && radio.protocol === 'rtmp' && !radio.fallbackHttpUrl) {
          showNotice('Direct RTMP streams require VLC/OBS or an HTTP/HLS fallback URL.', false);
          return;
        }
        var url = getActiveUrl();
        if (!url) {
          showNotice(isRadio ? 'No radio stream URL configured.' : 'No audio track available.', false);
          return;
        }
        if (audio.paused) {
          allMpAudios.forEach(function(other){ if (other !== audio && !other.paused) other.pause(); });
          if (audio.getAttribute('data-loaded-src') !== url) {
            audio.src = url;
            audio.setAttribute('data-loaded-src', url);
          }
          audio.play().then(function(){ showNotice(''); syncPlayIcons(); syncProgress(); }).catch(function(){
            syncPlayIcons();
            showNotice('Unable to start audio playback for this source.', false);
          });
        } else {
          audio.pause();
          syncPlayIcons();
          syncProgress();
        }
      });
    }

    shell.querySelectorAll('[data-mp-seek]').forEach(function(btn){
      btn.addEventListener('click', function(){
        if (isRadio) return;
        var delta = Number(btn.getAttribute('data-mp-seek')) || 0;
        var dur = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration : ((tracks[curIdx] && tracks[curIdx].durationSec) || 0);
        audio.currentTime = Math.max(0, Math.min(dur || 1e9, audio.currentTime + delta));
        syncProgress();
      });
    });

    var elPrev = shell.querySelector('[data-mp-prev]');
    var elNext = shell.querySelector('[data-mp-next]');
    if (elPrev) elPrev.addEventListener('click', function(){ stepTrack(-1, !audio.paused); });
    if (elNext) elNext.addEventListener('click', function(){ stepTrack(1, !audio.paused); });

    if (elScrub) {
      elScrub.addEventListener('input', function(){
        if (isRadio) return;
        audio.currentTime = Number(elScrub.value) || 0;
        syncProgress();
      });
    }

    if (elShuffle) {
      elShuffle.addEventListener('click', function(){
        shuffle = !shuffle;
        elShuffle.classList.toggle('is-active', shuffle);
        elShuffle.setAttribute('aria-pressed', shuffle ? 'true' : 'false');
      });
    }

    if (elLoop) {
      elLoop.addEventListener('click', function(){
        loopMode = loopMode === 'off' ? 'playlist' : (loopMode === 'playlist' ? 'track' : 'off');
        elLoop.classList.toggle('is-active', loopMode !== 'off');
        elLoop.setAttribute('aria-pressed', loopMode !== 'off' ? 'true' : 'false');
        elLoop.setAttribute('aria-label', 'Loop mode: ' + loopMode);
        if (elLoopOne) elLoopOne.hidden = loopMode !== 'track';
      });
    }

    if (elMute) {
      elMute.addEventListener('click', function(){
        muted = !muted;
        syncVolumeUi();
      });
    }

    if (elVolSlider) {
      elVolSlider.addEventListener('input', function(){
        volume = Math.max(0, Math.min(1, Number(elVolSlider.value) || 0));
        if (volume > 0 && muted) muted = false;
        syncVolumeUi();
      });
    }

    if (elFav) {
      elFav.addEventListener('click', function(){
        var trk = tracks[curIdx] || {};
        var key = isRadio ? 'radio' : (trk.id || String(curIdx));
        favMap[key] = !favMap[key];
        elFav.classList.toggle('is-active', favMap[key]);
        elFav.classList.toggle('is-fav', favMap[key]);
        elFav.setAttribute('aria-pressed', favMap[key] ? 'true' : 'false');
      });
    }

    if (elShare) {
      elShare.addEventListener('click', function(){
        var txt = (elTitle ? elTitle.textContent : '') + ' — ' + (elArtist ? elArtist.textContent : '');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt + ' ' + window.location.href).catch(function(){});
        }
        showNotice('Copied track share link', true);
      });
    }

    var elOpenInfo = shell.querySelector('[data-mp-open-info]');
    var elMore = shell.querySelector('[data-mp-more]');
    if (elOpenInfo) elOpenInfo.addEventListener('click', function(){ activeTab = 'info'; syncTabs(); });
    if (elMore) elMore.addEventListener('click', function(){ activeTab = activeTab === 'info' ? 'player' : 'info'; syncTabs(); });

    if (elCastBtn && elCastDialog) {
      elCastBtn.addEventListener('click', function(){
        if (audio.remote && typeof audio.remote.prompt === 'function') {
          audio.remote.prompt().then(function(){
            if (elCastMsg) elCastMsg.textContent = 'Connected to remote Chromecast / AirPlay receiver.';
            elCastDialog.hidden = false;
          }).catch(function(){
            if (elCastMsg) elCastMsg.textContent = 'No remote receivers found automatically. Use your browser Cast menu or copy the direct stream URL below.';
            elCastDialog.hidden = false;
          });
        } else {
          elCastDialog.hidden = false;
        }
      });
    }
    if (elCastClose && elCastDialog) elCastClose.addEventListener('click', function(){ elCastDialog.hidden = true; });
    if (elCastCopy) {
      elCastCopy.addEventListener('click', function(){
        var u = getActiveUrl();
        if (u && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(u).catch(function(){});
        }
        showNotice('Stream URL copied', true);
      });
    }

    if (elResize && mpCfg.resizable !== false) {
      elResize.addEventListener('pointerdown', function(ev){
        ev.preventDefault();
        var startX = ev.clientX;
        var startW = shell.getBoundingClientRect().width;
        function onMove(mv){
          var nw = Math.max(300, Math.min(1040, Math.round(startW + (mv.clientX - startX))));
          shell.style.maxWidth = nw + 'px';
          syncWideMode();
        }
        function onUp(){
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        }
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    }

    audio.addEventListener('timeupdate', syncProgress);
    audio.addEventListener('loadedmetadata', syncProgress);
    audio.addEventListener('play', syncPlayIcons);
    audio.addEventListener('pause', syncPlayIcons);
    audio.addEventListener('ended', function(){
      if (isRadio) return;
      if (loopMode === 'track') {
        audio.currentTime = 0;
        audio.play().catch(function(){});
        return;
      }
      if (!shuffle && loopMode === 'off' && curIdx >= tracks.length - 1) {
        syncPlayIcons();
        return;
      }
      stepTrack(1, true);
    });
    audio.addEventListener('error', function(){
      syncPlayIcons();
      if (getActiveUrl()) {
        showNotice(isRadio ? 'Radio stream connection failed. Verify URL or CORS.' : 'Unable to load audio file.', false);
      }
    });

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(syncWideMode).observe(shell);
    } else {
      window.addEventListener('resize', syncWideMode, { passive: true });
    }

    syncVolumeUi();
    loadSource(false);
    syncWideMode();
  });` : ''}
  ${buildModernBlocksRuntimeJs(manifest)}
  ${buildUiArcStaticJs(resolveUiArcExportFlags(state, manifest))}
  ${buildStaticInteractionSoundsRuntimeJs(state.siteSettings.interactionSounds, resolveAssetUrl)}
  ${buildCustomPointerStaticJs(state.siteSettings.customPointer)}
  ${buildPageLoaderStaticJs(state.siteSettings.pageLoader)}
})();`;
  return `/*vsl-tree-shaken:v6*/\n${optimizeJs(runtimeJs)}`;
}

interface PageRenderContext {
  kind: 'homepage' | 'page' | 'post' | 'store' | 'search';
  slug: string;
}

function buildSitePluginInjections(
  state: CmsStateBundle,
  depthPrefix: string,
  pageContext: PageRenderContext,
  mapAssetUrl?: (url: string, depth?: string) => string
): {
  topTickerHtml: string;
  bottomTickerHtml: string;
  topToPageHtml: string;
  popupsHtml: string;
} {
  const resolveAsset = (u: string) => {
    const trimmed = String(u || '').trim();
    if (!trimmed) return '';
    const safe = sanitizeMediaUrl(mapAssetUrl ? mapAssetUrl(trimmed, depthPrefix) : trimmed);
    return safe === '#' ? '' : safe;
  };

  // 1. Ticker Plugin
  let topTickerHtml = '';
  let bottomTickerHtml = '';
  const tickerPlg = findPluginById(state.plugins, TICKER_PLUGIN_ID);
  if (tickerPlg?.enabled) {
    const tCfg = normalizeTickerConfig(tickerPlg.config);
    if (tCfg.items.length > 0) {
      const labelHtml = tCfg.label
        ? `<span class="vsl-ticker-label">${escapeHtml(tCfg.label)}</span>`
        : '';
      const storeHiddenInPlg = Boolean(state.siteSettings.storeHidden);
      const searchDisabledInPlg = state.siteSettings.searchEnabled === false;
      const passHtml = tCfg.items
        .map((item) => {
          let href = resolveTickerLinkHref(item.linkUrl, depthPrefix);
          const normHref = (href || '').replace(/^(\.\.\/)+/, '').replace(/^\/+/, '').toLowerCase();
          if (storeHiddenInPlg && (normHref === 'store.html' || normHref === 'store')) {
            href = '';
          }
          if (searchDisabledInPlg && (normHref === 'search.html' || normHref === 'search')) {
            href = '';
          }
          const content = href
            ? `<a href="${escapeHtml(href)}"${item.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(item.text)}</a>`
            : `<span>${escapeHtml(item.text)}</span>`;
          return `<span class="vsl-ticker-item"><span class="vsl-ticker-dot" aria-hidden="true"></span>${content}</span>`;
        })
        .join('');
      const autoHideSecAttr =
        tCfg.autoHideEnabled && (tCfg.autoHideAfterSec ?? 0) > 0
          ? ` data-autohide-sec="${tCfg.autoHideAfterSec ?? 0}"`
          : '';
      const autoHideScrollAttr =
        tCfg.autoHideEnabled && tCfg.autoHideOnScroll ? ' data-autohide-scroll="true"' : '';
      const dismissBtnHtml = tCfg.allowDismiss
        ? `<button type="button" class="vsl-ticker-close" data-vsl-ticker-close="true" aria-label="Hide news ticker">×</button>`
        : '';
      const barHtml = `<div class="vsl-ticker-bar" role="region" aria-label="News Ticker" data-vsl-ticker="true" data-speed="${tCfg.speedPxPerSec}" data-pause-hover="${tCfg.pauseOnHover ? 'true' : 'false'}"${autoHideSecAttr}${autoHideScrollAttr}>${labelHtml}<div class="vsl-ticker-viewport"><div class="vsl-ticker-track">${passHtml}${passHtml}</div></div>${dismissBtnHtml}</div>`;
      if (tCfg.position === 'bottom') bottomTickerHtml = barHtml;
      else topTickerHtml = barHtml;
    }
  }

  // 2. "Top to the Page" Plugin
  let topToPageHtml = '';
  const topPlg = findPluginById(state.plugins, TOP_TO_PAGE_PLUGIN_ID);
  if (topPlg?.enabled) {
    const cfg = normalizeTopToPageConfig(topPlg.config);
    const safeImg = cfg.imageUrl ? resolveAsset(cfg.imageUrl) : '';
    const arrowSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>`;
    const inner = safeImg
      ? `<img src="${escapeHtml(safeImg)}" alt="Back to top" />`
      : arrowSvg;
    topToPageHtml = `<button type="button" class="vsl-top-page-btn" data-vsl-top-page="true" data-threshold="${cfg.bottomThresholdPx}" aria-label="Back to top" title="Back to top">${inner}</button>`;
  }

  // 3. Magnific Popup Plugin (supports multi-selected popups simultaneously)
  let popupsHtml = '';
  const popupPlg = findPluginById(state.plugins, POPUP_PLUGIN_ID);
  if (popupPlg?.enabled) {
    const pCfg = normalizePopupPluginConfig(popupPlg.config);
    const matching = pCfg.popups.filter((p) => matchPopupToPage(p, pageContext));
    if (matching.length > 0) {
      const grouped = new Map<string, typeof matching>();
      for (const p of matching) {
        const key = `${p.position}|${p.alignment}`;
        const list = grouped.get(key) || [];
        list.push(p);
        grouped.set(key, list);
      }

      const stacksHtml: string[] = [];
      for (const [key, groupItems] of grouped.entries()) {
        const [pos, align] = key.split('|');
        const wrapsHtml = groupItems
          .map((p) => {
            const contentHtml =
              p.contentFormat === 'html'
                ? sanitizeHtmlStrict(p.content)
                : p.contentFormat === 'markdown'
                  ? markdownToSafeHtml(p.content)
                  : `<p>${escapeHtml(p.content).replace(/\r?\n/g, '<br />')}</p>`;

            let mediaSlotHtml = '';
            if (p.media.enabled && p.media.url) {
              const safeSrc = resolveAsset(p.media.url);
              if (safeSrc) {
                const dimStyle =
                  p.media.sizeMode === 'custom'
                    ? ` style="width:${p.media.widthPx}px;height:${p.media.heightPx}px;max-width:100%"`
                    : '';
                if (p.media.kind === 'video') {
                  mediaSlotHtml = `<div class="vsl-mfp-media"><video controls playsinline preload="metadata" src="${escapeHtml(safeSrc)}"${dimStyle}></video></div>`;
                } else if (p.media.kind === 'audio') {
                  mediaSlotHtml = `<div class="vsl-mfp-media"><audio controls preload="metadata" src="${escapeHtml(safeSrc)}"></audio></div>`;
                } else {
                  mediaSlotHtml = `<div class="vsl-mfp-media"><img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(p.media.alt || p.name)}"${dimStyle} /></div>`;
                }
              }
            }

            const btnLabel = escapeHtml(p.buttonText || 'Cancel');
            let footerHtml = '';
            let timerBarHtml = '';
            if (p.displayBehavior === 'auto-duration') {
              timerBarHtml = `<div class="vsl-mfp-timer-bar" style="--mfp-dur:${p.durationSec}s" aria-hidden="true"></div>`;
            } else {
              const actionHref = resolvePopupActionHref(p, depthPrefix);
              footerHtml = actionHref
                ? `<div class="vsl-mfp-footer"><a class="vsl-mfp-action-btn" href="${escapeHtml(actionHref)}" data-mfp-action="redirect">${btnLabel}</a></div>`
                : `<div class="vsl-mfp-footer"><button type="button" class="vsl-mfp-action-btn" data-mfp-dismiss="true">${btnLabel}</button></div>`;
            }

            const blinkStyle =
              p.animation === 'blink'
                ? `;--mfp-blink-period:${(1 / Math.max(0.5, p.blinkFrequencyHz)).toFixed(3)}s;--mfp-blink-count:${Math.max(1, Math.round(p.blinkDurationSec * p.blinkFrequencyHz))}`
                : '';

            const innerCls = mediaSlotHtml
              ? `vsl-mfp-inner vsl-media-${escapeHtml(p.media.position)}`
              : 'vsl-mfp-inner';

            return `<div class="mfp-wrap mfp-anim-${escapeHtml(p.animation)}" role="dialog" aria-modal="false" aria-label="${escapeHtml(p.name)}" data-vsl-mfp-popup="true" data-popup-id="${escapeHtml(p.id)}" data-mfp-behavior="${escapeHtml(p.displayBehavior)}" data-mfp-duration="${p.durationSec}" style="width:${p.widthPx}px;min-height:${p.heightPx}px${blinkStyle}"><div class="mfp-content"><button type="button" class="mfp-close" data-mfp-close="true" aria-label="Close popup">×</button><div class="${innerCls}">${mediaSlotHtml}<div class="vsl-mfp-body">${contentHtml}</div></div>${footerHtml}${timerBarHtml}</div></div>`;
          })
          .join('');

        stacksHtml.push(
          `<div class="vsl-mfp-stack vsl-pos-${escapeHtml(pos)} vsl-align-${escapeHtml(align)}">${wrapsHtml}</div>`
        );
      }

      popupsHtml = `<div class="mfp-bg" data-vsl-mfp-bg="true" aria-hidden="true"></div>${stacksHtml.join('')}`;
    }
  }

  return { topTickerHtml, bottomTickerHtml, topToPageHtml, popupsHtml };
}

function buildHtmlDocument(
  state: CmsStateBundle,
  title: string,
  description: string,
  bodyHtml: string,
  depthPrefix = '',
  docOpts?: {
    searchIndexJson?: string;
    buildStamp?: string;
    pageContext?: PageRenderContext;
    mapAssetUrl?: (url: string, depth?: string) => string;
    hasThreeJsScene?: boolean;
    hasAudioReader?: boolean;
    hasMusicAnimator?: boolean;
  }
): string {
  const theme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const modes = resolveThemeColorModes(theme);
  const scroll = normalizeScrollEffects(theme?.scrollEffects);
  const searchEnabled = state.siteSettings.searchEnabled !== false;
  const storeHidden = Boolean(state.siteSettings.storeHidden);
  const headerMenu = state.menus.find((m) => m.position === 'header') || state.menus[0];
  const seenNavHrefs = new Set<string>();
  const pageBySlug = new Map(state.pages.map((p) => [p.slug, p]));
  const postBySlug = new Map(state.posts.map((p) => [p.slug, p]));

  const resolveMenuHref = (item: MenuItemNode): { href: string; dedupeKey: string } | null => {
    const rawTarget = String(item.target || '').trim();
    const cleanTarget = rawTarget.replace(/^\/+/, '');
    if (item.linkType === 'blog' || rawTarget === '/index' || cleanTarget === 'index' || cleanTarget === 'index.html') {
      return { href: `${depthPrefix}index.html`, dedupeKey: 'index.html' };
    }
    if (item.linkType === 'store' || rawTarget === '/store' || cleanTarget === 'store' || cleanTarget === 'store.html') {
      if (storeHidden) return null;
      return { href: `${depthPrefix}store.html`, dedupeKey: 'store.html' };
    }
    if (item.linkType === 'page') {
      const slugKey = cleanTarget.replace(/\.html$/i, '');
      const matchedPage = pageBySlug.get(slugKey);
      if (matchedPage && (matchedPage.status !== 'published' || matchedPage.hidden)) {
        return null;
      }
      const rel = slugKey === 'index' ? 'index.html' : `${safeExportSlug(slugKey, matchedPage?.id || item.id)}.html`;
      return { href: `${depthPrefix}${rel}`, dedupeKey: rel };
    }
    if (item.linkType === 'post') {
      const slugKey = cleanTarget.replace(/^posts\//i, '').replace(/\.html$/i, '');
      const matchedPost = postBySlug.get(slugKey);
      if (matchedPost && (matchedPost.status !== 'published' || matchedPost.hidden)) {
        return null;
      }
      const rel = `posts/${safeExportSlug(slugKey, matchedPost?.id || item.id)}.html`;
      return { href: `${depthPrefix}${rel}`, dedupeKey: rel };
    }
    if (rawTarget.startsWith('#')) {
      return { href: rawTarget, dedupeKey: `anchor:${item.id}` };
    }
    if (/^https?:\/\//i.test(rawTarget)) {
      const safe = sanitizeUrl(rawTarget);
      if (!safe || safe === '#') return null;
      return { href: safe, dedupeKey: safe };
    }
    const lowerClean = cleanTarget.toLowerCase();
    if (!searchEnabled && (lowerClean === 'search' || lowerClean === 'search.html')) {
      return null;
    }
    const matchedPage = pageBySlug.get(cleanTarget.replace(/\.html$/i, ''));
    if (matchedPage && (matchedPage.status !== 'published' || matchedPage.hidden)) {
      return null;
    }
    const rel = cleanTarget.endsWith('.html') ? cleanTarget : `${cleanTarget}.html`;
    return { href: `${depthPrefix}${rel}`, dedupeKey: rel };
  };

  interface ResolvedNavChild {
    label: string;
    href: string;
    icon?: string;
    description?: string;
    badge?: string;
  }
  interface ResolvedNavEntry {
    label: string;
    href: string;
    children: ResolvedNavChild[];
  }
  const navEntries: ResolvedNavEntry[] = [];
  const sortedMenuItems = [...(headerMenu?.items || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  for (const item of sortedMenuItems) {
    const resolved = resolveMenuHref(item);
    const resolvedChildren: ResolvedNavChild[] = [];
    const sortedChildren = [...(item.children || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    for (const child of sortedChildren) {
      const childResolved = resolveMenuHref(child);
      if (!childResolved) continue;
      if (childResolved.dedupeKey && childResolved.dedupeKey !== '#') {
        seenNavHrefs.add(childResolved.dedupeKey);
      }
      resolvedChildren.push({
        label: child.label,
        href: childResolved.href,
        icon: child.icon,
        description: child.description,
        badge: child.badge,
      });
    }

    if (!resolved) {
      // If parent itself was hidden (e.g., hidden page) and has no visible children, omit completely
      if (resolvedChildren.length === 0) continue;
      navEntries.push({ label: item.label, href: '#', children: resolvedChildren });
      continue;
    }
    if (resolved.dedupeKey !== `anchor:${item.id}` && seenNavHrefs.has(resolved.dedupeKey) && resolvedChildren.length === 0) {
      continue;
    }
    seenNavHrefs.add(resolved.dedupeKey);
    navEntries.push({ label: item.label, href: resolved.href, children: resolvedChildren });
  }

  // Automatically surface newly created visible published pages not already in top menu or sub-menus
  const extraPublishedPages = [...state.pages]
    .filter((p) => p.status === 'published' && !p.hidden && !p.is404 && p.slug !== 'index')
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  for (const page of extraPublishedPages) {
    const relHref = `${safeExportSlug(page.slug, page.id)}.html`;
    if (!seenNavHrefs.has(relHref)) {
      seenNavHrefs.add(relHref);
      navEntries.push({ label: page.title, href: `${depthPrefix}${relHref}`, children: [] });
    }
  }

  const useMegaMenuMorph =
    headerMenu?.subMenuStyle !== 'dropdown' && navEntries.some((entry) => entry.children.length > 0);
  const megaCfg = headerMenu?.megaMenuConfig;
  const megaSurface =
    megaCfg?.surface && ['solid', 'glass', 'dark', 'tinted'].includes(megaCfg.surface)
      ? megaCfg.surface
      : 'glass';
  const megaCols = Math.max(1, Math.min(4, Math.round(Number(megaCfg?.columns) || 2)));
  const megaWidth = Math.max(320, Math.min(820, Math.round(Number(megaCfg?.panelWidthPx) || 520)));
  const megaRadius = Math.max(4, Math.min(28, Math.round(Number(megaCfg?.borderRadiusPx) || 14)));
  const megaMs = Math.max(100, Math.min(600, Math.round(Number(megaCfg?.morphDurationMs) || 220)));
  const megaAccent = sanitizeCssColor(megaCfg?.accentColor || theme?.accentColor, '#2563eb');
  const megaShowIcons = megaCfg?.showIcons !== false;
  const megaShowDescriptions = megaCfg?.showDescriptions !== false;

  const megaPanesHtml: string[] = [];
  const navLinks = navEntries
    .map((entry, idx) => {
      if (entry.children.length === 0) {
        return `<a href="${escapeHtml(entry.href)}">${escapeHtml(entry.label)}</a>`;
      }
      if (useMegaMenuMorph) {
        const paneId = `mega-${idx}`;
        const linksHtml = entry.children
          .map((c) => {
            const icoHtml = megaShowIcons
              ? `<span class="vsl-mega-ico">${renderIconSvg(c.icon || 'arrow-right', { size: 16 })}</span>`
              : '';
            const badgeHtml = c.badge ? `<span class="vsl-mega-badge">${escapeHtml(c.badge)}</span>` : '';
            const descHtml =
              megaShowDescriptions && c.description
                ? `<span class="vsl-mega-desc">${escapeHtml(c.description)}</span>`
                : '';
            return `<a class="vsl-mega-link" role="menuitem" href="${escapeHtml(c.href)}">${icoHtml}<span><span class="vsl-mega-lbl">${escapeHtml(c.label)}${badgeHtml}</span>${descHtml}</span></a>`;
          })
          .join('');
        const featHref = megaCfg?.featuredCtaUrl ? sanitizeUrl(megaCfg.featuredCtaUrl) : '';
        const featHtml = megaCfg?.featuredEnabled
          ? `<div class="vsl-mega-feat"><div><div class="vsl-mega-feat-title">${escapeHtml(megaCfg.featuredTitle || 'Featured Highlight')}</div><div class="vsl-mega-feat-desc">${escapeHtml(megaCfg.featuredDescription || 'Explore curated stories, guides, and releases.')}</div></div>${featHref ? `<a class="vsl-mega-feat-cta" href="${escapeHtml(featHref)}">${escapeHtml(megaCfg.featuredCtaLabel || 'Explore →')}</a>` : ''}</div>`
          : '';
        megaPanesHtml.push(
          `<div class="vsl-mega-pane${featHtml ? ' has-featured' : ''}" data-vsl-mega-pane="${paneId}" role="menu"><div class="vsl-mega-grid">${linksHtml}</div>${featHtml}</div>`
        );
        return `<span class="vsl-nav-group"><a class="vsl-nav-parent" href="${escapeHtml(entry.href)}" data-vsl-mega-trigger="${paneId}" aria-expanded="false">${escapeHtml(entry.label)} ▾</a></span>`;
      }
      const subLinks = entry.children
        .map((c) => `<a role="menuitem" href="${escapeHtml(c.href)}">${escapeHtml(c.label)}</a>`)
        .join('');
      return `<div class="vsl-nav-group"><a class="vsl-nav-parent" href="${escapeHtml(entry.href)}">${escapeHtml(entry.label)}</a><button type="button" class="vsl-nav-caret" data-vsl-submenu-toggle="true" aria-expanded="false" aria-label="Toggle ${escapeHtml(entry.label)} submenu">▾</button><div class="vsl-nav-submenu" role="menu">${subLinks}</div></div>`;
    })
    .join('');
  const megaStageHtml =
    useMegaMenuMorph && megaPanesHtml.length > 0
      ? `<div class="vsl-mega-stage vsl-mega-surf-${escapeHtml(megaSurface)}" style="--vsl-mega-w:${megaWidth}px;--vsl-mega-r:${megaRadius}px;--vsl-mega-ms:${megaMs}ms;--vsl-mega-cols:${megaCols};--vsl-mega-accent:${escapeHtml(megaAccent)}">${megaPanesHtml.join('')}</div>`
      : '';

  const footerCols = state.globals.footerColumns
    .map((col) => {
      const visibleLinks = col.links.filter((l) => {
        const clean = String(l.url || '').trim().replace(/^\/+/, '').toLowerCase();
        if (storeHidden && (clean === 'store' || clean === 'store.html')) return false;
        if (!searchEnabled && (clean === 'search' || clean === 'search.html')) return false;
        const matched = pageBySlug.get(clean.replace(/\.html$/i, ''));
        if (matched && (matched.status !== 'published' || matched.hidden)) return false;
        return true;
      });
      return `<div><h4 style="margin:0 0 12px;color:#fff">${escapeHtml(col.heading)}</h4><div style="display:flex;flex-direction:column;gap:8px;font-size:.9rem">${visibleLinks
        .map((l) => `<a href="${escapeHtml(sanitizeUrl(l.url))}">${escapeHtml(l.label)}</a>`)
        .join('')}</div></div>`;
    })
    .join('');

  const socialHtml = state.globals.socialLinks
    .map((s) => `<a href="${escapeHtml(sanitizeUrl(s.url))}" rel="noopener noreferrer">${escapeHtml(s.label)}</a>`)
    .join(' · ');

  const mapHtml = state.globals.map.enabled
    ? `<div><h4 style="margin:0 0 8px;color:#fff">${escapeHtml(state.globals.map.label)}</h4><p style="margin:0;font-size:.85rem;color:#94a3b8">${escapeHtml(state.globals.map.address)}</p><p style="margin:6px 0 0;font-size:.78rem;color:#64748b">${state.globals.map.lat.toFixed(4)}° N, ${state.globals.map.lng.toFixed(4)}° E</p></div>`
    : '';

  const spEnabled =
    Boolean(state.siteSettings.scrollProgressEnabled) || Boolean(scroll.enabled && scroll.progressBar);
  const spPosition = state.siteSettings.scrollProgressPosition === 'bottom' ? 'bottom' : 'top';
  const spHeight = Math.max(2, Math.min(12, Number(state.siteSettings.scrollProgressHeightPx) || 4));
  const spStyle = state.siteSettings.scrollProgressStyle || 'gradient';
  const spColor = sanitizeCssColor(state.siteSettings.scrollProgressColor, modes.light.accent || '#2563eb');
  const progressHtml = spEnabled
    ? `<div class="vsl-scroll-progress is-${spPosition} is-${escapeHtml(spStyle)}" style="--vsl-sp-h:${spHeight}px;--vsl-sp-color:${escapeHtml(spColor)}" aria-hidden="true"></div>${
        state.siteSettings.scrollProgressShowPercent
          ? `<span class="vsl-scroll-pct is-${spPosition}" aria-hidden="true">0%</span>`
          : ''
      }`
    : '';
  const customHeadSanitized = state.siteSettings.customHeadHtml
    ? sanitizeCustomHeadHtml(state.siteSettings.customHeadHtml).sanitized
    : '';
  const vQuery = docOpts?.buildStamp ? `?v=${encodeURIComponent(docOpts.buildStamp)}` : '';
  const searchSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
  const sunSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
  const moonSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
  const themeToggleHtml = modes.allowThemeToggle
    ? `<button type="button" class="vsl-theme-toggle" data-vsl-site-theme-toggle="true" aria-pressed="false" aria-label="Switch color theme" title="Toggle light and dark theme"><span class="vsl-icon-moon">${moonSvg}</span><span class="vsl-icon-sun">${sunSvg}</span><span class="vsl-theme-label">Dark</span></button>`
    : '';
  const searchBootstrapTag =
    searchEnabled && docOpts?.searchIndexJson
      ? `<script type="application/json" id="vsl-search-bootstrap">${docOpts.searchIndexJson}</script>`
      : '';
  const pluginInjections = buildSitePluginInjections(
    state,
    depthPrefix,
    docOpts?.pageContext || { kind: 'page', slug: '' },
    docOpts?.mapAssetUrl
  );

  const siteActionsInnerHtml = `${searchEnabled ? `<div class="vsl-search-box">
          <input type="search" class="search-input" placeholder="Search site... (/)" aria-label="Search website" data-vsl-search-input="true" autocomplete="off" />
          <button type="button" class="vsl-search-btn" data-vsl-search-submit="true" aria-label="Launch website search" title="Search">${searchSvg}</button>
          <div class="vsl-search-results" data-vsl-search-results="true" role="region" aria-label="Search results"></div>
        </div>` : ''}${themeToggleHtml}${!storeHidden ? `<a class="btn" href="${depthPrefix}store.html">Store</a>` : ''}`;

  const useRadixTopMenu = state.siteSettings.topMenuStyle === 'radix-reka';
  const siteHeaderHtml = useRadixTopMenu
    ? `<header class="site-header">${renderMainMenuStaticHtml(
        {
          ...(state.siteSettings.topMenuConfig || {}),
          brandLabel: state.siteSettings.topMenuConfig?.brandLabel || state.siteSettings.siteName,
          brandHref: 'index.html',
          syncFromCmsMenu: state.siteSettings.topMenuConfig?.syncFromCmsMenu !== false,
          showBrand: state.siteSettings.topMenuConfig?.showBrand !== false,
        },
        {
          blockId: 'cms-top-menu',
          menus: state.menus,
          pages: state.pages,
          posts: state.posts,
          categories: state.categories,
          siteSettings: state.siteSettings,
          relativePrefix: depthPrefix,
          isSiteHeader: true,
          extraActionsHtml: `<div class="site-actions">${siteActionsInnerHtml}</div>`,
        }
      )}</header>`
    : `<header class="site-header">
    <div class="container row">
      <a class="brand" href="${depthPrefix}index.html">${escapeHtml(state.siteSettings.siteName)}</a>
      <nav${useMegaMenuMorph ? ' class="vsl-mega-nav" data-vsl-mega-nav="true"' : ''} aria-label="Primary navigation">${navLinks}${searchEnabled ? `<a href="${depthPrefix}search.html">Search</a>` : ''}${megaStageHtml}</nav>
      <div class="site-actions">
        ${siteActionsInnerHtml}
      </div>
    </div>
  </header>`;

  const pageLoaderHtml = shouldRenderPageLoaderForKind(
    state.siteSettings.pageLoader,
    docOpts?.pageContext?.kind
  )
    ? renderPageLoaderOverlayHtml(state.siteSettings.pageLoader)
    : '';

  const html = `<!doctype html>
<html lang="${escapeHtml(state.siteSettings.language || 'en')}" data-depth="${escapeHtml(depthPrefix)}" data-default-theme="${escapeHtml(modes.colorModeDefault)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="${escapeHtml(modes.light.canvas)}" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="generator" content="Verselio Flat-File CMS" />
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(state.siteSettings.siteName)} RSS" href="${depthPrefix}rss.xml" />
  <link rel="alternate" type="application/feed+json" title="${escapeHtml(state.siteSettings.siteName)} JSON Feed" href="${depthPrefix}feed.json" />
  <script src="${depthPrefix}assets/theme-init.js${vQuery}"></script>
  <link rel="stylesheet" href="${depthPrefix}assets/style.css${vQuery}" />
  ${customHeadSanitized}
</head>
<body>
  ${pageLoaderHtml}
  <a class="vsl-skip-link" href="#main-content">Skip to content</a>
  ${progressHtml}
  ${pluginInjections.topTickerHtml}
  ${siteHeaderHtml}
  <main id="main-content" class="container">
    ${bodyHtml}
  </main>
  <footer class="site-footer">
    <div class="container">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:32px;margin-bottom:32px">
        ${footerCols}
        ${mapHtml}
      </div>
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;border-top:1px solid rgba(255,255,255,.12);padding-top:20px;font-size:.85rem;color:#94a3b8">
        <span>${escapeHtml(state.globals.copyrightText)}</span>
        <span>${socialHtml}</span>
      </div>
    </div>
  </footer>
  ${pluginInjections.bottomTickerHtml}
  ${pluginInjections.topToPageHtml}
  ${pluginInjections.popupsHtml}
  ${searchBootstrapTag}
  <script src="${depthPrefix}assets/site-fx.js${vQuery}" defer></script>${
    docOpts?.hasThreeJsScene
      ? `\n  <script type="module" src="${depthPrefix}assets/three-scenes.js${vQuery}"></script>`
      : ''
  }${
    docOpts?.hasAudioReader
      ? `\n  <script type="module" src="${depthPrefix}assets/audio-readers.js${vQuery}"></script>`
      : ''
  }${
    docOpts?.hasMusicAnimator
      ? `\n  <script src="${depthPrefix}assets/music-animator.js${vQuery}" defer></script>`
      : ''
  }
</body>
</html>`;

  return state.cmsSettings.minifyStaticHtml ? optimizeHtml(html) : html;
}

export interface StaticBuildSummary {
  builtAt: string;
  vaultVersion: number;
  fileCount: number;
  publishedPostsCount: number;
  publishedPagesCount: number;
  enabledPluginIds: string[];
  usedBlockTypes: string[];
  nestedBlocksCount: number;
  cssBytes: number;
  jsBytes: number;
}

export interface StaticBuildArtifacts {
  files: Record<string, string>;
  zipBuffer: Buffer;
  summary: StaticBuildSummary;
}

export async function buildStaticSiteZip(
  state: CmsStateBundle,
  publicBuildDir?: string,
  vaultVersion = Date.now()
): Promise<StaticBuildArtifacts> {
  const zip = new JSZip();
  const files: Record<string, string> = {};
  const deepAudit = analyzeDeepVaultExport(state);

  const addText = (relPath: string, content: string) => {
    files[relPath] = content;
    zip.file(relPath, content);
    if (publicBuildDir) {
      const target = path.resolve(publicBuildDir, relPath);
      if (target.startsWith(path.resolve(publicBuildDir) + path.sep)) {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, content, 'utf8');
      }
    }
  };

  // Copy local generated & uploaded images into assets/media/
  const copiedMedia = new Set<string>();
  const mapAssetUrl = (url: string, depthPrefix = ''): string => {
    if (!url) return '';
    const demoAudioId = resolveDemoAudioIdFromUrl(url);
    if (demoAudioId) {
      const spec = DEMO_AUDIO_SPECS[demoAudioId];
      if (!copiedMedia.has(spec.filename)) {
        const bin = getDemoAudioBuffer(demoAudioId);
        zip.file(`assets/media/${spec.filename}`, bin);
        if (publicBuildDir) {
          const outAudio = path.resolve(publicBuildDir, 'assets', 'media', spec.filename);
          fs.mkdirSync(path.dirname(outAudio), { recursive: true });
          fs.writeFileSync(outAudio, bin);
        }
        copiedMedia.add(spec.filename);
      }
      return `${depthPrefix}assets/media/${spec.filename}`;
    }
    if (url.trim() === '/api/media/demo-lottie') {
      const fname = 'orbital-pulse.lottie.json';
      if (!copiedMedia.has(fname)) {
        const jsonBuf = Buffer.from(JSON.stringify(SAMPLE_LOTTIE_ORBIT_JSON), 'utf8');
        zip.file(`assets/media/${fname}`, jsonBuf);
        if (publicBuildDir) {
          const outLottie = path.resolve(publicBuildDir, 'assets', 'media', fname);
          fs.mkdirSync(path.dirname(outLottie), { recursive: true });
          fs.writeFileSync(outLottie, jsonBuf);
        }
        copiedMedia.add(fname);
      }
      return `${depthPrefix}assets/media/${fname}`;
    }
    const workspaceMediaDirs = publicBuildDir
      ? [path.resolve(publicBuildDir, '..', 'data', 'media')]
      : [];
    const diskPath = resolveDiskMediaPath(url, workspaceMediaDirs);
    if (diskPath) {
      const fname = path.basename(diskPath);
      if (!copiedMedia.has(fname)) {
        const bin = fs.readFileSync(diskPath);
        zip.file(`assets/media/${fname}`, bin);
        if (publicBuildDir) {
          const outImg = path.resolve(publicBuildDir, 'assets', 'media', fname);
          fs.mkdirSync(path.dirname(outImg), { recursive: true });
          fs.writeFileSync(outImg, bin);
        }
        copiedMedia.add(fname);
      }
      return `${depthPrefix}assets/media/${fname}`;
    }
    return url;
  };

  const buildStamp = Date.now().toString(36);
  addText('assets/theme-init.js', buildThemeInitScript());
  addText('assets/style.css', buildStaticStylesheet(state));
  addText('assets/site-fx.js', buildStaticRuntimeScript(state, (u) => mapAssetUrl(u, '')));

  // Bundle self-hosted Three.js ES modules ONLY when published content uses threejs_scene
  if (deepAudit.manifest.hasThreeJsScene) {
    let threeDir = path.resolve(process.cwd(), 'node_modules', 'three', 'build');
    try {
      const localReq = createRequire(import.meta.url);
      const resolvedModule = localReq.resolve('three/build/three.module.js');
      if (resolvedModule) {
        threeDir = path.dirname(resolvedModule);
      }
    } catch {
      // Fallback to cwd node_modules/three/build
    }
    const threeFiles = ['three.module.js', 'three.core.js'];
    for (const fname of threeFiles) {
      const srcPath = path.join(threeDir, fname);
      if (fs.existsSync(srcPath)) {
        const bin = fs.readFileSync(srcPath);
        zip.file(`assets/${fname}`, bin);
        files[`assets/${fname}`] = '[three-esm-module]';
        if (publicBuildDir) {
          const outPath = path.resolve(publicBuildDir, 'assets', fname);
          fs.mkdirSync(path.dirname(outPath), { recursive: true });
          fs.writeFileSync(outPath, bin);
        }
      }
    }
    const customThreeScenes = extractCustomThreeJsScenesFromState(state);
    addText('assets/three-scenes.js', buildThreeJsStaticModuleJs(customThreeScenes));
  }

  // Bundle self-hosted WaveSurfer.js ES module ONLY when published content uses audio_reader
  if (deepAudit.manifest.hasAudioReader) {
    let waveSrcPath = path.resolve(
      process.cwd(),
      'node_modules',
      'wavesurfer.js',
      'dist',
      'wavesurfer.esm.js'
    );
    try {
      const localReq = createRequire(import.meta.url);
      const resolvedWave = localReq.resolve('wavesurfer.js/dist/wavesurfer.esm.js');
      if (resolvedWave) {
        waveSrcPath = resolvedWave;
      }
    } catch {
      // Fallback to cwd node_modules/wavesurfer.js/dist/wavesurfer.esm.js
    }
    if (fs.existsSync(waveSrcPath)) {
      const bin = fs.readFileSync(waveSrcPath);
      zip.file('assets/wavesurfer.esm.js', bin);
      files['assets/wavesurfer.esm.js'] = '[wavesurfer-esm-module]';
      if (publicBuildDir) {
        const outPath = path.resolve(publicBuildDir, 'assets', 'wavesurfer.esm.js');
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, bin);
      }
    }
    addText('assets/audio-readers.js', buildAudioReaderStaticModuleJs());
  }

  // Bundle self-hosted strict-CSP Music Animator runtime ONLY when published content uses music_animator
  if (deepAudit.manifest.hasMusicAnimator) {
    addText('assets/music-animator.js', buildMusicAnimatorStaticJs());
  }

  // Bundle self-hosted p5.js + p5.webgpu.js libraries & strict-CSP external sketch files ONLY when published content uses p5js
  if (deepAudit.manifest.hasP5js) {
    const p5Roots = [process.env.VERSELIO_ASSETS_ROOT, process.cwd()].filter((r): r is string => Boolean(r));
    const resolveP5LibFile = (filename: 'p5.min.js' | 'p5.webgpu.min.js'): string | null => {
      const candidates: string[] = [];
      for (const root of p5Roots) {
        candidates.push(path.resolve(root, 'dist', 'vendor', filename));
        candidates.push(path.resolve(root, 'public', 'vendor', filename));
        candidates.push(path.resolve(root, 'node_modules', 'p5', 'lib', filename));
      }
      try {
        const localReq = createRequire(import.meta.url);
        const pkgEntry = localReq.resolve('p5');
        candidates.push(path.resolve(path.dirname(pkgEntry), '..', 'lib', filename));
      } catch {
        // Fallback to candidates above
      }
      return candidates.find((p) => fs.existsSync(p)) || null;
    };

    for (const libName of ['p5.min.js', 'p5.webgpu.min.js'] as const) {
      const srcPath = resolveP5LibFile(libName);
      if (srcPath) {
        const bin = fs.readFileSync(srcPath);
        zip.file(`assets/${libName}`, bin);
        files[`assets/${libName}`] = `[${libName}]`;
        if (publicBuildDir) {
          const outPath = path.resolve(publicBuildDir, 'assets', libName);
          fs.mkdirSync(path.dirname(outPath), { recursive: true });
          fs.writeFileSync(outPath, bin);
        }
      }
    }
    const publishedEntries = [...state.posts, ...state.pages].filter(
      (e) => e.status === 'published' && !e.hidden && e.editorMode === 'blocks'
    );
    const p5Files = collectP5jsExportFiles(
      publishedEntries.map(
        (e) => (e.blocks || []) as Array<{ type: string; data?: Record<string, unknown> }>
      )
    );
    for (const [relPath, fileContent] of Object.entries(p5Files)) {
      addText(relPath, fileContent);
    }
  }

  // Webserver compatibility configs (Apache, Nginx, Caddy, IIS, Netlify/Cloudflare)
  const serverConfigs = generateWebServerConfigs(state);
  for (const [fname, content] of Object.entries(serverConfigs)) {
    addText(fname, content);
  }

  // RSS, JSON Feed 1.1, Sitemap, Robots, Search Index
  addText('rss.xml', generateRssXml(state));
  addText(
    'feed.json',
    JSON.stringify(
      buildJsonFeed11(state, { resolveAssetUrl: (u) => mapAssetUrl(u, '') }),
      null,
      2
    )
  );
  addText('sitemap.xml', generateSitemapXml(state));
  addText('robots.txt', state.siteSettings.robotsTxt);

  const searchEnabled = state.siteSettings.searchEnabled !== false;
  const storeHidden = Boolean(state.siteSettings.storeHidden);
  const publishedPosts = sortPostsByOrder(state.posts).filter((p) => p.status === 'published' && !p.hidden);
  const publishedPages = state.pages.filter((p) => p.status === 'published' && !p.hidden);
  const searchIndex = searchEnabled
    ? [
        ...publishedPosts.map((p) => ({
          title: p.title,
          url: `posts/${safeExportSlug(p.slug, p.id)}.html`,
          excerpt: p.excerpt,
          content: extractEntrySearchText(p),
          tags: p.tags,
          type: 'post',
        })),
        ...publishedPages
          .filter((p) => !p.is404)
          .map((p) => ({
            title: p.title,
            url: p.slug === 'index' ? 'index.html' : `${safeExportSlug(p.slug, p.id)}.html`,
            excerpt: p.excerpt,
            content: extractEntrySearchText(p),
            tags: p.tags,
            type: 'page',
          })),
        ...(!storeHidden
          ? state.products
              .filter((pr) => pr.active)
              .map((pr) => ({
                title: pr.title,
                url: 'store.html',
                excerpt: `$${pr.price.toFixed(2)} ${pr.currency} — ${pr.description}`,
                content: `${pr.title} ${pr.description} ${(pr.sizes || []).join(' ')}`,
                tags: pr.sizes,
                type: 'store',
              }))
          : []),
        ...(state.galleries || []).map((g) => ({
          title: g.name,
          url: 'index.html',
          excerpt: g.description || `${g.mediaIds.length} curated images`,
          content: `${g.name} ${g.description || ''} ${(g.tags || []).join(' ')}`,
          tags: g.tags,
          type: 'gallery',
        })),
      ]
    : [];
  if (searchEnabled) {
    addText('search-index.json', JSON.stringify(searchIndex));
  }
  const searchIndexInlineJson = searchEnabled ? safeInlineJson(searchIndex) : undefined;
  const docOpts = {
    searchIndexJson: searchIndexInlineJson,
    buildStamp,
    mapAssetUrl,
    hasThreeJsScene: deepAudit.manifest.hasThreeJsScene,
    hasAudioReader: deepAudit.manifest.hasAudioReader,
    hasMusicAnimator: deepAudit.manifest.hasMusicAnimator,
  };
  const searchIconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;

  // Dedicated Website Search Page (only emitted when search feature is enabled)
  if (searchEnabled) {
    addText(
      'search.html',
      buildHtmlDocument(
        state,
        `Search — ${state.siteSettings.siteName}`,
        `Search articles, pages${storeHidden ? '' : ', store editions,'} and galleries on ${state.siteSettings.siteName}.`,
        `<section><h1>Search Website</h1><p class="meta">Instant client-side flat-file search with zero cookies and zero tracking.</p><div class="vsl-page-search-row"><input type="search" class="search-input" placeholder="Type keywords, tags, or topics..." aria-label="Full site search" data-vsl-page-search-input="true" /><button type="button" class="vsl-page-search-submit" data-vsl-page-search-submit="true" aria-label="Run search">${searchIconSvg}<span>Search</span></button></div><div class="vsl-search-filters"><button type="button" class="vsl-filter-btn active" data-vsl-search-filter="all">All</button><button type="button" class="vsl-filter-btn" data-vsl-search-filter="post">Posts</button><button type="button" class="vsl-filter-btn" data-vsl-search-filter="page">Pages</button>${!storeHidden ? '<button type="button" class="vsl-filter-btn" data-vsl-search-filter="store">Store</button>' : ''}<button type="button" class="vsl-filter-btn" data-vsl-search-filter="gallery">Galleries</button></div><div data-vsl-page-search-results="true"></div></section>`,
        '',
        { ...docOpts, pageContext: { kind: 'search', slug: 'search' } }
      )
    );
  }

  const activeTheme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const scrollCfg = normalizeScrollEffects(activeTheme?.scrollEffects);
  const cardCfg = normalizePostCardDesign(activeTheme?.postCardDesign);
  const revealAttr =
    scrollCfg.enabled && scrollCfg.defaultReveal !== 'none'
      ? ` data-vsl-scroll="${escapeHtml(scrollCfg.defaultReveal)}"`
      : '';
  const mediaByUrl = new Map(state.media.map((m) => [m.url, m]));
  const authorsById = new Map(state.authors.map((a) => [a.id, a]));
  const siteBase = state.siteSettings.siteUrl.replace(/\/$/, '');

  // Index Page
  const lead = publishedPosts[0];
  const leadMediaFx = lead?.heroImage ? mediaByUrl.get(lead.heroImage)?.effects : undefined;
  const leadFilter = leadMediaFx ? buildImageFilterCss(leadMediaFx) : 'none';
  const leadClip = leadMediaFx ? buildGeometricClipPath(leadMediaFx.geometricMask) : 'none';
  const leadStyle = [
    leadFilter !== 'none' ? `filter:${leadFilter}` : '',
    leadClip !== 'none' ? `clip-path:${leadClip}` : '',
  ]
    .filter(Boolean)
    .join(';');
  const leadSlug = lead ? safeExportSlug(lead.slug, lead.id) : '';
  const leadParallax = lead?.heroParallax?.enabled ? normalizeHeroParallax(lead.heroParallax) : null;
  const leadParallaxAttrs = leadParallax
    ? ` data-vsl-parallax="true" data-parallax-intensity="${leadParallax.intensity}" data-parallax-dir="${escapeHtml(leadParallax.direction)}" data-parallax-scale="${leadParallax.scale}"`
    : ' data-vsl-parallax="true"';
  const heroHtml = lead
    ? `<section class="hero"${revealAttr}><div><p class="meta">Featured Essay · ${escapeHtml(lead.monthFolder)}</p><h1>${escapeHtml(lead.title)}</h1><p>${escapeHtml(lead.excerpt)}</p><a class="btn" href="posts/${escapeHtml(leadSlug)}.html">Read Essay</a></div>${lead.heroImage ? `<div class="vsl-fx-wrap${leadParallax ? ' vsl-hero-parallax-stage' : ''}" style="margin-bottom:0"><img src="${escapeHtml(mapAssetUrl(lead.heroImage))}" alt="${escapeHtml(lead.title)}" fetchpriority="high" decoding="async"${leadParallaxAttrs}${leadStyle ? ` style="${escapeHtml(leadStyle)}"` : ''} /></div>` : ''}</section>`
    : '';

  const isDiagonalCard = cardCfg.layout === 'diagonal-split' || cardCfg.layout === 'diagonal-dark';
  const isHorizontalCard =
    cardCfg.layout === 'horizontal-left' || cardCfg.layout === 'horizontal-right' || isDiagonalCard;
  const isOverlayCard = cardCfg.layout === 'overlay' || cardCfg.layout === 'numbered-cover';
  const isNumberedCard = cardCfg.layout === 'numbered-cover';
  const isKnockoutCard = cardCfg.layout === 'inset-knockout';
  const isMaterialAvatarCard = cardCfg.layout === 'material-avatar';
  const isTeaserThumbCard = cardCfg.layout === 'teaser-thumb';
  const isMirrorCard = cardCfg.layout === 'mirror-reflect';
  const isFlipCard = isFlipFlopAnimation(cardCfg.animation);

  const tiltAttr =
    !isFlipCard &&
    (cardCfg.effect3d === 'tilt-subtle' ||
      cardCfg.effect3d === 'tilt-deep' ||
      cardCfg.effect3d === 'parallax-depth')
      ? ` data-vsl-tilt="${escapeHtml(cardCfg.effect3d)}"`
      : '';
  const parallaxCardCls =
    !isFlipCard && cardCfg.effect3d === 'parallax-depth' ? ' vsl-3d-parallax-depth' : '';
  const anchorSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>`;
  const heartSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`;
  const safeCssBgUrl = (rawUrl: string): string => {
    const cleaned = sanitizeMediaUrl(rawUrl).replace(/["'()\\<>]/g, '');
    return cleaned ? `url('${escapeHtml(cleaned)}')` : 'none';
  };

  const postCards = publishedPosts
    .map((p, idx) => {
      const pSlug = safeExportSlug(p.slug, p.id);
      const mappedHero = p.heroImage ? mapAssetUrl(p.heroImage) : '';
      const mediaFx = p.heroImage ? mediaByUrl.get(p.heroImage)?.effects : undefined;
      const fx = mediaFx ? buildImageFilterCss(mediaFx) : 'none';
      const clip = mediaFx ? buildGeometricClipPath(mediaFx.geometricMask) : 'none';
      const imgStyle = [
        fx !== 'none' ? `filter:${fx}` : '',
        clip !== 'none' ? `clip-path:${clip}` : '',
      ]
        .filter(Boolean)
        .join(';');
      const delayAttr = scrollCfg.enabled ? ` data-vsl-delay="${Math.min(360, idx * scrollCfg.staggerMs)}"` : '';
      const author = authorsById.get(p.authorId);
      const authorName = author?.name || 'Editorial';
      const authorInitials = authorName
        .split(/\s+/)
        .map((w) => w[0] || '')
        .join('')
        .slice(0, 2)
        .toUpperCase();
      const metaParts: string[] = [];
      if (cardCfg.showDate) metaParts.push(escapeHtml(p.monthFolder));
      if (cardCfg.showAuthor) metaParts.push(escapeHtml(authorName));
      if (cardCfg.showReadingTime) metaParts.push(`${estimateReadingMinutes(p)} min read`);

      const altReverseCls =
        isDiagonalCard &&
        (cardCfg.imageShape === 'diagonal-right' ? idx % 2 === 0 : idx % 2 === 1)
          ? ' vsl-alt-reverse'
          : '';

      const topOrnament =
        cardCfg.accentOrnament === 'top-bar' && !isOverlayCard && !isMirrorCard
          ? `<div class="vsl-card-ornament-top" aria-hidden="true"></div>`
          : '';
      const bottomOrnament =
        cardCfg.accentOrnament === 'bottom-bar' && !isOverlayCard && !isMirrorCard
          ? `<div class="vsl-card-ornament-bottom" aria-hidden="true"></div>`
          : '';
      const cornerIdx =
        cardCfg.accentOrnament === 'corner-index' && !isNumberedCard
          ? `<span class="vsl-card-index">${String(idx + 1).padStart(2, '0')}</span>`
          : '';
      const glareHtml =
        !isFlipCard && cardCfg.specularGlare && cardCfg.effect3d !== 'none'
          ? `<div class="vsl-card-glare" aria-hidden="true"></div>`
          : '';
      const cardLinkEnabled = cardCfg.enableCardLink !== false;
      const cardImgRaw = mappedHero
        ? `<img src="${escapeHtml(mappedHero)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async"${imgStyle ? ` style="${escapeHtml(imgStyle)}"` : ''} />`
        : '';
      const cardImgRendered =
        cardImgRaw && cardCfg.autoParallax?.enabled
          ? wrapImgWithAutoParallax(cardImgRaw, cardCfg.autoParallax)
          : cardImgRaw;
      const mediaHtml =
        mappedHero && !isTeaserThumbCard
          ? cardLinkEnabled
            ? `<a class="vsl-card-media" href="posts/${escapeHtml(pSlug)}.html">${cardImgRendered}</a>`
            : `<div class="vsl-card-media">${cardImgRendered}</div>`
          : '';
      const sepHtml =
        cardCfg.separatorStyle !== 'none' &&
        !isOverlayCard &&
        !isMirrorCard &&
        !isKnockoutCard &&
        !isHorizontalCard &&
        !isTeaserThumbCard &&
        mappedHero
          ? `<div class="vsl-card-sep vsl-card-sep-${escapeHtml(cardCfg.separatorStyle)}" aria-hidden="true"></div>`
          : '';

      const baseAvg = typeof p.ratingAvg === 'number' ? p.ratingAvg : 0;
      const baseCount = typeof p.ratingCount === 'number' ? p.ratingCount : 0;
      const likesCount = typeof p.likesCount === 'number' ? p.likesCount : 0;

      const starsHtml = cardCfg.showStarVoting
        ? `<div class="vsl-card-stars" data-vsl-stars="true" data-post-id="${escapeHtml(p.id)}" data-avg="${baseAvg.toFixed(1)}" data-count="${baseCount}" aria-label="Rate ${escapeHtml(p.title)}">${[1, 2, 3, 4, 5]
            .map(
              (s) =>
                `<button type="button" class="vsl-star-btn${s <= Math.round(baseAvg) ? ' active' : ''}" data-star="${s}" aria-label="Vote ${s} star${s > 1 ? 's' : ''}">★</button>`
            )
            .join('')}<span class="vsl-star-score">${baseAvg.toFixed(1)} (${baseCount})</span></div>`
        : cardLinkEnabled
          ? `<a style="color:var(--vsl-card-accent,var(--accent));font-weight:600;text-decoration:none;font-size:.86rem" href="posts/${escapeHtml(pSlug)}.html">Read article →</a>`
          : '';

      const heartBtnHtml = cardCfg.showHeartLike
        ? `<button type="button" class="vsl-heart-btn" data-vsl-heart-btn="true" data-post-id="${escapeHtml(p.id)}" data-likes="${likesCount}" aria-pressed="false" aria-label="Like ${escapeHtml(p.title)}" title="Like this post">${heartSvg}<span class="vsl-heart-count">${likesCount}</span></button>`
        : '';

      const canonicalPostUrl = `${siteBase}/posts/${encodeURIComponent(pSlug)}.html`;
      const copyBtnHtml = cardCfg.showCopyLink
        ? `<button type="button" class="vsl-copy-link-btn" data-vsl-copy-link="${escapeHtml(canonicalPostUrl)}" aria-label="Copy link to ${escapeHtml(p.title)}" title="Copy post link">${anchorSvg}<span>Link</span></button>`
        : '';

      const flipBtnHtml = isFlipCard
        ? `<button type="button" class="vsl-flip-toggle-btn" data-vsl-flip-toggle="true" aria-label="Flip ${escapeHtml(p.title)}">Flip</button>`
        : '';

      const rightActions = [flipBtnHtml, heartBtnHtml, copyBtnHtml].filter(Boolean).join('');
      const rightWrap = rightActions ? `<div style="display:inline-flex;align-items:center;gap:6px">${rightActions}</div>` : '';

      const cardCopyHtml = cardCfg.showFullContent
        ? `<div class="vsl-card-full-content">${
            p.paywall.enabled
              ? `<p>${escapeHtml(p.paywall.previewExcerpt || p.excerpt)}</p>`
              : p.captcha?.enabled
                ? `<p>${escapeHtml(p.excerpt)}</p><p class="meta">Human verification required — open post to view full content.</p>`
                : renderEntryBodyHtml(p, state.animations, state.galleries, state.media, {
                    resolveAssetUrl: (u) => mapAssetUrl(u, ''),
                    publishedPosts,
                    authors: state.authors,
                    categories: state.categories,
                    pollLedger: state.pollLedger,
                    relativePrefix: '',
                  })
          }</div>`
        : `<p class="vsl-card-excerpt">${escapeHtml(p.excerpt)}</p>`;

      const cleanCardTags = (p.tags || []).map((t) => String(t || '').trim()).filter(Boolean);
      const renderCardTagChip = (t: string) =>
        searchEnabled
          ? `<a class="vsl-tag-chip" href="search.html?q=${encodeURIComponent(t)}">#${escapeHtml(t)}</a>`
          : `<span class="vsl-tag-chip">#${escapeHtml(t)}</span>`;
      const cardTagsHtml =
        cardCfg.showTags && cleanCardTags.length > 0
          ? `<div class="vsl-card-tags" aria-label="Post tags">${cleanCardTags.map(renderCardTagChip).join('')}</div>`
          : '';

      // Special mode: Customizable Background Video Post Card (looping muted video, zero player controls)
      const videoBg = cardCfg.videoBackground?.enabled
        ? normalizeVideoBackgroundConfig(cardCfg.videoBackground)
        : null;
      if (videoBg?.enabled) {
        const mappedVideoSrc = videoBg.videoUrl ? sanitizeMediaUrl(mapAssetUrl(videoBg.videoUrl, '')) : '';
        const mappedPoster = videoBg.posterUrl
          ? sanitizeMediaUrl(mapAssetUrl(videoBg.posterUrl, ''))
          : mappedHero
            ? sanitizeMediaUrl(mappedHero)
            : '';
        const posterAttr = mappedPoster && mappedPoster !== '#' ? ` poster="${escapeHtml(mappedPoster)}"` : '';
        const bgMediaHtml =
          mappedVideoSrc && mappedVideoSrc !== '#'
            ? `<video class="vsl-card-bg-video" src="${escapeHtml(mappedVideoSrc)}"${posterAttr} autoplay loop muted playsinline disablepictureinpicture tabindex="-1" aria-hidden="true"></video>`
            : mappedPoster && mappedPoster !== '#'
              ? `<img class="vsl-card-bg-video" src="${escapeHtml(mappedPoster)}" alt="" aria-hidden="true" loading="lazy" decoding="async" />`
              : '';
        const vMetaHtml =
          videoBg.showMeta && metaParts.length > 0
            ? `<div class="vsl-card-video-meta">${metaParts.join(' · ')}</div>`
            : '';
        const vTitleHtml = videoBg.showTitle
          ? cardLinkEnabled
            ? `<h3 class="vsl-card-title"><a href="posts/${escapeHtml(pSlug)}.html">${escapeHtml(p.title)}</a></h3>`
            : `<h3 class="vsl-card-title">${escapeHtml(p.title)}</h3>`
          : '';
        const vContentHtml = videoBg.showContent
          ? `<p class="vsl-card-excerpt">${escapeHtml(p.excerpt)}</p>`
          : '';
        const vTagsHtml =
          videoBg.showTags && cleanCardTags.length > 0
            ? `<div class="vsl-card-tags" aria-label="Post tags">${cleanCardTags.map(renderCardTagChip).join('')}</div>`
            : '';
        const vFooterHtml = videoBg.showFooterActions
          ? `<div class="vsl-card-footer">${starsHtml}${rightWrap}</div>`
          : '';
        const vOverlayBody =
          videoBg.contentPosition === 'space-between'
            ? `<div class="vsl-card-video-content-stack">${vMetaHtml}${vTagsHtml}</div><div class="vsl-card-video-content-stack">${vTitleHtml}${vContentHtml}${vFooterHtml}</div>`
            : `${vMetaHtml}${vTitleHtml}${vContentHtml}${vTagsHtml}${vFooterHtml}`;
        return `<article class="vsl-post-card vsl-video-bg-card${parallaxCardCls}"${tiltAttr}${revealAttr}${delayAttr}>${bgMediaHtml}<div class="vsl-card-video-scrim" aria-hidden="true"></div>${glareHtml}<div class="vsl-card-video-overlay">${vOverlayBody}</div></article>`;
      }

      // Special layout: Inset Knockout Panel
      let cardInnerHtml: string;
      if (isKnockoutCard) {
        const bgRule = mappedHero ? `background-image:${safeCssBgUrl(mappedHero)}` : '';
        const knockoutTitleInner = cardLinkEnabled
          ? `<a href="posts/${escapeHtml(pSlug)}.html" style="color:inherit;text-decoration:none">${escapeHtml(p.title)}</a>`
          : escapeHtml(p.title);
        cardInnerHtml = `${mediaHtml}<div class="vsl-knockout-panel"><h3 class="vsl-knockout-title" style="${bgRule}">${knockoutTitleInner}</h3>${cardCopyHtml}${cardTagsHtml}<div class="vsl-card-footer">${starsHtml}${rightWrap}</div></div>`;
      } else {
        const materialHeadHtml = isMaterialAvatarCard
          ? `<div class="vsl-material-head"><span class="vsl-material-avatar" aria-hidden="true">${escapeHtml(authorInitials)}</span><div><div style="font-weight:700;font-size:.82rem">${escapeHtml(authorName)}</div><div class="meta" style="font-size:.72rem">${escapeHtml(p.monthFolder)}</div></div></div>`
          : '';
        const teaserTitleHtml = cardLinkEnabled
          ? `<h3 class="vsl-card-title"><a href="posts/${escapeHtml(pSlug)}.html">${escapeHtml(p.title)}</a></h3>`
          : `<h3 class="vsl-card-title">${escapeHtml(p.title)}</h3>`;
        const teaserThumbHtml = mappedHero
          ? cardLinkEnabled
            ? `<a class="vsl-teaser-thumb" href="posts/${escapeHtml(pSlug)}.html"><img src="${escapeHtml(mappedHero)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async" /></a>`
            : `<div class="vsl-teaser-thumb"><img src="${escapeHtml(mappedHero)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async" /></div>`
          : '';
        const teaserTopHtml = isTeaserThumbCard
          ? `<div class="vsl-teaser-top"><div style="min-width:0;flex:1">${teaserTitleHtml}<div class="meta">${escapeHtml(cleanCardTags[0] || p.monthFolder)}</div></div>${teaserThumbHtml}</div>`
          : '';
        const diagonalBarHtml = isDiagonalCard
          ? `<div class="vsl-card-accent-bar-inline" aria-hidden="true"></div>`
          : '';
        const bodyTitleHtml = isTeaserThumbCard
          ? ''
          : cardLinkEnabled
            ? `<h3 class="vsl-card-title"><a href="posts/${escapeHtml(pSlug)}.html">${escapeHtml(p.title)}</a></h3>`
            : `<h3 class="vsl-card-title">${escapeHtml(p.title)}</h3>`;
        cardInnerHtml = `${topOrnament}${cornerIdx}${glareHtml}${materialHeadHtml}${teaserTopHtml}${mediaHtml}${sepHtml}<div class="vsl-card-body">${metaParts.length && !isMaterialAvatarCard ? `<span class="meta">${metaParts.join(' · ')}</span>` : ''}${bodyTitleHtml}${diagonalBarHtml}${cardCopyHtml}${cardTagsHtml}<div class="vsl-card-footer">${starsHtml}${rightWrap}</div></div>${bottomOrnament}`;
      }

      if (isFlipCard) {
        const flipBackTags = cleanCardTags.slice(0, 4).map(renderCardTagChip).join('');
        const flipBackTitle = cardLinkEnabled
          ? `<h3 class="vsl-card-title" style="margin-top:8px"><a href="posts/${escapeHtml(pSlug)}.html">${escapeHtml(p.title)}</a></h3>`
          : `<h3 class="vsl-card-title" style="margin-top:8px">${escapeHtml(p.title)}</h3>`;
        const flipBackCta = cardLinkEnabled
          ? `<a style="color:var(--vsl-card-accent,var(--accent));font-weight:700;text-decoration:none" href="posts/${escapeHtml(pSlug)}.html">Open Article →</a>`
          : `<span></span>`;
        return `<div class="vsl-flip-card" data-flip-trigger="${escapeHtml(cardCfg.flipTrigger || 'hover')}"${revealAttr}${delayAttr}><div class="vsl-flip-inner"><article class="vsl-flip-front vsl-post-card vsl-layout-${escapeHtml(cardCfg.layout)}${altReverseCls}">${cardInnerHtml}</article><div class="vsl-flip-back"><div><div class="meta">${escapeHtml(p.monthFolder)} · ${escapeHtml(authorName)}</div>${flipBackTitle}<p class="vsl-card-excerpt" style="margin-top:8px">${escapeHtml(p.excerpt)}</p>${flipBackTags ? `<div class="vsl-card-tags" style="margin-top:10px">${flipBackTags}</div>` : ''}</div><div class="vsl-card-footer">${flipBackCta}<button type="button" class="vsl-flip-toggle-btn" data-vsl-flip-toggle="true">Front</button></div></div></div></div>`;
      }

      const articleHtml = `<article class="vsl-post-card vsl-layout-${escapeHtml(cardCfg.layout)}${altReverseCls}${parallaxCardCls}"${tiltAttr}${revealAttr}${delayAttr}>${cardInnerHtml}</article>`;

      if (isNumberedCard) {
        return `<div class="vsl-numbered-wrap"><div class="vsl-numbered-index">${String(idx + 1).padStart(2, '0')}</div>${articleHtml}</div>`;
      }

      if (isMirrorCard) {
        const reflBg = mappedHero ? `background-image:${safeCssBgUrl(mappedHero)}` : '';
        return `<div class="vsl-mirror-wrap">${articleHtml}${mappedHero ? `<div class="vsl-mirror-reflection" style="${reflBg}" aria-hidden="true"></div>` : ''}</div>`;
      }

      return articleHtml;
    })
    .join('');

  const renderEntryEndTagsHtml = (entry: PostEntry | PageEntry, depthPrefix: string): string => {
    const enabled =
      typeof entry.showTagsAtEnd === 'boolean'
        ? entry.showTagsAtEnd
        : entry.type === 'post'
          ? state.siteSettings.showTagsAtPostEnd !== false
          : state.siteSettings.showTagsAtPageEnd !== false;
    if (!enabled) return '';
    const cleanTags = (entry.tags || []).map((t) => String(t || '').trim()).filter(Boolean);
    if (cleanTags.length === 0) return '';
    const chips = cleanTags
      .map((t) =>
        searchEnabled
          ? `<a class="vsl-tag-chip" href="${escapeHtml(depthPrefix)}search.html?q=${encodeURIComponent(t)}">#${escapeHtml(t)}</a>`
          : `<span class="vsl-tag-chip">#${escapeHtml(t)}</span>`
      )
      .join('');
    return `<footer class="vsl-entry-tags" aria-label="${entry.type === 'post' ? 'Post tags' : 'Page tags'}"><span class="vsl-entry-tags-label">Tags</span><div class="vsl-entry-tags-list">${chips}</div></footer>`;
  };

  const renderEntryHeroImgHtml = (entry: PostEntry | PageEntry, prefix: string): string => {
    if (!entry.heroImage) return '';
    const src = escapeHtml(mapAssetUrl(entry.heroImage, prefix));
    const alt = escapeHtml(entry.title);
    if (entry.heroParallax?.enabled) {
      const hp = normalizeHeroParallax(entry.heroParallax);
      return `<div class="vsl-hero-parallax-stage"><img src="${src}" alt="${alt}" fetchpriority="high" decoding="async" data-vsl-parallax="true" data-parallax-intensity="${hp.intensity}" data-parallax-dir="${escapeHtml(hp.direction)}" data-parallax-scale="${hp.scale}" style="transform:scale(${hp.scale})" /></div>`;
    }
    return `<img src="${src}" alt="${alt}" fetchpriority="high" decoding="async" style="width:100%;max-height:420px;object-fit:cover;margin-bottom:24px;border-radius:var(--radius,12px)" />`;
  };

  // Render the published Home page (slug === 'index') content directly onto index.html
  const homePage = publishedPages.find((p) => p.slug === 'index');
  let homePageSectionHtml = '';
  if (homePage) {
    const homeHeroImg = renderEntryHeroImgHtml(homePage, '');
    const homeRawBody = renderEntryBodyHtml(homePage, state.animations, state.galleries, state.media, {
      resolveAssetUrl: (u) => mapAssetUrl(u, ''),
      publishedPosts,
      publishedPages,
      menus: state.menus,
      authors: state.authors,
      categories: state.categories,
      pollLedger: state.pollLedger,
      relativePrefix: '',
    });
    const homeEndTags = renderEntryEndTagsHtml(homePage, '');
    const homeBody = buildEntryCaptchaGateHtml(homePage, `${homeRawBody}${homeEndTags}`, homePage.captcha);
    if (homeHeroImg || homeBody.trim()) {
      homePageSectionHtml = `<section class="prose vsl-home-page-content" style="margin:32px 0">${homeHeroImg}${homeBody}</section>`;
    }
  }

  const siteNameTrimmed = (state.siteSettings.siteName || 'Verselio Studio').trim() || 'Verselio Studio';
  const rawHomeMetaTitle = (homePage?.seo.metaTitle || '').trim();
  const homeTitle =
    !rawHomeMetaTitle ||
    (siteNameTrimmed !== 'Verselio Studio' && rawHomeMetaTitle.startsWith('Verselio Studio'))
      ? `${siteNameTrimmed} — ${state.siteSettings.tagline}`
      : rawHomeMetaTitle;

  const useCardStackHome = state.siteSettings.homepagePostDisplay === 'card-stack-roller';
  const homePostsMarkup = useCardStackHome
    ? renderCardStackStaticHtml(
        {
          sourceMode: 'posts',
          surface: 'editorial',
          showPictures: true,
          wheelScrollEnabled: true,
          dragEnabled: true,
          showArrows: true,
          showCounter: true,
          postLimit: 12,
        },
        publishedPosts.map((p) => ({
          ...p,
          heroImage: p.heroImage ? mapAssetUrl(p.heroImage, '') : '',
        })),
        {
          linkBasePrefix: '',
          enablePostLinks: cardCfg.enableCardLink !== false,
        }
      )
    : `<div class="vsl-posts-grid">${postCards}</div>`;

  addText(
    'index.html',
    buildHtmlDocument(
      state,
      homeTitle,
      homePage?.seo.metaDescription || state.siteSettings.seoDefaultDescription,
      `${heroHtml}${homePageSectionHtml}<section><h2>Latest Publications</h2>${homePostsMarkup}</section>`,
      '',
      { ...docOpts, pageContext: { kind: 'homepage', slug: 'index' } }
    )
  );

  // Individual Post Pages (with resolveAssetUrl so gallery/image/flex_gallery/mosaic/timeline images & videos bundle cleanly)
  const postNavRefs = publishedPosts.map((p) => ({
    id: p.id,
    slug: safeExportSlug(p.slug, p.id),
    title: p.title,
    monthFolder: p.monthFolder,
  }));

  for (let postIdx = 0; postIdx < publishedPosts.length; postIdx++) {
    const post = publishedPosts[postIdx];
    const pSlug = safeExportSlug(post.slug, post.id);
    const heroImg = renderEntryHeroImgHtml(post, '../');
    const rawBodyContent = post.paywall.enabled
      ? `<p>${escapeHtml(post.paywall.previewExcerpt || post.excerpt)}</p><aside class="vsl-callout" style="padding:20px;border:1px solid var(--accent);border-radius:var(--radius)"><h3>Premium Edition — $${post.paywall.price.toFixed(2)} ${escapeHtml(post.paywall.currency)}</h3><p>Unlock this publication with PayPal (${escapeHtml(post.paywall.paypalReceiver)}).</p></aside>`
      : renderEntryBodyHtml(post, state.animations, state.galleries, state.media, {
          resolveAssetUrl: (u) => mapAssetUrl(u, '../'),
          publishedPosts,
          publishedPages,
          menus: state.menus,
          authors: state.authors,
          categories: state.categories,
          pollLedger: state.pollLedger,
          relativePrefix: '../',
        });

    const postEndTagsHtml = renderEntryEndTagsHtml(post, '../');
    const gatedPostBody = buildEntryCaptchaGateHtml(
      post,
      `${rawBodyContent}${postEndTagsHtml}`,
      post.captcha
    );
    const navEnabled =
      typeof post.showPostNavigation === 'boolean'
        ? post.showPostNavigation
        : state.siteSettings.postNavigationEnabled !== false;
    const postNavHtml = navEnabled
      ? renderPostNavigationHtml(postNavRefs, postIdx, {
          style: state.siteSettings.postNavigationStyle || 'both',
          showTitles: state.siteSettings.postNavigationShowTitles !== false,
          resolveHref: (entry) => `${entry.slug}.html`,
        })
      : '';
    const postHtml = `<article class="prose"><p class="meta">${escapeHtml(post.monthFolder)}</p><h1>${escapeHtml(post.title)}</h1>${heroImg}${gatedPostBody}</article>${postNavHtml}`;
    addText(
      `posts/${pSlug}.html`,
      buildHtmlDocument(
        state,
        post.seo.metaTitle || `${post.title} — ${state.siteSettings.siteName}`,
        post.seo.metaDescription || post.excerpt,
        postHtml,
        '../',
        { ...docOpts, pageContext: { kind: 'post', slug: post.slug } }
      )
    );
  }

  // Individual Pages + 404.html (hidden pages are never emitted)
  for (const page of publishedPages) {
    if (page.slug === 'index') continue;
    const filename = page.is404 ? '404.html' : `${safeExportSlug(page.slug, page.id)}.html`;
    const pageHeroImg = renderEntryHeroImgHtml(page, '');
    const pageEndTagsHtml = renderEntryEndTagsHtml(page, '');
    const rawPageBody = renderEntryBodyHtml(page, state.animations, state.galleries, state.media, {
      resolveAssetUrl: (u) => mapAssetUrl(u, ''),
      publishedPosts,
      publishedPages,
      menus: state.menus,
      authors: state.authors,
      categories: state.categories,
      pollLedger: state.pollLedger,
      relativePrefix: '',
    });
    const gatedPageBody = buildEntryCaptchaGateHtml(
      page,
      `${rawPageBody}${pageEndTagsHtml}`,
      page.captcha
    );
    const pageHtml = `<article class="prose"><h1>${escapeHtml(page.title)}</h1>${pageHeroImg}${gatedPageBody}</article>`;
    addText(
      filename,
      buildHtmlDocument(
        state,
        page.seo.metaTitle || `${page.title} — ${state.siteSettings.siteName}`,
        page.seo.metaDescription || page.excerpt,
        pageHtml,
        '',
        { ...docOpts, pageContext: { kind: 'page', slug: page.slug } }
      )
    );
  }

  // Interactive Store Data & Store Page (completely omitted when Store is Hidden)
  if (!storeHidden) {
    const activeProducts = state.products.filter((p) => p.active);
    const shopifySafeDomain = state.paymentGateways.shopify?.enabled
      ? sanitizeShopifyDomain(state.paymentGateways.shopify.storeDomain)
      : '';
    const storePublicData = {
      products: activeProducts.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.price,
        currency: p.currency,
        sizes: p.sizes,
        options: p.options,
        stock: p.stock,
        image: mapAssetUrl(p.image),
        isDigital: Boolean(p.isDigital),
        digitalFileName: p.digitalFileName || '',
        digitalFileUrl: p.isDigital && p.digitalFileUrl ? mapAssetUrl(p.digitalFileUrl) : '',
        shopifyVariantId: sanitizeShopifyVariantId(p.shopifyVariantId),
      })),
      coupons: state.coupons
        .filter((c) => c.active)
        .map((c) => ({
          id: c.id,
          code: c.code,
          discountType: c.discountType,
          value: c.value,
          minSubtotal: c.minSubtotal,
          active: c.active,
        })),
      gateways: getEnabledGatewayList(state.paymentGateways),
      shopify:
        state.paymentGateways.shopify?.enabled && shopifySafeDomain
          ? {
              storeDomain: shopifySafeDomain,
              defaultVariantId: sanitizeShopifyVariantId(state.paymentGateways.shopify.defaultVariantId),
              notePrefix: state.paymentGateways.shopify.notePrefix || 'Verselio Store',
            }
          : null,
    };
    addText('store-data.json', JSON.stringify(storePublicData));

    // Interactive Store Page with Variant Selection, Shopping Cart Drawer & 3-Step Payment Modal
    const productCards = activeProducts
      .map((prod) => {
        const defaultSize = prod.sizes[0] || '';
        const defaultOption = prod.options[0] || '';
        const sizeChips = prod.sizes.length
          ? `<div class="vsl-variant-label">Format / Size</div><div class="vsl-variant-row" role="group" aria-label="Select size for ${escapeHtml(prod.title)}">${prod.sizes
              .map(
                (s, i) =>
                  `<button type="button" class="vsl-variant-chip${i === 0 ? ' active' : ''}" data-vsl-size-btn="${escapeHtml(s)}" aria-pressed="${i === 0 ? 'true' : 'false'}">${escapeHtml(s)}</button>`
              )
              .join('')}</div>`
          : '';
        const optionChips = prod.options.length
          ? `<div class="vsl-variant-label">Edition Option</div><div class="vsl-variant-row" role="group" aria-label="Select option for ${escapeHtml(prod.title)}">${prod.options
              .map(
                (o, i) =>
                  `<button type="button" class="vsl-variant-chip${i === 0 ? ' active' : ''}" data-vsl-option-btn="${escapeHtml(o)}" aria-pressed="${i === 0 ? 'true' : 'false'}">${escapeHtml(o)}</button>`
              )
              .join('')}</div>`
          : '';

        return `<article class="card vsl-product-card" data-vsl-product-card="true" data-product-id="${escapeHtml(prod.id)}" data-selected-size="${escapeHtml(defaultSize)}" data-selected-option="${escapeHtml(defaultOption)}">${prod.image ? `<img src="${escapeHtml(mapAssetUrl(prod.image))}" alt="${escapeHtml(prod.title)}" loading="lazy" decoding="async" />` : ''}<span class="vsl-stock-pill" data-vsl-stock-pill="true">${prod.stock > 0 ? `${prod.stock} in stock` : 'Out of stock'}</span><div class="card-body"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><h3 style="margin:0">${escapeHtml(prod.title)}</h3><strong style="white-space:nowrap">$${prod.price.toFixed(2)} ${escapeHtml(prod.currency)}</strong></div><p style="margin:0;font-size:.9rem;opacity:.8">${escapeHtml(prod.description)}</p>${sizeChips}${optionChips}<div class="vsl-product-actions" style="margin-top:auto"><div class="vsl-qty-stepper"><button type="button" data-vsl-card-qty-dec="true" aria-label="Decrease quantity for ${escapeHtml(prod.title)}">−</button><span data-vsl-card-qty="true">1</span><button type="button" data-vsl-card-qty-inc="true" aria-label="Increase quantity for ${escapeHtml(prod.title)}">+</button></div><button type="button" class="vsl-add-btn" data-vsl-add-to-cart="true" aria-label="Add ${escapeHtml(prod.title)} to cart"${prod.stock <= 0 ? ' disabled' : ''}>${prod.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}</button></div></div></article>`;
      })
      .join('');

    const storeBootstrapTag = `<script type="application/json" id="vsl-store-bootstrap">${safeInlineJson(storePublicData)}</script>`;
    const storeBodyHtml = `<section data-vsl-store-root="true">
    <div class="vsl-store-header">
      <div>
        <h1>Studio Store</h1>
        <p class="meta" style="margin:0">Select your preferred format and edition, add items to your cart, and check out securely.</p>
      </div>
      <button type="button" class="vsl-cart-trigger" data-vsl-open-cart="true" aria-label="Open shopping cart">
        <span>Shopping Cart</span>
        <span class="vsl-cart-badge" data-vsl-cart-count="true">0</span>
      </button>
    </div>
    <div class="grid">${productCards}</div>
    <div class="vsl-cart-backdrop" data-vsl-cart-backdrop="true" role="dialog" aria-modal="true" aria-label="Shopping Cart">
      <aside class="vsl-cart-drawer">
        <div class="vsl-drawer-head">
          <strong>Shopping Cart (<span data-vsl-cart-count="true">0</span>)</strong>
          <button type="button" class="vsl-icon-close" data-vsl-close-cart="true" aria-label="Close shopping cart">×</button>
        </div>
        <div class="vsl-drawer-body" data-vsl-cart-body="true"></div>
        <div class="vsl-drawer-foot" data-vsl-cart-foot="true"></div>
      </aside>
    </div>
    <div class="vsl-checkout-backdrop" data-vsl-checkout-backdrop="true" role="dialog" aria-modal="true" aria-label="Store Checkout and Payment">
      <div class="vsl-checkout-modal" data-vsl-checkout-host="true"></div>
    </div>
    ${storeBootstrapTag}
  </section>`;

    addText(
      'store.html',
      buildHtmlDocument(
        state,
        `Store — ${state.siteSettings.siteName}`,
        'Print monographs, portfolios, and editions with shopping cart and multi-gateway checkout.',
        storeBodyHtml,
        '',
        { ...docOpts, pageContext: { kind: 'store', slug: 'store' } }
      )
    );
  }

  // Prune stale generated HTML & feature JSON files from publicBuildDir so deleted/unpublished/hidden entries never linger
  if (publicBuildDir && fs.existsSync(publicBuildDir)) {
    const pruneDir = (dirAbs: string, relPrefix: string) => {
      if (!fs.existsSync(dirAbs)) return;
      for (const entryName of fs.readdirSync(dirAbs)) {
        const isManaged =
          entryName.endsWith('.html') ||
          entryName === 'store-data.json' ||
          entryName === 'search-index.json';
        if (!isManaged) continue;
        const relKey = relPrefix ? `${relPrefix}/${entryName}` : entryName;
        if (!Object.prototype.hasOwnProperty.call(files, relKey)) {
          try {
            fs.unlinkSync(path.join(dirAbs, entryName));
          } catch {
            // ignore unlink race
          }
        }
      }
    };
    pruneDir(publicBuildDir, '');
    pruneDir(path.join(publicBuildDir, 'posts'), 'posts');
  }

  const summary: StaticBuildSummary = {
    builtAt: new Date().toISOString(),
    vaultVersion,
    fileCount: Object.keys(files).length,
    publishedPostsCount: deepAudit.publishedPostsCount,
    publishedPagesCount: deepAudit.publishedPagesCount,
    enabledPluginIds: deepAudit.enabledPlugins.map((p) => p.id),
    usedBlockTypes: deepAudit.manifest.usedBlockTypes,
    nestedBlocksCount: deepAudit.nestedBlocksCount,
    cssBytes: Buffer.byteLength(files['assets/style.css'] || '', 'utf8'),
    jsBytes: Buffer.byteLength(files['assets/site-fx.js'] || '', 'utf8'),
  };

  if (publicBuildDir) {
    try {
      fs.mkdirSync(publicBuildDir, { recursive: true });
      fs.writeFileSync(
        path.join(publicBuildDir, '.verselio-build-meta.json'),
        JSON.stringify(summary, null, 2),
        'utf8'
      );
    } catch {
      // non-fatal metadata write failure
    }
  }

  const zipBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  return { files, zipBuffer, summary };
}

function sanitizeHtmlForEpubXhtml(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(
      /<iframe\b[^>]*title="([^"]*)"[^>]*src="([^"]*)"[^>]*><\/iframe>/gi,
      '<div class="vsl-callout"><p><strong>Map Plate:</strong> $1</p><p><a href="$2">Open interactive OpenStreetMap view</a></p></div>'
    )
    .replace(/<br\s*>/gi, '<br/>')
    .replace(/<hr\s*>/gi, '<hr/>');
}

export async function generateEpubBuffer(
  state: CmsStateBundle,
  rawOptions?: Partial<EpubExportOptions>,
  extraMediaDirs: string[] = []
): Promise<Buffer> {
  const activeTheme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const allPublishedPosts = sortPostsByOrder(state.posts).filter((p) => p.status === 'published');
  const allPublishedPages = state.pages.filter((p) => p.status === 'published' && !p.is404);

  const opts = normalizeEpubOptions(
    rawOptions,
    state.siteSettings,
    allPublishedPosts.map((p) => p.id),
    [],
    activeTheme?.accentColor || '#2563eb'
  );

  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
  );

  const stylesCss = buildEpubStylesheet(opts, activeTheme);
  zip.file('OEBPS/styles.css', stylesCss);

  const manifestItems: string[] = [
    `<item id="css" href="styles.css" media-type="text/css"/>`,
  ];
  const spineItems: string[] = [];
  const tocLinks: Array<{ href: string; title: string }> = [];

  // Bundle local images into OEBPS/media/ and register each in manifest
  const epubMediaMap = new Map<string, string>();
  let mediaSeq = 1;
  const resolveEpubAsset = (url: string): string => {
    if (!url) return '';
    const diskPath = resolveDiskMediaPath(url, extraMediaDirs);
    if (!diskPath) return url;
    const existing = epubMediaMap.get(diskPath);
    if (existing) return existing;
    const fname = path.basename(diskPath).replace(/[^a-zA-Z0-9._-]/g, '_');
    const relHref = `media/${fname}`;
    const bin = fs.readFileSync(diskPath);
    zip.file(`OEBPS/${relHref}`, bin);
    manifestItems.push(
      `<item id="img${mediaSeq++}" href="${escapeHtml(relHref)}" media-type="${guessImageMime(fname)}"/>`
    );
    epubMediaMap.set(diskPath, relHref);
    return relHref;
  };

  // Optional Cover Page
  if (opts.includeCover) {
    const coverImg = opts.coverImageUrl
      ? `<img src="${escapeHtml(resolveEpubAsset(opts.coverImageUrl))}" alt="${escapeHtml(opts.bookTitle)}" />`
      : '';
    manifestItems.push(`<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>`);
    spineItems.push(`<itemref idref="cover"/>`);
    zip.file(
      'OEBPS/cover.xhtml',
      `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeHtml(opts.language)}">
<head>
  <title>${escapeHtml(opts.bookTitle)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
  <section class="cover-page">
    <p class="cover-author">${escapeHtml(opts.bookAuthor)}</p>
    <h1 class="cover-title">${escapeHtml(opts.bookTitle)}</h1>
    ${opts.bookSubtitle ? `<p class="cover-subtitle">${escapeHtml(opts.bookSubtitle)}</p>` : ''}
    ${coverImg}
    ${opts.dedication ? `<p style="font-style:italic;margin-top:1.5em">${escapeHtml(opts.dedication)}</p>` : ''}
    <div class="colophon">
      <p>${escapeHtml(opts.publisher)}${opts.isbn ? ` · ISBN ${escapeHtml(opts.isbn)}` : ''}</p>
      ${opts.editionNote ? `<p>${escapeHtml(opts.editionNote)}</p>` : ''}
    </div>
  </section>
</body>
</html>`
    );
  }

  // Assemble selected posts (preserving chosen order) + selected pages
  const postsById = new Map(state.posts.map((p) => [p.id, p]));
  const pagesById = new Map(state.pages.map((p) => [p.id, p]));
  const orderedEntries: Array<PostEntry | PageEntry> = [
    ...opts.selectedPostIds.map((id) => postsById.get(id)).filter((e): e is PostEntry => Boolean(e)),
    ...opts.selectedPageIds.map((id) => pagesById.get(id)).filter((e): e is PageEntry => Boolean(e)),
  ];
  const entriesToCompile = orderedEntries.length > 0 ? orderedEntries : allPublishedPosts.length > 0 ? allPublishedPosts : allPublishedPages;

  // Register EPUB 3.0 Navigation Document (TOC)
  manifestItems.push(`<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`);
  if (opts.includeToc) {
    spineItems.push(`<itemref idref="nav"/>`);
  }

  entriesToCompile.forEach((entry, i) => {
    const id = `ch${i + 1}`;
    const fname = `${id}.xhtml`;
    manifestItems.push(`<item id="${id}" href="${fname}" media-type="application/xhtml+xml"/>`);
    spineItems.push(`<itemref idref="${id}"/>`);
    tocLinks.push({ href: fname, title: entry.title });

    const heroMarkup =
      entry.heroImage && opts.includedBlockTypes.includes('image')
        ? `<figure><img src="${escapeHtml(resolveEpubAsset(entry.heroImage))}" alt="${escapeHtml(entry.title)}"/></figure>`
        : '';

    const rawBody = renderEntryBodyHtml(entry, state.animations, state.galleries, state.media, {
      resolveAssetUrl: resolveEpubAsset,
      includedBlockTypes: opts.includedBlockTypes,
    });
    const safeBody = sanitizeHtmlForEpubXhtml(rawBody);

    zip.file(
      `OEBPS/${fname}`,
      `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeHtml(opts.language)}">
<head>
  <title>${escapeHtml(entry.title)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
  <div class="running-header"><span>${escapeHtml(opts.bookTitle)}</span><span>Chapter ${i + 1}</span></div>
  <p class="chapter-kicker">Chapter ${String(i + 1).padStart(2, '0')} · ${escapeHtml(entry.monthFolder)}</p>
  <h1>${escapeHtml(entry.title)}</h1>
  <hr class="chapter-rule"/>
  ${entry.excerpt ? `<p><em>${escapeHtml(entry.excerpt)}</em></p>` : ''}
  ${heroMarkup}
  <div class="chapter-body">
    ${safeBody}
  </div>
</body>
</html>`
    );
  });

  // Write EPUB 3.0 nav.xhtml
  const navListItems = tocLinks
    .map((item, idx) => `<li><a href="${escapeHtml(item.href)}">${String(idx + 1).padStart(2, '0')}. ${escapeHtml(item.title)}</a></li>`)
    .join('\n      ');

  zip.file(
    'OEBPS/nav.xhtml',
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${escapeHtml(opts.language)}">
<head>
  <title>Table of Contents — ${escapeHtml(opts.bookTitle)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Table of Contents</h1>
    <ol class="toc-list">
      ${navListItems}
    </ol>
  </nav>
</body>
</html>`
  );

  const isbnTag = opts.isbn
    ? `\n    <dc:identifier id="isbn">urn:isbn:${escapeHtml(opts.isbn.replace(/[^0-9Xx-]/g, ''))}</dc:identifier>`
    : '';

  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">urn:verselio:${Date.now()}</dc:identifier>${isbnTag}
    <dc:title>${escapeHtml(opts.bookTitle)}</dc:title>
    <dc:creator>${escapeHtml(opts.bookAuthor)}</dc:creator>
    <dc:publisher>${escapeHtml(opts.publisher)}</dc:publisher>
    <dc:language>${escapeHtml(opts.language)}</dc:language>
    ${opts.bookSubtitle ? `<dc:description>${escapeHtml(opts.bookSubtitle)}</dc:description>` : ''}
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta>
  </metadata>
  <manifest>
    ${manifestItems.join('\n    ')}
  </manifest>
  <spine>
    ${spineItems.join('\n    ')}
  </spine>
</package>`
  );

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

export function exportAsPlainText(state: CmsStateBundle): string {
  const sections: string[] = [
    `${state.siteSettings.siteName.toUpperCase()} — FLAT-FILE TEXT EXPORT`,
    `Exported: ${new Date().toISOString()}`,
    '='.repeat(60),
    '',
  ];

  for (const post of sortPostsByOrder(state.posts)) {
    sections.push(`[POST] ${post.title}`);
    sections.push(`Slug: /posts/${post.slug} | Month: ${post.monthFolder} | Status: ${post.status}`);
    sections.push(`Tags: ${post.tags.join(', ') || 'None'}`);
    sections.push('');
    sections.push(post.contentMarkdown || post.excerpt);
    sections.push('\n' + '-'.repeat(40) + '\n');
  }

  for (const page of state.pages) {
    sections.push(`[PAGE] ${page.title}`);
    sections.push(`Slug: /${page.slug} | Status: ${page.status}`);
    sections.push('');
    sections.push(page.contentMarkdown || page.excerpt);
    sections.push('\n' + '-'.repeat(40) + '\n');
  }

  return sections.join('\n');
}

export function exportAsSingleHtml(state: CmsStateBundle): string {
  const visiblePublishedPosts = sortPostsByOrder(state.posts).filter(
    (p) => p.status === 'published' && !p.hidden
  );
  const visiblePublishedPages = state.pages.filter(
    (p) => p.status === 'published' && !p.hidden && !p.is404
  );
  const renderOpts = {
    publishedPosts: visiblePublishedPosts,
    authors: state.authors,
    categories: state.categories,
    pollLedger: state.pollLedger,
    relativePrefix: '',
  };
  const articles = visiblePublishedPosts
    .map(
      (p) =>
        `<article style="margin-bottom:48px;padding-bottom:32px;border-bottom:1px solid rgba(148,163,184,.28)"><h2>${escapeHtml(p.title)}</h2><p class="meta">${escapeHtml(p.monthFolder)}</p>${renderEntryBodyHtml(p, state.animations, state.galleries, state.media, renderOpts)}</article>`
    )
    .join('');
  const pageSections = visiblePublishedPages
    .map(
      (pg) =>
        `<section style="margin-bottom:48px;padding-bottom:32px;border-bottom:1px solid rgba(148,163,184,.28)"><h2>${escapeHtml(pg.title)}</h2>${renderEntryBodyHtml(pg, state.animations, state.galleries, state.media, renderOpts)}</section>`
    )
    .join('');

  const embeddedCss = buildStaticStylesheet(state).replace(/<\/style/gi, '<\\/style');
  const html = buildHtmlDocument(
    state,
    `${state.siteSettings.siteName} — Single HTML Archive`,
    state.siteSettings.seoDefaultDescription,
    `<h1>${escapeHtml(state.siteSettings.siteName)} — Complete Archive</h1>${articles}${pageSections}`
  );
  return html.replace(
    /<link rel="stylesheet" href="[^"]*assets\/style\.css(?:\?[^"]*)?"\s*\/?>/i,
    `<style>${embeddedCss}</style>`
  );
}

export interface WordPressImportResult {
  importedPosts: PostEntry[];
  importedPages: PageEntry[];
  newCategories: string[];
  newTags: string[];
}

function extractXmlTag(chunk: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, 'i');
  const m = chunk.match(re);
  return m ? m[1].trim() : '';
}

export function parseWordPressWxrXml(xml: string, defaultAuthorId: string): WordPressImportResult {
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
  const importedPosts: PostEntry[] = [];
  const importedPages: PageEntry[] = [];
  const catSet = new Set<string>();
  const tagSet = new Set<string>();
  const now = new Date().toISOString();

  itemMatches.forEach((itemXml, index) => {
    const title = extractXmlTag(itemXml, 'title') || `Imported Entry ${index + 1}`;
    const postType = extractXmlTag(itemXml, 'wp:post_type') || 'post';
    const rawStatus = extractXmlTag(itemXml, 'wp:status') || 'publish';
    const status =
      rawStatus === 'publish'
        ? 'published'
        : rawStatus === 'future' && postType === 'page'
          ? 'scheduled'
          : 'draft';
    const rawSlug = extractXmlTag(itemXml, 'wp:post_name') || slugify(title);
    const pubDate = extractXmlTag(itemXml, 'wp:post_date') || now;
    const monthFolder = /^\d{4}-\d{2}/.test(pubDate) ? pubDate.slice(0, 7) : now.slice(0, 7);
    const content = extractXmlTag(itemXml, 'content:encoded') || extractXmlTag(itemXml, 'description') || '';
    const excerpt = extractXmlTag(itemXml, 'excerpt:encoded') || content.replace(/<[^>]+>/g, '').slice(0, 180);

    const catMatches = [...itemXml.matchAll(/<category[^>]*domain="([^"]+)"[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/category>/gi)];
    const entryTags: string[] = [];
    for (const cm of catMatches) {
      const domain = cm[1];
      const name = cm[2].trim();
      if (!name) continue;
      if (domain === 'post_tag') {
        tagSet.add(name);
        entryTags.push(name);
      } else if (domain === 'category') {
        catSet.add(name);
      }
    }

    const base = {
      id: `wp-${Date.now()}-${index}`,
      title,
      slug: slugify(rawSlug),
      monthFolder,
      status: status as 'published' | 'draft' | 'scheduled',
      excerpt,
      editorMode: 'wysiwyg' as const,
      contentMarkdown: content.replace(/<[^>]+>/g, ''),
      contentHtml: sanitizeHtmlStrict(content),
      blocks: [],
      heroImage: '',
      categoryIds: [],
      tags: entryTags,
      authorId: defaultAuthorId,
      blueprintId: postType === 'page' ? 'bp-standard-page' : 'bp-editorial',
      customFields: {},
      seo: {
        metaTitle: title,
        metaDescription: excerpt.slice(0, 155),
        canonicalUrl: '',
        noIndex: false,
        ogImage: '',
        focusKeyword: '',
      },
      workflow: { preCommitRewriteRule: 'none', revalidateOnPublish: true, notifyWebhookUrl: '' },
      revisions: [],
      revisionCounter: 1,
      createdAt: now,
      updatedAt: now,
      views: 0,
    };

    if (postType === 'page') {
      importedPages.push({
        ...base,
        type: 'page',
        parentId: null,
        order: 100 + index,
        template: 'default',
      });
    } else if (postType === 'post') {
      importedPosts.push({
        ...base,
        type: 'post',
        featured: false,
        paywall: { enabled: false, price: 0, currency: 'USD', previewExcerpt: '', paypalReceiver: '' },
      });
    }
  });

  return {
    importedPosts,
    importedPages,
    newCategories: [...catSet],
    newTags: [...tagSet],
  };
}
