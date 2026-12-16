// NECRON app shell service worker: offline cache + fast start.
const CACHE = 'necron-app-v10';
const CORE = [
  './', './index.html', './style.css', './game3d.js', './world3d.js',
  './engine/camera.js', './engine/collision.js', './engine/swarm.js',
  './map/core.js', './map/gate.js', './map/guardians.js', './map/walls.js', './map/pylons.js', './map/cover.js',
  './map/textures.js', './map/atmosphere.js',
  './models/overlord.js', './models/necron-arms.js', './models/boss.js',
  './models/cultist.js', './models/hound.js', './models/gunner.js', './models/brute.js', './models/sorcerer.js',
  './vendor/three.module.min.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Static files: serve from cache at once, refresh the cached copy in the background.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
