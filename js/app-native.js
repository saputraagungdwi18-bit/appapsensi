/**
 * js/app-native.js — membuat aplikasi terasa seperti aplikasi native:
 * tanpa zoom (cubit, double-tap, Ctrl+scroll, Ctrl+/-) dan tanpa menu konteks
 * yang mengganggu. Input tetap bisa diketik dan disalin.
 */
(function () {
  const aktif = { passive: false };
  document.addEventListener('gesturestart', e => e.preventDefault(), aktif);
  document.addEventListener('gesturechange', e => e.preventDefault(), aktif);
  document.addEventListener('gestureend', e => e.preventDefault(), aktif);

  // Cubit dua jari
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, aktif);

  // Ketuk dua kali untuk zoom
  let akhirSentuh = 0;
  document.addEventListener('touchend', e => {
    const kini = Date.now();
    if (kini - akhirSentuh <= 300) e.preventDefault();
    akhirSentuh = kini;
  }, aktif);

  // Desktop: Ctrl + scroll dan Ctrl/Cmd + (+ - 0)
  document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, aktif);
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].indexOf(e.key) > -1) e.preventDefault();
  });
  document.addEventListener('contextmenu', e => {
    if (!e.target.closest('input, textarea')) e.preventDefault();
  });

  // Tarik ke bawah dari posisi paling atas = segarkan halaman (seperti aplikasi native)
  const gaya = document.createElement('style');
  gaya.textContent = '@keyframes putar { to { transform: rotate(360deg); } }';
  document.head.appendChild(gaya);
  const indikator = document.createElement('div');
  indikator.id = 'tarik-segarkan';
  indikator.style.cssText = 'position:fixed;left:50%;top:0;z-index:200;width:42px;height:42px;border-radius:9999px;background:#fff;box-shadow:0 8px 24px rgba(15,23,42,.18);display:flex;align-items:center;justify-content:center;transform:translate(-50%,-60px);transition:transform .15s;pointer-events:none';
  indikator.innerHTML = '<span class="material-symbols-outlined" style="font-size:22px;color:#4F46E5">refresh</span>';
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(indikator));

  let mulaiY = null, jarak = 0, sedangTarik = false;
  const adaLayarMelayang = () => !!document.querySelector('.fixed.inset-0:not(.hidden)');
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || adaLayarMelayang()) { mulaiY = null; return; }
    const atas = (document.scrollingElement || document.documentElement).scrollTop <= 0;
    mulaiY = atas ? e.touches[0].clientY : null;
    jarak = 0; sedangTarik = false;
  }, aktif);
  document.addEventListener('touchmove', (e) => {
    if (mulaiY === null) return;
    jarak = e.touches[0].clientY - mulaiY;
    if (jarak <= 0) { indikator.style.transform = 'translate(-50%,-60px)'; return; }
    sedangTarik = true;
    const tarik = Math.min(jarak * 0.5, 90);
    indikator.style.transform = 'translate(-50%,' + (tarik - 40) + 'px)';
    if (e.cancelable) e.preventDefault();
  }, aktif);
  document.addEventListener('touchend', () => {
    if (sedangTarik && jarak * 0.5 >= 70) {
      indikator.querySelector('span').style.animation = 'putar .8s linear infinite';
      setTimeout(() => location.reload(), 350);
    } else {
      indikator.style.transform = 'translate(-50%,-60px)';
    }
    mulaiY = null; jarak = 0; sedangTarik = false;
  });
})();
