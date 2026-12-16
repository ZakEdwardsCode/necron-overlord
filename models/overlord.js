// models/overlord.js — Warhammer 40,000 NECRON OVERLORD player model.
// Living-metal skeletal body built from shared Three.js primitives.
// Facing +Z, feet at y = 0, crown top ~2.85 m. Back view is the hero view (over-the-shoulder camera).
// Weapons come from models/necron-arms.js: buildSword(ctx, armL, swordMat) and buildFlayer(ctx, body).
import { buildSword, buildFlayer } from './necron-arms.js';

export const MUZZLE_LOCAL = [-0.56, 1.44, 1.36];

export function buildOverlordModel(ctx) {
  const { THREE, P, SM, addMesh, createCape, E } = ctx;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // ---------- materials (shared, created once) ----------
  const dark = SM(0x10191a, 0.97, 0.24);     // joints, under-frame, gaps
  const mid = SM(0x243a36, 0.94, 0.28);      // main necrodermis plates
  const light = SM(0x466b60, 0.9, 0.24);     // edge plates that catch the light
  const bronze = SM(0xc59b4a, 0.98, 0.18);   // bright gold trim
  const aged = SM(0x8f6c33, 0.96, 0.28);     // darker bronze
  const glow = new THREE.MeshBasicMaterial({ color: 0x8dffc0, toneMapped: false });
  const swordMat = new THREE.MeshBasicMaterial({ color: 0xbef6ff, toneMapped: false });
  const capeMat = new THREE.MeshStandardMaterial({ color: 0x07231e, metalness: 0.35, roughness: 0.7, emissive: 0x021410, emissiveIntensity: 0.8, side: THREE.DoubleSide });

  // ---------- tiny helpers ----------
  const B = (par, mat, pos, size, rot) => addMesh(par, P.box, mat, pos, rot || [0, 0, 0], size);
  const CY = (par, mat, pos, size, rot) => addMesh(par, P.cyl, mat, pos, rot || [0, 0, 0], size);
  const S = (par, mat, pos, size, rot) => addMesh(par, P.sph, mat, pos, rot || [0, 0, 0], size);
  const I = (par, mat, pos, size, rot) => addMesh(par, P.ico, mat, pos, rot || [0, 0, 0], size);
  const CO = (par, mat, pos, size, rot) => addMesh(par, P.cone, mat, pos, rot || [0, 0, 0], size);
  const G = (par, pos, size, rot) => addMesh(par, P.box, glow, pos, rot || [0, 0, 0], size);
  const GEM = (par, pos, size, rot, geo) => addMesh(par, geo || P.octa, glow, pos, rot || [0, 0, 0], size);

  // Merge static direct child meshes of a group into one mesh per material (draw-call saving).
  // Animated sub-groups (legs, armL, head, rifle, swordPivot) are merged around their own pivots.
  function mergeStatic(group) {
    const byMat = new Map();
    for (const child of [...group.children]) {
      if (!child.isMesh || child.isSprite) continue;
      child.updateMatrix();
      const src = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
      src.applyMatrix4(child.matrix);
      let list = byMat.get(child.material); if (!list) { list = []; byMat.set(child.material, list); }
      list.push(src);
      group.remove(child);
    }
    for (const [mat, geos] of byMat) {
      let total = 0; for (const g of geos) total += g.attributes.position.count;
      const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
      let o = 0;
      for (const g of geos) {
        const n = g.attributes.position.count;
        pos.set(g.attributes.position.array, o * 3);
        if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
        o += n; g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.computeBoundingSphere();
      group.add(new THREE.Mesh(out, mat));
    }
  }

  // ============================================================
  // LEGS (hip + knee groups on root, animated by the engine)
  // ============================================================
  const makeLeg = (sx) => {
    const hip = new THREE.Group(); hip.position.set(sx * 0.26, 1.04, 0); root.add(hip);
    S(hip, dark, [0, 0, 0], [0.32, 0.32, 0.34]);                                   // hip joint
    B(hip, mid, [0, -0.24, 0], [0.28, 0.5, 0.32]);                                  // thigh core
    B(hip, light, [0, -0.23, 0.155], [0.23, 0.42, 0.09]);                           // thigh front plate
    B(hip, bronze, [0, -0.04, 0.185], [0.25, 0.06, 0.08]);                          // top trim
    B(hip, bronze, [0, -0.44, 0.17], [0.25, 0.05, 0.09]);                           // lower trim
    B(hip, dark, [sx * 0.145, -0.26, 0], [0.07, 0.32, 0.24]);                        // outer plate
    G(hip, [sx * 0.185, -0.25, 0.05], [0.022, 0.22, 0.035]);                        // glow line

    const knee = new THREE.Group(); knee.position.set(0, -0.48, 0); hip.add(knee);
    S(knee, bronze, [0, 0, 0.13], [0.27, 0.27, 0.24]);                              // round gold knee cap
    CO(knee, bronze, [0, 0.03, 0.27], [0.11, 0.24, 0.11], [Math.PI / 2, 0, 0]);     // knee spike
    B(knee, light, [0, -0.24, 0], [0.25, 0.44, 0.28]);                              // greave
    B(knee, mid, [0, -0.22, 0.15], [0.2, 0.36, 0.1]);                               // shin plate
    B(knee, bronze, [0, -0.06, 0.185], [0.22, 0.05, 0.07]);                         // greave top trim
    G(knee, [0, -0.24, 0.205], [0.045, 0.24, 0.025]);                               // glowing shin bar
    B(knee, dark, [sx * 0.13, -0.3, 0], [0.06, 0.28, 0.2]);                         // calf plate
    B(knee, bronze, [0, -0.43, 0.05], [0.27, 0.055, 0.3]);                          // ankle ring
    B(knee, dark, [0, -0.47, 0.06], [0.28, 0.1, 0.42]);                             // foot
    B(knee, mid, [0, -0.43, 0.23], [0.26, 0.1, 0.2]);                               // instep
    B(knee, bronze, [sx * 0.085, -0.45, 0.36], [0.09, 0.1, 0.16]);                  // armoured toes
    B(knee, bronze, [-sx * 0.085, -0.45, 0.36], [0.09, 0.1, 0.16]);
    B(knee, mid, [0, -0.46, -0.16], [0.24, 0.1, 0.16]);                             // heel
    mergeStatic(knee); mergeStatic(hip);
    return { hip, knee };
  };
  const L = makeLeg(1), R = makeLeg(-1);

  // ============================================================
  // PELVIS + BELT + ANKH BUCKLE
  // ============================================================
  B(body, dark, [0, 1.07, 0], [0.56, 0.3, 0.4]);
  B(body, mid, [0.3, 1.08, 0], [0.14, 0.24, 0.42]);
  B(body, mid, [-0.3, 1.08, 0], [0.14, 0.24, 0.42]);
  B(body, dark, [0, 0.99, 0.11], [0.24, 0.22, 0.26]);
  B(body, bronze, [0, 1.19, 0], [0.62, 0.085, 0.44]);                                // gold belt
  B(body, aged, [0, 1.19, 0.05], [0.64, 0.028, 0.4]);
  CY(body, bronze, [0.315, 1.19, 0], [0.05, 0.2, 0.2], [0, 0, Math.PI / 2]);        // belt discs
  CY(body, bronze, [-0.315, 1.19, 0], [0.05, 0.2, 0.2], [0, 0, Math.PI / 2]);
  // ankh buckle: loop + crossbar + stem
  addMesh(body, P.torusThin, bronze, [0, 1.32, 0.235], [0, 0, 0], [0.15, 0.2, 0.12]);
  B(body, bronze, [0, 1.215, 0.24], [0.3, 0.055, 0.06]);
  B(body, bronze, [0, 1.12, 0.24], [0.07, 0.2, 0.06]);
  GEM(body, [0, 1.32, 0.26], [0.07, 0.1, 0.04]);
  G(body, [0, 1.215, 0.272], [0.12, 0.028, 0.03]);

  // ============================================================
  // TASSETS (layered armour skirt with glowing runes)
  // ============================================================
  B(body, dark, [0, 0.86, 0.23], [0.24, 0.46, 0.08], [0.07, 0, 0]);                  // front centre
  B(body, mid, [0, 0.88, 0.265], [0.19, 0.34, 0.05], [0.07, 0, 0]);
  B(body, bronze, [0, 0.64, 0.265], [0.25, 0.055, 0.08], [0.07, 0, 0]);
  G(body, [0, 0.86, 0.296], [0.035, 0.18, 0.02], [0.07, 0, 0]);
  GEM(body, [0, 0.705, 0.29], [0.06, 0.09, 0.035], [0.07, 0, 0]);
  for (const s of [-1, 1]) {
    // front side tassets
    B(body, mid, [s * 0.27, 0.89, 0.15], [0.22, 0.42, 0.08], [0.05, s * 0.3, -s * 0.14]);
    B(body, light, [s * 0.285, 0.93, 0.17], [0.16, 0.26, 0.05], [0.05, s * 0.3, -s * 0.14]);
    B(body, bronze, [s * 0.325, 0.7, 0.185], [0.22, 0.05, 0.09], [0.05, s * 0.3, -s * 0.14]);
    G(body, [s * 0.285, 0.87, 0.212], [0.028, 0.18, 0.02], [0.05, s * 0.3, -s * 0.14]);
    // side tassets
    B(body, dark, [s * 0.44, 0.9, 0], [0.09, 0.44, 0.36], [0, 0, -s * 0.18]);
    B(body, mid, [s * 0.486, 0.92, 0], [0.07, 0.32, 0.28], [0, 0, -s * 0.18]);
    B(body, bronze, [s * 0.53, 0.72, 0], [0.07, 0.05, 0.34], [0, 0, -s * 0.18]);
    G(body, [s * 0.52, 0.9, 0.1], [0.02, 0.2, 0.03], [0, 0, -s * 0.18]);
    // back tassets
    B(body, dark, [s * 0.18, 0.88, -0.22], [0.3, 0.46, 0.08], [-0.07, 0, 0]);
    B(body, mid, [s * 0.18, 0.9, -0.255], [0.22, 0.32, 0.05], [-0.07, 0, 0]);
    B(body, bronze, [s * 0.18, 0.68, -0.252], [0.3, 0.05, 0.08], [-0.07, 0, 0]);
    G(body, [s * 0.18, 0.88, -0.286], [0.03, 0.18, 0.02], [-0.07, 0, 0]);
  }

  // ============================================================
  // ABDOMEN (segmented living-metal spine)
  // ============================================================
  B(body, dark, [0, 1.36, -0.02], [0.36, 0.24, 0.32]);
  for (let i = 0; i < 3; i++) {
    const y = 1.285 + i * 0.08;
    B(body, mid, [0, y, 0.15], [0.3, 0.055, 0.1]);
    for (const s of [-1, 1]) {
      B(body, mid, [s * 0.225, y, 0.02], [0.12, 0.055, 0.26], [0, s * 0.35, -s * 0.12]);
      B(body, bronze, [s * 0.29, y, 0.0], [0.05, 0.062, 0.24], [0, s * 0.35, -s * 0.12]);
    }
  }
  G(body, [0, 1.36, -0.19], [0.05, 0.16, 0.03]);

  // ============================================================
  // CHEST (ribcage, pectoral plates, glowing core, gorget)
  // ============================================================
  I(body, mid, [0, 1.68, -0.02], [1.06, 0.84, 0.74]);                               // ribcage mass
  for (const s of [-1, 1]) {
    B(body, light, [s * 0.25, 1.79, 0.26], [0.42, 0.34, 0.16], [0.1, -s * 0.1, s * 0.06]);     // pectoral plate
    B(body, mid, [s * 0.29, 1.59, 0.22], [0.32, 0.2, 0.16], [-0.12, -s * 0.12, s * 0.1]);     // lower chest plate
    B(body, bronze, [s * 0.25, 1.975, 0.28], [0.42, 0.055, 0.16], [0.14, -s * 0.1, s * 0.06]);// gold upper trim
    B(body, bronze, [s * 0.435, 1.73, 0.22], [0.055, 0.32, 0.16], [0.1, -s * 0.25, s * 0.06]); // gold side trim
    B(body, dark, [s * 0.43, 1.64, 0.1], [0.2, 0.38, 0.3], [0, -s * 0.4, 0]);                   // flank armour
  }
  B(body, dark, [0, 1.74, 0.31], [0.18, 0.38, 0.12]);                               // sternum
  B(body, bronze, [0, 1.945, 0.34], [0.22, 0.06, 0.12]);
  B(body, bronze, [0, 1.555, 0.34], [0.22, 0.06, 0.12]);
  I(body, dark, [0, 1.73, 0.33], [0.3, 0.34, 0.2]);                                 // core housing
  I(body, glow, [0, 1.73, 0.38], [0.22, 0.26, 0.18]);                               // glowing chest core
  for (let i = 0; i < 3; i++) {                                                     // curved rib struts
    for (const s of [-1, 1]) {
      const y = 1.64 + i * 0.105;
      B(body, mid, [s * 0.2, y, 0.36], [0.22, 0.045, 0.09], [0, -s * 0.35, s * 0.32]);
      B(body, bronze, [s * 0.3, y + 0.035, 0.385], [0.09, 0.04, 0.07], [0, -s * 0.35, s * 0.32]);
    }
  }
  // gorget / high collar
  CY(body, bronze, [0, 2.02, 0.0], [0.54, 0.12, 0.5]);
  CY(body, mid, [0, 2.08, 0.0], [0.46, 0.1, 0.42]);
  for (const s of [-1, 1]) {                                                        // rising collar wings
    B(body, mid, [s * 0.27, 2.12, -0.1], [0.2, 0.4, 0.1], [0.22, s * 0.3, -s * 0.38]);
    B(body, bronze, [s * 0.31, 2.3, -0.14], [0.22, 0.05, 0.12], [0.22, s * 0.3, -s * 0.38]);
    G(body, [s * 0.29, 2.14, -0.052], [0.03, 0.2, 0.03], [0.22, s * 0.3, -s * 0.38]);
  }

  // ============================================================
  // BACK (hero view): power pack, spine vents, splayed fins, cape clasps
  // ============================================================
  B(body, dark, [0, 1.74, -0.34], [0.56, 0.62, 0.22]);
  B(body, mid, [0, 1.86, -0.44], [0.44, 0.34, 0.14], [-0.06, 0, 0]);
  B(body, light, [0, 2.07, -0.3], [0.46, 0.16, 0.24], [0.3, 0, 0]);
  B(body, bronze, [0, 2.165, -0.34], [0.5, 0.05, 0.1], [0.3, 0, 0]);
  B(body, dark, [0, 1.52, -0.36], [0.34, 0.24, 0.18]);
  B(body, bronze, [0, 1.4, -0.36], [0.38, 0.05, 0.2]);
  for (let i = 0; i < 5; i++) G(body, [0, 1.5 + i * 0.115, -0.452 - (i === 4 ? 0.03 : 0)], [0.075, 0.075, 0.05]);
  for (const s of [-1, 1]) {
    B(body, mid, [s * 0.19, 1.78, -0.46], [0.2, 0.5, 0.12], [0, -s * 0.16, 0]);      // side pods
    B(body, bronze, [s * 0.2, 2.03, -0.475], [0.22, 0.05, 0.13], [0, -s * 0.16, 0]);
    B(body, bronze, [s * 0.21, 1.55, -0.47], [0.22, 0.05, 0.13], [0, -s * 0.16, 0]);
    G(body, [s * 0.19, 1.78, -0.527], [0.045, 0.3, 0.03], [0, -s * 0.16, 0]);
    B(body, light, [s * 0.38, 2.0, -0.4], [0.1, 0.5, 0.2], [0.15, s * 0.4, -s * 0.42]); // splayed vent fins
    B(body, bronze, [s * 0.46, 2.22, -0.45], [0.11, 0.07, 0.22], [0.15, s * 0.4, -s * 0.42]);
    CO(body, bronze, [s * 0.5, 2.36, -0.48], [0.08, 0.3, 0.08], [0.2, 0, -s * 0.55]);
    // gold ankh cape clasps
    addMesh(body, P.torusThin, bronze, [s * 0.34, 2.0, -0.315], [0, 0, 0], [0.16, 0.2, 0.1]);
    B(body, bronze, [s * 0.34, 1.9, -0.315], [0.16, 0.05, 0.06]);
    B(body, bronze, [s * 0.34, 1.81, -0.315], [0.05, 0.16, 0.06]);
    GEM(body, [s * 0.34, 2.0, -0.335], [0.06, 0.08, 0.03]);
  }
  S(body, glow, [0, 2.06, -0.53], [0.2, 0.22, 0.12]);                                // rear power orb

  // ============================================================
  // SHOULDERS (layered pauldrons, gold rims, glowing inlays, spikes)
  // ============================================================
  for (const s of [-1, 1]) {
    S(body, dark, [s * 0.62, 1.9, 0.02], [0.46, 0.42, 0.46]);                       // shoulder joint
    I(body, mid, [s * 0.72, 2.03, 0], [0.56, 0.46, 0.62]);                          // main dome
    I(body, light, [s * 0.7, 2.17, 0], [0.46, 0.26, 0.52], [0, 0, -s * 0.22]);      // upper layer
    B(body, dark, [s * 0.74, 1.85, 0], [0.5, 0.13, 0.58], [0, 0, -s * 0.18]);       // lower rim
    B(body, bronze, [s * 0.76, 1.79, 0], [0.52, 0.055, 0.54], [0, 0, -s * 0.18]);   // gold lower edge
    B(body, bronze, [s * 0.96, 2.0, 0], [0.065, 0.28, 0.46], [0, 0, -s * 0.12]);    // gold outer band
    B(body, bronze, [s * 0.69, 2.29, 0], [0.15, 0.07, 0.46], [0, 0, -s * 0.2]);     // gold top crest
    B(body, bronze, [s * 0.72, 2.02, 0.31], [0.4, 0.07, 0.08], [0.22, -s * 0.35, -s * 0.2]);  // front rim
    B(body, bronze, [s * 0.72, 2.02, -0.31], [0.4, 0.07, 0.08], [-0.22, s * 0.35, -s * 0.2]);  // back rim
    B(body, dark, [s * 0.72, 2.0, 0.29], [0.2, 0.28, 0.06], [0.1, -s * 0.2, -s * 0.15]);       // inlay frame
    I(body, glow, [s * 0.72, 2.0, 0.325], [0.1, 0.19, 0.06], [0.1, -s * 0.2, -s * 0.15]);      // glowing inlay
    G(body, [s * 0.75, 1.98, -0.305], [0.08, 0.24, 0.03], [-0.1, s * 0.2, -s * 0.15]);         // back glow slit
    CO(body, bronze, [s * 0.95, 2.33, -0.04], [0.12, 0.58, 0.12], [0.16, 0, -s * 0.8]);        // big spike
    CO(body, aged, [s * 0.86, 2.29, -0.24], [0.09, 0.46, 0.09], [-0.35, 0, -s * 0.62]);        // rear spike
  }

  // ============================================================
  // RIGHT ARM (gauss flayer side, local -X; hand grips the rifle)
  // ============================================================
  B(body, mid, [-0.72, 1.66, 0.1], [0.24, 0.52, 0.26], [-0.62, 0, 0.18]);           // upper arm
  B(body, light, [-0.74, 1.72, 0.2], [0.2, 0.3, 0.09], [-0.62, 0, 0.18]);           // bicep plate
  B(body, bronze, [-0.69, 1.5, 0.2], [0.26, 0.055, 0.26], [-0.62, 0, 0.18]);        // gold band
  S(body, bronze, [-0.68, 1.46, 0.28], [0.27, 0.27, 0.27]);                          // elbow
  CO(body, bronze, [-0.68, 1.5, 0.14], [0.08, 0.24, 0.08], [-1.75, 0, 0]);          // elbow spike
  B(body, light, [-0.62, 1.43, 0.34], [0.22, 0.44, 0.24], [-1.0, 0, 0.12]);         // forearm
  B(body, dark, [-0.6, 1.42, 0.41], [0.25, 0.1, 0.27], [-1.0, 0, 0.12]);            // bracer
  B(body, bronze, [-0.63, 1.43, 0.3], [0.245, 0.05, 0.255], [-1.0, 0, 0.12]);       // wrist trim
  S(body, dark, [-0.58, 1.41, 0.44], [0.22, 0.24, 0.26]);                            // hand
  B(body, light, [-0.58, 1.475, 0.44], [0.18, 0.05, 0.18]);                         // knuckle plate
  B(body, dark, [-0.58, 1.36, 0.47], [0.2, 0.12, 0.09]);                            // fingers
  B(body, dark, [-0.58, 1.35, 0.38], [0.2, 0.1, 0.08]);

  // ============================================================
  // LEFT ARM (sword arm, animated as a group from the shoulder)
  // ============================================================
  const armL = new THREE.Group(); armL.position.set(0.74, 1.86, 0.06); body.add(armL);
  S(armL, dark, [0, 0, 0], [0.32, 0.32, 0.34]);                                     // shoulder joint
  B(armL, mid, [0.02, -0.24, 0.06], [0.24, 0.54, 0.26], [-0.5, 0, -0.08]);         // upper arm
  B(armL, light, [0.04, -0.2, 0.15], [0.2, 0.32, 0.08], [-0.5, 0, -0.08]);         // bicep plate
  B(armL, bronze, [-0.01, -0.38, 0.12], [0.26, 0.055, 0.26], [-0.5, 0, -0.08]);    // gold band
  S(armL, bronze, [-0.02, -0.42, 0.24], [0.27, 0.27, 0.27]);                         // elbow
  CO(armL, bronze, [0.04, -0.32, 0.1], [0.08, 0.28, 0.08], [-0.7, 0, 0]);          // elbow spike
  B(armL, light, [-0.1, -0.47, 0.4], [0.22, 0.46, 0.24], [-1.0, 0, -0.08]);        // forearm
  B(armL, dark, [-0.14, -0.51, 0.48], [0.25, 0.1, 0.26], [-1.0, 0, -0.08]);        // bracer
  B(armL, bronze, [-0.155, -0.525, 0.54], [0.25, 0.05, 0.26], [-1.0, 0, -0.08]);   // wrist trim
  S(armL, dark, [-0.16, -0.5, 0.58], [0.23, 0.23, 0.25]);                           // hand (grip)
  B(armL, dark, [-0.16, -0.56, 0.61], [0.19, 0.1, 0.1]);                           // fingers
  B(armL, dark, [-0.16, -0.45, 0.62], [0.19, 0.08, 0.1]);
  B(armL, light, [-0.16, -0.42, 0.58], [0.16, 0.05, 0.16]);                        // knuckles

  // ---------- weapons from the weapon sub-agent ----------
  const swordPivot = buildSword(ctx, armL, swordMat);
  const rifle = buildFlayer(ctx, body);
  mergeStatic(swordPivot); mergeStatic(armL); mergeStatic(rifle);

  // ============================================================
  // HEAD (skull face, glowing eyes, teeth, crown/headdress)
  // ============================================================
  const head = new THREE.Group(); head.position.set(0, 2.2, 0.02); body.add(head);
  I(head, mid, [0, 0.04, -0.04], [0.46, 0.46, 0.46]);                               // cranium
  B(head, light, [0, 0.155, 0.16], [0.4, 0.13, 0.2], [0.25, 0, 0]);                 // forehead plate
  B(head, bronze, [0, 0.125, 0.265], [0.46, 0.055, 0.1], [0.15, 0, 0]);             // gold brow bar
  B(head, mid, [0, -0.04, 0.18], [0.36, 0.3, 0.16]);                                // face plate
  B(head, bronze, [0, 0.0, 0.275], [0.045, 0.1, 0.05]);                             // nose bridge ridge
  B(head, dark, [0, -0.165, 0.23], [0.28, 0.1, 0.1]);                               // mouth recess
  for (let i = 0; i < 5; i++) B(head, light, [-0.08 + i * 0.04, -0.16, 0.288], [0.022, 0.115, 0.035]); // teeth
  B(head, mid, [0, -0.24, 0.19], [0.24, 0.085, 0.14]);                              // chin
  B(head, bronze, [0, -0.275, 0.245], [0.2, 0.035, 0.06]);                          // chin trim
  B(head, bronze, [0, 0.06, -0.25], [0.1, 0.34, 0.08]);                             // rear skull spine
  G(head, [0, 0.06, -0.3], [0.055, 0.2, 0.03]);
  for (const s of [-1, 1]) {
    B(head, light, [s * 0.17, -0.05, 0.19], [0.12, 0.22, 0.18], [0, -s * 0.3, s * 0.08]);   // cheekbone
    B(head, mid, [s * 0.24, -0.03, 0.04], [0.07, 0.3, 0.3], [0, 0, s * 0.06]);             // cheek guard
    B(head, bronze, [s * 0.235, 0.1, 0.08], [0.06, 0.14, 0.22]);                            // gold temple plate
    B(head, dark, [s * 0.1, 0.045, 0.27], [0.135, 0.105, 0.06], [0, 0, s * 0.16]);          // eye socket
    G(head, [s * 0.1, 0.04, 0.3], [0.105, 0.05, 0.028], [0, 0, s * 0.16]);                  // glowing eye slit
  }
  // ---- phaeron crown ----
  B(head, bronze, [0, 0.25, -0.02], [0.5, 0.075, 0.46]);                            // circlet
  B(head, aged, [0, 0.3, -0.02], [0.42, 0.06, 0.4]);
  GEM(head, [0, 0.26, 0.238], [0.1, 0.16, 0.07]);                                   // forehead gem
  B(head, mid, [0, 0.5, -0.08], [0.11, 0.46, 0.34], [0.25, 0, 0]);                  // central crest
  B(head, bronze, [0, 0.52, 0.11], [0.075, 0.44, 0.07], [0.25, 0, 0]);              // crest gold spine
  GEM(head, [0, 0.62, 0.18], [0.12, 0.2, 0.06], [0.25, 0, 0]);                      // crest gem
  CO(head, bronze, [0, 0.8, -0.16], [0.09, 0.34, 0.09], [0.3, 0, 0]);               // crest tip
  for (const s of [-1, 1]) {
    CO(head, bronze, [s * 0.2, 0.5, -0.08], [0.11, 0.6, 0.13], [-0.08, 0, -s * 0.36]);// tall crown prong
    CO(head, bronze, [s * 0.35, 0.34, -0.1], [0.09, 0.5, 0.11], [-0.05, 0, -s * 0.98]);// flared side prong
    CO(head, aged, [s * 0.28, 0.3, -0.32], [0.08, 0.48, 0.1], [-0.8, 0, -s * 0.5]);   // swept-back prong
    B(head, mid, [s * 0.19, 0.33, -0.05], [0.16, 0.2, 0.08], [0, 0, -s * 0.32]);      // crown base plate
    B(head, bronze, [s * 0.22, 0.42, -0.05], [0.17, 0.045, 0.1], [0, 0, -s * 0.32]);  // crown gold edge
    B(head, mid, [s * 0.26, 0.13, -0.04], [0.07, 0.3, 0.24], [0.06, -s * 0.15, s * 0.24]);  // cheek guard sweep
    B(head, bronze, [s * 0.3, -0.02, -0.04], [0.075, 0.05, 0.25], [0.06, -s * 0.15, s * 0.24]);
  }

  mergeStatic(head); mergeStatic(body);

  // ---------- cape ----------
  const cape = createCape({ segX: 6, segY: 11, widthTop: 1.0, widthBottom: 1.45, length: 1.9, anchorY: 1.98, originZ: -0.36, mat: capeMat, phase: 0.8 });
  body.add(cape.mesh);

  // ---------- chest core sprite ----------
  const coreMat = new THREE.SpriteMaterial({ map: E.glowTex, color: 0x8dffc0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const core = new THREE.Sprite(coreMat); core.position.set(0, 1.73, 0.47); core.scale.set(1.0, 1.0, 1); body.add(core);

  // ---------- muzzle flash sprite (engine fires it) ----------
  const muzzleMat = new THREE.SpriteMaterial({ map: E.glowTex, color: 0xb6ffd6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const muzzle = new THREE.Sprite(muzzleMat); muzzle.position.set(MUZZLE_LOCAL[0], MUZZLE_LOCAL[1], MUZZLE_LOCAL[2]); muzzle.scale.set(0.2, 0.2, 1); body.add(muzzle);

  // ---------- phase shield ----------
  const shieldMat = new THREE.MeshBasicMaterial({ color: 0x8effd0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 10), shieldMat); shield.position.y = 1.2; shield.visible = false; root.add(shield);

  // ---------- soft contact shadow ----------
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.92, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.48, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.022; blob.renderOrder = 1; root.add(blob);

  root.visible = true;
  E.scene.add(root);

  return {
    root, body, head, rifle, muzzle, muzzleMat, cape, shield, shieldMat, core, coreMat, blob,
    armL, swordPivot, swordMat, glowMats: [glow, coreMat],
    legL: L.hip, legR: R.hip, kneeL: L.knee, kneeR: R.knee, coreGlowMat: glow,
  };
}
