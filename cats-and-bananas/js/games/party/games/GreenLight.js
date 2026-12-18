// 🚦 Green Light!: watch the traffic light. The first to tap when it turns GREEN wins the point.
// Tap too early and you go "oops!" and sit out that light. First to 5 points wins.
import { OUTLINE as OUT, ell, rr, text } from '../../../core/Renderer.js';
import { drawCharacter } from '../../../entities/Character.js';

export class GreenLight {
  static id = 'greenlight'; static icon = '🚦'; static name = 'Green Light!';
  static buttons = 1; static labels = ['TAP'];
  static how = 'Watch the light. <b>Tap</b> the moment it turns <b>GREEN</b>! Too early and you sit out. First to 5 points wins.';
  constructor(m) {
    this.m = m; this.t = 0; this.over = false; this.fx = []; this.sfx = [];
    this.goal = m.fast ? 2 : 5; this.ps = m.players.map((pl, i) => ({ p: i, score: 0, out: false, bot: {} }));
    this.newLight();
  }
  newLight() { this.state = 'red'; this.wait = 1.2 + this.m.rand() * 2.6; this.amber = this.wait - 0.6; this.greenT = 0; this.winner = null; for (const p of this.ps) { p.out = false; p.bot = { at: null }; } }
  update(dt, input) {
    if (this.over) return; this.t += dt;
    if (this.state === 'red' || this.state === 'amber') { this.wait -= dt; if (this.wait < 0.6) this.state = 'amber'; if (this.wait <= 0) { this.state = 'green'; this.greenT = 0; this.sfx.push('chime'); } }
    else if (this.state === 'green') this.greenT += dt;
    else if (this.state === 'done') { this.wait -= dt; if (this.wait <= 0) { if (this.ps.some(p => p.score >= this.goal)) this.over = true; else this.newLight(); } }
    for (const p of this.ps) {
      if (!input.pressed(p.p, 0) || p.out) continue;
      if (this.state === 'green') { p.score++; this.winner = p.p; this.state = 'done'; this.wait = 1.4; this.sfx.push('fanfare'); this.fx.push({ x: this.colX(p.p), y: this.m.H - 150, txt: `+1  ${this.greenT.toFixed(2)}s`, life: 1.2, color: this.m.players[p.p].color }); break; }
      if (this.state === 'red' || this.state === 'amber') { p.out = true; this.sfx.push('oops'); this.fx.push({ x: this.colX(p.p), y: this.m.H - 150, txt: 'Too early!', life: 1, color: '#E25C5C' }); }
    }
    if ((this.state === 'red' || this.state === 'amber') && this.ps.every(p => p.out)) { this.state = 'done'; this.wait = 1; }
    for (const f of this.fx) { f.life -= dt; f.y -= 40 * dt; } this.fx = this.fx.filter(f => f.life > 0);
  }
  colX(i) { return this.m.W * ((i + 0.5) / this.ps.length); }
  ranking() { return [...this.ps].sort((a, b) => b.score - a.score).map(p => p.p); }
  chip(i) { return `🚦 ${this.ps[i].score}`; }
  status() { return `First to ${this.goal}`; }
  bots(dt, input) {
    for (const p of this.ps) { if (!this.m.players[p.p].bot) continue;
      let on = false;
      if (this.state === 'green') { p.bot.at ??= 0.22 + (1 - this.m.skill) * 0.45 + this.m.rand() * 0.25; on = this.greenT >= p.bot.at; }
      else if (this.state === 'amber' && p.bot.early == null) { p.bot.early = this.m.rand() < (1 - this.m.skill) * 0.25; on = p.bot.early; }
      input.setBot(p.p, 0, on && !p.bot.held); p.bot.held = on; }
  }
  draw(ctx, t) {
    const { W, H } = this.m;
    ctx.fillStyle = '#5D6B7A'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#4A5563'; ctx.fillRect(0, H - 70, W, 70);
    const lx = W / 2, ly = 40;
    ctx.fillStyle = '#2E2A33'; ctx.strokeStyle = OUT; ctx.lineWidth = 4; rr(ctx, lx - 44, ly, 88, 220, 18); ctx.fill(); ctx.stroke();
    [['red', '#E25C5C'], ['amber', '#FFB33A'], ['green', '#4CD96A']].forEach(([k, c], i) => {
      const lit = this.state === k || (k === 'green' && this.state === 'done' && this.winner != null);
      ctx.fillStyle = lit ? c : '#443B4A'; ell(ctx, lx, ly + 38 + i * 72, 28, 28); ctx.fill(); ctx.stroke();
      if (lit) { ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = c; ell(ctx, lx, ly + 38 + i * 72, 46, 46); ctx.fill(); ctx.restore(); }
    });
    for (const p of this.ps) { const x = this.colX(p.p), pl = this.m.players[p.p];
      drawCharacter(ctx, pl.hero, { x, y: H - 50, scale: 0.6, t, anim: this.winner === p.p ? 'jump' : 'idle', facing: x < lx ? 1 : -1, cos: pl.hero.cos || {} });
      if (p.out) text(ctx, '😵', x, H - 140, { size: 30 });
      text(ctx, '★'.repeat(p.score), x, H - 8, { size: 18, color: pl.color }); }
    for (const f of this.fx) text(ctx, f.txt, f.x, f.y, { size: 26, color: f.color });
  }
}
