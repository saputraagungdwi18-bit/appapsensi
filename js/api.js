// Daftarkan Service Worker PWA di setiap halaman (path relatif terhadap halaman masing-masing)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const dalamSubfolder = /\/(siswa|guru|admin)\//.test(location.pathname);
    const prefix = dalamSubfolder ? '../' : './';
    navigator.serviceWorker.register(prefix + 'sw.js').catch(() => {});
  });
}

/**
 * js/api.js — Lapisan komunikasi ke backend APPSENSI (GAS REST API).
 * Aturan CORS GAS: POST WAJIB 'Content-Type': 'text/plain;charset=utf-8'.
 * Pola performa: dedupe request GET yang identik sedang "in-flight" (gas-scale-turbo §4.1).
 */
const Sesi = {
  KEY: 'appsensi_sesi',
  simpan(token, profil) {
    cacheBersih_();
    localStorage.setItem(this.KEY, JSON.stringify({ token, profil, waktu: Date.now() }));
  },
  ambil() {
    try { return JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) { return null; }
  },
  hapus() { cacheBersih_(); localStorage.removeItem(this.KEY); },
  token() { const s = this.ambil(); return s ? s.token : null; },
  profil() { const s = this.ambil(); return s ? s.profil : null; }
};

// Jaga setiap halaman role: panggil di awal setiap halaman terproteksi.
function wajibLogin(roleDiizinkan) {
  const s = Sesi.ambil();
  if (!s || !s.token) { location.href = pathKeLogin_(); return null; }
  if (roleDiizinkan && roleDiizinkan.indexOf(s.profil.role) === -1) {
    alert('Anda tidak memiliki akses ke halaman ini.');
    location.href = pathKeLogin_();
    return null;
  }
  return s.profil;
}
function pathKeLogin_() {
  const dalamSubfolder = /\/(siswa|guru|admin)\//.test(location.pathname);
  return (dalamSubfolder ? '../' : './') + 'index.html';
}

// Cache data baca (15 detik) di sessionStorage agar pindah halaman terasa instan.
// Dibersihkan otomatis saat ada data yang diubah, saat login, dan saat keluar.
const TTL_BACA = 15000;
const CACHE_PREFIX = 'api_cache_';
const POLA_BACA = /^(auth\.me|siswa\.list|lokasi\.list|guru\.list|absensi\.today|absensi\.history|absensi\.live|izin\.list|izin\.saya|laporan\.|pengaturan\.get)/;

function cacheAmbil_(k) {
  try {
    const r = JSON.parse(sessionStorage.getItem(CACHE_PREFIX + k) || 'null');
    if (r && Date.now() - r.waktu < TTL_BACA) return r.hasil;
  } catch (e) { /* abaikan */ }
  return null;
}
function cacheSimpan_(k, hasil) {
  try { sessionStorage.setItem(CACHE_PREFIX + k, JSON.stringify({ waktu: Date.now(), hasil })); } catch (e) { /* penuh */ }
}
function cacheBersih_() {
  try {
    Object.keys(sessionStorage).filter(x => x.indexOf(CACHE_PREFIX) === 0).forEach(x => sessionStorage.removeItem(x));
  } catch (e) { /* abaikan */ }
}

async function api(action, data) {
  if (!POLA_BACA.test(action)) {
    cacheBersih_();          // data berubah: buang cache baca
    return apiRun_(action, data);
  }
  const k = action + '|' + JSON.stringify(data || {});
  const ada = cacheAmbil_(k);
  if (ada) return ada;
  const hasil = await apiRun_(action, data);
  if (hasil.success) cacheSimpan_(k, hasil);
  return hasil;
}

async function apiRun_(action, data) {
  try {
    const res = await fetch(window.APP_CONFIG.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // WAJIB text/plain (hindari CORS preflight)
      body: JSON.stringify({ action, data: data || {}, token: Sesi.token() })
    });
    const json = await res.json();
    if (json.success === false && /Sesi tidak valid/.test(json.message || '')) {
      Sesi.hapus();
      sessionStorage.setItem('appsensi_keluar', '1');
      location.href = pathKeLogin_();
    }
    return json;
  } catch (err) {
    return { success: false, message: 'Gagal terhubung ke server. Periksa koneksi internet Anda.' };
  }
}

// Toast sederhana (dipakai semua halaman) — butuh elemen <div id="toast-container"> di body.
function tampilkanToast(pesan, jenis) {
  jenis = jenis || 'info';
  const warna = {
    success: ['bg-hadir-bg', 'text-hadir-text'],
    error: ['bg-danger-soft', 'text-on-danger-soft'],
    info: ['bg-sakit-bg', 'text-sakit-text'],
    warning: ['bg-izin-bg', 'text-izin-text']
  }[jenis] || ['bg-pending-bg', 'text-pending-text'];

  let box = document.getElementById('toast-container');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast-container';
    box.className = 'fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = 'px-4 py-2.5 rounded-md card-shadow font-label text-label-md ' + warna[0] + ' ' + warna[1];
  el.textContent = pesan;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// Kompres gambar dari <video>/canvas ke base64 JPEG kecil sebelum dikirim (PRD §6: ukuran payload)
function ambilFrameKamera(videoEl, maxWidth) {
  maxWidth = maxWidth || 480;
  const scale = Math.min(1, maxWidth / videoEl.videoWidth);
  const canvas = document.createElement('canvas');
  canvas.width = videoEl.videoWidth * scale;
  canvas.height = videoEl.videoHeight * scale;
  canvas.getContext('2d').drawImage(videoEl, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
}

function ambilLokasiGPS() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Perangkat tidak mendukung GPS.'));
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, akurasi: pos.coords.accuracy }),
      err => reject(new Error('Gagal mengambil lokasi GPS: ' + err.message)),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}


// Keluar dengan konfirmasi terlebih dahulu (dipakai semua tombol Keluar)
function aksiKeluar() {
  const ov = document.createElement('div');
  ov.className = 'fixed inset-0 bg-slate-900/50 z-[60] flex items-center justify-center p-5';
  ov.innerHTML = `
    <div class="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
      <div class="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
        <span class="material-symbols-outlined text-indigo-600" style="font-size:24px">logout</span>
      </div>
      <h2 class="text-lg font-semibold text-slate-800">Keluar dari aplikasi?</h2>
      <p class="text-sm text-slate-500 mt-2">Anda perlu masuk kembali untuk mengakses akun ini.</p>
      <div class="flex justify-end gap-3 mt-6">
        <button type="button" data-batal class="h-10 px-4 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">Batal</button>
        <button type="button" data-ok class="h-10 px-4 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">Ya, keluar</button>
      </div>
    </div>`;
  document.body.appendChild(ov);
  ov.querySelector('[data-batal]').addEventListener('click', () => ov.remove());
  ov.querySelector('[data-ok]').addEventListener('click', async () => {
    await api('auth.logout', {});
    Sesi.hapus();
    sessionStorage.setItem('appsensi_keluar', '1'); // login berikutnya tanpa splash
    location.href = pathKeLogin_();
  });
}


// Bunyi "absen berhasil" (dua nada naik) + getaran di HP. Dibuat dari kode, tanpa file audio.
function bunyiBerhasil() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    [660, 880].forEach((f, i) => {
      const t = ctx.currentTime + i * 0.18;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch (e) { /* perangkat tanpa audio */ }
  if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
}


// ---- Notifikasi absen berhasil: jendela apung + suara (bahasa Indonesia) -----
// Suara dari browser (speechSynthesis). Di iOS/Safari suara perlu sentuhan pengguna dulu,
// karena itu bukaKunciSuara_() dipanggil saat halaman dibuka.
let _suaraTerbuka = false;

// Lokasi file audio relatif terhadap halaman (halaman siswa berada di subfolder)
function jalurAudio_(nama) {
  const dalam = /\/(siswa|guru|admin)\//.test(location.pathname);
  return (dalam ? '../' : './') + 'assets/audio/' + nama;
}

// Putar file audio. Resolve true jika berhasil diputar sampai selesai.
function mainkanAudio_(nama) {
  return new Promise(resolve => {
    try {
      const a = new Audio(jalurAudio_(nama));
      a.onended = () => resolve(true);
      a.onerror = () => resolve(false);
      const p = a.play();
      if (p && p.catch) p.catch(() => resolve(false));
    } catch (e) { resolve(false); }
  });
}
function bukaKunciSuara_() {
  if (_suaraTerbuka || !('speechSynthesis' in window)) return;
  const buka = () => {
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    } catch (e) { /* abaikan */ }
    _suaraTerbuka = true;
    document.removeEventListener('pointerdown', buka);
  };
  document.addEventListener('pointerdown', buka);
}

function ucapkan(teks) {
  try {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(teks);
    u.lang = 'id-ID';
    u.rate = 1;
    u.pitch = 1;
    u.volume = 1;
    const suara = speechSynthesis.getVoices().find(v => /^id/i.test(v.lang));
    if (suara) u.voice = suara;
    speechSynthesis.speak(u);
  } catch (e) { /* perangkat tanpa suara */ }
}

function tampilkanPopupAbsen(mode, jam) {
  const masuk = mode === 'checkin';
  const judul = masuk ? 'Anda Berhasil Absen Masuk' : 'Anda Berhasil Absen Pulang';
  const teks = masuk ? 'Anda berhasil absen masuk' : 'Anda berhasil absen pulang';

  const ov = document.createElement('div');
  ov.className = 'fixed inset-0 z-[90] bg-slate-900/60 flex items-center justify-center p-5';
  ov.innerHTML = `
    <div class="popup-absen bg-white rounded-3xl shadow-2xl p-7 w-full max-w-xs text-center" role="alertdialog" aria-live="assertive">
      <div class="w-20 h-20 mx-auto rounded-full bg-emerald-100 flex items-center justify-center">
        <span class="material-symbols-outlined text-emerald-600" style="font-size:44px">check_circle</span>
      </div>
      <h3 class="mt-5 text-lg font-bold text-slate-800">${judul}</h3>
      <p class="mt-1 text-sm text-slate-500">Pukul ${esc(jam || '--:--')} WIB</p>
      <button type="button" id="popup-absen-ok" class="mt-6 w-full h-11 rounded-xl bg-gradient-to-r from-[#6d5efc] to-[#8f7bf8] text-white font-semibold">OK</button>
    </div>`;
  document.body.appendChild(ov);

  let sudahKembali = false;
  const kembali = () => { if (sudahKembali) return; sudahKembali = true; location.replace('./beranda.html'); };
  ov.querySelector('#popup-absen-ok').addEventListener('click', kembali);
  // Nada sukses dari file; jika gagal diputar, pakai nada sintetis.
  // Lalu kalimat dari file rekaman (assets/audio/absen-masuk.mp3 / absen-pulang.mp3);
  // jika belum ada, pakai suara bawaan perangkat.
  mainkanAudio_('absen-berhasil.mp3').then(ok => {
    if (!ok) bunyiBerhasil();
    return mainkanAudio_(masuk ? 'absen-masuk.mp3' : 'absen-pulang.mp3');
  }).then(ok => { if (!ok) ucapkan(teks); });
  setTimeout(kembali, 3500); // kembali ke beranda otomatis
}


// Dipanggil dari sentuhan pengguna (tombol Mulai): membuka kunci suara kalimat & nada
function kunciSuaraSekarang_() {
  try {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  } catch (e) { /* abaikan */ }
  try {
    const a = new Audio(jalurAudio_('absen-berhasil.mp3'));
    a.volume = 0;
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* abaikan */ }
}


// Panggilan API dengan batas waktu: jika server tidak membalas, hasilnya timeout (tidak menggantung)
function apiBatas(action, data, ms) {
  return Promise.race([
    api(action, data),
    new Promise(resolve => setTimeout(() => resolve({ success: false, timeout: true, message: 'Waktu tunggu habis.' }), ms))
  ]);
}
