import type {
  MusicAnimatorCategory,
  MusicAnimatorConfig,
  MusicAnimatorPalettePreset,
  MusicAnimatorTimelineClip,
  MusicAnimatorTransition,
  MusicAnimatorVisualId,
} from '../types/cms';

export interface MusicAnimatorVisualMeta {
  id: MusicAnimatorVisualId;
  index: number;
  name: string;
  shortName: string;
  group: 'signature' | 'expanded';
  category: MusicAnimatorCategory;
  reactivityTag: string;
}

export interface MusicAnimatorPaletteDef {
  id: MusicAnimatorPalettePreset;
  label: string;
  category: 'dark' | 'vivid' | 'cool' | 'warm' | 'editorial';
  bg: string;
  primary: string;
  secondary: string;
  accent: string;
}

export interface MusicAnimatorComboPreset {
  id: string;
  label: string;
  description: string;
  clips: Array<{
    visualId: MusicAnimatorVisualId;
    durationSec: number;
    beatCount: number;
    transition: MusicAnimatorTransition;
  }>;
}

export const MUSIC_ANIMATOR_PALETTES: MusicAnimatorPaletteDef[] = [
  // 1–10: Signature Studio & Telemetry Darks
  { id: 'obsidian-amber', label: 'Obsidian & Amber', category: 'dark', bg: '#0b0e14', primary: '#6f87c4', secondary: '#374c7c', accent: '#e5a324' },
  { id: 'midnight-cyan', label: 'Midnight Cyan', category: 'cool', bg: '#070c14', primary: '#38bdf8', secondary: '#1d4ed8', accent: '#f59e0b' },
  { id: 'solar-crimson', label: 'Solar Flare', category: 'warm', bg: '#100a0d', primary: '#fb7185', secondary: '#7c2d12', accent: '#fbbf24' },
  { id: 'emerald-telemetry', label: 'Emerald Lab', category: 'cool', bg: '#08100d', primary: '#34d399', secondary: '#115e59', accent: '#facc15' },
  { id: 'ultraviolet-noir', label: 'Ultraviolet Noir', category: 'vivid', bg: '#0b0915', primary: '#a78bfa', secondary: '#4338ca', accent: '#f472b6' },
  { id: 'monochrome-lab', label: 'Monochrome Silver', category: 'dark', bg: '#0c0d10', primary: '#cbd5e1', secondary: '#475569', accent: '#ffffff' },
  { id: 'warm-linen', label: 'Warm Studio Paper', category: 'editorial', bg: '#f5f1e8', primary: '#233b7a', secondary: '#7b8aa8', accent: '#d97706' },
  { id: 'arctic-ice', label: 'Arctic Ice', category: 'cool', bg: '#08121c', primary: '#7dd3fc', secondary: '#0284c7', accent: '#e0f2fe' },
  { id: 'tokyo-neon', label: 'Tokyo Neon', category: 'vivid', bg: '#0c0617', primary: '#f43f5e', secondary: '#6d28d9', accent: '#22d3ee' },
  { id: 'blood-moon', label: 'Blood Moon', category: 'warm', bg: '#130709', primary: '#ef4444', secondary: '#7f1d1d', accent: '#fca5a5' },

  // 11–20: Organic, Architectural & Warm Metallic
  { id: 'forest-moss', label: 'Forest Moss', category: 'dark', bg: '#09120c', primary: '#4ade80', secondary: '#166534', accent: '#bef264' },
  { id: 'sahara-gold', label: 'Sahara Gold', category: 'warm', bg: '#141008', primary: '#f59e0b', secondary: '#92400e', accent: '#fef08a' },
  { id: 'cobalt-blueprint', label: 'Cobalt Blueprint', category: 'cool', bg: '#091633', primary: '#60a5fa', secondary: '#1e40af', accent: '#f8fafc' },
  { id: 'sakura-dusk', label: 'Sakura Dusk', category: 'vivid', bg: '#160d14', primary: '#f9a8d4', secondary: '#9d174d', accent: '#fde68a' },
  { id: 'acid-lime', label: 'Acid Lime', category: 'vivid', bg: '#0a0f08', primary: '#a3e635', secondary: '#3f6212', accent: '#22d3ee' },
  { id: 'deep-abyss', label: 'Deep Abyss', category: 'cool', bg: '#040a14', primary: '#0ea5e9', secondary: '#1e3a8a', accent: '#2dd4bf' },
  { id: 'copper-foundry', label: 'Copper Foundry', category: 'warm', bg: '#130c09', primary: '#ea8c55', secondary: '#7c2d12', accent: '#fde047' },
  { id: 'vapor-orchid', label: 'Vapor Orchid', category: 'vivid', bg: '#12091c', primary: '#e879f9', secondary: '#701a75', accent: '#38bdf8' },
  { id: 'glacier-mint', label: 'Glacier Mint', category: 'cool', bg: '#071414', primary: '#5eead4', secondary: '#0f766e', accent: '#a5f3fc' },
  { id: 'terracotta-clay', label: 'Terracotta Clay', category: 'warm', bg: '#19100c', primary: '#fb923c', secondary: '#9a3412', accent: '#fef3c7' },

  // 21–30: Mastering Console, Retro CRT & Velvet
  { id: 'crimson-velvet', label: 'Crimson Velvet', category: 'warm', bg: '#14080e', primary: '#e11d48', secondary: '#881337', accent: '#fda4af' },
  { id: 'electric-indigo', label: 'Electric Indigo', category: 'vivid', bg: '#090b1d', primary: '#818cf8', secondary: '#3730a3', accent: '#34d399' },
  { id: 'phosphor-crt', label: 'Phosphor CRT', category: 'dark', bg: '#051008', primary: '#22c55e', secondary: '#14532d', accent: '#86efac' },
  { id: 'champagne-noir', label: 'Champagne Noir', category: 'dark', bg: '#11100e', primary: '#e7d2a8', secondary: '#78684e', accent: '#ffffff' },
  { id: 'nordic-frost', label: 'Nordic Frost', category: 'editorial', bg: '#edf2f7', primary: '#1e3a5f', secondary: '#64748b', accent: '#0284c7' },
  { id: 'ember-forge', label: 'Ember Forge', category: 'warm', bg: '#120906', primary: '#f97316', secondary: '#7c2d12', accent: '#facc15' },
  { id: 'teal-telemetry', label: 'Teal Telemetry', category: 'cool', bg: '#071316', primary: '#14b8a6', secondary: '#115e59', accent: '#f97316' },
  { id: 'lavender-haze', label: 'Lavender Haze', category: 'vivid', bg: '#110e1b', primary: '#c4b5fd', secondary: '#5b21b6', accent: '#f9a8d4' },
  { id: 'graphite-lime', label: 'Graphite & Lime', category: 'dark', bg: '#121417', primary: '#84cc16', secondary: '#3f4852', accent: '#f8fafc' },
  { id: 'sunset-coral', label: 'Sunset Coral', category: 'warm', bg: '#180d10', primary: '#ff7b6b', secondary: '#9f1239', accent: '#fcd34d' },

  // 31–40: Jewel Tones, Editorial Print & Tactical
  { id: 'jade-dynasty', label: 'Jade Dynasty', category: 'cool', bg: '#061410', primary: '#10b981', secondary: '#065f46', accent: '#fde047' },
  { id: 'royal-amethyst', label: 'Royal Amethyst', category: 'vivid', bg: '#10081a', primary: '#c084fc', secondary: '#581c87', accent: '#fbbf24' },
  { id: 'storm-slate', label: 'Storm Slate', category: 'dark', bg: '#0e131a', primary: '#94a3b8', secondary: '#334155', accent: '#38bdf8' },
  { id: 'golden-hour', label: 'Golden Hour', category: 'warm', bg: '#17110a', primary: '#fbbf24', secondary: '#b45309', accent: '#fb7185' },
  { id: 'cyber-magenta', label: 'Cyber Magenta', category: 'vivid', bg: '#110614', primary: '#ec4899', secondary: '#831843', accent: '#22d3ee' },
  { id: 'olive-tactical', label: 'Olive Tactical', category: 'dark', bg: '#0f120b', primary: '#a3b18a', secondary: '#3a4a2c', accent: '#e9c46a' },
  { id: 'iceberg-steel', label: 'Iceberg Steel', category: 'cool', bg: '#0b131b', primary: '#93c5fd', secondary: '#1d4ed8', accent: '#67e8f9' },
  { id: 'rose-quartz', label: 'Rose Quartz', category: 'editorial', bg: '#fdf2f4', primary: '#be123c', secondary: '#9f6b7a', accent: '#d97706' },
  { id: 'matrix-emerald', label: 'Matrix Emerald', category: 'dark', bg: '#040d07', primary: '#16a34a', secondary: '#14532d', accent: '#4ade80' },
  { id: 'ivory-charcoal', label: 'Ivory & Charcoal', category: 'editorial', bg: '#faf8f5', primary: '#18181b', secondary: '#71717a', accent: '#e11d48' },
];

export const MUSIC_ANIMATOR_PALETTE_MAP: Record<MusicAnimatorPalettePreset, MusicAnimatorPaletteDef> =
  Object.fromEntries(MUSIC_ANIMATOR_PALETTES.map((p) => [p.id, p])) as Record<
    MusicAnimatorPalettePreset,
    MusicAnimatorPaletteDef
  >;

export const MUSIC_ANIMATOR_VISUALS: MusicAnimatorVisualMeta[] = [
  // === 25 SIGNATURE VISUALS (modeled directly on every unique reference image, zero text) ===
  { id: 'dna_helix', index: 1, name: 'DNA Helix', shortName: 'DNA Helix', group: 'signature', category: 'waves', reactivityTag: 'Pitch & Beat' },
  { id: 'mixer_faders', index: 2, name: 'Studio Console', shortName: 'Console', group: 'signature', category: 'meters', reactivityTag: '6-Band RMS' },
  { id: 'ridgeline_peaks', index: 3, name: 'Ridgeline Peaks', shortName: 'Ridgelines', group: 'signature', category: 'waves', reactivityTag: 'Spectrum History' },
  { id: 'radar_sweep', index: 4, name: 'Radar Sweep', shortName: 'Radar', group: 'signature', category: 'meters', reactivityTag: 'Beat Blips' },
  { id: 'radial_pie_meter', index: 5, name: 'Radial Sector', shortName: 'Radial Pie', group: 'signature', category: 'meters', reactivityTag: 'Band Ratio' },
  { id: 'internal_globe', index: 6, name: 'Harmonic Globe', shortName: 'Inner Globe', group: 'signature', category: 'geometry', reactivityTag: '3D Chords' },
  { id: 'dotted_orb', index: 7, name: 'Fibonacci Orb', shortName: 'Dot Orb', group: 'signature', category: 'geometry', reactivityTag: 'Bass Pulse' },
  { id: 'phase_vectorscope', index: 8, name: 'Phase Vectorscope', shortName: 'Vectorscope', group: 'signature', category: 'waves', reactivityTag: 'Stereo Phase' },
  { id: 'treemap_blocks', index: 9, name: 'Frequency Treemap', shortName: 'Treemap', group: 'signature', category: 'meters', reactivityTag: 'Band Weights' },
  { id: 'tilted_grid_matrix', index: 10, name: 'Kinetic Tile Grid', shortName: 'Tile Grid', group: 'signature', category: 'geometry', reactivityTag: 'Ripple Wave' },
  { id: 'event_lanes', index: 11, name: 'Impulse Lanes', shortName: 'Event Lanes', group: 'signature', category: 'meters', reactivityTag: '4-Lane Rhythm' },
  { id: 'layered_dunes', index: 12, name: 'Layered Horizon', shortName: 'Dunes', group: 'signature', category: 'organic', reactivityTag: 'Sub & Pads' },
  { id: 'flow_ribbon_brush', index: 13, name: 'Silk Flow Field', shortName: 'Flow Brush', group: 'signature', category: 'organic', reactivityTag: 'Turbulent Curl' },
  { id: 'orbital_globe', index: 14, name: 'Equatorial Orbit', shortName: 'Orbit Globe', group: 'signature', category: 'geometry', reactivityTag: 'Comet Beats' },
  { id: 'contour_vortex', index: 15, name: 'Contour Vortex', shortName: 'Vortex', group: 'signature', category: 'organic', reactivityTag: 'Topographic' },
  { id: 'magnetic_dipoles', index: 16, name: 'Magnetic Dipoles', shortName: 'Dipoles', group: 'signature', category: 'organic', reactivityTag: 'Field Lines' },
  { id: 'karman_vortex_street', index: 17, name: 'Vortex Stream', shortName: 'Karman Flow', group: 'signature', category: 'waves', reactivityTag: 'Fluid Eddies' },
  { id: 'polar_eq_rings', index: 18, name: 'Polar LED Spectrum', shortName: 'Polar EQ', group: 'signature', category: 'meters', reactivityTag: '36-Band Ring' },
  { id: 'arc_tachometer', index: 19, name: 'Arc Tachometer', shortName: 'Arc Gauge', group: 'signature', category: 'meters', reactivityTag: 'Loudness Arc' },
  { id: 'isometric_voxel_city', index: 20, name: 'Isometric Voxels', shortName: 'Voxel Grid', group: 'signature', category: 'geometry', reactivityTag: '3D Peak Matrix' },
  { id: 'neural_synapse', index: 21, name: 'Neural Synapse', shortName: 'Synapse', group: 'signature', category: 'geometry', reactivityTag: 'Band Firing' },
  { id: 'target_array', index: 22, name: 'Target Ring Field', shortName: 'Target Rings', group: 'signature', category: 'organic', reactivityTag: 'Bullseye Bins' },
  { id: 'step_sequencer_score', index: 23, name: 'Pattern Roll', shortName: 'Pattern Roll', group: 'signature', category: 'meters', reactivityTag: 'Beat Lanes' },
  { id: 'gravity_funnel', index: 24, name: 'Gravity Well', shortName: 'Gravity Well', group: 'signature', category: 'geometry', reactivityTag: 'Sub-Bass Pull' },
  { id: 'grain_nebula', index: 25, name: 'Grain Nebula', shortName: 'Grain Field', group: 'signature', category: 'organic', reactivityTag: 'Atmospheric' },

  // === 20 ADDITIONAL REACTIVE VISUALS ===
  { id: 'harmonic_spirograph', index: 26, name: 'Harmonic Spirograph', shortName: 'Spirograph', group: 'expanded', category: 'geometry', reactivityTag: 'Overtone Gear' },
  { id: 'pendulum_wave_array', index: 27, name: 'Pendulum Wave', shortName: 'Pendulums', group: 'expanded', category: 'waves', reactivityTag: 'Phase Arc' },
  { id: 'cymatics_chladni', index: 28, name: 'Chladni Cymatics', shortName: 'Cymatics', group: 'expanded', category: 'organic', reactivityTag: 'Nodal Sand' },
  { id: 'voronoi_pulse_cells', index: 29, name: 'Crystal Voronoi', shortName: 'Voronoi', group: 'expanded', category: 'organic', reactivityTag: 'Cell Tension' },
  { id: 'lissajous_ribbon_knot', index: 30, name: 'Torus Knot Ribbon', shortName: 'Torus Knot', group: 'expanded', category: 'geometry', reactivityTag: '3D Lissajous' },
  { id: 'polar_aurora_curtain', index: 31, name: 'Spectral Aurora', shortName: 'Aurora', group: 'expanded', category: 'organic', reactivityTag: 'Shimmer Bands' },
  { id: 'seismic_drum_recorder', index: 32, name: 'Seismic Traces', shortName: 'Seismograph', group: 'expanded', category: 'waves', reactivityTag: 'Tremor Needles' },
  { id: 'prism_refraction_beams', index: 33, name: 'Prism Refraction', shortName: 'Prism Rays', group: 'expanded', category: 'geometry', reactivityTag: 'Spectral Split' },
  { id: 'hex_honeycomb_eq', index: 34, name: 'Hex Honeycomb', shortName: 'Hex Grid', group: 'expanded', category: 'meters', reactivityTag: 'Radial Hexes' },
  { id: 'orbit_orrery_rings', index: 35, name: 'Celestial Orrery', shortName: 'Orrery', group: 'expanded', category: 'geometry', reactivityTag: 'Harmonic Moons' },
  { id: 'moire_interference', index: 36, name: 'Moiré Interference', shortName: 'Moiré', group: 'expanded', category: 'waves', reactivityTag: 'Phase Offset' },
  { id: 'waterfall_spectrogram', index: 37, name: 'Heat Spectrogram', shortName: 'Spectrogram', group: 'expanded', category: 'meters', reactivityTag: 'Time-Freq Map' },
  { id: 'oscilloscope_ribbon_3d', index: 38, name: '3D Oscilloscope', shortName: '3D Scope', group: 'expanded', category: 'waves', reactivityTag: 'Depth Waves' },
  { id: 'constellation_mesh', index: 39, name: 'Constellation Mesh', shortName: 'Constellation', group: 'expanded', category: 'organic', reactivityTag: 'Beat Triangles' },
  { id: 'pulse_rings_sonar', index: 40, name: 'Dual Sonar Ripples', shortName: 'Dual Sonar', group: 'expanded', category: 'waves', reactivityTag: 'Wave Fronts' },
  { id: 'kinetic_bar_mirror', index: 41, name: 'Mirrored Skyline', shortName: 'Mirror EQ', group: 'expanded', category: 'meters', reactivityTag: 'Symmetric Bars' },
  { id: 'radial_string_harp', index: 42, name: 'String Harp Mandala', shortName: 'String Harp', group: 'expanded', category: 'geometry', reactivityTag: 'Chord Envelope' },
  { id: 'fluid_ripple_caustics', index: 43, name: 'Liquid Wave Mesh', shortName: 'Liquid Mesh', group: 'expanded', category: 'organic', reactivityTag: '2.5D Surface' },
  { id: 'quantum_lattice_cube', index: 44, name: 'Hypercube Lattice', shortName: 'Hypercube', group: 'expanded', category: 'geometry', reactivityTag: '4D Projection' },
  { id: 'laser_tunnel_rings', index: 45, name: 'Pulse Tunnel', shortName: 'Tunnel Rings', group: 'expanded', category: 'geometry', reactivityTag: 'Rhythm Warp' },
];

export const MUSIC_ANIMATOR_VISUAL_IDS: MusicAnimatorVisualId[] = MUSIC_ANIMATOR_VISUALS.map((v) => v.id);

export const MUSIC_ANIMATOR_VISUAL_MAP: Record<MusicAnimatorVisualId, MusicAnimatorVisualMeta> =
  Object.fromEntries(MUSIC_ANIMATOR_VISUALS.map((v) => [v.id, v])) as Record<
    MusicAnimatorVisualId,
    MusicAnimatorVisualMeta
  >;

export const MUSIC_ANIMATOR_COMBO_PRESETS: MusicAnimatorComboPreset[] = [
  {
    id: 'studio-telemetry',
    label: 'Studio Telemetry',
    description: 'DNA Helix → Radar Sweep → Polar EQ → Neural Synapse → Gravity Well',
    clips: [
      { visualId: 'dna_helix', durationSec: 8, beatCount: 16, transition: 'crossfade' },
      { visualId: 'radar_sweep', durationSec: 8, beatCount: 16, transition: 'zoom-morph' },
      { visualId: 'polar_eq_rings', durationSec: 8, beatCount: 16, transition: 'iris' },
      { visualId: 'neural_synapse', durationSec: 8, beatCount: 16, transition: 'slide' },
      { visualId: 'gravity_funnel', durationSec: 8, beatCount: 16, transition: 'crossfade' },
    ],
  },
  {
    id: 'orbital-3d',
    label: '3D Orbital Suite',
    description: 'Harmonic Globe → Fibonacci Orb → Isometric Voxels → Hypercube → Pulse Tunnel',
    clips: [
      { visualId: 'internal_globe', durationSec: 9, beatCount: 16, transition: 'zoom-morph' },
      { visualId: 'dotted_orb', durationSec: 8, beatCount: 16, transition: 'iris' },
      { visualId: 'isometric_voxel_city', durationSec: 8, beatCount: 16, transition: 'slide' },
      { visualId: 'quantum_lattice_cube', durationSec: 8, beatCount: 16, transition: 'crossfade' },
      { visualId: 'laser_tunnel_rings', durationSec: 8, beatCount: 16, transition: 'zoom-morph' },
    ],
  },
  {
    id: 'organic-flow',
    label: 'Organic & Flow',
    description: 'Silk Flow Field → Contour Vortex → Karman Flow → Chladni Cymatics → Grain Nebula',
    clips: [
      { visualId: 'flow_ribbon_brush', durationSec: 9, beatCount: 16, transition: 'crossfade' },
      { visualId: 'contour_vortex', durationSec: 8, beatCount: 16, transition: 'iris' },
      { visualId: 'karman_vortex_street', durationSec: 8, beatCount: 16, transition: 'wipe' },
      { visualId: 'cymatics_chladni', durationSec: 8, beatCount: 16, transition: 'crossfade' },
      { visualId: 'grain_nebula', durationSec: 8, beatCount: 16, transition: 'crossfade' },
    ],
  },
  {
    id: 'rhythm-console',
    label: 'Rhythm & Meters',
    description: 'Studio Console → Ridgeline Peaks → Radial Sector → Arc Gauge → Pattern Roll',
    clips: [
      { visualId: 'mixer_faders', durationSec: 7, beatCount: 12, transition: 'slide' },
      { visualId: 'ridgeline_peaks', durationSec: 8, beatCount: 16, transition: 'wipe' },
      { visualId: 'radial_pie_meter', durationSec: 7, beatCount: 12, transition: 'iris' },
      { visualId: 'arc_tachometer', durationSec: 7, beatCount: 12, transition: 'zoom-morph' },
      { visualId: 'step_sequencer_score', durationSec: 8, beatCount: 16, transition: 'slide' },
    ],
  },
];

export function createMusicAnimatorClip(
  visualId: MusicAnimatorVisualId,
  overrides: Partial<MusicAnimatorTimelineClip> = {}
): MusicAnimatorTimelineClip {
  const safeId = MUSIC_ANIMATOR_VISUAL_MAP[visualId] ? visualId : 'dna_helix';
  return {
    id: overrides.id || `mac_${Math.random().toString(36).slice(2, 9)}`,
    visualId: safeId,
    durationSec: clampNum(overrides.durationSec, 2, 60, 8),
    beatCount: Math.round(clampNum(overrides.beatCount, 4, 64, 16)),
    transition: isValidTransition(overrides.transition) ? overrides.transition : 'crossfade',
    intensity: clampNum(overrides.intensity, 0.3, 2.5, 1),
    speed: clampNum(overrides.speed, 0.3, 2.5, 1),
  };
}

export function createDefaultMusicAnimatorConfig(): MusicAnimatorConfig {
  const pal = MUSIC_ANIMATOR_PALETTE_MAP['obsidian-amber'];
  return {
    activeVisualId: 'dna_helix',
    useTimeline: true,
    timelineTrigger: 'time',
    timelineLoop: true,
    timelineAutoplay: true,
    clips: [
      createMusicAnimatorClip('dna_helix', { id: 'mac_1', durationSec: 8, beatCount: 16, transition: 'crossfade' }),
      createMusicAnimatorClip('radar_sweep', { id: 'mac_2', durationSec: 8, beatCount: 16, transition: 'zoom-morph' }),
      createMusicAnimatorClip('polar_eq_rings', { id: 'mac_3', durationSec: 8, beatCount: 16, transition: 'iris' }),
      createMusicAnimatorClip('gravity_funnel', { id: 'mac_4', durationSec: 8, beatCount: 16, transition: 'slide' }),
      createMusicAnimatorClip('target_array', { id: 'mac_5', durationSec: 8, beatCount: 16, transition: 'crossfade' }),
    ],
    transitionStyle: 'crossfade',
    transitionDurationMs: 650,
    palettePreset: 'obsidian-amber',
    backgroundColor: pal.bg,
    primaryColor: pal.primary,
    secondaryColor: pal.secondary,
    accentColor: pal.accent,
    transparentBackground: false,
    fullWidth: false,
    heightPx: 440,
    borderRadiusPx: 18,
    sensitivity: 1.25,
    smoothing: 0.72,
    beatPunch: 1.25,
    motionSpeed: 1.0,
    density: 1.0,
    glowIntensity: 0.85,
    ambientIdleMotion: true,
    enableSwipe: true,
    showNavArrows: true,
    showDotBar: true,
    showFullscreenButton: true,
    showAudioSourceBadge: true,
    listenToAllPageAudio: true,
    fallbackAudioUrl: '',
  };
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const s = raw.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) return s;
  if (/^(rgba?|hsla?)\([^;<>"{}]+\)$/i.test(s)) return s;
  return fallback;
}

function sanitizeUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  if (!s) return '';
  if (/^(javascript|data:text\/html|vbscript):/i.test(s)) return '';
  return s;
}

function isValidTransition(v: unknown): v is MusicAnimatorTransition {
  return v === 'crossfade' || v === 'slide' || v === 'zoom-morph' || v === 'wipe' || v === 'iris';
}

export function normalizeMusicAnimatorConfig(raw?: Partial<MusicAnimatorConfig> | null): MusicAnimatorConfig {
  const def = createDefaultMusicAnimatorConfig();
  if (!raw || typeof raw !== 'object') return def;

  const palettePreset: MusicAnimatorPalettePreset =
    raw.palettePreset && MUSIC_ANIMATOR_PALETTE_MAP[raw.palettePreset]
      ? raw.palettePreset
      : def.palettePreset;
  const pal = MUSIC_ANIMATOR_PALETTE_MAP[palettePreset];

  const activeVisualId: MusicAnimatorVisualId =
    raw.activeVisualId && MUSIC_ANIMATOR_VISUAL_MAP[raw.activeVisualId]
      ? raw.activeVisualId
      : def.activeVisualId;

  const rawClips = Array.isArray(raw.clips) ? raw.clips : def.clips;
  const clips: MusicAnimatorTimelineClip[] = rawClips
    .filter((c): c is MusicAnimatorTimelineClip => Boolean(c && typeof c === 'object'))
    .slice(0, 32)
    .map((c, idx) =>
      createMusicAnimatorClip(c.visualId, {
        id: typeof c.id === 'string' && c.id.trim() ? c.id.trim() : `mac_${idx + 1}`,
        durationSec: c.durationSec,
        beatCount: c.beatCount,
        transition: c.transition,
        intensity: c.intensity,
        speed: c.speed,
      })
    );

  return {
    activeVisualId,
    useTimeline: typeof raw.useTimeline === 'boolean' ? raw.useTimeline : def.useTimeline,
    timelineTrigger: raw.timelineTrigger === 'beats' ? 'beats' : 'time',
    timelineLoop: typeof raw.timelineLoop === 'boolean' ? raw.timelineLoop : def.timelineLoop,
    timelineAutoplay: typeof raw.timelineAutoplay === 'boolean' ? raw.timelineAutoplay : def.timelineAutoplay,
    clips: clips.length > 0 ? clips : [createMusicAnimatorClip(activeVisualId, { id: 'mac_1' })],
    transitionStyle: isValidTransition(raw.transitionStyle) ? raw.transitionStyle : def.transitionStyle,
    transitionDurationMs: Math.round(clampNum(raw.transitionDurationMs, 150, 2200, def.transitionDurationMs)),
    palettePreset,
    backgroundColor: sanitizeColor(raw.backgroundColor, pal.bg),
    primaryColor: sanitizeColor(raw.primaryColor, pal.primary),
    secondaryColor: sanitizeColor(raw.secondaryColor, pal.secondary),
    accentColor: sanitizeColor(raw.accentColor, pal.accent),
    transparentBackground: Boolean(raw.transparentBackground),
    fullWidth: Boolean(raw.fullWidth),
    heightPx: Math.round(clampNum(raw.heightPx, 240, 900, def.heightPx)),
    borderRadiusPx: Math.round(clampNum(raw.borderRadiusPx, 0, 40, def.borderRadiusPx)),
    sensitivity: Number(clampNum(raw.sensitivity, 0.3, 3.0, def.sensitivity).toFixed(2)),
    smoothing: Number(clampNum(raw.smoothing, 0.1, 0.92, def.smoothing).toFixed(2)),
    beatPunch: Number(clampNum(raw.beatPunch, 0.2, 2.5, def.beatPunch).toFixed(2)),
    motionSpeed: Number(clampNum(raw.motionSpeed, 0.3, 2.5, def.motionSpeed).toFixed(2)),
    density: Number(clampNum(raw.density, 0.4, 1.8, def.density).toFixed(2)),
    glowIntensity: Number(clampNum(raw.glowIntensity, 0, 1.5, def.glowIntensity).toFixed(2)),
    ambientIdleMotion: typeof raw.ambientIdleMotion === 'boolean' ? raw.ambientIdleMotion : def.ambientIdleMotion,
    enableSwipe: typeof raw.enableSwipe === 'boolean' ? raw.enableSwipe : def.enableSwipe,
    showNavArrows: typeof raw.showNavArrows === 'boolean' ? raw.showNavArrows : def.showNavArrows,
    showDotBar: typeof raw.showDotBar === 'boolean' ? raw.showDotBar : def.showDotBar,
    showFullscreenButton:
      typeof raw.showFullscreenButton === 'boolean' ? raw.showFullscreenButton : def.showFullscreenButton,
    showAudioSourceBadge:
      typeof raw.showAudioSourceBadge === 'boolean' ? raw.showAudioSourceBadge : def.showAudioSourceBadge,
    listenToAllPageAudio:
      typeof raw.listenToAllPageAudio === 'boolean' ? raw.listenToAllPageAudio : def.listenToAllPageAudio,
    fallbackAudioUrl: sanitizeUrl(raw.fallbackAudioUrl),
  };
}

export interface TimelineScheduleSegment {
  index: number;
  clip: MusicAnimatorTimelineClip;
  startSec: number;
  endSec: number;
}

export function computeMusicAnimatorTimelineSchedule(
  clips: MusicAnimatorTimelineClip[]
): { segments: TimelineScheduleSegment[]; totalSec: number } {
  const safeClips = Array.isArray(clips) && clips.length > 0 ? clips : [createMusicAnimatorClip('dna_helix')];
  let cursor = 0;
  const segments: TimelineScheduleSegment[] = safeClips.map((clip, index) => {
    const dur = Math.max(1, Number(clip.durationSec) || 8);
    const seg = { index, clip, startSec: cursor, endSec: cursor + dur };
    cursor += dur;
    return seg;
  });
  return { segments, totalSec: Math.max(1, cursor) };
}

export function resolveMusicAnimatorClipAtTime(
  clips: MusicAnimatorTimelineClip[],
  elapsedSec: number,
  loop = true
): { index: number; clip: MusicAnimatorTimelineClip; localProgress: number; totalSec: number } {
  const { segments, totalSec } = computeMusicAnimatorTimelineSchedule(clips);
  const t = loop ? ((elapsedSec % totalSec) + totalSec) % totalSec : Math.min(Math.max(0, elapsedSec), totalSec - 0.001);
  for (const seg of segments) {
    if (t >= seg.startSec && t < seg.endSec) {
      const localProgress = Math.max(0, Math.min(1, (t - seg.startSec) / Math.max(0.01, seg.endSec - seg.startSec)));
      return { index: seg.index, clip: seg.clip, localProgress, totalSec };
    }
  }
  const last = segments[segments.length - 1];
  return { index: last.index, clip: last.clip, localProgress: 1, totalSec };
}

/**
 * Generates a crisp, zero-text square vector miniature illustration (viewBox 0 0 64 64)
 * for every one of the 45 Music Animator visualizations.
 */
export function renderMusicAnimatorThumbSvg(
  id: MusicAnimatorVisualId,
  colors: { bg?: string; primary?: string; secondary?: string; accent?: string } = {}
): string {
  const bg = colors.bg || '#0b0e14';
  const p = colors.primary || '#6f87c4';
  const s = colors.secondary || '#374c7c';
  const a = colors.accent || '#e5a324';

  const wrap = (inner: string) =>
    `<svg viewBox="0 0 64 64" width="64" height="64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="64" height="64" rx="10" fill="${bg}"/>${inner}</svg>`;

  switch (id) {
    case 'dna_helix':
      return wrap(
        `<line x1="12" y1="22" x2="12" y2="42" stroke="${s}" stroke-width="1.2"/>
         <line x1="22" y1="18" x2="22" y2="46" stroke="${s}" stroke-width="1.2"/>
         <line x1="32" y1="32" x2="32" y2="32" stroke="${a}" stroke-width="1.4"/>
         <line x1="42" y1="18" x2="42" y2="46" stroke="${a}" stroke-width="1.6"/>
         <line x1="52" y1="22" x2="52" y2="42" stroke="${s}" stroke-width="1.2"/>
         <path d="M4 32 C14 12, 22 12, 32 32 C42 52, 50 52, 60 32" stroke="${p}" stroke-width="2.1" stroke-linecap="round"/>
         <path d="M4 32 C14 52, 22 52, 32 32 C42 12, 50 12, 60 32" stroke="${s}" stroke-width="1.5" stroke-linecap="round"/>
         <circle cx="17" cy="18" r="2.2" fill="${a}"/><circle cx="42" cy="45" r="2.3" fill="${a}"/><circle cx="48" cy="19" r="2" fill="${p}"/>`
      );
    case 'mixer_faders':
      return wrap(
        `<g stroke="${s}" stroke-width="1.2">
           <line x1="13" y1="12" x2="13" y2="52"/><line x1="24" y1="12" x2="24" y2="52"/>
           <line x1="35" y1="12" x2="35" y2="52"/><line x1="46" y1="12" x2="46" y2="52"/>
         </g>
         <rect x="8" y="30" width="3" height="22" rx="1" fill="${p}"/><rect x="19" y="18" width="3" height="34" rx="1" fill="${p}"/>
         <rect x="30" y="24" width="3" height="28" rx="1" fill="#f8fafc"/><rect x="41" y="34" width="3" height="18" rx="1" fill="${s}"/>
         <rect x="52" y="26" width="4" height="26" rx="1" fill="${a}"/>
         <rect x="9.5" y="26" width="7" height="4" rx="1" fill="#f8fafc"/><rect x="20.5" y="16" width="7" height="4" rx="1" fill="#f8fafc"/>
         <rect x="31.5" y="20" width="7" height="4" rx="1" fill="#f8fafc"/><rect x="42.5" y="35" width="7" height="4" rx="1" fill="#f8fafc"/>`
      );
    case 'ridgeline_peaks':
      return wrap(
        `<path d="M6 16 Q18 8 28 15 T50 16" stroke="${s}" stroke-width="1.2"/>
         <path d="M6 24 Q20 14 32 23 T50 24" stroke="${p}" stroke-width="1.3"/>
         <path d="M6 33 Q16 22 26 29 T50 33" stroke="${a}" stroke-width="1.9"/>
         <path d="M6 42 Q22 31 34 40 T50 42" stroke="${p}" stroke-width="1.3"/>
         <path d="M6 50 Q24 44 36 49 T50 50" stroke="${s}" stroke-width="1.2"/>
         <rect x="54" y="16" width="5" height="2" fill="${s}"/><rect x="54" y="23" width="6" height="2" fill="${p}"/>
         <rect x="54" y="31" width="7" height="2.4" fill="${a}"/><rect x="54" y="40" width="5" height="2" fill="${p}"/>
         <rect x="54" y="48" width="6" height="2" fill="${s}"/>`
      );
    case 'radar_sweep':
      return wrap(
        `<circle cx="32" cy="32" r="22" stroke="${s}" stroke-width="1.2"/>
         <circle cx="32" cy="32" r="14" stroke="${s}" stroke-width="0.9" opacity="0.7"/>
         <circle cx="32" cy="32" r="6" stroke="${s}" stroke-width="0.9" opacity="0.6"/>
         <line x1="10" y1="32" x2="54" y2="32" stroke="${s}" stroke-width="0.8" opacity="0.5"/>
         <line x1="32" y1="10" x2="32" y2="54" stroke="${s}" stroke-width="0.8" opacity="0.5"/>
         <path d="M32 32 L12 39 A22 22 0 0 0 23 52 Z" fill="${p}" opacity="0.32"/>
         <line x1="32" y1="32" x2="12" y2="39" stroke="#e2e8f0" stroke-width="1.5"/>
         <circle cx="22" cy="38" r="2.6" fill="${a}"/><circle cx="22" cy="38" r="5.5" stroke="${p}" stroke-width="1"/>
         <circle cx="42" cy="24" r="1.8" fill="${p}"/>`
      );
    case 'radial_pie_meter':
      return wrap(
        `<circle cx="32" cy="32" r="23" stroke="${s}" stroke-width="1" stroke-dasharray="2 2"/>
         <path d="M32 32 L18 16 A21 21 0 0 1 53 32 Z" fill="${a}"/>
         <path d="M18 14 A22.5 22.5 0 0 1 54.5 32" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>
         <path d="M32 32 L46 32 A14 14 0 0 1 35 46 Z" fill="${p}"/>
         <path d="M32 32 L34 42 A10 10 0 0 1 25 39 Z" fill="${s}"/>
         <path d="M32 32 L24 38 A10 10 0 0 1 22 28 Z" fill="#e2e8f0"/>
         <circle cx="32" cy="32" r="6.5" fill="${bg}" stroke="${s}" stroke-width="1"/>`
      );
    case 'internal_globe':
      return wrap(
        `<circle cx="32" cy="32" r="22" stroke="${s}" stroke-width="1.2"/>
         <ellipse cx="32" cy="32" rx="11" ry="22" stroke="${s}" stroke-width="0.9"/>
         <ellipse cx="32" cy="32" rx="22" ry="9" stroke="${s}" stroke-width="0.9"/>
         <path d="M16 40 C26 24, 38 22, 47 36" stroke="${a}" stroke-width="2.1" stroke-linecap="round"/>
         <path d="M15 26 C26 42, 42 40, 48 22" stroke="${p}" stroke-width="1.3"/>
         <circle cx="47" cy="36" r="2.2" fill="${a}"/><circle cx="35" cy="18" r="1.8" fill="${p}"/><circle cx="24" cy="44" r="1.8" fill="${p}"/>`
      );
    case 'dotted_orb':
      return wrap(
        `<g fill="${p}">
           <circle cx="32" cy="32" r="2.8"/><circle cx="25" cy="32" r="2.4"/><circle cx="39" cy="32" r="2.4"/>
           <circle cx="32" cy="25" r="2.4"/><circle cx="32" cy="39" r="2.4"/>
           <circle cx="26" cy="26" r="2.2"/><circle cx="38" cy="26" r="2.2"/>
           <circle cx="26" cy="38" r="2.2"/><circle cx="38" cy="38" r="2.2"/>
           <circle cx="19" cy="32" r="1.8" opacity="0.8"/><circle cx="45" cy="32" r="1.8" opacity="0.8"/>
           <circle cx="32" cy="19" r="1.8" opacity="0.8"/><circle cx="32" cy="45" r="1.8" opacity="0.8"/>
           <circle cx="21" cy="22" r="1.5" opacity="0.65"/><circle cx="43" cy="22" r="1.5" opacity="0.65"/>
           <circle cx="21" cy="42" r="1.5" opacity="0.65"/><circle cx="43" cy="42" r="1.5" opacity="0.65"/>
           <circle cx="14" cy="32" r="1.1" opacity="0.45"/><circle cx="50" cy="32" r="1.1" opacity="0.45"/>
           <circle cx="32" cy="14" r="1.1" opacity="0.45"/><circle cx="32" cy="50" r="1.1" opacity="0.45"/>
         </g>`
      );
    case 'phase_vectorscope':
      return wrap(
        `<circle cx="32" cy="32" r="22" stroke="${s}" stroke-width="1"/>
         <circle cx="32" cy="32" r="12" stroke="${s}" stroke-width="0.9"/>
         <line x1="16" y1="16" x2="48" y2="48" stroke="${s}" stroke-width="0.9"/>
         <line x1="48" y1="16" x2="16" y2="48" stroke="${s}" stroke-width="0.9"/>
         <path d="M32 13 L26 24 L37 29 L24 36 L38 41 L29 51 L33 34 L27 28 Z" stroke="${p}" stroke-width="1.6" stroke-linejoin="round" opacity="0.95"/>
         <ellipse cx="32" cy="32" rx="6" ry="12" fill="${p}" opacity="0.22"/>`
      );
    case 'treemap_blocks':
      return wrap(
        `<rect x="8" y="10" width="26" height="44" rx="1.5" fill="${s}" stroke="${p}" stroke-width="0.9"/>
         <rect x="36" y="10" width="12" height="22" rx="1.5" fill="${a}" stroke="#fde68a" stroke-width="0.8"/>
         <rect x="50" y="10" width="8" height="22" rx="1.5" fill="${p}" opacity="0.55"/>
         <rect x="36" y="34" width="11" height="20" rx="1.5" fill="#94a3b8"/>
         <rect x="49" y="34" width="9" height="10" rx="1.5" fill="#1e293b" stroke="${s}" stroke-width="0.8"/>
         <rect x="49" y="46" width="9" height="8" rx="1.5" fill="${p}"/>`
      );
    case 'tilted_grid_matrix':
      return wrap(
        `<g fill="${s}" opacity="0.55">
           <rect x="10" y="10" width="4" height="4"/><rect x="22" y="10" width="4" height="4"/><rect x="34" y="10" width="4" height="4"/><rect x="46" y="10" width="4" height="4"/>
           <rect x="10" y="48" width="4" height="4"/><rect x="22" y="48" width="4" height="4"/><rect x="34" y="48" width="4" height="4"/><rect x="46" y="48" width="4" height="4"/>
         </g>
         <rect x="16" y="22" width="9" height="9" rx="1" fill="${p}" transform="rotate(-12 20 26)"/>
         <rect x="30" y="18" width="10" height="10" rx="1" fill="${p}" transform="rotate(14 35 23)"/>
         <rect x="26" y="32" width="9" height="9" rx="1" fill="${a}" transform="rotate(-16 30 36)"/>
         <rect x="41" y="31" width="10" height="10" rx="1" fill="${p}" transform="rotate(8 46 36)"/>`
      );
    case 'event_lanes':
      return wrap(
        `<line x1="8" y1="15" x2="56" y2="15" stroke="${s}" stroke-width="1"/>
         <line x1="8" y1="27" x2="56" y2="27" stroke="${s}" stroke-width="0.6" opacity="0.5"/>
         <line x1="8" y1="39" x2="56" y2="39" stroke="${s}" stroke-width="0.6" opacity="0.5"/>
         <rect x="12" y="12" width="6" height="6" stroke="${a}" stroke-width="1.3"/>
         <circle cx="15" cy="22" r="1.4" fill="#f8fafc"/><circle cx="15" cy="30" r="1.4" fill="#f8fafc"/><circle cx="15" cy="38" r="1.4" fill="#f8fafc"/>
         <rect x="27" y="14" width="3" height="3" fill="${a}"/><line x1="28" y1="21" x2="28" y2="44" stroke="${p}" stroke-width="2" stroke-dasharray="3 3"/>
         <circle cx="40" cy="20" r="1.4" fill="#f8fafc"/><circle cx="43" cy="28" r="1.4" fill="#f8fafc"/><circle cx="38" cy="36" r="1.4" fill="#f8fafc"/>
         <line x1="50" y1="18" x2="50" y2="44" stroke="${p}" stroke-width="1.8" stroke-dasharray="2 4"/>
         <line x1="10" y1="52" x2="20" y2="52" stroke="${p}" stroke-width="2.2"/><line x1="24" y1="52" x2="34" y2="52" stroke="${a}" stroke-width="2.2"/>
         <line x1="38" y1="52" x2="54" y2="52" stroke="#e2e8f0" stroke-width="2.2"/>`
      );
    case 'layered_dunes':
      return wrap(
        `<path d="M0 24 Q20 14 40 22 T64 20 L64 64 L0 64 Z" fill="#11162b"/>
         <path d="M0 33 Q18 25 32 32 L32 29 Q48 26 64 34 L64 64 L0 64 Z" fill="#182246" stroke="${s}" stroke-width="0.9"/>
         <path d="M0 43 Q22 36 42 42 L42 39 Q54 38 64 44 L64 64 L0 64 Z" fill="#1f3466" stroke="${p}" stroke-width="1"/>
         <path d="M0 53 Q16 46 34 52 L34 49 Q50 47 64 54 L64 64 L0 64 Z" fill="${p}" stroke="#93c5fd" stroke-width="0.9"/>`
      );
    case 'flow_ribbon_brush':
      return wrap(
        `<path d="M4 28 C18 10, 34 44, 60 20" stroke="${p}" stroke-width="3.2" stroke-linecap="round" opacity="0.65"/>
         <path d="M6 34 C22 14, 38 40, 58 26" stroke="${a}" stroke-width="1.6" stroke-linecap="round"/>
         <path d="M8 20 C24 38, 40 12, 56 32" stroke="#cbd5e1" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>
         <path d="M26 52 L22 42 M26 52 L26 40 M26 52 L31 41 M26 52 L35 45" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`
      );
    case 'orbital_globe':
      return wrap(
        `<circle cx="32" cy="32" r="21" stroke="${s}" stroke-width="1.2"/>
         <ellipse cx="32" cy="32" rx="9" ry="21" stroke="${s}" stroke-width="0.8"/>
         <ellipse cx="32" cy="31" rx="25" ry="6.5" stroke="${p}" stroke-width="1.4"/>
         <ellipse cx="32" cy="34" rx="23" ry="5" stroke="${p}" stroke-width="1" opacity="0.6"/>
         <path d="M48 31 A24 6 0 0 1 55 34" stroke="${a}" stroke-width="2.6" stroke-linecap="round"/>
         <circle cx="18" cy="31" r="1.8" fill="${p}"/><circle cx="44" cy="29" r="1.8" fill="${p}"/>`
      );
    case 'contour_vortex':
      return wrap(
        `<path d="M32 10 C46 11, 53 22, 51 35 C49 48, 36 55, 22 50 C11 45, 10 26, 19 16 C23 12, 27 10, 32 10 Z" stroke="${s}" stroke-width="1.3"/>
         <path d="M32 16 C42 17, 46 25, 45 34 C43 43, 34 48, 25 44 C17 40, 17 28, 23 20 Z" stroke="${p}" stroke-width="1.4"/>
         <path d="M32 23 C38 23, 40 28, 39 33 C38 38, 33 41, 28 38 C24 36, 24 29, 27 25 Z" stroke="${p}" stroke-width="1.6"/>
         <ellipse cx="32" cy="30" rx="24" ry="11" stroke="#cbd5e1" stroke-width="0.9" transform="rotate(14 32 30)"/>
         <polygon points="21,31 24.5,27.5 28,31 24.5,34.5" fill="${a}"/>`
      );
    case 'magnetic_dipoles':
      return wrap(
        `<line x1="8" y1="32" x2="56" y2="32" stroke="${s}" stroke-width="0.7" opacity="0.5"/>
         <line x1="32" y1="8" x2="32" y2="56" stroke="${s}" stroke-width="0.7" opacity="0.5"/>
         <path d="M18 32 C10 14, 34 14, 24 26" stroke="${p}" stroke-width="1"/>
         <path d="M40 34 C54 18, 56 46, 40 34" stroke="${p}" stroke-width="1.2"/>
         <path d="M36 34 C24 24, 24 44, 36 34" stroke="${a}" stroke-width="1.1"/>
         <circle cx="18" cy="32" r="4.5" stroke="${p}" stroke-width="1.1"/><circle cx="18" cy="32" r="2" fill="#94a3b8"/>
         <circle cx="40" cy="34" r="5" stroke="#ffffff" stroke-width="1.2"/><circle cx="40" cy="34" r="2.6" fill="${p}"/>
         <circle cx="35" cy="34" r="2" fill="${a}"/>`
      );
    case 'karman_vortex_street':
      return wrap(
        `<circle cx="14" cy="32" r="6.5" stroke="#cbd5e1" stroke-width="1.7"/>
         <path d="M4 18 Q24 18 32 23 T56 20" stroke="${s}" stroke-width="1.1"/>
         <path d="M4 25 Q22 25 32 28 T56 26" stroke="${p}" stroke-width="1.2"/>
         <path d="M4 39 Q22 39 32 36 T56 38" stroke="${p}" stroke-width="1.2"/>
         <path d="M4 46 Q24 46 32 42 T56 45" stroke="${s}" stroke-width="1.1"/>
         <circle cx="33" cy="25" r="3.5" stroke="${p}" stroke-width="1.2"/><circle cx="33" cy="25" r="1.2" fill="${a}"/>
         <circle cx="46" cy="38" r="3.5" stroke="${p}" stroke-width="1.2"/><circle cx="46" cy="38" r="1.2" fill="${a}"/>`
      );
    case 'polar_eq_rings':
      return wrap(
        `<circle cx="32" cy="32" r="23" stroke="${s}" stroke-width="0.9"/>
         <circle cx="32" cy="32" r="8" stroke="${a}" stroke-width="1.2"/>
         <g stroke-width="2.6" stroke-linecap="butt">
           <line x1="32" y1="21" x2="32" y2="12" stroke="${p}"/>
           <line x1="40" y1="24" x2="46" y2="18" stroke="${s}"/>
           <line x1="43" y1="32" x2="52" y2="32" stroke="${p}"/>
           <line x1="40" y1="40" x2="48" y2="48" stroke="${p}"/>
           <line x1="32" y1="43" x2="32" y2="53" stroke="${p}"/>
           <line x1="25" y1="41" x2="19" y2="50" stroke="${a}"/>
           <line x1="21" y1="32" x2="13" y2="32" stroke="${p}"/>
           <line x1="24" y1="24" x2="17" y2="17" stroke="${p}"/>
         </g>`
      );
    case 'arc_tachometer':
      return wrap(
        `<path d="M16 48 A22 22 0 1 1 48 48" stroke="${s}" stroke-width="5" stroke-dasharray="3 2.5"/>
         <path d="M16 48 A22 22 0 0 1 13 24" stroke="${a}" stroke-width="5.2" stroke-dasharray="3 2.5"/>
         <polygon points="32,14 28,7 36,7" fill="#ffffff"/>
         <circle cx="32" cy="32" r="14" stroke="${s}" stroke-width="0.9" stroke-dasharray="1.5 4"/>`
      );
    case 'isometric_voxel_city':
      return wrap(
        `<polygon points="32,14 40,18 32,22 24,18" fill="${a}"/>
         <polygon points="24,18 32,22 32,42 24,38" fill="#b47b16"/>
         <polygon points="40,18 32,22 32,42 40,38" fill="#d9971e"/>
         <polygon points="18,26 26,30 18,34 10,30" fill="${p}"/>
         <polygon points="10,30 18,34 18,48 10,44" fill="${s}"/>
         <polygon points="26,30 18,34 18,48 26,44" fill="#4f649c"/>
         <polygon points="46,28 54,32 46,36 38,32" fill="${p}"/>
         <polygon points="38,32 46,36 46,50 38,46" fill="${s}"/>
         <polygon points="54,32 46,36 46,50 54,46" fill="#4f649c"/>
         <polyline points="32,14 32,7 42,7" stroke="${a}" stroke-width="1.3"/>`
      );
    case 'neural_synapse':
      return wrap(
        `<g stroke="${s}" stroke-width="0.7" opacity="0.65">
           <line x1="11" y1="14" x2="32" y2="18"/><line x1="11" y1="26" x2="32" y2="32"/>
           <line x1="11" y1="38" x2="32" y2="46"/><line x1="11" y1="50" x2="32" y2="32"/>
           <line x1="32" y1="18" x2="53" y2="26"/><line x1="32" y1="32" x2="53" y2="40"/>
           <line x1="32" y1="46" x2="53" y2="50"/>
         </g>
         <polyline points="11,38 32,18 53,26" stroke="${a}" stroke-width="1.5"/>
         <polyline points="11,50 32,32 53,14" stroke="${a}" stroke-width="1.4"/>
         <g fill="${p}">
           <circle cx="11" cy="14" r="2.2"/><circle cx="11" cy="26" r="2.6"/><circle cx="11" cy="38" r="2.2"/><circle cx="11" cy="50" r="2.2"/>
           <circle cx="53" cy="14" r="2.2" fill="${a}"/><circle cx="53" cy="26" r="2.2" fill="${a}"/><circle cx="53" cy="40" r="2"/><circle cx="53" cy="50" r="2"/>
         </g>
         <circle cx="32" cy="18" r="2.6" fill="${bg}" stroke="${a}" stroke-width="1.4"/>
         <circle cx="32" cy="32" r="2.6" fill="${bg}" stroke="${p}" stroke-width="1.3"/>
         <circle cx="32" cy="46" r="2.6" fill="${bg}" stroke="${p}" stroke-width="1.3"/>`
      );
    case 'target_array':
      return wrap(
        `<circle cx="24" cy="26" r="13" fill="${a}" opacity="0.88"/><circle cx="24" cy="26" r="9" fill="${bg}"/><circle cx="24" cy="26" r="5.5" fill="${a}"/><circle cx="24" cy="26" r="2.2" fill="#cbd5e1"/>
         <circle cx="46" cy="22" r="8" fill="${s}"/><circle cx="46" cy="22" r="5" fill="${bg}"/><circle cx="46" cy="22" r="2.5" fill="${p}"/>
         <circle cx="43" cy="44" r="10" fill="${a}" opacity="0.82"/><circle cx="43" cy="44" r="6.5" fill="${bg}"/><circle cx="43" cy="44" r="3" fill="${a}"/>
         <circle cx="16" cy="48" r="6.5" fill="#e2e8f0"/><circle cx="16" cy="48" r="3.8" fill="${bg}"/><circle cx="16" cy="48" r="1.6" fill="${p}"/>`
      );
    case 'step_sequencer_score':
      return wrap(
        `<line x1="8" y1="18" x2="56" y2="18" stroke="${s}" stroke-width="0.7"/><line x1="8" y1="30" x2="56" y2="30" stroke="${s}" stroke-width="0.7"/>
         <line x1="8" y1="42" x2="56" y2="42" stroke="${s}" stroke-width="0.7"/><line x1="8" y1="52" x2="56" y2="52" stroke="${s}" stroke-width="0.7"/>
         <rect x="10" y="13" width="12" height="3" fill="${a}"/><rect x="26" y="13" width="14" height="3" fill="${a}"/><rect x="44" y="13" width="10" height="3" fill="${a}"/>
         <rect x="14" y="24" width="6" height="3" fill="${p}"/><rect x="28" y="24" width="8" height="3" fill="${p}"/><rect x="42" y="24" width="6" height="3" fill="${p}"/>
         <rect x="18" y="36" width="5" height="4" fill="#cbd5e1"/><rect x="34" y="36" width="6" height="4" fill="#cbd5e1"/>
         <line x1="25" y1="8" x2="25" y2="56" stroke="${a}" stroke-width="1.5"/>`
      );
    case 'gravity_funnel':
      return wrap(
        `<ellipse cx="32" cy="18" rx="24" ry="8" stroke="${p}" stroke-width="1.1"/>
         <ellipse cx="32" cy="24" rx="17" ry="6" stroke="${p}" stroke-width="1.1"/>
         <ellipse cx="32" cy="31" rx="11" ry="4" stroke="#93c5fd" stroke-width="1.1"/>
         <ellipse cx="32" cy="40" rx="6.5" ry="2.6" stroke="${a}" stroke-width="1.2"/>
         <ellipse cx="32" cy="50" rx="4.5" ry="1.8" stroke="${a}" stroke-width="1.4"/>
         <path d="M8 18 C16 26, 26 36, 27.5 50" stroke="${a}" stroke-width="1" opacity="0.8"/>
         <path d="M56 18 C48 26, 38 36, 36.5 50" stroke="${a}" stroke-width="1" opacity="0.8"/>
         <path d="M32 10 L32 52" stroke="${p}" stroke-width="0.8" opacity="0.6"/>`
      );
    case 'grain_nebula':
      return wrap(
        `<defs><radialGradient id="gn_${id}" cx="45%" cy="55%" r="60%"><stop offset="0%" stop-color="${p}" stop-opacity="0.7"/><stop offset="60%" stop-color="${s}" stop-opacity="0.35"/><stop offset="100%" stop-color="${bg}" stop-opacity="0"/></radialGradient></defs>
         <rect x="4" y="4" width="56" height="56" rx="8" fill="url(#gn_${id})"/>
         <circle cx="20" cy="24" r="1.2" fill="#e2e8f0" opacity="0.5"/><circle cx="38" cy="19" r="1.1" fill="${p}" opacity="0.7"/>
         <circle cx="44" cy="40" r="1.4" fill="${a}" opacity="0.6"/><circle cx="28" cy="44" r="1" fill="#e2e8f0" opacity="0.5"/>`
      );
    // === 20 EXPANDED REACTIVE VISUALS ===
    case 'harmonic_spirograph':
      return wrap(
        `<ellipse cx="32" cy="32" rx="20" ry="8" stroke="${p}" stroke-width="1.2"/>
         <ellipse cx="32" cy="32" rx="20" ry="8" stroke="${p}" stroke-width="1.2" transform="rotate(60 32 32)"/>
         <ellipse cx="32" cy="32" rx="20" ry="8" stroke="${a}" stroke-width="1.3" transform="rotate(120 32 32)"/>
         <circle cx="32" cy="32" r="3" fill="${a}"/>`
      );
    case 'pendulum_wave_array':
      return wrap(
        `<line x1="10" y1="12" x2="54" y2="12" stroke="${s}" stroke-width="1.2"/>
         <line x1="16" y1="12" x2="14" y2="34" stroke="${p}" stroke-width="1"/><circle cx="14" cy="34" r="2.4" fill="${p}"/>
         <line x1="24" y1="12" x2="27" y2="40" stroke="${p}" stroke-width="1"/><circle cx="27" cy="40" r="2.6" fill="${a}"/>
         <line x1="32" y1="12" x2="36" y2="46" stroke="${p}" stroke-width="1"/><circle cx="36" cy="46" r="2.4" fill="${p}"/>
         <line x1="40" y1="12" x2="38" y2="50" stroke="${p}" stroke-width="1"/><circle cx="38" cy="50" r="2.6" fill="${a}"/>
         <line x1="48" y1="12" x2="50" y2="44" stroke="${p}" stroke-width="1"/><circle cx="50" cy="44" r="2.2" fill="${p}"/>`
      );
    case 'cymatics_chladni':
      return wrap(
        `<rect x="10" y="10" width="44" height="44" rx="4" stroke="${s}" stroke-width="1"/>
         <path d="M12 32 Q32 12 52 32 Q32 52 12 32 Z" stroke="${p}" stroke-width="1.4"/>
         <path d="M32 12 Q46 32 32 52 Q18 32 32 12 Z" stroke="${a}" stroke-width="1.3"/>
         <circle cx="32" cy="32" r="3" fill="#f8fafc"/>`
      );
    case 'voronoi_pulse_cells':
      return wrap(
        `<polygon points="10,14 30,10 26,30 10,32" stroke="${p}" stroke-width="1.2" fill="${s}" fill-opacity="0.3"/>
         <polygon points="30,10 54,14 48,34 26,30" stroke="${a}" stroke-width="1.5" fill="${a}" fill-opacity="0.22"/>
         <polygon points="10,32 26,30 34,54 12,52" stroke="${p}" stroke-width="1.2"/>
         <polygon points="26,30 48,34 54,52 34,54" stroke="${p}" stroke-width="1.2" fill="${s}" fill-opacity="0.25"/>`
      );
    case 'lissajous_ribbon_knot':
      return wrap(
        `<path d="M14 32 C14 14, 34 14, 32 32 C30 50, 50 50, 50 32 C50 14, 30 14, 32 32 C34 50, 14 50, 14 32" stroke="${p}" stroke-width="2"/>
         <circle cx="22" cy="19" r="2.5" fill="${a}"/><circle cx="42" cy="45" r="2.5" fill="${a}"/>`
      );
    case 'polar_aurora_curtain':
      return wrap(
        `<path d="M8 46 Q20 18 32 34 T56 22" stroke="${p}" stroke-width="2.2" fill="none"/>
         <line x1="16" y1="30" x2="16" y2="52" stroke="${p}" stroke-width="2" opacity="0.6"/>
         <line x1="24" y1="22" x2="24" y2="50" stroke="${a}" stroke-width="2.2" opacity="0.8"/>
         <line x1="34" y1="28" x2="34" y2="52" stroke="${p}" stroke-width="2" opacity="0.7"/>
         <line x1="46" y1="18" x2="46" y2="48" stroke="#93c5fd" stroke-width="2" opacity="0.75"/>`
      );
    case 'seismic_drum_recorder':
      return wrap(
        `<polyline points="6,18 18,18 22,12 26,24 30,16 34,18 58,18" stroke="${p}" stroke-width="1.3"/>
         <polyline points="6,32 24,32 28,22 32,42 36,26 40,34 58,32" stroke="${a}" stroke-width="1.7"/>
         <polyline points="6,46 14,46 18,42 22,50 26,46 58,46" stroke="${s}" stroke-width="1.3"/>`
      );
    case 'prism_refraction_beams':
      return wrap(
        `<line x1="6" y1="36" x2="26" y2="32" stroke="#f8fafc" stroke-width="2"/>
         <polygon points="32,14 48,46 16,46" stroke="${p}" stroke-width="1.6" fill="${s}" fill-opacity="0.25"/>
         <line x1="39" y1="29" x2="58" y2="20" stroke="${a}" stroke-width="1.8"/>
         <line x1="41" y1="33" x2="58" y2="32" stroke="${p}" stroke-width="1.8"/>
         <line x1="43" y1="37" x2="58" y2="44" stroke="#38bdf8" stroke-width="1.6"/>`
      );
    case 'hex_honeycomb_eq':
      return wrap(
        `<polygon points="32,22 40,27 40,37 32,42 24,37 24,27" stroke="${a}" stroke-width="1.8" fill="${a}" fill-opacity="0.25"/>
         <polygon points="20,14 28,19 28,27 20,32 12,27 12,19" stroke="${p}" stroke-width="1.2"/>
         <polygon points="44,14 52,19 52,27 44,32 36,27 36,19" stroke="${p}" stroke-width="1.2"/>
         <polygon points="20,36 28,41 28,49 20,54 12,49 12,41" stroke="${s}" stroke-width="1.2"/>
         <polygon points="44,36 52,41 52,49 44,54 36,49 36,41" stroke="${p}" stroke-width="1.2"/>`
      );
    case 'orbit_orrery_rings':
      return wrap(
        `<circle cx="32" cy="32" r="4" fill="${a}"/>
         <circle cx="32" cy="32" r="11" stroke="${s}" stroke-width="1"/>
         <circle cx="32" cy="32" r="18" stroke="${p}" stroke-width="1.1"/>
         <circle cx="32" cy="32" r="24" stroke="${s}" stroke-width="0.9" stroke-dasharray="3 2"/>
         <circle cx="43" cy="32" r="2.2" fill="#f8fafc"/><circle cx="20" cy="18" r="2.5" fill="${p}"/><circle cx="48" cy="48" r="2.2" fill="${a}"/>`
      );
    case 'moire_interference':
      return wrap(
        `<circle cx="27" cy="32" r="18" stroke="${p}" stroke-width="1"/><circle cx="27" cy="32" r="12" stroke="${p}" stroke-width="1"/><circle cx="27" cy="32" r="6" stroke="${p}" stroke-width="1"/>
         <circle cx="37" cy="32" r="18" stroke="${a}" stroke-width="1" opacity="0.85"/><circle cx="37" cy="32" r="12" stroke="${a}" stroke-width="1" opacity="0.85"/><circle cx="37" cy="32" r="6" stroke="${a}" stroke-width="1" opacity="0.85"/>`
      );
    case 'waterfall_spectrogram':
      return wrap(
        `<rect x="8" y="10" width="48" height="44" rx="3" fill="#0f172a"/>
         <rect x="10" y="14" width="44" height="6" fill="${s}" opacity="0.6"/>
         <rect x="10" y="23" width="36" height="6" fill="${p}" opacity="0.8"/>
         <rect x="10" y="32" width="42" height="7" fill="${a}" opacity="0.9"/>
         <rect x="10" y="42" width="28" height="6" fill="${p}" opacity="0.65"/>`
      );
    case 'oscilloscope_ribbon_3d':
      return wrap(
        `<path d="M10 18 Q24 10 38 18 T56 16" stroke="${s}" stroke-width="1.2"/>
         <path d="M8 28 Q22 18 36 28 T56 26" stroke="${p}" stroke-width="1.5"/>
         <path d="M6 39 Q20 26 36 39 T58 36" stroke="${a}" stroke-width="1.9"/>
         <path d="M4 50 Q20 40 36 50 T60 48" stroke="${p}" stroke-width="1.4"/>`
      );
    case 'constellation_mesh':
      return wrap(
        `<polygon points="14,22 34,14 28,38" stroke="${p}" stroke-width="1.1" fill="${p}" fill-opacity="0.14"/>
         <polygon points="34,14 52,28 28,38" stroke="${a}" stroke-width="1.4" fill="${a}" fill-opacity="0.16"/>
         <line x1="28" y1="38" x2="46" y2="50" stroke="${s}" stroke-width="1"/>
         <circle cx="14" cy="22" r="2.2" fill="${p}"/><circle cx="34" cy="14" r="2.5" fill="${a}"/>
         <circle cx="52" cy="28" r="2.2" fill="${p}"/><circle cx="28" cy="38" r="2.6" fill="#f8fafc"/><circle cx="46" cy="50" r="2" fill="${p}"/>`
      );
    case 'pulse_rings_sonar':
      return wrap(
        `<circle cx="22" cy="32" r="6" stroke="${a}" stroke-width="1.5"/><circle cx="22" cy="32" r="13" stroke="${p}" stroke-width="1.1" opacity="0.7"/>
         <circle cx="42" cy="32" r="6" stroke="${p}" stroke-width="1.5"/><circle cx="42" cy="32" r="13" stroke="${a}" stroke-width="1.1" opacity="0.7"/>
         <circle cx="22" cy="32" r="2" fill="${a}"/><circle cx="42" cy="32" r="2" fill="${p}"/>`
      );
    case 'kinetic_bar_mirror':
      return wrap(
        `<line x1="8" y1="32" x2="56" y2="32" stroke="${s}" stroke-width="1"/>
         <rect x="12" y="22" width="3" height="20" rx="1.5" fill="${p}"/>
         <rect x="19" y="16" width="3" height="32" rx="1.5" fill="${p}"/>
         <rect x="26" y="12" width="3" height="40" rx="1.5" fill="${a}"/>
         <rect x="33" y="18" width="3" height="28" rx="1.5" fill="${p}"/>
         <rect x="40" y="14" width="3" height="36" rx="1.5" fill="${a}"/>
         <rect x="47" y="23" width="3" height="18" rx="1.5" fill="${s}"/>`
      );
    case 'radial_string_harp':
      return wrap(
        `<circle cx="32" cy="32" r="22" stroke="${s}" stroke-width="1.1"/>
         <line x1="32" y1="10" x2="51" y2="43" stroke="${p}" stroke-width="1"/>
         <line x1="47" y1="16" x2="17" y2="48" stroke="${a}" stroke-width="1.3"/>
         <line x1="54" y1="32" x2="13" y2="21" stroke="${p}" stroke-width="1"/>
         <line x1="17" y1="16" x2="47" y2="48" stroke="${p}" stroke-width="1"/>
         <line x1="10" y1="32" x2="51" y2="21" stroke="${a}" stroke-width="1.1"/>`
      );
    case 'fluid_ripple_caustics':
      return wrap(
        `<ellipse cx="32" cy="36" rx="24" ry="10" stroke="${s}" stroke-width="1.1"/>
         <ellipse cx="32" cy="34" rx="17" ry="7" stroke="${p}" stroke-width="1.3"/>
         <ellipse cx="32" cy="31" rx="10" ry="4.2" stroke="${a}" stroke-width="1.6"/>
         <circle cx="32" cy="28" r="2.2" fill="#f8fafc"/>`
      );
    case 'quantum_lattice_cube':
      return wrap(
        `<rect x="13" y="13" width="38" height="38" stroke="${p}" stroke-width="1.2"/>
         <rect x="22" y="22" width="20" height="20" stroke="${a}" stroke-width="1.5"/>
         <line x1="13" y1="13" x2="22" y2="22" stroke="${s}" stroke-width="1.1"/>
         <line x1="51" y1="13" x2="42" y2="22" stroke="${s}" stroke-width="1.1"/>
         <line x1="13" y1="51" x2="22" y2="42" stroke="${s}" stroke-width="1.1"/>
         <line x1="51" y1="51" x2="42" y2="42" stroke="${s}" stroke-width="1.1"/>`
      );
    case 'laser_tunnel_rings':
      return wrap(
        `<polygon points="32,8 50,18 50,46 32,56 14,46 14,18" stroke="${s}" stroke-width="1.1"/>
         <polygon points="32,15 44,22 44,42 32,49 20,42 20,22" stroke="${p}" stroke-width="1.3"/>
         <polygon points="32,22 39,26 39,38 32,42 25,38 25,26" stroke="${a}" stroke-width="1.6"/>
         <circle cx="32" cy="32" r="2" fill="#f8fafc"/>`
      );
  }
}
