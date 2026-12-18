export interface TimelineKeyframeLike {
  timeMs: number;
}

/**
 * Converts a pointer horizontal position relative to a timeline track lane
 * into a clamped, optionally snapped millisecond timestamp.
 */
export function computeTimelineMsFromPointer(
  clientX: number,
  trackLeft: number,
  trackWidth: number,
  durationMs: number,
  snapStepMs = 10
): number {
  const safeDuration = Math.max(1, Math.round(durationMs));
  const safeWidth = Math.max(1, trackWidth);
  const ratio = Math.max(0, Math.min(1, (clientX - trackLeft) / safeWidth));
  const raw = ratio * safeDuration;
  const step = Math.max(1, Math.round(snapStepMs));
  const snapped = Math.round(raw / step) * step;
  return Math.max(0, Math.min(safeDuration, snapped));
}

/**
 * Returns a new keyframes array with the keyframe at `kfIdx` moved to `nextTimeMs`
 * (clamped within [0, durationMs]). Does not re-order during an active drag so the
 * dragged handle index remains stable until release.
 */
export function updateKeyframeTimeInLayer<T extends TimelineKeyframeLike>(
  keyframes: T[],
  kfIdx: number,
  nextTimeMs: number,
  durationMs: number
): T[] {
  const safeDuration = Math.max(1, Math.round(durationMs));
  const clamped = Math.max(0, Math.min(safeDuration, Math.round(nextTimeMs)));
  return keyframes.map((kf, idx) => (idx === kfIdx ? { ...kf, timeMs: clamped } : kf));
}

/**
 * Returns a chronologically sorted copy of a layer's keyframes (stable by original order).
 */
export function sortLayerKeyframes<T extends TimelineKeyframeLike>(keyframes: T[]): T[] {
  return [...keyframes]
    .map((kf, idx) => ({ kf, idx }))
    .sort((a, b) => a.kf.timeMs - b.kf.timeMs || a.idx - b.idx)
    .map((entry) => entry.kf);
}
