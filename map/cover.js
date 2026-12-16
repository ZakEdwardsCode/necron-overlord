// map/cover.js — battlefield cover for the Necron tomb arena (zone: 11..31.3 m from centre).
//
// Exports build(ctx). Geometry goes through the shared ctx helpers (merged into
// stone / glow meshes). Every solid piece over 0.5 m tall registers an exact
// collision obstacle; low rubble (< 0.4 m) has no obstacle.
//
// Obstacles (22):
//   8 broken tomb walls   -> box, h 2.9 (block movement + shots)
//   6 sarcophagi          -> box, h 1.1 (block movement, shots fly over)
//   2 broken/intact columns -> circle r 1.25, h 3.6 / 5.2
//   2 rune obelisks       -> circle r 0.9, h 4.6
//   4 crystal spires      -> circle r 1.6, h 4.4
//
// Reserved free space (checked): spawn circle r 3.8 at (0,16), spawn lane
// |x| <= 3.2 for z >= 0, core radius 11, pylon clearance 2.8 m at (+-13,+-13).

export function build(ctx) {
  const C = ctx.C;
  const box = ctx.box, geo = ctx.geo, glow = ctx.glow, obstacle = ctx.obstacle;

  // ------------------------------------------------------------
  // Orientation helpers: a piece runs along local X at (ox, oz).
  // axis 'x' -> local X = world X, local Z = world Z.
  // axis 'z' -> local X = world -Z, local Z = world +X.
  // ------------------------------------------------------------
  function boxAxis(axis, ox, oz, sx, sy, sz, lx, ly, lz, c, yaw) {
    if (axis === 'x') box([sx, sy, sz], [ox + lx, ly, oz + lz], c, yaw ? [0, yaw, 0] : undefined);
    else box([sz, sy, sx], [ox + lz, ly, oz - lx], c, yaw ? [0, yaw + Math.PI / 2, 0] : undefined);
  }
  function glowAxis(axis, ox, oz, sx, sy, sz, lx, ly, lz, c) {
    if (axis === 'x') glow([sx, sy, sz], [ox + lx, ly, oz + lz], c);
    else glow([sz, sy, sx], [ox + lz, ly, oz - lx], c);
  }
  function gemOcta(axis, ox, oz, s, lx, ly, lz, c) {
    if (axis === 'x') glow([s[0], s[1], s[2]], [ox + lx, ly, oz + lz], c, [0, 0, 0], 'octa');
    else glow([s[2], s[1], s[0]], [ox + lz, ly, oz - lx], c, [0, 0, 0], 'octa');
  }

  // ============================================================
  // 1. BROKEN TOMB WALLS (hard cover: blocks movement and shots)
  // ============================================================
  function tombWall(ox, oz, axis, len, variant) {
    const P = (sx, sy, sz, lx, ly, lz, c, yaw) => boxAxis(axis, ox, oz, sx, sy, sz, lx, ly, lz, c, yaw || 0);
    const G = (sx, sy, sz, lx, ly, lz, c) => glowAxis(axis, ox, oz, sx, sy, sz, lx, ly, lz, c);
    const half = len / 2;

    // stepped base slab (full 2.1 m thickness matches the obstacle depth)
    P(len, 0.30, 2.10, 0, 0.15, 0, C.STONE_D);
    P(len - 0.22, 0.20, 1.94, 0, 0.40, 0, C.STONE_M);

    // end posts with gold bands, caps and glowing gems
    const postX = half - 0.42;
    for (const s of [-1, 1]) {
      P(0.84, 2.66, 2.10, s * postX, 1.63, 0, C.STONE);          // y 0.30..2.96
      P(1.00, 0.22, 2.26, s * postX, 0.62, 0, C.GOLD_D);
      P(1.00, 0.22, 2.26, s * postX, 2.12, 0, C.GOLD_D);
      P(0.96, 0.16, 2.22, s * postX, 2.88, 0, C.GOLD);
      P(0.70, 0.14, 0.70, s * postX, 2.99, 0, C.STONE_L);
      P(0.52, 0.20, 0.52, s * postX, 1.06, 0, C.STONE_T);
      G(0.12, 1.50, 0.05, s * postX, 1.70, 1.075, C.GLOW);
      G(0.12, 1.50, 0.05, s * postX, 1.70, -1.075, C.GLOW);
      gemOcta(axis, ox, oz, [0.30, 0.42, 0.30], s * postX, 3.20, 0, C.GLOW_HOT);
    }

    // inner rune wall between the posts
    const inner = len - 1.70;
    P(inner, 1.86, 1.78, 0, 1.43, 0, C.STONE);                 // y 0.50..2.36
    P(inner - 0.06, 0.14, 1.88, 0, 2.28, 0, C.STONE_D);
    P(inner + 0.04, 0.16, 1.92, 0, 0.62, 0, C.GOLD);
    P(inner + 0.02, 0.10, 1.86, 0, 0.78, 0, C.GOLD_D);

    // carved relief panels, cartouches and glowing runes on both faces
    for (const s of [-1, 1]) {
      P(inner * 0.34, 1.05, 0.08, -inner * 0.23, 1.48, s * 0.91, C.STONE_L);
      P(inner * 0.34, 1.05, 0.08, inner * 0.23, 1.48, s * 0.91, C.STONE_L);
      P(inner * 0.26, 0.16, 0.11, -inner * 0.23, 2.12, s * 0.92, C.STONE_T);
      P(inner * 0.26, 0.16, 0.11, inner * 0.23, 2.12, s * 0.92, C.STONE_T);
      G(0.11, 0.78, 0.05, -inner * 0.23, 1.46, s * 0.975, C.GLOW);
      G(0.11, 0.78, 0.05, inner * 0.23, 1.46, s * 0.975, C.GLOW);
      G(0.20, 0.20, 0.05, -inner * 0.23, 1.92, s * 0.985, C.GLOW_HOT);
      G(inner - 0.62, 0.07, 0.05, 0, 0.95, s * 0.905, C.GLOW_HOT);
    }

    // broken crown: four blocks of uneven height with gold caps
    const shapes = [
      [0.38, 0.14, 0.56, 0.06],
      [0.10, 0.50, 0.22, 0.40],
      [0.54, 0.24, 0.08, 0.32],
      [0.18, 0.06, 0.44, 0.26],
    ];
    const tops = shapes[variant % shapes.length];
    const n = 4, bw = inner / n;
    for (let i = 0; i < n; i++) {
      const bh = 0.10 + tops[i] * 0.8;
      const cxL = -inner / 2 + bw * (i + 0.5);
      P(bw - 0.07, bh, 1.56, cxL, 2.36 + bh / 2, 0, i % 2 ? C.STONE_M : C.STONE);
      if (tops[i] > 0.2) P(bw - 0.02, 0.10, 1.68, cxL, 2.36 + bh + 0.05, 0, C.GOLD);
      if (tops[i] >= 0.5) gemOcta(axis, ox, oz, [0.22, 0.30, 0.22], cxL, 2.36 + bh + 0.22, 0, C.GLOW_HOT);
    }

    obstacle(axis === 'x'
      ? { x: ox, z: oz, hx: half + 0.1, hz: 1.05, h: 2.9 }
      : { x: ox, z: oz, hx: 1.05, hz: half + 0.1, h: 2.9 });
  }

  // ============================================================
  // 2. SARCOPHAGI (block movement; shots fly over at h 1.1)
  // ============================================================
  function sarcophagus(ox, oz, axis, variant) {
    const P = (sx, sy, sz, lx, ly, lz, c, yaw) => boxAxis(axis, ox, oz, sx, sy, sz, lx, ly, lz, c, yaw || 0);
    const G = (sx, sy, sz, lx, ly, lz, c) => glowAxis(axis, ox, oz, sx, sy, sz, lx, ly, lz, c);
    const dir = variant % 2 ? 1 : -1;

    // base is exactly 3.9 x 2.1 -> obstacle 1.95 x 1.05
    P(3.90, 0.26, 2.10, 0, 0.13, 0, C.STONE_D);
    P(3.62, 0.16, 1.88, 0, 0.34, 0, C.STONE_M);
    P(3.34, 0.52, 1.64, 0, 0.68, 0, C.STONE);                  // chest y 0.42..0.94
    P(3.40, 0.12, 1.72, 0, 0.90, 0, C.GOLD);                   // gold band
    P(3.14, 0.12, 1.48, 0, 1.02, 0, C.STONE_L);                // lid y 0.96..1.08
    P(2.45, 0.07, 0.16, 0, 1.11, 0.60, C.GOLD_D);
    P(2.45, 0.07, 0.16, 0, 1.11, -0.60, C.GOLD_D);

    // corner posts + gold caps
    for (const ix of [-1, 1]) for (const iz of [-1, 1]) {
      P(0.26, 1.02, 0.26, ix * 1.72, 0.51, iz * 0.88, C.STONE_T);
      P(0.34, 0.10, 0.34, ix * 1.72, 1.06, iz * 0.88, C.GOLD);
    }

    // gold end bands on the chest faces
    for (const ix of [-1, 1]) P(0.07, 0.50, 1.72, ix * 1.68, 0.68, 0, C.GOLD_D);

    // carved cartouche + glowing runes on both long faces
    for (const s of [-1, 1]) {
      P(1.15, 0.34, 0.06, -0.35, 0.68, s * 0.84, C.STONE_T);
      G(0.86, 0.07, 0.05, -0.35, 0.70, s * 0.885, C.GLOW);
      G(0.16, 0.26, 0.05, 0.50, 0.68, s * 0.84, C.GLOW_HOT);
      G(0.34, 0.07, 0.05, 0.86, 0.68, s * 0.84, C.GLOW);
      G(0.07, 0.22, 0.05, -1.05, 0.68, s * 0.84, C.GLOW);
    }

    // stone effigy lying on the lid (flat; everything stays below 1.24 m)
    P(1.45, 0.12, 0.44, -0.18 * dir, 1.15, 0, C.STONE_L);       // 1.09..1.21
    P(0.32, 0.14, 0.34, -1.02 * dir, 1.15, 0, C.STONE_T);       // head 1.08..1.22
    P(0.24, 0.08, 0.42, -1.02 * dir, 1.20, 0, C.GOLD_D);        // headdress 1.16..1.24
    P(0.62, 0.08, 0.12, -0.52 * dir, 1.16, 0.17, C.STONE_T);    // arms
    P(0.62, 0.08, 0.12, -0.52 * dir, 1.16, -0.17, C.STONE_T);
    P(0.62, 0.08, 0.14, 0.62 * dir, 1.14, 0, C.STONE_L);        // legs
    G(0.08, 0.05, 0.2, -1.17 * dir, 1.20, 0, C.GLOW);           // glowing eye band

    obstacle(axis === 'x'
      ? { x: ox, z: oz, hx: 1.95, hz: 1.05, h: 1.1 }
      : { x: ox, z: oz, hx: 1.05, hz: 1.95, h: 1.1 });
  }

  // ============================================================
  // 3. COLUMNS (one broken, one intact)
  // ============================================================
  function column(cx, cz, broken, variant) {
    // octagonal plinth stays inside the r = 1.25 circle obstacle
    box([1.72, 0.30, 1.72], [cx, 0.15, cz], C.STONE_D);
    box([1.72, 0.26, 1.72], [cx, 0.13, cz], C.STONE_M, [0, Math.PI / 4, 0]);
    box([1.10, 0.24, 1.10], [cx, 0.42, cz], C.STONE_L, [0, Math.PI / 4, 0]);
    geo('cyl', [1.30, 0.18, 1.30], [cx, 0.63, cz], C.STONE_M);
    geo('cyl', [1.12, 0.10, 1.12], [cx, 0.77, cz], C.GOLD);

    const shaftTop = broken ? 2.95 : 3.92;
    const shaftH = shaftTop - 0.80;
    geo('cylHi', [0.90, shaftH, 0.90], [cx, 0.80 + shaftH / 2, cz], C.STONE);

    // diagonal stone ribs
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box([0.09, shaftH - 0.22, 0.09], [cx + sx * 0.34, 0.80 + shaftH / 2, cz + sz * 0.34], C.STONE_L);
    }
    // gold collars
    geo('cyl', [1.00, 0.12, 1.00], [cx, 1.05, cz], C.GOLD);
    if (!broken) geo('cyl', [1.00, 0.12, 1.00], [cx, 3.55, cz], C.GOLD);

    // glowing rune channels on the four cardinal faces
    for (const s of [-1, 1]) {
      glow([0.07, broken ? 1.3 : 1.9, 0.05], [cx + s * 0.475, broken ? 1.95 : 2.35, cz], C.GLOW);
      glow([0.05, broken ? 1.3 : 1.9, 0.07], [cx, broken ? 1.95 : 2.35, cz + s * 0.475], C.GLOW);
    }

    if (broken) {
      // shattered top with embers
      geo('coneLo', [0.26, 0.86, 0.26], [cx + 0.14, shaftTop + 0.32, cz - 0.06], C.STONE_L, [0.2, 0, 0.28]);
      geo('coneLo', [0.20, 0.62, 0.20], [cx - 0.20, shaftTop + 0.22, cz + 0.12], C.STONE_L, [-0.26, 0, -0.30]);
      geo('coneLo', [0.16, 0.50, 0.16], [cx + 0.02, shaftTop + 0.16, cz + 0.26], C.STONE_M, [0.30, 0, 0.05]);
      glow([0.44, 0.14, 0.44], [cx, shaftTop + 0.05, cz], C.GLOW_DIM);
      glow([0.22, 0.34, 0.22], [cx - 0.05, shaftTop + 0.24, cz - 0.08], C.GLOW, [0.1, 0.4, 0.1], 'octa');
      obstacle({ circle: true, x: cx, z: cz, r: 1.25, h: 3.6 });
    } else {
      // capital: stacked rotated blocks + gold cap + big glowing crystal
      box([1.44, 0.26, 1.44], [cx, shaftTop + 0.14, cz], C.STONE_L, [0, Math.PI / 4, 0]);
      box([1.12, 0.18, 1.12], [cx, shaftTop + 0.34, cz], C.GOLD, [0, Math.PI / 4, 0]);
      glow([0.58, 0.84, 0.58], [cx, shaftTop + 0.92, cz], C.GLOW_HOT, [0, 0.4 + variant * 0.3, 0], 'octa');
      glow([0.18, 0.42, 0.18], [cx + 0.38, shaftTop + 0.72, cz - 0.2], C.GLOW, [0.2, 0, -0.3], 'octa');
      glow([0.18, 0.42, 0.18], [cx - 0.38, shaftTop + 0.72, cz + 0.2], C.GLOW, [-0.2, 0, 0.3], 'octa');
      obstacle({ circle: true, x: cx, z: cz, r: 1.25, h: 5.2 });
    }
  }

  // ============================================================
  // 4. RUNE OBELISKS (circle r 0.9)
  // ============================================================
  function runeObelisk(cx, cz, variant) {
    // octagonal plinth: max radius 0.89 <= 0.9
    box([1.26, 0.28, 1.26], [cx, 0.14, cz], C.STONE_D);
    box([1.26, 0.24, 1.26], [cx, 0.12, cz], C.STONE_M, [0, Math.PI / 4, 0]);
    geo('cyl', [0.98, 0.16, 0.98], [cx, 0.36, cz], C.STONE_L);
    geo('cyl', [1.06, 0.08, 1.06], [cx, 0.48, cz], C.GOLD);

    // tapering shaft tiers with gold bands
    box([0.74, 1.05, 0.74], [cx, 1.06, cz], C.STONE);
    box([0.80, 0.10, 0.80], [cx, 1.62, cz], C.GOLD);
    box([0.62, 1.00, 0.62], [cx, 2.17, cz], C.STONE_M);
    box([0.68, 0.09, 0.68], [cx, 2.71, cz], C.GOLD_D);
    box([0.50, 0.95, 0.50], [cx, 3.23, cz], C.STONE);
    box([0.56, 0.10, 0.56], [cx, 3.75, cz], C.GOLD);
    box([0.44, 0.22, 0.44], [cx, 3.91, cz], C.STONE_T);
    glow([0.30, 0.46, 0.30], [cx, 4.40, cz], C.GLOW_HOT, [0, 0.5 + variant * 0.4, 0], 'octa');

    // corner studs on tier 1
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box([0.10, 0.94, 0.10], [cx + sx * 0.34, 1.06, cz + sz * 0.34], C.GOLD_D);
    }

    // glowing runes on all four faces of tiers 1 and 2
    for (const s of [-1, 1]) {
      glow([0.06, 0.72, 0.12], [cx + s * 0.38, 1.06, cz], C.GLOW);
      glow([0.12, 0.72, 0.06], [cx, 1.06, cz + s * 0.38], C.GLOW);
      glow([0.06, 0.56, 0.10], [cx + s * 0.32, 2.17, cz], C.GLOW_HOT);
      glow([0.10, 0.56, 0.06], [cx, 2.17, cz + s * 0.32], C.GLOW_HOT);
    }

    obstacle({ circle: true, x: cx, z: cz, r: 0.9, h: 4.6 });
  }

  // ============================================================
  // 5. CRYSTAL SPIRES (four corners, circle r 1.6)
  // ============================================================
  function crystalSpire(cx, cz, variant) {
    // octagonal base: half 1.12, circumradius 1.58 <= 1.6
    box([2.24, 0.34, 2.24], [cx, 0.17, cz], C.STONE_D);
    box([2.24, 0.28, 2.24], [cx, 0.15, cz], C.STONE_M, [0, Math.PI / 4, 0]);
    box([1.60, 0.26, 1.60], [cx, 0.47, cz], C.STONE_L, [0, Math.PI / 4, 0]);
    geo('cyl', [1.70, 0.12, 1.70], [cx, 0.66, cz], C.GOLD);
    geo('cyl', [1.20, 0.32, 1.20], [cx, 0.88, cz], C.STONE);

    // central crystal + satellites (additive glow)
    glow([1.24, 3.50, 1.24], [cx, 2.52, cz], C.GLOW_HOT, [0, 0.4 + variant * 0.3, 0], 'octa');
    glow([0.86, 2.60, 0.86], [cx + 0.74, 1.95, cz + 0.32], C.GLOW, [0.14, 0.3, -0.34], 'octa');
    glow([0.76, 2.30, 0.76], [cx - 0.68, 1.82, cz - 0.36], 0x4fe89e, [-0.2, 0.5, 0.3], 'octa');
    glow([0.60, 1.90, 0.60], [cx + 0.22, 1.62, cz - 0.72], C.GLOW_HOT, [-0.3, 0.2, 0.15], 'octa');

    // dark stone shards cradling the crystals
    geo('coneLo', [0.62, 2.00, 0.62], [cx + 0.82, 1.86, cz - 0.46], C.STONE_T, [0.14, 0, -0.34]);
    geo('coneLo', [0.56, 1.80, 0.56], [cx - 0.76, 1.72, cz + 0.50], C.STONE_T, [-0.18, 0, 0.32]);
    geo('coneLo', [0.46, 1.50, 0.46], [cx - 0.16, 1.55, cz - 0.82], C.STONE_L, [-0.32, 0, 0.08]);
    geo('coneLo', [0.40, 1.20, 0.40], [cx + 0.16, 1.42, cz + 0.84], C.STONE_L, [0.30, 0, -0.05]);

    // four corner lamp posts with gold caps and glowing gems
    for (const ix of [-1, 1]) for (const iz of [-1, 1]) {
      box([0.28, 0.78, 0.28], [cx + ix * 1.0, 0.73, cz + iz * 1.0], C.STONE_L);
      geo('coneLo', [0.38, 0.34, 0.38], [cx + ix * 1.0, 1.25, cz + iz * 1.0], C.GOLD);
      glow([0.16, 0.26, 0.16], [cx + ix * 1.0, 1.52, cz + iz * 1.0], C.GLOW, [0, 0, 0], 'octa');
    }

    // glowing inlay strips on the four base faces
    for (const s of [-1, 1]) {
      glow([0.9, 0.08, 0.05], [cx, 0.28, cz + s * 1.125], C.GLOW_DIM);
      glow([0.05, 0.08, 0.9], [cx + s * 1.125, 0.28, cz], C.GLOW_DIM);
    }

    obstacle({ circle: true, x: cx, z: cz, r: 1.6, h: 4.4 });
  }

  // ============================================================
  // 6. LOW RUBBLE (no obstacle, every part under 0.4 m)
  // ============================================================
  function rubble(x, z, v) {
    const a = [0.35, 1.15, 2.05, 0.7][v % 4];
    box([1.5, 0.14, 1.0], [x, 0.07, z], C.STONE_D, [0, a, 0]);
    box([0.70, 0.24, 0.50], [x + 0.22, 0.12, z + 0.10], C.STONE, [0.06, a + 0.5, 0.10]);
    box([0.42, 0.20, 0.36], [x - 0.32, 0.10, z + 0.16], C.STONE_M, [-0.06, a - 0.4, 0.08]);
    box([0.30, 0.10, 0.20], [x + 0.08, 0.20, z - 0.24], C.GOLD_D, [0, a + 0.2, 0]);
    box([0.50, 0.12, 0.30], [x + 0.58, 0.06, z - 0.12], C.STONE_L, [0, a + 0.9, 0]);
    glow([0.16, 0.26, 0.16], [x - 0.26, 0.18, z - 0.18], v % 2 ? C.GLOW : C.GLOW_HOT, [0.2, a, 0.25], 'octa');
  }

  // ============================================================
  // LAYOUT — four quadrants, lanes and cover
  // ============================================================
  // Hard cover: broken tomb walls
  tombWall(-16.5, 7.2, 'x', 6.2, 0);      // south-west
  tombWall(7.2, -17.5, 'z', 6.2, 1);      // north-east
  tombWall(-8.0, 21.5, 'z', 5.4, 2);      // south-west (near spawn, right of lane)
  tombWall(22.0, 7.6, 'x', 6.8, 3);       // south-east
  tombWall(17.5, -21.5, 'x', 6.6, 0);     // north-east
  tombWall(-21.0, -8.0, 'z', 6.8, 2);     // north-west
  tombWall(-19.0, -21.0, 'x', 7.0, 1);    // north-west
  tombWall(25.0, 20.5, 'z', 5.8, 3);      // south-east

  // Low tombs: block movement, shots fly over
  sarcophagus(-14.0, 2.5, 'x', 0);
  sarcophagus(13.5, 2.0, 'z', 1);
  sarcophagus(-5.5, -14.0, 'x', 2);
  sarcophagus(6.6, 13.2, 'z', 3);
  sarcophagus(25.5, -15.5, 'z', 0);
  sarcophagus(-24.0, 15.5, 'x', 1);

  // Columns (one broken, one intact)
  column(-20.5, 11.0, true, 0);
  column(20.5, -10.5, false, 1);

  // Rune obelisks
  runeObelisk(-5.0, 27.5, 0);
  runeObelisk(5.0, -27.5, 1);

  // Crystal spires in the four corners
  crystalSpire(27.8, 27.6, 0);
  crystalSpire(-27.8, 27.6, 1);
  crystalSpire(-27.8, -27.6, 2);
  crystalSpire(27.8, -27.6, 3);

  // Low rubble (decor only, no obstacles)
  rubble(-6.6, 11.5, 0);
  rubble(8.0, 9.5, 1);
  rubble(-11.5, -9.5, 2);
  rubble(11.0, -24.0, 3);
  rubble(-24.5, -1.5, 0);
  rubble(20.0, 14.0, 1);
  rubble(-14.5, 20.5, 2);
  rubble(15.0, 26.5, 3);
}
