const fs = require('fs');

let game = fs.readFileSync('public/game.js', 'utf8');

// 1. House interior'ın tüm alanı kapatan tek collider'ını kaldırıp girişi açık çevre duvarları ekle
game = game.replace(
  `// --- EXTRA_HOUSE_INTERIOR: Tek Adet House Interior ---
(function addSingleHouseInterior() {
  const x = -56, z = -12, ang = 0.25, size = 16;
  placeCustomGLB("house_interior.glb", size, "maxXZ", x, z, ang, null);
  colliders.push({ cx: x, cz: z, hw: size * 0.44, hd: size * 0.44, angle: ang });
  mapHouses.push({ cx: x, cz: z, w: size * 0.85, d: size * 0.85, angle: ang, color: 0xd97706 });
})();`,
  `// --- EXTRA_HOUSE_INTERIOR: Tek Adet House Interior (İçinde Dolaşılabilir) ---
(function addSingleHouseInterior() {
  const x = -56, z = -12, ang = 0.25, size = 16;
  placeCustomGLB("house_interior.glb", size, "maxXZ", x, z, ang, null);
  const half = size * 0.46, t = 0.35, cos = Math.cos(ang), sin = Math.sin(ang);
  const toW = (lx, lz) => ({ cx: x + lx * cos + lz * sin, cz: z - lx * sin + lz * cos });
  // Arka duvar + sol ve sağ yan duvarlar (ön giriş açık bırakılır)
  const back = toW(0, -half);
  colliders.push({ cx: back.cx, cz: back.cz, hw: half, hd: t, angle: ang });
  const left = toW(-half, 0);
  colliders.push({ cx: left.cx, cz: left.cz, hw: t, hd: half, angle: ang });
  const right = toW(half, 0);
  colliders.push({ cx: right.cx, cz: right.cz, hw: t, hd: half, angle: ang });
  mapHouses.push({ cx: x, cz: z, w: size * 0.85, d: size * 0.85, angle: ang, color: 0xd97706 });
})();`
);

// 2. Zıplama fizik değişkenlerini ekle
if (!game.includes('let jumpVel = 0')) {
  game = game.replace(
    `let carSpeed = 0, nearCar = null, activeDrivenCar = null;`,
    `let carSpeed = 0, nearCar = null, activeDrivenCar = null, jumpVel = 0, jumpHeight = 0;`
  );
}

// 3. Space tuşu ile zıplama tetikleyicisi
if (!game.includes('jumpVel = 8.2')) {
  game = game.replace(
    `if ((e.code === 'Space' || e.code === 'KeyE') && spotCandidate && ws) ws.send(JSON.stringify({ type: 'spot', targetId: spotCandidate.id }));`,
    `if ((e.code === 'Space' || e.code === 'KeyE') && spotCandidate && ws) ws.send(JSON.stringify({ type: 'spot', targetId: spotCandidate.id }));
  if (e.code === 'Space' && !e.repeat && myId && !myState.car && !myState.ufo && jumpHeight <= 0.01) {
    jumpVel = 8.4;
  }`
  );
}

// 4. Animate döngüsünde yer çekimi ve zıplama yüksekliğini uygula
if (!game.includes('jumpHeight += jumpVel * dt')) {
  game = game.replace(
    `    const targetY = e.ufo ? 15.5 : 0;`,
    `    if (id === myId) {
      if (jumpVel !== 0 || jumpHeight > 0) {
        jumpHeight += jumpVel * dt;
        jumpVel -= 22.5 * dt;
        if (jumpHeight <= 0) { jumpHeight = 0; jumpVel = 0; }
      }
    }
    const targetY = e.ufo ? 15.5 : (id === myId ? jumpHeight : 0);`
  );

  // FPS kamerada da zıplama yüksekliğini ekle
  game = game.replace(
    `camera.position.set(myState.x, 1.84 + bob, myState.z);`,
    `camera.position.set(myState.x, 1.84 + jumpHeight + bob, myState.z);`
  );
  game = game.replace(
    `myState.x + Math.sin(fpsYaw) * Math.cos(fpsPitch) * 10,\n      1.84 + Math.sin(fpsPitch) * 10,`,
    `myState.x + Math.sin(fpsYaw) * Math.cos(fpsPitch) * 10,\n      1.84 + jumpHeight + Math.sin(fpsPitch) * 10,`
  );
}

fs.writeFileSync('public/game.js', game);
console.log('✅ Zıplama (Space) ve ev içinde dolaşma eklendi!');
