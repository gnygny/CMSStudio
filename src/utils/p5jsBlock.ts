import type { P5jsBlockConfig, P5jsSavedScript } from '../types/cms';

export interface P5jsBuiltinPreset {
  id: string;
  name: string;
  category: string;
  description: string;
  backgroundColor: string;
  heightPx: number;
  code: string;
}

export const P5JS_BUILTIN_PRESETS: P5jsBuiltinPreset[] = [
  {
    id: 'flow-field',
    name: 'Perlin Flow Ribbons',
    category: 'Generative',
    description: 'Luminous Perlin noise vector field with pointer turbulence.',
    backgroundColor: '#070b18',
    heightPx: 440,
    code: `// Perlin Flow Ribbons — move your cursor to bend the field
let particles = [];
const COUNT = 260;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  background(225, 68, 9);
  for (let i = 0; i < COUNT; i++) {
    particles.push({
      x: random(width),
      y: random(height),
      hue: random(185, 295),
      speed: random(1.2, 2.8)
    });
  }
}

function draw() {
  noStroke();
  fill(225, 68, 9, 10);
  rect(0, 0, width, height);

  for (let p of particles) {
    let n = noise(p.x * 0.004, p.y * 0.004, frameCount * 0.003);
    let angle = n * TWO_PI * 2.2;
    if (mouseX > 0 && mouseY > 0) {
      let d = dist(p.x, p.y, mouseX, mouseY);
      if (d < 150) {
        angle += map(d, 0, 150, 1.4, 0);
      }
    }
    let nx = p.x + cos(angle) * p.speed;
    let ny = p.y + sin(angle) * p.speed;
    stroke((p.hue + frameCount * 0.25) % 360, 82, 95, 72);
    strokeWeight(1.8);
    line(p.x, p.y, nx, ny);
    p.x = nx;
    p.y = ny;
    if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) {
      p.x = random(width);
      p.y = random(height);
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  background(225, 68, 9);
}`,
  },
  {
    id: 'wave-mesh',
    name: 'Harmonic Wave Grid',
    category: 'Interactive',
    description: 'Kinetic dot matrix reacting smoothly to cursor proximity.',
    backgroundColor: '#090d16',
    heightPx: 420,
    code: `// Harmonic Wave Grid
function setup() {
  createCanvas(windowWidth, windowHeight);
  noStroke();
}

function draw() {
  background(9, 13, 22);
  let step = 28;
  let t = frameCount * 0.035;
  for (let x = step; x < width - step * 0.5; x += step) {
    for (let y = step; y < height - step * 0.5; y += step) {
      let d = dist(x, y, mouseX || width * 0.5, mouseY || height * 0.5);
      let wave = sin(x * 0.025 + t) * cos(y * 0.025 - t * 0.8);
      let ripple = sin(d * 0.045 - t * 2.1) * exp(-d * 0.0035);
      let radius = map(wave + ripple * 1.4, -2, 2, 2.5, 11);
      let r = map(wave, -1, 1, 56, 168);
      let g = map(ripple, -1, 1, 160, 245);
      fill(r, g, 255, 220);
      circle(x, y + ripple * 12, max(2, radius));
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'constellation',
    name: 'Orbital Constellations',
    category: 'Network',
    description: 'Connected drifting nodes that link to your pointer in real time.',
    backgroundColor: '#0b1020',
    heightPx: 420,
    code: `// Orbital Constellations
let nodes = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  for (let i = 0; i < 64; i++) {
    nodes.push({
      x: random(width),
      y: random(height),
      vx: random(-0.9, 0.9),
      vy: random(-0.9, 0.9),
      r: random(2.5, 5)
    });
  }
}

function draw() {
  background(11, 16, 32);
  for (let i = 0; i < nodes.length; i++) {
    let a = nodes[i];
    a.x += a.vx;
    a.y += a.vy;
    if (a.x < 0 || a.x > width) a.vx *= -1;
    if (a.y < 0 || a.y > height) a.vy *= -1;

    for (let j = i + 1; j < nodes.length; j++) {
      let b = nodes[j];
      let d = dist(a.x, a.y, b.x, b.y);
      if (d < 130) {
        stroke(96, 165, 250, map(d, 0, 130, 175, 0));
        strokeWeight(1);
        line(a.x, a.y, b.x, b.y);
      }
    }
    if (mouseX > 0 && mouseY > 0) {
      let dm = dist(a.x, a.y, mouseX, mouseY);
      if (dm < 160) {
        stroke(52, 211, 153, map(dm, 0, 160, 210, 0));
        line(a.x, a.y, mouseX, mouseY);
      }
    }
    noStroke();
    fill(224, 242, 254);
    circle(a.x, a.y, a.r * 2);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'lissajous',
    name: 'Lissajous Harmonics',
    category: 'Geometric',
    description: 'Glowing parametric curves modulated by horizontal pointer motion.',
    backgroundColor: '#0c0818',
    heightPx: 420,
    code: `// Lissajous Harmonics
function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
}

function draw() {
  background(255, 65, 8, 22);
  translate(width / 2, height / 2);
  let t = frameCount * 0.015;
  let freqX = 3;
  let freqY = mouseX > 0 ? map(mouseX, 0, width, 2, 6) : 4;
  let rx = min(width, height) * 0.36;
  let ry = min(width, height) * 0.34;

  noFill();
  for (let layer = 0; layer < 4; layer++) {
    stroke((200 + layer * 36 + frameCount * 0.6) % 360, 82, 96, 75);
    strokeWeight(1.8);
    beginShape();
    for (let a = 0; a <= TWO_PI; a += 0.03) {
      let x = sin(a * freqX + t + layer * 0.25) * rx;
      let y = cos(a * freqY - t * 0.8 + layer * 0.2) * ry;
      vertex(x, y);
    }
    endShape(CLOSE);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'chromatic-rings',
    name: 'Chromatic Concentric Pulse',
    category: 'Abstract',
    description: 'Expanding radial waveform rings with soft glow blending.',
    backgroundColor: '#050814',
    heightPx: 400,
    code: `// Chromatic Concentric Pulse
function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  noFill();
}

function draw() {
  background(228, 72, 7);
  translate(width / 2, height / 2);
  let rings = 18;
  let maxR = min(width, height) * 0.44;
  for (let i = 1; i <= rings; i++) {
    let pct = i / rings;
    let baseR = pct * maxR;
    stroke((190 + pct * 130 + frameCount * 0.8) % 360, 85, 95, 78);
    strokeWeight(1.6);
    beginShape();
    for (let a = 0; a <= TWO_PI + 0.1; a += 0.08) {
      let wobble = sin(a * 6 + frameCount * 0.04 - i * 0.4) * (10 * pct);
      let r = baseR + wobble;
      vertex(cos(a) * r, sin(a) * r);
    }
    endShape(CLOSE);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'transparent-confetti',
    name: 'Floating Silk Ribbons (Transparent Ready)',
    category: 'Overlay',
    description: 'Clean transparent-background particle ribbons ideal over any page theme.',
    backgroundColor: '#0f172a',
    heightPx: 380,
    code: `// Floating Silk Ribbons — works with Transparent Background enabled
let ribbons = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  for (let i = 0; i < 24; i++) {
    ribbons.push({
      y: random(height),
      amp: random(18, 52),
      freq: random(0.004, 0.012),
      speed: random(0.015, 0.04),
      hue: random(190, 330),
      phase: random(TWO_PI)
    });
  }
}

function draw() {
  clear();
  noFill();
  for (let r of ribbons) {
    stroke((r.hue + frameCount * 0.2) % 360, 76, 92, 55);
    strokeWeight(2);
    beginShape();
    for (let x = 0; x <= width; x += 18) {
      let y = r.y + sin(x * r.freq + frameCount * r.speed + r.phase) * r.amp;
      vertex(x, y);
    }
    endShape();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
];

export const DEFAULT_P5JS_SCRIPT = P5JS_BUILTIN_PRESETS[0].code;

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function sanitizeColor(color: unknown, fallback: string): string {
  const s = String(color || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
  if (/^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(\s*,\s*[0-9.]+)?\s*\)$/.test(s)) return s;
  return fallback;
}

export function createDefaultP5jsBlockConfig(): P5jsBlockConfig {
  return {
    title: 'Interactive p5.js Sketch',
    caption: '',
    presetId: P5JS_BUILTIN_PRESETS[0].id,
    libraryScriptId: undefined,
    code: DEFAULT_P5JS_SCRIPT,
    heightPx: 440,
    fullWidth: false,
    showFullscreenControl: true,
    showRestartControl: true,
    transparentBackground: false,
    backgroundColor: '#070b18',
    borderRadiusPx: 14,
    autoplay: true,
    pauseWhenOffscreen: true,
  };
}

export function normalizeP5jsBlockConfig(raw?: Partial<P5jsBlockConfig>): P5jsBlockConfig {
  const def = createDefaultP5jsBlockConfig();
  if (!raw || typeof raw !== 'object') return def;
  const rawCode = typeof raw.code === 'string' && raw.code.trim() ? raw.code : def.code;
  return {
    title: typeof raw.title === 'string' ? raw.title : def.title,
    caption: typeof raw.caption === 'string' ? raw.caption : def.caption,
    presetId: typeof raw.presetId === 'string' ? raw.presetId : def.presetId,
    libraryScriptId: typeof raw.libraryScriptId === 'string' && raw.libraryScriptId ? raw.libraryScriptId : undefined,
    code: rawCode.slice(0, 120_000),
    heightPx: clamp(Math.round(Number(raw.heightPx) || def.heightPx), 180, 960),
    fullWidth: Boolean(raw.fullWidth),
    showFullscreenControl: raw.showFullscreenControl !== false,
    showRestartControl: raw.showRestartControl !== false,
    transparentBackground: Boolean(raw.transparentBackground),
    backgroundColor: sanitizeColor(raw.backgroundColor, def.backgroundColor),
    borderRadiusPx: clamp(Math.round(Number(raw.borderRadiusPx ?? def.borderRadiusPx)), 0, 32),
    autoplay: raw.autoplay !== false,
    pauseWhenOffscreen: raw.pauseWhenOffscreen !== false,
  };
}

export function normalizeP5jsLibrary(raw?: P5jsSavedScript[]): P5jsSavedScript[] {
  if (!Array.isArray(raw)) return [];
  const now = new Date().toISOString();
  return raw
    .filter((s) => s && typeof s === 'object' && typeof s.name === 'string' && typeof s.code === 'string')
    .map((s, idx) => ({
      id: String(s.id || `p5lib-${idx}-${Date.now()}`),
      name: s.name.trim() || `Sketch ${idx + 1}`,
      description: typeof s.description === 'string' ? s.description.trim() : '',
      category: typeof s.category === 'string' && s.category.trim() ? s.category.trim() : 'Custom',
      code: s.code.slice(0, 120_000),
      backgroundColor: sanitizeColor(s.backgroundColor, '#070b18'),
      heightPx: clamp(Math.round(Number(s.heightPx) || 440), 180, 960),
      createdAt: s.createdAt || now,
      updatedAt: s.updatedAt || now,
    }));
}

export function upsertP5jsLibraryScript(
  library: P5jsSavedScript[],
  input: {
    id?: string;
    name: string;
    description?: string;
    category?: string;
    code: string;
    backgroundColor?: string;
    heightPx?: number;
  }
): { library: P5jsSavedScript[]; saved: P5jsSavedScript } {
  const cleanLib = normalizeP5jsLibrary(library);
  const now = new Date().toISOString();
  const cleanName = input.name.trim() || 'Untitled p5.js Sketch';
  const existingIdx = input.id ? cleanLib.findIndex((item) => item.id === input.id) : -1;

  if (existingIdx >= 0) {
    const updated: P5jsSavedScript = {
      ...cleanLib[existingIdx],
      name: cleanName,
      description: (input.description || '').trim(),
      category: (input.category || 'Custom').trim() || 'Custom',
      code: input.code.slice(0, 120_000),
      backgroundColor: sanitizeColor(input.backgroundColor, cleanLib[existingIdx].backgroundColor || '#070b18'),
      heightPx: clamp(Math.round(Number(input.heightPx) || cleanLib[existingIdx].heightPx || 440), 180, 960),
      updatedAt: now,
    };
    const next = cleanLib.slice();
    next[existingIdx] = updated;
    return { library: next, saved: updated };
  }

  const created: P5jsSavedScript = {
    id: `p5lib-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    description: (input.description || '').trim(),
    category: (input.category || 'Custom').trim() || 'Custom',
    code: input.code.slice(0, 120_000),
    backgroundColor: sanitizeColor(input.backgroundColor, '#070b18'),
    heightPx: clamp(Math.round(Number(input.heightPx) || 440), 180, 960),
    createdAt: now,
    updatedAt: now,
  };
  return { library: [created, ...cleanLib], saved: created };
}

export function deleteP5jsLibraryScript(
  library: P5jsSavedScript[],
  id: string
): P5jsSavedScript[] {
  return normalizeP5jsLibrary(library).filter((item) => item.id !== id);
}

function escapeHtmlAttr(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeScriptTagClose(code: string): string {
  return String(code || '').replace(/<\/script/gi, '<\\/script');
}

/**
 * Tiny pre-boot shim for p5.js v2.x that disables friendly error fetches & short-circuits
 * automatic en-US/CDN translation requests so sketches run 100% offline with zero console errors.
 */
export function buildP5jsBootShimJs(): string {
  return `(function(){
  if (window._vslP5FetchShimmed) return;
  window._vslP5FetchShimmed = true;
  if (typeof window.fetch === 'function') {
    var origFetch = window.fetch.bind(window);
    window.fetch = function(input, init) {
      try {
        var url = typeof input === 'string' ? input : (input && input.url ? String(input.url) : '');
        if (/cdn\\.jsdelivr\\.net\\/npm\\/p5|translations\\/[^/]+\\/extracted\\.json|(?:^|\\/)en-US\\.json(?:\\?|$)/i.test(url)) {
          return Promise.resolve(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
      } catch (_e) {}
      return origFetch(input, init);
    };
  }
})();`;
}

/**
 * Builds an isolated HTML document for running p5.js inside a sandboxed iframe.
 * Supports passing raw pre-fetched `inlineP5Source` so the preview never fails behind
 * cookie-authenticated proxies or opaque null-origin sandboxes.
 */
export function buildP5jsSandboxSrcdoc(
  cfg: P5jsBlockConfig,
  p5ScriptAbsoluteUrl: string,
  instanceId = 'p5-live',
  inlineP5Source?: string | null
): string {
  const bg = cfg.transparentBackground ? 'transparent' : sanitizeColor(cfg.backgroundColor, '#070b18');
  const safeCode = escapeScriptTagClose(cfg.code || DEFAULT_P5JS_SCRIPT);
  const safeId = JSON.stringify(instanceId);
  const shimJs = escapeScriptTagClose(buildP5jsBootShimJs());
  const p5WebGpuUrl = p5ScriptAbsoluteUrl.replace(/p5\.min\.js(\?.*)?$/i, 'p5.webgpu.min.js$1');
  const p5LoaderTag =
    inlineP5Source && inlineP5Source.length > 1000
      ? `<script>${escapeScriptTagClose(inlineP5Source)}</script>`
      : `<script src="${escapeHtmlAttr(p5ScriptAbsoluteUrl)}" crossorigin="anonymous" onerror="window.__vslP5LocalFailed=true"></script>
<script src="${escapeHtmlAttr(p5WebGpuUrl)}" crossorigin="anonymous" onerror="void 0"></script>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:${bg};}
  main,canvas{display:block;max-width:100%;max-height:100%;}
  .vsl-p5-err{position:fixed;inset:12px;padding:14px 16px;border-radius:10px;background:rgba(127,29,29,0.92);color:#fee2e2;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;overflow:auto;z-index:99;border:1px solid rgba(252,165,165,0.4);}
</style>
<script>
(function(){
  var INSTANCE_ID = ${safeId};
  window.__vslP5EarlyError = null;
  function showErr(msg){
    var text = String(msg || 'Unknown sketch error');
    window.__vslP5EarlyError = text;
    try { window.parent.postMessage({ type: 'vsl-p5js-error', id: INSTANCE_ID, message: text }, '*'); } catch(_e) {}
    if (!document.body) return;
    var el = document.getElementById('vsl-p5-err-box');
    if(!el){ el = document.createElement('div'); el.id = 'vsl-p5-err-box'; el.className = 'vsl-p5-err'; document.body.appendChild(el); }
    el.textContent = 'p5.js Sketch Error: ' + text;
  }
  window.__vslP5ReportErr = showErr;
  window.addEventListener('error', function(ev){
    showErr(ev && (ev.message || (ev.error && ev.error.message)) || 'Runtime error');
  });
  window.addEventListener('unhandledrejection', function(ev){
    showErr(ev && ev.reason ? (ev.reason.message || String(ev.reason)) : 'Unhandled promise rejection');
  });
})();
</script>
<script>${shimJs}</script>
${p5LoaderTag}
</head>
<body>
<script>
(function(){
  window.addEventListener('message', function(ev){
    var d = ev && ev.data;
    if(!d || d.type !== 'vsl-p5js-control') return;
    if(d.action === 'pause' && typeof window.noLoop === 'function'){ try{ window.noLoop(); }catch(_e){} }
    if(d.action === 'resume' && typeof window.loop === 'function'){ try{ window.loop(); }catch(_e){} }
  });
  if (typeof window.p5 !== 'undefined') {
    try { window.p5.disableFriendlyErrors = true; } catch(_e) {}
  }
})();
</script>
<script>
${safeCode}
</script>
<script>
(function(){
  var INSTANCE_ID = ${safeId};
  var attempts = 0;
  var cdnFallbackStarted = false;
  function loadCdnFallback() {
    if (cdnFallbackStarted) return;
    cdnFallbackStarted = true;
    var s1 = document.createElement('script');
    s1.src = 'https://cdn.jsdelivr.net/npm/p5@2.4.0/lib/p5.js';
    s1.crossOrigin = 'anonymous';
    s1.onload = function() {
      var s2 = document.createElement('script');
      s2.src = 'https://cdn.jsdelivr.net/npm/p5@2.4.0/lib/p5.webgpu.js';
      s2.crossOrigin = 'anonymous';
      s2.onload = function() { attempts = 0; ensureBoot(); };
      s2.onerror = function() { attempts = 0; ensureBoot(); };
      document.head.appendChild(s2);
    };
    s1.onerror = function() {
      attempts = 20;
      ensureBoot();
    };
    document.head.appendChild(s1);
  }
  function ensureBoot() {
    try {
      var P5Ctor = typeof window.p5 === 'function' ? window.p5 : (window.p5 && typeof window.p5.default === 'function' ? window.p5.default : null);
      if (!P5Ctor) {
        if ((window.__vslP5LocalFailed || attempts >= 4) && !cdnFallbackStarted) {
          loadCdnFallback();
          return;
        }
        if (attempts < 15) {
          attempts++;
          setTimeout(ensureBoot, 80);
          return;
        }
        var el = document.getElementById('vsl-p5-err-box') || document.createElement('div');
        el.id = 'vsl-p5-err-box';
        el.className = 'vsl-p5-err';
        el.textContent = window.__vslP5EarlyError
          ? ('p5.js Runtime Error: ' + window.__vslP5EarlyError)
          : 'p5.js library failed to load inside preview.';
        if (!el.parentNode) document.body.appendChild(el);
        try { window.parent.postMessage({ type: 'vsl-p5js-error', id: INSTANCE_ID, message: el.textContent }, '*'); } catch(_e) {}
        return;
      }
      var prevErr = document.getElementById('vsl-p5-err-box');
      if (prevErr && prevErr.parentNode) prevErr.parentNode.removeChild(prevErr);
      var hasGlobalFns = typeof window.setup === 'function' || typeof window.draw === 'function';
      if (hasGlobalFns && !P5Ctor.instance && window._setupDone === undefined && !document.querySelector('canvas')) {
        try { new P5Ctor(); } catch(_e) {}
      }
      if (!${cfg.autoplay ? 'true' : 'false'} && typeof window.noLoop === 'function') {
        setTimeout(function(){ try { window.noLoop(); } catch(_e) {} }, 120);
      }
      try { window.parent.postMessage({ type: 'vsl-p5js-ready', id: INSTANCE_ID }, '*'); } catch(_e) {}
    } catch(err) {
      var el2 = document.createElement('div');
      el2.className = 'vsl-p5-err';
      el2.textContent = 'p5.js Boot Error: ' + (err && err.message ? err.message : String(err));
      document.body.appendChild(el2);
    }
  }
  window.addEventListener('load', function(){ setTimeout(ensureBoot, 30); });
  if (document.readyState === 'complete') {
    setTimeout(ensureBoot, 30);
  }
  if (typeof ResizeObserver !== 'undefined') {
    try {
      var ro = new ResizeObserver(function(){
        if (typeof window.resizeCanvas === 'function' && window.innerWidth > 0 && window.innerHeight > 0) {
          try { window.resizeCanvas(window.innerWidth, window.innerHeight); } catch(_e) {}
        }
      });
      ro.observe(document.documentElement);
    } catch(_e) {}
  }
})();
</script>
</body>
</html>`;
}

export function computeP5jsSketchKey(cfg: P5jsBlockConfig): string {
  const src = `${cfg.transparentBackground ? '1' : '0'}|${cfg.backgroundColor}|${cfg.autoplay ? '1' : '0'}|${cfg.code}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < src.length; i++) {
    const ch = src.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function collectP5jsExportFiles(
  blocksList: Array<Array<{ type: string; data?: Record<string, unknown> }>>
): Record<string, string> {
  const files: Record<string, string> = {};
  let hasAny = false;
  const visit = (blocks: Array<{ type: string; data?: Record<string, unknown> }>) => {
    for (const b of blocks) {
      if (!b || typeof b !== 'object') continue;
      if (b.type === 'p5js') {
        hasAny = true;
        const cfg = normalizeP5jsBlockConfig(b.data?.p5jsBlock as Partial<P5jsBlockConfig> | undefined);
        const key = computeP5jsSketchKey(cfg);
        const htmlPath = `assets/p5-sketch-${key}.html`;
        const jsPath = `assets/p5-sketch-${key}.js`;
        if (!files[htmlPath]) {
          const bg = cfg.transparentBackground ? 'transparent' : sanitizeColor(cfg.backgroundColor, '#070b18');
          files[htmlPath] = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:${bg};}main,canvas{display:block;max-width:100%;max-height:100%;}</style>
<script src="./p5-boot.js" defer></script>
<script src="./p5.min.js" defer></script>
<script src="./p5.webgpu.min.js" defer></script>
<script src="./p5-sketch-${key}.js" defer></script>
</head>
<body></body>
</html>`;
          files[jsPath] = `/* Verselio Self-Hosted p5.js Sketch (${key}) */
if (typeof window.p5 !== 'undefined') { try { window.p5.disableFriendlyErrors = true; } catch (_e) {} }
window.addEventListener('message', function(ev) {
  var d = ev && ev.data;
  if (!d || d.type !== 'vsl-p5js-control') return;
  if (d.action === 'pause' && typeof window.noLoop === 'function') { try { window.noLoop(); } catch (_e) {} }
  if (d.action === 'resume' && typeof window.loop === 'function') { try { window.loop(); } catch (_e) {} }
});

${cfg.code}

(function() {
  function boot() {
    if (typeof window.p5 === 'function' && (typeof window.setup === 'function' || typeof window.draw === 'function')) {
      if (!window.p5.instance && window._setupDone === undefined && !document.querySelector('canvas')) {
        try { new window.p5(); } catch (_e) {}
      }
      if (!${cfg.autoplay ? 'true' : 'false'} && typeof window.noLoop === 'function') {
        setTimeout(function() { try { window.noLoop(); } catch (_e) {} }, 120);
      }
    }
  }
  window.addEventListener('load', function() { setTimeout(boot, 30); });
  if (document.readyState === 'complete') {
    setTimeout(boot, 30);
  }
  if (typeof ResizeObserver !== 'undefined') {
    try {
      var ro = new ResizeObserver(function() {
        if (typeof window.resizeCanvas === 'function' && window.innerWidth > 0 && window.innerHeight > 0) {
          try { window.resizeCanvas(window.innerWidth, window.innerHeight); } catch (_e) {}
        }
      });
      ro.observe(document.documentElement);
    } catch (_e) {}
  }
})();
`;
        }
      }
      const d = b.data || {};
      if (d.layoutGrid) {
        const lg = d.layoutGrid as {
          columns?: Array<{ blocks?: Array<{ type: string; data?: Record<string, unknown> }> }>;
          cells?: Array<{ blocks?: Array<{ type: string; data?: Record<string, unknown> }> }>;
        };
        if (Array.isArray(lg.columns)) {
          for (const col of lg.columns) {
            if (Array.isArray(col.blocks)) visit(col.blocks);
          }
        }
        if (Array.isArray(lg.cells)) {
          for (const cell of lg.cells) {
            if (Array.isArray(cell.blocks)) visit(cell.blocks);
          }
        }
      }
      if (d.resizableBox && Array.isArray((d.resizableBox as { blocks?: unknown[] }).blocks)) {
        visit((d.resizableBox as { blocks: Array<{ type: string; data?: Record<string, unknown> }> }).blocks);
      }
      if (d.tabsBlock && Array.isArray((d.tabsBlock as { tabs?: Array<{ blocks?: unknown[] }> }).tabs)) {
        for (const t of (d.tabsBlock as { tabs: Array<{ blocks?: Array<{ type: string; data?: Record<string, unknown> }> }> }).tabs) {
          if (Array.isArray(t.blocks)) visit(t.blocks);
        }
      }
      if (d.backgroundBlock && Array.isArray((d.backgroundBlock as { blocks?: unknown[] }).blocks)) {
        visit((d.backgroundBlock as { blocks: Array<{ type: string; data?: Record<string, unknown> }> }).blocks);
      }
      if (d.fullscreenMedia && Array.isArray((d.fullscreenMedia as { blocks?: unknown[] }).blocks)) {
        visit((d.fullscreenMedia as { blocks: Array<{ type: string; data?: Record<string, unknown> }> }).blocks);
      }
    }
  };
  for (const list of blocksList) visit(list);
  if (hasAny) {
    files['assets/p5-boot.js'] = buildP5jsBootShimJs();
  }
  return files;
}

export function renderP5jsBlockStaticHtml(
  rawCfg: Partial<P5jsBlockConfig> | undefined,
  scrollAttr = '',
  relativePrefix = ''
): string {
  const cfg = normalizeP5jsBlockConfig(rawCfg);
  const key = computeP5jsSketchKey(cfg);
  const frameSrc = `${relativePrefix}assets/p5-sketch-${key}.html`;

  const stageStyle = [
    `height:${cfg.heightPx}px`,
    `border-radius:${cfg.fullWidth ? 0 : cfg.borderRadiusPx}px`,
    cfg.transparentBackground ? 'background:transparent' : `background:${cfg.backgroundColor}`,
  ].join(';');

  const controlsHtml =
    cfg.showRestartControl || cfg.showFullscreenControl
      ? `<div class="vsl-p5js-controls">${
          cfg.showRestartControl
            ? `<button type="button" class="vsl-p5js-btn" data-p5js-restart="true" aria-label="Restart p5.js sketch" title="Restart sketch">↻</button>`
            : ''
        }${
          cfg.showFullscreenControl
            ? `<button type="button" class="vsl-p5js-btn" data-p5js-fullscreen="true" aria-label="Toggle fullscreen p5.js sketch" title="Toggle fullscreen">⛶</button>`
            : ''
        }</div>`
      : '';

  return `<section class="vsl-p5js-block${cfg.fullWidth ? ' is-full-width' : ''}${cfg.transparentBackground ? ' is-transparent' : ''}" data-vsl-p5js="true" data-p5js-pause-offscreen="${cfg.pauseWhenOffscreen ? 'true' : 'false'}"${scrollAttr}>
  ${cfg.title ? `<header class="vsl-p5js-header"><h3>${escapeHtmlAttr(cfg.title)}</h3></header>` : ''}
  <div class="vsl-p5js-stage" data-p5js-stage="true" style="${stageStyle}">
    <iframe class="vsl-p5js-frame" data-p5js-frame="true" src="${escapeHtmlAttr(frameSrc)}" title="${escapeHtmlAttr(cfg.title || 'Interactive p5.js sketch')}" sandbox="allow-scripts allow-same-origin"></iframe>
    ${controlsHtml}
  </div>
  ${cfg.caption ? `<p class="vsl-p5js-caption">${escapeHtmlAttr(cfg.caption)}</p>` : ''}
</section>`;
}

export function buildP5jsStaticCss(): string {
  return `
/* p5.js Creative Coding Canvas Block */
.vsl-p5js-block{margin:28px 0;position:relative}
.vsl-p5js-block.is-full-width{width:100vw;max-width:100vw;margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw)}
.vsl-p5js-block.is-full-width .vsl-p5js-header,.vsl-p5js-block.is-full-width .vsl-p5js-caption{max-width:1120px;margin-left:auto;margin-right:auto;padding-left:20px;padding-right:20px}
.vsl-p5js-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.vsl-p5js-header h3{margin:0;font-size:1.05rem;font-weight:700}
.vsl-p5js-stage{position:relative;width:100%;overflow:hidden;border:1px solid rgba(148,163,184,0.22);box-shadow:0 12px 32px -16px rgba(15,23,42,0.35)}
.vsl-p5js-block.is-transparent .vsl-p5js-stage{border-color:transparent;box-shadow:none;background:transparent!important}
.vsl-p5js-block.is-full-width .vsl-p5js-stage{border-left:none;border-right:none;border-radius:0!important}
.vsl-p5js-stage:fullscreen,.vsl-p5js-stage:-webkit-full-screen{width:100vw!important;height:100vh!important;border-radius:0!important;border:none!important}
.vsl-p5js-frame{display:block;width:100%;height:100%;border:0;background:transparent}
.vsl-p5js-controls{position:absolute;top:12px;right:12px;z-index:10;display:flex;align-items:center;gap:6px}
.vsl-p5js-btn{width:34px;height:34px;border-radius:9px;border:1px solid rgba(255,255,255,0.22);background:rgba(15,23,42,0.68);color:#f8fafc;font-size:15px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;backdrop-filter:blur(8px);transition:transform .16s ease,background .16s ease}
.vsl-p5js-btn:hover{background:rgba(37,99,235,0.88);transform:scale(1.05)}
.vsl-p5js-caption{margin:10px 0 0;font-size:.86rem;opacity:.75;text-align:center}
`;
}

export function buildP5jsStaticJs(): string {
  return `
  /* p5.js Creative Coding Block Controls & Fullscreen Runtime */
  document.querySelectorAll('[data-vsl-p5js="true"]').forEach(function(section){
    var frame = section.querySelector('[data-p5js-frame="true"]');
    var stage = section.querySelector('[data-p5js-stage="true"]');
    if(!frame) return;
    var baseSrc = frame.getAttribute('src') || '';
    var restartBtn = section.querySelector('[data-p5js-restart="true"]');
    if(restartBtn){
      restartBtn.addEventListener('click', function(){
        if(!baseSrc) return;
        var sep = baseSrc.indexOf('?') >= 0 ? '&' : '?';
        frame.setAttribute('src', baseSrc + sep + 'r=' + Date.now());
      });
    }
    var fsBtn = section.querySelector('[data-p5js-fullscreen="true"]');
    if(fsBtn && stage){
      fsBtn.addEventListener('click', function(){
        var docFs = document.fullscreenElement || document.webkitFullscreenElement;
        if(docFs === stage){
          if(document.exitFullscreen) document.exitFullscreen();
          else if(document.webkitExitFullscreen) document.webkitExitFullscreen();
        } else {
          if(stage.requestFullscreen) stage.requestFullscreen();
          else if(stage.webkitRequestFullscreen) stage.webkitRequestFullscreen();
        }
      });
    }
    var pauseOffscreen = section.getAttribute('data-p5js-pause-offscreen') === 'true';
    if(pauseOffscreen && typeof IntersectionObserver !== 'undefined'){
      var obs = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          try {
            if(frame.contentWindow){
              frame.contentWindow.postMessage({ type: 'vsl-p5js-control', action: entry.isIntersecting ? 'resume' : 'pause' }, '*');
            }
          } catch(_e) {}
        });
      }, { threshold: 0.05 });
      obs.observe(section);
    }
  });
`;
}
