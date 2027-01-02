// Интернэттэй үед шинэ хувилбарыг татаж, интернэтгүй үед сүүлд хадгалсныг харуулна.
const CACHE = "dohio-3";
const FILES = ["./", "style.css", "content.js", "terms.js", "../podcasts.js", "art.js", "app.js", "manifest.webmanifest", "icon-192.png",
  ...["onest-cyrillic-wght", "onest-cyrillic-ext-wght", "onest-latin-wght", "fira-sans-extra-condensed-cyrillic-800", "fira-sans-extra-condensed-cyrillic-ext-800", "fira-sans-extra-condensed-latin-800"].map(f => `fonts/${f}-normal.woff2`)];
addEventListener("install", e => { skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("dohio-") && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener("fetch", e => {
  if (e.request.method !== "GET" || e.request.headers.has("range") || e.request.destination === "audio" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
