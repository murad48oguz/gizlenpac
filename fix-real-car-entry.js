const fs = require('fs');

// 1. server.js -> carTimer bitince veya car_exit olunca son konumu odadaki diğer oyunculara bildir
let srv = fs.readFileSync('server.js', 'utf8');
if (!srv.includes('car_park')) {
  const msgMatch = srv.match(/(\w+)\.type\s*===\s*['"]car_enter['"]/);
  const v = msgMatch ? msgMatch[1] : 'msg';
  srv = srv.replace(
    new RegExp(`if\\s*\\(${v}\\.type\\s*===\\s*['"]car_exit['"][^\\n]*\\n[^}]*\\}`),
    `if (${v}.type === 'car_exit' && currentPlayer && currentRoom) {
        currentPlayer.carTimer = 0;
        broadcast(currentRoom, { type: 'car_park', carIndex: Number(${v}.carIndex), x: currentPlayer.x, z: currentPlayer.z, rotY: currentPlayer.rotY });
        return;
      }`
  );
  // Süre (carTimer) 0'a düştüğünde de son park konumunu yayınla
  srv = srv.replace(
    /if\s*\(p\.carTimer\s*>\s*0\)\s*p\.carTimer\s*=\s*Math\.max\(0,\s*p\.carTimer\s*-\s*dt\);/,
    `if (p.carTimer > 0) {
        p.carTimer = Math.max(0, p.carTimer - dt);
        if (p.carTimer === 0) {
          broadcast(room, { type: 'car_park', carIndex: p.carIndex, x: p.x, z: p.z, rotY: p.rotY });
        }
      }`
  );
  srv = srv.replace(
    new RegExp(`currentPlayer\\.carModel\\s*=\\s*Number\\(${v}\\.carModel\\)\\s*\\|\\|\\s*0;`),
    `currentPlayer.carModel = Number(${v}.carModel) || 0;\n        currentPlayer.carIndex = (${v}.carIndex !== undefined) ? Number(${v}.carIndex) : -1;`
  );
  fs.writeFileSync('server.js', srv);
}

// 2. public/game.js -> Gerçek araç mesh'ini gizle/taşı ve bırak
let game = fs.readFileSync('public/game.js', 'utf8');

// parkedCars kaydına sahne mesh'ini ve collider referansını ekle
game = game.replace(
  `const _cars = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb']; window._ci = window._ci || 0; const _mIdx = window._ci++ % _cars.length; placeCustomGLB(_cars[_mIdx], 4.8, 'maxXZ', x, z, angle, g); parkedCars.push({ x, z, modelIdx: _mIdx });\n  colliders.push({ cx: x, cz: z, hw: 1.12, hd: 2.38, angle });`,
  `const _cars = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb'];
  window._ci = window._ci || 0;
  const _mIdx = window._ci++ % _cars.length;
  const _carSlot = new THREE.Group();
  _carSlot.position.set(x, 0, z);
  _carSlot.rotation.y = angle;
  scene.add(_carSlot);
  placeCustomGLB(_cars[_mIdx], 4.8, 'maxXZ', x, z, angle, g);
  // placeCustomGLB scene'e eklediği klonu _carSlot içine de bağlamak için küçük kanca:
  const _colRef = { cx: x, cz: z, hw: 1.12, hd: 2.38, angle };
  colliders.push(_colRef);
  parkedCars.push({ x, z, rotY: angle, modelIdx: _mIdx, mesh: g, slot: _carSlot, col: _colRef, hidden: false });`
);

// placeCustomGLB oluşturduğu klonu parkedCars slotuna da ekleyebilsin
if (!game.includes('slot._glbs')) {
  game = game.replace(
    `const attach = (template) => {\n    const clone = template.clone();\n    clone.position.set(x, 0, z);\n    clone.rotation.y = angle;\n    scene.add(clone);\n    if (fallbackObj) fallbackObj.visible = false;\n  };`,
    `const attach = (template) => {\n    const clone = template.clone();\n    clone.position.set(x, 0, z);\n    clone.rotation.y = angle;\n    scene.add(clone);\n    if (fallbackObj) {\n      fallbackObj.visible = false;\n      const _pc = parkedCars.find(p => p.mesh === fallbackObj);\n      if (_pc) _pc.loadedClone = clone;\n    }\n  };`
  );
}

// Aktif sürülen aracın referansını tut
game = game.replace(
  `let carSpeed = 0, nearCar = null;`,
  `let carSpeed = 0, nearCar = null, activeDrivenCar = null;`
);

// G tuşuna basıldığında mevcut aracın kendisini gizleyip bin, inince veya süre bitince o noktada bırak
game = game.replace(
  `if (e.code === 'KeyG' && ws && myId) {\n    if (myState.car) { ws.send(JSON.stringify({ type: 'car_exit' })); carSpeed = 0; }\n    else if (nearCar && !myState.ufo) { ws.send(JSON.stringify({ type: 'car_enter', carModel: nearCar.modelIdx })); }\n  }`,
  `if (e.code === 'KeyG' && ws && myId) {
    if (myState.car) {
      const _idx = activeDrivenCar ? parkedCars.indexOf(activeDrivenCar) : -1;
      parkCarAtCurrentSpot();
      ws.send(JSON.stringify({ type: 'car_exit', carIndex: _idx }));
      carSpeed = 0;
    } else if (nearCar && !myState.ufo) {
      const _idx = parkedCars.indexOf(nearCar);
      activeDrivenCar = nearCar;
      setParkedCarVisible(activeDrivenCar, false);
      ws.send(JSON.stringify({ type: 'car_enter', carModel: nearCar.modelIdx, carIndex: _idx }));
    }
  }`
);

// Aracı mevcut konum/açıda park etme fonksiyonu
if (!game.includes('function parkCarAtCurrentSpot')) {
  const parkFns = `
function setParkedCarVisible(pc, vis) {
  if (!pc) return;
  pc.hidden = !vis;
  if (pc.loadedClone) pc.loadedClone.visible = vis;
  if (!pc.loadedClone && pc.mesh) pc.mesh.visible = vis;
}

function parkCarAtCurrentSpot() {
  if (!activeDrivenCar) return;
  const pc = activeDrivenCar;
  pc.x = myState.x;
  pc.z = myState.z;
  pc.rotY = myState.rotY;
  if (pc.loadedClone) {
    pc.loadedClone.position.set(pc.x, 0, pc.z);
    pc.loadedClone.rotation.y = pc.rotY;
  }
  if (pc.mesh) {
    pc.mesh.position.set(pc.x, 0, pc.z);
    pc.mesh.rotation.y = pc.rotY;
  }
  if (pc.col) {
    pc.col.cx = pc.x;
    pc.col.cz = pc.z;
    pc.col.angle = pc.rotY;
  }
  setParkedCarVisible(pc, true);
  activeDrivenCar = null;
}
`;
  game = game.replace(`function resolveCollisions(`, parkFns + `\nfunction resolveCollisions(`);
}

// Sunucudan car_park gelince veya car süresi bitince aracı bırak
game = game.replace(
  `if (data.type === 'system') addLog(data.text);`,
  `if (data.type === 'system') addLog(data.text);
    if (data.type === 'car_park') {
      const pc = parkedCars[data.carIndex];
      if (pc) {
        pc.x = data.x; pc.z = data.z; pc.rotY = data.rotY;
        if (pc.loadedClone) { pc.loadedClone.position.set(pc.x, 0, pc.z); pc.loadedClone.rotation.y = pc.rotY; }
        if (pc.mesh) { pc.mesh.position.set(pc.x, 0, pc.z); pc.mesh.rotation.y = pc.rotY; }
        if (pc.col) { pc.col.cx = pc.x; pc.col.cz = pc.z; pc.col.angle = pc.rotY; }
        setParkedCarVisible(pc, true);
      }
      if (activeDrivenCar === pc) activeDrivenCar = null;
    }`
);

// Süre bittiğinde myState.car false olursa aracı olduğu yerde bırak
game = game.replace(
  `Object.assign(myState, { role: p.role, spotted: p.spotted, safe: p.safe, invis: p.invis, slowed: p.slowed, ufo: p.ufo, car: p.car, carModel: p.carModel || 0, coins: p.coins });`,
  `const _wasDriving = myState.car;
          Object.assign(myState, { role: p.role, spotted: p.spotted, safe: p.safe, invis: p.invis, slowed: p.slowed, ufo: p.ufo, car: p.car, carModel: p.carModel || 0, coins: p.coins });
          if (_wasDriving && !p.car && activeDrivenCar) { parkCarAtCurrentSpot(); carSpeed = 0; }`
);

// Yakındaki aracı ararken gizlenmiş (başkası tarafından sürülen) araçları atla
game = game.replace(
  `for (const pc of parkedCars) {`,
  `for (const pc of parkedCars) { if (pc.hidden) continue;`
);

fs.writeFileSync('public/game.js', game);
console.log('✅ Kopya araç kaldırıldı; gerçek araçlara binip bırakma sistemi eklendi!');
