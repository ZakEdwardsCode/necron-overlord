// map/textures.js — procedural PBR texture factories for the Necron tomb arena.
//
//   createFloorTextures(THREE, renderer) -> { map, bumpMap, roughnessMap }
//       One 1024 px atlas for the whole 78 m x 78 m arena floor (UV 0..1, canvas centre = world origin,
//       canvas x -> +X, canvas top -> -Z). 13.13 px per metre.
//   createArmorMaps(THREE) -> { bumpMap, roughnessMap }
//       512 px seamlessly tileable micro-detail for living metal (repeat 2x2).
//
// All maps are drawn once on canvases at load. No external assets, no shadowBlur, deterministic seeds.

const TAU = Math.PI * 2;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h === undefined ? w : h;
  return c;
}

function rgb(r, g, b, a) {
  return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a + ')';
}

// ============================================================
// FLOOR ATLAS
// ============================================================
export function createFloorTextures(THREE, renderer) {
  const N = 1024, C = N / 2;
  const rng = mulberry32(0x70B3A7);
  const cA = makeCanvas(N), cB = makeCanvas(N), cR = makeCanvas(N);
  const A = cA.getContext('2d'), B = cB.getContext('2d'), R = cR.getContext('2d');

  // ---------- 0. base fills ----------
  A.fillStyle = '#0b1513'; A.fillRect(0, 0, N, N);
  B.fillStyle = '#808080'; B.fillRect(0, 0, N, N);
  R.fillStyle = '#b0b0b0'; R.fillRect(0, 0, N, N);

  // ---------- 1. slab field: 32 x 32 slabs, 32 px = 2.44 m each ----------
  const T = 32, NT = N / T;
  for (let ty = 0; ty < NT; ty++) {
    for (let tx = 0; tx < NT; tx++) {
      const x = tx * T, y = ty * T;
      const kind = rng(), v = rng();
      let r, g, b, metal = false;
      if (kind < 0.16) { metal = true; const k = 25 + v * 13; r = k * 0.82; g = k * 1.20; b = k * 1.10; }
      else if (kind < 0.38) { const k = 30 + v * 14; r = k * 0.76; g = k * 1.04; b = k * 0.93; }
      else { const k = 18 + v * 12; r = k * 0.78; g = k * 1.02; b = k * 0.93; }
      // albedo slab
      A.fillStyle = rgb(r, g, b, 1);
      A.fillRect(x + 1.5, y + 1.5, T - 3, T - 3);
      A.fillStyle = 'rgba(170,235,210,0.07)'; A.fillRect(x + 1.5, y + 1.5, T - 3, 1.4); A.fillRect(x + 1.5, y + 1.5, 1.4, T - 3);
      A.fillStyle = 'rgba(0,0,0,0.30)'; A.fillRect(x + 1.5, y + T - 3.1, T - 3, 1.6); A.fillRect(x + T - 3.1, y + 1.5, 1.6, T - 3);
      A.fillStyle = 'rgba(2,6,5,0.85)'; A.fillRect(x, y, T, 1.5); A.fillRect(x, y, 1.5, T);
      // speckle
      const sp = 4 + ((rng() * 5) | 0);
      for (let k = 0; k < sp; k++) {
        const px = x + 3 + rng() * (T - 6), py = y + 3 + rng() * (T - 6);
        A.fillStyle = rng() < 0.5 ? 'rgba(170,235,205,0.07)' : 'rgba(0,0,0,0.22)';
        A.fillRect(px, py, 1 + rng() * 2.4, 1 + rng() * 1.6);
      }
      if (metal) {
        A.strokeStyle = rng() < 0.5 ? 'rgba(160,230,205,0.06)' : 'rgba(0,0,0,0.14)'; A.lineWidth = 0.8;
        for (let k = 0; k < 5; k++) {
          const ly = y + 4 + rng() * (T - 8);
          A.beginPath(); A.moveTo(x + 3, ly); A.lineTo(x + T - 3, ly + (rng() - 0.5) * 2); A.stroke();
        }
        A.fillStyle = 'rgba(205,240,222,0.22)';
        for (const c of [[5, 5], [T - 5, 5], [5, T - 5], [T - 5, T - 5]]) {
          A.beginPath(); A.arc(x + c[0], y + c[1], 1.1, 0, TAU); A.fill();
        }
      }
      // small crack on some slabs
      if (rng() < 0.17) {
        let px = x + 4 + rng() * (T - 8), py = y + 2 + rng() * 6;
        A.strokeStyle = 'rgba(2,5,5,0.62)'; A.lineWidth = 0.7 + rng() * 0.7;
        A.beginPath(); A.moveTo(px, py);
        for (let k = 0; k < 4; k++) { px += (rng() - 0.5) * 9; py += 3 + rng() * 5; A.lineTo(px, py); }
        A.stroke();
      }
      // chipped corner
      if (rng() < 0.07) {
        A.fillStyle = 'rgba(0,0,0,0.32)';
        A.beginPath(); A.moveTo(x + 1.5, y + 1.5); A.lineTo(x + 8 + rng() * 5, y + 1.5); A.lineTo(x + 1.5, y + 8 + rng() * 5); A.closePath(); A.fill();
      }
      // bump slab
      const bv = 112 + ((rng() * 26) | 0) - 13;
      B.fillStyle = rgb(bv, bv, bv, 1); B.fillRect(x + 2, y + 2, T - 4, T - 4);
      B.fillStyle = 'rgba(255,255,255,0.22)'; B.fillRect(x + 2, y + 2, T - 4, 1.6); B.fillRect(x + 2, y + 2, 1.6, T - 4);
      B.fillStyle = 'rgba(0,0,0,0.38)'; B.fillRect(x + 2, y + T - 3.6, T - 4, 1.6); B.fillRect(x + T - 3.6, y + 2, 1.6, T - 4);
      B.fillStyle = 'rgb(34,34,34)'; B.fillRect(x, y, T, 2); B.fillRect(x, y, 2, T);
      // roughness slab (lighter = rougher)
      const rv = metal ? 118 + ((rng() * 24) | 0) : 150 + ((rng() * 46) | 0);
      R.fillStyle = rgb(rv, rv, rv, 1); R.fillRect(x + 1.5, y + 1.5, T - 3, T - 3);
      R.fillStyle = 'rgba(225,225,225,0.85)'; R.fillRect(x, y, T, 1.5); R.fillRect(x, y, 1.5, T);
    }
  }

  // master seams every 4 slabs (9.75 m) with a hint of gold
  for (let k = 1; k < 8; k++) {
    const p = k * 128;
    A.fillStyle = 'rgba(1,4,3,0.78)'; A.fillRect(p - 1.4, 0, 2.8, N); A.fillRect(0, p - 1.4, N, 2.8);
    A.fillStyle = 'rgba(199,155,76,0.13)'; A.fillRect(p + 2, 0, 1, N); A.fillRect(0, p + 2, N, 1);
    B.fillStyle = 'rgb(24,24,24)'; B.fillRect(p - 1.6, 0, 3.2, N); B.fillRect(0, p - 1.6, N, 3.2);
    R.fillStyle = 'rgb(226,226,226)'; R.fillRect(p - 1.6, 0, 3.2, N); R.fillRect(0, p - 1.6, N, 3.2);
  }

  // soft green glow of the tomb heart
  let cg = A.createRadialGradient(C, C, 20, C, C, 380);
  cg.addColorStop(0, 'rgba(70,225,155,0.12)'); cg.addColorStop(0.55, 'rgba(50,170,120,0.05)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
  A.fillStyle = cg; A.fillRect(0, 0, N, N);

  // ---------- inlay stroke helper: glowing/enamelled line on albedo, carved groove on bump, polished on roughness ----------
  const inlay = (build, w, a, grgb) => {
    const col = grgb || '110,255,180';
    A.lineJoin = 'round'; A.lineCap = 'round';
    A.beginPath(); build(A); A.strokeStyle = 'rgba(' + col + ',' + (a * 0.16).toFixed(3) + ')'; A.lineWidth = w * 3.4; A.stroke();
    A.beginPath(); build(A); A.strokeStyle = 'rgba(' + col + ',' + a + ')'; A.lineWidth = w; A.stroke();
    B.lineJoin = 'round'; B.lineCap = 'round';
    B.beginPath(); build(B); B.strokeStyle = 'rgba(38,38,38,0.9)'; B.lineWidth = Math.max(1.2, w + 0.4); B.stroke();
    B.beginPath(); build(B); B.strokeStyle = 'rgba(205,205,205,0.20)'; B.lineWidth = 0.9; B.stroke();
    R.lineJoin = 'round'; R.lineCap = 'round';
    R.beginPath(); build(R); R.strokeStyle = 'rgba(48,48,48,0.92)'; R.lineWidth = Math.max(1.3, w + 0.6); R.stroke();
  };
  const gold = (build, w, a) => inlay(build, w, a, '218,172,88');

  // ---------- 2. processional lanes (4 cardinal directions, full length) ----------
  const LANE = 29; // half width in px (2.2 m -> 4.4 m wide lane)
  A.fillStyle = 'rgba(6,13,12,0.42)'; A.fillRect(C - LANE, 0, LANE * 2, N); A.fillRect(0, C - LANE, N, LANE * 2);
  R.fillStyle = 'rgba(88,88,88,0.42)'; R.fillRect(C - LANE, 0, LANE * 2, N); R.fillRect(0, C - LANE, N, LANE * 2);
  B.fillStyle = 'rgba(112,112,112,0.28)'; B.fillRect(C - LANE, 0, LANE * 2, N); B.fillRect(0, C - LANE, N, LANE * 2);
  for (const s of [-1, 1]) {
    gold((c) => { c.moveTo(C + s * LANE, 0); c.lineTo(C + s * LANE, N); }, 2.2, 0.5);
    gold((c) => { c.moveTo(C + s * (LANE - 6), 0); c.lineTo(C + s * (LANE - 6), N); }, 1.0, 0.34);
    gold((c) => { c.moveTo(0, C + s * LANE); c.lineTo(N, C + s * LANE); }, 2.2, 0.5);
    gold((c) => { c.moveTo(0, C + s * (LANE - 6)); c.lineTo(N, C + s * (LANE - 6)); }, 1.0, 0.34);
  }
  // dashed centre guide lines outside the sigil
  const dashLine = (x0, y0, x1, y1, step, on, w, a) => {
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    for (let d = 0; d < len; d += step) {
      const t0 = d / len, t1 = Math.min(1, (d + on) / len);
      inlay((c) => { c.moveTo(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0); c.lineTo(x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1); }, w, a);
    }
  };
  dashLine(C, 4, C, C - 360, 28, 15, 1.2, 0.32);
  dashLine(C, C + 360, C, N - 4, 28, 15, 1.2, 0.32);
  dashLine(4, C, C - 360, C, 28, 15, 1.2, 0.32);
  dashLine(C + 360, C, N - 4, C, 28, 15, 1.2, 0.32);
  // sleepers (cross bars) along the lanes
  for (let k = -7; k <= 7; k++) {
    if (Math.abs(k) < 4) continue;
    const p = C + k * 44;
    if (p < 30 || p > N - 30) continue;
    gold((c) => { c.moveTo(C - LANE + 6, p); c.lineTo(C + LANE - 6, p); }, 1.4, 0.22);
    gold((c) => { c.moveTo(p, C - LANE + 6); c.lineTo(p, C + LANE - 6); }, 1.4, 0.22);
  }
  // chevrons pointing outward along the lanes
  const chevron = (px, py, ang, size, w, a, col) => {
    inlay((c) => {
      c.save(); c.translate(px, py); c.rotate(ang);
      c.moveTo(size, 0); c.lineTo(0, -size * 0.72); c.moveTo(size, 0); c.lineTo(0, size * 0.72);
      c.moveTo(size * 0.42, 0); c.lineTo(-size * 0.58, -size * 0.72); c.moveTo(size * 0.42, 0); c.lineTo(-size * 0.58, size * 0.72);
      c.restore();
    }, w, a, col || '130,255,190');
  };
  for (const d of [356, 396]) {
    for (const s of [-1, 1]) {
      chevron(C + s * d, C, s > 0 ? 0 : Math.PI, 9, 1.8, 0.44);
      chevron(C, C + s * d, s > 0 ? Math.PI / 2 : -Math.PI / 2, 9, 1.8, 0.44);
    }
  }
  // secondary energy conduits on the diagonals
  for (let k = 0; k < 8; k++) {
    const a = Math.PI / 8 + k * Math.PI / 4, c0 = Math.cos(a), s0 = Math.sin(a);
    const r0 = 352, r1 = 418;
    inlay((c) => { c.moveTo(C + c0 * r0, C + s0 * r0); c.lineTo(C + c0 * r1, C + s0 * r1); }, 4.2, 0.26, '40,190,130');
    inlay((c) => { c.moveTo(C + c0 * r0, C + s0 * r0); c.lineTo(C + c0 * r1, C + s0 * r1); }, 1.2, 0.4);
    inlay((c) => { c.moveTo(C + c0 * r1 + 6, C + s0 * r1); c.arc(C + c0 * r1, C + s0 * r1, 6, 0, TAU); }, 1.6, 0.5);
  }

  // ---------- 3. central sigil (radius up to 346 px = 26.3 m) ----------
  const circ = (r) => (c) => { c.moveTo(C + r, C); c.arc(C, C, r, 0, TAU); };
  const circAt = (mx, my, r) => (c) => { c.moveTo(mx + r, my); c.arc(mx, my, r, 0, TAU); };
  const arena = (n, r, rot) => (c) => {
    for (let i = 0; i <= n; i++) {
      const a = (rot || 0) + i * TAU / n, px = C + Math.cos(a) * r, py = C + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
  };
  const starPath = (n, step, r, rot) => (c) => {
    for (let i = 0; i <= n; i++) {
      const a = (rot || 0) + ((i * step) % n) * TAU / n, px = C + Math.cos(a) * r, py = C + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
  };
  const arcRun = (r, count, span, rot, w, a, col) => inlay((c) => {
    for (let k = 0; k < count; k++) {
      const a0 = rot + k * TAU / count;
      c.moveTo(C + Math.cos(a0) * r, C + Math.sin(a0) * r);
      c.arc(C, C, r, a0, a0 + span);
    }
  }, w, a, col);
  const ankh = (px, py, sc, rot) => (c) => {
    c.save(); c.translate(px, py); c.rotate(rot || 0); c.scale(sc, sc);
    c.moveTo(0, 22); c.lineTo(0, -2); c.moveTo(8, -4); c.arc(0, -4, 8, 0, TAU); c.moveTo(-12, 4); c.lineTo(12, 4);
    c.restore();
  };

  // rings (from outside in)
  gold(circ(346), 2.4, 0.5);
  inlay(circ(340), 1.2, 0.35);
  inlay(circ(318), 4.6, 0.42);
  inlay(circ(296), 1.4, 0.32);
  gold(circ(270), 1.6, 0.42);
  inlay(circ(248), 2.2, 0.42);
  inlay(circ(224), 4.2, 0.5);
  inlay(circ(191), 3.2, 0.5);       // small rune circle ~14.5 m
  gold(circ(170), 1.4, 0.4);
  inlay(circ(148), 3.4, 0.5);       // small rune circle ~11.3 m
  inlay(circ(118), 1.4, 0.34);
  inlay(circ(86), 4.0, 0.56);
  inlay(circ(54), 1.6, 0.45);
  inlay(circ(30), 2.8, 0.62);

  // 72 radial ticks between r=320 and r=340
  for (let i = 0; i < 72; i++) {
    const a = i * TAU / 72, long = i % 6 === 0, g = i % 3 === 0;
    const r0 = long ? 320 : 327, r1 = long ? 338 : 334;
    inlay((c) => { c.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); c.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); },
      long ? 2.2 : 1.2, long ? 0.55 : 0.36, g ? '218,172,88' : '110,255,180');
  }
  // rune ticks on the 11 m circle
  for (let i = 0; i < 36; i++) {
    const a = i * TAU / 36, r1 = i % 3 === 0 ? 166 : 160;
    inlay((c) => { c.moveTo(C + Math.cos(a) * 152, C + Math.sin(a) * 152); c.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); },
      i % 3 === 0 ? 1.8 : 1.1, i % 3 === 0 ? 0.46 : 0.34, i % 3 === 0 ? '218,172,88' : '110,255,180');
  }

  // broken glyph arcs
  arcRun(262, 8, 0.42, 0.15, 3.2, 0.42);
  arcRun(236, 8, 0.42, 0.15 + TAU / 16, 1.4, 0.35, '218,172,88');
  arcRun(206, 12, 0.24, 0.1, 2.4, 0.4);
  arcRun(132, 16, 0.2, 0.05, 1.6, 0.4, '218,172,88');

  // geometric stars / polygons
  inlay(starPath(8, 3, 318, Math.PI / 8), 1.6, 0.34);
  inlay(arena(6, 248, Math.PI / 6), 1.6, 0.36);
  inlay(arena(3, 318, -Math.PI / 2), 1.4, 0.3, '218,172,88');
  inlay(arena(3, 318, Math.PI / 2), 1.4, 0.3, '218,172,88');
  inlay(arena(4, 191, 0), 1.6, 0.4);
  inlay(arena(4, 148, Math.PI / 4), 1.4, 0.36);
  inlay(arena(8, 86, Math.PI / 8), 1.4, 0.4);

  // 16-point compass rose (kite shapes)
  for (let k = 0; k < 16; k++) {
    const a = k * TAU / 16, major = k % 2 === 0, tip = major ? 336 : 307, half = TAU / 64;
    const baseR = major ? 224 : 248, inner = baseR - 26;
    inlay((c) => {
      c.moveTo(C + Math.cos(a) * tip, C + Math.sin(a) * tip);
      c.lineTo(C + Math.cos(a - half) * baseR, C + Math.sin(a - half) * baseR);
      c.lineTo(C + Math.cos(a) * inner, C + Math.sin(a) * inner);
      c.lineTo(C + Math.cos(a + half) * baseR, C + Math.sin(a + half) * baseR);
      c.closePath();
    }, major ? 2.0 : 1.2, major ? 0.42 : 0.3, major ? '110,255,180' : '218,172,88');
  }

  // 8 ankhs around the inner ring (facing outward)
  for (let k = 0; k < 8; k++) {
    const a = k * TAU / 8 + Math.PI / 8;
    inlay(ankh(C + Math.cos(a) * 206, C + Math.sin(a) * 206, 1.65, a + Math.PI / 2), 2.0, 0.52);
  }

  // 4 diagonal medallions (~23.6 m out)
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + k * Math.PI / 2, mx = C + Math.cos(a) * 310, my = C + Math.sin(a) * 310;
    gold(circAt(mx, my, 44), 1.8, 0.48);
    inlay(circAt(mx, my, 34), 1.4, 0.4);
    inlay((c) => {
      for (let i = 0; i <= 6; i++) {
        const b = i * TAU / 6 + Math.PI / 6, px = mx + Math.cos(b) * 34, py = my + Math.sin(b) * 34;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
    }, 1.2, 0.36);
    inlay(ankh(mx, my - 2, 1.2, 0), 1.8, 0.5);
  }

  // central dynastic ankh (double stroke = hot core)
  inlay(ankh(C, C - 6, 4.0, 0), 4.2, 0.85);
  inlay(ankh(C, C - 6, 4.0, 0), 1.6, 0.95, '235,255,245');

  // border ring at the wall base (playable edge ~31.5 m = 414 px)
  gold(circ(420), 2.2, 0.34);
  inlay(circ(430), 5, 0.24, '40,190,130');

  // ---------- 4. ageing: grime scuffs and scratches over the inlays ----------
  for (let i = 0; i < 90; i++) {
    const a = rng() * TAU, rad = 60 + rng() * 390, px = C + Math.cos(a) * rad, py = C + Math.sin(a) * rad, rr = 4 + rng() * 16;
    A.fillStyle = 'rgba(5,10,9,' + (0.10 + rng() * 0.16).toFixed(3) + ')';
    A.beginPath(); A.ellipse(px, py, rr, rr * (0.5 + rng() * 0.6), rng() * TAU, 0, TAU); A.fill();
  }
  for (let i = 0; i < 80; i++) {
    const px = rng() * N, py = rng() * N, a = rng() * TAU, l = 12 + rng() * 46;
    A.strokeStyle = 'rgba(190,225,210,0.05)'; A.lineWidth = 0.8;
    A.beginPath(); A.moveTo(px, py); A.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); A.stroke();
  }

  // ---------- 5. large cracks ----------
  for (let i = 0; i < 14; i++) {
    let px = 60 + rng() * (N - 120), py = 60 + rng() * (N - 120), a = rng() * TAU;
    const pts = [[px, py]];
    const n = 7 + ((rng() * 8) | 0);
    for (let k = 0; k < n; k++) {
      a += (rng() - 0.5) * 1.1; px += Math.cos(a) * (12 + rng() * 20); py += Math.sin(a) * (12 + rng() * 20);
      pts.push([px, py]);
    }
    const trace = (c) => { pts.forEach((p, idx) => { if (idx === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); }); };
    A.strokeStyle = 'rgba(2,5,5,0.62)'; A.lineWidth = 1.1 + rng() * 0.9; A.beginPath(); trace(A); A.stroke();
    A.strokeStyle = 'rgba(170,215,195,0.05)'; A.lineWidth = 0.8; A.beginPath(); A.save(); A.translate(1, 1); trace(A); A.restore(); A.stroke();
    B.strokeStyle = 'rgba(22,22,22,0.85)'; B.lineWidth = 1.6; B.beginPath(); trace(B); B.stroke();
    R.strokeStyle = 'rgba(235,235,235,0.6)'; R.lineWidth = 1.5; R.beginPath(); trace(R); R.stroke();
  }

  // ---------- 6. wet puddles (dark, glossy = low roughness) ----------
  for (let i = 0; i < 13; i++) {
    const a = rng() * TAU, rad = 130 + rng() * 280, px = C + Math.cos(a) * rad, py = C + Math.sin(a) * rad;
    const blobs = 2 + ((rng() * 3) | 0);
    for (let k = 0; k < blobs; k++) {
      const ox = px + (rng() - 0.5) * 42, oy = py + (rng() - 0.5) * 26, rx = 16 + rng() * 26, ry = rx * (0.42 + rng() * 0.28), rot = rng() * TAU;
      A.fillStyle = 'rgba(5,13,13,0.50)'; A.beginPath(); A.ellipse(ox, oy, rx, ry, rot, 0, TAU); A.fill();
      const hl = A.createRadialGradient(ox - rx * 0.25, oy - ry * 0.3, 1, ox, oy, rx);
      hl.addColorStop(0, 'rgba(120,205,170,0.16)'); hl.addColorStop(0.6, 'rgba(40,110,95,0.05)'); hl.addColorStop(1, 'rgba(0,0,0,0)');
      A.fillStyle = hl; A.beginPath(); A.ellipse(ox, oy, rx, ry, rot, 0, TAU); A.fill();
      A.strokeStyle = 'rgba(150,220,190,0.10)'; A.lineWidth = 1; A.beginPath(); A.ellipse(ox, oy, rx, ry, rot, 0, TAU); A.stroke();
      B.fillStyle = 'rgb(128,128,128)'; B.beginPath(); B.ellipse(ox, oy, rx * 0.92, ry * 0.92, rot, 0, TAU); B.fill();
      R.fillStyle = 'rgba(30,30,30,0.88)'; R.beginPath(); R.ellipse(ox, oy, rx, ry, rot, 0, TAU); R.fill();
    }
  }

  // ---------- 7. dust / sand drifts (mostly near the walls) ----------
  for (let i = 0; i < 26; i++) {
    let px, py;
    if (rng() < 0.65) {
      const side = (rng() * 4) | 0, t = 60 + rng() * (N - 120), d = 40 + rng() * 150;
      px = side === 0 ? d : side === 1 ? N - d : t;
      py = side === 2 ? d : side === 3 ? N - d : t;
    } else { px = 80 + rng() * (N - 160); py = 80 + rng() * (N - 160); }
    const rr = 34 + rng() * 70, da = (0.07 + rng() * 0.06).toFixed(3);
    const g = A.createRadialGradient(px, py, 0, px, py, rr);
    g.addColorStop(0, 'rgba(150,140,108,' + da + ')'); g.addColorStop(1, 'rgba(150,140,108,0)');
    A.fillStyle = g; A.fillRect(px - rr, py - rr, rr * 2, rr * 2);
    const gr = R.createRadialGradient(px, py, 0, px, py, rr);
    gr.addColorStop(0, 'rgba(235,235,235,0.35)'); gr.addColorStop(1, 'rgba(235,235,235,0)');
    R.fillStyle = gr; R.fillRect(px - rr, py - rr, rr * 2, rr * 2);
  }

  // ---------- 8. wall-base shadow + edge vignette ----------
  A.strokeStyle = 'rgba(0,0,0,0.34)'; A.lineWidth = 16; A.beginPath(); A.moveTo(C + 426, C); A.arc(C, C, 426, 0, TAU); A.stroke();
  const vg = A.createRadialGradient(C, C, 300, C, C, 740);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.72, 'rgba(0,0,0,0.16)'); vg.addColorStop(1, 'rgba(0,0,0,0.46)');
  A.fillStyle = vg; A.fillRect(0, 0, N, N);

  // ---------- textures ----------
  const aniso = Math.min(8, (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 4);
  const mk = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = aniso;
    t.needsUpdate = true;
    return t;
  };
  return { map: mk(cA, true), bumpMap: mk(cB, false), roughnessMap: mk(cR, false) };
}

// ============================================================
// LIVING-METAL ARMOUR MICRO DETAIL (tileable 512 px)
// ============================================================
export function createArmorMaps(THREE) {
  const N = 512;
  const rng = mulberry32(0xA77051);
  const cB = makeCanvas(N), cR = makeCanvas(N);
  const B = cB.getContext('2d'), R = cR.getContext('2d');

  B.fillStyle = '#808080'; B.fillRect(0, 0, N, N);
  R.fillStyle = '#9a9a9a'; R.fillRect(0, 0, N, N);

  // Draws the same element at wrapped copies so the texture tiles seamlessly.
  const wrap = (px, py, margin, fn) => {
    for (let dx = -N; dx <= N; dx += N) {
      for (let dy = -N; dy <= N; dy += N) {
        const x = px + dx, y = py + dy;
        if (x > -margin && x < N + margin && y > -margin && y < N + margin) fn(x, y);
      }
    }
  };

  // 1) soft mottling
  for (let i = 0; i < 46; i++) {
    const px = rng() * N, py = rng() * N, rr = 34 + rng() * 76, dark = rng() < 0.5;
    wrap(px, py, rr, (x, y) => {
      const gb = B.createRadialGradient(x, y, 0, x, y, rr);
      gb.addColorStop(0, dark ? 'rgba(0,0,0,0.055)' : 'rgba(255,255,255,0.055)'); gb.addColorStop(1, 'rgba(0,0,0,0)');
      B.fillStyle = gb; B.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      if (dark) {
        const gr = R.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        R.fillStyle = gr; R.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
    });
  }

  // 2) micro panel grid (64 px cells, seams at 32 + k*64 so the 512 edge wraps cleanly)
  for (let k = 0; k < 8; k++) {
    const p = k * 64 + 32;
    B.fillStyle = 'rgba(30,30,30,0.40)'; B.fillRect(p - 1, 0, 2, N); B.fillRect(0, p - 1, N, 2);
    B.fillStyle = 'rgba(225,225,225,0.14)'; B.fillRect(p + 1, 0, 1, N); B.fillRect(0, p + 1, N, 1);
    R.fillStyle = 'rgba(60,60,60,0.45)'; R.fillRect(p - 1.5, 0, 3, N); R.fillRect(0, p - 1.5, N, 3);
    R.fillStyle = 'rgba(230,230,230,0.13)'; R.fillRect(p - 5, 0, 4, N); R.fillRect(0, p - 5, N, 4);
  }
  // rivets at grid crossings
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      const px = gx * 64 + 32, py = gy * 64 + 32;
      B.fillStyle = 'rgba(15,15,15,0.55)'; B.beginPath(); B.arc(px, py, 3.2, 0, TAU); B.fill();
      B.fillStyle = 'rgba(215,225,220,0.42)'; B.beginPath(); B.arc(px - 0.6, py - 0.7, 1.9, 0, TAU); B.fill();
      R.fillStyle = 'rgba(70,70,70,0.55)'; R.beginPath(); R.arc(px, py, 2.8, 0, TAU); R.fill();
    }
  }

  // 3) engraved circuit / hex motifs in some cells
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      const cx = gx * 64 + 32, cy = gy * 64 + 32;
      const kind = (gx * 5 + gy * 3) % 4;
      if (kind === 0) {
        const path = (c) => {
          for (let i = 0; i <= 6; i++) {
            const a = i * TAU / 6 + Math.PI / 6, x = cx + Math.cos(a) * 14, y = cy + Math.sin(a) * 14;
            if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
          }
        };
        B.beginPath(); path(B); B.strokeStyle = 'rgba(25,25,25,0.42)'; B.lineWidth = 1.8; B.stroke();
        B.beginPath(); path(B); B.strokeStyle = 'rgba(215,215,215,0.16)'; B.lineWidth = 0.9; B.stroke();
        R.beginPath(); path(R); R.strokeStyle = 'rgba(66,66,66,0.5)'; R.lineWidth = 2.2; R.stroke();
      } else if (kind === 1) {
        const path = (c) => {
          c.moveTo(cx - 16, cy - 8); c.lineTo(cx + 2, cy - 8); c.lineTo(cx + 10, cy); c.lineTo(cx + 10, cy + 14);
          c.moveTo(cx - 16, cy + 6); c.lineTo(cx - 6, cy + 6); c.lineTo(cx - 2, cy + 12);
        };
        B.beginPath(); path(B); B.strokeStyle = 'rgba(25,25,25,0.36)'; B.lineWidth = 1.6; B.stroke();
        B.beginPath(); path(B); B.strokeStyle = 'rgba(215,215,215,0.14)'; B.lineWidth = 0.8; B.stroke();
        R.beginPath(); path(R); R.strokeStyle = 'rgba(70,70,70,0.45)'; R.lineWidth = 2.0; R.stroke();
        for (const d of [[-16, -8], [10, 14], [-16, 6]]) {
          B.fillStyle = 'rgba(20,20,20,0.5)'; B.beginPath(); B.arc(cx + d[0], cy + d[1], 2.4, 0, TAU); B.fill();
          B.fillStyle = 'rgba(215,215,215,0.25)'; B.beginPath(); B.arc(cx + d[0] - 0.5, cy + d[1] - 0.5, 1.1, 0, TAU); B.fill();
        }
      } else if (kind === 2) {
        const path = (c) => {
          c.moveTo(cx - 12, cy - 9); c.lineTo(cx, cy); c.lineTo(cx - 12, cy + 9);
          c.moveTo(cx, cy - 9); c.lineTo(cx + 12, cy); c.lineTo(cx, cy + 9);
        };
        B.beginPath(); path(B); B.strokeStyle = 'rgba(25,25,25,0.32)'; B.lineWidth = 1.6; B.stroke();
        R.beginPath(); path(R); R.strokeStyle = 'rgba(72,72,72,0.42)'; R.lineWidth = 2.0; R.stroke();
      }
    }
  }

  // 4) brushed streaks (wrapped)
  for (let i = 0; i < 190; i++) {
    const px = rng() * N, py = rng() * N, ang = (rng() - 0.5) * 0.5 + (rng() < 0.3 ? Math.PI / 2 : 0);
    const l = 14 + rng() * 70, light = rng() < 0.5, lw = 0.6 + rng() * 0.6, rlw = 0.7 + rng() * 0.7;
    const tx = Math.cos(ang) * l, ty = Math.sin(ang) * l;
    wrap(px, py, 90, (x, y) => {
      B.strokeStyle = light ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'; B.lineWidth = lw;
      B.beginPath(); B.moveTo(x, y); B.lineTo(x + tx, y + ty); B.stroke();
      R.strokeStyle = light ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)'; R.lineWidth = rlw;
      R.beginPath(); R.moveTo(x, y); R.lineTo(x + tx, y + ty); R.stroke();
    });
  }

  // 5) scratches (bent strokes, wrapped)
  for (let i = 0; i < 100; i++) {
    const px = rng() * N, py = rng() * N, ang = rng() * TAU, l = 22 + rng() * 120, bend = (rng() - 0.5) * 0.7, lw = 0.7 + rng() * 1.1;
    const mx = px + Math.cos(ang) * l * 0.5, my = py + Math.sin(ang) * l * 0.5;
    const ex = px + Math.cos(ang + bend) * l, ey = py + Math.sin(ang + bend) * l;
    wrap(px, py, 180, (x, y) => {
      const ox = x - px, oy = y - py;
      B.strokeStyle = 'rgba(22,22,22,0.30)'; B.lineWidth = lw;
      B.beginPath(); B.moveTo(x, y); B.quadraticCurveTo(mx + ox, my + oy, ex + ox, ey + oy); B.stroke();
      B.strokeStyle = 'rgba(225,225,225,0.12)'; B.lineWidth = 0.7;
      B.beginPath(); B.moveTo(x + 0.8, y + 0.8); B.quadraticCurveTo(mx + ox + 0.8, my + oy + 0.8, ex + ox + 0.8, ey + oy + 0.8); B.stroke();
      R.strokeStyle = 'rgba(235,235,235,0.20)'; R.lineWidth = lw + 0.5;
      R.beginPath(); R.moveTo(x, y); R.quadraticCurveTo(mx + ox, my + oy, ex + ox, ey + oy); R.stroke();
    });
  }

  // 6) pitting
  for (let i = 0; i < 260; i++) {
    const px = rng() * N, py = rng() * N, rr = 0.7 + rng() * 2.2, rough = rng() < 0.6;
    wrap(px, py, 10, (x, y) => {
      B.fillStyle = 'rgba(20,20,20,0.42)'; B.beginPath(); B.arc(x, y, rr, 0, TAU); B.fill();
      B.fillStyle = 'rgba(225,225,225,0.18)'; B.beginPath(); B.arc(x - rr * 0.35, y - rr * 0.35, Math.max(0.5, rr * 0.5), 0, TAU); B.fill();
      R.fillStyle = rough ? 'rgba(245,245,245,0.30)' : 'rgba(40,40,40,0.30)'; R.beginPath(); R.arc(x, y, rr * 1.1, 0, TAU); R.fill();
    });
  }

  // 7) output
  const mk = (canvas) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  return { bumpMap: mk(cB), roughnessMap: mk(cR) };
}
