const CACHE_NAME = 'sf-cache-v1';
const PRECACHE = [
  '/',
  '/offline.html',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Network-first for pages, fallback to offline
  if (url.origin === location.origin && (url.pathname === '/' || url.pathname.startsWith('/product') || url.pathname.startsWith('/checkout') || url.pathname.startsWith('/account'))) {
    event.respondWith(
      fetch(request).then((res) => {
        const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(request, copy)); return res;
      }).catch(() => caches.match(request).then((cached) => cached || caches.match('/offline.html')))
    );
    return;
  }
  // Cache-first for static assets
  if (url.origin === location.origin && (url.pathname.startsWith('/_next') || url.pathname.startsWith('/icons') || url.pathname.endsWith('.png'))) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((res) => { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(request, copy)); return res; }))
    );
  }
});


