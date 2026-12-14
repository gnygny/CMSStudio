import type {
  CaptchaChallengeMode,
  CaptchaDifficulty,
  EntryCaptchaConfig,
  PageEntry,
  PostEntry,
} from '../types/cms';
import { escapeHtml } from './security';

export const DEFAULT_ENTRY_CAPTCHA: EntryCaptchaConfig = {
  enabled: false,
  mode: 'math',
  difficulty: 'medium',
  title: 'Human Verification Required',
  description: 'Complete this quick challenge to view the full content of this page.',
  buttonLabel: 'Verify & Unlock Content',
  rememberSession: true,
};

const VALID_MODES = new Set<CaptchaChallengeMode>(['math', 'visual-code', 'slider']);
const VALID_DIFFICULTIES = new Set<CaptchaDifficulty>(['easy', 'medium', 'hard']);

export function normalizeEntryCaptcha(
  raw?: Partial<EntryCaptchaConfig> | null
): EntryCaptchaConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ENTRY_CAPTCHA };
  }
  const mode: CaptchaChallengeMode = VALID_MODES.has(raw.mode as CaptchaChallengeMode)
    ? (raw.mode as CaptchaChallengeMode)
    : DEFAULT_ENTRY_CAPTCHA.mode;
  const difficulty: CaptchaDifficulty = VALID_DIFFICULTIES.has(
    raw.difficulty as CaptchaDifficulty
  )
    ? (raw.difficulty as CaptchaDifficulty)
    : DEFAULT_ENTRY_CAPTCHA.difficulty;

  return {
    enabled: Boolean(raw.enabled),
    mode,
    difficulty,
    title:
      typeof raw.title === 'string' && raw.title.trim()
        ? raw.title.trim().slice(0, 120)
        : DEFAULT_ENTRY_CAPTCHA.title,
    description:
      typeof raw.description === 'string' && raw.description.trim()
        ? raw.description.trim().slice(0, 280)
        : DEFAULT_ENTRY_CAPTCHA.description,
    buttonLabel:
      typeof raw.buttonLabel === 'string' && raw.buttonLabel.trim()
        ? raw.buttonLabel.trim().slice(0, 60)
        : DEFAULT_ENTRY_CAPTCHA.buttonLabel,
    rememberSession:
      typeof raw.rememberSession === 'boolean'
        ? raw.rememberSession
        : DEFAULT_ENTRY_CAPTCHA.rememberSession,
  };
}

function secureRandomInt(maxExclusive: number): number {
  const bound = Math.max(1, Math.floor(maxExclusive));
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] % bound;
  }
  return Math.floor(Math.random() * bound);
}

export interface MathCaptchaChallenge {
  question: string;
  answer: string;
}

export function generateMathChallenge(
  difficulty: CaptchaDifficulty = 'medium',
  rng: (max: number) => number = secureRandomInt
): MathCaptchaChallenge {
  if (difficulty === 'easy') {
    const a = 2 + rng(8);
    const b = 1 + rng(8);
    return { question: `${a} + ${b} = ?`, answer: String(a + b) };
  }
  if (difficulty === 'hard') {
    const a = 3 + rng(7);
    const b = 3 + rng(7);
    const c = 1 + rng(9);
    const res = a * b + c;
    return { question: `(${a} × ${b}) + ${c} = ?`, answer: String(res) };
  }
  // medium
  const a = 6 + rng(14);
  const b = 2 + rng(11);
  const useSub = rng(2) === 1 && a > b;
  return useSub
    ? { question: `${a} − ${b} = ?`, answer: String(a - b) }
    : { question: `${a} + ${b} = ?`, answer: String(a + b) };
}

const VISUAL_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface VisualCodeChallenge {
  code: string;
  svg: string;
}

export function generateVisualCodeChallenge(
  difficulty: CaptchaDifficulty = 'medium',
  rng: (max: number) => number = secureRandomInt
): VisualCodeChallenge {
  const len = difficulty === 'easy' ? 4 : difficulty === 'hard' ? 7 : 5;
  let code = '';
  for (let i = 0; i < len; i++) {
    code += VISUAL_ALPHABET[rng(VISUAL_ALPHABET.length)];
  }
  const W = 220;
  const H = 64;
  const noiseLines = difficulty === 'easy' ? 3 : difficulty === 'hard' ? 8 : 5;
  const parts: string[] = [];

  parts.push(
    `<rect x="0" y="0" width="${W}" height="${H}" rx="8" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1" />`
  );

  const colors = ['#1e3a8a', '#0f766e', '#7c2d12', '#4c1d95', '#be123c', '#0f172a'];
  for (let i = 0; i < noiseLines; i++) {
    const x1 = rng(W);
    const y1 = rng(H);
    const x2 = rng(W);
    const y2 = rng(H);
    const col = colors[rng(colors.length)];
    parts.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-opacity="0.22" stroke-width="${1 + rng(2)}" />`
    );
  }

  const step = (W - 36) / len;
  for (let i = 0; i < len; i++) {
    const ch = code[i];
    const x = Math.round(22 + i * step + rng(5));
    const y = Math.round(38 + (rng(13) - 6));
    const rot = rng(34) - 17;
    const col = colors[rng(colors.length)];
    parts.push(
      `<text x="${x}" y="${y}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="25" font-weight="800" fill="${col}" transform="rotate(${rot} ${x} ${y})">${escapeHtml(ch)}</text>`
    );
  }

  const svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Verification code image" style="display:block;max-width:100%;height:auto">${parts.join('')}</svg>`;
  return { code, svg };
}

export function verifyCaptchaAnswer(
  expected: string,
  userInput: string,
  caseSensitive = false
): boolean {
  const cleanExp = String(expected || '').trim();
  const cleanIn = String(userInput || '').trim();
  if (!cleanExp || !cleanIn) return false;
  return caseSensitive
    ? cleanExp === cleanIn
    : cleanExp.toUpperCase() === cleanIn.toUpperCase();
}

export function encodeUtf8Base64(text: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(text, 'utf8').toString('base64');
  }
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeUtf8Base64(b64: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8');
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Wraps protected static HTML5 entry body inside a zero-cookie, CSP-compliant CAPTCHA gate.
 * Zero inline scripts or event handlers; hydrated by assets/site-fx.js.
 */
export function buildEntryCaptchaGateHtml(
  entry: Pick<PostEntry | PageEntry, 'id' | 'type' | 'slug' | 'title'>,
  protectedHtml: string,
  rawConfig?: Partial<EntryCaptchaConfig> | null
): string {
  const cfg = normalizeEntryCaptcha(rawConfig);
  if (!cfg.enabled) return protectedHtml;

  const safeId = `captcha-${entry.type}-${entry.id}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const payloadJson = JSON.stringify({ htmlB64: encodeUtf8Base64(protectedHtml) })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  const shieldSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`;

  const challengeAreaHtml =
    cfg.mode === 'slider'
      ? `<div class="vsl-captcha-slider-wrap">
          <div class="vsl-captcha-slider-label">Drag the verification handle all the way to the right (or focus and press Arrow Right)</div>
          <div class="vsl-captcha-slider-track" data-vsl-captcha-slider-track="true">
            <div class="vsl-captcha-slider-fill" data-vsl-captcha-slider-fill="true"></div>
            <button type="button" class="vsl-captcha-slider-thumb" data-vsl-captcha-slider-thumb="true" role="slider" aria-label="Slide to verify" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">→</button>
            <span class="vsl-captcha-slider-hint" data-vsl-captcha-slider-hint="true">Slide to unlock</span>
          </div>
        </div>`
      : `<div class="vsl-captcha-challenge-row">
          <div class="vsl-captcha-prompt" data-vsl-captcha-prompt="true" aria-live="polite">Loading verification challenge…</div>
          <button type="button" class="vsl-captcha-refresh" data-vsl-captcha-refresh="true" aria-label="Generate a new verification challenge" title="New challenge">↻ Refresh</button>
        </div>
        <div class="vsl-captcha-input-row">
          <label class="vsl-sr-only" for="${safeId}-input">Verification answer</label>
          <input id="${safeId}-input" type="text" class="vsl-captcha-input" data-vsl-captcha-input="true" autocomplete="off" spellcheck="false" placeholder="${cfg.mode === 'math' ? 'Enter numeric answer…' : 'Type the characters shown above…'}" required />
          <button type="submit" class="vsl-captcha-submit">${escapeHtml(cfg.buttonLabel)}</button>
        </div>`;

  return `<section class="vsl-captcha-gate" data-vsl-captcha-gate="true" data-captcha-id="${escapeHtml(safeId)}" data-captcha-mode="${escapeHtml(cfg.mode)}" data-captcha-difficulty="${escapeHtml(cfg.difficulty)}" data-captcha-remember="${cfg.rememberSession ? 'true' : 'false'}" aria-label="${escapeHtml(cfg.title)}">
  <div class="vsl-captcha-card">
    <div class="vsl-captcha-head">
      <span class="vsl-captcha-icon">${shieldSvg}</span>
      <div>
        <h2 class="vsl-captcha-title">${escapeHtml(cfg.title)}</h2>
        <p class="vsl-captcha-desc">${escapeHtml(cfg.description)}</p>
      </div>
    </div>
    <form class="vsl-captcha-form" data-vsl-captcha-form="true" novalidate>
      <div class="vsl-captcha-hp" aria-hidden="true">
        <label for="${safeId}-hp">Leave blank</label>
        <input id="${safeId}-hp" type="text" name="website_hp" tabindex="-1" autocomplete="off" data-vsl-captcha-hp="true" />
      </div>
      ${challengeAreaHtml}
      <p class="vsl-captcha-status" data-vsl-captcha-status="true" role="status" aria-live="polite"></p>
    </form>
  </div>
  <noscript><p class="vsl-captcha-noscript">JavaScript is required to complete the CAPTCHA verification and view this protected content.</p></noscript>
  <script type="application/json" class="vsl-captcha-payload">${payloadJson}</script>
</section><div class="vsl-captcha-unlocked" data-vsl-captcha-target="${escapeHtml(safeId)}" hidden></div>`;
}
