import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  computeBatchProgressPercent,
  computeSavingsPercent,
  isConvertibleJpgOrPng,
  isConvertibleVideoFile,
  parseFfmpegProgressLine,
  predictMediaConversion,
  replaceFileExtension,
} from '../src/utils/mediaConversion';
import {
  convertUploadedMediaBuffer,
  MediaImportJobManager,
} from '../server/mediaConverter';

function makeTempSample(ext: '.png' | '.jpg' | '.mp4'): Buffer {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vsl-test-sample-'));
  const out = path.join(dir, `sample${ext}`);
  try {
    if (ext === '.png' || ext === '.jpg') {
      execFileSync(
        'ffmpeg',
        ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=duration=0.1:size=160x120:rate=1', '-frames:v', '1', out],
        { stdio: 'pipe' }
      );
    } else {
      execFileSync(
        'ffmpeg',
        [
          '-y', '-hide_banner', '-loglevel', 'error',
          '-f', 'lavfi', '-i', 'testsrc=duration=1.2:size=160x120:rate=12',
          '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out,
        ],
        { stdio: 'pipe' }
      );
    }
    return fs.readFileSync(out);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('predictMediaConversion maps JPG/PNG to WebP and Video to AVIF by default', () => {
  const pngPlan = predictMediaConversion('banner.PNG', 'image/png');
  assert.equal(pngPlan.targetFormat, 'webp');
  assert.equal(pngPlan.outputFilename, 'banner.webp');
  assert.equal(pngPlan.targetMime, 'image/webp');
  assert.equal(pngPlan.badgeLabel, 'PNG → WebP');

  const jpgPlan = predictMediaConversion('studio.jpeg', 'image/jpeg');
  assert.equal(jpgPlan.targetFormat, 'webp');
  assert.equal(jpgPlan.outputFilename, 'studio.webp');
  assert.equal(jpgPlan.badgeLabel, 'JPG → WebP');

  const mp4Plan = predictMediaConversion('reel.mp4', 'video/mp4');
  assert.equal(mp4Plan.targetFormat, 'avif');
  assert.equal(mp4Plan.outputFilename, 'reel.avif');
  assert.equal(mp4Plan.targetMime, 'image/avif');
  assert.equal(mp4Plan.badgeLabel, 'MP4 → AVIF');

  const svgPlan = predictMediaConversion('logo.svg', 'image/svg+xml');
  assert.equal(svgPlan.targetFormat, 'original');
  assert.equal(svgPlan.outputFilename, 'logo.svg');
});

test('predictMediaConversion respects conversion opt-out flags', () => {
  const keepPng = predictMediaConversion('photo.png', 'image/png', { convertImagesToWebp: false });
  assert.equal(keepPng.targetFormat, 'original');
  assert.equal(keepPng.outputFilename, 'photo.png');

  const keepMp4 = predictMediaConversion('clip.mp4', 'video/mp4', { convertVideosToAvif: false });
  assert.equal(keepMp4.targetFormat, 'original');
  assert.equal(keepMp4.outputFilename, 'clip.mp4');
});

test('format detectors, savings, extension replacement, and progress parsing work accurately', () => {
  assert.equal(isConvertibleJpgOrPng('a.jpg', ''), true);
  assert.equal(isConvertibleJpgOrPng('a.png', ''), true);
  assert.equal(isConvertibleJpgOrPng('a.webp', 'image/webp'), false);
  assert.equal(isConvertibleVideoFile('clip.mov', ''), true);
  assert.equal(isConvertibleVideoFile('clip.mp4', 'video/mp4'), true);
  assert.equal(isConvertibleVideoFile('audio.mp3', 'audio/mpeg'), false);

  assert.equal(replaceFileExtension('photo.old.jpg', '.webp'), 'photo.old.webp');
  assert.equal(computeSavingsPercent(1000, 350), 65);
  assert.equal(computeSavingsPercent(0, 100), 0);

  assert.equal(parseFfmpegProgressLine('out_time_us=500000', 1.0), 50);
  assert.equal(parseFfmpegProgressLine('out_time_ms=750000', 1.0), 75);
  assert.equal(parseFfmpegProgressLine('out_time=00:00:01.000000', 2.0), 50);
  assert.equal(parseFfmpegProgressLine('progress=end', 2.0), 100);
  assert.equal(parseFfmpegProgressLine('frame=12', 2.0), null);

  assert.equal(
    computeBatchProgressPercent([
      { status: 'done', percent: 100 },
      { status: 'converting', percent: 50 },
      { status: 'queued', percent: 0 },
    ]),
    50
  );
});

test('convertUploadedMediaBuffer converts real PNG and JPG buffers into valid WebP', async () => {
  const pngBuf = makeTempSample('.png');
  const pngTicks: number[] = [];
  const pngRes = await convertUploadedMediaBuffer({
    filename: 'hero-frame.png',
    mimeType: 'image/png',
    buffer: pngBuf,
    onProgress: (p) => pngTicks.push(p),
  });

  assert.equal(pngRes.targetFormat, 'webp');
  assert.equal(pngRes.mimeType, 'image/webp');
  assert.equal(pngRes.outputFilename, 'hero-frame.webp');
  assert.equal(pngRes.buffer.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(pngRes.buffer.subarray(8, 12).toString('ascii'), 'WEBP');
  assert.ok(pngTicks.length >= 2 && pngTicks[pngTicks.length - 1] === 100);

  const jpgBuf = makeTempSample('.jpg');
  const jpgRes = await convertUploadedMediaBuffer({
    filename: 'gallery-shot.jpg',
    mimeType: 'image/jpeg',
    buffer: jpgBuf,
  });
  assert.equal(jpgRes.targetFormat, 'webp');
  assert.equal(jpgRes.outputFilename, 'gallery-shot.webp');
  assert.equal(jpgRes.buffer.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(jpgRes.buffer.subarray(8, 12).toString('ascii'), 'WEBP');
});

test('convertUploadedMediaBuffer converts real MP4 video into animated AVIF (avis) with live progress', async () => {
  const mp4Buf = makeTempSample('.mp4');
  const progressEvents: Array<{ pct: number; stage: string }> = [];
  const avifRes = await convertUploadedMediaBuffer({
    filename: 'product-demo.mp4',
    mimeType: 'video/mp4',
    buffer: mp4Buf,
    options: { avifCrf: 36, avifMaxWidth: 320, avifFps: 10 },
    onProgress: (pct, stage) => progressEvents.push({ pct, stage }),
  });

  assert.equal(avifRes.targetFormat, 'avif');
  assert.equal(avifRes.mimeType, 'image/avif');
  assert.equal(avifRes.outputFilename, 'product-demo.avif');
  assert.equal(avifRes.buffer.subarray(4, 8).toString('ascii'), 'ftyp');
  assert.equal(avifRes.buffer.subarray(8, 12).toString('ascii'), 'avis');
  assert.ok(avifRes.buffer.length > 64);
  assert.ok(progressEvents.length >= 3);
  assert.equal(progressEvents[progressEvents.length - 1].pct, 100);
});

test('MediaImportJobManager validates job IDs and conversion enforces input size limits', async () => {
  const mgr = new MediaImportJobManager();
  const created = mgr.createJob({
    filename: 'a.png',
    outputFilename: 'a.webp',
    targetFormat: 'webp',
    originalBytes: 1024,
  });
  assert.ok(/^mjob_[a-f0-9]{20}$/.test(created.jobId));
  assert.equal(mgr.getJob('../etc/passwd'), null);
  assert.equal(mgr.getJob('mjob_invalid'), null);
  mgr.updateJob(created.jobId, { status: 'converting', percent: 55, stage: 'Encoding…' });
  assert.equal(mgr.getJob(created.jobId)?.percent, 55);

  const oversizedImg = Buffer.alloc(15 * 1024 * 1024);
  await assert.rejects(
    () =>
      convertUploadedMediaBuffer({
        filename: 'huge.png',
        mimeType: 'image/png',
        buffer: oversizedImg,
      }),
    /maximum conversion size/i
  );
});
