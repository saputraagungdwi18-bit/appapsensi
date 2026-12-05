/**
 * js/admin-shell.js — kerangka halaman admin: menu sidebar, navigasi bawah HP,
 * dan menu profil (ubah kata sandi & keluar). Bergantung pada api.js & admin-akun.js.
 */
const ADMIN_MENU = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', href: './dashboard.html' },
  { id: 'siswa', label: 'Data Siswa', icon: 'group', href: './siswa.html' },
  { id: 'guru', label: 'Data Guru', icon: 'school', href: './guru.html' },
  { id: 'izin', label: 'Verifikasi Izin', icon: 'fact_check', href: './izin.html' },
  { id: 'lokasi', label: 'Lokasi & Radius', icon: 'location_on', href: './lokasi.html' },
  { id: 'laporan', label: 'Laporan', icon: 'assessment', href: './laporan.html' }
];

function adminShell(aktif, opsi) {
  opsi = opsi || {};
  const profil = Sesi.profil() || {};
  const judul = (ADMIN_MENU.find(m => m.id === aktif) || {}).label || 'Admin';

  // Sidebar (laptop)
  const aside = document.querySelector('aside');
  if (aside) {
    const nav = aside.querySelector('nav');
    if (nav) {
      nav.innerHTML = ADMIN_MENU.map(m => `
        <a href="${m.href}" class="${m.id === aktif ? 'admin-nav-active text-on-navy' : 'text-navy-muted hover:text-on-navy'} flex items-center gap-3 px-gutter-lg py-2.5 font-label text-label-lg">
          <span class="material-symbols-outlined text-[20px]">${m.icon}</span><span>${m.label}</span>
        </a>`).join('');
    }
    const namaEl = aside.querySelector('#nama-admin');
    if (namaEl) namaEl.textContent = profil.nama || 'Admin';
  }

  // Navigasi bawah (HP): 4 menu utama + Lainnya
  const bawah = document.querySelector('nav[aria-label="Navigasi admin"]');
  if (bawah) {
    const item = (m) => `
      <a href="${m.href}" class="flex flex-col items-center justify-center gap-0.5 ${m.id === aktif ? 'text-primary' : 'text-light-on-surface-muted'}">
        <span class="material-symbols-outlined text-[20px]">${m.icon}</span><span class="font-label text-[10px]">${m.id === 'dashboard' ? 'Beranda' : m.label.split(' ').pop()}</span>
      </a>`;
    bawah.className = 'lg:hidden fixed bottom-0 left-0 w-full z-30 bg-light-background border-t border-light-border h-16 grid grid-cols-5';
    bawah.innerHTML = ['dashboard', 'siswa', 'guru', 'izin'].map(id => item(ADMIN_MENU.find(m => m.id === id))).join('') + `
      <button type="button" id="menu-lainnya" class="flex flex-col items-center justify-center gap-0.5 text-light-on-surface-muted">
        <span class="material-symbols-outlined text-[20px]">more_horiz</span><span class="font-label text-[10px]">Lainnya</span>
      </button>`;
    bawah.querySelector('#menu-lainnya').addEventListener('click', bukaMenuLainnya);
  }

  // Bilah atas di setiap halaman (kecuali yang punya header sendiri)
  if (opsi.topbar !== false && aside && aside.nextElementSibling) {
    const bar = document.createElement('div');
    bar.className = 'h-14 bg-light-background border-b border-light-border px-gutter-xl flex items-center justify-between';
    bar.innerHTML = `<p class="font-label text-label-md text-light-on-surface-muted">Admin / <span class="text-light-on-surface font-medium">${esc(judul)}</span></p><div id="profil-topbar"></div>`;
    aside.nextElementSibling.prepend(bar);
    pasangProfil(bar.querySelector('#profil-topbar'));
  } else if (opsi.profilSlot) {
    pasangProfil(document.querySelector(opsi.profilSlot));
  }
}

function pasangProfil(el) {
  if (!el) return;
  const p = Sesi.profil() || {};
  el.innerHTML = `
    <div class="relative">
      <button type="button" id="btn-profil" class="flex items-center gap-2 rounded-full pl-1 pr-2 py-1 hover:bg-light-surface transition" aria-label="Menu profil">
        <span class="w-9 h-9 rounded-full bg-primary text-on-primary font-label text-label-md flex items-center justify-center">${esc(inisial(p.nama || 'A'))}</span>
        <span class="material-symbols-outlined text-[18px] text-light-on-surface-muted">expand_more</span>
      </button>
      <div id="menu-profil" class="hidden absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-light-border overflow-hidden z-50">
        <div class="px-4 py-3 border-b border-light-border">
          <p class="font-label text-label-lg">${esc(p.nama || 'Admin')}</p>
          <p class="font-label text-label-md text-light-on-surface-muted">Administrator</p>
        </div>
        <button type="button" id="aksi-sandi" class="w-full text-left px-4 py-2.5 font-label text-label-lg hover:bg-light-surface flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">key</span>Ubah Kata Sandi</button>
        <button type="button" id="aksi-keluar" class="w-full text-left px-4 py-2.5 font-label text-label-lg text-danger hover:bg-light-surface flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">logout</span>Keluar</button>
      </div>
    </div>`;
  const menu = el.querySelector('#menu-profil');
  el.querySelector('#btn-profil').addEventListener('click', (e) => { e.stopPropagation(); menu.classList.toggle('hidden'); });
  document.addEventListener('click', (e) => { if (!el.contains(e.target)) menu.classList.add('hidden'); });
  el.querySelector('#aksi-sandi').addEventListener('click', () => { menu.classList.add('hidden'); dialogGantiSandiSendiri(); });
  el.querySelector('#aksi-keluar').addEventListener('click', () => aksiKeluar());
}

// Ubah kata sandi admin sendiri (perlu kata sandi saat ini)
function dialogGantiSandiSendiri() {
  const mata = (id) => `<div class="relative"><input id="${id}" type="password" class="w-full h-10 pl-3 pr-10 rounded border border-light-border"><button type="button" data-mata="${id}" class="absolute right-2 top-2 text-light-on-surface-muted"><span class="material-symbols-outlined text-[20px]">visibility</span></button></div>`;
  const box = bukaBox_(`
    <div class="flex items-center justify-between mb-gutter-md">
      <h2 class="font-headline text-headline-sm">Ubah Kata Sandi</h2>
      <button type="button" data-tutup class="text-light-on-surface-muted text-[20px]">✕</button>
    </div>
    <label class="flex flex-col gap-1"><span class="font-label text-label-lg">Kata sandi saat ini *</span>${mata('sb-lama')}</label>
    <label class="flex flex-col gap-1 mt-gutter-md"><span class="flex justify-between font-label text-label-lg">Kata sandi baru * <span class="text-label-md text-light-on-surface-muted font-normal">min. 8 karakter, huruf + angka</span></span>${mata('sb-baru')}</label>
    <label class="flex flex-col gap-1 mt-gutter-md"><span class="font-label text-label-lg">Ulangi kata sandi baru *</span>${mata('sb-ulang')}</label>
    <p id="sb-err" class="hidden mt-3 font-label text-label-md text-on-danger-soft bg-danger-soft rounded px-3 py-2"></p>
    <button type="button" id="sb-simpan" class="w-full h-11 rounded-md bg-primary text-on-primary font-label text-label-lg mt-gutter-md">Simpan Kata Sandi</button>
    <p class="font-label text-label-md text-light-on-surface-muted mt-gutter-md">ⓘ Setelah diganti, perangkat lain yang sedang masuk akan keluar otomatis.</p>`);

  box.querySelectorAll('[data-mata]').forEach(b => b.addEventListener('click', () => {
    const inp = box.querySelector('#' + b.dataset.mata);
    inp.type = inp.type === 'password' ? 'text' : 'password';
    b.querySelector('span').textContent = inp.type === 'password' ? 'visibility' : 'visibility_off';
  }));

  const err = box.querySelector('#sb-err');
  const tampilErr = m => { err.textContent = m; err.classList.remove('hidden'); };
  box.querySelector('#sb-simpan').addEventListener('click', async () => {
    err.classList.add('hidden');
    const lama = box.querySelector('#sb-lama').value;
    const baru = box.querySelector('#sb-baru').value;
    const ulang = box.querySelector('#sb-ulang').value;
    if (!lama) return tampilErr('Masukkan kata sandi saat ini.');
    if (baru.length < 8 || !/[A-Za-z]/.test(baru) || !/[0-9]/.test(baru)) return tampilErr('Kata sandi minimal 8 karakter dan harus memuat huruf dan angka.');
    if (baru !== ulang) return tampilErr('Ulangi kata sandi baru tidak sama.');
    const res = await api('auth.gantiSandiSendiri', { sandiLama: lama, sandiBaru: baru });
    if (!res.success) return tampilErr(res.message);
    Sesi.simpan(res.data.token, Sesi.profil());
    tutupBox_();
    tampilkanToast(res.message, 'success');
  });
  tutupOnKlik_(box, () => {}, null);
}

// Menu tambahan di HP
function bukaMenuLainnya() {
  const box = bukaBox_(`
    <div class="flex items-center justify-between mb-gutter-md">
      <h2 class="font-headline text-headline-sm">Menu Lainnya</h2>
      <button type="button" data-tutup class="text-light-on-surface-muted text-[20px]">✕</button>
    </div>
    <div class="flex flex-col">
      <a href="./lokasi.html" class="flex items-center gap-3 px-2 py-3 rounded-lg hover:bg-light-surface font-label text-label-lg"><span class="material-symbols-outlined text-[20px]">location_on</span>Lokasi &amp; Radius</a>
      <a href="./laporan.html" class="flex items-center gap-3 px-2 py-3 rounded-lg hover:bg-light-surface font-label text-label-lg"><span class="material-symbols-outlined text-[20px]">assessment</span>Laporan</a>
      <button type="button" id="lain-sandi" class="flex items-center gap-3 px-2 py-3 rounded-lg hover:bg-light-surface font-label text-label-lg text-left"><span class="material-symbols-outlined text-[20px]">key</span>Ubah Kata Sandi</button>
      <button type="button" id="lain-keluar" class="flex items-center gap-3 px-2 py-3 rounded-lg hover:bg-light-surface font-label text-label-lg text-danger text-left"><span class="material-symbols-outlined text-[20px]">logout</span>Keluar</button>
    </div>`);
  tutupOnKlik_(box, () => {}, null);
  box.querySelector('#lain-sandi').addEventListener('click', () => { tutupBox_(); dialogGantiSandiSendiri(); });
  box.querySelector('#lain-keluar').addEventListener('click', () => { tutupBox_(); aksiKeluar(); });
}
