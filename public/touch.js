// --- SÜPER OYUNCU DOSTU DOKUNMATİK KONTROLLER v2 ---
// Yüzer joystick (parmak sınırı aşarsa joystick onu takip eder) + ANALOG hız (hafif itiş = yavaş yürüyüş,
// tam itiş = normal yürüyüş, kenara it = koşu) + histerezisli koşu + yapışkan düğmeler + akıcı bakış.
window.touchCar = { gas: false, brake: false };

(function initTouchControls() {
  if (!IS_TOUCH) return;
  document.body.classList.add('touch');

  const haptic = (ms = 10) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch {} };

  const down = {};
  const setKey = (code, on) => {
    if (!!down[code] === on) return;
    down[code] = on;
    window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true }));
  };

  // ---------------- YÜZER JOYSTICK ----------------
  const pad = document.getElementById('joy-pad');
  const zone = document.getElementById('joy-zone');
  const knob = document.getElementById('joy-knob');
  if (!zone || !knob) return;

  const DEAD = 0.10;          // ölü bölge (parmak titremesi hareket sayılmasın)
  const FULL = 0.90;          // bu orandan sonra tam yürüyüş hızı
  const MIN_OUT = 0.20;       // ölü bölgeyi geçince en az bu hız (takılma hissi olmasın)
  const CURVE = 1.25;         // ince kontrol eğrisi (düşük itişte daha hassas)
  const SPRINT_ON = 0.92, SPRINT_OFF = 0.78;   // koşu açma/kapama (histerezis: titreyince koşu yanıp sönmez)
  const LEASH = 1.30;         // parmak halkadan bu kadar uzaklaşırsa joystick parmağı takip eder
  const SMOOTH = 0.6;         // çıkış yumuşatma (1 = yumuşatma yok)

  let joyId = null, joyActive = false, sprinting = false, lastPeekSent = 0;
  let originX = 0, originY = 0, joyRadius = 46, halfW = 59, halfH = 59, padLeft = 0, padTop = 0;
  let outX = 0, outY = 0;

  const peekPenaltyIfNeeded = () => {
    if (gameState === 'hiding' && myState.role === 'seeker') {
      const now = performance.now();
      if (now - lastPeekSent > 1000 && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'peek_penalty' }));
        lastPeekSent = now;
      }
    }
  };

  const placeZone = () => {
    if (!pad) return;
    zone.style.left = (originX - padLeft - halfW) + 'px';
    zone.style.top = (originY - padTop - halfH) + 'px';
    zone.style.bottom = 'auto';
  };

  const resetJoystick = () => {
    joyId = null; joyActive = false; sprinting = false;
    outX = 0; outY = 0;
    knob.style.transform = '';
    zone.style.left = '';
    zone.style.top = '';
    zone.style.bottom = '';
    zone.classList.remove('active', 'sprinting');
    if (pad) pad.classList.remove('is-sprinting');
    touchAxis.x = 0; touchAxis.y = 0;
    setKey('ShiftLeft', false);
  };

  const updateJoyFromPoint = (clientX, clientY) => {
    let dx = clientX - originX, dy = clientY - originY;
    let len = Math.hypot(dx, dy);

    // Parmak çok uzaklaşırsa joystick'i parmağa doğru sürükle (başparmak asla "joystick dışına" düşmez)
    const leashLen = joyRadius * LEASH;
    if (len > leashLen) {
      const pull = len - leashLen, ux = dx / len, uy = dy / len;
      originX += ux * pull; originY += uy * pull;
      placeZone();
      dx = clientX - originX; dy = clientY - originY; len = Math.hypot(dx, dy);
    }

    const raw = len / joyRadius;                       // 0 .. LEASH
    const kLen = Math.min(len, joyRadius);
    const kx = len > 0 ? dx / len * kLen : 0, ky = len > 0 ? dy / len * kLen : 0;
    knob.style.transform = `translate(${kx}px, ${ky}px)`;

    // Analog çıkış: ölü bölge -> eğri -> [MIN_OUT .. 1]
    let tx = 0, ty = 0;
    if (raw > DEAD) {
      const k = Math.min(1, (raw - DEAD) / (FULL - DEAD));
      const mag = MIN_OUT + (1 - MIN_OUT) * Math.pow(k, CURVE);
      tx = dx / len * mag; ty = dy / len * mag;
    }
    outX += (tx - outX) * SMOOTH; outY += (ty - outY) * SMOOTH;
    if (tx === 0 && ty === 0) { outX = 0; outY = 0; }
    touchAxis.x = outX; touchAxis.y = outY;

    // Koşu: kenara itince açılır, belirgin şekilde gevşetince kapanır
    const canSprint = !myState.crouched && !myState.car;
    if (!canSprint) sprinting = false;
    else if (!sprinting && raw >= SPRINT_ON) sprinting = true;
    else if (sprinting && raw < SPRINT_OFF) sprinting = false;
    setKey('ShiftLeft', sprinting);
    const showSprint = sprinting && !isExhausted && stamina > 0;
    zone.classList.toggle('sprinting', showSprint);
    if (pad) pad.classList.toggle('is-sprinting', showSprint);

    const active = (tx !== 0 || ty !== 0);
    if (active && !joyActive) peekPenaltyIfNeeded();
    joyActive = active;
  };

  const targetZone = pad || zone;
  targetZone.addEventListener('pointerdown', (e) => {
    if (joyId !== null) return;
    e.preventDefault();
    joyId = e.pointerId;
    try { targetZone.setPointerCapture(e.pointerId); } catch {}

    const zRect = zone.getBoundingClientRect();
    halfW = zRect.width / 2 || 59;
    halfH = zRect.height / 2 || 59;
    joyRadius = Math.max(36, halfW - 12);

    if (pad) {
      const pRect = pad.getBoundingClientRect();
      padLeft = pRect.left; padTop = pRect.top;
      const cx = Math.max(halfW + 6, Math.min(pRect.width - halfW - 6, e.clientX - pRect.left));
      const cy = Math.max(halfH + 6, Math.min(pRect.height - halfH - 6, e.clientY - pRect.top));
      originX = pRect.left + cx;
      originY = pRect.top + cy;
      placeZone();
    } else {
      originX = zRect.left + halfW;
      originY = zRect.top + halfH;
    }

    outX = 0; outY = 0;
    zone.classList.add('active');
    updateJoyFromPoint(e.clientX, e.clientY);
  });

  targetZone.addEventListener('pointermove', (e) => {
    if (e.pointerId === joyId) updateJoyFromPoint(e.clientX, e.clientY);
  });
  const joyEnd = (e) => { if (e.pointerId === joyId) resetJoystick(); };
  targetZone.addEventListener('pointerup', joyEnd);
  targetZone.addEventListener('pointercancel', joyEnd);
  targetZone.addEventListener('lostpointercapture', joyEnd);

  // Araca binince / yere eğilince koşu hemen kesilsin (parmak kıpırdamasa bile)
  setInterval(() => {
    if (joyId === null || !sprinting) return;
    if (myState.crouched || myState.car) {
      sprinting = false; setKey('ShiftLeft', false);
      zone.classList.remove('sprinting'); if (pad) pad.classList.remove('is-sprinting');
    }
  }, 150);

  // ---------------- AKSİYON DÜĞMELERİ ----------------
  // Pointer capture: parmak düğmenin dışına kayınca düğme BIRAKILMAZ (gaz/zıpla/eğil takılmaz)
  const bindHold = (btn, onDown, onUp, hapticMs) => {
    let pid = null;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (pid !== null) return;
      pid = e.pointerId;
      try { btn.setPointerCapture(pid); } catch {}
      btn.classList.add('pressed');
      haptic(hapticMs);
      onDown();
    });
    const up = (e) => {
      if (e && e.pointerId !== undefined && e.pointerId !== pid) return;
      if (e) e.stopPropagation();
      if (pid === null) return;
      pid = null;
      btn.classList.remove('pressed');
      onUp();
    };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    return () => up(null);
  };

  const releasers = [];
  document.querySelectorAll('#touch-btns [data-key]').forEach(btn => {
    const code = btn.dataset.key;
    releasers.push(bindHold(btn, () => setKey(code, true), () => setKey(code, false), 10));
  });
  document.querySelectorAll('#touch-btns [data-car]').forEach(btn => {
    const kind = btn.dataset.car;
    releasers.push(bindHold(btn, () => { window.touchCar[kind] = true; }, () => { window.touchCar[kind] = false; }, 8));
  });

  const releaseAll = () => {
    resetJoystick();
    window.touchCar.gas = false; window.touchCar.brake = false;
    releasers.forEach(fn => fn());
    Object.keys(down).forEach(k => { if (down[k]) setKey(k, false); });
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  window.addEventListener('blur', releaseAll);
  window.addEventListener('pagehide', releaseAll);

  // ---------------- EKRAN SÜRÜKLEME: 1./3. Şahıs bakış + Ebe görüş konisi ----------------
  const YAW_SENS = 0.0046, PITCH_SENS = 0.0034, MAX_STEP = 0.55, TAP_SLOP = 6;
  const cv = renderer.domElement;
  let lookId = null, startX = 0, startY = 0, lx = 0, ly = 0, draggingLook = false;

  cv.addEventListener('touchstart', (e) => {
    if (lookId !== null) return;
    const t = e.changedTouches[0];
    lookId = t.identifier;
    startX = lx = t.clientX;
    startY = ly = t.clientY;
    draggingLook = false;
  }, { passive: true });

  cv.addEventListener('touchmove', (e) => {
    if (lookId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier !== lookId) continue;
      if (!draggingLook) {
        if (Math.hypot(t.clientX - startX, t.clientY - startY) < TAP_SLOP) return;
        draggingLook = true;
        lx = t.clientX; ly = t.clientY;
        return;
      }
      const dxp = t.clientX - lx, dyp = t.clientY - ly;
      lx = t.clientX; ly = t.clientY;
      if (myState.ufo || myState.car || nameGuessTargetId) continue;

      const dyaw = Math.max(-MAX_STEP, Math.min(MAX_STEP, dxp * YAW_SENS));
      if (isFirstPerson || isThirdPerson) {
        fpsYaw -= dyaw;
        fpsPitch = Math.max(-0.55, Math.min(0.55, fpsPitch - dyp * PITCH_SENS));
        myState.rotY = fpsYaw;
      } else if (gameState === 'seeking' && myState.role === 'seeker') {
        myState.rotY -= dyaw * 1.15;
        lastTopDownAimAt = performance.now();
      }
    }
  }, { passive: true });

  const lookEnd = (e) => {
    for (const t of e.changedTouches) if (t.identifier === lookId) { lookId = null; draggingLook = false; }
    if (e.touches.length === 0) { lookId = null; draggingLook = false; }
  };
  cv.addEventListener('touchend', lookEnd, { passive: true });
  cv.addEventListener('touchcancel', lookEnd, { passive: true });
})();
