// Weapon definitions and upgrade math.
const WEAPONS = {
  pistol:  { name: 'Pistol',        dmg: 25, rate: 0.30, reload: 1.0, mag: 12, pellets: 1, spread: 0.03, speed: 780, price: 0 },
  shotgun: { name: 'Shotgun',       dmg: 14, rate: 0.85, reload: 1.7, mag: 6,  pellets: 7, spread: 0.30, speed: 700, price: 300 },
  rifle:   { name: 'Assault Rifle', dmg: 17, rate: 0.09, reload: 1.9, mag: 30, pellets: 1, spread: 0.08, speed: 900, price: 650 }
};
const WEAPON_IDS = ['pistol', 'shotgun', 'rifle'];
const MAX_LEVEL = 5;
function weaponStats(id) {
  const w = WEAPONS[id], l = Store.d.lv[id] || 0;
  return Object.assign({ id }, w, {
    dmg: w.dmg * (1 + 0.2 * l),
    mag: w.mag + Math.floor(w.mag * 0.15 * l),
    reload: w.reload * (1 - 0.06 * l),
    rate: w.rate * (1 - 0.03 * l)
  });
}
function upgradeCost(id) { const l = Store.d.lv[id] || 0; return l >= MAX_LEVEL ? null : 80 * (l + 1); }
