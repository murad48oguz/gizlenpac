const parkedCars = [];
const staticMeshes = [], colorMatCache = {};
let grassInst = null, grassTotal = 0;
const colliders = [], jumpSurfaces = [], fadeRoofs = [], hideSpots = [], mapRoads = [], mapHouses = [], streetLights = [], nightWindowMats = [], lampCones = [];

function addBox(cx, cz, w, h, d, color, angle = 0, hasCollision = true, matOverride = null, yOffset = 0, extraCol = null) {
  const mat = matOverride || (colorMatCache[color] || (colorMatCache[color] = new THREE.MeshStandardMaterial({ color, roughness: 0.8 })));
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(cx, yOffset + h / 2, cz);
  mesh.rotation.y = angle; mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
  staticMeshes.push(mesh);
  if (hasCollision) colliders.push(Object.assign({ cx, cz, hw: w / 2, hd: d / 2, angle, topY: yOffset + h }, extraCol || {}));
  return mesh;
}

// Kompakt 116x116m Sınır Duvarları (±58)
const borderMat = new THREE.MeshStandardMaterial({ color: 0x8a949e, ...loadPolyHavenPBR("plaster", 16, 1), roughness: 0.95 });
addBox(0, -58, 118, 3.2, 1.8, 0x64748b, 0, true, borderMat, 0, { noClimb: true });
addBox(0, 58, 118, 3.2, 1.8, 0x64748b, 0, true, borderMat, 0, { noClimb: true });
addBox(-58, 0, 1.8, 3.2, 118, 0x64748b, 0, true, borderMat, 0, { noClimb: true });
addBox(58, 0, 1.8, 3.2, 118, 0x64748b, 0, true, borderMat, 0, { noClimb: true });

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

  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.82 });
  const dashGroup = new THREE.Group();
  const hubs = [[0,0],[44,0],[-44,0],[0,44],[0,-44],[44,44],[44,-44],[-44,44],[-44,-44]];
  for (let z = -length / 2 + 4; z < length / 2 - 4; z += 6.5) {
    const wx = cx + Math.sin(angle) * z;
    const wz = cz + Math.cos(angle) * z;
    if (hubs.some(([hx, hz]) => Math.hypot(wx - hx, wz - hz) < (hx === 0 && hz === 0 ? 10.5 : 6.8))) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.5), dashMat);
    d.rotation.x = -Math.PI / 2; d.position.set(0, 0.044 + yBump, z);
    dashGroup.add(d);
  }
  dashGroup.position.set(cx, 0, cz); dashGroup.rotation.y = angle; scene.add(dashGroup);

  mapRoads.push({ cx, cz, w: width, l: length, angle });
}

// Ana Bulvarlar & Kompakt Çevre Sokakları
addRoad(0, 0, 8.4, 114, ANG_NS);
addRoad(0, 0, 8.4, 114, ANG_EW);
addRoad(0, -44, 5.6, 112, ANG_EW);
addRoad(0, 44, 5.6, 112, ANG_EW);
addRoad(-44, 0, 5.6, 112, ANG_NS);
addRoad(44, 0, 5.6, 112, ANG_NS);

// Merkez Meydan Yaya Geçitleri & Rögar Kapakları
function addCrosswalk(cx, cz, angle, width = 7.6) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (let i = -3; i <= 3; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.3), mat);
    s.rotation.x = -Math.PI / 2; s.position.set(i * (width / 7), 0.048, 0);
    g.add(s);
  }
  g.position.set(cx, 0, cz); g.rotation.y = angle; scene.add(g);
}
addCrosswalk(0, 10.0, ANG_NS, 7.6);
addCrosswalk(0, -10.0, ANG_NS, 7.6);
addCrosswalk(10.0, 0, ANG_EW, 7.6);
addCrosswalk(-10.0, 0, ANG_EW, 7.6);

const manholeMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7, roughness: 0.4 });
[[0, 22], [0, -22], [22, 0], [-22, 0]].forEach(([x, z]) => {
  const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 14), manholeMat);
  mh.position.set(x, 0.042, z); scene.add(mh);
});

const intersection = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.0, 0.08, 32), new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("asphalt", 3, 3), roughness: 0.92 }));
intersection.position.y = 0.04; intersection.receiveShadow = true; scene.add(intersection);

const sobeRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.0, 40), new THREE.MeshBasicMaterial({ color: 0xffd700, side: THREE.DoubleSide }));
sobeRing.rotation.x = -Math.PI / 2; sobeRing.position.y = 0.1; scene.add(sobeRing);

const sobeBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 5.4, 16), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xffae00, emissiveIntensity: 0.6 }));
sobeBeacon.position.y = 2.7; sobeBeacon.castShadow = true; scene.add(sobeBeacon);

const sobeCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00bbf9, emissiveIntensity: 0.9 }));
sobeCrystal.position.y = 6.7; scene.add(sobeCrystal);

// Saklanma aşamasında Sobe 10.5m pusu yasağı çemberi
const noCampRing = new THREE.Mesh(
  new THREE.RingGeometry(10.0, 10.55, 48),
  new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
);
noCampRing.rotation.x = -Math.PI / 2;
noCampRing.position.y = 0.09;
noCampRing.visible = false;
scene.add(noCampRing);

// Yukarıdan görünümde 110° Görüş Konisi göstergesi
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
  sp.scale.set(6.2, 1.35, 1); return sp;
}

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
  const t = 0.55, doorW = 2.6, cos = Math.cos(angle), sin = Math.sin(angle);
  const toW = (lx, lz) => ({ x: cx + lx * cos + lz * sin, z: cz - lx * sin + lz * cos });
  const wMat = new THREE.MeshStandardMaterial({ color: wallColor, ...loadPolyHavenPBR("plaster", 2, 1), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.94 });
  const isLitHouse = Math.random() < 0.72;
  const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.08, metalness: 0.9, emissive: 0xffb347, emissiveIntensity: 0 });
  if (isLitHouse) nightWindowMats.push(winGlassMat);
  const frameMat = bldShared.frame;

  let p = toW(0, -d / 2); addBox(p.x, p.z, w, height, t, wallColor, angle, true, wMat, 0, { noClimb: true });
  p = toW(-w / 2, 0); addBox(p.x, p.z, t, height, d, wallColor, angle, true, wMat, 0, { noClimb: true });
  p = toW(w / 2, 0); addBox(p.x, p.z, t, height, d, wallColor, angle, true, wMat, 0, { noClimb: true });
  const segW = Math.max(0.8, (w - doorW) / 2);
  p = toW(-w / 2 + segW / 2, d / 2); addBox(p.x, p.z, segW, height, t, wallColor, angle, true, wMat, 0, { noClimb: true });
  p = toW(w / 2 - segW / 2, d / 2); addBox(p.x, p.z, segW, height, t, wallColor, angle, true, wMat, 0, { noClimb: true });
  p = toW(0, d / 2); addBox(p.x, p.z, doorW + 0.4, 0.72, t + 0.08, 0x4b5563, angle, false, null, height - 0.72);
  p = toW(0, d / 2 + 0.06); addBox(p.x, p.z, 1.45, 2.45, 0.16, 0x563b2d, angle, false, bldShared.door, 0);
  const handle = toW(0.48, d / 2 + 0.16); addBox(handle.x, handle.z, 0.07, 0.12, 0.06, 0xc5a66b, angle, false, bldShared.handle, 1.1);
  p = toW(0, d / 2 + 0.55); addBox(p.x, p.z, doorW + 0.6, 0.16, 0.9, 0x94a3b8, angle, false);

  const addWin = (lx, lz, ww, wd) => {
    const wp = toW(lx, lz);
    addBox(wp.x, wp.z, ww + 0.28, 1.52, wd + 0.12, 0x263541, angle, false, frameMat, 1.28);
    addBox(wp.x, wp.z, ww, 1.24, wd + 0.17, 0x7894a4, angle, false, winGlassMat, 1.42);
    addBox(wp.x, wp.z, Math.max(0.07, ww * 0.055), 1.22, wd + 0.2, 0x263541, angle, false, frameMat, 1.43);
    addBox(wp.x, wp.z, ww + 0.48, 0.13, wd + 0.34, 0xd8d2c8, angle, false, bldShared.sill, 1.18);
    addBox(wp.x, wp.z, ww + 0.34, 0.09, wd + 0.22, 0xe9e4dc, angle, false, bldShared.sill, 2.67);
    addBox(wp.x, wp.z, ww * 0.9, 0.045, wd + 0.19, 0xb9d2dc, angle, false, bldShared.reflBar, 1.98);
    if (ww > 1.0 && wd < 0.8) {
      const sh = toW(lx - ww * 0.62, lz);
      addBox(sh.x, sh.z, ww * 0.16, 1.42, wd + 0.1, 0x596b70, angle, false, bldShared.shutter, 1.32);
      const sh2 = toW(lx + ww * 0.62, lz);
      addBox(sh2.x, sh2.z, ww * 0.16, 1.42, wd + 0.1, 0x596b70, angle, false, bldShared.shutter, 1.32);
    }
  };
  addWin(-w / 2 + segW / 2, d / 2, Math.min(1.5, segW * 0.65), t);
  addWin(w / 2 - segW / 2, d / 2, Math.min(1.5, segW * 0.65), t);
  addWin(-w / 2, 0, t, Math.min(2.0, d * 0.35));
  addWin(w / 2, 0, t, Math.min(2.0, d * 0.35));

  const acP = toW(w / 2 + 0.38, -d * 0.28);
  addBox(acP.x, acP.z, 0.45, 0.65, 0.9, 0xe2e8f0, angle, false, null, 2.3);

  if (label) {
    const tp = toW(0, d / 2 + 1.15);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 0.18, 2.0), new THREE.MeshStandardMaterial({ color: roofColor, map: awningStripeTex, roughness: 0.72 }));
    awning.position.set(tp.x, height - 0.52, tp.z); awning.rotation.y = angle; awning.castShadow = true; scene.add(awning);
  }

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, d - 0.4), bldShared.floor);
  floor.rotation.x = -Math.PI / 2; floor.rotation.z = angle; floor.position.set(cx, 0.05, cz); floor.receiveShadow = true; scene.add(floor);
  // Ev içi saklanma dolabı/masa
  p = toW(-w * 0.24, -d * 0.2); addBox(p.x, p.z, 1.8, 1.7, 1.2, 0x5d4037, angle, true);

  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, ...loadPolyHavenPBR("roof", 3, 2), normalScale: new THREE.Vector2(0.9, 0.9), transparent: true, opacity: 1.0, roughness: 0.85 });
  const rg = new THREE.Group();
  const roofSlope = 0.48;
  const roofA = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.24, d * 0.58 + 0.42), roofMat);
  roofA.position.set(0, height + 0.76, -d * 0.235); roofA.rotation.x = -roofSlope; roofA.castShadow = true; roofA.receiveShadow = true; rg.add(roofA);
  const roofB = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.24, d * 0.58 + 0.42), roofMat);
  roofB.position.set(0, height + 0.76, d * 0.235); roofB.rotation.x = roofSlope; roofB.castShadow = true; roofB.receiveShadow = true; rg.add(roofB);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + 1.16, 0.18, 0.22), roofMat); ridge.position.y = height + 1.44; ridge.castShadow = true; rg.add(ridge);
  [-1, 1].forEach(side => {
    const gutter = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, w + 1.2, 8), bldShared.gutter);
    gutter.rotation.z = Math.PI / 2; gutter.position.set(0, height + 0.24, side * (d * 0.51)); rg.add(gutter);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 1.12, 0.22, 0.12), bldShared.fascia); fascia.position.set(0, height + 0.18, side * (d * 0.51)); rg.add(fascia);
  });
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.7), bldShared.chimney);
  chimney.position.set(w * 0.22, height + 1.54, -d * 0.18); chimney.castShadow = true; rg.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.88), bldShared.chimneyCap);
  chimneyCap.position.set(w * 0.22, height + 2.3, -d * 0.18); rg.add(chimneyCap);
  rg.position.set(cx, 0, cz); rg.rotation.y = angle; scene.add(rg);

  if (label) { const sign = createSignSprite(label); sign.position.set(cx, height + 3.0, cz); scene.add(sign); }
  fadeRoofs.push({ cx, cz, hw: w / 2, hd: d / 2, angle, roofMat });
  mapHouses.push({ cx, cz, w, d, angle, color: roofColor });
}

const _leafMatCache = {};
function getLeafMat(c) {
  return _leafMatCache[c] || (_leafMatCache[c] = new THREE.MeshStandardMaterial({ color: c, map: foliageTex, roughness: 0.96, envMapIntensity: 0.48, bumpMap: microBumpTex, bumpScale: 0.06 }));
}
let _barkMat = null;
function addTree(x, z, sc = 1) {
  const g = new THREE.Group();
  const bark = _barkMat || (_barkMat = new THREE.MeshStandardMaterial({ color: 0x594033, roughness: 0.98, bumpMap: microBumpTex, bumpScale: 0.08 }));
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * sc, 0.38 * sc, 3.0 * sc, 10), bark);
  trunk.position.y = 1.5 * sc; trunk.castShadow = true; g.add(trunk);
  const leafMats = [0x5c7542, 0x4e6638, 0x6b8049, 0x465c32, 0x76854d].map(getLeafMat);
  [[0,4.0,0,1.7],[-1.0,3.75,0.15,1.2],[0.95,3.8,-0.15,1.3],[0.25,4.8,0.45,1.25],[-0.35,4.7,-0.75,1.1]].forEach(([lx,ly,lz,r],i) => {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r*sc, 1), leafMats[i%leafMats.length]);
    crown.position.set(lx*sc,ly*sc,lz*sc); crown.scale.set(1.0,0.88,1.08); crown.castShadow = true; crown.receiveShadow = true; g.add(crown);
  });
  g.position.set(x, 0, z); scene.add(g);
  colliders.push({ cx: x, cz: z, hw: 0.48, hd: 0.48, angle: 0, noClimb: true });
}

function addBush(x, z, r = 2.0) {
  const g = new THREE.Group();
  const cols = [0x4c6636, 0x58733e, 0x637a43, 0x42592f, 0x6f8249];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const rr = i === 0 ? r * 0.46 : r * (0.34 + Math.random() * 0.18);
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 1), getLeafMat(cols[i%cols.length]));
    leaf.position.set(i===0?0:Math.cos(a)*r*0.48, rr*0.58 + Math.random()*0.2, i===0?0:Math.sin(a)*r*0.48);
    leaf.scale.set(1.0,0.78+Math.random()*0.22,1.0); leaf.castShadow = true; g.add(leaf);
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
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.92 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.72, 4.4), paint); body.position.y = 0.66; body.castShadow = true; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.62, 2.2), glass); cabin.position.set(0, 1.28, -0.15); g.add(cabin);
  [[-0.98, 1.38], [0.98, 1.38], [-0.98, -1.35], [0.98, -1.35]].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14), tireMat);
    tire.rotation.z = Math.PI / 2; tire.position.set(wx, 0.38, wz); g.add(tire);
  });
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.14, 4.42), trim); skirt.position.set(0, 0.32, 0); g.add(skirt);

  g.position.set(x, 0, z); g.rotation.y = angle; scene.add(g);
  const _cars = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb', 'car5.glb'];
  window._ci = window._ci || 0;
  const _mIdx = window._ci++ % _cars.length;
  placeCustomGLB(_cars[_mIdx], _cars[_mIdx] === 'car5.glb' ? 5.4 : 4.8, 'maxXZ', x, z, angle, g);
  const _colRef = { cx: x, cz: z, hw: 1.12, hd: 2.38, angle, isCar: true, topY: 1.55, disabled: false };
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
  colliders.push({ cx: x, cz: z, hw: 1.1, hd: 0.4, angle, noSight: true, topY: 0.95 });
}

function addTrashCan(x, z) {
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.95, 10), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.6 }));
  can.position.set(x, 0.48, z); can.castShadow = true; scene.add(can);
  placePHModel("barrel", 1.05, x, z, Math.random() * 6, can);
  colliders.push({ cx: x, cz: z, hw: 0.38, hd: 0.38, angle: 0, topY: 1.05 });
}

function addHydrant(x, z) {
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.8, 10), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
  h.position.set(x, 0.4, z); h.castShadow = true; scene.add(h);
  colliders.push({ cx: x, cz: z, hw: 0.25, hd: 0.25, angle: 0, topY: 0.8 });
}

function addStreetLamp(x, z) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.4, 8), new THREE.MeshStandardMaterial({ color: 0x27303f, metalness: 0.6 }));
  pole.position.set(x, 2.7, z); pole.castShadow = true; scene.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffeaa7 }));
  bulb.position.set(x, 5.5, z); scene.add(bulb);
  const pl = new THREE.PointLight(0xffc966, 0, 32); pl.position.set(x, 5.2, z); scene.add(pl);
  streetLights.push(pl);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(4.2, 5.5, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.085, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  cone.position.set(x, 2.75, z); cone.visible = false; scene.add(cone); lampCones.push(cone);
}

// ============================================================================
// KOMPAKT 116x116m MAHALLE YERLEŞİMİ (Dar Alan + Bol Saklanma Noktası)
// ============================================================================

// 1. KUZEY-DOĞU ADASI
addBuilding(16, -15, 10, 8, 0, 0xede7e3, 0x8e283b, 'Oguztech', 3.9);
addBuilding(31, -15, 10, 8, 0, 0xf3e5d8, 0xc84b31, 'Səda Cafe', 4.1);
addBuilding(17, -32, 10, 8, Math.PI, 0xf4ece1, 0x922b21, '', 3.8);

// 2. KUZEY-BATI ADASI
addBuilding(-16, -15, 10, 8, 0, 0xe8ecef, 0x9aa5b1, 'ÜÇ QOŞA', 3.8);
addBuilding(-31, -15, 10, 8, 0, 0xf7efe5, 0xb84a39, '', 3.8);
addBuilding(-17, -32, 10, 8, Math.PI, 0xf4ece1, 0xc0523d, '', 3.8);

// 3. GÜNEY-DOĞU ADASI (Pazar & Çarşı)
addBuilding(16, 15, 11, 8, Math.PI, 0xf5e9e2, 0xd48c70, 'Yaxşıların Yeri', 4.0);
addBuilding(32, 15, 10, 8, Math.PI, 0xf4ece1, 0xd35400, '', 3.8);
addBuilding(32, 33, 10, 8, 0, 0xf5e6ca, 0xc0392b, '', 3.8);

// 4. GÜNEY-BATI ADASI (Stüdyo & Park)
addBuilding(-16, 15, 11, 8, Math.PI, 0xedeae5, 0xa83e32, 'Retro Production', 3.9);
addBuilding(-32, 15, 10, 8, Math.PI, 0xf3e5d8, 0xb84a39, '', 3.8);
addBuilding(-32, 33, 10, 8, 0, 0xecf0f1, 0x85929e, '', 3.8);

// 5. KÖŞE VİLLALARI (İç) & DIŞ UFUK BÜYÜK APARTMANLARI (Dekor)
(function addCompactModels() {
  // İki iç köşe villası
  [[32, -32, Math.PI, 9.6], [-32, -32, Math.PI, 9.6]].forEach(([x, z, ang, size]) => {
    placeCustomGLB("house1.glb", size, "maxXZ", x, z, ang, null);
    colliders.push({ cx: x, cz: z, hw: size * 0.45, hd: size * 0.45, angle: ang, noClimb: true });
    mapHouses.push({ cx: x, cz: z, w: size * 0.85, d: size * 0.85, angle: ang, color: 0xb45309 });
  });

  // Duvarların hemen dışındaki şehir silüeti (oyun alanını dar tutarken derinlik verir)
  [[-22, -68, 0, 16], [22, -68, 0, 16], [-22, 68, Math.PI, 16], [22, 68, Math.PI, 16]].forEach(([x, z, ang, size]) => {
    placeCustomGLB("big_building.glb", size, "maxXZ", x, z, ang, null);
  });
  [[-68, -22, Math.PI / 2, 12], [-68, 22, Math.PI / 2, 12], [68, -22, -Math.PI / 2, 12], [68, 22, -Math.PI / 2, 12]].forEach(([x, z, ang, size]) => {
    placeCustomGLB("house1.glb", size, "maxXZ", x, z, ang, null);
  });
})();

// 6. PARK EDİLMİŞ 8 ARAÇ (Kompakt Caddelere Hizalı)
[
  [2.7, -20, 0xecf0f1, 0],
  [-2.7, -28, 0x1f2937, Math.PI],
  [2.7, 20, 0xdc2626, 0],
  [-2.7, 28, 0x2563eb, Math.PI],
  [22, 2.7, 0xf59e0b, Math.PI / 2],
  [-22, -2.7, 0x16a34a, -Math.PI / 2],
  [24, -42.2, 0xfacc15, Math.PI / 2],
  [-24, 42.2, 0x9333ea, -Math.PI / 2]
].forEach(c => addCar(...c));

// 7. SOKAK LAMBALARI, BANKLAR, ÇÖP KUTULARI & YANGIN MUSLUKLARI
[
  [-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5],
  [-6.5, -30], [6.5, -30], [-6.5, 30], [6.5, 30],
  [-30, -6.5], [30, -6.5], [-30, 6.5], [30, 6.5]
].forEach(([x, z]) => addStreetLamp(x, z));

[
  [6.8, -21, -Math.PI / 2], [-6.8, -21, Math.PI / 2],
  [6.8, 21, -Math.PI / 2], [-6.8, 21, Math.PI / 2],
  [-16, 25, 0], [-16, 36, Math.PI]
].forEach(([x, z, a]) => addBench(x, z, a));

[
  [6.5, -12], [-6.5, -12], [6.5, 12], [-6.5, 12],
  [26, -6.5], [-26, 6.5], [39, 12], [-39, -12]
].forEach(([x, z]) => addTrashCan(x, z));

[[6.5, -38], [-6.5, 38], [38, -6.5], [-38, 6.5]].forEach(([x, z]) => addHydrant(x, z));

// 8. YOĞUN SAKLANMA OBJELERİ (80+ NOKTA)
function addDumpster(x, z, angle = 0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x1e4620, roughness: 0.7, metalness: 0.35, transparent: true, opacity: 0.92 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.7), mat);
  body.position.y = 0.75; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 1.8), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 }));
  lid.position.set(0, 1.58, -0.15); lid.rotation.x = -0.18; g.add(lid);
  g.position.set(x, 0, z); g.rotation.y = angle; scene.add(g);
  hideSpots.push({ x, z, radius: 1.9, group: g, phase: 0 });
  jumpSurfaces.push({ cx: x, cz: z, hw: 1.38, hd: 0.92, angle, topY: 1.62 });
}

function addCanopy(x, z, color = 0xe67e22) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 });
  [[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]].forEach(([px,pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), poleMat);
    p.position.set(px, 1.25, pz); p.castShadow = true; g.add(p);
  });
  const top = new THREE.Mesh(
    new THREE.ConeGeometry(2.45, 1.15, 4),
    new THREE.MeshStandardMaterial({ color, roughness: 0.8, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
  );
  top.position.y = 3.0; top.rotation.y = Math.PI / 4; top.castShadow = true; g.add(top);
  const drape = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 1.45, 3.1),
    new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  drape.position.y = 1.6; g.add(drape);
  g.position.set(x, 0, z); scene.add(g);
  hideSpots.push({ x, z, radius: 2.15, group: g, phase: 0 });
}

// İçine Girilebilir Ahşap Gizlenme Sandığı / Samanlık Köşesi
function addHideCrate(x, z, angle = 0) {
  const g = new THREE.Group();
  const woodM = new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.9, transparent: true, opacity: 0.9 });
  const hayM = new THREE.MeshStandardMaterial({ color: 0xd4a348, roughness: 0.95, transparent: true, opacity: 0.88 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.45, 2.3), woodM);
  frame.position.y = 0.725; frame.castShadow = true; frame.receiveShadow = true; g.add(frame);
  const topHay = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, 2.0), hayM);
  topHay.position.y = 1.55; g.add(topHay);
  g.position.set(x, 0, z); g.rotation.y = angle; scene.add(g);
  hideSpots.push({ x, z, radius: 1.9, group: g, phase: 0 });
  jumpSurfaces.push({ cx: x, cz: z, hw: 1.2, hd: 1.2, angle, topY: 1.7 });
}

function addCrateStack(x, z, angle = 0) {
  const m = new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("wood", 1, 1), roughness: 0.85 });
  const b1 = addBox(x, z, 1.9, 1.55, 1.9, 0x8d5b3a, angle, true, m, 0);
  b1.userData.noMerge = true;
  placePHModel("crate", 1.8, x, z, angle, b1);
}

// 10 Pazar / Park / Dış Avlu Çadırı
[
  [12, 26, 0xe67e22], [20, 26, 0x2980b9],
  [12, 34, 0x16a085], [20, 34, 0xc0392b],
  [-12, 27, 0x27ae60], [-21, 33, 0xf39c12],
  [-52, -32, 0x8e44ad], [52, -32, 0xd35400],
  [52, 32, 0x16a085], [-52, 32, 0xc0392b]
].forEach(([x, z, c]) => addCanopy(x, z, c));

// 14 İçine Girilebilir Çöp Konteyneri (Bina arkaları ve dış duvar dipleri)
[
  [16, -22, 0], [31, -22, 0], [-16, -22, 0], [-31, -22, 0],
  [25, 22, 0], [-25, 22, 0],
  [53, -18, Math.PI / 2], [53, 18, Math.PI / 2],
  [-53, -40, Math.PI / 2], [-53, 40, Math.PI / 2],
  [24, -53, 0], [-24, -53, 0], [24, 53, 0], [-24, 53, 0]
].forEach(([x, z, a]) => addDumpster(x, z, a));

// 10 İçine Girilebilir Ahşap Sandık / Saman Gizlenme Noktası
[
  [25, -26, 0.2], [-25, -26, -0.2], [37, 25, 0], [-37, 25, 0],
  [53, -4, 0], [53, 4, 0], [10, -53, 0], [-10, -53, 0],
  [10, 53, 0], [-10, 53, 0]
].forEach(([x, z, a]) => addHideCrate(x, z, a));

// 8 Sağlam Siper Kargo Sandığı
[
  [26, 28, 0], [26, 33, 0], [-25, 28, 0],
  [37, -25, 0], [-37, -25, 0], [52, -46, 0], [52, 46, 0], [-52, 46, 0]
].forEach(([x, z, a]) => addCrateStack(x, z, a));

// 48 Yoğun Gizlenme Çalısı (İç avlular, park, köşeler ve dış şerit)
[
  // Merkez kavşak köşe çalıları
  [9, -9], [-9, -9], [9, 9], [-9, 9],
  // Kuzey-Doğu avlu & yan şerit
  [10, -23], [24, -23], [37, -23], [37, -9], [9, -37], [25, -37], [37, -37], [23.5, -9],
  // Kuzey-Batı avlu & yan şerit
  [-10, -23], [-24, -23], [-37, -23], [-37, -9], [-9, -37], [-25, -37], [-37, -37], [-23.5, -9],
  // Güney-Doğu pazar & bahçe çevresi
  [9, 21], [9, 37], [25, 37], [37, 21], [37, 9], [24, 9],
  // Güney-Batı mahalle parkı (ekstra yoğun)
  [-9, 22], [-10, 35], [-18, 22], [-25, 24], [-24, 37], [-37, 21], [-37, 9], [-24, 9],
  // Dış duvar boyu çalı hattı
  [-52, -52], [52, -52], [52, 52], [-52, 52],
  [-36, -52], [36, -52], [-36, 52], [36, 52],
  [-16, -52], [16, -52], [-16, 52], [16, 52],
  [52, -12], [52, 12]
].forEach(([x, z]) => addBush(x, z, 2.0));

// Dış Köşe Kayalıkları (Siper)
[
  [-54, -26, 3.4], [54, -26, 3.4], [54, 26, 3.4], [-54, 26, 3.4],
  [-44, -54, 3.6], [44, -54, 3.6], [-44, 54, 3.6], [44, 54, 3.6]
].forEach(([x, z, h]) => {
  placePHModel("rock", h, x, z, Math.random() * 6);
  colliders.push({ cx: x, cz: z, hw: h * 0.48, hd: h * 0.48, angle: 0, topY: Math.min(1.85, h * 0.52) });
});

// 9. DÜZENLİ AĞAÇ HATTI
[
  [-15, 30], [-24, 30], [20, -25], [-20, -25],
  [53, -40], [53, 40], [-53, -46], [-53, 46]
].forEach(([x, z]) => addTree(x, z, 1.0));

(function addOrderedGLBTrees() {
  const _trees = ['tree.glb', 'tree2.glb', 'tree3.glb', 'tree4.glb'];
  const coords = [
    [8.2, -26], [-8.2, -26], [8.2, 26], [-8.2, 26],
    [26, -8.2], [-26, -8.2], [26, 8.2], [-26, 8.2],
    [-38, -38], [38, -38], [-38, 38], [38, 38],
    [-64, -46], [64, -46], [-64, 46], [64, 46]
  ];
  coords.forEach(([x, z], i) => {
    const sc = 0.88 + (i % 3) * 0.12;
    placeCustomGLB(_trees[i % _trees.length], 6.4 * sc, 'y', x, z, (i * 1.57) % (Math.PI * 2), null);
    if (Math.abs(x) < 57 && Math.abs(z) < 57) colliders.push({ cx: x, cz: z, hw: 0.5, hd: 0.5, angle: 0, noClimb: true });
  });
})();

// STATİK MESH BİRLEŞTİRME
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

// 10. 3D OT KÜMELERİ (InstancedMesh)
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
    map: bladeTex, alphaTest: 0.38, roughness: 0.95, envMapIntensity: 0.55, side: THREE.DoubleSide
  });

  const COUNT = 3500;
  const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, COUNT);
  inst.receiveShadow = false;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palette = [0xbdb47a, 0x9fa365, 0x8a9155, 0xc7b575, 0x7c854c];

  const isBlocked = (x, z) => {
    if (Math.hypot(x, z) < 10.5) return true;
    for (const r of mapRoads) {
      const dx = x - r.cx, dz = z - r.cz, cs = Math.cos(r.angle), sn = Math.sin(r.angle);
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      if (Math.abs(lx) < r.w / 2 + 2.2 && Math.abs(lz) < r.l / 2 + 1.0) return true;
    }
    for (const h of mapHouses) {
      const dx = x - h.cx, dz = z - h.cz, cs = Math.cos(h.angle), sn = Math.sin(h.angle);
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      if (Math.abs(lx) < h.w / 2 + 1.2 && Math.abs(lz) < h.d / 2 + 1.2) return true;
    }
    return false;
  };

  let placed = 0, tries = 0;
  while (placed < COUNT && tries < COUNT * 6) {
    tries++;
    const x = (Math.random() - 0.5) * 220;
    const z = (Math.random() - 0.5) * 220;
    if (Math.abs(x) < 62 && Math.abs(z) < 62 && isBlocked(x, z)) continue;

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

// 11. CANLI HAYVANLAR (Kompakt Batı Merasında İnekler, Park & Avlularda Köpekler)
const liveAnimals = [];
(function addOrderedAnimals() {
  const cows = [
    [-53, -18, 0.5, 2.1],
    [-52, -4, -0.8, 2.1],
    [-53, 12, 1.4, 2.1]
  ];
  const dogs = [
    [-16, 31, 0.4, 1.0],
    [24, -24, -0.7, 1.0],
    [-24, -24, 0.9, 1.0],
    [22, 22, 2.3, 1.0]
  ];
  cows.forEach(([x, z, ang, h]) => {
    const col = { cx: x, cz: z, hw: 0.75, hd: 1.15, angle: ang, topY: 1.55 };
    colliders.push(col);
    const entry = {
      type: 'cow', mesh: null, col,
      homeX: x, homeZ: z, x, z, rotY: ang,
      tx: x, tz: z, minX: -55.5, maxX: -50.2, minZ: -22, maxZ: 22,
      radius: 4.5, speed: 0.9, wait: 1 + Math.random() * 4, phase: Math.random() * 6
    };
    liveAnimals.push(entry);
    placeCustomGLB("cow.glb", h, "y", x, z, ang, null, (clone) => { entry.mesh = clone; });
  });
  dogs.forEach(([x, z, ang, h]) => {
    const col = { cx: x, cz: z, hw: 0.35, hd: 0.55, angle: ang, topY: 0.85 };
    colliders.push(col);
    const entry = {
      type: 'dog', mesh: null, col,
      homeX: x, homeZ: z, x, z, rotY: ang,
      tx: x, tz: z, minX: x - 3.2, maxX: x + 3.2, minZ: z - 3.2, maxZ: z + 3.2,
      radius: 3.0, speed: 2.2, wait: 0.5 + Math.random() * 2.5, phase: Math.random() * 6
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
        a.mesh.rotation.x = Math.sin(now * 0.002 + a.phase) * 0.06 + 0.05;
        a.mesh.position.y = 0;
      } else {
        a.mesh.rotation.x *= 0.85;
        a.mesh.position.y = Math.abs(Math.sin(now * 0.004 + a.phase)) * 0.03;
      }
      if (a.wait <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 1.2 + Math.random() * a.radius;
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
