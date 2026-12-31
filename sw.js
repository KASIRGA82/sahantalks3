/* Sahan Talks servis çalışanı: önce ağ, bağlantı yoksa son kaydedilen sayfa. */
const V = "sahan-talks-v11";
const KABUK = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(KABUK)).then(() => self.skipWaiting()));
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
  const u = new URL(r.url);
  if (u.origin !== location.origin) return; // Supabase ve diğer dış istekler olduğu gibi geçer
  e.respondWith(
    fetch(r)
      .then((res) => { const kopya = res.clone(); caches.open(V).then((c) => c.put(r, kopya)); return res; })
      .catch(() => caches.match(r).then((m) => m || caches.match("index.html")))
  );
});
