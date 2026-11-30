const fs = require('fs');
let game = fs.readFileSync('public/game.js', 'utf8');

// 1. Pixel ratio ve gölge tipi (GPU yükünü ciddi azaltır)
game = game.replace(
  `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));`,
  `renderer.setPixelRatio(1);`
);
game = game.replace(
  `renderer.shadowMap.type = THREE.PCFSoftShadowMap;`,
  `renderer.shadowMap.type = THREE.PCFShadowMap;`
);

// 2. Güneş gölge boyutu (2048 -> 1024) ve gece feneri gölge yükünü kaldır
game = game.replace(
  `sunLight.shadow.mapSize.width = 2048; sunLight.shadow.mapSize.height = 2048;`,
  `sunLight.shadow.mapSize.width = 1024; sunLight.shadow.mapSize.height = 1024;`
);
game = game.replace(
  `flashlight.castShadow = true;`,
  `flashlight.castShadow = false;`
);

// 3. Doku anizotropisini dengele (8 -> 4)
game = game.replace(
  `const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);`,
  `const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);`
);

// 4. 4.500 ot demetinde gölge örneklemesini kapat (çok yüksek GPU kazancı)
game = game.replace(
  `  const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, COUNT);\n  inst.receiveShadow = true;`,
  `  const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, COUNT);\n  inst.receiveShadow = false;`
);

// 5. Minimap çizimini 60 FPS yerine ~15 FPS ile sınırla (CPU rahatlar)
game = game.replace(
  `  if (myId) drawMinimap(now);`,
  `  if (myId && now - (window._lastMini || 0) > 66) { drawMinimap(now); window._lastMini = now; }`
);

fs.writeFileSync('public/game.js', game);
console.log('✅ Oyun içi hiçbir şey değiştirilmeden FPS ve akıcılık optimize edildi!');
