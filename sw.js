const CACHE_NAME = 'hippo-pwa-v4';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './css/app.css',
  './data/clusters_data.js',
  './js/chess_core.js',
  './js/hippo_rules.js',
  './js/engine.js',
  './js/trainer.js',
  './js/app.js'
];
const OPTIONAL_ASSETS = [
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_ASSETS);
    await Promise.allSettled(OPTIONAL_ASSETS.map((u) => cache.add(u)));

    try {
      const resp = await fetch('./vendor/assets.json', { cache: 'no-store' });
      if (resp.ok) {
        await cache.put('./vendor/assets.json', resp.clone());
        const cfg = await resp.json();
        if (Array.isArray(cfg.files)) {
          await Promise.allSettled(cfg.files.map((u) => cache.add(u)));
        }
      }
    } catch (_) {}

    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isStockfishCdn = url.href.includes('stockfish');

  if (!isSameOrigin && !isStockfishCdn) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) {
      return cached;
    }
    try {
      const netResp = await fetch(req);
      if (netResp && (netResp.ok || netResp.type === 'opaque')) {
        cache.put(req, netResp.clone()).catch(() => {});
      }
      return netResp;
    } catch (_) {
      if (req.mode === 'navigate') {
        const fallback = await caches.match('./index.html');
        if (fallback) return fallback;
      }
      return new Response('', { status: 503, statusText: 'Offline' });
    }
  })());
});
