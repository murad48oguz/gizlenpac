const fs = require('fs');

// 1. index.html -> DRACOLoader ekle
let html = fs.readFileSync('public/index.html', 'utf8');
if (!html.includes('DRACOLoader.js')) {
  html = html.replace(
    `<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>`,
    `<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>\n  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js"></script>`
  );
  fs.writeFileSync('public/index.html', html);
}

// 2. game.js -> Draco yapılandırması + Otomatik .glb değiştirici
let game = fs.readFileSync('public/game.js', 'utf8');

if (!game.includes('placeCustomGLB')) {
  game = game.replace(
    `const gltfLoader = new THREE.GLTFLoader();`,
    `const gltfLoader = new THREE.GLTFLoader();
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
    if (fallbackObj) fallbackObj.visible = false;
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
}`
  );

  // Arabalara car.glb bağla (uzunluk: 4.6m)
  game = game.replace(
    `g.position.set(x, 0, z); g.rotation.y = angle; scene.add(g);\n  colliders.push({ cx: x, cz: z, hw: 1.12, hd: 2.38, angle });`,
    `g.position.set(x, 0, z); g.rotation.y = angle; scene.add(g);\n  placeCustomGLB('car.glb', 4.6, 'maxXZ', x, z, angle, g);\n  colliders.push({ cx: x, cz: z, hw: 1.12, hd: 2.38, angle });`
  );

  // Ağaçlara tree.glb bağla (yükseklik: 6.2m * sc)
  game = game.replace(
    `g.position.set(x, 0, z); scene.add(g);\n  colliders.push({ cx: x, cz: z, hw: 0.48, hd: 0.48, angle: 0 });`,
    `g.position.set(x, 0, z); scene.add(g);\n  placeCustomGLB('tree.glb', 6.2 * sc, 'y', x, z, Math.random() * Math.PI * 2, g);\n  colliders.push({ cx: x, cz: z, hw: 0.48, hd: 0.48, angle: 0 });`
  );

  // Çalılara bush.glb bağla (yükseklik: r * 1.15)
  game = game.replace(
    `g.position.set(x, 0, z); scene.add(g);\n  hideSpots.push({ x, z, radius: r, group: g, phase: Math.random() * 6 });`,
    `g.position.set(x, 0, z); scene.add(g);\n  placeCustomGLB('bush.glb', r * 1.15, 'y', x, z, Math.random() * Math.PI * 2, g);\n  hideSpots.push({ x, z, radius: r, group: g, phase: Math.random() * 6 });`
  );

  fs.writeFileSync('public/game.js', game);
  console.log('✅ Draco + .glb otomatik yükleyici eklendi!');
} else {
  console.log('ℹ️ .glb yükleyici zaten kurulu.');
}
