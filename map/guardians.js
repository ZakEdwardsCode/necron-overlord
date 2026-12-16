// map/guardians.js — two colossal Necron tomb guardian statues flanking the north gate.
// Part-list builder for the arena map kit: export function build(ctx).
// Each statue stands outside the playable square (z < -31.9) at x = ±19.5, z = -36.2,
// faces +Z (toward the arena centre) and is ~14.5 m tall including its stepped plinth.
// The outer arm of each statue holds a great hyperphase sword planted point-down in the
// plinth; the inner arm holds a tall ankh-topped staff. The two statues are mirrored.

export function build(ctx) {
  const C = ctx.C || {};
  const STONE_D = C.STONE_D ?? 0x0a1112;
  const STONE = C.STONE ?? 0x14201e;
  const STONE_M = C.STONE_M ?? 0x1c2c28;
  const STONE_L = C.STONE_L ?? 0x263b35;
  const OBSIDIAN = C.OBSIDIAN ?? 0x070b0d;
  const GOLD = C.GOLD ?? 0xc79b4c;
  const GOLD_D = C.GOLD_D ?? 0x8a6a33;
  const GLOW = C.GLOW ?? 0x5cffb0;
  const GLOW_HOT = C.GLOW_HOT ?? 0xb4ffd8;
  const GLOW_DIM = C.GLOW_DIM ?? 0x2f9f70;
  const BONE = C.BONE ?? 0xcdbb96;

  for (const s of [-1, 1]) {
    const gx = s * 19.5, gz = -36.2;
    // Local helpers: x is left/right from the statue centre, z is forward (+Z faces arena).
    const box = (sx, sy, sz, x, y, z, c, rot) => ctx.box([sx, sy, sz], [gx + x, y, gz + z], c, rot);
    const geo = (name, sx, sy, sz, x, y, z, c, rot) => ctx.geo(name, [sx, sy, sz], [gx + x, y, gz + z], c, rot);
    const glow = (sx, sy, sz, x, y, z, c, rot, gn) => ctx.glow([sx, sy, sz], [gx + x, y, gz + z], c || GLOW, rot, gn);
    const out = s; // outer side (away from the gate)

    // ================= STEPPED PLINTH (y 0 .. 1.65) =================
    box(5.5, 0.5, 4.9, 0, 0.25, 0, STONE_D);
    box(5.05, 0.44, 4.45, 0, 0.72, 0, STONE);
    box(4.6, 0.4, 4.0, 0, 1.14, 0, STONE_M);
    box(4.78, 0.14, 4.18, 0, 1.41, 0, GOLD);
    box(4.3, 0.17, 3.7, 0, 1.565, 0, STONE_L);
    // four corner pylons on the plinth
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) {
      box(0.72, 0.9, 0.72, cx * 2.5, 0.62, cz * 2.2, STONE_M);
      box(0.84, 0.12, 0.84, cx * 2.5, 1.1, cz * 2.2, GOLD);
      geo('cone', 0.52, 0.46, 0.52, cx * 2.5, 1.86, cz * 2.2, GOLD);
      glow(0.12, 0.3, 0.06, cx * 2.5, 0.62, cz * 2.2 + cz * 0.4, GLOW_DIM);
    }
    // glowing rune panels on the plinth faces
    glow(2.6, 0.08, 0.05, 0, 0.62, 2.24, GLOW);
    glow(2.2, 0.06, 0.05, 0, 0.76, 2.24, GLOW);
    glow(1.7, 0.06, 0.05, 0, 0.88, 2.24, GLOW);
    glow(0.08, 0.28, 0.05, 0, 1.11, 2.02, GLOW_HOT);
    glow(1.4, 0.07, 0.05, 0, 1.2, 2.02, GLOW_HOT);
    for (const e of [-1, 1]) {
      glow(0.05, 0.08, 2.0, e * 2.54, 0.74, 0, GLOW_DIM);
      glow(0.05, 0.07, 1.5, e * 2.32, 1.14, 0, GLOW_DIM);
    }
    // front step slab
    box(3.2, 0.24, 0.6, 0, 0.12, 2.72, STONE_D);
    box(2.6, 0.1, 0.4, 0, 0.26, 2.62, STONE_M);
    glow(2.0, 0.06, 0.05, 0, 0.25, 2.84, GLOW);

    // ================= LEGS (feet start at y 1.65) =================
    for (const l of [-1, 1]) {
      const lx = l * 0.84;
      // foot + toes + heel
      box(1.2, 0.62, 2.1, lx, 1.96, 0.24, STONE);
      box(1.04, 0.18, 0.95, lx, 2.3, 0.12, STONE_L);
      box(0.82, 0.4, 0.42, lx, 1.86, -0.86, STONE_D);
      for (let k = -1; k <= 1; k++) {
        box(0.32, 0.44, 0.46, lx + k * 0.38, 1.9, 1.44, STONE_L);
        box(0.22, 0.22, 0.14, lx + k * 0.38, 1.82, 1.68, GOLD);
      }
      // ankle
      box(0.86, 0.52, 0.98, lx, 2.52, 0.06, STONE_M);
      box(0.96, 0.12, 1.08, lx, 2.75, 0.06, GOLD);
      glow(0.26, 0.12, 0.05, lx, 2.52, 0.57, GLOW);
      // greave / shin
      box(1.06, 1.95, 1.06, lx, 3.5, 0.02, STONE);
      box(0.84, 1.7, 0.28, lx, 3.55, 0.57, STONE_L);
      box(0.22, 1.45, 0.82, lx + 0.56, 3.55, 0.02, STONE_M);
      box(0.22, 1.45, 0.82, lx - 0.56, 3.55, 0.02, STONE_M);
      glow(0.1, 1.15, 0.06, lx, 3.55, 0.73, GLOW_HOT);
      box(0.98, 0.12, 0.24, lx, 3.0, 0.62, GOLD);
      box(0.98, 0.12, 0.24, lx, 4.12, 0.62, GOLD_D);
      // knee joint + cap
      geo('sph', 0.98, 0.84, 0.98, lx, 4.66, 0.1, STONE_D);
      box(0.86, 0.62, 0.3, lx, 4.68, 0.57, STONE_L);
      box(0.92, 0.14, 0.36, lx, 4.4, 0.6, GOLD);
      glow(0.2, 0.2, 0.06, lx, 4.74, 0.74, GLOW_HOT);
      geo('cone', 0.34, 0.6, 0.34, lx, 5.02, 0.55, GOLD, [-0.25, 0, 0]);
      // thigh / cuisse
      box(1.26, 1.9, 1.3, lx, 5.82, 0.0, STONE);
      box(1.0, 1.55, 0.3, lx, 5.86, 0.7, STONE_L);
      box(0.26, 1.5, 1.06, lx + l * 0.68, 5.86, 0.0, STONE_M);
      glow(0.07, 1.0, 0.05, lx + l * 0.38, 5.82, 0.88, GLOW);
      glow(0.5, 0.08, 0.05, lx, 6.2, 0.88, GLOW_DIM);
      box(1.16, 0.14, 1.2, lx, 6.7, 0.0, GOLD_D);
    }

    // ================= PELVIS, BELT, TASSETS =================
    box(2.9, 1.0, 1.72, 0, 7.15, 0, STONE);
    box(1.2, 0.86, 0.32, 0, 7.1, 0.92, STONE_L);
    box(0.36, 0.86, 1.42, 1.5, 7.1, 0, STONE_M);
    box(0.36, 0.86, 1.42, -1.5, 7.1, 0, STONE_M);
    box(3.2, 0.3, 1.96, 0, 7.78, 0, GOLD);
    box(3.0, 0.13, 1.86, 0, 7.97, 0, STONE_D);
    geo('ico', 0.62, 0.62, 0.32, 0, 7.76, 1.04, GOLD);
    glow(0.24, 0.24, 0.1, 0, 7.76, 1.21, GLOW_HOT, undefined, 'octa');
    glow(0.12, 0.16, 0.06, 1.05, 7.78, 1.0, GLOW);
    glow(0.12, 0.16, 0.06, -1.05, 7.78, 1.0, GLOW);
    // centre tasset
    box(0.95, 1.6, 0.24, 0, 6.76, 1.0, STONE_L, [0.1, 0, 0]);
    glow(0.5, 0.1, 0.06, 0, 6.95, 1.17, GLOW);
    glow(0.14, 0.5, 0.06, 0, 6.62, 1.2, GLOW_DIM);
    box(1.0, 0.14, 0.28, 0, 5.99, 1.08, GOLD, [0.1, 0, 0]);
    // side tassets
    for (const l of [-1, 1]) {
      box(0.72, 1.35, 0.22, l * 0.98, 6.88, 0.95, STONE_M, [0.1, 0, -l * 0.06]);
      box(0.76, 0.12, 0.26, l * 0.98, 6.24, 1.02, GOLD_D, [0.1, 0, -l * 0.06]);
      box(0.28, 1.7, 1.26, l * 1.72, 6.74, 0.02, STONE);
      box(0.32, 0.14, 1.32, l * 1.72, 5.94, 0.02, GOLD);
      glow(0.05, 0.95, 0.08, l * 1.88, 6.8, 0.36, GLOW);
      glow(0.3, 0.3, 0.08, l * 1.74, 6.95, 0.66, GLOW_DIM, undefined, 'octa');
    }
    // back skirt
    box(2.4, 1.5, 0.24, 0, 6.82, -0.94, STONE_M, [-0.1, 0, 0]);
    box(2.5, 0.14, 0.28, 0, 6.08, -1.04, GOLD_D, [-0.1, 0, 0]);
    glow(1.3, 0.1, 0.05, 0, 6.92, -1.09, GLOW_DIM);

    // ================= SEGMENTED ABDOMEN =================
    for (let i = 0; i < 3; i++) {
      const w = 2.1 - i * 0.1, yy = 8.1 + i * 0.3;
      box(w, 0.3, 1.36, 0, yy, 0, i === 1 ? STONE_M : STONE_D);
      glow(0.06, 0.14, 0.85, w * 0.5 + 0.01, yy, 0, GLOW_DIM);
      glow(0.06, 0.14, 0.85, -w * 0.5 - 0.01, yy, 0, GLOW_DIM);
    }
    glow(0.34, 0.56, 0.08, 0, 8.42, 0.7, GLOW);

    // ================= CHEST / RIBCAGE =================
    box(3.32, 2.25, 1.92, 0, 9.88, 0, STONE);
    box(2.9, 0.62, 0.36, 0, 9.0, 1.03, STONE_M);
    for (const l of [-1, 1]) {
      box(1.42, 1.16, 0.42, l * 0.86, 10.18, 1.0, STONE_L, [0.12, -l * 0.12, 0]);
      box(0.12, 1.0, 0.12, l * 1.36, 10.2, 1.21, GOLD, [0, 0, l * 0.25]);
      glow(0.08, 0.86, 0.06, l * 0.42, 9.88, 1.2, GLOW);
      for (let k = 0; k < 2; k++) glow(0.18, 0.09, 0.06, l * 1.68, 9.62 + k * 0.38, 0.55, k === 0 ? GLOW : GLOW_DIM);
      box(0.24, 1.9, 1.5, l * 1.72, 9.9, 0.0, STONE_M);
    }
    box(0.5, 1.9, 0.32, 0, 9.95, 1.12, STONE_M);
    // glowing chest core
    geo('ico', 0.62, 0.8, 0.32, 0, 9.85, 1.2, STONE_D);
    glow(0.56, 0.74, 0.3, 0, 9.85, 1.22, GLOW_HOT, undefined, 'ico');
    glow(0.28, 0.4, 0.2, 0, 9.85, 1.32, GLOW, undefined, 'ico');
    // dynastic ankh emblem above the core
    geo('torusThin', 0.6, 0.68, 0.2, 0, 10.7, 1.38, GOLD);
    box(0.13, 0.34, 0.1, 0, 10.42, 1.38, GOLD);
    box(0.52, 0.1, 0.1, 0, 10.62, 1.38, GOLD);
    // gold trims + gorget
    box(3.0, 0.14, 0.16, 0, 10.98, 1.08, GOLD);
    box(2.5, 0.12, 0.16, 0, 9.3, 1.15, GOLD);
    box(2.8, 0.34, 2.06, 0, 11.08, 0, GOLD);
    box(2.4, 0.22, 1.76, 0, 11.3, 0, STONE_M);
    for (const l of [-1, 1]) box(0.95, 0.5, 1.2, l * 1.48, 11.28, 0, STONE_D);

    // ================= BACK: SPINE PACK + VENTS =================
    box(1.9, 2.1, 0.76, 0, 9.95, -1.2, STONE_M);
    box(2.1, 0.2, 0.86, 0, 11.08, -1.2, GOLD_D);
    box(1.6, 0.2, 0.8, 0, 8.9, -1.2, STONE_D);
    for (let k = 0; k < 3; k++) glow(0.14, 0.42, 0.08, -0.6 + k * 0.6, 10.05, -1.62, GLOW_DIM);
    geo('cyl', 0.24, 1.4, 0.24, 0.82, 10.3, -1.56, STONE_D, [0.18, 0, 0]);
    geo('cyl', 0.24, 1.4, 0.24, -0.82, 10.3, -1.56, STONE_D, [0.18, 0, 0]);
    glow(0.16, 1.1, 0.08, 0, 8.4, -1.0, GLOW_DIM);
    geo('cone', 0.52, 1.05, 0.52, 0, 11.72, -1.15, GOLD);
    geo('torusThin', 0.62, 0.62, 0.3, 0, 10.4, -1.66, GOLD);

    // ================= PAULDRONS =================
    for (const l of [-1, 1]) {
      const sx = l * 2.34;
      geo('sph', 1.9, 1.55, 1.9, sx, 10.86, 0, STONE_D);
      geo('sphHi', 1.95, 1.45, 1.95, sx + l * 0.14, 11.08, 0.04, STONE);
      box(1.8, 0.36, 1.96, sx + l * 0.2, 11.66, 0.02, STONE_L, [0, 0, -l * 0.2]);
      box(1.98, 0.16, 2.06, sx + l * 0.27, 11.46, 0.02, GOLD, [0, 0, -l * 0.2]);
      box(1.5, 0.34, 1.76, sx + l * 0.36, 10.48, 0.02, STONE_M, [0, 0, -l * 0.52]);
      box(1.62, 0.14, 1.86, sx + l * 0.45, 10.28, 0.02, GOLD_D, [0, 0, -l * 0.52]);
      glow(0.34, 0.62, 0.07, sx + l * 0.14, 11.02, 0.99, GLOW_HOT);
      glow(0.3, 0.5, 0.07, sx + l * 0.14, 11.02, -0.95, GLOW);
      geo('cone', 0.5, 1.7, 0.5, sx + l * 0.68, 12.18, -0.08, GOLD, [0.05, 0, -l * 0.55]);
      geo('cone', 0.36, 1.1, 0.36, sx + l * 0.98, 11.72, -0.12, GOLD_D, [0, 0, -l * 0.95]);
      glow(0.12, 0.12, 0.08, sx + l * 0.42, 11.38, 0.74, GLOW_HOT);
    }

    // ================= ARMS (both reach forward to grip sword / staff) =================
    for (const l of [-1, 1]) {
      const armX = l * 2.42;
      // upper arm
      box(1.0, 1.9, 1.06, armX, 9.82, 0.02, STONE);
      box(0.82, 1.1, 0.3, armX, 9.95, 0.61, STONE_L);
      box(1.08, 0.16, 1.12, armX, 9.02, 0.02, GOLD_D);
      glow(0.08, 0.7, 0.05, armX - l * 0.1, 9.95, 0.78, GLOW);
      // elbow joint + guard spike
      geo('sph', 0.95, 0.85, 0.95, armX, 8.84, 0.06, STONE_D);
      geo('cone', 0.4, 0.72, 0.4, armX + l * 0.5, 8.9, -0.18, GOLD, [0, 0, -l * 1.1]);
      // forearm + gauntlet
      const fx = l * 2.62, fz = 0.5, hz = 1.0, tilt = [-0.22, 0, -l * 0.04];
      box(0.96, 1.9, 1.0, fx, 7.72, fz, STONE, tilt);
      box(0.82, 1.2, 0.28, fx, 7.78, fz + 0.52, STONE_L, tilt);
      glow(0.05, 0.9, 0.07, fx + l * 0.51, 7.74, fz + 0.05, GLOW);
      box(1.2, 0.3, 1.12, fx, 8.2, fz - 0.04, STONE_M, tilt);
      box(1.02, 0.16, 1.06, fx, 7.0, fz + 0.1, GOLD, tilt);
      // fist wrapped around the weapon
      box(1.0, 0.86, 1.06, fx, 6.42, hz, STONE_D);
      box(0.92, 0.16, 0.24, fx, 6.76, hz + 0.42, GOLD);
      for (let k = -1; k <= 1; k++) box(0.25, 0.58, 0.3, fx + k * 0.3, 6.3, hz + 0.5, STONE_M);
      glow(0.3, 0.08, 0.05, fx, 6.86, hz + 0.5, GLOW_DIM);
    }

    // ================= GREAT SWORD (outer arm, planted point-down) =================
    {
      const gxS = out * 2.62, zS = 1.02;
      box(0.72, 3.7, 0.2, gxS, 3.62, zS, STONE_L);
      glow(0.16, 3.3, 0.07, gxS, 3.62, zS + 0.12, GLOW_HOT);
      for (const e of [-1, 1]) box(0.09, 3.56, 0.24, gxS + e * 0.39, 3.62, zS, BONE);
      for (const y of [2.35, 3.95, 5.15]) box(0.86, 0.12, 0.28, gxS, y, zS, GOLD_D);
      geo('cone', 0.72, 0.8, 0.2, gxS, 1.68, zS, STONE_L, [Math.PI, 0, 0]);
      glow(0.12, 0.46, 0.08, gxS, 1.78, zS + 0.11, GLOW_HOT);
      // crossguard with upswept gold wings
      box(2.15, 0.32, 0.56, gxS, 5.62, zS, GOLD);
      box(2.3, 0.12, 0.64, gxS, 5.82, zS, GOLD_D);
      glow(0.4, 0.46, 0.32, gxS, 5.62, zS + 0.32, GLOW_HOT, undefined, 'octa');
      for (const e of [-1, 1]) {
        geo('cone', 0.34, 0.9, 0.32, gxS + e * 1.0, 5.9, zS, GOLD, [0, 0, -e * 0.55]);
        geo('cone', 0.2, 0.52, 0.22, gxS + e * 1.06, 5.33, zS, GOLD_D, [Math.PI, 0, e * 0.2]);
      }
      // grip + pommel
      geo('cyl', 0.3, 1.08, 0.3, gxS, 6.32, zS, STONE_D);
      for (const y of [5.98, 6.32, 6.66]) geo('cyl', 0.34, 0.09, 0.34, gxS, y, zS, GOLD);
      geo('octa', 0.52, 0.58, 0.52, gxS, 6.98, zS, GOLD);
      glow(0.24, 0.28, 0.14, gxS, 6.98, zS + 0.24, GLOW_HOT, undefined, 'octa');
    }

    // ================= ANKH STAFF (inner arm, planted) =================
    {
      const sxS = -out * 2.62, zS = 1.12;
      geo('cyl', 0.26, 10.0, 0.26, sxS, 6.66, zS, STONE_D);
      for (const y of [2.2, 3.9, 5.6, 7.3, 9.0, 10.7]) geo('cyl', 0.34, 0.16, 0.34, sxS, y, zS, GOLD);
      for (const y of [2.9, 4.6, 6.3, 8.0, 9.7]) glow(0.06, 0.42, 0.06, sxS + 0.15, y, zS, GLOW_DIM);
      geo('cone', 0.42, 0.62, 0.42, sxS, 1.86, zS, GOLD_D, [Math.PI, 0, 0]);
      // ankh head
      geo('torusThin', 0.95, 1.12, 0.26, sxS, 12.34, zS, GOLD);
      box(1.72, 0.22, 0.3, sxS, 11.78, zS, GOLD);
      box(0.24, 0.8, 0.28, sxS, 11.42, zS, GOLD);
      glow(0.38, 0.44, 0.22, sxS, 12.34, zS + 0.2, GLOW_HOT, undefined, 'octa');
      glow(0.18, 0.2, 0.1, sxS, 12.34, zS + 0.32, GLOW, undefined, 'octa');
      for (const e of [-1, 1]) geo('cone', 0.24, 0.64, 0.22, sxS + e * 0.82, 11.95, zS, GOLD_D, [0, 0, -e * 0.9]);
    }

    // ================= NECK, COLLAR, HEAD =================
    geo('cyl', 1.05, 0.82, 1.05, 0, 11.56, 0.05, STONE_D);
    geo('cyl', 1.16, 0.14, 1.16, 0, 11.76, 0.05, GOLD);
    for (const l of [-1, 1]) {
      box(0.42, 1.15, 0.86, l * 0.88, 11.64, -0.12, STONE_M, [0.15, 0, l * 0.32]);
      box(0.5, 0.16, 0.9, l * 0.88, 12.2, -0.12, GOLD, [0.15, 0, l * 0.32]);
      glow(0.07, 0.7, 0.07, l * 0.72, 11.68, 0.22, GLOW_DIM);
    }
    box(1.8, 1.0, 0.3, 0, 11.7, -0.6, STONE_L, [0.25, 0, 0]);
    box(1.9, 0.14, 0.34, 0, 12.16, -0.71, GOLD, [0.25, 0, 0]);
    // skull
    box(1.2, 1.35, 1.25, 0, 12.3, 0.08, STONE_L);
    for (const l of [-1, 1]) {
      box(0.22, 0.92, 0.96, l * 0.67, 12.16, 0.1, STONE_M);
      geo('cone', 0.3, 0.62, 0.3, l * 0.74, 12.14, 0.36, GOLD_D, [0, 0, l * 1.35]);
    }
    box(1.0, 0.92, 0.26, 0, 12.36, 0.66, STONE_M);
    box(1.14, 0.18, 0.3, 0, 12.82, 0.67, GOLD);
    glow(0.11, 0.13, 0.06, 0, 12.72, 0.86, GLOW_HOT);
    box(1.0, 0.3, 0.08, 0, 12.54, 0.79, OBSIDIAN);
    for (const l of [-1, 1]) glow(0.3, 0.12, 0.07, l * 0.27, 12.54, 0.84, GLOW_HOT, [0, 0, -l * 0.12]);
    box(0.16, 0.34, 0.14, 0, 12.36, 0.82, STONE_D);
    box(0.86, 0.3, 0.24, 0, 12.07, 0.68, STONE_M);
    box(0.72, 0.36, 0.34, 0, 11.83, 0.62, STONE);
    box(0.62, 0.14, 0.1, 0, 11.72, 0.82, GOLD);
    for (let k = -2; k <= 2; k++) box(0.075, 0.26, 0.08, k * 0.155, 12.05, 0.82, OBSIDIAN);

    // ================= NEMES HEADDRESS (flared layered slabs) =================
    for (const l of [-1, 1]) {
      box(0.42, 1.5, 1.35, l * 0.9, 12.42, 0.05, STONE_M, [0, 0, l * 0.18]);
      box(0.46, 0.2, 1.42, l * 0.83, 12.86, 0.05, GOLD, [0, 0, l * 0.18]);
      box(0.44, 1.3, 1.5, l * 1.28, 11.92, 0.02, STONE_L, [0, 0, l * 0.3]);
      box(0.48, 0.18, 1.56, l * 1.17, 12.32, 0.02, GOLD, [0, 0, l * 0.3]);
      box(0.4, 1.05, 1.45, l * 1.6, 11.42, 0.0, STONE_M, [0, 0, l * 0.42]);
      box(0.44, 0.16, 1.5, l * 1.78, 11.72, 0.0, GOLD_D, [0, 0, l * 0.42]);
      glow(0.07, 0.85, 0.07, l * 1.14, 12.16, 0.74, GLOW_DIM);
      glow(0.07, 0.62, 0.07, l * 1.52, 11.66, 0.68, GLOW_DIM);
    }
    box(1.9, 1.9, 0.34, 0, 12.25, -0.56, STONE_M);
    box(2.0, 0.18, 0.38, 0, 13.05, -0.58, GOLD);
    glow(0.5, 1.2, 0.06, 0, 12.3, -0.76, GLOW_DIM);

    // ================= CROWN / CREST (top ~14.5 m) =================
    box(1.36, 0.26, 1.36, 0, 13.08, 0.06, GOLD);
    geo('cone', 0.6, 1.36, 0.6, 0, 13.82, 0.06, GOLD);
    glow(0.26, 0.44, 0.26, 0, 13.86, 0.06, GLOW_HOT, undefined, 'octa');
    for (const l of [-1, 1]) {
      geo('cone', 0.3, 0.96, 0.3, l * 0.62, 13.56, 0.04, GOLD, [0, 0, l * 0.28]);
      geo('cone', 0.24, 0.8, 0.24, l * 0.4, 13.38, -0.32, GOLD_D, [-0.3, 0, l * 0.15]);
      glow(0.09, 0.3, 0.06, l * 0.78, 13.2, 0.56, GLOW_DIM);
    }
    box(1.42, 0.2, 0.32, 0, 12.98, 0.56, GOLD);
    box(0.52, 0.18, 0.3, 0, 13.06, 0.5, GOLD);
    glow(0.3, 0.42, 0.3, 0, 13.26, 0.62, GLOW_HOT, undefined, 'octa');
  }
}
