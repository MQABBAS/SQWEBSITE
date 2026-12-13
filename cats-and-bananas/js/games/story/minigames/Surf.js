import { CONFIG } from '../../../config.js';
import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text, star, cloud } from '../../../core/Renderer.js';
import { drawCharacter } from '../../../entities/Character.js';
import { drawSeagull } from '../../../entities/Critters.js';
import { Economy } from '../../../systems/EconomySystem.js';

// Level 3: the friendly surf contest with Gully. Ride the rolling waves,
// tap ▲ (or the screen) to hop and catch stars. Nobody loses: every star is a prize!
export class Surf {
  constructor(scene, task) {
    this.scene = scene;
    this.fullscreen = true;
    this.hud = true;
    this.duration = Math.max(6, (task.seconds || 45) * CONFIG.TIMER_SCALE);
    this.t = 0;
    this.state = 'count';
    this.count = 3;
    this.scroll = 0;
    this.rider = { y: 360, vy: 0, air: false, tilt: 0 };
    this.gully = { y: 360, vy: 0, air: false, jumpT: 1.5 };
    this.stars = [];
    this.spawnT = 0.5;
    this.caught = 0;
    this.gullyStars = 0;
    Audio.music('beach');
  }

  get w() { return this.scene.game.view.w; }
  waveY(x) { const s = x + this.scroll; return 372 + Math.sin(s * 0.011) * 26 + Math.sin(s * 0.027 + 1) * 10; }

  update(dt) {
    this.t += dt;
    const W = this.w;
    if (this.state === 'count') {
      const prev = Math.ceil(this.count);
      this.count -= dt;
      if (Math.ceil(this.count) !== prev && this.count > 0) Audio.sfx('boop');
      if (this.count <= 0) { this.state = 'ride'; this.rideT = 0; Audio.sfx('chime'); }
    }
    this.scroll += (this.state === 'ride' ? 280 : 120) * dt;
    const rx = W * 0.3, gx = W * 0.55;

    // hero
    const r = this.rider;
    const jump = this.state === 'ride' && (Input.consume('jump') || Input.taps.length > 0 || (Input.dir.up && !this.upHeld));
    this.upHeld = Input.dir.up;
    if (jump && !r.air) { r.air = true; r.vy = -640; Audio.sfx('jump'); }
    if (r.air) {
      r.vy += 1500 * dt; r.y += r.vy * dt;
      if (r.y >= this.waveY(rx) && r.vy > 0) { r.air = false; Audio.sfx('splash'); this.scene.particles.burst(rx, r.y, 14, { type: 'drop', color: '#E9F8FF', speed: 200, up: 120, g: 700, life: 0.7, size: 5 }); }
    } else r.y = this.waveY(rx);
    r.tilt = Math.atan2(this.waveY(rx + 10) - this.waveY(rx - 10), 20);

    // Gully hops on his own
    const g = this.gully;
    g.jumpT -= dt;
    if (this.state === 'ride' && g.jumpT <= 0 && !g.air) { g.air = true; g.vy = -560; g.jumpT = 1.2 + Math.random() * 1.6; }
    if (g.air) { g.vy += 1500 * dt; g.y += g.vy * dt; if (g.y >= this.waveY(gx) && g.vy > 0) g.air = false; } else g.y = this.waveY(gx);

    if (this.state === 'ride') {
      this.rideT += dt;
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawnT = 0.55 + Math.random() * 0.4; this.stars.push({ x: W + 30, y: 150 + Math.random() * 170, spin: Math.random() * 6, gold: Math.random() < 0.15 }); }
      for (const s of this.stars) {
        s.x -= 280 * dt; s.spin += dt * 3;
        if (!s.got && Math.hypot(s.x - rx, s.y - (r.y - 50)) < 48) {
          s.got = true; this.caught += s.gold ? 3 : 1; Audio.sfx('coin');
          this.scene.particles.burst(s.x, s.y, 10, { type: 'sparkle', color: '#FFF3A6', speed: 150, life: 0.6, size: 6 });
          this.scene.particles.floatText(s.x, s.y - 20, s.gold ? '+3 ⭐' : '+1 ⭐');
        }
        if (!s.got && Math.hypot(s.x - gx, s.y - (g.y - 40)) < 40) { s.got = true; this.gullyStars++; }
      }
      this.stars = this.stars.filter(s => s.x > -40 && !s.got);
      if (this.rideT >= this.duration) this.finish();
    }
  }

  async finish() {
    this.state = 'done';
    Audio.sfx('fanfare');
    this.scene.particles.confetti(this.w / 2, 200, 80);
    const coins = this.caught * 5;
    Economy.add(coins);
    await this.scene.say([
      { who: 'gully', text: this.caught >= this.gullyStars ? `WOW! You caught ${this.caught} stars! You out-surfed me, {name}! 🏄` : `You caught ${this.caught} stars! I got ${this.gullyStars}. Gnarly riding, {name}!` },
      { who: 'gully', text: `That's ${coins} Mew Coins for you, surf buddy!` },
    ]);
    Audio.music(this.scene.level.music);
    this.scene.endMini({ fade: true });
  }

  draw(ctx) {
    const W = this.w, H = 540;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#7FD3FF'); sky.addColorStop(0.55, '#CFF1FF'); sky.addColorStop(1, '#FFF1C9');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFF3A6'; ell(ctx, W * 0.8, 90, 46, 46); ctx.fill();
    for (let i = 0; i < 4; i++) cloud(ctx, ((i * 300 - this.scroll * 0.1) % (W + 300) + W + 300) % (W + 300) - 150, 70 + (i % 2) * 40, 0.9, 0.9);
    // far sea + island
    ctx.fillStyle = '#4FB3E8'; ctx.fillRect(0, 250, W, H);
    ctx.fillStyle = '#7CC86E'; ell(ctx, ((W * 0.7 - this.scroll * 0.05) % (W + 400) + W + 400) % (W + 400) - 200, 252, 90, 18); ctx.fill();
    // wave layers
    const layer = (off, amp, col, base) => {
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W + 20; x += 16) ctx.lineTo(x, base + Math.sin((x + this.scroll * off) * 0.01) * amp);
      ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    };
    layer(0.4, 10, '#6CC6F0', 290);
    layer(0.7, 14, '#5BB8EC', 320);
    // main wave the riders sit on
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 20; x += 10) ctx.lineTo(x, this.waveY(x) + 10);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = '#3FA6E3'; ctx.fill();
    ctx.strokeStyle = '#E9F8FF'; ctx.lineWidth = 5; ctx.beginPath();
    for (let x = 0; x <= W + 20; x += 10) ctx.lineTo(x, this.waveY(x) + 10);
    ctx.stroke();

    for (const s of this.stars) star(ctx, s.x, s.y + Math.sin(s.spin) * 6, s.gold ? 17 : 13, s.gold ? '#FFC233' : '#FFF3A6');

    const rx = W * 0.3, gx = W * 0.55, r = this.rider, g = this.gully;
    // Gully
    this.board(ctx, gx, g.y, 0, '#5BC0EB');
    drawSeagull(ctx, gx, g.y - 6, this.t, { scale: 1.3, bandana: true });
    // hero
    ctx.save(); ctx.translate(rx, r.y); ctx.rotate(r.air ? -0.2 : r.tilt);
    this.board(ctx, 0, 0, 0, '#FF8FB1');
    drawCharacter(ctx, Save.data.hero, { x: 0, y: -8, anim: r.air ? 'jump' : 'idle', t: this.t, cos: Save.data.cosmetics.equipped, shadow: false });
    ctx.restore();

    // top info
    const left = this.state === 'ride' ? Math.max(0, Math.ceil(this.duration - this.rideT)) : Math.ceil(this.duration);
    rr(ctx, W / 2 - 150, 96, 300, 36, 16); ctx.fillStyle = 'rgba(255,246,229,.95)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    text(ctx, `⭐ ${this.caught}   ·   🐦 ${this.gullyStars}   ·   ⏱ ${left}s`, W / 2, 114, { size: 18, color: OUT, stroke: null });
    if (this.state === 'count') text(ctx, this.count > 0.05 ? String(Math.ceil(this.count)) : 'SURF!', W / 2, 250, { size: 90, color: '#FFE066', width: 10 });
    else if (this.state === 'ride' && this.rideT < 3) text(ctx, 'Tap ▲ to hop and catch ⭐!', W / 2, 170, { size: 26, color: '#fff', width: 6 });
  }

  board(ctx, x, y, rot, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ell(ctx, 0, 2, 44, 7); ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(-30, 0, 60, 3);
    ctx.restore();
  }
}
