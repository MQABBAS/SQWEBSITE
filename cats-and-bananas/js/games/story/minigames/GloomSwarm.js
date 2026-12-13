import { FAST } from '../../../config.js';
import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { text } from '../../../core/Renderer.js';
import { drawGloomBat, drawGloomBlob } from '../../../entities/SpaceFolk.js';
import { Economy } from '../../../systems/EconomySystem.js';
import { toast } from '../../../ui/Toast.js';

// 🦇 Gloom bats (Moon) or ⚫ gloom blobs (Planet Bloop) pour out of a hiding place.
// Tap / click them to pop them with the Banana Blaster (F pops the nearest one).
// They never hurt you: they only bump you and giggle.
export class GloomSwarm {
  constructor(scene, task) {
    this.scene = scene;
    this.task = task;
    this.kind = task.kind || 'bats';
    this.need = FAST ? 3 : (task.count || 10);
    this.popped = 0;
    this.t = 0;
    this.items = [];
    this.spawnT = 0.3;
    this.bolts = [];
    this.home = scene.world.find(task.at) || { x: scene.player.x + 300, y: 450 };
    this.uniT = 3;
    this.wantsTaps = true;
    scene.player.weapon = true;
    toast(this.kind === 'bats' ? '🦇 Gloom bats! Tap them to POP them!' : '⚫ Gloom blobs are slurping up the colours! Tap to POP them!', 'gold');
    Audio.sfx('screech');
  }

  target() { return null; }

  update(dt) {
    this.t += dt;
    const sc = this.scene, p = sc.player;
    // keep a few on screen until enough are popped
    const alive = this.items.filter(b => !b.dead).length;
    this.spawnT -= dt;
    if (this.spawnT <= 0 && alive < 4 && this.popped + alive < this.need) {
      this.spawnT = 0.7;
      const h = this.home;
      this.items.push({ x: h.x + (Math.random() - 0.5) * 60, y: (h.y || 450) - 60 - Math.random() * 40, vx: 0, vy: -80, t: Math.random() * 6, hurt: 0, bump: 0 });
    }
    for (const b of this.items) {
      if (b.dead) continue;
      b.t += dt; b.hurt = Math.max(0, b.hurt - dt); b.bump = Math.max(0, b.bump - dt);
      // swoop around the hero in loops (blobs hop on the ground)
      const ring = 130 + Math.sin(b.t * 0.7) * 60;
      const tx = p.x + Math.cos(b.t * 1.3) * ring;
      const ty = this.kind === 'bats' ? p.y - 110 + Math.sin(b.t * 2.1) * 60 : sc.world.groundY(b.x) - 20 - Math.abs(Math.sin(b.t * 4)) * 50;
      b.vx += (tx - b.x) * dt * 2.2 - b.vx * dt * 1.5;
      b.vy += (ty - b.y) * dt * 2.2 - b.vy * dt * 1.5;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (!b.bump && Math.hypot(b.x - p.x, b.y - (p.y - 50)) < 34) {
        b.bump = 1.5; b.vx = (b.x - p.x) * 6; b.vy = -200;
        sc.particles.floatText(b.x, b.y - 20, this.kind === 'bats' ? 'hee hee!' : 'blorp!', '#C8B8FF');
      }
    }
    for (const tp of Input.taps) this.fireAt(tp.x + sc.camera.x, tp.y);
    Input.taps.length = 0;
    // a unicorn friend helps with its Horn Beam
    const u = sc.uni;
    if (u?.helping) {
      this.uniT -= dt;
      const b = this.nearest();
      if (this.uniT <= 0 && b) { this.uniT = 4; u.hornBeam(sc, b.x, b.y); this.pop(b); }
    }
    for (const bo of this.bolts) bo.t -= dt;
    this.bolts = this.bolts.filter(bo => bo.t > 0);
    if (this.popped >= this.need && !this.finishing) this.finish();
  }

  // keyboard: F (or the POWER button) pops the nearest one
  fireAuto() { const b = this.nearest(); if (b) this.fireAt(b.x, b.y); }

  nearest() {
    const p = this.scene.player;
    return this.items.filter(b => !b.dead).sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0] || null;
  }

  fireAt(wx, wy) {
    if (this.finishing) return;
    const p = this.scene.player;
    p.facing = wx >= p.x ? 1 : -1;
    const ox = p.x + p.facing * 22, oy = p.y - 52;
    p.aim = Math.atan2(wy - oy, wx - ox); p.recoil = 1; p.muzzle = 1;
    Audio.sfx('blaster');
    this.bolts.push({ x1: ox + Math.cos(p.aim) * 50, y1: oy + Math.sin(p.aim) * 50, x2: wx, y2: wy, t: 0.12 });
    // generous hit area: little fingers are not always precise
    const hit = this.items.filter(b => !b.dead).sort((a, c) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(c.x - wx, c.y - wy))[0];
    if (hit && Math.hypot(hit.x - wx, hit.y - wy) < 48) this.pop(hit);
  }

  pop(b) {
    b.dead = true;
    this.popped++;
    const sc = this.scene;
    Audio.sfx('batPop');
    sc.particles.burst(b.x, b.y, 16, { type: 'sparkle', colors: this.kind === 'bats' ? ['#C8B8FF', '#FFE066', '#fff'] : ['#FF6B8B', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'], speed: 200, life: 0.7, size: 7 });
    sc.particles.floatText(b.x, b.y - 24, `POP! ${this.popped}/${this.need}`, '#FFE066');
    Economy.add(2);
  }

  finish() {
    this.finishing = true;
    this.scene.player.weapon = false;
    Audio.sfx('fanfare');
    toast(this.kind === 'bats' ? '🦇 All the gloom bats are gone!' : '🌈 No more gloom blobs! The colours are safe!', 'gold');
    setTimeout(() => { if (!this.scene.exited) this.scene.endMini(); }, 600);
  }

  destroy() { this.scene.player.weapon = false; }

  drawWorld(ctx) {
    for (const b of this.items) {
      if (b.dead) continue;
      if (this.kind === 'bats') drawGloomBat(ctx, b.x, b.y, b.t, { scale: 1.3, hurt: b.hurt });
      else drawGloomBlob(ctx, b.x, b.y, b.t, { scale: 1.3, hurt: b.hurt });
    }
    for (const bo of this.bolts) {
      ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bo.x1, bo.y1); ctx.lineTo(bo.x2, bo.y2); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
  }

  drawScreen(ctx, w) {
    text(ctx, `${this.kind === 'bats' ? '🦇' : '⚫'} ${this.popped} / ${this.need}`, w / 2, 112, { size: 24, color: '#FFE066', width: 5 });
    if (this.t < 6) text(ctx, '👆 Tap them to POP!', w / 2, 142, { size: 18, width: 4 });
  }
}
