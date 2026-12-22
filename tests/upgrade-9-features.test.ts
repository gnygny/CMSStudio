import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { FlatFileCmsStore } from '../server/storage';
import { convertUploadedMediaBuffer } from '../server/mediaConverter';
import { buildStaticSiteZip } from '../server/exporter';
import {
  P5JS_BUILTIN_PRESETS,
  createDefaultP5jsBlockConfig,
  normalizeP5jsBlockConfig,
  upsertP5jsLibraryScript,
  deleteP5jsLibraryScript,
  computeP5jsSketchKey,
  collectP5jsExportFiles,
  renderP5jsBlockStaticHtml,
  buildP5jsStaticCss,
  buildP5jsStaticJs,
} from '../src/utils/p5jsBlock';
import {
  isVideoMediaItem,
  filterMediaLibraryItems,
  togglePickedMediaId,
} from '../src/utils/mediaPickerFilter';
import {
  MAIN_MENU_SURFACE_STYLES,
  createDefaultMainMenuBlock,
  normalizeMainMenuBlock,
  analyzeCmsStructureForMenu,
  renderMainMenuStaticHtml,
  buildMainMenuStaticCss,
} from '../src/utils/mainMenuBlock';
import {
  createDefaultFlickitySlider,
  normalizeFlickitySlider,
} from '../src/utils/interactiveBlocks';
import { buildModernBlocksStaticCss } from '../src/utils/modernBlocksExportAssets';
import {
  VFX_IMAGE_EFFECT_PRESETS,
  createDefaultVfxImageEffect,
  normalizeVfxImageEffect,
  renderVfxImageStaticHtml,
  buildVfxImageStaticCss,
  buildVfxImageStaticJs,
} from '../src/utils/vfxImageEffects';
import {
  normalizeLottieBlockConfig,
  renderLottieBlockStaticHtml,
} from '../src/utils/uiArcBlocks';
import { orderDestinationPagesForOrigin } from '../src/utils/siteStructureGraph';
import { renderBlocksToStaticHtml } from '../src/utils/content';
import { analyzeExportFeatures } from '../src/utils/exportAnalyzer';
import { buildUiArcStaticCss, buildUiArcStaticJs } from '../src/utils/uiArcExportAssets';
import { ALL_EPUB_BLOCK_TYPES } from '../src/utils/epub';
import type { ContentBlock, MediaItem, PageEntry, PostEntry, MenuCollection } from '../src/types/cms';

// 1. FFmpeg missing fallback: import images and videos as-is in original format
test('1. FFmpeg missing fallback keeps JPG/PNG and MP4 in original format without failing', async () => {
  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01, 0x02]);
  const mp4Bytes = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]);
  const missingBin = '__verselio_nonexistent_ffmpeg_bin_test__';

  const imgRes = await convertUploadedMediaBuffer({
    filename: 'hero-shot.png',
    mimeType: 'image/png',
    buffer: pngBytes,
    ffmpegCommand: missingBin,
  });
  assert.equal(imgRes.fallbackReason, 'ffmpeg-not-installed');
  assert.equal(imgRes.targetFormat, 'original');
  assert.equal(imgRes.outputFilename, 'hero-shot.png');
  assert.equal(imgRes.mimeType, 'image/png');
  assert.deepEqual(imgRes.buffer, pngBytes);

  const vidRes = await convertUploadedMediaBuffer({
    filename: 'reel-clip.mp4',
    mimeType: 'video/mp4',
    buffer: mp4Bytes,
    ffmpegCommand: missingBin,
  });
  assert.equal(vidRes.fallbackReason, 'ffmpeg-not-installed');
  assert.equal(vidRes.targetFormat, 'original');
  assert.equal(vidRes.outputFilename, 'reel-clip.mp4');
  assert.equal(vidRes.mimeType, 'video/mp4');
  assert.deepEqual(vidRes.buffer, mp4Bytes);
});

// 2. p5.js block: fullWidth, fullscreen control, persistent library CRUD, strict-CSP static export & tree-shaking
test('2. p5.js block normalization, library CRUD, strict-CSP sketch files, and ZIP tree-shaking', async () => {
  assert.ok(P5JS_BUILTIN_PRESETS.length >= 6);
  const def = createDefaultP5jsBlockConfig();
  assert.equal(def.showFullscreenControl, true);
  assert.equal(def.fullWidth, false);

  const custom = normalizeP5jsBlockConfig({
    title: 'Generative Aurora',
    fullWidth: true,
    showFullscreenControl: true,
    code: 'function setup(){ createCanvas(400, 300); } function draw(){ background(12); }',
  });
  assert.equal(custom.fullWidth, true);
  assert.equal(custom.showFullscreenControl, true);

  // Script Library CRUD
  const addRes = upsertP5jsLibraryScript([], {
    name: 'My Aurora Sketch',
    category: 'Custom',
    description: 'Interactive waves',
    code: custom.code,
    backgroundColor: '#050814',
    heightPx: 480,
  });
  assert.equal(addRes.library.length, 1);
  assert.equal(addRes.saved.name, 'My Aurora Sketch');

  const updRes = upsertP5jsLibraryScript(addRes.library, {
    id: addRes.saved.id,
    name: 'My Aurora Sketch v2',
    code: custom.code + '\n// v2',
  });
  assert.equal(updRes.library.length, 1);
  assert.equal(updRes.saved.name, 'My Aurora Sketch v2');

  const afterDel = deleteP5jsLibraryScript(updRes.library, updRes.saved.id);
  assert.equal(afterDel.length, 0);

  // Strict-CSP HTML + nested layoutGrid collection
  const key = computeP5jsSketchKey(custom);
  const html = renderP5jsBlockStaticHtml(custom);
  assert.match(html, /is-full-width/);
  assert.match(html, /data-p5js-fullscreen="true"/);
  assert.match(html, new RegExp(`assets/p5-sketch-${key}\\.html`));
  assert.match(buildP5jsStaticCss(), /\.vsl-p5js-block\.is-full-width/);
  assert.match(buildP5jsStaticJs(), /requestFullscreen/);

  const nestedBlocks: ContentBlock[] = [
    {
      id: 'lg-1',
      type: 'layout_grid',
      data: {
        layoutGrid: {
          preset: '2-col',
          columns: [
            {
              id: 'col-1',
              blocks: [{ id: 'p5-nested', type: 'p5js', data: { p5jsBlock: custom } }],
            },
          ],
        } as never,
      },
    },
  ];
  const collected = collectP5jsExportFiles([nestedBlocks]);
  assert.ok(collected[`assets/p5-sketch-${key}.html`]);
  assert.ok(collected[`assets/p5-sketch-${key}.js`]);
  assert.match(collected[`assets/p5-sketch-${key}.html`], /src="\.\/p5\.min\.js"/);
  assert.doesNotMatch(collected[`assets/p5-sketch-${key}.html`], /<script>[^<]+<\/script>/);

  // Verify static site ZIP bundles assets/p5.min.js ONLY when p5js is present
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vsl-p5-export-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const baseState = store.getState();

    // Without p5js: p5.min.js must NOT be bundled
    const outWithout = await buildStaticSiteZip(baseState);
    const zipWithout = await JSZip.loadAsync(outWithout.zipBuffer);
    assert.equal(zipWithout.file('assets/p5.min.js'), null);

    // With p5js block on first published page: p5.min.js + sketch files MUST be bundled
    const stateWithP5 = structuredClone(baseState);
    stateWithP5.pages[0].blocks.push({
      id: 'blk-p5-live',
      type: 'p5js',
      data: { p5jsBlock: custom },
    });
    const outWith = await buildStaticSiteZip(stateWithP5);
    const zipWith = await JSZip.loadAsync(outWith.zipBuffer);
    assert.ok(zipWith.file('assets/p5.min.js'));
    assert.ok(zipWith.file(`assets/p5-sketch-${key}.html`));
    assert.ok(zipWith.file(`assets/p5-sketch-${key}.js`));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

// 3. Suppress Three.js 3D Scene from block picker & EPUB active block types
test('3. Three.js 3D Scene is suppressed from EntryEditor block picker and EPUB active types while p5js is included', () => {
  const editorSrc = fs.readFileSync(path.resolve('src/components/EntryEditor.tsx'), 'utf8');
  const blockOptionsMatch = editorSrc.match(/const BLOCK_OPTIONS[\s\S]*?];/);
  assert.ok(blockOptionsMatch, 'BLOCK_OPTIONS array must exist in EntryEditor.tsx');
  assert.doesNotMatch(blockOptionsMatch[0], /type:\s*'threejs_scene'/);
  assert.match(blockOptionsMatch[0], /type:\s*'p5js'/);
  assert.equal(ALL_EPUB_BLOCK_TYPES.includes('threejs_scene'), false);
  assert.equal(ALL_EPUB_BLOCK_TYPES.includes('p5js'), true);
});

// 4. Video Story media picker filter, search & selection toggling
test('4. Video Story media picker filters video items accurately, supports search, and toggles multi-selection', () => {
  const media = [
    {
      id: 'm-vid-1',
      filename: 'sunset-drone.mp4',
      title: 'Sunset Drone Aerial',
      url: '/media/sunset-drone.mp4',
      mimeType: 'video/mp4',
      kind: 'video',
      sizeBytes: 500000,
      tags: ['travel', 'reel'],
      uploadedAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'm-vid-2',
      filename: 'studio-loop.avif',
      title: 'Studio Product Loop',
      url: '/media/studio-loop.avif',
      mimeType: 'image/avif',
      kind: 'animated',
      convertedTo: 'avif',
      convertedFrom: 'video/mp4',
      sizeBytes: 320000,
      tags: ['product'],
      uploadedAt: '2026-01-02T00:00:00Z',
    },
    {
      id: 'm-img-1',
      filename: 'portrait.webp',
      title: 'Portrait Photo',
      url: '/media/portrait.webp',
      mimeType: 'image/webp',
      kind: 'image',
      sizeBytes: 90000,
      tags: ['portrait'],
      uploadedAt: '2026-01-03T00:00:00Z',
    },
  ] as unknown as MediaItem[];

  assert.equal(isVideoMediaItem(media[0]), true);
  assert.equal(isVideoMediaItem(media[1]), true);
  assert.equal(isVideoMediaItem(media[2]), false);

  const allVideos = filterMediaLibraryItems(media, { accept: 'video', tab: 'video', query: '' });
  assert.equal(allVideos.length, 2);

  const searchByTag = filterMediaLibraryItems(media, { accept: 'video', tab: 'video', query: 'reel' });
  assert.deepEqual(searchByTag.map((m) => m.id), ['m-vid-1']);

  const searchByTitle = filterMediaLibraryItems(media, { accept: 'video', tab: 'video', query: 'studio' });
  assert.deepEqual(searchByTitle.map((m) => m.id), ['m-vid-2']);

  let picked: string[] = [];
  picked = togglePickedMediaId(picked, 'm-vid-1');
  picked = togglePickedMediaId(picked, 'm-vid-2');
  assert.deepEqual(picked, ['m-vid-1', 'm-vid-2']);
  picked = togglePickedMediaId(picked, 'm-vid-1');
  assert.deepEqual(picked, ['m-vid-2']);
});

// 5. CMS Top Menu (Pages & Posts): 12 styles, light/dark, separate title & menu positions, CMS structure analysis
test('5. MainMenuBlock provides 12 styles, light/dark adaptive CSS, independent title/menu slots, and CMS structure analysis', () => {
  assert.ok(MAIN_MENU_SURFACE_STYLES.length >= 12);

  const cfg = normalizeMainMenuBlock({
    ...createDefaultMainMenuBlock(),
    surface: 'gradient-aurora',
    themeMode: 'auto',
    brandPosition: 'center',
    menuPosition: 'right',
    bgColor: '#ffffff',
    textColor: '#0f172a',
    darkBgColor: '#0b1120',
    darkTextColor: '#f8fafc',
  });
  assert.equal(cfg.surface, 'gradient-aurora');
  assert.equal(cfg.brandPosition, 'center');
  assert.equal(cfg.menuPosition, 'right');
  assert.equal(cfg.themeMode, 'auto');

  const menus: MenuCollection[] = [
    {
      id: 'menu-header',
      name: 'Primary Header',
      position: 'header',
      subMenuStyle: 'dropdown',
      items: [
        { id: 'mi-home', label: 'Home', target: 'home', linkType: 'page', openInNewTab: false, order: 1, children: [] },
        { id: 'mi-about', label: 'About', target: 'about', linkType: 'page', openInNewTab: false, order: 2, children: [] },
        { id: 'mi-secret', label: 'Hidden Page', target: 'secret', linkType: 'page', openInNewTab: false, order: 3, children: [] },
        { id: 'mi-store', label: 'Store', target: '/store.html', linkType: 'store', openInNewTab: false, order: 4, children: [] },
      ],
    },
  ];
  const pages = [
    { id: 'p-home', title: 'Home', slug: 'home', excerpt: 'Welcome', status: 'published', blocks: [], updatedAt: '' },
    { id: 'p-about', title: 'About', slug: 'about', excerpt: 'About studio', status: 'published', blocks: [], updatedAt: '' },
    { id: 'p-team', title: 'Our Team', slug: 'team', excerpt: 'Meet the editors', status: 'published', parentId: 'p-about', blocks: [], updatedAt: '' },
    { id: 'p-secret', title: 'Secret', slug: 'secret', excerpt: '', status: 'published', hidden: true, blocks: [], updatedAt: '' },
  ] as unknown as PageEntry[];
  const posts = [
    {
      id: 'post-1',
      title: 'First Launch',
      slug: 'first-launch',
      excerpt: 'Launch notes',
      status: 'published',
      categoryIds: [],
      tags: [],
      blocks: [],
      monthFolder: '2026-01',
      updatedAt: '',
    },
  ] as unknown as PostEntry[];

  const analysis = analyzeCmsStructureForMenu({
    menus,
    pages,
    posts,
    siteSettings: { storeHidden: true },
  });
  // Hidden page and hidden store must be filtered out
  assert.equal(analysis.stats.filteredHiddenCount, 2);
  // Child page "Our Team" must auto-attach under About via parentId
  assert.equal(analysis.stats.autoAttachedHierarchyCount, 1);
  const aboutItem = analysis.items.find((i) => i.label === 'About');
  assert.ok(aboutItem);
  assert.ok((aboutItem.children || []).some((c) => c.label === 'Our Team' && c.href === 'team.html'));

  const html = renderMainMenuStaticHtml(
    { ...cfg, syncFromCmsMenu: true, cmsMenuId: 'menu-header' },
    { menus, pages, posts, siteSettings: { storeHidden: true } }
  );
  assert.match(html, /data-mm-brand-pos="center"/);
  assert.match(html, /data-mm-menu-pos="right"/);
  assert.match(html, /data-mm-theme-mode="auto"/);
  assert.match(html, /vsl-mm-surf-gradient-aurora/);
  assert.match(html, /Our Team/);

  const css = buildMainMenuStaticCss();
  assert.match(css, /vsl-mm-theme-dark/);
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(css, /\.vsl-mm-surf-translucent-ribbon/);
});

// 6. Flickity Interactive Slider optional Full Width
test('6. Flickity Interactive Slider supports optional Full Width toggle and full-bleed CSS', () => {
  const def = createDefaultFlickitySlider();
  assert.equal(def.fullWidth, false);

  const fw = normalizeFlickitySlider({ fullWidth: true });
  assert.equal(fw.fullWidth, true);

  const fkBlock: ContentBlock = { id: 'fk-1', type: 'flickity_slider', data: { flickitySlider: fw } };
  const html = renderBlocksToStaticHtml([fkBlock]);
  assert.match(html, /vsl-flickity[^"]*is-full-width/);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vsl-fk-css-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const st = store.getState();
    st.pages[0].blocks.push(fkBlock);
    const fkManifest = analyzeExportFeatures(st);
    assert.match(buildModernBlocksStaticCss(fkManifest), /\.vsl-flickity\.is-full-width/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

// 7. Image Block Display Effects + 20 customizable VFX-JS effects
test('7. Image Block exposes 20 customizable VFX-JS effects and bundles CSS/JS only when enabled', () => {
  assert.equal(VFX_IMAGE_EFFECT_PRESETS.length, 20);
  const uniqueIds = new Set(VFX_IMAGE_EFFECT_PRESETS.map((p) => p.id));
  assert.equal(uniqueIds.size, 20);

  const def = createDefaultVfxImageEffect();
  assert.equal(def.enabled, false);

  const vfxCfg = normalizeVfxImageEffect({
    enabled: true,
    effectId: 'vfx-voronoi',
    intensity: 74,
    speed: 1.5,
    scale: 48,
    interactivePointer: true,
    primaryColor: '#22d3ee',
    secondaryColor: '#a855f7',
  });
  assert.equal(vfxCfg.enabled, true);
  assert.equal(vfxCfg.effectId, 'vfx-voronoi');

  const directHtml = renderVfxImageStaticHtml({
    imgHtml: '<img src="/media/hero.webp" alt="Hero" />',
    cfg: vfxCfg,
    wrapClasses: 'vsl-img-wrap',
    parallaxAttr: '',
    vigHtml: '',
  });
  assert.match(directHtml, /data-vsl-vfx-img="true"/);
  assert.match(directHtml, /data-vfx-effect="vfx-voronoi"/);

  const imgBlock: ContentBlock = {
    id: 'img-vfx-1',
    type: 'image',
    data: { url: '/media/hero.webp', alt: 'Hero', vfxEffect: vfxCfg },
  };
  const rendered = renderBlocksToStaticHtml([imgBlock]);
  assert.match(rendered, /data-vsl-vfx-img="true"/);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vsl-vfx-feat-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const st = store.getState();
    st.pages[0].blocks.push(imgBlock);
    const features = analyzeExportFeatures(st);
    assert.equal(features.hasVfxImageEffects, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  assert.match(buildVfxImageStaticCss(), /\.vsl-vfx-wrap/);
  assert.match(buildVfxImageStaticJs(), /data-vsl-vfx-img/);
  const vfxOnlyFlags = {
    splitButton: false,
    floatingButtons: false,
    expandableCard: false,
    bubbleAnimation: false,
    lottie: false,
    iconShowcase: false,
    announcementBar: false,
    countdown: false,
    metricCard: false,
    cardStack: false,
    audioReader: false,
    uiarcChart: false,
    imageCompare: false,
    themeSwitchAnimation: 'none' as const,
    themeSwitchDurationMs: 500,
    megaMenuMorph: false,
    pin3d: false,
    vfxImage: true,
  };
  assert.match(buildUiArcStaticCss(vfxOnlyFlags), /vsl-vfx-wrap/);
  assert.match(buildUiArcStaticJs(vfxOnlyFlags), /data-vsl-vfx-img/);
});

// 8. Lottie Block optional Play Button & Progress Bar
test('8. Lottie Block toggles Play button and Progress bar independently with backward compatibility', () => {
  // Both enabled (default)
  const bothHtml = renderLottieBlockStaticHtml({ showPlayButton: true, showProgressBar: true });
  assert.match(bothHtml, /vsl-lt-play/);
  assert.match(bothHtml, /vsl-lt-scrub/);

  // Play button only
  const playOnlyHtml = renderLottieBlockStaticHtml({ showPlayButton: true, showProgressBar: false });
  assert.match(playOnlyHtml, /vsl-lt-play/);
  assert.doesNotMatch(playOnlyHtml, /vsl-lt-scrub/);

  // Progress bar only
  const progressOnlyHtml = renderLottieBlockStaticHtml({ showPlayButton: false, showProgressBar: true });
  assert.doesNotMatch(progressOnlyHtml, /vsl-lt-play/);
  assert.match(progressOnlyHtml, /vsl-lt-scrub/);

  // Neither enabled: entire control strip omitted
  const noneHtml = renderLottieBlockStaticHtml({ showPlayButton: false, showProgressBar: false });
  assert.doesNotMatch(noneHtml, /vsl-lottie-ctrl/);
  assert.doesNotMatch(noneHtml, /vsl-lt-play/);
  assert.doesNotMatch(noneHtml, /vsl-lt-scrub/);

  // Backward compatibility: legacy showControls: false disables both
  const legacyNorm = normalizeLottieBlockConfig({ showControls: false });
  assert.equal(legacyNorm.showPlayButton, false);
  assert.equal(legacyNorm.showProgressBar, false);
});

// 9. Structure Canvas `+` default destination puts origin page FIRST
test('9. orderDestinationPagesForOrigin places the clicked origin page first while keeping other pages intact', () => {
  const pages = [
    { id: 'p-1', title: 'Home', slug: 'home', status: 'published', blocks: [], updatedAt: '' },
    { id: 'p-2', title: 'Services', slug: 'services', status: 'published', blocks: [], updatedAt: '' },
    { id: 'p-3', title: 'Pricing', slug: 'pricing', status: 'published', blocks: [], updatedAt: '' },
  ] as unknown as PageEntry[];

  const orderedFromPricing = orderDestinationPagesForOrigin(pages, 'pricing');
  assert.deepEqual(
    orderedFromPricing.map((p) => p.slug),
    ['pricing', 'home', 'services']
  );

  const orderedWithSlash = orderDestinationPagesForOrigin(pages, '/services.html');
  assert.deepEqual(
    orderedWithSlash.map((p) => p.slug),
    ['services', 'home', 'pricing']
  );

  const orderedNone = orderDestinationPagesForOrigin(pages, undefined);
  assert.deepEqual(
    orderedNone.map((p) => p.slug),
    ['home', 'services', 'pricing']
  );
});
