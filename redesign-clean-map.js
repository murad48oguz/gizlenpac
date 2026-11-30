const fs = require('fs');
let game = fs.readFileSync('public/game.js', 'utf8');

// 1. Yollar, yaya geçitleri ve rögar kapakları -> 90° düzenli şehir ızgarası
const roadStart = game.indexOf('const ANG_HEYDAR = -0.36, ANG_NERIMAN = -0.40;');
const roadEnd = game.indexOf('const intersection = new THREE.Mesh(');
if (roadStart === -1 || roadEnd === -1) {
  throw new Error('Yol bloğu bulunamadı!');
}

const cleanRoadsBlock = `const ANG_NS = 0, ANG_EW = Math.PI / 2;

function addRoad(cx, cz, width, length, angle) {
  const isEW = Math.abs(angle) > 0.1;
  const yBump = isEW ? 0.003 : 0;

  const sw = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 3.6, length),
    new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("sidewalk", 2, Math.round(length / 4)), roughness: 0.95 })
  );
  sw.rotation.x = -Math.PI / 2; sw.rotation.z = angle; sw.position.set(cx, 0.02 + yBump, cz); sw.receiveShadow = true; scene.add(sw);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("asphalt", 1.5, Math.round(length / 6)), normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.92 })
  );
  road.rotation.x = -Math.PI / 2; road.rotation.z = angle; road.position.set(cx, 0.036 + yBump, cz); road.receiveShadow = true; scene.add(road);

  // Kavşak içlerine taşmayan nizami kesik şerit çizgileri
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.82 });
  const dashGroup = new THREE.Group();
  const hubs = [[0,0],[56,0],[-56,0],[0,56],[0,-56],[56,56],[56,-56],[-56,56],[-56,-56]];
  for (let z = -length / 2 + 5; z < length / 2 - 5; z += 7) {
    const wx = cx + Math.sin(angle) * z;
    const wz = cz + Math.cos(angle) * z;
    if (hubs.some(([hx, hz]) => Math.hypot(wx - hx, wz - hz) < (hx === 0 && hz === 0 ? 11.5 : 7.5))) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.8), dashMat);
    d.rotation.x = -Math.PI / 2; d.position.set(0, 0.044 + yBump, z);
    dashGroup.add(d);
  }
  dashGroup.position.set(cx, 0, cz); dashGroup.rotation.y = angle; scene.add(dashGroup);

  mapRoads.push({ cx, cz, w: width, l: length, angle });
}

// Ana Bulvarlar (Kuzey-Güney & Doğu-Batı)
addRoad(0, 0, 9.6, 196, ANG_NS);
addRoad(0, 0, 9.6, 196, ANG_EW);

// 4 Düzenli Çevre Sokağı (Şehir Adaları)
addRoad(0, -56, 7.0, 188, ANG_EW);
addRoad(0, 56, 7.0, 188, ANG_EW);
addRoad(-56, 0, 7.0, 188, ANG_NS);
addRoad(56, 0, 7.0, 188, ANG_NS);

// Merkez Meydan Yaya Geçitleri (Zebra) & Rögar Kapakları
function addCrosswalk(cx, cz, angle, width = 8.4) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (let i = -3; i <= 3; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.6), mat);
    s.rotation.x = -Math.PI / 2; s.position.set(i * (width / 7), 0.048, 0);
    g.add(s);
  }
  g.position.set(cx, 0, cz); g.rotation.y = angle; scene.add(g);
}
addCrosswalk(0, 11.5, ANG_NS, 8.4);
addCrosswalk(0, -11.5, ANG_NS, 8.4);
addCrosswalk(11.5, 0, ANG_EW, 8.4);
addCrosswalk(-11.5, 0, ANG_EW, 8.4);

const manholeMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7, roughness: 0.4 });
[[0, 26], [0, -26], [26, 0], [-26, 0], [56, -26], [-56, 26]].forEach(([x, z]) => {
  const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 14), manholeMat);
  mh.position.set(x, 0.042, z); scene.add(mh);
});

`;

game = game.slice(0, roadStart) + cleanRoadsBlock + game.slice(roadEnd);

// 2. Mahalle Yerleşimi -> Düzenli Adalar, Park, Pazar, Çiftlik ve Nizami Park Edilmiş Araçlar
const layoutStart = game.indexOf('// Mahalle Yerleşimi');
const layoutEnd = game.indexOf('// --- GERÇEKÇİ 3D ANİMASYONLU KARAKTER YÜKLEYİCİ (player.glb) ---');
if (layoutStart === -1 || layoutEnd === -1) {
  throw new Error('Mahalle yerleşimi bloğu bulunamadı!');
}

const cleanLayoutBlock = `// Mahalle Yerleşimi (90° Düzenli Şehir Planı — Çakışmasız)

// --- 1. KUZEY-DOĞU ADASI (Kafe & Teknoloji Bölgesi) ---
addBuilding(18, -18, 12, 10, 0, 0xede7e3, 0x8e283b, 'Oguztech', 4.0);
addBuilding(38, -18, 14, 10, 0, 0xf3e5d8, 0xc84b31, 'Səda Cafe', 4.2);
addBuilding(18, -40, 12, 10, Math.PI, 0xf4ece1, 0x922b21, '', 3.9);
addBuilding(38, -40, 12, 10, Math.PI, 0xecf0f1, 0x7f8c8d, '', 3.9);

// --- 2. KUZEY-BATI ADASI (Sakin Konut & İç Avlu Bölgesi) ---
addBuilding(-18, -18, 12, 10, 0, 0xe8ecef, 0x9aa5b1, 'ÜÇ QOŞA', 3.8);
addBuilding(-38, -18, 12, 10, 0, 0xf7efe5, 0xb84a39, '', 3.9);
addBuilding(-18, -40, 12, 10, Math.PI, 0xf4ece1, 0xc0523d, '', 3.9);
addBuilding(-38, -40, 12, 10, Math.PI, 0xeef2f3, 0x7f8c8d, '', 3.9);

// --- 3. GÜNEY-DOĞU ADASI (Çarşı, Pazar & Depo Bölgesi) ---
addBuilding(20, 18, 14, 10, Math.PI, 0xf5e9e2, 0xd48c70, 'Yaxşıların Yeri', 4.1);
addBuilding(40, 18, 12, 10, Math.PI, 0xf4ece1, 0xd35400, '', 3.9);
addBuilding(40, 40, 12, 10, 0, 0xf5e6ca, 0xc0392b, '', 3.9);

// --- 4. GÜNEY-BATI ADASI (Stüdyo & Merkez Mahalle Parkı) ---
addBuilding(-18, 18, 13, 10, Math.PI, 0xedeae5, 0xa83e32, 'Retro Production', 3.9);
addBuilding(-38, 18, 12, 10, Math.PI, 0xf3e5d8, 0xb84a39, '', 3.9);
addBuilding(-38, 40, 12, 10, 0, 0xecf0f1, 0x85929e, '', 3.9);

// --- 5. DIŞ ÇEVRE KONUTLARI (Doğu ve Batı Caddelerine Dönük) ---
addBuilding(78, -18, 12, 10, -Math.PI / 2, 0xf5e6ca, 0xc0392b, '', 4.0);
addBuilding(78, 18, 12, 10, -Math.PI / 2, 0xeef2f3, 0x7f8c8d, '', 4.0);
addBuilding(-78, 20, 12, 10, Math.PI / 2, 0xfae5d3, 0xc84b31, '', 4.0);

// --- 6. BÜYÜK APARTMANLAR (big_building.glb) & KÖŞE VİLLALARI (house1.glb) ---
(function addStructuredOuterArchitecture() {
  const bigSpots = [
    [-28, -76, 0, 17],
    [28, -76, 0, 17],
    [-28, 76, Math.PI, 17],
    [28, 76, Math.PI, 17]
  ];
  bigSpots.forEach(([x, z, ang, size]) => {
    placeCustomGLB("big_building.glb", size, "maxXZ", x, z, ang, null);
    colliders.push({ cx: x, cz: z, hw: size * 0.45, hd: size * 0.45, angle: ang });
    mapHouses.push({ cx: x, cz: z, w: size * 0.85, d: size * 0.85, angle: ang, color: 0x7f1d1d });
  });

  const villaSpots = [
    [-78, -76, 0, 13],
    [78, -76, 0, 13],
    [-78, 76, Math.PI, 13],
    [78, 76, Math.PI, 13],
    [78, -38, -Math.PI / 2, 12.5],
    [78, 38, -Math.PI / 2, 12.5],
    [-78, 40, Math.PI / 2, 12.5]
  ];
  villaSpots.forEach(([x, z, ang, size]) => {
    placeCustomGLB("house1.glb", size, "maxXZ", x, z, ang, null);
    colliders.push({ cx: x, cz: z, hw: size * 0.44, hd: size * 0.44, angle: ang });
    mapHouses.push({ cx: x, cz: z, w: size * 0.85, d: size * 0.85, angle: ang, color: 0xb45309 });
  });
})();

// --- 7. NİZAMİ PARK EDİLMİŞ 13 ARAÇ (Kaldırım Kenarlarına Hizalı) ---
[
  [3.1, -24, 0xecf0f1, 0],
  [-3.1, -34, 0x1f2937, Math.PI],
  [3.1, 24, 0xdc2626, 0],
  [-3.1, 34, 0x2563eb, Math.PI],
  [26, 3.1, 0xf59e0b, Math.PI / 2],
  [-26, -3.1, 0x16a34a, -Math.PI / 2],
  [3.1, 74, 0x9333ea, 0],
  [-3.1, -74, 0xea580c, Math.PI],
  [74, 3.1, 0x0284c7, Math.PI / 2],
  [-74, -3.1, 0xdc2626, -Math.PI / 2],
  [28, -53.6, 0xfacc15, Math.PI / 2],
  [-28, 53.6, 0x475569, -Math.PI / 2],
  [53.6, 28, 0xec4899, 0]
].forEach(c => addCar(...c));

// --- 8. SOKAK LAMBALARI, BANKLAR, ÇÖP KUTULARI & YANGIN MUSLUKLARI ---
[
  [-7, -7], [7, -7], [-7, 7], [7, 7],
  [-7, -34], [7, -34], [-7, 34], [7, 34],
  [-34, -7], [34, -7], [-34, 7], [34, 7]
].forEach(([x, z]) => addStreetLamp(x, z));

[
  [7.6, -24, -Math.PI / 2], [-7.6, -24, Math.PI / 2],
  [7.6, 24, -Math.PI / 2], [-7.6, 24, Math.PI / 2],
  [-15, 31, 0], [-23, 31, 0], [-19, 44, Math.PI]
].forEach(([x, z, a]) => addBench(x, z, a));

[
  [7.2, -13], [-7.2, -13], [7.2, 13], [-7.2, 13],
  [30, -7.2], [-30, 7.2], [51, 14], [-51, -14]
].forEach(([x, z]) => addTrashCan(x, z));

[
  [7.2, -46], [-7.2, 46], [46, -7.2], [-46, 7.2]
].forEach(([x, z]) => addHydrant(x, z));

// --- 9. SAKLANMA OBJELERİ (Pazar Meydanı, Depo, Konteynerler, Çalılar & Kayalar) ---
function addDumpster(x, z, angle = 0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x1e4620, roughness: 0.7, metalness: 0.35, transparent: true, opacity: 0.92 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 1.8), mat);
  body.position.y = 0.75; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 1.9), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 }));
  lid.position.set(0, 1.58, -0.15); lid.rotation.x = -0.18; g.add(lid);
  g.position.set(x, 0, z); g.rotation.y = angle; scene.add(g);
  hideSpots.push({ x, z, radius: 1.9, group: g, phase: 0 });
}

function addCanopy(x, z, color = 0xe67e22) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 });
  [[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]].forEach(([px,pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), poleMat);
    p.position.set(px, 1.3, pz); p.castShadow = true; g.add(p);
  });
  const top = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 1.2, 4),
    new THREE.MeshStandardMaterial({ color, roughness: 0.8, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
  );
  top.position.y = 3.1; top.rotation.y = Math.PI / 4; top.castShadow = true; g.add(top);
  const drape = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 1.5, 3.3),
    new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  drape.position.y = 1.65; g.add(drape);
  g.position.set(x, 0, z); scene.add(g);
  hideSpots.push({ x, z, radius: 2.2, group: g, phase: 0 });
}

function addCrateStack(x, z, angle = 0) {
  const m = new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("wood", 1, 1), roughness: 0.85 });
  const b1 = addBox(x, z, 2.0, 1.6, 2.0, 0x8d5b3a, angle, true, m, 0);
  placePHModel("crate", 1.85, x, z, angle, b1);
}

// Güney-Doğu Pazar Meydanı (4 düzenli çadır) + Mahalle Parkı & Dış Çardaklar
[
  [15, 33, 0xe67e22], [24, 33, 0x2980b9],
  [15, 43, 0x16a085], [24, 43, 0xc0392b],
  [-14, 39, 0x27ae60], [-24, 39, 0xf39c12],
  [68, -64, 0x8e44ad], [-68, 64, 0xd35400]
].forEach(([x, z, c]) => addCanopy(x, z, c));

// Kargo Sandıkları (Pazar arkası & depolama köşeleri)
[
  [30, 32, 0], [30, 36, 0], [30, 42, 0],
  [48, -28, 0], [-48, -28, 0], [48, 28, 0],
  [66, -12, 0], [66, 12, 0], [-66, 12, 0], [-66, 32, 0]
].forEach(([x, z, a]) => addCrateStack(x, z, a));

// Çöp Konteynerleri (Bina arkaları ve yan sokak kenarları)
[
  [27, -25, 0], [27, -33, 0], [-27, -25, 0], [-27, -33, 0],
  [31, 24, 0], [-28, 24, 0], [12, -74, Math.PI / 2], [-12, 74, Math.PI / 2],
  [66, -26, Math.PI / 2], [66, 26, Math.PI / 2]
].forEach(([x, z, a]) => addDumpster(x, z, a));

// Düzenli Bahçe & Park Gizlenme Çalıları (Yol ve bina içi sıfır çakışma)
[
  // İç avlu & kaldırım kenarı bahçe çalıları
  [10, -29], [28, -29], [48, -14], [48, -44],
  [-10, -29], [-28, -29], [-48, -14], [-48, -44],
  [10, 29], [10, 47], [30, 47], [48, 29],
  [-10, 29], [-10, 47], [-28, 47], [-48, 29],
  // Merkez kavşak köşe peyzaj çalıları
  [10, -10], [-10, -10], [10, 10], [-10, 10],
  // Dış bulvar & çevre peyzaj çalıları
  [-14, -66], [14, -66], [-44, -66], [44, -66],
  [-14, 66], [14, 66], [-44, 66], [44, 66],
  [66, -46], [66, -32], [66, 32], [66, 46],
  [-66, -46], [-66, -12], [-66, 46], [-88, 30],
  [-66, -66], [66, -66], [-66, 66], [66, 66]
].forEach(([x, z]) => addBush(x, z, 2.0));

// Dış Sınır Kayalıkları (Harita kenar peyzajı)
[
  [-92, -46, 4.4], [-92, -32, 4.6], [-92, -16, 4.2],
  [92, -52, 4.5], [92, 52, 4.5],
  [-46, -92, 4.4], [46, -92, 4.4], [-46, 92, 4.4], [46, 92, 4.4],
  [-92, 62, 4.2], [92, -62, 4.2]
].forEach(([x, z, h]) => {
  placePHModel("rock", h, x, z, Math.random() * 6);
  colliders.push({ cx: x, cz: z, hw: h * 0.52, hd: h * 0.52, angle: 0 });
});

// --- 10. DÜZENLİ AĞAÇ HATTI (Klasik + 4 Yeni .glb Ağaç Modeli) ---
[
  // Güney-Batı Mahalle Parkı ağaçları
  [-12, 33], [-26, 33], [-19, 47],
  // Kuzey & Güney Avlu ağaçları
  [15, -29], [41, -29], [-15, -29], [-41, -29],
  // Doğu-Batı dış ağaçlandırma
  [90, -28], [90, 28], [-90, 12], [-90, 44]
].forEach(([x, z]) => addTree(x, z, 1.05));

(function addOrderedGLBTrees() {
  const _trees = ['tree.glb', 'tree2.glb', 'tree3.glb', 'tree4.glb'];
  const coords = [
    // Ana bulvar kenarı ağaç sırası
    [9.5, -30], [-9.5, -30], [9.5, -48], [-9.5, -48],
    [9.5, 48], [-9.5, 48], [9.5, -66], [-9.5, -66],
    [9.5, 66], [-9.5, 66],
    // Doğu-Batı ana cadde ağaç sırası
    [30, -9.5], [-30, -9.5], [48, -9.5], [-48, -9.5],
    [30, 9.5], [-30, 9.5], [48, 9.5], [-48, 9.5],
    // Dış köşe ve park kenarı ağaçları
    [-66, -86], [66, -86], [-66, 86], [66, 86],
    [-86, -46], [86, -10], [86, 10], [-66, -34]
  ];
  coords.forEach(([x, z], i) => {
    const sc = 0.92 + (i % 3) * 0.14;
    placeCustomGLB(_trees[i % _trees.length], 6.8 * sc, 'y', x, z, (i * 1.57) % (Math.PI * 2), null);
    colliders.push({ cx: x, cz: z, hw: 0.52, hd: 0.52, angle: 0 });
  });
})();

// --- 11. 4.500+ GERÇEK 3D OT KÜMESİ (InstancedMesh) ---
function addInstancedGrass() {
  const gc = document.createElement('canvas'); gc.width = 128; gc.height = 128;
  const gctx = gc.getContext('2d');
  gctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 22; i++) {
    const bx = 14 + Math.random() * 100;
    const h = 48 + Math.random() * 72;
    const lean = (Math.random() - 0.5) * 32;
    const grad = gctx.createLinearGradient(bx, 128, bx + lean, 128 - h);
    grad.addColorStop(0, '#5c6134');
    grad.addColorStop(0.6, '#7f8545');
    grad.addColorStop(1, '#b5a85c');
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
    envMapIntensity: 0.55,
    side: THREE.DoubleSide
  });

  const COUNT = 4500;
  const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, COUNT);
  inst.receiveShadow = false;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palette = [0xbdb47a, 0x9fa365, 0x8a9155, 0xc7b575, 0x7c854c];

  const isBlocked = (x, z) => {
    if (Math.hypot(x, z) < 11.5) return true;
    for (const r of mapRoads) {
      const dx = x - r.cx, dz = z - r.cz, cs = Math.cos(r.angle), sn = Math.sin(r.angle);
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      if (Math.abs(lx) < r.w / 2 + 2.3 && Math.abs(lz) < r.l / 2 + 1.0) return true;
    }
    for (const h of mapHouses) {
      const dx = x - h.cx, dz = z - h.cz, cs = Math.cos(h.angle), sn = Math.sin(h.angle);
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      if (Math.abs(lx) < h.w / 2 + 1.4 && Math.abs(lz) < h.d / 2 + 1.4) return true;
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
addInstancedGrass();

// --- 12. HAYVANLAR (Batı Merasında İnekler, Bahçe ve Parkta Köpekler) ---
(function addOrderedAnimals() {
  const cows = [
    [-74, -38, 0.5, 2.2],
    [-83, -30, -0.8, 2.2],
    [-73, -20, 1.4, 2.2],
    [-83, -14, -1.9, 2.2]
  ];
  const dogs = [
    [-19, 36, 0.4, 1.05],
    [28, -16, -0.7, 1.05],
    [-28, -16, 0.9, 1.05],
    [32, 16, 2.3, 1.05],
    [-68, 26, 1.5, 1.05],
    [68, -20, -1.5, 1.05]
  ];
  cows.forEach(([x, z, ang, h]) => {
    placeCustomGLB("cow.glb", h, "y", x, z, ang, null);
    colliders.push({ cx: x, cz: z, hw: 0.75, hd: 1.15, angle: ang });
  });
  dogs.forEach(([x, z, ang, h]) => {
    placeCustomGLB("dog.glb", h, "y", x, z, ang, null);
    colliders.push({ cx: x, cz: z, hw: 0.35, hd: 0.55, angle: ang });
  });
})();

`;

game = game.slice(0, layoutStart) + cleanLayoutBlock + game.slice(layoutEnd);
fs.writeFileSync('public/game.js', game);
console.log('✅ Harita 90° düzenli şehir planına geçirildi!');
