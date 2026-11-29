const fs = require('fs');

let game = fs.readFileSync('public/game.js', 'utf8');

// 1. Gün batımı sisi ve sıcak ışık ayarları
game = game.replace(
  /scene\.fog = new THREE\.FogExp2\([^)]+\);/,
  `scene.fog = new THREE.FogExp2(0xd89c6a, 0.0034);`
);
game = game.replace(
  /const hemiLight = new THREE\.HemisphereLight\([^)]+\);/,
  `const hemiLight = new THREE.HemisphereLight(0xffd7b0, 0x4f3e2b, 0.68);`
);
game = game.replace(
  /const sunLight = new THREE\.DirectionalLight\([^)]+\);/,
  `const sunLight = new THREE.DirectionalLight(0xffb46b, 1.85);`
);

// 2. Gündüz/Gece geçişinde Safari Sunset ışığını koru
game = game.replace(
  /scene\.fog\.color = new THREE\.Color\(night \? 0x070b14 : [^)]+\);/,
  `scene.fog.color = new THREE.Color(night ? 0x070b14 : 0xd89c6a);`
);
game = game.replace(
  /scene\.fog\.density = night \? 0\.015 : [^;]+;/,
  `scene.fog.density = night ? 0.015 : 0.0034;`
);
game = game.replace(
  /hemiLight\.color\.setHex\(night \? 0x8096c5 : [^)]+\);/,
  `hemiLight.color.setHex(night ? 0x8096c5 : 0xffd7b0);`
);
game = game.replace(
  /sunLight\.intensity = night \? 0\.08 : [^;]+;/,
  `sunLight.intensity = night ? 0.08 : 1.85;`
);
game = game.replace(
  /sunLight\.color\.setHex\(night \? 0x9eb7ff : [^)]+\);/,
  `sunLight.color.setHex(night ? 0x9eb7ff : 0xffb46b);`
);

// 3. Yapay koni dağları kaldır (gerçek arazi tepeleri ve HDRI ufku gelecek)
game = game.replace(
  /\/\/ --- UZAK DAĞ SİLÜETİ[\s\S]*?scene\.add\(mt\);\s*\}/,
  `// (Uzak dağlar gerçek 3D engebeli arazi ve Safari Sunset ufkuyla değiştirildi)`
);

// 4. Düz zemini Engebeli + Renk Harmanlamalı 3D Araziye çevir
const terrainCode = `
// --- GERÇEKÇİ 3D ENGEBELİ ARAZİ (Heightmap + Renk Harmanlama) ---
function getTerrainHeight(x, z) {
  const edge = Math.max(Math.abs(x), Math.abs(z));
  if (edge < 99) return 0; // Oynanabilir mahalle içi düz ve hatasız kalır
  const blend = Math.min(1, (edge - 99) / 48);
  const smooth = blend * blend * (3 - 2 * blend);
  const hills =
    Math.sin(x * 0.025) * Math.cos(z * 0.025) * 14 +
    Math.sin(x * 0.06 + z * 0.04) * 5.5 +
    Math.cos(x * 0.014 - z * 0.018) * 18 + 8;
  return hills * smooth;
}

const groundGeo = new THREE.PlaneGeometry(480, 480, 120, 120);
groundGeo.rotateX(-Math.PI / 2);
const posAttr = groundGeo.attributes.position;
const colors = [];
const cBase = new THREE.Color();
for (let i = 0; i < posAttr.count; i++) {
  const vx = posAttr.getX(i);
  const vz = posAttr.getZ(i);
  const vy = getTerrainHeight(vx, vz);
  posAttr.setY(i, vy);
  // Doğal kuru ot / toprak / yeşil renk geçişi (doku tekrarını gizler)
  const n = (Math.sin(vx * 0.055) * Math.cos(vz * 0.055) + Math.sin((vx + vz) * 0.028)) * 0.5;
  if (n > 0.25) cBase.setHex(0xc8b27c);      // Kuru gün batımı otu
  else if (n < -0.25) cBase.setHex(0x8e835c); // Toprak/savana yaması
  else cBase.setHex(0xa8a66e);                // Doğal zeytin yeşili
  colors.push(cBase.r, cBase.g, cBase.b);
}
groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
groundGeo.computeVertexNormals();

const groundMatOpts = (typeof loadPolyHavenPBR === 'function')
  ? { ...loadPolyHavenPBR('grass', 64, 64), normalScale: new THREE.Vector2(0.95, 0.95), roughness: 0.98, vertexColors: true }
  : { map: grassTex, bumpMap: microBumpTex, bumpScale: 0.12, roughness: 0.98, vertexColors: true };

const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial(groundMatOpts));
ground.receiveShadow = true;
scene.add(ground);
`;

game = game.replace(
  /const ground = new THREE\.Mesh\(new THREE\.PlaneGeometry\(460, 460\)[\s\S]*?scene\.add\(ground\);/,
  terrainCode
);

// 5. 4.500 Adet 3D Ot Kümesi (InstancedMesh - 60 FPS)
if (!game.includes('addInstancedGrass')) {
  const grassSystem = `
// --- 4.500+ GERÇEK 3D OT KÜMESİ (InstancedMesh) ---
function addInstancedGrass() {
  // Tek kümede 3 farklı açılı ot yaprağı (tek draw call)
  const verts = [];
  const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
  angles.forEach(a => {
    const c = Math.cos(a) * 0.22, s = Math.sin(a) * 0.22;
    const tipX = Math.cos(a + 0.4) * 0.12, tipZ = Math.sin(a + 0.4) * 0.12;
    verts.push(-c, 0, -s,  c, 0, s,  tipX, 0.68, tipZ);
  });
  const tuftGeo = new THREE.BufferGeometry();
  tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  tuftGeo.computeVertexNormals();

  const tuftMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    side: THREE.DoubleSide
  });

  const COUNT = 4500;
  const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, COUNT);
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palette = [0x8c8a42, 0xa89b52, 0x6f7c3c, 0xb8a35c, 0x7b8240];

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
    dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.25);
    const sc = 0.75 + Math.random() * 1.15;
    dummy.scale.set(sc, sc * (0.8 + Math.random() * 0.6), sc);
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
addInstancedGrass();
`;

  game = game.replace(`// --- GERÇEKÇİ İNSAN AVATARI`, grassSystem + `\n// --- GERÇEKÇİ İNSAN AVATARI`);
}

// 6. Güneşi gün batımı açısına (alçak ve uzun gölgeler) çek
game = game.replace(
  /sunLight\.position\.set\(myState\.x \+ 28, 46, myState\.z \+ 24\);/,
  `sunLight.position.set(myState.x + 48, 22, myState.z - 32);`
);

fs.writeFileSync('public/game.js', game);
console.log('✅ Safari Sunset 3D arazi, uzun gün batımı gölgeleri ve 4.500 3D ot uygulandı!');
