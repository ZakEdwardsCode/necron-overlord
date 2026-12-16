// map/core.js — central tomb core of the Necron arena (the hero landmark).
// Exported: build(ctx). Everything stays within 10.2 m of the arena centre.
// Collision: the 8.6 x 8.6 m stepped plinth + tower is ONE box obstacle
// { x:0, z:0, hx:4.3, hz:4.3, h:9 }. The six outer crystal braziers at radius
// 8.95 m each carry a circle obstacle (r 0.88, h 1.8). The ring corridor
// radius 5.6..8.0 m is completely free of obstacles.

export function build(ctx) {
  const C = ctx.C;
  const box = ctx.box, geo = ctx.geo, glow = ctx.glow, beam = ctx.beam, obstacle = ctx.obstacle;

  // ------------------------------------------------------------------
  // Helpers: the four vertical faces of the square core (front = +Z = hero face)
  // fb/fg: w = width along the face, h = height, d = thickness outward,
  //        a = sideways offset along the face, out = distance from the centre axis.
  // ------------------------------------------------------------------
  const faces = [
    { nx: 0, nz: 1, axis: 'z', hero: true },
    { nx: 1, nz: 0, axis: 'x' },
    { nx: 0, nz: -1, axis: 'z' },
    { nx: -1, nz: 0, axis: 'x' },
  ];
  function fb(f, w, h, d, a, y, out, c) {
    if (f.axis === 'z') box([w, h, d], [a, y, f.nz * out], c);
    else box([d, h, w], [f.nx * out, y, a], c);
  }
  function fg(f, w, h, d, a, y, out, c, geoName) {
    if (f.axis === 'z') glow([w, h, d], [a, y, f.nz * out], c, undefined, geoName);
    else glow([d, h, w], [f.nx * out, y, a], c, undefined, geoName);
  }
  function allBox(w, h, d, a, y, out, c) { for (const f of faces) fb(f, w, h, d, a, y, out, c); }
  function allGlow(w, h, d, a, y, out, c) { for (const f of faces) fg(f, w, h, d, a, y, out, c); }
  function goldTrimTop(w, y, c, strip = 0.2) {
    // thin gold inlay strips along the four top edges of a square tier
    const e = w / 2 - 0.15, len = w - 0.32;
    for (const s of [-1, 1]) {
      box([len, 0.05, strip], [0, y, s * e], c);
      box([strip, 0.05, len], [s * e, y, 0], c);
    }
  }

  // ==================================================================
  // 1. STEPPED PLINTH  (bottom tier 8.6 x 8.6 m = exact obstacle footprint)
  // ==================================================================
  // tier 0 (0 .. 0.22)
  box([8.6, 0.22, 8.6], [0, 0.11, 0], C.STONE_D);
  goldTrimTop(8.6, 0.25, C.GOLD);
  // gold corner brackets with tiny glow lamps
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box([0.46, 0.3, 0.46], [sx * 4.05, 0.27, sz * 4.05], C.GOLD_D);
    box([0.26, 0.1, 0.26], [sx * 4.05, 0.4, sz * 4.05], C.GOLD);
    glow([0.16, 0.08, 0.16], [sx * 4.05, 0.47, sz * 4.05], C.GLOW_HOT);
  }
  // tier 1 (0.22 .. 0.46)
  box([8.1, 0.24, 8.1], [0, 0.34, 0], C.STONE);
  allGlow(0.52, 0.08, 0.06, 0, 0.34, 4.06, C.GLOW_DIM);
  for (const f of faces) fg(f, 0.16, 0.16, 0.07, 0.62, 0.34, 4.06, C.GLOW_DIM, 'octa');
  // tier 2 (0.46 .. 0.72)
  box([7.5, 0.26, 7.5], [0, 0.59, 0], C.STONE_M);
  goldTrimTop(7.5, 0.745, C.GOLD_D, 0.18);
  // tier 3 (0.72 .. 1.0) with rune inlays on every face
  box([6.8, 0.28, 6.8], [0, 0.86, 0], C.STONE_L);
  allGlow(0.7, 0.1, 0.06, 0, 0.86, 3.42, C.GLOW);
  allGlow(0.18, 0.18, 0.07, 0.62, 0.86, 3.42, C.GLOW_HOT);
  // top deck (1.0 .. 1.2)
  box([6.0, 0.2, 6.0], [0, 1.1, 0], C.STONE_T);
  goldTrimTop(6.0, 1.225, C.GOLD, 0.18);
  // glowing rune circuit on the top deck (half 2.45)
  for (const s of [-1, 1]) {
    glow([4.9, 0.045, 0.1], [0, 1.223, s * 2.45], C.GLOW_DIM);
    glow([0.1, 0.045, 4.9], [s * 2.45, 1.223, 0], C.GLOW_DIM);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    glow([0.26, 0.06, 0.26], [sx * 2.45, 1.23, sz * 2.45], C.GLOW_HOT);
  }

  // ==================================================================
  // 2. TOWER — base shoulder, rune shaft, cornice, upper shrine, pyramid cap
  // ==================================================================
  // shoulder block + gold band (1.2 .. 1.91)
  box([4.3, 0.55, 4.3], [0, 1.475, 0], C.STONE_L);
  box([4.46, 0.16, 4.46], [0, 1.83, 0], C.GOLD);
  // main shaft (1.85 .. 6.05)
  box([3.6, 4.2, 3.6], [0, 3.95, 0], C.STONE_D);
  // corner ribs + gold feet, mid brackets, caps
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box([0.58, 4.72, 0.58], [sx * 1.72, 3.9, sz * 1.72], C.STONE_M);
    box([0.78, 0.2, 0.78], [sx * 1.72, 1.85, sz * 1.72], C.GOLD_D);
    box([0.68, 0.14, 0.68], [sx * 1.72, 4.12, sz * 1.72], C.GOLD_D);
    box([0.78, 0.2, 0.78], [sx * 1.72, 6.32, sz * 1.72], C.GOLD);
  }
  // lower cornice stack (6.05 .. 6.63)
  box([4.5, 0.3, 4.5], [0, 6.2, 0], C.STONE_L);
  box([4.68, 0.16, 4.68], [0, 6.43, 0], C.GOLD);
  box([4.1, 0.12, 4.1], [0, 6.57, 0], C.STONE_T);
  // upper shrine block (6.63 .. 8.58) with corner pillars
  box([2.9, 1.95, 2.9], [0, 7.605, 0], C.STONE);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box([0.44, 2.15, 0.44], [sx * 1.44, 7.605, sz * 1.44], C.STONE_L);
    box([0.6, 0.14, 0.6], [sx * 1.44, 6.72, sz * 1.44], C.GOLD_D);
    box([0.6, 0.14, 0.6], [sx * 1.44, 8.72, sz * 1.44], C.GOLD);
  }
  // upper cornice + gold band (8.71 .. 9.13)
  box([3.42, 0.26, 3.42], [0, 8.84, 0], C.STONE_T);
  box([3.6, 0.16, 3.6], [0, 9.05, 0], C.GOLD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box([0.3, 0.3, 0.3], [sx * 1.78, 9.05, sz * 1.78], C.GOLD);
  }
  // pyramid cap (9.13 .. ~10.53) + gold finial
  geo('cone', [2.55, 1.4, 2.55], [0, 9.83, 0], C.STONE_L, [0, Math.PI / 4, 0]);
  geo('cone', [0.8, 0.65, 0.8], [0, 10.62, 0], C.GOLD, [0, Math.PI / 4, 0]);

  // ------------------------------------------------------------------
  // 2a. Rune panels on the main shaft (yellow-gold frames, glowing glyphs)
  //     Hero (south) face carries a big glowing ANKH; other faces carry rune columns.
  // ------------------------------------------------------------------
  for (const f of faces) {
    // obsidian inset panel + gold frame
    fb(f, 1.62, 3.4, 0.08, 0, 3.95, 1.79, C.OBSIDIAN);
    fb(f, 1.84, 0.14, 0.16, 0, 5.63, 1.84, C.GOLD);
    fb(f, 1.84, 0.14, 0.16, 0, 2.27, 1.84, C.GOLD);
    fb(f, 0.14, 3.5, 0.16, 0.85, 3.95, 1.84, C.GOLD);
    fb(f, 0.14, 3.5, 0.16, -0.85, 3.95, 1.84, C.GOLD);
    // frame corner rivets
    for (const sa of [-1, 1]) for (const sy of [-1, 1]) {
      fb(f, 0.16, 0.16, 0.2, sa * 0.85, 3.95 + sy * 1.75, 1.84, C.GOLD_D);
    }
    // glow dentils under the cornice
    for (const a of [-0.55, 0, 0.55]) fg(f, 0.32, 0.14, 0.07, a, 5.86, 1.85, C.GLOW);

    if (f.hero) {
      // ANKH: loop + stem + crossbar
      fg(f, 1.0, 1.0, 0.5, 0, 4.5, 1.87, C.GLOW_HOT, 'torus');
      fg(f, 0.2, 1.42, 0.06, 0, 3.24, 1.865, C.GLOW_HOT);
      fg(f, 1.08, 0.2, 0.06, 0, 3.56, 1.865, C.GLOW_HOT);
      // flanking glyph bars
      for (const sa of [-1, 1]) for (const y of [2.9, 4.0, 5.1]) {
        fg(f, 0.2, 0.12, 0.06, sa * 0.58, y, 1.865, C.GLOW);
      }
      fg(f, 0.26, 0.26, 0.08, 0, 5.38, 1.87, C.GLOW, 'octa');
    } else {
      // rune column + glyph rows
      fg(f, 0.16, 2.8, 0.06, 0, 3.95, 1.865, C.GLOW);
      for (const y of [2.9, 3.45, 4.0, 4.55, 5.1]) {
        for (const sa of [-1, 1]) fg(f, 0.42, 0.11, 0.06, sa * 0.38, y, 1.865, C.GLOW_DIM);
      }
      fg(f, 0.26, 0.26, 0.08, 0, 5.38, 1.87, C.GLOW_HOT, 'octa');
    }
  }

  // ------------------------------------------------------------------
  // 2b. Upper shrine rune slots on each face
  // ------------------------------------------------------------------
  for (const f of faces) {
    fb(f, 0.92, 1.44, 0.08, 0, 7.6, 1.45, C.OBSIDIAN);
    fb(f, 1.1, 0.1, 0.12, 0, 8.34, 1.48, C.GOLD);
    fb(f, 1.1, 0.1, 0.12, 0, 6.86, 1.48, C.GOLD);
    fb(f, 0.1, 1.58, 0.12, 0.55, 7.6, 1.48, C.GOLD);
    fb(f, 0.1, 1.58, 0.12, -0.55, 7.6, 1.48, C.GOLD);
    fg(f, 0.2, 1.08, 0.06, 0, 7.6, 1.5, C.GLOW_HOT);
    for (const sa of [-1, 1]) fg(f, 0.14, 0.62, 0.06, sa * 0.33, 7.6, 1.5, C.GLOW);
  }

  // ------------------------------------------------------------------
  // 2c. Winged solar emblem on the south cornice (hero view)
  // ------------------------------------------------------------------
  geo('torus', [0.74, 0.74, 0.55], [0, 6.2, 2.32], C.GOLD);
  glow([0.52, 0.52, 0.2], [0, 6.2, 2.34], C.GLOW_HOT, undefined, 'octa');
  for (const s of [-1, 1]) {
    box([0.78, 0.24, 0.12], [s * 0.95, 6.22, 2.31], C.GOLD);
    box([0.6, 0.18, 0.12], [s * 1.5, 6.25, 2.31], C.GOLD);
    box([0.38, 0.12, 0.12], [s * 1.95, 6.28, 2.31], C.GOLD);
    glow([0.16, 0.09, 0.06], [s * 1.5, 6.25, 2.38], C.GLOW);
  }

  // ==================================================================
  // 3. FLOATING CRYSTAL CORE + GOLD RINGS + SKY BEAM
  // ==================================================================
  // four gold prongs holding the crystal
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box([0.16, 0.78, 0.16], [sx * 0.68, 10.86, sz * 0.68], C.GOLD);
    glow([0.24, 0.32, 0.24], [sx * 0.68, 11.34, sz * 0.68], C.GLOW_HOT, undefined, 'octa');
  }
  // crystal (outer glow + hot inner core)
  glow([1.35, 2.3, 1.35], [0, 11.8, 0], C.GLOW, undefined, 'octa');
  glow([0.78, 1.35, 0.78], [0, 11.8, 0], C.GLOW_HOT, undefined, 'octa');
  // gold ring around crystal (horizontal) + tilted glow halo ring
  geo('torus', [2.7, 2.7, 2.7], [0, 11.8, 0], C.GOLD, [Math.PI / 2, 0, 0]);
  glow([2.1, 2.1, 2.1], [0, 11.8, 0], C.GLOW_HOT, [Math.PI / 2, 0, 0.6], 'torus');
  // gold shards orbiting the ring
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    geo('octa', [0.3, 0.5, 0.3], [Math.sin(a) * 1.95, 11.8 + (i % 2 ? 0.28 : -0.28), Math.cos(a) * 1.95], C.GOLD);
  }
  // energy beam into the sky (soft wide + bright narrow core)
  beam([1.5, 30, 1.5], [0, 26.4, 0], 0x2fbf85);
  beam([0.46, 31, 0.46], [0, 27.2, 0], 0x9dffd0);

  // ==================================================================
  // 4. FOUR CORNER OBELISK LANTERNS (on the plinth steps, inside the main obstacle)
  // ==================================================================
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = sx * 3.2, pz = sz * 3.2;
    box([0.92, 0.55, 0.92], [px, 0.995, pz], C.STONE_M);        // base (0.72 .. 1.27)
    box([1.0, 0.1, 1.0], [px, 1.3, pz], C.GOLD_D);              // base band
    box([0.52, 1.75, 0.52], [px, 2.22, pz], C.STONE_L);         // shaft (1.345 .. 3.095)
    box([0.68, 0.14, 0.68], [px, 3.13, pz], C.GOLD);            // collar
    geo('cone', [0.78, 0.72, 0.78], [px, 3.53, pz], C.STONE, [0, Math.PI / 4, 0]); // cap
    glow([0.5, 0.8, 0.5], [px, 4.12, pz], C.GLOW_HOT, undefined, 'octa');          // crystal
    glow([0.28, 0.44, 0.28], [px, 4.14, pz], C.GLOW, undefined, 'octa');
    // rune strips on the outward x and outward z faces
    glow([0.06, 1.0, 0.12], [px + sx * 0.275, 2.2, pz], C.GLOW);
    glow([0.12, 1.0, 0.06], [px, 2.2, pz + sz * 0.275], C.GLOW);
    // tiny gold ankh-like finial base
    box([0.36, 0.1, 0.36], [px, 3.78, pz], C.GOLD);
  }

  // ==================================================================
  // 5. OUTER RING — six rune crystal braziers at radius 8.95 m
  //    (angles avoid the south approach lane and the north lane)
  // ==================================================================
  const ringR = 8.95;
  for (const deg of [30, 90, 150, 210, 270, 330]) {
    const a = deg * Math.PI / 180;
    const x = Math.sin(a) * ringR, z = Math.cos(a) * ringR;
    // stepped base
    box([1.35, 0.24, 1.35], [x, 0.12, z], C.STONE_D);
    box([1.1, 0.3, 1.1], [x, 0.39, z], C.STONE);
    box([0.82, 0.16, 0.82], [x, 0.62, z], C.STONE_M);
    // pedestal
    box([0.56, 0.72, 0.56], [x, 1.06, z], C.STONE_L);
    // gold collar + bowl
    box([0.72, 0.12, 0.72], [x, 1.48, z], C.GOLD);
    geo('cyl', [1.15, 0.22, 1.15], [x, 1.64, z], C.STONE_T);
    geo('cyl', [1.27, 0.1, 1.27], [x, 1.77, z], C.GOLD);
    // rune lights on the four pedestal faces
    glow([0.2, 0.44, 0.06], [x, 1.06, z + 0.3], C.GLOW);
    glow([0.2, 0.44, 0.06], [x, 1.06, z - 0.3], C.GLOW);
    glow([0.06, 0.44, 0.2], [x + 0.3, 1.06, z], C.GLOW);
    glow([0.06, 0.44, 0.2], [x - 0.3, 1.06, z], C.GLOW);
    // burning crystal flame (three stacked octahedra)
    glow([0.84, 1.1, 0.84], [x, 2.4, z], C.GLOW, undefined, 'octa');
    glow([0.44, 0.66, 0.44], [x, 2.42, z], C.GLOW_HOT, undefined, 'octa');
    glow([0.26, 0.5, 0.26], [x, 2.98, z], C.GLOW_HOT, undefined, 'octa');
    // collision: solid brazier base, blocks movement and shots
    obstacle({ circle: true, x, z, r: 0.88, h: 1.8 });
  }

  // ==================================================================
  // 6. MAIN OBSTACLE — the whole 8.6 x 8.6 m plinth + tower footprint
  // ==================================================================
  obstacle({ x: 0, z: 0, hx: 4.3, hz: 4.3, h: 9 });
}
