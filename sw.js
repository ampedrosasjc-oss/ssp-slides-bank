/* SSP Slides Bank service worker: makes the installed app work offline. */
const VERSION = "ssp-v2";
const CORE = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
const VOICE = "ssp-v1-voice";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== VOICE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // The Christmas card in /pasko/ is a separate page: leave it to the network.
  if (url.pathname.includes("/pasko/")) return;
  // Voice clips: from the cache when saved, otherwise download and save.
  if (url.pathname.includes("/vt/")) {
    e.respondWith(caches.open(VOICE).then(c => c.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => { if (r.ok && r.status === 200) c.put(req, r.clone()); return r; }))));
    return;
  }
  // The page: newest version when online, saved copy when offline.
  if (req.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname.endsWith("/")) {
    e.respondWith(fetch(req).then(r => { if (r.ok) caches.open(VERSION).then(c => c.put("index.html", r.clone())); return r; }).catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => { if (r.ok) caches.open(VERSION).then(c => c.put(req, r.clone())); return r; })));
});

// Save all of Teacher Joy's voice files so she works offline.
self.addEventListener("message", e => {
  const d = e.data || {};
  if (d.type !== "cache-voice" || !Array.isArray(d.files)) return;
  const port = e.ports && e.ports[0];
  e.waitUntil((async () => {
    const c = await caches.open(VOICE);
    let done = 0, failed = 0;
    for (const f of d.files) {
      try {
        if (!(await c.match(f))) { const r = await fetch(f); if (r.ok && r.status === 200) await c.put(f, r); else failed++; }
      } catch (err) { failed++; }
      done++;
      if (port) port.postMessage({ type: "progress", done, total: d.files.length });
    }
    if (port) port.postMessage({ type: "done", failed });
  })());
});
