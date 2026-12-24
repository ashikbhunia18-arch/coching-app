import * as THREE from 'three';
import {
  BuildContext,
  createOrganicFiberTexture,
  DiagramTheme,
  LabelAnchor,
  SceneBuildResult,
} from './types';

function makeTranslucentBodyMat(color: number, opacity = 0.62, roughness = 0.32) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.04,
    clearcoat: 0.45,
    clearcoatRoughness: 0.35,
    transparent: true,
    opacity,
    depthWrite: true,
  });
}

function makeGlowMat(color: number, emissive: number, intensity = 0.85) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: intensity,
    roughness: 0.22,
    metalness: 0.12,
  });
}

/**
 * 3D Notochord / Chordata Embryo & Vertebral Transition (directly inspired by medical 3D explainer).
 * Features: translucent blue sculpted embryo, dorsal hollow Nerve Cord, glowing cyan flexible
 * Notochord rod with traveling pulse orb, pharyngeal arches, limb buds, and vertebral column morph!
 */
export function buildNotochordScene(ctx: BuildContext): SceneBuildResult {
  const root = new THREE.Group();
  const fiberTex = createOrganicFiberTexture('#1E6BB8', '#4FC3F7', ctx.maxAnisotropy);
  const nerveTex = createOrganicFiberTexture('#0284C7', '#67E8F9', ctx.maxAnisotropy);

  // Outer translucent blue embryo group
  const embryoGroup = new THREE.Group();
  root.add(embryoGroup);

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0x2574b8,
    map: fiberTex,
    roughness: 0.48,
    metalness: 0.03,
    clearcoat: 0.3,
    clearcoatRoughness: 0.42,
    transparent: true,
    opacity: 0.82,
    depthWrite: true,
  });

  // Curved C-shaped spinal embryo torso built via smooth variable-radius Lathe/Tube pieces
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, 1.15, 0.08), // cranial base
    new THREE.Vector3(0.45, 0.82, 0.02),  // upper back
    new THREE.Vector3(0.72, 0.12, 0),     // mid dorsal arch
    new THREE.Vector3(0.55, -0.68, 0),    // lower back
    new THREE.Vector3(0.05, -1.24, 0),    // tail base
    new THREE.Vector3(-0.38, -1.16, 0.04),// tail tip
  ]);

  const bodyTube = new THREE.Mesh(
    new THREE.TubeGeometry(spineCurve, 44, 0.42, 20, false),
    shellMat,
  );
  bodyTube.scale.set(1.05, 1, 0.92);
  bodyTube.renderOrder = 2;
  embryoGroup.add(bodyTube);

  // Sculpted rounded embryo head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 22), shellMat);
  head.position.set(-0.28, 0.96, 0.04);
  head.scale.set(1.06, 0.98, 0.92);
  head.renderOrder = 2;
  embryoGroup.add(head);

  // Forehead brow fullness
  const brow = new THREE.Mesh(new THREE.SphereGeometry(0.44, 22, 18), shellMat);
  brow.position.set(-0.56, 0.88, 0.04);
  brow.scale.set(0.92, 0.85, 0.86);
  embryoGroup.add(brow);

  // Soft dark recessed eye buds (left & right)
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0c2d4a,
    roughness: 0.18,
    metalness: 0.2,
  });
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), eyeMat);
    eye.position.set(-0.66, 0.72, side * 0.34);
    embryoGroup.add(eye);
  });

  // Rounded belly / ventral torso mass
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.54, 24, 20), shellMat);
  belly.position.set(-0.04, -0.22, 0);
  belly.scale.set(1.08, 1.18, 0.9);
  embryoGroup.add(belly);

  // Limb buds (fore & hind paired)
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 8, 14), shellMat);
    arm.position.set(-0.32, 0.06, side * 0.42);
    arm.rotation.set(side * 0.2, 0, -0.85);
    embryoGroup.add(arm);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.36, 8, 14), shellMat);
    leg.position.set(-0.28, -0.82, side * 0.38);
    leg.rotation.set(side * 0.18, 0, -1.02);
    embryoGroup.add(leg);
  });

  // Dorsal Hollow Nerve Cord (upper/outer fibrous cyan-teal tube)
  const nerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, 1.12, 0),
    new THREE.Vector3(0.32, 0.88, 0),
    new THREE.Vector3(0.64, 0.14, 0),
    new THREE.Vector3(0.49, -0.66, 0),
    new THREE.Vector3(0.06, -1.16, 0),
    new THREE.Vector3(-0.22, -1.14, 0),
  ]);
  const nerveMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    map: nerveTex,
    emissive: 0x0891b2,
    emissiveIntensity: 0.35,
    roughness: 0.38,
    metalness: 0.08,
    transparent: true,
    opacity: 0.95,
  });
  const nerveCord = new THREE.Mesh(
    new THREE.TubeGeometry(nerveCurve, 44, 0.088, 16, false),
    nerveMat,
  );
  nerveCord.renderOrder = 3;
  root.add(nerveCord);

  // HERO: Flexible Glowing NOTOCHORD Rod (positioned just ventral / below the dorsal nerve cord!)
  const notoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.32, 0.95, 0),
    new THREE.Vector3(0.22, 0.72, 0),
    new THREE.Vector3(0.46, 0.1, 0),
    new THREE.Vector3(0.33, -0.6, 0),
    new THREE.Vector3(-0.02, -1.04, 0),
    new THREE.Vector3(-0.26, -1.04, 0),
  ]);
  const notoMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x00e5ff,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.1,
  });
  const notochordRod = new THREE.Mesh(
    new THREE.TubeGeometry(notoCurve, 48, 0.064, 16, false),
    notoMat,
  );
  notochordRod.renderOrder = 4;
  root.add(notochordRod);

  // Outer translucent cyan glow halo around notochord
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x38f2ff,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const notochordHalo = new THREE.Mesh(
    new THREE.TubeGeometry(notoCurve, 48, 0.12, 14, false),
    haloMat,
  );
  notochordHalo.renderOrder = 5;
  root.add(notochordHalo);

  // Animated traveling luminous pulse orb gliding along the Notochord rod
  const pulseOrbMat = new THREE.MeshBasicMaterial({
    color: 0xe0fbff,
    transparent: true,
    opacity: 0.95,
  });
  const pulseOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), pulseOrbMat);
  pulseOrb.renderOrder = 6;
  root.add(pulseOrb);

  // Vertebral Column segments (appear in final phase to show evolution / replacement in vertebrates)
  const vertebraeGroup = new THREE.Group();
  const vertebraMat = new THREE.MeshStandardMaterial({
    color: 0x0e4f8a,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.25,
    roughness: 0.34,
    metalness: 0.15,
    transparent: true,
    opacity: 0,
  });
  const vertebraCount = 14;
  for (let i = 0; i < vertebraCount; i += 1) {
    const t = 0.06 + (i / (vertebraCount - 1)) * 0.84;
    const pt = notoCurve.getPointAt(t);
    const tangent = notoCurve.getTangentAt(t);
    const seg = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.085, 16), vertebraMat);
    const spineFin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, 0.18), vertebraMat);
    spineFin.position.set(0.0, 0, -0.1);
    seg.add(disc);
    seg.add(spineFin);
    seg.position.copy(pt);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    vertebraeGroup.add(seg);
  }
  root.add(vertebraeGroup);

  const labels: LabelAnchor[] = [
    {
      text: 'NOTOCHORD',
      position: new THREE.Vector3(0.42, 0.14, 0.12),
      accent: 'cyan',
      alwaysShow: true,
      bracket: true,
    },
    {
      text: 'NERVE CORD',
      position: new THREE.Vector3(0.68, 0.42, 0.08),
      accent: 'blue',
      activePhase: 1,
    },
    {
      text: 'AXIAL SUPPORT',
      position: new THREE.Vector3(-0.08, -0.62, 0.2),
      accent: 'cyan',
      activePhase: 2,
    },
    {
      text: 'VERTEBRAL COLUMN',
      position: new THREE.Vector3(0.38, -0.45, 0.16),
      accent: 'blue',
      activePhase: 3,
    },
  ];

  // Camera shots closely echo the uploaded Notochord explainer video choreography!
  const cameraShots = [
    { pos: [0.35, 0.25, 4.6] as [number, number, number], target: [0.05, 0.0, 0] as [number, number, number] },
    { pos: [2.2, 0.45, 2.35] as [number, number, number], target: [0.42, 0.22, 0] as [number, number, number] },
    { pos: [0.25, 1.3, 4.05] as [number, number, number], target: [0.1, 0.05, 0] as [number, number, number] },
    { pos: [-1.35, 0.18, 4.35] as [number, number, number], target: [0.08, -0.05, 0] as [number, number, number] },
  ];

  const _pt = new THREE.Vector3();

  return {
    root,
    labels,
    cameraShots,
    update: (elapsed, phase, isPlaying, beatProgress = 0.5, beat) => {
      const mode = beat?.visualMode;
      const hl = (beat?.highlightLabel || '').toLowerCase();
      const mentionsNerve = /nerve|dorsal|hollow|স্নায়ু|तंत्रिका/.test(hl);
      const mentionsVertebra = /vertebr|backbone|spine|মেরুদণ্ড|কশেরুকা|कशेरुकी|रीढ़/.test(hl);
      const isMorph = mode === 'morph_transform' || mentionsVertebra || (!beat && phase === 3);
      const isFlex = mode === 'force_mechanism';
      const isXray = mode === 'xray_cutaway';
      const isHero = mode === 'hero_reveal' || mode === 'summary_card';

      // Gently float the embryo; flex dynamically during axial-support beats!
      root.position.y = Math.sin(elapsed * 1.1) * 0.05;
      root.rotation.y = isFlex
        ? Math.sin(elapsed * 2.2) * 0.28
        : Math.sin(elapsed * 0.45) * 0.14;
      root.rotation.z = isFlex ? Math.sin(elapsed * 2.6) * 0.095 : 0;

      // X-ray transparency strictly driven by the spoken beat!
      const targetOpacity = beat
        ? Math.max(0.18, Math.min(0.9, beat.cutawayOpacity))
        : phase === 1
          ? 0.34
          : phase === 2
            ? 0.42
            : phase === 3
              ? 0.24
              : 0.8;
      shellMat.opacity = THREE.MathUtils.lerp(shellMat.opacity, targetOpacity, 0.11);
      shellMat.depthWrite = shellMat.opacity > 0.62;

      // Glow highlight pulses on the Notochord rod
      const baseGlow = isMorph ? 0.28 : isXray || isFlex ? 1.25 : isHero ? 0.72 : 0.92;
      notoMat.emissiveIntensity = baseGlow + Math.sin(elapsed * 4.0) * 0.24;
      haloMat.opacity = isMorph ? 0.06 : isXray ? 0.38 : 0.22 + Math.sin(elapsed * 3.5) * 0.08;

      // Traveling luminous orb synced directly to spoken beatProgress (head -> tail!)
      const t = isPlaying
        ? Math.max(0.02, Math.min(0.98, beatProgress * 0.85 + ((elapsed * 0.22) % 0.15)))
        : 0.38;
      notoCurve.getPointAt(t, _pt);
      pulseOrb.position.copy(_pt);
      const orbScale = isMorph ? 0.001 : 0.92 + Math.sin(elapsed * 7) * 0.22;
      pulseOrb.scale.setScalar(orbScale);

      // Reveal vertebral column SEQUENTIALLY (1 -> 14 bones popping in along beatProgress!)
      const targetVertOpacity = isMorph ? 0.96 : mode === 'summary_card' ? 0.52 : 0;
      vertebraMat.opacity = THREE.MathUtils.lerp(vertebraMat.opacity, targetVertOpacity, 0.12);
      vertebraeGroup.visible = vertebraMat.opacity > 0.03;
      if (vertebraeGroup.visible) {
        const revealedCount = isMorph
          ? Math.max(1, Math.ceil(Math.min(1, beatProgress * 1.18) * vertebraCount))
          : vertebraCount;
        vertebraeGroup.children.forEach((seg, idx) => {
          const shown = idx < revealedCount;
          seg.visible = shown;
          if (shown) {
            const targetScale = 1;
            seg.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.18);
          } else {
            seg.scale.setScalar(0.01);
          }
        });
      }

      // Highlight dorsal hollow nerve cord brightly when narrator speaks about it
      nerveMat.emissiveIntensity =
        mentionsNerve || mode === 'closeup_focus'
          ? 1.15 + Math.sin(elapsed * 4.5) * 0.2
          : isXray
            ? 0.48
            : 0.24;
    },
    disposeExtras: () => {
      fiberTex.dispose();
      nerveTex.dispose();
    },
  };
}

/** 3D Eukaryotic Cell cutaway */
export function buildCellScene(ctx: BuildContext): SceneBuildResult {
  const root = new THREE.Group();
  const memTex = createOrganicFiberTexture('#0EA5E9', '#BAE6FD', ctx.maxAnisotropy);

  // Cutaway cell membrane hemisphere (open face toward viewer so organs shine inside)
  const membrane = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 36, 26, Math.PI * 0.12, Math.PI * 1.76, 0, Math.PI * 0.92),
    new THREE.MeshPhysicalMaterial({
      color: 0x1d70b8,
      map: memTex,
      roughness: 0.35,
      metalness: 0.05,
      clearcoat: 0.4,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  membrane.rotation.y = Math.PI * 0.5;
  root.add(membrane);

  // Inner cytoplasm glow sphere
  const cyto = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 24, 20),
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    }),
  );
  root.add(cyto);

  // Nucleus + glowing Nucleolus
  const nucleusMat = makeTranslucentBodyMat(0x0284c7, 0.78, 0.28);
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.56, 28, 22), nucleusMat);
  nucleus.position.set(-0.22, 0.18, 0.05);
  root.add(nucleus);

  const nucleolusMat = makeGlowMat(0x38f2ff, 0x06b6d4, 0.85);
  const nucleolus = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), nucleolusMat);
  nucleolus.position.set(-0.22, 0.18, 0.05);
  root.add(nucleolus);

  // Mitochondria (2 detailed glowing amber capsules with cristae ridges)
  const mitoMat = makeGlowMat(0xf59e0b, 0xd97706, 0.38);
  const mitoPositions: [number, number, number, number][] = [
    [0.72, 0.44, 0.38, 0.6],
    [0.62, -0.58, 0.24, -0.8],
  ];
  const mitos: THREE.Mesh[] = [];
  mitoPositions.forEach(([x, y, z, rz]) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.34, 8, 16), mitoMat);
    m.position.set(x, y, z);
    m.rotation.set(0.3, 0.2, rz);
    root.add(m);
    mitos.push(m);
  });

  // Vacuole (clear translucent sapphire sac)
  const vacMat = makeTranslucentBodyMat(0x2dd4bf, 0.56, 0.18);
  const vacuole = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), vacMat);
  vacuole.scale.set(1.25, 0.9, 1.0);
  vacuole.position.set(-0.62, -0.64, 0.32);
  root.add(vacuole);

  // Ribosome dots via InstancedMesh
  const riboGeo = new THREE.SphereGeometry(0.05, 10, 8);
  const riboMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.3 });
  const riboCount = 26;
  const ribos = new THREE.InstancedMesh(riboGeo, riboMat, riboCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < riboCount; i += 1) {
    const ang = (i / riboCount) * Math.PI * 2 * 2.1;
    const rad = 0.72 + (i % 4) * 0.13;
    dummy.position.set(Math.cos(ang) * rad, Math.sin(ang * 1.3) * 0.65, Math.sin(ang) * rad * 0.7);
    dummy.updateMatrix();
    ribos.setMatrixAt(i, dummy.matrix);
  }
  ribos.computeBoundingSphere();
  root.add(ribos);

  return {
    root,
    labels: [
      { text: 'MEMBRANE', position: new THREE.Vector3(1.25, 0.98, 0.1), accent: 'blue', activePhase: 0 },
      { text: 'NUCLEUS', position: new THREE.Vector3(-0.22, 0.85, 0.1), accent: 'cyan', activePhase: 1, alwaysShow: true },
      { text: 'MITOCHONDRIA', position: new THREE.Vector3(0.95, 0.45, 0.42), accent: 'amber', activePhase: 2 },
      { text: 'VACUOLE', position: new THREE.Vector3(-0.78, -0.82, 0.35), accent: 'emerald', activePhase: 3 },
    ],
    cameraShots: [
      { pos: [0.3, 0.35, 4.9], target: [0, 0, 0] },
      { pos: [-1.2, 0.65, 3.2], target: [-0.22, 0.18, 0] },
      { pos: [2.1, 0.45, 3.1], target: [0.55, 0.05, 0.25] },
      { pos: [-0.9, -0.75, 3.7], target: [-0.2, -0.25, 0.1] },
    ],
    update: (elapsed, phase, isPlaying, beatProgress = 0.5, beat) => {
      const hl = (beat?.highlightLabel || '').toLowerCase();
      const memMat = membrane.material as THREE.MeshPhysicalMaterial;
      const targetMemOp = beat ? Math.max(0.18, Math.min(0.75, beat.cutawayOpacity)) : 0.45;
      memMat.opacity = THREE.MathUtils.lerp(memMat.opacity, targetMemOp, 0.1);

      const nucActive = /nucle|dna|rna|gene|chromo|নিউক্লিয়াস|केंद्रक/.test(hl) || phase === 1;
      const mitoActive = /mito|atp|energy|power|মাইটোকন্ড্রিয়া|শক্তি|माइटो/.test(hl) || phase === 2;
      const vacActive = /vacuole|cyto|store|water|গহ্বর|রসধানী|রক্ত/.test(hl) || phase === 3;

      if (isPlaying) root.rotation.y = Math.sin(elapsed * 0.4 + beatProgress * 1.4) * 0.32;
      root.position.y = Math.sin(elapsed * 1.0) * 0.05;
      nucleolusMat.emissiveIntensity = nucActive ? 1.35 + Math.sin(elapsed * 4.5) * 0.25 : 0.38;
      nucleus.scale.setScalar(nucActive ? 1.08 + Math.sin(elapsed * 3) * 0.04 : 0.96);
      mitoMat.emissiveIntensity = mitoActive ? 1.2 + Math.sin(elapsed * 4.5) * 0.25 : 0.22;
      vacMat.opacity = vacActive ? 0.9 : 0.44;
      mitos.forEach((m, i) => {
        m.rotation.z = mitoPositions[i][3] + Math.sin(elapsed * (mitoActive ? 3.0 : 1.4) + i) * 0.1;
        m.scale.setScalar(mitoActive ? 1.12 : 1.0);
      });
    },
    disposeExtras: () => memTex.dispose(),
  };
}

/** 3D Photosynthesis Chloroplast */
export function buildPhotosynthesisScene(): SceneBuildResult {
  const root = new THREE.Group();

  // Translucent emerald chloroplast shell
  const shell = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.95, 1.8, 12, 24),
    makeTranslucentBodyMat(0x059669, 0.34, 0.3),
  );
  shell.rotation.z = Math.PI / 2;
  shell.renderOrder = 3;
  root.add(shell);

  // Stacked grana thylakoid disc towers
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x047857,
    emissiveIntensity: 0.32,
    roughness: 0.35,
  });
  [-0.78, 0, 0.78].forEach((xOff, sIdx) => {
    const stackH = sIdx === 1 ? 6 : 5;
    for (let i = 0; i < stackH; i += 1) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 20), discMat);
      disc.position.set(xOff, -0.35 + i * 0.145, 0);
      root.add(disc);
    }
  });

  // Glowing Sun orb top-left
  const sunMat = makeGlowMat(0xfbbf24, 0xf59e0b, 1.15);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), sunMat);
  sun.position.set(-2.05, 1.45, 0.25);
  root.add(sun);

  // Photon spheres traveling from Sun into chloroplast
  const photons: THREE.Mesh[] = [];
  const pMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 6; i += 1) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), pMat);
    root.add(p);
    photons.push(p);
  }

  // O2 / Glucose output cyan orbs rising right
  const outputs: THREE.Mesh[] = [];
  const oMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let i = 0; i < 6; i += 1) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), oMat);
    root.add(o);
    outputs.push(o);
  }

  return {
    root,
    labels: [
      { text: 'SUNLIGHT', position: new THREE.Vector3(-2.05, 1.98, 0.25), accent: 'amber', activePhase: 0, alwaysShow: true },
      { text: 'CHLOROPLAST', position: new THREE.Vector3(0, 1.18, 0), accent: 'emerald', activePhase: 1, alwaysShow: true },
      { text: 'CO₂ + H₂O', position: new THREE.Vector3(-1.85, -0.9, 0.15), accent: 'blue', activePhase: 2 },
      { text: 'O₂ + GLUCOSE', position: new THREE.Vector3(2.0, 0.72, 0.15), accent: 'cyan', activePhase: 3 },
    ],
    cameraShots: [
      { pos: [0, 0.7, 5.4], target: [0, 0.1, 0] },
      { pos: [-1.4, 1.1, 3.8], target: [-0.35, 0.25, 0] },
      { pos: [0.4, 0.4, 4.3], target: [0, 0, 0] },
      { pos: [1.7, 0.85, 4.2], target: [0.55, 0.1, 0] },
    ],
    update: (elapsed, phase, isPlaying, beatProgress = 0.5, beat) => {
      const mode = beat?.visualMode;
      const tBase = isPlaying ? elapsed : 1.2;
      const shellMat = shell.material as THREE.MeshPhysicalMaterial;
      shellMat.opacity = THREE.MathUtils.lerp(shellMat.opacity, beat ? Math.max(0.18, beat.cutawayOpacity * 0.65) : 0.34, 0.1);
      discMat.emissiveIntensity = mode === 'xray_cutaway' || phase === 1 || phase === 2 ? 0.88 : 0.28;
      sunMat.emissiveIntensity = mode === 'hero_reveal' || phase === 0 ? 1.55 : 0.9;
      const showPhotons = mode !== 'summary_card';
      photons.forEach((p, i) => {
        p.visible = showPhotons;
        const u = (beatProgress * 0.8 + tBase * 0.45 + i / photons.length) % 1;
        p.position.set(
          THREE.MathUtils.lerp(-1.9, -0.1, u),
          THREE.MathUtils.lerp(1.3, 0.15, u),
          0.25 + Math.sin(u * Math.PI * 2) * 0.12,
        );
        p.scale.setScalar(0.65 + Math.sin(u * Math.PI) * 0.5);
      });
      outputs.forEach((o, i) => {
        const u = (beatProgress * 0.9 + tBase * 0.35 + i / outputs.length) % 1;
        o.position.set(
          THREE.MathUtils.lerp(0.65, 2.25, u),
          THREE.MathUtils.lerp(0, 1.15, u) + Math.sin(i + tBase) * 0.12,
          Math.cos(i * 1.4) * 0.35,
        );
        o.scale.setScalar(mode === 'morph_transform' || mode === 'flow_transport' ? 1.25 : 0.9);
      });
    },
  };
}

/** 3D Textbook Safe Cellular Division (Mitosis/Meiosis schematic) */
export function buildSafeCellularScene(): SceneBuildResult {
  const root = new THREE.Group();
  const shellMat = makeTranslucentBodyMat(0x2574b8, 0.42, 0.32);

  const cellLeft = new THREE.Mesh(new THREE.SphereGeometry(0.96, 28, 22), shellMat);
  const cellRight = new THREE.Mesh(new THREE.SphereGeometry(0.96, 28, 22), shellMat);
  root.add(cellLeft, cellRight);

  const chromMatA = makeGlowMat(0x22d3ee, 0x06b6d4, 0.75);
  const chromMatB = makeGlowMat(0x0284c7, 0x0369a1, 0.55);

  const chromGroupL = new THREE.Group();
  const chromGroupR = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const barL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 6, 12), i % 2 ? chromMatA : chromMatB);
    barL.position.set(0, (i - 1.5) * 0.19, (i % 2 ? 1 : -1) * 0.08);
    barL.rotation.z = 0.25 * (i % 2 ? 1 : -1);
    chromGroupL.add(barL);

    const barR = barL.clone();
    barR.rotation.z = -barL.rotation.z;
    chromGroupR.add(barR);
  }
  root.add(chromGroupL, chromGroupR);

  return {
    root,
    labels: [
      { text: 'PARENT CELL', position: new THREE.Vector3(0, 1.32, 0), accent: 'blue', activePhase: 0 },
      { text: 'CHROMOSOMES', position: new THREE.Vector3(0, -1.15, 0.2), accent: 'cyan', activePhase: 1, alwaysShow: true },
      { text: 'SEPARATION', position: new THREE.Vector3(-0.9, 1.15, 0), accent: 'cyan', activePhase: 2 },
      { text: 'DAUGHTER CELLS', position: new THREE.Vector3(1.1, 1.15, 0), accent: 'emerald', activePhase: 3 },
    ],
    cameraShots: [
      { pos: [0, 0.4, 5.1], target: [0, 0, 0] },
      { pos: [0, 0.85, 4.3], target: [0, 0, 0] },
      { pos: [0.6, 0.35, 4.9], target: [0, 0, 0] },
      { pos: [-0.4, 0.45, 5.4], target: [0, 0, 0] },
    ],
    update: (elapsed, phase, _isPlaying, beatProgress = 0.5, beat) => {
      const mode = beat?.visualMode;
      const split =
        mode === 'hero_reveal'
          ? 0
          : mode === 'morph_transform'
            ? THREE.MathUtils.lerp(0.28, 1.18, beatProgress)
            : mode === 'compare_split' || mode === 'summary_card'
              ? 1.15
              : phase === 0
                ? 0
                : phase === 1
                  ? 0.15
                  : phase === 2
                    ? 0.68
                    : 1.08;
      cellLeft.position.x = THREE.MathUtils.lerp(cellLeft.position.x, -split, 0.1);
      cellRight.position.x = THREE.MathUtils.lerp(cellRight.position.x, split, 0.1);
      chromGroupL.position.x = THREE.MathUtils.lerp(chromGroupL.position.x, -split * 0.92, 0.1);
      chromGroupR.position.x = THREE.MathUtils.lerp(chromGroupR.position.x, split * 0.92, 0.1);
      chromMatA.emissiveIntensity = 0.65 + Math.sin(elapsed * 3.5) * 0.25;
      root.position.y = Math.sin(elapsed * 1.1) * 0.04;
    },
  };
}

/** 3D Safe Botanical Flower & Pollination */
export function buildSafeBotanicalScene(): SceneBuildResult {
  const root = new THREE.Group();

  // Stem & receptacle
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.4, 16), stemMat);
  stem.position.y = -0.95;
  root.add(stem);

  // Translucent ovary bulb
  const ovary = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 22, 18),
    makeTranslucentBodyMat(0x10b981, 0.55, 0.3),
  );
  ovary.position.y = -0.18;
  root.add(ovary);

  // Glowing ovule inside ovary
  const ovule = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), makeGlowMat(0x22d3ee, 0x0891b2, 0.8));
  ovule.position.y = -0.22;
  root.add(ovule);

  // Style tube & stigma cap
  const style = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.95, 14), makeTranslucentBodyMat(0x34d399, 0.65, 0.3));
  style.position.y = 0.52;
  root.add(style);

  const stigma = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), makeGlowMat(0x6ee7b7, 0x10b981, 0.4));
  stigma.scale.set(1.2, 0.6, 1.2);
  stigma.position.y = 1.02;
  root.add(stigma);

  // 6 soft petals arranged radially
  const petalMat = makeTranslucentBodyMat(0x38bdf8, 0.48, 0.4);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), petalMat);
    petal.scale.set(0.75, 0.18, 1.55);
    petal.position.set(Math.cos(a) * 0.72, -0.05, Math.sin(a) * 0.72);
    petal.rotation.y = -a + Math.PI / 2;
    petal.rotation.x = 0.25;
    root.add(petal);
  }

  // Animated pollen orb gliding to stigma -> ovary
  const pollen = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), makeGlowMat(0xfbbf24, 0xf59e0b, 1.1));
  root.add(pollen);

  return {
    root,
    labels: [
      { text: 'STIGMA', position: new THREE.Vector3(0.42, 1.12, 0), accent: 'emerald', activePhase: 0, alwaysShow: true },
      { text: 'POLLEN', position: new THREE.Vector3(-0.75, 1.22, 0.2), accent: 'amber', activePhase: 1 },
      { text: 'STYLE TUBE', position: new THREE.Vector3(0.48, 0.48, 0), accent: 'cyan', activePhase: 2 },
      { text: 'OVARY & OVULE', position: new THREE.Vector3(0.65, -0.25, 0.15), accent: 'cyan', activePhase: 3 },
    ],
    cameraShots: [
      { pos: [0, 0.85, 4.9], target: [0, 0.1, 0] },
      { pos: [1.5, 1.4, 3.6], target: [0, 0.55, 0] },
      { pos: [-1.4, 0.65, 3.6], target: [0, 0.2, 0] },
      { pos: [0.5, 0.15, 3.4], target: [0, -0.15, 0] },
    ],
    update: (elapsed, phase, _isPlaying, beatProgress = 0.5, beat) => {
      const mode = beat?.visualMode;
      root.rotation.y = Math.sin(elapsed * 0.4 + beatProgress * 0.9) * 0.28;
      if (mode === 'hero_reveal' || phase === 0) {
        pollen.position.set(-0.85, 1.12 + Math.sin(elapsed * 2.5) * 0.08, 0.2);
      } else if (mode === 'flow_transport' || phase === 1) {
        pollen.position.set(THREE.MathUtils.lerp(-0.85, 0, beatProgress), 1.08, 0.05);
      } else if (mode === 'xray_cutaway' || phase === 2) {
        pollen.position.set(0, THREE.MathUtils.lerp(1.0, -0.18, beatProgress), 0.08);
      } else {
        pollen.position.set(0, -0.22, 0.08);
        ovule.scale.setScalar(1.22 + Math.sin(elapsed * 4) * 0.1);
      }
    },
  };
}

/** 3D Layered Glass Nodes Flowchart (used for conceptual Bio / Humanities / Safe Flowchart) */
export function buildFlowchartScene(
  theme: Extract<DiagramTheme, 'bio_flowchart' | 'concept_flowchart' | 'bio_ecology' | 'cs_logic'>,
): SceneBuildResult {
  const root = new THREE.Group();
  const colors =
    theme === 'bio_ecology'
      ? [0x10b981, 0x06b6d4, 0x0ea5e9, 0x3b82f6]
      : theme === 'cs_logic'
        ? [0x0ea5e9, 0x6366f1, 0x06b6d4, 0x10b981]
        : [0x2563eb, 0x0ea5e9, 0x06b6d4, 0x10b981];

  const labelsText =
    theme === 'bio_ecology'
      ? ['PRODUCERS', 'CONSUMERS', 'ENERGY FLOW', 'BALANCE']
      : theme === 'cs_logic'
        ? ['INPUT', 'PROCESS', 'LOGIC UNIT', 'OUTPUT']
        : theme === 'bio_flowchart'
          ? ['STAGE 01', 'STAGE 02', 'STAGE 03', 'OUTCOME']
          : ['CONCEPT', 'PRINCIPLE', 'ANALYSIS', 'CONCLUSION'];

  const nodeMats: THREE.MeshStandardMaterial[] = [];
  const xs = [-1.95, -0.65, 0.65, 1.95];

  xs.forEach((x, i) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: colors[i],
      emissive: colors[i],
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.12,
      clearcoat: 0.65,
      transparent: true,
      opacity: 0.88,
    });
    nodeMats.push(mat);
    const block = new THREE.Mesh(
      theme === 'bio_ecology'
        ? new THREE.CylinderGeometry(0.45, 0.52, 0.5, 20)
        : new THREE.BoxGeometry(0.88, 0.68, 0.52),
      mat,
    );
    block.position.set(x, (i % 2 === 0 ? -0.15 : 0.22), 0);
    root.add(block);
  });

  // Glowing connector tube across all 4 stages
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.95, -0.15, 0),
    new THREE.Vector3(-0.65, 0.22, 0),
    new THREE.Vector3(0.65, -0.15, 0),
    new THREE.Vector3(1.95, 0.22, 0),
  ]);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(path, 36, 0.05, 12, false),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 }),
  );
  root.add(tube);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), makeGlowMat(0xffffff, 0x38bdf8, 1.2));
  root.add(orb);

  return {
    root,
    labels: xs.map((x, i) => ({
      text: labelsText[i],
      position: new THREE.Vector3(x, (i % 2 === 0 ? -0.15 : 0.22) + 0.68, 0),
      accent: i === 3 ? 'emerald' : 'cyan',
      activePhase: i,
      alwaysShow: true,
    })),
    cameraShots: [
      { pos: [-1.1, 0.75, 4.9], target: [-0.25, 0, 0] },
      { pos: [-0.2, 0.65, 4.6], target: [0, 0, 0] },
      { pos: [0.8, 0.75, 4.7], target: [0.35, 0, 0] },
      { pos: [0, 1.15, 5.4], target: [0, 0, 0] },
    ],
    update: (elapsed, phase, isPlaying, beatProgress = 0.5, beat) => {
      const mode = beat?.visualMode;
      const activeIdx = Math.min(3, Math.max(0, phase));
      nodeMats.forEach((m, i) => {
        const active = i === activeIdx || mode === 'summary_card';
        m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, active ? 0.98 : 0.14, 0.12);
      });
      const t = isPlaying
        ? Math.min(1, Math.max(0, (activeIdx + beatProgress) / 4))
        : activeIdx / 3;
      path.getPointAt(t, orb.position);
      root.rotation.y = Math.sin(elapsed * 0.35 + activeIdx * 0.5) * 0.18;
      root.position.y = Math.sin(elapsed * 1.1) * 0.04;
    },
  };
}
