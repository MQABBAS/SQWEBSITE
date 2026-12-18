// 🏃 Banana Dash track: pure logic (no drawing), so it can be tested in Node.
// The world scrolls left; things live at a world x (px) in lane 0 (back), 1 or 2 (front).
import { rng } from '../../core/Renderer.js';

export const PX_PER_M = 40;
export const THEME_M = 600; // a new place every 600 m
export const THEMES = ['meadow', 'lahore', 'moon', 'cubehaven', 'beach', 'snow'];
export const themeAt = m => THEMES[Math.floor(m / THEME_M) % THEMES.length];

export const LOW_H = 34;   // low things (crates, rocks) can be jumped
export const HERO_W = 18;  // half-width of the hero's hit box

const POWERS = ['magnet', 'bubble', 'jet', 'double'];

// 🏁 levels: each has a world, a finish line and a coin goal for the third star
const LV_WORLDS = ['meadow', 'lahore', 'beach', 'snow', 'moon', 'cubehaven'];
export const LEVELS = Array.from({ length: 12 }, (_, i) => ({ n: i + 1, world: LV_WORLDS[i % 6], goal: 250 + i * 100, coins: 20 + i * 7 }));
// stars: 1 for finishing, +1 for the coin goal, +1 for no bumps
export const starsFor = (lv, coins, hits) => 1 + (coins >= lv.coins ? 1 : 0) + (hits === 0 ? 1 : 0);

export class Track {
  constructor(seed = 1, { gapMul = 1, little = false, theme = null, goalM = 0 } = {}) {
    this.theme = theme; this.goalX = goalM ? goalM * PX_PER_M : 0;
    this.r = rng(seed);
    this.items = [];      // { kind: 'low'|'tall'|'coin'|'power', lane, x, z?, power?, w, theme }
    this.nextX = 900;     // first obstacles appear after a short run-up
    this.gapMul = gapMul;
    this.little = little;
    this.rows = 0;
  }

  // make sure the track exists as far as `toX`; v = current speed (px/s) for fair gaps
  fill(toX, v) {
    while (this.nextX < toX) {
      if (this.goalX && this.nextX > this.goalX - 250) { this.nextX = toX; break; }
      this.row(this.nextX, v);
      this.nextX += v * (0.95 + this.r() * 0.75) * this.gapMul;
    }
  }

  row(x, v) {
    const r = this.r, theme = this.theme || themeAt(x / PX_PER_M), lanes = [0, 1, 2];
    const pickLane = () => lanes.splice(Math.floor(r() * lanes.length), 1)[0];
    const add = (kind, lane, o = {}) => this.items.push({ kind, lane, x, w: kind === 'tall' ? 56 : 40, theme, ...o });
    const coins = (lane, n = 5, o = {}) => { for (let i = 0; i < n; i++) this.items.push({ kind: 'coin', lane, x: x + i * 44 - (n - 1) * 22, w: 22, theme, z: o.arc ? Math.sin((i / (n - 1)) * Math.PI) * 70 : 0 }); };
    this.rows++;
    const p = r();
    if (this.rows % 9 === 0) { // a power-up, with coins around it
      const lane = pickLane();
      add('power', lane, { power: POWERS[Math.floor(r() * POWERS.length)], w: 30 });
      coins(pickLane(), 4);
    } else if (p < 0.3) { // one tall thing, coins in another lane
      add('tall', pickLane()); coins(pickLane());
    } else if (p < 0.5 && !this.little) { // two tall things: one lane is free
      add('tall', pickLane()); add('tall', pickLane());
    } else if (p < 0.68) { // low things in every lane: jump! coins arc over one
      const arc = Math.floor(r() * 3);
      for (const l of [0, 1, 2]) add('low', l);
      coins(arc, 5, { arc: true });
    } else if (p < 0.85) { // a low thing and a tall thing
      add('low', pickLane()); add('tall', pickLane()); coins(lanes[0], 4);
    } else { // just coins, a little breather
      coins(pickLane(), 7);
    }
  }

  // drop things that have scrolled off the left
  prune(fromX) { if (this.items.length && this.items[0].x < fromX) this.items = this.items.filter(o => o.x >= fromX); }
}

// what the hero touches this frame. hero = { x, lane, z } (z = jump height, px)
export function touching(items, hero, reach = 0) {
  const out = [];
  for (const o of items) {
    if (o.gone) continue;
    const dx = Math.abs(o.x - hero.x);
    if (o.kind === 'coin') {
      if ((o.lane === hero.lane || reach) && dx < (reach || 26) && Math.abs((o.z || 0) - hero.z) < (reach ? 999 : 50)) out.push(o);
    } else if (o.lane === hero.lane && dx < o.w / 2 + HERO_W - (o.kind === 'low' ? 8 : 0)) { // small things are a bit forgiving
      if (o.kind === 'power' || o.kind === 'letter') out.push(o);
      else if (o.kind === 'tall' || hero.z < LOW_H - 4) out.push(o);
    }
  }
  return out;
}
