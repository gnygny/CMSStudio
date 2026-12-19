/**
 * Synthesizes compact, pleasant 16-bit mono PCM WAV audio tracks in memory
 * so built-in Media Library tracks and exported static sites play offline
 * on any browser or web server with zero external CDN dependencies.
 */

export type DemoAudioId =
  | 'demo-audio'
  | 'demo-audio-2'
  | 'demo-audio-3'
  | 'sfx-menu-click'
  | 'sfx-submenu-click'
  | 'sfx-link-click'
  | 'sfx-button-click'
  | 'sfx-search-click';

export interface DemoAudioSpec {
  id: DemoAudioId;
  filename: string;
  durationSec: number;
  chords: number[][];
  kind?: 'ambient' | 'sfx';
  sfxProfile?: 'menu' | 'submenu' | 'link' | 'button' | 'search';
}

export const DEMO_AUDIO_SPECS: Record<DemoAudioId, DemoAudioSpec> = {
  'demo-audio': {
    id: 'demo-audio',
    filename: 'demo-audio.wav',
    durationSec: 16,
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
    ],
  },
  'demo-audio-2': {
    id: 'demo-audio-2',
    filename: 'demo-audio-2.wav',
    durationSec: 20,
    chords: [
      [293.66, 349.23, 440.0, 523.25],
      [233.08, 293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0, 523.25],
      [220.0, 277.18, 329.63, 440.0],
    ],
  },
  'demo-audio-3': {
    id: 'demo-audio-3',
    filename: 'demo-audio-3.wav',
    durationSec: 18,
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 196.0, 246.94, 293.66],
      [261.63, 329.63, 392.0, 493.88],
      [293.66, 369.99, 440.0, 523.25],
    ],
  },
  'sfx-menu-click': {
    id: 'sfx-menu-click',
    filename: 'sfx-menu-click.wav',
    durationSec: 0.2,
    chords: [[523.25, 783.99]],
    kind: 'sfx',
    sfxProfile: 'menu',
  },
  'sfx-submenu-click': {
    id: 'sfx-submenu-click',
    filename: 'sfx-submenu-click.wav',
    durationSec: 0.22,
    chords: [[880.0, 1174.66]],
    kind: 'sfx',
    sfxProfile: 'submenu',
  },
  'sfx-link-click': {
    id: 'sfx-link-click',
    filename: 'sfx-link-click.wav',
    durationSec: 0.19,
    chords: [[659.25, 987.77]],
    kind: 'sfx',
    sfxProfile: 'link',
  },
  'sfx-button-click': {
    id: 'sfx-button-click',
    filename: 'sfx-button-click.wav',
    durationSec: 0.18,
    chords: [[310.0, 1240.0]],
    kind: 'sfx',
    sfxProfile: 'button',
  },
  'sfx-search-click': {
    id: 'sfx-search-click',
    filename: 'sfx-search-click.wav',
    durationSec: 0.23,
    chords: [[740.0, 1108.73]],
    kind: 'sfx',
    sfxProfile: 'search',
  },
};

const bufferCache = new Map<string, Buffer>();

export function getDemoAudioBuffer(id: DemoAudioId): Buffer {
  const existing = bufferCache.get(id);
  if (existing) return existing;

  const spec = DEMO_AUDIO_SPECS[id] || DEMO_AUDIO_SPECS['demo-audio'];
  const sampleRate = spec.kind === 'sfx' ? 22050 : 11025;
  const numSamples = Math.floor(sampleRate * spec.durationSec);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  if (spec.kind === 'sfx') {
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const attack = Math.min(1, t * 280);
      let sample = 0;

      if (spec.sfxProfile === 'menu') {
        // Warm soft-wood / marimba tactile tap (rising pitch sweep)
        const freq = 500 + 260 * Math.min(1, t / 0.045);
        const env = attack * Math.exp(-t * 20);
        sample =
          (Math.sin(2 * Math.PI * freq * t) * 0.72 +
            Math.sin(2 * Math.PI * freq * 2.0 * t) * 0.28) *
          env;
      } else if (spec.sfxProfile === 'submenu') {
        // Airy glass two-step micro-chime
        const env1 = attack * Math.exp(-t * 26);
        const t2 = Math.max(0, t - 0.055);
        const env2 = t >= 0.055 ? Math.min(1, t2 * 300) * Math.exp(-t2 * 22) : 0;
        sample =
          Math.sin(2 * Math.PI * 880 * t) * env1 * 0.55 +
          Math.sin(2 * Math.PI * 1318.5 * t2) * env2 * 0.68;
      } else if (spec.sfxProfile === 'link') {
        // Subtle delicate crystalline pluck
        const env = attack * Math.exp(-t * 24);
        sample =
          (Math.sin(2 * Math.PI * 659.25 * t) * 0.65 +
            Math.sin(2 * Math.PI * 987.77 * t) * 0.35) *
          env;
      } else if (spec.sfxProfile === 'search') {
        // Crisp ascending dual-ping radar discovery tone for search
        const env1 = attack * Math.exp(-t * 24);
        const t2 = Math.max(0, t - 0.065);
        const env2 = t >= 0.065 ? Math.min(1, t2 * 320) * Math.exp(-t2 * 18) : 0;
        const sweep1 = 740 + 140 * Math.min(1, t / 0.055);
        sample =
          (Math.sin(2 * Math.PI * sweep1 * t) * 0.56 +
            Math.sin(2 * Math.PI * sweep1 * 1.5 * t) * 0.2) *
            env1 +
          (Math.sin(2 * Math.PI * 1108.73 * t2) * 0.64 +
            Math.sin(2 * Math.PI * 1661.22 * t2) * 0.24) *
            env2;
      } else {
        // Confident mechanical snap-click button pop
        const punchEnv = attack * Math.exp(-t * 34);
        const snapEnv = attack * Math.exp(-t * 72);
        const punchFreq = 320 * Math.exp(-t * 14) + 140;
        sample =
          Math.sin(2 * Math.PI * punchFreq * t) * punchEnv * 0.78 +
          Math.sin(2 * Math.PI * 1480 * t) * snapEnv * 0.38;
      }

      const tail = Math.min(1, (spec.durationSec - t) * 50);
      const val = Math.max(-1, Math.min(1, sample * tail * 0.92));
      buf.writeInt16LE(Math.round(val * 26000), 44 + i * 2);
    }
  } else {
    const chordLen = spec.durationSec / spec.chords.length;
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const chordIdx = Math.min(spec.chords.length - 1, Math.floor(t / chordLen));
      const localT = t - chordIdx * chordLen;
      const freqs = spec.chords[chordIdx];

      const chordEnv = Math.min(1, localT * 4.5) * Math.exp(-localT * 0.42);
      const tailEnv = Math.min(1, (spec.durationSec - t) * 2.5);
      let sample = 0;
      for (let fIdx = 0; fIdx < freqs.length; fIdx++) {
        const f = freqs[fIdx];
        const shimmer = 1 + 0.002 * Math.sin(2 * Math.PI * 2.5 * t + fIdx);
        sample += Math.sin(2 * Math.PI * f * shimmer * t) / freqs.length;
      }
      const val = Math.max(-1, Math.min(1, sample * chordEnv * tailEnv * 0.72));
      buf.writeInt16LE(Math.round(val * 16000), 44 + i * 2);
    }
  }

  bufferCache.set(id, buf);
  return buf;
}

export function resolveDemoAudioIdFromUrl(url: string): DemoAudioId | null {
  const clean = String(url || '').trim().split('?')[0].split('#')[0];
  if (clean === '/api/media/demo-audio') return 'demo-audio';
  if (clean === '/api/media/demo-audio-2') return 'demo-audio-2';
  if (clean === '/api/media/demo-audio-3') return 'demo-audio-3';
  if (clean === '/api/media/sfx-menu-click') return 'sfx-menu-click';
  if (clean === '/api/media/sfx-submenu-click') return 'sfx-submenu-click';
  if (clean === '/api/media/sfx-link-click') return 'sfx-link-click';
  if (clean === '/api/media/sfx-button-click') return 'sfx-button-click';
  if (clean === '/api/media/sfx-search-click') return 'sfx-search-click';
  return null;
}
