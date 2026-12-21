import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  buildMenuItemsFromCmsMenu,
  buildMainMenuStaticCss,
  buildMainMenuStaticJs,
  createDefaultMainMenuBlock,
  normalizeMainMenuBlock,
  renderMainMenuStaticHtml,
  stripMacShortcuts,
} from '../src/utils/mainMenuBlock';
import {
  advanceSaveRender,
  beginSaveRender,
  completeSaveRender,
  failSaveRender,
  getSaveProgressState,
  resetSaveProgress,
  subscribeSaveProgress,
  trackSaveRender,
} from '../src/utils/saveProgress';
import {
  ANIMATED_GRADIENT_MODES,
  buildAnimatedGradientStaticCss,
  generateRandomMeshPoints,
  isAnimatedGradientVariant,
  normalizeAnimatedGradient,
  renderAnimatedGradientLayerHtml,
} from '../src/utils/animatedGradients';
import { buildRevisionBulletSummary } from '../src/utils/revisionDiff';
import {
  VIDEO_STORIES_ORIENTATIONS,
  VIDEO_STORIES_TRANSITIONS,
  buildVideoStoriesStaticCss,
  buildVideoStoriesStaticJs,
  createDefaultVideoStoriesConfig,
  renderVideoStoriesStaticHtml,
} from '../src/utils/videoStories';
import {
  createDefaultAssetTickerConfig,
  getAssetHistorySeries,
  resolveYahooFinanceSymbol,
} from '../src/utils/assetTicker';
import {
  CAROUSEL_3D_CURVATURES,
  buildCarousel3dStaticCss,
  buildCarousel3dStaticJs,
  computeCarousel3dCardTransform,
  createDefaultCarousel3dConfig,
  renderCarousel3dStaticHtml,
  resolveCarousel3dSlideHref,
} from '../src/utils/carousel3d';
import {
  DISINTEGRATING_PARTICLE_STYLES,
  DISINTEGRATING_TRANSITION_STYLES,
  normalizeBackgroundBlock,
  normalizeDisintegratingGallery,
} from '../src/utils/visualBlocks';
import { renderAnimationToStaticSvg, renderBlocksToStaticHtml } from '../src/utils/content';
import { buildModernBlocksRuntimeJs } from '../src/utils/modernBlocksExportAssets';
import { analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import { FlatFileCmsStore } from '../server/storage';
import { buildStaticSiteZip } from '../server/exporter';
import type { AnimationProject, ContentBlock, EntryRevision } from '../src/types/cms';

// 1. Main Menu (Radix Navigation / Dropdown + Reka Mobile Nav) & Zero Mac Shortcuts
test('Main Menu strips all Mac shortcuts and renders Radix viewport, dropdown, and Reka mobile drawer', () => {
  assert.equal(stripMacShortcuts('⌘K'), '');
  assert.equal(stripMacShortcuts('Cmd+Shift+P'), '');
  assert.equal(stripMacShortcuts('Command+S'), '');
  assert.equal(stripMacShortcuts('⌥+F'), '');
  assert.equal(stripMacShortcuts('Ctrl+S'), 'Ctrl+S');

  const cfg = normalizeMainMenuBlock({
    ...createDefaultMainMenuBlock(),
    brandLabel: 'Verselio Docs',
    desktopMode: 'hybrid',
    items: [
      {
        id: 'i-nav',
        label: 'Products',
        href: '#products',
        kind: 'viewport-panel',
        columns: 2,
        children: [
          {
            id: 'sl-1',
            label: 'Analytics',
            href: '/analytics.html',
            description: 'Privacy-first metrics ⌘K',
            badge: 'Cmd+A',
            groupHeading: 'Platform',
          },
          {
            id: 'sl-2',
            label: 'Export',
            href: '/export.html',
            badge: 'Ctrl+E',
            separatorBefore: true,
          },
        ],
      },
      {
        id: 'i-dd',
        label: 'Actions',
        href: '#actions',
        kind: 'dropdown',
        children: [
          {
            id: 'dd-1',
            label: 'New Entry Cmd+N',
            href: '/new.html',
            nestedLinks: [
              { id: 'nest-1', label: 'Blog Post ⌥P', href: '/post.html' },
            ],
          },
        ],
      },
    ],
  });

  const html = renderMainMenuStaticHtml(cfg, { blockId: 'test-top', isSiteHeader: true });
  assert.match(html, /data-vsl-main-menu="true"/);
  assert.match(html, /data-mm-viewport="true"/);
  assert.match(html, /data-mm-dd-host="true"/);
  assert.match(html, /data-mm-drawer="true"/);
  assert.match(html, /Ctrl\+E/);
  assert.doesNotMatch(html, /[⌘⌥⌃⇧]|Cmd\+|Command\+|Opt\+/i);

  const css = buildMainMenuStaticCss();
  const js = buildMainMenuStaticJs();
  assert.match(css, /\.vsl-mm-drawer-portal/);
  assert.match(js, /data-mm-drawer/);
});

test('buildMenuItemsFromCmsMenu syncs CMS header items cleanly with valid blog & store hrefs', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-menu-test-'));
  try {
    const store = new FlatFileCmsStore(tmpRoot);
    const state = store.getState();
    const headerMenu = state.menus.find((m) => m.position === 'header') || state.menus[0];
    const synced = buildMenuItemsFromCmsMenu(headerMenu, '../', 'viewport-panel');
    assert.ok(synced.length > 0);
    assert.equal(synced[0].label, headerMenu.items[0].label);
    const blogItem = synced.find((x) => /blog/i.test(x.label));
    if (blogItem) {
      assert.equal(blogItem.href, '../index.html');
    }
    const storeItem = synced.find((x) => /store/i.test(x.label));
    if (storeItem) {
      assert.equal(storeItem.href, '../store.html');
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

// 2. Save & Render Progress Bar State Machine
test('Save & Render progress store transitions across saving, rendering, done, and error phases', async () => {
  resetSaveProgress();
  const seen: string[] = [];
  const unsub = subscribeSaveProgress((st) => seen.push(`${st.phase}:${Math.round(st.percent)}`));

  beginSaveRender('Saving Post', 'Encrypting...');
  assert.equal(getSaveProgressState().phase, 'saving');
  assert.equal(getSaveProgressState().active, true);

  advanceSaveRender(72, 'Building static HTML...', 'rendering');
  assert.equal(getSaveProgressState().phase, 'rendering');
  assert.equal(getSaveProgressState().percent, 72);

  completeSaveRender('Done', 5);
  assert.equal(getSaveProgressState().phase, 'done');
  assert.equal(getSaveProgressState().percent, 100);

  const res = await trackSaveRender('Render Site', async () => 'ok', {
    startDetail: 'Analyzing',
    midDetail: 'Exporting',
    doneDetail: 'Complete',
  });
  assert.equal(res, 'ok');
  assert.equal(getSaveProgressState().phase, 'done');

  beginSaveRender('Failing Op');
  failSaveRender('Disk full', 5);
  assert.equal(getSaveProgressState().phase, 'error');

  unsub();
  resetSaveProgress();
  assert.ok(seen.length >= 4);
});

// 3. Animated Gradient & Mesh Generator (Background Block + Animator)
test('Animated Gradient Generator supports all 7 modes, mesh points, Background fullWidth, and Animator wrapper', () => {
  const expectedModes = [
    'grain-gradient',
    'glass',
    'smoke',
    'swirl',
    'waves',
    'layer-linear',
    'mesh-gradient',
  ] as const;
  assert.equal(ANIMATED_GRADIENT_MODES.length, 7);

  for (const mode of expectedModes) {
    assert.equal(isAnimatedGradientVariant(mode), true);
    const cfg = normalizeAnimatedGradient({ mode });
    const layer = renderAnimatedGradientLayerHtml(cfg, `test-${mode}`);
    assert.match(layer, new RegExp(`vsl-ag-mode-${mode}`));
  }

  const pts = generateRandomMeshPoints(['#060916', '#38bdf8', '#a855f7', '#ec4899'], 6);
  assert.equal(pts.length, 6);

  const bgBlock: ContentBlock = {
    id: 'blk-bg-mesh',
    type: 'background',
    data: {
      backgroundBlock: normalizeBackgroundBlock({
        variant: 'mesh-gradient',
        fullWidth: true,
        heading: 'Mesh Hero',
        animatedGradient: normalizeAnimatedGradient({ mode: 'mesh-gradient' }),
      }),
    },
  };
  const bgHtml = renderBlocksToStaticHtml([bgBlock], []);
  assert.match(bgHtml, /vsl-bg-block[^>]*is-full-width/);
  assert.match(bgHtml, /vsl-ag-mode-mesh-gradient/);

  const animProject: AnimationProject = {
    id: 'anim-grad-1',
    name: 'Mesh Stage',
    width: 600,
    height: 300,
    fps: 60,
    durationMs: 2400,
    background: '#0f172a',
    animatedBackground: { ...normalizeAnimatedGradient({ mode: 'swirl' }), enabled: true },
    triggers: [],
    updatedAt: '2026-01-01T00:00:00.000Z',
    layers: [],
  };
  const animSvg = renderAnimationToStaticSvg(animProject);
  assert.match(animSvg, /vsl-anim-stage-wrap/);
  assert.match(animSvg, /vsl-ag-mode-swirl/);

  const agCss = buildAnimatedGradientStaticCss();
  assert.match(agCss, /\.vsl-bg-block\.is-full-width/);
  assert.match(agCss, /\.vsl-ag-mesh-orb/);
});

// 4. Bullet-List Revision Summary
test('buildRevisionBulletSummary emits readable bullet points comparing revisions', () => {
  const prev: EntryRevision = {
    id: 'r1',
    revNumber: 1,
    createdAt: '2026-01-01T10:00:00.000Z',
    authorId: 'u-alice',
    note: 'Initial draft',
    title: 'Hello World',
    slug: 'hello-world',
    status: 'draft',
    editorMode: 'blocks',
    contentMarkdown: 'First version',
    contentHtml: '',
    blocks: [{ id: 'b1', type: 'paragraph', data: { text: 'One' } }],
  };
  const curr: EntryRevision = {
    id: 'r2',
    revNumber: 2,
    createdAt: '2026-01-02T12:00:00.000Z',
    authorId: 'u-alice',
    note: 'Added carousel',
    title: 'Hello Verselio',
    slug: 'hello-verselio',
    status: 'published',
    editorMode: 'blocks',
    contentMarkdown: 'First version with updates',
    contentHtml: '',
    blocks: [
      { id: 'b1', type: 'paragraph', data: { text: 'One' } },
      { id: 'b2', type: 'carousel_3d', data: {} },
    ],
  };
  const bullets = buildRevisionBulletSummary(curr, prev);
  assert.ok(bullets.length >= 3);
  assert.ok(bullets.some((b) => /Title/i.test(b)));
  assert.ok(bullets.some((b) => /Blocks:/i.test(b)));
  assert.ok(bullets.some((b) => /Status changed/i.test(b)));
});

// 5. Instagram-Style Swipeable Video Stories (Swipe Volume & Left-to-Right Next Video)
test('Video Stories renders segmented progress bar, transitions, orientation, removes persistent audio controls, and supports swipe volume HUD + full-width + transparent background', () => {
  assert.ok(VIDEO_STORIES_TRANSITIONS.length >= 7);
  assert.ok(VIDEO_STORIES_ORIENTATIONS.some((o) => o.id === 'horizontal-16-9'));
  assert.ok(VIDEO_STORIES_ORIENTATIONS.some((o) => o.id === 'vertical-9-16'));

  const cfg = createDefaultVideoStoriesConfig([
    { url: '/assets/clip1.mp4', title: 'Clip 1' },
    { url: '/assets/clip2.mp4', title: 'Clip 2' },
  ]);
  cfg.orientation = 'vertical-9-16';
  cfg.transition = 'cube-3d';
  cfg.fullWidth = true;
  cfg.transparentBackground = true;

  const html = renderVideoStoriesStaticHtml(cfg);
  assert.match(html, /data-vsl-video-stories="true"/);
  assert.match(html, /class="vsl-vs-progress"/);
  assert.match(html, /data-vs-vol-hud="true"/);
  assert.match(html, /is-full-width/);
  assert.match(html, /is-transparent/);
  // Strictly NO persistent audio controls or native video controls!
  assert.doesNotMatch(html, /data-vs-mute=/);
  assert.doesNotMatch(html, /data-vs-vol=/);
  assert.doesNotMatch(html, /vsl-vs-audio/);
  assert.doesNotMatch(html, /<video[^>]*\bcontrols\b/i);

  const css = buildVideoStoriesStaticCss();
  const js = buildVideoStoriesStaticJs();
  assert.match(css, /::-webkit-media-controls/);
  assert.match(css, /touch-action:\s*none/);
  assert.match(js, /data-vsl-video-stories/);
  assert.match(js, /pointerdown/);
});

// 6. Asset Ticker Real Historical Values
test('Asset Ticker formats real dated historical timestamps and maps bank equity symbols for Yahoo Finance', () => {
  const cfg = createDefaultAssetTickerConfig();
  const btc = cfg.assets[0];
  const now = Date.UTC(2026, 5, 15, 12, 0, 0);
  const timestamps = [now - 86400000 * 3, now - 86400000 * 2, now - 86400000, now];
  const values = [88420.5, 90115.25, 91450.0, 92890.75];
  const withReal = {
    ...btc,
    historicalSeries: { ...(btc.historicalSeries || {}), '7D': values },
    historicalMeta: {
      '7D': { timestamps, source: 'Binance', fetchedAt: new Date(now).toISOString(), isReal: true },
    },
  };

  const series = getAssetHistorySeries(withReal, '7D');
  assert.equal(series.isReal, true);
  assert.equal(series.source, 'Binance');
  assert.deepEqual(series.values, values);
  assert.equal(series.timestamps?.length, 4);
  assert.ok(series.pointLabels[0].includes('Jun'));

  assert.equal(
    resolveYahooFinanceSymbol({ ...btc, symbol: 'JPM', category: 'bank-equity', mic: 'XNYS' }),
    'JPM'
  );
  assert.equal(
    resolveYahooFinanceSymbol({ ...btc, symbol: 'BNP', category: 'bank-equity', mic: 'XPAR' }),
    'BNP.PA'
  );
  assert.equal(
    resolveYahooFinanceSymbol({ ...btc, symbol: 'HSBA', category: 'bank-equity', mic: 'XLON' }),
    'HSBA.L'
  );

  const modernJs = buildModernBlocksRuntimeJs({
    hasAssetTicker: true,
    hasDisintegratingGallery: true,
  } as ReturnType<typeof analyzeExportFeatures>);
  assert.match(modernJs, /\/api\/market\/history/);
  assert.match(modernJs, /market_chart\?vs_currency=usd/);
});

// 7. 3D Carousel Block
test('3D Carousel computes concave perspective transforms, fullscreen lightbox, and Page/Post forwarding', () => {
  assert.ok(CAROUSEL_3D_CURVATURES.some((c) => c.id === 'concave-arc'));
  const geomCfg = { curvature: 'concave-arc' as const, curveAngleDeg: 32, cardWidthPx: 300, cardGapPx: 26 };
  const center = computeCarousel3dCardTransform(0, geomCfg);
  const left = computeCarousel3dCardTransform(-1, geomCfg);
  const right = computeCarousel3dCardTransform(1, geomCfg);
  assert.equal(center.rotateY, 0);
  assert.ok(left.rotateY > 0);
  assert.ok(right.rotateY < 0);

  const cfg = createDefaultCarousel3dConfig([
    { url: '/assets/aistudio/comp-carousels.85a555168c_85a55516.webp', title: 'Rotary Phone' },
    { url: '/assets/aistudio/comp-carousels.85a555168c_85a55516.webp', title: 'Desk Lamp' },
  ]);
  cfg.slides[0].linkType = 'page';
  cfg.slides[0].pageId = 'pg-about';
  cfg.slides[1].linkType = 'post';
  cfg.slides[1].postId = 'pst-welcome';

  const mockPages = [{ id: 'pg-about', title: 'About', slug: 'about' }] as any;
  const mockPosts = [{ id: 'pst-welcome', title: 'Welcome', slug: 'welcome-post' }] as any;

  assert.equal(
    resolveCarousel3dSlideHref(cfg.slides[0], { publishedPages: mockPages, relativePrefix: '' }).href,
    'about.html'
  );
  assert.equal(
    resolveCarousel3dSlideHref(cfg.slides[1], { publishedPosts: mockPosts, relativePrefix: '../' }).href,
    '../posts/welcome-post.html'
  );

  const html = renderCarousel3dStaticHtml(cfg, {
    publishedPages: mockPages,
    publishedPosts: mockPosts,
    relativePrefix: '',
  });
  assert.match(html, /data-vsl-carousel-3d="true"/);
  assert.match(html, /data-c3d-lb="true"/);
  assert.match(html, /about\.html/);
  assert.match(html, /posts\/welcome-post\.html/);

  const css = buildCarousel3dStaticCss();
  const js = buildCarousel3dStaticJs();
  assert.match(css, /\.vsl-c3d-lb/);
  assert.match(js, /document\.body\.appendChild\(lb\)/);
});

// 8. Disintegrating Gallery Enhanced Particle Styles & Transitions
test('Disintegrating Gallery includes lights, waves, and all 8 particle & transition styles in HTML and Canvas2D JS', () => {
  assert.equal(DISINTEGRATING_PARTICLE_STYLES.length, 8);
  assert.equal(DISINTEGRATING_TRANSITION_STYLES.length, 8);
  assert.ok(DISINTEGRATING_PARTICLE_STYLES.some((p) => p.id === 'lights'));
  assert.ok(DISINTEGRATING_PARTICLE_STYLES.some((p) => p.id === 'waves'));

  const cfg = normalizeDisintegratingGallery({
    particleStyle: 'lights',
    transitionStyle: 'radial-wave',
    glowIntensity: 0.85,
    waveFrequency: 3.1,
    secondaryColor: '#ec4899',
    items: [{ id: 'f1', url: '/assets/img1.jpg', title: 'Aurora', alt: 'Aurora' }],
  });
  const html = renderBlocksToStaticHtml(
    [{ id: 'blk-dg', type: 'disintegrating_gallery', data: { disintegratingGallery: cfg } }],
    []
  );
  assert.match(html, /data-dg-particle="lights"/);
  assert.match(html, /data-dg-transition="radial-wave"/);

  const js = buildModernBlocksRuntimeJs({
    hasDisintegratingGallery: true,
  } as ReturnType<typeof analyzeExportFeatures>);
  assert.match(js, /pStyle === 'lights'/);
  assert.match(js, /pStyle === 'waves'/);
  assert.match(js, /tStyle === 'radial-wave'/);
  assert.match(js, /tStyle === 'spiral-reassemble'/);
});

// 9. Full Static Site Build Integration (CMS Top Menu on Pages & Posts + Tree-Shaken Modules)
test('Static site exporter renders Radix + Reka Top Menu across Pages and Posts and bundles new blocks', async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-2026-export-'));
  try {
    const store = new FlatFileCmsStore(tmpRoot);
    const state = store.getState();
    state.siteSettings.topMenuStyle = 'radix-reka';
    state.siteSettings.topMenuConfig = normalizeMainMenuBlock({
      syncFromCmsMenu: true,
      brandLabel: state.siteSettings.siteName,
    });

    state.posts[0].blocks.push(
      {
        id: 'b-vs',
        type: 'video_stories',
        data: {
          videoStories: createDefaultVideoStoriesConfig([
            { url: '/clip.mp4', title: 'Reel 1' },
          ]),
        },
      },
      {
        id: 'b-c3d',
        type: 'carousel_3d',
        data: {
          carousel3d: createDefaultCarousel3dConfig([
            { url: '/pic.jpg', title: 'Frame 1' },
          ]),
        },
      },
      {
        id: 'b-bg-ag',
        type: 'background',
        data: {
          backgroundBlock: normalizeBackgroundBlock({
            variant: 'grain-gradient',
            fullWidth: true,
            animatedGradient: normalizeAnimatedGradient({ mode: 'grain-gradient' }),
          }),
        },
      }
    );

    const outDir = path.join(tmpRoot, 'public-build');
    const built = await buildStaticSiteZip(state, outDir);
    const indexHtml = String(built.files['index.html'] || '');
    const postPath = `posts/${state.posts[0].slug}.html`;
    const postHtml = String(built.files[postPath] || '');
    const styleCss = String(built.files['assets/style.css'] || '');
    const siteJs = String(built.files['assets/site-fx.js'] || '');

    assert.match(indexHtml, /data-vsl-main-menu="true"/);
    assert.match(postHtml, /data-vsl-main-menu="true"/);
    assert.match(postHtml, /href="\.\.\/index\.html">Blog<\/a>/);
    assert.match(postHtml, /data-vsl-video-stories="true"/);
    assert.match(postHtml, /data-vsl-carousel-3d="true"/);
    assert.match(postHtml, /vsl-ag-mode-grain-gradient/);
    assert.doesNotMatch(indexHtml, /[⌘⌥⌃⇧]|Cmd\+|Command\+|Opt\+/i);

    assert.match(styleCss, /\.vsl-mm-root/);
    assert.match(styleCss, /\.vsl-vs-wrap/);
    assert.match(styleCss, /\.vsl-c3d-block/);
    assert.match(styleCss, /\.vsl-ag-stage/);
    assert.match(siteJs, /data-vsl-main-menu/);
    assert.match(siteJs, /data-vsl-video-stories/);
    assert.match(siteJs, /data-vsl-carousel-3d/);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
