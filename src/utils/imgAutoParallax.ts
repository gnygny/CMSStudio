import type {
  ImgAutoParallaxConfig,
  ImgAutoParallaxIdle,
  ImgAutoParallaxTrigger,
  ImgAutoParallaxZoom,
} from '../types/cms';
import { escapeHtml } from './security';

export const DEFAULT_IMG_AUTO_PARALLAX: ImgAutoParallaxConfig = {
  enabled: false,
  strength: 0.08,
  smoothing: 140,
  trigger: 'auto',
  zoom: 'auto',
  idle: 'none',
  focusDepth: 0.5,
  focusBlur: 0,
  multiplier: 1,
};

export const IMG_AUTO_PARALLAX_TRIGGERS: Array<{
  id: ImgAutoParallaxTrigger;
  label: string;
  hint: string;
}> = [
  { id: 'auto', label: 'Auto (Hover + Scroll)', hint: 'Pointer tilt on hover and smooth scroll parallax' },
  { id: 'hover', label: 'Pointer Hover', hint: 'Depth shifts dynamically with mouse or touch' },
  { id: 'scroll', label: 'Scroll Linked', hint: 'Parallax responds continuously to page scroll' },
  { id: 'gyro', label: 'Device Gyroscope', hint: 'Uses orientation sensors on mobile with pointer fallback' },
];

export const IMG_AUTO_PARALLAX_ZOOMS: Array<{
  id: ImgAutoParallaxZoom;
  label: string;
}> = [
  { id: 'auto', label: 'Auto Edge-Safe Zoom' },
  { id: 'fixed', label: 'Fixed Overscan Zoom' },
  { id: 'none', label: 'None (No Zoom)' },
];

export const IMG_AUTO_PARALLAX_IDLES: Array<{
  id: ImgAutoParallaxIdle;
  label: string;
}> = [
  { id: 'none', label: 'None (Still when idle)' },
  { id: 'sway', label: 'Gentle Autonomous Sway' },
];

const VALID_TRIGGERS = new Set<ImgAutoParallaxTrigger>(['auto', 'hover', 'scroll', 'gyro']);
const VALID_ZOOMS = new Set<ImgAutoParallaxZoom>(['auto', 'fixed', 'none']);
const VALID_IDLES = new Set<ImgAutoParallaxIdle>(['none', 'sway']);

function clampNum(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function normalizeImgAutoParallaxConfig(
  raw?: Partial<ImgAutoParallaxConfig> | null
): ImgAutoParallaxConfig {
  const src: Partial<ImgAutoParallaxConfig> = raw || {};
  const trigger = VALID_TRIGGERS.has(src.trigger as ImgAutoParallaxTrigger)
    ? (src.trigger as ImgAutoParallaxTrigger)
    : DEFAULT_IMG_AUTO_PARALLAX.trigger;
  const zoom = VALID_ZOOMS.has(src.zoom as ImgAutoParallaxZoom)
    ? (src.zoom as ImgAutoParallaxZoom)
    : DEFAULT_IMG_AUTO_PARALLAX.zoom;
  const idle = VALID_IDLES.has(src.idle as ImgAutoParallaxIdle)
    ? (src.idle as ImgAutoParallaxIdle)
    : DEFAULT_IMG_AUTO_PARALLAX.idle;

  return {
    enabled: Boolean(src.enabled),
    strength: Math.round(clampNum(src.strength, 0.01, 0.3, DEFAULT_IMG_AUTO_PARALLAX.strength) * 1000) / 1000,
    smoothing: Math.round(clampNum(src.smoothing, 0, 500, DEFAULT_IMG_AUTO_PARALLAX.smoothing)),
    trigger,
    zoom,
    idle,
    focusDepth: Math.round(clampNum(src.focusDepth, 0, 1, DEFAULT_IMG_AUTO_PARALLAX.focusDepth) * 100) / 100,
    focusBlur: Math.round(clampNum(src.focusBlur, 0, 1, DEFAULT_IMG_AUTO_PARALLAX.focusBlur) * 100) / 100,
    multiplier: Math.round(clampNum(src.multiplier, -2, 2, DEFAULT_IMG_AUTO_PARALLAX.multiplier) * 100) / 100,
  };
}

/**
 * Computes edge-safe scale factor for img-auto-parallax zoom modes.
 */
export function computeAutoParallaxScale(cfg: ImgAutoParallaxConfig): number {
  if (cfg.zoom === 'none') return 1;
  const effectiveStrength = Math.abs(cfg.strength * cfg.multiplier);
  if (cfg.zoom === 'fixed') {
    return Math.round((1 + Math.max(0.08, effectiveStrength * 1.45)) * 1000) / 1000;
  }
  // 'auto': minimal overscan needed to prevent edge gaps
  return Math.round((1 + effectiveStrength * 1.35 + 0.02) * 1000) / 1000;
}

/**
 * Builds HTML attributes for the <img-auto-parallax> drop-in element
 * (compatible with made-in-common/img-auto-parallax semantics).
 */
export function buildImgAutoParallaxAttrs(raw?: Partial<ImgAutoParallaxConfig> | null): string {
  const cfg = normalizeImgAutoParallaxConfig(raw);
  return [
    `data-vsl-auto-parallax="true"`,
    `strength="${cfg.strength}"`,
    `smoothing="${cfg.smoothing}"`,
    `trigger="${escapeHtml(cfg.trigger)}"`,
    `zoom="${escapeHtml(cfg.zoom)}"`,
    `idle="${escapeHtml(cfg.idle)}"`,
    `focus-depth="${cfg.focusDepth}"`,
    `focus-blur="${cfg.focusBlur}"`,
    `multiplier="${cfg.multiplier}"`,
  ].join(' ');
}

/**
 * Wraps an <img> tag in an <img-auto-parallax> container with full attribute bindings.
 */
export function wrapImgWithAutoParallax(
  imgHtml: string,
  raw?: Partial<ImgAutoParallaxConfig> | null,
  extraClass = ''
): string {
  const cfg = normalizeImgAutoParallaxConfig(raw);
  if (!cfg.enabled) return imgHtml;
  const cls = ['vsl-img-auto-parallax', extraClass].filter(Boolean).join(' ');
  const attrs = buildImgAutoParallaxAttrs(cfg);
  return `<img-auto-parallax class="${escapeHtml(cls)}" ${attrs}>${imgHtml}</img-auto-parallax>`;
}

export function buildImgAutoParallaxStaticCss(): string {
  return `
/* img-auto-parallax (made-in-common/img-auto-parallax compatible, zero-CDN CSP-safe engine) */
img-auto-parallax, .vsl-img-auto-parallax {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  isolation: isolate;
  transform-style: preserve-3d;
  perspective: 900px;
}
img-auto-parallax > img, .vsl-img-auto-parallax > img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  will-change: transform;
  transform-origin: center center;
}
img-auto-parallax > canvas.vsl-iap-gl {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
  z-index: 1;
}
img-auto-parallax.is-gl-active > img {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  img-auto-parallax > img {
    transform: none !important;
  }
}
`;
}

/**
 * Self-contained CSP-safe <img-auto-parallax> custom element runtime for exported static HTML5.
 * Implements made-in-common/img-auto-parallax attributes:
 *   strength, smoothing, trigger (auto|hover|scroll|gyro), zoom (auto|fixed|none),
 *   idle (none|sway), focus-depth, focus-blur, multiplier
 * Uses a GPU WebGL2 luminance-depth displacement shader when hardware WebGL2 & same-origin
 * image data are available, and seamlessly falls back to damped CSS 3D depth parallax.
 */
export function buildImgAutoParallaxStaticJs(): string {
  return `
  // img-auto-parallax Runtime (made-in-common/img-auto-parallax compatible)
  (function initImgAutoParallax() {
    var nodes = document.querySelectorAll('img-auto-parallax[data-vsl-auto-parallax="true"]');
    if (!nodes.length) return;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    function detectSoftwareWebGL() {
      try {
        var c = document.createElement('canvas');
        var gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return true;
        var dbg = gl.getExtension('WEBGL_debug_renderer_info');
        var r = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
        var lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
        return /swiftshader|llvmpipe|software|mesa offscreen|angle.*basic/i.test(r);
      } catch (_e) {
        return true;
      }
    }
    var useWebGLDisplacement = !detectSoftwareWebGL();

    function setupWebGLDepthParallax(host, img, cfg) {
      if (!useWebGLDisplacement) return null;
      var canvas = document.createElement('canvas');
      canvas.className = 'vsl-iap-gl';
      canvas.setAttribute('aria-hidden', 'true');
      var gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: false });
      if (!gl) return null;

      var vs = '#version 300 es\\n'
        + 'in vec2 aPos; out vec2 vUv;\\n'
        + 'void main(){ vUv = aPos * 0.5 + 0.5; vUv.y = 1.0 - vUv.y; gl_Position = vec4(aPos, 0.0, 1.0); }';
      var fs = '#version 300 es\\n'
        + 'precision highp float;\\n'
        + 'uniform sampler2D uTex;\\n'
        + 'uniform vec2 uOffset;\\n'
        + 'uniform float uScale;\\n'
        + 'uniform float uFocusDepth;\\n'
        + 'uniform float uFocusBlur;\\n'
        + 'in vec2 vUv; out vec4 fragColor;\\n'
        + 'float estDepth(vec2 uv){ vec3 c = texture(uTex, clamp(uv, 0.002, 0.998)).rgb; float lum = dot(c, vec3(0.299, 0.587, 0.114)); float radial = 1.0 - smoothstep(0.0, 0.88, length(uv - 0.5)); float vert = smoothstep(0.0, 1.0, uv.y); return clamp(lum * 0.42 + radial * 0.38 + vert * 0.20, 0.0, 1.0); }\\n'
        + 'void main(){\\n'
        + '  vec2 baseUv = (vUv - 0.5) / max(1.0, uScale) + 0.5;\\n'
        + '  float d = estDepth(baseUv);\\n'
        + '  vec2 shifted = clamp(baseUv + uOffset * (d - uFocusDepth), 0.002, 0.998);\\n'
        + '  vec4 col = texture(uTex, shifted);\\n'
        + '  if (uFocusBlur > 0.01) {\\n'
        + '    float b = abs(d - uFocusDepth) * uFocusBlur * 0.0065;\\n'
        + '    vec4 acc = col * 0.4;\\n'
        + '    acc += texture(uTex, clamp(shifted + vec2(b, 0.0), 0.002, 0.998)) * 0.15;\\n'
        + '    acc += texture(uTex, clamp(shifted - vec2(b, 0.0), 0.002, 0.998)) * 0.15;\\n'
        + '    acc += texture(uTex, clamp(shifted + vec2(0.0, b), 0.002, 0.998)) * 0.15;\\n'
        + '    acc += texture(uTex, clamp(shifted - vec2(0.0, b), 0.002, 0.998)) * 0.15;\\n'
        + '    col = acc;\\n'
        + '  }\\n'
        + '  fragColor = col;\\n'
        + '}';

      function compile(type, src) {
        var s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
        return s;
      }
      var vsh = compile(gl.VERTEX_SHADER, vs);
      var fsh = compile(gl.FRAGMENT_SHADER, fs);
      if (!vsh || !fsh) return null;
      var prog = gl.createProgram();
      gl.attachShader(prog, vsh);
      gl.attachShader(prog, fsh);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var locPos = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(locPos);
      gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      var ready = false;
      function uploadTexture() {
        try {
          if (!img.naturalWidth || !img.naturalHeight) return;
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          ready = true;
          host.classList.add('is-gl-active');
        } catch (_e) {
          // Cross-origin tainted image: gracefully keep CSS 3D parallax active
          ready = false;
          host.classList.remove('is-gl-active');
          if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
        }
      }

      if (img.complete && img.naturalWidth) {
        uploadTexture();
      } else {
        img.addEventListener('load', uploadTexture, { once: true });
      }
      host.appendChild(canvas);

      var uOffset = gl.getUniformLocation(prog, 'uOffset');
      var uScale = gl.getUniformLocation(prog, 'uScale');
      var uFocusDepth = gl.getUniformLocation(prog, 'uFocusDepth');
      var uFocusBlur = gl.getUniformLocation(prog, 'uFocusBlur');

      return {
        isReady: function() { return ready; },
        draw: function(ox, oy, scale) {
          if (!ready) return;
          var rect = host.getBoundingClientRect();
          var dpr = Math.min(window.devicePixelRatio || 1, 2);
          var w = Math.max(2, Math.round(rect.width * dpr));
          var h = Math.max(2, Math.round(rect.height * dpr));
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          gl.viewport(0, 0, w, h);
          gl.useProgram(prog);
          gl.uniform2f(uOffset, ox, oy);
          gl.uniform1f(uScale, scale);
          gl.uniform1f(uFocusDepth, cfg.focusDepth);
          gl.uniform1f(uFocusBlur, cfg.focusBlur);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        },
      };
    }

    nodes.forEach(function(host) {
      var img = host.querySelector('img');
      if (!img) return;
      var strength = Math.max(0.01, Math.min(0.3, parseFloat(host.getAttribute('strength') || '0.08') || 0.08));
      var smoothing = Math.max(0, Math.min(500, parseFloat(host.getAttribute('smoothing') || '140') || 140));
      var trigger = host.getAttribute('trigger') || 'auto';
      var zoom = host.getAttribute('zoom') || 'auto';
      var idle = host.getAttribute('idle') || 'none';
      var focusDepth = Math.max(0, Math.min(1, parseFloat(host.getAttribute('focus-depth') || '0.5') || 0.5));
      var focusBlur = Math.max(0, Math.min(1, parseFloat(host.getAttribute('focus-blur') || '0') || 0));
      var multiplier = Math.max(-2, Math.min(2, parseFloat(host.getAttribute('multiplier') || '1') || 1));

      var eff = Math.abs(strength * multiplier);
      var scale = zoom === 'none' ? 1 : zoom === 'fixed' ? (1 + Math.max(0.08, eff * 1.45)) : (1 + eff * 1.35 + 0.02);
      var cfg = { focusDepth: focusDepth, focusBlur: focusBlur };
      var glEngine = setupWebGLDepthParallax(host, img, cfg);

      var tx = 0, ty = 0, cx = 0, cy = 0;
      var hovering = false;
      var rafId = 0;
      var lastTs = performance.now();

      function applyFrame(x, y) {
        var shiftX = x * strength * multiplier;
        var shiftY = y * strength * multiplier;
        host.setAttribute('data-iap-x', shiftX.toFixed(4));
        host.setAttribute('data-iap-y', shiftY.toFixed(4));
        if (glEngine && glEngine.isReady()) {
          glEngine.draw(shiftX, shiftY, scale);
        } else {
          var pctX = (shiftX * 100).toFixed(3);
          var pctY = (shiftY * 100).toFixed(3);
          var rx = (-y * eff * 18).toFixed(2);
          var ry = (x * eff * 18).toFixed(2);
          img.style.transform = 'scale(' + scale.toFixed(3) + ') translate3d(' + pctX + '%,' + pctY + '%,0) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
        }
      }

      function computeScrollTarget() {
        var rect = host.getBoundingClientRect();
        var vh = window.innerHeight || 800;
        var center = rect.top + rect.height * 0.5;
        var norm = ((center / vh) - 0.5) * 2;
        return Math.max(-1, Math.min(1, norm));
      }

      function tick(now) {
        rafId = 0;
        var dt = Math.min(64, Math.max(4, now - lastTs));
        lastTs = now;

        if (!hovering) {
          if (trigger === 'scroll' || trigger === 'auto') {
            ty = computeScrollTarget() * 0.72;
            tx = 0;
          }
          if (idle === 'sway') {
            tx += Math.sin(now * 0.0011) * 0.35;
            ty += Math.cos(now * 0.00085) * 0.25;
          }
        }

        var alpha = smoothing <= 4 ? 1 : 1 - Math.exp(-dt / smoothing);
        cx += (tx - cx) * alpha;
        cy += (ty - cy) * alpha;
        applyFrame(cx, cy);

        var needsMore = idle === 'sway' || hovering || Math.abs(tx - cx) > 0.0015 || Math.abs(ty - cy) > 0.0015;
        if (needsMore) {
          rafId = requestAnimationFrame(tick);
        }
      }

      function wake() {
        if (!rafId) {
          lastTs = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      }

      if (trigger === 'hover' || trigger === 'auto' || trigger === 'gyro') {
        host.addEventListener('pointerenter', function() { hovering = true; wake(); });
        host.addEventListener('pointermove', function(e) {
          var rect = host.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          hovering = true;
          tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          wake();
        });
        host.addEventListener('pointerleave', function() {
          hovering = false;
          tx = 0;
          ty = trigger === 'auto' ? computeScrollTarget() * 0.72 : 0;
          wake();
        });
      }

      if (trigger === 'scroll' || trigger === 'auto') {
        window.addEventListener('scroll', wake, { passive: true });
        window.addEventListener('resize', wake, { passive: true });
      }

      if (trigger === 'gyro' && typeof window.DeviceOrientationEvent !== 'undefined') {
        window.addEventListener('deviceorientation', function(ev) {
          if (typeof ev.gamma === 'number' && typeof ev.beta === 'number') {
            tx = Math.max(-1, Math.min(1, ev.gamma / 30));
            ty = Math.max(-1, Math.min(1, (ev.beta - 45) / 30));
            wake();
          }
        }, { passive: true });
      }

      // Initial resting frame
      if (trigger === 'scroll' || trigger === 'auto') {
        ty = computeScrollTarget() * 0.72;
        cy = ty;
      }
      applyFrame(cx, cy);
      if (idle === 'sway') wake();
    });
  })();
`;
}
