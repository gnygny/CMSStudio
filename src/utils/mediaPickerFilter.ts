import type { MediaItem } from '../types/cms';

export type MediaPickerKind = 'all' | 'image' | 'video' | 'audio' | 'lottie' | 'visual' | 'av';
export type MediaPickerTab = 'all' | 'image' | 'video' | 'audio' | 'lottie';

const VIDEO_EXT_RE = /\.(mp4|webm|ogg|ogv|mov|m4v|mkv|avi)(\?|$)/i;
const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|flac|aac)(\?|$)/i;

export function isLottieMediaItem(item: MediaItem): boolean {
  return (
    item.kind === 'lottie' ||
    /\.(lottie|json)(\?|$)/i.test(item.url || '') ||
    /\.(lottie|json)$/i.test(item.filename || '') ||
    /demo-lottie/i.test(item.url || '')
  );
}

export function isConvertedVideoAvifItem(item: MediaItem): boolean {
  return (
    item.convertedTo === 'avif' &&
    Boolean(item.convertedFrom?.toLowerCase().startsWith('video/'))
  );
}

export function isVideoMediaItem(item: MediaItem): boolean {
  return (
    item.kind === 'video' ||
    isConvertedVideoAvifItem(item) ||
    Boolean(item.mimeType?.toLowerCase().startsWith('video/')) ||
    VIDEO_EXT_RE.test(item.url || '') ||
    VIDEO_EXT_RE.test(item.filename || '')
  );
}

export function isAudioMediaItem(item: MediaItem): boolean {
  return (
    item.kind === 'audio' ||
    Boolean(item.mimeType?.toLowerCase().startsWith('audio/')) ||
    AUDIO_EXT_RE.test(item.url || '') ||
    AUDIO_EXT_RE.test(item.filename || '')
  );
}

export function isImageMediaItem(item: MediaItem): boolean {
  return (
    (item.kind === 'image' || item.kind === 'vector' || item.kind === 'animated') &&
    !isConvertedVideoAvifItem(item)
  );
}

export function matchesMediaAccept(item: MediaItem, accept: MediaPickerKind): boolean {
  if (accept === 'all') return true;
  if (accept === 'image') return item.kind === 'image' || item.kind === 'vector' || item.kind === 'animated';
  if (accept === 'visual') {
    return (
      item.kind === 'image' ||
      item.kind === 'vector' ||
      item.kind === 'animated' ||
      isVideoMediaItem(item)
    );
  }
  if (accept === 'video') return isVideoMediaItem(item);
  if (accept === 'audio') return isAudioMediaItem(item);
  if (accept === 'lottie') return isLottieMediaItem(item);
  if (accept === 'av') return isAudioMediaItem(item) || isVideoMediaItem(item);
  return true;
}

export function filterMediaLibraryItems(
  media: MediaItem[],
  options: {
    accept: MediaPickerKind;
    tab: MediaPickerTab;
    query: string;
  }
): MediaItem[] {
  const q = String(options.query || '').trim().toLowerCase();
  const eligible = media.filter((m) => matchesMediaAccept(m, options.accept));
  return eligible.filter((m) => {
    if (options.tab === 'image' && m.kind !== 'image' && m.kind !== 'vector' && m.kind !== 'animated') {
      return false;
    }
    if (options.tab === 'video' && !isVideoMediaItem(m)) {
      return false;
    }
    if (options.tab === 'audio' && !isAudioMediaItem(m)) {
      return false;
    }
    if (options.tab === 'lottie' && !isLottieMediaItem(m)) {
      return false;
    }
    if (!q) return true;
    return (
      (m.title || '').toLowerCase().includes(q) ||
      (m.filename || '').toLowerCase().includes(q) ||
      (m.alt || '').toLowerCase().includes(q) ||
      (m.category || '').toLowerCase().includes(q) ||
      (m.caption || '').toLowerCase().includes(q) ||
      (m.tags || []).some((t) => String(t).toLowerCase().includes(q))
    );
  });
}

export function togglePickedMediaId(currentIds: string[], id: string): string[] {
  return currentIds.includes(id)
    ? currentIds.filter((existing) => existing !== id)
    : [...currentIds, id];
}
