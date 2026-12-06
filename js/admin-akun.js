/**
 * js/admin-akun.js — komponen bersama halaman kelola akun admin
 * (konfirmasi hapus, akun baru + kata sandi sementara, ganti kata sandi, CSV).
 */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function inisial(nama) {
  return String(nama || '').split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
}
// Periode akademik otomatis: Juli–Desember = Ganjil, Januari–Juni = Genap
function periodeSaatIni() {
  const now = new Date();
  const bln = Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Asia/Jakarta' }).format(now));
  const thn = Number(new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'Asia/Jakarta' }).format(now));
  return bln >= 7 ? 'Ganjil ' + thn + '/' + (thn + 1) : 'Genap ' + (thn - 1) + '/' + thn;
}

// ---- Kotak dialog umum (satu overlay untuk semua dialog akun) -------------
function pastikanOverlay_() {
  if (document.getElementById('akun-overlay')) return;
  const div = document.createElement('div');
  div.id = 'akun-overlay';
  div.className = 'hidden fixed inset-0 bg-black/40 z-50 items-center justify-center p-gutter-md';
  div.innerHTML = '<div id="akun-box" class="bg-light-background rounded-lg w-full max-w-md card-shadow p-gutter-lg max-h-[90vh] overflow-y-auto"></div>';
  document.body.appendChild(div);
}
function bukaBox_(html) {
  pastikanOverlay_();
  const o = document.getElementById('akun-overlay');
  const box = document.getElementById('akun-box');
  box.innerHTML = html;
  o.classList.remove('hidden'); o.classList.add('flex');
  return box;
}
function tutupBox_() {
  const o = document.getElementById('akun-overlay');
  if (o) { o.classList.add('hidden'); o.classList.remove('flex'); }
}
function tutupOnKlik_(box, resolve, nilai) {
  box.querySelectorAll('[data-tutup]').forEach(b => b.addEventListener('click', () => { tutupBox_(); resolve(nilai); }));
}

// Konfirmasi hapus (gaya gambar 3). Mengembalikan Promise<boolean>.
function konfirmasiHapus(judul, pesan, labelOk) {
  return new Promise(resolve => {
    const box = bukaBox_(`
      <div class="flex items-center justify-between mb-gutter-md">
        <h2 class="font-headline text-headline-sm">${judul}</h2>
        <button type="button" data-tutup class="text-light-on-surface-muted text-[20px]">✕</button>
      </div>
      <div class="font-body text-body-md flex flex-col gap-2">${pesan}</div>
      <div class="flex justify-end gap-gutter-sm mt-gutter-lg">
        <button type="button" data-tutup class="h-10 px-gutter-md rounded-md border border-light-border font-label text-label-lg">Batal</button>
        <button type="button" data-ok class="h-10 px-gutter-md rounded-md bg-danger text-on-danger font-label text-label-lg">${esc(labelOk || 'Hapus Permanen')}</button>
      </div>`);
    tutupOnKlik_(box, resolve, false);
    box.querySelector('[data-ok]').addEventListener('click', () => { tutupBox_(); resolve(true); });
  });
}

// Akun baru dibuat (gaya gambar 4): nama, ID login, sandi sementara. Bisa diunduh CSV.
function tampilkanAkunBaru(judul, daftar, catatan) {
  const baris = daftar.map((d, i) => `
    <tr class="border-t border-light-border">
      <td class="px-2 py-2 font-label text-label-lg">${esc(d.nama)}</td>
      <td class="px-2 py-2 tabular-nums">${esc(d.idLogin)}</td>
      <td class="px-2 py-2">
        <div class="flex items-center gap-2">
          <span class="select-all font-mono font-medium text-[15px]">${esc(d.sandi)}</span>
          <button type="button" data-salin="${i}" class="h-7 px-2 rounded-md border border-light-border text-xs font-medium text-primary hover:bg-light-surface">Salin</button>
        </div>
      </td>
    </tr>`).join('');
  const box = bukaBox_(`
    <div class="flex items-center justify-between mb-gutter-md">
      <h2 class="font-headline text-headline-sm">${esc(judul)}</h2>
      <button type="button" data-tutup class="text-light-on-surface-muted text-[20px]">✕</button>
    </div>
    <div class="bg-izin-bg text-izin-text rounded-md p-gutter-md text-label-md font-label">
      ⚠ Catat atau unduh sekarang — kata sandi ini <b>tidak akan ditampilkan lagi</b>. Pengguna dapat menggantinya setelah masuk.
    </div>
    ${catatan ? `<p class="font-label text-label-md text-light-on-surface-muted mt-2">${esc(catatan)}</p>` : ''}
    <div class="overflow-x-auto mt-gutter-md">
      <table class="w-full text-left">
        <thead class="bg-light-surface"><tr class="font-label text-label-sm uppercase text-light-on-surface-muted">
          <th class="px-2 py-2">Nama</th><th class="px-2 py-2">ID Login</th><th class="px-2 py-2">Sandi Sementara</th>
        </tr></thead>
        <tbody>${baris}</tbody>
      </table>
    </div>
    <div class="flex justify-end gap-gutter-sm mt-gutter-lg">
      <button type="button" data-csv class="h-10 px-gutter-md rounded-md border border-light-border font-label text-label-lg">Unduh CSV</button>
      <button type="button" data-tutup class="h-10 px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg">Selesai</button>
    </div>`);
  box.classList.add('select-text');
  box.querySelectorAll('[data-salin]').forEach(b => b.addEventListener('click', async () => {
    const teks = daftar[Number(b.dataset.salin)].sandi;
    let ok = false;
    try { await navigator.clipboard.writeText(teks); ok = true; } catch (e) {
      const area = document.createElement('textarea');
      area.value = teks; area.style.position = 'fixed'; area.style.opacity = '0';
      document.body.appendChild(area); area.select();
      ok = document.execCommand('copy'); area.remove();
    }
    b.textContent = ok ? 'Tersalin' : 'Gagal';
    setTimeout(() => { b.textContent = 'Salin'; }, 1500);
  }));
  box.querySelector('[data-csv]').addEventListener('click', () => {
    unduhCSV('akun-baru.csv', [['Nama', 'ID Login', 'Sandi Sementara']].concat(daftar.map(d => [d.nama, d.idLogin, d.sandi])));
  });
  tutupOnKlik_(box, () => {}, null);
}

// Ganti kata sandi (gaya gambar 2). onSimpan(sandiBaru) -> Promise<response>
function formGantiSandi(idLogin, nama, onSimpan) {
  const box = bukaBox_(`
    <div class="flex items-center justify-between mb-gutter-md">
      <h2 class="font-headline text-headline-sm">Ganti Kata Sandi</h2>
      <button type="button" data-tutup class="text-light-on-surface-muted text-[20px]">✕</button>
    </div>
    <p class="font-label text-label-md text-light-on-surface-muted mb-gutter-md">${esc(nama)} · ID ${esc(idLogin)}</p>
    <label class="flex flex-col gap-1">
      <span class="flex justify-between font-label text-label-lg">Kata sandi baru * <span class="text-label-md text-light-on-surface-muted font-normal">min. 8 karakter, huruf + angka</span></span>
      <div class="relative"><input id="gs-baru" type="password" class="w-full h-10 pl-3 pr-10 rounded border border-light-border"><button type="button" data-mata="gs-baru" class="absolute right-2 top-2 text-light-on-surface-muted"><span class="material-symbols-outlined text-[20px]">visibility</span></button></div>
    </label>
    <label class="flex flex-col gap-1 mt-gutter-md">
      <span class="font-label text-label-lg">Ulangi kata sandi baru *</span>
      <div class="relative"><input id="gs-ulang" type="password" class="w-full h-10 pl-3 pr-10 rounded border border-light-border"><button type="button" data-mata="gs-ulang" class="absolute right-2 top-2 text-light-on-surface-muted"><span class="material-symbols-outlined text-[20px]">visibility</span></button></div>
    </label>
    <p id="gs-err" class="hidden mt-2 font-label text-label-md text-on-danger-soft bg-danger-soft rounded px-3 py-2"></p>
    <button type="button" id="gs-simpan" class="w-full h-11 rounded-md bg-primary text-on-primary font-label text-label-lg mt-gutter-md">Simpan Kata Sandi</button>
    <p class="font-label text-label-md text-light-on-surface-muted mt-gutter-md">ⓘ Setelah diganti, perangkat lain yang sedang masuk akan keluar otomatis.</p>`);
  box.querySelectorAll('[data-mata]').forEach(b => b.addEventListener('click', () => {
    const inp = box.querySelector('#' + b.dataset.mata);
    inp.type = inp.type === 'password' ? 'text' : 'password';
    b.querySelector('span').textContent = inp.type === 'password' ? 'visibility' : 'visibility_off';
  }));
  const err = box.querySelector('#gs-err');
  const tampilErr = m => { err.textContent = m; err.classList.remove('hidden'); };
  box.querySelector('#gs-simpan').addEventListener('click', async () => {
    const baru = box.querySelector('#gs-baru').value;
    const ulang = box.querySelector('#gs-ulang').value;
    err.classList.add('hidden');
    if (baru.length < 8 || !/[A-Za-z]/.test(baru) || !/[0-9]/.test(baru)) return tampilErr('Kata sandi minimal 8 karakter dan harus memuat huruf dan angka.');
    if (baru !== ulang) return tampilErr('Ulangi kata sandi tidak sama.');
    const res = await onSimpan(baru);
    if (!res.success) return tampilErr(res.message);
    tutupBox_();
    document.dispatchEvent(new Event('akun-berubah'));
    tampilkanAkunBaru('Kata sandi diganti', [{ nama: nama, idLogin: idLogin, sandi: baru }], 'Berikan kata sandi baru kepada pengguna dengan aman.');
  });
  tutupOnKlik_(box, () => {}, null);
}

// ---- CSV ---------------------------------------------------------------
function unduhCSV(namaFile, baris) {
  const isi = baris.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + isi], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = namaFile; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Parser CSV (mendukung tanda kutip, pemisah koma/titik koma).
// Header dikenali dari kata kunci, jadi "USERNAME ATAU NIS", "NAMA LENGKAP", dst. tetap terbaca.
function kunciKolom(h) {
  const l = String(h).toLowerCase().replace(/\s+/g, '');
  if (l.indexOf('user') > -1 || l.indexOf('nis') > -1 || l.indexOf('nip') > -1) return 'username';
  if (l.indexOf('nama') > -1) return 'nama';
  if (l.indexOf('kelas') > -1) return 'kelas';
  if (l.indexOf('email') > -1) return 'email';
  if (l.indexOf('pass') > -1 || l.indexOf('sandi') > -1) return 'password';
  return l;
}
function parseCSV(teks) {
  const baris = teks.replace(/\r/g, '').split('\n').filter(l => l.trim() !== '');
  const pecah = l => {
    const out = []; let cur = '', q = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (q) {
        if (c === '"' && l[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') q = false;
        else cur += c;
      } else {
        if (c === '"') q = true;
        else if (c === ',' || c === ';') { out.push(cur.trim()); cur = ''; }
        else cur += c;
      }
    }
    out.push(cur.trim());
    return out;
  };
  const rows = baris.map(pecah);
  if (rows.length < 2) return [];
  const kunci = rows[0].map(kunciKolom);
  return rows.slice(1).map(r => {
    const o = {};
    kunci.forEach((k, i) => o[k] = r[i] || '');
    return o;
  });
}
