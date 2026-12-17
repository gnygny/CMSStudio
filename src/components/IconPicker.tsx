import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ICON_CATALOG, ICON_CATEGORIES, getIconEntry } from '../utils/iconLibrary';

interface IconPickerProps {
  value?: string;
  onChange: (iconId: string) => void;
  allowNone?: boolean;
  label?: string;
  compact?: boolean;
}

export const InlineIconSvg: React.FC<{
  iconId?: string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  className?: string;
}> = ({ iconId, size = 16, strokeWidth = 1.9, color, className = '' }) => {
  const entry = getIconEntry(iconId);
  if (!entry) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={color ? { color } : undefined}
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: entry.svgInner }}
    />
  );
};

export const IconPicker: React.FC<IconPickerProps> = ({
  value = 'sparkles',
  onChange,
  allowNone = true,
  label,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'All' | (typeof ICON_CATEGORIES)[number]>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ICON_CATALOG.filter((it) => {
      if (cat !== 'All' && it.category !== cat) return false;
      if (!q) return true;
      return it.label.toLowerCase().includes(q) || it.id.toLowerCase().includes(q);
    });
  }, [query, cat]);

  const current = value && value !== 'none' ? getIconEntry(value) : null;

  return (
    <div className="relative">
      {label && (
        <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
          {label}
        </span>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full inline-flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:border-blue-500 cursor-pointer ${
          compact ? 'px-2 py-1.5 text-[11px]' : 'px-2.5 py-2 text-xs'
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          {current ? (
            <InlineIconSvg iconId={current.id} size={compact ? 14 : 15} className="text-blue-600 dark:text-blue-400 shrink-0" />
          ) : (
            <span className="w-3.5 h-3.5 rounded border border-dashed border-slate-400 shrink-0" />
          )}
          <span className="truncate">{current ? current.label : 'No icon'}</span>
        </span>
        <span className="text-[10px] font-mono text-slate-400 shrink-0">
          {open ? 'Close' : 'Pick'}
        </span>
      </button>

      {open && (
        <div className="z-40 mt-1.5 w-full min-w-[260px] max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-3 space-y-2.5">
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 66 icons..."
                className="w-full pl-7 pr-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close icon picker"
              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {(['All', ...ICON_CATEGORIES] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap cursor-pointer ${
                  cat === c
                    ? 'bg-slate-900 dark:bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-6 gap-1 max-h-44 overflow-y-auto pr-0.5">
            {allowNone && (
              <button
                type="button"
                title="No icon"
                onClick={() => {
                  onChange('none');
                  setOpen(false);
                }}
                className={`h-8 rounded-md border flex items-center justify-center text-[10px] cursor-pointer ${
                  !value || value === 'none'
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:border-slate-300'
                }`}
              >
                None
              </button>
            )}
            {filtered.map((ic) => {
              const active = value === ic.id;
              return (
                <button
                  key={ic.id}
                  type="button"
                  title={ic.label}
                  onClick={() => {
                    onChange(ic.id);
                    setOpen(false);
                  }}
                  className={`h-8 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600'
                  }`}
                >
                  <InlineIconSvg iconId={ic.id} size={15} />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
