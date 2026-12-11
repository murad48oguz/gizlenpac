// --- YARDIMCILAR ---
const SIGHT_BLOCK_MIN = 0.6; // Bundan küçük çarpışma kutuları görüş hattını kesmez
function esc(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
function isBotEntity(id, e) { return Boolean(e && e.isBot) || String(id).startsWith('bot_'); }
let joinParams = null, reconnectAttempts = 0, reconnectTimer = null;

let selectedGender = 'male', selectedOutfit = 'street', selectedColor = 0x2563eb;
function updateOutfitLabels() {
  const isF = selectedGender === 'female';
  const s = document.getElementById('o-street'), f = document.getElementById('o-formal');
  if (s) s.textContent = isF ? '🧥 Kapüşonlu' : '👕 Günlük';
  if (f) f.textContent = isF ? '👗 Şık / Etek' : '👔 Şık / Takım';
}
window.selectGender = (g) => {
  selectedGender = g;
  document.getElementById('g-male').classList.toggle('active', g === 'male');
  document.getElementById('g-female').classList.toggle('active', g === 'female');
  document.getElementById('g-walter')?.classList.toggle('active', g === 'walter');
  document.getElementById('g-remy')?.classList.toggle('active', g === 'remy');
  updateOutfitLabels();
  window.refreshAvatarPreview?.();
};
window.selectOutfit = (o) => {
  selectedOutfit = o;
  ['street', 'tactical', 'formal', 'sport'].forEach(k => document.getElementById('o-' + k).classList.toggle('active', k === o));
  window.refreshAvatarPreview?.();
};
window.selectColor = (col, el) => {
  selectedColor = col;
  document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
  el.classList.add('active');
  window.refreshAvatarPreview?.();
};
window.initAvatarPreview?.();

let camMode = 'topdown', isFirstPerson = false, isThirdPerson = false, fpsYaw = 0, fpsPitch = 0;
// --- DONMA (isim tahmini sonrası ebe + tıklanan oyuncu 4 sn durur) ---
const FREEZE_MS = 4000;
let frozenUntil = 0;
function freezeMe(ms) {
  frozenUntil = Math.max(frozenUntil, performance.now() + (ms || FREEZE_MS));
  crouchToggle = false;
}
function isFrozen() { return performance.now() < frozenUntil; }
function toggleCameraMode() {
  const order = ['topdown', 'tps', 'fps'];
  camMode = order[(order.indexOf(camMode) + 1) % order.length];
  isFirstPerson = (camMode === 'fps');
  isThirdPerson = (camMode === 'tps');
  const btn = document.getElementById('cam-btn'), ch = document.getElementById('crosshair'), hint = document.getElementById('fps-hint');
  if (isThirdPerson) {
    fpsYaw = myState.rotY; fpsPitch = -0.14; camera.fov = 58; camera.updateProjectionMatrix();
    btn.textContent = '🎥 [V] 3. Şahıs'; ch.style.display = 'block'; hint.style.display = IS_TOUCH ? 'none' : 'block';
    if (!IS_TOUCH) renderer.domElement.requestPointerLock?.();
  } else if (isFirstPerson) {
    fpsYaw = myState.rotY; fpsPitch = 0; camera.fov = 72; camera.updateProjectionMatrix();
    btn.textContent = '👁️ [V] 1. Şahıs (FPS)'; ch.style.display = 'block'; hint.style.display = IS_TOUCH ? 'none' : 'block';
    if (!IS_TOUCH) renderer.domElement.requestPointerLock?.();
  } else {
    camera.fov = 42; camera.updateProjectionMatrix();
    btn.textContent = '👁️ [V] Yukarıdan'; ch.style.display = 'none'; hint.style.display = 'none';
    if (document.pointerLockElement) document.exitPointerLock?.();
  }
}
document.getElementById('cam-btn').onclick = toggleCameraMode;
renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || !myId) return;
  if (document.getElementById('shop-modal').style.display === 'flex' || nameGuessTargetId) return;

  // Kural 7: Ebe görüşündeki birine Sol Tık yapınca isim seçme penceresi açılır
  if (gameState === 'seeking' && myState.role === 'seeker') {
    if ((isFirstPerson || isThirdPerson) && !myState.ufo && !IS_TOUCH && document.pointerLockElement !== renderer.domElement) {
      renderer.domElement.requestPointerLock?.();
      return;
    }
    const pickedId = pickVisibleTarget(e);
    if (pickedId) {
      openNameGuessModal(pickedId);
      return;
    }
  }

  if ((isFirstPerson || isThirdPerson) && !myState.ufo && !IS_TOUCH && document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock?.();
  }
});
document.addEventListener('pointerlockchange', () => {
  document.getElementById('fps-hint').style.display = ((isFirstPerson || isThirdPerson) && !myState.ufo && !IS_TOUCH && document.pointerLockElement !== renderer.domElement) ? 'block' : 'none';
});
document.addEventListener('mousemove', (e) => {
  if ((isFirstPerson || isThirdPerson) && !myState.ufo && document.pointerLockElement === renderer.domElement) {
    fpsYaw -= e.movementX * 0.0024;
    fpsPitch = Math.max(-0.62, Math.min(0.55, fpsPitch - e.movementY * 0.002));
    myState.rotY = fpsYaw;
  } else if (camMode === 'topdown' && myId && gameState === 'seeking' && myState.role === 'seeker' && !myState.car && !myState.ufo && !nameGuessTargetId) {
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
});

let ws = null, myId = null;
let myState = { x: 0, z: 8, rotY: 0, role: 'hider', hidden: false, crouched: false, spotted: false, safe: false, invis: false, slowed: false, knocked: false, knockedLeft: 0, throwCd: 0, trapCd: 0, ufo: false, car: false, carModel: 0, coins: 500 };
let carSpeed = 0, nearCar = null, activeDrivenCar = null, jumpVel = 0, jumpHeight = 0, currentSupportY = 0, heartbeatTimer = null;
let gameState = 'lobby', isNight = false, stamina = 100, isExhausted = false, spotCandidate = null;
let latestStatePlayers = [], nameGuessTargetId = null, nameGuessOptions = [], hidingTooCloseToSobe = false, lastTopDownAimAt = 0;
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const SAKLAMBAC_V2_INTEGRATED = true;
const FEATURES_V3_INTEGRATED = true;
let crouchToggle = false, localCrouchBlend = 0;
let spectateMode = 'follow', spectateTargetId = null;
const remotePlayers = new Map(), decoyMeshes = new Map(), smokeMeshes = new Map(), projMeshes = new Map(), trapMeshes = new Map();

window.usePower = (power) => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'use_power', power })); };
window.throwStone = () => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'throw_stone' })); };
window.placeTrap = () => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'place_trap' })); };
window.buyCosmetic = (item) => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'buy_cosmetic', item })); };
window.addVipCoins = () => { if (!DEV_MODE) return; if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'add_vip_coins' })); };

document.getElementById('shop-open-btn').onclick = () => { if (document.pointerLockElement) document.exitPointerLock?.(); document.getElementById('shop-modal').style.display = 'flex'; };
document.getElementById('shop-close-btn').onclick = () => document.getElementById('shop-modal').style.display = 'none';
document.getElementById('night-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'toggle_night' })); };
document.getElementById('add-bot-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'add_bot' })); };
document.getElementById('clear-bot-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'clear_bots' })); };
document.getElementById('sound-btn').onclick = toggleSound;
renderer.domElement.addEventListener('contextmenu', e => {
  e.preventDefault();
  if (!myId) return;
  if (gameState === 'seeking' && myState.role === 'seeker') window.throwStone();
  else window.usePower('slow');
});

const keys = {};
const isTypingTarget = (t) => !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
// Pencere/sekme odağı kaybolunca basılı tuşlar takılı kalmasın (Alt+Tab sonrası karakter kendi kendine yürümesin)
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) for (const k in keys) keys[k] = false; });
window.addEventListener('keydown', e => {
  // İsim/oda kutusuna yazarken oyun kısayolları (M = sessiz, 1-5 = güç, V, C, ...) tetiklenmesin
  if (isTypingTarget(e.target)) return;
  // Odaklı bir düğme varken Boşluk/Enter o düğmeyi tekrar tıklatmasın (Zıpla = Boşluk)
  if (myId && e.code === 'Space' && e.target && e.target.tagName === 'BUTTON') { e.target.blur(); e.preventDefault(); }
  else if (myId && (e.code === 'Space' || e.code.startsWith('Arrow'))) e.preventDefault();
  if (e.code === 'Escape' && isHelpOpen()) { toggleHelp(false); return; }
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

  if (e.code === 'Tab' && myId) {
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
  }
  if (e.code === 'KeyE' && spotCandidate && gameState === 'seeking' && myState.role === 'seeker') {
    openNameGuessModal(spotCandidate.id);
  }
  if ((e.code === 'KeyQ' || e.code === 'KeyX') && !e.repeat && myId && gameState === 'seeking' && myState.role === 'seeker') {
    window.throwStone();
  }
  if (e.code === 'KeyT' && !e.repeat && myId) {
    window.placeTrap();
  }
  if (e.code === 'Space' && !e.repeat && myId && !myState.car && !myState.ufo && jumpHeight <= currentSupportY + 0.08 && !isFrozen() && !myState.knocked) {
    crouchToggle = false;
    myState.crouched = false;
    jumpVel = 9.6;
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
      const _parkX = myState.x, _parkZ = myState.z, _parkRot = myState.rotY;
      parkCarAtCurrentSpot();
      ws.send(JSON.stringify({ type: 'car_exit', carIndex: _idx, x: _parkX, z: _parkZ, rotY: _parkRot }));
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
window.addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'Tab') {
    const tb = document.getElementById('tab-scoreboard');
    if (tb) tb.style.display = 'none';
  }
});

function addLog(text) {
  const el = document.createElement('div'); el.className = 'log-item'; el.textContent = text;
  const log = document.getElementById('log'); log.appendChild(el);
  if (log.children.length > 5) log.firstChild.remove();
  setTimeout(() => el.remove(), 7000);
}

function applyDayNight(night) {
  isNight = night;
  updateSkyEnvironment(night);
  scene.fog.color = new THREE.Color(night ? 0x070b14 : 0xd89c6a);
  scene.fog.density = night ? 0.015 : 0.0034;
  hemiLight.intensity = night ? 0.28 : 0.45;
  hemiLight.color.setHex(night ? 0x8096c5 : 0xffd7b0);
  hemiLight.groundColor.setHex(night ? 0x111827 : 0x4b4637);
  sunLight.intensity = night ? 0.08 : 1.45;
  sunLight.color.setHex(night ? 0x9eb7ff : 0xffb46b);
  streetLights.forEach(l => l.intensity = night ? 2.8 : 0);
  lampCones.forEach(c => c.visible = night);
  nightWindowMats.forEach(m => m.emissiveIntensity = night ? 1.35 : 0);
  document.getElementById('night-btn').textContent = night ? '☀️ Gündüz Modu' : '🌙 Gece Modu';
}

function showConnBanner(text, fatal = false) {
  let el = document.getElementById('conn-banner');
  if (!el) { el = document.createElement('div'); el.id = 'conn-banner'; document.body.appendChild(el); }
  el.textContent = text;
  el.className = fatal ? 'fatal' : '';
  el.style.display = 'block';
}
function hideConnBanner() {
  const el = document.getElementById('conn-banner');
  if (el) el.style.display = 'none';
}

document.getElementById('join-btn').onclick = () => {
  if (ws && ws.readyState <= 1) return;   // çift tıklamada ikinci (hayalet) bağlantı açılmasın
  startAmbientAudio();
  const clean = (s) => s.replace(/[<>&"'`]/g, '').trim();
  const name = clean(document.getElementById('name-input').value) || 'Oyuncu';
  const room = clean(document.getElementById('room-input').value) || '1001';
  joinParams = { type: 'join', name, room, gender: selectedGender, outfit: selectedOutfit, color: selectedColor };
  reconnectAttempts = 0;
  connectWS();
};

function connectWS() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  if (ws && ws.readyState <= 1) { try { ws.onclose = null; ws.close(); } catch {} }
  const sock = new WebSocket(`${proto}//${location.host}`);
  ws = sock;

  sock.onopen = () => {
    reconnectAttempts = 0;
    hideConnBanner();
    sock.send(JSON.stringify(joinParams));
    clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(() => {
      if (sock.readyState === WebSocket.OPEN) sock.send(JSON.stringify({ type: 'heartbeat' }));
    }, 4000);
  };
  sock.onerror = () => {};
  sock.onclose = () => {
    clearInterval(heartbeatTimer);
    if (sock !== ws || !joinParams) return;
    if (reconnectAttempts >= 8) { showConnBanner('❌ Bağlantı koptu. Lütfen sayfayı yenile.', true); return; }
    reconnectAttempts++;
    const delay = Math.min(8000, 800 * Math.pow(2, reconnectAttempts - 1));
    showConnBanner(`⚠️ Bağlantı koptu, yeniden bağlanılıyor (${reconnectAttempts}/8)…`);
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connectWS, delay);
  };

  sock.onmessage = (event) => {
    let data;
    try { data = JSON.parse(event.data); } catch (err) { return; }
    if (data.type === 'welcome') {
      myId = data.id;
      window.stopAvatarPreview?.();
      document.getElementById('join-screen').style.display = 'none';
      document.getElementById('hud').style.display = 'flex';
      document.getElementById('power-bar').style.display = 'flex';
      document.getElementById('stamina-wrap').style.display = 'block';
      document.getElementById('minimap-wrap').style.display = 'block';
      document.getElementById('room-label').textContent = data.room;
      document.body.classList.add('in-game');
    }
    if (data.type === 'system') addLog(data.text);
    // Sunucu, isim tahmininde ebeyi ve tıklanan oyuncuyu dondurur: { type:'freeze', ids:[ebeId, hedefId], ms:4000 }
    if (data.type === 'freeze' && Array.isArray(data.ids) && data.ids.includes(myId)) {
      freezeMe(data.ms);
      addLog('🧊 İsim tahmini! ' + Math.round((data.ms || FREEZE_MS) / 1000) + ' saniye hareket edemezsin.');
    }
    if (data.type === 'announce') showAnnouncement(data.title, data.sub, data.style);
    if (data.type === 'round_summary') showRoundSummary(data);
    if (data.type === 'car_park') {
      const pc = parkedCars[data.carIndex];
      if (pc) {
        pc.x = data.x; pc.z = data.z; pc.rotY = data.rotY;
        if (pc.loadedClone) { pc.loadedClone.position.set(pc.x, 0, pc.z); pc.loadedClone.rotation.y = pc.rotY; }
        if (pc.mesh) { pc.mesh.position.set(pc.x, 0, pc.z); pc.mesh.rotation.y = pc.rotY; }
        if (pc.col) { pc.col.cx = pc.x; pc.col.cz = pc.z; pc.col.angle = pc.rotY; }
        setParkedCarVisible(pc, true);
      }
      if (activeDrivenCar === pc) activeDrivenCar = null;
    }
    if (data.type === 'fx') {
      playFxSound(data.fx);
      if (data.fx === 'lightning') spawnLightning(data.x, data.z);
      if (data.fx === 'confetti') spawnBurst(data.x, data.z, 0xfbbf24, 28, 10);
      if (data.fx === 'decoy_bust') spawnBurst(data.x, data.z, 0xe84393, 24, 8);
      if (data.fx === 'slow_hit') spawnBurst(data.x, data.z, 0x38bdf8, 16, 6);
      if (data.fx === 'knockdown') { spawnBurst(data.x, data.z, 0xf59e0b, 26, 9); spawnBurst(data.x, data.z, 0xfef08a, 14, 6); }
      if (data.fx === 'trap_snap') spawnBurst(data.x, data.z, 0xef4444, 24, 8);
      if (data.fx === 'trap_place') spawnBurst(data.x, data.z, 0x94a3b8, 10, 4);
      if (data.fx === 'canak_comlek') {
        closeNameGuessModal();
        spawnBurst(0, 0, 0xef4444, 36, 12);
        spawnBurst(0, 0, 0xfacc15, 24, 9);
      }
    }

    if (data.type === 'state') handleStateMessage(data);
  };
}

function handleStateMessage(data) {
  {
      if (data.isNight !== isNight) applyDayNight(data.isNight);
      const prevGameState = gameState;
      gameState = data.state;
      document.getElementById('count-label').textContent = data.players.length;
      document.getElementById('night-btn').style.display = data.state === 'lobby' ? 'inline-block' : 'none';
      const showBotBtns = (data.state === 'lobby' || data.state === 'ended') ? 'inline-block' : 'none';
      document.getElementById('add-bot-btn').style.display = showBotBtns;
      document.getElementById('clear-bot-btn').style.display = showBotBtns;
      if (data.state === 'hiding') {
        closeRoundSummary();
        spectateTargetId = null;
        spectateMode = 'follow';
      }

      const timerEl = document.getElementById('timer'), startBtn = document.getElementById('start-btn');
      if (data.state === 'lobby') { timerEl.textContent = 'LOBİ'; startBtn.style.display = 'inline-block'; }
      else if (data.state === 'ended') { timerEl.textContent = data.winner; startBtn.style.display = 'inline-block'; }
      else {
        const me = data.players.find(pl => pl.id === myId);
        const phaseLabel = data.state === 'hiding'
          ? (me && me.role === 'seeker' ? 'SAYIYORSUN: ' : 'SAKLAN: ')
          : (me && me.role === 'seeker' ? 'ARA: ' : (me && me.safe ? 'KURTULDUN: ' : 'KALAN SÜRE: '));
        timerEl.textContent = `${phaseLabel}${data.timer}s`;
        startBtn.style.display = 'none';
      }

      latestStatePlayers = data.players || [];
      if (data.state !== 'seeking' && nameGuessTargetId) closeNameGuessModal();
      const tabEl = document.getElementById('tab-scoreboard');
      if (tabEl && tabEl.style.display === 'flex') renderTabScoreboard();
      const activeIds = new Set();
      data.players.forEach(p => {
        activeIds.add(p.id);
        if (!remotePlayers.has(p.id)) {
          remotePlayers.set(p.id, {
            id: p.id, name: p.name, meshObj: createPlayerMesh(p.name, p.color, p.gender, p.outfit),
            targetX: p.x, targetZ: p.z, targetRotY: p.rotY, moving: false
          });
          if (p.id === myId) { myState.x = p.x; myState.z = p.z; }
        }
        const e = remotePlayers.get(p.id);
        Object.assign(e, { role: p.role, isBot: Boolean(p.isBot), hidden: p.hidden, crouched: Boolean(p.crouched), spotted: p.spotted, safe: p.safe, invis: p.invis, slowed: p.slowed, knocked: Boolean(p.knocked), knockedLeft: p.knockedLeft || 0, ufo: p.ufo, car: p.car, carModel: p.carModel || 0, skin: p.skin, trail: p.trail, stats: p.stats });

        if (p.id === myId) {
          if ((myState.role !== p.role || prevGameState !== 'hiding') && data.state === 'hiding') { myState.x = p.x; myState.z = p.z; }
          const _wasDriving = myState.car;
          Object.assign(myState, { role: p.role, spotted: p.spotted, safe: p.safe, invis: p.invis, slowed: p.slowed, knocked: Boolean(p.knocked), knockedLeft: p.knockedLeft || 0, throwCd: p.throwCd || 0, trapCd: p.trapCd || 0, ufo: p.ufo, car: p.car, carModel: p.carModel || 0, coins: p.coins });
          if (_wasDriving && !p.car && activeDrivenCar) { parkCarAtCurrentSpot(); carSpeed = 0; }
          document.getElementById('coin-badge').textContent = `🪙 ${p.coins} Altın`;

          const rb = document.getElementById('role-badge');
          if (p.role === 'seeker') { rb.textContent = 'ROL: EBE (Gör & SOBE!)'; rb.style.color = '#ff5e57'; }
          else if (p.role === 'caught') { rb.textContent = 'ROL: EBELENDİN'; rb.style.color = '#94a3b8'; }
          else if (p.safe) { rb.textContent = 'ROL: SOBE YAPTIN (KURTULDUN ✅)'; rb.style.color = '#38bdf8'; }
          else { rb.textContent = 'ROL: SAKLANAN'; rb.style.color = '#38ef7d'; }

          const blind = document.getElementById('blind-overlay');
          if (data.state === 'hiding' && p.role === 'seeker') { blind.style.display = 'flex'; document.getElementById('blind-timer').textContent = data.timer; }
          else blind.style.display = 'none';
        } else {
          e.moving = Math.hypot(p.x - e.targetX, p.z - e.targetZ) > 0.05;
          e.targetX = p.x; e.targetY = Number(p.y) || 0; e.targetZ = p.z; e.targetRotY = p.rotY;
        }
      });
      for (const [id, e] of remotePlayers.entries()) {
        if (!activeIds.has(id)) { disposePlayerMesh(e.meshObj); remotePlayers.delete(id); }
      }

      const decIds = new Set();
      (data.decoys || []).forEach(d => {
        decIds.add(d.id);
        if (!decoyMeshes.has(d.id)) {
          const m = createPlayerMesh(d.name, d.color, d.gender, d.outfit);
          m.mask.visible = d.skin === 'skin_mask'; m.crown.visible = d.skin === 'skin_crown'; m.neonArmor.visible = d.skin === 'skin_neon';
          decoyMeshes.set(d.id, { id: d.id, name: d.name, meshObj: m, x: d.x, z: d.z, rotY: d.rotY, moving: d.moving });
        }
        const dm = decoyMeshes.get(d.id); dm.x = d.x; dm.z = d.z; dm.rotY = d.rotY; dm.moving = d.moving;
      });
      for (const [id, dm] of decoyMeshes.entries()) {
        if (!decIds.has(id)) { disposePlayerMesh(dm.meshObj); decoyMeshes.delete(id); }
      }

      const smkIds = new Set();
      (data.smokes || []).forEach(s => {
        smkIds.add(s.id);
        if (!smokeMeshes.has(s.id)) {
          const sm = new THREE.Mesh(new THREE.SphereGeometry(5.5, 14, 14), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.78, roughness: 1 }));
          sm.position.set(s.x, 2.2, s.z); scene.add(sm); smokeMeshes.set(s.id, sm);
        }
      });
      for (const [id, sm] of smokeMeshes.entries()) {
        if (!smkIds.has(id)) { scene.remove(sm); sm.geometry.dispose(); sm.material.dispose(); smokeMeshes.delete(id); }
      }

      const prjIds = new Set();
      (data.projectiles || []).forEach(pr => {
        prjIds.add(pr.id);
        if (!projMeshes.has(pr.id)) {
          const isStone = pr.kind === 'stone';
          const pm = isStone
            ? new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x92400e, emissiveIntensity: 0.45, roughness: 0.7 }))
            : new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          pm.userData.kind = pr.kind || 'ice';
          scene.add(pm); projMeshes.set(pr.id, pm);
        }
        const pm = projMeshes.get(pr.id);
        const arcY = pr.kind === 'stone' ? 1.2 + Math.sin(Math.min(1, Math.max(0, pr.t || 0.5)) * Math.PI) * 1.1 : 1.1;
        pm.position.set(pr.x, arcY, pr.z);
      });
      for (const [id, pm] of projMeshes.entries()) {
        if (!prjIds.has(id)) { scene.remove(pm); pm.geometry.dispose(); pm.material.dispose(); projMeshes.delete(id); }
      }

      // Başka oyuncuların sürdüğü park araçlarını gizle ve çarpışmasını kapat
      if (Array.isArray(data.takenCars)) {
        const takenSet = new Set(data.takenCars);
        parkedCars.forEach((pc, idx) => {
          if (pc === activeDrivenCar) return;
          const isTaken = takenSet.has(idx);
          if (pc.hidden !== isTaken) setParkedCarVisible(pc, !isTaken);
        });
      }

      // Pusu (Tuzak) objeleri
      const trpIds = new Set();
      (data.traps || []).forEach(tr => {
        trpIds.add(tr.id);
        if (!trapMeshes.has(tr.id)) {
          const tg = new THREE.Group();
          const col = tr.team === 'seeker' ? 0xef4444 : (tr.team === 'hider' ? 0x22c55e : 0xf59e0b);
          const baseMat = new THREE.MeshStandardMaterial({ color: 0x3f3a2c, roughness: 0.95, transparent: true, opacity: 0.85 });
          const ringMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.08, 14), baseMat);
          pad.position.y = 0.05; tg.add(pad);
          const jaw = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.18, 18), ringMat);
          jaw.rotation.x = -Math.PI / 2; jaw.position.y = 0.11; tg.add(jaw);
          tg.position.set(tr.x, 0, tr.z);
          scene.add(tg);
          trapMeshes.set(tr.id, { group: tg, mats: [baseMat, ringMat], team: tr.team, ownerId: tr.ownerId, x: tr.x, z: tr.z, armed: tr.armed });
        }
        const tm = trapMeshes.get(tr.id);
        tm.armed = tr.armed;
        tm.x = tr.x; tm.z = tr.z;
      });
      for (const [id, tm] of trapMeshes.entries()) {
        if (!trpIds.has(id)) {
          scene.remove(tm.group);
          tm.group.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); });
          trapMeshes.delete(id);
        }
      }
  }
}

document.getElementById('start-btn').onclick = () => { if (ws) ws.send(JSON.stringify({ type: 'start' })); };


function setParkedCarVisible(pc, vis) {
  if (!pc) return;
  pc.hidden = !vis;
  if (pc.col) pc.col.disabled = !vis;
  if (pc.loadedClone) pc.loadedClone.visible = vis;
  if (!pc.loadedClone && pc.mesh) pc.mesh.visible = vis;
}

function parkCarAtCurrentSpot() {
  if (!activeDrivenCar) return;
  const pc = activeDrivenCar;
  pc.x = myState.x;
  pc.z = myState.z;
  pc.rotY = myState.rotY;
  if (pc.loadedClone) {
    pc.loadedClone.position.set(pc.x, 0, pc.z);
    pc.loadedClone.rotation.y = pc.rotY;
  }
  if (pc.mesh) {
    pc.mesh.position.set(pc.x, 0, pc.z);
    pc.mesh.rotation.y = pc.rotY;
  }
  if (pc.col) {
    pc.col.cx = pc.x;
    pc.col.cz = pc.z;
    pc.col.angle = pc.rotY;
  }
  setParkedCarVisible(pc, true);
  activeDrivenCar = null;
  // Sürücü kapısından yan tarafa güvenli çıkış (araba içine sıkışmaz)
  const exitX = pc.x - Math.cos(pc.rotY) * 1.75;
  const exitZ = pc.z + Math.sin(pc.rotY) * 1.75;
  const safeExit = resolveCollisions(exitX, exitZ, 0.55, 0);
  myState.x = Math.max(-55.5, Math.min(55.5, safeExit.x));
  myState.z = Math.max(-55.5, Math.min(55.5, safeExit.z));
}


// --- KURAL 4 & 5: DUVAR ARKASI GÖRÜŞ HATTI + 110° GÖRÜŞ KONİSİ ---
function hasLineOfSight(x1, z1, x2, z2) {
  // Bina, duvar, kaya ve araç çarpışma kutularıyla 2D segment kesişimi
  for (const c of colliders) {
    if (c.disabled || c.noSight || (c.hw <= SIGHT_BLOCK_MIN && c.hd <= SIGHT_BLOCK_MIN)) continue;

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
  const yaw = (isFirstPerson || isThirdPerson) ? fpsYaw : myState.rotY;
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

  if ((isFirstPerson || isThirdPerson) && !myState.ufo) {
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
    btn.textContent = `[${i + 1}] ${h.name}`;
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
  freezeMe(FREEZE_MS);   // ebe hemen durur (hedefi sunucudan gelen 'freeze' mesajı durdurur)
  closeNameGuessModal();
  if ((isFirstPerson || isThirdPerson) && !myState.ufo && !IS_TOUCH) renderer.domElement.requestPointerLock?.();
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
    else if (r.role === 'caught') badge = r.isFirstCaught ? '<span class="badge-role" style="background:#b45309;color:#fef3c7;">🎯 İlk Ebelenen (Yeni Ebe)</span>' : '<span class="badge-role" style="background:#334155;color:#cbd5e1;">👻 Ebelendi</span>';
    tr.innerHTML =
      '<td><strong>' + esc(r.name) + '</strong></td>' +
      '<td>' + badge + '</td>' +
      '<td>' + (r.roundCatches || 0) + '</td>' +
      '<td>' + (r.roundSaved ? '✅' : '—') + '</td>' +
      '<td>' + (r.roundCanak ? '💥 ' + (Number(r.roundCanak) || 0) : '0') + '</td>' +
      '<td style="color:#fbbf24;font-weight:800;">🪙 ' + (Number(r.coins) || 0) + '</td>';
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
      '<td><strong>' + esc(p.name) + (p.id === myId ? ' (Sen)' : '') + '</strong></td>' +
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

let _specHtml = null;
function updateSpectatorBar(target) {
  const bar = document.getElementById('spectator-bar');
  if (!bar) return;
  if (gameState === 'seeking' && myState.role === 'caught') {
    let html;
    if (spectateMode === 'follow' && target) {
      const rBadge = target.role === 'seeker' ? '👑 EBE' : (target.safe ? '🏃 KURTULDU' : '🌿 SAKLANAN');
      html = '🎥 İZLENİYOR: <span>' + esc(target.name) + '</span> (' + rBadge + ') &nbsp;|&nbsp; [Q / E] Değiştir &nbsp;•&nbsp; [V] Açı &nbsp;•&nbsp; [R] Serbest Hayalet';
    } else {
      html = '👻 SERBEST HAYALET KAMERASI &nbsp;|&nbsp; [WASD] Gez &nbsp;•&nbsp; [R] Oyuncu İzlemeye Dön';
    }
    if (_specHtml !== html) { _specHtml = html; bar.innerHTML = html; }
    if (bar.style.display !== 'block') bar.style.display = 'block';
  } else {
    if (bar.style.display !== 'none') bar.style.display = 'none';
    _specHtml = null;
  }
}

let frameId = 0, _dynCarsFrame = -1, _dynCars = [];
const _losCache = new Map();
// Görüş hattı sonucu kısa süre önbelleğe alınır (her karede tüm engelleri taramak yerine ~75 ms'de bir)
function hasLineOfSightCached(key, x1, z1, x2, z2, now) {
  const c = _losCache.get(key);
  if (c && now - c.t < 75 && Math.abs(c.x1 - x1) + Math.abs(c.z1 - z1) + Math.abs(c.x2 - x2) + Math.abs(c.z2 - z2) < 0.35) return c.v;
  const v = hasLineOfSight(x1, z1, x2, z2);
  _losCache.set(key, { t: now, x1, z1, x2, z2, v });
  if (_losCache.size > 80) { for (const k of _losCache.keys()) { if (!remotePlayers.has(k) && !decoyMeshes.has(String(k).slice(1))) _losCache.delete(k); } }
  return v;
}

function getDynamicCarColliders() {
  if (_dynCarsFrame === frameId) return _dynCars;
  _dynCarsFrame = frameId;
  const list = _dynCars = [];
  const cNames = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb', 'car5.glb'];
  for (const [id, e] of remotePlayers.entries()) {
    if (id === myId || !e.car || e.ufo || !e.meshObj) continue;
    const url = ASSET_BASE + '/assets/models/' + cNames[(e.carModel || 0) % cNames.length];
    const meta = (typeof customGLBMeta !== 'undefined' && customGLBMeta[url]) || null;
    list.push({
      cx: e.meshObj.group.position.x,
      cz: e.meshObj.group.position.z,
      hw: meta ? Math.max(0.95, meta.width * 0.46) : 1.12,
      hd: meta ? Math.max(1.85, meta.length * 0.46) : 2.38,
      angle: e.meshObj.group.rotation.y,
      isCar: true,
      topY: meta ? Math.min(1.9, Math.max(1.05, meta.height * 0.9)) : 1.55,
      disabled: false
    });
  }
  return list;
}

function getSupportHeight(x, z, curY) {
  let top = 0;
  const checkSurf = (c) => {
    if (c.disabled || c.noClimb || !c.topY) return;
    const dx = x - c.cx, dz = z - c.cz, cos = Math.cos(c.angle), sin = Math.sin(c.angle);
    const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
    const pad = c.isCar ? 0.34 : 0.28;
    if (Math.abs(lx) <= c.hw + pad && Math.abs(lz) <= c.hd + pad) {
      if (curY >= c.topY - 0.55 && c.topY > top) top = c.topY;
    }
  };
  for (const c of colliders) checkSurf(c);
  if (typeof jumpSurfaces !== 'undefined') {
    for (const s of jumpSurfaces) checkSurf(s);
  }
  const dynCars = getDynamicCarColliders();
  for (const dc of dynCars) checkSurf(dc);
  return top;
}

function pushCircleOutOfOBB(nx, nz, radius, c) {
  const dx = nx - c.cx, dz = nz - c.cz, cos = Math.cos(c.angle), sin = Math.sin(c.angle);
  const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
  const clx = Math.max(-c.hw, Math.min(lx, c.hw)), clz = Math.max(-c.hd, Math.min(lz, c.hd));
  const ex = lx - clx, ez = lz - clz, dSq = ex * ex + ez * ez;
  if (dSq < radius * radius) {
    let dist = Math.sqrt(dSq);
    let plx, plz;
    if (dist < 1e-4) {
      const penX = c.hw - Math.abs(lx), penZ = c.hd - Math.abs(lz);
      if (penX < penZ) { plx = (lx >= 0 ? 1 : -1) * (penX + radius); plz = 0; }
      else { plx = 0; plz = (lz >= 0 ? 1 : -1) * (penZ + radius); }
    } else {
      const push = radius - dist;
      plx = (ex / dist) * push;
      plz = (ez / dist) * push;
    }
    return { x: nx + plx * cos + plz * sin, z: nz - plx * sin + plz * cos };
  }
  return { x: nx, z: nz };
}

function resolveCollisions(x, z, radius = 0.55, playerY = 0) {
  let nx = x, nz = z;
  const dynCars = getDynamicCarColliders();
  for (let pass = 0; pass < 2; pass++) {
    for (const c of colliders) {
      if (c.disabled) continue;
      if (!c.noClimb && c.topY && playerY >= c.topY - 0.48) continue;
      const r = pushCircleOutOfOBB(nx, nz, radius, c);
      nx = r.x; nz = r.z;
    }
    for (const dc of dynCars) {
      if (playerY >= dc.topY - 0.48) continue;
      const r = pushCircleOutOfOBB(nx, nz, radius, dc);
      nx = r.x; nz = r.z;
    }
  }
  return { x: nx, z: nz };
}

// Çok noktalı araç çarpışma çözücü (ön tampon + gövde + arka tampon) -> araçlar birbirinin içinden geçemez!
function resolveCarCollisions(x, z, rotY, carModel = 0) {
  const cNames = ['car.glb', 'car2.glb', 'car3.glb', 'car4.glb', 'car5.glb'];
  const url = ASSET_BASE + '/assets/models/' + cNames[(carModel || 0) % cNames.length];
  const meta = (typeof customGLBMeta !== 'undefined' && customGLBMeta[url]) || null;
  const halfWid = meta ? Math.max(0.92, Math.min(1.18, meta.width * 0.45)) : 1.02;
  const bumperOff = meta ? Math.max(1.15, Math.min(1.65, meta.length * 0.30)) : 1.32;

  const dynCars = getDynamicCarColliders();
  const s = Math.sin(rotY), cs = Math.cos(rotY);
  const offsets = [bumperOff, 0, -bumperOff];
  let nx = x, nz = z;

  for (let pass = 0; pass < 3; pass++) {
    for (const off of offsets) {
      let px = nx + s * off, pz = nz + cs * off;
      const rad = off === 0 ? halfWid + 0.05 : halfWid;
      for (const c of colliders) {
        if (c.disabled) continue;
        const r = pushCircleOutOfOBB(px, pz, rad, c);
        nx += (r.x - px); nz += (r.z - pz);
        px = r.x; pz = r.z;
      }
      for (const dc of dynCars) {
        const r = pushCircleOutOfOBB(px, pz, rad, dc);
        nx += (r.x - px); nz += (r.z - pz);
        px = r.x; pz = r.z;
      }
    }
  }
  return { x: nx, z: nz };
}

// 3. Şahıs kamerasının duvar/bina içine girmesini önler
function clipCameraToWalls(ox, oz, tx, tz) {
  let bestT = 1.0;
  for (const c of colliders) {
    if (c.disabled || c.noSight) continue;
    if (!c.noClimb && c.topY && c.topY < 2.2) continue;
    const cos = Math.cos(c.angle), sin = Math.sin(c.angle);
    const lx1 = (ox - c.cx) * cos - (oz - c.cz) * sin;
    const lz1 = (ox - c.cx) * sin + (oz - c.cz) * cos;
    const lx2 = (tx - c.cx) * cos - (tz - c.cz) * sin;
    const lz2 = (tx - c.cx) * sin + (tz - c.cz) * cos;
    let tmin = 0.02, tmax = 1.0;
    const dx = lx2 - lx1, dz = lz2 - lz1;
    const hw = c.hw + 0.35, hd = c.hd + 0.35;
    if (Math.abs(dx) < 1e-6) { if (lx1 < -hw || lx1 > hw) continue; }
    else {
      let t1 = (-hw - lx1) / dx, t2 = (hw - lx1) / dx;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (Math.abs(dz) < 1e-6) { if (lz1 < -hd || lz1 > hd) continue; }
    else {
      let t1 = (-hd - lz1) / dz, t2 = (hd - lz1) / dz;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (tmin < bestT) bestT = tmin;
  }
  const safeT = Math.max(0.24, bestT - 0.06);
  return { x: ox + (tx - ox) * safeT, z: oz + (tz - oz) * safeT };
}

window.addEventListener('pagehide', () => {
  try {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'leave' }));
    }
  } catch {}
});

const mapCanvas = document.getElementById('minimap'), mapCtx = mapCanvas.getContext('2d');
const _miniBg = { day: null, night: null };
function buildMinimapBg(night, S) {
  const MAP_HALF = 60, toM = v => ((v + MAP_HALF) / (MAP_HALF * 2)) * S, sc = S / (MAP_HALF * 2);
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = night ? '#13261b' : '#38703b'; g.fillRect(0, 0, S, S);
  g.fillStyle = '#475569';
  mapRoads.forEach(r => { g.save(); g.translate(toM(r.cx), toM(r.cz)); g.rotate(-r.angle); g.fillRect((-r.w/2)*sc, (-r.l/2)*sc, r.w*sc, r.l*sc); g.restore(); });
  g.fillStyle = '#ffd700'; g.beginPath(); g.arc(S/2, S/2, 5.2*sc, 0, Math.PI*2); g.fill();
  mapHouses.forEach(h => { g.save(); g.translate(toM(h.cx), toM(h.cz)); g.rotate(-h.angle); g.fillStyle = '#' + h.color.toString(16).padStart(6,'0'); g.fillRect((-h.w/2)*sc, (-h.d/2)*sc, h.w*sc, h.d*sc); g.restore(); });
  return c;
}
function drawMinimap(now) {
  const MAP_HALF = 60, S = mapCanvas.width, toM = v => ((v + MAP_HALF) / (MAP_HALF * 2)) * S;
  const bgKey = isNight ? 'night' : 'day';
  if (!_miniBg[bgKey] || _miniBg[bgKey].width !== S) _miniBg[bgKey] = buildMinimapBg(isNight, S);
  mapCtx.drawImage(_miniBg[bgKey], 0, 0);

  for (const [id, e] of remotePlayers.entries()) {
    if (id === myId) continue;
    if (e.invis && myState.role === 'seeker') continue;
    const px = e.meshObj.group.position.x, pz = e.meshObj.group.position.z;
    const dist = Math.hypot(px - myState.x, pz - myState.z);
    let show = (gameState === 'lobby' || gameState === 'ended' || myState.role === 'caught' || e.spotted || e.ufo);
    if (myState.role === 'hider' && (e.role === 'hider' || (e.role === 'seeker' && dist < 35))) show = true;
    if (myState.role === 'seeker' && e.role === 'hider' && (myState.ufo ? dist < 35 : e.meshObj.group.visible)) show = true;
    if (!show) continue;
    mapCtx.fillStyle = e.ufo ? '#00f5d4' : (e.role === 'seeker' ? '#ff3f34' : (e.spotted ? '#ffd700' : '#38ef7d'));
    mapCtx.beginPath(); mapCtx.arc(toM(px), toM(pz), e.ufo ? 5 : 3.6, 0, Math.PI*2); mapCtx.fill();
  }
  for (const tm of trapMeshes.values()) {
    if (!tm.armed) continue;
    const isFriendly = (tm.team === 'seeker' && myState.role === 'seeker') || (tm.team === 'hider' && myState.role === 'hider') || myState.role === 'caught';
    if (!isFriendly && tm.team !== 'map') continue;
    mapCtx.fillStyle = tm.team === 'map' ? 'rgba(245,158,11,0.55)' : (tm.team === 'seeker' ? '#ef4444' : '#22c55e');
    mapCtx.beginPath(); mapCtx.arc(toM(tm.x), toM(tm.z), 2.5, 0, Math.PI * 2); mapCtx.fill();
  }
  if (myId) {
    const mx = toM(myState.x), mz = toM(myState.z);
    mapCtx.save(); mapCtx.translate(mx, mz); mapCtx.rotate(-myState.rotY + Math.PI);
    mapCtx.fillStyle = '#ffffff'; mapCtx.beginPath(); mapCtx.moveTo(0,-6); mapCtx.lineTo(4,4.5); mapCtx.lineTo(0,2); mapCtx.lineTo(-4,4.5); mapCtx.closePath(); mapCtx.fill(); mapCtx.restore();
  }
}



// --- YARDIM PENCERESİ, KALİTE DÜĞMESİ, GELİŞTİRİCİ MODU ---
function isHelpOpen() { const el = document.getElementById('help-modal'); return !!el && el.style.display === 'flex'; }
function toggleHelp(force) {
  const el = document.getElementById('help-modal');
  if (!el) return;
  const open = typeof force === 'boolean' ? force : !isHelpOpen();
  if (open && document.pointerLockElement) document.exitPointerLock?.();
  el.style.display = open ? 'flex' : 'none';
}
document.getElementById('help-btn').onclick = () => toggleHelp();
document.getElementById('help-close-btn').onclick = () => toggleHelp(false);
document.getElementById('quality-btn').onclick = () => applyQuality(qualityLevel === 'high' ? 'low' : 'high');
if (DEV_MODE) { const devItem = document.getElementById('dev-coins-item'); if (devItem) devItem.style.display = 'block'; }
