import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import type { ChartConfiguration, ChartType } from 'chart.js';
import { BarChart3, Plus, Trash2 } from 'lucide-react';
import type { ChartBlockConfig, ChartBlockType, ChartDatasetConfig } from '../types/cms';
import { hexToRgba } from '../utils/postCardDesign';

const CHART_TYPE_OPTIONS: Array<{ id: ChartBlockType; label: string }> = [
  { id: 'area', label: 'Area' },
  { id: 'bar', label: 'Bar' },
  { id: 'bubble', label: 'Bubble' },
  { id: 'doughnut', label: 'Doughnut' },
  { id: 'pie', label: 'Pie' },
  { id: 'line', label: 'Line' },
  { id: 'mixed', label: 'Mixed (Bar + Line)' },
  { id: 'polarArea', label: 'Polar Area' },
  { id: 'radar', label: 'Radar' },
  { id: 'scatter', label: 'Scatter' },
];

const PALETTE = ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#e11d48', '#8b5cf6'];

export function createDefaultChartConfig(type: ChartBlockType = 'bar'): ChartBlockConfig {
  return {
    chartType: type,
    title: 'Quarterly Publication Metrics',
    subtitle: 'Interactive Chart.js data visualization',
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
    heightPx: 300,
  };
}

interface ChartBlockEditorProps {
  config: ChartBlockConfig;
  onChange: (next: ChartBlockConfig) => void;
}

export const ChartBlockEditor: React.FC<ChartBlockEditorProps> = ({ config, onChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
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
  }, [config]);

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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Interactive Chart Builder (Chart.js)</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {CHART_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ ...config, chartType: opt.id })}
              className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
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

      {/* Live Chart.js Canvas */}
      <div
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3"
        style={{ height: `${Math.max(220, Math.min(440, config.heightPx || 300))}px` }}
      >
        <canvas ref={canvasRef} />
      </div>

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
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={config.showGrid}
              onChange={(e) => onChange({ ...config, showGrid: e.target.checked })}
            />
            Grid
          </label>
          <label className="flex items-center gap-1 text-[11px] text-slate-500">
            H:
            <input
              type="number"
              min={220}
              max={460}
              step={20}
              value={config.heightPx}
              onChange={(e) => onChange({ ...config, heightPx: Number(e.target.value) || 300 })}
              className="w-14 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </label>
        </div>
      </div>

      {/* Labels Input */}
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

      {/* Datasets Editor */}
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
    </div>
  );
};
