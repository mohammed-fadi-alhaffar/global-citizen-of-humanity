// Global Citizen of Humanity — service worker (installability + offline shell)
const CACHE = 'gch-v100-20261230';
const SHELL = [
  './',
  './index.html',
  './join.html',
  './members.html',
  './live.html',
  './manifest.webmanifest?v=20261230-13',
  './logo.svg?v=20261230-13',
  './favicon.ico?v=20261230-13',
  './icon-192.png?v=20261230-13',
  './icon-512.png?v=20261230-13',
  './icon-maskable-512.png?v=20261230-13',
  './apple-touch-icon.png?v=20261230-13'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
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
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Network first for pages so updates arrive; fall back to cache offline.
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // Cache first for static assets, refreshing in the background.
  event.respondWith(
    caches.match(request).then((hit) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
