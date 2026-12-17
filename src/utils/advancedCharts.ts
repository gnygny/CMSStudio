import type {
  ChartBlockConfig,
  ChartBlockType,
  ChordLinkItem,
  ChordNodeItem,
  SankeyLinkItem,
  WorldMapDatum,
  WorldMapDisplayMode,
  WorldMapStyleId,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor } from './security';
import {
  getCompiledScopedAtlas,
  getCompiledWorldAtlas,
  getWorldCountryOptions,
  WORLD_MAP_CONTINENTS,
  type WorldAtlasProjectionId,
  type WorldMapRegionDef,
} from './worldMapAtlas';

export type { WorldMapRegionDef, WorldAtlasProjectionId };
export { WORLD_MAP_CONTINENTS, getWorldCountryOptions };

export interface WorldMapModeMeta {
  id: WorldMapDisplayMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const WORLD_MAP_DISPLAY_MODES: WorldMapModeMeta[] = [
  {
    id: 'both',
    label: 'Choropleth + Bubbles',
    shortLabel: 'Combined',
    description: 'Shaded territories with proportional value circles',
  },
  {
    id: 'choropleth',
    label: 'Choropleth Shading',
    shortLabel: 'Choropleth',
    description: 'Continuous color scale filled across borders',
  },
  {
    id: 'bubbles',
    label: 'Proportional Bubbles',
    shortLabel: 'Bubbles',
    description: 'Area-scaled circles with smart de-cluttering',
  },
  {
    id: 'bars',
    label: 'Geo Vertical Bars',
    shortLabel: 'Geo Bars',
    description: 'Vertical metric columns rising from each territory',
  },
  {
    id: 'heatmap',
    label: 'Density Heatmap',
    shortLabel: 'Heatmap',
    description: 'Radial intensity heat clouds layered over geography',
  },
  {
    id: 'ranked',
    label: 'Ranked Top-N',
    shortLabel: 'Ranked Top-N',
    description: 'Podium rank medals (#1, #2, #3…) with Top-5 breakdown',
  },
];

export interface WorldMapStatsSummary {
  count: number;
  total: number;
  average: number;
  median: number;
  min: number;
  max: number;
  topRegion: { code: string; name: string; value: number } | null;
  ranked: Array<{ rank: number; code: string; name: string; value: number; sharePct: number }>;
}

export function computeWorldMapStats(
  rows: Array<{ code: string; name: string; value: number }>,
  allowedCodes?: Set<string>
): WorldMapStatsSummary {
  const filtered = allowedCodes
    ? rows.filter((r) => allowedCodes.has(r.code.toUpperCase()))
    : rows;
  const active = filtered.length > 0 ? filtered : rows;
  if (active.length === 0) {
    return {
      count: 0,
      total: 0,
      average: 0,
      median: 0,
      min: 0,
      max: 0,
      topRegion: null,
      ranked: [],
    };
  }
  const sortedDesc = [...active].sort((a, b) => b.value - a.value);
  const valsAsc = active.map((r) => r.value).sort((a, b) => a - b);
  const total = valsAsc.reduce((s, v) => s + v, 0);
  const average = total / valsAsc.length;
  const mid = Math.floor(valsAsc.length / 2);
  const median =
    valsAsc.length % 2 === 1 ? valsAsc[mid] : (valsAsc[mid - 1] + valsAsc[mid]) / 2;
  const min = valsAsc[0];
  const max = valsAsc[valsAsc.length - 1];
  const top = sortedDesc[0];
  const ranked = sortedDesc.map((r, idx) => ({
    rank: idx + 1,
    code: r.code,
    name: r.name,
    value: r.value,
    sharePct: total > 0 ? (r.value / total) * 100 : 0,
  }));
  return {
    count: active.length,
    total,
    average,
    median,
    min,
    max,
    topRegion: { code: top.code, name: top.name, value: top.value },
    ranked,
  };
}

export interface WorldMapStylePreset {
  id: WorldMapStyleId;
  name: string;
  tagline: string;
  projection: WorldAtlasProjectionId;
  projectionLabel: string;
  defaultScaleColors: [string, string];
  swatches: [string, string, string, string];
  adaptiveTheme?: boolean;
  isDarkCard: boolean;
  cardBg: string;
  cardBorder: string;
  ocean1: string;
  ocean2: string;
  sphereStroke: string;
  graticule: string;
  equator: string;
  land: string;
  landActive: string;
  border: string;
  bubbleStroke: string;
  bubbleTextColor?: string;
  legendBg: string;
  textColor: string;
  accentColor: string;
  fontFamily?: string;
  compassRose?: boolean;
  doubleBorder?: boolean;
  dottedPattern?: boolean;
  radarRings?: boolean;
  bathymetryHalo?: boolean;
  blueprintGrid?: boolean;
}

export const WORLD_MAP_STYLE_PRESETS: WorldMapStylePreset[] = [
  {
    id: 'classic-atlas',
    name: 'Classic Atlas',
    tagline: 'Natural Earth globe with Light/Dark adaptive oceans',
    projection: 'natural-earth',
    projectionLabel: 'Natural Earth',
    defaultScaleColors: ['#bfdbfe', '#1d4ed8'],
    swatches: ['#dff0fc', '#f4f1ea', '#60a5fa', '#1d4ed8'],
    adaptiveTheme: true,
    isDarkCard: false,
    cardBg: 'transparent',
    cardBorder: 'transparent',
    ocean1: 'var(--vsl-map-ocean-1, #dff0fc)',
    ocean2: 'var(--vsl-map-ocean-2, #c5e1f7)',
    sphereStroke: 'var(--vsl-map-sphere-stroke, rgba(71, 85, 105, 0.36))',
    graticule: 'var(--vsl-map-graticule, rgba(51, 88, 128, 0.14))',
    equator: 'var(--vsl-map-equator, rgba(51, 88, 128, 0.28))',
    land: 'var(--vsl-map-land, #f4f1ea)',
    landActive: 'var(--vsl-map-land-active, #e2e8f0)',
    border: 'var(--vsl-map-border, #b8c5d3)',
    bubbleStroke: 'var(--vsl-map-bubble-stroke, #ffffff)',
    legendBg: 'var(--vsl-map-legend-bg, rgba(255, 255, 255, 0.94))',
    textColor: 'currentColor',
    accentColor: '#1d4ed8',
  },
  {
    id: 'flat-modern',
    name: 'Nordic Minimal',
    tagline: 'Clean Equal-Earth card with porcelain mist & slate ink',
    projection: 'equal-earth',
    projectionLabel: 'Equal Earth',
    defaultScaleColors: ['#99f6e4', '#0f766e'],
    swatches: ['#f8fafc', '#e6eff6', '#5eead4', '#0f766e'],
    isDarkCard: false,
    cardBg: '#f8fafc',
    cardBorder: '#dbe4ee',
    ocean1: '#eef5fb',
    ocean2: '#e2edf7',
    sphereStroke: 'rgba(100, 116, 139, 0.25)',
    graticule: 'rgba(100, 116, 139, 0.11)',
    equator: 'rgba(15, 118, 110, 0.26)',
    land: '#ffffff',
    landActive: '#e2e8f0',
    border: '#cbd5e1',
    bubbleStroke: '#ffffff',
    legendBg: 'rgba(255, 255, 255, 0.96)',
    textColor: '#0f172a',
    accentColor: '#0f766e',
  },
  {
    id: 'night-radar',
    name: 'Midnight Radar',
    tagline: 'Dark telemetry globe with cyan coastlines & pulse rings',
    projection: 'natural-earth',
    projectionLabel: 'Natural Earth',
    defaultScaleColors: ['#0284c7', '#22d3ee'],
    swatches: ['#060d1b', '#0f213d', '#0284c7', '#22d3ee'],
    isDarkCard: true,
    cardBg: '#060d1b',
    cardBorder: '#1e3a5f',
    ocean1: '#0a1930',
    ocean2: '#050d1c',
    sphereStroke: 'rgba(56, 189, 248, 0.45)',
    graticule: 'rgba(56, 189, 248, 0.14)',
    equator: 'rgba(34, 211, 238, 0.34)',
    land: '#132744',
    landActive: '#1d3a63',
    border: '#254a78',
    bubbleStroke: '#060d1b',
    bubbleTextColor: '#04121f',
    legendBg: 'rgba(9, 21, 41, 0.92)',
    textColor: '#e0f2fe',
    accentColor: '#22d3ee',
    radarRings: true,
  },
  {
    id: 'vintage-parchment',
    name: 'Antique Parchment',
    tagline: 'Engraved vellum map with double frame & compass rose',
    projection: 'natural-earth',
    projectionLabel: 'Natural Earth',
    defaultScaleColors: ['#e7c89b', '#8c3b1b'],
    swatches: ['#f5ecda', '#e5d4b3', '#c87d4b', '#8c3b1b'],
    isDarkCard: false,
    cardBg: '#f6eedc',
    cardBorder: '#bfa67e',
    ocean1: '#ede0c4',
    ocean2: '#e1cfa9',
    sphereStroke: 'rgba(92, 64, 34, 0.55)',
    graticule: 'rgba(110, 79, 43, 0.18)',
    equator: 'rgba(140, 59, 27, 0.35)',
    land: '#faf4e6',
    landActive: '#efe2c6',
    border: '#b59970',
    bubbleStroke: '#faf4e6',
    legendBg: 'rgba(250, 244, 230, 0.95)',
    textColor: '#3b2816',
    accentColor: '#8c3b1b',
    fontFamily: "Georgia, 'Times New Roman', serif",
    compassRose: true,
    doubleBorder: true,
  },
  {
    id: 'blueprint-tech',
    name: 'Technical Blueprint',
    tagline: 'Equirectangular architectural drafting plate in cobalt',
    projection: 'equirectangular',
    projectionLabel: 'Equirectangular',
    defaultScaleColors: ['#38bdf8', '#facc15'],
    swatches: ['#0a254d', '#123a75', '#38bdf8', '#facc15'],
    isDarkCard: true,
    cardBg: '#0a254d',
    cardBorder: '#3b82f6',
    ocean1: '#0e3166',
    ocean2: '#09224a',
    sphereStroke: 'rgba(147, 197, 253, 0.72)',
    graticule: 'rgba(147, 197, 253, 0.24)',
    equator: 'rgba(250, 204, 21, 0.45)',
    land: '#144180',
    landActive: '#1c529e',
    border: '#7dd3fc',
    bubbleStroke: '#0a254d',
    bubbleTextColor: '#071c3a',
    legendBg: 'rgba(9, 31, 66, 0.92)',
    textColor: '#e0f2fe',
    accentColor: '#38bdf8',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    blueprintGrid: true,
  },
  {
    id: 'topographic-relief',
    name: 'Emerald Relief',
    tagline: 'Equal-Earth bathymetric coastline halo & mineral land',
    projection: 'equal-earth',
    projectionLabel: 'Equal Earth',
    defaultScaleColors: ['#86efac', '#166534'],
    swatches: ['#d6ece8', '#eef3ea', '#34d399', '#166534'],
    isDarkCard: false,
    cardBg: '#f2f7f5',
    cardBorder: '#b7d4cc',
    ocean1: '#d2eae7',
    ocean2: '#b6dcd8',
    sphereStroke: 'rgba(22, 101, 52, 0.35)',
    graticule: 'rgba(15, 118, 110, 0.14)',
    equator: 'rgba(22, 101, 52, 0.28)',
    land: '#eff4ec',
    landActive: '#dce9dc',
    border: '#8ab09d',
    bubbleStroke: '#ffffff',
    legendBg: 'rgba(248, 252, 250, 0.95)',
    textColor: '#123026',
    accentColor: '#166534',
    bathymetryHalo: true,
  },
  {
    id: 'dotted-matrix',
    name: 'Dotted Matrix',
    tagline: 'Editorial halftone dot-pattern continents on warm paper',
    projection: 'equirectangular',
    projectionLabel: 'Equirectangular',
    defaultScaleColors: ['#fda4af', '#be123c'],
    swatches: ['#faf8f5', '#cbd5e1', '#fb7185', '#be123c'],
    isDarkCard: false,
    cardBg: '#faf8f5',
    cardBorder: '#dfd8cd',
    ocean1: '#f5f2ec',
    ocean2: '#eee9df',
    sphereStroke: 'rgba(71, 85, 105, 0.25)',
    graticule: 'rgba(100, 116, 139, 0.12)',
    equator: 'rgba(190, 18, 60, 0.25)',
    land: '#d4dbe4',
    landActive: '#cbd5e1',
    border: '#94a3b8',
    bubbleStroke: '#ffffff',
    legendBg: 'rgba(255, 255, 255, 0.95)',
    textColor: '#1e293b',
    accentColor: '#be123c',
    dottedPattern: true,
  },
  {
    id: 'gold-luxury',
    name: 'Obsidian & Gold',
    tagline: 'Matte obsidian card with champagne gold vector borders',
    projection: 'natural-earth',
    projectionLabel: 'Natural Earth',
    defaultScaleColors: ['#b45309', '#fbbf24'],
    swatches: ['#111113', '#222126', '#d97706', '#fbbf24'],
    isDarkCard: true,
    cardBg: '#111113',
    cardBorder: '#785a28',
    ocean1: '#18181c',
    ocean2: '#0d0d10',
    sphereStroke: 'rgba(245, 198, 92, 0.5)',
    graticule: 'rgba(245, 198, 92, 0.14)',
    equator: 'rgba(251, 191, 36, 0.34)',
    land: '#26242b',
    landActive: '#36323c',
    border: '#8c6d32',
    bubbleStroke: '#111113',
    bubbleTextColor: '#171207',
    legendBg: 'rgba(24, 23, 28, 0.94)',
    textColor: '#f5e6c8',
    accentColor: '#fbbf24',
    fontFamily: "Georgia, 'Times New Roman', serif",
    doubleBorder: true,
  },
];

export function getWorldMapStylePreset(styleId?: WorldMapStyleId | string): WorldMapStylePreset {
  return WORLD_MAP_STYLE_PRESETS.find((p) => p.id === styleId) || WORLD_MAP_STYLE_PRESETS[0];
}

export const ADVANCED_CHART_PALETTE = [
  '#2563eb',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#e11d48',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
  '#6366f1',
  '#ec4899',
];

import { isUiArcSvgChartType, renderUiArcChartSvg } from './uiArcCharts';

export { isUiArcSvgChartType, renderUiArcChartSvg };

export function isAdvancedChartType(type: ChartBlockType | string | undefined): boolean {
  return type === 'sankey' || type === 'chord' || type === 'worldmap';
}

export function isAnySvgChartType(type: ChartBlockType | string | undefined): boolean {
  return isAdvancedChartType(type) || isUiArcSvgChartType(type);
}

export const DEFAULT_SANKEY_LINKS: SankeyLinkItem[] = [
  { id: 'sk-1', source: 'Organic Search', target: 'Articles', value: 48, color: '#2563eb' },
  { id: 'sk-2', source: 'Organic Search', target: 'Documentation', value: 24, color: '#3b82f6' },
  { id: 'sk-3', source: 'Direct & RSS', target: 'Articles', value: 30, color: '#0ea5e9' },
  { id: 'sk-4', source: 'Newsletter', target: 'Articles', value: 22, color: '#10b981' },
  { id: 'sk-5', source: 'Newsletter', target: 'Store Catalog', value: 18, color: '#14b8a6' },
  { id: 'sk-6', source: 'Articles', target: 'Subscribers', value: 56, color: '#6366f1' },
  { id: 'sk-7', source: 'Articles', target: 'Store Catalog', value: 32, color: '#8b5cf6' },
  { id: 'sk-8', source: 'Documentation', target: 'Subscribers', value: 19, color: '#f59e0b' },
  { id: 'sk-9', source: 'Store Catalog', target: 'Completed Orders', value: 38, color: '#e11d48' },
];

export const DEFAULT_CHORD_NODES: ChordNodeItem[] = [
  { id: 'ch-n0', label: 'Europe', color: '#2563eb' },
  { id: 'ch-n1', label: 'North America', color: '#10b981' },
  { id: 'ch-n2', label: 'Asia-Pacific', color: '#f59e0b' },
  { id: 'ch-n3', label: 'Latin America', color: '#e11d48' },
  { id: 'ch-n4', label: 'Middle East & Africa', color: '#8b5cf6' },
];

export const DEFAULT_CHORD_LINKS: ChordLinkItem[] = [
  { id: 'ch-l1', source: 0, target: 1, value: 42 },
  { id: 'ch-l2', source: 0, target: 2, value: 28 },
  { id: 'ch-l3', source: 0, target: 4, value: 19 },
  { id: 'ch-l4', source: 1, target: 2, value: 36 },
  { id: 'ch-l5', source: 1, target: 3, value: 25 },
  { id: 'ch-l6', source: 2, target: 4, value: 16 },
  { id: 'ch-l7', source: 3, target: 0, value: 14 },
  { id: 'ch-l8', source: 2, target: 3, value: 11 },
];

/**
 * Real Natural Earth 1:110m vector world map regions projected with Natural Earth (960x500).
 * Covers ~175 countries & territories with authentic coastlines and mainland bubble centroids.
 */
export const WORLD_MAP_REGIONS: WorldMapRegionDef[] = getCompiledWorldAtlas('natural-earth').regions;

export const DEFAULT_WORLDMAP_DATA: WorldMapDatum[] = [
  { id: 'wm-1', code: 'US', name: 'United States', value: 92, note: 'Primary readership hub' },
  { id: 'wm-2', code: 'FR', name: 'France', value: 78, note: 'Strong editorial growth' },
  { id: 'wm-3', code: 'DE', name: 'Germany', value: 74, note: 'High technical adoption' },
  { id: 'wm-4', code: 'GB', name: 'United Kingdom', value: 69, note: 'Active studio network' },
  { id: 'wm-5', code: 'JP', name: 'Japan', value: 64, note: 'Design & print community' },
  { id: 'wm-6', code: 'CA', name: 'Canada', value: 58, note: 'Steady subscriber base' },
  { id: 'wm-7', code: 'BR', name: 'Brazil', value: 51, note: 'Fastest emerging region' },
  { id: 'wm-8', code: 'AU', name: 'Australia', value: 46, note: 'APAC studio partners' },
  { id: 'wm-9', code: 'IN', name: 'India', value: 62, note: 'Developer ecosystem' },
  { id: 'wm-10', code: 'CH', name: 'Switzerland', value: 84, note: 'Headquarters region' },
];

function parseHexColor(hex: string, fallback: [number, number, number]): [number, number, number] {
  const clean = (hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  return fallback;
}

function interpolateHex(lowHex: string, highHex: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  const [r1, g1, b1] = parseHexColor(lowHex, [191, 219, 254]);
  const [r2, g2, b2] = parseHexColor(highHex, [29, 78, 216]);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function getReadableTextOnHex(hex: string): string {
  const [r, g, b] = parseHexColor(hex, [29, 78, 216]);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.62 ? '#0f172a' : '#ffffff';
}

/**
 * Pure SVG Sankey Diagram renderer.
 * Cycle-safe topological column assignment, proportional node bars, smooth cubic-Bezier ribbons.
 */
export function renderSankeyChartSvg(config: ChartBlockConfig): string {
  const W = 760;
  const H = Math.max(260, Math.min(540, Number(config.heightPx) || 340));
  const rawLinks = (config.sankeyLinks && config.sankeyLinks.length > 0
    ? config.sankeyLinks
    : DEFAULT_SANKEY_LINKS
  )
    .map((l) => ({
      source: String(l.source || '').trim(),
      target: String(l.target || '').trim(),
      value: Math.max(0.1, Number(l.value) || 0),
      color: l.color ? sanitizeCssColor(l.color, '#2563eb') : '',
    }))
    .filter((l) => l.source && l.target && l.source !== l.target && l.value > 0);

  if (rawLinks.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Sankey Chart')}"><text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="13" fill="currentColor" opacity="0.6">Add at least one flow link (source → target) to render the Sankey diagram.</text></svg>`;
  }

  // Collect unique nodes in insertion order
  const nodeNames: string[] = [];
  const addNode = (name: string) => {
    if (!nodeNames.includes(name)) nodeNames.push(name);
  };
  for (const l of rawLinks) {
    addNode(l.source);
    addNode(l.target);
  }

  // Cycle-safe column assignment (relaxed longest path capped at nodeNames.length - 1)
  const colByNode = new Map<string, number>();
  nodeNames.forEach((n) => colByNode.set(n, 0));
  const maxIter = Math.max(1, nodeNames.length);
  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    for (const l of rawLinks) {
      const sCol = colByNode.get(l.source) ?? 0;
      const tCol = colByNode.get(l.target) ?? 0;
      if (tCol <= sCol && sCol + 1 < maxIter) {
        colByNode.set(l.target, sCol + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }

  // Push pure sink nodes (zero outgoing) to the rightmost column for balanced readability
  const hasOutgoing = new Set(rawLinks.map((l) => l.source));
  const maxCol = Math.max(1, ...Array.from(colByNode.values()));
  nodeNames.forEach((n) => {
    if (!hasOutgoing.has(n)) colByNode.set(n, maxCol);
  });

  // Compute node totals = max(incoming, outgoing)
  const inSum = new Map<string, number>();
  const outSum = new Map<string, number>();
  for (const l of rawLinks) {
    outSum.set(l.source, (outSum.get(l.source) || 0) + l.value);
    inSum.set(l.target, (inSum.get(l.target) || 0) + l.value);
  }
  const nodeVal = new Map<string, number>();
  nodeNames.forEach((n) => {
    nodeVal.set(n, Math.max(inSum.get(n) || 0, outSum.get(n) || 0, 1));
  });

  // Group nodes by column
  const columns: string[][] = Array.from({ length: maxCol + 1 }, () => []);
  nodeNames.forEach((n) => {
    const c = Math.min(maxCol, Math.max(0, colByNode.get(n) ?? 0));
    columns[c].push(n);
  });

  const padX = 116;
  const padT = 28;
  const padB = 24;
  const nodeW = 16;
  const nodeGap = 14;
  const usableH = H - padT - padB;
  const usableW = W - padX * 2 - nodeW;

  // Choose a single uniform vertical scale across all columns so flow widths match accurately
  let pxPerUnit = Infinity;
  for (const col of columns) {
    if (col.length === 0) continue;
    const colTotal = col.reduce((s, n) => s + (nodeVal.get(n) || 1), 0);
    const avail = Math.max(40, usableH - nodeGap * Math.max(0, col.length - 1));
    pxPerUnit = Math.min(pxPerUnit, avail / Math.max(1, colTotal));
  }
  if (!Number.isFinite(pxPerUnit) || pxPerUnit <= 0) pxPerUnit = 1;

  interface NodeBox {
    name: string;
    col: number;
    x: number;
    y: number;
    h: number;
    val: number;
    color: string;
    outOffset: number;
    inOffset: number;
  }

  const nodeMap = new Map<string, NodeBox>();
  columns.forEach((col, cIdx) => {
    const totalColH =
      col.reduce((s, n) => s + Math.max(10, (nodeVal.get(n) || 1) * pxPerUnit), 0) +
      nodeGap * Math.max(0, col.length - 1);
    let cursorY = padT + Math.max(0, (usableH - totalColH) / 2);
    const x = padX + (maxCol > 0 ? (cIdx / maxCol) * usableW : usableW / 2);

    col.forEach((name) => {
      const idx = nodeNames.indexOf(name);
      const val = nodeVal.get(name) || 1;
      const h = Math.max(10, val * pxPerUnit);
      nodeMap.set(name, {
        name,
        col: cIdx,
        x,
        y: cursorY,
        h,
        val,
        color: ADVANCED_CHART_PALETTE[idx % ADVANCED_CHART_PALETTE.length],
        outOffset: 0,
        inOffset: 0,
      });
      cursorY += h + nodeGap;
    });
  });

  // Sort links by target y to reduce crossings
  const sortedLinks = [...rawLinks].sort((a, b) => {
    const aT = nodeMap.get(a.target)?.y ?? 0;
    const bT = nodeMap.get(b.target)?.y ?? 0;
    return aT - bT;
  });

  const parts: string[] = [];

  // Draw ribbons first
  for (const link of sortedLinks) {
    const src = nodeMap.get(link.source);
    const tgt = nodeMap.get(link.target);
    if (!src || !tgt) continue;
    const thickness = Math.max(2, link.value * pxPerUnit);
    const sy0 = src.y + Math.min(src.h - thickness, src.outOffset);
    const ty0 = tgt.y + Math.min(tgt.h - thickness, tgt.inOffset);
    src.outOffset += thickness;
    tgt.inOffset += thickness;

    const x0 = src.x + nodeW;
    const x1 = tgt.x;
    const mx = (x0 + x1) / 2;
    const sy1 = sy0 + thickness;
    const ty1 = ty0 + thickness;
    const fill = link.color || src.color;
    const tip = `${link.source} → ${link.target}: ${link.value}`;

    const d = `M ${x0.toFixed(1)} ${sy0.toFixed(1)} C ${mx.toFixed(1)} ${sy0.toFixed(1)}, ${mx.toFixed(1)} ${ty0.toFixed(1)}, ${x1.toFixed(1)} ${ty0.toFixed(1)} L ${x1.toFixed(1)} ${ty1.toFixed(1)} C ${mx.toFixed(1)} ${ty1.toFixed(1)}, ${mx.toFixed(1)} ${sy1.toFixed(1)}, ${x0.toFixed(1)} ${sy1.toFixed(1)} Z`;
    parts.push(
      `<path class="vsl-sankey-link" d="${d}" fill="${escapeHtml(fill)}" fill-opacity="0.34" stroke="${escapeHtml(fill)}" stroke-opacity="0.45" stroke-width="0.6" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></path>`
    );
  }

  // Draw nodes & crisp labels
  nodeMap.forEach((n) => {
    const tip = `${n.name}: ${Math.round(n.val * 100) / 100}`;
    parts.push(
      `<rect class="vsl-sankey-node" x="${n.x.toFixed(1)}" y="${n.y.toFixed(1)}" width="${nodeW}" height="${n.h.toFixed(1)}" rx="3.5" fill="${escapeHtml(n.color)}" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></rect>`
    );

    const isLeftEdge = n.col === 0;
    const isRightEdge = n.col === maxCol;
    const labelX = isLeftEdge
      ? n.x - 8
      : isRightEdge
        ? n.x + nodeW + 8
        : n.x + nodeW / 2;
    const anchor = isLeftEdge ? 'end' : isRightEdge ? 'start' : 'middle';
    const labelY = isLeftEdge || isRightEdge ? n.y + n.h / 2 + 4 : n.y - 6;

    parts.push(
      `<text class="vsl-sankey-label" x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="${anchor}" font-size="11.5" font-weight="600" fill="currentColor" paint-order="stroke" stroke="var(--surface, #ffffff)" stroke-width="3.5" stroke-linejoin="round">${escapeHtml(n.name)}</text>`
    );
    if (isLeftEdge || isRightEdge) {
      parts.push(
        `<text x="${labelX.toFixed(1)}" y="${(labelY + 13).toFixed(1)}" text-anchor="${anchor}" font-size="10" fill="currentColor" opacity="0.68">${Math.round(n.val * 100) / 100}</text>`
      );
    }
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Sankey Flow Diagram')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

/**
 * Pure SVG Chord Diagram renderer.
 * Draws proportional outer arcs and smooth quadratic-Bezier center chords with radial labels.
 */
export function renderChordChartSvg(config: ChartBlockConfig): string {
  const W = 680;
  const H = Math.max(300, Math.min(520, Number(config.heightPx) || 380));
  const nodes = (config.chordNodes && config.chordNodes.length >= 2
    ? config.chordNodes
    : DEFAULT_CHORD_NODES
  ).map((n, i) => ({
    label: String(n.label || `Node ${i + 1}`).trim(),
    color: sanitizeCssColor(n.color, ADVANCED_CHART_PALETTE[i % ADVANCED_CHART_PALETTE.length]),
  }));

  const links = (config.chordLinks && config.chordLinks.length > 0
    ? config.chordLinks
    : DEFAULT_CHORD_LINKS
  )
    .map((l) => ({
      source: Math.floor(Number(l.source)),
      target: Math.floor(Number(l.target)),
      value: Math.max(0, Number(l.value) || 0),
    }))
    .filter(
      (l) =>
        l.source >= 0 &&
        l.target >= 0 &&
        l.source < nodes.length &&
        l.target < nodes.length &&
        l.value > 0
    );

  if (links.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Chord Diagram')}"><text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="13" fill="currentColor" opacity="0.6">Add chord links between nodes to render the Chord diagram.</text></svg>`;
  }

  const cx = W / 2;
  const cy = H / 2;
  const outerR = Math.min(W * 0.34, H * 0.38);
  const innerR = outerR - 16;
  const ribbonR = innerR - 3;

  // Total flow touched by each node
  const totals = new Array<number>(nodes.length).fill(0);
  for (const l of links) {
    totals[l.source] += l.value;
    if (l.target !== l.source) totals[l.target] += l.value;
  }
  const grandTotal = totals.reduce((s, v) => s + v, 0) || 1;
  const gapAngle = 0.055;
  const totalArcAngle = Math.max(0.5, Math.PI * 2 - gapAngle * nodes.length);

  interface ArcSpec {
    start: number;
    end: number;
    cursor: number;
    total: number;
    color: string;
    label: string;
  }

  const arcs: ArcSpec[] = [];
  let cursorAngle = -Math.PI / 2;
  nodes.forEach((n, idx) => {
    const share = (totals[idx] || grandTotal * 0.04) / grandTotal;
    const span = Math.max(0.08, share * totalArcAngle);
    arcs.push({
      start: cursorAngle,
      end: cursorAngle + span,
      cursor: cursorAngle,
      total: Math.max(1, totals[idx]),
      color: n.color,
      label: n.label,
    });
    cursorAngle += span + gapAngle;
  });

  const polar = (r: number, a: number) => ({
    x: cx + r * Math.cos(a),
    y: cy + r * Math.sin(a),
  });

  const parts: string[] = [];

  // Subtle center reference ring
  parts.push(
    `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(ribbonR - 1).toFixed(1)}" fill="none" stroke="currentColor" stroke-opacity="0.06" stroke-width="1" />`
  );

  // Draw chord ribbons
  for (const link of links) {
    const srcArc = arcs[link.source];
    const tgtArc = arcs[link.target];
    if (!srcArc || !tgtArc) continue;

    const srcSpan = ((srcArc.end - srcArc.start) * link.value) / srcArc.total;
    const sa0 = srcArc.cursor;
    const sa1 = Math.min(srcArc.end, sa0 + srcSpan);
    srcArc.cursor = sa1;

    let ta0: number;
    let ta1: number;
    if (link.source === link.target) {
      ta0 = sa0;
      ta1 = sa1;
    } else {
      const tgtSpan = ((tgtArc.end - tgtArc.start) * link.value) / tgtArc.total;
      ta0 = tgtArc.cursor;
      ta1 = Math.min(tgtArc.end, ta0 + tgtSpan);
      tgtArc.cursor = ta1;
    }

    const p1 = polar(ribbonR, sa0);
    const p2 = polar(ribbonR, sa1);
    const p3 = polar(ribbonR, ta0);
    const p4 = polar(ribbonR, ta1);
    const sLarge = sa1 - sa0 > Math.PI ? 1 : 0;
    const tLarge = ta1 - ta0 > Math.PI ? 1 : 0;

    const d = [
      `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
      `A ${ribbonR.toFixed(1)} ${ribbonR.toFixed(1)} 0 ${sLarge} 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
      `Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`,
      `A ${ribbonR.toFixed(1)} ${ribbonR.toFixed(1)} 0 ${tLarge} 1 ${p4.x.toFixed(1)} ${p4.y.toFixed(1)}`,
      `Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
      'Z',
    ].join(' ');

    const tip = `${srcArc.label} ↔ ${tgtArc.label}: ${link.value}`;
    parts.push(
      `<path class="vsl-chord-ribbon" d="${d}" fill="${escapeHtml(srcArc.color)}" fill-opacity="0.36" stroke="${escapeHtml(srcArc.color)}" stroke-opacity="0.55" stroke-width="0.7" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></path>`
    );
  }

  // Draw outer arcs & radial labels
  arcs.forEach((arc) => {
    const o1 = polar(outerR, arc.start);
    const o2 = polar(outerR, arc.end);
    const i1 = polar(innerR, arc.end);
    const i2 = polar(innerR, arc.start);
    const large = arc.end - arc.start > Math.PI ? 1 : 0;
    const d = [
      `M ${o1.x.toFixed(1)} ${o1.y.toFixed(1)}`,
      `A ${outerR.toFixed(1)} ${outerR.toFixed(1)} 0 ${large} 1 ${o2.x.toFixed(1)} ${o2.y.toFixed(1)}`,
      `L ${i1.x.toFixed(1)} ${i1.y.toFixed(1)}`,
      `A ${innerR.toFixed(1)} ${innerR.toFixed(1)} 0 ${large} 0 ${i2.x.toFixed(1)} ${i2.y.toFixed(1)}`,
      'Z',
    ].join(' ');

    const tip = `${arc.label}: total flow ${Math.round(arc.total * 100) / 100}`;
    parts.push(
      `<path class="vsl-chord-arc" d="${d}" fill="${escapeHtml(arc.color)}" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></path>`
    );

    const mid = (arc.start + arc.end) / 2;
    const lblPos = polar(outerR + 16, mid);
    const cosA = Math.cos(mid);
    const anchor = Math.abs(cosA) < 0.2 ? 'middle' : cosA > 0 ? 'start' : 'end';
    parts.push(
      `<text x="${lblPos.x.toFixed(1)}" y="${(lblPos.y + 4).toFixed(1)}" text-anchor="${anchor}" font-size="11.5" font-weight="600" fill="currentColor">${escapeHtml(arc.label)}</text>`
    );
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'Chord Diagram')}" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
}

function formatStatNum(val: number): string {
  if (!Number.isFinite(val)) return '0';
  if (Math.abs(val) >= 1000) {
    return Math.round(val).toLocaleString('en-US');
  }
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

/**
 * Pure SVG World / Continent / Country Map Visualization renderer backed by Natural Earth 1:110m vector cartography.
 * Supports:
 * - 3 geographic scopes: Full World, Continent Focus (7 continents), Single Country Focus (175+ countries)
 * - 8 curated cartographic card designs across real d3-geo projections
 * - 6 statistical visualization modes: Choropleth, Bubbles, Combined, Geo Vertical Bars, Density Heatmap, Ranked Top-N
 * - Optional Statistical Summary Strip (Total, Mean, Median, Peak Territory, Coverage)
 */
export function renderWorldMapChartSvg(config: ChartBlockConfig): string {
  const stylePreset = getWorldMapStylePreset(config.worldMapStyle);
  const scope = config.worldMapScope || 'world';
  const continent = config.worldMapContinent || 'Europe';
  const countryCode = String(config.worldMapCountry || 'FR').trim().toUpperCase();
  const showStats = config.worldMapShowStats !== false;

  const atlas = getCompiledScopedAtlas({
    projectionId: stylePreset.projection,
    scope,
    continent,
    countryCode,
  });
  const W = atlas.width;
  const baseH = atlas.height;
  const H = showStats ? baseH + 56 : baseH;
  const mode: WorldMapDisplayMode = config.worldMapMode || 'both';
  const lowColor = sanitizeCssColor(
    config.worldMapScaleColors?.[0],
    stylePreset.defaultScaleColors[0]
  );
  const highColor = sanitizeCssColor(
    config.worldMapScaleColors?.[1],
    stylePreset.defaultScaleColors[1]
  );
  const unit = String(config.worldMapUnit || '').trim();

  const dataRows = (config.worldMapData && config.worldMapData.length > 0
    ? config.worldMapData
    : DEFAULT_WORLDMAP_DATA
  ).map((d) => ({
    code: String(d.code || '').trim().toUpperCase(),
    name: String(d.name || '').trim(),
    value: Math.max(0, Number(d.value) || 0),
    color: d.color ? sanitizeCssColor(d.color, '') : '',
    note: String(d.note || '').trim(),
  }));

  const byCode = new Map<string, (typeof dataRows)[number]>();
  for (const row of dataRows) {
    if (row.code) byCode.set(row.code, row);
  }

  // Filter statistics to visible focused regions when scoped to a continent or country (with graceful fallback)
  const focusedCodeSet = new Set(
    atlas.regions.filter((r) => r.isFocused !== false).map((r) => r.code)
  );
  const scopedStats = computeWorldMapStats(
    dataRows.map((d) => ({
      code: d.code,
      name: d.name || atlas.byCode.get(d.code)?.name || d.code,
      value: d.value,
    })),
    scope === 'world' ? undefined : focusedCodeSet
  );

  const values = dataRows.map((d) => d.value);
  const minVal = values.length ? Math.min(...values) : 0;
  const maxVal = values.length ? Math.max(...values, 1) : 100;
  const span = Math.max(0.0001, maxVal - minVal);

  // Deterministic per-chart ID hash so multiple maps on one page never collide on SVG defs
  const hashSeed = Array.from(
    `${config.title || ''}|${stylePreset.id}|${scope}|${atlas.focusKey}|${lowColor}|${highColor}|${mode}|${dataRows.length}`
  ).reduce((acc, ch) => ((acc * 31 + ch.charCodeAt(0)) >>> 0), 7);
  const uid = hashSeed.toString(36);
  const oceanGradId = `vsl-wm-ocean-${uid}`;
  const clipId = `vsl-wm-clip-${uid}`;
  const shadowId = `vsl-wm-landshadow-${uid}`;
  const scaleGradId = `vsl-wm-grad-${uid}`;
  const dotPatId = `vsl-wm-dots-${uid}`;
  const bpPatId = `vsl-wm-bp-${uid}`;
  const heatGradId = `vsl-wm-heat-${uid}`;

  const parts: string[] = [];

  const oceanStop1Attr = stylePreset.adaptiveTheme
    ? `style="stop-color:${stylePreset.ocean1}"`
    : `stop-color="${escapeHtml(stylePreset.ocean1)}"`;
  const oceanStop2Attr = stylePreset.adaptiveTheme
    ? `style="stop-color:${stylePreset.ocean2}"`
    : `stop-color="${escapeHtml(stylePreset.ocean2)}"`;

  let extraDefs = '';
  if (stylePreset.dottedPattern) {
    extraDefs +=
      `<pattern id="${dotPatId}" width="5" height="5" patternUnits="userSpaceOnUse">` +
        `<rect width="5" height="5" fill="${escapeHtml(stylePreset.ocean1)}" fill-opacity="0.35" />` +
        `<circle cx="2.5" cy="2.5" r="1.55" fill="#94a3b8" />` +
      `</pattern>`;
  }
  if (stylePreset.blueprintGrid) {
    extraDefs +=
      `<pattern id="${bpPatId}" width="24" height="24" patternUnits="userSpaceOnUse">` +
        `<path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(147, 197, 253, 0.14)" stroke-width="0.6" />` +
      `</pattern>`;
  }
  if (mode === 'heatmap') {
    const midHeat = interpolateHex(lowColor, highColor, 0.55);
    extraDefs +=
      `<radialGradient id="${heatGradId}" cx="50%" cy="50%" r="50%">` +
        `<stop offset="0%" stop-color="${escapeHtml(highColor)}" stop-opacity="0.92" />` +
        `<stop offset="42%" stop-color="${escapeHtml(midHeat)}" stop-opacity="0.58" />` +
        `<stop offset="75%" stop-color="${escapeHtml(lowColor)}" stop-opacity="0.22" />` +
        `<stop offset="100%" stop-color="${escapeHtml(lowColor)}" stop-opacity="0" />` +
      `</radialGradient>`;
  }

  parts.push(
    `<defs>` +
      `<linearGradient id="${oceanGradId}" x1="0%" y1="0%" x2="0%" y2="100%">` +
        `<stop offset="0%" ${oceanStop1Attr} />` +
        `<stop offset="100%" ${oceanStop2Attr} />` +
      `</linearGradient>` +
      `<clipPath id="${clipId}"><path d="${atlas.spherePath}" /></clipPath>` +
      `<filter id="${shadowId}" x="-2%" y="-2%" width="104%" height="106%">` +
        `<feDropShadow dx="0" dy="1" stdDeviation="1.2" flood-color="#0f172a" flood-opacity="${stylePreset.isDarkCard ? '0.38' : '0.13'}" />` +
      `</filter>` +
      `<linearGradient id="${scaleGradId}" x1="0%" y1="0%" x2="100%" y2="0%">` +
        `<stop offset="0%" stop-color="${escapeHtml(lowColor)}" />` +
        `<stop offset="100%" stop-color="${escapeHtml(highColor)}" />` +
      `</linearGradient>` +
      extraDefs +
    `</defs>`
  );

  // 0. Card Background Plate
  if (!stylePreset.adaptiveTheme) {
    parts.push(
      `<rect class="vsl-worldmap-card-bg" x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="${escapeHtml(stylePreset.cardBg)}" stroke="${escapeHtml(stylePreset.cardBorder)}" stroke-width="1.2" />`
    );
    if (stylePreset.doubleBorder) {
      parts.push(
        `<rect x="7" y="7" width="${W - 14}" height="${H - 14}" rx="10" fill="none" stroke="${escapeHtml(stylePreset.cardBorder)}" stroke-opacity="0.55" stroke-width="0.8" pointer-events="none" />`
      );
    }
    if (stylePreset.blueprintGrid) {
      parts.push(
        `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="url(#${bpPatId})" pointer-events="none" />`
      );
    }
  }

  // 1. Ocean Sphere or Regional Cartographic Frame
  parts.push(
    `<path class="vsl-worldmap-sphere" d="${atlas.spherePath}" fill="url(#${oceanGradId})" />`
  );

  // 2. Graticule & Equator clipped inside frame
  parts.push(
    `<g clip-path="url(#${clipId})">` +
      `<path class="vsl-worldmap-graticule" d="${atlas.graticulePath}" fill="none" stroke="${stylePreset.graticule}" stroke-width="${stylePreset.blueprintGrid ? '0.7' : '0.55'}" />` +
      `<path class="vsl-worldmap-equator" d="${atlas.equatorPath}" fill="none" stroke="${stylePreset.equator}" stroke-width="0.8" stroke-dasharray="4 4" />` +
    `</g>`
  );

  // 2b. Optional Bathymetric Coastline Halo (Emerald Relief)
  if (stylePreset.bathymetryHalo) {
    const haloPaths = atlas.regions
      .filter((r) => scope === 'world' || r.isFocused !== false)
      .map((region) => `<path d="${region.path}" fill="none" stroke="#99d1c9" stroke-width="4.2" stroke-linejoin="round" stroke-opacity="0.52" />`)
      .join('');
    parts.push(`<g clip-path="url(#${clipId})" pointer-events="none">${haloPaths}</g>`);
  }

  // 3. Country Polygons with geographic context dimming for continent/country focus modes
  const isChoroplethMode = mode === 'choropleth' || mode === 'both' || mode === 'ranked';
  const contextLandPaths: string[] = [];
  const focusedLandPaths: string[] = [];

  for (const region of atlas.regions) {
    const isFocused = region.isFocused !== false;
    const datum = byCode.get(region.code);
    const ratio = datum ? (maxVal === minVal ? 0.72 : (datum.value - minVal) / span) : 0;

    let fillAttr = stylePreset.dottedPattern ? `url(#${dotPatId})` : stylePreset.land;
    let fillOp = isFocused ? '1' : '0.42';

    if (isFocused) {
      if (datum && isChoroplethMode) {
        fillAttr = datum.color || interpolateHex(lowColor, highColor, ratio);
        fillOp = stylePreset.dottedPattern ? '0.88' : '0.94';
      } else if (scope === 'country' && !datum) {
        fillAttr = interpolateHex(lowColor, highColor, 0.45);
        fillOp = '0.78';
      } else if (datum && (mode === 'bubbles' || mode === 'bars' || mode === 'heatmap')) {
        fillAttr = stylePreset.landActive;
        fillOp = '1';
      }
    }

    const displayName = datum?.name || region.name;
    const tip = datum
      ? `${displayName} (${region.code}): ${datum.value}${unit ? ' ' + unit : ''}${datum.note ? ' — ' + datum.note : ''}`
      : `${region.name} (${region.code}): No data`;

    const strokeColor =
      scope === 'country' && isFocused ? stylePreset.accentColor : stylePreset.border;
    const strokeW =
      scope === 'country' && isFocused
        ? '1.9'
        : !isFocused
          ? '0.45'
          : datum
            ? '0.95'
            : stylePreset.blueprintGrid
              ? '0.75'
              : '0.65';

    const pathMarkup =
      `<path class="vsl-worldmap-region${datum ? ' has-data' : ''}${isFocused ? ' is-focused' : ' is-context'}" data-country="${escapeHtml(region.code)}" d="${region.path}" fill="${escapeHtml(fillAttr)}" fill-opacity="${fillOp}" stroke="${escapeHtml(strokeColor)}" stroke-width="${strokeW}" stroke-linejoin="round" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></path>`;

    if (isFocused) {
      focusedLandPaths.push(pathMarkup);
    } else {
      contextLandPaths.push(pathMarkup);
    }
  }

  const landFilterAttr =
    stylePreset.dottedPattern || stylePreset.blueprintGrid ? '' : ` filter="url(#${shadowId})"`;

  if (contextLandPaths.length > 0) {
    parts.push(
      `<g class="vsl-worldmap-context-land" clip-path="url(#${clipId})">${contextLandPaths.join('')}</g>`
    );
  }
  // 3a. Soft coastal & border halo around focused country in single-country focus mode
  if (scope === 'country') {
    const focusedRegion = atlas.byCode.get(countryCode);
    if (focusedRegion) {
      parts.push(
        `<g class="vsl-worldmap-country-halo" clip-path="url(#${clipId})" pointer-events="none">` +
          `<path d="${focusedRegion.path}" fill="none" stroke="${escapeHtml(stylePreset.accentColor)}" stroke-opacity="0.22" stroke-width="5.2" stroke-linejoin="round" />` +
        `</g>`
      );
    }
  }
  parts.push(
    `<g class="vsl-worldmap-land" clip-path="url(#${clipId})"${landFilterAttr}>${focusedLandPaths.join('')}</g>`
  );

  // 3a2. Muted Neighbor Country Labels for clean geographic orientation in Country Focus mode
  if (scope === 'country' && atlas.neighborLabels.length > 0) {
    const neighborMarkup = atlas.neighborLabels
      .map(
        (n) =>
          `<text class="vsl-worldmap-neighbor-label" x="${n.x}" y="${n.y}" text-anchor="middle" font-size="8.6" font-weight="600" letter-spacing="0.45" fill="${escapeHtml(stylePreset.textColor)}" fill-opacity="0.46" paint-order="stroke" stroke="${escapeHtml(stylePreset.cardBg)}" stroke-opacity="0.72" stroke-width="2.4">${escapeHtml(n.name.toUpperCase())}</text>`
      )
      .join('');
    parts.push(
      `<g class="vsl-worldmap-neighbors" clip-path="url(#${clipId})" pointer-events="none">${neighborMarkup}</g>`
    );
  }

  // 3b. Scope Focus Badge (top-left inside frame for Continent / Country maps)
  if (scope !== 'world') {
    const scopeTag =
      scope === 'continent'
        ? `${atlas.focusLabel} · Continent Map`
        : `${atlas.focusLabel} (${countryCode}) · Country Focus`;
    const badgeW = Math.min(340, Math.max(156, scopeTag.length * 6.8 + 26));
    parts.push(
      `<g class="vsl-worldmap-scope-badge" pointer-events="none">` +
        `<rect x="36" y="28" width="${badgeW.toFixed(0)}" height="26" rx="7" fill="${stylePreset.legendBg}" stroke="${stylePreset.sphereStroke}" stroke-width="0.9" />` +
        `<circle cx="49" cy="41" r="3.6" fill="${escapeHtml(stylePreset.accentColor)}" />` +
        `<text x="60" y="44.5" font-size="10.5" font-weight="700" fill="${escapeHtml(stylePreset.textColor)}">${escapeHtml(scopeTag)}</text>` +
      `</g>`
    );
  }

  // Helper to get active plotted regions inside the current viewport
  const activePlottedRegions = atlas.regions
    .map((region) => {
      const datum = byCode.get(region.code);
      if (!datum) return null;
      if (scope !== 'world' && region.isFocused === false) return null;
      if (region.cx < 26 || region.cx > W - 26 || region.cy < 20 || region.cy > 458) return null;
      const ratio = maxVal === minVal ? 0.68 : (datum.value - minVal) / span;
      return { region, datum, ratio };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  // 4A. Density Heatmap Layer (clipped inside ocean/frame)
  if (mode === 'heatmap') {
    const heatParts: string[] = [];
    const pinParts: string[] = [];
    for (const item of activePlottedRegions) {
      const heatR = 26 + Math.sqrt(Math.max(0.05, item.ratio)) * 46;
      const op = (0.48 + item.ratio * 0.44).toFixed(2);
      const displayName = item.datum.name || item.region.name;
      const tip = `${displayName} (${item.region.code}): ${item.datum.value}${unit ? ' ' + unit : ''}${item.datum.note ? ' — ' + item.datum.note : ''}`;
      heatParts.push(
        `<circle cx="${item.region.cx}" cy="${item.region.cy}" r="${heatR.toFixed(1)}" fill="url(#${heatGradId})" opacity="${op}" pointer-events="none" />`
      );
      pinParts.push(
        `<circle class="vsl-worldmap-heat-pin" cx="${item.region.cx}" cy="${item.region.cy}" r="4.2" fill="${escapeHtml(highColor)}" stroke="${stylePreset.bubbleStroke}" stroke-width="1.3" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></circle>` +
        `<text x="${item.region.cx}" y="${(item.region.cy - 8).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${escapeHtml(stylePreset.textColor)}" paint-order="stroke" stroke="${escapeHtml(stylePreset.cardBg)}" stroke-width="2.4" pointer-events="none">${escapeHtml(String(item.datum.value))}</text>`
      );
    }
    parts.push(`<g class="vsl-worldmap-heatmap" clip-path="url(#${clipId})">${heatParts.join('')}</g>`);
    parts.push(`<g class="vsl-worldmap-heat-pins">${pinParts.join('')}</g>`);
  }

  // 4B. Geo Vertical Bars Layer (3D-styled metric columns rising from territories)
  if (mode === 'bars') {
    const sortedBars = [...activePlottedRegions].sort((a, b) => a.region.cy - b.region.cy);
    const barParts: string[] = [];
    for (const item of sortedBars) {
      const barH = 18 + Math.max(0, item.ratio) * 62;
      const barW = scope === 'country' ? 18 : scope === 'continent' ? 13 : 10;
      const bx = item.region.cx - barW / 2;
      const by = Math.max(24, item.region.cy - barH);
      const actualH = Math.max(12, item.region.cy - by);
      const fill = item.datum.color || interpolateHex(lowColor, highColor, Math.max(0.38, item.ratio));
      const displayName = item.datum.name || item.region.name;
      const tip = `${displayName} (${item.region.code}): ${item.datum.value}${unit ? ' ' + unit : ''}${item.datum.note ? ' — ' + item.datum.note : ''}`;
      barParts.push(
        `<g class="vsl-worldmap-bar" data-vsl-tip="${escapeHtml(tip)}">` +
          `<title>${escapeHtml(tip)}</title>` +
          `<ellipse cx="${item.region.cx}" cy="${item.region.cy}" rx="${(barW * 0.72).toFixed(1)}" ry="3.2" fill="#0f172a" fill-opacity="0.28" pointer-events="none" />` +
          `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW}" height="${actualH.toFixed(1)}" rx="3" fill="${escapeHtml(fill)}" stroke="${stylePreset.bubbleStroke}" stroke-width="1.1" />` +
          `<rect x="${(bx + barW * 0.62).toFixed(1)}" y="${(by + 1).toFixed(1)}" width="${(barW * 0.28).toFixed(1)}" height="${Math.max(4, actualH - 2).toFixed(1)}" rx="1.5" fill="#ffffff" fill-opacity="0.24" pointer-events="none" />` +
          `<text x="${item.region.cx}" y="${(by - 5).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" font-variant-numeric="tabular-nums" fill="${escapeHtml(stylePreset.textColor)}" paint-order="stroke" stroke="${escapeHtml(stylePreset.cardBg)}" stroke-width="2.6" pointer-events="none">${escapeHtml(String(item.datum.value))}</text>` +
        `</g>`
      );
    }
    parts.push(`<g class="vsl-worldmap-bars">${barParts.join('')}</g>`);
  }

  // Crisp outer sphere/frame hairline ring over edges
  parts.push(
    `<path d="${atlas.spherePath}" fill="none" stroke="${stylePreset.sphereStroke}" stroke-width="1.2" pointer-events="none" />`
  );

  // 3c. Optional Vintage Compass Rose
  if (stylePreset.compassRose) {
    const crx = mode === 'ranked' ? W - 266 : W - 66;
    const cry = baseH - 96;
    parts.push(
      `<g class="vsl-worldmap-compass" transform="translate(${crx}, ${cry})" opacity="0.72" pointer-events="none">` +
        `<circle cx="0" cy="0" r="22" fill="none" stroke="${escapeHtml(stylePreset.textColor)}" stroke-width="0.9" stroke-dasharray="2 2" />` +
        `<circle cx="0" cy="0" r="16" fill="none" stroke="${escapeHtml(stylePreset.textColor)}" stroke-width="0.7" />` +
        `<polygon points="0,-20 4,-4 0,-7 -4,-4" fill="${escapeHtml(stylePreset.accentColor)}" />` +
        `<polygon points="0,20 4,4 0,7 -4,4" fill="${escapeHtml(stylePreset.textColor)}" opacity="0.55" />` +
        `<polygon points="20,0 4,4 7,0 4,-4" fill="${escapeHtml(stylePreset.textColor)}" opacity="0.55" />` +
        `<polygon points="-20,0 -4,4 -7,0 -4,-4" fill="${escapeHtml(stylePreset.textColor)}" opacity="0.55" />` +
        `<circle cx="0" cy="0" r="2.2" fill="${escapeHtml(stylePreset.cardBg)}" stroke="${escapeHtml(stylePreset.textColor)}" stroke-width="1" />` +
        `<text x="0" y="-24" text-anchor="middle" font-size="8.5" font-weight="700" fill="${escapeHtml(stylePreset.textColor)}">N</text>` +
      `</g>`
    );
  }

  // 4C. Proportional Bubbles OR Ranked Top-N Medals Overlay (with anti-overlap relaxation)
  if (mode === 'bubbles' || mode === 'both' || mode === 'ranked') {
    const bubbles = activePlottedRegions
      .map((item) => {
        const r =
          mode === 'ranked'
            ? 10.5
            : (scope === 'country' ? 12 : 8) + Math.sqrt(Math.max(0, item.ratio)) * 5.8;
        return {
          ...item,
          r,
          origX: item.region.cx,
          origY: item.region.cy,
          x: item.region.cx,
          y: item.region.cy,
          rank: 0,
        };
      })
      .sort((a, b) => b.datum.value - a.datum.value);

    bubbles.forEach((b, idx) => {
      b.rank = idx + 1;
    });

    for (let iter = 0; iter < 12; iter++) {
      for (let i = 0; i < bubbles.length; i++) {
        for (let j = i + 1; j < bubbles.length; j++) {
          const a = bubbles[i];
          const b = bubbles[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r + 3.2;
          if (dist < minDist) {
            if (dist < 0.01) {
              dx = 1;
              dy = 0.4;
              dist = Math.hypot(dx, dy);
            }
            const push = (minDist - dist) * 0.52;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }
      for (const b of bubbles) {
        b.x = b.x * 0.94 + b.origX * 0.06;
        b.y = b.y * 0.94 + b.origY * 0.06;
        b.x = Math.max(36, Math.min(W - 36, b.x));
        b.y = Math.max(28, Math.min(448, b.y));
      }
    }

    const leaderParts: string[] = [];
    const bubbleParts: string[] = [];
    for (const b of bubbles) {
      const medalColor =
        mode === 'ranked'
          ? b.rank === 1
            ? '#f59e0b'
            : b.rank === 2
              ? '#64748b'
              : b.rank === 3
                ? '#b45309'
                : stylePreset.accentColor
          : b.datum.color || interpolateHex(lowColor, highColor, Math.max(0.42, b.ratio));

      const displayName = b.datum.name || b.region.name;
      const tip = `${mode === 'ranked' ? `#${b.rank} ` : ''}${displayName} (${b.region.code}): ${b.datum.value}${unit ? ' ' + unit : ''}${b.datum.note ? ' — ' + b.datum.note : ''}`;
      const bx = Number(b.x.toFixed(1));
      const by = Number(b.y.toFixed(1));
      const shift = Math.hypot(bx - b.origX, by - b.origY);

      if (shift > 4.5) {
        leaderParts.push(
          `<line x1="${b.origX}" y1="${b.origY}" x2="${bx}" y2="${by}" stroke="${stylePreset.bubbleStroke}" stroke-width="1.6" stroke-opacity="0.7" pointer-events="none" />` +
            `<line x1="${b.origX}" y1="${b.origY}" x2="${bx}" y2="${by}" stroke="${escapeHtml(medalColor)}" stroke-width="0.95" stroke-opacity="0.88" pointer-events="none" />` +
            `<circle cx="${b.origX}" cy="${b.origY}" r="2.2" fill="${escapeHtml(medalColor)}" stroke="${stylePreset.bubbleStroke}" stroke-width="0.9" pointer-events="none" />`
        );
      }

      if (stylePreset.radarRings) {
        bubbleParts.push(
          `<circle cx="${bx}" cy="${by}" r="${(b.r + 6.5).toFixed(1)}" fill="none" stroke="${escapeHtml(medalColor)}" stroke-opacity="0.32" stroke-width="0.9" pointer-events="none" />`
        );
      }
      bubbleParts.push(
        `<circle cx="${bx}" cy="${by}" r="${(b.r + 3.0).toFixed(1)}" fill="${escapeHtml(medalColor)}" fill-opacity="0.22" pointer-events="none" />`
      );
      bubbleParts.push(
        `<circle class="vsl-worldmap-bubble" cx="${bx}" cy="${by}" r="${b.r.toFixed(1)}" fill="${escapeHtml(medalColor)}" fill-opacity="0.95" stroke="${stylePreset.bubbleStroke}" stroke-width="1.5" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></circle>`
      );
      const labelStr = mode === 'ranked' ? `#${b.rank}` : String(b.datum.value);
      const fontSize = mode === 'ranked' ? 8.5 : b.r >= 10.5 ? 9 : 8;
      const textFill =
        mode === 'ranked'
          ? getReadableTextOnHex(medalColor)
          : stylePreset.bubbleTextColor || getReadableTextOnHex(medalColor);
      bubbleParts.push(
        `<text x="${bx}" y="${(by + fontSize * 0.35).toFixed(1)}" text-anchor="middle" font-size="${fontSize}" font-weight="700" font-variant-numeric="tabular-nums" fill="${escapeHtml(textFill)}" pointer-events="none">${escapeHtml(labelStr)}</text>`
      );
    }
    parts.push(`<g class="vsl-worldmap-bubbles">${leaderParts.join('')}${bubbleParts.join('')}</g>`);
  }

  // 4D. Ranked Top-N Floating Leaderboard Card (bottom-right inside map frame)
  if (mode === 'ranked' && scopedStats.ranked.length > 0) {
    const topRows = scopedStats.ranked.slice(0, 5);
    const panelW = 216;
    const rowH = 22;
    const panelH = 28 + topRows.length * rowH + 8;
    const px = W - panelW - 34;
    const py = 456 - panelH;
    const rowsMarkup = topRows
      .map((row, idx) => {
        const ry = py + 32 + idx * rowH;
        const barMaxW = 68;
        const barW = Math.max(6, (row.value / Math.max(1, scopedStats.max)) * barMaxW);
        const nameTrunc = row.name.length > 14 ? `${row.name.slice(0, 13)}…` : row.name;
        return (
          `<text x="${px + 12}" y="${ry}" font-size="9.5" font-weight="700" fill="${escapeHtml(stylePreset.accentColor)}">#${row.rank}</text>` +
          `<text x="${px + 30}" y="${ry}" font-size="9.5" font-weight="600" fill="${escapeHtml(stylePreset.textColor)}">${escapeHtml(nameTrunc)}</text>` +
          `<rect x="${px + 114}" y="${ry - 7}" width="${barMaxW}" height="6" rx="3" fill="${escapeHtml(stylePreset.textColor)}" fill-opacity="0.12" />` +
          `<rect x="${px + 114}" y="${ry - 7}" width="${barW.toFixed(1)}" height="6" rx="3" fill="${escapeHtml(highColor)}" />` +
          `<text x="${px + panelW - 10}" y="${ry}" text-anchor="end" font-size="9" font-weight="700" font-variant-numeric="tabular-nums" fill="${escapeHtml(stylePreset.textColor)}">${row.sharePct.toFixed(0)}%</text>`
        );
      })
      .join('');
    parts.push(
      `<g class="vsl-worldmap-leaderboard">` +
        `<rect x="${px}" y="${py}" width="${panelW}" height="${panelH}" rx="9" fill="${stylePreset.legendBg}" stroke="${stylePreset.sphereStroke}" stroke-width="0.9" />` +
        `<text x="${px + 12}" y="${py + 16}" font-size="9" font-weight="700" letter-spacing="0.6" fill="${escapeHtml(stylePreset.textColor)}" opacity="0.72">TOP RANKED SHARE</text>` +
        rowsMarkup +
      `</g>`
    );
  }

  // 4E. Capital Star + Major City Markers & Metric Scale Bar for Country Focus maps
  if (scope === 'country' && atlas.cities.length > 0) {
    const focusedRegion = atlas.byCode.get(countryCode);
    const hasCenterBubble =
      Boolean(focusedRegion && byCode.has(countryCode)) &&
      (mode === 'bubbles' || mode === 'both' || mode === 'ranked' || mode === 'bars');
    const placedLabels: Array<{ x: number; y: number }> = [];
    if (hasCenterBubble && focusedRegion) {
      placedLabels.push({ x: focusedRegion.cx, y: focusedRegion.cy });
    }
    const cityMarkup: string[] = [];
    for (const city of atlas.cities) {
      const tip = `${city.name}${city.isCapital ? ' (Capital)' : ''} · ${city.lat.toFixed(2)}°, ${city.lon.toFixed(2)}°`;
      if (city.isCapital) {
        // Crisp 5-point capital star inside halo ring
        const rOut = 5.4;
        const rIn = 2.4;
        const starPts = Array.from({ length: 10 }, (_, idx) => {
          const ang = -Math.PI / 2 + (idx * Math.PI) / 5;
          const r = idx % 2 === 0 ? rOut : rIn;
          return `${(city.x + Math.cos(ang) * r).toFixed(1)},${(city.y + Math.sin(ang) * r).toFixed(1)}`;
        }).join(' ');
        cityMarkup.push(
          `<g class="vsl-worldmap-city is-capital" data-vsl-tip="${escapeHtml(tip)}">` +
            `<title>${escapeHtml(tip)}</title>` +
            `<circle cx="${city.x}" cy="${city.y}" r="7.2" fill="${escapeHtml(stylePreset.cardBg)}" fill-opacity="0.82" stroke="${escapeHtml(stylePreset.accentColor)}" stroke-width="1" />` +
            `<polygon points="${starPts}" fill="${escapeHtml(stylePreset.accentColor)}" />` +
          `</g>`
        );
      } else {
        cityMarkup.push(
          `<circle class="vsl-worldmap-city" cx="${city.x}" cy="${city.y}" r="3.2" fill="${escapeHtml(stylePreset.textColor)}" stroke="${escapeHtml(stylePreset.cardBg)}" stroke-width="1.3" data-vsl-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></circle>`
        );
      }

      // Collision-checked city label placement: prefer placing border city labels inward toward country centroid
      const dxFromCenter = focusedRegion ? city.x - focusedRegion.cx : 0;
      const dyFromCenter = focusedRegion ? city.y - focusedRegion.cy : 0;
      const offX = city.isCapital ? 10 : 7;
      const candRight = { lx: city.x + offX, ly: city.y + 3, anchor: 'start' as const };
      const candLeft = { lx: city.x - offX, ly: city.y + 3, anchor: 'end' as const };
      const candAbove = { lx: city.x, ly: city.y - (city.isCapital ? 11 : 8), anchor: 'middle' as const };
      const candBelow = { lx: city.x, ly: city.y + (city.isCapital ? 16 : 13), anchor: 'middle' as const };
      const candidates =
        dxFromCenter > 22
          ? [candLeft, dyFromCenter < -24 ? candBelow : candAbove, candRight, dyFromCenter < -24 ? candAbove : candBelow]
          : dxFromCenter < -22
            ? [candRight, dyFromCenter < -24 ? candBelow : candAbove, candLeft, dyFromCenter < -24 ? candAbove : candBelow]
            : dyFromCenter < -30
              ? [candBelow, candLeft, candRight, candAbove]
              : [candRight, candLeft, candAbove, candBelow];

      const chosen =
        candidates.find(
          (cand) =>
            cand.lx > 40 &&
            cand.lx < W - 44 &&
            cand.ly > 32 &&
            cand.ly < 448 &&
            !placedLabels.some((p) => Math.abs(p.x - cand.lx) < 46 && Math.abs(p.y - cand.ly) < 18) &&
            !atlas.neighborLabels.some((n) => Math.abs(n.x - cand.lx) < 52 && Math.abs(n.y - cand.ly) < 20)
        ) || candidates[0];
      placedLabels.push({ x: chosen.lx, y: chosen.ly });
      cityMarkup.push(
        `<text class="vsl-worldmap-city-label" x="${chosen.lx.toFixed(1)}" y="${chosen.ly.toFixed(1)}" text-anchor="${chosen.anchor}" font-size="${city.isCapital ? '9.8' : '8.6'}" font-weight="${city.isCapital ? '700' : '600'}" fill="${escapeHtml(stylePreset.textColor)}" paint-order="stroke" stroke="${escapeHtml(stylePreset.cardBg)}" stroke-width="3" pointer-events="none">${escapeHtml(city.name)}</text>`
      );
    }
    parts.push(`<g class="vsl-worldmap-cities">${cityMarkup.join('')}</g>`);
  }

  if (scope === 'country' && atlas.scaleBar) {
    const sb = atlas.scaleBar;
    const boxW = sb.widthPx + 54;
    const boxH = 30;
    const sbX = mode === 'ranked' && scopedStats.ranked.length > 0 ? 36 : W - boxW - 34;
    const sbY = 452 - boxH;
    const lineX1 = sbX + 12;
    const lineX2 = lineX1 + sb.widthPx;
    const lineY = sbY + 20;
    const halfX = lineX1 + sb.widthPx / 2;
    const northX = sbX + boxW - 18;
    const northY = sbY + 15;
    parts.push(
      `<g class="vsl-worldmap-scalebar" pointer-events="none">` +
        `<rect x="${sbX}" y="${sbY}" width="${boxW}" height="${boxH}" rx="7" fill="${stylePreset.legendBg}" stroke="${stylePreset.sphereStroke}" stroke-width="0.9" />` +
        `<line x1="${lineX1}" y1="${lineY}" x2="${lineX2}" y2="${lineY}" stroke="${escapeHtml(stylePreset.textColor)}" stroke-width="1.5" />` +
        `<line x1="${lineX1}" y1="${lineY - 4}" x2="${lineX1}" y2="${lineY + 1}" stroke="${escapeHtml(stylePreset.textColor)}" stroke-width="1.4" />` +
        `<line x1="${halfX.toFixed(1)}" y1="${lineY - 3}" x2="${halfX.toFixed(1)}" y2="${lineY}" stroke="${escapeHtml(stylePreset.textColor)}" stroke-width="1" opacity="0.65" />` +
        `<line x1="${lineX2}" y1="${lineY - 4}" x2="${lineX2}" y2="${lineY + 1}" stroke="${escapeHtml(stylePreset.textColor)}" stroke-width="1.4" />` +
        `<text x="${lineX1}" y="${lineY - 6}" font-size="8" font-weight="600" fill="${escapeHtml(stylePreset.textColor)}" opacity="0.72">0</text>` +
        `<text x="${lineX2}" y="${lineY - 6}" text-anchor="end" font-size="8.2" font-weight="700" font-variant-numeric="tabular-nums" fill="${escapeHtml(stylePreset.textColor)}">${escapeHtml(sb.label)}</text>` +
        `<polygon points="${northX},${northY - 8} ${northX + 3.5},${northY + 4} ${northX},${northY + 1.5} ${northX - 3.5},${northY + 4}" fill="${escapeHtml(stylePreset.accentColor)}" />` +
        `<text x="${northX}" y="${northY + 11.5}" text-anchor="middle" font-size="7" font-weight="800" fill="${escapeHtml(stylePreset.textColor)}" opacity="0.8">N</text>` +
      `</g>`
    );
  }

  // 5. Crisp Cartographic Legend Card (bottom-left below globe/frame)
  const cardX = 24;
  const cardY = baseH - 56;
  const cardW = 208;
  const cardH = 42;
  const barX = cardX + 12;
  const barY = cardY + 23;
  const barW = cardW - 24;

  parts.push(
    `<g class="vsl-worldmap-legend">` +
      `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="8" fill="${stylePreset.legendBg}" stroke="${stylePreset.sphereStroke}" stroke-width="0.9" />` +
      `<text x="${barX}" y="${barY - 6}" font-size="9.5" font-weight="600" font-variant-numeric="tabular-nums" fill="${escapeHtml(stylePreset.textColor)}" opacity="0.86">${minVal}${unit ? ' ' + escapeHtml(unit) : ''}</text>` +
      `<text x="${barX + barW}" y="${barY - 6}" text-anchor="end" font-size="9.5" font-weight="600" font-variant-numeric="tabular-nums" fill="${escapeHtml(stylePreset.textColor)}" opacity="0.86">${maxVal}${unit ? ' ' + escapeHtml(unit) : ''}</text>` +
      `<rect x="${barX}" y="${barY}" width="${barW}" height="8" rx="4" fill="url(#${scaleGradId})" stroke="${escapeHtml(stylePreset.textColor)}" stroke-opacity="0.18" stroke-width="0.6" />` +
    `</g>`
  );

  // Quiet bottom-right cartographic caption
  const modeMeta = WORLD_MAP_DISPLAY_MODES.find((m) => m.id === mode);
  const modeLabel = modeMeta ? modeMeta.label : 'Choropleth + Bubbles';
  const scopeCaption = scope === 'world' ? '' : ` · ${atlas.focusLabel}`;
  const scaleTag = atlas.atlasScale === '50m' ? ' · 1:50m' : '';
  parts.push(
    `<text x="${W - 24}" y="${baseH - 22}" text-anchor="end" font-size="10" font-weight="500" fill="${escapeHtml(stylePreset.textColor)}" opacity="0.72">${scopedStats.count} ${scopedStats.count === 1 ? 'region' : 'regions'}${escapeHtml(scopeCaption)} · ${escapeHtml(modeLabel)} · ${escapeHtml(stylePreset.name)} (${escapeHtml(atlas.projectionLabel)}${scaleTag})</text>`
  );

  // 6. Optional Statistical Summary Strip (Total, Average, Median, Peak Region, Coverage)
  if (showStats) {
    const stripX = 24;
    const stripY = baseH + 2;
    const stripW = W - 48;
    const stripH = 44;
    const unitSuffix = unit ? ` ${unit}` : '';
    const peakText = scopedStats.topRegion
      ? `${scopedStats.topRegion.name} (${formatStatNum(scopedStats.topRegion.value)})`
      : '—';
    const statCells: Array<{ label: string; value: string }> = [
      { label: 'TOTAL', value: `${formatStatNum(scopedStats.total)}${unitSuffix}` },
      { label: 'AVERAGE', value: `${formatStatNum(scopedStats.average)}${unitSuffix}` },
      { label: 'MEDIAN', value: `${formatStatNum(scopedStats.median)}${unitSuffix}` },
      { label: 'PEAK TERRITORY', value: peakText },
      { label: 'ACTIVE REGIONS', value: `${scopedStats.count} plotted` },
    ];
    const cellW = stripW / statCells.length;
    const cellParts = statCells.map((cell, idx) => {
      const cx = stripX + idx * cellW + 14;
      const divider =
        idx > 0
          ? `<line x1="${(stripX + idx * cellW).toFixed(1)}" y1="${stripY + 8}" x2="${(stripX + idx * cellW).toFixed(1)}" y2="${stripY + stripH - 8}" stroke="${stylePreset.sphereStroke}" stroke-width="0.7" opacity="0.6" />`
          : '';
      return (
        divider +
        `<text x="${cx.toFixed(1)}" y="${stripY + 15}" font-size="8.2" font-weight="700" letter-spacing="0.7" fill="${escapeHtml(stylePreset.textColor)}" opacity="0.62">${escapeHtml(cell.label)}</text>` +
        `<text x="${cx.toFixed(1)}" y="${stripY + 33}" font-size="11.5" font-weight="700" font-variant-numeric="tabular-nums" fill="${idx === 3 ? escapeHtml(stylePreset.accentColor) : escapeHtml(stylePreset.textColor)}">${escapeHtml(cell.value)}</text>`
      );
    });
    parts.push(
      `<g class="vsl-worldmap-stats-strip">` +
        `<rect x="${stripX}" y="${stripY}" width="${stripW}" height="${stripH}" rx="9" fill="${stylePreset.legendBg}" stroke="${stylePreset.sphereStroke}" stroke-width="0.9" />` +
        cellParts.join('') +
      `</g>`
    );
  }

  const fontStyle = stylePreset.fontFamily ? `;font-family:${escapeHtml(stylePreset.fontFamily)}` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" class="vsl-worldmap-svg vsl-worldmap-card" data-worldmap-style="${escapeHtml(stylePreset.id)}" data-worldmap-scope="${escapeHtml(scope)}" data-worldmap-focus="${escapeHtml(atlas.focusKey)}" data-worldmap-mode="${escapeHtml(mode)}" data-projection="${escapeHtml(atlas.projectionId)}" data-atlas-scale="${atlas.atlasScale}" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(config.title || 'World Map Visualization')}" style="display:block;max-width:100%;height:auto${fontStyle}">${parts.join('')}</svg>`;
}
