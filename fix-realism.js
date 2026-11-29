const fs = require('fs');

let game = fs.readFileSync('public/game.js', 'utf8');

// 1. Pozlama ve Işık Kontrastını Düzelt (Soluk/aşırı parlak görüntüyü gider)
game = game.replace(
  /renderer\.toneMappingExposure = [^;]+;/,
  `renderer.toneMappingExposure = 0.78;`
);
game = game.replace(
  /const hemiLight = new THREE\.HemisphereLight\([^)]+\);/,
  `const hemiLight = new THREE.HemisphereLight(0xffcfa3, 0x2b2418, 0.22);`
);
game = game.replace(
  /const sunLight = new THREE\.DirectionalLight\([^)]+\);/,
  `const sunLight = new THREE.DirectionalLight(0xff9d5c, 1.45);`
);
game = game.replace(
  /hemiLight\.intensity = night \? 0\.22 : [^;]+;/,
  `hemiLight.intensity = night ? 0.18 : 0.22;`
);
game = game.replace(
  /sunLight\.intensity = night \? 0\.08 : [^;]+;/,
  `sunLight.intensity = night ? 0.08 : 1.45;`
);

// 2. Ağaç ve Çalılar için Gerçekçi Yaprak Dokusu + Düşük Yansıma (Pastel görüntüyü yok et)
const leafTexCode = `
const foliageTex = makeTex(128, (ctx, s) => {
  ctx.fillStyle = '#253b1e'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 650; i++) {
    const cols = ['#1b2e16', '#2f4a24', '#3d592b', '#4d5e2c', '#182613'];
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.ellipse(Math.random() * s, Math.random() * s, 4 + Math.random() * 5, 2 + Math.random() * 3, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}, 2);
`;

if (!game.includes('const foliageTex')) {
  game = game.replace(`const grassTex =`, leafTexCode + `\nconst grassTex =`);
}

// Ağaç yapraklarını güncelle
game = game.replace(
  /const leafMats = \[[^\]]+\]\.map\(c => new THREE\.MeshStandardMaterial\(\{[^}]+\}\)\);/,
  `const leafMats = [0x3b522c, 0x2d4222, 0x4a5e32, 0x26381c, 0x556334].map(c => new THREE.MeshStandardMaterial({ color: c, map: foliageTex, roughness: 0.96, envMapIntensity: 0.22, bumpMap: microBumpTex, bumpScale: 0.06 }));`
);

// Çalı yapraklarını güncelle
game = game.replace(
  /const cols = \[0x1c5c32,0x28723b,0x347e3f,0x164d2a,0x43864a\];[\s\S]*?const leaf = new THREE\.Mesh\(new THREE\.IcosahedronGeometry\(rr, 1\), new THREE\.MeshStandardMaterial\(\{[^}]+\}\)\);/,
  `const cols = [0x2a4020, 0x354d26, 0x3f5429, 0x22361a, 0x4b5c2d];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const rr = i === 0 ? r * 0.46 : r * (0.34 + Math.random() * 0.18);
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 1), new THREE.MeshStandardMaterial({ color: cols[i%cols.length], map: foliageTex, roughness: 0.96, envMapIntensity: 0.22, bumpMap: microBumpTex, bumpScale: 0.06 }));`
);

// 3. Beyaz Üçgen Otları -> Gerçekçi İnce Yapraklı Şeffaf Ot Demetleriyle Değiştir
const realisticGrass = `
function addInstancedGrass() {
  // Şeffaf arkaplanlı gerçekçi ince ot yaprağı dokusu
  const gc = document.createElement('canvas'); gc.width = 128; gc.height = 128;
  const gctx = gc.getContext('2d');
  gctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 22; i++) {
    const bx = 14 + Math.random() * 100;
    const h = 48 + Math.random() * 72;
    const lean = (Math.random() - 0.5) * 32;
    const grad = gctx.createLinearGradient(bx, 128, bx + lean, 128 - h);
    grad.addColorStop(0, '#2a3319');
    grad.addColorStop(0.6, '#59612b');
    grad.addColorStop(1, '#8c8343');
    gctx.fillStyle = grad;
    gctx.beginPath();
    gctx.moveTo(bx - 3.5, 128);
    gctx.quadraticCurveTo(bx + lean * 0.4, 128 - h * 0.5, bx + lean, 128 - h);
    gctx.quadraticCurveTo(bx + lean * 0.4 + 2.5, 128 - h * 0.5, bx + 3.5, 128);
    gctx.closePath();
    gctx.fill();
  }
  const bladeTex = new THREE.CanvasTexture(gc);
  bladeTex.encoding = THREE.sRGBEncoding;

  // Çapraz 2 düzlem (X şeklinde gerçek oyun otu)
  const p1 = new THREE.PlaneGeometry(0.95, 0.72);
  p1.translate(0, 0.36, 0);
  const p2 = p1.clone();
  p2.rotateY(Math.PI / 2);

  const pos1 = p1.attributes.position.array, pos2 = p2.attributes.position.array;
  const uv1 = p1.attributes.uv.array, uv2 = p2.attributes.uv.array;
  const idx1 = p1.index.array, idx2 = p2.index.array;
  const mergedPos = new Float32Array(pos1.length + pos2.length);
  mergedPos.set(pos1, 0); mergedPos.set(pos2, pos1.length);
  const mergedUv = new Float32Array(uv1.length + uv2.length);
  mergedUv.set(uv1, 0); mergedUv.set(uv2, uv1.length);
  const vCount1 = pos1.length / 3;
  const mergedIdx = new Uint16Array(idx1.length + idx2.length);
  mergedIdx.set(idx1, 0);
  for (let i = 0; i < idx2.length; i++) mergedIdx[idx1.length + i] = idx2[i] + vCount1;

  const tuftGeo = new THREE.BufferGeometry();
  tuftGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  tuftGeo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
  tuftGeo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  tuftGeo.computeVertexNormals();

  const tuftMat = new THREE.MeshStandardMaterial({
    map: bladeTex,
    alphaTest: 0.38,
    roughness: 0.95,
    envMapIntensity: 0.25,
    side: THREE.DoubleSide
  });

  const COUNT = 4500;
  const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, COUNT);
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palette = [0xbdb47a, 0x9fa365, 0x8a9155, 0xc7b575, 0x7c854c];

  const isBlocked = (x, z) => {
    if (Math.hypot(x, z) < 10.5) return true;
    for (const r of mapRoads) {
      const dx = x - r.cx, dz = z - r.cz, cs = Math.cos(r.angle), sn = Math.sin(r.angle);
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      if (Math.abs(lx) < r.w / 2 + 2.2 && Math.abs(lz) < r.l / 2) return true;
    }
    for (const h of mapHouses) {
      const dx = x - h.cx, dz = z - h.cz, cs = Math.cos(h.angle), sn = Math.sin(h.angle);
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      if (Math.abs(lx) < h.w / 2 + 1.1 && Math.abs(lz) < h.d / 2 + 1.1) return true;
    }
    return false;
  };

  let placed = 0, tries = 0;
  while (placed < COUNT && tries < COUNT * 6) {
    tries++;
    const x = (Math.random() - 0.5) * 280;
    const z = (Math.random() - 0.5) * 280;
    if (Math.abs(x) < 100 && Math.abs(z) < 100 && isBlocked(x, z)) continue;

    const y = getTerrainHeight(x, z);
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    const sc = 0.65 + Math.random() * 0.75;
    dummy.scale.set(sc, sc * (0.75 + Math.random() * 0.5), sc);
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);

    col.setHex(palette[placed % palette.length]);
    inst.setColorAt(placed, col);
    placed++;
  }
  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  scene.add(inst);
}
`;

game = game.replace(
  /function addInstancedGrass\(\) \{[\s\S]*?scene\.add\(inst\);\n\}/,
  realisticGrass
);

fs.writeFileSync('public/game.js', game);
console.log('✅ Otlar, ışık kontrastı ve ağaç/çalı dokuları düzeltildi!');
