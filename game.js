// Core game loop, input, combat and rendering.
const Game = (() => {
  const cv = $('game'), cx = cv.getContext('2d');
  let W = 0, H = 0, last = 0;
  const keys = {}, mouse = { x: 0, y: 0, down: false }, joy = { x: 0, y: 0, id: null }, touch = { fire: false, on: false };
  const G = { state: 'menu', p: null, zs: [], bs: [], pt: [], wave: 1, toSpawn: 0, spawnT: 0, waveDelay: 0, score: 0, runCoins: 0, ammo: 0, reloading: false, reloadT: 0, fireT: 0, flash: 0, hurt: 0, ws: null, revived: false };

  function resize() {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cx.setTransform(d, 0, 0, d, 0, 0);
    if (G.p) { G.p.x = Math.min(G.p.x, W - 15); G.p.y = Math.min(G.p.y, H - 15); }
  }

  function equip(id) {
    G.ws = weaponStats(id); G.ammo = G.ws.mag; G.reloading = false; G.fireT = 0;
  }
  function start() {
    Sfx.init(); if (G.state === 'over') Ads.onSessionEnd();
    G.p = { x: W / 2, y: H / 2, r: 14, hp: 100, a: 0 };
    G.zs.length = 0; G.bs.length = 0; G.pt.length = 0;
    G.wave = 1; G.score = 0; G.runCoins = 0; G.revived = false; G.waveDelay = 0;
    G.toSpawn = waveSize(1); G.spawnT = 1;
    equip(Store.d.sel);
    UI.hideAll(); UI.hud(true); G.state = 'play';
    UI.banner('Wave 1'); Sfx.startMusic();
  }
  const waveSize = w => 6 + w * 4;
  function pause() { if (G.state !== 'play') return; G.state = 'pause'; UI.show('pause'); Sfx.stopMusic(); }
  function resume() { if (G.state !== 'pause') return; G.state = 'play'; UI.hideAll(); last = performance.now(); Sfx.startMusic(); }
  function toMenu() {
    if (G.state === 'play' || G.state === 'pause') bank();
    if (G.state === 'over') Ads.onSessionEnd();
    G.state = 'menu'; UI.hud(false); Sfx.stopMusic(); UI.show('menu');
  }
  function bank() { Store.d.coins += G.runCoins; G.runCoins = 0; if (G.score > Store.d.best) Store.d.best = G.score; Store.save(); }
  function gameOver() {
    G.state = 'over'; Sfx.stopMusic(); Sfx.play('over');
    const isNew = G.score > Store.d.best, earned = G.runCoins;
    bank(); UI.hud(false); UI.show('over');
    $('oScore').textContent = G.score; $('oBest').textContent = Store.d.best; $('oCoins').textContent = earned;
    $('oNew').classList.toggle('hidden', !isNew);
    $('btnRevive').classList.toggle('hidden', G.revived || !Ads.rewardedReady());
  }
  function revive() {
    Ads.showRewarded(() => {
      G.revived = true; G.p.hp = 60; G.zs.length = 0; G.state = 'play'; last = performance.now();
      UI.hideAll(); UI.hud(true); Sfx.startMusic();
    });
  }

  function reload() { if (G.reloading || G.ammo >= G.ws.mag) return; G.reloading = true; G.reloadT = G.ws.reload; Sfx.play('reload'); }
  function fire() {
    const w = G.ws, p = G.p;
    for (let i = 0; i < w.pellets; i++) {
      const a = p.a + (Math.random() - 0.5) * w.spread * 2;
      G.bs.push({ x: p.x + Math.cos(p.a) * 22, y: p.y + Math.sin(p.a) * 22, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, dmg: w.dmg, life: 0.8 });
    }
    G.ammo--; G.fireT = w.rate; G.flash = 0.05; Sfx.play(w.id);
    if (G.ammo <= 0) reload();
  }
  function particles(x, y, n, hue) {
    for (let i = 0; i < n && G.pt.length < 150; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 120; G.pt.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 0.4 + Math.random() * 0.3, c: hue }); }
  }
  function nearest() {
    let b = null, bd = 1e9; for (const z of G.zs) { const d = (z.x - G.p.x) ** 2 + (z.y - G.p.y) ** 2; if (d < bd) { bd = d; b = z; } } return b;
  }
  function hurtPlayer(d) { G.p.hp -= d; G.hurt = 0.25; Sfx.play('hurt'); if (G.p.hp <= 0) gameOver(); }

  function update(dt) {
    const p = G.p;
    let mx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x, my = (keys.s ? 1 : 0) - (keys.w ? 1 : 0) + joy.y;
    const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    p.x = Math.max(p.r, Math.min(W - p.r, p.x + mx * 215 * dt)); p.y = Math.max(p.r, Math.min(H - p.r, p.y + my * 215 * dt));
    if (touch.on) { const n = nearest(); if (n) p.a = Math.atan2(n.y - p.y, n.x - p.x); else if (m > 0.2) p.a = Math.atan2(my, mx); }
    else p.a = Math.atan2(mouse.y - p.y, mouse.x - p.x);

    G.fireT -= dt; if (G.flash > 0) G.flash -= dt; if (G.hurt > 0) G.hurt -= dt;
    if (G.reloading) { G.reloadT -= dt; if (G.reloadT <= 0) { G.reloading = false; G.ammo = G.ws.mag; } }
    if ((mouse.down || touch.fire) && G.fireT <= 0 && !G.reloading) fire();

    // waves
    if (G.toSpawn > 0) {
      G.spawnT -= dt;
      if (G.spawnT <= 0) { spawnZombie(G.zs, G.wave, W, H); G.toSpawn--; G.spawnT = Math.max(0.25, 1.1 - 0.06 * G.wave); }
    } else if (G.zs.length === 0) {
      if (G.waveDelay <= 0) { G.waveDelay = 2.5; G.runCoins += 5 * G.wave; G.score += 50 * G.wave; Sfx.play('wave'); }
      G.waveDelay -= dt;
      if (G.waveDelay <= 0) { G.wave++; G.toSpawn = waveSize(G.wave); G.spawnT = 1; UI.banner('Wave ' + G.wave); p.hp = Math.min(100, p.hp + 10); }
    }

    updateZombies(G.zs, p, dt, hurtPlayer);
    if (G.state !== 'play') return;

    // bullets: swept segment vs circle for reliable hits at high speed
    for (let i = G.bs.length - 1; i >= 0; i--) {
      const b = G.bs[i], nx = b.x + b.vx * dt, ny = b.y + b.vy * dt; b.life -= dt;
      let hit = false;
      for (let j = G.zs.length - 1; j >= 0; j--) {
        const z = G.zs[j], sx = nx - b.x, sy = ny - b.y, l2 = sx * sx + sy * sy || 1;
        const t = Math.max(0, Math.min(1, ((z.x - b.x) * sx + (z.y - b.y) * sy) / l2));
        const dx = b.x + sx * t - z.x, dy = b.y + sy * t - z.y;
        if (dx * dx + dy * dy < (z.r + 3) ** 2) {
          z.hp -= b.dmg; z.hit = 0.1; hit = true; particles(z.x, z.y, 3, '#a01018'); Sfx.play('hit');
          if (z.hp <= 0) { G.score += z.score; G.runCoins += z.coins; particles(z.x, z.y, 10, '#7a0c12'); Sfx.play('kill'); G.zs[j] = G.zs[G.zs.length - 1]; G.zs.pop(); }
          break;
        }
      }
      b.x = nx; b.y = ny;
      if (hit || b.life <= 0 || nx < -20 || nx > W + 20 || ny < -20 || ny > H + 20) { G.bs[i] = G.bs[G.bs.length - 1]; G.bs.pop(); }
    }
    for (let i = G.pt.length - 1; i >= 0; i--) {
      const q = G.pt[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.l -= dt;
      if (q.l <= 0) { G.pt[i] = G.pt[G.pt.length - 1]; G.pt.pop(); }
    }
    UI.updateHUD(G, G.ws);
  }

  function draw() {
    cx.fillStyle = '#0c110d'; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = 'rgba(125,255,79,.05)'; cx.lineWidth = 1; cx.beginPath();
    for (let x = 0; x < W; x += 50) { cx.moveTo(x, 0); cx.lineTo(x, H); }
    for (let y = 0; y < H; y += 50) { cx.moveTo(0, y); cx.lineTo(W, y); }
    cx.stroke();
    if (!G.p || G.state === 'menu') return;
    for (const q of G.pt) { cx.globalAlpha = Math.min(1, q.l * 2.5); cx.fillStyle = q.c; cx.fillRect(q.x - 2, q.y - 2, 4, 4); }
    cx.globalAlpha = 1;
    for (const z of G.zs) {
      cx.save(); cx.translate(z.x, z.y); cx.rotate(z.a || 0);
      cx.fillStyle = z.hit > 0 ? '#fff' : z.color; cx.beginPath(); cx.arc(0, 0, z.r, 0, 6.283); cx.fill();
      cx.fillRect(z.r - 4, -z.r - 3, 9, 6); cx.fillRect(z.r - 4, z.r - 3, 9, 6);
      cx.fillStyle = '#ff2b33'; cx.fillRect(z.r - 6, -5, 4, 3); cx.fillRect(z.r - 6, 2, 4, 3);
      cx.restore();
      if (z.hp < z.max) { cx.fillStyle = '#000'; cx.fillRect(z.x - z.r, z.y - z.r - 9, z.r * 2, 4); cx.fillStyle = '#e5242b'; cx.fillRect(z.x - z.r, z.y - z.r - 9, z.r * 2 * z.hp / z.max, 4); }
    }
    cx.strokeStyle = '#ffe27a'; cx.lineWidth = 3; cx.beginPath();
    for (const b of G.bs) { cx.moveTo(b.x, b.y); cx.lineTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018); }
    cx.stroke();
    const p = G.p; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a);
    cx.fillStyle = '#2b3d2e'; cx.beginPath(); cx.arc(0, 0, p.r, 0, 6.283); cx.fill();
    cx.strokeStyle = G.hurt > 0 ? '#ff4a50' : '#7dff4f'; cx.lineWidth = 3; cx.stroke();
    cx.fillStyle = '#c9c7b5'; cx.fillRect(6, -4, G.ws.id === 'pistol' ? 16 : 24, 8);
    if (G.flash > 0) { cx.fillStyle = '#ffd24a'; cx.beginPath(); cx.arc(G.ws.id === 'pistol' ? 26 : 34, 0, 8, 0, 6.283); cx.fill(); }
    cx.restore();
    if (p.hp < 35 || G.hurt > 0) {
      const g = cx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      g.addColorStop(0, 'rgba(229,36,43,0)'); g.addColorStop(1, 'rgba(229,36,43,.45)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    }
  }

  function loop(ts) {
    const dt = Math.min((ts - last) / 1000, 0.05); last = ts;
    if (G.state === 'play') update(dt);
    draw(); requestAnimationFrame(loop);
  }

  /* ---------- Input ---------- */
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd'].includes(k)) keys[k] = true;
    if (k === 'escape') G.state === 'play' ? pause() : resume();
    if (G.state !== 'play') return;
    if (k === 'r') reload();
    const i = '123'.indexOf(k); if (i >= 0 && Store.d.owned[WEAPON_IDS[i]] && WEAPON_IDS[i] !== G.ws.id) { Store.d.sel = WEAPON_IDS[i]; Store.save(); equip(WEAPON_IDS[i]); }
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  cv.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  cv.addEventListener('mousedown', e => { if (e.button === 0) { mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; Sfx.init(); } });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  cv.addEventListener('contextmenu', e => e.preventDefault());

  const joyEl = $('joy'), knob = $('knob');
  function joyMove(t) {
    const r = joyEl.getBoundingClientRect(), dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2), m = Math.min(1, Math.hypot(dx, dy) / 50), a = Math.atan2(dy, dx);
    joy.x = Math.cos(a) * m; joy.y = Math.sin(a) * m; knob.style.transform = 'translate(' + joy.x * 35 + 'px,' + joy.y * 35 + 'px)';
  }
  const joyEnd = () => { joy.x = joy.y = 0; joy.id = null; knob.style.transform = ''; };
  joyEl.addEventListener('touchstart', e => { e.preventDefault(); touch.on = true; joy.id = e.changedTouches[0].identifier; joyMove(e.changedTouches[0]); }, { passive: false });
  joyEl.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joy.id) joyMove(t); }, { passive: false });
  joyEl.addEventListener('touchend', joyEnd); joyEl.addEventListener('touchcancel', joyEnd);
  const fb = $('btnFire');
  fb.addEventListener('touchstart', e => { e.preventDefault(); touch.on = true; touch.fire = true; Sfx.init(); }, { passive: false });
  fb.addEventListener('touchend', () => { touch.fire = false; }); fb.addEventListener('touchcancel', () => { touch.fire = false; });
  $('btnReload').addEventListener('touchstart', e => { e.preventDefault(); reload(); }, { passive: false });
  $('btnPauseHud').addEventListener('click', pause);
  $('hWeapon').addEventListener('click', () => { /* tap weapon label to cycle owned weapons */
    if (G.state !== 'play') return;
    const o = WEAPON_IDS.filter(id => Store.d.owned[id]), n = o[(o.indexOf(G.ws.id) + 1) % o.length];
    Store.d.sel = n; Store.save(); equip(n);
  });
  $('hWeapon').style.pointerEvents = 'auto';

  resize(); requestAnimationFrame(t => { last = t; loop(t); });
  return { start, resume, pause, toMenu, revive };
})();
