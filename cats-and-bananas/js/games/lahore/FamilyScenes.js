// 👨‍👩‍👧 Little games with Ayesha's family (in their home):
//   🍮 KheerScene:    cook kheer with Nani, step by step (and keep stirring so it doesn't stick!)
//   🔵 MarblesScene:  Ali's marbles: flick your shooter to knock marbles out of the ring
//   🛺 RickshawScene: help Abbu fix his rickshaw (pump the tyre, tighten the bolts, wipe the lamp)
// Each helps the family (❤️) and counts towards the rooftop sleepover.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';
import { lahoreSave } from '../../world/FoodUI.js';

const NANI = { pitch: 1.15, speed: 0.85, flavour: 'soft' };
const ALI = { pitch: 1.6, speed: 1.25, flavour: 'squeaky' };
const ABBU = { pitch: 0.8, speed: 1, flavour: 'deep' };
// counts a family help once per game
export function helpFamily(id) {
  const st = lahoreSave(); st.family ||= [];
  if (!st.family.includes(id)) { st.family.push(id); Save.write(); return true; }
  return false;
}
export const ROOF_NEEDS = 2;

// ---------- 🍮 kheer with Nani ----------
const STEPS = [['rice', '🍚', 'Wash the rice'], ['milk', '🥛', 'Pour the milk'], ['stir', '🥄', 'Stir, stir, stir!'], ['sugar', '🍬', 'Add the sugar'], ['elaichi', '🌿', 'A pinch of cardamom'], ['nuts', '🥜', 'Pistachios on top']];
export class KheerScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Kheer with Nani'; this.icon = '🍮'; this.gameId = 'kheer'; this.sceneName = 'kheer'; this.hint = 'Nani says what comes next. Tap the right thing!'; }
  async start() {
    this.pops = new Pops(); this.i = 0; this.oops = 0; this.stir = 0; this.ang = null; this.thick = 0; this.add = [];
    Voice.say('Aao beta, let’s make kheer together!', NANI);
    this.stepBtns();
  }
  stepBtns() {
    const { w, h } = this.game.view, order = [...STEPS.keys()].filter(k => k !== 2).sort((a, b) => (a * 7) % 5 - (b * 7) % 5), bw = Math.min(140, (w - 40) / order.length - 10);
    this.btns = this.i === 2 ? [] : order.map((k, n) => ({ x: w / 2 - order.length * (bw + 10) / 2 + n * (bw + 10), y: h - 88, w: bw, h: 62, label: `${STEPS[k][1]} ${STEPS[k][0]}`, size: bw < 110 ? 13 : 16, fn: () => this.pick(k) }));
    this.say(`Step ${this.i + 1} of ${STEPS.length}: ${STEPS[this.i][2]}`);
    if (this.i === 2) this.tip('Draw circles in the pot to stir!');
  }
  pick(k) {
    if (k !== this.i) { this.oops++; Audio.sfx('oops'); this.pops.add(`Not yet! First: ${STEPS[this.i][1]}`, this.game.view.w / 2, 120, '#fff', 22); return; }
    Audio.sfx(k === 1 ? 'gulp' : 'pop'); this.add.push(k); this.i++;
    if (this.i >= STEPS.length) return this.end();
    this.stepBtns();
  }
  get pot() { const { w, h } = this.game.view; return { x: w / 2, y: h * 0.5, r: Math.min(130, h * 0.24) }; }
  onDown(p) { if (this.i === 2 && p) this.ang = Math.atan2(p.y - this.pot.y, p.x - this.pot.x); if (this.i === 2 && !p) this.stir += 0.5; }
  onDrag(p) {
    if (this.i !== 2 || this.ang == null) return;
    const a = Math.atan2(p.y - this.pot.y, p.x - this.pot.x); let d = a - this.ang; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    this.stir += Math.abs(d) / (2 * Math.PI); this.ang = a;
  }
  update(dt) {
    super.update(dt);
    if (this.i === 2 && !this.done) {
      this.thick = Math.min(1, this.stir / (this.little ? 4 : 6));
      if (Math.random() < dt * 4) Audio.tone(300 + Math.random() * 40, 0.05, { vol: 0.03 });
      if (this.thick >= 1) { Audio.sfx('chime'); this.pops.add('Nice and creamy! 🍮', this.pot.x, 120, '#FFE06B', 26); Voice.say('Shabash! Now the sugar.', NANI); this.i = 3; this.tip(''); this.stepBtns(); }
    }
  }
  end() {
    this.btns = []; const stars = this.oops === 0 ? 3 : this.oops <= 2 ? 2 : 1;
    const st = lahoreSave(); if (!st.food.tasted.includes('kheer')) st.food.tasted.push('kheer');
    helpFamily('kheer'); Voice.say('Mashallah! The best kheer in Lahore!', NANI); learnPhrase('ur', 'shukriya', { quiet: true });
    this.finish({ stars, title: '🍮 Nani’s kheer!', quest: 'kheer', lines: ['Nani: “When I was little, my Nani taught me this. Now I taught you!”', '❤️ The family loves you a little more.'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, P = this.pot, t = this.t;
    ctx.fillStyle = '#FFF4E0'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#B9835B'; ctx.fillRect(0, h * 0.72, w, h);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#FF9F1C' : '#FFD84D'; ell(ctx, P.x - P.r * 0.6 + i * P.r * 0.24, P.y + P.r * 0.85 + Math.sin(t * 14 + i) * 3, 9, 14); ctx.fill(); }
    ctx.fillStyle = '#9AA3AD'; ell(ctx, P.x, P.y, P.r + 12, (P.r + 12) * 0.55); ctx.fill(); ctx.stroke();
    ctx.fillStyle = this.add.includes(1) ? `rgb(${255},${248 - this.thick * 20},${230 - this.thick * 50})` : '#6B7480'; ell(ctx, P.x, P.y, P.r, P.r * 0.5); ctx.fill();
    if (this.add.includes(0)) { ctx.fillStyle = '#FFFFFF'; for (let k = 0; k < 30; k++) { const a = k * 2.4 + (this.i === 2 ? this.stir * 3 : 0), r = (k * 37 % 100) / 100 * P.r * 0.85; ell(ctx, P.x + Math.cos(a) * r, P.y + Math.sin(a) * r * 0.5, 3, 2); ctx.fill(); } }
    if (this.add.includes(5)) { ctx.fillStyle = '#7FC35A'; for (let k = 0; k < 14; k++) { ell(ctx, P.x + Math.cos(k * 1.7) * P.r * 0.5, P.y + Math.sin(k * 1.7) * P.r * 0.25, 4, 2.5); ctx.fill(); } }
    if (this.i === 2) { ctx.fillStyle = 'rgba(255,255,255,.7)'; rr(ctx, P.x - 100, P.y - P.r - 50, 200, 18, 9); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFD84D'; rr(ctx, P.x - 98, P.y - P.r - 48, 196 * this.thick, 14, 7); ctx.fill(); text(ctx, '🥄 stir in circles!', P.x, P.y - P.r - 70, { size: 18 }); }
    ctx.font = '64px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👵', w * 0.12, h * 0.6);
    this.drawBtns(ctx, text); this.pops.draw(ctx, 1 / 60, text);
  }
}

// ---------- 🔵 marbles with Ali ----------
export class MarblesScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Marbles with Ali'; this.icon = '🔵'; this.gameId = 'marbles'; this.sceneName = 'marbles'; this.hint = 'Pull back from your shooter and let go to flick it!'; }
  async start() {
    this.pops = new Pops(); this.shots = this.little ? 8 : 6; this.out = 0;
    const R = this.ring, cols = ['#E25C5C', '#5BC0FF', '#FFD84D', '#7FD17A', '#C58CFF', '#FF8FB1', '#FFB02E'];
    this.mb = cols.map((c, i) => ({ x: R.x + Math.cos(i * 0.9) * R.r * 0.4 * (i % 2 ? 1 : 0.5), y: R.y + Math.sin(i * 0.9) * R.r * 0.4 * (i % 2 ? 1 : 0.5), vx: 0, vy: 0, c, r: 12 }));
    this.reset(); Voice.say('Kanchay! Let’s play marbles!', ALI); this.say(`Shots left: ${this.shots}`);
  }
  get ring() { const { w, h } = this.game.view; return { x: w / 2, y: h * 0.5, r: Math.min(170, h * 0.36) }; }
  reset() { const R = this.ring; this.sh = { x: R.x, y: R.y + R.r + 40, vx: 0, vy: 0, r: 15, c: '#FFFFFF' }; this.aiming = false; this.moving = false; }
  onDown(p) {
    if (this.moving || this.done) return;
    if (!p) { this.flick(0, -900); return; }
    if (Math.hypot(p.x - this.sh.x, p.y - this.sh.y) < 70) { this.aiming = true; this.pull = p; }
  }
  onDrag(p) { if (this.aiming) this.pull = p; }
  onUp() { if (!this.aiming) return; this.aiming = false; const dx = this.sh.x - this.pull.x, dy = this.sh.y - this.pull.y, m = Math.min(160, Math.hypot(dx, dy)); if (m < 15) return; this.flick(dx / Math.hypot(dx, dy) * m * 7, dy / Math.hypot(dx, dy) * m * 7); }
  flick(vx, vy) { this.sh.vx = vx; this.sh.vy = vy; this.moving = true; this.shots--; Audio.sfx('click'); this.say(`Shots left: ${this.shots}`); }
  update(dt) {
    super.update(dt);
    if (!this.moving || this.done) return;
    const all = [this.sh, ...this.mb.filter(m => !m.gone)], R = this.ring;
    for (let s = 0; s < 4; s++) {
      for (const m of all) { m.x += m.vx * dt / 4; m.y += m.vy * dt / 4; }
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), md = a.r + b.r;
        if (d < md && d > 0) { const nx = dx / d, ny = dy / d, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rel > 0) { a.vx -= rel * nx; a.vy -= rel * ny; b.vx += rel * nx; b.vy += rel * ny; Audio.tone(1600, 0.03, { type: 'triangle', vol: 0.1 }); } const o = (md - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; }
      }
    }
    let still = true;
    for (const m of all) { const f = Math.pow(0.25, dt); m.vx *= f; m.vy *= f; if (Math.hypot(m.vx, m.vy) < 8) { m.vx = 0; m.vy = 0; } else still = false; }
    for (const m of this.mb) if (!m.gone && Math.hypot(m.x - R.x, m.y - R.y) > R.r + 4) { m.gone = true; this.out++; Audio.sfx('chime'); this.pops.add('Out! ✨', m.x, m.y - 30, '#FFE06B', 24); }
    if (still) {
      this.moving = false;
      if (this.mb.every(m => m.gone) || this.shots <= 0) return this.end();
      this.reset();
    }
  }
  end() {
    const n = this.mb.length, stars = this.out >= n - 1 ? 3 : this.out >= 3 ? 2 : 1;
    helpFamily('marbles'); Voice.say(this.out >= 4 ? 'Wah! You’re a marble champion!' : 'Again! Again!', ALI);
    this.finish({ stars, title: '🔵 Marbles!', quest: 'marbles', lines: [`${this.out} of ${n} marbles knocked out`, 'Ali: “You can keep the shiny blue one!”'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, R = this.ring;
    ctx.fillStyle = '#D9B98A'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8A6A44'; ctx.lineWidth = 4; ell(ctx, R.x, R.y, R.r, R.r); ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    for (const m of [...this.mb.filter(m => !m.gone || Math.hypot(m.x - R.x, m.y - R.y) < R.r + 300), this.sh]) { ctx.fillStyle = m.c; ell(ctx, m.x, m.y, m.r, m.r); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, m.x - m.r * 0.35, m.y - m.r * 0.35, m.r * 0.3, m.r * 0.3); ctx.fill(); }
    if (this.aiming) { ctx.strokeStyle = 'rgba(122,59,42,.6)'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(this.sh.x, this.sh.y); ctx.lineTo(this.sh.x + (this.sh.x - this.pull.x) * 1.5, this.sh.y + (this.sh.y - this.pull.y) * 1.5); ctx.stroke(); ctx.setLineDash([]); }
    ctx.font = '56px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👦', w * 0.88, h * 0.7);
    this.pops.draw(ctx, 1 / 60, text);
  }
}

// ---------- 🛺 fix Abbu's rickshaw ----------
export class RickshawScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Fix Abbu’s Rickshaw'; this.icon = '🛺'; this.gameId = 'fixride'; this.sceneName = 'fixride'; this.hint = 'Tap each glowing problem to fix it!'; }
  async start() {
    this.pops = new Pops(); this.t0 = 0;
    this.jobs = [{ id: 'tyre', icon: '🛞', need: this.little ? 4 : 8, n: 0, say: 'Pump pump pump!' }, { id: 'bolt1', icon: '🔩', need: 3, n: 0, say: 'Tight!' }, { id: 'bolt2', icon: '🔩', need: 3, n: 0, say: 'Tight!' }, { id: 'lamp', icon: '💡', need: 5, n: 0, say: 'Shiny!' }, { id: 'horn', icon: '📯', need: 1, n: 0, say: 'Paaa-paaa!' }];
    Voice.say('Arey, my rickshaw is so tired! Will you help?', ABBU); this.say('0 of 5 fixed');
  }
  get spots() { const { w, h } = this.game.view, x = w / 2, y = h * 0.6; return { tyre: [x - 120, y + 50], bolt1: [x - 20, y + 10], bolt2: [x + 60, y + 10], lamp: [x + 170, y - 40], horn: [x + 150, y - 100] }; }
  onDown(p) {
    if (this.done) return;
    const S = this.spots;
    const j = p ? this.jobs.find(o => o.n < o.need && Math.hypot(S[o.id][0] - p.x, S[o.id][1] - p.y) < 50) : this.jobs.find(o => o.n < o.need);
    if (!j) return;
    j.n++; Audio.tone(j.id === 'horn' ? 330 : 500 + j.n * 60, j.id === 'horn' ? 0.4 : 0.06, { type: j.id === 'horn' ? 'sawtooth' : 'square', vol: 0.08 });
    if (j.n >= j.need) { Audio.sfx('chime'); this.pops.add(`${j.icon} ${j.say}`, S[j.id][0], S[j.id][1] - 50, '#FFE06B', 22); }
    const fixed = this.jobs.filter(o => o.n >= o.need).length; this.say(`${fixed} of 5 fixed`);
    if (fixed === 5) setTimeout(() => this.end(), 700);
  }
  update(dt) { super.update(dt); if (!this.done) this.t0 += dt; }
  end() {
    const stars = this.t0 < 25 ? 3 : this.t0 < 45 ? 2 : 1;
    helpFamily('rickshaw'); const st = lahoreSave(); st.freeRides = true; Save.write();
    Voice.say('Shukriya! Now every ride with me is free!', ABBU); learnPhrase('ur', 'shukriya', { quiet: true });
    this.finish({ stars, title: '🛺 Good as new!', quest: 'fixride', lines: ['Abbu: “Shukriya, mechanic! Your rickshaw rides are FREE now!”', '🛺 Rickshaws in Lahore cost nothing for you from now on.'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, x = w / 2, y = h * 0.6, S = this.spots, fixed = this.jobs.every(o => o.n >= o.need);
    ctx.fillStyle = '#FFF4E0'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#C9B48E'; ctx.fillRect(0, y + 90, w, h);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.save(); ctx.translate(x, y + (fixed ? Math.sin(t * 20) * 2 : 0));
    ctx.fillStyle = '#3FAE5A'; rr(ctx, -170, -110, 300, 130, 30); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD84D'; rr(ctx, -190, -140, 330, 30, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#BFE9FF'; rr(ctx, 60, -100, 80, 60, 10); ctx.fill(); ctx.stroke();
    for (const [wx, flat] of [[-120, this.jobs[0].n < this.jobs[0].need], [90, false]]) { ctx.fillStyle = '#2B2D42'; ctx.beginPath(); ctx.ellipse(wx, 50 + (flat ? 6 : 0), 36, flat ? 26 : 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9AA3AD'; ell(ctx, wx, 50 + (flat ? 6 : 0), 12, flat ? 9 : 12); ctx.fill(); }
    ctx.restore();
    for (const j of this.jobs) { const [sx, sy] = S[j.id], done = j.n >= j.need; if (!done) { ctx.fillStyle = `rgba(255,220,80,${0.35 + Math.sin(t * 5) * 0.2})`; ell(ctx, sx, sy, 34, 34); ctx.fill(); } ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(done ? '✅' : j.icon, sx, sy); if (!done && j.need > 1) text(ctx, `${j.n}/${j.need}`, sx, sy + 32, { size: 13 }); }
    if (this.jobs[3].n >= this.jobs[3].need) { ctx.fillStyle = 'rgba(255,240,150,.4)'; ctx.beginPath(); ctx.moveTo(S.lamp[0], S.lamp[1]); ctx.lineTo(w, S.lamp[1] - 60); ctx.lineTo(w, S.lamp[1] + 60); ctx.closePath(); ctx.fill(); }
    ctx.font = '60px sans-serif'; ctx.fillText('👨', w * 0.1, h * 0.55);
    this.pops.draw(ctx, 1 / 60, text);
  }
}
