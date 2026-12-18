// 🎈 Balloon Pump: tap your button as fast as you can to blow up your balloon. POP! Then the next
// one. The most balloons popped when time runs out wins. A handicap makes little hands' balloons
// smaller, so a 4-year-old can beat a teenager.
import { OUTLINE as OUT, ell, text } from '../../../core/Renderer.js';
import { drawCharacter } from '../../../entities/Character.js';

const ROUND = 20, NEED = 12;
export class Balloons {
  static id = 'balloons'; static icon = '🎈'; static name = 'Balloon Pump';
  static buttons = 1; static labels = ['PUMP'];
  static how = '<b>Tap</b> your button as fast as you can to pump your balloon. POP! Pop the most balloons before time runs out!';
  constructor(m) {
    this.m = m; this.t = 0; this.over = false; this.fx = []; this.sfx = [];
    this.len = m.fast ? 5 : ROUND;
    this.ps = m.players.map((pl, i) => ({ p: i, air: 0, pops: 0, need: Math.round(NEED * (pl.hero?.size === 'kid' ? 0.8 : 1)), squash: 0, bot: { next: 0.3 } }));
  }
  update(dt, input) {
    if (this.over) return; this.t += dt;
    for (const p of this.ps) {
      p.squash = Math.max(0, p.squash - dt * 4);
      if (input.pressed(p.p, 0)) { p.air++; p.squash = 1; this.sfx.push('boop');
        if (p.air >= p.need) { p.air = 0; p.pops++; this.sfx.push('pop'); this.fx.push({ x: this.colX(p.p), y: this.m.H * 0.3, txt: 'POP!', life: 0.8, color: this.m.players[p.p].color }); } }
    }
    for (const f of this.fx) { f.life -= dt; f.y -= 50 * dt; } this.fx = this.fx.filter(f => f.life > 0);
    if (this.t >= this.len) this.over = true;
  }
  colX(i) { return this.m.W * ((i + 0.5) / this.ps.length); }
  ranking() { return [...this.ps].sort((a, b) => b.pops - a.pops || b.air / b.need - a.air / a.need).map(p => p.p); }
  chip(i) { return `🎈 ${this.ps[i].pops}`; }
  status() { return `⏱ ${Math.max(0, Math.ceil(this.len - this.t))}`; }
  bots(dt, input) {
    for (const p of this.ps) { if (!this.m.players[p.p].bot) continue;
      p.bot.next -= dt; const on = p.bot.next <= 0;
      input.setBot(p.p, 0, on); if (on) p.bot.next = 0.11 + (1 - this.m.skill) * 0.16 + this.m.rand() * 0.06; }
  }
  draw(ctx, t) {
    const { W, H } = this.m;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8FD3FF'); g.addColorStop(1, '#D8F1FF'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#7BC96F'; ctx.fillRect(0, H - 60, W, 60);
    for (const p of this.ps) {
      const x = this.colX(p.p), pl = this.m.players[p.p], k = p.air / p.need, r = 16 + k * 58, by = H * 0.42 - k * 20;
      ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, by + r); ctx.quadraticCurveTo(x + 10, by + r + 40, x, H - 110); ctx.stroke();
      ctx.fillStyle = pl.color; ctx.lineWidth = 3; ell(ctx, x, by, r * (1 + p.squash * 0.06), r * 1.12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ell(ctx, x - r * 0.35, by - r * 0.4, r * 0.18, r * 0.28); ctx.fill();
      drawCharacter(ctx, pl.hero, { x, y: H - 40, scale: 0.55, t, anim: p.squash > 0.5 ? 'jump' : 'idle', facing: 1, cos: pl.hero.cos || {} });
      for (let i = 0; i < Math.min(p.pops, 10); i++) { ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🎈', x - 45 + (i % 5) * 22, 40 + Math.floor(i / 5) * 20); }
    }
    for (const f of this.fx) text(ctx, f.txt, f.x, f.y, { size: 34, color: f.color });
  }
}
