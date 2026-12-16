// models/necron-arms.js — Necron Overlord weapons: Hyperphase Sword + Gauss Flayer.
// Pure builders called by models/overlord.js with a shared ctx.
//   ctx = { THREE, P, SM, addMesh }
//   buildSword(ctx, armL, swordMat) -> swordPivot Group (grip at [-0.16,-0.5,0.58] on armL, blade along +Z, tip ~2.65)
//   buildFlayer(ctx, body)          -> rifle Group (at [-0.56,1.42,0.28] on body, muzzle at local z ~1.08, y ~+0.02)
// swordMat is the shared MeshBasicMaterial for the phase blade (engine recolours it in Overdrive).
// Every glow part of the sword uses swordMat; the flayer uses its own green additive material.

const HALF_PI = Math.PI / 2;
const ZERO = [0, 0, 0];

export function buildSword(ctx, parent, swordMat) {
  const { THREE, P, SM, addMesh } = ctx;
  const add = (g, geo, mat, pos, rot, scale) => addMesh(g, geo, mat, pos, rot || ZERO, scale || [1, 1, 1]);
  const dark = SM(0x10191a, 0.95, 0.25);
  const mid = SM(0x2a4540, 0.92, 0.28);
  const bronze = SM(0xc59b4a, 0.98, 0.2);

  // Wrist / grip pivot (engine sweeps armL and this group for the cleave animation).
  const swordPivot = new THREE.Group();
  swordPivot.position.set(-0.16, -0.5, 0.58);
  parent.add(swordPivot);

  // ---------------- grip + pommel ----------------
  add(swordPivot, P.cyl, dark, [0, 0, 0.02], [HALF_PI, 0, 0], [0.075, 0.44, 0.075]);          // wrapped grip core
  for (const z of [-0.13, -0.05, 0.03, 0.11, 0.19]) {
    add(swordPivot, P.torus, bronze, [0, 0, z], ZERO, [0.1, 0.1, 0.055]);                        // gold grip bands
  }
  add(swordPivot, P.cyl, bronze, [0, 0, -0.225], [HALF_PI, 0, 0], [0.112, 0.05, 0.112]);        // pommel cap
  add(swordPivot, P.torus, bronze, [0, 0, -0.33], ZERO, [0.17, 0.17, 0.07]);                    // gold pommel ring
  add(swordPivot, P.octa, swordMat, [0, 0, -0.33], ZERO, [0.08, 0.08, 0.075]);                  // glowing pommel gem
  add(swordPivot, P.cone, bronze, [0, 0, -0.42], [-HALF_PI, 0, 0], [0.06, 0.18, 0.06]);         // rear counterweight spike

  // ---------------- crossguard ----------------
  add(swordPivot, P.box, dark, [0, 0, 0.285], ZERO, [0.24, 0.16, 0.09]);                        // guard block
  add(swordPivot, P.box, bronze, [0, 0, 0.325], ZERO, [0.64, 0.075, 0.115]);                    // main gold bar
  add(swordPivot, P.box, mid, [0, 0.058, 0.34], ZERO, [0.5, 0.04, 0.08]);                       // upper dark plate
  add(swordPivot, P.box, mid, [0, -0.058, 0.34], ZERO, [0.5, 0.04, 0.08]);                      // lower dark plate
  // sweeping side prongs (outward, forward and slightly down) — the iconic winged guard
  add(swordPivot, P.cone, bronze, [0.33, 0, 0.42], [0, -0.55, -HALF_PI], [0.1, 0.36, 0.13]);
  add(swordPivot, P.cone, bronze, [-0.33, 0, 0.42], [0, 0.55, HALF_PI], [0.1, 0.36, 0.13]);
  // upper talons (outward + up + slightly forward)
  add(swordPivot, P.cone, bronze, [0.25, 0.1, 0.32], [0, -0.25, -1.05], [0.06, 0.3, 0.075]);
  add(swordPivot, P.cone, bronze, [-0.25, 0.1, 0.32], [0, 0.25, 1.05], [0.06, 0.3, 0.075]);
  // gems and light line across the front of the guard
  add(swordPivot, P.octa, swordMat, [0, 0, 0.4], ZERO, [0.13, 0.13, 0.18]);
  add(swordPivot, P.octa, swordMat, [0.215, 0, 0.37], ZERO, [0.07, 0.07, 0.09]);
  add(swordPivot, P.octa, swordMat, [-0.215, 0, 0.37], ZERO, [0.07, 0.07, 0.09]);
  add(swordPivot, P.box, swordMat, [0, 0, 0.39], ZERO, [0.58, 0.03, 0.035]);
  // blade collar where the steel meets the energy field
  add(swordPivot, P.box, bronze, [0, 0, 0.46], ZERO, [0.255, 0.095, 0.13]);
  add(swordPivot, P.box, dark, [0, 0, 0.512], ZERO, [0.2, 0.07, 0.05]);

  // ---------------- blade (z 0.52 .. 2.16, tip to 2.64) ----------------
  const ZB = 1.33;
  add(swordPivot, P.box, mid, [0, 0, ZB], ZERO, [0.16, 0.055, 1.62]);                           // main spine
  add(swordPivot, P.box, dark, [0, 0, ZB], ZERO, [0.09, 0.066, 1.56]);                          // dark fuller (both faces)
  add(swordPivot, P.box, swordMat, [0, 0, ZB], ZERO, [0.046, 0.078, 1.48]);                     // glowing energy channel (both faces)
  add(swordPivot, P.box, bronze, [0.062, 0, ZB], ZERO, [0.018, 0.068, 1.5]);                    // gold inlay line
  add(swordPivot, P.box, bronze, [-0.062, 0, ZB], ZERO, [0.018, 0.068, 1.5]);                   // gold inlay line
  add(swordPivot, P.box, swordMat, [0.097, 0, ZB], ZERO, [0.045, 0.034, 1.62]);                 // right cutting edge glow
  add(swordPivot, P.box, swordMat, [-0.097, 0, ZB], ZERO, [0.045, 0.034, 1.62]);                // left cutting edge glow
  add(swordPivot, P.box, swordMat, [0.124, 0, ZB], ZERO, [0.014, 0.02, 1.58]);                  // right hot edge line
  add(swordPivot, P.box, swordMat, [-0.124, 0, ZB], ZERO, [0.014, 0.02, 1.58]);                 // left hot edge line
  // rune bands near the base of the blade
  for (const z of [0.74, 0.9, 1.06]) {
    add(swordPivot, P.box, bronze, [0, 0, z], ZERO, [0.268, 0.074, 0.04]);
    add(swordPivot, P.octa, swordMat, [0, 0, z], ZERO, [0.05, 0.09, 0.06]);
  }
  // gold ferrule + gem, then the phase tip
  add(swordPivot, P.box, bronze, [0, 0, 2.11], ZERO, [0.21, 0.09, 0.1]);
  add(swordPivot, P.octa, swordMat, [0, 0, 2.11], ZERO, [0.1, 0.12, 0.1]);
  add(swordPivot, P.cone, swordMat, [0, 0, 2.4], [HALF_PI, 0, 0], [0.25, 0.48, 0.055]);         // bright tapered tip (z 2.16..2.64)
  add(swordPivot, P.cone, dark, [0, 0, 2.33], [HALF_PI, 0, 0], [0.11, 0.34, 0.064]);            // dark centre ridge through the tip
  return swordPivot;
}

export function buildFlayer(ctx, parent) {
  const { THREE, P, SM, addMesh } = ctx;
  const add = (g, geo, mat, pos, rot, scale) => addMesh(g, geo, mat, pos, rot || ZERO, scale || [1, 1, 1]);
  const dark = SM(0x10191a, 0.95, 0.25);
  const mid = SM(0x2a4540, 0.92, 0.28);
  const bronze = SM(0xc59b4a, 0.98, 0.2);
  const glow = new THREE.MeshBasicMaterial({ color: 0x8dffc0, toneMapped: false });

  const rifle = new THREE.Group();
  rifle.position.set(-0.56, 1.42, 0.28);
  parent.add(rifle);

  // ---------------- receiver ----------------
  add(rifle, P.box, dark, [0, 0, 0.22], ZERO, [0.16, 0.2, 0.72]);                               // main receiver block
  add(rifle, P.box, mid, [0, 0.13, 0.22], ZERO, [0.1, 0.055, 0.7]);                             // upper rail
  add(rifle, P.box, bronze, [0, 0.162, 0.24], ZERO, [0.05, 0.028, 0.6]);                        // gold rail strip
  add(rifle, P.box, mid, [0.092, 0, 0.26], ZERO, [0.032, 0.15, 0.5]);                           // side panel (+X)
  add(rifle, P.box, mid, [-0.092, 0, 0.26], ZERO, [0.032, 0.15, 0.5]);                          // side panel (-X)
  add(rifle, P.box, bronze, [0, -0.115, 0.42], ZERO, [0.17, 0.05, 0.4]);                        // gold belly plate
  for (const z of [0.05, 0.14, 0.23]) add(rifle, P.box, glow, [0, 0.17, z], ZERO, [0.072, 0.026, 0.05]); // glowing top vents

  // ---------------- side energy cell (outer = -X) ----------------
  add(rifle, P.cyl, dark, [-0.14, 0, 0.36], [HALF_PI, 0, 0], [0.105, 0.34, 0.105]);
  add(rifle, P.box, glow, [-0.19, 0, 0.36], ZERO, [0.036, 0.062, 0.22]);                        // cell glow window
  add(rifle, P.box, bronze, [-0.14, 0, 0.22], ZERO, [0.118, 0.118, 0.035]);                     // front clamp
  add(rifle, P.box, bronze, [-0.14, 0, 0.5], ZERO, [0.118, 0.118, 0.035]);                      // rear clamp

  // ---------------- breech + barrel ----------------
  add(rifle, P.box, dark, [0, 0.02, 0.6], ZERO, [0.15, 0.15, 0.09]);                            // breech collar
  add(rifle, P.box, bronze, [0, 0.02, 0.6], ZERO, [0.17, 0.06, 0.06]);                          // gold collar band
  add(rifle, P.cyl, mid, [0, 0.02, 0.8], [HALF_PI, 0, 0], [0.095, 0.52, 0.095]);                // barrel (z 0.54..1.06)
  add(rifle, P.box, bronze, [0.066, 0.088, 0.79], ZERO, [0.036, 0.045, 0.56]);                  // twin top rail (+X)
  add(rifle, P.box, bronze, [-0.066, 0.088, 0.79], ZERO, [0.036, 0.045, 0.56]);                 // twin top rail (-X)
  add(rifle, P.box, dark, [0, -0.082, 0.78], ZERO, [0.042, 0.036, 0.54]);                       // lower guide rod
  add(rifle, P.box, bronze, [0, -0.082, 1.03], ZERO, [0.05, 0.046, 0.06]);                      // rod tip
  for (const z of [0.84, 0.92, 1.0]) add(rifle, P.torus, glow, [0, 0.02, z], ZERO, [0.19, 0.19, 0.11]); // gauss coils
  add(rifle, P.sph, glow, [0, 0.02, 1.055], ZERO, [0.125, 0.125, 0.11]);                        // muzzle orb
  add(rifle, P.cone, glow, [0, 0.02, 1.09], [HALF_PI, 0, 0], [0.07, 0.09, 0.07]);               // muzzle glow spike
  // under-barrel bayonet + mount
  add(rifle, P.box, bronze, [0, -0.1, 0.62], ZERO, [0.05, 0.06, 0.12]);
  add(rifle, P.cone, bronze, [0, -0.125, 0.8], [HALF_PI, 0, 0], [0.055, 0.44, 0.055]);          // tip at z ~1.02

  // ---------------- skeleton stock ----------------
  add(rifle, P.box, mid, [0, 0.075, -0.27], ZERO, [0.06, 0.055, 0.34]);                         // top strut
  add(rifle, P.box, mid, [0, -0.06, -0.27], [-0.1, 0, 0], [0.055, 0.05, 0.32]);                 // lower strut
  add(rifle, P.box, dark, [0, 0.005, -0.46], [-0.08, 0, 0], [0.115, 0.3, 0.065]);               // butt plate
  add(rifle, P.box, bronze, [0, 0.115, -0.455], [-0.08, 0, 0], [0.125, 0.065, 0.075]);          // gold butt cap
  add(rifle, P.box, glow, [0, 0.005, -0.27], ZERO, [0.03, 0.03, 0.2]);                          // stock glow strip

  // ---------------- grip + guard + sights ----------------
  add(rifle, P.box, dark, [0, -0.17, 0.03], [0.32, 0, 0], [0.075, 0.22, 0.095]);                // angled grip
  add(rifle, P.box, bronze, [0, -0.245, 0.12], [0.1, 0, 0], [0.04, 0.022, 0.2]);                // trigger guard bar
  add(rifle, P.box, dark, [0, 0.19, 0.24], ZERO, [0.06, 0.06, 0.18]);                           // rear sight housing
  add(rifle, P.box, glow, [0, 0.213, 0.31], ZERO, [0.04, 0.022, 0.03]);                         // rear sight dot
  add(rifle, P.box, bronze, [0, 0.105, 0.98], ZERO, [0.16, 0.03, 0.05]);                        // front sight base bridge
  add(rifle, P.box, bronze, [0, 0.16, 0.98], ZERO, [0.024, 0.1, 0.024]);                        // front sight post
  add(rifle, P.box, glow, [0, 0.216, 0.98], ZERO, [0.03, 0.024, 0.03]);                         // front sight glow tip
  return rifle;
}
