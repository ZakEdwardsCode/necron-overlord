// engine/swarm.js — SWARM HARD · MEGA ZERG wave generator and difficulty scaling.
// Pure JS (no imports). The main agent wires these exports into game3d.js:
//   import { SWARM, scaleForWave, waveComp, spawnInterval, bossTier, bossStats } from './engine/swarm.js';
// Enemy type keys (unchanged): cultist, hound, gunner, brute, sorcerer, boss.

export const SWARM = { maxEnemies: 420, maxPortals: 28, maxPending: 470, spawnCap: 380 };

// Point costs used when building a wave (cheap fodder first, elites cost more).
export const COSTS = { cultist: 1, hound: 1.05, gunner: 2.2, brute: 4.0, sorcerer: 2.5 };
// Non-boss waves are capped at spawnCap enemies; boss waves add a large escort (capped here).
export const BOSS_ADD_CAP = 220;
export const BOSS_BASE = { hp: 1600, dmg: 28, shotDmg: 16, score: 3000 };

// Waves get more numerous, tougher, faster and hit harder. SWARM HARD values.
export function scaleForWave(w) {
  const k = Math.max(0, (Math.floor(w) || 1) - 1);
  return {
    hp: 1 + 0.17 * k + 0.012 * k * k,
    dmg: 1 + 0.06 * k,
    speed: 1 + Math.min(0.5, 0.025 * k),
  };
}

// Unit weights by wave: cultists from wave 1, hounds from 2, gunners from 3, brutes from 4, sorcerers from 5.
function weightsForWave(n) {
  return {
    cultist: 3.0,
    hound: n >= 2 ? 2.9 + n * 0.03 : 0,
    gunner: n >= 3 ? 1.6 + n * 0.04 : 0,
    brute: n >= 4 ? 0.95 + n * 0.04 : 0,
    sorcerer: n >= 5 ? 1.0 + n * 0.04 : 0,
  };
}

// Points budget: MEGA HORDES. Non-boss waves grow fast and hit the enemy cap late;
// boss waves get a separate escort budget so the Warlord stays the star of the wave.
export function wavePoints(n, bossWave) {
  const w = Math.max(1, Math.floor(n) || 1);
  if (bossWave) {
    const k = Math.max(0, w - 5);
    return Math.min(420, 120 + k * 28 + Math.pow(k, 1.35) * 2.2);
  }
  return Math.min(720, 40 + 12 * (w - 1) + 2.6 * Math.pow(w, 2.55));
}

// Build the full enemy list for wave n. n % 5 === 0 is a boss wave: result[0] === 'boss'.
// rnd is injectable for deterministic tests (defaults to Math.random).
export function waveComp(n, rnd = Math.random) {
  const wave = Math.max(1, Math.floor(n) || 1);
  const bossWave = wave % 5 === 0;
  const rng = typeof rnd === 'function' ? rnd : Math.random;
  const weights = weightsForWave(wave);
  const order = ['cultist', 'hound', 'gunner', 'brute', 'sorcerer'];
  const addCap = bossWave ? BOSS_ADD_CAP : SWARM.spawnCap;
  let points = wavePoints(wave, bossWave);
  const adds = [];
  let guard = 0;
  while (points >= 0.68 && adds.length < addCap && guard++ < 4000) {
    // Only types that are unlocked and that the remaining points can still pay for.
    let total = 0;
    for (let i = 0; i < order.length; i++) {
      const t = order[i], wt = weights[t];
      if (wt > 0 && COSTS[t] <= points + 0.32) total += wt;
    }
    if (total <= 0) break;
    let roll = rng() * total;
    let chosen = null;
    for (let i = 0; i < order.length; i++) {
      const t = order[i], wt = weights[t];
      if (wt <= 0 || COSTS[t] > points + 0.32) continue;
      roll -= wt;
      if (roll <= 0) { chosen = t; break; }
    }
    if (!chosen) {
      // Fallback if rng returned exactly 1: take the last affordable type.
      for (let i = order.length - 1; i >= 0; i--) {
        const t = order[i];
        if (weights[t] > 0 && COSTS[t] <= points + 0.32) { chosen = t; break; }
      }
    }
    if (!chosen) break;
    adds.push(chosen);
    points -= COSTS[chosen];
  }
  // Fisher-Yates shuffle so the escort arrives mixed.
  for (let i = adds.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    const tmp = adds[i]; adds[i] = adds[j]; adds[j] = tmp;
  }
  if (bossWave) {
    if (!adds.length) adds.push('cultist');
    return ['boss', ...adds];
  }
  if (!adds.length) adds.push('cultist');
  return adds;
}

// Seconds between portal spawns. MEGA ZERG floods the arena quickly.
export function spawnInterval(n, bossWave) {
  const wave = Math.max(1, Math.floor(n) || 1);
  return Math.max(0.028, 0.15 - wave * 0.008) * (bossWave ? 0.85 : 1);
}

// Boss tier: every 5th wave. Tier 1 = wave 5, tier 2 = wave 10, ...
export function bossTier(n) {
  return Math.max(1, Math.round((Math.floor(n) || 1) / 5));
}

// Boss stats scale with tier. base = { hp, dmg, shotDmg, score } (defaults to BOSS_BASE).
export function bossStats(n, base = BOSS_BASE) {
  const b = Object.assign({}, BOSS_BASE, base || {});
  const k = bossTier(n) - 1;
  const hpM = 1 + 0.5 * k + 0.055 * k * k;
  const dM = 1 + 0.2 * k;
  return {
    hp: Math.round(b.hp * hpM),
    dmg: Math.round(b.dmg * dM * 100) / 100,
    shotDmg: Math.round(b.shotDmg * dM * 100) / 100,
    score: b.score + 500 * k,
  };
}
