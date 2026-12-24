import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildP5jsSandboxSrcdoc, collectP5jsExportFiles, normalizeP5jsBlockConfig } from '../src/utils/p5jsBlock';
import {
  buildAudioReaderStaticCss,
  normalizeAudioReaderConfig,
  renderAudioReaderStaticHtml,
  resolveAudioReaderTalkingVideoUrl,
} from '../src/utils/audioReader';
import { FlatFileCmsStore } from '../server/storage';
import { WorkspaceManager } from '../server/workspaces';

test('bundled p5.js and p5.webgpu.js vendor assets exist in public/vendor/', () => {
  const p5Path = path.resolve(process.cwd(), 'public/vendor/p5.min.js');
  const webgpuPath = path.resolve(process.cwd(), 'public/vendor/p5.webgpu.min.js');
  assert.equal(fs.existsSync(p5Path), true, 'public/vendor/p5.min.js must exist');
  assert.equal(fs.existsSync(webgpuPath), true, 'public/vendor/p5.webgpu.min.js must exist');
  assert.ok(fs.statSync(p5Path).size > 200_000, 'p5.min.js must be the full bundled library');
  assert.ok(fs.statSync(webgpuPath).size > 50_000, 'p5.webgpu.min.js must be the full WebGPU addon');
});

test('P5.js sandbox srcdoc loads bundled p5 + webgpu scripts and includes jsDelivr p5@2.4.0 CDN fallback', () => {
  const cfg = normalizeP5jsBlockConfig({ title: 'Test Sketch' });
  const srcdoc = buildP5jsSandboxSrcdoc(cfg, '/vendor/p5.min.js');
  assert.ok(srcdoc.includes('/vendor/p5.min.js'), 'must include local p5.min.js script');
  assert.ok(srcdoc.includes('/vendor/p5.webgpu.min.js'), 'must include local p5.webgpu.min.js script');
  assert.ok(
    srcdoc.includes('https://cdn.jsdelivr.net/npm/p5@2.4.0/lib/p5.js'),
    'must include jsDelivr p5@2.4.0 fallback'
  );
  assert.ok(
    srcdoc.includes('https://cdn.jsdelivr.net/npm/p5@2.4.0/lib/p5.webgpu.js'),
    'must include jsDelivr p5@2.4.0 webgpu fallback'
  );

  const exportFiles = collectP5jsExportFiles([[{ type: 'p5js', data: { p5jsBlock: cfg } }]]);
  const htmlEntry = Object.entries(exportFiles).find(([k]) => k.endsWith('.html'));
  assert.ok(htmlEntry, 'must emit exported p5 sketch HTML file');
  assert.ok(htmlEntry[1].includes('./p5.min.js'), 'exported sketch HTML must load ./p5.min.js');
  assert.ok(htmlEntry[1].includes('./p5.webgpu.min.js'), 'exported sketch HTML must load ./p5.webgpu.min.js');
});

test('startup CMS media includes talking-avatar-woman.mp4 and talking-avatar-man.mp4, clone duplicates all media files, and delete keeps default startup media', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-media-ws-'));
  try {
    const defaultVault = path.join(tmpRoot, 'verselio-store');
    const wsRoot = path.join(tmpRoot, 'verselio-workspaces');
    const mgr = new WorkspaceManager(defaultVault, wsRoot);

    const defStore = mgr.getActiveStore();
    const defMedia = defStore.getState().media;
    const defaultIds = defStore.createDefaultStartupMedia().map((m) => m.id);
    assert.ok(
      defMedia.some((m) => m.filename === 'talking-avatar-woman.mp4' && m.url === '/api/media/talking-avatar-woman.mp4'),
      'Default startup media library must include talking-avatar-woman.mp4'
    );
    assert.ok(
      defMedia.some((m) => m.filename === 'talking-avatar-man.mp4' && m.url === '/api/media/talking-avatar-man.mp4'),
      'Default startup media library must include talking-avatar-man.mp4'
    );

    // Upload a custom binary media file into the default CMS media library
    const customPayload = Buffer.from('FAKE_MP4_STREAM_PAYLOAD_123456', 'utf8');
    const saved = defStore.saveUploadedMediaBuffer('custom-presenter.mp4', customPayload);
    defStore.updateState((s) => {
      s.media.push({
        id: 'med-custom-presenter',
        title: 'Custom Presenter Clip',
        filename: 'custom-presenter.mp4',
        url: saved.url,
        kind: 'video',
        mimeType: 'video/mp4',
        sizeBytes: saved.sizeBytes,
        compressedBytes: saved.sizeBytes,
        category: 'Presenters',
        tags: ['custom'],
        alt: 'Custom presenter video',
        caption: '',
        uploadedAt: new Date().toISOString(),
      });
    });

    // Clone CMS -> must duplicate BOTH uploaded physical file on disk AND all media records
    const cloned = mgr.cloneWorkspace('ws-default', 'Cloned Editorial', 'cloned-editorial');
    const clonedMedia = cloned.store.getState().media;
    assert.ok(
      clonedMedia.some((m) => m.id === 'med-custom-presenter' && m.url === saved.url),
      'Cloned CMS must retain uploaded Media Library record'
    );
    const clonedDiskPath = cloned.store.resolveMediaFile(saved.storedFilename);
    assert.equal(fs.existsSync(clonedDiskPath), true, 'Cloned CMS must duplicate physical media file on disk');
    assert.deepEqual(
      fs.readFileSync(clonedDiskPath),
      customPayload,
      'Cloned physical media file bytes must match original'
    );
    for (const defId of defaultIds) {
      assert.ok(
        clonedMedia.some((m) => m.id === defId),
        `Cloned CMS must include default startup media ${defId}`
      );
    }

    // Delete the original default CMS -> remaining cloned CMS MUST keep all default startup media AND its duplicated custom media!
    const delRes = mgr.deleteWorkspace('ws-default');
    assert.equal(delRes.activeWorkspace.id, cloned.workspace.id);
    const remainingMedia = delRes.activeStore.getState().media;
    for (const defId of defaultIds) {
      assert.ok(
        remainingMedia.some((m) => m.id === defId),
        `Remaining CMS after deletion must keep default startup media ${defId}`
      );
    }
    assert.equal(
      fs.existsSync(delRes.activeStore.resolveMediaFile(saved.storedFilename)),
      true,
      'Cloned CMS uploaded file must remain intact after deleting source CMS'
    );

    // Also verify a store whose media array was stripped re-hydrates all default startup media
    const strippedStore = new FlatFileCmsStore(path.join(tmpRoot, 'stripped-vault'));
    strippedStore.updateState((s) => {
      s.media = [];
    });
    strippedStore.ensureDefaultStartupMedia(true);
    const restoredIds = new Set(strippedStore.getState().media.map((m) => m.id));
    for (const defId of defaultIds) {
      assert.ok(restoredIds.has(defId), `ensureDefaultStartupMedia must restore ${defId}`);
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('Audio Reader resolves default library presenter videos, supports custom library video URL, and preserves exact button shape/size CSS', () => {
  const womanCfg = normalizeAudioReaderConfig({ talkingAvatarEnabled: true, talkingAvatarGender: 'woman' });
  assert.equal(resolveAudioReaderTalkingVideoUrl(womanCfg), '/api/media/talking-avatar-woman.mp4');

  const manCfg = normalizeAudioReaderConfig({ talkingAvatarEnabled: true, talkingAvatarGender: 'man' });
  assert.equal(resolveAudioReaderTalkingVideoUrl(manCfg), '/api/media/talking-avatar-man.mp4');

  const customCfg = normalizeAudioReaderConfig({
    talkingAvatarEnabled: true,
    talkingAvatarGender: 'woman',
    talkingAvatarCustomVideoUrl: '/api/media/file/custom-clip.mp4',
  });
  assert.equal(resolveAudioReaderTalkingVideoUrl(customCfg), '/api/media/file/custom-clip.mp4');

  const html = renderAudioReaderStaticHtml(customCfg);
  assert.ok(html.includes('src="/api/media/file/custom-clip.mp4"'), 'Static HTML must embed selected library video URL');
  assert.ok(html.includes('class="vsl-ar-avatar-video"'), 'Static HTML must embed background avatar video element');
  assert.ok(html.includes('class="vsl-ar-btn-wrap"'), 'Static HTML must wrap play button in glow wrapper');
  assert.ok(html.includes('class="vsl-ar-glow-halo"'), 'Static HTML must include outer rotating glow halo');
  assert.ok(html.includes('class="vsl-ar-glow-ring"'), 'Static HTML must include crisp rotating glow ring');
  assert.ok(html.includes('--vsl-ar-spec-peak:'), 'Static HTML must emit --vsl-ar-spec-peak for theme-matched glow border');
  const videoIdx = html.indexOf('class="vsl-ar-avatar-video"');
  const playIcoIdx = html.indexOf('class="vsl-ar-ico vsl-ar-ico-play"');
  assert.ok(
    videoIdx > -1 && playIcoIdx > videoIdx,
    'Presenter video element must appear before play icon/label in button background layer'
  );

  const css = buildAudioReaderStaticCss();
  assert.ok(css.includes('isolation: isolate;'), 'Button must isolate stacking context for background video');
  assert.ok(css.includes('z-index: 0;'), 'Avatar video must sit in button background (z-index: 0)');
  assert.ok(css.includes('@keyframes vsl-ar-glow-spin'), 'CSS must define 360deg rotating glow border keyframes');
  assert.ok(
    css.includes('.vsl-ar[data-state="playing"] .vsl-ar-glow-ring') &&
      css.includes('animation-play-state: running;'),
    'CSS must reveal and spin glow border while audio is playing'
  );
  assert.ok(
    css.includes('border-radius: 17px;') && css.includes('border-radius: 9px;') && css.includes('border-radius: 9999px;'),
    'CSS must provide concentric glow border radii for rounded, square, circle, and pill button shapes'
  );
  assert.ok(
    css.includes('.vsl-ar[data-state="playing"][data-has-avatar="true"] .vsl-ar-ico-play') &&
      css.includes('opacity: 0;'),
    'Play icon/label must fade with opacity instead of collapsing pill button width'
  );
  assert.ok(
    !css.includes('.vsl-ar[data-state="playing"][data-has-avatar="true"] .vsl-ar-btn.has-avatar {\n  padding: 0;'),
    'Playing avatar button must not override padding and shrink pill shape'
  );
});
