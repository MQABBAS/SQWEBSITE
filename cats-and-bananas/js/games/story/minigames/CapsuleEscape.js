import { CONFIG } from '../../../config.js';
import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text, star } from '../../../core/Renderer.js';
import { drawCharacter } from '../../../entities/Character.js';
import { Scientist } from '../../../entities/Scientist.js';
import { toast } from '../../../ui/Toast.js';

// Level 1 opening: wake up in the green capsule, grab the floating wrench,
// unscrew 20 bolts while Dr. Peel sleeps, then swipe to jump out.
// Level 5 reuses it (fewer bolts) to rescue other friends: opts.drawInside draws them.
export class CapsuleEscape {
  constructor(scene, task = null, opts = {}) {
    this.scene = scene;
    this.game = scene.game;
    this.opts = opts;
    this.fullscreen = true;
    this.hud = false;
    this.particles = scene.particles;
    this.state = 'wake';
    this.t = 0; this.stateT = 0;
    this.total = opts.bolts || CONFIG.BOLTS;
    const half = this.total / 2;
    this.bolts = Array.from({ length: this.total }, (_, i) => ({ side: i < half ? -1 : 1, idx: i % half, out: false, spin: 0, back: 0 }));
    this.sci = new Scientist();
    this.shake = 0; this.flash = 0;
    this.caughtCount = 0;
    this.layout();
    this.wrench = { x: this.cx + 40, y: this.top + 120, vx: 55, vy: -35, rot: 0, held: false, anim: 0, tx: 0, ty: 0 };
    this.fly = null;
    this.done = false;
  }

  layout() {
    const { w } = this.game.view;
    this.vw = w;
    this.cx = Math.max(190, Math.min(w * 0.36, w - 480));
    this.top = 100; this.bottom = 450; this.halfW = 100;
    this.sciX = Math.min(w - 120, this.cx + 380);
    this.floor = 470;
  }

  setState(s) { this.state = s; this.stateT = 0; }
  boltPos(b) {
    const half = this.total / 2;
    return { x: this.cx + b.side * (this.halfW + 18), y: this.top + 24 + b.idx * ((this.bottom - this.top - 48) / (half - 1)) };
  }
  get boltsLeft() { return this.bolts.filter(b => !b.out).length; }
  heroPos() { return { x: this.cx - 6, y: this.bottom - 60 + Math.sin(this.t * 1.6) * 6 }; }
  heroHand() { const h = this.heroPos(); return { x: h.x + 40, y: h.y - 50 }; }

  update(dt) {
    this.t += dt; this.stateT += dt;
    if (this.vw !== this.game.view.w) this.layout();
    this.sci.update(dt);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.flash = Math.max(0, this.flash - dt * 1.5);

    if (['wake', 'find', 'unscrew'].includes(this.state) && Math.random() < dt * 10) {
      this.particles.add({ type: 'bubble', x: this.cx + (Math.random() - 0.5) * this.halfW * 1.8, y: this.bottom - 10, vy: -40 - Math.random() * 50, wob: 20, size: 2 + Math.random() * 5, life: 3.5 });
    }

    for (const b of this.bolts) {
      if (b.spin > 0) { b.spin -= dt; if (b.spin <= 0) { b.spin = 0; b.out = true; this.onBoltOut(b); } }
      if (b.back > 0) b.back -= dt;
    }

    const W = this.wrench;
    if (!W.held) {
      W.x += W.vx * dt; W.y += W.vy * dt + Math.sin(this.t * 2) * 0.3; W.rot += dt * 0.8;
      if (W.x < this.cx - this.halfW + 30 || W.x > this.cx + this.halfW - 30) W.vx *= -1;
      if (W.y < this.top + 50 || W.y > this.bottom - 150) W.vy *= -1;
      if (Math.random() < dt * 1.5) this.particles.add({ type: 'sparkle', x: W.x + (Math.random() - 0.5) * 40, y: W.y + (Math.random() - 0.5) * 20, life: 0.6, size: 6, color: '#FFF3A6' });
    } else {
      const home = this.heroHand();
      if (W.anim > 0) {
        W.anim -= dt;
        W.x += (W.tx - W.x) * Math.min(1, dt * 18); W.y += (W.ty - W.y) * Math.min(1, dt * 18);
        W.rot = Math.sin(W.anim * 40) * 0.9;
      } else {
        W.x += (home.x - W.x) * Math.min(1, dt * 8); W.y += (home.y - W.y) * Math.min(1, dt * 8);
        W.rot = -0.6 + Math.sin(this.t * 3) * 0.1;
      }
    }

    switch (this.state) {
      case 'wake':
        if (this.stateT > 2.6) this.setState('find');
        break;
      case 'find':
        for (const tp of Input.taps) {
          if (Math.hypot(tp.x - W.x, tp.y - W.y) < 55) {
            W.held = true; Audio.sfx('pop');
            this.particles.burst(W.x, W.y, 12, { type: 'sparkle', color: '#FFF3A6', speed: 140, life: 0.6, size: 7 });
            toast('🔧 Got the wrench! Now tap the bolts.', 'good');
            this.setState('unscrew');
            break;
          }
          this.particles.add({ type: 'bubble', x: tp.x, y: tp.y, vy: -30, size: 8, life: 0.6 });
        }
        break;
      case 'unscrew':
        for (const tp of Input.taps) {
          let best = null, bd = 34;
          for (const b of this.bolts) {
            if (b.out || b.spin > 0) continue;
            const p = this.boltPos(b);
            const d = Math.hypot(tp.x - p.x, tp.y - p.y);
            if (d < bd) { bd = d; best = b; }
          }
          if (best) this.hitBolt(best);
        }
        break;
      case 'open':
        if (this.stateT > 1.1) this.setState('swipe');
        break;
      case 'swipe': {
        const h = this.heroPos();
        const s = Input.swipes[0], tp = Input.taps[0];
        let dir = null;
        if (s) dir = { x: s.dx, y: s.dy };
        else if (tp && this.stateT > 0.3) dir = { x: tp.x - h.x, y: tp.y - h.y };
        else if (Input.dir.right || Input.dir.up) dir = { x: 1, y: -1 };
        else if (Input.dir.left) dir = { x: -1, y: -1 };
        if (dir) this.launch(dir);
        break;
      }
      case 'jump': {
        const f = this.fly;
        f.vy += 1400 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.y > this.floor) { f.y = this.floor; f.vy = 0; f.vx *= 0.9; }
        if (this.stateT > 1.4 && !this.done) { this.done = true; (this.opts.onDone || (() => this.scene.finishCapsule()))(); }
        break;
      }
    }
  }

  hitBolt(b) {
    const W = this.wrench;
    const p = this.boltPos(b);
    W.tx = p.x - b.side * 26; W.ty = p.y; W.anim = 0.3;
    if (this.sci.looking) { this.caught(); return; }
    b.spin = 0.32;
    Audio.sfx('clank');
  }

  onBoltOut(b) {
    const p = this.boltPos(b);
    Audio.sfx('pop');
    this.particles.add({ type: 'dot', x: p.x, y: p.y, vx: b.side * 120, vy: -160, g: 700, life: 0.8, size: 6, color: '#9AA5B1' });
    this.particles.burst(p.x, p.y, 5, { type: 'sparkle', color: '#FFF3A6', speed: 90, life: 0.4, size: 5 });
    if (this.boltsLeft === 0) {
      this.setState('open');
      Audio.sfx('bigpop');
      this.shake = 1;
      this.particles.burst(this.cx, (this.top + this.bottom) / 2, 50, { type: 'bubble', speed: 380, life: 1.4, size: 7, g: 120 });
      this.particles.burst(this.cx, this.bottom - 40, 40, { color: 'rgba(124,232,163,.9)', speed: 320, up: 150, g: 700, life: 1.2, size: 6 });
      toast('💥 POP! The capsule is open!', 'gold');
    }
  }

  caught() {
    const outs = this.bolts.filter(b => b.out);
    const pen = Math.min(CONFIG.CAUGHT_PENALTY, Math.ceil(this.total / 4));
    for (const b of outs.slice(-pen)) { b.out = false; b.back = 0.5; }
    this.bolts.filter(b => b.spin > 0).forEach(b => { b.spin = 0; });
    this.sci.mumble = 2.2;
    this.flash = 1; this.shake = 0.5;
    this.caughtCount++;
    Audio.sfx('oops');
    toast(`👀 Dr. Peel saw you! ${pen} bolt${pen > 1 ? 's' : ''} went back in.`, 'bad');
  }

  launch(dir) {
    const len = Math.hypot(dir.x, dir.y) || 1;
    const nx = dir.x / len, ny = dir.y / len;
    const h = this.heroPos();
    this.fly = { x: h.x, y: h.y, vx: nx * 420 + (nx >= 0 ? 120 : -120), vy: Math.min(-520, ny * 600 - 300), facing: nx >= 0 ? 1 : -1 };
    Audio.sfx('jump');
    Audio.sfx(this.opts.sound || (Save.data.hero.type === 'chicken' ? 'bawk' : 'meow'));
    this.particles.burst(h.x, h.y, 20, { color: 'rgba(124,232,163,.9)', speed: 260, up: 100, g: 600, life: 0.9, size: 5 });
    this.setState('jump');
  }

  // ---------- drawing ----------
  draw(ctx) {
    const { w, h } = this.game.view;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    ctx.save();
    if (this.shake && !reduce) ctx.translate((Math.random() - 0.5) * this.shake * 12, (Math.random() - 0.5) * this.shake * 12);
    this.drawLab(ctx, w, h);
    this.drawCapsule(ctx);
    this.sci.draw(ctx, this.sciX, this.floor);
    ctx.restore();
    this.drawUI(ctx, w, h);
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,90,110,${this.flash * 0.25})`; ctx.fillRect(0, 0, w, h); }
  }

  drawLab(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2F6F73'); g.addColorStop(1, '#3E8C8A');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, w + 40, h + 40);
    ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.floor); ctx.stroke(); }
    for (let y = 0; y < this.floor; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // shelves with beakers
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    const shelfX = Math.max(10, this.cx - 180);
    for (const sy of [170, 290]) {
      if (shelfX + 120 > this.cx - this.halfW - 40) break;
      rr(ctx, shelfX - 70, sy, 150, 10, 4); ctx.fillStyle = '#C98B55'; ctx.fill(); ctx.stroke();
      ['#FF8FB1', '#7CE8A3', '#B79CFF', '#FFE066'].forEach((c, i) => {
        const bx = shelfX - 58 + i * 34;
        rr(ctx, bx, sy - 30, 22, 30, [4, 4, 8, 8]); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(); ctx.stroke();
        rr(ctx, bx + 3, sy - 16, 16, 14, 5); ctx.fillStyle = c; ctx.fill();
      });
    }
    // window to the outside (freedom!)
    const wx = this.sciX - 40;
    rr(ctx, wx, 70, 120, 90, 12); ctx.fillStyle = '#9ED8FF'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7FD17A'; ctx.fillRect(wx + 3, 130, 114, 27);
    ctx.beginPath(); ctx.moveTo(wx + 60, 70); ctx.lineTo(wx + 60, 160); ctx.moveTo(wx, 115); ctx.lineTo(wx + 120, 115); ctx.stroke();
    // clock
    ell(ctx, wx + 170, 110, 24, 24); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx + 170, 110); ctx.lineTo(wx + 170 + Math.cos(this.t) * 14, 110 + Math.sin(this.t) * 14); ctx.moveTo(wx + 170, 110); ctx.lineTo(wx + 170, 98); ctx.stroke();
    // floor
    ctx.fillStyle = '#CFE7E3'; ctx.fillRect(-20, this.floor, w + 40, h - this.floor + 20);
    ctx.strokeStyle = 'rgba(74,59,42,.15)';
    for (let x = 0; x < w; x += 50) { ctx.beginPath(); ctx.moveTo(x, this.floor); ctx.lineTo(x - 30, h); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-20, this.floor); ctx.lineTo(w + 20, this.floor); ctx.stroke();
    // pipes
    ctx.lineWidth = 14; ctx.strokeStyle = '#7F959F';
    ctx.beginPath(); ctx.moveTo(this.cx - 40, this.top - 30); ctx.lineTo(this.cx - 40, -10); ctx.moveTo(this.cx + 40, this.top - 30); ctx.lineTo(this.cx + 40, 30); ctx.lineTo(w + 20, 30); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  }

  drawCapsule(ctx) {
    const { cx, top, bottom, halfW } = this;
    const opened = ['open', 'swipe', 'jump'].includes(this.state);
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;

    // glow
    if (!opened) { ctx.fillStyle = 'rgba(124,232,163,.18)'; ell(ctx, cx, (top + bottom) / 2, halfW + 60, (bottom - top) / 2 + 40); ctx.fill(); }

    // back of the glass
    rr(ctx, cx - halfW, top, halfW * 2, bottom - top, 40); ctx.fillStyle = opened ? 'rgba(200,240,230,.15)' : 'rgba(30,80,70,.35)'; ctx.fill();

    // hero (inside, or flying out)
    const sleeping = this.state === 'wake' && this.stateT < 1.6;
    const hero = Save.data.hero;
    const inside = this.opts.drawInside;
    if (this.state === 'jump') {
      const f = this.fly;
      if (inside) inside(ctx, f.x, f.y, this.t, { facing: f.facing, sleeping: false });
      else drawCharacter(ctx, hero, { x: f.x, y: f.y, scale: 1.3, facing: f.facing, anim: f.vy < 0 ? 'jump' : 'fall', t: this.t, cos: Save.data.cosmetics.equipped });
    } else {
      const p = this.heroPos();
      if (inside) inside(ctx, p.x, p.y, this.t, { facing: 1, sleeping });
      else drawCharacter(ctx, hero, { x: p.x, y: p.y, scale: 1.3, facing: 1, anim: 'idle', t: this.t, sleeping, shadow: false, cos: Save.data.cosmetics.equipped });
      if (this.state === 'wake' && this.stateT > 1.6) text(ctx, '?!', p.x + 40, p.y - 130, { size: 30, color: '#FFE066' });
    }

    if (!this.wrench.held) this.drawWrench(ctx);

    // green liquid + glass
    if (!opened) {
      ctx.save();
      rr(ctx, cx - halfW, top, halfW * 2, bottom - top, 40); ctx.clip();
      const g = ctx.createLinearGradient(0, top, 0, bottom);
      g.addColorStop(0, 'rgba(160,255,200,.35)'); g.addColorStop(1, 'rgba(60,200,120,.55)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(cx - halfW, top + 30);
      for (let x = -halfW; x <= halfW; x += 10) ctx.lineTo(cx + x, top + 26 + Math.sin(x * 0.08 + this.t * 3) * 4);
      ctx.lineTo(cx + halfW, bottom); ctx.lineTo(cx - halfW, bottom); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)';
      rr(ctx, cx - halfW + 16, top + 40, 14, bottom - top - 90, 7); ctx.fill();
      rr(ctx, cx - halfW + 38, top + 60, 6, bottom - top - 160, 3); ctx.fill();
      ctx.restore();
      rr(ctx, cx - halfW, top, halfW * 2, bottom - top, 40); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(220,255,240,.9)'; ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    } else {
      ctx.fillStyle = 'rgba(124,232,163,.6)';
      ell(ctx, cx, this.floor + 6, halfW + 40 + Math.min(1, this.stateT) * 80, 12); ctx.fill();
    }

    // frame
    rr(ctx, cx - halfW - 34, bottom, halfW * 2 + 68, 24, 8); ctx.fillStyle = '#8FA3AD'; ctx.fill(); ctx.stroke();
    rr(ctx, cx - halfW - 34, top - 30, halfW * 2 + 68, 30, 10); ctx.fillStyle = '#8FA3AD'; ctx.fill(); ctx.stroke();
    ell(ctx, cx, top - 15, 9, 9); ctx.fillStyle = opened ? '#FF6B6B' : '#7CE8A3'; ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) {
      rr(ctx, cx + s * (halfW + 18) - 12, top - 2, 24, bottom - top + 4, 8); ctx.fillStyle = '#A9BAC2'; ctx.fill(); ctx.stroke();
    }

    // bolts
    for (const b of this.bolts) {
      if (b.out) continue;
      const p = this.boltPos(b);
      const pop = b.back > 0 ? 1 + b.back : 1;
      const out = b.spin > 0 ? (0.32 - b.spin) * 40 : 0;
      ctx.save(); ctx.translate(p.x + b.side * out, p.y); ctx.scale(pop, pop);
      ctx.rotate(b.spin > 0 ? -this.t * 30 : b.idx);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); }
      ctx.closePath(); ctx.fillStyle = b.back > 0 ? '#FF8FA3' : '#D7DEE3'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke();
      ctx.restore();
    }
    if (this.state === 'unscrew' && this.sci.state === 'sleep') {
      const next = this.bolts.find(b => !b.out && b.spin <= 0);
      if (next) { const p = this.boltPos(next); ctx.strokeStyle = `rgba(255,243,166,${0.5 + Math.sin(this.t * 6) * 0.4})`; ctx.lineWidth = 3; ell(ctx, p.x, p.y, 17, 17); ctx.stroke(); }
    }

    if (this.wrench.held && this.state !== 'jump') this.drawWrench(ctx);
  }

  drawWrench(ctx) {
    const W = this.wrench;
    ctx.save(); ctx.translate(W.x, W.y); ctx.rotate(W.rot);
    ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
    rr(ctx, -5, -6, 44, 12, 6); ctx.fillStyle = '#C7D2D9'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-10, 0, 13, 0.55, Math.PI * 2 - 0.55); ctx.lineTo(-2, -4); ctx.lineTo(-2, 4); ctx.closePath();
    ctx.fillStyle = '#C7D2D9'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF8FB1'; rr(ctx, 18, -6, 22, 12, 6); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (!W.held && this.state === 'find') {
      ctx.strokeStyle = `rgba(255,243,166,${0.5 + Math.sin(this.t * 5) * 0.4})`; ctx.lineWidth = 3;
      ell(ctx, W.x + 12, W.y, 40, 24); ctx.stroke();
    }
  }

  drawUI(ctx, w, h) {
    const hint = {
      wake: this.opts.wakeText || '…where am I?',
      find: '🔧 Tap the floating wrench!',
      unscrew: '🔩 Tap the bolts while Dr. Peel sleeps!',
      open: '💥 POP!',
      swipe: this.opts.swipeText || '👆 Swipe the way you want to jump out!',
      jump: 'Wheee!',
    }[this.state];
    const bw = Math.min(560, w - 40);
    rr(ctx, w / 2 - bw / 2, 14, bw, 46, 18); ctx.fillStyle = 'rgba(255,246,229,.95)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    text(ctx, hint, w / 2, 38, { size: 22, color: OUT, stroke: null });

    if (this.state === 'unscrew' || this.state === 'find') {
      rr(ctx, 16, 72, 170, 38, 16); ctx.fillStyle = 'rgba(255,246,229,.95)'; ctx.fill(); ctx.stroke();
      text(ctx, `🔩 ${this.boltsLeft} / ${this.total} left`, 101, 92, { size: 19, color: OUT, stroke: null });

      const st = this.sci.state;
      const chip = { sleep: ['#B8F5CC', `😴 Sleeping… ${Math.ceil(this.sci.timeToLook)}s`], warn: ['#FFE680', '⚠️ Waking up! STOP!'], look: ['#FF9DB0', '👀 LOOKING! Freeze!'] }[st];
      const cw = 230;
      rr(ctx, w - cw - 16, 72, cw, 38, 16); ctx.fillStyle = chip[0]; ctx.fill(); ctx.stroke();
      text(ctx, chip[1], w - cw / 2 - 16, 92, { size: 18, color: OUT, stroke: null });
    }

    if (this.state === 'swipe') {
      const p = this.heroPos();
      const k = (this.t * 0.9) % 1;
      const hx = p.x + 20 + k * 160, hy = p.y - 60 - k * 120;
      ctx.globalAlpha = 1 - k * 0.6;
      ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 6; ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.moveTo(p.x + 20, p.y - 60); ctx.lineTo(hx, hy); ctx.stroke(); ctx.setLineDash([]);
      text(ctx, '👆', hx, hy, { size: 44, stroke: null });
      ctx.globalAlpha = 1;
      star(ctx, p.x + 190, p.y - 190, 10, '#FFE066');
    }
  }
}
