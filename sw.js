/* Sahan Talks servis çalışanı: sayfa anında kayıtlı sürümden açılır, arkada yenilenir; yeni sürüm varsa sayfaya haber verir. */
const V = "sahan-talks-v17";
const KABUK = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "logo.png",
  "fonts/archivo-black-ext.woff2", "fonts/archivo-black-latin.woff2", "fonts/archivo-ext.woff2", "fonts/archivo-latin.woff2"];
const DIS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
const IDX = new URL("index.html", self.registration.scope).href;
const KOK = new URL("./", self.registration.scope).href;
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
function ayniSurum(a, b) {
  const ea = a.headers.get("etag"), eb = b.headers.get("etag");
  if (ea && eb) return ea === eb;
  return a.headers.get("content-length") === b.headers.get("content-length") && a.headers.get("last-modified") === b.headers.get("last-modified");
}
async function haberVer() { // yeni sayfa henüz açılmamış olabilir: birkaç kez yinele (sayfa uyarıyı tekrar göstermez)
  for (let i = 0; i < 6; i++) {
    const l = await self.clients.matchAll({ type: "window" });
    l.forEach((c) => c.postMessage({ t: "yeni" }));
    await new Promise((r) => setTimeout(r, 500));
  }
}
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (r.url === DIS) { // Supabase betiği: önce kayıtlı, arkada yenile
    e.respondWith(caches.match(r).then((m) => {
      const f = fetch(r).then((res) => { const k = res.clone(); caches.open(V).then((c) => c.put(r, k)); return res; }).catch(() => m);
      return m || f;
    }));
    return;
  }
  if (u.origin !== location.origin) return; // Supabase API ve diğer dış istekler olduğu gibi geçer
  if (r.mode === "navigate" || r.url === IDX || r.url === KOK) { // sayfa: anında kayıtlıdan, arkada yenile
    e.respondWith((async () => {
      const c = await caches.open(V);
      const eski = await c.match(IDX);
      const ag = fetch(IDX, { cache: "no-cache" }).then(async (res) => {
        if (res.ok) {
          await c.put(IDX, res.clone());
          if (eski && !ayniSurum(eski, res)) await haberVer();
        }
        return res;
      }).catch(() => null);
      e.waitUntil(ag);
      return eski || (await ag) || (await caches.match(IDX)) || Response.error();
    })());
    return;
  }
  e.respondWith( // görseller, yazı tipleri: önce kayıtlı, arkada yenile
    caches.match(r).then((m) => {
      const f = fetch(r).then((res) => { if (res.ok) { const k = res.clone(); caches.open(V).then((c) => c.put(r, k)); } return res; }).catch(() => m);
      return m || f;
    })
  );
});
