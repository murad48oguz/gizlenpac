// getDrivenCarMeta v6
let lastTime = performance.now(), lastNetSend = 0;
let anySpotted = false, localKnockBlend = 0;
let localMoveMag = 1;          // yerel oyuncunun analog hareket şiddeti (0..1) -> yürüyüş animasyon hızı
const _el = {};                // DOM öğesi önbelleği (her karede getElementById yapma)
const $el = (id) => _el[id] || (_el[id] = document.getElementById(id));
const _txt = {};               // sadece değişince yaz (DOM trafiği + MutationObserver yükünü azaltır)
function setText(id, text) { const el = $el(id); if (el && _txt[id] !== text) { _txt[id] = text; el.textContent = text; } }

function updateActionBanner() {
  const banner = $el('action-banner');
  let bg = '', fg = '', msg = '';
  if (myState.knocked) {
    bg = '#dc2626'; fg = '#fff'; msg = '💫 VURULDUN / PUSUYA DÜŞTÜN! YERDESİN! (' + (myState.knockedLeft || 1) + ' sn)';
  } else if (isFrozen()) {
    bg = '#0ea5e9'; fg = '#fff'; msg = '🧊 İSİM TAHMİNİ! ' + Math.ceil((frozenUntil - performance.now()) / 1000) + ' sn DURUYORSUN...';
  } else if (myState.spotted) {
    bg = '#ff3f34'; fg = '#fff'; msg = '⚠️ GÖRÜLDÜN! MERKEZDEKİ SOBE NOKTASINA EBEDEN ÖNCE KOŞ!';
  } else if (myState.car) {
    bg = '#f59e0b'; fg = '#111827'; msg = '🚗 ARAÇ SÜRÜYORSUN! [W/S veya ↑/↓] Gaz-Fren | [A/D veya ←/→] Direksiyon | [H] Korna | [G] İn';
  } else if (nearCar && !myState.ufo) {
    bg = '#38ef7d'; fg = '#052e16'; msg = '🚗 ARACI SÜR (80 🪙) — [G] TUŞUNA BAS!';
  } else if (myState.ufo) {
    bg = '#00f5d4'; fg = '#082f49'; msg = spotCandidate ? '🛸 UFO TARAMASI: BİRİNİ GÖRDÜN! [SOL TIK / E] İSMİNİ SÖYLE!' : '🛸 UFO AKTİF! MAHALLEYİ GÖKYÜZÜNDEN TARA!';
  } else if (myState.invis) {
    bg = '#8b5cf6'; fg = '#fff'; msg = '👻 VIP GÖRÜNMEZLİK AKTİF! EBE SENİ GÖREMEZ!';
  } else if (spotCandidate) {
    bg = '#ffd700'; fg = '#111827'; msg = '👀 BİRİNİ GÖRDÜN! [SOL TIK / E] İSMİNİ SÖYLE!';
  } else if (myState.role === 'seeker' && anySpotted && gameState === 'seeking') {
    bg = '#ff9f43'; fg = '#111827'; msg = '🔥 İŞARETLEDİN! MERKEZDEKİ SOBE NOKTASINA KOŞ!';
  } else if (myState.safe && myState.role === 'hider' && gameState === 'seeking') {
    bg = '#0284c7'; fg = '#fff'; msg = '✅ SOBE YAPTIN VE KURTULDUN! Diğer saklananlar bekleniyor...';
  } else if (myState.slowed) {
    bg = '#0284c7'; fg = '#fff'; msg = '❄️ BUZ SİLAHIYLA VURULDUN! YAVAŞLADIN!';
  } else if (hidingTooCloseToSobe) {
    bg = '#ef4444'; fg = '#fff'; msg = '🚫 SAKLANMA AŞAMASINDA SOBE NOKTASINA 10.5m YAKLAŞAMAZSIN!';
  } else if (myState.crouched && !myState.hidden) {
    bg = 'rgba(30,41,59,0.92)'; fg = '#e2e8f0'; msg = '🦆 EĞİLDİN (Daha Gizli) — [C / Ctrl] Kalk';
  } else if (myState.hidden && myState.role === 'hider') {
    bg = 'rgba(16,185,129,0.92)'; fg = '#052e16'; msg = '🌿 GİZLENDİN';
  }
  if (!msg) { if (_txt.banner !== null) { _txt.banner = null; banner.style.display = 'none'; } return; }
  if (_txt.banner !== msg || _txt.bannerBg !== bg) {
    _txt.banner = msg; _txt.bannerBg = bg;
    banner.style.display = 'block'; banner.style.background = bg; banner.style.color = fg; banner.textContent = msg;
  }
}

function updateCamera(dt, now, isMovingLocally, specTarget) {
  sunLight.position.set(myState.x + 48, 22, myState.z - 32);
  sunLight.target.position.set(myState.x, 0, myState.z);

  if (specTarget) {
    const tx = specTarget.meshObj.group.position.x;
    const ty = specTarget.meshObj.group.position.y;
    const tz = specTarget.meshObj.group.position.z;
    const trot = specTarget.meshObj.group.rotation.y;
    if (isFirstPerson || isThirdPerson) {
      const eyeY = (specTarget.crouched ? 1.18 : 1.84) + ty;
      const bx = tx - Math.sin(trot) * 3.4;
      const bz = tz - Math.cos(trot) * 3.4;
      camera.position.x += (bx - camera.position.x) * 10 * dt;
      camera.position.y += ((eyeY + 0.85) - camera.position.y) * 10 * dt;
      camera.position.z += (bz - camera.position.z) * 10 * dt;
      camera.lookAt(tx + Math.sin(trot) * 9, eyeY, tz + Math.cos(trot) * 9);
    } else {
      camera.position.x += (tx - camera.position.x) * 8 * dt;
      camera.position.y += (22.5 - camera.position.y) * 6 * dt;
      camera.position.z += ((tz + 20) - camera.position.z) * 8 * dt;
      camera.lookAt(tx, 0, tz);
    }
  } else if (myState.ufo) {
    camera.position.x += (myState.x - camera.position.x) * 6 * dt;
    camera.position.y += (48 - camera.position.y) * 5 * dt;
    camera.position.z += ((myState.z + 28) - camera.position.z) * 6 * dt;
    camera.lookAt(myState.x, 0, myState.z);
  } else if (myState.car) {
    const _cNames = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb', 'car5.glb'];
    const _cUrl = ASSET_BASE + '/assets/models/' + _cNames[(myState.carModel || 0) % _cNames.length];
    const carMeta = (typeof customGLBMeta !== 'undefined' && customGLBMeta[_cUrl]) || { height: 1.65, length: 4.8 };
    if (isFirstPerson) {
      // Camın ve tavanın tam üstünde açık yol görüşü (hiçbir araçta cam yolu kapatmaz)
      const camY = Math.max(1.95, carMeta.height + 0.32);
      const fwdOffset = Math.min(1.65, carMeta.length * 0.26);
      const camX = myState.x + Math.sin(myState.rotY) * fwdOffset;
      const camZ = myState.z + Math.cos(myState.rotY) * fwdOffset;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        camX + Math.sin(myState.rotY) * 18,
        camY - 0.58,
        camZ + Math.cos(myState.rotY) * 18
      );
    } else {
      // Yukarıdan modda araca binince yumuşak 3. şahıs arkadan takip kamerası (Tesla & tüm araçlar)
      const chaseDist = Math.max(10.5, carMeta.length * 2.15);
      const chaseH = Math.max(6.0, carMeta.length * 1.15);
      const tx = myState.x - Math.sin(myState.rotY) * chaseDist;
      const tz = myState.z - Math.cos(myState.rotY) * chaseDist;
      camera.position.x += (tx - camera.position.x) * 6.5 * dt;
      camera.position.y += (chaseH - camera.position.y) * 5.5 * dt;
      camera.position.z += (tz - camera.position.z) * 6.5 * dt;
      camera.lookAt(
        myState.x + Math.sin(myState.rotY) * 4.5,
        1.1,
        myState.z + Math.cos(myState.rotY) * 4.5
      );
    }
  } else if (isThirdPerson) {
    // Arabadaki gibi arkadan ve hafif üstten 3. Şahıs takip kamerası (duvar kırpmalı)
    const isPort = window.innerHeight > window.innerWidth;
    const dist = isPort ? 5.6 : 4.7;
    const pitch = Math.max(-0.55, Math.min(0.45, fpsPitch));
    const standH = 1.55 - localCrouchBlend * 0.45;
    const pivotY = standH * (1 - localKnockBlend) + 0.55 * localKnockBlend + jumpHeight;
    const rawCamX = myState.x - Math.sin(fpsYaw) * Math.cos(pitch) * dist;
    const rawCamZ = myState.z - Math.cos(fpsYaw) * Math.cos(pitch) * dist;
    const clipped = clipCameraToWalls(myState.x, myState.z, rawCamX, rawCamZ);
    const targetCamY = Math.max(0.75, pivotY + 1.15 - Math.sin(pitch) * dist);
    const lerpK = Math.min(1, 14 * dt);
    camera.position.x += (clipped.x - camera.position.x) * lerpK;
    camera.position.y += (targetCamY - camera.position.y) * lerpK;
    camera.position.z += (clipped.z - camera.position.z) * lerpK;
    camera.lookAt(
      myState.x + Math.sin(fpsYaw) * 10,
      pivotY + 0.15 + Math.sin(pitch) * 6,
      myState.z + Math.cos(fpsYaw) * 10
    );
  } else if (isFirstPerson) {
    const bob = (isMovingLocally && !myState.knocked) ? Math.sin(now * 0.015) * (myState.crouched ? 0.035 : 0.07) : 0;
    const standH = 1.84 - localCrouchBlend * 0.66;
    const eyeH = standH * (1 - localKnockBlend) + 0.42 * localKnockBlend;
    camera.position.set(myState.x, eyeH + jumpHeight + bob, myState.z);
    camera.lookAt(
      myState.x + Math.sin(fpsYaw) * Math.cos(fpsPitch) * 10,
      eyeH + jumpHeight + Math.sin(fpsPitch) * 10,
      myState.z + Math.cos(fpsYaw) * Math.cos(fpsPitch) * 10
    );
  } else {
    camera.position.x += (myState.x - camera.position.x) * 8 * dt;
    camera.position.y += (22.5 - camera.position.y) * 6 * dt;
    camera.position.z += ((myState.z + 20) - camera.position.z) * 8 * dt;
    camera.lookAt(myState.x, 0, myState.z);
  }

}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  frameId++;

  sobeCrystal.rotation.y = now * 0.002;
  noCampRing.visible = (gameState === 'hiding' && myState.role === 'hider');
  visionConeMesh.visible = (gameState === 'seeking' && myState.role === 'seeker' && !isFirstPerson && !isThirdPerson && !myState.ufo);
  if (visionConeMesh.visible) {
    visionConeMesh.position.set(myState.x, 0.09, myState.z);
    visionConeMesh.rotation.y = myState.rotY;
  }
  sobeCrystal.position.y = 6.7 + Math.sin(now * 0.003) * 0.45;
  hideSpots.forEach(b => b.group.rotation.z = Math.sin(now * 0.002 + b.phase) * 0.035);
  updateLiveAnimals(dt, now);

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i]; pt.life -= dt;
    pt.mesh.position.x += pt.vx * dt; pt.mesh.position.y += pt.vy * dt; pt.mesh.position.z += pt.vz * dt;
    if (pt.vy !== 0) pt.vy -= 14 * dt;
    if (pt.life <= 0) { scene.remove(pt.mesh); particles.splice(i, 1); }
  }

  let isMovingLocally = false;
  const isSpectateFollow = (gameState === 'seeking' && myState.role === 'caught' && spectateMode === 'follow');
  localKnockBlend += ((myState.knocked ? 1 : 0) - localKnockBlend) * Math.min(1, 10 * dt);
  // Araç tavanı destek yüksekliği ve yerçekimi (dururken de arabadan düşüş/iniş çalışsın)
  if (myId) {
    if (myState.car || myState.ufo || myState.role === 'caught') {
      currentSupportY = 0; jumpHeight = 0; jumpVel = 0;
    } else {
      currentSupportY = getSupportHeight(myState.x, myState.z, jumpHeight);
      if (jumpVel !== 0 || jumpHeight > currentSupportY) {
        jumpHeight += jumpVel * dt;
        jumpVel -= 22.5 * dt;
        if (jumpHeight <= currentSupportY) {
          jumpHeight = currentSupportY;
          jumpVel = 0;
        }
      }
    }
  }
  const canMove = myId && !(gameState === 'hiding' && myState.role === 'seeker') && !isSpectateFollow && !isFrozen() && !myState.knocked;

  // Yakındaki park edilmiş arabayı kontrol et
  nearCar = null;
  if (myId && !myState.car && !myState.ufo && myState.role !== 'caught') {
    let bestC = 4.6;
    for (const pc of parkedCars) { if (pc.hidden) continue;
      const d = Math.hypot(pc.x - myState.x, pc.z - myState.z);
      if (d < bestC) { bestC = d; nearCar = pc; }
    }
  }

  if (canMove && myState.car) {
    const tCar = window.touchCar || { gas: false, brake: false };
    // Joystick Y (gaz/geri) sadece dikey itiş yatay itişten belirgin şekilde baskınsa sayılır:
    // sağa/sola direksiyon kırarken parmağın hafif aşağı/yukarı kayması aracı geri vitese attırmasın
    const _tx = touchAxis.x, _ty = touchAxis.y;
    const _yOn = Math.abs(_ty) > 0.35 && Math.abs(_ty) > Math.abs(_tx) * 0.9;
    const fwdKey = keys['KeyW'] || keys['ArrowUp'] || tCar.gas || (!tCar.brake && _yOn && _ty < 0);
    const revKey = keys['KeyS'] || keys['ArrowDown'] || tCar.brake || (!tCar.gas && _yOn && _ty > 0);
    if (fwdKey) carSpeed += (carSpeed < 0 ? 38 : 24) * dt;
    else if (revKey) carSpeed -= (carSpeed > 0 ? 38 : 16) * dt;
    else carSpeed *= Math.pow(0.06, dt);
    carSpeed = Math.max(-10, Math.min(22, carSpeed));

    if (Math.abs(carSpeed) > 0.2) {
      isMovingLocally = true;
      const steerDir = carSpeed >= 0 ? 1 : -1;
      const steerFactor = Math.min(1, Math.abs(carSpeed) / 6) * 2.15;
      let steerInput = 0;
      if (keys['KeyA'] || keys['ArrowLeft']) steerInput += 1;
      if (keys['KeyD'] || keys['ArrowRight']) steerInput -= 1;
      if (Math.abs(_tx) > 0.08) steerInput -= Math.max(-1, Math.min(1, _tx * 1.25));   // sağ = sağa, sol = sola
      steerInput = Math.max(-1, Math.min(1, steerInput));
      if (steerInput !== 0) myState.rotY += steerInput * steerFactor * dt * steerDir;
      if (isFirstPerson || isThirdPerson) fpsYaw = myState.rotY;

      const nx = myState.x + Math.sin(myState.rotY) * carSpeed * dt;
      const nz = myState.z + Math.cos(myState.rotY) * carSpeed * dt;
      const res = resolveCarCollisions(nx, nz, myState.rotY, myState.carModel);
      if (Math.hypot(res.x - nx, res.z - nz) > 0.08) carSpeed *= 0.25;
      myState.x = Math.max(-55.2, Math.min(55.2, res.x));
      myState.z = Math.max(-55.2, Math.min(55.2, res.z));
    } else {
      const sep = resolveCarCollisions(myState.x, myState.z, myState.rotY, myState.carModel);
      myState.x = Math.max(-55.2, Math.min(55.2, sep.x));
      myState.z = Math.max(-55.2, Math.min(55.2, sep.z));
    }
    myState.hidden = false;
    if (ws && ws.readyState === WebSocket.OPEN && now - lastNetSend > 50) {
      ws.send(JSON.stringify({ type: 'move', x: myState.x, z: myState.z, rotY: myState.rotY, hidden: false }));
      lastNetSend = now;
    }
  } else if (canMove) {
    let dx = 0, dz = 0;
    if ((isFirstPerson || isThirdPerson) && !myState.ufo) {
      let fwd = 0, strafe = 0;
      if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
      if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
      if (keys['KeyA'] || keys['ArrowLeft']) strafe += 1;
      if (keys['KeyD'] || keys['ArrowRight']) strafe -= 1;
      fwd -= touchAxis.y; strafe -= touchAxis.x;   // joystick: yukarı = ileri, sağ = sağa kay
      fwd = Math.max(-1.5, Math.min(1.5, fwd)); strafe = Math.max(-1.5, Math.min(1.5, strafe));
      dx = Math.sin(fpsYaw) * fwd + Math.cos(fpsYaw) * strafe;
      dz = Math.cos(fpsYaw) * fwd - Math.sin(fpsYaw) * strafe;
      myState.rotY = fpsYaw;
    } else {
      if (keys['KeyW'] || keys['ArrowUp']) dz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) dz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
      dx += touchAxis.x; dz += touchAxis.y;
    }

    myState.crouched = !myState.car && !myState.ufo && Math.abs(jumpHeight - currentSupportY) <= 0.08 && (crouchToggle || keys['ControlLeft'] || keys['ControlRight']);
    localCrouchBlend += ((myState.crouched ? 1 : 0) - localCrouchBlend) * Math.min(1, 14 * dt);

    if (dx !== 0 || dz !== 0) {
      isMovingLocally = true;
      const len = Math.hypot(dx, dz); dx /= len; dz /= len;
      // Analog hız: klavye = her zaman 1 (eskisi gibi), joystick = itiş miktarı kadar (0.2 .. 1)
      const mag = Math.min(1, len);
      localMoveMag = mag;
      const sprinting = !myState.crouched && (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;
      if (sprinting) {
        stamina = Math.max(0, stamina - 32 * dt);
        if (stamina <= 0) isExhausted = true;
      } else {
        stamina = Math.min(100, stamina + 20 * dt);
        if (isExhausted && stamina >= 25) isExhausted = false;
      }

      let baseSpeed = myState.ufo ? 18.0 : (myState.role === 'seeker' ? 10.6 : 9.8);
      if (myState.crouched && !myState.ufo) baseSpeed *= 0.58;
      if (myState.slowed && !myState.ufo) baseSpeed *= 0.5;
      const speed = (sprinting ? baseSpeed * 1.45 : baseSpeed) * mag;

      const nextX = myState.x + dx * speed * dt, nextZ = myState.z + dz * speed * dt;
      if (myState.role === 'caught' || myState.ufo) {
        myState.x = Math.max(-56.5, Math.min(56.5, nextX)); myState.z = Math.max(-56.5, Math.min(56.5, nextZ));
      } else {
        const res = resolveCollisions(nextX, nextZ, 0.55, jumpHeight);
        myState.x = Math.max(-56.5, Math.min(56.5, res.x));
        myState.z = Math.max(-56.5, Math.min(56.5, res.z));
        hidingTooCloseToSobe = false;
        if (gameState === 'hiding' && myState.role === 'hider') {
          const dSobe = Math.hypot(myState.x, myState.z);
          if (dSobe < 10.5) {
            hidingTooCloseToSobe = true;
            const ang = dSobe > 0.01 ? Math.atan2(myState.z, myState.x) : 0;
            myState.x = Math.cos(ang) * 10.5;
            myState.z = Math.sin(ang) * 10.5;
          }
        }
      }
      const topDownAiming = (camMode === 'topdown' && gameState === 'seeking' && myState.role === 'seeker' && !myState.ufo && (now - lastTopDownAimAt < 1800));
      if ((camMode === 'topdown' || myState.ufo) && !topDownAiming) {
        const wantRot = Math.atan2(dx, dz);
        // Dokunmatikte karakter yönünü yumuşakça çevir (parmak titremesi karakteri sarsmasın); PC'de eskisi gibi anında
        myState.rotY = IS_TOUCH ? turnToward(myState.rotY, wantRot, 22 * dt) : wantRot;
      }
    } else {
      stamina = Math.min(100, stamina + 26 * dt);
      if (isExhausted && stamina >= 25) isExhausted = false;
    }

    const _stW = Math.round(stamina);
    if (_txt.stam !== _stW) { _txt.stam = _stW; $el('stamina-bar').style.width = _stW + '%'; }
    myState.hidden = !myState.ufo && hideSpots.some(b => Math.hypot(myState.x - b.x, myState.z - b.z) < b.radius * 0.92);

    if (ws && ws.readyState === WebSocket.OPEN && now - lastNetSend > 50) {
      ws.send(JSON.stringify({ type: 'move', x: myState.x, y: Number(jumpHeight.toFixed(2)), z: myState.z, rotY: myState.rotY, hidden: myState.hidden, crouched: myState.crouched }));
      lastNetSend = now;
    }
  }

  fadeRoofs.forEach(h => {
    let targetOp = 1.0;
    if (!isFirstPerson && !myState.ufo) {
      const dx = myState.x - h.cx, dz = myState.z - h.cz, cos = Math.cos(h.angle), sin = Math.sin(h.angle);
      const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
      if (Math.abs(lx) < h.hw && Math.abs(lz) < h.hd) targetOp = 0.1;
    }
    h.roofMat.opacity += (targetOp - h.roofMat.opacity) * 10 * dt;
  });

  spotCandidate = null;
  let bestSpotDist = Infinity, seekerObj = null;
  anySpotted = false;
  const specTarget = isSpectateFollow ? getValidSpectateTarget() : null;
  updateSpectatorBar(specTarget);

  for (const [id, e] of remotePlayers.entries()) {
    const m = e.meshObj;
    const moving = id === myId ? isMovingLocally : e.moving;
    const targetY = e.ufo ? 15.5 : (id === myId ? jumpHeight : (e.targetY || 0));

    if (id === myId) { m.group.position.x = myState.x; m.group.position.z = myState.z; m.group.rotation.y = myState.rotY; }
    else {
      m.group.position.x += (e.targetX - m.group.position.x) * 14 * dt;
      m.group.position.z += (e.targetZ - m.group.position.z) * 14 * dt;
      m.group.rotation.y = e.targetRotY;
    }
    if (id === myId && !e.ufo) m.group.position.y = targetY;
    else m.group.position.y += (targetY - m.group.position.y) * (e.ufo ? 6 : 14) * dt;
    const isCrouched = id === myId ? myState.crouched : Boolean(e.crouched);
    const isKnocked = id === myId ? myState.knocked : Boolean(e.knocked);
    m.knockBlend = m.knockBlend || 0;
    m.knockBlend += ((isKnocked ? 1 : 0) - m.knockBlend) * Math.min(1, 10 * dt);
    m.crouchBlend += ((isCrouched && !isKnocked ? 1 : 0) - m.crouchBlend) * Math.min(1, 14 * dt);
    const cScaleY = 1 - m.crouchBlend * 0.34;
    const cScaleXZ = 1 + m.crouchBlend * 0.06;
    m.bodyGroup.scale.set(cScaleXZ, cScaleY, cScaleXZ);
    m.bodyGroup.rotation.x = m.knockBlend * (Math.PI / 2);
    if (m.char3DGroup) {
      const hasFallAnim = Boolean(m.actions && m.actions.fall);
      const hasCrouchAnim = Boolean(m.actions && m.actions.crouch);
      m.char3DGroup.scale.set(hasCrouchAnim ? 1 : cScaleXZ, hasCrouchAnim ? 1 : cScaleY, hasCrouchAnim ? 1 : cScaleXZ);
      m.char3DGroup.rotation.x = hasFallAnim ? 0 : m.knockBlend * (Math.PI / 2);
      m.char3DGroup.position.y = hasFallAnim ? 0 : m.knockBlend * 0.28;
    }
    m.label.position.y = 2.68 - m.crouchBlend * 0.62 - m.knockBlend * 1.15;


    m.ufoGroup.visible = Boolean(e.ufo);
    if (e.ufo) m.ufoGroup.rotation.y = now * 0.003;

    m.carGroup.visible = Boolean(e.car) && !e.ufo;
    const has3D = m.char3DGroup && m.char3DGroup.children.length > 0;
    m.bodyGroup.visible = !e.car && !e.ufo && !has3D;
    if (m.char3DGroup) m.char3DGroup.visible = !e.car && !e.ufo;
    if (e.car && m.currentCarModel !== e.carModel) {
      m.currentCarModel = e.carModel;
      while (m.carGroup.children.length) m.carGroup.remove(m.carGroup.children[0]);
      const _cNames = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb', 'car5.glb'];
      const _url = ASSET_BASE + '/assets/models/' + _cNames[(e.carModel || 0) % _cNames.length];
      if (customGLBCache[_url] && customGLBCache[_url] !== 'missing') {
        m.carGroup.add(customGLBCache[_url].clone());
      }
    }


    if (m.mixer && m.actions) {
      m.mixer.update(dt);
      const isSprint = id === myId && !myState.crouched && (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;
      let desired = 'idle';
      if (isKnocked && m.actions.fall) desired = 'fall';
      else if (isCrouched && m.actions.crouch && !e.ufo && !e.car && !isKnocked) desired = 'crouch';
      else if (!moving || e.ufo || e.car || isKnocked) desired = 'idle';
      else desired = isSprint ? 'run' : 'walk';

      if (m.actions.crouch && desired === 'crouch') {
        m.actions.crouch.timeScale = moving ? 1.0 : 0.0;
      }
      if (id === myId && m.actions.walk) m.actions.walk.timeScale = 0.6 + 0.4 * localMoveMag;
      if (m.activeAction !== desired && m.actions[desired]) {
        m.actions[m.activeAction]?.fadeOut(0.16);
        const nextAct = m.actions[desired];
        nextAct.reset();
        if (desired === 'fall') {
          nextAct.setLoop(THREE.LoopOnce, 1);
          nextAct.clampWhenFinished = true;
        } else {
          nextAct.setLoop(THREE.LoopRepeat, Infinity);
        }
        nextAct.fadeIn(0.16).play();
        m.activeAction = desired;
      }
    }
    if (moving && !e.ufo && !isKnocked) {
      const isSprintLocal = id === myId && !myState.crouched && (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;
      const animScale = id === myId ? (0.55 + 0.45 * localMoveMag) : 1;
      const freq = (isSprintLocal ? 0.018 : 0.0135) * animScale;
      const amp = isSprintLocal ? 0.85 : 0.62;
      m.walkPhase = (m.walkPhase || 0) + dt * freq * 1000;
      const phase = m.walkPhase;
      const swing = Math.sin(phase) * amp;
      m.leftLeg.rotation.x = swing; m.rightLeg.rotation.x = -swing;
      if (m.leftKnee) m.leftKnee.rotation.x = Math.max(0, -swing * 0.78);
      if (m.rightKnee) m.rightKnee.rotation.x = Math.max(0, swing * 0.78);
      m.leftArm.rotation.x = -swing * 0.82; m.rightArm.rotation.x = swing * 0.82;
      if (m.torsoGroup) m.torsoGroup.rotation.x = isSprintLocal ? 0.14 : 0.05;
      if (m.hairSwing) m.hairSwing.rotation.x = 0.22 + Math.abs(Math.sin(phase)) * 0.28;
      m.bodyGroup.position.y = Math.abs(Math.sin(phase)) * (isSprintLocal ? 0.09 : 0.055);
    } else {
      m.leftLeg.rotation.x *= 0.8; m.rightLeg.rotation.x *= 0.8;
      if (m.leftKnee) m.leftKnee.rotation.x *= 0.8;
      if (m.rightKnee) m.rightKnee.rotation.x *= 0.8;
      m.leftArm.rotation.x *= 0.8; m.rightArm.rotation.x *= 0.8;
      if (m.torsoGroup) {
        m.torsoGroup.rotation.x *= 0.85;
        m.torsoGroup.scale.y = 1 + Math.sin(now * 0.003) * 0.012;
      }
      if (m.hairSwing) m.hairSwing.rotation.x *= 0.85;
      m.bodyGroup.position.y = m.knockBlend * 0.28;
    }

    // OBJ_WALK_ANIM: Statik man.obj için canlı yürüyüş/koşu salınımı
    if (has3D && !m.mixer && m.char3DGroup) {
      if (moving && !e.ufo && !e.car && !isKnocked) {
        const isSp = id === myId && !myState.crouched && (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;
        m.walkPhase = (m.walkPhase || 0) + dt * (isSp ? 0.018 : 0.0135) * 1000 * (id === myId ? (0.55 + 0.45 * localMoveMag) : 1);
        const ph = m.walkPhase;
        m.char3DGroup.position.y = Math.abs(Math.sin(ph)) * (isSp ? 0.12 : 0.075);
        m.char3DGroup.rotation.z = Math.sin(ph) * (isSp ? 0.065 : 0.04);
        m.char3DGroup.rotation.x = isSp ? 0.11 : 0.04;
      } else {
        m.char3DGroup.rotation.z *= 0.85;
      }
    }

    m.mask.visible = e.skin === 'skin_mask';
    m.crown.visible = e.skin === 'skin_crown';
    m.neonArmor.visible = e.skin === 'skin_neon';
    m.ring.visible = e.role === 'seeker' && !e.ufo;
    m.spotRing.visible = Boolean(e.spotted);
    m.slowRing.visible = Boolean(e.slowed);
    if (e.spotted) anySpotted = true;
    if (e.role === 'seeker') seekerObj = m.group;

    if (moving && e.trail && e.trail !== 'none' && !e.invis && !e.ufo && now - (e._lastTrail || 0) > 90 && particles.length < MAX_PARTICLES) {
      const col = e.trail === 'trail_fire' ? 0xff6b00 : 0xfbbf24;
      const pm = new THREE.Mesh(trailGeo, getBasicMat(col));
      pm.position.set(m.group.position.x, 0.2, m.group.position.z); scene.add(pm);
      particles.push({ mesh: pm, vx: 0, vy: 1.2, vz: 0, life: 0.45 });
      e._lastTrail = now;
    }

    const px = m.group.position.x, pz = m.group.position.z;
    const distToMe = Math.hypot(px - myState.x, pz - myState.z);
    let visible = true, opacity = 1.0;

    if (id === myId && isFirstPerson && !myState.ufo && !myState.car) {
      visible = false;
    } else if (e.role === 'caught') {
      opacity = 0.28;
      if (id !== myId && myState.role !== 'caught') visible = false;
    } else if (e.invis) {
      if (id === myId) opacity = 0.25;
      else if (myState.role === 'seeker') visible = false;
      else opacity = 0.35;
    } else if (gameState === 'seeking' && myState.role === 'seeker' && id !== myId && e.role === 'hider' && !e.safe) {
      if (myState.ufo) {
        visible = distToMe <= 34 && (!e.hidden || distToMe <= 12);
      } else {
        // Kural 4 & 5: 110° Görüş Konisi + Duvar Arkası Koruması + Çalı 6m kuralı
        const inCone = isInVisionCone(px, pz, 0.5735);
        const los = hasLineOfSightCached(id, myState.x, myState.z, px, pz, now);
        const maxSight = e.hidden ? 6.0 : (e.crouched ? 22.0 : 32.0);
        if (!inCone || !los || distToMe > maxSight) {
          visible = false;
        }
      }
      if (e.hidden && visible) opacity = 0.68;
    } else if (e.hidden && e.role === 'hider') {
      opacity = id === myId ? 0.42 : 0.55;
    }

    // Kural 6: Arama aşamasında saklananların isim etiketleri ebeye gizlenir
    const hideLabelFromSeeker = (gameState === 'seeking' && myState.role === 'seeker' && id !== myId && e.role === 'hider' && !e.safe && !isBotEntity(id, e));
    m.label.visible = !(id === myId && (myState.car || isThirdPerson)) && !hideLabelFromSeeker;
    m.group.visible = visible;
    if (m.seekerDot) {
      // Ebenin başının üstünde kırmızı nokta (herkes ebeyi uzaktan tanır)
      const isSeekerNow = e.role === 'seeker';
      m.seekerDot.visible = isSeekerNow;
      if (isSeekerNow) {
        const pulse = 1 + Math.sin(now * 0.006) * 0.18;
        m.seekerDot.scale.setScalar(pulse);
        m.seekerDot.position.y = 3.25 + Math.sin(now * 0.004) * 0.06;
      }
    }
    m.mats.forEach(mat => mat.opacity = opacity);

    // Kural 7: Görünür ve görüş hattındaki en yakın hedef (E veya Sol Tık için)
    if (gameState === 'seeking' && myState.role === 'seeker' && id !== myId && e.role === 'hider' && !e.safe && !e.invis && visible) {
      const maxTargetR = e.hidden ? 6.0 : (myState.ufo ? 30.0 : 24.0);
      if (distToMe <= maxTargetR && distToMe < bestSpotDist) {
        bestSpotDist = distToMe;
        spotCandidate = e;
      }
    }
  }

  for (const [id, dm] of decoyMeshes.entries()) {
    const m = dm.meshObj;
    m.group.position.x += (dm.x - m.group.position.x) * 12 * dt;
    m.group.position.z += (dm.z - m.group.position.z) * 12 * dt;
    m.group.rotation.y = dm.rotY;
    if (m.mixer && m.actions) {
      m.mixer.update(dt);
      const desired = dm.moving ? 'run' : 'idle';
      if (m.activeAction !== desired && m.actions[desired]) {
        m.actions[m.activeAction]?.fadeOut(0.18);
        m.actions[desired].reset().fadeIn(0.18).play();
        m.activeAction = desired;
      }
    }
    if (dm.moving) {
      const sw = Math.sin(now * 0.014) * 0.65;
      m.leftLeg.rotation.x = sw; m.rightLeg.rotation.x = -sw;
      m.leftArm.rotation.x = -sw * 0.8; m.rightArm.rotation.x = sw * 0.8;
      m.bodyGroup.position.y = Math.abs(Math.sin(now * 0.014)) * 0.06;
    } else {
      m.leftLeg.rotation.x *= 0.8; m.rightLeg.rotation.x *= 0.8;
      m.leftArm.rotation.x *= 0.8; m.rightArm.rotation.x *= 0.8;
      m.bodyGroup.position.y = 0;
    }

    if (gameState === 'seeking' && myState.role === 'seeker') {
      const d = Math.hypot(dm.x - myState.x, dm.z - myState.z);
      const dVis = myState.ufo ? (d <= 34) : (d <= 32 && isInVisionCone(dm.x, dm.z, 0.5735) && hasLineOfSightCached('d' + id, myState.x, myState.z, dm.x, dm.z, now));
      m.group.visible = dVis;
      m.label.visible = false;
      if (dVis && d <= (myState.ufo ? 30.0 : 24.0) && d < bestSpotDist) {
        bestSpotDist = d;
        spotCandidate = { id: dm.id, name: dm.name };
      }
    } else {
      m.group.visible = true;
      m.label.visible = true;
    }
  }

  if (isNight && seekerObj) {
    flashlight.intensity = 3.2;
    flashlight.position.set(seekerObj.position.x, seekerObj.position.y + 2.2, seekerObj.position.z);
    flashlight.target.position.set(seekerObj.position.x + Math.sin(seekerObj.rotation.y) * 14, 0.5, seekerObj.position.z + Math.cos(seekerObj.rotation.y) * 14);
  } else flashlight.intensity = 0;

  // Fırlatılan taşları döndür + Pusu görünürlüğünü ve bekleme sürelerini güncelle
  for (const pm of projMeshes.values()) {
    if (pm.userData.kind === 'stone') { pm.rotation.x += 10 * dt; pm.rotation.y += 8 * dt; }
  }
  for (const tm of trapMeshes.values()) {
    if (!tm.armed) { tm.group.visible = false; continue; }
    const d = Math.hypot(tm.x - myState.x, tm.z - myState.z);
    const isFriendly = (tm.team === 'seeker' && myState.role === 'seeker') || (tm.team === 'hider' && myState.role === 'hider') || myState.role === 'caught';
    if (isFriendly) {
      tm.group.visible = true;
      tm.mats.forEach(mat => mat.opacity = 0.88);
    } else if (tm.team === 'map') {
      tm.group.visible = true;
      tm.mats.forEach(mat => mat.opacity = d < 6.5 ? 0.82 : 0.28);
    } else {
      tm.group.visible = d < 6.5;
      if (tm.group.visible) tm.mats.forEach(mat => mat.opacity = Math.max(0.22, (6.5 - d) / 6.5));
    }
  }
  setText('btn-throw-cd', myState.throwCd > 0 ? myState.throwCd + 's' : 'HAZIR');
  setText('btn-trap-cd', myState.trapCd > 0 ? myState.trapCd + 's' : 'HAZIR');

  updateActionBanner();

  updateCamera(dt, now, isMovingLocally, specTarget);

  renderer.render(scene, camera);
  if (myId && now - (window._lastMini || 0) > 66) { drawMinimap(now); window._lastMini = now; }
}

window.addEventListener('resize', () => {
  if (!window.innerWidth || !window.innerHeight) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let _savedQuality = 'high';
try { _savedQuality = localStorage.getItem('saklambac_quality') || 'high'; } catch (e) {}
applyQuality(_savedQuality);
animate(performance.now());