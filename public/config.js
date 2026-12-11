// --- GENEL AYARLAR (diğer dosyalardan önce yüklenir) ---
const ASSET_BASE = window.ASSET_BASE || '';
const IS_TOUCH = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
const DEV_MODE = new URLSearchParams(location.search).get('dev') === '1';
const FONT_STACK = "'Segoe UI', system-ui, -apple-system, Roboto, Arial, sans-serif";

// Eski tarayıcılar için canvas roundRect yedeği
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.max(0, Math.min(typeof r === 'number' ? r : 0, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
  };
}

// Dokunmatik joystick ekseni (x: sağ +, y: aşağı +). main.js hareket kodu bunu klavyeyle birlikte okur; dokunmatik olmayan cihazda hep 0.
const touchAxis = { x: 0, y: 0 };

// Açıyı en kısa yoldan hedefe doğru, en fazla maxStep radyan döndürür (ani dönüşleri yumuşatır; sarma hatası yok).
function turnToward(cur, target, maxStep) {
  let diff = target - cur;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= maxStep) return cur + diff;
  return cur + Math.sign(diff) * maxStep;
}
