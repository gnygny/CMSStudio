import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import type { CmsStateBundle, MediaItem } from '../src/types/cms';
import {
  normalizeConversionOptions,
  parseFfmpegProgressLine,
  predictMediaConversion,
  type MediaConversionOptions,
  type MediaConversionTarget,
} from '../src/utils/mediaConversion';

export interface MediaConversionResult {
  buffer: Buffer;
  outputFilename: string;
  mimeType: string;
  targetFormat: MediaConversionTarget;
  originalBytes: number;
  convertedBytes: number;
  convertedFrom?: string;
  fallbackReason?: 'ffmpeg-not-installed';
}

export type ImportJobStatus = 'queued' | 'converting' | 'saving' | 'done' | 'error';

export interface MediaImportJobSnapshot {
  jobId: string;
  status: ImportJobStatus;
  percent: number;
  stage: string;
  filename: string;
  outputFilename: string;
  targetFormat: MediaConversionTarget;
  originalBytes: number;
  convertedBytes?: number;
  fallbackReason?: 'ffmpeg-not-installed';
  error?: string;
  item?: MediaItem;
  state?: CmsStateBundle;
  createdAt: number;
  updatedAt: number;
}

const ALLOWED_IMAGE_INPUT_EXT = new Set(['.jpg', '.jpeg', '.png']);
const ALLOWED_VIDEO_INPUT_EXT = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogv', '.ogg', '.mkv', '.avi']);

const IMAGE_CONVERT_TIMEOUT_MS = 25_000;
const VIDEO_CONVERT_TIMEOUT_MS = 120_000;
const MAX_VIDEO_INPUT_BYTES = 24 * 1024 * 1024;
const MAX_IMAGE_INPUT_BYTES = 14 * 1024 * 1024;

interface EncoderError extends Error {
  code?: string;
  isEncoderMissing?: boolean;
}

function isEncoderMissingError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as EncoderError;
  return Boolean(e.isEncoderMissing || e.code === 'ENOENT');
}

function inferOriginalMime(filename: string, providedMime: string): string {
  const clean = String(providedMime || '').trim().toLowerCase();
  if (clean && clean !== 'application/octet-stream') return clean;
  const ext = path.extname(filename).toLowerCase();
  const map: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.avif': 'image/avif',
    '.mp4': 'video/mp4',
    '.m4v': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.ogv': 'video/ogg',
    '.ogg': 'video/ogg',
    '.mkv': 'video/x-matroska',
    '.avi': 'video/x-msvideo',
  };
  return map[ext] || 'application/octet-stream';
}

function runProcess(
  command: string,
  args: string[],
  options: {
    timeoutMs: number;
    onStdoutLine?: (line: string) => void;
    onStderrLine?: (line: string) => void;
  }
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    // Strictly spawn without a shell to prevent command injection
    const child = spawn(command, args, {
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let stdoutCarry = '';
    let stderrCarry = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        child.kill('SIGKILL');
      } catch {
        // ignore
      }
      reject(new Error(`Media conversion timed out after ${Math.round(options.timeoutMs / 1000)}s.`));
    }, options.timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      stdout += text;
      if (options.onStdoutLine) {
        const lines = (stdoutCarry + text).split(/\r?\n/);
        stdoutCarry = lines.pop() || '';
        for (const ln of lines) options.onStdoutLine(ln);
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      stderr += text;
      if (options.onStderrLine) {
        const lines = (stderrCarry + text).split(/\r?\n/);
        stderrCarry = lines.pop() || '';
        for (const ln of lines) options.onStderrLine(ln);
      }
    });

    child.on('error', (err: NodeJS.ErrnoException) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err?.code === 'ENOENT') {
        const missingErr = new Error(
          `Required media encoder "${command}" is not installed on this system.`
        ) as EncoderError;
        missingErr.code = 'ENOENT';
        missingErr.isEncoderMissing = true;
        reject(missingErr);
      } else {
        reject(err);
      }
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (stdoutCarry && options.onStdoutLine) options.onStdoutLine(stdoutCarry);
      if (stderrCarry && options.onStderrLine) options.onStderrLine(stderrCarry);
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        const tail = stderr.trim().split('\n').slice(-3).join(' ');
        reject(new Error(`Media encoder exited with code ${code}${tail ? `: ${tail}` : ''}`));
      }
    });
  });
}

export async function isFfmpegInstalled(command = 'ffmpeg'): Promise<boolean> {
  try {
    await runProcess(command, ['-version'], { timeoutMs: 5_000 });
    return true;
  } catch (err) {
    if (isEncoderMissingError(err)) return false;
    return false;
  }
}

async function probeMediaDurationSec(inputPath: string): Promise<number> {
  try {
    const { stdout } = await runProcess(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        inputPath,
      ],
      { timeoutMs: 8_000 }
    );
    const dur = parseFloat(stdout.trim());
    return Number.isFinite(dur) && dur > 0 ? dur : 0;
  } catch {
    return 0;
  }
}

function makeIsolatedTempPaths(inputExt: string, outputExt: string): {
  dir: string;
  inputPath: string;
  outputPath: string;
} {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vsl-media-conv-'));
  const token = crypto.randomBytes(12).toString('hex');
  const safeInExt = /^\.[a-z0-9]{1,8}$/.test(inputExt) ? inputExt : '.bin';
  const safeOutExt = /^\.[a-z0-9]{1,8}$/.test(outputExt) ? outputExt : '.bin';
  return {
    dir,
    inputPath: path.join(dir, `in_${token}${safeInExt}`),
    outputPath: path.join(dir, `out_${token}${safeOutExt}`),
  };
}

/**
 * Converts JPG/PNG buffers to WebP (`image/webp`) and Video buffers to animated AVIF
 * (`image/avif` AV1 Image Sequence), streaming live 0..100 conversion progress.
 * If FFmpeg is not installed on the system, gracefully imports images and videos as-is
 * in their original format.
 */
export async function convertUploadedMediaBuffer(params: {
  filename: string;
  mimeType: string;
  buffer: Buffer;
  options?: Partial<MediaConversionOptions>;
  ffmpegCommand?: string;
  onProgress?: (percent: number, stage: string) => void;
}): Promise<MediaConversionResult> {
  const { filename, mimeType, buffer, onProgress } = params;
  const ffmpegCmd = params.ffmpegCommand || 'ffmpeg';
  const opts = normalizeConversionOptions(params.options);
  const plan = predictMediaConversion(filename, mimeType, opts);
  const originalBytes = buffer.length;

  const makeOriginalFallback = (): MediaConversionResult => {
    onProgress?.(100, 'Imported in original format (FFmpeg not installed)');
    return {
      buffer,
      outputFilename: path.basename(filename),
      mimeType: inferOriginalMime(filename, mimeType),
      targetFormat: 'original',
      originalBytes,
      convertedBytes: originalBytes,
      fallbackReason: 'ffmpeg-not-installed',
    };
  };

  if (plan.targetFormat === 'original') {
    onProgress?.(100, 'Ready to save');
    return {
      buffer,
      outputFilename: plan.outputFilename,
      mimeType: inferOriginalMime(filename, plan.targetMime),
      targetFormat: 'original',
      originalBytes,
      convertedBytes: originalBytes,
    };
  }

  if (plan.targetFormat === 'webp') {
    if (originalBytes > MAX_IMAGE_INPUT_BYTES) {
      throw new Error('Image exceeds maximum conversion size (14 MB).');
    }
    const safeExt = ALLOWED_IMAGE_INPUT_EXT.has(plan.sourceExt) ? plan.sourceExt : '.png';
    const tmp = makeIsolatedTempPaths(safeExt, '.webp');
    try {
      onProgress?.(18, 'Decoding picture…');
      fs.writeFileSync(tmp.inputPath, buffer);
      onProgress?.(45, `Encoding WebP (quality ${opts.webpQuality})…`);
      await runProcess(
        ffmpegCmd,
        [
          '-y',
          '-hide_banner',
          '-loglevel',
          'error',
          '-i',
          tmp.inputPath,
          '-c:v',
          'libwebp',
          '-quality',
          String(opts.webpQuality),
          '-compression_level',
          '4',
          tmp.outputPath,
        ],
        { timeoutMs: IMAGE_CONVERT_TIMEOUT_MS }
      );
      onProgress?.(92, 'Finalizing WebP image…');
      const outBuf = fs.readFileSync(tmp.outputPath);
      if (outBuf.length < 16) {
        throw new Error('WebP conversion produced an empty file.');
      }
      onProgress?.(100, 'Converted to WebP');
      return {
        buffer: outBuf,
        outputFilename: plan.outputFilename,
        mimeType: 'image/webp',
        targetFormat: 'webp',
        originalBytes,
        convertedBytes: outBuf.length,
        convertedFrom: mimeType || `image/${safeExt.slice(1)}`,
      };
    } catch (err) {
      if (isEncoderMissingError(err)) {
        return makeOriginalFallback();
      }
      throw err;
    } finally {
      fs.rmSync(tmp.dir, { recursive: true, force: true });
    }
  }

  // Video -> Animated AVIF (AV1 Image Sequence, `avis` brand)
  if (originalBytes > MAX_VIDEO_INPUT_BYTES) {
    throw new Error('Video exceeds maximum conversion size (24 MB).');
  }
  const safeExt = ALLOWED_VIDEO_INPUT_EXT.has(plan.sourceExt) ? plan.sourceExt : '.mp4';
  const tmp = makeIsolatedTempPaths(safeExt, '.avif');
  try {
    onProgress?.(10, 'Inspecting video stream…');
    fs.writeFileSync(tmp.inputPath, buffer);
    const durationSec = await probeMediaDurationSec(tmp.inputPath);
    onProgress?.(18, 'Encoding AV1 video frames to AVIF…');

    let lastPct = 18;
    const vfFilter = `fps=${opts.avifFps},scale='min(${opts.avifMaxWidth},iw)':-2:flags=lanczos`;
    await runProcess(
      ffmpegCmd,
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-i',
        tmp.inputPath,
        '-vf',
        vfFilter,
        '-c:v',
        'libaom-av1',
        '-crf',
        String(opts.avifCrf),
        '-b:v',
        '0',
        '-cpu-used',
        '8',
        '-row-mt',
        '1',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-an',
        '-f',
        'mp4',
        '-brand',
        'avis',
        '-progress',
        'pipe:1',
        '-nostats',
        tmp.outputPath,
      ],
      {
        timeoutMs: VIDEO_CONVERT_TIMEOUT_MS,
        onStdoutLine: (line) => {
          const rawPct = parseFfmpegProgressLine(line, durationSec);
          if (rawPct !== null) {
            // Map encoder 0..100 into overall 18..94 so upload & finalize stages remain distinct
            const mapped = Math.max(lastPct, Math.min(94, Math.round(18 + rawPct * 0.76)));
            if (mapped > lastPct) {
              lastPct = mapped;
              onProgress?.(mapped, `Converting video to AVIF (${rawPct}%)…`);
            }
          }
        },
      }
    );

    onProgress?.(96, 'Finalizing AVIF sequence…');
    const outBuf = fs.readFileSync(tmp.outputPath);
    if (outBuf.length < 32) {
      throw new Error('AVIF video conversion produced an empty file.');
    }
    onProgress?.(100, 'Converted to AVIF');
    return {
      buffer: outBuf,
      outputFilename: plan.outputFilename,
      mimeType: 'image/avif',
      targetFormat: 'avif',
      originalBytes,
      convertedBytes: outBuf.length,
      convertedFrom: mimeType || `video/${safeExt.slice(1)}`,
    };
  } catch (err) {
    if (isEncoderMissingError(err)) {
      return makeOriginalFallback();
    }
    throw err;
  } finally {
    fs.rmSync(tmp.dir, { recursive: true, force: true });
  }
}

export class MediaImportJobManager {
  private jobs = new Map<string, MediaImportJobSnapshot>();
  private readonly maxJobs = 120;
  private readonly ttlMs = 10 * 60_000;

  public createJob(init: {
    filename: string;
    outputFilename: string;
    targetFormat: MediaConversionTarget;
    originalBytes: number;
  }): MediaImportJobSnapshot {
    this.prune();
    const jobId = `mjob_${crypto.randomBytes(10).toString('hex')}`;
    const now = Date.now();
    const snap: MediaImportJobSnapshot = {
      jobId,
      status: 'queued',
      percent: 5,
      stage: 'Queued for conversion…',
      filename: init.filename,
      outputFilename: init.outputFilename,
      targetFormat: init.targetFormat,
      originalBytes: init.originalBytes,
      createdAt: now,
      updatedAt: now,
    };
    this.jobs.set(jobId, snap);
    return snap;
  }

  public updateJob(jobId: string, patch: Partial<MediaImportJobSnapshot>): void {
    const existing = this.jobs.get(jobId);
    if (!existing) return;
    this.jobs.set(jobId, {
      ...existing,
      ...patch,
      updatedAt: Date.now(),
    });
  }

  public getJob(jobId: string): MediaImportJobSnapshot | null {
    if (!/^mjob_[a-f0-9]{20}$/.test(jobId)) return null;
    this.prune();
    return this.jobs.get(jobId) || null;
  }

  private prune(): void {
    const cutoff = Date.now() - this.ttlMs;
    for (const [id, job] of this.jobs.entries()) {
      if (job.updatedAt < cutoff) {
        this.jobs.delete(id);
      }
    }
    while (this.jobs.size > this.maxJobs) {
      const oldest = this.jobs.keys().next().value;
      if (oldest) this.jobs.delete(oldest);
      else break;
    }
  }
}
