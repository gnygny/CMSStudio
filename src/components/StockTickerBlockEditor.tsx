import React, { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Palette,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  StockTickerAssetClass,
  StockTickerAssetItem,
  StockTickerConfig,
  StockTickerThemeId,
} from '../types/cms';
import {
  STOCK_TICKER_CATALOG,
  STOCK_TICKER_THEMES,
  formatStockTickerPrice,
  normalizeStockTickerConfig,
} from '../utils/stockTicker';

interface StockTickerBlockEditorProps {
  value?: StockTickerConfig;
  onChange: (next: StockTickerConfig) => void;
}

export const StockTickerBlockEditor: React.FC<StockTickerBlockEditorProps> = ({ value, onChange }) => {
  const cfg = useMemo(() => normalizeStockTickerConfig(value), [value]);
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState<'all' | StockTickerAssetClass>('all');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customSymbol, setCustomSymbol] = useState('');
  const [customName, setCustomName] = useState('');
  const [customExchange, setCustomExchange] = useState('NASDAQ');
  const [customPrice, setCustomPrice] = useState('148.50');
  const [customChangePct, setCustomChangePct] = useState('1.85');

  const patch = (u: Partial<StockTickerConfig>) => onChange(normalizeStockTickerConfig({ ...cfg, ...u }));
  const activeTheme = STOCK_TICKER_THEMES.find((t) => t.id === cfg.theme) || STOCK_TICKER_THEMES[0];

  const activeSymbols = useMemo(
    () => new Set(cfg.assets.map((a) => a.symbol.toUpperCase())),
    [cfg.assets]
  );

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STOCK_TICKER_CATALOG.filter((item) => {
      if (classFilter !== 'all' && item.assetClass !== classFilter) return false;
      if (!q) return true;
      return `${item.symbol} ${item.name} ${item.exchange} ${item.assetClass}`.toLowerCase().includes(q);
    });
  }, [query, classFilter]);

  const toggleAsset = (item: StockTickerAssetItem) => {
    const exists = cfg.assets.some((a) => a.symbol.toUpperCase() === item.symbol.toUpperCase());
    if (exists) {
      if (cfg.assets.length <= 1) return;
      patch({ assets: cfg.assets.filter((a) => a.symbol.toUpperCase() !== item.symbol.toUpperCase()) });
    } else {
      patch({ assets: [...cfg.assets, { ...item, id: `${item.id}-${Date.now().toString(36).slice(-3)}` }] });
    }
  };

  const addCustomSymbol = () => {
    const sym = customSymbol.trim().toUpperCase().replace(/[^A-Z0-9./=-]/g, '').slice(0, 14);
    if (!sym) return;
    const price = Math.max(0.01, Number(customPrice) || 100);
    const pct = Number.isFinite(Number(customChangePct)) ? Number(customChangePct) : 0;
    const delta = Number(((price * pct) / 100).toFixed(2));
    const item: StockTickerAssetItem = {
      id: `stk-custom-${Date.now().toString(36)}`,
      symbol: sym,
      name: customName.trim() || sym,
      exchange: customExchange.trim().toUpperCase().slice(0, 10) || 'NYSE',
      assetClass: 'equity',
      price,
      change: delta,
      changePct: pct,
      currency: 'USD',
    };
    patch({ assets: [...cfg.assets, item] });
    setCustomSymbol('');
    setCustomName('');
    setShowCustomForm(false);
  };

  const removeAsset = (id: string) => {
    if (cfg.assets.length <= 1) return;
    patch({ assets: cfg.assets.filter((a) => a.id !== id) });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[var(--accent)]" />
          <span className="text-xs font-semibold text-[var(--ink)]">Stock Ticker Marquee</span>
          <span className="text-[11px] font-mono text-[var(--muted)]">
            20 Themes · {cfg.assets.length} Selected Assets
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowCustomForm((v) => !v)}
          className="btn-secondary px-2.5 py-1 text-[11px]"
        >
          <Plus className="w-3 h-3" /> {showCustomForm ? 'Close Custom Ticker' : 'Add Custom Symbol'}
        </button>
      </div>

      {/* 20 Customizable Themes */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" /> 20 Stock Ticker Themes
          </span>
          <span className="text-[11px] text-[var(--muted)]">{activeTheme.summary}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {STOCK_TICKER_THEMES.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => patch({ theme: t.id as StockTickerThemeId, accentColor: t.accentDefault })}
              className={`px-2.5 py-2 rounded-lg text-left border transition-colors ${
                cfg.theme === t.id
                  ? 'border-[var(--accent)] bg-[var(--accent)]/10 ring-1 ring-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--canvas)] hover:border-[var(--accent)]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-mono text-[var(--muted)]">{String(idx + 1).padStart(2, '0')}</span>
                <span className="inline-flex items-center gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-sm border border-black/15"
                    style={{ background: t.previewBg }}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ background: t.accentDefault }}
                  />
                </span>
              </div>
              <div className="text-[11px] font-semibold text-[var(--ink)] truncate mt-0.5">{t.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Customization Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Ribbon Label</label>
          <input
            value={cfg.label || ''}
            onChange={(e) => patch({ label: e.target.value })}
            placeholder="MARKETS LIVE"
            className="input-base text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Direction</label>
          <select
            value={cfg.direction}
            onChange={(e) => patch({ direction: e.target.value as 'left' | 'right' })}
            className="input-base text-xs"
          >
            <option value="left">Left-to-Right Feed</option>
            <option value="right">Reverse Feed</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Speed ({cfg.speedSec}s)</label>
          <input
            type="range"
            min={10}
            max={90}
            value={cfg.speedSec}
            onChange={(e) => patch({ speedSec: Number(e.target.value) })}
            className="w-full accent-[var(--accent)] mt-2"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Size</label>
          <select
            value={cfg.size}
            onChange={(e) => patch({ size: e.target.value as StockTickerConfig['size'] })}
            className="input-base text-xs"
          >
            <option value="compact">Compact</option>
            <option value="normal">Standard</option>
            <option value="large">Broadcast Large</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[var(--muted)] mb-1">Accent Color</label>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={cfg.accentColor}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="h-9 w-10 rounded border border-[var(--border)] bg-[var(--canvas)] p-0.5 cursor-pointer"
            />
            <input
              value={cfg.accentColor}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="input-base text-xs font-mono"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 p-2.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)] text-xs text-[var(--ink)]">
        <div className="inline-flex items-center gap-1.5 pr-2 border-r border-[var(--border)]">
          <span className="text-[11px] text-[var(--muted)]">Display:</span>
          <select
            value={cfg.displayStyle || 'metric-ticker'}
            onChange={(e) =>
              patch({ displayStyle: e.target.value as 'stock-tape' | 'metric-ticker' })
            }
            aria-label="Ticker display style"
            className="px-2 py-1 rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] text-xs"
          >
            <option value="metric-ticker">Metric Ticker (KPI + Sparkline)</option>
            <option value="stock-tape">Classic Stock Tape</option>
          </select>
        </div>
        <div className="inline-flex items-center gap-1.5 pr-2 border-r border-[var(--border)]">
          <span className="text-[11px] text-[var(--muted)]">Separator:</span>
          <select
            value={cfg.separatorStyle || 'divider'}
            onChange={(e) =>
              patch({ separatorStyle: e.target.value as 'divider' | 'dot' | 'pill' | 'none' })
            }
            aria-label="Ticker separator style"
            className="px-2 py-1 rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] text-xs"
          >
            <option value="divider">Hairline Divider</option>
            <option value="pill">Metric Chips</option>
            <option value="dot">Minimal Dot</option>
            <option value="none">No Separator</option>
          </select>
        </div>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showSparkline !== false}
            onChange={(e) => patch({ showSparkline: e.target.checked })}
          />
          Mini Sparkline
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.pauseOnHover}
            onChange={(e) => patch({ pauseOnHover: e.target.checked })}
          />
          Pause on hover
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showExchange}
            onChange={(e) => patch({ showExchange: e.target.checked })}
          />
          Exchange tag
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showAssetName}
            onChange={(e) => patch({ showAssetName: e.target.checked })}
          />
          Company name
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showDeltaValue}
            onChange={(e) => patch({ showDeltaValue: e.target.checked })}
          />
          Price change
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={cfg.showLiveDot}
            onChange={(e) => patch({ showLiveDot: e.target.checked })}
          />
          Live indicator
        </label>
      </div>

      {showCustomForm && (
        <div className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
          <div>
            <label className="block text-[10px] text-[var(--muted)] mb-1">Symbol *</label>
            <input
              value={customSymbol}
              onChange={(e) => setCustomSymbol(e.target.value.toUpperCase())}
              placeholder="OR.PA"
              className="input-base text-xs font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] text-[var(--muted)] mb-1">Name</label>
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="L'Oreal SA"
              className="input-base text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] text-[var(--muted)] mb-1">Price</label>
            <input
              type="number"
              step="0.01"
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
              className="input-base text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] text-[var(--muted)] mb-1">Change %</label>
            <input
              type="number"
              step="0.01"
              value={customChangePct}
              onChange={(e) => setCustomChangePct(e.target.value)}
              className="input-base text-xs font-mono"
            />
          </div>
          <button type="button" onClick={addCustomSymbol} className="btn-primary py-2 text-xs">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      )}

      {/* Selectable Asset Picker */}
      <div className="p-3 rounded-xl bg-[var(--canvas)] border border-[var(--border)] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search selectable stocks, ETFs, indices, commodities, crypto..."
              className="input-base text-xs pl-8"
            />
          </div>
          <div className="inline-flex flex-wrap gap-1 text-[10px]">
            {(['all', 'equity', 'etf', 'index', 'commodity', 'crypto'] as const).map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setClassFilter(cls)}
                className={`px-2 py-1 rounded border capitalize transition-colors ${
                  classFilter === cls
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)]'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-40 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-1.5 pr-1">
          {filteredCatalog.map((item) => {
            const selected = activeSymbols.has(item.symbol.toUpperCase());
            const isUp = item.changePct >= 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleAsset(item)}
                className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="font-mono font-bold text-[11px] text-[var(--ink)]">{item.symbol}</span>
                    <span className={`font-mono text-[10px] font-semibold ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {isUp ? '+' : ''}
                      {item.changePct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--muted)] truncate">{item.name}</div>
                </div>
                {selected && <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Selected Ticker Strip Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border)]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mr-1">
            Active Tape:
          </span>
          {cfg.assets.map((asset) => (
            <span
              key={asset.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] text-[11px] font-mono text-[var(--ink)]"
            >
              {asset.symbol}
              {cfg.assets.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeAsset(asset.id)}
                  aria-label={`Remove ${asset.symbol}`}
                  className="text-[var(--muted)] hover:text-rose-500"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Live Preview Ribbon */}
      <div
        className="rounded-xl border overflow-hidden"
        style={{
          background: activeTheme.previewBg,
          color: activeTheme.previewInk,
          borderColor: activeTheme.surface === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)',
          borderTop: `2px solid ${cfg.accentColor}`,
        }}
      >
        <div className="flex items-center overflow-hidden">
          {cfg.label && (
            <div
              className="shrink-0 flex items-center gap-1.5 px-3 py-2.5 text-[10px] font-mono font-bold uppercase tracking-wider border-r border-current/15"
              style={{ color: cfg.accentColor }}
            >
              {cfg.showLiveDot && (
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: cfg.accentColor }}
                />
              )}
              <span>{cfg.label}</span>
            </div>
          )}
          <div className="flex items-center gap-4 px-4 py-2.5 overflow-x-auto no-scrollbar">
            {cfg.assets.map((a, idx) => {
              const isUp = a.changePct >= 0;
              const isMetric = cfg.displayStyle !== 'stock-tape';
              const isCardSep = cfg.separatorStyle === 'pill';
              const isDividerSep = !cfg.separatorStyle || cfg.separatorStyle === 'divider';
              const deltaColor =
                activeTheme.surface === 'light'
                  ? isUp
                    ? '#059669'
                    : '#e11d48'
                  : isUp
                    ? '#34d399'
                    : '#fb7185';
              const sparkPts = Array.from({ length: 7 }, (_, i) => {
                const seed = a.symbol.charCodeAt(0) + i * 17;
                const y = Math.max(2, Math.min(16, (isUp ? 14 - i * 1.6 : 4 + i * 1.6) + Math.sin(seed) * 2.5));
                return `${(i * 6.5).toFixed(1)},${y.toFixed(1)}`;
              }).join(' ');
              return (
                <div
                  key={a.id}
                  className={`inline-flex items-center gap-2 shrink-0 font-mono text-xs tabular-nums ${
                    isCardSep
                      ? 'px-2.5 py-1 rounded-lg border border-current/15 bg-current/[0.04]'
                      : isDividerSep && idx > 0
                        ? 'pl-4 border-l border-current/15'
                        : ''
                  }`}
                >
                  {isMetric ? (
                    <div className="flex items-center gap-2.5">
                      <div className="flex flex-col leading-tight">
                        <span className="flex items-center gap-1">
                          <span className="font-extrabold tracking-tight">{a.symbol}</span>
                          {cfg.showExchange && (
                            <span className="text-[9px] opacity-60 uppercase">{a.exchange}</span>
                          )}
                        </span>
                        {cfg.showAssetName && (
                          <span className="font-sans text-[10px] opacity-70">{a.name}</span>
                        )}
                      </div>
                      {cfg.showSparkline !== false && (
                        <svg width="40" height="18" viewBox="0 0 40 18" fill="none" aria-hidden="true">
                          <polyline
                            points={sparkPts}
                            fill="none"
                            stroke={deltaColor}
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                      <span className="font-bold">{formatStockTickerPrice(a.price, a.currency)}</span>
                      <span
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold"
                        style={{
                          color: deltaColor,
                          backgroundColor: isUp ? 'rgba(16,185,129,0.14)' : 'rgba(244,63,94,0.14)',
                        }}
                      >
                        {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {isUp ? '+' : ''}
                        {a.changePct.toFixed(2)}%
                      </span>
                    </div>
                  ) : (
                    <>
                      <span className="font-extrabold tracking-tight">{a.symbol}</span>
                      {cfg.showExchange && (
                        <span className="text-[10px] opacity-60">{a.exchange}</span>
                      )}
                      {cfg.showAssetName && (
                        <span className="font-sans text-[11px] opacity-75">{a.name}</span>
                      )}
                      <span className="font-bold">{formatStockTickerPrice(a.price, a.currency)}</span>
                      <span
                        className="inline-flex items-center gap-0.5 text-[11px] font-bold"
                        style={{ color: deltaColor }}
                      >
                        {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {cfg.showDeltaValue ? `${isUp ? '+' : ''}${a.change.toFixed(2)} ` : ''}
                        ({isUp ? '+' : ''}
                        {a.changePct.toFixed(2)}%)
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
