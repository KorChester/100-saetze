// Macht die App offline nutzbar. Öffnet sofort aus dem Speicher
// und holt im Hintergrund die neueste Version (gilt ab dem nächsten Öffnen).
const CACHE = "100-saetze-v3";
const DATEIEN = ["./", "./index.html", "./saetze.js", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png"];
for (let i = 1; i <= 100; i++) DATEIEN.push(`./audio/${String(i).padStart(3, "0")}.mp3`);

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const treffer = await cache.match(e.request, { ignoreSearch: true });
    const netz = fetch(e.request)
      .then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; })
      .catch(() => treffer);
    return treffer || netz;
  }));
});
