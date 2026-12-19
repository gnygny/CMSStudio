import type { BubbleAnimationConfig, FloatingPetType } from '../types/cms';

export interface FloatingPetPreset {
  id: FloatingPetType;
  label: string;
  tagline: string;
  defaultBodyColor: string;
  defaultAccentColor: string;
  defaultEyeColor: string;
}

export const FLOATING_PET_PRESETS: ReadonlyArray<FloatingPetPreset> = [
  {
    id: 'bubble',
    label: 'Floating Bubble',
    tagline: 'Glossy floating orb with crest',
    defaultBodyColor: '#f8fafc',
    defaultAccentColor: '#3b82f6',
    defaultEyeColor: '#0f172a',
  },
  {
    id: 'cat',
    label: 'Cosmic Cat',
    tagline: 'Twitching ears, whiskers & wagging tail',
    defaultBodyColor: '#fef3c7',
    defaultAccentColor: '#f97316',
    defaultEyeColor: '#1e293b',
  },
  {
    id: 'fox',
    label: 'Cloud Fox',
    tagline: 'Alert tufted ears & sweeping fluffy tail',
    defaultBodyColor: '#fb923c',
    defaultAccentColor: '#ea580c',
    defaultEyeColor: '#0f172a',
  },
  {
    id: 'owl',
    label: 'Night Owl',
    tagline: 'Flapping wings, ear tufts & golden beak',
    defaultBodyColor: '#c4b5fd',
    defaultAccentColor: '#7c3aed',
    defaultEyeColor: '#0f172a',
  },
  {
    id: 'bot',
    label: 'Astro Bot',
    tagline: 'Glowing LED visor, antenna & hover ring',
    defaultBodyColor: '#e2e8f0',
    defaultAccentColor: '#06b6d4',
    defaultEyeColor: '#38bdf8',
  },
  {
    id: 'axolotl',
    label: 'Coral Axolotl',
    tagline: 'Waving frilled gills & bubbly smile',
    defaultBodyColor: '#fbcfe8',
    defaultAccentColor: '#ec4899',
    defaultEyeColor: '#1e1b4b',
  },
];

const VALID_PET_TYPES = new Set<FloatingPetType>([
  'bubble',
  'cat',
  'fox',
  'owl',
  'bot',
  'axolotl',
]);

export function normalizeFloatingPetType(raw: unknown): FloatingPetType {
  const val = String(raw || '').trim().toLowerCase() as FloatingPetType;
  return VALID_PET_TYPES.has(val) ? val : 'bubble';
}

export function getFloatingPetPreset(petType?: FloatingPetType): FloatingPetPreset {
  const id = normalizeFloatingPetType(petType);
  return FLOATING_PET_PRESETS.find((p) => p.id === id) || FLOATING_PET_PRESETS[0];
}

function escAttr(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderEyesGroup(
  cfg: BubbleAnimationConfig,
  lx: number,
  rx: number,
  cy: number,
  options?: {
    rxEye?: number;
    ryEye?: number;
    pupilR?: number;
    scleraFill?: string;
    ledMode?: boolean;
  }
): string {
  if (cfg.showEyes === false) return '';
  const eyeColor = escAttr(cfg.eyeColor || '#0f172a');
  const rxEye = options?.rxEye ?? 5.2;
  const ryEye = options?.ryEye ?? 6.2;
  const pupilR = options?.pupilR ?? 3;
  const sclera = options?.scleraFill ?? '#ffffff';

  if (cfg.mood === 'happy') {
    const arcSpan = Math.max(5.5, rxEye + 0.8);
    return `<g class="vsl-pam-eyes vsl-pam-eyes-happy" stroke="${eyeColor}" stroke-width="2.8" fill="none" stroke-linecap="round">
      <path d="M ${(lx - arcSpan).toFixed(1)} ${(cy + 1).toFixed(1)} Q ${lx.toFixed(1)} ${(cy - 6).toFixed(1)} ${(lx + arcSpan).toFixed(1)} ${(cy + 1).toFixed(1)}" />
      <path d="M ${(rx - arcSpan).toFixed(1)} ${(cy + 1).toFixed(1)} Q ${rx.toFixed(1)} ${(cy - 6).toFixed(1)} ${(rx + arcSpan).toFixed(1)} ${(cy + 1).toFixed(1)}" />
    </g>`;
  }

  if (options?.ledMode) {
    return `<g class="vsl-pam-eyes">
      <rect x="${(lx - rxEye).toFixed(1)}" y="${(cy - ryEye).toFixed(1)}" width="${(rxEye * 2).toFixed(1)}" height="${(ryEye * 2).toFixed(1)}" rx="4.5" fill="${eyeColor}" opacity="0.22" />
      <rect x="${(rx - rxEye).toFixed(1)}" y="${(cy - ryEye).toFixed(1)}" width="${(rxEye * 2).toFixed(1)}" height="${(ryEye * 2).toFixed(1)}" rx="4.5" fill="${eyeColor}" opacity="0.22" />
      <circle class="vsl-pam-pupil" data-cx="${lx}" data-cy="${cy}" cx="${lx}" cy="${cy}" r="${pupilR}" fill="${eyeColor}" />
      <circle class="vsl-pam-pupil" data-cx="${rx}" data-cy="${cy}" cx="${rx}" cy="${cy}" r="${pupilR}" fill="${eyeColor}" />
      <circle class="vsl-pam-glint" data-cx="${(lx + 1.5).toFixed(1)}" data-cy="${(cy - 1.7).toFixed(1)}" cx="${(lx + 1.5).toFixed(1)}" cy="${(cy - 1.7).toFixed(1)}" r="1.25" fill="#ffffff" />
      <circle class="vsl-pam-glint" data-cx="${(rx + 1.5).toFixed(1)}" data-cy="${(cy - 1.7).toFixed(1)}" cx="${(rx + 1.5).toFixed(1)}" cy="${(cy - 1.7).toFixed(1)}" r="1.25" fill="#ffffff" />
    </g>`;
  }

  return `<g class="vsl-pam-eyes">
    <ellipse cx="${lx}" cy="${cy}" rx="${rxEye}" ry="${ryEye}" fill="${sclera}" stroke="${eyeColor}" stroke-opacity="0.18" stroke-width="1" />
    <ellipse cx="${rx}" cy="${cy}" rx="${rxEye}" ry="${ryEye}" fill="${sclera}" stroke="${eyeColor}" stroke-opacity="0.18" stroke-width="1" />
    <circle class="vsl-pam-pupil" data-cx="${lx}" data-cy="${cy}" cx="${lx}" cy="${cy}" r="${pupilR}" fill="${eyeColor}" />
    <circle class="vsl-pam-pupil" data-cx="${rx}" data-cy="${cy}" cx="${rx}" cy="${cy}" r="${pupilR}" fill="${eyeColor}" />
    <circle class="vsl-pam-glint" data-cx="${(lx + 1.4).toFixed(1)}" data-cy="${(cy - 1.8).toFixed(1)}" cx="${(lx + 1.4).toFixed(1)}" cy="${(cy - 1.8).toFixed(1)}" r="1.15" fill="#ffffff" />
    <circle class="vsl-pam-glint" data-cx="${(rx + 1.4).toFixed(1)}" data-cy="${(cy - 1.8).toFixed(1)}" cx="${(rx + 1.4).toFixed(1)}" cy="${(cy - 1.8).toFixed(1)}" r="1.15" fill="#ffffff" />
  </g>`;
}

/**
 * Generates self-contained, CSP-safe SVG markup for all 6 Floating Pets Animation characters.
 * Used identically by both the React editor preview and the exported static HTML5 CMS.
 */
export function renderFloatingPetSvgMarkup(
  cfg: BubbleAnimationConfig,
  uid: string,
  sizeOverride?: number
): string {
  const pet = normalizeFloatingPetType(cfg.petType);
  const size = sizeOverride ?? (cfg.bubbleSizePx || 104);
  const body = escAttr(cfg.sphereColor || '#f8fafc');
  const accent = escAttr(cfg.accentColor || '#3b82f6');
  const eye = escAttr(cfg.eyeColor || '#0f172a');
  const safeUid = escAttr(uid);

  const defs = `<defs>
    <radialGradient id="${safeUid}_body" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92" />
      <stop offset="52%" stop-color="${body}" />
      <stop offset="100%" stop-color="${accent}" stop-opacity="0.34" />
    </radialGradient>
    <radialGradient id="${safeUid}_rim" cx="68%" cy="78%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.28" />
      <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="${safeUid}_visor" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#1e293b" />
    </linearGradient>
  </defs>`;

  let inner = '';

  if (pet === 'cat') {
    const crest =
      cfg.showCrest !== false
        ? `<g class="vsl-pam-crest">
            <path d="M 52 24 L 55.5 31 L 52 35 L 48.5 31 Z" fill="${accent}" />
            <circle cx="52" cy="20" r="2.2" fill="${accent}" opacity="0.82" />
          </g>`
        : '';
    inner = `
      <g class="vsl-pet-tail">
        <path d="M 79 75 C 94 74, 98 55, 90 48" fill="none" stroke="${accent}" stroke-width="6.5" stroke-linecap="round" />
        <path d="M 79 75 C 94 74, 98 55, 90 48" fill="none" stroke="${body}" stroke-width="2.2" stroke-linecap="round" opacity="0.55" />
      </g>
      <g class="vsl-pam-body">
        <g class="vsl-pet-ear-l">
          <path d="M 24 44 L 22 17 L 43 31 Z" fill="url(#${safeUid}_body)" stroke="${accent}" stroke-opacity="0.36" stroke-width="1.4" stroke-linejoin="round" />
          <path d="M 27 38 L 26 23 L 38 32 Z" fill="${accent}" opacity="0.52" />
        </g>
        <g class="vsl-pet-ear-r">
          <path d="M 80 44 L 82 17 L 61 31 Z" fill="url(#${safeUid}_body)" stroke="${accent}" stroke-opacity="0.36" stroke-width="1.4" stroke-linejoin="round" />
          <path d="M 77 38 L 78 23 L 66 32 Z" fill="${accent}" opacity="0.52" />
        </g>
        <ellipse cx="52" cy="58" rx="34" ry="31" fill="url(#${safeUid}_body)" stroke="${accent}" stroke-opacity="0.32" stroke-width="1.5" />
        <ellipse cx="52" cy="58" rx="34" ry="31" fill="url(#${safeUid}_rim)" />
        <ellipse cx="40" cy="40" rx="10" ry="5" transform="rotate(-18 40 40)" fill="#ffffff" opacity="0.62" />
        ${crest}
        <ellipse cx="32" cy="62" rx="4.5" ry="2.6" fill="${accent}" opacity="0.32" />
        <ellipse cx="72" cy="62" rx="4.5" ry="2.6" fill="${accent}" opacity="0.32" />
        <g stroke="${eye}" stroke-opacity="0.35" stroke-width="1.3" stroke-linecap="round">
          <line x1="16" y1="57" x2="27" y2="59" />
          <line x1="15" y1="63" x2="27" y2="63" />
          <line x1="88" y1="57" x2="77" y2="59" />
          <line x1="89" y1="63" x2="77" y2="63" />
        </g>
        <path d="M 49.5 58 L 54.5 58 L 52 61 Z" fill="${accent}" />
        <path d="M 47 63 Q 49.5 66 52 63 Q 54.5 66 57 63" fill="none" stroke="${eye}" stroke-width="1.7" stroke-linecap="round" />
        ${renderEyesGroup(cfg, 40, 64, 52, { rxEye: 5.4, ryEye: 6.2, pupilR: 3.1 })}
      </g>`;
  } else if (pet === 'fox') {
    const crest =
      cfg.showCrest !== false
        ? `<g class="vsl-pam-crest">
            <path d="M 52 25 C 52 17, 60 14, 65 18 C 60 21, 56 23, 54 27 Z" fill="#10b981" />
            <circle cx="52" cy="27" r="2.2" fill="${accent}" />
          </g>`
        : '';
    inner = `
      <g class="vsl-pet-tail">
        <path d="M 76 76 C 95 76, 100 56, 91 45 C 84 48, 82 58, 74 68 Z" fill="${body}" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.2" />
        <path d="M 91 45 C 95 50, 96 56, 92 61 C 88 58, 86 53, 86 48 Z" fill="#ffffff" opacity="0.92" />
      </g>
      <g class="vsl-pam-body">
        <g class="vsl-pet-ear-l">
          <path d="M 24 46 L 17 12 L 45 30 Z" fill="${body}" stroke="${accent}" stroke-opacity="0.4" stroke-width="1.4" stroke-linejoin="round" />
          <path d="M 27 40 L 22 20 L 40 32 Z" fill="#fff7ed" opacity="0.88" />
        </g>
        <g class="vsl-pet-ear-r">
          <path d="M 80 46 L 87 12 L 59 30 Z" fill="${body}" stroke="${accent}" stroke-opacity="0.4" stroke-width="1.4" stroke-linejoin="round" />
          <path d="M 77 40 L 82 20 L 64 32 Z" fill="#fff7ed" opacity="0.88" />
        </g>
        <ellipse cx="52" cy="59" rx="33" ry="29" fill="url(#${safeUid}_body)" stroke="${accent}" stroke-opacity="0.36" stroke-width="1.5" />
        <path d="M 22 62 C 30 56, 40 60, 52 72 C 64 60, 74 56, 82 62 C 78 78, 66 87, 52 87 C 38 87, 26 78, 22 62 Z" fill="#ffffff" opacity="0.9" />
        ${crest}
        <ellipse cx="52" cy="65" rx="3.4" ry="2.4" fill="${eye}" />
        <path d="M 47.5 69.5 Q 52 73 56.5 69.5" fill="none" stroke="${eye}" stroke-width="1.6" stroke-linecap="round" />
        ${renderEyesGroup(cfg, 40, 64, 53, { rxEye: 5.0, ryEye: 5.8, pupilR: 3.0 })}
      </g>`;
  } else if (pet === 'owl') {
    const crest =
      cfg.showCrest !== false
        ? `<g class="vsl-pam-crest">
            <path d="M 46 24 L 52 14 L 58 24 Z" fill="${accent}" opacity="0.9" />
          </g>`
        : '';
    inner = `
      <g class="vsl-pam-body">
        <g class="vsl-pet-wing-l">
          <path d="M 22 50 C 10 56, 10 74, 23 78 C 25 70, 25 58, 22 50 Z" fill="${accent}" opacity="0.86" />
        </g>
        <g class="vsl-pet-wing-r">
          <path d="M 82 50 C 94 56, 94 74, 81 78 C 79 70, 79 58, 82 50 Z" fill="${accent}" opacity="0.86" />
        </g>
        <path d="M 28 34 L 22 20 L 38 28 Z" fill="${accent}" opacity="0.88" />
        <path d="M 76 34 L 82 20 L 66 28 Z" fill="${accent}" opacity="0.88" />
        <ellipse cx="52" cy="57" rx="31" ry="33" fill="url(#${safeUid}_body)" stroke="${accent}" stroke-opacity="0.34" stroke-width="1.5" />
        <ellipse cx="52" cy="70" rx="19" ry="16" fill="#ffffff" opacity="0.72" />
        <path d="M 42 68 Q 45 71 48 68 M 50 68 Q 53 71 56 68 M 58 68 Q 61 71 64 68 M 46 75 Q 49 78 52 75 M 54 75 Q 57 78 60 75" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.5" stroke-linecap="round" />
        ${crest}
        <circle cx="40" cy="48" r="10.5" fill="#ffffff" opacity="0.55" />
        <circle cx="64" cy="48" r="10.5" fill="#ffffff" opacity="0.55" />
        <path d="M 48 54 L 56 54 L 52 61.5 Z" fill="#f59e0b" stroke="#d97706" stroke-width="0.9" stroke-linejoin="round" />
        ${renderEyesGroup(cfg, 40, 48 === 48 ? 64 : 64, 48, { rxEye: 6.2, ryEye: 6.6, pupilR: 3.3 })}
      </g>`;
  } else if (pet === 'bot') {
    const crest =
      cfg.showCrest !== false
        ? `<g class="vsl-pam-crest">
            <line x1="52" y1="26" x2="52" y2="14" stroke="${accent}" stroke-width="2.8" stroke-linecap="round" />
            <circle cx="52" cy="12" r="4.6" fill="${accent}" />
            <circle cx="50.6" cy="10.6" r="1.5" fill="#ffffff" opacity="0.85" />
          </g>`
        : '';
    inner = `
      <g class="vsl-pam-body">
        ${crest}
        <rect x="13" y="45" width="7" height="20" rx="3.5" fill="${accent}" />
        <rect x="84" y="45" width="7" height="20" rx="3.5" fill="${accent}" />
        <rect x="20" y="26" width="64" height="56" rx="22" fill="url(#${safeUid}_body)" stroke="${accent}" stroke-opacity="0.42" stroke-width="1.8" />
        <rect x="28" y="37" width="48" height="31" rx="13" fill="url(#${safeUid}_visor)" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.3" />
        <ellipse cx="42" cy="41" rx="10" ry="2.6" fill="#ffffff" opacity="0.18" />
        ${renderEyesGroup(cfg, 41, 63, 51, { rxEye: 5.5, ryEye: 5.5, pupilR: 3.2, ledMode: true })}
        <path d="M 46 61 Q 52 65 58 61" fill="none" stroke="${eye}" stroke-width="2" stroke-linecap="round" opacity="0.9" />
        <ellipse class="vsl-pet-ring" cx="52" cy="89" rx="18" ry="3.6" fill="none" stroke="${accent}" stroke-width="2.4" opacity="0.78" />
      </g>`;
  } else if (pet === 'axolotl') {
    const crest =
      cfg.showCrest !== false
        ? `<g class="vsl-pam-crest">
            <circle cx="52" cy="21" r="4" fill="${accent}" opacity="0.82" />
            <circle cx="59" cy="16" r="2.2" fill="${accent}" opacity="0.58" />
            <circle cx="50.7" cy="19.6" r="1.2" fill="#ffffff" opacity="0.9" />
          </g>`
        : '';
    inner = `
      <g class="vsl-pet-tail">
        <path d="M 78 72 C 92 70, 96 58, 92 50 C 86 52, 83 60, 77 66 Z" fill="${accent}" opacity="0.55" />
      </g>
      <g class="vsl-pam-body">
        <g class="vsl-pet-gill-l" stroke="${accent}" stroke-width="4.2" stroke-linecap="round">
          <line x1="25" y1="43" x2="11" y2="33" />
          <line x1="22" y1="53" x2="7" y2="52" />
          <line x1="25" y1="63" x2="12" y2="70" />
        </g>
        <g class="vsl-pet-gill-r" stroke="${accent}" stroke-width="4.2" stroke-linecap="round">
          <line x1="79" y1="43" x2="93" y2="33" />
          <line x1="82" y1="53" x2="97" y2="52" />
          <line x1="79" y1="63" x2="92" y2="70" />
        </g>
        <ellipse cx="52" cy="56" rx="33" ry="29" fill="url(#${safeUid}_body)" stroke="${accent}" stroke-opacity="0.36" stroke-width="1.5" />
        <ellipse cx="52" cy="56" rx="33" ry="29" fill="url(#${safeUid}_rim)" />
        <ellipse cx="39" cy="39" rx="11" ry="5.4" transform="rotate(-20 39 39)" fill="#ffffff" opacity="0.65" />
        ${crest}
        <ellipse cx="32" cy="60" rx="4.4" ry="2.6" fill="${accent}" opacity="0.42" />
        <ellipse cx="72" cy="60" rx="4.4" ry="2.6" fill="${accent}" opacity="0.42" />
        <path d="M 43 62 Q 52 69 61 62" fill="none" stroke="${eye}" stroke-width="2" stroke-linecap="round" />
        ${renderEyesGroup(cfg, 40, 64, 51, { rxEye: 5.0, ryEye: 5.6, pupilR: 3.0 })}
      </g>`;
  } else {
    // Original Floating Bubble
    const crest =
      cfg.showCrest !== false
        ? `<g class="vsl-pam-crest">
            <path d="M 52 17 C 52 9, 60 6, 65 9 C 60 12, 57 14, 55 18 Z" fill="${accent}" />
            <circle cx="65.5" cy="8.5" r="2.6" fill="${accent}" opacity="0.85" />
          </g>`
        : '';
    inner = `
      ${crest}
      <g class="vsl-pam-body">
        <circle cx="52" cy="54" r="36" fill="url(#${safeUid}_body)" stroke="${accent}" stroke-opacity="0.28" stroke-width="1.4" />
        <circle cx="52" cy="54" r="36" fill="url(#${safeUid}_rim)" />
        <ellipse cx="38" cy="34" rx="13" ry="7" transform="rotate(-24 38 34)" fill="#ffffff" opacity="0.72" />
        <circle cx="29" cy="44" r="2.6" fill="#ffffff" opacity="0.6" />
        ${renderEyesGroup(cfg, 41, 63, 47, { rxEye: 5.2, ryEye: 6.2, pupilR: 3.0 })}
      </g>`;
  }

  return `<svg class="vsl-pam-svg vsl-pet-${escAttr(pet)}" viewBox="0 0 104 104" width="${size}" height="${size}" aria-hidden="true">${defs}${inner}</svg>`;
}
