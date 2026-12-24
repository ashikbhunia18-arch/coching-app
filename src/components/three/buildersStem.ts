import * as THREE from 'three';
import { SceneBuildResult } from './types';

function glowMat(color: number, emissive: number, intensity = 0.75) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: intensity,
    roughness: 0.24,
    metalness: 0.15,
  });
}

function makeRod(a: THREE.Vector3, b: THREE.Vector3, radius: number, mat: THREE.Material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 14), mat);
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/** 3D Trigonometry Right-Triangle Prism & Ratios */
export function buildTrigScene(): SceneBuildResult {
  const root = new THREE.Group();
  const A = new THREE.Vector3(-1.3, 1.05, 0);
  const B = new THREE.Vector3(-1.3, -0.95, 0);
  const C = new THREE.Vector3(1.55, -0.95, 0);

  const pMat = glowMat(0xf59e0b, 0xd97706, 0.4); // Opposite P
  const bMat = glowMat(0x10b981, 0x059669, 0.4); // Adjacent B
  const hMat = glowMat(0x06b6d4, 0x0891b2, 0.5); // Hypotenuse H

  const rodP = makeRod(B, A, 0.085, pMat);
  const rodB = makeRod(B, C, 0.085, bMat);
  const rodH = makeRod(A, C, 0.085, hMat);
  root.add(rodP, rodB, rodH);

  // Translucent filled right-triangle glass slab
  const shape = new THREE.Shape();
  shape.moveTo(B.x, B.y);
  shape.lineTo(A.x, A.y);
  shape.lineTo(C.x, C.y);
  shape.closePath();
  const triGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
  triGeo.translate(0, 0, -0.08);
  const slab = new THREE.Mesh(
    triGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.6,
    }),
  );
  root.add(slab);

  // Right angle marker at B
  const rt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.2), glowMat(0xf59e0b, 0xd97706, 0.25));
  rt.position.set(B.x + 0.16, B.y + 0.16, 0);
  root.add(rt);

  // Angle theta glowing wedge at C
  const thetaShape = new THREE.Shape();
  const rad = 0.58;
  const maxAng = Math.atan2(A.y - C.y, B.x - C.x);
  thetaShape.moveTo(0, 0);
  thetaShape.absarc(0, 0, rad, Math.PI, maxAng, true);
  thetaShape.closePath();
  const thetaGeo = new THREE.ShapeGeometry(thetaShape, 24);
  const thetaMesh = new THREE.Mesh(
    thetaGeo,
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  );
  thetaMesh.position.set(C.x, C.y, 0.12);
  root.add(thetaMesh);

  return {
    root,
    labels: [
      { text: 'P (Opp)', position: new THREE.Vector3(-1.72, 0.05, 0), accent: 'amber', activePhase: 0, alwaysShow: true },
      { text: 'B (Adj)', position: new THREE.Vector3(0.12, -1.28, 0), accent: 'emerald', activePhase: 1, alwaysShow: true },
      { text: 'H (Hyp)', position: new THREE.Vector3(0.35, 0.3, 0), accent: 'cyan', activePhase: 3, alwaysShow: true },
      { text: 'θ', position: new THREE.Vector3(0.92, -0.7, 0.2), accent: 'emerald', alwaysShow: true },
      { text: 'sin θ = P/H', position: new THREE.Vector3(1.55, 0.95, 0), accent: 'amber', activePhase: 0 },
      { text: 'cos θ = B/H', position: new THREE.Vector3(1.55, 0.95, 0), accent: 'emerald', activePhase: 1 },
      { text: 'tan θ = P/B', position: new THREE.Vector3(1.55, 0.95, 0), accent: 'cyan', activePhase: 2 },
    ],
    cameraShots: [
      { pos: [0.3, 0.25, 4.9], target: [0.1, 0, 0] },
      { pos: [-1.1, 0.6, 4.3], target: [-0.2, 0, 0] },
      { pos: [1.3, 0.35, 4.3], target: [0.15, -0.1, 0] },
      { pos: [0.85, 0.95, 4.6], target: [0.1, 0, 0] },
    ],
    update: (elapsed, phase, _isPlaying, beatProgress = 0.5, beat) => {
      root.rotation.y = Math.sin(elapsed * 0.45 + beatProgress * 0.8) * 0.28;
      const hl = (beat?.highlightLabel || '').toLowerCase();
      const pGlow = /sin|tan|opp|p\b|লম্ব|संब/.test(hl) || phase === 0 || phase === 2 ? 1.25 : 0.22;
      const bGlow = /cos|tan|adj|b\b|ভূমি|आधार/.test(hl) || phase === 1 || phase === 2 ? 1.25 : 0.22;
      const hGlow = /sin|cos|hyp|h\b|অতিভুজ|कर्ण/.test(hl) || phase === 0 || phase === 1 || phase === 3 ? 1.25 : 0.22;
      pMat.emissiveIntensity = pGlow;
      bMat.emissiveIntensity = bGlow;
      hMat.emissiveIntensity = hGlow;
    },
  };
}

/** 3D Geometry (Pythagoras a² + b² = c²) */
export function buildGeometryScene(): SceneBuildResult {
  const root = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.14, 1.4),
    glowMat(0x10b981, 0x059669, 0.3),
  );
  base.position.set(0, -0.95, 0);
  base.rotation.x = Math.PI / 2;
  root.add(base);

  const sqA = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 1.05, 0.14),
    glowMat(0x0ea5e9, 0x0284c7, 0.35),
  );
  sqA.position.set(-1.28, -0.12, 0);
  root.add(sqA);

  const sqC = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.75, 0.14),
    glowMat(0xf59e0b, 0xd97706, 0.32),
  );
  sqC.position.set(0.6, 0.52, -0.1);
  sqC.rotation.z = Math.atan2(1.05, 1.4);
  root.add(sqC);

  const shape = new THREE.Shape();
  shape.moveTo(-0.7, -0.64);
  shape.lineTo(-0.7, 0.41);
  shape.lineTo(0.7, -0.64);
  shape.closePath();
  const tri = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, roughness: 0.2 }),
  );
  tri.position.z = -0.12;
  root.add(tri);

  return {
    root,
    labels: [
      { text: 'a²', position: new THREE.Vector3(-1.28, -0.12, 0.2), accent: 'blue', activePhase: 0, alwaysShow: true },
      { text: 'b²', position: new THREE.Vector3(0, -1.02, 0.2), accent: 'emerald', activePhase: 1, alwaysShow: true },
      { text: 'c²', position: new THREE.Vector3(0.6, 0.52, 0.2), accent: 'amber', activePhase: 2, alwaysShow: true },
      { text: 'a² + b² = c²', position: new THREE.Vector3(0, 1.7, 0), accent: 'cyan', activePhase: 3 },
    ],
    cameraShots: [
      { pos: [0.35, 0.55, 5.4], target: [0, 0, 0] },
      { pos: [-1.6, 0.5, 4.7], target: [-0.3, -0.1, 0] },
      { pos: [1.5, 0.85, 4.7], target: [0.15, 0.1, 0] },
      { pos: [0, 0.25, 5.8], target: [0, 0.1, 0] },
    ],
    update: (elapsed, phase) => {
      root.rotation.y = Math.sin(elapsed * 0.4) * 0.24;
      (sqA.material as THREE.MeshStandardMaterial).emissiveIntensity = phase === 0 ? 0.9 : 0.28;
      (base.material as THREE.MeshStandardMaterial).emissiveIntensity = phase === 1 ? 0.9 : 0.28;
      (sqC.material as THREE.MeshStandardMaterial).emissiveIntensity = phase >= 2 ? 0.9 : 0.24;
    },
  };
}

/** 3D Graph / Coordinate / Calculus / Vector */
export function buildGraphScene(isEcon = false): SceneBuildResult {
  const root = new THREE.Group();
  const grid = new THREE.GridHelper(3.4, 8, 0x0284c7, 0x94a3b8);
  grid.position.y = -0.95;
  root.add(grid);

  const axisMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35 });
  root.add(makeRod(new THREE.Vector3(-1.8, -0.95, 0), new THREE.Vector3(1.85, -0.95, 0), 0.032, axisMat));
  root.add(makeRod(new THREE.Vector3(-1.45, -1.1, 0), new THREE.Vector3(-1.45, 1.5, 0), 0.032, axisMat));

  const pts1: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i += 1) {
    const u = i / 24;
    const x = -1.35 + u * 2.85;
    const y = isEcon ? 1.15 - u * 1.85 : -0.75 + u * u * 1.95;
    pts1.push(new THREE.Vector3(x, y, 0));
  }
  const curve1 = new THREE.CatmullRomCurve3(pts1);
  const tube1 = new THREE.Mesh(
    new THREE.TubeGeometry(curve1, 40, 0.06, 12, false),
    glowMat(0x06b6d4, 0x0284c7, 0.72),
  );
  root.add(tube1);

  let curve2: THREE.CatmullRomCurve3 | null = null;
  if (isEcon) {
    const pts2: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i += 1) {
      const u = i / 24;
      pts2.push(new THREE.Vector3(-1.35 + u * 2.85, -0.75 + u * 1.85, 0));
    }
    curve2 = new THREE.CatmullRomCurve3(pts2);
    const tube2 = new THREE.Mesh(
      new THREE.TubeGeometry(curve2, 40, 0.06, 12, false),
      glowMat(0xf43f5e, 0xe11d48, 0.62),
    );
    root.add(tube2);
  }

  const tracer = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 18, 14),
    glowMat(0xfbbf24, 0xf59e0b, 1.1),
  );
  root.add(tracer);

  return {
    root,
    labels: isEcon
      ? [
          { text: 'PRICE (P)', position: new THREE.Vector3(-1.45, 1.65, 0), accent: 'blue', alwaysShow: true },
          { text: 'DEMAND', position: new THREE.Vector3(1.15, -0.55, 0), accent: 'cyan', activePhase: 0, alwaysShow: true },
          { text: 'SUPPLY', position: new THREE.Vector3(1.15, 0.98, 0), accent: 'coral', activePhase: 1, alwaysShow: true },
          { text: 'EQUILIBRIUM', position: new THREE.Vector3(0.08, 0.55, 0.15), accent: 'amber', activePhase: 2 },
        ]
      : [
          { text: 'Y-AXIS', position: new THREE.Vector3(-1.45, 1.65, 0), accent: 'blue', alwaysShow: true },
          { text: 'X-AXIS', position: new THREE.Vector3(1.92, -0.95, 0), accent: 'blue', alwaysShow: true },
          { text: 'f(x) CURVE', position: new THREE.Vector3(0.65, 0.85, 0), accent: 'cyan', alwaysShow: true },
        ],
    cameraShots: [
      { pos: [0.55, 0.85, 5.1], target: [0.05, 0.0, 0] },
      { pos: [1.9, 1.25, 4.1], target: [0, 0.05, 0] },
      { pos: [-1.4, 0.85, 4.5], target: [0, 0, 0] },
      { pos: [0.25, 1.7, 4.6], target: [0, 0, 0] },
    ],
    update: (elapsed, phase, isPlaying, beatProgress = 0.5, beat) => {
      if (isEcon && curve2) {
        const u = beat?.visualMode === 'flow_transport' ? beatProgress : 0.5;
        curve1.getPointAt(Math.min(0.98, Math.max(0.02, u)), tracer.position);
        tracer.scale.setScalar(phase >= 2 ? 1.25 + Math.sin(elapsed * 4) * 0.18 : 0.95);
      } else {
        const u = isPlaying ? Math.min(0.99, Math.max(0.01, beatProgress)) : Math.min(1, (phase + 0.4) / 4);
        curve1.getPointAt(u, tracer.position);
      }
      root.rotation.y = Math.sin(elapsed * 0.35 + beatProgress * 0.6) * 0.22;
    },
  };
}

/** 3D Optics: Biconvex Glass Lens & Converging Rays */
export function buildOpticsScene(): SceneBuildResult {
  const root = new THREE.Group();

  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1,
    transparent: true,
    opacity: 0.55,
  });
  const lens = new THREE.Mesh(new THREE.SphereGeometry(1.15, 28, 22), lensMat);
  lens.scale.set(0.24, 1.0, 0.95);
  root.add(lens);

  const axis = makeRod(new THREE.Vector3(-2.5, 0, 0), new THREE.Vector3(2.5, 0, 0), 0.02, new THREE.MeshBasicMaterial({ color: 0x64748b }));
  root.add(axis);

  const rayMat = glowMat(0x0ea5e9, 0x0284c7, 0.9);
  const topY = 0.62;
  const focus = new THREE.Vector3(1.55, 0, 0);

  root.add(
    makeRod(new THREE.Vector3(-2.2, topY, 0), new THREE.Vector3(0, topY, 0), 0.036, rayMat),
    makeRod(new THREE.Vector3(0, topY, 0), focus, 0.036, rayMat),
    makeRod(new THREE.Vector3(-2.2, -topY, 0), new THREE.Vector3(0, -topY, 0), 0.036, rayMat),
    makeRod(new THREE.Vector3(0, -topY, 0), focus, 0.036, rayMat),
  );

  const fOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), glowMat(0xf59e0b, 0xd97706, 1.15));
  fOrb.position.copy(focus);
  root.add(fOrb);

  const photonT = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), glowMat(0xfef08a, 0xfbbf24, 1.2));
  const photonB = photonT.clone();
  root.add(photonT, photonB);

  return {
    root,
    labels: [
      { text: 'CONVEX LENS', position: new THREE.Vector3(0, 1.32, 0), accent: 'blue', alwaysShow: true },
      { text: 'INCIDENT RAY', position: new THREE.Vector3(-1.35, 0.92, 0), accent: 'cyan', activePhase: 0 },
      { text: 'REFRACTION', position: new THREE.Vector3(0.7, 0.65, 0), accent: 'cyan', activePhase: 1 },
      { text: 'FOCUS (F)', position: new THREE.Vector3(1.55, -0.45, 0), accent: 'amber', activePhase: 2, alwaysShow: true },
    ],
    cameraShots: [
      { pos: [0, 0.6, 5.1], target: [0, 0, 0] },
      { pos: [-1.4, 0.95, 4.2], target: [-0.4, 0, 0] },
      { pos: [1.9, 0.75, 4.1], target: [0.65, 0, 0] },
      { pos: [0.5, 1.35, 4.8], target: [0, 0, 0] },
    ],
    update: (elapsed, phase, isPlaying, beatProgress = 0.5) => {
      const u = isPlaying ? (beatProgress * 0.85 + (elapsed * 0.15) % 0.15) % 1 : 0.45;
      const x = THREE.MathUtils.lerp(-2.2, 1.55, u);
      const yAbs = x < 0 ? topY : THREE.MathUtils.lerp(topY, 0, x / 1.55);
      photonT.position.set(x, yAbs, 0);
      photonB.position.set(x, -yAbs, 0);
      fOrb.scale.setScalar(phase >= 2 ? 1.2 + Math.sin(elapsed * 5) * 0.2 : 0.9);
      root.rotation.y = Math.sin(elapsed * 0.35) * 0.2;
    },
  };
}

/** 3D Electric Circuit Loop with Moving Electrons */
export function buildCircuitScene(): SceneBuildResult {
  const root = new THREE.Group();
  const loopPts = [
    new THREE.Vector3(-1.6, 0, -0.9),
    new THREE.Vector3(1.6, 0, -0.9),
    new THREE.Vector3(1.6, 0, 0.9),
    new THREE.Vector3(-1.6, 0, 0.9),
  ];
  const wireCurve = new THREE.CatmullRomCurve3(loopPts, true, 'catmullrom', 0.12);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(wireCurve, 64, 0.065, 14, true),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.65 }),
  );
  root.add(wire);

  // Battery cylinder
  const battery = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.85, 22), glowMat(0x10b981, 0x059669, 0.38));
  battery.rotation.z = Math.PI / 2;
  battery.position.set(0, 0, 0.9);
  root.add(battery);

  // Resistor glowing cylinder
  const resMat = glowMat(0xf59e0b, 0xd97706, 0.52);
  const resistor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.92, 22), resMat);
  resistor.rotation.z = Math.PI / 2;
  resistor.position.set(0, 0, -0.9);
  root.add(resistor);

  // Electron orbs racing around loop
  const electrons: THREE.Mesh[] = [];
  const eMat = glowMat(0x67e8f9, 0x06b6d4, 1.15);
  for (let i = 0; i < 10; i += 1) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), eMat);
    root.add(e);
    electrons.push(e);
  }

  return {
    root,
    labels: [
      { text: 'VOLTAGE (V)', position: new THREE.Vector3(0, 0.55, 0.9), accent: 'emerald', activePhase: 0, alwaysShow: true },
      { text: 'RESISTOR (R)', position: new THREE.Vector3(0, 0.55, -0.9), accent: 'amber', activePhase: 1, alwaysShow: true },
      { text: 'CURRENT (I)', position: new THREE.Vector3(1.65, 0.45, 0), accent: 'cyan', activePhase: 2, alwaysShow: true },
      { text: 'V = I × R', position: new THREE.Vector3(0, 1.18, 0), accent: 'blue', activePhase: 3 },
    ],
    cameraShots: [
      { pos: [0.4, 2.5, 3.8], target: [0, 0, 0] },
      { pos: [0, 1.6, 3.8], target: [0, 0, 0.4] },
      { pos: [2.1, 2.1, -2.5], target: [0, 0, -0.3] },
      { pos: [-1.8, 2.5, 3.4], target: [0, 0, 0] },
    ],
    update: (elapsed, phase, isPlaying) => {
      electrons.forEach((e, i) => {
        const u = ((isPlaying ? elapsed * 0.24 : 0.08) + i / electrons.length) % 1;
        wireCurve.getPointAt(u, e.position);
      });
      resMat.emissiveIntensity = phase === 1 ? 1.15 : 0.42;
    },
  };
}

/** 3D Transverse Electromagnetic Wave */
export function buildWaveScene(): SceneBuildResult {
  const root = new THREE.Group();
  root.add(makeRod(new THREE.Vector3(-2.3, 0, 0), new THREE.Vector3(2.3, 0, 0), 0.024, new THREE.MeshBasicMaterial({ color: 0x64748b })));

  const nodeCount = 26;
  const eSpheres: THREE.Mesh[] = [];
  const bSpheres: THREE.Mesh[] = [];
  const eMat = glowMat(0x06b6d4, 0x0891b2, 0.72);
  const bMat = glowMat(0xf43f5e, 0xe11d48, 0.62);

  for (let i = 0; i < nodeCount; i += 1) {
    const x = -2.1 + (i / (nodeCount - 1)) * 4.2;
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), eMat);
    e.position.set(x, 0, 0);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), bMat);
    b.position.set(x, 0, 0);
    root.add(e, b);
    eSpheres.push(e);
    bSpheres.push(b);
  }

  return {
    root,
    labels: [
      { text: 'E-FIELD', position: new THREE.Vector3(-0.7, 1.05, 0), accent: 'cyan', alwaysShow: true },
      { text: 'B-FIELD', position: new THREE.Vector3(0.75, -0.35, 0.9), accent: 'coral', activePhase: 1, alwaysShow: true },
      { text: 'WAVELENGTH (λ)', position: new THREE.Vector3(0, -1.05, 0), accent: 'blue', activePhase: 2 },
    ],
    cameraShots: [
      { pos: [0.3, 0.95, 5.1], target: [0, 0, 0] },
      { pos: [2.2, 1.4, 3.8], target: [0, 0, 0] },
      { pos: [-1.4, 0.85, 4.4], target: [0, 0, 0] },
      { pos: [0, 2.2, 4.4], target: [0, 0, 0] },
    ],
    update: (elapsed, _phase, isPlaying) => {
      const t = isPlaying ? elapsed * 3.0 : 0.8;
      eSpheres.forEach((s, i) => {
        const y = Math.sin(i * 0.52 - t) * 0.82;
        s.position.y = y;
      });
      bSpheres.forEach((s, i) => {
        const z = Math.sin(i * 0.52 - t) * 0.82;
        s.position.z = z;
      });
      root.rotation.y = Math.sin(elapsed * 0.35) * 0.2;
    },
  };
}

/** 3D Mechanics: Inclined Plane & Force Vectors */
export function buildMechanicsScene(): SceneBuildResult {
  const root = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-1.8, -0.95);
  shape.lineTo(1.8, -0.95);
  shape.lineTo(1.8, 0.72);
  shape.closePath();

  const rampGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.4, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 });
  rampGeo.translate(0, 0, -0.7);
  const ramp = new THREE.Mesh(
    rampGeo,
    new THREE.MeshPhysicalMaterial({ color: 0x1e6bb8, roughness: 0.45, metalness: 0.12, transparent: true, opacity: 0.72 }),
  );
  root.add(ramp);

  const blockGroup = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.62), glowMat(0x0ea5e9, 0x0284c7, 0.35));
  block.position.y = 0.23;
  blockGroup.add(block);

  // Force arrow (along slope)
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 14), glowMat(0xf59e0b, 0xd97706, 0.8));
  arrow.rotation.z = Math.PI / 2;
  arrow.position.set(-0.7, 0.24, 0);
  blockGroup.add(arrow);
  blockGroup.rotation.z = Math.atan2(1.67, 3.6);
  root.add(blockGroup);

  return {
    root,
    labels: [
      { text: 'FORCE (F = ma)', position: new THREE.Vector3(-0.3, 0.85, 0.2), accent: 'amber', alwaysShow: true },
      { text: 'MASS (m)', position: new THREE.Vector3(0.45, 0.62, 0), accent: 'cyan', activePhase: 1 },
      { text: 'GRAVITY (mg)', position: new THREE.Vector3(0.55, -0.65, 0.4), accent: 'blue', activePhase: 2 },
    ],
    cameraShots: [
      { pos: [0.3, 0.85, 5.1], target: [0, 0, 0] },
      { pos: [-1.5, 1.15, 4.3], target: [0.2, 0, 0] },
      { pos: [1.9, 1.25, 4.1], target: [0, -0.1, 0] },
      { pos: [0, 1.5, 5.0], target: [0, 0, 0] },
    ],
    update: (elapsed, phase, isPlaying, beatProgress = 0.5, beat) => {
      const u = isPlaying
        ? beat?.visualMode === 'force_mechanism'
          ? beatProgress
          : (Math.sin(elapsed * 1.15) + 1) / 2
        : 0.35 + phase * 0.14;
      const x = THREE.MathUtils.lerp(-0.95, 0.95, u);
      const y = THREE.MathUtils.lerp(-0.56, 0.33, u);
      blockGroup.position.set(x, y, 0);
      root.rotation.y = Math.sin(elapsed * 0.3) * 0.18;
    },
  };
}

/** 3D Bohr Atomic Model */
export function buildAtomScene(): SceneBuildResult {
  const root = new THREE.Group();
  const nucGroup = new THREE.Group();
  const pMat = glowMat(0x0ea5e9, 0x0284c7, 0.85);
  const nMat = glowMat(0xf43f5e, 0xe11d48, 0.55);

  const offsets: [number, number, number][] = [
    [0, 0, 0], [0.18, 0.14, 0.08], [-0.18, -0.12, 0.08],
    [0.14, -0.16, -0.1], [-0.14, 0.16, -0.1], [0.02, 0.05, 0.22],
  ];
  offsets.forEach(([x, y, z], i) => {
    const sph = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), i % 2 === 0 ? pMat : nMat);
    sph.position.set(x, y, z);
    nucGroup.add(sph);
  });
  root.add(nucGroup);

  const rings: THREE.Group[] = [];
  const eMat = glowMat(0x22d3ee, 0x06b6d4, 1.15);
  const rConfig: [number, number, number][] = [
    [1.08, 0.52, 0.15],
    [1.46, -0.45, 0.85],
    [1.82, 0.82, -0.5],
  ];
  rConfig.forEach(([radius, rx, ry], i) => {
    const grp = new THREE.Group();
    grp.rotation.set(rx, ry, 0);
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.024, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 }),
    );
    grp.add(torus);
    const count = i === 0 ? 2 : 3;
    for (let j = 0; j < count; j += 1) {
      const a = (j / count) * Math.PI * 2;
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), eMat);
      e.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      grp.add(e);
    }
    root.add(grp);
    rings.push(grp);
  });

  return {
    root,
    labels: [
      { text: 'NUCLEUS', position: new THREE.Vector3(0, 0.45, 0.2), accent: 'coral', alwaysShow: true },
      { text: 'ORBITAL SHELL', position: new THREE.Vector3(1.55, 0.85, 0), accent: 'blue', activePhase: 1 },
      { text: 'ELECTRON (e⁻)', position: new THREE.Vector3(-1.35, -0.95, 0.2), accent: 'cyan', activePhase: 2, alwaysShow: true },
    ],
    cameraShots: [
      { pos: [0, 0.45, 5.2], target: [0, 0, 0] },
      { pos: [1.8, 0.95, 3.8], target: [0, 0, 0] },
      { pos: [-1.6, 0.65, 4.1], target: [0, 0, 0] },
      { pos: [0, 1.4, 4.9], target: [0, 0, 0] },
    ],
    update: (elapsed, phase, isPlaying) => {
      const spd = isPlaying ? 1 : 0.15;
      rings.forEach((grp, i) => {
        grp.rotation.z += (i % 2 === 0 ? 1 : -1) * 0.015 * spd * (1 + i * 0.2);
      });
      nucGroup.rotation.y = elapsed * 0.4 * spd;
      pMat.emissiveIntensity = phase === 0 ? 1.2 : 0.72;
    },
  };
}

/** 3D Chemical Reaction Collision */
export function buildReactionScene(): SceneBuildResult {
  const root = new THREE.Group();
  const molA = new THREE.Mesh(new THREE.SphereGeometry(0.45, 22, 18), glowMat(0x0ea5e9, 0x0284c7, 0.65));
  const molB = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), glowMat(0x10b981, 0x059669, 0.65));
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.06, 16, 48),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.45 }),
  );
  root.add(molA, molB, halo);

  return {
    root,
    labels: [
      { text: 'REACTANTS (A + B)', position: new THREE.Vector3(-1.1, 0.95, 0), accent: 'blue', activePhase: 0, alwaysShow: true },
      { text: 'ACTIVATION ENERGY', position: new THREE.Vector3(0, 1.25, 0), accent: 'amber', activePhase: 1 },
      { text: 'PRODUCT (AB)', position: new THREE.Vector3(0.85, -0.88, 0), accent: 'emerald', activePhase: 3, alwaysShow: true },
    ],
    cameraShots: [
      { pos: [0, 0.45, 4.9], target: [0, 0, 0] },
      { pos: [1.1, 0.85, 3.8], target: [0, 0, 0] },
      { pos: [-1.1, 0.55, 3.9], target: [0, 0, 0] },
      { pos: [0, 0.3, 4.5], target: [0, 0, 0] },
    ],
    update: (elapsed, phase, _isPlaying, beatProgress = 0.5, beat) => {
      const isMorph = beat?.visualMode === 'morph_transform';
      const dist = isMorph
        ? THREE.MathUtils.lerp(1.25, 0.32, beatProgress)
        : phase === 0
          ? 1.35
          : phase === 1
            ? 0.62
            : phase === 2
              ? 0.38
              : 0.34;
      molA.position.x = THREE.MathUtils.lerp(molA.position.x, -dist, 0.1);
      molB.position.x = THREE.MathUtils.lerp(molB.position.x, dist, 0.1);
      halo.rotation.x = elapsed * 1.25;
      halo.rotation.y = elapsed * 0.85;
      halo.scale.setScalar(phase === 1 || isMorph ? 1.2 + Math.sin(elapsed * 5) * 0.12 : 0.82);
    },
  };
}

/** 3D Earth Cutaway Layers */
export function buildGeoLayersScene(): SceneBuildResult {
  const root = new THREE.Group();
  const crust = new THREE.Mesh(
    new THREE.SphereGeometry(1.48, 34, 24, Math.PI * 0.4, Math.PI * 1.55),
    new THREE.MeshPhysicalMaterial({ color: 0x1d70b8, roughness: 0.45, metalness: 0.08, side: THREE.DoubleSide }),
  );
  const mantle = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 28, 20, Math.PI * 0.4, Math.PI * 1.55),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, side: THREE.DoubleSide }),
  );
  const outerCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 24, 18),
    glowMat(0xef4444, 0xdc2626, 0.65),
  );
  const innerCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 22, 16),
    glowMat(0xfef08a, 0xfbbf24, 1.1),
  );
  root.add(crust, mantle, outerCore, innerCore);

  return {
    root,
    labels: [
      { text: 'CRUST', position: new THREE.Vector3(1.15, 1.05, 0.4), accent: 'blue', activePhase: 0, alwaysShow: true },
      { text: 'MANTLE', position: new THREE.Vector3(1.0, 0.25, 0.75), accent: 'amber', activePhase: 1, alwaysShow: true },
      { text: 'OUTER CORE', position: new THREE.Vector3(0.4, -0.35, 0.72), accent: 'coral', activePhase: 2 },
      { text: 'INNER CORE', position: new THREE.Vector3(0, -0.95, 0.4), accent: 'amber', activePhase: 3 },
    ],
    cameraShots: [
      { pos: [1.5, 0.85, 4.4], target: [0, 0, 0] },
      { pos: [-1.4, 0.6, 4.2], target: [0, 0, 0] },
      { pos: [0.4, 0.9, 3.8], target: [0, 0, 0] },
      { pos: [0.8, 0.35, 3.9], target: [0, 0, 0] },
    ],
    update: (elapsed, phase, isPlaying) => {
      if (isPlaying) root.rotation.y = Math.sin(elapsed * 0.32) * 0.35 - 0.25;
      innerCore.scale.setScalar(phase === 3 ? 1.12 + Math.sin(elapsed * 4) * 0.08 : 1);
    },
  };
}

/** 3D Geography Monsoon / Mountain Rain */
export function buildMonsoonScene(): SceneBuildResult {
  const root = new THREE.Group();
  const ocean = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.38, 1.9),
    new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.16, clearcoat: 0.8, transparent: true, opacity: 0.82 }),
  );
  ocean.position.set(-1.1, -0.78, 0);
  root.add(ocean);

  const land = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 1.9), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.7 }));
  land.position.set(1.05, -0.76, 0);
  root.add(land);

  const mtn = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.65, 6), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
  mtn.position.set(1.1, 0.25, -0.05);
  root.add(mtn);

  // Cloud cluster
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const cloud = new THREE.Group();
  [[-0.3, 0, 0], [0.05, 0.16, 0], [0.38, -0.02, 0.08]].forEach(([x, y, z], i) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(i === 1 ? 0.36 : 0.28, 16, 12), cloudMat);
    puff.position.set(x, y, z);
    cloud.add(puff);
  });
  cloud.position.set(0.7, 1.38, 0);
  root.add(cloud);

  // Rain drops
  const drops: THREE.Mesh[] = [];
  const dMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let i = 0; i < 10; i += 1) {
    const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.1, 4, 6), dMat);
    root.add(d);
    drops.push(d);
  }

  return {
    root,
    labels: [
      { text: 'OCEAN', position: new THREE.Vector3(-1.2, -0.25, 0.3), accent: 'blue', alwaysShow: true },
      { text: 'MONSOON WIND', position: new THREE.Vector3(-0.35, 0.72, 0.2), accent: 'cyan', activePhase: 0 },
      { text: 'CLOUDS & RAIN', position: new THREE.Vector3(0.7, 1.88, 0), accent: 'cyan', activePhase: 2, alwaysShow: true },
      { text: 'MOUNTAIN', position: new THREE.Vector3(1.55, 0.3, 0.2), accent: 'emerald', activePhase: 1 },
    ],
    cameraShots: [
      { pos: [0.35, 0.9, 5.2], target: [0, 0.1, 0] },
      { pos: [-1.8, 0.95, 4.3], target: [0, 0.15, 0] },
      { pos: [1.5, 1.45, 4.4], target: [0.4, 0.4, 0] },
      { pos: [0.1, 1.35, 5.5], target: [0, 0.15, 0] },
    ],
    update: (elapsed, _phase, isPlaying) => {
      const t = isPlaying ? elapsed : 1.0;
      drops.forEach((d, i) => {
        const u = (t * 0.95 + i / drops.length) % 1;
        d.position.set(0.32 + (i % 5) * 0.18, THREE.MathUtils.lerp(1.22, -0.35, u), (i % 2 ? 0.12 : -0.12));
      });
      cloud.position.x = 0.65 + Math.sin(elapsed * 0.6) * 0.18;
      root.rotation.y = Math.sin(elapsed * 0.3) * 0.16;
    },
  };
}

/** 3D Geography River & Mountain Relief */
export function buildReliefScene(): SceneBuildResult {
  const root = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.28, 2.0), new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.72 }));
  base.position.y = -0.82;
  root.add(base);

  const peak = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.75, 7), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }));
  peak.position.set(-1.15, 0.18, -0.1);
  root.add(peak);

  const snow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 7), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
  snow.position.set(-1.15, 0.82, -0.1);
  root.add(snow);

  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.85, -0.02, 0.05),
    new THREE.Vector3(-0.2, -0.62, 0.35),
    new THREE.Vector3(0.65, -0.65, -0.18),
    new THREE.Vector3(1.85, -0.66, 0.22),
  ]);
  const river = new THREE.Mesh(
    new THREE.TubeGeometry(riverCurve, 40, 0.11, 10, false),
    glowMat(0x0ea5e9, 0x0284c7, 0.55),
  );
  root.add(river);

  const flowOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), glowMat(0xbae6fd, 0x38bdf8, 1.0));
  root.add(flowOrb);

  return {
    root,
    labels: [
      { text: 'SOURCE PEAK', position: new THREE.Vector3(-1.15, 1.28, 0), accent: 'blue', alwaysShow: true },
      { text: 'RIVER COURSE', position: new THREE.Vector3(0.3, -0.18, 0.3), accent: 'cyan', activePhase: 1, alwaysShow: true },
      { text: 'PLAINS / DELTA', position: new THREE.Vector3(1.55, -0.25, 0.2), accent: 'emerald', activePhase: 2 },
    ],
    cameraShots: [
      { pos: [0.25, 1.25, 4.9], target: [0, 0, 0] },
      { pos: [-1.4, 1.15, 3.8], target: [-0.7, 0.1, 0] },
      { pos: [1.6, 1.35, 3.8], target: [0.6, -0.3, 0] },
      { pos: [0, 1.9, 4.7], target: [0, -0.1, 0] },
    ],
    update: (elapsed, _phase, isPlaying) => {
      const u = isPlaying ? (elapsed * 0.35) % 1 : 0.45;
      riverCurve.getPointAt(u, flowOrb.position);
      root.rotation.y = Math.sin(elapsed * 0.3) * 0.15;
    },
  };
}
