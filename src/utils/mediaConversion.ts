/**
 * Pure media conversion planning, FFmpeg progress parsing, and batch progress
 * utilities shared across MediaView, BulkMediaImporterModal, and server converter.
 */

export type MediaConversionTarget = 'webp' | 'avif' | 'original';

export interface MediaConversionOptions {
  convertImagesToWebp?: boolean;
  convertVideosToAvif?: boolean;
  webpQuality?: number; // 50..100
  avifCrf?: number; // 24..46
  avifMaxWidth?: number; // 480..1920
  avifFps?: number; // 8..24
}

export interface MediaConversionPlan {
  targetFormat: MediaConversionTarget;
  outputFilename: string;
  targetMime: string;
  sourceExt: string;
  badgeLabel: string;
}

export type BatchItemStatus =
  | 'queued'
  | 'reading'
  | 'uploading'
  | 'converting'
  | 'saving'
  | 'done'
  | 'error'
  | 'cancelled';

export interface MediaImportQueueItem {
  id: string;
  filename: string;
  outputFilename: string;
  originalBytes: number;
  convertedBytes?: number;
  sourceKind: 'image' | 'video' | 'other';
  targetFormat: MediaConversionTarget;
  badgeLabel: string;
  status: BatchItemStatus;
  percent: number;
  stage: string;
  error?: string;
  mediaId?: string;
}

const JPG_PNG_EXT_RE = /\.(?:jpe?g|png)$/i;
const VIDEO_EXT_RE = /\.(?:mp4|webm|mov|m4v|ogv|ogg|mkv|avi)$/i;

export function getLowerExtension(filename: string): string {
  const clean = String(filename || '').trim();
  const idx = clean.lastIndexOf('.');
  if (idx < 0 || idx === clean.length - 1) return '';
  return clean.slice(idx).toLowerCase();
}

export function replaceFileExtension(filename: string, nextExt: string): string {
  const clean = String(filename || 'media').trim() || 'media';
  const normalizedExt = nextExt.startsWith('.') ? nextExt : `.${nextExt}`;
  const idx = clean.lastIndexOf('.');
  const base = idx > 0 ? clean.slice(0, idx) : clean;
  return `${base}${normalizedExt}`;
}

export function isConvertibleJpgOrPng(filename: string, mimeType = ''): boolean {
  const mime = String(mimeType || '').toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg' || mime === 'image/png') {
    return true;
  }
  return JPG_PNG_EXT_RE.test(String(filename || '').trim());
}

export function isConvertibleVideoFile(filename: string, mimeType = ''): boolean {
  const mime = String(mimeType || '').toLowerCase();
  if (mime.startsWith('video/')) {
    return true;
  }
  return VIDEO_EXT_RE.test(String(filename || '').trim());
}

export function normalizeConversionOptions(
  opts?: Partial<MediaConversionOptions>
): Required<MediaConversionOptions> {
  return {
    convertImagesToWebp: opts?.convertImagesToWebp !== false,
    convertVideosToAvif: opts?.convertVideosToAvif !== false,
    webpQuality: Math.max(50, Math.min(100, Math.round(Number(opts?.webpQuality ?? 82)))),
    avifCrf: Math.max(24, Math.min(46, Math.round(Number(opts?.avifCrf ?? 34)))),
    avifMaxWidth: Math.max(480, Math.min(1920, Math.round(Number(opts?.avifMaxWidth ?? 1280)))),
    avifFps: Math.max(8, Math.min(24, Math.round(Number(opts?.avifFps ?? 15)))),
  };
}

export function predictMediaConversion(
  filename: string,
  mimeType = '',
  opts?: Partial<MediaConversionOptions>
): MediaConversionPlan {
  const cfg = normalizeConversionOptions(opts);
  const ext = getLowerExtension(filename);

  if (cfg.convertImagesToWebp && isConvertibleJpgOrPng(filename, mimeType)) {
    const srcLabel = ext === '.png' || mimeType.toLowerCase().includes('png') ? 'PNG' : 'JPG';
    return {
      targetFormat: 'webp',
      outputFilename: replaceFileExtension(filename, '.webp'),
      targetMime: 'image/webp',
      sourceExt: ext || (srcLabel === 'PNG' ? '.png' : '.jpg'),
      badgeLabel: `${srcLabel} → WebP`,
    };
  }

  if (cfg.convertVideosToAvif && isConvertibleVideoFile(filename, mimeType)) {
    const srcLabel = (ext ? ext.slice(1) : 'VIDEO').toUpperCase();
    return {
      targetFormat: 'avif',
      outputFilename: replaceFileExtension(filename, '.avif'),
      targetMime: 'image/avif',
      sourceExt: ext || '.mp4',
      badgeLabel: `${srcLabel} → AVIF`,
    };
  }

  return {
    targetFormat: 'original',
    outputFilename: filename,
    targetMime: mimeType || 'application/octet-stream',
    sourceExt: ext,
    badgeLabel: ext ? ext.slice(1).toUpperCase() : 'FILE',
  };
}

export function computeSavingsPercent(originalBytes: number, convertedBytes: number): number {
  if (!Number.isFinite(originalBytes) || originalBytes <= 0) return 0;
  if (!Number.isFinite(convertedBytes) || convertedBytes < 0) return 0;
  return Math.round(((originalBytes - convertedBytes) / originalBytes) * 100);
}

/**
 * Parses an FFmpeg `-progress pipe:1` key=value line into a 0..100 conversion percent
 * given the probed media duration in seconds.
 */
export function parseFfmpegProgressLine(line: string, durationSec: number): number | null {
  const trimmed = String(line || '').trim();
  if (!trimmed) return null;
  if (trimmed === 'progress=end') return 100;

  if (!Number.isFinite(durationSec) || durationSec <= 0) return null;

  if (trimmed.startsWith('out_time_us=')) {
    const us = Number(trimmed.slice('out_time_us='.length));
    if (Number.isFinite(us) && us >= 0) {
      return Math.max(1, Math.min(96, Math.round((us / (durationSec * 1_000_000)) * 100)));
    }
  }
  if (trimmed.startsWith('out_time_ms=')) {
    // FFmpeg 4.x emits microseconds in out_time_ms
    const raw = Number(trimmed.slice('out_time_ms='.length));
    if (Number.isFinite(raw) && raw >= 0) {
      return Math.max(1, Math.min(96, Math.round((raw / (durationSec * 1_000_000)) * 100)));
    }
  }
  if (trimmed.startsWith('out_time=')) {
    const m = trimmed.slice('out_time='.length).match(/^(\d+):(\d+):(\d+(?:\.\d+)?)$/);
    if (m) {
      const sec = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
      if (Number.isFinite(sec) && sec >= 0) {
        return Math.max(1, Math.min(96, Math.round((sec / durationSec) * 100)));
      }
    }
  }
  return null;
}

export function computeBatchProgressPercent(items: ReadonlyArray<Pick<MediaImportQueueItem, 'status' | 'percent'>>): number {
  if (!items.length) return 0;
  let sum = 0;
  for (const item of items) {
    if (item.status === 'done' || item.status === 'error' || item.status === 'cancelled') {
      sum += 100;
    } else if (item.status === 'queued') {
      sum += 0;
    } else {
      sum += Math.max(0, Math.min(99, Number(item.percent) || 0));
    }
  }
  return Math.round(sum / items.length);
}
