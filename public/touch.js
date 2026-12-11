// --- SÜPER OYUNCU DOSTU DOKUNMATİK KONTROLLER (Yüzer Joystick + Araç Pedalları + Akıcı Bakış) ---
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

  // --- AKILLI YÜZER JOYSTICK (Sol alt alanda parmağın değdiği yerde açılır) ---
  const pad = document.getElementById('joy-pad');
  const zone = document.getElementById('joy-zone');
  const knob = document.getElementById('joy-knob');
  const DEAD = 0.13;
  let joyId = null, joyActive = false, autoSprint = false, lastPeekSent = 0;
  let originX = 0, originY = 0, joyRadius = 46;

  const peekPenaltyIfNeeded = () => {
    if (gameState === 'hiding' && myState.role === 'seeker') {
      const now = performance.now();
      if (now - lastPeekSent > 1000 && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'peek_penalty' }));
        lastPeekSent = now;
      }
    }
  };

  const resetJoystick = () => {
    joyId = null; joyActive = false; autoSprint = false;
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
    const len = Math.hypot(dx, dy);
    if (len > joyRadius) { dx = dx / len * joyRadius; dy = dy / len * joyRadius; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;

    let nx = dx / joyRadius, ny = dy / joyRadius;
    const mag = Math.hypot(nx, ny);
    if (mag < DEAD) { nx = 0; ny = 0; }
    else { const k = (mag - DEAD) / (1 - DEAD) / mag; nx *= k; ny *= k; }
    touchAxis.x = nx; touchAxis.y = ny;

    const wantSprint = !myState.crouched && !myState.car && (autoSprint ? mag > 0.72 : mag > 0.82);
    autoSprint = wantSprint;
    setKey('ShiftLeft', wantSprint);
    const showSprint = wantSprint && !isExhausted && stamina > 0;
    zone.classList.toggle('sprinting', showSprint);
    if (pad) pad.classList.toggle('is-sprinting', showSprint);

    const active = (nx !== 0 || ny !== 0);
    if (active && !joyActive) peekPenaltyIfNeeded();
    joyActive = active;
  };

  const targetZone = pad || zone;
  targetZone.addEventListener('pointerdown', (e) => {
    if (joyId !== null) return;
    e.preventDefault();
    joyId = e.pointerId;
    targetZone.setPointerCapture?.(e.pointerId);

    const zRect = zone.getBoundingClientRect();
    const halfW = zRect.width / 2 || 59;
    const halfH = zRect.height / 2 || 59;
    joyRadius = Math.max(36, halfW - 12);

    if (pad) {
      const pRect = pad.getBoundingClientRect();
      const cx = Math.max(halfW + 6, Math.min(pRect.width - halfW - 6, e.clientX - pRect.left));
      const cy = Math.max(halfH + 6, Math.min(pRect.height - halfH - 6, e.clientY - pRect.top));
      zone.style.left = (cx - halfW) + 'px';
      zone.style.top = (cy - halfH) + 'px';
      zone.style.bottom = 'auto';
      originX = pRect.left + cx;
      originY = pRect.top + cy;
    } else {
      originX = zRect.left + halfW;
      originY = zRect.top + halfH;
    }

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

  // --- AKSİYON DÜĞMELERİ (Zıpla, Eğil, At, Pusu, Bin/İn, Seç) ---
  document.querySelectorAll('#touch-btns [data-key]').forEach(btn => {
    const code = btn.dataset.key;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      btn.classList.add('pressed');
      haptic(10);
      setKey(code, true);
    });
    const up = (e) => {
      e.stopPropagation();
      btn.classList.remove('pressed');
      setKey(code, false);
    };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  });

  // --- ARAÇ GAZ & FREN/GERİ PEDALLARI ---
  document.querySelectorAll('#touch-btns [data-car]').forEach(btn => {
    const kind = btn.dataset.car;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      btn.classList.add('pressed');
      haptic(8);
      window.touchCar[kind] = true;
    });
    const up = (e) => {
      e.stopPropagation();
      btn.classList.remove('pressed');
      window.touchCar[kind] = false;
    };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resetJoystick();
      window.touchCar.gas = false;
      window.touchCar.brake = false;
    }
  });

  // --- EKRAN SÜRÜKLEME: 1. Şahıs Bakış + Ebe Görüş Konisi (4px dokunuş toleransı) ---
  const YAW_SENS = 0.0046, PITCH_SENS = 0.0034, MAX_STEP = 0.55;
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
        if (Math.hypot(t.clientX - startX, t.clientY - startY) < 4) return;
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
