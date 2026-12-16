// 🦒 Lahore Zoo with Keeper Imran, in three parts:
//   1. Spot the animals: they peek out of the bushes; tap each one for your sticker book.
//   2. Count the ducks on the pond (a little maths game: pick the right number).
//   3. Feed the giraffe: move the giraffe's head to catch the leaves falling from the tree.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { lahoreSave } from '../../world/FoodUI.js';

const IMRAN = { pitch: 1, speed: 1.05, flavour: 'bubbly' };
export const ANIMALS = ['🦁', '🐯', '🐘', '🦒', '🦓', '🐒', '🦜', '🐧', '🐻', '🦛', '🐊', '🦩', '🐢', '🦌', '🐫', '🦚', '🐍', '🦉', '🐼', '🦘'];

export class ZooScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Lahore Zoo'; this.icon = '🦒'; this.gameId = 'zoo'; this.sceneName = 'zoo'; this.hint = 'Tap the animals when they peek out!'; }
  async start() {
    this.pops = new Pops(); this.part = 'spot'; this.score = 0; this.seen = [];
    this.peeks = []; this.spotT = this.little ? 26 : 20; this.next = 0.5;
    Voice.say('Salaam! Ready to meet the animals?', IMRAN);
    this.say('Part 1 of 3: spot the animals!');
  }
  get bushes() { const { w, h } = this.game.view; return [0.15, 0.35, 0.55, 0.75, 0.9].flatMap((x, i) => [{ x: w * x, y: h * (i % 2 ? 0.5 : 0.62) }, { x: w * (x - 0.08), y: h * (i % 2 ? 0.8 : 0.78) }]).slice(0, 8); }
  // --- part 2: the ducks
  startDucks() {
    this.part = 'ducks'; this.q = 0; this.say('Part 2 of 3: count the ducks!'); this.tip('How many ducks are on the pond?');
    Voice.say('Ginti karo! Count the ducks!', IMRAN); this.newDucks();
  }
  newDucks() {
    const n = (this.little ? 2 : 3) + Math.floor(Math.random() * (this.little ? 4 : 7)); this.ducks = [];
    for (let i = 0; i < n; i++) this.ducks.push({ x: Math.random(), y: Math.random(), v: (Math.random() < 0.5 ? -1 : 1) * (0.03 + Math.random() * 0.04) });
    const opts = new Set([n]); while (opts.size < 3) opts.add(Math.max(1, n + Math.floor(Math.random() * 5) - 2));
    const { w, h } = this.game.view;
    this.btns = [...opts].sort((a, b) => a - b).map((v, i) => ({ x: w / 2 - 190 + i * 130, y: h - 92, w: 110, h: 60, label: `${v}`, size: 30, fn: () => this.answer(v) }));
  }
  answer(v) {
    const n = this.ducks.length;
    if (v === n) { this.score += 2; Audio.sfx('chime'); this.pops.add(`Yes! ${n} ducks! 🦆`, this.game.view.w / 2, 120, '#FFE06B', 28); }
    else { Audio.sfx('oops'); this.pops.add(`It was ${n}! Let’s count: ${[...Array(n)].map((_, i) => i + 1).join(', ')}`, this.game.view.w / 2, 120, '#fff', 20); }
    this.btns = [];
    if (++this.q >= 3) setTimeout(() => this.startGiraffe(), 1200); else setTimeout(() => this.newDucks(), 1200);
  }
  // --- part 3: the giraffe
  startGiraffe() {
    this.part = 'giraffe'; this.leaves = []; this.fed = 0; this.need = this.little ? 6 : 10; this.gx = this.game.view.w / 2; this.leafT = 0;
    this.say(`Part 3 of 3: feed the giraffe! 0 of ${this.need}`); this.tip('Move the giraffe’s head under the falling leaves!');
    Voice.say('Zarafa is hungry!', IMRAN);
  }
  onDown(p) {
    if (this.done) return;
    if (!p) {   // keyboard: spot the first animal peeking, or move under the lowest leaf
      if (this.part === 'spot') { const k = this.peeks.find(o => o.up > 0.4 && !o.got); if (k) this.spot(k); }
      if (this.part === 'giraffe') { const l = [...this.leaves].sort((a, b) => b.y - a.y)[0]; if (l) this.gx = l.x; }
      return;
    }
    if (this.part === 'spot') {
      const k = this.peeks.find(o => o.up > 0.4 && Math.hypot(o.x - p.x, o.y - 30 - p.y) < 60 && !o.got);
      if (k) this.spot(k);
    }
    if (this.part === 'giraffe' && p) this.gx = p.x;
  }
  onDrag(p) { if (this.part === 'giraffe') this.gx = p.x; }
  spot(k) {
    k.got = true; this.score++; Audio.sfx('pop');
    if (!this.seen.includes(k.a)) this.seen.push(k.a);
    const st = lahoreSave(); (st.zoo ||= []); if (!st.zoo.includes(k.a)) { st.zoo.push(k.a); Save.write(); this.pops.add(`${k.a} New sticker!`, k.x, k.y - 80, '#FFE06B', 22); }
    else this.pops.add(`${k.a}!`, k.x, k.y - 80, '#fff', 24);
  }
  update(dt) {
    super.update(dt);
    if (this.done) return;
    const { w, h } = this.game.view;
    if (this.part === 'spot') {
      this.spotT -= dt; this.next -= dt;
      if (this.next <= 0) {
        const B = this.bushes, free = B.filter(b => !this.peeks.some(o => o.b === b.x + ',' + b.y));
        if (free.length) { const b = free[Math.floor(Math.random() * free.length)]; this.peeks.push({ b: b.x + ',' + b.y, x: b.x, y: b.y, a: ANIMALS[Math.floor(Math.random() * ANIMALS.length)], up: 0, life: this.little ? 2.6 : 1.8, got: false }); }
        this.next = this.little ? 1 : 0.7;
      }
      for (const o of this.peeks) { o.life -= dt; o.up = o.got ? Math.max(0, o.up - dt * 4) : o.life > 0.3 ? Math.min(1, o.up + dt * 4) : Math.max(0, o.up - dt * 4); }
      this.peeks = this.peeks.filter(o => o.life > -0.2 && !(o.got && o.up <= 0));
      this.say(`Spot the animals! ⏱️ ${Math.ceil(Math.max(0, this.spotT))}  · ${this.score} spotted`);
      if (this.spotT <= 0) { this.spotted = this.score; this.peeks = []; this.startDucks(); }
    }
    if (this.part === 'ducks') for (const d of this.ducks) { d.x += d.v * dt; if (d.x < 0.02 || d.x > 0.98) d.v *= -1; }
    if (this.part === 'giraffe') {
      this.leafT -= dt;
      if (this.leafT <= 0) { this.leaves.push({ x: w * 0.15 + Math.random() * w * 0.7, y: h * 0.12, vy: 70 + Math.random() * 50, s: Math.random() * 6 }); this.leafT = this.little ? 1.1 : 0.8; }
      const hy = h * 0.42;
      for (const l of this.leaves) {
        l.y += l.vy * dt; l.x += Math.sin(this.t * 2 + l.s) * 20 * dt;
        if (!l.eaten && Math.abs(l.y - hy) < 26 && Math.abs(l.x - this.gx) < (this.little ? 60 : 44)) { l.eaten = true; this.fed++; Audio.sfx('nom'); this.say(`Feed the giraffe! ${this.fed} of ${this.need}`); }
      }
      this.leaves = this.leaves.filter(l => !l.eaten && l.y < h);
      if (this.fed >= this.need) { this.part = 'end'; setTimeout(() => this.end(), 600); }
    }
  }
  end() {
    const pts = this.score;   // spotted animals + 2 for each duck count right
    const stars = this.little || pts >= 14 ? 3 : pts >= 8 ? 2 : 1;
    Voice.say('Shukriya, zoo helper!', IMRAN);
    this.finish({ stars, title: '🦒 Super zoo helper!', quest: 'zoo', lines: [`${this.spotted || 0} animals spotted · ducks counted · the giraffe is full!`, `📒 Zoo stickers: ${lahoreSave().zoo?.length || 0} of ${ANIMALS.length}`, 'Keeper Imran: “Shukriya! The animals love you.”'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#BFE9FF'); g.addColorStop(0.45, '#E9F7FF'); g.addColorStop(0.46, '#9BD46F'); g.addColorStop(1, '#7FC35A'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    if (this.part === 'spot') {
      for (const b of this.bushes) {
        const o = this.peeks.find(p => p.b === b.x + ',' + b.y);
        if (o) { ctx.save(); ctx.beginPath(); ctx.rect(b.x - 70, b.y - 140, 140, 140); ctx.clip(); ctx.font = '56px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.a, b.x, b.y + 20 - o.up * 58); ctx.restore(); }
        ctx.fillStyle = '#4E9E3A'; for (const [dx, r] of [[-34, 30], [0, 38], [34, 30]]) { ell(ctx, b.x + dx, b.y, r, r * 0.8); ctx.fill(); ctx.stroke(); }
      }
    } else if (this.part === 'ducks') {
      const px = w / 2, py = h * 0.6, rx = w * 0.36, ry = h * 0.2;
      ctx.fillStyle = '#6FC3EA'; ell(ctx, px, py, rx, ry); ctx.fill(); ctx.stroke();
      for (const d of this.ducks) { const x = px - rx * 0.8 + d.x * rx * 1.6, y = py - ry * 0.6 + d.y * ry * 1.2; ctx.save(); ctx.translate(x, y); ctx.scale(d.v > 0 ? -1 : 1, 1); ctx.font = '36px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🦆', 0, Math.sin(t * 3 + d.x * 9) * 2); ctx.restore(); }
      this.drawBtns(ctx, text);
    } else {
      // the tree and the giraffe
      ctx.fillStyle = '#7A4E2D'; ctx.fillRect(w * 0.47, h * 0.12, 26, h * 0.5); ctx.fillStyle = '#3F9150'; ell(ctx, w * 0.5, h * 0.12, w * 0.42, 54); ctx.fill(); ctx.stroke();
      for (const l of this.leaves) { ctx.fillStyle = '#5DBB4C'; ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(Math.sin(this.t * 3 + l.s)); ell(ctx, 0, 0, 10, 5); ctx.fill(); ctx.stroke(); ctx.restore(); }
      const gx = Math.max(60, Math.min(w - 60, this.gx)), hy = h * 0.42;
      ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.moveTo(gx - 10, hy + 10); ctx.lineTo(gx - 30, h * 0.8); ctx.lineTo(gx + 10, h * 0.8); ctx.lineTo(gx + 12, hy + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      rr(ctx, gx - 60, h * 0.78, 120, 56, 22); ctx.fill(); ctx.stroke();
      ell(ctx, gx, hy, 26, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#A0662C'; for (const [dx, dy] of [[-8, 40], [4, 80], [-6, 120], [-30, h * 0.36]]) { ell(ctx, gx + dx, hy + dy, 6, 5); ctx.fill(); }
      ctx.fillStyle = OUT; ell(ctx, gx + 8, hy - 4, 3, 3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(gx - 8, hy - 16); ctx.lineTo(gx - 10, hy - 30); ctx.moveTo(gx + 6, hy - 16); ctx.lineTo(gx + 6, hy - 30); ctx.stroke();
      // a fullness bar
      ctx.fillStyle = 'rgba(255,255,255,.7)'; rr(ctx, 20, h - 40, 200, 18, 9); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#7FD17A'; rr(ctx, 22, h - 38, 196 * Math.min(1, this.fed / this.need), 14, 7); ctx.fill();
    }
    this.pops.draw(ctx, 1 / 60, text);
  }
}
