// Zombie types, spawning and chase/attack logic.
const ZTYPES = {
  walker: { hp: 50,  speed: 55,  r: 15, dmg: 8,  coins: 1, score: 10, color: '#5fa84a' },
  runner: { hp: 30,  speed: 108, r: 12, dmg: 6,  coins: 2, score: 20, color: '#a8b34a' },
  tank:   { hp: 220, speed: 36,  r: 25, dmg: 18, coins: 6, score: 60, color: '#3f7a5a' }
};
function pickType(wave) {
  const r = Math.random();
  if (wave >= 4 && r < 0.12) return 'tank';
  if (wave >= 2 && r < 0.40) return 'runner';
  return 'walker';
}
function spawnZombie(list, wave, W, H) {
  const t = pickType(wave), b = ZTYPES[t], m = 40, s = (Math.random() * 4) | 0;
  const x = s === 0 ? -m : s === 1 ? W + m : Math.random() * W;
  const y = s === 2 ? -m : s === 3 ? H + m : Math.random() * H;
  const hp = b.hp * (1 + 0.1 * (wave - 1));
  list.push({ t, x, y, hp, max: hp, speed: b.speed * (1 + 0.025 * wave) * (0.9 + Math.random() * 0.2), r: b.r, dmg: b.dmg, cd: 0, hit: 0, color: b.color, coins: b.coins, score: b.score });
}
function updateZombies(list, p, dt, onHurt) {
  for (let i = 0; i < list.length; i++) {
    const z = list[i], dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy) || 1;
    z.a = Math.atan2(dy, dx);
    if (z.hit > 0) z.hit -= dt;
    if (d > z.r + p.r - 4) { z.x += dx / d * z.speed * dt; z.y += dy / d * z.speed * dt; }
    z.cd -= dt;
    if (d <= z.r + p.r && z.cd <= 0) { z.cd = 0.8; onHurt(z.dmg); }
  }
}
