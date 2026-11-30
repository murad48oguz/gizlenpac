const fs = require('fs');

// ============================================================================
// 1. public/index.html — Bot Butonları, Skor Özeti, Tab Tablosu, Seyirci Barı
// ============================================================================
let html = fs.readFileSync('public/index.html', 'utf8');

if (!html.includes('summary-modal')) {
  const extraStyles = `
    #summary-modal, #tab-scoreboard {
      position: fixed; inset: 0; background: rgba(5, 10, 20, 0.78); z-index: 27;
      display: none; align-items: center; justify-content: center; backdrop-filter: blur(6px);
    }
    #tab-scoreboard { pointer-events: none; background: rgba(5, 10, 20, 0.55); }
    .score-box {
      background: #141e30; border: 1px solid rgba(255,255,255,0.18); border-radius: 20px;
      padding: 22px 24px; width: 580px; max-width: 95vw; box-shadow: 0 24px 60px rgba(0,0,0,0.75);
    }
    .score-box h2 { color: #38ef7d; text-align: center; font-size: 24px; margin-bottom: 4px; }
    .score-sub { text-align: center; font-size: 13px; color: #fbbf24; margin-bottom: 14px; font-weight: 700; }
    .score-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px; }
    .score-table th { text-align: left; padding: 8px 10px; color: #94a3b8; border-bottom: 1px solid #2e3f5e; font-size: 11px; text-transform: uppercase; }
    .score-table td { padding: 8px 10px; border-bottom: 1px solid rgba(255,255,255,0.06); }
    .score-table tr:nth-child(even) { background: rgba(255,255,255,0.025); }
    .badge-role { padding: 2px 7px; border-radius: 6px; font-size: 11px; font-weight: 800; }

    #spectator-bar {
      position: fixed; bottom: 108px; left: 50%; transform: translateX(-50%);
      background: rgba(15, 23, 42, 0.92); border: 2px solid #38bdf8; color: #f8fafc;
      padding: 9px 20px; border-radius: 14px; font-size: 13px; font-weight: 800;
      display: none; z-index: 16; box-shadow: 0 8px 26px rgba(0,0,0,0.55); text-align: center;
    }
    #spectator-bar span { color: #38bdf8; }
  </style>`;

  html = html.replace('  </style>', extraStyles);

  html = html.replace(
    `<button id="cam-btn" class="btn btn-dark" style="padding:7px 12px; font-size:12px;">👁️ [V] Yukarıdan</button>`,
    `<button id="cam-btn" class="btn btn-dark" style="padding:7px 12px; font-size:12px;">👁️ [V] Yukarıdan</button>
        <button id="add-bot-btn" class="btn btn-dark" style="padding:7px 11px; font-size:12px; border-color:#38ef7d;">+ 🤖 Bot Ekle</button>
        <button id="clear-bot-btn" class="btn btn-dark" style="padding:7px 10px; font-size:12px; color:#fca5a5;">🗑️ Botları Sil</button>`
  );

  const extraModals = `
  <div id="spectator-bar"></div>

  <div id="summary-modal">
    <div class="score-box">
      <h2 id="sum-winner">TUR BİTTİ</h2>
      <div id="sum-meta" class="score-sub"></div>
      <table class="score-table">
        <thead>
          <tr><th>Oyuncu</th><th>Durum</th><th>Sobe</th><th>Kurtulma</th><th>Çanak</th><th>Altın</th></tr>
        </thead>
        <tbody id="sum-tbody"></tbody>
      </table>
      <div class="row" style="justify-content: center; gap: 12px;">
        <button class="btn btn-primary" style="width:auto; padding:10px 22px;" onclick="closeSummaryAndStart()">🔄 Yeni Tur Başlat</button>
        <button class="btn btn-dark" style="padding:10px 18px;" onclick="closeRoundSummary()">Kapat</button>
      </div>
    </div>
  </div>

  <div id="tab-scoreboard">
    <div class="score-box">
      <h2 style="font-size:19px;">📊 CANLI SKOR TABLOSU</h2>
      <div class="score-sub" style="color:#94a3b8; font-weight:600;">[C / Ctrl] Eğil • [Tab] Skor • [V] Kamera</div>
      <table class="score-table">
        <thead>
          <tr><th>Oyuncu</th><th>Rol</th><th>Toplam Sobe</th><th>Kurtulma</th><th>Altın</th></tr>
        </thead>
        <tbody id="tab-tbody"></tbody>
      </table>
    </div>
  </div>
`;

  html = html.replace(`<div id="stamina-wrap">`, extraModals + `\n  <div id="stamina-wrap">`);
  fs.writeFileSync('public/index.html', html);
  console.log('✅ public/index.html güncellendi.');
}

// ============================================================================
// 2. public/game.js — Eğilme, Canlı Hayvanlar, Botlar, Skor Özeti, Seyirci
// ============================================================================
let game = fs.readFileSync('public/game.js', 'utf8');

if (!game.includes('FEATURES_V3_INTEGRATED')) {
  // 2.1 placeCustomGLB -> onLoaded callback desteği (canlı hayvanlar için)
  game = game.replace(
    `function placeCustomGLB(filename, targetSize, fitAxis, x, z, angle, fallbackObj) {
  const url = '/assets/models/' + filename;
  const attach = (template) => {
    const clone = template.clone();
    clone.position.set(x, 0, z);
    clone.rotation.y = angle;
    scene.add(clone);
    if (fallbackObj) {
      fallbackObj.visible = false;
      const _pc = parkedCars.find(p => p.mesh === fallbackObj);
      if (_pc) _pc.loadedClone = clone;
    }
  };`,
    `function placeCustomGLB(filename, targetSize, fitAxis, x, z, angle, fallbackObj, onLoaded = null) {
  const url = '/assets/models/' + filename;
  const attach = (template) => {
    const clone = template.clone();
    clone.position.set(x, 0, z);
    clone.rotation.y = angle;
    scene.add(clone);
    if (fallbackObj) {
      fallbackObj.visible = false;
      const _pc = parkedCars.find(p => p.mesh === fallbackObj);
      if (_pc) _pc.loadedClone = clone;
    }
    if (onLoaded) onLoaded(clone);
  };`
  );

  // 2.2 Hayvanlar -> Canlı Dolaşma, Otlama ve Çarpışma Güncellemesi
  const animalRegex = /\/\/ --- 12\. HAYVANLAR[\s\S]*?\}\)\(\);/;
  if (!animalRegex.test(game)) throw new Error('Hayvan bloğu bulunamadı!');

  const liveAnimalsBlock = `// --- 12. CANLI HAYVANLAR (Batı Merasında Otlayan İnekler, Bahçe ve Parkta Koşan Köpekler) ---
const liveAnimals = [];
(function addOrderedAnimals() {
  const cows = [
    [-74, -38, 0.5, 2.2],
    [-83, -30, -0.8, 2.2],
    [-73, -20, 1.4, 2.2],
    [-83, -14, -1.9, 2.2]
  ];
  const dogs = [
    [-19, 36, 0.4, 1.05],
    [28, -16, -0.7, 1.05],
    [-28, -16, 0.9, 1.05],
    [32, 16, 2.3, 1.05],
    [-68, 26, 1.5, 1.05],
    [68, -20, -1.5, 1.05]
  ];
  cows.forEach(([x, z, ang, h]) => {
    const col = { cx: x, cz: z, hw: 0.75, hd: 1.15, angle: ang };
    colliders.push(col);
    const entry = {
      type: 'cow', mesh: null, col,
      homeX: x, homeZ: z, x, z, rotY: ang,
      tx: x, tz: z, minX: -87, maxX: -67, minZ: -43, maxZ: -11,
      radius: 6.5, speed: 0.95, wait: 1 + Math.random() * 4, phase: Math.random() * 6
    };
    liveAnimals.push(entry);
    placeCustomGLB("cow.glb", h, "y", x, z, ang, null, (clone) => { entry.mesh = clone; });
  });
  dogs.forEach(([x, z, ang, h]) => {
    const col = { cx: x, cz: z, hw: 0.35, hd: 0.55, angle: ang };
    colliders.push(col);
    const entry = {
      type: 'dog', mesh: null, col,
      homeX: x, homeZ: z, x, z, rotY: ang,
      tx: x, tz: z, minX: x - 4.2, maxX: x + 4.2, minZ: z - 4.2, maxZ: z + 4.2,
      radius: 4.0, speed: 2.35, wait: 0.5 + Math.random() * 2.5, phase: Math.random() * 6
    };
    liveAnimals.push(entry);
    placeCustomGLB("dog.glb", h, "y", x, z, ang, null, (clone) => { entry.mesh = clone; });
  });
})();

function updateLiveAnimals(dt, now) {
  for (const a of liveAnimals) {
    if (!a.mesh) continue;
    if (a.wait > 0) {
      a.wait -= dt;
      if (a.type === 'cow') {
        // Otlarken hafif baş eğme/nefes animasyonu
        a.mesh.rotation.x = Math.sin(now * 0.002 + a.phase) * 0.06 + 0.05;
        a.mesh.position.y = 0;
      } else {
        a.mesh.rotation.x *= 0.85;
        a.mesh.position.y = Math.abs(Math.sin(now * 0.004 + a.phase)) * 0.03;
      }
      if (a.wait <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 1.4 + Math.random() * a.radius;
        a.tx = Math.max(a.minX, Math.min(a.maxX, a.homeX + Math.cos(ang) * dist));
        a.tz = Math.max(a.minZ, Math.min(a.maxZ, a.homeZ + Math.sin(ang) * dist));
      }
    } else {
      const dx = a.tx - a.x, dz = a.tz - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.25) {
        a.wait = a.type === 'cow' ? (2.5 + Math.random() * 5.0) : (1.2 + Math.random() * 3.0);
        continue;
      }
      const step = Math.min(dist, a.speed * dt);
      a.x += (dx / dist) * step;
      a.z += (dz / dist) * step;
      const targetRot = Math.atan2(dx, dz);
      let diff = targetRot - a.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      a.rotY += diff * Math.min(1, 5.5 * dt);

      a.mesh.position.x = a.x;
      a.mesh.position.z = a.z;
      a.mesh.rotation.y = a.rotY;
      a.mesh.rotation.x *= 0.85;
      a.mesh.position.y = a.type === 'dog'
        ? Math.abs(Math.sin(now * 0.015 + a.phase)) * 0.14
        : Math.abs(Math.sin(now * 0.007 + a.phase)) * 0.04;

      a.col.cx = a.x;
      a.col.cz = a.z;
      a.col.angle = a.rotY;
    }
  }
}`;

  game = game.replace(animalRegex, liveAnimalsBlock);

  // 2.3 createPlayerMesh -> crouchBlend alanı ekle
  game = game.replace(
    `const pObj = { group, bodyGroup, char3DGroup, mixer: null, actions: null, activeAction: 'idle', ufoGroup, carGroup, currentCarModel: -1, leftArm, rightArm, leftLeg, rightLeg, mats, mask, crown, neonArmor, ring, spotRing, slowRing, label };`,
    `const pObj = { group, bodyGroup, char3DGroup, crouchBlend: 0, mixer: null, actions: null, activeAction: 'idle', ufoGroup, carGroup, currentCarModel: -1, leftArm, rightArm, leftLeg, rightLeg, mats, mask, crown, neonArmor, ring, spotRing, slowRing, label };`
  );

  // 2.4 Durum değişkenleri (Eğilme, Seyirci, Bot Butonları)
  game = game.replace(
    `let myState = { x: 0, z: 8, rotY: 0, role: 'hider', hidden: false, spotted: false, safe: false, invis: false, slowed: false, ufo: false, car: false, carModel: 0, coins: 500 };`,
    `let myState = { x: 0, z: 8, rotY: 0, role: 'hider', hidden: false, crouched: false, spotted: false, safe: false, invis: false, slowed: false, ufo: false, car: false, carModel: 0, coins: 500 };`
  );

  game = game.replace(
    `const SAKLAMBAC_V2_INTEGRATED = true;`,
    `const SAKLAMBAC_V2_INTEGRATED = true;
const FEATURES_V3_INTEGRATED = true;
let crouchToggle = false, localCrouchBlend = 0;
let spectateMode = 'follow', spectateTargetId = null;`
  );

  // Bot butonlarını bağla
  game = game.replace(
    `document.getElementById('night-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'toggle_night' })); };`,
    `document.getElementById('night-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'toggle_night' })); };
document.getElementById('add-bot-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'add_bot' })); };
document.getElementById('clear-bot-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'clear_bots' })); };`
  );

  // 2.5 Klavye dinleyicisi (Tab Skor, C/Ctrl Eğilme, Q/E/R Seyirci)
  game = game.replace(
    `  if (e.code === 'KeyV' && myId) toggleCameraMode();`,
    `  if (e.code === 'Tab' && myId) {
    e.preventDefault();
    renderTabScoreboard();
    document.getElementById('tab-scoreboard').style.display = 'flex';
    return;
  }
  if (e.code === 'KeyV' && myId) toggleCameraMode();
  if (e.code === 'KeyC' && !e.repeat && myId && !myState.car && !myState.ufo) {
    crouchToggle = !crouchToggle;
  }
  if (gameState === 'seeking' && myState.role === 'caught' && !e.repeat) {
    if (e.code === 'KeyQ') { spectateMode = 'follow'; cycleSpectateTarget(-1); return; }
    if (e.code === 'KeyE') { spectateMode = 'follow'; cycleSpectateTarget(1); return; }
    if (e.code === 'KeyR') {
      spectateMode = spectateMode === 'follow' ? 'free' : 'follow';
      addLog(spectateMode === 'follow' ? '🎥 Seyirci Kamerası: Oyuncu Takip Modu' : '👻 Seyirci Kamerası: Serbest Hayalet Modu');
      return;
    }
  }`
  );

  game = game.replace(
    `  if (e.code === 'Space' && !e.repeat && myId && !myState.car && !myState.ufo && jumpHeight <= 0.01) {\n    jumpVel = 8.4;\n  }`,
    `  if (e.code === 'Space' && !e.repeat && myId && !myState.car && !myState.ufo && jumpHeight <= 0.01) {\n    crouchToggle = false;\n    myState.crouched = false;\n    jumpVel = 8.4;\n  }`
  );

  game = game.replace(
    `window.addEventListener('keyup', e => keys[e.code] = false);`,
    `window.addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'Tab') {
    const tb = document.getElementById('tab-scoreboard');
    if (tb) tb.style.display = 'none';
  }
});`
  );

  // 2.6 WebSocket mesajları (round_summary, bot buton görünürlüğü, crouched senkronizasyonu)
  game = game.replace(
    `if (data.type === 'announce') showAnnouncement(data.title, data.sub, data.style);`,
    `if (data.type === 'announce') showAnnouncement(data.title, data.sub, data.style);
    if (data.type === 'round_summary') showRoundSummary(data);`
  );

  game = game.replace(
    `document.getElementById('night-btn').style.display = data.state === 'lobby' ? 'inline-block' : 'none';`,
    `document.getElementById('night-btn').style.display = data.state === 'lobby' ? 'inline-block' : 'none';
      const showBotBtns = (data.state === 'lobby' || data.state === 'ended') ? 'inline-block' : 'none';
      document.getElementById('add-bot-btn').style.display = showBotBtns;
      document.getElementById('clear-bot-btn').style.display = showBotBtns;
      if (data.state === 'hiding') {
        closeRoundSummary();
        spectateTargetId = null;
        spectateMode = 'follow';
      }`
  );

  game = game.replace(
    `Object.assign(e, { role: p.role, hidden: p.hidden, spotted: p.spotted, safe: p.safe, invis: p.invis, slowed: p.slowed, ufo: p.ufo, car: p.car, carModel: p.carModel || 0, skin: p.skin, trail: p.trail });`,
    `Object.assign(e, { role: p.role, isBot: Boolean(p.isBot), hidden: p.hidden, crouched: Boolean(p.crouched), spotted: p.spotted, safe: p.safe, invis: p.invis, slowed: p.slowed, ufo: p.ufo, car: p.car, carModel: p.carModel || 0, skin: p.skin, trail: p.trail, stats: p.stats });`
  );

  game = game.replace(
    `if (data.state !== 'seeking' && nameGuessTargetId) closeNameGuessModal();`,
    `if (data.state !== 'seeking' && nameGuessTargetId) closeNameGuessModal();
      const tabEl = document.getElementById('tab-scoreboard');
      if (tabEl && tabEl.style.display === 'flex') renderTabScoreboard();`
  );

  // 2.7 Skor Özeti, Tab Tablosu ve Seyirci Kamerası Yardımcı Fonksiyonları
  const uiHelpers = `
// --- TUR SONU SKOR ÖZETİ, TAB TABLOSU VE SEYİRCİ KAMERASI ---
window.showRoundSummary = function(data) {
  if (document.pointerLockElement) document.exitPointerLock?.();
  document.getElementById('sum-winner').textContent = '🏆 ' + (data.winner || 'TUR BİTTİ');
  document.getElementById('sum-meta').textContent =
    '⏱️ Süre: ' + (data.durationSec || 0) + ' sn   •   🔄 Sonraki Ebe: ' + (data.nextSeekerName || '-');
  const tbody = document.getElementById('sum-tbody');
  tbody.innerHTML = '';
  (data.rows || []).forEach(r => {
    const tr = document.createElement('tr');
    let badge = '<span class="badge-role" style="background:#065f46;color:#6ee7b7;">🌿 Hayatta</span>';
    if (r.role === 'seeker') badge = '<span class="badge-role" style="background:#7f1d1d;color:#fca5a5;">👑 EBE</span>';
    else if (r.safe) badge = '<span class="badge-role" style="background:#1e3a8a;color:#93c5fd;">🏃 Kurtuldu</span>';
    else if (r.role === 'caught') badge = '<span class="badge-role" style="background:#334155;color:#cbd5e1;">👻 Ebelendi</span>';
    tr.innerHTML =
      '<td><strong>' + r.name + '</strong></td>' +
      '<td>' + badge + '</td>' +
      '<td>' + (r.roundCatches || 0) + '</td>' +
      '<td>' + (r.roundSaved ? '✅' : '—') + '</td>' +
      '<td>' + (r.roundCanak ? '💥 ' + r.roundCanak : '0') + '</td>' +
      '<td style="color:#fbbf24;font-weight:800;">🪙 ' + r.coins + '</td>';
    tbody.appendChild(tr);
  });
  document.getElementById('summary-modal').style.display = 'flex';
};

window.closeRoundSummary = function() {
  const el = document.getElementById('summary-modal');
  if (el) el.style.display = 'none';
};

window.closeSummaryAndStart = function() {
  closeRoundSummary();
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'start' }));
};

function renderTabScoreboard() {
  const tbody = document.getElementById('tab-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  const sorted = [...latestStatePlayers].sort((a, b) => (b.coins || 0) - (a.coins || 0));
  sorted.forEach(p => {
    const tr = document.createElement('tr');
    let rText = p.role === 'seeker' ? '👑 Ebe' : (p.role === 'caught' ? '👻 Ebelendi' : (p.safe ? '🏃 Kurtuldu' : '🌿 Saklanan'));
    if (gameState === 'lobby') rText = '🏠 Lobi';
    const st = p.stats || {};
    tr.innerHTML =
      '<td><strong>' + p.name + (p.id === myId ? ' (Sen)' : '') + '</strong></td>' +
      '<td>' + rText + '</td>' +
      '<td>' + (st.catches || 0) + '</td>' +
      '<td>' + (st.saves || 0) + '</td>' +
      '<td style="color:#fbbf24;font-weight:800;">🪙 ' + (p.coins || 0) + '</td>';
    tbody.appendChild(tr);
  });
}

function getSpectateCandidates() {
  const list = [];
  for (const [id, e] of remotePlayers.entries()) {
    if (id === myId || e.role === 'caught') continue;
    list.push(e);
  }
  return list;
}

function getValidSpectateTarget() {
  const list = getSpectateCandidates();
  if (list.length === 0) return null;
  const found = list.find(e => e.id === spectateTargetId);
  if (found) return found;
  spectateTargetId = list[0].id;
  return list[0];
}

function cycleSpectateTarget(dir) {
  const list = getSpectateCandidates();
  if (list.length === 0) return;
  const idx = list.findIndex(e => e.id === spectateTargetId);
  const next = list[(idx + dir + list.length) % list.length];
  spectateTargetId = next.id;
}

function updateSpectatorBar(target) {
  const bar = document.getElementById('spectator-bar');
  if (!bar) return;
  if (gameState === 'seeking' && myState.role === 'caught') {
    bar.style.display = 'block';
    if (spectateMode === 'follow' && target) {
      const rBadge = target.role === 'seeker' ? '👑 EBE' : (target.safe ? '🏃 KURTULDU' : '🌿 SAKLANAN');
      bar.innerHTML = '🎥 İZLENİYOR: <span>' + target.name + '</span> (' + rBadge + ') &nbsp;|&nbsp; [Q / E] Değiştir &nbsp;•&nbsp; [V] Açı &nbsp;•&nbsp; [R] Serbest Hayalet';
    } else {
      bar.innerHTML = '👻 SERBEST HAYALET KAMERASI &nbsp;|&nbsp; [WASD] Gez &nbsp;•&nbsp; [R] Oyuncu İzlemeye Dön';
    }
  } else {
    bar.style.display = 'none';
  }
}
`;

  game = game.replace(
    `function resolveCollisions(x, z, radius = 0.55) {`,
    uiHelpers + `\nfunction resolveCollisions(x, z, radius = 0.55) {`
  );

  // 2.8 Animate döngüsü: Canlı hayvanlar + Eğilme hızı/gönderimi + Seyirci hareket kilidi
  game = game.replace(
    `  hideSpots.forEach(b => b.group.rotation.z = Math.sin(now * 0.002 + b.phase) * 0.035);`,
    `  hideSpots.forEach(b => b.group.rotation.z = Math.sin(now * 0.002 + b.phase) * 0.035);
  updateLiveAnimals(dt, now);`
  );

  game = game.replace(
    `  const canMove = myId && !(gameState === 'hiding' && myState.role === 'seeker');`,
    `  const isSpectateFollow = (gameState === 'seeking' && myState.role === 'caught' && spectateMode === 'follow');
  const canMove = myId && !(gameState === 'hiding' && myState.role === 'seeker') && !isSpectateFollow;`
  );

  game = game.replace(
    `    if (dx !== 0 || dz !== 0) {`,
    `    myState.crouched = !myState.car && !myState.ufo && jumpHeight <= 0.01 && (crouchToggle || keys['ControlLeft'] || keys['ControlRight']);
    localCrouchBlend += ((myState.crouched ? 1 : 0) - localCrouchBlend) * Math.min(1, 14 * dt);

    if (dx !== 0 || dz !== 0) {`
  );

  game = game.replace(
    `      const sprinting = (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;`,
    `      const sprinting = !myState.crouched && (keys['ShiftLeft'] || keys['ShiftRight']) && !isExhausted && stamina > 0;`
  );

  game = game.replace(
    `      if (myState.slowed && !myState.ufo) baseSpeed *= 0.5;`,
    `      if (myState.crouched && !myState.ufo) baseSpeed *= 0.58;
      if (myState.slowed && !myState.ufo) baseSpeed *= 0.5;`
  );

  game = game.replace(
    `ws.send(JSON.stringify({ type: 'move', x: myState.x, z: myState.z, rotY: myState.rotY, hidden: myState.hidden }));`,
    `ws.send(JSON.stringify({ type: 'move', x: myState.x, z: myState.z, rotY: myState.rotY, hidden: myState.hidden, crouched: myState.crouched }));`
  );

  // 2.9 3D Karakterde Çömelme Ölçeği + İsim Yüksekliği + Çömelmiş Gizlilik Mesafesi
  game = game.replace(
    `    m.group.position.y += (targetY - m.group.position.y) * 6 * dt;`,
    `    m.group.position.y += (targetY - m.group.position.y) * 6 * dt;
    const isCrouched = id === myId ? myState.crouched : Boolean(e.crouched);
    m.crouchBlend += ((isCrouched ? 1 : 0) - m.crouchBlend) * Math.min(1, 14 * dt);
    const cScaleY = 1 - m.crouchBlend * 0.34;
    const cScaleXZ = 1 + m.crouchBlend * 0.06;
    m.bodyGroup.scale.set(cScaleXZ, cScaleY, cScaleXZ);
    if (m.char3DGroup) m.char3DGroup.scale.set(cScaleXZ, cScaleY, cScaleXZ);
    m.label.position.y = 2.68 - m.crouchBlend * 0.62;`
  );

  game = game.replace(
    `        const maxSight = e.hidden ? 6.0 : 32.0;`,
    `        const maxSight = e.hidden ? 6.0 : (e.crouched ? 22.0 : 32.0);`
  );

  // Eğilme bildirimi
  game = game.replace(
    `  } else if (myState.hidden && myState.role === 'hider') {`,
    `  } else if (myState.crouched && !myState.hidden) {
    banner.style.display = 'block'; banner.style.background = 'rgba(30,41,59,0.92)'; banner.style.color = '#e2e8f0';
    banner.textContent = '🦆 EĞİLDİN (Daha Gizli) — [C / Ctrl] Kalk';
  } else if (myState.hidden && myState.role === 'hider') {`
  );

  // 2.10 Seyirci Kamerası & FPS Çömelme Göz Yüksekliği
  game = game.replace(
    `  if (myState.ufo) {`,
    `  const specTarget = isSpectateFollow ? getValidSpectateTarget() : null;
  updateSpectatorBar(specTarget);

  if (specTarget) {
    const tx = specTarget.meshObj.group.position.x;
    const ty = specTarget.meshObj.group.position.y;
    const tz = specTarget.meshObj.group.position.z;
    const trot = specTarget.meshObj.group.rotation.y;
    if (isFirstPerson) {
      const eyeY = (specTarget.crouched ? 1.18 : 1.84) + ty;
      const bx = tx - Math.sin(trot) * 3.4;
      const bz = tz - Math.cos(trot) * 3.4;
      camera.position.x += (bx - camera.position.x) * 10 * dt;
      camera.position.y += ((eyeY + 0.85) - camera.position.y) * 10 * dt;
      camera.position.z += (bz - camera.position.z) * 10 * dt;
      camera.lookAt(tx + Math.sin(trot) * 9, eyeY, tz + Math.cos(trot) * 9);
    } else {
      camera.position.x += (tx - camera.position.x) * 8 * dt;
      camera.position.y += (22.5 - camera.position.y) * 6 * dt;
      camera.position.z += ((tz + 20) - camera.position.z) * 8 * dt;
      camera.lookAt(tx, 0, tz);
    }
  } else if (myState.ufo) {`
  );

  game = game.replace(
    `    const bob = isMovingLocally ? Math.sin(now * 0.015) * 0.07 : 0;
    camera.position.set(myState.x, 1.84 + jumpHeight + bob, myState.z);
    camera.lookAt(
      myState.x + Math.sin(fpsYaw) * Math.cos(fpsPitch) * 10,
      1.84 + jumpHeight + Math.sin(fpsPitch) * 10,
      myState.z + Math.cos(fpsYaw) * Math.cos(fpsPitch) * 10
    );`,
    `    const bob = isMovingLocally ? Math.sin(now * 0.015) * (myState.crouched ? 0.035 : 0.07) : 0;
    const eyeH = 1.84 - localCrouchBlend * 0.66;
    camera.position.set(myState.x, eyeH + jumpHeight + bob, myState.z);
    camera.lookAt(
      myState.x + Math.sin(fpsYaw) * Math.cos(fpsPitch) * 10,
      eyeH + jumpHeight + Math.sin(fpsPitch) * 10,
      myState.z + Math.cos(fpsYaw) * Math.cos(fpsPitch) * 10
    );`
  );

  fs.writeFileSync('public/game.js', game);
  console.log('✅ public/game.js güncellendi.');
} else {
  console.log('ℹ️ 5 özellik zaten entegre edilmiş.');
}
