import type {
  GeometricMaskConfig,
  GeometricMaskPresetId,
  GeometricMaskVertex,
} from '../types/cms';
import { sanitizeCssClipPath } from './security';

export interface GeometricMaskPreset {
  id: Exclude<GeometricMaskPresetId, 'custom'>;
  label: string;
  category: 'Polygon' | 'Editorial' | 'Star & Badge';
  vertices: GeometricMaskVertex[];
}

function buildRegularPolygon(sides: number, startDeg = -90, radius = 48): GeometricMaskVertex[] {
  const pts: GeometricMaskVertex[] = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((startDeg + (i * 360) / sides) * Math.PI) / 180;
    pts.push({
      x: Math.round((50 + Math.cos(rad) * radius) * 10) / 10,
      y: Math.round((50 + Math.sin(rad) * radius) * 10) / 10,
    });
  }
  return pts;
}

function buildStarPolygon(
  points: number,
  outerRadius = 49,
  innerRadius = 22,
  startDeg = -90
): GeometricMaskVertex[] {
  const verts: GeometricMaskVertex[] = [];
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const rad = ((startDeg + (i * 360) / total) * Math.PI) / 180;
    verts.push({
      x: Math.round((50 + Math.cos(rad) * r) * 10) / 10,
      y: Math.round((50 + Math.sin(rad) * r) * 10) / 10,
    });
  }
  return verts;
}

export const GEOMETRIC_MASK_PRESETS: GeometricMaskPreset[] = [
  {
    id: 'hexagon',
    label: 'Hexagon',
    category: 'Polygon',
    vertices: buildRegularPolygon(6, -90, 48),
  },
  {
    id: 'octagon',
    label: 'Octagon',
    category: 'Polygon',
    vertices: buildRegularPolygon(8, -67.5, 48),
  },
  {
    id: 'diamond',
    label: 'Diamond',
    category: 'Polygon',
    vertices: [
      { x: 50, y: 2 },
      { x: 98, y: 50 },
      { x: 50, y: 98 },
      { x: 2, y: 50 },
    ],
  },
  {
    id: 'chamfer',
    label: 'Chamfer Frame',
    category: 'Editorial',
    vertices: [
      { x: 14, y: 0 },
      { x: 86, y: 0 },
      { x: 100, y: 14 },
      { x: 100, y: 86 },
      { x: 86, y: 100 },
      { x: 14, y: 100 },
      { x: 0, y: 86 },
      { x: 0, y: 14 },
    ],
  },
  {
    id: 'arch',
    label: 'Architectural Arch',
    category: 'Editorial',
    vertices: [
      { x: 4, y: 100 },
      { x: 4, y: 42 },
      { x: 10, y: 24 },
      { x: 24, y: 10 },
      { x: 40, y: 3 },
      { x: 60, y: 3 },
      { x: 76, y: 10 },
      { x: 90, y: 24 },
      { x: 96, y: 42 },
      { x: 96, y: 100 },
    ],
  },
  {
    id: 'parallelogram',
    label: 'Slanted Blade',
    category: 'Editorial',
    vertices: [
      { x: 14, y: 0 },
      { x: 100, y: 0 },
      { x: 86, y: 100 },
      { x: 0, y: 100 },
    ],
  },
  {
    id: 'chevron',
    label: 'Kinetic Chevron',
    category: 'Editorial',
    vertices: [
      { x: 0, y: 0 },
      { x: 78, y: 0 },
      { x: 100, y: 50 },
      { x: 78, y: 100 },
      { x: 0, y: 100 },
      { x: 18, y: 50 },
    ],
  },
  {
    id: 'shield',
    label: 'Atelier Shield',
    category: 'Star & Badge',
    vertices: [
      { x: 50, y: 2 },
      { x: 92, y: 14 },
      { x: 90, y: 58 },
      { x: 72, y: 84 },
      { x: 50, y: 98 },
      { x: 28, y: 84 },
      { x: 10, y: 58 },
      { x: 8, y: 14 },
    ],
  },
  {
    id: 'star-5',
    label: '5-Point Star',
    category: 'Star & Badge',
    vertices: buildStarPolygon(5, 49, 21, -90),
  },
  {
    id: 'starburst-8',
    label: '8-Point Burst',
    category: 'Star & Badge',
    vertices: buildStarPolygon(8, 49, 31, -90),
  },
  {
    id: 'cross',
    label: 'Swiss Cross',
    category: 'Star & Badge',
    vertices: [
      { x: 34, y: 4 },
      { x: 66, y: 4 },
      { x: 66, y: 34 },
      { x: 96, y: 34 },
      { x: 96, y: 66 },
      { x: 66, y: 66 },
      { x: 66, y: 96 },
      { x: 34, y: 96 },
      { x: 34, y: 66 },
      { x: 4, y: 66 },
      { x: 4, y: 34 },
      { x: 34, y: 34 },
    ],
  },
  {
    id: 'triangle',
    label: 'Prism Triangle',
    category: 'Polygon',
    vertices: [
      { x: 50, y: 4 },
      { x: 96, y: 94 },
      { x: 4, y: 94 },
    ],
  },
];

export const DEFAULT_GEOMETRIC_MASK: GeometricMaskConfig = {
  enabled: false,
  presetId: 'hexagon',
  vertices: GEOMETRIC_MASK_PRESETS[0].vertices.map((v) => ({ ...v })),
  rotationDeg: 0,
  scalePct: 100,
};

function clampCoord(n: number): number {
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n * 10) / 10));
}

export function createMaskFromPreset(
  presetId: Exclude<GeometricMaskPresetId, 'custom'>,
  enabled = true
): GeometricMaskConfig {
  const found = GEOMETRIC_MASK_PRESETS.find((p) => p.id === presetId) || GEOMETRIC_MASK_PRESETS[0];
  return {
    enabled,
    presetId: found.id,
    vertices: found.vertices.map((v) => ({ x: clampCoord(v.x), y: clampCoord(v.y) })),
    rotationDeg: 0,
    scalePct: 100,
  };
}

export function normalizeGeometricMask(mask?: Partial<GeometricMaskConfig>): GeometricMaskConfig {
  if (!mask) {
    return {
      ...DEFAULT_GEOMETRIC_MASK,
      vertices: DEFAULT_GEOMETRIC_MASK.vertices.map((v) => ({ ...v })),
    };
  }
  const rawVerts = Array.isArray(mask.vertices) ? mask.vertices : DEFAULT_GEOMETRIC_MASK.vertices;
  const vertices = rawVerts
    .slice(0, 32)
    .map((v) => ({
      x: clampCoord(Number(v?.x)),
      y: clampCoord(Number(v?.y)),
    }));
  const validVerts =
    vertices.length >= 3 ? vertices : DEFAULT_GEOMETRIC_MASK.vertices.map((v) => ({ ...v }));

  return {
    enabled: Boolean(mask.enabled),
    presetId: mask.presetId || 'custom',
    vertices: validVerts,
    rotationDeg: Math.max(-180, Math.min(180, Math.round(Number(mask.rotationDeg) || 0))),
    scalePct: Math.max(50, Math.min(120, Math.round(Number(mask.scalePct) || 100))),
  };
}

export function transformMaskVertices(
  vertices: GeometricMaskVertex[],
  rotationDeg = 0,
  scalePct = 100
): GeometricMaskVertex[] {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const scale = Math.max(0.5, Math.min(1.2, scalePct / 100));

  return vertices.map((v) => {
    const dx = (v.x - 50) * scale;
    const dy = (v.y - 50) * scale;
    const rx = dx * cos - dy * sin + 50;
    const ry = dx * sin + dy * cos + 50;
    return {
      x: clampCoord(rx),
      y: clampCoord(ry),
    };
  });
}

export function buildGeometricClipPath(mask?: Partial<GeometricMaskConfig>): string {
  if (!mask || !mask.enabled) return 'none';
  const norm = normalizeGeometricMask(mask);
  const transformed = transformMaskVertices(norm.vertices, norm.rotationDeg, norm.scalePct);
  if (transformed.length < 3) return 'none';
  const raw = `polygon(${transformed.map((p) => `${p.x}% ${p.y}%`).join(', ')})`;
  return sanitizeCssClipPath(raw);
}

export function buildMaskSvgPoints(vertices: GeometricMaskVertex[]): string {
  return vertices.map((p) => `${p.x},${p.y}`).join(' ');
}
