import { OUTLINE as OUT, ell, rr, star, heart, text } from '../core/Renderer.js';
import { Audio } from '../core/Audio.js';
import { Follower, speech } from './Follower.js';
import { UNICORNS } from '../systems/Unicorns.js';

// 🦄 Draws a unicorn standing with its hooves at (x, y), facing right when facing = 1.
// anim: idle | walk | run | jump | graze.  Options add a magic glow, hearts, a rider gap…
export function drawUnicorn(ctx, x, y, t, def, { facing = 1, anim = 'idle', scale = 1, glow = 0, love = 0, shadow = true, blink = true, happy = false } = {}) {
  const d = def || UNICORNS.sparkle;
  ctx.save();
  ctx.translate(x, y);
  // soft magic glow behind
  const g0 = 0.25 + glow * 0.5 + Math.sin(t * 3) * 0.06;
  const grad = ctx.createRadialGradient(0, -70 * scale, 10, 0, -70 * scale, 110 * scale);
  grad.addColorStop(0, `rgba(255,240,255,${g0})`); grad.addColorStop(1, 'rgba(255,240,255,0)');
  ctx.fillStyle = grad; ell(ctx, 0, -70 * scale, 110 * scale, 110 * scale); ctx.fill();
  if (shadow) { ctx.fillStyle = 'rgba(40,20,0,.16)'; ell(ctx, 0, 0, 42 * scale, 6 * scale); ctx.fill(); }
  ctx.scale(scale * facing, scale);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;

  const moving = anim === 'walk' || anim === 'run';
  const ph = t * (anim === 'run' ? 16 : 9);
  const air = anim === 'jump';
  const bob = moving ? -Math.abs(Math.sin(ph)) * (anim === 'run' ? 6 : 3) : air ? -4 : Math.sin(t * 2) * 1.2;
  const graze = anim === 'graze' ? (Math.sin(t * 0.9) > 0.3 ? 1 : 0) : 0;
  ctx.translate(0, bob);

  // tail: rainbow strands that swish
  ctx.save(); ctx.translate(-36, -58);
  const sw = Math.sin(t * 3) * 0.25 + (moving ? Math.sin(ph) * 0.2 : 0);
  d.mane.forEach((c, i) => {
    ctx.strokeStyle = c; ctx.lineWidth = 7;
    const o = (i - d.mane.length / 2) * 3;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-22 + o, 8 + sw * 20, -16 + o * 1.4 + sw * 14, 44 + o * 0.6);
    ctx.stroke();
  });
  ctx.restore();

  // legs (back pair darker, front pair lighter)
  const legs = [[-24, 0, 0.88], [-14, Math.PI, 1], [18, Math.PI, 0.88], [28, 0, 1]];
  for (const [lx, o, k] of legs) {
    const s = moving ? Math.sin(ph + o) * 0.5 : air ? (lx < 0 ? 0.6 : -0.6) : 0;
    ctx.save(); ctx.translate(lx, -40); ctx.rotate(s);
    rr(ctx, -5, 0, 10, air ? 30 : 38, 5);
    ctx.fillStyle = k < 1 ? '#E4DDF0' : d.body; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    rr(ctx, -6, air ? 24 : 32, 12, 8, 3); ctx.fillStyle = d.hoof; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // body
  ell(ctx, 0, -50, 38, 21); ctx.fillStyle = d.body; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,190,220,.35)'; ell(ctx, -6, -40, 22, 8); ctx.fill();
  // a little rainbow-star mark on the hip
  star(ctx, -20, -54, 6, d.mane[0], null, 5, 0.45);

  // neck + head (dips down when grazing)
  ctx.save();
  ctx.translate(24, -62);
  ctx.rotate(graze ? 1.05 : air ? -0.15 : 0);
  ctx.beginPath(); ctx.moveTo(-16, 10); ctx.quadraticCurveTo(-6, -14, 0, -36); ctx.lineTo(22, -30); ctx.quadraticCurveTo(16, -6, 18, 12); ctx.closePath();
  ctx.fillStyle = d.body; ctx.fill(); ctx.stroke();
  // head
  ctx.save(); ctx.translate(16, -38);
  ell(ctx, 0, 0, 16, 13); ctx.fillStyle = d.body; ctx.fill(); ctx.stroke();
  ell(ctx, 13, 6, 11, 9); ctx.fillStyle = '#FFE3EE'; ctx.fill(); ctx.stroke();
  ell(ctx, 18, 5, 1.8, 2.4); ctx.fillStyle = OUT; ctx.fill();
  ctx.beginPath(); ctx.arc(14, 9, 4, 0.2, Math.PI - 0.2); ctx.lineWidth = 2; ctx.stroke();
  // ear
  ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(-6, -24); ctx.lineTo(1, -10); ctx.closePath(); ctx.fillStyle = d.body; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6.5, -10); ctx.lineTo(-5.5, -19); ctx.lineTo(-1.5, -11); ctx.closePath(); ctx.fillStyle = '#FFB8D0'; ctx.fill();
  // horn: a twisty golden spiral
  ctx.beginPath(); ctx.moveTo(1, -10); ctx.lineTo(10, -40); ctx.lineTo(9, -9); ctx.closePath();
  ctx.fillStyle = d.horn; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(74,59,42,.5)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) { const yy = -15 - i * 8; ctx.beginPath(); ctx.moveTo(3 + i * 1.6, yy); ctx.lineTo(9 - i * 0.2, yy - 4); ctx.stroke(); }
  ctx.strokeStyle = OUT;
  if (glow > 0.05 || Math.sin(t * 2.5) > 0.7) star(ctx, 10, -42, 4 + glow * 4, '#FFFFFF', null, 4, 0.35);
  // big sparkly eye with lashes
  const shut = blink && (t % 4.1) < 0.14;
  if (shut || happy) {
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(2, -1, 5, happy ? Math.PI + 0.3 : 0.2, happy ? -0.3 : Math.PI - 0.2, false); ctx.stroke();
  } else {
    ell(ctx, 2, -2, 5.5, 7); ctx.fillStyle = d.eye; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
    ell(ctx, 3.5, -4.5, 2.2, 2.2); ctx.fillStyle = '#fff'; ctx.fill();
    ell(ctx, 0.8, 1.5, 1.1, 1.1); ctx.fill();
  }
  ctx.lineWidth = 2;
  for (const a of [-2.3, -1.9, -1.5]) { ctx.beginPath(); ctx.moveTo(2 + Math.cos(a) * 7, -2 + Math.sin(a) * 8); ctx.lineTo(2 + Math.cos(a) * 11, -2 + Math.sin(a) * 12); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,120,160,.45)'; ell(ctx, 7, 6, 4, 2.5); ctx.fill();
  ctx.restore();
  // rainbow mane: puffy bumps down the back of the neck
  const bumps = [[8, -46], [2, -36], [-3, -25], [-7, -14], [-10, -3], [-10, 7]];
  bumps.forEach(([mx, my], i) => {
    const c = d.mane[i % d.mane.length];
    const w = Math.sin(t * 4 + i) * 1.5 + (moving ? Math.sin(ph + i) * 2 : 0);
    ell(ctx, mx - 3 + w, my, 9, 8); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
  });
  // forelock
  ell(ctx, 12, -52, 7, 5, -0.5); ctx.fillStyle = d.mane[1 % d.mane.length]; ctx.fill(); ctx.stroke();
  if (d.stars) for (let i = 0; i < 3; i++) star(ctx, -4 + i * 4, -40 + i * 14, 2.5 + Math.sin(t * 4 + i) * 0.8, '#FFF9C4', null, 4, 0.35);
  ctx.restore();
  ctx.restore();

  // floating hearts when loved
  if (love > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, love * 1.5);
    for (let i = 0; i < 3; i++) heart(ctx, x + (i - 1) * 18 * facing, y - 140 - love * 10 - i * 6, 7, '#FF6B8B');
    ctx.restore();
  }
}

// One unicorn in the level. It can be:
//  wild  – not your friend yet, grazing at home (tap it to say hello!)
//  home  – your friend, grazing at its home spot
//  wait  – your friend, waiting where you left it
//  arrive – galloping in to join you
//  walk  – walking along behind you (its magic protects you)
//  ride  – carrying you on its back
//  leave – galloping away home
export class Unicorn extends Follower {
  constructor(id, mode, x, y) {
    const def = UNICORNS[id];
    super({ lag: 44, move: 'walk', name: def.name });
    this.id = id; this.def = def; this.mode = mode;
    this.x = x; this.y = y; this.homeX = x;
    this.glow = 0;
    this.wander = 0; this.wanderT = 2;
    this.beam = null;           // rainbow horn beam being drawn { x1, y1, x2, y2, t }
    this.shieldFx = 0;          // rainbow bubble around the hero
    this.cool = { shield: 0, beam: 3, heal: 0, rescue: 0 };
    this.trailT = 0;
  }

  get withYou() { return this.mode === 'walk' || this.mode === 'ride' || this.mode === 'arrive'; }
  get helping() { return this.mode === 'walk' || this.mode === 'ride'; }

  // where the horn tip is, in the world
  hornTip() { return { x: this.x + this.facing * 52, y: this.y - 142 }; }

  update(dt, trail, player, scene) {
    for (const k in this.cool) this.cool[k] = Math.max(0, this.cool[k] - dt);
    this.glow = Math.max(0, this.glow - dt * 1.5);
    this.shieldFx = Math.max(0, this.shieldFx - dt * 1.6);
    if (this.beam && (this.beam.t -= dt) <= 0) this.beam = null;
    const ps = scene.particles;
    switch (this.mode) {
      case 'walk': {
        super.update(dt, trail, player);
        if (this.anim !== 'idle') this.sparkleTrail(dt, ps);
        // too far behind (after a teleport or a big fall)? catch up with magic
        if (Math.abs(this.x - player.x) > 700) this.snap(player.x - player.facing * 110, player.y);
        break;
      }
      case 'ride': {
        this.t += dt;
        if (this.love > 0) this.love = Math.max(0, this.love - dt * 0.8);
        if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
        this.x = player.x; this.y = player.y; this.facing = player.facing;
        const moving = Math.abs(player.vx) > 1;
        this.anim = !player.onGround ? 'jump' : moving ? (Math.abs(player.vx) > 300 ? 'run' : 'walk') : 'idle';
        if (moving) this.sparkleTrail(dt, ps, 2);
        break;
      }
      case 'arrive': case 'leave': {
        this.t += dt;
        if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
        const tx = this.mode === 'arrive' ? player.x - player.facing * 110 : this.leaveX;
        const d = tx - this.x;
        const sp = 620;
        this.facing = d >= 0 ? 1 : -1;
        this.anim = 'run';
        this.x += Math.sign(d) * Math.min(Math.abs(d), sp * dt);
        this.y += ((scene.world.groundY?.(this.x, this.y) ?? player.y) - this.y) * Math.min(1, dt * 8);
        this.sparkleTrail(dt, ps, 3);
        if (Math.abs(d) < 8) {
          if (this.mode === 'arrive') this.mode = 'walk';
          else if (this.stayHome) { this.mode = 'home'; this.x = this.homeX; }
          else this.gone = true;
        }
        break;
      }
      default: {   // wild / home / wait: graze and wander a little
        this.t += dt;
        if (this.love > 0) this.love = Math.max(0, this.love - dt * 0.8);
        if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
        const near = Math.abs(player.x - this.x) < 260 && Math.abs(player.y - this.y) < 160;
        this.wanderT -= dt;
        if (this.wanderT <= 0) { this.wanderT = 2.5 + Math.random() * 3; this.wander = near ? 0 : (Math.random() - 0.5) * 120; }
        const base = this.mode === 'wait' ? this.waitX ?? this.homeX : this.homeX;
        const tx = base + this.wander, d = tx - this.x;
        if (Math.abs(d) > 4) { this.x += Math.sign(d) * Math.min(Math.abs(d), 45 * dt); this.facing = Math.sign(d); this.anim = 'walk'; }
        else { this.anim = near ? 'idle' : 'graze'; if (near) this.facing = player.x > this.x ? 1 : -1; }
        this.y = scene.world.groundY?.(this.x, this.y) ?? this.y;
        if (Math.random() < dt * (this.mode === 'wild' ? 5 : 2)) ps.add({ type: 'sparkle', x: this.x + (Math.random() - 0.5) * 90, y: this.y - 20 - Math.random() * 130, vy: -30, life: 0.9, size: 5, color: this.def.mane[Math.floor(Math.random() * this.def.mane.length)] });
        this.near = near;
      }
    }
  }

  sparkleTrail(dt, ps, mult = 1) {
    this.trailT -= dt;
    if (this.trailT > 0) return;
    this.trailT = 0.06 / mult;
    const c = this.def.mane[Math.floor(Math.random() * this.def.mane.length)];
    ps.add({ type: 'sparkle', x: this.x - this.facing * 40, y: this.y - 30 - Math.random() * 40, vx: -this.facing * 30, vy: -10, life: 0.7, size: 5, color: c });
  }

  // is a tap at world (wx, wy) on this unicorn?
  hit(wx, wy) { return Math.abs(wx - this.x) < 60 && wy < this.y + 10 && wy > this.y - 150; }

  // drawn under the hero while riding
  drawMount(ctx) { drawUnicorn(ctx, this.x, this.y, this.t, this.def, { facing: this.facing, anim: this.anim, glow: this.glow, love: this.love }); }

  draw(ctx) {
    if (this.mode === 'ride' || this.gone) { this.drawBeam(ctx); return; }
    drawUnicorn(ctx, this.x, this.y, this.t, this.def, { facing: this.facing, anim: this.anim, glow: this.glow + (this.mode === 'wild' ? 0.3 : 0), love: this.love, happy: this.love > 0.4 });
    if (this.mode !== 'arrive' && this.mode !== 'leave') text(ctx, this.mode === 'wild' ? '🦄 ???' : this.def.name, this.x, this.y - 178, { size: 15, width: 4 });
    if (this.near && this.mode === 'wild' && !this.bubble) text(ctx, '✨ Tap me! ✨', this.x, this.y - 202 + Math.sin(this.t * 4) * 4, { size: 18, color: '#FFE066', width: 5 });
    if (this.bubble) speech(ctx, this.x, this.y - 190, this.bubble.text);
    this.drawBeam(ctx);
  }

  drawBeam(ctx) {
    const b = this.beam;
    if (!b) return;
    const k = Math.max(0, b.t / b.life);
    ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = Math.min(1, k * 2);
    this.def.mane.concat(['#FFFFFF']).forEach((c, i, arr) => {
      const off = (i - arr.length / 2) * 3.2;
      ctx.strokeStyle = c; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1 + off); ctx.lineTo(b.x2, b.y2 + off); ctx.stroke();
    });
    star(ctx, b.x2, b.y2, 18 * k + 8, '#FFFFFF', null, 6, 0.4);
    ctx.restore();
  }

  // rainbow bubble that protects the hero (drawn around them)
  drawShield(ctx, p) {
    if (this.shieldFx <= 0) return;
    const k = this.shieldFx;
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.4);
    this.def.mane.forEach((c, i) => {
      ctx.strokeStyle = c; ctx.lineWidth = 4;
      ell(ctx, p.x, p.y - 50, 62 + i * 4 + (1 - k) * 20, 70 + i * 4 + (1 - k) * 20); ctx.stroke();
    });
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ell(ctx, p.x, p.y - 50, 62, 70); ctx.fill();
    ctx.restore();
  }

  // ---------- 🦄 magic powers ----------
  shieldReady() { return this.helping && this.cool.shield <= 0; }

  useShield(scene) {
    this.cool.shield = this.def.fav === 'shield' ? 3 : 6;
    this.shieldFx = 1; this.glow = 1;
    Audio.sfx('shieldBlock'); Audio.sfx('chime');
    const p = scene.player;
    scene.particles.burst(p.x, p.y - 50, 18, { type: 'sparkle', colors: this.def.mane, speed: 220, life: 0.7, size: 7 });
    scene.particles.floatText(p.x, p.y - 130, '🌈 SHIELD!', '#FFE066');
    if (!this.bubble || Math.random() < 0.5) this.say(['I\'ve got you! 🌈', 'Not my friend! ✨', 'Rainbow shield!'][Math.floor(Math.random() * 3)], 1.6);
  }

  // fires a rainbow at target (tx, ty) and returns the damage it does
  hornBeam(scene, tx, ty) {
    const tip = this.mode === 'ride' ? { x: scene.player.x + scene.player.facing * 52, y: scene.player.y - 142 } : this.hornTip();
    this.beam = { x1: tip.x, y1: tip.y, x2: tx, y2: ty, t: 0.45, life: 0.45 };
    this.glow = 1;
    Audio.sfx('magic'); Audio.sfx('laser');
    scene.particles.burst(tx, ty, 16, { type: 'sparkle', colors: this.def.mane, speed: 240, life: 0.6, size: 7 });
    return this.def.fav === 'beam' ? 3 : 1;
  }

  // 💖 healing glow: fills hunger and thirst before the hero would nap
  care(scene) {
    const n = scene.needs;
    if (!this.helping || this.cool.heal > 0 || (n.hunger > 14 && n.thirst > 14)) return false;
    const full = this.def.fav === 'heal';
    this.cool.heal = full ? 35 : 60;
    n.hunger = Math.max(n.hunger, full ? 100 : 70);
    n.thirst = Math.max(n.thirst, full ? 100 : 70);
    this.glow = 1; this.love = 1;
    Audio.sfx('magic'); Audio.sfx('powerup');
    const p = scene.player;
    scene.particles.burst(p.x, p.y - 50, 26, { type: 'sparkle', colors: ['#FF8FB1', '#FFF3A6', '#FFFFFF'], speed: 160, life: 1, size: 7 });
    for (let i = 0; i < 5; i++) scene.particles.add({ type: 'text', text: '💖', x: p.x + (Math.random() - 0.5) * 60, y: p.y - 60, vy: -70, life: 1.2, size: 20 });
    this.say('Healing glow! 💖', 2.5);
    return true;
  }
}
