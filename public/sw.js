/* Pankaj ENT Hospital service worker.
   - Caches only public static assets (/_next/static, /media, icons) and a generic offline page.
   - Public HTML pages: network-first; if offline, falls back to the offline page.
   - NEVER caches /admin, /api, /portal, /appointment-status, /opd-queue, or any non-GET / authenticated / no-store response. */
const VERSION = "pent-v5";
const STATIC_CACHE = `${VERSION}-static`;
const OFFLINE_URL = "/offline/";
const NEVER = [/^\/admin/, /^\/api\//, /^\/(hi\/)?portal/, /^\/(hi\/)?appointment-status/, /^\/(hi\/)?opd-queue/, /^\/(hi\/)?book-appointment/];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(STATIC_CACHE).then((c) => c.add(OFFLINE_URL)));
});
self.addEventListener("message", (e) => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (NEVER.some((r) => r.test(url.pathname))) return;

  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }
  if (/^\/(_next\/static|media\/|icon-|favicon)/.test(url.pathname) || /\.(?:woff2?|css|js|webp|svg|png)$/.test(url.pathname)) {
    e.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok && !/no-store|private/.test(res.headers.get("cache-control") || "")) cache.put(req, res.clone());
        return res;
      }),
    );
  }
});
