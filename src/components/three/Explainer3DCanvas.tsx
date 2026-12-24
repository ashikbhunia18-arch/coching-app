import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import type {
  BeatAccent,
  CalloutSlot,
  CameraPreset,
  VideoSceneBeat,
} from '../../types/videoStoryboard';
import {
  BuildContext,
  createContactShadowDisc,
  createStudioBackdropTexture,
  DiagramTheme,
  LabelAnchor,
  SceneBuildResult,
} from './types';
import {
  buildCellScene,
  buildFlowchartScene,
  buildNotochordScene,
  buildPhotosynthesisScene,
  buildSafeBotanicalScene,
  buildSafeCellularScene,
} from './buildersBio';
import {
  buildAtomScene,
  buildCircuitScene,
  buildGeoLayersScene,
  buildGeometryScene,
  buildGraphScene,
  buildMechanicsScene,
  buildMonsoonScene,
  buildOpticsScene,
  buildReactionScene,
  buildReliefScene,
  buildTrigScene,
  buildWaveScene,
} from './buildersStem';

export type Explainer3DTheme = Exclude<DiagramTheme, 'math_whiteboard'>;

interface Explainer3DCanvasProps {
  theme: Explainer3DTheme;
  stepIdx: number;
  totalSteps: number;
  isPlaying: boolean;
  stepProgress?: number;
  beat?: VideoSceneBeat;
  onDoubleTapSide?: (side: 'left' | 'right') => void;
  onWebGLUnavailable?: () => void;
}

const _projVec = new THREE.Vector3();

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    }
  } catch {
    // Ignore extension query failures
  }
  return false;
}

function buildSceneForTheme(theme: Explainer3DTheme, ctx: BuildContext): SceneBuildResult {
  switch (theme) {
    case 'bio_notochord':
      return buildNotochordScene(ctx);
    case 'bio_cell':
      return buildCellScene(ctx);
    case 'bio_photosynthesis':
      return buildPhotosynthesisScene();
    case 'bio_safe_cellular':
      return buildSafeCellularScene();
    case 'bio_safe_botanical':
      return buildSafeBotanicalScene();
    case 'bio_flowchart':
    case 'concept_flowchart':
    case 'bio_ecology':
    case 'cs_logic':
      return buildFlowchartScene(theme);
    case 'math_trig':
      return buildTrigScene();
    case 'math_geometry':
      return buildGeometryScene();
    case 'math_graph':
      return buildGraphScene(false);
    case 'econ_graph':
      return buildGraphScene(true);
    case 'physics_optics':
      return buildOpticsScene();
    case 'physics_circuit':
      return buildCircuitScene();
    case 'physics_wave':
      return buildWaveScene();
    case 'physics_mechanics':
      return buildMechanicsScene();
    case 'chemistry_atom':
      return buildAtomScene();
    case 'chemistry_reaction':
      return buildReactionScene();
    case 'geo_layers':
      return buildGeoLayersScene();
    case 'geo_monsoon':
      return buildMonsoonScene();
    case 'geo_relief':
      return buildReliefScene();
  }
}

function disposeObjectTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      geometries.add(mesh.geometry);
    }
    const rawMat = mesh.material;
    const matList = Array.isArray(rawMat) ? rawMat : rawMat ? [rawMat] : [];
    for (const m of matList) {
      materials.add(m);
      const anyMat = m as unknown as Record<string, unknown>;
      for (const val of Object.values(anyMat)) {
        if (val instanceof THREE.Texture) {
          textures.add(val);
        }
      }
    }
  });

  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
  geometries.forEach((g) => g.dispose());
}

function getCameraTargetForPreset(
  preset: CameraPreset | undefined,
  focusBias: [number, number, number] | undefined,
  elapsed: number,
  fallbackShot: { pos: [number, number, number]; target: [number, number, number] } | undefined,
): { pos: [number, number, number]; target: [number, number, number] } {
  const bx = focusBias?.[0] ?? 0;
  const by = focusBias?.[1] ?? 0;
  const bz = focusBias?.[2] ?? 0;

  if (!preset && fallbackShot) return fallbackShot;

  switch (preset) {
    case 'wide_establish':
      return { pos: [0.3, 0.35, 5.25], target: [0, 0.0, 0] };
    case 'close_right':
      return { pos: [2.25, 0.42, 2.55], target: [bx || 0.35, by || 0.14, bz] };
    case 'close_left':
      return { pos: [-2.1, 0.48, 2.75], target: [bx || -0.32, by || 0.08, bz] };
    case 'top_overview':
      return { pos: [0.35, 2.45, 3.35], target: [bx, by * 0.4, bz] };
    case 'low_hero':
      return { pos: [-0.85, -0.55, 4.75], target: [0, 0.06, 0] };
    case 'side_profile':
      return { pos: [3.2, 0.18, 2.15], target: [bx * 0.6, by, bz] };
    case 'orbit_sweep': {
      const ang = elapsed * 0.42;
      return {
        pos: [Math.sin(ang) * 3.6, 0.55 + Math.cos(ang * 0.7) * 0.28, Math.cos(ang) * 3.6],
        target: [bx * 0.4, by * 0.4, 0],
      };
    }
    default:
      return fallbackShot || { pos: [0.35, 0.25, 4.8], target: [0, 0, 0] };
  }
}

function getAccentHex(accent: BeatAccent | undefined): number {
  switch (accent) {
    case 'amber':
      return 0xf59e0b;
    case 'emerald':
      return 0x10b981;
    case 'coral':
      return 0xf43f5e;
    case 'indigo':
      return 0x6366f1;
    case 'blue':
      return 0x0284c7;
    case 'cyan':
    default:
      return 0x06b6d4;
  }
}

function getAccentBadgeClass(accent: BeatAccent | undefined): string {
  switch (accent) {
    case 'amber':
      return 'border-amber-500/80 text-amber-950 bg-amber-50/95';
    case 'emerald':
      return 'border-emerald-500/80 text-emerald-950 bg-emerald-50/95';
    case 'coral':
      return 'border-rose-500/80 text-rose-950 bg-rose-50/95';
    case 'indigo':
      return 'border-indigo-500/80 text-indigo-950 bg-indigo-50/95';
    case 'blue':
      return 'border-sky-600/80 text-[#0C2D4A] bg-white/95';
    case 'cyan':
    default:
      return 'border-cyan-500/90 text-[#0C2D4A] bg-cyan-50/95';
  }
}

function getAccentBarClass(accent: BeatAccent | undefined): string {
  switch (accent) {
    case 'amber':
      return 'bg-amber-500';
    case 'emerald':
      return 'bg-emerald-500';
    case 'coral':
      return 'bg-rose-500';
    case 'indigo':
      return 'bg-indigo-500';
    case 'blue':
      return 'bg-sky-600';
    case 'cyan':
    default:
      return 'bg-cyan-500';
  }
}

function getAnchorClasses(label: LabelAnchor): string {
  const accent = label.accent || 'cyan';
  if (label.bracket) {
    return 'border-x-2 border-cyan-500 px-2.5 py-0.5 text-[#0C2D4A] bg-white/90 shadow-sm rounded-[2px]';
  }
  switch (accent) {
    case 'amber':
      return 'border border-amber-500/70 px-2 py-0.5 text-amber-950 bg-amber-50/90 rounded-md shadow-sm';
    case 'emerald':
      return 'border border-emerald-500/70 px-2 py-0.5 text-emerald-950 bg-emerald-50/90 rounded-md shadow-sm';
    case 'coral':
      return 'border border-rose-500/70 px-2 py-0.5 text-rose-950 bg-rose-50/90 rounded-md shadow-sm';
    case 'blue':
      return 'border border-sky-600/60 px-2 py-0.5 text-[#0C2D4A] bg-white/90 rounded-md shadow-sm';
    case 'cyan':
    default:
      return 'border border-cyan-500/70 px-2 py-0.5 text-[#0C2D4A] bg-cyan-50/90 rounded-md shadow-sm';
  }
}

function getSlotPositionClass(slot: CalloutSlot): string {
  switch (slot) {
    case 'top_left':
      return 'top-12 left-3 sm:left-4';
    case 'top_right':
      return 'top-12 right-3 sm:right-4';
    case 'mid_left':
      return 'top-1/2 -translate-y-1/2 left-3 sm:left-4';
    case 'mid_right':
      return 'top-1/2 -translate-y-1/2 right-3 sm:right-4';
    case 'bottom':
    default:
      return 'bottom-3 left-1/2 -translate-x-1/2';
  }
}

interface DirectorRig {
  group: THREE.Group;
  update: (elapsed: number, beatProgress: number, beat: VideoSceneBeat | undefined) => void;
  dispose: () => void;
}

/**
 * Universal 3D Director Rig: adds dynamic, narration-synced 3D visual effects on top of ANY subject
 * (X-ray scanner ring, curved glowing flow ribbon + marching orbs, force vector cones, orbital cycle ring, focus halo).
 */
function createDirectorRig(): DirectorRig {
  const group = new THREE.Group();

  // 1. X-ray scanner ring (sweeps vertically across the model during cutaway beats)
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.022, 10, 64), scanMat);
  scanRing.rotation.x = Math.PI / 2;
  scanRing.visible = false;
  group.add(scanRing);

  // 2. Curved glowing transport ribbon + marching luminous orbs (for flow_transport beats)
  const flowGroup = new THREE.Group();
  const flowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.95, -0.35, 0.65),
    new THREE.Vector3(-0.7, 0.85, 0.88),
    new THREE.Vector3(0.75, 0.65, 0.82),
    new THREE.Vector3(1.95, -0.15, 0.55),
  ]);
  const flowRibbonMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const flowRibbon = new THREE.Mesh(
    new THREE.TubeGeometry(flowCurve, 44, 0.028, 8, false),
    flowRibbonMat,
  );
  flowGroup.add(flowRibbon);
  const flowOrbs: THREE.Mesh[] = [];
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xe0fbff });
  const orbGeo = new THREE.SphereGeometry(0.08, 12, 10);
  for (let i = 0; i < 5; i += 1) {
    const o = new THREE.Mesh(orbGeo, orbMat);
    flowGroup.add(o);
    flowOrbs.push(o);
  }
  flowGroup.visible = false;
  group.add(flowGroup);

  // 3. Opposing 3D force/support vector cones (for force_mechanism beats)
  const forceGroup = new THREE.Group();
  const forceMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const coneGeo = new THREE.ConeGeometry(0.13, 0.34, 14);
  const leftArrow = new THREE.Mesh(coneGeo, forceMat);
  leftArrow.rotation.z = -Math.PI / 2;
  const rightArrow = new THREE.Mesh(coneGeo, forceMat);
  rightArrow.rotation.z = Math.PI / 2;
  const topArrow = new THREE.Mesh(coneGeo, forceMat);
  topArrow.rotation.z = Math.PI;
  forceGroup.add(leftArrow, rightArrow, topArrow);
  forceGroup.visible = false;
  group.add(forceGroup);

  // 4. Orbital cycle ring + 3 glowing stage orbs (for cycle_ring beats)
  const cycleGroup = new THREE.Group();
  const cycleMat = new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const cycleTorus = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.025, 10, 72), cycleMat);
  cycleTorus.rotation.x = Math.PI * 0.44;
  cycleGroup.add(cycleTorus);
  const stageOrbs: THREE.Mesh[] = [];
  const sColors = [0x0ea5e9, 0x06b6d4, 0x10b981];
  for (let i = 0; i < 3; i += 1) {
    const so = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 12),
      new THREE.MeshBasicMaterial({ color: sColors[i] }),
    );
    cycleTorus.add(so);
    stageOrbs.push(so);
  }
  cycleGroup.visible = false;
  group.add(cycleGroup);

  // 5. Crisp target focus reticle ring (for closeup_focus beats)
  const focusMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const focusRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.018, 10, 48), focusMat);
  focusRing.visible = false;
  group.add(focusRing);

  return {
    group,
    update: (elapsed, beatProgress, beat) => {
      const mode = beat?.visualMode;
      const accentHex = getAccentHex(beat?.accentColor);

      scanRing.visible = mode === 'xray_cutaway';
      if (scanRing.visible) {
        scanMat.color.setHex(accentHex);
        // Sweep scanner cleanly top -> bottom synced with spoken line progress!
        scanRing.position.y = THREE.MathUtils.lerp(1.25, -1.25, Math.sin(beatProgress * Math.PI));
        scanRing.scale.setScalar(0.95 + Math.sin(elapsed * 4) * 0.05);
      }

      flowGroup.visible = mode === 'flow_transport';
      if (flowGroup.visible) {
        flowRibbonMat.color.setHex(accentHex);
        flowOrbs.forEach((o, i) => {
          const u = (beatProgress * 0.9 + elapsed * 0.35 + i / flowOrbs.length) % 1;
          flowCurve.getPointAt(u, o.position);
          o.scale.setScalar(0.75 + Math.sin(u * Math.PI) * 0.45);
        });
      }

      forceGroup.visible = mode === 'force_mechanism';
      if (forceGroup.visible) {
        const push = Math.sin(elapsed * 4.5) * 0.14;
        leftArrow.position.set(-1.32 + push, 0.05, 0.35);
        rightArrow.position.set(1.32 - push, 0.05, 0.35);
        topArrow.position.set(0, 1.38 - push, 0.25);
      }

      cycleGroup.visible = mode === 'cycle_ring';
      if (cycleGroup.visible) {
        cycleTorus.rotation.z = elapsed * 0.55;
        const activeOrb = Math.min(2, Math.floor(beatProgress * 3));
        stageOrbs.forEach((so, i) => {
          const ang = (i / 3) * Math.PI * 2;
          so.position.set(Math.cos(ang) * 1.72, Math.sin(ang) * 1.72, 0);
          so.scale.setScalar(i === activeOrb ? 1.45 : 0.85);
        });
      }

      focusRing.visible = mode === 'closeup_focus';
      if (focusRing.visible) {
        focusMat.color.setHex(accentHex);
        focusRing.position.set(
          beat?.focusBias?.[0] ?? 0.3,
          beat?.focusBias?.[1] ?? 0.1,
          0.48,
        );
        focusRing.scale.setScalar(0.92 + Math.sin(elapsed * 3.8) * 0.1);
        focusRing.rotation.z = elapsed * 0.6;
      }
    },
    dispose: () => {
      disposeObjectTree(group);
    },
  };
}

export const Explainer3DCanvas: React.FC<Explainer3DCanvasProps> = ({
  theme,
  stepIdx,
  totalSteps,
  isPlaying,
  stepProgress = 0,
  beat,
  onDoubleTapSide,
  onWebGLUnavailable,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelsLayerRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<HTMLDivElement[]>([]);

  const stepIdxRef = useRef(stepIdx);
  const totalStepsRef = useRef(totalSteps);
  const isPlayingRef = useRef(isPlaying);
  const stepProgressRef = useRef(stepProgress);
  const beatRef = useRef<VideoSceneBeat | undefined>(beat);
  const userOrbitingRef = useRef(false);
  const lastStepSeenRef = useRef(stepIdx);
  const onDoubleTapRef = useRef(onDoubleTapSide);
  const onUnavailableRef = useRef(onWebGLUnavailable);

  // Brief cinematic cut-transition shutter flash whenever stepIdx advances
  const [cutFlash, setCutFlash] = useState(false);

  useEffect(() => {
    stepIdxRef.current = stepIdx;
    totalStepsRef.current = totalSteps;
    if (lastStepSeenRef.current !== stepIdx) {
      lastStepSeenRef.current = stepIdx;
      userOrbitingRef.current = false; // Auto-reframe camera on every new spoken beat!
      setCutFlash(true);
      const t = window.setTimeout(() => setCutFlash(false), 180);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [stepIdx, totalSteps]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    stepProgressRef.current = Math.max(0, Math.min(1, stepProgress));
  }, [stepProgress]);

  useEffect(() => {
    beatRef.current = beat;
  }, [beat]);

  useEffect(() => {
    onDoubleTapRef.current = onDoubleTapSide;
  }, [onDoubleTapSide]);

  useEffect(() => {
    onUnavailableRef.current = onWebGLUnavailable;
  }, [onWebGLUnavailable]);

  const sceneControllerRef = useRef<{
    swapTheme: (nextTheme: Explainer3DTheme) => void;
  } | null>(null);

  // Initialize WebGL renderer once per mount
  useEffect(() => {
    const container = containerRef.current;
    const mount = mountRef.current;
    const labelsLayer = labelsLayerRef.current;
    if (!container || !mount || !labelsLayer) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'default',
      });
    } catch {
      onUnavailableRef.current?.();
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareGl(gl);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = false;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const initialRect = mount.getBoundingClientRect();
    const initW = Math.max(1, Math.round(initialRect.width || 640));
    const initH = Math.max(1, Math.round(initialRect.height || 320));
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const backdropTex = createStudioBackdropTexture();
    scene.background = backdropTex;
    scene.fog = new THREE.Fog(0xe7eff7, 9.5, 19);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x94a3b8, 1.12);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.75);
    keyLight.position.set(4.5, 6.2, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.95);
    rimLight.position.set(-4.8, 2.2, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.55);
    fillLight.position.set(-3.0, -2.5, 4.0);
    scene.add(fillLight);

    const shadowDisc = createContactShadowDisc(2.35, -1.62);
    scene.add(shadowDisc.mesh);

    // Universal 3D beat director props (scanner ring, flow ribbon, force arrows, cycle ring, focus reticle)
    const directorRig = createDirectorRig();
    scene.add(directorRig.group);

    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 45);
    camera.position.set(0.35, 0.25, 4.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 2.1;
    controls.maxDistance = 7.8;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;

    const handleControlStart = () => {
      userOrbitingRef.current = true;
    };
    controls.addEventListener('start', handleControlStart);

    const maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);
    const buildCtx: BuildContext = { isSoftwareGl, maxAnisotropy };

    let activeBuild: SceneBuildResult | null = null;
    let activeThemeBuilt: Explainer3DTheme | null = null;

    const rebuildLabelDom = (labels: LabelAnchor[]) => {
      labelsLayer.innerHTML = '';
      labelElsRef.current = labels.map((lbl) => {
        const el = document.createElement('div');
        el.className = `absolute left-0 top-0 pointer-events-none select-none whitespace-nowrap font-sans text-[9px] sm:text-[10px] font-bold tracking-[0.06em] uppercase transition-opacity duration-200 ${getAnchorClasses(lbl)}`;
        el.textContent = lbl.text;
        el.style.transform = 'translate3d(-999px, -999px, 0)';
        el.style.opacity = '0';
        el.style.willChange = 'transform, opacity';
        labelsLayer.appendChild(el);
        return el;
      });
    };

    const swapTheme = (nextTheme: Explainer3DTheme) => {
      if (activeThemeBuilt === nextTheme && activeBuild) return;
      if (activeBuild) {
        scene.remove(activeBuild.root);
        disposeObjectTree(activeBuild.root);
        activeBuild.disposeExtras?.();
        activeBuild = null;
      }
      const built = buildSceneForTheme(nextTheme, buildCtx);
      activeBuild = built;
      activeThemeBuilt = nextTheme;
      scene.add(built.root);
      rebuildLabelDom(built.labels);

      const shot0 = built.cameraShots[0];
      if (shot0) {
        camera.position.set(shot0.pos[0], shot0.pos[1], shot0.pos[2]);
        controls.target.set(shot0.target[0], shot0.target[1], shot0.target[2]);
        controls.update();
      }
      userOrbitingRef.current = false;
    };

    sceneControllerRef.current = { swapTheme };
    swapTheme(theme);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onUnavailableRef.current?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    let viewportW = initW;
    let viewportH = initH;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.round(entry.contentRect.width));
      const h = Math.max(1, Math.round(entry.contentRect.height));
      if (w === viewportW && h === viewportH) return;
      viewportW = w;
      viewportH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    ro.observe(mount);

    // Drag-vs-double-tap detection (never interferes with OrbitControls rotation!)
    let tapDownX = 0;
    let tapDownY = 0;
    let tapDownTime = 0;
    let lastTapSide: 'left' | 'right' | null = null;
    let lastTapAt = 0;

    const onPointerDown = (e: PointerEvent) => {
      tapDownX = e.clientX;
      tapDownY = e.clientY;
      tapDownTime = performance.now();
    };
    const onPointerUp = (e: PointerEvent) => {
      const travel = Math.hypot(e.clientX - tapDownX, e.clientY - tapDownY);
      const held = performance.now() - tapDownTime;
      if (travel > 10 || held > 350) return;
      const rect = container.getBoundingClientRect();
      const side: 'left' | 'right' = e.clientX - rect.left < rect.width / 2 ? 'left' : 'right';
      const now = Date.now();
      if (lastTapSide === side && now - lastTapAt < 320) {
        lastTapSide = null;
        lastTapAt = 0;
        onDoubleTapRef.current?.(side);
      } else {
        lastTapSide = side;
        lastTapAt = now;
      }
    };
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerup', onPointerUp);

    let disposed = false;
    let rafId = 0;
    let swTimeoutId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const isWebGL2 = 'createSync' in gl;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      if (isWebGL2) {
        const gl2 = gl as WebGL2RenderingContext;
        try {
          const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl2.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl2.deleteSync(sync);
              return;
            }
            if (!sync) {
              swTimeoutId = window.setTimeout(cb, 80);
              return;
            }
            const status = gl2.clientWaitSync(sync, 0, 0);
            if (status === gl2.ALREADY_SIGNALED || status === gl2.CONDITION_SATISFIED) {
              gl2.deleteSync(sync);
              swTimeoutId = window.setTimeout(cb, 80);
            } else {
              swTimeoutId = window.setTimeout(poll, 24);
            }
          };
          swTimeoutId = window.setTimeout(poll, 24);
          return;
        } catch {
          // Fallback to timeout pacing
        }
      }
      swTimeoutId = window.setTimeout(cb, 80);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += isPlayingRef.current ? delta : delta * 0.25;

      const curBeat = beatRef.current;
      const curProg = stepProgressRef.current;

      if (activeBuild) {
        const total = Math.max(1, totalStepsRef.current);
        const curStep = Math.max(0, Math.min(total - 1, stepIdxRef.current));
        const shotCount = Math.max(1, activeBuild.cameraShots.length);
        const phase =
          total <= 1
            ? curStep % shotCount
            : shotCount === 4 && total >= 4
              ? Math.min(3, Math.floor((curStep / (total - 1)) * 4))
              : curStep % shotCount;

        // Per-beat camera choreography: every spoken sentence cuts/glides to its directed shot!
        if (!userOrbitingRef.current) {
          const targetShot = getCameraTargetForPreset(
            curBeat?.cameraPreset,
            curBeat?.focusBias,
            elapsed,
            activeBuild.cameraShots[phase],
          );
          const k = isSoftwareGl ? 6.5 : 3.2;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, targetShot.pos[0], k, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, targetShot.pos[1], k, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetShot.pos[2], k, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, targetShot.target[0], k, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, targetShot.target[1], k, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, targetShot.target[2], k, delta);
        }

        activeBuild.update(elapsed, phase, isPlayingRef.current, curProg, curBeat);
        directorRig.update(elapsed, curProg, curBeat);
        controls.update();
        renderer.render(scene, camera);

        // Project 3D anchor labels subtly (hide when beat already shows rich comparison/formula cards)
        const hideWorldAnchors =
          curBeat?.visualMode === 'compare_split' ||
          curBeat?.visualMode === 'formula_showcase' ||
          curBeat?.visualMode === 'summary_card' ||
          (curBeat?.callouts && curBeat.callouts.length > 0);

        activeBuild.root.updateMatrixWorld();
        const labelEls = labelElsRef.current;
        for (let i = 0; i < activeBuild.labels.length; i += 1) {
          const lbl = activeBuild.labels[i];
          const el = labelEls[i];
          if (!el) continue;

          if (hideWorldAnchors) {
            el.style.opacity = '0';
            continue;
          }

          if (lbl.getWorldPos) {
            lbl.getWorldPos(_projVec);
          } else {
            _projVec.copy(lbl.position);
            activeBuild.root.localToWorld(_projVec);
          }
          _projVec.project(camera);

          const behind = _projVec.z > 1 || _projVec.z < -1;
          const sx = (_projVec.x * 0.5 + 0.5) * viewportW;
          const sy = (-_projVec.y * 0.5 + 0.5) * viewportH;
          const clampedX = Math.max(56, Math.min(viewportW - 56, sx));
          const clampedY = Math.max(24, Math.min(viewportH - 24, sy));
          el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -50%)`;

          const isHighlighted = lbl.activePhase === undefined || lbl.activePhase === phase;
          const shouldShow = !behind && (lbl.alwaysShow || lbl.activePhase === phase);
          el.style.opacity = shouldShow ? (isHighlighted ? '1' : '0.6') : '0';
        }
      } else {
        directorRig.update(elapsed, curProg, curBeat);
        controls.update();
        renderer.render(scene, camera);
      }

      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(swTimeoutId);
      ro.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('start', handleControlStart);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      sceneControllerRef.current = null;
      if (activeBuild) {
        scene.remove(activeBuild.root);
        disposeObjectTree(activeBuild.root);
        activeBuild.disposeExtras?.();
      }
      directorRig.dispose();
      shadowDisc.dispose();
      backdropTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneControllerRef.current?.swapTheme(theme);
  }, [theme]);

  const accentBar = getAccentBarClass(beat?.accentColor);
  const accentBadge = getAccentBadgeClass(beat?.accentColor);
  const showCompareCards =
    (beat?.visualMode === 'compare_split' || beat?.visualMode === 'morph_transform') &&
    (beat.compareLeft || beat.compareRight);
  const showFormulaCard = beat?.visualMode === 'formula_showcase' && Boolean(beat.formula);
  const showCycleStrip =
    beat?.visualMode === 'cycle_ring' && Boolean(beat.stageNodes && beat.stageNodes.length >= 2);
  const showSummaryCard = beat?.visualMode === 'summary_card';

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none overflow-hidden cursor-grab active:cursor-grabbing"
    >
      {/* Dedicated WebGL canvas mount — isolated from React overlays */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Projected 3D anchor labels (updated directly via DOM refs when no custom callouts exist) */}
      <div ref={labelsLayerRef} className="pointer-events-none absolute inset-0 overflow-hidden" />

      {/* Brief cinematic cut shutter flash on spoken beat change */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-white transition-opacity duration-200 ${
          cutFlash ? 'opacity-28' : 'opacity-0'
        }`}
      />

      {/* Dynamic Spoken-Line Title Banner (changes every single sentence!) */}
      {beat && (
        <div
          key={`title_${stepIdx}_${beat.sceneTitle}`}
          className="pointer-events-none absolute top-2.5 right-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/95 border border-slate-200/90 shadow-sm max-w-[68%]"
        >
          <span className={`w-1.5 h-3.5 rounded-full shrink-0 ${accentBar}`} />
          <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.04em] uppercase text-[#0C2D4A] truncate">
            {beat.sceneTitle}
          </span>
        </div>
      )}

      {/* Dynamic Spoken-Line Callout Badges (extracted for the exact active sentence!) */}
      {beat?.callouts &&
        !showCompareCards &&
        !showFormulaCard &&
        !showSummaryCard &&
        beat.callouts.map((c, idx) => {
          const revealAt = idx * 0.22;
          const visible = stepProgress >= revealAt || !isPlaying;
          return (
            <div
              key={`callout_${stepIdx}_${idx}_${c.text}`}
              className={`pointer-events-none absolute z-10 transition-all duration-300 ${getSlotPositionClass(c.slot)} ${
                visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
              }`}
            >
              <span
                className={`inline-block text-[10px] sm:text-[11px] font-bold tracking-[0.05em] uppercase shadow-sm max-w-[175px] truncate ${
                  c.bracket
                    ? 'border-x-2 border-cyan-500 px-2.5 py-0.5 rounded-[2px] bg-white/95 text-[#0C2D4A]'
                    : `border px-2 py-0.5 rounded-md ${accentBadge}`
                }`}
              >
                {c.text}
              </span>
            </div>
          );
        })}

      {/* Motion-Graphic Card: Before -> After / Compare Split */}
      {showCompareCards && (
        <div
          key={`cmp_${stepIdx}`}
          className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex items-stretch justify-center gap-2 sm:gap-3"
        >
          {beat?.compareLeft && (
            <div
              className={`flex-1 max-w-[210px] rounded-lg border px-2.5 py-1.5 shadow-sm transition-all duration-300 ${
                stepProgress < 0.52 || beat.visualMode === 'compare_split'
                  ? 'bg-white/95 border-sky-400 opacity-100'
                  : 'bg-white/80 border-slate-200 opacity-75'
              }`}
            >
              <p className="text-[9px] font-bold tracking-wider uppercase text-sky-700">
                {beat.compareLeft.title}
              </p>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-900 truncate">
                {beat.compareLeft.detail}
              </p>
            </div>
          )}
          <div className="flex items-center justify-center shrink-0">
            <span className="w-6 h-6 rounded-full bg-white/95 border border-slate-200 shadow-sm flex items-center justify-center text-cyan-600">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
          {beat?.compareRight && (
            <div
              className={`flex-1 max-w-[210px] rounded-lg border px-2.5 py-1.5 shadow-sm transition-all duration-300 ${
                stepProgress >= 0.35 || !isPlaying
                  ? 'bg-emerald-50/95 border-emerald-500 opacity-100'
                  : 'bg-white/70 border-slate-200 opacity-50'
              }`}
            >
              <p className="text-[9px] font-bold tracking-wider uppercase text-emerald-700">
                {beat.compareRight.title}
              </p>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-900 truncate">
                {beat.compareRight.detail}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Motion-Graphic Card: Formula Spotlight */}
      {showFormulaCard && (
        <div
          key={`fml_${stepIdx}`}
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-3 z-10 px-4 py-2 rounded-xl bg-white/95 border-2 border-cyan-500 shadow-md max-w-[90%]"
        >
          <p className="text-[9px] font-bold tracking-wider uppercase text-cyan-700 text-center">
            {beat?.highlightLabel || 'FORMULA'}
          </p>
          <p className="font-mono text-sm sm:text-base font-bold text-[#0C2D4A] text-center truncate">
            {beat?.formula}
          </p>
        </div>
      )}

      {/* Motion-Graphic Card: Cycle Stage Strip */}
      {showCycleStrip && (
        <div
          key={`cyc_${stepIdx}`}
          className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex items-center justify-center gap-1.5 flex-wrap"
        >
          {beat?.stageNodes?.map((node, idx) => {
            const activeNode = Math.min(
              (beat.stageNodes?.length || 1) - 1,
              Math.floor(stepProgress * (beat.stageNodes?.length || 1)),
            );
            const active = idx === activeNode || !isPlaying;
            return (
              <React.Fragment key={`${node}_${idx}`}>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shadow-sm transition-colors ${
                    active
                      ? 'bg-[#0C2D4A] text-white border-[#0C2D4A]'
                      : 'bg-white/90 text-slate-700 border-slate-200'
                  }`}
                >
                  {idx + 1}. {node}
                </span>
                {idx < (beat.stageNodes?.length || 0) - 1 && (
                  <ArrowRight className="w-3 h-3 text-sky-600 shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Motion-Graphic Card: Final Key Takeaway Summary */}
      {showSummaryCard && (
        <div
          key={`sum_${stepIdx}`}
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-3 z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-600 text-white shadow-md max-w-[88%]"
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[11px] font-bold tracking-wide truncate">
            {beat?.sceneTitle || 'SUMMARY'}
          </span>
          <Sparkles className="w-3.5 h-3.5 shrink-0 text-emerald-100" />
        </div>
      )}
    </div>
  );
};
