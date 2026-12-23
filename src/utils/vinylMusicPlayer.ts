import type {
  VinylDeckMode,
  VinylHighlightStyle,
  VinylLabelStyle,
  VinylPlayerConfig,
  VinylSideMode,
  VinylThemePreset,
  VinylTonearmFinish,
  VinylTrackItem,
  VinylTransitionStyle,
  VinylTurntableFinish,
} from '../types/cms';
import { escapeHtml } from './content';
import { sanitizeCssColor, sanitizeMediaUrl } from './security';

export const VINYL_THEME_PRESETS: Array<{
  id: VinylThemePreset;
  label: string;
  surfaceColor: string;
  inkColor: string;
  mutedColor: string;
  accentColor: string;
  waveformPlayedColor: string;
  waveformIdleColor: string;
  playButtonBg: string;
  playButtonInk: string;
}> = [
  {
    id: 'cream-editorial',
    label: 'Warm Editorial Cream',
    surfaceColor: '#f8f4ec',
    inkColor: '#151513',
    mutedColor: '#6b675f',
    accentColor: '#2046e8',
    waveformPlayedColor: '#2046e8',
    waveformIdleColor: '#c9c5bc',
    playButtonBg: '#151513',
    playButtonInk: '#ffffff',
  },
  {
    id: 'gallery-white',
    label: 'Gallery Alabaster',
    surfaceColor: '#ffffff',
    inkColor: '#111827',
    mutedColor: '#64748b',
    accentColor: '#1d4ed8',
    waveformPlayedColor: '#1d4ed8',
    waveformIdleColor: '#cbd5e1',
    playButtonBg: '#111827',
    playButtonInk: '#ffffff',
  },
  {
    id: 'warm-linen',
    label: 'Analog Linen',
    surfaceColor: '#f3ece1',
    inkColor: '#231d16',
    mutedColor: '#786b5e',
    accentColor: '#b45309',
    waveformPlayedColor: '#b45309',
    waveformIdleColor: '#cfc5b6',
    playButtonBg: '#231d16',
    playButtonInk: '#fdfaf5',
  },
  {
    id: 'midnight-vinyl',
    label: 'Midnight Vinyl',
    surfaceColor: '#11141c',
    inkColor: '#f5f2ea',
    mutedColor: '#98a2b3',
    accentColor: '#60a5fa',
    waveformPlayedColor: '#60a5fa',
    waveformIdleColor: '#334155',
    playButtonBg: '#f5f2ea',
    playButtonInk: '#11141c',
  },
  {
    id: 'obsidian-studio',
    label: 'Obsidian Mastering',
    surfaceColor: '#0c0c0e',
    inkColor: '#fafafa',
    mutedColor: '#a1a1aa',
    accentColor: '#f59e0b',
    waveformPlayedColor: '#f59e0b',
    waveformIdleColor: '#3f3f46',
    playButtonBg: '#f59e0b',
    playButtonInk: '#0c0c0e',
  },
];

export const VINYL_TRANSITION_STYLES: Array<{
  id: VinylTransitionStyle;
  label: string;
  description: string;
}> = [
  {
    id: 'slide-eject',
    label: 'Slide & Eject',
    description: 'Old sleeve & record slide smoothly off stage as the new pressing glides in',
  },
  {
    id: 'vertical-lift',
    label: 'Crate Lift',
    description: 'Previous album drops into the crate while the new record rises cleanly up',
  },
  {
    id: 'vinyl-glide',
    label: 'Vinyl Glide',
    description: 'Record tucks and glides laterally with staggered sleeve parallax',
  },
  {
    id: 'turntable-flip',
    label: 'Sleeve Flip',
    description: '3D perspective sleeve turn with fresh disc reveal',
  },
  {
    id: 'crossfade-drift',
    label: 'Cinema Drift',
    description: 'Soft atmospheric drift and scale crossfade',
  },
];

export const VINYL_LABEL_STYLES: Array<{ id: VinylLabelStyle; label: string }> = [
  { id: 'wave-s', label: 'Cobalt Wave S' },
  { id: 'sunburst', label: 'Solar Sunburst' },
  { id: 'concentric', label: 'Hi-Fi Concentric' },
  { id: 'monogram', label: 'Editorial Monogram' },
  { id: 'diamond', label: 'Deco Diamond Crest' },
  { id: 'editorial-ring', label: 'Catalog Ring' },
];

export const VINYL_HIGHLIGHT_STYLES: Array<{ id: VinylHighlightStyle; label: string }> = [
  { id: 'shadow', label: 'Soft Layered Shadow' },
  { id: 'rainbow', label: 'Animated Rainbow Border' },
  { id: 'both', label: 'Shadow + Rainbow Border' },
  { id: 'minimal', label: 'Minimal Accent' },
];

export const VINYL_SIDE_MODES: Array<{ id: VinylSideMode; label: string }> = [
  { id: 'switchable', label: 'Switchable (Covers 3/Row + Playlist)' },
  { id: 'covers', label: 'Cover Grid Only (3 per Row)' },
  { id: 'playlist', label: 'Playlist Only' },
  { id: 'split', label: 'Both Stacked (Covers + Playlist)' },
  { id: 'none', label: 'Player Stage Only' },
];

export const VINYL_DECK_MODES: Array<{ id: VinylDeckMode; label: string; description: string }> = [
  {
    id: 'sleeve-vinyl',
    label: 'Record & Cover',
    description: 'Album sleeve with sliding grooved vinyl disc & custom center label',
  },
  {
    id: 'turntable',
    label: 'Turntable Deck',
    description: 'Direct-drive brushed metallic record player with moving tonearm & spinning platter',
  },
];

export const VINYL_TURNTABLE_FINISHES: Array<{
  id: VinylTurntableFinish;
  label: string;
  deckBg: string;
  deckLight: string;
  deckDark: string;
  deckBorder: string;
  screwColor: string;
}> = [
  {
    id: 'brushed-silver',
    label: 'Brushed Aluminum',
    deckBg: '#9ea2a6',
    deckLight: '#d8dbde',
    deckDark: '#6b7075',
    deckBorder: '#f1f3f5',
    screwColor: '#4b5056',
  },
  {
    id: 'obsidian-black',
    label: 'Obsidian Deck',
    deckBg: '#1c1f24',
    deckLight: '#363b44',
    deckDark: '#0e1013',
    deckBorder: '#474e59',
    screwColor: '#6b7280',
  },
  {
    id: 'champagne-gold',
    label: 'Champagne Gold',
    deckBg: '#b8a586',
    deckLight: '#e3d5ba',
    deckDark: '#7d6c52',
    deckBorder: '#f2e8d5',
    screwColor: '#5a4c38',
  },
  {
    id: 'midnight-slate',
    label: 'Midnight Slate',
    deckBg: '#2b3648',
    deckLight: '#495a74',
    deckDark: '#161e2b',
    deckBorder: '#647998',
    screwColor: '#8ba0be',
  },
  {
    id: 'copper-studio',
    label: 'Copper Studio',
    deckBg: '#8c5a44',
    deckLight: '#c48d72',
    deckDark: '#573324',
    deckBorder: '#dfae96',
    screwColor: '#452417',
  },
];

export const VINYL_TONEARM_FINISHES: Array<{
  id: VinylTonearmFinish;
  label: string;
  armStroke: string;
  armHighlight: string;
  shellLight: string;
  shellDark: string;
}> = [
  {
    id: 'obsidian-chrome',
    label: 'Obsidian Arm & Chrome Shell',
    armStroke: '#0d0e11',
    armHighlight: '#3a3d45',
    shellLight: '#e5e7eb',
    shellDark: '#6b7280',
  },
  {
    id: 'brushed-silver',
    label: 'All Brushed Silver',
    armStroke: '#b9bec4',
    armHighlight: '#f3f4f6',
    shellLight: '#f8fafc',
    shellDark: '#94a3b8',
  },
  {
    id: 'gold-brass',
    label: 'Studio Brass & Gold',
    armStroke: '#b08942',
    armHighlight: '#f3d792',
    shellLight: '#f6e1ad',
    shellDark: '#8c692a',
  },
];

export const VINYL_SERIF_FONTS: Array<{ id: string; label: string }> = [
  { id: '"Playfair Display", Georgia, "Times New Roman", serif', label: 'Playfair Editorial' },
  { id: '"Instrument Serif", "Cormorant Garamond", Georgia, serif', label: 'Instrument Italic' },
  { id: 'Georgia, "Times New Roman", serif', label: 'Classic Georgia' },
  { id: '"Bodoni MT", Didot, "Playfair Display", serif', label: 'Didot High-Contrast' },
  { id: '"Newsreader", "Source Serif 4", Georgia, serif', label: 'Newsreader Literary' },
];

const DEFAULT_VINYL_TRACKS: VinylTrackItem[] = [
  {
    id: 'vp-t1',
    title: 'Blue Hour',
    subtitle: 'Take 01',
    artist: 'Atelier Horizon',
    bpm: 104,
    durationSec: 60,
    durationLabel: '1:00',
    coverUrl: '/src/assets/images/vinyl_blue_hour_1798017046516.jpg',
    audioUrl: '/api/media/demo-audio',
    labelStyle: 'wave-s',
    labelBgColor: '#133a6b',
    labelAccentColor: '#f4f0e4',
    labelInkColor: '#f4f0e4',
    vinylColor: '#111111',
    monogram: 'BH',
    caption: 'Current cover',
  },
  {
    id: 'vp-t2',
    title: 'Red Barn Meadow',
    subtitle: 'Take 02',
    artist: 'Atelier Horizon',
    bpm: 96,
    durationSec: 64,
    durationLabel: '1:04',
    coverUrl: '/src/assets/images/vinyl_red_barn_1798017045299.jpg',
    audioUrl: '/api/media/demo-audio-2',
    labelStyle: 'sunburst',
    labelBgColor: '#8f1d1d',
    labelAccentColor: '#f7d694',
    labelInkColor: '#fff7e8',
    vinylColor: '#141212',
    monogram: 'RB',
    caption: 'Side A · Field Recording',
  },
  {
    id: 'vp-t3',
    title: 'Alpenglow Peak',
    subtitle: 'Take 03',
    artist: 'Atelier Horizon',
    bpm: 112,
    durationSec: 58,
    durationLabel: '0:58',
    coverUrl: '/src/assets/images/vinyl_alpenglow_peak_1798017044935.jpg',
    audioUrl: '/api/media/demo-audio-3',
    labelStyle: 'concentric',
    labelBgColor: '#3b2457',
    labelAccentColor: '#fb923c',
    labelInkColor: '#fde68a',
    vinylColor: '#121118',
    monogram: 'AP',
    caption: 'High-Altitude Tape',
  },
  {
    id: 'vp-t4',
    title: 'Poppy Field',
    subtitle: 'Take 04',
    artist: 'Atelier Horizon',
    bpm: 88,
    durationSec: 72,
    durationLabel: '1:12',
    coverUrl: '/src/assets/images/vinyl_poppy_meadow_1798017046757.jpg',
    audioUrl: '/api/media/demo-audio',
    labelStyle: 'monogram',
    labelBgColor: '#b91c1c',
    labelAccentColor: '#fef3c7',
    labelInkColor: '#fffbeb',
    vinylColor: '#111111',
    monogram: 'PF',
    caption: 'Summer Analog Study',
  },
  {
    id: 'vp-t5',
    title: 'Misty Canyon',
    subtitle: 'Take 05',
    artist: 'Atelier Horizon',
    bpm: 92,
    durationSec: 66,
    durationLabel: '1:06',
    coverUrl: '/src/assets/images/vinyl_misty_canyon_1798017045116.jpg',
    audioUrl: '/api/media/demo-audio-2',
    labelStyle: 'diamond',
    labelBgColor: '#5b3a5f',
    labelAccentColor: '#f3c6a5',
    labelInkColor: '#fdf2f8',
    vinylColor: '#141216',
    monogram: 'MC',
    caption: 'Dawn Echo Session',
  },
  {
    id: 'vp-t6',
    title: 'Dune Highway',
    subtitle: 'Take 06',
    artist: 'Atelier Horizon',
    bpm: 118,
    durationSec: 54,
    durationLabel: '0:54',
    coverUrl: '/src/assets/images/vinyl_desert_dunes_1798017046271.jpg',
    audioUrl: '/api/media/demo-audio-3',
    labelStyle: 'editorial-ring',
    labelBgColor: '#9a3412',
    labelAccentColor: '#fed7aa',
    labelInkColor: '#fff7ed',
    vinylColor: '#151210',
    monogram: 'DH',
    caption: 'Overdrive Cassette',
  },
  {
    id: 'vp-t7',
    title: 'Glass Pavilion',
    subtitle: 'Take 07',
    artist: 'Atelier Horizon',
    bpm: 100,
    durationSec: 68,
    durationLabel: '1:08',
    coverUrl: '/src/assets/images/hero_architecture_studio_1796979379396.jpg',
    audioUrl: '/api/media/demo-audio',
    labelStyle: 'concentric',
    labelBgColor: '#0f4c5c',
    labelAccentColor: '#99e2b4',
    labelInkColor: '#ecfdf5',
    vinylColor: '#0f1316',
    monogram: 'GP',
    caption: 'Architectural Acoustic',
  },
  {
    id: 'vp-t8',
    title: 'Quiet Desk',
    subtitle: 'Take 08',
    artist: 'Atelier Horizon',
    bpm: 84,
    durationSec: 75,
    durationLabel: '1:15',
    coverUrl: '/src/assets/images/hero_editorial_desk_1796979379167.jpg',
    audioUrl: '/api/media/demo-audio-2',
    labelStyle: 'editorial-ring',
    labelBgColor: '#365314',
    labelAccentColor: '#d9f99d',
    labelInkColor: '#f7fee7',
    vinylColor: '#121311',
    monogram: 'QD',
    caption: 'Late Night Press',
  },
  {
    id: 'vp-t9',
    title: 'Monograph IX',
    subtitle: 'Take 09',
    artist: 'Atelier Horizon',
    bpm: 108,
    durationSec: 62,
    durationLabel: '1:02',
    coverUrl: '/src/assets/images/product_monograph_book_1796979378710.jpg',
    audioUrl: '/api/media/demo-audio-3',
    labelStyle: 'sunburst',
    labelBgColor: '#1e293b',
    labelAccentColor: '#38bdf8',
    labelInkColor: '#f0f9ff',
    vinylColor: '#101216',
    monogram: 'IX',
    caption: 'Collector Edition',
  },
];

export function formatVinylTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function createDefaultVinylPlayerConfig(): VinylPlayerConfig {
  const base = VINYL_THEME_PRESETS[0];
  return {
    themePreset: base.id,
    deckMode: 'sleeve-vinyl',
    turntableFinish: 'brushed-silver',
    turntableTonearmFinish: 'obsidian-chrome',
    turntableStrobeColor: '#ef4444',
    turntablePowerLedColor: '#22c55e',
    turntableShowControls: true,
    surfaceColor: base.surfaceColor,
    inkColor: base.inkColor,
    mutedColor: base.mutedColor,
    accentColor: base.accentColor,
    waveformPlayedColor: base.waveformPlayedColor,
    waveformIdleColor: base.waveformIdleColor,
    playButtonBg: base.playButtonBg,
    playButtonInk: base.playButtonInk,
    serifFont: VINYL_SERIF_FONTS[0].id,
    transparentBackground: false,
    fullWidth: false,
    borderRadiusPx: 20,
    sideMode: 'switchable',
    sidePosition: 'right',
    defaultSideTab: 'covers',
    coverGridTitle: 'Sleeve Collection',
    playlistTitle: 'Tracklist',
    transitionStyle: 'slide-eject',
    transitionDurationMs: 620,
    activeTrackHighlight: 'shadow',
    vinylReflectionIntensity: 0.85,
    vinylSpinRpm: 33.3,
    showFullscreenButton: true,
    showCoverExpandBadge: true,
    showBpm: true,
    showDuration: true,
    tracks: DEFAULT_VINYL_TRACKS.map((t) => ({ ...t })),
  };
}

export function normalizeVinylPlayerConfig(
  input?: Partial<VinylPlayerConfig> | null
): VinylPlayerConfig {
  const def = createDefaultVinylPlayerConfig();
  if (!input || typeof input !== 'object') return def;

  const validLabelStyles = new Set<VinylLabelStyle>(VINYL_LABEL_STYLES.map((s) => s.id));
  const validTransitions = new Set<VinylTransitionStyle>(VINYL_TRANSITION_STYLES.map((s) => s.id));
  const validSideModes = new Set<VinylSideMode>(VINYL_SIDE_MODES.map((s) => s.id));
  const validHighlights = new Set<VinylHighlightStyle>(VINYL_HIGHLIGHT_STYLES.map((s) => s.id));
  const validThemes = new Set<VinylThemePreset>(VINYL_THEME_PRESETS.map((s) => s.id));

  const rawTracks = Array.isArray(input.tracks) && input.tracks.length > 0 ? input.tracks : def.tracks;
  const tracks: VinylTrackItem[] = rawTracks.map((tr, idx) => {
    const fallback = def.tracks[idx % def.tracks.length];
    const durationSec = Math.max(5, Math.min(3600, Number(tr?.durationSec) || fallback.durationSec || 60));
    return {
      id: typeof tr?.id === 'string' && tr.id.trim() ? tr.id.trim() : `vp-t-${idx + 1}`,
      title: typeof tr?.title === 'string' && tr.title.trim() ? tr.title.trim() : fallback.title,
      subtitle: typeof tr?.subtitle === 'string' ? tr.subtitle.trim() : fallback.subtitle,
      artist: typeof tr?.artist === 'string' ? tr.artist.trim() : fallback.artist,
      bpm: Number.isFinite(Number(tr?.bpm)) && Number(tr?.bpm) > 0 ? Math.round(Number(tr?.bpm)) : fallback.bpm,
      durationSec,
      durationLabel:
        typeof tr?.durationLabel === 'string' && tr.durationLabel.trim()
          ? tr.durationLabel.trim()
          : formatVinylTime(durationSec),
      coverUrl: typeof tr?.coverUrl === 'string' && tr.coverUrl.trim() ? tr.coverUrl.trim() : fallback.coverUrl,
      audioUrl: typeof tr?.audioUrl === 'string' ? tr.audioUrl.trim() : fallback.audioUrl,
      labelStyle: validLabelStyles.has(tr?.labelStyle as VinylLabelStyle)
        ? (tr!.labelStyle as VinylLabelStyle)
        : fallback.labelStyle,
      labelBgColor: sanitizeCssColor(tr?.labelBgColor || fallback.labelBgColor, fallback.labelBgColor),
      labelAccentColor: sanitizeCssColor(tr?.labelAccentColor || fallback.labelAccentColor, fallback.labelAccentColor),
      labelInkColor: sanitizeCssColor(tr?.labelInkColor || fallback.labelInkColor, fallback.labelInkColor),
      vinylColor: sanitizeCssColor(tr?.vinylColor || fallback.vinylColor || '#111111', '#111111'),
      monogram:
        typeof tr?.monogram === 'string' && tr.monogram.trim()
          ? tr.monogram.trim().slice(0, 3).toUpperCase()
          : (tr?.title || fallback.title)
              .split(/\s+/)
              .map((w) => w[0] || '')
              .join('')
              .slice(0, 2)
              .toUpperCase() || 'VP',
      caption: typeof tr?.caption === 'string' ? tr.caption.trim() : fallback.caption,
    };
  });

  const validDeckModes = new Set<VinylDeckMode>(VINYL_DECK_MODES.map((d) => d.id));
  const validTurntableFinishes = new Set<VinylTurntableFinish>(
    VINYL_TURNTABLE_FINISHES.map((f) => f.id)
  );
  const validTonearmFinishes = new Set<VinylTonearmFinish>(
    VINYL_TONEARM_FINISHES.map((f) => f.id)
  );

  return {
    themePreset: validThemes.has(input.themePreset as VinylThemePreset)
      ? (input.themePreset as VinylThemePreset)
      : def.themePreset,
    deckMode: validDeckModes.has(input.deckMode as VinylDeckMode)
      ? (input.deckMode as VinylDeckMode)
      : def.deckMode,
    turntableFinish: validTurntableFinishes.has(input.turntableFinish as VinylTurntableFinish)
      ? (input.turntableFinish as VinylTurntableFinish)
      : def.turntableFinish,
    turntableTonearmFinish: validTonearmFinishes.has(
      input.turntableTonearmFinish as VinylTonearmFinish
    )
      ? (input.turntableTonearmFinish as VinylTonearmFinish)
      : def.turntableTonearmFinish,
    turntableStrobeColor: sanitizeCssColor(
      input.turntableStrobeColor || def.turntableStrobeColor || '#ef4444',
      '#ef4444'
    ),
    turntablePowerLedColor: sanitizeCssColor(
      input.turntablePowerLedColor || def.turntablePowerLedColor || '#22c55e',
      '#22c55e'
    ),
    turntableShowControls: input.turntableShowControls !== false,
    surfaceColor: sanitizeCssColor(input.surfaceColor || def.surfaceColor, def.surfaceColor),
    inkColor: sanitizeCssColor(input.inkColor || def.inkColor, def.inkColor),
    mutedColor: sanitizeCssColor(input.mutedColor || def.mutedColor, def.mutedColor),
    accentColor: sanitizeCssColor(input.accentColor || def.accentColor, def.accentColor),
    waveformPlayedColor: sanitizeCssColor(
      input.waveformPlayedColor || def.waveformPlayedColor,
      def.waveformPlayedColor
    ),
    waveformIdleColor: sanitizeCssColor(
      input.waveformIdleColor || def.waveformIdleColor,
      def.waveformIdleColor
    ),
    playButtonBg: sanitizeCssColor(input.playButtonBg || def.playButtonBg, def.playButtonBg),
    playButtonInk: sanitizeCssColor(input.playButtonInk || def.playButtonInk, def.playButtonInk),
    serifFont: typeof input.serifFont === 'string' && input.serifFont.trim() ? input.serifFont.trim() : def.serifFont,
    transparentBackground: Boolean(input.transparentBackground),
    fullWidth: Boolean(input.fullWidth),
    borderRadiusPx: Math.max(0, Math.min(36, Number(input.borderRadiusPx ?? def.borderRadiusPx))),
    sideMode: validSideModes.has(input.sideMode as VinylSideMode)
      ? (input.sideMode as VinylSideMode)
      : def.sideMode,
    sidePosition: input.sidePosition === 'left' ? 'left' : 'right',
    defaultSideTab: input.defaultSideTab === 'playlist' ? 'playlist' : 'covers',
    coverGridTitle:
      typeof input.coverGridTitle === 'string' ? input.coverGridTitle.trim() : def.coverGridTitle,
    playlistTitle:
      typeof input.playlistTitle === 'string' ? input.playlistTitle.trim() : def.playlistTitle,
    transitionStyle: validTransitions.has(input.transitionStyle as VinylTransitionStyle)
      ? (input.transitionStyle as VinylTransitionStyle)
      : def.transitionStyle,
    transitionDurationMs: Math.max(
      280,
      Math.min(1200, Math.round(Number(input.transitionDurationMs) || def.transitionDurationMs))
    ),
    activeTrackHighlight: validHighlights.has(input.activeTrackHighlight as VinylHighlightStyle)
      ? (input.activeTrackHighlight as VinylHighlightStyle)
      : def.activeTrackHighlight,
    vinylReflectionIntensity: Math.max(
      0,
      Math.min(1, Number(input.vinylReflectionIntensity ?? def.vinylReflectionIntensity))
    ),
    vinylSpinRpm: Math.max(12, Math.min(78, Number(input.vinylSpinRpm ?? def.vinylSpinRpm))),
    showFullscreenButton: input.showFullscreenButton !== false,
    showCoverExpandBadge: input.showCoverExpandBadge !== false,
    showBpm: input.showBpm !== false,
    showDuration: input.showDuration !== false,
    tracks,
  };
}

export function generateVinylWaveformBars(seedKey: string, count = 112): number[] {
  let seed = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    seed ^= seedKey.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const rand = (seed % 1000) / 1000;
    const t = i / Math.max(1, count - 1);
    const phrase =
      0.52 +
      0.26 * Math.sin(t * Math.PI * 6.5 + (seedKey.length % 5)) +
      0.16 * Math.cos(t * Math.PI * 15.0);
    const fadeEnds = Math.sin(Math.pow(t, 0.85) * Math.PI);
    const val = (0.2 + rand * 0.8) * Math.max(0.28, phrase) * (0.35 + 0.65 * fadeEnds);
    bars.push(Math.max(0.1, Math.min(1, Number(val.toFixed(3)))));
  }
  return bars;
}

export function renderVinylCenterLabelSvg(track: VinylTrackItem): string {
  const bg = escapeHtml(track.labelBgColor || '#133a6b');
  const acc = escapeHtml(track.labelAccentColor || '#f4f0e4');
  const ink = escapeHtml(track.labelInkColor || '#f4f0e4');
  const mono = escapeHtml((track.monogram || track.title.slice(0, 2) || 'VP').slice(0, 3).toUpperCase());
  const sub = escapeHtml((track.subtitle || '33 RPM').slice(0, 10).toUpperCase());

  let motif = '';
  switch (track.labelStyle) {
    case 'sunburst': {
      const rays = Array.from({ length: 16 }, (_, i) => {
        const ang = (i * 22.5 * Math.PI) / 180;
        const x1 = (50 + Math.cos(ang) * 14).toFixed(1);
        const y1 = (50 + Math.sin(ang) * 14).toFixed(1);
        const x2 = (50 + Math.cos(ang) * 43).toFixed(1);
        const y2 = (50 + Math.sin(ang) * 43).toFixed(1);
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${acc}" stroke-width="${i % 2 === 0 ? '2.4' : '1.1'}" opacity="0.88"/>`;
      }).join('');
      motif = `<circle cx="50" cy="50" r="46" fill="${bg}"/>${rays}<circle cx="50" cy="50" r="19" fill="${bg}" stroke="${acc}" stroke-width="1.6"/><text x="50" y="39" text-anchor="middle" fill="${ink}" font-size="7.2" font-family="Georgia,serif" font-style="italic" font-weight="700">${mono}</text>`;
      break;
    }
    case 'concentric': {
      motif = `<circle cx="50" cy="50" r="46" fill="${bg}"/><circle cx="50" cy="50" r="39" fill="none" stroke="${acc}" stroke-width="2.2" opacity="0.9"/><circle cx="50" cy="50" r="31" fill="none" stroke="${acc}" stroke-width="1.1" stroke-dasharray="4 3" opacity="0.8"/><circle cx="50" cy="50" r="23" fill="${acc}" opacity="0.2"/><circle cx="50" cy="50" r="16" fill="none" stroke="${acc}" stroke-width="2"/><text x="50" y="25" text-anchor="middle" fill="${ink}" font-size="6.4" letter-spacing="1.4" font-family="ui-monospace,monospace" font-weight="700">${mono}</text><text x="50" y="80" text-anchor="middle" fill="${ink}" font-size="5.4" letter-spacing="1.1" font-family="ui-monospace,monospace">${sub}</text>`;
      break;
    }
    case 'monogram': {
      motif = `<circle cx="50" cy="50" r="46" fill="${bg}"/><circle cx="50" cy="50" r="40" fill="none" stroke="${acc}" stroke-width="1.5" opacity="0.85"/><circle cx="50" cy="50" r="35" fill="${acc}" opacity="0.14"/><text x="50" y="42" text-anchor="middle" fill="${acc}" font-size="18" font-family="Georgia,serif" font-style="italic" font-weight="700">${mono}</text><text x="50" y="75" text-anchor="middle" fill="${ink}" font-size="5.6" letter-spacing="1.4" font-family="ui-monospace,monospace">${sub}</text>`;
      break;
    }
    case 'diamond': {
      motif = `<circle cx="50" cy="50" r="46" fill="${bg}"/><polygon points="50,10 86,50 50,90 14,50" fill="none" stroke="${acc}" stroke-width="2" opacity="0.9"/><polygon points="50,18 78,50 50,82 22,50" fill="${acc}" opacity="0.22"/><text x="50" y="34" text-anchor="middle" fill="${ink}" font-size="7.6" font-family="Georgia,serif" font-weight="700">${mono}</text><text x="50" y="72" text-anchor="middle" fill="${ink}" font-size="5.2" letter-spacing="1" font-family="ui-monospace,monospace">${sub}</text>`;
      break;
    }
    case 'editorial-ring': {
      motif = `<circle cx="50" cy="50" r="46" fill="${bg}"/><path d="M 8 50 A 42 42 0 0 1 92 50 Z" fill="${acc}" opacity="0.24"/><line x1="10" y1="50" x2="90" y2="50" stroke="${acc}" stroke-width="1.4"/><circle cx="50" cy="50" r="41" fill="none" stroke="${acc}" stroke-width="1.6"/><text x="50" y="36" text-anchor="middle" fill="${ink}" font-size="8.6" font-family="Georgia,serif" font-style="italic" font-weight="700">${mono}</text><text x="50" y="70" text-anchor="middle" fill="${ink}" font-size="5.8" letter-spacing="1.2" font-family="ui-monospace,monospace">${sub}</text>`;
      break;
    }
    case 'wave-s':
    default: {
      // Iconic cobalt & cream flowing S-wave emblem matching Reference Picture 1
      motif = `<circle cx="50" cy="50" r="46" fill="${bg}"/><circle cx="50" cy="50" r="32" fill="${acc}"/><path d="M51 17 C33 21 29 37 44 47 C58 56 54 71 38 78 C49 84 68 79 71 62 C73 48 61 42 52 36 C44 31 46 22 57 18 Z" fill="${bg}"/><circle cx="50" cy="50" r="42" fill="none" stroke="${acc}" stroke-width="0.9" opacity="0.35"/>`;
      break;
    }
  }

  return `<svg class="vsl-vp-label-svg" viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${motif}<circle cx="50" cy="50" r="5.5" fill="#18181b" stroke="rgba(255,255,255,0.45)" stroke-width="1.2"/><circle cx="50" cy="50" r="2.6" fill="#f8f4ec"/></svg>`;
}

export function buildTurntableStrobeDotsSvg(_strobeColor?: string): string {
  const cx = 188;
  const cy = 190;
  const dots: string[] = [];
  const rings = [
    { r: 152, count: 108, dotR: 1.5 },
    { r: 147, count: 108, dotR: 1.35 },
    { r: 142.5, count: 96, dotR: 1.15 },
  ];
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const deg = (i / ring.count) * 360 - 90;
      const rad = (deg * Math.PI) / 180;
      const x = (cx + Math.cos(rad) * ring.r).toFixed(1);
      const y = (cy + Math.sin(rad) * ring.r).toFixed(1);
      dots.push(`<circle cx="${x}" cy="${y}" r="${ring.dotR}" fill="#e2e5ea" opacity="0.80"/>`);
    }
  }
  return dots.join('');
}

function buildTurntableFixedStrobeWindowSvg(strobeColor: string): string {
  const cx = 188;
  const cy = 190;
  const safeColor = escapeHtml(strobeColor || '#ef4444');
  const litDots: string[] = [];
  const rings = [
    { r: 152, count: 108, dotR: 1.6 },
    { r: 147, count: 108, dotR: 1.45 },
    { r: 142.5, count: 96, dotR: 1.25 },
  ];
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const deg = (i / ring.count) * 360 - 90;
      const normDeg = ((deg + 90) % 360 + 360) % 360;
      if (normDeg < 6 || normDeg > 19) continue;
      const rad = (deg * Math.PI) / 180;
      const x = (cx + Math.cos(rad) * ring.r).toFixed(1);
      const y = (cy + Math.sin(rad) * ring.r).toFixed(1);
      litDots.push(`<circle cx="${x}" cy="${y}" r="${ring.dotR}" fill="${safeColor}" opacity="0.96"/>`);
    }
  }
  return litDots.join('');
}

export function renderTurntableDeckSvg(
  cfg: VinylPlayerConfig,
  uid = 'tt'
): {
  chassisSvg: string;
  tonearmSvg: string;
} {
  const finish =
    VINYL_TURNTABLE_FINISHES.find((f) => f.id === cfg.turntableFinish) ||
    VINYL_TURNTABLE_FINISHES[0];
  const arm =
    VINYL_TONEARM_FINISHES.find((f) => f.id === cfg.turntableTonearmFinish) ||
    VINYL_TONEARM_FINISHES[0];
  const strobe = escapeHtml(cfg.turntableStrobeColor || '#ef4444');
  const idBase = escapeHtml(uid.replace(/[^a-zA-Z0-9_-]/g, ''));

  const screws = [
    [22, 22], [156, 12], [298, 12], [438, 22],
    [12, 190], [448, 190],
    [22, 358], [156, 368], [298, 368], [438, 358],
  ]
    .map(
      ([sx, sy]) =>
        `<g transform="translate(${sx},${sy})"><circle r="4.6" fill="rgba(0,0,0,0.34)"/><circle r="3.6" fill="url(#${idBase}-metal)" stroke="${escapeHtml(finish.screwColor)}" stroke-width="0.7"/><line x1="-1.8" y1="0" x2="1.8" y2="0" stroke="${escapeHtml(finish.screwColor)}" stroke-width="0.9"/><line x1="0" y1="-1.8" x2="0" y2="1.8" stroke="${escapeHtml(finish.screwColor)}" stroke-width="0.9"/></g>`
    )
    .join('');

  const chassisSvg = `<svg class="vsl-vp-tt-chassis-svg" viewBox="0 0 460 380" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="${idBase}-deck" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${escapeHtml(finish.deckLight)}"/>
        <stop offset="28%" stop-color="${escapeHtml(finish.deckBg)}"/>
        <stop offset="68%" stop-color="${escapeHtml(finish.deckDark)}"/>
        <stop offset="100%" stop-color="${escapeHtml(finish.deckLight)}"/>
      </linearGradient>
      <linearGradient id="${idBase}-bevel" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${escapeHtml(finish.deckBorder)}" stop-opacity="0.9"/>
        <stop offset="50%" stop-color="${escapeHtml(finish.deckBg)}" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#050608" stop-opacity="0.8"/>
      </linearGradient>
      <linearGradient id="${idBase}-metal" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#f8fafc"/>
        <stop offset="50%" stop-color="#9ca3af"/>
        <stop offset="100%" stop-color="#374151"/>
      </linearGradient>
      <radialGradient id="${idBase}-strobe-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${strobe}" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="${strobe}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- Outer beveled chassis -->
    <rect x="3" y="3" width="454" height="374" rx="22" fill="#0d0f12" stroke="url(#${idBase}-bevel)" stroke-width="2.5"/>
    <rect x="6" y="6" width="448" height="368" rx="19" fill="url(#${idBase}-deck)"/>
    <rect x="8" y="8" width="444" height="364" rx="17" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
    <!-- Recessed screws -->
    ${screws}
    <!-- Platter well -->
    <circle cx="188" cy="190" r="159" fill="#0d0e11" stroke="rgba(0,0,0,0.55)" stroke-width="2.5"/>
    <circle cx="188" cy="190" r="156" fill="#17191d" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
    <!-- Rotating stroboscope rim (uniform metallic dots) -->
    <g class="vsl-vp-tt-strobe-dots">${buildTurntableStrobeDotsSvg()}</g>
    <!-- Fixed 12 o'clock strobe lamp illumination window -->
    <g class="vsl-vp-tt-strobe-beam">
      <ellipse cx="218" cy="42" rx="26" ry="12" fill="url(#${idBase}-strobe-glow)"/>
      ${buildTurntableFixedStrobeWindowSvg(cfg.turntableStrobeColor || '#ef4444')}
    </g>
    <!-- Tonearm chrome gimbal base ring -->
    <circle cx="364" cy="96" r="40" fill="#181a1f" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
    <circle cx="364" cy="96" r="35" fill="url(#${idBase}-metal)"/>
    <circle cx="364" cy="96" r="29" fill="#1e2229"/>
    <circle cx="364" cy="96" r="24" fill="url(#${idBase}-metal)"/>
    <!-- Subtle tonearm rest post -->
    <circle cx="364" cy="176" r="5" fill="#1b1e24" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
    <circle cx="364" cy="176" r="2" fill="#9ca3af"/>
  </svg>`;

  const tonearmSvg = `<svg class="vsl-vp-tt-arm-svg" viewBox="0 0 460 380" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="${idBase}-shell" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${escapeHtml(arm.shellLight)}"/>
        <stop offset="55%" stop-color="${escapeHtml(arm.shellDark)}"/>
        <stop offset="100%" stop-color="${escapeHtml(arm.shellLight)}"/>
      </linearGradient>
      <linearGradient id="${idBase}-cw" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#e5e7eb"/>
        <stop offset="45%" stop-color="#6b7280"/>
        <stop offset="100%" stop-color="#1f2937"/>
      </linearGradient>
    </defs>
    <!-- Pivoting S-curved tonearm assembly around gimbal center (364, 96) -->
    <g class="vsl-vp-tt-arm-pivot">
      <!-- Rear counterweight shaft + cylinder -->
      <line x1="364" y1="96" x2="395" y2="44" stroke="${escapeHtml(arm.armStroke)}" stroke-width="8" stroke-linecap="round"/>
      <g transform="translate(389,54) rotate(31)">
        <rect x="-15" y="-12" width="30" height="24" rx="4" fill="url(#${idBase}-cw)" stroke="#111827" stroke-width="1.2"/>
        <rect x="-15" y="-2" width="30" height="5" fill="#111827" opacity="0.65"/>
        <rect x="-6" y="-18" width="12" height="6" rx="1.5" fill="#111827"/>
      </g>
      <!-- Anti-skate bracket -->
      <g transform="translate(364,96) rotate(32)">
        <rect x="6" y="-10" width="36" height="20" rx="6" fill="url(#${idBase}-shell)" stroke="#1f2937" stroke-width="1"/>
        <circle cx="31" cy="0" r="8" fill="#4b5563" stroke="#e5e7eb" stroke-width="1.2"/>
      </g>
      <!-- Main S-curved tonearm tube -->
      <path d="M 364 96 L 330 180 C 321 206 312 217 288 231 L 270 241" fill="none" stroke="rgba(0,0,0,0.45)" stroke-width="11" stroke-linecap="round" transform="translate(3,5)"/>
      <path d="M 364 96 L 330 180 C 321 206 312 217 288 231 L 270 241" fill="none" stroke="${escapeHtml(arm.armStroke)}" stroke-width="8.5" stroke-linecap="round"/>
      <path d="M 364 96 L 330 180 C 321 206 312 217 288 231 L 270 241" fill="none" stroke="${escapeHtml(arm.armHighlight)}" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/>
      <!-- Headshell collar & perforated silver headshell -->
      <g transform="translate(268,242) rotate(150)">
        <!-- Locking collar -->
        <rect x="-6" y="-7.5" width="15" height="15" rx="2" fill="url(#${idBase}-shell)" stroke="#1f2937" stroke-width="1"/>
        <!-- Perforated headshell body -->
        <path d="M 9 -9 L 44 -12 Q 51 -12 52 -5 L 52 5 Q 51 12 44 12 L 9 9 Z" fill="url(#${idBase}-shell)" stroke="#1f2937" stroke-width="1.2"/>
        <!-- Finger lift -->
        <path d="M 36 -11 L 42 -29 L 48 -27 L 43 -10 Z" fill="url(#${idBase}-shell)" stroke="#1f2937" stroke-width="0.9"/>
        <!-- Color-coded cartridge lead wires visible through slots -->
        <rect x="16" y="-5.5" width="22" height="11" rx="2" fill="#111827"/>
        <line x1="18" y1="-2.5" x2="35" y2="-2.5" stroke="#ef4444" stroke-width="1.5"/>
        <line x1="18" y1="0" x2="35" y2="0" stroke="#22c55e" stroke-width="1.5"/>
        <line x1="18" y1="2.5" x2="35" y2="2.5" stroke="#3b82f6" stroke-width="1.5"/>
        <!-- Machined vents on headshell -->
        <rect x="17" y="-5" width="5" height="4" rx="0.8" fill="#090a0d"/>
        <rect x="24" y="-5" width="5" height="4" rx="0.8" fill="#090a0d"/>
        <rect x="31" y="-5" width="5" height="4" rx="0.8" fill="#090a0d"/>
        <rect x="17" y="1" width="5" height="4" rx="0.8" fill="#090a0d"/>
        <rect x="24" y="1" width="5" height="4" rx="0.8" fill="#090a0d"/>
        <rect x="31" y="1" width="5" height="4" rx="0.8" fill="#090a0d"/>
      </g>
      <!-- Center gimbal pivot cap -->
      <circle cx="364" cy="96" r="14" fill="url(#${idBase}-shell)" stroke="#1f2937" stroke-width="1.6"/>
      <circle cx="364" cy="96" r="7" fill="url(#${idBase}-cw)" stroke="#111827" stroke-width="0.9"/>
    </g>
  </svg>`;

  return { chassisSvg, tonearmSvg };
}

export function renderVinylPlayerStaticHtml(
  rawConfig: Partial<VinylPlayerConfig> | undefined,
  mapUrl: (url: string) => string,
  scrollAttr = ''
): string {
  const cfg = normalizeVinylPlayerConfig(rawConfig);
  const tracks = cfg.tracks;
  const active = tracks[0];
  const spinSec = (60 / Math.max(12, cfg.vinylSpinRpm || 33.3)).toFixed(3);
  const deckMode = cfg.deckMode === 'turntable' ? 'turntable' : 'sleeve-vinyl';
  const ttFinish = cfg.turntableFinish || 'brushed-silver';
  const ttPowerLed = cfg.turntablePowerLedColor || '#22c55e';
  const ttStrobe = cfg.turntableStrobeColor || '#ef4444';
  const is45Rpm = (cfg.vinylSpinRpm || 33.3) >= 40;

  const serializedTracks = tracks.map((t) => ({
    id: t.id,
    title: t.title,
    subtitle: t.subtitle,
    artist: t.artist || '',
    bpm: t.bpm || 0,
    durationSec: t.durationSec || 60,
    durationLabel: t.durationLabel || formatVinylTime(t.durationSec || 60),
    coverUrl: sanitizeMediaUrl(mapUrl(t.coverUrl)),
    audioUrl: sanitizeMediaUrl(mapUrl(t.audioUrl)),
    labelStyle: t.labelStyle,
    labelBgColor: t.labelBgColor,
    labelAccentColor: t.labelAccentColor,
    labelInkColor: t.labelInkColor,
    vinylColor: t.vinylColor || '#111111',
    monogram: t.monogram || '',
    caption: t.caption || 'Current cover',
    labelSvg: renderVinylCenterLabelSvg(t),
    bars: generateVinylWaveformBars(`${t.id}:${t.title}`, 110),
  }));

  const activeSerialized = serializedTracks[0];
  const barsHtml = activeSerialized.bars
    .map(
      (h, idx) =>
        `<span class="vsl-vp-bar" data-bar-idx="${idx}" style="height:${Math.round(h * 100)}%"></span>`
    )
    .join('');

  const coverCardsHtml = serializedTracks
    .map(
      (t, idx) =>
        `<button type="button" class="vsl-vp-cover-tile${idx === 0 ? ' is-active' : ''}" data-vsl-vp-cover-idx="${idx}" aria-label="Inspect cover and play ${escapeHtml(t.title)}" aria-pressed="${idx === 0 ? 'true' : 'false'}"><span class="vsl-vp-cover-frame"><img src="${escapeHtml(t.coverUrl)}" alt="${escapeHtml(t.title)}" loading="lazy" decoding="async" /><span class="vsl-vp-cover-tint" aria-hidden="true"></span></span></button>`
    )
    .join('');

  const playlistRowsHtml = serializedTracks
    .map((t, idx) => {
      const metaParts: string[] = [];
      if (cfg.showBpm && t.bpm) metaParts.push(`${t.bpm} BPM`);
      if (cfg.showDuration) metaParts.push(t.durationLabel);
      return `<button type="button" class="vsl-vp-pl-item${idx === 0 ? ' is-active' : ''}" data-vsl-vp-pl-idx="${idx}" aria-pressed="${idx === 0 ? 'true' : 'false'}"><span class="vsl-vp-pl-thumb"><img src="${escapeHtml(t.coverUrl)}" alt="${escapeHtml(t.title)}" loading="lazy" decoding="async" /></span><span class="vsl-vp-pl-meta"><span class="vsl-vp-pl-title">${escapeHtml(t.title)}</span>${metaParts.length ? `<span class="vsl-vp-pl-sub">${escapeHtml(metaParts.join(' · '))}</span>` : ''}</span><span class="vsl-vp-pl-eq" aria-hidden="true"><i></i><i></i><i></i></span></button>`;
    })
    .join('');

  const railTicksHtml = serializedTracks
    .map(
      (t, idx) =>
        `<button type="button" class="vsl-vp-rail-dot${idx === 0 ? ' is-active' : ''}" data-vsl-vp-rail-idx="${idx}" title="${escapeHtml(t.title)}" aria-label="Jump to track ${idx + 1}: ${escapeHtml(t.title)}"></button>`
    )
    .join('');

  const hasSide = cfg.sideMode !== 'none';
  const showTabs = cfg.sideMode === 'switchable';
  const showCovers = cfg.sideMode === 'switchable' || cfg.sideMode === 'covers' || cfg.sideMode === 'split';
  const showPlaylist = cfg.sideMode === 'switchable' || cfg.sideMode === 'playlist' || cfg.sideMode === 'split';
  const initialTab = cfg.sideMode === 'playlist' ? 'playlist' : cfg.sideMode === 'covers' ? 'covers' : cfg.defaultSideTab;

  const sideHtml = hasSide
    ? `<aside class="vsl-vp-side" data-vsl-vp-side="true" data-active-tab="${escapeHtml(initialTab)}">${
        showTabs
          ? `<div class="vsl-vp-side-tabs" role="tablist" aria-label="Collection view"><button type="button" role="tab" class="vsl-vp-side-tab${initialTab === 'covers' ? ' is-active' : ''}" data-vsl-vp-tab="covers" aria-selected="${initialTab === 'covers' ? 'true' : 'false'}">${escapeHtml(cfg.coverGridTitle || 'Covers')}</button><button type="button" role="tab" class="vsl-vp-side-tab${initialTab === 'playlist' ? ' is-active' : ''}" data-vsl-vp-tab="playlist" aria-selected="${initialTab === 'playlist' ? 'true' : 'false'}">${escapeHtml(cfg.playlistTitle || 'Playlist')} <span class="vsl-vp-tab-count">${tracks.length}</span></button></div>`
          : ''
      }${
        showCovers
          ? `<div class="vsl-vp-covers-pane${cfg.sideMode === 'switchable' && initialTab !== 'covers' ? ' is-hidden' : ''}" data-vsl-vp-pane="covers"><div class="vsl-vp-covers-stage" data-vsl-vp-covers-stage="true"><div class="vsl-vp-cover-grid" data-vsl-vp-cover-grid="true">${coverCardsHtml}</div><button type="button" class="vsl-vp-cover-showcase" data-vsl-vp-showcase="true" aria-label="Return cover to grid" hidden><span class="vsl-vp-showcase-art"><img data-vsl-vp-showcase-img="true" src="${escapeHtml(activeSerialized.coverUrl)}" alt="${escapeHtml(activeSerialized.title)}" /></span><span class="vsl-vp-showcase-meta"><strong class="vsl-vp-showcase-title" data-vsl-vp-showcase-title="true">${escapeHtml(activeSerialized.title)}</strong><small class="vsl-vp-showcase-cap" data-vsl-vp-showcase-cap="true">${escapeHtml(activeSerialized.caption || 'Current cover')}</small></span></button></div></div>`
          : ''
      }${
        showPlaylist
          ? `<div class="vsl-vp-playlist-pane${cfg.sideMode === 'switchable' && initialTab !== 'playlist' ? ' is-hidden' : ''}" data-vsl-vp-pane="playlist"><div class="vsl-vp-pl-shell"><div class="vsl-vp-pl-viewport" data-vsl-vp-pl-viewport="true">${playlistRowsHtml}</div><div class="vsl-vp-rail" data-vsl-vp-rail="true" aria-label="Playlist scroll rail"><div class="vsl-vp-rail-count" data-vsl-vp-rail-count="true">01/${String(tracks.length).padStart(2, '0')}</div><div class="vsl-vp-rail-track" data-vsl-vp-rail-track="true"><div class="vsl-vp-rail-dots">${railTicksHtml}</div><div class="vsl-vp-rail-thumb" data-vsl-vp-rail-thumb="true"></div></div></div></div></div>`
          : ''
      }</aside>`
    : '';

  const styleVars = [
    `--vsl-vp-bg:${cfg.transparentBackground ? 'transparent' : cfg.surfaceColor}`,
    `--vsl-vp-ink:${cfg.inkColor}`,
    `--vsl-vp-muted:${cfg.mutedColor}`,
    `--vsl-vp-accent:${cfg.accentColor}`,
    `--vsl-vp-wave-played:${cfg.waveformPlayedColor}`,
    `--vsl-vp-wave-idle:${cfg.waveformIdleColor}`,
    `--vsl-vp-play-bg:${cfg.playButtonBg}`,
    `--vsl-vp-play-ink:${cfg.playButtonInk}`,
    `--vsl-vp-serif:${cfg.serifFont}`,
    `--vsl-vp-radius:${cfg.fullWidth ? 0 : cfg.borderRadiusPx}px`,
    `--vsl-vp-trans-ms:${cfg.transitionDurationMs}ms`,
    `--vsl-vp-spin-s:${spinSec}s`,
    `--vsl-vp-sheen:${cfg.vinylReflectionIntensity.toFixed(2)}`,
    `--vsl-vp-vinyl-color:${active.vinylColor || '#111111'}`,
    `--vsl-vp-tt-strobe:${ttStrobe}`,
    `--vsl-vp-tt-power:${ttPowerLed}`,
    `--vsl-vp-arm-track:0deg`,
  ].join(';');

  const safeJson = JSON.stringify(serializedTracks)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  const expandIconSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>`;
  const fullscreenIconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>`;
  const prevIconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="5" width="2.6" height="14" rx="1"/><polygon points="20,5 8.5,12 20,19"/></svg>`;
  const nextIconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="4,5 15.5,12 4,19"/><rect x="17.4" y="5" width="2.6" height="14" rx="1"/></svg>`;
  const playIconSvg = `<svg class="vsl-vp-ico-play" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="7,4.5 20.5,12 7,19.5"/></svg>`;
  const pauseIconSvg = `<svg class="vsl-vp-ico-pause" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.2"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2"/></svg>`;

  const ttUid = `tt_${active.id.replace(/[^a-zA-Z0-9]/g, '')}_${ttFinish.slice(0, 3)}`;
  const { chassisSvg, tonearmSvg } = renderTurntableDeckSvg(cfg, ttUid);

  const stageHtml =
    deckMode === 'turntable'
      ? `<div class="vsl-vp-stage vsl-vp-stage-turntable">
          <div class="vsl-vp-tt-unit vsl-vp-tt-finish-${escapeHtml(ttFinish)}" data-vsl-vp-turntable="true" data-rpm="${is45Rpm ? '45' : '33'}">
            ${chassisSvg}
            <div class="vsl-vp-tt-platter-slot">
              <div class="vsl-vp-tt-disc vsl-vp-deck-ghost" data-vsl-vp-ghost="true" aria-hidden="true">
                <div class="vsl-vp-vinyl">
                  <div class="vsl-vp-vinyl-grooves"></div>
                  <div class="vsl-vp-vinyl-sheen"></div>
                  <div class="vsl-vp-label" data-vsl-vp-ghost-label="true"></div>
                </div>
              </div>
              <div class="vsl-vp-tt-disc vsl-vp-deck-live" data-vsl-vp-deck="true">
                <div class="vsl-vp-vinyl" data-vsl-vp-vinyl="true">
                  <div class="vsl-vp-vinyl-grooves"></div>
                  <div class="vsl-vp-vinyl-sheen"></div>
                  <div class="vsl-vp-label" data-vsl-vp-label="true">${activeSerialized.labelSvg}</div>
                </div>
              </div>
            </div>
            ${tonearmSvg}
            ${
              cfg.turntableShowControls !== false
                ? `<button type="button" class="vsl-vp-tt-startstop" data-vsl-vp-tt-startstop="true" aria-label="Start or stop turntable platter" title="Start / Stop"></button>
                   <div class="vsl-vp-tt-pitch-wrap" title="Pitch / Tempo control">
                     <input type="range" class="vsl-vp-tt-pitch" data-vsl-vp-tt-pitch="true" min="-8" max="8" step="0.5" value="0" aria-label="Turntable pitch speed" />
                   </div>
                   <button type="button" class="vsl-vp-tt-rpm-knob${is45Rpm ? ' is-45' : ''}" data-vsl-vp-tt-rpm="true" aria-label="Toggle 33 or 45 RPM speed" title="Toggle 33⅓ / 45 RPM"><span class="vsl-vp-tt-rpm-labels"><i>33</i><i>45</i></span><span class="vsl-vp-tt-rpm-dial"></span></button>
                   <button type="button" class="vsl-vp-tt-power" data-vsl-vp-tt-power="true" aria-label="Turntable power switch" title="Power"><span class="vsl-vp-tt-power-led"></span><span class="vsl-vp-tt-power-lbl">POWER</span></button>`
                : ''
            }
          </div>
        </div>`
      : `<div class="vsl-vp-stage">
          <div class="vsl-vp-deck-host" data-vsl-vp-deck-host="true">
            <div class="vsl-vp-deck vsl-vp-deck-ghost" data-vsl-vp-ghost="true" aria-hidden="true">
              <div class="vsl-vp-vinyl-wrap">
                <div class="vsl-vp-vinyl">
                  <div class="vsl-vp-vinyl-grooves"></div>
                  <div class="vsl-vp-vinyl-sheen"></div>
                  <div class="vsl-vp-label" data-vsl-vp-ghost-label="true"></div>
                </div>
              </div>
              <div class="vsl-vp-sleeve">
                <img data-vsl-vp-ghost-img="true" src="${escapeHtml(activeSerialized.coverUrl)}" alt="" />
              </div>
            </div>
            <div class="vsl-vp-deck vsl-vp-deck-live" data-vsl-vp-deck="true">
              <div class="vsl-vp-vinyl-wrap">
                <div class="vsl-vp-vinyl" data-vsl-vp-vinyl="true">
                  <div class="vsl-vp-vinyl-grooves"></div>
                  <div class="vsl-vp-vinyl-sheen"></div>
                  <div class="vsl-vp-label" data-vsl-vp-label="true">${activeSerialized.labelSvg}</div>
                </div>
              </div>
              <div class="vsl-vp-sleeve">
                <img data-vsl-vp-cover="true" src="${escapeHtml(activeSerialized.coverUrl)}" alt="${escapeHtml(activeSerialized.title)}" />
                ${
                  cfg.showCoverExpandBadge
                    ? `<button type="button" class="vsl-vp-sleeve-badge" data-vsl-vp-expand-cover="true" aria-label="View full cover artwork">${expandIconSvg}</button>`
                    : ''
                }
              </div>
            </div>
          </div>
        </div>`;

  return `<section class="vsl-vp-root${cfg.fullWidth ? ' is-full-width' : ''}${cfg.transparentBackground ? ' is-transparent' : ''} vsl-vp-deckmode-${deckMode} vsl-vp-side-${cfg.sidePosition} vsl-vp-mode-${cfg.sideMode} vsl-vp-hl-${cfg.activeTrackHighlight} vsl-vp-tr-${cfg.transitionStyle}" data-vsl-vinyl-player="true" data-deck-mode="${deckMode}" data-base-rpm="${cfg.vinylSpinRpm || 33.3}" data-state="paused" data-active-idx="0" data-transition="${escapeHtml(cfg.transitionStyle)}" data-transition-ms="${cfg.transitionDurationMs}" data-highlight="${escapeHtml(cfg.activeTrackHighlight)}" style="${escapeHtml(styleVars)}"${scrollAttr}>
  <script type="application/json" class="vsl-vp-data">${safeJson}</script>
  <audio class="vsl-vp-audio" data-vsl-vp-audio="true" preload="metadata" src="${escapeHtml(activeSerialized.audioUrl)}"></audio>
  <div class="vsl-vp-layout">
    <div class="vsl-vp-main">
      ${stageHtml}

      <div class="vsl-vp-header-row">
        <div class="vsl-vp-titles">
          <h3 class="vsl-vp-title" data-vsl-vp-title="true">${escapeHtml(activeSerialized.title)}</h3>
          <span class="vsl-vp-subtitle" data-vsl-vp-subtitle="true">${escapeHtml(activeSerialized.subtitle)}</span>
        </div>
        ${
          cfg.showFullscreenButton
            ? `<div class="vsl-vp-actions"><button type="button" class="vsl-vp-icon-btn" data-vsl-vp-fullscreen="true" aria-label="Toggle fullscreen player">${fullscreenIconSvg}</button></div>`
            : ''
        }
      </div>

      <div class="vsl-vp-wave-wrap">
        <div class="vsl-vp-waveform" data-vsl-vp-waveform="true" role="slider" tabindex="0" aria-label="Audio playback position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">${barsHtml}</div>
        <div class="vsl-vp-times">
          <span class="vsl-vp-time-cur" data-vsl-vp-time-cur="true">0:00 / ${escapeHtml(activeSerialized.durationLabel)}</span>
          <span class="vsl-vp-time-rem" data-vsl-vp-time-rem="true">-${escapeHtml(activeSerialized.durationLabel)}</span>
        </div>
      </div>

      <div class="vsl-vp-controls">
        <button type="button" class="vsl-vp-ctrl-btn" data-vsl-vp-prev="true" aria-label="Previous track">${prevIconSvg}</button>
        <button type="button" class="vsl-vp-play-btn" data-vsl-vp-play="true" aria-label="Play track" aria-pressed="false">${playIconSvg}${pauseIconSvg}</button>
        <button type="button" class="vsl-vp-ctrl-btn" data-vsl-vp-next="true" aria-label="Next track">${nextIconSvg}</button>
      </div>
    </div>
    ${sideHtml}
  </div>
</section>`;
}

export function buildVinylPlayerStaticCss(): string {
  return `
/* Extraordinarily Ambitious Vinyl Music Player */
@property --vsl-vp-rb-angle {
  syntax: '<angle>';
  initial-value: 0deg;
  inherits: false;
}
.vsl-vp-root {
  position: relative;
  margin: 2.25rem 0;
  padding: clamp(1.35rem, 3vw, 2.5rem);
  border-radius: var(--vsl-vp-radius, 20px);
  background: var(--vsl-vp-bg, #f8f4ec);
  color: var(--vsl-vp-ink, #151513);
  border: 1px solid color-mix(in srgb, var(--vsl-vp-ink, #151513) 8%, transparent);
  box-shadow: 0 24px 60px -32px rgba(15, 23, 42, 0.18);
  overflow: hidden;
  box-sizing: border-box;
}
.vsl-vp-root.is-transparent {
  background: transparent;
  border-color: transparent;
  box-shadow: none;
}
.vsl-vp-root.is-full-width {
  width: 100vw;
  max-width: 100vw;
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
  border-radius: 0;
  border-left: 0;
  border-right: 0;
}
.vsl-vp-root:fullscreen,
.vsl-vp-root:-webkit-full-screen {
  margin: 0;
  width: 100vw;
  height: 100vh;
  border-radius: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--vsl-vp-bg, #f8f4ec);
  overflow-y: auto;
}
.vsl-vp-root.is-transparent:fullscreen {
  background: #f8f4ec;
}
.vsl-vp-audio { display: none; }
.vsl-vp-layout {
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 1.32fr) minmax(270px, 0.88fr);
  gap: clamp(1.4rem, 3vw, 2.75rem);
  align-items: center;
}
.vsl-vp-mode-none .vsl-vp-layout {
  grid-template-columns: minmax(0, 1fr);
  max-width: 720px;
}
.vsl-vp-side-left .vsl-vp-layout {
  grid-template-columns: minmax(270px, 0.88fr) minmax(0, 1.32fr);
}
.vsl-vp-side-left .vsl-vp-main { order: 2; }
.vsl-vp-side-left .vsl-vp-side { order: 1; }

.vsl-vp-main {
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
  min-width: 0;
}

/* Vinyl + Album Cover Stage */
.vsl-vp-stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.6rem 0 0.9rem;
  min-height: clamp(235px, 28vw, 350px);
  perspective: 1200px;
}
.vsl-vp-deck-host {
  position: relative;
  width: clamp(280px, 48vw, 468px);
  height: clamp(210px, 27vw, 316px);
}
.vsl-vp-deck {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 2%;
  will-change: transform, opacity;
}
.vsl-vp-deck-ghost {
  opacity: 0;
  pointer-events: none;
  z-index: 1;
}
.vsl-vp-deck-live {
  z-index: 2;
}
.vsl-vp-sleeve {
  position: relative;
  z-index: 3;
  width: clamp(190px, 24vw, 296px);
  aspect-ratio: 1 / 1;
  border-radius: 3px;
  overflow: hidden;
  background: #1a1a1a;
  box-shadow:
    0 24px 48px -14px rgba(15, 23, 42, 0.42),
    0 8px 18px -6px rgba(15, 23, 42, 0.22),
    inset 0 0 0 1px rgba(255, 255, 255, 0.14);
  flex-shrink: 0;
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.55s ease;
}
.vsl-vp-sleeve::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(125deg, rgba(255,255,255,0.14) 0%, transparent 32%, transparent 74%, rgba(0,0,0,0.16) 100%);
  pointer-events: none;
}
.vsl-vp-sleeve img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.vsl-vp-sleeve-badge {
  position: absolute;
  right: 10px;
  bottom: 10px;
  z-index: 4;
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: rgba(15, 23, 42, 0.56);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.2s ease, background-color 0.2s ease;
}
.vsl-vp-sleeve-badge:hover {
  transform: scale(1.08);
  background: rgba(15, 23, 42, 0.85);
}

/* Realistic Grooved Vinyl Disc + Light Reflection + Slide-Out Play Motion */
.vsl-vp-vinyl-wrap {
  position: absolute;
  z-index: 2;
  top: 50%;
  left: 2%;
  width: clamp(184px, 23.2vw, 286px);
  aspect-ratio: 1 / 1;
  transform: translate3d(26%, -50%, 0) scale(0.975);
  transition: transform 0.78s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}
.vsl-vp-root[data-state="playing"] .vsl-vp-deck-live .vsl-vp-vinyl-wrap {
  transform: translate3d(62%, -50%, 0) scale(1);
}
.vsl-vp-vinyl {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: radial-gradient(circle at center, #08080a 0%, var(--vsl-vp-vinyl-color, #111111) 66%, #050507 100%);
  box-shadow:
    0 20px 38px -12px rgba(0, 0, 0, 0.45),
    inset 0 0 0 1.5px rgba(255, 255, 255, 0.16),
    inset 0 0 0 5px rgba(0, 0, 0, 0.85);
  overflow: hidden;
  animation: vslVpSpin var(--vsl-vp-spin-s, 1.8s) linear infinite;
  animation-play-state: paused;
  will-change: transform;
}
.vsl-vp-root[data-state="playing"] .vsl-vp-deck-live .vsl-vp-vinyl {
  animation-play-state: running;
}
.vsl-vp-vinyl-grooves {
  position: absolute;
  inset: 2.5%;
  border-radius: 50%;
  background: repeating-radial-gradient(
    circle at center,
    rgba(255, 255, 255, 0.065) 0px,
    rgba(255, 255, 255, 0.065) 0.9px,
    rgba(0, 0, 0, 0) 1.4px,
    rgba(0, 0, 0, 0) 3.4px
  );
  opacity: 0.92;
  pointer-events: none;
}
.vsl-vp-vinyl-sheen {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: conic-gradient(
    from 18deg,
    rgba(255, 255, 255, 0) 0deg,
    rgba(255, 255, 255, calc(0.28 * var(--vsl-vp-sheen, 0.85))) 22deg,
    rgba(255, 250, 236, calc(0.42 * var(--vsl-vp-sheen, 0.85))) 34deg,
    rgba(255, 255, 255, 0) 64deg,
    rgba(255, 255, 255, 0) 170deg,
    rgba(255, 255, 255, calc(0.22 * var(--vsl-vp-sheen, 0.85))) 202deg,
    rgba(255, 250, 236, calc(0.36 * var(--vsl-vp-sheen, 0.85))) 216deg,
    rgba(255, 255, 255, 0) 248deg,
    rgba(255, 255, 255, 0) 360deg
  );
  mix-blend-mode: screen;
  pointer-events: none;
  animation: vslVpSheenSweep 3.4s ease-in-out infinite alternate;
  animation-play-state: paused;
}
.vsl-vp-root[data-state="playing"] .vsl-vp-deck-live .vsl-vp-vinyl-sheen {
  animation-play-state: running;
}
.vsl-vp-label {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 37%;
  height: 37%;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  overflow: hidden;
  box-shadow:
    0 0 0 2px rgba(0, 0, 0, 0.7),
    0 0 10px rgba(0, 0, 0, 0.45);
}
.vsl-vp-label-svg {
  display: block;
  width: 100%;
  height: 100%;
}
@keyframes vslVpSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@keyframes vslVpSheenSweep {
  0% { transform: rotate(-18deg) scale(1); opacity: 0.72; }
  50% { transform: rotate(8deg) scale(1.02); opacity: 1; }
  100% { transform: rotate(26deg) scale(1); opacity: 0.78; }
}

/* Customizable Track-Change Animations (old cover+record out, new cover+record in) */
.vsl-vp-tr-slide-eject .vsl-vp-deck-ghost.is-exiting-next {
  animation: vslVpSlideOutLeft var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
.vsl-vp-tr-slide-eject .vsl-vp-deck-live.is-entering-next {
  animation: vslVpSlideInRight var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.vsl-vp-tr-slide-eject .vsl-vp-deck-ghost.is-exiting-prev {
  animation: vslVpSlideOutRight var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
.vsl-vp-tr-slide-eject .vsl-vp-deck-live.is-entering-prev {
  animation: vslVpSlideInLeft var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.vsl-vp-tr-vertical-lift .vsl-vp-deck-ghost.is-exiting-next,
.vsl-vp-tr-vertical-lift .vsl-vp-deck-ghost.is-exiting-prev {
  animation: vslVpLiftOut var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
.vsl-vp-tr-vertical-lift .vsl-vp-deck-live.is-entering-next,
.vsl-vp-tr-vertical-lift .vsl-vp-deck-live.is-entering-prev {
  animation: vslVpLiftIn var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.vsl-vp-tr-vinyl-glide .vsl-vp-deck-ghost.is-exiting-next,
.vsl-vp-tr-vinyl-glide .vsl-vp-deck-ghost.is-exiting-prev {
  animation: vslVpGlideOut var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
.vsl-vp-tr-vinyl-glide .vsl-vp-deck-live.is-entering-next,
.vsl-vp-tr-vinyl-glide .vsl-vp-deck-live.is-entering-prev {
  animation: vslVpGlideIn var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.vsl-vp-tr-turntable-flip .vsl-vp-deck-ghost.is-exiting-next,
.vsl-vp-tr-turntable-flip .vsl-vp-deck-ghost.is-exiting-prev {
  animation: vslVpFlipOut var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
.vsl-vp-tr-turntable-flip .vsl-vp-deck-live.is-entering-next,
.vsl-vp-tr-turntable-flip .vsl-vp-deck-live.is-entering-prev {
  animation: vslVpFlipIn var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.vsl-vp-tr-crossfade-drift .vsl-vp-deck-ghost.is-exiting-next,
.vsl-vp-tr-crossfade-drift .vsl-vp-deck-ghost.is-exiting-prev {
  animation: vslVpDriftOut var(--vsl-vp-trans-ms, 620ms) ease forwards;
}
.vsl-vp-tr-crossfade-drift .vsl-vp-deck-live.is-entering-next,
.vsl-vp-tr-crossfade-drift .vsl-vp-deck-live.is-entering-prev {
  animation: vslVpDriftIn var(--vsl-vp-trans-ms, 620ms) cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@keyframes vslVpSlideOutLeft {
  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
  100% { opacity: 0; transform: translate3d(-44%, 6px, 0) rotate(-3.5deg) scale(0.92); }
}
@keyframes vslVpSlideInRight {
  0% { opacity: 0; transform: translate3d(40%, -6px, 0) rotate(3deg) scale(0.93); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
}
@keyframes vslVpSlideOutRight {
  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
  100% { opacity: 0; transform: translate3d(44%, 6px, 0) rotate(3.5deg) scale(0.92); }
}
@keyframes vslVpSlideInLeft {
  0% { opacity: 0; transform: translate3d(-40%, -6px, 0) rotate(-3deg) scale(0.93); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
}
@keyframes vslVpLiftOut {
  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
  100% { opacity: 0; transform: translate3d(0, 38%, 0) scale(0.88); }
}
@keyframes vslVpLiftIn {
  0% { opacity: 0; transform: translate3d(0, -34%, 0) scale(0.92); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes vslVpGlideOut {
  0% { opacity: 1; transform: translate3d(0, 0, 0) skewX(0deg); }
  100% { opacity: 0; transform: translate3d(-55%, 0, 0) skewX(4deg) scale(0.94); }
}
@keyframes vslVpGlideIn {
  0% { opacity: 0; transform: translate3d(55%, 0, 0) skewX(-4deg) scale(0.94); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) skewX(0deg) scale(1); }
}
@keyframes vslVpFlipOut {
  0% { opacity: 1; transform: rotateY(0deg) scale(1); }
  100% { opacity: 0; transform: rotateY(-58deg) translateX(-18%) scale(0.9); }
}
@keyframes vslVpFlipIn {
  0% { opacity: 0; transform: rotateY(58deg) translateX(18%) scale(0.9); }
  100% { opacity: 1; transform: rotateY(0deg) scale(1); }
}
@keyframes vslVpDriftOut {
  0% { opacity: 1; transform: scale(1); filter: blur(0px); }
  100% { opacity: 0; transform: scale(1.06); filter: blur(6px); }
}
@keyframes vslVpDriftIn {
  0% { opacity: 0; transform: scale(0.93); filter: blur(6px); }
  100% { opacity: 1; transform: scale(1); filter: blur(0px); }
}

/* Title Row (Italic Editorial Serif + Fullscreen only — NO download button) */
.vsl-vp-header-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
}
.vsl-vp-titles {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.75rem;
  min-width: 0;
}
.vsl-vp-title {
  margin: 0;
  font-family: var(--vsl-vp-serif, Georgia, serif);
  font-style: italic;
  font-weight: 500;
  font-size: clamp(1.85rem, 3.2vw, 2.75rem);
  line-height: 1.05;
  letter-spacing: -0.02em;
  color: var(--vsl-vp-ink, #151513);
}
.vsl-vp-subtitle {
  font-family: var(--vsl-vp-serif, Georgia, serif);
  font-style: italic;
  font-size: clamp(0.95rem, 1.3vw, 1.12rem);
  color: var(--vsl-vp-ink, #151513);
  opacity: 0.78;
}
.vsl-vp-actions {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  flex-shrink: 0;
}
.vsl-vp-icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--vsl-vp-ink, #151513);
  opacity: 0.78;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: opacity 0.16s ease, background-color 0.16s ease, transform 0.16s ease;
}
.vsl-vp-icon-btn:hover {
  opacity: 1;
  background: color-mix(in srgb, var(--vsl-vp-ink, #151513) 7%, transparent);
  transform: scale(1.05);
}

/* Interactive Vertical-Bar Waveform Scrubber */
.vsl-vp-wave-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}
.vsl-vp-waveform {
  position: relative;
  width: 100%;
  max-width: 100%;
  height: 46px;
  display: flex;
  align-items: center;
  gap: 2.2px;
  overflow: hidden;
  cursor: pointer;
  user-select: none;
  touch-action: none;
}
.vsl-vp-bar {
  flex: 1 1 0;
  min-width: 1px;
  border-radius: 999px;
  background: var(--vsl-vp-wave-idle, #c9c5bc);
  transition: background-color 0.12s ease, transform 0.18s ease;
}
.vsl-vp-bar.is-played {
  background: var(--vsl-vp-wave-played, #2046e8);
}
.vsl-vp-waveform:hover .vsl-vp-bar.is-played {
  filter: brightness(1.08);
}
.vsl-vp-times {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.82rem;
  font-variant-numeric: tabular-nums;
  color: var(--vsl-vp-muted, #6b675f);
  letter-spacing: 0.01em;
}

/* Transport Controls */
.vsl-vp-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2rem;
  padding-top: 0.25rem;
}
.vsl-vp-ctrl-btn {
  width: 40px;
  height: 40px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--vsl-vp-ink, #151513);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.18s ease, background-color 0.18s ease;
}
.vsl-vp-ctrl-btn:hover {
  background: color-mix(in srgb, var(--vsl-vp-ink, #151513) 8%, transparent);
  transform: scale(1.08);
}
.vsl-vp-play-btn {
  width: 58px;
  height: 58px;
  border-radius: 999px;
  border: none;
  background: var(--vsl-vp-play-bg, #151513);
  color: var(--vsl-vp-play-ink, #ffffff);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 12px 26px -10px rgba(15, 23, 42, 0.45);
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease;
}
.vsl-vp-play-btn:hover {
  transform: scale(1.07);
  box-shadow: 0 16px 32px -10px rgba(15, 23, 42, 0.52);
}
.vsl-vp-play-btn:active { transform: scale(0.96); }
.vsl-vp-ico-pause { display: none; }
.vsl-vp-root[data-state="playing"] .vsl-vp-ico-play { display: none; }
.vsl-vp-root[data-state="playing"] .vsl-vp-ico-pause { display: block; }

/* Side Panel: Switchable Tabs + 3-per-Row Cover Group + Rise-Up Full Cover + Playlist + Magnetic Rail */
.vsl-vp-side {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  min-width: 0;
}
.vsl-vp-side-tabs {
  display: inline-flex;
  align-self: flex-start;
  padding: 3px;
  border-radius: 11px;
  background: color-mix(in srgb, var(--vsl-vp-ink, #151513) 6%, transparent);
  gap: 3px;
}
.vsl-vp-side-tab {
  border: none;
  background: transparent;
  color: var(--vsl-vp-muted, #6b675f);
  font-size: 0.76rem;
  font-weight: 600;
  padding: 0.42rem 0.85rem;
  border-radius: 8px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}
.vsl-vp-side-tab.is-active {
  background: color-mix(in srgb, var(--vsl-vp-bg, #f8f4ec) 92%, #ffffff);
  color: var(--vsl-vp-ink, #151513);
  box-shadow: 0 2px 8px -2px rgba(15, 23, 42, 0.14);
}
.vsl-vp-tab-count {
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.72;
}
.vsl-vp-covers-pane.is-hidden,
.vsl-vp-playlist-pane.is-hidden {
  display: none;
}

/* 3-per-Row Cover Group + Animated Rise-Up Showcase */
.vsl-vp-covers-stage {
  position: relative;
  min-height: 290px;
}
.vsl-vp-cover-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  transition: opacity 0.36s ease, transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), filter 0.36s ease;
}
.vsl-vp-covers-stage.is-expanded .vsl-vp-cover-grid {
  opacity: 0;
  transform: scale(0.94);
  filter: blur(4px);
  pointer-events: none;
}
.vsl-vp-cover-tile {
  position: relative;
  padding: 2.5px;
  border: none;
  background: transparent;
  border-radius: 10px;
  cursor: pointer;
  aspect-ratio: 1 / 1;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease;
}
.vsl-vp-cover-tile:hover {
  transform: translateY(-4px) scale(1.03);
  z-index: 2;
}
.vsl-vp-cover-frame {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 8px;
  overflow: hidden;
  background: #18181b;
}
.vsl-vp-cover-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.vsl-vp-cover-tile:hover .vsl-vp-cover-frame img {
  transform: scale(1.06);
}
.vsl-vp-cover-tint {
  position: absolute;
  inset: 0;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  pointer-events: none;
}

/* Rise-Up Enlarged Full Cover View (matching Reference Picture 2) */
.vsl-vp-cover-showcase {
  position: absolute;
  inset: 0;
  z-index: 6;
  width: 100%;
  padding: 0;
  border: none;
  background: transparent;
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 0.72rem;
  transform-origin: center center;
  will-change: transform, opacity;
}
.vsl-vp-cover-showcase[hidden] {
  display: none;
}
.vsl-vp-showcase-art {
  display: block;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 10px;
  overflow: hidden;
  box-shadow:
    0 24px 48px -14px rgba(15, 23, 42, 0.38),
    0 8px 18px -6px rgba(15, 23, 42, 0.18);
  background: #151513;
}
.vsl-vp-showcase-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.vsl-vp-showcase-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 2px;
}
.vsl-vp-showcase-title {
  font-family: var(--vsl-vp-serif, Georgia, serif);
  font-style: italic;
  font-weight: 500;
  font-size: 1.38rem;
  line-height: 1.15;
  color: var(--vsl-vp-ink, #151513);
}
.vsl-vp-showcase-cap {
  font-size: 0.78rem;
  color: var(--vsl-vp-muted, #6b675f);
}

/* Playlist Panel (Reference Picture 3) + Custom Magnetic Scroll Rail */
.vsl-vp-pl-shell {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 34px;
  gap: 10px;
  align-items: stretch;
  height: 332px;
}
.vsl-vp-pl-viewport {
  position: relative;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 6px 6px 10px;
  scrollbar-width: none;
  -ms-overflow-style: none;
  scroll-behavior: smooth;
  mask-image: linear-gradient(to bottom, transparent 0%, #000 5%, #000 94%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 5%, #000 94%, transparent 100%);
}
.vsl-vp-pl-viewport::-webkit-scrollbar { display: none; }

.vsl-vp-pl-item {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 8px 10px;
  border-radius: 12px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--vsl-vp-ink, #151513);
  text-align: left;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.22s ease, box-shadow 0.26s ease;
}
.vsl-vp-pl-item:hover {
  background: color-mix(in srgb, var(--vsl-vp-ink, #151513) 4.5%, transparent);
  transform: translateX(2px);
}
.vsl-vp-pl-thumb {
  width: 52px;
  height: 52px;
  border-radius: 6px;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: 0 6px 14px -6px rgba(15, 23, 42, 0.34);
  background: #18181b;
}
.vsl-vp-pl-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.vsl-vp-pl-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}
.vsl-vp-pl-title {
  font-family: var(--vsl-vp-serif, Georgia, serif);
  font-style: italic;
  font-weight: 500;
  font-size: 1.18rem;
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--vsl-vp-ink, #151513);
  transition: color 0.18s ease;
}
.vsl-vp-pl-item.is-active .vsl-vp-pl-title {
  color: var(--vsl-vp-accent, #2046e8);
}
.vsl-vp-pl-sub {
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
  color: var(--vsl-vp-muted, #6b675f);
}
.vsl-vp-pl-eq {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 14px;
  opacity: 0;
  transition: opacity 0.2s ease;
}
.vsl-vp-pl-item.is-active .vsl-vp-pl-eq { opacity: 0.9; }
.vsl-vp-pl-eq i {
  display: block;
  width: 2.5px;
  height: 5px;
  border-radius: 99px;
  background: var(--vsl-vp-accent, #2046e8);
}
.vsl-vp-root[data-state="playing"] .vsl-vp-pl-item.is-active .vsl-vp-pl-eq i:nth-child(1) {
  animation: vslVpEq 0.7s ease-in-out infinite alternate;
}
.vsl-vp-root[data-state="playing"] .vsl-vp-pl-item.is-active .vsl-vp-pl-eq i:nth-child(2) {
  animation: vslVpEq 0.55s ease-in-out 0.15s infinite alternate;
}
.vsl-vp-root[data-state="playing"] .vsl-vp-pl-item.is-active .vsl-vp-pl-eq i:nth-child(3) {
  animation: vslVpEq 0.8s ease-in-out 0.28s infinite alternate;
}
@keyframes vslVpEq {
  from { height: 4px; }
  to { height: 14px; }
}

/* Active Track Highlight Options: Shadow, Animated Rainbow Border, Both, Minimal */
.vsl-vp-hl-shadow .vsl-vp-pl-item.is-active,
.vsl-vp-hl-both .vsl-vp-pl-item.is-active {
  background: color-mix(in srgb, var(--vsl-vp-bg, #f8f4ec) 88%, #ffffff);
  box-shadow:
    0 14px 30px -12px rgba(15, 23, 42, 0.24),
    0 4px 12px -4px rgba(15, 23, 42, 0.12);
}
.vsl-vp-hl-shadow .vsl-vp-cover-tile.is-active,
.vsl-vp-hl-both .vsl-vp-cover-tile.is-active {
  box-shadow:
    0 14px 28px -8px rgba(15, 23, 42, 0.36),
    0 0 0 2px var(--vsl-vp-accent, #2046e8);
}
.vsl-vp-hl-minimal .vsl-vp-pl-item.is-active {
  background: color-mix(in srgb, var(--vsl-vp-accent, #2046e8) 7%, transparent);
}
.vsl-vp-hl-minimal .vsl-vp-cover-tile.is-active {
  box-shadow: 0 0 0 2px var(--vsl-vp-accent, #2046e8);
}

.vsl-vp-hl-rainbow .vsl-vp-pl-item.is-active,
.vsl-vp-hl-both .vsl-vp-pl-item.is-active,
.vsl-vp-hl-rainbow .vsl-vp-cover-tile.is-active,
.vsl-vp-hl-both .vsl-vp-cover-tile.is-active {
  border-color: transparent;
}
.vsl-vp-hl-rainbow .vsl-vp-pl-item.is-active::before,
.vsl-vp-hl-both .vsl-vp-pl-item.is-active::before,
.vsl-vp-hl-rainbow .vsl-vp-cover-tile.is-active::before,
.vsl-vp-hl-both .vsl-vp-cover-tile.is-active::before {
  content: '';
  position: absolute;
  inset: -1.5px;
  border-radius: inherit;
  padding: 2.2px;
  background: conic-gradient(
    from var(--vsl-vp-rb-angle, 0deg),
    #ff3b30,
    #ff9500,
    #ffcc00,
    #34c759,
    #00c7be,
    #2046e8,
    #af52de,
    #ff2d55,
    #ff3b30
  );
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
  animation: vslVpRainbowSpin 3.2s linear infinite;
}
@keyframes vslVpRainbowSpin {
  0% { --vsl-vp-rb-angle: 0deg; filter: hue-rotate(0deg); }
  100% { --vsl-vp-rb-angle: 360deg; filter: hue-rotate(360deg); }
}

/* Elegant Custom Magnetic Scroll Rail (replaces raw scrollbar/slider) */
.vsl-vp-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  user-select: none;
  touch-action: none;
}
.vsl-vp-rail-count {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.64rem;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
  color: var(--vsl-vp-muted, #6b675f);
  white-space: nowrap;
}
.vsl-vp-rail-track {
  position: relative;
  flex: 1;
  width: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: ns-resize;
}
.vsl-vp-rail-track::before {
  content: '';
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 50%;
  width: 1.5px;
  transform: translateX(-50%);
  border-radius: 99px;
  background: color-mix(in srgb, var(--vsl-vp-ink, #151513) 14%, transparent);
}
.vsl-vp-rail-dots {
  position: relative;
  z-index: 2;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  box-sizing: border-box;
}
.vsl-vp-rail-dot {
  width: 6px;
  height: 6px;
  padding: 0;
  border-radius: 999px;
  border: none;
  background: color-mix(in srgb, var(--vsl-vp-ink, #151513) 26%, transparent);
  cursor: pointer;
  transition: transform 0.2s ease, background-color 0.2s ease;
}
.vsl-vp-rail-dot:hover {
  transform: scale(1.45);
  background: var(--vsl-vp-accent, #2046e8);
}
.vsl-vp-rail-dot.is-active {
  background: var(--vsl-vp-accent, #2046e8);
  transform: scale(1.35);
}
.vsl-vp-rail-thumb {
  position: absolute;
  left: 50%;
  top: 0;
  width: 8px;
  height: 44px;
  transform: translate3d(-50%, 0, 0);
  border-radius: 999px;
  background: var(--vsl-vp-accent, #2046e8);
  box-shadow: 0 6px 14px -4px color-mix(in srgb, var(--vsl-vp-accent, #2046e8) 65%, transparent);
  pointer-events: none;
  opacity: 0.92;
  transition: width 0.16s ease, opacity 0.16s ease;
  z-index: 1;
}
.vsl-vp-rail-track:hover .vsl-vp-rail-thumb,
.vsl-vp-rail-track.is-dragging .vsl-vp-rail-thumb {
  width: 10px;
  opacity: 1;
}

/* === DIRECT-DRIVE TURNTABLE DECK MODE (Moving Tonearm + Spinning Platter) === */
.vsl-vp-stage-turntable {
  padding: 0.45rem 0 0.7rem;
  min-height: clamp(255px, 34vw, 396px);
}
.vsl-vp-tt-unit {
  position: relative;
  width: min(100%, 456px);
  aspect-ratio: 460 / 380;
  border-radius: 22px;
  box-shadow:
    0 28px 56px -18px rgba(0, 0, 0, 0.56),
    0 10px 22px -8px rgba(0, 0, 0, 0.34);
  user-select: none;
}
.vsl-vp-tt-chassis-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 1;
}
.vsl-vp-tt-strobe-dots {
  transform-origin: 188px 190px;
  animation: vslVpSpin calc(var(--vsl-vp-spin-s, 1.8s) * 1.15) linear infinite;
  animation-play-state: paused;
}
.vsl-vp-root[data-state="playing"] .vsl-vp-tt-strobe-dots {
  animation-play-state: running;
}
.vsl-vp-tt-strobe-beam {
  opacity: 0.32;
  transition: opacity 0.35s ease;
}
.vsl-vp-root[data-state="playing"] .vsl-vp-tt-strobe-beam {
  opacity: 1;
  animation: vslVpStrobePulse 0.9s ease-in-out infinite alternate;
}
@keyframes vslVpStrobePulse {
  0% { opacity: 0.78; }
  100% { opacity: 1; }
}
.vsl-vp-tt-platter-slot {
  position: absolute;
  left: 11.74%;
  top: 14.74%;
  width: 58.26%;
  height: 70.52%;
  z-index: 2;
  pointer-events: none;
}
.vsl-vp-tt-disc {
  position: absolute;
  inset: 0;
  will-change: transform, opacity;
}
.vsl-vp-tt-disc .vsl-vp-vinyl {
  width: 100%;
  height: 100%;
  box-shadow:
    0 0 0 2px rgba(0, 0, 0, 0.8),
    inset 0 0 0 1.5px rgba(255, 255, 255, 0.14),
    inset 0 0 18px rgba(0, 0, 0, 0.72);
}
.vsl-vp-tt-arm-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 4;
  pointer-events: none;
  filter: drop-shadow(0 8px 12px rgba(0, 0, 0, 0.42));
}
.vsl-vp-tt-arm-pivot {
  transform-box: view-box;
  transform-origin: 364px 96px;
  transform: rotate(-23deg);
  transition: transform 0.86s cubic-bezier(0.22, 1, 0.36, 1);
}
.vsl-vp-root[data-state="playing"] .vsl-vp-tt-arm-pivot {
  transform: rotate(calc(2deg + var(--vsl-vp-arm-track, 0deg)));
}

/* On-deck Hardware Controls */
.vsl-vp-tt-startstop {
  position: absolute;
  left: 11.2%;
  bottom: 11.5%;
  width: 8.6%;
  aspect-ratio: 1 / 1;
  border-radius: 999px;
  z-index: 5;
  border: 2.5px solid #16181d;
  background: radial-gradient(circle at 35% 30%, #f8fafc 0%, #cbd5e1 44%, #64748b 82%, #1e293b 100%);
  box-shadow:
    0 4px 10px rgba(0, 0, 0, 0.45),
    inset 0 1px 2px rgba(255, 255, 255, 0.85),
    0 0 0 2px rgba(255, 255, 255, 0.18);
  cursor: pointer;
  padding: 0;
  transition: transform 0.15s ease, box-shadow 0.25s ease;
}
.vsl-vp-tt-startstop:hover {
  transform: scale(1.06);
}
.vsl-vp-tt-startstop:active {
  transform: scale(0.94);
}
.vsl-vp-root[data-state="playing"] .vsl-vp-tt-startstop {
  box-shadow:
    0 0 0 2px var(--vsl-vp-tt-power, #22c55e),
    0 0 14px color-mix(in srgb, var(--vsl-vp-tt-power, #22c55e) 55%, transparent),
    inset 0 1px 2px rgba(255, 255, 255, 0.9);
}

.vsl-vp-tt-pitch-wrap {
  position: absolute;
  right: 9.2%;
  top: 43%;
  width: 34px;
  height: 24%;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
}
.vsl-vp-tt-pitch {
  -webkit-appearance: none;
  appearance: none;
  width: 84px;
  height: 16px;
  transform: rotate(-90deg);
  background: transparent;
  cursor: ns-resize;
  margin: 0;
}
.vsl-vp-tt-pitch::-webkit-slider-runnable-track {
  height: 5px;
  border-radius: 999px;
  background: linear-gradient(90deg, #111317, #272b33);
  border: 1px solid rgba(255, 255, 255, 0.28);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.8);
}
.vsl-vp-tt-pitch::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 20px;
  margin-top: -8px;
  border-radius: 3px;
  background: linear-gradient(180deg, #f8fafc 0%, #94a3b8 50%, #334155 100%);
  border: 1px solid #0f172a;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.55);
}
.vsl-vp-tt-pitch::-moz-range-track {
  height: 5px;
  border-radius: 999px;
  background: #14171d;
  border: 1px solid rgba(255, 255, 255, 0.28);
}
.vsl-vp-tt-pitch::-moz-range-thumb {
  width: 14px;
  height: 20px;
  border-radius: 3px;
  background: linear-gradient(180deg, #f8fafc 0%, #94a3b8 50%, #334155 100%);
  border: 1px solid #0f172a;
}

.vsl-vp-tt-rpm-knob {
  position: absolute;
  right: 9.6%;
  bottom: 22.8%;
  width: 30px;
  height: 30px;
  border-radius: 999px;
  z-index: 5;
  border: 2px solid #181a1f;
  background: radial-gradient(circle at 35% 30%, #f1f5f9 0%, #9ca3af 55%, #374151 100%);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.48);
  cursor: pointer;
  padding: 0;
}
.vsl-vp-tt-rpm-labels {
  position: absolute;
  top: -13px;
  left: -7px;
  right: -7px;
  display: flex;
  justify-content: space-between;
  font-size: 7.5px;
  font-weight: 700;
  font-family: ui-monospace, monospace;
  font-style: normal;
  color: rgba(255, 255, 255, 0.78);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
  pointer-events: none;
}
.vsl-vp-tt-rpm-labels i { font-style: normal; }
.vsl-vp-tt-rpm-dial {
  position: absolute;
  inset: 3px;
  border-radius: 999px;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  transform: rotate(-36deg);
}
.vsl-vp-tt-rpm-dial::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 50%;
  width: 2px;
  height: 8px;
  transform: translateX(-50%);
  border-radius: 999px;
  background: #111827;
}
.vsl-vp-tt-rpm-knob.is-45 .vsl-vp-tt-rpm-dial {
  transform: rotate(36deg);
}

.vsl-vp-tt-power {
  position: absolute;
  right: 10.6%;
  bottom: 9.2%;
  width: 22px;
  height: 28px;
  border-radius: 4px;
  z-index: 5;
  border: 1.5px solid rgba(255, 255, 255, 0.3);
  background: linear-gradient(180deg, #1b1f26 0%, #090b0f 100%);
  box-shadow: 0 3px 7px rgba(0, 0, 0, 0.52), inset 0 1px 2px rgba(255, 255, 255, 0.14);
  cursor: pointer;
  padding: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
}
.vsl-vp-tt-power-led {
  margin-top: 4px;
  width: 8px;
  height: 5px;
  border-radius: 1.5px;
  background: var(--vsl-vp-tt-power, #22c55e);
  box-shadow: 0 0 8px var(--vsl-vp-tt-power, #22c55e);
  opacity: 0.72;
  transition: opacity 0.25s ease, box-shadow 0.25s ease;
}
.vsl-vp-root[data-state="playing"] .vsl-vp-tt-power-led {
  opacity: 1;
  box-shadow: 0 0 12px var(--vsl-vp-tt-power, #22c55e), 0 0 4px #ffffff;
}
.vsl-vp-tt-power-lbl {
  position: absolute;
  bottom: -12px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 6.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.75);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
  pointer-events: none;
  white-space: nowrap;
}

@media (max-width: 880px) {
  .vsl-vp-layout,
  .vsl-vp-side-left .vsl-vp-layout {
    grid-template-columns: 1fr;
  }
  .vsl-vp-side-left .vsl-vp-main,
  .vsl-vp-side-left .vsl-vp-side {
    order: initial;
  }
  .vsl-vp-deck-host {
    width: min(334px, 88vw);
    height: min(226px, 58vw);
  }
  .vsl-vp-sleeve {
    width: min(200px, 52vw);
  }
  .vsl-vp-vinyl-wrap {
    width: min(194px, 50vw);
  }
  .vsl-vp-root[data-state="playing"] .vsl-vp-deck-live .vsl-vp-vinyl-wrap {
    transform: translate3d(56%, -50%, 0) scale(1);
  }
}
@media (max-width: 640px) {
  .vsl-vp-waveform {
    gap: 2px;
  }
  .vsl-vp-bar:nth-child(odd) {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .vsl-vp-vinyl,
  .vsl-vp-vinyl-sheen,
  .vsl-vp-tt-strobe-dots,
  .vsl-vp-tt-strobe-beam,
  .vsl-vp-hl-rainbow .vsl-vp-pl-item.is-active::before,
  .vsl-vp-hl-both .vsl-vp-pl-item.is-active::before,
  .vsl-vp-hl-rainbow .vsl-vp-cover-tile.is-active::before,
  .vsl-vp-hl-both .vsl-vp-cover-tile.is-active::before {
    animation: none !important;
  }
}
`;
}

export function buildVinylPlayerStaticJs(): string {
  return `
  // Extraordinarily Ambitious Vinyl Music Player Runtime (strict-CSP, zero-CDN)
  document.querySelectorAll('[data-vsl-vinyl-player="true"]').forEach(function(root) {
    if (root.getAttribute('data-vp-init') === '1') return;
    root.setAttribute('data-vp-init', '1');

    var dataEl = root.querySelector('.vsl-vp-data');
    var tracks = [];
    try { tracks = JSON.parse(dataEl ? dataEl.textContent || '[]' : '[]'); } catch (e) { tracks = []; }
    if (!tracks.length) return;

    var audio = root.querySelector('[data-vsl-vp-audio]');
    var deckLive = root.querySelector('[data-vsl-vp-deck]');
    var deckGhost = root.querySelector('[data-vsl-vp-ghost]');
    var coverImg = root.querySelector('[data-vsl-vp-cover]');
    var ghostImg = root.querySelector('[data-vsl-vp-ghost-img]');
    var labelHost = root.querySelector('[data-vsl-vp-label]');
    var ghostLabelHost = root.querySelector('[data-vsl-vp-ghost-label]');
    var titleEl = root.querySelector('[data-vsl-vp-title]');
    var subtitleEl = root.querySelector('[data-vsl-vp-subtitle]');
    var waveEl = root.querySelector('[data-vsl-vp-waveform]');
    var curTimeEl = root.querySelector('[data-vsl-vp-time-cur]');
    var remTimeEl = root.querySelector('[data-vsl-vp-time-rem]');
    var playBtn = root.querySelector('[data-vsl-vp-play]');
    var prevBtn = root.querySelector('[data-vsl-vp-prev]');
    var nextBtn = root.querySelector('[data-vsl-vp-next]');
    var fsBtn = root.querySelector('[data-vsl-vp-fullscreen]');
    var expandBadge = root.querySelector('[data-vsl-vp-expand-cover]');

    var sideEl = root.querySelector('[data-vsl-vp-side]');
    var tabBtns = root.querySelectorAll('[data-vsl-vp-tab]');
    var panes = root.querySelectorAll('[data-vsl-vp-pane]');
    var coversStage = root.querySelector('[data-vsl-vp-covers-stage]');
    var coverGrid = root.querySelector('[data-vsl-vp-cover-grid]');
    var coverTiles = root.querySelectorAll('[data-vsl-vp-cover-idx]');
    var showcaseBtn = root.querySelector('[data-vsl-vp-showcase]');
    var showcaseImg = root.querySelector('[data-vsl-vp-showcase-img]');
    var showcaseTitle = root.querySelector('[data-vsl-vp-showcase-title]');
    var showcaseCap = root.querySelector('[data-vsl-vp-showcase-cap]');

    var plViewport = root.querySelector('[data-vsl-vp-pl-viewport]');
    var plItems = root.querySelectorAll('[data-vsl-vp-pl-idx]');
    var railTrack = root.querySelector('[data-vsl-vp-rail-track]');
    var railThumb = root.querySelector('[data-vsl-vp-rail-thumb]');
    var railCount = root.querySelector('[data-vsl-vp-rail-count]');
    var railDots = root.querySelectorAll('[data-vsl-vp-rail-idx]');

    var activeIdx = 0;
    var isPlaying = false;
    var simTime = 0;
    var simRaf = 0;
    var lastFrameTs = 0;
    var useSimClock = false;
    var expandedCoverIdx = -1;
    var transMs = Math.max(280, Math.min(1200, Number(root.getAttribute('data-transition-ms')) || 620));
    var swapTimer = 0;

    function fmt(sec) {
      if (!isFinite(sec) || sec < 0) sec = 0;
      var t = Math.floor(sec);
      var m = Math.floor(t / 60);
      var s = t % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function getDuration() {
      if (audio && isFinite(audio.duration) && audio.duration > 0.5 && !useSimClock) {
        return audio.duration;
      }
      return (tracks[activeIdx] && tracks[activeIdx].durationSec) || 60;
    }

    function getCurrentTime() {
      if (audio && !useSimClock && isFinite(audio.currentTime)) {
        return audio.currentTime;
      }
      return simTime;
    }

    function updateProgressUi() {
      var dur = getDuration();
      var cur = Math.max(0, Math.min(dur, getCurrentTime()));
      var ratio = dur > 0 ? cur / dur : 0;
      root.style.setProperty('--vsl-vp-arm-track', (ratio * 15).toFixed(2) + 'deg');
      if (waveEl) {
        waveEl.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
        var bars = waveEl.querySelectorAll('.vsl-vp-bar');
        var lit = Math.floor(ratio * bars.length);
        for (var i = 0; i < bars.length; i++) {
          if (i <= lit && cur > 0.02) bars[i].classList.add('is-played');
          else bars[i].classList.remove('is-played');
        }
      }
      if (curTimeEl) curTimeEl.textContent = fmt(cur) + ' / ' + fmt(dur);
      if (remTimeEl) remTimeEl.textContent = '-' + fmt(Math.max(0, dur - cur));
    }

    function rebuildWaveformBars(bars) {
      if (!waveEl || !Array.isArray(bars)) return;
      waveEl.innerHTML = bars.map(function(h, idx) {
        return '<span class="vsl-vp-bar" data-bar-idx="' + idx + '" style="height:' + Math.round(h * 100) + '%"></span>';
      }).join('');
    }

    function setPlayingState(playing) {
      isPlaying = playing;
      root.setAttribute('data-state', playing ? 'playing' : 'paused');
      if (playBtn) {
        playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
        playBtn.setAttribute('aria-label', playing ? 'Pause track' : 'Play track');
      }
      if (playing && useSimClock) {
        lastFrameTs = performance.now();
        if (!simRaf) simRaf = requestAnimationFrame(tickSimClock);
      } else if (!playing && simRaf) {
        cancelAnimationFrame(simRaf);
        simRaf = 0;
      }
    }

    function tickSimClock(ts) {
      if (!isPlaying || !useSimClock) { simRaf = 0; return; }
      var dt = Math.min(0.25, Math.max(0, (ts - lastFrameTs) / 1000));
      lastFrameTs = ts;
      simTime += dt;
      var dur = getDuration();
      if (simTime >= dur) {
        simTime = 0;
        selectTrack((activeIdx + 1) % tracks.length, 1, true);
        return;
      }
      updateProgressUi();
      simRaf = requestAnimationFrame(tickSimClock);
    }

    function playCurrent() {
      var tr = tracks[activeIdx];
      if (!tr) return;
      if (audio && tr.audioUrl) {
        useSimClock = false;
        if (audio.getAttribute('src') !== tr.audioUrl) {
          audio.src = tr.audioUrl;
          audio.load();
        }
        var p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(function() {
            setPlayingState(true);
          }).catch(function() {
            useSimClock = true;
            setPlayingState(true);
          });
        } else {
          setPlayingState(true);
        }
      } else {
        useSimClock = true;
        setPlayingState(true);
      }
    }

    function pauseCurrent() {
      if (audio) {
        try { audio.pause(); } catch (e) {}
      }
      setPlayingState(false);
    }

    function syncActiveMarkers(idx) {
      root.setAttribute('data-active-idx', String(idx));
      coverTiles.forEach(function(btn) {
        var isAct = Number(btn.getAttribute('data-vsl-vp-cover-idx')) === idx;
        btn.classList.toggle('is-active', isAct);
        btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      });
      plItems.forEach(function(btn) {
        var isAct = Number(btn.getAttribute('data-vsl-vp-pl-idx')) === idx;
        btn.classList.toggle('is-active', isAct);
        btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      });
      railDots.forEach(function(dot) {
        var isAct = Number(dot.getAttribute('data-vsl-vp-rail-idx')) === idx;
        dot.classList.toggle('is-active', isAct);
      });
      if (railCount) {
        railCount.textContent = String(idx + 1).padStart(2, '0') + '/' + String(tracks.length).padStart(2, '0');
      }
      var activeRow = root.querySelector('[data-vsl-vp-pl-idx="' + idx + '"]');
      if (activeRow && plViewport) {
        var targetTop = activeRow.offsetTop - plViewport.clientHeight * 0.35;
        plViewport.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      }
    }

    function selectTrack(nextIdx, direction, autoPlay) {
      nextIdx = ((nextIdx % tracks.length) + tracks.length) % tracks.length;
      if (nextIdx === activeIdx && !autoPlay) return;
      var prevTrack = tracks[activeIdx];
      var nextTrack = tracks[nextIdx];
      var dir = direction >= 0 ? 'next' : 'prev';

      if (deckGhost && deckLive && prevTrack && nextIdx !== activeIdx) {
        if (ghostImg) ghostImg.src = prevTrack.coverUrl;
        if (ghostLabelHost) ghostLabelHost.innerHTML = prevTrack.labelSvg;
        deckGhost.classList.remove('is-exiting-next', 'is-exiting-prev');
        deckLive.classList.remove('is-entering-next', 'is-entering-prev');
        void deckGhost.offsetWidth;
        deckGhost.classList.add('is-exiting-' + dir);
        deckLive.classList.add('is-entering-' + dir);
        clearTimeout(swapTimer);
        swapTimer = setTimeout(function() {
          deckGhost.classList.remove('is-exiting-next', 'is-exiting-prev');
          deckLive.classList.remove('is-entering-next', 'is-entering-prev');
        }, transMs + 60);
      }

      activeIdx = nextIdx;
      simTime = 0;
      useSimClock = !nextTrack.audioUrl;
      root.style.setProperty('--vsl-vp-vinyl-color', nextTrack.vinylColor || '#111111');
      if (coverImg) { coverImg.src = nextTrack.coverUrl; coverImg.alt = nextTrack.title; }
      if (labelHost) labelHost.innerHTML = nextTrack.labelSvg;
      if (titleEl) titleEl.textContent = nextTrack.title;
      if (subtitleEl) subtitleEl.textContent = nextTrack.subtitle || '';
      rebuildWaveformBars(nextTrack.bars);
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
        if (nextTrack.audioUrl) {
          audio.src = nextTrack.audioUrl;
          audio.load();
        }
      }
      if (expandedCoverIdx >= 0 && showcaseImg && showcaseTitle && showcaseCap) {
        expandedCoverIdx = nextIdx;
        showcaseImg.src = nextTrack.coverUrl;
        showcaseImg.alt = nextTrack.title;
        showcaseTitle.textContent = nextTrack.title;
        showcaseCap.textContent = nextTrack.caption || 'Current cover';
      }
      syncActiveMarkers(nextIdx);
      updateProgressUi();

      if (autoPlay || isPlaying) {
        playCurrent();
      }
    }

    // Play/Pause & Prev/Next & Turntable Deck Hardware Controls
    if (playBtn) {
      playBtn.addEventListener('click', function() {
        if (isPlaying) pauseCurrent();
        else playCurrent();
      });
    }
    var ttStartStop = root.querySelector('[data-vsl-vp-tt-startstop]');
    var ttPowerBtn = root.querySelector('[data-vsl-vp-tt-power]');
    var ttRpmBtn = root.querySelector('[data-vsl-vp-tt-rpm]');
    var ttPitchInput = root.querySelector('[data-vsl-vp-tt-pitch]');
    var ttBaseRpm = Number(root.getAttribute('data-base-rpm')) || 33.3;
    var ttPitchPct = 0;
    function applyTurntableSpeed() {
      var rate = Math.max(0.85, Math.min(1.18, 1 + ttPitchPct / 100));
      var effectiveRpm = ttBaseRpm * rate;
      root.style.setProperty('--vsl-vp-spin-s', (60 / Math.max(12, effectiveRpm)).toFixed(3) + 's');
      if (audio) {
        try { audio.playbackRate = rate; } catch (e) {}
      }
    }
    if (ttStartStop) {
      ttStartStop.addEventListener('click', function() {
        if (isPlaying) pauseCurrent();
        else playCurrent();
      });
    }
    if (ttPowerBtn) {
      ttPowerBtn.addEventListener('click', function() {
        if (isPlaying) pauseCurrent();
        else playCurrent();
      });
    }
    if (ttRpmBtn) {
      ttRpmBtn.addEventListener('click', function() {
        var now45 = ttBaseRpm < 40;
        ttBaseRpm = now45 ? 45 : 33.3;
        ttRpmBtn.classList.toggle('is-45', now45);
        var ttUnit = root.querySelector('[data-vsl-vp-turntable]');
        if (ttUnit) ttUnit.setAttribute('data-rpm', now45 ? '45' : '33');
        applyTurntableSpeed();
      });
    }
    if (ttPitchInput) {
      ttPitchInput.addEventListener('input', function() {
        ttPitchPct = Number(ttPitchInput.value) || 0;
        applyTurntableSpeed();
      });
    }
    if (prevBtn) {
      prevBtn.addEventListener('click', function() { selectTrack(activeIdx - 1, -1, isPlaying); });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function() { selectTrack(activeIdx + 1, 1, isPlaying); });
    }

    // Audio element events
    if (audio) {
      audio.addEventListener('timeupdate', updateProgressUi);
      audio.addEventListener('loadedmetadata', updateProgressUi);
      audio.addEventListener('ended', function() {
        selectTrack((activeIdx + 1) % tracks.length, 1, true);
      });
      audio.addEventListener('error', function() {
        useSimClock = true;
      });
    }

    // Interactive Waveform Scrubbing (click + drag)
    if (waveEl) {
      var scrubbing = false;
      function scrubFromClientX(clientX) {
        var rect = waveEl.getBoundingClientRect();
        var ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
        var dur = getDuration();
        var target = ratio * dur;
        simTime = target;
        if (audio && !useSimClock && isFinite(audio.duration) && audio.duration > 0) {
          try { audio.currentTime = target; } catch (e) {}
        }
        updateProgressUi();
      }
      waveEl.addEventListener('pointerdown', function(e) {
        scrubbing = true;
        if (waveEl.setPointerCapture) { try { waveEl.setPointerCapture(e.pointerId); } catch (err) {} }
        scrubFromClientX(e.clientX);
      });
      waveEl.addEventListener('pointermove', function(e) {
        if (scrubbing) scrubFromClientX(e.clientX);
      });
      waveEl.addEventListener('pointerup', function() { scrubbing = false; });
      waveEl.addEventListener('pointercancel', function() { scrubbing = false; });
      waveEl.addEventListener('keydown', function(e) {
        var dur = getDuration();
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          var t1 = Math.min(dur, getCurrentTime() + 5);
          simTime = t1;
          if (audio && !useSimClock) audio.currentTime = t1;
          updateProgressUi();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          var t2 = Math.max(0, getCurrentTime() - 5);
          simTime = t2;
          if (audio && !useSimClock) audio.currentTime = t2;
          updateProgressUi();
        }
      });
    }

    // Side Panel Tabs (Covers 3/Row <-> Playlist)
    function setSideTab(tabName) {
      if (!sideEl) return;
      sideEl.setAttribute('data-active-tab', tabName);
      tabBtns.forEach(function(b) {
        var active = b.getAttribute('data-vsl-vp-tab') === tabName;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      panes.forEach(function(p) {
        if (root.classList.contains('vsl-vp-mode-switchable')) {
          p.classList.toggle('is-hidden', p.getAttribute('data-vsl-vp-pane') !== tabName);
        }
      });
      if (tabName === 'playlist') {
        requestAnimationFrame(syncRailThumb);
      }
    }
    tabBtns.forEach(function(b) {
      b.addEventListener('click', function() {
        setSideTab(b.getAttribute('data-vsl-vp-tab') || 'covers');
      });
    });

    // Cover Group 3-per-Row -> Animated Rise-Up Full Cover Showcase & Click-Back Return
    function openCoverShowcase(idx, sourceTile) {
      if (!coversStage || !showcaseBtn || !tracks[idx]) return;
      if (root.classList.contains('vsl-vp-mode-switchable')) setSideTab('covers');
      var tr = tracks[idx];
      expandedCoverIdx = idx;
      if (showcaseImg) { showcaseImg.src = tr.coverUrl; showcaseImg.alt = tr.title; }
      if (showcaseTitle) showcaseTitle.textContent = tr.title;
      if (showcaseCap) showcaseCap.textContent = tr.caption || 'Current cover';

      var fromRect = sourceTile ? sourceTile.getBoundingClientRect() : null;
      showcaseBtn.hidden = false;
      coversStage.classList.add('is-expanded');

      if (fromRect && typeof showcaseBtn.animate === 'function') {
        var toRect = showcaseBtn.getBoundingClientRect();
        var dx = fromRect.left - toRect.left + (fromRect.width - toRect.width) / 2;
        var dy = fromRect.top - toRect.top + (fromRect.height - toRect.height) / 2;
        var sx = Math.max(0.22, fromRect.width / Math.max(1, toRect.width));
        showcaseBtn.animate(
          [
            { transform: 'translate3d(' + dx + 'px,' + (dy + 26) + 'px,0) scale(' + sx + ')', opacity: 0.45 },
            { transform: 'translate3d(0,-6px,0) scale(1.02)', opacity: 1, offset: 0.72 },
            { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }
          ],
          { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      }
    }

    function closeCoverShowcase() {
      if (!coversStage || !showcaseBtn || expandedCoverIdx < 0) return;
      var targetTile = root.querySelector('[data-vsl-vp-cover-idx="' + expandedCoverIdx + '"]');
      var fromRect = showcaseBtn.getBoundingClientRect();
      var toRect = targetTile ? targetTile.getBoundingClientRect() : null;
      expandedCoverIdx = -1;
      coversStage.classList.remove('is-expanded');

      if (toRect && typeof showcaseBtn.animate === 'function') {
        var dx = toRect.left - fromRect.left + (toRect.width - fromRect.width) / 2;
        var dy = toRect.top - fromRect.top + (toRect.height - fromRect.height) / 2;
        var sx = Math.max(0.22, toRect.width / Math.max(1, fromRect.width));
        var anim = showcaseBtn.animate(
          [
            { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 },
            { transform: 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + sx + ')', opacity: 0.15 }
          ],
          { duration: 380, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
        );
        anim.onfinish = function() { showcaseBtn.hidden = true; };
      } else {
        showcaseBtn.hidden = true;
      }
    }

    coverTiles.forEach(function(tile) {
      tile.addEventListener('click', function() {
        var idx = Number(tile.getAttribute('data-vsl-vp-cover-idx')) || 0;
        var dir = idx >= activeIdx ? 1 : -1;
        selectTrack(idx, dir, false);
        openCoverShowcase(idx, tile);
      });
    });

    if (showcaseBtn) {
      showcaseBtn.addEventListener('click', closeCoverShowcase);
    }

    if (expandBadge) {
      expandBadge.addEventListener('click', function() {
        var tile = root.querySelector('[data-vsl-vp-cover-idx="' + activeIdx + '"]');
        if (expandedCoverIdx >= 0) closeCoverShowcase();
        else openCoverShowcase(activeIdx, tile);
      });
    }

    // Playlist item clicks
    plItems.forEach(function(row) {
      row.addEventListener('click', function() {
        var idx = Number(row.getAttribute('data-vsl-vp-pl-idx')) || 0;
        var dir = idx >= activeIdx ? 1 : -1;
        selectTrack(idx, dir, true);
      });
    });

    // Playlist Mouse Wheel + Elegant Magnetic Scroll Rail
    function syncRailThumb() {
      if (!plViewport || !railTrack || !railThumb) return;
      var maxScroll = Math.max(0, plViewport.scrollHeight - plViewport.clientHeight);
      var trackH = railTrack.clientHeight;
      var thumbH = Math.max(28, Math.min(72, trackH * (plViewport.clientHeight / Math.max(1, plViewport.scrollHeight))));
      railThumb.style.height = thumbH + 'px';
      var ratio = maxScroll > 0 ? plViewport.scrollTop / maxScroll : 0;
      var y = ratio * Math.max(0, trackH - thumbH);
      railThumb.style.transform = 'translate3d(-50%,' + y.toFixed(1) + 'px,0)';
    }

    if (plViewport) {
      plViewport.addEventListener('scroll', syncRailThumb, { passive: true });
      plViewport.addEventListener('wheel', function(e) {
        if (Math.abs(e.deltaY) > 0) {
          var maxScroll = plViewport.scrollHeight - plViewport.clientHeight;
          if (maxScroll > 2) {
            e.preventDefault();
            plViewport.scrollTop += e.deltaY * 0.85;
            syncRailThumb();
          }
        }
      }, { passive: false });
      requestAnimationFrame(syncRailThumb);
    }

    if (railTrack && plViewport) {
      var railDragging = false;
      function scrollFromRailY(clientY) {
        var rect = railTrack.getBoundingClientRect();
        var ratio = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
        var maxScroll = Math.max(0, plViewport.scrollHeight - plViewport.clientHeight);
        plViewport.scrollTop = ratio * maxScroll;
        syncRailThumb();
      }
      railTrack.addEventListener('pointerdown', function(e) {
        if (e.target && e.target.closest && e.target.closest('[data-vsl-vp-rail-idx]')) return;
        railDragging = true;
        railTrack.classList.add('is-dragging');
        if (railTrack.setPointerCapture) { try { railTrack.setPointerCapture(e.pointerId); } catch (err) {} }
        scrollFromRailY(e.clientY);
      });
      railTrack.addEventListener('pointermove', function(e) {
        if (railDragging) scrollFromRailY(e.clientY);
      });
      railTrack.addEventListener('pointerup', function() {
        railDragging = false;
        railTrack.classList.remove('is-dragging');
      });
      railTrack.addEventListener('pointercancel', function() {
        railDragging = false;
        railTrack.classList.remove('is-dragging');
      });
    }

    railDots.forEach(function(dot) {
      dot.addEventListener('click', function() {
        var idx = Number(dot.getAttribute('data-vsl-vp-rail-idx')) || 0;
        var dir = idx >= activeIdx ? 1 : -1;
        selectTrack(idx, dir, false);
      });
    });

    // Optional Fullscreen button
    if (fsBtn) {
      fsBtn.addEventListener('click', function() {
        if (document.fullscreenElement === root) {
          if (document.exitFullscreen) document.exitFullscreen();
        } else if (root.requestFullscreen) {
          root.requestFullscreen();
        }
      });
    }

    updateProgressUi();
  });
`;
}
