/**
 * js/pwa-install.js — banner "Pasang Aplikasi" di bawah halaman login.
 * - Chrome/Edge (desktop) & Android: tombol Pasang memunculkan dialog instalasi.
 * - iPhone/iPad (Safari): tidak ada instalasi otomatis, jadi tampil petunjuk
 *   "Bagikan → Tambah ke Layar Utama".
 * Banner tidak muncul lagi jika sudah terpasang atau ditolak (7 hari).
 */
(function () {
  const KUNCI = 'appsensi_pasang_tolak';
  const TOLAK_HARI = 7;

  const sudahTerpasang = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (sudahTerpasang) return;

  const tolak = Number(localStorage.getItem(KUNCI) || 0);
  if (tolak && Date.now() - tolak < TOLAK_HARI * 86400000) return;

  const iOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let pemasangan = null;

  function tampil(judul, teks, adaTombolPasang) {
    if (document.getElementById('pasang-banner')) return;
    const el = document.createElement('div');
    el.id = 'pasang-banner';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Pasang aplikasi');
    el.className = 'fixed left-4 right-4 bottom-4 mx-auto max-w-md z-[70] bg-white rounded-2xl shadow-2xl shadow-slate-900/20 border border-slate-100 p-4 flex items-start gap-3';
    el.innerHTML = `
      <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center shrink-0">
        <span class="material-symbols-outlined text-white text-[22px]">install_mobile</span>
      </div>
      <div class="min-w-0 flex-1">
        <p class="font-semibold text-slate-800 text-sm">${judul}</p>
        <p class="text-xs text-slate-500 mt-0.5 leading-relaxed">${teks}</p>
        <div class="flex items-center justify-end gap-2 mt-3">
          <button type="button" id="pasang-nanti" class="h-9 px-3 rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-100">Nanti</button>
          ${adaTombolPasang ? '<button type="button" id="pasang-ya" class="h-9 px-4 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-blue-600 shadow-md shadow-indigo-600/30">Pasang</button>' : ''}
        </div>
      </div>
      <button type="button" id="pasang-tutup" aria-label="Tutup" class="text-slate-400 hover:text-slate-600 -mt-1 -mr-1 p-1">
        <span class="material-symbols-outlined text-[18px]">close</span>
      </button>`;
    document.body.appendChild(el);
    const tutup = (simpanTolak) => {
      if (simpanTolak) localStorage.setItem(KUNCI, String(Date.now()));
      el.remove();
    };
    el.querySelector('#pasang-nanti').addEventListener('click', () => tutup(true));
    el.querySelector('#pasang-tutup').addEventListener('click', () => tutup(true));
    const ya = el.querySelector('#pasang-ya');
    if (ya) ya.addEventListener('click', async () => {
      if (!pemasangan) return;
      pemasangan.prompt();
      const pilihan = await pemasangan.userChoice;
      pemasangan = null;
      if (pilihan.outcome === 'accepted') tutup(false);
      else tutup(true);
    });
  }

  // Chrome, Edge (desktop & Android)
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pemasangan = e;
    tampil('Pasang APPSENSI', 'Buka lebih cepat langsung dari layar utama atau desktop, tanpa membuka browser.', true);
  });

  window.addEventListener('appinstalled', () => {
    const el = document.getElementById('pasang-banner');
    if (el) el.remove();
    pemasangan = null;
  });

  // iPhone / iPad: instalasi lewat menu Bagikan
  if (iOS) {
    window.addEventListener('load', () => {
      setTimeout(() => tampil('Pasang APPSENSI', 'Ketuk ikon <b>Bagikan</b> di Safari, lalu pilih <b>Tambah ke Layar Utama</b>.', false), 1200);
    });
  }
})();
