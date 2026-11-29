const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, 'public', 'assets', 'polyhaven', 'models');
const HEADERS = { 'User-Agent': 'Saklambac3D/1.0' };

const TARGETS = {
  crate: ['crate', 'wooden_crate', 'box'],
  barrel: ['barrel', 'drum'],
  bench: ['bench', 'park_bench'],
  rock: ['boulder', 'rock', 'stone']
};

async function downloadFile(url, dest) {
  if (fs.existsSync(dest)) return;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`İndirme hatası (${res.status}): ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
}

async function run() {
  console.log('🔍 Poly Haven 3D model listesi alınıyor...');
  const allModels = await (await fetch('https://api.polyhaven.com/assets?t=models', { headers: HEADERS })).json();
  const ids = Object.keys(allModels);

  for (const [slot, keywords] of Object.entries(TARGETS)) {
    const matchId = ids.find(id => keywords.some(k => id.toLowerCase().includes(k)));
    if (!matchId) {
      console.log(`⚠️ ${slot} için uygun model bulunamadı, atlanıyor.`);
      continue;
    }

    console.log(`⬇️ 3D Model indiriliyor: ${slot} -> ${matchId}`);
    const files = await (await fetch(`https://api.polyhaven.com/files/${matchId}`, { headers: HEADERS })).json();
    const gltfInfo = files.gltf?.['1k']?.gltf;
    if (!gltfInfo || !gltfInfo.url) {
      console.log(`⚠️ ${matchId} için 1k gltf bulunamadı.`);
      continue;
    }

    const slotDir = path.join(OUT_DIR, slot);
    await downloadFile(gltfInfo.url, path.join(slotDir, 'model.gltf'));

    if (gltfInfo.include) {
      for (const [relPath, info] of Object.entries(gltfInfo.include)) {
        if (info && info.url) {
          await downloadFile(info.url, path.join(slotDir, relPath));
        }
      }
    }
  }

  console.log('✅ Tüm Poly Haven 3D modelleri indirildi!');
}

run().catch(err => console.error('Hata:', err));
