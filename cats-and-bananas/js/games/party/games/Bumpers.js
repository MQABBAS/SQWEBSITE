// 🍌 Banana Bumpers: everyone rides a banana bumper-boat on a round island in the sea.
// Your boat turns by itself. HOLD your button to stop turning and charge, LET GO to dash.
// Bump the others into the water. The last boat on the island wins the round.
import { OUTLINE as OUT, ell, rr, text } from '../../../core/Renderer.js';
import { drawCharacter } from '../../../entities/Character.js';
import { stepBoat, collide, isOut, angDiff } from '../physics.js';

const SHRINK_AT = 30, SHRINK_FOR = 20, LIMIT = 60;
export const TUNE = { base: 170, extra: 370, friction: 2.3, bounce: 1 }; // dash power and water drag

export class Bumpers {
  static id = 'bumpers'; static icon = '🍌'; static name = 'Banana Bumpers';
  static buttons = 1; static labels = ['HOLD'];
  static how = 'Your boat spins by itself. <b>Hold</b> your button to aim and charge, <b>let go</b> to dash! Bump everyone into the sea. Last one on the island wins.';

  constructor(m) {
    this.m = m; this.t = 0; this.over = false; this.outOrder = []; this.fx = []; this.sfx = [];
    this.cx = m.W / 2; this.cy = m.H / 2 + 24; this.R0 = Math.min(220, m.H * 0.4); this.R = this.R0;
    const n = m.players.length;
    this.boats = m.players.map((pl, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      return { p: i, x: this.cx + Math.cos(a) * this.R0 * 0.6, y: this.cy + Math.sin(a) * this.R0 * 0.6, vx: 0, vy: 0, r: 30, m: 1,
        ang: a + Math.PI, spin: (i % 2 ? -1 : 1) * 2.6, charge: 0, out: false, sink: 0, dash: 0, bot: { wait: 0.4 + m.rand() * 0.6, hold: 0 } };
    });
    this.limit = m.fast ? 9 : LIMIT;
  }

  alive() { return this.boats.filter(b => !b.out); }

  update(dt, input) {
    if (this.over) return;
    this.t += dt;
    const sp = this.m.speed;
    const shrinkAt = this.m.fast ? 3 : SHRINK_AT, shrinkFor = this.m.fast ? 4 : SHRINK_FOR;
    this.R = this.R0 * (1 - 0.38 * Math.min(1, Math.max(0, (this.t - shrinkAt) / shrinkFor)));
    for (const b of this.boats) {
      if (b.out) { b.sink += dt; continue; }
      if (input.held[b.p][0]) { b.charge = Math.min(1, b.charge + dt * 1.4 * sp); }
      else {
        if (b.charge > 0) { // let go: dash!
          const pow = (TUNE.base + TUNE.extra * b.charge) * sp;
          b.vx += Math.cos(b.ang) * pow; b.vy += Math.sin(b.ang) * pow; b.dash = 0.25; b.charge = 0;
          this.sfx.push('whoosh');
        }
        b.ang += b.spin * sp * dt;
      }
      b.dash = Math.max(0, b.dash - dt);
      stepBoat(b, dt, TUNE.friction);
    }
    const live = this.alive();
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const hit = collide(live[i], live[j], TUNE.bounce);
      if (hit > 90) { this.sfx.push('boing'); this.fx.push({ x: (live[i].x + live[j].x) / 2, y: (live[i].y + live[j].y) / 2, life: 0.3, kind: 'pow' }); }
    }
    for (const b of live) if (isOut(b, this.cx, this.cy, this.R + 4)) {
      b.out = true; b.vx *= 0.3; b.vy *= 0.3; this.outOrder.push(b.p);
      this.sfx.push('splash'); this.fx.push({ x: b.x, y: b.y, life: 0.8, kind: 'splash' });
    }
    for (const f of this.fx) f.life -= dt;
    this.fx = this.fx.filter(f => f.life > 0);
    if (this.alive().length <= 1 || this.t >= this.limit) this.over = true;
  }

  // best first: boats still on the island (closest to the middle first), then the last to fall in
  ranking() {
    const live = this.alive().sort((a, b) => Math.hypot(a.x - this.cx, a.y - this.cy) - Math.hypot(b.x - this.cx, b.y - this.cy)).map(b => b.p);
    return [...live, ...[...this.outOrder].reverse()];
  }
  chip(i) { return this.boats[i].out ? '💦' : '🍌'; }
  status() { return `🍌 ${this.alive().length} left`; }

  // simple bots: wait until pointing at a rival (or at the middle if near the edge), then charge and let go
  bots(dt, input) {
    const sk = this.m.skill;
    for (const b of this.boats) {
      if (!this.m.players[b.p].bot) continue;
      if (b.out) { input.setBot(b.p, 0, false); continue; }
      const B = b.bot;
      if (B.hold > 0) { B.hold -= dt; if (B.hold <= 0) { input.setBot(b.p, 0, false); B.wait = 0.35 + (1 - sk) * 1.1 + this.m.rand() * 0.5; } continue; }
      if (B.wait > 0) { B.wait -= dt; continue; }
      const dc = Math.hypot(b.x - this.cx, b.y - this.cy);
      let tx = this.cx, ty = this.cy;
      if (dc < this.R * 0.55) {
        const rivals = this.alive().filter(o => o !== b).sort((o1, o2) => Math.hypot(o1.x - b.x, o1.y - b.y) - Math.hypot(o2.x - b.x, o2.y - b.y));
        if (rivals[0]) { tx = rivals[0].x; ty = rivals[0].y; }
      }
      const want = Math.atan2(ty - b.y, tx - b.x);
      if (Math.abs(angDiff(b.ang, want)) < 0.18 + (1 - sk) * 0.35) { input.setBot(b.p, 0, true); B.hold = 0.25 + this.m.rand() * 0.55 * sk + (dc > this.R * 0.55 ? 0 : 0.2); }
    }
  }

  draw(ctx, t) {
    const { W, H } = this.m;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5EC8F2'); g.addColorStop(1, '#2E8FD6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3;
    for (let i = 0; i < 18; i++) { const x = ((i * 151 + t * 22) % (W + 60)) - 30, y = (i * 83) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12, y - 6, x + 24, y); ctx.stroke(); }
    // island (the old size shows as shallow water when it shrinks)
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ell(ctx, this.cx, this.cy, this.R0 + 14, this.R0 + 14); ctx.fill();
    ctx.fillStyle = '#F7DE9A'; ell(ctx, this.cx, this.cy, this.R + 10, this.R + 10); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#8ED66B'; ell(ctx, this.cx, this.cy, this.R - 16, this.R - 16); ctx.fill();
    ctx.fillStyle = '#7CC95A'; ell(ctx, this.cx, this.cy, (this.R - 16) * 0.55, (this.R - 16) * 0.55); ctx.fill();
    if (this.R < this.R0 - 2) { ctx.strokeStyle = 'rgba(226,92,92,.7)'; ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ell(ctx, this.cx, this.cy, this.R, this.R); ctx.stroke(); ctx.setLineDash([]); }
    // boats: sinking ones first
    const order = [...this.boats].sort((a, b) => (b.out - a.out) || a.y - b.y);
    for (const b of order) this.drawBoat(ctx, b, t);
    for (const f of this.fx) {
      if (f.kind === 'splash') { ctx.strokeStyle = `rgba(255,255,255,${f.life})`; ctx.lineWidth = 4; ell(ctx, f.x, f.y, 60 * (1 - f.life) + 20, 24 * (1 - f.life) + 8); ctx.stroke(); }
      else text(ctx, 'BOING!', f.x, f.y - 30, { size: 22, color: '#FFE066' });
    }
    if (this.t > (this.m.fast ? 2 : SHRINK_AT - 3) && this.t < (this.m.fast ? 3.5 : SHRINK_AT + 2)) text(ctx, '🌊 The tide is coming in!', W / 2, 70, { size: 24 });
  }

  drawBoat(ctx, b, t) {
    const pl = this.m.players[b.p];
    ctx.save(); ctx.translate(b.x, b.y);
    if (b.out) { const k = Math.max(0, 1 - b.sink / 1.2); ctx.globalAlpha = k; ctx.scale(k * 0.8 + 0.2, k * 0.8 + 0.2); }
    // aim arrow in the player's colour
    if (!b.out) {
      const len = 46 + b.charge * 40;
      ctx.save(); ctx.rotate(b.ang);
      ctx.fillStyle = pl.color; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(len + 16, 0); ctx.lineTo(len, -11); ctx.lineTo(len, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 0.6; ctx.fillRect(30, -3, len - 30, 6); ctx.globalAlpha = 1;
      ctx.restore();
    }
    // colour ring + banana boat
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ell(ctx, 0, 6, b.r + 4, b.r * 0.55); ctx.fill();
    ctx.strokeStyle = pl.color; ctx.lineWidth = 5; ell(ctx, 0, 4, b.r + 2, b.r * 0.6); ctx.stroke();
    bananaBoat(ctx, b.dash > 0 ? 1.08 : 1);
    drawCharacter(ctx, pl.hero, { x: 0, y: 2, scale: 0.42, t, anim: b.charge > 0 ? 'crouch' : 'idle', facing: Math.cos(b.ang) < 0 ? -1 : 1, cos: pl.hero.cos || {}, shadow: false });
    if (b.charge > 0.98 && Math.sin(t * 30) > 0) { ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 3; ell(ctx, 0, -10, b.r + 10, b.r + 10); ctx.stroke(); }
    ctx.restore();
  }
}

// a chunky yellow banana hull, seen from the side
function bananaBoat(ctx, k) {
  ctx.save(); ctx.scale(k, k);
  ctx.beginPath(); ctx.moveTo(-40, -6); ctx.quadraticCurveTo(0, 30, 40, -6); ctx.quadraticCurveTo(0, 12, -40, -6); ctx.closePath();
  ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = '#FFE98A'; ctx.beginPath(); ctx.moveTo(-30, -2); ctx.quadraticCurveTo(0, 16, 30, -2); ctx.quadraticCurveTo(0, 8, -30, -2); ctx.fill();
  ctx.fillStyle = '#8A5A2B'; ell(ctx, -40, -6, 4, 4); ctx.fill(); ell(ctx, 40, -6, 3.5, 3.5); ctx.fill();
  ctx.restore();
}
