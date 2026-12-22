import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Film,
  FolderUp,
  Image as ImageIcon,
  Layers,
  Loader2,
  Play,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api/client';
import type { CmsStateBundle, GalleryCollection, MediaItem, MediaKind } from '../types/cms';
import { slugify } from '../utils/blueprints';
import { isSupportedMediaDropFile } from '../utils/dragReorder';
import { isValidLottieJsonObject } from '../utils/lottieRenderer';
import { formatByteSize } from '../utils/mediaUsage';
import {
  computeBatchProgressPercent,
  computeSavingsPercent,
  isConvertibleJpgOrPng,
  isConvertibleVideoFile,
  predictMediaConversion,
  type MediaConversionOptions,
  type MediaImportQueueItem,
} from '../utils/mediaConversion';

export type BulkImportPresetMode = 'all' | 'pictures' | 'videos';

interface QueuedEntry {
  meta: MediaImportQueueItem;
  file: File;
}

interface BulkMediaImporterModalProps {
  open: boolean;
  initialMode: BulkImportPresetMode;
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
  onClose: () => void;
  onCompleted?: (summary: {
    importedCount: number;
    webpCount: number;
    avifCount: number;
    savedBytes: number;
    galleryName?: string;
  }) => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Failed to read "${file.name}"`));
    reader.readAsDataURL(file);
  });
}

async function detectInitialKind(file: File): Promise<{ kind: MediaKind; mimeType: string }> {
  const mime = file.type || 'application/octet-stream';
  const lower = file.name.toLowerCase();
  let isLottie = lower.endsWith('.lottie');
  if (!isLottie && (lower.endsWith('.json') || mime.includes('json'))) {
    try {
      const text = await file.text();
      isLottie = isValidLottieJsonObject(JSON.parse(text)).valid;
    } catch {
      isLottie = false;
    }
  }
  if (isLottie) {
    return { kind: 'lottie', mimeType: lower.endsWith('.json') ? 'application/json' : mime };
  }
  if (mime.includes('svg') || lower.endsWith('.svg')) {
    return { kind: 'vector', mimeType: 'image/svg+xml' };
  }
  if (mime.includes('gif') || lower.endsWith('.gif')) {
    return { kind: 'animated', mimeType: 'image/gif' };
  }
  if (isConvertibleVideoFile(file.name, mime)) {
    return { kind: 'video', mimeType: mime.startsWith('video/') ? mime : 'video/mp4' };
  }
  if (mime.startsWith('image/') || isConvertibleJpgOrPng(file.name, mime)) {
    return { kind: 'image', mimeType: mime.startsWith('image/') ? mime : 'image/png' };
  }
  if (mime.startsWith('audio/')) {
    return { kind: 'audio', mimeType: mime };
  }
  return { kind: 'document', mimeType: mime };
}

export const BulkMediaImporterModal: React.FC<BulkMediaImporterModalProps> = ({
  open,
  initialMode,
  state,
  onStateChange,
  onClose,
  onCompleted,
}) => {
  const [entries, setEntries] = useState<QueuedEntry[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [running, setRunning] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Conversion configuration (JPG/PNG -> WebP & Video -> AVIF enabled by default)
  const [convertImagesToWebp, setConvertImagesToWebp] = useState(true);
  const [convertVideosToAvif, setConvertVideosToAvif] = useState(true);
  const [webpQuality, setWebpQuality] = useState(82);
  const [avifCrf, setAvifCrf] = useState(34);
  const [avifMaxWidth, setAvifMaxWidth] = useState(1280);
  const [avifFps, setAvifFps] = useState(15);

  // Batch metadata
  const [category, setCategory] = useState('Uploads');
  const [tagsText, setTagsText] = useState('');
  const [altPrefix, setAltPrefix] = useState('');
  const [autoCreateGallery, setAutoCreateGallery] = useState(false);
  const [galleryName, setGalleryName] = useState('');

  const cancelRequestedRef = useRef(false);
  const picturesInputRef = useRef<HTMLInputElement | null>(null);
  const videosInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const latestStateRef = useRef<CmsStateBundle>(state);
  latestStateRef.current = state;

  useEffect(() => {
    if (!open) return;
    if (initialMode === 'pictures') {
      setCategory('Photography');
    } else if (initialMode === 'videos') {
      setCategory('Videos');
    } else {
      setCategory('Uploads');
    }
  }, [open, initialMode]);

  const conversionOptions = useMemo<MediaConversionOptions>(
    () => ({
      convertImagesToWebp,
      convertVideosToAvif,
      webpQuality,
      avifCrf,
      avifMaxWidth,
      avifFps,
    }),
    [convertImagesToWebp, convertVideosToAvif, webpQuality, avifCrf, avifMaxWidth, avifFps]
  );

  // Recompute planned conversion targets on queued items whenever options change
  useEffect(() => {
    setEntries((prev) =>
      prev.map((entry) => {
        if (entry.meta.status !== 'queued') return entry;
        const plan = predictMediaConversion(entry.file.name, entry.file.type, conversionOptions);
        return {
          ...entry,
          meta: {
            ...entry.meta,
            outputFilename: plan.outputFilename,
            targetFormat: plan.targetFormat,
            badgeLabel: plan.badgeLabel,
          },
        };
      })
    );
  }, [conversionOptions]);

  const addFilesToQueue = (rawFiles: File[], filterMode: BulkImportPresetMode = 'all') => {
    const filtered = rawFiles.filter((file) => {
      if (!isSupportedMediaDropFile(file.name, file.type)) return false;
      if (filterMode === 'pictures') {
        return file.type.startsWith('image/') || isConvertibleJpgOrPng(file.name, file.type);
      }
      if (filterMode === 'videos') {
        return isConvertibleVideoFile(file.name, file.type);
      }
      return true;
    });
    if (filtered.length === 0) return;

    setEntries((prev) => {
      const existingKeys = new Set(prev.map((e) => `${e.file.name}:${e.file.size}:${e.file.lastModified}`));
      const additions: QueuedEntry[] = [];
      for (const file of filtered) {
        const key = `${file.name}:${file.size}:${file.lastModified}`;
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);
        const plan = predictMediaConversion(file.name, file.type, conversionOptions);
        const isVid = isConvertibleVideoFile(file.name, file.type);
        const isImg = !isVid && (file.type.startsWith('image/') || isConvertibleJpgOrPng(file.name, file.type));
        additions.push({
          file,
          meta: {
            id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            filename: file.name,
            outputFilename: plan.outputFilename,
            originalBytes: file.size,
            sourceKind: isVid ? 'video' : isImg ? 'image' : 'other',
            targetFormat: plan.targetFormat,
            badgeLabel: plan.badgeLabel,
            status: 'queued',
            percent: 0,
            stage:
              plan.targetFormat === 'webp'
                ? 'Ready to convert to WebP'
                : plan.targetFormat === 'avif'
                  ? 'Ready to convert to AVIF'
                  : 'Ready to upload',
          },
        });
      }
      return [...prev, ...additions];
    });
  };

  const removeEntry = (id: string) => {
    if (running) return;
    setEntries((prev) => prev.filter((e) => e.meta.id !== id));
  };

  const clearQueue = () => {
    if (running) return;
    setEntries([]);
  };

  const updateMeta = (id: string, patch: Partial<MediaImportQueueItem>) => {
    setEntries((prev) =>
      prev.map((e) => (e.meta.id === id ? { ...e, meta: { ...e.meta, ...patch } } : e))
    );
  };

  const batchProgress = useMemo(
    () => computeBatchProgressPercent(entries.map((e) => e.meta)),
    [entries]
  );

  const stats = useMemo(() => {
    let queued = 0;
    let done = 0;
    let failed = 0;
    let webpPlanned = 0;
    let avifPlanned = 0;
    let totalOrig = 0;
    let totalConv = 0;
    for (const e of entries) {
      if (e.meta.status === 'queued') queued += 1;
      if (e.meta.status === 'done') {
        done += 1;
        totalOrig += e.meta.originalBytes;
        totalConv += e.meta.convertedBytes ?? e.meta.originalBytes;
      }
      if (e.meta.status === 'error') failed += 1;
      if (e.meta.targetFormat === 'webp') webpPlanned += 1;
      if (e.meta.targetFormat === 'avif') avifPlanned += 1;
    }
    return {
      total: entries.length,
      queued,
      done,
      failed,
      webpPlanned,
      avifPlanned,
      totalOrig,
      totalConv,
      savedBytes: Math.max(0, totalOrig - totalConv),
      savingsPct: computeSavingsPercent(totalOrig, totalConv),
    };
  }, [entries]);

  const activeEntry = useMemo(
    () => entries.find((e) => e.meta.id === activeId) || null,
    [entries, activeId]
  );

  const runBulkImport = async () => {
    const pendingEntries = entries.filter((e) => e.meta.status === 'queued' || e.meta.status === 'error');
    if (pendingEntries.length === 0 || running) return;

    cancelRequestedRef.current = false;
    setRunning(true);

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const cleanCategory = category.trim() || 'Uploads';
    const cleanAltPrefix = altPrefix.trim();

    let importedCount = 0;
    let webpCount = 0;
    let avifCount = 0;
    let savedBytes = 0;
    const importedVisualIds: string[] = [];

    try {
      for (const entry of pendingEntries) {
        const { id } = entry.meta;
        if (cancelRequestedRef.current) {
          updateMeta(id, { status: 'cancelled', percent: 0, stage: 'Cancelled' });
          continue;
        }

        setActiveId(id);
        updateMeta(id, {
          status: 'reading',
          percent: 6,
          stage: 'Reading file from device…',
          error: undefined,
        });

        try {
          const dataUrl = await readFileAsDataUrl(entry.file);
          const { kind, mimeType } = await detectInitialKind(entry.file);
          const baseTitle = entry.file.name.replace(/\.[^.]+$/, '');
          const alt = cleanAltPrefix ? `${cleanAltPrefix} ${baseTitle}`.trim() : baseTitle;

          updateMeta(id, {
            status: 'uploading',
            percent: 12,
            stage:
              entry.meta.targetFormat === 'webp'
                ? 'Uploading for WebP conversion…'
                : entry.meta.targetFormat === 'avif'
                  ? 'Uploading for AVIF video conversion…'
                  : 'Uploading file…',
          });

          const result = await api.importMediaWithProgress(
            {
              filename: entry.file.name,
              base64Data: dataUrl,
              title: baseTitle,
              kind,
              mimeType,
              category: cleanCategory,
              tags: parsedTags,
              alt,
              caption: '',
              conversionOptions,
            },
            (job) => {
              const mappedPct = Math.max(12, Math.min(99, job.percent));
              updateMeta(id, {
                status: job.status === 'saving' ? 'saving' : 'converting',
                percent: mappedPct,
                stage: job.stage,
                outputFilename: job.outputFilename,
                convertedBytes: job.convertedBytes,
              });
            }
          );

          onStateChange(result.state);
          latestStateRef.current = result.state;
          importedCount += 1;

          const item: MediaItem = result.item;
          if (item.convertedTo === 'webp') webpCount += 1;
          if (item.convertedTo === 'avif') avifCount += 1;
          if (item.originalSizeBytes && item.originalSizeBytes > item.compressedBytes) {
            savedBytes += item.originalSizeBytes - item.compressedBytes;
          }
          if (item.kind === 'image' || item.kind === 'animated' || item.kind === 'vector' || item.kind === 'video') {
            importedVisualIds.push(item.id);
          }

          updateMeta(id, {
            status: 'done',
            percent: 100,
            stage: result.job.stage,
            outputFilename: item.filename,
            targetFormat: result.job.targetFormat || (item.convertedTo ?? 'original'),
            badgeLabel:
              item.convertedTo === 'webp'
                ? 'WebP'
                : item.convertedTo === 'avif'
                  ? 'AVIF'
                  : 'Original',
            convertedBytes: item.compressedBytes,
            mediaId: item.id,
          });
        } catch (err) {
          updateMeta(id, {
            status: 'error',
            percent: 100,
            stage: 'Failed',
            error: err instanceof Error ? err.message : 'Conversion failed',
          });
        }
      }

      let createdGalleryName: string | undefined;
      if (autoCreateGallery && importedVisualIds.length > 0) {
        const name = galleryName.trim() || `Bulk Import (${new Date().toLocaleDateString()})`;
        const now = new Date().toISOString();
        const existingGalleries = latestStateRef.current.galleries || [];
        const newGallery: GalleryCollection = {
          id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          slug: slugify(name) || `bulk-gallery-${Date.now()}`,
          description: `Auto-created from bulk import (${importedVisualIds.length} items)`,
          category: cleanCategory,
          tags: parsedTags,
          columns: 3,
          mediaIds: importedVisualIds,
          createdAt: now,
          updatedAt: now,
        };
        const res = await api.saveCollection('galleries', [newGallery, ...existingGalleries]);
        onStateChange(res.state);
        createdGalleryName = name;
      }

      if (importedCount > 0) {
        onCompleted?.({
          importedCount,
          webpCount,
          avifCount,
          savedBytes,
          galleryName: createdGalleryName,
        });
      }
    } finally {
      setRunning(false);
      setActiveId(null);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-media-importer-title"
      data-testid="bulk-media-importer-modal"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50/70 dark:bg-slate-950/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="bulk-media-importer-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white tracking-tight"
              >
                Bulk Pictures &amp; Videos Importer
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically converts JPG/PNG pictures to <span className="font-semibold text-sky-600 dark:text-sky-400">WebP</span> and videos to animated <span className="font-semibold text-violet-600 dark:text-violet-400">AVIF</span> with live progress
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={onClose}
            aria-label="Close bulk media importer"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Quick Pickers & Dropzone */}
          <div
            onDragEnter={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
              if (!isDragging) setIsDragging(true);
            }}
            onDragLeave={(e) => {
              if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
              setIsDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (running) return;
              const dropped = Array.from(e.dataTransfer.files || []);
              if (dropped.length > 0) addFilesToQueue(dropped, 'all');
            }}
            className={`rounded-xl border-2 border-dashed p-5 transition-all ${
              isDragging
                ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/40'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40'
            }`}
          >
            <input
              ref={picturesInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif,.jpg,.jpeg,.png,.webp,.gif,.svg,.avif"
              onChange={(e) => {
                const files = e.target.files ? Array.from(e.target.files) : [];
                e.target.value = '';
                addFilesToQueue(files, 'pictures');
              }}
              className="hidden"
              data-testid="bulk-pictures-file-input"
              aria-label="Select multiple pictures for bulk WebP import"
            />
            <input
              ref={videosInputRef}
              type="file"
              multiple
              accept="video/*,.mp4,.webm,.mov,.m4v,.mkv,.avi,.ogv"
              onChange={(e) => {
                const files = e.target.files ? Array.from(e.target.files) : [];
                e.target.value = '';
                addFilesToQueue(files, 'videos');
              }}
              className="hidden"
              data-testid="bulk-videos-file-input"
              aria-label="Select multiple videos for bulk AVIF import"
            />
            <input
              ref={folderInputRef}
              type="file"
              multiple
              webkitdirectory=""
              onChange={(e) => {
                const files = e.target.files ? Array.from(e.target.files) : [];
                e.target.value = '';
                addFilesToQueue(files, 'all');
              }}
              className="hidden"
              aria-label="Import folder of pictures and videos"
            />

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>
                    {isDragging
                      ? 'Drop pictures or videos to add to the conversion queue'
                      : 'Select or drag multiple pictures & videos into the queue'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  JPG &amp; PNG files convert to compressed WebP (alpha preserved) · MP4, WebM, MOV &amp; MKV videos convert to animated AVIF
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={running}
                  onClick={() => picturesInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Add Pictures (JPG/PNG)</span>
                </button>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => videosInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50 cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Add Videos (→ AVIF)</span>
                </button>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => folderInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <FolderUp className="w-3.5 h-3.5" />
                  <span>Folder</span>
                </button>
              </div>
            </div>
          </div>

          {/* Conversion Settings & Shared Metadata */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-white dark:bg-slate-950/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Format Conversion Pipeline
                </span>
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>{showAdvanced ? 'Hide quality controls' : 'Quality controls'}</span>
                </button>
              </div>

              <div className="space-y-2">
                <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <span>Convert JPG / PNG pictures to WebP</span>
                  <input
                    type="checkbox"
                    disabled={running}
                    checked={convertImagesToWebp}
                    onChange={(e) => setConvertImagesToWebp(e.target.checked)}
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <span>Convert Videos to animated AVIF</span>
                  <input
                    type="checkbox"
                    disabled={running}
                    checked={convertVideosToAvif}
                    onChange={(e) => setConvertVideosToAvif(e.target.checked)}
                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                  />
                </label>
              </div>

              {showAdvanced && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      WebP Quality ({webpQuality}%)
                    </label>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      disabled={running}
                      value={webpQuality}
                      onChange={(e) => setWebpQuality(Number(e.target.value))}
                      className="w-full accent-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      AVIF CRF ({avifCrf}, lower = sharper)
                    </label>
                    <input
                      type="range"
                      min={24}
                      max={46}
                      disabled={running}
                      value={avifCrf}
                      onChange={(e) => setAvifCrf(Number(e.target.value))}
                      className="w-full accent-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      AVIF Max Width
                    </label>
                    <select
                      disabled={running}
                      value={avifMaxWidth}
                      onChange={(e) => setAvifMaxWidth(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      <option value={720}>720 px (Compact)</option>
                      <option value={960}>960 px (Balanced)</option>
                      <option value={1280}>1280 px (HD)</option>
                      <option value={1920}>1920 px (Full HD)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      AVIF Frame Rate
                    </label>
                    <select
                      disabled={running}
                      value={avifFps}
                      onChange={(e) => setAvifFps(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      <option value={10}>10 fps (Ultra-light)</option>
                      <option value={12}>12 fps (Compact)</option>
                      <option value={15}>15 fps (Standard)</option>
                      <option value={20}>20 fps (Smooth)</option>
                      <option value={24}>24 fps (Cinema)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-white dark:bg-slate-950/40">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                Batch Metadata &amp; Organization
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    disabled={running}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Uploads"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    disabled={running}
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="campaign, autumn"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Alt Text Prefix (optional)
                  </label>
                  <input
                    type="text"
                    disabled={running}
                    value={altPrefix}
                    onChange={(e) => setAltPrefix(e.target.value)}
                    placeholder="e.g. Studio Shoot"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div className="space-y-1.5 pt-2 sm:pt-4">
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={running}
                      checked={autoCreateGallery}
                      onChange={(e) => setAutoCreateGallery(e.target.checked)}
                      className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <span>Auto-create Gallery</span>
                  </label>
                  {autoCreateGallery && (
                    <input
                      type="text"
                      disabled={running}
                      value={galleryName}
                      onChange={(e) => setGalleryName(e.target.value)}
                      placeholder="Gallery name..."
                      className="w-full px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Live Batch & Active Conversion Progress Bar */}
          {entries.length > 0 && (running || stats.done > 0 || stats.failed > 0) && (
            <div
              data-testid="bulk-conversion-progress"
              className="rounded-xl border border-sky-200 dark:border-sky-800/80 bg-gradient-to-r from-sky-50/90 via-white to-violet-50/80 dark:from-sky-950/40 dark:via-slate-900 dark:to-violet-950/40 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {running ? (
                    <Loader2 className="w-4 h-4 text-sky-600 dark:text-sky-400 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {running
                      ? `Converting & importing batch (${stats.done + 1} of ${stats.total})`
                      : `Batch complete — ${stats.done} imported${stats.failed > 0 ? `, ${stats.failed} failed` : ''}`}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                  {stats.savedBytes > 0 && (
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                      Saved {formatByteSize(stats.savedBytes)} ({stats.savingsPct}%)
                    </span>
                  )}
                  <span className="font-bold text-slate-900 dark:text-white">{batchProgress}%</span>
                </div>
              </div>

              <div
                role="progressbar"
                aria-label="Overall bulk conversion progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={batchProgress}
                className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 via-blue-500 to-violet-500 transition-all duration-200"
                  style={{ width: `${batchProgress}%` }}
                />
              </div>

              {activeEntry && (
                <div className="pt-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                    <span className="truncate">
                      Active: <strong className="text-slate-900 dark:text-white">{activeEntry.meta.filename}</strong>{' '}
                      → <span className="font-mono">{activeEntry.meta.outputFilename}</span> · {activeEntry.meta.stage}
                    </span>
                    <span className="font-mono font-semibold shrink-0">{activeEntry.meta.percent}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`Converting ${activeEntry.meta.filename}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={activeEntry.meta.percent}
                    className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all duration-150"
                      style={{ width: `${activeEntry.meta.percent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Queue List */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                Conversion Queue ({stats.total} {stats.total === 1 ? 'file' : 'files'})
                {stats.webpPlanned > 0 && (
                  <span className="ml-2 font-mono text-[11px] text-sky-600 dark:text-sky-400">
                    {stats.webpPlanned} → WebP
                  </span>
                )}
                {stats.avifPlanned > 0 && (
                  <span className="ml-2 font-mono text-[11px] text-violet-600 dark:text-violet-400">
                    {stats.avifPlanned} → AVIF
                  </span>
                )}
              </div>
              {entries.length > 0 && !running && (
                <button
                  type="button"
                  onClick={clearQueue}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  Clear queue
                </button>
              )}
            </div>

            {entries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                No files queued yet. Use <strong>Add Pictures (JPG/PNG)</strong>, <strong>Add Videos (→ AVIF)</strong>, or drag files above to start a bulk conversion.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
                {entries.map(({ meta }) => {
                  const savings =
                    meta.convertedBytes !== undefined
                      ? computeSavingsPercent(meta.originalBytes, meta.convertedBytes)
                      : null;
                  return (
                    <div
                      key={meta.id}
                      className="px-3.5 py-2.5 bg-white dark:bg-slate-900/90 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {meta.status === 'done' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : meta.status === 'error' ? (
                            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                          ) : meta.status === 'converting' ||
                            meta.status === 'uploading' ||
                            meta.status === 'reading' ||
                            meta.status === 'saving' ? (
                            <Loader2 className="w-4 h-4 text-sky-500 animate-spin shrink-0" />
                          ) : meta.sourceKind === 'video' ? (
                            <Film className="w-4 h-4 text-violet-500 shrink-0" />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-sky-500 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-900 dark:text-white truncate">
                              {meta.filename}
                              {meta.outputFilename !== meta.filename && (
                                <span className="text-slate-400 dark:text-slate-500 font-mono">
                                  {' '}
                                  → {meta.outputFilename}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {meta.error ? (
                                <span className="text-red-600 dark:text-red-400">{meta.error}</span>
                              ) : (
                                <>
                                  {meta.stage} · {formatByteSize(meta.originalBytes)}
                                  {meta.convertedBytes !== undefined && (
                                    <>
                                      {' '}
                                      →{' '}
                                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                                        {formatByteSize(meta.convertedBytes)}
                                      </span>
                                      {savings !== null && savings > 0 && (
                                        <span className="text-emerald-600 dark:text-emerald-400 font-mono">
                                          {' '}
                                          (−{savings}%)
                                        </span>
                                      )}
                                    </>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold ${
                              meta.targetFormat === 'webp'
                                ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800'
                                : meta.targetFormat === 'avif'
                                  ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-800'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {meta.badgeLabel}
                          </span>
                          {!running && (
                            <button
                              type="button"
                              onClick={() => removeEntry(meta.id)}
                              aria-label={`Remove ${meta.filename} from queue`}
                              className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {(meta.status === 'reading' ||
                        meta.status === 'uploading' ||
                        meta.status === 'converting' ||
                        meta.status === 'saving') && (
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-500 transition-all duration-150"
                            style={{ width: `${meta.percent}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {running
              ? 'Converting files securely on the server…'
              : stats.queued > 0
                ? `${stats.queued} file${stats.queued === 1 ? '' : 's'} ready to convert & import`
                : stats.done > 0
                  ? `${stats.done} file${stats.done === 1 ? '' : 's'} imported into Media Library`
                  : 'Add pictures or videos to begin'}
          </div>
          <div className="flex items-center gap-2">
            {running ? (
              <button
                type="button"
                onClick={() => {
                  cancelRequestedRef.current = true;
                }}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70 cursor-pointer"
              >
                Cancel Remaining
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {stats.done > 0 ? 'Done' : 'Close'}
              </button>
            )}
            <button
              type="button"
              disabled={running || (stats.queued === 0 && stats.failed === 0)}
              onClick={runBulkImport}
              data-testid="start-bulk-import-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-gradient-to-r from-sky-600 to-violet-600 hover:from-sky-500 hover:to-violet-500 text-white disabled:opacity-45 shadow-sm cursor-pointer"
            >
              {running ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-white" />
              )}
              <span>
                {running
                  ? 'Converting…'
                  : stats.queued > 0
                    ? `Import & Convert (${stats.queued})`
                    : stats.failed > 0
                      ? `Retry Failed (${stats.failed})`
                      : 'Import & Convert'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
