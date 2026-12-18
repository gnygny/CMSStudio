import test from 'node:test';
import assert from 'node:assert/strict';
import { safeInlineJsonString, stripXmlControlChars } from '../src/utils/security.ts';
import {
  reorderArrayByIndex,
  reorderSubItemByIndex,
  isSupportedMediaDropFile,
} from '../src/utils/dragReorder.ts';
import { isValidLottieJsonObject } from '../src/utils/lottieRenderer.ts';
import { generateWebServerConfigs, generateRssXml } from '../server/exporter.ts';
import type { CmsStateBundle } from '../src/types/cms.ts';

function createMinimalCmsState(): CmsStateBundle {
  return {
    siteSettings: {
      siteName: 'Test\u0000Blog',
      siteUrl: 'javascript:alert(1)',
      tagline: 'Safe\u0007Tagline',
      language: 'en',
    },
    authors: [{ id: 'auth-1', name: 'Editor', role: 'Lead', email: 'ed@example.com', bio: '' }],
    redirects: [],
    posts: [
      {
        id: 'p1',
        type: 'post',
        title: 'Post\u0008Title',
        slug: 'post-title',
        excerpt: 'Clean\u000Bexcerpt',
        status: 'published',
        hidden: false,
        authorId: 'auth-1',
        updatedAt: '2026-12-01T00:00:00.000Z',
        createdAt: '2026-12-01T00:00:00.000Z',
        heroImage: 'javascript:evil()',
      },
    ],
  } as unknown as CmsStateBundle;
}

test('safeInlineJsonString neutralizes script breakouts, HTML comments, and line separators', () => {
  const payload = {
    html: '</script><script>alert(1)</script><!--comment-->',
    sep: 'a\u2028b\u2029c&d',
  };
  const encoded = safeInlineJsonString(payload);
  assert.ok(!encoded.includes('</script>'), 'must not contain literal </script>');
  assert.ok(!encoded.includes('<'), 'must escape <');
  assert.ok(!encoded.includes('>'), 'must escape >');
  assert.ok(!encoded.includes('&'), 'must escape &');
  assert.ok(!encoded.includes('\u2028'), 'must escape U+2028');
  assert.ok(!encoded.includes('\u2029'), 'must escape U+2029');
  assert.deepEqual(JSON.parse(encoded), payload);
});

test('stripXmlControlChars removes illegal XML 1.0 characters while keeping tabs/newlines', () => {
  const dirty = 'Hello\u0000\u0007\u0008World\t\nOK\u001F!';
  assert.equal(stripXmlControlChars(dirty), 'HelloWorld\t\nOK!');
});

test('generateWebServerConfigs emits strict CSP, COOP, CORP, and X-Permitted-Cross-Domain-Policies across all 6 servers', () => {
  const configs = generateWebServerConfigs(createMinimalCmsState());
  const entries = Object.entries(configs).filter(([name]) => name !== '_redirects' && name !== '.nojekyll');
  assert.ok(entries.length >= 6, `expected at least 6 webserver header configs, got ${entries.length}`);
  for (const [name, body] of entries) {
    assert.ok(body && body.length > 0, `empty webserver config ${name}`);
    assert.match(body, /Content-Security-Policy/i, `${name} missing CSP`);
    assert.match(body, /Cross-Origin-Opener-Policy/i, `${name} missing COOP`);
    assert.match(body, /Cross-Origin-Resource-Policy/i, `${name} missing CORP`);
    assert.match(body, /X-Permitted-Cross-Domain-Policies/i, `${name} missing X-Permitted-Cross-Domain-Policies`);
    assert.match(body, /frame-ancestors (?:'|&#39;)self(?:'|&#39;)/i, `${name} missing frame-ancestors 'self'`);
    assert.match(body, /object-src (?:'|&#39;)none(?:'|&#39;)/i, `${name} missing object-src 'none'`);
  }
});

test('generateRssXml sanitizes dangerous site URLs and strips XML control characters', () => {
  const rss = generateRssXml(createMinimalCmsState());
  assert.ok(!rss.includes('javascript:'), 'RSS must never include javascript: URIs');
  assert.ok(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(rss), 'RSS must not include control chars');
  assert.match(rss, /<title>TestBlog<\/title>/);
  assert.match(rss, /<title>PostTitle<\/title>/);
});

test('reorderArrayByIndex moves items immutably and handles out-of-bounds safely', () => {
  const orig = ['a', 'b', 'c', 'd'];
  assert.deepEqual(reorderArrayByIndex(orig, 0, 2), ['b', 'c', 'a', 'd']);
  assert.deepEqual(reorderArrayByIndex(orig, 3, 1), ['a', 'd', 'b', 'c']);
  assert.deepEqual(reorderArrayByIndex(orig, 1, 1), ['a', 'b', 'c', 'd']);
  assert.deepEqual(reorderArrayByIndex(orig, -1, 2), orig);
  assert.deepEqual(reorderArrayByIndex(orig, 0, 99), orig);
  assert.deepEqual(orig, ['a', 'b', 'c', 'd']);
});

test('reorderSubItemByIndex reorders nested children only for the matching parent', () => {
  const tree = [
    { id: 'm1', children: [{ id: 'c1' }, { id: 'c2' }, { id: 'c3' }] },
    { id: 'm2', children: [{ id: 'd1' }, { id: 'd2' }] },
  ];
  const next = reorderSubItemByIndex(tree, 'm1', 2, 0);
  assert.deepEqual(
    next[0].children?.map((c) => c.id),
    ['c3', 'c1', 'c2']
  );
  assert.deepEqual(
    next[1].children?.map((c) => c.id),
    ['d1', 'd2']
  );
  assert.equal(tree[0].children[0].id, 'c1');
});

test('isSupportedMediaDropFile accepts valid media & Lottie files and rejects executables', () => {
  assert.equal(isSupportedMediaDropFile('photo.webp', 'image/webp'), true);
  assert.equal(isSupportedMediaDropFile('hero.lottie', ''), true);
  assert.equal(isSupportedMediaDropFile('anim.json', 'application/json'), true);
  assert.equal(isSupportedMediaDropFile('clip.mp4', 'video/mp4'), true);
  assert.equal(isSupportedMediaDropFile('track.mp3', 'audio/mpeg'), true);
  assert.equal(isSupportedMediaDropFile('spec.pdf', 'application/pdf'), true);
  assert.equal(isSupportedMediaDropFile('malware.exe', 'application/x-msdownload'), false);
  assert.equal(isSupportedMediaDropFile('script.sh', 'application/x-sh'), false);
});

test('Lottie JSON validation accepts standard icon document structures', () => {
  const sample = {
    v: '5.9.0',
    fr: 60,
    ip: 0,
    op: 120,
    w: 100,
    h: 100,
    layers: [{ ty: 4, nm: 'dot', ip: 0, op: 120, ks: {}, shapes: [] }],
  };
  assert.equal(isValidLottieJsonObject(sample).valid, true);
  assert.equal(isValidLottieJsonObject({ foo: 'bar' }).valid, false);
});
