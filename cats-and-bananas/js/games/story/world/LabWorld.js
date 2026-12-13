import { Audio } from '../../../core/Audio.js';
import { OUTLINE as OUT, rng, ell, rr, text, star, cloud } from '../../../core/Renderer.js';
import { Scientist } from '../../../entities/Scientist.js';
import { drawBunny, drawPuppy, drawFishBowl } from '../../../entities/Critters.js';
import { Pets } from '../../../systems/PetSystem.js';
import { toast } from '../../../ui/Toast.js';
import { RECIPE } from '../minigames/CureMaker.js';
import { BaseWorld, G } from './BaseWorld.js';

// Level 5: Home Sweet Lab. Sneak past snoozing Dr. Peel (hide behind plants
// and crates when he looks), free your friends, then brew a cure for Pip.
const INSIDE = 700;

export class LabWorld extends BaseWorld {
  constructor(scene, level) {
    super(scene, level);
    this.sci = new Scientist();
    this.desk = this.find('desk');
    this.peel = this.find('peel');
    if (this.peel) this.peel.hiddenNow = true;
    for (const id of ['bunny', 'fish']) { const n = this.find(id); if (n) n.hiddenNow = true; }
    this.caughtCool = 0;
    this.warned = false;
    const r = rng(55);
    this.clouds = Array.from({ length: 5 }, (_, i) => ({ x: i * 260 + r() * 60, y: 50 + r() * 80, s: 0.7 + r() * 0.5 }));
    this.bubbles = 0;
  }

  get stealthOn() {
    const t = this.scene.tasks.current;
    return !!t && (this.level.stealthTasks || []).includes(t.id) && !this.scene.tasks.busy && !this.scene.mini?.fullscreen;
  }

  hidden(p) {
    if (p.still < 0.12 && p.state !== 'crouch') return false;
    return this.objects.some(o => o.type === 'cover' && Math.abs(p.x - o.x) < o.w / 2 - 4);
  }

  onTaskEnd(t) {
    if (t.id === 'talkPeel' && this.peel) { this.peel.hiddenNow = false; this.peel.cheer = true; this.desk.empty = true; }
    if (t.id === 'pip') { const pip = this.find('pip'); if (pip) pip.cured = true; this.scene.particles.confetti(pip.x, pip.y - 60, 60); }
  }

  update(dt) {
    super.update(dt);
    const sc = this.scene, p = sc.player;
    if (!this.desk?.empty) this.sci.update(dt);
    if (this.caughtCool > 0) this.caughtCool -= dt;
    // Bean barks a warning before Dr. Peel looks
    if (Pets.perk === 'warn' && this.sci.state === 'sleep' && this.sci.timeToLook < 1.8 && !this.warned && this.stealthOn) {
      this.warned = true; Audio.sfx('bark'); sc.pet?.say('Woof! He\'s waking!', 1.8);
    }
    if (this.sci.state !== 'sleep') this.warned = false;
    if (this.stealthOn && this.sci.looking && this.caughtCool <= 0 && p.x > INSIDE + 60 && p.x < this.desk.x - 90 && !this.hidden(p)) this.caught(p);
    if (Math.random() < dt * 4) {
      for (const c of this.objects) if (c.type === 'capsule' && !c.freed && Math.random() < 0.3) sc.particles.add({ type: 'bubble', x: c.x + (Math.random() - 0.5) * 40, y: G - 30, vy: -40, wob: 10, size: 2 + Math.random() * 3, life: 2.4 });
    }
    const pot = this.find('cauldron');
    if (pot && Math.random() < dt * 6) sc.particles.add({ type: 'bubble', x: pot.x + (Math.random() - 0.5) * 50, y: G - 70, vy: -50, wob: 12, size: 3 + Math.random() * 4, life: 1.2 });
  }

  caught(p) {
    this.caughtCool = 3;
    Audio.sfx('oops');
    toast('👀 Dr. Peel: "Hmm? A kitty-banana? …must be dreaming." Back to the last hiding spot!', 'bad');
    this.sci.mumble = 2.2;
    const covers = this.objects.filter(o => o.type === 'cover' && o.x < p.x - 20).sort((a, b) => b.x - a.x);
    const back = covers[0] ? covers[0].x : INSIDE + 20;
    this.scene.fadeTo(() => this.scene.teleport(back));
  }

  drawBackground(ctx, camX, w, h) {
    // outside sky (left part) blends into the lab's inside wall
    const g = ctx.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#8FD0FF'); g.addColorStop(1, '#FFE3B8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (const c of this.clouds) cloud(ctx, ((c.x - camX * 0.06 + this.t * 6) % (w + 400) + w + 400) % (w + 400) - 200, c.y, c.s, 0.9);
    const ix = INSIDE - camX;
    if (ix < w) {
      ctx.fillStyle = '#CFE7E3'; ctx.fillRect(Math.max(0, ix), 0, w, G);
      ctx.strokeStyle = 'rgba(74,59,42,.08)'; ctx.lineWidth = 2;
      const off = ((-camX) % 60 + 60) % 60;
      for (let x = Math.max(0, ix) + off; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, G); ctx.stroke(); }
      for (let y = 30; y < G; y += 60) { ctx.beginPath(); ctx.moveTo(Math.max(0, ix), y); ctx.lineTo(w, y); ctx.stroke(); }
      // windows + pipes (parallax 1 so they line up with the floor)
      for (let x = INSIDE + 200; x < this.worldW; x += 500) {
        const sx = x - camX; if (sx < -160 || sx > w + 20) continue;
        rr(ctx, sx, 90, 130, 90, 12); ctx.fillStyle = '#9ED8FF'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
        ctx.fillStyle = '#7FD17A'; ctx.fillRect(sx + 3, 150, 124, 27);
        ctx.beginPath(); ctx.moveTo(sx + 65, 90); ctx.lineTo(sx + 65, 180); ctx.moveTo(sx, 135); ctx.lineTo(sx + 130, 135); ctx.stroke();
      }
      ctx.strokeStyle = '#7F959F'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(Math.max(0, ix), 50); ctx.lineTo(w, 50); ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    }
  }

  drawGround(ctx, camX, w) {
    const x1 = camX + w + 20;
    // outside grass
    if (camX < INSIDE) {
      ctx.fillStyle = '#7CC86E'; ctx.fillRect(camX - 10, G, INSIDE - camX + 10, 100);
      ctx.fillStyle = '#EBCFA5'; ctx.fillRect(camX - 10, G, INSIDE - camX + 10, 16);
    }
    if (x1 > INSIDE) {
      const x0 = Math.max(INSIDE, camX - 10);
      ctx.fillStyle = '#E3EEF0'; ctx.fillRect(x0, G, x1 - x0, 100);
      ctx.strokeStyle = 'rgba(74,59,42,.15)'; ctx.lineWidth = 2;
      for (let x = Math.floor(x0 / 50) * 50; x < x1; x += 50) { ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x - 30, G + 90); ctx.stroke(); }
    }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(camX - 10, G); ctx.lineTo(x1, G); ctx.stroke();
  }

  drawObject(ctx, o) {
    switch (o.type) {
      case 'labFront': this.drawFront_(ctx, o); break;
      case 'capsule': this.drawCapsule(ctx, o); break;
      case 'desk': this.drawDesk(ctx, o); break;
      case 'cauldron': this.drawCauldron(ctx, o); break;
      case 'bed': this.drawPipBed(ctx, o); break;
      case 'shelf': this.drawShelf(ctx, o); break;
      case 'banner': if (this.visible(o)) this.drawBanner(ctx, o); break;
      case 'cover': break; // drawn in front of the hero
      case 'cooler': {
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        rr(ctx, o.x - 20, G - 70, 40, 70, 6); ctx.fillStyle = '#E9F6FF'; ctx.fill(); ctx.stroke();
        rr(ctx, o.x - 16, G - 118, 32, 48, 12); ctx.fillStyle = 'rgba(120,200,255,.7)'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.6)'; rr(ctx, o.x - 10, G - 110, 6, 30, 3); ctx.fill();
        text(ctx, '💧', o.x, G - 134, { size: 16, stroke: null });
        break;
      }
      default: this.drawCommon(ctx, o);
    }
  }

  drawFront(ctx, camX, w) {
    for (const o of this.objects) if (o.type === 'cover' && o.x > camX - 100 && o.x < camX + w + 100) this.drawCover(ctx, o);
  }

  drawOverlay(ctx, camX, w) {
    if (!this.stealthOn || this.desk.empty) return;
    const st = this.sci.state;
    const chip = { sleep: ['#B8F5CC', `😴 Dr. Peel naps… ${Math.ceil(this.sci.timeToLook)}s`], warn: ['#FFE680', '⚠️ Waking up! HIDE!'], look: ['#FF9DB0', '👀 LOOKING! Stay hidden!'] }[st];
    const cw = 250;
    rr(ctx, w - cw - 16, 70, cw, 36, 16); ctx.fillStyle = chip[0]; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    text(ctx, chip[1], w - cw / 2 - 16, 89, { size: 17, color: OUT, stroke: null });
    const p = this.scene.player;
    if (this.hidden(p) && p.x > INSIDE) text(ctx, '🌿 Hidden!', p.x - camX, p.y - 120, { size: 16, color: '#B8F5CC', width: 4 });
    if (st === 'look') { ctx.fillStyle = 'rgba(255,90,110,.07)'; ctx.fillRect(0, 0, w, 540); }
  }

  drawFront_(ctx, o) {
    const x = o.x;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, x, G - 300, 60, 300, [10, 0, 0, 0]); ctx.fillStyle = '#5FB7B0'; ctx.fill(); ctx.stroke();
    rr(ctx, x - 140, G - 330, 210, 40, 12); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke();
    text(ctx, 'BANATECH LABS 🍌', x - 35, G - 310, { size: 18, color: OUT, stroke: null });
    rr(ctx, x - 40, G - 110, 80, 110, [12, 12, 0, 0]); ctx.fillStyle = '#2B3A3F'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(124,232,163,.5)'; ell(ctx, x, G + 4, 60, 7); ctx.fill();
  }

  drawCover(ctx, o) {
    const x = o.x;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    if (o.kind === 'plant') {
      rr(ctx, x - 26, G - 40, 52, 40, [4, 4, 12, 12]); ctx.fillStyle = '#E07A5F'; ctx.fill(); ctx.stroke();
      for (const [dx, dy, r, rot] of [[-30, -90, 26, -0.5], [28, -96, 26, 0.5], [0, -126, 28, 0], [-18, -60, 22, -0.8], [20, -62, 22, 0.8]]) {
        ell(ctx, x + dx, G + dy, r * 0.65, r, rot); ctx.fillStyle = '#4FA24F'; ctx.fill(); ctx.stroke();
      }
    } else if (o.kind === 'cabinet') {
      rr(ctx, x - o.w / 2, G - 120, o.w, 120, 8); ctx.fillStyle = '#B9C6D3'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, G - 116); ctx.lineTo(x, G - 4); ctx.stroke();
      for (const dx of [-8, 8]) { ell(ctx, x + dx, G - 60, 3, 3); ctx.fillStyle = OUT; ctx.fill(); }
    } else {
      for (const [dx, dy, s] of [[-o.w / 4, 0, o.w / 2], [o.w / 4, 0, o.w / 2], [0, -o.w / 2, o.w / 2]]) {
        rr(ctx, x + dx - s / 2, G - s + dy, s, s, 5); ctx.fillStyle = '#D9A066'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + dx - s / 2 + 5, G - s + dy + 5); ctx.lineTo(x + dx + s / 2 - 5, G + dy - 5); ctx.stroke();
      }
    }
  }

  drawCapsule(ctx, o) {
    const x = o.x, top = G - 190;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    if (!o.freed) { ctx.fillStyle = 'rgba(124,232,163,.18)'; ell(ctx, x, G - 95, 70, 110); ctx.fill(); }
    rr(ctx, x - 44, top, 88, 170, 30); ctx.fillStyle = o.freed ? 'rgba(220,240,235,.3)' : 'rgba(60,200,120,.45)'; ctx.fill();
    if (!o.freed) {
      const bob = Math.sin(this.t * 1.6 + x) * 5;
      if (o.friend === 'bunny') drawBunny(ctx, x, G - 40 + bob, this.t, { scale: 1.2 });
      if (o.friend === 'bean') drawPuppy(ctx, x, G - 40 + bob, this.t, { scale: 1.3 });
      if (o.friend === 'fish') drawFishBowl(ctx, x, G - 40 + bob, this.t, { scale: 1.2, bowl: false });
      ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, x - 34, top + 20, 10, 120, 5); ctx.fill();
      rr(ctx, x - 44, top, 88, 170, 30); ctx.strokeStyle = 'rgba(220,255,240,.9)'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    } else {
      ctx.strokeStyle = 'rgba(220,255,240,.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 44, top + 40); ctx.lineTo(x - 20, top + 70); ctx.lineTo(x - 30, top + 100); ctx.stroke();
      ctx.strokeStyle = OUT;
    }
    rr(ctx, x - 60, G - 22, 120, 22, 8); ctx.fillStyle = '#8FA3AD'; ctx.fill(); ctx.stroke();
    rr(ctx, x - 60, top - 22, 120, 24, 8); ctx.fill(); ctx.stroke();
    ell(ctx, x, top - 10, 7, 7); ctx.fillStyle = o.freed ? '#7CE8A3' : '#FF6B6B'; ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ell(ctx, x + s * 50, top + 30 + i * 50, 5, 5); ctx.fillStyle = o.freed ? 'rgba(0,0,0,0)' : '#D7DEE3'; ctx.fill(); if (!o.freed) ctx.stroke(); }
  }

  drawDesk(ctx, o) {
    if (o.empty) {
      const deskTop = G - 95;
      ctx.lineWidth = 3; ctx.strokeStyle = OUT;
      rr(ctx, o.x + 30, deskTop - 40, 14, 110, 6); ctx.fillStyle = '#6B5BD6'; ctx.fill(); ctx.stroke();
      rr(ctx, o.x - 90, deskTop, 175, 14, 6); ctx.fillStyle = '#C98B55'; ctx.fill(); ctx.stroke();
      rr(ctx, o.x - 80, deskTop + 14, 14, 81, 4); ctx.fill(); ctx.stroke();
      rr(ctx, o.x + 60, deskTop + 14, 14, 81, 4); ctx.fill(); ctx.stroke();
      return;
    }
    this.sci.draw(ctx, o.x, G);
    text(ctx, 'Dr. Peel', o.x, G - 210, { size: 15, width: 4 });
  }

  drawCauldron(ctx, o) {
    const step = o.step || 0;
    const col = step ? RECIPE[step - 1].color : '#8FA3AD';
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    for (const dx of [-40, 40]) { rr(ctx, o.x + dx - 4, G - 30, 8, 30, 3); ctx.fillStyle = '#5A6B7A'; ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = `rgba(255,160,80,${0.5 + Math.sin(this.t * 8) * 0.2})`; ell(ctx, o.x, G - 14, 30, 10); ctx.fill();
    ell(ctx, o.x, G - 60, 60, 46); ctx.fillStyle = '#4A4F63'; ctx.fill(); ctx.stroke();
    ell(ctx, o.x, G - 96, 56, 14); ctx.fillStyle = '#3B3F52'; ctx.fill(); ctx.stroke();
    ell(ctx, o.x, G - 96, 48, 10); ctx.fillStyle = col; ctx.fill();
    if (o.brewed) for (let i = 0; i < 3; i++) star(ctx, o.x - 20 + i * 20, G - 120 - Math.sin(this.t * 4 + i) * 8, 6, '#FFF3A6', null, 4, 0.35);
    text(ctx, '🧪 Cure Pot', o.x, G - 140, { size: 14, width: 4 });
  }

  drawPipBed(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ell(ctx, o.x, G - 10, 46, 14); ctx.fillStyle = '#C98B55'; ctx.fill(); ctx.stroke();
    ell(ctx, o.x, G - 16, 38, 9); ctx.fillStyle = '#FFB3C7'; ctx.fill();
  }

  drawShelf(ctx, o) {
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    rr(ctx, o.x, o.y, o.w, 12, 4); ctx.fillStyle = '#C98B55'; ctx.fill(); ctx.stroke();
    ['#FF8FB1', '#7CE8A3', '#B79CFF', '#FFE066'].forEach((c, i) => {
      if (o.x + 14 + i * 32 > o.x + o.w - 20) return;
      const bx = o.x + 14 + i * 32;
      rr(ctx, bx, o.y - 30, 22, 30, [4, 4, 8, 8]); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(); ctx.stroke();
      rr(ctx, bx + 3, o.y - 16, 16, 14, 5); ctx.fillStyle = c; ctx.fill();
    });
  }

  drawBanner(ctx, o) {
    ctx.lineWidth = 2; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.moveTo(o.x - o.w / 2, 140); ctx.quadraticCurveTo(o.x, 180, o.x + o.w / 2, 140); ctx.stroke();
    const n = 9;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = o.x - o.w / 2 + k * o.w, y = 140 + Math.sin(k * Math.PI) * 30;
      ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x + 12, y); ctx.lineTo(x, y + 26); ctx.closePath();
      ctx.fillStyle = ['#FF8FB1', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'][i % 5]; ctx.fill(); ctx.stroke();
    }
    for (const [dx, c] of [[-o.w / 2 - 20, '#FF8FB1'], [o.w / 2 + 20, '#5BC0EB'], [-o.w / 2, '#FFE066']]) {
      const by = 200 + Math.sin(this.t * 2 + dx) * 8;
      ctx.beginPath(); ctx.moveTo(o.x + dx, by + 26); ctx.lineTo(o.x + dx, G - 60); ctx.stroke();
      ell(ctx, o.x + dx, by, 18, 24); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
    }
    text(ctx, o.label || '🎉 THANK YOU FRIENDS! 🎉', o.x, 120, { size: 20, color: '#FFE066', width: 5 });
  }
}

