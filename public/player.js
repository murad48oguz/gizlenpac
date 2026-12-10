// --- ERKEK: man.obj (3D OBJ) | KIZ: STİLİZE 3D AVATAR ---
const MALE_OBJ_ROT_Y = 0; // Model arkası dönük çıkarsa Math.PI yap
const MALE_OBJ_ROT_X = 0; // Model yatay/sırtüstü çıkarsa -Math.PI / 2 yap

let maleObjTemplate = null;
let maleObjStatus = 'idle'; // idle | loading | ready | missing
const maleObjQueue = [];

function loadMaleObjTemplate(cb) {
  if (maleObjStatus === 'ready' && maleObjTemplate) { cb(maleObjTemplate); return; }
  if (maleObjStatus === 'missing') return;
  maleObjQueue.push(cb);
  if (maleObjStatus === 'loading') return;
  if (typeof THREE.OBJLoader === 'undefined') {
    console.warn('⚠️ OBJLoader yüklü değil!');
    maleObjStatus = 'missing';
    return;
  }

  maleObjStatus = 'loading';
  const objLoader = new THREE.OBJLoader();
  objLoader.load(ASSET_BASE + '/assets/models/man.obj', (obj) => {
    const inner = new THREE.Group();
    obj.rotation.set(MALE_OBJ_ROT_X, MALE_OBJ_ROT_Y, 0);
    obj.traverse(n => {
      if (n.isMesh) {
        if (!n.geometry.attributes.normal) n.geometry.computeVertexNormals();
        n.castShadow = true;
        n.receiveShadow = true;
      }
    });
    inner.add(obj);
    inner.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(inner);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    obj.position.x -= center.x;
    obj.position.z -= center.z;
    obj.position.y -= box.min.y;

    const scale = 1.85 / (size.y || 1);
    const wrapper = new THREE.Group();
    wrapper.add(inner);
    wrapper.scale.setScalar(scale);

    maleObjTemplate = wrapper;
    maleObjStatus = 'ready';
    maleObjQueue.forEach(fn => fn(wrapper));
    maleObjQueue.length = 0;
  }, undefined, (err) => {
    console.warn('⚠️ man.obj yüklenemedi:', err);
    maleObjStatus = 'missing';
    maleObjQueue.length = 0;
  });
}

function cloneMaleObjWithColor(color, matsOut = null) {
  const clone = maleObjTemplate.clone(true);
  clone.traverse(n => {
    if (n.isMesh) {
      const hasVC = Boolean(n.geometry && n.geometry.attributes && n.geometry.attributes.color);
      const mat = new THREE.MeshStandardMaterial({
        color: hasVC ? 0xffffff : (color || 0x2563eb),
        vertexColors: hasVC,
        roughness: 0.62,
        metalness: 0.08,
        transparent: true,
        opacity: 1
      });
      n.material = mat;
      n.castShadow = true;
      n.receiveShadow = true;
      if (matsOut) matsOut.push(mat);
    }
  });
  return clone;
}


// --- WALTER WHITE 3D GLB YÜKLEYİCİ (walter_white.glb) ---
const WALTER_GLB_ROT_Y = 0; // Arkası dönük çıkarsa Math.PI yap
let walterGlbTemplate = null, walterGlbAnims = [], walterGlbStatus = 'idle';
const walterGlbQueue = [];

function loadWalterGlbTemplate(cb) {
  if (walterGlbStatus === 'ready' && walterGlbTemplate) { cb(walterGlbTemplate, walterGlbAnims); return; }
  if (walterGlbStatus === 'missing') return;
  walterGlbQueue.push(cb);
  if (walterGlbStatus === 'loading') return;

  walterGlbStatus = 'loading';
  gltfLoader.load(ASSET_BASE + '/assets/models/walter_white.glb', (gltf) => {
    const root = gltf.scene;
    root.rotation.y = WALTER_GLB_ROT_Y;
    root.traverse(n => {
      if (n.isMesh) {
        n.castShadow = true;
        n.receiveShadow = true;
      }
    });
    const inner = new THREE.Group();
    inner.add(root);
    inner.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(inner);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box.min.y;

    const scale = 1.85 / (size.y || 1);
    const wrapper = new THREE.Group();
    wrapper.add(inner);
    wrapper.scale.setScalar(scale);

    walterGlbTemplate = wrapper;
    walterGlbAnims = gltf.animations || [];
    walterGlbStatus = 'ready';
    walterGlbQueue.forEach(fn => fn(wrapper, walterGlbAnims));
    walterGlbQueue.length = 0;
  }, undefined, (err) => {
    console.warn('⚠️ walter_white.glb yüklenemedi:', err);
    walterGlbStatus = 'missing';
    walterGlbQueue.length = 0;
  });
}

function cloneWalterGlb(matsOut = null) {
  let clone;
  try {
    clone = THREE.SkeletonUtils ? THREE.SkeletonUtils.clone(walterGlbTemplate) : walterGlbTemplate.clone(true);
  } catch {
    clone = walterGlbTemplate.clone(true);
  }
  clone.traverse(n => {
    if (n.isMesh && n.material) {
      const prep = (m) => {
        const cm = m.clone();
        cm.transparent = true;
        cm.depthWrite = true;
        cm.opacity = 1;
        if (matsOut) matsOut.push(cm);
        return cm;
      };
      n.material = Array.isArray(n.material) ? n.material.map(prep) : prep(n.material);
      n.castShadow = true;
      n.receiveShadow = true;
    }
  });
  return clone;
}


// --- REMY 3D GLB + MIXAMO ANİMASYON YÜKLEYİCİ (remy_opt.glb) ---
const REMY_GLB_ROT_Y = 0; // Arkası dönük çıkarsa Math.PI yap
let remyGlbTemplate = null, remyGlbAnims = {}, remyGlbStatus = 'idle';
const remyGlbQueue = [];

function loadSingleClip(filename) {
  return new Promise((resolve) => {
    gltfLoader.load(ASSET_BASE + '/assets/models/' + filename, (g) => {
      resolve(g.animations && g.animations.length > 0 ? g.animations[0] : null);
    }, undefined, () => resolve(null));
  });
}

function loadRemyGlbTemplate(cb) {
  if (remyGlbStatus === 'ready' && remyGlbTemplate) { cb(remyGlbTemplate, remyGlbAnims); return; }
  if (remyGlbStatus === 'missing') return;
  remyGlbQueue.push(cb);
  if (remyGlbStatus === 'loading') return;

  remyGlbStatus = 'loading';
  gltfLoader.load(ASSET_BASE + '/assets/models/remy_opt.glb', async (gltf) => {
    const root = gltf.scene;
    root.rotation.y = REMY_GLB_ROT_Y;
    root.traverse(n => {
      if (n.isMesh) {
        n.castShadow = true;
        n.receiveShadow = true;
      }
    });
    const inner = new THREE.Group();
    inner.add(root);
    inner.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(inner);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box.min.y;

    const scale = 1.85 / (size.y || 1);
    const wrapper = new THREE.Group();
    wrapper.add(inner);
    wrapper.scale.setScalar(scale);

    const [idle, walk, run, crouch, fall] = await Promise.all([
      loadSingleClip('remy_idle.glb'),
      loadSingleClip('remy_walk.glb'),
      loadSingleClip('remy_run.glb'),
      loadSingleClip('remy_crouch.glb'),
      loadSingleClip('remy_fall.glb')
    ]);

    const embedded = gltf.animations || [];
    remyGlbAnims = {
      idle: idle || embedded[0] || null,
      walk: walk || embedded[1] || idle || null,
      run: run || embedded[2] || walk || null,
      crouch: crouch || null,
      fall: fall || null
    };

    remyGlbTemplate = wrapper;
    remyGlbStatus = 'ready';
    remyGlbQueue.forEach(fn => fn(wrapper, remyGlbAnims));
    remyGlbQueue.length = 0;
  }, undefined, (err) => {
    console.warn('⚠️ remy_opt.glb yüklenemedi:', err);
    remyGlbStatus = 'missing';
    remyGlbQueue.length = 0;
  });
}

function cloneRemyGlb(matsOut = null) {
  let clone;
  try {
    clone = THREE.SkeletonUtils ? THREE.SkeletonUtils.clone(remyGlbTemplate) : remyGlbTemplate.clone(true);
  } catch {
    clone = remyGlbTemplate.clone(true);
  }
  clone.traverse(n => {
    if (n.isMesh && n.material) {
      const prep = (m) => {
        const cm = m.clone();
        cm.transparent = true;
        cm.depthWrite = true;
        cm.opacity = 1;
        if (matsOut) matsOut.push(cm);
        return cm;
      };
      n.material = Array.isArray(n.material) ? n.material.map(prep) : prep(n.material);
      n.castShadow = true;
      n.receiveShadow = true;
    }
  });
  return clone;
}

function createNameSprite(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)'; ctx.beginPath(); ctx.roundRect(16, 12, 224, 40, 12); ctx.fill();
  ctx.font = 'bold 25px ' + FONT_STACK; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(text, 128, 41);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
  sp.scale.set(2.9, 0.72, 1); sp.position.y = 2.68; return sp;
}

function buildStylizedAvatar(gender = 'male', outfit = 'street', color = 0x2563eb, mats = []) {
  const isF = gender === 'female';
  const bodyGroup = new THREE.Group();
  const mkMat = (col, rough = 0.62, metal = 0.05) => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal, transparent: true, opacity: 1 });
    mats.push(m);
    return m;
  };

  const baseCol = new THREE.Color(color || 0x2563eb);
  const darkCol = baseCol.clone().multiplyScalar(0.55);
  const brightCol = baseCol.clone().lerp(new THREE.Color(0xffffff), 0.35);

  const skinMat = mkMat(isF ? 0xf7ceb2 : 0xefc09e, 0.55);
  const cheekMat = mkMat(0xf4978e, 0.7);
  const hairMat = mkMat(isF ? 0x5c341d : 0x1c1816, 0.72);
  const whiteMat = mkMat(0xf8fafc, 0.55);
  const darkMat = mkMat(0x161b26, 0.72);
  const beltMat = mkMat(0x27201c, 0.65);
  const goldMat = mkMat(0xfbbf24, 0.3, 0.75);

  let topMat, secondMat, bottomMat, shoeMat, soleMat;
  if (outfit === 'tactical') {
    topMat = mkMat(0x3a4a37, 0.78);
    secondMat = mkMat(0x1f2620, 0.82);
    bottomMat = mkMat(0x2d352a, 0.84);
    shoeMat = mkMat(0x18181b, 0.75);
    soleMat = mkMat(0x27272a, 0.9);
  } else if (outfit === 'formal') {
    topMat = isF ? mkMat(baseCol.getHex(), 0.55) : mkMat(0x1e293b, 0.55);
    secondMat = isF ? whiteMat : mkMat(baseCol.getHex(), 0.42);
    bottomMat = isF ? mkMat(darkCol.getHex(), 0.6) : mkMat(0x18212f, 0.62);
    shoeMat = mkMat(0x111827, 0.32, 0.25);
    soleMat = mkMat(0x0f172a, 0.6);
  } else if (outfit === 'sport') {
    topMat = mkMat(baseCol.getHex(), 0.52);
    secondMat = whiteMat;
    bottomMat = mkMat(isF ? 0x1e2433 : 0x111827, 0.68);
    shoeMat = mkMat(baseCol.getHex(), 0.48);
    soleMat = whiteMat;
  } else {
    topMat = mkMat(baseCol.getHex(), 0.64);
    secondMat = isF ? mkMat(0xf97316, 0.62) : whiteMat;
    bottomMat = mkMat(isF ? 0x1f2937 : 0x29486b, 0.78);
    shoeMat = isF ? mkMat(baseCol.getHex(), 0.48) : mkMat(0x1f2937, 0.52);
    soleMat = whiteMat;
  }
  const accentColMat = mkMat(brightCol.getHex(), 0.5);

  const makeLeg = (xOff) => {
    const hip = new THREE.Group();
    hip.position.set(xOff, 0.86, 0);
    const rTop = isF ? 0.115 : 0.145;
    const rMid = isF ? 0.095 : 0.12;
    const thighMat = (isF && outfit === 'formal') ? skinMat : bottomMat;
    const calfMat = (outfit === 'sport' && !isF) ? skinMat : ((isF && outfit === 'formal') ? darkMat : bottomMat);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rMid, 0.40, 12), thighMat);
    thigh.position.y = -0.20; thigh.castShadow = true; hip.add(thigh);
    if (outfit === 'tactical') {
      const kneePad = new THREE.Mesh(new THREE.BoxGeometry(rMid * 2.0, 0.11, rMid * 2.0), secondMat);
      kneePad.position.set(0, -0.39, 0.03); hip.add(kneePad);
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    hip.add(knee);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(rMid * 0.96, rMid * 0.78, 0.36, 12), calfMat);
    calf.position.y = -0.18; calf.castShadow = true; knee.add(calf);
    if (outfit === 'sport' || outfit === 'street') {
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(rMid * 0.84, rMid * 0.82, 0.08, 10), whiteMat);
      sock.position.y = -0.34; knee.add(sock);
    }

    const shoeW = isF ? 0.16 : 0.20;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(shoeW, 0.11, 0.30), shoeMat);
    shoe.position.set(0, -0.39, 0.055); shoe.castShadow = true; knee.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(shoeW + 0.015, 0.045, 0.315), soleMat);
    sole.position.set(0, -0.44, 0.055); knee.add(sole);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(shoeW * 0.48, 10, 8), shoeMat);
    toe.scale.set(1.0, 0.65, 0.9); toe.position.set(0, -0.39, 0.18); knee.add(toe);

    return { hip, knee };
  };

  const legL = makeLeg(isF ? -0.125 : -0.155);
  const legR = makeLeg(isF ? 0.125 : 0.155);
  bodyGroup.add(legL.hip, legR.hip);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.86, 0);
  bodyGroup.add(torsoGroup);

  if (isF) {
    if (outfit === 'formal') {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.33, 0.42, 16), bottomMat);
      skirt.position.y = -0.02; skirt.castShadow = true; torsoGroup.add(skirt);
    } else if (outfit === 'sport') {
      const shortSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.27, 0.26, 16), bottomMat);
      shortSkirt.position.y = 0.03; shortSkirt.castShadow = true; torsoGroup.add(shortSkirt);
    } else {
      const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.22, 14), bottomMat);
      pelvis.position.y = 0.04; pelvis.castShadow = true; torsoGroup.add(pelvis);
    }
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.155, 0.26, 14), topMat);
    waist.position.y = 0.24; waist.castShadow = true; torsoGroup.add(waist);
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.195, 0.28, 14), topMat);
    chest.position.y = 0.46; chest.scale.set(1.05, 1, 0.88); chest.castShadow = true; torsoGroup.add(chest);
  } else {
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.20, 0.26), bottomMat);
    pelvis.position.y = 0.04; pelvis.castShadow = true; torsoGroup.add(pelvis);
    const upperTorso = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.54, 0.28), topMat);
    upperTorso.position.y = 0.38; upperTorso.castShadow = true; torsoGroup.add(upperTorso);
    if (outfit === 'street' || outfit === 'formal') {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.285), beltMat);
      belt.position.y = 0.13; torsoGroup.add(belt);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.30), goldMat);
      buckle.position.y = 0.13; torsoGroup.add(buckle);
    }
  }

  if (outfit === 'street') {
    if (isF) {
      const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.215, 0.15, 14), secondMat);
      yoke.position.y = 0.53; yoke.scale.set(1.06, 1, 0.9); torsoGroup.add(yoke);
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.42, 0.04), whiteMat);
      zip.position.set(0, 0.35, 0.185); torsoGroup.add(zip);
      [-0.055, 0.055].forEach(dx => {
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 6), whiteMat);
        str.position.set(dx, 0.47, 0.195); torsoGroup.add(str);
      });
    } else {
      const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.52, 0.295), whiteMat);
      innerShirt.position.set(0, 0.38, 0.01); torsoGroup.add(innerShirt);
    }
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.065, 8, 14), isF ? secondMat : topMat);
    hood.rotation.x = Math.PI / 2; hood.position.set(0, 0.62, -0.05); torsoGroup.add(hood);
  } else if (outfit === 'tactical') {
    const vest = new THREE.Mesh(new THREE.BoxGeometry(isF ? 0.40 : 0.54, 0.44, 0.32), secondMat);
    vest.position.y = 0.38; vest.castShadow = true; torsoGroup.add(vest);
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.34), accentColMat);
    patch.position.set(0, 0.49, 0.005); torsoGroup.add(patch);
    [-0.12, 0, 0.12].forEach(px => {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.07), mkMat(0x273026, 0.85));
      pouch.position.set(px, 0.25, 0.17); torsoGroup.add(pouch);
    });
  } else if (outfit === 'formal') {
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(isF ? 0.14 : 0.18, 0.44, 0.295), whiteMat);
    shirt.position.set(0, 0.41, 0.01); torsoGroup.add(shirt);
    if (isF) {
      const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 8, 16), goldMat);
      necklace.rotation.x = Math.PI / 2 + 0.35; necklace.position.set(0, 0.59, 0.04); torsoGroup.add(necklace);
    } else {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.34, 0.31), secondMat);
      tie.position.set(0, 0.38, 0.012); torsoGroup.add(tie);
    }
  } else if (outfit === 'sport') {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(isF ? 0.42 : 0.52, 0.10, 0.30), whiteMat);
    stripe.position.y = 0.44; torsoGroup.add(stripe);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.07, 12), whiteMat);
    collar.position.y = 0.62; torsoGroup.add(collar);
  }

  const makeArm = (xOff) => {
    const piv = new THREE.Group();
    piv.position.set(xOff, 0.57, 0);
    const r = isF ? 0.068 : 0.088;
    const foreMat = (outfit === 'sport') ? skinMat : topMat;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(r * 1.15, 10, 8), topMat);
    shoulder.castShadow = true; piv.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.88, 0.30, 10), topMat);
    upper.position.y = -0.15; upper.castShadow = true; piv.add(upper);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.72, 0.28, 10), foreMat);
    fore.position.y = -0.41; fore.castShadow = true; piv.add(fore);
    if (outfit === 'sport') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.84, r * 0.80, 0.06, 10), whiteMat);
      band.position.y = -0.49; piv.add(band);
    }
    const hand = new THREE.Mesh(new THREE.SphereGeometry(r * 0.88, 10, 8), skinMat);
    hand.position.y = -0.58; piv.add(hand);
    return piv;
  };
  const leftArm = makeArm(isF ? -0.275 : -0.33);
  const rightArm = makeArm(isF ? 0.275 : 0.33);
  torsoGroup.add(leftArm, rightArm);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.66, 0);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.13, 10), skinMat);
  neck.position.y = 0.03; headGroup.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 18, 16), skinMat);
  head.scale.set(0.96, 1.05, 0.96); head.position.y = 0.24; head.castShadow = true; headGroup.add(head);

  [-0.21, 0.21].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
    ear.position.set(ex, 0.23, -0.01); headGroup.add(ear);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
  nose.position.set(0, 0.225, 0.215); headGroup.add(nose);

  const irisMat = mkMat(isF ? 0x6b3e26 : 0x2b2118, 0.25);
  [-0.078, 0.078].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), whiteMat);
    eye.scale.set(1.0, isF ? 1.12 : 0.95, 0.55); eye.position.set(ex, 0.265, 0.195); headGroup.add(eye);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), irisMat);
    iris.scale.set(1, 1.05, 0.5); iris.position.set(ex, 0.265, 0.214); headGroup.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), darkMat);
    pupil.position.set(ex, 0.265, 0.224); headGroup.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), whiteMat);
    glint.position.set(ex + 0.01, 0.276, 0.23); headGroup.add(glint);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, isF ? 0.014 : 0.024, 0.02), hairMat);
    brow.position.set(ex, 0.33, 0.198); brow.rotation.z = (ex < 0 ? 1 : -1) * (isF ? 0.14 : 0.05); headGroup.add(brow);
  });

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 12, Math.PI), mkMat(isF ? 0xd96b6b : 0xa35a4a, 0.5));
  smile.rotation.z = Math.PI; smile.position.set(0, 0.165, 0.198); headGroup.add(smile);

  if (isF) {
    [-0.12, 0.12].forEach(cx => {
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.032, 10), cheekMat);
      blush.position.set(cx, 0.215, 0.205); blush.rotation.y = cx * 2.2; headGroup.add(blush);
    });
  }

  let hairSwing = null;
  if (isF) {
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.242, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat);
    hairTop.position.set(0, 0.265, -0.01); hairTop.castShadow = true; headGroup.add(hairTop);
    [-0.175, 0.175].forEach(sx => {
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.34, 8), hairMat);
      lock.position.set(sx, 0.15, 0.03); lock.rotation.z = sx * 0.55; headGroup.add(lock);
    });
    const bang = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hairMat);
    bang.scale.set(1.25, 0.45, 0.7); bang.position.set(0.04, 0.40, 0.12); headGroup.add(bang);
    if (outfit === 'sport') {
      const hBand = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.025, 8, 18), accentColMat);
      hBand.rotation.x = Math.PI / 2 - 0.2; hBand.position.set(0, 0.35, 0.01); headGroup.add(hBand);
    }
    hairSwing = new THREE.Group();
    hairSwing.position.set(0, 0.22, -0.19);
    headGroup.add(hairSwing);
    const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.44, 12), hairMat);
    backHair.position.set(0, -0.18, -0.02); backHair.rotation.x = 0.18; backHair.castShadow = true; hairSwing.add(backHair);
    const tieBand = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 8, 12), accentColMat);
    tieBand.position.set(0, 0.02, -0.04); hairSwing.add(tieBand);
  } else {
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.238, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat);
    hairCap.position.set(0, 0.275, -0.01); hairCap.castShadow = true; headGroup.add(hairCap);
    const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.18), hairMat);
    quiff.position.set(0, 0.45, 0.08); quiff.rotation.x = -0.25; quiff.castShadow = true; headGroup.add(quiff);
  }

  return {
    bodyGroup, torsoGroup, headGroup, hairSwing,
    leftArm, rightArm,
    leftLeg: legL.hip, rightLeg: legR.hip,
    leftKnee: legL.knee, rightKnee: legR.knee
  };
}

function createPlayerMesh(name, color, gender = 'male', outfit = 'street') {
  const group = new THREE.Group(), mats = [];
  const av = buildStylizedAvatar(gender, outfit, color, mats);
  group.add(av.bodyGroup);

  const char3DGroup = new THREE.Group();
  group.add(char3DGroup);

  // VIP Kozmetikler (Hem man.obj hem kız avatarında görünür)
  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.18), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 }));
  mask.position.set(0, 1.72, 0.17); mask.visible = false; group.add(mask);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.19, 6), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xb45309, emissiveIntensity: 0.45, metalness: 0.7, roughness: 0.25 }));
  crown.position.set(0, 2.04, 0); crown.visible = false; group.add(crown);
  const neonArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.72, 12), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00bbf9, emissiveIntensity: 0.75, wireframe: true }));
  neonArmor.position.set(0, 1.24, 0); neonArmor.visible = false; group.add(neonArmor);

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

  const seekerDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xff1f1f, fog: false })
  );
  seekerDot.position.y = 3.25; seekerDot.visible = false;
  const dotGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.28, fog: false, depthWrite: false })
  );
  seekerDot.add(dotGlow);
  group.add(seekerDot);

  const label = createNameSprite(name);
  group.add(label); scene.add(group);

  const pObj = {
    group,
    bodyGroup: av.bodyGroup,
    torsoGroup: av.torsoGroup,
    headGroup: av.headGroup,
    hairSwing: av.hairSwing,
    char3DGroup,
    crouchBlend: 0,
    mixer: null,
    actions: null,
    activeAction: 'idle',
    ufoGroup,
    carGroup,
    currentCarModel: -1,
    leftArm: av.leftArm,
    rightArm: av.rightArm,
    leftLeg: av.leftLeg,
    rightLeg: av.rightLeg,
    leftKnee: av.leftKnee,
    rightKnee: av.rightKnee,
    mats,
    mask,
    crown,
    neonArmor,
    ring,
    spotRing,
    slowRing,
    label,
    seekerDot
  };

  if (gender === 'remy') {
    loadRemyGlbTemplate((tpl, anims) => {
      if (!pObj.group.parent) return;
      const rClone = cloneRemyGlb(pObj.mats);
      pObj.char3DGroup.add(rClone);
      pObj.bodyGroup.visible = false;
      if (anims && (anims.idle || anims.walk || anims.run)) {
        const mixer = new THREE.AnimationMixer(rClone);
        const actions = {};
        if (anims.idle) actions.idle = mixer.clipAction(anims.idle);
        if (anims.walk) actions.walk = mixer.clipAction(anims.walk);
        if (anims.run) actions.run = mixer.clipAction(anims.run);
        if (anims.crouch) actions.crouch = mixer.clipAction(anims.crouch);
        if (anims.fall) actions.fall = mixer.clipAction(anims.fall);
        if (actions.idle) actions.idle.play();
        pObj.mixer = mixer;
        pObj.actions = actions;
        pObj.activeAction = 'idle';
      }
    });
  } else if (gender === 'walter') {
    loadWalterGlbTemplate((tpl, anims) => {
      if (!pObj.group.parent) return;
      const wClone = cloneWalterGlb(pObj.mats);
      pObj.char3DGroup.add(wClone);
      pObj.bodyGroup.visible = false;
      if (anims && anims.length > 0) {
        const mixer = new THREE.AnimationMixer(wClone);
        const pick = (names, idx) => {
          for (const nm of names) {
            const c = anims.find(a => a.name.toLowerCase().includes(nm));
            if (c) return c;
          }
          return anims[idx] || anims[0];
        };
        const actions = {
          idle: mixer.clipAction(pick(['idle', 'stand'], 0)),
          walk: mixer.clipAction(pick(['walk'], 1)),
          run: mixer.clipAction(pick(['run', 'sprint'], 2))
        };
        actions.idle.play();
        pObj.mixer = mixer;
        pObj.actions = actions;
        pObj.activeAction = 'idle';
      }
    });
  } else if (gender !== 'female') {
    loadMaleObjTemplate(() => {
      if (!pObj.group.parent) return;
      const objClone = cloneMaleObjWithColor(color, pObj.mats);
      pObj.char3DGroup.add(objClone);
      pObj.bodyGroup.visible = false;
    });
  }

  return pObj;
}

// --- LOBİ 360° CANLI 3D AVATAR ÖNİZLEME SAHNESİ (Erkek: man.obj, Kız: 3D Kız) ---
let pvRenderer = null, pvScene = null, pvCam = null, pvAvatar = null, pvObjRoot = null, pvMixer = null, pvRing = null, pvRaf = null;
let pvRotY = 0.25, pvDrag = false, pvLastX = 0, pvWaveTime = 0;

window.initAvatarPreview = function() {
  const canvas = document.getElementById('avatar-preview-canvas');
  if (!canvas || pvRenderer) return;
  try {
    pvRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    pvRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    pvRenderer.outputEncoding = THREE.sRGBEncoding;

    pvScene = new THREE.Scene();
    pvCam = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    pvCam.position.set(0, 1.32, 3.65);
    pvCam.lookAt(0, 1.02, 0);

    pvScene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.9));
    const keyL = new THREE.DirectionalLight(0xfff7ed, 1.25);
    keyL.position.set(2.5, 4.2, 3.5); pvScene.add(keyL);
    const rimL = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rimL.position.set(-2.5, 2.5, -2.5); pvScene.add(rimL);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.96, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 })
    );
    disc.position.y = -0.04; pvScene.add(disc);

    pvRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.035, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    pvRing.rotation.x = Math.PI / 2; pvRing.position.y = 0.01; pvScene.add(pvRing);

    const resizePv = () => {
      if (!pvRenderer || !canvas.parentElement) return;
      const w = canvas.parentElement.clientWidth || 260;
      const h = canvas.parentElement.clientHeight || 280;
      pvRenderer.setSize(w, h, false);
      pvCam.aspect = w / h;
      pvCam.updateProjectionMatrix();
    };
    resizePv();
    window.addEventListener('resize', resizePv);

    canvas.addEventListener('pointerdown', (e) => {
      pvDrag = true; pvLastX = e.clientX;
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!pvDrag) return;
      pvRotY += (e.clientX - pvLastX) * 0.012;
      pvLastX = e.clientX;
    });
    const endDrag = () => { pvDrag = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    window.refreshAvatarPreview();

    const loop = (t) => {
      if (!pvRenderer) return;
      pvRaf = requestAnimationFrame(loop);
      if (!pvDrag) pvRotY += 0.006;
      if (pvMixer) pvMixer.update(0.016);
      if (pvObjRoot) {
        pvObjRoot.rotation.y = pvRotY;
        pvObjRoot.position.y = pvMixer ? 0 : Math.sin(t * 0.003) * 0.025;
      } else if (pvAvatar) {
        pvAvatar.bodyGroup.rotation.y = pvRotY;
        const breathe = Math.sin(t * 0.003);
        pvAvatar.torsoGroup.scale.y = 1 + breathe * 0.014;
        pvAvatar.headGroup.rotation.y = Math.sin(t * 0.0018) * 0.12;
        if (pvWaveTime > 0) {
          pvWaveTime = Math.max(0, pvWaveTime - 0.016);
          pvAvatar.rightArm.rotation.z = -2.35 + Math.sin(t * 0.018) * 0.25;
          pvAvatar.rightArm.rotation.x = -0.25;
        } else {
          pvAvatar.rightArm.rotation.z *= 0.88;
          pvAvatar.rightArm.rotation.x = Math.sin(t * 0.0025) * 0.06;
        }
        pvAvatar.leftArm.rotation.x = -Math.sin(t * 0.0025) * 0.06;
        if (pvAvatar.hairSwing) pvAvatar.hairSwing.rotation.x = 0.05 + Math.sin(t * 0.003) * 0.04;
      }
      pvRenderer.render(pvScene, pvCam);
    };
    pvRaf = requestAnimationFrame(loop);
  } catch (err) {
    console.warn('Önizleme başlatılamadı:', err);
  }
};

function clearPreviewModels() {
  if (!pvScene) return;
  pvMixer = null;
  if (pvAvatar) {
    pvScene.remove(pvAvatar.bodyGroup);
    pvAvatar.bodyGroup.traverse(o => {
      if (o.isMesh) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }
    });
    pvAvatar = null;
  }
  if (pvObjRoot) {
    pvScene.remove(pvObjRoot);
    pvObjRoot.traverse(o => {
      if (o.isMesh && o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); }
    });
    pvObjRoot = null;
  }
}

window.refreshAvatarPreview = function() {
  if (!pvScene) return;
  clearPreviewModels();
  const g = typeof selectedGender !== 'undefined' ? selectedGender : 'male';
  const o = typeof selectedOutfit !== 'undefined' ? selectedOutfit : 'street';
  const c = typeof selectedColor !== 'undefined' ? selectedColor : 0x2563eb;

  if (pvRing) pvRing.material.color.setHex(g === 'remy' ? 0x38ef7d : (g === 'walter' ? 0xfacc15 : (g === 'female' ? 0xf59e0b : 0x38bdf8)));
  const badge = document.getElementById('pv-gender-badge');
  if (badge) {
    badge.textContent = g === 'remy' ? '🧑 REMY (3D)' : (g === 'walter' ? '🧪 WALTER WHITE' : (g === 'female' ? '👩 KIZ AVATAR' : '👨 ERKEK AVATAR'));
    badge.style.color = g === 'remy' ? '#38ef7d' : (g === 'walter' ? '#facc15' : (g === 'female' ? '#fbbf24' : '#38bdf8'));
  }

  if (g === 'remy') {
    loadRemyGlbTemplate((tpl, anims) => {
      if (!pvScene) return;
      if ((typeof selectedGender !== 'undefined' ? selectedGender : 'male') !== 'remy') return;
      clearPreviewModels();
      pvObjRoot = cloneRemyGlb();
      pvScene.add(pvObjRoot);
      if (anims && anims.idle) {
        pvMixer = new THREE.AnimationMixer(pvObjRoot);
        pvMixer.clipAction(anims.idle).play();
      }
    });
  } else if (g === 'walter') {
    loadWalterGlbTemplate(() => {
      if (!pvScene) return;
      if ((typeof selectedGender !== 'undefined' ? selectedGender : 'male') !== 'walter') return;
      clearPreviewModels();
      pvObjRoot = cloneWalterGlb();
      pvScene.add(pvObjRoot);
    });
  } else if (g === 'female') {
    pvAvatar = buildStylizedAvatar('female', o, c, []);
    pvScene.add(pvAvatar.bodyGroup);
    pvWaveTime = 1.25;
  } else {
    loadMaleObjTemplate(() => {
      if (!pvScene) return;
      if ((typeof selectedGender !== 'undefined' ? selectedGender : 'male') !== 'male') return;
      clearPreviewModels();
      pvObjRoot = cloneMaleObjWithColor(typeof selectedColor !== 'undefined' ? selectedColor : c);
      pvScene.add(pvObjRoot);
    });
  }
};

window.stopAvatarPreview = function() {
  if (pvRaf) { cancelAnimationFrame(pvRaf); pvRaf = null; }
  if (pvRenderer) {
    clearPreviewModels();
    pvRenderer.dispose();
    pvRenderer = null;
    pvScene = null;
  }
};

const particles = [];
const MAX_PARTICLES = 500;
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
