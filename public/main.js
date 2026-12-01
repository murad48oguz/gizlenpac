let lastTime = performance.now(), lastNetSend = 0, lastTrail = 0;
let anySpotted = false;

function updateActionBanner() {
  const banner = document.getElementById('action-banner');
  if (myState.spotted) {
    banner.style.display = 'block'; banner.style.background = '#ff3f34'; banner.style.color = '#fff';
    banner.textContent = '⚠️ GÖRÜLDÜN! MERKEZDEKİ SOBE NOKTASINA EBEDEN ÖNCE KOŞ!';
  } else if (myState.car) {
    banner.style.display = 'block'; banner.style.background = '#f59e0b'; banner.style.color = '#111827';
    banner.textContent = '🚗 ARAÇ SÜRÜYORSUN! [W/S veya ↑/↓] Gaz-Fren | [A/D veya ←/→] Direksiyon | [H] Korna | [G] İn';
  } else if (nearCar && !myState.ufo) {
    banner.style.display = 'block'; banner.style.background = '#38ef7d'; banner.style.color = '#052e16';
    banner.textContent = '🚗 ARACI SÜR (80 🪙) — [G] TUŞUNA BAS!';
  } else if (myState.ufo) {
    banner.style.display = 'block'; banner.style.background = '#00f5d4'; banner.style.color = '#082f49';
    banner.textContent = spotCandidate ? '🛸 UFO TARAMASI: BİRİNİ GÖRDÜN! [SOL TIK / E] İSMİNİ SÖYLE!' : '🛸 UFO AKTİF! MAHALLEYİ GÖKYÜZÜNDEN TARA!';
  } else if (myState.invis) {
    banner.style.display = 'block'; banner.style.background = '#8b5cf6'; banner.style.color = '#fff';
    banner.textContent = '👻 VIP GÖRÜNMEZLİK AKTİF! EBE SENİ GÖREMEZ!';
  } else if (spotCandidate) {
    banner.style.display = 'block'; banner.style.background = '#ffd700'; banner.style.color = '#111827';
    banner.textContent = '👀 BİRİNİ GÖRDÜN! [SOL TIK / E] İSMİNİ SÖYLE!';
  } else if (myState.role === 'seeker' && anySpotted && gameState === 'seeking') {
    banner.style.display = 'block'; banner.style.background = '#ff9f43'; banner.style.color = '#111827';
    banner.textContent = '🔥 İŞARETLEDİN! MERKEZDEKİ SOBE NOKTASINA KOŞ!';
  } else if (myState.safe && myState.role === 'hider' && gameState === 'seeking') {
    banner.style.display = 'block'; banner.style.background = '#0284c7'; banner.style.color = '#fff';
    banner.textContent = '✅ SOBE YAPTIN VE KURTULDUN! Diğer saklananlar bekleniyor...';
  } else if (myState.slowed) {
    banner.style.display = 'block'; banner.style.background = '#0284c7'; banner.style.color = '#fff';
    banner.textContent = '❄️ BUZ SİLAHIYLA VURULDUN! YAVAŞLADIN!';
  } else if (hidingTooCloseToSobe) {
    banner.style.display = 'block'; banner.style.background = '#ef4444'; banner.style.color = '#fff';
    banner.textContent = '🚫 SAKLANMA AŞAMASINDA SOBE NOKTASINA 12m YAKLAŞAMAZSIN!';
  } else if (myState.crouched && !myState.hidden) {
    banner.style.display = 'block'; banner.style.background = 'rgba(30,41,59,0.92)'; banner.style.color = '#e2e8f0';
    banner.textContent = '🦆 EĞİLDİN (Daha Gizli) — [C / Ctrl] Kalk';
  } else if (myState.hidden && myState.role === 'hider') {
    banner.style.display = 'block'; banner.style.background = 'rgba(16,185,129,0.92)'; banner.style.color = '#052e16';
    banner.textContent = '🌿 GİZLENDİN';
  } else banner.style.display = 'none';
}

function updateCamera(dt, now, isMovingLocally, specTarget) {
  sunLight.position.set(myState.x + 48, 22, myState.z - 32);
  sunLight.target.position.set(myState.x, 0, myState.z);

  if (specTarget) {
    const tx = specTarget.meshObj.group.position.x;
    const ty = specTarget.meshObj.group.position.y;
    const tz = specTarget.meshObj.group.position.z;
    const trot = specTarget.meshObj.group.rotation.y;
    if (isFirstPerson) {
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
  } else if (isFirstPerson && myState.car) {
    const isTallTruck = (myState.carModel === 1 || myState.carModel === 3);
    const camY = isTallTruck ? 2.35 : 2.08;
    const fwdOffset = isTallTruck ? 0.55 : 0.25;
    const camX = myState.x + Math.sin(myState.rotY) * fwdOffset;
    const camZ = myState.z + Math.cos(myState.rotY) * fwdOffset;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(
      camX + Math.sin(myState.rotY) * 14,
      camY - 0.62,
      camZ + Math.cos(myState.rotY) * 14
    );
  } else if (isFirstPerson) {
    const bob = isMovingLocally ? Math.sin(now * 0.015) * (myState.crouched ? 0.035 : 0.07) : 0;
    const eyeH = 1.84 - localCrouchBlend * 0.66;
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

  sobeCrystal.rotation.y = now * 0.002;
  noCampRing.visible = (gameState === 'hiding' && myState.role === 'hider');
  visionConeMesh.visible = (gameState === 'seeking' && myState.role === 'seeker' && !isFirstPerson && !myState.ufo);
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
  const canMove = myId && !(gameState === 'hiding' && myState.role === 'seeker') && !isSpectateFollow;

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
    const accel = (keys['KeyW'] || keys['ArrowUp']) ? 26 : ((keys['KeyS'] || keys['ArrowDown']) ? -18 : 0);
    if (accel !== 0) carSpeed += accel * dt;
    else carSpeed *= Math.pow(0.08, dt);
    carSpeed = Math.max(-10, Math.min(24, carSpeed));

    if (Math.abs(carSpeed) > 0.4) {
      isMovingLocally = true;
      const steerDir = carSpeed >= 0 ? 1 : -1;
      if (keys['KeyA'] || keys['ArrowLeft']) myState.rotY += 2.4 * dt * steerDir;
      if (keys['KeyD'] || keys['ArrowRight']) myState.rotY -= 2.4 * dt * steerDir;
      if (isFirstPerson) fpsYaw = myState.rotY;

      const nx = myState.x + Math.sin(myState.rotY) * carSpeed * dt;
      const nz = myState.z + Math.cos(myState.rotY) * carSpeed * dt;
      const res = resolveCollisions(nx, nz, 1.35);
      if (Math.hypot(res.x - nx, res.z - nz) > 0.15) carSpeed *= 0.35;
      myState.x = Math.max(-97, Math.min(97, res.x));
      myState.z = Math.max(-97, Math.min(97, res.z));
    }
    myState.hidden = false;
    if (ws && ws.readyState === WebSocket.OPEN && now - lastNetSend > 50) {
      ws.send(JSON.stringify({ type: 'move', x: myState.x, z: myState.z, rotY: myState.rotY, hidden: false }));
      lastNetSend = now;
    }
  } else if (canMove) {
    let dx = 0, dz = 0;
    if (isFirstPerson && !myState.ufo) {
      let fwd = 0, strafe = 0;
      if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
      if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
      if (keys['KeyA'] || keys['ArrowLeft']) strafe += 1;
      if (keys['KeyD'] || keys['ArrowRight']) strafe -= 1;
      dx = Math.sin(fpsYaw) * fwd + Math.cos(fpsYaw) * strafe;
      dz = Math.cos(fpsYaw) * fwd - Math.sin(fpsYaw) * strafe;
      myState.rotY = fpsYaw;
    } else {
      if (keys['KeyW'] || keys['ArrowUp']) dz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) dz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    }

    myState.crouched = !myState.car && !myState.ufo && jumpHeight <= 0.01 && (crouchToggle || keys['ControlLeft'] || keys['ControlRight']);
    localCrouchBlend += ((myState.crouched ? 1 : 0) - localCrouchBlend) * Math.min(1, 14 * dt);

    if (dx !== 0 || dz !== 0) {
      isMovingLocally = true;
      const len = Math.hypot(dx, dz); dx /= len; dz /= len;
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
      const speed = sprinting ? baseSpeed * 1.45 : baseSpeed;

      const nextX = myState.x + dx * speed * dt, nextZ = myState.z + dz * speed * dt;
      if (myState.role === 'caught' || myState.ufo) {
        myState.x = Math.max(-98, Math.min(98, nextX)); myState.z = Math.max(-98, Math.min(98, nextZ));
      } else {
        const res = resolveCollisions(nextX, nextZ); myState.x = res.x; myState.z = res.z;
        hidingTooCloseToSobe = false;
        if (gameState === 'hiding' && myState.role === 'hider') {
          const dSobe = Math.hypot(myState.x, myState.z);
          if (dSobe < 12.2) {
            hidingTooCloseToSobe = true;
            const ang = dSobe > 0.01 ? Math.atan2(myState.z, myState.x) : 0;
            myState.x = Math.cos(ang) * 12.2;
            myState.z = Math.sin(ang) * 12.2;
          }
        }
      }
      const topDownAiming = (!isFirstPerson && gameState === 'seeking' && myState.role === 'seeker' && !myState.ufo && (now - lastTopDownAimAt < 1800));
      if ((!isFirstPerson || myState.ufo) && !topDownAiming) myState.rotY = Math.atan2(dx, dz);
    } else {
      stamina = Math.min(100, stamina + 26 * dt);
      if (isExhausted && stamina >= 25) isExhausted = false;
    }

    document.getElementById('stamina-bar').style.width = `${stamina}%`;
    myState.hidden = !myState.ufo && hideSpots.some(b => Math.hypot(myState.x - b.x, myState.z - b.z) < b.radius * 0.92);

    if (ws && ws.readyState === WebSocket.OPEN && now - lastNetSend > 50) {
      ws.send(JSON.stringify({ type: 'move', x: myState.x, z: myState.z, rotY: myState.rotY, hidden: myState.hidden, crouched: myState.crouched }));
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
    if (id === myId) {
      if (jumpVel !== 0 || jumpHeight > 0) {
        jumpHeight += jumpVel * dt;
        jumpVel -= 22.5 * dt;
        if (jumpHeight <= 0) { jumpHeight = 0; jumpVel = 0; }
      }
    }
    const targetY = e.ufo ? 15.5 : (id === myId ? jumpHeight : 0);

    if (id === myId) { m.group.position.x = myState.x; m.group.position.z = myState.z; m.group.rotation.y = myState.rotY; }
    else {
      m.group.position.x += (e.targetX - m.group.position.x) * 14 * dt;
      m.group.position.z += (e.targetZ - m.group.position.z) * 14 * dt;
      m.group.rotation.y = e.targetRotY;
    }
    m.group.position.y += (targetY - m.group.position.y) * 6 * dt;
    const isCrouched = id === myId ? myState.crouched : Boolean(e.crouched);
    m.crouchBlend += ((isCrouched ? 1 : 0) - m.crouchBlend) * Math.min(1, 14 * dt);
    const cScaleY = 1 - m.crouchBlend * 0.34;
    const cScaleXZ = 1 + m.crouchBlend * 0.06;
    m.bodyGroup.scale.set(cScaleXZ, cScaleY, cScaleXZ);
    if (m.char3DGroup) m.char3DGroup.scale.set(cScaleXZ, cScaleY, cScaleXZ);
    m.label.position.y = 2.68 - m.crouchBlend * 0.62;


    m.ufoGroup.visible = Boolean(e.ufo);
    if (e.ufo) m.ufoGroup.rotation.y = now * 0.003;

    m.carGroup.visible = Boolean(e.car) && !e.ufo;
    const has3D = m.char3DGroup && m.char3DGroup.children.length > 0;
    m.bodyGroup.visible = !e.car && !has3D;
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
      const isSprint = id === myId && (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;
      const desired = (!moving || e.ufo || e.car) ? 'idle' : (isSprint ? 'run' : 'walk');
      if (m.activeAction !== desired && m.actions[desired]) {
        m.actions[m.activeAction]?.fadeOut(0.18);
        m.actions[desired].reset().fadeIn(0.18).play();
        m.activeAction = desired;
      }
    }
    if (moving && !e.ufo) {
      const swing = Math.sin(now * 0.014) * 0.65;
      m.leftLeg.rotation.x = swing; m.rightLeg.rotation.x = -swing;
      m.leftArm.rotation.x = -swing * 0.8; m.rightArm.rotation.x = swing * 0.8;
      m.bodyGroup.position.y = Math.abs(Math.sin(now * 0.014)) * 0.06;
    } else {
      m.leftLeg.rotation.x *= 0.8; m.rightLeg.rotation.x *= 0.8;
      m.leftArm.rotation.x *= 0.8; m.rightArm.rotation.x *= 0.8;
      m.bodyGroup.position.y = 0;
    }

    m.mask.visible = e.skin === 'skin_mask';
    m.crown.visible = e.skin === 'skin_crown';
    m.neonArmor.visible = e.skin === 'skin_neon';
    m.ring.visible = e.role === 'seeker' && !e.ufo;
    m.spotRing.visible = Boolean(e.spotted);
    m.slowRing.visible = Boolean(e.slowed);
    if (e.spotted) anySpotted = true;
    if (e.role === 'seeker') seekerObj = m.group;

    if (moving && e.trail && e.trail !== 'none' && !e.invis && !e.ufo && now - lastTrail > 90 && particles.length < MAX_PARTICLES) {
      const col = e.trail === 'trail_fire' ? 0xff6b00 : 0xfbbf24;
      const pm = new THREE.Mesh(trailGeo, getBasicMat(col));
      pm.position.set(m.group.position.x, 0.2, m.group.position.z); scene.add(pm);
      particles.push({ mesh: pm, vx: 0, vy: 1.2, vz: 0, life: 0.45 });
      if (id === myId) lastTrail = now;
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
        const los = hasLineOfSight(myState.x, myState.z, px, pz);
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
    m.label.visible = !(id === myId && isFirstPerson && myState.car) && !hideLabelFromSeeker;
    m.group.visible = visible;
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
      const dVis = myState.ufo ? (d <= 34) : (d <= 32 && isInVisionCone(dm.x, dm.z, 0.5735) && hasLineOfSight(myState.x, myState.z, dm.x, dm.z));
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

  updateActionBanner();

  updateCamera(dt, now, isMovingLocally, specTarget);

  renderer.render(scene, camera);
  if (myId && now - (window._lastMini || 0) > 66) { drawMinimap(now); window._lastMini = now; }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let _savedQuality = 'high';
try { _savedQuality = localStorage.getItem('saklambac_quality') || 'high'; } catch (e) {}
applyQuality(_savedQuality);
animate(performance.now());