import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import type { ChartConfiguration, ChartType } from 'chart.js';
import { BarChart3, Globe2, MapPin, Network, Plus, Share2, Trash2 } from 'lucide-react';
import type {
  ChartBlockConfig,
  ChartBlockType,
  ChartDatasetConfig,
  ChordLinkItem,
  ChordNodeItem,
  SankeyLinkItem,
  WorldMapContinentId,
  WorldMapDatum,
  WorldMapDisplayMode,
  WorldMapScope,
  WorldMapStyleId,
} from '../types/cms';
import { hexToRgba } from '../utils/postCardDesign';
import {
  ADVANCED_CHART_PALETTE,
  DEFAULT_CHORD_LINKS,
  DEFAULT_CHORD_NODES,
  DEFAULT_SANKEY_LINKS,
  DEFAULT_WORLDMAP_DATA,
  WORLD_MAP_CONTINENTS,
  WORLD_MAP_DISPLAY_MODES,
  WORLD_MAP_REGIONS,
  WORLD_MAP_STYLE_PRESETS,
  getWorldCountryOptions,
  isAdvancedChartType,
  isUiArcSvgChartType,
  renderChordChartSvg,
  renderSankeyChartSvg,
  renderUiArcChartSvg,
  renderWorldMapChartSvg,
} from '../utils/advancedCharts';

const CHART_TYPE_OPTIONS: Array<{ id: ChartBlockType; label: string; group: 'core' | 'uiarc' | 'geo' }> = [
  { id: 'bar', label: 'Bar', group: 'core' },
  { id: 'line', label: 'Line', group: 'core' },
  { id: 'area', label: 'Area', group: 'core' },
  { id: 'doughnut', label: 'Donut', group: 'core' },
  { id: 'pie', label: 'Pie', group: 'core' },
  { id: 'mixed', label: 'Mixed', group: 'core' },
  { id: 'radar', label: 'Radar', group: 'core' },
  { id: 'polarArea', label: 'Polar', group: 'core' },
  { id: 'scatter', label: 'Scatter', group: 'core' },
  { id: 'bubble', label: 'Bubble', group: 'core' },
  { id: 'streamgraph', label: 'Streamgraph', group: 'uiarc' },
  { id: 'brush', label: 'Brush', group: 'uiarc' },
  { id: 'waffle', label: 'Waffle', group: 'uiarc' },
  { id: 'slope', label: 'Slope', group: 'uiarc' },
  { id: 'sparkline', label: 'Sparkline', group: 'uiarc' },
  { id: 'activity_heatmap', label: 'Activity Heatmap', group: 'uiarc' },
  { id: 'ridgeline', label: 'Ridgeline', group: 'uiarc' },
  { id: 'treemap', label: 'Treemap', group: 'uiarc' },
  { id: 'split_bar', label: 'Split Bar', group: 'uiarc' },
  { id: 'sunburst', label: 'Sunburst', group: 'uiarc' },
  { id: 'funnel', label: 'Funnel', group: 'uiarc' },
  { id: 'sankey', label: 'Sankey', group: 'geo' },
  { id: 'chord', label: 'Chord', group: 'geo' },
  { id: 'worldmap', label: 'World Map', group: 'geo' },
];

const PALETTE = ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#e11d48', '#8b5cf6'];

export function createDefaultChartConfig(type: ChartBlockType = 'bar'): ChartBlockConfig {
  return {
    chartType: type,
    title:
      type === 'sankey'
        ? 'Reader Acquisition & Conversion Flow'
        : type === 'chord'
          ? 'Cross-Regional Content Exchange'
          : type === 'worldmap'
            ? 'Global Readership Distribution'
            : 'Quarterly Publication Metrics',
    subtitle:
      type === 'sankey'
        ? 'Weighted multi-stage Sankey flow diagram'
        : type === 'chord'
          ? 'Proportional circular Chord relationships'
          : type === 'worldmap'
            ? 'Interactive world map visualization'
            : 'Interactive Chart.js data visualization',
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    datasets: [
      {
        id: 'ds-1',
        label: 'Static Page Views (k)',
        color: '#2563eb',
        data: [24, 38, 49, 64],
        points: [
          { x: 10, y: 24, r: 9 },
          { x: 25, y: 38, r: 13 },
          { x: 42, y: 49, r: 16 },
          { x: 60, y: 64, r: 12 },
        ],
        seriesType: 'bar',
      },
      {
        id: 'ds-2',
        label: 'Subscribers (k)',
        color: '#10b981',
        data: [14, 22, 31, 44],
        points: [
          { x: 15, y: 14, r: 7 },
          { x: 30, y: 22, r: 10 },
          { x: 48, y: 31, r: 11 },
          { x: 68, y: 44, r: 14 },
        ],
        seriesType: 'line',
      },
    ],
    legendPosition: 'top',
    showGrid: true,
    smoothTension: 0.35,
    heightPx: type === 'worldmap' ? 380 : 320,
    sankeyLinks: DEFAULT_SANKEY_LINKS.map((l) => ({ ...l })),
    chordNodes: DEFAULT_CHORD_NODES.map((n) => ({ ...n })),
    chordLinks: DEFAULT_CHORD_LINKS.map((l) => ({ ...l })),
    worldMapData: DEFAULT_WORLDMAP_DATA.map((d) => ({ ...d })),
    worldMapMode: 'both',
    worldMapStyle: 'classic-atlas',
    worldMapScaleColors: ['#bfdbfe', '#1d4ed8'],
    worldMapUnit: 'k',
  };
}

interface ChartBlockEditorProps {
  config: ChartBlockConfig;
  onChange: (next: ChartBlockConfig) => void;
}

export const ChartBlockEditor: React.FC<ChartBlockEditorProps> = ({ config, onChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const svgHostRef = useRef<HTMLDivElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);
  const [countrySearch, setCountrySearch] = useState('');

  const isAdvanced = isAdvancedChartType(config.chartType);
  const isUiArcSvg = isUiArcSvgChartType(config.chartType);
  const usesSvgCanvas = isAdvanced || isUiArcSvg;

  const advancedSvgMarkup = useMemo(() => {
    if (config.chartType === 'sankey') return renderSankeyChartSvg(config);
    if (config.chartType === 'chord') return renderChordChartSvg(config);
    if (config.chartType === 'worldmap') return renderWorldMapChartSvg(config);
    if (isUiArcSvg) return renderUiArcChartSvg(config);
    return '';
  }, [config, isUiArcSvg]);

  // Mount pure SVG safely via DOMParser (image/svg+xml) without raw HTML injection
  useEffect(() => {
    const host = svgHostRef.current;
    if (!host || !usesSvgCanvas || !advancedSvgMarkup) return;
    const parser = new DOMParser();
    const doc = parser.parseFromString(advancedSvgMarkup, 'image/svg+xml');
    const svgEl = doc.documentElement;
    if (svgEl && svgEl.nodeName.toLowerCase() === 'svg') {
      host.replaceChildren(document.importNode(svgEl, true));
    }
  }, [usesSvgCanvas, advancedSvgMarkup]);

  useEffect(() => {
    if (usesSvgCanvas) {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    const isCircular =
      config.chartType === 'pie' ||
      config.chartType === 'doughnut' ||
      config.chartType === 'polarArea';
    const isXY = config.chartType === 'scatter' || config.chartType === 'bubble';
    const chartJsType =
      config.chartType === 'area'
        ? 'line'
        : config.chartType === 'mixed'
          ? 'bar'
          : config.chartType;

    const datasets = (config.datasets || []).map((ds, idx) => {
      const color = ds.color || PALETTE[idx % PALETTE.length];
      if (isCircular) {
        return {
          label: ds.label,
          data: ds.data,
          backgroundColor: config.labels.map((_, i) => hexToRgba(PALETTE[i % PALETTE.length], 0.82)),
          borderColor: '#ffffff',
          borderWidth: 2,
        };
      }
      if (isXY) {
        const pts = (ds.points && ds.points.length > 0
          ? ds.points
          : ds.data.map((y, i) => ({ x: (i + 1) * 15, y, r: 10 }))
        ).map((pt) =>
          config.chartType === 'bubble'
            ? { x: pt.x, y: pt.y, r: Math.max(4, pt.r || 9) }
            : { x: pt.x, y: pt.y }
        );
        return {
          label: ds.label,
          data: pts,
          backgroundColor: hexToRgba(color, 0.65),
          borderColor: color,
          borderWidth: 2,
        };
      }
      if (config.chartType === 'mixed') {
        const subType = ds.seriesType || (idx === 0 ? 'bar' : 'line');
        return {
          type: subType,
          label: ds.label,
          data: ds.data,
          backgroundColor: hexToRgba(color, subType === 'bar' ? 0.8 : 0.18),
          borderColor: color,
          borderWidth: 2,
          tension: config.smoothTension,
          fill: false,
        };
      }
      return {
        label: ds.label,
        data: ds.data,
        backgroundColor: hexToRgba(
          color,
          config.chartType === 'area' || config.chartType === 'radar' ? 0.24 : 0.82
        ),
        borderColor: color,
        borderWidth: 2,
        fill: config.chartType === 'area' || config.chartType === 'radar',
        tension: config.smoothTension,
      };
    });

    const hasCartesianAxes = !isCircular && config.chartType !== 'radar';

    const chartConfig: ChartConfiguration<ChartType> = {
      type: chartJsType as ChartType,
      data: {
        labels: config.labels,
        datasets: datasets as ChartConfiguration<ChartType>['data']['datasets'],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: config.legendPosition !== 'none',
            position: config.legendPosition === 'none' ? 'top' : config.legendPosition,
          },
          title: {
            display: Boolean(config.title),
            text: config.title,
            font: { size: 14, weight: 'bold' },
          },
        },
        scales: hasCartesianAxes
          ? {
              x: { grid: { display: config.showGrid } },
              y: { beginAtZero: true, grid: { display: config.showGrid } },
            }
          : undefined,
      },
    };

    chartInstanceRef.current = new Chart(canvas, chartConfig);

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [config, usesSvgCanvas]);

  const handleChartTypeSwitch = (nextType: ChartBlockType) => {
    const patch: Partial<ChartBlockConfig> = { chartType: nextType };
    if (nextType === 'sankey' && (!config.sankeyLinks || config.sankeyLinks.length === 0)) {
      patch.sankeyLinks = DEFAULT_SANKEY_LINKS.map((l) => ({ ...l }));
    }
    if (nextType === 'chord') {
      if (!config.chordNodes || config.chordNodes.length < 2) {
        patch.chordNodes = DEFAULT_CHORD_NODES.map((n) => ({ ...n }));
      }
      if (!config.chordLinks || config.chordLinks.length === 0) {
        patch.chordLinks = DEFAULT_CHORD_LINKS.map((l) => ({ ...l }));
      }
    }
    if (nextType === 'worldmap') {
      if (!config.worldMapData || config.worldMapData.length === 0) {
        patch.worldMapData = DEFAULT_WORLDMAP_DATA.map((d) => ({ ...d }));
      }
      if (!config.worldMapMode) patch.worldMapMode = 'both';
      if (!config.worldMapStyle) patch.worldMapStyle = 'classic-atlas';
      if (!config.worldMapScaleColors) patch.worldMapScaleColors = ['#bfdbfe', '#1d4ed8'];
      if (config.worldMapUnit === undefined) patch.worldMapUnit = 'k';
    }
    onChange({ ...config, ...patch });
  };

  const isXY = config.chartType === 'scatter' || config.chartType === 'bubble';

  const updateDataset = (index: number, patch: Partial<ChartDatasetConfig>) => {
    const next = [...config.datasets];
    next[index] = { ...next[index], ...patch };
    onChange({ ...config, datasets: next });
  };

  const addDataset = () => {
    const idx = config.datasets.length;
    const color = PALETTE[idx % PALETTE.length];
    onChange({
      ...config,
      datasets: [
        ...config.datasets,
        {
          id: `ds-${Date.now()}`,
          label: `Series ${idx + 1}`,
          color,
          data: config.labels.map((_, i) => 15 + i * 10),
          points: config.labels.map((_, i) => ({ x: (i + 1) * 14, y: 15 + i * 12, r: 9 })),
          seriesType: idx % 2 === 0 ? 'bar' : 'line',
        },
      ],
    });
  };

  // Sankey helpers
  const sankeyLinks = config.sankeyLinks?.length ? config.sankeyLinks : DEFAULT_SANKEY_LINKS;
  const updateSankeyLink = (idx: number, patch: Partial<SankeyLinkItem>) => {
    const next = sankeyLinks.map((l, i) => (i === idx ? { ...l, ...patch } : l));
    onChange({ ...config, sankeyLinks: next });
  };

  // Chord helpers
  const chordNodes = config.chordNodes?.length ? config.chordNodes : DEFAULT_CHORD_NODES;
  const chordLinks = config.chordLinks?.length ? config.chordLinks : DEFAULT_CHORD_LINKS;
  const updateChordNode = (idx: number, patch: Partial<ChordNodeItem>) => {
    const next = chordNodes.map((n, i) => (i === idx ? { ...n, ...patch } : n));
    onChange({ ...config, chordNodes: next });
  };
  const updateChordLink = (idx: number, patch: Partial<ChordLinkItem>) => {
    const next = chordLinks.map((l, i) => (i === idx ? { ...l, ...patch } : l));
    onChange({ ...config, chordLinks: next });
  };

  // World Map helpers
  const worldMapData = config.worldMapData?.length ? config.worldMapData : DEFAULT_WORLDMAP_DATA;
  const worldMapMode: WorldMapDisplayMode = config.worldMapMode || 'both';
  const worldMapStyle: WorldMapStyleId = config.worldMapStyle || 'classic-atlas';
  const worldMapScope: WorldMapScope = config.worldMapScope || 'world';
  const worldMapContinent: WorldMapContinentId = config.worldMapContinent || 'Europe';
  const worldMapCountry: string = (config.worldMapCountry || 'FR').toUpperCase();
  const worldMapShowStats = config.worldMapShowStats !== false;
  const scaleColors: [string, string] = config.worldMapScaleColors || ['#bfdbfe', '#1d4ed8'];

  const allCountryOptions = useMemo(() => getWorldCountryOptions(), []);
  const filteredCountryOptions = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return allCountryOptions;
    return allCountryOptions.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.continent.toLowerCase().includes(q)
    );
  }, [allCountryOptions, countrySearch]);

  const updateWorldDatum = (idx: number, patch: Partial<WorldMapDatum>) => {
    const next = worldMapData.map((row, i) => (i === idx ? { ...row, ...patch } : row));
    onChange({ ...config, worldMapData: next });
  };

  const HeaderIcon =
    config.chartType === 'worldmap'
      ? Globe2
      : config.chartType === 'chord'
        ? Share2
        : config.chartType === 'sankey'
          ? Network
          : BarChart3;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <HeaderIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Interactive Chart Builder</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {CHART_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleChartTypeSwitch(opt.id)}
              className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.chartType === opt.id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Preview Canvas (Chart.js) OR Pure SVG Container (UIArc / Sankey / Chord / World Map) */}
      {usesSvgCanvas ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 text-slate-900 dark:text-slate-100">
          {config.title && (
            <div className="text-xs font-semibold text-slate-900 dark:text-white mb-0.5">
              {config.title}
            </div>
          )}
          {config.subtitle && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
              {config.subtitle}
            </div>
          )}
          <div ref={svgHostRef} data-testid={`chart-svg-${config.chartType}`} className="w-full" />
        </div>
      ) : (
        <div
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3"
          style={{ height: `${Math.max(220, Math.min(440, config.heightPx || 300))}px` }}
        >
          <canvas ref={canvasRef} />
        </div>
      )}

      {/* Chart Metadata & Layout Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <input
          value={config.title}
          onChange={(e) => onChange({ ...config, title: e.target.value })}
          placeholder="Chart title"
          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
        />
        <input
          value={config.subtitle || ''}
          onChange={(e) => onChange({ ...config, subtitle: e.target.value })}
          placeholder="Subtitle / source note"
          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
        />
        {!isAdvanced ? (
          <select
            value={config.legendPosition}
            onChange={(e) =>
              onChange({
                ...config,
                legendPosition: e.target.value as ChartBlockConfig['legendPosition'],
              })
            }
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value="top">Legend: Top</option>
            <option value="bottom">Legend: Bottom</option>
            <option value="left">Legend: Left</option>
            <option value="right">Legend: Right</option>
            <option value="none">Legend: Hidden</option>
          </select>
        ) : config.chartType === 'worldmap' ? (
          <select
            value={worldMapMode}
            onChange={(e) =>
              onChange({ ...config, worldMapMode: e.target.value as WorldMapDisplayMode })
            }
            aria-label="World map display mode"
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            {WORLD_MAP_DISPLAY_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        ) : (
          <div className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 flex items-center">
            {config.chartType === 'sankey'
              ? `${sankeyLinks.length} flow links`
              : `${chordNodes.length} nodes · ${chordLinks.length} chords`}
          </div>
        )}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs whitespace-nowrap">
          {!isAdvanced ? (
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300 shrink-0">
              <input
                type="checkbox"
                checked={config.showGrid}
                onChange={(e) => onChange({ ...config, showGrid: e.target.checked })}
              />
              Grid
            </label>
          ) : config.chartType === 'worldmap' ? (
            <input
              value={config.worldMapUnit || ''}
              onChange={(e) => onChange({ ...config, worldMapUnit: e.target.value })}
              placeholder="Unit (k, %)"
              className="w-20 min-w-0 px-1.5 py-0.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          ) : (
            <span className="text-[11px] font-medium text-slate-500 shrink-0">SVG</span>
          )}
          <label className="flex items-center gap-1 text-[11px] text-slate-500 shrink-0">
            <span>H:</span>
            <input
              type="number"
              min={220}
              max={520}
              step={20}
              value={config.heightPx || 340}
              onChange={(e) => onChange({ ...config, heightPx: Number(e.target.value) || 340 })}
              className="w-16 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
            />
          </label>
        </div>
      </div>

      {/* SANKEY DATA EDITOR */}
      {config.chartType === 'sankey' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Sankey Flow Links ({sankeyLinks.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...config,
                  sankeyLinks: [
                    ...sankeyLinks,
                    {
                      id: `sk-${Date.now()}`,
                      source: 'Stage A',
                      target: 'Stage B',
                      value: 20,
                      color:
                        ADVANCED_CHART_PALETTE[sankeyLinks.length % ADVANCED_CHART_PALETTE.length],
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Flow Link
            </button>
          </div>
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {sankeyLinks.map((link, idx) => (
              <div
                key={link.id || idx}
                className="grid grid-cols-12 gap-1.5 items-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50"
              >
                <input
                  value={link.source}
                  onChange={(e) => updateSankeyLink(idx, { source: e.target.value })}
                  placeholder="Source node"
                  className="col-span-4 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
                <input
                  value={link.target}
                  onChange={(e) => updateSankeyLink(idx, { target: e.target.value })}
                  placeholder="Target node"
                  className="col-span-4 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={link.value}
                  onChange={(e) =>
                    updateSankeyLink(idx, { value: Math.max(0.1, Number(e.target.value) || 1) })
                  }
                  placeholder="Value"
                  className="col-span-2 px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
                <input
                  type="color"
                  aria-label={`Sankey link ${idx + 1} color`}
                  value={link.color || ADVANCED_CHART_PALETTE[idx % ADVANCED_CHART_PALETTE.length]}
                  onChange={(e) => updateSankeyLink(idx, { color: e.target.value })}
                  className="col-span-1 w-6 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...config,
                      sankeyLinks: sankeyLinks.filter((_, i) => i !== idx),
                    })
                  }
                  disabled={sankeyLinks.length <= 1}
                  aria-label={`Remove Sankey link ${idx + 1}`}
                  className="col-span-1 justify-self-end p-1 text-slate-400 hover:text-red-500 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CHORD DATA EDITOR */}
      {config.chartType === 'chord' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Ring Nodes ({chordNodes.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...config,
                    chordNodes: [
                      ...chordNodes,
                      {
                        id: `ch-n-${Date.now()}`,
                        label: `Group ${chordNodes.length + 1}`,
                        color:
                          ADVANCED_CHART_PALETTE[chordNodes.length % ADVANCED_CHART_PALETTE.length],
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Node
              </button>
            </div>
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {chordNodes.map((node, idx) => (
                <div
                  key={node.id || idx}
                  className="flex items-center gap-2 p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50"
                >
                  <input
                    type="color"
                    aria-label={`Chord node ${idx + 1} color`}
                    value={node.color || ADVANCED_CHART_PALETTE[idx % ADVANCED_CHART_PALETTE.length]}
                    onChange={(e) => updateChordNode(idx, { color: e.target.value })}
                    className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                  />
                  <input
                    value={node.label}
                    onChange={(e) => updateChordNode(idx, { label: e.target.value })}
                    placeholder="Node name"
                    className="flex-1 min-w-0 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={chordNodes.length <= 2}
                    onClick={() => {
                      const nextNodes = chordNodes.filter((_, i) => i !== idx);
                      const nextLinks = chordLinks
                        .filter((l) => l.source !== idx && l.target !== idx)
                        .map((l) => ({
                          ...l,
                          source: l.source > idx ? l.source - 1 : l.source,
                          target: l.target > idx ? l.target - 1 : l.target,
                        }));
                      onChange({ ...config, chordNodes: nextNodes, chordLinks: nextLinks });
                    }}
                    aria-label={`Remove chord node ${node.label}`}
                    className="p-1 text-slate-400 hover:text-red-500 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Chord Ribbons ({chordLinks.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...config,
                    chordLinks: [
                      ...chordLinks,
                      {
                        id: `ch-l-${Date.now()}`,
                        source: 0,
                        target: Math.min(1, Math.max(0, chordNodes.length - 1)),
                        value: 15,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Ribbon
              </button>
            </div>
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {chordLinks.map((link, idx) => (
                <div
                  key={link.id || idx}
                  className="grid grid-cols-12 gap-1.5 items-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50"
                >
                  <select
                    value={link.source}
                    onChange={(e) => updateChordLink(idx, { source: Number(e.target.value) })}
                    className="col-span-4 px-1.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  >
                    {chordNodes.map((n, ni) => (
                      <option key={ni} value={ni}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={link.target}
                    onChange={(e) => updateChordLink(idx, { target: Number(e.target.value) })}
                    className="col-span-4 px-1.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  >
                    {chordNodes.map((n, ni) => (
                      <option key={ni} value={ni}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={link.value}
                    onChange={(e) =>
                      updateChordLink(idx, { value: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="col-span-3 px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={chordLinks.length <= 1}
                    onClick={() =>
                      onChange({
                        ...config,
                        chordLinks: chordLinks.filter((_, i) => i !== idx),
                      })
                    }
                    aria-label={`Remove chord ribbon ${idx + 1}`}
                    className="col-span-1 justify-self-end p-1 text-slate-400 hover:text-red-500 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* WORLD MAP DATA EDITOR */}
      {config.chartType === 'worldmap' && (
        <div className="space-y-4">
          {/* Geographic Scope Picker: World / Continent / Country */}
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-500" />
                Geographic Scope (World / Continent / Country)
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5">
                {(
                  [
                    { id: 'world', label: 'Full World' },
                    { id: 'continent', label: 'By Continent' },
                    { id: 'country', label: 'By Country' },
                  ] as Array<{ id: WorldMapScope; label: string }>
                ).map((sOpt) => (
                  <button
                    key={sOpt.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...config,
                        worldMapScope: sOpt.id,
                        worldMapContinent: config.worldMapContinent || 'Europe',
                        worldMapCountry: config.worldMapCountry || 'FR',
                      })
                    }
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      worldMapScope === sOpt.id
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sOpt.label}
                  </button>
                ))}
              </div>
            </div>

            {worldMapScope === 'continent' && (
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {WORLD_MAP_CONTINENTS.map((c) => {
                    const active = worldMapContinent === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...config,
                            worldMapScope: 'continent',
                            worldMapContinent: c.id,
                          })
                        }
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    {WORLD_MAP_CONTINENTS.find((c) => c.id === worldMapContinent)?.description}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const cMeta = WORLD_MAP_CONTINENTS.find((c) => c.id === worldMapContinent);
                      if (cMeta) {
                        onChange({
                          ...config,
                          worldMapScope: 'continent',
                          worldMapContinent: cMeta.id,
                          worldMapData: cMeta.sampleData.map((d) => ({ ...d })),
                        });
                      }
                    }}
                    className="px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-medium hover:bg-blue-100 dark:hover:bg-blue-950/70 cursor-pointer"
                  >
                    Load {worldMapContinent} Sample Dataset
                  </button>
                </div>
              </div>
            )}

            {worldMapScope === 'country' && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1 items-center">
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Filter countries (e.g. France, Japan, Brazil)..."
                  aria-label="Filter country list"
                  className="sm:col-span-5 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
                <select
                  value={worldMapCountry}
                  onChange={(e) => {
                    const code = e.target.value;
                    const chosen = allCountryOptions.find((c) => c.code === code);
                    const hasDatum = worldMapData.some((d) => d.code.toUpperCase() === code);
                    onChange({
                      ...config,
                      worldMapScope: 'country',
                      worldMapCountry: code,
                      worldMapData:
                        hasDatum || !chosen
                          ? worldMapData
                          : [
                              {
                                id: `wm-focus-${code.toLowerCase()}`,
                                code,
                                name: chosen.name,
                                value: 82,
                                note: 'Focused territory',
                              },
                              ...worldMapData,
                            ],
                    });
                  }}
                  aria-label="Select country focus"
                  className="sm:col-span-7 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  {filteredCountryOptions.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.code}) — {c.continent}
                    </option>
                  ))}
                  {filteredCountryOptions.length === 0 && (
                    <option value={worldMapCountry}>No matching country</option>
                  )}
                </select>
              </div>
            )}
          </div>

          {/* Statistical Map Visualization Picker (6 modes) */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Statistical Map Visualization ({WORLD_MAP_DISPLAY_MODES.length} modes)
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={worldMapShowStats}
                  onChange={(e) => onChange({ ...config, worldMapShowStats: e.target.checked })}
                  className="accent-blue-600"
                />
                <span>Show Statistical Summary Strip</span>
              </label>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
              {WORLD_MAP_DISPLAY_MODES.map((m) => {
                const active = worldMapMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ ...config, worldMapMode: m.id })}
                    className={`text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 ring-1 ring-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-950'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {m.label}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                      {m.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* World Map Card Designs Picker */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                World Map Card Design ({WORLD_MAP_STYLE_PRESETS.length} styles)
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Projection &amp; cartographic frame
              </span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {WORLD_MAP_STYLE_PRESETS.map((preset) => {
                const active = worldMapStyle === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...config,
                        worldMapStyle: preset.id,
                        worldMapScaleColors: [...preset.defaultScaleColors] as [string, string],
                      })
                    }
                    className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 ring-1 ring-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {preset.name}
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {preset.swatches.map((col, sIdx) => (
                          <span
                            key={sIdx}
                            className="w-2.5 h-2.5 rounded-xs border border-slate-300/70"
                            style={{ backgroundColor: col }}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                      {preset.tagline}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Color Scale
              </span>
              <label className="inline-flex items-center gap-1">
                <span>Low</span>
                <input
                  type="color"
                  aria-label="World map low scale color"
                  value={scaleColors[0]}
                  onChange={(e) =>
                    onChange({ ...config, worldMapScaleColors: [e.target.value, scaleColors[1]] })
                  }
                  className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
              <label className="inline-flex items-center gap-1">
                <span>High</span>
                <input
                  type="color"
                  aria-label="World map high scale color"
                  value={scaleColors[1]}
                  onChange={(e) =>
                    onChange({ ...config, worldMapScaleColors: [scaleColors[0], e.target.value] })
                  }
                  className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                const used = new Set(worldMapData.map((d) => d.code.toUpperCase()));
                const nextRegion =
                  WORLD_MAP_REGIONS.find((r) => !used.has(r.code)) || WORLD_MAP_REGIONS[0];
                onChange({
                  ...config,
                  worldMapData: [
                    ...worldMapData,
                    {
                      id: `wm-${Date.now()}`,
                      code: nextRegion.code,
                      name: nextRegion.name,
                      value: 50,
                      note: '',
                    },
                  ],
                });
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Country / Region
            </button>
          </div>

          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {worldMapData.map((row, idx) => (
              <div
                key={row.id || `${row.code}-${idx}`}
                className="grid grid-cols-12 gap-1.5 items-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50"
              >
                <select
                  value={row.code}
                  onChange={(e) => {
                    const reg = WORLD_MAP_REGIONS.find((r) => r.code === e.target.value);
                    updateWorldDatum(idx, {
                      code: e.target.value,
                      name: reg ? reg.name : e.target.value,
                    });
                  }}
                  aria-label={`World map region ${idx + 1}`}
                  className="col-span-4 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  {WORLD_MAP_REGIONS.map((reg) => (
                    <option key={reg.code} value={reg.code}>
                      {reg.name} ({reg.code})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="any"
                  value={row.value}
                  onChange={(e) =>
                    updateWorldDatum(idx, { value: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder="Value"
                  className="col-span-2 px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
                <input
                  value={row.note || ''}
                  onChange={(e) => updateWorldDatum(idx, { note: e.target.value })}
                  placeholder="Tooltip note (optional)"
                  className="col-span-5 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  disabled={worldMapData.length <= 1}
                  onClick={() =>
                    onChange({
                      ...config,
                      worldMapData: worldMapData.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label={`Remove ${row.name}`}
                  className="col-span-1 justify-self-end p-1 text-slate-400 hover:text-red-500 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STANDARD CHART.JS LABELS & DATASETS EDITOR */}
      {!isAdvanced && (
        <>
          {!isXY && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                X-Axis / Slice Labels (comma-separated)
              </label>
              <input
                value={config.labels.join(', ')}
                onChange={(e) =>
                  onChange({
                    ...config,
                    labels: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Q1, Q2, Q3, Q4"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Datasets ({config.datasets.length})
              </span>
              <button
                type="button"
                onClick={addDataset}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Dataset
              </button>
            </div>

            {config.datasets.map((ds, idx) => (
              <div
                key={ds.id}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="color"
                    value={ds.color}
                    onChange={(e) => updateDataset(idx, { color: e.target.value })}
                    className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                  />
                  <input
                    value={ds.label}
                    onChange={(e) => updateDataset(idx, { label: e.target.value })}
                    placeholder="Series label"
                    className="flex-1 min-w-[120px] px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                  {config.chartType === 'mixed' && (
                    <select
                      value={ds.seriesType || (idx === 0 ? 'bar' : 'line')}
                      onChange={(e) =>
                        updateDataset(idx, { seriesType: e.target.value as 'bar' | 'line' })
                      }
                      className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      <option value="bar">Bar Series</option>
                      <option value="line">Line Series</option>
                    </select>
                  )}
                  {config.datasets.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...config,
                          datasets: config.datasets.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                      aria-label="Remove dataset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {isXY ? (
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1">
                      {config.chartType === 'bubble'
                        ? 'Points as x:y:r (comma-separated, e.g. 10:24:9, 25:38:14)'
                        : 'Points as x:y (comma-separated, e.g. 10:24, 25:38, 42:49)'}
                    </label>
                    <input
                      value={(ds.points || [])
                        .map((p) =>
                          config.chartType === 'bubble'
                            ? `${p.x}:${p.y}:${p.r ?? 10}`
                            : `${p.x}:${p.y}`
                        )
                        .join(', ')}
                      onChange={(e) => {
                        const parsed = e.target.value
                          .split(',')
                          .map((chunk) => chunk.trim())
                          .filter(Boolean)
                          .map((chunk) => {
                            const [x, y, r] = chunk.split(':').map((n) => Number(n.trim()));
                            return {
                              x: Number.isFinite(x) ? x : 0,
                              y: Number.isFinite(y) ? y : 0,
                              r: Number.isFinite(r) ? r : 10,
                            };
                          });
                        updateDataset(idx, { points: parsed });
                      }}
                      className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1">
                      Values (comma-separated numbers matching labels)
                    </label>
                    <input
                      value={(ds.data || []).join(', ')}
                      onChange={(e) => {
                        const nums = e.target.value
                          .split(',')
                          .map((n) => Number(n.trim()))
                          .map((n) => (Number.isFinite(n) ? n : 0));
                        updateDataset(idx, { data: nums });
                      }}
                      className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
