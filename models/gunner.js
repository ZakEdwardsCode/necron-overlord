// models/gunner.js — Chaos Space Marine (Warhammer 40,000).
// Pure data module: vertex-coloured parts merged by world3d.js into one lit metallic body mesh
// plus one additive glow mesh. Faces +Z, feet at y=0, centred at x=0. Sizes are full metres.
export const META = { height: 2.25, radius: 0.72, label: 'Chaos Space Marine' };

export function buildEnemy(P) {
  const body = [];
  const glow = [];
  // Design units are built at hero scale, then uniformly scaled by K to game size (~2.35 m to helm crown, ~2.56 m to horn tips).
  const K = 0.87;
  const sc = (a) => [a[0] * K, a[1] * K, a[2] * K];
  // B(geoKey, fullSize[x,y,z], centre[x,y,z], colour, rotation[x,y,z]?)
  const B = (geo, s, p, c, r) => {
    const part = { geo: P[geo], s: sc(s), p: sc(p), c };
    if (r) part.r = r;
    body.push(part);
  };
  const G = (geo, s, p, c, r) => {
    const part = { geo: P[geo], s: sc(s), p: sc(p), c };
    if (r) part.r = r;
    glow.push(part);
  };

  // ---------- palette: black-gold Heretic Astartes plate, crimson tainted cloth, brass trim ----------
  const BLACK = 0x2c313a, PLATE = 0x353c47, JOINT = 0x242931, DARK = 0x1c2026, DEEP = 0x14171b, STEEL = 0x4a4f56;
  const GOLD = 0xc79b4c, GOLD_D = 0x9a7436, BRASS_L = 0xd9b06a;
  const CLOTH = 0x5a1b20, CLOTH_D = 0x45141a, LEATHER = 0x3a2a22, BONE = 0xcdbb96, TEETH = 0x9a8f7a;
  const EYE = 0xff3b30, EMBER = 0xff7a2e;

  // ================= LEGS: heavy power-armoured greaves, big knee pads, thigh plates =================
  for (const sx of [-1, 1]) {
    const x = sx * 0.3;
    B('box', [0.36, 0.18, 0.5], [x, 0.09, 0.06], BLACK);                         // armoured boot
    B('box', [0.34, 0.15, 0.24], [x, 0.095, 0.36], PLATE, [0.08, 0, 0]);         // toe cap
    B('box', [0.26, 0.14, 0.26], [x, 0.21, -0.02], DARK);                        // ankle joint
    B('box', [0.34, 0.44, 0.36], [x, 0.48, 0.0], BLACK);                         // greave / shin
    B('box', [0.28, 0.38, 0.1], [x, 0.48, 0.2], PLATE);                          // raised shin plate
    B('ico', [0.4, 0.36, 0.34], [x, 0.78, 0.1], PLATE);                          // huge knee pad
    B('box', [0.32, 0.07, 0.12], [x, 0.92, 0.21], GOLD);                         // knee trim
    B('box', [0.4, 0.46, 0.42], [x, 1.06, 0.0], JOINT);                          // thigh
    B('box', [0.1, 0.4, 0.4], [sx * 0.51, 1.06, 0.0], PLATE);                    // outer thigh plate
  }

  // ================= PELVIS, BELT, SKULL BUCKLE, TAINTED TABARD =================
  B('box', [0.72, 0.3, 0.5], [0, 1.33, 0], JOINT);                               // pelvis block
  B('box', [0.3, 0.3, 0.14], [0, 1.3, 0.22], PLATE, [0.08, 0, 0]);               // armoured codpiece
  B('box', [0.84, 0.14, 0.56], [0, 1.49, 0], LEATHER);                           // belt
  B('sphLo', [0.17, 0.18, 0.12], [0, 1.49, 0.34], BONE);                        // skull buckle
  B('torusThin', [0.26, 0.26, 0.2], [0, 1.49, 0.355], GOLD_D, [Math.PI / 2, 0, 0]); // brass ring around skull
  B('box', [0.42, 0.74, 0.06], [0, 1.05, 0.31], CLOTH);                          // front tabard
  B('box', [0.05, 0.72, 0.055], [0.19, 1.05, 0.335], GOLD_D);                    // gold cloth edge
  B('box', [0.05, 0.72, 0.055], [-0.19, 1.05, 0.335], GOLD_D);
  B('box', [0.42, 0.05, 0.06], [0, 0.7, 0.335], GOLD);                           // gold hem
  B('box', [0.34, 0.2, 0.05], [0.03, 0.59, 0.32], CLOTH_D);                      // tattered end
  B('box', [0.46, 0.62, 0.06], [0, 1.07, -0.3], CLOTH_D);                        // back tabard
  B('box', [0.46, 0.05, 0.065], [0, 0.79, -0.3], GOLD_D);                        // back hem

  // ================= TORSO: segmented abdomen, huge chest plate, gorget, brass chaos star =================
  B('box', [0.6, 0.34, 0.44], [0, 1.64, 0.0], JOINT);                            // abdomen core
  B('box', [0.64, 0.07, 0.48], [0, 1.58, 0.0], PLATE);                           // segmented ab plates
  B('box', [0.64, 0.07, 0.48], [0, 1.8, 0.0], PLATE);
  B('ico', [0.98, 0.66, 0.7], [0, 1.94, 0.0], BLACK);                            // chest core
  B('box', [0.84, 0.46, 0.18], [0, 1.97, 0.32], PLATE, [0.14, 0, 0]);            // main breastplate
  B('box', [0.68, 0.16, 0.14], [0, 2.15, 0.25], BLACK, [0.5, 0, 0]);             // upper chest / collar plate
  B('box', [0.86, 0.07, 0.06], [0, 1.78, 0.4], GOLD, [0.12, 0, 0]);              // gold breastplate trim
  B('box', [0.82, 0.58, 0.18], [0, 1.95, -0.28], BLACK);                         // back plate
  B('box', [0.7, 0.16, 0.54], [0, 2.21, -0.02], BLACK);                          // gorget base
  B('box', [0.14, 0.26, 0.34], [0.34, 2.29, 0.0], PLATE, [0, 0, -0.22]);         // high collar sides
  B('box', [0.14, 0.26, 0.34], [-0.34, 2.29, 0.0], PLATE, [0, 0, 0.22]);
  // brass eight-point chaos star on the chest
  B('box', [0.4, 0.075, 0.05], [0, 2.0, 0.44], GOLD, [0.14, 0, 0.785]);
  B('box', [0.4, 0.075, 0.05], [0, 2.0, 0.44], GOLD, [0.14, 0, -0.785]);
  B('box', [0.075, 0.4, 0.05], [0, 2.0, 0.44], GOLD, [0.14, 0, 0]);
  B('box', [0.4, 0.075, 0.05], [0, 2.0, 0.44], GOLD, [0.14, 0, 0]);
  B('cyl', [0.13, 0.05, 0.13], [0, 2.0, 0.462], GOLD_D, [1.43, 0, 0]);

  // ================= POWER PACK: twin exhaust stacks with embers, brass icon ring + skull trophy =================
  B('box', [0.62, 0.5, 0.3], [0, 2.03, -0.5], BLACK);                            // main pack
  B('ico', [0.5, 0.26, 0.26], [0, 2.27, -0.48], PLATE);                          // rounded pack top
  for (const sx of [-1, 1]) {
    const x = sx * 0.2;
    B('cyl', [0.14, 0.38, 0.14], [x, 2.43, -0.56], DARK);                        // exhaust stack
    B('torus', [0.2, 0.2, 0.2], [x, 2.6, -0.56], STEEL, [Math.PI / 2, 0, 0]);    // stack rim
    G('sphLo', [0.09, 0.05, 0.09], [x, 2.61, -0.56], EMBER);                     // glowing ember vent
  }
  B('torus', [0.22, 0.22, 0.12], [0, 2.04, -0.675], GOLD);                       // brass icon ring
  B('sphLo', [0.15, 0.16, 0.12], [0, 2.04, -0.675], BONE);                      // skull trophy on pack

  // ================= PAULDRONS: huge layered domes, gold rim rings, skull icons, trim spikes =================
  for (const sx of [-1, 1]) {
    B('sphLo', [0.42, 0.42, 0.42], [sx * 0.62, 2.06, 0.0], JOINT);               // shoulder joint
    B('ico', [0.64, 0.58, 0.68], [sx * 0.76, 2.2, 0.0], PLATE);                  // main dome
    B('box', [0.2, 0.44, 0.58], [sx * 1.02, 2.16, 0.0], BLACK);                  // outer armour plate
    B('box', [0.52, 0.1, 0.56], [sx * 0.78, 2.47, 0.0], PLATE, [0, 0, -sx * 0.2]); // top plate
    B('torus', [0.66, 0.66, 0.44], [sx * 0.78, 2.09, 0.0], GOLD, [Math.PI / 2, 0, 0]); // thick brass rim ring
    B('box', [0.24, 0.24, 0.08], [sx * 0.8, 2.22, 0.29], GOLD_D, [0, 0, 0.785]); // diamond emblem plate
    B('sphLo', [0.16, 0.18, 0.12], [sx * 0.8, 2.22, 0.34], BONE);               // brass-rimmed skull icon
    B('cyl', [0.2, 0.1, 0.2], [sx * 0.92, 2.5, 0.0], GOLD_D, [0, 0, -sx * 0.45]); // trim spike base
    B('cone', [0.13, 0.34, 0.13], [sx * 0.99, 2.63, 0.0], BLACK, [0, 0, -sx * 0.45]); // pauldron spike
  }

  // ================= ARMS: right hand on the trigger, left arm across to support the fore-end =================
  B('box', [0.28, 0.36, 0.3], [-0.68, 1.92, 0.2], JOINT, [1.05, 0, 0.2]);        // right upper arm
  B('sphLo', [0.3, 0.3, 0.3], [-0.64, 1.84, 0.34], PLATE);                       // right elbow
  B('box', [0.26, 0.4, 0.26], [-0.56, 1.86, 0.48], BLACK, [1.36, 0, -0.58]);     // right forearm
  B('box', [0.24, 0.22, 0.24], [-0.47, 1.9, 0.64], DARK);                        // right gauntlet
  B('box', [0.28, 0.46, 0.3], [0.5, 1.94, 0.29], JOINT, [1.8, 0, 0.8]);          // left upper arm, angled forward
  B('sphLo', [0.3, 0.3, 0.3], [0.26, 1.88, 0.5], PLATE);                         // left elbow
  B('box', [0.26, 0.5, 0.26], [0.07, 1.9, 0.66], BLACK, [1.46, 0, 0.9]);         // left forearm across the chest
  B('box', [0.24, 0.22, 0.24], [-0.2, 1.92, 0.87], DARK);                        // left gauntlet on foregrip

  // ================= HEAVY BOLTER: boxy receiver, cooling rings, ammo drum, glowing muzzle =================
  B('box', [0.22, 0.28, 0.72], [-0.42, 1.97, 0.72], BLACK);                      // receiver
  B('box', [0.24, 0.06, 0.4], [-0.42, 1.82, 0.72], GOLD_D);                      // gold lower rail
  B('cyl', [0.14, 0.5, 0.14], [-0.42, 1.97, 1.24], STEEL, [Math.PI / 2, 0, 0]);  // heavy barrel
  B('torus', [0.21, 0.21, 0.21], [-0.42, 1.97, 1.04], DARK);                     // cooling rings
  B('torus', [0.21, 0.21, 0.21], [-0.42, 1.97, 1.32], DARK);
  B('cyl', [0.22, 0.16, 0.22], [-0.42, 1.97, 1.5], DEEP, [Math.PI / 2, 0, 0]);   // muzzle brake
  G('sph', [0.13, 0.13, 0.07], [-0.42, 1.97, 1.585], EMBER);                     // muzzle glow
  B('cyl', [0.32, 0.22, 0.32], [-0.66, 1.86, 0.62], JOINT, [0, 0, Math.PI / 2]); // side ammo drum
  B('box', [0.1, 0.08, 0.3], [-0.5, 2.14, 0.78], LEATHER);                       // belt feed chute
  B('box', [0.05, 0.07, 0.05], [-0.47, 2.2, 0.74], GOLD);                        // brass round in the feed
  B('box', [0.05, 0.07, 0.05], [-0.47, 2.2, 0.86], GOLD);
  B('box', [0.18, 0.24, 0.34], [-0.5, 1.92, 0.28], JOINT, [0.12, 0, 0]);         // stock
  B('box', [0.1, 0.2, 0.12], [-0.5, 1.78, 0.48], DEEP, [0.3, 0, 0]);             // pistol grip
  B('box', [0.2, 0.14, 0.26], [-0.3, 1.88, 0.94], DARK);                         // fore-end / handguard

  // ================= HEAD: horned chaos helm, snarling grille, glowing red eye lenses =================
  B('cyl', [0.24, 0.2, 0.24], [0, 2.32, 0.02], DARK);                            // neck
  B('sph', [0.44, 0.42, 0.46], [0, 2.43, 0.06], PLATE);                          // helmet shell
  B('ico', [0.36, 0.2, 0.4], [0, 2.62, 0.03], BLACK);                            // helm crown ridge
  B('box', [0.32, 0.3, 0.14], [0, 2.42, 0.25], BLACK, [0.05, 0, 0]);             // faceplate
  B('box', [0.4, 0.08, 0.14], [0, 2.55, 0.26], PLATE, [0.2, 0, 0]);              // brow ridge
  B('box', [0.24, 0.16, 0.1], [0, 2.34, 0.31], DEEP, [0.12, 0, 0]);              // breather grille
  B('box', [0.03, 0.11, 0.04], [0.06, 2.34, 0.36], TEETH);                       // grille teeth
  B('box', [0.03, 0.11, 0.04], [-0.06, 2.34, 0.36], TEETH);
  for (const sx of [-1, 1]) {
    G('box', [0.11, 0.055, 0.05], [sx * 0.1, 2.49, 0.335], EYE, [0, 0, sx * 0.22]); // glowing red eye lens
    B('box', [0.09, 0.24, 0.22], [sx * 0.215, 2.42, 0.18], BLACK);               // cheek guard
    B('cyl', [0.05, 0.24, 0.05], [sx * 0.19, 2.3, 0.29], DARK, [0.55, 0, -sx * 0.55]); // breather tube
    B('cyl', [0.15, 0.08, 0.15], [sx * 0.17, 2.58, 0.06], GOLD_D, [0, 0, -sx * 0.7]); // horn base collar
    B('cone', [0.13, 0.3, 0.13], [sx * 0.27, 2.69, 0.05], GOLD, [0, 0, -sx * 0.8]);   // brass horn, sweeping out
    B('cone', [0.085, 0.26, 0.085], [sx * 0.44, 2.82, 0.0], BRASS_L, [0.1, 0, -sx * 0.32]); // horn tip, curving up
  }

  return { body, glow };
}
