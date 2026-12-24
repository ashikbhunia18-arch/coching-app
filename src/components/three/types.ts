import * as THREE from 'three';
import type { VideoSceneBeat } from '../../types/videoStoryboard';

export type DiagramTheme =
  | 'bio_notochord'
  | 'bio_safe_cellular'
  | 'bio_safe_botanical'
  | 'bio_flowchart'
  | 'bio_cell'
  | 'bio_photosynthesis'
  | 'physics_optics'
  | 'physics_circuit'
  | 'physics_wave'
  | 'physics_mechanics'
  | 'chemistry_atom'
  | 'chemistry_reaction'
  | 'math_whiteboard'
  | 'math_trig'
  | 'math_geometry'
  | 'math_graph'
  | 'geo_monsoon'
  | 'geo_relief'
  | 'geo_layers'
  | 'concept_flowchart'
  | 'econ_graph'
  | 'cs_logic'
  | 'bio_ecology';

export interface CameraShot {
  pos: [number, number, number];
  target: [number, number, number];
}

export interface LabelAnchor {
  text: string;
  position: THREE.Vector3;
  accent?: 'cyan' | 'blue' | 'amber' | 'emerald' | 'coral';
  /** If provided, label is visible when phase matches or stays subtle */
  activePhase?: number;
  alwaysShow?: boolean;
  /** Optional bracket style (like reference scientific diagrams) */
  bracket?: boolean;
  /** Dynamic position getter if the anchor moves */
  getWorldPos?: (out: THREE.Vector3) => THREE.Vector3;
}

export interface SceneBuildResult {
  root: THREE.Group;
  labels: LabelAnchor[];
  cameraShots: CameraShot[];
  update: (
    elapsed: number,
    phase: number,
    isPlaying: boolean,
    beatProgress?: number,
    beat?: VideoSceneBeat,
  ) => void;
  disposeExtras?: () => void;
}

export interface BuildContext {
  isSoftwareGl: boolean;
  maxAnisotropy: number;
}

/**
 * Generates a subtle fibrous biological/scientific canvas texture (SRGB)
 * so translucent organs and rods read like sculpted medical animations rather than flat plastic.
 */
export function createOrganicFiberTexture(
  baseHex: string,
  streakHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = streakHex;
    ctx.lineCap = 'round';
    for (let i = 0; i < 90; i += 1) {
      const y = (i / 90) * 256;
      ctx.globalAlpha = 0.14 + (i % 5) * 0.05;
      ctx.lineWidth = 1.2 + (i % 3) * 0.9;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        const wave = Math.sin(x * 0.05 + i * 0.9) * 5;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Soft radial contact shadow plane placed beneath 3D hero models so they feel grounded
 * in the bright clinical studio space (matching the uploaded reference video).
 */
export function createContactShadowDisc(radius = 2.4, yPos = -1.65): {
  mesh: THREE.Mesh;
  dispose: () => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(30, 58, 95, 0.30)');
    grad.addColorStop(0.55, 'rgba(30, 58, 95, 0.11)');
    grad.addColorStop(1, 'rgba(30, 58, 95, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = yPos;
  return {
    mesh,
    dispose: () => {
      tex.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Builds a clean bright-blue studio backdrop gradient texture (resembling modern
 * 3D medical/NEET explainer videos).
 */
export function createStudioBackdropTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 220, 40, 256, 260, 380);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.5, '#F0F6FC');
    grad.addColorStop(1, '#CFDCEB');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
