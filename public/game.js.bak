// --- DAHİLİ SES SENTEZLEYİCİ VE ORTAM SESİ (Web Audio API) ---
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let ambientStarted = false;
let isMuted = false;
let ambientGain = null;
function toggleSound() {
  isMuted = !isMuted;
  if (ambientGain) ambientGain.gain.value = isMuted ? 0 : 0.018;
  const btn = document.getElementById("sound-btn");
  if (btn) btn.textContent = isMuted ? "🔇 Sessiz" : "🔊 Ses";
}

function playTone(freq, type = 'sine', dur = 0.15, vol = 0.12) {
  if (isMuted) return;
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

function startAmbientAudio() {
  if (ambientStarted) return;
  ambientStarted = true;
  try {
    if (!audioCtx) audioCtx = new AudioCtx();
    // Çok kısık rüzgar hışırtısı
    const bufSize = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const noise = audioCtx.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 320;
    const gain = audioCtx.createGain(); gain.gain.value = isMuted ? 0 : 0.018; ambientGain = gain;
    noise.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
    noise.start();

    // Gündüz kuş, gece cırcır böceği
    setInterval(() => {
      if (!myId || Math.random() > 0.45) return;
      if (!isNight) {
        const f = 2200 + Math.random() * 900;
        playTone(f, 'sine', 0.08, 0.02);
        setTimeout(() => playTone(f + 350, 'sine', 0.1, 0.018), 90);
      } else {
        playTone(4200, 'sine', 0.05, 0.012);
        setTimeout(() => playTone(4200, 'sine', 0.05, 0.012), 70);
      }
    }, 3200);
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

// --- SAHNE, GÖKYÜZÜ KUBBESİ VE GERÇEK YANSIMA (PMREM) ---
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd89c6a, 0.0034);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 460);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.domElement.id = 'game-canvas';
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.physicallyCorrectLights = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
document.body.appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
let skyMesh = null;

function createSkyTexture(night) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (night) {
    grad.addColorStop(0.0, '#040814');
    grad.addColorStop(0.5, '#0b152b');
    grad.addColorStop(0.75, '#132240');
    grad.addColorStop(1.0, '#09101f');
  } else {
    grad.addColorStop(0.0, '#1e64b5');
    grad.addColorStop(0.45, '#6cb8eb');
    grad.addColorStop(0.68, '#d9eefc');
    grad.addColorStop(0.82, '#ffe4c4');
    grad.addColorStop(1.0, '#789670');
  }
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 512, 256);

  if (night) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 240; i++) {
      ctx.globalAlpha = 0.3 + Math.random() * 0.7;
      ctx.fillRect(Math.random() * 512, Math.random() * 145, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;
  } else {
    // Güneş parlaması
    const sg = ctx.createRadialGradient(380, 95, 4, 380, 95, 52);
    sg.addColorStop(0, 'rgba(255,252,235,1)');
    sg.addColorStop(0.3, 'rgba(255,240,200,0.45)');
    sg.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = sg; ctx.fillRect(320, 35, 120, 120);
  }
  return new THREE.CanvasTexture(c);
}

const hdrCache = {};
const rgbeLoader = new THREE.RGBELoader();
rgbeLoader.setDataType(THREE.UnsignedByteType);

function updateSkyEnvironment(night) {
  const key = night ? "night" : "day";
  const applyHDR = (hdrTex) => {
    hdrTex.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = hdrTex;
    scene.environment = pmrem.fromEquirectangular(hdrTex).texture;
    if (skyMesh) skyMesh.visible = false;
  };
  if (hdrCache[key]) {
    applyHDR(hdrCache[key]);
    return;
  }
  rgbeLoader.load("/assets/polyhaven/hdri/" + key + ".hdr", (tex) => {
    hdrCache[key] = tex;
    if ((key === "night") === isNight) applyHDR(tex);
  });
  const skyTex = createSkyTexture(night);
  if (!skyMesh) {
    skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(360, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    scene.add(skyMesh);
  } else {
    skyMesh.material.map = skyTex;
    skyMesh.material.needsUpdate = true;
  }
  // Cam ve metal yüzeyler için gerçek yansıma haritası
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(
    new THREE.SphereGeometry(50, 16, 12),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  ));
  scene.environment = pmrem.fromScene(envScene).texture;
}
updateSkyEnvironment(false);

const hemiLight = new THREE.HemisphereLight(0xffdfc2, 0x4a4230, 0.45);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xff9d5c, 1.45);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 1024; sunLight.shadow.mapSize.height = 1024;
sunLight.shadow.camera.left = -44; sunLight.shadow.camera.right = 44;
sunLight.shadow.camera.top = 44; sunLight.shadow.camera.bottom = -44;
sunLight.shadow.near = 5; sunLight.shadow.camera.far = 125;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight); scene.add(sunLight.target);

const flashlight = new THREE.SpotLight(0xfff5cc, 0, 36, Math.PI / 5, 0.45, 1.2);
flashlight.castShadow = false;
scene.add(flashlight); scene.add(flashlight.target);

// (Uzak dağlar gerçek 3D engebeli arazi ve Safari Sunset ufkuyla değiştirildi)

// --- YÜKSEK DETAYLI PROSEDÜREL DOKULAR ---
function makeTex(size, drawFn, repeat = 1) {
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  drawFn(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat, repeat);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

const microBumpTex = makeTex(256, (ctx, s) => {
  const img = ctx.createImageData(s, s);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 105 + Math.floor(Math.random() * 48);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}, 8);
microBumpTex.encoding = THREE.LinearEncoding;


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


// --- POLY HAVEN GERÇEK PBR DOKU YÜKLEYİCİ ---
const phLoader = new THREE.TextureLoader();
const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
function loadPHTex(url, rx, ry, isColor) {
  const t = phLoader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = maxAniso;
  if (isColor) t.encoding = THREE.sRGBEncoding;
  return t;
}
function loadPolyHavenPBR(name, rx = 1, ry = 1) {
  return {
    map: loadPHTex("/assets/polyhaven/" + name + "/diff.jpg", rx, ry, true),
    normalMap: loadPHTex("/assets/polyhaven/" + name + "/nor_gl.jpg", rx, ry, false),
    roughnessMap: loadPHTex("/assets/polyhaven/" + name + "/rough.jpg", rx, ry, false)
  };
}


// --- POLY HAVEN GERÇEK 3D MODEL (.gltf) YÜKLEYİCİ ---
const gltfLoader = new THREE.GLTFLoader();
const dracoLoader = new THREE.DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.4.1/');
gltfLoader.setDRACOLoader(dracoLoader);

const customGLBCache = {};
const customGLBQueue = {};

function placeCustomGLB(filename, targetSize, fitAxis, x, z, angle, fallbackObj) {
  const url = '/assets/models/' + filename;
  const attach = (template) => {
    const clone = template.clone();
    clone.position.set(x, 0, z);
    clone.rotation.y = angle;
    scene.add(clone);
    if (fallbackObj) {
      fallbackObj.visible = false;
      const _pc = parkedCars.find(p => p.mesh === fallbackObj);
      if (_pc) _pc.loadedClone = clone;
    }
  };

  if (customGLBCache[url] === 'missing') return;
  if (customGLBCache[url]) { attach(customGLBCache[url]); return; }

  if (!customGLBQueue[url]) {
    customGLBQueue[url] = [attach];
    gltfLoader.load(url, (gltf) => {
      const root = gltf.scene;
      root.traverse(n => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      // X ve Z ekseninde ortala, tabanı y=0'a oturt
      root.position.x -= center.x;
      root.position.z -= center.z;
      root.position.y -= box.min.y;

      const refDim = fitAxis === 'maxXZ' ? Math.max(size.x, size.z) : size.y;
      const scale = targetSize / (refDim || 1);

      const wrapper = new THREE.Group();
      wrapper.add(root);
      wrapper.scale.setScalar(scale);

      customGLBCache[url] = wrapper;
      customGLBQueue[url].forEach(fn => fn(wrapper));
      customGLBQueue[url] = [];
    }, undefined, () => {
      customGLBCache[url] = 'missing';
      customGLBQueue[url] = [];
    });
  } else {
    customGLBQueue[url].push(attach);
  }
}
const phModelCache = {};
const phModelQueue = {};

function placePHModel(slot, targetHeight, x, z, angle = 0, fallbackObj = null) {
  const attach = (template) => {
    const clone = template.clone();
    clone.position.set(x, 0, z);
    clone.rotation.y = angle;
    scene.add(clone);
    if (fallbackObj) fallbackObj.visible = false;
  };

  if (phModelCache[slot]) { attach(phModelCache[slot]); return; }
  if (!phModelQueue[slot]) {
    phModelQueue[slot] = [attach];
    gltfLoader.load("/assets/polyhaven/models/" + slot + "/model.gltf", (gltf) => {
      const root = gltf.scene;
      root.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3(); const center = new THREE.Vector3();
      box.getSize(size); box.getCenter(center);
      root.position.x -= center.x; root.position.z -= center.z; root.position.y -= box.min.y;
      const refDim = slot === "crate" ? Math.max(size.x, size.y, size.z) : size.y;
      const scale = (slot === "crate" ? 2.1 : targetHeight) / (refDim || 1);
      const holder = new THREE.Group(); holder.add(root); holder.scale.setScalar(scale);
      phModelCache[slot] = holder;
      phModelQueue[slot].forEach(fn => fn(holder));
      phModelQueue[slot] = [];
      return;
      const wrapper = new THREE.Group();
      wrapper.add(root);
      phModelCache[slot] = wrapper;
      phModelQueue[slot].forEach(fn => fn(wrapper));
      phModelQueue[slot] = [];
    }, undefined, () => {});
  } else {
    phModelQueue[slot].push(attach);
  }
}

// Geniş Vadi Zemini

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


const parkedCars = [];
const colliders = [], fadeRoofs = [], hideSpots = [], mapRoads = [], mapHouses = [], streetLights = [], nightWindowMats = [], lampCones = [];

function addBox(cx, cz, w, h, d, color, angle = 0, hasCollision = true, matOverride = null, yOffset = 0) {
  const mat = matOverride || new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(cx, yOffset + h / 2, cz);
  mesh.rotation.y = angle; mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
  if (hasCollision) colliders.push({ cx, cz, hw: w / 2, hd: d / 2, angle });
  return mesh;
}

const borderMat = new THREE.MeshStandardMaterial({ color: 0x8a949e, ...loadPolyHavenPBR("plaster", 24, 1), roughness: 0.95 });
addBox(0, -100, 204, 3.2, 1.8, 0x64748b, 0, true, borderMat);
addBox(0, 100, 204, 3.2, 1.8, 0x64748b, 0, true, borderMat);
addBox(-100, 0, 1.8, 3.2, 204, 0x64748b, 0, true, borderMat);
addBox(100, 0, 1.8, 3.2, 204, 0x64748b, 0, true, borderMat);

const ANG_HEYDAR = -0.36, ANG_NERIMAN = -0.40;

function addRoad(cx, cz, width, length, angle) {
  const sw = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 3.6, length),
    new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("sidewalk", 2, Math.round(length / 4)), roughness: 0.95 })
  );
  sw.rotation.x = -Math.PI / 2; sw.rotation.z = angle; sw.position.set(cx, 0.02, cz); sw.receiveShadow = true; scene.add(sw);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("asphalt", 1.5, Math.round(length / 6)), normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.92 })
  );
  road.rotation.x = -Math.PI / 2; road.rotation.z = angle; road.position.set(cx, 0.036, cz); road.receiveShadow = true; scene.add(road);

  // Asfalt üstü kesik şerit çizgileri
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.8 });
  const dashGroup = new THREE.Group();
  for (let z = -length / 2 + 4; z < length / 2 - 4; z += 7) {
    if (Math.hypot(cx + Math.sin(angle) * z, cz + Math.cos(angle) * z) < 10) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.8), dashMat);
    d.rotation.x = -Math.PI / 2; d.position.set(0, 0.042, z);
    dashGroup.add(d);
  }
  dashGroup.position.set(cx, 0, cz); dashGroup.rotation.y = angle; scene.add(dashGroup);

  mapRoads.push({ cx, cz, w: width, l: length, angle });
}

addRoad(0, 0, 9.2, 225, ANG_HEYDAR);
addRoad(0, 0, 7.6, 225, ANG_NERIMAN + Math.PI / 2);
addRoad(50, -56, 6.2, 130, ANG_NERIMAN + Math.PI / 2);
addRoad(-52, 54, 6.2, 130, ANG_NERIMAN + Math.PI / 2);

// Yaya Geçitleri (Zebra) & Rögar Kapakları
function addCrosswalk(cx, cz, angle, width = 7.2) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (let i = -3; i <= 3; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.8), mat);
    s.rotation.x = -Math.PI / 2; s.position.set(i * (width / 7), 0.045, 0);
    g.add(s);
  }
  g.position.set(cx, 0, cz); g.rotation.y = angle; scene.add(g);
}
addCrosswalk(Math.sin(ANG_HEYDAR) * 11, Math.cos(ANG_HEYDAR) * 11, ANG_HEYDAR, 8.2);
addCrosswalk(-Math.sin(ANG_HEYDAR) * 11, -Math.cos(ANG_HEYDAR) * 11, ANG_HEYDAR, 8.2);
addCrosswalk(Math.cos(ANG_NERIMAN) * 11, -Math.sin(ANG_NERIMAN) * 11, ANG_NERIMAN + Math.PI / 2, 6.8);
addCrosswalk(-Math.cos(ANG_NERIMAN) * 11, Math.sin(ANG_NERIMAN) * 11, ANG_NERIMAN + Math.PI / 2, 6.8);

const manholeMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7, roughness: 0.4 });
[[2, 18], [-2, -20], [22, -9], [-24, 9]].forEach(([x, z]) => {
  const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 14), manholeMat);
  mh.position.set(x, 0.035, z); scene.add(mh);
});

const intersection = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.8, 0.08, 32), new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("asphalt", 3, 3), roughness: 0.92 }));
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

function addBuilding(cx, cz, w, d, angle, wallColor, roofColor, label = '', height = 3.9) {
  const t = 0.55, doorW = 2.8, cos = Math.cos(angle), sin = Math.sin(angle);
  const toW = (lx, lz) => ({ x: cx + lx * cos + lz * sin, z: cz - lx * sin + lz * cos });
  const wMat = new THREE.MeshStandardMaterial({ color: wallColor, ...loadPolyHavenPBR("plaster", 2, 1), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.94 });
  const isLitHouse = Math.random() < 0.72;
  const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.08, metalness: 0.9, emissive: 0xffb347, emissiveIntensity: 0 });
  if (isLitHouse) nightWindowMats.push(winGlassMat);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });

  let p = toW(0, -d / 2); addBox(p.x, p.z, w, height, t, wallColor, angle, true, wMat);
  p = toW(-w / 2, 0); addBox(p.x, p.z, t, height, d, wallColor, angle, true, wMat);
  p = toW(w / 2, 0); addBox(p.x, p.z, t, height, d, wallColor, angle, true, wMat);
  const segW = Math.max(0.8, (w - doorW) / 2);
  p = toW(-w / 2 + segW / 2, d / 2); addBox(p.x, p.z, segW, height, t, wallColor, angle, true, wMat);
  p = toW(w / 2 - segW / 2, d / 2); addBox(p.x, p.z, segW, height, t, wallColor, angle, true, wMat);
  p = toW(0, d / 2); addBox(p.x, p.z, doorW + 0.4, 0.72, t + 0.08, 0x4b5563, angle, false, null, height - 0.72);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x8b6248, ...loadPolyHavenPBR("wood", 1, 1), roughness: 0.8 });
  p = toW(0, d / 2 + 0.06); addBox(p.x, p.z, 1.45, 2.45, 0.16, 0x563b2d, angle, false, doorMat, 0);
  const handle = toW(0.48, d / 2 + 0.16); addBox(handle.x, handle.z, 0.07, 0.12, 0.06, 0xc5a66b, angle, false, new THREE.MeshStandardMaterial({ color: 0xc5a66b, metalness: 0.82, roughness: 0.25 }), 1.1);
  p = toW(0, d / 2 + 0.55); addBox(p.x, p.z, doorW + 0.6, 0.16, 0.9, 0x94a3b8, angle, false);

  const sillMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: 0.88 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x596b70, roughness: 0.78 });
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
    addBox(wp.x, wp.z, ww * 0.9, 0.045, wd + 0.19, 0xb9d2dc, angle, false, new THREE.MeshStandardMaterial({ color: 0xb9d2dc, metalness: 0.25, roughness: 0.22 }), 1.98);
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

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, d - 0.4), new THREE.MeshStandardMaterial({ ...loadPolyHavenPBR("wood", 3, 3), roughness: 0.88 }));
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
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0x5b4638, roughness: 0.88 });
  [-1, 1].forEach(side => {
    const gutter = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, w + 1.3, 8), new THREE.MeshStandardMaterial({ color: 0x555b60, metalness: 0.45, roughness: 0.5 }));
    gutter.rotation.z = Math.PI / 2; gutter.position.set(0, height + 0.28, side * (d * 0.51)); rg.add(gutter);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 1.18, 0.22, 0.12), fasciaMat); fascia.position.set(0, height + 0.22, side * (d * 0.51)); rg.add(fascia);
  });
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.45, 0.72), new THREE.MeshStandardMaterial({ color: 0x8b493d, roughness: 0.92 }));
  chimney.position.set(w * 0.22, height + 1.62, -d * 0.18); chimney.castShadow = true; rg.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.92), new THREE.MeshStandardMaterial({ color: 0x4b4541, roughness: 0.9 }));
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
  const _carSlot = new THREE.Group();
  _carSlot.position.set(x, 0, z);
  _carSlot.rotation.y = angle;
  scene.add(_carSlot);
  placeCustomGLB(_cars[_mIdx], _cars[_mIdx] === 'car5.glb' ? 7.2 : 4.8, 'maxXZ', x, z, angle, g);
  // placeCustomGLB scene'e eklediği klonu _carSlot içine de bağlamak için küçük kanca:
  const _colRef = { cx: x, cz: z, hw: 1.12, hd: 2.38, angle };
  colliders.push(_colRef);
  parkedCars.push({ x, z, rotY: angle, modelIdx: _mIdx, mesh: g, slot: _carSlot, col: _colRef, hidden: false });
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
  colliders.push({ cx: x, cz: z, hw: 1.1, hd: 0.4, angle });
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
// --- EKSTRA SAKLANMA OBJELERİ (70+ YENİ NOKTA) ---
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

// 35 Yeni Gizlenme Çalısı
[
  [-20,-16],[-34,-6],[-56,-14],[-84,-28],[-88,-64],[-42,-50],[-16,-68],[-4,-44],[-78,-82],[-12,-84],
  [22,-10],[32,-48],[56,-36],[82,-14],[86,-52],[54,-78],[14,-82],[44,-68],[74,-82],[88,-84],
  [20,16],[34,12],[58,10],[84,18],[56,36],[84,48],[30,48],[62,56],[26,76],[58,84],[86,84],
  [-22,10],[-34,36],[-64,14],[-86,24],[-86,56],[-54,48],[-32,84],[-64,86],[-8,82]
].forEach(([x,z]) => addBush(x, z, 2.0 + Math.random() * 0.5));

// 10 İçine Girilebilir Büyük Çöp Konteyneri
[
  [22,26,ANG_HEYDAR],[24,-18,ANG_HEYDAR],[-22,-18,ANG_HEYDAR],[-42,-22,ANG_NERIMAN],
  [48,-22,ANG_NERIMAN],[54,32,ANG_NERIMAN],[-52,32,ANG_NERIMAN],[18,62,ANG_HEYDAR],
  [-24,62,ANG_HEYDAR],[64,-48,ANG_NERIMAN]
].forEach(([x,z,a]) => addDumpster(x, z, a));

// 8 İçine Girilebilir Pazar / Bahçe Çadırı
[
  [-32,-38,0xe67e22],[-66,-56,0x2980b9],[52,-6,0x16a085],[82,-34,0xc0392b],
  [36,68,0x8e44ad],[84,56,0xd35400],[-62,52,0x27ae60],[-84,76,0xf39c12]
].forEach(([x,z,c]) => addCanopy(x, z, c));

// 10 Ahşap Kargo Sandığı Yığını (Yoldan ve arabalardan uzak güvenli noktalar)
[
  [-22,-42,0.3],[-54,-58,0.8],[32,-30,-0.4],[68,-12,0.5],[34,38,0.2],
  [66,46,-0.3],[-34,14,0.4],[-64,40,-0.5],[-26,46,0.2],[20,74,0.1]
].forEach(([x,z,a]) => addCrateStack(x, z, a));

// 8 Yeni Park Edilmiş Araba
[
  [-34,-12,0x16a34a,ANG_NERIMAN+1.57],[44,-4,0x9333ea,ANG_NERIMAN+1.57],
  [18,-48,0xea580c,ANG_HEYDAR],[-16,40,0x0284c7,ANG_HEYDAR],
  [60,-52,0xdc2626,ANG_NERIMAN+1.57],[-62,46,0xfacc15,ANG_NERIMAN+1.57],
  [32,48,0x475569,ANG_HEYDAR],[-48,-46,0xec4899,ANG_NERIMAN]
].forEach(c => addCar(...c));



// Gerçekçi Dev 3D Kayalar (Büyük Saklanma Siperleri)
[
  [-40,-68,4.2],[-82,-12,4.8],[34,-62,4.4],[78,-12,4.6],[62,76,5.0],[-74,56,4.5],[16,82,3.9],[-14,84,4.3],
  [-22,-42,3.8],[44,-28,4.1],[32,18,3.9],[-32,26,4.2],[66,36,4.6],[-66,-34,4.4]
].forEach(([x,z,h]) => {
  placePHModel("rock", h, x, z, Math.random() * 6);
  colliders.push({ cx: x, cz: z, hw: h * 0.52, hd: h * 0.52, angle: 0 });
});


// --- 4.500+ GERÇEK 3D OT KÜMESİ (InstancedMesh) ---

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

addInstancedGrass();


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


// --- EXTRA_GLB_HOUSES: Yeni Eklenen 2 Ev Modeli (Diğer objelere dokunmaz) ---
(function addExtraGLBHouses() {
  const _houses = ["house1.glb"];
  const spots = [
    [-82, -80, 0.4, 13],
    [82, -82, -0.6, 14],
    [82, 82, 2.5, 13],
    [-82, 80, 1.1, 14],
    [84, 4, -1.5, 13],
    [-84, -4, 1.5, 14]
  ];
  spots.forEach(([x, z, ang, size], i) => {
    placeCustomGLB(_houses[i % _houses.length], size, "maxXZ", x, z, ang, null);
    colliders.push({ cx: x, cz: z, hw: size * 0.44, hd: size * 0.44, angle: ang });
    mapHouses.push({ cx: x, cz: z, w: size * 0.85, d: size * 0.85, angle: ang, color: 0xb45309 });
  });
})();


// --- EXTRA_BIG_BUILDINGS: Big Building by Quaternius ---
(function addBigBuildings() {
  const spots = [
    [4, -84, 0, 18],
    [-4, 84, Math.PI, 18],
    [84, -46, -Math.PI / 2, 17]
  ];
  spots.forEach(([x, z, ang, size]) => {
    placeCustomGLB("big_building.glb", size, "maxXZ", x, z, ang, null);
    colliders.push({ cx: x, cz: z, hw: size * 0.45, hd: size * 0.45, angle: ang });
    mapHouses.push({ cx: x, cz: z, w: size * 0.85, d: size * 0.85, angle: ang, color: 0x7f1d1d });
  });
})();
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


// --- EXTRA_ANIMALS_COW_DOG: İnek ve Köpek Modelleri ---
(function addAnimals() {
  const cows = [
    [-42, -52, 0.7, 2.2],
    [46, -64, -1.1, 2.2],
    [-68, 22, 1.8, 2.2],
    [54, 68, -0.4, 2.2]
  ];
  const dogs = [
    [18, 28, 0.5, 1.05],
    [-22, -14, 2.1, 1.05],
    [34, -18, -0.8, 1.05],
    [-36, 44, 1.2, 1.05],
    [62, 16, -1.6, 1.05],
    [-12, 66, 0.2, 1.05]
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


// --- GERÇEKÇİ 3D ANİMASYONLU KARAKTER YÜKLEYİCİ (player.glb) ---
let playerModelTemplate = null, playerModelAnims = [];
const playerModelQueue = [];
const PLAYER_MODEL_ROT_Y = Math.PI; // Model ters bakarsa 0 yapabilirsin

function attachPlayer3DModel(playerMeshObj) {
  const apply = () => {
    if (!playerModelTemplate || !THREE.SkeletonUtils) return;
    const model = THREE.SkeletonUtils.clone(playerModelTemplate);
    model.rotation.y = PLAYER_MODEL_ROT_Y;
    model.traverse(n => {
      if (n.isMesh) {
        n.castShadow = true;
        n.receiveShadow = true;
        if (n.material) {
          n.material = n.material.clone();
          n.material.transparent = true;
          n.material.opacity = 1;
          playerMeshObj.mats.push(n.material);
        }
      }
    });
    playerMeshObj.char3DGroup.add(model);
    playerMeshObj.bodyGroup.visible = false;

    if (playerModelAnims.length > 0) {
      const mixer = new THREE.AnimationMixer(model);
      const findClip = (names, fallbackIdx) => {
        for (const nm of names) {
          const c = playerModelAnims.find(a => a.name.toLowerCase().includes(nm));
          if (c) return c;
        }
        return playerModelAnims[fallbackIdx] || playerModelAnims[0];
      };
      const idleClip = findClip(['idle', 'stand'], 0);
      const walkClip = findClip(['walk'], 1);
      const runClip = findClip(['run', 'sprint'], 2);

      const actions = {
        idle: mixer.clipAction(idleClip),
        walk: mixer.clipAction(walkClip),
        run: mixer.clipAction(runClip)
      };
      actions.idle.play();
      playerMeshObj.mixer = mixer;
      playerMeshObj.actions = actions;
      playerMeshObj.activeAction = 'idle';
    }
  };

  if (playerModelTemplate) { apply(); return; }
  playerModelQueue.push(apply);
  if (playerModelQueue.length === 1) {
    gltfLoader.load('/assets/models/player.glb', (gltf) => {
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3(); box.getSize(size);
      const scale = 1.85 / (size.y || 1);
      root.scale.setScalar(scale);
      const sBox = new THREE.Box3().setFromObject(root);
      root.position.y -= sBox.min.y;
      playerModelTemplate = root;
      playerModelAnims = gltf.animations || [];
      playerModelQueue.forEach(fn => fn());
      playerModelQueue.length = 0;
    }, undefined, () => {
      console.log('⚠️ player.glb yüklenemedi, varsayılan karakter kullanılıyor.');
    });
  }
}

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
  const group = new THREE.Group(), bodyGroup = new THREE.Group(), mats = [];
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

  if (isF) {
    const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.32, 0.34, 12), bottomMat); hip.position.y = 0.88; hip.castShadow = true; bodyGroup.add(hip);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.56, 12), topMat); torso.position.y = 1.28; torso.castShadow = true; bodyGroup.add(torso);
  } else {
    const hip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.26), bottomMat); hip.position.y = 0.89; hip.castShadow = true; bodyGroup.add(hip);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.28), topMat); torso.position.y = 1.3; torso.castShadow = true; bodyGroup.add(torso);
  }

  if (outfit === 'tactical') {
    const vest = new THREE.Mesh(new THREE.BoxGeometry(isF ? 0.44 : 0.58, 0.48, 0.33), accentMat); vest.position.y = 1.3; vest.castShadow = true; bodyGroup.add(vest);
  } else if (outfit === 'formal') {
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.3), accentMat); shirt.position.set(0, 1.34, 0.01); bodyGroup.add(shirt);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.32), mkMat(color, 0.4)); tie.position.set(0, 1.3, 0.01); bodyGroup.add(tie);
  } else if (outfit === 'sport') {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(isF ? 0.46 : 0.56, 0.12, 0.3), accentMat); stripe.position.y = 1.34; bodyGroup.add(stripe);
  } else {
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 8, 12), topMat); hood.rotation.x = Math.PI / 2; hood.position.set(0, 1.6, -0.05); bodyGroup.add(hood);
  }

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

  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.2), new THREE.MeshStandardMaterial({ color: 0x111827 })); mask.position.set(0, 1.8, 0.17); mask.visible = false; bodyGroup.add(mask);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xb45309, emissiveIntensity: 0.4 })); crown.position.set(0, 2.16, 0); crown.visible = false; bodyGroup.add(crown);
  const neonArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.72, 12), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00bbf9, emissiveIntensity: 0.7, wireframe: true })); neonArmor.position.set(0, 1.28, 0); neonArmor.visible = false; bodyGroup.add(neonArmor);
  group.add(bodyGroup);
  const char3DGroup = new THREE.Group(); group.add(char3DGroup);

  const ufoGroup = new THREE.Group();
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.5, 0.65, 20), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.15 })); saucer.position.y = 0.7; saucer.castShadow = true; ufoGroup.add(saucer);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.08, metalness: 0.5 })); dome.position.y = 1.0; ufoGroup.add(dome);
  const ufoGlow = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.14, 8, 24), new THREE.MeshBasicMaterial({ color: 0x00f5d4 })); ufoGlow.rotation.x = Math.PI / 2; ufoGlow.position.y = 0.65; ufoGroup.add(ufoGlow);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4.5, 16, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.18, side: THREE.DoubleSide })); beam.position.y = -7.6; ufoGroup.add(beam);
  ufoGroup.visible = false; group.add(ufoGroup);
  const carGroup = new THREE.Group(); carGroup.visible = false; group.add(carGroup);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.96, 24), new THREE.MeshBasicMaterial({ color: 0xff3f34, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ring.visible = false; group.add(ring);
  const spotRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.25, 24), new THREE.MeshBasicMaterial({ color: 0xffd700, side: THREE.DoubleSide })); spotRing.rotation.x = -Math.PI / 2; spotRing.position.y = 0.1; spotRing.visible = false; group.add(spotRing);
  const slowRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.1, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })); slowRing.rotation.x = -Math.PI / 2; slowRing.position.y = 0.12; slowRing.visible = false; group.add(slowRing);

  const label = createNameSprite(name);
  group.add(label); scene.add(group);
  const pObj = { group, bodyGroup, char3DGroup, mixer: null, actions: null, activeAction: 'idle', ufoGroup, carGroup, currentCarModel: -1, leftArm, rightArm, leftLeg, rightLeg, mats, mask, crown, neonArmor, ring, spotRing, slowRing, label };
  attachPlayer3DModel(pObj);
  return pObj;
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

let selectedGender = 'male', selectedOutfit = 'street', selectedColor = 0x2563eb;
window.selectGender = (g) => { selectedGender = g; document.getElementById('g-male').classList.toggle('active', g === 'male'); document.getElementById('g-female').classList.toggle('active', g === 'female'); };
window.selectOutfit = (o) => { selectedOutfit = o; ['street', 'tactical', 'formal', 'sport'].forEach(k => document.getElementById('o-' + k).classList.toggle('active', k === o)); };
window.selectColor = (col, el) => { selectedColor = col; document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active')); el.classList.add('active'); };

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

let ws = null, myId = null;
let myState = { x: 0, z: 8, rotY: 0, role: 'hider', hidden: false, spotted: false, safe: false, invis: false, slowed: false, ufo: false, car: false, carModel: 0, coins: 500 };
let carSpeed = 0, nearCar = null, activeDrivenCar = null, jumpVel = 0, jumpHeight = 0;
let gameState = 'lobby', isNight = false, stamina = 100, isExhausted = false, spotCandidate = null;
const remotePlayers = new Map(), decoyMeshes = new Map(), smokeMeshes = new Map(), projMeshes = new Map();

window.usePower = (power) => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'use_power', power })); };
window.buyCosmetic = (item) => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'buy_cosmetic', item })); };
window.addVipCoins = () => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'add_vip_coins' })); };

document.getElementById('shop-open-btn').onclick = () => { if (document.pointerLockElement) document.exitPointerLock?.(); document.getElementById('shop-modal').style.display = 'flex'; };
document.getElementById('shop-close-btn').onclick = () => document.getElementById('shop-modal').style.display = 'none';
document.getElementById('night-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'toggle_night' })); };
document.getElementById('sound-btn').onclick = toggleSound;
renderer.domElement.addEventListener('contextmenu', e => { e.preventDefault(); if (myId) window.usePower('slow'); });

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyV' && myId) toggleCameraMode();
  if ((e.code === 'Space' || e.code === 'KeyE') && spotCandidate && ws) ws.send(JSON.stringify({ type: 'spot', targetId: spotCandidate.id }));
  if (e.code === 'Space' && !e.repeat && myId && !myState.car && !myState.ufo && jumpHeight <= 0.01) {
    jumpVel = 8.4;
  }
  if (e.code === 'Digit1') window.usePower('invis');
  if (e.code === 'Digit2') window.usePower('decoy');
  if (e.code === 'Digit3' || e.code === 'KeyF') window.usePower('slow');
  if (e.code === 'KeyM') toggleSound();
  if (e.code === 'Digit4') window.usePower('smoke');
  if (e.code === 'Digit5') window.usePower('ufo');
  if (e.code === 'KeyG' && ws && myId) {
    if (myState.car) {
      const _idx = activeDrivenCar ? parkedCars.indexOf(activeDrivenCar) : -1;
      parkCarAtCurrentSpot();
      ws.send(JSON.stringify({ type: 'car_exit', carIndex: _idx }));
      carSpeed = 0;
    } else if (nearCar && !myState.ufo) {
      if ((myState.coins || 0) < 80) {
        addLog("❌ Araç sürmek için 80 Altın gerekli!");
        return;
      }
      const _idx = parkedCars.indexOf(nearCar);
      activeDrivenCar = nearCar;
      setParkedCarVisible(activeDrivenCar, false);
      ws.send(JSON.stringify({ type: 'car_enter', carModel: nearCar.modelIdx, carIndex: _idx }));
    }
  }
  if (e.code === 'KeyH' && myState.car) {
    playTone(340, 'sawtooth', 0.16, 0.12);
    setTimeout(() => playTone(420, 'sawtooth', 0.2, 0.12), 40);
  }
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
  updateSkyEnvironment(night);
  scene.fog.color = new THREE.Color(night ? 0x070b14 : 0xd89c6a);
  scene.fog.density = night ? 0.015 : 0.0034;
  hemiLight.intensity = night ? 0.28 : 0.45;
  hemiLight.color.setHex(night ? 0x8096c5 : 0xffd7b0);
  hemiLight.groundColor.setHex(night ? 0x111827 : 0x4b4637);
  sunLight.intensity = night ? 0.08 : 1.45;
  sunLight.color.setHex(night ? 0x9eb7ff : 0xffb46b);
  streetLights.forEach(l => l.intensity = night ? 2.8 : 0);
  lampCones.forEach(c => c.visible = night);
  nightWindowMats.forEach(m => m.emissiveIntensity = night ? 1.35 : 0);
  document.getElementById('night-btn').textContent = night ? '☀️ Gündüz Modu' : '🌙 Gece Modu';
}

document.getElementById('join-btn').onclick = () => {
  startAmbientAudio();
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
    if (data.type === 'car_park') {
      const pc = parkedCars[data.carIndex];
      if (pc) {
        pc.x = data.x; pc.z = data.z; pc.rotY = data.rotY;
        if (pc.loadedClone) { pc.loadedClone.position.set(pc.x, 0, pc.z); pc.loadedClone.rotation.y = pc.rotY; }
        if (pc.mesh) { pc.mesh.position.set(pc.x, 0, pc.z); pc.mesh.rotation.y = pc.rotY; }
        if (pc.col) { pc.col.cx = pc.x; pc.col.cz = pc.z; pc.col.angle = pc.rotY; }
        setParkedCarVisible(pc, true);
      }
      if (activeDrivenCar === pc) activeDrivenCar = null;
    }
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
        Object.assign(e, { role: p.role, hidden: p.hidden, spotted: p.spotted, safe: p.safe, invis: p.invis, slowed: p.slowed, ufo: p.ufo, car: p.car, carModel: p.carModel || 0, skin: p.skin, trail: p.trail });

        if (p.id === myId) {
          if (myState.role !== p.role && data.state === 'hiding') { myState.x = p.x; myState.z = p.z; }
          const _wasDriving = myState.car;
          Object.assign(myState, { role: p.role, spotted: p.spotted, safe: p.safe, invis: p.invis, slowed: p.slowed, ufo: p.ufo, car: p.car, carModel: p.carModel || 0, coins: p.coins });
          if (_wasDriving && !p.car && activeDrivenCar) { parkCarAtCurrentSpot(); carSpeed = 0; }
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
          decoyMeshes.set(d.id, { id: d.id, name: d.name, meshObj: m, x: d.x, z: d.z, rotY: d.rotY, moving: d.moving });
        }
        const dm = decoyMeshes.get(d.id); dm.x = d.x; dm.z = d.z; dm.rotY = d.rotY; dm.moving = d.moving;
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


function setParkedCarVisible(pc, vis) {
  if (!pc) return;
  pc.hidden = !vis;
  if (pc.loadedClone) pc.loadedClone.visible = vis;
  if (!pc.loadedClone && pc.mesh) pc.mesh.visible = vis;
}

function parkCarAtCurrentSpot() {
  if (!activeDrivenCar) return;
  const pc = activeDrivenCar;
  pc.x = myState.x;
  pc.z = myState.z;
  pc.rotY = myState.rotY;
  if (pc.loadedClone) {
    pc.loadedClone.position.set(pc.x, 0, pc.z);
    pc.loadedClone.rotation.y = pc.rotY;
  }
  if (pc.mesh) {
    pc.mesh.position.set(pc.x, 0, pc.z);
    pc.mesh.rotation.y = pc.rotY;
  }
  if (pc.col) {
    pc.col.cx = pc.x;
    pc.col.cz = pc.z;
    pc.col.angle = pc.rotY;
  }
  setParkedCarVisible(pc, true);
  activeDrivenCar = null;
}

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

  // Yakındaki park edilmiş arabayı kontrol et
  nearCar = null;
  if (myId && !myState.car && !myState.ufo && myState.role !== 'caught') {
    let bestC = 4.6;
    for (const pc of parkedCars) { if (pc.hidden) continue;
      const d = Math.hypot(pc.x - myState.x, pc.z - myState.z);
      if (d < bestC) { bestC = d; nearCar = pc; }
    }
  }

  if (canMove && myState.car) {
    const accel = (keys['KeyW'] || keys['ArrowUp']) ? 26 : ((keys['KeyS'] || keys['ArrowDown']) ? -18 : 0);
    if (accel !== 0) carSpeed += accel * dt;
    else carSpeed *= Math.pow(0.08, dt);
    carSpeed = Math.max(-10, Math.min(24, carSpeed));

    if (Math.abs(carSpeed) > 0.4) {
      isMovingLocally = true;
      const steerDir = carSpeed >= 0 ? 1 : -1;
      if (keys['KeyA'] || keys['ArrowLeft']) myState.rotY += 2.4 * dt * steerDir;
      if (keys['KeyD'] || keys['ArrowRight']) myState.rotY -= 2.4 * dt * steerDir;
      if (isFirstPerson) fpsYaw = myState.rotY;

      const nx = myState.x + Math.sin(myState.rotY) * carSpeed * dt;
      const nz = myState.z + Math.cos(myState.rotY) * carSpeed * dt;
      const res = resolveCollisions(nx, nz, 1.35);
      if (Math.hypot(res.x - nx, res.z - nz) > 0.15) carSpeed *= 0.35;
      myState.x = Math.max(-97, Math.min(97, res.x));
      myState.z = Math.max(-97, Math.min(97, res.z));
    }
    myState.hidden = false;
    if (ws && ws.readyState === WebSocket.OPEN && now - lastNetSend > 50) {
      ws.send(JSON.stringify({ type: 'move', x: myState.x, z: myState.z, rotY: myState.rotY, hidden: false }));
      lastNetSend = now;
    }
  } else if (canMove) {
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
      const sprinting = (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;
      if (sprinting) {
        stamina = Math.max(0, stamina - 32 * dt);
        if (stamina <= 0) isExhausted = true;
      } else {
        stamina = Math.min(100, stamina + 20 * dt);
        if (isExhausted && stamina >= 25) isExhausted = false;
      }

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
    } else {
      stamina = Math.min(100, stamina + 26 * dt);
      if (isExhausted && stamina >= 25) isExhausted = false;
    }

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
    if (id === myId) {
      if (jumpVel !== 0 || jumpHeight > 0) {
        jumpHeight += jumpVel * dt;
        jumpVel -= 22.5 * dt;
        if (jumpHeight <= 0) { jumpHeight = 0; jumpVel = 0; }
      }
    }
    const targetY = e.ufo ? 15.5 : (id === myId ? jumpHeight : 0);

    if (id === myId) { m.group.position.x = myState.x; m.group.position.z = myState.z; m.group.rotation.y = myState.rotY; }
    else {
      m.group.position.x += (e.targetX - m.group.position.x) * 14 * dt;
      m.group.position.z += (e.targetZ - m.group.position.z) * 14 * dt;
      m.group.rotation.y = e.targetRotY;
    }
    m.group.position.y += (targetY - m.group.position.y) * 6 * dt;


    m.ufoGroup.visible = Boolean(e.ufo);
    if (e.ufo) m.ufoGroup.rotation.y = now * 0.003;

    m.carGroup.visible = Boolean(e.car) && !e.ufo;
    const has3D = m.char3DGroup && m.char3DGroup.children.length > 0;
    m.bodyGroup.visible = !e.car && !has3D;
    if (m.char3DGroup) m.char3DGroup.visible = !e.car && !e.ufo;
    if (e.car && m.currentCarModel !== e.carModel) {
      m.currentCarModel = e.carModel;
      while (m.carGroup.children.length) m.carGroup.remove(m.carGroup.children[0]);
      const _cNames = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb', 'car5.glb'];
      const _url = '/assets/models/' + _cNames[(e.carModel || 0) % _cNames.length];
      if (customGLBCache[_url] && customGLBCache[_url] !== 'missing') {
        m.carGroup.add(customGLBCache[_url].clone());
      }
    }


    if (m.mixer && m.actions) {
      m.mixer.update(dt);
      const isSprint = id === myId && (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;
      const desired = (!moving || e.ufo || e.car) ? 'idle' : (isSprint ? 'run' : 'walk');
      if (m.activeAction !== desired && m.actions[desired]) {
        m.actions[m.activeAction]?.fadeOut(0.18);
        m.actions[desired].reset().fadeIn(0.18).play();
        m.activeAction = desired;
      }
    }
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

    if (id === myId && isFirstPerson && !myState.ufo && !myState.car) visible = false;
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

    m.label.visible = !(id === myId && isFirstPerson && myState.car);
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
    if (m.mixer && m.actions) {
      m.mixer.update(dt);
      const desired = dm.moving ? 'run' : 'idle';
      if (m.activeAction !== desired && m.actions[desired]) {
        m.actions[m.activeAction]?.fadeOut(0.18);
        m.actions[desired].reset().fadeIn(0.18).play();
        m.activeAction = desired;
      }
    }
    if (dm.moving) {
      const sw = Math.sin(now * 0.014) * 0.65;
      m.leftLeg.rotation.x = sw; m.rightLeg.rotation.x = -sw;
      m.leftArm.rotation.x = -sw * 0.8; m.rightArm.rotation.x = sw * 0.8;
      m.bodyGroup.position.y = Math.abs(Math.sin(now * 0.014)) * 0.06;
    } else {
      m.leftLeg.rotation.x *= 0.8; m.rightLeg.rotation.x *= 0.8;
      m.leftArm.rotation.x *= 0.8; m.rightArm.rotation.x *= 0.8;
      m.bodyGroup.position.y = 0;
    }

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
  } else if (myState.car) {
    banner.style.display = 'block'; banner.style.background = '#f59e0b'; banner.style.color = '#111827';
    banner.textContent = '🚗 ARAÇ SÜRÜYORSUN! [W/S veya ↑/↓] Gaz-Fren | [A/D veya ←/→] Direksiyon | [H] Korna | [G] İn';
  } else if (nearCar && !myState.ufo) {
    banner.style.display = 'block'; banner.style.background = '#38ef7d'; banner.style.color = '#052e16';
    banner.textContent = '🚗 ARACI SÜR (80 🪙) — [G] TUŞUNA BAS!';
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

  sunLight.position.set(myState.x + 48, 22, myState.z - 32);
  sunLight.target.position.set(myState.x, 0, myState.z);

  if (myState.ufo) {
    camera.position.x += (myState.x - camera.position.x) * 6 * dt;
    camera.position.y += (48 - camera.position.y) * 5 * dt;
    camera.position.z += ((myState.z + 28) - camera.position.z) * 6 * dt;
    camera.lookAt(myState.x, 0, myState.z);
  } else if (isFirstPerson && myState.car) {
    const isTallTruck = (myState.carModel === 1 || myState.carModel === 3);
    const camY = isTallTruck ? 2.35 : 2.08;
    const fwdOffset = isTallTruck ? 0.55 : 0.25;
    const camX = myState.x + Math.sin(myState.rotY) * fwdOffset;
    const camZ = myState.z + Math.cos(myState.rotY) * fwdOffset;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(
      camX + Math.sin(myState.rotY) * 14,
      camY - 0.62,
      camZ + Math.cos(myState.rotY) * 14
    );
  } else if (isFirstPerson) {
    const bob = isMovingLocally ? Math.sin(now * 0.015) * 0.07 : 0;
    camera.position.set(myState.x, 1.84 + jumpHeight + bob, myState.z);
    camera.lookAt(
      myState.x + Math.sin(fpsYaw) * Math.cos(fpsPitch) * 10,
      1.84 + jumpHeight + Math.sin(fpsPitch) * 10,
      myState.z + Math.cos(fpsYaw) * Math.cos(fpsPitch) * 10
    );
  } else {
    camera.position.x += (myState.x - camera.position.x) * 8 * dt;
    camera.position.y += (22.5 - camera.position.y) * 6 * dt;
    camera.position.z += ((myState.z + 20) - camera.position.z) * 8 * dt;
    camera.lookAt(myState.x, 0, myState.z);
  }

  renderer.render(scene, camera);
  if (myId && now - (window._lastMini || 0) > 66) { drawMinimap(now); window._lastMini = now; }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate(performance.now());