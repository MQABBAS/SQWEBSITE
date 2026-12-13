import { Audio } from '../../../core/Audio.js';
import { OUTLINE as OUT, rr, text } from '../../../core/Renderer.js';
import { drawKite } from '../../../entities/Critters.js';

// Level 2: run (and SPRINT!) with Qaimi's kite. The faster you go, the higher it flies.
// When the meter is full, a magic gust swirls around you: Wind power wakes up!
export class KiteRun {
  constructor(scene, task) {
    this.scene = scene;
    this.need = task.seconds || 5;
    this.fill = 0;
    this.kite = { x: scene.player.x - 60, y: scene.player.y - 100 };
    this.done = false;
    this.t = 0;
    this.tipT = 0;
  }

  update(dt) {
    this.t += dt;
    const p = this.scene.player;
    const speed = Math.abs(p.vx);
    const fast = speed > 250;
    if (!this.done) {
      if (speed > 120) this.fill = Math.min(this.need, this.fill + dt * (fast ? 1 : 0.35));
      else this.fill = Math.max(0, this.fill - dt * 0.5);
      if (speed > 120 && !fast && (this.tipT -= dt) <= 0) { this.tipT = 4; this.scene.buddy.say('Faster! Tap 🏃 SPRINT!'); }
      if (this.fill >= this.need) this.finish();
    }
    const k = this.fill / this.need;
    const tx = p.x - p.facing * (90 + k * 60), ty = p.y - 110 - k * 200 + Math.sin(this.t * 2) * 12;
    this.kite.x += (tx - this.kite.x) * Math.min(1, dt * 3);
    this.kite.y += (Math.max(130, ty) - this.kite.y) * Math.min(1, dt * 2);
    if (fast && Math.random() < dt * 20) this.scene.particles.add({ type: 'leaf', x: p.x - p.facing * 30, y: p.y - 20 - Math.random() * 60, vx: -p.facing * 200, vy: -40, life: 0.8, size: 5, color: '#7CE8A3', vr: 6 });
  }

  async finish() {
    this.done = true;
    Audio.sfx('whoosh'); Audio.sfx('powerup');
    const p = this.scene.player;
    this.scene.particles.burst(p.x, p.y - 60, 50, { type: 'leaf', colors: ['#FFFFFF', '#D8F3FF', '#7CE8A3'], speed: 320, life: 1.4, size: 6 });
    this.scene.world.effects.push({ type: 'ring', x: p.x, y: p.y - 50, t: 0, life: 1.2, color: '#fff' });
    this.scene.endMini();
  }

  drawWorld(ctx) {
    const p = this.scene.player;
    ctx.strokeStyle = 'rgba(74,59,42,.75)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(p.x + p.facing * 10, p.y - 40);
    ctx.quadraticCurveTo((p.x + this.kite.x) / 2, Math.max(this.kite.y, p.y - 40) + 30, this.kite.x, this.kite.y + 28); ctx.stroke();
    drawKite(ctx, this.kite.x, this.kite.y, this.t, { scale: 1.3 });
  }

  drawScreen(ctx, w) {
    const bw = Math.min(320, w - 80), x0 = w / 2 - bw / 2, y = 112;
    rr(ctx, x0, y - 13, bw, 26, 13); ctx.fillStyle = 'rgba(255,246,229,.95)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    rr(ctx, x0 + 4, y - 9, (bw - 8) * (this.fill / this.need), 18, 9); ctx.fillStyle = '#9FD3E8'; ctx.fill();
    text(ctx, '🪁 Kite height', w / 2, y, { size: 15, color: OUT, stroke: null });
  }
}
