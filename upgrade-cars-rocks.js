const fs = require('fs');
let game = fs.readFileSync('public/game.js', 'utf8');

// 1. GERÇEKÇİ MODERN SEDAN ARABA MODELİ (ExtrudeGeometry + Eğimli Camlar + Alt Gölge)
const realisticCarFn = `function addCar(x, z, color, angle) {
  const g = new THREE.Group();

  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.14, metalness: 0.68, envMapIntensity: 1.1 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0b1320, roughness: 0.05, metalness: 0.92, envMapIntensity: 1.3 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.65, metalness: 0.25 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0.95 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.2, metalness: 0.88 });

  // Yuvarlatılmış aerodinamik gövde profili (Yan profilden Extrude)
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-2.25, 0.34);
  bodyShape.lineTo(2.22, 0.34);
  bodyShape.quadraticCurveTo(2.38, 0.42, 2.34, 0.72);  // Ön tampon + kaput ucu
  bodyShape.lineTo(1.22, 0.92);                        // Kaput eğimi
  bodyShape.lineTo(0.55, 1.52);                        // Eğimli ön cam
  bodyShape.lineTo(-0.88, 1.52);                       // Tavan
  bodyShape.lineTo(-1.58, 0.96);                       // Eğimli arka cam
  bodyShape.lineTo(-2.24, 0.88);                       // Bagaj
  bodyShape.quadraticCurveTo(-2.36, 0.62, -2.25, 0.34);

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.84,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.08,
    bevelSegments: 3
  });
  bodyGeo.translate(0, 0, -0.92);
  bodyGeo.rotateY(-Math.PI / 2); // Ön taraf +Z yönüne baksın

  const bodyMesh = new THREE.Mesh(bodyGeo, paint);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  g.add(bodyMesh);

  // Koyu cam kuşağı (Ön, arka ve yan camlar)
  const glassShape = new THREE.Shape();
  glassShape.moveTo(1.12, 0.96);
  glassShape.lineTo(0.52, 1.46);
  glassShape.lineTo(-0.85, 1.46);
  glassShape.lineTo(-1.46, 0.98);
  glassShape.closePath();

  const glassGeo = new THREE.ExtrudeGeometry(glassShape, { depth: 1.94, bevelEnabled: false });
  glassGeo.translate(0, 0, -0.97);
  glassGeo.rotateY(-Math.PI / 2);
  const glassMesh = new THREE.Mesh(glassGeo, glass);
  g.add(glassMesh);

  // Tavan sütunları (A/B/C direkleri hissi için ince tavan şeridi)
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 1.38), paint);
  roofCap.position.set(0, 1.59, -0.17);
  g.add(roofCap);

  // Alt marşpiyel ve ön/arka tampon difüzörleri
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.16, 4.42), trim);
  skirt.position.set(0, 0.32, 0);
  g.add(skirt);

  // Ön panjur (Izgara) + Krom çıta + Plaka
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 0.08), trim);
  grille.position.set(0, 0.56, 2.38);
  g.add(grille);
  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12), chrome);
  emblem.rotation.x = Math.PI / 2; emblem.position.set(0, 0.58, 2.42);
  g.add(emblem);
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  plateF.position.set(0, 0.38, 2.41); g.add(plateF);
  const plateR = plateF.clone(); plateR.position.set(0, 0.44, -2.35); g.add(plateR);

  // LED Farlar & Stoplar
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffe49e, emissiveIntensity: 0.75, roughness: 0.1 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.7, roughness: 0.15 });
  [-0.72, 0.72].forEach(hx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.12), hlMat);
    hl.position.set(hx, 0.66, 2.34); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.15, 0.1), tlMat);
    tl.position.set(hx, 0.72, -2.31); g.add(tl);
  });

  // Yan Aynalar & Kapı Kolları
  [-1.08, 1.08].forEach(mx => {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.22), paint);
    mir.position.set(mx, 1.02, 0.62); g.add(mir);
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.18), chrome);
    h1.position.set(mx * 0.96, 0.86, 0.15); g.add(h1);
    const h2 = h1.clone(); h2.position.z = -0.65; g.add(h2);
  });

  // 4 Detaylı Tekerlek (Lastik + Jant + Göbek)
  [[-0.98, 1.38], [0.98, 1.38], [-0.98, -1.35], [0.98, -1.35]].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 18), tireMat);
    tire.rotation.z = Math.PI / 2; tire.castShadow = true; wg.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 14), rimMat);
    rim.rotation.z = Math.PI / 2; wg.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.32, 10), trim);
    hub.rotation.z = Math.PI / 2; wg.add(hub);
    wg.position.set(wx, 0.38, wz);
    g.add(wg);
  });

  // Arabanın yere tam oturması için yumuşak alt temas gölgesi
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 4.9),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.048;
  g.add(shadowPlane);

  g.position.set(x, 0, z); g.rotation.y = angle; scene.add(g);
  colliders.push({ cx: x, cz: z, hw: 1.12, hd: 2.38, angle });
}`;

game = game.replace(
  /function addCar\(x, z, color, angle\) \{[\s\S]*?colliders\.push\(\{ cx: x, cz: z, hw: 1\.15, hd: 2\.3, angle \}\);\n\}/,
  realisticCarFn
);

// 2. SAKLANMA KAYALARINI 2.5 KAT BÜYÜT VE SAYISINI ARTIR
game = game.replace(
  /\/\/ Gerçekçi 3D Kayalar \(Siper\)[\s\S]*?\}\);/,
  `// Gerçekçi Dev 3D Kayalar (Büyük Saklanma Siperleri)
[
  [-40,-68,4.2],[-82,-12,4.8],[34,-62,4.4],[78,-12,4.6],[62,76,5.0],[-74,56,4.5],[16,82,3.9],[-14,84,4.3],
  [-22,-42,3.8],[44,-28,4.1],[32,18,3.9],[-32,26,4.2],[66,36,4.6],[-66,-34,4.4]
].forEach(([x,z,h]) => {
  placePHModel("rock", h, x, z, Math.random() * 6);
  colliders.push({ cx: x, cz: z, hw: h * 0.52, hd: h * 0.52, angle: 0 });
});`
);

fs.writeFileSync('public/game.js', game);
console.log('✅ Arabalar gerçekçi modern sedan oldu, saklanma kayaları büyütüldü!');
