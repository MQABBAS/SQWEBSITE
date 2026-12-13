import { FAST } from '../../../config.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, ell, text } from '../../../core/Renderer.js';
import { toast } from '../../../ui/Toast.js';

// 🏜️ RUN! A giant rolling sand-ball chases you out of the Sunstone Ruins.
// Run (and jump the steps) to the finish. If it catches you it just bounces you along: you can't lose.
export class SandChase {
  constructor(scene, task) {
    this.scene = scene;
    this.task = task;
    this.t = 0;
    const p = scene.player;
    this.goal = scene.world.find(task.target);
    this.x = p.x - (task.start || 420);
    this.r = 70;
    this.speed = (task.speed || 200) * (Save.data.settings.calmMode ? 0.8 : 1) * (FAST ? 0.6 : 1);
    this.rot = 0;
    this.hits = 0;
    this.y = scene.world.groundY(this.x);
    Audio.music('ruins'); Audio.sfx('stomp');
    toast('🏜️ RUN! The sand-ball is rolling! Get to the 🏁 finish!', 'gold');
  }

  target() { return this.goal; }

  update(dt) {
    const sc = this.scene, p = sc.player;
    this.t += dt;
    // a gentle head start, then it rolls faster when it's far behind
    const gap = p.x - this.x;
    const sp = this.t < 1.2 ? 40 : this.speed * (gap > 520 ? 1.6 : 1);
    this.x += sp * dt;
    this.rot += sp * dt / this.r;
    const gy = sc.world.groundY(this.x, this.y);
    this.y += (gy - this.y) * Math.min(1, dt * 8);
    if (Math.random() < dt * 20) sc.particles.add({ type: 'dot', x: this.x - this.r * 0.6, y: this.y - 6, vx: -60 - Math.random() * 60, vy: -40 - Math.random() * 60, g: 300, life: 0.6, size: 3 + Math.random() * 3, color: '#F7D58B' });
    if (Math.random() < dt * 3) Audio.sfx('stomp');
    // caught you? a big soft bounce forward
    if (gap < this.r * 0.7 && !this.boing) {
      this.boing = 0.8; this.hits++;
      p.vx = 0; p.vy = -560; p.onGround = false;
      this.x -= 260;
      Audio.sfx('boing');
      sc.particles.burst(p.x, p.y - 30, 18, { colors: ['#F7D58B', '#FFFFFF'], speed: 220, life: 0.6, size: 6 });
      if (this.hits === 1) toast('Boing! Keep running, and jump ▲ up the steps!');
    }
    if (this.boing > 0) this.boing = Math.max(0, this.boing - dt) || null;
    // made it!
    if (this.goal && p.x >= this.goal.x - 30 && !this.done) {
      this.done = true;
      Audio.sfx('crumble'); Audio.sfx('fanfare');
      sc.particles.burst(this.x, this.y - this.r, 60, { colors: ['#F7D58B', '#FFE3A3', '#FFFFFF'], speed: 340, life: 1, size: 8 });
      toast('💥 The sand-ball crashed into a dune! You escaped!', 'gold');
      this.x = -999;
      sc.endMini();
    }
  }

  drawWorld(ctx) {
    if (this.x < -500) return;
    const x = this.x, y = this.y - this.r, r = this.r;
    ctx.save();
    ctx.fillStyle = 'rgba(74,59,42,.2)'; ell(ctx, x, this.y, r * 0.9, 10); ctx.fill();
    ctx.translate(x, y); ctx.rotate(this.rot);
    ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.fillStyle = '#F7D58B';
    ell(ctx, 0, 0, r, r); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E8B95E';
    for (let i = 0; i < 6; i++) { const a = i * 1.05; ell(ctx, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 10, 8); ctx.fill(); }
    ctx.restore();
    // a grumpy face that stays upright
    ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ell(ctx, x + 14 + s * 16, y - 10, 9, 10); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.fillStyle = OUT; for (const s of [-1, 1]) { ell(ctx, x + 18 + s * 16, y - 8, 4, 5); ctx.fill(); }
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 10, y - 28); ctx.lineTo(x + 8, y - 22); ctx.moveTo(x + 42, y - 28); ctx.lineTo(x + 24, y - 22); ctx.stroke();
    text(ctx, 'ROLL ROLL!', x, y - r - 18, { size: 14, color: '#FFE3A3', width: 4 });
  }
}
