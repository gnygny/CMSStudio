import type {
  BackgroundBlockConfig,
  KineticTextAnimationId,
  KineticTextCategory,
  KineticTextConfig,
  KineticTextEasing,
  KineticTextShadowPreset,
  KineticTextStepMode,
  KineticTextTimelineStep,
  KineticTextTrigger,
} from '../types/cms';
import {
  buildBackgroundBlockStyleVars,
  normalizeBackgroundBlock,
  renderBackgroundGeneratorLayerHtml,
} from './visualBlocks';

export interface KineticTextAnimationMeta {
  id: KineticTextAnimationId;
  index: string; // '01' .. '36'
  name: string;
  category: KineticTextCategory;
  description: string;
  defaultDurationMs: number;
  usesSecondaryText?: boolean;
  sampleWord: string;
  sampleSecondaryWord?: string;
}

export const KINETIC_TEXT_ANIMATIONS: readonly KineticTextAnimationMeta[] = [
  {
    id: 'typewriter',
    index: '01',
    name: 'Typewriter',
    category: 'reveal',
    description: 'Sequential character typing with crisp blinking accent cursor.',
    defaultDurationMs: 1400,
    sampleWord: 'MOTION',
  },
  {
    id: 'decode',
    index: '02',
    name: 'Decode',
    category: 'reveal',
    description: 'Cipher symbol scramble resolving left-to-right into crisp type.',
    defaultDurationMs: 1500,
    sampleWord: 'MOTION',
  },
  {
    id: 'wave',
    index: '03',
    name: 'Wave',
    category: 'physics',
    description: 'Smooth sinusoidal vertical wave rippling across every glyph.',
    defaultDurationMs: 1400,
    sampleWord: 'MOTION',
  },
  {
    id: 'glitch',
    index: '04',
    name: 'Glitch',
    category: 'stylized',
    description: 'Chromatic RGB/accent split ghosts and sharp horizontal jitter.',
    defaultDurationMs: 1300,
    sampleWord: 'MOTION',
  },
  {
    id: 'shine',
    index: '05',
    name: 'Shine',
    category: 'stylized',
    description: 'Luminous metallic gloss sheen sweeping diagonally across letters.',
    defaultDurationMs: 1400,
    sampleWord: 'MOTION',
  },
  {
    id: 'split-flap',
    index: '06',
    name: 'Split-Flap',
    category: 'morph',
    description: 'Mechanical departure-board hinged tiles flipping into place.',
    defaultDurationMs: 1600,
    sampleWord: 'MOTION',
  },
  {
    id: 'blur-in',
    index: '07',
    name: 'Blur In',
    category: 'reveal',
    description: 'Sequential Gaussian optical defocus clearing to razor-sharp ink.',
    defaultDurationMs: 1300,
    sampleWord: 'MOTION',
  },
  {
    id: 'rise',
    index: '08',
    name: 'Rise',
    category: 'reveal',
    description: 'Baseline-clipped editorial mask sliding characters upward into view.',
    defaultDurationMs: 1200,
    sampleWord: 'MOTION',
  },
  {
    id: 'stretch',
    index: '09',
    name: 'Stretch',
    category: 'physics',
    description: 'Elastic squash-and-stretch ripple expanding vertically per glyph.',
    defaultDurationMs: 1350,
    sampleWord: 'MOTION',
  },
  {
    id: 'outline',
    index: '10',
    name: 'Outline',
    category: 'stylized',
    description: 'Hollow wireframe stroke filling smoothly into solid ink.',
    defaultDurationMs: 1400,
    sampleWord: 'MOTION',
  },
  {
    id: 'odometer',
    index: '11',
    name: 'Odometer',
    category: 'morph',
    description: 'Vertical spinning drum counter rolling from secondary to primary text.',
    defaultDurationMs: 1600,
    usesSecondaryText: true,
    sampleWord: '2026',
    sampleSecondaryWord: '2000',
  },
  {
    id: 'gooey-morph',
    index: '12',
    name: 'Gooey Morph',
    category: 'morph',
    description: 'Liquid blur-contrast morph melting secondary text into primary.',
    defaultDurationMs: 1700,
    usesSecondaryText: true,
    sampleWord: 'SHIP',
    sampleSecondaryWord: 'IDEA',
  },
  {
    id: 'drop',
    index: '13',
    name: 'Drop',
    category: 'physics',
    description: 'Gravity drop from above with spring bounce and accent spark.',
    defaultDurationMs: 1350,
    sampleWord: 'MOTION',
  },
  {
    id: 'pop',
    index: '14',
    name: 'Pop',
    category: 'physics',
    description: 'Playful elastic scale-pop with alternating kinetic tilt.',
    defaultDurationMs: 1250,
    sampleWord: 'MOTION',
  },
  {
    id: 'flip',
    index: '15',
    name: 'Flip',
    category: 'transform',
    description: '3D perspective horizontal card flip per character.',
    defaultDurationMs: 1350,
    sampleWord: 'MOTION',
  },
  {
    id: 'fold',
    index: '16',
    name: 'Fold',
    category: 'transform',
    description: 'Top-hinged 3D paper fold unfolding flat toward the viewer.',
    defaultDurationMs: 1350,
    sampleWord: 'MOTION',
  },
  {
    id: 'tracking',
    index: '17',
    name: 'Tracking',
    category: 'transform',
    description: 'Architectural letter-spacing expansion snapping back tight.',
    defaultDurationMs: 1400,
    sampleWord: 'MOTION',
  },
  {
    id: 'marker',
    index: '18',
    name: 'Marker',
    category: 'stylized',
    description: 'Bold accent highlighter sweep inverting text to crisp contrast.',
    defaultDurationMs: 1400,
    sampleWord: 'MOTION',
  },
  {
    id: 'squiggle',
    index: '19',
    name: 'Squiggle',
    category: 'physics',
    description: 'Organic playful undulation with expressive hand-drawn wave energy.',
    defaultDurationMs: 1400,
    sampleWord: 'MOTION',
  },
  {
    id: 'block-reveal',
    index: '20',
    name: 'Block Reveal',
    category: 'reveal',
    description: 'Solid editorial curtain wipe unveiling crisp lettering underneath.',
    defaultDurationMs: 1300,
    sampleWord: 'MOTION',
  },
  {
    id: 'shuffle',
    index: '21',
    name: 'Shuffle',
    category: 'transform',
    description: 'Letters scatter into scrambled positions before snapping in order.',
    defaultDurationMs: 1500,
    sampleWord: 'MOTION',
  },
  {
    id: 'boil',
    index: '22',
    name: 'Boil',
    category: 'stylized',
    description: 'Stop-motion cel-animation micro-jitter stepped at classic film cadence.',
    defaultDurationMs: 1400,
    sampleWord: 'MOTION',
  },
  {
    id: 'neon',
    index: '23',
    name: 'Neon',
    category: 'stylized',
    description: 'Warm luminous neon halo flicker and breathing tube glow.',
    defaultDurationMs: 1500,
    sampleWord: 'MOTION',
  },
  {
    id: 'fall-apart',
    index: '24',
    name: 'Fall Apart',
    category: 'physics',
    description: 'Letters fracture, tumble outward with rotation, then reassemble.',
    defaultDurationMs: 1600,
    sampleWord: 'MOTION',
  },
  {
    id: 'converge',
    index: '25',
    name: 'Converge',
    category: 'reveal',
    description: 'Characters fly inward from outer edges and lock into alignment.',
    defaultDurationMs: 1350,
    sampleWord: 'MOTION',
  },
  {
    id: 'particles',
    index: '26',
    name: 'Particles',
    category: 'stylized',
    description: 'Bursting micro-dot sparks orbiting and coalescing into solid type.',
    defaultDurationMs: 1500,
    sampleWord: 'MOTION',
  },
  {
    id: 'swing',
    index: '27',
    name: 'Swing',
    category: 'physics',
    description: 'Top-hinged damped pendulum swing cascading across glyphs.',
    defaultDurationMs: 1450,
    sampleWord: 'MOTION',
  },
  {
    id: 'weight-wave',
    index: '28',
    name: 'Weight Wave',
    category: 'transform',
    description: 'Optical boldness wave rippling smoothly from thin to heavy.',
    defaultDurationMs: 1450,
    sampleWord: 'MOTION',
  },
  {
    id: 'skew',
    index: '29',
    name: 'Skew',
    category: 'transform',
    description: 'Kinetic whip-shear slanting sharply before rebounding upright.',
    defaultDurationMs: 1300,
    sampleWord: 'MOTION',
  },
  {
    id: 'extrude',
    index: '30',
    name: 'Extrude',
    category: 'stylized',
    description: 'Stepped isometric 3D layered extrusion fanning out in accent & ink.',
    defaultDurationMs: 1450,
    sampleWord: 'MOTION',
  },
  {
    id: 'pixelate',
    index: '31',
    name: 'Pixelate',
    category: 'reveal',
    description: 'Coarse blocky mosaic stepping cleanly into razor-sharp lettering.',
    defaultDurationMs: 1400,
    sampleWord: 'MOTION',
  },
  {
    id: 'retype',
    index: '32',
    name: 'Retype',
    category: 'morph',
    description: 'Erases secondary text with cursor then types out the final word.',
    defaultDurationMs: 1800,
    usesSecondaryText: true,
    sampleWord: 'FINAL',
    sampleSecondaryWord: 'DRAFT',
  },
  {
    id: 'hop',
    index: '33',
    name: 'Hop',
    category: 'physics',
    description: 'Sequential energetic hop highlighting each airborne letter in accent.',
    defaultDurationMs: 1400,
    sampleWord: 'MOTION',
  },
  {
    id: 'split',
    index: '34',
    name: 'Split',
    category: 'transform',
    description: 'Horizontal top and bottom slices shear apart and snap seamlessly.',
    defaultDurationMs: 1350,
    sampleWord: 'MOTION',
  },
  {
    id: 'echo',
    index: '35',
    name: 'Echo',
    category: 'stylized',
    description: 'Multi-layer translucent trailing echo copies fanning behind text.',
    defaultDurationMs: 1450,
    sampleWord: 'MOTION',
  },
  {
    id: 'ring',
    index: '36',
    name: 'Ring',
    category: 'transform',
    description: 'Circular orbiting badge of characters rotating with accent highlights.',
    defaultDurationMs: 2000,
    sampleWord: 'MOTION',
  },
] as const;

export const KINETIC_TEXT_ANIMATION_MAP: Record<KineticTextAnimationId, KineticTextAnimationMeta> =
  KINETIC_TEXT_ANIMATIONS.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {} as Record<KineticTextAnimationId, KineticTextAnimationMeta>);

export const KINETIC_TEXT_CATEGORIES: ReadonlyArray<{
  id: 'all' | KineticTextCategory;
  label: string;
}> = [
  { id: 'all', label: 'All 36' },
  { id: 'reveal', label: 'Reveal' },
  { id: 'physics', label: 'Physics' },
  { id: 'transform', label: 'Transform' },
  { id: 'stylized', label: 'Stylized' },
  { id: 'morph', label: 'Morph & Type' },
];

export const KINETIC_FONT_PRESETS: ReadonlyArray<{
  label: string;
  value: string;
  category: string;
}> = [
  { label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', system-ui, sans-serif", category: 'Geometric' },
  { label: 'Bricolage Grotesque', value: "'Bricolage Grotesque', system-ui, sans-serif", category: 'Expressive' },
  { label: 'Space Grotesk', value: "'Space Grotesk', system-ui, sans-serif", category: 'Swiss Tech' },
  { label: 'Syne', value: "'Syne', system-ui, sans-serif", category: 'Avant-Garde' },
  { label: 'Archivo Black / Bold', value: "'Archivo', system-ui, sans-serif", category: 'Editorial' },
  { label: 'Oswald', value: "'Oswald', system-ui, sans-serif", category: 'Condensed' },
  { label: 'Playfair Display', value: "'Playfair Display', Georgia, serif", category: 'Serif' },
  { label: 'Fraunces', value: "'Fraunces', Georgia, serif", category: 'Soft Serif' },
  { label: 'JetBrains Mono', value: "'JetBrains Mono', ui-monospace, monospace", category: 'Monospace' },
  { label: 'System Bold Sans', value: "system-ui, -apple-system, 'Segoe UI', sans-serif", category: 'System' },
];

export interface KineticComboPreset {
  id: string;
  name: string;
  subtitle: string;
  steps: Array<{
    animationId: KineticTextAnimationId;
    durationMs: number;
    delayMs?: number;
    overlapMs?: number;
    intensity?: number;
    easing?: KineticTextEasing;
    mode?: KineticTextStepMode;
  }>;
}

export const KINETIC_COMBO_PRESETS: readonly KineticComboPreset[] = [
  {
    id: 'editorial-signature',
    name: 'Editorial Signature',
    subtitle: 'Rise → Marker → Shine',
    steps: [
      { animationId: 'rise', durationMs: 1100, easing: 'ease-out', mode: 'sequence' },
      { animationId: 'marker', durationMs: 1300, delayMs: 150, easing: 'ease-in-out', mode: 'sequence' },
      { animationId: 'shine', durationMs: 1300, overlapMs: 200, easing: 'ease-in-out', mode: 'sequence' },
    ],
  },
  {
    id: 'cyber-signal',
    name: 'Cyber Signal',
    subtitle: 'Decode → Glitch + Neon',
    steps: [
      { animationId: 'decode', durationMs: 1400, easing: 'snappy', mode: 'sequence' },
      { animationId: 'glitch', durationMs: 1200, delayMs: 100, easing: 'snappy', mode: 'sequence' },
      { animationId: 'neon', durationMs: 1400, mode: 'parallel', easing: 'ease-in-out' },
    ],
  },
  {
    id: 'playful-kinetic',
    name: 'Playful Kinetic',
    subtitle: 'Drop → Hop → Pop',
    steps: [
      { animationId: 'drop', durationMs: 1200, easing: 'spring', mode: 'sequence' },
      { animationId: 'hop', durationMs: 1300, delayMs: 120, easing: 'ease-in-out', mode: 'sequence' },
      { animationId: 'pop', durationMs: 1100, delayMs: 100, easing: 'spring', mode: 'sequence' },
    ],
  },
  {
    id: 'draft-to-final',
    name: 'Draft to Final',
    subtitle: 'Retype → Extrude → Echo',
    steps: [
      { animationId: 'retype', durationMs: 1800, easing: 'linear', mode: 'sequence' },
      { animationId: 'extrude', durationMs: 1350, delayMs: 150, easing: 'ease-out', mode: 'sequence' },
      { animationId: 'echo', durationMs: 1350, overlapMs: 250, easing: 'ease-in-out', mode: 'sequence' },
    ],
  },
];

const VALID_ANIMATION_IDS = new Set<string>(KINETIC_TEXT_ANIMATIONS.map((a) => a.id));
const VALID_EASINGS = new Set<KineticTextEasing>(['ease-out', 'ease-in-out', 'spring', 'linear', 'snappy']);
const VALID_SHADOWS = new Set<KineticTextShadowPreset>(['none', 'soft', 'hard', 'glow', 'extrude-3d', 'custom']);
const VALID_TRIGGERS = new Set<KineticTextTrigger>(['auto', 'on-scroll', 'on-hover', 'on-click']);

export function sanitizeKineticColor(input: unknown, fallback: string): string {
  const raw = String(input ?? '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(raw)) return raw;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(raw)) {
    return raw;
  }
  if (/^hsla?\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(raw)) {
    return raw;
  }
  if (raw === 'transparent') return 'transparent';
  return fallback;
}

export function sanitizeKineticFontFamily(input: unknown): string {
  const raw = String(input ?? '').trim();
  if (!raw) return KINETIC_FONT_PRESETS[0].value;
  // Strip dangerous CSS tokens like ; } { < > url( expression(
  const cleaned = raw
    .replace(/[;{}<>\\]/g, '')
    .replace(/url\s*\(/gi, '')
    .replace(/expression\s*\(/gi, '')
    .slice(0, 120)
    .trim();
  return cleaned || KINETIC_FONT_PRESETS[0].value;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function createKineticStep(
  animationId: KineticTextAnimationId = 'rise',
  overrides?: Partial<KineticTextTimelineStep>
): KineticTextTimelineStep {
  const meta = KINETIC_TEXT_ANIMATION_MAP[animationId] || KINETIC_TEXT_ANIMATIONS[0];
  return {
    id: overrides?.id || `kt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    animationId: meta.id,
    durationMs: clampNum(overrides?.durationMs ?? meta.defaultDurationMs, 300, 6000, meta.defaultDurationMs),
    delayMs: clampNum(overrides?.delayMs ?? 0, 0, 4000, 0),
    overlapMs: clampNum(overrides?.overlapMs ?? 0, 0, 2000, 0),
    intensity: clampNum(overrides?.intensity ?? 1, 0.25, 2, 1),
    easing: VALID_EASINGS.has(overrides?.easing as KineticTextEasing)
      ? (overrides!.easing as KineticTextEasing)
      : 'ease-out',
    mode: overrides?.mode === 'parallel' ? 'parallel' : 'sequence',
  };
}

export function createDefaultKineticTextConfig(): KineticTextConfig {
  return {
    text: 'MOTION',
    secondaryText: 'DRAFT',
    steps: [
      createKineticStep('rise', { id: 'kt-step-1', durationMs: 1200, delayMs: 0 }),
      createKineticStep('marker', { id: 'kt-step-2', durationMs: 1400, delayMs: 180 }),
    ],
    fontFamily: KINETIC_FONT_PRESETS[0].value,
    fontSizePx: 64,
    fontWeight: 800,
    letterSpacingEm: -0.02,
    lineHeight: 1.12,
    textTransform: 'uppercase',
    textAlign: 'center',
    textColor: '#171717',
    accentColor: '#FF5722',
    backgroundColor: '#F5F3EE',
    transparentBackground: false,
    useBackgroundGenerator: false,
    backgroundGenerator: normalizeBackgroundBlock({
      variant: 'mesh-gradient',
      heading: '',
      subtitle: '',
      ctaLabel: '',
      ctaUrl: '',
      overlayOpacity: 0.15,
    }),
    borderColor: '#E4DFD6',
    showBorder: true,
    paddingX: 40,
    paddingY: 56,
    borderRadiusPx: 16,
    fullWidth: false,
    shadowPreset: 'none',
    shadowX: 0,
    shadowY: 6,
    shadowBlur: 18,
    shadowColor: '#171717',
    shadowOpacity: 0.24,
    strokeWidthPx: 0,
    strokeColor: '#171717',
    trigger: 'auto',
    loop: true,
    loopPauseMs: 700,
    playbackSpeed: 1,
  };
}

export function normalizeKineticTextConfig(input?: Partial<KineticTextConfig> | null): KineticTextConfig {
  const def = createDefaultKineticTextConfig();
  if (!input || typeof input !== 'object') return def;

  const rawSteps = Array.isArray(input.steps) ? input.steps : def.steps;
  const steps: KineticTextTimelineStep[] = rawSteps
    .filter((s) => s && typeof s === 'object')
    .slice(0, 24)
    .map((s, idx) => {
      const animId = VALID_ANIMATION_IDS.has(String(s.animationId))
        ? (s.animationId as KineticTextAnimationId)
        : 'rise';
      return createKineticStep(animId, {
        id: typeof s.id === 'string' && s.id.trim() ? s.id.trim().slice(0, 64) : `kt-step-${idx + 1}`,
        durationMs: s.durationMs,
        delayMs: s.delayMs,
        overlapMs: s.overlapMs,
        intensity: s.intensity,
        easing: s.easing,
        mode: s.mode,
      });
    });

  const textTransform =
    input.textTransform === 'uppercase' ||
    input.textTransform === 'lowercase' ||
    input.textTransform === 'capitalize' ||
    input.textTransform === 'none'
      ? input.textTransform
      : def.textTransform;

  const textAlign =
    input.textAlign === 'left' || input.textAlign === 'right' || input.textAlign === 'center'
      ? input.textAlign
      : def.textAlign;

  return {
    text: String(input.text ?? def.text).slice(0, 200),
    secondaryText: String(input.secondaryText ?? def.secondaryText).slice(0, 200),
    steps,
    fontFamily: sanitizeKineticFontFamily(input.fontFamily ?? def.fontFamily),
    fontSizePx: clampNum(input.fontSizePx, 16, 160, def.fontSizePx),
    fontWeight: clampNum(Math.round(Number(input.fontWeight ?? def.fontWeight) / 100) * 100, 300, 900, def.fontWeight),
    letterSpacingEm: clampNum(input.letterSpacingEm, -0.1, 0.4, def.letterSpacingEm),
    lineHeight: clampNum(input.lineHeight, 0.85, 2.2, def.lineHeight),
    textTransform,
    textAlign,
    textColor: sanitizeKineticColor(input.textColor, def.textColor),
    accentColor: sanitizeKineticColor(input.accentColor, def.accentColor),
    backgroundColor: sanitizeKineticColor(input.backgroundColor, def.backgroundColor),
    transparentBackground: Boolean(input.transparentBackground),
    useBackgroundGenerator: Boolean(input.useBackgroundGenerator) && !Boolean(input.transparentBackground),
    backgroundGenerator: input.backgroundGenerator
      ? normalizeBackgroundBlock({
          ...input.backgroundGenerator,
          heading: '',
          subtitle: '',
          ctaLabel: '',
          ctaUrl: '',
        })
      : def.backgroundGenerator,
    borderColor: sanitizeKineticColor(input.borderColor, def.borderColor),
    showBorder: input.showBorder !== undefined ? Boolean(input.showBorder) : def.showBorder,
    paddingX: clampNum(input.paddingX, 0, 120, def.paddingX),
    paddingY: clampNum(input.paddingY, 8, 160, def.paddingY),
    borderRadiusPx: clampNum(input.borderRadiusPx, 0, 48, def.borderRadiusPx),
    fullWidth: Boolean(input.fullWidth),
    shadowPreset: VALID_SHADOWS.has(input.shadowPreset as KineticTextShadowPreset)
      ? (input.shadowPreset as KineticTextShadowPreset)
      : def.shadowPreset,
    shadowX: clampNum(input.shadowX, -40, 40, def.shadowX),
    shadowY: clampNum(input.shadowY, -40, 40, def.shadowY),
    shadowBlur: clampNum(input.shadowBlur, 0, 80, def.shadowBlur),
    shadowColor: sanitizeKineticColor(input.shadowColor, def.shadowColor),
    shadowOpacity: clampNum(input.shadowOpacity, 0, 1, def.shadowOpacity),
    strokeWidthPx: clampNum(input.strokeWidthPx, 0, 8, def.strokeWidthPx),
    strokeColor: sanitizeKineticColor(input.strokeColor, def.strokeColor),
    trigger: VALID_TRIGGERS.has(input.trigger as KineticTextTrigger)
      ? (input.trigger as KineticTextTrigger)
      : def.trigger,
    loop: input.loop !== undefined ? Boolean(input.loop) : def.loop,
    loopPauseMs: clampNum(input.loopPauseMs, 0, 5000, def.loopPauseMs),
    playbackSpeed: clampNum(input.playbackSpeed, 0.25, 3, def.playbackSpeed),
  };
}

export interface ScheduledKineticStep {
  step: KineticTextTimelineStep;
  index: number;
  startMs: number;
  endMs: number;
  durationMs: number;
  lane: number; // 0 = main track, 1+ = parallel/overlapping visual lane
}

export interface KineticTimelineSchedule {
  items: ScheduledKineticStep[];
  activeDurationMs: number;
  totalCycleMs: number;
}

/**
 * Computes exact start/end times and visual track lanes for a list of timeline steps,
 * supporting sequential chaining, pause delays, overlap crossfades, and parallel stacking.
 */
export function computeKineticTimelineSchedule(
  steps: KineticTextTimelineStep[],
  loopPauseMs = 700,
  playbackSpeed = 1
): KineticTimelineSchedule {
  const speed = clampNum(playbackSpeed, 0.25, 3, 1);
  const items: ScheduledKineticStep[] = [];
  let cursorMs = 0;
  let prevStartMs = 0;
  let maxEndMs = 0;

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const dur = Math.max(150, Math.round(step.durationMs / speed));
    const delay = Math.max(0, Math.round(step.delayMs / speed));
    const overlap = Math.min(dur * 0.85, Math.max(0, Math.round(step.overlapMs / speed)));

    let startMs: number;
    if (i === 0) {
      startMs = delay;
    } else if (step.mode === 'parallel') {
      startMs = prevStartMs + delay;
    } else {
      startMs = Math.max(0, cursorMs - overlap + delay);
    }

    const endMs = startMs + dur;

    // Assign visual lane so overlapping / parallel clips never visually collide on the timeline
    let lane = 0;
    for (let l = 0; l < 6; l++) {
      const collides = items.some(
        (existing) => existing.lane === l && existing.startMs < endMs && existing.endMs > startMs
      );
      if (!collides) {
        lane = l;
        break;
      }
      lane = l + 1;
    }

    items.push({
      step,
      index: i,
      startMs,
      endMs,
      durationMs: dur,
      lane,
    });

    prevStartMs = startMs;
    if (endMs > cursorMs) {
      cursorMs = endMs;
    }
    if (endMs > maxEndMs) {
      maxEndMs = endMs;
    }
  }

  const pauseScaled = Math.max(0, Math.round(clampNum(loopPauseMs, 0, 5000, 700) / speed));
  const activeDurationMs = Math.max(maxEndMs, 0);
  const totalCycleMs = activeDurationMs > 0 ? activeDurationMs + pauseScaled : 1000;

  return {
    items,
    activeDurationMs,
    totalCycleMs,
  };
}

export function applyKineticEasing(t: number, easing: KineticTextEasing): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'linear':
      return x;
    case 'ease-in-out':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'snappy':
      return 1 - Math.pow(1 - x, 4);
    case 'spring': {
      if (x === 0 || x === 1) return x;
      const c4 = (2 * Math.PI) / 3;
      return Math.pow(2, -9 * x) * Math.sin((x * 9 - 0.75) * c4) + 1;
    }
    case 'ease-out':
    default:
      return 1 - Math.pow(1 - x, 3);
  }
}

export function hexToRgba(color: string, opacity: number): string {
  const alpha = Math.max(0, Math.min(1, opacity));
  const c = sanitizeKineticColor(color, '#171717');
  if (c.startsWith('#')) {
    let hex = c.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((ch) => ch + ch)
        .join('');
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return `rgba(${r}, ${g}, ${b}, ${Number(alpha.toFixed(3))})`;
      }
    }
  }
  return c;
}

export function buildKineticTextShadowCss(cfg: KineticTextConfig): string {
  const accent = sanitizeKineticColor(cfg.accentColor, '#FF5722');
  const ink = sanitizeKineticColor(cfg.textColor, '#171717');
  switch (cfg.shadowPreset) {
    case 'none':
      return 'none';
    case 'soft':
      return `0 8px 24px ${hexToRgba(ink, 0.22)}`;
    case 'hard':
      return `4px 4px 0px ${accent}`;
    case 'glow':
      return `0 0 12px ${hexToRgba(accent, 0.65)}, 0 0 28px ${hexToRgba(accent, 0.35)}`;
    case 'extrude-3d':
      return `1px 1px 0 ${accent}, 2px 2px 0 ${accent}, 3px 3px 0 ${accent}, 4px 4px 0 ${ink}, 5px 5px 0 ${ink}`;
    case 'custom': {
      const col = hexToRgba(cfg.shadowColor, cfg.shadowOpacity);
      return `${Math.round(cfg.shadowX)}px ${Math.round(cfg.shadowY)}px ${Math.round(cfg.shadowBlur)}px ${col}`;
    }
    default:
      return 'none';
  }
}

export function formatKineticDisplayText(
  text: string,
  transform: KineticTextConfig['textTransform']
): string {
  const s = String(text ?? '');
  if (transform === 'uppercase') return s.toUpperCase();
  if (transform === 'lowercase') return s.toLowerCase();
  if (transform === 'capitalize') {
    return s.replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return s;
}

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttrJson(obj: unknown): string {
  return escapeHtml(
    JSON.stringify(obj)
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029')
  );
}

/**
 * Generates clean, XSS-safe semantic HTML5 markup for static CMS export.
 */
export function renderKineticTextStaticHtml(
  rawConfig?: Partial<KineticTextConfig> | null,
  options?: { blockId?: string; scrollAttr?: string; mapUrl?: (url: string) => string }
): string {
  const cfg = normalizeKineticTextConfig(rawConfig);
  const safeId = `vsl-kt-${String(options?.blockId || 'block').replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const scrollAttr = options?.scrollAttr || '';
  const displayText = formatKineticDisplayText(cfg.text || 'MOTION', cfg.textTransform);
  const baseShadow = buildKineticTextShadowCss(cfg);
  const hasGeneratedBg = Boolean(cfg.useBackgroundGenerator && !cfg.transparentBackground);

  let bgHostHtml = '';
  let stageBgClass = '';
  if (hasGeneratedBg) {
    const { layerHtml, scrimHtml, cfg: bgCfg } = renderBackgroundGeneratorLayerHtml(
      cfg.backgroundGenerator,
      `${safeId}-bg`,
      options?.mapUrl
    );
    const bgStyleVars = buildBackgroundBlockStyleVars(bgCfg);
    const animClass = bgCfg.animated ? ' is-animated' : '';
    const interClass = bgCfg.interactive ? ' is-interactive' : '';
    bgHostHtml = `<div class="vsl-kt-bg-host vsl-bg-block vsl-bg-v-${escapeHtml(bgCfg.variant)}${animClass}${interClass}" data-vsl-background="true" data-bg-variant="${escapeHtml(bgCfg.variant)}" style="${escapeHtml(bgStyleVars)}" aria-hidden="true">${layerHtml}${scrimHtml}</div>`;
    stageBgClass = bgCfg.variant === 'ripple-boxes' ? ' has-generated-bg has-ripple-bg' : ' has-generated-bg';
  }

  const stageStyles = [
    `--vsl-kt-color:${cfg.textColor}`,
    `--vsl-kt-accent:${cfg.accentColor}`,
    `--vsl-kt-bg:${cfg.transparentBackground || hasGeneratedBg ? 'transparent' : cfg.backgroundColor}`,
    `--vsl-kt-border:${cfg.showBorder ? `1px solid ${cfg.borderColor}` : 'none'}`,
    `--vsl-kt-font:${cfg.fontFamily}`,
    `--vsl-kt-size:${cfg.fontSizePx}px`,
    `--vsl-kt-weight:${cfg.fontWeight}`,
    `--vsl-kt-tracking:${cfg.letterSpacingEm}em`,
    `--vsl-kt-lh:${cfg.lineHeight}`,
    `--vsl-kt-align:${cfg.textAlign}`,
    `--vsl-kt-px:${cfg.paddingX}px`,
    `--vsl-kt-py:${cfg.paddingY}px`,
    `--vsl-kt-radius:${cfg.borderRadiusPx}px`,
    `--vsl-kt-shadow:${baseShadow}`,
    `--vsl-kt-stroke:${cfg.strokeWidthPx > 0 ? `${cfg.strokeWidthPx}px ${cfg.strokeColor}` : '0px transparent'}`,
  ].join(';');

  const payload = {
    text: cfg.text || 'MOTION',
    secondaryText: cfg.secondaryText || 'DRAFT',
    steps: cfg.steps,
    textTransform: cfg.textTransform,
    textColor: cfg.textColor,
    accentColor: cfg.accentColor,
    shadowCss: baseShadow,
    fontWeight: cfg.fontWeight,
    letterSpacingEm: cfg.letterSpacingEm,
    trigger: cfg.trigger,
    loop: cfg.loop,
    loopPauseMs: cfg.loopPauseMs,
    playbackSpeed: cfg.playbackSpeed,
  };

  return `<section id="${safeId}" class="vsl-kt-block${cfg.fullWidth ? ' is-full-width' : ''}${cfg.transparentBackground ? ' is-transparent' : ''}" data-vsl-kinetic-text="true" data-kt-trigger="${escapeHtml(cfg.trigger)}" data-kt-config="${escapeAttrJson(payload)}" style="${escapeHtml(stageStyles)}"${scrollAttr}>
  <div class="vsl-kt-stage${stageBgClass}" aria-label="${escapeHtml(displayText)}">
    ${bgHostHtml}
    <div class="vsl-kt-word-wrap">
      <span class="vsl-kt-fallback">${escapeHtml(displayText)}</span>
    </div>
  </div>
</section>`;
}

/**
 * Self-hosted CSS included in static exports ONLY when `kinetic_text` blocks exist.
 */
export function buildKineticTextStaticCss(): string {
  return `
/* Verselio Kinetic Text Animation Block (36 Specimen Effects + Timeline) */
.vsl-kt-block {
  position: relative;
  margin: 1.75rem auto;
  width: 100%;
  box-sizing: border-box;
}
.vsl-kt-block.is-full-width {
  width: 100vw;
  max-width: 100vw;
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
}
.vsl-kt-stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 120px;
  padding: var(--vsl-kt-py, 56px) var(--vsl-kt-px, 40px);
  background: var(--vsl-kt-bg, #F5F3EE);
  border: var(--vsl-kt-border, 1px solid #E4DFD6);
  border-radius: var(--vsl-kt-radius, 16px);
  overflow: hidden;
  box-sizing: border-box;
  perspective: 900px;
  isolation: isolate;
}
.vsl-kt-block.is-transparent .vsl-kt-stage {
  background: transparent;
}
.vsl-kt-block.is-full-width .vsl-kt-stage {
  border-radius: 0;
  border-left: none;
  border-right: none;
}
.vsl-kt-stage > .vsl-kt-bg-host.vsl-bg-block {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: none;
  border-radius: 0;
  z-index: 0;
}
.vsl-kt-word-wrap {
  position: relative;
  z-index: 3;
  width: 100%;
  text-align: var(--vsl-kt-align, center);
  font-family: var(--vsl-kt-font, system-ui, sans-serif);
  font-size: clamp(24px, 6vw, var(--vsl-kt-size, 64px));
  font-weight: var(--vsl-kt-weight, 800);
  letter-spacing: var(--vsl-kt-tracking, -0.02em);
  line-height: var(--vsl-kt-lh, 1.12);
  color: var(--vsl-kt-color, #171717);
  text-shadow: var(--vsl-kt-shadow, none);
  -webkit-text-stroke: var(--vsl-kt-stroke, 0px transparent);
  user-select: text;
}
.vsl-kt-stage.has-ripple-bg .vsl-kt-word-wrap {
  pointer-events: none;
}
.vsl-kt-stage[data-kt-interactive="click"] {
  cursor: pointer;
}
.vsl-kt-line {
  position: relative;
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: center;
  max-width: 100%;
  transform-style: preserve-3d;
}
.vsl-kt-char-mask {
  display: inline-block;
  position: relative;
  vertical-align: baseline;
}
.vsl-kt-char {
  display: inline-block;
  position: relative;
  will-change: transform, opacity, filter;
  white-space: pre;
}
.vsl-kt-cursor {
  display: inline-block;
  width: 0.085em;
  height: 0.92em;
  margin-left: 0.06em;
  vertical-align: -0.08em;
  background: var(--vsl-kt-accent, #FF5722);
  border-radius: 1px;
}
.vsl-kt-flap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 0.96em;
  padding: 0.08em 0.14em;
  margin: 0 0.04em;
  background: #171717;
  color: #FFFFFF;
  border-radius: 0.1em;
  position: relative;
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.2);
}
.vsl-kt-flap::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: rgba(255, 255, 255, 0.25);
}
.vsl-kt-marker-bg {
  position: absolute;
  inset: -0.06em -0.18em;
  background: var(--vsl-kt-accent, #FF5722);
  border-radius: 0.08em;
  transform-origin: left center;
  z-index: 0;
  pointer-events: none;
}
.vsl-kt-block-curtain {
  position: absolute;
  inset: -0.06em -0.14em;
  background: var(--vsl-kt-accent, #FF5722);
  border-radius: 0.06em;
  z-index: 4;
  pointer-events: none;
}
.vsl-kt-ring-orbit {
  position: relative;
  display: inline-block;
  width: 3.1em;
  height: 3.1em;
  vertical-align: middle;
}
.vsl-kt-ring-char {
  position: absolute;
  left: 50%;
  top: 50%;
  font-size: 0.42em;
  font-weight: 800;
  line-height: 1;
}
.vsl-kt-echo-layer {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  white-space: nowrap;
}
.vsl-kt-split-wrap {
  position: relative;
  display: inline-block;
}
.vsl-kt-split-top,
.vsl-kt-split-bot {
  display: block;
}
.vsl-kt-split-bot {
  position: absolute;
  inset: 0;
}
.vsl-kt-particle-dot {
  position: absolute;
  width: 0.12em;
  height: 0.12em;
  border-radius: 999px;
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .vsl-kt-block [data-kt-animated="true"] {
    animation: none !important;
    transition: none !important;
  }
}
`;
}

/**
 * Self-hosted lightweight vanilla JS runtime bundled into exported Verselio sites
 * ONLY when at least one published entry uses a `kinetic_text` block.
 * Supports all 36 specimen animations + sequential/overlapping/parallel multi-step timelines.
 */
export function buildKineticTextStaticJs(): string {
  return `
  // Verselio Kinetic Text Animation Runtime (36 Specimen Effects + Timeline Sequencer)
  (function() {
    var blocks = document.querySelectorAll('[data-vsl-kinetic-text="true"]');
    if (!blocks.length) return;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var CIPHER = ['#', '>', '?', '%', '@', '$', '<', '=', '/', '&', '!', '*'];

    function ease(t, kind) {
      var x = Math.max(0, Math.min(1, t));
      if (kind === 'linear') return x;
      if (kind === 'ease-in-out') return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      if (kind === 'snappy') return 1 - Math.pow(1 - x, 4);
      if (kind === 'spring') {
        if (x === 0 || x === 1) return x;
        return Math.pow(2, -9 * x) * Math.sin((x * 9 - 0.75) * (2 * Math.PI / 3)) + 1;
      }
      return 1 - Math.pow(1 - x, 3);
    }

    function fmtText(txt, tf) {
      var s = String(txt || '');
      if (tf === 'uppercase') return s.toUpperCase();
      if (tf === 'lowercase') return s.toLowerCase();
      if (tf === 'capitalize') return s.replace(/\\b\\w/g, function(c) { return c.toUpperCase(); });
      return s;
    }

    function computeSchedule(steps, loopPauseMs, speed) {
      var spd = Math.max(0.25, Math.min(3, Number(speed) || 1));
      var items = [];
      var cursor = 0;
      var prevStart = 0;
      var maxEnd = 0;
      for (var i = 0; i < steps.length; i++) {
        var st = steps[i];
        var dur = Math.max(150, Math.round((Number(st.durationMs) || 1300) / spd));
        var del = Math.max(0, Math.round((Number(st.delayMs) || 0) / spd));
        var ov = Math.min(dur * 0.85, Math.max(0, Math.round((Number(st.overlapMs) || 0) / spd)));
        var start = i === 0 ? del : (st.mode === 'parallel' ? prevStart + del : Math.max(0, cursor - ov + del));
        var end = start + dur;
        items.push({ step: st, startMs: start, endMs: end, durationMs: dur });
        prevStart = start;
        if (end > cursor) cursor = end;
        if (end > maxEnd) maxEnd = end;
      }
      var pause = Math.max(0, Math.round((Number(loopPauseMs) || 0) / spd));
      return { items: items, activeDurationMs: maxEnd, totalCycleMs: maxEnd > 0 ? maxEnd + pause : 1000 };
    }

    function initBlock(root) {
      var raw = root.getAttribute('data-kt-config');
      if (!raw) return;
      var cfg;
      try { cfg = JSON.parse(raw); } catch (e) { return; }
      var stage = root.querySelector('.vsl-kt-stage');
      var wrap = root.querySelector('.vsl-kt-word-wrap');
      if (!stage || !wrap) return;

      var primary = fmtText(cfg.text || 'MOTION', cfg.textTransform);
      var secondary = fmtText(cfg.secondaryText || 'DRAFT', cfg.textTransform);
      var steps = Array.isArray(cfg.steps) && cfg.steps.length ? cfg.steps : [{ animationId: 'rise', durationMs: 1200, delayMs: 0, overlapMs: 0, intensity: 1, easing: 'ease-out', mode: 'sequence' }];
      var schedule = computeSchedule(steps, cfg.loopPauseMs, cfg.playbackSpeed);
      var accent = cfg.accentColor || '#FF5722';
      var baseColor = cfg.textColor || '#171717';
      var baseWeight = Number(cfg.fontWeight) || 800;
      var baseTracking = Number(cfg.letterSpacingEm) || 0;
      var baseShadow = cfg.shadowCss || 'none';

      if (reducedMotion) {
        wrap.textContent = primary;
        return;
      }

      if (cfg.trigger === 'on-click') {
        stage.setAttribute('data-kt-interactive', 'click');
      }

      var rafId = 0;
      var playing = false;
      var startTs = 0;
      var elapsed = 0;

      function renderAt(ms) {
        var active = [];
        for (var i = 0; i < schedule.items.length; i++) {
          var it = schedule.items[i];
          if (ms >= it.startMs && ms <= it.endMs) {
            var p = it.durationMs > 0 ? (ms - it.startMs) / it.durationMs : 1;
            active.push({ step: it.step, p: Math.max(0, Math.min(1, p)) });
          }
        }
        // Hold final settled state during loop pause
        if (!active.length) {
          wrap.innerHTML = '';
          var settled = document.createElement('span');
          settled.className = 'vsl-kt-line';
          settled.textContent = primary;
          wrap.appendChild(settled);
          return;
        }

        // Dominant special-structure animation if present (ring, split, gooey-morph, echo, odometer)
        var lead = active[active.length - 1];
        var aid = lead.step.animationId;
        var p = lead.p;
        var ep = ease(p, lead.step.easing);
        var inten = Number(lead.step.intensity) || 1;
        var chars = Array.from(primary);

        wrap.innerHTML = '';

        if (aid === 'ring') {
          var orbit = document.createElement('span');
          orbit.className = 'vsl-kt-ring-orbit';
          var ringChars = Array.from((primary + ' • ').repeat(2)).slice(0, Math.max(10, primary.length * 2));
          var rotDeg = p * 360 * inten;
          orbit.style.transform = 'rotate(' + rotDeg.toFixed(1) + 'deg)';
          var radius = 1.28;
          for (var r = 0; r < ringChars.length; r++) {
            var sp = document.createElement('span');
            sp.className = 'vsl-kt-ring-char';
            sp.textContent = ringChars[r];
            var ang = (r / ringChars.length) * 360;
            sp.style.transform = 'translate(-50%, -50%) rotate(' + ang.toFixed(1) + 'deg) translateY(-' + radius + 'em)';
            if (r % 4 === 0) sp.style.color = accent;
            orbit.appendChild(sp);
          }
          wrap.appendChild(orbit);
          return;
        }

        if (aid === 'split') {
          var sw = document.createElement('span');
          sw.className = 'vsl-kt-split-wrap';
          var amt = Math.sin(p * Math.PI) * 18 * inten;
          var topEl = document.createElement('span');
          topEl.className = 'vsl-kt-split-top';
          topEl.textContent = primary;
          topEl.style.clipPath = 'inset(0 0 50% 0)';
          topEl.style.transform = 'translateX(' + (-amt).toFixed(1) + 'px)';
          var botEl = document.createElement('span');
          botEl.className = 'vsl-kt-split-bot';
          botEl.textContent = primary;
          botEl.style.clipPath = 'inset(50% 0 0 0)';
          botEl.style.transform = 'translateX(' + amt.toFixed(1) + 'px)';
          if (amt > 3) botEl.style.color = accent;
          sw.appendChild(topEl);
          sw.appendChild(botEl);
          wrap.appendChild(sw);
          return;
        }

        if (aid === 'gooey-morph') {
          var gm = document.createElement('span');
          gm.className = 'vsl-kt-split-wrap';
          var phase = Math.min(1, Math.max(0, (ep - 0.15) / 0.7));
          var s1 = document.createElement('span');
          s1.textContent = secondary || 'IDEA';
          s1.style.display = 'inline-block';
          s1.style.opacity = String(Math.max(0, 1 - phase * 1.25));
          s1.style.filter = 'blur(' + (phase * 10 * inten).toFixed(1) + 'px)';
          var s2 = document.createElement('span');
          s2.textContent = primary;
          s2.style.position = 'absolute';
          s2.style.left = '50%';
          s2.style.top = '0';
          s2.style.transform = 'translateX(-50%)';
          s2.style.whiteSpace = 'nowrap';
          s2.style.opacity = String(Math.min(1, Math.max(0, (phase - 0.15) * 1.25)));
          s2.style.filter = 'blur(' + ((1 - phase) * 10 * inten).toFixed(1) + 'px)';
          gm.appendChild(s1);
          gm.appendChild(s2);
          wrap.appendChild(gm);
          return;
        }

        if (aid === 'echo') {
          var ew = document.createElement('span');
          ew.className = 'vsl-kt-line';
          var spread = Math.sin(p * Math.PI) * 14 * inten;
          [-2, -1, 1, 2].forEach(function(layer) {
            var ghost = document.createElement('span');
            ghost.className = 'vsl-kt-echo-layer';
            ghost.textContent = primary;
            ghost.style.transform = 'translate(' + (layer * spread * 0.45).toFixed(1) + 'px, ' + (layer * spread * 0.55).toFixed(1) + 'px)';
            ghost.style.opacity = String(Math.max(0.08, 0.42 - Math.abs(layer) * 0.14));
            ghost.style.color = layer > 0 ? accent : baseColor;
            ew.appendChild(ghost);
          });
          var core = document.createElement('span');
          core.style.position = 'relative';
          core.style.zIndex = '2';
          core.textContent = primary;
          ew.appendChild(core);
          wrap.appendChild(ew);
          return;
        }

        var line = document.createElement('span');
        line.className = 'vsl-kt-line';

        // Word-level overlays & combinators across all active steps
        var lineTracking = baseTracking;
        var lineSkew = 0;
        var lineShadow = baseShadow;
        var lineFilter = '';
        var markerActive = false;
        var markerProgress = 0;
        var blockRevealProgress = -1;
        var shineProgress = -1;

        for (var a = 0; a < active.length; a++) {
          var as = active[a].step;
          var ap = active[a].p;
          var aep = ease(ap, as.easing);
          var ai = Number(as.intensity) || 1;
          if (as.animationId === 'tracking') {
            lineTracking = baseTracking + Math.sin(ap * Math.PI) * 0.36 * ai;
          } else if (as.animationId === 'skew') {
            lineSkew += Math.sin(ap * Math.PI * 2) * 24 * (1 - ap * 0.5) * ai;
          } else if (as.animationId === 'neon') {
            var pulse = 0.55 + 0.45 * Math.sin(ap * Math.PI * 4);
            var flicker = (Math.floor(ap * 24) % 7 === 0) ? 0.4 : 1;
            var g = (pulse * flicker * ai).toFixed(2);
            lineShadow = '0 0 ' + (10 * g) + 'px ' + accent + ', 0 0 ' + (26 * g) + 'px ' + accent;
            line.style.color = accent;
          } else if (as.animationId === 'extrude') {
            var depth = Math.round(Math.sin(ap * Math.PI) * 7 * ai);
            if (depth > 0) {
              var sh = [];
              for (var d = 1; d <= depth; d++) {
                sh.push(d + 'px ' + d + 'px 0 ' + (d <= Math.ceil(depth / 2) ? accent : baseColor));
              }
              lineShadow = sh.join(', ');
            }
          } else if (as.animationId === 'marker') {
            markerActive = true;
            markerProgress = ap < 0.78 ? ease(ap / 0.78, 'ease-out') : 1;
          } else if (as.animationId === 'block-reveal') {
            blockRevealProgress = ap;
          } else if (as.animationId === 'shine') {
            shineProgress = ap;
          } else if (as.animationId === 'glitch') {
            var gx = (Math.sin(ap * 47) > 0.35 ? 1 : -1) * Math.sin(ap * Math.PI) * 5 * ai;
            lineShadow = gx.toFixed(1) + 'px 0 0 ' + accent + ', ' + (-gx).toFixed(1) + 'px 0 0 #06b6d4';
          } else if (as.animationId === 'pixelate') {
            var stepQ = Math.max(0, Math.round((1 - aep) * 5));
            if (stepQ > 0) {
              lineFilter += ' blur(' + (stepQ * 0.9 * ai).toFixed(1) + 'px) contrast(' + (1 + stepQ * 0.55).toFixed(2) + ')';
            }
          }
        }

        line.style.letterSpacing = lineTracking.toFixed(3) + 'em';
        if (lineSkew) line.style.transform = 'skewX(' + lineSkew.toFixed(1) + 'deg)';
        if (lineShadow !== 'none') line.style.textShadow = lineShadow;
        if (lineFilter) line.style.filter = lineFilter.trim();

        if (markerActive) {
          var mbg = document.createElement('span');
          mbg.className = 'vsl-kt-marker-bg';
          mbg.style.transform = 'scaleX(' + markerProgress.toFixed(3) + ')';
          line.appendChild(mbg);
        }

        // Special typing / retype text slice
        var renderChars = chars;
        var showCursor = false;
        if (aid === 'typewriter') {
          var count = Math.max(1, Math.ceil(ep * chars.length));
          renderChars = chars.slice(0, count);
          showCursor = true;
        } else if (aid === 'retype') {
          var secChars = Array.from(secondary || 'DRAFT');
          showCursor = true;
          if (p < 0.42) {
            var keep = Math.max(0, Math.ceil((1 - p / 0.42) * secChars.length));
            renderChars = secChars.slice(0, keep);
          } else {
            var typed = Math.max(1, Math.ceil(((p - 0.42) / 0.58) * chars.length));
            renderChars = chars.slice(0, typed);
          }
        }

        for (var ci = 0; ci < renderChars.length; ci++) {
          var ch = renderChars[ci];
          var mask = document.createElement('span');
          mask.className = 'vsl-kt-char-mask';
          var span = document.createElement('span');
          span.className = 'vsl-kt-char';
          span.textContent = ch;
          span.style.zIndex = '2';

          var tx = 0, ty = 0, rot = 0, rx = 0, ry = 0, sx = 1, sy = 1, op = 1, blurPx = 0;
          var chColor = markerActive && markerProgress > 0.35 ? '#FFFFFF' : '';
          var chWeight = baseWeight;
          var outlineMode = false;

          var frac = renderChars.length > 1 ? ci / (renderChars.length - 1) : 0;

          for (var k = 0; k < active.length; k++) {
            var st2 = active[k].step;
            var sp2 = active[k].p;
            var sep2 = ease(sp2, st2.easing);
            var si = Number(st2.intensity) || 1;
            var id2 = st2.animationId;
            var localP = Math.max(0, Math.min(1, (sp2 - frac * 0.45) / 0.55));
            var localE = ease(localP, st2.easing);

            if (id2 === 'decode') {
              if (sp2 < frac * 0.72 + 0.15) {
                var idxC = (Math.floor(sp2 * 30) + ci * 3) % CIPHER.length;
                span.textContent = ch === ' ' ? ' ' : CIPHER[idxC];
                chColor = accent;
              }
            } else if (id2 === 'wave') {
              var wv = Math.sin(sp2 * Math.PI * 2 - ci * 0.65);
              ty += wv * 11 * si;
              if (wv < -0.55) chColor = accent;
            } else if (id2 === 'split-flap') {
              span.className = 'vsl-kt-char vsl-kt-flap';
              if (localP < 0.85) {
                rx += (1 - localE) * -85;
                if (localP > 0.15 && localP < 0.6) span.style.color = accent;
              }
            } else if (id2 === 'blur-in') {
              blurPx += (1 - localE) * 12 * si;
              op *= Math.min(1, localE * 1.2);
            } else if (id2 === 'rise') {
              mask.style.overflow = 'hidden';
              ty += (1 - localE) * 115;
              span.style.transformOrigin = 'bottom center';
              op *= Math.min(1, localP * 3);
            } else if (id2 === 'stretch') {
              var stWave = Math.sin(Math.max(0, Math.min(1, localP)) * Math.PI);
              sy *= 1 + stWave * 0.55 * si;
              sx *= 1 - stWave * 0.18 * si;
            } else if (id2 === 'outline') {
              if (localP < 0.65) outlineMode = true;
            } else if (id2 === 'odometer') {
              var secC = (secondary || '2000')[ci] || '0';
              if (localP < 0.75) {
                var roll = Math.floor(localP * 10);
                span.textContent = /\\d/.test(ch) ? String((Number(secC) + roll) % 10) : ch;
                ty += ((localP * 10) % 1 - 0.5) * 14 * si;
              }
            } else if (id2 === 'drop') {
              ty += (1 - ease(localP, 'spring')) * -46 * si;
              op *= Math.min(1, localP * 4);
              if (localP > 0.05 && localP < 0.45) chColor = accent;
            } else if (id2 === 'pop') {
              var sc = localE;
              sx *= sc;
              sy *= sc;
              rot += (ci % 2 === 0 ? -1 : 1) * (1 - localE) * 16 * si;
            } else if (id2 === 'flip') {
              ry += (1 - localE) * 90 * si;
              op *= Math.min(1, localP * 3);
            } else if (id2 === 'fold') {
              span.style.transformOrigin = '50% 0%';
              rx += (1 - localE) * -95 * si;
              op *= Math.min(1, localP * 3);
            } else if (id2 === 'squiggle') {
              ty += Math.sin(sp2 * Math.PI * 4 + ci * 1.1) * 7 * si;
              rot += Math.cos(sp2 * Math.PI * 4 + ci * 0.9) * 8 * si;
            } else if (id2 === 'shuffle') {
              var env = Math.sin(sp2 * Math.PI);
              tx += (((ci * 7) % 5) - 2) * 14 * env * si;
              ty += (ci % 2 === 0 ? -1 : 1) * 10 * env * si;
              if (env > 0.35 && ci % 2 === 1) chColor = accent;
            } else if (id2 === 'boil') {
              var tick = Math.floor(sp2 * 14);
              tx += (Math.sin(tick * 13 + ci * 7) * 2.2) * si;
              ty += (Math.cos(tick * 17 + ci * 5) * 2.2) * si;
              rot += (Math.sin(tick * 9 + ci * 3) * 2.4) * si;
            } else if (id2 === 'fall-apart') {
              var fEnv = Math.sin(sp2 * Math.PI);
              ty += fEnv * (22 + (ci % 3) * 12) * si;
              tx += fEnv * (ci - renderChars.length / 2) * 8 * si;
              rot += fEnv * (ci % 2 === 0 ? 28 : -24) * si;
            } else if (id2 === 'converge') {
              var side = (ci - (renderChars.length - 1) / 2);
              tx += side * (1 - sep2) * 28 * si;
              op *= Math.min(1, sep2 * 1.5);
            } else if (id2 === 'particles') {
              op *= Math.min(1, localE * 1.3);
              blurPx += (1 - localE) * 5 * si;
            } else if (id2 === 'swing') {
              span.style.transformOrigin = 'top center';
              rot += Math.sin(sp2 * Math.PI * 3 - ci * 0.45) * (1 - sp2 * 0.4) * 26 * si;
            } else if (id2 === 'weight-wave') {
              var ww = Math.max(0, Math.sin(sp2 * Math.PI * 2 - ci * 0.65));
              chWeight = Math.round(300 + ww * 600);
              sx *= 1 + ww * 0.08 * si;
            } else if (id2 === 'hop') {
              var dist = Math.abs(sp2 * (renderChars.length + 1) - (ci + 0.5));
              var h = Math.max(0, 1 - dist);
              ty += -Math.sin(h * Math.PI) * 18 * si;
              if (h > 0.35) chColor = accent;
            }
          }

          if (blockRevealProgress >= 0 && blockRevealProgress < 0.48) {
            op = 0;
          }

          var tfParts = [];
          if (tx || ty) tfParts.push('translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0)');
          if (rx) tfParts.push('rotateX(' + rx.toFixed(1) + 'deg)');
          if (ry) tfParts.push('rotateY(' + ry.toFixed(1) + 'deg)');
          if (rot) tfParts.push('rotate(' + rot.toFixed(1) + 'deg)');
          if (sx !== 1 || sy !== 1) tfParts.push('scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')');
          if (tfParts.length) span.style.transform = tfParts.join(' ');
          span.style.opacity = op.toFixed(3);
          if (blurPx > 0.1) span.style.filter = 'blur(' + blurPx.toFixed(1) + 'px)';
          if (chColor) span.style.color = chColor;
          if (chWeight !== baseWeight) span.style.fontWeight = String(chWeight);
          if (outlineMode) {
            span.style.color = 'transparent';
            span.style.webkitTextStroke = '1.5px ' + baseColor;
          }
          if (shineProgress >= 0) {
            var pos = (shineProgress * 220 - 60).toFixed(1);
            span.style.backgroundImage = 'linear-gradient(110deg, ' + baseColor + ' ' + (Number(pos) - 24) + '%, #ffffff ' + pos + '%, ' + baseColor + ' ' + (Number(pos) + 24) + '%)';
            span.style.webkitBackgroundClip = 'text';
            span.style.backgroundClip = 'text';
            span.style.color = 'transparent';
          }

          mask.appendChild(span);
          line.appendChild(mask);
        }

        if (showCursor) {
          var cur = document.createElement('span');
          cur.className = 'vsl-kt-cursor';
          cur.style.opacity = Math.floor(p * 12) % 2 === 0 ? '1' : '0.25';
          line.appendChild(cur);
        }

        if (blockRevealProgress >= 0) {
          var curtain = document.createElement('span');
          curtain.className = 'vsl-kt-block-curtain';
          if (blockRevealProgress < 0.5) {
            curtain.style.transformOrigin = 'left center';
            curtain.style.transform = 'scaleX(' + ease(blockRevealProgress * 2, 'ease-out').toFixed(3) + ')';
          } else {
            curtain.style.transformOrigin = 'right center';
            curtain.style.transform = 'scaleX(' + (1 - ease((blockRevealProgress - 0.5) * 2, 'ease-out')).toFixed(3) + ')';
          }
          line.appendChild(curtain);
        }

        if (aid === 'particles') {
          for (var pi = 0; pi < 10; pi++) {
            var dot = document.createElement('span');
            dot.className = 'vsl-kt-particle-dot';
            var angle = (pi / 10) * Math.PI * 2 + p * 1.4;
            var distP = (1 - Math.sin(p * Math.PI)) * 34 * inten + 8;
            dot.style.left = '50%';
            dot.style.top = '50%';
            dot.style.background = pi % 2 === 0 ? accent : baseColor;
            dot.style.opacity = String((Math.sin(p * Math.PI) * 0.85).toFixed(2));
            dot.style.transform = 'translate(' + (Math.cos(angle) * distP * 2.2).toFixed(1) + 'px,' + (Math.sin(angle) * distP).toFixed(1) + 'px)';
            line.appendChild(dot);
          }
        }

        wrap.appendChild(line);
      }

      function tick(ts) {
        if (!playing) return;
        if (!startTs) startTs = ts;
        elapsed = ts - startTs;
        if (elapsed >= schedule.totalCycleMs) {
          if (cfg.loop) {
            startTs = ts;
            elapsed = 0;
          } else {
            renderAt(schedule.activeDurationMs + 1);
            playing = false;
            return;
          }
        }
        renderAt(elapsed);
        rafId = window.requestAnimationFrame(tick);
      }

      function start() {
        if (playing) return;
        playing = true;
        startTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }

      function restart() {
        if (rafId) window.cancelAnimationFrame(rafId);
        playing = false;
        start();
      }

      if (cfg.trigger === 'on-hover') {
        renderAt(schedule.activeDurationMs + 1);
        stage.addEventListener('mouseenter', restart);
      } else if (cfg.trigger === 'on-click') {
        renderAt(schedule.activeDurationMs + 1);
        stage.addEventListener('click', restart);
      } else if (cfg.trigger === 'on-scroll' && 'IntersectionObserver' in window) {
        renderAt(0);
        var io = new IntersectionObserver(function(entries) {
          entries.forEach(function(en) {
            if (en.isIntersecting) {
              start();
              if (!cfg.loop) io.unobserve(root);
            }
          });
        }, { threshold: 0.25 });
        io.observe(root);
      } else {
        start();
      }
    }

    blocks.forEach(initBlock);
  })();
`;
}
