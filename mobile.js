// --- MOBİL UYUMLULUK KATMANI ---
// Mevcut oyun dosyalarını değiştirmez; yalnızca dokunmatik cihazlarda çalışır.
// touch.js'den SONRA, main.js'den ÖNCE yüklenmelidir.
(function initMobileLayer() {
  if (!IS_TOUCH) return;
  document.body.classList.add('touch');

  // 1) Mobilde varsayılan kalite "Düşük" (kullanıcı daha önce seçtiyse dokunulmaz)
  try { if (localStorage.getItem('saklambac_quality') === null) localStorage.setItem('saklambac_quality', 'low'); } catch (e) {}

  // 2) Uzun basınca açılan menü: canvas'taki contextmenu = BUZ SİLAHI (30 altın) kazara tetiklenirdi
  document.addEventListener('contextmenu', (e) => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    e.preventDefault(); e.stopPropagation();
  }, true);

  // 3) Pinch-zoom (iOS) engeli
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault()));

  // 4) iOS/Android ses: ilk dokunuşlarda AudioContext'i uyandır
  const resumeAudio = () => { try { if (typeof audioCtx !== 'undefined' && audioCtx && audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) {} };
  ['touchend', 'pointerdown', 'click'].forEach(ev => document.addEventListener(ev, resumeAudio, { passive: true }));

  // 5) Girişte: tam ekran + yatay kilit + ekran uyumasın
  let wakeLock = null;
  const keepAwake = async () => { try { if (navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {} };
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

  // 6) Arka plandan dönünce: sesi/kilidi geri getir, bağlantı koptuysa yeniden bağlan
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    resumeAudio(); keepAwake();
    try {
      if (joinParams && myId && (!ws || ws.readyState >= 2)) {
        reconnectAttempts = 0; clearTimeout(reconnectTimer); connectWS();
      }
    } catch (e) {}
  });

  // 7) Ekran döndürülünce canvas'ı yeniden boyutlandır
  const fireResize = () => setTimeout(() => window.dispatchEvent(new Event('resize')), 250);
  window.addEventListener('orientationchange', fireResize);
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', fireResize);

  // 8) Ebelenen oyuncuya özel izleme düğmeleri (Q / R) yalnızca ebelenince görünsün
  setInterval(() => {
    document.body.classList.toggle('is-caught', myState.role === 'caught' && gameState === 'seeking');
  }, 250);

  // 9) Dikey tutuşta "yatay çevir" önerisi (dokununca kapanır)
  const hint = document.createElement('div');
  hint.id = 'rotate-hint';
  hint.textContent = '📱 Daha rahat oynamak için telefonu yatay çevir';
  hint.addEventListener('click', () => hint.classList.add('dismissed'));
  document.body.appendChild(hint);

  // 10) Ekrandaki klavye ipuçlarını dokunmatik karşılıklarıyla değiştir
  const REPLACEMENTS = [
    [/\[SOL TIK \/ E\]/g, '[SEÇ düğmesi / dokun]'],
    [/\[G\] TUŞUNA BAS!/g, "'ARAÇ' DÜĞMESİNE BAS!"],
    [/\[W\/S veya ↑\/↓\] Gaz-Fren \| \[A\/D veya ←\/→\] Direksiyon \| \[H\] Korna \| \[G\] İn/g, "Joystick: gaz & direksiyon | 'ARAÇ' düğmesi: in"],
    [/\[C \/ Ctrl\] Kalk/g, "'EĞİL' düğmesiyle kalk"],
    [/\[Q \/ E\] Değiştir/g, '[◀ İZLE / SEÇ] Değiştir'],
    [/\[V\] Açı/g, '[KAMERA] Açı'],
    [/\[R\] Serbest Hayalet/g, '[HAYALET] Serbest kamera'],
    [/\[R\] Oyuncu İzlemeye Dön/g, '[HAYALET] Oyuncu izlemeye dön'],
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
  // ================= MOBİL KALİTE KADEMELERİ + OTOMATİK ÇÖZÜNÜRLÜK =================
  // Hızlı / Dengeli / Güzel. Kalite düğmesi bu üç kademeyi döndürür (varsayılan: Dengeli).
  const DPR = window.devicePixelRatio || 1;
  const TIERS = {
    fast:     { label: 'Hızlı',   shadow: 0,    every: 0, normal: false, grass: 400,  max: 0.8,                   start: 0.8 },
    balanced: { label: 'Dengeli', shadow: 1024, every: 3, normal: false, grass: 1000, max: 1.0,                   start: 1.0 },
    pretty:   { label: 'Güzel',   shadow: 1024, every: 2, normal: true,  grass: 2200, max: Math.min(1.25, DPR),   start: 1.0 }
  };
  const ORDER = ['fast', 'balanced', 'pretty'];
  let tier = 'balanced';
  try { const t = localStorage.getItem('saklambac_mtier'); if (TIERS[t]) tier = t; } catch (e) {}

  let ratio = 1, maxRatio = 1, shadowEvery = 0, shadowCount = 0, lastDown = 0, normalOn = false;
  const MIN_RATIO = 0.65;
  const setRatio = (r) => {
    ratio = Math.max(MIN_RATIO, Math.min(maxRatio, +r.toFixed(2)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  // Sokak lambası PointLight'ları gündüz 0 parlaklıkta bile her piksel için hesaplanır -> sahneden çıkar
  try { streetLights.forEach(l => scene.remove(l)); } catch (e) {}

  // Normal/roughness haritaları: kademeye göre kapat/aç (orijinaller saklanır)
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
  const applyTier = (name) => {
    tier = name; const T = TIERS[name];
    try { localStorage.setItem('saklambac_mtier', name); } catch (e) {}
    // Gölge: ışığın castShadow'unu aç/kapat (materyaller otomatik yeniden derlenir)
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;   // gölge haritasını her karede değil, N karede bir yenile
    sunLight.castShadow = T.shadow > 0;
    if (T.shadow && sunLight.shadow.mapSize.width !== T.shadow) {
      sunLight.shadow.mapSize.set(T.shadow, T.shadow);
      if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
    }
    shadowEvery = T.every; renderer.shadowMap.needsUpdate = true;
    normalOn = T.normal; applyMaps();
    try { if (grassInst) grassInst.count = Math.min(grassTotal, T.grass); } catch (e) {}
    maxRatio = T.max; setRatio(T.start);
    if (tierBtn) tierBtn.textContent = '🎨 Kalite: ' + T.label;
  };
  if (tierBtn) tierBtn.onclick = () => applyTier(ORDER[(ORDER.indexOf(tier) + 1) % ORDER.length]);
  // main.js sonda applyQuality çağırır; ondan SONRA kendi kadememizi uygula
  document.addEventListener('DOMContentLoaded', () => applyTier(tier));
  setInterval(applyMaps, 5000);   // sonradan yüklenen modeller / yeni oyuncular için

  // Minimap'i saniyede ~5 kez çiz (normalde ~15)
  let _lm = 0;
  try { Object.defineProperty(window, '_lastMini', { get: () => _lm + 134, set: v => { _lm = v; }, configurable: true }); } catch (e) {}

  // Otomatik çözünürlük: yavaşlarsa düşür, rahatsa kademeye kadar geri yükselt
  const fpsEl = new URLSearchParams(location.search).get('fps') === '1' ? document.createElement('div') : null;
  if (fpsEl) {
    fpsEl.style.cssText = 'position:fixed;left:50%;top:2px;transform:translateX(-50%);z-index:99;background:rgba(0,0,0,.65);color:#38ef7d;font:700 11px monospace;padding:2px 8px;border-radius:6px;pointer-events:none;';
    document.body.appendChild(fpsEl);
  }
  let frames = 0, t0 = performance.now();
  (function tick(now) {
    requestAnimationFrame(tick);
    if (shadowEvery && (++shadowCount % shadowEvery === 0)) renderer.shadowMap.needsUpdate = true;
    frames++;
    if (now - t0 < 2000) return;
    const fps = frames * 1000 / (now - t0);
    frames = 0; t0 = now;
    if (myId) {
      if (fps < 38 && ratio > MIN_RATIO) { setRatio(ratio - 0.1); lastDown = now; }
      else if (fps >= 55 && ratio < maxRatio && now - lastDown > 12000) setRatio(ratio + 0.05);
    }
    if (fpsEl) fpsEl.textContent = Math.round(fps) + ' FPS • ' + TIERS[tier].label + ' • ölçek ' + ratio.toFixed(2);
  })(performance.now());
})();
