// map/walls.js — Necron tomb arena perimeter.
// Builds: raised terrace + glow kerb, four layered outer walls, stepped buttresses,
// battlement merlons with gold cone caps, four massive corner towers with crystals/beams,
// two sealed gate shrines on the east/west walls, and end pilasters at the north gate gap.
// Contract: export function build(ctx) using the shared map kit.
// Nothing solid enters the playable square |x|,|z| < 31.9. North side leaves a gap |x| < 8.2
// for the gate module; statues stand near (+-19.5, -36.5) so north buttresses there are skipped.

export function build(ctx) {
  const C = ctx.C;
  const INNER = 31.9;           // wall inner face is 35.6; terrace kerb starts exactly at 31.9
  const D_MID = 36.9;           // wall centre plane (inner 35.6, outer 38.2)

  // Side frame: u runs along the wall, d is distance from the arena centre outward.
  const SIDES = [
    { axis: 'z', sign: 1, kind: 'south' },
    { axis: 'z', sign: -1, kind: 'north' },
    { axis: 'x', sign: 1, kind: 'east' },
    { axis: 'x', sign: -1, kind: 'west' },
  ];
  const P = (sd, u, y, d) => (sd.axis === 'z' ? [u, y, sd.sign * d] : [sd.sign * d, y, u]);
  const S = (sd, lu, ly, ld) => (sd.axis === 'z' ? [lu, ly, ld] : [ld, ly, lu]);
  const B = (sd, u, y, d, lu, ly, ld, c) => ctx.box(S(sd, lu, ly, ld), P(sd, u, y, d), c);
  const G = (sd, u, y, d, lu, ly, ld, c = C.GLOW) => ctx.glow(S(sd, lu, ly, ld), P(sd, u, y, d), c);
  const O = (sd, u, y, d, lu, ly, ld, c = C.GLOW_HOT) => ctx.geo('octa', S(sd, lu, ly, ld), P(sd, u, y, d), c);
  const CN = (sd, u, y, d, lu, ly, ld, c = C.GOLD) => ctx.geo('cone', S(sd, lu, ly, ld), P(sd, u, y, d), c);

  // Grid reused by all wall segments (u from -35.4 to 35.4, bays 6.3 m apart).
  const BAYS = [-28.35, -22.05, -15.75, -9.45, -3.15, 3.15, 9.45, 15.75, 22.05, 28.35];
  const BUTTRESSES = [-31.5, -25.2, -18.9, -12.6, -6.3, 0, 6.3, 12.6, 18.9, 25.2, 31.5];
  const MERLONS = [-33.6, -29.4, -25.2, -21.0, -16.8, -12.6, -8.4, -4.2, 0, 4.2, 8.4, 12.6, 16.8, 21.0, 25.2, 29.4, 33.6];

  // =========================================================
  // 1. Raised terrace: kerb step 31.9..33.2 (top 0.28), main terrace 33.2..41.2 (top 0.55)
  // =========================================================
  function terrace(sd, u0, u1) {
    const uc = (u0 + u1) / 2, len = u1 - u0;
    // lower kerb step, inner face exactly at 31.9
    B(sd, uc, 0.14, 32.55, len, 0.28, 1.30, C.STONE_D);
    B(sd, uc, 0.295, 32.55, len - 0.04, 0.03, 1.26, C.STONE_M);
    B(sd, uc, 0.34, 32.10, len, 0.07, 0.25, C.GOLD);
    // glowing inlay line along the arena-facing kerb face
    G(sd, uc, 0.16, INNER, len - 0.5, 0.075, 0.06, C.GLOW);
    // main terrace
    B(sd, uc, 0.275, 37.20, len, 0.55, 8.00, C.STONE_M);
    B(sd, uc, 0.575, 33.34, len, 0.06, 0.22, C.GOLD);
    // paving seams across the main terrace
    const n = Math.max(1, Math.round(len / 6.3));
    for (let i = 1; i < n; i++) B(sd, u0 + (len * i) / n, 0.556, 37.2, 0.14, 0.014, 7.9, C.STONE_D);
  }

  // =========================================================
  // 2. Wall bay: dark inset panel, gold frame, glowing rune motif
  // =========================================================
  function bay(sd, uc, idx) {
    B(sd, uc, 4.40, 35.55, 3.95, 3.36, 0.10, C.STONE_D);          // recessed dark plate (front d=35.50)
    B(sd, uc, 6.055, 35.47, 4.20, 0.15, 0.14, C.GOLD);            // frame top
    B(sd, uc, 2.745, 35.47, 4.20, 0.15, 0.14, C.GOLD);            // frame bottom
    B(sd, uc - 2.025, 4.40, 35.47, 0.15, 3.46, 0.14, C.GOLD);     // frame left
    B(sd, uc + 2.025, 4.40, 35.47, 0.15, 3.46, 0.14, C.GOLD);     // frame right
    if (idx % 2 === 0) {
      G(sd, uc, 4.40, 35.44, 0.18, 2.15, 0.12, C.GLOW);           // tall rune bar
      G(sd, uc - 0.46, 5.18, 35.44, 0.62, 0.09, 0.12, C.GLOW_HOT);
      G(sd, uc + 0.46, 3.62, 35.44, 0.62, 0.09, 0.12, C.GLOW_HOT);
    } else {
      G(sd, uc, 5.25, 35.44, 2.75, 0.09, 0.12, C.GLOW);
      G(sd, uc, 3.55, 35.44, 2.75, 0.09, 0.12, C.GLOW);
      O(sd, uc, 4.40, 35.42, 0.52, 0.76, 0.10, C.GLOW_HOT);       // glowing diamond crest
    }
    G(sd, uc, 1.82, 35.565, 3.55, 0.07, 0.09, C.GLOW_DIM);        // thin inlay strip below the panel
  }

  // =========================================================
  // 3. Buttress: stepped pilaster with gold finial and rune column
  // =========================================================
  function buttress(sd, u) {
    B(sd, u, 1.15, 35.15, 2.00, 1.20, 1.70, C.STONE_D);   // y 0.55..1.75, d 34.30..36.00
    B(sd, u, 3.40, 35.30, 1.60, 3.30, 1.40, C.STONE_M);   // y 1.75..5.05, d 34.60..36.00
    B(sd, u, 6.55, 35.40, 1.25, 3.00, 1.10, C.STONE_L);   // y 5.05..8.05, d 34.85..35.95
    B(sd, u, 8.17, 35.40, 1.46, 0.24, 1.30, C.GOLD);      // 8.05..8.29
    B(sd, u, 8.52, 35.40, 1.02, 0.46, 0.92, C.STONE);     // 8.29..8.75
    CN(sd, u, 9.35, 35.40, 0.86, 1.20, 0.86, C.GOLD);     // 8.75..9.95
    G(sd, u, 3.35, 34.57, 0.22, 2.10, 0.09, C.GLOW);      // rune bar on step 2 face
    O(sd, u, 6.50, 34.82, 0.34, 0.50, 0.09, C.GLOW_HOT);  // glowing stud on step 3 face
  }

  // =========================================================
  // 4. Battlement merlon (sits on the gold wall cap at y 8.13)
  // =========================================================
  function merlon(sd, u) {
    B(sd, u, 8.68, 36.60, 2.10, 1.10, 1.55, C.STONE);     // 8.13..9.23, d 35.825..37.375
    CN(sd, u, 9.65, 36.60, 1.25, 0.84, 1.25, C.GOLD);     // cap 9.23..10.07
    G(sd, u, 8.70, 35.79, 0.58, 0.20, 0.07, C.GLOW_HOT);  // glow bar facing the arena
  }

  // =========================================================
  // 5. End pilaster where the north wall stops at the gate gap
  // =========================================================
  function endCap(sd, u) {
    B(sd, u, 4.12, 35.55, 1.00, 7.14, 1.90, C.STONE_L);   // 0.55..7.69, d 34.60..36.50
    B(sd, u, 7.86, 35.45, 1.32, 0.34, 2.30, C.GOLD);      // 7.69..8.03
    CN(sd, u, 8.58, 35.45, 0.82, 1.10, 0.82, C.GOLD);     // 8.03..9.13
    G(sd, u, 4.05, 34.56, 0.20, 2.80, 0.09, C.GLOW);      // rune strip on inner face
  }

  // =========================================================
  // 6. Sealed gate shrine on the east/west walls (u = 0)
  // =========================================================
  function shrine(sd) {
    for (const s of [-1, 1]) {
      B(sd, s * 2.70, 0.825, 35.15, 1.15, 0.55, 1.80, C.STONE_D);   // base 0.55..1.10
      B(sd, s * 2.70, 3.90, 35.25, 0.85, 5.60, 1.50, C.STONE_M);    // shaft 1.10..6.70
      B(sd, s * 2.70, 6.82, 35.25, 1.06, 0.24, 1.72, C.GOLD);       // 6.70..6.94
      CN(sd, s * 2.70, 7.42, 35.25, 0.70, 0.96, 0.70, C.GOLD);      // 6.94..7.90
      G(sd, s * 2.70, 3.60, 34.47, 0.12, 2.60, 0.09, C.GLOW);       // rune slit on pilaster face
    }
    // dark doorway recess + two door leaves
    B(sd, 0, 3.33, 35.56, 4.40, 5.56, 0.12, C.OBSIDIAN);            // 0.55..6.11, d 35.50..35.62
    B(sd, -0.97, 3.35, 35.44, 1.90, 5.20, 0.14, C.STONE_M);
    B(sd, 0.97, 3.35, 35.44, 1.90, 5.20, 0.14, C.STONE_M);
    // gold door frame
    B(sd, 0, 6.15, 35.42, 4.90, 0.34, 0.20, C.GOLD);
    B(sd, -2.30, 3.35, 35.42, 0.22, 5.60, 0.20, C.GOLD);
    B(sd, 2.30, 3.35, 35.42, 0.22, 5.60, 0.20, C.GOLD);
    // glowing seam + glyphs on the doors (proud of the door leaves)
    G(sd, 0, 3.40, 35.39, 0.16, 4.55, 0.10, C.GLOW);
    G(sd, -1.05, 4.10, 35.39, 0.52, 0.62, 0.10, C.GLOW_DIM);
    G(sd, 1.05, 4.10, 35.39, 0.52, 0.62, 0.10, C.GLOW_DIM);
    // pediment + gold cap + finials
    B(sd, 0, 6.55, 35.30, 5.60, 0.50, 1.80, C.STONE_L);
    B(sd, 0, 6.91, 35.30, 5.92, 0.22, 2.02, C.GOLD);
    CN(sd, 0, 7.67, 35.30, 1.00, 1.30, 1.00, C.GOLD);
    O(sd, 0, 6.55, 34.38, 0.44, 0.62, 0.09, C.GLOW_HOT);
    O(sd, -1.70, 6.55, 34.38, 0.26, 0.38, 0.09, C.GLOW_DIM);
    O(sd, 1.70, 6.55, 34.38, 0.26, 0.38, 0.09, C.GLOW_DIM);
  }

  // =========================================================
  // 7. Wall run: base course, body, cornice, gold cap, bays, buttresses, merlons
  // =========================================================
  function wallRun(sd, u0, u1, opts = {}) {
    const uc = (u0 + u1) / 2, len = u1 - u0;
    B(sd, uc, 1.10, 37.05, len, 1.10, 3.50, C.STONE_D);              // base course 0.55..1.65, d 35.30..38.80
    B(sd, uc, 4.40, D_MID, len, 5.50, 2.60, C.STONE);                // main body 1.65..7.15, d 35.60..38.20
    B(sd, uc, 1.70, 35.36, len, 0.10, 0.18, C.GOLD);                 // gold ledge on base course top
    G(sd, uc, 1.36, 35.31, len - 0.6, 0.07, 0.10, C.GLOW);           // glow strip on base course face
    B(sd, uc, 7.30, D_MID, len, 0.30, 3.00, C.STONE_L);              // cornice 7.15..7.45
    B(sd, uc, 7.53, D_MID, len, 0.16, 2.86, C.GOLD);                 // gold frieze 7.45..7.61
    B(sd, uc, 7.80, D_MID, len, 0.38, 2.70, C.STONE_M);              // upper course 7.61..7.99
    B(sd, uc, 8.06, D_MID, len, 0.14, 3.06, C.GOLD);                 // gold cap 7.99..8.13
    G(sd, uc, 7.80, 35.52, len - 1.0, 0.09, 0.08, C.GLOW_DIM);       // top glow seam on the upper face

    for (let i = 0; i < BAYS.length; i++) {
      const b = BAYS[i];
      if (b < u0 + 1.0 || b > u1 - 1.0) continue;
      if (opts.skipCentreBays && Math.abs(b) < 5.5) continue;
      bay(sd, b, i);
    }
    for (const u of BUTTRESSES) {
      if (u < u0 + 1.1 || u > u1 - 1.1) continue;
      if (opts.skipCentreButtress && u === 0) continue;
      if (opts.skipGuardian && Math.abs(Math.abs(u) - 18.9) < 2.6) continue;
      buttress(sd, u);
    }
    for (const u of MERLONS) {
      if (u < u0 + 1.0 || u > u1 - 1.0) continue;
      if (opts.skipCentreMerlon && Math.abs(u) < 2.5) continue;
      merlon(sd, u);
    }
  }

  // =========================================================
  // 8. Corner tower (~20.5 m tall with crystal and beam)
  // =========================================================
  function tower(cx, cz) {
    const BX = (s, y, c) => ctx.box(s, [cx, y, cz], c);
    // stepped base 0..2.47
    BX([7.2, 1.75, 7.2], 0.875, C.STONE_D);
    BX([6.2, 0.50, 6.2], 2.00, C.STONE);
    BX([6.46, 0.22, 6.46], 2.36, C.GOLD);
    // shaft 1: 2.47..5.87, bands to 6.35
    BX([5.2, 3.40, 5.2], 4.17, C.STONE_M);
    BX([5.5, 0.28, 5.5], 6.01, C.STONE_L);
    BX([5.7, 0.20, 5.7], 6.25, C.GOLD);
    // shaft 2: 6.35..10.35, floating gold ring, gold band to 10.57
    BX([4.4, 4.00, 4.4], 8.35, C.STONE);
    ctx.geo('torus', [6.4, 6.4, 2.0], [cx, 9.90, cz], C.GOLD, [Math.PI / 2, 0, 0]);
    BX([4.74, 0.22, 4.74], 10.46, C.GOLD);
    // shaft 3: 10.57..14.97
    BX([3.6, 4.40, 3.6], 12.77, C.STONE_L);
    // collar + crown 14.97..16.07
    BX([4.0, 0.30, 4.0], 15.12, C.GOLD);
    BX([4.5, 0.45, 4.5], 15.495, C.GOLD);
    BX([3.7, 0.35, 3.7], 15.895, C.STONE_L);
    // crystal + core + sky beam
    ctx.geo('octa', [1.9, 4.4, 1.9], [cx, 18.27, cz], C.GLOW);
    ctx.geo('octa', [0.95, 2.3, 0.95], [cx, 18.27, cz], C.GLOW_HOT);
    ctx.beam([0.55, 24, 0.55], [cx, 32.3, cz], 0x3fdd94);
    // crown corner finials
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) ctx.geo('cone', [0.7, 1.25, 0.7], [cx + dx * 1.5, 16.695, cz + dz * 1.5], C.GOLD);
    // shaft 1 corner trims + dim rune strips
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) ctx.box([0.28, 3.2, 0.28], [cx + dx * 2.52, 4.10, cz + dz * 2.52], C.GOLD_D);
    ctx.glow([0.22, 2.4, 0.09], [cx, 4.05, cz + 2.63], C.GLOW_DIM);
    ctx.glow([0.22, 2.4, 0.09], [cx, 4.05, cz - 2.63], C.GLOW_DIM);
    ctx.glow([0.09, 2.4, 0.22], [cx + 2.63, 4.05, cz], C.GLOW_DIM);
    ctx.glow([0.09, 2.4, 0.22], [cx - 2.63, 4.05, cz], C.GLOW_DIM);
    // shaft 3 corner trims + bright rune strips
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) ctx.box([0.26, 4.2, 0.26], [cx + dx * 1.72, 12.77, cz + dz * 1.72], C.GOLD_D);
    ctx.glow([0.20, 3.2, 0.09], [cx, 12.65, cz + 1.84], C.GLOW);
    ctx.glow([0.20, 3.2, 0.09], [cx, 12.65, cz - 1.84], C.GLOW);
    ctx.glow([0.09, 3.2, 0.20], [cx + 1.84, 12.65, cz], C.GLOW);
    ctx.glow([0.09, 3.2, 0.20], [cx - 1.84, 12.65, cz], C.GLOW);
  }

  // =========================================================
  // BUILD ORDER
  // =========================================================
  // terraces (north leaves the |x| < 8.2 gate opening)
  terrace(SIDES[0], -41.2, 41.2);
  terrace(SIDES[1], -41.2, -8.2);
  terrace(SIDES[1], 8.2, 41.2);
  terrace(SIDES[2], -31.9, 31.9);
  terrace(SIDES[3], -31.9, 31.9);

  // outer walls
  wallRun(SIDES[0], -35.4, 35.4, {});
  wallRun(SIDES[1], -35.4, -8.2, { skipGuardian: true });
  wallRun(SIDES[1], 8.2, 35.4, { skipGuardian: true });
  endCap(SIDES[1], -8.55);
  endCap(SIDES[1], 8.55);
  wallRun(SIDES[2], -35.4, 35.4, { skipCentreBays: true, skipCentreButtress: true, skipCentreMerlon: true });
  wallRun(SIDES[3], -35.4, 35.4, { skipCentreBays: true, skipCentreButtress: true, skipCentreMerlon: true });
  shrine(SIDES[2]);
  shrine(SIDES[3]);

  // four corner towers
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tower(sx * 35.55, sz * 35.55);
}
