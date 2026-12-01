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
    gltfLoader.load(ASSET_BASE + '/assets/models/player.glb', (gltf) => {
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
  ctx.font = 'bold 25px ' + FONT_STACK; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(text, 128, 41);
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
  const pObj = { group, bodyGroup, char3DGroup, crouchBlend: 0, mixer: null, actions: null, activeAction: 'idle', ufoGroup, carGroup, currentCarModel: -1, leftArm, rightArm, leftLeg, rightLeg, mats, mask, crown, neonArmor, ring, spotRing, slowRing, label };
  attachPlayer3DModel(pObj);
  return pObj;
}

const particles = [];
const MAX_PARTICLES = 500;
// Ortak geometri / materyaller: her parçacık için yeni nesne üretilmez (sızıntı yok)
const burstGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
const trailGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
const boltGeo = new THREE.CylinderGeometry(0.25, 0.45, 28, 8);
const basicMatCache = {};
function getBasicMat(color) {
  return basicMatCache[color] || (basicMatCache[color] = new THREE.MeshBasicMaterial({ color }));
}
function spawnBurst(x, z, color, count = 18, speed = 7) {
  const mat = getBasicMat(color);
  for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
    const m = new THREE.Mesh(burstGeo, mat); m.position.set(x, 1.2, z); scene.add(m);
    const a = Math.random() * Math.PI * 2;
    particles.push({ mesh: m, vx: Math.cos(a) * speed * Math.random(), vy: 4 + Math.random() * 6, vz: Math.sin(a) * speed * Math.random(), life: 0.9 });
  }
}
function spawnLightning(x, z) {
  const bolt = new THREE.Mesh(boltGeo, getBasicMat(0x7dd3fc));
  bolt.position.set(x, 14, z); scene.add(bolt);
  particles.push({ mesh: bolt, vx: 0, vy: 0, vz: 0, life: 0.35 });
  spawnBurst(x, z, 0x38bdf8, 22, 9);
}

// Oyuncu/dublör ağı kaldırılırken GPU kaynaklarını serbest bırak (paylaşılan GLB geometrisine dokunmaz)
function disposePlayerMesh(m) {
  if (!m) return;
  scene.remove(m.group);
  const walk = (o) => {
    if (o === m.char3DGroup || o === m.carGroup) return;
    if (o.isMesh) {
      if (o.geometry) o.geometry.dispose();
      if (o.material && !Array.isArray(o.material)) o.material.dispose();
    }
    o.children.forEach(walk);
  };
  walk(m.group);
  m.mats.forEach(mat => mat.dispose());
  if (m.label && m.label.material) {
    if (m.label.material.map) m.label.material.map.dispose();
    m.label.material.dispose();
  }
}
