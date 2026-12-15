// ⭐ Star Catch Party: everyone runs along the ground with a basket in their colour.
// ◀ ▶ to run. ⭐ = 1, 🌟 golden = 3. Dodge the grumpy gloom-blobs: they make you dizzy!
import { OUTLINE as OUT, ell, rr, text, star, rng } from '../../../core/Renderer.js';
import { drawCharacter } from '../../../entities/Character.js';

const ROUND = 40;

export class StarCatch {
  static id = 'starcatch'; static icon = '⭐'; static name = 'Star Catch Party';
  static buttons = 2; static labels = ['◀', '▶'];
  static how = 'Run with <b>◀ ▶</b> and catch falling stars in your basket. ⭐ = 1, 🌟 = 3. Watch out for grumpy gloom-blobs: they make you dizzy!';

  constructor(m) {
    this.m = m; this.t = 0; this.over = false; this.items = []; this.fx = []; this.sfx = [];
    this.ground = m.H - 64;
    this.len = m.fast ? 7 : ROUND;
    const n = m.players.length;
    this.ps = m.players.map((pl, i) => ({ p: i, x: m.W * (0.2 + (0.6 * i) / Math.max(1, n - 1)), facing: 1, score: 0, dizzy: 0, bot: { think: 0, tx: null } }));
    this.spawn = 0.3;
    const r = rng(7); this.bg = Array.from({ length: 70 }, () => ({ x: r(), y: r() * 0.7, s: 0.6 + r() * 1.5, p: r() * 6 }));
  }

  update(dt, input) {
    if (this.over) return;
    this.t += dt;
    const sp = this.m.speed, W = this.m.W;
    for (const p of this.ps) {
      p.dizzy = Math.max(0, p.dizzy - dt);
      const h = input.held[p.p];
      const dir = p.dizzy > 0 ? 0 : (h[1] ? 1 : 0) - (h[0] ? 1 : 0);
      if (dir) p.facing = dir;
      p.moving = !!dir;
      p.x = Math.max(40, Math.min(W - 40, p.x + dir * 340 * sp * dt));
    }
    // new things fall faster as the round goes on
    this.spawn -= dt;
    if (this.spawn <= 0) {
      const busy = Math.min(1, this.t / this.len);
      this.spawn = (0.55 - busy * 0.25) / Math.sqrt(this.ps.length / 2);
      const r = this.m.rand();
      const kind = r < 0.14 ? 'gold' : r < 0.32 ? 'gloom' : 'star';
      this.items.push({ kind, x: 40 + this.m.rand() * (W - 80), y: -20, vy: (110 + this.m.rand() * 70 + busy * 60) * sp, spin: this.m.rand() * 6 });
    }
    const basketY = this.ground - 78;
    for (const it of this.items) {
      it.y += it.vy * dt; it.spin += dt * 3;
      if (it.gone || it.y < basketY - 16 || it.y > basketY + 22) continue;
      const p = this.ps.filter(q => Math.abs(q.x - it.x) < 34).sort((a, b) => Math.abs(a.x - it.x) - Math.abs(b.x - it.x))[0];
      if (!p) continue;
      it.gone = true;
      if (it.kind === 'gloom') { if (!p.dizzy) { p.dizzy = 1; this.sfx.push('bonk'); } }
      else { const v = it.kind === 'gold' ? 3 : 1; p.score += v; this.sfx.push(v > 1 ? 'chime' : 'coin'); this.fx.push({ x: it.x, y: basketY - 20, txt: `+${v}`, life: 0.8, color: this.m.players[p.p].color }); }
    }
    this.items = this.items.filter(it => !it.gone && it.y < this.m.H + 30);
    for (const f of this.fx) { f.life -= dt; f.y -= 40 * dt; }
    this.fx = this.fx.filter(f => f.life > 0);
    if (this.t >= this.len) this.over = true;
  }

  ranking() { return [...this.ps].sort((a, b) => b.score - a.score).map(p => p.p); }
  chip(i) { return `⭐ ${this.ps[i].score}`; }
  status() { return `⏱ ${Math.max(0, Math.ceil(this.len - this.t))}`; }

  bots(dt, input) {
    const sk = this.m.skill, sp = 340 * this.m.speed, basketY = this.ground - 78;
    for (const p of this.ps) {
      if (!this.m.players[p.p].bot) continue;
      const B = p.bot;
      B.think -= dt;
      if (B.think <= 0) {
        B.think = 0.12 + (1 - sk) * 0.35 + this.m.rand() * 0.1;
        let best = null;
        for (const it of this.items) {
          if (it.kind === 'gloom' || it.y > basketY) continue;
          const tt = (basketY - it.y) / it.vy, reach = sp * sk * tt;
          if (Math.abs(it.x - p.x) > reach) continue;
          const val = (it.kind === 'gold' ? 3 : 1) / (0.5 + tt);
          if (!best || val > best.val) best = { val, x: it.x };
        }
        // step out from under a gloom-blob about to land on us
        const danger = this.items.find(it => it.kind === 'gloom' && Math.abs(it.x - p.x) < 40 && it.y > basketY - 110 && it.y < basketY);
        B.tx = danger ? p.x + (danger.x < p.x ? 90 : -90) : best ? best.x : null;
      }
      const d = B.tx == null ? 0 : B.tx - p.x;
      input.setBot(p.p, 0, d < -10); input.setBot(p.p, 1, d > 10);
    }
  }

  draw(ctx, t) {
    const { W, H } = this.m;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1B2350'); g.addColorStop(1, '#5B4A8C');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const s of this.bg) { ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * Math.abs(Math.sin(t + s.p))})`; ctx.fillRect(s.x * W, s.y * H, s.s, s.s); }
    ctx.fillStyle = '#FFF6D0'; ell(ctx, W * 0.85, 70, 30, 30); ctx.fill(); ctx.fillStyle = '#1B2350'; ell(ctx, W * 0.85 + 12, 64, 26, 26); ctx.fill();
    ctx.fillStyle = '#3E7A4A'; ctx.fillRect(0, this.ground, W, H); ctx.fillStyle = '#4F9A5C'; ctx.fillRect(0, this.ground, W, 10);
    for (const it of this.items) {
      if (it.kind === 'gloom') {
        ctx.fillStyle = '#5A4A7A'; ell(ctx, it.x, it.y, 17, 15); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#fff'; ell(ctx, it.x - 6, it.y - 3, 3.5, 4); ell(ctx, it.x + 6, it.y - 3, 3.5, 4); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(it.x, it.y + 8, 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      } else { ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(Math.sin(it.spin) * 0.3); star(ctx, 0, 0, it.kind === 'gold' ? 19 : 14, it.kind === 'gold' ? '#FFC233' : '#FFF3A0'); ctx.restore(); }
    }
    for (const p of this.ps) {
      const pl = this.m.players[p.p];
      drawCharacter(ctx, pl.hero, { x: p.x, y: this.ground + 4, scale: 0.62, t, anim: p.dizzy ? 'idle' : p.moving ? 'run' : 'idle', facing: p.facing, cos: pl.hero.cos || {} });
      // basket held up high
      ctx.fillStyle = pl.color; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x - 30, this.ground - 92); ctx.lineTo(p.x + 30, this.ground - 92); ctx.lineTo(p.x + 22, this.ground - 66); ctx.lineTo(p.x - 22, this.ground - 66); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(p.x - 24, this.ground - 86, 48, 4);
      if (p.dizzy) for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; star(ctx, p.x + Math.cos(a) * 22, this.ground - 104 + Math.sin(a) * 6, 6, '#FFE066'); }
    }
    for (const f of this.fx) text(ctx, f.txt, f.x, f.y, { size: 24, color: f.color });
  }
}
