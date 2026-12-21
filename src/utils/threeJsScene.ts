import type {
  CmsStateBundle,
  ContentBlock,
  ThreeJsBgMode,
  ThreeJsLightingPreset,
  ThreeJsSceneConfig,
  ThreeJsScenePreset,
  ThreeJsSceneSourceMode,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor } from './security';

export const THREEJS_CUSTOM_CODE_MAX_CHARS = 64_000;

export const DEFAULT_CUSTOM_THREEJS_CODE = `// Custom Three.js Scene
// Available in scope: THREE, scene, camera, renderer, container, config, controls
// Optional: return a function (dt, elapsed) => { ... } or { update(dt, elapsed), dispose() }

const group = new THREE.Group();

const knotGeo = new THREE.TorusKnotGeometry(1.15, 0.34, 160, 28);
const knotMat = new THREE.MeshStandardMaterial({
  color: config.primaryColor || '#38bdf8',
  metalness: config.metalness ?? 0.6,
  roughness: config.roughness ?? 0.22,
  wireframe: Boolean(config.wireframe),
});
const knot = new THREE.Mesh(knotGeo, knotMat);
group.add(knot);

const ringGeo = new THREE.TorusGeometry(2.1, 0.035, 16, 80);
const ringMat = new THREE.MeshStandardMaterial({
  color: config.accentColor || '#f59e0b',
  emissive: new THREE.Color(config.accentColor || '#f59e0b'),
  emissiveIntensity: 0.35,
  metalness: 0.75,
  roughness: 0.2,
});
const ring = new THREE.Mesh(ringGeo, ringMat);
ring.rotation.x = Math.PI * 0.35;
group.add(ring);

scene.add(group);

return {
  update(dt, elapsed) {
    knot.rotation.y += dt * 0.65;
    knot.rotation.x = Math.sin(elapsed * 0.7) * 0.35;
    ring.rotation.z -= dt * 0.45;
  },
  dispose() {
    knotGeo.dispose();
    knotMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
  },
};
`;

export const THREEJS_SCENE_PRESETS: Array<{
  id: ThreeJsScenePreset;
  label: string;
  description: string;
}> = [
  {
    id: 'architectural-pavilion',
    label: 'Glass & Steel Pavilion',
    description: 'Stepped plinth, fluted columns, cantilevered roof, illuminated atrium core, and sculptural spire',
  },
  {
    id: 'orbital-orrery',
    label: 'Celestial Orrery',
    description: 'Stepped brass base, glowing solar core, tilted gimbal rings, and multi-part orbiting worlds',
  },
  {
    id: 'kinetic-sculpture',
    label: 'Kinetic Gyro Sculpture',
    description: 'Basalt pedestal, arched yoke cradle, nested counter-rotating gimbals, and faceted core',
  },
  {
    id: 'crystalline-monolith',
    label: 'Crystalline Monolith',
    description: 'Obsidian dais, luminous obelisk seam, angled crystal cluster, and floating halo satellites',
  },
  {
    id: 'topographic-waves',
    label: 'Topographic Wave Field',
    description: 'Framed contour table with animated vertex-wave terrain, elevation rings, and survey beacons',
  },
];

export const THREEJS_LIGHTING_PRESETS: Array<{
  id: ThreeJsLightingPreset;
  label: string;
}> = [
  { id: 'studio', label: 'Architectural Studio' },
  { id: 'sunset', label: 'Warm Sunset' },
  { id: 'noir', label: 'Noir Rim Light' },
  { id: 'arctic', label: 'Arctic Daylight' },
];

const VALID_PRESETS = new Set<ThreeJsScenePreset>(THREEJS_SCENE_PRESETS.map((p) => p.id));
const VALID_LIGHTING = new Set<ThreeJsLightingPreset>(['studio', 'sunset', 'noir', 'arctic']);
const VALID_BG_MODES = new Set<ThreeJsBgMode>(['solid', 'gradient', 'transparent']);

function clampNum(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function createDefaultThreeJsSceneConfig(
  preset: ThreeJsScenePreset = 'orbital-orrery'
): ThreeJsSceneConfig {
  return {
    preset,
    sourceMode: 'preset',
    customCode: '',
    customCodeFilename: '',
    fullWidth: false,
    heightPx: 480,
    bgMode: 'gradient',
    bgColor: '#0b1220',
    bgSecondaryColor: '#172554',
    primaryColor: '#38bdf8',
    accentColor: '#f59e0b',
    metalness: 0.58,
    roughness: 0.26,
    wireframe: false,
    autoRotate: true,
    rotateSpeed: 0.65,
    enableOrbit: true,
    enableZoom: true,
    cameraFov: 44,
    lightingPreset: 'studio',
    fogDensity: 0.024,
    showHudBadge: true,
    title: 'Interactive 3D Scene',
    subtitle: 'Drag to orbit · Scroll to zoom',
  };
}

export function normalizeThreeJsSceneConfig(
  raw?: Partial<ThreeJsSceneConfig> | null
): ThreeJsSceneConfig {
  const src: Partial<ThreeJsSceneConfig> = raw || {};
  const def = createDefaultThreeJsSceneConfig();
  const preset = VALID_PRESETS.has(src.preset as ThreeJsScenePreset)
    ? (src.preset as ThreeJsScenePreset)
    : def.preset;
  const sourceMode: ThreeJsSceneSourceMode = src.sourceMode === 'custom' ? 'custom' : 'preset';
  const lightingPreset = VALID_LIGHTING.has(src.lightingPreset as ThreeJsLightingPreset)
    ? (src.lightingPreset as ThreeJsLightingPreset)
    : def.lightingPreset;
  const bgMode = VALID_BG_MODES.has(src.bgMode as ThreeJsBgMode)
    ? (src.bgMode as ThreeJsBgMode)
    : def.bgMode;
  const customCode =
    typeof src.customCode === 'string'
      ? src.customCode.replace(/\0/g, '').slice(0, THREEJS_CUSTOM_CODE_MAX_CHARS)
      : '';
  const customCodeFilename =
    typeof src.customCodeFilename === 'string'
      ? src.customCodeFilename.replace(/[^a-zA-Z0-9._\-\s]/g, '').trim().slice(0, 120)
      : '';

  return {
    preset,
    sourceMode,
    customCode,
    customCodeFilename,
    fullWidth: Boolean(src.fullWidth),
    heightPx: Math.round(clampNum(src.heightPx, 280, 860, def.heightPx)),
    bgMode,
    bgColor: sanitizeCssColor(src.bgColor, def.bgColor),
    bgSecondaryColor: sanitizeCssColor(src.bgSecondaryColor, def.bgSecondaryColor),
    primaryColor: sanitizeCssColor(src.primaryColor, def.primaryColor),
    accentColor: sanitizeCssColor(src.accentColor, def.accentColor),
    metalness: Math.round(clampNum(src.metalness, 0, 1, def.metalness) * 100) / 100,
    roughness: Math.round(clampNum(src.roughness, 0.05, 1, def.roughness) * 100) / 100,
    wireframe: Boolean(src.wireframe),
    autoRotate: src.autoRotate !== false,
    rotateSpeed: Math.round(clampNum(src.rotateSpeed, 0, 3, def.rotateSpeed) * 100) / 100,
    enableOrbit: src.enableOrbit !== false,
    enableZoom: src.enableZoom !== false,
    cameraFov: Math.round(clampNum(src.cameraFov, 28, 75, def.cameraFov)),
    lightingPreset,
    fogDensity: Math.round(clampNum(src.fogDensity, 0, 0.12, def.fogDensity) * 1000) / 1000,
    showHudBadge: src.showHudBadge !== false,
    title: String(src.title ?? def.title).slice(0, 90),
    subtitle: String(src.subtitle ?? def.subtitle).slice(0, 140),
  };
}

/**
 * Normalizes imported Three.js code so users can paste standard ES module snippets
 * (`import * as THREE from 'three'; ...` or `export default function(...)`) cleanly.
 */
export function prepareCustomThreeJsCodeForRunner(rawCode: string): string {
  let code = String(rawCode || '')
    .replace(/^\uFEFF/, '')
    .replace(/\0/g, '')
    .trim();
  if (!code) return '';

  // Strip top-level ES module imports of `three` (THREE is already injected into scope)
  code = code.replace(
    /^\s*import\s+\*\s+as\s+THREE\s+from\s+['"][^'"]*three[^'"]*['"]\s*;?\s*$/gim,
    ''
  );
  code = code.replace(
    /^\s*import\s+\{([^}]+)\}\s+from\s+['"][^'"]*three[^'"]*['"]\s*;?\s*$/gim,
    (_m, specifiers: string) => {
      const cleaned = specifiers
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => {
          const asMatch = s.match(/^([a-zA-Z_$][\w$]*)\s+as\s+([a-zA-Z_$][\w$]*)$/);
          return asMatch ? `${asMatch[1]}: ${asMatch[2]}` : s;
        })
        .join(', ');
      return cleaned ? `const { ${cleaned} } = THREE;` : '';
    }
  );
  // Strip any remaining bare ES import statements that would fail inside a function body
  code = code.replace(/^\s*import\s+[^;\n]+;?\s*$/gm, '');
  // Convert `export default function ...` into `return (function ...)(...)` compatible return
  if (/^\s*export\s+default\s+/m.test(code)) {
    code = code.replace(/^\s*export\s+default\s+/m, 'const __vslDefaultExport = ');
    code +=
      '\nif (typeof __vslDefaultExport === "function") { return __vslDefaultExport.length >= 2 ? __vslDefaultExport(THREE, scene, camera, renderer, container, config, controls) : __vslDefaultExport({ THREE, scene, camera, renderer, container, config, controls }); } else if (__vslDefaultExport) { return __vslDefaultExport; }';
  } else {
    code = code.replace(/^\s*export\s+(?=(?:const|let|var|function|class)\b)/gm, '');
  }

  return code.trim();
}

export function hashThreeJsCustomCode(code: string): string {
  const normalized = prepareCustomThreeJsCodeForRunner(code);
  let h = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `custom_${(h >>> 0).toString(36)}`;
}

export interface CompiledCustomThreeScene {
  key: string;
  code: string;
}

export function extractCustomThreeJsScenesFromBlocks(
  blocks: ContentBlock[] | undefined,
  acc: Map<string, string>
): void {
  if (!Array.isArray(blocks)) return;
  for (const b of blocks) {
    if (!b || !b.type) continue;
    if (b.type === 'threejs_scene' && b.data?.threeJsScene) {
      const cfg = normalizeThreeJsSceneConfig(b.data.threeJsScene);
      if (cfg.sourceMode === 'custom' && cfg.customCode && cfg.customCode.trim()) {
        const prepared = prepareCustomThreeJsCodeForRunner(cfg.customCode);
        if (prepared) {
          acc.set(hashThreeJsCustomCode(cfg.customCode), prepared);
        }
      }
    }
    if (b.type === 'layout_grid' && b.data?.layoutGrid?.columns) {
      for (const col of b.data.layoutGrid.columns) {
        extractCustomThreeJsScenesFromBlocks(col.blocks, acc);
      }
    }
    if (b.type === 'resizable_box' && b.data?.resizableBox?.blocks) {
      extractCustomThreeJsScenesFromBlocks(b.data.resizableBox.blocks, acc);
    }
    if (b.type === 'tabs' && b.data?.tabsBlock?.tabs) {
      for (const tab of b.data.tabsBlock.tabs) {
        extractCustomThreeJsScenesFromBlocks(tab.blocks, acc);
      }
    }
    if (b.type === 'fullscreen_media' && b.data?.fullscreenMedia?.blocks) {
      extractCustomThreeJsScenesFromBlocks(b.data.fullscreenMedia.blocks, acc);
    }
  }
}

export function extractCustomThreeJsScenesFromState(
  state: CmsStateBundle
): CompiledCustomThreeScene[] {
  const acc = new Map<string, string>();
  const publishedPosts = (state.posts || []).filter((p) => p.status === 'published' && !p.hidden);
  const publishedPages = (state.pages || []).filter((p) => p.status === 'published' && !p.hidden);
  for (const entry of [...publishedPosts, ...publishedPages]) {
    if (entry.editorMode === 'blocks') {
      extractCustomThreeJsScenesFromBlocks(entry.blocks, acc);
    }
  }
  return Array.from(acc.entries()).map(([key, code]) => ({ key, code }));
}

export function resolveThreeJsContainerBackground(cfg: ThreeJsSceneConfig): string {
  if (cfg.bgMode === 'transparent') return 'transparent';
  if (cfg.bgMode === 'solid') return cfg.bgColor;
  return `radial-gradient(circle at 30% 22%, ${cfg.bgSecondaryColor}, ${cfg.bgColor} 78%)`;
}

function safeInlineJson(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/<\/script/gi, '<\\/script');
}

export function renderThreeJsSceneStaticHtml(
  raw?: Partial<ThreeJsSceneConfig> | null,
  _scrollAttr = ''
): string {
  const cfg = normalizeThreeJsSceneConfig(raw);
  const bgCss = resolveThreeJsContainerBackground(cfg);
  const fullCls = cfg.fullWidth ? ' is-full-width' : '';
  const hasCustom = cfg.sourceMode === 'custom' && Boolean(cfg.customCode && cfg.customCode.trim());
  const customSceneKey = hasCustom ? hashThreeJsCustomCode(cfg.customCode || '') : undefined;

  // Omit raw custom JS string from HTML JSON payload — compiled directly into assets/three-scenes.js (strict CSP)
  const runtimeCfg = {
    preset: cfg.preset,
    sourceMode: hasCustom ? 'custom' : 'preset',
    customSceneKey,
    fullWidth: cfg.fullWidth,
    heightPx: cfg.heightPx,
    bgMode: cfg.bgMode,
    bgColor: cfg.bgColor,
    bgSecondaryColor: cfg.bgSecondaryColor,
    primaryColor: cfg.primaryColor,
    accentColor: cfg.accentColor,
    metalness: cfg.metalness,
    roughness: cfg.roughness,
    wireframe: cfg.wireframe,
    autoRotate: cfg.autoRotate,
    rotateSpeed: cfg.rotateSpeed,
    enableOrbit: cfg.enableOrbit,
    enableZoom: cfg.enableZoom,
    cameraFov: cfg.cameraFov,
    lightingPreset: cfg.lightingPreset,
    fogDensity: cfg.fogDensity,
    showHudBadge: cfg.showHudBadge,
    title: cfg.title,
    subtitle: cfg.subtitle,
  };

  const hudHtml =
    cfg.showHudBadge && (cfg.title || cfg.subtitle)
      ? `<div class="vsl-three-hud">${cfg.title ? `<strong class="vsl-three-title">${escapeHtml(cfg.title)}</strong>` : ''}${cfg.subtitle ? `<span class="vsl-three-sub">${escapeHtml(cfg.subtitle)}</span>` : ''}</div>`
      : '';
  const resetBtn = cfg.enableOrbit
    ? `<button type="button" class="vsl-three-reset" data-three-reset="true" aria-label="Reset 3D camera view">Reset View</button>`
    : '';

  return `<figure class="vsl-three-block${fullCls}" data-vsl-three-scene="true" style="--vsl-three-h:${cfg.heightPx}px;--vsl-three-bg:${escapeHtml(bgCss)}"><div class="vsl-three-stage" data-three-mount="true"></div>${hudHtml}${resetBtn}<script type="application/json" class="vsl-three-config">${safeInlineJson(runtimeCfg)}</script></figure>`;
}

export function buildThreeJsSceneStaticCss(): string {
  return `
/* Three.js Embedded Interactive 3D Scene Block */
html, body {
  overflow-x: clip;
}
.vsl-three-block {
  position: relative;
  display: block;
  width: 100%;
  margin: 1.75rem 0;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(148, 163, 184, 0.24);
  background: var(--vsl-three-bg, #0b1220);
  height: var(--vsl-three-h, 480px);
  min-height: 260px;
  box-shadow: 0 22px 48px -26px rgba(2, 6, 23, 0.55);
  isolation: isolate;
}
.vsl-three-block.is-full-width {
  width: 100vw;
  max-width: 100vw;
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
  border-radius: 0;
  border-left: none;
  border-right: none;
}
.vsl-three-stage {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: pan-y;
}
.vsl-three-stage:active {
  cursor: grabbing;
}
.vsl-three-stage canvas {
  display: block;
  width: 100% !important;
  height: 100% !important;
}
.vsl-three-error {
  position: absolute;
  inset: 16px;
  z-index: 6;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 18px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(248, 113, 113, 0.45);
  color: #fecaca;
  text-align: center;
  font-size: 0.84rem;
}
.vsl-three-error code {
  font-size: 0.76rem;
  color: #fde68a;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.vsl-three-hud {
  position: absolute;
  left: 16px;
  bottom: 16px;
  z-index: 4;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 9px 14px;
  border-radius: 10px;
  background: rgba(9, 13, 24, 0.8);
  border: 1px solid rgba(148, 163, 184, 0.26);
  color: #f8fafc;
  pointer-events: none;
  max-width: calc(100% - 130px);
}
.vsl-three-title {
  font-size: 0.86rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}
.vsl-three-sub {
  font-size: 0.72rem;
  color: #cbd5e1;
}
.vsl-three-reset {
  position: absolute;
  right: 16px;
  bottom: 16px;
  z-index: 5;
  padding: 6px 11px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.34);
  background: rgba(9, 13, 24, 0.84);
  color: #f8fafc;
  font-size: 0.74rem;
  font-weight: 600;
  cursor: pointer;
}
.vsl-three-reset:hover {
  border-color: #38bdf8;
  color: #38bdf8;
}
@media (max-width: 640px) {
  .vsl-three-block {
    height: min(var(--vsl-three-h, 480px), 380px);
  }
}
`;
}

function buildCompiledCustomRegistryJs(customScenes: CompiledCustomThreeScene[]): string {
  if (!customScenes.length) return 'var CUSTOM_SCENES = {};';
  const entries: string[] = [];
  for (const item of customScenes) {
    const safeKey = JSON.stringify(item.key);
    const prepared = prepareCustomThreeJsCodeForRunner(item.code);
    // Validate JS syntax at build time so a typo in one custom scene never breaks assets/three-scenes.js
    let syntaxError: string | null = null;
    try {
      // Syntax parse only (never invokes the function during static export)
      // eslint-disable-next-line no-new-func
      new Function('THREE', 'scene', 'camera', 'renderer', 'container', 'config', 'controls', prepared);
    } catch (err) {
      syntaxError = err instanceof Error ? err.message : 'Invalid custom Three.js syntax';
    }
    if (syntaxError) {
      entries.push(
        `  ${safeKey}: function() { throw new Error(${JSON.stringify(`Custom Three.js syntax error: ${syntaxError}`)}); }`
      );
    } else {
      entries.push(
        `  ${safeKey}: function(THREE, scene, camera, renderer, container, config, controls) {\n${prepared}\n  }`
      );
    }
  }
  return `var CUSTOM_SCENES = {\n${entries.join(',\n')}\n};`;
}

/**
 * Generates the self-contained ES module (`assets/three-scenes.js`) loaded ONLY when
 * a published page contains at least one Three.js Scene block.
 * Imports `./three.module.js` bundled locally in `assets/` — zero external CDN calls,
 * zero eval/new Function at runtime (100% strict CSP compliant even with custom user code!).
 */
export function buildThreeJsStaticModuleJs(
  customScenes: CompiledCustomThreeScene[] = []
): string {
  const customRegistryJs = buildCompiledCustomRegistryJs(customScenes);
  return `import * as THREE from './three.module.js';

${customRegistryJs}

function isSoftwareWebGL(renderer) {
  try {
    var gl = renderer.getContext();
    var dbg = gl.getExtension('WEBGL_debug_renderer_info');
    var name = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen|angle.*basic/i.test(name);
  } catch (_e) {
    return false;
  }
}

function buildStudioEnvMap(renderer) {
  try {
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0f172a);
    var panelGeo = new THREE.PlaneGeometry(10, 6);
    var p1 = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xfff5e4, side: THREE.DoubleSide }));
    p1.position.set(6, 5, 6);
    p1.lookAt(0, 0, 0);
    var p2 = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0x93c5fd, side: THREE.DoubleSide }));
    p2.position.set(-7, 4, -4);
    p2.lookAt(0, 0, 0);
    var p3 = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xfde68a, side: THREE.DoubleSide }));
    p3.position.set(0, 8, -2);
    p3.lookAt(0, 0, 0);
    envScene.add(p1, p2, p3);
    var rt = pmrem.fromScene(envScene, 0.04);
    panelGeo.dispose();
    p1.material.dispose();
    p2.material.dispose();
    p3.material.dispose();
    pmrem.dispose();
    return rt;
  } catch (_e) {
    return null;
  }
}

function buildCompositeSceneModel(preset, cfg) {
  var root = new THREE.Group();
  var primary = new THREE.Color(cfg.primaryColor || '#38bdf8');
  var accent = new THREE.Color(cfg.accentColor || '#f59e0b');
  var matPrimary = new THREE.MeshStandardMaterial({
    color: primary,
    metalness: cfg.metalness,
    roughness: cfg.roughness,
    wireframe: Boolean(cfg.wireframe),
  });
  var matAccent = new THREE.MeshStandardMaterial({
    color: accent,
    metalness: Math.min(1, cfg.metalness + 0.15),
    roughness: Math.max(0.08, cfg.roughness - 0.08),
    emissive: accent,
    emissiveIntensity: 0.28,
    wireframe: Boolean(cfg.wireframe),
  });
  var matStone = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.25,
    roughness: 0.72,
    wireframe: Boolean(cfg.wireframe),
  });
  var matGlass = new THREE.MeshPhysicalMaterial({
    color: primary,
    metalness: 0.12,
    roughness: 0.09,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.84,
    wireframe: Boolean(cfg.wireframe),
  });

  var groundDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 48),
    new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.32 })
  );
  groundDisc.rotation.x = -Math.PI / 2;
  groundDisc.position.y = -1.48;
  root.add(groundDisc);

  var horizonRing = new THREE.Mesh(
    new THREE.RingGeometry(2.65, 2.74, 64),
    new THREE.MeshBasicMaterial({ color: primary, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
  );
  horizonRing.rotation.x = -Math.PI / 2;
  horizonRing.position.y = -1.46;
  root.add(horizonRing);

  var animParts = { kind: preset, items: [], waveGeo: null, waveBase: null };

  if (preset === 'architectural-pavilion') {
    var plinth1 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 3.6), matStone);
    plinth1.position.y = -1.32;
    var plinth2 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 3.0), matStone);
    plinth2.position.y = -1.11;
    root.add(plinth1, plinth2);

    var colOffsets = [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]];
    for (var i = 0; i < colOffsets.length; i++) {
      var col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.15, 16), matPrimary);
      col.position.set(colOffsets[i][0], 0.05, colOffsets[i][1]);
      var cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.32), matAccent);
      cap.position.set(colOffsets[i][0], 1.12, colOffsets[i][1]);
      root.add(col, cap);
    }
    var roof = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.16, 3.45), matStone);
    roof.position.y = 1.24;
    var skylight = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 1.7), matGlass);
    skylight.position.y = 1.38;
    var atrium = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 1), matGlass);
    atrium.position.y = -0.05;
    var spire = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.4, 6), matAccent);
    spire.position.y = -0.08;
    var halo = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 16, 64), matAccent);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.25;
    root.add(roof, skylight, atrium, spire, halo);
    animParts.items = [atrium, spire, halo];
  } else if (preset === 'kinetic-sculpture') {
    var base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.32, 0.36, 32), matStone);
    base.position.y = -1.26;
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.72, 16), matStone);
    stem.position.y = -0.78;
    var cradle = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.075, 16, 64, Math.PI), matStone);
    cradle.rotation.z = Math.PI;
    cradle.position.y = 0.15;
    root.add(base, stem, cradle);

    var gimbal1 = new THREE.Group();
    gimbal1.position.y = 0.18;
    gimbal1.add(new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.06, 20, 64), matPrimary));
    var gimbal2 = new THREE.Group();
    gimbal2.add(new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 20, 64), matAccent));
    var gimbal3 = new THREE.Group();
    gimbal3.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 16, 48), matPrimary));
    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), matGlass);
    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.035, 14, 48), matAccent);
    gimbal3.add(core, collar);
    gimbal2.add(gimbal3);
    gimbal1.add(gimbal2);
    root.add(gimbal1);
    animParts.items = [gimbal1, gimbal2, gimbal3, core];
  } else if (preset === 'crystalline-monolith') {
    var dais = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.95, 0.28, 8), matStone);
    dais.position.y = -1.32;
    var obelisk = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.35, 0.42), matStone);
    obelisk.position.y = -0.05;
    var seam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.46), matAccent);
    seam.position.y = -0.05;
    root.add(dais, obelisk, seam);

    var shardSpecs = [
      [-0.95, -0.55, 0.35, 0.24, 1.35, 0.24],
      [0.92, -0.58, -0.32, -0.26, 1.25, -0.18],
      [-0.52, -0.7, -0.82, -0.18, 1.05, 0.26],
      [0.64, -0.68, 0.78, 0.22, 1.15, -0.22],
      [0.05, -0.78, -0.95, -0.3, 0.92, 0.08],
    ];
    for (var s = 0; s < shardSpecs.length; s++) {
      var sp = shardSpecs[s];
      var shard = new THREE.Mesh(new THREE.ConeGeometry(0.24, sp[4], 6), matGlass);
      shard.position.set(sp[0], sp[1], sp[2]);
      shard.rotation.set(sp[3], s * 0.7, sp[5]);
      root.add(shard);
    }
    var floatRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.035, 16, 64), matPrimary);
    floatRing.rotation.x = Math.PI * 0.44;
    floatRing.position.y = 0.48;
    var satGroup = new THREE.Group();
    for (var k = 0; k < 3; k++) {
      var sat = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matAccent);
      var ang = (k / 3) * Math.PI * 2;
      sat.position.set(Math.cos(ang) * 1.48, 0.55 + Math.sin(ang) * 0.22, Math.sin(ang) * 1.48);
      satGroup.add(sat);
    }
    root.add(floatRing, satGroup);
    animParts.items = [floatRing, satGroup, seam];
  } else if (preset === 'topographic-waves') {
    var frame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 4.2), matStone);
    frame.position.y = -1.15;
    root.add(frame);
    var waveGeo = new THREE.PlaneGeometry(3.8, 3.8, 36, 36);
    waveGeo.rotateX(-Math.PI / 2);
    var basePos = new Float32Array(waveGeo.attributes.position.array);
    var terrain = new THREE.Mesh(waveGeo, matPrimary);
    terrain.position.y = -0.35;
    root.add(terrain);

    var beacons = new THREE.Group();
    var coords = [[-1.0, -0.8], [0.95, -0.6], [0.1, 0.9]];
    for (var b = 0; b < coords.length; b++) {
      var stemB = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 8), matAccent);
      stemB.position.set(coords[b][0], 0.25, coords[b][1]);
      var tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), matAccent);
      tip.position.set(coords[b][0], 0.88, coords[b][1]);
      beacons.add(stemB, tip);
    }
    root.add(beacons);
    animParts.waveGeo = waveGeo;
    animParts.waveBase = basePos;
    animParts.items = [beacons];
  } else {
    var ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 0.3, 32), matStone);
    ped.position.y = -1.3;
    var pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.05, 16), matStone);
    pillar.position.y = -0.65;
    var sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 32), matAccent);
    sunCore.position.y = 0.2;
    var sunShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), matGlass);
    sunShell.position.y = 0.2;
    root.add(ped, pillar, sunCore, sunShell);

    var orbits = new THREE.Group();
    orbits.position.y = 0.2;
    var ringSpecs = [
      { r: 1.25, tiltX: 0.35, tiltZ: 0.15, planetR: 0.18, ringed: false },
      { r: 1.82, tiltX: -0.28, tiltZ: 0.32, planetR: 0.24, ringed: true },
      { r: 2.32, tiltX: 0.18, tiltZ: -0.24, planetR: 0.16, ringed: false },
    ];
    for (var o = 0; o < ringSpecs.length; o++) {
      var rs = ringSpecs[o];
      var track = new THREE.Group();
      track.rotation.set(rs.tiltX, o * 1.4, rs.tiltZ);
      track.add(new THREE.Mesh(new THREE.TorusGeometry(rs.r, 0.024, 14, 72), matPrimary));
      var planetGrp = new THREE.Group();
      var planet = new THREE.Mesh(new THREE.SphereGeometry(rs.planetR, 24, 24), o === 1 ? matPrimary : matGlass);
      planet.position.x = rs.r;
      planetGrp.add(planet);
      if (rs.ringed) {
        var satRing = new THREE.Mesh(new THREE.TorusGeometry(rs.planetR * 1.65, 0.022, 10, 48), matAccent);
        satRing.position.x = rs.r;
        satRing.rotation.x = Math.PI * 0.42;
        planetGrp.add(satRing);
      }
      track.add(planetGrp);
      orbits.add(track);
      animParts.items.push(planetGrp);
    }
    root.add(orbits);
    animParts.items.push(sunShell);
  }

  return { root: root, animParts: animParts };
}

function applyLighting(scene, preset) {
  var palettes = {
    studio: { sky: 0xe0f2fe, ground: 0x1e293b, key: 0xfff7ed, keyI: 2.2, rim: 0x38bdf8, rimI: 1.3 },
    sunset: { sky: 0xfed7aa, ground: 0x1e1b4b, key: 0xfb923c, keyI: 2.5, rim: 0xa855f7, rimI: 1.4 },
    noir: { sky: 0x94a3b8, ground: 0x020617, key: 0xf8fafc, keyI: 2.0, rim: 0x22d3ee, rimI: 1.8 },
    arctic: { sky: 0xf0f9ff, ground: 0x334155, key: 0xffffff, keyI: 2.4, rim: 0x60a5fa, rimI: 1.2 },
  };
  var pal = palettes[preset] || palettes.studio;
  scene.add(new THREE.HemisphereLight(pal.sky, pal.ground, 0.72));
  var key = new THREE.DirectionalLight(pal.key, pal.keyI);
  key.position.set(4.5, 6.2, 5.2);
  scene.add(key);
  var fill = new THREE.DirectionalLight(pal.rim, pal.rimI);
  fill.position.set(-5.0, 2.5, -4.0);
  scene.add(fill);
}

function showSceneError(mount, message) {
  mount.innerHTML = '';
  var box = document.createElement('div');
  box.className = 'vsl-three-error';
  var title = document.createElement('strong');
  title.textContent = '3D Scene Render Notice';
  var detail = document.createElement('code');
  detail.textContent = String(message || 'WebGL context unavailable');
  box.appendChild(title);
  box.appendChild(detail);
  mount.appendChild(box);
}

function mountScene(block) {
  if (!block || block.getAttribute('data-vsl-three-mounted') === 'true') return;
  var mount = block.querySelector('[data-three-mount="true"]');
  var cfgEl = block.querySelector('script.vsl-three-config');
  if (!mount || !cfgEl) return;
  var cfg;
  try { cfg = JSON.parse(cfgEl.textContent || '{}'); } catch (_e) { return; }

  block.setAttribute('data-vsl-three-mounted', 'true');

  var rect = mount.getBoundingClientRect();
  var width = Math.max(240, Math.round(rect.width || mount.clientWidth || block.clientWidth || 640));
  var height = Math.max(220, Math.round(rect.height || mount.clientHeight || cfg.heightPx || 480));

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    showSceneError(mount, err && err.message ? err.message : 'Unable to initialize WebGLRenderer');
    return;
  }

  var swGl = isSoftwareWebGL(renderer);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, swGl ? 1 : 2));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  mount.innerHTML = '';
  mount.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  if (cfg.bgMode === 'solid') {
    scene.background = new THREE.Color(cfg.bgColor || '#0b1220');
  } else {
    scene.background = null;
    renderer.setClearColor(0x000000, 0);
  }
  if (cfg.bgMode !== 'transparent' && cfg.fogDensity > 0) {
    scene.fog = new THREE.FogExp2(new THREE.Color(cfg.bgColor || '#0b1220'), cfg.fogDensity);
  }
  var envRt = buildStudioEnvMap(renderer);
  if (envRt && envRt.texture) {
    scene.environment = envRt.texture;
  }
  applyLighting(scene, cfg.lightingPreset);

  var camera = new THREE.PerspectiveCamera(cfg.cameraFov || 44, width / height, 0.1, 200);
  var sph = { radius: 6.2, theta: 0.55, phi: 1.18 };
  var targetSph = { radius: 6.2, theta: 0.55, phi: 1.18 };
  var targetVec = new THREE.Vector3(0, -0.05, 0);

  function syncCamera() {
    sph.phi = Math.max(0.28, Math.min(Math.PI - 0.35, sph.phi));
    sph.radius = Math.max(2.2, Math.min(28, sph.radius));
    camera.position.set(
      targetVec.x + sph.radius * Math.sin(sph.phi) * Math.sin(sph.theta),
      targetVec.y + sph.radius * Math.cos(sph.phi),
      targetVec.z + sph.radius * Math.sin(sph.phi) * Math.cos(sph.theta)
    );
    camera.lookAt(targetVec);
  }
  syncCamera();

  var controlsApi = {
    target: targetVec,
    reset: function() {
      targetSph.radius = 6.2;
      targetSph.theta = 0.55;
      targetSph.phi = 1.18;
      targetVec.set(0, -0.05, 0);
      syncCamera();
    },
    update: syncCamera,
  };

  var built = null;
  var customUpdate = null;
  var customMode = cfg.sourceMode === 'custom' && cfg.customSceneKey && typeof CUSTOM_SCENES[cfg.customSceneKey] === 'function';

  if (customMode) {
    try {
      var res = CUSTOM_SCENES[cfg.customSceneKey](THREE, scene, camera, renderer, mount, cfg, controlsApi);
      if (typeof res === 'function') {
        customUpdate = res;
      } else if (res && typeof res.update === 'function') {
        customUpdate = res.update;
      }
    } catch (customErr) {
      showSceneError(mount, customErr && customErr.message ? customErr.message : String(customErr));
      return;
    }
  } else {
    built = buildCompositeSceneModel(cfg.preset, cfg);
    scene.add(built.root);
  }

  var dragging = false;
  var prevX = 0, prevY = 0;
  var alive = true;
  var t = 0;
  var elapsed = 0;
  var lastTime = performance.now();

  if (cfg.enableOrbit) {
    mount.addEventListener('pointerdown', function(e) {
      dragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      if (mount.setPointerCapture) { try { mount.setPointerCapture(e.pointerId); } catch (_e) {} }
    });
    mount.addEventListener('pointermove', function(e) {
      if (!dragging) return;
      var dx = e.clientX - prevX;
      var dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      targetSph.theta -= dx * 0.008;
      targetSph.phi = Math.max(0.28, Math.min(Math.PI - 0.35, targetSph.phi - dy * 0.007));
      if (swGl) requestSwDraw();
    });
    var endDrag = function() { dragging = false; };
    mount.addEventListener('pointerup', endDrag);
    mount.addEventListener('pointercancel', endDrag);
  }
  if (cfg.enableZoom) {
    mount.addEventListener('wheel', function(e) {
      if (!e.ctrlKey && Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      targetSph.radius = Math.max(2.2, Math.min(28, targetSph.radius + e.deltaY * 0.004));
      if (swGl) requestSwDraw();
    }, { passive: false });
  }
  var resetBtn = block.querySelector('[data-three-reset="true"]');
  if (resetBtn) {
    resetBtn.addEventListener('click', function() {
      controlsApi.reset();
      if (swGl) requestSwDraw();
    });
  }

  function stepAnimation(dt) {
    var rotSpd = typeof cfg.rotateSpeed === 'number' ? cfg.rotateSpeed : 0.65;
    elapsed += dt;
    t += dt * rotSpd;
    if (cfg.autoRotate && !dragging) {
      targetSph.theta += dt * 0.28 * rotSpd;
    }
    sph.theta += (targetSph.theta - sph.theta) * Math.min(1, dt * 8);
    sph.phi += (targetSph.phi - sph.phi) * Math.min(1, dt * 8);
    sph.radius += (targetSph.radius - sph.radius) * Math.min(1, dt * 8);
    syncCamera();

    if (customUpdate) {
      try {
        customUpdate(dt, elapsed);
      } catch (_uErr) {}
      return;
    }

    if (!built) return;
    var ap = built.animParts;
    if (ap.kind === 'orbital-orrery') {
      for (var i = 0; i < ap.items.length - 1; i++) {
        ap.items[i].rotation.y = t * (0.95 - i * 0.22);
      }
      if (ap.items.length) ap.items[ap.items.length - 1].rotation.y = -t * 0.4;
    } else if (ap.kind === 'kinetic-sculpture' && ap.items.length >= 4) {
      ap.items[0].rotation.y = t * 0.55;
      ap.items[1].rotation.x = t * 0.82;
      ap.items[2].rotation.z = t * 1.12;
      ap.items[3].rotation.y = -t * 1.3;
    } else if (ap.kind === 'architectural-pavilion' && ap.items.length >= 3) {
      ap.items[0].rotation.y = t * 0.45;
      ap.items[2].position.y = 0.25 + Math.sin(t * 1.4) * 0.14;
    } else if (ap.kind === 'crystalline-monolith' && ap.items.length >= 2) {
      ap.items[0].rotation.z = t * 0.6;
      ap.items[1].rotation.y = -t * 0.55;
    } else if (ap.kind === 'topographic-waves' && ap.waveGeo && ap.waveBase) {
      var pos = ap.waveGeo.attributes.position;
      var arr = pos.array;
      for (var v = 0; v < arr.length; v += 3) {
        var bx = ap.waveBase[v];
        var bz = ap.waveBase[v + 2];
        arr[v + 1] = Math.sin(bx * 1.45 + t * 1.4) * 0.28 + Math.cos(bz * 1.35 - t * 1.1) * 0.24;
      }
      pos.needsUpdate = true;
      ap.waveGeo.computeVertexNormals();
    }
  }

  var frameCount = 0;
  function renderFrame() {
    renderer.render(scene, camera);
    frameCount += 1;
    mount.setAttribute('data-vsl-three-frames', String(frameCount));
  }

  function afterSwDraw(next) {
    if (!alive) return;
    var gl = renderer.getContext();
    if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
      var sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        var polls = 0;
        var poll = function() {
          if (!alive) {
            try { gl.deleteSync(sync); } catch (_ds) {}
            return;
          }
          polls += 1;
          var status = gl.clientWaitSync(sync, gl.SYNC_FLUSH_COMMANDS_BIT, 0);
          if (status === gl.TIMEOUT_EXPIRED && polls < 18) {
            setTimeout(poll, 16);
          } else {
            try { gl.deleteSync(sync); } catch (_ds2) {}
            setTimeout(next, 60);
          }
        };
        setTimeout(poll, 16);
        return;
      }
    }
    setTimeout(next, 65);
  }

  function requestSwDraw() {
    if (!alive) return;
    stepAnimation(0.016);
    renderFrame();
  }

  function animate(now) {
    if (!alive) return;
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    stepAnimation(dt);
    renderFrame();
    requestAnimationFrame(animate);
  }

  function swTick() {
    if (!alive) return;
    var now = performance.now();
    var dt = Math.min(0.12, Math.max(0.016, (now - lastTime) / 1000));
    lastTime = now;
    stepAnimation(dt);
    renderFrame();
    afterSwDraw(swTick);
  }

  stepAnimation(0.016);
  renderFrame();
  if (swGl) {
    afterSwDraw(swTick);
  } else {
    requestAnimationFrame(animate);
  }

  if (typeof ResizeObserver !== 'undefined') {
    var ro = new ResizeObserver(function() {
      var r = mount.getBoundingClientRect();
      var nw = Math.max(240, Math.round(r.width || mount.clientWidth || 640));
      var nh = Math.max(220, Math.round(r.height || mount.clientHeight || cfg.heightPx || 480));
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
      renderer.render(scene, camera);
    });
    ro.observe(mount);
  }
}

function mountAllThreeScenes() {
  var nodes = document.querySelectorAll('[data-vsl-three-scene="true"]');
  for (var i = 0; i < nodes.length; i++) {
    mountScene(nodes[i]);
  }
}

window.__vslMountThreeScenes = mountAllThreeScenes;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountAllThreeScenes);
} else {
  mountAllThreeScenes();
}
`;
}
