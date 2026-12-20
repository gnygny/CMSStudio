import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import {
  getSaveProgressState,
  subscribeSaveProgress,
  type SaveProgressState,
} from '../utils/saveProgress';

export const SaveRenderProgressBar: React.FC = () => {
  const [state, setState] = useState<SaveProgressState>(() => getSaveProgressState());

  useEffect(() => subscribeSaveProgress(setState), []);

  if (!state.active) return null;

  const isDone = state.phase === 'done';
  const isError = state.phase === 'error';
  const isRendering = state.phase === 'rendering';

  const barBg = isError
    ? 'bg-rose-500'
    : isDone
      ? 'bg-emerald-500'
      : isRendering
        ? 'bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 vsl-progress-shimmer'
        : 'bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-400 vsl-progress-shimmer';

  return (
    <div
      role="status"
      aria-live="polite"
      data-vsl-save-progress="true"
      data-phase={state.phase}
      className="sticky top-14 z-30 border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md shadow-xs"
    >
      <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          {isError ? (
            <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          ) : isDone ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          ) : (
            <Loader2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 animate-spin shrink-0" />
          )}
          <span className="font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
            {state.label}
          </span>
          {state.detail && (
            <span className="text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
              — {state.detail}
            </span>
          )}
        </div>
        <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
          {Math.round(state.percent)}%
        </span>
      </div>
      <div className="h-1 w-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ease-out ${barBg}`}
          style={{ width: `${Math.max(4, Math.min(100, state.percent))}%` }}
        />
      </div>
    </div>
  );
};
