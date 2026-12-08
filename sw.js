const CACHE_NAME = 'hippo-pwa-v33';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './css/app.css',
  './data/formal_opening.js',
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
    await Promise.all(CORE_ASSETS.map(async (u) => {
      const resp = await fetch(u, { cache: 'reload' });
      if (resp.ok) await cache.put(u, resp);
    }));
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

  const isMutableCore = isSameOrigin && (
    req.mode === 'navigate' ||
    url.pathname.endsWith('formal_opening.js') ||
    url.pathname.includes('/js/') ||
    url.pathname.includes('/css/') ||
    url.pathname.endsWith('index.html')
  );

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (isMutableCore) {
      try {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const tid = ctrl ? setTimeout(() => ctrl.abort(), 1500) : null;
        const netResp = await fetch(req, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
        if (tid) clearTimeout(tid);
        if (netResp && netResp.ok) {
          cache.put(req, netResp.clone()).catch(() => {});
          return netResp;
        }
      } catch (_) {}
      const cachedCore = await caches.match(req, { ignoreSearch: true });
      if (cachedCore) return cachedCore;
      if (req.mode === 'navigate') {
        const fb = await caches.match('./index.html');
        if (fb) return fb;
      }
      return new Response('', { status: 503, statusText: 'Offline' });
    }

    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const netResp = await fetch(req);
      if (netResp && (netResp.ok || netResp.type === 'opaque')) {
        cache.put(req, netResp.clone()).catch(() => {});
      }
      return netResp;
    } catch (_) {
      return new Response('', { status: 503, statusText: 'Offline' });
    }
  })());
});
