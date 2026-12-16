// 🏮 The Old Fort lantern trail: a friendly secret tunnel under the Fort. It's a gentle maze lit by
// your lantern (warm, never scary). Light the lanterns on the walls as you pass, pick up the old
// coins (pretend museum copies, each a sticker), and find the treasure room at the end.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Input } from '../../core/Input.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { lahoreSave } from '../../world/FoodUI.js';

export const OLD_COINS = [
  ['flower', '🌸', 'Gold coin with a flower'], ['star', '⭐', 'Silver coin with a star'], ['lion', '🦁', 'Copper coin with a lion'],
  ['peacock', '🦚', 'Coin with a peacock'], ['square', '🟨', 'A square coin'], ['elephant', '🐘', 'Coin with a tiny elephant'],
  ['moon', '🌙', 'Coin with a moon'], ['kite', '🪁', 'Coin with a kite'],
];
const GUIDE = { pitch: 0.9, speed: 0.95, flavour: 'soft' };

// a maze from a seed: walls[y][x] = { r, b } (a wall on the right / bottom of each cell)
export function makeMaze(cols, rows, seed) {
  let k = seed >>> 0 || 1; const rnd = () => (k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 4294967296;
  const walls = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ r: true, b: true })));
  const seen = new Set(['0,' + (rows - 1)]), stack = [[0, rows - 1]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy, dx, dy]).filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(nx + ',' + ny));
    if (!nb.length) { stack.pop(); continue; }
    const [nx, ny, dx, dy] = nb[Math.floor(rnd() * nb.length)];
    if (dx === 1) walls[y][x].r = false; if (dx === -1) walls[ny][nx].r = false;
    if (dy === 1) walls[y][x].b = false; if (dy === -1) walls[ny][nx].b = false;
    seen.add(nx + ',' + ny); stack.push([nx, ny]);
  }
  return walls;
}
export const open = (walls, x, y, dx, dy) => {
  const rows = walls.length, cols = walls[0].length, nx = x + dx, ny = y + dy;
  if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return false;
  if (dx === 1) return !walls[y][x].r; if (dx === -1) return !walls[ny][nx].r;
  if (dy === 1) return !walls[y][x].b; return !walls[ny][nx].b;
};
// the path from the start to the treasure (for the Little-mode glowing arrows)
export function solve(walls, from, to) {
  const key = ([x, y]) => x + ',' + y, prev = new Map([[key(from), null]]), q = [from];
  while (q.length) {
    const c = q.shift(); if (key(c) === key(to)) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + dx, c[1] + dy]; if (open(walls, c[0], c[1], dx, dy) && !prev.has(key(n))) { prev.set(key(n), c); q.push(n); } }
  }
  const path = []; for (let c = to; c; c = prev.get(key(c))) path.unshift(c);
  return path;
}

export class LanternScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'The Old Fort lantern trail'; this.icon = '🏮'; this.gameId = 'lantern'; this.sceneName = 'lantern'; this.song = 'lahoreRoof'; this.hint = 'Hold where you want to walk (or arrow keys). Light the lanterns, pick up old coins, find the treasure room!'; }
  async start() {
    const { w, h } = this.game.view, st = lahoreSave();
    this.pops = new Pops(); this.cols = this.little ? 7 : this.pro ? 12 : 9; this.rows = this.little ? 4 : 5;
    this.S = Math.floor(Math.min((w - 40) / this.cols, (h - 110) / this.rows)); this.ox = Math.floor((w - this.S * this.cols) / 2); this.oy = 80;
    st.lanternRuns = (st.lanternRuns || 0) + 1; Save.write();
    this.walls = makeMaze(this.cols, this.rows, 7919 * st.lanternRuns + 17);
    this.start0 = [0, this.rows - 1]; this.goal = [this.cols - 1, 0];
    this.path = solve(this.walls, this.start0, this.goal);
    this.p = this.centre(...this.start0); this.cell = [...this.start0];
    // coins: ones you haven't found yet first; lanterns: spread along the walls
    const have = st.oldCoins || [], want = [...OLD_COINS.filter(c => !have.includes(c[0])), ...OLD_COINS.filter(c => have.includes(c[0]))].slice(0, 4);
    let s = st.lanternRuns * 31; const pick = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const taken = new Set([this.start0.join(), this.goal.join()]);
    const spot = () => { for (let i = 0; i < 200; i++) { const c = [Math.floor(pick() * this.cols), Math.floor(pick() * this.rows)]; if (!taken.has(c.join())) { taken.add(c.join()); return c; } } return [1, 1]; };
    this.coins = want.map(c => ({ id: c[0], icon: c[1], name: c[2], at: spot(), got: false }));
    this.lamps = Array.from({ length: this.little ? 4 : 6 }, () => ({ at: spot(), lit: false }));
    this.found = 0; this.lit = 0; this.time = 0;
    Voice.say('Shhh… a secret tunnel! Take the lantern.', GUIDE);
    this.say('🏮 0 lanterns · 🪙 0 coins');
  }
  centre(x, y) { return { x: this.ox + x * this.S + this.S / 2, y: this.oy + y * this.S + this.S / 2 }; }
  update(dt) {
    super.update(dt); if (this.done || !this.walls) return;
    this.time += dt;
    let dx = (Input.dir.right ? 1 : 0) - (Input.dir.left ? 1 : 0), dy = (Input.dir.down ? 1 : 0) - (Input.dir.up ? 1 : 0);
    if (!dx && !dy && this.down && this.ptr) { const ex = this.ptr.x - this.p.x, ey = this.ptr.y - this.p.y; if (Math.hypot(ex, ey) > 8) { if (Math.abs(ex) > Math.abs(ey)) dx = Math.sign(ex); else dy = Math.sign(ey); } }
    if (dx || dy) this.step(dx, dy, (this.little ? 170 : 190) * dt);
    for (const l of this.lamps) if (!l.lit && Math.hypot(this.centre(...l.at).x - this.p.x, this.centre(...l.at).y - this.p.y) < this.S * 0.6) { l.lit = true; this.lit++; Audio.sfx('twinkle'); this.pops.add('🏮 Lit!', this.p.x, this.p.y - 30, '#FFE06B', 20); }
    for (const c of this.coins) if (!c.got) { const q = this.centre(...c.at); if (Math.hypot(q.x - this.p.x, q.y - this.p.y) < this.S * 0.4) { c.got = true; this.found++; Audio.sfx('coin'); this.pops.add(`${c.icon} ${c.name}!`, q.x, q.y - 30, '#FFE06B', 18); } }
    this.say(`🏮 ${this.lit} lanterns · 🪙 ${this.found} old coins`);
    const g = this.centre(...this.goal); if (Math.hypot(g.x - this.p.x, g.y - this.p.y) < this.S * 0.3) this.end();
  }
  // Pac-Man style: slide along a corridor; turn only at the middle of a cell
  step(dx, dy, sp) {
    const c = this.centre(...this.cell), p = this.p;
    if (dx) {
      if (Math.abs(p.y - c.y) > 1) { p.y += Math.sign(c.y - p.y) * Math.min(sp, Math.abs(c.y - p.y)); return; }
      p.y = c.y;
      if (!open(this.walls, this.cell[0], this.cell[1], dx, 0) && Math.sign(p.x - c.x) !== -dx) { p.x += Math.sign(c.x - p.x) * Math.min(sp, Math.abs(c.x - p.x)); return; }
      p.x += dx * sp;
    } else {
      if (Math.abs(p.x - c.x) > 1) { p.x += Math.sign(c.x - p.x) * Math.min(sp, Math.abs(c.x - p.x)); return; }
      p.x = c.x;
      if (!open(this.walls, this.cell[0], this.cell[1], 0, dy) && Math.sign(p.y - c.y) !== -dy) { p.y += Math.sign(c.y - p.y) * Math.min(sp, Math.abs(c.y - p.y)); return; }
      p.y += dy * sp;
    }
    this.cell = [Math.max(0, Math.min(this.cols - 1, Math.floor((p.x - this.ox) / this.S))), Math.max(0, Math.min(this.rows - 1, Math.floor((p.y - this.oy) / this.S)))];
  }
  end() {
    if (this.done) return;
    const st = lahoreSave(); st.oldCoins ||= []; const fresh = this.coins.filter(c => c.got && !st.oldCoins.includes(c.id));
    fresh.forEach(c => st.oldCoins.push(c.id)); Save.write();
    const stars = this.found >= 4 && this.lit >= this.lamps.length ? 3 : this.found >= 2 ? 2 : 1;
    Voice.say('Wah! The treasure room!', GUIDE);
    this.finish({ stars, title: '🏮 The treasure room!', quest: 'lantern', lines: [`A chest of old coins glows in the lantern light. You found ${this.found} coin${this.found === 1 ? '' : 's'} and lit ${this.lit} lantern${this.lit === 1 ? '' : 's'}.`, fresh.length ? `New coin stickers: ${fresh.map(c => c.icon + ' ' + c.name).join(', ')}` : 'You know this tunnel well now!', `Old coin collection: ${st.oldCoins.length} of ${OLD_COINS.length}`] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, S = this.S, t = this.t;
    ctx.fillStyle = '#5A3E2B'; ctx.fillRect(0, 0, w, h);
    if (!this.walls) return;
    // the tunnel floor (warm stone) and walls
    ctx.fillStyle = '#C9A27A'; rr(ctx, this.ox, this.oy, S * this.cols, S * this.rows, 8); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.06)'; for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) if ((x + y) % 2) ctx.fillRect(this.ox + x * S, this.oy + y * S, S, S);
    if (this.little) { ctx.fillStyle = 'rgba(255,224,107,.35)'; for (const [x, y] of this.path) { const c = this.centre(x, y); ell(ctx, c.x, c.y, 6, 6); ctx.fill(); } }
    ctx.strokeStyle = '#7A4E2E'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath();
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
      const X = this.ox + x * S, Y = this.oy + y * S;
      if (this.walls[y][x].r) { ctx.moveTo(X + S, Y); ctx.lineTo(X + S, Y + S); }
      if (this.walls[y][x].b) { ctx.moveTo(X, Y + S); ctx.lineTo(X + S, Y + S); }
    }
    ctx.moveTo(this.ox, this.oy); ctx.lineTo(this.ox + S * this.cols, this.oy); ctx.moveTo(this.ox, this.oy); ctx.lineTo(this.ox, this.oy + S * this.rows); ctx.stroke(); ctx.lineCap = 'butt';
    // treasure room, coins, lanterns, you
    const g = this.centre(...this.goal); ctx.font = `${Math.floor(S * 0.55)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#B5793A'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, g.x - S * 0.28, g.y - S * 0.18, S * 0.56, S * 0.36, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFD84D'; rr(ctx, g.x - 6, g.y - 6, 12, 12, 3); ctx.fill(); ctx.stroke();
    for (const c of this.coins) if (!c.got) { const q = this.centre(...c.at); ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, q.x, q.y + Math.sin(t * 3 + q.x) * 2, S * 0.17, S * 0.17); ctx.fill(); ctx.stroke(); text(ctx, c.icon, q.x, q.y + 1, { size: Math.floor(S * 0.2), stroke: null }); }
    for (const l of this.lamps) { const q = this.centre(...l.at); ctx.fillStyle = l.lit ? '#FF8A3D' : '#8A6A4A'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(ctx, q.x - 7, q.y - S * 0.38, 14, 18, 4); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#E8504F'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ell(ctx, this.p.x, this.p.y, S * 0.2, S * 0.2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFB347'; rr(ctx, this.p.x + S * 0.14, this.p.y - S * 0.26, 10, 14, 3); ctx.fill(); ctx.stroke();
    // the warm darkness: your lantern and the lit lanterns make cosy pools of light
    if (!this.dark || this.dark.width !== w || this.dark.height !== h) { this.dark = document.createElement('canvas'); this.dark.width = w; this.dark.height = h; }
    const d = this.dark.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, h); d.fillStyle = 'rgba(40,22,10,.86)'; d.fillRect(0, 0, w, h);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => { const gr = d.createRadialGradient(x, y, r * 0.25, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.fillRect(x - r, y - r, r * 2, r * 2); };
    hole(this.p.x, this.p.y, S * (this.little ? 2.4 : 1.9) * (1 + Math.sin(t * 5) * 0.03));
    for (const l of this.lamps) if (l.lit) { const q = this.centre(...l.at); hole(q.x, q.y, S * 1.5); }
    hole(g.x, g.y, S * 0.9);
    ctx.drawImage(this.dark, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,170,80,.12)'; ell(ctx, this.p.x, this.p.y, S * 1.2, S * 1.2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    text(ctx, '🏮 Under the Old Fort', w / 2, h - 18, { size: 16, color: '#FFE6B0' });
    this.pops.draw(ctx, 1 / 60, text);
  }
}
