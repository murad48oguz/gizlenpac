// --- GENEL AYARLAR (diğer dosyalardan önce yüklenir) ---
const ASSET_BASE = window.ASSET_BASE || '';
const IS_TOUCH = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
const DEV_MODE = new URLSearchParams(location.search).get('dev') === '1';
const FONT_STACK = "'Segoe UI', system-ui, -apple-system, Roboto, Arial, sans-serif";

// Eski tarayıcılar için canvas roundRect yedeği
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(typeof r === 'number' ? r : 0, w / 2, h / 2);
    this.beginPath();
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
