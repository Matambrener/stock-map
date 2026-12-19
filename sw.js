// Service worker for מפת מבנים למניות.
// build_pwa.py fills in VERSION (a hash of the files) and SHELL, so every new
// build gets a fresh cache and old caches are deleted on activate.
const VERSION = '19acd35a6c';
const SHELL_CACHE = 'shell-' + VERSION;
const RUNTIME_CACHE = 'runtime-v1';
const SHELL = [
 "./",
 "./index.html",
 "./manifest.json",
 "./css/app.css?v=d2881c12",
 "./css/app-dark.css?v=d2881c12",
 "./js/engine.js?v=d2881c12",
 "./js/app.js?v=d2881c12",
 "./js/app-dark.js?v=d2881c12",
 "./data/logos.js?v=d2881c12",
 "./data/snapshot.js?v=d2881c12",
 "./icons/icon.svg",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/apple-touch-icon.png"
];

// Third-party files the page loads: chart library and Google Fonts.
const RUNTIME_HOSTS = ['cdn.jsdelivr.net', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('shell-') && k !== SHELL_CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Page navigations: network first so a new deploy shows up, cached page when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(SHELL_CACHE).then((c) => c.put('./index.html', res.clone()));
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  // Own static files: cache first. CSS/JS/data carry ?v=<hash>, so a new build asks for new URLs.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) caches.open(SHELL_CACHE).then((c) => c.put(req, res.clone()));
        return res;
      }))
    );
    return;
  }

  // Logos from the Worker: cache first, they rarely change.
  if (url.hostname.endsWith('.workers.dev') && url.pathname === '/logo') {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(req).then((hit) => hit || fetch(req).then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        }))
      )
    );
    return;
  }

  // Chart library and fonts: serve from cache, refresh in the background.
  if (RUNTIME_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          const net = fetch(req)
            .then((res) => {
              if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
              return res;
            })
            .catch(() => hit);
          return hit || net;
        })
      )
    );
  }
});
