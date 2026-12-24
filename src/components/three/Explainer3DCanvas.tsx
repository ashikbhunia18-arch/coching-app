import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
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

function getAccentClasses(label: LabelAnchor): string {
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
      return 'border border-sky-600/60 px-2 py-0.5 text-[#0C2D4A] bg-white/88 rounded-md shadow-sm';
    case 'cyan':
    default:
      return 'border border-cyan-500/70 px-2 py-0.5 text-[#0C2D4A] bg-cyan-50/90 rounded-md shadow-sm';
  }
}

export const Explainer3DCanvas: React.FC<Explainer3DCanvasProps> = ({
  theme,
  stepIdx,
  totalSteps,
  isPlaying,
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
  const userOrbitingRef = useRef(false);
  const lastStepSeenRef = useRef(stepIdx);
  const onDoubleTapRef = useRef(onDoubleTapSide);
  const onUnavailableRef = useRef(onWebGLUnavailable);

  // Sync latest props without tearing down WebGL context
  useEffect(() => {
    stepIdxRef.current = stepIdx;
    totalStepsRef.current = totalSteps;
    if (lastStepSeenRef.current !== stepIdx) {
      lastStepSeenRef.current = stepIdx;
      userOrbitingRef.current = false; // Resume camera choreography on step advance
    }
  }, [stepIdx, totalSteps]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    onDoubleTapRef.current = onDoubleTapSide;
  }, [onDoubleTapSide]);

  useEffect(() => {
    onUnavailableRef.current = onWebGLUnavailable;
  }, [onWebGLUnavailable]);

  // Ref for active built scene swapper inside the persistent renderer effect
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
    if (isSoftwareGl) {
      // Recreate lightweight software-safe renderer profile without AA overhead
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = false;
    }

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

    // RoomEnvironment PMREM so translucent shells & glass catch crisp studio highlights
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();

    // Bright medical/scientific studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x94a3b8, 1.1);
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

    // Soft grounded studio contact shadow
    const shadowDisc = createContactShadowDisc(2.35, -1.62);
    scene.add(shadowDisc.mesh);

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
        el.className = `absolute left-0 top-0 pointer-events-none select-none whitespace-nowrap font-sans text-[10px] sm:text-[11px] font-bold tracking-[0.06em] uppercase transition-opacity duration-200 ${getAccentClasses(lbl)}`;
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

      // Snap initial camera to first shot for immediate crisp framing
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

    // ResizeObserver for seamless inline <-> fullscreen transitions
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

    // Drag-vs-double-tap detection (never blocks OrbitControls drag rotation!)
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
      if (travel > 10 || held > 350) return; // User dragged to orbit 3D model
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

    // Animation loop with software-WebGL pacing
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
      if (isPlayingRef.current) {
        elapsed += delta;
      } else {
        elapsed += delta * 0.25; // Subtle alive hover even while paused
      }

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

        // Smooth camera shot choreography synced to active narration line
        if (!userOrbitingRef.current && activeBuild.cameraShots[phase]) {
          const shot = activeBuild.cameraShots[phase];
          const k = isSoftwareGl ? 6.0 : 2.3;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, shot.pos[0], k, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, shot.pos[1], k, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, shot.pos[2], k, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, shot.target[0], k, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, shot.target[1], k, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, shot.target[2], k, delta);
        }

        activeBuild.update(elapsed, phase, isPlayingRef.current);
        controls.update();
        renderer.render(scene, camera);

        // Project floating callout labels onto screen space via DOM refs
        activeBuild.root.updateMatrixWorld();
        const labelEls = labelElsRef.current;
        for (let i = 0; i < activeBuild.labels.length; i += 1) {
          const lbl = activeBuild.labels[i];
          const el = labelEls[i];
          if (!el) continue;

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

          // Keep floating badges cleanly inside the viewport bounds
          const padX = 56;
          const padY = 24;
          const clampedX = Math.max(padX, Math.min(viewportW - padX, sx));
          const clampedY = Math.max(padY, Math.min(viewportH - padY, sy));

          el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -50%)`;

          const isHighlighted =
            lbl.activePhase === undefined || lbl.activePhase === phase;
          const shouldShow =
            !behind && (lbl.alwaysShow || lbl.activePhase === phase);
          el.style.opacity = shouldShow ? (isHighlighted ? '1' : '0.62') : '0';
          el.style.zIndex = isHighlighted ? '12' : '8';
        }
      } else {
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
      shadowDisc.dispose();
      backdropTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
    };
    // Intentionally initialize WebGL once; theme swaps go through sceneControllerRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap 3D model cleanly if question topic/theme changes
  useEffect(() => {
    sceneControllerRef.current?.swapTheme(theme);
  }, [theme]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none overflow-hidden cursor-grab active:cursor-grabbing"
    >
      {/* Dedicated WebGL canvas mount — isolated from React overlays */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Projected 3D callout labels updated directly via DOM refs */}
      <div ref={labelsLayerRef} className="pointer-events-none absolute inset-0 overflow-hidden" />
    </div>
  );
};
