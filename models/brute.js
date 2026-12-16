// models/brute.js — Ork Nob (Warhammer 40,000).
// Pure vertex-colour part list for the instanced enemy renderer (world3d.js merges it).
// Faces +Z, feet on y=0, centred on x=0. Sizes are full metres; positions are part centres; rotations are radians.

export const META = { height: 3.0, radius: 0.98, label: 'Ork Nob' };

export function buildEnemy(P) {
  const body = [], glow = [];
  const B = (geo, s, p, c, r) => body.push(r ? { geo: P[geo], s, p, c, r } : { geo: P[geo], s, p, c });
  const G = (geo, s, p, c, r) => glow.push(r ? { geo: P[geo], s, p, c, r } : { geo: P[geo], s, p, c });

  // Ork palette (bright enough to read under the lit metallic body material).
  const SKIN = 0x5f9a45, SKIN_L = 0x78b055, SKIN_M = 0x56893f, SKIN_D = 0x467a34;
  const IRON = 0x565b5e, IRON_D = 0x3c4043, IRON_L = 0x7c8388, EDGE = 0xc2c9cf;
  const RUST = 0x7a4a2c, LEATHER = 0x4a3324, LEATHER_D = 0x2f2119;
  const BRASS = 0xc79b4c, BONE = 0xd8c39a, BONE_D = 0xb7a37c, RED = 0x8f2a2c, RED_D = 0x6e1f22, HAIR = 0x2a2220;
  const PI = Math.PI;

  // ================= LEGS + FEET =================
  for (const sx of [-1, 1]) {
    const x = sx * 0.44;
    // heavy boots with iron toe caps
    B('box', [0.52, 0.36, 0.8], [x, 0.18, 0.08], LEATHER_D);
    B('box', [0.56, 0.22, 0.3], [x, 0.15, 0.5], IRON);
    B('box', [0.58, 0.07, 0.32], [x, 0.29, 0.5], BRASS);
    B('box', [0.56, 0.1, 0.6], [x, 0.42, 0.02], LEATHER);
    // shins + scrap plates
    B('box', [0.4, 0.68, 0.44], [x, 0.74, 0.0], SKIN_D, [0.04, 0, 0]);
    B('box', [0.44, 0.42, 0.14], [x, 0.74, 0.27], RUST, [0.06, 0, 0]);
    B('box', [0.48, 0.09, 0.16], [x, 0.95, 0.29], IRON, [0.06, 0, 0]);
    B('box', [0.46, 0.08, 0.15], [x, 0.55, 0.28], IRON_D, [0.06, 0, 0]);
    // knee + spike
    B('box', [0.44, 0.26, 0.32], [x, 1.07, 0.2], IRON);
    B('cone', [0.14, 0.28, 0.14], [x, 1.09, 0.42], IRON_L, [PI / 2, 0, 0]);
    // thighs
    B('sph', [0.54, 0.72, 0.58], [x, 1.38, 0.0], SKIN);
    B('box', [0.18, 0.48, 0.52], [sx * 0.69, 1.38, 0.02], RUST, [0, 0, sx * 0.08]);
    B('box', [0.56, 0.1, 0.6], [x, 1.2, 0.0], LEATHER);
  }

  // ================= TORSO: massive barrel chest, hunched back =================
  B('box', [1.08, 0.36, 0.8], [0, 1.68, 0.0], LEATHER_D);                  // waist
  B('sph', [1.28, 1.04, 1.06], [0, 2.04, 0.06], SKIN);                     // belly
  B('sph', [1.58, 1.28, 1.18], [0, 2.44, -0.02], SKIN);                    // chest
  B('sph', [0.64, 0.5, 0.34], [0.34, 2.52, 0.46], SKIN_L);                 // pec L
  B('sph', [0.64, 0.5, 0.34], [-0.34, 2.52, 0.46], SKIN_L);                // pec R
  B('sph', [1.32, 1.08, 0.88], [0, 2.64, -0.34], SKIN_D);                  // hunched back hump
  B('box', [1.16, 0.2, 0.88], [0, 1.62, 0.02], LEATHER);                   // belt
  B('box', [0.38, 0.32, 0.14], [0, 1.62, 0.47], BRASS);                    // buckle
  B('box', [0.2, 0.18, 0.06], [0, 1.62, 0.555], RED_D);                    // buckle glyph
  B('sphLo', [0.28, 0.3, 0.26], [0.46, 1.48, 0.42], BONE);                 // skull trophy on belt
  B('box', [0.07, 0.09, 0.05], [0.4, 1.51, 0.545], LEATHER_D);             // skull eye
  B('box', [0.07, 0.09, 0.05], [0.52, 1.51, 0.545], LEATHER_D);            // skull eye
  B('box', [0.42, 0.52, 0.14], [0.36, 1.36, 0.4], RUST, [0.08, 0, -0.06]);   // tasset L
  B('box', [0.42, 0.52, 0.14], [-0.36, 1.36, 0.4], RUST, [0.08, 0, 0.06]);   // tasset R

  // scrap chest plate with crude skull glyph + crossing leather straps
  B('box', [0.98, 0.64, 0.16], [0, 2.44, 0.58], RUST, [0.06, 0, 0.05]);
  B('box', [1.02, 0.12, 0.2], [0, 2.74, 0.58], IRON, [0.06, 0, 0.05]);
  B('box', [1.02, 0.14, 0.2], [0, 2.14, 0.58], IRON, [0.06, 0, 0.05]);
  B('box', [0.32, 0.32, 0.07], [0.02, 2.44, 0.68], BONE, [0.06, 0, 0.05]);   // skull emblem
  B('box', [0.08, 0.1, 0.05], [-0.05, 2.47, 0.72], LEATHER_D, [0.06, 0, 0.05]);
  B('box', [0.08, 0.1, 0.05], [0.09, 2.47, 0.72], LEATHER_D, [0.06, 0, 0.05]);
  B('box', [0.16, 1.38, 0.12], [-0.02, 2.42, 0.66], LEATHER, [0.05, 0, 0.62]); // diagonal chest strap
  B('box', [0.16, 1.5, 0.12], [0.0, 2.44, -0.76], LEATHER, [0, 0, 0.55]);      // back harness strap
  B('box', [0.76, 0.5, 0.14], [-0.24, 2.94, -0.78], IRON, [0.16, 0, 0.12]);  // scrap back plate

  // bosspole with ragged red banner on the back
  B('cyl', [0.08, 1.9, 0.08], [0.52, 3.0, -0.5], IRON, [0.12, 0, -0.14]);
  B('sphLo', [0.16, 0.16, 0.16], [0.65, 3.94, -0.38], BRASS);
  B('box', [0.62, 0.46, 0.06], [0.88, 3.52, -0.42], RED, [0, 0, -0.16]);
  B('box', [0.3, 0.36, 0.06], [1.03, 3.1, -0.42], RED_D, [0, 0, -0.3]);
  B('box', [0.14, 0.26, 0.05], [0.88, 3.52, -0.46], BONE, [0, 0, -0.16]);

  // ================= HEAD: roaring Ork face, underbite, tusks =================
  B('sph', [0.78, 0.74, 0.78], [0, 2.98, 0.24], SKIN);                      // skull base
  B('box', [0.84, 0.2, 0.36], [0, 3.15, 0.52], SKIN_D, [0.14, 0, 0]);       // heavy brow ridge
  B('box', [0.28, 0.15, 0.17], [0, 3.0, 0.68], SKIN_D, [0.15, 0, 0]);       // flat nose
  B('box', [0.76, 0.3, 0.5], [0, 2.81, 0.5], SKIN_M, [0.06, 0, 0]);         // underbite jaw
  B('box', [0.56, 0.2, 0.12], [0, 2.77, 0.755], IRON, [0.06, 0, 0]);        // iron jaw plate
  B('sphLo', [0.26, 0.18, 0.26], [0.34, 2.95, 0.47], SKIN_M);               // cheek L
  B('sphLo', [0.26, 0.18, 0.26], [-0.34, 2.95, 0.47], SKIN_M);              // cheek R
  B('cone', [0.16, 0.44, 0.12], [0.45, 3.04, 0.14], SKIN, [0.15, 0, -1.15]);    // pointed ear L
  B('cone', [0.16, 0.44, 0.12], [-0.45, 3.04, 0.14], SKIN, [0.15, 0, 1.15]);    // pointed ear R
  B('cone', [0.14, 0.48, 0.12], [0.25, 3.04, 0.8], BONE, [0.22, 0, -0.22]);     // big lower tusk L
  B('cone', [0.14, 0.48, 0.12], [-0.25, 3.04, 0.8], BONE, [0.22, 0, 0.22]);     // big lower tusk R
  B('coneLo', [0.07, 0.17, 0.07], [0.1, 2.95, 0.77], BONE_D, [0.3, 0, -0.06]);  // small tooth
  B('coneLo', [0.07, 0.17, 0.07], [-0.1, 2.95, 0.77], BONE_D, [0.3, 0, 0.06]);  // small tooth
  B('box', [0.26, 0.15, 0.09], [0.2, 3.045, 0.61], LEATHER_D, [0.1, 0, -0.1]);  // eye socket L
  B('box', [0.26, 0.15, 0.09], [-0.2, 3.045, 0.61], LEATHER_D, [0.1, 0, 0.1]);  // eye socket R
  B('box', [0.54, 0.13, 0.56], [0, 3.42, 0.22], IRON_D, [0.12, 0, 0]);       // crude iron scalp plate
  B('box', [0.58, 0.06, 0.6], [0, 3.36, 0.22], BRASS, [0.12, 0, 0]);        // scalp plate rim
  B('cone', [0.16, 0.42, 0.16], [0, 3.62, 0.02], HAIR, [-0.5, 0, 0]);       // topknot tuft
  B('cone', [0.11, 0.3, 0.11], [0.12, 3.57, -0.08], HAIR, [-0.62, 0, -0.22]);
  // glowing red eyes, deep under the brow
  G('box', [0.16, 0.065, 0.05], [0.2, 3.045, 0.665], 0xff3a2a, [0.1, 0, -0.1]);
  G('box', [0.16, 0.065, 0.05], [-0.2, 3.045, 0.665], 0xff3a2a, [0.1, 0, 0.1]);

  // ================= SHOULDERS =================
  // huge spiked scrap pauldron on the left shoulder (+X)
  B('box', [0.92, 0.22, 0.94], [0.98, 2.78, 0.0], IRON_D, [0, 0, -0.2]);
  B('box', [0.82, 0.2, 0.84], [1.0, 2.95, 0.0], IRON, [0, 0, -0.26]);
  B('box', [0.58, 0.12, 0.62], [1.02, 3.1, 0.0], RUST, [0, 0, -0.3]);
  B('box', [0.96, 0.1, 0.98], [0.955, 2.67, 0.0], BRASS, [0, 0, -0.18]);
  B('box', [0.38, 0.28, 0.08], [1.01, 2.9, 0.49], RED, [0, 0, -0.24]);
  B('box', [0.16, 0.2, 0.05], [1.01, 2.9, 0.545], BONE, [0, 0, -0.24]);
  B('cyl', [0.26, 0.1, 0.26], [1.14, 3.22, 0.0], BRASS, [0, 0, -0.38]);
  B('cone', [0.2, 0.7, 0.2], [1.22, 3.44, 0.0], IRON_L, [0, 0, -0.38]);
  B('cone', [0.16, 0.52, 0.16], [0.9, 3.4, 0.26], IRON_L, [0.14, 0, -0.12]);
  B('cone', [0.16, 0.5, 0.16], [0.88, 3.38, -0.26], IRON_L, [-0.16, 0, -0.08]);
  // smaller scrap pad on the right shoulder (-X)
  B('box', [0.72, 0.18, 0.78], [-0.94, 2.86, 0.0], RUST, [0, 0, 0.24]);
  B('box', [0.76, 0.09, 0.82], [-0.9, 2.73, 0.0], LEATHER, [0, 0, 0.22]);
  B('box', [0.32, 0.16, 0.32], [-1.0, 2.98, 0.2], IRON, [0, 0, 0.24]);

  // ================= ARMS =================
  // left arm (+X): massive arm ending in an iron-plated fist
  B('sph', [0.86, 0.82, 0.84], [0.9, 2.48, 0.0], SKIN);                      // deltoid
  B('sph', [0.64, 0.82, 0.64], [1.04, 2.16, 0.06], SKIN, [0, 0, -0.16]);     // upper arm
  B('sph', [0.52, 0.5, 0.5], [1.0, 2.12, 0.2], SKIN_L);                      // bicep bulge
  B('box', [0.36, 0.22, 0.36], [1.14, 1.84, 0.14], IRON);                    // elbow plate
  B('sph', [0.58, 0.78, 0.6], [1.16, 1.6, 0.36], SKIN_D, [0.5, 0, -0.06]);   // forearm
  B('box', [0.52, 0.44, 0.16], [1.16, 1.62, 0.62], RUST, [0.5, 0, -0.06]);   // forearm plate
  B('box', [0.56, 0.09, 0.18], [1.16, 1.82, 0.52], BRASS, [0.5, 0, -0.06]);  // forearm plate rim
  B('sph', [0.62, 0.56, 0.6], [1.16, 1.26, 0.68], SKIN);                     // fist
  B('box', [0.52, 0.2, 0.22], [1.16, 1.28, 0.93], IRON, [0.25, 0, 0]);       // knuckle plate

  // right arm (-X): reaches forward, gripping the choppa
  B('sph', [0.86, 0.82, 0.84], [-0.9, 2.48, 0.02], SKIN);                    // deltoid
  B('sph', [0.64, 0.86, 0.64], [-1.02, 2.18, 0.16], SKIN, [0.2, 0, 0.14]);   // upper arm
  B('sph', [0.5, 0.48, 0.5], [-1.02, 2.14, 0.3], SKIN_L);                    // bicep bulge
  B('box', [0.36, 0.22, 0.36], [-1.08, 1.9, 0.34], IRON);                    // elbow plate
  B('sph', [0.58, 0.8, 0.58], [-1.12, 1.7, 0.52], SKIN_D, [0.75, 0, 0.05]);  // forearm
  B('box', [0.56, 0.4, 0.2], [-1.12, 1.72, 0.62], RUST, [0.75, 0, 0.05]);    // bracer plate
  B('sph', [0.6, 0.54, 0.6], [-1.14, 1.5, 0.8], SKIN);                       // fist
  B('box', [0.62, 0.12, 0.44], [-1.14, 1.52, 0.8], LEATHER_D, [0.1, 0, 0]);  // grip strap

  // ================= GIANT CHOPPA =================
  B('cyl', [0.11, 1.32, 0.11], [-1.16, 1.56, 0.93], LEATHER_D, [0.2, 0, 0]);      // thick handle
  B('sphLo', [0.22, 0.22, 0.22], [-1.16, 0.91, 0.8], IRON);                       // pommel
  B('box', [0.17, 0.32, 0.17], [-1.16, 1.5, 0.915], RED_D, [0.2, 0, 0]);          // grip wrap
  B('box', [0.28, 0.18, 0.38], [-1.16, 2.09, 1.0], BRASS, [0.2, 0, 0]);           // guard collar
  B('box', [0.12, 0.86, 1.08], [-1.16, 2.46, 1.54], IRON, [0.16, 0, 0]);          // main cleaver blade
  B('box', [0.15, 0.2, 1.1], [-1.16, 2.8, 1.51], IRON_D, [0.16, 0, 0]);           // heavy spine band
  B('box', [0.15, 0.18, 1.1], [-1.16, 2.08, 1.59], EDGE, [0.16, 0, 0]);           // bright worn cutting edge
  B('box', [0.12, 0.48, 0.3], [-1.16, 2.34, 2.02], IRON_L, [0.16, 0, 0]);         // front cleaver block
  B('box', [0.14, 0.18, 0.34], [-1.16, 1.96, 2.08], EDGE, [0.16, 0, 0]);          // front edge tip
  B('box', [0.16, 0.26, 0.4], [-1.16, 2.2, 1.5], RED_D, [0.16, 0, 0]);            // blood stain
  B('box', [0.17, 0.36, 0.46], [-1.16, 2.64, 1.16], RUST, [0.16, 0, 0]);          // bolted reinforcement plate
  B('sphLo', [0.2, 0.13, 0.13], [-1.16, 2.74, 1.36], BRASS);                      // rivet
  B('sphLo', [0.2, 0.13, 0.13], [-1.16, 2.76, 1.66], BRASS);                      // rivet
  B('sphLo', [0.2, 0.13, 0.13], [-1.16, 2.72, 1.92], BRASS);                      // rivet
  B('box', [0.17, 0.26, 0.3], [-1.16, 2.38, 1.66], BRASS, [0.16, 0, 0]);          // glyph plate

  return { body, glow };
}
