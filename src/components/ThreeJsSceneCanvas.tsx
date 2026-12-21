import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ThreeJsLightingPreset, ThreeJsSceneConfig } from '../types/cms';
import {
  normalizeThreeJsSceneConfig,
  prepareCustomThreeJsCodeForRunner,
  resolveThreeJsContainerBackground,
} from '../utils/threeJsScene';

interface BuiltModel {
  root: THREE.Group;
  kind: ThreeJsSceneConfig['preset'];
  items: THREE.Object3D[];
  waveGeo?: THREE.PlaneGeometry;
  waveBase?: Float32Array;
}

function detectSoftwareGl(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(
      dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || ''
    );
    return /swiftshader|llvmpipe|software|mesa offscreen|angle.*basic/i.test(name);
  } catch {
    return false;
  }
}

function disposeObjectTree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

function buildCompositeGroup(cfg: ThreeJsSceneConfig): BuiltModel {
  const root = new THREE.Group();
  const primary = new THREE.Color(cfg.primaryColor);
  const accent = new THREE.Color(cfg.accentColor);

  const matPrimary = new THREE.MeshStandardMaterial({
    color: primary,
    metalness: cfg.metalness,
    roughness: cfg.roughness,
    wireframe: cfg.wireframe,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    color: accent,
    metalness: Math.min(1, cfg.metalness + 0.15),
    roughness: Math.max(0.08, cfg.roughness - 0.08),
    emissive: accent,
    emissiveIntensity: 0.28,
    wireframe: cfg.wireframe,
  });
  const matStone = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.25,
    roughness: 0.72,
    wireframe: cfg.wireframe,
  });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: primary,
    metalness: 0.12,
    roughness: 0.09,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.84,
    wireframe: cfg.wireframe,
  });

  const groundDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 48),
    new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.32 })
  );
  groundDisc.rotation.x = -Math.PI / 2;
  groundDisc.position.y = -1.48;
  root.add(groundDisc);

  const horizonRing = new THREE.Mesh(
    new THREE.RingGeometry(2.65, 2.74, 64),
    new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    })
  );
  horizonRing.rotation.x = -Math.PI / 2;
  horizonRing.position.y = -1.46;
  root.add(horizonRing);

  const items: THREE.Object3D[] = [];

  if (cfg.preset === 'architectural-pavilion') {
    const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 3.6), matStone);
    plinth1.position.y = -1.32;
    const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 3.0), matStone);
    plinth2.position.y = -1.11;
    root.add(plinth1, plinth2);

    const colOffsets: Array<[number, number]> = [
      [-1.15, -1.15],
      [1.15, -1.15],
      [-1.15, 1.15],
      [1.15, 1.15],
    ];
    for (const [cx, cz] of colOffsets) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.15, 16), matPrimary);
      col.position.set(cx, 0.05, cz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.32), matAccent);
      cap.position.set(cx, 1.12, cz);
      root.add(col, cap);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.16, 3.45), matStone);
    roof.position.y = 1.24;
    const skylight = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 1.7), matGlass);
    skylight.position.y = 1.38;
    const atrium = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 1), matGlass);
    atrium.position.y = -0.05;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.4, 6), matAccent);
    spire.position.y = -0.08;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 16, 64), matAccent);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.25;
    root.add(roof, skylight, atrium, spire, halo);
    items.push(atrium, spire, halo);
    return { root, kind: cfg.preset, items };
  }

  if (cfg.preset === 'kinetic-sculpture') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.32, 0.36, 32), matStone);
    base.position.y = -1.26;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.72, 16), matStone);
    stem.position.y = -0.78;
    const cradle = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.075, 16, 64, Math.PI),
      matStone
    );
    cradle.rotation.z = Math.PI;
    cradle.position.y = 0.15;
    root.add(base, stem, cradle);

    const gimbal1 = new THREE.Group();
    gimbal1.position.y = 0.18;
    gimbal1.add(new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.06, 20, 64), matPrimary));
    const gimbal2 = new THREE.Group();
    gimbal2.add(new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 20, 64), matAccent));
    const gimbal3 = new THREE.Group();
    gimbal3.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 16, 48), matPrimary));
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), matGlass);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.035, 14, 48), matAccent);
    gimbal3.add(core, collar);
    gimbal2.add(gimbal3);
    gimbal1.add(gimbal2);
    root.add(gimbal1);
    items.push(gimbal1, gimbal2, gimbal3, core);
    return { root, kind: cfg.preset, items };
  }

  if (cfg.preset === 'crystalline-monolith') {
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.95, 0.28, 8), matStone);
    dais.position.y = -1.32;
    const obelisk = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.35, 0.42), matStone);
    obelisk.position.y = -0.05;
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.46), matAccent);
    seam.position.y = -0.05;
    root.add(dais, obelisk, seam);

    const shardSpecs: Array<[number, number, number, number, number, number]> = [
      [-0.95, -0.55, 0.35, 0.24, 1.35, 0.24],
      [0.92, -0.58, -0.32, -0.26, 1.25, -0.18],
      [-0.52, -0.7, -0.82, -0.18, 1.05, 0.26],
      [0.64, -0.68, 0.78, 0.22, 1.15, -0.22],
      [0.05, -0.78, -0.95, -0.3, 0.92, 0.08],
    ];
    shardSpecs.forEach(([x, y, z, rx, h, rz], idx) => {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.24, h, 6), matGlass);
      shard.position.set(x, y, z);
      shard.rotation.set(rx, idx * 0.7, rz);
      root.add(shard);
    });
    const floatRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.035, 16, 64), matPrimary);
    floatRing.rotation.x = Math.PI * 0.44;
    floatRing.position.y = 0.48;
    const satGroup = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const sat = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matAccent);
      const ang = (k / 3) * Math.PI * 2;
      sat.position.set(Math.cos(ang) * 1.48, 0.55 + Math.sin(ang) * 0.22, Math.sin(ang) * 1.48);
      satGroup.add(sat);
    }
    root.add(floatRing, satGroup);
    items.push(floatRing, satGroup, seam);
    return { root, kind: cfg.preset, items };
  }

  if (cfg.preset === 'topographic-waves') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 4.2), matStone);
    frame.position.y = -1.15;
    root.add(frame);

    const waveGeo = new THREE.PlaneGeometry(3.8, 3.8, 36, 36);
    waveGeo.rotateX(-Math.PI / 2);
    const waveBase = new Float32Array(waveGeo.attributes.position.array);
    const terrain = new THREE.Mesh(waveGeo, matPrimary);
    terrain.position.y = -0.35;
    root.add(terrain);

    const beacons = new THREE.Group();
    const coords: Array<[number, number]> = [
      [-1.0, -0.8],
      [0.95, -0.6],
      [0.1, 0.9],
    ];
    for (const [bx, bz] of coords) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 8), matAccent);
      stem.position.set(bx, 0.25, bz);
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), matAccent);
      tip.position.set(bx, 0.88, bz);
      beacons.add(stem, tip);
    }
    root.add(beacons);
    items.push(beacons);
    return { root, kind: cfg.preset, items, waveGeo, waveBase };
  }

  // Default: orbital-orrery
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 0.3, 32), matStone);
  ped.position.y = -1.3;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.05, 16), matStone);
  pillar.position.y = -0.65;
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 32), matAccent);
  sunCore.position.y = 0.2;
  const sunShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), matGlass);
  sunShell.position.y = 0.2;
  root.add(ped, pillar, sunCore, sunShell);

  const orbits = new THREE.Group();
  orbits.position.y = 0.2;
  const ringSpecs = [
    { r: 1.25, tiltX: 0.35, tiltZ: 0.15, planetR: 0.18, ringed: false },
    { r: 1.82, tiltX: -0.28, tiltZ: 0.32, planetR: 0.24, ringed: true },
    { r: 2.32, tiltX: 0.18, tiltZ: -0.24, planetR: 0.16, ringed: false },
  ];
  ringSpecs.forEach((rs, idx) => {
    const track = new THREE.Group();
    track.rotation.set(rs.tiltX, idx * 1.4, rs.tiltZ);
    track.add(new THREE.Mesh(new THREE.TorusGeometry(rs.r, 0.024, 14, 72), matPrimary));
    const planetGrp = new THREE.Group();
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(rs.planetR, 24, 24),
      idx === 1 ? matPrimary : matGlass
    );
    planet.position.x = rs.r;
    planetGrp.add(planet);
    if (rs.ringed) {
      const satRing = new THREE.Mesh(
        new THREE.TorusGeometry(rs.planetR * 1.65, 0.022, 10, 48),
        matAccent
      );
      satRing.position.x = rs.r;
      satRing.rotation.x = Math.PI * 0.42;
      planetGrp.add(satRing);
    }
    track.add(planetGrp);
    orbits.add(track);
    items.push(planetGrp);
  });
  root.add(orbits);
  items.push(sunShell);
  return { root, kind: 'orbital-orrery', items };
}

function buildLightRig(preset: ThreeJsLightingPreset): THREE.Group {
  const rig = new THREE.Group();
  const palettes: Record<
    ThreeJsLightingPreset,
    { sky: number; ground: number; key: number; keyI: number; rim: number; rimI: number }
  > = {
    studio: { sky: 0xe0f2fe, ground: 0x1e293b, key: 0xfff7ed, keyI: 2.2, rim: 0x38bdf8, rimI: 1.3 },
    sunset: { sky: 0xfed7aa, ground: 0x1e1b4b, key: 0xfb923c, keyI: 2.5, rim: 0xa855f7, rimI: 1.4 },
    noir: { sky: 0x94a3b8, ground: 0x020617, key: 0xf8fafc, keyI: 2.0, rim: 0x22d3ee, rimI: 1.8 },
    arctic: { sky: 0xf0f9ff, ground: 0x334155, key: 0xffffff, keyI: 2.4, rim: 0x60a5fa, rimI: 1.2 },
  };
  const pal = palettes[preset] || palettes.studio;
  rig.add(new THREE.HemisphereLight(pal.sky, pal.ground, 0.72));
  const key = new THREE.DirectionalLight(pal.key, pal.keyI);
  key.position.set(4.5, 6.2, 5.2);
  rig.add(key);
  const fill = new THREE.DirectionalLight(pal.rim, pal.rimI);
  fill.position.set(-5.0, 2.5, -4.0);
  rig.add(fill);
  return rig;
}

export interface ThreeJsSceneCanvasProps {
  config: ThreeJsSceneConfig;
  previewHeightPx?: number;
  onRuntimeError?: (err: string | null) => void;
}

export const ThreeJsSceneCanvas: React.FC<ThreeJsSceneCanvasProps> = ({
  config,
  previewHeightPx = 320,
  onRuntimeError,
}) => {
  const cfg = normalizeThreeJsSceneConfig(config);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cfgRef = useRef<ThreeJsSceneConfig>(cfg);
  const rebuildRef = useRef<(() => void) | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const onRuntimeErrorRef = useRef(onRuntimeError);
  const [sceneError, setSceneError] = useState<string | null>(null);

  cfgRef.current = cfg;
  onRuntimeErrorRef.current = onRuntimeError;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const initCfg = cfgRef.current;
    const width = Math.max(240, mount.clientWidth || 560);
    const height = Math.max(220, mount.clientHeight || previewHeightPx);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to initialize WebGL context';
      setSceneError(msg);
      onRuntimeErrorRef.current?.(msg);
      return;
    }

    const swGl = detectSoftwareGl(renderer);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, swGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    let envRt: THREE.WebGLRenderTarget | null = null;
    if (!swGl) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRt = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRt.texture;
      roomEnv.dispose();
      pmrem.dispose();
    }

    const camera = new THREE.PerspectiveCamera(initCfg.cameraFov, width / height, 0.1, 200);
    camera.position.set(3.4, 2.2, 4.9);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 28;
    controls.target.set(0, -0.05, 0);
    controls.update();

    let model: BuiltModel | null = null;
    let lightRig: THREE.Group | null = null;
    let customObjects: THREE.Object3D[] = [];
    let customUpdate: ((dt: number, elapsed: number) => void) | null = null;
    let customDispose: (() => void) | null = null;
    let alive = true;
    let rafId = 0;
    let swTimer: ReturnType<typeof setTimeout> | null = null;
    let t = 0;
    let elapsed = 0;
    let lastTs = performance.now();

    const clearCustomScene = () => {
      if (customDispose) {
        try {
          customDispose();
        } catch {
          // ignore user cleanup errors
        }
      }
      customUpdate = null;
      customDispose = null;
      for (const obj of customObjects) {
        scene.remove(obj);
        disposeObjectTree(obj);
      }
      customObjects = [];
    };

    const stepModel = (dt: number) => {
      elapsed += dt;
      const cur = cfgRef.current;
      if (customUpdate) {
        try {
          customUpdate(dt, elapsed);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          setSceneError(`Animation error: ${msg}`);
          onRuntimeErrorRef.current?.(`Animation error: ${msg}`);
          customUpdate = null;
        }
        return;
      }
      if (!model) return;
      t += dt * cur.rotateSpeed;
      if (model.kind === 'orbital-orrery') {
        for (let i = 0; i < model.items.length - 1; i++) {
          model.items[i].rotation.y = t * (0.95 - i * 0.22);
        }
        if (model.items.length) {
          model.items[model.items.length - 1].rotation.y = -t * 0.4;
        }
      } else if (model.kind === 'kinetic-sculpture' && model.items.length >= 4) {
        model.items[0].rotation.y = t * 0.55;
        model.items[1].rotation.x = t * 0.82;
        model.items[2].rotation.z = t * 1.12;
        model.items[3].rotation.y = -t * 1.3;
      } else if (model.kind === 'architectural-pavilion' && model.items.length >= 3) {
        model.items[0].rotation.y = t * 0.45;
        model.items[2].position.y = 0.25 + Math.sin(t * 1.4) * 0.14;
      } else if (model.kind === 'crystalline-monolith' && model.items.length >= 2) {
        model.items[0].rotation.z = t * 0.6;
        model.items[1].rotation.y = -t * 0.55;
      } else if (model.kind === 'topographic-waves' && model.waveGeo && model.waveBase) {
        const pos = model.waveGeo.attributes.position as THREE.BufferAttribute;
        const arr = pos.array as Float32Array;
        for (let v = 0; v < arr.length; v += 3) {
          const bx = model.waveBase[v];
          const bz = model.waveBase[v + 2];
          arr[v + 1] =
            Math.sin(bx * 1.45 + t * 1.4) * 0.28 + Math.cos(bz * 1.35 - t * 1.1) * 0.24;
        }
        pos.needsUpdate = true;
        model.waveGeo.computeVertexNormals();
      }
    };

    let frameCount = 0;
    let isDrawing = false;
    let swPollTimer: ReturnType<typeof setTimeout> | null = null;
    let swUserDrawTimer: ReturnType<typeof setTimeout> | null = null;

    const afterSwDraw = (next: () => void) => {
      if (!alive) return;
      const gl = renderer.getContext();
      if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          let polls = 0;
          const poll = () => {
            if (!alive) {
              try {
                gl.deleteSync(sync);
              } catch {
                // ignore
              }
              return;
            }
            polls += 1;
            const status = gl.clientWaitSync(sync, gl.SYNC_FLUSH_COMMANDS_BIT, 0);
            if (status === gl.TIMEOUT_EXPIRED && polls < 18) {
              swPollTimer = setTimeout(poll, 16);
            } else {
              try {
                gl.deleteSync(sync);
              } catch {
                // ignore
              }
              swTimer = setTimeout(next, 60);
            }
          };
          swPollTimer = setTimeout(poll, 16);
          return;
        }
      }
      swTimer = setTimeout(next, 65);
    };

    const drawOnce = (dt?: number) => {
      if (!alive || isDrawing) return;
      isDrawing = true;
      try {
        controls.update(dt);
        renderer.render(scene, camera);
        frameCount += 1;
        if (mount) {
          mount.setAttribute('data-vsl-three-frames', String(frameCount));
        }
      } finally {
        isDrawing = false;
      }
    };

    const scheduleSwDraw = () => {
      if (!swGl || !alive || isDrawing || swUserDrawTimer) return;
      swUserDrawTimer = setTimeout(() => {
        swUserDrawTimer = null;
        drawOnce(0.016);
      }, 16);
    };

    const rebuildScene = () => {
      const cur = cfgRef.current;
      clearCustomScene();
      if (model) {
        scene.remove(model.root);
        disposeObjectTree(model.root);
        model = null;
      }
      if (lightRig) {
        scene.remove(lightRig);
        lightRig = null;
      }

      if (cur.bgMode === 'solid') {
        scene.background = new THREE.Color(cur.bgColor);
      } else {
        scene.background = null;
        renderer.setClearColor(0x000000, 0);
      }
      scene.fog =
        cur.bgMode !== 'transparent' && cur.fogDensity > 0
          ? new THREE.FogExp2(new THREE.Color(cur.bgColor), cur.fogDensity)
          : null;

      camera.fov = cur.cameraFov;
      camera.updateProjectionMatrix();

      controls.enabled = cur.enableOrbit;
      controls.enableZoom = cur.enableZoom;
      controls.autoRotate = cur.autoRotate;
      controls.autoRotateSpeed = cur.rotateSpeed * 2.1;

      lightRig = buildLightRig(cur.lightingPreset);
      scene.add(lightRig);

      if (cur.sourceMode === 'custom' && cur.customCode && cur.customCode.trim()) {
        const prepared = prepareCustomThreeJsCodeForRunner(cur.customCode);
        const beforeChildren = new Set(scene.children);
        try {
          // Preview-only Studio sandboxed execution (exported static sites compile directly into assets/three-scenes.js with zero eval)
          // eslint-disable-next-line no-new-func
          const fn = new Function(
            'THREE',
            'scene',
            'camera',
            'renderer',
            'container',
            'config',
            'controls',
            prepared
          );
          const result = fn(THREE, scene, camera, renderer, mount, cur, controls);
          if (typeof result === 'function') {
            customUpdate = result as (dt: number, elapsed: number) => void;
          } else if (result && typeof result === 'object') {
            if (typeof result.update === 'function') {
              customUpdate = result.update;
            }
            if (typeof result.dispose === 'function') {
              customDispose = result.dispose;
            }
          }
          customObjects = scene.children.filter((ch) => !beforeChildren.has(ch));
          setSceneError(null);
          onRuntimeErrorRef.current?.(null);
        } catch (err) {
          customObjects = scene.children.filter((ch) => !beforeChildren.has(ch));
          const msg = err instanceof Error ? err.message : String(err);
          setSceneError(msg);
          onRuntimeErrorRef.current?.(msg);
        }
      } else {
        setSceneError(null);
        onRuntimeErrorRef.current?.(null);
        model = buildCompositeGroup(cur);
        scene.add(model.root);
      }

      elapsed = 0;
      stepModel(0.016);
      drawOnce();
    };

    rebuildRef.current = rebuildScene;
    resetCamRef.current = () => {
      camera.position.set(3.4, 2.2, 4.9);
      controls.target.set(0, -0.05, 0);
      controls.update();
      drawOnce();
    };

    rebuildScene();

    const onControlChange = () => {
      if (swGl) scheduleSwDraw();
    };
    controls.addEventListener('change', onControlChange);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      if (rafId) cancelAnimationFrame(rafId);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const animate = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      stepModel(dt);
      drawOnce(dt);
      rafId = requestAnimationFrame(animate);
    };

    const swTick = () => {
      if (!alive) return;
      const now = performance.now();
      const dt = Math.min(0.12, Math.max(0.016, (now - lastTs) / 1000));
      lastTs = now;
      stepModel(dt);
      drawOnce(dt);
      afterSwDraw(swTick);
    };

    if (swGl) {
      afterSwDraw(swTick);
    } else {
      rafId = requestAnimationFrame(animate);
    }

    const ro = new ResizeObserver(() => {
      if (!alive || !mount) return;
      const nw = Math.max(240, mount.clientWidth || 560);
      const nh = Math.max(220, mount.clientHeight || previewHeightPx);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      drawOnce();
    });
    ro.observe(mount);

    return () => {
      alive = false;
      rebuildRef.current = null;
      resetCamRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (swTimer) clearTimeout(swTimer);
      if (swPollTimer) clearTimeout(swPollTimer);
      if (swUserDrawTimer) clearTimeout(swUserDrawTimer);
      ro.disconnect();
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      clearCustomScene();
      if (model) {
        scene.remove(model.root);
        disposeObjectTree(model.root);
      }
      if (envRt) envRt.dispose();
      renderer.dispose();
      mount.innerHTML = '';
    };
  }, [previewHeightPx]);

  useEffect(() => {
    const timer = setTimeout(
      () => {
        rebuildRef.current?.();
      },
      cfg.sourceMode === 'custom' ? 220 : 0
    );
    return () => clearTimeout(timer);
  }, [
    cfg.preset,
    cfg.sourceMode,
    cfg.customCode,
    cfg.bgMode,
    cfg.bgColor,
    cfg.bgSecondaryColor,
    cfg.primaryColor,
    cfg.accentColor,
    cfg.metalness,
    cfg.roughness,
    cfg.wireframe,
    cfg.autoRotate,
    cfg.rotateSpeed,
    cfg.enableOrbit,
    cfg.enableZoom,
    cfg.cameraFov,
    cfg.lightingPreset,
    cfg.fogDensity,
  ]);

  const bgCss = resolveThreeJsContainerBackground(cfg);

  return (
    <div
      className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700"
      style={{ height: `${previewHeightPx}px`, background: bgCss }}
    >
      <div
        ref={mountRef}
        data-vsl-three-studio-canvas="true"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {sceneError && (
        <div
          role="alert"
          className="absolute inset-x-3 top-3 z-20 px-3 py-2 rounded-lg bg-rose-950/92 border border-rose-500/60 text-rose-100 text-xs font-mono"
        >
          <div className="font-sans font-semibold text-rose-200 mb-0.5">Custom Three.js Error</div>
          <div className="break-words">{sceneError}</div>
        </div>
      )}

      {cfg.showHudBadge && (cfg.title || cfg.subtitle) && (
        <div className="pointer-events-none absolute left-3 bottom-3 z-10 px-3 py-1.5 rounded-lg bg-slate-950/85 border border-slate-700/80 text-white max-w-[68%]">
          {cfg.title && <div className="text-xs font-bold leading-tight truncate">{cfg.title}</div>}
          {cfg.subtitle && (
            <div className="text-[10.5px] text-slate-300 truncate">{cfg.subtitle}</div>
          )}
        </div>
      )}

      <div className="absolute right-3 bottom-3 z-10 flex items-center gap-1.5">
        {cfg.sourceMode === 'custom' && (
          <span className="px-2 py-1 rounded-md bg-emerald-600/90 text-white text-[10px] font-semibold">
            Custom Code
          </span>
        )}
        {cfg.fullWidth && (
          <span className="px-2 py-1 rounded-md bg-indigo-600/90 text-white text-[10px] font-semibold">
            Full Width
          </span>
        )}
        {cfg.enableOrbit && (
          <button
            type="button"
            onClick={() => resetCamRef.current?.()}
            className="px-2.5 py-1 rounded-md bg-slate-950/85 hover:bg-slate-900 border border-slate-700 text-slate-100 text-[11px] font-medium cursor-pointer"
          >
            Reset View
          </button>
        )}
      </div>
    </div>
  );
};
