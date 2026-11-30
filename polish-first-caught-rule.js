const fs = require('fs');

// 1. server.js — Sıralı yakalanma listesi (caughtOrder) + ilk ebelenen anonsu & etiketi
let srv = fs.readFileSync('server.js', 'utf8');

if (!srv.includes('caughtOrder')) {
  srv = srv.replace(
    `      firstCaughtId: null,`,
    `      firstCaughtId: null,\n      caughtOrder: [],`
  );
  srv = srv.replace(
    `  room.firstCaughtId = null;`,
    `  room.firstCaughtId = null;\n  room.caughtOrder = [];`
  );
  srv = srv.replaceAll(
    `if (!room.firstCaughtId) room.firstCaughtId = p.id;`,
    `room.caughtOrder.push(p.id);
              if (!room.firstCaughtId) {
                room.firstCaughtId = p.id;
                broadcast(room, { type: 'system', text: \`🎯 İlk ebelenen \${p.name} oldu — sonraki turun ebesi!\` });
              }`
  );
  srv = srv.replaceAll(
    `if (!room.firstCaughtId) room.firstCaughtId = target.id;`,
    `room.caughtOrder.push(target.id);
              if (!room.firstCaughtId) {
                room.firstCaughtId = target.id;
                broadcast(room, { type: 'system', text: \`🎯 İlk ebelenen \${target.name} oldu — sonraki turun ebesi!\` });
              }`
  );
  srv = srv.replace(
    `  if (room.firstCaughtId && room.players.has(room.firstCaughtId)) {
    room.nextSeekerId = room.firstCaughtId;
    const ns = room.players.get(room.firstCaughtId);
    nextSeekerName = ns.name;
    broadcast(room, { type: 'system', text: \`🔄 Yeni turun ebesi ilk sobelenen \${ns.name} olacak!\` });`,
    `  const firstActiveCaught = room.caughtOrder.find(cid => room.players.has(cid));
  if (firstActiveCaught) {
    room.firstCaughtId = firstActiveCaught;
    room.nextSeekerId = firstActiveCaught;
    const ns = room.players.get(firstActiveCaught);
    nextSeekerName = ns.name;
    broadcast(room, { type: 'system', text: \`🔄 Yeni turun ebesi ilk sobelenen \${ns.name} olacak!\` });`
  );
  srv = srv.replace(
    `    safe: Boolean(p.safe),`,
    `    safe: Boolean(p.safe),\n    isFirstCaught: p.id === room.firstCaughtId,`
  );

  fs.writeFileSync('server.js', srv);
  console.log('✅ server.js güncellendi.');
}

// 2. public/game.js — İlk ebelenen rozeti + yeni tur başlangıç konum senkronizasyonu
let game = fs.readFileSync('public/game.js', 'utf8');

if (!game.includes('isFirstCaught')) {
  game = game.replace(
    `      gameState = data.state;`,
    `      const prevGameState = gameState;\n      gameState = data.state;`
  );
  game = game.replace(
    `if (myState.role !== p.role && data.state === 'hiding') { myState.x = p.x; myState.z = p.z; }`,
    `if ((myState.role !== p.role || prevGameState !== 'hiding') && data.state === 'hiding') { myState.x = p.x; myState.z = p.z; }`
  );
  game = game.replace(
    `else if (r.role === 'caught') badge = '<span class="badge-role" style="background:#334155;color:#cbd5e1;">👻 Ebelendi</span>';`,
    `else if (r.role === 'caught') badge = r.isFirstCaught ? '<span class="badge-role" style="background:#b45309;color:#fef3c7;">🎯 İlk Ebelenen (Yeni Ebe)</span>' : '<span class="badge-role" style="background:#334155;color:#cbd5e1;">👻 Ebelendi</span>';`
  );

  fs.writeFileSync('public/game.js', game);
  console.log('✅ public/game.js güncellendi.');
}
