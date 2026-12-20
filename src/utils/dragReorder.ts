/**
 * Pure, immutable drag-and-drop reordering and file-drop validation helpers
 * used across the Entry Block Editor, Menu Builder, Theme Designer, and Media Library.
 */

export function reorderArrayByIndex<T>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (!Array.isArray(items) || items.length < 2) return [...items];
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function reorderSubItemByIndex<
  TParent extends { id: string; children?: TChild[] },
  TChild,
>(
  parents: readonly TParent[],
  parentId: string,
  fromIndex: number,
  toIndex: number
): TParent[] {
  return parents.map((parent) => {
    if (parent.id !== parentId) return parent;
    const children = parent.children || [];
    const reordered = reorderArrayByIndex(children, fromIndex, toIndex);
    return {
      ...parent,
      children: reordered,
    };
  });
}

const SUPPORTED_DROP_EXT_RE =
  /\.(?:png|jpe?g|webp|gif|avif|svg|mp4|webm|ogg|ogv|mov|m4v|mkv|avi|mp3|wav|m4a|flac|aac|pdf|json|lottie)$/i;

export function isSupportedMediaDropFile(fileName: string, mimeType = ''): boolean {
  const mime = String(mimeType || '').toLowerCase();
  if (
    mime.startsWith('image/') ||
    mime.startsWith('video/') ||
    mime.startsWith('audio/') ||
    mime === 'application/pdf' ||
    mime === 'application/json' ||
    mime === 'application/zip' ||
    mime === 'application/octet-stream'
  ) {
    if (mime === 'application/octet-stream' || mime === 'application/zip') {
      return /\.(?:lottie|json)$/i.test(fileName);
    }
    return true;
  }
  return SUPPORTED_DROP_EXT_RE.test(String(fileName || '').trim());
}
