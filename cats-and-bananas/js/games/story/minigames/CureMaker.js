import { Audio } from '../../../core/Audio.js';
import { Data } from '../../../core/Assets.js';
import { OUTLINE as OUT, rr, text } from '../../../core/Renderer.js';
import { toast } from '../../../ui/Toast.js';

// Level 5: brew the cure for Pip with ALL FOUR powers, in the right order.
// 🌱 grow the herb → 🌪️ dry it → 🌊 mix it → 🌌 sprinkle stardust.
export const RECIPE = [
  { id: 'earth', say: '🌱 A glowing herb sprouts in the pot!', color: '#7CE8A3' },
  { id: 'wind', say: '🌪️ Whoosh! The herb dries into sparkly flakes!', color: '#D8F3FF' },
  { id: 'water', say: '🌊 Splash! Everything swirls into a potion!', color: '#5BC0EB' },
  { id: 'space', say: '🌌 Stardust! The cure is READY!', color: '#B79CFF' },
];

export class CureMaker {
  constructor(scene) {
    this.scene = scene;
    this.pot = scene.world.find('cauldron');
    this.pot.step = 0;
    this.t = 0;
    this.done = false;
  }

  onPower(id) {
    const p = this.scene.player;
    if (this.done || Math.abs(p.x - this.pot.x) > 200) return false;
    const want = RECIPE[this.pot.step];
    const ps = this.scene.particles;
    if (id === want.id) {
      this.pot.step++;
      Audio.sfx('magic');
      toast(want.say, 'gold');
      ps.burst(this.pot.x, this.pot.y - 70, 30, { type: 'sparkle', colors: [want.color, '#FFF3A6', '#fff'], speed: 220, up: 100, life: 1, size: 8 });
      if (this.pot.step >= RECIPE.length) {
        this.done = true;
        this.pot.brewed = true;
        ps.confetti(this.pot.x, this.pot.y - 100, 60);
        setTimeout(() => !this.scene.exited && this.scene.endMini(), 900);
      }
    } else {
      Audio.sfx('oops');
      ps.burst(this.pot.x, this.pot.y - 60, 12, { type: 'dot', color: 'rgba(200,200,200,.8)', speed: 90, up: 60, life: 0.8, size: 8 });
      toast(`*fizzle* Not yet! The recipe says ${Data.powers[want.id].icon} ${Data.powers[want.id].name} next.`, 'bad');
    }
    return true;
  }

  update(dt) { this.t += dt; }

  target() { return this.pot; }

  drawScreen(ctx, w) {
    const bw = 300, x0 = w / 2 - bw / 2, y = 96;
    rr(ctx, x0, y, bw, 46, 16); ctx.fillStyle = 'rgba(255,246,229,.96)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    text(ctx, '📜', x0 + 24, y + 23, { size: 22, stroke: null });
    RECIPE.forEach((r, i) => {
      const x = x0 + 70 + i * 60, cy = y + 23;
      const doneStep = i < this.pot.step, next = i === this.pot.step;
      if (next) { ctx.fillStyle = `rgba(255,216,77,${0.5 + Math.sin(this.t * 6) * 0.3})`; ctx.beginPath(); ctx.arc(x, cy, 19, 0, Math.PI * 2); ctx.fill(); }
      text(ctx, Data.powers[r.id].icon, x, cy, { size: 24, stroke: null });
      if (doneStep) text(ctx, '✅', x + 14, cy + 12, { size: 14, stroke: null });
      if (i < 3) text(ctx, '›', x + 30, cy, { size: 20, color: OUT, stroke: null });
    });
  }
}
