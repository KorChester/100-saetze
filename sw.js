// Macht die App offline nutzbar und öffnet sie sofort aus dem Speicher.
// Neue Versionen kommen nur über die Nummer und immer komplett (Seite, Sätze, Bilder und Ton passen zusammen):
// Bei JEDER Veröffentlichung die Nummer erhöhen (v1 → v2), dann lädt das Handy die neue Version gleich beim nächsten Start.
// node werkzeuge/test.js erinnert daran.
const CACHE = "30-saetze-v1";
const KERN = ["./", "./index.html", "./saetze.js", "./bilder.js", "./manifest.webmanifest", "./audio/zeiten.json"];
const EXTRA = ["./icon-180.png", "./icon-192.png", "./icon-512.png"];
for (let i = 1; i <= 30; i++) {
  const n = String(i).padStart(3, "0");
  EXTRA.push(`./audio/${n}.mp3`, `./audio/langsam/${n}.mp3`);
}
const frisch = url => new Request(url, { cache: "reload" });   // am Browser-Cache vorbei: keine alte Datei im neuen Speicher

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(KERN.map(frisch));                                       // ohne diese Dateien keine neue Version
    await Promise.all(EXTRA.map(url => c.add(frisch(url)).catch(() => {})));  // Ton und Symbole: was fehlt, kommt später nach
  }));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    // Nur eigene alte Speicher löschen – unter korchester.github.io liegen auch andere Projekte
    const alte = (await caches.keys()).filter(k => k !== CACHE && /^(30|100)-saetze-/.test(k));
    await Promise.all(alte.map(k => caches.delete(k)));
    await self.clients.claim();
    // Lief noch die alte App („100 문장“)? Gleich neu laden, sonst passen Text und Ton nicht zusammen.
    // Eigene Updates (30-saetze-vN) lädt die Seite selbst neu, sobald sie auf der Startseite ist – nie mitten in einer Karte.
    // (Bis dahin kommt der Ton für den Rest der Runde schon aus der neuen Version.)
    if (alte.some(k => k.startsWith("100-saetze-"))) for (const f of await self.clients.matchAll({ type: "window" })) f.navigate(f.url).catch(() => {});
  })());
});

// Was bei der Installation nicht ankam (z. B. Netz kurz weg), beim Öffnen der App still nachholen – nur Fehlendes
async function nachladen() {
  const c = await caches.open(CACHE);
  for (const url of EXTRA) if (!(await c.match(url))) await c.add(frisch(url)).catch(() => {});
}

// Safari fragt Ton in Stücken an (Range: bytes=0-1 …). Aus der gespeicherten ganzen Datei das Stück herausschneiden.
async function teilstueck(antwort, range) {
  const daten = await antwort.arrayBuffer(), n = daten.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  let von = m && m[1] ? +m[1] : NaN, bis = m && m[2] ? +m[2] : n - 1;
  if (m && !m[1] && m[2]) { von = Math.max(0, n - +m[2]); bis = n - 1; }   // bytes=-500: die letzten 500
  if (!(von >= 0) || von >= n || bis < von) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${n}` } });
  bis = Math.min(bis, n - 1);
  return new Response(daten.slice(von, bis + 1), { status: 206, headers: {
    "Content-Type": antwort.headers.get("Content-Type") || "audio/mpeg",
    "Content-Range": `bytes ${von}-${bis}/${n}`, "Content-Length": String(bis - von + 1) } });
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const range = req.headers.get("range");
  const nebenbei = p => { try { e.waitUntil(p); } catch (x) {} };   // Hintergrundarbeit noch zu Ende bringen
  if (req.mode === "navigate") nebenbei(nachladen());
  e.respondWith(caches.open(CACHE).then(async cache => {
    const treffer = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
    if (treffer) return range ? teilstueck(treffer, range) : treffer;   // gespeichert: immer diese Version
    if (range) {
      nebenbei(cache.add(frisch(req.url)).catch(() => {}));   // Ton noch nicht gespeichert: ganze Datei für später ablegen
      return fetch(req);
    }
    // Fehlt noch (z. B. Symbol bei der Installation nicht geladen): aus dem Netz holen und ablegen
    return fetch(req)
      .then(r => (r.status === 200 ? cache.put(req, r.clone()).catch(() => {}).then(() => r) : r))
      .catch(() => Response.error());
  }));
});
