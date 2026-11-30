const fs = require('fs');

let game = fs.readFileSync('public/game.js', 'utf8');

// 1. Eski ağaçların gizlenmesini kaldır (eski ağaçlar geri gelsin)
game = game.replace(
  /const _trees = \['tree\.glb', 'tree2\.glb', 'tree3\.glb', 'tree4\.glb'\]; window\._ti = window\._ti \|\| 0; placeCustomGLB\(_trees\[window\._ti\+\+ % _trees\.length\], 6\.8 \* sc, 'y', x, z, Math\.random\(\) \* Math\.PI \* 2, g\);/,
  `// Eski ağaçlar görünür kalır`
);

// 2. Poly Haven sandık (crate) boyutunu en büyük eksene göre 2.1m ile sınırla ve merkezle
game = game.replace(
  `const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3(); box.getSize(size);
      const scale = targetHeight / (size.y || 1);
      root.scale.setScalar(scale);
      const scaledBox = new THREE.Box3().setFromObject(root);
      root.position.y = -scaledBox.min.y;`,
  `const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3(); const center = new THREE.Vector3();
      box.getSize(size); box.getCenter(center);
      root.position.x -= center.x; root.position.z -= center.z; root.position.y -= box.min.y;
      const refDim = slot === "crate" ? Math.max(size.x, size.y, size.z) : size.y;
      const scale = (slot === "crate" ? 2.1 : targetHeight) / (refDim || 1);
      const holder = new THREE.Group(); holder.add(root); holder.scale.setScalar(scale);
      phModelCache[slot] = holder;
      phModelQueue[slot].forEach(fn => fn(holder));
      phModelQueue[slot] = [];
      return;`
);

// 3. Yola ve arabaya (Jeep'e) taşan sandık koordinatlarını güvenli alanlara çek
game = game.replace(
  `// 10 Ahşap Kargo Sandığı Yığını (Siper)
[
  [-18,-36,0.3],[-54,-58,0.8],[32,-30,-0.4],[68,-12,0.5],[34,38,0.2],
  [66,46,-0.3],[-34,14,0.4],[-64,40,-0.5],[-12,40,0.2],[4,66,0.1]
].forEach(([x,z,a]) => addCrateStack(x, z, a));`,
  `// 10 Ahşap Kargo Sandığı Yığını (Yoldan ve arabalardan uzak güvenli noktalar)
[
  [-22,-42,0.3],[-54,-58,0.8],[32,-30,-0.4],[68,-12,0.5],[34,38,0.2],
  [66,46,-0.3],[-34,14,0.4],[-64,40,-0.5],[-26,46,0.2],[20,74,0.1]
].forEach(([x,z,a]) => addCrateStack(x, z, a));`
);

// 4. Yeni 4 .glb ağacını haritanın boş alanlarına ekstra olarak yerleştir
if (!game.includes('EXTRA_GLB_TREES')) {
  const extraTreesCode = `
// --- EXTRA_GLB_TREES: 4 Yeni .glb Ağaç Modelini Ekstra Olarak Dağıt ---
(function addExtraGLBTrees() {
  const _trees = ['tree.glb', 'tree2.glb', 'tree3.glb', 'tree4.glb'];
  const coords = [
    [-46,-16],[-76,-26],[-48,-64],[-18,-78],[12,-58],[48,-52],[84,-24],[82,-68],
    [36,-4],[66,6],[84,28],[52,48],[78,56],[36,78],[14,76],[-12,72],
    [-46,52],[-76,46],[-82,12],[-66,-8],[-34,-30],[26,38],[-24,36],[54,-74]
  ];
  coords.forEach(([x, z], i) => {
    const sc = 0.9 + (i % 3) * 0.2;
    placeCustomGLB(_trees[i % _trees.length], 6.8 * sc, 'y', x, z, (i * 1.7) % (Math.PI * 2), null);
    colliders.push({ cx: x, cz: z, hw: 0.55, hd: 0.55, angle: 0 });
  });
})();
`;
  game = game.replace(`// --- GERÇEKÇİ İNSAN AVATARI`, extraTreesCode + `\n// --- GERÇEKÇİ İNSAN AVATARI`);
}

fs.writeFileSync('public/game.js', game);
console.log('✅ Eski ağaçlar geri getirildi, 24 yeni .glb ağaç eklendi ve sandık-araba çakışması düzeltildi!');
