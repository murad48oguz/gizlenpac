const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, 'public')));

const rooms = new Map();
const TICK_RATE = 20;
const HIDING_TIME = 30;
const SEEKING_TIME = 180;
const MAP_LIMIT = 98;
const BASE_RADIUS = 5.2;

const SHOP_PRICES = {
  skin_mask: 150, skin_crown: 250, skin_neon: 300,
  trail_fire: 180, trail_star: 200,
  fin_lightning: 220, fin_confetti: 180,
  pwr_invis: 60, pwr_decoy: 40, pwr_slow: 30, pwr_smoke: 25, pwr_ufo: 120
};

function getOrCreateRoom(code) {
  if (!rooms.has(code)) {
    rooms.set(code, {
      code, state: 'lobby', isNight: false, timer: 0, winner: '',
      players: new Map(), decoys: [], smokes: [], projectiles: []
    });
  }
  return rooms.get(code);
}

function broadcast(room, data) {
  const msg = JSON.stringify(data);
  for (const player of room.players.values()) {
    if (player.ws.readyState === WebSocket.OPEN) player.ws.send(msg);
  }
}

function startGame(room) {
  const playerList = Array.from(room.players.values());
  if (playerList.length < 2) return;

  room.state = 'hiding';
  room.timer = HIDING_TIME;
  room.winner = '';
  room.decoys = []; room.smokes = []; room.projectiles = [];

  const seekerIndex = Math.floor(Math.random() * playerList.length);
  playerList.forEach((p, idx) => {
    p.spotted = false; p.safeTimer = 0; p.invisTimer = 0; p.slowTimer = 0; p.ufoTimer = 0; p.hidden = false;
    if (idx === seekerIndex) { p.role = 'seeker'; p.x = 0; p.z = 0; }
    else {
      p.role = 'hider';
      const angle = (idx / playerList.length) * Math.PI * 2;
      p.x = Math.cos(angle) * 10; p.z = Math.sin(angle) * 10;
    }
  });

  broadcast(room, { type: 'system', text: `Oyun başladı! Ebe: ${playerList[seekerIndex].name}. Dağılın!` });
}

wss.on('connection', (ws) => {
  let currentPlayer = null, currentRoom = null;

  ws.on('message', (raw) => {
    let data;
    try { data = JSON.parse(raw); } catch { return; }

    if (data.type === 'join') {
      const roomCode = (data.room || '1001').toUpperCase().slice(0, 8);
      const name = (data.name || 'Oyuncu').trim().slice(0, 14) || 'Oyuncu';
      const gender = data.gender === 'female' ? 'female' : 'male';
      const outfit = ['street', 'tactical', 'formal', 'sport'].includes(data.outfit) ? data.outfit : 'street';
      const color = Number(data.color) || 0x2563eb;
      currentRoom = getOrCreateRoom(roomCode);

      const id = Math.random().toString(36).slice(2, 9);
      currentPlayer = {
        id, name, gender, outfit, color, ws,
        x: (Math.random() - 0.5) * 12, z: (Math.random() - 0.5) * 12, rotY: 0,
        role: currentRoom.state === 'lobby' ? 'hider' : 'caught',
        hidden: false, spotted: false,
        safeTimer: 0, invisTimer: 0, slowTimer: 0, ufoTimer: 0, carTimer: 0, carModel: 0,
        coins: 500, skin: 'none', trail: 'none', finisher: 'none', owned: []
      };

      currentRoom.players.set(id, currentPlayer);
      ws.send(JSON.stringify({ type: 'welcome', id, room: roomCode }));
      broadcast(currentRoom, { type: 'system', text: `${name} odaya katıldı.` });
    }

    if (!currentPlayer || !currentRoom) return;

    if (data.type === 'move') {
      if (currentRoom.state === 'hiding' && currentPlayer.role === 'seeker') return;
      currentPlayer.x = Math.max(-MAP_LIMIT, Math.min(MAP_LIMIT, Number(data.x) || 0));
      currentPlayer.z = Math.max(-MAP_LIMIT, Math.min(MAP_LIMIT, Number(data.z) || 0));
      currentPlayer.rotY = Number(data.rotY) || 0;
      currentPlayer.hidden = Boolean(data.hidden);
    }

    if (data.type === 'toggle_night' && currentRoom.state === 'lobby') {
      currentRoom.isNight = !currentRoom.isNight;
      broadcast(currentRoom, { type: 'system', text: currentRoom.isNight ? '🌙 Gece Modu açıldı! Ebe el feneri kullanacak.' : '☀️ Gündüz Modu açıldı.' });
    }

    if (data.type === 'add_vip_coins') {
      currentPlayer.coins += 1000;
      ws.send(JSON.stringify({ type: 'fx', fx: 'coin' }));
    }

    if (data.type === 'buy_cosmetic') {
      const item = data.item, price = SHOP_PRICES[item];
      if (!price) return;
      if (!currentPlayer.owned.includes(item)) {
        if (currentPlayer.coins < price) return;
        currentPlayer.coins -= price; currentPlayer.owned.push(item);
      }
      if (item.startsWith('skin_')) currentPlayer.skin = item;
      if (item.startsWith('trail_')) currentPlayer.trail = item;
      if (item.startsWith('fin_')) currentPlayer.finisher = item;
      ws.send(JSON.stringify({ type: 'fx', fx: 'coin' }));
    }

    if (data.type === 'car_enter' && currentPlayer && currentRoom) {
        if (currentPlayer.role === 'caught' || currentPlayer.ufoTimer > 0 || (currentPlayer.carTimer || 0) > 0) return;
        if (currentPlayer.coins < 80) {
          ws.send(JSON.stringify({ type: 'system', text: '❌ Araç sürmek için 80 Altın gerekli!' }));
          return;
        }
        currentPlayer.coins -= 80;
        currentPlayer.carTimer = 20;
        currentPlayer.carModel = Number(data.carModel) || 0;
        currentPlayer.carIndex = (data.carIndex !== undefined) ? Number(data.carIndex) : -1;
        broadcast(currentRoom, { type: 'system', text: '🚗 ' + currentPlayer.name + ' bir arabaya atladı!' });
        return;
      }
      if (data.type === 'car_exit' && currentPlayer && currentRoom) {
        currentPlayer.carTimer = 0;
        broadcast(currentRoom, { type: 'car_park', carIndex: Number(data.carIndex), x: currentPlayer.x, z: currentPlayer.z, rotY: currentPlayer.rotY });
        return;
      }
      if (data.type === 'use_power' && currentPlayer.role !== 'caught') {
      const pwr = data.power, price = SHOP_PRICES[`pwr_${pwr}`];
      if (!price || currentPlayer.coins < price) return;

      if (pwr === 'invis' && currentPlayer.role === 'hider') {
        currentPlayer.coins -= price; currentPlayer.invisTimer = 8; currentPlayer.spotted = false;
        ws.send(JSON.stringify({ type: 'fx', fx: 'invis' }));
        broadcast(currentRoom, { type: 'system', text: `👻 Bir oyuncu VIP Görünmezlik kullandı!` });
      } else if (pwr === 'decoy' && currentPlayer.role === 'hider') {
        currentPlayer.coins -= price;
        currentRoom.decoys.push({
          id: 'decoy_' + Math.random().toString(36).slice(2, 8),
          ownerId: currentPlayer.id, name: currentPlayer.name, gender: currentPlayer.gender,
          outfit: currentPlayer.outfit, color: currentPlayer.color, skin: currentPlayer.skin,
          x: currentPlayer.x, z: currentPlayer.z, rotY: currentPlayer.rotY, targetRotY: currentPlayer.rotY, state: "walk", stateTimer: 1.5, moving: true, ttl: 18
        });
        ws.send(JSON.stringify({ type: 'fx', fx: 'decoy_spawn' }));
      } else if (pwr === 'slow') {
        currentPlayer.coins -= price;
        const speed = 42;
        let aimAngle = currentPlayer.rotY;
        let bestDist = 30;
        for (const p of currentRoom.players.values()) {
          if (p.id === currentPlayer.id || p.role === 'caught' || p.ufoTimer > 0 || p.invisTimer > 0) continue;
          const d = Math.hypot(p.x - currentPlayer.x, p.z - currentPlayer.z);
          if (d < bestDist) {
            bestDist = d;
            aimAngle = Math.atan2(p.x - currentPlayer.x, p.z - currentPlayer.z);
          }
        }
        currentRoom.projectiles.push({
          id: 'prj_' + Math.random().toString(36).slice(2, 7),
          ownerId: currentPlayer.id,
          x: currentPlayer.x + Math.sin(aimAngle) * 1.1,
          z: currentPlayer.z + Math.cos(aimAngle) * 1.1,
          vx: Math.sin(aimAngle) * speed, vz: Math.cos(aimAngle) * speed, ttl: 1.4
        });
        broadcast(currentRoom, { type: 'fx', fx: 'shoot', x: currentPlayer.x, z: currentPlayer.z });
      } else if (pwr === 'smoke') {
        currentPlayer.coins -= price;
        currentRoom.smokes.push({ id: 'smk_' + Math.random().toString(36).slice(2, 7), x: currentPlayer.x, z: currentPlayer.z, ttl: 8 });
        broadcast(currentRoom, { type: 'fx', fx: 'smoke', x: currentPlayer.x, z: currentPlayer.z });
      } else if (pwr === 'ufo' && currentPlayer.role === 'seeker' && currentPlayer.ufoTimer <= 0) {
        currentPlayer.coins -= price;
        currentPlayer.ufoTimer = 12;
        broadcast(currentRoom, { type: 'fx', fx: 'ufo', x: currentPlayer.x, z: currentPlayer.z });
        broadcast(currentRoom, { type: 'system', text: `🛸 Ebe ${currentPlayer.name} UFO'ya bindi! Mahalleyi gökyüzünden tarıyor!` });
      }
    }

    if (data.type === 'spot' && currentRoom.state === 'seeking' && currentPlayer.role === 'seeker') {
      const decoyIdx = currentRoom.decoys.findIndex(d => d.id === data.targetId);
      if (decoyIdx !== -1) {
        const dec = currentRoom.decoys[decoyIdx];
        currentRoom.decoys.splice(decoyIdx, 1);
        broadcast(currentRoom, { type: 'fx', fx: 'decoy_bust', x: dec.x, z: dec.z });
        broadcast(currentRoom, { type: 'system', text: `😂 ${currentPlayer.name}, ${dec.name} oyuncusunun SAHTE DUBLÖRÜNÜ ebelemeye çalıştı!` });
        return;
      }

      const target = currentRoom.players.get(data.targetId);
      if (target && target.role === 'hider' && !target.spotted && target.safeTimer <= 0 && target.invisTimer <= 0) {
        const dist = Math.hypot(currentPlayer.x - target.x, currentPlayer.z - target.z);
        const maxDist = target.hidden ? 6.5 : (currentPlayer.ufoTimer > 0 ? 28 : 22);
        if (dist <= maxDist) {
          target.spotted = true;
          broadcast(currentRoom, { type: 'fx', fx: 'spot' });
          broadcast(currentRoom, { type: 'system', text: `👀 ${currentPlayer.name}, ${target.name} oyuncusunu gördü! SOBE NOKTASINA KOŞUN!` });
        }
      }
    }

    if (data.type === 'start' && (currentRoom.state === 'lobby' || currentRoom.state === 'ended')) startGame(currentRoom);
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      currentRoom.players.delete(currentPlayer.id);
      broadcast(currentRoom, { type: 'system', text: `${currentPlayer.name} ayrıldı.` });
      if (currentRoom.players.size === 0) rooms.delete(currentRoom.code);
    }
  });
});

setInterval(() => {
  const dt = 1 / TICK_RATE;
  for (const room of rooms.values()) {
    if (room.players.size === 0) continue;

    for (let i = room.decoys.length - 1; i >= 0; i--) {
      const d = room.decoys[i];
      d.ttl -= dt;
      d.stateTimer -= dt;
      if (d.stateTimer <= 0) {
        const r = Math.random();
        if (r < 0.22) {
          d.state = "pause";
          d.stateTimer = 0.8 + Math.random() * 1.4;
          d.targetRotY = d.rotY + (Math.random() - 0.5) * 2.2;
        } else if (r < 0.55) {
          d.state = "sprint";
          d.stateTimer = 1.2 + Math.random() * 1.8;
          d.targetRotY = d.rotY + (Math.random() - 0.5) * 1.4;
        } else {
          d.state = "walk";
          d.stateTimer = 1.5 + Math.random() * 2.2;
          d.targetRotY = d.rotY + (Math.random() - 0.5) * 1.8;
        }
      }
      // Harita sınırına yaklaşırsa içeri dön
      if (Math.abs(d.x) > MAP_LIMIT - 8 || Math.abs(d.z) > MAP_LIMIT - 8) {
        d.targetRotY = Math.atan2(-d.x, -d.z);
        d.state = "walk";
      }
      // Yumuşak dönüş
      let diff = d.targetRotY - d.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      d.rotY += diff * 5 * dt;

      const spd = d.state === "sprint" ? 13.5 : (d.state === "walk" ? 9.2 : 0);
      d.moving = spd > 0;
      if (d.moving) {
        d.x = Math.max(-MAP_LIMIT, Math.min(MAP_LIMIT, d.x + Math.sin(d.rotY) * spd * dt));
        d.z = Math.max(-MAP_LIMIT, Math.min(MAP_LIMIT, d.z + Math.cos(d.rotY) * spd * dt));
      }
      if (d.ttl <= 0) room.decoys.splice(i, 1);
    }
    for (let i = room.smokes.length - 1; i >= 0; i--) {
      room.smokes[i].ttl -= dt;
      if (room.smokes[i].ttl <= 0) room.smokes.splice(i, 1);
    }
    for (let i = room.projectiles.length - 1; i >= 0; i--) {
      const pr = room.projectiles[i]; pr.x += pr.vx * dt; pr.z += pr.vz * dt; pr.ttl -= dt;
      let hit = false;
      for (const p of room.players.values()) {
        if (p.id === pr.ownerId || p.role === 'caught' || p.ufoTimer > 0) continue;
        if (Math.hypot(p.x - pr.x, p.z - pr.z) < 2.4) {
          p.slowTimer = 5.0; hit = true;
          broadcast(room, { type: 'fx', fx: 'slow_hit', x: p.x, z: p.z });
          broadcast(room, { type: 'system', text: `❄️ ${p.name} buz silahıyla vuruldu! 5 saniye yavaşladı!` });
          break;
        }
      }
      if (hit || pr.ttl <= 0) room.projectiles.splice(i, 1);
    }

    for (const p of room.players.values()) {
      if (p.safeTimer > 0) p.safeTimer = Math.max(0, p.safeTimer - dt);
      if (p.invisTimer > 0) p.invisTimer = Math.max(0, p.invisTimer - dt);
      if (p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);
      if (p.ufoTimer > 0) p.ufoTimer = Math.max(0, p.ufoTimer - dt);
      if (p.carTimer > 0) {
        p.carTimer = Math.max(0, p.carTimer - dt);
        if (p.carTimer === 0) {
          broadcast(room, { type: 'car_park', carIndex: p.carIndex, x: p.x, z: p.z, rotY: p.rotY });
        }
      }
    }

    if (room.state === 'hiding') {
      room.timer -= dt;
      if (room.timer <= 0) {
        room.state = 'seeking'; room.timer = SEEKING_TIME;
        broadcast(room, { type: 'system', text: 'Süre doldu! Ebe aramaya başladı!' });
      }
    } else if (room.state === 'seeking') {
      room.timer -= dt;
      const seekers = [], hiders = [];
      for (const p of room.players.values()) {
        if (p.role === 'seeker') seekers.push(p);
        else if (p.role === 'hider') hiders.push(p);
      }

      for (const h of hiders) {
        if (h.spotted && Math.hypot(h.x, h.z) <= BASE_RADIUS) {
          h.spotted = false; h.safeTimer = 6; h.coins += 50;
          broadcast(room, { type: 'fx', fx: 'coin' });
          broadcast(room, { type: 'system', text: `⚡ ${h.name} ebeden önce SOBE yapıp kurtuldu! (+50 Altın)` });
        }
      }

      for (const s of seekers) {
        if (s.ufoTimer <= 0 && Math.hypot(s.x, s.z) <= BASE_RADIUS) {
          const spottedHiders = hiders.filter(h => h.spotted);
          if (spottedHiders.length > 0) {
            const names = [];
            spottedHiders.forEach(h => {
              h.role = 'caught'; h.spotted = false; s.coins += 75; names.push(h.name);
              broadcast(room, { type: 'fx', fx: s.finisher === 'fin_confetti' ? 'confetti' : 'lightning', x: h.x, z: h.z });
            });
            broadcast(room, { type: 'system', text: `🔥 SOBE! ${s.name}, ${names.join(', ')} oyuncusunu ebeledi! (+75 Altın)` });
          }
        }
      }

      const remainingHiders = Array.from(room.players.values()).filter(p => p.role === 'hider').length;
      if (remainingHiders === 0) { room.state = 'ended'; room.winner = 'EBE KAZANDI!'; seekers.forEach(s => s.coins += 120); }
      else if (room.timer <= 0) { room.state = 'ended'; room.winner = 'SAKLANANLAR KAZANDI!'; hiders.forEach(h => h.coins += 120); }
    }

    broadcast(room, {
      type: 'state', state: room.state, isNight: room.isNight,
      timer: Math.max(0, Math.ceil(room.timer)), winner: room.winner,
      decoys: room.decoys.map(d => ({ id: d.id, name: d.name, gender: d.gender, outfit: d.outfit, x: +d.x.toFixed(2), z: +d.z.toFixed(2), rotY: +d.rotY.toFixed(2), moving: Boolean(d.moving), color: d.color, skin: d.skin })),
      smokes: room.smokes.map(s => ({ id: s.id, x: +s.x.toFixed(1), z: +s.z.toFixed(1) })),
      projectiles: room.projectiles.map(pr => ({ id: pr.id, x: +pr.x.toFixed(2), z: +pr.z.toFixed(2) })),
      players: Array.from(room.players.values()).map(p => ({
        id: p.id, name: p.name, gender: p.gender, outfit: p.outfit, x: +p.x.toFixed(2), z: +p.z.toFixed(2), rotY: +p.rotY.toFixed(2),
        role: p.role, hidden: p.hidden, spotted: p.spotted,
        safe: p.safeTimer > 0, invis: p.invisTimer > 0, slowed: p.slowTimer > 0, ufo: p.ufoTimer > 0, car: (p.carTimer || 0) > 0, carModel: p.carModel || 0,
        coins: p.coins, skin: p.skin, trail: p.trail, finisher: p.finisher, color: p.color
      }))
    });
  }
}, 1000 / TICK_RATE);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Saklambaç 3D (Gerçekçi Mahalle & Kıyafetler) çalışıyor: http://localhost:${PORT}`));
