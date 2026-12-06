const CACHE_NAME = 'appsensi-v5';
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
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Backend GAS: langsung ke jaringan, tidak pernah dari cache
  if (url.origin.includes('script.google.com')) return;
  // Lintas-asal (CDN): biarkan browser
  if (url.origin !== self.location.origin) return;
  // File sendiri: jaringan dulu; jika lambat (>2,5 detik) pakai cache agar tetap cepat
  event.respondWith(jaringanDenganCadangan(req, 2500));
});

function jaringanDenganCadangan(req, batasMs) {
  return new Promise((resolve) => {
    let selesai = false;
    const selesaikan = (res) => { if (!selesai) { selesai = true; resolve(res); } };
    const timer = setTimeout(() => {
      caches.match(req).then((c) => { if (c) selesaikan(c); });
    }, batasMs);
    fetch(req).then((res) => {
      clearTimeout(timer);
      if (res && res.ok) caches.open(CACHE_NAME).then((c) => c.put(req, res.clone()));
      selesaikan(res);
    }).catch(() => {
      clearTimeout(timer);
      caches.match(req).then((c) => selesaikan(c || new Response('Tidak ada koneksi', { status: 503 })));
    });
  });
}
