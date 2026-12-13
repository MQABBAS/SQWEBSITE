import { FAST } from '../../../config.js';
import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text, star, cloud, rng } from '../../../core/Renderer.js';
import { drawCharacter } from '../../../entities/Character.js';
import { drawBalloon, drawGust } from '../../../entities/BlockFolk.js';
import { Economy } from '../../../systems/EconomySystem.js';
import { toast } from '../../../ui/Toast.js';

// 🎈 Balloon Flight to the Cloud Temple! Fly the balloon you built.
// ▲ ▼ (or tap above / below the balloon) to float up and down.
// Pop through 🪙 coin clouds, ride the 🌬️ wind arrows, and float around the grumpy storm clouds.
export class BalloonFlight {
  constructor(scene, task) {
    this.scene = scene;
    this.task = task;
    this.fullscreen = true;
    this.hud = false;
    this.t = 0;
    this.dur = FAST ? 5 : (task.seconds || 45);
    this.prog = 0;
    this.y = 260; this.vy = 0; this.ty = null;
    this.things = [];
    this.spawnT = 1;
    this.coins = 0;
    this.bonkT = 0; this.boost = 0;
    this.calm = !!Save.data.settings.calmMode;
    const r = rng(41);
    this.isles = Array.from({ length: 8 }, () => ({ x: r(), y: 0.2 + r() * 0.6, s: 0.5 + r() * 0.7 }));
    this.rider = { hero: Save.data.hero, cos: Save.data.cosmetics.equipped };
    this.colors = task.colors || ['#FF8FC8', '#FFE066', '#7FC8FF', '#7CE8A3'];
    Audio.music('sky'); Audio.sfx('whoosh');
    toast('🎈 Up, up and away! Steer with ▲ ▼ or tap above / below the balloon!', 'gold');
    Input.releaseAll();
  }

  get w() { return this.scene.game.view.w; }
  get h() { return this.scene.game.view.h; }

  update(dt) {
    this.t += dt;
    const W = this.w, H = this.h;
    this.boost = Math.max(0, this.boost - dt);
    this.prog = Math.min(1, this.prog + dt / this.dur * (this.boost > 0 ? 1.6 : 1));
    this.bonkT = Math.max(0, this.bonkT - dt);
    let dir = 0;
    if (Input.dir.up) dir -= 1;
    if (Input.dir.down) dir += 1;
    if (Input.consume('jump')) this.vy = -200;
    if (Input.taps.length) this.ty = Input.taps[Input.taps.length - 1].y;
    Input.taps.length = 0;
    if (dir) this.ty = null;
    if (this.ty != null) { const d = this.ty - this.y; dir = Math.abs(d) < 12 ? 0 : Math.sign(d); if (!dir) this.ty = null; }
    this.vy += (dir * 240 - this.vy) * Math.min(1, dt * 3);       // balloons are floaty
    this.y = Math.max(120, Math.min(H - 50, this.y + this.vy * dt + Math.sin(this.t * 1.5) * 8 * dt));

    if (this.prog < 0.93) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (this.calm ? 1.1 : 0.8) + Math.random() * 0.5;
        const k = Math.random();
        const kind = k < 0.45 ? 'coins' : k < 0.65 ? 'wind' : k < 0.95 ? 'storm' : 'bird';
        this.things.push({ kind, x: W + 100, y: 130 + Math.random() * (H - 220), t: Math.random() * 5, vx: -(190 + Math.random() * 60) * (this.calm ? 0.8 : 1) });
      }
    }
    const bx = W * 0.25, by = this.y - 120;
    for (const o of this.things) {
      o.x += o.vx * dt * (this.boost > 0 ? 1.5 : 1); o.t += dt;
      if (o.kind === 'bird') o.y += Math.sin(o.t * 4) * 40 * dt;
      if (o.gone) continue;
      const near = Math.abs(o.x - bx) < 80 && Math.abs(o.y - by) < 110;
      if (!near) continue;
      if (o.kind === 'coins') {
        o.gone = true; this.coins += 3; Economy.add(6); Audio.sfx('coin'); Audio.sfx('pop');
        this.scene.particles.burst(o.x, o.y, 16, { type: 'sparkle', colors: ['#FFE066', '#FFFFFF'], speed: 180, life: 0.6, size: 7 });
      } else if (o.kind === 'wind') {
        o.gone = true; this.boost = 1.5; Audio.sfx('whoosh');
        this.scene.particles.burst(bx, by, 12, { colors: ['#FFFFFF', '#D8F3FF'], speed: 220, life: 0.5, size: 6 });
        toast('🌬️ Whoosh! A tail wind!');
      } else if (this.bonkT <= 0) {
        o.gone = true; this.bonkT = 1.2;
        Audio.sfx(o.kind === 'storm' ? 'crack' : 'bonk');
        this.vy = (by < o.y ? -1 : 1) * 260;
        this.scene.particles.burst(o.x, o.y, 14, { colors: ['#8F8BAD', '#FFF3A6'], speed: 200, life: 0.6, size: 6 });
      }
    }
    this.things = this.things.filter(o => o.x > -150 && !o.gone);
    if (this.prog >= 1 && !this.done) {
      this.done = true;
      Audio.sfx('fanfare');
      toast(`☁️ You reached the Cloud Temple!${this.coins ? ` +${this.coins * 2} 🪙` : ''}`, 'gold');
      setTimeout(() => { if (!this.scene.exited) this.scene.endMini({ fade: true, then: () => { const e = this.task.endAt && this.scene.world.find(this.task.endAt); if (e) this.scene.teleport(e.x); } }); }, 1600);
    }
  }

  draw(ctx) {
    const W = this.w, H = this.h, t = this.t;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#6EC6FF'); g.addColorStop(1, '#FFE3F0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // square sun
    ctx.fillStyle = '#FFE680'; ctx.save(); ctx.translate(W * 0.82, 80); ctx.rotate(t * 0.1); rr(ctx, -30, -30, 60, 60, 12); ctx.fill(); ctx.restore();
    // floating islands drift past
    for (const s of this.isles) {
      const x = ((s.x * W * 1.6 - t * 30 * s.s - this.prog * 300) % (W * 1.6) + W * 1.6) % (W * 1.6) - 120, y = s.y * H;
      ctx.globalAlpha = 0.55 + s.s * 0.3;
      ctx.fillStyle = '#7FD17A'; rr(ctx, x, y, 120 * s.s, 18 * s.s, 6); ctx.fill();
      ctx.fillStyle = '#C98E5B'; ctx.beginPath(); ctx.moveTo(x, y + 16 * s.s); ctx.lineTo(x + 120 * s.s, y + 16 * s.s); ctx.lineTo(x + 60 * s.s, y + 70 * s.s); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < 6; i++) cloud(ctx, ((i * 230 - t * 50) % (W + 300) + W + 300) % (W + 300) - 150, H - 40 + Math.sin(i) * 20, 1.5, 0.9);
    // the Cloud Temple at the end
    if (this.prog > 0.6) {
      const tx = W + 160 - (this.prog - 0.6) / 0.4 * (W * 0.45);
      cloud(ctx, tx, H * 0.6, 2.4, 1);
      ctx.fillStyle = '#FFF6E5'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      for (const dx of [-60, -20, 20, 60]) { rr(ctx, tx + dx - 9, H * 0.6 - 140, 18, 110, 5); ctx.fill(); ctx.stroke(); }
      rr(ctx, tx - 90, H * 0.6 - 170, 180, 34, 8); ctx.fillStyle = '#FFE3A3'; ctx.fill(); ctx.stroke();
      text(ctx, '☁️ Cloud Temple', tx, H * 0.6 - 190, { size: 18, width: 4 });
    }
    for (const o of this.things) {
      if (o.kind === 'coins') {
        cloud(ctx, o.x, o.y, 0.9, 0.95);
        for (let i = 0; i < 3; i++) { ell(ctx, o.x - 18 + i * 18, o.y - 6 + Math.sin(t * 6 + i) * 3, 7, 7); ctx.fillStyle = '#FFC233'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); }
      } else if (o.kind === 'wind') {
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.globalAlpha = 0.9;
        for (let i = 0; i < 3; i++) { const y = o.y - 24 + i * 24; ctx.beginPath(); ctx.moveTo(o.x + 40, y); ctx.lineTo(o.x - 30, y); ctx.lineTo(o.x - 18, y - 10); ctx.stroke(); }
        ctx.globalAlpha = 1;
        text(ctx, '🌬️', o.x, o.y - 50, { size: 22, stroke: null });
      } else if (o.kind === 'storm') {
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#7A7598';
        for (const [dx, dy, r] of [[-30, 0, 26], [0, -14, 32], [30, 0, 26], [0, 10, 28]]) { ell(ctx, o.x + dx, o.y + dy, r, r * 0.8); ctx.fill(); }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ell(ctx, o.x + s * 12, o.y - 6, 5, 5); ctx.fill(); }
        ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(o.x - 20, o.y - 16); ctx.lineTo(o.x - 6, o.y - 12); ctx.moveTo(o.x + 20, o.y - 16); ctx.lineTo(o.x + 6, o.y - 12); ctx.stroke();
        if (Math.sin(t * 7 + o.x) > 0.8) { ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(o.x, o.y + 20); ctx.lineTo(o.x - 8, o.y + 40); ctx.lineTo(o.x + 4, o.y + 40); ctx.lineTo(o.x - 4, o.y + 62); ctx.stroke(); }
      } else if (o.kind === 'bird') {
        ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath();
        const f = Math.sin(o.t * 12) * 8;
        ctx.moveTo(o.x - 16, o.y - f); ctx.quadraticCurveTo(o.x - 6, o.y - 8, o.x, o.y); ctx.quadraticCurveTo(o.x + 6, o.y - 8, o.x + 16, o.y - f); ctx.stroke();
      }
    }
    // the balloon you built
    const bx = W * 0.25;
    ctx.save();
    if (this.bonkT > 0 && Math.floor(this.bonkT * 12) % 2) ctx.globalAlpha = 0.6;
    ctx.translate(bx, this.y); ctx.rotate(this.vy * 0.0006);
    const rider = this.rider;
    drawBalloon(ctx, 0, 0, t, { scale: 0.75, colors: this.colors, rider: c => drawCharacter(c, rider.hero, { x: 0, y: -26, facing: 1, anim: 'idle', t, cos: rider.cos, scale: 0.7, shadow: false }) });
    ctx.restore();
    drawGust(ctx, bx + 110 + Math.sin(t * 2) * 10, this.y - 60 + Math.sin(t * 3) * 14, t, { facing: 1, scale: 0.6, happy: true });
    if (this.boost > 0) for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); const y = this.y - 160 + i * 40; ctx.moveTo(bx - 80, y); ctx.lineTo(bx - 140 - Math.random() * 30, y); ctx.stroke(); }
    // progress
    const bw = Math.min(460, W - 160);
    rr(ctx, W / 2 - bw / 2, 16, bw, 18, 9); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    rr(ctx, W / 2 - bw / 2 + 2, 18, (bw - 4) * this.prog, 14, 7); ctx.fillStyle = '#FF8FC8'; ctx.fill();
    text(ctx, '🏝️', W / 2 - bw / 2 - 18, 25, { size: 20, stroke: null });
    text(ctx, '☁️', W / 2 + bw / 2 + 18, 25, { size: 20, stroke: null });
    text(ctx, `🪙 ${this.coins}`, 60, 60, { size: 22, color: '#FFE066', width: 5 });
    if (this.t < 5) text(ctx, '▲ ▼  or tap above / below the balloon', W / 2, H - 26, { size: 18, width: 4 });
    void star;
  }
}
