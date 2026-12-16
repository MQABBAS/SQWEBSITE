// 🏃 Lahore street and park sports: kabaddi (a friendly tag game), polo on a pony (side view)
// and gilli-danda (flick the little stick up, then hit it far). Everything is gentle: no tackles,
// nobody falls off, and you can't really lose, only score fewer stars.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Input } from '../../core/Input.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text, cloud } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';
import { lahoreSave } from '../../world/FoodUI.js';

const KID = { pitch: 1.35, speed: 1.15, flavour: 'bubbly' };
const NUMS = ['ek', 'do', 'teen', 'chaar', 'paanch', 'chay', 'saat', 'aath', 'nau', 'das'];
const NUM_ID = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10'];
const keyDir = () => ({ x: (Input.dir.right ? 1 : 0) - (Input.dir.left ? 1 : 0), y: (Input.dir.down ? 1 : 0) - (Input.dir.up ? 1 : 0) });
function person(ctx, x, y, col, s = 1, face = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * face, s); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.fillStyle = 'rgba(40,20,0,.18)'; ell(ctx, 0, 2, 16, 5); ctx.fill();
  ctx.fillStyle = col; rr(ctx, -11, -34, 22, 30, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#C98E62'; ell(ctx, 0, -44, 11, 11); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3A2A1A'; ctx.beginPath(); ctx.arc(0, -47, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = OUT; ell(ctx, 4, -44, 1.6, 2); ctx.fill();
  ctx.restore();
}

// ───────────────────────────── 🤼 KABADDI ─────────────────────────────
// Raid the other half: chant "Kabaddi, kabaddi…" (your breath bar), tag the defenders, and get
// back over the middle line before your breath runs out. Defenders hold hands to block the way
// home; if two of them touch you at once the raid is stopped (no tackles, just a friendly "Stop!").
export class KabaddiScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Kabaddi in the park'; this.icon = '🤼'; this.gameId = 'kabaddi'; this.sceneName = 'kabaddi'; this.song = 'lahore'; this.hint = 'Hold where you want to run (or arrow keys). Tag the blue team and get back over the line before your breath runs out!'; }
  async start() {
    const { w, h } = this.game.view;
    this.pops = new Pops(); this.raid = 0; this.raids = this.little ? 4 : 5; this.points = 0; this.stopped = 0;
    this.court = { x: w * 0.08, y: 112, w: w * 0.84, h: h - 182 }; this.mid = this.court.x + this.court.w / 2;
    this.newRaid();
    Voice.say('Aao! Kabaddi!', KID); learnPhrase('ur', 'aao', { quiet: true });
  }
  newRaid() {
    const C = this.court, n = this.little ? 3 : this.pro ? 6 : 4;
    this.me = { x: this.mid - 90, y: C.y + C.h / 2 };
    this.defs = Array.from({ length: n }, (_, i) => ({ x: C.x + C.w * (0.62 + (i % 2) * 0.18), y: C.y + C.h * (0.15 + i * 0.7 / Math.max(1, n - 1)), tagged: false, vx: 0, vy: 0 }));
    this.breath = this.little ? 9 : this.pro ? 5.5 : 7; this.maxBreath = this.breath; this.tags = 0; this.inRaid = false; this.over = false; this.chantT = 0;
    this.say(`Raid ${this.raid + 1} of ${this.raids} · ⭐ ${this.points}`);
  }
  endRaid(home) {
    if (this.over) return; this.over = true;
    if (home && this.tags) { this.points += this.tags; this.pops.add(`+${this.tags} Shabash! 🎉`, this.me.x, this.me.y - 60, '#FFE06B', 30); Audio.sfx('fanfare'); Voice.say('Shabash!', KID); }
    else if (home) this.pops.add('Safe! Tag someone next time 😉', this.me.x, this.me.y - 60, '#fff', 24);
    else { this.stopped++; this.pops.add(this.breath <= 0 ? 'Out of breath! 😮‍💨' : 'Stopped! Friendly block 🤝', this.me.x, this.me.y - 60, '#fff', 26); Audio.sfx('oops'); }
    this.raid++;
    setTimeout(() => { if (this.done) return; if (this.raid >= this.raids) this.end(); else this.newRaid(); }, 1300);
  }
  update(dt) {
    super.update(dt); if (this.done || !this.me) return;
    const C = this.court, me = this.me;
    if (!this.over) {
      let dx = 0, dy = 0; const k = keyDir();
      if (k.x || k.y) { dx = k.x; dy = k.y; } else if (this.down && this.ptr) { dx = this.ptr.x - me.x; dy = this.ptr.y - me.y; }
      const d = Math.hypot(dx, dy); if (d > 6) { const sp = (this.little ? 230 : 260) * dt; me.x += dx / d * sp; me.y += dy / d * sp; }
      me.x = Math.max(C.x + 14, Math.min(C.x + C.w - 14, me.x)); me.y = Math.max(C.y + 14, Math.min(C.y + C.h - 4, me.y));
      const across = me.x > this.mid;
      if (across) {
        this.inRaid = true; this.breath -= dt;
        if ((this.chantT -= dt) <= 0) { this.chantT = 0.55; Audio.tone(this.chantT > 0 ? 330 : 300, 0.08, { vol: 0.05 }); this.pops.add('kabaddi…', me.x, me.y - 70, 'rgba(255,255,255,.9)', 16); }
        if (this.breath <= 0) return this.endRaid(false);
      } else if (this.inRaid) return this.endRaid(true);
      // defenders: free ones shuffle between you and the middle line; tagged ones jog to the side
      let touching = 0;
      for (const o of this.defs) {
        if (o.tagged) { o.x += (C.x + C.w - 20 - o.x) * dt * 1.5; continue; }
        const tx = across ? Math.min(me.x - 10, this.mid + 70) + 40 : C.x + C.w * 0.7, ty = across ? me.y + (o.y - me.y) * 0.4 : o.y;
        const sp = (this.little ? 50 : this.pro ? 120 : 85) * (this.tags ? 1.25 : 1);
        const ddx = tx - o.x, ddy = ty - o.y, dd = Math.hypot(ddx, ddy); if (dd > 4) { o.x += ddx / dd * sp * dt; o.y += ddy / dd * sp * dt; }
        o.x = Math.max(this.mid + 20, o.x);
        if (Math.hypot(o.x - me.x, o.y - me.y) < 34) {
          touching++;
          if (!o.tagged && across && !o.justBumped) { o.tagged = true; this.tags++; Audio.sfx('pop'); this.pops.add('Tag! ✋', o.x, o.y - 60, '#FFE06B', 24); }
        }
      }
      if (touching >= 2 && across && !this.little) {
        const free = this.defs.filter(o => !o.tagged && Math.hypot(o.x - me.x, o.y - me.y) < 40).length;
        if (free >= 2) return this.endRaid(false);
      }
    }
  }
  end() {
    const p = this.points, best = this.raids * 2, stars = p >= best ? 3 : p >= best / 2 ? 2 : 1;
    const st = lahoreSave(); st.kabaddi = Math.max(st.kabaddi || 0, p); Save.write();
    this.finish({ stars, title: '🤼 Kabaddi champions!', quest: 'kabaddi', lines: [`${p} points in ${this.raids} raids`, 'Kabaddi is a tag game that has been played in Punjab for a very, very long time. Shabash!'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, C = this.court, t = this.t;
    ctx.fillStyle = '#9ED27A'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { ctx.fillStyle = '#4FA84A'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, (i * 97) % w, 40 + (i % 3) * 12, 40, 26); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#E6C48E'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(ctx, C.x, C.y, C.w, C.h, 10); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(this.mid, C.y); ctx.lineTo(this.mid, C.y + C.h); ctx.stroke();
    ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(this.mid + 70, C.y); ctx.lineTo(this.mid + 70, C.y + C.h); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, 'YOUR SIDE', C.x + C.w * 0.25, C.y + 22, { size: 16, color: 'rgba(255,255,255,.9)' });
    text(ctx, 'RAID SIDE', C.x + C.w * 0.75, C.y + 22, { size: 16, color: 'rgba(255,255,255,.9)' });
    const list = [...this.defs.map(o => [o.y, () => person(ctx, o.x, o.y, o.tagged ? '#B9C7D6' : '#4F8FE8', 1, -1)]), [this.me.y, () => person(ctx, this.me.x, this.me.y - (this.down ? Math.abs(Math.sin(t * 12)) * 3 : 0), '#E8504F', 1.1, 1)]];
    list.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    // linked hands between free defenders
    const free = this.defs.filter(o => !o.tagged); ctx.strokeStyle = 'rgba(79,143,232,.6)'; ctx.lineWidth = 3;
    for (let i = 1; i < free.length; i++) if (Math.hypot(free[i].x - free[i - 1].x, free[i].y - free[i - 1].y) < 110) { ctx.beginPath(); ctx.moveTo(free[i - 1].x, free[i - 1].y - 22); ctx.lineTo(free[i].x, free[i].y - 22); ctx.stroke(); }
    // breath bar
    const bw = 220, f = Math.max(0, this.breath / this.maxBreath);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, w / 2 - bw / 2, 76, bw, 22, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = f > 0.35 ? '#5BC0FF' : '#FF7A59'; rr(ctx, w / 2 - bw / 2 + 3, 79, (bw - 6) * f, 16, 8); ctx.fill();
    text(ctx, `💨 breath · tags ${this.tags}`, w / 2 + bw / 2 + 80, 87, { size: 16 });
    this.pops.draw(ctx, 1 / 60, text);
  }
}

// ───────────────────────────── 🐎 POLO ─────────────────────────────
// A side view. Hold left or right to ride (or arrow keys); tap the ball when it's by your
// mallet (or press Space) to hit it towards the yellow goal on the right. One friendly chukka.
export class PoloScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Pony polo'; this.icon = '🐎'; this.gameId = 'polo'; this.sceneName = 'polo'; this.song = 'lahore'; this.hint = 'Hold left or right to ride. Tap when the ball is by your mallet to hit it into the goal on the right!'; }
  async start() {
    const { w, h } = this.game.view;
    this.pops = new Pops(); this.FW = w * 2.6; this.gy = h * 0.8; this.left = this.little ? 75 : 60; this.goals = 0; this.theirs = 0;
    this.me = { x: this.FW * 0.4, v: 0, f: 1, swing: 0 }; this.foe = { x: this.FW * 0.62, v: 0, f: -1, swing: 0 };
    this.ball = { x: this.FW / 2, y: this.gy - 8, vx: 0, vy: 0 }; this.cam = 0;
    this.say(`⏱️ ${this.left}s · ⚽ 0 – 0`);
  }
  hit(r, dir) {
    const b = this.ball; if (Math.abs(b.x - (r.x + r.f * 46)) > (this.little ? 60 : 42) || b.y < this.gy - 60) return false;
    b.vx = dir * (this.little ? 520 : 600) + r.v * 0.6; b.vy = -180 - Math.random() * 120; r.swing = 1; Audio.sfx('whoosh'); return true;
  }
  onDown(p) {
    if (this.done) return;
    if (!p) { if (this.hit(this.me, 1)) this.pops.add('Thwack!', this.me.x - this.cam, this.gy - 120, '#fff', 22); return; }
    if (Math.abs(p.x - (this.ball.x - this.cam)) < 90 && Math.abs(p.y - this.ball.y) < 120) { if (this.hit(this.me, 1)) this.pops.add('Thwack!', p.x, p.y - 40, '#fff', 22); }
  }
  goal(mine) {
    const { w } = this.game.view;
    if (mine) { this.goals++; Voice.say('Goal! Shabash!', KID); Audio.sfx('fanfare'); this.pops.add('GOAL! ⭐', w / 2, 160, '#FFE06B', 40); }
    else { this.theirs++; Audio.sfx('oops'); this.pops.add('Their goal. Go again!', w / 2, 160, '#fff', 26); }
    Object.assign(this.ball, { x: this.FW / 2, y: this.gy - 8, vx: 0, vy: 0 }); this.me.x = this.FW * 0.4; this.foe.x = this.FW * 0.62;
  }
  update(dt) {
    super.update(dt); if (this.done || !this.me) return;
    const { w } = this.game.view, me = this.me, foe = this.foe, b = this.ball;
    this.left -= dt; this.say(`⏱️ ${Math.max(0, Math.ceil(this.left))}s · ⚽ ${this.goals} – ${this.theirs}`);
    if (this.left <= 0) return this.end();
    let want = 0; const k = keyDir();
    if (k.x) want = k.x; else if (this.down && this.ptr) want = Math.sign(this.ptr.x + this.cam - me.x) * (Math.abs(this.ptr.x + this.cam - me.x) > 30 ? 1 : 0);
    me.v += (want * 340 - me.v) * Math.min(1, dt * 3); me.x = Math.max(80, Math.min(this.FW - 80, me.x + me.v * dt)); if (want) me.f = want;
    if (Input.pressed?.has?.('jump')) this.hit(me, 1);
    // the other rider wants the ball too, but rides a bit slower
    const fx = b.x + 40, fv = (this.little ? 150 : this.pro ? 290 : 220) * Math.sign(fx - foe.x) * (Math.abs(fx - foe.x) > 20 ? 1 : 0);
    foe.v += (fv - foe.v) * Math.min(1, dt * 2); foe.x += foe.v * dt; foe.f = -1;
    if (Math.random() < dt * (this.little ? 0.6 : 1.4)) this.hit(foe, -1);
    me.swing = Math.max(0, me.swing - dt * 3); foe.swing = Math.max(0, foe.swing - dt * 3);
    // the ball bounces and rolls on the grass
    b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y > this.gy - 8) { b.y = this.gy - 8; b.vy *= -0.35; b.vx *= 0.97; } b.vx *= 1 - dt * 0.6;
    if (b.x > this.FW - 60) this.goal(true); else if (b.x < 60) this.goal(false);
    this.cam += (Math.max(0, Math.min(this.FW - w, (me.x + b.x) / 2 - w / 2)) - this.cam) * Math.min(1, dt * 4);
  }
  end() {
    const stars = this.goals >= 3 ? 3 : this.goals >= 1 ? 2 : 1;
    const st = lahoreSave(); st.polo = Math.max(st.polo || 0, this.goals); Save.write();
    this.finish({ stars, title: this.goals > this.theirs ? '🐎 You won the chukka!' : '🐎 What a ride!', quest: 'polo', lines: [`Goals ${this.goals} – ${this.theirs}`, 'A chukka is one part of a polo match. Your pony loved it!'] });
  }
  rider(ctx, r, col, t) {
    const x = r.x - this.cam, y = this.gy, run = Math.abs(r.v) > 20, bob = run ? Math.abs(Math.sin(t * 12 + r.x)) * 4 : 0;
    ctx.save(); ctx.translate(x, y - bob); ctx.scale(r.f, 1); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.fillStyle = 'rgba(40,20,0,.18)'; ctx.restore(); ell(ctx, x, y + 2, 50, 7); ctx.fill();
    ctx.save(); ctx.translate(x, y - bob); ctx.scale(r.f, 1); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    const lg = run ? Math.sin(t * 14 + r.x) * 10 : 0;
    ctx.fillStyle = '#8A5A3A'; for (const [lx, s] of [[-26, 1], [-16, -1], [18, 1], [28, -1]]) { ctx.save(); ctx.translate(lx, -34); ctx.rotate(lg * s * 0.03); rr(ctx, -3, 0, 6, 34, 3); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = '#A9714A'; ell(ctx, 0, -46, 40, 18); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, -54); ctx.lineTo(46, -82); ctx.lineTo(60, -74); ctx.lineTo(40, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ell(ctx, 56, -78, 12, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = OUT; ell(ctx, 58, -81, 1.6, 1.6); ctx.fill();
    ctx.fillStyle = '#5A3A26'; ctx.beginPath(); ctx.moveTo(-38, -52); ctx.quadraticCurveTo(-56, -40, -50, -20); ctx.lineTo(-42, -44); ctx.fill();
    // the rider and the mallet
    ctx.fillStyle = col; rr(ctx, -10, -96, 20, 34, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C98E62'; ell(ctx, 0, -106, 10, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -108, 11, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(8, -80); ctx.rotate(0.5 - r.swing * 1.8); ctx.strokeStyle = '#6B4A2A'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 76); ctx.stroke(); ctx.fillStyle = '#6B4A2A'; rr(ctx, -10, 72, 22, 8, 3); ctx.fill(); ctx.restore();
    ctx.restore();
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, gy = this.gy;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8ED0F5'); g.addColorStop(1, '#E3F4FF'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) cloud(ctx, ((i * 330 - this.cam * 0.2) % (w + 300) + w + 300) % (w + 300) - 150, 60 + i * 30, 0.9);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    for (let i = -1; i < 12; i++) { const x = i * 160 - (this.cam * 0.5) % 160; ctx.fillStyle = '#4FA84A'; ell(ctx, x, gy - 70, 70, 40); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#FFF8EA'; for (let i = 0; i < 30; i++) { const x = i * 90 - (this.cam * 0.8) % 90; rr(ctx, x, gy - 30, 6, 30, 2); ctx.fill(); }
    ctx.fillStyle = '#7FCB5F'; ctx.fillRect(0, gy, w, h - gy); ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    for (const [gx, c] of [[60, '#4F8FE8'], [this.FW - 60, '#FFD84D']]) { const x = gx - this.cam; if (x < -40 || x > w + 40) continue; ctx.fillStyle = c; ctx.strokeStyle = OUT; ctx.lineWidth = 3; for (const dz of [-14, 14]) { rr(ctx, x + dz - 5, gy - 110, 10, 112, 4); ctx.fill(); ctx.stroke(); } }
    this.rider(ctx, this.foe, '#4F8FE8', t); this.rider(ctx, this.me, '#E8504F', t);
    const b = this.ball; ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ell(ctx, b.x - this.cam, b.y, 9, 9); ctx.fill(); ctx.stroke();
    // which way to the goal
    text(ctx, 'Goal ➡', w - 80, 84, { size: 20, color: '#fff' });
    this.pops.draw(ctx, 1 / 60, text);
  }
}

// ───────────────────────────── 🏏 GILLI-DANDA ─────────────────────────────
// Tap once to flick the little gilli up into the air, then tap again to hit it while it's
// high. The higher it is when you hit it, the further it flies. Count the danda-lengths in Urdu!
export class GilliScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Gilli-danda'; this.icon = '🥢'; this.gameId = 'gilli'; this.sceneName = 'gilli'; this.song = 'lahore'; this.hint = 'Tap to flick the gilli up, then tap again to hit it when it’s high!'; }
  async start() {
    this.pops = new Pops(); this.turn = 0; this.turns = this.little ? 4 : 3; this.total = 0; this.best = 0; this.reset();
  }
  reset() { this.phase = 'ready'; this.g = { x: 0, y: 0, vy: 0, vx: 0, rot: 0 }; this.swing = 0; this.say(`Hit ${this.turn + 1} of ${this.turns} · ${this.total} lengths`); }
  onDown() {
    if (this.done) return;
    if (this.phase === 'ready') { this.phase = 'up'; this.g.vy = -720; Audio.sfx('pop'); return; }
    if (this.phase === 'up') {
      this.swing = 1; const hgt = -this.g.y, q = Math.min(1, hgt / 150), sweet = this.little ? Math.max(q, 0.5) : q;
      if (hgt < 10) { this.pops.add('Too late!', this.game.view.w * 0.25, 200, '#fff', 24); Audio.sfx('oops'); this.score(0); return; }
      const n = Math.max(1, Math.min(10, Math.round(sweet * 10 * (0.85 + Math.random() * 0.15))));
      this.phase = 'fly'; this.g.vx = 120 + n * 95; this.g.vy = -320 - n * 25; this.n = n; Audio.sfx('whoosh');
    }
  }
  score(n) {
    this.phase = 'land'; this.total += n; this.best = Math.max(this.best, n); this.turn++;
    if (n) { const w = NUMS[n - 1]; this.pops.add(`${w}! (${n})`, this.game.view.w / 2, 150, '#FFE06B', 36); Voice.say(`${w}!`, KID); learnPhrase('ur', NUM_ID[n - 1], { quiet: true }); }
    setTimeout(() => { if (this.done) return; if (this.turn >= this.turns) this.end(); else this.reset(); }, 1400);
  }
  update(dt) {
    super.update(dt); if (this.done || !this.g) return;
    const g = this.g; this.swing = Math.max(0, this.swing - dt * 4);
    if (this.phase === 'up') { g.vy += 1500 * dt; g.y += g.vy * dt; g.rot += dt * 12; if (g.y >= 0) { g.y = 0; this.pops.add('It dropped! Tap sooner', this.game.view.w * 0.25, 200, '#fff', 22); this.score(0); } }
    if (this.phase === 'fly') { g.vy += 700 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.rot += dt * 16; if (g.y >= 0) { g.y = 0; this.score(this.n); } }
  }
  end() {
    const avg = this.total / this.turns, stars = avg >= 7 ? 3 : avg >= 4 ? 2 : 1;
    const st = lahoreSave(); st.gilli = Math.max(st.gilli || 0, this.best); Save.write();
    this.finish({ stars, title: '🥢 Gilli-danda star!', quest: 'gilli', lines: [`${this.total} danda-lengths in ${this.turns} hits (best: ${NUMS[Math.max(0, this.best - 1)]})`, 'You counted in Urdu: ek, do, teen…'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, gy = h * 0.78, t = this.t;
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#FFE1B8'); sky.addColorStop(1, '#FFF4E0'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    // a lane with haveli walls
    for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#E9B98C', '#D99A73', '#F0CFA0'][i % 3]; rr(ctx, i * (w / 6), gy - 220 - (i % 2) * 30, w / 6 + 2, 230 + (i % 2) * 30, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#8A5A3A'; rr(ctx, i * (w / 6) + 30, gy - 160, 40, 60, 6); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#D9C3A0'; ctx.fillRect(0, gy, w, h - gy); ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    // distance marks in danda-lengths
    const x0 = w * 0.22, step = (w * 0.7) / 10;
    for (let i = 1; i <= 10; i++) { ctx.fillStyle = 'rgba(90,60,30,.35)'; rr(ctx, x0 + i * step - 2, gy + 6, 4, 14, 2); ctx.fill(); text(ctx, NUMS[i - 1], x0 + i * step, gy + 34, { size: 13, color: '#5A3A26', stroke: null }); }
    // the little hole, you and the danda
    ctx.fillStyle = '#7A5A3A'; ell(ctx, x0, gy + 4, 20, 5); ctx.fill();
    person(ctx, x0 - 60, gy, '#E8504F', 1.4, 1);
    ctx.save(); ctx.translate(x0 - 44, gy - 50); ctx.rotate(0.9 - this.swing * 1.6); ctx.fillStyle = '#B07A4A'; rr(ctx, -4, 0, 8, 80, 4); ctx.fill(); ctx.stroke(); ctx.restore();
    // the gilli
    const g = this.g; if (g) {
      const gx = this.phase === 'fly' || this.phase === 'land' ? x0 + Math.min(10.5 * step, g.x * (step / 95) * 0.95) : x0 + 6, gyy = gy - 6 + g.y;
      ctx.save(); ctx.translate(gx, gyy); ctx.rotate(g.rot); ctx.fillStyle = '#D9A066'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-10, -5); ctx.lineTo(10, -5); ctx.lineTo(18, 0); ctx.lineTo(10, 5); ctx.lineTo(-10, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      if (this.phase === 'up') { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(x0 - 40, gy - 150); ctx.lineTo(x0 + 40, gy - 150); ctx.stroke(); ctx.setLineDash([]); text(ctx, 'hit up here!', x0 + 80, gy - 150, { size: 14 }); }
    }
    if (this.phase === 'ready') text(ctx, 'Tap to flick it up!', w / 2, 120, { size: 26, color: '#fff' });
    void t; this.pops.draw(ctx, 1 / 60, text);
  }
}
