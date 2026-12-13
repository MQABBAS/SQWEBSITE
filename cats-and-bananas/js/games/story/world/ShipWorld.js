import { Audio } from '../../../core/Audio.js';
import { OUTLINE as OUT, rng, ell, rr, text, star } from '../../../core/Renderer.js';
import { drawGloomCrown } from '../../../entities/SpaceFolk.js';
import { toast } from '../../../ui/Toast.js';
import { BaseWorld, G } from './BaseWorld.js';

const POWER_COL = { earth: '#7CE8A3', wind: '#FFFFFF', water: '#5BC0EB', space: '#B79CFF' };
const POWER_ICON = { earth: '🌱', wind: '🌪️', water: '🌊', space: '🌌' };

// Level 8: inside the Gloom Mothership. Sneak past the sweeping gloom searchlights,
// rescue the stolen colour orbs, power up the Rainbow Cannon with all four powers,
// free King Bloop, and face the Gloom Crown in the throne room.
export class ShipWorld extends BaseWorld {
  constructor(scene, level) {
    super(scene, level);
    const r = rng(808);
    this.stars = Array.from({ length: 80 }, () => ({ x: r(), y: r(), s: 0.6 + r() * 1.4 }));
    this.lights = this.objects.filter(o => o.type === 'searchlight');
    this.caughtT = 0;
  }

  onPower(id, o) {
    if (o.type === 'socket' && o.power === id) {
      o.glowT = 0;
      Audio.sfx('powerup'); Audio.sfx('colour');
      this.scene.particles.burst(o.x, G - 90, 26, { type: 'sparkle', color: POWER_COL[id], speed: 200, life: 0.9, size: 7 });
      const n = this.objects.filter(s => s.type === 'socket' && (s.powered || s === o)).length;
      toast(`${POWER_ICON[id]} Rainbow Cannon: ${n} / 4 powers!`, 'gold');
      return true;
    }
    return false;
  }

  // the Rainbow Cannon fires once all 4 sockets glow, and blasts open King Bloop's cell
  onTaskEnd(t) {
    if (t.id !== 'socket4') return;
    const c = this.objects.find(o => o.type === 'cell');
    if (!c) return;
    c.open = true;
    Audio.sfx('explode'); Audio.sfx('fanfare');
    this.scene.particles.burst(c.x, G - 90, 50, { type: 'sparkle', colors: ['#FF6B8B', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'], speed: 320, life: 1.2, size: 9 });
    toast('🌈 BOOM! The Rainbow Cannon blasted the cell open!', 'gold');
  }

  get sneaking() { return this.scene.tasks.current?.id === 'sneak' && !this.scene.tasks.busy; }

  update(dt) {
    super.update(dt);
    for (const o of this.objects) if (o.glowT != null) o.glowT += dt;
    const sc = this.scene, p = sc.player;
    this.caughtT = Math.max(0, this.caughtT - dt);
    for (const L of this.lights) {
      L.ang = Math.sin(this.t * (L.speed || 0.8) + (L.phase || 0)) * (L.swing || 0.6);
      L.hitX = L.x + Math.tan(L.ang) * (G - 40);
      L.on = this.sneaking;
      if (L.on && this.caughtT <= 0 && !sc.event && !p.napping && Math.abs(p.x - L.hitX) < 46 && p.y > G - 140) {
        // spotted! a gloom bat bumps you back (no harm, just try again)
        this.caughtT = 2;
        Audio.sfx('searchlight');
        toast('🔦 SPOTTED! A gloom bat bumped you back. Wait until the light swings away, then run!', 'bad');
        sc.particles.burst(p.x, p.y - 50, 16, { colors: ['#3A2D55', '#C8B8FF'], speed: 200, life: 0.6, size: 6 });
        setTimeout(() => { if (!sc.exited) sc.fadeTo(() => sc.teleport(L.backX ?? L.x - 400)); }, 500);
      }
    }
  }

  drawBackground(ctx, camX, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#1C1230'); g.addColorStop(1, '#3B2A5C');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // round windows looking out to space and grey Planet Bloop
    const off = -camX * 0.4;
    for (let i = -1; i < w / 320 + 2; i++) {
      const x = ((off % 320) + 320) % 320 + i * 320 - 160, y = 150;
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, 62, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#0A0820'; ctx.fillRect(x - 70, y - 70, 140, 140);
      for (const s of this.stars) { ctx.fillStyle = '#fff'; ell(ctx, x - 62 + s.x * 124, y - 62 + s.y * 124, s.s, s.s); ctx.fill(); }
      if ((Math.floor((camX * 0.4 + x) / 320) % 3) === 0) { ctx.fillStyle = '#9A97A8'; ell(ctx, x + 20, y + 30, 40, 40); ctx.fill(); }
      ctx.restore();
      ctx.lineWidth = 10; ctx.strokeStyle = '#5B4B7A'; ctx.beginPath(); ctx.arc(x, y, 64, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(x, y, 69, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ctx.fillStyle = '#8F7FB0'; ell(ctx, x + Math.cos(a) * 64, y + Math.sin(a) * 64, 3, 3); ctx.fill(); }
    }
    // pipes along the ceiling
    ctx.fillStyle = '#2B1F45'; ctx.fillRect(0, 0, w, 40);
    ctx.fillStyle = '#4A3A6A'; ctx.fillRect(0, 34, w, 10);
    for (let x = ((-camX * 0.8) % 120 + 120) % 120 - 120; x < w; x += 120) { ctx.fillStyle = '#5B4B7A'; ctx.fillRect(x, 28, 14, 22); }
  }

  drawGround(ctx, camX, w) {
    const x1 = camX + w + 20;
    ctx.fillStyle = '#4A3A6A'; ctx.fillRect(camX - 10, G, w + 20, 100);
    for (let x = Math.floor(camX / 80) * 80; x < x1; x += 80) {
      ctx.fillStyle = '#5B4B7A'; ctx.fillRect(x + 2, G + 4, 76, 30);
      ctx.fillStyle = 'rgba(200,107,255,.5)'; ell(ctx, x + 40, G + 19, 4, 4); ctx.fill();
    }
    ctx.fillStyle = '#8F7FB0'; ctx.fillRect(camX - 10, G - 4, w + 20, 8);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(camX - 10, G - 4); ctx.lineTo(x1, G - 4); ctx.stroke();
  }

  drawObject(ctx, o) {
    switch (o.type) {
      case 'searchlight': this.drawLightBase(ctx, o); break;
      case 'socket': this.drawSocket(ctx, o); break;
      case 'cannon': this.drawCannon(ctx, o); break;
      case 'cell': break; // in front of the King (drawFront)
      case 'throne': this.drawThrone(ctx, o); break;
      case 'crate': this.drawBox(ctx, o); break;
      case 'ledge': this.drawMetalLedge(ctx, o); break;
      case 'door': this.drawDoor(ctx, o); break;
      case 'cooler': {
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        rr(ctx, o.x - 22, G - 70, 44, 70, 6); ctx.fillStyle = '#8F7FB0'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(o.x, G - 98, 20, 28, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(120,200,255,.75)'; ctx.fill(); ctx.stroke();
        ell(ctx, o.x - 6 + Math.sin(this.t * 3) * 3, G - 100 - ((this.t * 20) % 20), 3, 3); ctx.fillStyle = '#fff'; ctx.fill();
        text(ctx, '💧 drink', o.x, G - 140, { size: 13, color: '#9ED8FF', width: 3 });
        break;
      }
      default: this.drawCommon(ctx, o);
    }
  }

  drawLightBase(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 22, 40, 44, 22, 6); ctx.fillStyle = '#5B4B7A'; ctx.fill(); ctx.stroke();
    ell(ctx, o.x, 64, 12, 8); ctx.fillStyle = o.on ? '#FFE066' : '#6B5B8A'; ctx.fill(); ctx.stroke();
  }

  drawBox(ctx, o) {
    const x = o.x, y = G - o.h;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, x, y, o.w, o.h, 6); ctx.fillStyle = '#6B5B8A'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8F7FB0'; rr(ctx, x + 8, y + 8, o.w - 16, 8, 3); ctx.fill();
    ctx.fillStyle = '#C86BFF'; ell(ctx, x + o.w / 2, y + o.h / 2 + 6, 6, 6); ctx.fill();
  }

  drawMetalLedge(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x, o.y, o.w, 16, 4); ctx.fillStyle = '#8F7FB0'; ctx.fill(); ctx.stroke();
    for (let x = o.x + 12; x < o.x + o.w - 6; x += 24) { ctx.fillStyle = '#5B4B7A'; ell(ctx, x, o.y + 8, 3, 3); ctx.fill(); }
  }

  drawDoor(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 60, G - 200, 120, 200, [20, 20, 0, 0]); ctx.fillStyle = '#2B1F45'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C86BFF'; ctx.fillRect(o.x - 2, G - 190, 4, 190);
    if (o.label) text(ctx, o.label, o.x, G - 220, { size: 15, color: '#E8C8FF', width: 4 });
  }

  drawSocket(ctx, o) {
    const on = o.powered, col = POWER_COL[o.power];
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 26, G - 120, 52, 120, 10); ctx.fillStyle = '#5B4B7A'; ctx.fill(); ctx.stroke();
    ell(ctx, o.x, G - 90, 18, 18); ctx.fillStyle = on ? col : '#2B1F45'; ctx.fill(); ctx.stroke();
    if (on) { ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.sin(this.t * 5) * 0.2})`; ell(ctx, o.x, G - 90, 26, 26); ctx.fill(); }
    text(ctx, POWER_ICON[o.power], o.x, G - 140 - (on ? 0 : Math.abs(Math.sin(this.t * 4)) * 8), { size: 20, stroke: null });
    // a glowing pipe toward the cannon
    if (on) { ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.setLineDash([10, 10]); ctx.lineDashOffset = -this.t * 60; ctx.beginPath(); ctx.moveTo(o.x, G - 40); ctx.lineTo(o.x + 60, G - 40); ctx.stroke(); ctx.setLineDash([]); }
  }

  drawCannon(ctx, o) {
    const n = this.objects.filter(s => s.type === 'socket' && s.powered).length;
    ctx.lineWidth = 4; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 70, G - 70, 140, 70, 14); ctx.fillStyle = '#6B5B8A'; ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(o.x, G - 70); ctx.rotate(-0.5);
    rr(ctx, -24, -130, 48, 140, 14); ctx.fillStyle = '#8F7FB0'; ctx.fill(); ctx.stroke();
    ['#FF6B8B', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'].forEach((c, i) => { ctx.fillStyle = n >= 4 ? c : '#5B4B7A'; ctx.fillRect(-22, -120 + i * 22, 44, 10); });
    ctx.restore();
    for (let i = 0; i < 4; i++) { ell(ctx, o.x - 45 + i * 30, G - 30, 9, 9); ctx.fillStyle = i < n ? '#FFE066' : '#2B1F45'; ctx.fill(); ctx.stroke(); }
    text(ctx, `🌈 Rainbow Cannon ${n}/4`, o.x, G - 230, { size: 15, color: n >= 4 ? '#FFE066' : '#E8C8FF', width: 4 });
  }

  drawThrone(ctx, o) {
    ctx.lineWidth = 4; ctx.strokeStyle = OUT;
    rr(ctx, o.x - 80, G - 60, 160, 60, 8); ctx.fillStyle = '#5B2A86'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(o.x - 70, G - 60); ctx.lineTo(o.x - 80, G - 260); ctx.lineTo(o.x - 40, G - 220); ctx.lineTo(o.x, G - 290); ctx.lineTo(o.x + 40, G - 220); ctx.lineTo(o.x + 80, G - 260); ctx.lineTo(o.x + 70, G - 60); ctx.closePath();
    ctx.fillStyle = '#3A1658'; ctx.fill(); ctx.stroke();
    const freed = this.scene.tasks.i > this.taskIndex('boss');
    if (!freed && !this.scene.mini) drawGloomCrown(ctx, o.x, G - 160 + Math.sin(this.t * 2) * 6, this.t, { scale: 1.1 });
    if (freed) for (let i = 0; i < 5; i++) star(ctx, o.x - 60 + i * 30, G - 200 - (i % 2) * 30, 6, ['#FF6B8B', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'][i], null, 5, 0.45);
  }

  drawFront(ctx) {
    // the cell bars in front of King Bloop
    for (const o of this.objects) {
      if (o.type !== 'cell' || o.open) continue;
      ctx.lineWidth = 3; ctx.strokeStyle = OUT;
      rr(ctx, o.x - 70, G - 170, 140, 16, 4); ctx.fillStyle = '#3A1658'; ctx.fill(); ctx.stroke();
      for (let i = -3; i <= 3; i++) { rr(ctx, o.x + i * 20 - 3, G - 156, 6, 156, 3); ctx.fillStyle = '#5B2A86'; ctx.fill(); ctx.stroke(); }
    }
    // the searchlight beams
    for (const L of this.lights) {
      if (!L.on) continue;
      ctx.save();
      const g = ctx.createLinearGradient(L.x, 64, L.hitX, G);
      g.addColorStop(0, 'rgba(255,230,120,.55)'); g.addColorStop(1, 'rgba(255,230,120,.18)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(L.x - 8, 64); ctx.lineTo(L.x + 8, 64); ctx.lineTo(L.hitX + 46, G); ctx.lineTo(L.hitX - 46, G); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,160,.45)'; ell(ctx, L.hitX, G, 50, 10); ctx.fill();
      ctx.restore();
    }
  }

  drawOverlay(ctx, camX, w, h) {
    const g = ctx.createRadialGradient(w / 2, h * 0.55, h * 0.35, w / 2, h * 0.55, w * 0.7);
    g.addColorStop(0, 'rgba(20,8,40,0)'); g.addColorStop(1, 'rgba(20,8,40,.5)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
}
