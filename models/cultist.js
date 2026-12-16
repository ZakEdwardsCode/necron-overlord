// models/cultist.js — Chaos Cultist (Warhammer 40,000).
// Pure data module: vertex-coloured parts merged by world3d.js into one lit body mesh + one additive glow mesh.
// Faces +Z, feet at y=0, centred at x=0. Units are metres.
export const META = { height: 1.92, radius: 0.55, label: 'Chaos Cultist' };

export function buildEnemy(P) {
  const body = [];
  const glow = [];
  // B(geoKey, fullSize[x,y,z], centre[x,y,z], colour, rotation[x,y,z]?)
  const B = (geo, s, p, c, r) => body.push({ geo: P[geo], s, p, c, r });
  const G = (geo, s, p, c, r) => glow.push({ geo: P[geo], s, p, c, r });

  // palette
  const ROBE_D = 0x3d1218, ROBE = 0x5a1b20, ROBE_L = 0x6e2a22, CLOTH = 0x2c1518;
  const LEATHER = 0x3a2a22, LEATHER_L = 0x583d2e;
  const BONE = 0xcfc3a6, BONE_D = 0xb3a488;
  const SKIN = 0xb08a6e, STEEL = 0x565c66, STEEL_D = 0x3a3f47, WOOD = 0x5c3a22;
  const BRASS = 0xc79b4c, BRASS_D = 0x9a7736;

  // ---------- boots + wrapped shins ----------
  for (const sx of [-1, 1]) {
    B('box', [0.2, 0.2, 0.38], [sx * 0.16, 0.1, 0.04], LEATHER);
    B('box', [0.21, 0.1, 0.16], [sx * 0.16, 0.06, 0.24], LEATHER_L);
    B('box', [0.17, 0.42, 0.19], [sx * 0.16, 0.36, 0.02], ROBE_D);
    B('box', [0.19, 0.05, 0.21], [sx * 0.16, 0.4, 0.02], LEATHER);
    B('box', [0.19, 0.05, 0.21], [sx * 0.16, 0.28, 0.02], LEATHER);
  }

  // ---------- ragged robe skirt (two layered cones, wide ragged hem) ----------
  B('cone', [1.04, 0.98, 0.96], [0, 0.63, -0.02], ROBE_D);
  B('cone', [0.88, 0.52, 0.8], [0, 0.86, -0.02], ROBE);
  // layered front robe folds
  B('box', [0.2, 0.46, 0.08], [-0.2, 0.66, 0.19], ROBE, [0.08, 0.2, 0.06]);
  B('box', [0.2, 0.5, 0.08], [0.2, 0.64, 0.19], ROBE_D, [0.08, -0.2, -0.06]);
  // torn hem rags around the bottom (cones flipped point-down)
  const hem = [
    [-0.38, 0.2, 0.2], [-0.43, 0.2, -0.04], [-0.3, 0.19, -0.28],
    [0.38, 0.2, 0.2], [0.43, 0.2, -0.04], [0.3, 0.19, -0.28],
  ];
  hem.forEach(([x, y, z], i) => {
    B('cone', [0.17 + (i % 2) * 0.03, 0.26 + (i % 3) * 0.03, 0.11], [x, y, z], i % 2 ? ROBE : ROBE_D, [Math.PI, 0, 0]);
  });

  // ---------- hanging tabard with glowing chaos rune strip ----------
  B('box', [0.25, 0.52, 0.05], [0, 0.69, 0.25], CLOTH, [0.06, 0, 0]);
  B('cone', [0.13, 0.22, 0.055], [-0.065, 0.35, 0.27], CLOTH, [Math.PI, 0, 0]);
  B('cone', [0.13, 0.28, 0.055], [0.065, 0.32, 0.27], ROBE_D, [Math.PI, 0, 0]);
  G('box', [0.06, 0.3, 0.025], [0, 0.73, 0.283], 0xff7a2a);

  // ---------- belt, pouches, brass chaos medallion, parchment seals ----------
  B('box', [0.54, 0.13, 0.4], [0, 1.1, 0], LEATHER);
  B('torusThin', [0.56, 0.56, 0.36], [0, 1.07, 0], LEATHER_L, [Math.PI / 2, 0, 0]);
  B('box', [0.12, 0.12, 0.05], [0, 1.1, 0.21], BRASS);
  // 8-point chaos star medallion on the right hip
  B('box', [0.014, 0.14, 0.03], [0.19, 1.05, 0.215], BRASS, [0, 0, Math.PI / 4]);
  B('box', [0.014, 0.14, 0.03], [0.19, 1.05, 0.215], BRASS, [0, 0, -Math.PI / 4]);
  B('sphLo', [0.06, 0.06, 0.04], [0.19, 1.05, 0.225], BRASS_D);
  G('octa', [0.055, 0.1, 0.055], [0.27, 0.99, 0.2], 0xff7a2a);
  B('box', [0.14, 0.15, 0.1], [-0.2, 1.04, 0.17], LEATHER_L, [0.1, 0, 0]);
  B('box', [0.12, 0.13, 0.1], [-0.32, 1.03, 0.06], LEATHER_L, [0, 0.4, 0.08]);
  B('box', [0.07, 0.2, 0.02], [-0.25, 0.92, 0.2], BONE_D, [0.05, 0.2, 0.1]);
  B('box', [0.06, 0.16, 0.02], [0.24, 0.94, 0.2], BONE_D, [0.05, -0.2, -0.1]);
  // hanging cloth strips
  B('box', [0.08, 0.34, 0.04], [-0.12, 0.86, 0.23], ROBE, [0.08, 0, 0.06]);
  B('box', [0.07, 0.28, 0.04], [0.13, 0.9, 0.22], ROBE_D, [0.06, 0, -0.08]);

  // ---------- torso, crossed leather straps, shoulder mantle ----------
  B('sphHi', [0.66, 0.62, 0.46], [0, 1.32, 0], ROBE);
  B('box', [0.44, 0.42, 0.12], [0, 1.32, 0.17], ROBE_D);
  B('box', [0.56, 0.065, 0.05], [0, 1.36, 0.232], LEATHER, [0, 0, 0.62]);
  B('box', [0.56, 0.065, 0.05], [0, 1.36, 0.232], LEATHER, [0, 0, -0.62]);
  B('sphHi', [0.92, 0.34, 0.54], [0, 1.52, -0.01], ROBE_L);
  B('box', [0.2, 0.22, 0.1], [-0.28, 1.44, 0.15], ROBE, [0.1, 0, 0.2]);
  B('box', [0.2, 0.22, 0.1], [0.28, 1.44, 0.15], ROBE, [0.1, 0, -0.2]);
  B('box', [0.5, 0.36, 0.08], [0, 1.34, -0.2], ROBE_D, [0.12, 0, 0]);

  // ---------- long ragged back cloak ----------
  B('box', [0.56, 0.8, 0.06], [0, 1.0, -0.27], ROBE_D, [0.14, 0, 0]);
  B('box', [0.4, 0.5, 0.05], [0, 0.88, -0.34], ROBE, [0.2, 0, 0]);
  B('cone', [0.18, 0.28, 0.08], [-0.17, 0.52, -0.355], ROBE_D, [Math.PI, 0, 0]);
  B('cone', [0.18, 0.34, 0.08], [0, 0.49, -0.37], ROBE, [Math.PI, 0, 0]);
  B('cone', [0.18, 0.26, 0.08], [0.17, 0.53, -0.355], ROBE_D, [Math.PI, 0, 0]);

  // ---------- right arm (-X) holding the autogun ----------
  B('box', [0.18, 0.42, 0.2], [-0.4, 1.34, 0], ROBE, [0, 0, 0.16]);
  B('sphLo', [0.23, 0.21, 0.23], [-0.42, 1.47, 0], ROBE_L);
  B('cone', [0.13, 0.24, 0.13], [-0.49, 1.18, -0.02], ROBE_D, [Math.PI, 0, 0]);
  B('box', [0.13, 0.4, 0.14], [-0.4, 1.08, 0.2], SKIN, [-1.05, 0, 0.05]);
  B('box', [0.16, 0.2, 0.17], [-0.4, 1.03, 0.26], LEATHER, [-1.05, 0, 0.05]);
  B('sphLo', [0.17, 0.16, 0.17], [-0.36, 0.99, 0.39], SKIN);

  // crude autogun (steel receiver, wooden stock, magazine, barrel, glowing sight)
  B('box', [0.13, 0.17, 0.58], [-0.33, 1.16, 0.56], STEEL);
  B('box', [0.1, 0.05, 0.46], [-0.33, 1.265, 0.58], STEEL_D);
  B('box', [0.11, 0.15, 0.3], [-0.33, 1.13, 0.14], WOOD, [0.08, 0, 0]);
  B('box', [0.12, 0.06, 0.06], [-0.33, 1.14, 0.0], STEEL_D);
  B('box', [0.09, 0.2, 0.11], [-0.35, 1.02, 0.37], LEATHER, [-0.3, 0, 0]);
  B('cyl', [0.085, 0.46, 0.085], [-0.33, 1.19, 0.98], STEEL_D, [Math.PI / 2, 0, 0]);
  B('cyl', [0.11, 0.07, 0.11], [-0.33, 1.19, 1.2], STEEL, [Math.PI / 2, 0, 0]);
  B('box', [0.09, 0.26, 0.13], [-0.33, 0.99, 0.52], STEEL_D, [0.25, 0, 0]);
  B('box', [0.03, 0.07, 0.05], [-0.33, 1.31, 0.9], BRASS_D);
  G('box', [0.04, 0.04, 0.045], [-0.33, 1.3, 0.95], 0xffb24d);

  // ---------- left arm (+X) holding a jagged dagger ----------
  B('box', [0.18, 0.42, 0.2], [0.4, 1.34, 0], ROBE, [0, 0, -0.16]);
  B('sphLo', [0.23, 0.21, 0.23], [0.42, 1.47, 0], ROBE_L);
  B('cone', [0.13, 0.24, 0.13], [0.49, 1.18, -0.02], ROBE_D, [Math.PI, 0, 0]);
  B('box', [0.13, 0.4, 0.14], [0.4, 1.08, 0.2], SKIN, [-1.05, 0, -0.05]);
  B('box', [0.16, 0.2, 0.17], [0.4, 1.03, 0.26], LEATHER, [-1.05, 0, -0.05]);
  B('sphLo', [0.17, 0.16, 0.17], [0.38, 0.98, 0.39], SKIN);
  B('cyl', [0.07, 0.2, 0.07], [0.38, 0.99, 0.47], LEATHER, [Math.PI / 2, 0, 0]);
  B('box', [0.22, 0.05, 0.06], [0.38, 0.995, 0.57], BRASS_D);
  B('cone', [0.11, 0.52, 0.05], [0.38, 1.0, 0.86], STEEL, [Math.PI / 2, 0, 0]);
  B('box', [0.035, 0.2, 0.05], [0.335, 1.035, 0.84], STEEL_D, [0.25, 0, 0.25]);

  // ---------- hooded head: pointed cowl, dark interior, pale bone mask ----------
  B('sphHi', [0.4, 0.44, 0.4], [0, 1.62, 0.03], CLOTH);
  B('sphHi', [0.58, 0.52, 0.52], [0, 1.64, -0.08], ROBE);
  B('cone', [0.56, 0.36, 0.52], [0, 1.77, -0.1], ROBE, [-0.3, 0, 0]);
  B('box', [0.46, 0.1, 0.2], [0, 1.8, 0.14], ROBE_D, [0.32, 0, 0]);
  B('box', [0.1, 0.42, 0.32], [-0.25, 1.52, 0.02], ROBE, [0, 0.15, 0.08]);
  B('box', [0.1, 0.42, 0.32], [0.25, 1.52, 0.02], ROBE, [0, -0.15, -0.08]);
  B('box', [0.06, 0.34, 0.12], [-0.2, 1.62, 0.16], ROBE_D, [0, 0.3, 0.1]);
  B('box', [0.06, 0.34, 0.12], [0.2, 1.62, 0.16], ROBE_D, [0, -0.3, -0.1]);
  B('sphLo', [0.46, 0.44, 0.34], [0, 1.5, -0.2], ROBE_D);

  // pale bone half-mask / gas mask inside the hood
  B('sphHi', [0.31, 0.37, 0.2], [0, 1.59, 0.19], BONE);
  B('box', [0.25, 0.14, 0.12], [0, 1.44, 0.22], BONE_D);
  B('box', [0.31, 0.05, 0.06], [0, 1.71, 0.265], BONE_D, [0.15, 0, 0]);
  B('box', [0.06, 0.2, 0.1], [-0.165, 1.56, 0.19], BONE_D, [0, 0, 0.12]);
  B('box', [0.06, 0.2, 0.1], [0.165, 1.56, 0.19], BONE_D, [0, 0, -0.12]);
  // dark eye sockets + glowing orange lenses
  B('sphLo', [0.125, 0.125, 0.07], [-0.085, 1.64, 0.268], 0x141416);
  B('sphLo', [0.125, 0.125, 0.07], [0.085, 1.64, 0.268], 0x141416);
  G('sphLo', [0.075, 0.075, 0.05], [-0.085, 1.64, 0.292], 0xffb24d);
  G('sphLo', [0.075, 0.075, 0.05], [0.085, 1.64, 0.292], 0xffb24d);
  // breather box + brass filter canisters
  B('box', [0.16, 0.13, 0.14], [0, 1.43, 0.275], STEEL_D);
  B('cyl', [0.08, 0.1, 0.08], [-0.115, 1.43, 0.3], BRASS, [Math.PI / 2, 0, 0]);
  B('cyl', [0.08, 0.1, 0.08], [0.115, 1.43, 0.3], BRASS, [Math.PI / 2, 0, 0]);
  // mask rivets
  B('sphLo', [0.035, 0.035, 0.03], [-0.2, 1.67, 0.235], BRASS_D);
  B('sphLo', [0.035, 0.035, 0.03], [0.2, 1.67, 0.235], BRASS_D);

  return { body, glow };
}
