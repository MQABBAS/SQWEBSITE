import { Audio } from '../../../core/Audio.js';
import { OUTLINE as OUT, rng, ell, rr, text } from '../../../core/Renderer.js';
import { drawRocket } from '../../../entities/SpaceFolk.js';
import { toast } from '../../../ui/Toast.js';
import { BaseWorld, G } from './BaseWorld.js';

// Level 6: the Moon. Low gravity (floaty jumps!), craters, moon trampolines,
// the bunny village, a gloomy bat cave and a dust storm that only Wind can blow away.
export class MoonWorld extends BaseWorld {
  constructor(scene, level) {
    super(scene, level);
    const r = rng(606);
    this.stars = Array.from({ length: 160 }, () => ({ x: r(), y: r() * 0.8, s: 0.5 + r() * 1.7, p: r() * 6 }));
    this.hills = Array.from({ length: 30 }, (_, i) => ({ x: i * 200 + r() * 90, h: 40 + r() * 70, w: 140 + r() * 120 }));
    this.dots = Array.from({ length: 80 }, () => ({ x: r(), r: 6 + r() * 20 }));
    this.dustT = 0;
  }

  onPower(id, o) {
    if (id === 'wind' && o.id === 'dust') {
      o.blowT = 0;
      Audio.sfx('whoosh'); Audio.sfx('magic');
      toast('🌪️ WHOOSH! The moon-dust storm blows away into space!', 'gold');
      return true;
    }
    return false;
  }

  update(dt) {
    super.update(dt);
    const rk = this.find('rocket');
    if (rk) rk.ready = this.scene.tasks.i > this.taskIndex('fuel');
    const d = this.find('dust');
    if (d && d.blowT != null) {
      d.blowT += dt;
      if (d.blowT > 0.5 && !d.off) { d.off = true; d.wall.off = true; d.top.off = true; }
    }
    if (d && !d.off) {
      this.dustT -= dt;
      if (this.dustT <= 0) {
        this.dustT = 0.05;
        this.scene.particles.add({ type: 'dot', x: d.x + Math.random() * d.w, y: G - Math.random() * 260, vx: -40 - Math.random() * 60, vy: (Math.random() - 0.5) * 30, life: 1.2, size: 3 + Math.random() * 4, color: 'rgba(210,205,230,.8)' });
      }
    }
  }

  drawBackground(ctx, camX, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#05051A'); g.addColorStop(1, '#1D1A4A');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (const s of this.stars) {
      ctx.globalAlpha = 0.55 + Math.sin(this.t * 2 + s.p) * 0.4;
      ctx.fillStyle = '#fff'; ell(ctx, ((s.x * w * 1.6 - camX * 0.02) % w + w) % w, s.y * h, s.s, s.s); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // planet Earth, far away (home!)
    const ex = w * 0.78 - camX * 0.01, ey = 110;
    const eg = ctx.createRadialGradient(ex, ey, 30, ex, ey, 80); eg.addColorStop(0, 'rgba(120,200,255,.35)'); eg.addColorStop(1, 'rgba(120,200,255,0)');
    ctx.fillStyle = eg; ell(ctx, ex, ey, 80, 80); ctx.fill();
    ell(ctx, ex, ey, 46, 46); ctx.fillStyle = '#4FA8E8'; ctx.fill();
    ctx.fillStyle = '#6FD17A';
    for (const [dx, dy, rx, ry] of [[-14, -14, 14, 10], [12, 6, 16, 12], [-18, 18, 9, 7], [20, -22, 8, 5]]) { ell(ctx, ex + dx, ey + dy, rx, ry); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, ex - 6, ey - 30, 20, 5); ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ell(ctx, ex, ey, 46, 46); ctx.stroke();
    if (Math.sin(this.t * 1.3) > 0.6) text(ctx, '🏡 home!', ex, ey + 66, { size: 13, color: '#BDE6FF', width: 3 });
    // grey moon hills
    for (const [k, col] of [[0.15, '#3C3A5C'], [0.35, '#55526F']]) {
      for (const hl of this.hills) {
        const x = hl.x * (k > 0.2 ? 1.1 : 1) - camX * k;
        const xx = ((x % 6000) + 6000) % 6000 - 300;
        if (xx < -400 || xx > w + 400) continue;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(xx, G + 10, hl.w, hl.h * (k > 0.2 ? 0.8 : 1.3), 0, Math.PI, 0); ctx.fill();
      }
    }
  }

  drawGround(ctx, camX, w) {
    const x1 = camX + w + 20;
    ctx.fillStyle = '#B9B6CF'; ctx.fillRect(camX - 10, G, w + 20, 100);
    ctx.fillStyle = '#9C98B8';
    for (const d of this.dots) {
      const x = Math.floor(camX / 900) * 900 + d.x * 900;
      for (const off of [0, 900]) { ell(ctx, x + off, G + 30 + d.r * 0.6, d.r, d.r * 0.3); ctx.fill(); }
    }
    ctx.fillStyle = '#D8D5EA'; ctx.fillRect(camX - 10, G - 3, w + 20, 10);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(camX - 10, G - 3); ctx.lineTo(x1, G - 3); ctx.stroke();
  }

  drawObject(ctx, o) {
    switch (o.type) {
      case 'crater': ctx.fillStyle = '#8F8BAD'; ell(ctx, o.x, G + 2, o.r || 60, (o.r || 60) * 0.22); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#A9A5C4'; ell(ctx, o.x + 6, G + 4, (o.r || 60) * 0.7, (o.r || 60) * 0.12); ctx.fill(); break;
      case 'moonRock': this.drawRock(ctx, o); break;
      case 'mushroom': this.drawPad(ctx, o); break;
      case 'ledge': this.drawFloatRock(ctx, o); break;
      case 'spring': this.drawWell(ctx, o); break;
      case 'burrow': this.drawBurrow(ctx, o); break;
      case 'cave': this.drawCave(ctx, o); break;
      case 'wall': if (o.id === 'dust') this.drawDust(ctx, o); else this.drawCommon(ctx, o); break;
      case 'rocket': this.drawRocketPad(ctx, o); break;
      case 'flag': this.drawFlag(ctx, o); break;
      default: this.drawCommon(ctx, o);
    }
  }

  drawRock(ctx, o) {
    const s = o.s || 1;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ell(ctx, o.x, G - 14 * s, 30 * s, 20 * s); ctx.fillStyle = '#8E8AA8'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7A7696'; ell(ctx, o.x - 8 * s, G - 18 * s, 6 * s, 4 * s); ctx.fill(); ell(ctx, o.x + 10 * s, G - 10 * s, 4 * s, 3 * s); ctx.fill();
  }

  // a springy moon trampoline
  drawPad(ctx, o) {
    const h = o.h || 40, sq = o.squish > 0 ? Math.sin(o.squish * 20) * o.squish * 8 : 0;
    if (o.squish > 0) o.squish -= 1 / 60;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    for (const dx of [-30, 30]) { rr(ctx, o.x + dx - 4, G - h + 6, 8, h - 6, 3); ctx.fillStyle = '#6B6890'; ctx.fill(); ctx.stroke(); }
    ell(ctx, o.x, G - h + 6 + sq, 44, 10 - sq * 0.3); ctx.fillStyle = '#7CF0D8'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ell(ctx, o.x, G - h + 6 + sq, 30, 5); ctx.stroke();
    if (Math.sin(this.t * 4 + o.x) > 0.5) text(ctx, '⬆', o.x, G - h - 18 - Math.sin(this.t * 6) * 4, { size: 18, color: '#7CF0D8', width: 4 });
  }

  drawFloatRock(ctx, o) {
    const bob = 0;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(o.x, o.y + bob); ctx.lineTo(o.x + o.w, o.y + bob); ctx.lineTo(o.x + o.w - 14, o.y + 22 + bob); ctx.lineTo(o.x + o.w / 2, o.y + 34 + bob); ctx.lineTo(o.x + 14, o.y + 22 + bob); ctx.closePath();
    ctx.fillStyle = '#9C98B8'; ctx.fill(); ctx.stroke();
    rr(ctx, o.x, o.y - 2 + bob, o.w, 8, 4); ctx.fillStyle = '#D8D5EA'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(124,240,216,.4)'; ell(ctx, o.x + o.w / 2, o.y + 40, o.w * 0.3, 4); ctx.fill();
  }

  drawWell(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 34, G - 34, 68, 34, 8); ctx.fillStyle = '#8E8AA8'; ctx.fill(); ctx.stroke();
    ell(ctx, o.x, G - 34, 30, 8); ctx.fillStyle = '#9EF0FF'; ctx.fill(); ctx.stroke();
    for (let i = 0; i < 3; i++) { const y = G - 40 - ((this.t * 40 + i * 20) % 50); ctx.fillStyle = 'rgba(158,240,255,.7)'; ell(ctx, o.x - 10 + i * 10, y, 3, 3); ctx.fill(); }
    text(ctx, '💧 Moon Well', o.x, G - 70, { size: 13, color: '#9EF0FF', width: 3 });
  }

  drawBurrow(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.ellipse(o.x, G, 70, 64, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#A9A5C4'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(o.x, G, 26, 34, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#3C3A5C'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE680'; ell(ctx, o.x - 44, G - 36, 9, 9); ctx.fill(); ctx.stroke(); ell(ctx, o.x + 44, G - 36, 9, 9); ctx.fill(); ctx.stroke();
    // a moon-cake sign
    if (o.sign) text(ctx, o.sign, o.x, G - 80, { size: 14, color: '#FFE680', width: 4 });
  }

  drawCave(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(o.x - 130, G); ctx.quadraticCurveTo(o.x - 110, G - 190, o.x, G - 200); ctx.quadraticCurveTo(o.x + 120, G - 190, o.x + 130, G); ctx.closePath();
    ctx.fillStyle = '#6B6890'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(o.x, G, 60, 110, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#1B1530'; ctx.fill(); ctx.stroke();
    const done = this.scene.tasks.i > this.taskIndex('bats');
    if (!done) for (const s of [-1, 1]) { ctx.fillStyle = '#FFE066'; ell(ctx, o.x + s * 14 + Math.sin(this.t * 2) * 4, G - 60, 4, 3); ctx.fill(); }
    text(ctx, done ? '🌙 Moon-cake Cave' : '🦇 Gloom Cave', o.x, G - 220, { size: 15, color: done ? '#FFE680' : '#C8B8FF', width: 4 });
  }

  drawDust(ctx, o) {
    if (o.blowT != null && o.blowT > 1.2) return;
    const k = o.blowT != null ? Math.min(1, o.blowT / 1.2) : 0;
    ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(k * 400, -k * 80);
    for (let i = 0; i < 9; i++) {
      const y = G - 30 - i * 32, x = o.x + o.w / 2 + Math.sin(this.t * 3 + i) * 16;
      ctx.fillStyle = i % 2 ? 'rgba(200,195,225,.92)' : 'rgba(170,165,200,.92)';
      ell(ctx, x, y, o.w / 2 + 20 - i * 2, 24); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(o.x + o.w / 2, G - 60 - i * 60, 20 + (this.t * 40 + i * 10) % 20, 0.2, Math.PI * 1.4); ctx.stroke(); }
    ctx.restore();
    if (!o.off && this.scene.tasks.current?.target === 'dust') text(ctx, '🌪️ use Wind!', o.x + o.w / 2, G - 330 + Math.sin(this.t * 4) * 5, { size: 16, color: '#fff', width: 4 });
  }

  drawRocketPad(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 70, G - 12, 140, 12, 4); ctx.fillStyle = '#6B6890'; ctx.fill(); ctx.stroke();
    drawRocket(ctx, o.x, G - 12, this.t, { scale: 0.9, flame: o.ready ? 0.3 + Math.sin(this.t * 20) * 0.1 : 0 });
    const fuel = this.scene.tasks.i > this.taskIndex('fuel');
    if (!fuel) {
      const n = this.objects.filter(f => f.type === 'fuel' && f.taken).length;
      rr(ctx, o.x - 40, G - 200, 80, 12, 6); ctx.fillStyle = '#2B2766'; ctx.fill(); ctx.stroke();
      rr(ctx, o.x - 38, G - 198, 76 * Math.min(1, n / 5), 8, 4); ctx.fillStyle = '#7CF0D8'; ctx.fill();
      text(ctx, '⛽ STAR FUEL', o.x, G - 214, { size: 12, color: '#7CF0D8', width: 3 });
    }
  }

  drawFlag(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(o.x, G); ctx.lineTo(o.x, G - 120); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(o.x, G - 120); ctx.quadraticCurveTo(o.x + 30, G - 112 + Math.sin(this.t * 2) * 4, o.x + 56, G - 118); ctx.lineTo(o.x + 56, G - 86); ctx.quadraticCurveTo(o.x + 30, G - 80 + Math.sin(this.t * 2) * 4, o.x, G - 88); ctx.closePath();
    ctx.fillStyle = '#FFE066'; ctx.fill(); ctx.stroke();
    text(ctx, '🍌', o.x + 28, G - 102, { size: 16, stroke: null });
  }

  // softly darker edges: it is space after all
  drawOverlay(ctx, camX, w, h) {
    const g = ctx.createRadialGradient(w / 2, h * 0.55, h * 0.4, w / 2, h * 0.55, w * 0.75);
    g.addColorStop(0, 'rgba(5,5,26,0)'); g.addColorStop(1, 'rgba(5,5,26,.45)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
}
