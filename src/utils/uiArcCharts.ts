import type { ChartBlockConfig, ChartBlockType } from '../types/cms';
import { escapeHtml, sanitizeCssColor } from './security';

export const UIARC_CHART_PALETTE = [
  '#2563eb',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#e11d48',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
];

export const UIARC_SVG_CHART_TYPES: ReadonlyArray<ChartBlockType> = [
  'streamgraph',
  'brush',
  'waffle',
  'slope',
  'sparkline',
  'activity_heatmap',
  'ridgeline',
  'treemap',
  'split_bar',
  'sunburst',
  'funnel',
];

const UIARC_SVG_SET = new Set<string>(UIARC_SVG_CHART_TYPES);

export function isUiArcSvgChartType(type: ChartBlockType | string | undefined): boolean {
  return Boolean(type && UIARC_SVG_SET.has(type));
}

function fmtNum(v: number): string {
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (Math.abs(v) >= 10_000) return `${(v / 1_000).toFixed(1)}k`;
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

function getSeriesData(config: ChartBlockConfig) {
  const labels =
    Array.isArray(config.labels) && config.labels.length > 0
      ? config.labels.map((l) => String(l || ''))
      : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const datasets =
    Array.isArray(config.datasets) && config.datasets.length > 0
      ? config.datasets.map((ds, idx) => ({
          id: ds.id || `ds-${idx}`,
          label: String(ds.label || `Series ${idx + 1}`),
          color: sanitizeCssColor(ds.color, UIARC_CHART_PALETTE[idx % UIARC_CHART_PALETTE.length]),
          data: labels.map((_, i) => {
            const raw = Number(ds.data?.[i]);
            return Number.isFinite(raw) ? raw : 10 + ((idx + 1) * (i + 2) * 5) % 45;
          }),
        }))
      : [
          { id: 'ds-0', label: 'Primary', color: UIARC_CHART_PALETTE[0], data: [24, 38, 49, 64, 58, 76] },
          { id: 'ds-1', label: 'Secondary', color: UIARC_CHART_PALETTE[2], data: [14, 22, 31, 44, 41, 53] },
          { id: 'ds-2', label: 'Growth', color: UIARC_CHART_PALETTE[3], data: [9, 15, 19, 26, 33, 39] },
        ];
  return { labels, datasets };
}

function smoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function renderLegendStrip(
  items: Array<{ label: string; color: string }>,
  W: number,
  y: number
): string {
  if (items.length === 0) return '';
  const shown = items.slice(0, 6);
  const step = Math.min(132, (W - 48) / Math.max(1, shown.length));
  const startX = Math.max(24, (W - step * shown.length) / 2);
  return shown
    .map((item, idx) => {
      const x = startX + idx * step;
      return `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})"><rect x="0" y="-7" width="9" height="9" rx="2.5" fill="${escapeHtml(item.color)}" /><text x="14" y="1" font-size="10.5" font-weight="600" fill="currentColor" opacity="0.82">${escapeHtml(item.label.slice(0, 16))}</text></g>`;
    })
    .join('');
}

/** 1. Streamgraph Chart (Centered Silhouette Stacked Smooth Waves) */
function renderStreamgraphSvg(config: ChartBlockConfig): string {
  const W = 740;
  const H = Math.max(260, Math.min(460, Number(config.heightPx) || 320));
  const { labels, datasets } = getSeriesData(config);
  const series = datasets.length >= 2
    ? datasets
    : [
        ...datasets,
        { id: 's-b', label: 'Organic', color: '#10b981', data: labels.map((_, i) => 16 + i * 4) },
        { id: 's-c', label: 'Referral', color: '#f59e0b', data: labels.map((_, i) => 11 + ((i * 7) % 14)) },
      ];
  const n = Math.max(2, labels.length);
  const padL = 36;
  const padR = 24;
  const padT = 26;
  const padB = 54;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const midY = padT + plotH / 2;

  const colTotals = labels.map((_, ci) =>
    series.reduce((sum, s) => sum + Math.max(1, Math.abs(s.data[ci] ?? 0)), 0)
  );
  const maxCol = Math.max(1, ...colTotals);
  const scaleY = (plotH * 0.86) / maxCol;

  const parts: string[] = [];
  // Subtle vertical period guides
  labels.forEach((lbl, i) => {
    const x = padL + (i / (n - 1)) * plotW;
    parts.push(
      `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${(padT + plotH).toFixed(1)}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3" />`,
      `<text x="${x.toFixed(1)}" y="${(padT + plotH + 16).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="currentColor" opacity="0.65">${escapeHtml(lbl)}</text>`
    );
  });

  // Compute centered stack bounds
  const offsets = labels.map((_, ci) => -colTotals[ci] / 2);
  series.forEach((s) => {
    const topPts: Array<{ x: number; y: number }> = [];
    const botPts: Array<{ x: number; y: number }> = [];
    let totalSeries = 0;
    for (let ci = 0; ci < labels.length; ci++) {
      const val = Math.max(1, Math.abs(s.data[ci] ?? 0));
      totalSeries += val;
      const y0 = midY + offsets[ci] * scaleY;
      const y1 = midY + (offsets[ci] + val) * scaleY;
      offsets[ci] += val;
      const x = padL + (ci / (n - 1)) * plotW;
      topPts.push({ x, y: y0 });
      botPts.push({ x, y: y1 });
    }
    const upperD = smoothPath(topPts);
    const revBot = [...botPts].reverse();
    const lowerD = smoothPath(revBot).replace(/^M/, 'L');
    const areaD = `${upperD} ${lowerD} Z`;
    const tip = `${s.label}: total ${fmtNum(totalSeries)} (${labels.map((l, i) => `${l} ${fmtNum(s.data[i] ?? 0)}`).join(', ')})`;
    parts.push(
      `<path class="vsl-uiarc-stream" d="${areaD}" fill="${escapeHtml(s.color)}" fill-opacity="0.78" stroke="var(--surface, #ffffff)" stroke-width="1.2" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></path>`
    );
  });

  if (config.legendPosition !== 'none') {
    parts.push(renderLegendStrip(series, W, H - 14));
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Streamgraph Chart')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/** 2. Brush Time-Series Chart (Main Area Focus + Range Brush Context Strip) */
function renderBrushChartSvg(config: ChartBlockConfig): string {
  const W = 740;
  const H = Math.max(280, Math.min(460, Number(config.heightPx) || 330));
  const { labels, datasets } = getSeriesData(config);
  const primary = datasets[0];
  const secondary = datasets[1];
  const n = Math.max(2, labels.length);
  const padL = 46;
  const padR = 22;
  const padT = 22;
  const mainH = Math.round((H - 96) * 0.72);
  const brushTop = padT + mainH + 34;
  const brushH = 44;
  const plotW = W - padL - padR;

  const allVals = datasets.slice(0, 2).flatMap((d) => d.data);
  const maxVal = Math.max(1, ...allVals) * 1.12;
  const uid = `br-${Math.abs(labels.join('').length * 31 + primary.data.length)}`;

  const toMainPts = (vals: number[]) =>
    vals.map((v, i) => ({
      x: padL + (i / (n - 1)) * plotW,
      y: padT + mainH - (Math.max(0, v) / maxVal) * mainH,
      v,
    }));

  const mainPts = toMainPts(primary.data);
  const mainLine = smoothPath(mainPts);
  const mainArea = `${mainLine} L ${(padL + plotW).toFixed(1)} ${(padT + mainH).toFixed(1)} L ${padL.toFixed(1)} ${(padT + mainH).toFixed(1)} Z`;

  const parts: string[] = [
    `<defs><linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${escapeHtml(primary.color)}" stop-opacity="0.34"/><stop offset="100%" stop-color="${escapeHtml(primary.color)}" stop-opacity="0.02"/></linearGradient></defs>`,
  ];

  // Y gridlines
  for (let g = 0; g <= 4; g++) {
    const gy = padT + (g / 4) * mainH;
    const gv = maxVal * (1 - g / 4);
    parts.push(
      `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${(W - padR).toFixed(1)}" y2="${gy.toFixed(1)}" stroke="currentColor" stroke-opacity="0.09" />`,
      `<text x="${padL - 8}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.6">${fmtNum(gv)}</text>`
    );
  }

  parts.push(
    `<path d="${mainArea}" fill="url(#${uid})" />`,
    `<path d="${mainLine}" fill="none" stroke="${escapeHtml(primary.color)}" stroke-width="2.4" stroke-linecap="round" />`
  );

  if (secondary) {
    const secPts = toMainPts(secondary.data);
    parts.push(
      `<path d="${smoothPath(secPts)}" fill="none" stroke="${escapeHtml(secondary.color)}" stroke-width="1.8" stroke-dasharray="5 3" />`
    );
  }

  mainPts.forEach((p, idx) => {
    const tip = `${labels[idx]} — ${primary.label}: ${fmtNum(p.v)}`;
    parts.push(
      `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${escapeHtml(primary.color)}" stroke="var(--surface, #ffffff)" stroke-width="1.6" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></circle>`,
      `<text x="${p.x.toFixed(1)}" y="${(padT + mainH + 16).toFixed(1)}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.65">${escapeHtml(labels[idx])}</text>`
    );
  });

  // Brush Context Overview Strip with interactive selection handles
  const brushPts = primary.data.map((v, i) => ({
    x: padL + (i / (n - 1)) * plotW,
    y: brushTop + brushH - 6 - (Math.max(0, v) / maxVal) * (brushH - 12),
  }));
  const brushLine = smoothPath(brushPts);
  const brushArea = `${brushLine} L ${(padL + plotW).toFixed(1)} ${(brushTop + brushH).toFixed(1)} L ${padL.toFixed(1)} ${(brushTop + brushH).toFixed(1)} Z`;
  const selX = padL + plotW * 0.22;
  const selW = plotW * 0.56;

  parts.push(
    `<rect x="${padL}" y="${brushTop}" width="${plotW}" height="${brushH}" rx="7" fill="currentColor" fill-opacity="0.04" stroke="currentColor" stroke-opacity="0.14" />`,
    `<path d="${brushArea}" fill="${escapeHtml(primary.color)}" fill-opacity="0.16" />`,
    `<path d="${brushLine}" fill="none" stroke="${escapeHtml(primary.color)}" stroke-opacity="0.7" stroke-width="1.4" />`,
    `<rect class="vsl-brush-window" x="${selX.toFixed(1)}" y="${brushTop}" width="${selW.toFixed(1)}" height="${brushH}" rx="6" fill="${escapeHtml(primary.color)}" fill-opacity="0.14" stroke="${escapeHtml(primary.color)}" stroke-width="1.6" data-vsl-tip="Active brush window: ${escapeHtml(labels[Math.floor(n * 0.22)] || labels[0])} → ${escapeHtml(labels[Math.min(n - 1, Math.floor(n * 0.78))] || labels[n - 1])}"><title>Active brush window</title></rect>`,
    `<rect x="${(selX - 3.5).toFixed(1)}" y="${(brushTop + 10).toFixed(1)}" width="7" height="${(brushH - 20).toFixed(1)}" rx="3" fill="${escapeHtml(primary.color)}" />`,
    `<rect x="${(selX + selW - 3.5).toFixed(1)}" y="${(brushTop + 10).toFixed(1)}" width="7" height="${(brushH - 20).toFixed(1)}" rx="3" fill="${escapeHtml(primary.color)}" />`
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Brush Time-Series Chart')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/** 3. Waffle Chart (10×10 Proportional Matrix) */
function renderWaffleChartSvg(config: ChartBlockConfig): string {
  const W = 700;
  const H = Math.max(280, Math.min(440, Number(config.heightPx) || 320));
  const { labels, datasets } = getSeriesData(config);
  const firstVals = datasets[0].data;
  const categories = labels.map((lbl, i) => ({
    label: lbl || `Category ${i + 1}`,
    value: Math.max(0, Number(firstVals[i]) || 0),
    color: UIARC_CHART_PALETTE[i % UIARC_CHART_PALETTE.length],
  }));
  const total = categories.reduce((s, c) => s + c.value, 0) || 1;
  // Allocate exactly 100 cells
  const cells: Array<{ label: string; color: string; pct: number }> = [];
  let allocated = 0;
  categories.forEach((cat, idx) => {
    const share = (cat.value / total) * 100;
    const count =
      idx === categories.length - 1
        ? Math.max(0, 100 - allocated)
        : Math.min(100 - allocated, Math.round(share));
    allocated += count;
    for (let k = 0; k < count; k++) {
      cells.push({ label: cat.label, color: cat.color, pct: share });
    }
  });
  while (cells.length < 100) {
    cells.push({ label: 'Other', color: '#94a3b8', pct: 0 });
  }

  const gridSize = Math.min(H - 44, 260);
  const cellStep = gridSize / 10;
  const cellSize = cellStep - 4;
  const originX = 48;
  const originY = (H - gridSize) / 2;

  const parts: string[] = [];
  for (let i = 0; i < 100; i++) {
    const row = Math.floor(i / 10);
    const col = i % 10;
    const x = originX + col * cellStep;
    const y = originY + (9 - row) * cellStep;
    const cell = cells[i];
    const tip = `${cell.label}: ${cell.pct.toFixed(1)}% (cell ${i + 1}/100)`;
    parts.push(
      `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellSize.toFixed(1)}" height="${cellSize.toFixed(1)}" rx="5" fill="${escapeHtml(cell.color)}" fill-opacity="0.92" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></rect>`
    );
  }

  // Right-side breakdown cards
  const legendX = originX + gridSize + 44;
  const legendW = W - legendX - 32;
  categories.slice(0, 6).forEach((cat, idx) => {
    const pct = (cat.value / total) * 100;
    const rowY = originY + idx * 42;
    parts.push(
      `<g transform="translate(${legendX.toFixed(1)}, ${rowY.toFixed(1)})">` +
        `<rect x="0" y="0" width="12" height="28" rx="4" fill="${escapeHtml(cat.color)}" />` +
        `<text x="20" y="11" font-size="12" font-weight="700" fill="currentColor">${escapeHtml(cat.label)}</text>` +
        `<text x="20" y="25" font-size="10.5" fill="currentColor" opacity="0.65">${fmtNum(cat.value)} units</text>` +
        `<text x="${legendW.toFixed(1)}" y="19" text-anchor="end" font-size="14" font-weight="800" fill="currentColor" style="font-variant-numeric:tabular-nums">${pct.toFixed(1)}%</text>` +
      `</g>`
    );
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Waffle Chart')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/** 4. Slope Chart (Before vs After Comparative Trajectories) */
function renderSlopeChartSvg(config: ChartBlockConfig): string {
  const W = 720;
  const H = Math.max(270, Math.min(460, Number(config.heightPx) || 330));
  const { labels, datasets } = getSeriesData(config);
  const startLabel = labels[0] || 'Before';
  const endLabel = labels[labels.length - 1] || 'After';
  const rows =
    datasets.length >= 2
      ? datasets.map((ds) => ({
          label: ds.label,
          color: ds.color,
          start: ds.data[0] ?? 10,
          end: ds.data[ds.data.length - 1] ?? 20,
        }))
      : labels.map((lbl, idx) => ({
          label: lbl,
          color: UIARC_CHART_PALETTE[idx % UIARC_CHART_PALETTE.length],
          start: datasets[0].data[idx] ?? 20,
          end: Math.round((datasets[0].data[idx] ?? 20) * (idx % 2 === 0 ? 1.24 : 0.88)),
        }));

  const allVals = rows.flatMap((r) => [r.start, r.end]);
  const minVal = Math.min(...allVals) * 0.85;
  const maxVal = Math.max(...allVals, minVal + 1) * 1.08;
  const span = Math.max(1, maxVal - minVal);

  const xL = 185;
  const xR = W - 185;
  const padT = 44;
  const padB = 28;
  const plotH = H - padT - padB;
  const mapY = (v: number) => padT + plotH - ((v - minVal) / span) * plotH;

  const parts: string[] = [
    `<line x1="${xL}" y1="${padT - 8}" x2="${xL}" y2="${(H - padB + 4).toFixed(1)}" stroke="currentColor" stroke-opacity="0.2" stroke-width="1.5" />`,
    `<line x1="${xR}" y1="${padT - 8}" x2="${xR}" y2="${(H - padB + 4).toFixed(1)}" stroke="currentColor" stroke-opacity="0.2" stroke-width="1.5" />`,
    `<text x="${xL}" y="22" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">${escapeHtml(startLabel)}</text>`,
    `<text x="${xR}" y="22" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">${escapeHtml(endLabel)}</text>`,
  ];

  rows.forEach((r) => {
    const y1 = mapY(r.start);
    const y2 = mapY(r.end);
    const delta = r.start > 0 ? ((r.end - r.start) / r.start) * 100 : 0;
    const sign = delta >= 0 ? '+' : '';
    const tip = `${r.label}: ${fmtNum(r.start)} → ${fmtNum(r.end)} (${sign}${delta.toFixed(1)}%)`;
    parts.push(
      `<line x1="${xL}" y1="${y1.toFixed(1)}" x2="${xR}" y2="${y2.toFixed(1)}" stroke="${escapeHtml(r.color)}" stroke-width="2.6" stroke-linecap="round" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></line>`,
      `<circle cx="${xL}" cy="${y1.toFixed(1)}" r="5" fill="${escapeHtml(r.color)}" stroke="var(--surface, #ffffff)" stroke-width="1.8" />`,
      `<circle cx="${xR}" cy="${y2.toFixed(1)}" r="5" fill="${escapeHtml(r.color)}" stroke="var(--surface, #ffffff)" stroke-width="1.8" />`,
      `<text x="${xL - 12}" y="${(y1 + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="600" fill="currentColor">${escapeHtml(r.label.slice(0, 18))} · ${fmtNum(r.start)}</text>`,
      `<text x="${xR + 12}" y="${(y2 + 4).toFixed(1)}" text-anchor="start" font-size="11" font-weight="700" fill="${delta >= 0 ? '#10b981' : '#e11d48'}">${fmtNum(r.end)} (${sign}${delta.toFixed(0)}%)</text>`
    );
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Slope Chart')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/** 5. Sparkline Multi-Metric Grid */
function renderSparklineGridSvg(config: ChartBlockConfig): string {
  const W = 740;
  const { labels, datasets } = getSeriesData(config);
  const rows = datasets.slice(0, 6);
  const rowH = 66;
  const H = Math.max(180, rows.length * rowH + 24);
  const parts: string[] = [];

  rows.forEach((ds, idx) => {
    const y0 = 12 + idx * rowH;
    const vals = ds.data;
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals, minV + 1);
    const latest = vals[vals.length - 1] ?? 0;
    const prev = vals[0] ?? 1;
    const pct = prev !== 0 ? ((latest - prev) / Math.abs(prev)) * 100 : 0;
    const up = pct >= 0;

    const sparkX = 240;
    const sparkW = 340;
    const sparkY = y0 + 12;
    const sparkH = 38;
    const pts = vals.map((v, i) => ({
      x: sparkX + (i / Math.max(1, vals.length - 1)) * sparkW,
      y: sparkY + sparkH - ((v - minV) / Math.max(0.001, maxV - minV)) * sparkH,
    }));
    const lineD = smoothPath(pts);
    const areaD = `${lineD} L ${(sparkX + sparkW).toFixed(1)} ${(sparkY + sparkH).toFixed(1)} L ${sparkX.toFixed(1)} ${(sparkY + sparkH).toFixed(1)} Z`;
    const lastPt = pts[pts.length - 1];
    const tip = `${ds.label}: ${fmtNum(latest)} (${up ? '+' : ''}${pct.toFixed(1)}% across ${labels[0] || 'start'}–${labels[labels.length - 1] || 'end'})`;

    parts.push(
      `<g data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title>` +
        `<rect x="12" y="${y0}" width="${W - 24}" height="${rowH - 8}" rx="11" fill="currentColor" fill-opacity="0.035" stroke="currentColor" stroke-opacity="0.1" />` +
        `<circle cx="30" cy="${y0 + 29}" r="5" fill="${escapeHtml(ds.color)}" />` +
        `<text x="44" y="${y0 + 25}" font-size="12.5" font-weight="700" fill="currentColor">${escapeHtml(ds.label.slice(0, 22))}</text>` +
        `<text x="44" y="${y0 + 42}" font-size="10" fill="currentColor" opacity="0.6">${escapeHtml(labels[0] || 'Start')} → ${escapeHtml(labels[labels.length - 1] || 'Now')}</text>` +
        `<path d="${areaD}" fill="${escapeHtml(ds.color)}" fill-opacity="0.14" />` +
        `<path d="${lineD}" fill="none" stroke="${escapeHtml(ds.color)}" stroke-width="2.2" stroke-linecap="round" />` +
        `<circle cx="${lastPt.x.toFixed(1)}" cy="${lastPt.y.toFixed(1)}" r="3.6" fill="${escapeHtml(ds.color)}" />` +
        `<text x="${W - 28}" y="${y0 + 27}" text-anchor="end" font-size="16" font-weight="800" fill="currentColor" style="font-variant-numeric:tabular-nums">${fmtNum(latest)}</text>` +
        `<text x="${W - 28}" y="${y0 + 44}" text-anchor="end" font-size="11" font-weight="700" fill="${up ? '#10b981' : '#e11d48'}">${up ? '▲ +' : '▼ '}${pct.toFixed(1)}%</text>` +
      `</g>`
    );
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Sparkline Metrics')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/** 6. Activity Heatmap (Calendar Intensity Grid) */
function renderActivityHeatmapSvg(config: ChartBlockConfig): string {
  const W = 740;
  const H = Math.max(220, Math.min(340, Number(config.heightPx) || 240));
  const { datasets } = getSeriesData(config);
  const accent = datasets[0]?.color || '#10b981';
  const seedVals = datasets.flatMap((d) => d.data);
  const weeks = 20;
  const days = 7;
  const padL = 46;
  const padT = 34;
  const cellGap = 5;
  const cellSize = Math.min(24, Math.floor((W - padL - 28 - cellGap * (weeks - 1)) / weeks));
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const ops = [0.08, 0.24, 0.48, 0.74, 0.98];

  const parts: string[] = [];
  for (let d = 0; d < days; d++) {
    if (d % 2 === 0) {
      parts.push(
        `<text x="${padL - 8}" y="${(padT + d * (cellSize + cellGap) + cellSize * 0.72).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.6">${dayNames[d]}</text>`
      );
    }
  }
  for (let w = 0; w < weeks; w++) {
    if (w % 4 === 0) {
      parts.push(
        `<text x="${(padL + w * (cellSize + cellGap)).toFixed(1)}" y="${padT - 12}" font-size="10" font-weight="600" fill="currentColor" opacity="0.6">W${w + 1}</text>`
      );
    }
    for (let d = 0; d < days; d++) {
      const idx = w * days + d;
      const base = seedVals[idx % Math.max(1, seedVals.length)] || 12;
      const score = Math.abs(Math.round(base * (0.45 + ((w * 7 + d * 13) % 11) * 0.12)));
      const level = Math.min(4, Math.floor((score % 55) / 11));
      const x = padL + w * (cellSize + cellGap);
      const y = padT + d * (cellSize + cellGap);
      const tip = `Week ${w + 1} · ${dayNames[d]}: ${score} events (level ${level + 1}/5)`;
      parts.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellSize}" height="${cellSize}" rx="4" fill="${escapeHtml(accent)}" fill-opacity="${ops[level]}" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></rect>`
      );
    }
  }

  // Intensity scale legend bottom-right
  const legY = padT + days * (cellSize + cellGap) + 16;
  const legX = padL + weeks * (cellSize + cellGap) - 140;
  parts.push(`<text x="${legX - 8}" y="${legY + 10}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.6">Less</text>`);
  ops.forEach((op, i) => {
    parts.push(
      `<rect x="${legX + i * 16}" y="${legY}" width="12" height="12" rx="3" fill="${escapeHtml(accent)}" fill-opacity="${op}" />`
    );
  });
  parts.push(`<text x="${legX + 86}" y="${legY + 10}" font-size="10" fill="currentColor" opacity="0.6">More</text>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Activity Heatmap')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/** 7. Ridgeline Density Plot */
function renderRidgelineSvg(config: ChartBlockConfig): string {
  const W = 740;
  const H = Math.max(270, Math.min(460, Number(config.heightPx) || 330));
  const { labels, datasets } = getSeriesData(config);
  const ridges =
    datasets.length >= 3
      ? datasets.slice(0, 6)
      : [
          ...datasets,
          { id: 'r-2', label: 'Tier B', color: '#0ea5e9', data: labels.map((_, i) => 18 + ((i * 9) % 30)) },
          { id: 'r-3', label: 'Tier C', color: '#8b5cf6', data: labels.map((_, i) => 14 + ((i * 13) % 34)) },
        ];
  const padL = 112;
  const padR = 24;
  const padT = 36;
  const padB = 34;
  const plotW = W - padL - padR;
  const stepY = (H - padT - padB) / Math.max(1, ridges.length);
  const peakH = stepY * 1.48;
  const maxVal = Math.max(1, ...ridges.flatMap((r) => r.data));
  const n = Math.max(2, labels.length);
  const parts: string[] = [];

  ridges.forEach((r, rIdx) => {
    const baseY = padT + (rIdx + 1) * stepY;
    const pts = r.data.map((v, i) => ({
      x: padL + (i / (n - 1)) * plotW,
      y: baseY - (Math.max(0, v) / maxVal) * peakH,
    }));
    const curveD = smoothPath(pts);
    const areaD = `${curveD} L ${(padL + plotW).toFixed(1)} ${baseY.toFixed(1)} L ${padL.toFixed(1)} ${baseY.toFixed(1)} Z`;
    const avg = r.data.reduce((s, v) => s + v, 0) / Math.max(1, r.data.length);
    const tip = `${r.label}: avg ${fmtNum(avg)}, peak ${fmtNum(Math.max(...r.data))}`;
    parts.push(
      `<line x1="${padL}" y1="${baseY.toFixed(1)}" x2="${(W - padR).toFixed(1)}" y2="${baseY.toFixed(1)}" stroke="currentColor" stroke-opacity="0.14" />`,
      `<path d="${areaD}" fill="${escapeHtml(r.color)}" fill-opacity="0.52" stroke="${escapeHtml(r.color)}" stroke-width="2" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></path>`,
      `<text x="${padL - 12}" y="${(baseY - 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="600" fill="currentColor">${escapeHtml(r.label.slice(0, 14))}</text>`
    );
  });

  labels.forEach((lbl, i) => {
    const x = padL + (i / (n - 1)) * plotW;
    parts.push(
      `<text x="${x.toFixed(1)}" y="${(H - 10).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="currentColor" opacity="0.65">${escapeHtml(lbl)}</text>`
    );
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Ridgeline Chart')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/** 8. Treemap (Proportional Partitioned Rectangles) */
function renderTreemapSvg(config: ChartBlockConfig): string {
  const W = 740;
  const H = Math.max(260, Math.min(440, Number(config.heightPx) || 320));
  const { labels, datasets } = getSeriesData(config);
  const items = labels
    .map((lbl, i) => ({
      label: lbl || `Item ${i + 1}`,
      value: Math.max(1, Number(datasets[0]?.data[i]) || 10),
      color: UIARC_CHART_PALETTE[i % UIARC_CHART_PALETTE.length],
    }))
    .sort((a, b) => b.value - a.value);

  const total = items.reduce((s, x) => s + x.value, 0) || 1;
  const pad = 10;
  interface RectBox {
    x: number;
    y: number;
    w: number;
    h: number;
    label: string;
    value: number;
    color: string;
  }
  const boxes: RectBox[] = [];
  let rx = pad;
  let ry = pad;
  let rw = W - pad * 2;
  let rh = H - pad * 2;
  let remaining = total;

  items.forEach((item) => {
    const ratio = item.value / Math.max(1, remaining);
    if (rw >= rh) {
      const w = rw * ratio;
      boxes.push({ x: rx, y: ry, w, h: rh, ...item });
      rx += w;
      rw -= w;
    } else {
      const h = rh * ratio;
      boxes.push({ x: rx, y: ry, w: rw, h, ...item });
      ry += h;
      rh -= h;
    }
    remaining -= item.value;
  });

  const parts = boxes.map((b) => {
    const pct = ((b.value / total) * 100).toFixed(1);
    const tip = `${b.label}: ${fmtNum(b.value)} (${pct}%)`;
    const canShowText = b.w > 64 && b.h > 42;
    return (
      `<g data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title>` +
        `<rect x="${(b.x + 2).toFixed(1)}" y="${(b.y + 2).toFixed(1)}" width="${Math.max(4, b.w - 4).toFixed(1)}" height="${Math.max(4, b.h - 4).toFixed(1)}" rx="9" fill="${escapeHtml(b.color)}" fill-opacity="0.88" stroke="var(--surface, #ffffff)" stroke-width="2" />` +
        (canShowText
          ? `<text x="${(b.x + 12).toFixed(1)}" y="${(b.y + 24).toFixed(1)}" font-size="12.5" font-weight="700" fill="#ffffff">${escapeHtml(b.label.slice(0, 16))}</text>` +
            `<text x="${(b.x + 12).toFixed(1)}" y="${(b.y + 42).toFixed(1)}" font-size="11" font-weight="600" fill="#ffffff" fill-opacity="0.88">${fmtNum(b.value)} · ${pct}%</text>`
          : '') +
      `</g>`
    );
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Treemap Chart')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/** 9. Split Bar Chart (100% Proportional Segmented Comparison Bars) */
function renderSplitBarSvg(config: ChartBlockConfig): string {
  const W = 740;
  const { labels, datasets } = getSeriesData(config);
  const series =
    datasets.length >= 2
      ? datasets
      : [
          datasets[0],
          {
            id: 'sb-2',
            label: 'Remaining',
            color: '#94a3b8',
            data: datasets[0].data.map((v) => Math.max(8, Math.round(v * 0.55))),
          },
        ];
  const rowH = 52;
  const H = Math.max(220, labels.length * rowH + 64);
  const padL = 128;
  const padR = 24;
  const barW = W - padL - padR;
  const parts: string[] = [];

  labels.forEach((lbl, rowIdx) => {
    const y = 20 + rowIdx * rowH;
    const rowSum =
      series.reduce((sum, s) => sum + Math.max(0, s.data[rowIdx] ?? 0), 0) || 1;
    parts.push(
      `<text x="${padL - 12}" y="${(y + 18).toFixed(1)}" text-anchor="end" font-size="12" font-weight="700" fill="currentColor">${escapeHtml(lbl.slice(0, 16))}</text>`
    );
    let cursorX = padL;
    series.forEach((s) => {
      const val = Math.max(0, s.data[rowIdx] ?? 0);
      const pct = (val / rowSum) * 100;
      const segW = Math.max(2, (val / rowSum) * barW - 3);
      const tip = `${lbl} · ${s.label}: ${fmtNum(val)} (${pct.toFixed(1)}%)`;
      parts.push(
        `<g data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title>` +
          `<rect x="${cursorX.toFixed(1)}" y="${y}" width="${segW.toFixed(1)}" height="28" rx="6" fill="${escapeHtml(s.color)}" fill-opacity="0.9" />` +
          (segW > 46
            ? `<text x="${(cursorX + segW / 2).toFixed(1)}" y="${(y + 18).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffffff">${pct.toFixed(0)}%</text>`
            : '') +
        `</g>`
      );
      cursorX += segW + 3;
    });
  });

  if (config.legendPosition !== 'none') {
    parts.push(renderLegendStrip(series, W, H - 16));
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Split Bar Chart')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/** 10. Sunburst Chart (Multi-Ring Radial Hierarchy) */
function renderSunburstSvg(config: ChartBlockConfig): string {
  const W = 680;
  const H = Math.max(300, Math.min(460, Number(config.heightPx) || 350));
  const { labels, datasets } = getSeriesData(config);
  const cx = W * 0.4;
  const cy = H / 2;
  const r0 = 48;
  const r1 = Math.min(W, H) * 0.27;
  const r2 = Math.min(W, H) * 0.42;

  const groups = labels.map((lbl, idx) => {
    const children = datasets.map((ds, di) => ({
      label: `${lbl} · ${ds.label}`,
      value: Math.max(1, Number(ds.data[idx]) || 10),
      color: UIARC_CHART_PALETTE[(idx * 2 + di) % UIARC_CHART_PALETTE.length],
    }));
    const sum = children.reduce((s, c) => s + c.value, 0);
    return {
      label: lbl || `Group ${idx + 1}`,
      color: UIARC_CHART_PALETTE[idx % UIARC_CHART_PALETTE.length],
      value: sum,
      children,
    };
  });
  const total = groups.reduce((s, g) => s + g.value, 0) || 1;

  const arcPath = (inner: number, outer: number, a0: number, a1: number) => {
    const gap = 0.018;
    const s = a0 + gap / 2;
    const e = Math.max(s + 0.01, a1 - gap / 2);
    const large = e - s > Math.PI ? 1 : 0;
    const ox1 = cx + outer * Math.cos(s);
    const oy1 = cy + outer * Math.sin(s);
    const ox2 = cx + outer * Math.cos(e);
    const oy2 = cy + outer * Math.sin(e);
    const ix1 = cx + inner * Math.cos(e);
    const iy1 = cy + inner * Math.sin(e);
    const ix2 = cx + inner * Math.cos(s);
    const iy2 = cy + inner * Math.sin(s);
    return `M ${ox1.toFixed(1)} ${oy1.toFixed(1)} A ${outer.toFixed(1)} ${outer.toFixed(1)} 0 ${large} 1 ${ox2.toFixed(1)} ${oy2.toFixed(1)} L ${ix1.toFixed(1)} ${iy1.toFixed(1)} A ${inner.toFixed(1)} ${inner.toFixed(1)} 0 ${large} 0 ${ix2.toFixed(1)} ${iy2.toFixed(1)} Z`;
  };

  const parts: string[] = [];
  let angle = -Math.PI / 2;
  groups.forEach((g) => {
    const span = (g.value / total) * Math.PI * 2;
    const end = angle + span;
    const tip = `${g.label}: ${fmtNum(g.value)} (${((g.value / total) * 100).toFixed(1)}%)`;
    parts.push(
      `<path d="${arcPath(r0, r1, angle, end)}" fill="${escapeHtml(g.color)}" fill-opacity="0.92" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></path>`
    );

    let subAngle = angle;
    g.children.forEach((ch, ci) => {
      const subSpan = (ch.value / Math.max(1, g.value)) * span;
      const subEnd = subAngle + subSpan;
      const subTip = `${ch.label}: ${fmtNum(ch.value)} (${((ch.value / total) * 100).toFixed(1)}%)`;
      parts.push(
        `<path d="${arcPath(r1 + 4, r2, subAngle, subEnd)}" fill="${escapeHtml(g.color)}" fill-opacity="${(0.45 + (ci % 3) * 0.16).toFixed(2)}" data-vsl-tip="${escapeHtml(subTip)}"><title>${escapeHtml(subTip)}</title></path>`
      );
      subAngle = subEnd;
    });
    angle = end;
  });

  // Center KPI
  parts.push(
    `<text x="${cx.toFixed(1)}" y="${(cy - 2).toFixed(1)}" text-anchor="middle" font-size="16" font-weight="800" fill="currentColor">${fmtNum(total)}</text>`,
    `<text x="${cx.toFixed(1)}" y="${(cy + 14).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="600" fill="currentColor" opacity="0.6">TOTAL</text>`
  );

  // Right legend
  const legX = W * 0.68;
  groups.slice(0, 6).forEach((g, i) => {
    const y = 44 + i * 36;
    const pct = ((g.value / total) * 100).toFixed(1);
    parts.push(
      `<g transform="translate(${legX.toFixed(1)}, ${y})">` +
        `<rect x="0" y="-8" width="11" height="11" rx="3" fill="${escapeHtml(g.color)}" />` +
        `<text x="18" y="1" font-size="11.5" font-weight="700" fill="currentColor">${escapeHtml(g.label.slice(0, 16))}</text>` +
        `<text x="18" y="15" font-size="10" fill="currentColor" opacity="0.65">${fmtNum(g.value)} (${pct}%)</text>` +
      `</g>`
    );
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Sunburst Chart')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/** 11. Funnel Chart (Tapered Conversion Pipeline) */
function renderFunnelChartSvg(config: ChartBlockConfig): string {
  const W = 720;
  const { labels, datasets } = getSeriesData(config);
  const rawStages = labels.map((lbl, i) => ({
    label: lbl || `Stage ${i + 1}`,
    value: Math.max(1, Number(datasets[0]?.data[i]) || 100 - i * 20),
    color: UIARC_CHART_PALETTE[i % UIARC_CHART_PALETTE.length],
  }));
  // Sort descending if values are not already decreasing so funnel tapers cleanly
  const stages = [...rawStages].sort((a, b) => b.value - a.value);
  const maxVal = Math.max(1, stages[0]?.value || 1);
  const stageH = 44;
  const gap = 8;
  const H = Math.max(240, stages.length * (stageH + gap) + 32);
  const cx = W * 0.44;
  const maxW = W * 0.62;
  const parts: string[] = [];

  stages.forEach((st, idx) => {
    const y = 16 + idx * (stageH + gap);
    const nextVal = stages[idx + 1]?.value ?? st.value * 0.72;
    const wTop = Math.max(88, (st.value / maxVal) * maxW);
    const wBot = Math.max(70, (nextVal / maxVal) * maxW);
    const convPct = (st.value / maxVal) * 100;
    const stepPct = idx === 0 ? 100 : (st.value / Math.max(1, stages[idx - 1].value)) * 100;
    const x1 = cx - wTop / 2;
    const x2 = cx + wTop / 2;
    const x3 = cx + wBot / 2;
    const x4 = cx - wBot / 2;
    const tip = `${st.label}: ${fmtNum(st.value)} (${convPct.toFixed(1)}% of top · ${stepPct.toFixed(0)}% step retention)`;

    parts.push(
      `<g data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title>` +
        `<polygon points="${x1.toFixed(1)},${y} ${x2.toFixed(1)},${y} ${x3.toFixed(1)},${y + stageH} ${x4.toFixed(1)},${y + stageH}" fill="${escapeHtml(st.color)}" fill-opacity="0.9" />` +
        `<text x="${cx.toFixed(1)}" y="${(y + stageH / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">${escapeHtml(st.label)} · ${fmtNum(st.value)}</text>` +
        `<text x="${(cx + maxW / 2 + 22).toFixed(1)}" y="${(y + stageH / 2 + 4).toFixed(1)}" font-size="11.5" font-weight="700" fill="currentColor" style="font-variant-numeric:tabular-nums">${convPct.toFixed(1)}%${idx > 0 ? ` (${stepPct.toFixed(0)}% step)` : ''}</text>` +
      `</g>`
    );
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Funnel Chart')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

export function renderUiArcChartSvg(config: ChartBlockConfig): string {
  switch (config.chartType) {
    case 'streamgraph':
      return renderStreamgraphSvg(config);
    case 'brush':
      return renderBrushChartSvg(config);
    case 'waffle':
      return renderWaffleChartSvg(config);
    case 'slope':
      return renderSlopeChartSvg(config);
    case 'sparkline':
      return renderSparklineGridSvg(config);
    case 'activity_heatmap':
      return renderActivityHeatmapSvg(config);
    case 'ridgeline':
      return renderRidgelineSvg(config);
    case 'treemap':
      return renderTreemapSvg(config);
    case 'split_bar':
      return renderSplitBarSvg(config);
    case 'sunburst':
      return renderSunburstSvg(config);
    case 'funnel':
      return renderFunnelChartSvg(config);
    default:
      return '';
  }
}
