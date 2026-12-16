// map/gate.js — North gate of the Necron tomb world (MapGate sub-agent).
// Colossal twin-pylon gate arch centred on the north side (z ≈ -37.6), facing +Z so the
// player sees it straight ahead from spawn (0, 16) over the central monolith.
// Everything sits in z ∈ [-40.4, -32.4], outside the playable square (|z| ≤ 31.9),
// so it needs no collision obstacles. Uses the shared map-kit ctx: box, geo, glow, beam.

export function build(ctx) {
  const C = ctx.C || {};
  const STONE_D = C.STONE_D ?? 0x0a1112;
  const STONE = C.STONE ?? 0x14201e;
  const STONE_M = C.STONE_M ?? 0x1c2c28;
  const STONE_L = C.STONE_L ?? 0x263b35;
  const STONE_T = C.STONE_T ?? 0x325248;
  const OBSIDIAN = C.OBSIDIAN ?? 0x070b0d;
  const GOLD = C.GOLD ?? 0xc79b4c;
  const GOLD_D = C.GOLD_D ?? 0x8a6a33;
  const GLOW = C.GLOW ?? 0x5cffb0;
  const GLOW_HOT = C.GLOW_HOT ?? 0xb4ffd8;
  const GLOW_DIM = C.GLOW_DIM ?? 0x2f9f70;

  const box = (s, p, c, r) => ctx.box(s, p, c, r);
  const geo = (n, s, p, c, r) => ctx.geo(n, s, p, c, r);
  const glow = (s, p, c, r, gn) => ctx.glow(s, p, c || GLOW, r, gn);
  const beam = (s, p, c, r) => ctx.beam(s, p, c, r);

  const GZ = -37.6;   // gate centre plane
  const BY = 0.56;    // top of the dais / tomb terrace (foundation fills y 0..BY)

  // ---------- small builders ----------
  // Gold ankh facing +Z: (x, y, z) = loop / stem junction, k = scale.
  const ankh = (x, y, z, k, col = GOLD, inner = GLOW_HOT) => {
    geo('torus', [0.72 * k, 0.86 * k, 0.3 * k], [x, y + 0.62 * k, z], col);
    box([0.2 * k, 1.5 * k, 0.2 * k], [x, y - 0.42 * k, z], col);
    box([1.04 * k, 0.2 * k, 0.22 * k], [x, y + 0.02 * k, z], col);
    if (inner) glow([0.38 * k, 0.5 * k, 0.16 * k], [x, y + 0.62 * k, z + 0.11 * k], inner, undefined, 'torus');
  };

  // Recessed rune panel on a +Z face.
  const frontRunePanel = (x, y, zFace, w, h) => {
    box([w + 0.2, h + 0.2, 0.1], [x, y, zFace + 0.05], GOLD_D);
    box([w + 0.04, h + 0.04, 0.1], [x, y, zFace + 0.09], OBSIDIAN);
    const n = Math.max(2, Math.round(h / 0.46));
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const py = y - h * 0.36 + t * h * 0.72;
      const bw = w * (i % 3 === 0 ? 0.34 : i % 3 === 1 ? 0.58 : 0.44);
      const ox = i % 2 ? w * 0.09 : -w * 0.07;
      glow([bw, 0.08, 0.06], [x + ox, py, zFace + 0.15], i % 4 === 0 ? GLOW_HOT : GLOW);
    }
    glow([0.07, h * 0.74, 0.06], [x - w * 0.31, y, zFace + 0.15], GLOW);
    glow([0.07, h * 0.5, 0.06], [x + w * 0.31, y, zFace + 0.15], GLOW_HOT);
  };

  // Recessed rune panel on an X face: dir = +1 faces +X, dir = -1 faces -X.
  const sideRunePanel = (xFace, y, zc, w, h, dir) => {
    box([0.1, h + 0.2, w + 0.2], [xFace + dir * 0.05, y, zc], GOLD_D);
    box([0.1, h + 0.04, w + 0.04], [xFace + dir * 0.09, y, zc], OBSIDIAN);
    const n = Math.max(2, Math.round(h / 0.46));
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const py = y - h * 0.36 + t * h * 0.72;
      const bw = w * (i % 3 === 0 ? 0.34 : i % 3 === 1 ? 0.58 : 0.44);
      const oz = i % 2 ? w * 0.08 : -w * 0.07;
      glow([0.06, 0.08, bw], [xFace + dir * 0.15, py, zc + oz], i % 4 === 0 ? GLOW_HOT : GLOW);
    }
    glow([0.06, h * 0.74, 0.07], [xFace + dir * 0.15, y, zc + w * 0.31], GLOW);
    glow([0.06, h * 0.5, 0.07], [xFace + dir * 0.15, y, zc - w * 0.31], GLOW_HOT);
  };

  // ==================================================================
  // 1. FOUNDATION DAIS + THRESHOLD STEPS (all outside the playable square)
  // ==================================================================
  box([25.0, BY, 6.2], [0, BY / 2, -37.3], STONE_D);            // y 0..0.56, z -40.4..-34.2
  box([24.4, 0.07, 0.26], [0, BY + 0.035, -34.34], GOLD);       // gold edge on the dais top
  glow([18.0, 0.08, 0.06], [0, 0.34, -34.17], GLOW_DIM);        // rune line on the dais face
  for (const sx of [-1, 1]) {
    box([0.28, 0.5, 0.12], [sx * 9.6, 0.30, -34.16], GOLD_D);
    glow([0.1, 0.3, 0.05], [sx * 9.6, 0.30, -34.09], GLOW_HOT);
  }
  // upper step (top y 0.565)
  box([22.4, 0.27, 0.9], [0, 0.43, -33.75], STONE_M);
  box([19.6, 0.06, 0.12], [0, 0.55, -33.29], GOLD);
  glow([4.6, 0.035, 0.16], [0, 0.585, -33.75], GLOW_HOT);
  for (const sx of [-1, 1]) glow([1.8, 0.035, 0.16], [sx * 6.4, 0.585, -33.75], GLOW);
  // lower step (top y 0.295)
  box([21.6, 0.27, 0.9], [0, 0.16, -32.95], STONE);
  box([18.8, 0.06, 0.12], [0, 0.28, -32.49], GOLD);
  glow([3.2, 0.035, 0.14], [0, 0.315, -32.95], GLOW_HOT);
  for (const sx of [-1, 1]) glow([1.2, 0.035, 0.14], [sx * 5.6, 0.315, -32.95], GLOW_DIM);

  // ==================================================================
  // 2. TWIN COLOSSAL GATE PYLONS (x = ±6.6, centred z = -37.6, ~13.7 m tall)
  // ==================================================================
  const buildPylon = (s) => {
    const px = s * 6.6;
    // stepped dark-stone base
    box([4.8, 0.46, 4.4], [px, BY + 0.23, GZ], STONE_D);
    box([4.2, 0.44, 3.9], [px, BY + 0.68, GZ], STONE);
    box([3.7, 0.40, 3.5], [px, BY + 1.10, GZ], STONE_M);
    box([3.84, 0.16, 3.64], [px, BY + 1.38, GZ], GOLD);
    // glyph lights on the base front + inner face of the third tier
    for (const gx of [-1.15, 0, 1.15]) glow([0.26, 0.16, 0.06], [px + gx, BY + 1.10, GZ + 1.78], GLOW_HOT);
    for (const dz of [-0.95, 0, 0.95]) glow([0.06, 0.16, 0.28], [px - s * 1.78, BY + 1.10, GZ + dz], GLOW);
    // lower shaft 3.0 × 2.0 × 3.0
    box([3.0, 2.0, 3.0], [px, BY + 2.46, GZ], STONE);
    frontRunePanel(px, BY + 2.46, GZ + 1.5, 1.5, 1.25);
    sideRunePanel(px - s * 1.5, BY + 2.46, GZ, 1.4, 1.2, -s);
    sideRunePanel(px + s * 1.5, BY + 2.46, GZ, 1.4, 1.2, s);
    // gold belt
    box([3.22, 0.2, 3.22], [px, BY + 3.56, GZ], GOLD);
    // tall shaft 2.86 × 4.3 × 2.86
    box([2.86, 4.3, 2.86], [px, BY + 5.81, GZ], STONE_M);
    // corner ribs + gold studs
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      box([0.34, 4.3, 0.34], [px + dx * 1.34, BY + 5.81, GZ + dz * 1.34], STONE_L);
      box([0.42, 0.18, 0.42], [px + dx * 1.34, BY + 3.78, GZ + dz * 1.34], GOLD);
      box([0.42, 0.18, 0.42], [px + dx * 1.34, BY + 7.85, GZ + dz * 1.34], GOLD);
    }
    // tall rune panels: front (+Z), inner (toward the opening), outer
    frontRunePanel(px, BY + 5.85, GZ + 1.43, 1.5, 3.35);
    sideRunePanel(px - s * 1.43, BY + 5.85, GZ, 1.62, 3.3, -s);
    sideRunePanel(px + s * 1.43, BY + 5.85, GZ, 1.62, 3.3, s);
    // upper belt + upper block 3.34 × 1.76 × 3.34
    box([3.12, 0.2, 3.12], [px, BY + 8.06, GZ], GOLD);
    box([3.34, 1.76, 3.34], [px, BY + 9.04, GZ], STONE);
    // ankh + glow slits on the upper block
    ankh(px, BY + 8.95, GZ + 1.71, 0.6, GOLD, GLOW_HOT);
    glow([0.07, 1.3, 0.34], [px - s * 1.7, BY + 9.06, GZ + 0.75], GLOW_HOT);
    glow([0.07, 1.3, 0.34], [px - s * 1.7, BY + 9.06, GZ - 0.75], GLOW);
    glow([1.05, 0.08, 0.06], [px, BY + 9.74, GZ + 1.7], GLOW_DIM);
    // capital + crown + pyramid cap
    box([3.72, 0.30, 3.72], [px, BY + 10.07, GZ], GOLD);
    box([3.3, 0.34, 3.3], [px, BY + 10.39, GZ], STONE_L);
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      geo('cone', [0.62, 1.05, 0.62], [px + dx * 1.2, BY + 11.085, GZ + dz * 1.2], GOLD_D);
      box([0.34, 0.16, 0.34], [px + dx * 1.2, BY + 10.64, GZ + dz * 1.2], GOLD);
    }
    geo('cone', [2.7, 1.75, 2.7], [px, BY + 11.435, GZ], STONE_L);   // base BY+10.56, apex BY+12.31
    geo('cone', [0.7, 0.85, 0.7], [px, BY + 12.735, GZ], GOLD);      // apex BY+13.16
    // floating energy crystal + halo in front of the cap
    glow([0.34, 0.62, 0.34], [px, BY + 11.55, GZ + 1.22], GLOW_HOT, undefined, 'octa');
    glow([0.84, 0.84, 0.2], [px, BY + 11.55, GZ + 1.14], GLOW, undefined, 'torus');
  };
  buildPylon(-1);
  buildPylon(1);

  // ==================================================================
  // 3. GRAND LINTEL, WINGED DYNASTIC EMBLEM, CREST + ANKH
  // ==================================================================
  // soffit between the pylons
  box([10.2, 0.24, 2.7], [0, 10.0, -37.7], STONE_D);            // y 9.88..10.12
  glow([9.6, 0.12, 0.18], [0, 9.86, -36.45], GLOW_HOT);
  box([10.4, 0.14, 0.2], [0, 10.06, -36.34], GOLD);
  // main beam 18.6 × 1.42 × 3.0
  box([18.6, 1.42, 3.0], [0, 10.83, GZ], STONE);                // y 10.12..11.54
  box([17.8, 0.09, 0.1], [0, 10.22, -36.05], GOLD_D);
  box([17.8, 0.09, 0.1], [0, 11.44, -36.05], GOLD_D);
  // rune frieze + gold diamonds under the emblem, both sides
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      glow([1.4, 0.16, 0.06], [sx * (2.2 + i * 2.2), 10.36, -36.04], i % 2 ? GLOW : GLOW_HOT);
      box([0.24, 0.24, 0.08], [sx * (3.3 + i * 2.2), 10.36, -36.03], GOLD, [0, 0, Math.PI / 4]);
    }
    glow([0.5, 0.16, 0.06], [sx * 8.15, 10.36, -36.04], GLOW_HOT);
  }
  // wing feathers fanning out from the sun disc (both sides)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = 0.06 + i * 0.10;
      const len = 2.8 - i * 0.45;
      const cx = sx * (0.62 + Math.cos(a) * len * 0.5);
      const cy = 10.78 + i * 0.14 + Math.sin(a) * len * 0.5;
      box([len, 0.2, 0.16], [cx, cy, -36.03], i % 2 ? GOLD_D : GOLD, [0, 0, sx * a]);
    }
  }
  // winged sun disc: gold rings around a glowing core
  geo('torus', [1.32, 1.32, 0.5], [0, 10.86, -35.98], GOLD);
  geo('torus', [0.95, 0.95, 0.3], [0, 10.86, -35.86], GOLD_D);
  glow([0.9, 0.14, 0.9], [0, 10.86, -35.92], GLOW_HOT, [Math.PI / 2, 0, 0], 'cylHi');
  // gold cornice + studs
  box([19.3, 0.26, 3.5], [0, 11.67, GZ], GOLD);                 // y 11.54..11.80
  for (const x of [-8.4, -6.3, -4.2, -2.1, 0, 2.1, 4.2, 6.3, 8.4]) {
    box([0.22, 0.22, 0.1], [x, 11.67, GZ + 1.77], GOLD_D, [0, 0, Math.PI / 4]);
  }
  // upper tiers
  box([16.4, 0.62, 2.5], [0, 12.11, GZ], STONE_M);              // y 11.80..12.42
  box([13.4, 0.2, 2.1], [0, 12.52, GZ], GOLD_D);                // y 12.42..12.62
  // stepped crest
  box([5.0, 0.5, 1.7], [0, 12.87, GZ], STONE_L);                // y 12.62..13.12
  box([3.6, 0.42, 1.5], [0, 13.33, GZ], STONE_T);               // y 13.12..13.54
  box([5.16, 0.1, 1.82], [0, 12.64, GZ], GOLD);
  box([3.76, 0.1, 1.6], [0, 13.13, GZ], GOLD_D);
  // big gold ankh crowning the gate
  ankh(0, 13.72, -36.72, 1.08, GOLD, GLOW_HOT);
  // pyramid finials on the second tier
  for (const x of [-7.3, -5.9, 5.9, 7.3]) {
    box([0.92, 0.12, 0.92], [x, 12.48, GZ], GOLD);
    geo('cone', [0.86, 1.5, 0.86], [x, 13.29, GZ], STONE_L);     // base 12.54, apex 14.04
    geo('cone', [0.34, 0.46, 0.34], [x, 14.27, GZ], GOLD);       // apex 14.50
  }
  // end blocks flanking the lintel + stepped wing walls tying into the north wall
  for (const sx of [-1, 1]) {
    const x = sx * 8.62;
    box([1.7, 2.0, 3.2], [x, 10.95, GZ], STONE_L);              // y 9.95..11.95
    box([1.9, 0.22, 3.4], [x, 12.06, GZ], GOLD);                // y 11.95..12.17
    box([1.35, 0.36, 2.8], [x, 12.35, GZ], STONE);              // y 12.17..12.53
    box([1.42, 0.12, 2.86], [x, 12.53, GZ], GOLD_D);            // y 12.47..12.59
    geo('cone', [1.05, 1.5, 1.05], [x, 13.34, GZ], STONE_L);     // base 12.59, apex 14.09
    geo('cone', [0.36, 0.5, 0.36], [x, 14.34, GZ], GOLD);        // apex 14.59
    glow([0.36, 0.62, 0.1], [x, 10.95, GZ + 1.66], GLOW_HOT, undefined, 'octa');
    box([0.9, 0.12, 0.1], [x, 10.32, GZ + 1.66], GOLD_D);
    box([0.9, 0.12, 0.1], [x, 11.58, GZ + 1.66], GOLD_D);
    glow([0.5, 0.08, 0.06], [x, 11.2, GZ + 1.67], GLOW);
    glow([0.5, 0.08, 0.06], [x, 10.72, GZ + 1.67], GLOW);
    // wing wall
    box([3.4, 2.4, 2.6], [sx * 10.8, BY + 1.2, GZ], STONE_D);    // y 0.56..2.96
    box([3.0, 0.5, 2.2], [sx * 10.8, BY + 2.65, GZ], STONE);     // y 2.96..3.46
    box([3.2, 0.14, 2.3], [sx * 10.8, BY + 2.36, GZ], GOLD);
    glow([0.8, 0.16, 0.06], [sx * 10.8, BY + 1.5, GZ + 1.33], GLOW_HOT);
    glow([0.8, 0.16, 0.06], [sx * 10.8, BY + 1.0, GZ + 1.33], GLOW);
    box([2.2, 1.5, 1.8], [sx * 12.9, BY + 0.75, GZ], STONE);     // y 0.56..2.06
    box([2.0, 0.16, 1.7], [sx * 12.9, BY + 1.58, GZ], GOLD_D);
    geo('octa', [0.5, 0.85, 0.5], [sx * 10.8, BY + 3.32, GZ], STONE_T);
  }

  // ==================================================================
  // 4. ENERGY FIELD INSIDE THE ARCH (x ±4.9, y 0.7..9.7)
  // ==================================================================
  beam([9.8, 9.0, 0.06], [0, 5.2, -37.9], 0x2bd48b);
  beam([8.4, 8.0, 0.05], [0, 5.2, -37.84], 0x57f0b4);
  for (let i = -2; i <= 2; i++) {
    glow([0.07, 8.6, 0.05], [i * 1.9, 5.2, -37.74], i === 0 ? GLOW_HOT : (Math.abs(i) === 1 ? GLOW : GLOW_DIM));
  }
  for (const y of [2.4, 5.2, 8.0]) glow([9.3, 0.07, 0.05], [0, y, -37.73], GLOW_DIM);
  // central glowing sigil: two rings + tall diamond
  glow([3.1, 3.1, 0.18], [0, 5.2, -37.69], GLOW, undefined, 'torus');
  glow([1.9, 1.9, 0.16], [0, 5.2, -37.68], GLOW_HOT, undefined, 'torus');
  glow([1.75, 2.7, 0.12], [0, 5.2, -37.67], GLOW_HOT, undefined, 'octa');
  // bottom + top field lips
  glow([9.8, 0.14, 0.42], [0, 0.68, -37.78], GLOW_HOT);
  glow([9.8, 0.1, 0.3], [0, 9.74, -37.74], GLOW_HOT);

  // ==================================================================
  // 5. BRAZIERS ON THE THRESHOLD CORNERS
  // ==================================================================
  for (const sx of [-1, 1]) {
    const bx = sx * 10.25, bz = -33.72;
    box([0.82, 0.18, 0.82], [bx, 0.65, bz], STONE_D);            // y 0.56..0.74
    box([0.6, 0.56, 0.6], [bx, 1.02, bz], STONE);                // y 0.74..1.30
    box([0.72, 0.12, 0.72], [bx, 1.36, bz], GOLD);               // y 1.30..1.42
    geo('cyl', [0.44, 0.52, 0.44], [bx, 1.68, bz], STONE_L);     // y 1.42..1.94
    geo('torus', [0.86, 0.86, 1.0], [bx, 1.94, bz], GOLD, [Math.PI / 2, 0, 0]);
    geo('cyl', [0.7, 0.14, 0.7], [bx, 1.92, bz], OBSIDIAN);
    glow([0.42, 0.72, 0.42], [bx, 2.36, bz], GLOW_HOT, undefined, 'cone');
    glow([0.2, 0.2, 0.2], [bx, 2.16, bz], GLOW, undefined, 'sphLo');
  }
}
