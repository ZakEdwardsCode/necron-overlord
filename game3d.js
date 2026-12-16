// game3d.js — 3D third-person Necron swarm shooter.
import { THREE, engine, ARENA, clamp, lerp, rand, pick, easeOut, mod, angleLerp } from './world3d.js';
import { CAM, look as camLook, updateCamera as camUpdate, solveAim } from './engine/camera.js';
import { ARENA_WALL, resolveEntity, moveEntity, clearAt, segmentBlocked } from './engine/collision.js';
import { SWARM, scaleForWave, waveComp, spawnInterval, bossTier, bossStats } from './engine/swarm.js';

const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const pad2 = (n) => String(n).padStart(2, '0');
const fmt = (n) => Math.floor(n).toLocaleString('en-US');

const canvas = $('game'), fx = $('fx');
const UI = {
  hud: $('hud'), hudLeft: document.querySelector('.hud-left'), hudRight: document.querySelector('.hud-right'),
  hpFill: $('hpFill'), hpLag: $('hpLag'), hpText: $('hpText'), overdriveChip: $('overdriveChip'), overdriveTime: $('overdriveTime'),
  waveLabel: $('waveLabel'), enemyCount: $('enemyCount'), waveFill: $('waveFill'), bossBar: $('bossBar'), bossName: $('bossName'), bossFill: $('bossFill'),
  scoreText: $('scoreText'), bestText: $('bestText'), fpsText: $('fpsText'), perfBtn: $('perfBtn'), comboWrap: $('comboWrap'), comboText: $('comboText'), comboCount: $('comboCount'), comboFill: $('comboFill'),
  banner: $('banner'), bannerKicker: $('bannerKicker'), bannerTitle: $('bannerTitle'), danger: $('dangerVignette'), waveRoster: $('waveRoster'),
  pauseBtn: $('pauseBtn'), muteBtn: $('muteBtn'), fsBtn: $('fsBtn'), volOn: $('volOn'), volOff: $('volOff'), lockHint: $('lockHint'),
  menu: $('menu'), startBtn: $('startBtn'), installBtn: $('installBtn'), menuBest: $('menuBest'),
  boonOverlay: $('boonOverlay'), boonEyebrow: $('boonEyebrow'), boonCards: $('boonCards'), boonMeta: $('boonMeta'),
  pauseOverlay: $('pauseOverlay'), pauseStats: $('pauseStats'), resumeBtn: $('resumeBtn'), restartBtn: $('restartBtn'), quitBtn: $('quitBtn'),
  gameoverOverlay: $('gameoverOverlay'), gameoverSub: $('gameoverSub'), newBest: $('newBest'), resWave: $('resWave'), resKills: $('resKills'),
  resCombo: $('resCombo'), resScore: $('resScore'), resBest: $('resBest'), retryBtn: $('retryBtn'), menuBtn: $('menuBtn'),
};
const abilityEls = {};
document.querySelectorAll('.ability').forEach((el) => { abilityEls[el.dataset.ability] = { el, cd: el.querySelector('.cd-text') }; });

// ---------- persistence ----------
const BEST_KEY = 'necron-tomb-best-v1';
let best = { score: 0, wave: 0 };
try { const saved = JSON.parse(localStorage.getItem(BEST_KEY) || 'null'); if (saved && typeof saved === 'object') best = { score: Number(saved.score) || 0, wave: Number(saved.wave) || 0 }; } catch (err) { /* ignore */ }
function saveBest() { try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (err) { /* ignore */ } }

// ---------- globals ----------
let state = 'menu';
let game = null;
let envTime = 0;
let nextId = 1;
let relockOnResume = false;
let wasLocked = false;
let lockFailed = false;
let escGuard = 0;
let lastPX = window.innerWidth / 2, lastPY = window.innerHeight / 2, lastCX = -1, lastCY = -1;
const keys = new Set();
const input = { fire: false };
// Performance mode: no reflections, no anti-aliasing, lower pixel budget, fewer particles.
let perfMode = false;
try { perfMode = new URLSearchParams(location.search).has('perf') || localStorage.getItem('necron-perf') === '1'; } catch (err) { perfMode = false; }
const camS = { yaw: Math.PI, pitch: -0.18, pos: new THREE.Vector3(0, 4, 24), snap: true };
const aimPoint = new THREE.Vector3();
const aimDir = { x: 0, z: -1 };
const muzzle = { x: 0, y: 1.44, z: 0 };
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion();

// ============================================================
// AUDIO (procedural WebAudio)
// ============================================================
const Sound = {
  ctx: null, master: null, noiseBuf: null, muted: false, beatT: 0, beat: 0, lastHit: 0, lastKill: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.45; this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 1.0), buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (err) { this.ctx = null; }
  },
  ready() { return !!(this.ctx && !this.muted && this.ctx.state === 'running'); },
  setMuted(m) { this.muted = !!m; if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.02); },
  toggleMute() { this.init(); this.setMuted(!this.muted); try { localStorage.setItem('necron-muted', this.muted ? '1' : '0'); } catch (err) { /* ignore */ } updateMuteUI(); return this.muted; },
  tone(freq, dur, opt = {}) {
    if (!this.ready()) return;
    const { type = 'sine', vol = 0.12, to = null, delay = 0 } = opt;
    try {
      const t0 = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.04);
    } catch (err) { /* ignore */ }
  },
  noise(dur, opt = {}) {
    if (!this.ready() || !this.noiseBuf) return;
    const { vol = 0.1, from = 1400, to = 220, q = 0.9, type = 'lowpass', delay = 0 } = opt;
    try {
      const t0 = this.ctx.currentTime + delay, s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t0); f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t0); s.stop(t0 + dur + 0.04);
    } catch (err) { /* ignore */ }
  },
  shoot() { const p = 0.9 + Math.random() * 0.2; this.tone(620 * p, 0.085, { type: 'sawtooth', to: 180, vol: 0.045 }); this.tone(1100 * p, 0.045, { type: 'square', to: 520, vol: 0.015 }); },
  slash() { this.noise(0.16, { vol: 0.09, from: 3600, to: 500, type: 'bandpass', q: 1.1 }); this.tone(980, 0.16, { type: 'triangle', to: 220, vol: 0.05 }); this.tone(240, 0.14, { type: 'sawtooth', to: 80, vol: 0.045 }); },
  tesla() { this.noise(0.24, { vol: 0.1, from: 5200, to: 600, type: 'highpass', q: 0.7 }); this.tone(180, 0.22, { type: 'sawtooth', to: 60, vol: 0.06 }); this.tone(1400, 0.12, { type: 'square', to: 280, vol: 0.03 }); },
  phase() { this.noise(0.22, { vol: 0.1, from: 2600, to: 300, type: 'bandpass', q: 1.2 }); this.tone(400, 0.2, { type: 'sine', to: 900, vol: 0.05 }); },
  pulse() { this.tone(130, 0.55, { type: 'sine', to: 34, vol: 0.22 }); this.noise(0.45, { vol: 0.13, from: 1800, to: 80 }); this.tone(520, 0.28, { type: 'triangle', to: 80, vol: 0.055, delay: 0.02 }); },
  hit() { if (!this.ready() || this.ctx.currentTime - this.lastHit < 0.055) return; this.lastHit = this.ctx.currentTime; this.noise(0.045, { vol: 0.045, from: 2400, to: 700, type: 'bandpass', q: 0.8 }); },
  kill() { if (!this.ready() || this.ctx.currentTime - this.lastKill < 0.06) return; this.lastKill = this.ctx.currentTime; this.noise(0.18, { vol: 0.085, from: 1400, to: 160 }); this.tone(170, 0.18, { type: 'sawtooth', to: 50, vol: 0.045 }); },
  hurt() { this.tone(170, 0.25, { type: 'sawtooth', to: 55, vol: 0.12 }); this.noise(0.16, { vol: 0.09, from: 900, to: 200 }); },
  pickup() { this.tone(660, 0.1, { type: 'sine', vol: 0.075 }); this.tone(990, 0.14, { type: 'sine', vol: 0.075, delay: 0.07 }); },
  boon() { [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', vol: 0.055, delay: i * 0.07 })); },
  wave() { this.tone(72, 0.8, { type: 'sawtooth', vol: 0.07, to: 54 }); this.tone(144, 0.7, { type: 'triangle', vol: 0.045, delay: 0.08 }); },
  bossRoar() { this.tone(90, 0.9, { type: 'sawtooth', to: 42, vol: 0.13 }); this.noise(0.8, { vol: 0.09, from: 700, to: 90 }); },
  warn() { this.tone(220, 0.12, { type: 'square', vol: 0.025, to: 320 }); },
  enemyShoot() { this.tone(320, 0.12, { type: 'square', to: 160, vol: 0.02 }); },
  bossShot() { this.tone(170, 0.24, { type: 'sawtooth', to: 70, vol: 0.07 }); this.noise(0.2, { vol: 0.07, from: 900, to: 180 }); },
  bossNova() { this.tone(110, 0.5, { type: 'sawtooth', to: 40, vol: 0.13 }); this.noise(0.4, { vol: 0.1, from: 1600, to: 120 }); },
  bossSummon() { this.tone(160, 0.4, { type: 'triangle', to: 90, vol: 0.06 }); this.tone(240, 0.4, { type: 'sine', to: 130, vol: 0.04, delay: 0.08 }); },
  bruteCharge() { this.noise(0.3, { vol: 0.08, from: 900, to: 2500, type: 'bandpass', q: 1.5 }); this.tone(90, 0.3, { type: 'sawtooth', to: 140, vol: 0.06 }); },
  slam() { this.tone(80, 0.35, { type: 'sine', to: 35, vol: 0.16 }); this.noise(0.25, { vol: 0.1, from: 600, to: 90 }); },
  blink() { this.tone(700, 0.14, { type: 'sine', to: 1100, vol: 0.04 }); },
  cancel() { this.tone(1200, 0.14, { type: 'sine', to: 220, vol: 0.06 }); },
  bossDie() { this.tone(70, 1.1, { type: 'sawtooth', to: 28, vol: 0.2 }); this.noise(1.0, { vol: 0.16, from: 1400, to: 70 }); this.tone(300, 0.6, { type: 'triangle', to: 60, vol: 0.06, delay: 0.05 }); },
  ambient(dt, mode) {
    if (!this.ready() || !mode) return;
    this.beatT -= dt; if (this.beatT > 0) return;
    this.beatT = mode === 'combat' ? 0.495 : 0.8;
    const b = this.beat, root = mode === 'combat' ? 55 : 43.65;
    this.tone(root, 0.42, { type: 'triangle', vol: mode === 'combat' ? 0.038 : 0.026 });
    if (mode === 'combat') {
      if (b % 2 === 0) this.tone(root * 2, 0.2, { type: 'sine', vol: 0.017 });
      if (b % 4 === 2) this.noise(0.06, { vol: 0.01, from: 5000, to: 2500, type: 'highpass' });
      if (b % 8 === 0) this.tone(root * 3, 0.6, { type: 'sine', vol: 0.015 });
      if (b % 8 === 4) this.tone(root * 4, 0.4, { type: 'triangle', vol: 0.011 });
      if (b % 8 === 7) this.tone(root * 2.25, 0.35, { type: 'triangle', vol: 0.014 });
    } else {
      if (b % 4 === 0) this.tone(root * 2, 1.2, { type: 'sine', vol: 0.016 });
      if (b % 8 === 3) this.tone(root * 3, 0.9, { type: 'sine', vol: 0.01 });
      if (b % 8 === 6) this.tone(root * 2.5, 0.8, { type: 'sine', vol: 0.01 });
    }
    this.beat++;
  },
};

// ============================================================
// CONTENT
// ============================================================
// Every unit is a Warhammer 40,000 unit. The player is a Necron Overlord.
// Keys stay short (cultist, hound, gunner, brute, sorcerer, boss) so the AI code is unchanged.
const ENEMY_DEFS = {
  cultist: { label: 'Chaos Cultist', faction: 'Chaos Cult', hp: 46, speed: 2.35, r: 0.55, dmg: 10, score: 50, color: 0xff6a3d, gold: 0xffb24d },
  hound: { label: 'Hormagaunt', faction: 'Tyranids', hp: 34, speed: 4.65, r: 0.52, dmg: 9, score: 75, color: 0xff4d5c, gold: 0xff8a3d },
  gunner: { label: 'Chaos Space Marine', faction: 'Chaos Space Marines', hp: 104, speed: 1.5, r: 0.72, dmg: 9, shotDmg: 12, score: 140, color: 0xffa14a, gold: 0xffa23f },
  brute: { label: 'Ork Nob', faction: 'Orks', hp: 340, speed: 1.45, r: 0.98, dmg: 23, score: 280, color: 0xff7b47, gold: 0xff8a3a },
  sorcerer: { label: 'Thousand Sons Sorcerer', faction: 'Thousand Sons', hp: 140, speed: 1.75, r: 0.72, dmg: 8, shotDmg: 11, score: 230, color: 0xc084ff, gold: 0xef9bff },
  boss: { label: 'Chaos Warlord', faction: 'Chaos', hp: 1600, speed: 1.7, r: 1.7, dmg: 28, shotDmg: 16, score: 3000, color: 0xff5a3c, gold: 0xff8a3d },
};
const BOSS_NAMES = ['Abaddon the Despoiler', 'Khârn the Betrayer', 'Typhus, Herald of Nurgle', 'Huron Blackheart'];
const BOSS_SEQ = ['volley', 'nova', 'summon', 'volley', 'charge', 'nova', 'summon', 'charge', 'volley', 'nova'];
const WAVE_NAMES = ['THE TOMB STIRS', 'BROOD OF THE GREAT DEVOURER', 'CULT OF THE WARP', 'DA BOYZ ARE HERE', 'SORCERY OF THE THOUSAND SONS', 'THE RED TIDE', 'IRON AND ASH', 'CROWN OF BONES', 'THE LAST BREATH'];
function bossNameFor(tier) { return BOSS_NAMES[(Math.max(1, tier) - 1) % BOSS_NAMES.length]; }
function waveTitle(n) { if (n % 5 === 0) return bossNameFor(n / 5).toUpperCase(); return WAVE_NAMES[(n - 1 - Math.floor(n / 5)) % WAVE_NAMES.length]; }
// SWARM HARD · MEGA ZERG: difficulty scaling and wave composition come from engine/swarm.js.

const BOONS = [
  { id: 'dmg', name: 'Gauss Amplifier', desc: 'Gauss bolts deal +25% damage.', icon: '✦', rarity: 'common', max: 5, apply: (p) => { p.damageMult += 0.25; } },
  { id: 'multi', name: 'Twin-Link Array', desc: 'Fire +1 gauss bolt in a spread.', icon: '⋔', rarity: 'rare', max: 3, apply: (p) => { p.projectiles += 1; } },
  { id: 'pierce', name: 'Phase Crystal', desc: 'Gauss bolts pierce +1 enemy.', icon: '➤', rarity: 'rare', max: 3, apply: (p) => { p.pierce += 1; } },
  { id: 'rate', name: 'Hyperphase Rounds', desc: 'Gauss fire rate +18%.', icon: '≡', rarity: 'common', max: 5, apply: (p) => { p.fireInterval = Math.max(0.055, p.fireInterval * 0.82); } },
  { id: 'teslaDmg', name: 'Storm Capacitor', desc: 'Tesla Arc chains to +1 enemy and deals +25% damage.', icon: 'ϟ', rarity: 'common', max: 4, apply: (p) => { p.teslaChains += 1; p.teslaMult += 0.25; } },
  { id: 'teslaCd', name: 'Arc Battery', desc: 'Tesla Arc recharges 25% faster.', icon: '↻', rarity: 'common', max: 3, apply: (p) => { p.teslaCooldown *= 0.75; } },
  { id: 'phase', name: 'Quantum Step', desc: 'Phase Shift recharges 30% faster and cuts deeper.', icon: '»', rarity: 'common', max: 3, apply: (p) => { p.phaseCooldown *= 0.7; p.phaseDmgMult += 0.3; } },
  { id: 'pulseDmg', name: 'Entropy Lens', desc: 'Entropic Pulse deals +35% damage and is 20% wider.', icon: '◎', rarity: 'common', max: 4, apply: (p) => { p.pulseMult += 0.35; p.pulseRadius *= 1.2; } },
  { id: 'pulseCd', name: 'Singularity Core', desc: 'Entropic Pulse recharges 28% faster.', icon: '◉', rarity: 'rare', max: 3, apply: (p) => { p.pulseCooldown *= 0.72; } },
  { id: 'hp', name: 'Living Metal', desc: '+25 maximum health and repair 40 health now.', icon: '✚', rarity: 'common', max: 4, apply: (p) => { p.maxHp += 25; p.hp = Math.min(p.maxHp, p.hp + 40); } },
  { id: 'regen', name: 'Scarab Repair Swarm', desc: 'Regenerate +2 health each second.', icon: '❖', rarity: 'common', max: 3, apply: (p) => { p.regen += 2; } },
  { id: 'armor', name: 'Necrodermis Plating', desc: 'Take 12% less damage.', icon: '⬢', rarity: 'rare', max: 4, apply: (p) => { p.armor = Math.min(0.6, p.armor + 0.12); } },
  { id: 'crit', name: 'Targeting Optics', desc: '+12% critical chance and +25% critical damage.', icon: '✧', rarity: 'rare', max: 4, apply: (p) => { p.critChance += 0.12; p.critMult += 0.25; } },
  { id: 'lifesteal', name: 'Devourer Protocol', desc: 'Repair 3 health for each enemy you destroy.', icon: '♥', rarity: 'rare', max: 4, apply: (p) => { p.lifesteal += 3; } },
  { id: 'magnet', name: 'Canoptek Harvest', desc: '+1.3 pickup reach and +6% pickup drop chance.', icon: '◈', rarity: 'common', max: 3, apply: (p) => { p.pickupRadius += 1.3; p.dropBonus += 0.06; } },
  { id: 'speed', name: 'Wraith Servos', desc: 'Move 10% faster and Phase Shift recharges 15% faster.', icon: '✶', rarity: 'common', max: 3, apply: (p) => { p.speedMult += 0.10; p.phaseCooldown *= 0.85; } },
  { id: 'over', name: 'Void Reactor', desc: 'Overdrive pickups last 3 seconds longer.', icon: '★', rarity: 'common', max: 2, apply: (p) => { p.overdriveBonus += 3; } },
  { id: 'pulseHeal', name: 'Resurrection Matrix', desc: 'Entropic Pulse repairs 8 health for each enemy it hits.', icon: '⊕', rarity: 'rare', max: 2, apply: (p) => { p.pulseHeal += 8; } },
  { id: 'swordDmg', name: 'Hyperphase Edge', desc: 'Hyperphase Sword deals +30% damage and reaches +0.6 m farther.', icon: '†', rarity: 'common', max: 3, apply: (p) => { p.swordMult += 0.3; p.swordRange += 0.6; } },
  { id: 'swordCd', name: 'Dimensional Cleave', desc: 'Hyperphase Sword recharges 24% faster and cleaves a wider arc.', icon: '⟊', rarity: 'rare', max: 2, apply: (p) => { p.swordCooldown *= 0.76; p.swordArc += 0.22; } },
];

// ============================================================
// UI / FLOW
// ============================================================
function isLocked() { return document.pointerLockElement === canvas; }
function requestLock() { if (isLocked() || !canvas.requestPointerLock) return; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* ignore */ } }
function exitLock() { if (isLocked() && document.exitPointerLock) { try { document.exitPointerLock(); } catch (err) { /* ignore */ } } }
function updateLockHint() {
  const show = state === 'playing' && !isLocked();
  UI.lockHint.classList.toggle('is-hidden', !show);
  if (show) UI.lockHint.textContent = lockFailed ? 'MOVE MOUSE TO AIM  ·  CENTRE CROSSHAIR  ·  HOLD CLICK TO FIRE  ·  V SWORD' : 'MOVE MOUSE TO AIM  ·  CENTRE CROSSHAIR  ·  HOLD CLICK TO FIRE  ·  V SWORD  ·  CLICK LOCKS CURSOR';
}
function syncScreen() {
  hudCache = {};
  const hudVisible = state === 'playing' || state === 'boon' || state === 'paused';
  UI.menu.classList.toggle('is-hidden', state !== 'menu');
  UI.boonOverlay.classList.toggle('is-hidden', state !== 'boon');
  UI.pauseOverlay.classList.toggle('is-hidden', state !== 'paused');
  UI.gameoverOverlay.classList.toggle('is-hidden', state !== 'gameover');
  UI.hud.classList.toggle('is-hidden', !hudVisible);
  UI.pauseBtn.classList.toggle('is-hidden', !hudVisible);
  document.getElementById('systemBtns').style.display = state === 'boon' ? 'none' : 'flex';
  canvas.style.cursor = state === 'playing' ? (isLocked() ? 'none' : 'crosshair') : 'default';
  if (state !== 'playing') { UI.danger.style.opacity = '0'; if (isLocked()) exitLock(); }
  updateLockHint();
}
function updateMuteUI() { UI.volOn.classList.toggle('is-hidden', Sound.muted); UI.volOff.classList.toggle('is-hidden', !Sound.muted); UI.muteBtn.setAttribute('aria-label', Sound.muted ? 'Unmute sound' : 'Mute sound'); }
function updateMenuBest() { UI.menuBest.textContent = fmt(best.score); }
function showBanner(kicker, title, isBoss) {
  UI.bannerKicker.textContent = kicker; UI.bannerTitle.textContent = title;
  UI.banner.classList.remove('show', 'boss'); void UI.banner.offsetWidth;
  if (isBoss) UI.banner.classList.add('boss');
  UI.banner.classList.add('show');
}
function offerBoons() {
  const g = game, avail = BOONS.filter((b) => (g.boons[b.id] || 0) < b.max), picks = [];
  while (picks.length < 3 && avail.length) {
    let total = 0; for (const b of avail) total += b.rarity === 'rare' ? 0.85 : 1.6;
    let roll = Math.random() * total, chosen = avail[0];
    for (const b of avail) { roll -= b.rarity === 'rare' ? 0.85 : 1.6; if (roll <= 0) { chosen = b; break; } }
    picks.push(chosen); avail.splice(avail.indexOf(chosen), 1);
  }
  return picks;
}
function openBoon() {
  const g = game; g.boonPending = false; g.boonChoices = offerBoons();
  if (!g.boonChoices.length) { g.score += 500; g.player.hp = Math.min(g.player.maxHp, g.player.hp + 40); g.betweenWaves = true; g.intermission = 1.8; return; }
  state = 'boon';
  UI.boonEyebrow.textContent = g.lastClearBoss ? 'WARLORD SLAIN · WAVE ' + pad2(g.wave) + ' CLEARED' : 'WAVE ' + pad2(g.wave) + ' CLEARED';
  UI.boonCards.innerHTML = g.boonChoices.map((b, i) => {
    const owned = g.boons[b.id] || 0;
    return '<button type="button" class="boon-card rarity-' + b.rarity + '" data-index="' + i + '" style="animation-delay:' + (i * 70) + 'ms">'
      + '<div class="boon-top"><span class="boon-rune">' + b.icon + '</span><span class="boon-rarity">' + (b.rarity === 'rare' ? 'RARE' : 'COMMON') + '</span></div>'
      + '<h3>' + b.name + '</h3><p>' + b.desc + '</p>'
      + '<div class="boon-bottom"><span class="' + (owned ? 'boon-owned' : 'boon-new') + '">' + (owned ? 'OWNED ' + owned + ' / ' + b.max : 'NEW BOON') + '</span><span class="boon-pick">PRESS ' + (i + 1) + '</span></div></button>';
  }).join('');
  UI.boonMeta.textContent = 'WAVE BONUS +' + fmt(g.waveBonus) + '  ·  SCORE ' + fmt(g.score);
  exitLock(); syncScreen();
}
function chooseBoon(idx) {
  if (state !== 'boon' || !game) return;
  const g = game, b = g.boonChoices[idx]; if (!b) return;
  g.boons[b.id] = (g.boons[b.id] || 0) + 1; b.apply(g.player);
  g.player.hp = clamp(g.player.hp, 0, g.player.maxHp); g.hpLag = Math.max(g.hpLag, g.player.hp);
  g.boonCount = (g.boonCount || 0) + 1;
  Sound.boon();
  engine.spawnFloorRing(g.player.x, g.player.z, 2.6, b.rarity === 'rare' ? 0xffd166 : 0x74ffad, 0.45, 0, 0.08);
  state = 'playing'; g.betweenWaves = true; g.intermission = 1.8;
  syncScreen();
  addNumber(g.player.x, 3.4, g.player.z, b.name.toUpperCase(), b.rarity === 'rare' ? '#ffd166' : '#b6ff6a', 18, 1.3);
}
function startRun() {
  Sound.init();
  state = 'playing';
  engine.clearEffects();
  game = makeRun(); nextId = 1; input.fire = false; keys.clear();
  UI.banner.classList.remove('show');
  camS.yaw = Math.PI; camS.pitch = -0.18; camS.snap = true;
  engine.boss.root.visible = false; engine.bossLight.intensity = 0;
  relockOnResume = false;
  syncScreen(); updateCamera(0.016); computeAim(); updateHud();
  requestLock(); // start mouse-look from the click that began the run
}
function returnToMenu() {
  state = 'menu'; game = null; keys.clear(); input.fire = false;
  engine.clearEffects();
  UI.banner.classList.remove('show');
  syncScreen(); updateMenuBest();
}
function togglePause() {
  if (state === 'playing') {
    state = 'paused'; input.fire = false; keys.clear(); relockOnResume = true;
    const g = game, owned = BOONS.filter((b) => g.boons[b.id]);
    UI.pauseStats.innerHTML = '<span class="stat-pill">WAVE ' + pad2(g.waveActive ? g.wave : g.wave + (g.betweenWaves ? 1 : 0)) + '</span><span class="stat-pill">SCORE ' + fmt(g.score) + '</span>'
      + owned.map((b) => '<span class="stat-pill" style="color:' + (b.rarity === 'rare' ? '#ffd166' : '#bcd7cb') + '">' + b.icon + ' ' + b.name + ' ×' + g.boons[b.id] + '</span>').join('');
    exitLock(); syncScreen();
  } else if (state === 'paused') {
    state = 'playing'; syncScreen();
    relockOnResume = false; requestLock();
  }
}
function endRun() {
  if (state !== 'playing' || !game) return;
  const g = game, p = g.player;
  state = 'gameover'; input.fire = false; keys.clear(); p.hp = 0;
  engine.spawnFloorRing(p.x, p.z, 8, 0x8effd0, 0.8, 0, 0.1);
  engine.spawnParticles(p.x, 1.4, p.z, 70, 0x8dffc0, { speed: 9, life: 0.9, size: 0.26, up: 2.5 });
  Sound.hurt(); Sound.bossDie(); g.shake = 12;
  const isBest = g.score > best.score;
  if (isBest) { best = { score: g.score, wave: Math.max(1, g.wave) }; saveBest(); updateMenuBest(); }
  UI.resWave.textContent = pad2(Math.max(1, g.wave));
  UI.resKills.textContent = fmt(g.kills); UI.resCombo.textContent = '×' + g.comboMax;
  UI.resScore.textContent = fmt(g.score); UI.resBest.textContent = fmt(best.score);
  UI.newBest.classList.toggle('is-hidden', !(isBest && g.score > 0));
  const subs = ['The tomb falls silent... for now.', 'The living metal remembers every wound.', 'Your dynasty will rise again.', 'The invaders celebrate too soon.'];
  UI.gameoverSub.textContent = g.wave >= 15 ? 'A legend of the tomb world. The galaxy will sing of this slaughter.' : subs[Math.floor(g.wave / 4) % subs.length];
  exitLock(); syncScreen();
}
// ============================================================
// RUN STATE + CAMERA
// ============================================================
function makeRun() {
  const p = {
    x: 0, z: 16, yaw: Math.PI, r: 0.55, hp: 100, maxHp: 100, speedMult: 1, damageMult: 1, fireInterval: 0.115, fireTimer: 0, projectiles: 1, pierce: 0,
    critChance: 0.08, critMult: 2, teslaCooldown: 2.2, teslaTimer: 0, teslaChains: 5, teslaDmg: 48, teslaMult: 1, teslaRange: 13,
    phaseCooldown: 1.7, phaseTimer: 0, phaseDistance: 7.2, phaseSpeed: 24, phaseDamage: 60, phaseDmgMult: 1,
    pulseCooldown: 7.5, pulseTimer: 0, pulseDamage: 85, pulseRadius: 4.6, pulseMult: 1, pulseHeal: 0,
    armor: 0, regen: 2.5, lastHit: -99, lifesteal: 0, pickupRadius: 2.6, dropBonus: 0, overdriveBonus: 0, overdrive: 0,
    dash: null, invuln: 0, moving: false, moveX: 0, moveZ: 0, visMove: 0, runPhase: 0, recoil: 0, muzzleFlash: 0, stepT: 0, aimYaw: Math.PI,
    swordCooldown: 0.62, swordTimer: 0, swordMult: 1, swordRange: 4.6, swordArc: 1.9, swordAnim: 0,
  };
  return {
    time: 0, wave: 0, waveActive: false, waveTotal: 0, pending: [], portals: [], enemies: [], boss: null, bullets: [], eBullets: [], pickups: [], numbers: [], player: p,
    score: 0, kills: 0, combo: 0, comboTimer: 0, comboMax: 0, boons: {}, boonChoices: [], boonCount: 0, boonPending: false, betweenWaves: true, intermission: 1.7,
    waveBonus: 0, lastClearBoss: false, shake: 0, hurtFlash: 0, hitMarker: 0, hitCrit: false, hpLag: 100, aimTarget: null, aimFloorDist: 0, aimX: 0, aimZ: 0, _grid: null,
  };
}
function localToPlayer(p, lx, ly, lz) {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return { x: p.x + lx * c + lz * s, y: ly, z: p.z - lx * s + lz * c };
}
function computeAim(dt = 0.016) {
  if (!game) return;
  const p = game.player;
  // Centre-screen ray: enemy under the crosshair, else the floor point, else far ahead.
  const res = solveAim(engine.camera, game.enemies, p, {});
  game.aimTarget = res.target;
  aimPoint.set(res.tx, res.ty, res.tz);
  game.aimX = res.tx; game.aimZ = res.tz;
  const mz = localToPlayer(p, -0.56, 1.44, 1.36);
  muzzle.x = mz.x; muzzle.y = mz.y; muzzle.z = mz.z;
  const dx = aimPoint.x - mz.x, dz = aimPoint.z - mz.z, l = Math.hypot(dx, dz) || 1;
  aimDir.x = dx / l; aimDir.z = dz / l;
  game.aimFloorDist = (res.floorHit && !res.target) ? l : 0;
  p.aimYaw = Math.atan2(aimDir.x, aimDir.z);
  p.yaw = angleLerp(p.yaw, p.aimYaw, 1 - Math.exp(-24 * dt));
}
function updateCamera(dt) {
  if (state === 'menu' || !game) { engine.updateMenuCamera(); return; }
  // Over-the-shoulder orbit rig: the cursor moves the camera, the screen-centre crosshair is the aim.
  camUpdate(camS, engine.camera, game.player, dt, { obstacles: engine.obstacles, wall: ARENA_WALL });
  if (game.shake > 0.1) {
    const cam = engine.camera;
    cam.position.x += rand(-1, 1) * game.shake * 0.05; cam.position.y += rand(-1, 1) * game.shake * 0.04; cam.position.z += rand(-1, 1) * game.shake * 0.05;
    cam.updateMatrixWorld();
  }
}

// ============================================================
// DAMAGE NUMBERS
// ============================================================
function addNumber(x, y, z, text, color = '#d9ffe8', size = 15, life = 0.75) {
  const g = game; if (!g) return;
  g.numbers.push({ x, y, z, text, color, size, life, maxLife: life, vy: 2.0 + rand(0, 0.6), drift: rand(-0.5, 0.5) });
  if (g.numbers.length > 55) g.numbers.shift();
}

// ============================================================
// WAVES
// ============================================================
function findSpawnPos(minDist, margin = 29, r = 1.0) {
  const p = game.player, obs = engine.obstacles; let farthest = { x: 8, z: -25 }, farD = -1;
  for (let i = 0; i < 48; i++) {
    const x = rand(-margin, margin), z = rand(-margin, margin);
    if (!clearAt(x, z, r, obs)) continue;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d > farD) { farD = d; farthest = { x, z }; }
    if (d < minDist) continue;
    let clear = true;
    for (const s of game.pending) { if (Math.hypot(x - s.x, z - s.z) < 1.7) { clear = false; break; } }
    if (clear) for (const o of game.portals) { if (Math.hypot(x - o.x, z - o.z) < 1.9) { clear = false; break; } }
    if (clear) return { x, z };
  }
  return farthest;
}
function buildWave(n) { return waveComp(n); }
function startWave(n) {
  const g = game;
  g.wave = n; g.waveActive = true; g.boonPending = false; g.betweenWaves = false; g.lastClearBoss = false;
  const bossWave = n % 5 === 0, list = buildWave(n);
  g.waveTotal = list.length; g.pending = [];
  let delay = 0.45;
  const step = spawnInterval(n, bossWave);
  for (const type of list) {
    const pos = findSpawnPos(type === 'boss' ? 14 : 9.5, 29, type === 'boss' ? 2.2 : type === 'brute' ? 1.15 : 0.95);
    g.pending.push({ type, x: pos.x, z: pos.z, delay });
    delay += type === 'boss' ? 0.55 : step;
  }
  const mega = !bossWave && list.length >= 80;
  const kicker = bossWave ? 'SWARM HARD · MEGA ZERG · WAVE ' + pad2(n) + ' · WARLORD' : (mega ? 'SWARM HARD · MEGA ZERG · WAVE ' + pad2(n) : 'SWARM HARD · WAVE ' + pad2(n));
  showBanner(kicker, waveTitle(n), bossWave);
  Sound.wave();
}
function addPortal(type, x, z, durOverride, countForWave) {
  const g = game; if (g.portals.length >= SWARM.maxPortals) return false;
  const dur = durOverride || (type === 'boss' ? 1.15 : 0.7);
  const o = engine.acquirePortal(type, x, z, dur); if (!o) return false;
  g.portals.push(o); if (countForWave) g.waveTotal++;
  return true;
}
function makeEnemy(type, x, z, wave) {
  const def = ENEMY_DEFS[type], s = scaleForWave(wave);
  let e;
  if (type === 'boss') {
    const tier = bossTier(wave), bs = bossStats(wave, { hp: def.hp, dmg: def.dmg, shotDmg: def.shotDmg, score: def.score });
    e = { id: nextId++, type, def, x, z, r: def.r, hp: bs.hp, maxHp: bs.hp, speed: def.speed * (1 + 0.03 * (tier - 1)), dmg: bs.dmg, shotDmg: bs.shotDmg, score: bs.score, isBoss: true, tier, name: bossNameFor(tier), cycle: 0, action: null, actionCd: 1.8, enraged: false, scale: 1 };
  } else {
    const sc = type === 'brute' ? 1 : 1;
    e = { id: nextId++, type, def, x, z, r: def.r, hp: def.hp * s.hp, maxHp: def.hp * s.hp, speed: def.speed * s.speed, dmg: def.dmg * s.dmg, shotDmg: (def.shotDmg || 0) * s.dmg, score: Math.round(def.score * (1 + 0.035 * (wave - 1))), isBoss: false, scale: sc };
  }
  Object.assign(e, { angle: 0, slow: 0, attackCd: 0, hitFlash: 0, dead: false, spawnT: 0, seed: rand(TAU), aimTimer: 0, shootCd: rand(0.8, 2.2), strafeDir: Math.random() < 0.5 ? -1 : 1, strafeCd: rand(1.2, 2.6), windup: 0, chargeCd: rand(1.8, 3.4), chargeDir: null, charging: false, chargeT: 0, recover: 0, tpCd: rand(2.5, 5), orbit: rand(TAU), runPhase: 0 });
  return e;
}
function spawnFromPortal(o) {
  const g = game, e = makeEnemy(o.type, o.x, o.z, g.wave);
  g.enemies.push(e);
  if (e.isBoss) {
    g.boss = e; engine.boss.root.visible = true; engine.boss.root.position.set(e.x, 0, e.z);
    engine.bossLight.position.set(e.x, 3.6, e.z); Sound.bossRoar(); g.shake = Math.max(g.shake, 10);
  }
  engine.spawnFloorRing(o.x, o.z, e.isBoss ? 5 : 1.8, e.isBoss ? 0xff5a3c : 0xff7a55, 0.45, 0, 0.07);
  engine.spawnParticles(o.x, 0.8, o.z, e.isBoss ? 40 : 8, e.isBoss ? 0xff7a45 : 0xff8a55, { speed: e.isBoss ? 7 : 3, life: 0.45, size: 0.2, up: 1.5 });
}
// ============================================================
// PLAYER ACTIONS
// ============================================================
function fireGauss() {
  const g = game, p = g.player, n = p.projectiles, base = Math.atan2(aimDir.x, aimDir.z), step = 0.055;
  for (let i = 0; i < n; i++) {
    const off = n === 1 ? 0 : (i - (n - 1) / 2) * step, a = base + off + rand(-0.012, 0.012), crit = Math.random() < p.critChance;
    g.bullets.push({ x: muzzle.x, z: muzzle.z, vx: Math.sin(a) * 48, vz: Math.cos(a) * 48, spd: 48, trav: 0, maxDist: g.aimFloorDist || 0, dmg: 30 * p.damageMult * (crit ? p.critMult : 1), crit, pierce: p.pierce, life: 1.25, hit: new Set(), dead: false });
  }
  p.fireTimer = p.fireInterval / (p.overdrive > 0 ? 1.85 : 1);
  p.muzzleFlash = 1; p.recoil = 1;
  engine.spawnParticles(muzzle.x, 1.36, muzzle.z, 2, 0x9dffc4, { speed: 4, life: 0.14, size: 0.12, angle: base + Math.PI, spread: 0.7 });
  engine.flashLightAt(muzzle.x, 1.7, muzzle.z, p.overdrive > 0 ? 0x86f4ff : 0x8dffc0, 7);
  g.shake = Math.max(g.shake, Math.min(1.2, 0.22 + n * 0.05));
  Sound.shoot();
}

// Hyperphase Sword: a wide melee cleave that also deflects enemy shots in the arc.
function trySword() {
  if (state !== 'playing' || !game) return;
  const g = game, p = g.player;
  if (p.swordTimer > 0 || p.dash) return;
  p.swordTimer = p.swordCooldown; p.swordAnim = 0.34;
  p.invuln = Math.max(p.invuln, 0.14);
  const base = Math.atan2(aimDir.x, aimDir.z), range = p.swordRange, half = p.swordArc || 1.9;
  const fx = Math.sin(base), fz = Math.cos(base);
  engine.spawnSlash(p.x, p.z, base, range, p.overdrive > 0 ? 0xd0fbff : 0xbef6ff, half);
  engine.spawnParticles(p.x + fx * range * 0.55, 1.15, p.z + fz * range * 0.55, 16, 0xbef6ff, { speed: 7, life: 0.3, size: 0.16, angle: base, spread: half * 1.6, up: 0.6 });
  engine.flashLightAt(p.x + fx * 1.6, 1.5, p.z + fz * 1.6, 0xbef6ff, 22);
  g.shake = Math.max(g.shake, 2.8);
  let hits = 0;
  for (const e of g.enemies) {
    if (e.dead || e.spawnT < 0.05) continue;
    const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz);
    if (d > range + e.r) continue;
    let da = Math.atan2(dx, dz) - base; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) > half + Math.atan2(e.r, Math.max(1.4, d)) * 0.5) continue;
    const crit = Math.random() < p.critChance + 0.08;
    damageEnemy(e, 95 * p.swordMult * (1 + (p.overdrive > 0 ? 0.4 : 0)) * (crit ? p.critMult : 1), { crit, color: '#bef6ff', fromX: p.x, fromZ: p.z, knock: 2.1, slow: 1.2, silent: true, marker: true });
    hits++;
  }
  let wiped = 0;
  for (const b of g.eBullets) {
    if (b.dead) continue;
    const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz);
    if (d > range + 0.4) continue;
    let da = Math.atan2(dx, dz) - base; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) > half) continue;
    b.dead = true; wiped++; engine.spawnParticles(b.x, 1.1, b.z, 2, 0xbef6ff, { speed: 3, life: 0.22, size: 0.13 });
  }
  if (wiped) g.eBullets = g.eBullets.filter((b) => !b.dead);
  if (hits) { g.hitMarker = 0.12; g.hitCrit = hits >= 2; addNumber(p.x, 2.8, p.z, hits >= 2 ? 'CLEAVE ×' + hits : 'SLASH', '#bef6ff', hits >= 2 ? 17 : 13, 0.7); }
  Sound.slash();
}

function tryTesla() {
  if (state !== 'playing' || !game) return;
  const g = game, p = g.player; if (p.teslaTimer > 0 || p.dash) return;
  let best = null, bd = Infinity;
  for (const e of g.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < p.teslaRange + e.r && d < bd) { bd = d; best = e; } }
  if (!best) { addNumber(p.x, 2.6, p.z, 'NO TARGET', '#8aa69c', 12, 0.55); Sound.warn(); return; }
  const hitSet = new Set(); let cur = best, count = 0;
  let sx = muzzle.x, sy = 1.36, sz = muzzle.z;
  while (cur && count < p.teslaChains) {
    count++; hitSet.add(cur.id);
    engine.spawnLightning(sx, sy, sz, cur.x, cur.isBoss ? 2.8 : 1.35, cur.z, count === 1 ? 0xb2f6ff : 0x62f4ff);
    engine.spawnParticles(cur.x, 1.35, cur.z, 4, 0x9ff4ff, { speed: 4, life: 0.28, size: 0.14 });
    damageEnemy(cur, p.teslaDmg * p.teslaMult * Math.pow(0.86, count - 1), { color: '#a9f2ff', fromX: sx, fromZ: sz, knock: count === 1 ? 0.6 : 0.25, silent: true, marker: true });
    sx = cur.x; sy = 1.35; sz = cur.z;
    let nxt = null, nd = 6.5;
    for (const e of g.enemies) { if (e.dead || hitSet.has(e.id)) continue; const d = Math.hypot(e.x - cur.x, e.z - cur.z); if (d < nd + e.r * 0.4 && d < nd) { nd = d; nxt = e; } }
    cur = nxt;
  }
  p.teslaTimer = p.teslaCooldown; g.shake = Math.max(g.shake, 3.5); g.hitMarker = 0.1; g.hitCrit = false; Sound.tesla();
}

function tryPhase() {
  if (state !== 'playing' || !game) return;
  const g = game, p = g.player; if (p.phaseTimer > 0 || p.dash) return;
  let dx = p.moveX, dz = p.moveZ;
  if (!dx && !dz) { dx = aimDir.x; dz = aimDir.z; }
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  p.dash = { dx, dz, remaining: p.phaseDistance, speed: p.phaseSpeed, hit: new Set(), hits: 0, trailT: 0 };
  p.phaseTimer = p.phaseCooldown; p.invuln = Math.max(p.invuln, 0.35);
  engine.spawnFloorRing(p.x, p.z, 1.9, 0xb9a2ff, 0.3, 0, 0.09);
  engine.spawnParticles(p.x, 1.2, p.z, 12, 0xb9a2ff, { speed: 4, life: 0.3, size: 0.16 });
  Sound.phase();
}
function updateDash(dt) {
  const g = game, p = g.player, d = p.dash, step = d.speed * dt;
  const res = moveEntity(p, d.dx * step, d.dz * step, p.r * 0.92, engine.obstacles);
  d.remaining -= step; d.trailT -= dt;
  if (d.trailT <= 0) {
    d.trailT = 0.022;
    engine.spawnParticles(p.x + rand(-0.2, 0.2), rand(0.5, 2.0), p.z + rand(-0.2, 0.2), 2, 0x9ff4ff, { speed: 0.5, life: 0.32, size: 0.2, up: 0.5 });
  }
  for (const e of g.enemies) {
    if (e.dead || d.hit.has(e.id)) continue;
    if (Math.hypot(e.x - p.x, e.z - p.z) < e.r + 0.95) {
      d.hit.add(e.id); d.hits++;
      damageEnemy(e, p.phaseDamage * p.phaseDmgMult, { color: '#b7f6ff', fromX: p.x - d.dx, fromZ: p.z - d.dz, knock: 1.7, silent: true, marker: true });
    }
  }
  p.invuln = Math.max(p.invuln, 0.06);
  if (d.remaining <= 0 || res.blocked) {
    p.dash = null; engine.spawnFloorRing(p.x, p.z, 1.3, 0x9dffc4, 0.25, 0, 0.09);
  }
}

function tryPulse() {
  if (state !== 'playing' || !game) return;
  const g = game, p = g.player; if (p.pulseTimer > 0) return;
  p.pulseTimer = p.pulseCooldown;
  const R = p.pulseRadius;
  engine.spawnFloorRing(p.x, p.z, R, 0xffe27a, 0.55, 0, 0.1);
  engine.spawnFloorRing(p.x, p.z, R * 0.72, 0xb6ff6a, 0.42, 0.06, 0.1);
  engine.spawnParticles(p.x, 0.7, p.z, 46, 0xffe27a, { speed: R * 2.1, life: 0.5, size: 0.2, up: 0.9 });
  engine.flashLightAt(p.x, 1.6, p.z, 0xffe27a, 70);
  g.shake = Math.max(g.shake, 7); Sound.pulse();
  let hits = 0;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - p.x, e.z - p.z) || 1;
    if (d < R + e.r) {
      const falloff = 1 - 0.3 * Math.min(1, d / R);
      damageEnemy(e, p.pulseDamage * p.pulseMult * falloff, { color: '#ffe27a', fromX: p.x, fromZ: p.z, knock: 3.2, slow: 2.0, silent: true, marker: true });
      hits++;
    }
  }
  let wiped = 0;
  for (const b of g.eBullets) {
    if (b.dead) continue;
    if (Math.hypot(b.x - p.x, b.z - p.z) < R + (b.size || 0.55) * 0.5) {
      b.dead = true; wiped++;
      engine.spawnParticles(b.x, 1.1, b.z, 2, 0xffe27a, { speed: 3, life: 0.25, size: 0.14 });
    }
  }
  if (wiped) { g.eBullets = g.eBullets.filter((b) => !b.dead); Sound.cancel(); }
  if (p.pulseHeal > 0 && hits > 0) {
    const heal = Math.min(p.maxHp - p.hp, p.pulseHeal * hits);
    if (heal > 0) { p.hp += heal; addNumber(p.x, 2.7, p.z, '+' + Math.round(heal), '#74ffad', 16, 0.9); }
  }
}

// ============================================================
// DAMAGE, DEATH, PICKUPS
// ============================================================
function damageEnemy(e, amount, opts = {}) {
  if (e.dead || !game) return;
  const g = game, dmg = Math.max(1, amount);
  e.hp -= dmg; e.hitFlash = 1;
  if (opts.slow) e.slow = Math.max(e.slow, opts.slow);
  if (opts.knock && opts.fromX !== undefined) {
    const dx = e.x - opts.fromX, dz = e.z - opts.fromZ, d = Math.hypot(dx, dz) || 1;
    const k = opts.knock / (e.isBoss ? 7 : e.type === 'brute' ? 2.2 : 1);
    moveEntity(e, dx / d * k, dz / d * k, e.r * (e.isBoss ? 0.72 : 0.86), engine.obstacles);
  }
  const crit = !!opts.crit;
  const y = e.isBoss ? 3.9 : e.type === 'brute' ? 3.05 : e.type === 'gunner' ? 2.35 : 2.05;
  addNumber(e.x + rand(-0.25, 0.25), y, e.z, crit ? Math.round(dmg) + '!' : String(Math.round(dmg)), crit ? '#ffe27a' : (opts.color || '#d9ffe8'), crit ? 21 : 15, crit ? 0.8 : 0.62);
  engine.spawnParticles(e.x, e.isBoss ? 2.4 : 1.2, e.z, crit ? 6 : 2, opts.color ? parseInt(opts.color.slice(1), 16) : 0x9dffc4, { speed: 4, life: 0.26, size: 0.13 });
  if (opts.marker) { g.hitMarker = 0.11; g.hitCrit = crit; }
  if (!opts.silent) Sound.hit();
  if (e.hp <= 0) killEnemy(e, opts);
}

function killEnemy(e, opts = {}) {
  if (e.dead) return;
  const g = game, p = g.player;
  e.dead = true; g.kills++; g.combo++; g.comboTimer = 2.8; if (g.combo > g.comboMax) g.comboMax = g.combo;
  const mult = 1 + Math.min(g.combo, 40) * 0.1, gain = Math.round(e.score * mult);
  g.score += gain;
  if (p.lifesteal > 0 && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.lifesteal);
  if (e.isBoss) {
    g.boss = null; engine.bossLight.intensity = 0; engine.updateBossVisual(null);
    engine.spawnFloorRing(e.x, e.z, 11, 0xffb35a, 0.85, 0, 0.1); engine.spawnFloorRing(e.x, e.z, 7, 0xff5a3c, 0.65, 0.05, 0.1);
    engine.spawnParticles(e.x, 2.4, e.z, 80, 0xff8a4a, { speed: 11, life: 0.95, size: 0.32, up: 3 });
    engine.spawnParticles(e.x, 2.4, e.z, 30, 0xffe27a, { speed: 7, life: 1.2, size: 0.24, up: 2 });
    engine.flashLightAt(e.x, 3, e.z, 0xffb35a, 90);
    dropPickup('repair', e.x - 1.3, e.z + 0.5); dropPickup('overdrive', e.x + 1.3, e.z + 0.5);
    addNumber(e.x, 4.6, e.z, 'WARLORD SLAIN', '#ffd166', 28, 1.7);
    g.shake = Math.max(g.shake, 13); Sound.bossDie();
  } else {
    const col = e.def.color;
    engine.spawnParticles(e.x, 1.1, e.z, e.r > 0.9 ? 22 : 9, col, { speed: e.r > 0.9 ? 6.5 : 4.2, life: 0.5, size: 0.19, up: 1.2 });
    engine.spawnFloorRing(e.x, e.z, e.r * 2.4, col, 0.28, 0, 0.065);
    g.shake = Math.max(g.shake, e.r > 0.9 ? 4.5 : 1.2); Sound.kill();
  }
  addNumber(e.x, (e.isBoss ? 4.2 : 2.3) + rand(0, 0.3), e.z, '+' + gain, mult > 1.05 ? '#ffe27a' : '#c9ffe0', e.isBoss ? 22 : 13, e.isBoss ? 1.4 : 0.7);
  const chance = 0.13 + p.dropBonus + (p.hp / p.maxHp < 0.4 ? 0.05 : 0);
  if (!e.isBoss && Math.random() < chance) dropPickup(Math.random() < (p.hp / p.maxHp < 0.55 ? 0.7 : 0.5) ? 'repair' : 'overdrive', e.x, e.z);
}

function hurtPlayer(raw, sx, sz, knock = 1.2) {
  const g = game, p = g.player;
  if (!g || state !== 'playing' || p.dash || p.invuln > 0 || p.hp <= 0) return;
  const dmg = Math.max(1, raw * (1 - p.armor));
  p.hp -= dmg; p.lastHit = g.time; p.invuln = 0.6;
  const dx = p.x - sx, dz = p.z - sz, d = Math.hypot(dx, dz) || 1;
  moveEntity(p, dx / d * knock, dz / d * knock, p.r, engine.obstacles);
  g.shake = Math.max(g.shake, 6.5); g.hurtFlash = 1;
  addNumber(p.x + rand(-0.25, 0.25), 2.7, p.z, '-' + Math.round(dmg), '#ff7b7b', 17, 0.8);
  engine.spawnParticles(p.x, 1.3, p.z, 10, 0xff6b6b, { speed: 4.5, life: 0.35, size: 0.17, up: 1 });
  Sound.hurt();
  if (p.hp <= 0) endRun();
}

function dropPickup(type, x, z) {
  const g = game;
  const u = { x: clamp(x, -30, 30), z: clamp(z, -30, 30), type, t: 0, life: 16, vx: rand(-1.2, 1.2), vz: rand(-1.2, 1.2), seed: rand(TAU), dead: false };
  resolveEntity(u, 0.45, engine.obstacles);
  u.group = engine.createPickup(type, u.x, u.z, u.seed); g.pickups.push(u);
}
function removePickup(u) { if (u.group) { engine.scene.remove(u.group); engine.tempObjects.delete(u.group); } }
function applyPickup(u) {
  const g = game, p = g.player; Sound.pickup();
  if (u.type === 'repair') {
    const heal = Math.min(25, p.maxHp - p.hp); p.hp += heal;
    addNumber(p.x, 2.6, p.z, heal > 0 ? '+' + Math.round(heal) + ' INTEGRITY' : 'INTEGRITY FULL', '#74ffad', 16, 0.9);
    engine.spawnFloorRing(p.x, p.z, 1.9, 0x74ffad, 0.35, 0, 0.09);
    engine.spawnParticles(p.x, 1.2, p.z, 14, 0x74ffad, { speed: 3.5, life: 0.4, size: 0.16, up: 1.4 });
  } else {
    p.overdrive = 7 + p.overdriveBonus;
    addNumber(p.x, 2.7, p.z, 'OVERDRIVE', '#7be9ff', 18, 1.0);
    engine.spawnFloorRing(p.x, p.z, 2.3, 0x62f4ff, 0.4, 0, 0.09);
    engine.spawnParticles(p.x, 1.2, p.z, 18, 0x62f4ff, { speed: 4, life: 0.45, size: 0.17, up: 1.4 });
  }
}
function updatePickups(dt) {
  const g = game, p = g.player;
  for (const u of g.pickups) {
    if (u.dead) continue;
    u.t += dt; u.life -= dt;
    u.x += u.vx * dt; u.z += u.vz * dt;
    const damp = Math.exp(-3 * dt); u.vx *= damp; u.vz *= damp;
    const dx = p.x - u.x, dz = p.z - u.z, d = Math.hypot(dx, dz) || 1;
    if (d < p.pickupRadius || u.t > 6) { const pull = (u.t > 6 ? 5.5 : 8.5) * dt; u.x += dx / d * Math.min(pull, d); u.z += dz / d * Math.min(pull, d); }
    resolveEntity(u, 0.45, engine.obstacles);
    if (d < p.r + 0.7) { applyPickup(u); u.dead = true; removePickup(u); }
    else if (u.life <= 0) { u.dead = true; removePickup(u); }
  }
  if (g.pickups.length) g.pickups = g.pickups.filter((u) => !u.dead);
}

function spawnEnemyBullet(x, z, angle, speed, dmg, color, size = 0.55) {
  game.eBullets.push({ x, z, vx: Math.sin(angle) * speed, vz: Math.cos(angle) * speed, dmg, color, size, life: 6, dead: false });
}
function fireEnemyVolley(e, angle, count, step, speed, dmg, color, size = 0.55) {
  const ox = e.x + Math.sin(angle) * e.r * 0.8, oz = e.z + Math.cos(angle) * e.r * 0.8;
  for (let i = 0; i < count; i++) spawnEnemyBullet(ox, oz, angle + (i - (count - 1) / 2) * step + rand(-0.02, 0.02), speed, dmg, color, size);
  engine.spawnParticles(ox, 1.2, oz, count * 2, color, { speed: 3, life: 0.25, size: 0.15 });
}
// ============================================================
// ENEMY AI
// ============================================================
function moveEnemy(e, ux, uz, amt) {
  return moveEntity(e, ux * amt, uz * amt, e.r * (e.isBoss ? 0.72 : 0.86), engine.obstacles);
}

function updateGunner(e, dt, dx, dz, d) {
  const slowF = e.slow > 0 ? 0.48 : 1;
  if (e.aimTimer > 0) {
    e.aimTimer -= dt;
    if (e.aimTimer <= 0) {
      fireEnemyVolley(e, e.angle, game.wave >= 10 ? 3 : 1, 0.15, 10.5, e.shotDmg, 0xffa14a);
      e.shootCd = rand(1.6, 2.4); Sound.enemyShoot();
    }
    return;
  }
  e.shootCd -= dt;
  if (e.shootCd <= 0 && d < 15) { e.aimTimer = 0.45; return; }
  e.strafeCd -= dt; if (e.strafeCd <= 0) { e.strafeDir *= -1; e.strafeCd = rand(1.2, 2.6); }
  const tx = -dz / d * e.strafeDir, tz = dx / d * e.strafeDir;
  let mx = tx * 0.45, mz = tz * 0.45;
  if (d > 8.6) { mx += dx / d * 0.85; mz += dz / d * 0.85; }
  else if (d < 5.6) { mx -= dx / d * 0.95; mz -= dz / d * 0.95; }
  moveEnemy(e, mx, mz, e.speed * slowF * dt);
}

function updateSorcerer(e, dt, dx, dz, d) {
  const g = game, p = g.player, slowF = e.slow > 0 ? 0.48 : 1;
  e.tpCd -= dt;
  if (e.tpCd <= 0 && d < 15 && e.aimTimer <= 0) {
    e.tpCd = rand(4.6, 6.2);
    const ox = e.x, oz = e.z; let nx = e.x, nz = e.z;
    for (let k = 0; k < 20; k++) {
      const a = rand(TAU), rd = rand(9, 12.5);
      const tx = clamp(p.x + Math.sin(a) * rd, -30, 30), tz = clamp(p.z + Math.cos(a) * rd, -30, 30);
      if (Math.hypot(tx - p.x, tz - p.z) > 6.2 && clearAt(tx, tz, 0.95, engine.obstacles)) { nx = tx; nz = tz; break; }
    }
    e.x = nx; e.z = nz;
    engine.spawnFloorRing(ox, oz, 1.7, 0xc084ff, 0.4, 0, 0.08); engine.spawnFloorRing(nx, nz, 1.7, 0xc084ff, 0.4, 0, 0.08);
    engine.spawnParticles(ox, 1.2, oz, 10, 0xc084ff, { speed: 4, life: 0.4, size: 0.16 });
    engine.spawnParticles(nx, 1.2, nz, 10, 0xc084ff, { speed: 4, life: 0.4, size: 0.16 });
    Sound.blink(); return;
  }
  if (e.aimTimer > 0) {
    e.aimTimer -= dt;
    if (e.aimTimer <= 0) { fireEnemyVolley(e, e.angle, 5, 0.2, 7.5, e.shotDmg, 0xd78bff, 0.5); e.shootCd = rand(2.2, 3.0); Sound.enemyShoot(); }
    return;
  }
  e.shootCd -= dt; if (e.shootCd <= 0 && d < 14) { e.aimTimer = 0.52; return; }
  e.strafeCd -= dt; if (e.strafeCd <= 0) { e.strafeDir *= -1; e.strafeCd = rand(1.2, 2.4); }
  const tx = -dz / d, tz = dx / d, radial = d > 9.5 ? 1 : d < 7 ? -1 : 0;
  moveEnemy(e, (dx / d) * radial * 0.75 + tx * e.strafeDir, (dz / d) * radial * 0.75 + tz * e.strafeDir, e.speed * slowF * dt * 0.8);
}

function updateBrute(e, dt, dx, dz, d) {
  const g = game, slowF = e.slow > 0 ? 0.48 : 1;
  if (e.recover > 0) { e.recover -= dt; return; }
  if (e.charging) {
    e.chargeT -= dt; const res = moveEnemy(e, e.chargeDir.x, e.chargeDir.z, 15 * slowF * dt);
    if (Math.random() < dt * 24) engine.spawnParticles(e.x, 0.8, e.z, 2, 0xff9b5a, { speed: 2, life: 0.35, size: 0.22, up: 0.6 });
    if (e.chargeT <= 0 || res.blocked) {
      e.charging = false; e.recover = 0.55; e.chargeCd = rand(3.0, 4.0);
      g.shake = Math.max(g.shake, 4);
      engine.spawnFloorRing(e.x, e.z, 2.4, 0xff9b5a, 0.35, 0, 0.07);
      if (res.blocked) Sound.slam();
    }
    return;
  }
  if (e.windup > 0) {
    e.windup -= dt;
    if (e.windup <= 0) { e.charging = true; e.chargeT = 0.42; Sound.bruteCharge(); }
    return;
  }
  if (d > e.r + 0.7) moveEnemy(e, dx / d, dz / d, e.speed * slowF * dt);
  e.chargeCd -= dt;
  if (e.chargeCd <= 0 && d < 13) { e.windup = 0.7; e.chargeDir = { x: dx / d, z: dz / d }; e.chargeCd = 999; Sound.warn(); }
}

function updateBoss(e, dt, dx, dz, d) {
  const g = game, p = g.player;
  if (!e.enraged && e.hp < e.maxHp * 0.32) {
    e.enraged = true; e.speed *= 1.2; e.actionCd = Math.min(e.actionCd, 0.6); e.attackCd = 0.4;
    engine.spawnFloorRing(e.x, e.z, 6.5, 0xff5a3c, 0.7, 0, 0.09);
    engine.spawnParticles(e.x, 2.4, e.z, 40, 0xff7a45, { speed: 9, life: 0.7, size: 0.26, up: 2.5 });
    engine.flashLightAt(e.x, 3, e.z, 0xff5a2a, 70);
    Sound.bossRoar(); g.shake = Math.max(g.shake, 9); addNumber(e.x, 4.8, e.z, 'ENRAGED', '#ff8c5a', 20, 1.2);
  }
  e.angle = Math.atan2(dx, dz);
  const slowF = e.slow > 0 ? 0.55 : 1, a = e.action;
  if (a) {
    a.t += dt;
    if (a.type === 'volley') {
      if (a.t < 0.52) e.angle = Math.atan2(dx, dz);
      if (!a.fired && a.t >= 0.52) {
        a.fired = true; fireEnemyVolley(e, e.angle, e.enraged ? 7 : 5, e.enraged ? 0.12 : 0.14, 11, e.shotDmg, 0xff7a3d, 0.62);
        g.shake = Math.max(g.shake, 3.5); Sound.bossShot(); engine.flashLightAt(e.x, 2.6, e.z, 0xff7a3d, 35);
      }
      if (a.t >= 0.95) { e.action = null; e.actionCd = e.enraged ? 0.68 : 0.98; }
    } else if (a.type === 'nova') {
      if (!a.fired && a.t >= 0.86) {
        a.fired = true; const n = e.enraged ? 22 : 16, off = Math.random() * TAU;
        for (let i = 0; i < n; i++) spawnEnemyBullet(e.x, e.z, off + i * TAU / n, 8, e.shotDmg * 0.92, 0xff4d5c, 0.68);
        engine.spawnFloorRing(e.x, e.z, 7, 0xff5a3c, 0.5, 0, 0.09); g.shake = Math.max(g.shake, 8); Sound.bossNova();
      }
      if (a.t >= 1.2) { e.action = null; e.actionCd = e.enraged ? 0.62 : 0.92; }
    } else if (a.type === 'summon') {
      if (!a.fired && a.t >= 0.35) {
        a.fired = true;
        let count = 3 + Math.min(2, Math.floor(e.tier / 2)) + (e.enraged ? 1 : 0);
        if (g.enemies.length > SWARM.maxEnemies - 70) count = Math.min(count, 2);
        const pool = e.tier >= 2 ? ['cultist', 'hound', 'gunner'] : ['cultist', 'hound'];
        for (let i = 0; i < count; i++) {
          const ang = e.orbit + i * TAU / count + rand(-0.3, 0.3), rd = rand(4.5, 7);
          const q = { x: clamp(e.x + Math.sin(ang) * rd, -29, 29), z: clamp(e.z + Math.cos(ang) * rd, -29, 29) };
          resolveEntity(q, 1.0, engine.obstacles);
          addPortal(pick(pool), q.x, q.z, 0.7, true);
        }
        Sound.bossSummon();
      }
      if (a.t >= 1.05) { e.action = null; e.actionCd = e.enraged ? 0.62 : 0.92; }
    } else if (a.type === 'charge') {
      e.angle = Math.atan2(a.dir.x, a.dir.z);
      if (a.t >= 0.62 && a.t < 1.16) {
        if (!a.fired) { a.fired = true; Sound.bruteCharge(); }
        const step = 12 * (e.speed / 1.65) * dt;
        const res = moveEntity(e, a.dir.x * step, a.dir.z * step, e.r * 0.72, engine.obstacles);
        if (Math.random() < dt * 26) engine.spawnParticles(e.x, 1.2, e.z, 2, 0xff7a45, { speed: 3, life: 0.35, size: 0.24, up: 0.8 });
        if (res.blocked) {
          if (!a.slammed) { a.slammed = true; g.shake = Math.max(g.shake, 9); engine.spawnFloorRing(e.x, e.z, 3.6, 0xff8a4a, 0.4, 0, 0.08); Sound.slam(); }
          a.t = Math.max(a.t, 1.02);
        }
      } else if (a.t >= 1.3) { e.action = null; e.actionCd = e.enraged ? 0.68 : 1.0; }
    }
    return;
  }
  e.actionCd -= dt;
  if (d > 6.5) moveEnemy(e, dx / d, dz / d, e.speed * slowF * dt);
  if (e.actionCd <= 0) {
    let type = BOSS_SEQ[e.cycle % BOSS_SEQ.length]; e.cycle++;
    if (type === 'summon' && g.enemies.length > SWARM.maxEnemies - 50) type = 'volley';
    if (type === 'charge' && d > 22) type = 'volley';
    e.action = { type, t: 0, fired: false };
    if (type === 'charge') { e.action.dir = { x: dx / d, z: dz / d }; e.action.slammed = false; addNumber(e.x, 4.9, e.z, 'CHARGE!', '#ff9b6f', 17, 0.7); }
    else if (type === 'nova') addNumber(e.x, 4.9, e.z, 'NOVA!', '#ff9b6f', 17, 0.7);
    else if (type === 'summon') addNumber(e.x, 4.9, e.z, 'SUMMON!', '#ff9b6f', 17, 0.7);
    Sound.warn();
  }
}

function updateEnemies(dt) {
  const g = game, p = g.player, t = g.time;
  for (let i = 0; i < g.enemies.length; i++) {
    const e = g.enemies[i]; if (e.dead) continue;
    e.spawnT += dt; e.hitFlash = Math.max(0, e.hitFlash - dt); e.slow = Math.max(0, e.slow - dt); e.attackCd = Math.max(0, e.attackCd - dt);
    let dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1;
    e.angle = Math.atan2(dx, dz);
    if (e.isBoss) updateBoss(e, dt, dx, dz, d);
    else {
      const slowF = e.slow > 0 ? 0.48 : 1;
      switch (e.type) {
        case 'cultist': if (d > e.r + 0.6) moveEnemy(e, dx / d, dz / d, e.speed * slowF * dt); break;
        case 'hound': {
          const a = e.angle + Math.sin(t * 8 + e.seed) * 0.55 * clamp(d / 4.5, 0.12, 1);
          if (d > e.r + 0.55) moveEnemy(e, Math.sin(a), Math.cos(a), e.speed * slowF * dt);
          break;
        }
        case 'gunner': updateGunner(e, dt, dx, dz, d); break;
        case 'sorcerer': updateSorcerer(e, dt, dx, dz, d); break;
        case 'brute': updateBrute(e, dt, dx, dz, d); break;
      }
    }
    if (e.spawnT > 0.2) {
      dx = p.x - e.x; dz = p.z - e.z; d = Math.hypot(dx, dz) || 1;
      e.angle = Math.atan2(dx, dz);
      if (e.charging) e.angle = Math.atan2(e.chargeDir.x, e.chargeDir.z);
      if (e.isBoss && e.action && e.action.type === 'charge') e.angle = Math.atan2(e.action.dir.x, e.action.dir.z);
      const charging = e.charging || (e.isBoss && e.action && e.action.type === 'charge' && e.action.t >= 0.62 && e.action.t < 1.16);
      if (!p.dash && p.invuln <= 0 && e.attackCd <= 0 && e.spawnT > 0.35 && d < e.r + p.r + 0.2) {
        hurtPlayer(e.dmg * (charging ? 1.3 : 1), e.x, e.z, 1.5);
        e.attackCd = 0.8;
        if (e.charging) { e.charging = false; e.recover = 0.55; e.chargeCd = rand(3.0, 4.0); }
        if (state !== 'playing') return;
      }
    }
  }
  // soft separation (spatial hash grid so mega swarms stay fast)
  const list = g.enemies, n = list.length, cell = 3.2;
  const grid = g._grid || (g._grid = new Map());
  grid.clear();
  const keyOf = (cx, cz) => ((cx + 512) << 10) | (cz + 512);
  for (let i = 0; i < n; i++) {
    const a = list[i]; if (a.dead) continue;
    const key = keyOf(Math.floor(a.x / cell), Math.floor(a.z / cell));
    let bucket = grid.get(key); if (!bucket) { bucket = []; grid.set(key, bucket); }
    bucket.push(i);
  }
  for (let i = 0; i < n; i++) {
    const a = list[i]; if (a.dead) continue;
    const cxA = Math.floor(a.x / cell), czA = Math.floor(a.z / cell);
    for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
      const bucket = grid.get(keyOf(cxA + ox, czA + oz)); if (!bucket) continue;
      for (let k = 0; k < bucket.length; k++) {
        const bi = bucket[k]; if (bi <= i) continue;
        const b = list[bi]; if (b.dead) continue;
        const dx = b.x - a.x, dz = b.z - a.z, min = (a.r + b.r) * 0.85;
        if (dx > min || dx < -min || dz > min || dz < -min) continue;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min && d2 > 0.0001) {
          const d = Math.sqrt(d2), push = (min - d) * 0.5, nx = dx / d, nz = dz / d;
          const am = a.isBoss ? 0 : (b.isBoss ? 1 : 0.75), bm = b.isBoss ? 0 : (a.isBoss ? 1 : 0.75);
          a.x -= nx * push * am; a.z -= nz * push * am; b.x += nx * push * bm; b.z += nz * push * bm;
        }
      }
    }
  }
  for (let i = 0; i < n; i++) { const e = list[i]; if (!e.dead) resolveEntity(e, e.r * (e.isBoss ? 0.72 : 0.86), engine.obstacles); }
  let w = 0;
  for (let i = 0; i < n; i++) if (!list[i].dead) list[w++] = list[i];
  list.length = w;
}
// ============================================================
// PER-FRAME GAME UPDATE
// ============================================================
function segCircleXZ(x1, z1, x2, z2, cx, cz, r) {
  const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1;
  let t = ((cx - x1) * dx + (cz - z1) * dz) / l2; t = clamp(t, 0, 1);
  const px = x1 + dx * t, pz = z1 + dz * t, ex = cx - px, ez = cz - pz;
  return ex * ex + ez * ez <= r * r;
}
function updatePlayer(dt) {
  const g = game, p = g.player;
  p.fireTimer = Math.max(0, p.fireTimer - dt); p.teslaTimer = Math.max(0, p.teslaTimer - dt);
  p.phaseTimer = Math.max(0, p.phaseTimer - dt); p.pulseTimer = Math.max(0, p.pulseTimer - dt);
  p.swordTimer = Math.max(0, p.swordTimer - dt); p.swordAnim = Math.max(0, p.swordAnim - dt);
  p.invuln = Math.max(0, p.invuln - dt); if (p.overdrive > 0) p.overdrive = Math.max(0, p.overdrive - dt);
  const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const yaw = camS.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
  let mx = fx * f + rx * s, mz = fz * f + rz * s; const ml = Math.hypot(mx, mz);
  if (ml > 0) { mx /= ml; mz /= ml; }
  p.moveX = mx; p.moveZ = mz; p.moving = ml > 0;
  if (p.dash) updateDash(dt);
  else {
    const speed = 5.7 * p.speedMult * (p.overdrive > 0 ? 1.06 : 1);
    if (p.moving) moveEntity(p, mx * speed * dt, mz * speed * dt, p.r, engine.obstacles);
    if (p.moving) {
      p.stepT -= dt;
      if (p.stepT <= 0) { p.stepT = 0.1; engine.spawnParticles(p.x + rand(-0.25, 0.25), 0.12, p.z + rand(-0.25, 0.25), 1, 0x4fd096, { speed: 0.6, life: 0.35, size: 0.13, up: 0.5 }); }
    }
  }
  if (g.time - p.lastHit > 4 && p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
  if (g.hpLag < p.hp) g.hpLag = p.hp; else g.hpLag = Math.max(p.hp, g.hpLag - dt * (p.maxHp * 0.3 + 18));
}

function updatePortals(dt) {
  const g = game; if (!g.portals.length) return;
  engine.animatePortals(g.portals, dt, g.time);
  let w = 0;
  for (let i = 0; i < g.portals.length; i++) {
    const o = g.portals[i]; o.t += dt;
    if (Math.random() < dt * 9) engine.spawnParticles(o.x + rand(-1, 1), 0.2, o.z + rand(-1, 1), 1, 0xff8a55, { speed: 0.8, life: 0.5, size: 0.15, up: 1.2 });
    if (o.t >= o.dur) { spawnFromPortal(o); engine.releasePortal(o); }
    else g.portals[w++] = o;
  }
  g.portals.length = w;
}

function updateBullets(dt) {
  const g = game, p = g.player, bs = g.bullets;
  let w = 0;
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i]; if (b.dead) continue;
    const ox = b.x, oz = b.z;
    b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
    b.trav = (b.trav || 0) + (b.spd || 48) * dt;
    if (b.maxDist > 0 && b.trav >= b.maxDist) {
      b.dead = true;
      engine.spawnParticles(b.x, 0.16, b.z, 4, 0x9dffc4, { speed: 2.6, life: 0.22, size: 0.11, up: 0.7 });
      continue;
    }
    if (b.life <= 0 || Math.abs(b.x) > 38 || Math.abs(b.z) > 38) { b.dead = true; continue; }
    if (segmentBlocked(ox, oz, b.x, b.z, 0.1, engine.obstacles)) { b.dead = true; engine.spawnParticles(b.x, 1.3, b.z, 2, 0x9dffc4, { speed: 3, life: 0.16, size: 0.1 }); continue; }
    for (let k = 0; k < g.enemies.length; k++) {
      const e = g.enemies[k]; if (e.dead || e.spawnT < 0.05 || b.hit.has(e.id)) continue;
      if (segCircleXZ(b.x, b.z, ox, oz, e.x, e.z, e.r + 0.22)) {
        b.hit.add(e.id);
        damageEnemy(e, b.dmg, { crit: b.crit, color: b.crit ? '#ffe27a' : '#9dffc4', fromX: ox, fromZ: oz, knock: b.crit ? 0.85 : 0.45, marker: true });
        if (b.pierce > 0) b.pierce--; else { b.dead = true; break; }
      }
    }
    if (!b.dead) bs[w++] = b;
  }
  bs.length = w;
}

function updateEBullets(dt) {
  const g = game, p = g.player, bs = g.eBullets; if (!bs.length) return;
  let w = 0;
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i]; if (b.dead) continue;
    const ox = b.x, oz = b.z;
    b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
    if (b.life <= 0 || Math.abs(b.x) > 38 || Math.abs(b.z) > 38) { b.dead = true; continue; }
    if (segmentBlocked(ox, oz, b.x, b.z, (b.size || 0.55) * 0.3, engine.obstacles)) { b.dead = true; engine.spawnParticles(b.x, 1.1, b.z, 2, b.color || 0xff7a3d, { speed: 2.5, life: 0.2, size: 0.11 }); continue; }
    if (!p.dash && p.invuln <= 0) {
      const rr = (b.size || 0.55) * 0.5 + p.r - 0.28, dx = b.x - p.x, dz = b.z - p.z;
      if (dx * dx + dz * dz < rr * rr) {
        hurtPlayer(b.dmg, b.x - b.vx * 0.05, b.z - b.vz * 0.05, 0.5); b.dead = true;
        if (state !== 'playing') return;
      }
    }
    if (!b.dead) bs[w++] = b;
  }
  bs.length = w;
}

function updateTelegraphs() {
  const g = game; engine.beginTelegraphs();
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < g.enemies.length; i++) {
      const e = g.enemies[i]; if (e.dead || e.spawnT < 0.2) continue;
      if (pass === 0) {
        if (e.isBoss) {
          const a = e.action; if (!a) continue;
          if (a.type === 'volley' && a.t < 0.52) {
            const k = a.t / 0.52, n = e.enraged ? 7 : 5, step = e.enraged ? 0.12 : 0.14;
            for (let j = 0; j < n; j++) engine.addTelegraph(e.x, e.z, e.angle + (j - (n - 1) / 2) * step, 12.5, 0.34, 0xff8a4a, 0.15 + 0.35 * k);
          } else if (a.type === 'nova' && a.t < 0.86) {
            const k = a.t / 0.86; engine.showNovaRing(e.x, e.z, 3.8 + 3.2 * k, 0.2 + 0.5 * k);
          } else if (a.type === 'charge' && a.t < 0.62) {
            const k = a.t / 0.62; engine.addTelegraph(e.x, e.z, Math.atan2(a.dir.x, a.dir.z), 17, 2.3, 0xff7a45, 0.18 + 0.42 * k);
          }
        } else if (e.type === 'brute') {
          if (e.windup > 0 && e.chargeDir) { const k = 1 - e.windup / 0.7; engine.addTelegraph(e.x, e.z, Math.atan2(e.chargeDir.x, e.chargeDir.z), 12, 1.5, 0xff8a4a, 0.14 + 0.34 * k); }
          else if (e.charging && e.chargeDir) engine.addTelegraph(e.x, e.z, Math.atan2(e.chargeDir.x, e.chargeDir.z), 4, 1.1, 0xffa05a, 0.22);
        }
      } else if (!e.isBoss) {
        if (e.type === 'gunner' && e.aimTimer > 0) { const k = 1 - e.aimTimer / 0.45; engine.addTelegraph(e.x, e.z, e.angle, 6.4, 0.16, 0xffa14a, 0.1 + 0.3 * k); }
        else if (e.type === 'sorcerer' && e.aimTimer > 0) { const k = 1 - e.aimTimer / 0.52; for (let j = 0; j < 5; j++) engine.addTelegraph(e.x, e.z, e.angle + (j - 2) * 0.2, 5.6, 0.15, 0xd78bff, 0.08 + 0.24 * k); }
      }
    }
  }
  engine.endTelegraphs();
}

function updateWaveFlow(dt) {
  const g = game, p = g.player;
  if (g.pending.length) {
    for (let i = 0; i < g.pending.length; i++) g.pending[i].delay -= dt;
    while (g.pending.length && g.pending[0].delay <= 0 && g.portals.length < SWARM.maxPortals && (g.enemies.length + g.portals.length) < SWARM.spawnCap) {
      const s = g.pending.shift(); addPortal(s.type, s.x, s.z, null, false);
    }
  }
  if (g.waveActive) {
    let remaining = g.pending.length + g.portals.length;
    for (let i = 0; i < g.enemies.length; i++) if (!g.enemies[i].dead) remaining++;
    if (remaining === 0) {
      g.waveActive = false; g.boonPending = true; g.intermission = 1.05;
      g.waveBonus = Math.round(120 * g.wave + 60); g.score += g.waveBonus; g.lastClearBoss = g.wave % 5 === 0;
      Sound.pickup(); engine.spawnFloorRing(p.x, p.z, 4.2, 0x74ffad, 0.6, 0, 0.09);
      addNumber(p.x, 2.9, p.z, 'WAVE CLEAR +' + g.waveBonus, '#b6ff6a', 19, 1.2);
    }
  } else if (g.boonPending) {
    g.intermission -= dt; if (g.intermission <= 0) openBoon();
  } else if (g.betweenWaves) {
    g.intermission -= dt; if (g.intermission <= 0) { g.betweenWaves = false; startWave(g.wave + 1); }
  }
}

function updateGame(dt) {
  const g = game, p = g.player;
  g.time += dt;
  if (g.comboTimer > 0) { g.comboTimer -= dt; if (g.comboTimer <= 0) { g.comboTimer = 0; g.combo = 0; } }
  g.shake *= Math.exp(-9 * dt); if (g.shake < 0.06) g.shake = 0;
  g.hurtFlash = Math.max(0, g.hurtFlash - dt * 2.2); g.hitMarker = Math.max(0, g.hitMarker - dt);
  // start next wave / pending spawns (first frame before player update so timers are live)
  updateWaveFlow(dt);
  if (state !== 'playing') return;
  updatePlayer(dt);
  updateCamera(dt);
  computeAim(dt);
  if (input.fire && p.fireTimer <= 0 && !p.dash) fireGauss();
  updatePortals(dt);
  updateEnemies(dt);
  if (state !== 'playing') return;
  updateBullets(dt);
  if (state !== 'playing') return;
  updateEBullets(dt);
  if (state !== 'playing') return;
  updatePickups(dt);
  if (state !== 'playing') return;
  // numbers
  const ns = g.numbers; let nw = 0;
  for (let i = 0; i < ns.length; i++) {
    const n = ns[i]; n.life -= dt; if (n.life <= 0) continue;
    n.y += n.vy * dt; n.vy *= Math.exp(-2.2 * dt); n.x += n.drift * dt * 0.4;
    ns[nw++] = n;
  }
  ns.length = nw;
  engine.updateEffects(dt, g.time);
  engine.animatePickups(g.pickups, g.time);
  engine.updateOverlordVisual(p, dt, g.time, false);
  engine.updateBossVisual(g.boss, dt, g.time);
  engine.updateEnemyInstances(g.enemies, g.time);
  engine.renderBullets(g.bullets, g.eBullets);
  updateTelegraphs();
  // shadow camera follows the Overlord
  engine.sun.position.set(p.x - 14, 26, p.z + 12); engine.sun.target.position.set(p.x, 0, p.z - 2); engine.sun.target.updateMatrixWorld();
}
// ============================================================
// HUD + 2D FX OVERLAY
// ============================================================
// HUD writes are cached: the DOM only changes when a value really changes.
let hudCache = {};
function setTxt(el, key, v) { if (hudCache[key] !== v) { hudCache[key] = v; el.textContent = v; } }
function setW(el, key, pct) { const v = pct.toFixed(1); if (hudCache[key] !== v) { hudCache[key] = v; el.style.width = v + '%'; } }
function setCls(el, key, cls, on) { if (hudCache[key] !== on) { hudCache[key] = on; el.classList.toggle(cls, on); } }
function setAbilityCD(name, timer, cd) {
  const a = abilityEls[name]; if (!a) return;
  const ratio = cd > 0 ? clamp(timer / cd, 0, 1) : 0;
  const rv = (ratio * 100).toFixed(1);
  if (a._r !== rv) { a._r = rv; a.el.style.setProperty('--cd', rv); }
  const cool = timer > 0.05;
  if (a._cool !== cool) { a._cool = cool; a.el.classList.toggle('is-cooling', cool); a.el.classList.toggle('is-ready', !cool); }
  const txt = cool ? (timer >= 3 ? String(Math.ceil(timer)) : timer.toFixed(1)) : '';
  if (a._txt !== txt) { a._txt = txt; a.cd.textContent = txt; }
}
function updateHud() {
  if (!game) return;
  const g = game, p = g.player;
  const pct = clamp(p.hp / p.maxHp, 0, 1);
  setW(UI.hpFill, 'hpw', pct * 100);
  setW(UI.hpLag, 'hpl', clamp(g.hpLag / p.maxHp, 0, 1) * 100);
  setTxt(UI.hpText, 'hpt', Math.max(0, Math.ceil(p.hp)) + ' / ' + Math.round(p.maxHp));
  setCls(UI.hudLeft, 'lowhp', 'low', pct <= 0.3);
  setCls(UI.hudLeft, 'over', 'overdrive', p.overdrive > 0);
  if (p.overdrive > 0) setTxt(UI.overdriveTime, 'ovt', p.overdrive.toFixed(1));
  let remaining = g.pending.length + g.portals.length;
  for (let i = 0; i < g.enemies.length; i++) if (!g.enemies[i].dead) remaining++;
  const displayWave = g.betweenWaves && !g.waveActive ? g.wave + 1 : Math.max(1, g.wave);
  setTxt(UI.waveLabel, 'wl', 'WAVE ' + pad2(displayWave));
  if (g.waveActive) {
    setTxt(UI.enemyCount, 'ec', remaining + ' HOSTILE' + (remaining === 1 ? '' : 'S')); setCls(UI.enemyCount, 'ecc', 'clear', false);
    setW(UI.waveFill, 'wf', g.waveTotal ? clamp((g.waveTotal - remaining) / g.waveTotal, 0, 1) * 100 : 0);
  } else if (g.boonPending || state === 'boon') {
    setTxt(UI.enemyCount, 'ec', 'CLEARED'); setCls(UI.enemyCount, 'ecc', 'clear', true); setW(UI.waveFill, 'wf', 100);
  } else {
    setTxt(UI.enemyCount, 'ec', 'INCOMING'); setCls(UI.enemyCount, 'ecc', 'clear', false); setW(UI.waveFill, 'wf', 0);
  }
  if (g.boss && !g.boss.dead) {
    setCls(UI.bossBar, 'bb', 'show', true);
    setTxt(UI.bossName, 'bn', g.boss.name.toUpperCase() + (g.boss.enraged ? ' · ENRAGED' : ''));
    setW(UI.bossFill, 'bf', clamp(g.boss.hp / g.boss.maxHp, 0, 1) * 100);
  } else setCls(UI.bossBar, 'bb', 'show', false);
  // unit roster: every Warhammer 40,000 unit still in this wave
  const roster = {};
  for (let i = 0; i < g.pending.length; i++) { const t = g.pending[i].type; roster[t] = (roster[t] || 0) + 1; }
  for (let i = 0; i < g.portals.length; i++) { const t = g.portals[i].type; roster[t] = (roster[t] || 0) + 1; }
  for (let i = 0; i < g.enemies.length; i++) { const e = g.enemies[i]; if (!e.dead) roster[e.type] = (roster[e.type] || 0) + 1; }
  let rtxt = '';
  for (const t of ['boss', 'brute', 'sorcerer', 'gunner', 'hound', 'cultist']) {
    const c = roster[t]; if (!c) continue;
    const nm = t === 'boss' && g.boss && !g.boss.dead ? g.boss.name.toUpperCase() : ENEMY_DEFS[t].label.toUpperCase();
    rtxt += (rtxt ? '  ·  ' : '') + nm + ' ×' + c;
  }
  if (UI.waveRoster) setTxt(UI.waveRoster, 'wr', rtxt);
  setTxt(UI.scoreText, 'sc', fmt(g.score)); setTxt(UI.bestText, 'be', fmt(Math.max(best.score, g.score)));
  setTxt(UI.fpsText, 'fps', String(Math.round(fpsNow)));
  const showCombo = g.combo > 0;
  setCls(UI.comboWrap, 'cw', 'show', showCombo);
  if (showCombo) {
    setTxt(UI.comboText, 'ct', 'CHAIN ×' + (1 + Math.min(g.combo, 40) * 0.1).toFixed(1));
    setTxt(UI.comboCount, 'cc', g.combo + ' KILL' + (g.combo === 1 ? '' : 'S'));
    setW(UI.comboFill, 'cf', clamp(g.comboTimer / 2.8, 0, 1) * 100);
  }
  setAbilityCD('sword', p.swordTimer, p.swordCooldown);
  setAbilityCD('tesla', p.teslaTimer, p.teslaCooldown);
  setAbilityCD('phase', p.phaseTimer, p.phaseCooldown);
  setAbilityCD('pulse', p.pulseTimer, p.pulseCooldown);
  if (abilityEls.gauss) { const rd = !p.dash; if (abilityEls.gauss._rd !== rd) { abilityEls.gauss._rd = rd; abilityEls.gauss.el.classList.toggle('is-ready', rd); } }
  const danger = state === 'playing' && p.hp > 0 && pct < 0.34 ? clamp((0.34 - pct) / 0.34, 0, 1) : 0;
  const dop = Math.round(clamp(Math.max(danger * 0.9, g.hurtFlash * 0.85), 0, 1) * 50) / 50;
  if (hudCache.dg !== dop) { hudCache.dg = dop; UI.danger.style.opacity = dop.toFixed(2); }
}

function drawFx() {
  const c = engine.fxc, cw = engine.fw || engine.vw, ch = engine.vh, dpr = engine.fxDpr || 1;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, fx.width, fx.height);
  if (state !== 'playing' || !game) return;
  const w = engine.vw, h = engine.vh, cam = engine.camera, p = game.player;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  // damage numbers
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < game.numbers.length; i++) {
    const n = game.numbers[i];
    _v1.set(n.x, n.y, n.z); const distC = _v1.distanceTo(cam.position); _v1.project(cam);
    if (_v1.z > 1 || _v1.z < -1) continue;
    const sx = (_v1.x * 0.5 + 0.5) * w, sy = (-_v1.y * 0.5 + 0.5) * h;
    if (sx < -80 || sx > w + 80 || sy < -40 || sy > h + 40) continue;
    const a = clamp(n.life / n.maxLife, 0, 1);
    const px = Math.round(clamp(n.size * 9.5 / Math.max(3, distC), 10, 38));
    c.globalAlpha = Math.min(1, a * 2.2);
    c.font = '700 ' + px + 'px "Bahnschrift", "Arial Narrow", sans-serif';
    c.lineWidth = Math.max(2, px * 0.18); c.strokeStyle = 'rgba(0,0,0,.72)'; c.strokeText(n.text, sx, sy);
    c.fillStyle = n.color; c.fillText(n.text, sx, sy);
    c.globalAlpha = 1;
  }
  // unit name labels: the enemy under the reticle, elites and the warlord
  const aimT = game.aimTarget;
  for (let i = 0; i < game.enemies.length; i++) {
    const e = game.enemies[i]; if (e.dead || e.spawnT < 0.25) continue;
    const elite = e.isBoss || e.type === 'brute' || e.type === 'sorcerer';
    if (!elite && e !== aimT) continue;
    _v1.set(e.x, e.isBoss ? 5.5 : e.type === 'brute' ? 3.5 : e.type === 'gunner' ? 2.75 : e.type === 'sorcerer' ? 3.0 : 2.35, e.z);
    const distC = _v1.distanceTo(cam.position);
    if (!e.isBoss && distC > 26) continue;
    _v1.project(cam);
    if (_v1.z > 1 || _v1.z < -1) continue;
    const sx = (_v1.x * 0.5 + 0.5) * w, sy = (-_v1.y * 0.5 + 0.5) * h;
    if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) continue;
    const isAim = e === aimT, la = isAim ? 1 : clamp(1.2 - distC / 24, 0.25, 0.75);
    if (la <= 0.06) continue;
    c.globalAlpha = la;
    c.font = '700 ' + (isAim ? 13 : 11) + 'px "Bahnschrift", "Arial Narrow", sans-serif';
    const txt = (e.isBoss && e.name ? e.name : e.def.label).toUpperCase(), ty = sy - (e.isBoss ? 26 : 13);
    c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.78)'; c.strokeText(txt, sx, ty);
    c.fillStyle = e.isBoss ? '#ffb08a' : e.faction === 'Tyranids' ? '#ff8f7a' : e.faction === 'Orks' ? '#b8f27a' : e.faction === 'Thousand Sons' ? '#8fd8ff' : '#ffd08a';
    c.fillText(txt, sx, ty);
    if (isAim) { c.globalAlpha = 0.85; c.fillStyle = '#c8ffe0'; c.fillRect(sx - 14, ty + 8, 28, 2); }
    c.globalAlpha = 1;
  }
  // floor aim marker: shows where the centre crosshair ray hits the ground
  if (game.aimFloorDist > 0 && !game.aimTarget) {
    _v1.set(game.aimX, 0.06, game.aimZ);
    const dc = _v1.distanceTo(cam.position);
    _v1.project(cam);
    if (_v1.z < 1 && _v1.z > -1) {
      const fx2 = (_v1.x * 0.5 + 0.5) * w, fy2 = (-_v1.y * 0.5 + 0.5) * h;
      const rr = clamp(26 / Math.max(2, dc), 3, 16);
      c.save(); c.strokeStyle = 'rgba(160,255,205,.85)'; c.fillStyle = 'rgba(160,255,205,.9)'; c.lineWidth = 1.6;
      c.beginPath(); c.ellipse(fx2, fy2, rr, rr * 0.42, 0, 0, TAU); c.stroke();
      c.beginPath(); c.arc(fx2, fy2, 1.8, 0, TAU); c.fill(); c.restore();
    }
  }
  // reticle
  const cx = w / 2, cy = h / 2, over = p.overdrive > 0;
  const col = over ? 'rgba(134,244,255,.96)' : 'rgba(196,255,220,.95)';
  const spread = 8 + (input.fire ? 2.5 : 0) + (p.dash ? 5 : 0);
  c.save(); c.translate(cx, cy);
  c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
  c.shadowColor = col; c.shadowBlur = 7;
  c.lineWidth = 1.8;
  for (let k = 0; k < 4; k++) {
    c.save(); c.rotate(k * Math.PI / 2);
    c.beginPath(); c.moveTo(spread, 0); c.lineTo(spread + 6.5, 0); c.stroke();
    c.restore();
  }
  c.globalAlpha = 0.7; c.lineWidth = 1.3;
  c.save(); c.rotate(envTime * 0.55);
  for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(0, 0, 19, k * TAU / 3 + 0.2, k * TAU / 3 + 1.0); c.stroke(); }
  c.restore();
  c.globalAlpha = 1; c.beginPath(); c.arc(0, 0, 1.9, 0, TAU); c.fill();
  // hit marker
  if (game.hitMarker > 0) {
    const hk = game.hitMarker / 0.11, hc = game.hitCrit ? '#ffe27a' : '#ffffff';
    c.strokeStyle = hc; c.shadowColor = hc; c.lineWidth = game.hitCrit ? 2.8 : 2; c.globalAlpha = hk;
    const r1 = 8 + (1 - hk) * 5, r2 = r1 + 7;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.moveTo(sx * r1, sy * r1); c.lineTo(sx * r2, sy * r2); c.stroke(); }
  }
  c.restore();
}

// ============================================================
// LOOP + ADAPTIVE QUALITY
// ============================================================
let lastT = performance.now(), perfAcc = 0, perfN = 0, perfGood = 0, quality = perfMode ? 0.8 : 1, fxCleared = false, needRender = true, fpsNow = 60, fpsFrames = 0, fpsTime = 0;
const Q_MIN = perfMode ? 0.4 : 0.55;
function applyResolution() { engine.resize(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, 1.5) * quality); }
function onResize() { applyResolution(); needRender = true; }
function clearFxOnce() {
  if (fxCleared) return; fxCleared = true;
  const c = engine.fxc; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, engine.fx.width, engine.fx.height);
}

function frame(now) {
  const raw = (now - lastT) / 1000; lastT = now;
  const dt = Math.min(0.05, Math.max(0.001, raw));
  const active = state === 'playing' || state === 'menu';
  if (active) envTime += dt;
  fpsFrames++; fpsTime += raw;
  if (fpsTime >= 0.35) { fpsNow = fpsFrames / fpsTime; fpsFrames = 0; fpsTime = 0; }
  // adaptive quality: react fast when frames get slow, recover slowly when there is headroom
  if (active && raw > 0 && raw < 0.6) { perfAcc += raw; perfN++; }
  if (perfN >= 36 || (perfN >= 3 && perfAcc > 0.75)) {
    const avg = perfAcc / perfN; perfAcc = 0; perfN = 0;
    if (avg > 0.022 && quality > Q_MIN) {
      quality = Math.max(Q_MIN, quality - (avg > 0.045 ? 0.28 : 0.14)); perfGood = 0; applyResolution(); needRender = true;
    } else if (avg < 0.014) {
      perfGood++;
      if (perfGood >= 2 && quality < 1) { quality = Math.min(1, quality + 0.05); perfGood = 0; applyResolution(); needRender = true; }
    } else perfGood = 0;
  }
  if (state === 'playing') {
    fxCleared = false;
    updateGame(dt);
    Sound.ambient(dt, 'combat');
  } else if (state === 'menu') {
    engine.menuT = envTime;
    engine.updateEffects(dt, envTime);
    engine.updateMenuCamera();
    engine.updateOverlordVisual(engine.menuP, dt, envTime, true, engine.menuP.yaw);
    engine.updateBossVisual(null);
    engine.updateEnemyInstances([], envTime);
    engine.renderBullets([], []);
    Sound.ambient(dt, 'menu');
  } else {
    Sound.ambient(dt, null);
  }
  if (state === 'playing' || state === 'boon' || state === 'paused') updateHud();
  // Paused / boon / game-over screens freeze the 3D view: no GPU work while overlays are open.
  if (active || needRender) { engine.render(); needRender = false; }
  if (state === 'playing') drawFx(); else clearFxOnce();
  requestAnimationFrame(frame);
}

// ============================================================
// INPUT
// ============================================================
// Mouse look works in both modes: locked cursor (best) and plain unlocked mouse movement.
window.addEventListener('pointermove', (e) => {
  lastCX = e.clientX; lastCY = e.clientY;
  if (state !== 'playing') { lastPX = e.clientX; lastPY = e.clientY; return; }
  let dx = e.movementX || 0, dy = e.movementY || 0;
  if (!dx && !dy && !isLocked()) { dx = e.clientX - lastPX; dy = e.clientY - lastPY; }
  lastPX = e.clientX; lastPY = e.clientY;
  if (!dx && !dy) return;
  camLook(camS, dx, dy);
});
document.addEventListener('mouseleave', () => { lastCX = -1; });
document.addEventListener('mouseenter', (e) => { lastCX = e.clientX; lastCY = e.clientY; });
const _ing = $('game');
_ing.addEventListener('pointerdown', (e) => {
  lastPX = e.clientX; lastPY = e.clientY; lastCX = e.clientX; lastCY = e.clientY;
  if (state !== 'playing') return;
  Sound.init();
  if (e.button === 0) { input.fire = true; requestLock(); e.preventDefault(); }
  else if (e.button === 2) { tryTesla(); e.preventDefault(); }
});
window.addEventListener('pointerup', (e) => { if (e.button === 0) input.fire = false; });
window.addEventListener('pointercancel', () => { input.fire = false; });
window.addEventListener('contextmenu', (e) => e.preventDefault());

document.addEventListener('pointerlockchange', () => {
  const locked = isLocked();
  if (locked) { wasLocked = true; lockFailed = false; }
  else {
    if (wasLocked && state === 'playing') { escGuard = performance.now() + 350; relockOnResume = true; togglePause(); }
    wasLocked = false;
  }
  canvas.style.cursor = state === 'playing' ? (locked ? 'none' : 'crosshair') : 'default';
  updateLockHint();
});
document.addEventListener('pointerlockerror', () => { lockFailed = true; updateLockHint(); });

window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
  if (e.repeat) { keys.add(code); return; }
  keys.add(code); Sound.init();
  if (code === 'KeyM') { Sound.toggleMute(); return; }
  if (code === 'KeyF') { toggleFullscreen(); return; }
  if (code === 'Escape') { if (performance.now() < escGuard) return; if (state === 'playing' || state === 'paused') togglePause(); return; }
  if (code === 'KeyP') { if (state === 'playing' || state === 'paused') togglePause(); return; }
  if (state === 'menu') { if (code === 'Enter' || code === 'Space') startRun(); return; }
  if (state === 'boon') {
    if (code === 'Digit1' || code === 'Numpad1') chooseBoon(0);
    else if (code === 'Digit2' || code === 'Numpad2') chooseBoon(1);
    else if (code === 'Digit3' || code === 'Numpad3') chooseBoon(2);
    return;
  }
  if (state === 'paused') { if (code === 'KeyR') startRun(); return; }
  if (state === 'gameover') { if (code === 'Enter' || code === 'Space' || code === 'KeyR') startRun(); return; }
  if (state === 'playing') {
    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') tryPhase();
    else if (code === 'KeyQ') tryTesla();
    else if (code === 'KeyE') tryPulse();
    else if (code === 'KeyV') trySword();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); input.fire = false; if (state === 'playing') togglePause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); input.fire = false; if (state === 'playing') togglePause(); } });
window.addEventListener('resize', onResize);

// fullscreen + installable app
function toggleFullscreen() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) { try { const p = (d.exitFullscreen || d.webkitExitFullscreen).call(d); if (p && p.catch) p.catch(() => {}); } catch (err) { /* ignore */ } }
  else { const r = el.requestFullscreen || el.webkitRequestFullscreen; if (r) { try { const p = r.call(el); if (p && p.catch) p.catch(() => {}); } catch (err) { /* ignore */ } } }
}
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); deferredInstall = e;
  if (UI.installBtn) UI.installBtn.classList.remove('is-hidden');
});
window.addEventListener('appinstalled', () => {
  deferredInstall = null;
  if (UI.installBtn) UI.installBtn.classList.add('is-hidden');
});
function installApp() {
  if (!deferredInstall) return;
  const p = deferredInstall; p.prompt();
  p.userChoice.then((c) => { if (c && c.outcome === 'accepted') { deferredInstall = null; UI.installBtn.classList.add('is-hidden'); } }).catch(() => {});
}

// buttons
function bindClick(el, fn) { if (!el) return; el.addEventListener('click', (e) => { Sound.init(); fn(e); if (el.blur) el.blur(); }); }
bindClick(UI.startBtn, () => startRun());
bindClick(UI.installBtn, () => installApp());
bindClick(UI.perfBtn, () => { try { localStorage.setItem('necron-perf', perfMode ? '0' : '1'); } catch (err) { /* ignore */ } location.reload(); });
bindClick(UI.fsBtn, () => toggleFullscreen());
bindClick(UI.pauseBtn, () => { if (state === 'playing' || state === 'paused') togglePause(); });
bindClick(UI.muteBtn, () => Sound.toggleMute());
bindClick(UI.resumeBtn, () => { if (state === 'paused') togglePause(); });
bindClick(UI.restartBtn, () => startRun());
bindClick(UI.quitBtn, () => returnToMenu());
bindClick(UI.retryBtn, () => startRun());
bindClick(UI.menuBtn, () => returnToMenu());
UI.boonCards.addEventListener('click', (e) => { const card = e.target.closest ? e.target.closest('.boon-card') : null; if (card) chooseBoon(Number(card.dataset.index)); });

// ============================================================
// BOOT
// ============================================================
try { Sound.muted = localStorage.getItem('necron-muted') === '1'; } catch (err) { Sound.muted = false; }
updateMuteUI();
engine.init(canvas, fx, { perf: perfMode });
applyResolution();
updateMenuBest();
syncScreen();
if (UI.perfBtn) { UI.perfBtn.textContent = 'PERFORMANCE MODE: ' + (perfMode ? 'ON' : 'OFF'); UI.perfBtn.classList.toggle('is-on', perfMode); }
requestAnimationFrame(frame);

// Installable app shell: cached files, offline play, its own window without browser tabs.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}

// small debug surface for automated checks
window.__necron = {
  get state() { return state; }, get game() { return game; }, get engine() { return engine; }, get camS() { return camS; },
  get quality() { return quality; }, get lockFailed() { return lockFailed; }, get locked() { return isLocked(); }, get lastCX() { return lastCX; },
  get perfMode() { return perfMode; }, get fps() { return +fpsNow.toFixed(1); }, get maxPixels() { return engine.maxPixels; },
  startRun, chooseBoon, togglePause, returnToMenu, tryTesla, tryPulse, tryPhase, tryPhaseDash: tryPhase, trySword,
  get aimTarget() { return game ? game.aimTarget : null; }, get obstacles() { return engine.obstacles; },
  aimAtNearest() {
    if (!game) return; const p = game.player; let best = null, bd = Infinity;
    for (const e of game.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < bd) { bd = d; best = e; } }
    if (!best) return false; camS.yaw = Math.atan2(best.x - p.x, best.z - p.z); camS.pitch = -0.14; return true;
  },
  setFire(v) { input.fire = !!v; }, get input() { return input; },
  jumpWave(n) {
    if (!game) return; const g = game;
    for (const o of g.portals) engine.releasePortal(o);
    g.portals.length = 0; g.pending.length = 0; g.enemies.length = 0; g.bullets.length = 0; g.eBullets.length = 0; g.boss = null;
    engine.clearEffects(); g.player.hp = g.player.maxHp; g.hpLag = g.player.maxHp; state = 'playing'; g.boonPending = false;
    startWave(Math.max(1, n | 0)); syncScreen();
  },
};





