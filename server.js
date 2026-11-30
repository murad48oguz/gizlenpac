const express = require('express');
const http = require('http');
const path = require('path');
const WebSocket = require('ws');

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const rooms = new Map();
let nextId = 1;

// 90° Düzenli Harita Bina Çarpışma Kutuları (Botların binalardan geçmemesi için)
const BOT_OBSTACLES = [
  { cx: 18, cz: -18, hw: 6.4, hd: 5.4 }, { cx: 38, cz: -18, hw: 7.4, hd: 5.4 },
  { cx: 18, cz: -40, hw: 6.4, hd: 5.4 }, { cx: 38, cz: -40, hw: 6.4, hd: 5.4 },
  { cx: -18, cz: -18, hw: 6.4, hd: 5.4 }, { cx: -38, cz: -18, hw: 6.4, hd: 5.4 },
  { cx: -18, cz: -40, hw: 6.4, hd: 5.4 }, { cx: -38, cz: -40, hw: 6.4, hd: 5.4 },
  { cx: 20, cz: 18, hw: 7.4, hd: 5.4 }, { cx: 40, cz: 18, hw: 6.4, hd: 5.4 },
  { cx: 40, cz: 40, hw: 6.4, hd: 5.4 },
  { cx: -18, cz: 18, hw: 6.9, hd: 5.4 }, { cx: -38, cz: 18, hw: 6.4, hd: 5.4 },
  { cx: -38, cz: 40, hw: 6.4, hd: 5.4 },
  { cx: 78, cz: -18, hw: 5.4, hd: 6.4 }, { cx: 78, cz: 18, hw: 5.4, hd: 6.4 },
  { cx: -78, cz: 20, hw: 5.4, hd: 6.4 },
  { cx: -28, cz: -76, hw: 8.2, hd: 8.2 }, { cx: 28, cz: -76, hw: 8.2, hd: 8.2 },
  { cx: -28, cz: 76, hw: 8.2, hd: 8.2 }, { cx: 28, cz: 76, hw: 8.2, hd: 8.2 },
  { cx: -78, cz: -76, hw: 6.2, hd: 6.2 }, { cx: 78, cz: -76, hw: 6.2, hd: 6.2 },
  { cx: -78, cz: 76, hw: 6.2, hd: 6.2 }, { cx: 78, cz: 76, hw: 6.2, hd: 6.2 },
  { cx: 78, cz: -38, hw: 6.0, hd: 6.0 }, { cx: 78, cz: 38, hw: 6.0, hd: 6.0 },
  { cx: -78, cz: 40, hw: 6.0, hd: 6.0 }
];

// Haritadaki Gerçek Saklanma Noktaları (Çalılar ve Pazar/Park Çadırları)
const BOT_HIDE_SPOTS = [
  [10, -29], [28, -29], [48, -14], [48, -44],
  [-10, -29], [-28, -29], [-48, -14], [-48, -44],
  [10, 29], [10, 47], [30, 47], [48, 29],
  [-10, 29], [-10, 47], [-28, 47], [-48, 29],
  [15, 33], [24, 33], [15, 43], [24, 43],
  [-14, 39], [-24, 39], [-14, -66], [14, -66],
  [-44, -66], [44, -66], [-14, 66], [14, 66],
  [-44, 66], [44, 66], [66, -46], [66, 46]
];

const BOT_PROFILES = [
  { name: '🤖 Kerem', gender: 'male', outfit: 'street', color: 0x2563eb },
  { name: '🤖 Zeynep', gender: 'female', outfit: 'sport', color: 0xdc2626 },
  { name: '🤖 Arda', gender: 'male', outfit: 'tactical', color: 0x16a34a },
  { name: '🤖 Elif', gender: 'female', outfit: 'formal', color: 0x9333ea },
  { name: '🤖 Mert', gender: 'male', outfit: 'sport', color: 0xea580c },
  { name: '🤖 Defne', gender: 'female', outfit: 'street', color: 0x0284c7 },
  { name: '🤖 Emre', gender: 'male', outfit: 'formal', color: 0x1e293b },
  { name: '🤖 Selin', gender: 'female', outfit: 'tactical', color: 0xca8a04 }
];

function resolveBotPos(x, z, r = 0.7) {
  let nx = Math.max(-95, Math.min(95, x));
  let nz = Math.max(-95, Math.min(95, z));
  for (const b of BOT_OBSTACLES) {
    const clx = Math.max(b.cx - b.hw, Math.min(nx, b.cx + b.hw));
    const clz = Math.max(b.cz - b.hd, Math.min(nz, b.cz + b.hd));
    const dx = nx - clx, dz = nz - clz, dSq = dx * dx + dz * dz;
    if (dSq < r * r) {
      const dist = Math.sqrt(dSq) || 0.001;
      const push = r - dist;
      nx += (dx / dist) * push;
      nz += (dz / dist) * push;
    }
  }
  return { x: nx, z: nz };
}

function getRoom(code) {
  if (!rooms.has(code)) {
    rooms.set(code, {
      code,
      state: 'lobby',
      timer: 0,
      roundElapsed: 0,
      winner: '',
      isNight: false,
      players: new Map(),
      decoys: [],
      smokes: [],
      projectiles: [],
      pendingClaims: [],
      firstCaughtId: null,
      caughtOrder: [],
      nextSeekerId: null,
      lastSeekerId: null
    });
  }
  return rooms.get(code);
}

function broadcast(room, payload) {
  const str = JSON.stringify(payload);
  for (const p of room.players.values()) {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) p.ws.send(str);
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

function addSmartBot(room) {
  const botCount = Array.from(room.players.values()).filter(p => p.isBot).length;
  if (botCount >= 8) return null;

  const usedNames = new Set(Array.from(room.players.values()).map(p => p.name));
  const prof = BOT_PROFILES.find(b => !usedNames.has(b.name)) || BOT_PROFILES[botCount % BOT_PROFILES.length];
  const id = 'bot_' + (nextId++);
  const ang = Math.random() * Math.PI * 2;
  const dist = 10 + Math.random() * 8;

  const bot = {
    id,
    ws: null,
    isBot: true,
    name: prof.name,
    color: prof.color,
    gender: prof.gender,
    outfit: prof.outfit,
    x: Math.cos(ang) * dist,
    z: Math.sin(ang) * dist,
    rotY: 0,
    role: 'hider',
    hidden: false,
    crouched: false,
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
    lastPenaltyAt: 0,
    stats: { catches: 0, saves: 0, canak: 0, roundCatches: 0, roundSaved: false, roundCaught: false, roundCanak: 0 },
    ai: { targetX: 0, targetZ: 0, mode: 'idle', timer: 0, stuckTicks: 0, detourDir: 1, spotCooldown: 0 }
  };
  room.players.set(id, bot);
  return bot;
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
  room.caughtOrder = [];
  room.pendingClaims = [];
  room.decoys = [];
  room.smokes = [];
  room.projectiles = [];
  room.winner = '';
  room.state = 'hiding';
  room.timer = 25;
  room.roundElapsed = 0;

  const shuffledSpots = [...BOT_HIDE_SPOTS].sort(() => Math.random() - 0.5);
  let hIdx = 0;
  for (const p of room.players.values()) {
    releaseCarIfDriving(room, p);
    p.hidden = false;
    p.crouched = false;
    p.spotted = false;
    p.safe = false;
    p.invisTimer = 0;
    p.slowTimer = 0;
    p.ufoTimer = 0;
    p.lastPenaltyAt = 0;
    p.stats.roundCatches = 0;
    p.stats.roundSaved = false;
    p.stats.roundCaught = false;
    p.stats.roundCanak = 0;

    if (p.id === seekerId) {
      p.role = 'seeker';
      p.x = 0;
      p.z = 0;
      p.rotY = 0;
      if (p.isBot) {
        const sp = shuffledSpots[0];
        p.ai = { targetX: sp[0], targetZ: sp[1], mode: 'patrol', timer: 0, stuckTicks: 0, detourDir: 1, spotCooldown: 0 };
      }
    } else {
      p.role = 'hider';
      const ang = (hIdx / Math.max(1, ids.length - 1)) * Math.PI * 2;
      p.x = Math.cos(ang) * 16;
      p.z = Math.sin(ang) * 16;
      p.rotY = ang;
      if (p.isBot) {
        const sp = shuffledSpots[hIdx % shuffledSpots.length];
        p.ai = { targetX: sp[0], targetZ: sp[1], mode: 'goto_hide', timer: 14 + Math.random() * 25, stuckTicks: 0, detourDir: Math.random() > 0.5 ? 1 : -1, spotCooldown: 0 };
      }
      hIdx++;
    }
  }

  const seeker = room.players.get(seekerId);
  broadcast(room, {
    type: 'system',
    text: `🙈 ${seeker ? seeker.name : 'Ebe'} EBE seçildi! 25 saniye gözleri kapalı sayıyor, saklanın!`
  });
}

function finishRound(room) {
  room.state = 'ended';
  room.pendingClaims = [];

  let caughtCount = 0, safeCount = 0, activeHiders = 0;
  for (const p of room.players.values()) {
    releaseCarIfDriving(room, p);
    p.crouched = false;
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
    room.winner = `TUR BİTTİ (${caughtCount} Ebelendi)`;
  }

  let nextSeekerName = 'Aynı Ebe';
  const firstActiveCaught = room.caughtOrder.find(cid => room.players.has(cid));
  if (firstActiveCaught) {
    room.firstCaughtId = firstActiveCaught;
    room.nextSeekerId = firstActiveCaught;
    const ns = room.players.get(firstActiveCaught);
    nextSeekerName = ns.name;
    broadcast(room, { type: 'system', text: `🔄 Yeni turun ebesi ilk sobelenen ${ns.name} olacak!` });
  } else {
    room.nextSeekerId = room.lastSeekerId;
    const ls = room.players.get(room.lastSeekerId);
    nextSeekerName = ls ? `${ls.name} (Aynı Ebe)` : 'Aynı Ebe';
    broadcast(room, { type: 'system', text: '🔄 Kimse sobelenmedi! Bir sonraki turda aynı ebe devam ediyor.' });
  }

  const rows = Array.from(room.players.values()).map(p => ({
    id: p.id,
    name: p.name,
    isBot: Boolean(p.isBot),
    role: p.role,
    safe: Boolean(p.safe),
    isFirstCaught: p.id === room.firstCaughtId,
    roundCatches: p.stats.roundCatches,
    roundSaved: p.stats.roundSaved,
    roundCaught: p.stats.roundCaught,
    roundCanak: p.stats.roundCanak,
    totalCatches: p.stats.catches,
    totalSaves: p.stats.saves,
    coins: p.coins
  })).sort((a, b) => (b.roundCatches * 3 + (b.roundSaved ? 2 : 0)) - (a.roundCatches * 3 + (a.roundSaved ? 2 : 0)));

  broadcast(room, {
    type: 'round_summary',
    winner: room.winner,
    nextSeekerName,
    durationSec: Math.round(room.roundElapsed),
    rows
  });
  broadcast(room, { type: 'fx', fx: 'confetti', x: 0, z: 0 });
}

function applyFinisherFx(room, seeker, x, z) {
  const fx = seeker.finisher === 'fin_lightning'
    ? 'lightning'
    : (seeker.finisher === 'fin_confetti' ? 'confetti' : 'spot');
  broadcast(room, { type: 'fx', fx, x, z });
}

function stepBotMovement(bot, tx, tz, speed, dt, avoidSobe12 = false) {
  let dx = tx - bot.x, dz = tz - bot.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.45) return true;

  let ux = dx / dist, uz = dz / dist;
  if (bot.ai.stuckTicks > 0) {
    const px = -uz * bot.ai.detourDir, pz = ux * bot.ai.detourDir;
    ux = ux * 0.35 + px * 0.85;
    uz = uz * 0.35 + pz * 0.85;
    const ul = Math.hypot(ux, uz) || 1;
    ux /= ul; uz /= ul;
    bot.ai.stuckTicks--;
  }

  const rawX = bot.x + ux * speed * dt;
  const rawZ = bot.z + uz * speed * dt;
  const res = resolveBotPos(rawX, rawZ, 0.65);

  if (Math.hypot(res.x - rawX, res.z - rawZ) > 0.06) {
    bot.ai.stuckTicks = 14;
    if (Math.random() < 0.25) bot.ai.detourDir *= -1;
  }

  let nx = res.x, nz = res.z;
  if (avoidSobe12) {
    const dS = Math.hypot(nx, nz);
    if (dS < 12.6) {
      const a = dS > 0.01 ? Math.atan2(nz, nx) : 0;
      nx = Math.cos(a) * 12.6;
      nz = Math.sin(a) * 12.6;
    }
  }

  bot.rotY = Math.atan2(nx - bot.x, nz - bot.z);
  bot.x = nx;
  bot.z = nz;
  return false;
}

function updateSmartBots(room, seeker, dt) {
  for (const bot of room.players.values()) {
    if (!bot.isBot) continue;

    if (room.state === 'lobby' || room.state === 'ended') {
      bot.crouched = false;
      bot.hidden = false;
      bot.ai.timer -= dt;
      if (bot.ai.timer <= 0) {
        bot.ai.timer = 2.5 + Math.random() * 4;
        const a = Math.random() * Math.PI * 2;
        const r = 8 + Math.random() * 14;
        bot.ai.targetX = Math.cos(a) * r;
        bot.ai.targetZ = Math.sin(a) * r;
      }
      stepBotMovement(bot, bot.ai.targetX, bot.ai.targetZ, 4.6, dt, false);
      continue;
    }

    if (room.state === 'hiding') {
      if (bot.role === 'seeker') {
        bot.x = 0; bot.z = 0; bot.crouched = false; bot.hidden = false;
        continue;
      }
      if (bot.role === 'hider') {
        const arrived = stepBotMovement(bot, bot.ai.targetX, bot.ai.targetZ, 9.6, dt, true);
        if (arrived) {
          bot.hidden = true;
          bot.crouched = true;
        } else {
          bot.hidden = false;
          bot.crouched = false;
        }
      }
      continue;
    }

    if (room.state === 'seeking') {
      const spdMult = bot.slowTimer > 0 ? 0.5 : 1.0;

      if (bot.role === 'hider' && !bot.safe) {
        const distToSeeker = seeker ? Math.hypot(bot.x - seeker.x, bot.z - seeker.z) : 999;
        const distToSobe = Math.hypot(bot.x, bot.z);
        const seekerToSobe = seeker ? Math.hypot(seeker.x, seeker.z) : 999;

        if (bot.spotted) {
          // Görüldü -> Sobe noktasına tam hız koş!
          bot.hidden = false;
          bot.crouched = false;
          stepBotMovement(bot, 0, 0, 12.4 * spdMult, dt, false);
        } else if (distToSeeker < 15.5) {
          // Ebe çok yaklaştı: Sobe yakınsa Sobeye, değilse uzaklaş
          bot.hidden = false;
          bot.crouched = false;
          if (distToSobe + 5 < seekerToSobe) {
            stepBotMovement(bot, 0, 0, 11.8 * spdMult, dt, false);
          } else {
            const awayX = bot.x + (bot.x - seeker.x) * 2.5;
            const awayZ = bot.z + (bot.z - seeker.z) * 2.5;
            stepBotMovement(bot, awayX, awayZ, 11.2 * spdMult, dt, false);
          }
        } else {
          bot.ai.timer -= dt;
          if (bot.ai.timer <= 0 && distToSeeker > 28 && seekerToSobe > 20) {
            // Fırsat bulup gizlice Sobe'ye koş
            bot.ai.mode = 'sneak_sobe';
          }
          if (bot.ai.mode === 'sneak_sobe') {
            bot.hidden = false;
            bot.crouched = distToSeeker < 26;
            stepBotMovement(bot, 0, 0, (bot.crouched ? 6.5 : 10.6) * spdMult, dt, false);
          } else {
            const arrived = stepBotMovement(bot, bot.ai.targetX, bot.ai.targetZ, 9.2 * spdMult, dt, false);
            bot.hidden = arrived;
            bot.crouched = arrived;
          }
        }
      } else if (bot.role === 'seeker') {
        bot.hidden = false;
        bot.crouched = false;
        bot.ai.spotCooldown = Math.max(0, bot.ai.spotCooldown - dt);

        if (room.pendingClaims.length > 0) {
          // Birini gördü -> Hemen Sobe noktasına koş!
          stepBotMovement(bot, 0, 0, 13.0 * spdMult, dt, false);
        } else {
          // Yakında görünür saklanan var mı?
          let seenTarget = null;
          let bestD = 999;
          for (const h of room.players.values()) {
            if (h.id === bot.id || h.role !== 'hider' || h.safe || h.invisTimer > 0) continue;
            const d = Math.hypot(h.x - bot.x, h.z - bot.z);
            const maxR = h.hidden ? 6.0 : (h.crouched ? 15.0 : 21.0);
            if (d <= maxR && d < bestD) {
              bestD = d;
              seenTarget = h;
            }
          }

          if (seenTarget && bot.ai.spotCooldown <= 0) {
            // Bot isim söyler (%14 ihtimalle başka saklananla karıştırabilir)
            const aliveHiders = Array.from(room.players.values()).filter(p => p.role === 'hider' && !p.safe);
            let guessed = seenTarget;
            if (aliveHiders.length > 1 && Math.random() < 0.14) {
              const others = aliveHiders.filter(p => p.id !== seenTarget.id);
              guessed = others[Math.floor(Math.random() * others.length)];
            }
            room.pendingClaims.push({
              actualTargetId: seenTarget.id,
              actualName: seenTarget.name,
              guessedId: guessed.id,
              guessedName: guessed.name
            });
            seenTarget.spotted = true;
            bot.ai.spotCooldown = 2.5;
            broadcast(room, { type: 'fx', fx: 'spot', x: seenTarget.x, z: seenTarget.z });
            broadcast(room, {
              type: 'system',
              text: `👀 ${bot.name}: "${guessed.name}, seni gördüm!" — SOBE YARIŞI BAŞLADI!`
            });
          } else {
            const arrived = stepBotMovement(bot, bot.ai.targetX, bot.ai.targetZ, 10.6 * spdMult, dt, false);
            if (arrived) {
              const sp = BOT_HIDE_SPOTS[Math.floor(Math.random() * BOT_HIDE_SPOTS.length)];
              bot.ai.targetX = sp[0];
              bot.ai.targetZ = sp[1];
            }
          }
        }
      }
    }
  }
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
        isBot: false,
        name: String(msg.name || 'Oyuncu').slice(0, 14),
        color: Number(msg.color) || 0x2563eb,
        gender: msg.gender === 'female' ? 'female' : 'male',
        outfit: ['street', 'tactical', 'formal', 'sport'].includes(msg.outfit) ? msg.outfit : 'street',
        x: (Math.random() - 0.5) * 14,
        z: 10 + Math.random() * 6,
        rotY: 0,
        role: 'hider',
        hidden: false,
        crouched: false,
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
        lastPenaltyAt: 0,
        stats: { catches: 0, saves: 0, canak: 0, roundCatches: 0, roundSaved: false, roundCaught: false, roundCanak: 0 }
      };
      currentRoom.players.set(id, currentPlayer);
      ws.send(JSON.stringify({ type: 'welcome', id, room: roomCode }));
      broadcast(currentRoom, { type: 'system', text: `👋 ${currentPlayer.name} mahalleye katıldı!` });
      return;
    }

    if (!currentRoom || !currentPlayer) return;

    if (msg.type === 'toggle_night' && currentRoom.state === 'lobby') {
      currentRoom.isNight = !currentRoom.isNight;
      return;
    }

    if (msg.type === 'add_bot' && (currentRoom.state === 'lobby' || currentRoom.state === 'ended')) {
      const b = addSmartBot(currentRoom);
      if (b) broadcast(currentRoom, { type: 'system', text: `🤖 Akıllı bot ${b.name} odaya eklendi!` });
      else ws.send(JSON.stringify({ type: 'system', text: '⚠️ En fazla 8 akıllı bot eklenebilir.' }));
      return;
    }

    if (msg.type === 'clear_bots' && (currentRoom.state === 'lobby' || currentRoom.state === 'ended')) {
      let removed = 0;
      for (const [pid, p] of currentRoom.players.entries()) {
        if (p.isBot) { currentRoom.players.delete(pid); removed++; }
      }
      if (removed > 0) broadcast(currentRoom, { type: 'system', text: `🗑️ ${removed} akıllı bot odadan çıkarıldı.` });
      return;
    }

    if (msg.type === 'start' && (currentRoom.state === 'lobby' || currentRoom.state === 'ended')) {
      startRound(currentRoom);
      return;
    }

    if (msg.type === 'peek_penalty' && currentRoom.state === 'hiding' && currentPlayer.role === 'seeker') {
      const now = Date.now();
      if (now - currentPlayer.lastPenaltyAt > 3000) {
        currentPlayer.lastPenaltyAt = now;
        currentRoom.timer = Math.min(45, currentRoom.timer + 5);
        broadcast(currentRoom, {
          type: 'system',
          text: `⚠️ ${currentPlayer.name} sayma bitmeden hareket etti! Sayma süresi +5 sn uzadı!`
        });
      }
      return;
    }

    if (msg.type === 'move') {
      if (currentRoom.state === 'hiding' && currentPlayer.role === 'seeker') {
        currentPlayer.x = 0;
        currentPlayer.z = 0;
        return;
      }

      let nx = Math.max(-98, Math.min(98, Number(msg.x) || 0));
      let nz = Math.max(-98, Math.min(98, Number(msg.z) || 0));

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
      currentPlayer.crouched = Boolean(msg.crouched);
      return;
    }

    if (msg.type === 'spot' && currentRoom.state === 'seeking' && currentPlayer.role === 'seeker') {
      const targetId = String(msg.targetId || '');
      const guessedId = String(msg.guessedId || '');

      const dIdx = currentRoom.decoys.findIndex(d => d.id === targetId);
      if (dIdx !== -1) {
        const dec = currentRoom.decoys[dIdx];
        currentRoom.decoys.splice(dIdx, 1);
        broadcast(currentRoom, { type: 'fx', fx: 'decoy_bust', x: dec.x, z: dec.z });
        broadcast(currentRoom, { type: 'system', text: `🎭 ${currentPlayer.name} bir sahte dublöre kandı!` });
        return;
      }

      const actualTarget = currentRoom.players.get(targetId);
      if (!actualTarget || actualTarget.role !== 'hider' || actualTarget.safe || actualTarget.invisTimer > 0) return;

      const guessedPlayer = currentRoom.players.get(guessedId) || actualTarget;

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
        text: `👀 ${currentPlayer.name}: "${guessedPlayer.name}, seni gördüm!" — SOBE YARIŞI BAŞLADI!`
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
      currentPlayer.crouched = false;
      currentPlayer.carModel = Number(msg.carModel) || 0;
      currentPlayer.carIndex = (msg.carIndex !== undefined) ? Number(msg.carIndex) : -1;
      broadcast(currentRoom, { type: 'system', text: `🚗 ${currentPlayer.name} bir arabaya atladı!` });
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
        currentRoom.decoys.push({
          id: 'dec_' + (nextId++),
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
        currentRoom.smokes.push({ id: 'smk_' + (nextId++), x: currentPlayer.x, z: currentPlayer.z, timer: 12 });
        broadcast(currentRoom, { type: 'fx', fx: 'smoke', x: currentPlayer.x, z: currentPlayer.z });
      } else if (pwr === 'ufo' && currentPlayer.role === 'seeker' && currentPlayer.coins >= 120) {
        if (currentRoom.state === 'hiding') return;
        releaseCarIfDriving(currentRoom, currentPlayer);
        currentPlayer.coins -= 120;
        currentPlayer.ufoTimer = 12;
        currentPlayer.crouched = false;
        broadcast(currentRoom, { type: 'fx', fx: 'ufo', x: currentPlayer.x, z: currentPlayer.z });
        broadcast(currentRoom, { type: 'system', text: `🛸 ${currentPlayer.name} UFO ile gökyüzünden tarama yapıyor!` });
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
      broadcast(currentRoom, { type: 'system', text: `🚪 ${currentPlayer.name} oyundan ayrıldı.` });
      const humansLeft = Array.from(currentRoom.players.values()).filter(p => !p.isBot).length;
      if (humansLeft === 0) rooms.delete(currentRoom.code);
    }
  });
});

// Ana Oyun Döngüsü (20Hz)
const TICK_MS = 50;
setInterval(() => {
  const dt = TICK_MS / 1000;
  for (const room of rooms.values()) {
    if (room.players.size === 0) continue;

    if (room.state === 'hiding' || room.state === 'seeking') {
      room.timer = Math.max(0, room.timer - dt);
      room.roundElapsed += dt;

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

    updateSmartBots(room, seeker, dt);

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

    for (let i = room.smokes.length - 1; i >= 0; i--) {
      room.smokes[i].timer -= dt;
      if (room.smokes[i].timer <= 0) room.smokes.splice(i, 1);
    }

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
          broadcast(room, { type: 'system', text: `❄️ ${p.name} buz silahıyla yavaşlatıldı!` });
          hit = true;
          break;
        }
      }
      if (hit || pr.life <= 0 || Math.abs(pr.x) > 98 || Math.abs(pr.z) > 98) {
        room.projectiles.splice(i, 1);
      }
    }

    if (room.state === 'seeking' && seeker) {
      let roundReset = false;

      for (const p of room.players.values()) {
        if (p.role === 'hider' && !p.safe) {
          if (Math.hypot(p.x, p.z) < 5.5) {
            p.safe = true;
            p.spotted = false;
            p.crouched = false;
            p.coins += 50;
            p.stats.saves++;
            p.stats.roundSaved = true;
            room.pendingClaims = room.pendingClaims.filter(c => c.actualTargetId !== p.id);
            broadcast(room, { type: 'fx', fx: 'confetti', x: 0, z: 0 });
            broadcast(room, { type: 'system', text: `🏃 ${p.name} SOBE yaptı ve kendini kurtardı! (+50 🪙)` });
          }
        }
      }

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
              p.crouched = false;
              p.stats.roundCaught = true;
              releaseCarIfDriving(room, p);
              room.caughtOrder.push(p.id);
              if (!room.firstCaughtId) {
                room.firstCaughtId = p.id;
                broadcast(room, { type: 'system', text: `🎯 İlk ebelenen ${p.name} oldu — sonraki turun ebesi!` });
              }
              room.pendingClaims = room.pendingClaims.filter(c => c.actualTargetId !== p.id);
              seeker.coins += 40;
              seeker.stats.catches++;
              seeker.stats.roundCatches++;
              applyFinisherFx(room, seeker, p.x, p.z);
              broadcast(room, { type: 'system', text: `✋ ${seeker.name}, ${p.name}'i yakından temasla anında ebeledi! (+40 🪙)` });
            }
          }
        }
      }

      if (room.pendingClaims.length > 0 && Math.hypot(seeker.x, seeker.z) < 5.5) {
        const wrongClaim = room.pendingClaims.find(c => c.actualTargetId !== c.guessedId);
        if (wrongClaim) {
          seeker.stats.canak++;
          seeker.stats.roundCanak++;
          broadcast(room, { type: 'fx', fx: 'canak_comlek', x: 0, z: 0 });
          broadcast(room, {
            type: 'announce',
            title: '💥 ÇANAK ÇÖMLEK PATLADI!',
            sub: `${seeker.name}, ${wrongClaim.actualName} yerine "${wrongClaim.guessedName}" dedi! Aynı ebeyle baştan başlıyor!`,
            style: 'explode'
          });
          broadcast(room, {
            type: 'system',
            text: `💥 ÇANAK ÇÖMLEK PATLADI! ${seeker.name} yanlış isim söyledi! Tüm yakalananlar serbest, aynı ebeyle yeni sayım başlıyor!`
          });
          startRound(room, seeker.id);
          roundReset = true;
        } else {
          for (const c of room.pendingClaims) {
            const target = room.players.get(c.actualTargetId);
            if (target && target.role === 'hider' && !target.safe) {
              target.role = 'caught';
              target.spotted = false;
              target.crouched = false;
              target.stats.roundCaught = true;
              releaseCarIfDriving(room, target);
              room.caughtOrder.push(target.id);
              if (!room.firstCaughtId) {
                room.firstCaughtId = target.id;
                broadcast(room, { type: 'system', text: `🎯 İlk ebelenen ${target.name} oldu — sonraki turun ebesi!` });
              }
              seeker.coins += 40;
              seeker.stats.catches++;
              seeker.stats.roundCatches++;
              applyFinisherFx(room, seeker, 0, 0);
              broadcast(room, { type: 'system', text: `🎯 ${seeker.name}, ${target.name}'i SOBELEDİ! (+40 🪙)` });
            }
          }
          room.pendingClaims = [];
        }
      }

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

    const statePayload = {
      type: 'state',
      isNight: room.isNight,
      state: room.state,
      timer: Math.ceil(room.timer),
      winner: room.winner,
      players: Array.from(room.players.values()).map(p => ({
        id: p.id,
        isBot: Boolean(p.isBot),
        name: p.name,
        color: p.color,
        gender: p.gender,
        outfit: p.outfit,
        x: p.x,
        z: p.z,
        rotY: p.rotY,
        role: p.role,
        hidden: p.hidden,
        crouched: Boolean(p.crouched),
        spotted: p.spotted,
        safe: p.safe,
        invis: p.invisTimer > 0,
        slowed: p.slowTimer > 0,
        ufo: p.ufoTimer > 0,
        car: p.carTimer > 0,
        carModel: p.carModel,
        coins: p.coins,
        skin: p.skin,
        trail: p.trail,
        stats: p.stats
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
server.listen(PORT, () => console.log(`🚀 3D Saklambaç sunucusu hazır: http://localhost:${PORT}`));
