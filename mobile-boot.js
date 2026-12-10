// --- MOBİL: renderer oluşmadan ÖNCE çalışır (config.js'den sonra, scene.js'den önce) ---
// Mobil GPU'lar MSAA'yı ucuza yapar, bu yüzden anti-aliasing yalnızca "Hızlı" kademede kapatılır
// (kademe değiştirince bu ayar için sayfayı yenilemek gerekir).
(function () {
  if (typeof IS_TOUCH === 'undefined' || !IS_TOUCH) return;
  let tier = 'balanced';
  try { tier = localStorage.getItem('saklambac_mtier') || 'balanced'; } catch (e) {}
  if (tier !== 'fast') return;
  try {
    const Orig = THREE.WebGLRenderer;
    THREE.WebGLRenderer = function (params) {
      return new Orig(Object.assign({}, params, { antialias: false }));
    };
    THREE.WebGLRenderer.prototype = Orig.prototype;
  } catch (e) {}
})();
