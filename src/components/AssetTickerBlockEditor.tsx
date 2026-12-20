import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Plus,
  Trash2,
  RefreshCw,
  Landmark,
  Coins,
  ShieldCheck,
  Palette,
  Search,
  Layers,
  LineChart,
  Check,
} from 'lucide-react';
import type {
  AssetHistoryPeriod,
  AssetTickerAnimation,
  AssetTickerCategory,
  AssetTickerConfig,
  AssetTickerDesignId,
  AssetTickerItem,
} from '../types/cms';
import {
  ASSET_HISTORY_PERIODS,
  ASSET_INSTRUMENT_CATALOG,
  ASSET_TICKER_DESIGNS,
  ASSET_TICKER_GROUPS,
  MIC_DIRECTORY,
  buildSmoothSvgAreaPath,
  buildSmoothSvgSplinePath,
  computeAthDrawdownPct,
  computeMarketRegime,
  computeOverallMarketSentiment,
  fetchRealAssetHistoryClient,
  formatAssetPriceUsd,
  formatCirculatingSupply,
  formatCompactUsd,
  getAssetCategoryLabel,
  getAssetHistorySeries,
  normalizeAssetTickerConfig,
  renderSparklineSvg,
  resolveDisplayedAssets,
  searchInstrumentCatalog,
} from '../utils/assetTicker';

interface AssetTickerBlockEditorProps {
  value?: AssetTickerConfig;
  onChange: (next: AssetTickerConfig) => void;
}

const CATEGORIES: Array<{ id: AssetTickerCategory; label: string; icon: React.ReactNode }> = [
  { id: 'crypto', label: 'Crypto Assets', icon: <Coins className="w-3.5 h-3.5" /> },
  { id: 'bank-stablecoin', label: 'Bank Stablecoins', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  { id: 'bank-equity', label: 'Bank Equities', icon: <Landmark className="w-3.5 h-3.5" /> },
];

export const AssetTickerBlockEditor: React.FC<AssetTickerBlockEditorProps> = ({ value, onChange }) => {
  const cfg = useMemo(() => normalizeAssetTickerConfig(value), [value]);
  const [activeCatFilter, setActiveCatFilter] = useState<'all' | AssetTickerCategory>('all');
  const [showAssetTable, setShowAssetTable] = useState(false);
  const [showInstrumentFinder, setShowInstrumentFinder] = useState(true);
  const [selectedGroupId, setSelectedGroupId] = useState<string>(ASSET_TICKER_GROUPS[0]?.id || '');
  const [finderQuery, setFinderQuery] = useState('');
  const [finderCategory, setFinderCategory] = useState<'all' | AssetTickerCategory>('all');
  const [selectedCatalogIds, setSelectedCatalogIds] = useState<string[]>([]);
  const [previewPeriod, setPreviewPeriod] = useState<AssetHistoryPeriod>(cfg.defaultPeriod || '1M');
  const [activeChartAssetId, setActiveChartAssetId] = useState<string>(
    cfg.selectedChartAssetId || cfg.assets[0]?.id || ''
  );
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [syncingHistory, setSyncingHistory] = useState(false);
  const [historyStatus, setHistoryStatus] = useState<string | null>(null);
  const fetchedKeysRef = useRef<Set<string>>(new Set());
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  const patch = (next: Partial<AssetTickerConfig>) => {
    onChange(normalizeAssetTickerConfig({ ...cfg, ...next }));
  };

  const toggleCategory = (cat: AssetTickerCategory) => {
    const exists = cfg.showCategories.includes(cat);
    const next = exists ? cfg.showCategories.filter((c) => c !== cat) : [...cfg.showCategories, cat];
    if (next.length > 0) patch({ showCategories: next });
  };

  const visibleAssets = useMemo(() => {
    const resolved = resolveDisplayedAssets(cfg);
    if (cfg.displayMode === 'single') return resolved;
    return resolved.filter((a) => {
      if (activeCatFilter !== 'all' && a.category !== activeCatFilter) return false;
      return true;
    });
  }, [cfg, activeCatFilter]);

  const sentiment = useMemo(() => computeOverallMarketSentiment(visibleAssets), [visibleAssets]);
  const designMeta = ASSET_TICKER_DESIGNS.find((d) => d.id === cfg.design) || ASSET_TICKER_DESIGNS[0];

  const catalogMatches = useMemo(
    () => searchInstrumentCatalog(finderQuery, finderCategory),
    [finderQuery, finderCategory]
  );
  const existingKeys = useMemo(
    () => new Set(cfg.assets.map((a) => `${a.category}:${a.symbol.toUpperCase()}:${(a.mic || '').toUpperCase()}`)),
    [cfg.assets]
  );

  const addCatalogItems = (items: AssetTickerItem[]) => {
    const toAdd: AssetTickerItem[] = [];
    const seen = new Set(existingKeys);
    for (const item of items) {
      const k = `${item.category}:${item.symbol.toUpperCase()}:${(item.mic || '').toUpperCase()}`;
      if (seen.has(k)) continue;
      seen.add(k);
      toAdd.push({
        ...item,
        id: `ast-${item.symbol.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString(36).slice(-3)}`,
        sparkline: item.sparkline ? [...item.sparkline] : undefined,
      });
    }
    if (toAdd.length === 0) return;
    const nextCats = Array.from(new Set([...cfg.showCategories, ...toAdd.map((a) => a.category)]));
    setActiveChartAssetId(toAdd[0].id);
    patch({
      assets: [...cfg.assets, ...toAdd],
      showCategories: nextCats,
      selectedChartAssetId: toAdd[0].id,
      ...(cfg.displayMode === 'single' ? { singleAssetId: toAdd[0].id } : {}),
    });
    setSelectedCatalogIds([]);
  };

  const addGroupPack = (groupId: string, replaceExisting = false) => {
    const pack = ASSET_TICKER_GROUPS.find((g) => g.id === groupId);
    if (!pack) return;
    const items = ASSET_INSTRUMENT_CATALOG.filter((a) => pack.assetIds.includes(a.id));
    if (replaceExisting && items.length > 0) {
      const fresh = items.map((item) => ({
        ...item,
        id: `ast-${item.symbol.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString(36).slice(-3)}`,
        sparkline: item.sparkline ? [...item.sparkline] : undefined,
      }));
      const nextCats = Array.from(new Set(fresh.map((a) => a.category)));
      setActiveChartAssetId(fresh[0].id);
      patch({
        assets: fresh,
        showCategories: nextCats,
        selectedChartAssetId: fresh[0].id,
        singleAssetId: fresh[0].id,
      });
      return;
    }
    addCatalogItems(items);
  };

  const toggleCatalogSelect = (id: string) => {
    setSelectedCatalogIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const addSelectedGroup = () => {
    const items = ASSET_INSTRUMENT_CATALOG.filter((a) => selectedCatalogIds.includes(a.id));
    addCatalogItems(items);
  };

  const simulateLiveTick = () => {
    const nextAssets = cfg.assets.map((a) => {
      const vol = a.category === 'bank-stablecoin' ? 0.0006 : a.category === 'bank-equity' ? 0.008 : 0.018;
      const deltaPct = (Math.random() - 0.48) * vol * 100;
      const decimals = a.priceUsd < 0.01 ? 6 : a.priceUsd < 10 ? 4 : 2;
      const nextPrice = Math.max(1e-6, Number((a.priceUsd * (1 + deltaPct / 100)).toFixed(decimals)));
      const nextChange = Number((a.change24hPct + deltaPct * 0.45).toFixed(2));
      const nextRegime = computeMarketRegime(nextPrice, a.athUsd, nextChange);
      const nextSpark = [...(a.sparkline || [a.priceUsd]).slice(-6), nextPrice];
      return {
        ...a,
        priceUsd: nextPrice,
        change24hPct: nextChange,
        marketRegime: nextRegime,
        sparkline: nextSpark,
      };
    });
    patch({ assets: nextAssets });
  };

  const addCustomAsset = (category: AssetTickerCategory = 'bank-equity', symbolSeed?: string) => {
    const cleanSym = (symbolSeed || (category === 'crypto' ? 'TOKEN' : 'UBSG.SW'))
      .toUpperCase()
      .replace(/[^A-Z0-9.-]/g, '')
      .slice(0, 12) || (category === 'crypto' ? 'TOKEN' : 'BANK');
    const newItem: AssetTickerItem =
      category === 'crypto'
        ? {
            id: `ast-${Date.now().toString(36)}`,
            symbol: cleanSym,
            coingeckoId: cleanSym.toLowerCase(),
            mic: '',
            exchangeLabel: 'Crypto Spot',
            name: `${cleanSym} Token`,
            category: 'crypto',
            issuer: `${cleanSym} Network`,
            priceUsd: 1.0,
            change24hPct: 1.25,
            marketCapUsd: 250000000,
            volume24hUsd: 18000000,
            athUsd: 2.5,
            circulatingSupply: 250000000,
            supplyUnit: cleanSym,
            marketRegime: 'bull',
            sparkline: [0.96, 0.97, 0.98, 0.99, 1.0],
          }
        : {
            id: `ast-${Date.now().toString(36)}`,
            symbol: cleanSym,
            mic: category === 'bank-stablecoin' ? 'XSTB' : 'XSWX',
            exchangeLabel: category === 'bank-stablecoin' ? 'Regulated Reserve' : 'SIX Swiss',
            name: category === 'bank-stablecoin' ? `${cleanSym} Reserve Coin` : `${cleanSym} Bank Equity`,
            category,
            issuer: category === 'bank-stablecoin' ? 'Regulated Trust' : 'Listed Bank Exchange',
            priceUsd: category === 'bank-stablecoin' ? 1.0 : 34.15,
            change24hPct: category === 'bank-stablecoin' ? 0.01 : 1.15,
            marketCapUsd: 111800000000,
            volume24hUsd: 540000000,
            athUsd: category === 'bank-stablecoin' ? 1.02 : 36.9,
            circulatingSupply: 3273000000,
            supplyUnit: category === 'bank-stablecoin' ? cleanSym : 'SHS',
            marketRegime: category === 'bank-stablecoin' ? 'neutral' : 'bull',
            sparkline: category === 'bank-stablecoin' ? [1.0, 1.0, 1.0, 1.0] : [32.8, 33.1, 33.4, 33.8, 34.15],
          };
    const nextCats = Array.from(new Set([...cfg.showCategories, newItem.category]));
    setActiveChartAssetId(newItem.id);
    patch({
      assets: [...cfg.assets, newItem],
      showCategories: nextCats,
      selectedChartAssetId: newItem.id,
    });
    setShowAssetTable(true);
  };

  const updateAsset = (id: string, updates: Partial<AssetTickerItem>) => {
    patch({
      assets: cfg.assets.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    });
  };

  const removeAsset = (id: string) => {
    if (cfg.assets.length <= 1) return;
    const nextAssets = cfg.assets.filter((a) => a.id !== id);
    patch({
      assets: nextAssets,
      selectedChartAssetId: cfg.selectedChartAssetId === id ? nextAssets[0]?.id : cfg.selectedChartAssetId,
    });
  };

  const isDarkPreview = designMeta.theme === 'dark';
  const chartAsset =
    visibleAssets.find((a) => a.id === activeChartAssetId) ||
    visibleAssets.find((a) => a.id === cfg.selectedChartAssetId) ||
    visibleAssets[0] ||
    cfg.assets[0];
  const chartSeries = chartAsset ? getAssetHistorySeries(chartAsset, previewPeriod) : null;

  const syncRealHistoryForAsset = useCallback(
    async (asset: AssetTickerItem, period: AssetHistoryPeriod, force = false) => {
      const cacheKey = `${asset.id}:${asset.symbol}:${period}`;
      if (!force && fetchedKeysRef.current.has(cacheKey)) return;
      fetchedKeysRef.current.add(cacheKey);
      setSyncingHistory(true);
      setHistoryStatus(`Fetching live ${asset.symbol} (${period}) market history...`);
      try {
        const real = await fetchRealAssetHistoryClient(asset, period);
        if (real && real.values.length >= 2) {
          const latestVal = real.values[real.values.length - 1];
          const firstVal = real.values[0];
          const periodDelta = firstVal > 0 ? Number((((latestVal - firstVal) / firstVal) * 100).toFixed(2)) : asset.change24hPct;
          const currentCfg = cfgRef.current;
          const updatedAssets = currentCfg.assets.map((item) => {
            if (item.id !== asset.id) return item;
            return {
              ...item,
              priceUsd: latestVal > 0 ? latestVal : item.priceUsd,
              change24hPct: period === '24H' ? periodDelta : item.change24hPct,
              historicalSeries: {
                ...(item.historicalSeries || {}),
                [period]: real.values,
              },
              historicalMeta: {
                ...(item.historicalMeta || {}),
                [period]: {
                  timestamps: real.timestamps,
                  source: real.source,
                  fetchedAt: real.fetchedAt,
                  isReal: true,
                },
              },
            };
          });
          onChange(normalizeAssetTickerConfig({ ...currentCfg, assets: updatedAssets }));
          setHistoryStatus(`Real market data loaded via ${real.source} (${real.values.length} pts)`);
        } else {
          setHistoryStatus(`Live feed unavailable for ${asset.symbol} (${period}); using stored snapshot.`);
        }
      } finally {
        setSyncingHistory(false);
      }
    },
    [onChange]
  );

  useEffect(() => {
    if (cfg.showHistoricalChart === false || !chartAsset) return;
    const meta = chartAsset.historicalMeta?.[previewPeriod];
    if (meta?.isReal && Array.isArray(chartAsset.historicalSeries?.[previewPeriod]) && chartAsset.historicalSeries![previewPeriod]!.length >= 2) {
      return;
    }
    void syncRealHistoryForAsset(chartAsset, previewPeriod, false);
  }, [cfg.showHistoricalChart, chartAsset?.id, chartAsset?.symbol, previewPeriod, syncRealHistoryForAsset]);

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <Landmark className="w-4 h-4 text-[var(--accent)]" />
          <span className="text-xs font-semibold text-[var(--ink)]">Bank &amp; Crypto Asset Ticker</span>
          <span className="text-[11px] font-mono text-[var(--muted)]">
            20 Designs · Ticker &amp; ISO 10383 MIC · {visibleAssets.length} Selected
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowInstrumentFinder((v) => !v)}
            className="btn-secondary px-2.5 py-1 text-[11px]"
          >
            <Search className="w-3 h-3" /> {showInstrumentFinder ? 'Hide Ticker / MIC Picker' : 'Add by Ticker / MIC'}
          </button>
          <button type="button" onClick={simulateLiveTick} className="btn-secondary px-2.5 py-1 text-[11px]">
            <RefreshCw className="w-3 h-3" /> Pulse Tick
          </button>
          <button
            type="button"
            onClick={() => setShowAssetTable((s) => !s)}
            className="btn-secondary px-2.5 py-1 text-[11px]"
          >
            {showAssetTable ? 'Hide Assets Table' : `Edit Assets (${cfg.assets.length})`}
          </button>
        </div>
      </div>

      {/* Ticker Symbol / ISO 10383 MIC Picker (Add One-by-One or in Groups) */}
      {showInstrumentFinder && (
        <div className="p-3 rounded-xl bg-[var(--canvas)] border border-[var(--border)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[var(--ink)] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[var(--accent)]" />
                Select Assets by Ticker Symbol or Market Identifier Code (MIC)
              </div>
              <div className="text-[11px] text-[var(--muted)]">
                Add instruments one by one, multi-select into a batch, or load an exchange group pack.
              </div>
            </div>
            {selectedCatalogIds.length > 0 && (
              <button
                type="button"
                onClick={addSelectedGroup}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add Selected Group ({selectedCatalogIds.length})
              </button>
            )}
          </div>

          {/* Instrument Class Tabs (Clear Crypto vs Bank Equities separation) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Instruments' },
                { id: 'crypto', label: 'Crypto Tokens' },
                { id: 'bank-equity', label: 'Bank Equities (ISO MIC)' },
                { id: 'bank-stablecoin', label: 'Bank Stablecoins' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFinderCategory(tab.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                  finderCategory === tab.id
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search input + quick Bank MIC chips */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={finderQuery}
                onChange={(e) => setFinderQuery(e.target.value)}
                placeholder={
                  finderCategory === 'crypto'
                    ? 'Search Crypto Token (BTC, ETH, XPR, XRP, SOL, LINK, SUI, HBAR)...'
                    : finderCategory === 'bank-equity'
                      ? 'Search Bank Equity (JPM, BNP.PA, HSBC) or ISO MIC (XNYS, XPAR, XLON, XSWX)...'
                      : 'Search Crypto Token (BTC, XPR, XRP) or Bank Equity / MIC (JPM, XNYS, XPAR, XLON)...'
                }
                className="input-base text-xs pl-8"
              />
            </div>
            {finderQuery && (
              <button
                type="button"
                onClick={() => setFinderQuery('')}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                Clear
              </button>
            )}
          </div>

          {finderCategory !== 'crypto' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mr-1">
                Bank ISO MIC Venues:
              </span>
              {MIC_DIRECTORY.map((entry) => {
                const isSelected = finderQuery.toUpperCase() === entry.mic;
                return (
                  <button
                    key={entry.mic}
                    type="button"
                    title={`${entry.venue} (${entry.region})`}
                    onClick={() => {
                      if (finderCategory === 'all') {
                        setFinderCategory(entry.mic === 'XSTB' ? 'bank-stablecoin' : 'bank-equity');
                      }
                      setFinderQuery(isSelected ? '' : entry.mic);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {entry.mic}
                  </button>
                );
              })}
            </div>
          )}

          {/* Add Asset Group Selector */}
          <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="vsl-at-group-select"
                className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]"
              >
                Add Asset Group
              </label>
              {(() => {
                const activeGroup = ASSET_TICKER_GROUPS.find((g) => g.id === selectedGroupId);
                return activeGroup ? (
                  <span className="text-[10px] text-[var(--muted)] truncate max-w-[360px]">
                    {activeGroup.description}
                  </span>
                ) : null;
              })()}
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <select
                id="vsl-at-group-select"
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="input-base text-xs flex-1"
              >
                {ASSET_TICKER_GROUPS.map((pack) => (
                  <option key={pack.id} value={pack.id}>
                    {pack.label} ({pack.assetIds.length} assets · {pack.mics.join(', ')})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => addGroupPack(selectedGroupId, false)}
                className="btn-primary px-3 py-1.5 text-xs shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add Group
              </button>
              <button
                type="button"
                onClick={() => addGroupPack(selectedGroupId, true)}
                className="btn-secondary px-2.5 py-1.5 text-xs shrink-0"
                title="Replace current asset selection with only this group"
              >
                Use Only Group
              </button>
            </div>
          </div>

          {/* Current Asset Selection Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mr-1">
              Selected Assets ({cfg.assets.length}):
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

          {/* Catalog Search Results (One-by-one + multi-select checkbox) */}
          <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 pr-1">
            {catalogMatches.map((inst) => {
              const key = `${inst.category}:${inst.symbol.toUpperCase()}:${(inst.mic || '').toUpperCase()}`;
              const alreadyAdded = existingKeys.has(key);
              const checked = selectedCatalogIds.includes(inst.id);
              const venueBadge =
                inst.category === 'crypto'
                  ? 'CRYPTO'
                  : inst.mic || (inst.category === 'bank-stablecoin' ? 'XSTB' : 'BANK');
              return (
                <div
                  key={inst.id}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs ${
                    alreadyAdded
                      ? 'border-emerald-500/30 bg-emerald-500/5'
                      : checked
                      ? 'border-[var(--accent)] bg-[var(--accent)]/8'
                      : 'border-[var(--border)] bg-[var(--surface)]'
                  }`}
                >
                  <label className="flex items-center gap-2 min-w-0 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      disabled={alreadyAdded}
                      checked={alreadyAdded || checked}
                      onChange={() => toggleCatalogSelect(inst.id)}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-[11px] text-[var(--ink)]">{inst.symbol}</span>
                        <span
                          className={`font-mono text-[9px] px-1 py-0.25 rounded border ${
                            inst.category === 'crypto'
                              ? 'border-cyan-500/40 text-cyan-600 dark:text-cyan-400 bg-cyan-500/10'
                              : inst.category === 'bank-stablecoin'
                                ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                                : 'border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10'
                          }`}
                        >
                          {venueBadge}
                        </span>
                      </div>
                      <div className="text-[10px] text-[var(--muted)] truncate">{inst.name}</div>
                    </div>
                  </label>
                  {alreadyAdded ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                      <Check className="w-3 h-3" /> Added
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addCatalogItems([inst])}
                      className="px-2 py-0.5 rounded bg-[var(--accent)]/12 text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white text-[10px] font-semibold shrink-0 transition-colors cursor-pointer"
                    >
                      + Add
                    </button>
                  )}
                </div>
              );
            })}
            {catalogMatches.length === 0 && (
              <div className="col-span-full flex flex-wrap items-center justify-center gap-2 py-4 text-xs text-[var(--muted)]">
                <span>No catalog entry for &ldquo;{finderQuery}&rdquo;.</span>
                <button
                  type="button"
                  onClick={() => addCustomAsset('crypto', finderQuery)}
                  className="px-2.5 py-1 rounded bg-cyan-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  + Add Custom Crypto ({finderQuery.toUpperCase()})
                </button>
                <button
                  type="button"
                  onClick={() => addCustomAsset('bank-equity', finderQuery)}
                  className="px-2.5 py-1 rounded bg-slate-700 text-white text-[11px] font-semibold cursor-pointer"
                >
                  + Add Custom Bank Equity
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Design Selector Grid (20 Designs) */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" /> 20 Customizable Market Designs
          </label>
          <span className="text-[11px] text-[var(--muted)]">{designMeta.summary}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {ASSET_TICKER_DESIGNS.map((d, idx) => (
            <button
              key={d.id}
              type="button"
              onClick={() => patch({ design: d.id as AssetTickerDesignId, accentColor: d.accentDefault })}
              className={`px-2.5 py-2 rounded-lg text-left border transition-all ${
                cfg.design === d.id
                  ? 'border-[var(--accent)] bg-[var(--accent)]/10 ring-1 ring-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--canvas)] hover:border-[var(--accent)]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-mono text-[var(--muted)]">{String(idx + 1).padStart(2, '0')}</span>
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: d.accentDefault }}
                />
              </div>
              <div className="text-[11px] font-semibold text-[var(--ink)] truncate mt-0.5">{d.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Display Mode: Single Asset vs Multiple Assets */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">Display Scope:</span>
          <div className="inline-flex rounded-lg border border-[var(--border)] overflow-hidden bg-[var(--surface)] text-xs">
            <button
              type="button"
              onClick={() => {
                const targetId = cfg.singleAssetId || activeChartAssetId || cfg.assets[0]?.id || '';
                setActiveChartAssetId(targetId);
                patch({ displayMode: 'single', singleAssetId: targetId, selectedChartAssetId: targetId });
              }}
              className={`px-3 py-1 font-semibold transition-colors ${
                cfg.displayMode === 'single'
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--ink)] hover:bg-[var(--canvas)]'
              }`}
            >
              Single Asset
            </button>
            <button
              type="button"
              onClick={() => patch({ displayMode: 'multiple' })}
              className={`px-3 py-1 font-semibold transition-colors ${
                cfg.displayMode !== 'single'
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--ink)] hover:bg-[var(--canvas)]'
              }`}
            >
              Multiple Assets ({cfg.assets.length})
            </button>
          </div>
        </div>
        {cfg.displayMode === 'single' ? (
          <div className="flex items-center gap-2 flex-1 min-w-[220px] justify-end">
            <label htmlFor="vsl-at-single-select" className="text-[11px] font-medium text-[var(--muted)] whitespace-nowrap">
              Featured Asset:
            </label>
            <select
              id="vsl-at-single-select"
              value={cfg.singleAssetId || cfg.assets[0]?.id || ''}
              onChange={(e) => {
                setActiveChartAssetId(e.target.value);
                patch({ singleAssetId: e.target.value, selectedChartAssetId: e.target.value });
              }}
              className="input-base text-xs font-mono max-w-[280px]"
            >
              {cfg.assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.symbol} {a.mic ? `(${a.mic})` : ''} — {a.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <span className="text-[11px] text-[var(--muted)]">
            Showing {visibleAssets.length} of {cfg.assets.length} tracked instruments
          </span>
        )}
      </div>

      {/* Main Controls Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Ticker Header Title</label>
          <input
            value={cfg.title}
            onChange={(e) => patch({ title: e.target.value })}
            className="input-base text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Animation Mode</label>
          <select
            value={cfg.animation}
            onChange={(e) => patch({ animation: e.target.value as AssetTickerAnimation })}
            className="input-base text-xs"
          >
            <option value="marquee">Continuous Marquee Tape</option>
            <option value="pulse-ticks">Live Pulse Ticks</option>
            <option value="flip-cards">3D Flip Cards</option>
            <option value="slide-up">Stagger Slide-Up</option>
            <option value="none">Static Grid</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[var(--muted)] mb-1">Accent Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={cfg.accentColor}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="h-9 w-12 rounded border border-[var(--border)] bg-[var(--canvas)] p-0.5 cursor-pointer"
            />
            <input
              value={cfg.accentColor}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="input-base text-xs font-mono"
            />
          </div>
        </div>
      </div>

      {/* Category, Historical Chart & Metric Toggles */}
      <div className="flex flex-wrap items-center gap-3 p-2.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)] text-xs">
        <span className="text-[11px] font-semibold text-[var(--muted)]">Asset Classes:</span>
        {CATEGORIES.map((c) => (
          <label key={c.id} className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink)]">
            <input
              type="checkbox"
              checked={cfg.showCategories.includes(c.id)}
              onChange={() => toggleCategory(c.id)}
            />
            {c.icon}
            <span>{c.label}</span>
          </label>
        ))}
        <span className="h-4 w-px bg-[var(--border)] hidden sm:inline-block" />
        <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
          <input
            type="checkbox"
            checked={cfg.showHistoricalChart !== false}
            onChange={(e) => patch({ showHistoricalChart: e.target.checked })}
          />
          <LineChart className="w-3.5 h-3.5 text-[var(--accent)]" />
          Historical Graph
        </label>
        {cfg.showHistoricalChart !== false && (
          <select
            value={cfg.defaultPeriod || '1M'}
            onChange={(e) => {
              const p = e.target.value as AssetHistoryPeriod;
              setPreviewPeriod(p);
              patch({ defaultPeriod: p });
            }}
            className="px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] text-[11px] font-mono text-[var(--ink)]"
            title="Default historical chart period"
          >
            {ASSET_HISTORY_PERIODS.map((p) => (
              <option key={p} value={p}>
                Default: {p}
              </option>
            ))}
          </select>
        )}
        <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink)]">
          <input type="checkbox" checked={cfg.showMarketCap} onChange={(e) => patch({ showMarketCap: e.target.checked })} />
          Mkt Cap
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink)]">
          <input type="checkbox" checked={cfg.showVolume24h} onChange={(e) => patch({ showVolume24h: e.target.checked })} />
          24h Vol
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink)]">
          <input type="checkbox" checked={cfg.showAth} onChange={(e) => patch({ showAth: e.target.checked })} />
          ATH
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink)]">
          <input
            type="checkbox"
            checked={cfg.showCirculatingSupply}
            onChange={(e) => patch({ showCirculatingSupply: e.target.checked })}
          />
          Supply
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink)]">
          <input
            type="checkbox"
            checked={cfg.showBullBearBadge}
            onChange={(e) => patch({ showBullBearBadge: e.target.checked })}
          />
          Bull/Bear
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink)]">
          <input
            type="checkbox"
            checked={cfg.enableLiveRefresh}
            onChange={(e) => patch({ enableLiveRefresh: e.target.checked })}
          />
          Live Refresh
        </label>
      </div>

      {/* Live Interactive Preview */}
      <div
        className={`rounded-xl border p-4 transition-colors ${
          isDarkPreview
            ? 'bg-slate-950 text-slate-100 border-slate-800'
            : designMeta.theme === 'glass'
            ? 'bg-gradient-to-br from-slate-100/90 to-white/95 dark:from-slate-900/90 dark:to-slate-950/95 text-[var(--ink)] border-[var(--border)] backdrop-blur'
            : 'bg-white text-slate-900 border-slate-200'
        }`}
        style={{
          borderTop: `3px solid ${cfg.accentColor}`,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-current/10">
          <div>
            <div className="text-sm font-bold tracking-tight">{cfg.title}</div>
            <div className="text-[11px] opacity-70 font-mono">
              {designMeta.name} · Total Mkt Cap {formatCompactUsd(sentiment.totalMarketCapUsd)} · 24h Vol{' '}
              {formatCompactUsd(sentiment.totalVolume24hUsd)}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {cfg.showBullBearBadge && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider ${
                  sentiment.regime === 'bull'
                    ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                    : sentiment.regime === 'bear'
                    ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
                    : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                }`}
              >
                {sentiment.regime === 'bull' ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {sentiment.regime === 'bull'
                  ? 'Bull Market'
                  : sentiment.regime === 'bear'
                  ? 'Bear Market'
                  : 'Neutral Regime'}
              </span>
            )}
            {cfg.displayMode !== 'single' && (
              <div className="inline-flex rounded-md border border-current/15 overflow-hidden text-[11px]">
                {(['all', ...cfg.showCategories] as Array<'all' | AssetTickerCategory>).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCatFilter(cat)}
                    className={`px-2 py-1 font-medium transition-colors ${
                      activeCatFilter === cat ? 'text-white' : 'opacity-75 hover:opacity-100'
                    }`}
                    style={activeCatFilter === cat ? { backgroundColor: cfg.accentColor } : undefined}
                  >
                    {cat === 'all' ? 'All' : getAssetCategoryLabel(cat).split(' ')[0]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Interactive Historical Data Graph (24H, 7D, 1M, 3M, YTD, 1Y, MAX) */}
        {cfg.showHistoricalChart !== false && chartAsset && chartSeries && (
          <div
            className={`mb-4 p-3 rounded-lg border ${
              isDarkPreview ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50/90 border-slate-200/80'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={chartAsset.id}
                  onChange={(e) => {
                    setActiveChartAssetId(e.target.value);
                    patch({ selectedChartAssetId: e.target.value });
                  }}
                  className={`px-2 py-1 rounded text-xs font-mono font-bold border ${
                    isDarkPreview
                      ? 'bg-slate-950 border-slate-700 text-slate-100'
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  {visibleAssets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.symbol} ({a.category === 'crypto' ? 'CRYPTO' : a.mic || 'BANK'}) — {a.name}
                    </option>
                  ))}
                </select>
                <span className="font-mono text-sm font-bold tabular-nums">
                  {formatAssetPriceUsd(chartAsset.priceUsd)}
                </span>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    chartSeries.changePct >= 0 ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {chartSeries.changePct >= 0 ? '+' : ''}
                  {chartSeries.changePct.toFixed(2)}% ({previewPeriod})
                </span>
                <span className="text-[10px] font-mono opacity-65">
                  H: {formatAssetPriceUsd(chartSeries.high)} · L: {formatAssetPriceUsd(chartSeries.low)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                    chartSeries.isReal
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {syncingHistory
                    ? 'Syncing real data...'
                    : chartSeries.isReal
                      ? `Live: ${chartSeries.source || 'Market Feed'}`
                      : 'Snapshot'}
                </span>
                <button
                  type="button"
                  disabled={syncingHistory}
                  onClick={() => void syncRealHistoryForAsset(chartAsset, previewPeriod, true)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-current/20 text-[10px] font-medium hover:border-[var(--accent)] disabled:opacity-50 cursor-pointer"
                  title="Fetch latest real actual historical prices from live market feed"
                >
                  <RefreshCw className={`w-2.5 h-2.5 ${syncingHistory ? 'animate-spin' : ''}`} />
                  <span>Sync Real Data</span>
                </button>
              </div>
              <div className="inline-flex flex-wrap rounded-md border border-current/15 overflow-hidden text-[10px] font-mono">
                {ASSET_HISTORY_PERIODS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreviewPeriod(p)}
                    className={`px-2 py-1 font-bold transition-colors ${
                      previewPeriod === p ? 'text-white' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={previewPeriod === p ? { backgroundColor: cfg.accentColor } : undefined}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            {historyStatus && (
              <div className="mb-1.5 text-[10px] font-mono opacity-70">{historyStatus}</div>
            )}
            {(() => {
              const pts = chartSeries.values;
              const W = 640;
              const H = 196;
              const padL = 14;
              const padR = 14;
              const padT = 18;
              const padB = 26;
              const plotW = W - padL - padR;
              const plotH = H - padT - padB;
              const min = Math.min(...pts);
              const max = Math.max(...pts);
              const span = max - min || Math.max(0.0001, max * 0.02);
              const lineStroke =
                chartAsset.category === 'bank-stablecoin'
                  ? cfg.accentColor
                  : chartSeries.changePct >= 0
                  ? '#10b981'
                  : '#f43f5e';
              const coords = pts.map((v, i) => ({
                x: padL + (i / Math.max(1, pts.length - 1)) * plotW,
                y: padT + plotH - ((v - min) / span) * plotH,
                v,
                label: chartSeries.pointLabels[i] || chartSeries.labels[i] || `Pt ${i + 1}`,
              }));
              const smoothLinePath = buildSmoothSvgSplinePath(coords, 0.55, padT, padT + plotH);
              const areaPath = buildSmoothSvgAreaPath(coords, padT + plotH, 0.55, padT, padT + plotH);
              const activePoint = hoveredIdx !== null && coords[hoveredIdx] ? coords[hoveredIdx] : null;
              const deltaFromStartPct =
                activePoint && chartSeries.startPrice > 0
                  ? ((activePoint.v - chartSeries.startPrice) / chartSeries.startPrice) * 100
                  : 0;
              const gradId = `vslAdminHist_${chartAsset.id.replace(/[^a-zA-Z0-9]/g, '')}_${previewPeriod}`;
              const handleMove = (e: React.PointerEvent<SVGSVGElement>) => {
                const rect = e.currentTarget.getBoundingClientRect();
                if (!rect.width) return;
                const relX = ((e.clientX - rect.left) / rect.width) * W;
                const ratio = Math.max(0, Math.min(1, (relX - padL) / plotW));
                const idx = Math.round(ratio * (coords.length - 1));
                setHoveredIdx(idx);
              };
              return (
                <div className="relative select-none">
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="block w-full h-auto max-h-[210px] cursor-crosshair"
                    role="img"
                    aria-label={`${chartAsset.symbol} ${previewPeriod} historical price chart`}
                    onPointerMove={handleMove}
                    onPointerDown={handleMove}
                    onPointerLeave={() => setHoveredIdx(null)}
                  >
                    <defs>
                      <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={lineStroke} stopOpacity="0.28" />
                        <stop offset="100%" stopColor={lineStroke} stopOpacity="0.01" />
                      </linearGradient>
                    </defs>
                    {[0, 0.5, 1].map((ratio) => {
                      const gy = padT + plotH * ratio;
                      return (
                        <line
                          key={ratio}
                          x1={padL}
                          y1={gy}
                          x2={W - padR}
                          y2={gy}
                          stroke={isDarkPreview ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.10)'}
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                      );
                    })}
                    <path d={areaPath} fill={`url(#${gradId})`} />
                    <path
                      d={smoothLinePath}
                      fill="none"
                      stroke={lineStroke}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {activePoint ? (
                      <>
                        <line
                          x1={activePoint.x}
                          y1={padT}
                          x2={activePoint.x}
                          y2={padT + plotH}
                          stroke={lineStroke}
                          strokeOpacity="0.55"
                          strokeDasharray="3 3"
                          strokeWidth="1.2"
                        />
                        <circle cx={activePoint.x} cy={activePoint.y} r="7.5" fill={lineStroke} fillOpacity="0.2" />
                        <circle
                          cx={activePoint.x}
                          cy={activePoint.y}
                          r="4.5"
                          fill={lineStroke}
                          stroke={isDarkPreview ? '#0f172a' : '#ffffff'}
                          strokeWidth="2"
                        />
                      </>
                    ) : (
                      <circle
                        cx={coords[coords.length - 1].x}
                        cy={coords[coords.length - 1].y}
                        r="4"
                        fill={lineStroke}
                        stroke={isDarkPreview ? '#0f172a' : '#ffffff'}
                        strokeWidth="2"
                      />
                    )}
                    {chartSeries.labels.map((lbl, idx) => {
                      if (!lbl) return null;
                      const x = padL + (idx / Math.max(1, pts.length - 1)) * plotW;
                      const anchor = idx === 0 ? 'start' : idx === pts.length - 1 ? 'end' : 'middle';
                      return (
                        <text
                          key={`${lbl}-${idx}`}
                          x={x}
                          y={H - 6}
                          textAnchor={anchor}
                          fill={isDarkPreview ? '#94a3b8' : '#64748b'}
                          fontSize="10"
                          fontFamily="ui-monospace,monospace"
                        >
                          {lbl}
                        </text>
                      );
                    })}
                  </svg>
                  {activePoint && (
                    <div
                      className={`pointer-events-none absolute top-2 z-10 min-w-[164px] rounded-lg border px-2.5 py-2 shadow-lg text-[11px] font-mono transition-transform duration-75 ${
                        isDarkPreview
                          ? 'bg-slate-950/95 border-slate-700 text-slate-100'
                          : 'bg-white/95 border-slate-200 text-slate-900'
                      }`}
                      style={{
                        left: `${Math.min(72, Math.max(2, (activePoint.x / W) * 100 > 62 ? (activePoint.x / W) * 100 - 30 : (activePoint.x / W) * 100 + 2))}%`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] opacity-70 mb-0.5">
                        <span>{activePoint.label}</span>
                        <span>{chartAsset.symbol}</span>
                      </div>
                      <div className="text-sm font-bold tabular-nums leading-tight">
                        {formatAssetPriceUsd(activePoint.v)}
                      </div>
                      <div
                        className={`text-[10px] font-semibold tabular-nums mt-0.5 ${
                          deltaFromStartPct >= 0 ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        {deltaFromStartPct >= 0 ? '▲ +' : '▼ '}
                        {deltaFromStartPct.toFixed(2)}% vs {previewPeriod} open
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        <div className={`grid grid-cols-1 ${visibleAssets.length === 1 ? '' : 'sm:grid-cols-2 lg:grid-cols-3'} gap-2.5`}>
          {visibleAssets.map((asset) => {
            const isUp = asset.change24hPct >= 0;
            const athDiff = computeAthDrawdownPct(asset.priceUsd, asset.athUsd);
            const isChartTarget = chartAsset?.id === asset.id;
            return (
              <div
                key={asset.id}
                onClick={() => {
                  setActiveChartAssetId(asset.id);
                  patch({ selectedChartAssetId: asset.id });
                }}
                className={`p-3 rounded-lg border transition-transform hover:-translate-y-0.5 cursor-pointer ${
                  isDarkPreview
                    ? 'bg-slate-900/90 border-slate-800'
                    : 'bg-slate-50/80 border-slate-200/80'
                }`}
                style={isChartTarget && cfg.showHistoricalChart !== false ? { borderColor: cfg.accentColor } : undefined}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-xs">{asset.symbol}</span>
                      <span className="font-mono text-[9px] opacity-70 px-1 py-0.5 rounded border border-current/15">
                        {asset.category === 'crypto' ? 'CRYPTO' : asset.mic || 'BANK'}
                      </span>
                      <span className="text-[10px] opacity-65 truncate max-w-[100px]">{asset.name}</span>
                    </div>
                    <div className="text-[10px] opacity-55 mt-0.5">
                      {getAssetCategoryLabel(asset.category)}
                      {asset.issuer ? ` · ${asset.issuer}` : ''}
                    </div>
                  </div>
                  {cfg.showBullBearBadge && (
                    <span
                      className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        asset.marketRegime === 'bull'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : asset.marketRegime === 'bear'
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'bg-slate-500/15 text-slate-400'
                      }`}
                    >
                      {asset.marketRegime}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex items-end justify-between gap-2">
                  <div>
                    <div className="text-base font-bold font-mono leading-tight tabular-nums">
                      {formatAssetPriceUsd(asset.priceUsd)}
                    </div>
                    <div
                      className={`text-[11px] font-mono font-semibold tabular-nums ${
                        isUp ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {isUp ? '+' : ''}
                      {asset.change24hPct.toFixed(2)}% (24h)
                    </div>
                  </div>
                  <div
                    dangerouslySetInnerHTML={{
                      __html: renderSparklineSvg(asset.sparkline, isUp ? '#10b981' : '#f43f5e'),
                    }}
                  />
                </div>

                <div className="mt-2.5 pt-2 border-t border-current/10 grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] font-mono">
                  {cfg.showMarketCap && (
                    <div>
                      <span className="opacity-60">Mkt Cap: </span>
                      <strong>{formatCompactUsd(asset.marketCapUsd)}</strong>
                    </div>
                  )}
                  {cfg.showVolume24h && (
                    <div>
                      <span className="opacity-60">24h Vol: </span>
                      <strong>{formatCompactUsd(asset.volume24hUsd)}</strong>
                    </div>
                  )}
                  {cfg.showAth && (
                    <div>
                      <span className="opacity-60">ATH: </span>
                      <strong>{formatAssetPriceUsd(asset.athUsd)}</strong>{' '}
                      <span className="opacity-60">({athDiff}%)</span>
                    </div>
                  )}
                  {cfg.showCirculatingSupply && (
                    <div>
                      <span className="opacity-60">Supply: </span>
                      <strong>{formatCirculatingSupply(asset.circulatingSupply, asset.supplyUnit)}</strong>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collapsible Asset Dataset Editor (includes MIC column) */}
      {showAssetTable && (
        <div className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--ink)]">Tracked Bank &amp; Crypto Assets</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => addCustomAsset('crypto')}
                className="btn-secondary px-2.5 py-1 text-[11px]"
              >
                <Plus className="w-3 h-3" /> Add Crypto Token
              </button>
              <button
                type="button"
                onClick={() => addCustomAsset('bank-equity')}
                className="btn-primary px-2.5 py-1 text-[11px]"
              >
                <Plus className="w-3 h-3" /> Add Bank Equity
              </button>
            </div>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {cfg.assets.map((asset) => (
              <div
                key={asset.id}
                className="grid grid-cols-2 sm:grid-cols-9 gap-1.5 items-center p-2 rounded border border-[var(--border)] bg-[var(--surface)]"
              >
                <input
                  value={asset.symbol}
                  onChange={(e) => updateAsset(asset.id, { symbol: e.target.value.toUpperCase() })}
                  placeholder="Ticker"
                  className="input-base text-xs font-mono"
                />
                {asset.category === 'crypto' ? (
                  <input
                    value={asset.coingeckoId || ''}
                    onChange={(e) => updateAsset(asset.id, { coingeckoId: e.target.value.toLowerCase() })}
                    placeholder="CoinGecko ID (proton)"
                    title="CoinGecko Token ID for live crypto quotes"
                    className="input-base text-xs font-mono"
                  />
                ) : (
                  <input
                    value={asset.mic || ''}
                    onChange={(e) => updateAsset(asset.id, { mic: e.target.value.toUpperCase().slice(0, 8) })}
                    placeholder="ISO MIC (XNYS)"
                    title="ISO 10383 Bank Market Identifier Code"
                    className="input-base text-xs font-mono"
                  />
                )}
                <input
                  value={asset.name}
                  onChange={(e) => updateAsset(asset.id, { name: e.target.value })}
                  placeholder="Name"
                  className="input-base text-xs sm:col-span-2"
                />
                <select
                  value={asset.category}
                  onChange={(e) => updateAsset(asset.id, { category: e.target.value as AssetTickerCategory })}
                  className="input-base text-xs"
                >
                  <option value="crypto">Crypto</option>
                  <option value="bank-stablecoin">Bank Stablecoin</option>
                  <option value="bank-equity">Bank Equity</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  value={asset.priceUsd}
                  onChange={(e) => updateAsset(asset.id, { priceUsd: Number(e.target.value) })}
                  title="Price USD"
                  className="input-base text-xs font-mono"
                />
                <input
                  type="number"
                  step="0.01"
                  value={asset.change24hPct}
                  onChange={(e) => updateAsset(asset.id, { change24hPct: Number(e.target.value) })}
                  title="24h Change %"
                  className="input-base text-xs font-mono"
                />
                <select
                  value={asset.marketRegime}
                  onChange={(e) =>
                    updateAsset(asset.id, { marketRegime: e.target.value as AssetTickerItem['marketRegime'] })
                  }
                  className="input-base text-xs"
                >
                  <option value="bull">Bull</option>
                  <option value="bear">Bear</option>
                  <option value="neutral">Neutral</option>
                </select>
                <button
                  type="button"
                  onClick={() => removeAsset(asset.id)}
                  aria-label={`Remove ${asset.symbol}`}
                  className="p-1.5 rounded text-rose-500 hover:bg-rose-500/10 justify-self-end"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
