import { petDef } from '../core/Assets.js';
import { OUTLINE as OUT, rr, text } from '../core/Renderer.js';
import { drawCharacter } from './Character.js';
import { drawPet } from './Critters.js';

// Anything that trots along behind the hero (pets, your buddy, baby turtles…).
// It walks the hero's own path a few steps behind, so it hops up platforms too.
export class Follower {
  constructor({ lag = 20, move = 'walk', draw = null, name = '' } = {}) {
    this.lag = lag;
    this.move = move;          // walk | fly | hop
    this.drawFn = draw;
    this.name = name;
    this.x = 0; this.y = 450; this.facing = 1; this.anim = 'idle'; this.t = Math.random() * 5;
    this.love = 0;
    this.bubble = null;        // { text, t }
    this.hopT = 0;
  }

  snap(x, y) { this.x = x; this.y = y; }

  say(str, secs = 3.5) { this.bubble = { text: str, t: secs }; }

  update(dt, trail, player) {
    this.t += dt;
    if (this.captured) return;     // kidnapped by the alien: drawn by the battle instead
    if (this.love > 0) this.love = Math.max(0, this.love - dt * 0.8);
    if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
    const n = trail.length;
    let i = Math.max(0, n - 1 - this.lag);
    // walkers only step where the hero stood (not mid-jump), so they never float in the air
    if (this.move !== 'fly') while (i > 0 && trail[i].g === false) i--;
    const p = n ? trail[i] : { x: player.x - player.facing * 50, y: player.y };
    let tx = p.x, ty = p.y;
    if (this.move !== 'fly') {
      // keep a little personal space so friends don't stand inside the hero
      const gap = 30 + this.lag * 2, dx = tx - player.x;
      if (Math.abs(dx) < gap && Math.abs(ty - player.y) < 60) tx = player.x + (dx ? Math.sign(dx) : -player.facing) * gap;
    }
    if (this.move === 'fly') {
      tx += Math.cos(this.t * 1.7) * 22;
      ty = p.y - 72 + Math.sin(this.t * 2.3) * 10;
    }
    const ox = this.x;
    const k = Math.min(1, dt * (this.move === 'fly' ? 4 : 7));
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;
    const speed = Math.abs(this.x - ox) / Math.max(dt, 1e-3);
    if (speed > 12) this.facing = this.x > ox ? 1 : -1;
    else if (this.move !== 'fly') this.facing = player.x >= this.x ? 1 : -1;
    this.anim = speed > 260 ? 'run' : speed > 30 ? 'walk' : 'idle';
    if (this.move === 'hop') this.hopT = this.anim === 'idle' ? 0 : this.hopT + dt;
  }

  draw(ctx) {
    if (this.captured) return;
    const hop = this.move === 'hop' && this.anim !== 'idle' ? -Math.abs(Math.sin(this.hopT * 9)) * 12 : 0;
    this.drawFn?.(ctx, this.x, this.y + hop, this.t, { facing: this.facing, anim: this.anim, love: this.love });
    if (this.bubble) speech(ctx, this.x, this.y - (this.move === 'fly' ? 50 : 122), this.bubble.text);
  }
}

// A small comic speech bubble in the world.
export function speech(ctx, x, y, str) {
  ctx.font = "700 15px Fredoka, 'Trebuchet MS', sans-serif";
  const w = Math.min(260, ctx.measureText(str).width + 24);
  rr(ctx, x - w / 2, y - 34, w, 30, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 6, y - 5); ctx.lineTo(x, y + 6); ctx.lineTo(x + 6, y - 5); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 6, y - 4); ctx.lineTo(x, y + 6); ctx.lineTo(x + 6, y - 4); ctx.stroke();
  text(ctx, str, x, y - 19, { size: 15, color: OUT, stroke: null });
}

export function petFollower(id) {
  const d = petDef(id);
  const f = new Follower({ lag: d?.move === 'fly' ? 10 : 26, move: d?.move || 'walk', name: d?.name || id,
    draw: (ctx, x, y, t, o) => drawPet(ctx, id, x, y, t, { ...o, flying: true, glow: id === 'owl' }) });
  f.petId = id;
  return f;
}

export function buddyFollower(hero, cos, name) {
  const f = new Follower({ lag: 14, move: 'walk', name,
    draw: (ctx, x, y, t, o) => {
      drawCharacter(ctx, hero, { x, y, facing: o.facing, anim: o.anim, t: t + 2, cos });
      text(ctx, name, x, y - 100, { size: 14, width: 4 });
    } });
  f.isBuddy = true;
  return f;
}
