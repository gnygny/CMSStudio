import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  Maximize2,
  Trash2,
  CheckSquare,
  Music,
  Film,
  FileText,
  Images,
  Plus,
  Pencil,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
  Search,
  FolderPlus,
  Sliders,
  Play,
  Sparkles,
  GripVertical,
  Layers,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react';
import { api } from '../api/client';
import type { CmsStateBundle, GalleryCollection, ImageEffectsConfig, MediaItem, MediaKind } from '../types/cms';
import { slugify } from '../utils/blueprints';
import { buildImageFilterCss, hasActiveImageEffects } from '../utils/effects';
import { buildGeometricClipPath } from '../utils/masks';
import { ImageEffectsModal } from './ImageEffectsModal';
import { CoreLightboxGallery, PlyrMediaPlayer, type LightboxSlide } from './PlyrMediaPlayer';
import { computeMediaStorageBreakdown, formatByteSize } from '../utils/mediaUsage';
import { AnimatedLottieIcon } from './AnimatedLottieIcon';
import { isSupportedMediaDropFile, reorderArrayByIndex } from '../utils/dragReorder';
import {
  isValidLottieJsonObject,
  parseLottieArrayBuffer,
  renderLottieDocFrame,
  type LottieJsonDoc,
} from '../utils/lottieRenderer';
import {
  computeSavingsPercent,
  isConvertibleJpgOrPng,
  isConvertibleVideoFile,
  predictMediaConversion,
  type MediaConversionTarget,
} from '../utils/mediaConversion';
import { BulkMediaImporterModal, type BulkImportPresetMode } from './BulkMediaImporterModal';

interface MediaViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

type MediaFilterTab = 'all' | 'image' | 'vector' | 'animated' | 'lottie' | 'audio' | 'video' | 'gallery';

const MediaLottieCardPreview: React.FC<{ url: string; title: string }> = ({ url, title }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    (async () => {
      let doc: LottieJsonDoc | null = null;
      try {
        const res = await fetch(url);
        if (res.ok) {
          doc = await parseLottieArrayBuffer(await res.arrayBuffer());
        }
      } catch {
        doc = null;
      }
      if (cancelled || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const startTs = performance.now();
      const step = (now: number) => {
        if (cancelled) return;
        const sec = (now - startTs) / 1000;
        if (doc) {
          const fr = Number(doc.fr) || 30;
          const ip = Number(doc.ip) || 0;
          const op = Number(doc.op) || 60;
          const frame = ip + ((sec * fr) % Math.max(1, op - ip));
          renderLottieDocFrame(ctx, doc, frame);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.strokeStyle = 'rgba(6,182,212,0.4)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(canvas.width / 2, canvas.height / 2, 34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#06b6d4';
          ctx.beginPath();
          ctx.arc(
            canvas.width / 2 + Math.cos(sec * 2) * 34,
            canvas.height / 2 + Math.sin(sec * 2) * 34,
            7,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        rafId = requestAnimationFrame(step);
      };
      rafId = requestAnimationFrame(step);
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [url]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-cyan-950/90 to-slate-950 p-3">
      <canvas ref={canvasRef} width={160} height={116} aria-label={`${title} Lottie preview`} />
      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-cyan-300">
        <Sparkles className="w-3 h-3" /> Lottie Vector
      </span>
    </div>
  );
};

interface GalleryDraft {
  id: string | null;
  name: string;
  description: string;
  category: string;
  tagsText: string;
  columns: 2 | 3 | 4;
  mediaIds: string[];
}

function isVisualMedia(item: MediaItem): boolean {
  return item.kind === 'image' || item.kind === 'animated' || item.kind === 'vector';
}

function isGalleryEligibleMedia(item: MediaItem): boolean {
  return isVisualMedia(item) || item.kind === 'video';
}

export const MediaView: React.FC<MediaViewProps> = ({ state, onStateChange }) => {
  const [kindFilter, setKindFilter] = useState<MediaFilterTab>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCategory, setBulkCategory] = useState('');
  const [bulkTags, setBulkTags] = useState('');
  const [bulkAltPrefix, setBulkAltPrefix] = useState('');
  const [bulkTargetGalleryId, setBulkTargetGalleryId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [conversionProgress, setConversionProgress] = useState<{
    currentIndex: number;
    totalFiles: number;
    filename: string;
    outputFilename: string;
    targetFormat: MediaConversionTarget;
    badgeLabel: string;
    filePercent: number;
    overallPercent: number;
    stage: string;
  } | null>(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkModalMode, setBulkModalMode] = useState<BulkImportPresetMode>('all');

  // Lightbox state (supports both filtered media library slides & individual curated galleries)
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxSlides, setLightboxSlides] = useState<LightboxSlide[] | null>(null);

  // Gallery builder & mixed photo/video selection state
  const [galleryDraft, setGalleryDraft] = useState<GalleryDraft | null>(null);
  const [pickerKindFilter, setPickerKindFilter] = useState<'all' | 'image' | 'video' | 'vector' | 'animated'>('all');
  const [pickerSearch, setPickerSearch] = useState('');
  const [savingGallery, setSavingGallery] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [effectsTarget, setEffectsTarget] = useState<MediaItem | null>(null);
  const [savingEffects, setSavingEffects] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [dragSlideIdx, setDragSlideIdx] = useState<number | null>(null);
  const [dropSlideIdx, setDropSlideIdx] = useState<number | null>(null);
  const dropzoneInputRef = useRef<HTMLInputElement | null>(null);

  const galleries = useMemo(() => state.galleries || [], [state.galleries]);

  const mediaById = useMemo(() => {
    const map = new Map<string, MediaItem>();
    for (const item of state.media) {
      map.set(item.id, item);
    }
    return map;
  }, [state.media]);

  const visualMedia = useMemo(() => state.media.filter(isGalleryEligibleMedia), [state.media]);

  const categories = useMemo(() => {
    if (kindFilter === 'gallery') {
      return Array.from(new Set(galleries.map((g) => g.category).filter(Boolean))).sort();
    }
    return Array.from(new Set(state.media.map((m) => m.category).filter(Boolean))).sort();
  }, [kindFilter, galleries, state.media]);

  const isConvertedVideoAvif = (m: MediaItem): boolean =>
    m.convertedTo === 'avif' && Boolean(m.convertedFrom?.toLowerCase().startsWith('video/'));

  const filteredMedia = useMemo(
    () =>
      state.media.filter((m) => {
        if (kindFilter !== 'all' && kindFilter !== 'gallery') {
          const matchesKind =
            m.kind === kindFilter || (kindFilter === 'video' && isConvertedVideoAvif(m));
          if (!matchesKind) return false;
        }
        if (catFilter !== 'all' && m.category !== catFilter) return false;
        return true;
      }),
    [state.media, kindFilter, catFilter]
  );

  const filteredGalleries = useMemo(
    () =>
      galleries.filter((g) => {
        if (catFilter !== 'all' && g.category !== catFilter) return false;
        return true;
      }),
    [galleries, catFilter]
  );

  const imageSlides = useMemo<LightboxSlide[]>(
    () =>
      filteredMedia
        .filter(isGalleryEligibleMedia)
        .map((m) => ({
          url: m.url,
          title: m.title,
          kind: m.kind === 'video' ? 'video' : 'image',
          posterUrl: m.posterUrl,
          caption: m.caption,
          alt: m.alt,
        })),
    [filteredMedia]
  );

  const selectedVisualIds = useMemo(
    () => selectedIds.filter((id) => {
      const m = mediaById.get(id);
      return m ? isGalleryEligibleMedia(m) : false;
    }),
    [selectedIds, mediaById]
  );

  const pickerVisualMedia = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return visualMedia.filter((m) => {
      if (pickerKindFilter !== 'all') {
        const matchesKind =
          m.kind === pickerKindFilter ||
          (pickerKindFilter === 'video' && isConvertedVideoAvif(m));
        if (!matchesKind) return false;
      }
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [visualMedia, pickerKindFilter, pickerSearch]);

  const resolveGalleryItems = (mediaIds: string[]): MediaItem[] =>
    mediaIds
      .map((id) => mediaById.get(id))
      .filter((m): m is MediaItem => Boolean(m && isGalleryEligibleMedia(m)));

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 3200);
  };

  const openLightboxWithSlides = (slides: LightboxSlide[], index = 0) => {
    if (slides.length === 0) return;
    setLightboxSlides(slides);
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const uploadFiles = async (rawFiles: File[]) => {
    const supported = rawFiles.filter((f) => isSupportedMediaDropFile(f.name, f.type));
    if (supported.length === 0) {
      if (rawFiles.length > 0) {
        showToast('Unsupported file format. Drop images, video, audio, PDF, or Lottie (.json/.lottie).');
      }
      return;
    }
    setUploading(true);
    let uploadedCount = 0;
    let webpCount = 0;
    let avifCount = 0;
    let failedCount = 0;
    let lastError = '';
    let lastOutputName = supported[0].name;
    let lastFormat: MediaConversionTarget = 'original';
    const total = supported.length;

    try {
      for (let i = 0; i < total; i++) {
        const file = supported[i];
        const plan = predictMediaConversion(file.name, file.type, {
          convertImagesToWebp: true,
          convertVideosToAvif: true,
        });

        const updateProgress = (filePct: number, stage: string, outputFilename = plan.outputFilename) => {
          const clamped = Math.max(0, Math.min(100, Math.round(filePct)));
          const overall = Math.round(((i * 100) + clamped) / total);
          setConversionProgress({
            currentIndex: i + 1,
            totalFiles: total,
            filename: file.name,
            outputFilename,
            targetFormat: plan.targetFormat,
            badgeLabel: plan.badgeLabel,
            filePercent: clamped,
            overallPercent: overall,
            stage,
          });
        };

        updateProgress(4, 'Reading file…');

        try {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsDataURL(file);
          });
          const mime = file.type || 'application/octet-stream';
          const lowerName = file.name.toLowerCase();
          let isLottieFile = lowerName.endsWith('.lottie');
          if (!isLottieFile && (lowerName.endsWith('.json') || mime.includes('json'))) {
            try {
              const text = await file.text();
              isLottieFile = isValidLottieJsonObject(JSON.parse(text)).valid;
            } catch {
              isLottieFile = false;
            }
          }
          const kind: MediaKind = isLottieFile
            ? 'lottie'
            : mime.includes('svg')
              ? 'vector'
              : mime.includes('gif')
                ? 'animated'
                : isConvertibleVideoFile(file.name, mime)
                  ? 'video'
                  : mime.startsWith('image/') || isConvertibleJpgOrPng(file.name, mime)
                    ? 'image'
                    : mime.startsWith('audio/')
                      ? 'audio'
                      : 'document';

          updateProgress(
            10,
            plan.targetFormat === 'webp'
              ? 'Uploading picture for WebP conversion…'
              : plan.targetFormat === 'avif'
                ? 'Uploading video for AVIF conversion…'
                : 'Uploading media file…'
          );

          const res = await api.importMediaWithProgress(
            {
              filename: file.name,
              base64Data: dataUrl,
              title: file.name.replace(/\.[^.]+$/, ''),
              kind,
              mimeType: isLottieFile && lowerName.endsWith('.json') ? 'application/json' : mime,
              category: isLottieFile
                ? 'Animations'
                : plan.targetFormat === 'avif'
                  ? 'Videos'
                  : 'Uploads',
              tags: isLottieFile ? ['lottie', 'animation'] : [kind],
              alt: file.name.replace(/\.[^.]+$/, ''),
              caption: isLottieFile ? 'Lottie vector animation' : '',
              conversionOptions: {
                convertImagesToWebp: true,
                convertVideosToAvif: true,
              },
            },
            (job) => {
              updateProgress(Math.max(12, job.percent), job.stage, job.outputFilename);
            }
          );

          onStateChange(res.state);
          uploadedCount += 1;
          if (res.item.convertedTo === 'webp') webpCount += 1;
          if (res.item.convertedTo === 'avif') avifCount += 1;
          lastOutputName = res.item.filename;
          lastFormat = res.item.convertedTo || 'original';
          updateProgress(100, res.job.stage, res.item.filename);
        } catch (err) {
          failedCount += 1;
          lastError = err instanceof Error ? err.message : 'Upload conversion failed';
        }
      }

      if (uploadedCount === 1 && failedCount === 0) {
        const suffix =
          lastFormat === 'webp'
            ? ' (converted to WebP)'
            : lastFormat === 'avif'
              ? ' (converted to animated AVIF)'
              : '';
        showToast(`Imported "${lastOutputName}"${suffix}`);
      } else if (uploadedCount > 0) {
        const parts: string[] = [];
        if (webpCount > 0) parts.push(`${webpCount} WebP`);
        if (avifCount > 0) parts.push(`${avifCount} AVIF`);
        const convNote = parts.length > 0 ? ` (${parts.join(', ')})` : '';
        const errNote = failedCount > 0 ? ` · ${failedCount} failed` : '';
        showToast(`Imported ${uploadedCount} files${convNote}${errNote}`);
      } else if (failedCount > 0) {
        showToast(`Import failed: ${lastError}`);
      }
    } finally {
      setUploading(false);
      setTimeout(() => {
        setConversionProgress(null);
      }, 900);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;
    await uploadFiles(files);
  };

  const applyBulkEdit = async (deleteItems = false) => {
    if (selectedIds.length === 0) return;
    const res = await api.bulkEditMedia({
      ids: selectedIds,
      category: bulkCategory.trim() || undefined,
      addTags: bulkTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      altPrefix: bulkAltPrefix.trim() || undefined,
      deleteItems,
    });
    onStateChange(res.state);
    setSelectedIds([]);
    setBulkCategory('');
    setBulkTags('');
    setBulkAltPrefix('');
    showToast(deleteItems ? 'Deleted selected media items' : 'Updated selected media items');
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const persistGalleries = async (nextGalleries: GalleryCollection[], successMessage: string) => {
    setSavingGallery(true);
    try {
      const res = await api.saveCollection('galleries', nextGalleries);
      onStateChange(res.state);
      showToast(successMessage);
    } finally {
      setSavingGallery(false);
    }
  };

  const startNewGallery = (preselectedMediaIds: string[] = []) => {
    setKindFilter('gallery');
    setCatFilter('all');
    setPickerKindFilter('all');
    setPickerSearch('');
    setGalleryDraft({
      id: null,
      name: preselectedMediaIds.length > 0 ? `Selected Gallery (${galleries.length + 1})` : '',
      description: '',
      category: 'Editorial',
      tagsText: '',
      columns: 3,
      mediaIds: preselectedMediaIds,
    });
  };

  const startEditGallery = (gallery: GalleryCollection) => {
    setPickerKindFilter('all');
    setPickerSearch('');
    setGalleryDraft({
      id: gallery.id,
      name: gallery.name,
      description: gallery.description,
      category: gallery.category,
      tagsText: gallery.tags.join(', '),
      columns: gallery.columns,
      mediaIds: [...gallery.mediaIds],
    });
  };

  const toggleDraftImage = (mediaId: string) => {
    setGalleryDraft((prev) => {
      if (!prev) return prev;
      const exists = prev.mediaIds.includes(mediaId);
      return {
        ...prev,
        mediaIds: exists
          ? prev.mediaIds.filter((id) => id !== mediaId)
          : [...prev.mediaIds, mediaId],
      };
    });
  };

  const moveDraftImage = (index: number, delta: number) => {
    setGalleryDraft((prev) => {
      if (!prev) return prev;
      const target = index + delta;
      if (target < 0 || target >= prev.mediaIds.length) return prev;
      return { ...prev, mediaIds: reorderArrayByIndex(prev.mediaIds, index, target) };
    });
  };

  const reorderDraftImage = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setGalleryDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, mediaIds: reorderArrayByIndex(prev.mediaIds, fromIdx, toIdx) };
    });
  };

  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galleryDraft) return;
    const cleanName = galleryDraft.name.trim() || `Untitled Gallery ${galleries.length + 1}`;
    const now = new Date().toISOString();
    const tags = galleryDraft.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    let nextGalleries: GalleryCollection[];
    if (galleryDraft.id) {
      nextGalleries = galleries.map((g) =>
        g.id === galleryDraft.id
          ? {
              ...g,
              name: cleanName,
              slug: slugify(cleanName) || g.slug,
              description: galleryDraft.description.trim(),
              category: galleryDraft.category.trim() || 'General',
              tags,
              columns: galleryDraft.columns,
              mediaIds: galleryDraft.mediaIds,
              updatedAt: now,
            }
          : g
      );
    } else {
      const created: GalleryCollection = {
        id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        slug: slugify(cleanName) || `gallery-${Date.now()}`,
        description: galleryDraft.description.trim(),
        category: galleryDraft.category.trim() || 'General',
        tags,
        columns: galleryDraft.columns,
        mediaIds: galleryDraft.mediaIds,
        createdAt: now,
        updatedAt: now,
      };
      nextGalleries = [created, ...galleries];
    }

    await persistGalleries(
      nextGalleries,
      galleryDraft.id ? `Updated gallery "${cleanName}"` : `Created gallery "${cleanName}"`
    );
    setGalleryDraft(null);
    setSelectedIds([]);
  };

  const handleDuplicateGallery = async (gallery: GalleryCollection) => {
    const now = new Date().toISOString();
    const copyName = `${gallery.name} (Copy)`;
    const duplicated: GalleryCollection = {
      ...gallery,
      id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: copyName,
      slug: slugify(copyName) || `${gallery.slug}-copy`,
      mediaIds: [...gallery.mediaIds],
      tags: [...gallery.tags],
      createdAt: now,
      updatedAt: now,
    };
    await persistGalleries([duplicated, ...galleries], `Duplicated "${gallery.name}"`);
  };

  const handleDeleteGallery = async (gallery: GalleryCollection) => {
    const next = galleries.filter((g) => g.id !== gallery.id);
    if (galleryDraft?.id === gallery.id) {
      setGalleryDraft(null);
    }
    await persistGalleries(next, `Deleted gallery "${gallery.name}"`);
  };

  const handleAddSelectedToExistingGallery = async () => {
    if (!bulkTargetGalleryId || selectedVisualIds.length === 0) return;
    const target = galleries.find((g) => g.id === bulkTargetGalleryId);
    if (!target) return;
    const now = new Date().toISOString();
    const mergedIds = Array.from(new Set([...target.mediaIds, ...selectedVisualIds]));
    const next = galleries.map((g) =>
      g.id === target.id ? { ...g, mediaIds: mergedIds, updatedAt: now } : g
    );
    await persistGalleries(
      next,
      `Added ${selectedVisualIds.length} image${selectedVisualIds.length === 1 ? '' : 's'} to "${target.name}"`
    );
    setSelectedIds([]);
    setBulkTargetGalleryId('');
  };

  const tabs: Array<{ id: MediaFilterTab; label: string; count?: number }> = [
    { id: 'all', label: 'All', count: state.media.length },
    { id: 'image', label: 'Image' },
    { id: 'vector', label: 'Vector' },
    { id: 'animated', label: 'Animated' },
    { id: 'lottie', label: 'Lottie', count: state.media.filter((m) => m.kind === 'lottie').length },
    { id: 'audio', label: 'Audio' },
    { id: 'video', label: 'Video' },
    { id: 'gallery', label: 'Gallery', count: galleries.length },
  ];

  const activeLightboxSlides = lightboxSlides ?? imageSlides;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200/80 dark:border-sky-800/70 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
            <Images className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Media Library &amp; Galleries
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Images, vectors, Lottie (.json / .lottie) animations, Plyr audio/video assets, curated galleries, and Core Lightbox
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => startNewGallery(selectedVisualIds)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 dark:hover:bg-blue-950/70 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Gallery</span>
          </button>
          {kindFilter !== 'gallery' && imageSlides.length > 0 && (
            <button
              type="button"
              onClick={() => openLightboxWithSlides(imageSlides, 0)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Open Core Lightbox</span>
            </button>
          )}
          <button
            type="button"
            data-testid="open-bulk-import-btn"
            onClick={() => {
              setBulkModalMode('all');
              setBulkModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/80 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-100/80 dark:hover:bg-violet-950/70 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Bulk Import</span>
          </button>
          <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white whitespace-nowrap shrink-0 cursor-pointer shadow-sm">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Converting…' : 'Upload Media'}</span>
            <input type="file" multiple onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* Drag-and-Drop Multi-File Upload Zone */}
      <div
        data-testid="media-dropzone"
        onDragEnter={(e) => {
          e.preventDefault();
          setIsDraggingFiles(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
          if (!isDraggingFiles) setIsDraggingFiles(true);
        }}
        onDragLeave={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          setIsDraggingFiles(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFiles(false);
          const dropped = Array.from(e.dataTransfer.files || []);
          if (dropped.length > 0) void uploadFiles(dropped);
        }}
        onClick={() => dropzoneInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            dropzoneInputRef.current?.click();
          }
        }}
        className={`group rounded-2xl border-2 border-dashed px-5 py-4 transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-between gap-4 ${
          isDraggingFiles
            ? 'border-sky-500 bg-sky-50/90 dark:bg-sky-950/50 ring-2 ring-sky-400/40'
            : 'border-slate-200 dark:border-slate-800 bg-gradient-to-r from-sky-50/50 via-white to-indigo-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-sky-950/30 hover:border-sky-400/80 dark:hover:border-sky-600/80'
        }`}
      >
        <input
          ref={dropzoneInputRef}
          type="file"
          multiple
          onChange={handleFileUpload}
          className="hidden"
          aria-label="Drop or select media files to upload"
        />
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-950 border border-sky-200/80 dark:border-sky-800/70 flex items-center justify-center shadow-xs shrink-0">
            <AnimatedLottieIcon name="upload" size={34} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {uploading
                ? 'Converting & optimizing media into vault…'
                : isDraggingFiles
                  ? 'Release to convert & import files into Media Library'
                  : 'Drag & drop media files here, or click to browse'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Auto-converts <strong className="text-sky-700 dark:text-sky-300">JPG / PNG → WebP</strong> and <strong className="text-violet-700 dark:text-violet-300">Video → Animated AVIF</strong> · Also supports SVG, GIF, Audio, PDF &amp; Lottie
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setBulkModalMode('pictures');
              setBulkModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-50 dark:hover:bg-sky-950/60 transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Bulk Pictures</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setBulkModalMode('videos');
              setBulkModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-950 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 hover:bg-violet-50 dark:hover:bg-violet-950/60 transition-colors cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" />
            <span>Bulk Videos</span>
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800 group-hover:bg-sky-100 dark:group-hover:bg-sky-900/60 transition-colors">
            <Upload className="w-3.5 h-3.5" />
            <span>Browse Files</span>
          </span>
        </div>
      </div>

      {/* Live Single / Multi-File Conversion Progress Bar */}
      {conversionProgress && (
        <div
          data-testid="media-conversion-progress-card"
          className="rounded-xl border border-sky-200 dark:border-sky-800 bg-gradient-to-r from-sky-50 via-white to-violet-50 dark:from-sky-950/40 dark:via-slate-900 dark:to-violet-950/40 p-4 space-y-2.5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Loader2 className="w-4 h-4 text-sky-600 dark:text-sky-400 animate-spin shrink-0" />
              <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {conversionProgress.filename}
                {conversionProgress.outputFilename !== conversionProgress.filename && (
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {' '}
                    → {conversionProgress.outputFilename}
                  </span>
                )}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold shrink-0 ${
                  conversionProgress.targetFormat === 'webp'
                    ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300'
                    : conversionProgress.targetFormat === 'avif'
                      ? 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {conversionProgress.badgeLabel}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono tabular-nums shrink-0">
              {conversionProgress.totalFiles > 1 && (
                <span className="text-slate-500 dark:text-slate-400">
                  File {conversionProgress.currentIndex}/{conversionProgress.totalFiles}
                </span>
              )}
              <span className="font-bold text-slate-900 dark:text-white">
                {conversionProgress.filePercent}%
              </span>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label={`Converting ${conversionProgress.filename}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={conversionProgress.filePercent}
            className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 via-blue-500 to-violet-500 transition-all duration-150"
              style={{ width: `${conversionProgress.filePercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <span>{conversionProgress.stage}</span>
            {conversionProgress.totalFiles > 1 && (
              <span className="font-mono">Batch total: {conversionProgress.overallPercent}%</span>
            )}
          </div>
        </div>
      )}

      {/* Storage Usage Meter (UIArc segmented breakdown by media type) */}
      {(() => {
        const usage = computeMediaStorageBreakdown(state.media);
        return (
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
            data-testid="media-usage-meter"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Media Storage Usage
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Click any category below to filter your library by media type
                </div>
              </div>
              <div className="text-right tabular-nums">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {formatByteSize(usage.totalBytes)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {' '}
                  / {formatByteSize(usage.quotaBytes)} ({usage.usedQuotaPct.toFixed(1)}% ·{' '}
                  {usage.totalFiles} {usage.totalFiles === 1 ? 'file' : 'files'})
                </span>
              </div>
            </div>

            {/* Segmented Bar */}
            <div
              className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex gap-0.5 p-0.5"
              role="meter"
              aria-label="Media storage usage breakdown"
              aria-valuemin={0}
              aria-valuemax={usage.quotaBytes}
              aria-valuenow={usage.totalBytes}
            >
              {usage.segments.map((seg) =>
                seg.bytes > 0 ? (
                  <button
                    key={seg.id}
                    type="button"
                    title={`${seg.label}: ${formatByteSize(seg.bytes)} (${seg.count} files, ${seg.sharePct.toFixed(1)}%)`}
                    onClick={() => {
                      setKindFilter(seg.filterKind);
                      setCatFilter('all');
                    }}
                    className="h-full rounded-full transition-all hover:opacity-85 cursor-pointer"
                    style={{
                      width: `${Math.max(2, seg.sharePct * (Math.max(usage.usedQuotaPct, 12) / 100))}%`,
                      backgroundColor: seg.color,
                    }}
                  />
                ) : null
              )}
            </div>

            {/* Category Breakdown Legend */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {usage.segments.map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => {
                    setKindFilter(seg.filterKind);
                    setCatFilter('all');
                  }}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-blue-400 dark:hover:border-blue-600 transition-colors text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {seg.label}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {seg.count} {seg.count === 1 ? 'file' : 'files'} · {seg.sharePct.toFixed(0)}%
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-300 shrink-0 tabular-nums">
                    {formatByteSize(seg.bytes)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Feedback Banner */}
      {feedback && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-700 dark:text-emerald-300 hover:opacity-75 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Category Filter Tabs (Image, Vector, Animated, Audio, Video, Gallery) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setKindFilter(tab.id);
                setCatFilter('all');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                kindFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.id === 'gallery' && <Images className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <select
          aria-label={kindFilter === 'gallery' ? 'Filter galleries by category' : 'Filter by media category'}
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          <option value="all">
            {kindFilter === 'gallery' ? 'All Gallery Categories' : 'All Categories'}
          </option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* GALLERY CATEGORY VIEW */}
      {kindFilter === 'gallery' ? (
        <div className="space-y-6">
          {/* Gallery Builder & Visual Image Selector */}
          {galleryDraft && (
            <form
              onSubmit={handleSaveGallery}
              className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900 rounded-xl p-5 space-y-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Images className="w-4 h-4 text-blue-600" />
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {galleryDraft.id ? 'Edit Gallery & Image Selection' : 'Create New Gallery'}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {galleryDraft.mediaIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const slides = resolveGalleryItems(galleryDraft.mediaIds).map((m) => ({
                          url: m.url,
                          title: m.title,
                          kind: m.kind === 'video' ? ('video' as const) : ('image' as const),
                          posterUrl: m.posterUrl,
                          caption: m.caption,
                          alt: m.alt,
                        }));
                        openLightboxWithSlides(slides, 0);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Preview Lightbox</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setGalleryDraft(null)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingGallery}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{savingGallery ? 'Saving...' : 'Save Gallery'}</span>
                  </button>
                </div>
              </div>

              {/* Gallery Metadata Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Gallery Name
                  </label>
                  <input
                    type="text"
                    required
                    value={galleryDraft.name}
                    onChange={(e) => setGalleryDraft({ ...galleryDraft, name: e.target.value })}
                    placeholder="e.g. Autumn Pavilion Portfolio"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={galleryDraft.category}
                    onChange={(e) => setGalleryDraft({ ...galleryDraft, category: e.target.value })}
                    placeholder="Architecture"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Grid Columns
                  </label>
                  <select
                    value={galleryDraft.columns}
                    onChange={(e) =>
                      setGalleryDraft({
                        ...galleryDraft,
                        columns: Number(e.target.value) as 2 | 3 | 4,
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value={2}>2 Columns</option>
                    <option value={3}>3 Columns</option>
                    <option value={4}>4 Columns</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={galleryDraft.description}
                    onChange={(e) =>
                      setGalleryDraft({ ...galleryDraft, description: e.target.value })
                    }
                    placeholder="Short editorial note for this gallery..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={galleryDraft.tagsText}
                    onChange={(e) =>
                      setGalleryDraft({ ...galleryDraft, tagsText: e.target.value })
                    }
                    placeholder="architecture, studio, print"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              {/* Selected Images Sequence Strip */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Selected Images ({galleryDraft.mediaIds.length}) — Display Order
                  </span>
                  {galleryDraft.mediaIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setGalleryDraft({ ...galleryDraft, mediaIds: [] })}
                      className="text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      Clear selection
                    </button>
                  )}
                </div>

                {galleryDraft.mediaIds.length === 0 ? (
                  <div className="p-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 text-center">
                    Click images in the Media Library picker below to add them to this gallery in order.
                  </div>
                ) : (
                  <div className="flex items-center gap-3 overflow-x-auto pb-1">
                    {resolveGalleryItems(galleryDraft.mediaIds).map((item, idx) => (
                      <div
                        key={`${item.id}-${idx}`}
                        draggable
                        onDragStart={(e) => {
                          setDragSlideIdx(idx);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(idx));
                        }}
                        onDragOver={(e) => {
                          if (dragSlideIdx === null) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dropSlideIdx !== idx) setDropSlideIdx(idx);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragSlideIdx !== null && dragSlideIdx !== idx) {
                            reorderDraftImage(dragSlideIdx, idx);
                          }
                          setDragSlideIdx(null);
                          setDropSlideIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragSlideIdx(null);
                          setDropSlideIdx(null);
                        }}
                        className={`vsl-dnd-row w-36 shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 overflow-hidden ${
                          dragSlideIdx === idx ? 'is-dragging' : ''
                        } ${dropSlideIdx === idx && dragSlideIdx !== idx ? 'is-drop-target' : ''}`}
                      >
                        <div className="relative h-20 bg-slate-100 dark:bg-slate-900">
                          {item.kind === 'video' ? (
                            <>
                              {item.posterUrl ? (
                                <img src={item.posterUrl} alt={item.alt} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              ) : (
                                <video src={item.url} muted playsInline preload="metadata" className="w-full h-full object-cover bg-slate-900" />
                              )}
                              <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35 pointer-events-none">
                                <span className="w-7 h-7 rounded-full bg-slate-900/85 text-white flex items-center justify-center">
                                  <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                                </span>
                              </span>
                            </>
                          ) : (
                            <img
                              src={item.url}
                              alt={item.alt}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full ${item.kind === 'vector' ? 'object-contain p-2' : 'object-cover'}`}
                            />
                          )}
                          <span className="vsl-dnd-handle absolute top-1 left-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-900/85 text-white font-mono text-[10px] font-semibold">
                            <GripVertical className="w-2.5 h-2.5" />#{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleDraftImage(item.id)}
                            aria-label={`Remove ${item.title} from gallery`}
                            className="absolute top-1 right-1 p-0.5 rounded bg-slate-900/80 text-white hover:bg-red-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="p-1.5 flex items-center justify-between gap-1">
                          <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate">
                            {item.title}
                          </span>
                          <div className="flex items-center shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveDraftImage(idx, -1)}
                              aria-label="Move left"
                              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === galleryDraft.mediaIds.length - 1}
                              onClick={() => moveDraftImage(idx, 1)}
                              aria-label="Move right"
                              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Visual Media Library Picker Grid */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white mr-1">
                      Choose Photos &amp; Videos from Media Library
                    </span>
                    {(['all', 'image', 'video', 'vector', 'animated'] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setPickerKindFilter(k)}
                        className={`px-2 py-1 text-[11px] font-medium rounded-md capitalize cursor-pointer ${
                          pickerKindFilter === k
                            ? 'bg-slate-900 dark:bg-blue-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {k}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                        placeholder="Search photos & videos..."
                        className="pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 w-44"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const visibleIds = pickerVisualMedia.map((m) => m.id);
                        setGalleryDraft({
                          ...galleryDraft,
                          mediaIds: Array.from(new Set([...galleryDraft.mediaIds, ...visibleIds])),
                        });
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Select All Visible
                    </button>
                  </div>
                </div>

                {pickerVisualMedia.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No matching visual media found. Upload photos, videos, vectors, or animations to add them.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {pickerVisualMedia.map((item) => {
                      const orderIdx = galleryDraft.mediaIds.indexOf(item.id);
                      const isPicked = orderIdx >= 0;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleDraftImage(item.id)}
                          className={`group text-left rounded-lg overflow-hidden border transition-colors cursor-pointer ${
                            isPicked
                              ? 'border-blue-600 ring-2 ring-blue-600/30 bg-blue-50/40 dark:bg-blue-950/30'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="relative h-28 bg-slate-100 dark:bg-slate-900 overflow-hidden">
                            {item.kind === 'video' ? (
                              <>
                                {item.posterUrl ? (
                                  <img src={item.posterUrl} alt={item.alt} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                                ) : (
                                  <video src={item.url} muted playsInline preload="metadata" className="w-full h-full object-cover bg-slate-950" />
                                )}
                                <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35 pointer-events-none">
                                  <span className="w-8 h-8 rounded-full bg-slate-900/85 text-white flex items-center justify-center">
                                    <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                                  </span>
                                </span>
                                <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/85 text-white font-mono text-[9px] uppercase">
                                  Video
                                </span>
                              </>
                            ) : (
                              <img
                                src={item.url}
                                alt={item.alt}
                                referrerPolicy="no-referrer"
                                className={`w-full h-full ${item.kind === 'vector' ? 'object-contain p-3' : 'object-cover'}`}
                              />
                            )}
                            <div
                              className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono font-bold ${
                                isPicked
                                  ? 'bg-blue-600 text-white shadow-sm'
                                  : 'bg-white/90 dark:bg-slate-900/90 text-slate-500 border border-slate-300 dark:border-slate-700 group-hover:border-blue-500'
                              }`}
                            >
                              {isPicked ? orderIdx + 1 : '+'}
                            </div>
                          </div>
                          <div className="p-2">
                            <div className="text-xs font-medium text-slate-900 dark:text-white truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {item.category} · {item.kind}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </form>
          )}

          {/* Saved Galleries Grid */}
          {filteredGalleries.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-10 text-center space-y-3">
              <Images className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                No galleries in this category yet
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Create multiple galleries by selecting images from your Media Library and embed them directly in posts, pages, or the Core Lightbox.
              </p>
              <button
                type="button"
                onClick={() => startNewGallery([])}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Gallery</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredGalleries.map((gallery) => {
                const items = resolveGalleryItems(gallery.mediaIds);
                const previewItems = items.slice(0, 4);
                const slides: LightboxSlide[] = items.map((m) => ({
                  url: m.url,
                  title: m.title,
                  kind: m.kind === 'video' ? 'video' : 'image',
                  posterUrl: m.posterUrl,
                  caption: m.caption,
                  alt: m.alt,
                }));

                return (
                  <div
                    key={gallery.id}
                    className={`bg-white dark:bg-slate-900 border rounded-xl overflow-hidden flex flex-col ${
                      galleryDraft?.id === gallery.id
                        ? 'border-blue-600 ring-1 ring-blue-600'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {/* Visual Collage Preview */}
                    <div
                      className="relative h-48 bg-slate-100 dark:bg-slate-950 overflow-hidden cursor-pointer group"
                      onClick={() => {
                        if (slides.length > 0) openLightboxWithSlides(slides, 0);
                        else startEditGallery(gallery);
                      }}
                    >
                      {previewItems.length === 0 ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400">
                          <Images className="w-8 h-8" />
                          <span className="text-xs">No media selected</span>
                        </div>
                      ) : previewItems.length === 1 ? (
                        previewItems[0].kind === 'video' ? (
                          <div className="relative w-full h-full">
                            {previewItems[0].posterUrl ? (
                              <img src={previewItems[0].posterUrl} alt={previewItems[0].alt} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                            ) : (
                              <video src={previewItems[0].url} muted playsInline preload="metadata" className="w-full h-full object-cover bg-slate-950" />
                            )}
                            <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35">
                              <span className="w-10 h-10 rounded-full bg-slate-900/85 text-white flex items-center justify-center">
                                <Play className="w-4 h-4 fill-white ml-0.5" />
                              </span>
                            </span>
                          </div>
                        ) : (
                          <img
                            src={previewItems[0].url}
                            alt={previewItems[0].alt}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full ${previewItems[0].kind === 'vector' ? 'object-contain p-6' : 'object-cover'}`}
                          />
                        )
                      ) : (
                        <div className="grid grid-cols-2 grid-rows-2 gap-0.5 w-full h-full bg-slate-200 dark:bg-slate-800">
                          {previewItems.map((m, idx) => (
                            <div
                              key={`${m.id}-${idx}`}
                              className={`relative bg-slate-100 dark:bg-slate-950 overflow-hidden ${
                                previewItems.length === 2 ? 'row-span-2' : ''
                              } ${previewItems.length === 3 && idx === 0 ? 'row-span-2' : ''}`}
                            >
                              {m.kind === 'video' ? (
                                <>
                                  {m.posterUrl ? (
                                    <img src={m.posterUrl} alt={m.alt} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                                  ) : (
                                    <video src={m.url} muted playsInline preload="metadata" className="w-full h-full object-cover bg-slate-950" />
                                  )}
                                  <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35">
                                    <span className="w-7 h-7 rounded-full bg-slate-900/85 text-white flex items-center justify-center">
                                      <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                                    </span>
                                  </span>
                                </>
                              ) : (
                                <img
                                  src={m.url}
                                  alt={m.alt}
                                  referrerPolicy="no-referrer"
                                  className={`w-full h-full ${m.kind === 'vector' ? 'object-contain p-3' : 'object-cover'}`}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[11px] font-mono">
                        {items.length} {items.length === 1 ? 'item' : 'items'} · {gallery.columns} cols
                      </div>

                      {slides.length > 0 && (
                        <button
                          type="button"
                          aria-label={`Open ${gallery.name} in Lightbox`}
                          onClick={(e) => {
                            e.stopPropagation();
                            openLightboxWithSlides(slides, 0);
                          }}
                          className="absolute top-2.5 right-2.5 p-1.5 rounded-md bg-slate-900/80 text-white hover:bg-slate-900 cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Gallery Info & Controls */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {gallery.name}
                          </h3>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                            {gallery.category}
                          </span>
                        </div>
                        {gallery.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                            {gallery.description}
                          </p>
                        )}
                        {gallery.tags.length > 0 && (
                          <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate pt-0.5">
                            {gallery.tags.map((t) => `#${t}`).join(' ')}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => startEditGallery(gallery)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Select Images</span>
                        </button>

                        <div className="flex items-center gap-1">
                          {slides.length > 0 && (
                            <button
                              type="button"
                              onClick={() => openLightboxWithSlides(slides, 0)}
                              title="Open Lightbox"
                              className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDuplicateGallery(gallery)}
                            title="Duplicate gallery"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGallery(gallery)}
                            title="Delete gallery"
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Bulk Edit & Selection-to-Gallery Toolbar */}
          {selectedIds.length > 0 && (
            <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-semibold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                  <CheckSquare className="w-4 h-4" />
                  {selectedIds.length} selected
                </span>
                <input
                  type="text"
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  placeholder="Set category..."
                  className="px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  value={bulkTags}
                  onChange={(e) => setBulkTags(e.target.value)}
                  placeholder="Add tags (comma sep)"
                  className="px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  value={bulkAltPrefix}
                  onChange={(e) => setBulkAltPrefix(e.target.value)}
                  placeholder="Alt text prefix..."
                  className="px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={() => applyBulkEdit(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  Apply Bulk Edit
                </button>
                <button
                  type="button"
                  onClick={() => applyBulkEdit(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Selected</span>
                </button>
              </div>

              {/* Direct Image Selection → Gallery Actions */}
              {selectedVisualIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-blue-200/80 dark:border-blue-900/70">
                  <span className="text-[11px] font-medium text-blue-800 dark:text-blue-300">
                    Gallery actions ({selectedVisualIds.length} visual):
                  </span>
                  <button
                    type="button"
                    onClick={() => startNewGallery(selectedVisualIds)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>Create Gallery from Selection</span>
                  </button>
                  {galleries.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label="Choose gallery to add selected images"
                        value={bulkTargetGalleryId}
                        onChange={(e) => setBulkTargetGalleryId(e.target.value)}
                        className="px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="">Add to existing gallery...</option>
                        {galleries.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name} ({g.mediaIds.length})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!bulkTargetGalleryId || savingGallery}
                        onClick={handleAddSelectedToExistingGallery}
                        className="px-3 py-1.5 text-xs font-medium rounded-md border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 disabled:opacity-40 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Media Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
            {filteredMedia.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              const isVisual = isVisualMedia(item);
              const slideIdx = imageSlides.findIndex((s) => s.url === item.url);
              const memberOfCount = isVisual
                ? galleries.filter((g) => g.mediaIds.includes(item.id)).length
                : 0;
              const filterCss = isVisual ? buildImageFilterCss(item.effects) : 'none';
              const clipPathCss = isVisual ? buildGeometricClipPath(item.effects?.geometricMask) : 'none';
              const fxActive = isVisual && hasActiveImageEffects(item.effects);

              return (
                <div
                  key={item.id}
                  className={`bg-white dark:bg-slate-900 border rounded-xl overflow-hidden flex flex-col ${
                    isSelected
                      ? 'border-blue-600 ring-1 ring-blue-600'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="relative h-44 bg-slate-100 dark:bg-slate-950 flex items-center justify-center overflow-hidden">
                    {isVisual ? (
                      <>
                        <img
                          src={item.url}
                          alt={item.alt}
                          referrerPolicy="no-referrer"
                          style={{
                            filter: filterCss === 'none' ? undefined : filterCss,
                            clipPath: clipPathCss === 'none' ? undefined : clipPathCss,
                          }}
                          className={`w-full h-full transition-all ${item.kind === 'vector' ? 'object-contain p-6' : 'object-cover'}`}
                        />
                        {item.effects && item.effects.vignette > 0 && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              clipPath: clipPathCss === 'none' ? undefined : clipPathCss,
                              boxShadow: `inset 0 0 ${Math.round(item.effects.vignette * 1.1)}px rgba(0,0,0,${(item.effects.vignette / 100).toFixed(2)})`,
                            }}
                          />
                        )}
                      </>
                    ) : item.kind === 'lottie' ? (
                      <MediaLottieCardPreview url={item.url} title={item.title} />
                    ) : item.kind === 'audio' || item.kind === 'video' ? (
                      <div className="w-full p-3">
                        <PlyrMediaPlayer
                          src={item.url}
                          mediaType={item.kind}
                          title={item.title}
                          config={state.siteSettings.plyrConfig}
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-slate-400">
                        <FileText className="w-8 h-8" />
                        <span className="text-xs font-mono">{item.filename}</span>
                      </div>
                    )}

                    <label className="absolute top-2.5 left-2.5 bg-white/90 dark:bg-slate-900/90 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 text-[11px] font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(item.id)}
                      />
                      <span>Select</span>
                    </label>

                    {isVisual && (
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Edit image effects for ${item.title}`}
                          onClick={() => setEffectsTarget(item)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                            fxActive
                              ? 'bg-blue-600 text-white hover:bg-blue-700'
                              : 'bg-slate-900/80 text-white hover:bg-slate-900'
                          }`}
                        >
                          <Sliders className="w-3 h-3" />
                          <span>Effects</span>
                        </button>
                        {slideIdx >= 0 && (
                          <button
                            type="button"
                            aria-label={`Inspect ${item.title} in Lightbox`}
                            onClick={() => openLightboxWithSlides(imageSlides, slideIdx)}
                            className="p-1.5 rounded-md bg-slate-900/80 text-white hover:bg-slate-900 cursor-pointer"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                    {item.convertedTo && (
                      <div className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded-md bg-slate-900/85 text-white text-[10px] font-mono font-semibold flex items-center gap-1">
                        <span className={item.convertedTo === 'avif' ? 'text-violet-300' : 'text-sky-300'}>
                          {item.convertedTo.toUpperCase()}
                        </span>
                        {item.originalSizeBytes && item.originalSizeBytes > item.compressedBytes && (
                          <span className="text-emerald-300">
                            −{computeSavingsPercent(item.originalSizeBytes, item.compressedBytes)}%
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.category} · {item.convertedTo ? item.convertedTo.toUpperCase() : item.kind} · {(item.compressedBytes / 1024).toFixed(1)} KB
                        {memberOfCount > 0 && ` · In ${memberOfCount} ${memberOfCount === 1 ? 'gallery' : 'galleries'}`}
                        {fxActive && ` · ${item.effects?.preset !== 'none' ? item.effects?.preset : 'custom fx'}`}
                      </div>
                    </div>
                    {item.tags.length > 0 && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.tags.map((t) => `#${t}`).join(' ')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Featured Plyr Audio/Video Showcase Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-blue-600" />
                <Film className="w-4 h-4 text-slate-400" />
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Built-in Plyr HTML5 Audio &amp; Video Engine
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-500">
                Engine v{state.siteSettings.plyrConfig.version} · Speed / Captions / Keyboard
              </span>
            </div>
            <PlyrMediaPlayer
              src="/api/media/demo-audio"
              mediaType="audio"
              title="Studio Acoustic Field Recording — Built-in HTML5 Plyr Verification"
              config={state.siteSettings.plyrConfig}
            />
          </div>
        </>
      )}

      <CoreLightboxGallery
        slides={activeLightboxSlides}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        config={state.siteSettings.lightboxConfig}
      />

      {effectsTarget && (
        <ImageEffectsModal
          key={effectsTarget.id}
          open={true}
          title={effectsTarget.title}
          imageUrl={effectsTarget.url}
          initialEffects={effectsTarget.effects}
          saving={savingEffects}
          onClose={() => setEffectsTarget(null)}
          onSave={async (fx: ImageEffectsConfig) => {
            setSavingEffects(true);
            try {
              const res = await api.saveMediaEffects(effectsTarget.id, fx);
              onStateChange(res.state);
              showToast(`Saved image effects for "${effectsTarget.title}"`);
              setEffectsTarget(null);
            } finally {
              setSavingEffects(false);
            }
          }}
        />
      )}
      <BulkMediaImporterModal
        open={bulkModalOpen}
        initialMode={bulkModalMode}
        state={state}
        onStateChange={onStateChange}
        onClose={() => setBulkModalOpen(false)}
        onCompleted={({ importedCount, webpCount, avifCount, savedBytes, galleryName }) => {
          const fmtParts: string[] = [];
          if (webpCount > 0) fmtParts.push(`${webpCount} WebP`);
          if (avifCount > 0) fmtParts.push(`${avifCount} AVIF`);
          const fmtText = fmtParts.length > 0 ? ` (${fmtParts.join(', ')})` : '';
          const saveText = savedBytes > 0 ? ` · saved ${formatByteSize(savedBytes)}` : '';
          const galText = galleryName ? ` · created gallery "${galleryName}"` : '';
          showToast(`Bulk imported ${importedCount} items${fmtText}${saveText}${galText}`);
        }}
      />
    </div>
  );
};
