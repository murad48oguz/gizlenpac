// --- SÜPER OYUNCU DOSTU MOBİL KATMANI + KUTU MENÜLER + PERFORMANS ---
(function initMobileLayer() {
  if (!IS_TOUCH) return;
  document.body.classList.add('touch');

  try { if (localStorage.getItem('saklambac_quality') === null) localStorage.setItem('saklambac_quality', 'high'); } catch (e) {}

  document.addEventListener('contextmenu', (e) => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    e.preventDefault(); e.stopPropagation();
  }, true);

  ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault()));

  const resumeAudio = () => { try { if (typeof audioCtx !== 'undefined' && audioCtx && audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) {} };
  ['touchend', 'pointerdown', 'click'].forEach(ev => document.addEventListener(ev, resumeAudio, { passive: true }));

  let wakeLock = null;
  const keepAwake = async () => {
    try {
      if (!navigator.wakeLock || (wakeLock && !wakeLock.released)) return;   // zaten aktifse tekrar isteme
      wakeLock = await navigator.wakeLock.request('screen');
    } catch (e) {}
  };
  const goFullscreenLandscape = () => {
    try {
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        const p = req.call(el);
        if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
      }
    } catch (e) {}
  };
  const joinBtn = document.getElementById('join-btn');
  if (joinBtn) joinBtn.addEventListener('click', () => { goFullscreenLandscape(); keepAwake(); });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    resumeAudio(); keepAwake();
    try {
      if (joinParams && myId && (!ws || ws.readyState >= 2)) {
        reconnectAttempts = 0; clearTimeout(reconnectTimer); connectWS();
      }
    } catch (e) {}
  });

  const fireResize = () => setTimeout(() => window.dispatchEvent(new Event('resize')), 250);
  window.addEventListener('orientationchange', fireResize);
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', fireResize);

  // ================= 1) ARAÇLARI 2 KUTUDA TOPLA (🧰 Menü + 🎒 Güçler) =================
  const toolsDrawer = document.createElement('div');
  toolsDrawer.id = 'm-tools-drawer';
  document.body.appendChild(toolsDrawer);

  const rightPanel = document.querySelector('#hud > .panel:last-child');
  const camBtn = document.getElementById('cam-btn');
  const menuBtn = document.createElement('button');
  menuBtn.id = 'm-menu-btn';
  menuBtn.className = 'btn btn-dark';
  menuBtn.textContent = '🧰 Menü';

  if (rightPanel) {
    const oldRow = rightPanel.querySelector('.row');
    if (camBtn) rightPanel.appendChild(camBtn);
    rightPanel.appendChild(menuBtn);
    if (oldRow) oldRow.style.display = 'none';
  }

  ['shop-open-btn', 'sound-btn', 'quality-btn', 'night-btn', 'add-bot-btn', 'clear-bot-btn', 'help-btn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) toolsDrawer.appendChild(el);
  });

  const scoreBtn = document.createElement('button');
  scoreBtn.className = 'btn btn-dark';
  scoreBtn.textContent = '📊 Skor';
  scoreBtn.onclick = () => {
    closeAllMobileBoxes();
    if (typeof renderTabScoreboard === 'function') renderTabScoreboard();
    const tb = document.getElementById('tab-scoreboard');
    if (tb) tb.style.display = 'flex';
  };
  toolsDrawer.appendChild(scoreBtn);

  const mapBtn = document.createElement('button');
  mapBtn.className = 'btn btn-dark';
  mapBtn.textContent = '🗺️ Harita: Açık';
  mapBtn.onclick = () => {
    const hidden = document.body.classList.toggle('m-hide-map');
    mapBtn.textContent = hidden ? '🗺️ Harita: Kapalı' : '🗺️ Harita: Açık';
  };
  toolsDrawer.appendChild(mapBtn);

  const tabBoard = document.getElementById('tab-scoreboard');
  if (tabBoard) tabBoard.addEventListener('click', () => { tabBoard.style.display = 'none'; });

  const shortenCamLabel = () => {
    if (!camBtn) return;
    const want = camMode === 'fps' ? '👁️ FPS' : (camMode === 'tps' ? '🎥 3.Şahıs' : (myState.car ? '🎥 Takip' : '👁️ Üst'));
    if (camBtn.textContent !== want) camBtn.textContent = want;
  };
  if (camBtn) {
    shortenCamLabel();
    new MutationObserver(shortenCamLabel).observe(camBtn, { childList: true, characterData: true, subtree: true });
  }

  const powerBar = document.getElementById('power-bar');
  const powerToggleBtn = document.getElementById('m-btn-powers');

  function closeAllMobileBoxes() {
    toolsDrawer.classList.remove('m-open');
    if (powerBar) powerBar.classList.remove('m-open');
    if (powerToggleBtn) powerToggleBtn.classList.remove('active');
  }

  menuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = !toolsDrawer.classList.contains('m-open');
    closeAllMobileBoxes();
    if (willOpen) toolsDrawer.classList.add('m-open');
  });

  if (powerToggleBtn && powerBar) {
    powerToggleBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const willOpen = !powerBar.classList.contains('m-open');
      closeAllMobileBoxes();
      if (willOpen) {
        powerBar.classList.add('m-open');
        powerToggleBtn.classList.add('active');
      }
    });
    powerBar.addEventListener('click', () => { setTimeout(closeAllMobileBoxes, 40); });
  }

  ['shop-open-btn', 'help-btn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => closeAllMobileBoxes());
  });

  renderer.domElement.addEventListener('pointerdown', () => closeAllMobileBoxes(), { passive: true });

  // ================= 2) BAĞLAMSAL BUTON & SÜRÜŞ DURUMLARI =================
  const carBtn = document.getElementById('m-btn-car');
  const throwBtn = document.getElementById('m-btn-throw');
  const trapBtn = document.getElementById('m-btn-trap');
  const joyHint = document.getElementById('joy-hint');

  setInterval(() => {
    const b = document.body.classList;
    const isCaught = myState.role === 'caught' && gameState === 'seeking';
    const isSeeker = myState.role === 'seeker' && gameState === 'seeking';
    const isHider = myState.role === 'hider' && (gameState === 'hiding' || gameState === 'seeking') && !myState.safe;

    b.toggle('is-caught', isCaught);
    b.toggle('m-seeker', isSeeker);
    b.toggle('m-hider', isHider);
    b.toggle('m-can-spot', isSeeker && Boolean(spotCandidate));
    b.toggle('m-near-car', Boolean(nearCar) && !myState.car && !myState.ufo && !isCaught);
    b.toggle('m-in-car', Boolean(myState.car));
    b.toggle('m-crouched', Boolean(myState.crouched));

    if (!myState.car && window.touchCar) {
      window.touchCar.gas = false;
      window.touchCar.brake = false;
    }

    const hintTxt = myState.car ? '◀ DİREKSİYON ▶' : '⚡ KOŞ';
    if (joyHint && joyHint.textContent !== hintTxt) joyHint.textContent = hintTxt;
    const carTxt = myState.car ? '🚗 İn' : '🚗 Bin';
    if (carBtn && carBtn.textContent !== carTxt) carBtn.textContent = carTxt;
    const throwHtml = myState.throwCd > 0 ? '🪨<small>' + myState.throwCd + 's</small>' : '🪨<small>At</small>';
    if (throwBtn && throwBtn._h !== throwHtml) { throwBtn._h = throwHtml; throwBtn.innerHTML = throwHtml; }
    const trapHtml = myState.trapCd > 0 ? '🪤<small>' + myState.trapCd + 's</small>' : '🪤<small>Pusu</small>';
    if (trapBtn && trapBtn._h !== trapHtml) { trapBtn._h = trapHtml; trapBtn.innerHTML = trapHtml; }
    shortenCamLabel();
  }, 120);

  // Dikey tutuş önerisi (4 sn sonra kendiliğinden veya dokununca kapanır)
  const hint = document.createElement('div');
  hint.id = 'rotate-hint';
  hint.textContent = '📱 İpucu: Yatay modda daha geniş görüş alanı!';
  hint.addEventListener('click', () => hint.classList.add('dismissed'));
  document.body.appendChild(hint);
  setTimeout(() => hint.classList.add('dismissed'), 5500);

  // Klavye ipuçlarını mobil metinlere çevir
  const REPLACEMENTS = [
    [/\[SOL TIK \/ E\]/g, '[👀 SEÇ / dokun]'],
    [/\[G\] TUŞUNA BAS!/g, "'🚗 Bin' bas | ⬆️ Üstüne zıpla"],
    [/\[W\/S veya ↑\/↓\] Gaz-Fren \| \[A\/D veya ←\/→\] Direksiyon \| \[H\] Korna \| \[G\] İn/g, "Sol: Direksiyon • Sağ: ⛽ Gaz / 🛑 Geri • 🚗 İn"],
    [/\[C \/ Ctrl\] Kalk/g, "'🦆 Eğil' ile kalk"],
    [/\[Q \/ E\] Değiştir/g, '[◀ / ▶ İzle] Değiştir'],
    [/\[V\] Açı/g, '[👁️] Açı'],
    [/\[R\] Serbest Hayalet/g, '[👻 Hayalet] Serbest'],
    [/\[R\] Oyuncu İzlemeye Dön/g, '[👻 Hayalet] İzlemeye dön'],
    [/\[WASD\] Gez/g, '[Joystick] Gez']
  ];
  const rewrite = (root) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      let t = n.nodeValue, o = t;
      for (const [re, to] of REPLACEMENTS) t = t.replace(re, to);
      if (t !== o) n.nodeValue = t;
    }
  };
  ['action-banner', 'spectator-bar'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    new MutationObserver(() => rewrite(el)).observe(el, { childList: true, characterData: true, subtree: true });
  });

  // ================= 3) MOBİL KALİTE KADEMELERİ + OTOMATİK ÇÖZÜNÜRLÜK =================
  const DPR = window.devicePixelRatio || 1;
  const PC_RATIO = Math.min(1.5, DPR);
  const TIERS = {
    pc:       { label: 'PC Kalitesi', shadow: 2048, every: 1, normal: true,  grass: Infinity, lights: true,  mini: 66,  max: PC_RATIO, start: PC_RATIO },
    balanced: { label: 'Dengeli',     shadow: 1024, every: 3, normal: false, grass: 1000,     lights: false, mini: 200, max: 1.0,      start: 1.0 },
    fast:     { label: 'Hızlı',       shadow: 0,    every: 0, normal: false, grass: 400,      lights: false, mini: 200, max: 0.8,      start: 0.8 }
  };
  const ORDER = ['pc', 'balanced', 'fast'];
  const TIER_KEY = 'saklambac_mtier2';
  let tier = 'pc';
  try { const t = localStorage.getItem(TIER_KEY); if (TIERS[t]) tier = t; } catch (e) {}

  let ratio = 1, maxRatio = 1, shadowEvery = 0, shadowCount = 0, lastDown = 0, normalOn = true, lightsOn = true, miniOffset = 0, slowStreak = 0;
  const MIN_RATIO = 0.7;
  const setRatio = (r) => {
    ratio = Math.max(MIN_RATIO, Math.min(maxRatio, +r.toFixed(2)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  const refreshMaterials = () => {
    scene.traverse(o => {
      if (!o.material) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m) m.needsUpdate = true; });
    });
  };
  const setLights = (on) => {
    if (on === lightsOn) return;
    lightsOn = on;
    try { streetLights.forEach(l => on ? scene.add(l) : scene.remove(l)); } catch (e) {}
    refreshMaterials();
  };
  const applyMaps = () => {
    scene.traverse(o => {
      if (!o.isMesh && !o.isSkinnedMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
        if (!m) return;
        const u = m.userData;
        if (u._n === undefined) { u._n = m.normalMap || null; u._r = m.roughnessMap || null; }
        const wantN = normalOn ? u._n : null, wantR = normalOn ? u._r : null;
        if (m.normalMap !== wantN || m.roughnessMap !== wantR) { m.normalMap = wantN; m.roughnessMap = wantR; m.needsUpdate = true; }
      });
    });
  };

  const tierBtn = document.getElementById('quality-btn');
  const applyTier = (name, save = true) => {
    tier = name; const T = TIERS[name];
    if (save) { try { localStorage.setItem(TIER_KEY, name); } catch (e) {} }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = T.every <= 1;
    sunLight.castShadow = T.shadow > 0;
    if (T.shadow && sunLight.shadow.mapSize.width !== T.shadow) {
      sunLight.shadow.mapSize.set(T.shadow, T.shadow);
      if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
    }
    shadowEvery = T.every > 1 ? T.every : 0; renderer.shadowMap.needsUpdate = true;
    normalOn = T.normal; applyMaps();
    setLights(T.lights);
    try { if (grassInst) grassInst.count = Math.min(grassTotal, T.grass); } catch (e) {}
    miniOffset = T.mini - 66;
    maxRatio = T.max; setRatio(T.start);
    slowStreak = 0;
    if (tierBtn) tierBtn.textContent = '🎨 ' + T.label;
  };
  if (tierBtn) tierBtn.onclick = () => applyTier(ORDER[(ORDER.indexOf(tier) + 1) % ORDER.length]);
  document.addEventListener('DOMContentLoaded', () => applyTier(tier));
  setTimeout(() => { try { if (grassInst) grassInst.count = Math.min(grassTotal, TIERS[tier].grass); } catch (e) {} }, 4000);
  setInterval(() => { if (!normalOn && !document.hidden) applyMaps(); }, 8000);

  let _lm = 0;
  try { Object.defineProperty(window, '_lastMini', { get: () => _lm + miniOffset, set: v => { _lm = v; }, configurable: true }); } catch (e) {}

  const fpsEl = new URLSearchParams(location.search).get('fps') === '1' ? document.createElement('div') : null;
  if (fpsEl) {
    fpsEl.style.cssText = 'position:fixed;left:50%;top:2px;transform:translateX(-50%);z-index:99;background:rgba(0,0,0,.65);color:#38ef7d;font:700 11px monospace;padding:2px 8px;border-radius:6px;pointer-events:none;';
    document.body.appendChild(fpsEl);
  }
  let frames = 0, t0 = performance.now();
  (function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden) { t0 = performance.now(); frames = 0; return; }
    if (shadowEvery && (++shadowCount % shadowEvery === 0)) renderer.shadowMap.needsUpdate = true;
    frames++;
    if (now - t0 < 2000) return;
    const span = now - t0, fps = frames * 1000 / span;
    frames = 0; t0 = now;
    if (span > 6000) return;
    if (myId) {
      if (fps < 38 && ratio > MIN_RATIO) { setRatio(ratio - 0.1); lastDown = now; slowStreak = 0; }
      else if (fps < 30 && ratio <= MIN_RATIO) {
        if (++slowStreak >= 3 && tier !== 'fast') applyTier(ORDER[ORDER.indexOf(tier) + 1], false);
      } else {
        slowStreak = 0;
        if (fps >= 55 && ratio < maxRatio && now - lastDown > 12000) setRatio(ratio + 0.05);
      }
    }
    if (fpsEl) fpsEl.textContent = Math.round(fps) + ' FPS • ' + TIERS[tier].label + ' • ' + ratio.toFixed(2);
  })(performance.now());
})();
