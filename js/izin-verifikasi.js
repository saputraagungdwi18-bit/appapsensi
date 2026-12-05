/**
 * js/izin-verifikasi.js — daftar + detail verifikasi izin (dipakai guru & admin).
 * cfg: { daftarEl, detailEl, tabEl, statusAwal }
 */
function initVerifikasiIzin(cfg) {
  let semua = [], status = cfg.statusAwal || 'Menunggu', terpilih = null;
  const WARNA = { Menunggu: 'bg-pending-bg text-pending-text', Disetujui: 'bg-hadir-bg text-hadir-text', Ditolak: 'bg-danger-soft text-on-danger-soft' };

  function renderDaftar() {
    if (!semua.length) {
      cfg.daftarEl.innerHTML = '<p class="font-label text-label-md text-light-on-surface-muted">Tidak ada pengajuan dengan status ini.</p>';
      return;
    }
    cfg.daftarEl.innerHTML = semua.map(r => `
      <article data-id="${esc(r.id)}" class="cursor-pointer bg-light-background border ${terpilih === r.id ? 'border-primary' : 'border-light-border'} hover:border-primary rounded-lg p-gutter-md card-shadow flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="font-label text-label-lg truncate">${esc(r.nama)}</p>
          <p class="font-label text-label-md text-light-on-surface-muted">${esc(r.kelas || '')} • ${esc(r.tanggal)} • ${esc(r.jenis)}${r.lampiranId ? ' • <span class="material-symbols-outlined text-[14px] align-middle">attach_file</span>' : ''}</p>
        </div>
        <span class="px-2 py-0.5 rounded-full font-label text-label-md ${WARNA[r.status] || ''}">${esc(r.status)}</span>
      </article>`).join('');
  }

  function kosongDetail() {
    cfg.detailEl.innerHTML = '<p class="font-label text-label-md text-light-on-surface-muted">Pilih pengajuan di sebelah kiri untuk melihat detail.</p>';
  }

  function tampilDetail(r) {
    cfg.detailEl.innerHTML = `
      <div class="flex flex-col gap-gutter-md">
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-full bg-primary-soft text-primary font-headline flex items-center justify-center">${esc(inisial(r.nama))}</div>
          <div class="min-w-0">
            <p class="font-headline text-headline-sm">${esc(r.nama)}</p>
            <p class="font-label text-label-md text-light-on-surface-muted">NIS ${esc(r.nis)} • ${esc(r.kelas || '-')} • ${esc(r.tanggal)} • ${esc(r.jenis)}</p>
          </div>
        </div>
        <div class="bg-light-surface rounded-lg p-gutter-md font-body text-body-md whitespace-pre-line">${esc(r.keterangan || '-')}</div>
        <div id="lampiran-box">
          ${r.lampiranId
            ? '<button type="button" id="btn-lampiran" class="h-10 px-gutter-md rounded-md border border-light-border font-label text-label-lg flex items-center gap-2 w-fit"><span class="material-symbols-outlined text-[18px]">attach_file</span>Lihat lampiran</button>'
            : '<p class="font-label text-label-md text-light-on-surface-muted">Tidak ada lampiran.</p>'}
        </div>
        <div class="pt-gutter-sm border-t border-light-border">
          <button id="btn-hapus" type="button" class="h-10 px-gutter-md rounded-md border border-danger text-danger font-label text-label-lg flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">delete</span>Hapus pengajuan</button>
        </div>
        ${r.status === 'Menunggu' ? `
          <label class="flex flex-col gap-1">
            <span class="font-label text-label-lg">Catatan (opsional)</span>
            <input id="catatan" class="h-10 px-3 rounded-md border border-light-border bg-light-surface">
          </label>
          <div class="flex gap-gutter-md">
            <button id="btn-setujui" type="button" class="flex-1 h-11 rounded-md bg-accent text-on-accent font-label text-label-lg">Setujui</button>
            <button id="btn-tolak" type="button" class="flex-1 h-11 rounded-md border border-danger text-danger font-label text-label-lg">Tolak</button>
          </div>` : `
          <div class="flex flex-col gap-1">
            <span class="px-2.5 py-0.5 rounded-full w-fit font-label text-label-md ${WARNA[r.status] || ''}">${esc(r.status)}</span>
            ${r.catatan ? '<p class="font-body text-body-md text-light-on-surface-muted">Catatan: ' + esc(r.catatan) + '</p>' : ''}
          </div>`}
      </div>`;

    const btnLampiran = cfg.detailEl.querySelector('#btn-lampiran');
    if (btnLampiran) btnLampiran.addEventListener('click', () => muatLampiran(r));
    const setujui = cfg.detailEl.querySelector('#btn-setujui');
    if (setujui) setujui.addEventListener('click', () => verifikasi(r.id, 'Disetujui'));
    const tolak = cfg.detailEl.querySelector('#btn-tolak');
    if (tolak) tolak.addEventListener('click', () => verifikasi(r.id, 'Ditolak'));
    cfg.detailEl.querySelector('#btn-hapus').addEventListener('click', () => hapusIzin(r));
  }

  // Pratinjau lampiran: gambar langsung, PDF di bingkai, lainnya diunduh
  async function muatLampiran(r) {
    const box = cfg.detailEl.querySelector('#lampiran-box');
    box.innerHTML = '<div class="skeleton h-40"></div>';
    const res = await api('izin.lampiran', { id: r.id });
    if (!res.success) { box.innerHTML = '<p class="font-label text-label-md text-danger">' + esc(res.message) + '</p>'; return; }
    const { dataUrl, mime, nama } = res.data;
    let pratinjau;
    if (mime.indexOf('image/') === 0) pratinjau = '<img src="' + dataUrl + '" alt="Lampiran izin" class="w-full max-h-[420px] object-contain rounded-lg border border-light-border bg-light-surface">';
    else if (mime === 'application/pdf') pratinjau = '<iframe src="' + dataUrl + '" class="w-full h-[420px] rounded-lg border border-light-border"></iframe>';
    else pratinjau = '<p class="font-label text-label-md text-light-on-surface-muted">Pratinjau tidak tersedia untuk tipe file ini.</p>';
    box.innerHTML = pratinjau + '<a href="' + dataUrl + '" download="' + esc(nama) + '" class="inline-flex items-center gap-2 mt-3 font-label text-label-lg text-primary"><span class="material-symbols-outlined text-[18px]">download</span>Unduh ' + esc(nama) + '</a>';
  }

  async function hapusIzin(r) {
    const ya = await konfirmasiHapus(
      'Hapus pengajuan izin',
      '<p>Hapus pengajuan izin <b>' + esc(r.nama) + '</b> tanggal ' + esc(r.tanggal) + '?</p>' +
      '<p class="text-danger">Lampiran ikut dihapus dan pengajuan tidak bisa dikembalikan.</p>',
      'Hapus');
    if (!ya) return;
    const res = await api('izin.hapus', { id: r.id });
    tampilkanToast(res.message, res.success ? 'success' : 'error');
    if (res.success) { terpilih = null; kosongDetail(); muat(); }
  }

  async function verifikasi(id, statusBaru) {
    const catatan = (cfg.detailEl.querySelector('#catatan') || {}).value || '';
    const res = await api('izin.verify', { id, status: statusBaru, catatan });
    tampilkanToast(res.message, res.success ? 'success' : 'error');
    if (res.success) { terpilih = null; kosongDetail(); muat(); }
  }

  async function muat() {
    const res = await api('izin.list', { status });
    if (!res.success) { tampilkanToast(res.message, 'error'); return; }
    semua = res.data;
    renderDaftar();
    if (cfg.onMuat) cfg.onMuat(semua);
  }

  cfg.daftarEl.addEventListener('click', (e) => {
    const art = e.target.closest('[data-id]');
    if (!art) return;
    terpilih = art.dataset.id;
    const r = semua.find(x => x.id === terpilih);
    renderDaftar();
    if (r) tampilDetail(r);
  });

  cfg.tabEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-status]');
    if (!btn) return;
    status = btn.dataset.status;
    cfg.tabEl.querySelectorAll('[data-status]').forEach(b => {
      const aktif = b === btn;
      b.className = 'px-4 py-1.5 rounded-full font-label text-label-md ' + (aktif ? 'bg-primary text-on-primary' : 'text-light-on-surface-muted');
    });
    terpilih = null;
    kosongDetail();
    muat();
  });

  kosongDetail();
  muat();
  return { muat };
}
