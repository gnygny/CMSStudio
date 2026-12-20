import React, { useRef, useState } from 'react';
import { Plus, Shuffle, Trash2 } from 'lucide-react';
import type { AnimatedGradientConfig, AnimatedGradientMode, MeshGradientPoint } from '../types/cms';
import {
  ANIMATED_GRADIENT_MODES,
  ANIMATED_GRADIENT_PALETTES,
  generateRandomMeshPoints,
  normalizeAnimatedGradient,
  renderAnimatedGradientLayerHtml,
} from '../utils/animatedGradients';

interface AnimatedGradientStudioProps {
  value?: Partial<AnimatedGradientConfig>;
  onChange: (next: AnimatedGradientConfig) => void;
  showModeSelector?: boolean;
  showPreview?: boolean;
  compact?: boolean;
}

export const AnimatedGradientStudio: React.FC<AnimatedGradientStudioProps> = ({
  value,
  onChange,
  showModeSelector = true,
  showPreview = true,
  compact = false,
}) => {
  const cfg = normalizeAnimatedGradient(value);
  const [selectedPtId, setSelectedPtId] = useState<string>(cfg.meshPoints[0]?.id || '');
  const meshStageRef = useRef<HTMLDivElement | null>(null);

  const patch = (partial: Partial<AnimatedGradientConfig>) =>
    onChange(normalizeAnimatedGradient({ ...cfg, ...partial }));

  const updateColor = (idx: number, hex: string) => {
    const nextColors = [...cfg.colors];
    nextColors[idx] = hex;
    patch({ colors: nextColors });
  };

  const updateMeshPoint = (id: string, partial: Partial<MeshGradientPoint>) => {
    patch({
      meshPoints: cfg.meshPoints.map((p) => (p.id === id ? { ...p, ...partial } : p)),
    });
  };

  const addMeshPoint = (x = 50, y = 50) => {
    if (cfg.meshPoints.length >= 8) return;
    const nextPt: MeshGradientPoint = {
      id: `mp-${Date.now().toString(36)}`,
      x: Math.max(5, Math.min(95, Math.round(x))),
      y: Math.max(5, Math.min(95, Math.round(y))),
      color: cfg.colors[(cfg.meshPoints.length % (cfg.colors.length - 1)) + 1] || '#38bdf8',
      size: 56,
      opacity: 0.85,
    };
    patch({ meshPoints: [...cfg.meshPoints, nextPt] });
    setSelectedPtId(nextPt.id);
  };

  const removeMeshPoint = (id: string) => {
    if (cfg.meshPoints.length <= 2) return;
    const next = cfg.meshPoints.filter((p) => p.id !== id);
    patch({ meshPoints: next });
    if (selectedPtId === id) setSelectedPtId(next[0]?.id || '');
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (cfg.mode !== 'mesh-gradient' || !meshStageRef.current) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-mesh-handle]')) return;
    const rect = meshStageRef.current.getBoundingClientRect();
    const xPct = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100);
    const yPct = Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * 100);
    if (selectedPtId && cfg.meshPoints.some((p) => p.id === selectedPtId)) {
      updateMeshPoint(selectedPtId, { x: xPct, y: yPct });
    } else {
      addMeshPoint(xPct, yPct);
    }
  };

  const previewHtml = renderAnimatedGradientLayerHtml(cfg, 'studio-ag-prev', true);
  const activePt = cfg.meshPoints.find((p) => p.id === selectedPtId) || cfg.meshPoints[0];

  return (
    <div className="space-y-3 text-xs">
      {showPreview && (
        <div
          ref={meshStageRef}
          onClick={handleStageClick}
          className={`relative w-full ${compact ? 'h-32' : 'h-44'} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 ${
            cfg.mode === 'mesh-gradient' ? 'cursor-crosshair' : ''
          }`}
        >
          <div
            className="absolute inset-0"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
          {cfg.mode === 'mesh-gradient' &&
            cfg.meshPoints.map((pt, idx) => {
              const isSel = pt.id === activePt?.id;
              return (
                <button
                  key={pt.id}
                  type="button"
                  data-mesh-handle="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPtId(pt.id);
                  }}
                  title={`Mesh Node #${idx + 1} (${pt.x}%, ${pt.y}%) — click canvas to move`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 transition-transform cursor-pointer z-10 ${
                    isSel
                      ? 'border-white scale-125 ring-2 ring-blue-500 shadow-lg'
                      : 'border-white/80 hover:scale-110'
                  }`}
                  style={{
                    left: `${pt.x}%`,
                    top: `${pt.y}%`,
                    backgroundColor: pt.color,
                  }}
                />
              );
            })}
          <div className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded bg-black/55 text-[10px] text-white/90 backdrop-blur-xs">
            {ANIMATED_GRADIENT_MODES.find((m) => m.id === cfg.mode)?.label}
            {cfg.mode === 'mesh-gradient' ? ' · Click canvas to reposition selected node' : ''}
          </div>
        </div>
      )}

      {/* Mode Selector */}
      {showModeSelector && (
        <div className="space-y-1">
          <div className="text-[11px] font-medium text-slate-500">Animated Gradient Mode</div>
          <div className="flex flex-wrap gap-1.5">
            {ANIMATED_GRADIENT_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => patch({ enabled: true, mode: m.id as AnimatedGradientMode })}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                  cfg.mode === m.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Curated Palettes */}
      <div className="space-y-1">
        <div className="text-[11px] font-medium text-slate-500">Color Palettes</div>
        <div className="flex flex-wrap gap-1.5">
          {ANIMATED_GRADIENT_PALETTES.map((pal) => (
            <button
              key={pal.id}
              type="button"
              onClick={() =>
                patch({
                  colors: [...pal.colors],
                  meshPoints: cfg.meshPoints.map((pt, i) => ({
                    ...pt,
                    color: pal.colors[(i % (pal.colors.length - 1)) + 1] || pal.colors[1],
                  })),
                })
              }
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500 cursor-pointer"
            >
              <span className="flex -space-x-1">
                {pal.colors.map((hex, i) => (
                  <span
                    key={i}
                    className="w-3 h-3 rounded-full border border-white dark:border-slate-900"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
              <span className="text-[11px]">{pal.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Individual Color Stops */}
      <div className="grid grid-cols-4 gap-2">
        {['Base', 'Color 1', 'Color 2', 'Color 3'].map((lbl, idx) => (
          <label key={lbl} className="space-y-0.5">
            <span className="text-[10px] text-slate-500">{lbl}</span>
            <input
              type="color"
              value={cfg.colors[idx] || '#3b82f6'}
              onChange={(e) => updateColor(idx, e.target.value)}
              className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
            />
          </label>
        ))}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60">
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Speed ({cfg.speed}x)</span>
          <input
            type="range"
            min={0.2}
            max={3}
            step={0.1}
            value={cfg.speed}
            onChange={(e) => patch({ speed: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Angle ({cfg.angleDeg}°)</span>
          <input
            type="range"
            min={0}
            max={360}
            step={5}
            value={cfg.angleDeg}
            onChange={(e) => patch({ angleDeg: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[11px] text-slate-500">Intensity ({cfg.intensity}%)</span>
          <input
            type="range"
            min={10}
            max={100}
            value={cfg.intensity}
            onChange={(e) => patch({ intensity: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </label>
        {cfg.mode === 'grain-gradient' && (
          <label className="space-y-0.5">
            <span className="text-[11px] text-slate-500">Grain ({cfg.grainAmount}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={cfg.grainAmount}
              onChange={(e) => patch({ grainAmount: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>
        )}
        {cfg.mode === 'glass' && (
          <label className="space-y-0.5">
            <span className="text-[11px] text-slate-500">Glass Blur ({cfg.glassBlurPx}px)</span>
            <input
              type="range"
              min={4}
              max={40}
              value={cfg.glassBlurPx}
              onChange={(e) => patch({ glassBlurPx: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>
        )}
        {cfg.mode === 'layer-linear' && (
          <label className="space-y-0.5">
            <span className="text-[11px] text-slate-500">Linear Layers ({cfg.layerCount})</span>
            <input
              type="range"
              min={2}
              max={6}
              value={cfg.layerCount}
              onChange={(e) => patch({ layerCount: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </label>
        )}
      </div>

      {/* Interactive Mesh Gradient Control Points */}
      {cfg.mode === 'mesh-gradient' && (
        <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              Mesh Control Nodes ({cfg.meshPoints.length}/8)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => patch({ meshPoints: generateRandomMeshPoints(cfg.colors, 5) })}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-[11px] cursor-pointer"
              >
                <Shuffle className="w-3 h-3" />
                <span>Randomize Mesh</span>
              </button>
              <button
                type="button"
                onClick={() => addMeshPoint(20 + Math.random() * 60, 20 + Math.random() * 60)}
                disabled={cfg.meshPoints.length >= 8}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-[11px] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add Node</span>
              </button>
            </div>
          </div>

          {activePt && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end pt-1">
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-500">Node Color</span>
                <input
                  type="color"
                  value={activePt.color}
                  onChange={(e) => updateMeshPoint(activePt.id, { color: e.target.value })}
                  className="w-full h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-500">X ({activePt.x}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={activePt.x}
                  onChange={(e) => updateMeshPoint(activePt.id, { x: Number(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-500">Y ({activePt.y}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={activePt.y}
                  onChange={(e) => updateMeshPoint(activePt.id, { y: Number(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-500">Spread ({activePt.size}%)</span>
                <input
                  type="range"
                  min={24}
                  max={92}
                  value={activePt.size}
                  onChange={(e) => updateMeshPoint(activePt.id, { size: Number(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </label>
              <button
                type="button"
                disabled={cfg.meshPoints.length <= 2}
                onClick={() => removeMeshPoint(activePt.id)}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
