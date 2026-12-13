import { FAST } from '../../../config.js';
import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text, star, rng } from '../../../core/Renderer.js';
import { drawRocket, drawGloomBat, drawGlim } from '../../../entities/SpaceFolk.js';
import { Economy } from '../../../systems/EconomySystem.js';
import { toast } from '../../../ui/Toast.js';

// 🚀 Fly the Banana Rocket to Planet Bloop!
// ▲ ▼ (or tap above / below the rocket) to steer. Dodge the space rocks,
// grab ⭐ stars for coins. Bumping a rock just wobbles you: you can't lose.
export class RocketFlight {
  constructor(scene, task) {
    this.scene = scene;
    this.fullscreen = true;
    this.hud = false;
    this.t = 0;
    this.dur = FAST ? 4 : (task.seconds || 45);
    this.prog = 0;
    this.y = 270; this.vy = 0; this.ty = null;
    this.things = [];
    this.spawnT = 1;
    this.stars = 0;
    this.bonkT = 0; this.shake = 0;
    this.calm = !!Save.data.settings.calmMode;
    const r = rng(9);
    this.bg = Array.from({ length: 3 }, (_, k) => Array.from({ length: 50 }, () => ({ x: r(), y: r(), s: 0.5 + r() * (k + 1) })));
    this.rider = { hero: Save.data.hero, cos: Save.data.cosmetics.equipped };
    Audio.music('rocket'); Audio.sfx('rocket');
    toast('🚀 BLAST OFF! Steer with ▲ ▼ or tap above / below the rocket!', 'gold');
    Input.releaseAll();
  }

  get w() { return this.scene.game.view.w; }
  get h() { return this.scene.game.view.h; }

  update(dt) {
    this.t += dt;
    const W = this.w, H = this.h;
    this.prog = Math.min(1, this.prog + dt / this.dur);
    this.bonkT = Math.max(0, this.bonkT - dt);
    this.shake = Math.max(0, this.shake - dt * 2);
    // steering
    let dir = 0;
    if (Input.dir.up) dir -= 1;
    if (Input.dir.down) dir += 1;
    if (Input.consume('jump')) this.vy = -260;
    if (Input.taps.length) this.ty = Input.taps[Input.taps.length - 1].y;
    Input.taps.length = 0;
    if (dir) this.ty = null;
    if (this.ty != null) { const d = this.ty - this.y; dir = Math.abs(d) < 10 ? 0 : Math.sign(d); if (!dir) this.ty = null; }
    this.vy += (dir * 330 - this.vy) * Math.min(1, dt * 6);
    this.y = Math.max(60, Math.min(H - 60, this.y + this.vy * dt));

    // space stuff flies past
    if (this.prog < 0.95) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        const late = this.prog > 0.4;
        this.spawnT = (this.calm ? 0.9 : 0.6) + Math.random() * 0.5 - this.prog * 0.2;
        const kind = Math.random() < 0.45 ? 'star' : late && Math.random() < 0.25 ? 'bat' : 'rock';
        this.things.push({ kind, x: W + 60, y: 60 + Math.random() * (H - 120), r: kind === 'rock' ? 22 + Math.random() * 22 : 16, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 3, vx: -(240 + Math.random() * 120 + this.prog * 80) * (this.calm ? 0.8 : 1), t: Math.random() * 5 });
      }
    }
    const rx = W * 0.22;
    for (const o of this.things) {
      o.x += o.vx * dt; o.rot += o.spin * dt; o.t += dt;
      if (o.kind === 'bat') o.y += Math.sin(o.t * 3) * 80 * dt;
      if (o.gone) continue;
      if (Math.abs(o.x - rx) < o.r + 34 && Math.abs(o.y - this.y) < o.r + 22) {
        if (o.kind === 'star') {
          o.gone = true; this.stars++; Economy.add(5); Audio.sfx('coin');
          this.scene.particles.burst(o.x, o.y, 10, { type: 'sparkle', color: '#FFE066', speed: 160, life: 0.5, size: 6 });
        } else if (this.bonkT <= 0) {
          o.gone = true; this.bonkT = 1.2; this.shake = 0.6; Audio.sfx('bonk');
          this.scene.particles.burst(o.x, o.y, 14, { colors: o.kind === 'bat' ? ['#3A2D55', '#C8B8FF'] : ['#8E8AA8', '#B9B6CF'], speed: 200, life: 0.6, size: 6 });
          this.vy = (this.y < o.y ? -1 : 1) * 300;
        }
      }
    }
    this.things = this.things.filter(o => o.x > -80 && !o.gone);
    if (this.prog >= 1 && !this.done) {
      this.done = true;
      Audio.sfx('fanfare');
      toast(`🪐 Planet Bloop, here we come! You grabbed ${this.stars} ⭐ (+${this.stars * 5} 🪙)`, 'gold');
      setTimeout(() => { if (!this.scene.exited) this.scene.endMini({ fade: true }); }, 1800);
    }
  }

  draw(ctx) {
    const W = this.w, H = this.h, t = this.t;
    ctx.save();
    if (this.shake && !this.calm) ctx.translate((Math.random() - 0.5) * 12 * this.shake, (Math.random() - 0.5) * 12 * this.shake);
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#05051A'); g.addColorStop(1, '#22164A');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    this.bg.forEach((layer, k) => {
      for (const s of layer) {
        const x = ((s.x * W - t * (40 + k * 90)) % W + W) % W;
        ctx.fillStyle = `rgba(255,255,255,${0.4 + k * 0.25})`; ell(ctx, x, s.y * H, s.s, s.s); ctx.fill();
        if (k === 2) { ctx.fillRect(x, s.y * H - 0.5, 10 + k * 6, 1); }
      }
    });
    // the Moon shrinking behind, Planet Bloop growing ahead
    const mx = W * 0.1 - this.prog * W * 0.4;
    if (mx > -200) { ctx.fillStyle = '#B9B6CF'; ell(ctx, mx, H * 0.85, 150, 150); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); }
    const pr = 30 + this.prog * this.prog * H * 0.6, px = W + 40 - this.prog * W * 0.25;
    ctx.fillStyle = '#9A97A8'; ell(ctx, px, H * 0.5, pr, pr); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(200,107,255,.35)'; ell(ctx, px - pr * 0.2, H * 0.5 - pr * 0.3, pr * 0.4, pr * 0.2); ctx.fill();
    if (this.prog > 0.6) text(ctx, '🪐 Planet Bloop', px - pr * 0.4, H * 0.5 - pr - 20, { size: 18, color: '#E8C8FF', width: 4 });

    for (const o of this.things) {
      if (o.kind === 'star') { star(ctx, o.x, o.y, 15, '#FFE066', OUT, 5, 0.45); if (Math.sin(t * 8 + o.x) > 0.5) star(ctx, o.x + 12, o.y - 12, 4, '#fff', null, 4, 0.3); }
      else if (o.kind === 'bat') drawGloomBat(ctx, o.x, o.y, o.t, { scale: 1.2 });
      else {
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot);
        ctx.beginPath();
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, rr2 = o.r * (0.8 + ((i * 37) % 7) / 20); ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
        ctx.closePath(); ctx.fillStyle = '#8E8AA8'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#6E6A88'; ell(ctx, -o.r * 0.3, -o.r * 0.2, o.r * 0.22, o.r * 0.18); ctx.fill(); ell(ctx, o.r * 0.3, o.r * 0.25, o.r * 0.15, o.r * 0.12); ctx.fill();
        ctx.restore();
      }
    }
    // the rocket (nose to the right) with the hero in the window and Glim waving on top
    const rx = W * 0.22;
    ctx.save();
    if (this.bonkT > 0 && Math.floor(this.bonkT * 12) % 2) ctx.globalAlpha = 0.5;
    ctx.translate(rx - 70, this.y); ctx.rotate(Math.PI / 2 + this.vy * 0.0006);
    drawRocket(ctx, 0, 0, t, { scale: 0.62, flame: 0.9, rider: this.rider });
    ctx.restore();
    drawGlim(ctx, rx - 20, this.y - 26 + Math.sin(t * 4) * 3, t, { scale: 0.55, happy: true });

    // progress bar
    const bw = Math.min(460, W - 160);
    rr(ctx, W / 2 - bw / 2, 16, bw, 18, 9); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    rr(ctx, W / 2 - bw / 2 + 2, 18, (bw - 4) * this.prog, 14, 7); ctx.fillStyle = '#7CF0D8'; ctx.fill();
    text(ctx, '🌙', W / 2 - bw / 2 - 18, 25, { size: 20, stroke: null });
    text(ctx, '🪐', W / 2 + bw / 2 + 18, 25, { size: 20, stroke: null });
    text(ctx, `⭐ ${this.stars}`, 60, 60, { size: 22, color: '#FFE066', width: 5 });
    if (this.t < 5) text(ctx, '▲ ▼  or tap above / below the rocket', W / 2, H - 30, { size: 18, width: 4 });
    ctx.restore();
  }
}
