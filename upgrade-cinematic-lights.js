const fs = require('fs');

let game = fs.readFileSync('public/game.js', 'utf8');

if (!game.includes('nightWindowMats')) {
  // 1. Gece ışık dizilerini tanımla
  game = game.replace(
    `const colliders = [], fadeRoofs = [], hideSpots = [], mapRoads = [], mapHouses = [], streetLights = [];`,
    `const colliders = [], fadeRoofs = [], hideSpots = [], mapRoads = [], mapHouses = [], streetLights = [], nightWindowMats = [], lampCones = [];`
  );

  // 2. Bina pencerelerine gece yanma özelliği ekle (her evin %70 şansla ışığı yanar)
  game = game.replace(
    `const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.08, metalness: 0.9 });`,
    `const isLitHouse = Math.random() < 0.72;
  const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.08, metalness: 0.9, emissive: 0xffb347, emissiveIntensity: 0 });
  if (isLitHouse) nightWindowMats.push(winGlassMat);`
  );

  // 3. Sokak lambalarına hacimsel ışık konisi (volumetric cone) ve hale (glow) ekle
  game = game.replace(
    `function addStreetLamp(x, z) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.4, 8), new THREE.MeshStandardMaterial({ color: 0x27303f, metalness: 0.6 }));
  pole.position.set(x, 2.7, z); pole.castShadow = true; scene.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffeaa7 }));
  bulb.position.set(x, 5.5, z); scene.add(bulb);
  const pl = new THREE.PointLight(0xffcf70, 0, 28); pl.position.set(x, 5.2, z); scene.add(pl);
  streetLights.push(pl);
}`,
    `function addStreetLamp(x, z) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.4, 8), new THREE.MeshStandardMaterial({ color: 0x27303f, metalness: 0.6 }));
  pole.position.set(x, 2.7, z); pole.castShadow = true; scene.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffeaa7 }));
  bulb.position.set(x, 5.5, z); scene.add(bulb);
  const pl = new THREE.PointLight(0xffc966, 0, 32); pl.position.set(x, 5.2, z); scene.add(pl);
  streetLights.push(pl);

  // Hacimsel ışık konisi (Volumetric light beam)
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(4.2, 5.5, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.085, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  cone.position.set(x, 2.75, z);
  cone.visible = false;
  scene.add(cone);
  lampCones.push(cone);
}`
  );

  // 4. Gece/Gündüz geçişinde pencere ışıklarını ve lamba konilerini aç/kapa
  game = game.replace(
    `streetLights.forEach(l => l.intensity = night ? 2.4 : 0);`,
    `streetLights.forEach(l => l.intensity = night ? 2.8 : 0);
  lampCones.forEach(c => c.visible = night);
  nightWindowMats.forEach(m => m.emissiveIntensity = night ? 1.35 : 0);`
  );

  fs.writeFileSync('public/game.js', game);
  console.log('✅ Gece yanan pencereler ve sokak lambası ışık hüzmeleri eklendi!');
} else {
  console.log('ℹ️ Sinematik ışıklandırma zaten kurulu.');
}
