import { Audio } from '../../../core/Audio.js';
import { OUTLINE as OUT, rng, ell, rr, text, cloud } from '../../../core/Renderer.js';
import { drawCrab } from '../../../entities/Critters.js';
import { toast } from '../../../ui/Toast.js';
import { BaseWorld, G } from './BaseWorld.js';

// Level 3: Sunny Shore. Swim in the sea, watch the tide go in and out
// (low tide shows hidden shells), water flower beds, and surf with Gully.
export class BeachWorld extends BaseWorld {
  constructor(scene, level) {
    super(scene, level);
    for (const w of this.water) { w.salty = true; w.base = w.surface; }
    const r = rng(33);
    this.clouds = Array.from({ length: 7 }, (_, i) => ({ x: i * 380 + r() * 100, y: 50 + r() * 90, s: 0.7 + r() * 0.6 }));
    this.fish = Array.from({ length: 10 }, () => ({ x: r(), y: r(), s: 0.6 + r() * 0.6, c: ['#FF9F43', '#FFD84D', '#FF8FB1', '#5BC0EB'][Math.floor(r() * 4)], v: 20 + r() * 30 }));
    this.gulls = Array.from({ length: 4 }, () => ({ x: r() * 2000, y: 80 + r() * 80, v: 30 + r() * 30, t: r() * 5 }));
    this.tide = 0;
  }

  onPower(id, o) {
    if (id !== 'water') return false;
    if (o.type === 'bed') {
      o.bloomT = 0;
      Audio.sfx('splash'); Audio.sfx('magic');
      this.scene.particles.burst(o.x, G - 30, 24, { type: 'drop', color: '#9ED8FF', speed: 200, up: 140, g: 600, life: 0.9, size: 5 });
      this.scene.particles.burst(o.x, G - 40, 16, { type: 'sparkle', colors: ['#FF8FB1', '#FFE066', '#B79CFF'], speed: 160, life: 0.9, size: 6 });
      return true;
    }
    if (o.type === 'sandcastle') {
      o.washT = 0;
      Audio.sfx('splash');
      this.scene.particles.burst(o.x, G - 40, 50, { type: 'dot', colors: ['#F2D39A', '#E8C98F', '#9ED8FF'], speed: 260, up: 160, g: 700, life: 1.2, size: 6 });
      toast('🌊 Splash! The sandcastle melts… and someone pops out!', 'gold');
      return true;
    }
    return false;
  }

  update(dt) {
    super.update(dt);
    // the tide gently rises and falls every 30 seconds
    this.tide = Math.sin(this.t * Math.PI * 2 / 30);
    for (const w of this.water) w.surface = w.base + this.tide * 12;
    const was = this.tideLow;
    this.tideLow = this.tide < -0.25;
    if (this.tideLow && !was && this.t > 5) toast('🌊 Low tide! Shiny shells appear on the shore 🐚');
    for (const o of this.objects) {
      if (o.bloomT != null) o.bloomT = Math.min(1, o.bloomT + dt * 1.5);
      if (o.washT != null) o.washT = Math.min(1, o.washT + dt);
    }
    for (const g of this.gulls) { g.t += dt; g.x += g.v * dt; if (g.x > this.worldW + 200) g.x = -200; }
    for (const f of this.fish) { f.x += f.v * dt / 1000; if (f.x > 1) f.x = 0; }
    if (Math.random() < dt * 3) {
      const w = this.water[0];
      if (w) this.scene.particles.add({ type: 'bubble', x: w.x + Math.random() * w.w, y: w.floor - 10, vy: -40, wob: 10, size: 2 + Math.random() * 3, life: 2 });
    }
  }

  drawBackground(ctx, camX, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#6FCBFF'); g.addColorStop(0.7, '#C9F0FF'); g.addColorStop(1, '#FFF4D6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,243,166,.5)'; ell(ctx, w * 0.82, 80, 64, 64); ctx.fill();
    ctx.fillStyle = '#FFE98A'; ell(ctx, w * 0.82, 80, 44, 44); ctx.fill();
    for (const c of this.clouds) {
      const x = ((c.x - camX * 0.05 + this.t * 8) % (w + 400) + w + 400) % (w + 400) - 200;
      cloud(ctx, x, c.y, c.s, 0.95);
    }
    // the far ocean and a little lighthouse island
    ctx.fillStyle = '#4FB3E8'; ctx.fillRect(0, 300, w, G - 300);
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    for (let i = 0; i < 14; i++) { const x = ((i * 140 - camX * 0.15 + this.t * 10) % (w + 140) + w + 140) % (w + 140) - 70; rr(ctx, x, 320 + (i % 4) * 26, 40, 3, 2); ctx.fill(); }
    const ix = 900 - camX * 0.12;
    ctx.fillStyle = '#7CC86E'; ell(ctx, ix, 302, 120, 18); ctx.fill();
    rr(ctx, ix - 8, 230, 16, 70, 4); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.fillStyle = '#FF6B6B'; ctx.fillRect(ix - 8, 250, 16, 10); ctx.fillRect(ix - 8, 275, 16, 10);
    ctx.fillStyle = '#FFE066'; ell(ctx, ix, 226, 9, 7); ctx.fill();
    // sailboat
    const bx = ((2400 - camX * 0.18 + this.t * 6) % (w + 400) + w + 400) % (w + 400) - 200;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(bx, 300); ctx.lineTo(bx, 250); ctx.lineTo(bx + 30, 300); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FF8FB1'; rr(ctx, bx - 20, 300, 60, 10, 5); ctx.fill();
    // flying gulls (far away)
    ctx.strokeStyle = '#4A3B2A'; ctx.lineWidth = 2;
    for (const gl of this.gulls) {
      const x = gl.x - camX * 0.3; if (x < -30 || x > w + 30) continue;
      const f = Math.sin(gl.t * 6) * 4;
      ctx.beginPath(); ctx.moveTo(x - 10, gl.y + f); ctx.quadraticCurveTo(x - 5, gl.y - 4, x, gl.y); ctx.quadraticCurveTo(x + 5, gl.y - 4, x + 10, gl.y + f); ctx.stroke();
    }
    // dunes
    ctx.fillStyle = '#F6E0AE';
    ctx.beginPath(); ctx.moveTo(0, G);
    for (let x = 0; x <= w + 20; x += 20) ctx.lineTo(x, 400 + Math.sin((x + camX * 0.5) * 0.008) * 18);
    ctx.lineTo(w, G); ctx.closePath(); ctx.fill();
  }

  drawGround(ctx, camX, w) {
    const x1 = camX + w + 20;
    ctx.fillStyle = '#F2D39A'; ctx.fillRect(camX - 10, G, w + 20, 100);
    ctx.fillStyle = '#E8C98F';
    for (let x = Math.floor(camX / 50) * 50; x < x1; x += 50) { ell(ctx, x + 10, G + 20 + (x % 100 ? 20 : 0), 4, 2); ctx.fill(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(camX - 10, G); ctx.lineTo(x1, G); ctx.stroke();
    // the sea (behind the swimmer)
    for (const s of this.water) {
      if (s.x > x1 || s.x + s.w < camX - 20) continue;
      ctx.fillStyle = '#E5C389';
      ctx.beginPath(); ctx.moveTo(s.x - 2, G); ctx.quadraticCurveTo(s.x + 60, s.floor, s.x + 120, s.floor); ctx.lineTo(s.x + s.w - 120, s.floor); ctx.quadraticCurveTo(s.x + s.w - 60, s.floor, s.x + s.w + 2, G); ctx.lineTo(s.x + s.w, 545); ctx.lineTo(s.x, 545); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5DBFF0'; ctx.fillRect(s.x, s.surface, s.w, 545 - s.surface);
      ctx.fillStyle = '#E5C389'; ctx.fillRect(s.x, s.floor, s.w, 30);
      // coral + seaweed
      for (let x = s.x + 80; x < s.x + s.w - 60; x += 130) {
        ctx.strokeStyle = '#3E9A48'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x, s.floor); for (let y = 0; y < 60; y += 10) ctx.lineTo(x + Math.sin(this.t * 2 + y * 0.1 + x) * 6, s.floor - y); ctx.stroke();
        ctx.fillStyle = '#FF8FB1'; ell(ctx, x + 40, s.floor - 6, 12, 8); ctx.fill();
      }
      for (const f of this.fish) {
        const fx = s.x + f.x * s.w, fy = s.surface + 30 + f.y * (s.floor - s.surface - 40);
        if (fx < camX - 20 || fx > x1) continue;
        ctx.fillStyle = f.c;
        ell(ctx, fx, fy, 8 * f.s, 5 * f.s); ctx.fill();
        ctx.beginPath(); ctx.moveTo(fx - 7 * f.s, fy); ctx.lineTo(fx - 13 * f.s, fy - 4 * f.s); ctx.lineTo(fx - 13 * f.s, fy + 4 * f.s); ctx.closePath(); ctx.fill();
      }
    }
    // wet sand line that moves with the tide
    for (const s of this.water) {
      const wet = 30 - this.tide * 24;
      ctx.fillStyle = 'rgba(160,130,90,.25)'; ctx.fillRect(s.x - wet, G + 1, wet, 10); ctx.fillRect(s.x + s.w, G + 1, wet, 10);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; rr(ctx, s.x - wet - 8, G - 2, 16, 4, 2); ctx.fill();
    }
  }

  drawFront(ctx, camX, w) {
    for (const s of this.water) {
      if (s.x > camX + w + 20 || s.x + s.w < camX - 20) continue;
      ctx.fillStyle = 'rgba(80,180,235,.38)'; ctx.fillRect(s.x, s.surface + 6, s.w, 545 - s.surface);
      ctx.strokeStyle = '#E9F8FF'; ctx.lineWidth = 4; ctx.beginPath();
      for (let x = s.x; x <= s.x + s.w; x += 12) ctx.lineTo(x, s.surface + 4 + Math.sin(x * 0.05 + this.t * 3) * 3);
      ctx.stroke();
    }
  }

  drawObject(ctx, o) {
    switch (o.type) {
      case 'palm': this.drawPalm(ctx, o); break;
      case 'umbrella': this.drawUmbrella(ctx, o); break;
      case 'shower': this.drawShower(ctx, o); break;
      case 'bed': this.drawBed(ctx, o); break;
      case 'sandcastle': this.drawSandcastle(ctx, o); break;
      case 'shack': this.drawShack(ctx, o); break;
      case 'picnic': this.drawPicnic(ctx, o); break;
      case 'nest': this.drawNest(ctx, o); break;
      case 'chestSunk': this.drawSunkChest(ctx, o); break;
      case 'ledge': this.drawRock(ctx, o); break;
      default: this.drawCommon(ctx, o);
    }
  }

  drawPalm(ctx, o) {
    const x = o.x, top = o.top || 200;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(x - 12, G); ctx.quadraticCurveTo(x + 30, (G + top) / 2, x + 14, top); ctx.lineTo(x + 30, top); ctx.quadraticCurveTo(x + 46, (G + top) / 2, x + 12, G); ctx.closePath();
    ctx.fillStyle = '#B98B5A'; ctx.fill(); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI + i * Math.PI / 5 + Math.sin(this.t * 1.5 + i) * 0.05;
      ctx.save(); ctx.translate(x + 22, top); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(40, -24, 80, 10); ctx.quadraticCurveTo(40, -6, 0, 0); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#5DBB63' : '#4FA24F'; ctx.fill(); ctx.stroke(); ctx.restore();
    }
    for (const dx of [12, 30]) { ell(ctx, x + dx, top + 10, 8, 8); ctx.fillStyle = '#8A5A2B'; ctx.fill(); ctx.stroke(); }
  }

  drawUmbrella(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 3, G - 130, 6, 130, 3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(o.x, G - 150);
      ctx.arc(o.x, G - 110, 70, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#FFF6E5' : (o.color || '#FF8FB1'); ctx.fill(); ctx.stroke();
    }
    rr(ctx, o.x + 10, G - 14, 70, 14, 6); ctx.fillStyle = '#5BC0EB'; ctx.fill(); ctx.stroke();
  }

  drawShower(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 5, G - 150, 10, 150, 4); ctx.fillStyle = '#9AB0B8'; ctx.fill(); ctx.stroke();
    rr(ctx, o.x - 5, G - 150, 40, 10, 4); ctx.fill(); ctx.stroke();
    ell(ctx, o.x + 34, G - 138, 12, 6); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 4; i++) { const k = (this.t * 2 + i / 4) % 1; ctx.fillStyle = 'rgba(120,200,255,.9)'; ell(ctx, o.x + 28 + i * 4, G - 130 + k * 120, 2, 4); ctx.fill(); }
    text(ctx, '💧', o.x + 34, G - 166, { size: 18, stroke: null });
  }

  drawBed(ctx, o) {
    const k = o.bloomT ?? 0;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 48, G - 22, 96, 22, 6); ctx.fillStyle = '#C98B55'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = k > 0 ? '#7A5230' : '#B9A58E'; ctx.fillRect(o.x - 44, G - 22, 88, 6);
    for (let i = 0; i < 5; i++) {
      const fx = o.x - 36 + i * 18;
      if (k <= 0) {
        ctx.strokeStyle = '#B5A070'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(fx, G - 22); ctx.quadraticCurveTo(fx + 2, G - 34, fx + 8, G - 30); ctx.stroke();
      } else {
        const hh = 16 + 20 * k;
        ctx.strokeStyle = '#3E9A48'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, G - 22); ctx.lineTo(fx, G - 22 - hh); ctx.stroke();
        const c = ['#FF8FB1', '#FFE066', '#B79CFF', '#FF9F43', '#5BC0EB'][i];
        for (let p = 0; p < 6; p++) { const a = p * Math.PI / 3 + this.t; ctx.fillStyle = c; ell(ctx, fx + Math.cos(a) * 5 * k, G - 22 - hh + Math.sin(a) * 5 * k, 4 * k, 4 * k); ctx.fill(); }
        ctx.fillStyle = '#FFC233'; ell(ctx, fx, G - 22 - hh, 3 * k, 3 * k); ctx.fill();
      }
    }
    ctx.strokeStyle = OUT;
    if (k <= 0 && this.scene.tasks.current?.targetType === 'bed') text(ctx, '🥀', o.x, G - 56 + Math.sin(this.t * 3) * 3, { size: 18, stroke: null });
  }

  drawSandcastle(ctx, o) {
    const k = o.washT ?? 0;
    if (k > 0 && this.taskI <= this.taskIndex('castle') + 1) drawCrab(ctx, o.x + 6, G - (1 - Math.min(1, k * 1.5)) * 10, this.t, { scale: 1.3, anim: k < 1 ? 'walk' : 'idle' });
    if (k >= 1) { ctx.fillStyle = '#E8C98F'; ell(ctx, o.x, G - 4, 60 * 1.1, 10); ctx.fill(); return; }
    ctx.save(); ctx.translate(o.x, G); ctx.scale(1, 1 - k * 0.85); ctx.globalAlpha = 1 - k * 0.5;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.fillStyle = '#F2D39A';
    rr(ctx, -60, -50, 120, 50, 4); ctx.fill(); ctx.stroke();
    for (const [dx, hgt] of [[-50, 90], [0, 120], [50, 90]]) {
      rr(ctx, dx - 16, -hgt, 32, hgt - 40, 3); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 3; i++) { ctx.fillRect(dx - 16 + i * 12, -hgt - 8, 8, 8); ctx.strokeRect(dx - 16 + i * 12, -hgt - 8, 8, 8); }
    }
    ctx.beginPath(); ctx.moveTo(0, -128); ctx.lineTo(0, -150); ctx.stroke();
    ctx.fillStyle = '#FF8FB1'; ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(18, -144); ctx.lineTo(0, -138); ctx.closePath(); ctx.fill(); ctx.stroke();
    rr(ctx, -12, -30, 24, 30, [12, 12, 0, 0]); ctx.fillStyle = '#B98B5A'; ctx.fill(); ctx.stroke();
    if (Math.sin(this.t * 2) > 0.3) { ctx.fillStyle = '#FF6B5E'; ell(ctx, -4, -16, 3, 3); ctx.fill(); ell(ctx, 4, -16, 3, 3); ctx.fill(); }
    ctx.restore();
  }

  drawShack(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    for (const dx of [-70, 70]) { rr(ctx, o.x + dx - 5, G - 140, 10, 140, 3); ctx.fillStyle = '#B98B5A'; ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(o.x - 100, G - 130); ctx.lineTo(o.x, G - 190); ctx.lineTo(o.x + 100, G - 130); ctx.closePath(); ctx.fillStyle = '#E3C27A'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(74,59,42,.35)';
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(o.x - 100 + i * 33, G - 130); ctx.lineTo(o.x, G - 190); ctx.stroke(); }
    ctx.strokeStyle = OUT;
    rr(ctx, o.x - 60, G - 60, 120, 60, 6); ctx.fillStyle = '#5BC0EB'; ctx.fill(); ctx.stroke();
    text(ctx, "GULLY'S SURF 🏄", o.x, G - 112, { size: 15, color: OUT, stroke: null });
    for (const [dx, c] of [[-90, '#FF8FB1'], [95, '#FFE066']]) {
      ctx.save(); ctx.translate(o.x + dx, G - 50); ctx.rotate(dx < 0 ? -0.15 : 0.15);
      ell(ctx, 0, 0, 12, 52); ctx.fillStyle = c; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-2, -46, 4, 92); ctx.restore();
    }
  }

  drawPicnic(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.save(); ctx.translate(o.x, G - 4); ctx.scale(1, 0.3);
    rr(ctx, -90, -60, 180, 120, 10); ctx.fillStyle = '#FF8FB1'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) ctx.fillRect(-90 + i * 30, -60 + j * 30, 30, 30);
    ctx.restore();
    // watermelon slices
    for (const dx of [-40, 0, 40]) {
      ctx.beginPath(); ctx.arc(o.x + dx, G - 6, 16, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#3E9A48'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(o.x + dx, G - 6, 12, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#FF6B6B'; ctx.fill();
      ctx.fillStyle = '#2A1E14'; for (const s of [-5, 0, 5]) { ell(ctx, o.x + dx + s, G - 11, 1.2, 2); ctx.fill(); }
    }
    rr(ctx, o.x + 60, G - 30, 26, 26, 5); ctx.fillStyle = '#C98B55'; ctx.fill(); ctx.stroke();
  }

  drawNest(ctx, o) {
    if (this.scene.mini?.kind === 'turtles') return;
    ctx.fillStyle = '#E8C98F'; ell(ctx, o.x, G - 2, 60, 14); ctx.fill();
    if (this.taskI < this.taskIndex(o.task2 || 'turtles')) {
      ctx.lineWidth = 2; ctx.strokeStyle = OUT;
      for (let i = 0; i < 5; i++) { ell(ctx, o.x - 30 + i * 15, G - 10 + Math.sin(this.t * 4 + i) * 1, 7, 9); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke(); }
      if (Math.sin(this.t * 3) > 0.6) text(ctx, '…crack?', o.x, G - 34, { size: 13, width: 3 });
    }
  }

  drawSunkChest(ctx, o) {
    const y = o.y;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 30, y - 30, 60, 30, 5); ctx.fillStyle = '#8A5A2B'; ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(o.x - 30, y - 30); ctx.rotate(-0.6);
    ctx.beginPath(); ctx.roundRect(0, -16, 60, 18, [10, 10, 2, 2]); ctx.fillStyle = '#A0703D'; ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#FFC233'; ctx.fillRect(o.x - 30, y - 20, 60, 5);
  }

  drawRock(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(o.x - 6, 545); ctx.lineTo(o.x, o.y + 4); ctx.quadraticCurveTo(o.x + o.w / 2, o.y - 10, o.x + o.w, o.y + 4); ctx.lineTo(o.x + o.w + 6, 545); ctx.closePath();
    ctx.fillStyle = '#A3A9B5'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7CC86E'; ell(ctx, o.x + o.w * 0.3, o.y + 2, 10, 4); ctx.fill();
  }
}

