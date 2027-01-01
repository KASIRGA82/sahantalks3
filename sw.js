/* Sahan Talks servis çalışanı: sayfa önce ağdan, bağlantı yoksa kayıtlı sürümden (sayaç çevrimdışı da açılır). */
const V = "sahan-talks-v13";
const KABUK = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "logo.png"];
const DIS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => Promise.all(KABUK.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  if (r.url === DIS) { // Supabase betiği: önce kayıtlı, arkada yenile
    e.respondWith(caches.match(r).then((m) => {
      const f = fetch(r).then((res) => { const k = res.clone(); caches.open(V).then((c) => c.put(r, k)); return res; }).catch(() => m);
      return m || f;
    }));
    return;
  }
  const u = new URL(r.url);
  if (u.origin !== location.origin) return; // Supabase API ve diğer dış istekler olduğu gibi geçer
  e.respondWith(
    fetch(r)
      .then((res) => { if (res.ok) { const k = res.clone(); caches.open(V).then((c) => c.put(r, k)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match("index.html")))
  );
});
