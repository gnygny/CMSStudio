/**
 * Synthesizes compact, pleasant 16-bit mono PCM WAV audio tracks in memory
 * so built-in Media Library tracks and exported static sites play offline
 * on any browser or web server with zero external CDN dependencies.
 */

export interface DemoAudioSpec {
  id: 'demo-audio' | 'demo-audio-2' | 'demo-audio-3';
  filename: string;
  durationSec: number;
  chords: number[][];
}

export const DEMO_AUDIO_SPECS: Record<DemoAudioSpec['id'], DemoAudioSpec> = {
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
};

const bufferCache = new Map<string, Buffer>();

export function getDemoAudioBuffer(id: DemoAudioSpec['id']): Buffer {
  const existing = bufferCache.get(id);
  if (existing) return existing;

  const spec = DEMO_AUDIO_SPECS[id] || DEMO_AUDIO_SPECS['demo-audio'];
  const sampleRate = 11025;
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

  bufferCache.set(id, buf);
  return buf;
}

export function resolveDemoAudioIdFromUrl(url: string): DemoAudioSpec['id'] | null {
  const clean = String(url || '').trim().split('?')[0].split('#')[0];
  if (clean === '/api/media/demo-audio') return 'demo-audio';
  if (clean === '/api/media/demo-audio-2') return 'demo-audio-2';
  if (clean === '/api/media/demo-audio-3') return 'demo-audio-3';
  return null;
}
