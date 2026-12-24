import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  CTA_BORDER_BEAM_MODES,
  CTA_GRADIENT_EFFECTS,
  CTA_GRADIENT_PRESETS,
  buildCtaBorderBeamConicCss,
  buildCtaGradientCss,
  createDefaultCtaButton,
  normalizeCtaButton,
} from '../src/utils/advancedBlocks';
import { renderBlocksToStaticHtml } from '../src/utils/content';
import { buildModernBlocksStaticCss } from '../src/utils/modernBlocksExportAssets';
import {
  buildAudioReaderStaticCss,
  createDefaultAudioReaderConfig,
  renderAudioReaderStaticHtml,
} from '../src/utils/audioReader';
import {
  buildP5jsSandboxSrcdoc,
  createDefaultP5jsBlockConfig,
} from '../src/utils/p5jsBlock';
import {
  createDefaultImageCompareConfig,
  normalizeImageCompareConfig,
  renderImageCompareStaticHtml,
} from '../src/utils/uiArcBlocks';
import { buildUiArcStaticCss } from '../src/utils/uiArcExportAssets';
import {
  PAGE_LOADING_SPINNERS,
  buildPageLoaderStaticCss,
  buildPageLoaderStaticJs,
  createDefaultPageLoadingSpinnerConfig,
  normalizePageLoadingSpinnerConfig,
  renderPageLoaderOverlayHtml,
  renderPageLoadingSpinnerSvg,
  shouldRenderPageLoaderForKind,
} from '../src/utils/pageLoadingSpinner';
import { WorkspaceManager } from '../server/workspaces';
import { FlatFileCmsStore } from '../server/storage';
import { buildStaticSiteZip } from '../server/exporter';

test('Action Button: supports simple, double, and rainbow border beams + customizable border & 10 gradient effects', () => {
  assert.deepEqual(
    CTA_BORDER_BEAM_MODES.map((m) => m.id),
    ['none', 'simple', 'double', 'rainbow']
  );

  // Exactly 10 animated gradient effects + 'none'
  const animatedEffects = CTA_GRADIENT_EFFECTS.filter((e) => e.id !== 'none');
  assert.equal(animatedEffects.length, 10);
  assert.ok(CTA_GRADIENT_PRESETS.length >= 5);

  const stops = [
    { id: 's1', color: '#2563eb', position: 0 },
    { id: 's2', color: '#a855f7', position: 50 },
    { id: 's3', color: '#ec4899', position: 100 },
  ];

  for (const beamMode of ['simple', 'double', 'rainbow'] as const) {
    const cfg = normalizeCtaButton({
      ...createDefaultCtaButton(),
      label: `Beam ${beamMode}`,
      borderWidthPx: 3,
      borderColor: '#38bdf8',
      borderBeamMode: beamMode,
      borderBeamColor: '#f43f5e',
      borderBeamColor2: '#22d3ee',
      borderBeamSizePx: 4,
      borderBeamTailPct: 30,
      borderBeamSpeedSec: 2.2,
      useGradient: true,
      gradientAngle: 120,
      gradientStops: stops,
      gradientEffect: 'fluid',
      gradientSpeedSec: 5,
    });
    assert.equal(cfg.borderBeamMode, beamMode);
    assert.equal(cfg.borderWidthPx, 3);
    assert.equal(cfg.borderBeamSizePx, 4);
    assert.equal(cfg.gradientStops?.length, 3);

    const beamCss = buildCtaBorderBeamConicCss(cfg);
    assert.ok(beamCss.includes('conic-gradient'), `Expected conic-gradient for ${beamMode}`);

    const gradCss = buildCtaGradientCss(cfg);
    assert.ok(gradCss.includes('linear-gradient'), 'Expected linear-gradient');

    const html = renderBlocksToStaticHtml([
      { id: 'b-cta', type: 'cta_button', data: { ctaButton: cfg } },
    ]);
    assert.ok(html.includes(`has-border-beam vsl-cta-beam-${beamMode}`), `Missing beam class for ${beamMode}`);
    assert.ok(html.includes('vsl-cta-beam-ring'), 'Missing .vsl-cta-beam-ring element');
    assert.ok(html.includes('vsl-cta-face'), 'Missing .vsl-cta-face element');
    assert.ok(html.includes('vsl-cta-gefx-fluid'), 'Missing gradient effect class');
    assert.ok(html.includes('--vsl-cta-border-w:3px'), 'Missing border width CSS var');
    assert.ok(html.includes('--vsl-cta-beam-size:4px'), 'Missing beam width CSS var');
  }

  const staticCss = buildModernBlocksStaticCss({
    usedBlockTypes: ['cta_button'],
    hasCtaButton: true,
  } as any);
  assert.ok(staticCss.includes('@property --vsl-cta-beam-angle'));
  assert.ok(staticCss.includes('.vsl-cta-beam-ring'));
  for (const ef of animatedEffects) {
    assert.ok(
      staticCss.includes(`.vsl-cta-gefx-${ef.id}`),
      `Missing static CSS rule for gradient effect ${ef.id}`
    );
  }
});

test('Audio Reader: close-up talking presenter MP4 loops exist and adapt to all button shapes', () => {
  const womanPath = path.resolve(process.cwd(), 'src/assets/videos/talking-avatar-woman.mp4');
  const manPath = path.resolve(process.cwd(), 'src/assets/videos/talking-avatar-man.mp4');
  assert.ok(fs.existsSync(womanPath), 'talking-avatar-woman.mp4 must exist');
  assert.ok(fs.existsSync(manPath), 'talking-avatar-man.mp4 must exist');
  assert.ok(fs.statSync(womanPath).size > 20_000, 'woman talking video must be substantial MP4');
  assert.ok(fs.statSync(manPath).size > 20_000, 'man talking video must be substantial MP4');

  for (const shape of ['circle', 'rounded', 'square', 'pill'] as const) {
    const html = renderAudioReaderStaticHtml(
      {
        ...createDefaultAudioReaderConfig(),
        buttonShape: shape,
        talkingAvatarEnabled: true,
        talkingAvatarGender: shape === 'pill' ? 'man' : 'woman',
      },
      'ar-test'
    );
    assert.ok(html.includes(`data-button-shape="${shape}"`));
    assert.ok(html.includes('vsl-ar-avatar-video'));
    assert.ok(html.includes('loop'));
  }

  const css = buildAudioReaderStaticCss();
  assert.ok(css.includes('.vsl-ar[data-button-shape="pill"] .vsl-ar-btn'));
  assert.ok(css.includes('.vsl-ar[data-state="playing"][data-has-avatar="true"][data-button-shape="pill"] .vsl-ar-btn.has-avatar'));
  assert.ok(css.includes('.vsl-ar-avatar-video'));
  assert.ok(css.includes('object-fit: cover'));
});

test('P5.js Creative Canvas: sandbox srcdoc wires early error listener, crossorigin script, and retry boot', () => {
  const cfg = createDefaultP5jsBlockConfig();
  const srcdoc = buildP5jsSandboxSrcdoc(cfg, '/api/vendor/p5.min.js', 'p5-test');
  const errIdx = srcdoc.indexOf("window.addEventListener('error'");
  const scriptIdx = srcdoc.indexOf('/api/vendor/p5.min.js');
  assert.ok(errIdx > 0, 'Early error listener must exist');
  assert.ok(scriptIdx > errIdx, 'Error listener must be registered before p5 script tag');
  assert.ok(srcdoc.includes('crossorigin="anonymous"'), 'Script tag should declare crossorigin');
  assert.ok(srcdoc.includes('ensureBoot'), 'Boot retry helper must exist');
  assert.ok(srcdoc.includes('window.p5.default'), 'Should support default export fallback');

  // Inline source mode should inline p5 source cleanly with no external script URL
  const fakeP5Source = `/*p5-inline-test*/window.p5=function(){};${' '.repeat(1100)}`;
  const inlineDoc = buildP5jsSandboxSrcdoc(cfg, '/api/vendor/p5.min.js', 'p5-inline', fakeP5Source);
  assert.ok(inlineDoc.includes('/*p5-inline-test*/'));
  assert.ok(!inlineDoc.includes('/api/vendor/p5.min.js'));
});

test('Image Compare: supports optional fullWidth (100vw) layout in HTML and static CSS', () => {
  const def = createDefaultImageCompareConfig();
  assert.equal(def.fullWidth, false);

  const fw = normalizeImageCompareConfig({ ...def, fullWidth: true });
  assert.equal(fw.fullWidth, true);

  const html = renderImageCompareStaticHtml(fw);
  assert.ok(html.includes('is-full-width'), 'Expected is-full-width class');
  assert.ok(html.includes('data-full-width="true"'), 'Expected data-full-width="true"');

  const css = buildUiArcStaticCss({ imageCompare: true } as any);
  assert.ok(css.includes('.vsl-ic-wrap.is-full-width'));
  assert.ok(css.includes('100vw'));
});

test('WorkspaceManager: clones CMS with all content and deletes CMS folder safely while protecting last workspace', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-ws-test-'));
  try {
    const legacyDir = path.join(tmpRoot, 'default-store');
    const wsRoot = path.join(tmpRoot, 'workspaces');
    const mgr = new WorkspaceManager(legacyDir, wsRoot);

    // Seed content into the initial default workspace
    const activeRecord = mgr.getActiveWorkspace();
    const activeStore = mgr.getActiveStore();
    activeStore.updateState((s) => {
      s.siteSettings.siteName = 'Alpha Original Studio';
      s.siteSettings.tagline = 'Unique Original Tagline';
    });

    // Clone default workspace
    const cloned = mgr.cloneWorkspace(activeRecord.id, 'Alpha Cloned Copy', 'alpha-clone');
    assert.equal(cloned.workspace.name, 'Alpha Cloned Copy');
    assert.equal(cloned.workspace.slug, 'alpha-clone');
    const cloneDir = path.join(wsRoot, cloned.workspace.slug);
    assert.ok(fs.existsSync(cloneDir), 'Cloned workspace folder must exist on disk');
    assert.equal(
      cloned.store.getState().siteSettings.tagline,
      'Unique Original Tagline',
      'Cloned workspace must preserve source CMS content'
    );
    assert.equal(
      cloned.store.getState().siteSettings.siteName,
      'Alpha Cloned Copy',
      'Cloned workspace should adopt its new workspace name'
    );

    // Mutating the clone does not mutate the original
    cloned.store.updateState((s) => {
      s.siteSettings.tagline = 'Mutated Clone Tagline';
    });
    assert.equal(
      mgr.getStoreById(activeRecord.id).store.getState().siteSettings.tagline,
      'Unique Original Tagline'
    );

    // Delete the cloned workspace and verify folder removal
    const delResult = mgr.deleteWorkspace(cloned.workspace.id);
    assert.equal(delResult.deleted.id, cloned.workspace.id);
    assert.ok(!fs.existsSync(cloneDir), 'Deleted CMS folder must be completely removed from disk');
    assert.equal(mgr.listWorkspaces().workspaces.length, 1);

    // Attempting to delete the last remaining workspace must throw
    assert.throws(
      () => mgr.deleteWorkspace(activeRecord.id),
      /Cannot delete the only remaining CMS workspace/
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('Page Loading Spinners: 40 unique transparent spinners work in Light & Dark themes and export into static HTML/CSS/JS', async () => {
  assert.equal(PAGE_LOADING_SPINNERS.length, 40, 'Must provide exactly 40 spinners');
  const ids = new Set(PAGE_LOADING_SPINNERS.map((s) => s.id));
  assert.equal(ids.size, 40, 'All 40 spinner IDs must be unique');

  for (const sp of PAGE_LOADING_SPINNERS) {
    const svg = renderPageLoadingSpinnerSvg(sp.id, 60);
    assert.ok(svg.startsWith('<svg '), `Spinner ${sp.id} must render an SVG`);
    assert.ok(svg.includes('vsl-pl-svg'), `Spinner ${sp.id} must use vsl-pl-svg class`);
    assert.ok(!svg.includes('<rect width="100" height="100" fill="#'), `Spinner ${sp.id} must have transparent background`);
  }

  const cfg = normalizePageLoadingSpinnerConfig({
    ...createDefaultPageLoadingSpinnerConfig(),
    enabled: true,
    spinnerId: 'interwind',
    backdropMode: 'transparent',
    autoThemeColors: false,
    lightPrimaryColor: '#2563eb',
    darkPrimaryColor: '#38bdf8',
    showLabel: true,
    labelText: 'Loading article...',
  });

  assert.equal(shouldRenderPageLoaderForKind(cfg, 'page'), true);
  assert.equal(shouldRenderPageLoaderForKind(cfg, 'post'), true);
  assert.equal(shouldRenderPageLoaderForKind({ ...cfg, enabled: false }, 'page'), false);

  const overlay = renderPageLoaderOverlayHtml(cfg);
  assert.ok(overlay.includes('id="vsl-page-loader"'));
  assert.ok(overlay.includes('data-spinner-id="interwind"'));
  assert.ok(overlay.includes('Loading article...'));

  const css = buildPageLoaderStaticCss(cfg);
  assert.ok(css.includes('--vsl-pl-primary:#2563eb'));
  assert.ok(css.includes('html[data-theme="dark"]'));
  assert.ok(css.includes('--vsl-pl-primary:#38bdf8'));
  assert.ok(css.includes('--vsl-pl-bg:transparent'));
  assert.ok(css.includes('.vsl-page-loader.is-loaded'));

  const js = buildPageLoaderStaticJs(cfg);
  assert.ok(js.includes('initPageLoader'));
  assert.ok(js.includes('is-loaded'));

  // Verify static site exporter bundles the spinner into HTML, CSS, and JS
  const tmpWorkDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-pl-exp-'));
  try {
    const storeDir = path.join(tmpWorkDir, 'store');
    const outDir = path.join(tmpWorkDir, 'out');
    const store = new FlatFileCmsStore(storeDir);
    const state = store.getState();
    state.siteSettings.pageLoader = cfg;
    await buildStaticSiteZip(state, outDir);

    const indexHtml = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
    const styleCss = fs.readFileSync(path.join(outDir, 'assets', 'style.css'), 'utf8');
    const siteFxJs = fs.readFileSync(path.join(outDir, 'assets', 'site-fx.js'), 'utf8');

    assert.ok(indexHtml.includes('id="vsl-page-loader"'), 'Exported index.html must include #vsl-page-loader');
    assert.ok(styleCss.includes('.vsl-page-loader'), 'Exported style.css must include .vsl-page-loader');
    assert.ok(siteFxJs.includes('initPageLoader'), 'Exported site-fx.js must include initPageLoader');
  } finally {
    fs.rmSync(tmpWorkDir, { recursive: true, force: true });
  }
});
