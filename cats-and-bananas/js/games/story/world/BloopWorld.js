import { Audio } from '../../../core/Audio.js';
import { OUTLINE as OUT, rng, ell, rr, text, star } from '../../../core/Renderer.js';
import { toast } from '../../../ui/Toast.js';
import { BaseWorld, G } from './BaseWorld.js';

// mix two #rrggbb colours: k = 0 → a, k = 1 → b
function mix(a, b, k) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',')})`;
}
const JELLY = ['#FF6B8B', '#FFB347', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'];

// Level 7: Planet Bloop, the wobbly jelly planet. The Gloom Crown drained its colours,
// so everything starts grey. Every jelly tree you regrow, every Wobbler you free and the
// Rainbow Pond you refill brings a bit of colour back.
export class BloopWorld extends BaseWorld {
  constructor(scene, level) {
    super(scene, level);
    const r = rng(707);
    this.bubbles = Array.from({ length: 40 }, () => ({ x: r(), y: r(), s: 4 + r() * 14, p: r() * 6 }));
    this.spires = Array.from({ length: 26 }, (_, i) => ({ x: i * 230 + r() * 100, h: 120 + r() * 160, c: JELLY[i % 6] }));
    this.colour = 0; this.colourShown = 0;
    this.targets = this.objects.filter(o => o.power).length || 1;
  }

  refresh() {
    const done = this.objects.filter(o => o.power && o.powered).length;
    this.colour = done / this.targets;
  }

  onPower(id, o) {
    const ps = this.scene.particles;
    if (id === 'earth' && o.type === 'jellyTree') {
      o.bloomT = 0;
      Audio.sfx('magic'); Audio.sfx('colour');
      ps.burst(o.x, G - 140, 30, { type: 'sparkle', colors: JELLY, speed: 240, life: 1, size: 8 });
      toast('🌱 The jelly tree blooms in rainbow colours!', 'good');
    } else if (id === 'wind' && o.type === 'cage') {
      o.blowT = 0;
      Audio.sfx('whoosh'); Audio.sfx('colour');
      ps.burst(o.x, G - 60, 26, { colors: ['#55506A', '#8F8BAD'], speed: 260, life: 0.8, size: 7 });
      const f = this.find(o.frees);
      if (f) { f.grey = false; f.cheer = true; f.happy = 4; }
      toast('🌪️ The gloom cage blows apart! A Wobbler is free!', 'gold');
    } else if (id === 'water' && o.type === 'pond') {
      o.fillT = 0; o.drink = true;
      Audio.sfx('splash'); Audio.sfx('colour');
      ps.burst(o.x, G - 10, 40, { type: 'drop', colors: JELLY, speed: 220, up: 200, g: 500, life: 1, size: 6 });
      toast('🌊 The Rainbow Pond is full of colour again!', 'gold');
    } else return false;
    o.powered = true;
    this.refresh();
    return true;
  }

  update(dt) {
    super.update(dt);
    this.colourShown += (this.colour - this.colourShown) * Math.min(1, dt * 1.5);
    for (const o of this.objects) {
      if (o.bloomT != null) o.bloomT += dt;
      if (o.blowT != null) o.blowT += dt;
      if (o.fillT != null) o.fillT += dt;
    }
    // grey gloom flakes drift down while the planet is still drained
    if (Math.random() < dt * 10 * (1 - this.colourShown)) {
      const sc = this.scene;
      sc.particles.add({ type: 'dot', x: sc.camera.x + Math.random() * sc.game.view.w, y: 60, vx: -10, vy: 30 + Math.random() * 20, wob: 20, life: 8, size: 2 + Math.random() * 2, color: 'rgba(120,115,140,.6)' });
    }
  }

  c(col, k = this.colourShown) { return mix('#9A97A8', col, k); }

  drawBackground(ctx, camX, w, h) {
    const k = this.colourShown;
    const g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, mix('#5C5A6E', '#7B4BD6', k)); g.addColorStop(0.6, mix('#8A8798', '#FF8FC8', k)); g.addColorStop(1, mix('#B5B2C2', '#FFD3A8', k));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // two moons
    ctx.fillStyle = this.c('#FFE680'); ell(ctx, w * 0.2, 80, 26, 26); ctx.fill();
    ctx.fillStyle = this.c('#9EF0FF'); ell(ctx, w * 0.3, 120, 14, 14); ctx.fill();
    // the Gloom Mothership appears in the sky after Zorgax is taken
    if (this.scene.tasks.i >= this.taskIndex('beam')) this.drawMothership(ctx, w * 0.7, 90, 0.5);
    for (const b of this.bubbles) {
      const x = ((b.x * w * 1.4 - camX * 0.06) % (w + 40) + w + 40) % (w + 40) - 20;
      const y = (b.y * G * 0.8 - this.t * 10 * (b.s / 10) + G) % G;
      ctx.strokeStyle = `rgba(255,255,255,${0.25 + k * 0.3})`; ctx.lineWidth = 2; ell(ctx, x, y, b.s, b.s); ctx.stroke();
    }
    // jelly spires far away
    for (const [kk, a] of [[0.15, 0.55], [0.32, 0.85]]) {
      for (const s of this.spires) {
        const x = ((s.x * (kk > 0.2 ? 1.2 : 1) - camX * kk) % 6200 + 6200) % 6200 - 300;
        if (x < -200 || x > w + 200) continue;
        const hh = s.h * (kk > 0.2 ? 0.75 : 1.1);
        ctx.globalAlpha = a; ctx.fillStyle = this.c(s.c);
        ctx.beginPath(); ctx.moveTo(x - 50, G); ctx.quadraticCurveTo(x - 30, G - hh, x, G - hh - 30); ctx.quadraticCurveTo(x + 30, G - hh, x + 50, G); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  drawGround(ctx, camX, w) {
    const x1 = camX + w + 20;
    ctx.fillStyle = this.c('#C36BE8'); ctx.fillRect(camX - 10, G, w + 20, 100);
    for (let x = Math.floor(camX / 50) * 50; x < x1; x += 50) { ctx.fillStyle = this.c(JELLY[(x / 50 | 0) % 6]); ell(ctx, x + 25, G + 24 + ((x / 50) % 2) * 14, 6, 6); ctx.fill(); }
    ctx.fillStyle = this.c('#FF9FD8'); ctx.fillRect(camX - 10, G - 4, w + 20, 14);
    ctx.fillStyle = this.c('#FFC4EA');
    for (let x = Math.floor(camX / 40) * 40; x < x1; x += 40) { ell(ctx, x + 20, G + 10, 20, 7); ctx.fill(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(camX - 10, G - 4); ctx.lineTo(x1, G - 4); ctx.stroke();
  }

  drawObject(ctx, o) {
    switch (o.type) {
      case 'jellyTree': this.drawJellyTree(ctx, o); break;
      case 'cage': break;   // drawn in front of the Wobbler (drawFront)
      case 'pond': this.drawPond(ctx, o); break;
      case 'mushroom': this.drawJellyBounce(ctx, o); break;
      case 'ledge': this.drawJellyLedge(ctx, o); break;
      case 'pod': this.drawPod(ctx, o); break;
      case 'beam': this.drawBeam(ctx, o); break;
      case 'shrine': this.drawShrine(ctx, o); break;
      default: this.drawCommon(ctx, o);
    }
  }

  drawJellyTree(ctx, o) {
    const k = o.bloomT != null ? Math.min(1, o.bloomT / 1.2) : 0;
    const x = o.x, hgt = 150 + k * 40;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(x - 10, G); ctx.quadraticCurveTo(x - 4 + Math.sin(this.t) * 3, G - hgt * 0.6, x, G - hgt); ctx.lineTo(x + 8, G - hgt); ctx.quadraticCurveTo(x + 6, G - hgt * 0.6, x + 12, G); ctx.closePath();
    ctx.fillStyle = mix('#8A8798', '#B07A4F', k); ctx.fill(); ctx.stroke();
    const blobs = [[-46, -10, 34], [0, -36, 44], [46, -8, 34], [-22, 18, 28], [26, 20, 28]];
    blobs.forEach(([dx, dy, r], i) => {
      const s = 0.6 + k * 0.4;
      ell(ctx, x + 4 + dx * s, G - hgt + dy * s, r * s, r * s * 0.9);
      ctx.fillStyle = mix('#A9A6B5', JELLY[(i + (o.x / 100 | 0)) % 6], k); ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
    });
    if (k > 0) for (let i = 0; i < 4; i++) if (Math.sin(this.t * 3 + i * 2 + x) > 0.6) star(ctx, x - 40 + i * 26, G - hgt - 30 + (i % 2) * 40, 5, '#fff', null, 4, 0.35);
    if (!o.powered && this.scene.tasks.current?.targetType === 'jellyTree') text(ctx, '🌱', x + 4, G - hgt - 70 + Math.sin(this.t * 4) * 5, { size: 22, stroke: null });
  }

  drawFront(ctx) {
    for (const o of this.objects) {
      if (o.type !== 'cage') continue;
      const k = o.blowT != null ? Math.min(1, o.blowT / 0.8) : 0;
      if (k >= 1) continue;
      ctx.save(); ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 3; ctx.strokeStyle = OUT;
      const top = G - 130 - k * 80;
      ctx.beginPath(); ctx.ellipse(o.x, top + 20, 56, 26, 0, Math.PI, 0); ctx.fillStyle = '#3C2E5E'; ctx.fill(); ctx.stroke();
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(o.x + i * 16 * (1 + k), top + 20); ctx.lineTo(o.x + i * 16 * (1 + k) + k * i * 20, G); ctx.strokeStyle = '#3C2E5E'; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); }
      rr(ctx, o.x - 60, G - 8, 120, 10, 4); ctx.fillStyle = '#3C2E5E'; ctx.fill(); ctx.stroke();
      // grumpy little crown lock
      ctx.fillStyle = '#C86BFF'; ell(ctx, o.x, top - 6, 10, 8); ctx.fill(); ctx.stroke();
      ctx.restore();
      if (!o.powered && this.scene.tasks.current?.targetType === 'cage') text(ctx, '🌪️', o.x, G - 190 + Math.sin(this.t * 4) * 5, { size: 22, stroke: null });
    }
  }

  drawPond(ctx, o) {
    const k = o.fillT != null ? Math.min(1, o.fillT / 1.5) : 0;
    const wid = o.w || 160;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ell(ctx, o.x, G + 2, wid / 2 + 10, 18); ctx.fillStyle = this.c('#A46BD6'); ctx.fill(); ctx.stroke();
    ell(ctx, o.x, G + 2, wid / 2, 12 * (0.3 + k * 0.7));
    const g = ctx.createLinearGradient(o.x - wid / 2, 0, o.x + wid / 2, 0);
    JELLY.forEach((c, i) => g.addColorStop(i / 5, mix('#77738A', c, k)));
    ctx.fillStyle = g; ctx.fill();
    if (k > 0.5) for (let i = 0; i < 3; i++) if (Math.sin(this.t * 3 + i * 2) > 0.5) star(ctx, o.x - 40 + i * 40, G - 4, 4, '#fff', null, 4, 0.3);
    text(ctx, k > 0 ? '🌈 Rainbow Pond' : '🩶 The Grey Puddle', o.x, G - 34, { size: 14, color: k > 0 ? '#FFF3A6' : '#E0DDEA', width: 4 });
    if (!o.powered && this.scene.tasks.current?.target === o.id) text(ctx, '🌊 use Water!', o.x, G - 60 + Math.sin(this.t * 4) * 4, { size: 15, color: '#9ED8FF', width: 4 });
  }

  drawJellyBounce(ctx, o) {
    const h = o.h || 50, sq = o.squish > 0 ? Math.sin(o.squish * 20) * o.squish * 10 : 0;
    if (o.squish > 0) o.squish -= 1 / 60;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(o.x - 44 - sq, G); ctx.quadraticCurveTo(o.x - 46, G - h - 10 + sq, o.x, G - h + sq); ctx.quadraticCurveTo(o.x + 46, G - h - 10 + sq, o.x + 44 + sq, G); ctx.closePath();
    ctx.fillStyle = this.c(o.color || '#7CE8A3'); ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ell(ctx, o.x - 16, G - h + 12 + sq, 8, 5, -0.4); ctx.fill();
  }

  drawJellyLedge(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x, o.y, o.w, 22, 11); ctx.fillStyle = this.c(o.color || '#5BC0EB'); ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(ctx, o.x + 8, o.y + 4, o.w * 0.4, 5, 3); ctx.fill();
  }

  drawPod(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(o.x - 60, G); ctx.quadraticCurveTo(o.x - 70, G - 150, o.x, G - 160); ctx.quadraticCurveTo(o.x + 70, G - 150, o.x + 60, G); ctx.closePath();
    ctx.fillStyle = this.c(o.color || '#FFB347'); ctx.fill(); ctx.stroke();
    ell(ctx, o.x, G - 90, 18, 18); ctx.fillStyle = this.c('#FFF3A6'); ctx.fill(); ctx.stroke();
    rr(ctx, o.x - 18, G - 50, 36, 50, [18, 18, 0, 0]); ctx.fillStyle = this.c('#7B4BD6'); ctx.fill(); ctx.stroke();
  }

  drawShrine(ctx, o) {
    // where the Music Shell sits; it sings once the colours are back
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 40, G - 60, 80, 60, 10); ctx.fillStyle = this.c('#FFC4EA'); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(o.x - 26, G - 60);
    for (let i = 0; i <= 6; i++) { const a = Math.PI + (i / 6) * Math.PI; ctx.lineTo(o.x + Math.cos(a) * 28, G - 64 + Math.sin(a) * 28); }
    ctx.closePath(); ctx.fillStyle = this.c('#FFE066'); ctx.fill(); ctx.stroke();
    if (this.colourShown > 0.6) for (let i = 0; i < 3; i++) text(ctx, '♪', o.x - 20 + i * 20 + Math.sin(this.t * 3 + i) * 6, G - 110 - ((this.t * 30 + i * 20) % 50), { size: 18, color: JELLY[i * 2], width: 3 });
  }

  // the rainbow tractor-beam up to the Mothership (end of the level)
  drawBeam(ctx, o) {
    if (this.scene.tasks.i < this.taskIndex('beam')) return;
    const g = ctx.createLinearGradient(o.x - 60, 0, o.x + 60, 0);
    JELLY.forEach((c, i) => g.addColorStop(i / 5, c));
    ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(this.t * 4) * 0.1;
    ctx.beginPath(); ctx.moveTo(o.x - 30, -20); ctx.lineTo(o.x + 30, -20); ctx.lineTo(o.x + 80, G); ctx.lineTo(o.x - 80, G); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    for (let i = 0; i < 5; i++) star(ctx, o.x - 40 + ((i * 23 + this.t * 20) % 80), G - ((this.t * 120 + i * 90) % G), 5, '#fff', null, 4, 0.35);
    text(ctx, '⬆ to the Mothership!', o.x, G - 170, { size: 16, color: '#fff', width: 5 });
  }

  drawMothership(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y + Math.sin(this.t) * 6); ctx.scale(s, s);
    ctx.lineWidth = 4; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(-160, 20); ctx.lineTo(-170, -40); ctx.lineTo(-100, 0); ctx.lineTo(-60, -70); ctx.lineTo(0, -10); ctx.lineTo(60, -70); ctx.lineTo(100, 0); ctx.lineTo(170, -40); ctx.lineTo(160, 20); ctx.closePath();
    ctx.fillStyle = '#3A1658'; ctx.fill(); ctx.stroke();
    ell(ctx, 0, 24, 170, 30); ctx.fillStyle = '#5B2A86'; ctx.fill(); ctx.stroke();
    for (let i = -3; i <= 3; i++) { ell(ctx, i * 44, 26, 7, 7); ctx.fillStyle = Math.sin(this.t * 4 + i) > 0 ? '#C86BFF' : '#FFE066'; ctx.fill(); }
    ctx.restore();
  }

  drawOverlay(ctx, camX, w, h) {
    // a grey veil lifts as colour returns
    const k = 1 - this.colourShown;
    if (k > 0.02) { ctx.fillStyle = `rgba(90,88,110,${0.18 * k})`; ctx.fillRect(0, 0, w, h); }
  }
}
