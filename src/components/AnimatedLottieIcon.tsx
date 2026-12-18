import React, { useEffect, useRef, useState } from 'react';
import { renderLottieDocFrame, type LottieJsonDoc } from '../utils/lottieRenderer';

export type AnimatedLottieIconName =
  | 'vault'
  | 'spark'
  | 'upload'
  | 'layers'
  | 'palette'
  | 'rocket'
  | 'compass'
  | 'store'
  | 'blocks'
  | 'motion';

function rgb(r: number, g: number, b: number): number[] {
  return [Number((r / 255).toFixed(3)), Number((g / 255).toFixed(3)), Number((b / 255).toFixed(3)), 1];
}

function makeOrbitLottie(
  primary: number[],
  secondary: number[],
  tertiary: number[],
  accent: number[]
): LottieJsonDoc {
  return {
    v: '5.9.0',
    fr: 60,
    ip: 0,
    op: 120,
    w: 100,
    h: 100,
    nm: 'verselio-icon',
    layers: [
      {
        ty: 4,
        nm: 'core-pulse',
        ip: 0,
        op: 120,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: { a: 0, k: [50, 50, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: {
            a: 1,
            k: [
              { t: 0, s: [88, 88, 100], e: [108, 108, 100] },
              { t: 60, s: [108, 108, 100], e: [88, 88, 100] },
              { t: 120, s: [88, 88, 100] },
            ],
          },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [28, 28] } },
              { ty: 'fl', c: { a: 0, k: primary }, o: { a: 0, k: 95 } },
            ],
          },
        ],
      },
      {
        ty: 4,
        nm: 'inner-ring',
        ip: 0,
        op: 120,
        ks: {
          o: { a: 0, k: 100 },
          r: {
            a: 1,
            k: [
              { t: 0, s: [0], e: [360] },
              { t: 120, s: [360] },
            ],
          },
          p: { a: 0, k: [50, 50, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [56, 56] } },
              { ty: 'st', c: { a: 0, k: secondary }, o: { a: 0, k: 55 }, w: { a: 0, k: 3.5 } },
              { ty: 'el', p: { a: 0, k: [28, 0] }, s: { a: 0, k: [11, 11] } },
              { ty: 'fl', c: { a: 0, k: secondary }, o: { a: 0, k: 100 } },
            ],
          },
        ],
      },
      {
        ty: 4,
        nm: 'outer-orbit',
        ip: 0,
        op: 120,
        ks: {
          o: { a: 0, k: 100 },
          r: {
            a: 1,
            k: [
              { t: 0, s: [360], e: [0] },
              { t: 120, s: [0] },
            ],
          },
          p: { a: 0, k: [50, 50, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [80, 80] } },
              { ty: 'st', c: { a: 0, k: tertiary }, o: { a: 0, k: 35 }, w: { a: 0, k: 2.5 } },
              { ty: 'el', p: { a: 0, k: [0, -40] }, s: { a: 0, k: [10, 10] } },
              { ty: 'fl', c: { a: 0, k: accent }, o: { a: 0, k: 100 } },
            ],
          },
        ],
      },
    ],
  };
}

function makeStackLottie(c1: number[], c2: number[], c3: number[]): LottieJsonDoc {
  return {
    v: '5.9.0',
    fr: 60,
    ip: 0,
    op: 120,
    w: 100,
    h: 100,
    nm: 'verselio-layers',
    layers: [
      {
        ty: 4,
        nm: 'card-top',
        ip: 0,
        op: 120,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: {
            a: 1,
            k: [
              { t: 0, s: [50, 28, 0], e: [50, 22, 0] },
              { t: 60, s: [50, 22, 0], e: [50, 28, 0] },
              { t: 120, s: [50, 28, 0] },
            ],
          },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              { ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [58, 16] }, r: { a: 0, k: 6 } },
              { ty: 'fl', c: { a: 0, k: c1 }, o: { a: 0, k: 100 } },
            ],
          },
        ],
      },
      {
        ty: 4,
        nm: 'card-mid',
        ip: 0,
        op: 120,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: {
            a: 1,
            k: [
              { t: 0, s: [50, 50, 0], e: [54, 50, 0] },
              { t: 60, s: [54, 50, 0], e: [50, 50, 0] },
              { t: 120, s: [50, 50, 0] },
            ],
          },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              { ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [64, 16] }, r: { a: 0, k: 6 } },
              { ty: 'fl', c: { a: 0, k: c2 }, o: { a: 0, k: 95 } },
            ],
          },
        ],
      },
      {
        ty: 4,
        nm: 'card-bot',
        ip: 0,
        op: 120,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: {
            a: 1,
            k: [
              { t: 0, s: [50, 72, 0], e: [50, 78, 0] },
              { t: 60, s: [50, 78, 0], e: [50, 72, 0] },
              { t: 120, s: [50, 72, 0] },
            ],
          },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              { ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [52, 16] }, r: { a: 0, k: 6 } },
              { ty: 'fl', c: { a: 0, k: c3 }, o: { a: 0, k: 90 } },
            ],
          },
        ],
      },
    ],
  };
}

function makeUploadLottie(): LottieJsonDoc {
  return {
    v: '5.9.0',
    fr: 60,
    ip: 0,
    op: 120,
    w: 100,
    h: 100,
    nm: 'verselio-upload',
    layers: [
      {
        ty: 4,
        nm: 'ring-pulse',
        ip: 0,
        op: 120,
        ks: {
          o: {
            a: 1,
            k: [
              { t: 0, s: [75], e: [15] },
              { t: 120, s: [15] },
            ],
          },
          r: { a: 0, k: 0 },
          p: { a: 0, k: [50, 52, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: {
            a: 1,
            k: [
              { t: 0, s: [68, 68, 100], e: [112, 112, 100] },
              { t: 120, s: [112, 112, 100] },
            ],
          },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [74, 74] } },
              { ty: 'st', c: { a: 0, k: rgb(14, 165, 233) }, o: { a: 0, k: 100 }, w: { a: 0, k: 3 } },
            ],
          },
        ],
      },
      {
        ty: 4,
        nm: 'arrow-lift',
        ip: 0,
        op: 120,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: {
            a: 1,
            k: [
              { t: 0, s: [50, 58, 0], e: [50, 40, 0] },
              { t: 60, s: [50, 40, 0], e: [50, 58, 0] },
              { t: 120, s: [50, 58, 0] },
            ],
          },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              {
                ty: 'sh',
                ks: {
                  a: 0,
                  k: {
                    c: false,
                    v: [
                      [-16, -2],
                      [0, -18],
                      [16, -2],
                    ],
                    i: [[0, 0], [0, 0], [0, 0]],
                    o: [[0, 0], [0, 0], [0, 0]],
                  },
                },
              },
              { ty: 'st', c: { a: 0, k: rgb(37, 99, 235) }, o: { a: 0, k: 100 }, w: { a: 0, k: 6 } },
            ],
          },
          {
            ty: 'gr',
            it: [
              {
                ty: 'sh',
                ks: {
                  a: 0,
                  k: {
                    c: false,
                    v: [
                      [0, -16],
                      [0, 16],
                    ],
                    i: [[0, 0], [0, 0]],
                    o: [[0, 0], [0, 0]],
                  },
                },
              },
              { ty: 'st', c: { a: 0, k: rgb(6, 182, 212) }, o: { a: 0, k: 100 }, w: { a: 0, k: 6 } },
            ],
          },
        ],
      },
      {
        ty: 4,
        nm: 'tray',
        ip: 0,
        op: 120,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: { a: 0, k: [50, 76, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              { ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [54, 10] }, r: { a: 0, k: 5 } },
              { ty: 'fl', c: { a: 0, k: rgb(16, 185, 129) }, o: { a: 0, k: 95 } },
            ],
          },
        ],
      },
    ],
  };
}

function makeWaveBarsLottie(): LottieJsonDoc {
  const colors = [rgb(249, 115, 22), rgb(245, 158, 11), rgb(236, 72, 153), rgb(139, 92, 246)];
  const xs = [24, 41, 59, 76];
  return {
    v: '5.9.0',
    fr: 60,
    ip: 0,
    op: 120,
    w: 100,
    h: 100,
    nm: 'verselio-motion',
    layers: xs.map((x, idx) => ({
      ty: 4,
      nm: `bar-${idx}`,
      ip: 0,
      op: 120,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [x, 50, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [100, idx % 2 === 0 ? 45 : 100, 100], e: [100, idx % 2 === 0 ? 115 : 42, 100] },
            { t: 60, s: [100, idx % 2 === 0 ? 115 : 42, 100], e: [100, idx % 2 === 0 ? 45 : 100, 100] },
            { t: 120, s: [100, idx % 2 === 0 ? 45 : 100, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [11, 52] }, r: { a: 0, k: 5 } },
            { ty: 'fl', c: { a: 0, k: colors[idx] }, o: { a: 0, k: 100 } },
          ],
        },
      ],
    })),
  };
}

export const ANIMATED_LOTTIE_ICONS: Record<AnimatedLottieIconName, LottieJsonDoc> = {
  vault: makeOrbitLottie(rgb(79, 70, 229), rgb(16, 185, 129), rgb(59, 130, 246), rgb(245, 158, 11)),
  spark: makeOrbitLottie(rgb(37, 99, 235), rgb(168, 85, 247), rgb(14, 165, 233), rgb(244, 63, 94)),
  upload: makeUploadLottie(),
  layers: makeStackLottie(rgb(59, 130, 246), rgb(139, 92, 246), rgb(20, 184, 166)),
  palette: makeOrbitLottie(rgb(217, 70, 239), rgb(249, 115, 22), rgb(14, 165, 233), rgb(16, 185, 129)),
  rocket: makeOrbitLottie(rgb(20, 184, 166), rgb(37, 99, 235), rgb(99, 102, 241), rgb(249, 115, 22)),
  compass: makeOrbitLottie(rgb(16, 185, 129), rgb(6, 182, 212), rgb(59, 130, 246), rgb(245, 158, 11)),
  store: makeOrbitLottie(rgb(244, 63, 94), rgb(245, 158, 11), rgb(168, 85, 247), rgb(16, 185, 129)),
  blocks: makeStackLottie(rgb(14, 165, 233), rgb(245, 158, 11), rgb(236, 72, 153)),
  motion: makeWaveBarsLottie(),
};

interface AnimatedLottieIconProps {
  name: AnimatedLottieIconName;
  size?: number;
  speed?: number;
  className?: string;
  label?: string;
}

export const AnimatedLottieIcon: React.FC<AnimatedLottieIconProps> = ({
  name,
  size = 36,
  speed = 0.7,
  className = '',
  label,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const doc = ANIMATED_LOTTIE_ICONS[name] || ANIMATED_LOTTIE_ICONS.spark;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      renderLottieDocFrame(ctx, doc, 0.25);
      return;
    }

    let rafId = 0;
    let visible = true;
    let progress = 0;
    let lastTs = performance.now();

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = Boolean(entries[0]?.isIntersecting);
            },
            { threshold: 0.05 }
          )
        : null;
    if (io) io.observe(canvas);

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      if (visible && !document.hidden) {
        progress = (progress + dt * speed * (hovered ? 1.55 : 0.65)) % 1;
        renderLottieDocFrame(ctx, doc, progress);
      }
      rafId = requestAnimationFrame(tick);
    };

    renderLottieDocFrame(ctx, doc, 0.12);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (io) io.disconnect();
    };
  }, [name, size, speed, hovered]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ width: size, height: size }}
      className={`inline-block shrink-0 select-none ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-vsl-lottie-icon={name}
    />
  );
};
