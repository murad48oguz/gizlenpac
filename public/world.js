const parkedCars = [];
const staticMeshes = [], colorMatCache = {};
let grassInst = null, grassTotal = 0;
const colliders = [], fadeRoofs = [], hideSpots = [], mapRoads = [], mapHouses = [], streetLights = [], nightWindowMats = [], lampCones = [];

function addBox(cx, cz, w, h, d, color, angle = 0, hasCollision = true, matOverride = null, yOffset = 0) {
  const mat = matOverride || (colorMatCache[color] || (colorMatCache[color] = new THREE.MeshStandardMaterial({ color, roughness: 0.8 })));
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(cx, yOffset + h / 2, cz);
  mesh.rotation.y = angle; mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
  staticMeshes.push(mesh);
  if (hasCollision) colliders.push({ cx, cz, hw: w / 2, hd: d / 2, angle });
  return mesh;
}

const borderMat = new THREE.MeshStandardMaterial({ color: 0x8a949e, ...loadPolyHavenPBR("plaster", 24, 1), roughness: 0.95 });
addBox(0, -100, 204, 3.2, 1.8, 0x64748b, 0, true, borderMat);
addBox(0, 100, 204, 3.2, 1.8, 0x64748b, 0, true, borderMat);
addBox(-100, 0, 1.8, 3.2, 204, 0x64748b, 0, true, borderMat);
addBox(100, 0, 1.8, 3.2, 204, 0x64748b, 0, true, borderMat);

const ANG_NS = 0, ANG_EW = Math.PI / 2;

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

const intersection = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.8, 0.08, 32), new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("asphalt", 3, 3), roughness: 0.92 }));
intersection.position.y = 0.04; intersection.receiveShadow = true; scene.add(intersection);

const sobeRing = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.2, 40), new THREE.MeshBasicMaterial({ color: 0xffd700, side: THREE.DoubleSide }));
sobeRing.rotation.x = -Math.PI / 2; sobeRing.position.y = 0.1; scene.add(sobeRing);

const sobeBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 5.4, 16), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xffae00, emissiveIntensity: 0.6 }));
sobeBeacon.position.y = 2.7; sobeBeacon.castShadow = true; scene.add(sobeBeacon);

const sobeCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00bbf9, emissiveIntensity: 0.9 }));
sobeCrystal.position.y = 6.7; scene.add(sobeCrystal);

// Kural 2: Saklanma aşamasında Sobe 12m pusu yasağı çemberi
const noCampRing = new THREE.Mesh(
  new THREE.RingGeometry(11.6, 12.15, 48),
  new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
);
noCampRing.rotation.x = -Math.PI / 2;
noCampRing.position.y = 0.09;
noCampRing.visible = false;
scene.add(noCampRing);

// Kural 4: Yukarıdan görünümde 110° Görüş Konisi göstergesi
const coneGeo = new THREE.CircleGeometry(24, 28, -Math.PI / 2 - (55 * Math.PI / 180), 110 * Math.PI / 180);
coneGeo.rotateX(-Math.PI / 2);
const visionConeMesh = new THREE.Mesh(
  coneGeo,
  new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
);
visionConeMesh.position.y = 0.09;
visionConeMesh.visible = false;
scene.add(visionConeMesh);

function createSignSprite(text, bg = 'rgba(15,23,42,0.88)', fg = '#ffd700') {
  const c = document.createElement('canvas'); c.width = 384; c.height = 84;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(12, 12, 360, 60, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = 'bold 30px ' + FONT_STACK; ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.fillText(text, 192, 52);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
  sp.scale.set(6.8, 1.5, 1); return sp;
}

// Tüm binalar tarafından paylaşılan materyaller (her binada yeniden üretilmez)
const bldShared = {
  frame: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }),
  door: new THREE.MeshStandardMaterial({ color: 0x8b6248, ...loadPolyHavenPBR("wood", 1, 1), roughness: 0.8 }),
  handle: new THREE.MeshStandardMaterial({ color: 0xc5a66b, metalness: 0.82, roughness: 0.25 }),
  sill: new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: 0.88 }),
  shutter: new THREE.MeshStandardMaterial({ color: 0x596b70, roughness: 0.78 }),
  reflBar: new THREE.MeshStandardMaterial({ color: 0xb9d2dc, metalness: 0.25, roughness: 0.22 }),
  fascia: new THREE.MeshStandardMaterial({ color: 0x5b4638, roughness: 0.88 }),
  gutter: new THREE.MeshStandardMaterial({ color: 0x555b60, metalness: 0.45, roughness: 0.5 }),
  chimney: new THREE.MeshStandardMaterial({ color: 0x8b493d, roughness: 0.92 }),
  chimneyCap: new THREE.MeshStandardMaterial({ color: 0x4b4541, roughness: 0.9 }),
  floor: new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("wood", 3, 3), roughness: 0.88 })
};

function addBuilding(cx, cz, w, d, angle, wallColor, roofColor, label = '', height = 3.9) {
  const t = 0.55, doorW = 2.8, cos = Math.cos(angle), sin = Math.sin(angle);
  const toW = (lx, lz) => ({ x: cx + lx * cos + lz * sin, z: cz - lx * sin + lz * cos });
  const wMat = new THREE.MeshStandardMaterial({ color: wallColor, ...loadPolyHavenPBR("plaster", 2, 1), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.94 });
  const isLitHouse = Math.random() < 0.72;
  const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.08, metalness: 0.9, emissive: 0xffb347, emissiveIntensity: 0 });
  if (isLitHouse) nightWindowMats.push(winGlassMat);
  const frameMat = bldShared.frame;

  let p = toW(0, -d / 2); addBox(p.x, p.z, w, height, t, wallColor, angle, true, wMat);
  p = toW(-w / 2, 0); addBox(p.x, p.z, t, height, d, wallColor, angle, true, wMat);
  p = toW(w / 2, 0); addBox(p.x, p.z, t, height, d, wallColor, angle, true, wMat);
  const segW = Math.max(0.8, (w - doorW) / 2);
  p = toW(-w / 2 + segW / 2, d / 2); addBox(p.x, p.z, segW, height, t, wallColor, angle, true, wMat);
  p = toW(w / 2 - segW / 2, d / 2); addBox(p.x, p.z, segW, height, t, wallColor, angle, true, wMat);
  p = toW(0, d / 2); addBox(p.x, p.z, doorW + 0.4, 0.72, t + 0.08, 0x4b5563, angle, false, null, height - 0.72);
  const doorMat = bldShared.door;
  p = toW(0, d / 2 + 0.06); addBox(p.x, p.z, 1.45, 2.45, 0.16, 0x563b2d, angle, false, doorMat, 0);
  const handle = toW(0.48, d / 2 + 0.16); addBox(handle.x, handle.z, 0.07, 0.12, 0.06, 0xc5a66b, angle, false, bldShared.handle, 1.1);
  p = toW(0, d / 2 + 0.55); addBox(p.x, p.z, doorW + 0.6, 0.16, 0.9, 0x94a3b8, angle, false);

  const sillMat = bldShared.sill;
  const shutterMat = bldShared.shutter;
  const addWin = (lx, lz, ww, wd) => {
    const wp = toW(lx, lz);
    // Recessed dark frame and reflective glass
    addBox(wp.x, wp.z, ww + 0.28, 1.52, wd + 0.12, 0x263541, angle, false, frameMat, 1.28);
    addBox(wp.x, wp.z, ww, 1.24, wd + 0.17, 0x7894a4, angle, false, winGlassMat, 1.42);
    // Window mullions and stone sill
    addBox(wp.x, wp.z, Math.max(0.07, ww * 0.055), 1.22, wd + 0.2, 0x263541, angle, false, frameMat, 1.43);
    addBox(wp.x, wp.z, ww + 0.48, 0.13, wd + 0.34, 0xd8d2c8, angle, false, sillMat, 1.18);
    addBox(wp.x, wp.z, ww + 0.34, 0.09, wd + 0.22, 0xe9e4dc, angle, false, sillMat, 2.67);
    // Subtle horizontal reflection bar
    addBox(wp.x, wp.z, ww * 0.9, 0.045, wd + 0.19, 0xb9d2dc, angle, false, bldShared.reflBar, 1.98);
    if (ww > 1.0 && wd < 0.8) {
      const sh = toW(lx - ww * 0.62, lz);
      addBox(sh.x, sh.z, ww * 0.16, 1.42, wd + 0.1, 0x596b70, angle, false, shutterMat, 1.32);
      const sh2 = toW(lx + ww * 0.62, lz);
      addBox(sh2.x, sh2.z, ww * 0.16, 1.42, wd + 0.1, 0x596b70, angle, false, shutterMat, 1.32);
    }
  };
  addWin(-w / 2 + segW / 2, d / 2, Math.min(1.6, segW * 0.65), t);
  addWin(w / 2 - segW / 2, d / 2, Math.min(1.6, segW * 0.65), t);
  addWin(-w / 2, 0, t, Math.min(2.2, d * 0.35));
  addWin(w / 2, 0, t, Math.min(2.2, d * 0.35));

  const acP = toW(w / 2 + 0.38, -d * 0.28);
  addBox(acP.x, acP.z, 0.45, 0.65, 0.9, 0xe2e8f0, angle, false, null, 2.3);

  if (label) {
    const tp = toW(0, d / 2 + 1.15);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 0.18, 2.1), new THREE.MeshStandardMaterial({ color: roofColor, map: awningStripeTex, roughness: 0.72 }));
    awning.position.set(tp.x, height - 0.52, tp.z); awning.rotation.y = angle; awning.castShadow = true; scene.add(awning);
    const mt = toW(-w * 0.28, d / 2 + 2.2); addBox(mt.x, mt.z, 1.2, 0.8, 1.2, 0x8d5b3a, angle, true, null, 0);
  }

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, d - 0.4), bldShared.floor);
  floor.rotation.x = -Math.PI / 2; floor.rotation.z = angle; floor.position.set(cx, 0.05, cz); floor.receiveShadow = true; scene.add(floor);
  p = toW(-w * 0.25, -d * 0.22); addBox(p.x, p.z, 2.0, 1.8, 1.3, 0x5d4037, angle, true);

  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, ...loadPolyHavenPBR("roof", 3, 2), normalScale: new THREE.Vector2(0.9, 0.9), transparent: true, opacity: 1.0, roughness: 0.85 });
  const rg = new THREE.Group();
  // Two sloped roof planes create a recognizable residential gable silhouette
  const roofSlope = 0.48;
  const roofA = new THREE.Mesh(new THREE.BoxGeometry(w + 1.15, 0.24, d * 0.58 + 0.45), roofMat);
  roofA.position.set(0, height + 0.82, -d * 0.235); roofA.rotation.x = -roofSlope; roofA.castShadow = true; roofA.receiveShadow = true; rg.add(roofA);
  const roofB = new THREE.Mesh(new THREE.BoxGeometry(w + 1.15, 0.24, d * 0.58 + 0.45), roofMat);
  roofB.position.set(0, height + 0.82, d * 0.235); roofB.rotation.x = roofSlope; roofB.castShadow = true; roofB.receiveShadow = true; rg.add(roofB);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + 1.22, 0.18, 0.22), roofMat); ridge.position.y = height + 1.52; ridge.castShadow = true; rg.add(ridge);
  const fasciaMat = bldShared.fascia;
  [-1, 1].forEach(side => {
    const gutter = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, w + 1.3, 8), bldShared.gutter);
    gutter.rotation.z = Math.PI / 2; gutter.position.set(0, height + 0.28, side * (d * 0.51)); rg.add(gutter);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 1.18, 0.22, 0.12), fasciaMat); fascia.position.set(0, height + 0.22, side * (d * 0.51)); rg.add(fascia);
  });
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.45, 0.72), bldShared.chimney);
  chimney.position.set(w * 0.22, height + 1.62, -d * 0.18); chimney.castShadow = true; rg.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.92), bldShared.chimneyCap);
  chimneyCap.position.set(w * 0.22, height + 2.4, -d * 0.18); rg.add(chimneyCap);
  rg.position.set(cx, 0, cz); rg.rotation.y = angle; scene.add(rg);

  if (label) { const sign = createSignSprite(label); sign.position.set(cx, height + 3.2, cz); scene.add(sign); }
  fadeRoofs.push({ cx, cz, hw: w / 2, hd: d / 2, angle, roofMat });
  mapHouses.push({ cx, cz, w, d, angle, color: roofColor });
}

function addTree(x, z, sc = 1) {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0x594033, roughness: 0.98, bumpMap: microBumpTex, bumpScale: 0.08 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * sc, 0.38 * sc, 3.0 * sc, 10), bark);
  trunk.position.y = 1.5 * sc; trunk.castShadow = true; g.add(trunk);
  const branchMat = bark;
  [[-0.55,2.7,0.15],[0.55,2.8,-0.1],[-0.2,3.25,0.45]].forEach(([bx,by,bz]) => {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.08*sc,0.14*sc,1.55*sc,7), branchMat);
    branch.position.set(bx*sc,by*sc,bz*sc); branch.rotation.z = bx * 0.55; branch.rotation.x = bz * 0.35; branch.castShadow = true; g.add(branch);
  });
  const leafMats = [0x5c7542, 0x4e6638, 0x6b8049, 0x465c32, 0x76854d].map(c => new THREE.MeshStandardMaterial({ color: c, map: foliageTex, roughness: 0.96, envMapIntensity: 0.48, bumpMap: microBumpTex, bumpScale: 0.06 }));
  const clusters = [
    [0,4.0,0,1.75],[-1.0,3.75,0.15,1.25],[0.95,3.8,-0.15,1.35],[0.25,4.85,0.45,1.3],[-0.35,4.75,-0.8,1.15],[0.95,4.55,0.8,1.0],[-1.0,4.55,-0.65,1.0]
  ];
  clusters.forEach(([lx,ly,lz,r],i) => {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r*sc, 1), leafMats[i%leafMats.length]);
    crown.position.set(lx*sc,ly*sc,lz*sc); crown.scale.set(1.0,0.88,1.08); crown.rotation.set(i*0.17,i*0.73,i*0.11); crown.castShadow = true; crown.receiveShadow = true; g.add(crown);
  });
  g.position.set(x, 0, z); scene.add(g);
  // Eski ağaçlar görünür kalır
  colliders.push({ cx: x, cz: z, hw: 0.48, hd: 0.48, angle: 0 });
}

function addBush(x, z, r = 2.0) {
  const g = new THREE.Group();
  const cols = [0x4c6636, 0x58733e, 0x637a43, 0x42592f, 0x6f8249];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const rr = i === 0 ? r * 0.46 : r * (0.34 + Math.random() * 0.18);
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 1), new THREE.MeshStandardMaterial({ color: cols[i%cols.length], map: foliageTex, roughness: 0.96, envMapIntensity: 0.48, bumpMap: microBumpTex, bumpScale: 0.06 }));
    leaf.position.set(i===0?0:Math.cos(a)*r*0.48, rr*0.58 + Math.random()*0.22, i===0?0:Math.sin(a)*r*0.48);
    leaf.scale.set(1.0,0.78+Math.random()*0.25,1.0); leaf.rotation.set(Math.random(),Math.random()*6,Math.random()); leaf.castShadow = true; g.add(leaf);
  }
  g.position.set(x, 0, z); scene.add(g);
  placeCustomGLB('bush.glb', r * 1.15, 'y', x, z, Math.random() * Math.PI * 2, g);
  hideSpots.push({ x, z, radius: r, group: g, phase: Math.random() * 6 });
}

function addCar(x, z, color, angle) {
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
  const _cars = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb', 'car5.glb'];
  window._ci = window._ci || 0;
  const _mIdx = window._ci++ % _cars.length;
  placeCustomGLB(_cars[_mIdx], _cars[_mIdx] === 'car5.glb' ? 7.2 : 4.8, 'maxXZ', x, z, angle, g);
  const _colRef = { cx: x, cz: z, hw: 1.12, hd: 2.38, angle };
  colliders.push(_colRef);
  parkedCars.push({ x, z, rotY: angle, modelIdx: _mIdx, mesh: g, col: _colRef, hidden: false });
}

function addBench(x, z, angle) {
  const g = new THREE.Group();
  const wm = new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("wood", 1, 1), roughness: 0.85 });
  const mm = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.6 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.65), wm); seat.position.y = 0.5; seat.castShadow = true; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.1), wm); back.position.set(0, 0.85, -0.28); back.castShadow = true; g.add(back);
  [-0.9, 0.9].forEach(lx => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.55), mm); leg.position.set(lx, 0.25, 0); g.add(leg); });
  g.position.set(x, 0, z); g.rotation.y = angle; scene.add(g);
  placePHModel("bench", 0.95, x, z, angle, g);
  colliders.push({ cx: x, cz: z, hw: 1.1, hd: 0.4, angle, noSight: true });
}

function addTrashCan(x, z) {
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.95, 10), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.6 }));
  can.position.set(x, 0.48, z); can.castShadow = true; scene.add(can);
  placePHModel("barrel", 1.05, x, z, Math.random() * 6, can);
  colliders.push({ cx: x, cz: z, hw: 0.38, hd: 0.38, angle: 0 });
}

function addHydrant(x, z) {
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.8, 10), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
  h.position.set(x, 0.4, z); h.castShadow = true; scene.add(h);
  colliders.push({ cx: x, cz: z, hw: 0.25, hd: 0.25, angle: 0 });
}

function addStreetLamp(x, z) {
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
}

// Mahalle Yerleşimi (90° Düzenli Şehir Planı — Çakışmasız)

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
  b1.userData.noMerge = true; // model yüklenince gizlenebilir, birleştirme dışında kalsın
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

// --- STATİK MESH BİRLEŞTİRME: aynı materyali paylaşan kutular tek draw call'a iner ---
function mergeStaticMeshes() {
  const BGU = THREE.BufferGeometryUtils;
  if (!BGU || !BGU.mergeBufferGeometries) { console.warn('BufferGeometryUtils yok, birleştirme atlandı.'); return; }
  const groups = new Map();
  for (const m of staticMeshes) {
    if (m.userData.noMerge) continue;
    if (!groups.has(m.material)) groups.set(m.material, []);
    groups.get(m.material).push(m);
  }
  let before = 0, after = 0;
  groups.forEach((meshes, mat) => {
    const geos = meshes.map(m => { m.updateMatrix(); const g = m.geometry.clone(); g.applyMatrix4(m.matrix); return g; });
    const merged = BGU.mergeBufferGeometries(geos, false);
    geos.forEach(g => g.dispose());
    if (!merged) return;
    const mm = new THREE.Mesh(merged, mat);
    mm.castShadow = true; mm.receiveShadow = true;
    scene.add(mm);
    meshes.forEach(m => { scene.remove(m); m.geometry.dispose(); });
    before += meshes.length; after++;
  });
  staticMeshes.length = 0;
  console.log('Statik mesh birleştirme:', before, '→', after);
}
mergeStaticMeshes();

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
  grassInst = inst; grassTotal = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  scene.add(inst);
}
addInstancedGrass();

// --- 12. CANLI HAYVANLAR (Batı Merasında Otlayan İnekler, Bahçe ve Parkta Koşan Köpekler) ---
const liveAnimals = [];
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
    const col = { cx: x, cz: z, hw: 0.75, hd: 1.15, angle: ang };
    colliders.push(col);
    const entry = {
      type: 'cow', mesh: null, col,
      homeX: x, homeZ: z, x, z, rotY: ang,
      tx: x, tz: z, minX: -87, maxX: -67, minZ: -43, maxZ: -11,
      radius: 6.5, speed: 0.95, wait: 1 + Math.random() * 4, phase: Math.random() * 6
    };
    liveAnimals.push(entry);
    placeCustomGLB("cow.glb", h, "y", x, z, ang, null, (clone) => { entry.mesh = clone; });
  });
  dogs.forEach(([x, z, ang, h]) => {
    const col = { cx: x, cz: z, hw: 0.35, hd: 0.55, angle: ang };
    colliders.push(col);
    const entry = {
      type: 'dog', mesh: null, col,
      homeX: x, homeZ: z, x, z, rotY: ang,
      tx: x, tz: z, minX: x - 4.2, maxX: x + 4.2, minZ: z - 4.2, maxZ: z + 4.2,
      radius: 4.0, speed: 2.35, wait: 0.5 + Math.random() * 2.5, phase: Math.random() * 6
    };
    liveAnimals.push(entry);
    placeCustomGLB("dog.glb", h, "y", x, z, ang, null, (clone) => { entry.mesh = clone; });
  });
})();

function updateLiveAnimals(dt, now) {
  for (const a of liveAnimals) {
    if (!a.mesh) continue;
    if (a.wait > 0) {
      a.wait -= dt;
      if (a.type === 'cow') {
        // Otlarken hafif baş eğme/nefes animasyonu
        a.mesh.rotation.x = Math.sin(now * 0.002 + a.phase) * 0.06 + 0.05;
        a.mesh.position.y = 0;
      } else {
        a.mesh.rotation.x *= 0.85;
        a.mesh.position.y = Math.abs(Math.sin(now * 0.004 + a.phase)) * 0.03;
      }
      if (a.wait <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 1.4 + Math.random() * a.radius;
        a.tx = Math.max(a.minX, Math.min(a.maxX, a.homeX + Math.cos(ang) * dist));
        a.tz = Math.max(a.minZ, Math.min(a.maxZ, a.homeZ + Math.sin(ang) * dist));
      }
    } else {
      const dx = a.tx - a.x, dz = a.tz - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.25) {
        a.wait = a.type === 'cow' ? (2.5 + Math.random() * 5.0) : (1.2 + Math.random() * 3.0);
        continue;
      }
      const step = Math.min(dist, a.speed * dt);
      a.x += (dx / dist) * step;
      a.z += (dz / dist) * step;
      const targetRot = Math.atan2(dx, dz);
      let diff = targetRot - a.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      a.rotY += diff * Math.min(1, 5.5 * dt);

      a.mesh.position.x = a.x;
      a.mesh.position.z = a.z;
      a.mesh.rotation.y = a.rotY;
      a.mesh.rotation.x *= 0.85;
      a.mesh.position.y = a.type === 'dog'
        ? Math.abs(Math.sin(now * 0.015 + a.phase)) * 0.14
        : Math.abs(Math.sin(now * 0.007 + a.phase)) * 0.04;

      a.col.cx = a.x;
      a.col.cz = a.z;
      a.col.angle = a.rotY;
    }
  }
}

