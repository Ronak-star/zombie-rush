// UI screens, HUD, shop, synthesized audio and ad placeholders.
const $ = id => document.getElementById(id);

/* ---------- Ads: placeholders only. Connect an approved SDK here. ---------- */
const Ads = {
  sessions: 0,
  rewardedReady() { return false; },           // return true once an SDK has a rewarded ad loaded
  showRewarded(onReward) { /* SDK: show rewarded ad, call onReward() when earned */ },
  showInterstitial() { /* SDK: show between sessions */ },
  mountBanner(el) { /* SDK: render banner into el (#adBanner on the main menu) */ },
  onSessionEnd() { this.sessions++; if (this.sessions % 3 === 0) this.showInterstitial(); }
};

/* ---------- Audio (WebAudio synthesis, no files needed) ---------- */
const Sfx = {
  ctx: null, step: 0, timer: null,
  init() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  tone(f, d, type, v, slide) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + d);
  },
  play(n) {
    if (!Store.d.sfx) return;
    const T = {
      pistol: () => this.tone(520, .1, 'square', .08, .3),
      shotgun: () => { this.tone(180, .25, 'sawtooth', .14, .3); this.tone(90, .2, 'square', .1, .5); },
      rifle: () => this.tone(420, .07, 'square', .06, .4),
      hit: () => this.tone(160, .08, 'sawtooth', .05, .6),
      kill: () => this.tone(110, .2, 'sawtooth', .09, .3),
      hurt: () => this.tone(90, .25, 'square', .12, .5),
      reload: () => { this.tone(300, .05, 'square', .05); setTimeout(() => this.tone(450, .06, 'square', .05), 150); },
      wave: () => { this.tone(220, .3, 'triangle', .1); setTimeout(() => this.tone(330, .4, 'triangle', .1), 200); },
      click: () => this.tone(700, .04, 'square', .04),
      over: () => this.tone(200, .9, 'sawtooth', .12, .2)
    };
    if (T[n]) T[n]();
  },
  startMusic() {
    this.stopMusic();
    if (!Store.d.music || !this.ctx) return;
    const bass = [55, 55, 65.4, 55, 49, 49, 58.3, 49];
    this.timer = setInterval(() => { this.tone(bass[this.step++ % bass.length], .35, 'triangle', .07); if (this.step % 4 === 0) this.tone(110, .1, 'square', .02); }, 380);
  },
  stopMusic() { clearInterval(this.timer); this.timer = null; }
};

/* ---------- Screens ---------- */
const UI = {
  cur: 'menu',
  show(id) {
    ['menu', 'howto', 'settings', 'shop', 'pause', 'over'].forEach(s => $(s).classList.toggle('hidden', s !== id));
    this.cur = id;
    if (id === 'menu') $('mBest').textContent = Store.d.best;
    if (id === 'shop') this.renderShop();
    if (id === 'settings') this.renderSettings();
  },
  hideAll() { ['menu', 'howto', 'settings', 'shop', 'pause', 'over'].forEach(s => $(s).classList.add('hidden')); },
  hud(on) { $('hud').classList.toggle('hidden', !on); if ('ontouchstart' in window || navigator.maxTouchPoints > 0) $('touch').classList.toggle('hidden', !on); },
  _c: {},
  set(id, v, prop) { if (this._c[id] !== v) { this._c[id] = v; $(id)[prop || 'textContent'] = v; } },
  updateHUD(g, ws) {
    const hp = Math.max(0, Math.ceil(g.p.hp));
    if (this._c.hp !== hp) { this._c.hp = hp; $('hpFill').style.width = hp + '%'; $('hpTxt').textContent = hp; }
    this.set('hScore', g.score); this.set('hWave', g.wave); this.set('hCoins', g.runCoins);
    this.set('hWeapon', ws.name + ' L' + (Store.d.lv[ws.id] + 1));
    const a = g.reloading ? 'Reloading' : g.ammo + ' / ' + ws.mag;
    this.set('hAmmo', a); $('hAmmo').classList.toggle('low', !g.reloading && g.ammo <= ws.mag * 0.25);
  },
  banner(t) { const b = $('banner'); b.textContent = t; b.classList.add('on'); clearTimeout(this._bt); this._bt = setTimeout(() => b.classList.remove('on'), 1600); },
  renderSettings() {
    $('tMusic').textContent = 'Music: ' + (Store.d.music ? 'on' : 'off');
    $('tSfx').textContent = 'Sound effects: ' + (Store.d.sfx ? 'on' : 'off');
  },
  renderShop() {
    $('sCoins').textContent = Store.d.coins;
    const list = $('shopList'); list.innerHTML = '';
    WEAPON_IDS.forEach(id => {
      const w = WEAPONS[id], s = weaponStats(id), owned = !!Store.d.owned[id], cost = upgradeCost(id);
      const c = document.createElement('div'); c.className = 'card' + (Store.d.sel === id ? ' sel' : '');
      c.innerHTML = '<h3>' + w.name + '</h3><small>Level ' + (Store.d.lv[id] + 1) + ' of ' + (MAX_LEVEL + 1) + '</small>' +
        '<div>Damage ' + Math.round(s.dmg) + (w.pellets > 1 ? ' x' + w.pellets : '') + '</div><div>Fire rate ' + (1 / s.rate).toFixed(1) + '/s</div>' +
        '<div>Magazine ' + s.mag + '</div><div>Reload ' + s.reload.toFixed(1) + 's</div>';
      const add = (txt, fn, dis) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = txt; b.disabled = !!dis; b.onclick = () => { Sfx.init(); Sfx.play('click'); fn(); Store.save(); UI.renderShop(); }; c.appendChild(b); };
      if (!owned) add('Buy for ' + w.price + ' coins', () => { Store.d.coins -= w.price; Store.d.owned[id] = 1; Store.d.sel = id; }, Store.d.coins < w.price);
      else {
        if (Store.d.sel !== id) add('Equip', () => { Store.d.sel = id; });
        if (cost !== null) add('Upgrade for ' + cost + ' coins', () => { Store.d.coins -= cost; Store.d.lv[id]++; }, Store.d.coins < cost);
        else add('Max level', () => {}, true);
      }
      list.appendChild(c);
    });
  }
};

/* ---------- Button wiring ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  Sfx.init(); Sfx.play('click');
  const a = b.dataset.act;
  if (a === 'play') Game.start();
  else if (a === 'resume') Game.resume();
  else if (a === 'menu') { Game.toMenu(); }
  else if (a === 'revive') Game.revive();
  else if (a === 'resetData') { if (confirm('Erase all saved progress?')) Store.reset(); }
  else UI.show(a);
});
$('tMusic').onclick = () => { Store.d.music = !Store.d.music; Store.save(); UI.renderSettings(); Sfx.init(); Store.d.music ? Sfx.startMusic() : Sfx.stopMusic(); };
$('tSfx').onclick = () => { Store.d.sfx = !Store.d.sfx; Store.save(); UI.renderSettings(); Sfx.play('click'); };
Ads.mountBanner($('adBanner'));
UI.show('menu');
