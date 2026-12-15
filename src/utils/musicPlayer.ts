import type {
  MediaItem,
  MusicPlayerConfig,
  MusicPlayerLoopMode,
  MusicPlayerSizePreset,
  MusicPlayerTrack,
  RadioStreamProtocol,
} from '../types/cms';
import { sanitizeCssColor, sanitizeMediaUrl } from './security';

export interface MusicPlayerBackgroundPreset {
  id: string;
  name: string;
  tone: 'dark' | 'light';
  accent: string;
  cssBackground: string;
  surfaceOverlay: string;
}

/**
 * 20 curated default backgrounds for the Music Player block.
 * Designed for high contrast (WCAG AA+) and zero external asset dependencies.
 */
export const MUSIC_PLAYER_BACKGROUNDS: MusicPlayerBackgroundPreset[] = [
  {
    id: 'obsidian-studio',
    name: 'Obsidian Studio',
    tone: 'dark',
    accent: '#f43f5e',
    cssBackground:
      'radial-gradient(circle at 22% 18%, rgba(120,86,52,0.34) 0%, transparent 52%), linear-gradient(160deg, #1b1a18 0%, #111112 52%, #0a0a0c 100%)',
    surfaceOverlay: 'rgba(26, 25, 24, 0.86)',
  },
  {
    id: 'amber-feather',
    name: 'Amber Feather',
    tone: 'dark',
    accent: '#f59e0b',
    cssBackground:
      'radial-gradient(circle at 50% 24%, rgba(217,154,68,0.42) 0%, rgba(92,56,22,0.28) 46%, transparent 78%), linear-gradient(175deg, #211810 0%, #14100d 60%, #0b0908 100%)',
    surfaceOverlay: 'rgba(30, 23, 17, 0.82)',
  },
  {
    id: 'midnight-vinyl',
    name: 'Midnight Vinyl',
    tone: 'dark',
    accent: '#60a5fa',
    cssBackground:
      'radial-gradient(circle at 80% 15%, rgba(37,99,235,0.32) 0%, transparent 55%), linear-gradient(145deg, #0b1120 0%, #0f172a 55%, #020617 100%)',
    surfaceOverlay: 'rgba(15, 23, 42, 0.84)',
  },
  {
    id: 'crimson-velvet',
    name: 'Crimson Velvet',
    tone: 'dark',
    accent: '#fb7185',
    cssBackground:
      'radial-gradient(circle at 25% 20%, rgba(190,18,60,0.42) 0%, transparent 58%), linear-gradient(155deg, #270b14 0%, #17080d 55%, #0b0407 100%)',
    surfaceOverlay: 'rgba(36, 12, 20, 0.82)',
  },
  {
    id: 'emerald-lounge',
    name: 'Emerald Lounge',
    tone: 'dark',
    accent: '#34d399',
    cssBackground:
      'radial-gradient(circle at 75% 22%, rgba(16,185,129,0.34) 0%, transparent 56%), linear-gradient(160deg, #08231b 0%, #061813 55%, #030d0a 100%)',
    surfaceOverlay: 'rgba(8, 30, 24, 0.84)',
  },
  {
    id: 'indigo-aurora',
    name: 'Indigo Aurora',
    tone: 'dark',
    accent: '#818cf8',
    cssBackground:
      'radial-gradient(circle at 20% 20%, rgba(99,102,241,0.42) 0%, transparent 52%), radial-gradient(circle at 85% 80%, rgba(14,165,233,0.28) 0%, transparent 50%), linear-gradient(155deg, #11132e 0%, #0c0e22 100%)',
    surfaceOverlay: 'rgba(17, 20, 44, 0.84)',
  },
  {
    id: 'frosted-slate',
    name: 'Frosted Slate',
    tone: 'dark',
    accent: '#38bdf8',
    cssBackground:
      'linear-gradient(145deg, #334155 0%, #1e293b 52%, #0f172a 100%)',
    surfaceOverlay: 'rgba(30, 41, 59, 0.84)',
  },
  {
    id: 'brushed-bronze',
    name: 'Brushed Bronze',
    tone: 'dark',
    accent: '#fbbf24',
    cssBackground:
      'repeating-linear-gradient(115deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 6px), linear-gradient(150deg, #342519 0%, #1e1610 55%, #120d09 100%)',
    surfaceOverlay: 'rgba(34, 24, 17, 0.84)',
  },
  {
    id: 'ocean-abyss',
    name: 'Ocean Abyss',
    tone: 'dark',
    accent: '#22d3ee',
    cssBackground:
      'radial-gradient(circle at 65% 15%, rgba(6,182,212,0.34) 0%, transparent 54%), linear-gradient(170deg, #07222c 0%, #061821 55%, #030b11 100%)',
    surfaceOverlay: 'rgba(7, 28, 38, 0.84)',
  },
  {
    id: 'desert-twilight',
    name: 'Desert Twilight',
    tone: 'dark',
    accent: '#fb923c',
    cssBackground:
      'radial-gradient(circle at 25% 18%, rgba(234,88,12,0.36) 0%, transparent 54%), radial-gradient(circle at 80% 82%, rgba(168,85,247,0.22) 0%, transparent 52%), linear-gradient(160deg, #271510 0%, #170e14 100%)',
    surfaceOverlay: 'rgba(34, 18, 18, 0.84)',
  },
  {
    id: 'forest-canopy',
    name: 'Forest Canopy',
    tone: 'dark',
    accent: '#4ade80',
    cssBackground:
      'radial-gradient(circle at 30% 25%, rgba(34,197,94,0.28) 0%, transparent 54%), linear-gradient(165deg, #102418 0%, #0a1710 60%, #050c08 100%)',
    surfaceOverlay: 'rgba(14, 30, 21, 0.84)',
  },
  {
    id: 'rose-quartz-night',
    name: 'Rose Quartz Night',
    tone: 'dark',
    accent: '#f472b6',
    cssBackground:
      'radial-gradient(circle at 75% 20%, rgba(236,72,153,0.32) 0%, transparent 55%), linear-gradient(155deg, #261221 0%, #170b15 55%, #0d060c 100%)',
    surfaceOverlay: 'rgba(35, 16, 30, 0.84)',
  },
  {
    id: 'monochrome-carbon',
    name: 'Monochrome Carbon',
    tone: 'dark',
    accent: '#e2e8f0',
    cssBackground:
      'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(160deg, #18181b 0%, #09090b 100%)',
    surfaceOverlay: 'rgba(20, 20, 23, 0.88)',
  },
  {
    id: 'cobalt-wave',
    name: 'Cobalt Wave',
    tone: 'dark',
    accent: '#3b82f6',
    cssBackground:
      'radial-gradient(circle at 18% 82%, rgba(37,99,235,0.44) 0%, transparent 52%), linear-gradient(145deg, #0f2147 0%, #0b1631 55%, #060d1f 100%)',
    surfaceOverlay: 'rgba(12, 24, 52, 0.84)',
  },
  {
    id: 'terracotta-clay',
    name: 'Terracotta Clay',
    tone: 'dark',
    accent: '#f97316',
    cssBackground:
      'radial-gradient(circle at 78% 22%, rgba(194,65,12,0.38) 0%, transparent 55%), linear-gradient(160deg, #2d1812 0%, #1d100c 60%, #120907 100%)',
    surfaceOverlay: 'rgba(40, 21, 16, 0.84)',
  },
  {
    id: 'violet-synth',
    name: 'Violet Synth',
    tone: 'dark',
    accent: '#c084fc',
    cssBackground:
      'radial-gradient(circle at 30% 18%, rgba(147,51,234,0.4) 0%, transparent 54%), linear-gradient(155deg, #1f1136 0%, #130b24 55%, #090512 100%)',
    surfaceOverlay: 'rgba(26, 15, 46, 0.84)',
  },
  {
    id: 'teal-broadcast',
    name: 'Teal Broadcast',
    tone: 'dark',
    accent: '#2dd4bf',
    cssBackground:
      'radial-gradient(circle at 22% 22%, rgba(20,184,166,0.34) 0%, transparent 56%), linear-gradient(155deg, #0b2626 0%, #07191a 55%, #040d0e 100%)',
    surfaceOverlay: 'rgba(10, 32, 33, 0.84)',
  },
  {
    id: 'warm-espresso',
    name: 'Warm Espresso',
    tone: 'dark',
    accent: '#eab308',
    cssBackground:
      'radial-gradient(circle at 60% 24%, rgba(161,98,7,0.3) 0%, transparent 56%), linear-gradient(165deg, #221914 0%, #16100d 60%, #0c0907 100%)',
    surfaceOverlay: 'rgba(30, 22, 18, 0.86)',
  },
  {
    id: 'alpine-mist',
    name: 'Alpine Mist',
    tone: 'light',
    accent: '#2563eb',
    cssBackground:
      'radial-gradient(circle at 20% 15%, rgba(147,197,253,0.45) 0%, transparent 54%), linear-gradient(160deg, #f1f5f9 0%, #e2e8f0 55%, #cbd5e1 100%)',
    surfaceOverlay: 'rgba(255, 255, 255, 0.86)',
  },
  {
    id: 'pearl-minimal',
    name: 'Pearl Minimal',
    tone: 'light',
    accent: '#e11d48',
    cssBackground:
      'radial-gradient(circle at 80% 18%, rgba(251,113,133,0.18) 0%, transparent 52%), linear-gradient(155deg, #fafaf9 0%, #f5f5f4 60%, #e7e5e4 100%)',
    surfaceOverlay: 'rgba(255, 255, 255, 0.90)',
  },
];

export const SIZE_PRESET_WIDTHS: Record<MusicPlayerSizePreset, number> = {
  compact: 360,
  standard: 460,
  wide: 680,
  full: 920,
};

export const RADIO_PROTOCOL_LABELS: Record<RadioStreamProtocol, string> = {
  icecast: 'Icecast Live',
  shoutcast: 'SHOUTcast Live',
  hls: 'HLS Stream (.m3u8)',
  rtmp: 'RTMP Stream',
  'http-stream': 'Direct Audio Stream',
};

export function sanitizeStreamUrl(raw: string | undefined): string {
  const s = String(raw || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();
  if (!s) return '';
  if (/^\/\//.test(s)) return '';
  if (/^(https?:\/\/|rtmps?:\/\/)/i.test(s)) {
    return s;
  }
  const safe = sanitizeMediaUrl(s);
  return safe && safe !== '#' ? safe : '';
}

export function detectStreamProtocol(url: string | undefined): RadioStreamProtocol {
  const u = String(url || '').trim().toLowerCase();
  if (!u) return 'icecast';
  if (u.startsWith('rtmp://') || u.startsWith('rtmps://')) return 'rtmp';
  if (u.includes('.m3u8')) return 'hls';
  if (u.includes(';stream') || u.includes('shoutcast') || /:\d{4}\/;/.test(u)) return 'shoutcast';
  if (u.includes('icecast') || u.includes('.ogg') || u.includes('.opus') || u.includes('/stream')) return 'icecast';
  return 'http-stream';
}

export function formatAudioTime(seconds: number | undefined): string {
  if (!Number.isFinite(seconds) || (seconds as number) < 0) return '0:00';
  const total = Math.floor(seconds as number);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatRemainingTime(currentSec: number, durationSec: number): string {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return '-0:00';
  const rem = Math.max(0, durationSec - Math.max(0, currentSec));
  return `-${formatAudioTime(rem)}`;
}

export function pickNextTrackIndex(
  currentIndex: number,
  totalTracks: number,
  shuffle: boolean,
  loopMode: MusicPlayerLoopMode,
  direction: 1 | -1 = 1,
  randomFn: () => number = Math.random
): number {
  if (totalTracks <= 0) return -1;
  if (totalTracks === 1) {
    return 0;
  }
  if (loopMode === 'track' && direction === 1) {
    return Math.max(0, Math.min(totalTracks - 1, currentIndex));
  }
  if (shuffle) {
    let candidate = Math.floor(randomFn() * totalTracks);
    if (candidate === currentIndex) {
      candidate = (currentIndex + 1) % totalTracks;
    }
    return candidate;
  }
  const next = currentIndex + direction;
  if (next >= totalTracks) {
    return loopMode === 'playlist' ? 0 : totalTracks - 1;
  }
  if (next < 0) {
    return loopMode === 'playlist' ? totalTracks - 1 : 0;
  }
  return next;
}

export function getBackgroundPreset(id: string | undefined): MusicPlayerBackgroundPreset {
  return (
    MUSIC_PLAYER_BACKGROUNDS.find((bg) => bg.id === id) || MUSIC_PLAYER_BACKGROUNDS[0]
  );
}

export function buildMusicPlayerBackgroundStyle(
  cfg: MusicPlayerConfig,
  resolveAssetUrl?: (url: string) => string
): {
  background: string;
  surfaceOverlay: string;
  tone: 'dark' | 'light';
  accent: string;
} {
  const preset = getBackgroundPreset(cfg.backgroundPresetId);
  const accent = sanitizeCssColor(cfg.accentColor, preset.accent);

  if (cfg.customBackgroundUrl && cfg.customBackgroundUrl.trim()) {
    const mapped = resolveAssetUrl
      ? resolveAssetUrl(cfg.customBackgroundUrl.trim())
      : cfg.customBackgroundUrl.trim();
    const safeUrl = sanitizeMediaUrl(mapped).replace(/["'()\\<>]/g, '');
    if (safeUrl) {
      return {
        background: `linear-gradient(160deg, rgba(10,10,12,0.58), rgba(10,10,12,0.86)), url('${safeUrl}') center/cover no-repeat`,
        surfaceOverlay: 'rgba(20, 20, 22, 0.78)',
        tone: 'dark',
        accent,
      };
    }
  }

  if (cfg.customBackgroundColor && cfg.customBackgroundColor.trim()) {
    const safeColor = sanitizeCssColor(cfg.customBackgroundColor, '#141416');
    return {
      background: safeColor,
      surfaceOverlay: preset.surfaceOverlay,
      tone: preset.tone,
      accent,
    };
  }

  return {
    background: preset.cssBackground,
    surfaceOverlay: preset.surfaceOverlay,
    tone: preset.tone,
    accent,
  };
}

export function createDefaultMusicPlayerConfig(media: MediaItem[] = []): MusicPlayerConfig {
  const audioItems = media.filter((m) => m.kind === 'audio');
  const visualItems = media.filter(
    (m) => m.kind === 'image' || m.kind === 'animated' || m.kind === 'vector'
  );

  const tracks: MusicPlayerTrack[] =
    audioItems.length > 0
      ? audioItems.slice(0, 6).map((item, idx) => {
          const ext = (item.filename.split('.').pop() || 'WAV').toUpperCase();
          const defaultArtists = ['Said The Sky', 'Claire Vasseur', 'Nordic Acoustic Ensemble'];
          const defaultAlbums = ['Icarus & I', 'Quiet Structures OST', 'Field Recordings Vol. I'];
          return {
            id: `trk-${item.id || idx + 1}`,
            mediaId: item.id,
            title: item.title || `Track ${idx + 1}`,
            artist:
              item.tags?.find((t) => t.startsWith('artist:'))?.slice(7) ||
              defaultArtists[idx % defaultArtists.length],
            album: item.caption || defaultAlbums[idx % defaultAlbums.length],
            audioUrl: item.url,
            coverUrl: visualItems[idx % Math.max(1, visualItems.length)]?.url || '',
            durationSec: item.url.includes('demo-audio-2')
              ? 20
              : item.url.includes('demo-audio-3')
                ? 18
                : 16,
            formatLabel:
              ext === 'MP3' ? 'MP3 260 kbps' : ext === 'FLAC' ? 'FLAC 24-bit' : `${ext} 260 kbps`,
            genre: item.category || 'Ambient',
            year: '2026',
            notes: item.alt || 'Loaded directly from the Verselio Media Library.',
          };
        })
      : [
          {
            id: 'trk-default-1',
            title: 'Welcome Home',
            artist: 'Said The Sky',
            album: 'Icarus & I',
            audioUrl: '/api/media/demo-audio',
            coverUrl: visualItems[0]?.url || '',
            durationSec: 16,
            formatLabel: 'WAV 260 kbps',
            genre: 'Ambient',
            year: '2026',
            notes: 'Warm harmonic chord recording from the Verselio Media Library.',
          },
        ];

  return {
    mode: tracks.length > 1 ? 'playlist' : 'single',
    playlistTitle: 'Songs',
    tracks,
    radio: {
      enabled: false,
      stationName: 'Verselio Ambient FM',
      streamUrl: '',
      fallbackHttpUrl: '',
      protocol: 'icecast',
      coverUrl: visualItems[0]?.url || '',
      genre: 'Electronic & Ambient',
      bitrateLabel: '192 kbps · LIVE',
      description: 'Optional live Icecast, SHOUTcast, HLS, or RTMP broadcast stream.',
    },
    backgroundPresetId: 'obsidian-studio',
    customBackgroundUrl: '',
    customBackgroundColor: '',
    accentColor: '#f43f5e',
    sizePreset: 'standard',
    widthPx: 460,
    minHeightPx: 540,
    resizable: true,
    showTrackListByDefault: false,
    defaultShuffle: false,
    defaultLoopMode: 'playlist',
    defaultVolume: 0.85,
    enableChromecast: true,
  };
}

export function normalizeMusicPlayerConfig(
  raw: Partial<MusicPlayerConfig> | undefined,
  media: MediaItem[] = []
): MusicPlayerConfig {
  const base = createDefaultMusicPlayerConfig(media);
  if (!raw) return base;

  const sizePreset: MusicPlayerSizePreset =
    raw.sizePreset === 'compact' ||
    raw.sizePreset === 'standard' ||
    raw.sizePreset === 'wide' ||
    raw.sizePreset === 'full'
      ? raw.sizePreset
      : base.sizePreset;

  const widthPx = Math.max(
    300,
    Math.min(1100, Number(raw.widthPx) || SIZE_PRESET_WIDTHS[sizePreset] || 460)
  );
  const minHeightPx = Math.max(360, Math.min(920, Number(raw.minHeightPx) || 540));

  const tracks: MusicPlayerTrack[] = Array.isArray(raw.tracks)
    ? raw.tracks
        .filter((t) => t && typeof t === 'object')
        .map((t, idx) => ({
          id: String(t.id || `trk-${idx + 1}`),
          mediaId: t.mediaId ? String(t.mediaId) : undefined,
          title: String(t.title || `Track ${idx + 1}`).slice(0, 140),
          artist: String(t.artist || 'Unknown Artist').slice(0, 120),
          album: t.album ? String(t.album).slice(0, 140) : '',
          audioUrl: sanitizeStreamUrl(t.audioUrl),
          coverUrl: t.coverUrl ? sanitizeMediaUrl(t.coverUrl) : '',
          durationSec:
            typeof t.durationSec === 'number' && Number.isFinite(t.durationSec) && t.durationSec >= 0
              ? t.durationSec
              : 0,
          formatLabel: String(t.formatLabel || 'MP3 260 kbps').slice(0, 48),
          genre: t.genre ? String(t.genre).slice(0, 60) : '',
          year: t.year ? String(t.year).slice(0, 12) : '',
          notes: t.notes ? String(t.notes).slice(0, 400) : '',
        }))
    : base.tracks;

  const rawRadio = raw.radio || base.radio;
  const streamUrl = sanitizeStreamUrl(rawRadio.streamUrl);
  const protocol: RadioStreamProtocol =
    rawRadio.protocol === 'icecast' ||
    rawRadio.protocol === 'shoutcast' ||
    rawRadio.protocol === 'hls' ||
    rawRadio.protocol === 'rtmp' ||
    rawRadio.protocol === 'http-stream'
      ? rawRadio.protocol
      : detectStreamProtocol(streamUrl);

  const preset = getBackgroundPreset(raw.backgroundPresetId);
  const loopMode: MusicPlayerLoopMode =
    raw.defaultLoopMode === 'off' ||
    raw.defaultLoopMode === 'playlist' ||
    raw.defaultLoopMode === 'track'
      ? raw.defaultLoopMode
      : 'playlist';

  return {
    mode: raw.mode === 'single' ? 'single' : 'playlist',
    playlistTitle: String(raw.playlistTitle || 'Songs').slice(0, 80),
    tracks,
    radio: {
      enabled: Boolean(rawRadio.enabled),
      stationName: String(rawRadio.stationName || 'Live Radio Stream').slice(0, 120),
      streamUrl,
      fallbackHttpUrl: sanitizeStreamUrl(rawRadio.fallbackHttpUrl),
      protocol,
      coverUrl: rawRadio.coverUrl ? sanitizeMediaUrl(rawRadio.coverUrl) : '',
      genre: rawRadio.genre ? String(rawRadio.genre).slice(0, 60) : 'Live Broadcast',
      bitrateLabel: String(rawRadio.bitrateLabel || `${RADIO_PROTOCOL_LABELS[protocol]}`).slice(0, 48),
      description: rawRadio.description ? String(rawRadio.description).slice(0, 320) : '',
    },
    backgroundPresetId: preset.id,
    customBackgroundUrl: raw.customBackgroundUrl ? sanitizeMediaUrl(raw.customBackgroundUrl) : '',
    customBackgroundColor: raw.customBackgroundColor
      ? sanitizeCssColor(raw.customBackgroundColor, '')
      : '',
    accentColor: sanitizeCssColor(raw.accentColor, preset.accent),
    sizePreset,
    widthPx,
    minHeightPx,
    resizable: raw.resizable !== false,
    showTrackListByDefault: Boolean(raw.showTrackListByDefault),
    defaultShuffle: Boolean(raw.defaultShuffle),
    defaultLoopMode: loopMode,
    defaultVolume: Math.max(0, Math.min(1, Number(raw.defaultVolume ?? 0.85))),
    enableChromecast: raw.enableChromecast !== false,
  };
}
