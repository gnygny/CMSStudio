import type { MusicAnimatorConfig, MusicAnimatorVisualId } from '../types/cms';

export interface AudioFrameFeatures {
  time: number;
  dt: number;
  sub: number;
  bass: number;
  lowMid: number;
  mid: number;
  highMid: number;
  high: number;
  level: number;
  kick: number;
  snare: number;
  hat: number;
  beatCount: number;
  beatTriggered: boolean;
  centroid: number;
  bins: Float32Array;
  wave: Float32Array;
  isLiveAudio: boolean;
  sourceLabel: string;
}

export interface VisualRenderState {
  ridgelineHistory: Float32Array[];
  radarBlips: Array<{ angle: number; radius: number; life: number; size: number; accent: boolean }>;
  eventHistory: Array<{ lanes: [number, number, number, number]; kick: number }>;
  flowParticles: Array<{ x: number; y: number; vx: number; vy: number; hueMix: number; life: number }>;
  polarPeaks: Float32Array;
  spectrogramRows: Float32Array[];
  oscHistory: Float32Array[];
  sonarRipples: Array<{ x: number; y: number; r: number; life: number; accent: boolean }>;
  seqSteps: number[][];
  seqCursor: number;
  seqTimer: number;
  lastBeatSeen: number;
  pointerX: number;
  pointerY: number;
  pointerActive: boolean;
}

export function createVisualRenderState(): VisualRenderState {
  const ridgelineHistory: Float32Array[] = [];
  for (let i = 0; i < 26; i++) {
    ridgelineHistory.push(new Float32Array(48));
  }
  const flowParticles = [];
  for (let i = 0; i < 160; i++) {
    flowParticles.push({
      x: Math.random(),
      y: Math.random(),
      vx: 0,
      vy: 0,
      hueMix: Math.random(),
      life: Math.random(),
    });
  }
  const spectrogramRows: Float32Array[] = [];
  for (let i = 0; i < 40; i++) {
    spectrogramRows.push(new Float32Array(48));
  }
  const oscHistory: Float32Array[] = [];
  for (let i = 0; i < 14; i++) {
    oscHistory.push(new Float32Array(48));
  }
  const seqSteps: number[][] = [];
  for (let l = 0; l < 6; l++) {
    seqSteps.push(new Array(24).fill(0));
  }
  return {
    ridgelineHistory,
    radarBlips: [],
    eventHistory: [],
    flowParticles,
    polarPeaks: new Float32Array(48),
    spectrogramRows,
    oscHistory,
    sonarRipples: [],
    seqSteps,
    seqCursor: 0,
    seqTimer: 0,
    lastBeatSeen: -1,
    pointerX: 0.5,
    pointerY: 0.5,
    pointerActive: false,
  };
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '#6f87c4').trim();
  const m = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(clean);
  if (!m) return [111, 135, 196];
  const raw = m[1];
  if (raw.length === 3) {
    return [
      parseInt(raw[0] + raw[0], 16),
      parseInt(raw[1] + raw[1], 16),
      parseInt(raw[2] + raw[2], 16),
    ];
  }
  return [
    parseInt(raw.slice(0, 2), 16),
    parseInt(raw.slice(2, 4), 16),
    parseInt(raw.slice(4, 6), 16),
  ];
}

export function rgba(rgb: [number, number, number], alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;
}

export function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

interface HookedMediaRecord {
  analyser: AnalyserNode;
  freq: Uint8Array<ArrayBuffer>;
  wave: Uint8Array<ArrayBuffer>;
  label: string;
}

interface GlobalAudioBus {
  ctx: AudioContext | null;
  hooked: WeakMap<HTMLMediaElement, HookedMediaRecord>;
  elements: Set<HTMLMediaElement>;
  activeElement: HTMLMediaElement | null;
  observerAttached: boolean;
  prevBassAvg: number;
  prevMidAvg: number;
  prevHighAvg: number;
  kickEnv: number;
  snareEnv: number;
  hatEnv: number;
  beatCount: number;
  lastBeatAt: number;
  smoothedBins: Float32Array;
  smoothedWave: Float32Array;
  demoMode: boolean;
  demoStartSec: number;
}

declare global {
  interface Window {
    __vslMusicAudioBus?: GlobalAudioBus;
  }
}

function detectElementLabel(el: HTMLMediaElement): string {
  if (el.closest('[data-vsl-vinyl-player]')) return 'Vinyl Player';
  if (el.closest('[data-vsl-audio-reader]')) return 'Audio Reader';
  if (el.closest('.vsl-music-player, .music-player')) return 'Music Player';
  if (el.closest('[data-vsl-video-stories]')) return 'Video Stories';
  if (el.closest('[data-vsl-video-hero]')) return 'Video Hero';
  if (el.closest('[data-vsl-music-animator]')) return 'Animator Track';
  return el.tagName === 'VIDEO' ? 'Page Video' : 'Page Audio';
}

export function ensureGlobalMusicAudioBus(): GlobalAudioBus | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (window.__vslMusicAudioBus) return window.__vslMusicAudioBus;

  const bus: GlobalAudioBus = {
    ctx: null,
    hooked: new WeakMap(),
    elements: new Set(),
    activeElement: null,
    observerAttached: false,
    prevBassAvg: 0.15,
    prevMidAvg: 0.15,
    prevHighAvg: 0.12,
    kickEnv: 0,
    snareEnv: 0,
    hatEnv: 0,
    beatCount: 0,
    lastBeatAt: 0,
    smoothedBins: new Float32Array(64),
    smoothedWave: new Float32Array(64),
    demoMode: false,
    demoStartSec: 0,
  };

  const ensureCtx = (): AudioContext | null => {
    if (bus.ctx) {
      if (bus.ctx.state === 'suspended') {
        bus.ctx.resume().catch(() => {});
      }
      return bus.ctx;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      bus.ctx = new Ctor();
      return bus.ctx;
    } catch {
      return null;
    }
  };

  const hookMediaElement = (el: HTMLMediaElement) => {
    if (!el || !(el instanceof HTMLMediaElement)) return;
    bus.elements.add(el);
    if (bus.hooked.has(el)) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const source = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      bus.hooked.set(el, {
        analyser,
        freq: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount)),
        wave: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount)),
        label: detectElementLabel(el),
      });
    } catch {
      // Cross-origin or already-connected element (e.g., WaveSurfer WebAudio); fallback envelope still tracks it cleanly.
    }
  };

  document.addEventListener(
    'play',
    (ev) => {
      const target = ev.target;
      if (target instanceof HTMLMediaElement) {
        bus.activeElement = target;
        hookMediaElement(target);
      }
    },
    true
  );

  const scanMedia = () => {
    document.querySelectorAll('audio, video').forEach((node) => {
      if (node instanceof HTMLMediaElement) {
        bus.elements.add(node);
        if (!node.paused && !node.ended && !node.muted) {
          bus.activeElement = node;
        }
      }
    });
  };
  scanMedia();

  if (typeof MutationObserver !== 'undefined' && document.body) {
    const mo = new MutationObserver(() => scanMedia());
    mo.observe(document.body, { childList: true, subtree: true });
    bus.observerAttached = true;
  }

  window.__vslMusicAudioBus = bus;
  return bus;
}

export function setGlobalDemoBeatActive(active: boolean): void {
  const bus = ensureGlobalMusicAudioBus();
  if (!bus) return;
  bus.demoMode = active;
  if (active) {
    bus.demoStartSec = performance.now() * 0.001;
  }
}

export function sampleAudioFeatures(
  cfg: MusicAnimatorConfig,
  nowSec: number,
  dt: number,
  localFallbackAudio?: HTMLAudioElement | null
): AudioFrameFeatures {
  const bus = ensureGlobalMusicAudioBus();
  const sens = cfg.sensitivity || 1.2;
  const smooth = Math.max(0.08, Math.min(0.92, cfg.smoothing ?? 0.72));
  const punch = cfg.beatPunch || 1.2;

  const bins = bus ? bus.smoothedBins : new Float32Array(64);
  const wave = bus ? bus.smoothedWave : new Float32Array(64);

  let playingEl: HTMLMediaElement | null = null;
  if (localFallbackAudio && !localFallbackAudio.paused && !localFallbackAudio.ended) {
    playingEl = localFallbackAudio;
  } else if (cfg.listenToAllPageAudio && bus) {
    if (bus.activeElement && !bus.activeElement.paused && !bus.activeElement.ended && !bus.activeElement.muted) {
      playingEl = bus.activeElement;
    } else {
      for (const el of bus.elements) {
        if (!el.isConnected) {
          bus.elements.delete(el);
          continue;
        }
        if (!el.paused && !el.ended && !el.muted && el.volume > 0) {
          playingEl = el;
          bus.activeElement = el;
          break;
        }
      }
    }
  }

  let rawSub = 0;
  let rawBass = 0;
  let rawLowMid = 0;
  let rawMid = 0;
  let rawHighMid = 0;
  let rawHigh = 0;
  let isLiveAudio = false;
  let sourceLabel = cfg.ambientIdleMotion ? 'Ambient Pulse' : 'Standby';
  let gotFftSignal = false;

  if (playingEl && bus) {
    isLiveAudio = true;
    sourceLabel = detectElementLabel(playingEl);
    const rec = bus.hooked.get(playingEl);
    if (rec && bus.ctx && bus.ctx.state === 'running') {
      rec.analyser.getByteFrequencyData(rec.freq);
      rec.analyser.getByteTimeDomainData(rec.wave);
      let energySum = 0;
      for (let i = 0; i < 64; i++) {
        const srcIdx = Math.min(rec.freq.length - 1, Math.floor((i / 64) * rec.freq.length * 0.85));
        const val = Math.min(1, (rec.freq[srcIdx] / 255) * sens);
        energySum += val;
        bins[i] = bins[i] * smooth + val * (1 - smooth);
        const wIdx = Math.min(rec.wave.length - 1, Math.floor((i / 64) * rec.wave.length));
        const wv = ((rec.wave[wIdx] - 128) / 128) * sens;
        wave[i] = wave[i] * (smooth * 0.65) + wv * (1 - smooth * 0.65);
      }
      if (energySum > 0.22) {
        gotFftSignal = true;
      }
    }
    // If element is playing but WebAudio FFT is unavailable (CORS / muted context), derive lively synced rhythm from media clock
    if (!gotFftSignal) {
      const t = (playingEl.currentTime || nowSec) * (playingEl.playbackRate || 1);
      const bpm = 118;
      const beat = (t * bpm) / 60;
      const bFrac = beat - Math.floor(beat);
      const kickPulse = Math.exp(-bFrac * 6.5);
      const snareFrac = ((beat + 0.5) % 2) / 2;
      const snarePulse = snareFrac < 0.25 ? Math.exp(-snareFrac * 18) : 0;
      const hatPulse = Math.exp(-((beat * 4) % 1) * 9) * 0.65;
      for (let i = 0; i < 64; i++) {
        const x = i / 63;
        const bassBell = Math.exp(-Math.pow(x * 5.2, 2)) * (0.28 + 0.72 * kickPulse);
        const midBell =
          Math.exp(-Math.pow((x - 0.36) * 4.5, 2)) *
          (0.2 + 0.5 * snarePulse + 0.25 * Math.sin(t * 2.4 + i * 0.28) * 0.5 + 0.12);
        const highBell =
          Math.exp(-Math.pow((x - 0.78) * 5, 2)) *
          (0.12 + 0.6 * hatPulse + 0.18 * Math.cos(t * 6.1 + i * 0.4) * 0.5 + 0.1);
        const v = Math.max(0, Math.min(1, (bassBell + midBell + highBell) * sens * 0.85));
        bins[i] = bins[i] * smooth + v * (1 - smooth);
        const wv =
          Math.sin(t * 14 + i * 0.42) * (0.35 + 0.55 * kickPulse) +
          Math.sin(t * 37 + i * 0.9) * (0.18 + 0.3 * snarePulse);
        wave[i] = wave[i] * 0.5 + Math.max(-1, Math.min(1, wv)) * 0.5;
      }
    }
  } else if (bus?.demoMode) {
    // Active Studio Demo Beat: rich musical 122 BPM rhythm for auditioning all 45 visuals
    isLiveAudio = true;
    sourceLabel = 'Demo Rhythm (122 BPM)';
    const t = nowSec;
    const beat = (t * 122) / 60;
    const bFrac = beat - Math.floor(beat);
    const kickPulse = Math.exp(-bFrac * 6.2);
    const barPos = beat % 4;
    const snarePulse =
      (barPos >= 1 && barPos < 1.35 ? Math.exp(-(barPos - 1) * 10) : 0) +
      (barPos >= 3 && barPos < 3.35 ? Math.exp(-(barPos - 3) * 10) : 0);
    const hatPulse = Math.exp(-((beat * 2) % 1) * 10) * 0.7;
    const arpFreq = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(beat * 0.75));
    for (let i = 0; i < 64; i++) {
      const x = i / 63;
      const subComp = Math.exp(-Math.pow(x * 7.5, 2)) * (0.25 + 0.78 * kickPulse);
      const arpComp = Math.exp(-Math.pow((x - arpFreq) * 7.0, 2)) * (0.45 + 0.35 * Math.sin(t * 4.5 + i * 0.2));
      const snareComp = Math.exp(-Math.pow((x - 0.46) * 5.2, 2)) * snarePulse * 0.85;
      const hatComp = Math.exp(-Math.pow((x - 0.82) * 6.0, 2)) * hatPulse;
      const v = Math.max(0, Math.min(1, (subComp + arpComp + snareComp + hatComp) * sens * 0.82));
      bins[i] = bins[i] * smooth + v * (1 - smooth);
      const wv =
        Math.sin(t * 16 + i * 0.34) * (0.3 + 0.55 * kickPulse) +
        Math.cos(t * 29 + i * 0.75) * (0.15 + 0.35 * snarePulse);
      wave[i] = wave[i] * 0.45 + Math.max(-1, Math.min(1, wv)) * 0.55;
    }
  } else if (cfg.ambientIdleMotion) {
    // Subtle organic breathing motion while waiting for any audio block to play
    const t = nowSec * 0.85;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.1);
    for (let i = 0; i < 64; i++) {
      const x = i / 63;
      const v =
        (0.14 + 0.22 * pulse * Math.exp(-Math.pow((x - 0.14) * 5, 2)) +
          0.16 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 0.22)) * Math.exp(-Math.pow((x - 0.48) * 3.2, 2)) +
          0.1 * (0.5 + 0.5 * Math.cos(t * 2.8 - i * 0.35))) *
        Math.min(1.4, sens);
      bins[i] = bins[i] * 0.86 + Math.min(0.68, v) * 0.14;
      wave[i] = Math.sin(t * 4.2 + i * 0.26) * 0.24 + Math.cos(t * 7.1 + i * 0.52) * 0.1;
    }
  } else {
    for (let i = 0; i < 64; i++) {
      bins[i] *= 0.88;
      wave[i] *= 0.85;
    }
  }

  const avgRange = (from: number, to: number): number => {
    let sum = 0;
    const count = Math.max(1, to - from);
    for (let i = from; i < to; i++) sum += bins[i] || 0;
    return Math.min(1, sum / count);
  };

  rawSub = avgRange(0, 5);
  rawBass = avgRange(4, 12);
  rawLowMid = avgRange(12, 22);
  rawMid = avgRange(22, 36);
  rawHighMid = avgRange(36, 50);
  rawHigh = avgRange(50, 64);

  let weightedSum = 0;
  let totalWeight = 0.0001;
  for (let i = 0; i < 64; i++) {
    weightedSum += (i / 63) * bins[i];
    totalWeight += bins[i];
  }
  const centroid = Math.min(1, weightedSum / totalWeight);
  const level = Math.min(1, rawSub * 0.25 + rawBass * 0.26 + rawMid * 0.25 + rawHighMid * 0.14 + rawHigh * 0.1);

  let beatTriggered = false;
  if (bus) {
    const bassCombined = rawSub * 0.6 + rawBass * 0.4;
    const bassFlux = Math.max(0, bassCombined - bus.prevBassAvg * 1.12);
    bus.prevBassAvg = bus.prevBassAvg * 0.92 + bassCombined * 0.08;
    bus.prevMidAvg = bus.prevMidAvg * 0.9 + rawMid * 0.1;
    bus.prevHighAvg = bus.prevHighAvg * 0.9 + rawHigh * 0.1;

    if (bassFlux > 0.075 && nowSec - bus.lastBeatAt > 0.22) {
      bus.beatCount += 1;
      bus.lastBeatAt = nowSec;
      beatTriggered = true;
      bus.kickEnv = Math.min(1, Math.max(bus.kickEnv, Math.min(1, (0.55 + bassFlux * 2.8) * punch)));
    } else {
      bus.kickEnv = Math.max(0, bus.kickEnv - dt * 3.1);
    }

    const midFlux = Math.max(0, rawMid - bus.prevMidAvg * 1.15);
    bus.snareEnv = Math.max(Math.min(1, midFlux * 3.4 * punch), Math.max(0, bus.snareEnv - dt * 4.2));

    const highFlux = Math.max(0, rawHigh - bus.prevHighAvg * 1.12);
    bus.hatEnv = Math.max(Math.min(1, highFlux * 3.6 * punch), Math.max(0, bus.hatEnv - dt * 5.2));
  }

  return {
    time: nowSec,
    dt,
    sub: rawSub,
    bass: rawBass,
    lowMid: rawLowMid,
    mid: rawMid,
    highMid: rawHighMid,
    high: rawHigh,
    level,
    kick: bus ? bus.kickEnv : rawSub,
    snare: bus ? bus.snareEnv : rawMid,
    hat: bus ? bus.hatEnv : rawHigh,
    beatCount: bus ? bus.beatCount : 0,
    beatTriggered,
    centroid,
    bins,
    wave,
    isLiveAudio,
    sourceLabel,
  };
}

/**
 * Renders any of the 45 Music Animator visualizations onto a Canvas2D context.
 * Strictly zero text rendered inside any visualization.
 */
export function renderMusicAnimatorVisual(
  ctx: CanvasRenderingContext2D,
  visualId: MusicAnimatorVisualId,
  width: number,
  height: number,
  audio: AudioFrameFeatures,
  cfg: MusicAnimatorConfig,
  state: VisualRenderState,
  clipIntensity = 1,
  clipSpeed = 1
): void {
  const w = Math.max(10, width);
  const h = Math.max(10, height);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const minDim = Math.min(w, h);
  const t = audio.time * (cfg.motionSpeed || 1) * clipSpeed;
  const amp = Math.max(0.25, clipIntensity);
  const dens = cfg.density || 1;
  const glow = cfg.glowIntensity ?? 0.85;

  const pRgb = hexToRgb(cfg.primaryColor);
  const sRgb = hexToRgb(cfg.secondaryColor);
  const aRgb = hexToRgb(cfg.accentColor);
  const bgRgb = hexToRgb(cfg.backgroundColor);
  const isLightBg = bgRgb[0] * 0.299 + bgRgb[1] * 0.587 + bgRgb[2] * 0.114 > 145;
  const whiteRgb: [number, number, number] = isLightBg ? [24, 30, 44] : [238, 244, 255];

  const beat = Math.min(1, audio.kick * amp);
  const sub = Math.min(1, audio.sub * amp);
  const bass = Math.min(1, audio.bass * amp);
  const mid = Math.min(1, audio.mid * amp);
  const high = Math.min(1, audio.high * amp);
  const lvl = Math.min(1, audio.level * amp);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (visualId) {
    // 1. DNA HELIX
    case 'dna_helix': {
      const steps = Math.round(34 * dens);
      const cycles = 3.2;
      const ampY = h * (0.28 + 0.13 * bass + 0.07 * beat);
      const ptsA: Array<[number, number, number]> = [];
      const ptsB: Array<[number, number, number]> = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const bin = audio.bins[Math.min(63, Math.floor(u * 48))] * amp;
        const phase = u * Math.PI * 2 * cycles - t * 1.85;
        const mod = 1 + bin * 0.28;
        const yA = cy + Math.sin(phase) * ampY * mod;
        const yB = cy + Math.sin(phase + Math.PI) * ampY * mod;
        const zA = Math.cos(phase);
        ptsA.push([x, yA, zA]);
        ptsB.push([x, yB, -zA]);
      }
      // Base-pair vertical rungs
      for (let i = 0; i <= steps; i++) {
        const [x, yA] = ptsA[i];
        const [, yB] = ptsB[i];
        const bin = audio.bins[Math.min(63, Math.floor((i / steps) * 52))] * amp;
        const isHot = bin > 0.58 || (beat > 0.6 && i % 7 === Math.floor(t * 4) % 7);
        ctx.strokeStyle = isHot ? rgba(aRgb, 0.9) : rgba(sRgb, 0.42);
        ctx.lineWidth = isHot ? 2.1 : 1;
        ctx.beginPath();
        ctx.moveTo(x, yA);
        ctx.lineTo(x, yB);
        ctx.stroke();
      }
      // Two ribbons
      const drawStrand = (pts: Array<[number, number, number]>, primary: boolean) => {
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
          else ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.strokeStyle = primary ? rgba(pRgb, 0.92) : rgba(sRgb, 0.72);
        ctx.lineWidth = primary ? 2.6 : 1.6;
        ctx.stroke();
        for (let i = 0; i < pts.length; i++) {
          const [x, y, z] = pts[i];
          const bin = audio.bins[Math.min(63, Math.floor((i / pts.length) * 52))] * amp;
          const isAccent = bin > 0.52 || (i % 6 === 2 && beat > 0.4);
          const r = (2.2 + (z + 1) * 1.6 + bin * 3.5) * (primary ? 1 : 0.8);
          ctx.fillStyle = isAccent ? rgba(aRgb, 0.96) : z > 0.45 ? rgba(whiteRgb, 0.85) : rgba(pRgb, 0.85);
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      drawStrand(ptsB, false);
      drawStrand(ptsA, true);
      break;
    }

    // 2. STUDIO CONSOLE MIXER FADERS (Zero text)
    case 'mixer_faders': {
      const channels = 6;
      const padX = w * 0.08;
      const padY = h * 0.14;
      const usableW = w - padX * 2;
      const meterH = h - padY * 2;
      const colW = usableW / (channels + 1.35);
      const bands = [sub, bass, audio.lowMid * amp, mid, audio.highMid * amp, high];
      const segs = 24;
      for (let c = 0; c < channels; c++) {
        const x0 = padX + c * colW;
        // Divider hairline
        if (c > 0) {
          ctx.strokeStyle = rgba(sRgb, 0.32);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x0 - colW * 0.1, padY * 0.7);
          ctx.lineTo(x0 - colW * 0.1, h - padY * 0.7);
          ctx.stroke();
        }
        // Top status accent strip (no text)
        ctx.fillStyle = c === 0 ? rgba(aRgb, 0.85) : c === 3 ? rgba(whiteRgb, 0.85) : rgba(pRgb, 0.75);
        ctx.fillRect(x0 + 4, padY * 0.65, colW * 0.36, 3);
        const val = Math.min(1, bands[c] * 1.15);
        const lit = Math.round(val * segs);
        const ledW = Math.min(18, colW * 0.24);
        const segGap = meterH / segs;
        for (let sIdx = 0; sIdx < segs; sIdx++) {
          const sy = padY + meterH - (sIdx + 1) * segGap + 2;
          const isOn = sIdx < lit;
          ctx.fillStyle = isOn
            ? c === 0 && sIdx > segs * 0.68
              ? rgba(aRgb, 0.95)
              : c === 3
                ? rgba(whiteRgb, 0.92)
                : rgba(pRgb, 0.88)
            : rgba(sRgb, 0.22);
          ctx.fillRect(x0 + 4, sy, ledW, Math.max(2, segGap - 3));
        }
        // Fader rail & bright cap
        const railX = x0 + colW * 0.56;
        ctx.strokeStyle = rgba(sRgb, 0.55);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(railX, padY);
        ctx.lineTo(railX, padY + meterH);
        ctx.stroke();
        // Tick marks
        for (let tk = 0; tk <= 4; tk++) {
          const ty = padY + (tk / 4) * meterH;
          ctx.beginPath();
          ctx.moveTo(railX + colW * 0.18, ty);
          ctx.lineTo(railX + colW * 0.26, ty);
          ctx.stroke();
        }
        const faderPos = 0.15 + 0.72 * (0.5 + 0.5 * Math.sin(t * 0.7 + c * 1.1) * 0.35 + val * 0.65);
        const capY = padY + meterH * (1 - Math.min(0.95, faderPos));
        const capW = Math.min(34, colW * 0.42);
        const capH = 14;
        ctx.fillStyle = rgba(whiteRgb, 0.96);
        ctx.fillRect(railX - capW * 0.5, capY - capH * 0.5, capW, capH);
        ctx.fillStyle = rgba(bgRgb, 0.9);
        ctx.fillRect(railX - capW * 0.5, capY - 1, capW, 2);
      }
      // Dual Stereo Master Bars on right
      const mx = padX + channels * colW + colW * 0.12;
      const mLitL = Math.round(Math.min(1, lvl * 1.2) * segs);
      const mLitR = Math.round(Math.min(1, (lvl * 0.9 + beat * 0.25) * 1.15) * segs);
      const segGap = meterH / segs;
      for (let sIdx = 0; sIdx < segs; sIdx++) {
        const sy = padY + meterH - (sIdx + 1) * segGap + 2;
        const sh = Math.max(2, segGap - 3);
        ctx.fillStyle = sIdx < mLitL ? (sIdx > segs * 0.8 ? rgba(aRgb, 0.95) : rgba(pRgb, 0.9)) : rgba(sRgb, 0.22);
        ctx.fillRect(mx, sy, 14, sh);
        ctx.fillStyle = sIdx < mLitR ? (sIdx > segs * 0.8 ? rgba(aRgb, 0.95) : rgba(pRgb, 0.9)) : rgba(sRgb, 0.22);
        ctx.fillRect(mx + 18, sy, 14, sh);
      }
      break;
    }

    // 3. RIDGELINE PEAKS + RIGHT ENERGY WATERFALL
    case 'ridgeline_peaks': {
      // Shift history periodically
      const hist = state.ridgelineHistory;
      if (state.seqTimer <= 0) {
        const nextRow = hist.pop() || new Float32Array(48);
        for (let i = 0; i < 48; i++) {
          const b = audio.bins[Math.min(63, Math.floor((i / 48) * 56))] * amp;
          nextRow[i] = b;
        }
        hist.unshift(nextRow);
        state.seqTimer = 0.065;
      } else {
        state.seqTimer -= audio.dt;
      }
      const leftX = w * 0.07;
      const rightX = w * 0.84;
      const rows = hist.length;
      const activeIdx = Math.floor(rows * 0.52);
      for (let r = rows - 1; r >= 0; r--) {
        const row = hist[r];
        const baseY = h * 0.12 + (r / Math.max(1, rows - 1)) * h * 0.78;
        const isGolden = r === activeIdx;
        ctx.beginPath();
        ctx.moveTo(leftX, baseY);
        let rowEnergy = 0;
        for (let i = 0; i < row.length; i++) {
          const u = i / (row.length - 1);
          const env = Math.sin(u * Math.PI);
          const x = leftX + u * (rightX - leftX);
          const peak = row[i] * h * 0.14 * (0.35 + 0.65 * env);
          rowEnergy += row[i];
          ctx.lineTo(x, baseY - peak);
        }
        ctx.lineTo(rightX, baseY);
        if (!cfg.transparentBackground) {
          ctx.fillStyle = rgba(bgRgb, 0.86);
          ctx.fill();
        }
        ctx.strokeStyle = isGolden ? rgba(aRgb, 0.98) : rgba(pRgb, 0.38 + (r / rows) * 0.35);
        ctx.lineWidth = isGolden ? 2.1 : 1.1;
        ctx.stroke();

        // Right-hand energy bar
        const barW = Math.min(w * 0.1, (rowEnergy / row.length) * w * 0.18 + 6);
        ctx.fillStyle = isGolden ? rgba(aRgb, 0.95) : rgba(pRgb, 0.65);
        ctx.fillRect(rightX + w * 0.03, baseY - 2, barW, 3);
      }
      break;
    }

    // 4. RADAR SWEEP
    case 'radar_sweep': {
      const R = minDim * 0.41;
      // Concentric rings & crosshairs
      ctx.strokeStyle = rgba(sRgb, 0.45);
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (R * i) / 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Outer ticks
      for (let i = 0; i < 48; i++) {
        const ang = (i / 48) * Math.PI * 2;
        const inner = i % 4 === 0 ? R - 9 : R - 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
        ctx.lineTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - R, cy);
      ctx.lineTo(cx + R, cy);
      ctx.moveTo(cx, cy - R);
      ctx.lineTo(cx, cy + R);
      ctx.stroke();

      const sweepAngle = (t * 1.45) % (Math.PI * 2);
      // Spawn blips on peaks
      if (audio.beatTriggered || (mid > 0.42 && Math.random() < 0.25)) {
        state.radarBlips.push({
          angle: sweepAngle + (Math.random() - 0.5) * 0.12,
          radius: R * (0.2 + audio.centroid * 0.68),
          life: 1,
          size: 4 + beat * 9,
          accent: audio.beatTriggered || beat > 0.55,
        });
        if (state.radarBlips.length > 48) state.radarBlips.shift();
      }
      // Sweep cone gradient
      for (let step = 0; step < 18; step++) {
        const a0 = sweepAngle - (step / 18) * 0.9;
        const a1 = sweepAngle - ((step + 1) / 18) * 0.9;
        ctx.fillStyle = rgba(pRgb, (1 - step / 18) * 0.18);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R, a1, a0);
        ctx.closePath();
        ctx.fill();
      }
      // Sweep leading arm
      ctx.strokeStyle = rgba(whiteRgb, 0.92);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * R, cy + Math.sin(sweepAngle) * R);
      ctx.stroke();

      // Update & draw blips
      for (let i = state.radarBlips.length - 1; i >= 0; i--) {
        const b = state.radarBlips[i];
        b.life -= audio.dt * 0.42;
        if (b.life <= 0) {
          state.radarBlips.splice(i, 1);
          continue;
        }
        const bx = cx + Math.cos(b.angle) * b.radius;
        const by = cy + Math.sin(b.angle) * b.radius;
        ctx.fillStyle = b.accent ? rgba(aRgb, b.life) : rgba(pRgb, b.life * 0.9);
        ctx.beginPath();
        ctx.arc(bx, by, b.size * (0.5 + 0.5 * b.life), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b.accent ? rgba(whiteRgb, b.life * 0.75) : rgba(pRgb, b.life * 0.55);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bx, by, b.size * (1.2 + (1 - b.life) * 2.4), 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    // 5. RADIAL SECTOR PIE METER (Zero text)
    case 'radial_pie_meter': {
      const R = minDim * 0.4;
      const hubR = R * 0.24;
      // Outer crosshair & calibrated tick bezel
      ctx.strokeStyle = rgba(sRgb, 0.35);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 72; i++) {
        const ang = (i / 72) * Math.PI * 2;
        const len = i % 6 === 0 ? 9 : 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
        ctx.lineTo(cx + Math.cos(ang) * (R + len), cy + Math.sin(ang) * (R + len));
        ctx.stroke();
      }

      const weights = [
        Math.max(0.18, sub * 1.2 + beat * 0.5),
        Math.max(0.14, bass * 1.1),
        Math.max(0.1, audio.lowMid * amp),
        Math.max(0.1, mid * 1.05),
        Math.max(0.1, high * 1.1),
      ];
      const sumW = weights.reduce((a, b) => a + b, 0);
      const colors: Array<[number, number, number]> = [
        aRgb,
        lerpRgb(pRgb, whiteRgb, 0.45),
        pRgb,
        whiteRgb,
        lerpRgb(sRgb, whiteRgb, 0.35),
      ];
      let startAng = -Math.PI * 0.72 + Math.sin(t * 0.35) * 0.2;
      for (let i = 0; i < weights.length; i++) {
        const span = (weights[i] / sumW) * Math.PI * 1.92;
        const rad = hubR + (R - hubR) * (0.28 + Math.min(0.68, weights[i] * 0.58));
        ctx.fillStyle = rgba(colors[i], i === 0 ? 0.96 : 0.88);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, rad, startAng, startAng + span - 0.03);
        ctx.closePath();
        ctx.fill();
        if (i === 0) {
          ctx.strokeStyle = rgba(whiteRgb, 0.94);
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx, cy, rad + 6, startAng + 0.02, startAng + span - 0.05);
          ctx.stroke();
        }
        startAng += span;
      }
      // Dark hub circle
      ctx.fillStyle = rgba(bgRgb, 0.98);
      ctx.beginPath();
      ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(pRgb, 0.55);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Pulsing center ring indicator
      ctx.strokeStyle = rgba(aRgb, 0.6 + 0.4 * beat);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, hubR * (0.45 + 0.3 * lvl), 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    // 6. INTERNAL HARMONIC GLOBE (3D wireframe sphere with internal curves & amber chord)
    case 'internal_globe': {
      const R = minDim * 0.41 * (1 + beat * 0.05);
      const rotY = t * 0.55;
      const rotX = 0.28 + Math.sin(t * 0.35) * 0.14;
      const proj = (x: number, y: number, z: number): [number, number, number] => {
        const x1 = x * Math.cos(rotY) - z * Math.sin(rotY);
        const z1 = x * Math.sin(rotY) + z * Math.cos(rotY);
        const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
        const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);
        const scale = 1 / (1 - z2 * 0.22);
        return [cx + x1 * R * scale, cy + y2 * R * scale, z2];
      };

      // Sphere meridians
      ctx.strokeStyle = rgba(sRgb, 0.48);
      ctx.lineWidth = 1;
      for (let m = 0; m < 8; m++) {
        const phi = (m / 8) * Math.PI;
        ctx.beginPath();
        for (let sIdx = 0; sIdx <= 36; sIdx++) {
          const th = (sIdx / 36) * Math.PI * 2;
          const [px, py] = proj(Math.sin(th) * Math.cos(phi), Math.cos(th), Math.sin(th) * Math.sin(phi));
          if (sIdx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(pRgb, 0.65);
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Internal Lissajous harmonic trajectories
      const trails = 4;
      for (let tr = 0; tr < trails; tr++) {
        const b = audio.bins[tr * 10 + 4] * amp;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const u = (i / 72) * Math.PI * 2;
          const rad = 0.72 + b * 0.25;
          const x = Math.sin(u * (tr + 1) + t * 0.9) * Math.cos(u * 0.5 + tr) * rad;
          const y = Math.sin(u * 2 - t * 0.7 + tr) * 0.75;
          const z = Math.cos(u * (tr + 1) + t * 0.9) * Math.sin(u * 0.5 + tr) * rad;
          const [px, py] = proj(x, y, z);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = tr === 0 ? rgba(aRgb, 0.95) : rgba(pRgb, 0.5 + b * 0.4);
        ctx.lineWidth = tr === 0 ? 2.4 : 1.25;
        ctx.stroke();
      }
      // Harmonic nodal dots
      for (let n = 0; n < 12; n++) {
        const lat = ((n % 4) - 1.5) * 0.45;
        const lon = (n / 12) * Math.PI * 2 + t * 0.4;
        const b = audio.bins[n * 4] * amp;
        const [px, py, pz] = proj(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
        ctx.fillStyle = n % 5 === 0 ? rgba(aRgb, 0.95) : rgba(pRgb, 0.55 + (pz + 1) * 0.25);
        ctx.beginPath();
        ctx.arc(px, py, 2.5 + b * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 7. FIBONACCI DOTTED ORB
    case 'dotted_orb': {
      const N = Math.round(280 * dens);
      const R = minDim * (0.37 + 0.06 * bass + 0.04 * beat);
      const golden = Math.PI * (3 - Math.sqrt(5));
      const rotY = t * 0.6;
      const rotX = t * 0.25;
      const dots: Array<{ x: number; y: number; z: number; r: number; hot: boolean }> = [];
      for (let i = 0; i < N; i++) {
        const y0 = 1 - (i / (N - 1)) * 2;
        const radAtY = Math.sqrt(Math.max(0, 1 - y0 * y0));
        const theta = golden * i;
        const bin = audio.bins[i % 64] * amp;
        const ripple = 1 + Math.sin(y0 * 6 - t * 3.5) * 0.08 * (0.4 + mid) + bin * 0.16;
        const x0 = Math.cos(theta) * radAtY * ripple;
        const z0 = Math.sin(theta) * radAtY * ripple;
        const x1 = x0 * Math.cos(rotY) - z0 * Math.sin(rotY);
        const z1 = x0 * Math.sin(rotY) + z0 * Math.cos(rotY);
        const y2 = y0 * Math.cos(rotX) - z1 * Math.sin(rotX);
        const z2 = y0 * Math.sin(rotX) + z1 * Math.cos(rotX);
        const depth = (z2 + 1.2) / 2.2;
        dots.push({
          x: cx + x1 * R,
          y: cy + y2 * R,
          z: z2,
          r: Math.max(1.2, (1.4 + depth * 5.2 + bin * 2.8) * (minDim / 420)),
          hot: bin > 0.72 && beat > 0.45,
        });
      }
      dots.sort((a, b) => a.z - b.z);
      for (const d of dots) {
        const alpha = Math.max(0.12, Math.min(0.98, (d.z + 1.15) * 0.55));
        ctx.fillStyle = d.hot ? rgba(aRgb, alpha) : rgba(pRgb, alpha);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 8. PHASE VECTORSCOPE / GONIOMETER
    case 'phase_vectorscope': {
      const R = minDim * 0.41;
      ctx.strokeStyle = rgba(sRgb, 0.45);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.52, 0, Math.PI * 2);
      ctx.stroke();
      const d = R * Math.SQRT1_2;
      ctx.beginPath();
      ctx.moveTo(cx - d, cy - d);
      ctx.lineTo(cx + d, cy + d);
      ctx.moveTo(cx + d, cy - d);
      ctx.lineTo(cx - d, cy + d);
      ctx.stroke();

      // Luminous stereo phase cloud
      const layers = 5;
      for (let l = 0; l < layers; l++) {
        ctx.beginPath();
        for (let i = 0; i < 64; i++) {
          const wL = audio.wave[i];
          const wR = audio.wave[(i + 5 + l * 3) % 64];
          const side = (wL - wR) * 0.55 * (0.45 + mid * 0.8);
          const mono = (wL + wR) * 0.55 * (0.55 + bass * 0.7);
          const jitter = Math.sin(t * 9 + i * 0.9 + l * 2.1) * 0.14 * (0.3 + high);
          const px = cx + (side + jitter) * R * 1.15;
          const py = cy + (mono + Math.cos(t * 7 + i * 0.6) * 0.1) * R * 1.15;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = l === 0 && beat > 0.6 ? rgba(aRgb, 0.65) : rgba(pRgb, 0.24 + l * 0.12);
        ctx.lineWidth = l === layers - 1 ? 1.8 : 1.1;
        ctx.stroke();
      }
      break;
    }

    // 9. FREQUENCY TREEMAP BLOCKS (Zero text)
    case 'treemap_blocks': {
      const pad = 12;
      const bw = w - pad * 2;
      const bh = h - pad * 2;
      const gap = 4;
      const wLeft = Math.max(0.32, Math.min(0.68, 0.48 + (sub - high) * 0.22 + beat * 0.06));
      const leftW = bw * wLeft;
      const rightX = pad + leftW + gap;
      const rightW = bw - leftW - gap;
      const topRatio = Math.max(0.32, Math.min(0.68, 0.48 + (bass - mid) * 0.24));
      const topH = bh * topRatio;
      const botY = pad + topH + gap;
      const botH = bh - topH - gap;

      const drawCell = (x: number, y: number, cw: number, ch: number, rgb: [number, number, number], energy: number) => {
        if (cw <= 2 || ch <= 2) return;
        const grad = ctx.createLinearGradient(x, y, x + cw, y + ch);
        grad.addColorStop(0, rgba(rgb, 0.75 + energy * 0.24));
        grad.addColorStop(1, rgba(lerpRgb(rgb, bgRgb, 0.35), 0.92));
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, cw, ch);
        ctx.strokeStyle = rgba(lerpRgb(rgb, whiteRgb, 0.45), 0.75);
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
      };

      drawCell(pad, pad, leftW, bh, sRgb, sub);
      const topSplit = Math.max(0.38, Math.min(0.66, 0.52 + beat * 0.14));
      drawCell(rightX, pad, rightW * topSplit - gap * 0.5, topH, aRgb, beat);
      drawCell(rightX + rightW * topSplit + gap * 0.5, pad, rightW * (1 - topSplit) - gap * 0.5, topH, pRgb, bass);

      const botSplitA = Math.max(0.3, Math.min(0.55, 0.42 + mid * 0.14));
      const botSplitB = Math.max(0.22, Math.min(0.42, 0.34 + audio.highMid * 0.1));
      const c1W = rightW * botSplitA;
      const c2W = rightW * botSplitB;
      const c3W = Math.max(10, rightW - c1W - c2W - gap * 2);
      drawCell(rightX, botY, c1W, botH, lerpRgb(whiteRgb, sRgb, 0.35), mid);
      drawCell(rightX + c1W + gap, botY, c2W, botH * 0.54 - gap * 0.5, lerpRgb(bgRgb, sRgb, 0.35), audio.lowMid);
      drawCell(rightX + c1W + gap, botY + botH * 0.54 + gap * 0.5, c2W, botH * 0.46 - gap * 0.5, lerpRgb(sRgb, whiteRgb, 0.25), audio.highMid);
      drawCell(rightX + c1W + c2W + gap * 2, botY, c3W, botH * 0.62 - gap * 0.5, pRgb, high);
      drawCell(rightX + c1W + c2W + gap * 2, botY + botH * 0.62 + gap * 0.5, c3W, botH * 0.38 - gap * 0.5, lerpRgb(pRgb, aRgb, beat * 0.6), high);
      break;
    }

    // 10. TILTED KINETIC TILE GRID
    case 'tilted_grid_matrix': {
      const cols = Math.round(12 * Math.sqrt(dens));
      const rows = Math.round(8 * Math.sqrt(dens));
      const cellW = (w * 0.88) / cols;
      const cellH = (h * 0.86) / rows;
      const startX = w * 0.06;
      const startY = h * 0.07;
      const maxSize = Math.min(cellW, cellH) * 0.78;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + (c + 0.5) * cellW;
          const y = startY + (r + 0.5) * cellH;
          const dist = Math.hypot((c / (cols - 1)) - 0.5, (r / (rows - 1)) - 0.5);
          const bIdx = Math.min(63, Math.floor(dist * 70));
          const b = audio.bins[bIdx] * amp;
          const waveRipple = 0.5 + 0.5 * Math.sin(dist * 12 - t * 4.5);
          const energy = Math.min(1, b * 0.75 + waveRipple * (0.25 + beat * 0.45));
          const sz = Math.max(4, maxSize * (0.22 + energy * 0.82));
          const rot = (energy - 0.35) * 0.55 * Math.sin(t * 2 + r * 0.7 + c * 0.5);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.fillStyle = energy > 0.76 ? rgba(aRgb, 0.92) : rgba(pRgb, 0.25 + energy * 0.72);
          ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
          ctx.restore();
        }
      }
      break;
    }

    // 11. IMPULSE EVENT LANES (4 vertical rhythmic streams, zero text)
    case 'event_lanes': {
      if (state.seqTimer <= 0) {
        state.eventHistory.unshift({
          lanes: [beat, bass, mid, high],
          kick: beat,
        });
        if (state.eventHistory.length > 36) state.eventHistory.pop();
        state.seqTimer = 0.06;
      } else {
        state.seqTimer -= audio.dt;
      }
      const topY = h * 0.14;
      const botY = h * 0.85;
      const laneW = (w * 0.86) / 4;
      const leftX = w * 0.07;

      // Horizontal bar gridlines
      ctx.strokeStyle = rgba(sRgb, 0.32);
      ctx.lineWidth = 1;
      for (let g = 0; g <= 4; g++) {
        const gy = topY + (g / 4) * (botY - topY);
        ctx.beginPath();
        ctx.moveTo(leftX, gy);
        ctx.lineTo(w - leftX, gy);
        ctx.stroke();
      }
      const laneColors: Array<[number, number, number]> = [aRgb, pRgb, whiteRgb, lerpRgb(pRgb, whiteRgb, 0.4)];
      const laneTotals = [0, 0, 0, 0];
      for (let l = 0; l < 4; l++) {
        const lx = leftX + l * laneW;
        for (let r = 0; r < state.eventHistory.length; r++) {
          const ev = state.eventHistory[r];
          const val = ev.lanes[l];
          laneTotals[l] += val;
          if (val < 0.2) continue;
          const ry = topY + (r / 35) * (botY - topY);
          const spread = l === 0 ? 0.2 : l === 1 ? 0.38 : 0.72;
          const rx = lx + laneW * 0.5 + Math.sin(r * 2.1 + l * 5) * laneW * 0.35 * spread;
          if (r === 0 && val > 0.45) {
            ctx.strokeStyle = rgba(aRgb, 0.95);
            ctx.lineWidth = 1.6;
            ctx.strokeRect(rx - 6, topY - 6, 12, 12);
          }
          ctx.fillStyle = r < 2 && val > 0.55 ? rgba(aRgb, 0.96) : rgba(laneColors[l], 0.35 + val * 0.65);
          ctx.fillRect(rx - 2, ry - 2, 4, 4 + val * 4);
        }
        // Bottom lane energy bar
        const avg = Math.min(1, laneTotals[l] / Math.max(1, state.eventHistory.length));
        ctx.fillStyle = rgba(laneColors[l], 0.85);
        ctx.fillRect(lx + laneW * 0.1, botY + 12, laneW * 0.8 * (0.2 + 0.8 * avg), 3.5);
      }
      break;
    }

    // 12. LAYERED HORIZON DUNES
    case 'layered_dunes': {
      const layers = Math.round(7 * dens);
      for (let l = 0; l < layers; l++) {
        const u = l / Math.max(1, layers - 1);
        const baseY = h * (0.24 + u * 0.66);
        const bandVal = audio.bins[Math.min(63, l * 6 + 2)] * amp;
        const shade = lerpRgb(bgRgb, pRgb, 0.14 + u * 0.68);
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let i = 0; i <= 48; i++) {
          const x = (i / 48) * w;
          const stepCliff = i % 16 === 8 ? 10 * (0.4 + bandVal) : 0;
          const waveY =
            Math.sin((i / 48) * Math.PI * (2.2 + l * 0.45) + t * (0.5 + u * 0.7) + l * 1.3) *
              (16 + bandVal * 42) +
            Math.cos((i / 48) * Math.PI * 5 - t * 0.9) * (6 + beat * 12) +
            stepCliff;
          ctx.lineTo(x, baseY - waveY);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = rgba(shade, 0.95);
        ctx.fill();
        ctx.strokeStyle = l === layers - 1 && beat > 0.55 ? rgba(aRgb, 0.8) : rgba(lerpRgb(pRgb, whiteRgb, 0.35), 0.55 + u * 0.3);
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      break;
    }

    // 13. SILK FLOW FIELD BRUSH
    case 'flow_ribbon_brush': {
      const count = state.flowParticles.length;
      for (let i = 0; i < count; i++) {
        const fp = state.flowParticles[i];
        const ang =
          Math.sin(fp.x * 5.2 + t * 0.8) * 1.9 +
          Math.cos(fp.y * 4.4 - t * 0.65) * 1.4 +
          (bass - 0.3) * 1.8;
        const spd = (0.004 + 0.012 * (0.3 + lvl + beat * 0.8)) * clipSpeed;
        const ox = fp.x * w;
        const oy = fp.y * h;
        fp.x += Math.cos(ang) * spd;
        fp.y += Math.sin(ang) * spd * 0.65;
        if (fp.x < 0 || fp.x > 1 || fp.y < 0 || fp.y > 1) {
          fp.x = (fp.x + 1) % 1;
          fp.y = 0.15 + Math.random() * 0.7;
          continue;
        }
        const nx = fp.x * w;
        const ny = fp.y * h;
        const isGold = fp.hueMix > 0.78;
        const isWhite = fp.hueMix < 0.14;
        ctx.strokeStyle = isGold
          ? rgba(aRgb, 0.75 + beat * 0.25)
          : isWhite
            ? rgba(whiteRgb, 0.65)
            : rgba(pRgb, 0.55 + mid * 0.35);
        ctx.lineWidth = isGold ? 1.8 : 2.4;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.quadraticCurveTo((ox + nx) * 0.5, (oy + ny) * 0.5 - 12 * mid, nx + Math.cos(ang) * 24, ny + Math.sin(ang) * 18);
        ctx.stroke();
      }
      // Radiant transient fan burst on beats
      if (beat > 0.25) {
        const fx = cx + Math.sin(t * 0.7) * w * 0.15;
        const fy = h * 0.78;
        const rays = 18;
        ctx.strokeStyle = rgba(whiteRgb, beat * 0.9);
        ctx.lineWidth = 2.2;
        for (let r = 0; r < rays; r++) {
          const a = -Math.PI * 0.85 + (r / (rays - 1)) * Math.PI * 0.7;
          const len = minDim * (0.12 + beat * 0.18);
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + Math.cos(a) * len, fy + Math.sin(a) * len);
          ctx.stroke();
        }
      }
      break;
    }

    // 14. EQUATORIAL ORBITAL GLOBE
    case 'orbital_globe': {
      const R = minDim * 0.39;
      ctx.strokeStyle = rgba(sRgb, 0.5);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      for (let m = 0; m < 6; m++) {
        const rx = Math.abs(Math.cos((m / 6) * Math.PI + t * 0.25)) * R;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(2, rx), R, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Sweeping equatorial satellite orbit rings
      for (let r = 0; r < 5; r++) {
        const yOff = (r - 2) * (R * 0.15) + Math.sin(t * 1.4 + r) * 8 * mid;
        const rx = R * (1.08 + r * 0.03 + beat * 0.06);
        const ry = R * (0.22 + r * 0.03);
        ctx.strokeStyle = rgba(pRgb, 0.35 + (r === 2 ? 0.45 : 0.15));
        ctx.lineWidth = r === 2 ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.ellipse(cx, cy + yOff, rx, ry, Math.sin(t * 0.4 + r) * 0.08, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Bright amber comet arc racing along main orbit
      const cometA = t * 2.1;
      ctx.strokeStyle = rgba(aRgb, 0.98);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * 1.12, R * 0.24, 0, cometA - 0.45, cometA);
      ctx.stroke();
      // Orbiting nodes
      for (let n = 0; n < 8; n++) {
        const a = t * 0.8 + (n / 8) * Math.PI * 2;
        const b = audio.bins[n * 7] * amp;
        const nx = cx + Math.cos(a) * R * 0.95;
        const ny = cy + Math.sin(a) * R * 0.24 + ((n % 3) - 1) * R * 0.18;
        ctx.fillStyle = n === 0 ? rgba(aRgb, 0.98) : rgba(pRgb, 0.85);
        ctx.beginPath();
        ctx.arc(nx, ny, 2.8 + b * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 15. CONTOUR VORTEX (Organic topographic rings + silver orbital loop + amber diamond)
    case 'contour_vortex': {
      const rings = Math.round(15 * dens);
      const maxR = minDim * 0.43;
      for (let r = 1; r <= rings; r++) {
        const u = r / rings;
        const baseR = maxR * u;
        const bin = audio.bins[Math.min(63, Math.floor(u * 48))] * amp;
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const ang = (i / 72) * Math.PI * 2;
          const wobble =
            Math.sin(ang * 5 + t * 1.4 - r * 0.25) * (6 + bass * 16) * u +
            Math.cos(ang * 3 - t * 1.1 + r * 0.18) * (5 + mid * 14) * u;
          const rad = baseR + wobble + bin * 12;
          const px = cx + Math.cos(ang) * rad;
          const py = cy + Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = rgba(pRgb, 0.24 + (1 - u) * 0.55);
        ctx.lineWidth = 1.4 + (1 - u) * 1.2;
        ctx.stroke();
      }
      // Silver orbital trajectory
      ctx.strokeStyle = rgba(whiteRgb, 0.72);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const a = (i / 100) * Math.PI * 2;
        const ox = cx + Math.cos(a + t * 0.6) * maxR * (1.08 + 0.12 * Math.sin(a * 3));
        const oy = cy + Math.sin(a * 2 + t * 0.5) * maxR * 0.58;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
      }
      ctx.stroke();
      // Golden diamond tracker
      const da = t * 1.8;
      const dx = cx + Math.cos(da) * maxR * 0.65;
      const dy = cy + Math.sin(da * 2) * maxR * 0.35;
      const dsz = 7 + beat * 7;
      ctx.fillStyle = rgba(aRgb, 0.98);
      ctx.beginPath();
      ctx.moveTo(dx, dy - dsz);
      ctx.lineTo(dx + dsz, dy);
      ctx.lineTo(dx, dy + dsz);
      ctx.lineTo(dx - dsz, dy);
      ctx.closePath();
      ctx.fill();
      break;
    }

    // 16. MAGNETIC DIPOLES (Zero text)
    case 'magnetic_dipoles': {
      ctx.strokeStyle = rgba(sRgb, 0.3);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();

      const poles = [
        { x: w * 0.22, y: cy + Math.sin(t * 0.7) * 26, c: lerpRgb(whiteRgb, sRgb, 0.35), e: mid },
        { x: w * 0.62, y: cy + Math.cos(t * 0.9) * 22, c: pRgb, e: bass },
        { x: w * 0.56, y: cy + Math.sin(t * 1.3) * 18, c: aRgb, e: beat },
        { x: w * 0.78, y: cy + Math.cos(t * 1.1) * 32, c: lerpRgb(pRgb, whiteRgb, 0.5), e: high },
      ];
      for (const pole of poles) {
        const loops = 7;
        for (let k = 0; k < loops; k++) {
          const ang = (k / loops) * Math.PI * 2 + t * 0.25;
          const reach = minDim * (0.24 + pole.e * 0.36);
          ctx.strokeStyle = rgba(pole.c, 0.28 + pole.e * 0.45);
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(pole.x, pole.y);
          ctx.bezierCurveTo(
            pole.x + Math.cos(ang - 0.5) * reach,
            pole.y + Math.sin(ang - 0.5) * reach,
            pole.x + Math.cos(ang + 0.5) * reach,
            pole.y + Math.sin(ang + 0.5) * reach,
            pole.x,
            pole.y
          );
          ctx.stroke();
        }
        const r = 7 + pole.e * 12;
        ctx.strokeStyle = rgba(whiteRgb, 0.75);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pole.x, pole.y, r + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = rgba(pole.c, 0.95);
        ctx.beginPath();
        ctx.arc(pole.x, pole.y, r * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 17. KARMAN VORTEX STREET
    case 'karman_vortex_street': {
      const obsX = w * 0.14;
      const obsY = cy;
      const obsR = minDim * (0.1 + beat * 0.03);
      const lines = Math.round(24 * dens);
      const vortices = [0, 1, 2, 3].map((idx) => ({
        x: w * 0.32 + ((idx * 0.19 + (t * 0.12) % 0.19) % 0.72) * w,
        y: cy + (idx % 2 === 0 ? -1 : 1) * h * (0.13 + bass * 0.08),
        dir: idx % 2 === 0 ? 1 : -1,
        strength: 18 + audio.bins[idx * 10 + 4] * 38 * amp,
      }));
      for (let l = 0; l < lines; l++) {
        const y0 = (l / (lines - 1)) * h;
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const x = (i / 64) * w;
          let y = y0;
          // Push around obstacle cylinder
          const dxO = x - obsX;
          const dyO = y - obsY;
          const dO = Math.hypot(dxO, dyO) + 0.001;
          if (dO < obsR * 2.5) {
            const push = Math.pow(Math.max(0, 1 - dO / (obsR * 2.5)), 1.6) * obsR * 1.1;
            y += (dyO >= 0 ? 1 : -1) * push;
          }
          // Swirl from vortices
          for (const v of vortices) {
            const dv = Math.hypot(x - v.x, y - v.y) + 18;
            const infl = (v.strength * 24) / (dv * dv * 0.03 + 12);
            y += Math.sin((x - v.x) * 0.045 + t * 2.5 * v.dir) * infl * 0.45;
          }
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rgba(pRgb, 0.38 + (1 - Math.abs(y0 - cy) / cy) * 0.42);
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      // Vortex core rings
      for (const v of vortices) {
        for (let k = 1; k <= 3; k++) {
          ctx.strokeStyle = k === 1 ? rgba(aRgb, 0.85) : rgba(pRgb, 0.55);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(v.x, v.y, k * (4 + beat * 4), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      // Circular obstacle on left
      ctx.fillStyle = rgba(bgRgb, 0.98);
      ctx.beginPath();
      ctx.arc(obsX, obsY, obsR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(whiteRgb, 0.85);
      ctx.lineWidth = 2.6;
      ctx.stroke();
      break;
    }

    // 18. POLAR LED SPECTRUM RINGS (Zero text)
    case 'polar_eq_rings': {
      const outerR = minDim * 0.43;
      const innerR = minDim * 0.13;
      const spokes = 40;
      const ringSteps = 10;

      ctx.strokeStyle = rgba(sRgb, 0.35);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.stroke();

      let maxBin = 0;
      let maxIdx = 0;
      for (let i = 0; i < spokes; i++) {
        const b = audio.bins[Math.min(63, Math.floor((i / spokes) * 56))] * amp;
        if (b > maxBin) {
          maxBin = b;
          maxIdx = i;
        }
        state.polarPeaks[i] = Math.max(b, (state.polarPeaks[i] || 0) - audio.dt * 0.45);
      }

      for (let i = 0; i < spokes; i++) {
        const ang = (i / spokes) * Math.PI * 2 - Math.PI * 0.5;
        const b = audio.bins[Math.min(63, Math.floor((i / spokes) * 56))] * amp;
        const lit = Math.round(b * ringSteps);
        const isPeakSpoke = i === maxIdx && maxBin > 0.25;
        const arcSpan = ((Math.PI * 2) / spokes) * 0.68;
        for (let r = 0; r < ringSteps; r++) {
          const rad = innerR + 6 + (r / ringSteps) * (outerR - innerR - 18);
          ctx.strokeStyle =
            r < lit
              ? isPeakSpoke
                ? rgba(aRgb, 0.98)
                : rgba(lerpRgb(sRgb, pRgb, r / ringSteps), 0.9)
              : rgba(sRgb, 0.15);
          ctx.lineWidth = Math.max(3, (outerR - innerR) / (ringSteps * 1.45));
          ctx.beginPath();
          ctx.arc(cx, cy, rad, ang - arcSpan * 0.5, ang + arcSpan * 0.5);
          ctx.stroke();
        }
        // Floating white peak cap
        const peakRad = innerR + 8 + state.polarPeaks[i] * (outerR - innerR - 16);
        ctx.strokeStyle = rgba(whiteRgb, 0.88);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, peakRad, ang - arcSpan * 0.5, ang + arcSpan * 0.5);
        ctx.stroke();
      }
      // Inner glowing amber ring + inner orbital wave
      ctx.strokeStyle = rgba(aRgb, 0.85);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        const rr = innerR * (0.45 + 0.4 * Math.abs(audio.wave[i * 2] || 0));
        const px = cx + Math.cos(a + t * 2) * rr;
        const py = cy + Math.sin(a + t * 2) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = rgba(aRgb, 0.95);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      break;
    }

    // 19. ARC TACHOMETER GAUGE (Zero text)
    case 'arc_tachometer': {
      const R = minDim * 0.38;
      const segs = 40;
      const startA = Math.PI * 0.72;
      const totalA = Math.PI * 1.56;
      const val = Math.min(1, lvl * 1.25 + beat * 0.25);
      const lit = Math.round(val * segs);

      // Outer hairline arc
      ctx.strokeStyle = rgba(sRgb, 0.55);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy + R * 0.08, R + 16, startA, startA + totalA);
      ctx.stroke();

      for (let i = 0; i < segs; i++) {
        const u = i / (segs - 1);
        const a0 = startA + u * totalA;
        const a1 = a0 + (totalA / segs) * 0.7;
        const isLit = i < lit;
        ctx.strokeStyle = isLit ? rgba(aRgb, 0.98) : rgba(sRgb, 0.24);
        ctx.lineWidth = minDim * 0.055;
        ctx.beginPath();
        ctx.arc(cx, cy + R * 0.08, R, a0, a1);
        ctx.stroke();
      }
      // Inner calibrated ticks
      ctx.strokeStyle = rgba(pRgb, 0.5);
      ctx.lineWidth = 1.3;
      for (let tk = 0; tk <= 16; tk++) {
        const a = startA + (tk / 16) * totalA;
        const r1 = R - minDim * 0.075;
        const r2 = r1 - (tk % 4 === 0 ? 11 : 6);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + R * 0.08 + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + R * 0.08 + Math.sin(a) * r2);
        ctx.stroke();
      }
      // Top white triangle pointer & central pulse ring (no numbers)
      const tipY = cy + R * 0.08 - R - 10;
      ctx.fillStyle = rgba(whiteRgb, 0.98);
      ctx.beginPath();
      ctx.moveTo(cx, tipY + 18);
      ctx.lineTo(cx - 11, tipY - 4);
      ctx.lineTo(cx + 11, tipY - 4);
      ctx.closePath();
      ctx.fill();

      // Central concentric loudness indicator ring
      ctx.strokeStyle = rgba(aRgb, 0.45 + val * 0.5);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy + R * 0.08, R * (0.2 + val * 0.25), 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    // 20. ISOMETRIC VOXEL CITY (Zero text)
    case 'isometric_voxel_city': {
      const grid = 9;
      const tileW = minDim * 0.048;
      const tileH = tileW * 0.54;
      const originY = cy + minDim * 0.04;
      let peakX = cx;
      let peakY = cy;
      let maxH = 0;

      for (let gx = 0; gx < grid; gx++) {
        for (let gy = 0; gy < grid; gy++) {
          const radDist = Math.hypot(gx - (grid - 1) * 0.5, gy - (grid - 1) * 0.5) / (grid * 0.72);
          const bIdx = Math.min(58, Math.floor(radDist * 38) + ((gx + gy) % 6));
          const b = audio.bins[bIdx] * amp;
          const waveBump = 0.5 + 0.5 * Math.sin(gx * 0.65 - t * 2.4 + gy * 0.55);
          const colH = 10 + (b * 0.75 + waveBump * 0.28) * minDim * 0.32;
          const isoX = cx + (gx - gy) * tileW;
          const isoY = originY + (gx + gy - grid) * tileH;
          const isHot = b > 0.5 || (gx + gy) % 5 === Math.floor(t * 2) % 5;
          const isSilver = (gx * 3 + gy) % 11 === 0;
          const baseColor = isHot ? aRgb : isSilver ? whiteRgb : pRgb;

          if (colH > maxH) {
            maxH = colH;
            peakX = isoX;
            peakY = isoY - colH;
          }

          // Top face
          ctx.fillStyle = rgba(lerpRgb(baseColor, whiteRgb, 0.22), 0.96);
          ctx.beginPath();
          ctx.moveTo(isoX, isoY - colH - tileH);
          ctx.lineTo(isoX + tileW, isoY - colH);
          ctx.lineTo(isoX, isoY - colH + tileH);
          ctx.lineTo(isoX - tileW, isoY - colH);
          ctx.closePath();
          ctx.fill();

          // Left face
          ctx.fillStyle = rgba(lerpRgb(baseColor, bgRgb, 0.36), 0.96);
          ctx.beginPath();
          ctx.moveTo(isoX - tileW, isoY - colH);
          ctx.lineTo(isoX, isoY - colH + tileH);
          ctx.lineTo(isoX, isoY + tileH);
          ctx.lineTo(isoX - tileW, isoY);
          ctx.closePath();
          ctx.fill();

          // Right face
          ctx.fillStyle = rgba(lerpRgb(baseColor, bgRgb, 0.16), 0.96);
          ctx.beginPath();
          ctx.moveTo(isoX + tileW, isoY - colH);
          ctx.lineTo(isoX, isoY - colH + tileH);
          ctx.lineTo(isoX, isoY + tileH);
          ctx.lineTo(isoX + tileW, isoY);
          ctx.closePath();
          ctx.fill();
        }
      }
      // Golden vertical peak beacon elbow (no text)
      ctx.strokeStyle = rgba(aRgb, 0.95);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(peakX, peakY - tileH);
      ctx.lineTo(peakX, Math.max(18, peakY - tileH - minDim * 0.16));
      ctx.lineTo(peakX + 34, Math.max(18, peakY - tileH - minDim * 0.16));
      ctx.stroke();
      ctx.fillStyle = rgba(aRgb, 0.98);
      ctx.beginPath();
      ctx.arc(peakX + 34, Math.max(18, peakY - tileH - minDim * 0.16), 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    // 21. NEURAL SYNAPSE WEB (Zero text)
    case 'neural_synapse': {
      const leftN = 9;
      const midN = 5;
      const rightN = 13;
      const lx = w * 0.12;
      const mx = cx;
      const rx = w * 0.88;
      const leftPts: Array<[number, number, number]> = [];
      const midPts: Array<[number, number, number]> = [];
      const rightPts: Array<[number, number, number]> = [];
      for (let i = 0; i < leftN; i++) {
        const val = audio.bins[i * 6] * amp;
        leftPts.push([lx, h * 0.12 + (i / (leftN - 1)) * h * 0.76, val]);
      }
      for (let i = 0; i < midN; i++) {
        const val = audio.bins[i * 11 + 3] * amp;
        midPts.push([mx, h * 0.16 + (i / (midN - 1)) * h * 0.68, val]);
      }
      for (let i = 0; i < rightN; i++) {
        const val = audio.bins[Math.min(63, i * 4 + 6)] * amp;
        rightPts.push([rx, h * 0.08 + (i / (rightN - 1)) * h * 0.84, val]);
      }
      // Subtle connections
      ctx.lineWidth = 0.85;
      for (let i = 0; i < leftN; i++) {
        for (let j = 0; j < midN; j++) {
          const act = leftPts[i][2] * midPts[j][2];
          const hot = act > 0.22 || (beat > 0.5 && (i + j) % 5 === Math.floor(t * 3) % 5);
          ctx.strokeStyle = hot ? rgba(aRgb, 0.88) : rgba(sRgb, 0.24);
          ctx.lineWidth = hot ? 1.8 : 0.75;
          ctx.beginPath();
          ctx.moveTo(leftPts[i][0], leftPts[i][1]);
          ctx.lineTo(midPts[j][0], midPts[j][1]);
          ctx.stroke();
        }
      }
      for (let j = 0; j < midN; j++) {
        for (let k = 0; k < rightN; k++) {
          const act = midPts[j][2] * rightPts[k][2];
          const hot = act > 0.24 || (beat > 0.55 && (j + k) % 7 === Math.floor(t * 4) % 7);
          ctx.strokeStyle = hot ? rgba(aRgb, 0.9) : rgba(sRgb, 0.2);
          ctx.lineWidth = hot ? 1.8 : 0.7;
          ctx.beginPath();
          ctx.moveTo(midPts[j][0], midPts[j][1]);
          ctx.lineTo(rightPts[k][0], rightPts[k][1]);
          ctx.stroke();
        }
      }
      // Nodes
      for (const [x, y, val] of leftPts) {
        ctx.fillStyle = rgba(pRgb, 0.7 + val * 0.3);
        ctx.beginPath();
        ctx.arc(x, y, 4 + val * 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const [x, y, val] of midPts) {
        ctx.fillStyle = rgba(bgRgb, 0.98);
        ctx.strokeStyle = val > 0.45 ? rgba(aRgb, 0.96) : rgba(whiteRgb, 0.8);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 6 + val * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      for (const [x, y, val] of rightPts) {
        ctx.fillStyle = val > 0.5 ? rgba(aRgb, 0.96) : rgba(pRgb, 0.75);
        ctx.beginPath();
        ctx.arc(x, y, 3.5 + val * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 22. TARGET RING FIELD (Zero text)
    case 'target_array': {
      const discs = Math.round(28 * dens);
      for (let i = 0; i < discs; i++) {
        const seed1 = Math.sin(i * 12.9898) * 43758.5453;
        const seed2 = Math.sin(i * 78.233) * 19283.314;
        const u = seed1 - Math.floor(seed1);
        const v = seed2 - Math.floor(seed2);
        const x = w * (0.08 + u * 0.84) + Math.sin(t * 0.6 + i) * 5;
        const y = h * (0.12 + v * 0.76) + Math.cos(t * 0.5 + i) * 5;
        const b = audio.bins[i % 64] * amp;
        const baseR = (i % 7 === 0 ? 48 : i % 3 === 0 ? 30 : 16) * (minDim / 420);
        const R = baseR * (0.68 + b * 0.62 + beat * 0.12);
        const col = i % 5 === 0 ? whiteRgb : i % 3 === 0 ? pRgb : aRgb;
        const rings = 4;
        for (let rk = rings; rk >= 1; rk--) {
          const rr = (R * rk) / rings;
          ctx.fillStyle = rk % 2 === 0 ? rgba(col, 0.86) : rgba(lerpRgb(bgRgb, col, 0.25), 0.95);
          ctx.beginPath();
          ctx.arc(x, y, rr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = rgba(whiteRgb, 0.8);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(2, R * 0.14), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 23. PATTERN ROLL / STEP SEQUENCER (Zero text)
    case 'step_sequencer_score': {
      if (state.seqTimer <= 0) {
        state.seqCursor = (state.seqCursor + 1) % 24;
        const vals = [beat, audio.snare * amp, bass, mid, audio.highMid * amp, high];
        for (let l = 0; l < 6; l++) {
          state.seqSteps[l][state.seqCursor] = vals[l];
        }
        state.seqTimer = 0.09;
      } else {
        state.seqTimer -= audio.dt;
      }
      const padX = w * 0.06;
      const padY = h * 0.1;
      const trackW = w - padX * 2;
      const trackH = h - padY * 2;
      const laneH = trackH / 6;
      const stepW = trackW / 24;

      // Grid lines
      ctx.strokeStyle = rgba(sRgb, 0.34);
      ctx.lineWidth = 1;
      for (let l = 0; l <= 6; l++) {
        const ly = padY + l * laneH;
        ctx.beginPath();
        ctx.moveTo(padX, ly);
        ctx.lineTo(w - padX, ly);
        ctx.stroke();
      }
      for (let bar = 0; bar <= 6; bar++) {
        const bx = padX + (bar / 6) * trackW;
        ctx.beginPath();
        ctx.moveTo(bx, padY);
        ctx.lineTo(bx, h - padY);
        ctx.stroke();
      }

      const laneCols: Array<[number, number, number]> = [
        aRgb,
        lerpRgb(pRgb, whiteRgb, 0.3),
        pRgb,
        whiteRgb,
        lerpRgb(sRgb, whiteRgb, 0.4),
        sRgb,
      ];
      for (let l = 0; l < 6; l++) {
        const ly = padY + l * laneH;
        for (let sIdx = 0; sIdx < 24; sIdx++) {
          const val = state.seqSteps[l][sIdx];
          if (val < 0.16) continue;
          const sx = padX + sIdx * stepW + 2;
          const pitchOff = l === 2 || l === 3 ? (1 - val) * laneH * 0.5 : laneH * 0.25;
          const bh = Math.max(4, laneH * (0.2 + val * 0.38));
          ctx.fillStyle = rgba(laneCols[l], 0.35 + val * 0.65);
          ctx.fillRect(sx, ly + pitchOff, Math.max(3, stepW - 4), bh);
        }
      }
      // Golden playhead line
      const playX = padX + (state.seqCursor + 0.5) * stepW;
      ctx.strokeStyle = rgba(aRgb, 0.96);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playX, padY * 0.6);
      ctx.lineTo(playX, h - padY * 0.6);
      ctx.stroke();
      break;
    }

    // 24. GRAVITY WELL FUNNEL (3D wireframe hyperbolic spacetime funnel)
    case 'gravity_funnel': {
      const rings = Math.round(16 * dens);
      const radials = 24;
      const topR = minDim * 0.54;
      const throatR = minDim * 0.07;
      const funnelTop = h * 0.24;
      const funnelDepth = h * (0.56 + sub * 0.12 + beat * 0.06);
      const spin = t * 0.35;

      const getPt = (u: number, ang: number): [number, number] => {
        const r = throatR + Math.pow(u, 1.55) * (topR - throatR);
        const dip = funnelDepth * Math.pow(1 - u, 2.2);
        const wave = Math.sin(u * 10 - t * 3.2) * (4 + bass * 10) * (1 - u);
        const x = cx + Math.cos(ang + spin) * r;
        const y = funnelTop + dip + Math.sin(ang + spin) * r * 0.34 + wave;
        return [x, y];
      };

      // Concentric rings
      for (let ri = 0; ri <= rings; ri++) {
        const u = ri / rings;
        const col = lerpRgb(aRgb, lerpRgb(pRgb, [56, 189, 248], 0.45), Math.pow(u, 0.72));
        ctx.strokeStyle = rgba(col, 0.35 + (1 - u) * 0.6);
        ctx.lineWidth = 1.15 + (1 - u) * 0.85;
        ctx.beginPath();
        for (let k = 0; k <= 64; k++) {
          const [px, py] = getPt(u, (k / 64) * Math.PI * 2);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      // Radial meridian curves
      for (let m = 0; m < radials; m++) {
        const ang = (m / radials) * Math.PI * 2;
        const grad = ctx.createLinearGradient(cx, funnelTop, cx, funnelTop + funnelDepth);
        grad.addColorStop(0, rgba(pRgb, 0.48));
        grad.addColorStop(0.65, rgba(lerpRgb(pRgb, aRgb, 0.5), 0.72));
        grad.addColorStop(1, rgba(aRgb, 0.95));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        for (let sIdx = 0; sIdx <= 20; sIdx++) {
          const [px, py] = getPt(sIdx / 20, ang);
          if (sIdx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      break;
    }

    // 25. GRAIN NEBULA FIELD
    case 'grain_nebula': {
      const blobs = 6;
      for (let i = 0; i < blobs; i++) {
        const b = audio.bins[i * 9 + 2] * amp;
        const bx = cx + Math.sin(t * (0.3 + i * 0.08) + i * 1.4) * w * 0.34;
        const by = cy + Math.cos(t * (0.25 + i * 0.09) + i * 2.1) * h * 0.28;
        const rad = minDim * (0.34 + b * 0.36 + beat * 0.08);
        const col = i === 0 && beat > 0.55 ? lerpRgb(pRgb, aRgb, 0.55) : i % 2 === 0 ? pRgb : sRgb;
        const grad = ctx.createRadialGradient(bx, by, 4, bx, by, rad);
        grad.addColorStop(0, rgba(col, 0.36 + b * 0.32));
        grad.addColorStop(0.6, rgba(sRgb, 0.14));
        grad.addColorStop(1, rgba(bgRgb, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      // Fine luminous grain speckles reacting to highs
      const grains = Math.round(420 * dens);
      for (let i = 0; i < grains; i++) {
        const gx = ((Math.sin(i * 19.31 + Math.floor(t * 16) * 0.7) * 43758.5453) % 1 + 1) % 1;
        const gy = ((Math.sin(i * 91.17 + Math.floor(t * 12) * 1.1) * 19283.123) % 1 + 1) % 1;
        const sparkle = i % 19 === 0 && high > 0.3;
        ctx.fillStyle = sparkle ? rgba(aRgb, 0.55 + high * 0.4) : rgba(pRgb, 0.14 + lvl * 0.22);
        ctx.fillRect(gx * w, gy * h, sparkle ? 2 : 1.3, sparkle ? 2 : 1.3);
      }
      break;
    }

    // === 20 ADDITIONAL REACTIVE VISUALS ===

    // 26. HARMONIC SPIROGRAPH
    case 'harmonic_spirograph': {
      const R = minDim * 0.34;
      const r = R * (0.32 + 0.18 * Math.sin(t * 0.45));
      const d = r * (0.85 + bass * 0.75 + beat * 0.25);
      ctx.beginPath();
      const steps = 220;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 10 + t * 0.7;
        const px = cx + (R - r) * Math.cos(a) + d * Math.cos(((R - r) / r) * a);
        const py = cy + (R - r) * Math.sin(a) - d * Math.sin(((R - r) / r) * a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = rgba(pRgb, 0.85);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Accent inner epicycloid
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 6 - t * 1.1;
        const rr = minDim * (0.14 + mid * 0.14);
        const px = cx + rr * Math.cos(a) + rr * 0.45 * Math.cos(a * 4);
        const py = cy + rr * Math.sin(a) + rr * 0.45 * Math.sin(a * 4);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = rgba(aRgb, 0.92);
      ctx.lineWidth = 1.9;
      ctx.stroke();
      break;
    }

    // 27. PENDULUM WAVE ARRAY
    case 'pendulum_wave_array': {
      const count = Math.round(22 * dens);
      const topY = h * 0.12;
      ctx.strokeStyle = rgba(sRgb, 0.5);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.08, topY);
      ctx.lineTo(w * 0.92, topY);
      ctx.stroke();
      for (let i = 0; i < count; i++) {
        const u = i / Math.max(1, count - 1);
        const ax = w * 0.1 + u * w * 0.8;
        const len = h * (0.28 + u * 0.48);
        const b = audio.bins[Math.min(63, Math.floor(u * 52))] * amp;
        const swing = Math.sin(t * (1.5 + i * 0.14)) * (0.28 + b * 0.42 + beat * 0.14);
        const bx = ax + Math.sin(swing) * len * 0.45;
        const by = topY + Math.cos(swing) * len;
        ctx.strokeStyle = rgba(sRgb, 0.5);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ax, topY);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.fillStyle = b > 0.52 ? rgba(aRgb, 0.96) : rgba(pRgb, 0.9);
        ctx.beginPath();
        ctx.arc(bx, by, 4.5 + b * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 28. CHLADNI CYMATICS
    case 'cymatics_chladni': {
      const m = 2 + Math.floor((0.5 + 0.5 * Math.sin(t * 0.3)) * 3) + (beat > 0.6 ? 1 : 0);
      const n = 3 + Math.floor(mid * 3);
      const size = minDim * 0.41;
      ctx.strokeStyle = rgba(sRgb, 0.35);
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - size, cy - size, size * 2, size * 2);
      const pts = Math.round(900 * dens);
      for (let i = 0; i < pts; i++) {
        const u = ((Math.sin(i * 12.31) * 43758.54) % 1 + 1) % 1 * 2 - 1;
        const v = ((Math.sin(i * 78.19) * 19283.12) % 1 + 1) % 1 * 2 - 1;
        const val =
          Math.cos(n * Math.PI * u * 0.5) * Math.cos(m * Math.PI * v * 0.5) -
          Math.cos(m * Math.PI * u * 0.5) * Math.cos(n * Math.PI * v * 0.5);
        if (Math.abs(val) < 0.18 + beat * 0.08) {
          const jitter = Math.sin(t * 14 + i) * (1.2 + high * 3.5);
          const px = cx + u * size + jitter;
          const py = cy + v * size + jitter;
          ctx.fillStyle = Math.abs(val) < 0.05 ? rgba(aRgb, 0.92) : rgba(pRgb, 0.78);
          ctx.fillRect(px, py, 2.2, 2.2);
        }
      }
      break;
    }

    // 29. CRYSTAL VORONOI CELLS
    case 'voronoi_pulse_cells': {
      const n = Math.round(14 * dens);
      const sites = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + t * 0.25;
        const b = audio.bins[i * 4] * amp;
        const rad = minDim * (0.14 + (i % 3) * 0.13 + b * 0.09);
        return { x: cx + Math.cos(a + i) * rad * 1.25, y: cy + Math.sin(a * 1.3 + i) * rad, b, hot: b > 0.55 };
      });
      for (let i = 0; i < sites.length; i++) {
        for (let j = i + 1; j < sites.length; j++) {
          const dist = Math.hypot(sites[i].x - sites[j].x, sites[i].y - sites[j].y);
          if (dist < minDim * 0.36) {
            const hot = sites[i].hot || sites[j].hot;
            ctx.strokeStyle = hot ? rgba(aRgb, 0.75) : rgba(pRgb, 0.42);
            ctx.lineWidth = hot ? 1.7 : 1;
            ctx.beginPath();
            ctx.moveTo(sites[i].x, sites[i].y);
            ctx.lineTo(sites[j].x, sites[j].y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = sites[i].hot ? rgba(aRgb, 0.96) : rgba(pRgb, 0.9);
        ctx.beginPath();
        ctx.arc(sites[i].x, sites[i].y, 4 + sites[i].b * 7, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 30. TORUS KNOT RIBBON
    case 'lissajous_ribbon_knot': {
      const R = minDim * 0.27 * (1 + beat * 0.08);
      const pK = 3;
      const qK = 2;
      for (let strand = 0; strand < 3; strand++) {
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          const u = (i / 180) * Math.PI * 2;
          const b = audio.bins[Math.floor((i / 180) * 56)] * amp;
          const r = Math.cos(qK * u + t * 0.8 + strand * 0.2) + 2.1 + b * 0.35;
          const x = r * Math.cos(pK * u + t * 0.5);
          const y = r * Math.sin(pK * u + t * 0.5);
          const z = -Math.sin(qK * u + t * 0.8);
          const px = cx + x * R * 0.48;
          const py = cy + (y * 0.42 + z * 0.28) * R;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = strand === 0 ? rgba(aRgb, 0.92) : rgba(pRgb, 0.45 + strand * 0.22);
        ctx.lineWidth = strand === 0 ? 2.4 : 1.4;
        ctx.stroke();
      }
      break;
    }

    // 31. SPECTRAL AURORA CURTAIN
    case 'polar_aurora_curtain': {
      const cols = Math.round(52 * dens);
      for (let i = 0; i < cols; i++) {
        const u = i / (cols - 1);
        const x = w * 0.04 + u * w * 0.92;
        const b = audio.bins[Math.min(63, Math.floor(u * 58))] * amp;
        const topY = cy - h * 0.05 - Math.sin(u * Math.PI * 3 + t * 1.2) * h * 0.16 - b * h * 0.28;
        const botY = cy + h * 0.32 + Math.cos(u * Math.PI * 2 - t) * h * 0.08;
        const grad = ctx.createLinearGradient(x, topY, x, botY);
        grad.addColorStop(0, rgba(b > 0.55 ? aRgb : pRgb, 0.92));
        grad.addColorStop(0.55, rgba(sRgb, 0.42));
        grad.addColorStop(1, rgba(bgRgb, 0));
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(2, (w / cols) * 0.62);
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.lineTo(x, botY);
        ctx.stroke();
      }
      break;
    }

    // 32. SEISMIC DRUM RECORDER
    case 'seismic_drum_recorder': {
      const traces = 5;
      for (let tr = 0; tr < traces; tr++) {
        const baseY = h * 0.14 + (tr / (traces - 1)) * h * 0.72;
        ctx.strokeStyle = rgba(sRgb, 0.22);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(w * 0.05, baseY);
        ctx.lineTo(w * 0.95, baseY);
        ctx.stroke();

        const b = audio.bins[tr * 10 + 3] * amp;
        ctx.beginPath();
        for (let i = 0; i < 64; i++) {
          const x = w * 0.05 + (i / 63) * w * 0.9;
          const burst = Math.exp(-Math.pow((i / 63 - ((t * 0.25 + tr * 0.17) % 1)) * 7, 2));
          const y = baseY + audio.wave[i] * (12 + b * 42) * (0.25 + burst * 1.4);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = tr === 2 ? rgba(aRgb, 0.95) : rgba(pRgb, 0.78);
        ctx.lineWidth = tr === 2 ? 2 : 1.3;
        ctx.stroke();
      }
      break;
    }

    // 33. PRISM REFRACTION BEAMS
    case 'prism_refraction_beams': {
      const triR = minDim * 0.24;
      // Incoming white bass beam
      ctx.strokeStyle = rgba(whiteRgb, 0.9);
      ctx.lineWidth = 3 + beat * 5;
      ctx.beginPath();
      ctx.moveTo(0, cy + triR * 0.35);
      ctx.lineTo(cx - triR * 0.45, cy + triR * 0.05);
      ctx.stroke();

      // Refracted spectral fan on right
      const rays = 14;
      for (let i = 0; i < rays; i++) {
        const u = i / (rays - 1);
        const b = audio.bins[Math.floor(u * 56)] * amp;
        const col = lerpRgb(aRgb, pRgb, u);
        ctx.strokeStyle = rgba(col, 0.42 + b * 0.56);
        ctx.lineWidth = 1.6 + b * 5;
        ctx.beginPath();
        ctx.moveTo(cx + triR * 0.38, cy + (u - 0.5) * triR * 0.45);
        ctx.lineTo(w, cy + (u - 0.5) * h * (0.78 + mid * 0.18));
        ctx.stroke();
      }
      // Crystal triangle prism
      ctx.fillStyle = rgba(sRgb, 0.22);
      ctx.strokeStyle = rgba(whiteRgb, 0.88);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - triR);
      ctx.lineTo(cx + triR * 0.95, cy + triR * 0.72);
      ctx.lineTo(cx - triR * 0.95, cy + triR * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    // 34. HEX HONEYCOMB EQ
    case 'hex_honeycomb_eq': {
      const r = minDim * (0.068 / Math.sqrt(dens));
      const dx = r * 1.78;
      const dy = r * 1.54;
      const cols = Math.ceil(w / dx) + 1;
      const rows = Math.ceil(h / dy) + 1;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const hx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const hy = row * dy;
          const d = Math.hypot(hx - cx, hy - cy) / (minDim * 0.58);
          if (d > 1.15) continue;
          const b = audio.bins[Math.min(63, Math.floor(d * 54))] * amp;
          const pulse = 0.5 + 0.5 * Math.sin(d * 8 - t * 3.8);
          const energy = Math.min(1, b * 0.72 + pulse * 0.28 * (0.4 + beat));
          const hr = r * (0.58 + energy * 0.36);
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2 + Math.PI / 6;
            const px = hx + Math.cos(ang) * hr;
            const py = hy + Math.sin(ang) * hr;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = energy > 0.72 ? rgba(aRgb, 0.34) : rgba(pRgb, energy * 0.22);
          ctx.fill();
          ctx.strokeStyle = energy > 0.72 ? rgba(aRgb, 0.95) : rgba(pRgb, 0.3 + energy * 0.6);
          ctx.lineWidth = energy > 0.72 ? 1.8 : 1;
          ctx.stroke();
        }
      }
      break;
    }

    // 35. CELESTIAL ORRERY RINGS
    case 'orbit_orrery_rings': {
      const rings = 6;
      // Central sun
      ctx.fillStyle = rgba(aRgb, 0.96);
      ctx.beginPath();
      ctx.arc(cx, cy, minDim * (0.045 + beat * 0.03), 0, Math.PI * 2);
      ctx.fill();
      for (let i = 1; i <= rings; i++) {
        const rad = (minDim * 0.42 * i) / rings;
        const b = audio.bins[i * 9] * amp;
        ctx.strokeStyle = rgba(sRgb, 0.45);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();

        const ang = t * (1.7 - i * 0.2) * (i % 2 === 0 ? 1 : -1) + i;
        // Orbit trail arc
        ctx.strokeStyle = i % 3 === 0 ? rgba(aRgb, 0.8) : rgba(pRgb, 0.75);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, ang - 0.65 - b * 0.5, ang);
        ctx.stroke();

        const mx = cx + Math.cos(ang) * rad;
        const my = cy + Math.sin(ang) * rad;
        ctx.fillStyle = i % 3 === 0 ? rgba(aRgb, 0.98) : rgba(whiteRgb, 0.92);
        ctx.beginPath();
        ctx.arc(mx, my, 4 + b * 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 36. MOIRÉ INTERFERENCE
    case 'moire_interference': {
      const sep = minDim * (0.08 + bass * 0.16 + Math.sin(t * 0.9) * 0.06);
      const rings = Math.round(24 * dens);
      const maxR = minDim * 0.46;
      for (let i = 1; i <= rings; i++) {
        const rr = (maxR * i) / rings;
        ctx.strokeStyle = rgba(pRgb, 0.52);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(cx - sep, cy + Math.sin(t * 0.7) * 14, rr, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = i % 5 === 0 ? rgba(aRgb, 0.75) : rgba(whiteRgb, 0.34);
        ctx.beginPath();
        ctx.arc(cx + sep, cy - Math.sin(t * 0.7) * 14, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    // 37. HEAT WATERFALL SPECTROGRAM
    case 'waterfall_spectrogram': {
      const rows = state.spectrogramRows;
      if (state.seqTimer <= 0) {
        const next = rows.pop() || new Float32Array(48);
        for (let i = 0; i < 48; i++) next[i] = audio.bins[Math.min(63, Math.floor((i / 48) * 60))] * amp;
        rows.unshift(next);
        state.seqTimer = 0.05;
      } else {
        state.seqTimer -= audio.dt;
      }
      const padX = w * 0.05;
      const padY = h * 0.08;
      const cw = (w - padX * 2) / 48;
      const ch = (h - padY * 2) / rows.length;
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        for (let c = 0; c < row.length; c++) {
          const val = Math.min(1, row[c]);
          if (val < 0.06) continue;
          const col = val > 0.68 ? lerpRgb(pRgb, aRgb, (val - 0.68) / 0.32) : lerpRgb(bgRgb, pRgb, val / 0.68);
          ctx.fillStyle = rgba(col, 0.3 + val * 0.7);
          ctx.fillRect(padX + c * cw, padY + r * ch, Math.max(1.5, cw - 1), Math.max(1.5, ch - 1));
        }
      }
      break;
    }

    // 38. 3D OSCILLOSCOPE RIBBON CORRIDOR
    case 'oscilloscope_ribbon_3d': {
      const hist = state.oscHistory;
      if (state.seqTimer <= 0) {
        const next = hist.pop() || new Float32Array(48);
        for (let i = 0; i < 48; i++) next[i] = audio.wave[Math.min(63, Math.floor((i / 48) * 63))];
        hist.unshift(next);
        state.seqTimer = 0.045;
      } else {
        state.seqTimer -= audio.dt;
      }
      for (let d = hist.length - 1; d >= 0; d--) {
        const u = d / Math.max(1, hist.length - 1);
        const scale = 1 - u * 0.45;
        const baseY = h * 0.78 - u * h * 0.56;
        const rowW = w * 0.88 * scale;
        const startX = cx - rowW * 0.5;
        ctx.beginPath();
        for (let i = 0; i < hist[d].length; i++) {
          const px = startX + (i / (hist[d].length - 1)) * rowW;
          const py = baseY + hist[d][i] * h * 0.18 * scale * (0.6 + lvl);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = d === 0 ? rgba(aRgb, 0.96) : rgba(pRgb, (1 - u) * 0.8 + 0.12);
        ctx.lineWidth = d === 0 ? 2.4 : 1.25;
        ctx.stroke();
      }
      break;
    }

    // 39. CONSTELLATION MESH
    case 'constellation_mesh': {
      const count = Math.round(32 * dens);
      const pts = Array.from({ length: count }, (_, i) => {
        const b = audio.bins[i * 2] * amp;
        const x = cx + Math.sin(t * (0.28 + (i % 5) * 0.07) + i * 2.1) * w * 0.42;
        const y = cy + Math.cos(t * (0.24 + (i % 4) * 0.08) + i * 1.7) * h * 0.38;
        return { x, y, b };
      });
      const thresh = minDim * (0.25 + beat * 0.1);
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (d < thresh) {
            const k = 1 - d / thresh;
            const hot = pts[i].b + pts[j].b > 1.05;
            ctx.strokeStyle = hot ? rgba(aRgb, k * 0.9) : rgba(pRgb, k * 0.65);
            ctx.lineWidth = hot ? 1.6 : 1;
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = pts[i].b > 0.55 ? rgba(aRgb, 0.96) : rgba(whiteRgb, 0.85);
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, 2.4 + pts[i].b * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 40. DUAL SONAR RIPPLES
    case 'pulse_rings_sonar': {
      if (audio.beatTriggered || (mid > 0.45 && state.sonarRipples.length < 4)) {
        const left = state.sonarRipples.length % 2 === 0;
        state.sonarRipples.push({
          x: cx + (left ? -w * 0.18 : w * 0.18),
          y: cy,
          r: 8,
          life: 1,
          accent: audio.beatTriggered,
        });
        if (state.sonarRipples.length > 20) state.sonarRipples.shift();
      }
      for (let i = state.sonarRipples.length - 1; i >= 0; i--) {
        const rp = state.sonarRipples[i];
        rp.r += audio.dt * minDim * (0.48 + lvl * 0.35);
        rp.life -= audio.dt * 0.55;
        if (rp.life <= 0) {
          state.sonarRipples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = rp.accent ? rgba(aRgb, rp.life * 0.9) : rgba(pRgb, rp.life * 0.85);
        ctx.lineWidth = 1.6 + rp.life * 1.4;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Dual emitter beacons
      for (const side of [-1, 1]) {
        const ex = cx + side * w * 0.18;
        ctx.fillStyle = side < 0 ? rgba(aRgb, 0.96) : rgba(pRgb, 0.96);
        ctx.beginPath();
        ctx.arc(ex, cy, 5 + beat * 6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 41. MIRRORED SKYLINE EQ
    case 'kinetic_bar_mirror': {
      const bars = Math.round(48 * dens);
      const padX = w * 0.06;
      const bw = (w - padX * 2) / bars;
      ctx.strokeStyle = rgba(sRgb, 0.4);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, cy);
      ctx.lineTo(w - padX, cy);
      ctx.stroke();
      for (let i = 0; i < bars; i++) {
        const b = audio.bins[Math.min(63, Math.floor((i / bars) * 60))] * amp;
        const bh = Math.max(4, b * h * 0.42);
        const x = padX + i * bw;
        const col = b > 0.65 ? aRgb : lerpRgb(sRgb, pRgb, b);
        ctx.fillStyle = rgba(col, 0.92);
        ctx.fillRect(x + 1, cy - bh, Math.max(2, bw - 3), bh);
        ctx.fillStyle = rgba(col, 0.42);
        ctx.fillRect(x + 1, cy + 2, Math.max(2, bw - 3), bh * 0.72);
        // Peak dot
        ctx.fillStyle = rgba(whiteRgb, 0.9);
        ctx.fillRect(x + 1, cy - bh - 5, Math.max(2, bw - 3), 2);
      }
      break;
    }

    // 42. RADIAL STRING HARP MANDALA
    case 'radial_string_harp': {
      const R = minDim * 0.41;
      const N = Math.round(64 * dens);
      const mult = 2 + Math.sin(t * 0.35) * 1.4 + bass * 1.2;
      ctx.strokeStyle = rgba(sRgb, 0.45);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < N; i++) {
        const a1 = (i / N) * Math.PI * 2 + t * 0.2;
        const a2 = ((i * mult) / N) * Math.PI * 2 + t * 0.2;
        const b = audio.bins[i % 64] * amp;
        ctx.strokeStyle = b > 0.58 ? rgba(aRgb, 0.72) : rgba(pRgb, 0.28 + b * 0.45);
        ctx.lineWidth = b > 0.58 ? 1.5 : 0.9;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
        ctx.lineTo(cx + Math.cos(a2) * R, cy + Math.sin(a2) * R);
        ctx.stroke();
      }
      break;
    }

    // 43. LIQUID WAVE CAUSTIC MESH
    case 'fluid_ripple_caustics': {
      const rings = Math.round(14 * dens);
      const maxR = minDim * 0.46;
      for (let r = rings; r >= 1; r--) {
        const u = r / rings;
        const b = audio.bins[Math.min(63, Math.floor(u * 52))] * amp;
        const lift = Math.sin(u * 10 - t * 3.8) * (10 + bass * 24) * (1 - u * 0.4);
        ctx.strokeStyle = r <= 3 ? rgba(aRgb, 0.92) : rgba(pRgb, 0.3 + (1 - u) * 0.55);
        ctx.lineWidth = 1.2 + b * 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy + h * 0.08 - lift, maxR * u * (1 + b * 0.1), maxR * u * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    // 44. QUANTUM HYPERCUBE LATTICE
    case 'quantum_lattice_cube': {
      const verts: Array<[number, number, number, number]> = [];
      for (let i = 0; i < 16; i++) {
        verts.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
      }
      const a1 = t * 0.65;
      const a2 = t * 0.42;
      const scale = minDim * (0.28 + beat * 0.05);
      const projected = verts.map(([x, y, z, w4]) => {
        // Rotate XW
        const x1 = x * Math.cos(a1) - w4 * Math.sin(a1);
        const w1 = x * Math.sin(a1) + w4 * Math.cos(a1);
        // Rotate YZ
        const y1 = y * Math.cos(a2) - z * Math.sin(a2);
        const z1 = y * Math.sin(a2) + z * Math.cos(a2);
        const p4 = 1 / (2.6 - w1);
        const px3 = x1 * p4;
        const py3 = y1 * p4;
        const pz3 = z1 * p4;
        const p3 = 1 / (2.2 - pz3);
        return [cx + px3 * scale * 2.4 * p3, cy + py3 * scale * 2.4 * p3, w1];
      });
      for (let i = 0; i < 16; i++) {
        for (let j = i + 1; j < 16; j++) {
          const diff = i ^ j;
          if (diff && (diff & (diff - 1)) === 0) {
            const inner = (i & 8) !== 0 && (j & 8) !== 0;
            ctx.strokeStyle = inner ? rgba(aRgb, 0.92) : rgba(pRgb, 0.62 + mid * 0.3);
            ctx.lineWidth = inner ? 2 : 1.25;
            ctx.beginPath();
            ctx.moveTo(projected[i][0], projected[i][1]);
            ctx.lineTo(projected[j][0], projected[j][1]);
            ctx.stroke();
          }
        }
      }
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i & 8 ? rgba(aRgb, 0.96) : rgba(whiteRgb, 0.85);
        ctx.beginPath();
        ctx.arc(projected[i][0], projected[i][1], 3 + beat * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // 45. PULSE LASER TUNNEL RINGS
    case 'laser_tunnel_rings': {
      const rings = Math.round(14 * dens);
      const sides = 8;
      for (let i = 0; i < rings; i++) {
        const z = ((i / rings + t * (0.35 + lvl * 0.45)) % 1);
        const rad = Math.pow(z, 1.85) * minDim * 0.62;
        if (rad < 6) continue;
        const b = audio.bins[Math.min(63, Math.floor(z * 56))] * amp;
        const rot = t * 0.4 + z * 1.4;
        ctx.beginPath();
        for (let sIdx = 0; sIdx <= sides; sIdx++) {
          const ang = (sIdx / sides) * Math.PI * 2 + rot;
          const px = cx + Math.cos(ang) * rad * (1 + b * 0.14);
          const py = cy + Math.sin(ang) * rad * (1 + b * 0.14);
          if (sIdx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = i % 4 === 0 ? rgba(aRgb, z * 0.95) : rgba(pRgb, z * 0.82);
        ctx.lineWidth = 1 + z * 2.2;
        ctx.stroke();
      }
      break;
    }
  }

  // Optional subtle vignette / glow atmosphere
  if (glow > 0.05 && !cfg.transparentBackground) {
    const g = ctx.createRadialGradient(cx, cy, minDim * 0.12, cx, cy, minDim * 0.68);
    g.addColorStop(0, rgba(aRgb, 0.04 * glow * (0.4 + beat)));
    g.addColorStop(1, rgba(bgRgb, 0.22));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}
