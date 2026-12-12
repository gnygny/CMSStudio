import React, { useMemo, useRef, useState } from 'react';
import { Plus, RotateCcw, Scissors, Trash2 } from 'lucide-react';
import type { GeometricMaskConfig, GeometricMaskPresetId, GeometricMaskVertex } from '../types/cms';
import {
  buildGeometricClipPath,
  buildMaskSvgPoints,
  createMaskFromPreset,
  GEOMETRIC_MASK_PRESETS,
  normalizeGeometricMask,
  transformMaskVertices,
} from '../utils/masks';

interface GeometricMaskBuilderProps {
  imageUrl: string;
  imageAlt: string;
  filterCss?: string;
  mask?: GeometricMaskConfig;
  onChange: (next: GeometricMaskConfig) => void;
}

export const GeometricMaskBuilder: React.FC<GeometricMaskBuilderProps> = ({
  imageUrl,
  imageAlt,
  filterCss,
  mask,
  onChange,
}) => {
  const normalized = useMemo(() => normalizeGeometricMask(mask), [mask]);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  const transformedVertices = useMemo(
    () => transformMaskVertices(normalized.vertices, normalized.rotationDeg, normalized.scalePct),
    [normalized]
  );

  const clipPathCss = useMemo(() => buildGeometricClipPath(normalized), [normalized]);
  const svgPoints = useMemo(() => buildMaskSvgPoints(transformedVertices), [transformedVertices]);

  const safeSelectedIdx =
    selectedIdx >= 0 && selectedIdx < normalized.vertices.length ? selectedIdx : 0;
  const activeVertex = normalized.vertices[safeSelectedIdx] || { x: 50, y: 50 };

  const clientPointToPercent = (clientX: number, clientY: number): GeometricMaskVertex => {
    const svg = svgRef.current;
    if (!svg) return { x: 50, y: 50 };
    const rect = svg.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / Math.max(1, rect.width)) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / Math.max(1, rect.height)) * 100));
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  };

  // Inverse-transform pointer coordinates when rotation/scale are active so dragging aligns 1:1 with cursor
  const inverseTransformPoint = (pt: GeometricMaskVertex): GeometricMaskVertex => {
    const scale = Math.max(0.5, Math.min(1.2, (normalized.scalePct || 100) / 100));
    const rad = (-(normalized.rotationDeg || 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const dx = (pt.x - 50) / scale;
    const dy = (pt.y - 50) / scale;
    const rx = dx * cos - dy * sin + 50;
    const ry = dx * sin + dy * cos + 50;
    return {
      x: Number(Math.max(0, Math.min(100, rx)).toFixed(1)),
      y: Number(Math.max(0, Math.min(100, ry)).toFixed(1)),
    };
  };

  const updateVertex = (index: number, nextPt: GeometricMaskVertex) => {
    const nextVertices = normalized.vertices.map((v, i) => (i === index ? nextPt : v));
    onChange({
      ...normalized,
      enabled: true,
      presetId: 'custom',
      vertices: nextVertices,
    });
  };

  const handleVertexPointerDown = (index: number, e: React.PointerEvent<SVGCircleElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedIdx(index);
    setDraggingIdx(index);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingIdx === null) return;
    const raw = clientPointToPercent(e.clientX, e.clientY);
    const unrotated = inverseTransformPoint(raw);
    updateVertex(draggingIdx, unrotated);
  };

  const handleSvgPointerUp = () => {
    if (draggingIdx !== null) {
      setDraggingIdx(null);
    }
  };

  const insertVertexAfter = (edgeIndex: number) => {
    if (normalized.vertices.length >= 24) return;
    const a = normalized.vertices[edgeIndex];
    const b = normalized.vertices[(edgeIndex + 1) % normalized.vertices.length];
    const mid: GeometricMaskVertex = {
      x: Number(((a.x + b.x) / 2).toFixed(1)),
      y: Number(((a.y + b.y) / 2).toFixed(1)),
    };
    const nextVertices = [...normalized.vertices];
    nextVertices.splice(edgeIndex + 1, 0, mid);
    setSelectedIdx(edgeIndex + 1);
    onChange({
      ...normalized,
      enabled: true,
      presetId: 'custom',
      vertices: nextVertices,
    });
  };

  const removeSelectedVertex = () => {
    if (normalized.vertices.length <= 3) return;
    const nextVertices = normalized.vertices.filter((_, i) => i !== safeSelectedIdx);
    setSelectedIdx(Math.max(0, safeSelectedIdx - 1));
    onChange({
      ...normalized,
      enabled: true,
      presetId: 'custom',
      vertices: nextVertices,
    });
  };

  const selectPreset = (presetId: Exclude<GeometricMaskPresetId, 'custom'>) => {
    setSelectedIdx(0);
    onChange(createMaskFromPreset(presetId, true));
  };

  return (
    <div className="space-y-4">
      {/* Enable toggle & quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer">
          <input
            type="checkbox"
            checked={normalized.enabled}
            onChange={(e) => onChange({ ...normalized, enabled: e.target.checked })}
            className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          <Scissors className="w-3.5 h-3.5 text-blue-600" />
          <span>Enable Complex Geometric Mask</span>
        </label>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={normalized.vertices.length >= 24}
            onClick={() => insertVertexAfter(safeSelectedIdx)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add Point</span>
          </button>
          <button
            type="button"
            disabled={normalized.vertices.length <= 3}
            onClick={removeSelectedVertex}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Remove Point</span>
          </button>
          <button
            type="button"
            onClick={() => onChange(createMaskFromPreset('hexagon', false))}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Interactive Polygon Canvas */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Drag corner vertices to sculpt shape · Click + midpoints to add edges</span>
          <span className="font-mono tabular-nums">
            {normalized.vertices.length} vertices
          </span>
        </div>

        <div className="relative w-full aspect-[4/3] max-h-[300px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200/70 dark:bg-slate-950 select-none">
          {/* Ghost unmasked reference photo */}
          <img
            src={imageUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-20 grayscale pointer-events-none"
          />

          {/* Live masked image */}
          <img
            src={imageUrl}
            alt={imageAlt}
            referrerPolicy="no-referrer"
            style={{
              filter: filterCss && filterCss !== 'none' ? filterCss : undefined,
              clipPath: clipPathCss === 'none' ? undefined : clipPathCss,
            }}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {/* Editable SVG Vector Overlay */}
          <svg
            ref={svgRef}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerCancel={handleSvgPointerUp}
            className="absolute inset-0 w-full h-full touch-none"
          >
            {/* Subtle alignment grid */}
            <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(255,255,255,0.28)" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
            <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(255,255,255,0.28)" strokeWidth="0.35" strokeDasharray="1.5 1.5" />

            {/* Active polygon contour */}
            <polygon
              points={svgPoints}
              fill="rgba(37,99,235,0.12)"
              stroke={normalized.enabled ? '#3b82f6' : 'rgba(148,163,184,0.8)'}
              strokeWidth="0.9"
              vectorEffect="non-scaling-stroke"
            />

            {/* Edge midpoint "+" handles to insert new vertices */}
            {transformedVertices.length < 24 &&
              transformedVertices.map((v, i) => {
                const nextV = transformedVertices[(i + 1) % transformedVertices.length];
                const mx = (v.x + nextV.x) / 2;
                const my = (v.y + nextV.y) / 2;
                return (
                  <g
                    key={`mid-${i}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      insertVertexAfter(i);
                    }}
                    className="cursor-pointer opacity-70 hover:opacity-100"
                  >
                    <circle
                      cx={mx}
                      cy={my}
                      r="1.9"
                      fill="#0f172a"
                      stroke="#ffffff"
                      strokeWidth="0.45"
                    />
                  </g>
                );
              })}

            {/* Draggable vertex nodes */}
            {transformedVertices.map((v, i) => {
              const isSelected = i === safeSelectedIdx;
              return (
                <circle
                  key={`v-${i}`}
                  cx={v.x}
                  cy={v.y}
                  r={isSelected ? '3.1' : '2.5'}
                  fill={isSelected ? '#2563eb' : '#ffffff'}
                  stroke={isSelected ? '#ffffff' : '#1d4ed8'}
                  strokeWidth="0.7"
                  onPointerDown={(e) => handleVertexPointerDown(i, e)}
                  className="cursor-grab active:cursor-grabbing"
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* Curated Shape Presets Grid */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold text-slate-900 dark:text-white">
          Geometric Shape Presets ({GEOMETRIC_MASK_PRESETS.length})
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
          {GEOMETRIC_MASK_PRESETS.map((preset) => {
            const active = normalized.enabled && normalized.presetId === preset.id;
            const pts = preset.vertices.map((p) => `${p.x},${p.y}`).join(' ');
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset.id)}
                className={`flex items-center gap-2 px-2 py-1.5 text-[11px] font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <svg viewBox="0 0 100 100" className="w-4 h-4 shrink-0">
                  <polygon
                    points={pts}
                    fill={active ? 'currentColor' : 'none'}
                    fillOpacity={active ? 0.25 : 0}
                    stroke="currentColor"
                    strokeWidth="8"
                  />
                </svg>
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Rotation, Scale & Selected Vertex Coordinate Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        <label className="block text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center justify-between mb-1">
            <span>Mask Rotation</span>
            <span className="font-mono text-[11px] tabular-nums text-slate-900 dark:text-slate-200">
              {normalized.rotationDeg}°
            </span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            value={normalized.rotationDeg}
            onChange={(e) =>
              onChange({ ...normalized, enabled: true, rotationDeg: Number(e.target.value) })
            }
            className="verselio-range w-full cursor-pointer"
          />
        </label>

        <label className="block text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center justify-between mb-1">
            <span>Mask Scale</span>
            <span className="font-mono text-[11px] tabular-nums text-slate-900 dark:text-slate-200">
              {normalized.scalePct}%
            </span>
          </div>
          <input
            type="range"
            min={50}
            max={120}
            value={normalized.scalePct}
            onChange={(e) =>
              onChange({
                ...normalized,
                enabled: true,
                scalePct: Number(e.target.value),
              })
            }
            className="verselio-range w-full cursor-pointer"
          />
        </label>

        <label className="block text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center justify-between mb-1">
            <span>Point #{safeSelectedIdx + 1} X</span>
            <span className="font-mono text-[11px] tabular-nums text-slate-900 dark:text-slate-200">
              {activeVertex.x}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={activeVertex.x}
            onChange={(e) =>
              updateVertex(safeSelectedIdx, { ...activeVertex, x: Number(e.target.value) })
            }
            className="verselio-range w-full cursor-pointer"
          />
        </label>

        <label className="block text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center justify-between mb-1">
            <span>Point #{safeSelectedIdx + 1} Y</span>
            <span className="font-mono text-[11px] tabular-nums text-slate-900 dark:text-slate-200">
              {activeVertex.y}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={activeVertex.y}
            onChange={(e) =>
              updateVertex(safeSelectedIdx, { ...activeVertex, y: Number(e.target.value) })
            }
            className="verselio-range w-full cursor-pointer"
          />
        </label>
      </div>

      {/* Live CSS Output */}
      <div className="font-mono text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 break-all text-slate-600 dark:text-slate-300">
        clip-path: {clipPathCss};
      </div>
    </div>
  );
};
