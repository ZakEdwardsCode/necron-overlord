// engine/camera.js — over-the-shoulder aim + camera rig for the Necron Overlord game.
// Pure JS: no imports, no DOM. Works on plain objects and the passed camera instance.
//
// Conventions (same as game3d.js):
//   yaw = PI faces -Z (from the spawn at z=+16 toward the monolith at the origin).
//   forward = ( sin(yaw)*cos(pitch),  sin(pitch),  cos(yaw)*cos(pitch) )
//   right   = (-cos(yaw),            0,           sin(yaw)          )   // +X when facing -Z
//   pitch > 0 looks up. pitch < 0 looks down; PITCH_MIN = -1.18 rad (~68 deg) lets you
//   put the crosshair on the floor right at your feet.
//
// Camera model: a true orbit around a pivot at the player's right shoulder.
//   pivot    = (player.x + right.x*SHOULDER, PIVOT_Y, player.z + right.z*SHOULDER)
//   desired  = pivot - forward*DIST
//   camera.position = desired ; camera.lookAt(camera.position + forward*30)
// The screen centre (crosshair) therefore ALWAYS sits exactly on the forward ray, and the
// Overlord stands ~1.05 m left of the view axis. Only look() changes yaw/pitch (mouse move):
// the camera never turns on its own. No edge scroll, no reticle enemy snapping, no aim point
// forced to a fixed height.
// Looking up would push the camera through the floor, so the camera slides forward along the
// pivot->camera ray (aim direction unchanged). Obstacles and the arena wall shorten the
// camera distance the same way, so the view never goes inside a wall or pillar.
//
// Aiming: solveAim() casts the centre-screen ray. It picks the enemy whose vertical cylinder
// the ray really hits (nothing else), otherwise the floor point where the ray lands, otherwise
// a far point along the ray. Bullets fly from the muzzle toward (tx, tz).

export const CAM = {
  FOV: 68,            // suggested camera field of view (deg)
  DIST: 6.8,          // orbit distance behind the shoulder pivot (m)
  SHOULDER: 1.05,     // pivot offset to the right of the player (m)
  PIVOT_Y: 1.55,      // pivot height (m)
  PITCH_MIN: -1.18,   // look down limit (rad) — floor at your feet
  PITCH_MAX: 0.55,    // look up limit (rad)
  SENS: 0.0023,       // radians per mouse pixel
  MIN_CAM_Y: 0.55,    // camera never goes below this height (m)
  FAR: 46,            // max aim / ray pick range (m)
  WALL: 31.9,         // inner face of the perimeter wall (m)
  MIN_DIST: 1.3,      // closest the camera may slide toward the pivot (m)
  CAM_PAD: 0.35,      // extra vertical clearance over obstacle tops (m)
};

const MAX_STEP_PX = 160; // per mouse event
const MAX_DT = 0.1;
const AIM_MIN_FLOOR_DIST = 2.0; // floor aim point stays ahead of the muzzle (m)

/**
 * Mouse look. dx,dy = pointer movement in pixels.
 * Right turns right (yaw decreases); up looks up (pitch increases). Pitch is clamped.
 * camS = { yaw, pitch } (mutated in place).
 */
export function look(camS, dx, dy) {
  if (!camS) return;
  const sx = Math.max(-MAX_STEP_PX, Math.min(MAX_STEP_PX, +dx || 0));
  const sy = Math.max(-MAX_STEP_PX, Math.min(MAX_STEP_PX, +dy || 0));
  camS.yaw -= sx * CAM.SENS;
  camS.pitch = Math.max(CAM.PITCH_MIN, Math.min(CAM.PITCH_MAX, camS.pitch - sy * CAM.SENS));
}

/** Unit forward vector for a yaw/pitch pair. */
export function forwardFrom(yaw, pitch) {
  const cp = Math.cos(pitch);
  return { x: Math.sin(yaw) * cp, y: Math.sin(pitch), z: Math.cos(yaw) * cp };
}

/** True when the point (x,y,z) is inside any obstacle footprint and below its top + pad. */
function cameraBlocked(x, y, z, obs, baseY) {
  for (let i = 0; i < obs.length; i++) {
    const o = obs[i];
    const top = (o.h != null ? o.h : baseY) + CAM.CAM_PAD;
    if (y > top) continue;
    if (o.circle) {
      const dx = x - o.x, dz = z - o.z, rr = o.r + 0.12;
      if (dx * dx + dz * dz < rr * rr) return true;
    } else {
      const hx = o.hx + 0.12, hz = o.hz + 0.12;
      if (x > o.x - hx && x < o.x + hx && z > o.z - hz && z < o.z + hz) return true;
    }
  }
  return false;
}

/**
 * Orbit the camera around the player's right shoulder and aim it along the forward ray.
 * camS = { yaw, pitch, snap (bool), pos (Vector3-like, created if missing) }
 * player = { x, z }
 * ctx = { obstacles: [{x,z,hx,hz,h,circle?,r?}], wall: 31.9 }
 * Returns the forward vector { fx, fy, fz }.
 */
export function updateCamera(camS, camera, player, dt, ctx) {
  const yaw = camS.yaw, pitch = camS.pitch;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const fx = Math.sin(yaw) * cp, fy = sp, fz = Math.cos(yaw) * cp;
  const rx = -Math.cos(yaw), rz = Math.sin(yaw); // right vector (horizontal)
  const obs = ctx && ctx.obstacles ? ctx.obstacles : null;
  const wall = ctx && ctx.wall != null ? ctx.wall : CAM.WALL;
  const lim = wall - 0.3;

  // 1) Pivot at the right shoulder — the Overlord sits left of the crosshair.
  const px = player.x + rx * CAM.SHOULDER;
  const py = CAM.PIVOT_Y;
  const pz = player.z + rz * CAM.SHOULDER;
  // 2) Ray from pivot back to the camera = -forward.
  const bx = -fx, by = -fy, bz = -fz;
  let dist = CAM.DIST;

  // 3) Floor: when looking up the camera would sink; slide it closer instead of tilting.
  if (by < -1e-4 && py + by * dist < CAM.MIN_CAM_Y) {
    dist = Math.min(dist, (CAM.MIN_CAM_Y - py) / by);
  }
  // 4a) Arena wall: shorten until the camera stays inside |x|,|z| <= wall - 0.3.
  if (bx > 1e-5) dist = Math.min(dist, (lim - px) / bx);
  else if (bx < -1e-5) dist = Math.min(dist, (-lim - px) / bx);
  if (bz > 1e-5) dist = Math.min(dist, (lim - pz) / bz);
  else if (bz < -1e-5) dist = Math.min(dist, (-lim - pz) / bz);
  if (dist < CAM.MIN_DIST) dist = CAM.MIN_DIST;

  // 4b) Obstacles: march from the pivot outward, stop just before the first solid sample.
  if (obs && obs.length) {
    const steps = 12;
    const full = dist;
    for (let i = 1; i <= steps; i++) {
      const t = (i / steps) * full;
      const sx = px + bx * t, sy = py + by * t, sz = pz + bz * t;
      if (!cameraBlocked(sx, sy, sz, obs, py)) continue;
      dist = Math.max(CAM.MIN_DIST, t - full / steps - 0.08);
      break;
    }
  }

  let dx = px + bx * dist, dy = py + by * dist, dz = pz + bz * dist;
  if (dy < CAM.MIN_CAM_Y) dy = CAM.MIN_CAM_Y;
  // Hard safety clamp so an out-of-bounds pivot can never push the camera into a wall.
  if (dx > lim) dx = lim; else if (dx < -lim) dx = -lim;
  if (dz > lim) dz = lim; else if (dz < -lim) dz = -lim;

  // 5) Very tight follow. snap jumps (new run / wave start); otherwise k = 1 - exp(-30*dt).
  if (!camS.pos) camS.pos = camera.position.clone();
  if (camS.snap) {
    camS.pos.set(dx, dy, dz);
    camS.snap = false;
  } else {
    const step = Math.max(0, Math.min(MAX_DT, dt == null ? 0.016 : dt));
    const k = 1 - Math.exp(-30 * step);
    camS.pos.x += (dx - camS.pos.x) * k;
    camS.pos.y += (dy - camS.pos.y) * k;
    camS.pos.z += (dz - camS.pos.z) * k;
  }

  // 6) Look along the exact forward vector from the actual camera position, so the screen
  //    centre (crosshair) is always on the aim ray, even while the camera is easing.
  camera.position.set(camS.pos.x, camS.pos.y, camS.pos.z);
  camera.lookAt(camS.pos.x + fx * 30, camS.pos.y + fy * 30, camS.pos.z + fz * 30);
  camera.updateMatrixWorld();
  return { fx, fy, fz };
}

// Temp vectors for solveAim (created once from camera.position.clone()).
let _o = null, _d = null;

/** Height of the vertical aim cylinder for an enemy (m). */
function enemyHeight(e) {
  if (e.isBoss) return 8.4;
  switch (e.type) {
    case 'brute': return 3.7;
    case 'sorcerer': return 3.1;
    case 'gunner': return 2.8;
    case 'hound': return 2.1;
    default: return 2.2;
  }
}

/**
 * Centre-screen ray pick.
 * camera = the THREE camera (already updated this frame)
 * enemies = array of { x, z, r, type, isBoss?, dead?, spawnT? }
 * player = { x, z } (used only for the floor aim distance)
 * opts = { far? } optional overrides
 * Returns { tx, ty, tz, target, floorHit, floorDist }.
 *  - target: the enemy whose vertical cylinder the crosshair ray hits (nearest along the ray), or null.
 *  - floorHit: true when no enemy is under the crosshair and the ray lands on the ground.
 *  - (tx, tz): aim point for bullets (enemy centre, floor point, or far point).
 *  - floorDist: horizontal distance from the player to the floor aim point (0 when no floor hit).
 */
export function solveAim(camera, enemies, player, opts) {
  if (!_o) { _o = camera.position.clone(); _d = camera.position.clone(); }
  _o.copy(camera.position);
  camera.getWorldDirection(_d);
  const ox = _o.x, oy = _o.y, oz = _o.z;
  const dx = _d.x, dy = _d.y, dz = _d.z;
  const far = opts && opts.far != null ? opts.far : CAM.FAR;

  // 1) Enemy under the reticle (nearest cylinder hit along the ray).
  let target = null, bestT = far;
  if (enemies) {
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.dead || (e.spawnT != null && e.spawnT < 0.05)) continue;
      const R = e.r * 1.2 + 0.18;
      const H = enemyHeight(e);
      const ex = e.x - ox, ez = e.z - oz; // origin -> cylinder axis
      const rx0 = -ex, rz0 = -ez;         // axis -> origin
      const a = dx * dx + dz * dz;        // horizontal part of |dir|^2
      let t = -1;
      if (a > 1e-8) {
        const c = rx0 * rx0 + rz0 * rz0 - R * R;
        if (c <= 0) {
          t = 0.01; // origin is already inside the cylinder footprint
        } else {
          const b = 2 * (rx0 * dx + rz0 * dz);
          const disc = b * b - 4 * a * c;
          if (disc >= 0) {
            const sq = Math.sqrt(disc);
            const t1 = (-b - sq) / (2 * a);
            if (t1 > 0.01) t = t1;
            else {
              const t2 = (-b + sq) / (2 * a);
              if (t2 > 0.01) t = t2;
            }
          }
        }
      } else if (rx0 * rx0 + rz0 * rz0 <= R * R) {
        // Looking straight down (or up) inside the cylinder footprint: enter via its top / ground.
        if (dy < -1e-5) { const tt = (H - oy) / dy; t = tt > 0.01 ? 0.01 + tt : 0.01; }
        else if (dy > 1e-5) { const tt = (0.02 - oy) / dy; t = tt > 0.01 ? tt : 0.01; }
      }
      if (t <= 0.01 || t >= bestT) continue;
      const yAt = oy + dy * t;
      if (yAt < 0.02 - 1e-6 || yAt > H + 1e-3) continue; // ray passes over the enemy's head
      bestT = t;
      target = e;
    }
  }

  let tx, ty = 1.25, tz, floorHit = false, floorDist = 0;
  if (target) {
    // 2) Enemy under the crosshair: aim straight at it.
    tx = target.x; tz = target.z;
  } else if (dy < -0.02) {
    // 3) Floor hit.
    const t = (0.02 - oy) / dy;
    if (t > 0.5 && t < 60) {
      tx = ox + dx * t; ty = 0.02; tz = oz + dz * t;
      floorHit = true;
      floorDist = player ? Math.hypot(tx - player.x, tz - player.z) : 0;
      if (player && floorDist < AIM_MIN_FLOOR_DIST) {
        // Keep the aim point ahead of the muzzle (the muzzle sits ~1.4 m in front of the player),
        // so firing while looking straight down at your feet never shoots backwards.
        const hl = Math.hypot(dx, dz) || 1;
        tx = player.x + (dx / hl) * AIM_MIN_FLOOR_DIST;
        tz = player.z + (dz / hl) * AIM_MIN_FLOOR_DIST;
        floorDist = AIM_MIN_FLOOR_DIST;
      }
    } else {
      tx = ox + dx * far; ty = 0.6; tz = oz + dz * far;
    }
  } else {
    // 4) Level or looking up: far point along the ray (keep y sane for XZ aim).
    tx = ox + dx * far; ty = oy + dy * far; tz = oz + dz * far;
    if (ty < 0.6) ty = 0.6;
  }
  return { tx, ty, tz, target, floorHit, floorDist };
}
