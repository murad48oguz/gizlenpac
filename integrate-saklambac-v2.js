const fs = require('fs');

// ============================================================================
// 1. server.js — 10 Maddelik Saklambaç Kuralları + Mevcut Tüm Özellikler
// ============================================================================
const serverCode = `const express = require('express');
const http = require('http');
const path = require('path');
const WebSocket = require('ws');

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const rooms = new Map();
let nextId = 1;

function getRoom(code) {
  if (!rooms.has(code)) {
    rooms.set(code, {
      code,
      state: 'lobby', // lobby | hiding | seeking | ended
      timer: 0,
      winner: '',
      isNight: false,
      players: new Map(),
      decoys: [],
      smokes: [],
      projectiles: [],
      pendingClaims: [],
      firstCaughtId: null,
      nextSeekerId: null,
      lastSeekerId: null
    });
  }
  return rooms.get(code);
}

function broadcast(room, payload) {
  const str = JSON.stringify(payload);
  for (const p of room.players.values()) {
    if (p.ws.readyState === WebSocket.OPEN) p.ws.send(str);
  }
}

function releaseCarIfDriving(room, p) {
  if (p.carTimer > 0) {
    p.carTimer = 0;
    if (p.carIndex !== undefined && p.carIndex >= 0) {
      broadcast(room, { type: 'car_park', carIndex: p.carIndex, x: p.x, z: p.z, rotY: p.rotY });
    }
    p.carIndex = -1;
  }
}

function startRound(room, forcedSeekerId = null) {
  const ids = Array.from(room.players.keys());
  if (ids.length === 0) return;

  let seekerId = null;
  if (forcedSeekerId && room.players.has(forcedSeekerId)) {
    seekerId = forcedSeekerId;
  } else if (room.nextSeekerId && room.players.has(room.nextSeekerId)) {
    seekerId = room.nextSeekerId;
  } else {
    seekerId = ids[Math.floor(Math.random() * ids.length)];
  }

  room.lastSeekerId = seekerId;
  room.firstCaughtId = null;
  room.pendingClaims = [];
  room.decoys = [];
  room.smokes = [];
  room.projectiles = [];
  room.winner = '';
  room.state = 'hiding';
  room.timer = 25;

  let hIdx = 0;
  for (const p of room.players.values()) {
    releaseCarIfDriving(room, p);
    p.hidden = false;
    p.spotted = false;
    p.safe = false;
    p.invisTimer = 0;
    p.slowTimer = 0;
    p.ufoTimer = 0;
    p.lastPenaltyAt = 0;

    if (p.id === seekerId) {
      p.role = 'seeker';
      p.x = 0;
      p.z = 0;
      p.rotY = 0;
    } else {
      p.role = 'hider';
      const ang = (hIdx++ / Math.max(1, ids.length - 1)) * Math.PI * 2;
      p.x = Math.cos(ang) * 16;
      p.z = Math.sin(ang) * 16;
      p.rotY = ang;
    }
  }

  const seeker = room.players.get(seekerId);
  broadcast(room, {
    type: 'system',
    text: \`🙈 \${seeker ? seeker.name : 'Ebe'} EBE seçildi! 25 saniye gözleri kapalı sayıyor, saklanın!\`
  });
}

function finishRound(room) {
  room.state = 'ended';
  room.pendingClaims = [];

  let caughtCount = 0, safeCount = 0, activeHiders = 0;
  for (const p of room.players.values()) {
    releaseCarIfDriving(room, p);
    if (p.role === 'caught') caughtCount++;
    else if (p.role === 'hider') {
      if (p.safe) safeCount++;
      else {
        activeHiders++;
        p.coins += 30;
      }
    }
  }

  if (caughtCount > 0 && safeCount === 0 && activeHiders === 0) {
    room.winner = 'EBE KAZANDI!';
  } else if (caughtCount === 0) {
    room.winner = 'SAKLANANLAR KAZANDI!';
  } else {
    room.winner = \`TUR BİTTİ (\${caughtCount} Ebelendi)\`;
  }

  // Kural 10: İlk sobelenen yeni ebe olur; kimse sobelenmezse aynı ebe kalır
  if (room.firstCaughtId && room.players.has(room.firstCaughtId)) {
    room.nextSeekerId = room.firstCaughtId;
    const ns = room.players.get(room.firstCaughtId);
    broadcast(room, { type: 'system', text: \`🔄 Yeni turun ebesi ilk sobelenen \${ns.name} olacak!\` });
  } else {
    room.nextSeekerId = room.lastSeekerId;
    broadcast(room, { type: 'system', text: '🔄 Kimse sobelenmedi! Bir sonraki turda aynı ebe devam ediyor.' });
  }

  broadcast(room, { type: 'fx', fx: 'confetti', x: 0, z: 0 });
}

function applyFinisherFx(room, seeker, x, z) {
  const fx = seeker.finisher === 'fin_lightning'
    ? 'lightning'
    : (seeker.finisher === 'fin_confetti' ? 'confetti' : 'spot');
  broadcast(room, { type: 'fx', fx, x, z });
}

wss.on('connection', (ws) => {
  let currentRoom = null;
  let currentPlayer = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'join') {
      const roomCode = String(msg.room || '1001').slice(0, 8);
      currentRoom = getRoom(roomCode);
      const id = 'p' + (nextId++);
      currentPlayer = {
        id,
        ws,
        name: String(msg.name || 'Oyuncu').slice(0, 14),
        color: Number(msg.color) || 0x2563eb,
        gender: msg.gender === 'female' ? 'female' : 'male',
        outfit: ['street', 'tactical', 'formal', 'sport'].includes(msg.outfit) ? msg.outfit : 'street',
        x: (Math.random() - 0.5) * 14,
        z: 10 + Math.random() * 6,
        rotY: 0,
        role: 'hider',
        hidden: false,
        spotted: false,
        safe: false,
        invisTimer: 0,
        slowTimer: 0,
        ufoTimer: 0,
        carTimer: 0,
        carModel: 0,
        carIndex: -1,
        coins: 500,
        skin: 'none',
        trail: 'none',
        finisher: 'none',
        lastPenaltyAt: 0
      };
      currentRoom.players.set(id, currentPlayer);
      ws.send(JSON.stringify({ type: 'welcome', id, room: roomCode }));
      broadcast(currentRoom, { type: 'system', text: \`👋 \${currentPlayer.name} mahalleye katıldı!\` });
      return;
    }

    if (!currentRoom || !currentPlayer) return;

    if (msg.type === 'toggle_night' && currentRoom.state === 'lobby') {
      currentRoom.isNight = !currentRoom.isNight;
      return;
    }

    if (msg.type === 'start' && (currentRoom.state === 'lobby' || currentRoom.state === 'ended')) {
      startRound(currentRoom);
      return;
    }

    // Kural 1: Erken göz açma / sayarken hareket cezası
    if (msg.type === 'peek_penalty' && currentRoom.state === 'hiding' && currentPlayer.role === 'seeker') {
      const now = Date.now();
      if (now - currentPlayer.lastPenaltyAt > 3000) {
        currentPlayer.lastPenaltyAt = now;
        currentRoom.timer = Math.min(45, currentRoom.timer + 5);
        broadcast(currentRoom, {
          type: 'system',
          text: \`⚠️ \${currentPlayer.name} sayma bitmeden hareket etti! Sayma süresi +5 sn uzadı!\`
        });
      }
      return;
    }

    if (msg.type === 'move') {
      // Sayma aşamasında ebe Sobe noktasından ayrılamaz
      if (currentRoom.state === 'hiding' && currentPlayer.role === 'seeker') {
        currentPlayer.x = 0;
        currentPlayer.z = 0;
        return;
      }

      let nx = Math.max(-98, Math.min(98, Number(msg.x) || 0));
      let nz = Math.max(-98, Math.min(98, Number(msg.z) || 0));

      // Kural 2: Saklanma aşamasında Sobe noktasına 12m pusu yasağı
      if (currentRoom.state === 'hiding' && currentPlayer.role === 'hider') {
        const d = Math.hypot(nx, nz);
        if (d < 12.2) {
          const ang = d > 0.01 ? Math.atan2(nz, nx) : 0;
          nx = Math.cos(ang) * 12.2;
          nz = Math.sin(ang) * 12.2;
        }
      }

      currentPlayer.x = nx;
      currentPlayer.z = nz;
      currentPlayer.rotY = Number(msg.rotY) || 0;
      currentPlayer.hidden = Boolean(msg.hidden);
      return;
    }

    // Kural 7 & 8: Bilinçli hedef seçimi ve isim söyleme
    if (msg.type === 'spot' && currentRoom.state === 'seeking' && currentPlayer.role === 'seeker') {
      const targetId = String(msg.targetId || '');
      const guessedId = String(msg.guessedId || '');

      // Sahte dublör kontrolü
      const dIdx = currentRoom.decoys.findIndex(d => d.id === targetId);
      if (dIdx !== -1) {
        const dec = currentRoom.decoys[dIdx];
        currentRoom.decoys.splice(dIdx, 1);
        broadcast(currentRoom, { type: 'fx', fx: 'decoy_bust', x: dec.x, z: dec.z });
        broadcast(currentRoom, { type: 'system', text: \`🎭 \${currentPlayer.name} bir sahte dublöre kandı!\` });
        return;
      }

      const actualTarget = currentRoom.players.get(targetId);
      if (!actualTarget || actualTarget.role !== 'hider' || actualTarget.safe || actualTarget.invisTimer > 0) return;

      const guessedPlayer = currentRoom.players.get(guessedId) || actualTarget;

      // Aynı hedef için eski bildirimi güncelle
      currentRoom.pendingClaims = currentRoom.pendingClaims.filter(c => c.actualTargetId !== actualTarget.id);
      currentRoom.pendingClaims.push({
        actualTargetId: actualTarget.id,
        actualName: actualTarget.name,
        guessedId: guessedPlayer.id,
        guessedName: guessedPlayer.name
      });

      actualTarget.spotted = true;
      broadcast(currentRoom, { type: 'fx', fx: 'spot', x: actualTarget.x, z: actualTarget.z });
      broadcast(currentRoom, {
        type: 'system',
        text: \`👀 \${currentPlayer.name}: "\${guessedPlayer.name}, seni gördüm!" — SOBE YARIŞI BAŞLADI!\`
      });
      return;
    }

    if (msg.type === 'car_enter') {
      if (currentPlayer.carTimer > 0 || currentPlayer.ufoTimer > 0 || currentPlayer.role === 'caught') return;
      if (currentRoom.state === 'hiding' && currentPlayer.role === 'seeker') return;
      if (currentPlayer.coins < 80) {
        ws.send(JSON.stringify({ type: 'system', text: '❌ Araç sürmek için 80 Altın gerekli!' }));
        return;
      }
      currentPlayer.coins -= 80;
      currentPlayer.carTimer = 20;
      currentPlayer.carModel = Number(msg.carModel) || 0;
      currentPlayer.carIndex = (msg.carIndex !== undefined) ? Number(msg.carIndex) : -1;
      broadcast(currentRoom, { type: 'system', text: \`🚗 \${currentPlayer.name} bir arabaya atladı!\` });
      return;
    }

    if (msg.type === 'car_exit') {
      const idx = msg.carIndex !== undefined ? Number(msg.carIndex) : currentPlayer.carIndex;
      currentPlayer.carTimer = 0;
      currentPlayer.carIndex = -1;
      broadcast(currentRoom, { type: 'car_park', carIndex: idx, x: currentPlayer.x, z: currentPlayer.z, rotY: currentPlayer.rotY });
      return;
    }

    if (msg.type === 'use_power') {
      const pwr = msg.power;
      if (pwr === 'invis' && currentPlayer.coins >= 60) {
        currentPlayer.coins -= 60;
        currentPlayer.invisTimer = 8;
        broadcast(currentRoom, { type: 'fx', fx: 'invis', x: currentPlayer.x, z: currentPlayer.z });
        ws.send(JSON.stringify({ type: 'system', text: '👻 8 saniyelik Görünmezlik aktif!' }));
      } else if (pwr === 'decoy' && currentPlayer.coins >= 40) {
        currentPlayer.coins -= 40;
        const dId = 'dec_' + (nextId++);
        currentRoom.decoys.push({
          id: dId,
          ownerId: currentPlayer.id,
          name: currentPlayer.name,
          color: currentPlayer.color,
          gender: currentPlayer.gender,
          outfit: currentPlayer.outfit,
          skin: currentPlayer.skin,
          x: currentPlayer.x,
          z: currentPlayer.z,
          rotY: currentPlayer.rotY,
          vx: Math.sin(currentPlayer.rotY) * 6.5,
          vz: Math.cos(currentPlayer.rotY) * 6.5,
          moving: true,
          timer: 18,
          turnTimer: 2.2
        });
        ws.send(JSON.stringify({ type: 'system', text: '🎭 Sahte dublörün koşmaya başladı!' }));
      } else if (pwr === 'slow' && currentPlayer.coins >= 30) {
        currentPlayer.coins -= 30;
        currentRoom.projectiles.push({
          id: 'prj_' + (nextId++),
          ownerId: currentPlayer.id,
          x: currentPlayer.x + Math.sin(currentPlayer.rotY) * 1.1,
          z: currentPlayer.z + Math.cos(currentPlayer.rotY) * 1.1,
          vx: Math.sin(currentPlayer.rotY) * 30,
          vz: Math.cos(currentPlayer.rotY) * 30,
          life: 1.5
        });
        broadcast(currentRoom, { type: 'fx', fx: 'shoot', x: currentPlayer.x, z: currentPlayer.z });
      } else if (pwr === 'smoke' && currentPlayer.coins >= 25) {
        currentPlayer.coins -= 25;
        currentRoom.smokes.push({
          id: 'smk_' + (nextId++),
          x: currentPlayer.x,
          z: currentPlayer.z,
          timer: 12
        });
        broadcast(currentRoom, { type: 'fx', fx: 'smoke', x: currentPlayer.x, z: currentPlayer.z });
      } else if (pwr === 'ufo' && currentPlayer.role === 'seeker' && currentPlayer.coins >= 120) {
        if (currentRoom.state === 'hiding') return;
        releaseCarIfDriving(currentRoom, currentPlayer);
        currentPlayer.coins -= 120;
        currentPlayer.ufoTimer = 12;
        broadcast(currentRoom, { type: 'fx', fx: 'ufo', x: currentPlayer.x, z: currentPlayer.z });
        broadcast(currentRoom, { type: 'system', text: \`🛸 \${currentPlayer.name} UFO ile gökyüzünden tarama yapıyor!\` });
      }
      return;
    }

    if (msg.type === 'buy_cosmetic') {
      const prices = {
        skin_mask: 150, skin_crown: 250, skin_neon: 300,
        trail_fire: 180, trail_star: 200,
        fin_lightning: 220, fin_confetti: 180
      };
      const cost = prices[msg.item];
      if (!cost || currentPlayer.coins < cost) {
        ws.send(JSON.stringify({ type: 'system', text: '❌ Yetersiz Altın!' }));
        return;
      }
      currentPlayer.coins -= cost;
      if (msg.item.startsWith('skin_')) currentPlayer.skin = msg.item;
      if (msg.item.startsWith('trail_')) currentPlayer.trail = msg.item;
      if (msg.item.startsWith('fin_')) currentPlayer.finisher = msg.item;
      broadcast(currentRoom, { type: 'fx', fx: 'coin', x: currentPlayer.x, z: currentPlayer.z });
      ws.send(JSON.stringify({ type: 'system', text: '✅ Kozmetik satın alındı ve kuşanıldı!' }));
      return;
    }

    if (msg.type === 'add_vip_coins') {
      currentPlayer.coins += 1000;
      broadcast(currentRoom, { type: 'fx', fx: 'coin', x: currentPlayer.x, z: currentPlayer.z });
      ws.send(JSON.stringify({ type: 'system', text: '💎 +1000 VIP Altın eklendi!' }));
      return;
    }
  });

  ws.on('close', () => {
    if (currentRoom && currentPlayer) {
      releaseCarIfDriving(currentRoom, currentPlayer);
      currentRoom.players.delete(currentPlayer.id);
      currentRoom.pendingClaims = currentRoom.pendingClaims.filter(c => c.actualTargetId !== currentPlayer.id);
      broadcast(currentRoom, { type: 'system', text: \`🚪 \${currentPlayer.name} oyundan ayrıldı.\` });
      if (currentRoom.players.size === 0) rooms.delete(currentRoom.code);
    }
  });
});

// Ana Oyun Döngüsü (20Hz)
const TICK_MS = 50;
setInterval(() => {
  const dt = TICK_MS / 1000;
  for (const room of rooms.values()) {
    if (room.players.size === 0) continue;

    // Zamanlayıcı ve Aşama Geçişleri
    if (room.state === 'hiding' || room.state === 'seeking') {
      room.timer = Math.max(0, room.timer - dt);

      // Kural 3: Sayma bittiğinde "Önüm, arkam, sağım, solum sobe!"
      if (room.state === 'hiding' && room.timer <= 0) {
        room.state = 'seeking';
        room.timer = 180;
        broadcast(room, { type: 'fx', fx: 'start_seek', x: 0, z: 0 });
        broadcast(room, {
          type: 'announce',
          title: 'ÖNÜM, ARKAM, SAĞIM, SOLUM SOBE!',
          sub: 'Saklanmayan ebe! Arama başladı!',
          style: 'sobe'
        });
        broadcast(room, { type: 'system', text: '📢 Önüm, arkam, sağım, solum sobe, saklanmayan ebe! Arama başladı!' });
      }
    }

    let seeker = null;
    for (const p of room.players.values()) {
      if (p.role === 'seeker') seeker = p;
      if (p.invisTimer > 0) p.invisTimer = Math.max(0, p.invisTimer - dt);
      if (p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);
      if (p.ufoTimer > 0) p.ufoTimer = Math.max(0, p.ufoTimer - dt);
      if (p.carTimer > 0) {
        p.carTimer = Math.max(0, p.carTimer - dt);
        if (p.carTimer === 0) {
          broadcast(room, { type: 'car_park', carIndex: p.carIndex, x: p.x, z: p.z, rotY: p.rotY });
          p.carIndex = -1;
        }
      }
    }

    // Dublör Yapay Zekası
    for (let i = room.decoys.length - 1; i >= 0; i--) {
      const d = room.decoys[i];
      d.timer -= dt;
      d.turnTimer -= dt;
      if (d.turnTimer <= 0) {
        d.turnTimer = 1.6 + Math.random() * 2.4;
        const a = Math.random() * Math.PI * 2;
        const spd = Math.random() > 0.25 ? 6.5 : 0;
        d.vx = Math.sin(a) * spd;
        d.vz = Math.cos(a) * spd;
        d.moving = spd > 0.1;
        if (d.moving) d.rotY = a;
      }
      d.x = Math.max(-92, Math.min(92, d.x + d.vx * dt));
      d.z = Math.max(-92, Math.min(92, d.z + d.vz * dt));
      if (d.timer <= 0) room.decoys.splice(i, 1);
    }

    // Sis Bombaları
    for (let i = room.smokes.length - 1; i >= 0; i--) {
      room.smokes[i].timer -= dt;
      if (room.smokes[i].timer <= 0) room.smokes.splice(i, 1);
    }

    // Buz Silahı Mermileri
    for (let i = room.projectiles.length - 1; i >= 0; i--) {
      const pr = room.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.z += pr.vz * dt;
      let hit = false;
      for (const p of room.players.values()) {
        if (p.id === pr.ownerId || p.role === 'caught') continue;
        if (Math.hypot(p.x - pr.x, p.z - pr.z) < 1.6) {
          p.slowTimer = 5;
          broadcast(room, { type: 'fx', fx: 'slow_hit', x: p.x, z: p.z });
          broadcast(room, { type: 'system', text: \`❄️ \${p.name} buz silahıyla yavaşlatıldı!\` });
          hit = true;
          break;
        }
      }
      if (hit || pr.life <= 0 || Math.abs(pr.x) > 98 || Math.abs(pr.z) > 98) {
        room.projectiles.splice(i, 1);
      }
    }

    // Arama Aşaması: Sobe Yarışı, Çanak Çömlek Patladı & Yakın Temas
    if (room.state === 'seeking' && seeker) {
      let roundReset = false;

      // A) Saklanan oyuncuların Sobe noktasına ulaşıp kurtulması
      for (const p of room.players.values()) {
        if (p.role === 'hider' && !p.safe) {
          if (Math.hypot(p.x, p.z) < 5.5) {
            p.safe = true;
            p.spotted = false;
            p.coins += 50;
            room.pendingClaims = room.pendingClaims.filter(c => c.actualTargetId !== p.id);
            broadcast(room, { type: 'fx', fx: 'confetti', x: 0, z: 0 });
            broadcast(room, { type: 'system', text: \`🏃 \${p.name} SOBE yaptı ve kendini kurtardı! (+50 🪙)\` });
          }
        }
      }

      // B) Kural 10: Yakın Temas (2.5m yüz yüze dokunma -> anında sobeleme)
      if (seeker.ufoTimer <= 0 && seeker.carTimer <= 0) {
        const fwdX = Math.sin(seeker.rotY), fwdZ = Math.cos(seeker.rotY);
        for (const p of room.players.values()) {
          if (p.role !== 'hider' || p.safe || p.invisTimer > 0) continue;
          const dx = p.x - seeker.x, dz = p.z - seeker.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= 2.5) {
            const dot = dist > 0.01 ? (dx * fwdX + dz * fwdZ) / dist : 1;
            if (dot >= 0.25 || dist <= 1.35) {
              p.role = 'caught';
              p.spotted = false;
              releaseCarIfDriving(room, p);
              if (!room.firstCaughtId) room.firstCaughtId = p.id;
              room.pendingClaims = room.pendingClaims.filter(c => c.actualTargetId !== p.id);
              seeker.coins += 40;
              applyFinisherFx(room, seeker, p.x, p.z);
              broadcast(room, { type: 'system', text: \`✋ \${seeker.name}, \${p.name}'i yakından temasla anında ebeledi! (+40 🪙)\` });
            }
          }
        }
      }

      // C) Kural 8 & 9: Ebe Sobe noktasına dokunduğunda isim kontrolü
      if (room.pendingClaims.length > 0 && Math.hypot(seeker.x, seeker.z) < 5.5) {
        const wrongClaim = room.pendingClaims.find(c => c.actualTargetId !== c.guessedId);
        if (wrongClaim) {
          // Kural 9: Yanlış İsim = ÇANAK ÇÖMLEK PATLADI!
          broadcast(room, { type: 'fx', fx: 'canak_comlek', x: 0, z: 0 });
          broadcast(room, {
            type: 'announce',
            title: '💥 ÇANAK ÇÖMLEK PATLADI!',
            sub: \`\${seeker.name}, \${wrongClaim.actualName} yerine "\${wrongClaim.guessedName}" dedi! Aynı ebeyle baştan başlıyor!\`,
            style: 'explode'
          });
          broadcast(room, {
            type: 'system',
            text: \`💥 ÇANAK ÇÖMLEK PATLADI! \${seeker.name} yanlış isim söyledi! Tüm yakalananlar serbest, aynı ebeyle yeni sayım başlıyor!\`
          });
          startRound(room, seeker.id);
          roundReset = true;
        } else {
          // Doğru isimler -> Sobeleme gerçekleşir
          for (const c of room.pendingClaims) {
            const target = room.players.get(c.actualTargetId);
            if (target && target.role === 'hider' && !target.safe) {
              target.role = 'caught';
              target.spotted = false;
              releaseCarIfDriving(room, target);
              if (!room.firstCaughtId) room.firstCaughtId = target.id;
              seeker.coins += 40;
              applyFinisherFx(room, seeker, 0, 0);
              broadcast(room, { type: 'system', text: \`🎯 \${seeker.name}, \${target.name}'i SOBELEDİ! (+40 🪙)\` });
            }
          }
          room.pendingClaims = [];
        }
      }

      // Tur bitiş kontrolü
      if (!roundReset) {
        let activeHiders = 0;
        for (const p of room.players.values()) {
          if (p.role === 'hider' && !p.safe) activeHiders++;
        }
        if ((room.players.size >= 2 && activeHiders === 0) || room.timer <= 0) {
          finishRound(room);
        }
      }
    }

    // Durumu odadaki herkese yayınla
    const statePayload = {
      type: 'state',
      isNight: room.isNight,
      state: room.state,
      timer: Math.ceil(room.timer),
      winner: room.winner,
      players: Array.from(room.players.values()).map(p => ({
        id: p.id,
        name: p.name,
        color: p.color,
        gender: p.gender,
        outfit: p.outfit,
        x: p.x,
        z: p.z,
        rotY: p.rotY,
        role: p.role,
        hidden: p.hidden,
        spotted: p.spotted,
        safe: p.safe,
        invis: p.invisTimer > 0,
        slowed: p.slowTimer > 0,
        ufo: p.ufoTimer > 0,
        car: p.carTimer > 0,
        carModel: p.carModel,
        coins: p.coins,
        skin: p.skin,
        trail: p.trail
      })),
      decoys: room.decoys.map(d => ({
        id: d.id, name: d.name, color: d.color, gender: d.gender, outfit: d.outfit, skin: d.skin,
        x: d.x, z: d.z, rotY: d.rotY, moving: d.moving
      })),
      smokes: room.smokes.map(s => ({ id: s.id, x: s.x, z: s.z })),
      projectiles: room.projectiles.map(pr => ({ id: pr.id, x: pr.x, z: pr.z }))
    };
    broadcast(room, statePayload);
  }
}, TICK_MS);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(\`🚀 3D Saklambaç sunucusu hazır: http://localhost:\${PORT}\`));
`;

fs.writeFileSync('server.js', serverCode);
console.log('✅ server.js güncellendi.');

// ============================================================================
// 2. public/index.html — İsim Seçme Modalı & Dramatik Anons Ekranı
// ============================================================================
let html = fs.readFileSync('public/index.html', 'utf8');

if (!html.includes('name-guess-modal')) {
  const extraCSS = `
    #name-guess-modal {
      position: fixed; inset: 0; background: rgba(5, 10, 20, 0.72); z-index: 28;
      display: none; align-items: center; justify-content: center; backdrop-filter: blur(4px);
    }
    .guess-box {
      background: #141e30; border: 2px solid #ffd700; border-radius: 18px;
      padding: 20px 22px; width: 380px; max-width: 92vw; text-align: center;
      box-shadow: 0 20px 50px rgba(0,0,0,0.75);
    }
    .guess-box h3 { color: #ffd700; font-size: 18px; margin-bottom: 4px; }
    .guess-box p { color: #cbd5e1; font-size: 12px; margin-bottom: 14px; }
    #guess-list { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; }
    .guess-btn {
      padding: 10px 8px; border-radius: 10px; border: 1px solid #334155;
      background: #0c1320; color: #fff; font-weight: 800; font-size: 14px;
      cursor: pointer; transition: 0.12s;
    }
    .guess-btn:hover { border-color: #ffd700; background: rgba(255, 215, 0, 0.16); transform: translateY(-1px); }

    #announce-overlay {
      position: fixed; inset: 0; display: none; flex-direction: column;
      align-items: center; justify-content: center; z-index: 29; pointer-events: none;
      text-align: center; padding: 20px;
    }
    .ann-card {
      padding: 22px 36px; border-radius: 20px; max-width: 90vw;
      box-shadow: 0 20px 60px rgba(0,0,0,0.65); animation: annPop 0.35s ease-out;
    }
    .ann-sobe { background: linear-gradient(135deg, rgba(16,185,129,0.95), rgba(5,150,105,0.95)); border: 2px solid #fde047; color: #fff; }
    .ann-explode { background: linear-gradient(135deg, rgba(220,38,38,0.96), rgba(153,27,27,0.96)); border: 3px solid #facc15; color: #fff; animation: annShake 0.45s ease-in-out; }
    .ann-title { font-size: 32px; font-weight: 900; letter-spacing: 0.5px; text-shadow: 0 3px 10px rgba(0,0,0,0.45); }
    .ann-sub { font-size: 16px; font-weight: 700; margin-top: 8px; color: #fef9c3; }
    @keyframes annPop { from { transform: scale(0.75); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    @keyframes annShake {
      0%, 100% { transform: translateX(0) scale(1); }
      20% { transform: translateX(-14px) scale(1.04); }
      40% { transform: translateX(14px) scale(1.04); }
      60% { transform: translateX(-10px); }
      80% { transform: translateX(10px); }
    }
  </style>`;

  html = html.replace('  </style>', extraCSS);

  html = html.replace(
    `<div style="font-size: 16px; color: #94a3b8; margin-top: 8px;">Diğerleri mahalleye dağılıyor...</div>`,
    `<div style="font-size: 16px; color: #94a3b8; margin-top: 8px;">Diğerleri mahalleye dağılıyor...</div>
    <div style="font-size: 13px; color: #fbbf24; margin-top: 12px;">⚠️ Sayma bitmeden hareket etme! (+5 sn ceza)</div>`
  );

  const extraHTML = `
  <div id="name-guess-modal">
    <div class="guess-box">
      <h3>👀 KİMİ GÖRDÜN?</h3>
      <p>Gördüğün kişinin adını seç ve Sobe noktasına koş!<br><span style="color:#f87171;">Yanlış isim söylersen Çanak Çömlek Patlar!</span></p>
      <div id="guess-list"></div>
      <button class="btn btn-dark" style="width:100%; padding:8px;" onclick="closeNameGuessModal()">İptal [ESC]</button>
    </div>
  </div>

  <div id="announce-overlay">
    <div id="ann-card" class="ann-card ann-sobe">
      <div id="ann-title" class="ann-title"></div>
      <div id="ann-sub" class="ann-sub"></div>
    </div>
  </div>
`;

  html = html.replace(`<div id="stamina-wrap">`, extraHTML + `\n  <div id="stamina-wrap">`);
  fs.writeFileSync('public/index.html', html);
  console.log('✅ public/index.html güncellendi.');
}

// ============================================================================
// 3. public/game.js — Görüş Konisi, Duvar Arkası Koruma, İsim Gizleme, Tıklama
// ============================================================================
let game = fs.readFileSync('public/game.js', 'utf8');

if (!game.includes('SAKLAMBAC_V2_INTEGRATED')) {
  // 3.1 Ses efektleri (Arama başlangıcı + Çanak Çömlek Patladı)
  game = game.replace(
    `if (fx === 'ufo') { playTone(280, 'sine', 0.2, 0.14); setTimeout(() => playTone(440, 'sine', 0.25, 0.14), 120); setTimeout(() => playTone(660, 'sine', 0.3, 0.12), 260); }`,
    `if (fx === 'ufo') { playTone(280, 'sine', 0.2, 0.14); setTimeout(() => playTone(440, 'sine', 0.25, 0.14), 120); setTimeout(() => playTone(660, 'sine', 0.3, 0.12), 260); }
  if (fx === 'start_seek') { playTone(523, 'triangle', 0.14, 0.16); setTimeout(() => playTone(659, 'triangle', 0.14, 0.16), 130); setTimeout(() => playTone(784, 'triangle', 0.28, 0.18), 260); }
  if (fx === 'canak_comlek') { playTone(95, 'sawtooth', 0.55, 0.24); setTimeout(() => playTone(160, 'square', 0.3, 0.18), 90); setTimeout(() => playTone(75, 'sawtooth', 0.45, 0.22), 200); }`
  );

  // 3.2 Sobe 12m pusu yasağı halkası + 110° Görüş Konisi zemin ışığı
  game = game.replace(
    `const sobeCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00bbf9, emissiveIntensity: 0.9 }));\nsobeCrystal.position.y = 6.7; scene.add(sobeCrystal);`,
    `const sobeCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00bbf9, emissiveIntensity: 0.9 }));
sobeCrystal.position.y = 6.7; scene.add(sobeCrystal);

// Kural 2: Saklanma aşamasında Sobe 12m pusu yasağı çemberi
const noCampRing = new THREE.Mesh(
  new THREE.RingGeometry(11.6, 12.15, 48),
  new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
);
noCampRing.rotation.x = -Math.PI / 2;
noCampRing.position.y = 0.09;
noCampRing.visible = false;
scene.add(noCampRing);

// Kural 4: Yukarıdan görünümde 110° Görüş Konisi göstergesi
const coneGeo = new THREE.CircleGeometry(24, 28, -Math.PI / 2 - (55 * Math.PI / 180), 110 * Math.PI / 180);
coneGeo.rotateX(-Math.PI / 2);
const visionConeMesh = new THREE.Mesh(
  coneGeo,
  new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
);
visionConeMesh.position.y = 0.09;
visionConeMesh.visible = false;
scene.add(visionConeMesh);`
  );

  // 3.3 Durum değişkenleri
  game = game.replace(
    /let gameState = 'lobby'[^;]*;/,
    `let gameState = 'lobby', isNight = false, stamina = 100, isExhausted = false, spotCandidate = null;
let latestStatePlayers = [], nameGuessTargetId = null, nameGuessOptions = [], hidingTooCloseToSobe = false, lastTopDownAimAt = 0;
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const SAKLAMBAC_V2_INTEGRATED = true;`
  );

  // 3.4 Fare tıklama & Yukarıdan görünümde görüş konisi yönlendirme
  game = game.replace(
    `renderer.domElement.addEventListener('click', () => {\n  if (isFirstPerson && !myState.ufo && myId && document.getElementById('shop-modal').style.display !== 'flex') renderer.domElement.requestPointerLock?.();\n});`,
    `renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || !myId) return;
  if (document.getElementById('shop-modal').style.display === 'flex' || nameGuessTargetId) return;

  // Kural 7: Ebe görüşündeki birine Sol Tık yapınca isim seçme penceresi açılır
  if (gameState === 'seeking' && myState.role === 'seeker') {
    if (isFirstPerson && !myState.ufo && document.pointerLockElement !== renderer.domElement) {
      renderer.domElement.requestPointerLock?.();
      return;
    }
    const pickedId = pickVisibleTarget(e);
    if (pickedId) {
      openNameGuessModal(pickedId);
      return;
    }
  }

  if (isFirstPerson && !myState.ufo && document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock?.();
  }
});`
  );

  game = game.replace(
    `document.addEventListener('mousemove', (e) => {\n  if (isFirstPerson && !myState.ufo && document.pointerLockElement === renderer.domElement) {\n    fpsYaw -= e.movementX * 0.0024;\n    fpsPitch = Math.max(-0.55, Math.min(0.55, fpsPitch - e.movementY * 0.002));\n    myState.rotY = fpsYaw;\n  }\n});`,
    `document.addEventListener('mousemove', (e) => {
  if (isFirstPerson && !myState.ufo && document.pointerLockElement === renderer.domElement) {
    fpsYaw -= e.movementX * 0.0024;
    fpsPitch = Math.max(-0.55, Math.min(0.55, fpsPitch - e.movementY * 0.002));
    myState.rotY = fpsYaw;
  } else if (!isFirstPerson && myId && gameState === 'seeking' && myState.role === 'seeker' && !myState.car && !myState.ufo && !nameGuessTargetId) {
    // Yukarıdan modda görüş konisini fareyle döndür
    const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hitPt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
      const dx = hitPt.x - myState.x, dz = hitPt.z - myState.z;
      if (Math.hypot(dx, dz) > 0.6) {
        myState.rotY = Math.atan2(dx, dz);
        lastTopDownAimAt = performance.now();
      }
    }
  }
});`
  );

  // 3.5 Klavye dinleyicisi (İsim tahmin kısayolları + Sayma cezası + E tuşu ile hedef seçme)
  game = game.replace(
    /window\.addEventListener\('keydown', e => \{[\s\S]*?window\.addEventListener\('keyup', e => keys\[e\.code\] = false\);/,
    `window.addEventListener('keydown', e => {
  // İsim seçme penceresi açıksa 1-9 ve ESC çalışır
  if (nameGuessTargetId) {
    if (e.code === 'Escape') { closeNameGuessModal(); return; }
    if (e.code.startsWith('Digit')) {
      const idx = Number(e.code.replace('Digit', '')) - 1;
      if (idx >= 0 && idx < nameGuessOptions.length) {
        submitNameGuess(nameGuessOptions[idx].id);
      }
    }
    return;
  }

  keys[e.code] = true;

  // Kural 1: Sayma aşamasında ebe hareket etmeye çalışırsa +5 sn ceza
  if (gameState === 'hiding' && myState.role === 'seeker' && !e.repeat) {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'peek_penalty' }));
      return;
    }
  }

  if (e.code === 'KeyV' && myId) toggleCameraMode();
  if (e.code === 'KeyE' && spotCandidate && gameState === 'seeking' && myState.role === 'seeker') {
    openNameGuessModal(spotCandidate.id);
  }
  if (e.code === 'Space' && !e.repeat && myId && !myState.car && !myState.ufo && jumpHeight <= 0.01) {
    jumpVel = 8.4;
  }
  if (e.code === 'Digit1') window.usePower('invis');
  if (e.code === 'Digit2') window.usePower('decoy');
  if (e.code === 'Digit3' || e.code === 'KeyF') window.usePower('slow');
  if (e.code === 'KeyM') toggleSound();
  if (e.code === 'Digit4') window.usePower('smoke');
  if (e.code === 'Digit5') window.usePower('ufo');
  if (e.code === 'KeyG' && ws && myId) {
    if (myState.car) {
      const _idx = activeDrivenCar ? parkedCars.indexOf(activeDrivenCar) : -1;
      parkCarAtCurrentSpot();
      ws.send(JSON.stringify({ type: 'car_exit', carIndex: _idx }));
      carSpeed = 0;
    } else if (nearCar && !myState.ufo) {
      if ((myState.coins || 0) < 80) {
        addLog("❌ Araç sürmek için 80 Altın gerekli!");
        return;
      }
      const _idx = parkedCars.indexOf(nearCar);
      activeDrivenCar = nearCar;
      setParkedCarVisible(activeDrivenCar, false);
      ws.send(JSON.stringify({ type: 'car_enter', carModel: nearCar.modelIdx, carIndex: _idx }));
    }
  }
  if (e.code === 'KeyH' && myState.car) {
    playTone(340, 'sawtooth', 0.16, 0.12);
    setTimeout(() => playTone(420, 'sawtooth', 0.2, 0.12), 40);
  }
});
window.addEventListener('keyup', e => keys[e.code] = false);`
  );

  // 3.6 WebSocket anons & Çanak Çömlek efektleri
  game = game.replace(
    `if (data.type === 'system') addLog(data.text);`,
    `if (data.type === 'system') addLog(data.text);
    if (data.type === 'announce') showAnnouncement(data.title, data.sub, data.style);`
  );

  game = game.replace(
    `if (data.fx === 'slow_hit') spawnBurst(data.x, data.z, 0x38bdf8, 16, 6);`,
    `if (data.fx === 'slow_hit') spawnBurst(data.x, data.z, 0x38bdf8, 16, 6);
      if (data.fx === 'canak_comlek') {
        closeNameGuessModal();
        spawnBurst(0, 0, 0xef4444, 36, 12);
        spawnBurst(0, 0, 0xfacc15, 24, 9);
      }`
  );

  game = game.replace(
    `const activeIds = new Set();`,
    `latestStatePlayers = data.players || [];
      if (data.state !== 'seeking' && nameGuessTargetId) closeNameGuessModal();
      const activeIds = new Set();`
  );

  // 3.7 Yardımcı Fonksiyonlar (Duvar Arkası Raycast, 110° Görüş Konisi, Hedef Seçme, İsim Modalı)
  const helperFns = `
// --- KURAL 4 & 5: DUVAR ARKASI GÖRÜŞ HATTI + 110° GÖRÜŞ KONİSİ ---
function hasLineOfSight(x1, z1, x2, z2) {
  // Bina, duvar, kaya ve araç çarpışma kutularıyla 2D segment kesişimi
  for (const c of colliders) {
    // Küçük bank, çöp kovası, yangın musluğu ve ince ağaç gövdeleri görüşü engellemez
    if (c.hw <= 0.6 && c.hd <= 0.6) continue;
    if (c.hw === 1.1 && c.hd === 0.4) continue;

    const cos = Math.cos(c.angle), sin = Math.sin(c.angle);
    const lx1 = (x1 - c.cx) * cos - (z1 - c.cz) * sin;
    const lz1 = (x1 - c.cx) * sin + (z1 - c.cz) * cos;
    const lx2 = (x2 - c.cx) * cos - (z2 - c.cz) * sin;
    const lz2 = (x2 - c.cx) * sin + (z2 - c.cz) * cos;

    let tmin = 0.02, tmax = 0.98;
    const dx = lx2 - lx1, dz = lz2 - lz1;
    if (Math.abs(dx) < 1e-6) {
      if (lx1 < -c.hw || lx1 > c.hw) continue;
    } else {
      let t1 = (-c.hw - lx1) / dx, t2 = (c.hw - lx1) / dx;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (Math.abs(dz) < 1e-6) {
      if (lz1 < -c.hd || lz1 > c.hd) continue;
    } else {
      let t1 = (-c.hd - lz1) / dz, t2 = (c.hd - lz1) / dz;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    return false;
  }

  // Sis bombası bulutu görüş hattını keser
  for (const sm of smokeMeshes.values()) {
    const sx = sm.position.x, sz = sm.position.z;
    const dx = x2 - x1, dz = z2 - z1;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 0.01) continue;
    const t = Math.max(0, Math.min(1, ((sx - x1) * dx + (sz - z1) * dz) / lenSq));
    const px = x1 + t * dx, pz = z1 + t * dz;
    if (Math.hypot(sx - px, sz - pz) < 4.5) return false;
  }
  return true;
}

function isInVisionCone(tx, tz, halfAngleCos = 0.5735) {
  const dx = tx - myState.x, dz = tz - myState.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 1.2) return true;
  const yaw = isFirstPerson ? fpsYaw : myState.rotY;
  const dot = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / dist;
  return dot >= halfAngleCos;
}

function pickVisibleTarget(mouseEvent) {
  const candidates = [];
  for (const [id, e] of remotePlayers.entries()) {
    if (id === myId || e.role !== 'hider' || e.safe || e.invis || !e.meshObj.group.visible) continue;
    candidates.push({ id, x: e.meshObj.group.position.x, z: e.meshObj.group.position.z, group: e.meshObj.group });
  }
  for (const [id, dm] of decoyMeshes.entries()) {
    if (!dm.meshObj.group.visible) continue;
    candidates.push({ id, x: dm.meshObj.group.position.x, z: dm.meshObj.group.position.z, group: dm.meshObj.group });
  }
  if (candidates.length === 0) return null;

  if (isFirstPerson && !myState.ufo) {
    // FPS modunda nişangah (+) merkezine en yakın görünen oyuncu
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    let bestId = null, bestDot = 0.965;
    for (const c of candidates) {
      const to = new THREE.Vector3(c.x - camera.position.x, 1.15 - camera.position.y, c.z - camera.position.z);
      const dist = to.length();
      if (dist > 34) continue;
      to.normalize();
      const d = dir.dot(to);
      if (d > bestDot) { bestDot = d; bestId = c.id; }
    }
    return bestId;
  } else {
    // Yukarıdan / UFO modunda fare tıklamasının altındaki görünen oyuncu
    const ndc = new THREE.Vector2(
      (mouseEvent.clientX / window.innerWidth) * 2 - 1,
      -(mouseEvent.clientY / window.innerHeight) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hitPt = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(groundPlane, hitPt)) return null;
    let bestId = null, bestD = 2.6;
    for (const c of candidates) {
      const d = Math.hypot(c.x - hitPt.x, c.z - hitPt.z);
      if (d < bestD) { bestD = d; bestId = c.id; }
    }
    return bestId;
  }
}

window.openNameGuessModal = function(targetId) {
  const hiders = latestStatePlayers
    .filter(p => p.id !== myId && p.role === 'hider' && !p.safe)
    .sort((a, b) => a.name.localeCompare(b.name));
  if (hiders.length === 0) return;

  nameGuessTargetId = targetId;
  nameGuessOptions = hiders;

  if (document.pointerLockElement) document.exitPointerLock?.();

  const listEl = document.getElementById('guess-list');
  listEl.innerHTML = '';
  hiders.forEach((h, i) => {
    const btn = document.createElement('button');
    btn.className = 'guess-btn';
    btn.textContent = \`[\${i + 1}] \${h.name}\`;
    btn.onclick = () => submitNameGuess(h.id);
    listEl.appendChild(btn);
  });
  document.getElementById('name-guess-modal').style.display = 'flex';
};

window.closeNameGuessModal = function() {
  nameGuessTargetId = null;
  nameGuessOptions = [];
  const modal = document.getElementById('name-guess-modal');
  if (modal) modal.style.display = 'none';
};

window.submitNameGuess = function(guessedId) {
  if (!nameGuessTargetId || !ws || ws.readyState !== WebSocket.OPEN) {
    closeNameGuessModal();
    return;
  }
  ws.send(JSON.stringify({ type: 'spot', targetId: nameGuessTargetId, guessedId }));
  closeNameGuessModal();
  if (isFirstPerson && !myState.ufo) renderer.domElement.requestPointerLock?.();
};

let announceTimer = null;
function showAnnouncement(title, sub, style = 'sobe') {
  const wrap = document.getElementById('announce-overlay');
  const card = document.getElementById('ann-card');
  const tEl = document.getElementById('ann-title');
  const sEl = document.getElementById('ann-sub');
  if (!wrap || !card) return;
  card.className = 'ann-card ' + (style === 'explode' ? 'ann-explode' : 'ann-sobe');
  tEl.textContent = title || '';
  sEl.textContent = sub || '';
  wrap.style.display = 'flex';
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => { wrap.style.display = 'none'; }, 4200);
}
`;

  game = game.replace(
    `function resolveCollisions(x, z, radius = 0.55) {`,
    helperFns + `\nfunction resolveCollisions(x, z, radius = 0.55) {`
  );

  // 3.8 Minimap: Ebe görüş konisi dışındaki / duvar arkasındaki oyuncuları göremez
  game = game.replace(
    `if (myState.role === 'seeker' && e.role === 'hider' && !e.hidden && dist < (myState.ufo ? 35 : 22)) show = true;`,
    `if (myState.role === 'seeker' && e.role === 'hider' && (myState.ufo ? dist < 35 : e.meshObj.group.visible)) show = true;`
  );

  // 3.9 Hareket sırasında Sobe 12m yasağı + Yukarıdan modda fare yönünü koruma
  game = game.replace(
    `const res = resolveCollisions(nextX, nextZ); myState.x = res.x; myState.z = res.z;`,
    `const res = resolveCollisions(nextX, nextZ); myState.x = res.x; myState.z = res.z;
        hidingTooCloseToSobe = false;
        if (gameState === 'hiding' && myState.role === 'hider') {
          const dSobe = Math.hypot(myState.x, myState.z);
          if (dSobe < 12.2) {
            hidingTooCloseToSobe = true;
            const ang = dSobe > 0.01 ? Math.atan2(myState.z, myState.x) : 0;
            myState.x = Math.cos(ang) * 12.2;
            myState.z = Math.sin(ang) * 12.2;
          }
        }`
  );

  game = game.replace(
    `if (!isFirstPerson || myState.ufo) myState.rotY = Math.atan2(dx, dz);`,
    `const topDownAiming = (!isFirstPerson && gameState === 'seeking' && myState.role === 'seeker' && !myState.ufo && (now - lastTopDownAimAt < 1800));
      if ((!isFirstPerson || myState.ufo) && !topDownAiming) myState.rotY = Math.atan2(dx, dz);`
  );

  // 3.10 Sobe 12m çemberi ve Görüş Konisi görünürlüğü
  game = game.replace(
    `sobeCrystal.rotation.y = now * 0.002;`,
    `sobeCrystal.rotation.y = now * 0.002;
  noCampRing.visible = (gameState === 'hiding' && myState.role === 'hider');
  visionConeMesh.visible = (gameState === 'seeking' && myState.role === 'seeker' && !isFirstPerson && !myState.ufo);
  if (visionConeMesh.visible) {
    visionConeMesh.position.set(myState.x, 0.09, myState.z);
    visionConeMesh.rotation.y = myState.rotY;
  }`
  );

  // 3.11 Kural 4, 5, 6, 7: Oyuncu Görünürlüğü, İsim Gizleme ve Bilinçli Hedef Adayı
  const oldVisBlock = `    const distToMe = Math.hypot(m.group.position.x - myState.x, m.group.position.z - myState.z);
    let visible = true, opacity = 1.0;

    if (id === myId && isFirstPerson && !myState.ufo && !myState.car) visible = false;
    else if (e.role === 'caught') { opacity = 0.28; if (id !== myId && myState.role !== 'caught') visible = false; }
    else if (e.invis) {
      if (id === myId) opacity = 0.25;
      else if (myState.role === 'seeker') visible = false;
      else opacity = 0.35;
    } else if (e.hidden && e.role === 'hider') {
      if (id === myId) opacity = 0.42;
      else if (myState.role === 'seeker' && distToMe > 5.5 && !e.spotted) visible = false;
      else opacity = 0.55;
    }

    m.label.visible = !(id === myId && isFirstPerson && myState.car);
    m.group.visible = visible;
    m.mats.forEach(mat => mat.opacity = opacity);

    if (gameState === 'seeking' && myState.role === 'seeker' && id !== myId && e.role === 'hider' && !e.spotted && !e.safe && !e.invis) {
      const maxR = e.hidden ? 5.5 : (myState.ufo ? 26.0 : 18.0);
      if (distToMe <= maxR && distToMe < bestSpotDist) { bestSpotDist = distToMe; spotCandidate = e; }
    }`;

  const newVisBlock = `    const px = m.group.position.x, pz = m.group.position.z;
    const distToMe = Math.hypot(px - myState.x, pz - myState.z);
    let visible = true, opacity = 1.0;

    if (id === myId && isFirstPerson && !myState.ufo && !myState.car) {
      visible = false;
    } else if (e.role === 'caught') {
      opacity = 0.28;
      if (id !== myId && myState.role !== 'caught') visible = false;
    } else if (e.invis) {
      if (id === myId) opacity = 0.25;
      else if (myState.role === 'seeker') visible = false;
      else opacity = 0.35;
    } else if (gameState === 'seeking' && myState.role === 'seeker' && id !== myId && e.role === 'hider' && !e.safe) {
      if (myState.ufo) {
        visible = distToMe <= 34 && (!e.hidden || distToMe <= 12);
      } else {
        // Kural 4 & 5: 110° Görüş Konisi + Duvar Arkası Koruması + Çalı 6m kuralı
        const inCone = isInVisionCone(px, pz, 0.5735);
        const los = hasLineOfSight(myState.x, myState.z, px, pz);
        const maxSight = e.hidden ? 6.0 : 32.0;
        if (!inCone || !los || distToMe > maxSight) {
          visible = false;
        }
      }
      if (e.hidden && visible) opacity = 0.68;
    } else if (e.hidden && e.role === 'hider') {
      opacity = id === myId ? 0.42 : 0.55;
    }

    // Kural 6: Arama aşamasında saklananların isim etiketleri ebeye gizlenir
    const hideLabelFromSeeker = (gameState === 'seeking' && myState.role === 'seeker' && id !== myId && e.role === 'hider' && !e.safe);
    m.label.visible = !(id === myId && isFirstPerson && myState.car) && !hideLabelFromSeeker;
    m.group.visible = visible;
    m.mats.forEach(mat => mat.opacity = opacity);

    // Kural 7: Görünür ve görüş hattındaki en yakın hedef (E veya Sol Tık için)
    if (gameState === 'seeking' && myState.role === 'seeker' && id !== myId && e.role === 'hider' && !e.safe && !e.invis && visible) {
      const maxTargetR = e.hidden ? 6.0 : (myState.ufo ? 30.0 : 24.0);
      if (distToMe <= maxTargetR && distToMe < bestSpotDist) {
        bestSpotDist = distToMe;
        spotCandidate = e;
      }
    }`;

  if (!game.includes(oldVisBlock)) throw new Error('Visibility block anchor not found!');
  game = game.replace(oldVisBlock, newVisBlock);

  // 3.12 Dublörlere de aynı görüş konisi + duvar arkası + isim gizleme uygula
  const oldDecoyBlock = `    if (gameState === 'seeking' && myState.role === 'seeker') {
      const d = Math.hypot(dm.x - myState.x, dm.z - myState.z);
      if (d <= (myState.ufo ? 26.0 : 18.0) && d < bestSpotDist) { bestSpotDist = d; spotCandidate = { id: dm.id, name: dm.name }; }
    }`;
  const newDecoyBlock = `    if (gameState === 'seeking' && myState.role === 'seeker') {
      const d = Math.hypot(dm.x - myState.x, dm.z - myState.z);
      const dVis = myState.ufo ? (d <= 34) : (d <= 32 && isInVisionCone(dm.x, dm.z, 0.5735) && hasLineOfSight(myState.x, myState.z, dm.x, dm.z));
      m.group.visible = dVis;
      m.label.visible = false;
      if (dVis && d <= (myState.ufo ? 30.0 : 24.0) && d < bestSpotDist) {
        bestSpotDist = d;
        spotCandidate = { id: dm.id, name: dm.name };
      }
    } else {
      m.group.visible = true;
      m.label.visible = true;
    }`;

  if (!game.includes(oldDecoyBlock)) throw new Error('Decoy block anchor not found!');
  game = game.replace(oldDecoyBlock, newDecoyBlock);

  // 3.13 Banner mesajlarını yeni kurallara göre güncelle (İsim ifşa etmeden)
  game = game.replace(
    `banner.textContent = spotCandidate ? \`🛸 UFO TARAMASI: \${spotCandidate.name} GÖRÜNDÜ! [BOŞLUK / E] BAS!\` : '🛸 UFO AKTİF! MAHALLEYİ GÖKYÜZÜNDEN TARA!';`,
    `banner.textContent = spotCandidate ? '🛸 UFO TARAMASI: BİRİNİ GÖRDÜN! [SOL TIK / E] İSMİNİ SÖYLE!' : '🛸 UFO AKTİF! MAHALLEYİ GÖKYÜZÜNDEN TARA!';`
  );
  game = game.replace(
    `banner.textContent = \`👀 \${spotCandidate.name} GÖRÜNDÜ! [BOŞLUK / E] BAS!\`;`,
    `banner.textContent = '👀 BİRİNİ GÖRDÜN! [SOL TIK / E] İSMİNİ SÖYLE!';`
  );
  game = game.replace(
    `} else if (myState.hidden && myState.role === 'hider') {`,
    `} else if (hidingTooCloseToSobe) {
    banner.style.display = 'block'; banner.style.background = '#ef4444'; banner.style.color = '#fff';
    banner.textContent = '🚫 SAKLANMA AŞAMASINDA SOBE NOKTASINA 12m YAKLAŞAMAZSIN!';
  } else if (myState.hidden && myState.role === 'hider') {`
  );

  // Stamina takılma düzeltmesi henüz uygulanmadıysa onu da ekle
  if (game.includes('stamina > 5')) {
    game = game.replace(
      `const sprinting = (keys['ShiftLeft'] || keys['ShiftRight']) && stamina > 5;\n      stamina = sprinting ? Math.max(0, stamina - 32 * dt) : Math.min(100, stamina + 20 * dt);`,
      `const sprinting = (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;\n      if (sprinting) { stamina = Math.max(0, stamina - 32 * dt); if (stamina <= 0) isExhausted = true; }\n      else { stamina = Math.min(100, stamina + 20 * dt); if (isExhausted && stamina >= 25) isExhausted = false; }`
    );
    game = game.replace(
      `} else stamina = Math.min(100, stamina + 26 * dt);`,
      `} else { stamina = Math.min(100, stamina + 26 * dt); if (isExhausted && stamina >= 25) isExhausted = false; }`
    );
    game = game.replace(
      `const isSprint = id === myId && (keys['ShiftLeft'] || keys['ShiftRight']) && stamina > 5;`,
      `const isSprint = id === myId && (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;`
    );
  }

  fs.writeFileSync('public/game.js', game);
  console.log('✅ public/game.js güncellendi.');
} else {
  console.log('ℹ️ Saklambaç v2 zaten entegre edilmiş.');
}
