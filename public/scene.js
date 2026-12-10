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

const envCache = {}, skyTexCache = {}, hdrLoading = {};
function updateSkyEnvironment(night) {
  const key = night ? "night" : "day";
  const applyHDR = (hdrTex) => {
    hdrTex.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = hdrTex;
    // PMREM sonucu önbelleğe alınır: her gündüz/gece geçişinde yeniden üretilmez (bellek sızıntısı yok)
    if (!envCache[key + '_hdr']) envCache[key + '_hdr'] = pmrem.fromEquirectangular(hdrTex).texture;
    scene.environment = envCache[key + '_hdr'];
    if (skyMesh) skyMesh.visible = false;
  };
  if (hdrCache[key] && hdrCache[key] !== 'missing') { applyHDR(hdrCache[key]); return; }

  // Yedek gökyüzü: HDR yüklenene kadar (veya dosya yoksa) prosedürel kubbe
  if (!skyTexCache[key]) skyTexCache[key] = createSkyTexture(night);
  const skyTex = skyTexCache[key];
  scene.background = null;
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
  skyMesh.visible = true;
  if (!envCache[key]) {
    const envScene = new THREE.Scene();
    const envGeo = new THREE.SphereGeometry(50, 16, 12);
    const envMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide });
    envScene.add(new THREE.Mesh(envGeo, envMat));
    envCache[key] = pmrem.fromScene(envScene).texture;
    envGeo.dispose(); envMat.dispose();
  }
  scene.environment = envCache[key];

  if (hdrCache[key] === 'missing' || hdrLoading[key]) return;
  hdrLoading[key] = true;
  rgbeLoader.load(ASSET_BASE + "/assets/polyhaven/hdri/" + key + ".hdr", (tex) => {
    hdrCache[key] = tex; hdrLoading[key] = false;
    if ((key === "night") === isNight) applyHDR(tex);
  }, undefined, () => {
    hdrCache[key] = 'missing'; hdrLoading[key] = false;
    console.warn('HDRI yüklenemedi, prosedürel gökyüzü kullanılıyor:', key);
  });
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
const phTexCache = {};
function loadPHTex(url, rx, ry, isColor) {
  // Aynı dosya + aynı tekrar değeri = tek GPU dokusu (paylaşımlı)
  const key = url + '|' + rx + '|' + ry;
  if (phTexCache[key]) return phTexCache[key];
  const t = phLoader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = maxAniso;
  if (isColor) t.encoding = THREE.sRGBEncoding;
  phTexCache[key] = t;
  return t;
}
function loadPolyHavenPBR(name, rx = 1, ry = 1) {
  return {
    map: loadPHTex(ASSET_BASE + "/assets/polyhaven/" + name + "/diff.jpg", rx, ry, true),
    normalMap: loadPHTex(ASSET_BASE + "/assets/polyhaven/" + name + "/nor_gl.jpg", rx, ry, false),
    roughnessMap: loadPHTex(ASSET_BASE + "/assets/polyhaven/" + name + "/rough.jpg", rx, ry, false)
  };
}


// --- POLY HAVEN GERÇEK 3D MODEL (.gltf) YÜKLEYİCİ ---
const gltfLoader = new THREE.GLTFLoader();
const dracoLoader = new THREE.DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
gltfLoader.setDRACOLoader(dracoLoader);

const customGLBCache = {};
const customGLBMeta = {};
const customGLBQueue = {};
const CAR_ROT_OVERRIDES = { 'car5.glb': 0 }; // Tesla ters bakarsa Math.PI yap

function placeCustomGLB(filename, targetSize, fitAxis, x, z, angle, fallbackObj, onLoaded = null) {
  const url = ASSET_BASE + '/assets/models/' + filename;
  const attach = (template) => {
    const clone = template.clone();
    clone.position.set(x, 0, z);
    clone.rotation.y = angle;
    scene.add(clone);
    if (fallbackObj) {
      fallbackObj.visible = false;
      const _pc = parkedCars.find(p => p.mesh === fallbackObj);
      if (_pc) {
        _pc.loadedClone = clone;
        const meta = customGLBMeta[url];
        if (meta && _pc.col) {
          _pc.col.hw = Math.max(0.95, meta.width * 0.46);
          _pc.col.hd = Math.max(1.85, meta.length * 0.46);
          _pc.col.topY = Math.min(1.9, Math.max(1.05, meta.height * 0.9));
        }
      }
    }
    if (onLoaded) onLoaded(clone);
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
      const isCarModel = filename.startsWith('car');
      let box = new THREE.Box3().setFromObject(root);
      let size = new THREE.Vector3();
      let center = new THREE.Vector3();
      box.getSize(size);
      if (isCarModel && size.x > size.z * 1.15) {
        root.rotation.y += Math.PI / 2;
      }
      if (isCarModel && CAR_ROT_OVERRIDES[filename]) {
        root.rotation.y += CAR_ROT_OVERRIDES[filename];
      }
      root.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(root);
      box.getSize(size);
      box.getCenter(center);

      root.position.x -= center.x;
      root.position.z -= center.z;
      root.position.y -= box.min.y;

      const refDim = fitAxis === 'maxXZ' ? Math.max(size.x, size.z) : size.y;
      const scale = targetSize / (refDim || 1);

      const wrapper = new THREE.Group();
      wrapper.add(root);
      wrapper.scale.setScalar(scale);

      customGLBMeta[url] = {
        width: size.x * scale,
        height: size.y * scale,
        length: size.z * scale
      };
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
    gltfLoader.load(ASSET_BASE + "/assets/polyhaven/models/" + slot + "/model.gltf", (gltf) => {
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
    }, undefined, () => { phModelQueue[slot] = []; });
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




// --- KALİTE AYARI (Yüksek / Düşük) ---
let qualityLevel = 'high';
function applyQuality(level) {
  qualityLevel = level === 'low' ? 'low' : 'high';
  try { localStorage.setItem('saklambac_quality', qualityLevel); } catch (e) {}
  const high = qualityLevel === 'high';
  renderer.setPixelRatio(high ? Math.min(window.devicePixelRatio || 1, 1.5) : 1);
  renderer.setSize(window.innerWidth, window.innerHeight);
  const size = high ? 2048 : 1024;
  if (sunLight.shadow.mapSize.width !== size) {
    sunLight.shadow.mapSize.set(size, size);
    if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
  }
  if (grassInst) grassInst.count = high ? grassTotal : Math.min(grassTotal, 1500);
  const btn = document.getElementById('quality-btn');
  if (btn) btn.textContent = high ? '⚙️ Kalite: Yüksek' : '⚙️ Kalite: Düşük';
}
