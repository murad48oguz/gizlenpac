const fs = require('fs');

if (!fs.existsSync('public/game.js') || !fs.existsSync('public/index.html')) {
  console.error('❌ HATA: saklambac-3d klasöründe değilsin! Önce "cd saklambac-3d" yaz.');
  process.exit(1);
}

let game = fs.readFileSync('public/game.js', 'utf8');

// 1. Üst sayaç (ARA -> KURTULDUN / KALAN SÜRE)
if (!game.includes("KURTULDUN: ")) {
  const timerRe = /else\s*\{\s*timerEl\.textContent\s*=\s*`\$\{data\.state === 'hiding' \? 'SAKLAN: ' : 'ARA: '\}\$\{data\.timer\}s`;\s*startBtn\.style\.display = 'none';\s*\}/;
  if (!timerRe.test(game)) {
    console.error('❌ HATA: timerEl satırı bulunamadı!');
    process.exit(1);
  }
  game = game.replace(timerRe, `else {
        const me = data.players.find(pl => pl.id === myId);
        const phaseLabel = data.state === 'hiding'
          ? (me && me.role === 'seeker' ? 'SAYIYORSUN: ' : 'SAKLAN: ')
          : (me && me.role === 'seeker' ? 'ARA: ' : (me && me.safe ? 'KURTULDUN: ' : 'KALAN SÜRE: '));
        timerEl.textContent = \`\${phaseLabel}\${data.timer}s\`;
        startBtn.style.display = 'none';
      }`);
}

// 2. Rol rozeti (ROL: SAKLANAN -> ROL: SOBE YAPTIN (KURTULDUN ✅))
if (!game.includes("ROL: SOBE YAPTIN")) {
  const roleRe = /else\s*\{\s*rb\.textContent = 'ROL: SAKLANAN';\s*rb\.style\.color = '#38ef7d';\s*\}/;
  if (!roleRe.test(game)) {
    console.error('❌ HATA: role-badge satırı bulunamadı!');
    process.exit(1);
  }
  game = game.replace(
    roleRe,
    `else if (p.safe) { rb.textContent = 'ROL: SOBE YAPTIN (KURTULDUN ✅)'; rb.style.color = '#38bdf8'; }
          else { rb.textContent = 'ROL: SAKLANAN'; rb.style.color = '#38ef7d'; }`
  );
}

// 3. Sobe yaptıktan sonra net bilgi bandı
if (!game.includes("SOBE YAPTIN VE KURTULDUN")) {
  const anchor = "} else if (myState.slowed) {";
  if (game.includes(anchor)) {
    game = game.replace(
      anchor,
      `} else if (myState.safe && myState.role === 'hider' && gameState === 'seeking') {
    banner.style.display = 'block'; banner.style.background = '#0284c7'; banner.style.color = '#fff';
    banner.textContent = '✅ SOBE YAPTIN VE KURTULDUN! Diğer saklananlar bekleniyor...';
  } ` + anchor
    );
  }
}

fs.writeFileSync('public/game.js', game);

// 4. Tarayıcı önbelleğini zorla sıfırla
let html = fs.readFileSync('public/index.html', 'utf8');
html = html.replace(/<script src="game\.js(\?v=[^"]*)?"><\/script>/, '<script src="game.js?v=hud2"></script>');
fs.writeFileSync('public/index.html', html);

console.log('✅ Etiketler güncellendi ve önbellek sıfırlandı!');
