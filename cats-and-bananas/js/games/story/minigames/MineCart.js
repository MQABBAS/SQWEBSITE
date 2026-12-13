import { FAST } from '../../../config.js';
import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text, star, rng } from '../../../core/Renderer.js';
import { drawCharacter } from '../../../entities/Character.js';
import { drawRuby } from '../../../entities/BlockFolk.js';
import { Economy } from '../../../systems/EconomySystem.js';
import { toast } from '../../../ui/Toast.js';

// 🛤️ Mine-Cart Dash! Ride the rails out of the Glimmer Caves.
// JUMP (▲, space or tap the top half) over gaps and rocks · DUCK (▼ or tap the bottom half) under low beams.
// Grab 💎 gems for coins. Bumping just wobbles the cart: you can't lose.
export class MineCart {
  constructor(scene, task) {
    this.scene = scene;
    this.task = task;
    this.fullscreen = true;
    this.hud = false;
    this.t = 0;
    this.dur = FAST ? 5 : (task.seconds || 42);
    this.prog = 0;
    this.speed = 330;
    this.y = 0; this.vy = 0;              // cart height above the rails (0 = on the rails)
    this.duck = 0;
    this.things = [];
    this.spawnT = 1.4;
    this.gems = 0; this.bumps = 0;
    this.bonkT = 0; this.shake = 0;
    this.calm = !!Save.data.settings.calmMode;
    if (this.calm) this.speed = 270;
    this.dist = 0;
    const r = rng(77);
    this.crystals = Array.from({ length: 30 }, () => ({ x: r(), y: r(), s: 0.6 + r(), c: ['#8CF0FF', '#FF8FC8', '#FFE066', '#B79CFF'][Math.floor(r() * 4)] }));
    this.rider = { hero: Save.data.hero, cos: Save.data.cosmetics.equipped };
    Audio.music('minecart'); Audio.sfx('rattle');
    toast('🛤️ Mine-Cart Dash! JUMP over gaps ▲ · DUCK under beams ▼', 'gold');
    Input.releaseAll();
  }

  get w() { return this.scene.game.view.w; }
  get h() { return this.scene.game.view.h; }
  get railY() { return this.h * 0.74; }
  get cx() { return this.w * 0.26; }

  jump() {
    if (this.y > 0.5) return;
    this.vy = 640; this.duck = 0;
    Audio.sfx('jump');
  }

  update(dt) {
    this.t += dt;
    const W = this.w, H = this.h;
    this.prog = Math.min(1, this.prog + dt / this.dur);
    this.bonkT = Math.max(0, this.bonkT - dt);
    this.shake = Math.max(0, this.shake - dt * 2);
    const sp = this.speed * (1 + this.prog * 0.25);
    this.dist += sp * dt;
    // controls
    if (Input.consume('jump') || Input.dir.up) this.jump();
    if (Input.dir.down) this.duck = 0.25;
    for (const tp of Input.taps) { if (tp.y < H * 0.55) this.jump(); else this.duck = 0.7; }
    Input.taps.length = 0;
    this.duck = Math.max(0, this.duck - dt);
    // jumping
    if (this.y > 0 || this.vy > 0) {
      this.vy -= 1900 * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; Audio.sfx('thunk'); }
    }
    if (Math.random() < dt * 3) Audio.sfx('rattle');
    // the track ahead
    if (this.prog < 0.93) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        const k = Math.random();
        const kind = k < 0.3 ? 'gap' : k < 0.55 ? 'beam' : k < 0.72 ? 'rock' : 'gems';
        this.spawnT = (this.calm ? 1.5 : 1.15) + Math.random() * 0.6 - this.prog * 0.3;
        if (kind === 'gems') {
          const high = Math.random() < 0.5;
          for (let i = 0; i < 4; i++) this.things.push({ kind: 'gem', x: W + 60 + i * 46, y: high ? 150 : 40, c: this.crystals[i].c });
        } else {
          this.things.push({ kind, x: W + 80, w: kind === 'gap' ? 90 : 40 });
          if (kind === 'gap' && Math.random() < 0.6) this.things.push({ kind: 'gem', x: W + 125, y: 180, c: '#FF8FC8' });
        }
      }
    }
    const cx = this.cx;
    for (const o of this.things) {
      o.x -= sp * dt;
      if (o.hit) continue;
      if (o.kind === 'gem') {
        if (Math.abs(o.x - cx) < 40 && Math.abs(o.y - (this.y + 50)) < 60) {
          o.hit = true; this.gems++; Economy.add(4); Audio.sfx('coin');
          this.scene.particles.burst(o.x, this.railY - o.y, 10, { type: 'sparkle', colors: [o.c, '#FFFFFF'], speed: 160, life: 0.5, size: 6 });
        }
        continue;
      }
      if (Math.abs(o.x - cx) > o.w / 2 + 26) continue;
      let bump = false;
      if (o.kind === 'gap' && this.y < 6) bump = true;
      if (o.kind === 'rock' && this.y < 30) bump = true;
      if (o.kind === 'beam' && this.duck <= 0 && this.y < 120) bump = true;
      if (bump) {
        o.hit = true; this.bumps++;
        this.bonkT = 1; this.shake = 0.6;
        Audio.sfx('bonk');
        this.scene.particles.burst(cx, this.railY - 40, 14, { colors: ['#B8B4C8', '#FFF3A6'], speed: 200, life: 0.6, size: 6 });
        if (o.kind === 'gap') { this.vy = 520; this.y = 1; }   // a friendly bounce over the gap
        if (this.bumps === 1) toast(o.kind === 'beam' ? 'Bonk! DUCK ▼ under the low beams!' : 'Whoa! JUMP ▲ over gaps and rocks!');
      }
    }
    this.things = this.things.filter(o => o.x > -120);
    if (this.prog >= 1 && !this.done) {
      this.done = true;
      Audio.sfx('fanfare');
      toast(`🛤️ What a ride! You grabbed ${this.gems} 💎 (+${this.gems * 4} 🪙)`, 'gold');
      setTimeout(() => { if (!this.scene.exited) this.scene.endMini({ fade: true, then: () => { const e = this.task.endAt && this.scene.world.find(this.task.endAt); if (e) this.scene.teleport(e.x); } }); }, 1600);
    }
  }

  draw(ctx) {
    const W = this.w, H = this.h, t = this.t, R = this.railY, d = this.dist;
    ctx.save();
    if (this.shake && !this.calm) ctx.translate((Math.random() - 0.5) * 12 * this.shake, (Math.random() - 0.5) * 12 * this.shake);
    // cave walls
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2A2038'); g.addColorStop(1, '#4A3A5A');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    // far blocky wall with crystals
    for (let i = -1; i < W / 70 + 2; i++) for (let j = 0; j < 7; j++) {
      const x = i * 70 - ((d * 0.3) % 70), y = j * 70 - 20;
      ctx.fillStyle = (i + j + Math.floor(d * 0.3 / 70)) % 3 ? 'rgba(90,72,112,.6)' : 'rgba(110,90,136,.6)';
      rr(ctx, x + 3, y + 3, 64, 64, 9); ctx.fill();
    }
    for (const c of this.crystals) {
      const x = ((c.x * W * 2 - d * 0.5) % (W * 2) + W * 2) % (W * 2) - 40, y = c.y * R * 0.7 + 30;
      ctx.fillStyle = c.c; ctx.globalAlpha = 0.6 + Math.sin(t * 3 + c.x * 9) * 0.3;
      ctx.beginPath(); ctx.moveTo(x, y - 14 * c.s); ctx.lineTo(x + 7 * c.s, y); ctx.lineTo(x, y + 14 * c.s); ctx.lineTo(x - 7 * c.s, y); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // lamps on posts
    for (let i = -1; i < W / 260 + 2; i++) {
      const x = i * 260 - (d % 260);
      const gl = ctx.createRadialGradient(x, R - 170, 4, x, R - 170, 90); gl.addColorStop(0, 'rgba(255,230,140,.5)'); gl.addColorStop(1, 'rgba(255,230,140,0)');
      ctx.fillStyle = gl; ell(ctx, x, R - 170, 90, 90); ctx.fill();
      ctx.fillStyle = '#8A6142'; ctx.fillRect(x - 4, R - 160, 8, 160);
      ctx.fillStyle = '#FFE680'; rr(ctx, x - 9, R - 184, 18, 22, 5); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
    }
    // the floor and rails (with gaps)
    const gaps = this.things.filter(o => o.kind === 'gap');
    ctx.fillStyle = '#5A4A6A'; ctx.fillRect(-20, R + 14, W + 40, H);
    for (const gp of gaps) { ctx.fillStyle = '#1A1226'; ctx.fillRect(gp.x - gp.w / 2, R + 6, gp.w, H); }
    const inGap = x => gaps.some(gp => x > gp.x - gp.w / 2 && x < gp.x + gp.w / 2);
    for (let x = -((d) % 34) - 34; x < W + 34; x += 34) if (!inGap(x + 10)) { ctx.fillStyle = '#8A6142'; rr(ctx, x, R + 4, 22, 10, 3); ctx.fill(); }
    ctx.strokeStyle = '#B8B4C8'; ctx.lineWidth = 5;
    ctx.beginPath();
    let on = false;
    for (let x = -10; x <= W + 10; x += 6) {
      if (inGap(x)) { on = false; continue; }
      if (!on) { ctx.moveTo(x, R); on = true; } else ctx.lineTo(x, R);
    }
    ctx.stroke();
    // things
    for (const o of this.things) {
      if (o.kind === 'gem' && !o.hit) {
        const y = R - o.y - 30 + Math.sin(t * 5 + o.x * 0.05) * 4;
        ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.fillStyle = o.c;
        ctx.beginPath(); ctx.moveTo(o.x, y - 13); ctx.lineTo(o.x + 10, y - 2); ctx.lineTo(o.x, y + 12); ctx.lineTo(o.x - 10, y - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (Math.sin(t * 8 + o.x) > 0.6) star(ctx, o.x + 8, y - 12, 3.5, '#fff', null, 4, 0.3);
      } else if (o.kind === 'rock') {
        ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.fillStyle = '#9A93B3';
        rr(ctx, o.x - 20, R - 34, 40, 34, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, o.x - 13, R - 29, 20, 5, 3); ctx.fill();
      } else if (o.kind === 'beam') {
        ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.fillStyle = '#B07A4F';
        rr(ctx, o.x - 8, 0, 16, R - 100, 3); ctx.fill(); ctx.stroke();
        rr(ctx, o.x - 34, R - 130, 68, 28, 6); ctx.fill(); ctx.stroke();
        text(ctx, '▼', o.x, R - 145, { size: 18, color: '#FFE066', width: 4 });
      }
    }
    // the cart with the hero and Ruby
    const cx = this.cx, cy = R - this.y;
    ctx.save();
    if (this.bonkT > 0 && Math.floor(this.bonkT * 12) % 2) ctx.globalAlpha = 0.55;
    const tilt = this.y > 0 ? -this.vy * 0.0004 : Math.sin(t * 20) * 0.02;
    ctx.translate(cx, cy); ctx.rotate(tilt);
    const ducking = this.duck > 0;
    drawCharacter(ctx, this.rider.hero, { x: 10, y: -22 + (ducking ? 22 : 0), facing: 1, anim: ducking ? 'crouch' : 'idle', t, cos: this.rider.cos, scale: 0.8, shadow: false });
    drawRuby(ctx, -22, -20 + (ducking ? 20 : 0), t, { facing: 1, scale: 0.65, happy: true });
    ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.fillStyle = '#C98E5B';
    rr(ctx, -46, -46, 92, 40, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#B07A4F'; ctx.fillRect(-42, -30, 84, 5);
    ctx.fillStyle = '#4A3B2A';
    for (const wx of [-26, 26]) { ctx.save(); ctx.translate(wx, -4); ctx.rotate(d * 0.05); ell(ctx, 0, 0, 10, 10); ctx.fill(); ctx.strokeStyle = '#8F8BAD'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke(); ctx.restore(); }
    ctx.restore();
    // sparks under the wheels
    if (this.y === 0 && Math.random() < 0.5) this.scene.particles.add({ type: 'dot', x: cx - 30, y: R, vx: -200, vy: -60 - Math.random() * 80, life: 0.3, size: 3, color: '#FFE066' });

    // progress
    const bw = Math.min(460, W - 160);
    rr(ctx, W / 2 - bw / 2, 16, bw, 18, 9); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    rr(ctx, W / 2 - bw / 2 + 2, 18, (bw - 4) * this.prog, 14, 7); ctx.fillStyle = '#8CF0FF'; ctx.fill();
    text(ctx, '⛏️', W / 2 - bw / 2 - 18, 25, { size: 20, stroke: null });
    text(ctx, '🌞', W / 2 + bw / 2 + 18, 25, { size: 20, stroke: null });
    text(ctx, `💎 ${this.gems}`, 60, 60, { size: 22, color: '#8CF0FF', width: 5 });
    if (this.t < 6) text(ctx, 'Tap TOP to jump ▲ · tap BOTTOM to duck ▼', W / 2, H - 26, { size: 18, width: 4 });
    // daylight at the end of the tunnel
    if (this.prog > 0.85) { ctx.fillStyle = `rgba(255,250,220,${(this.prog - 0.85) / 0.15 * 0.9})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }
}
