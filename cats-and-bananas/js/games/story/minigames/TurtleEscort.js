import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, rr, text, ell } from '../../../core/Renderer.js';
import { drawTurtle, drawSeagull } from '../../../entities/Critters.js';
import { Economy } from '../../../systems/EconomySystem.js';
import { toast } from '../../../ui/Toast.js';

// Level 3: five baby turtles hatch and toddle after you in a line.
// Lead them to the sea! Curious seagulls swoop down to peek at them; the
// turtles hide in their shells until you walk over (or tap the gull) to shoo it.
export class TurtleEscort {
  constructor(scene, task) {
    this.scene = scene;
    const W = scene.world;
    this.nest = W.find(task.nest || 'nest');
    this.goal = W.find(task.goal || 'seaEdge');
    this.n = task.count || 5;
    this.turtles = Array.from({ length: this.n }, (_, i) => ({ x: this.nest.x - 20 + i * 10, y: this.nest.y, lag: 16 + i * 11, hide: false, home: false, t: i, facing: 1, anim: 'idle', swimT: 0 }));
    this.gulls = [];
    this.gullT = 7;
    this.homeCount = 0;
    this.hatchT = 1.6;
    this.shooed = 0;
    this.t = 0;
    this.done = false;
    Audio.sfx('pop');
    scene.particles.burst(this.nest.x, this.nest.y - 10, 16, { color: '#FFF6E5', speed: 140, up: 120, g: 500, life: 0.9, size: 5 });
  }

  update(dt) {
    this.t += dt;
    const sc = this.scene, p = sc.player, W = sc.world;
    if (this.hatchT > 0) { this.hatchT -= dt; return; }

    // turtles follow the hero's path, in a line
    let blocked = false;
    const trail = sc.trail, n = trail.length;
    for (const tu of this.turtles) {
      tu.t += dt;
      if (tu.home) { tu.swimT += dt; tu.x += 70 * dt; tu.y = W.groundY(tu.x) - 4 + Math.sin(tu.swimT * 3) * 3; continue; }
      if (tu.hide || blocked) { tu.anim = 'idle'; blocked = true; continue; }
      // once the hero is at the shore, the babies waddle the last bit to the sea themselves
      const atShore = p.x > this.goal.x - 170 && tu.x > this.goal.x - 420;
      const pt = atShore ? { x: this.goal.x + 30 } : n > tu.lag ? trail[n - 1 - tu.lag] : null;
      if (pt) {
        const dx = pt.x - tu.x, step = Math.min(Math.abs(dx), 230 * dt);
        tu.x += Math.sign(dx) * step;
        tu.anim = step > 0.5 ? 'walk' : 'idle';
        if (step > 0.5) tu.facing = Math.sign(dx);
      }
      tu.y = W.groundY(tu.x);
      if (tu.x >= this.goal.x) {
        tu.home = true; this.homeCount++;
        Audio.sfx('chime');
        sc.particles.add({ type: 'text', text: '💚', x: tu.x, y: tu.y - 30, vy: -60, life: 1.2, size: 22 });
        toast(`🐢 ${this.homeCount} / ${this.n} babies reached the sea!`, 'good');
      }
    }

    // curious seagulls
    const calm = Save.data.settings.calmMode ? 1.6 : 1;
    this.gullT -= dt;
    const walkers = this.turtles.filter(t => !t.home && !t.hide);
    if (this.gullT <= 0 && walkers.length && this.gulls.length < 2) {
      this.gullT = (7 + Math.random() * 4) * calm;
      const target = walkers[Math.floor(Math.random() * walkers.length)];
      this.gulls.push({ x: target.x - 260 * (Math.random() < 0.5 ? 1 : -1), y: 120, target, state: 'swoop', t: 0 });
      Audio.sfx('squawk');
    }
    for (const g of this.gulls) {
      g.t += dt;
      if (g.state === 'swoop') {
        const tx = g.target.x + 24, ty = g.target.y - 6, dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy);
        if (g.target.home) { g.state = 'flee'; continue; }
        if (d < 10) { g.state = 'land'; g.target.hide = true; Audio.sfx('squawk'); }
        else { g.x += dx / d * 190 * dt; g.y += dy / d * 190 * dt; }
      } else if (g.state === 'land') {
        g.x = g.target.x + 24; g.y = g.target.y;
      } else if (g.state === 'flee') {
        g.y -= 260 * dt; g.x += 160 * dt;
      }
      if (g.state !== 'flee') {
        const near = Math.abs(p.x - g.x) < 70 && Math.abs(p.y - g.y) < 90;
        const tapped = Input.taps.some(tp => Math.hypot(tp.x + sc.camera.x - g.x, tp.y - (g.y - 20)) < 60);
        if (near || tapped) this.shoo(g);
      }
    }
    this.gulls = this.gulls.filter(g => g.y > -60);

    if (this.homeCount >= this.n && !this.done) {
      this.done = true;
      if (this.shooed) toast(`🐦 You shooed ${this.shooed} nosy gull${this.shooed > 1 ? 's' : ''}! +${this.shooed * 5} 🪙`, 'good');
      Economy.add(this.shooed * 5);
      sc.endMini();
    }
  }

  shoo(g) {
    g.state = 'flee';
    if (g.target) g.target.hide = false;
    this.shooed++;
    Audio.sfx('pop');
    this.scene.particles.burst(g.x, g.y - 20, 8, { type: 'dot', color: '#fff', speed: 120, life: 0.6, size: 5 });
    if (this.shooed === 1) toast('🐦 Shoo, silly gull! The baby is safe.', 'good');
  }

  target() {
    const landed = this.gulls.find(g => g.state === 'land');
    if (landed) return { x: landed.x, y: landed.y, arrowH: 80 };
    return this.goal;
  }

  drawWorld(ctx) {
    const n = this.nest;
    // nest of soft sand and eggshells
    ctx.fillStyle = '#E8C98F'; ell(ctx, n.x, n.y - 2, 60, 14); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = OUT;
    for (let i = 0; i < 5; i++) {
      const x = n.x - 36 + i * 18;
      ctx.beginPath(); ctx.moveTo(x - 7, n.y - 6); ctx.lineTo(x - 4, n.y - 13); ctx.lineTo(x, n.y - 8); ctx.lineTo(x + 4, n.y - 14); ctx.lineTo(x + 7, n.y - 6); ctx.closePath();
      ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke();
    }
    for (const tu of this.turtles) {
      if (this.hatchT > 0) { const k = 1 - this.hatchT / 1.6; ell(ctx, n.x - 30 + this.turtles.indexOf(tu) * 15, n.y - 10 - k * 6, 7, 9); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke(); continue; }
      drawTurtle(ctx, tu.x, tu.y, tu.t, { facing: tu.facing, scale: 0.45, anim: tu.anim, hide: tu.hide, swim: tu.home });
      if (tu.hide) text(ctx, '…', tu.x, tu.y - 22, { size: 14, width: 3 });
    }
    for (const g of this.gulls) {
      drawSeagull(ctx, g.x, g.y, g.t, { facing: g.state === 'flee' ? 1 : -1, flying: g.state !== 'land' });
      if (g.state === 'land') text(ctx, '❓', g.x, g.y - 52, { size: 18, stroke: null });
    }
  }

  drawScreen(ctx, w) {
    rr(ctx, w / 2 - 95, 98, 190, 32, 14); ctx.fillStyle = 'rgba(255,246,229,.95)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    text(ctx, `🐢 ${this.homeCount} / ${this.n} at the sea`, w / 2, 115, { size: 17, color: OUT, stroke: null });
  }
}
