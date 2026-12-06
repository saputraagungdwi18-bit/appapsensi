/**
 * js/face.js — Pengenalan wajah & deteksi kedipan sepenuhnya di browser.
 * Dibutuhkan: library face-api.js (dimuat dari CDN di halaman) dan model
 * di folder ./models (lihat PANDUAN_INSTALASI.md bagian Wajah).
 *
 * Catatan keamanan: pencocokan di browser mudah dilewati oleh klien yang
 * sudah dimodifikasi. Karena itu backend tetap mewajibkan jarak wajah dan
 * kedipan dikirim, dan foto bukti absensi disimpan untuk ditinjau guru.
 */
const FACE = {
  AMBANG_COCOK: 0.5,      // jarak Euclidean di bawah ini = wajah sama (standar face-api.js)
  EAR_TUTUP: 0.20,        // Eye Aspect Ratio di bawah ini = mata tertutup
  EAR_BUKA: 0.26,         // di atas ini = mata terbuka kembali (celah histeresis mengurangi salah deteksi)
  MIN_FRAME_TUTUP: 3,     // mata harus tertutup minimal beberapa frame berturut-turut
  MIN_FRAME_COCOK: 5,     // jumlah frame cocok berturut-turut sebelum dinyatakan valid
  _siap: null
};

// Library face-api dimuat hanya saat dibutuhkan (hemat waktu buka halaman lain)
function muatLibFace_() {
  if (window.faceapi) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.13/dist/face-api.js';
    sc.onload = resolve;
    sc.onerror = () => reject(new Error('Gagal memuat library pengenalan wajah. Periksa koneksi.'));
    document.head.appendChild(sc);
  });
}

// Muat ketiga model sekali saja per halaman.
// Sebelum memuat, setiap file manifest dicek dulu agar pesan error menunjuk
// URL yang sebenarnya gagal (bukan sekadar "Failed to fetch").
async function cekFileModel_(base, namaManifest) {
  const url = base + '/' + namaManifest;
  let res;
  try {
    res = await fetch(url, { cache: 'no-cache' });
  } catch (e) {
    throw new Error('Tidak bisa mengambil model dari ' + url +
      '. Pastikan file ada di folder models/ dan halaman dibuka lewat https:// (bukan file://).');
  }
  if (!res.ok) {
    throw new Error('File model tidak ditemukan (HTTP ' + res.status + '): ' + url +
      '. Periksa nama file dan letak folder models/.');
  }
}

function muatModelWajah(pathModel) {
  if (FACE._siap) return FACE._siap;
  const base = pathModel || './models';
  if (location.protocol === 'file:') {
    return Promise.reject(new Error('Halaman dibuka dari file lokal (file://). Buka lewat GitHub Pages (https://) atau server lokal.'));
  }
  FACE._siap = (async () => {
    await muatLibFace_();
    await cekFileModel_(base, 'tiny_face_detector_model-weights_manifest.json');
    await cekFileModel_(base, 'face_landmark_68_model-weights_manifest.json');
    await cekFileModel_(base, 'face_recognition_model-weights_manifest.json');
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(base),
      faceapi.nets.faceLandmark68Net.loadFromUri(base),
      faceapi.nets.faceRecognitionNet.loadFromUri(base)
    ]);
  })().catch(err => { FACE._siap = null; throw err; });
  return FACE._siap;
}

// Salin frame video ke canvas tersembunyi. Pada banyak HP Android, membaca
// <video> langsung oleh detektor sering menghasilkan frame kosong/tertinggal.
function salinFrameKeCanvas(video, lebar) {
  lebar = lebar || 320;
  if (!FACE._canvas) FACE._canvas = document.createElement('canvas');
  const c = FACE._canvas;
  const skala = Math.min(1, lebar / video.videoWidth);
  c.width = Math.round(video.videoWidth * skala);
  c.height = Math.round(video.videoHeight * skala);
  c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
  return c;
}

// Deteksi satu wajah pada elemen <img>/<video>/<canvas>, kembalikan deskriptor + landmark mata
async function deteksiWajah(elemen) {
  const hasil = await faceapi
    .detectSingleFace(elemen, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.3 }))
    .withFaceLandmarks()
    .withFaceDescriptor();
  if (!hasil) return null;
  return {
    descriptor: Array.from(hasil.descriptor),
    mataKiri: hasil.landmarks.getLeftEye(),
    mataKanan: hasil.landmarks.getRightEye()
  };
}

// Eye Aspect Ratio — rasio tinggi mata terhadap lebar mata (enam titik landmark)
function hitungEAR(mata) {
  const jarak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  return (jarak(mata[1], mata[5]) + jarak(mata[2], mata[4])) / (2 * jarak(mata[0], mata[3]));
}
function rataEAR(deteksi) {
  return (hitungEAR(deteksi.mataKiri) + hitungEAR(deteksi.mataKanan)) / 2;
}

// Jarak antara dua deskriptor (semakin kecil semakin mirip)
function jarakWajah(a, b) {
  return faceapi.euclideanDistance(a, b);
}

// Pelacak kedipan ADAPTIF: ambang dihitung dari EAR mata terbuka milik orang
// tersebut. Kedipan = EAR turun minimal 10% dari nilai terbuka, lalu kembali
// di atas 95% nilai terbuka. Dibuat longgar karena sampel kamera HP tidak rapat.
function buatPelacakKedip() {
  const terbuka = [];
  let tertutup = false, kedip = false;
  const median = arr => { const t = [...arr].sort((a, b) => a - b); return t[Math.floor(t.length / 2)]; };
  return {
    update(ear) {
      if (terbuka.length < 3) { terbuka.push(ear); return false; }
      const base = median(terbuka);
      if (ear < base * 0.90) {
        tertutup = true;
      } else {
        if (tertutup && ear > base * 0.95) kedip = true;
        tertutup = false;
        if (ear >= base * 0.95) { terbuka.push(ear); if (terbuka.length > 15) terbuka.shift(); }
      }
      return kedip;
    },
    sudahBerkedip() { return kedip; },
    info() { return terbuka.length >= 3 ? median(terbuka) : null; }
  };
}
