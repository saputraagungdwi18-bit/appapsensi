const CACHE_NAME = 'appsensi-v4';
const STATIC_ASSETS = [
  './', './index.html',
  './css/style.css', './js/config.js', './js/api.js', './js/tw-config.js', './js/face.js', './js/app-native.js', './js/pwa-install.js', './js/admin-akun.js', './js/admin-shell.js', './js/izin-verifikasi.js',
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

  // Backend GAS: selalu network, tidak pernah dari cache
  if (url.origin.includes('script.google.com')) {
    event.respondWith(fetch(event.request));
    return;
  }
  // File sendiri: NETWORK-FIRST — ambil versi terbaru dari server, cache hanya cadangan offline
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request).then((res) => {
        const salinan = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(event.request, salinan));
        return res;
      }).catch(() => caches.match(event.request))
    );
    return;
  }
  // CDN & lainnya: biarkan browser yang menangani
});
