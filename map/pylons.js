// map/pylons.js — the four great energy pylons of the Necron tomb arena.
// Owned by the MapPylons sub-agent. Export: build(ctx).
//
// The four pylons stand at (-13,-13), (13,-13), (-13,13), (13,13). Each one has:
//   1. a stepped octagonal plinth (dark stone, gold corner caps, glowing corner gems,
//      rune strips on all four faces),
//   2. a fluted shaft: three tapering drums, gold collars, four heavy corner ribs with
//      gold sleeves, two slim face ribs per side framing a glowing energy channel,
//      collar gems and small gold glyph plates,
//   3. a layered capital with four big gold claws and slim face spikes,
//   4. a floating green crystal (hot inner core) inside metal gyroscope rings and
//      additive energy halos, orbited by small gold shards,
//   5. a tall additive energy beam into the sky.
//
// Collision: one circle obstacle per pylon, { circle: true, x, z, r: 1.35, h: 5.5 },
// matching the solid plinth + shaft. All geometry stays within radius 1.95 m of the
// pylon axis (the widest plinth slab corners sit right at the player collision edge),
// and well inside radius 10.2 .. 31 of the arena centre.

export function build(ctx) {
  const C = ctx.C;
  const sites = [[-13, -13], [13, -13], [-13, 13], [13, 13]];
  for (let i = 0; i < sites.length; i++) buildPylon(ctx, C, sites[i][0], sites[i][1]);
}

function buildPylon(ctx, C, px, pz) {
  const PI = Math.PI;
  const R45 = [0, PI / 4, 0];
  // Local helpers: positions are given relative to the pylon axis (px, pz).
  const box = (s, p, c, r) => ctx.box(s, [px + p[0], p[1], pz + p[2]], c, r);
  const geo = (name, s, p, c, r) => ctx.geo(name, s, [px + p[0], p[1], pz + p[2]], c, r);
  const glow = (s, p, c, r, name) => ctx.glow(s, [px + p[0], p[1], pz + p[2]], c || C.GLOW, r, name);

  // ==================================================================
  // 1. STEPPED OCTAGONAL PLINTH  (y 0 .. 1.26)
  // ==================================================================
  box([2.72, 0.30, 2.72], [0, 0.15, 0], C.OBSIDIAN);        // tier 0: wide base slab
  box([2.16, 0.28, 2.16], [0, 0.42, 0], C.STONE_D, R45);    // tier 1: rotated -> octagon corners
  box([2.30, 0.26, 2.30], [0, 0.68, 0], C.STONE);           // tier 2
  box([1.84, 0.24, 1.84], [0, 0.90, 0], C.STONE_M, R45);    // tier 3: rotated
  box([1.90, 0.28, 1.90], [0, 1.12, 0], C.STONE_L);         // tier 4: column seat

  // gold corner caps + floating corner gems
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box([0.38, 0.14, 0.38], [sx * 1.12, 0.33, sz * 1.12], C.GOLD);
    box([0.22, 0.10, 0.22], [sx * 1.12, 0.44, sz * 1.12], C.GOLD_D, R45);
    glow([0.20, 0.20, 0.20], [sx * 1.18, 0.74, sz * 1.18], C.GLOW_HOT, undefined, 'octa');
  }
  // small gold inlay bars on the base slab faces
  for (const s of [-1, 1]) {
    box([0.5, 0.07, 0.05], [0, 0.20, s * 1.37], C.GOLD_D);
    box([0.05, 0.07, 0.5], [s * 1.37, 0.20, 0], C.GOLD_D);
  }

  // ==================================================================
  // 2. FLUTED SHAFT  (y 1.32 .. 4.80)
  // ==================================================================
  box([1.62, 1.04, 1.62], [0, 1.84, 0], C.STONE);           // lower drum   (1.32 .. 2.36)
  box([1.48, 1.20, 1.48], [0, 3.18, 0], C.STONE_M);         // mid drum     (2.58 .. 3.78)
  box([1.30, 0.84, 1.30], [0, 4.36, 0], C.STONE_L);         // upper neck   (3.94 .. 4.78)

  // gold collars between the drums
  box([1.86, 0.14, 1.86], [0, 2.42, 0], C.GOLD);
  box([1.74, 0.12, 1.74], [0, 2.56, 0], C.GOLD_D, R45);
  box([1.68, 0.13, 1.68], [0, 3.86, 0], C.GOLD);
  box([1.56, 0.11, 1.56], [0, 3.98, 0], C.GOLD_D, R45);

  // four heavy corner ribs with gold sleeves
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box([0.32, 3.46, 0.32], [sx * 0.78, 3.07, sz * 0.78], C.STONE_D);
    box([0.40, 0.12, 0.40], [sx * 0.78, 4.70, sz * 0.78], C.GOLD);
    box([0.38, 0.10, 0.38], [sx * 0.78, 1.42, sz * 0.78], C.GOLD_D);
  }

  // per-face details: face ribs, energy channel, node gems, rune strip, glyph plates
  const faces = [{ dx: 0, dz: 1 }, { dx: 0, dz: -1 }, { dx: 1, dz: 0 }, { dx: -1, dz: 0 }];
  for (const f of faces) {
    const zFace = f.dz !== 0;
    // two slim ribs framing the channel
    for (const s of [-1, 1]) {
      if (zFace) {
        box([0.20, 3.0, 0.22], [s * 0.52, 3.05, f.dz * 0.82], C.STONE_M);
        box([0.24, 0.08, 0.26], [s * 0.52, 4.52, f.dz * 0.82], C.GOLD_D);
        box([0.24, 0.08, 0.26], [s * 0.52, 1.60, f.dz * 0.82], C.GOLD_D);
      } else {
        box([0.22, 3.0, 0.20], [f.dx * 0.82, 3.05, s * 0.52], C.STONE_M);
        box([0.26, 0.08, 0.24], [f.dx * 0.82, 4.52, s * 0.52], C.GOLD_D);
        box([0.26, 0.08, 0.24], [f.dx * 0.82, 1.60, s * 0.52], C.GOLD_D);
      }
    }
    // glowing energy channel running up the face
    if (zFace) glow([0.15, 2.9, 0.07], [0, 3.06, f.dz * 0.86], C.GLOW);
    else glow([0.07, 2.9, 0.15], [f.dx * 0.86, 3.06, 0], C.GLOW);
    // brighter energy nodes at the collar heights
    glow([0.20, 0.30, 0.20], [f.dx * 0.88, 2.50, f.dz * 0.88], C.GLOW_HOT, undefined, 'octa');
    glow([0.18, 0.26, 0.18], [f.dx * 0.88, 3.94, f.dz * 0.88], C.GLOW_HOT, undefined, 'octa');
    // rune strip on the plinth face
    if (zFace) glow([0.86, 0.06, 0.06], [0, 0.70, f.dz * 1.17], C.GLOW);
    else glow([0.06, 0.06, 0.86], [f.dx * 1.17, 0.70, 0], C.GLOW);
    // small gold glyph plates on the mid drum
    if (zFace) {
      box([0.18, 0.36, 0.08], [-0.31, 3.24, f.dz * 0.76], C.GOLD);
      box([0.18, 0.36, 0.08], [0.31, 3.24, f.dz * 0.76], C.GOLD);
    } else {
      box([0.08, 0.36, 0.18], [f.dx * 0.76, 3.24, -0.31], C.GOLD);
      box([0.08, 0.36, 0.18], [f.dx * 0.76, 3.24, 0.31], C.GOLD);
    }
  }

  // ==================================================================
  // 3. LAYERED CAPITAL + CLAW CROWN  (y 4.83 .. 6.6)
  // ==================================================================
  box([1.95, 0.22, 1.95], [0, 4.94, 0], C.STONE_L);
  box([2.16, 0.16, 2.16], [0, 5.12, 0], C.GOLD);
  box([2.28, 0.13, 2.28], [0, 5.26, 0], C.GOLD_D, R45);
  box([1.58, 0.34, 1.58], [0, 5.50, 0], C.STONE_M);
  box([1.86, 0.12, 1.86], [0, 5.70, 0], C.STONE_L);
  box([1.46, 0.10, 1.46], [0, 5.80, 0], C.GOLD, R45);

  // four big gold claws at the corners reaching up around the crystal + four inner claws
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    geo('cone', [0.34, 1.30, 0.34], [sx * 0.86, 6.02, sz * 0.86], C.GOLD, [sz * 0.32, 0, -sx * 0.32]);
    geo('cone', [0.18, 0.62, 0.18], [sx * 0.62, 5.92, sz * 0.62], C.GOLD_D, [sz * 0.12, 0, -sx * 0.12]);
  }
  // four slim face spikes
  for (const f of faces) {
    if (f.dz !== 0) geo('cone', [0.18, 0.78, 0.18], [0, 6.04, f.dz * 0.62], C.GOLD_D);
    else geo('cone', [0.18, 0.78, 0.18], [f.dx * 0.62, 6.04, 0], C.GOLD_D);
  }

  // ==================================================================
  // 4. FLOATING CRYSTAL, RINGS, SHARDS + SKY BEAM
  // ==================================================================
  // metal gyroscope rings around the crystal
  geo('torus', [1.52, 1.52, 1.52], [0, 6.48, 0], C.GOLD, [PI / 2, 0, 0]);
  geo('torusThin', [1.78, 1.78, 1.78], [0, 6.98, 0], C.GOLD_D, [PI / 2, 0.42, 0.30]);
  // additive energy halos (bigger radius than the metal rings -> no overlap)
  glow([2.00, 2.00, 2.00], [0, 6.48, 0], C.GLOW, [PI / 2, 0, 0], 'torusThin');
  glow([1.24, 1.24, 1.24], [0, 7.82, 0], C.GLOW_HOT, [PI / 2, 0, 0], 'torusThin');
  // the crystal: green outer shell + hot inner core (octahedra, y 6.01 .. 8.11)
  glow([1.04, 2.10, 1.04], [0, 7.06, 0], C.GLOW, undefined, 'octa');
  glow([0.52, 1.08, 0.52], [0, 7.06, 0], C.GLOW_HOT, undefined, 'octa');
  // floating gold shards: four tall ones beside the crystal, four small ones above it
  for (const f of faces) {
    if (f.dz !== 0) {
      geo('octa', [0.22, 0.54, 0.22], [0, 6.74, f.dz * 1.14], C.GOLD, [f.dz * 0.30, 0, 0]);
      geo('octa', [0.16, 0.36, 0.16], [f.dz * 0.56, 7.72, f.dz * 0.56], C.GOLD_D, [f.dz * 0.25, 0.50, 0.25]);
    } else {
      geo('octa', [0.22, 0.54, 0.22], [f.dx * 1.14, 6.74, 0], C.GOLD, [0, 0, -f.dx * 0.30]);
      geo('octa', [0.16, 0.36, 0.16], [f.dx * 0.56, 7.72, -f.dx * 0.56], C.GOLD_D, [0.25, 0.50, -f.dx * 0.25]);
    }
  }
  // tall energy beam rising from the crystal (spans y 7.5 .. 37.5)
  ctx.beam([0.50, 30, 0.50], [px, 22.5, pz], 0x3fdd94);

  // collision: matches the solid plinth + shaft
  ctx.obstacle({ circle: true, x: px, z: pz, r: 1.35, h: 5.5 });
}
