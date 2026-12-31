const CACHE_NAME = 'utopia-pwa-v0.2.3';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './utopia_annual_report.html',
  './assets/utopia_island.webp',
  './assets/apple-touch-icon.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './js/utopia_island_map.js?v=202',
  './js/utopia_fleet_ai.js?v=202',
  './js/utopia_advisor_ui.js?v=200',
  './js/utopia_sound.js?v=200',
  './js/utopia_help.js?v=200',
  './js/utopia_saves_ui.js?v=203',
  './js/utopia_settings_ui.js?v=200'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) return;

  // Network-first with seamless offline cache fallback so updates arrive automatically when online
  // and the game still launches and plays 100% offline on iPhone/mobile.
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok && resp.type === 'basic') {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return resp;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: false })
          .then((hit) => hit || caches.match(req, { ignoreSearch: true }))
          .then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
      )
  );
});
