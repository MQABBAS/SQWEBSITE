import { Audio } from '../../../core/Audio.js';
import { OUTLINE as OUT, rng, ell, rr, text, star } from '../../../core/Renderer.js';
import { drawKite, drawFox } from '../../../entities/Critters.js';
import { toast } from '../../../ui/Toast.js';
import { BaseWorld, G } from './BaseWorld.js';

// Level 2: the Whispering Forest at golden hour.
// Bouncy mushrooms, a river you cross on a vine bridge, a kite in the old oak
// and a big leaf pile with a sleepy fox cub inside.
export class ForestWorld extends BaseWorld {
  constructor(scene, level) {
    super(scene, level);
    const r = rng(21);
    this.far = Array.from({ length: 40 }, (_, i) => ({ x: i * 120 + r() * 60, h: 90 + r() * 70, w: 70 + r() * 50 }));
    this.mid = Array.from({ length: 46 }, (_, i) => ({ x: i * 150 + r() * 80, h: 160 + r() * 90, w: 60 + r() * 40, c: r() }));
    this.tufts = Array.from({ length: Math.ceil(this.worldW / 40) }, (_, i) => ({ x: i * 40 + r() * 30, s: 0.6 + r() * 0.8, flower: r() < 0.15 ? ['#FF8FB1', '#FFE066', '#B79CFF'][Math.floor(r() * 3)] : null }));
    this.leafT = 0;
    this.flyT = 0;
  }

  onPower(id, o) {
    if (id === 'earth' && o.type === 'riverSpot') {
      const river = this.water.find(w => w.river);
      o.grownT = 0; o.grown = true;
      const x0 = river.x - 20, x1 = river.x + river.w + 20;
      this.platforms.push({ x: x0, y: G, w: x1 - x0, bridge: true });
      Audio.sfx('magic');
      this.scene.particles.burst(o.x, G - 20, 40, { type: 'leaf', colors: ['#5DBB63', '#7CE8A3', '#A8E6A1'], speed: 260, up: 120, g: 300, life: 1.4, size: 6 });
      toast('🌱 A twisty vine bridge grew across the river!', 'gold');
      return true;
    }
    if (id === 'wind' && o.type === 'leafPile') {
      o.blown = true; o.blownT = 0;
      Audio.sfx('whoosh');
      this.scene.particles.burst(o.x, G - 40, 70, { type: 'leaf', colors: ['#FF9F43', '#FFC233', '#E8664B', '#A0522D'], speed: 380, up: 220, g: 260, life: 2.2, size: 8 });
      return true;
    }
    return false;
  }

  update(dt) {
    super.update(dt);
    const sc = this.scene, camX = sc.camera.x, w = sc.game.view.w;
    // drifting leaves and fireflies
    this.leafT -= dt;
    if (this.leafT <= 0) {
      this.leafT = 0.35;
      sc.particles.add({ type: 'leaf', x: camX + Math.random() * w, y: 90, vx: -20 - Math.random() * 30, vy: 40, wob: 40, life: 7, size: 5, color: ['#FFC233', '#FF9F43', '#7CE8A3'][Math.floor(Math.random() * 3)], vr: 2 });
    }
    this.flyT -= dt;
    if (this.flyT <= 0) {
      this.flyT = 0.25;
      sc.particles.add({ type: 'sparkle', x: camX + Math.random() * w, y: G - 20 - Math.random() * 160, vx: (Math.random() - 0.5) * 20, vy: -8, wob: 30, life: 3, size: 3.5, color: '#FFF3A6' });
    }
    const spot = this.objects.find(o => o.type === 'riverSpot');
    if (spot?.grown) spot.grownT = Math.min(1, spot.grownT + dt * 1.5);
    const pile = this.objects.find(o => o.type === 'leafPile');
    if (pile?.blown) pile.blownT += dt;
  }

  drawBackground(ctx, camX, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#FFC58A'); g.addColorStop(0.45, '#FFE2B0'); g.addColorStop(1, '#E6F2C2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // low golden sun + rays
    const sx = w * 0.7 - camX * 0.02;
    ctx.save(); ctx.translate(sx, 150); ctx.rotate(this.t * 0.03);
    ctx.fillStyle = 'rgba(255,240,180,.25)';
    for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-20, -420); ctx.lineTo(20, -420); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = '#FFF1B8'; ell(ctx, sx, 150, 52, 52); ctx.fill();
    // far blue hills
    ctx.fillStyle = '#B7C7A0';
    ctx.beginPath(); ctx.moveTo(0, G);
    for (let x = 0; x <= w + 20; x += 20) ctx.lineTo(x, 300 + Math.sin((x + camX * 0.1) * 0.006) * 30 + Math.sin((x + camX * 0.1) * 0.017) * 12);
    ctx.lineTo(w, G); ctx.closePath(); ctx.fill();
    // far tree line (rounded tops)
    for (const t of this.far) {
      const x = t.x - camX * 0.2;
      if (x < -120 || x > w + 120) continue;
      ctx.fillStyle = '#93B77A';
      ell(ctx, x, G - 60 - t.h * 0.5, t.w * 0.6, t.h * 0.5); ctx.fill();
      ctx.fillRect(x - t.w * 0.6, G - 60 - t.h * 0.5, t.w * 1.2, t.h * 0.5 + 60);
    }
    // mid pines
    for (const t of this.mid) {
      const x = t.x - camX * 0.45;
      if (x < -120 || x > w + 120) continue;
      ctx.fillStyle = '#6F5B46'; ctx.fillRect(x - 6, G - 40, 12, 40);
      ctx.fillStyle = t.c < 0.5 ? '#6DA562' : '#5E9A5A';
      for (let i = 0; i < 3; i++) {
        const top = G - 40 - t.h + i * t.h * 0.28, hw = t.w * (0.45 + i * 0.22);
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + hw, top + t.h * 0.42); ctx.lineTo(x - hw, top + t.h * 0.42); ctx.closePath(); ctx.fill();
      }
    }
    // soft light beams
    ctx.fillStyle = 'rgba(255,245,200,.14)';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 380 - camX * 0.3) % (w + 400) + w + 400) % (w + 400) - 200;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 230, G); ctx.lineTo(x + 120, G); ctx.closePath(); ctx.fill();
    }
  }

  drawGround(ctx, camX, w) {
    const x1 = camX + w + 20;
    ctx.fillStyle = '#9C7048'; ctx.fillRect(camX - 10, G, w + 20, 100);
    ctx.fillStyle = '#86603D';
    for (let x = Math.floor(camX / 70) * 70; x < x1; x += 70) { ell(ctx, x + 20, G + 40 + (x % 140 ? 10 : 0), 8, 5); ctx.fill(); }
    ctx.fillStyle = '#7CC86E'; ctx.fillRect(camX - 10, G - 2, w + 20, 14);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(camX - 10, G - 2); ctx.lineTo(x1, G - 2); ctx.stroke();
    // grass tufts and wild flowers
    for (const t of this.tufts) {
      if (t.x < camX - 20 || t.x > x1 || this.waterAt(t.x)) continue;
      ctx.strokeStyle = '#4FA24F'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (const a of [-0.4, 0, 0.4]) { ctx.moveTo(t.x, G); ctx.lineTo(t.x + Math.sin(a + Math.sin(this.t * 2 + t.x) * 0.1) * 12 * t.s, G - 12 * t.s); }
      ctx.stroke();
      if (t.flower) { ctx.fillStyle = t.flower; ell(ctx, t.x + 4, G - 14 * t.s, 3.5, 3.5); ctx.fill(); }
    }
    // the river
    for (const r of this.water) {
      if (r.x > x1 || r.x + r.w < camX - 20) continue;
      ctx.fillStyle = '#9C7048'; ctx.fillRect(r.x, G - 2, r.w, 100);
      const g = ctx.createLinearGradient(0, r.surface, 0, 540);
      g.addColorStop(0, '#7CCBF2'); g.addColorStop(1, '#3F8FCB');
      ctx.fillStyle = g; ctx.fillRect(r.x, r.surface, r.w, 540 - r.surface);
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const x = r.x + ((i * 70 + this.t * 60) % r.w);
        ctx.beginPath(); ctx.moveTo(x, r.surface + 14 + (i % 3) * 18); ctx.lineTo(x + 26, r.surface + 14 + (i % 3) * 18); ctx.stroke();
      }
      ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      for (const bx of [r.x, r.x + r.w]) { rr(ctx, bx - 10, G - 6, 20, 120, 8); ctx.fillStyle = '#8D8478'; ctx.fill(); ctx.stroke(); }
    }
  }

  drawObject(ctx, o) {
    switch (o.type) {
      case 'oak': this.drawOak(ctx, o); break;
      case 'log': this.drawLog(ctx, o); break;
      case 'spring': this.drawSpring(ctx, o); break;
      case 'bush': this.drawBush(ctx, o); break;
      case 'riverSpot': this.drawRiverSpot(ctx, o); break;
      case 'leafPile': this.drawLeafPile(ctx, o); break;
      case 'kite': if (this.taskI <= this.taskIndex('kite')) { drawKite(ctx, o.x, o.y - 40, this.t, { scale: 1.2 }); } break;
      case 'ledge': if (o.branch) this.drawBranch(ctx, o); else this.drawCommon(ctx, o); break;
      case 'arch': this.drawArch(ctx, o); break;
      default: this.drawCommon(ctx, o);
    }
  }

  drawOak(ctx, o) {
    const x = o.x, top = o.top || 120;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(x - 34, G); ctx.quadraticCurveTo(x - 20, G - 140, x - 26, top + 80); ctx.lineTo(x + 26, top + 80); ctx.quadraticCurveTo(x + 20, G - 140, x + 34, G); ctx.closePath();
    ctx.fillStyle = '#8A6142'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(74,59,42,.3)';
    for (let y = top + 120; y < G - 20; y += 40) { ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.quadraticCurveTo(x, y + 10, x + 8, y + 2); ctx.stroke(); }
    ctx.strokeStyle = OUT;
    ell(ctx, x - 6, G - 90, 9, 12); ctx.fillStyle = '#5A3B2A'; ctx.fill();
    for (const [dx, dy, r, c] of [[-80, 40, 70, '#5E9A5A'], [80, 50, 66, '#5E9A5A'], [0, 0, 90, '#6DB26A'], [-50, -20, 60, '#7CC86E'], [60, -10, 56, '#7CC86E']]) {
      ell(ctx, x + dx, top + dy, r, r * 0.75); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ell(ctx, x - 30, top - 20, 40, 18); ctx.fill();
  }

  drawBranch(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x, o.y, o.w, 14, 7); ctx.fillStyle = '#8A6142'; ctx.fill(); ctx.stroke();
    for (let i = 0; i < 3; i++) { ell(ctx, o.x + 14 + i * (o.w - 28) / 2, o.y - 4, 14, 8); ctx.fillStyle = '#7CC86E'; ctx.fill(); ctx.stroke(); }
  }

  drawLog(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 60, G - 30, 120, 30, 15); ctx.fillStyle = '#9C7048'; ctx.fill(); ctx.stroke();
    ell(ctx, o.x + 60, G - 15, 10, 15); ctx.fillStyle = '#E0B27A'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(o.x + 60, G - 15, 5, 0, Math.PI * 2); ctx.stroke();
    ell(ctx, o.x - 30, G - 32, 8, 4); ctx.fillStyle = '#7CC86E'; ctx.fill(); ctx.stroke();
  }

  drawSpring(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ell(ctx, o.x, G - 2, 46, 10); ctx.fillStyle = '#7CCBF2'; ctx.fill(); ctx.stroke();
    for (const [dx, r] of [[-40, 14], [-22, 18], [30, 16], [44, 11]]) { ell(ctx, o.x + dx, G - 8, r, r * 0.8); ctx.fillStyle = '#A9A39A'; ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2;
    ell(ctx, o.x, G - 2, 10 + (this.t * 20) % 30, 3 + ((this.t * 20) % 30) / 6); ctx.stroke();
    if (Math.random() < 0.2) this.scene.particles.add({ type: 'drop', x: o.x + (Math.random() - 0.5) * 10, y: G - 14, vy: -100, g: 400, life: 0.5, size: 3, color: '#9ED8FF' });
  }

  drawBush(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    for (const [dx, dy, r] of [[-22, -16, 22], [20, -18, 24], [0, -30, 26]]) { ell(ctx, o.x + dx, G + dy, r, r * 0.8); ctx.fillStyle = '#4FA24F'; ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#B04BD6';
    for (const [dx, dy] of [[-20, -20], [12, -34], [24, -14], [-4, -12]]) { ell(ctx, o.x + dx, G + dy, 4, 4); ctx.fill(); }
  }

  drawRiverSpot(ctx, o) {
    const river = this.water.find(w => w.river);
    if (!o.grown) {
      const active = this.scene.tasks.current?.target === o.id;
      const pulse = 0.5 + Math.sin(this.t * 4) * 0.5;
      if (active) { ctx.fillStyle = `rgba(124,232,163,${0.25 + pulse * 0.25})`; ell(ctx, o.x, G - 10, 46 + pulse * 10, 18); ctx.fill(); }
      ctx.strokeStyle = '#3E9A48'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(o.x, G); ctx.quadraticCurveTo(o.x - 4, G - 14, o.x + 2, G - 24); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
      ell(ctx, o.x - 8, G - 22, 8, 4, -0.5); ctx.fillStyle = '#7CE8A3'; ctx.fill(); ctx.stroke();
      if (active) star(ctx, o.x + 14, G - 40 - pulse * 6, 5, '#FFF3A6', null, 4, 0.35);
      return;
    }
    if (!river) return;
    const x0 = river.x - 20, x1 = river.x + river.w + 20, k = o.grownT;
    const xe = x0 + (x1 - x0) * k;
    ctx.strokeStyle = '#3E9A48'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x0, G + 6);
    for (let x = x0; x <= xe; x += 12) ctx.lineTo(x, G + 6 + Math.sin((x - x0) / (x1 - x0) * Math.PI) * 14);
    ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
    for (let x = x0 + 10; x < xe; x += 26) {
      rr(ctx, x - 11, G - 6, 22, 10, 4); ctx.fillStyle = '#C9A06B'; ctx.fill(); ctx.stroke();
      if ((x / 26 | 0) % 2) { ell(ctx, x, G - 9, 6, 3.5); ctx.fillStyle = '#7CE8A3'; ctx.fill(); ctx.stroke(); }
    }
  }

  drawLeafPile(ctx, o) {
    const blown = o.blown, k = blown ? Math.min(1, o.blownT * 2) : 0;
    if (blown && this.taskI <= this.taskIndex('leaves') + 1) {
      drawFox(ctx, o.x, G, this.t, { facing: -1, scale: 1.2, sleeping: o.blownT < 1.5 });
      if (o.blownT < 1.5) text(ctx, 'z z', o.x + 20, G - 60, { size: 14, width: 3 });
    }
    if (k >= 1) return;
    ctx.globalAlpha = 1 - k;
    ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
    const cols = ['#FF9F43', '#FFC233', '#E8664B', '#D9853B'];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI, rad = 70 - (i % 3) * 14;
      const lx = o.x + Math.cos(a) * rad * (1 + k), ly = G - Math.sin(a) * rad * 0.8 * (1 + k) + 6;
      ell(ctx, lx, ly, 13, 7, a + i); ctx.fillStyle = cols[i % 4]; ctx.fill(); ctx.stroke();
    }
    ell(ctx, o.x, G - 18, 60, 26); ctx.fillStyle = '#E88A3B'; ctx.fill(); ctx.stroke();
    if (!blown && Math.sin(this.t * 2) > 0.5) { text(ctx, 'z', o.x + 10, G - 70 - (this.t % 1) * 10, { size: 14, width: 3 }); }
    ctx.globalAlpha = 1;
  }

  drawArch(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    for (const dx of [-60, 60]) { rr(ctx, o.x + dx - 10, G - 160, 20, 160, 6); ctx.fillStyle = '#8A6142'; ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(o.x, G - 160, 70, Math.PI, 0); ctx.lineWidth = 14; ctx.strokeStyle = '#5E9A5A'; ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8; ell(ctx, o.x + Math.cos(a) * 70, G - 160 + Math.sin(a) * 70, 9, 6, a); ctx.fillStyle = i % 2 ? '#FF8FB1' : '#7CE8A3'; ctx.fill(); ctx.stroke(); }
    text(ctx, o.label || 'This way!', o.x, G - 190, { size: 16, color: '#FFF3A6', width: 4 });
  }
}

