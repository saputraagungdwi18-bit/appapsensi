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
})();
