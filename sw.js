const CACHE_NAME = 'appsensi-v2';
const STATIC_ASSETS = [
  './', './index.html',
  './css/style.css', './js/config.js', './js/api.js', './js/tw-config.js', './js/face.js',
  './manifest.json', './assets/icon-192.png', './assets/icon-512.png',
  './siswa/beranda.html', './siswa/verifikasi.html', './siswa/riwayat.html', './siswa/izin.html',
  './guru/dashboard.html', './guru/verifikasi-izin.html',
  './admin/dashboard.html', './admin/siswa.html', './admin/lokasi.html', './admin/laporan.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((key) => { if (key !== CACHE_NAME) return caches.delete(key); })))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Permintaan ke backend GAS TIDAK boleh diambil dari cache — selalu network (data live)
  if (url.origin.includes('script.google.com')) {
    event.respondWith(fetch(event.request));
    return;
  }
  // File statis: cache dulu, fallback network
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
