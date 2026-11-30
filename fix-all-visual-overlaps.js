const fs = require('fs');

let game = fs.readFileSync('public/game.js', 'utf8');

if (!game.includes('FIX_ALL_OVERLAPS')) {
  const cleanupBlock = `
// --- FIX_ALL_OVERLAPS: İç Mekân Ev İçindeki Çalı/Ağaçları ve Yoldaki Engelleri Temizle ---
(function cleanOverlaps() {
  const houseX = -56, houseZ = -12;

  // Yol hattına veya ev içine giren ağaç/çalı objelerini sahneden temizle
  const toRemove = [];
  scene.traverse(obj => {
    if (obj === scene || obj === ground || obj === skyMesh) return;
    if (!obj.parent || obj.parent !== scene) return;
    const p = obj.position;
    if (!p || (p.x === 0 && p.z === 0)) return;

    // 1. House interior içindeki çalı veya ağaç
    const dHouse = Math.hypot(p.x - houseX, p.z - houseZ);
    if (dHouse < 11.5) {
      // Sadece evin kendisi (house_interior) kalsın; küçük çalı/ağaçları kaldır
      const box = new THREE.Box3().setFromObject(obj);
      const sz = new THREE.Vector3(); box.getSize(sz);
      const maxDim = Math.max(sz.x, sz.y, sz.z);
      if (maxDim > 0 && maxDim < 11) {
        toRemove.push(obj);
        return;
      }
    }

    // 2. Asfalt yol üstüne taşan ağaç/çalıları kenara çek
    for (const r of mapRoads) {
      const dx = p.x - r.cx, dz = p.z - r.cz;
      const cs = Math.cos(r.angle), sn = Math.sin(r.angle);
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      if (Math.abs(lx) < r.w / 2 + 2.4 && Math.abs(lz) < r.l / 2 + 1.0) {
        const box = new THREE.Box3().setFromObject(obj);
        const sz = new THREE.Vector3(); box.getSize(sz);
        const maxDim = Math.max(sz.x, sz.y, sz.z);
        if (maxDim > 0 && maxDim < 10) {
          const sign = lx >= 0 ? 1 : -1;
          const targetLx = sign * (r.w / 2 + 4.8);
          obj.position.x = r.cx + targetLx * cs + lz * sn;
          obj.position.z = r.cz - targetLx * sn + lz * cs;
        }
      }
    }
  });

  toRemove.forEach(o => scene.remove(o));

  // hideSpots listesinden ev içine düşen çalıları çıkar
  for (let i = hideSpots.length - 1; i >= 0; i--) {
    if (Math.hypot(hideSpots[i].x - houseX, hideSpots[i].z - houseZ) < 11.5) {
      hideSpots.splice(i, 1);
    }
  }
})();
`;

  game = game.replace(
    `// --- GERÇEKÇİ İNSAN AVATARI`,
    cleanupBlock + `\n// --- GERÇEKÇİ İNSAN AVATARI`
  );
  fs.writeFileSync('public/game.js', game);
  console.log('✅ Ev içi ve yol üstü çakışmalar temizlendi!');
} else {
  console.log('ℹ️ Temizleme bloğu zaten ekli.');
}
