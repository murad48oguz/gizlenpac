const fs = require('fs');
let srv = fs.readFileSync('server.js', 'utf8');

// 1. car_enter / car_exit dinleyicisini kesin olarak ekle
if (!srv.includes("type === 'car_enter'") && !srv.includes('type === "car_enter"')) {
  const m = srv.match(/(\w+)\.type\s*===\s*['"]use_power['"]/);
  if (!m) {
    console.error('❌ server.js içinde use_power bulunamadı!');
    process.exit(1);
  }
  const v = m[1];
  const handler = `if (${v}.type === 'car_enter' && currentPlayer && currentRoom) {
        if (currentPlayer.role === 'caught' || currentPlayer.ufoTimer > 0 || (currentPlayer.carTimer || 0) > 0) return;
        if (currentPlayer.coins < 80) {
          ws.send(JSON.stringify({ type: 'system', text: '❌ Araç sürmek için 80 Altın gerekli!' }));
          return;
        }
        currentPlayer.coins -= 80;
        currentPlayer.carTimer = 20;
        currentPlayer.carModel = Number(${v}.carModel) || 0;
        broadcast(currentRoom, { type: 'system', text: '🚗 ' + currentPlayer.name + ' bir arabaya atladı!' });
        return;
      }
      if (${v}.type === 'car_exit' && currentPlayer) {
        currentPlayer.carTimer = 0;
        return;
      }
      `;

  // "else if (msg.type === 'use_power'..." veya "if (msg.type === 'use_power'..." öncesine ekle
  srv = srv.replace(
    new RegExp(`(else\\s+)?if\\s*\\(\\s*${v}\\.type\\s*===\\s*['"]use_power['"]`),
    (match, elsePart) => {
      if (elsePart) return `else { ${handler} ${match.replace(/^else\s+/, '')}`;
      return `${handler}${match}`;
    }
  );
  // Eğer else { açtıysak sonunu kapatmak yerine temiz şekilde ws.on('message') içine koyalım
  if (srv.includes(`else { if (${v}.type === 'car_enter'`)) {
    // Geri al ve doğrudan JSON.parse satırının hemen altına ekle (en temiz ve garantili yöntem)
    srv = fs.readFileSync('server.js', 'utf8');
    srv = srv.replace(
      new RegExp(`(const|let)\\s+${v}\\s*=\\s*JSON\\.parse\\([^\\n]+\\n`),
      (line) => line + `      ${handler}\n`
    );
  }
}

// 2. carTimer geri sayımı ve snapshot alanını doğrula
if (!srv.includes('car: (p.carTimer || 0) > 0')) {
  srv = srv.replace(/ufo:\s*p\.ufoTimer\s*>\s*0/g, 'ufo: p.ufoTimer > 0, car: (p.carTimer || 0) > 0, carModel: p.carModel || 0');
}

fs.writeFileSync('server.js', srv);
console.log('✅ server.js araç sürme dinleyicisi başarıyla eklendi!');
