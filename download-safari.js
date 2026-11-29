const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'public', 'assets', 'polyhaven', 'hdri', 'day.hdr');
const HEADERS = { 'User-Agent': 'Saklambac3D/1.0' };

async function run() {
  console.log('⬇️ Safari Sunset 2K HDRI indiriliyor...');
  const files = await (await fetch('https://api.polyhaven.com/files/safari_sunset', { headers: HEADERS })).json();
  const url = files.hdri?.['2k']?.hdr?.url || files.hdri?.['1k']?.hdr?.url;
  if (!url) throw new Error('HDRI URL bulunamadı');
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error('İndirme hatası: ' + res.status);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, Buffer.from(await res.arrayBuffer()));
  console.log('✅ safari_sunset başarıyla indirildi ->', OUT);
}

run().catch(console.error);
