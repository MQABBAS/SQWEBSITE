import { FAST } from '../../../config.js';
import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text, star, rng } from '../../../core/Renderer.js';
import { drawCharacter } from '../../../entities/Character.js';
import { drawOwl } from '../../../entities/Critters.js';

// Level 4: sleepy little stars drift down from the sky. Catch them gently!
// Move with ◀ ▶ (or tap where you want to go). Catching enough wakes up Space power.
export class StarCatch {
  constructor(scene, task) {
    this.scene = scene;
    this.fullscreen = true;
    this.hud = true;
    this.need = FAST ? 3 : (task.count || 12);
    this.caught = 0;
    this.t = 0;
    this.x = scene.game.view.w / 2;
    this.tx = null;
    this.facing = 1;
    this.stars = [];
    this.spawnT = 0.4;
    this.done = false;
    const r = rng(42);
    this.bg = Array.from({ length: 90 }, () => ({ x: r(), y: r() * 0.75, s: 0.6 + r() * 1.6, p: r() * 6 }));
  }

  get w() { return this.scene.game.view.w; }

  update(dt) {
    this.t += dt;
    const W = this.w;
    let dir = 0;
    if (Input.dir.left) dir -= 1;
    if (Input.dir.right) dir += 1;
    if (Input.taps.length) this.tx = Input.taps[Input.taps.length - 1].x;
    if (dir) this.tx = null;
    if (this.tx != null) { const d = this.tx - this.x; dir = Math.abs(d) < 8 ? 0 : Math.sign(d); if (!dir) this.tx = null; }
    const speed = 320 * (Input.sprinting ? 1.4 : 1);
    this.x = Math.max(40, Math.min(W - 40, this.x + dir * speed * dt));
    if (dir) this.facing = dir;
    this.moving = !!dir;

    if (!this.done) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = 0.7 + Math.random() * 0.6;
        // in calm mode (and early on) stars fall near you
        const near = Save.data.settings.calmMode || this.caught < 2;
        const x = near ? Math.max(40, Math.min(W - 40, this.x + (Math.random() - 0.5) * 300)) : 40 + Math.random() * (W - 80);
        this.stars.push({ x, y: -20, vy: 85 + Math.random() * 60, sway: Math.random() * 6, face: Math.random() < 0.5 });
      }
    }
    for (const s of this.stars) {
      s.y += s.vy * dt; s.sway += dt * 2;
      const sx = s.x + Math.sin(s.sway) * 18;
      if (!s.got && !this.done && Math.abs(sx - this.x) < 52 && Math.abs(s.y - 400) < 50) {
        s.got = true; this.caught++;
        Audio.sfx('chime');
        this.scene.particles.burst(sx, s.y, 14, { type: 'sparkle', colors: ['#FFF3A6', '#B79CFF'], speed: 160, life: 0.7, size: 7 });
        if (this.caught >= this.need) this.finish();
      }
    }
    this.stars = this.stars.filter(s => !s.got && s.y < 560);
  }

  async finish() {
    this.done = true;
    Audio.sfx('powerup');
    this.scene.particles.burst(this.x, 380, 60, { type: 'sparkle', colors: ['#FFF3A6', '#B79CFF', '#7B68D9', '#fff'], speed: 320, life: 1.4, size: 8 });
    await new Promise(r => setTimeout(r, 900));
    if (this.scene.exited) return;
    this.scene.endMini({ fade: true });
  }

  draw(ctx) {
    const W = this.w, H = 540;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#141238'); g.addColorStop(0.6, '#2E2A6B'); g.addColorStop(1, '#5A4C9A');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const b of this.bg) { ctx.globalAlpha = 0.5 + Math.sin(this.t * 2 + b.p) * 0.4; ctx.fillStyle = '#fff'; ell(ctx, b.x * W, b.y * H, b.s, b.s); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#FFF6D8'; ell(ctx, W * 0.15, 90, 34, 34); ctx.fill();
    ctx.fillStyle = '#2E2A6B'; ell(ctx, W * 0.15 + 14, 82, 30, 30); ctx.fill();
    // snowy meadow
    ctx.fillStyle = '#3E3A7A';
    ctx.beginPath(); ctx.moveTo(0, 470); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 300 + Math.sin(x * 0.01) * 40 + (x % 120 === 0 ? -30 : 0)); ctx.lineTo(W, 470); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E8ECFF'; ctx.fillRect(0, 440, W, 100);
    ctx.fillStyle = '#C9D0F5'; for (let x = 0; x < W; x += 70) { ell(ctx, x + 20, 446, 40, 8); ctx.fill(); }

    drawOwl(ctx, W * 0.82 + Math.sin(this.t) * 30, 170 + Math.sin(this.t * 2) * 10, this.t, { scale: 1.8, professor: true, flap: true, facing: -1 });

    for (const s of this.stars) {
      const sx = s.x + Math.sin(s.sway) * 18;
      ctx.fillStyle = 'rgba(255,243,166,.25)'; ell(ctx, sx, s.y, 26, 26); ctx.fill();
      star(ctx, sx, s.y, 16, '#FFF3A6');
      if (s.face) { ctx.fillStyle = OUT; ell(ctx, sx - 4, s.y - 1, 1.5, 1.5); ctx.fill(); ell(ctx, sx + 4, s.y - 1, 1.5, 1.5); ctx.fill(); }
    }
    drawCharacter(ctx, Save.data.hero, { x: this.x, y: 450, facing: this.facing, anim: this.moving ? 'run' : 'idle', t: this.t, cos: Save.data.cosmetics.equipped });
    // a little catching net of light
    ctx.strokeStyle = `rgba(255,243,166,${0.5 + Math.sin(this.t * 5) * 0.3})`; ctx.lineWidth = 3;
    ell(ctx, this.x, 400, 40, 14); ctx.stroke();

    rr(ctx, W / 2 - 120, 96, 240, 36, 16); ctx.fillStyle = 'rgba(255,246,229,.95)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    text(ctx, `⭐ ${this.caught} / ${this.need} stars caught`, W / 2, 114, { size: 18, color: OUT, stroke: null });
    if (this.t < 3.5) text(ctx, 'Move ◀ ▶ (or tap) to catch falling stars!', W / 2, 170, { size: 22, color: '#FFF3A6', width: 6 });
  }
}
