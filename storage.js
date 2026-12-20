// LocalStorage persistence: best score, coins, weapons, settings.
const Store = {
  key: 'zombieRush_v1',
  d: { best: 0, coins: 0, owned: { pistol: 1 }, lv: { pistol: 0, shotgun: 0, rifle: 0 }, sel: 'pistol', music: true, sfx: true },
  load() {
    try { const s = JSON.parse(localStorage.getItem(this.key)); if (s) Object.assign(this.d, s); } catch (e) {}
  },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) {} },
  reset() { try { localStorage.removeItem(this.key); } catch (e) {} location.reload(); }
};
Store.load();
