/**
 * js/admin-shell.js — kerangka halaman admin: sidebar samping (desktop) dan
 * drawer (HP, dibuka dengan tombol menu). Tanpa navigasi bawah.
 * Bergantung pada api.js dan admin-akun.js (esc, inisial, bukaBox_, tutupBox_, tutupOnKlik_).
 */
const ADMIN_GRUP = [
  { judul: 'UTAMA', item: [{ id: 'dashboard', label: 'Dashboard', icon: 'space_dashboard', href: './dashboard.html' }] },
  { judul: 'DATA', item: [
      { id: 'siswa', label: 'Data Siswa', icon: 'group', href: './siswa.html' },
      { id: 'guru', label: 'Data Guru', icon: 'school', href: './guru.html' }] },
  { judul: 'LAYANAN', item: [{ id: 'izin', label: 'Verifikasi Izin', icon: 'fact_check', href: './izin.html' }] },
  { judul: 'PENGATURAN', item: [
      { id: 'pengaturan', label: 'Jam Kehadiran', icon: 'schedule', href: './pengaturan.html' },
      { id: 'lokasi', label: 'Lokasi & Radius', icon: 'location_on', href: './lokasi.html' },
      { id: 'laporan', label: 'Laporan', icon: 'assessment', href: './laporan.html' }] }
];
const GURU_GRUP = [
  { judul: 'UTAMA', item: [{ id: 'dashboard', label: 'Dashboard', icon: 'space_dashboard', href: './dashboard.html' }] },
  { judul: 'LAYANAN', item: [{ id: 'izin', label: 'Verifikasi Izin', icon: 'fact_check', href: './verifikasi-izin.html' }] }
];

function adminShell(aktif, opsi) {
  kerangkaShell(ADMIN_GRUP, 'Admin & TU', aktif, opsi);
}
function guruShell(aktif, opsi) {
  kerangkaShell(GURU_GRUP, 'Guru / Wali Kelas', aktif, opsi);
}

function kerangkaShell(grup, subjudul, aktif, opsi) {
  opsi = opsi || {};
  const profil = Sesi.profil() || {};
  const semuaItem = [].concat(...grup.map(g => g.item));
  const judul = (semuaItem.find(m => m.id === aktif) || {}).label || 'Beranda';
  const aside = document.querySelector('aside');
  if (!aside) return;

  // Hapus navigasi bawah lama (HP memakai drawer sidebar)
  document.querySelectorAll('nav[aria-label="Navigasi admin"], nav[aria-label="Navigasi guru"]').forEach(n => n.remove());

  // Susunan induk: satu baris, tanpa padding bawah bekas navigasi bawah
  const induk = aside.parentElement;
  if (induk) { induk.className = 'min-h-screen flex overflow-x-clip'; }

  // ---- Sidebar ----------------------------------------------------------
  aside.id = 'sidebar-admin';
  aside.className = 'fixed lg:sticky top-0 left-0 z-50 h-screen w-64 lg:w-60 shrink-0 bg-white border-r border-slate-200 flex flex-col -translate-x-full lg:translate-x-0 transition-transform duration-200';
  const itemHtml = (m) => {
    const aktifItem = m.id === aktif;
    const kelas = aktifItem
      ? 'bg-gradient-to-r from-[#6d5efc] to-[#8f7bf8] text-white shadow-md shadow-indigo-500/25'
      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800';
    return `<a href="${m.href}" class="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition ${kelas}">
      <span class="material-symbols-outlined text-[20px]">${m.icon}</span><span>${m.label}</span></a>`;
  };
  aside.innerHTML = `
    <div class="px-6 pt-7 pb-5 flex items-center gap-3">
      <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6d5efc] to-[#22c7e8] flex items-center justify-center text-white shadow-md">
        <span class="material-symbols-outlined">verified_user</span>
      </div>
      <div><p class="font-bold text-lg text-slate-800 leading-tight">APPSENSI</p><p class="text-xs text-slate-400">${esc(subjudul)}</p></div>
    </div>
    <nav class="flex-1 overflow-y-auto px-3 pb-4 flex flex-col">
      ${grup.map(g => `
        <p class="px-4 pt-5 pb-2 text-[11px] font-semibold tracking-wider text-slate-400">${g.judul}</p>
        <div class="flex flex-col gap-1">${g.item.map(itemHtml).join('')}</div>`).join('')}
    </nav>
    <div class="hidden"><span id="nama-admin"></span><button id="btn-logout" type="button"></button></div>`;
  aside.querySelector('#btn-logout').addEventListener('click', () => aksiKeluar());

  // ---- Drawer HP: latar gelap & tombol menu ----------------------------
  if (!document.getElementById('shell-overlay')) {
    document.body.insertAdjacentHTML('beforeend', '<div id="shell-overlay" class="hidden fixed inset-0 bg-slate-900/40 z-40 lg:hidden"></div>');
  }
  const overlay = document.getElementById('shell-overlay');
  const bukaSidebar = (buka) => {
    aside.classList.toggle('translate-x-0', buka);
    aside.classList.toggle('-translate-x-full', !buka);
    overlay.classList.toggle('hidden', !buka);
  };
  overlay.addEventListener('click', () => bukaSidebar(false));

  // Tombol menu: pakai #btn-menu halaman bila ada, jika tidak buat di bilah atas
  let tombolMenu = document.getElementById('btn-menu');
  const buatTombolMenu = () => {
    const b = document.createElement('button');
    b.id = 'btn-menu';
    b.type = 'button';
    b.setAttribute('aria-label', 'Buka menu');
    b.className = 'lg:hidden w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600';
    b.innerHTML = '<span class="material-symbols-outlined">menu</span>';
    return b;
  };
  if (opsi.topbar !== false && aside.nextElementSibling) {
    const bar = document.createElement('div');
    bar.className = 'h-14 bg-light-background border-b border-light-border px-gutter-lg lg:px-gutter-xl flex items-center justify-between gap-3';
    bar.innerHTML = `<div class="flex items-center gap-3 min-w-0"><div id="slot-menu"></div>
      <p class="font-label text-label-md text-light-on-surface-muted truncate">${esc(subjudul.split(' ')[0])} / <span class="text-light-on-surface font-medium">${esc(judul)}</span></p></div>
      <div class="hidden md:block relative w-72 shrink-0"><input id="cari-global" class="w-full h-10 pl-10 pr-3 rounded-xl bg-slate-100 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#6d5efc]/30" placeholder="Cari…"><span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-400">search</span></div>
      <div id="profil-topbar"></div>`;
    aside.nextElementSibling.prepend(bar);
    tombolMenu = buatTombolMenu();
    bar.querySelector('#slot-menu').appendChild(tombolMenu);
    pasangProfil(bar.querySelector('#profil-topbar'));
    pasangPencarian(bar.querySelector('#cari-global'));
  } else if (opsi.profilSlot) {
    pasangProfil(document.querySelector(opsi.profilSlot), { tampilNama: true });
  }
  if (opsi.cariSlot) pasangPencarian(document.querySelector(opsi.cariSlot));
  isiPencarianDariUrl_();
  if (tombolMenu) tombolMenu.addEventListener('click', () => bukaSidebar(true));
  if (opsi.topbar === false && !document.getElementById('btn-menu')) { /* halaman punya tombolnya sendiri */ }
}

// Menu profil: foto/inisial + panah; isi: nama, ubah kata sandi, keluar
function pasangProfil(el, opsi) {
  if (!el) return;
  opsi = opsi || {};
  const p = Sesi.profil() || {};
  el.innerHTML = `
    <div class="relative">
      <button type="button" id="btn-profil" class="flex items-center gap-2 rounded-full ${opsi.tampilNama ? 'pl-1 pr-3 bg-white shadow-sm' : 'pl-1 pr-2 hover:bg-light-surface'} py-1 transition" aria-label="Menu profil">
        <span class="w-9 h-9 rounded-full bg-gradient-to-br from-[#6d5efc] to-[#22c7e8] text-white font-semibold text-sm flex items-center justify-center">${esc(inisial(p.nama || 'A'))}</span>
        ${opsi.tampilNama ? `<span class="text-sm text-slate-500 hidden sm:inline">Hello, <b class="text-slate-800">${esc((p.nama || 'Admin').split(' ')[0])}</b></span>` : ''}
        <span class="material-symbols-outlined text-[18px] text-slate-400">expand_more</span>
      </button>
      <div id="menu-profil" class="hidden absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50">
        <div class="px-4 py-3 border-b border-slate-100">
          <p class="text-sm font-semibold text-slate-800">${esc(p.nama || 'Admin')}</p>
          <p class="text-xs text-slate-400">${esc(profil.role === 'guru' ? 'Guru / Wali Kelas' : 'Administrator')}</p>
        </div>
        <button type="button" id="aksi-sandi" class="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">key</span>Ubah Kata Sandi</button>
        <button type="button" id="aksi-keluar" class="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">logout</span>Keluar</button>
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

// ---- Pencarian global: siswa & guru (nama, NIS, ID login) -----------------
let _cacheCari = null, _waktuCari = 0;
async function ambilDataCari_() {
  if (_cacheCari && Date.now() - _waktuCari < 60000) return _cacheCari;
  const [siswa, guru] = await Promise.all([api('siswa.list', {}), api('guru.list', {})]);
  const hasil = [];
  if (siswa.success) siswa.data.forEach(x => hasil.push({
    tipe: 'Siswa', nama: x.nama, kode: String(x.nis), sub: 'NIS ' + x.nis + ' · ' + (x.kelas || '-'),
    href: './siswa.html?cari=' + encodeURIComponent(x.nis)
  }));
  if (guru.success) guru.data.forEach(x => hasil.push({
    tipe: 'Guru', nama: x.nama, kode: String(x.username), sub: 'ID ' + x.username + ' · ' + (x.kelas ? 'Kelas ' + x.kelas : '-'),
    href: './guru.html?cari=' + encodeURIComponent(x.username)
  }));
  _cacheCari = hasil; _waktuCari = Date.now();
  return hasil;
}

function pasangPencarian(input) {
  if (!input || input.dataset.pencarian === '1') return;
  input.dataset.pencarian = '1';
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('placeholder', 'Cari siswa, guru, NIS…');
  const pembungkus = input.parentElement;
  pembungkus.classList.add('relative');
  const kotak = document.createElement('div');
  kotak.className = 'hidden absolute left-0 right-0 top-full mt-2 bg-white rounded-xl shadow-2xl border border-slate-100 overflow-hidden z-[60] max-h-80 overflow-y-auto';
  pembungkus.appendChild(kotak);

  let daftar = [], timer = null;
  const tutup = () => kotak.classList.add('hidden');
  const tampilkan = () => kotak.classList.remove('hidden');

  function render(q) {
    const kata = q.trim().toLowerCase();
    if (!kata) { tutup(); return; }
    daftar = _cacheCari
      ? _cacheCari.filter(x => x.nama.toLowerCase().includes(kata) || x.kode.toLowerCase().includes(kata) || x.sub.toLowerCase().includes(kata)).slice(0, 8)
      : [];
    kotak.innerHTML = daftar.map(x => `
      <a href="${x.href}" class="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
        <span class="w-9 h-9 rounded-full bg-gradient-to-br from-[#6d5efc] to-[#22c7e8] text-white text-xs font-semibold flex items-center justify-center shrink-0">${esc(inisial(x.nama))}</span>
        <span class="min-w-0 flex-1">
          <span class="block text-sm font-medium text-slate-800 truncate">${esc(x.nama)}</span>
          <span class="block text-xs text-slate-400 truncate">${esc(x.sub)}</span>
        </span>
        <span class="text-[11px] px-2 py-0.5 rounded-full ${x.tipe === 'Siswa' ? 'bg-sky-50 text-sky-700' : 'bg-violet-50 text-violet-700'}">${x.tipe}</span>
      </a>`).join('') || '<p class="px-4 py-4 text-sm text-slate-400">Tidak ada yang cocok.</p>';
    tampilkan();
  }

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value;
    if (!q.trim()) { tutup(); return; }
    timer = setTimeout(async () => { await ambilDataCari_(); render(input.value); }, 180);
  });
  input.addEventListener('focus', () => { if (input.value.trim()) { ambilDataCari_().then(() => render(input.value)); } });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      ambilDataCari_().then(() => {
        const x = _cacheCari.find(y => y.kode.toLowerCase() === q.toLowerCase()) ||
                  _cacheCari.find(y => y.nama.toLowerCase().includes(q.toLowerCase()) || y.kode.toLowerCase().includes(q.toLowerCase()));
        if (x) location.href = x.href;
        else render(q);
      });
    }
    if (e.key === 'Escape') { tutup(); input.blur(); }
  });
  input.addEventListener('blur', () => setTimeout(tutup, 180));
  document.addEventListener('click', (e) => { if (!pembungkus.contains(e.target)) tutup(); });
}

// Halaman daftar membaca ?cari=... agar hasil pencarian langsung terisi
function isiPencarianDariUrl_() {
  const cari = new URLSearchParams(location.search).get('cari');
  const kolom = document.getElementById('cari');
  if (cari && kolom) kolom.value = cari;
}
