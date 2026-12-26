const VERSION = 'v1';
const SHELL = `krikbuzz-shell-${VERSION}`;   // the page and its JS/CSS
const DATA = `krikbuzz-data-${VERSION}`;     // public scorecard data

// only PUBLIC, read-only data is cached. Never login, POSTs or per-user routes.
const DATA_PATHS = [
  /^\/api\/matches$/,
  /^\/api\/matches\/[^/]+\/(balls|scoreboard|summaries|leaderboard|chat)$/,
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(SHELL).then((c) => c.add('/')).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== DATA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeout(input, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return fetch(input, { signal: ctrl.signal }).finally(() => clearTimeout(t));
}

// try the network first (fresh data); if it fails or is too slow, use the saved copy
async function networkFirst(cacheName, key, input) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetchWithTimeout(input, 4000);
    if (res.ok) cache.put(key, res.clone());
    return res;
  } catch {
    const hit = await cache.match(key);
    if (hit) return hit;
    return new Response(JSON.stringify({ error: 'offline' }), {
      status: 503, headers: { 'Content-Type': 'application/json' },
    });
  }
}

// built files have hashed names and never change, so the saved copy is always right
async function cacheFirst(cacheName, req) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                       // never touch POSTs
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(networkFirst(SHELL, '/', '/'));
  } else if (url.pathname.startsWith('/assets/')) {
    e.respondWith(cacheFirst(SHELL, req));
  } else if (DATA_PATHS.some((re) => re.test(url.pathname))) {
    e.respondWith(networkFirst(DATA, req, req));
  }
});
self.addEventListener('notificationclick', (e) => {
    e.notification.close();
    e.waitUntil(
      clients.matchAll({ type: 'window' }).then((list) => (list[0] ? list[0].focus() : clients.openWindow('/')))
    );
  });