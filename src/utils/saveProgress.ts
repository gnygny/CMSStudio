/**
 * Save & Render live progress store for Verselio Studio.
 * Tracks multi-stage persistence and static CMS rendering with deterministic
 * percentage updates, monotonic stage transitions, and automatic reset.
 */

export type SaveProgressPhase = 'idle' | 'saving' | 'rendering' | 'done' | 'error';

export interface SaveProgressState {
  active: boolean;
  phase: SaveProgressPhase;
  percent: number;
  label: string;
  detail: string;
  startedAt: number;
  completedAt: number | null;
}

type ProgressListener = (state: SaveProgressState) => void;

const listeners = new Set<ProgressListener>();

let currentState: SaveProgressState = {
  active: false,
  phase: 'idle',
  percent: 0,
  label: '',
  detail: '',
  startedAt: 0,
  completedAt: null,
};

let autoHideTimer: ReturnType<typeof setTimeout> | null = null;
let activeOps = 0;

function emit() {
  const snapshot = { ...currentState };
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {
      // Ignore subscriber errors
    }
  });
}

function clearAutoHide() {
  if (autoHideTimer) {
    clearTimeout(autoHideTimer);
    autoHideTimer = null;
  }
}

export function getSaveProgressState(): SaveProgressState {
  return { ...currentState };
}

export function subscribeSaveProgress(listener: ProgressListener): () => void {
  listeners.add(listener);
  listener({ ...currentState });
  return () => {
    listeners.delete(listener);
  };
}

export function beginSaveRender(
  label: string,
  detail = 'Preparing encrypted vault payload…',
  phase: 'saving' | 'rendering' = 'saving'
): void {
  clearAutoHide();
  activeOps += 1;
  currentState = {
    active: true,
    phase,
    percent: Math.max(8, Math.min(20, currentState.active ? currentState.percent : 12)),
    label: label || (phase === 'rendering' ? 'Rendering static CMS' : 'Saving changes'),
    detail,
    startedAt: Date.now(),
    completedAt: null,
  };
  emit();
}

export function advanceSaveRender(
  percent: number,
  detail?: string,
  phase?: 'saving' | 'rendering'
): void {
  if (!currentState.active && activeOps === 0) return;
  const clamped = Math.max(currentState.percent, Math.min(96, Math.round(percent)));
  currentState = {
    ...currentState,
    phase: phase || currentState.phase,
    percent: clamped,
    detail: detail ?? currentState.detail,
  };
  emit();
}

export function completeSaveRender(
  detail = 'Saved & rendered cleanly',
  autoHideMs = 1500
): void {
  activeOps = Math.max(0, activeOps - 1);
  if (activeOps > 0) return;
  clearAutoHide();
  currentState = {
    ...currentState,
    active: true,
    phase: 'done',
    percent: 100,
    detail,
    completedAt: Date.now(),
  };
  emit();

  if (autoHideMs > 0) {
    autoHideTimer = setTimeout(() => {
      if (activeOps === 0 && currentState.phase === 'done') {
        currentState = {
          active: false,
          phase: 'idle',
          percent: 0,
          label: '',
          detail: '',
          startedAt: 0,
          completedAt: null,
        };
        emit();
      }
    }, autoHideMs);
  }
}

export function failSaveRender(detail = 'Operation failed', autoHideMs = 3200): void {
  activeOps = Math.max(0, activeOps - 1);
  clearAutoHide();
  currentState = {
    ...currentState,
    active: true,
    phase: 'error',
    percent: Math.max(currentState.percent, 100),
    detail,
    completedAt: Date.now(),
  };
  emit();

  if (autoHideMs > 0) {
    autoHideTimer = setTimeout(() => {
      if (activeOps === 0 && currentState.phase === 'error') {
        currentState = {
          active: false,
          phase: 'idle',
          percent: 0,
          label: '',
          detail: '',
          startedAt: 0,
          completedAt: null,
        };
        emit();
      }
    }, autoHideMs);
  }
}

export function resetSaveProgress(): void {
  clearAutoHide();
  activeOps = 0;
  currentState = {
    active: false,
    phase: 'idle',
    percent: 0,
    label: '',
    detail: '',
    startedAt: 0,
    completedAt: null,
  };
  emit();
}

/**
 * Wraps an async save or static CMS render call with smooth progressive
 * stage updates so users always see live feedback during save + render.
 */
export async function trackSaveRender<T>(
  label: string,
  task: () => Promise<T>,
  options?: {
    phase?: 'saving' | 'rendering';
    startDetail?: string;
    midDetail?: string;
    stages?: Array<{ atMs: number; percent: number; detail: string; phase?: 'saving' | 'rendering' }>;
    doneDetail?: string;
  }
): Promise<T> {
  const phase = options?.phase || 'saving';
  const defaultStages =
    phase === 'rendering'
      ? [
          { atMs: 120, percent: 28, detail: options?.startDetail || 'Analyzing blocks, menus & media assets…', phase: 'rendering' as const },
          { atMs: 360, percent: 54, detail: options?.midDetail || 'Compiling HTML5 pages, CSS & tree-shaken scripts…', phase: 'rendering' as const },
          { atMs: 720, percent: 78, detail: 'Generating feeds, sitemap & static preview bundle…', phase: 'rendering' as const },
          { atMs: 1200, percent: 91, detail: 'Finalizing atomic output & integrity manifest…', phase: 'rendering' as const },
        ]
      : [
          { atMs: 90, percent: 34, detail: options?.startDetail || 'Sealing ML-KEM-768 + AES-256-GCM vault snapshot…', phase: 'saving' as const },
          { atMs: 260, percent: 66, detail: options?.midDetail || 'Writing encrypted flat-file state & rebuilding static preview…', phase: 'rendering' as const },
          { atMs: 620, percent: 88, detail: 'Synchronizing static HTML5 output…', phase: 'rendering' as const },
        ];

  const stages = options?.stages || defaultStages;
  beginSaveRender(label, options?.startDetail || stages[0]?.detail || 'Working…', phase);

  const timers: Array<ReturnType<typeof setTimeout>> = [];
  for (const st of stages) {
    timers.push(
      setTimeout(() => {
        advanceSaveRender(st.percent, st.detail, st.phase);
      }, st.atMs)
    );
  }

  try {
    const result = await task();
    timers.forEach((t) => clearTimeout(t));
    completeSaveRender(
      options?.doneDetail || (phase === 'rendering' ? 'Static CMS rendered cleanly' : 'Saved & rendered cleanly')
    );
    return result;
  } catch (err) {
    timers.forEach((t) => clearTimeout(t));
    const msg = err instanceof Error ? err.message : 'Save failed';
    failSaveRender(msg);
    throw err;
  }
}
