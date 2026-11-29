// --- DAHİLİ SES SENTEZLEYİCİ ---
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
function playTone(freq, type = 'sine', dur = 0.15, vol = 0.12) {
  try {
    if (!audioCtx) audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch {}
}

function playFxSound(fx) {
  if (fx === 'shoot') { playTone(760, 'sawtooth', 0.14, 0.1); setTimeout(() => playTone(320, 'sawtooth', 0.12, 0.08), 50); }
  if (fx === 'slow_hit') playTone(220, 'triangle', 0.25, 0.15);
  if (fx === 'spot') { playTone(880, 'square', 0.12, 0.12); setTimeout(() => playTone(1100, 'square', 0.18, 0.12), 110); }
  if (fx === 'decoy_bust') { playTone(520, 'triangle', 0.1, 0.15); setTimeout(() => playTone(380, 'triangle', 0.1, 0.15), 90); setTimeout(() => playTone(620, 'triangle', 0.15, 0.15), 180); }
  if (fx === 'lightning') playTone(110, 'sawtooth', 0.45, 0.2);
  if (fx === 'confetti' || fx === 'coin') { playTone(660, 'sine', 0.1, 0.12); setTimeout(() => playTone(990, 'sine', 0.16, 0.12), 80); }
  if (fx === 'smoke' || fx === 'invis') playTone(260, 'sine', 0.25, 0.1);
  if (fx === 'ufo') { playTone(280, 'sine', 0.2, 0.14); setTimeout(() => playTone(440, 'sine', 0.25, 0.14), 120); setTimeout(() => playTone(660, 'sine', 0.3, 0.12), 260); }
}

// --- SAHNE VE GERÇEKÇİ IŞIKLANDIRMA ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x82c8f0);
scene.fog = new THREE.FogExp2(0x9bd6f2, 0.0068);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 230);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.domElement.id = 'game-canvas';
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
document.body.appendChild(renderer.domElement);

const hemiLight = new THREE.HemisphereLight(0xf2f9ff, 0x3b5932, 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffebd2, 1.38);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048; sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.left = -44; sunLight.shadow.camera.right = 44;
sunLight.shadow.camera.top = 44; sunLight.shadow.camera.bottom = -44;
sunLight.shadow.near = 5; sunLight.shadow.camera.far = 125;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight); scene.add(sunLight.target);

const flashlight = new THREE.SpotLight(0xfff5cc, 0, 36, Math.PI / 5, 0.45, 1.2);
flashlight.castShadow = true;
scene.add(flashlight); scene.add(flashlight.target);

// --- YÜKSEK DETAYLI PROSEDÜREL DOKULAR ---
function makeTex(size, drawFn, repeat = 1) {
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  drawFn(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat, repeat);
  return tex;
}

const grassTex = makeTex(256, (ctx, s) => {
  ctx.fillStyle = '#477d3b'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 3800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? '#558f46' : '#3a6b30';
    ctx.fillRect(Math.random() * s, Math.random() * s, 2, 5);
  }
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = 'rgba(110, 92, 62, 0.22)';
    ctx.beginPath(); ctx.arc(Math.random() * s, Math.random() * s, 6 + Math.random() * 10, 0, Math.PI * 2); ctx.fill();
  }
}, 44);

const roadTex = makeTex(256, (ctx, s) => {
  ctx.fillStyle = '#343a42'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? '#404852' : '#2a2f36';
    ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }
  ctx.fillStyle = '#e5e7eb'; ctx.fillRect(s / 2 - 3, 20, 6, 75);
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(8, 0, 4, s); ctx.fillRect(s - 12, 0, 4, s);
}, 1);

const sidewalkTex = makeTex(128, (ctx, s) => {
  ctx.fillStyle = '#adb5bd'; ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#868e96'; ctx.lineWidth = 2;
  for (let y = 0; y < s; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke(); }
  for (let x = 0; x < s; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke(); }
}, 1);

const plasterTex = makeTex(128, (ctx, s) => {
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(Math.random() * s, Math.random() * s, 3, 3);
  }
}, 2);

const roofTileTex = makeTex(128, (ctx, s) => {
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < s; y += 16) ctx.fillRect(0, y, s, 4);
  for (let x = 0; x < s; x += 20) ctx.fillRect(x, 0, 2, s);
}, 4);

const woodTex = makeTex(128, (ctx, s) => {
  ctx.fillStyle = '#8d5b3a'; ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#633c22'; ctx.lineWidth = 3;
  for (let y = 0; y < s; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke(); }
}, 2);

const awningStripeTex = makeTex(128, (ctx, s) => {
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = 0; x < s; x += 32) ctx.fillRect(x, 0, 16, s);
}, 3);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const colliders = [], fadeRoofs = [], hideSpots = [], mapRoads = [], mapHouses = [], streetLights = [];

function addBox(cx, cz, w, h, d, color, angle = 0, hasCollision = true, matOverride = null, yOffset = 0) {
  const mat = matOverride || new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(cx, yOffset + h / 2, cz);
  mesh.rotation.y = angle; mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
  if (hasCollision) colliders.push({ cx, cz, hw: w / 2, hd: d / 2, angle });
  return mesh;
}

const borderMat = new THREE.MeshStandardMaterial({ color: 0x64748b, map: plasterTex, roughness: 0.92 });
addBox(0, -100, 204, 3.2, 1.8, 0x64748b, 0, true, borderMat);
addBox(0, 100, 204, 3.2, 1.8, 0x64748b, 0, true, borderMat);
addBox(-100, 0, 1.8, 3.2, 204, 0x64748b, 0, true, borderMat);
addBox(100, 0, 1.8, 3.2, 204, 0x64748b, 0, true, borderMat);

const ANG_HEYDAR = -0.36, ANG_NERIMAN = -0.40;

function addRoad(cx, cz, width, length, angle) {
  const swTex = sidewalkTex.clone(); swTex.needsUpdate = true; swTex.repeat.set(2, Math.round(length / 4));
  const sw = new THREE.Mesh(new THREE.PlaneGeometry(width + 3.6, length), new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.92 }));
  sw.rotation.x = -Math.PI / 2; sw.rotation.z = angle; sw.position.set(cx, 0.02, cz); sw.receiveShadow = true; scene.add(sw);

  const rTex = roadTex.clone(); rTex.needsUpdate = true; rTex.repeat.set(1, Math.round(length / 10));
  const road = new THREE.Mesh(new THREE.PlaneGeometry(width, length), new THREE.MeshStandardMaterial({ map: rTex, roughness: 0.86 }));
  road.rotation.x = -Math.PI / 2; road.rotation.z = angle; road.position.set(cx, 0.036, cz); road.receiveShadow = true; scene.add(road);
  mapRoads.push({ cx, cz, w: width, l: length, angle });
}

addRoad(0, 0, 9.2, 225, ANG_HEYDAR);
addRoad(0, 0, 7.6, 225, ANG_NERIMAN + Math.PI / 2);
addRoad(50, -56, 6.2, 130, ANG_NERIMAN + Math.PI / 2);
addRoad(-52, 54, 6.2, 130, ANG_NERIMAN + Math.PI / 2);

const intersection = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.8, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0x343a42, roughness: 0.88 }));
intersection.position.y = 0.04; intersection.receiveShadow = true; scene.add(intersection);

const sobeRing = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.2, 40), new THREE.MeshBasicMaterial({ color: 0xffd700, side: THREE.DoubleSide }));
sobeRing.rotation.x = -Math.PI / 2; sobeRing.position.y = 0.1; scene.add(sobeRing);

const sobeBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 5.4, 16), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xffae00, emissiveIntensity: 0.6 }));
sobeBeacon.position.y = 2.7; sobeBeacon.castShadow = true; scene.add(sobeBeacon);

const sobeCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00bbf9, emissiveIntensity: 0.9 }));
sobeCrystal.position.y = 6.7; scene.add(sobeCrystal);

function createSignSprite(text, bg = 'rgba(15,23,42,0.88)', fg = '#ffd700') {
  const c = document.createElement('canvas'); c.width = 384; c.height = 84;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(12, 12, 360, 60, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = 'bold 30px Segoe UI'; ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.fillText(text, 192, 52);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
  sp.scale.set(6.8, 1.5, 1); return sp;
}

// --- GERÇEKÇİ BİNALAR (Klima Ünitesi, Çizgili Tente, Denizlikli Pencere, Kafe Masaları) ---
function addBuilding(cx, cz, w, d, angle, wallColor, roofColor, label = '', height = 3.9) {
  const t = 0.55, doorW = 2.8, cos = Math.cos(angle), sin = Math.sin(angle);
  const toW = (lx, lz) => ({ x: cx + lx * cos + lz * sin, z: cz - lx * sin + lz * cos });
  const wMat = new THREE.MeshStandardMaterial({ color: wallColor, map: plasterTex, roughness: 0.84 });
  const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.1, metalness: 0.8 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });

  let p = toW(0, -d / 2); addBox(p.x, p.z, w, height, t, wallColor, angle, true, wMat);
  p = toW(-w / 2, 0); addBox(p.x, p.z, t, height, d, wallColor, angle, true, wMat);
  p = toW(w / 2, 0); addBox(p.x, p.z, t, height, d, wallColor, angle, true, wMat);
  const segW = Math.max(0.8, (w - doorW) / 2);
  p = toW(-w / 2 + segW / 2, d / 2); addBox(p.x, p.z, segW, height, t, wallColor, angle, true, wMat);
  p = toW(w / 2 - segW / 2, d / 2); addBox(p.x, p.z, segW, height, t, wallColor, angle, true, wMat);
  p = toW(0, d / 2); addBox(p.x, p.z, doorW + 0.4, 0.72, t + 0.08, 0x4b5563, angle, false, null, height - 0.72);
  p = toW(0, d / 2 + 0.55); addBox(p.x, p.z, doorW + 0.6, 0.16, 0.9, 0x94a3b8, angle, false);

  // Denizlikli & çerçeveli pencereler
  const addWin = (lx, lz, ww, wd) => {
    const wp = toW(lx, lz);
    addBox(wp.x, wp.z, ww + 0.2, 1.38, wd + 0.08, 0x334155, angle, false, frameMat, 1.32);
    addBox(wp.x, wp.z, ww, 1.18, wd + 0.14, 0x1e3a5f, angle, false, winGlassMat, 1.42);
    addBox(wp.x, wp.z, ww + 0.34, 0.12, wd + 0.26, 0xe2e8f0, angle, false, null, 1.24);
  };
  addWin(-w / 2 + segW / 2, d / 2, Math.min(1.6, segW * 0.65), t);
  addWin(w / 2 - segW / 2, d / 2, Math.min(1.6, segW * 0.65), t);
  addWin(-w / 2, 0, t, Math.min(2.2, d * 0.35));
  addWin(w / 2, 0, t, Math.min(2.2, d * 0.35));

  // Duvar Klima Dış Ünitesi
  const acP = toW(w / 2 + 0.38, -d * 0.28);
  addBox(acP.x, acP.z, 0.45, 0.65, 0.9, 0xe2e8f0, angle, false, null, 2.3);

  // Çizgili Kafe/Dükkan Tentesi & Açık Hava Masaları
  if (label) {
    const tp = toW(0, d / 2 + 1.15);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.85, 0.18, 2.1),
      new THREE.MeshStandardMaterial({ color: roofColor, map: awningStripeTex, roughness: 0.72 })
    );
    awning.position.set(tp.x, height - 0.52, tp.z);
    awning.rotation.y = angle; awning.castShadow = true; scene.add(awning);

    // Kafe önüne açık hava masası
    const mt = toW(-w * 0.28, d / 2 + 2.2);
    addBox(mt.x, mt.z, 1.2, 0.8, 1.2, 0x8d5b3a, angle, true, null, 0);
  }

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, d - 0.4), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.88 }));
  floor.rotation.x = -Math.PI / 2; floor.rotation.z = angle; floor.position.set(cx, 0.05, cz); floor.receiveShadow = true; scene.add(floor);
  p = toW(-w * 0.25, -d * 0.22); addBox(p.x, p.z, 2.0, 1.8, 1.3, 0x5d4037, angle, true);

  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, map: roofTileTex, transparent: true, opacity: 1.0, roughness: 0.65 });
  const rg = new THREE.Group();
  const rb = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.36, d + 1.1), roofMat); rb.position.y = height + 0.18; rb.castShadow = true; rg.add(rb);
  const rp = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 1.2, d * 0.76), roofMat); rp.position.y = height + 0.9; rp.castShadow = true; rg.add(rp);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.6, 0.85), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.9 }));
  chimney.position.set(w * 0.22, height + 1.8, -d * 0.18); chimney.castShadow = true; rg.add(chimney);
  rg.position.set(cx, 0, cz); rg.rotation.y = angle; scene.add(rg);

  if (label) { const sign = createSignSprite(label); sign.position.set(cx, height + 3.2, cz); scene.add(sign); }
  fadeRoofs.push({ cx, cz, hw: w / 2, hd: d / 2, angle, roofMat });
  mapHouses.push({ cx, cz, w, d, angle, color: roofColor });
}

// --- GERÇEKÇİ SOKAK OBJELERİ ---
function addTree(x, z, sc = 1) {
  const g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * sc, 0.42 * sc, 2.5 * sc, 8), new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 }));
  tr.position.y = 1.25 * sc; tr.castShadow = true; g.add(tr);
  const f1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.0 * sc, 1), new THREE.MeshStandardMaterial({ color: 0x246b35, roughness: 0.88 }));
  f1.position.set(0, 3.4 * sc, 0); f1.castShadow = true; g.add(f1);
  const f2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 * sc, 1), new THREE.MeshStandardMaterial({ color: 0x2e8540, roughness: 0.88 }));
  f2.position.set(0.6 * sc, 4.3 * sc, 0.4 * sc); f2.castShadow = true; g.add(f2);
  g.position.set(x, 0, z); scene.add(g);
  colliders.push({ cx: x, cz: z, hw: 0.45, hd: 0.45, angle: 0 });
}

function addBush(x, z, r = 2.0) {
  const g = new THREE.Group();
  const cols = [0x1c6b36, 0x268244, 0x16572b];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2, sr = i === 0 ? r * 0.78 : r * 0.56;
    const pf = new THREE.Mesh(new THREE.DodecahedronGeometry(sr, 1), new THREE.MeshStandardMaterial({ color: cols[i % 3], roughness: 0.92, transparent: true, opacity: 0.94 }));
    pf.position.set(i === 0 ? 0 : Math.cos(a) * r * 0.42, sr * 0.72, i === 0 ? 0 : Math.sin(a) * r * 0.42);
    pf.castShadow = true; g.add(pf);
  }
  g.position.set(x, 0, z); scene.add(g);
  hideSpots.push({ x, z, radius: r, group: g, phase: Math.random() * 6 });
}

function addCar(x, z, color, angle) {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.2, metalness: 0.48 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.08, metalness: 0.85 });
  const bumper = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 });
  const tire = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const rim = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8, roughness: 0.2 });

  const ch = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 4.5), paint); ch.position.y = 0.65; ch.castShadow = true; g.add(ch);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.68, 2.3), glass); cab.position.set(0, 1.32, -0.15); cab.castShadow = true; g.add(cab);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.1, 2.0), paint); roof.position.set(0, 1.68, -0.15); g.add(roof);
  const fb = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.26, 0.22), bumper); fb.position.set(0, 0.38, 2.26); g.add(fb);
  const rb = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.26, 0.22), bumper); rb.position.set(0, 0.38, -2.26); g.add(rb);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  plate.position.set(0, 0.42, 2.36); g.add(plate);

  // Yan Aynalar
  [-1.12, 1.12].forEach(mx => {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.22), paint);
    mir.position.set(mx, 1.12, 0.65); g.add(mir);
  });

  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  [-0.72, 0.72].forEach(hx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), hlMat); hl.position.set(hx, 0.72, 2.26); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), tlMat); tl.position.set(hx, 0.72, -2.26); g.add(tl);
  });

  [[-1.06, 1.35], [1.06, 1.35], [-1.06, -1.35], [1.06, -1.35]].forEach(([wx, wz]) => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.28, 12), tire); wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.4, wz); g.add(wh);
    const rm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 8), rim); rm.rotation.z = Math.PI / 2; rm.position.set(wx, 0.4, wz); g.add(rm);
  });

  g.position.set(x, 0, z); g.rotation.y = angle; scene.add(g);
  colliders.push({ cx: x, cz: z, hw: 1.15, hd: 2.3, angle });
}

function addBench(x, z, angle) {
  const g = new THREE.Group();
  const wm = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });
  const mm = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.6 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.65), wm); seat.position.y = 0.5; seat.castShadow = true; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.1), wm); back.position.set(0, 0.85, -0.28); back.castShadow = true; g.add(back);
  [-0.9, 0.9].forEach(lx => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.55), mm); leg.position.set(lx, 0.25, 0); g.add(leg); });
  g.position.set(x, 0, z); g.rotation.y = angle; scene.add(g);
  colliders.push({ cx: x, cz: z, hw: 1.1, hd: 0.4, angle });
}

function addTrashCan(x, z) {
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.95, 10), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.6 }));
  can.position.set(x, 0.48, z); can.castShadow = true; scene.add(can);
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
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffeaa7 }));
  bulb.position.set(x, 5.5, z); scene.add(bulb);
  const pl = new THREE.PointLight(0xffcf70, 0, 28); pl.position.set(x, 5.2, z); scene.add(pl);
  streetLights.push(pl);
}

// Mahalle Yerleşimi
addBuilding(13, 36, 15, 19, ANG_HEYDAR, 0xf3e5d8, 0xc84b31, 'Səda Cafe', 4.2);
addBuilding(16, -24, 11, 20, ANG_HEYDAR, 0xede7e3, 0x8e283b, 'Oguztech', 3.9);
addBuilding(-16, -24, 12, 10, ANG_HEYDAR, 0xe8ecef, 0x9aa5b1, 'ÜÇ QOŞA', 3.7);
addBuilding(72, -62, 18, 11, ANG_NERIMAN + Math.PI / 2, 0xf5e9e2, 0xd48c70, 'Yaxşıların Yeri', 4.0);
addBuilding(-38, 74, 13, 10, ANG_HEYDAR, 0xedeae5, 0xa83e32, 'Retro Production', 3.7);

[
  [-48,-32,11,9,ANG_NERIMAN,0xf4ece1,0xc0523d],[-74,-46,13,10,ANG_NERIMAN,0xeceff1,0x7f8c8d],
  [-28,-58,12,9,ANG_HEYDAR,0xf7efe5,0xb84a39],[-62,-74,14,10,ANG_NERIMAN,0xeef2f3,0x95a5a6],
  [38,-14,12,9,ANG_NERIMAN,0xede7e3,0x922b21],[42,-40,11,10,ANG_HEYDAR,0xecf0f1,0x7f8c8d],
  [68,-28,13,9,ANG_NERIMAN,0xf5e6ca,0xc0392b],[26,-72,13,10,ANG_HEYDAR,0xf0f3f4,0x839192],
  [46,22,12,10,ANG_NERIMAN,0xf4ece1,0xd35400],[72,34,14,10,ANG_NERIMAN,0xecf0f1,0x95a5a6],
  [44,58,13,10,ANG_HEYDAR,0xf5e6ca,0xc0392b],[76,68,12,11,ANG_NERIMAN,0xeef2f3,0x7f8c8d],
  [-16,18,12,10,ANG_HEYDAR,0xf3e5d8,0xb84a39],[-44,24,13,10,ANG_NERIMAN,0xecf0f1,0x85929e],
  [-74,34,12,10,ANG_NERIMAN,0xf5e6ca,0xc0392b],[-18,52,11,9,ANG_HEYDAR,0xfae5d3,0xc84b31]
].forEach(h => addBuilding(...h));

[[6,-14,0xecf0f1,ANG_HEYDAR],[-6,16,0x1f2937,ANG_HEYDAR],[24,8,0xdc2626,ANG_NERIMAN+1.57],[-26,-8,0x2563eb,ANG_NERIMAN+1.57],[10,56,0xf59e0b,ANG_HEYDAR]].forEach(c => addCar(...c));
[[8,22,ANG_HEYDAR],[-9,-12,ANG_HEYDAR],[18,-4,ANG_NERIMAN],[-18,6,ANG_NERIMAN]].forEach(b => addBench(...b));
[[6,10],[-7,-10],[22,-10],[-20,10],[12,26]].forEach(([x,z]) => addTrashCan(x,z));
[[7,-6],[-7,7],[16,14],[-16,-14]].forEach(([x,z]) => addHydrant(x,z));
[[-8,-8],[8,-8],[-8,8],[8,8],[24,-36],[-24,36],[38,14],[-38,-14]].forEach(([x,z]) => addStreetLamp(x,z));
[[-28,-12],[-38,-44],[-62,-22],[28,-34],[54,-22],[28,16],[58,12],[-28,8],[-58,12],[-32,46],[28,54]].forEach(([x,z]) => addTree(x,z,1.1));
[[-12,-10],[12,-10],[-12,12],[12,12],[-36,-22],[-64,-36],[26,-26],[48,-28],[26,28],[38,44],[62,24],[-24,30],[-58,28],[-28,62]].forEach(([x,z]) => addBush(x,z,2.1));

// --- GERÇEKÇİ İNSAN AVATARI + 4 KIYAFET STİLİ ---
function createNameSprite(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)'; ctx.beginPath(); ctx.roundRect(16, 12, 224, 40, 12); ctx.fill();
  ctx.font = 'bold 25px Segoe UI'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(text, 128, 41);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
  sp.scale.set(2.9, 0.72, 1); sp.position.y = 2.68; return sp;
}

function createPlayerMesh(name, color, gender = 'male', outfit = 'street') {
  const isF = gender === 'female';
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const mats = [];
  const mkMat = (col, rough = 0.65) => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, transparent: true, opacity: 1 });
    mats.push(m); return m;
  };

  const skinMat = mkMat(0xf5cba7, 0.55);
  const topMat = mkMat(outfit === 'tactical' ? 0x2f3e2e : (outfit === 'formal' ? 0x1e293b : color), 0.68);
  const accentMat = mkMat(outfit === 'formal' ? 0xffffff : (outfit === 'tactical' ? 0x111827 : 0xf8fafc), 0.55);
  const bottomMat = mkMat(outfit === 'tactical' ? 0x3b4232 : (outfit === 'sport' ? 0x111827 : (isF ? 0x2c3e50 : 0x1e3a5f)), 0.78);
  const shoeMat = mkMat(outfit === 'formal' || outfit === 'tactical' ? 0x111827 : 0xf8fafc, 0.48);
  const hairMat = mkMat(isF ? 0x3b2314 : 0x1a1412, 0.8);

  // Bacaklar + Ayakkabılar
  const makeLeg = (xOff) => {
    const piv = new THREE.Group(); piv.position.set(xOff, 0.84, 0);
    const r = isF ? 0.13 : 0.16;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.86, 0.4, 10), bottomMat); thigh.position.y = -0.2; thigh.castShadow = true; piv.add(thigh);
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.84, r * 0.72, 0.38, 10), bottomMat); calf.position.y = -0.56; calf.castShadow = true; piv.add(calf);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(r * 1.45, 0.14, 0.32), shoeMat); shoe.position.set(0, -0.77, 0.06); shoe.castShadow = true; piv.add(shoe);
    return piv;
  };
  const leftLeg = makeLeg(isF ? -0.13 : -0.16), rightLeg = makeLeg(isF ? 0.13 : 0.16);
  bodyGroup.add(leftLeg, rightLeg);

  // Gövde & Kıyafet Katmanları
  if (isF) {
    const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.32, 0.34, 12), bottomMat); hip.position.y = 0.88; hip.castShadow = true; bodyGroup.add(hip);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.56, 12), topMat); torso.position.y = 1.28; torso.castShadow = true; bodyGroup.add(torso);
  } else {
    const hip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.26), bottomMat); hip.position.y = 0.89; hip.castShadow = true; bodyGroup.add(hip);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.28), topMat); torso.position.y = 1.3; torso.castShadow = true; bodyGroup.add(torso);
  }

  // Kıyafete Özel Detaylar
  if (outfit === 'tactical') {
    const vest = new THREE.Mesh(new THREE.BoxGeometry(isF ? 0.44 : 0.58, 0.48, 0.33), accentMat); vest.position.y = 1.3; vest.castShadow = true; bodyGroup.add(vest);
  } else if (outfit === 'formal') {
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.3), accentMat); shirt.position.set(0, 1.34, 0.01); bodyGroup.add(shirt);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.32), mkMat(color, 0.4)); tie.position.set(0, 1.3, 0.01); bodyGroup.add(tie);
  } else if (outfit === 'sport') {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(isF ? 0.46 : 0.56, 0.12, 0.3), accentMat); stripe.position.y = 1.34; bodyGroup.add(stripe);
  } else {
    // Streetwear kapüşon detayı
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 8, 12), topMat); hood.rotation.x = Math.PI / 2; hood.position.set(0, 1.6, -0.05); bodyGroup.add(hood);
  }

  // Kollar & Eller
  const makeArm = (xOff) => {
    const piv = new THREE.Group(); piv.position.set(xOff, 1.52, 0);
    const r = isF ? 0.075 : 0.095;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, 0.34, 8), topMat); upper.position.y = -0.17; upper.castShadow = true; piv.add(upper);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.7, 0.32, 8), outfit === 'formal' || outfit === 'street' ? topMat : skinMat); fore.position.y = -0.46; fore.castShadow = true; piv.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(r * 0.85, 8, 8), skinMat); hand.position.y = -0.64; piv.add(hand);
    return piv;
  };
  const leftArm = makeArm(isF ? -0.3 : -0.36), rightArm = makeArm(isF ? 0.3 : 0.36);
  bodyGroup.add(leftArm, rightArm);

  // Boyun, Kafa, Kulaklar & Yüz
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.14, 8), skinMat); neck.position.y = 1.64; bodyGroup.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 14), skinMat); head.position.y = 1.84; head.castShadow = true; bodyGroup.add(head);
  const eyeMat = mkMat(0x111827, 0.2);
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat); eL.position.set(-0.08, 1.86, 0.2);
  const eR = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat); eR.position.set(0.08, 1.86, 0.2);
  bodyGroup.add(eL, eR);

  if (isF) {
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat); hairTop.position.y = 1.86; bodyGroup.add(hairTop);
    const pony = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.46, 8), hairMat); pony.position.set(0, 1.7, -0.24); pony.rotation.x = 0.35; bodyGroup.add(pony);
  } else {
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat); hairCap.position.y = 1.87; bodyGroup.add(hairCap);
  }

  // VIP Aksesuarlar
  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.2), new THREE.MeshStandardMaterial({ color: 0x111827 })); mask.position.set(0, 1.8, 0.17); mask.visible = false; bodyGroup.add(mask);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xb45309, emissiveIntensity: 0.4 })); crown.position.set(0, 2.16, 0); crown.visible = false; bodyGroup.add(crown);
  const neonArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.72, 12), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00bbf9, emissiveIntensity: 0.7, wireframe: true })); neonArmor.position.set(0, 1.28, 0); neonArmor.visible = false; bodyGroup.add(neonArmor);
  group.add(bodyGroup);

  // 3D UFO Grubu
  const ufoGroup = new THREE.Group();
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.5, 0.65, 20), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.2 })); saucer.position.y = 0.7; saucer.castShadow = true; ufoGroup.add(saucer);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.1 })); dome.position.y = 1.0; ufoGroup.add(dome);
  const ufoGlow = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.14, 8, 24), new THREE.MeshBasicMaterial({ color: 0x00f5d4 })); ufoGlow.rotation.x = Math.PI / 2; ufoGlow.position.y = 0.65; ufoGroup.add(ufoGlow);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4.5, 16, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.18, side: THREE.DoubleSide })); beam.position.y = -7.6; ufoGroup.add(beam);
  ufoGroup.visible = false; group.add(ufoGroup);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.96, 24), new THREE.MeshBasicMaterial({ color: 0xff3f34, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ring.visible = false; group.add(ring);
  const spotRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.25, 24), new THREE.MeshBasicMaterial({ color: 0xffd700, side: THREE.DoubleSide })); spotRing.rotation.x = -Math.PI / 2; spotRing.position.y = 0.1; spotRing.visible = false; group.add(spotRing);
  const slowRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.1, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })); slowRing.rotation.x = -Math.PI / 2; slowRing.position.y = 0.12; slowRing.visible = false; group.add(slowRing);

  const label = createNameSprite(name);
  group.add(label); scene.add(group);
  return { group, bodyGroup, ufoGroup, leftArm, rightArm, leftLeg, rightLeg, mats, mask, crown, neonArmor, ring, spotRing, slowRing, label };
}

const particles = [];
function spawnBurst(x, z, color, count = 18, speed = 7) {
  const mat = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), mat); m.position.set(x, 1.2, z); scene.add(m);
    const a = Math.random() * Math.PI * 2;
    particles.push({ mesh: m, vx: Math.cos(a) * speed * Math.random(), vy: 4 + Math.random() * 6, vz: Math.sin(a) * speed * Math.random(), life: 0.9 });
  }
}
function spawnLightning(x, z) {
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 28, 8), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  bolt.position.set(x, 14, z); scene.add(bolt);
  particles.push({ mesh: bolt, vx: 0, vy: 0, vz: 0, life: 0.35 });
  spawnBurst(x, z, 0x38bdf8, 22, 9);
}

// --- SEÇİMLER (CİNSİYET, KIYAFET, RENK) ---
let selectedGender = 'male', selectedOutfit = 'street', selectedColor = 0x2563eb;
window.selectGender = (g) => {
  selectedGender = g;
  document.getElementById('g-male').classList.toggle('active', g === 'male');
  document.getElementById('g-female').classList.toggle('active', g === 'female');
};
window.selectOutfit = (o) => {
  selectedOutfit = o;
  ['street', 'tactical', 'formal', 'sport'].forEach(k => document.getElementById('o-' + k).classList.toggle('active', k === o));
};
window.selectColor = (col, el) => {
  selectedColor = col;
  document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
  el.classList.add('active');
};

// --- KAMERA ---
let isFirstPerson = false, fpsYaw = 0, fpsPitch = 0;
function toggleCameraMode() {
  isFirstPerson = !isFirstPerson;
  const btn = document.getElementById('cam-btn'), ch = document.getElementById('crosshair'), hint = document.getElementById('fps-hint');
  if (isFirstPerson) {
    fpsYaw = myState.rotY; fpsPitch = 0; camera.fov = 72; camera.updateProjectionMatrix();
    btn.textContent = '👁️ [V] 1. Şahıs (FPS)'; ch.style.display = 'block'; hint.style.display = 'block';
    renderer.domElement.requestPointerLock?.();
  } else {
    camera.fov = 42; camera.updateProjectionMatrix();
    btn.textContent = '👁️ [V] Yukarıdan'; ch.style.display = 'none'; hint.style.display = 'none';
    if (document.pointerLockElement) document.exitPointerLock?.();
  }
}
document.getElementById('cam-btn').onclick = toggleCameraMode;
renderer.domElement.addEventListener('click', () => {
  if (isFirstPerson && !myState.ufo && myId && document.getElementById('shop-modal').style.display !== 'flex') renderer.domElement.requestPointerLock?.();
});
document.addEventListener('pointerlockchange', () => {
  document.getElementById('fps-hint').style.display = (isFirstPerson && !myState.ufo && document.pointerLockElement !== renderer.domElement) ? 'block' : 'none';
});
document.addEventListener('mousemove', (e) => {
  if (isFirstPerson && !myState.ufo && document.pointerLockElement === renderer.domElement) {
    fpsYaw -= e.movementX * 0.0024;
    fpsPitch = Math.max(-0.55, Math.min(0.55, fpsPitch - e.movementY * 0.002));
    myState.rotY = fpsYaw;
  }
});

// --- AĞ VE OYUN DURUMU ---
let ws = null, myId = null;
let myState = { x: 0, z: 8, rotY: 0, role: 'hider', hidden: false, spotted: false, safe: false, invis: false, slowed: false, ufo: false, coins: 500 };
let gameState = 'lobby', isNight = false, stamina = 100, spotCandidate = null;
const remotePlayers = new Map(), decoyMeshes = new Map(), smokeMeshes = new Map(), projMeshes = new Map();

window.usePower = (power) => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'use_power', power })); };
window.buyCosmetic = (item) => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'buy_cosmetic', item })); };
window.addVipCoins = () => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'add_vip_coins' })); };

document.getElementById('shop-open-btn').onclick = () => { if (document.pointerLockElement) document.exitPointerLock?.(); document.getElementById('shop-modal').style.display = 'flex'; };
document.getElementById('shop-close-btn').onclick = () => document.getElementById('shop-modal').style.display = 'none';
document.getElementById('night-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'toggle_night' })); };

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyV' && myId) toggleCameraMode();
  if ((e.code === 'Space' || e.code === 'KeyE') && spotCandidate && ws) ws.send(JSON.stringify({ type: 'spot', targetId: spotCandidate.id }));
  if (e.code === 'Digit1') window.usePower('invis');
  if (e.code === 'Digit2') window.usePower('decoy');
  if (e.code === 'Digit3') window.usePower('slow');
  if (e.code === 'Digit4') window.usePower('smoke');
  if (e.code === 'Digit5') window.usePower('ufo');
});
window.addEventListener('keyup', e => keys[e.code] = false);

function addLog(text) {
  const el = document.createElement('div'); el.className = 'log-item'; el.textContent = text;
  const log = document.getElementById('log'); log.appendChild(el);
  if (log.children.length > 5) log.firstChild.remove();
  setTimeout(() => el.remove(), 7000);
}

function applyDayNight(night) {
  isNight = night;
  scene.background = new THREE.Color(night ? 0x070b14 : 0x82c8f0);
  scene.fog.color = new THREE.Color(night ? 0x070b14 : 0x9bd6f2);
  scene.fog.density = night ? 0.018 : 0.0068;
  hemiLight.intensity = night ? 0.16 : 0.85;
  sunLight.intensity = night ? 0.12 : 1.38;
  streetLights.forEach(l => l.intensity = night ? 2.4 : 0);
  document.getElementById('night-btn').textContent = night ? '☀️ Gündüz Modu' : '🌙 Gece Modu';
}

document.getElementById('join-btn').onclick = () => {
  const name = document.getElementById('name-input').value.trim() || 'Oyuncu';
  const room = document.getElementById('room-input').value.trim() || '1001';
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${proto}//${location.host}`);

  ws.onopen = () => ws.send(JSON.stringify({
    type: 'join', name, room, gender: selectedGender, outfit: selectedOutfit, color: selectedColor
  }));

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.type === 'welcome') {
      myId = data.id;
      document.getElementById('join-screen').style.display = 'none';
      document.getElementById('hud').style.display = 'flex';
      document.getElementById('power-bar').style.display = 'flex';
      document.getElementById('stamina-wrap').style.display = 'block';
      document.getElementById('minimap-wrap').style.display = 'block';
      document.getElementById('room-label').textContent = data.room;
    }
    if (data.type === 'system') addLog(data.text);
    if (data.type === 'fx') {
      playFxSound(data.fx);
      if (data.fx === 'lightning') spawnLightning(data.x, data.z);
      if (data.fx === 'confetti') spawnBurst(data.x, data.z, 0xfbbf24, 28, 10);
      if (data.fx === 'decoy_bust') spawnBurst(data.x, data.z, 0xe84393, 24, 8);
      if (data.fx === 'slow_hit') spawnBurst(data.x, data.z, 0x38bdf8, 16, 6);
    }

    if (data.type === 'state') {
      if (data.isNight !== isNight) applyDayNight(data.isNight);
      gameState = data.state;
      document.getElementById('count-label').textContent = data.players.length;
      document.getElementById('night-btn').style.display = data.state === 'lobby' ? 'inline-block' : 'none';

      const timerEl = document.getElementById('timer'), startBtn = document.getElementById('start-btn');
      if (data.state === 'lobby') { timerEl.textContent = 'LOBİ'; startBtn.style.display = 'inline-block'; }
      else if (data.state === 'ended') { timerEl.textContent = data.winner; startBtn.style.display = 'inline-block'; }
      else { timerEl.textContent = `${data.state === 'hiding' ? 'SAKLAN: ' : 'ARA: '}${data.timer}s`; startBtn.style.display = 'none'; }

      const activeIds = new Set();
      data.players.forEach(p => {
        activeIds.add(p.id);
        if (!remotePlayers.has(p.id)) {
          remotePlayers.set(p.id, {
            id: p.id, name: p.name, meshObj: createPlayerMesh(p.name, p.color, p.gender, p.outfit),
            targetX: p.x, targetZ: p.z, targetRotY: p.rotY, moving: false
          });
          if (p.id === myId) { myState.x = p.x; myState.z = p.z; }
        }
        const e = remotePlayers.get(p.id);
        Object.assign(e, { role: p.role, hidden: p.hidden, spotted: p.spotted, safe: p.safe, invis: p.invis, slowed: p.slowed, ufo: p.ufo, skin: p.skin, trail: p.trail });

        if (p.id === myId) {
          if (myState.role !== p.role && data.state === 'hiding') { myState.x = p.x; myState.z = p.z; }
          Object.assign(myState, { role: p.role, spotted: p.spotted, safe: p.safe, invis: p.invis, slowed: p.slowed, ufo: p.ufo, coins: p.coins });
          document.getElementById('coin-badge').textContent = `🪙 ${p.coins} Altın`;

          const rb = document.getElementById('role-badge');
          if (p.role === 'seeker') { rb.textContent = 'ROL: EBE (Gör & SOBE!)'; rb.style.color = '#ff5e57'; }
          else if (p.role === 'caught') { rb.textContent = 'ROL: EBELENDİN'; rb.style.color = '#94a3b8'; }
          else { rb.textContent = 'ROL: SAKLANAN'; rb.style.color = '#38ef7d'; }

          const blind = document.getElementById('blind-overlay');
          if (data.state === 'hiding' && p.role === 'seeker') { blind.style.display = 'flex'; document.getElementById('blind-timer').textContent = data.timer; }
          else blind.style.display = 'none';
        } else {
          e.moving = Math.hypot(p.x - e.targetX, p.z - e.targetZ) > 0.05;
          e.targetX = p.x; e.targetZ = p.z; e.targetRotY = p.rotY;
        }
      });
      for (const [id, e] of remotePlayers.entries()) {
        if (!activeIds.has(id)) { scene.remove(e.meshObj.group); remotePlayers.delete(id); }
      }

      const decIds = new Set();
      (data.decoys || []).forEach(d => {
        decIds.add(d.id);
        if (!decoyMeshes.has(d.id)) {
          const m = createPlayerMesh(d.name, d.color, d.gender, d.outfit);
          m.mask.visible = d.skin === 'skin_mask'; m.crown.visible = d.skin === 'skin_crown'; m.neonArmor.visible = d.skin === 'skin_neon';
          decoyMeshes.set(d.id, { id: d.id, name: d.name, meshObj: m, x: d.x, z: d.z, rotY: d.rotY });
        }
        const dm = decoyMeshes.get(d.id); dm.x = d.x; dm.z = d.z; dm.rotY = d.rotY;
      });
      for (const [id, dm] of decoyMeshes.entries()) {
        if (!decIds.has(id)) { scene.remove(dm.meshObj.group); decoyMeshes.delete(id); }
      }

      const smkIds = new Set();
      (data.smokes || []).forEach(s => {
        smkIds.add(s.id);
        if (!smokeMeshes.has(s.id)) {
          const sm = new THREE.Mesh(new THREE.SphereGeometry(5.5, 14, 14), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.78, roughness: 1 }));
          sm.position.set(s.x, 2.2, s.z); scene.add(sm); smokeMeshes.set(s.id, sm);
        }
      });
      for (const [id, sm] of smokeMeshes.entries()) {
        if (!smkIds.has(id)) { scene.remove(sm); smokeMeshes.delete(id); }
      }

      const prjIds = new Set();
      (data.projectiles || []).forEach(pr => {
        prjIds.add(pr.id);
        if (!projMeshes.has(pr.id)) {
          const pm = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          scene.add(pm); projMeshes.set(pr.id, pm);
        }
        projMeshes.get(pr.id).position.set(pr.x, 1.1, pr.z);
      });
      for (const [id, pm] of projMeshes.entries()) {
        if (!prjIds.has(id)) { scene.remove(pm); projMeshes.delete(id); }
      }
    }
  };
};

document.getElementById('start-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'start' })); };

function resolveCollisions(x, z, radius = 0.55) {
  let nx = x, nz = z;
  for (const c of colliders) {
    const dx = nx - c.cx, dz = nz - c.cz, cos = Math.cos(c.angle), sin = Math.sin(c.angle);
    const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
    const clx = Math.max(-c.hw, Math.min(lx, c.hw)), clz = Math.max(-c.hd, Math.min(lz, c.hd));
    const ex = lx - clx, ez = lz - clz, dSq = ex * ex + ez * ez;
    if (dSq < radius * radius) {
      const dist = Math.sqrt(dSq) || 0.001, push = radius - dist;
      const plx = (ex / dist) * push, plz = (ez / dist) * push;
      nx += plx * cos + plz * sin; nz += -plx * sin + plz * cos;
    }
  }
  return { x: nx, z: nz };
}

const mapCanvas = document.getElementById('minimap'), mapCtx = mapCanvas.getContext('2d');
function drawMinimap(now) {
  const S = mapCanvas.width, toM = v => ((v + 100) / 200) * S, sc = S / 200;
  mapCtx.fillStyle = isNight ? '#13261b' : '#38703b'; mapCtx.fillRect(0, 0, S, S);
  mapCtx.fillStyle = '#475569';
  mapRoads.forEach(r => { mapCtx.save(); mapCtx.translate(toM(r.cx), toM(r.cz)); mapCtx.rotate(-r.angle); mapCtx.fillRect((-r.w/2)*sc, (-r.l/2)*sc, r.w*sc, r.l*sc); mapCtx.restore(); });
  mapCtx.fillStyle = '#ffd700'; mapCtx.beginPath(); mapCtx.arc(S/2, S/2, 5.2*sc, 0, Math.PI*2); mapCtx.fill();
  mapHouses.forEach(h => { mapCtx.save(); mapCtx.translate(toM(h.cx), toM(h.cz)); mapCtx.rotate(-h.angle); mapCtx.fillStyle = '#' + h.color.toString(16).padStart(6,'0'); mapCtx.fillRect((-h.w/2)*sc, (-h.d/2)*sc, h.w*sc, h.d*sc); mapCtx.restore(); });

  for (const [id, e] of remotePlayers.entries()) {
    if (id === myId) continue;
    if (e.invis && myState.role === 'seeker') continue;
    const px = e.meshObj.group.position.x, pz = e.meshObj.group.position.z;
    const dist = Math.hypot(px - myState.x, pz - myState.z);
    let show = (gameState === 'lobby' || gameState === 'ended' || myState.role === 'caught' || e.spotted || e.ufo);
    if (myState.role === 'hider' && (e.role === 'hider' || (e.role === 'seeker' && dist < 35))) show = true;
    if (myState.role === 'seeker' && e.role === 'hider' && !e.hidden && dist < (myState.ufo ? 35 : 22)) show = true;
    if (!show) continue;
    mapCtx.fillStyle = e.ufo ? '#00f5d4' : (e.role === 'seeker' ? '#ff3f34' : (e.spotted ? '#ffd700' : '#38ef7d'));
    mapCtx.beginPath(); mapCtx.arc(toM(px), toM(pz), e.ufo ? 5 : 3.6, 0, Math.PI*2); mapCtx.fill();
  }
  if (myId) {
    const mx = toM(myState.x), mz = toM(myState.z);
    mapCtx.save(); mapCtx.translate(mx, mz); mapCtx.rotate(-myState.rotY + Math.PI);
    mapCtx.fillStyle = '#ffffff'; mapCtx.beginPath(); mapCtx.moveTo(0,-6); mapCtx.lineTo(4,4.5); mapCtx.lineTo(0,2); mapCtx.lineTo(-4,4.5); mapCtx.closePath(); mapCtx.fill(); mapCtx.restore();
  }
}

let lastTime = performance.now(), lastNetSend = 0, lastTrail = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  sobeCrystal.rotation.y = now * 0.002;
  sobeCrystal.position.y = 6.7 + Math.sin(now * 0.003) * 0.45;
  hideSpots.forEach(b => b.group.rotation.z = Math.sin(now * 0.002 + b.phase) * 0.035);

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i]; pt.life -= dt;
    pt.mesh.position.x += pt.vx * dt; pt.mesh.position.y += pt.vy * dt; pt.mesh.position.z += pt.vz * dt;
    if (pt.vy !== 0) pt.vy -= 14 * dt;
    if (pt.life <= 0) { scene.remove(pt.mesh); particles.splice(i, 1); }
  }

  let isMovingLocally = false;
  const canMove = myId && !(gameState === 'hiding' && myState.role === 'seeker');
  if (canMove) {
    let dx = 0, dz = 0;
    if (isFirstPerson && !myState.ufo) {
      let fwd = 0, strafe = 0;
      if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
      if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
      if (keys['KeyA'] || keys['ArrowLeft']) strafe += 1;
      if (keys['KeyD'] || keys['ArrowRight']) strafe -= 1;
      dx = Math.sin(fpsYaw) * fwd + Math.cos(fpsYaw) * strafe;
      dz = Math.cos(fpsYaw) * fwd - Math.sin(fpsYaw) * strafe;
      myState.rotY = fpsYaw;
    } else {
      if (keys['KeyW'] || keys['ArrowUp']) dz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) dz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    }

    if (dx !== 0 || dz !== 0) {
      isMovingLocally = true;
      const len = Math.hypot(dx, dz); dx /= len; dz /= len;
      const sprinting = (keys['ShiftLeft'] || keys['ShiftRight']) && stamina > 5;
      stamina = sprinting ? Math.max(0, stamina - 32 * dt) : Math.min(100, stamina + 20 * dt);

      let baseSpeed = myState.ufo ? 18.0 : (myState.role === 'seeker' ? 10.6 : 9.8);
      if (myState.slowed && !myState.ufo) baseSpeed *= 0.5;
      const speed = sprinting ? baseSpeed * 1.45 : baseSpeed;

      const nextX = myState.x + dx * speed * dt, nextZ = myState.z + dz * speed * dt;
      if (myState.role === 'caught' || myState.ufo) {
        myState.x = Math.max(-98, Math.min(98, nextX)); myState.z = Math.max(-98, Math.min(98, nextZ));
      } else {
        const res = resolveCollisions(nextX, nextZ); myState.x = res.x; myState.z = res.z;
      }
      if (!isFirstPerson || myState.ufo) myState.rotY = Math.atan2(dx, dz);
    } else stamina = Math.min(100, stamina + 26 * dt);

    document.getElementById('stamina-bar').style.width = `${stamina}%`;
    myState.hidden = !myState.ufo && hideSpots.some(b => Math.hypot(myState.x - b.x, myState.z - b.z) < b.radius * 0.92);

    if (ws && ws.readyState === WebSocket.OPEN && now - lastNetSend > 50) {
      ws.send(JSON.stringify({ type: 'move', x: myState.x, z: myState.z, rotY: myState.rotY, hidden: myState.hidden }));
      lastNetSend = now;
    }
  }

  fadeRoofs.forEach(h => {
    let targetOp = 1.0;
    if (!isFirstPerson && !myState.ufo) {
      const dx = myState.x - h.cx, dz = myState.z - h.cz, cos = Math.cos(h.angle), sin = Math.sin(h.angle);
      const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
      if (Math.abs(lx) < h.hw && Math.abs(lz) < h.hd) targetOp = 0.1;
    }
    h.roofMat.opacity += (targetOp - h.roofMat.opacity) * 10 * dt;
  });

  spotCandidate = null;
  let bestSpotDist = Infinity, anySpotted = false, seekerObj = null;

  for (const [id, e] of remotePlayers.entries()) {
    const m = e.meshObj;
    const moving = id === myId ? isMovingLocally : e.moving;
    const targetY = e.ufo ? 15.5 : 0;

    if (id === myId) { m.group.position.x = myState.x; m.group.position.z = myState.z; m.group.rotation.y = myState.rotY; }
    else {
      m.group.position.x += (e.targetX - m.group.position.x) * 14 * dt;
      m.group.position.z += (e.targetZ - m.group.position.z) * 14 * dt;
      m.group.rotation.y = e.targetRotY;
    }
    m.group.position.y += (targetY - m.group.position.y) * 6 * dt;

    m.ufoGroup.visible = Boolean(e.ufo);
    if (e.ufo) m.ufoGroup.rotation.y = now * 0.003;

    if (moving && !e.ufo) {
      const swing = Math.sin(now * 0.014) * 0.65;
      m.leftLeg.rotation.x = swing; m.rightLeg.rotation.x = -swing;
      m.leftArm.rotation.x = -swing * 0.8; m.rightArm.rotation.x = swing * 0.8;
      m.bodyGroup.position.y = Math.abs(Math.sin(now * 0.014)) * 0.06;
    } else {
      m.leftLeg.rotation.x *= 0.8; m.rightLeg.rotation.x *= 0.8;
      m.leftArm.rotation.x *= 0.8; m.rightArm.rotation.x *= 0.8;
      m.bodyGroup.position.y = 0;
    }

    m.mask.visible = e.skin === 'skin_mask';
    m.crown.visible = e.skin === 'skin_crown';
    m.neonArmor.visible = e.skin === 'skin_neon';
    m.ring.visible = e.role === 'seeker' && !e.ufo;
    m.spotRing.visible = Boolean(e.spotted);
    m.slowRing.visible = Boolean(e.slowed);
    if (e.spotted) anySpotted = true;
    if (e.role === 'seeker') seekerObj = m.group;

    if (moving && e.trail && e.trail !== 'none' && !e.invis && !e.ufo && now - lastTrail > 90) {
      const col = e.trail === 'trail_fire' ? 0xff6b00 : 0xfbbf24;
      const pm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: col }));
      pm.position.set(m.group.position.x, 0.2, m.group.position.z); scene.add(pm);
      particles.push({ mesh: pm, vx: 0, vy: 1.2, vz: 0, life: 0.45 });
      if (id === myId) lastTrail = now;
    }

    const distToMe = Math.hypot(m.group.position.x - myState.x, m.group.position.z - myState.z);
    let visible = true, opacity = 1.0;

    if (id === myId && isFirstPerson && !myState.ufo) visible = false;
    else if (e.role === 'caught') { opacity = 0.28; if (id !== myId && myState.role !== 'caught') visible = false; }
    else if (e.invis) {
      if (id === myId) opacity = 0.25;
      else if (myState.role === 'seeker') visible = false;
      else opacity = 0.35;
    } else if (e.hidden && e.role === 'hider') {
      if (id === myId) opacity = 0.42;
      else if (myState.role === 'seeker' && distToMe > 5.5 && !e.spotted) visible = false;
      else opacity = 0.55;
    }

    m.group.visible = visible;
    m.mats.forEach(mat => mat.opacity = opacity);

    if (gameState === 'seeking' && myState.role === 'seeker' && id !== myId && e.role === 'hider' && !e.spotted && !e.safe && !e.invis) {
      const maxR = e.hidden ? 5.5 : (myState.ufo ? 26.0 : 18.0);
      if (distToMe <= maxR && distToMe < bestSpotDist) { bestSpotDist = distToMe; spotCandidate = e; }
    }
  }

  for (const [id, dm] of decoyMeshes.entries()) {
    const m = dm.meshObj;
    m.group.position.x += (dm.x - m.group.position.x) * 12 * dt;
    m.group.position.z += (dm.z - m.group.position.z) * 12 * dt;
    m.group.rotation.y = dm.rotY;
    const sw = Math.sin(now * 0.012) * 0.55;
    m.leftLeg.rotation.x = sw; m.rightLeg.rotation.x = -sw;
    m.leftArm.rotation.x = -sw * 0.7; m.rightArm.rotation.x = sw * 0.7;

    if (gameState === 'seeking' && myState.role === 'seeker') {
      const d = Math.hypot(dm.x - myState.x, dm.z - myState.z);
      if (d <= (myState.ufo ? 26.0 : 18.0) && d < bestSpotDist) { bestSpotDist = d; spotCandidate = { id: dm.id, name: dm.name }; }
    }
  }

  if (isNight && seekerObj) {
    flashlight.intensity = 3.2;
    flashlight.position.set(seekerObj.position.x, seekerObj.position.y + 2.2, seekerObj.position.z);
    flashlight.target.position.set(seekerObj.position.x + Math.sin(seekerObj.rotation.y) * 14, 0.5, seekerObj.position.z + Math.cos(seekerObj.rotation.y) * 14);
  } else flashlight.intensity = 0;

  const banner = document.getElementById('action-banner');
  if (myState.spotted) {
    banner.style.display = 'block'; banner.style.background = '#ff3f34'; banner.style.color = '#fff';
    banner.textContent = '⚠️ GÖRÜLDÜN! MERKEZDEKİ SOBE NOKTASINA EBEDEN ÖNCE KOŞ!';
  } else if (myState.ufo) {
    banner.style.display = 'block'; banner.style.background = '#00f5d4'; banner.style.color = '#082f49';
    banner.textContent = spotCandidate ? `🛸 UFO TARAMASI: ${spotCandidate.name} GÖRÜNDÜ! [BOŞLUK / E] BAS!` : '🛸 UFO AKTİF! MAHALLEYİ GÖKYÜZÜNDEN TARA!';
  } else if (myState.invis) {
    banner.style.display = 'block'; banner.style.background = '#8b5cf6'; banner.style.color = '#fff';
    banner.textContent = '👻 VIP GÖRÜNMEZLİK AKTİF! EBE SENİ GÖREMEZ!';
  } else if (spotCandidate) {
    banner.style.display = 'block'; banner.style.background = '#ffd700'; banner.style.color = '#111827';
    banner.textContent = `👀 ${spotCandidate.name} GÖRÜNDÜ! [BOŞLUK / E] BAS!`;
  } else if (myState.role === 'seeker' && anySpotted && gameState === 'seeking') {
    banner.style.display = 'block'; banner.style.background = '#ff9f43'; banner.style.color = '#111827';
    banner.textContent = '🔥 İŞARETLEDİN! MERKEZDEKİ SOBE NOKTASINA KOŞ!';
  } else if (myState.slowed) {
    banner.style.display = 'block'; banner.style.background = '#0284c7'; banner.style.color = '#fff';
    banner.textContent = '❄️ BUZ SİLAHIYLA VURULDUN! YAVAŞLADIN!';
  } else if (myState.hidden && myState.role === 'hider') {
    banner.style.display = 'block'; banner.style.background = 'rgba(16,185,129,0.92)'; banner.style.color = '#052e16';
    banner.textContent = '🌿 GİZLENDİN';
  } else banner.style.display = 'none';

  sunLight.position.set(myState.x + 28, 46, myState.z + 24);
  sunLight.target.position.set(myState.x, 0, myState.z);

  if (myState.ufo) {
    camera.position.x += (myState.x - camera.position.x) * 6 * dt;
    camera.position.y += (48 - camera.position.y) * 5 * dt;
    camera.position.z += ((myState.z + 28) - camera.position.z) * 6 * dt;
    camera.lookAt(myState.x, 0, myState.z);
  } else if (isFirstPerson) {
    const bob = isMovingLocally ? Math.sin(now * 0.015) * 0.07 : 0;
    camera.position.set(myState.x, 1.84 + bob, myState.z);
    camera.lookAt(
      myState.x + Math.sin(fpsYaw) * Math.cos(fpsPitch) * 10,
      1.84 + Math.sin(fpsPitch) * 10,
      myState.z + Math.cos(fpsYaw) * Math.cos(fpsPitch) * 10
    );
  } else {
    camera.position.x += (myState.x - camera.position.x) * 8 * dt;
    camera.position.y += (22.5 - camera.position.y) * 6 * dt;
    camera.position.z += ((myState.z + 20) - camera.position.z) * 8 * dt;
    camera.lookAt(myState.x, 0, myState.z);
  }

  renderer.render(scene, camera);
  if (myId) drawMinimap(now);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate(performance.now());
