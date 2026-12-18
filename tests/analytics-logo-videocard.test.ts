import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  getAnalyticsTrafficTotals,
  resetStaticDeliveryAnalytics,
} from '../src/utils/analytics';
import {
  buildPostCardCss,
  buildVideoOverlayBackgroundCss,
  DEFAULT_POST_CARD_DESIGN,
  normalizePostCardDesign,
  normalizeVideoBackgroundConfig,
} from '../src/utils/postCardDesign';
import { FlatFileCmsStore } from '../server/storage';
import { buildStaticSiteZip } from '../server/exporter';

test('resetStaticDeliveryAnalytics zeroes traffic counters while preserving timeline and storageStats', () => {
  const sample = {
    dailyViews: [
      { date: 'Day -1', views: 1450, visitors: 920, staticHits: 1450 },
      { date: 'Today', views: 2100, visitors: 1380, staticHits: 2100 },
    ],
    topPages: [
      { path: '/', title: 'Home', views: 3550, avgLoadMs: 14 },
      { path: '/about', title: 'About', views: 980, avgLoadMs: 12 },
    ],
    storageStats: {
      rawBytes: 120_000,
      compressedBytes: 34_000,
      savingsPercent: 72,
      monthlyFolders: [{ month: '2026-12', files: 4, bytes: 12_000 }],
      estimatedMemoryMb: 18,
    },
  };

  const before = getAnalyticsTrafficTotals(sample);
  assert.equal(before.totalViews, 3550);
  assert.equal(before.hasTraffic, true);

  const reset = resetStaticDeliveryAnalytics(sample);
  assert.equal(reset.dailyViews.length, 2);
  assert.deepEqual(
    reset.dailyViews.map((d) => d.date),
    ['Day -1', 'Today']
  );
  assert.ok(reset.dailyViews.every((d) => d.views === 0 && d.visitors === 0 && d.staticHits === 0));
  assert.ok(reset.topPages.every((p) => p.views === 0));
  assert.equal(reset.storageStats.rawBytes, 120_000);
  assert.equal(reset.storageStats.compressedBytes, 34_000);
  assert.equal(reset.storageStats.monthlyFolders.length, 1);

  const after = getAnalyticsTrafficTotals(reset);
  assert.equal(after.totalViews, 0);
  assert.equal(after.totalVisitors, 0);
  assert.equal(after.totalTopPageViews, 0);
  assert.equal(after.hasTraffic, false);
});

test('FlatFileCmsStore.resetAnalytics persists zeroed analytics in the PQ vault', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-analytics-reset-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const initial = store.getState();
    assert.ok(getAnalyticsTrafficTotals(initial.analytics).totalViews > 0);

    const updated = store.resetAnalytics();
    assert.equal(getAnalyticsTrafficTotals(updated.analytics).totalViews, 0);
    assert.equal(getAnalyticsTrafficTotals(updated.analytics).hasTraffic, false);

    // Reload fresh store instance from disk to confirm PQ vault persistence
    const reloaded = new FlatFileCmsStore(tmpDir).getState();
    assert.equal(getAnalyticsTrafficTotals(reloaded.analytics).totalViews, 0);
    assert.equal(reloaded.analytics.dailyViews.length, initial.analytics.dailyViews.length);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('normalizeVideoBackgroundConfig sanitizes malicious URLs, clamps bounds, and preserves customizations', () => {
  const malicious = normalizeVideoBackgroundConfig({
    enabled: true,
    videoUrl: 'javascript:alert(1)',
    posterUrl: 'data:text/html,<script>alert(1)</script>',
    overlayOpacity: 9.5,
    paddingX: 999,
    titleSizePx: 2,
    contentAlign: 'center',
    contentPosition: 'space-between',
    fontFamily: 'serif',
    titleColor: '#fef08a',
    contentColor: '#e0f2fe',
    tagTextColor: '#ffffff',
    tagBgColor: '#1d4ed8',
    tagBorderColor: '#93c5fd',
    titleMarginTopPx: 14,
    titleMarginBottomPx: 12,
    tagsMarginTopPx: 16,
  });

  assert.equal(malicious.enabled, true);
  assert.equal(malicious.videoUrl, '');
  assert.equal(malicious.posterUrl, '');
  assert.equal(malicious.overlayOpacity, 0.92);
  assert.equal(malicious.paddingX, 56);
  assert.equal(malicious.titleSizePx, 14);
  assert.equal(malicious.contentAlign, 'center');
  assert.equal(malicious.contentPosition, 'space-between');
  assert.equal(malicious.fontFamily, 'serif');
  assert.equal(malicious.titleColor, '#fef08a');
  assert.equal(malicious.titleMarginTopPx, 14);
  assert.equal(malicious.tagsMarginTopPx, 16);

  const safe = normalizeVideoBackgroundConfig({
    enabled: true,
    videoUrl: 'https://cdn.example.com/ambient-loop.mp4',
  });
  assert.equal(safe.videoUrl, 'https://cdn.example.com/ambient-loop.mp4');

  const scrim = buildVideoOverlayBackgroundCss('#020617', 0.6, 'vignette');
  assert.ok(scrim.includes('radial-gradient'));
});

test('Video Background Post Card emits looping muted video with zero player controls in static HTML5 export', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verselio-video-card-'));
  try {
    const store = new FlatFileCmsStore(tmpDir);
    const state = store.getState();
    const activeTheme = state.themes.find((t) => t.id === state.cmsSettings.activeThemeId) || state.themes[0];

    activeTheme.postCardDesign = normalizePostCardDesign({
      ...DEFAULT_POST_CARD_DESIGN,
      videoBackground: normalizeVideoBackgroundConfig({
        enabled: true,
        videoUrl: 'https://cdn.example.com/studio-loop.mp4',
        contentAlign: 'center',
        contentPosition: 'center',
        paddingX: 32,
        paddingY: 28,
        fontFamily: 'serif',
        titleSizePx: 28,
        titleColor: '#fde047',
        titleMarginTopPx: 8,
        titleMarginBottomPx: 10,
        contentSizePx: 15,
        contentColor: '#f1f5f9',
        tagTextColor: '#38bdf8',
        tagBgColor: '#0f172a',
        tagBorderColor: '#38bdf8',
        tagsMarginTopPx: 12,
      }),
    });

    const cardCss = buildPostCardCss(activeTheme);
    assert.ok(cardCss.includes('.vsl-post-card.vsl-video-bg-card'));
    assert.ok(cardCss.includes('text-align:center'));
    assert.ok(cardCss.includes('justify-content:center'));
    assert.ok(cardCss.includes('padding:28px 32px'));
    assert.ok(cardCss.includes('color:#fde047'));
    assert.ok(cardCss.includes('margin:8px 0 10px'));
    assert.ok(cardCss.includes('pointer-events:none'));

    const exported = await buildStaticSiteZip(state);
    const indexHtml = exported.files['index.html'] || '';
    const styleCss = exported.files['assets/style.css'] || '';

    assert.ok(indexHtml.includes('vsl-video-bg-card'), 'index.html should render video background post cards');
    assert.ok(
      indexHtml.includes('<video class="vsl-card-bg-video" src="https://cdn.example.com/studio-loop.mp4"'),
      'index.html should embed the background video element'
    );
    assert.ok(
      indexHtml.includes('autoplay loop muted playsinline disablepictureinpicture'),
      'background video must autoplay, loop, stay muted, and play inline'
    );
    // Verify NO controls attribute on the background video tag
    const videoTagMatch = indexHtml.match(/<video class="vsl-card-bg-video"[^>]*>/);
    assert.ok(videoTagMatch, 'expected background video tag');
    assert.ok(
      !/\scontrols(?:\s|=|>)/i.test(videoTagMatch[0]),
      'background video must never expose player controls'
    );
    assert.ok(indexHtml.includes('vsl-card-video-overlay'), 'Title/Content/Tags overlay container must exist');
    assert.ok(styleCss.includes('vsl-video-bg-card'), 'exported stylesheet must include video card CSS');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('public/icon.svg uses a blue gradient background and white 3D V with inner shadow filter', () => {
  const iconSvg = fs.readFileSync(path.resolve(process.cwd(), 'public/icon.svg'), 'utf8');
  assert.ok(iconSvg.includes('#38bdf8') && iconSvg.includes('#2563eb') && iconSvg.includes('#1e3a8a'));
  assert.ok(iconSvg.includes('feComposite operator="out"') && iconSvg.includes('feGaussianBlur'));
  assert.ok(iconSvg.includes('vsl-icon-inner'));
});
