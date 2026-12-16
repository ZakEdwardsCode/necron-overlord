// models/sorcerer.js — Thousand Sons Sorcerer enemy model (pure vertex-coloured part list).
// Contract: export const META + export function buildEnemy(P) -> { body, glow }.
// Model faces +Z, feet at y = 0, centred on x = 0.
// Part = { geo: P.<key>, s: [sx, sy, sz], p: [x, y, z], c: 0xRRGGBB, r?: [rx, ry, rz] } (sizes are FULL metres).

export const META = { height: 2.65, radius: 0.72, label: 'Thousand Sons Sorcerer' };

export function buildEnemy(P) {
  const body = [];
  const glow = [];
  const B = (geo, s, p, c, r) => body.push(r ? { geo: P[geo], s, p, c, r } : { geo: P[geo], s, p, c });
  const G = (geo, s, p, c, r) => glow.push(r ? { geo: P[geo], s, p, c, r } : { geo: P[geo], s, p, c });

  // Palette: sapphire blue power armour, gold trim, cream robes, cyan warp glow.
  const BLUE = 0x2a55a8, BLUE_L = 0x3d72cc, BLUE_D = 0x162c5c, BLUE_DD = 0x0e1d3e;
  const GOLD = 0xd9ac4e, GOLD_D = 0xb8893a, GOLD_DD = 0x86622a, GOLD_HOT = 0xf0c76e;
  const CREAM = 0xd9cfb4, CREAM_D = 0xbdb091;
  const DARK = 0x26211a, RED = 0xa83232;
  const CYAN = 0x6fd0ff, ICE = 0xb6f1ff;
  const PI = Math.PI;

  // ================= LEGS + BOOTS =================
  for (const s of [-1, 1]) {
    B('box', [0.25, 0.16, 0.44], [s * 0.24, 0.08, 0.07], BLUE_D);          // foot
    B('box', [0.23, 0.08, 0.34], [s * 0.24, 0.19, 0.05], BLUE);            // instep plate
    B('box', [0.22, 0.09, 0.14], [s * 0.24, 0.11, 0.26], GOLD);            // gold toe cap
    B('cyl', [0.24, 0.2, 0.24], [s * 0.24, 0.31, 0], BLUE);                // ankle
    B('cyl', [0.27, 0.06, 0.27], [s * 0.24, 0.41, 0], GOLD_D);             // gold ankle ring
    B('box', [0.22, 0.46, 0.26], [s * 0.24, 0.66, 0.01], BLUE);            // greave
    B('box', [0.17, 0.4, 0.07], [s * 0.24, 0.66, 0.15], BLUE_L);           // shin plate
    B('box', [0.05, 0.34, 0.04], [s * 0.24, 0.66, 0.19], GOLD);            // gold shin strip
    B('ico', [0.26, 0.24, 0.26], [s * 0.24, 0.95, 0.07], GOLD);            // gold knee cap
    B('box', [0.1, 0.1, 0.05], [s * 0.24, 0.95, 0.21], BLUE_DD);           // knee gem plate
    B('box', [0.2, 0.52, 0.24], [s * 0.23, 1.22, 0], BLUE_D);              // thigh
  }

  // ================= ROBES OF THE ADEPT =================
  B('box', [0.34, 1.06, 0.07], [0, 0.8, 0.25], CREAM);                     // front kilt
  B('box', [0.15, 0.94, 0.035], [0, 0.82, 0.295], BLUE);                   // blue centre panel
  for (const s of [-1, 1]) {
    B('box', [0.035, 0.94, 0.025], [s * 0.095, 0.82, 0.305], GOLD);        // gold panel piping
    B('box', [0.2, 1.0, 0.065], [s * 0.22, 0.82, 0.21], CREAM_D, [0, -s * 0.22, 0]);   // front diagonal fold
    B('box', [0.21, 0.07, 0.08], [s * 0.23, 0.32, 0.2], GOLD_D, [0, -s * 0.22, 0]);    // fold hem
    B('box', [0.42, 0.98, 0.075], [s * 0.39, 0.82, 0.08], CREAM_D, [0, -s * 0.62, 0]); // side panel
    B('box', [0.44, 0.07, 0.09], [s * 0.41, 0.32, 0.07], GOLD_D, [0, -s * 0.62, 0]);   // side hem
    B('box', [0.26, 0.98, 0.07], [s * 0.35, 0.82, -0.12], CREAM, [0, s * 0.5, 0]);     // rear side panel
  }
  B('box', [0.36, 0.07, 0.085], [0, 0.3, 0.25], GOLD);                     // front gold hem
  for (const y of [0.6, 0.82, 1.04]) B('box', [0.07, 0.05, 0.025], [0, y, 0.315], GOLD_HOT); // gold rune glyphs
  B('box', [0.72, 1.04, 0.085], [0, 0.82, -0.2], CREAM_D);                 // back robe
  B('box', [0.26, 0.94, 0.04], [0, 0.82, -0.255], BLUE_D);                 // back blue panel
  B('box', [0.74, 0.07, 0.1], [0, 0.31, -0.2], GOLD_D);                    // back hem
  for (const s of [-1, 1]) B('box', [0.035, 0.94, 0.04], [s * 0.13, 0.82, -0.262], GOLD);
  // parchment scroll with red wax seal hanging from the belt
  B('box', [0.09, 0.34, 0.03], [0.31, 1.1, 0.24], CREAM);
  B('box', [0.11, 0.05, 0.045], [0.31, 1.29, 0.24], GOLD);
  B('box', [0.05, 0.05, 0.04], [0.31, 1.23, 0.255], RED);

  // ================= SASH, BELT, EYE BUCKLE, TASSETS =================
  B('box', [0.72, 0.08, 0.5], [0, 1.38, 0], BLUE_D);                        // blue sash
  B('box', [0.7, 0.1, 0.48], [0, 1.45, 0], GOLD_D);                         // gold belt
  B('cyl', [0.26, 0.08, 0.26], [0, 1.44, 0.265], GOLD, [PI / 2, 0, 0]);     // buckle disc
  B('cyl', [0.15, 0.09, 0.15], [0, 1.44, 0.277], BLUE_DD, [PI / 2, 0, 0]);  // buckle inner
  B('octa', [0.1, 0.12, 0.05], [0, 1.44, 0.305], GOLD_HOT);                 // buckle gem
  for (const s of [-1, 1]) {
    B('box', [0.24, 0.36, 0.3], [s * 0.37, 1.27, 0.05], BLUE, [0, 0, -s * 0.14]);       // blue tasset
    B('box', [0.27, 0.07, 0.33], [s * 0.36, 1.44, 0.05], GOLD_D, [0, 0, -s * 0.14]);     // top rim
    B('box', [0.25, 0.06, 0.31], [s * 0.4, 1.09, 0.05], GOLD_D, [0, 0, -s * 0.14]);      // lower rim
    B('box', [0.1, 0.14, 0.03], [s * 0.42, 1.26, 0.2], GOLD);                            // tasset glyph
  }
  B('box', [0.14, 0.16, 0.12], [0.34, 1.4, 0.13], BLUE_L);                  // sash knot
  B('box', [0.1, 0.5, 0.05], [0.4, 1.05, 0.16], BLUE, [0, 0, -0.18]);       // hanging sash tail
  B('box', [0.11, 0.06, 0.06], [0.445, 0.8, 0.16], GOLD_D, [0, 0, -0.18]);

  // ================= ABDOMEN, CUIRASS, GORGET =================
  B('box', [0.46, 0.1, 0.33], [0, 1.56, 0], BLUE_DD);
  B('box', [0.44, 0.1, 0.32], [0, 1.66, 0.01], BLUE_D);
  B('box', [0.42, 0.08, 0.31], [0, 1.75, 0.02], BLUE_DD);
  for (const y of [1.61, 1.71]) B('box', [0.4, 0.03, 0.04], [0, y, 0.17], GOLD_DD);
  B('ico', [0.86, 0.78, 0.6], [0, 2.0, 0], BLUE);                          // rounded chest core
  for (const s of [-1, 1]) B('box', [0.14, 0.44, 0.4], [s * 0.38, 1.99, 0], BLUE_D, [0, 0, -s * 0.08]);
  B('box', [0.62, 0.46, 0.14], [0, 2.02, 0.24], BLUE_L, [0.08, 0, 0]);      // chest front plate
  B('box', [0.66, 0.07, 0.14], [0, 2.25, 0.25], GOLD, [0.08, 0, 0]);        // top gold trim
  B('box', [0.62, 0.07, 0.12], [0, 1.8, 0.3], GOLD_D, [0.08, 0, 0]);        // lower gold trim
  for (const s of [-1, 1]) B('box', [0.07, 0.4, 0.12], [s * 0.3, 2.02, 0.28], GOLD_D, [0.08, 0, 0]);
  B('box', [0.5, 0.12, 0.16], [0, 2.28, 0.19], BLUE_D, [0.2, 0, 0]);        // upper chest slab
  B('cyl', [0.52, 0.2, 0.44], [0, 2.4, -0.02], BLUE_DD);                    // high gorget
  B('torus', [0.5, 0.5, 0.3], [0, 2.49, -0.02], GOLD, [PI / 2, 0, 0]);      // gorget gold ring
  B('box', [0.36, 0.16, 0.1], [0, 2.36, 0.2], GOLD_D, [-0.25, 0, 0]);       // gorget front plate

  // ================= GOLDEN EYE + 8-POINT STAR ON CHEST =================
  B('torus', [0.44, 0.44, 0.26], [0, 2.03, 0.37], GOLD);                    // golden eye ring
  B('cyl', [0.36, 0.05, 0.36], [0, 2.03, 0.35], BLUE_DD, [PI / 2, 0, 0]);    // dark eye socket
  G('octa', [0.17, 0.21, 0.08], [0, 2.03, 0.39], CYAN);                     // glowing iris
  G('box', [0.03, 0.17, 0.03], [0, 2.03, 0.43], ICE);                       // bright pupil bar (vertical)
  G('box', [0.14, 0.03, 0.03], [0, 2.03, 0.43], ICE);                       // bright pupil bar (horizontal)
  for (let k = 0; k < 8; k++) {
    const a = k * PI / 4, r = 0.3, len = k % 2 === 0 ? 0.19 : 0.12;
    B('box', [0.055, len, 0.055], [Math.cos(a) * r, 2.03 + Math.sin(a) * r, 0.365], k % 2 === 0 ? GOLD : GOLD_D, [0, 0, a - PI / 2]);
  }

  // ================= PAULDRONS =================
  for (const s of [-1, 1]) {
    B('ico', [0.34, 0.34, 0.34], [s * 0.56, 2.14, 0], BLUE_DD);            // shoulder joint
    B('ico', [0.64, 0.52, 0.68], [s * 0.66, 2.22, 0], BLUE);               // main pauldron
    B('ico', [0.56, 0.34, 0.62], [s * 0.66, 2.4, 0], BLUE_L);              // layered top plate
    B('box', [0.5, 0.08, 0.66], [s * 0.7, 2.45, 0], GOLD, [0, 0, -s * 0.28]);     // gold top rim
    B('box', [0.48, 0.08, 0.62], [s * 0.76, 2.02, 0], GOLD_D, [0, 0, -s * 0.18]); // gold lower rim
    B('box', [0.08, 0.34, 0.06], [s * 0.62, 2.22, 0.33], GOLD_D);          // front trim
    B('box', [0.07, 0.4, 0.5], [s * 0.94, 2.2, 0], GOLD_D, [0, 0, -s * 0.2]);    // outer gold edge
    B('cone', [0.13, 0.36, 0.13], [s * 0.84, 2.66, 0], GOLD, [0, 0, -s * 0.5]);   // gold spike
  }
  // left pauldron: golden sun-disc scarab with glowing gem and ankh
  B('torus', [0.24, 0.24, 0.14], [0.74, 2.3, 0.33], GOLD, [0, 0.25, 0]);
  G('octa', [0.09, 0.11, 0.06], [0.74, 2.3, 0.365], CYAN, [0, 0.25, 0]);
  B('box', [0.045, 0.2, 0.04], [0.74, 2.2, 0.35], GOLD, [0, 0.25, 0]);
  B('box', [0.14, 0.045, 0.04], [0.74, 2.25, 0.355], GOLD, [0, 0.25, 0]);
  // right pauldron: extra layered plate + gold band
  B('box', [0.42, 0.06, 0.54], [-0.68, 2.26, 0.02], GOLD_D);
  B('box', [0.36, 0.2, 0.46], [-0.72, 2.12, 0.02], BLUE_D);

  // ================= RIGHT ARM (holds force staff) =================
  B('box', [0.22, 0.44, 0.24], [-0.64, 1.98, 0.03], BLUE_D, [0.12, 0, 0.16]);
  B('box', [0.24, 0.06, 0.26], [-0.66, 1.9, 0.05], GOLD_D, [0.12, 0, 0.16]);
  B('ico', [0.24, 0.24, 0.24], [-0.68, 1.78, 0.1], GOLD_D);
  B('box', [0.2, 0.4, 0.22], [-0.61, 1.85, 0.22], BLUE, [0.85, 0, 0.1]);
  B('box', [0.22, 0.07, 0.24], [-0.57, 1.91, 0.3], GOLD, [0.85, 0, 0.1]);
  B('sphLo', [0.2, 0.2, 0.22], [-0.525, 1.96, 0.36], BLUE_DD);
  for (const y of [1.9, 1.96, 2.02]) B('box', [0.15, 0.05, 0.07], [-0.52, y, 0.39], BLUE_D);

  // ================= LEFT ARM (raised open palm, warp energy) =================
  B('box', [0.22, 0.44, 0.24], [0.64, 1.98, 0.02], BLUE_D, [0.1, 0, -0.22]);
  B('box', [0.24, 0.06, 0.26], [0.67, 1.9, 0.04], GOLD_D, [0.1, 0, -0.22]);
  B('ico', [0.24, 0.24, 0.24], [0.71, 1.78, 0.08], GOLD_D);
  B('box', [0.2, 0.42, 0.22], [0.74, 1.86, 0.27], BLUE, [1.1, 0, -0.1]);
  B('box', [0.23, 0.07, 0.25], [0.77, 1.95, 0.41], GOLD, [1.1, 0, -0.1]);
  B('box', [0.2, 0.24, 0.1], [0.78, 2.04, 0.47], BLUE_DD, [0.3, 0, -0.08]);
  B('box', [0.22, 0.05, 0.1], [0.78, 2.14, 0.49], GOLD_D, [0.3, 0, -0.08]);
  B('box', [0.04, 0.2, 0.05], [0.69, 2.26, 0.49], BLUE_L, [-0.2, 0, -0.22]);
  B('box', [0.04, 0.2, 0.05], [0.745, 2.29, 0.5], BLUE_L, [-0.2, 0, -0.07]);
  B('box', [0.04, 0.2, 0.05], [0.805, 2.3, 0.505], BLUE_L, [-0.2, 0, 0.04]);
  B('box', [0.04, 0.2, 0.05], [0.865, 2.28, 0.5], BLUE_L, [-0.2, 0, 0.16]);
  B('box', [0.045, 0.16, 0.05], [0.64, 2.12, 0.48], BLUE_L, [0, 0, -0.85]);
  G('ico', [0.3, 0.32, 0.26], [0.78, 2.16, 0.6], CYAN);                      // warpfire aura
  G('ico', [0.16, 0.18, 0.14], [0.78, 2.19, 0.64], ICE);                    // warpfire core

  // ================= FORCE STAFF =================
  B('cyl', [0.055, 2.2, 0.055], [-0.52, 1.38, 0.36], DARK);                 // shaft
  B('cone', [0.09, 0.26, 0.09], [-0.52, 0.2, 0.36], GOLD_D, [PI, 0, 0]);    // ferrule
  for (const y of [0.42, 0.85, 1.3, 1.75, 2.2]) B('cyl', [0.085, 0.07, 0.085], [-0.52, y, 0.36], GOLD_D);
  B('cyl', [0.13, 0.14, 0.13], [-0.52, 2.5, 0.36], GOLD);                   // head collar
  B('torus', [0.42, 0.46, 0.24], [-0.52, 2.72, 0.36], GOLD);                // sun-disc ring
  B('cone', [0.08, 0.26, 0.08], [-0.52, 2.96, 0.36], GOLD);                 // top spike
  B('cone', [0.085, 0.32, 0.085], [-0.7, 2.84, 0.36], GOLD, [0, 0, 0.55]);  // left horn
  B('cone', [0.085, 0.32, 0.085], [-0.34, 2.84, 0.36], GOLD, [0, 0, -0.55]); // right horn
  G('sphLo', [0.3, 0.3, 0.3], [-0.52, 2.72, 0.36], CYAN);                   // glowing orb
  G('octa', [0.15, 0.15, 0.15], [-0.52, 2.72, 0.39], ICE);                  // bright orb core

  // ================= HEAD / HELM =================
  B('cyl', [0.2, 0.18, 0.2], [0, 2.52, 0.02], BLUE_DD);                     // neck
  B('ico', [0.42, 0.48, 0.44], [0, 2.7, 0.04], BLUE);                       // helm
  B('box', [0.3, 0.28, 0.12], [0, 2.66, 0.22], BLUE_DD);                    // faceplate
  B('box', [0.38, 0.08, 0.1], [0, 2.8, 0.2], GOLD, [0.12, 0, 0]);           // gold brow band
  for (const s of [-1, 1]) {
    B('box', [0.06, 0.3, 0.1], [s * 0.18, 2.65, 0.22], GOLD_D);            // cheek frame
    B('box', [0.1, 0.08, 0.14], [s * 0.2, 2.53, 0.16], GOLD_D, [0, 0, s * 0.2]); // jaw guard
    B('box', [0.07, 0.28, 0.3], [s * 0.23, 2.76, 0.02], BLUE_D);           // ear plate
    B('box', [0.035, 0.26, 0.06], [s * 0.27, 2.76, 0.02], GOLD_D);         // ear gold stripe
    G('box', [0.105, 0.045, 0.04], [s * 0.085, 2.71, 0.285], CYAN, [0, 0, s * 0.2]); // glowing eye lens
  }
  B('box', [0.14, 0.045, 0.05], [0, 2.575, 0.285], GOLD_DD);                // gold mouth grille
  B('box', [0.11, 0.025, 0.04], [0, 2.55, 0.295], DARK);                    // grille slot
  G('octa', [0.07, 0.1, 0.05], [0, 2.83, 0.27], CYAN);                      // third-eye gem
  B('torus', [0.48, 0.44, 0.3], [0, 2.86, 0.03], GOLD, [PI / 2, 0, 0]);     // crown band around helm

  // ================= TALL GOLDEN SUN-DISC HEADDRESS =================
  B('box', [0.16, 0.46, 0.16], [0, 3.04, 0.02], BLUE_D, [-0.1, 0, 0]);      // crest stem
  B('box', [0.07, 0.44, 0.05], [0, 3.04, 0.105], GOLD, [-0.1, 0, 0]);       // gold spine
  B('cyl', [0.44, 0.07, 0.44], [0, 2.9, 0], GOLD, [PI / 2, 0, 0]);          // sun disc
  B('cyl', [0.3, 0.08, 0.3], [0, 2.9, 0.015], BLUE_DD, [PI / 2, 0, 0]);     // disc inner plate
  for (let k = 0; k < 8; k++) {
    const a = k * PI / 4 + PI / 8, r = 0.25, len = k % 2 === 0 ? 0.15 : 0.11;
    B('box', [0.05, len, 0.05], [Math.cos(a) * r, 2.9 + Math.sin(a) * r, 0], k % 2 === 0 ? GOLD : GOLD_D, [0, 0, a - PI / 2]);
  }
  G('octa', [0.12, 0.16, 0.06], [0, 2.9, 0.065], CYAN);                      // disc gem
  for (const s of [-1, 1]) {
    B('cone', [0.12, 0.46, 0.12], [s * 0.3, 3.04, 0], GOLD, [0, 0, -s * 0.55]);   // tall gold horn
    B('cone', [0.09, 0.32, 0.09], [s * 0.4, 2.93, 0], GOLD_D, [0, 0, -s * 0.95]); // small side horn
    B('box', [0.07, 0.3, 0.24], [s * 0.27, 2.98, -0.02], BLUE, [0, 0, -s * 0.18]);   // blue side plate
    B('box', [0.03, 0.3, 0.06], [s * 0.315, 2.98, -0.02], GOLD_D, [0, 0, -s * 0.18]); // gold side stripe
  }

  // ================= TATTERED BLUE CAPE =================
  B('box', [0.84, 0.62, 0.08], [0, 2.05, -0.34], BLUE_D, [0.12, 0, 0]);
  B('box', [0.9, 0.66, 0.075], [0, 1.5, -0.41], BLUE_D, [0.13, 0, 0]);
  B('box', [0.05, 1.2, 0.03], [0, 1.55, -0.455], GOLD_D, [0.13, 0, 0]);
  for (const s of [-1, 1]) {
    B('box', [0.4, 0.7, 0.06], [s * 0.24, 0.98, -0.48], BLUE_DD, [0.16, 0, s * 0.08]);
    B('box', [0.41, 0.07, 0.07], [s * 0.27, 0.64, -0.52], GOLD_D, [0.16, 0, s * 0.08]);
  }
  B('box', [0.26, 0.5, 0.05], [0, 0.65, -0.55], BLUE_D, [0.18, 0, 0]);
  B('box', [0.27, 0.06, 0.06], [0, 0.41, -0.6], GOLD_D, [0.18, 0, 0]);

  return { body, glow };
}
