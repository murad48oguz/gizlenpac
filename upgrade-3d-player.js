const fs = require('fs');

// 1. index.html -> SkeletonUtils.js ekle (SkinnedMesh klonlama için şart)
let html = fs.readFileSync('public/index.html', 'utf8');
if (!html.includes('SkeletonUtils.js')) {
  html = html.replace(
    `<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js"></script>`,
    `<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js"></script>\n  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js"></script>`
  );
  fs.writeFileSync('public/index.html', html);
}

// 2. public/game.js -> Animasyonlu 3D Karakter Yükleyici + AnimationMixer
let game = fs.readFileSync('public/game.js', 'utf8');

if (!game.includes('attachPlayer3DModel')) {
  const loaderBlock = `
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
`;

  game = game.replace(
    `// --- GERÇEKÇİ İNSAN AVATARI + 4 KIYAFET STİLİ ---`,
    loaderBlock + `\n// --- GERÇEKÇİ İNSAN AVATARI + 4 KIYAFET STİLİ ---`
  );

  // createPlayerMesh içine char3DGroup ekle ve modeli bağla
  game = game.replace(
    `  group.add(bodyGroup);`,
    `  group.add(bodyGroup);\n  const char3DGroup = new THREE.Group(); group.add(char3DGroup);`
  );

  game = game.replace(
    `  return { group, bodyGroup, ufoGroup, carGroup, currentCarModel: -1, leftArm, rightArm, leftLeg, rightLeg, mats, mask, crown, neonArmor, ring, spotRing, slowRing, label };`,
    `  const pObj = { group, bodyGroup, char3DGroup, mixer: null, actions: null, activeAction: 'idle', ufoGroup, carGroup, currentCarModel: -1, leftArm, rightArm, leftLeg, rightLeg, mats, mask, crown, neonArmor, ring, spotRing, slowRing, label };\n  attachPlayer3DModel(pObj);\n  return pObj;`
  );

  // Arabaya binince 3D karakteri de gizle
  game = game.replace(
    `    m.bodyGroup.visible = !e.car;`,
    `    const has3D = m.char3DGroup && m.char3DGroup.children.length > 0;\n    m.bodyGroup.visible = !e.car && !has3D;\n    if (m.char3DGroup) m.char3DGroup.visible = !e.car && !e.ufo;`
  );

  // Animate döngüsünde AnimationMixer güncelle (Idle / Walk / Run geçişi)
  const animUpdate = `
    if (m.mixer && m.actions) {
      m.mixer.update(dt);
      const isSprint = id === myId && (keys['ShiftLeft'] || keys['ShiftRight']) && stamina > 5;
      const desired = (!moving || e.ufo || e.car) ? 'idle' : (isSprint ? 'run' : 'walk');
      if (m.activeAction !== desired && m.actions[desired]) {
        m.actions[m.activeAction]?.fadeOut(0.18);
        m.actions[desired].reset().fadeIn(0.18).play();
        m.activeAction = desired;
      }
    }
`;
  game = game.replace(
    `    if (moving && !e.ufo) {`,
    animUpdate + `    if (moving && !e.ufo) {`
  );

  // Sahte dublörlerin de animasyonunu güncelle
  game = game.replace(
    `    if (dm.moving) {`,
    `    if (m.mixer && m.actions) {
      m.mixer.update(dt);
      const desired = dm.moving ? 'run' : 'idle';
      if (m.activeAction !== desired && m.actions[desired]) {
        m.actions[m.activeAction]?.fadeOut(0.18);
        m.actions[desired].reset().fadeIn(0.18).play();
        m.activeAction = desired;
      }
    }
    if (dm.moving) {`
  );

  fs.writeFileSync('public/game.js', game);
  console.log('✅ Gerçekçi animasyonlu 3D karakter sistemi eklendi!');
} else {
  console.log('ℹ️ 3D karakter sistemi zaten ekli.');
}
