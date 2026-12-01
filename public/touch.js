// --- DOKUNMATİK KONTROLLER (yalnızca dokunmatik cihazlarda aktif) ---
(function initTouchControls() {
  if (!IS_TOUCH) return;
  document.body.classList.add('touch');

  // Klavye olaylarını taklit ederek mevcut tuş mantığını (ceza, zıplama, güçler...) aynen kullanırız
  const down = {};
  const setKey = (code, on) => {
    if (!!down[code] === on) return;
    down[code] = on;
    window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true }));
  };

  // Sanal joystick
  const zone = document.getElementById('joy-zone'), knob = document.getElementById('joy-knob');
  const R = 52;
  let joyId = null;
  const joyMove = (e) => {
    const rc = zone.getBoundingClientRect();
    let dx = e.clientX - (rc.left + rc.width / 2), dy = e.clientY - (rc.top + rc.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = dx / len * R; dy = dy / len * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const t = 0.3;
    setKey('KeyD', dx / R > t); setKey('KeyA', dx / R < -t);
    setKey('KeyS', dy / R > t); setKey('KeyW', dy / R < -t);
  };
  const joyEnd = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null; knob.style.transform = '';
    ['KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach(k => setKey(k, false));
  };
  zone.addEventListener('pointerdown', (e) => { joyId = e.pointerId; zone.setPointerCapture(e.pointerId); joyMove(e); e.preventDefault(); });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
  zone.addEventListener('pointerup', joyEnd);
  zone.addEventListener('pointercancel', joyEnd);

  // Aksiyon düğmeleri: data-key = klavye karşılığı
  document.querySelectorAll('#touch-btns [data-key]').forEach(btn => {
    const code = btn.dataset.key;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); setKey(code, true); });
    const up = () => setKey(code, false);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  });

  // 1. şahıs modunda ekranı sürükleyerek bakma
  const cv = renderer.domElement;
  let lookId = null, lx = 0, ly = 0;
  cv.addEventListener('touchstart', (e) => {
    if (lookId !== null) return;
    const t = e.changedTouches[0]; lookId = t.identifier; lx = t.clientX; ly = t.clientY;
  }, { passive: true });
  cv.addEventListener('touchmove', (e) => {
    if (!isFirstPerson || myState.ufo || myState.car) return;
    for (const t of e.changedTouches) {
      if (t.identifier !== lookId) continue;
      fpsYaw -= (t.clientX - lx) * 0.006;
      fpsPitch = Math.max(-0.55, Math.min(0.55, fpsPitch - (t.clientY - ly) * 0.005));
      myState.rotY = fpsYaw;
      lx = t.clientX; ly = t.clientY;
    }
  }, { passive: true });
  const lookEnd = (e) => { for (const t of e.changedTouches) if (t.identifier === lookId) lookId = null; };
  cv.addEventListener('touchend', lookEnd, { passive: true });
  cv.addEventListener('touchcancel', lookEnd, { passive: true });
})();
