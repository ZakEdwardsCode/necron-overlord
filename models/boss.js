// models/boss.js — CHAOS WARLORD boss model (Abaddon the Despoiler style) for the Warhammer 40,000 swarm shooter.
// Built from shared Three.js primitives in local model space: model faces +Z, feet at y = 0, total height ~5.6 m.
// Returns the E.boss record consumed by engine.updateBossVisual() in world3d.js:
//   { root, body, head, cape, core, coreMat, blob, glowMat, legL, legR, kneeL, kneeR }
export function buildBossModel(ctx) {
  const THREE = ctx.THREE, P = ctx.P, SM = ctx.SM, addMesh = ctx.addMesh, createCape = ctx.createCape, E = ctx.E;

  const root = new THREE.Group(); root.visible = false; E.scene.add(root);
  const body = new THREE.Group(); root.add(body);

  // ---------- materials ----------
  const black = SM(0x23262b, 0.84, 0.36);
  const blackMid = SM(0x31363d, 0.86, 0.32);
  const blackHi = SM(0x434a54, 0.88, 0.28);
  const joint = SM(0x131518, 0.5, 0.6);
  const gold = SM(0xc79b4c, 0.96, 0.22);
  const goldDark = SM(0x8e6a33, 0.93, 0.3);
  const steel = SM(0x808891, 0.95, 0.26);
  const darkSteel = SM(0x383d44, 0.92, 0.34);
  const skin = SM(0xbfa48e, 0.12, 0.62);
  const skinDark = SM(0x96796a, 0.15, 0.66);
  const scarMat = SM(0x7d463c, 0.15, 0.7);
  const hairMat = SM(0x1c1511, 0.2, 0.78);
  const bone = SM(0xd6c3a0, 0.22, 0.52);
  const cloth = SM(0x4d1116, 0.25, 0.72);
  const glow = new THREE.MeshBasicMaterial({ color: 0xff8a3d, toneMapped: false });
  const capeMat = new THREE.MeshStandardMaterial({ color: 0x2c0b0e, metalness: 0.25, roughness: 0.76, emissive: 0x1c0406, emissiveIntensity: 0.85, side: THREE.DoubleSide });

  // Helper: add a mesh to parent (default: body).
  const M = (geo, mat, pos, rot, scale, parent) => addMesh(parent || body, geo, mat, pos, rot, scale);

  // 8-point Chaos star in the XY plane, facing +Z, with a glowing centre.
  function star8(x, y, z, r, mat, parent) {
    const p = parent || body;
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 4, len = k % 2 === 0 ? 2 * r : 1.5 * r;
      M(P.box, mat, [x, y, z], [0, 0, -a], [r * 0.3, len, 0.09], p);
    }
    M(P.octa, glow, [x, y, z + 0.05], [0, 0, 0], [r * 0.55, r * 0.55, 0.1], p);
  }

  // Small trophy skull with dark eye sockets, nose hole and jaw.
  function skull(x, y, z, s, parent, rot) {
    const p = parent || body, r = rot || [0, 0, 0];
    M(P.sph, bone, [x, y, z], r, [s, s * 1.08, s * 0.95], p);
    M(P.box, joint, [x - s * 0.2, y + s * 0.02, z + s * 0.4], r, [s * 0.23, s * 0.26, s * 0.16], p);
    M(P.box, joint, [x + s * 0.2, y + s * 0.02, z + s * 0.4], r, [s * 0.23, s * 0.26, s * 0.16], p);
    M(P.box, joint, [x, y - s * 0.16, z + s * 0.43], r, [s * 0.1, s * 0.16, s * 0.1], p);
    M(P.box, bone, [x, y - s * 0.4, z + s * 0.28], r, [s * 0.44, s * 0.28, s * 0.36], p);
  }

  // ============================================================
  // LEGS (hip groups on root; knees are child groups)
  // ============================================================
  function makeLeg(sx) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.58, 1.6, 0); root.add(hip);
    M(P.capsule, joint, [0, -0.36, 0], [0, 0, 0], [1.0, 0.95, 1.0], hip);
    // hip tasset plates
    M(P.box, black, [sx * 0.12, -0.02, 0.34], [0.12, 0, -sx * 0.1], [0.64, 0.5, 0.16], hip);
    M(P.box, gold, [sx * 0.12, -0.27, 0.37], [0.12, 0, -sx * 0.1], [0.66, 0.09, 0.17], hip);
    M(P.box, glow, [sx * 0.12, -0.06, 0.43], [0.12, 0, 0], [0.2, 0.06, 0.04], hip);
    M(P.box, black, [sx * 0.42, -0.06, 0.02], [0, 0, -sx * 0.16], [0.2, 0.56, 0.74], hip);
    M(P.box, gold, [sx * 0.47, -0.34, 0.02], [0, 0, -sx * 0.16], [0.22, 0.08, 0.76], hip);
    // thigh
    M(P.box, black, [0, -0.38, 0.02], [0.04, 0, 0], [0.72, 0.74, 0.78], hip);
    M(P.ico, blackMid, [0, -0.32, 0.16], [0.05, 0, 0], [0.74, 0.68, 0.68], hip);
    M(P.box, gold, [sx * 0.37, -0.38, 0.02], [0, 0, 0], [0.07, 0.62, 0.58], hip);
    M(P.box, goldDark, [0, -0.66, 0.06], [0, 0, 0], [0.8, 0.13, 0.84], hip);
    M(P.box, glow, [sx * 0.2, -0.48, 0.42], [0.05, 0, 0], [0.06, 0.24, 0.04], hip);
    // knee
    const knee = new THREE.Group(); knee.position.set(0, -0.8, 0); hip.add(knee);
    M(P.sph, joint, [0, 0, 0.02], [0, 0, 0], [0.46, 0.44, 0.46], knee);
    M(P.ico, gold, [0, -0.01, 0.3], [0, 0, 0], [0.64, 0.6, 0.44], knee);
    M(P.box, black, [0, -0.02, 0.43], [0.05, 0, 0], [0.44, 0.38, 0.2], knee);
    M(P.cone, gold, [0, 0.06, 0.58], [Math.PI / 2, 0, 0], [0.22, 0.44, 0.22], knee);
    M(P.box, glow, [0, -0.12, 0.54], [0, 0, 0], [0.16, 0.05, 0.04], knee);
    // greave / shin
    M(P.capsule, joint, [0, -0.34, 0], [0, 0, 0], [1.05, 0.82, 1.05], knee);
    M(P.box, black, [0, -0.3, 0.02], [0, 0, 0], [0.68, 0.66, 0.74], knee);
    M(P.ico, blackMid, [0, -0.3, 0.22], [0, 0, 0], [0.62, 0.64, 0.54], knee);
    M(P.box, gold, [sx * 0.33, -0.3, 0.02], [0, 0, 0], [0.07, 0.56, 0.62], knee);
    M(P.box, blackHi, [0, -0.3, 0.4], [0.06, 0, 0], [0.44, 0.54, 0.12], knee);
    M(P.box, goldDark, [0, -0.58, 0.02], [0, 0, 0], [0.72, 0.1, 0.78], knee);
    for (const gx of [-0.12, 0.12]) M(P.box, glow, [gx, -0.32, 0.47], [0.06, 0, 0], [0.07, 0.26, 0.04], knee);
    // foot (bottom rests at y = 0)
    M(P.box, black, [0, -0.62, 0.2], [0, 0, 0], [0.78, 0.36, 1.3], knee);
    M(P.box, blackMid, [0, -0.58, 0.76], [0.06, 0, 0], [0.74, 0.3, 0.34], knee);
    M(P.box, gold, [0, -0.5, 0.88], [0.1, 0, 0], [0.72, 0.1, 0.16], knee);
    M(P.box, black, [0, -0.62, -0.38], [0, 0, 0], [0.66, 0.3, 0.34], knee);
    for (const cx of [-0.25, 0, 0.25]) {
      M(P.cone, steel, [cx, -0.66, 0.98], [Math.PI / 2, 0, 0], [0.2, 0.42, 0.2], knee);
    }
    M(P.cone, steel, [sx * 0.4, -0.5, 0.12], [0, 0, -sx * 1.1], [0.16, 0.4, 0.16], knee);
    return { hip, knee };
  }

  // ============================================================
  // PELVIS, BELT, TASSETS, LOINCLOTH
  // ============================================================
  M(P.box, joint, [0, 1.74, 0], [0, 0, 0], [1.02, 0.56, 0.82]);
  M(P.ico, black, [0, 1.8, 0.2], [0, 0, 0], [0.94, 0.62, 0.74]);
  M(P.box, black, [0, 1.74, 0.42], [0.08, 0, 0], [0.5, 0.5, 0.24]);
  M(P.box, gold, [0, 1.98, 0.47], [0.08, 0, 0], [0.54, 0.09, 0.12]);
  // crimson tattered loincloth with gold hem
  M(P.box, cloth, [0, 1.36, 0.47], [0.05, 0, 0], [0.46, 1.14, 0.07]);
  M(P.box, cloth, [0.08, 1.2, 0.51], [0.05, 0, 0.04], [0.28, 0.82, 0.05]);
  M(P.box, gold, [0, 0.81, 0.53], [0.05, 0, 0], [0.42, 0.08, 0.06]);
  // huge belt
  M(P.box, black, [0, 2.0, 0], [0, 0, 0], [1.64, 0.28, 1.1]);
  M(P.box, blackMid, [0, 2.02, 0.46], [0, 0, 0], [1.02, 0.3, 0.26]);
  M(P.box, gold, [0, 2.16, 0], [0, 0, 0], [1.72, 0.1, 1.16]);
  M(P.box, gold, [0, 1.86, 0], [0, 0, 0], [1.68, 0.07, 1.12]);
  // buckle: gold ring + chaos star
  M(P.torus, gold, [0, 2.0, 0.62], [0, 0, 0], [0.64, 0.64, 0.38]);
  star8(0, 2.0, 0.66, 0.24, goldDark, body);
  // tassets
  for (const s of [-1, 1]) {
    M(P.box, black, [s * 0.44, 1.6, 0.48], [0.12, 0, -s * 0.06], [0.5, 0.6, 0.16]);
    M(P.box, gold, [s * 0.44, 1.31, 0.51], [0.12, 0, -s * 0.06], [0.52, 0.08, 0.17]);
    M(P.box, goldDark, [s * 0.44, 1.62, 0.57], [0.12, 0, -s * 0.06], [0.2, 0.08, 0.05]);
    M(P.box, glow, [s * 0.44, 1.62, 0.58], [0.12, 0, 0], [0.08, 0.26, 0.04]);
    M(P.box, black, [s * 0.86, 1.66, 0.02], [0, 0, -s * 0.18], [0.2, 0.68, 0.8]);
    M(P.box, gold, [s * 0.93, 1.33, 0.02], [0, 0, -s * 0.18], [0.21, 0.08, 0.82]);
    M(P.box, glow, [s * 0.96, 1.66, 0.02], [0, 0, -s * 0.18], [0.04, 0.32, 0.1]);
  }
  // trophy skull + chain link on the belt
  skull(0.64, 1.84, 0.52, 0.3, body, [0.2, 0.1, 0]);
  M(P.torusThin, goldDark, [-0.66, 1.84, 0.52], [0.1, 0.2, 0.3], [0.36, 0.5, 0.3]);
  M(P.torusThin, goldDark, [-0.76, 1.62, 0.5], [0.2, -0.2, -0.2], [0.3, 0.44, 0.26]);

  // ============================================================
  // TORSO — segmented abdomen, rib plates, chest, star, gorget
  // ============================================================
  M(P.cyl, joint, [0, 2.5, 0], [0, 0, 0], [1.12, 0.9, 0.88]);
  for (let i = 0; i < 3; i++) {
    const y = 2.26 + i * 0.19, w = 1.04 - i * 0.04;
    M(P.box, black, [0, y, 0.34], [0.12, 0, 0], [w, 0.17, 0.26]);
    M(P.box, goldDark, [0, y - 0.07, 0.4], [0.12, 0, 0], [w * 0.86, 0.035, 0.1]);
  }
  for (const s of [-1, 1]) {
    M(P.box, blackMid, [s * 0.57, 2.52, 0.2], [0.05, -s * 0.25, -s * 0.1], [0.2, 0.58, 0.64]);
    M(P.box, gold, [s * 0.64, 2.3, 0.22], [0.05, -s * 0.25, -s * 0.1], [0.16, 0.07, 0.62]);
    M(P.box, blackMid, [s * 0.6, 2.76, 0.14], [0.05, -s * 0.25, -s * 0.1], [0.2, 0.3, 0.6]);
  }
  // main torso mass
  M(P.ico, black, [0, 3.08, -0.02], [0, 0, 0], [2.25, 1.62, 1.52]);
  M(P.ico, blackMid, [0, 3.2, 0.34], [0.08, 0, 0], [1.72, 1.1, 0.86]);
  M(P.capsule, joint, [0, 3.68, -0.06], [0, 0, 0], [1.12, 0.62, 1.02]);
  // pectoral plates
  for (const s of [-1, 1]) {
    M(P.ico, blackHi, [s * 0.5, 3.26, 0.56], [0.1, s * 0.18, -s * 0.14], [0.94, 0.86, 0.48]);
    M(P.box, gold, [s * 0.5, 2.9, 0.66], [0.22, 0, -s * 0.26], [0.88, 0.11, 0.16]);
    M(P.box, goldDark, [s * 0.86, 3.42, 0.36], [0.05, s * 0.35, s * 0.3], [0.12, 0.5, 0.14]);
    M(P.box, glow, [s * 0.8, 3.12, 0.56], [0.05, s * 0.3, -s * 0.12], [0.06, 0.26, 0.05]);
    // collar cables
    M(P.capsule, joint, [s * 0.36, 3.68, 0.46], [0.25, 0, s * 0.45], [0.34, 0.52, 0.34]);
    M(P.cyl, darkSteel, [s * 0.32, 3.78, 0.44], [0.4, 0, s * 0.4], [0.14, 0.16, 0.14]);
  }
  M(P.box, gold, [0, 3.56, 0.58], [0.08, 0, 0], [0.98, 0.1, 0.16]);
  M(P.box, goldDark, [0, 2.86, 0.62], [0.18, 0, 0], [0.7, 0.09, 0.14]);
  // big gold ring + 8-point Chaos star on the chest
  M(P.torus, goldDark, [0, 3.12, 0.8], [0, 0, 0], [0.88, 0.88, 0.34]);
  star8(0, 3.12, 0.86, 0.36, gold, body);
  // high gorget behind the head
  M(P.box, black, [0, 3.92, -0.34], [0.24, 0, 0], [1.36, 0.72, 0.42]);
  M(P.box, blackMid, [0, 3.94, -0.16], [0.24, 0, 0], [1.02, 0.56, 0.2]);
  M(P.box, gold, [0, 4.27, -0.42], [0.24, 0, 0], [1.4, 0.1, 0.46]);
  for (const s of [-1, 1]) {
    M(P.box, black, [s * 0.78, 4.06, -0.2], [0.18, s * 0.35, -s * 0.3], [0.38, 0.82, 0.34]);
    M(P.box, gold, [s * 0.86, 4.44, -0.25], [0.18, s * 0.35, -s * 0.3], [0.4, 0.09, 0.36]);
    M(P.box, glow, [s * 0.74, 4.04, -0.02], [0.18, s * 0.35, -s * 0.3], [0.05, 0.36, 0.04]);
  }
  // backpack + vents
  M(P.box, black, [0, 3.34, -0.72], [0.06, 0, 0], [1.56, 1.2, 0.6]);
  M(P.ico, blackMid, [0, 3.42, -0.86], [0.06, 0, 0], [1.3, 1.0, 0.62]);
  M(P.box, gold, [0, 3.92, -0.76], [0.06, 0, 0], [1.62, 0.09, 0.64]);
  for (const s of [-1, 1]) {
    M(P.cyl, darkSteel, [s * 0.46, 4.04, -0.8], [-0.24, 0, 0], [0.26, 0.62, 0.26]);
    M(P.cyl, steel, [s * 0.46, 4.34, -0.88], [-0.24, 0, 0], [0.3, 0.14, 0.3]);
    M(P.box, glow, [s * 0.46, 4.42, -0.92], [-0.24, 0, 0], [0.18, 0.05, 0.18]);
    M(P.box, glow, [s * 0.36, 3.2, -1.06], [0.06, 0, 0], [0.18, 0.36, 0.06]);
    M(P.box, blackMid, [s * 0.62, 3.18, -0.95], [0.06, -s * 0.2, 0], [0.24, 0.62, 0.3]);
  }
  // trophy rack across the back with spikes and skulls
  M(P.cyl, goldDark, [0, 3.98, -0.98], [0, 0, Math.PI / 2], [0.08, 2.1, 0.08]);
  for (const x of [-0.86, -0.42, 0, 0.42, 0.86]) M(P.cone, goldDark, [x, 4.16, -1.0], [0.05, 0, 0], [0.08, 0.56, 0.08]);
  skull(-0.66, 4.0, -1.08, 0.26, body, [0, Math.PI, 0]);
  skull(0.66, 4.0, -1.08, 0.26, body, [0, Math.PI, 0]);

  // ============================================================
  // PAULDRONS — huge layered black-gold shoulder plates with emblems and spikes
  // ============================================================
  for (const s of [-1, 1]) {
    M(P.sph, joint, [s * 1.25, 3.42, 0], [0, 0, 0], [1.0, 0.94, 1.0]);
    M(P.torus, gold, [s * 1.62, 3.36, 0], [Math.PI / 2, 0, 0], [1.68, 1.68, 0.8]);
    M(P.sph, black, [s * 1.66, 3.56, 0], [0, 0, -s * 0.12], [1.7, 1.3, 1.64]);
    M(P.sph, blackMid, [s * 1.7, 3.74, 0.02], [0, 0, -s * 0.14], [1.44, 1.06, 1.4]);
    M(P.sph, blackHi, [s * 1.7, 3.92, 0.02], [0, 0, -s * 0.16], [1.0, 0.56, 1.04]);
    M(P.torus, gold, [s * 2.16, 3.62, 0], [0, Math.PI / 2, 0], [1.36, 1.36, 0.7]);
    // gold edge plates wrapping the front of the pauldron
    M(P.box, gold, [s * 1.66, 3.5, 0.68], [-0.25, 0, -s * 0.3], [1.2, 0.11, 0.16]);
    M(P.box, gold, [s * 1.66, 3.86, 0.56], [0.55, 0, -s * 0.3], [1.0, 0.1, 0.16]);
    M(P.box, goldDark, [s * 1.48, 3.16, 0.5], [-0.55, 0, -s * 0.2], [0.92, 0.1, 0.14]);
    // gold 8-point star emblem on the front
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 4;
      M(P.box, gold, [s * 1.68, 3.7, 0.75], [0, 0, -a], [0.15, k % 2 === 0 ? 0.82 : 0.62, 0.1]);
    }
    M(P.octa, glow, [s * 1.68, 3.7, 0.81], [0, 0, 0], [0.2, 0.2, 0.08]);
    // glowing rune strip
    M(P.box, glow, [s * 1.98, 3.74, 0.5], [0.05, -s * 0.55, -s * 0.25], [0.07, 0.36, 0.05]);
    // top spikes
    M(P.cone, goldDark, [s * 1.95, 4.2, 0], [0, 0, -s * 0.5], [0.3, 1.05, 0.3]);
    M(P.cone, steel, [s * 2.3, 3.98, -0.3], [-0.25, 0, -s * 0.95], [0.22, 0.8, 0.22]);
    M(P.cone, gold, [s * 2.3, 4.12, 0.16], [0.2, 0, -s * 0.95], [0.2, 0.66, 0.2]);
  }
  // extra horn cluster and chains on the +X pauldron
  M(P.cone, goldDark, [2.34, 4.22, -0.42], [-0.3, 0, -0.9], [0.24, 0.95, 0.24]);
  M(P.cone, goldDark, [2.36, 4.18, 0.12], [0.25, 0, -1.0], [0.2, 0.8, 0.2]);
  M(P.cone, goldDark, [2.06, 4.28, 0.46], [0.55, 0, -0.5], [0.2, 0.7, 0.2]);
  for (let i = 0; i < 4; i++) M(P.torusThin, goldDark, [2.18 + (i % 2 ? 0.035 : -0.035), 3.28 - i * 0.22, 0.46], [0.1, 0.4, 0.25 * (i % 2 ? 1 : -1)], [0.24, 0.32, 0.16]);
  // trophy skulls on the -X pauldron
  skull(-1.8, 3.94, 0.64, 0.26, body, [0, 0.2, -0.15]);
  skull(-2.16, 3.7, 0.34, 0.24, body, [0, 0.9, 0.2]);

  // ============================================================
  // ARMS — upper arms, elbow rings, forearm gauntlets, fists
  // ============================================================
  for (const s of [-1, 1]) {
    M(P.capsule, joint, [s * 1.5, 2.96, 0.04], [0.18, 0, s * 0.1], [1.05, 1.06, 1.05]);
    M(P.box, black, [s * 1.54, 2.96, 0.04], [0.18, 0, s * 0.14], [0.7, 0.86, 0.78]);
    M(P.ico, blackMid, [s * 1.7, 3.0, 0.06], [0.18, 0, s * 0.2], [0.5, 0.84, 0.62]);
    M(P.box, gold, [s * 1.62, 2.5, 0.08], [0.18, 0, s * 0.14], [0.78, 0.1, 0.82]);
    M(P.box, glow, [s * 1.88, 2.92, 0.2], [0.18, 0, s * 0.14], [0.05, 0.32, 0.05]);
    // elbow ring + spike
    M(P.ico, gold, [s * 1.6, 2.4, 0.14], [0.3, 0, 0], [0.6, 0.56, 0.6]);
    M(P.cone, steel, [s * 1.66, 2.42, -0.16], [-1.2, 0, -s * 0.4], [0.2, 0.56, 0.2]);
    M(P.sph, joint, [s * 1.56, 2.38, 0.16], [0, 0, 0], [0.46, 0.44, 0.46]);
    // forearm angled forward to the wrist
    M(P.capsule, joint, [s * 1.46, 2.2, 0.52], [-0.95, 0, s * 0.18], [1.15, 1.02, 1.15]);
    M(P.box, blackMid, [s * 1.46, 2.18, 0.52], [-0.95, 0, s * 0.18], [0.8, 0.96, 0.84]);
    M(P.ico, black, [s * 1.46, 2.3, 0.46], [-0.95, 0, s * 0.18], [0.84, 0.62, 0.94]);
    M(P.box, gold, [s * 1.42, 2.0, 0.84], [-0.95, 0, s * 0.18], [0.88, 0.11, 0.92]);
    M(P.box, glow, [s * 1.87, 2.18, 0.62], [-0.95, 0, s * 0.18], [0.05, 0.3, 0.05]);
    // giant gauntlet fist
    M(P.ico, black, [s * 1.36, 1.88, 1.02], [0, 0, 0], [0.64, 0.6, 0.66]);
    M(P.box, blackMid, [s * 1.36, 1.94, 1.16], [-0.5, 0, 0], [0.56, 0.44, 0.34]);
    M(P.box, gold, [s * 1.36, 2.04, 1.06], [-0.7, 0, 0], [0.62, 0.1, 0.44]);
    for (let f = 0; f < 3; f++) M(P.box, darkSteel, [s * (1.2 + f * 0.16), 1.75, 1.26], [-0.3, 0, 0], [0.12, 0.24, 0.22]);
  }

  // ============================================================
  // TALON OF HORUS — lightning claw in the right hand (-X side)
  // ============================================================
  M(P.box, gold, [-1.36, 1.98, 1.12], [-0.5, 0, 0], [0.64, 0.5, 0.2]);
  M(P.octa, glow, [-1.36, 1.9, 1.27], [0, 0, 0], [0.3, 0.2, 0.1]);
  const talonX = [-1.64, -1.5, -1.36, -1.22], talonLen = [1.2, 1.42, 1.38, 1.16];
  for (let i = 0; i < 4; i++) {
    const bx = talonX[i], len = talonLen[i], tilt = 1.84 + (i === 0 || i === 3 ? 0.05 : 0);
    M(P.capsule, darkSteel, [bx, 1.8, 1.2], [tilt - 0.1, 0, 0], [0.42, 0.44, 0.42]);
    const cy = 1.8 + Math.cos(tilt) * len * 0.52, cz = 1.2 + Math.sin(tilt) * len * 0.52;
    M(P.cone, steel, [bx, cy, cz], [tilt, 0, 0], [0.2, len, 0.16]);
    M(P.box, gold, [bx, 1.8 + Math.cos(tilt) * 0.26, 1.2 + Math.sin(tilt) * 0.26], [tilt, 0, 0], [0.12, 0.34, 0.11]);
    M(P.box, glow, [bx, cy, cz + 0.07], [tilt, 0, 0], [0.045, len * 0.55, 0.035]);
  }
  for (const dz of [0, 0.12]) {
    M(P.capsule, joint, [-1.62, 2.16, 0.72 + dz], [-0.55, 0, 0.18], [0.26, 0.9, 0.26]);
    M(P.cyl, steel, [-1.66, 2.2, 0.6 + dz], [-0.55, 0, 0.18], [0.13, 0.14, 0.13]);
  }

  // ============================================================
  // DRACH'NYEN-STYLE DAEMON SWORD in the left hand (+X side)
  // Built in a tilted group: grip at origin, blade along +Y.
  // ============================================================
  const sword = new THREE.Group();
  sword.position.set(1.4, 1.9, 1.08); sword.rotation.set(0.26, 0, -0.3);
  body.add(sword);
  // grip + wraps
  M(P.cyl, joint, [0, 0, 0], [0, 0, 0], [0.17, 1.15, 0.17], sword);
  for (const y of [-0.4, -0.14, 0.14, 0.4]) M(P.torusThin, goldDark, [0, y, 0], [Math.PI / 2, 0, 0], [0.24, 0.24, 0.24], sword);
  // pommel
  M(P.ico, gold, [0, -0.64, 0], [0, 0, 0], [0.32, 0.34, 0.32], sword);
  M(P.octa, glow, [0, -0.64, 0.17], [0, 0, 0], [0.14, 0.18, 0.08], sword);
  M(P.cone, goldDark, [0, -0.95, 0], [Math.PI, 0, 0], [0.2, 0.42, 0.2], sword);
  // crossguard with horns and glowing daemon eye
  M(P.box, black, [0, 0.64, 0], [0, 0, 0], [1.1, 0.32, 0.38], sword);
  M(P.box, gold, [0, 0.64, 0], [0, 0, 0], [1.56, 0.24, 0.3], sword);
  M(P.ico, gold, [0, 0.68, 0.16], [0, 0, 0], [0.42, 0.46, 0.34], sword);
  M(P.octa, glow, [0, 0.68, 0.34], [0, 0, 0], [0.18, 0.22, 0.08], sword);
  for (const s of [-1, 1]) {
    M(P.cone, gold, [s * 0.84, 0.78, 0], [0, 0, -s * 0.72], [0.24, 0.78, 0.26], sword);
    M(P.cone, goldDark, [s * 0.6, 0.5, 0], [0, 0, s * 1.15], [0.18, 0.5, 0.2], sword);
    M(P.cone, gold, [s * 0.98, 0.62, 0], [0, 0, -s * 1.35], [0.16, 0.44, 0.18], sword);
  }
  skull(0, 0.42, 0.26, 0.2, sword, [0, 0, 0]);
  // blade: lower, mid, tip (dark steel, gold edges, glowing rune channel, jagged barbs)
  M(P.box, darkSteel, [0, 1.35, 0], [0, 0, 0], [0.66, 1.25, 0.18], sword);
  M(P.box, blackHi, [0, 1.35, 0.06], [0, 0, 0], [0.34, 1.25, 0.14], sword);
  M(P.box, darkSteel, [0, 2.34, 0], [0, 0, 0], [0.54, 0.74, 0.16], sword);
  M(P.cone, darkSteel, [0, 2.94, 0], [0, 0, 0], [0.54, 0.56, 0.16], sword);
  for (const s of [-1, 1]) {
    M(P.box, gold, [s * 0.35, 1.35, 0], [0, 0, 0], [0.075, 1.25, 0.2], sword);
    M(P.box, gold, [s * 0.29, 2.34, 0], [0, 0, 0], [0.065, 0.74, 0.18], sword);
  }
  M(P.box, glow, [0, 1.35, 0.15], [0, 0, 0], [0.12, 1.1, 0.05], sword);
  M(P.box, glow, [0, 2.32, 0.13], [0, 0, 0], [0.1, 0.66, 0.05], sword);
  M(P.octa, glow, [0, 2.78, 0.13], [0, 0, 0], [0.12, 0.34, 0.05], sword);
  for (const [by, len] of [[1.02, 0.42], [1.44, 0.34], [1.86, 0.46], [2.28, 0.3], [2.64, 0.38]]) {
    for (const s of [-1, 1]) {
      M(P.cone, s === 1 ? goldDark : gold, [s * 0.46, by, 0], [0, 0, -s * 1.12], [0.16, len, 0.16], sword);
    }
  }

  // ============================================================
  // HEAD — bare scarred face, glowing eyes, rebreather tubes, tall topknot
  // ============================================================
  const head = new THREE.Group(); head.position.set(0, 4.1, 0.16); body.add(head);
  M(P.cyl, joint, [0, -0.46, -0.04], [0, 0, 0], [0.46, 0.56, 0.46], head);
  M(P.torus, steel, [0, -0.56, -0.02], [Math.PI / 2, 0, 0], [0.86, 0.86, 0.4], head);
  M(P.ico, skin, [0, 0, 0], [0, 0, 0], [0.76, 0.92, 0.8], head);
  M(P.ico, skinDark, [0, 0.12, 0.18], [0, 0, 0], [0.66, 0.5, 0.56], head);
  M(P.box, skin, [0, -0.3, 0.16], [0.14, 0, 0], [0.56, 0.34, 0.52], head);
  M(P.box, skin, [0, -0.46, 0.24], [0.2, 0, 0], [0.36, 0.2, 0.36], head);
  M(P.box, skinDark, [0, -0.5, 0.3], [0.2, 0, 0], [0.2, 0.08, 0.2], head);
  M(P.box, skinDark, [0, 0.17, 0.38], [0.18, 0, 0], [0.64, 0.15, 0.24], head);
  for (const s of [-1, 1]) {
    // cheekbones, ears
    M(P.ico, skin, [s * 0.29, -0.05, 0.2], [0, s * 0.2, 0], [0.22, 0.3, 0.34], head);
    M(P.box, skinDark, [s * 0.3, -0.16, 0.3], [0.25, s * 0.3, s * 0.2], [0.1, 0.24, 0.16], head);
    M(P.sph, skinDark, [s * 0.39, 0, -0.02], [0, 0, 0], [0.11, 0.24, 0.16], head);
    // deep eye sockets + burning eyes
    M(P.box, joint, [s * 0.18, 0.06, 0.39], [0, 0, s * 0.1], [0.27, 0.17, 0.1], head);
    M(P.box, glow, [s * 0.175, 0.065, 0.45], [0, 0, s * 0.14], [0.19, 0.075, 0.05], head);
    M(P.box, glow, [s * 0.175, 0.075, 0.46], [0, 0, s * 0.14], [0.09, 0.035, 0.04], head);
    // rebreather tubes
    M(P.cyl, joint, [s * 0.34, -0.32, 0.2], [0.55, 0, s * 0.5], [0.13, 0.42, 0.13], head);
    M(P.cyl, steel, [s * 0.4, -0.38, 0.26], [0.55, 0, s * 0.5], [0.16, 0.1, 0.16], head);
    // cheek scars
    M(P.box, scarMat, [s * 0.24, 0.0, 0.4], [0, 0, s * 0.9], [0.035, 0.26, 0.03], head);
  }
  // nose bridge
  M(P.box, skin, [0, 0.02, 0.42], [0.1, 0, 0], [0.13, 0.28, 0.2], head);
  M(P.box, skinDark, [0, -0.09, 0.47], [0.1, 0, 0], [0.17, 0.07, 0.12], head);
  // snarling mouth + teeth
  M(P.box, joint, [0, -0.26, 0.42], [0.14, 0, 0], [0.46, 0.16, 0.1], head);
  for (let i = 0; i < 5; i++) M(P.box, bone, [-0.16 + i * 0.08, -0.205, 0.47], [0.14, 0, 0], [0.055, 0.1, 0.04], head);
  for (let i = 0; i < 3; i++) M(P.box, bone, [-0.1 + i * 0.1, -0.32, 0.46], [0.14, 0, 0], [0.05, 0.09, 0.04], head);
  // scars across the brow and jaw
  M(P.box, scarMat, [0.12, 0.26, 0.36], [0.15, 0.1, -0.55], [0.045, 0.34, 0.04], head);
  M(P.box, scarMat, [-0.16, -0.18, 0.4], [0.12, -0.1, 0.7], [0.035, 0.28, 0.035], head);
  // topknot: gold cuff, wrapped hair rising high then falling back
  M(P.torus, goldDark, [0, 0.42, -0.08], [Math.PI / 2 - 0.15, 0, 0], [0.42, 0.42, 0.5], head);
  M(P.cyl, gold, [0, 0.5, -0.1], [-0.15, 0, 0], [0.26, 0.14, 0.26], head);
  M(P.cone, hairMat, [0, 0.82, -0.16], [-0.18, 0, 0], [0.36, 0.75, 0.36], head);
  M(P.cone, hairMat, [0, 1.06, -0.34], [-0.5, 0, 0], [0.3, 0.72, 0.3], head);
  M(P.cone, hairMat, [0, 1.14, -0.64], [-0.95, 0, 0], [0.22, 0.72, 0.22], head);
  M(P.cone, hairMat, [0, 1.02, -0.94], [-1.35, 0, 0], [0.15, 0.62, 0.15], head);
  M(P.torusThin, gold, [0, 0.96, -0.26], [Math.PI / 2 - 0.45, 0, 0], [0.32, 0.32, 0.3], head);

  // ============================================================
  // CORE SPRITE, CAPE, CONTACT SHADOW, LEGS, RECORD
  // ============================================================
  const coreMat = new THREE.SpriteMaterial({ map: E.glowTex, color: 0xff6a35, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const core = new THREE.Sprite(coreMat); core.position.set(0, 3.12, 0.98); core.scale.set(3.0, 3.0, 1); body.add(core);

  const cape = createCape({ segX: 7, segY: 12, widthTop: 2.0, widthBottom: 2.9, length: 3.2, anchorY: 3.62, originZ: -0.62, mat: capeMat, phase: 2.0 });
  body.add(cape.mesh);

  const blob = new THREE.Mesh(new THREE.CircleGeometry(2.4, 26), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.026; blob.renderOrder = 1; root.add(blob);

  const L = makeLeg(1), R = makeLeg(-1);

  // ============================================================
  // BAKE STATIC PARTS: merge all static meshes of each rigid (animated) group per material.
  // 380 small meshes become ~45 draw calls while every detail stays. Rigid groups kept: body, head, hips, knees.
  // ============================================================
  function mergeStatic(group, stopGroups) {
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const buckets = new Map();
    const meshes = [];
    (function collect(node) {
      for (const child of node.children) {
        if (child === core || child === blob || child === cape.mesh) continue;
        if (stopGroups && stopGroups.indexOf(child) >= 0) continue;
        if (child.isMesh) meshes.push(child);
        else if (child.isGroup) collect(child);
      }
    })(group);
    for (const mesh of meshes) {
      const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      const m4 = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
      geo.applyMatrix4(m4);
      let bucket = buckets.get(mesh.material);
      if (!bucket) { bucket = { pos: [], nor: [], uv: [] }; buckets.set(mesh.material, bucket); }
      const pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv, cnt = pa.count;
      for (let i = 0; i < cnt; i++) {
        bucket.pos.push(pa.getX(i), pa.getY(i), pa.getZ(i));
        bucket.nor.push(na.getX(i), na.getY(i), na.getZ(i));
        if (ua) bucket.uv.push(ua.getX(i), ua.getY(i)); else bucket.uv.push(0, 0);
      }
      geo.dispose();
      if (mesh.parent) mesh.parent.remove(mesh);
    }
    (function prune(node) {
      for (const child of node.children.slice()) {
        if (child.isGroup) { prune(child); if (child.children.length === 0) node.remove(child); }
      }
    })(group);
    for (const [mat, b] of buckets) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.computeBoundingSphere();
      group.add(new THREE.Mesh(g, mat));
    }
  }
  root.updateMatrixWorld(true);
  mergeStatic(body, [head]);
  mergeStatic(head, []);
  mergeStatic(L.hip, [L.knee]);
  mergeStatic(R.hip, [R.knee]);
  mergeStatic(L.knee, []);
  mergeStatic(R.knee, []);

  const record = { root, body, head, cape, core, coreMat, blob, glowMat: glow, legL: L.hip, legR: R.hip, kneeL: L.knee, kneeR: R.knee };
  E.boss = record;
  return record;
}
