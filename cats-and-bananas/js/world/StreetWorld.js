import { CONFIG } from '../config.js';
import { Events } from '../core/EventBus.js';
import { Audio } from '../core/Audio.js';
import { Save } from '../core/Save.js';
import { OUTLINE as OUT, rng, ell, rr, cloud, text, star, shade } from '../core/Renderer.js';
import { drawPickup, PICKUP_TYPES } from '../entities/Pickup.js';
import { drawPeapod } from '../entities/NPC.js';
import { Economy } from '../systems/EconomySystem.js';
import { toast } from '../ui/Toast.js';

const G = CONFIG.GROUND_Y;
const HOUSE_COLORS = ['#FFB3C7', '#9ED8FF', '#FFE3A3', '#C9F2C7', '#E3D9FF', '#FFCFA8'];

// Level 1 street: layout from JSON, drawn in layers (sky → far → mid → street → objects).
export class StreetWorld {
  constructor(scene, level) {
    this.scene = scene;
    this.worldW = level.worldWidth;
    this.objects = level.objects.map(o => ({ ...o, y: o.y ?? G, taken: false }));
    this.platforms = [];
    for (const o of this.objects) {
      if (o.type === 'crate') this.platforms.push({ x: o.x, y: G - o.h, w: o.w });
      if (o.type === 'building') this.platforms.push({ x: o.x, y: o.roofY, w: o.w });
    }
    this.flowers = [];
    this.t = 0;
    this.dripT = 0;

    const r = rng(7);
    this.far = [];
    for (let x = -50; x < this.worldW * 0.25 + 1600; x += 50 + r() * 70) this.far.push({ x, w: 50 + r() * 70, h: 90 + r() * 120, round: r() < 0.3 });
    this.mid = [];
    for (let x = -100; x < this.worldW * 0.55 + 1600; x += 150 + r() * 60) {
      this.mid.push({ x, w: 120 + r() * 50, h: 120 + r() * 90, color: HOUSE_COLORS[Math.floor(r() * HOUSE_COLORS.length)], roof: r() < 0.6, seed: r() });
    }
    this.clouds = Array.from({ length: 9 }, (_, i) => ({ x: i * 330 + r() * 100, y: 40 + r() * 110, s: 0.7 + r() * 0.6 }));
  }

  find(id) { return this.objects.find(o => o.id === id); }
  visible(o) { return !o.task || this.scene.tasks.current?.id === o.task; }

  nearWater(x) {
    return this.objects.find(o => (o.type === 'drain' || o.type === 'fountain') && Math.abs(o.x - x) < 85);
  }

  interact(p) {
    const s = Save.data;
    for (const o of this.objects) {
      if (o.taken || !this.visible(o)) continue;
      if (PICKUP_TYPES.has(o.type)) {
        if (Math.abs(p.x - o.x) < 34 && Math.abs((p.y - 30) - (o.y - 14)) < 48) {
          o.taken = true;
          Audio.sfx(o.type === 'coin' ? 'coin' : 'pop');
          this.scene.particles.burst(o.x, o.y - 14, 10, { type: 'sparkle', color: '#FFF3A6', speed: 120, life: 0.6, size: 6 });
          if (o.type === 'banana') { s.inventory.banana++; Save.write(); toast('+1 🍌 Banana! Tap EAT when hungry'); }
          if (o.type === 'coin') { Economy.add(10); this.scene.particles.floatText(o.x, o.y - 30, '+10 🪙'); }
          if (o.type === 'apple') Events.emit('item:collected', { item: 'apple' });
        }
      }
      if (o.type === 'npc') {
        const t = this.scene.tasks.current;
        if (t?.type === 'talk' && t.npc === o.id && !this.scene.tasks.busy && Math.abs(p.x - o.x) < 90 && p.onGround) {
          o.happy = 3;
          Events.emit('npc:talked', { id: o.id });
        }
      }
    }
  }

  growVine(spot) {
    spot.grown = true;
    spot.growT = 0;
    const roof = this.objects.find(o => o.type === 'building');
    const top = roof ? roof.roofY : G - 220;
    for (let y = G - 58, i = 0; y > top + 10; y -= 58, i++) {
      this.platforms.push({ x: spot.x - 38 + (i % 2 ? 10 : -10), y, w: 66, vine: true });
    }
    Audio.sfx('magic');
    this.scene.particles.burst(spot.x, G - 20, 30, { type: 'leaf', colors: ['#5DBB63', '#7CE8A3', '#A8E6A1'], speed: 220, up: 120, g: 300, life: 1.4, size: 6 });
  }

  growFlowers(x, lvl) {
    const n = 3 + lvl * 2;
    for (let i = 0; i < n; i++) {
      this.flowers.push({ x: x + (Math.random() - 0.5) * 120, grow: 0, color: ['#FF8FB1', '#FFE066', '#B79CFF', '#FFFFFF', '#FF9F43'][i % 5], delay: i * 0.06 });
    }
    if (this.flowers.length > 80) this.flowers.splice(0, this.flowers.length - 80);
    Audio.sfx('magic');
  }

  update(dt) {
    this.t += dt;
    for (const f of this.flowers) { if (f.delay > 0) f.delay -= dt; else f.grow = Math.min(1, f.grow + dt * 2.5); }
    const spot = this.find('vineSpot');
    if (spot?.grown) spot.growT = Math.min(1, spot.growT + dt * 1.2);
    for (const o of this.objects) if (o.happy > 0) o.happy -= dt;

    // drain drips (with sound when the hero is looking for it)
    const drain = this.find('drain');
    this.dripT -= dt;
    if (drain && this.dripT <= 0) {
      this.dripT = 0.9;
      this.scene.particles.add({ type: 'drop', x: drain.x + (Math.random() - 0.5) * 30, y: G - 6, vy: 40, g: 300, life: 0.35, size: 3.5, color: '#5BC0EB' });
      if (this.scene.tasks.current?.id === 'drain' && Math.abs(this.scene.player.x - drain.x) < 700) Audio.sfx('drip');
    }
    const fountain = this.find('fountain');
    if (fountain && Math.random() < dt * 20) {
      this.scene.particles.add({ type: 'drop', x: fountain.x + (Math.random() - 0.5) * 16, y: G - 118, vx: (Math.random() - 0.5) * 120, vy: -120 - Math.random() * 60, g: 500, life: 0.8, size: 3, color: 'rgba(120,200,255,.9)' });
    }
  }

  // ---------- drawing ----------
  drawBackground(ctx, camX, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#8FD0FF'); g.addColorStop(0.7, '#CDEBFF'); g.addColorStop(1, '#FFE3B8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,243,166,.5)'; ell(ctx, w * 0.78 - camX * 0.02, 90, 60, 60); ctx.fill();
    ctx.fillStyle = '#FFE98A'; ell(ctx, w * 0.78 - camX * 0.02, 90, 40, 40); ctx.fill();

    for (const c of this.clouds) {
      const x = ((c.x - camX * 0.06 + this.t * 6) % (w + 400) + w + 400) % (w + 400) - 200;
      cloud(ctx, x, c.y, c.s, 0.9);
    }

    // far skyline
    ctx.fillStyle = '#C9C0EC';
    for (const b of this.far) {
      const x = b.x - camX * 0.25;
      if (x > w || x + b.w < 0) continue;
      ctx.beginPath(); ctx.roundRect(x, G - 40 - b.h, b.w, b.h + 40, b.round ? [30, 30, 0, 0] : [6, 6, 0, 0]); ctx.fill();
    }

    // mid houses
    for (const m of this.mid) {
      const x = m.x - camX * 0.55;
      if (x > w + 40 || x + m.w < -40) continue;
      const top = G - 20 - m.h;
      ctx.lineWidth = 3; ctx.strokeStyle = shade(m.color, -0.45);
      rr(ctx, x, top, m.w, m.h + 20, 8); ctx.fillStyle = shade(m.color, -0.08); ctx.fill(); ctx.stroke();
      if (m.roof) {
        ctx.beginPath(); ctx.moveTo(x - 10, top + 4); ctx.lineTo(x + m.w / 2, top - 46); ctx.lineTo(x + m.w + 10, top + 4); ctx.closePath();
        ctx.fillStyle = shade(m.color, -0.35); ctx.fill(); ctx.stroke();
      }
      const cols = Math.max(2, Math.floor(m.w / 42)), rows = Math.max(2, Math.floor(m.h / 56));
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const wx = x + 14 + i * ((m.w - 28) / cols) + 4, wy = top + 16 + j * 50;
        rr(ctx, wx, wy, 24, 28, 5);
        ctx.fillStyle = (i + j + Math.floor(m.seed * 10)) % 3 === 0 ? '#FFF3A6' : '#E9F6FF'; ctx.fill();
        ctx.lineWidth = 2; ctx.stroke();
      }
    }
  }

  drawWorld(ctx, camX, w) {
    const x0 = Math.floor(camX / 60) * 60 - 60, x1 = camX + w + 60;
    // sidewalk
    ctx.fillStyle = '#EBCFA5'; ctx.fillRect(camX - 10, G, w + 20, 30);
    ctx.strokeStyle = 'rgba(74,59,42,.18)'; ctx.lineWidth = 2;
    for (let x = x0; x < x1; x += 60) { ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x, G + 30); ctx.stroke(); }
    ctx.fillStyle = '#D6B386'; ctx.fillRect(camX - 10, G + 30, w + 20, 8);
    // road
    ctx.fillStyle = '#A3968A'; ctx.fillRect(camX - 10, G + 38, w + 20, 200);
    ctx.fillStyle = '#FFE98A';
    for (let x = Math.floor(camX / 90) * 90; x < x1; x += 90) { rr(ctx, x, G + 60, 46, 6, 3); ctx.fill(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(camX - 10, G); ctx.lineTo(x1, G); ctx.stroke();

    // lamp posts
    for (let x = 200; x < this.worldW; x += 520) {
      if (x < camX - 60 || x > x1) continue;
      rr(ctx, x - 4, G - 150, 8, 150, 4); ctx.fillStyle = '#5A6B7A'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,160,.35)'; ell(ctx, x, G - 150, 26, 22); ctx.fill();
      ell(ctx, x, G - 154, 12, 11); ctx.fillStyle = '#FFF3A6'; ctx.fill(); ctx.stroke();
    }

    for (const o of this.objects) {
      if (o.x < camX - 400 || o.x > x1 + 200) continue;
      switch (o.type) {
        case 'lab': this.drawLab(ctx, o); break;
        case 'stall': this.drawStall(ctx, o); break;
        case 'crate': this.drawCrate(ctx, o); break;
        case 'drain': this.drawDrain(ctx, o); break;
        case 'fountain': this.drawFountain(ctx, o); break;
        case 'building': this.drawBuilding(ctx, o); break;
        case 'vineSpot': this.drawVine(ctx, o); break;
        case 'chest': this.drawChest(ctx, o); break;
      }
    }

    for (const f of this.flowers) {
      if (f.grow <= 0) continue;
      const hgt = 16 * f.grow;
      ctx.strokeStyle = '#5DBB63'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(f.x, G); ctx.lineTo(f.x, G - hgt); ctx.stroke();
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.fillStyle = f.color; ell(ctx, f.x + Math.cos(a) * 4 * f.grow, G - hgt + Math.sin(a) * 4 * f.grow, 3.2 * f.grow, 3.2 * f.grow); ctx.fill();
      }
      ctx.fillStyle = '#FFC233'; ell(ctx, f.x, G - hgt, 2.4 * f.grow, 2.4 * f.grow); ctx.fill();
    }

    for (const o of this.objects) {
      if (o.taken || !this.visible(o) || o.x < camX - 60 || o.x > x1) continue;
      if (PICKUP_TYPES.has(o.type)) drawPickup(ctx, o, this.t);
      if (o.type === 'npc' && o.id === 'peapod') {
        const facing = this.scene.player.x < o.x ? -1 : 1;
        drawPeapod(ctx, o.x, o.y, this.t, facing, o.happy > 0);
        text(ctx, 'Mrs. Peapod', o.x, o.y - 128, { size: 15, width: 4 });
      }
    }
  }

  drawLab(ctx, o) {
    const x = o.x, top = G - 250;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, x - 20, top, 290, 250, [14, 14, 0, 0]); ctx.fillStyle = '#5FB7B0'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4FA29B'; ctx.fillRect(x - 17, top + 120, 284, 6);
    for (const [wx, wy] of [[10, 40], [90, 40], [170, 40], [10, 140], [90, 140]]) {
      rr(ctx, x + wx, top + wy, 56, 50, 10); ctx.fillStyle = `rgba(124,232,163,${0.6 + Math.sin(this.t * 2 + wx) * 0.2})`; ctx.fill(); ctx.stroke();
    }
    rr(ctx, x + 10, top - 34, 230, 40, 12); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke();
    text(ctx, 'BANATECH LABS 🍌', x + 125, top - 14, { size: 19, color: OUT, stroke: null });
    // broken door
    rr(ctx, x + 175, G - 100, 70, 100, [10, 10, 0, 0]); ctx.fillStyle = '#2B3A3F'; ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(x + 245, G - 100); ctx.rotate(0.5);
    rr(ctx, 0, 0, 30, 96, 6); ctx.fillStyle = '#9AB0B8'; ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.fillStyle = 'rgba(124,232,163,.8)'; ell(ctx, x + 215, G + 6, 60, 8); ctx.fill();
  }

  drawStall(ctx, o) {
    const x = o.x, w = 190;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    for (const px of [x + 8, x + w - 16]) { rr(ctx, px, G - 170, 8, 170, 3); ctx.fillStyle = '#A9744A'; ctx.fill(); ctx.stroke(); }
    // awning
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(x - 10 + i * 35, G - 180); ctx.lineTo(x + 25 + i * 35, G - 180); ctx.lineTo(x + 25 + i * 35, G - 150);
      ctx.arc(x + 7.5 + i * 35, G - 150, 17.5, 0, Math.PI); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#FFFFFF' : '#FF8FB1'; ctx.fill(); ctx.stroke();
    }
    rr(ctx, x, G - 72, w, 72, 6); ctx.fillStyle = '#C98B55'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(74,59,42,.3)';
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 4, G - 72 + i * 18); ctx.lineTo(x + w - 4, G - 72 + i * 18); ctx.stroke(); }
    ctx.strokeStyle = OUT;
    // baskets
    const applesDone = this.scene.tasks.i > 3 || (this.scene.tasks.i === 3);
    rr(ctx, x + 14, G - 96, 70, 26, 8); ctx.fillStyle = '#E0B27A'; ctx.fill(); ctx.stroke();
    for (let i = 0; i < 5; i++) { ell(ctx, x + 24 + i * 12, G - 98, 7, 7); ctx.fillStyle = '#F4E6F0'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#B79CFF'; ell(ctx, x + 24 + i * 12, G - 103, 3, 3); ctx.fill(); }
    ctx.lineWidth = 3;
    rr(ctx, x + 104, G - 96, 70, 26, 8); ctx.fillStyle = '#E0B27A'; ctx.fill(); ctx.stroke();
    const apples = applesDone ? 5 : 2;
    for (let i = 0; i < apples; i++) { ell(ctx, x + 114 + i * 12, G - 98, 7, 7); ctx.fillStyle = '#FF5E5E'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
    rr(ctx, x + 50, G - 140, 90, 26, 8); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, 'Fresh Veg!', x + 95, G - 127, { size: 15, color: OUT, stroke: null });
  }

  drawCrate(ctx, o) {
    const x = o.x, y = G - o.h;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, x, y, o.w, o.h, 6); ctx.fillStyle = '#D9A066'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + o.w - 6, y + o.h - 6); ctx.moveTo(x + o.w - 6, y + 6); ctx.lineTo(x + 6, y + o.h - 6); ctx.stroke();
  }

  drawDrain(ctx, o) {
    const active = this.scene.tasks.current?.id === 'drain' || this.scene.tasks.current?.id === 'drink';
    ctx.fillStyle = 'rgba(91,192,235,.45)'; ell(ctx, o.x + 26, G + 16, 34, 6); ctx.fill();
    if (active) { ctx.fillStyle = `rgba(150,220,255,${0.3 + Math.sin(this.t * 4) * 0.2})`; ell(ctx, o.x, G + 10, 54, 14); ctx.fill(); }
    rr(ctx, o.x - 32, G + 3, 64, 18, 5); ctx.fillStyle = '#4C555E'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = '#1F252B';
    for (let i = 0; i < 6; i++) { rr(ctx, o.x - 26 + i * 9.5, G + 7, 5, 10, 2); ctx.fill(); }
  }

  drawFountain(ctx, o) {
    const x = o.x;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ell(ctx, x, G - 18, 90, 22); ctx.fillStyle = '#B9C6D3'; ctx.fill(); ctx.stroke();
    rr(ctx, x - 90, G - 18, 180, 18, 4); ctx.fill(); ctx.stroke();
    ell(ctx, x, G - 20, 78, 15); ctx.fillStyle = '#7CC6F0'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
    ell(ctx, x, G - 20, 40 + (this.t * 30) % 35, 8 + ((this.t * 30) % 35) / 5); ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    rr(ctx, x - 9, G - 110, 18, 92, 6); ctx.fillStyle = '#B9C6D3'; ctx.fill(); ctx.stroke();
    ell(ctx, x, G - 110, 34, 9); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,200,255,.9)'; ctx.lineWidth = 4;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, G - 116); ctx.quadraticCurveTo(x + s * 50, G - 160, x + s * 64, G - 30); ctx.stroke(); }
    if (this.scene.race) {
      rr(ctx, x - 4, G - 200, 6, 90, 2); ctx.fillStyle = '#5A6B7A'; ctx.fill();
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#fff' : '#2A1E14';
        ctx.fillRect(x + 2 + i * 10 + Math.sin(this.t * 6 + i) * 2, G - 200 + j * 10, 10, 10);
      }
      text(ctx, 'FINISH', x, G - 214, { size: 18, color: '#FFE066' });
    }
  }

  drawBuilding(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x, o.roofY, o.w, G - o.roofY, [8, 8, 0, 0]); ctx.fillStyle = '#F2A07B'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E58A63'; ctx.fillRect(o.x + 3, o.roofY, o.w - 6, 12);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      rr(ctx, o.x + 34 + i * 100, o.roofY + 40 + j * 80, 50, 50, 8); ctx.fillStyle = '#E9F6FF'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(o.x + 59 + i * 100, o.roofY + 40 + j * 80); ctx.lineTo(o.x + 59 + i * 100, o.roofY + 90 + j * 80); ctx.stroke();
    }
    rr(ctx, o.x - 6, o.roofY - 8, o.w + 12, 12, 5); ctx.fillStyle = '#C9705A'; ctx.fill(); ctx.stroke();
  }

  drawVine(ctx, o) {
    if (!o.grown) {
      const pulse = 0.5 + Math.sin(this.t * 4) * 0.5;
      const active = this.scene.tasks.current?.id === 'vine';
      if (active) { ctx.fillStyle = `rgba(124,232,163,${0.25 + pulse * 0.25})`; ell(ctx, o.x, G - 10, 46 + pulse * 10, 18 + pulse * 4); ctx.fill(); }
      ctx.strokeStyle = '#3E9A48'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(o.x, G); ctx.quadraticCurveTo(o.x - 4, G - 14, o.x + 2, G - 24); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
      ell(ctx, o.x - 8, G - 22, 8, 4, -0.5); ctx.fillStyle = '#7CE8A3'; ctx.fill(); ctx.stroke();
      ell(ctx, o.x + 10, G - 26, 8, 4, 0.5); ctx.fill(); ctx.stroke();
      if (active) star(ctx, o.x + 14, G - 40 - pulse * 6, 5, '#FFF3A6', null, 4, 0.35);
      return;
    }
    const roof = this.objects.find(b => b.type === 'building');
    const top = roof ? roof.roofY : G - 220;
    const hgt = (G - top) * o.growT;
    ctx.strokeStyle = '#3E9A48'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(o.x, G);
    for (let y = 0; y <= hgt; y += 10) ctx.lineTo(o.x + Math.sin(y * 0.05) * 14, G - y);
    ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    for (const p of this.platforms.filter(p => p.vine && G - p.y <= hgt)) {
      ell(ctx, p.x + p.w / 2, p.y + 4, p.w / 2, 8); ctx.fillStyle = '#6FD17A'; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(74,59,42,.35)'; ctx.beginPath(); ctx.moveTo(p.x + 8, p.y + 4); ctx.lineTo(p.x + p.w - 8, p.y + 4); ctx.stroke();
      ctx.strokeStyle = OUT;
    }
  }

  drawChest(ctx, o) {
    const open = this.scene.tasks.i > (this.scene.level.tasks.findIndex(t => t.id === 'roof')) || this.scene.finished;
    const x = o.x, y = o.y;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, x - 26, y - 30, 52, 30, 5); ctx.fillStyle = '#B4733F'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFC233'; ctx.fillRect(x - 26, y - 20, 52, 6); ctx.strokeRect(x - 26, y - 20, 52, 6);
    ctx.save(); ctx.translate(x - 26, y - 30); if (open) ctx.rotate(-0.9);
    ctx.beginPath(); ctx.roundRect(0, -16, 52, 18, [10, 10, 2, 2]); ctx.fillStyle = '#C98B55'; ctx.fill(); ctx.stroke();
    ctx.restore();
    if (open) { for (let i = 0; i < 3; i++) star(ctx, x - 12 + i * 12, y - 44 - Math.sin(this.t * 4 + i) * 6, 5, '#FFE066', null, 4, 0.4); }
    else if (Math.sin(this.t * 3) > 0.6) star(ctx, x + 20, y - 36, 5, '#fff', null, 4, 0.3);
  }
}
