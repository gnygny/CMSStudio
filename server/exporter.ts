import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import type { CmsStateBundle, PageEntry, PostEntry } from '../src/types/cms';
import { escapeHtml, renderEntryBodyHtml, sanitizeUrl } from '../src/utils/content';
import {
  buildImageFilterCss,
  buildScrollEffectsCss,
  normalizeScrollEffects,
} from '../src/utils/effects';
import { slugify } from '../src/utils/blueprints';
import {
  buildPostCardCss,
  estimateReadingMinutes,
  normalizePostCardDesign,
  sortPostsByOrder,
} from '../src/utils/postCardDesign';

export function generateRssXml(state: CmsStateBundle): string {
  const { siteSettings, posts, authors } = state;
  const published = sortPostsByOrder(posts)
    .filter((p) => p.status === 'published')
    .slice(0, siteSettings.rssItemLimit || 20);

  const itemsXml = published
    .map((post) => {
      const author = authors.find((a) => a.id === post.authorId);
      const link = `${siteSettings.siteUrl.replace(/\/$/, '')}/posts/${encodeURIComponent(post.slug)}.html`;
      const heroUrl = post.heroImage
        ? post.heroImage.startsWith('http')
          ? post.heroImage
          : `${siteSettings.siteUrl.replace(/\/$/, '')}${post.heroImage}`
        : '';
      const enclosure = heroUrl
        ? `\n      <media:content url="${escapeHtml(heroUrl)}" medium="image" width="${siteSettings.rssImageWidth}" height="${siteSettings.rssImageHeight}" />\n      <enclosure url="${escapeHtml(heroUrl)}" type="image/jpeg" length="0" />`
        : '';
      return `    <item>
      <title>${escapeHtml(post.title)}</title>
      <link>${escapeHtml(link)}</link>
      <guid isPermaLink="true">${escapeHtml(link)}</guid>
      <pubDate>${new Date(post.updatedAt).toUTCString()}</pubDate>
      <author>${escapeHtml(author?.email || 'editorial@verselio.studio')} (${escapeHtml(author?.name || 'Verselio')})</author>
      <description>${escapeHtml(post.excerpt || post.seo.metaDescription)}</description>${enclosure}
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeHtml(siteSettings.siteName)}</title>
    <link>${escapeHtml(siteSettings.siteUrl)}</link>
    <description>${escapeHtml(siteSettings.tagline)}</description>
    <language>${escapeHtml(siteSettings.language)}</language>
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

  for (const post of sortPostsByOrder(state.posts).filter((p) => p.status === 'published' && !p.seo.noIndex)) {
    urls.push({ loc: `${base}/posts/${post.slug}.html`, lastmod: post.updatedAt });
  }
  for (const page of state.pages.filter((p) => p.status === 'published' && !p.is404 && !p.seo.noIndex)) {
    const pLoc = page.slug === 'index' ? `${base}/` : `${base}/${page.slug}.html`;
    urls.push({ loc: pLoc, lastmod: page.updatedAt });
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

export function generateWebServerConfigs(state: CmsStateBundle): Record<string, string> {
  const aliasRulesApache = state.aliases
    .map((a) => `Redirect 301 ${a.fromPath} ${a.toPath}`)
    .join('\n');

  const aliasRulesNginx = state.aliases
    .map((a) => `    rewrite ^${a.fromPath}/?$ ${a.toPath} permanent;`)
    .join('\n');

  const aliasRulesNetlify = state.aliases
    .map((a) => `${a.fromPath} ${a.toPath} 301`)
    .join('\n');

  const apache = `# Verselio Static Site — Apache .htaccess
RewriteEngine On
ErrorDocument 404 /404.html

# Security Headers (GDPR/CCPA/PECR Zero-Cookie Mode)
<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "no-referrer"
  Header always set Permissions-Policy "interest-cohort=()"
  Header always set Content-Security-Policy "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; media-src 'self';"
</IfModule>

# Gzip & Brotli Static Compression
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/json application/xml text/plain image/svg+xml
</IfModule>

# Preserved URL Aliases
${aliasRulesApache || '# No aliases configured'}
`;

  const nginx = `# Verselio Static Site — Nginx Configuration
server {
    listen 80;
    server_name _;
    root /var/www/verselio;
    index index.html;

    error_page 404 /404.html;
    gzip on;
    gzip_types text/html text/css application/json application/xml image/svg+xml;

    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer" always;
    add_header Content-Security-Policy "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline';" always;

${aliasRulesNginx || '    # No aliases configured'}

    location / {
        try_files $uri $uri.html $uri/ =404;
    }
}
`;

  const caddy = `# Verselio Static Site — Caddyfile
:80 {
    root * /srv/verselio
    encode zstd gzip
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
    <httpErrors errorMode="Custom" existingResponse="Replace">
      <remove statusCode="404" />
      <error statusCode="404" path="/404.html" responseMode="ExecuteURL" />
    </httpErrors>
    <httpProtocol>
      <customHeaders>
        <add name="X-Content-Type-Options" value="nosniff" />
        <add name="Referrer-Policy" value="no-referrer" />
      </customHeaders>
    </httpProtocol>
  </system.webServer>
</configuration>
`;

  const netlifyHeaders = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: interest-cohort=()
`;

  return {
    '.htaccess': apache,
    'nginx.conf.sample': nginx,
    'Caddyfile': caddy,
    'web.config': iis,
    '_redirects': aliasRulesNetlify || '# Verselio redirects\n',
    '_headers': netlifyHeaders,
  };
}

function buildStaticStylesheet(state: CmsStateBundle): string {
  const theme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const displayFont = state.fonts.presets.find((f) => f.id === state.fonts.displayFontId)?.stack || 'system-ui, sans-serif';
  const bodyFont = state.fonts.presets.find((f) => f.id === state.fonts.bodyFontId)?.stack || 'system-ui, sans-serif';
  const monoFont = state.fonts.presets.find((f) => f.id === state.fonts.monoFontId)?.stack || 'monospace';

  const headingFont =
    theme?.headingStyle === 'editorial-serif'
      ? 'Georgia, "Times New Roman", serif'
      : theme?.headingStyle === 'mono-tech'
        ? monoFont
        : displayFont;

  const shadowCss =
    theme?.shadowStyle === 'crisp-offset'
      ? `4px 4px 0 ${theme?.inkColor || '#0f172a'}`
      : theme?.shadowStyle === 'elevated'
        ? '0 16px 36px -16px rgba(15,23,42,.22)'
        : theme?.shadowStyle === 'subtle'
          ? '0 2px 10px -2px rgba(15,23,42,.08)'
          : 'none';

  const borderCss =
    theme?.borderStyle === 'solid'
      ? `2px solid ${theme?.inkColor || '#0f172a'}`
      : theme?.borderStyle === 'none'
        ? 'none'
        : '1px solid rgba(15,23,42,.12)';

  const cardBg =
    theme?.cardStyle === 'tinted'
      ? 'var(--surface)'
      : theme?.cardStyle === 'glass'
        ? 'rgba(255,255,255,0.72)'
        : 'var(--canvas)';

  const btnBg =
    theme?.buttonStyle === 'outline'
      ? 'transparent'
      : theme?.buttonStyle === 'soft'
        ? 'color-mix(in srgb, var(--accent) 15%, transparent)'
        : 'var(--accent)';
  const btnColor =
    theme?.buttonStyle === 'outline' || theme?.buttonStyle === 'soft' ? 'var(--accent)' : '#fff';
  const btnBorder = theme?.buttonStyle === 'outline' ? '1.5px solid var(--accent)' : 'none';

  const sectionGap =
    theme?.density === 'compact' ? '32px' : theme?.density === 'airy' ? '64px' : '48px';

  const headerGlass =
    theme?.headerStyle === 'glass-sticky'
      ? 'backdrop-filter:blur(12px);background:color-mix(in srgb,var(--canvas) 82%,transparent);'
      : 'background:var(--canvas);';

  const headerCentered =
    theme?.headerStyle === 'centered'
      ? 'header .row{flex-direction:column;text-align:center}'
      : '';

  const scrollCss = buildScrollEffectsCss(theme?.scrollEffects);
  const postCardCss = buildPostCardCss(theme);

  return `:root{--canvas:${theme?.canvasColor || '#fff'};--surface:${theme?.surfaceColor || '#f8fafc'};--ink:${theme?.inkColor || '#0f172a'};--accent:${theme?.accentColor || '#2563eb'};--radius:${theme?.borderRadius || '6px'};--maxw:${theme?.containerMaxWidth || '1140px'};--shadow:${shadowCss};--border:${borderCss};}
*{box-sizing:border-box}
body{margin:0;background:var(--canvas);color:var(--ink);font-family:${bodyFont};font-size:${state.fonts.baseSizePx || 16}px;line-height:${state.fonts.lineHeight || 1.65};overflow-x:hidden}
h1,h2,h3,h4{font-family:${headingFont};line-height:1.2;letter-spacing:${theme?.headingStyle === 'condensed' ? '-0.03em' : '-0.02em'};text-transform:${theme?.headingStyle === 'condensed' ? 'uppercase' : 'none'}}
code,pre{font-family:${monoFont}}
.container{max-width:var(--maxw);margin:0 auto;padding:0 clamp(16px,3vw,32px)}
header.site-header{border-bottom:var(--border);padding:14px 0;${headerGlass}position:sticky;top:0;z-index:30}
header .row{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
${headerCentered}
header .brand{font-family:${headingFont};font-weight:700;font-size:1.15rem;color:var(--ink);text-decoration:none;white-space:nowrap}
header nav{display:flex;gap:18px;flex-wrap:wrap;align-items:center}
header nav a{color:var(--ink);text-decoration:none;font-size:.92rem;opacity:.84}
header nav a:hover{opacity:1;color:var(--accent)}
.site-actions{display:flex;align-items:center;gap:10px;position:relative;flex-wrap:wrap}
.vsl-search-box{position:relative;display:flex;align-items:center}
.search-input{padding:8px 12px;border:var(--border);border-radius:var(--radius);font:inherit;font-size:.86rem;background:var(--surface);color:var(--ink);min-width:190px;max-width:100%}
.search-input:focus{outline:2px solid var(--accent);outline-offset:1px}
.vsl-search-results{position:absolute;top:calc(100% + 6px);right:0;width:min(360px,90vw);max-height:380px;overflow-y:auto;background:var(--canvas);color:var(--ink);border:var(--border);border-radius:var(--radius);box-shadow:0 18px 40px -14px rgba(15,23,42,.28);z-index:50;display:none;padding:6px}
.vsl-search-results.open{display:block}
.vsl-search-item{display:block;padding:10px 12px;border-radius:calc(var(--radius) * 0.75);text-decoration:none;color:var(--ink);border-bottom:1px solid rgba(15,23,42,.06)}
.vsl-search-item:last-child{border-bottom:none}
.vsl-search-item:hover{background:var(--surface)}
.vsl-search-item strong{display:block;font-size:.88rem}
.vsl-search-item small{display:block;font-size:.76rem;opacity:.68;margin-top:2px}
.vsl-search-filters{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 24px}
.vsl-filter-btn{padding:6px 14px;border-radius:var(--radius);border:var(--border);background:var(--surface);color:var(--ink);font:inherit;font-size:.84rem;cursor:pointer}
.vsl-filter-btn.active{background:var(--accent);color:#fff;border-color:var(--accent)}
main{padding:${sectionGap} 0}
.hero{display:grid;grid-template-columns:1.1fr 1fr;gap:36px;align-items:center;padding:clamp(20px,4vw,40px);background:var(--surface);border:var(--border);border-radius:var(--radius);box-shadow:var(--shadow);margin-bottom:${sectionGap};overflow:hidden}
.hero img{width:100%;height:clamp(220px,32vw,340px);object-fit:cover;border-radius:var(--radius)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr));gap:24px}
.card{border:var(--border);border-radius:var(--radius);box-shadow:var(--shadow);overflow:hidden;background:${cardBg};${theme?.cardStyle === 'glass' ? 'backdrop-filter:blur(10px);' : ''}display:flex;flex-direction:column}
.card img{width:100%;height:190px;object-fit:cover}
.card-body{padding:20px;display:flex;flex-direction:column;gap:8px;flex:1}
.meta{font-size:.8rem;opacity:.68}
.btn{display:inline-block;padding:10px 18px;border-radius:var(--radius);background:${btnBg};color:${btnColor};border:${btnBorder};text-decoration:none;font-weight:600;font-size:.88rem;cursor:pointer;white-space:nowrap}
article.prose{max-width:760px;margin:0 auto}
article.prose img{max-width:100%;border-radius:var(--radius)}
blockquote{margin:24px 0;padding:16px 20px;background:var(--surface);border:var(--border);border-radius:var(--radius)}
pre{padding:16px;background:#0f172a;color:#f8fafc;border-radius:var(--radius);overflow-x:auto}
.vsl-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:12px;margin:24px 0}
.vsl-gallery img{width:100%;height:180px;object-fit:cover;border-radius:var(--radius)}
.vsl-array-list{display:grid;gap:8px;padding:16px;background:var(--surface);border-radius:var(--radius);border:var(--border)}
.vsl-array-list>div{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid rgba(15,23,42,.06);padding-bottom:6px}
.vsl-array-list dt{font-weight:600}
footer.site-footer{margin-top:${sectionGap};padding:48px 0;background:#0f172a;color:#e2e8f0}
footer a{color:#cbd5e1;text-decoration:none}
${scrollCss}
${postCardCss}
@media(max-width:768px){.hero{grid-template-columns:1fr}.search-input{min-width:140px;width:100%}.vsl-gallery{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
@media(max-width:480px){.vsl-gallery{grid-template-columns:1fr!important}}`;
}

function buildStaticRuntimeScript(state: CmsStateBundle): string {
  const theme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const scroll = normalizeScrollEffects(theme?.scrollEffects);

  return `(function(){
  var cfg = ${JSON.stringify(scroll)};
  var depth = document.documentElement.getAttribute('data-depth') || '';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Scroll Animator & Reading Progress Bar
  if (cfg.enabled && !reduce) {
    document.documentElement.classList.add('vsl-scroll-ready');
    var nodes = document.querySelectorAll('[data-vsl-scroll]');
    if ('IntersectionObserver' in window && nodes.length) {
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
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
      nodes.forEach(function(n){ io.observe(n); });
    } else {
      nodes.forEach(function(n){ n.classList.add('vsl-in-view'); });
    }

    var bar = cfg.progressBar ? document.querySelector('.vsl-scroll-progress') : null;
    var parallaxEls = cfg.parallaxEnabled ? document.querySelectorAll('[data-vsl-parallax]') : [];
    var onScroll = function(){
      var top = window.scrollY || document.documentElement.scrollTop || 0;
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var pct = Math.min(100, Math.max(0, (top / max) * 100));
      if (bar) bar.style.width = pct.toFixed(2) + '%';
      if (parallaxEls.length && cfg.parallaxIntensity > 0) {
        var shift = Math.min(48, (top * cfg.parallaxIntensity) / 140);
        parallaxEls.forEach(function(img){
          img.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0) scale(1.06)';
        });
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // 2. Built-In Zero-Cookie Website Search Engine
  var indexPromise = null;
  function loadIndex(){
    if (!indexPromise) {
      indexPromise = fetch(depth + 'search-index.json').then(function(r){ return r.json(); }).catch(function(){ return []; });
    }
    return indexPromise;
  }

  function scoreHit(item, q){
    var s = 0;
    var title = (item.title || '').toLowerCase();
    var excerpt = (item.excerpt || '').toLowerCase();
    var tags = (item.tags || []).join(' ').toLowerCase();
    if (title.indexOf(q) !== -1) s += title.indexOf(q) === 0 ? 12 : 8;
    if (tags.indexOf(q) !== -1) s += 5;
    if (excerpt.indexOf(q) !== -1) s += 3;
    return s;
  }

  function esc(str){
    return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  var headerInput = document.querySelector('[data-vsl-search-input]');
  var headerDropdown = document.querySelector('[data-vsl-search-results]');
  if (headerInput && headerDropdown) {
    headerInput.addEventListener('input', function(){
      var q = headerInput.value.trim().toLowerCase();
      if (!q) { headerDropdown.classList.remove('open'); headerDropdown.innerHTML = ''; return; }
      loadIndex().then(function(items){
        var hits = items.map(function(it){ return { it: it, s: scoreHit(it, q) }; })
          .filter(function(x){ return x.s > 0; })
          .sort(function(a,b){ return b.s - a.s; })
          .slice(0, 8);
        if (!hits.length) {
          headerDropdown.innerHTML = '<div class="vsl-search-item"><small>No matching content found for "' + esc(q) + '".</small></div>';
        } else {
          headerDropdown.innerHTML = hits.map(function(h){
            var it = h.it;
            return '<a class="vsl-search-item" href="' + esc(depth + it.url) + '"><strong>' + esc(it.title) + '</strong><small>' + esc(it.type) + ' · ' + esc(it.excerpt || '') + '</small></a>';
          }).join('') + '<a class="vsl-search-item" href="' + esc(depth + 'search.html?q=' + encodeURIComponent(q)) + '"><strong>View all results →</strong></a>';
        }
        headerDropdown.classList.add('open');
      });
    });

    headerInput.addEventListener('keydown', function(e){
      if (e.key === 'Enter' && headerInput.value.trim()) {
        window.location.href = depth + 'search.html?q=' + encodeURIComponent(headerInput.value.trim());
      } else if (e.key === 'Escape') {
        headerDropdown.classList.remove('open');
      }
    });

    document.addEventListener('click', function(e){
      if (!headerDropdown.contains(e.target) && e.target !== headerInput) {
        headerDropdown.classList.remove('open');
      }
    });

    document.addEventListener('keydown', function(e){
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        headerInput.focus();
      }
    });
  }

  // Dedicated search.html page hydration
  var pageInput = document.querySelector('[data-vsl-page-search-input]');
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
          return '<article class="card"><div class="card-body"><span class="meta">' + esc(it.type) + (it.tags && it.tags.length ? ' · ' + esc(it.tags.join(', ')) : '') + '</span><h3 style="margin:0">' + esc(it.title) + '</h3><p style="margin:0;opacity:.8;font-size:.9rem">' + esc(it.excerpt || '') + '</p><a style="margin-top:auto;color:var(--accent);font-weight:600;text-decoration:none" href="' + esc(depth + it.url) + '">Open →</a></div></article>';
        }).join('') + '</div>';
      });
    }

    pageInput.addEventListener('input', renderPageResults);
    pageFilterBtns.forEach(function(btn){
      btn.addEventListener('click', function(){
        activeType = btn.getAttribute('data-vsl-search-filter') || 'all';
        pageFilterBtns.forEach(function(b){ b.classList.toggle('active', b === btn); });
        renderPageResults();
      });
    });
    renderPageResults();
  }

  // 3. Post Card 3D Perspective Tilt & Specular Glare (respects prefers-reduced-motion)
  if (!reduce) {
    document.querySelectorAll('[data-vsl-tilt]').forEach(function(card){
      var mode = card.getAttribute('data-vsl-tilt');
      var maxAngle = mode === 'tilt-deep' ? 11 : 5;
      card.addEventListener('mousemove', function(e){
        var rect = card.getBoundingClientRect();
        var px = (e.clientX - rect.left) / Math.max(1, rect.width);
        var py = (e.clientY - rect.top) / Math.max(1, rect.height);
        card.style.setProperty('--mx', Math.round(px * 100) + '%');
        card.style.setProperty('--my', Math.round(py * 100) + '%');
        var ry = ((px - 0.5) * maxAngle * 2).toFixed(2);
        var rx = ((0.5 - py) * maxAngle * 2).toFixed(2);
        card.style.transform = 'perspective(950px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateZ(4px)';
      });
      card.addEventListener('mouseleave', function(){
        card.style.transform = '';
      });
    });
  }

  // 4. Post Card Interactive 5-Star Voting (Zero-Cookie Session State)
  document.querySelectorAll('[data-vsl-stars]').forEach(function(group){
    var baseAvg = Number(group.getAttribute('data-avg') || 4.7);
    var baseCount = Number(group.getAttribute('data-count') || 12);
    var btns = group.querySelectorAll('.vsl-star-btn');
    var scoreEl = group.querySelector('.vsl-star-score');
    function paint(stars){
      btns.forEach(function(b){
        var v = Number(b.getAttribute('data-star') || 0);
        b.classList.toggle('active', v <= stars);
      });
    }
    paint(Math.round(baseAvg));
    btns.forEach(function(btn){
      btn.addEventListener('click', function(){
        var vote = Number(btn.getAttribute('data-star') || 5);
        var nextCount = baseCount + 1;
        var nextAvg = ((baseAvg * baseCount) + vote) / nextCount;
        paint(vote);
        if (scoreEl) scoreEl.textContent = nextAvg.toFixed(1) + ' (' + nextCount + ')';
      });
    });
  });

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
})();`;
}

function buildHtmlDocument(
  state: CmsStateBundle,
  title: string,
  description: string,
  bodyHtml: string,
  depthPrefix = ''
): string {
  const theme =
    state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
  const scroll = normalizeScrollEffects(theme?.scrollEffects);
  const headerMenu = state.menus.find((m) => m.position === 'header') || state.menus[0];
  const navLinks = (headerMenu?.items || [])
    .map((item) => {
      const target = item.target === '/index' ? `${depthPrefix}index.html` : item.target === '/store' ? `${depthPrefix}store.html` : `${depthPrefix}${item.target.replace(/^\//, '')}.html`;
      return `<a href="${escapeHtml(target)}">${escapeHtml(item.label)}</a>`;
    })
    .join('');

  const footerCols = state.globals.footerColumns
    .map(
      (col) => `<div><h4 style="margin:0 0 12px;color:#fff">${escapeHtml(col.heading)}</h4><div style="display:flex;flex-direction:column;gap:8px;font-size:.9rem">${col.links
        .map((l) => `<a href="${escapeHtml(sanitizeUrl(l.url))}">${escapeHtml(l.label)}</a>`)
        .join('')}</div></div>`
    )
    .join('');

  const socialHtml = state.globals.socialLinks
    .map((s) => `<a href="${escapeHtml(sanitizeUrl(s.url))}" rel="noopener noreferrer">${escapeHtml(s.label)}</a>`)
    .join(' · ');

  const mapHtml = state.globals.map.enabled
    ? `<div><h4 style="margin:0 0 8px;color:#fff">${escapeHtml(state.globals.map.label)}</h4><p style="margin:0;font-size:.85rem;color:#94a3b8">${escapeHtml(state.globals.map.address)}</p><p style="margin:6px 0 0;font-size:.78rem;color:#64748b">${state.globals.map.lat.toFixed(4)}° N, ${state.globals.map.lng.toFixed(4)}° E</p></div>`
    : '';

  const progressHtml = scroll.enabled && scroll.progressBar ? `<div class="vsl-scroll-progress" aria-hidden="true"></div>` : '';

  const html = `<!doctype html>
<html lang="${escapeHtml(state.siteSettings.language || 'en')}" data-depth="${escapeHtml(depthPrefix)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="generator" content="Verselio Flat-File CMS" />
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(state.siteSettings.siteName)} RSS" href="${depthPrefix}rss.xml" />
  <link rel="stylesheet" href="${depthPrefix}assets/style.css" />
</head>
<body>
  ${progressHtml}
  <header class="site-header">
    <div class="container row">
      <a class="brand" href="${depthPrefix}index.html">${escapeHtml(state.siteSettings.siteName)}</a>
      <nav>${navLinks}<a href="${depthPrefix}search.html">Search</a></nav>
      <div class="site-actions">
        <div class="vsl-search-box">
          <input type="search" class="search-input" placeholder="Search site... (/)" aria-label="Search website" data-vsl-search-input="true" autocomplete="off" />
          <div class="vsl-search-results" data-vsl-search-results="true" role="region" aria-label="Search results"></div>
        </div>
        <a class="btn" href="${depthPrefix}store.html">Store</a>
      </div>
    </div>
  </header>
  <main class="container">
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
  <script src="${depthPrefix}assets/site-fx.js" defer></script>
</body>
</html>`;

  return state.cmsSettings.minifyStaticHtml
    ? html.replace(/>\s+</g, '><').replace(/\n\s+/g, '\n')
    : html;
}

export interface StaticBuildArtifacts {
  files: Record<string, string>;
  zipBuffer: Buffer;
}

export async function buildStaticSiteZip(
  state: CmsStateBundle,
  publicBuildDir?: string
): Promise<StaticBuildArtifacts> {
  const zip = new JSZip();
  const files: Record<string, string> = {};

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

  // Copy local generated images into assets/media/
  const mapAssetUrl = (url: string, depthPrefix = ''): string => {
    if (!url) return '';
    if (url.startsWith('/src/assets/images/')) {
      const fname = path.basename(url);
      const diskPath = path.resolve(process.cwd(), url.replace(/^\//, ''));
      if (fs.existsSync(diskPath)) {
        const bin = fs.readFileSync(diskPath);
        zip.file(`assets/media/${fname}`, bin);
        if (publicBuildDir) {
          const outImg = path.resolve(publicBuildDir, 'assets', 'media', fname);
          fs.mkdirSync(path.dirname(outImg), { recursive: true });
          fs.writeFileSync(outImg, bin);
        }
        return `${depthPrefix}assets/media/${fname}`;
      }
    }
    return url;
  };

  addText('assets/style.css', buildStaticStylesheet(state));
  addText('assets/site-fx.js', buildStaticRuntimeScript(state));

  // Webserver compatibility configs (Apache, Nginx, Caddy, IIS, Netlify/Cloudflare)
  const serverConfigs = generateWebServerConfigs(state);
  for (const [fname, content] of Object.entries(serverConfigs)) {
    addText(fname, content);
  }

  // RSS, Sitemap, Robots, Search Index
  addText('rss.xml', generateRssXml(state));
  addText('sitemap.xml', generateSitemapXml(state));
  addText('robots.txt', state.siteSettings.robotsTxt);

  const publishedPosts = sortPostsByOrder(state.posts).filter((p) => p.status === 'published');
  const searchIndex = [
    ...publishedPosts.map((p) => ({
      title: p.title,
      url: `posts/${p.slug}.html`,
      excerpt: p.excerpt,
      tags: p.tags,
      type: 'post',
    })),
    ...state.pages
      .filter((p) => p.status === 'published' && !p.is404)
      .map((p) => ({
        title: p.title,
        url: p.slug === 'index' ? 'index.html' : `${p.slug}.html`,
        excerpt: p.excerpt,
        tags: p.tags,
        type: 'page',
      })),
    ...state.products
      .filter((pr) => pr.active)
      .map((pr) => ({
        title: pr.title,
        url: 'store.html',
        excerpt: `$${pr.price.toFixed(2)} ${pr.currency} — ${pr.description}`,
        tags: pr.sizes,
        type: 'store',
      })),
    ...(state.galleries || []).map((g) => ({
      title: g.name,
      url: 'index.html',
      excerpt: g.description || `${g.mediaIds.length} curated images`,
      tags: g.tags,
      type: 'gallery',
    })),
  ];
  addText('search-index.json', JSON.stringify(searchIndex, null, 2));

  // Dedicated Website Search Page
  addText(
    'search.html',
    buildHtmlDocument(
      state,
      `Search — ${state.siteSettings.siteName}`,
      `Search articles, pages, store editions, and galleries on ${state.siteSettings.siteName}.`,
      `<section><h1>Search Website</h1><p class="meta">Instant client-side flat-file search with zero cookies and zero tracking.</p><input type="search" class="search-input" style="width:100%;max-width:520px;padding:12px 16px;font-size:1rem;margin-top:12px" placeholder="Type keywords, tags, or product names..." aria-label="Full site search" data-vsl-page-search-input="true" /><div class="vsl-search-filters"><button type="button" class="vsl-filter-btn active" data-vsl-search-filter="all">All</button><button type="button" class="vsl-filter-btn" data-vsl-search-filter="post">Posts</button><button type="button" class="vsl-filter-btn" data-vsl-search-filter="page">Pages</button><button type="button" class="vsl-filter-btn" data-vsl-search-filter="store">Store</button><button type="button" class="vsl-filter-btn" data-vsl-search-filter="gallery">Galleries</button></div><div data-vsl-page-search-results="true"></div></section>`
    )
  );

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
  const leadFilter = lead?.heroImage ? buildImageFilterCss(mediaByUrl.get(lead.heroImage)?.effects) : 'none';
  const heroHtml = lead
    ? `<section class="hero"${revealAttr}><div><p class="meta">Featured Essay · ${escapeHtml(lead.monthFolder)}</p><h1>${escapeHtml(lead.title)}</h1><p>${escapeHtml(lead.excerpt)}</p><a class="btn" href="posts/${escapeHtml(lead.slug)}.html">Read Essay</a></div>${lead.heroImage ? `<div class="vsl-fx-wrap"><img src="${escapeHtml(mapAssetUrl(lead.heroImage))}" alt="${escapeHtml(lead.title)}" data-vsl-parallax="true"${leadFilter !== 'none' ? ` style="filter:${escapeHtml(leadFilter)}"` : ''} /></div>` : ''}</section>`
    : '';

  const isHorizontalCard = cardCfg.layout === 'horizontal-left' || cardCfg.layout === 'horizontal-right';
  const isOverlayCard = cardCfg.layout === 'overlay';
  const tiltAttr =
    cardCfg.effect3d === 'tilt-subtle' || cardCfg.effect3d === 'tilt-deep'
      ? ` data-vsl-tilt="${escapeHtml(cardCfg.effect3d)}"`
      : '';
  const anchorSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>`;

  const postCards = publishedPosts
    .map((p, idx) => {
      const fx = p.heroImage ? buildImageFilterCss(mediaByUrl.get(p.heroImage)?.effects) : 'none';
      const delayAttr = scrollCfg.enabled ? ` data-vsl-delay="${Math.min(360, idx * scrollCfg.staggerMs)}"` : '';
      const author = authorsById.get(p.authorId);
      const metaParts: string[] = [];
      if (cardCfg.showDate) metaParts.push(escapeHtml(p.monthFolder));
      if (cardCfg.showAuthor) metaParts.push(escapeHtml(author?.name || 'Editorial'));
      if (cardCfg.showReadingTime) metaParts.push(`${estimateReadingMinutes(p)} min read`);
      if (cardCfg.showTags && p.tags.length > 0) metaParts.push(escapeHtml(p.tags.slice(0, 2).join(', ')));

      const topOrnament =
        cardCfg.accentOrnament === 'top-bar' && !isOverlayCard
          ? `<div class="vsl-card-ornament-top" aria-hidden="true"></div>`
          : '';
      const bottomOrnament =
        cardCfg.accentOrnament === 'bottom-bar' && !isOverlayCard
          ? `<div class="vsl-card-ornament-bottom" aria-hidden="true"></div>`
          : '';
      const cornerIdx =
        cardCfg.accentOrnament === 'corner-index'
          ? `<span class="vsl-card-index">${String(idx + 1).padStart(2, '0')}</span>`
          : '';
      const glareHtml =
        cardCfg.specularGlare && cardCfg.effect3d !== 'none'
          ? `<div class="vsl-card-glare" aria-hidden="true"></div>`
          : '';
      const mediaHtml = p.heroImage
        ? `<a class="vsl-card-media" href="posts/${escapeHtml(p.slug)}.html"><img src="${escapeHtml(mapAssetUrl(p.heroImage))}" alt="${escapeHtml(p.title)}"${fx !== 'none' ? ` style="filter:${escapeHtml(fx)}"` : ''} /></a>`
        : '';
      const sepHtml =
        cardCfg.separatorStyle !== 'none' && !isOverlayCard && !isHorizontalCard && p.heroImage
          ? `<div class="vsl-card-sep vsl-card-sep-${escapeHtml(cardCfg.separatorStyle)}" aria-hidden="true"></div>`
          : '';

      const baseAvg = typeof p.ratingAvg === 'number' ? p.ratingAvg : 4.7;
      const baseCount = typeof p.ratingCount === 'number' ? p.ratingCount : 12;
      const starsHtml = cardCfg.showStarVoting
        ? `<div class="vsl-card-stars" data-vsl-stars="true" data-avg="${baseAvg.toFixed(1)}" data-count="${baseCount}" aria-label="Rate ${escapeHtml(p.title)}">${[1, 2, 3, 4, 5]
            .map(
              (s) =>
                `<button type="button" class="vsl-star-btn${s <= Math.round(baseAvg) ? ' active' : ''}" data-star="${s}" aria-label="Vote ${s} star${s > 1 ? 's' : ''}">★</button>`
            )
            .join('')}<span class="vsl-star-score">${baseAvg.toFixed(1)} (${baseCount})</span></div>`
        : `<a style="color:var(--accent);font-weight:600;text-decoration:none;font-size:.86rem" href="posts/${escapeHtml(p.slug)}.html">Read article →</a>`;

      const canonicalPostUrl = `${siteBase}/posts/${encodeURIComponent(p.slug)}.html`;
      const copyBtnHtml = cardCfg.showCopyLink
        ? `<button type="button" class="vsl-copy-link-btn" data-vsl-copy-link="${escapeHtml(canonicalPostUrl)}" aria-label="Copy link to ${escapeHtml(p.title)}" title="Copy post link">${anchorSvg}<span>Link</span></button>`
        : '';

      return `<article class="vsl-post-card vsl-layout-${escapeHtml(cardCfg.layout)}"${tiltAttr}${revealAttr}${delayAttr}>${topOrnament}${cornerIdx}${glareHtml}${mediaHtml}${sepHtml}<div class="vsl-card-body">${metaParts.length ? `<span class="meta">${metaParts.join(' · ')}</span>` : ''}<h3 class="vsl-card-title"><a href="posts/${escapeHtml(p.slug)}.html">${escapeHtml(p.title)}</a></h3><p class="vsl-card-excerpt">${escapeHtml(p.excerpt)}</p><div class="vsl-card-footer">${starsHtml}${copyBtnHtml}</div></div>${bottomOrnament}</article>`;
    })
    .join('');

  addText(
    'index.html',
    buildHtmlDocument(
      state,
      `${state.siteSettings.siteName} — ${state.siteSettings.tagline}`,
      state.siteSettings.seoDefaultDescription,
      `${heroHtml}<section><h2>Latest Publications</h2><div class="vsl-posts-grid">${postCards}</div></section>`
    )
  );

  // Individual Post Pages
  for (const post of publishedPosts) {
    const heroImg = post.heroImage ? `<img src="${escapeHtml(mapAssetUrl(post.heroImage, '../'))}" alt="${escapeHtml(post.title)}" style="width:100%;max-height:420px;object-fit:cover;margin-bottom:24px" />` : '';
    const bodyContent = post.paywall.enabled
      ? `<p>${escapeHtml(post.paywall.previewExcerpt || post.excerpt)}</p><aside class="vsl-callout" style="padding:20px;border:1px solid var(--accent);border-radius:var(--radius)"><h3>Premium Edition — $${post.paywall.price.toFixed(2)} ${escapeHtml(post.paywall.currency)}</h3><p>Unlock this publication with PayPal (${escapeHtml(post.paywall.paypalReceiver)}).</p></aside>`
      : renderEntryBodyHtml(post, state.animations, state.galleries, state.media);

    const postHtml = `<article class="prose"><p class="meta">${escapeHtml(post.monthFolder)} · ${escapeHtml(post.tags.join(' · '))}</p><h1>${escapeHtml(post.title)}</h1>${heroImg}${bodyContent}</article>`;
    addText(
      `posts/${post.slug}.html`,
      buildHtmlDocument(
        state,
        post.seo.metaTitle || `${post.title} — ${state.siteSettings.siteName}`,
        post.seo.metaDescription || post.excerpt,
        postHtml,
        '../'
      )
    );
  }

  // Individual Pages + 404.html
  for (const page of state.pages.filter((p) => p.status === 'published')) {
    if (page.slug === 'index') continue;
    const filename = page.is404 ? '404.html' : `${page.slug}.html`;
    const pageHtml = `<article class="prose"><h1>${escapeHtml(page.title)}</h1>${renderEntryBodyHtml(page, state.animations, state.galleries, state.media)}</article>`;
    addText(
      filename,
      buildHtmlDocument(
        state,
        page.seo.metaTitle || `${page.title} — ${state.siteSettings.siteName}`,
        page.seo.metaDescription || page.excerpt,
        pageHtml
      )
    );
  }

  // Static Store Page
  const productCards = state.products
    .filter((p) => p.active)
    .map(
      (prod) => `<div class="card">${prod.image ? `<img src="${escapeHtml(mapAssetUrl(prod.image))}" alt="${escapeHtml(prod.title)}" />` : ''}<div class="card-body"><span class="meta">${escapeHtml(prod.sizes.join(' / '))}</span><h3 style="margin:0">${escapeHtml(prod.title)}</h3><p style="margin:0;font-size:.9rem;opacity:.8">${escapeHtml(prod.description)}</p><div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:12px"><strong>$${prod.price.toFixed(2)} ${escapeHtml(prod.currency)}</strong><span class="meta">${prod.stock} in stock</span></div></div></div>`
    )
    .join('');

  addText(
    'store.html',
    buildHtmlDocument(
      state,
      `Store — ${state.siteSettings.siteName}`,
      'Print monographs, portfolios, and editions.',
      `<h1>Studio Store</h1><div class="grid">${productCards}</div>`
    )
  );

  const zipBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  return { files, zipBuffer };
}

export async function generateEpubBuffer(state: CmsStateBundle): Promise<Buffer> {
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

  const published = sortPostsByOrder(state.posts).filter((p) => p.status === 'published');
  const manifestItems: string[] = [];
  const spineItems: string[] = [];

  published.forEach((post, i) => {
    const id = `ch${i + 1}`;
    const fname = `${id}.xhtml`;
    manifestItems.push(`<item id="${id}" href="${fname}" media-type="application/xhtml+xml"/>`);
    spineItems.push(`<itemref idref="${id}"/>`);
    zip.file(
      `OEBPS/${fname}`,
      `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeHtml(state.siteSettings.language)}">
<head><title>${escapeHtml(post.title)}</title></head>
<body>
  <h1>${escapeHtml(post.title)}</h1>
  <p><em>${escapeHtml(post.excerpt)}</em></p>
  ${renderEntryBodyHtml(post, state.animations, state.galleries, state.media)}
</body>
</html>`
    );
  });

  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">urn:verselio:${Date.now()}</dc:identifier>
    <dc:title>${escapeHtml(state.siteSettings.siteName)} — Complete Archive</dc:title>
    <dc:language>${escapeHtml(state.siteSettings.language)}</dc:language>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta>
  </metadata>
  <manifest>${manifestItems.join('\n    ')}</manifest>
  <spine>${spineItems.join('\n    ')}</spine>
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
  const articles = sortPostsByOrder(state.posts)
    .map(
      (p) =>
        `<article style="margin-bottom:48px;padding-bottom:32px;border-bottom:1px solid #e2e8f0"><h2>${escapeHtml(p.title)}</h2><p class="meta">${escapeHtml(p.monthFolder)} · ${escapeHtml(p.status)}</p>${renderEntryBodyHtml(p, state.animations, state.galleries, state.media)}</article>`
    )
    .join('');

  return buildHtmlDocument(
    state,
    `${state.siteSettings.siteName} — Single HTML Archive`,
    state.siteSettings.seoDefaultDescription,
    `<h1>${escapeHtml(state.siteSettings.siteName)} — Complete Archive</h1>${articles}`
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
    const status = rawStatus === 'publish' ? 'published' : rawStatus === 'future' ? 'scheduled' : 'draft';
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
      contentHtml: content,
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
