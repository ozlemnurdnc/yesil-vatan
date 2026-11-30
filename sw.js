// Yeşil Vatan - Service Worker
// Uygulama dosyalarını ve kütüphaneleri telefonda saklar; internet yokken de uygulama açılır.

const ONBELLEK = "yesil-vatan-v5";
const DOSYALAR = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "manifest.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/fidan-desen.svg",
  "icons/fidan-desen-yesil.svg",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js",
];

// Kurulumda dosyaları kaydet
self.addEventListener("install", function (olay) {
  olay.waitUntil(
    caches.open(ONBELLEK).then(function (onbellek) { return onbellek.addAll(DOSYALAR); })
  );
  self.skipWaiting();
});

// Eski önbellekleri temizle
self.addEventListener("activate", function (olay) {
  olay.waitUntil(
    caches.keys().then(function (adlar) {
      return Promise.all(adlar.filter(function (ad) { return ad !== ONBELLEK; })
        .map(function (ad) { return caches.delete(ad); }));
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (olay) {
  if (olay.request.method !== "GET") return;
  const url = olay.request.url;
  const kutuphane = url.startsWith("https://unpkg.com/") || url.startsWith("https://www.gstatic.com/firebasejs/");
  const bizim = url.startsWith(self.location.origin);
  if (!kutuphane && !bizim) return;   // Firebase verileri ve harita görüntüleri kendi işini yapsın

  if (kutuphane) {
    // Kütüphaneler değişmez: önce kayıtlı kopya, yoksa internet
    olay.respondWith(
      caches.match(olay.request).then(function (kayitli) { return kayitli || fetch(olay.request); })
    );
  } else {
    // Bizim dosyalarımız: önce internet (en güncel hâl), yoksa kayıtlı kopya
    olay.respondWith(
      fetch(olay.request)
        .then(function (cevap) {
          const kopya = cevap.clone();
          caches.open(ONBELLEK).then(function (onbellek) { onbellek.put(olay.request, kopya); });
          return cevap;
        })
        .catch(function () { return caches.match(olay.request); })
    );
  }
});