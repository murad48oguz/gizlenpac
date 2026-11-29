const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, 'public', 'assets', 'polyhaven');
const HEADERS = { 'User-Agent': 'Saklambac3D/1.0' };

const TEXTURES = {
  grass: 'aerial_grass_rock',
  asphalt: 'asphalt_02',
  sidewalk: 'concrete_pavement',
  plaster: 'beige_wall_001',
  roof: 'clay_roof_tiles',
  wood: 'wood_planks'
};

const HDRIS = {
  day: 'kloofendal_48d_partly_cloudy_puresky',
  night: 'moonless_golf'
};

async function downloadFile(url, dest) {
  if (fs.existsSync(dest)) return;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`İndirme hatası (${res.status}):${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
}

function pickUrl(mapObj) {
  if (!mapObj || !mapObj['1k']) return null;
  const k = mapObj['1k'];
  return (k.jpg && k.jpg.url) || (k.png && k.png.url) || null;
}

async function run() {
  for (const [name, id] of Object.entries(TEXTURES)) {
    console.log(`⬇️ Doku indiriliyor: ${name} (${id})...`); const files = await (await fetch(`https://api.polyhaven.com/files/${id}`, { headers: HEADERS })).json();
    const diffUrl = pickUrl(files.Diffuse);
    const norUrl = pickUrl(files.nor_gl);
    const roughUrl = pickUrl(files.Rough || files.roughness || files.arm);

    if (diffUrl) await downloadFile(diffUrl, path.join(OUT_DIR, name, 'diff.jpg'));
    if (norUrl) await downloadFile(norUrl, path.join(OUT_DIR, name, 'nor_gl.jpg'));
    if (roughUrl) await downloadFile(roughUrl, path.join(OUT_DIR, name, 'rough.jpg'));
  }

  for (const [name, id] of Object.entries(HDRIS)) {
    console.log(`⬇️ HDRI indiriliyor: ${name} (${id})...`);
    const files = await (await fetch(`https://api.polyhaven.com/files/${id}`, { headers: HEADERS })).json(); const hdrUrl = files.hdri?.['1k']?.hdr?.url; if (hdrUrl) await downloadFile(hdrUrl, path.join(OUT_DIR, 'hdri', `${name}.hdr`));
  }

  console.log('✅ Tüm Poly Haven dokuları ve HDRI dosyaları hazır!');
}

run().catch(err => console.error('Hata:', err));
