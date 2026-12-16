// map/atmosphere.js — light rig, reflection environment and deep-space sky for the Necron tomb arena.
//
// HOW THE MAIN AGENT WIRES THIS IN (world3d.js):
//   import { ATMOSPHERE, createEnvironmentTexture, createSky, createLightRig } from './map/atmosphere.js';
//   renderer.toneMappingExposure = ATMOSPHERE.exposure;
//   scene.fog = new THREE.FogExp2(ATMOSPHERE.fogColor, ATMOSPHERE.fogDensity);
//   const envTex = createEnvironmentTexture(THREE);
//   const pmrem = new THREE.PMREMGenerator(renderer);
//   scene.environment = pmrem.fromEquirectangular(envTex).texture;
//   scene.environmentIntensity = ATMOSPHERE.envIntensity;
//   envTex.dispose(); pmrem.dispose();
//   scene.add(createSky(THREE));
//   const rig = createLightRig(THREE, scene);          // E.hemi = rig.hemi; E.sun = rig.key; E.rim = rig.rim; ...
// Per frame:
//   rig.key.position.set(p.x - 16, 28, p.z + 14); rig.key.target.position.set(p.x, 0, p.z - 2); rig.key.target.updateMatrixWorld();
//   rig.playerLight sits between camera and player (the Overlord's own glow);
//   rig.bossLight.position.set(boss.x, 3.6, boss.z); its intensity is driven by the boss (0 when hidden);
//   rig.flashLight is pulsed by effects (flashLightAt).
// All factories are pure: they touch no DOM at import time, only when called in the browser.

export const ATMOSPHERE = {
  fogColor: 0x04110f,
  fogDensity: 0.0115,
  exposure: 1.14,
  envIntensity: 1.3,
  outerGround: 0x030808,
};

// Equirectangular 1024x512 painted night environment used for PMREM reflections on metal.
export function createEnvironmentTexture(THREE) {
  const W = 1024, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // Base vertical gradient: dark space -> pale green horizon band -> dark ground.
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0.0, '#01040a');
  grd.addColorStop(0.3, '#05110f');
  grd.addColorStop(0.44, '#0c2a24');
  grd.addColorStop(0.495, '#3a8f74');
  grd.addColorStop(0.515, '#a8efd2');
  grd.addColorStop(0.55, '#153a30');
  grd.addColorStop(0.72, '#06120f');
  grd.addColorStop(1.0, '#010303');
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);

  // Warm gold-white sun hotspot (upper-left) for strong metallic highlights.
  let rg = g.createRadialGradient(190, 105, 0, 190, 105, 150);
  rg.addColorStop(0, 'rgba(255,246,224,1)');
  rg.addColorStop(0.12, 'rgba(255,222,165,0.85)');
  rg.addColorStop(0.4, 'rgba(255,172,92,0.28)');
  rg.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, W, H);

  // Cool cyan-blue fill glow (upper-right) for edge reflections.
  rg = g.createRadialGradient(830, 135, 0, 830, 135, 170);
  rg.addColorStop(0, 'rgba(200,245,255,0.85)');
  rg.addColorStop(0.25, 'rgba(90,200,255,0.4)');
  rg.addColorStop(1, 'rgba(40,120,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, W, H);

  // Pale green horizon blooms (tomb energy glow reflected across the wet floor).
  for (const [x, r, a] of [[420, 110, 0.55], [600, 90, 0.45], [760, 70, 0.3]]) {
    rg = g.createRadialGradient(x, 256, 0, x, 256, r);
    rg.addColorStop(0, 'rgba(150,255,215,' + a + ')');
    rg.addColorStop(1, 'rgba(60,200,150,0)');
    g.fillStyle = rg;
    g.fillRect(0, 150, W, 220);
  }

  // Distant tomb light strips standing on the horizon.
  g.globalCompositeOperation = 'lighter';
  for (const [x, w, h, a] of [[120, 5, 44, 0.7], [138, 3, 30, 0.5], [330, 4, 38, 0.55], [512, 3, 26, 0.45], [690, 6, 48, 0.6], [905, 4, 34, 0.5]]) {
    const lg = g.createLinearGradient(0, 256 - h, 0, 262);
    lg.addColorStop(0, 'rgba(120,255,205,0)');
    lg.addColorStop(0.75, 'rgba(150,255,215,' + a + ')');
    lg.addColorStop(1, 'rgba(210,255,235,' + a + ')');
    g.fillStyle = lg;
    g.fillRect(x, 256 - h, w, h + 6);
  }

  // Dark cloud bands for contrast in the upper sky.
  for (let i = 0; i < 14; i++) {
    const x = (i * 97 + 40) % W, y = 30 + ((i * 53) % 150), rx = 120 + (i % 4) * 40, ry = 28 + (i % 3) * 14;
    const cg = g.createRadialGradient(x, y, 0, x, y, rx);
    cg.addColorStop(0, 'rgba(0,5,8,0.35)');
    cg.addColorStop(1, 'rgba(0,5,8,0)');
    g.save();
    g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
    g.fillStyle = cg; g.beginPath(); g.arc(x, y, rx, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  g.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Deep-space night sky dome: nebula bands, layered stars and a big pale sickly-green moon.
export function createSky(THREE) {
  const vertexShader = `
    varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    varying vec3 vDir;

    float hash13(vec3 p3) {
      p3 = fract(p3 * 0.1031);
      p3 += dot(p3, p3.zyx + 31.32);
      return fract((p3.x + p3.y) * p3.z);
    }
    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    float noise3(vec3 p) {
      vec3 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = mix(mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), f.x),
                    mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
      float b = mix(mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), f.x),
                    mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), f.x), f.y);
      return mix(a, b, f.z);
    }
    float fbm(vec3 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise3(p);
        p = p * 2.02 + vec3(13.1, 7.7, 5.3);
        a *= 0.5;
      }
      return v;
    }
    // Seam-free 3D cell starfield: one candidate star per lattice cell, soft round core.
    float starLayer(vec3 dir, float density, float chance, float size) {
      vec3 p = dir * density;
      vec3 c = floor(p);
      float h = hash13(c + vec3(17.0, 3.0, 9.0));
      float active = step(1.0 - chance, h);
      vec3 o = vec3(hash13(c + vec3(1.7, 9.2, 3.1)), hash13(c + vec3(8.3, 2.8, 5.5)), hash13(c + vec3(4.4, 6.1, 7.7)));
      float dist = length(fract(p) - o);
      return active * (1.0 - smoothstep(0.0, size, dist));
    }

    void main() {
      vec3 dir = normalize(vDir);
      float h = dir.y;

      // Base sky: horizon fog -> dark teal -> near-black zenith. Dark ground below horizon.
      vec3 horizon = vec3(0.016, 0.067, 0.059);
      vec3 zenith = vec3(0.006, 0.013, 0.022);
      vec3 col = mix(horizon, zenith, smoothstep(-0.02, 0.62, h));
      col = mix(vec3(0.007, 0.018, 0.016), col, smoothstep(-0.14, 0.02, h));
      col += vec3(0.03, 0.12, 0.095) * exp(-abs(h) * 9.0) * 0.55;

      // Nebula clouds: teal/green along a diagonal band, violet pockets away from it.
      float n1 = fbm(dir * 2.3 + vec3(4.1, 1.7, 2.9));
      float n2 = fbm(dir * 4.1 + vec3(9.0, 2.0, 6.0));
      float bd = dot(dir, normalize(vec3(0.55, 0.62, 0.08))) * 2.4;
      float band = exp(-bd * bd);
      float cloud = smoothstep(0.42, 0.82, n1) * band;
      col += vec3(0.035, 0.17, 0.135) * cloud * (0.55 + 0.45 * n2);
      col += vec3(0.10, 0.06, 0.19) * smoothstep(0.55, 0.86, n2) * (1.0 - band) * 0.45;

      // Stars (hidden below the horizon haze).
      float horizonMask = smoothstep(-0.01, 0.10, h);
      float s = starLayer(dir, 26.0, 0.12, 0.16) * 1.25
              + starLayer(dir, 48.0, 0.16, 0.20) * 0.62
              + starLayer(dir, 85.0, 0.20, 0.24) * 0.30;
      float tint = hash13(floor(dir * 55.0));
      vec3 scol = mix(vec3(0.75, 0.92, 1.0), vec3(0.85, 1.0, 0.86), tint);
      col += scol * s * horizonMask * 1.15;

      // Big pale sickly-green moon with surface bands, maria and limb shading.
      vec3 md = normalize(vec3(-0.38, 0.42, -0.82));
      vec3 mt = normalize(cross(vec3(0.0, 1.0, 0.0), md));
      vec3 mb = cross(md, mt);
      float mc = dot(dir, md);
      vec2 muv = vec2(dot(dir, mt), dot(dir, mb)) / 0.075;
      float mr2 = dot(muv, muv);
      float disc = step(mr2, 1.0) * step(0.0, h);
      float maria = fbm(vec3(muv * 2.4, 3.7));
      float bands = 0.5 + 0.5 * sin(muv.y * 11.0 + fbm(vec3(muv * 3.1, 1.0)) * 5.0);
      float limb = sqrt(max(0.0, 1.0 - mr2));
      float lit = smoothstep(-0.25, 0.65, limb * 1.05 + muv.x * 0.25 - muv.y * 0.18 - 0.15);
      vec3 moonCol = mix(vec3(0.36, 0.58, 0.47), vec3(0.72, 0.95, 0.80), 0.35 + 0.4 * bands);
      moonCol *= 0.78 + 0.35 * maria;
      col = mix(col, moonCol * (0.45 + 0.6 * lit), disc * 0.92);

      // Moon halo.
      col += vec3(0.10, 0.32, 0.23) * pow(max(0.0, mc), 180.0) * 0.55;
      col += vec3(0.03, 0.10, 0.085) * pow(max(0.0, mc), 18.0) * 0.35;

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    vertexShader,
    fragmentShader,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(135, 36, 20), mat);
  sky.name = 'necron-sky';
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}

// Physically plausible night light rig for the tomb courtyard. No shadow maps (blob shadows are used).
export function createLightRig(THREE, scene) {
  const hemi = new THREE.HemisphereLight(0xa8eedb, 0x06140f, 1.0);
  scene.add(hemi);

  // Warm gold key light (follows the player, offset -16, 28, +14).
  const key = new THREE.DirectionalLight(0xfff0d8, 3.0);
  key.position.set(-16, 28, 14);
  scene.add(key);
  scene.add(key.target);

  // Cool mint rim light from behind the arena.
  const rim = new THREE.DirectionalLight(0x74ffd2, 1.35);
  rim.position.set(22, 14, -18);
  scene.add(rim);
  scene.add(rim.target);

  // Overlord glow: sits between camera and player.
  const playerLight = new THREE.PointLight(0x70ffc0, 34, 12, 2);
  scene.add(playerLight);

  // Boss glow: follows the boss; intensity 0 while no boss is alive.
  const bossLight = new THREE.PointLight(0xff6a35, 0, 26, 2);
  scene.add(bossLight);

  // Muzzle / impact flash: pulsed by flashLightAt.
  const flashLight = new THREE.PointLight(0xffe08a, 0, 22, 2);
  scene.add(flashLight);

  // Static glow pools: central monolith crystal + north gate energy field.
  const core1 = new THREE.PointLight(0x74ffb0, 55, 30, 2);
  core1.position.set(0, 9, 0);
  scene.add(core1);
  const core2 = new THREE.PointLight(0x58ffb4, 40, 26, 2);
  core2.position.set(0, 6, -30);
  scene.add(core2);

  return { hemi, key, rim, playerLight, bossLight, flashLight, coreLights: [core1, core2] };
}
