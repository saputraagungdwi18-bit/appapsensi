/**
 * js/app-native.js — terasa seperti aplikasi native.
 * - Zoom dicegah lewat CSS (touch-action) + Ctrl/Cmd di desktop.
 * - Listener sentuh dibuat pasif agar scroll tetap halus (tidak memblokir browser).
 * - Tarik ke bawah dari posisi paling atas = segarkan halaman.
 */
(function () {
  // Safari iOS: cegah gestur cubit lewat event khusus (hanya dipicu saat gestur)
  document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
  document.addEventListener('gesturechange', e => e.preventDefault(), { passive: false });
  document.addEventListener('gestureend', e => e.preventDefault(), { passive: false });

  // Desktop: Ctrl + scroll dan Ctrl/Cmd + (+ - 0)
  document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].indexOf(e.key) > -1) e.preventDefault();
  });
  document.addEventListener('contextmenu', e => {
    if (!e.target.closest('input, textarea, .select-text')) e.preventDefault();
  });

  // Tarik ke bawah untuk refresh (pasif: tidak mengganggu scroll)
  const gaya = document.createElement('style');
  gaya.textContent = '@keyframes putar { to { transform: rotate(360deg); } }';
  document.head.appendChild(gaya);
  const indikator = document.createElement('div');
  indikator.id = 'tarik-segarkan';
  indikator.style.cssText = 'position:fixed;left:50%;top:0;z-index:200;width:42px;height:42px;border-radius:9999px;background:#fff;box-shadow:0 8px 24px rgba(15,23,42,.18);display:flex;align-items:center;justify-content:center;transform:translate(-50%,-60px);transition:transform .15s;pointer-events:none;will-change:transform';
  indikator.innerHTML = '<span class="material-symbols-outlined" style="font-size:22px;color:#4F46E5">refresh</span>';
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(indikator));

  let mulaiY = null, jarak = 0, sedangTarik = false;
  const adaLayarMelayang = () => !!document.querySelector('.fixed.inset-0:not(.hidden):not(.pointer-events-none)');
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || adaLayarMelayang()) { mulaiY = null; return; }
    const atas = (document.scrollingElement || document.documentElement).scrollTop <= 0;
    mulaiY = atas ? e.touches[0].clientY : null;
    jarak = 0; sedangTarik = false;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (mulaiY === null) return;
    jarak = e.touches[0].clientY - mulaiY;
    if (jarak <= 0) { indikator.style.transform = 'translate(-50%,-60px)'; return; }
    sedangTarik = true;
    const tarik = Math.min(jarak * 0.5, 90);
    indikator.style.transform = 'translate(-50%,' + (tarik - 40) + 'px)';
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if (sedangTarik && jarak * 0.5 >= 70) {
      indikator.querySelector('span').style.animation = 'putar .8s linear infinite';
      setTimeout(() => location.reload(), 350);
    } else {
      indikator.style.transform = 'translate(-50%,-60px)';
    }
    mulaiY = null; jarak = 0; sedangTarik = false;
  }, { passive: true });
})();
