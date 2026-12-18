import type { MediaItem } from '../types/cms';

export type MediaUsageBucketId = 'image' | 'video' | 'audio' | 'lottie' | 'vector_animated' | 'document';

export interface MediaUsageSegment {
  id: MediaUsageBucketId;
  label: string;
  filterKind: 'image' | 'video' | 'audio' | 'lottie' | 'vector' | 'all';
  bytes: number;
  count: number;
  sharePct: number;
  quotaPct: number;
  color: string;
}

export interface MediaUsageSummary {
  totalBytes: number;
  quotaBytes: number;
  usedQuotaPct: number;
  totalFiles: number;
  segments: MediaUsageSegment[];
}

export function formatByteSize(bytes: number): string {
  const n = Math.max(0, Number(bytes) || 0);
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * Computes categorized media storage breakdown for the UIArc Usage Meter.
 * Automatically picks a clean storage quota ceiling (e.g. 50 MB, 250 MB, 1 GB) above totalBytes.
 */
export function computeMediaStorageBreakdown(
  media: MediaItem[],
  customQuotaBytes?: number
): MediaUsageSummary {
  const buckets: Record<MediaUsageBucketId, { bytes: number; count: number }> = {
    image: { bytes: 0, count: 0 },
    video: { bytes: 0, count: 0 },
    audio: { bytes: 0, count: 0 },
    lottie: { bytes: 0, count: 0 },
    vector_animated: { bytes: 0, count: 0 },
    document: { bytes: 0, count: 0 },
  };

  for (const item of media || []) {
    const size = Math.max(0, Number(item.sizeBytes) || 0);
    if (item.kind === 'image') {
      buckets.image.bytes += size;
      buckets.image.count += 1;
    } else if (item.kind === 'video') {
      buckets.video.bytes += size;
      buckets.video.count += 1;
    } else if (item.kind === 'audio') {
      buckets.audio.bytes += size;
      buckets.audio.count += 1;
    } else if (item.kind === 'lottie') {
      buckets.lottie.bytes += size;
      buckets.lottie.count += 1;
    } else if (item.kind === 'vector' || item.kind === 'animated') {
      buckets.vector_animated.bytes += size;
      buckets.vector_animated.count += 1;
    } else {
      buckets.document.bytes += size;
      buckets.document.count += 1;
    }
  }

  const totalBytes = Object.values(buckets).reduce((s, b) => s + b.bytes, 0);
  const MB = 1024 * 1024;
  const autoQuota =
    totalBytes <= 25 * MB
      ? 50 * MB
      : totalBytes <= 100 * MB
        ? 250 * MB
        : totalBytes <= 450 * MB
          ? 500 * MB
          : 1024 * MB;
  const quotaBytes = Math.max(totalBytes || 1, customQuotaBytes || autoQuota);

  const defs: Array<{
    id: MediaUsageBucketId;
    label: string;
    filterKind: MediaUsageSegment['filterKind'];
    color: string;
  }> = [
    { id: 'image', label: 'Images', filterKind: 'image', color: '#2563eb' },
    { id: 'video', label: 'Video', filterKind: 'video', color: '#8b5cf6' },
    { id: 'audio', label: 'Audio', filterKind: 'audio', color: '#10b981' },
    { id: 'lottie', label: 'Lottie', filterKind: 'lottie', color: '#06b6d4' },
    { id: 'vector_animated', label: 'Vectors & Animated', filterKind: 'vector', color: '#f59e0b' },
    { id: 'document', label: 'Documents & Other', filterKind: 'all', color: '#64748b' },
  ];

  const segments: MediaUsageSegment[] = defs.map((def) => {
    const b = buckets[def.id];
    return {
      ...def,
      bytes: b.bytes,
      count: b.count,
      sharePct: totalBytes > 0 ? (b.bytes / totalBytes) * 100 : 0,
      quotaPct: quotaBytes > 0 ? (b.bytes / quotaBytes) * 100 : 0,
    };
  });

  return {
    totalBytes,
    quotaBytes,
    usedQuotaPct: Math.min(100, (totalBytes / quotaBytes) * 100),
    totalFiles: (media || []).length,
    segments,
  };
}
