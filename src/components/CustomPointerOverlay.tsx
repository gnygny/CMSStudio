import React, { useEffect, useRef } from 'react';
import type { CustomPointerConfig, CustomPointerShape } from '../types/cms';
import {
  CUSTOM_POINTER_PARTICLE_EFFECTS,
  computeTrailItemOpacity,
  computeTrailItemScale,
  getPointerHotspot,
  hexToRgba,
  normalizeCustomPointerConfig,
} from '../utils/customPointer';

interface ParticleNode {
  eff: string;
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  rot: number;
  vrot: number;
  phase: number;
  orbitR: number;
  color: string;
  glyph: string;
  seed: number;
}

interface RippleNode {
  x: number;
  y: number;
  age: number;
  life: number;
  maxR: number;
}

export interface CustomPointerOverlayHandle {
  triggerBurst: (x?: number, y?: number) => void;
  triggerTouchDemo: (x?: number, y?: number) => void;
}

export interface CustomPointerOverlayProps {
  config?: Partial<CustomPointerConfig> | null;
  /** 'global' attaches to window; 'container' attaches to containerRef */
  scope: 'global' | 'container';
  containerRef?: React.RefObject<HTMLElement | null>;
  /** Force active in container playground even when config.enabled is false */
  forceActive?: boolean;
  overlayRef?: React.MutableRefObject<CustomPointerOverlayHandle | null>;
}

const PALETTE_MAP: Record<string, string[]> = Object.fromEntries(
  CUSTOM_POINTER_PARTICLE_EFFECTS.map((e) => [e.id, e.palette])
);
const GLYPHS = ['0', '1', '◇', '✦', '/', '+', '×', '7'];
const NOTES = ['♪', '♫', '♬'];

function hslRainbow(offset: number, alpha: number): string {
  return `hsla(${Math.round(((offset % 360) + 360) % 360)},90%,60%,${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function drawCanvasShape(
  c: CanvasRenderingContext2D,
  shape: CustomPointerShape,
  x: number,
  y: number,
  size: number,
  angle: number,
  fillStyle: string,
  strokeStyle: string,
  strokeWidth: number,
  alpha: number
) {
  if (alpha <= 0.005 || size <= 0.5) return;
  const hs = getPointerHotspot(shape);
  const sc = size / 32;
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, alpha));
  c.translate(x, y);
  if (angle) c.rotate(angle);
  c.scale(sc, sc);
  c.translate(-hs.x * 32, -hs.y * 32);
  c.fillStyle = fillStyle;
  c.strokeStyle = strokeStyle;
  c.lineWidth = strokeWidth;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();

  if (shape === 'arrow') {
    c.moveTo(4.5, 3.2);
    c.lineTo(4.5, 26.8);
    c.lineTo(10.8, 20.8);
    c.lineTo(15.8, 29.2);
    c.lineTo(19.4, 27.2);
    c.lineTo(14.5, 19.0);
    c.lineTo(23.8, 18.8);
    c.closePath();
    c.fill();
    if (strokeWidth > 0) c.stroke();
  } else if (shape === 'circle') {
    c.arc(16, 16, 11.5, 0, Math.PI * 2);
    c.fill();
    if (strokeWidth > 0) c.stroke();
  } else if (shape === 'ring') {
    c.arc(16, 16, 11.5, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = Math.max(1.5, strokeWidth);
    c.stroke();
    c.beginPath();
    c.arc(16, 16, 2.5, 0, Math.PI * 2);
    c.fillStyle = strokeStyle;
    c.fill();
  } else if (shape === 'square') {
    c.rect(5, 5, 22, 22);
    c.fill();
    if (strokeWidth > 0) c.stroke();
  } else if (shape === 'triangle') {
    c.moveTo(16, 4);
    c.lineTo(28, 27);
    c.lineTo(4, 27);
    c.closePath();
    c.fill();
    if (strokeWidth > 0) c.stroke();
  } else if (shape === 'diamond') {
    c.moveTo(16, 3.5);
    c.lineTo(28.5, 16);
    c.lineTo(16, 28.5);
    c.lineTo(3.5, 16);
    c.closePath();
    c.fill();
    if (strokeWidth > 0) c.stroke();
  } else if (shape === 'crosshair') {
    c.arc(16, 16, 8.5, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = Math.max(1.5, strokeWidth);
    c.stroke();
    c.beginPath();
    c.moveTo(16, 2.5);
    c.lineTo(16, 9.5);
    c.moveTo(16, 22.5);
    c.lineTo(16, 29.5);
    c.moveTo(2.5, 16);
    c.lineTo(9.5, 16);
    c.moveTo(22.5, 16);
    c.lineTo(29.5, 16);
    c.stroke();
  } else if (shape === 'star') {
    const pts = [
      [16, 3.2],
      [19.7, 11.1],
      [28.4, 12.2],
      [22, 18.2],
      [23.6, 26.8],
      [16, 22.6],
      [8.4, 26.8],
      [10, 18.2],
      [3.6, 12.2],
      [12.3, 11.1],
    ];
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fill();
    if (strokeWidth > 0) c.stroke();
  } else if (shape === 'hexagon') {
    const pts = [
      [16, 3.5],
      [27, 9.8],
      [27, 22.2],
      [16, 28.5],
      [5, 22.2],
      [5, 9.8],
    ];
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fill();
    if (strokeWidth > 0) c.stroke();
  } else if (shape === 'chevron') {
    const pts = [
      [16, 5],
      [28, 24],
      [22.5, 24],
      [16, 14],
      [9.5, 24],
      [4, 24],
    ];
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fill();
    if (strokeWidth > 0) c.stroke();
  }
  c.restore();
}

function drawParticleNode(
  c: CanvasRenderingContext2D,
  p: ParticleNode,
  opacityPct: number,
  speedMul: number
) {
  const t = Math.min(1, p.age / Math.max(1, p.life));
  const alpha = (1 - t) * (opacityPct / 100);
  if (alpha <= 0.01) return;
  c.save();
  c.globalAlpha = alpha;
  const eff = p.eff;

  if (eff === 'sparkles') {
    const twinkle = 0.55 + 0.45 * Math.sin(p.age * 0.025 + p.phase);
    c.globalAlpha = alpha * twinkle;
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    const r = p.size * 0.55 * (1 - t * 0.4);
    c.fillStyle = p.color;
    c.beginPath();
    c.moveTo(0, -r);
    c.quadraticCurveTo(0, 0, r, 0);
    c.quadraticCurveTo(0, 0, 0, r);
    c.quadraticCurveTo(0, 0, -r, 0);
    c.quadraticCurveTo(0, 0, 0, -r);
    c.fill();
  } else if (eff === 'confetti') {
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.scale(1, Math.cos(p.age * 0.015 + p.phase));
    c.fillStyle = p.color;
    c.fillRect(-p.size * 0.45, -p.size * 0.24, p.size * 0.9, p.size * 0.48);
  } else if (eff === 'fireflies') {
    const glow = p.size * (0.7 + 0.35 * Math.sin(p.age * 0.018 + p.phase));
    const g = c.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, glow);
    g.addColorStop(0, p.color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(p.x, p.y, glow, 0, Math.PI * 2);
    c.fill();
  } else if (eff === 'snowflakes') {
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.strokeStyle = p.color;
    c.lineWidth = Math.max(1, p.size * 0.11);
    c.lineCap = 'round';
    const sr = p.size * 0.5;
    for (let a = 0; a < 3; a++) {
      c.rotate(Math.PI / 3);
      c.beginPath();
      c.moveTo(-sr, 0);
      c.lineTo(sr, 0);
      c.stroke();
    }
  } else if (eff === 'bubbles') {
    const br = p.size * 0.55 * (0.65 + t * 0.55);
    c.strokeStyle = p.color;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(p.x, p.y, br, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.65)';
    c.beginPath();
    c.arc(p.x - br * 0.32, p.y - br * 0.32, Math.max(1, br * 0.22), 0, Math.PI * 2);
    c.fill();
  } else if (eff === 'embers') {
    const er = Math.max(1.2, p.size * 0.35 * (1 - t * 0.6));
    c.fillStyle = p.color;
    c.shadowColor = p.color;
    c.shadowBlur = 8;
    c.beginPath();
    c.arc(p.x, p.y, er, 0, Math.PI * 2);
    c.fill();
  } else if (eff === 'neon-sparks') {
    c.strokeStyle = p.color;
    c.lineWidth = Math.max(1.5, p.size * 0.16);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(p.x - p.vx * 4.5, p.y - p.vy * 4.5);
    c.stroke();
  } else if (eff === 'petals') {
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.fillStyle = p.color;
    c.beginPath();
    c.ellipse(0, 0, p.size * 0.52, p.size * 0.28, 0, 0, Math.PI * 2);
    c.fill();
  } else if (eff === 'hearts') {
    c.translate(p.x, p.y);
    const hs = p.size * 0.065 * (0.85 + t * 0.25);
    c.scale(hs, hs);
    c.fillStyle = p.color;
    c.beginPath();
    c.moveTo(0, 3);
    c.bezierCurveTo(0, -3, -8, -3, -8, 2);
    c.bezierCurveTo(-8, 6, 0, 10, 0, 12);
    c.bezierCurveTo(0, 10, 8, 6, 8, 2);
    c.bezierCurveTo(8, -3, 0, -3, 0, 3);
    c.fill();
  } else if (eff === 'stars') {
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.fillStyle = p.color;
    const stR = p.size * 0.55 * (1 - t * 0.35);
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const rad = k % 2 === 0 ? stR : stR * 0.44;
      const ka = (k * Math.PI) / 5 - Math.PI / 2;
      if (k === 0) c.moveTo(Math.cos(ka) * rad, Math.sin(ka) * rad);
      else c.lineTo(Math.cos(ka) * rad, Math.sin(ka) * rad);
    }
    c.closePath();
    c.fill();
  } else if (eff === 'geometric-shards') {
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.fillStyle = p.color;
    const gr = p.size * 0.55 * (1 - t * 0.3);
    c.beginPath();
    if (p.seed > 0.5) {
      c.moveTo(0, -gr);
      c.lineTo(gr * 0.85, gr * 0.75);
      c.lineTo(-gr * 0.85, gr * 0.75);
    } else {
      c.moveTo(0, -gr);
      c.lineTo(gr * 0.7, 0);
      c.lineTo(0, gr);
      c.lineTo(-gr * 0.7, 0);
    }
    c.closePath();
    c.fill();
  } else if (eff === 'ink-splatter') {
    const ir = p.size * (0.35 + t * 0.7);
    c.fillStyle = p.color;
    c.beginPath();
    c.arc(p.x, p.y, ir, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(p.x + ir * 0.8, p.y - ir * 0.4, ir * 0.32, 0, Math.PI * 2);
    c.fill();
  } else if (eff === 'ripple-rings') {
    const rr = p.size * 0.4 + t * p.size * 2.6;
    c.strokeStyle = p.color;
    c.lineWidth = Math.max(1, 2.2 * (1 - t));
    c.beginPath();
    c.arc(p.x, p.y, rr, 0, Math.PI * 2);
    c.stroke();
  } else if (eff === 'pixel-bits') {
    const px = Math.round(p.x / 4) * 4;
    const py = Math.round(p.y / 4) * 4;
    const ps = Math.max(3, Math.round(p.size * 0.55 * (1 - t * 0.35)));
    c.fillStyle = p.color;
    c.fillRect(px - ps / 2, py - ps / 2, ps, ps);
  } else if (eff === 'matrix-glyphs') {
    c.fillStyle = p.color;
    c.font = `700 ${Math.round(Math.max(9, p.size))}px ui-monospace, monospace`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(p.glyph, p.x, p.y);
  } else if (eff === 'music-notes') {
    c.fillStyle = p.color;
    c.font = `700 ${Math.round(Math.max(11, p.size * 1.15))}px serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(p.glyph, p.x, p.y);
  } else if (eff === 'aurora-ribbons') {
    const ar = p.size * (1.2 + t * 1.6);
    const ag = c.createRadialGradient(p.x, p.y, 1, p.x, p.y, ar);
    ag.addColorStop(0, p.color);
    ag.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = alpha * 0.45;
    c.fillStyle = ag;
    c.beginPath();
    c.arc(p.x, p.y, ar, 0, Math.PI * 2);
    c.fill();
  } else if (eff === 'lightning-arcs') {
    c.strokeStyle = p.color;
    c.lineWidth = Math.max(1.2, 2.2 * (1 - t));
    c.beginPath();
    let lx = p.x;
    let ly = p.y;
    c.moveTo(lx, ly);
    for (let seg = 0; seg < 4; seg++) {
      lx += p.vx * 3.2 + (Math.random() - 0.5) * p.size * 0.9;
      ly += p.vy * 3.2 + (Math.random() - 0.5) * p.size * 0.9;
      c.lineTo(lx, ly);
    }
    c.stroke();
  } else if (eff === 'orbiting-satellites') {
    const oa = p.phase + p.age * 0.012 * speedMul;
    const orad = p.orbitR * (0.4 + t * 0.9);
    const ox = p.ox + Math.cos(oa) * orad;
    const oy = p.oy + Math.sin(oa) * orad;
    c.fillStyle = p.color;
    c.beginPath();
    c.arc(ox, oy, Math.max(1.8, p.size * 0.28 * (1 - t * 0.4)), 0, Math.PI * 2);
    c.fill();
  } else if (eff === 'cosmic-comet') {
    c.strokeStyle = p.color;
    c.lineWidth = Math.max(1.5, p.size * 0.22 * (1 - t * 0.6));
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(p.x - p.vx * 6, p.y - p.vy * 6);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(p.x, p.y, Math.max(1.2, p.size * 0.16 * (1 - t * 0.5)), 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

export const CustomPointerOverlay: React.FC<CustomPointerOverlayProps> = ({
  config,
  scope,
  containerRef,
  forceActive = false,
  overlayRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cfgRef = useRef<CustomPointerConfig>(normalizeCustomPointerConfig(config));
  cfgRef.current = normalizeCustomPointerConfig(config);

  const isActive = forceActive || (cfgRef.current.enabled && (scope === 'container' || cfgRef.current.applyInAdmin));

  useEffect(() => {
    if (!isActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const hostEl = scope === 'container' ? containerRef?.current || null : null;
    if (scope === 'container' && !hostEl) return;

    let vw = 300;
    let vh = 200;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      if (scope === 'container' && hostEl) {
        const r = hostEl.getBoundingClientRect();
        vw = Math.max(1, r.width);
        vh = Math.max(1, r.height);
      } else {
        vw = Math.max(1, window.innerWidth);
        vh = Math.max(1, window.innerHeight);
      }
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let ro: ResizeObserver | null = null;
    if (scope === 'container' && hostEl && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize);
      ro.observe(hostEl);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    const st = {
      visible: false,
      inTouch: false,
      touchAlpha: 1,
      touchFadeStart: 0,
      tx: vw * 0.5,
      ty: vh * 0.5,
      cx: vw * 0.5,
      cy: vh * 0.5,
      vx: 0,
      vy: 0,
      angle: 0,
      scale: 1,
      hovering: false,
      pressing: false,
      hueTick: 0,
      lastSpawnDist: 0,
      trail: [] as Array<{ x: number; y: number; angle: number }>,
      particles: [] as ParticleNode[],
      ripples: [] as RippleNode[],
    };

    const syncTrailLen = () => {
      const target = cfgRef.current.trail.enabled ? Math.max(1, Math.min(36, cfgRef.current.trail.count)) : 0;
      while (st.trail.length < target) {
        const last = st.trail[st.trail.length - 1] || { x: st.cx, y: st.cy, angle: st.angle };
        st.trail.push({ ...last });
      }
      if (st.trail.length > target) st.trail.length = target;
    };
    syncTrailLen();

    const pickColor = (eff: string, idx: number): string => {
      const p = cfgRef.current.particles;
      if (p.colorMode === 'single') return p.customColor;
      if (p.colorMode === 'rainbow') return `hsl(${Math.round((st.hueTick + idx * 37) % 360)},90%,60%)`;
      const pal = PALETTE_MAP[eff] || ['#38bdf8', '#818cf8', '#f472b6'];
      return pal[Math.floor(Math.random() * pal.length)];
    };

    const spawnParticles = (x: number, y: number, vx: number, vy: number, isBurst: boolean) => {
      const pcfg = cfgRef.current.particles;
      const eff = pcfg.effect;
      if (!eff || eff === 'none') return;
      let n = isBurst ? Math.min(18, Math.max(4, pcfg.count * 2)) : Math.max(1, pcfg.count);
      if (eff === 'ripple-rings') n = isBurst ? 2 : 1;
      if (eff === 'aurora-ribbons') n = isBurst ? 3 : 1;
      if (eff === 'lightning-arcs') n = isBurst ? 4 : Math.min(2, n);

      for (let i = 0; i < n; i++) {
        if (st.particles.length >= 220) st.particles.shift();
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.45 + Math.random() * 1.45) * pcfg.speed * (isBurst ? 1.55 : 1);
        let pvx = Math.cos(ang) * spd;
        let pvy = Math.sin(ang) * spd;
        const life = pcfg.lifetimeMs * (0.7 + Math.random() * 0.6);
        const sz = pcfg.size * (0.65 + Math.random() * 0.7);
        const color = pickColor(eff, i);

        if (eff === 'snowflakes' || eff === 'petals') {
          pvx = (Math.random() - 0.5) * 1.2 * pcfg.speed;
          pvy = (0.5 + Math.random() * 1.1) * pcfg.speed;
        } else if (eff === 'bubbles' || eff === 'embers' || eff === 'hearts' || eff === 'music-notes') {
          pvx = (Math.random() - 0.5) * 1.1 * pcfg.speed;
          pvy = -(0.7 + Math.random() * 1.5) * pcfg.speed;
        } else if (eff === 'matrix-glyphs') {
          pvx = (Math.random() - 0.5) * 0.3;
          pvy = (1.0 + Math.random() * 1.8) * pcfg.speed;
        } else if (eff === 'cosmic-comet') {
          pvx = -vx * 0.14 + (Math.random() - 0.5) * 1.2 * pcfg.speed;
          pvy = -vy * 0.14 + (Math.random() - 0.5) * 1.2 * pcfg.speed;
        } else if (eff === 'confetti') {
          pvx = Math.cos(ang) * spd * 1.6;
          pvy = Math.sin(ang) * spd * 1.4 - 1.2;
        }

        st.particles.push({
          eff,
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          ox: x,
          oy: y,
          vx: pvx,
          vy: pvy,
          size: sz,
          age: 0,
          life,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.18,
          phase: Math.random() * Math.PI * 2,
          orbitR: 8 + Math.random() * 18,
          color,
          glyph:
            eff === 'music-notes'
              ? NOTES[Math.floor(Math.random() * NOTES.length)]
              : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          seed: Math.random(),
        });
      }
    };

    const spawnRipple = (x: number, y: number) => {
      st.ripples.push({
        x,
        y,
        age: 0,
        life: 540,
        maxR: Math.max(38, cfgRef.current.sizePx * 1.9),
      });
    };

    let rafId = 0;
    let lastTs = performance.now();

    const wake = () => {
      if (!rafId && document.visibilityState !== 'hidden') {
        lastTs = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };

    const loop = (now: number) => {
      rafId = 0;
      if (document.visibilityState === 'hidden') return;
      const c = cfgRef.current;
      syncTrailLen();

      const dt = Math.min(48, Math.max(4, now - lastTs));
      lastTs = now;
      st.hueTick = (st.hueTick + dt * 0.12) % 360;

      ctx.clearRect(0, 0, vw, vh);

      if (st.touchFadeStart > 0) {
        const elapsed = now - st.touchFadeStart;
        const fadeDur = Math.max(150, c.touchscreen.fadeOutMs || 650);
        st.touchAlpha = Math.max(0, 1 - elapsed / fadeDur);
        if (st.touchAlpha <= 0.005) {
          st.visible = false;
          st.touchFadeStart = 0;
        }
      }

      const smoothFactor = c.smoothness <= 1 ? 1 : Math.max(0.08, 1 - (c.smoothness / 100) * 0.88);
      const k = 1 - Math.pow(1 - smoothFactor, dt / 16.67);
      const dx = st.tx - st.cx;
      const dy = st.ty - st.cy;
      st.cx += dx * k;
      st.cy += dy * k;

      if (c.rotationFollow && (Math.abs(st.vx) > 0.6 || Math.abs(st.vy) > 0.6)) {
        const targetAng = Math.atan2(st.vy, st.vx) + Math.PI / 2;
        let diff = targetAng - st.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        st.angle += diff * 0.22;
      } else if (!c.rotationFollow) {
        st.angle = 0;
      }

      const targetScale = st.pressing ? c.clickScale : st.hovering ? c.hoverScale : 1;
      st.scale += (targetScale - st.scale) * 0.24;

      if (st.trail.length > 0 && st.visible) {
        const lag = Math.max(0.12, Math.min(0.85, c.trail.lag));
        const stiffness = Math.max(0.10, 1 - lag * 0.88);
        const follow = 1 - Math.pow(1 - stiffness, dt / 16.67);
        st.trail[0].x += (st.cx - st.trail[0].x) * follow;
        st.trail[0].y += (st.cy - st.trail[0].y) * follow;
        st.trail[0].angle = st.angle;
        for (let j = 1; j < st.trail.length; j++) {
          st.trail[j].x += (st.trail[j - 1].x - st.trail[j].x) * follow;
          st.trail[j].y += (st.trail[j - 1].y - st.trail[j].y) * follow;
          st.trail[j].angle = st.trail[j - 1].angle;
        }
      }

      // Draw touch ripples
      for (let ri = st.ripples.length - 1; ri >= 0; ri--) {
        const rp = st.ripples[ri];
        rp.age += dt;
        if (rp.age >= rp.life) {
          st.ripples.splice(ri, 1);
          continue;
        }
        const rt = rp.age / rp.life;
        const ease = 1 - Math.pow(1 - rt, 3);
        ctx.save();
        ctx.strokeStyle = hexToRgba(c.strokeColor, (1 - rt) * 75);
        ctx.fillStyle = hexToRgba(c.fillColor, (1 - rt) * 18);
        ctx.lineWidth = Math.max(1, 2.5 * (1 - rt));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, 8 + ease * rp.maxR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw particles
      for (let pi = st.particles.length - 1; pi >= 0; pi--) {
        const p = st.particles[pi];
        p.age += dt;
        if (p.age >= p.life) {
          st.particles.splice(pi, 1);
          continue;
        }
        const step = dt / 16.67;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.rot += p.vrot * step;
        if (p.eff === 'confetti') {
          p.vy += 0.08 * step;
          p.vx *= 0.985;
        } else if (p.eff === 'snowflakes' || p.eff === 'petals') {
          p.x += Math.sin(p.age * 0.006 + p.phase) * 0.65 * step;
        } else if (p.eff === 'fireflies' || p.eff === 'hearts' || p.eff === 'music-notes') {
          p.x += Math.sin(p.age * 0.008 + p.phase) * 0.55 * step;
        } else if (p.eff === 'embers') {
          p.x += Math.sin(p.age * 0.015 + p.phase) * 0.75 * step;
          p.vy -= 0.015 * step;
        } else if (p.eff === 'neon-sparks' || p.eff === 'cosmic-comet') {
          p.vx *= 0.96;
          p.vy *= 0.96;
        }
        drawParticleNode(ctx, p, c.particles.opacity, c.particles.speed);
      }

      const masterAlpha = (c.pointerOpacity / 100) * (st.inTouch ? st.touchAlpha : 1);
      const showCursor = st.visible && (!st.inTouch || c.touchscreen.showPointerOnTouch);

      if (showCursor && st.trail.length > 0) {
        const trailShape: CustomPointerShape =
          c.trail.shapeMode === 'match-pointer' ? c.shape : c.trail.shapeMode;
        for (let kIdx = st.trail.length - 1; kIdx >= 0; kIdx--) {
          const node = st.trail[kIdx];
          const tAlpha =
            computeTrailItemOpacity(
              kIdx,
              st.trail.length,
              c.trail.opacityStart,
              c.trail.opacityEnd,
              c.trail.fadeCurve
            ) * masterAlpha;
          const tScale = computeTrailItemScale(kIdx, st.trail.length, c.trail.sizeScaleEnd);
          let tFill: string;
          let tStroke: string;
          if (c.trail.colorMode === 'rainbow') {
            const h = st.hueTick + kIdx * 24;
            tFill = hslRainbow(h, c.fillOpacity / 100);
            tStroke = hslRainbow(h, c.strokeOpacity / 100);
          } else if (c.trail.colorMode === 'custom') {
            tFill = hexToRgba(c.trail.customColor, c.fillOpacity);
            tStroke = hexToRgba(c.trail.customColor, c.strokeOpacity);
          } else {
            tFill = hexToRgba(c.fillColor, c.fillOpacity);
            tStroke = hexToRgba(c.strokeColor, c.strokeOpacity);
          }
          drawCanvasShape(
            ctx,
            trailShape,
            node.x,
            node.y,
            c.sizePx * tScale * st.scale,
            node.angle,
            tFill,
            tStroke,
            c.strokeWidth,
            tAlpha
          );
        }
      }

      if (showCursor) {
        drawCanvasShape(
          ctx,
          c.shape,
          st.cx,
          st.cy,
          c.sizePx * st.scale,
          st.angle,
          hexToRgba(c.fillColor, c.fillOpacity),
          hexToRgba(c.strokeColor, c.strokeOpacity),
          c.strokeWidth,
          masterAlpha
        );
      }

      const trailMoving =
        st.visible &&
        st.trail.length > 0 &&
        Math.hypot(st.cx - st.trail[st.trail.length - 1].x, st.cy - st.trail[st.trail.length - 1].y) > 0.45;
      const pointerMoving =
        st.visible && (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35 || Math.abs(targetScale - st.scale) > 0.01);
      if (pointerMoving || trailMoving || st.particles.length > 0 || st.ripples.length > 0 || st.touchFadeStart > 0) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const toLocal = (clientX: number, clientY: number) => {
      if (scope === 'container' && hostEl) {
        const r = hostEl.getBoundingClientRect();
        return { x: clientX - r.left, y: clientY - r.top };
      }
      return { x: clientX, y: clientY };
    };

    const isInteractive = (el: EventTarget | null): boolean => {
      const node = el instanceof Element ? el : null;
      if (!node) return false;
      return Boolean(node.closest('a,button,[role="button"],summary,label,select,[data-cp-interactive="true"]'));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const pt = toLocal(e.clientX, e.clientY);
      st.inTouch = false;
      st.touchFadeStart = 0;
      st.touchAlpha = 1;
      if (!st.visible) {
        st.cx = pt.x;
        st.cy = pt.y;
        for (const item of st.trail) {
          item.x = pt.x;
          item.y = pt.y;
        }
      }
      st.vx = pt.x - st.tx;
      st.vy = pt.y - st.ty;
      st.tx = pt.x;
      st.ty = pt.y;
      st.visible = true;
      st.hovering = isInteractive(e.target);

      const dist = Math.hypot(st.vx, st.vy);
      st.lastSpawnDist += dist;
      const pTrigger = cfgRef.current.particles.trigger;
      if ((pTrigger === 'move' || pTrigger === 'both') && st.lastSpawnDist >= 14) {
        st.lastSpawnDist = 0;
        spawnParticles(pt.x, pt.y, st.vx, st.vy, false);
      }
      wake();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const pt = toLocal(e.clientX, e.clientY);
      st.pressing = true;
      st.tx = pt.x;
      st.ty = pt.y;
      const pTrigger = cfgRef.current.particles.trigger;
      if (pTrigger === 'click' || pTrigger === 'both') {
        spawnParticles(pt.x, pt.y, 0, 0, true);
      }
      wake();
    };

    const onPointerUp = () => {
      st.pressing = false;
      wake();
    };

    const onLeave = () => {
      st.visible = false;
      wake();
    };

    const onTouchStart = (e: TouchEvent) => {
      const tcfg = cfgRef.current.touchscreen;
      if (!tcfg.enabled) return;
      const t = e.touches[0];
      if (!t) return;
      const pt = toLocal(t.clientX, t.clientY);
      st.inTouch = true;
      st.touchAlpha = 1;
      st.touchFadeStart = 0;
      st.tx = pt.x;
      st.ty = pt.y;
      st.cx = pt.x;
      st.cy = pt.y;
      for (const item of st.trail) {
        item.x = pt.x;
        item.y = pt.y;
      }
      st.visible = (tcfg.mode === 'touch-follow' || tcfg.mode === 'tap-and-drag') && tcfg.showPointerOnTouch;
      if (tcfg.rippleOnTap && (tcfg.mode === 'tap-ripple' || tcfg.mode === 'tap-and-drag')) {
        spawnRipple(pt.x, pt.y);
      }
      if (tcfg.spawnParticlesOnTouch) {
        spawnParticles(pt.x, pt.y, 0, 0, true);
      }
      wake();
    };

    const onTouchMove = (e: TouchEvent) => {
      const tcfg = cfgRef.current.touchscreen;
      if (!tcfg.enabled || tcfg.mode === 'tap-ripple') return;
      const t = e.touches[0];
      if (!t) return;
      const pt = toLocal(t.clientX, t.clientY);
      st.inTouch = true;
      st.touchAlpha = 1;
      st.touchFadeStart = 0;
      st.vx = pt.x - st.tx;
      st.vy = pt.y - st.ty;
      st.tx = pt.x;
      st.ty = pt.y;
      st.visible = tcfg.showPointerOnTouch;
      st.lastSpawnDist += Math.hypot(st.vx, st.vy);
      if (tcfg.spawnParticlesOnTouch && st.lastSpawnDist >= 18) {
        st.lastSpawnDist = 0;
        spawnParticles(pt.x, pt.y, st.vx, st.vy, false);
      }
      wake();
    };

    const onTouchEnd = () => {
      if (st.inTouch) {
        st.touchFadeStart = performance.now();
        wake();
      }
    };

    const target: EventTarget = scope === 'container' && hostEl ? hostEl : window;
    target.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
    target.addEventListener('pointerdown', onPointerDown as EventListener, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    target.addEventListener('touchstart', onTouchStart as EventListener, { passive: true });
    target.addEventListener('touchmove', onTouchMove as EventListener, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    if (scope === 'container' && hostEl) {
      hostEl.addEventListener('pointerleave', onLeave);
    } else {
      document.addEventListener('mouseleave', onLeave);
    }

    if (overlayRef) {
      overlayRef.current = {
        triggerBurst: (bx, by) => {
          const px = bx ?? vw * 0.5;
          const py = by ?? vh * 0.5;
          st.inTouch = false;
          st.tx = px;
          st.ty = py;
          st.cx = px;
          st.cy = py;
          st.visible = true;
          spawnParticles(px, py, 2, -2, true);
          wake();
        },
        triggerTouchDemo: (bx, by) => {
          const px = bx ?? vw * 0.5;
          const py = by ?? vh * 0.5;
          const tcfg = cfgRef.current.touchscreen;
          st.inTouch = true;
          st.touchAlpha = 1;
          st.touchFadeStart = performance.now();
          st.tx = px;
          st.ty = py;
          st.cx = px;
          st.cy = py;
          for (const item of st.trail) {
            item.x = px;
            item.y = py;
          }
          st.visible = tcfg.showPointerOnTouch;
          if (tcfg.rippleOnTap) spawnRipple(px, py);
          if (tcfg.spawnParticlesOnTouch) spawnParticles(px, py, 0, 0, true);
          wake();
        },
      };
    }

    // Seed an initial gentle preview pose in container playground
    if (scope === 'container') {
      st.tx = vw * 0.52;
      st.ty = vh * 0.46;
      st.cx = vw * 0.52;
      st.cy = vh * 0.46;
      for (let i = 0; i < st.trail.length; i++) {
        st.trail[i].x = st.cx - (i + 1) * 8;
        st.trail[i].y = st.cy + Math.sin(i * 0.45) * 4;
      }
      st.visible = true;
      wake();
    }

    // Hide native cursor if global scope & enabled
    if (scope === 'global' && cfgRef.current.hideNativeCursor) {
      document.documentElement.classList.add('vsl-cp-admin-hide');
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', resize);
      target.removeEventListener('pointermove', onPointerMove as EventListener);
      target.removeEventListener('pointerdown', onPointerDown as EventListener);
      window.removeEventListener('pointerup', onPointerUp);
      target.removeEventListener('touchstart', onTouchStart as EventListener);
      target.removeEventListener('touchmove', onTouchMove as EventListener);
      window.removeEventListener('touchend', onTouchEnd);
      if (scope === 'container' && hostEl) {
        hostEl.removeEventListener('pointerleave', onLeave);
      } else {
        document.removeEventListener('mouseleave', onLeave);
        document.documentElement.classList.remove('vsl-cp-admin-hide');
      }
      if (overlayRef) overlayRef.current = null;
    };
  }, [isActive, scope, containerRef, overlayRef, config?.hideNativeCursor]);

  if (!isActive) return null;

  const blend = cfgRef.current.blendMode;

  return (
    <div
      aria-hidden="true"
      data-testid={scope === 'container' ? 'custom-pointer-stage-overlay' : 'custom-pointer-global-overlay'}
      className={
        scope === 'global'
          ? 'fixed inset-0 pointer-events-none z-[9999] overflow-hidden'
          : 'absolute inset-0 pointer-events-none z-20 overflow-hidden'
      }
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block pointer-events-none"
        style={blend !== 'normal' ? { mixBlendMode: blend } : undefined}
      />
    </div>
  );
};
