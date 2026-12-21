// Makes the site installable as an app and lets pages load when the internet drops (Offline mode).
// Our own files: network first, so updates show straight away; the saved copy is only a backup.
// Firebase's code and the fonts never change at a given address, so they are kept and reused.
const CACHE = "mcks-v1";
const KEEP = "mcks-libs-v1";
self.addEventListener("install", (e) => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const keep = [CACHE, KEEP, "mcks-voice-v1", "mcks-img-v1"];
  for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));
const isLib = (url) => (url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) || url.hostname === "fonts.gstatic.com" || url.hostname === "fonts.googleapis.com";
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (isLib(url)) {
    e.respondWith((async () => {
      const c = await caches.open(KEEP), hit = await c.match(req);
      const get = () => fetch(req).then(res => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; });
      if (hit) { if (url.hostname === "fonts.googleapis.com") get().catch(() => {}); return hit; } // font list refreshed quietly
      return get();
    })());
    return;
  }
  if (url.origin !== location.origin || /\/videos\//.test(url.pathname)) return; // only our own small files
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()); }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: req.mode === "navigate" }) || (req.mode === "navigate" ? await caches.match("./", { ignoreSearch: true }) || await caches.match("index.html", { ignoreSearch: true }) : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
