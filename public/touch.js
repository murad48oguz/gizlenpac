// --- SADELEŞTİRİLMİŞ DOKUNMATİK KONTROLLER (Otomatik Koşulu Analog Joystick + Akıcı Kamera) ---
(function initTouchControls() {
  if (!IS_TOUCH) return;
  document.body.classList.add('touch');

  const down = {};
  const setKey = (code, on) => {
    if (!!down[code] === on) return;
    down[code] = on;
    window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true }));
  };

  // --- ANALOG JOYSTICK + OTOMATİK KOŞMA (Kenara tam itince Shift otomatik açılır) ---
  const zone = document.getElementById('joy-zone'), knob = document.getElementById('joy-knob');
  const DEAD = 0.14;
  let joyId = null, joyActive = false, autoSprint = false, lastPeekSent = 0;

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
    zone.classList.remove('sprinting');
    touchAxis.x = 0; touchAxis.y = 0;
    setKey('ShiftLeft', false);
  };

  const joyMove = (e) => {
    const rc = zone.getBoundingClientRect();
    const R = rc.width / 2 - 12;
    let dx = e.clientX - (rc.left + rc.width / 2), dy = e.clientY - (rc.top + rc.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = dx / len * R; dy = dy / len * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;

    let nx = dx / R, ny = dy / R;
    const mag = Math.hypot(nx, ny);
    if (mag < DEAD) { nx = 0; ny = 0; }
    else { const k = (mag - DEAD) / (1 - DEAD) / mag; nx *= k; ny *= k; }
    touchAxis.x = nx; touchAxis.y = ny;

    // Kenara %84+ itince otomatik koş (%74 altına çekince yürümeye dön)
    const wantSprint = !myState.crouched && !myState.car && (autoSprint ? mag > 0.74 : mag > 0.84);
    autoSprint = wantSprint;
    setKey('ShiftLeft', wantSprint);
    zone.classList.toggle('sprinting', wantSprint && !isExhausted && stamina > 0);

    const active = (nx !== 0 || ny !== 0);
    if (active && !joyActive) peekPenaltyIfNeeded();
    joyActive = active;
  };

  const joyEnd = (e) => {
    if (e.pointerId !== joyId) return;
    resetJoystick();
  };

  zone.addEventListener('pointerdown', (e) => {
    if (joyId !== null) return;
    joyId = e.pointerId; zone.setPointerCapture(e.pointerId); joyMove(e); e.preventDefault();
  });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
  zone.addEventListener('pointerup', joyEnd);
  zone.addEventListener('pointercancel', joyEnd);
  zone.addEventListener('lostpointercapture', joyEnd);
  document.addEventListener('visibilitychange', () => { if (document.hidden) resetJoystick(); });

  // --- AKSİYON DÜĞMELERİ ---
  document.querySelectorAll('#touch-btns [data-key]').forEach(btn => {
    const code = btn.dataset.key;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); setKey(code, true); });
    const up = (e) => { e.stopPropagation(); setKey(code, false); };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  });

  // --- EKRAN SÜRÜKLEME: 1. Şahıs Bakış + Yukarıdan Ebe Görüş Konisi Çevirme ---
  const YAW_SENS = 0.0046, PITCH_SENS = 0.0034, MAX_STEP = 0.55;
  const cv = renderer.domElement;
  let lookId = null, lx = 0, ly = 0;

  cv.addEventListener('touchstart', (e) => {
    if (lookId !== null) return;
    const t = e.changedTouches[0]; lookId = t.identifier; lx = t.clientX; ly = t.clientY;
  }, { passive: true });

  cv.addEventListener('touchmove', (e) => {
    if (lookId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier !== lookId) continue;
      const dxp = t.clientX - lx, dyp = t.clientY - ly;
      lx = t.clientX; ly = t.clientY;
      if (myState.ufo || myState.car || nameGuessTargetId) continue;

      const dyaw = Math.max(-MAX_STEP, Math.min(MAX_STEP, dxp * YAW_SENS));
      if (isFirstPerson) {
        fpsYaw -= dyaw;
        fpsPitch = Math.max(-0.55, Math.min(0.55, fpsPitch - dyp * PITCH_SENS));
        myState.rotY = fpsYaw;
      } else if (gameState === 'seeking' && myState.role === 'seeker') {
        // Yukarıdan modda ebe görüş konisini parmakla çevirebilir
        myState.rotY -= dyaw * 1.15;
        lastTopDownAimAt = performance.now();
      }
    }
  }, { passive: true });

  const lookEnd = (e) => {
    for (const t of e.changedTouches) if (t.identifier === lookId) lookId = null;
    if (e.touches.length === 0) lookId = null;
  };
  cv.addEventListener('touchend', lookEnd, { passive: true });
  cv.addEventListener('touchcancel', lookEnd, { passive: true });
})();
