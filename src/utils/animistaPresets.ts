export type AnimistaCategory =
  | 'Swirl Entrances'
  | '3D Tilt & Flip'
  | 'Roll, Slit & Puff'
  | 'Bounce & Scale'
  | 'Text Focus & Tracking'
  | 'Attention & Loop'
  | 'Exits';

export interface AnimistaPreset {
  id: string;
  name: string;
  category: AnimistaCategory;
  defaultDurationMs: number;
  defaultEasing: string;
  keyframesBody: string;
}

export const ANIMISTA_CATEGORIES: AnimistaCategory[] = [
  'Swirl Entrances',
  '3D Tilt & Flip',
  'Roll, Slit & Puff',
  'Bounce & Scale',
  'Text Focus & Tracking',
  'Attention & Loop',
  'Exits',
];

export const ANIMISTA_PRESETS: AnimistaPreset[] = [
  // Swirl Entrances (explicitly matching animista.net/play/entrances/swirl-in/swirl-in-bottom-bck)
  {
    id: 'swirl-in-bottom-bck',
    name: 'Swirl In Bottom Bck',
    category: 'Swirl Entrances',
    defaultDurationMs: 650,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:rotate(540deg) scale(5);transform-origin:50% 100%;opacity:0}100%{transform:rotate(0) scale(1);transform-origin:50% 100%;opacity:1}`,
  },
  {
    id: 'swirl-in-fwd',
    name: 'Swirl In Fwd',
    category: 'Swirl Entrances',
    defaultDurationMs: 600,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:rotate(-540deg) scale(0);opacity:0}100%{transform:rotate(0) scale(1);opacity:1}`,
  },
  {
    id: 'swirl-in-bck',
    name: 'Swirl In Bck',
    category: 'Swirl Entrances',
    defaultDurationMs: 650,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:rotate(540deg) scale(5);opacity:0}100%{transform:rotate(0) scale(1);opacity:1}`,
  },
  {
    id: 'swirl-in-top-fwd',
    name: 'Swirl In Top Fwd',
    category: 'Swirl Entrances',
    defaultDurationMs: 600,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:rotate(-540deg) scale(0);transform-origin:50% 0;opacity:0}100%{transform:rotate(0) scale(1);transform-origin:50% 0;opacity:1}`,
  },
  {
    id: 'swirl-in-left-fwd',
    name: 'Swirl In Left Fwd',
    category: 'Swirl Entrances',
    defaultDurationMs: 600,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:rotate(-540deg) scale(0);transform-origin:0 50%;opacity:0}100%{transform:rotate(0) scale(1);transform-origin:0 50%;opacity:1}`,
  },
  {
    id: 'swirl-in-right-fwd',
    name: 'Swirl In Right Fwd',
    category: 'Swirl Entrances',
    defaultDurationMs: 600,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:rotate(-540deg) scale(0);transform-origin:100% 50%;opacity:0}100%{transform:rotate(0) scale(1);transform-origin:100% 50%;opacity:1}`,
  },
  // 3D Tilt & Flip
  {
    id: 'tilt-in-fwd-tr',
    name: 'Tilt In Fwd TR',
    category: '3D Tilt & Flip',
    defaultDurationMs: 600,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:rotateY(20deg) rotateX(35deg) translate(160px,-160px) skew(-35deg,10deg);opacity:0}100%{transform:rotateY(0) rotateX(0deg) translate(0,0) skew(0deg,0deg);opacity:1}`,
  },
  {
    id: 'tilt-in-bottom-1',
    name: 'Tilt In Bottom',
    category: '3D Tilt & Flip',
    defaultDurationMs: 600,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:rotateY(30deg) translateY(160px) skewY(-25deg);opacity:0}100%{transform:rotateY(0deg) translateY(0) skewY(0deg);opacity:1}`,
  },
  {
    id: 'flip-in-hor-bottom',
    name: 'Flip In Hor Bottom',
    category: '3D Tilt & Flip',
    defaultDurationMs: 550,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:rotateX(80deg);opacity:0}100%{transform:rotateX(0);opacity:1}`,
  },
  {
    id: 'flip-in-ver-right',
    name: 'Flip In Ver Right',
    category: '3D Tilt & Flip',
    defaultDurationMs: 550,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:rotateY(-80deg);opacity:0}100%{transform:rotateY(0);opacity:1}`,
  },
  {
    id: 'swing-in-top-fwd',
    name: 'Swing In Top Fwd',
    category: '3D Tilt & Flip',
    defaultDurationMs: 650,
    defaultEasing: 'cubic-bezier(0.175, 0.885, 0.320, 1.275)',
    keyframesBody: `0%{transform:rotateX(-100deg);transform-origin:top;opacity:0}100%{transform:rotateX(0deg);transform-origin:top;opacity:1}`,
  },
  // Roll, Slit & Puff
  {
    id: 'roll-in-left',
    name: 'Roll In Left',
    category: 'Roll, Slit & Puff',
    defaultDurationMs: 600,
    defaultEasing: 'ease-out',
    keyframesBody: `0%{transform:translateX(-220px) rotate(-540deg);opacity:0}100%{transform:translateX(0) rotate(0deg);opacity:1}`,
  },
  {
    id: 'roll-in-blurred-left',
    name: 'Roll In Blurred Left',
    category: 'Roll, Slit & Puff',
    defaultDurationMs: 650,
    defaultEasing: 'cubic-bezier(0.230, 1.000, 0.320, 1.000)',
    keyframesBody: `0%{transform:translateX(-240px) rotate(-720deg);filter:blur(24px);opacity:0}100%{transform:translateX(0) rotate(0deg);filter:blur(0);opacity:1}`,
  },
  {
    id: 'slit-in-vertical',
    name: 'Slit In Vertical',
    category: 'Roll, Slit & Puff',
    defaultDurationMs: 450,
    defaultEasing: 'ease-out',
    keyframesBody: `0%{transform:translateZ(-400px) rotateY(90deg);opacity:0}54%{transform:translateZ(-120px) rotateY(87deg);opacity:1}100%{transform:translateZ(0) rotateY(0);opacity:1}`,
  },
  {
    id: 'slit-in-diagonal-1',
    name: 'Slit In Diagonal',
    category: 'Roll, Slit & Puff',
    defaultDurationMs: 500,
    defaultEasing: 'ease-out',
    keyframesBody: `0%{transform:translateZ(-400px) rotate3d(1,1,0,90deg);opacity:0}54%{transform:translateZ(-120px) rotate3d(1,1,0,87deg);opacity:1}100%{transform:translateZ(0) rotate3d(1,1,0,0deg);opacity:1}`,
  },
  {
    id: 'puff-in-center',
    name: 'Puff In Center',
    category: 'Roll, Slit & Puff',
    defaultDurationMs: 700,
    defaultEasing: 'cubic-bezier(0.470, 0.000, 0.745, 0.715)',
    keyframesBody: `0%{transform:scale(2);filter:blur(4px);opacity:0}100%{transform:scale(1);filter:blur(0px);opacity:1}`,
  },
  // Bounce & Scale
  {
    id: 'bounce-in-top',
    name: 'Bounce In Top',
    category: 'Bounce & Scale',
    defaultDurationMs: 1100,
    defaultEasing: 'both',
    keyframesBody: `0%{transform:translateY(-220px);opacity:0}38%{transform:translateY(0);opacity:1}55%{transform:translateY(-42px)}72%{transform:translateY(0)}81%{transform:translateY(-18px)}90%{transform:translateY(0)}95%{transform:translateY(-6px)}100%{transform:translateY(0)}`,
  },
  {
    id: 'bounce-in-fwd',
    name: 'Bounce In Fwd',
    category: 'Bounce & Scale',
    defaultDurationMs: 1000,
    defaultEasing: 'ease-out',
    keyframesBody: `0%{transform:scale(0);opacity:0}38%{transform:scale(1);opacity:1}55%{transform:scale(0.75)}72%{transform:scale(1)}81%{transform:scale(0.88)}90%{transform:scale(1)}95%{transform:scale(0.96)}100%{transform:scale(1)}`,
  },
  {
    id: 'scale-in-center',
    name: 'Scale In Center',
    category: 'Bounce & Scale',
    defaultDurationMs: 500,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:scale(0);opacity:0}100%{transform:scale(1);opacity:1}`,
  },
  {
    id: 'slide-in-bck-center',
    name: 'Slide In Bck Center',
    category: 'Bounce & Scale',
    defaultDurationMs: 700,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{transform:scale(1.65);opacity:0}100%{transform:scale(1);opacity:1}`,
  },
  {
    id: 'fade-in-bck',
    name: 'Fade In Bck',
    category: 'Bounce & Scale',
    defaultDurationMs: 600,
    defaultEasing: 'cubic-bezier(0.390, 0.575, 0.565, 1.000)',
    keyframesBody: `0%{transform:scale(1.2);opacity:0}100%{transform:scale(1);opacity:1}`,
  },
  // Text Focus & Tracking
  {
    id: 'text-focus-in',
    name: 'Text Focus In',
    category: 'Text Focus & Tracking',
    defaultDurationMs: 850,
    defaultEasing: 'cubic-bezier(0.550, 0.085, 0.680, 0.530)',
    keyframesBody: `0%{filter:blur(12px);opacity:0}100%{filter:blur(0px);opacity:1}`,
  },
  {
    id: 'tracking-in-expand',
    name: 'Tracking In Expand',
    category: 'Text Focus & Tracking',
    defaultDurationMs: 700,
    defaultEasing: 'cubic-bezier(0.215, 0.610, 0.355, 1.000)',
    keyframesBody: `0%{letter-spacing:-0.45em;opacity:0}40%{opacity:0.6}100%{letter-spacing:normal;opacity:1}`,
  },
  {
    id: 'focus-in-expand',
    name: 'Focus In Expand',
    category: 'Text Focus & Tracking',
    defaultDurationMs: 800,
    defaultEasing: 'cubic-bezier(0.250, 0.460, 0.450, 0.940)',
    keyframesBody: `0%{letter-spacing:-0.4em;filter:blur(10px);opacity:0}100%{letter-spacing:normal;filter:blur(0);opacity:1}`,
  },
  // Attention & Loop
  {
    id: 'jello-horizontal',
    name: 'Jello Horizontal',
    category: 'Attention & Loop',
    defaultDurationMs: 900,
    defaultEasing: 'ease-in-out',
    keyframesBody: `0%{transform:scale3d(1,1,1)}30%{transform:scale3d(1.25,0.75,1)}40%{transform:scale3d(0.75,1.25,1)}50%{transform:scale3d(1.15,0.85,1)}65%{transform:scale3d(0.95,1.05,1)}75%{transform:scale3d(1.05,0.95,1)}100%{transform:scale3d(1,1,1)}`,
  },
  {
    id: 'wobble-hor-bottom',
    name: 'Wobble Hor Bottom',
    category: 'Attention & Loop',
    defaultDurationMs: 800,
    defaultEasing: 'ease-in-out',
    keyframesBody: `0%,100%{transform:translateX(0);transform-origin:50% 50%}15%{transform:translateX(-24px) rotate(-6deg)}30%{transform:translateX(12px) rotate(6deg)}45%{transform:translateX(-12px) rotate(-3.6deg)}60%{transform:translateX(8px) rotate(2.4deg)}75%{transform:translateX(-5px) rotate(-1.2deg)}`,
  },
  {
    id: 'heartbeat',
    name: 'Heartbeat',
    category: 'Attention & Loop',
    defaultDurationMs: 1400,
    defaultEasing: 'ease-in-out',
    keyframesBody: `0%{transform:scale(1)}10%{transform:scale(0.91)}17%{transform:scale(0.98)}33%{transform:scale(0.87)}45%{transform:scale(1)}100%{transform:scale(1)}`,
  },
  {
    id: 'vibrate-1',
    name: 'Vibrate Pulse',
    category: 'Attention & Loop',
    defaultDurationMs: 360,
    defaultEasing: 'linear',
    keyframesBody: `0%{transform:translate(0)}20%{transform:translate(-2px,2px)}40%{transform:translate(-2px,-2px)}60%{transform:translate(2px,2px)}80%{transform:translate(2px,-2px)}100%{transform:translate(0)}`,
  },
  // Exits
  {
    id: 'swirl-out-bck',
    name: 'Swirl Out Bck',
    category: 'Exits',
    defaultDurationMs: 600,
    defaultEasing: 'ease-in',
    keyframesBody: `0%{transform:rotate(0) scale(1);opacity:1}100%{transform:rotate(-540deg) scale(0);opacity:0}`,
  },
  {
    id: 'puff-out-center',
    name: 'Puff Out Center',
    category: 'Exits',
    defaultDurationMs: 750,
    defaultEasing: 'cubic-bezier(0.165, 0.840, 0.440, 1.000)',
    keyframesBody: `0%{transform:scale(1);filter:blur(0px);opacity:1}100%{transform:scale(2);filter:blur(4px);opacity:0}`,
  },
  {
    id: 'slide-out-bck-center',
    name: 'Slide Out Bck Center',
    category: 'Exits',
    defaultDurationMs: 550,
    defaultEasing: 'cubic-bezier(0.550, 0.085, 0.680, 0.530)',
    keyframesBody: `0%{transform:scale(1);opacity:1}100%{transform:scale(0.25);opacity:0}`,
  },
];

export function getAnimistaPresetById(id?: string): AnimistaPreset | undefined {
  if (!id) return undefined;
  return ANIMISTA_PRESETS.find((p) => p.id === id);
}

export function buildAnimistaCssRule(opts: {
  presetId: string;
  durationMs?: number;
  delayMs?: number;
  easing?: string;
  iterations?: '1' | '2' | 'infinite';
  direction?: 'normal' | 'reverse' | 'alternate';
  selector?: string;
}): string {
  const preset = getAnimistaPresetById(opts.presetId);
  if (!preset) return '';
  const dur = Math.max(120, Math.min(8000, Math.round(Number(opts.durationMs) || preset.defaultDurationMs)));
  const delay = Math.max(0, Math.min(5000, Math.round(Number(opts.delayMs) || 0)));
  const easing = (opts.easing || preset.defaultEasing || 'ease-out').replace(/[;{}]/g, '');
  const iter = opts.iterations === 'infinite' || opts.iterations === '2' ? opts.iterations : '1';
  const dir =
    opts.direction === 'reverse' || opts.direction === 'alternate' ? opts.direction : 'normal';
  const sel = opts.selector || `.vsl-animista-${preset.id}`;
  const animName = `vsl-ani-${preset.id}`;
  return (
    `@keyframes ${animName}{${preset.keyframesBody}}\n` +
    `${sel}{animation:${animName} ${dur}ms ${easing} ${delay}ms ${iter} ${dir} both;transform-box:fill-box;transform-origin:center;}`
  );
}
