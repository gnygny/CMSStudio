import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildAudioReaderFallbackStaticJs,
  buildAudioReaderStaticModuleJs,
  createDefaultAudioReaderConfig,
  renderAudioReaderStaticHtml,
} from '../src/utils/audioReader';
import {
  buildP5jsBootShimJs,
  buildP5jsSandboxSrcdoc,
  collectP5jsExportFiles,
  createDefaultP5jsBlockConfig,
  renderP5jsBlockStaticHtml,
} from '../src/utils/p5jsBlock';
import {
  buildSearchMatchSnippet,
  extractBlocksSearchText,
  extractEntrySearchText,
  scoreSearchIndexItem,
} from '../src/utils/blockSearch';
import {
  buildVinylPlayerStaticCss,
  buildVinylPlayerStaticJs,
  createDefaultVinylPlayerConfig,
  normalizeVinylPlayerConfig,
  renderVinylCenterLabelSvg,
  renderVinylPlayerStaticHtml,
} from '../src/utils/vinylMusicPlayer';
import { renderBlocksToStaticHtml } from '../src/utils/content';
import { buildExportedStrictCsp, buildStaticSiteZip } from '../server/exporter';
import { FlatFileCmsStore } from '../server/storage';
import type { ContentBlock } from '../src/types/cms';

test('Audio Reader renders embedded <audio> + canvas spectrum + strict CSP blob media-src + classic file:// fallback', () => {
  const cfg = createDefaultAudioReaderConfig('/api/media/demo-audio', 'Midnight Tape');
  const html = renderAudioReaderStaticHtml(cfg);
  assert.match(html, /<audio[^>]+data-vsl-ar-audio="true"/);
  assert.match(html, /<canvas[^>]+data-vsl-ar-canvas="true"/);

  const modJs = buildAudioReaderStaticModuleJs();
  assert.match(modJs, /import WaveSurfer from '\.\/wavesurfer\.esm\.js'/);
  assert.match(modJs, /media:\s*audioEl/);

  const fallbackJs = buildAudioReaderFallbackStaticJs();
  assert.match(fallbackJs, /data-vsl-ar-audio/);
  assert.match(fallbackJs, /data-vsl-ar-canvas/);

  const csp = buildExportedStrictCsp();
  assert.match(csp, /media-src 'self' data: blob: https:/);
});

test('p5.js block ships offline translation boot shim, supports pre-inlined p5 source in srcDoc, and emits strict-CSP export files', () => {
  const cfg = createDefaultP5jsBlockConfig();
  const shim = buildP5jsBootShimJs();
  assert.ok(shim.includes('jsdelivr'), 'p5 boot shim intercepts jsdelivr translation fetches');
  assert.ok(shim.includes('en-US'), 'p5 boot shim intercepts en-US.json translation fetches');

  const fakeP5Bundle = `/* INLINE_P5_STUB */ ${'x'.repeat(1200)}`;
  const srcdoc = buildP5jsSandboxSrcdoc(cfg, '/vendor/p5.min.js', 'test-id', fakeP5Bundle);
  assert.match(srcdoc, /INLINE_P5_STUB/);
  assert.doesNotMatch(srcdoc, /<script src="\/vendor\/p5\.min\.js">/);

  const staticHtml = renderP5jsBlockStaticHtml(cfg, '', '');
  assert.doesNotMatch(staticHtml, /loading="lazy"/);
  assert.match(staticHtml, /assets\/p5-sketch-/);

  const files = collectP5jsExportFiles([[{ type: 'p5js', data: { p5jsBlock: cfg } }]]);
  assert.ok(files['assets/p5-boot.js'], 'must emit assets/p5-boot.js');
  const htmlKey = Object.keys(files).find((k) => k.endsWith('.html'));
  assert.ok(htmlKey, 'must emit sketch html');
  assert.match(files[htmlKey!], /<script src="\.\/p5-boot\.js"(?:\s+defer)?><\/script>/);
  assert.match(files[htmlKey!], /<script src="\.\/p5\.min\.js"(?:\s+defer)?><\/script>/);
  assert.doesNotMatch(files[htmlKey!], /<script>(?!<\/script>)/i, 'strict CSP forbids inline scripts');
});

test('Grid Mosaic block supports optional full-width edge-to-edge layout', () => {
  const block: ContentBlock = {
    id: 'b-mosaic-fw',
    type: 'grid_mosaic',
    data: {
      mosaicColumns: 3,
      mosaicGapPx: 12,
      mosaicRowHeightPx: 160,
      mosaicFullWidth: true,
      mosaicTiles: [
        { id: 't1', url: '/img1.jpg', alt: 'First tile', caption: 'Tile One', colSpan: 2, rowSpan: 1 },
        { id: 't2', url: '/img2.jpg', alt: 'Second tile', caption: 'Tile Two', colSpan: 1, rowSpan: 1 },
      ],
    },
  };
  const html = renderBlocksToStaticHtml([block], [], [], [], {});
  assert.match(html, /class="vsl-mosaic-grid is-full-width"/);
  assert.match(html, /data-mosaic-full-width="true"/);

  const standardBlock: ContentBlock = {
    ...block,
    data: { ...block.data, mosaicFullWidth: false },
  };
  const stdHtml = renderBlocksToStaticHtml([standardBlock], [], [], [], {});
  assert.doesNotMatch(stdHtml, /is-full-width/);
});

test('Search indexes deeply nested block contents and builds highlighted contextual snippets', () => {
  const nestedBlocks: ContentBlock[] = [
    {
      id: 'b-bg',
      type: 'background',
      data: {
        backgroundBlock: {
          variant: 'mesh-gradient',
          heading: 'Obsidian Signal',
          blocks: [
            {
              id: 'b-p',
              type: 'paragraph',
              data: { text: 'Hidden botanical chronograph calibrated in Kyoto.' },
            },
          ],
        } as never,
      },
    },
    {
      id: 'b-vp',
      type: 'vinyl_player',
      data: {
        vinylPlayer: createDefaultVinylPlayerConfig(),
      },
    },
  ];

  const extracted = extractBlocksSearchText(nestedBlocks);
  assert.match(extracted, /botanical chronograph calibrated in Kyoto/i);
  assert.match(extracted, /Blue Hour/);
  assert.match(extracted, /Alpenglow Peak/);

  const entryText = extractEntrySearchText({
    editorMode: 'blocks',
    blocks: nestedBlocks,
    excerpt: 'Short summary only',
  });
  assert.match(entryText, /botanical chronograph/i);

  const score = scoreSearchIndexItem(
    {
      title: 'Archive Essay',
      url: 'posts/archive.html',
      excerpt: 'Short summary only',
      content: entryText,
      tags: ['journal'],
      type: 'post',
    },
    'kyoto chronograph'
  );
  assert.ok(score > 0, 'multi-word query inside nested block must score positively');

  const snippet = buildSearchMatchSnippet(
    {
      title: 'Archive Essay',
      url: 'posts/archive.html',
      excerpt: 'Short summary only',
      content: entryText,
      type: 'post',
    },
    'chronograph'
  );
  assert.match(snippet, /chronograph/i);
});

test('Vinyl Music Player renders without download icon, includes distinct per-track center labels, 3-per-row covers, rise-up showcase, magnetic rail & highlight styles', () => {
  const cfg = normalizeVinylPlayerConfig({
    ...createDefaultVinylPlayerConfig(),
    activeTrackHighlight: 'rainbow',
    transitionStyle: 'slide-eject',
    fullWidth: true,
  });
  assert.equal(cfg.tracks.length, 9);

  // Distinct center label SVGs across tracks
  const label0 = renderVinylCenterLabelSvg(cfg.tracks[0]);
  const label1 = renderVinylCenterLabelSvg(cfg.tracks[1]);
  const label2 = renderVinylCenterLabelSvg(cfg.tracks[2]);
  assert.notEqual(label0, label1);
  assert.notEqual(label1, label2);

  const html = renderVinylPlayerStaticHtml(cfg, (u) => u);
  assert.match(html, /data-vsl-vinyl-player="true"/);
  assert.match(html, /vsl-vp-hl-rainbow/);
  assert.match(html, /is-full-width/);
  assert.match(html, /data-vsl-vp-cover-grid="true"/);
  assert.match(html, /data-vsl-vp-showcase="true"/);
  assert.match(html, /data-vsl-vp-rail-track="true"/);
  assert.match(html, /vsl-vp-vinyl-sheen/);
  assert.match(html, /data-vsl-vp-ghost="true"/);
  // Explicitly verify NO download icon/button is rendered
  assert.doesNotMatch(html, /download/i);

  const css = buildVinylPlayerStaticCss();
  assert.match(css, /vslVpRainbowSpin/);
  assert.match(css, /vslVpSheenSweep/);
  assert.match(css, /grid-template-columns:\s*repeat\(3/);

  const js = buildVinylPlayerStaticJs();
  assert.match(js, /openCoverShowcase/);
  assert.match(js, /closeCoverShowcase/);
  assert.match(js, /syncRailThumb/);
});

test('Full static site export bundles all 5 features end-to-end with zero errors', async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-5feat-'));
  try {
    const store = new FlatFileCmsStore(tmpRoot);
    const state = store.getState();
    const uniquePhrase = 'zephyr-astrolabe-meridian-9941';
    const testPage = state.pages.find((p) => p.slug === 'index') || state.pages[0];
    testPage.status = 'published';
    testPage.hidden = false;
    testPage.editorMode = 'blocks';
    testPage.blocks = [
      {
        id: 'b-search-probe',
        type: 'paragraph',
        data: { text: `Curated field note referencing ${uniquePhrase} inside block body.` },
      },
      {
        id: 'b-reader',
        type: 'audio_reader',
        data: {
          audioReader: createDefaultAudioReaderConfig('/api/media/demo-audio', 'Exported Reader Test'),
        },
      },
      {
        id: 'b-p5',
        type: 'p5js',
        data: { p5jsBlock: createDefaultP5jsBlockConfig() },
      },
      {
        id: 'b-mosaic',
        type: 'grid_mosaic',
        data: {
          mosaicColumns: 3,
          mosaicFullWidth: true,
          mosaicTiles: [
            {
              id: 'mt1',
              url: '/src/assets/images/vinyl_blue_hour_1798017046516.jpg',
              alt: 'Blue Hour',
              caption: 'Blue Hour',
              colSpan: 2,
              rowSpan: 1,
            },
            {
              id: 'mt2',
              url: '/src/assets/images/vinyl_red_barn_1798017045299.jpg',
              alt: 'Red Barn',
              caption: 'Red Barn',
              colSpan: 1,
              rowSpan: 1,
            },
          ],
        },
      },
      {
        id: 'b-vinyl',
        type: 'vinyl_player',
        data: { vinylPlayer: createDefaultVinylPlayerConfig() },
      },
    ];

    const outDir = path.join(tmpRoot, 'public-build');
    const built = await buildStaticSiteZip(state, outDir);
    assert.ok(built.files['assets/audio-readers.js'], 'audio-readers.js exported');
    assert.ok(built.files['assets/wavesurfer.esm.js'], 'wavesurfer.esm.js exported');
    assert.ok(built.files['assets/p5.min.js'], 'p5.min.js exported');
    assert.ok(built.files['assets/p5-boot.js'], 'p5-boot.js exported');
    assert.ok(built.files['assets/style.css']?.includes('.vsl-vp-root'), 'vinyl player CSS exported');
    assert.ok(built.files['assets/style.css']?.includes('.vsl-mosaic-grid.is-full-width'), 'mosaic full-width CSS exported');
    assert.ok(built.files['assets/site-fx.js']?.includes('data-vsl-vinyl-player'), 'vinyl player JS exported');
    assert.ok(built.files['assets/site-fx.js']?.includes('buildSnippetHtml'), 'upgraded block search JS exported');

    const searchJson = JSON.parse(built.files['search-index.json'] || '[]') as Array<{ content?: string }>;
    assert.ok(
      searchJson.some((item) => (item.content || '').includes(uniquePhrase)),
      'search-index.json must contain text inside blocks'
    );
    assert.ok(
      searchJson.some((item) => (item.content || '').includes('Alpenglow Peak')),
      'search-index.json must contain Vinyl Player track titles'
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
