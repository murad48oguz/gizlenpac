const fs = require('fs');

// 1. SERVER.JS GÜNCELLEMESİ (80 Altın ile Araba Sürme + 20sn Süre)
let srv = fs.readFileSync('server.js', 'utf8');

if (!srv.includes('carTimer')) {
  // Oyuncu başlangıç özelliklerine carTimer ekle
  srv = srv.replace(/ufoTimer:\s*0/g, 'ufoTimer: 0, carTimer: 0, carModel: 0');

  // Zamanlayıcı döngüsüne carTimer azaltma ekle
  srv = srv.replace(
    /if\s*\(p\.ufoTimer\s*>\s*0\)\s*p\.ufoTimer\s*=\s*Math\.max\(0,\s*p\.ufoTimer\s*-\s*dt\);/,
    `if (p.ufoTimer > 0) p.ufoTimer = Math.max(0, p.ufoTimer - dt);\n      if (p.carTimer > 0) p.carTimer = Math.max(0, p.carTimer - dt);`
  );
  // Alternatif timer formatı varsa yakala
  if (!srv.includes('p.carTimer = Math.max')) {
    srv = srv.replace(
      /p\.ufoTimer\s*=\s*Math\.max\(0,\s*p\.ufoTimer\s*-\s*dt\);/,
      `p.ufoTimer = Math.max(0, p.ufoTimer - dt);\n      p.carTimer = Math.max(0, (p.carTimer || 0) - dt);`
    );
  }

  // Snapshot yayınına car ve carModel ekle
  srv = srv.replace(
    /ufo:\s*p\.ufoTimer\s*>\s*0/g,
    'ufo: p.ufoTimer > 0, car: (p.carTimer || 0) > 0, carModel: p.carModel || 0'
  );

  // car_enter ve car_exit mesajlarını işle
  const msgVar = srv.includes("msg.type === 'use_power'") ? 'msg' : 'data';
  const carHandler = `
      if (${msgVar}.type === 'car_enter' && currentPlayer && currentRoom) {
        if (currentPlayer.role === 'caught' || currentPlayer.ufoTimer > 0 || currentPlayer.carTimer > 0) return;
        const carPrice = 80;
        if (currentPlayer.coins < carPrice) {
          ws.send(JSON.stringify({ type: 'system', text: '❌ Araç sürmek için 80 Altın gerekli!' }));
          return;
        }
        currentPlayer.coins -= carPrice;
        currentPlayer.carTimer = 20;
        currentPlayer.carModel = Number(${msgVar}.carModel) || 0;
        broadcast(currentRoom, { type: 'system', text: '🚗 ' + currentPlayer.name + ' bir arabaya atladı!' });
        return;
      }
      if (${msgVar}.type === 'car_exit' && currentPlayer) {
        currentPlayer.carTimer = 0;
        return;
      }
`;
  srv = srv.replace(
    new RegExp(`if\\s*\\(${msgVar}\\.type\\s*===\\s*['"]use_power['"]\\)`),
    carHandler + `\n      if (${msgVar}.type === 'use_power')`
  );

  fs.writeFileSync('server.js', srv);
  console.log('✅ server.js araç sürme desteği eklendi!');
}

// 2. PUBLIC/GAME.JS GÜNCELLEMESİ (Araç Etkileşimi, Sürüş Fiziği, Korna)
let game = fs.readFileSync('public/game.js', 'utf8');

if (!game.includes('parkedCars')) {
  // Park edilmiş arabaları kaydet
  game = game.replace(
    `const colliders = []`,
    `const parkedCars = [];\nconst colliders = []`
  );

  game = game.replace(
    `const _cars = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb']; window._ci = window._ci || 0; placeCustomGLB(_cars[window._ci++ % _cars.length], 4.8, 'maxXZ', x, z, angle, g);`,
    `const _cars = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb']; window._ci = window._ci || 0; const _mIdx = window._ci++ % _cars.length; placeCustomGLB(_cars[_mIdx], 4.8, 'maxXZ', x, z, angle, g); parkedCars.push({ x, z, modelIdx: _mIdx });`
  );

  // Oyuncu mesh'ine sürülebilir araba grubu ekle
  game = game.replace(
    `ufoGroup.visible = false; group.add(ufoGroup);`,
    `ufoGroup.visible = false; group.add(ufoGroup);\n  const carGroup = new THREE.Group(); carGroup.visible = false; group.add(carGroup);`
  );
  game = game.replace(
    `return { group, bodyGroup, ufoGroup, leftArm, rightArm, leftLeg, rightLeg, mats, mask, crown, neonArmor, ring, spotRing, slowRing, label };`,
    `return { group, bodyGroup, ufoGroup, carGroup, currentCarModel: -1, leftArm, rightArm, leftLeg, rightLeg, mats, mask, crown, neonArmor, ring, spotRing, slowRing, label };`
  );

  // myState ve sürüş değişkenleri
  game = game.replace(
    `ufo: false, coins: 500 };`,
    `ufo: false, car: false, carModel: 0, coins: 500 };\nlet carSpeed = 0, nearCar = null;`
  );

  // State senkronizasyonu
  game = game.replace(
    `ufo: p.ufo, skin: p.skin, trail: p.trail });`,
    `ufo: p.ufo, car: p.car, carModel: p.carModel || 0, skin: p.skin, trail: p.trail });`
  );
  game = game.replace(
    `ufo: p.ufo, coins: p.coins });`,
    `ufo: p.ufo, car: p.car, carModel: p.carModel || 0, coins: p.coins });`
  );

  // G (Bin/İn) ve H (Korna) tuşları
  game = game.replace(
    `if (e.code === 'Digit5') window.usePower('ufo');`,
    `if (e.code === 'Digit5') window.usePower('ufo');
  if (e.code === 'KeyG' && ws && myId) {
    if (myState.car) { ws.send(JSON.stringify({ type: 'car_exit' })); carSpeed = 0; }
    else if (nearCar && !myState.ufo) { ws.send(JSON.stringify({ type: 'car_enter', carModel: nearCar.modelIdx })); }
  }
  if (e.code === 'KeyH' && myState.car) {
    playTone(340, 'sawtooth', 0.16, 0.12);
    setTimeout(() => playTone(420, 'sawtooth', 0.2, 0.12), 40);
  }`
  );

  // Sürüş fiziği (animate içinde)
  const drivePhysics = `
  // Yakındaki park edilmiş arabayı kontrol et
  nearCar = null;
  if (myId && !myState.car && !myState.ufo && myState.role !== 'caught') {
    let bestC = 4.6;
    for (const pc of parkedCars) {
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
  } else if (canMove) {`;

  game = game.replace(`  if (canMove) {`, drivePhysics);

  // Uzak/yerel oyuncuların araba modelini göster
  const carMeshSync = `
    m.ufoGroup.visible = Boolean(e.ufo);
    if (e.ufo) m.ufoGroup.rotation.y = now * 0.003;

    m.carGroup.visible = Boolean(e.car) && !e.ufo;
    m.bodyGroup.visible = !e.car;
    if (e.car && m.currentCarModel !== e.carModel) {
      m.currentCarModel = e.carModel;
      while (m.carGroup.children.length) m.carGroup.remove(m.carGroup.children[0]);
      const _cNames = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb'];
      const _url = '/assets/models/' + _cNames[(e.carModel || 0) % _cNames.length];
      if (customGLBCache[_url] && customGLBCache[_url] !== 'missing') {
        m.carGroup.add(customGLBCache[_url].clone());
      }
    }`;

  game = game.replace(
    `    m.ufoGroup.visible = Boolean(e.ufo);\n    if (e.ufo) m.ufoGroup.rotation.y = now * 0.003;`,
    carMeshSync
  );

  // Banner bildirimi (Araba sürerken veya arabanın yanındayken)
  game = game.replace(
    `  } else if (myState.ufo) {`,
    `  } else if (myState.car) {
    banner.style.display = 'block'; banner.style.background = '#f59e0b'; banner.style.color = '#111827';
    banner.textContent = '🚗 ARAÇ SÜRÜYORSUN! [W/S] Gaz-Fren | [A/D] Direksiyon | [H] Korna | [G] İn';
  } else if (nearCar && !myState.ufo) {
    banner.style.display = 'block'; banner.style.background = '#38ef7d'; banner.style.color = '#052e16';
    banner.textContent = '🚗 ARACI SÜR (80 🪙) — [G] TUŞUNA BAS!';
  } else if (myState.ufo) {`
  );

  fs.writeFileSync('public/game.js', game);
  console.log('✅ public/game.js araç sürme sistemi eklendi!');
}
