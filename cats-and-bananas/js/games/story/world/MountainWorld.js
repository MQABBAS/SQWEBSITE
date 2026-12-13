import { Audio } from '../../../core/Audio.js';
import { OUTLINE as OUT, rng, ell, rr, text, star } from '../../../core/Renderer.js';
import { Pets } from '../../../systems/PetSystem.js';
import { toast } from '../../../ui/Toast.js';
import { BaseWorld, G } from './BaseWorld.js';

// Level 4: Starlight Mountain at night. It's dark around the edges:
// light comes from you, the lanterns you light, glowing flowers and Hootie the owlet.
// Cats climb the rocky cliff; Chicken Bananas glide up on the warm updraft.
export class MountainWorld extends BaseWorld {
  constructor(scene, level) {
    super(scene, level);
    const r = rng(77);
    this.stars = Array.from({ length: 140 }, () => ({ x: r(), y: r() * 0.7, s: 0.5 + r() * 1.6, p: r() * 6 }));
    this.peaks = Array.from({ length: 22 }, (_, i) => ({ x: i * 260 + r() * 80, h: 150 + r() * 120 }));
    this.snowT = 0;
    this.dark = null;
  }

  onPower(id, o) {
    if (id === 'space' && o.id === 'boulder') {
      o.liftT = 0;
      Audio.sfx('portal'); Audio.sfx('magic');
      this.effects.push({ type: 'portal', x: o.x + o.w / 2, y: o.y + 40, t: 0, life: 1.6 });
      toast('🌌 A star portal lifts the giant boulder away!', 'gold');
      return true;
    }
    return false;
  }

  update(dt) {
    super.update(dt);
    const sc = this.scene;
    this.snowT -= dt;
    if (this.snowT <= 0) {
      this.snowT = 0.08;
      sc.particles.add({ type: 'dot', x: sc.camera.x + Math.random() * (sc.game.view.w + 200) - 100, y: 80, vx: -15, vy: 40 + Math.random() * 30, wob: 30, life: 9, size: 1.5 + Math.random() * 2.2, color: 'rgba(255,255,255,.9)' });
    }
    for (const u of this.updrafts) if (Math.random() < dt * 8) sc.particles.add({ type: 'sparkle', x: u.x + Math.random() * u.w, y: G - 10, vy: -140, life: 1.6, size: 4, color: 'rgba(255,214,170,.9)' });
    const b = this.find('boulder');
    if (b && b.liftT != null) {
      b.liftT += dt;
      if (b.liftT > 0.4 && !b.off) { b.off = true; b.wall.off = true; b.top.off = true; }
    }
  }

  drawBackground(ctx, camX, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#0F0D33'); g.addColorStop(0.6, '#2B2766'); g.addColorStop(1, '#5B4E9A');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (const s of this.stars) {
      ctx.globalAlpha = 0.5 + Math.sin(this.t * 2 + s.p) * 0.4;
      ctx.fillStyle = '#fff'; ell(ctx, ((s.x * w * 1.5 - camX * 0.03) % w + w) % w, s.y * h, s.s, s.s); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // aurora ribbons
    for (let i = 0; i < 2; i++) {
      ctx.strokeStyle = i ? 'rgba(183,156,255,.22)' : 'rgba(124,232,163,.22)'; ctx.lineWidth = 26;
      ctx.beginPath();
      for (let x = -20; x <= w + 20; x += 20) ctx.lineTo(x, 110 + i * 40 + Math.sin(x * 0.006 + this.t * 0.4 + i) * 30);
      ctx.stroke();
    }
    // moon
    ctx.fillStyle = 'rgba(255,246,216,.25)'; ell(ctx, w * 0.8, 95, 60, 60); ctx.fill();
    ctx.fillStyle = '#FFF6D8'; ell(ctx, w * 0.8, 95, 40, 40); ctx.fill();
    ctx.fillStyle = 'rgba(200,190,160,.5)'; ell(ctx, w * 0.8 - 12, 88, 7, 6); ctx.fill(); ell(ctx, w * 0.8 + 10, 105, 5, 4); ctx.fill();
    // far snowy peaks
    for (const [k, col, cap] of [[0.12, '#3B3577', '#D6DAF5'], [0.3, '#2E2A63', '#B9BFEA']]) {
      for (const p of this.peaks) {
        const x = p.x - camX * k + (k > 0.2 ? 130 : 0);
        if (x < -300 || x > w + 300) continue;
        const ph = p.h * (k > 0.2 ? 0.8 : 1.15);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(x - 180, G); ctx.lineTo(x, G - 60 - ph); ctx.lineTo(x + 180, G); ctx.closePath(); ctx.fill();
        ctx.fillStyle = cap;
        ctx.beginPath(); ctx.moveTo(x - 40, G - 60 - ph + 42); ctx.lineTo(x, G - 60 - ph); ctx.lineTo(x + 40, G - 60 - ph + 42); ctx.lineTo(x + 16, G - 60 - ph + 34); ctx.lineTo(x, G - 60 - ph + 46); ctx.lineTo(x - 18, G - 60 - ph + 34); ctx.closePath(); ctx.fill();
      }
    }
  }

  drawGround(ctx, camX, w) {
    const x1 = camX + w + 20;
    ctx.fillStyle = '#7B76B8'; ctx.fillRect(camX - 10, G, w + 20, 100);
    ctx.fillStyle = '#EEF1FF'; ctx.fillRect(camX - 10, G - 4, w + 20, 16);
    ctx.fillStyle = '#DDE2FA';
    for (let x = Math.floor(camX / 60) * 60; x < x1; x += 60) { ell(ctx, x + 30, G + 10, 30, 6); ctx.fill(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(camX - 10, G - 4); ctx.lineTo(x1, G - 4); ctx.stroke();
  }

  drawObject(ctx, o) {
    switch (o.type) {
      case 'glowFlower': this.drawGlowFlower(ctx, o); break;
      case 'pine': this.drawPine(ctx, o); break;
      case 'wall': if (o.id === 'boulder') this.drawBoulder(ctx, o); else this.drawCliff(ctx, o); break;
      case 'updraft': this.drawUpdraft(ctx, o); break;
      case 'observatory': this.drawObservatory(ctx, o); break;
      case 'meadow': this.drawMeadow(ctx, o); break;
      case 'spring': this.drawSpring(ctx, o); break;
      case 'ledge': this.drawIceLedge(ctx, o); break;
      default: this.drawCommon(ctx, o);
    }
  }

  drawGlowFlower(ctx, o) {
    const p = 0.6 + Math.sin(this.t * 3 + o.x) * 0.4;
    ctx.fillStyle = `rgba(150,240,255,${0.18 * p})`; ell(ctx, o.x, G - 16, 26, 26); ctx.fill();
    ctx.strokeStyle = '#5DBB9A'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(o.x, G - 4); ctx.lineTo(o.x, G - 18); ctx.stroke();
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 + this.t * 0.4; ctx.fillStyle = '#A8F0FF'; ell(ctx, o.x + Math.cos(a) * 5, G - 20 + Math.sin(a) * 5, 4, 4); ctx.fill(); }
    ctx.fillStyle = '#fff'; ell(ctx, o.x, G - 20, 2.5, 2.5); ctx.fill();
  }

  drawPine(ctx, o) {
    const x = o.x, hgt = o.h || 240;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, x - 10, G - 50, 20, 50, 4); ctx.fillStyle = '#6B5B4A'; ctx.fill(); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const top = G - 40 - hgt + i * hgt * 0.22, hw = 30 + i * 22;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + hw, top + hgt * 0.34); ctx.lineTo(x - hw, top + hgt * 0.34); ctx.closePath();
      ctx.fillStyle = '#3E6B6A'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#EEF1FF'; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + hw * 0.4, top + hgt * 0.14); ctx.lineTo(x - hw * 0.4, top + hgt * 0.14); ctx.closePath(); ctx.fill();
    }
  }

  drawCliff(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x, o.y, o.w, G - o.y + 4, [14, 14, 0, 0]); ctx.fillStyle = '#5E5890'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#EEF1FF'; rr(ctx, o.x - 4, o.y - 6, o.w + 8, 16, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(30,25,70,.35)';
    for (let y = o.y + 30; y < G - 10; y += 34) for (let x = o.x + 30; x < o.x + o.w - 20; x += 70) { ell(ctx, x + (y % 68 ? 20 : 0), y, 16, 9); ctx.fill(); }
    if (o.climb) {
      // rocky hand-holds on both sides (cats can climb!)
      for (const side of [o.x + 6, o.x + o.w - 6]) for (let y = o.y + 26; y < G - 6; y += 28) { ell(ctx, side, y, 6, 4); ctx.fillStyle = '#8F89C4'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
      if (this.scene.player.isCat && Math.abs(this.scene.player.x - o.x) < 160 && this.scene.player.y > o.y + 20) text(ctx, '🐾 hold ▲ to climb', o.x - 10, o.y - 30, { size: 14, color: '#FFF3A6', width: 4 });
    }
  }

  drawUpdraft(ctx, o) {
    const top = o.top || 140;
    ctx.fillStyle = 'rgba(255,200,150,.10)'; rr(ctx, o.x, top, o.w, G - top, 20); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,180,.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const y = G - ((this.t * 120 + i * 100) % (G - top));
      ctx.beginPath(); ctx.arc(o.x + o.w / 2, y, 14, 0.2, Math.PI * 1.5); ctx.stroke();
    }
    const p = this.scene.player;
    if (!p.isCat && Math.abs(p.x - (o.x + o.w / 2)) < 160) text(ctx, '🪶 jump + hold ▲ to ride the warm air', o.x + o.w / 2, top - 16, { size: 14, color: '#FFE3C2', width: 4 });
  }

  drawBoulder(ctx, o) {
    if (o.liftT != null && o.liftT > 1.6) return;
    const lift = o.liftT != null ? Math.pow(o.liftT, 2) * 260 : 0;
    const cx = o.x + o.w / 2, cy = G - (G - o.y) / 2 - lift, r = (G - o.y) / 2 + 6;
    ctx.save(); if (o.liftT != null) ctx.globalAlpha = Math.max(0, 1 - o.liftT / 1.6);
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ell(ctx, cx, cy, o.w / 2 + 10, r); ctx.fillStyle = '#8C86B8'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ell(ctx, cx - 20, cy - 30, 24, 14); ctx.fill();
    ctx.fillStyle = '#EEF1FF'; ell(ctx, cx, cy - r + 8, o.w / 2 - 8, 9); ctx.fill();
    ctx.restore();
    if (o.liftT == null && this.scene.tasks.current?.target === 'boulder') star(ctx, cx, cy - r - 20 - Math.sin(this.t * 4) * 6, 7, '#B79CFF', null, 4, 0.35);
  }

  drawObservatory(ctx, o) {
    const x = o.x;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, x - 90, G - 150, 180, 150, 6); ctx.fillStyle = '#C9C3EE'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, G - 150, 96, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#A9A2E0'; ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(x + 20, G - 200); ctx.rotate(-0.6);
    rr(ctx, -12, -70, 24, 90, 6); ctx.fillStyle = '#5A6B7A'; ctx.fill(); ctx.stroke(); ctx.restore();
    rr(ctx, x - 24, G - 70, 48, 70, [24, 24, 0, 0]); ctx.fillStyle = '#FFE680'; ctx.fill(); ctx.stroke();
    for (let i = 0; i < 3; i++) star(ctx, x - 50 + i * 50, G - 120, 6, '#FFF3A6', null, 5, 0.45);
  }

  drawMeadow(ctx, o) {
    for (let i = 0; i < 7; i++) {
      const x = o.x - 120 + i * 40;
      if (Math.sin(this.t * 3 + i * 1.7) > 0.2) star(ctx, x, G - 14 - (i % 2) * 8, 4, '#FFF3A6', null, 4, 0.35);
    }
    text(ctx, '✨ Star Meadow ✨', o.x, G - 140, { size: 16, color: '#FFF3A6', width: 4 });
  }

  drawSpring(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ell(ctx, o.x, G - 2, 40, 9); ctx.fillStyle = '#9ED8FF'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#EEF1FF'; for (const dx of [-36, 30]) { ell(ctx, o.x + dx, G - 6, 14, 10); ctx.fill(); ctx.stroke(); }
    text(ctx, '💧', o.x, G - 30, { size: 16, stroke: null });
  }

  drawIceLedge(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x, o.y, o.w, 18, 9); ctx.fillStyle = '#8F89C4'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#EEF1FF'; rr(ctx, o.x - 2, o.y - 4, o.w + 4, 9, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#BDE6FF';
    for (let x = o.x + 10; x < o.x + o.w - 6; x += 22) { ctx.beginPath(); ctx.moveTo(x, o.y + 18); ctx.lineTo(x + 4, o.y + 30); ctx.lineTo(x + 8, o.y + 18); ctx.closePath(); ctx.fill(); }
  }

  // The night: dark everywhere except around lights.
  drawOverlay(ctx, camX, w, h) {
    if (!this.dark) this.dark = document.createElement('canvas');
    const c = this.dark, S = 0.5, W = Math.ceil(w * S), H = Math.ceil(h * S);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const d = c.getContext('2d');
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, W, H);
    d.fillStyle = 'rgba(10,8,36,.66)'; d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a = 1) => {
      const sx = (x - camX) * S, sy = y * S, sr = r * S;
      if (sx < -sr || sx > W + sr) return;
      const g = d.createRadialGradient(sx, sy, sr * 0.15, sx, sy, sr);
      g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g; d.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    };
    const sc = this.scene, p = sc.player;
    const owl = Pets.perk === 'light';
    hole(p.x, p.y - 40, owl ? 300 : 190);
    if (sc.pet) hole(sc.pet.x, sc.pet.y - 20, owl ? 160 : 70, 0.8);
    if (sc.buddyActive) hole(sc.buddy.x, sc.buddy.y - 40, 90, 0.7);
    for (const o of this.objects) {
      if (o.type === 'lantern' && o.lit) hole(o.x, o.y - 85, 210);
      else if (o.type === 'lantern') hole(o.x, o.y - 85, 50, 0.6);
      else if (o.type === 'glowFlower') hole(o.x, G - 20, 70, 0.8);
      else if (o.type === 'observatory') hole(o.x, G - 60, 160, 0.8);
      else if (o.type === 'npc' && this.visible(o)) hole(o.x, o.y - 50, 90, 0.7);
      else if (o.type === 'note' && !o.taken) hole(o.x, o.y - 14, 40, 0.7);
    }
    for (const e of this.effects) if (e.type === 'portal') hole(e.x, e.y, 200);
    hole(camX + w * 0.8, 95, 120, 0.9);
    ctx.drawImage(c, 0, 0, w, h);
  }
}
