// world3d.js — Three.js world, models, instancing and visual effects.
import * as THREE from './vendor/three.module.min.js';
import { createFloorTextures, createArmorMaps } from './map/textures.js';
import { ATMOSPHERE, createEnvironmentTexture, createSky, createLightRig } from './map/atmosphere.js';
import { build as buildMapCore } from './map/core.js';
import { build as buildMapGate } from './map/gate.js';
import { build as buildMapGuardians } from './map/guardians.js';
import { build as buildMapWalls } from './map/walls.js';
import { build as buildMapPylons } from './map/pylons.js';
import { build as buildMapCover } from './map/cover.js';
import { buildOverlordModel } from './models/overlord.js';
import { buildBossModel } from './models/boss.js';
import { buildEnemy as buildCultistModel } from './models/cultist.js';
import { buildEnemy as buildHoundModel } from './models/hound.js';
import { buildEnemy as buildGunnerModel } from './models/gunner.js';
import { buildEnemy as buildBruteModel } from './models/brute.js';
import { buildEnemy as buildSorcererModel } from './models/sorcerer.js';
export { THREE };

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const mod = (n, m) => ((n % m) + m) % m;
export const angleLerp = (a, b, t) => {
  let d = mod(b - a + Math.PI, Math.PI * 2) - Math.PI;
  return a + d * t;
};

export const ARENA = { half: 39, bound: 31.5, maxEnemies: 420, obstacles: [] };
const TAU = Math.PI * 2;
const V = new THREE.Vector3();
const EUL = new THREE.Euler();
const Q = new THREE.Quaternion();
const M4 = new THREE.Matrix4();
const COL = new THREE.Color();

// Shared unit primitives (real dimensions via scale).
const P = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sph: new THREE.SphereGeometry(0.5, 14, 10),
  sphLo: new THREE.SphereGeometry(0.5, 8, 6),
  sphHi: new THREE.SphereGeometry(0.5, 20, 14),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  cylLo: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cylHi: new THREE.CylinderGeometry(0.5, 0.5, 1, 24),
  cone: new THREE.ConeGeometry(0.5, 1, 14),
  coneLo: new THREE.ConeGeometry(0.5, 1, 7),
  coneHi: new THREE.ConeGeometry(0.5, 1, 22),
  ico: new THREE.IcosahedronGeometry(0.5, 1),
  icoHi: new THREE.IcosahedronGeometry(0.5, 2),
  octa: new THREE.OctahedronGeometry(0.5, 0),
  torus: new THREE.TorusGeometry(0.5, 0.12, 8, 20),
  torusThin: new THREE.TorusGeometry(0.5, 0.06, 6, 16),
  capsule: new THREE.CapsuleGeometry(0.25, 0.5, 4, 10),
};

// ============================================================
// Geometry merging (bakes vertex colors into one draw call)
// ============================================================
function mergeParts(parts) {
  let total = 0;
  const baked = [];
  for (const part of parts) {
    const src = part.geo;
    const g = src.index ? src.toNonIndexed() : src.clone();
    EUL.set(...(part.r || [0, 0, 0]));
    Q.setFromEuler(EUL);
    const pos = part.p || [0, 0, 0];
    const scl = part.s || [1, 1, 1];
    M4.compose(new THREE.Vector3(pos[0], pos[1], pos[2]), Q, new THREE.Vector3(scl[0], scl[1], scl[2]));
    g.applyMatrix4(M4);
    baked.push({ g, c: part.c });
    total += g.attributes.position.count;
  }
  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  let off = 0;
  for (const { g, c } of baked) {
    const pa = g.attributes.position, na = g.attributes.normal, n = pa.count;
    positions.set(pa.array, off * 3);
    normals.set(na.array, off * 3);
    COL.set(c);
    for (let i = 0; i < n; i++) {
      colors[(off + i) * 3] = COL.r; colors[(off + i) * 3 + 1] = COL.g; colors[(off + i) * 3 + 2] = COL.b;
    }
    off += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  out.computeBoundingSphere();
  return out;
}

// ============================================================
// Procedural textures
// ============================================================
function makeGlowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.22, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeTelegraphTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.4)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.setLineDash([14, 10]);
  g.beginPath(); g.moveTo(32, 250); g.lineTo(32, 20); g.stroke();
  g.setLineDash([]); g.lineWidth = 5;
  for (const y of [200, 150, 100]) { g.beginPath(); g.moveTo(10, y + 14); g.lineTo(32, y); g.lineTo(54, y + 14); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, 248, 64, 8); g.fillRect(0, 0, 64, 6); g.fillRect(0, 0, 6, 256); g.fillRect(58, 0, 6, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeFloorTexture(renderer) {
  const N = 1024;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  const r = mulberry32(0xC0FFEE);
  // base stone
  g.fillStyle = '#071313'; g.fillRect(0, 0, N, N);
  // slabs
  const tile = 64;
  for (let y = 0; y < N; y += tile) for (let x = 0; x < N; x += tile) {
    const v = r();
    const base = 10 + Math.floor(v * 12);
    g.fillStyle = `rgb(${base - 2},${base + 9},${base + 7})`;
    g.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    // subtle top light edge
    g.fillStyle = `rgba(140,220,190,${0.03 + v * 0.05})`;
    g.fillRect(x + 1, y + 1, tile - 2, 2);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(x + 1, y + tile - 4, tile - 2, 3);
    // speckle noise
    for (let k = 0; k < 14; k++) {
      const px = x + 2 + r() * (tile - 4), py = y + 2 + r() * (tile - 4);
      g.fillStyle = r() < 0.5 ? 'rgba(160,230,200,0.05)' : 'rgba(0,0,0,0.16)';
      g.fillRect(px, py, 1 + r() * 3, 1 + r() * 2);
    }
    // cracks
    if (r() < 0.28) {
      let px = x + 8 + r() * (tile - 16), py = y + 6;
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(px, py);
      for (let k = 0; k < 5; k++) { px += (r() - 0.5) * 20; py += 6 + r() * 9; g.lineTo(px, py); }
      g.stroke();
    }
  }
  // large stone variation
  for (let i = 0; i < 26; i++) {
    const x = r() * N, y = r() * N, rad = 30 + r() * 90;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() < 0.5 ? 'rgba(0,0,0,0.2)' : 'rgba(60,140,115,0.08)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
  // grind lines
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
  for (let x = 0; x <= N; x += tile) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, N); g.stroke(); }
  for (let y = 0; y <= N; y += tile) { g.beginPath(); g.moveTo(0, y); g.lineTo(N, y); g.stroke(); }

  // central tomb sigil
  g.save(); g.translate(N / 2, N / 2);
  const glow = g.createRadialGradient(0, 0, 10, 0, 0, 330);
  glow.addColorStop(0, 'rgba(95,255,175,0.26)'); glow.addColorStop(0.4, 'rgba(60,220,150,0.09)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(0, 0, 330, 0, TAU); g.fill();
  g.shadowColor = 'rgba(100,255,180,0.8)'; g.shadowBlur = 12;
  const ring = (rad, w, a) => { g.strokeStyle = `rgba(120,255,190,${a})`; g.lineWidth = w; g.beginPath(); g.arc(0, 0, rad, 0, TAU); g.stroke(); };
  ring(310, 5, 0.55); ring(286, 2, 0.4); ring(232, 3, 0.4); ring(150, 2, 0.35); ring(96, 5, 0.55); ring(62, 2, 0.45);
  for (let i = 0; i < 8; i++) {
    g.strokeStyle = 'rgba(130,255,190,0.5)'; g.lineWidth = 5;
    g.beginPath(); g.arc(0, 0, 259, i * TAU / 8 + 0.15, i * TAU / 8 + 0.6); g.stroke();
  }
  const poly = (n, rad, rot, w, a) => {
    g.strokeStyle = `rgba(125,255,190,${a})`; g.lineWidth = w; g.beginPath();
    for (let i = 0; i <= n; i++) { const ang = rot + i * TAU / n; const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad; if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); }
    g.stroke();
  };
  poly(3, 286, -Math.PI / 2, 4, 0.5); poly(3, 286, Math.PI / 2, 4, 0.5);
  poly(6, 232, Math.PI / 6, 3, 0.4); poly(4, 150, Math.PI / 4, 3, 0.45); poly(8, 96, 0, 3, 0.55);
  g.beginPath(); g.moveTo(-96, 0); g.lineTo(96, 0); g.moveTo(0, -96); g.lineTo(0, 96); g.stroke();
  for (let i = 0; i < 32; i++) {
    g.save(); g.rotate(i * TAU / 32);
    g.strokeStyle = 'rgba(140,255,200,0.55)'; g.lineWidth = i % 4 === 0 ? 4 : 2;
    g.beginPath(); g.moveTo(290, 0); g.lineTo(i % 4 === 0 ? 340 : 320, 0); g.stroke();
    if (i % 2 === 0) {
      g.translate(0, -184); g.rotate(Math.PI / 2);
      g.beginPath(); g.moveTo(-10, -6); g.lineTo(0, 5); g.lineTo(10, -6); g.moveTo(-5, 9); g.lineTo(5, 9); g.stroke();
    }
    g.restore();
  }
  g.restore();

  // outer border inlay
  g.strokeStyle = 'rgba(110,255,180,0.5)'; g.lineWidth = 6; g.strokeRect(16, 16, N - 32, N - 32);
  g.strokeStyle = 'rgba(110,255,180,0.2)'; g.lineWidth = 2; g.strokeRect(28, 28, N - 56, N - 56);
  g.fillStyle = 'rgba(120,255,185,0.65)';
  for (let i = 0; i < 24; i++) { const p = 40 + i * ((N - 80) / 23); g.fillRect(p - 3, 14, 6, 12); g.fillRect(p - 3, N - 26, 6, 12); g.fillRect(14, p - 3, 12, 6); g.fillRect(N - 26, p - 3, 12, 6); }

  // grime / moss in corners
  for (const [x, y] of [[0, 0], [N, 0], [0, N], [N, N]]) {
    const gr = g.createRadialGradient(x, y, 10, x, y, 320);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, N, N);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ============================================================
// Engine object (methods are added below as the file continues)
// ============================================================
export const engine = {};
// ============================================================// ENVIRONMENT + LIGHTS
// ============================================================
function makeArmorDetailTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, l = 3 + Math.random() * 24, a = Math.random() * Math.PI;
    g.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(20,20,20,0.10)';
    g.lineWidth = 0.6 + Math.random() * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.16)';
    g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, Math.random() * 2.2, 0, 6.3); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  return t;
}
const ARMOR_MAPS = createArmorMaps(THREE);

// Image-based lighting: gives the metal real reflections instead of flat colour.
function setupLegacyEnvironmentMap(E) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#020506'); gr.addColorStop(0.36, '#071513'); gr.addColorStop(0.47, '#0e2a24');
  gr.addColorStop(0.5, '#3f8f78'); gr.addColorStop(0.53, '#123128'); gr.addColorStop(0.7, '#071210'); gr.addColorStop(1, '#020404');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  let rg = g.createRadialGradient(100, 62, 0, 100, 62, 110);
  rg.addColorStop(0, 'rgba(225,255,238,0.95)'); rg.addColorStop(0.35, 'rgba(120,255,200,0.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 512, 256);
  rg = g.createRadialGradient(400, 90, 0, 400, 90, 95);
  rg.addColorStop(0, 'rgba(255,170,95,0.55)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 512, 256);
  g.fillStyle = 'rgba(150,255,215,0.25)'; g.fillRect(160, 34, 150, 6); g.fillRect(300, 24, 60, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(E.renderer);
  const rt = pmrem.fromEquirectangular(tex);
  E.scene.environment = rt.texture; E.scene.environmentIntensity = 1.2;
  tex.dispose(); pmrem.dispose();
}

function makeFloorBumpTexture() {
  const N = 512;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  const r = mulberry32(0xBADA55);
  g.fillStyle = '#808080'; g.fillRect(0, 0, N, N);
  const tile = 32;
  for (let y = 0; y < N; y += tile) for (let x = 0; x < N; x += tile) {
    const v = Math.floor(108 + r() * 38);
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    for (let k = 0; k < 5; k++) { const px = x + 2 + r() * (tile - 4), py = y + 2 + r() * (tile - 4); g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.26)'; g.fillRect(px, py, 1 + r() * 3, 1 + r() * 2); }
    if (r() < 0.3) { let px = x + 4 + r() * (tile - 8), py = y + 3; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 10; py += 3 + r() * 5; g.lineTo(px, py); } g.stroke(); }
  }
  g.strokeStyle = 'rgba(0,0,0,0.9)'; g.lineWidth = 2;
  for (let x = 0; x <= N; x += tile) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, N); g.stroke(); }
  for (let y = 0; y <= N; y += tile) { g.beginPath(); g.moveTo(0, y); g.lineTo(N, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

function buildLegacyEnvironment(E) {
  const scene = E.scene;
  const H = ARENA.half;
  const obstacles = [];

  // ---- floor: damp tomb stone with real bump depth ----
  const floorBump = makeFloorBumpTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    map: makeFloorTexture(E.renderer), bumpMap: floorBump, bumpScale: 0.09, roughnessMap: floorBump,
    roughness: 0.5, metalness: 0.34, color: 0xa9cbc0, envMapIntensity: 0.9,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(78, 78), floorMat);
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), new THREE.MeshStandardMaterial({ color: 0x030808, roughness: 0.95, metalness: 0.05 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.22; scene.add(outer);

  const parts = [], gparts = [], bparts = [];
  const B = (s, p, c, r) => parts.push({ geo: P.box, s, p, c, r });
  const BX = (geo, s, p, c, r) => parts.push({ geo, s, p, c, r });
  const G = (s, p, c = 0x74ffb0, geo) => gparts.push({ geo: geo || P.box, s, p, c });
  const BEAM = (s, p, c) => bparts.push({ geo: P.cyl, s, p, c });
  const GOLD = 0xc79b4c, STONE_D = 0x0c1716, STONE = 0x162623, STONE_L = 0x223834, STONE_T = 0x2e4a42, GLOW = 0x74ffb0, GLOW_HOT = 0xa9ffd0;

  // ---- perimeter: raised terrace, outer wall, crenellations ----
  for (const side of [-1, 1]) {
    B([H * 2, 0.5, 3.4], [0, 0.25, side * 33.6], STONE_D);
    B([3.4, 0.5, H * 2], [side * 33.6, 0.25, 0], STONE_D);
    B([H * 2, 0.1, 3.5], [0, 0.54, side * 33.6], STONE);
    B([3.5, 0.1, H * 2], [side * 33.6, 0.54, 0], STONE);
    B([H * 2 + 4, 4.0, 2.4], [0, 2.4, side * (H - 0.6)], 0x14231f);
    B([H * 2 + 4, 4.0, 2.4], [side * (H - 0.6), 2.4, 0], 0x14231f);
    B([H * 2 + 4.4, 0.34, 2.9], [0, 4.55, side * (H - 0.6)], STONE_L);
    B([2.9, 0.34, H * 2 + 4.4], [side * (H - 0.6), 4.55, 0], STONE_L);
    for (let i = -9; i <= 9; i++) {
      if (i !== 0) {
        B([2.4, 0.95, 2.7], [i * 4.2, 5.1, side * (H - 0.6)], STONE);
        G([0.5, 0.26, 0.08], [i * 4.2, 5.1, side * (H - 1.98)], GLOW);
      }
      B([2.7, 0.95, 2.4], [side * (H - 0.6), 5.1, i * 4.2], STONE);
      G([0.08, 0.26, 0.5], [side * (H - 1.98), 5.1, i * 4.2], GLOW);
    }
  }

  // ---- north gate: colossal arch with an energy field ----
  for (const s of [-1, 1]) {
    B([3.0, 9.4, 3.0], [s * 6.6, 4.7, -H + 1.3], STONE);
    B([3.5, 0.5, 3.5], [s * 6.6, 0.25, -H + 1.3], STONE_D);
    B([3.5, 0.4, 3.5], [s * 6.6, 8.2, -H + 1.3], GOLD);
    B([3.4, 0.4, 3.4], [s * 6.6, 9.6, -H + 1.3], STONE_L);
    G([0.4, 6.2, 0.1], [s * 6.6, 4.5, -H + 2.84], GLOW);
    BX(P.cone, [1.0, 2.2, 1.0], [s * 6.6, 11.0, -H + 1.3], GOLD);
  }
  B([16.4, 1.7, 3.2], [0, 10.3, -H + 1.3], STONE_L);
  B([17.0, 0.34, 3.5], [0, 11.25, -H + 1.3], GOLD);
  BX(P.cone, [1.4, 1.8, 1.4], [0, 12.5, -H + 1.3], GOLD);
  bparts.push({ geo: P.box, s: [8.4, 7.0, 0.06], p: [0, 4.3, -H + 1.65], c: 0x2bd48b });
  G([7.6, 0.16, 0.08], [0, 8.05, -H + 2.86], GLOW_HOT);
  G([0.2, 6.4, 0.08], [-4.45, 4.4, -H + 2.86], GLOW);
  G([0.2, 6.4, 0.08], [4.45, 4.4, -H + 2.86], GLOW);

  // ---- colossal tomb guardians flanking the gate ----
  for (const s of [-1, 1]) {
    const gx = s * 19.5, gz = -H + 2.9;
    B([6.0, 1.0, 5.0], [gx, 0.5, gz], STONE_D);
    B([5.0, 0.5, 4.2], [gx, 1.25, gz], STONE);
    for (const l of [-1, 1]) B([1.9, 3.4, 2.0], [gx + l * 1.2, 3.2, gz], STONE);
    B([4.4, 1.3, 2.3], [gx, 4.6, gz], STONE_L);
    for (let i = 0; i < 3; i++) G([3.6, 0.14, 0.08], [gx, 4.2 + i * 0.34, gz + 1.18], GLOW);
    B([5.0, 3.6, 2.6], [gx, 7.0, gz], STONE);
    B([4.2, 0.5, 2.8], [gx, 8.8, gz], GOLD);
    B([3.2, 1.2, 0.4], [gx, 7.4, gz + 1.35], STONE_L);
    G([1.0, 1.0, 0.1], [gx, 7.3, gz + 1.58], GLOW_HOT);
    for (const l of [-1, 1]) {
      B([1.7, 1.5, 2.1], [gx + l * 3.2, 8.6, gz], STONE_L);
      B([1.4, 3.6, 1.6], [gx + l * 3.1, 6.1, gz + 0.2], STONE);
      B([1.7, 0.5, 1.9], [gx + l * 3.1, 4.2, gz + 0.2], GOLD);
      BX(P.cone, [0.7, 2.2, 0.7], [gx + l * 3.7, 10.0, gz], GOLD, [0, 0, -l * 0.5]);
    }
    B([2.5, 2.6, 2.4], [gx, 10.5, gz + 0.2], STONE_L);
    B([1.8, 1.0, 0.5], [gx, 9.8, gz + 1.45], STONE_D);
    G([0.6, 0.16, 0.08], [gx - 0.55, 10.75, gz + 1.42], GLOW_HOT);
    G([0.6, 0.16, 0.08], [gx + 0.55, 10.75, gz + 1.42], GLOW_HOT);
    B([3.4, 0.35, 2.6], [gx, 11.95, gz + 0.2], GOLD);
    BX(P.cone, [1.0, 2.4, 1.0], [gx, 13.3, gz + 0.2], GOLD);
    BX(P.cone, [0.8, 2.0, 0.8], [gx - 1.2, 12.8, gz + 0.1], GOLD, [0, 0, 0.42]);
    BX(P.cone, [0.8, 2.0, 0.8], [gx + 1.2, 12.8, gz + 0.1], GOLD, [0, 0, -0.42]);
  }

  // ---- obelisks along the court ----
  const obelisks = [];
  for (const s of [-1, 1]) obelisks.push([s * (H - 2.4), -24], [s * (H - 2.4), 24], [-24, s * (H - 2.4)], [24, s * (H - 2.4)]);
  for (const [x, z] of obelisks) {
    B([1.8, 0.7, 1.8], [x, 0.85, z], STONE_D);
    B([1.25, 5.6, 1.25], [x, 3.8, z], STONE);
    B([1.5, 0.25, 1.5], [x, 6.7, z], GOLD);
    BX(P.cone, [1.2, 1.9, 1.2], [x, 7.8, z], STONE_T, [0, Math.PI / 4, 0]);
    G([0.24, 3.4, 0.08], [x, 3.6, z + 0.66], GLOW);
    G([0.24, 3.4, 0.08], [x, 3.6, z - 0.66], GLOW);
    G([0.08, 3.4, 0.24], [x + 0.66, 3.6, z], GLOW);
    G([0.08, 3.4, 0.24], [x - 0.66, 3.6, z], GLOW);
    G([0.42, 0.42, 0.42], [x, 8.9, z], GLOW_HOT, P.octa);
  }

  // ---- centre monolith (the heart of the tomb) ----
  B([9.0, 0.26, 9.0], [0, 0.13, 0], STONE_D);
  B([7.8, 0.26, 7.8], [0, 0.39, 0], STONE);
  B([6.6, 0.28, 6.6], [0, 0.66, 0], STONE_L);
  B([4.0, 5.4, 4.0], [0, 3.5, 0], 0x0b1414);
  B([4.5, 0.6, 4.5], [0, 1.08, 0], STONE_L);
  B([4.5, 0.6, 4.5], [0, 6.2, 0], STONE_L);
  B([4.1, 0.3, 4.1], [0, 6.65, 0], GOLD);
  BX(P.cone, [3.3, 1.9, 3.3], [0, 7.75, 0], STONE, [0, Math.PI / 4, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B([0.5, 5.8, 0.5], [sx * 1.9, 3.5, sz * 1.9], STONE_L);
  for (let i = 0; i < 6; i++) {
    G([0.5, 0.14, 0.07], [0, 1.9 + i * 0.72, 2.02], GLOW);
    G([0.5, 0.14, 0.07], [0, 1.9 + i * 0.72, -2.02], GLOW);
    G([0.07, 0.14, 0.5], [2.02, 1.9 + i * 0.72, 0], GLOW);
    G([0.07, 0.14, 0.5], [-2.02, 1.9 + i * 0.72, 0], GLOW);
  }
  G([1.15, 1.5, 0.09], [0, 4.15, 2.02], GLOW_HOT);
  G([1.15, 1.5, 0.09], [0, 4.15, -2.02], GLOW_HOT);
  gparts.push({ geo: P.octa, s: [1.7, 2.6, 1.7], p: [0, 9.0, 0], c: GLOW_HOT });
  gparts.push({ geo: P.octa, s: [0.95, 1.5, 0.95], p: [0, 9.0, 0], c: GLOW });
  BEAM([1.15, 34, 1.15], [0, 25, 0], 0x3fdd94);
  obstacles.push({ x: 0, z: 0, hx: 4.55, hz: 4.55, h: 6.2 });

  // ---- four great pylons (cover that blocks shots) ----
  function addPylon(px, pz) {
    B([3.4, 0.4, 3.4], [px, 0.2, pz], STONE_D);
    B([2.9, 0.6, 2.9], [px, 0.7, pz], STONE);
    BX(P.cyl, [1.9, 5.4, 1.9], [px, 3.6, pz], STONE);
    for (let i = 0; i < 4; i++) B([2.2, 0.16, 2.2], [px, 1.6 + i * 1.2, pz], STONE_L);
    BX(P.cone, [2.4, 0.7, 2.4], [px, 6.65, pz], STONE_L, [Math.PI, 0, 0]);
    B([2.5, 0.26, 2.5], [px, 6.9, pz], GOLD);
    for (const [dx, dz, sx, sz] of [[0.98, 0, 0.07, 0.22], [-0.98, 0, 0.07, 0.22], [0, 0.98, 0.22, 0.07], [0, -0.98, 0.22, 0.07]]) G([sx, 3.9, sz], [px + dx, 3.6, pz + dz], GLOW);
    gparts.push({ geo: P.octa, s: [1.0, 1.9, 1.0], p: [px, 8.2, pz], c: GLOW_HOT });
    BEAM([0.5, 30, 0.5], [px, 22.5, pz], 0x3fdd94);
    obstacles.push({ circle: true, x: px, z: pz, r: 1.3, h: 7 });
  }
  for (const px of [-11.5, 11.5]) for (const pz of [-11.5, 11.5]) addPylon(px, pz);

  // ---- broken tomb walls (hard cover, blocks shots) ----
  function addTombWall(wx, wz, hx, hz) {
    const alongX = hx > hz;
    B([hx * 2, 0.3, hz * 2], [wx, 0.15, wz], STONE_D);
    B([hx * 2 - 0.16, 1.75, hz * 2 - 0.16], [wx, 1.1, wz], STONE);
    B([hx * 2 - 0.04, 0.24, hz * 2 - 0.04], [wx, 2.1, wz], GOLD);
    const ex = alongX ? hx - 0.32 : 0, ez = alongX ? 0 : hz - 0.32;
    for (const s of [-1, 1]) {
      B([0.66, 2.7, 0.66], [wx + s * ex, 1.35, wz + s * ez], STONE_L);
      B([0.8, 0.2, 0.8], [wx + s * ex, 2.8, wz + s * ez], GOLD);
    }
    for (const s of [-1, 1]) {
      if (alongX) G([hx * 1.15, 0.12, 0.07], [wx, 1.3, wz + s * (hz - 0.06)], GLOW);
      else G([0.07, 0.12, hz * 1.15], [wx + s * (hx - 0.06), 1.3, wz], GLOW);
    }
    obstacles.push({ x: wx, z: wz, hx: hx + 0.1, hz: hz + 0.1, h: 2.3 });
  }
  addTombWall(-17.5, 0, 0.95, 3.6);
  addTombWall(17.5, 0, 0.95, 3.6);
  addTombWall(0, -18.5, 3.8, 0.95);
  addTombWall(-21, -21.5, 3.0, 0.95);
  addTombWall(21, 21.5, 3.0, 0.95);

  // ---- low sarcophagi (block movement, shots fly over) ----
  function addSarcophagus(sx, sz) {
    B([3.9, 0.26, 2.1], [sx, 0.13, sz], STONE_D);
    B([3.4, 0.5, 1.6], [sx, 0.52, sz], STONE);
    B([3.0, 0.2, 1.3], [sx, 0.86, sz], STONE_L);
    B([2.4, 0.14, 0.72], [sx, 1.02, sz], GOLD);
    G([1.9, 0.06, 0.1], [sx, 1.04, sz], GLOW_HOT);
    obstacles.push({ x: sx, z: sz, hx: 1.95, hz: 1.05, h: 1.12 });
  }
  for (const s of [-1, 1]) { addSarcophagus(s * 8, 15.5); addSarcophagus(s * 8, -15.5); }

  // ---- crystal spires in the corners ----
  function addSpire(cx, cz) {
    B([3.6, 0.4, 3.6], [cx, 0.2, cz], STONE_D);
    B([2.8, 0.5, 2.8], [cx, 0.65, cz], STONE);
    BX(P.cone, [1.2, 2.6, 1.2], [cx + 0.75, 1.85, cz - 0.45], STONE_L, [0.14, 0, -0.3]);
    BX(P.cone, [1.1, 2.2, 1.1], [cx - 0.7, 1.6, cz + 0.5], STONE_L, [-0.2, 0, 0.34]);
    gparts.push({ geo: P.octa, s: [1.15, 4.0, 1.15], p: [cx, 2.75, cz], c: GLOW });
    gparts.push({ geo: P.octa, s: [0.7, 2.8, 0.7], p: [cx + 0.85, 2.0, cz + 0.35], c: 0x4fe89e });
    gparts.push({ geo: P.octa, s: [0.65, 2.4, 0.65], p: [cx - 0.7, 1.85, cz - 0.4], c: 0x9dffc4 });
    obstacles.push({ circle: true, x: cx, z: cz, r: 1.6, h: 4 });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addSpire(sx * 23, sz * 23);

  // ---- merge: one draw call for stone, one for glow, one for energy ----
  const envMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.22, flatShading: true, envMapIntensity: 0.7 });
  scene.add(new THREE.Mesh(mergeParts(parts), envMat));
  scene.add(new THREE.Mesh(mergeParts(gparts), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
  const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  E.beams = new THREE.Mesh(mergeParts(bparts), beamMat); E.beams.renderOrder = 2; scene.add(E.beams);

  // ---- rotating sigil rings around the monolith ----
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x6dffb6, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  E.sigilA = new THREE.Mesh(new THREE.RingGeometry(10.6, 10.74, 96), ringMat);
  E.sigilA.rotation.x = -Math.PI / 2; E.sigilA.position.y = 0.04; scene.add(E.sigilA);
  E.sigilB = new THREE.Mesh(new THREE.RingGeometry(7.1, 7.2, 6), ringMat.clone());
  E.sigilB.rotation.x = -Math.PI / 2; E.sigilB.position.y = 0.045; scene.add(E.sigilB);

  ARENA.obstacles = obstacles; E.obstacles = obstacles;

  // ---- sky dome: stars, nebula band and a pale moon ----
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'varying vec3 vP;',
      'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }',
      'void main(){',
      '  vec3 d = normalize(vP);',
      '  float h = clamp(d.y, -0.2, 1.0);',
      '  vec3 col = mix(vec3(0.015,0.06,0.05), vec3(0.003,0.009,0.014), smoothstep(0.02,0.6,h));',
      '  col += vec3(0.05,0.17,0.12) * pow(max(0.0, 1.0 - abs(h)), 9.0) * 0.85;',
      '  float band = exp(-pow((d.x*0.55 + d.y*0.62 + 0.08) * 2.4, 2.0));',
      '  col += vec3(0.04,0.13,0.10) * band * (0.55 + 0.25 * sin(d.z*9.0));',
      '  vec2 g = floor(d.xz * 240.0 / max(0.22, abs(d.y) + 0.42));',
      '  float st = step(0.9972, hash(g + 3.0)) * smoothstep(0.03,0.4,h);',
      '  col += st * vec3(0.65,0.95,0.82) * 0.8;',
      '  vec3 md = normalize(vec3(-0.38, 0.4, -0.83));',
      '  float m = dot(d, md);',
      '  col += vec3(0.62,0.9,0.76) * smoothstep(0.9962, 0.9972, m) * 0.75;',
      '  col += vec3(0.10,0.3,0.22) * pow(max(0.0, m), 60.0) * 0.5;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n'),
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(130, 32, 18), skyMat));

  // ---- floating dust ----
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(240 * 3);
  for (let i = 0; i < 240; i++) { dustPos[i * 3] = rand(-36, 36); dustPos[i * 3 + 1] = rand(0.4, 11); dustPos[i * 3 + 2] = rand(-36, 36); }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  E.dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x86ffbe, size: 0.085, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(E.dust);
}

function initScarabs(E) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x9dffc4, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  E.scarabMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.5, 0), mat, 30);
  E.scarabMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); E.scarabMesh.frustumCulled = false;
  E.scarabData = [];
  for (let i = 0; i < 30; i++) E.scarabData.push({ r: rand(7, 27), a: rand(TAU), sp: rand(0.18, 0.55) * (Math.random() < 0.5 ? -1 : 1), y: rand(1.4, 7.5), ph: rand(TAU), s: rand(0.55, 1.25) });
  E.scarabMesh.count = 30;
  E.scene.add(E.scarabMesh);
}

function buildLegacyLights(E) {
  const scene = E.scene;
  scene.add(new THREE.HemisphereLight(0xa5ecd8, 0x05130f, 0.72));
  const sun = new THREE.DirectionalLight(0xfff1d8, 2.35);
  sun.position.set(-14, 26, 12);
  scene.add(sun); scene.add(sun.target);
  E.sun = sun;
  const rim = new THREE.DirectionalLight(0x7dffd6, 0.95);
  rim.position.set(20, 12, -14);
  scene.add(rim); scene.add(rim.target);
  E.rim = rim;
  E.playerLight = new THREE.PointLight(0x70ffc0, 26, 11, 2); scene.add(E.playerLight);
  E.bossLight = new THREE.PointLight(0xff5a2a, 0, 24, 2); scene.add(E.bossLight);
  E.flashLight = new THREE.PointLight(0xffe08a, 0, 20, 2); scene.add(E.flashLight);
}

// ============================================================
// PARTICLES (single GPU points draw call)
// ============================================================
const PARTICLE_MAX = 900;
function initParticles(E) {
  E.particles = [];
  const geo = new THREE.BufferGeometry();
  E.pPos = new Float32Array(PARTICLE_MAX * 3);
  E.pCol = new Float32Array(PARTICLE_MAX * 3);
  E.pSize = new Float32Array(PARTICLE_MAX);
  E.pAlpha = new Float32Array(PARTICLE_MAX);
  geo.setAttribute('position', new THREE.BufferAttribute(E.pPos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aColor', new THREE.BufferAttribute(E.pCol, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(E.pSize, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(E.pAlpha, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 600 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aColor; attribute float aSize; attribute float aAlpha; uniform float uScale; varying vec3 vC; varying float vA; void main(){ vC = aColor; vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(72.0, aSize * uScale / max(0.6, -mv.z)); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC, vA * a); }',
  });
  E.points = new THREE.Points(geo, mat);
  E.points.frustumCulled = false; E.points.renderOrder = 8;
  E.scene.add(E.points);
}

engine.spawnParticles = function (x, y, z, count, colorHex, opt = {}) {
  const ps = this.particles; if (!ps) return;
  COL.setHex(colorHex);
  const r = COL.r, g = COL.g, b = COL.b;
  const { speed = 4, speedMin = speed * 0.25, life = 0.42, lifeVar = 0.25, size = 0.16, sizeVar = 0.12, drag = 2.4, grav = 0, angle = null, spread = TAU, up = 0 } = opt;
  for (let i = 0; i < count; i++) {
    if (ps.length >= (this.perf ? 300 : PARTICLE_MAX)) break;
    const a = angle === null ? Math.random() * TAU : angle + (Math.random() - 0.5) * spread;
    const sp = rand(speedMin, speed);
    const lf = life + rand(0, lifeVar);
    ps.push({ x, y, z, vx: Math.cos(a) * sp, vy: up + rand(-sp * 0.25, sp * 0.5), vz: Math.sin(a) * sp, life: lf, maxLife: lf, size: Math.max(0.02, size + rand(-sizeVar * 0.5, sizeVar * 0.5)), r, g, b, drag, grav });
  }
};

engine.updateParticles = function (dt) {
  const ps = this.particles; if (!ps) return;
  let n = 0;
  for (let i = 0; i < ps.length; i++) {
    const q = ps[i];
    q.life -= dt;
    if (q.life <= 0) continue;
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy = q.vy * k - q.grav * dt; q.vz *= k;
    if (q.y < 0.03) { q.y = 0.03; q.vy = Math.abs(q.vy) * 0.25; }
    ps[n++] = q;
  }
  ps.length = n;
  const lim = Math.min(n, PARTICLE_MAX);
  const pos = this.pPos, col = this.pCol, size = this.pSize, alpha = this.pAlpha;
  for (let i = 0; i < lim; i++) {
    const q = ps[i], k = q.life / q.maxLife;
    pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z;
    col[i * 3] = q.r; col[i * 3 + 1] = q.g; col[i * 3 + 2] = q.b;
    size[i] = q.size * (0.5 + 0.5 * k); alpha[i] = k;
  }
  const geo = this.points.geometry;
  geo.setDrawRange(0, lim);
  geo.attributes.position.needsUpdate = true; geo.attributes.aColor.needsUpdate = true; geo.attributes.aSize.needsUpdate = true; geo.attributes.aAlpha.needsUpdate = true;
};

// ============================================================
// FLOOR RINGS + LIGHTNING
// ============================================================
const RING_GEO = new THREE.RingGeometry(0.88, 1.0, 56);
engine.spawnFloorRing = function (x, z, maxR, colorHex, life = 0.45, delay = 0, y = 0.06) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(RING_GEO, mat);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); mesh.scale.setScalar(0.01); mesh.visible = delay <= 0;
  mesh.renderOrder = 3; this.scene.add(mesh);
  this.rings.push({ mesh, mat, maxR, life, maxLife: life, t: 0, delay }); this.tempObjects.add(mesh);
};
engine.spawnLightning = function (x1, y1, z1, x2, y2, z2, colorHex = 0x9ff4ff) {
  const pts = []; const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1; const len = Math.hypot(dx, dy, dz) || 1;
  const segs = clamp(Math.round(len / 0.55), 4, 16);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; const j = i === 0 || i === segs ? 0 : Math.min(0.55, len * 0.08);
    pts.push(new THREE.Vector3(x1 + dx * t + rand(-j, j), y1 + dy * t + rand(-j, j) * 0.7, z1 + dz * t + rand(-j, j)));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const line = new THREE.Line(geo, mat); line.frustumCulled = false; line.renderOrder = 7; this.scene.add(line);
  this.lightning.push({ line, mat, life: 0.22, maxLife: 0.22 }); this.tempObjects.add(line);
};

// ============================================================
// POOLED PORTALS + TELEGRAPHS
// ============================================================
function initPools(E) {
  // portal pool
  const pRingGeo = new THREE.RingGeometry(0.8, 1.0, 36);
  const pBeamGeo = new THREE.CylinderGeometry(0.55, 1.0, 1, 12, 1, true);
  E.portalPool = [];
  for (let i = 0; i < 30; i++) {
    const grp = new THREE.Group(); grp.visible = false;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff7a45, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const ring = new THREE.Mesh(pRingGeo, ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; grp.add(ring);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.44, 24), ringMat.clone()); ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.08; grp.add(ring2);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xff5a35, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const beam = new THREE.Mesh(pBeamGeo, beamMat); beam.position.y = 2.0; grp.add(beam);
    const sprMat = new THREE.SpriteMaterial({ map: E.glowTex, color: 0xff7a45, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const glow = new THREE.Sprite(sprMat); glow.position.y = 0.7; grp.add(glow);
    grp.userData = { ring, ring2, beam, glow, inUse: false };
    E.scene.add(grp); E.portalPool.push(grp);
  }
  // telegraph pool (floor warning cones)
  const teleTex = makeTelegraphTexture();
  E.telePool = [];
  for (let i = 0; i < 64; i++) {
    const mat = new THREE.MeshBasicMaterial({ map: teleTex, color: 0xff8a4a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.rotation.order = 'YXZ'; m.visible = false; m.renderOrder = 2; m.frustumCulled = false;
    E.scene.add(m); E.telePool.push(m);
  }
  // boss nova warning ring
  const novaMat = new THREE.MeshBasicMaterial({ color: 0xff5a3c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  E.novaRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), novaMat); E.novaRing.rotation.x = -Math.PI / 2; E.novaRing.position.y = 0.07; E.novaRing.visible = false; E.novaRing.renderOrder = 3; E.scene.add(E.novaRing);
}

engine.acquirePortal = function (type, x, z, dur) {
  const grp = this.portalPool.find((o) => !o.userData.inUse);
  if (!grp) return null;
  const u = grp.userData; u.inUse = true; grp.visible = true; grp.position.set(x, 0, z);
  const s = type === 'boss' ? 2.6 : type === 'brute' ? 1.35 : 0.98;
  u.ring.scale.setScalar(s); u.ring2.scale.setScalar(s); u.beam.scale.set(s * 1.15, 4.6, s * 1.15); u.glow.scale.setScalar(s * 4.2);
  u.beam.position.y = 2.1; u.glow.position.y = 0.8;
  return { type, x, z, t: 0, dur, grp, ring: u.ring, ring2: u.ring2, glow: u.glow, baseScale: s };
};
engine.releasePortal = function (portal) {
  if (!portal || !portal.grp) return;
  portal.grp.userData.inUse = false; portal.grp.visible = false;
};
engine.animatePortals = function (portals, dt, time) {
  for (const o of portals) {
    const k = clamp(o.t / o.dur, 0, 1);
    o.ring.rotation.z += dt * 2.4; o.ring2.rotation.z -= dt * 3.8;
    const pulse = 1 + Math.sin(time * 14) * 0.08;
    o.ring.scale.setScalar(o.baseScale * (1.2 - 0.2 * k) * pulse);
    o.glow.material.opacity = 0.35 + 0.3 * k;
  }
};

engine.beginTelegraphs = function () { this.teleIndex = 0; this.novaRing.visible = false; };
engine.addTelegraph = function (x, z, angle, length, width, colorHex, alpha) {
  if (this.teleIndex >= this.telePool.length) return;
  const m = this.telePool[this.teleIndex++];
  m.visible = true;
  const dx = Math.sin(angle), dz = Math.cos(angle);
  m.position.set(x + dx * length * 0.5, 0.05 + this.teleIndex * 0.0002, z + dz * length * 0.5);
  m.rotation.set(-Math.PI / 2, angle + Math.PI, 0);
  m.scale.set(width, length, 1);
  m.material.color.setHex(colorHex); m.material.opacity = alpha;
};
engine.endTelegraphs = function () {
  for (let i = this.teleIndex; i < this.telePool.length; i++) this.telePool[i].visible = false;
};
engine.showNovaRing = function (x, z, radius, alpha) {
  this.novaRing.visible = true; this.novaRing.position.x = x; this.novaRing.position.z = z; this.novaRing.scale.setScalar(radius); this.novaRing.material.opacity = alpha;
};
engine.spawnSlash = function (x, z, yaw, range, colorHex = 0xbef6ff, halfArc = 1.9) {
  const grp = new THREE.Group(); grp.position.set(x, 1.05, z); grp.rotation.y = yaw;
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const geo = new THREE.RingGeometry(range * 0.42, range, 30, 1, -Math.PI / 2 - halfArc, halfArc * 2);
  const arc = new THREE.Mesh(geo, mat); arc.rotation.x = -Math.PI / 2; grp.add(arc);
  const geo2 = new THREE.RingGeometry(range * 0.78, range * 0.86, 30, 1, -Math.PI / 2 - halfArc, halfArc * 2);
  const arc2 = new THREE.Mesh(geo2, mat.clone()); arc2.rotation.x = -Math.PI / 2; arc2.position.y = 0.03; grp.add(arc2);
  grp.renderOrder = 6;
  this.scene.add(grp);
  this.slashes.push({ grp, mats: [mat, arc2.material], geos: [geo, geo2], life: 0.3, maxLife: 0.3 });
  this.tempObjects.add(grp);
};

engine.flashLightAt = function (x, y, z, colorHex, intensity) {
  this.flashLight.position.set(x, y, z); this.flashLight.color.setHex(colorHex); this.flashLight.intensity = Math.max(this.flashLight.intensity, intensity);
};
// ============================================================
// ENEMY MODELS (merged low-poly geometry + InstancedMesh)
// ============================================================
const EB = (s, p, c, r) => ({ geo: P.box, s, p, c, r });
const ES = (s, p, c, r) => ({ geo: P.sphLo, s, p, c, r });
const EC = (s, p, c, r) => ({ geo: P.coneLo, s, p, c, r });
const ECY = (s, p, c, r) => ({ geo: P.cylLo, s, p, c, r });

function buildLegacyEnemyGeo(type) {
  const body = [], glow = [];
  const addB = (a) => body.push(a), addG = (a) => glow.push(a);
  if (type === 'cultist') {
    addB(EC([1.12, 1.12, 0.9], [0, 0.56, 0], 0x351018));
    addB(ES([0.86, 0.55, 0.6], [0, 1.14, 0], 0x4d1821));
    addB(ES([0.6, 0.66, 0.6], [0, 1.52, 0.04], 0x5c1c28));
    addB(ES([0.4, 0.46, 0.22], [0, 1.5, 0.26], 0xbfb49a));
    addB(EB([0.17, 0.6, 0.17], [0.48, 1.12, 0.12], 0x2a1016, [0, 0, 0.28]));
    addB(EB([0.17, 0.6, 0.17], [-0.48, 1.12, 0.12], 0x2a1016, [0, 0, -0.28]));
    addB(EB([0.1, 1.0, 0.06], [-0.56, 0.95, 0.42], 0x9a9488, [1.0, 0, 0.25]));
    addB(EB([0.18, 0.12, 0.2], [-0.5, 1.0, 0.26], 0x3c2c2a));
    addB(EB([0.34, 0.34, 0.34], [0, 1.32, 0.04], 0x3a1218));
    addG(EB([0.1, 0.055, 0.04], [0.115, 1.55, 0.37], 0xffb24d));
    addG(EB([0.1, 0.055, 0.04], [-0.115, 1.55, 0.37], 0xffb24d));
    addG(EB([0.09, 0.15, 0.04], [0, 1.22, 0.33], 0xff6a35));
  } else if (type === 'hound') {
    // Tyranid Hormagaunt: red chitin, bone carapace and scything talons.
    addB(ES([0.72, 0.62, 1.5], [0, 0.86, -0.08], 0x7a2024));
    addB(ES([0.82, 0.74, 0.78], [0, 0.9, 0.36], 0x8f2a2c));
    addB(EB([0.52, 0.3, 0.9], [0, 1.14, 0.12], 0x9a6a3a, [0.08, 0, 0]));
    addB(EB([0.46, 0.42, 0.66], [0, 1.06, 0.86], 0x7a2024, [0.2, 0, 0]));
    addB(EB([0.3, 0.24, 0.5], [0, 0.92, 1.24], 0x4a1216, [0.15, 0, 0]));
    addB(EC([0.14, 0.42, 0.12], [0.17, 1.34, 0.82], 0x8f2a2c, [0, 0, -0.2]));
    addB(EC([0.14, 0.42, 0.12], [-0.17, 1.34, 0.82], 0x8f2a2c, [0, 0, 0.2]));
    for (const sx of [-1, 1]) for (const z of [-0.5, 0.44]) addB(EB([0.17, 0.68, 0.2], [sx * 0.36, 0.34, z], 0x5c181c, [z > 0 ? 0.22 : -0.22, 0, 0]));
    for (const sx of [-1, 1]) {
      addB(EB([0.16, 0.5, 0.18], [sx * 0.42, 1.06, 0.62], 0x7a2024, [0.85, 0, 0]));
      addB(EC([0.2, 0.95, 0.16], [sx * 0.42, 0.78, 1.12], 0xd9b78a, [1.78, 0, 0]));
    }
    addB(EB([0.15, 0.16, 0.95], [0, 1.1, -0.95], 0x7a2024, [-0.65, 0, 0]));
    for (const z of [-0.34, 0.0, 0.32]) addB(EC([0.18, 0.46, 0.18], [0, 1.36, z], 0xb98a52, [-0.25, 0, 0]));
    addG(EB([0.085, 0.06, 0.05], [0.14, 1.15, 1.32], 0xffc24a));
    addG(EB([0.085, 0.06, 0.05], [-0.14, 1.15, 1.32], 0xffc24a));
    addG(ES([0.3, 0.16, 0.26], [0, 0.8, 0.62], 0xff5a2e));
  } else if (type === 'gunner') {
    // Chaos Space Marine: black power armour, brass trim, horned helm, bolter.
    for (const sx of [-1, 1]) {
      addB(EB([0.28, 0.82, 0.32], [sx * 0.26, 0.42, 0], 0x1a1c1f));
      addB(EB([0.32, 0.24, 0.48], [sx * 0.26, 0.12, 0.08], 0x26292d));
      addB(ES([0.62, 0.52, 0.66], [sx * 0.68, 1.66, 0], 0x2c3036));
      addB(EB([0.74, 0.16, 0.76], [sx * 0.66, 1.94, 0], 0xc79b4c));
      addB(EC([0.16, 0.42, 0.16], [sx * 0.8, 2.14, -0.04], 0xc79b4c, [0, 0, -sx * 0.55]));
    }
    addB(EB([0.98, 0.95, 0.64], [0, 1.22, 0], 0x24272c));
    addB(EB([0.74, 0.5, 0.2], [0, 1.4, 0.36], 0x33373d));
    addB(EB([0.42, 0.3, 0.1], [0, 1.44, 0.47], 0xc79b4c));
    addB(EB([0.54, 0.66, 0.32], [0, 1.3, -0.42], 0x1a1c1f));
    addB(ES([0.54, 0.54, 0.54], [0, 1.9, 0.05], 0x2c3036));
    addB(EB([0.4, 0.22, 0.22], [0, 1.86, 0.28], 0x0d0e10));
    addB(EC([0.11, 0.34, 0.11], [0.2, 2.16, 0.04], 0xc79b4c, [0.1, 0, -0.5]));
    addB(EC([0.11, 0.34, 0.11], [-0.2, 2.16, 0.04], 0xc79b4c, [0.1, 0, 0.5]));
    addB(EB([0.18, 0.22, 1.05], [-0.48, 1.22, 0.62], 0x1a1c1f));
    addB(ECY([0.14, 0.62, 0.14], [-0.48, 1.22, 1.22], 0x3a3d42, [Math.PI / 2, 0, 0]));
    addB(EB([0.2, 0.24, 0.36], [-0.48, 1.08, 0.3], 0x2c3036));
    addG(EB([0.14, 0.07, 0.05], [0.1, 1.9, 0.39], 0xff3b30));
    addG(EB([0.14, 0.07, 0.05], [-0.1, 1.9, 0.39], 0xff3b30));
    addG(EB([0.1, 0.1, 0.1], [-0.48, 1.22, 1.52], 0xff7a2e));
    addG(EB([0.08, 0.3, 0.05], [0.18, 1.4, -0.6], 0xff5a2e));
    addG(EB([0.08, 0.3, 0.05], [-0.18, 1.4, -0.6], 0xff5a2e));
  } else if (type === 'brute') {
    // Ork Nob: huge green brute in scrap armour with a choppa.
    for (const sx of [-1, 1]) {
      addB(EB([0.44, 1.02, 0.48], [sx * 0.44, 0.52, 0], 0x2c322d));
      addB(EB([0.52, 0.3, 0.74], [sx * 0.44, 0.15, 0.1], 0x22261f));
      addB(ES([0.82, 0.72, 0.82], [sx * 0.94, 2.02, 0], 0x474d45));
      addB(EB([0.78, 0.16, 0.8], [sx * 0.94, 2.32, 0], 0xb8beb2, [0, 0, -sx * 0.14]));
      addB(EC([0.22, 0.7, 0.22], [sx * 1.28, 2.58, 0], 0xb8beb2, [0, 0, -sx * 0.8]));
      addB(EB([0.36, 0.86, 0.38], [sx * 0.98, 1.45, 0.28], 0x56843c, [0.35, 0, -sx * 0.2]));
    }
    addB(ES([1.5, 1.32, 1.1], [0, 1.6, 0], 0x56843c));
    addB(EB([1.12, 0.72, 0.3], [0, 1.72, 0.5], 0x3a403a));
    addB(EB([0.96, 0.2, 0.14], [0, 1.95, 0.62], 0xc79b4c));
    addB(ES([0.64, 0.6, 0.6], [0, 2.46, 0.15], 0x628f44));
    addB(EB([0.5, 0.32, 0.24], [0, 2.28, 0.44], 0x1f231d));
    addB(EB([0.16, 0.22, 0.9], [-0.86, 1.25, 0.72], 0x3a3226, [0.3, 0, 0]));
    addB(EB([0.58, 0.56, 0.58], [-0.86, 1.02, 1.64], 0x7c838a, [0.3, 0, 0]));
    addB(EB([0.66, 0.16, 0.62], [-0.86, 1.26, 1.66], 0xb9c0c6, [0.3, 0, 0]));
    addG(EB([0.12, 0.07, 0.05], [0.2, 2.52, 0.43], 0xff3a2a));
    addG(EB([0.12, 0.07, 0.05], [-0.2, 2.52, 0.43], 0xff3a2a));
    addG(EB([0.16, 0.1, 0.05], [0, 2.3, 0.57], 0xff3a2a));
  } else if (type === 'sorcerer') {
    // Thousand Sons Sorcerer: sapphire-blue power armour, gold trim, force staff.
    addB(EC([1.12, 1.55, 0.92], [0, 0.77, 0], 0x13213f));
    addB(ES([0.86, 0.62, 0.64], [0, 1.42, 0], 0x1d3a70));
    addB(ES([0.64, 0.66, 0.62], [0, 1.92, 0.03], 0x244a8c));
    addB(ES([0.42, 0.48, 0.24], [0, 1.9, 0.26], 0x0c1022));
    addB(EB([0.18, 0.62, 0.18], [0.48, 1.46, 0.16], 0x1a3260, [0, 0, 0.4]));
    addB(EB([0.18, 0.62, 0.18], [-0.48, 1.46, 0.16], 0x1a3260, [0, 0, -0.4]));
    addB(EB([0.3, 0.56, 0.3], [0.5, 1.62, 0.05], 0xd3a84c, [0, 0, 0.3]));
    addB(EB([0.3, 0.56, 0.3], [-0.5, 1.62, 0.05], 0xd3a84c, [0, 0, -0.3]));
    addB(EC([0.2, 0.72, 0.2], [0.32, 2.4, 0.06], 0xd3a84c, [0, 0, -0.45]));
    addB(EC([0.2, 0.72, 0.2], [-0.32, 2.4, 0.06], 0xd3a84c, [0, 0, 0.45]));
    addB(ECY([0.1, 2.5, 0.1], [-0.56, 1.4, 0.42], 0x2a2418, [0.12, 0, 0.08]));
    addB(EB([0.3, 0.12, 0.2], [-0.6, 2.32, 0.5], 0xd3a84c));
    addB(EB([0.6, 0.14, 0.3], [0, 1.82, -0.26], 0xd3a84c));
    addG(EB([0.1, 0.06, 0.04], [0.12, 1.95, 0.37], 0x7fdcff));
    addG(EB([0.1, 0.06, 0.04], [-0.12, 1.95, 0.37], 0x7fdcff));
    addG(ES([0.34, 0.34, 0.34], [-0.65, 2.58, 0.52], 0x6fd0ff));
    addG(EB([0.16, 0.2, 0.05], [0, 1.44, 0.33], 0x5fc8ff));
  }
  return { body: mergeParts(body), glow: mergeParts(glow) };
}

const INST_CAPS = { cultist: 270, hound: 210, gunner: 130, brute: 95, sorcerer: 95 };
const TeleUse = { geo: null };

function initInstancing(E) {
  E.enemyTypes = {};
  E.dummy = new THREE.Object3D(); E.dummy.rotation.order = 'YXZ';
  for (const type of Object.keys(INST_CAPS)) {
    const { body, glow } = buildEnemyGeo(type);
    const cap = INST_CAPS[type];
    const bodyMesh = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.5, envMapIntensity: 1.3, bumpMap: ARMOR_MAPS.bumpMap, bumpScale: 0.02, roughnessMap: ARMOR_MAPS.roughnessMap }), cap);
    bodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bodyMesh.frustumCulled = false; bodyMesh.count = 0; bodyMesh.receiveShadow = false; E.scene.add(bodyMesh);
    const glowMesh = new THREE.InstancedMesh(glow, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), cap);
    glowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); glowMesh.frustumCulled = false; glowMesh.count = 0; glowMesh.renderOrder = 4; E.scene.add(glowMesh);
    COL.setRGB(1, 1, 1);
    for (let i = 0; i < cap; i++) { bodyMesh.setColorAt(i, COL); glowMesh.setColorAt(i, COL); }
    E.enemyTypes[type] = { body: bodyMesh, glow: glowMesh, cap };
  }
  // blob shadows for all enemies
  const blobGeo = new THREE.CircleGeometry(1, 12); blobGeo.rotateX(-Math.PI / 2);
  E.blobShadows = new THREE.InstancedMesh(blobGeo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.36, depthWrite: false }), ARENA.maxEnemies);
  E.blobShadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage); E.blobShadows.frustumCulled = false; E.blobShadows.count = 0; E.blobShadows.renderOrder = 1; E.scene.add(E.blobShadows);
  // enemy instanced colors
  E._counts = {};
}

engine.updateEnemyInstances = function (enemies, time) {
  const dummy = this.dummy, counts = this._counts, types = this.enemyTypes;
  for (const t in types) counts[t] = 0;
  let blobN = 0;
  const blob = this.blobShadows;
  const typesDirty = this._colDirty || (this._colDirty = {});
  for (const t in types) typesDirty[t] = false;
  for (let k = 0; k < enemies.length; k++) {
    const e = enemies[k];
    if (e.dead || e.isBoss) continue;
    const set = types[e.type]; if (!set) continue;
    const i = counts[e.type]; if (i >= set.cap) continue;
    counts[e.type] = i + 1;
    const sp = clamp(e.spawnT / 0.24, 0, 1);
    const sc = (0.25 + 0.75 * easeOut(sp)) * (e.scale || 1);
    const bob = Math.sin(time * 8 + e.seed) * (e.type === 'hound' ? 0.055 : 0.035);
    dummy.position.set(e.x, bob + (1 - sp) * -0.4, e.z);
    dummy.rotation.set(e.charging ? 0.25 : 0, e.angle, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    set.body.setMatrixAt(i, dummy.matrix); set.glow.setMatrixAt(i, dummy.matrix);
    const fl = e.hitFlash > 0 ? 1.9 + e.hitFlash * 0.8 : 1;
    if (e._instSlot !== i || e._instFl !== fl) {
      e._instSlot = i; e._instFl = fl;
      COL.setRGB(fl, fl, fl);
      set.body.setColorAt(i, COL); set.glow.setColorAt(i, COL); typesDirty[e.type] = true;
    }
    if (blobN < ARENA.maxEnemies) {
      dummy.position.set(e.x, 0.028, e.z); dummy.rotation.set(0, e.angle, 0);
      const br = e.r * 1.35 * sc;
      dummy.scale.set(br, 1, e.r * 1.05 * sc); dummy.updateMatrix(); blob.setMatrixAt(blobN++, dummy.matrix);
    }
  }
  for (const t in types) {
    const set = types[t], n = counts[t];
    set.body.count = n; set.glow.count = n;
    if (n > 0) { set.body.instanceMatrix.needsUpdate = true; set.glow.instanceMatrix.needsUpdate = true; if (typesDirty[t]) { if (set.body.instanceColor) set.body.instanceColor.needsUpdate = true; if (set.glow.instanceColor) set.glow.instanceColor.needsUpdate = true; } }
  }
  blob.count = blobN; if (blobN > 0) blob.instanceMatrix.needsUpdate = true;
};
engine.hideAllEnemyInstances = function () {
  for (const t in this.enemyTypes) { this.enemyTypes[t].body.count = 0; this.enemyTypes[t].glow.count = 0; }
  this.blobShadows.count = 0; this.gaussMesh.count = 0; this.eBulletMesh.count = 0;
};

// ============================================================
// PROJECTILE INSTANCING
// ============================================================
function initProjectileMeshes(E) {
  const gGeo = new THREE.SphereGeometry(0.5, 6, 5);
  const gMat = new THREE.MeshBasicMaterial({ color: 0x9dffc4, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  E.gaussMesh = new THREE.InstancedMesh(gGeo, gMat, 220); E.gaussMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); E.gaussMesh.frustumCulled = false; E.gaussMesh.count = 0; E.gaussMesh.renderOrder = 5; E.scene.add(E.gaussMesh);
  const eMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  E.eBulletMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 8, 6), eMat, 520); E.eBulletMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); E.eBulletMesh.frustumCulled = false; E.eBulletMesh.count = 0; E.eBulletMesh.renderOrder = 5; E.scene.add(E.eBulletMesh);
  COL.setRGB(1, 1, 1); for (let i = 0; i < 520; i++) E.eBulletMesh.setColorAt(i, COL);
}
engine.renderBullets = function (bullets, eBullets) {
  const dummy = this.dummy; let n = 0;
  for (let i = 0; i < bullets.length && n < 220; i++) {
    const b = bullets[i]; if (b.dead) continue;
    dummy.position.set(b.x, 1.3, b.z); dummy.rotation.set(0, Math.atan2(b.vx, b.vz), 0);
    const s = b.crit ? 0.44 : 0.32; dummy.scale.set(s, s, b.crit ? 2.2 : 1.65); dummy.updateMatrix();
    this.gaussMesh.setMatrixAt(n++, dummy.matrix);
  }
  this.gaussMesh.count = n; if (n > 0) this.gaussMesh.instanceMatrix.needsUpdate = true;
  n = 0;
  for (let i = 0; i < eBullets.length && n < 520; i++) {
    const b = eBullets[i]; if (b.dead) continue;
    dummy.position.set(b.x, 1.12, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(b.size || 0.55); dummy.updateMatrix();
    this.eBulletMesh.setMatrixAt(n, dummy.matrix); COL.setHex(b.color || 0xff7a3d); this.eBulletMesh.setColorAt(n, COL); n++;
  }
  this.eBulletMesh.count = n;
  if (n > 0) { this.eBulletMesh.instanceMatrix.needsUpdate = true; if (this.eBulletMesh.instanceColor) this.eBulletMesh.instanceColor.needsUpdate = true; }
};
// ============================================================
// CAPE RIBBON
// ============================================================
function createCape(o) {
  const cols = o.segX + 1, rows = o.segY + 1;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(cols * rows * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const idx = [];
  for (let r = 0; r < o.segY; r++) for (let c = 0; c < o.segX; c++) { const a = r * cols + c, b = a + 1, d = a + cols, f = d + 1; idx.push(a, d, b, b, d, f); }
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, o.mat); mesh.frustumCulled = false;
  return { mesh, geo, pos, cols, rows, segX: o.segX, segY: o.segY, widthTop: o.widthTop, widthBottom: o.widthBottom, length: o.length, anchorY: o.anchorY, originZ: o.originZ, phase: o.phase || 0 };
}
function updateCape(cape, t, move, dash, wind) {
  const { cols, rows, segX, segY, pos } = cape;
  const flow = 0.12 * wind + 0.2 * dash + 0.12 * move;
  for (let r = 0; r <= segY; r++) {
    const v = r / segY, w = lerp(cape.widthTop, cape.widthBottom, v * v * 0.65 + v * 0.35);
    for (let c = 0; c <= segX; c++) {
      const u = c / segX - 0.5, i = (r * cols + c) * 3;
      const wave = Math.sin(t * 3.4 + v * 5.6 + u * 3.4 + cape.phase) * (0.025 + 0.085 * move + 0.07 * wind + 0.05 * dash) * (0.25 + v)
        + Math.sin(t * 1.9 + u * 5.5 + cape.phase) * 0.02 * v;
      pos[i] = u * w * (1 - 0.12 * v);
      pos[i + 1] = cape.anchorY - v * cape.length + 0.045 * Math.sin(t * 2.2 + u * 6 + cape.phase) * v * (0.4 + move) + move * v * 0.04;
      pos[i + 2] = cape.originZ - Math.pow(v, 1.15) * (0.1 + flow * 3.4) - wave - Math.sin(v * Math.PI) * 0.11 * move;
    }
  }
  cape.geo.attributes.position.needsUpdate = true;
  cape.geo.computeVertexNormals();
}

// ============================================================
// PLAYER MODEL — NECRON OVERLORD
// ============================================================
const SM = (color, metalness = 0.88, roughness = 0.3, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness: Math.min(1, roughness * 1.75), bumpMap: ARMOR_MAPS.bumpMap, bumpScale: 0.014, roughnessMap: ARMOR_MAPS.roughnessMap, envMapIntensity: 1.4, ...extra });
function addMesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]); m.rotation.set(rot[0], rot[1], rot[2]); m.scale.set(scale[0], scale[1], scale[2]);
  parent.add(m); return m;
}

function buildLegacyOverlord(E) {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const dark = SM(0x0c1516, 0.97, 0.22), mid = SM(0x1d3430, 0.94, 0.26), light = SM(0x3a6257, 0.92, 0.22), bronze = SM(0xc59b4a, 0.98, 0.18);
  const glow = new THREE.MeshBasicMaterial({ color: 0x8dffc0, toneMapped: false });
  const capeMat = new THREE.MeshStandardMaterial({ color: 0x06241e, metalness: 0.3, roughness: 0.72, emissive: 0x021410, emissiveIntensity: 0.8, side: THREE.DoubleSide });
  // pelvis + belt + abdomen
  addMesh(body, P.box, dark, [0, 1.02, 0], [0, 0, 0], [0.66, 0.3, 0.44]);
  addMesh(body, P.box, bronze, [0, 1.03, 0.24], [0, 0, 0], [0.2, 0.18, 0.08]);
  addMesh(body, P.box, glow, [0, 1.03, 0.29], [0, 0, 0], [0.09, 0.09, 0.04]);
  addMesh(body, P.box, mid, [0, 1.28, 0], [0, 0, 0], [0.48, 0.3, 0.38]);
  for (let i = 0; i < 3; i++) addMesh(body, P.box, dark, [0, 1.19 + i * 0.085, 0.205], [0, 0, 0], [0.36, 0.032, 0.04]);
  // torso + chest
  addMesh(body, P.ico, mid, [0, 1.62, 0], [0, 0, 0], [1.12, 0.88, 0.8]);
  addMesh(body, P.box, light, [0, 1.67, 0.3], [0.12, 0, 0], [0.64, 0.46, 0.18]);
  addMesh(body, P.box, bronze, [0, 1.42, 0.37], [0.1, 0, 0], [0.52, 0.075, 0.06]);
  addMesh(body, P.box, bronze, [0.2, 1.74, 0.36], [0.1, 0, -0.4], [0.08, 0.4, 0.07]);
  addMesh(body, P.box, bronze, [-0.2, 1.74, 0.36], [0.1, 0, 0.4], [0.08, 0.4, 0.07]);
  addMesh(body, P.ico, glow, [0, 1.67, 0.42], [0, 0, 0], [0.2, 0.22, 0.12]);
  const coreMat = new THREE.SpriteMaterial({ map: E.glowTex, color: 0x8dffc0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const core = new THREE.Sprite(coreMat); core.position.set(0, 1.68, 0.5); core.scale.set(1.0, 1.0, 1); body.add(core);
  // dorsal power pack + spine glow
  addMesh(body, P.box, dark, [0, 1.64, -0.38], [0, 0, 0], [0.54, 0.64, 0.28]);
  addMesh(body, P.box, light, [0, 1.9, -0.42], [0.15, 0, 0], [0.42, 0.22, 0.22]);
  for (let i = 0; i < 4; i++) addMesh(body, P.box, glow, [0, 1.43 + i * 0.17, -0.535], [0, 0, 0], [0.08, 0.085, 0.05]);
  // high collar
  addMesh(body, P.box, mid, [0.3, 1.98, -0.12], [0.2, 0.3, -0.28], [0.28, 0.54, 0.12]);
  addMesh(body, P.box, mid, [-0.3, 1.98, -0.12], [0.2, -0.3, 0.28], [0.28, 0.54, 0.12]);
  addMesh(body, P.box, bronze, [0.33, 2.17, -0.2], [0.2, 0.3, -0.28], [0.32, 0.07, 0.14]);
  addMesh(body, P.box, bronze, [-0.33, 2.17, -0.2], [0.2, -0.3, 0.28], [0.32, 0.07, 0.14]);
  // head
  const head = new THREE.Group(); head.position.set(0, 2.16, 0); body.add(head);
  addMesh(head, P.ico, light, [0, 0, 0], [0, 0, 0], [0.58, 0.64, 0.58]);
  addMesh(head, P.box, mid, [0, -0.02, 0.25], [0, 0, 0], [0.42, 0.42, 0.2]);
  addMesh(head, P.box, dark, [0, -0.2, 0.22], [0.1, 0, 0], [0.3, 0.16, 0.24]);
  addMesh(head, P.box, bronze, [0, 0.11, 0.34], [0, 0, 0], [0.52, 0.07, 0.08]);
  addMesh(head, P.box, glow, [0.105, 0.025, 0.36], [0, 0, 0.08], [0.1, 0.04, 0.04]);
  addMesh(head, P.box, glow, [-0.105, 0.025, 0.36], [0, 0, -0.08], [0.1, 0.04, 0.04]);
  for (let i = 0; i < 4; i++) addMesh(head, P.box, dark, [0.04 + i * 0.014, -0.2, 0.345], [0, 0, 0], [0.016, 0.12, 0.02]);
  // crest + crown prongs
  addMesh(head, P.cone, bronze, [0, 0.4, 0.04], [0.1, 0, 0], [0.16, 0.46, 0.16]);
  addMesh(head, P.box, glow, [0, 0.34, 0.26], [0.25, 0, 0], [0.07, 0.16, 0.05]);
  addMesh(head, P.cone, bronze, [0.25, 0.35, -0.06], [0, 0, -0.45], [0.12, 0.46, 0.12]);
  addMesh(head, P.cone, bronze, [-0.25, 0.35, -0.06], [0, 0, 0.45], [0.12, 0.46, 0.12]);
  addMesh(head, P.cone, bronze, [0.38, 0.17, -0.1], [0, 0, -1.0], [0.1, 0.38, 0.1]);
  addMesh(head, P.cone, bronze, [-0.38, 0.17, -0.1], [0, 0, 1.0], [0.1, 0.38, 0.1]);
  // shoulders
  for (const s of [-1, 1]) {
    addMesh(body, P.sph, dark, [s * 0.72, 1.84, 0], [0, 0, 0], [0.74, 0.62, 0.84]);
    addMesh(body, P.box, mid, [s * 0.76, 2.07, 0], [0, 0, -s * 0.16], [0.52, 0.13, 0.64]);
    addMesh(body, P.box, bronze, [s * 0.86, 2.02, 0], [0, 0, -s * 0.16], [0.09, 0.16, 0.66]);
    addMesh(body, P.box, glow, [s * 0.72, 1.87, 0.42], [0, 0, 0], [0.11, 0.28, 0.05]);
    addMesh(body, P.cone, bronze, [s * 1.0, 2.14, -0.08], [0.2, 0, -s * 0.95], [0.14, 0.55, 0.22]);
  }
  // right arm (weapon side = local -X, appears on the right from the back camera)
  addMesh(body, P.box, mid, [-0.76, 1.6, 0.08], [-0.55, 0, 0.12], [0.23, 0.58, 0.25]);
  addMesh(body, P.sph, bronze, [-0.72, 1.46, 0.3], [0, 0, 0], [0.28, 0.28, 0.28]);
  addMesh(body, P.box, light, [-0.66, 1.43, 0.44], [-1.0, 0, 0.12], [0.21, 0.52, 0.23]);
  addMesh(body, P.sph, dark, [-0.6, 1.4, 0.64], [0, 0, 0], [0.24, 0.24, 0.24]);
  // left arm holds the hyperphase sword (animated for the slash)
  const armL = new THREE.Group(); armL.position.set(0.74, 1.86, 0.06); body.add(armL);
  addMesh(armL, P.box, mid, [0.02, -0.26, 0.02], [-0.55, 0, -0.12], [0.23, 0.58, 0.25]);
  addMesh(armL, P.sph, bronze, [-0.02, -0.4, 0.24], [0, 0, 0], [0.28, 0.28, 0.28]);
  addMesh(armL, P.box, light, [-0.1, -0.46, 0.38], [-1.05, 0, -0.12], [0.21, 0.5, 0.23]);
  addMesh(armL, P.sph, dark, [-0.16, -0.5, 0.56], [0, 0, 0], [0.24, 0.24, 0.24]);
  const swordPivot = new THREE.Group(); swordPivot.position.set(-0.16, -0.5, 0.58); armL.add(swordPivot);
  const swordMat = glow.clone();
  addMesh(swordPivot, P.cyl, dark, [0, 0, 0.08], [Math.PI / 2, 0, 0], [0.07, 0.46, 0.07]);
  addMesh(swordPivot, P.box, bronze, [0, 0, 0.32], [0, 0, 0], [0.46, 0.1, 0.09]);
  addMesh(swordPivot, P.cone, bronze, [0.26, 0, 0.46], [Math.PI / 2, 0, -0.35], [0.08, 0.34, 0.09]);
  addMesh(swordPivot, P.cone, bronze, [-0.26, 0, 0.46], [Math.PI / 2, 0, 0.35], [0.08, 0.34, 0.09]);
  addMesh(swordPivot, P.octa, swordMat, [0, 0, 0.34], [0, 0, 0], [0.14, 0.14, 0.18]);
  addMesh(swordPivot, P.box, light, [0, 0.035, 1.38], [0, 0, 0], [0.14, 0.06, 2.0]);
  addMesh(swordPivot, P.box, bronze, [0, 0.02, 0.62], [0, 0, 0], [0.2, 0.09, 0.44]);
  addMesh(swordPivot, P.box, swordMat, [0, -0.025, 1.44], [0, 0, 0], [0.065, 0.05, 2.08]);
  addMesh(swordPivot, P.cone, swordMat, [0, -0.025, 2.72], [Math.PI / 2, 0, 0], [0.065, 0.56, 0.05]);
  addMesh(swordPivot, P.box, swordMat, [0, 0, 1.0], [0, 0, 0], [0.17, 0.017, 0.3]);
  addMesh(swordPivot, P.box, swordMat, [0, 0.03, 1.9], [0, 0, 0], [0.1, 0.02, 0.5]);
  // gauss flayer
  const rifle = new THREE.Group(); rifle.position.set(-0.56, 1.42, 0.28); body.add(rifle);
  addMesh(rifle, P.box, dark, [0, 0, 0.25], [0, 0, 0], [0.17, 0.23, 0.86]);
  addMesh(rifle, P.box, mid, [0, 0.14, 0.18], [0, 0, 0], [0.1, 0.08, 0.62]);
  addMesh(rifle, P.box, bronze, [0, -0.11, 0.52], [0, 0, 0], [0.19, 0.07, 0.32]);
  addMesh(rifle, P.cyl, dark, [0, 0.02, 0.78], [Math.PI / 2, 0, 0], [0.1, 0.64, 0.1]);
  for (const z of [0.42, 0.58, 0.74]) addMesh(rifle, P.torus, glow, [0, 0.02, z], [0, 0, 0], [0.17, 0.17, 0.17]);
  addMesh(rifle, P.sph, glow, [0, 0.02, 1.0], [0, 0, 0], [0.13, 0.13, 0.13]);
  addMesh(rifle, P.box, glow, [0, 0.02, 0.25], [0, 0, 0], [0.1, 0.09, 0.3]);
  addMesh(rifle, P.cone, bronze, [0, -0.14, 0.55], [Math.PI / 2, 0, 0], [0.08, 0.5, 0.08]);
  // muzzle sprite
  const muzzleMat = new THREE.SpriteMaterial({ map: E.glowTex, color: 0xb6ffd6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const muzzle = new THREE.Sprite(muzzleMat); muzzle.position.set(-0.56, 1.44, 1.36); muzzle.scale.set(0.2, 0.2, 1); body.add(muzzle);
  // cape
  const cape = createCape({ segX: 5, segY: 10, widthTop: 0.92, widthBottom: 1.2, length: 1.72, anchorY: 1.95, originZ: -0.34, mat: capeMat, phase: 0.8 });
  body.add(cape.mesh);
  // shield
  const shieldMat = new THREE.MeshBasicMaterial({ color: 0x8effd0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 10), shieldMat); shield.position.y = 1.2; shield.visible = false; root.add(shield);
  // legs (attached to root)
  const makeLeg = (sx) => {
    const hip = new THREE.Group(); hip.position.set(sx * 0.25, 1.0, 0); root.add(hip);
    addMesh(hip, P.box, mid, [0, -0.24, 0], [0, 0, 0], [0.27, 0.5, 0.3]);
    addMesh(hip, P.sph, bronze, [0, -0.1, 0.15], [0, 0, 0], [0.24, 0.22, 0.16]);
    const knee = new THREE.Group(); knee.position.set(0, -0.48, 0); hip.add(knee);
    addMesh(knee, P.box, light, [0, -0.22, 0], [0, 0, 0], [0.24, 0.46, 0.27]);
    addMesh(knee, P.box, dark, [0, -0.34, 0.12], [0, 0, 0], [0.22, 0.2, 0.1]);
    addMesh(knee, P.box, dark, [0, -0.46, 0.09], [0, 0, 0], [0.28, 0.16, 0.46]);
    addMesh(knee, P.box, glow, [sx * 0.1, -0.46, 0.2], [0, 0, 0], [0.05, 0.04, 0.3]);
    return { hip, knee };
  };
  const L = makeLeg(1), R = makeLeg(-1);
  // soft contact shadow (replaces the expensive real-time shadow pass)
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.86, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.48, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.022; blob.renderOrder = 1; root.add(blob);
  E.overlord = { root, body, head, rifle, muzzle, muzzleMat, cape, shield, shieldMat, core, coreMat, blob, armL, swordPivot, swordMat, glowMats: [glow, coreMat], legL: L.hip, legR: R.hip, kneeL: L.knee, kneeR: R.knee, coreGlowMat: glow };
  root.visible = true; E.scene.add(root);
}
// ============================================================
// BOSS MODEL — CHAMPION OF RUIN
// ============================================================
function buildLegacyBoss(E) {
  const root = new THREE.Group(); root.visible = false; E.scene.add(root);
  const body = new THREE.Group(); root.add(body);
  const dark = SM(0x201312, 0.86, 0.38), red = SM(0x5a241c, 0.78, 0.4), iron = SM(0x3c2f2a, 0.92, 0.32), bronze = SM(0xc08a4c, 0.94, 0.26), bone = SM(0xdcc09a, 0.25, 0.55);
  const glow = new THREE.MeshBasicMaterial({ color: 0xff8a3d, toneMapped: false });
  const capeMat = new THREE.MeshStandardMaterial({ color: 0x300a0f, metalness: 0.25, roughness: 0.76, emissive: 0x1c0406, emissiveIntensity: 0.8, side: THREE.DoubleSide });
  // waist & torso
  addMesh(body, P.box, iron, [0, 1.62, 0], [0, 0, 0], [1.25, 0.42, 0.86]);
  addMesh(body, P.box, bronze, [0, 1.62, 0.46], [0, 0, 0], [0.42, 0.36, 0.16]);
  addMesh(body, P.box, glow, [0, 1.62, 0.56], [0, 0, 0], [0.2, 0.16, 0.06]);
  addMesh(body, P.ico, red, [0, 2.65, 0], [0, 0, 0], [2.1, 1.52, 1.36]);
  addMesh(body, P.ico, iron, [0, 2.85, 0.28], [0.1, 0, 0], [1.55, 1.0, 0.8]);
  addMesh(body, P.box, bronze, [0, 2.32, 0.62], [0.12, 0, 0], [0.95, 0.14, 0.14]);
  addMesh(body, P.box, bronze, [0.42, 2.92, 0.56], [0.1, 0, -0.35], [0.14, 0.85, 0.13]);
  addMesh(body, P.box, bronze, [-0.42, 2.92, 0.56], [0.1, 0, 0.35], [0.14, 0.85, 0.13]);
  addMesh(body, P.sph, glow, [0, 2.88, 0.68], [0, 0, 0], [0.5, 0.52, 0.34]);
  const coreMat = new THREE.SpriteMaterial({ map: E.glowTex, color: 0xff6a35, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const core = new THREE.Sprite(coreMat); core.position.set(0, 2.9, 0.82); core.scale.set(3.0, 3.0, 1); body.add(core);
  // back spikes
  for (const x of [-0.5, 0, 0.5]) addMesh(body, P.cone, iron, [x, 3.55, -0.55], [-0.6, 0, 0], [0.34, 1.0, 0.34]);
  addMesh(body, P.box, dark, [0, 2.9, -0.72], [0.1, 0, 0], [1.15, 1.25, 0.42]);
  for (let i = 0; i < 3; i++) addMesh(body, P.box, glow, [0, 2.52 + i * 0.34, -0.96], [0.1, 0, 0], [0.16, 0.16, 0.08]);
  // shoulders + spikes
  for (const s of [-1, 1]) {
    addMesh(body, P.sph, dark, [s * 1.28, 3.44, 0], [0, 0, 0], [1.34, 1.1, 1.34]);
    addMesh(body, P.sph, red, [s * 1.3, 3.5, 0.14], [0, 0, 0], [0.98, 0.82, 1.0]);
    addMesh(body, P.cone, bronze, [s * 1.62, 4.0, -0.06], [0.1, 0, -s * 0.72], [0.32, 1.1, 0.32]);
    addMesh(body, P.cone, bone, [s * 1.78, 3.6, -0.1], [0, 0, -s * 1.25], [0.2, 0.75, 0.2]);
    addMesh(body, P.box, glow, [s * 1.3, 3.46, 0.62], [0, 0, 0], [0.2, 0.42, 0.08]);
    addMesh(body, P.torus, bronze, [s * 1.28, 3.44, 0], [0, Math.PI / 2, 0], [1.1, 1.1, 0.9]);
  }
  // head
  const head = new THREE.Group(); head.position.set(0, 4.1, 0.14); body.add(head);
  addMesh(head, P.ico, iron, [0, 0, 0], [0, 0, 0], [0.98, 0.92, 0.94]);
  addMesh(head, P.box, red, [0, 0.08, 0.38], [0.1, 0, 0], [0.68, 0.5, 0.24]);
  addMesh(head, P.box, dark, [0, -0.28, 0.36], [0.2, 0, 0], [0.5, 0.24, 0.36]);
  for (let i = 0; i < 5; i++) addMesh(head, P.cone, bone, [-0.22 + i * 0.11, -0.42, 0.45], [2.6, 0, 0], [0.07, 0.24, 0.07]);
  addMesh(head, P.box, glow, [0.19, 0.12, 0.52], [0, 0, 0.12], [0.2, 0.08, 0.06]);
  addMesh(head, P.box, glow, [-0.19, 0.12, 0.52], [0, 0, -0.12], [0.2, 0.08, 0.06]);
  addMesh(head, P.box, bronze, [0, 0.34, 0.44], [0.2, 0, 0], [0.8, 0.12, 0.14]);
  addMesh(head, P.cone, bronze, [0, 0.72, 0.04], [0.08, 0, 0], [0.24, 0.72, 0.24]);
  addMesh(head, P.cone, bone, [0.44, 0.72, -0.02], [0.25, 0, -0.45], [0.24, 1.35, 0.24]);
  addMesh(head, P.cone, bone, [-0.44, 0.72, -0.02], [0.25, 0, 0.45], [0.24, 1.35, 0.24]);
  addMesh(head, P.cone, bone, [0.7, 0.44, -0.1], [0.3, 0, -1.05], [0.2, 1.05, 0.2]);
  addMesh(head, P.cone, bone, [-0.7, 0.44, -0.1], [0.3, 0, 1.05], [0.2, 1.05, 0.2]);
  // arms
  for (const s of [-1, 1]) {
    addMesh(body, P.box, red, [s * 1.34, 2.95, 0.05], [-0.3, 0, s * 0.18], [0.5, 1.05, 0.54]);
    addMesh(body, P.sph, bronze, [s * 1.42, 2.46, 0.14], [0, 0, 0], [0.6, 0.6, 0.6]);
    addMesh(body, P.box, iron, [s * 1.38, 2.22, 0.55], [-0.95, 0, s * 0.12], [0.48, 1.0, 0.5]);
    addMesh(body, P.sph, dark, [s * 1.34, 2.08, 0.95], [0, 0, 0], [0.52, 0.52, 0.52]);
    addMesh(body, P.box, bronze, [s * 1.38, 2.28, 0.58], [-0.95, 0, s * 0.12], [0.56, 0.14, 0.58]);
  }
  // cleaver
  addMesh(body, P.cyl, dark, [-1.64, 2.35, 0.2], [0.5, 0, 0.05], [0.14, 2.2, 0.14]);
  addMesh(body, P.box, bronze, [-1.68, 1.55, -0.28], [0.5, 0, 0.05], [0.3, 0.3, 0.3]);
  addMesh(body, P.box, iron, [-1.3, 2.3, 1.3], [0.18, 0, 0], [0.16, 1.25, 2.75]);
  addMesh(body, P.box, glow, [-1.3, 1.7, 1.32], [0.18, 0, 0], [0.2, 0.14, 2.7]);
  addMesh(body, P.box, red, [-1.3, 2.7, 1.2], [0.18, 0, 0], [0.22, 0.28, 1.9]);
  addMesh(body, P.box, bronze, [-1.3, 2.3, -0.05], [0.18, 0, 0], [0.32, 0.36, 0.5]);
  addMesh(body, P.cone, iron, [-1.3, 2.3, 2.78], [Math.PI / 2, 0, 0], [0.7, 0.55, 0.16]);
  // glowing runes on cleaver
  for (let i = 0; i < 3; i++) addMesh(body, P.box, glow, [-1.2, 2.46, 0.55 + i * 0.62], [0.18, 0, 0], [0.05, 0.3, 0.12]);
  // cape
  const cape = createCape({ segX: 6, segY: 11, widthTop: 2.0, widthBottom: 2.7, length: 2.95, anchorY: 3.62, originZ: -0.62, mat: capeMat, phase: 2.0 });
  body.add(cape.mesh);
  // legs
  const makeLeg = (sx) => {
    const hip = new THREE.Group(); hip.position.set(sx * 0.58, 1.6, 0); root.add(hip);
    addMesh(hip, P.box, red, [0, -0.42, 0], [0, 0, 0], [0.56, 0.95, 0.62]);
    addMesh(hip, P.sph, bronze, [0, -0.1, 0.3], [0, 0, 0], [0.5, 0.46, 0.3]);
    addMesh(hip, P.box, bronze, [0, -0.52, 0.16], [0, 0, 0], [0.6, 0.16, 0.5]);
    const knee = new THREE.Group(); knee.position.set(0, -0.86, 0); hip.add(knee);
    addMesh(knee, P.sph, bronze, [0, 0, 0.22], [0, 0, 0], [0.56, 0.5, 0.5]);
    addMesh(knee, P.box, iron, [0, -0.4, 0], [0, 0, 0], [0.52, 0.85, 0.58]);
    addMesh(knee, P.box, dark, [0, -0.78, 0.2], [0, 0, 0], [0.62, 0.36, 1.05]);
    addMesh(knee, P.cone, iron, [sx * 0.18, -0.66, 0.62], [Math.PI / 2, 0, 0], [0.26, 0.42, 0.24]);
    return { hip, knee };
  };
  const L = makeLeg(1), R = makeLeg(-1);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(2.3, 26), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.026; blob.renderOrder = 1; root.add(blob);
  E.boss = { root, body, head, cape, core, coreMat, blob, glowMat: glow, legL: L.hip, legR: R.hip, kneeL: L.knee, kneeR: R.knee };
}
// ============================================================
// PLAYER + BOSS ANIMATION
// ============================================================
engine.updateOverlordVisual = function (p, dt, time, menu = false, menuYaw = 0) {
  const O = this.overlord; if (!O) return;
  const over = !!p.overdrive;
  if (this._over !== over) {
    this._over = over;
    O.glowMats[0].color.setHex(over ? 0x86f4ff : 0x8dffc0);
    O.coreMat.color.setHex(over ? 0x86f4ff : 0x8dffc0);
    O.muzzleMat.color.setHex(over ? 0xc8fbff : 0xb6ffd6);
    O.shieldMat.color.setHex(over ? 0x7eeeff : 0x8effd0);
    O.swordMat.color.setHex(over ? 0x9df2ff : 0xbef6ff);
  }
  const targetMove = menu ? 0.06 : (p.moving ? 1 : 0);
  p.visMove = lerp(p.visMove || 0, targetMove, 1 - Math.exp(-12 * dt));
  const amp = p.visMove * (p.dash ? 0.35 : 1);
  p.runPhase = (p.runPhase || 0) + dt * (menu ? 2.2 : (6.8 + (over ? 1.3 : 0)) * (0.3 + p.visMove));
  p.recoil = Math.max(0, (p.recoil || 0) - dt * 7);
  if (p.muzzleFlash !== undefined) p.muzzleFlash = Math.max(0, p.muzzleFlash - dt * 8);
  O.root.position.set(p.x, 0, p.z);
  O.root.rotation.y = menu ? menuYaw : p.yaw;
  const s = Math.sin(p.runPhase), c = Math.cos(p.runPhase);
  O.legL.rotation.x = s * 0.72 * amp;
  O.legR.rotation.x = -s * 0.72 * amp;
  O.kneeL.rotation.x = Math.max(0, Math.sin(p.runPhase + 0.6)) * 0.95 * amp;
  O.kneeR.rotation.x = Math.max(0, Math.sin(p.runPhase + Math.PI + 0.6)) * 0.95 * amp;
  const bob = Math.abs(s) * 0.055 * amp + (menu ? 0.02 * Math.sin(time * 1.7) : 0.012 * Math.sin(time * 2.2));
  O.body.position.y = bob;
  O.body.rotation.x = amp * 0.055 + (p.dash ? 0.24 : 0) - (p.recoil || 0) * 0.035;
  O.body.rotation.z = -c * 0.025 * amp;
  // hyperphase sword slash: the arm sweeps from left to right across the front
  const swOn = (p.swordAnim || 0) > 0 && !menu;
  const swT = swOn ? clamp(1 - p.swordAnim / 0.34, 0, 1) : 0;
  const swArc = swOn ? Math.sin(swT * Math.PI) : 0;
  const swK = easeOut(clamp((swT - 0.08) / 0.6, 0, 1));
  O.armL.rotation.set(lerp(0.15, -0.72, swArc), lerp(0, 0.55 - swK * 2.0, swArc), 0);
  O.swordPivot.rotation.set(lerp(-0.55, 0.02, swArc), lerp(0.25, 0.2 - swK * 0.7, swArc), lerp(0.35, 0, swArc));
  O.body.rotation.y = swArc * (0.35 - swK * 0.6);
  O.rifle.position.z = 0.28 - (p.recoil || 0) * 0.13;
  O.head.rotation.y = menu ? Math.sin(time * 0.7) * 0.12 : Math.sin(time * 1.3) * 0.025;
  const mf = p.muzzleFlash || 0;
  O.muzzleMat.opacity = clamp(mf * 4.5, 0, 1);
  const ms = 0.25 + mf * 1.6; O.muzzle.scale.set(ms, ms, 1);
  // shield
  const inv = p.dash ? 0.36 : (p.invuln > 0 ? 0.13 + 0.07 * Math.sin(time * 38) : 0);
  O.shield.visible = inv > 0.01 && !menu;
  O.shieldMat.opacity = inv; O.shield.rotation.y = time * 2.4; O.shield.rotation.x = Math.sin(time * 1.3) * 0.4;
  // cape
  updateCape(O.cape, time, p.visMove, p.dash ? 1 : 0, menu ? 0.65 : 0.08 + (over ? 0.08 : 0));
  // key light sits between the camera and the Overlord so his back armour catches the light
  const cam = this.camera;
  let lx = p.x, lz = p.z;
  if (cam) { const dl = Math.hypot(cam.position.x - p.x, cam.position.z - p.z); if (dl > 0.1) { const k = Math.min(2.4, dl * 0.34) / dl; lx += (cam.position.x - p.x) * k; lz += (cam.position.z - p.z) * k; } }
  this.playerLight.position.set(lx, 2.75, lz);
  this.playerLight.intensity = menu ? 28 : (over ? 44 : 36);
  this.playerLight.color.setHex(over ? 0x6ff2ff : 0x70ffc0);
};

engine.updateBossVisual = function (e, dt, time) {
  const B = this.boss; if (!B) return;
  if (!e || e.dead) { B.root.visible = false; this.bossLight.intensity = 0; return; }
  B.root.visible = true;
  const sp = clamp((e.spawnT || 0) / 0.45, 0, 1);
  B.root.position.set(e.x, 0, e.z); B.root.rotation.y = e.angle; B.root.scale.setScalar(0.35 + 0.65 * easeOut(sp));
  const moving = !e.action || (e.action.type === 'charge' && e.action.t >= 0.62 && e.action.t < 1.16);
  e.runPhase = (e.runPhase || 0) + dt * (e.charging || (e.action && e.action.type === 'charge') ? 9 : 3.2) * (moving ? 1 : 0.35);
  const s = Math.sin(e.runPhase);
  B.legL.rotation.x = s * 0.5 * (moving ? 1 : 0.2); B.legR.rotation.x = -s * 0.5 * (moving ? 1 : 0.2);
  B.kneeL.rotation.x = Math.max(0, Math.sin(e.runPhase + 0.5)) * 0.7 * (moving ? 1 : 0.2);
  B.kneeR.rotation.x = Math.max(0, Math.sin(e.runPhase + Math.PI + 0.5)) * 0.7 * (moving ? 1 : 0.2);
  const wind = e.action && e.action.type === 'charge' && e.action.t < 0.62 ? 0.5 : 0;
  B.body.position.y = Math.abs(s) * 0.07 * (moving ? 1 : 0.2) + 0.04 * Math.sin(time * 2.6);
  B.body.rotation.x = (e.action && e.action.type === 'charge' && e.action.t >= 0.62 ? 0.2 : 0) - wind * 0.08;
  B.head.rotation.x = wind * 0.12;
  const enr = !!e.enraged;
  if (this._bossEnr !== enr) { this._bossEnr = enr; B.glowMat.color.setHex(enr ? 0xffd36a : 0xff8a3d); B.coreMat.color.setHex(enr ? 0xffc45a : 0xff6a35); }
  const cs = 2.9 + 0.4 * Math.sin(time * (enr ? 11 : 6)); B.core.scale.set(cs, cs, 1);
  updateCape(B.cape, time, moving ? 0.35 : 0.1, wind, 0.28);
  this.bossLight.position.set(e.x, 3.6, e.z);
  this.bossLight.color.setHex(enr ? 0xff4a22 : 0xff6a35);
  this.bossLight.intensity = (enr ? 38 : 24) * sp;
};

// ============================================================
// PICKUPS
// ============================================================
const PICKUP_GEOS = { core: new THREE.OctahedronGeometry(0.36, 0), ring: new THREE.TorusGeometry(0.52, 0.045, 6, 20) };
function initPickups(E) {
  E.pickupMats = {
    repair: new THREE.MeshBasicMaterial({ color: 0x9dffc4, toneMapped: false }),
    overdrive: new THREE.MeshBasicMaterial({ color: 0x8af5ff, toneMapped: false }),
  };
}
engine.createPickup = function (type, x, z, seed) {
  const col = type === 'repair' ? 0x74ffad : 0x62f4ff;
  const grp = new THREE.Group(); grp.position.set(x, 0.95, z);
  const core = new THREE.Mesh(PICKUP_GEOS.core, this.pickupMats[type]); grp.add(core);
  const ring = new THREE.Mesh(PICKUP_GEOS.ring, this.pickupMats[type]); ring.rotation.x = Math.PI / 2; grp.add(ring);
  const sprMat = new THREE.SpriteMaterial({ map: this.glowTex, color: col, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glow = new THREE.Sprite(sprMat); glow.scale.set(2.4, 2.4, 1); grp.add(glow);
  grp.userData = { ring, glow, core };
  this.scene.add(grp); this.tempObjects.add(grp);
  return grp;
};
engine.animatePickups = function (pickups, time) {
  for (const u of pickups) {
    if (!u.group) continue;
    const blink = u.life < 3 ? 0.35 + 0.65 * Math.abs(Math.sin(time * 9)) : 1;
    u.group.position.set(u.x, 0.95 + Math.sin(time * 3 + u.seed) * 0.15, u.z);
    u.group.rotation.y = time * 1.7 + u.seed;
    u.group.userData.ring.rotation.z = time * 2.2;
    u.group.userData.glow.material.opacity = 0.55 * blink;
    u.group.visible = blink > 0.2 || (Math.sin(time * 9) > 0);
  }
};


engine.updateMenuCamera = function () {
  const t = this.menuT || 0, p = this.menuP, cam = this.camera;
  const a = 0.72 + Math.sin(t * 0.16) * 0.55, rr = 6.2;
  cam.position.set(p.x + Math.sin(a) * rr, 2.95 + Math.sin(t * 0.37) * 0.3, p.z + Math.cos(a) * rr);
  const dx = p.x - cam.position.x, dz = p.z - cam.position.z, l = Math.hypot(dx, dz) || 1;
  const rx = -dz / l, rz = dx / l;
  cam.lookAt(p.x - rx * 1.1, 1.45, p.z - rz * 1.1); cam.updateMatrixWorld();
  p.yaw = a - 0.3;
};

// ============================================================
// MAP + MODEL INTEGRATION (built by the map / model sub-agents)
// ============================================================
const MAP_COLORS = {
  STONE_D: 0x0a1112, STONE: 0x14201e, STONE_M: 0x1c2c28, STONE_L: 0x263b35, STONE_T: 0x325248, OBSIDIAN: 0x070b0d,
  GOLD: 0xc79b4c, GOLD_D: 0x8a6a33, BRONZE: 0xb07a3e, GLOW: 0x5cffb0, GLOW_HOT: 0xb4ffd8, GLOW_DIM: 0x2f9f70,
  BLUE: 0x52e0ff, RED: 0xff5a3c, BONE: 0xcdbb96, RUST: 0x7a4a2c, GREEN_DARK: 0x1f4a3c,
};

function makeMapContext(obstacles) {
  const parts = [], gparts = [], bparts = [];
  const ctx = {
    H: ARENA.half, PLAY: 31.5, C: MAP_COLORS,
    box: (s, p, c, r) => parts.push({ geo: P.box, s, p, c: c == null ? MAP_COLORS.STONE : c, r }),
    geo: (name, s, p, c, r) => parts.push({ geo: P[name] || P.box, s, p, c: c == null ? MAP_COLORS.STONE : c, r }),
    glow: (s, p, c, r, gn) => gparts.push({ geo: (gn && P[gn]) || P.box, s, p, c: c == null ? MAP_COLORS.GLOW : c, r }),
    beam: (s, p, c, r) => bparts.push({ geo: P.box, s, p, c: c == null ? 0x3fdd94 : c, r }),
    obstacle: (o) => { if (o) obstacles.push(o); },
    parts, gparts, bparts,
  };
  return ctx;
}

function buildEnvironment(E) {
  const scene = E.scene;
  const obstacles = [];

  // ---- floor: PBR atlas (slabs, sigils, processional lanes, puddles, inlays) ----
  const ft = createFloorTextures(THREE, E.renderer);
  const floorMat = new THREE.MeshStandardMaterial({
    map: ft.map, bumpMap: ft.bumpMap, bumpScale: 0.075, roughnessMap: ft.roughnessMap,
    roughness: 1.0, metalness: 0.34, color: 0xe6efea, envMapIntensity: 1.05,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(78, 78), floorMat);
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), new THREE.MeshStandardMaterial({ color: ATMOSPHERE.outerGround, roughness: 0.95, metalness: 0.05 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.22; scene.add(outer);

  // ---- map modules: centre core, north gate, guardians, perimeter walls, pylons, cover ----
  const ctx = makeMapContext(obstacles);
  buildMapCore(ctx);
  buildMapGate(ctx);
  buildMapGuardians(ctx);
  buildMapWalls(ctx);
  buildMapPylons(ctx);
  buildMapCover(ctx);

  const envMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66, metalness: 0.42, flatShading: true, envMapIntensity: 0.95, bumpMap: ARMOR_MAPS.bumpMap, bumpScale: 0.028 });
  scene.add(new THREE.Mesh(mergeParts(ctx.parts), envMat));
  scene.add(new THREE.Mesh(mergeParts(ctx.gparts), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
  const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  E.beams = new THREE.Mesh(mergeParts(ctx.bparts), beamMat); E.beams.renderOrder = 2; scene.add(E.beams);

  // ---- rotating sigil rings around the monolith ----
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x6dffb6, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  E.sigilA = new THREE.Mesh(new THREE.RingGeometry(10.6, 10.74, 96), ringMat);
  E.sigilA.rotation.x = -Math.PI / 2; E.sigilA.position.y = 0.04; scene.add(E.sigilA);
  E.sigilB = new THREE.Mesh(new THREE.RingGeometry(7.1, 7.2, 6), ringMat.clone());
  E.sigilB.rotation.x = -Math.PI / 2; E.sigilB.position.y = 0.045; scene.add(E.sigilB);

  ARENA.obstacles = obstacles; E.obstacles = obstacles;

  // ---- sky dome: deep space, nebula, pale moon ----
  scene.add(createSky(THREE));

  // ---- floating dust ----
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) { dustPos[i * 3] = rand(-37, 37); dustPos[i * 3 + 1] = rand(0.5, 14); dustPos[i * 3 + 2] = rand(-37, 37); }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  E.dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x86ffbe, size: 0.08, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(E.dust);
}

function buildLights(E) {
  const rig = createLightRig(THREE, E.scene);
  E.hemi = rig.hemi; E.sun = rig.key; E.rim = rig.rim; E.playerLight = rig.playerLight; E.bossLight = rig.bossLight; E.flashLight = rig.flashLight; E.coreLights = rig.coreLights;
}

function setupEnvironmentMap(E) {
  const tex = createEnvironmentTexture(THREE);
  const pmrem = new THREE.PMREMGenerator(E.renderer);
  const rt = pmrem.fromEquirectangular(tex);
  E.scene.environment = rt.texture; E.scene.environmentIntensity = ATMOSPHERE.envIntensity;
  tex.dispose(); pmrem.dispose();
}

const ENEMY_MODEL_BUILDERS = { cultist: buildCultistModel, hound: buildHoundModel, gunner: buildGunnerModel, brute: buildBruteModel, sorcerer: buildSorcererModel };
function buildEnemyGeo(type) {
  const raw = ENEMY_MODEL_BUILDERS[type](P);
  return { body: mergeParts(raw.body), glow: mergeParts(raw.glow) };
}

function buildOverlord(E) {
  E.overlord = buildOverlordModel({ THREE, P, SM, addMesh, createCape, E });
}

function buildBoss(E) {
  buildBossModel({ THREE, P, SM, addMesh, createCape, E });
}

engine.init = function (canvasEl, fxEl, opts = {}) {
  this.canvas = canvasEl; this.fx = fxEl; this.fxc = fxEl.getContext('2d');
  this.perf = !!(opts && opts.perf);
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: !this.perf, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.setClearColor(0x020607, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = ATMOSPHERE.exposure;
  renderer.shadowMap.enabled = false; // blob contact shadows + baked floor glow: no shadow pass
  this.renderer = renderer; this.maxPixels = this.perf ? 950000 : 2100000;
  this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x020607); this.scene.fog = new THREE.FogExp2(ATMOSPHERE.fogColor, ATMOSPHERE.fogDensity);
  if (!this.perf) setupEnvironmentMap(this); // performance mode skips reflections
  this.camera = new THREE.PerspectiveCamera(68, 1, 0.12, 190);
  this.glowTex = makeGlowTexture();
  this.rings = []; this.lightning = []; this.slashes = []; this.tempObjects = new Set(); this.fov = 68;
  buildLights(this);
  buildEnvironment(this);
  initParticles(this);
  initPools(this);
  initInstancing(this);
  initProjectileMeshes(this);
  initPickups(this);
  initScarabs(this);
  buildOverlord(this);
  buildBoss(this);
  this.menuP = { x: 0, z: 10, yaw: 0.65, moving: false, visMove: 0.06, runPhase: 0, overdrive: false, dash: null, invuln: 0, recoil: 0, muzzleFlash: 0 };
  this.resize(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, 1.5));
};

engine.resize = function (w, h, dpr) {
  this.vw = w; this.vh = h;
  // Pixel budget: never render more than ~2.1M pixels, whatever the screen size or DPR.
  const cap = Math.sqrt((this.maxPixels || 2100000) / Math.max(1, w * h));
  const rdpr = Math.max(0.35, Math.min(dpr, cap));
  this.vdpr = rdpr; this.renderPixelRatio = rdpr;
  this.renderer.setPixelRatio(rdpr); this.renderer.setSize(w, h, false);
  this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  // The FX overlay (reticle + numbers) stays light: DPR capped at 1.15.
  const fxd = Math.min(window.devicePixelRatio || 1, 1.15);
  const fw = Math.max(1, Math.round(w * fxd)), fh = Math.max(1, Math.round(h * fxd));
  this.fx.width = fw; this.fx.height = fh; this.fxDpr = fw / w;
  this.particles && (this.points.material.uniforms.uScale.value = (fh) / (2 * Math.tan(this.fov * Math.PI / 360)));
};

engine.updateEffects = function (dt, time) {
  this.updateParticles(dt);
  // rings
  let rn = 0;
  for (let i = 0; i < this.rings.length; i++) {
    const r = this.rings[i];
    if (r.delay > 0) { r.delay -= dt; if (r.delay <= 0) r.mesh.visible = true; this.rings[rn++] = r; continue; }
    r.t += dt; const k = clamp(r.t / r.life, 0, 1);
    r.mesh.scale.setScalar(Math.max(0.01, easeOut(k) * r.maxR));
    r.mat.opacity = (1 - k) * 0.8;
    if (r.t >= r.life) { this.scene.remove(r.mesh); this.tempObjects.delete(r.mesh); r.mat.dispose(); }
    else this.rings[rn++] = r;
  }
  this.rings.length = rn;
  // lightning
  let ln = 0;
  for (let i = 0; i < this.lightning.length; i++) {
    const l = this.lightning[i]; l.life -= dt;
    l.mat.opacity = clamp(l.life / l.maxLife, 0, 1);
    if (l.life <= 0) { this.scene.remove(l.line); this.tempObjects.delete(l.line); l.line.geometry.dispose(); l.mat.dispose(); }
    else this.lightning[ln++] = l;
  }
  this.lightning.length = ln;
  // light decay
  if (this.flashLight.intensity > 0.2) this.flashLight.intensity *= Math.exp(-9 * dt); else this.flashLight.intensity = 0;
  // sword slash arcs
  let sn = 0;
  for (let i = 0; i < this.slashes.length; i++) {
    const s = this.slashes[i]; s.life -= dt;
    const k = 1 - clamp(s.life / s.maxLife, 0, 1), sc = 0.82 + 0.22 * easeOut(k);
    s.grp.scale.set(sc, 1, sc); s.grp.position.y = 1.05 - k * 0.35;
    const op = (1 - k) * (1 - k) * 0.9; for (const m of s.mats) m.opacity = op;
    if (s.life <= 0) { this.scene.remove(s.grp); this.tempObjects.delete(s.grp); for (const m of s.mats) m.dispose(); for (const g of s.geos) g.dispose(); }
    else this.slashes[sn++] = s;
  }
  this.slashes.length = sn;
  // Canoptek scarabs circling the tomb + pulsing energy beams
  if (this.scarabMesh) {
    const d = this.scarabDummy || (this.scarabDummy = new THREE.Object3D());
    for (let i = 0; i < this.scarabData.length; i++) {
      const s = this.scarabData[i]; s.a += s.sp * dt;
      const rr = s.r + Math.sin(time * 0.7 + s.ph) * 1.2;
      d.position.set(Math.cos(s.a) * rr, s.y + Math.sin(time * 2.2 + s.ph) * 0.35, Math.sin(s.a) * rr);
      d.rotation.set(0, -s.a + (s.sp > 0 ? Math.PI : 0), Math.sin(time * 5 + s.ph) * 0.3);
      d.scale.set(0.09 * s.s, 0.06 * s.s, 0.22 * s.s); d.updateMatrix(); this.scarabMesh.setMatrixAt(i, d.matrix);
    }
    this.scarabMesh.instanceMatrix.needsUpdate = true;
  }
  if (this.beams) this.beams.material.opacity = 0.2 + 0.08 * Math.sin(time * 2.2);
  // ambient motion
  if (this.dust) this.dust.rotation.y = time * 0.012;
  if (this.sigilA) this.sigilA.rotation.z = time * 0.09;
  if (this.sigilB) this.sigilB.rotation.z = -time * 0.15;
};

engine.clearEffects = function () {
  for (const s of this.slashes) { for (const m of s.mats) m.dispose(); for (const g of s.geos) g.dispose(); }
  this.slashes.length = 0;
  for (const o of this.tempObjects) this.scene.remove(o);
  this.tempObjects.clear();
  this.rings.length = 0; this.lightning.length = 0; this.particles.length = 0;
  if (this.points) this.points.geometry.setDrawRange(0, 0);
  for (const grp of this.portalPool) { grp.userData.inUse = false; grp.visible = false; }
  for (const m of this.telePool) m.visible = false;
  this.novaRing.visible = false;
  this.hideAllEnemyInstances();
  if (this.boss) this.boss.root.visible = false;
  this.bossLight.intensity = 0; this.flashLight.intensity = 0;
  this.eBulletMesh.count = 0; this.gaussMesh.count = 0;
};

engine.render = function () { this.renderer.render(this.scene, this.camera); };





