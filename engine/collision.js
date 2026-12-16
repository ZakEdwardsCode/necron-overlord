// engine/collision.js — robust 2D (XZ) collision for units, walls and shots. Pure JS, no imports.
//
// Obstacles: { x, z, hx, hz, h } boxes (centre + half extents + height in metres)
//        or  { circle: true, x, z, r, h } circles.
// Units keep |x|, |z| <= ARENA_WALL - radius (ARENA_WALL = inner face of the perimeter terrace).
// moveEntity() splits every move into <= 0.22 m sub-steps and resolves after each step, so a fast
// dash (24 m/s) or a charge can never jump ("phase") through even a thin wall.

export const ARENA_WALL = 31.9;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

// Push a unit out of all obstacles and keep it inside the arena wall. Mutates and returns ent.
export function resolveEntity(ent, radius, obs, wall = ARENA_WALL) {
  if (!ent) return ent;
  if (!Number.isFinite(ent.x)) ent.x = 0;
  if (!Number.isFinite(ent.z)) ent.z = 0;
  const r = (Number.isFinite(radius) && radius > 0) ? radius : 0.5;
  const list = obs || [];
  const lim = Math.max(0, wall - r);
  for (let pass = 0; pass < 3; pass++) {
    let hit = false;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (!o) continue;
      if (o.circle) {
        const dx = ent.x - o.x, dz = ent.z - o.z, rr = o.r + r;
        if (dx > rr || dx < -rr || dz > rr || dz < -rr) continue;
        const d2 = dx * dx + dz * dz;
        if (d2 >= rr * rr) continue;
        hit = true;
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2);
          ent.x = o.x + (dx / d) * rr;
          ent.z = o.z + (dz / d) * rr;
        } else {
          ent.x = o.x + rr; // exactly at the centre: push toward +X
        }
      } else {
        const minx = o.x - o.hx, maxx = o.x + o.hx, minz = o.z - o.hz, maxz = o.z + o.hz;
        if (ent.x < minx - r || ent.x > maxx + r || ent.z < minz - r || ent.z > maxz + r) continue;
        const cx = clamp(ent.x, minx, maxx), cz = clamp(ent.z, minz, maxz);
        const dx = ent.x - cx, dz = ent.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        hit = true;
        if (d2 > 1e-9) {
          // centre is outside the box: push away from the closest point on the box
          const d = Math.sqrt(d2);
          ent.x = cx + (dx / d) * r;
          ent.z = cz + (dz / d) * r;
        } else {
          // centre is inside the box: leave through the nearest face
          const left = ent.x - minx, right = maxx - ent.x, back = ent.z - minz, front = maxz - ent.z;
          const m = Math.min(left, right, back, front);
          if (m === left) ent.x = minx - r;
          else if (m === right) ent.x = maxx + r;
          else if (m === back) ent.z = minz - r;
          else ent.z = maxz + r;
        }
      }
    }
    ent.x = clamp(ent.x, -lim, lim);
    ent.z = clamp(ent.z, -lim, lim);
    if (!hit) break;
  }
  return ent;
}

// Swept, sub-stepped movement. Returns how far the unit actually travelled and whether it was blocked.
export function moveEntity(ent, dx, dz, radius, obs, wall = ARENA_WALL) {
  if (!Number.isFinite(ent.x)) ent.x = 0;
  if (!Number.isFinite(ent.z)) ent.z = 0;
  dx = Number.isFinite(dx) ? dx : 0;
  dz = Number.isFinite(dz) ? dz : 0;
  const ox = ent.x, oz = ent.z;
  const len = Math.hypot(dx, dz);
  if (len < 1e-9) {
    resolveEntity(ent, radius, obs, wall);
    return { moved: 0, blocked: false, x: ent.x, z: ent.z };
  }
  const steps = Math.min(64, Math.max(1, Math.ceil(len / 0.22)));
  const sx = dx / steps, sz = dz / steps;
  for (let i = 0; i < steps; i++) {
    ent.x += sx;
    ent.z += sz;
    resolveEntity(ent, radius, obs, wall);
  }
  const moved = Math.hypot(ent.x - ox, ent.z - oz);
  return { moved, blocked: moved < len * 0.5, x: ent.x, z: ent.z };
}

// True when a circle of radius r at (x,z) touches no obstacle and lies inside the arena wall.
export function clearAt(x, z, r, obs, wall = ARENA_WALL) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  const rad = (Number.isFinite(r) && r > 0) ? r : 0.5;
  const lim = wall - rad;
  if (Math.abs(x) > lim || Math.abs(z) > lim) return false;
  const list = obs || [];
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    if (!o) continue;
    if (o.circle) {
      const dx = x - o.x, dz = z - o.z, rr = o.r + rad;
      if (dx * dx + dz * dz < rr * rr) return false;
    } else {
      const cx = clamp(x, o.x - o.hx, o.x + o.hx), cz = clamp(z, o.z - o.hz, o.z + o.hz);
      const dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz < rad * rad) return false;
    }
  }
  return true;
}

// Segment (x1,z1)-(x2,z2) against a circle.
export function segmentCircle(x1, z1, x2, z2, cx, cz, r) {
  const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz;
  let t = l2 > 1e-12 ? ((cx - x1) * dx + (cz - z1) * dz) / l2 : 0;
  t = clamp(t, 0, 1);
  const px = x1 + dx * t, pz = z1 + dz * t, ex = cx - px, ez = cz - pz;
  return ex * ex + ez * ez <= r * r;
}

// Segment (x1,z1)-(x2,z2) against an axis-aligned box (slab method).
export function segmentBox(x1, z1, x2, z2, minx, minz, maxx, maxz) {
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dz = z2 - z1;
  if (Math.abs(dx) < 1e-9) {
    if (x1 < minx || x1 > maxx) return false;
  } else {
    let a = (minx - x1) / dx, b = (maxx - x1) / dx;
    if (a > b) { const t = a; a = b; b = t; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return false;
  }
  if (Math.abs(dz) < 1e-9) {
    if (z1 < minz || z1 > maxz) return false;
  } else {
    let a = (minz - z1) / dz, b = (maxz - z1) / dz;
    if (a > b) { const t = a; a = b; b = t; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return false;
  }
  return true;
}

// Shots stop at cover tall enough: obstacles with h >= minH. Low cover (sarcophagi) lets shots fly over.
export function segmentBlocked(x1, z1, x2, z2, pad, obs, minH = 1.25) {
  const p = Number.isFinite(pad) ? pad : 0;
  const list = obs || [];
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    if (!o || (o.h || 0) < minH) continue;
    if (o.circle) {
      if (segmentCircle(x1, z1, x2, z2, o.x, o.z, Math.max(0, o.r - 0.1 + p))) return true;
    } else if (segmentBox(x1, z1, x2, z2, o.x - o.hx - p, o.z - o.hz - p, o.x + o.hx + p, o.z + o.hz + p)) {
      return true;
    }
  }
  return false;
}
