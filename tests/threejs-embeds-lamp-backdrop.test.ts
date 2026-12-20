import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildThreeJsSceneStaticCss,
  buildThreeJsStaticModuleJs,
  createDefaultThreeJsSceneConfig,
  DEFAULT_CUSTOM_THREEJS_CODE,
  extractCustomThreeJsScenesFromState,
  hashThreeJsCustomCode,
  normalizeThreeJsSceneConfig,
  prepareCustomThreeJsCodeForRunner,
  renderThreeJsSceneStaticHtml,
} from '../src/utils/threeJsScene';
import {
  extractSocialUrlFromInput,
  normalizeSocialEmbed,
  resolveSocialEmbed,
} from '../src/utils/advancedBlocks';
import { normalizeLampEffect } from '../src/utils/visualBlocks';
import {
  buildFullscreenMediaStaticCss,
  buildFullscreenMediaStaticJs,
  renderFullscreenMediaStaticHtml,
} from '../src/utils/fullscreenMedia';
import { renderEntryBodyHtml } from '../src/utils/content';
import { buildModernBlocksRuntimeJs, buildModernBlocksStaticCss } from '../src/utils/modernBlocksExportAssets';
import { analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import { buildExportedStrictCsp, buildStaticSiteZip } from '../server/exporter';
import { FlatFileCmsStore } from '../server/storage';
import type { ContentBlock, PageEntry } from '../src/types/cms';

test('Three.js Scene: custom code normalization, import stripping, Full Width, and CSP-safe compiled module', () => {
  const rawModule = `
    import * as THREE from 'three';
    export default function init(THREE, scene) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
      scene.add(box);
      return { update(dt) { box.rotation.y += dt; } };
    }
  `;

  const prepared = prepareCustomThreeJsCodeForRunner(rawModule);
  assert.ok(!prepared.includes('import * as THREE'), 'import statements should be stripped for runner');
  assert.ok(prepared.includes('const __vslDefaultExport = function init(THREE, scene)'), 'export default function should be captured for execution');
  assert.ok(prepared.includes('__vslDefaultExport.length >= 2'), 'export default function should support both positional and destructured args');

  const cfg = normalizeThreeJsSceneConfig({
    sourceMode: 'custom',
    customCode: rawModule,
    customCodeFilename: 'orbit-box.mjs',
    fullWidth: true,
    heightPx: 520,
    title: 'Custom Scene Caption',
  });
  assert.equal(cfg.sourceMode, 'custom');
  assert.equal(cfg.fullWidth, true);
  assert.equal(cfg.customCodeFilename, 'orbit-box.mjs');

  const html = renderThreeJsSceneStaticHtml(cfg, ' data-vsl-scroll="fade-up"');
  assert.ok(html.includes('vsl-three-block is-full-width'), 'Full Width class should be emitted');
  assert.ok(!html.includes('data-vsl-scroll='), 'Three.js section should not be trapped behind scroll-reveal opacity');
  assert.ok(html.includes(hashThreeJsCustomCode(cfg.customCode || '')), 'Custom scene hash key should be referenced in config JSON');
  assert.ok(!html.includes('BoxGeometry'), 'Raw custom JS should NOT be embedded inline inside HTML');

  const key = hashThreeJsCustomCode(cfg.customCode || '');
  const moduleJs = buildThreeJsStaticModuleJs([
    { key, code: prepared },
    { key: 'broken_syntax_key', code: 'const x = {{{;' },
  ]);
  assert.ok(moduleJs.includes("import * as THREE from './three.module.js';"), 'Self-hosted Three.js ESM import required');
  assert.ok(moduleJs.includes('var CUSTOM_SCENES = {'), 'Compiled CUSTOM_SCENES registry should be emitted');
  assert.ok(moduleJs.includes(`"${key}"`), 'Valid custom scene should be compiled into CUSTOM_SCENES');
  assert.ok(moduleJs.includes('Custom Three.js syntax error:'), 'Invalid syntax should produce safe runtime error handler instead of breaking module');
  assert.ok(!moduleJs.includes('new Function('), 'Exported static module must never use new Function (strict CSP)');
  assert.ok(!moduleJs.includes('transmission:'), 'Should not use transmission on alpha:true renderer');

  const css = buildThreeJsSceneStaticCss();
  assert.ok(css.includes('.vsl-three-block.is-full-width'));
  assert.ok(css.includes('.vsl-three-error'));
  assert.ok(DEFAULT_CUSTOM_THREEJS_CODE.includes('THREE.TorusKnotGeometry'));
});

test('Social Embed: resolves Twitter/X (URL & blockquote) and all major social platforms safely', () => {
  // 1. Twitter / X URL
  const xRes = resolveSocialEmbed(
    normalizeSocialEmbed({
      platform: 'x',
      url: 'https://x.com/NASA/status/1823456789012345678?s=20',
      theme: 'dark',
    })
  );
  assert.equal(xRes.platform, 'x');
  assert.equal(
    xRes.embedSrc,
    'https://platform.twitter.com/embed/Tweet.html?id=1823456789012345678&dnt=true&theme=dark'
  );
  assert.equal(xRes.embedKind, 'post');

  // 2. Twitter / X pasted <blockquote class="twitter-tweet"> snippet
  const tweetSnippet = `<blockquote class="twitter-tweet"><p lang="en">Hello Verselio!</p>&mdash; User (@u) <a href="https://twitter.com/verselio/status/1900112233445566778?ref_src=twsrc%5Etfw">Jan 1, 2026</a></blockquote><script async src="https://platform.twitter.com/widgets.js"></script>`;
  const extractedTweetUrl = extractSocialUrlFromInput(tweetSnippet);
  assert.ok(extractedTweetUrl.includes('/status/1900112233445566778'));
  const xSnippetRes = resolveSocialEmbed(normalizeSocialEmbed({ url: tweetSnippet }));
  assert.equal(xSnippetRes.platform, 'x');
  assert.ok(xSnippetRes.embedSrc?.includes('id=1900112233445566778'));

  // 3. YouTube Shorts & youtu.be
  const ytShort = resolveSocialEmbed(normalizeSocialEmbed({ url: 'https://www.youtube.com/shorts/dQw4w9WgXcQ' }));
  assert.equal(ytShort.platform, 'youtube');
  assert.equal(ytShort.embedSrc, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0');

  // 4. Vimeo
  const vimeo = resolveSocialEmbed(normalizeSocialEmbed({ url: 'https://vimeo.com/76979871' }));
  assert.equal(vimeo.platform, 'vimeo');
  assert.equal(vimeo.embedSrc, 'https://player.vimeo.com/video/76979871?dnt=1');

  // 5. Instagram Reel
  const ig = resolveSocialEmbed(normalizeSocialEmbed({ url: 'https://www.instagram.com/reel/C8AbCdEf123/' }));
  assert.equal(ig.platform, 'instagram');
  assert.equal(ig.embedSrc, 'https://www.instagram.com/reel/C8AbCdEf123/embed/captioned/');

  // 6. TikTok
  const tt = resolveSocialEmbed(normalizeSocialEmbed({ url: 'https://www.tiktok.com/@studio/video/7345678901234567890' }));
  assert.equal(tt.platform, 'tiktok');
  assert.equal(tt.embedSrc, 'https://www.tiktok.com/embed/v2/7345678901234567890');

  // 7. LinkedIn post
  const li = resolveSocialEmbed(
    normalizeSocialEmbed({ url: 'https://www.linkedin.com/posts/verselio_static-cms-activity-7123456789012345678-AbCd/' })
  );
  assert.equal(li.platform, 'linkedin');
  assert.equal(li.embedSrc, 'https://www.linkedin.com/embed/feed/update/urn:li:activity:7123456789012345678');

  // 8. Spotify & SoundCloud
  const sp = resolveSocialEmbed(normalizeSocialEmbed({ url: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT' }));
  assert.equal(sp.embedSrc, 'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator');
  assert.equal(sp.embedKind, 'audio');

  const sc = resolveSocialEmbed(normalizeSocialEmbed({ url: 'https://soundcloud.com/forss/flickermood' }));
  assert.ok(sc.embedSrc?.startsWith('https://w.soundcloud.com/player/?url='));
  assert.equal(sc.embedKind, 'audio');

  // 9. Bluesky DID & handle URLs
  const bskyDid = resolveSocialEmbed(
    normalizeSocialEmbed({ url: 'https://bsky.app/profile/did:plc:z72i7hdynmk6r22z27h6tvur/post/3k7testpost12' })
  );
  assert.equal(
    bskyDid.embedSrc,
    'https://embed.bsky.app/embed/did%3Aplc%3Az72i7hdynmk6r22z27h6tvur/app.bsky.feed.post/3k7testpost12'
  );
  const bskyHandle = resolveSocialEmbed(
    normalizeSocialEmbed({ url: 'https://bsky.app/profile/bsky.app/post/3k7handlepost' })
  );
  assert.equal(bskyHandle.embedSrc, null);
  assert.deepEqual(bskyHandle.blueskyResolve, { handle: 'bsky.app', rkey: '3k7handlepost' });

  // 10. Mastodon public vs SSRF-blocked private host
  const masto = resolveSocialEmbed(
    normalizeSocialEmbed({ platform: 'mastodon', url: 'https://mastodon.social/@Gargron/109350692341573092' })
  );
  assert.equal(masto.embedSrc, 'https://mastodon.social/@Gargron/109350692341573092/embed');

  const blockedPrivate = resolveSocialEmbed(
    normalizeSocialEmbed({ platform: 'mastodon', url: 'http://127.0.0.1/@admin/123456' })
  );
  assert.equal(blockedPrivate.embedSrc, null);

  const blockedJs = resolveSocialEmbed(normalizeSocialEmbed({ url: 'javascript:alert(1)' }));
  assert.equal(blockedJs.embedSrc, null);
  assert.equal(blockedJs.safeLinkUrl, '');
});

test('Lamp Effect: optional Full Width normalization, static HTML class, and edge-to-edge CSS', () => {
  const defaultCfg = normalizeLampEffect({});
  assert.equal(defaultCfg.fullWidth, false);

  const fullCfg = normalizeLampEffect({ heading: 'Edge Lamp', fullWidth: true });
  assert.equal(fullCfg.fullWidth, true);

  const page = {
    id: 'p-lamp',
    type: 'page' as const,
    title: 'Lamp Test',
    slug: 'lamp-test',
    status: 'published' as const,
    editorMode: 'blocks' as const,
    blocks: [{ id: 'b-lamp', type: 'lamp_effect' as const, data: { lampEffect: fullCfg } }],
    contentMarkdown: '',
    contentHtml: '',
    seo: { metaTitle: 'Lamp Test', metaDescription: 'Lamp', canonicalUrl: '', ogImage: '', focusKeyword: '', noIndex: false },
    updatedAt: new Date().toISOString(),
  } as unknown as PageEntry;

  const html = renderEntryBodyHtml(page, [], [], []);
  assert.ok(html.includes('vsl-lamp-block is-full-width') || html.includes('vsl-lamp-block is-lit is-full-width'));

  const manifest = analyzeExportFeatures({
    posts: [],
    pages: [page],
    themes: [],
    plugins: [],
    menus: [],
    products: [],
    siteSettings: {} as never,
    cmsSettings: {} as never,
  } as never);
  const css = buildModernBlocksStaticCss(manifest);
  assert.ok(css.includes('.vsl-lamp-block.is-full-width'));
  assert.ok(css.includes('width:100vw'));
});

test('Fullscreen Media Background: Fixed Full-Page Backdrop avoids transform/isolation traps and portals fixed layer behind page blocks', () => {
  const html = renderFullscreenMediaStaticHtml(
    {
      mediaType: 'image',
      mediaUrl: 'https://example.com/bg.jpg',
      backdropMode: 'fixed-page',
      mediaOpacity: 0.75,
      blocks: [{ id: 'n1', type: 'paragraph', data: { text: 'Foreground block' } }],
    },
    () => '<p>Foreground block</p>',
    ' data-vsl-scroll="fade-up"'
  );

  // Outer fixed-page section must NOT carry data-vsl-scroll (prevents transform from trapping position:fixed)
  assert.ok(!html.includes('data-fsm-mode="fixed-page" data-vsl-scroll='), 'Outer fixed-page section must omit scroll-reveal transform');
  assert.ok(html.includes('data-vsl-fsm-fixed-layer="true"'), 'Fixed layer marker should exist');
  assert.ok(html.includes('<div class="vsl-fsm-stage" data-vsl-scroll="fade-up">'), 'Scroll attribute moves safely to foreground stage');

  const css = buildFullscreenMediaStaticCss();
  assert.ok(css.includes('.vsl-fullscreen-media.is-section {\n  overflow: hidden;\n  background: #020617;\n  isolation: isolate;\n}'));
  assert.ok(css.includes('.vsl-fullscreen-media.is-fixed-page {\n  min-height: auto;\n  background: transparent;\n  isolation: auto;'));
  assert.ok(css.includes('z-index: 0;'));
  assert.ok(css.includes('main#main-content {\n  position: relative;\n  z-index: 10;'));

  const js = buildFullscreenMediaStaticJs();
  assert.ok(js.includes("document.body.insertBefore(fixedLayer, document.body.firstChild)"), 'Runtime must portal fixed layer to document.body');
});

test('Static CMS Export: bundles custom Three.js scene, social embed CSP origins, and strict-origin-when-cross-origin referrer', async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-qa-'));
  try {
    const store = new FlatFileCmsStore(tmpRoot);
    const state = store.getState();

    const customCode = `
      import * as THREE from 'three';
      export default function build(THREE, scene) {
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), new THREE.MeshNormalMaterial());
        scene.add(mesh);
        return { update(dt) { mesh.rotation.x += dt; } };
      }
    `;

    const qaBlocks: ContentBlock[] = [
      {
        id: 'qa-fsm',
        type: 'fullscreen_media',
        data: {
          fullscreenMedia: {
            mediaType: 'image',
            mediaUrl: 'https://example.com/backdrop.jpg',
            backdropMode: 'fixed-page',
            mediaOpacity: 0.7,
            overlayColor: '#020617',
            overlayOpacity: 0.4,
            contentSurfaceColor: '#0f172a',
            contentSurfaceOpacity: 0.35,
            contentTextColor: '#f8fafc',
            contentMaxWidthPx: 960,
            contentAlign: 'center',
            verticalAlign: 'center',
            minHeightVh: 60,
            objectFit: 'cover',
            loop: true,
            playbackRate: 1,
            blocks: [{ id: 'qa-fsm-h', type: 'heading', data: { level: 2, text: 'Above Backdrop Heading' } }],
          },
        },
      },
      {
        id: 'qa-three-preset',
        type: 'threejs_scene',
        data: {
          threeJsScene: {
            ...createDefaultThreeJsSceneConfig(),
            fullWidth: false,
            title: 'Preset Scene',
          },
        },
      },
      {
        id: 'qa-three-custom',
        type: 'threejs_scene',
        data: {
          threeJsScene: normalizeThreeJsSceneConfig({
            sourceMode: 'custom',
            customCode,
            customCodeFilename: 'octahedron.js',
            fullWidth: true,
            heightPx: 440,
            title: 'Imported Custom Scene',
          }),
        },
      },
      {
        id: 'qa-tweet',
        type: 'social_embed',
        data: {
          socialEmbed: normalizeSocialEmbed({
            platform: 'x',
            url: 'https://x.com/NASA/status/1823456789012345678',
            title: 'NASA Tweet',
            theme: 'dark',
          }),
        },
      },
      {
        id: 'qa-mastodon',
        type: 'social_embed',
        data: {
          socialEmbed: normalizeSocialEmbed({
            platform: 'mastodon',
            url: 'https://mastodon.social/@Gargron/109350692341573092',
            title: 'Mastodon Post',
          }),
        },
      },
      {
        id: 'qa-bsky',
        type: 'social_embed',
        data: {
          socialEmbed: normalizeSocialEmbed({
            platform: 'bluesky',
            url: 'https://bsky.app/profile/bsky.app/post/3k7handlepost',
            title: 'Bluesky Post',
          }),
        },
      },
      {
        id: 'qa-lamp',
        type: 'lamp_effect',
        data: {
          lampEffect: normalizeLampEffect({
            heading: 'Full-Width Lamp Stage',
            fullWidth: true,
            animateOnScroll: false,
          }),
        },
      },
    ];

    state.pages.push({
      ...state.pages[0],
      id: 'qa-showcase',
      title: 'QA Showcase',
      slug: 'qa-showcase',
      status: 'published',
      editorMode: 'blocks',
      blocks: qaBlocks,
      contentMarkdown: '',
      contentHtml: '',
      seo: { metaTitle: 'QA Showcase', metaDescription: 'QA', canonicalUrl: '', ogImage: '', focusKeyword: '', noIndex: false },
      updatedAt: new Date().toISOString(),
    });

    const extracted = extractCustomThreeJsScenesFromState(state);
    assert.equal(extracted.length, 1);

    const csp = buildExportedStrictCsp(state);
    assert.ok(csp.includes('https://platform.twitter.com'), 'CSP must allow Twitter/X embed frame');
    assert.ok(csp.includes('https://www.youtube-nocookie.com'), 'CSP must allow YouTube embed frame');
    assert.ok(csp.includes('https://www.instagram.com'), 'CSP must allow Instagram embed frame');
    assert.ok(csp.includes('https://mastodon.social'), 'CSP must dynamically allow published Mastodon instance origin');
    assert.ok(csp.includes('https://public.api.bsky.app'), 'CSP connect-src must allow Bluesky handle resolver when used');
    assert.ok(csp.includes("script-src 'self'"), 'Strict CSP script-src must remain self-only');

    const artifacts = await buildStaticSiteZip(state);
    assert.ok(artifacts.files['assets/three.module.js'], 'three.module.js must be bundled');
    assert.ok(artifacts.files['assets/three.core.js'], 'three.core.js must be bundled');
    assert.ok(artifacts.files['assets/three-scenes.js'], 'three-scenes.js must be bundled');
    assert.ok(artifacts.files['assets/three-scenes.js'].includes('OctahedronGeometry'), 'Compiled custom Three.js code must be in assets/three-scenes.js');

    const pageHtml = artifacts.files['qa-showcase.html'];
    assert.ok(pageHtml, 'qa-showcase.html must be emitted');
    assert.ok(pageHtml.includes('<meta name="referrer" content="strict-origin-when-cross-origin" />'));
    assert.ok(pageHtml.includes('assets/three-scenes.js'), 'Page must load three-scenes.js ES module');
    assert.ok(pageHtml.includes('https://platform.twitter.com/embed/Tweet.html?id=1823456789012345678&amp;dnt=true&amp;theme=dark'));
    assert.ok(pageHtml.includes('https://mastodon.social/@Gargron/109350692341573092/embed'));
    assert.ok(pageHtml.includes('data-vsl-bsky-handle="bsky.app"'));
    assert.ok(pageHtml.includes('vsl-lamp-block is-lit is-full-width'));
    assert.ok(pageHtml.includes('data-vsl-fsm-fixed-layer="true"'));

    const runtimeJs = buildModernBlocksRuntimeJs(analyzeExportFeatures(state));
    assert.ok(runtimeJs.includes('twttr.private.resize'), 'Social embed runtime should auto-resize tweets');
    assert.ok(runtimeJs.includes('resolveHandle'), 'Social embed runtime should hydrate Bluesky handle embeds');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
