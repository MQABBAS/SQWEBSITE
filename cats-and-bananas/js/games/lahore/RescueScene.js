// 🚁 A calm rescue flight: collect three friendly rooftop pets and return to the helipad.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, rr, text } from '../../core/Renderer.js';

export class RescueScene extends MiniScene {
  constructor(game, data) {
    super(game, data);
    this.title = 'Rooftop Rescue';
    this.icon = '🚁';
    this.gameId = 'rescue';
    this.sceneName = 'helicopter';
    this.song = 'lahoreIn';
    this.hint = 'Tap the glowing rooftop pet to pick them up, then return to the helipad. Three safe rescues!';
  }
  async start() {
    this.pops = new Pops();
    this.rescued = 0;
    this.target = { x: 0.28, y: 0.46 };
    const { w, h } = this.game.view;
    this.heli = { x: w * 0.12, y: h * 0.25 };
    this.pets = [
      { x: 0.28, y: 0.47, icon: '🐱', roof: '#D78361', saved: false },
      { x: 0.50, y: 0.37, icon: '🐶', roof: '#B77D5B', saved: false },
      { x: 0.72, y: 0.49, icon: '🐰', roof: '#8F7C9B', saved: false },
    ];
  }
  onDown(p) {
    if (!p || this.done) return;
    const { w, h } = this.game.view;
    const pad = { x: w * 0.12, y: h * 0.78 };
    if (this.rescued >= this.pets.length && Math.hypot(p.x - pad.x, p.y - pad.y) < 90) {
      this.finish({ stars: 3, title: '🚁 Rooftop rescue complete!', lines: ['Every neighbour is safe and sound.', 'The helicopter landed gently at the community helipad.'], coins: 30, again: true });
      return;
    }
    const pet = this.pets[this.rescued];
    if (!pet) return;
    const tx = pet.x * w, ty = pet.y * h;
    if (Math.hypot(p.x - tx, p.y - ty) < 86) {
      pet.saved = true;
      this.rescued++;
      Audio.sfx('chime');
      this.pops.add('Safe aboard!', tx, ty - 36, '#FFF8EA', 22);
      const next = this.pets[this.rescued];
      this.target = next ? { x: next.x, y: next.y - 0.1 } : { x: 0.12, y: 0.70 };
      if (this.rescued === this.pets.length) this.pops.add('Now land at the helipad!', w * 0.12, h * 0.70, '#FFE06B', 21);
    } else {
      this.pops.add('Follow the glowing route', p.x, p.y - 20, '#FFF8EA', 18);
    }
  }
  update(dt) {
    super.update(dt);
    const { w, h } = this.game.view;
    const tx = this.target.x * w, ty = this.target.y * h;
    const dx = tx - this.heli.x, dy = ty - this.heli.y;
    const d = Math.hypot(dx, dy), step = Math.min(d, 300 * dt);
    if (d > 1) { this.heli.x += dx / d * step; this.heli.y += dy / d * step; }
  }
  draw(ctx) {
    const { w, h } = this.game.view;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#78C8F2'); sky.addColorStop(0.72, '#DDF4FF'); sky.addColorStop(0.73, '#9BD77B'); sky.addColorStop(1, '#72BF65');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // distant city skyline
    for (let i = 0; i < 12; i++) {
      const bx = i * w / 11;
      ctx.fillStyle = i % 2 ? '#A8C4CE' : '#B8D0D7';
      ctx.fillRect(bx, h * (0.52 - (i % 3) * 0.04), w * 0.08, h * 0.22);
    }
    for (let i = 0; i < this.pets.length; i++) {
      const pet = this.pets[i], x = pet.x * w, y = pet.y * h;
      ctx.fillStyle = pet.roof; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
      rr(ctx, x - w * 0.085, y + 12, w * 0.17, h * 0.17, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F8D7AE'; ctx.fillRect(x - w * 0.075, y + 24, w * 0.15, 8);
      if (!pet.saved) {
        const active = i === this.rescued;
        ctx.fillStyle = active ? '#FFD84D' : '#FFF8EA';
        ctx.beginPath(); ctx.arc(x, y, active ? 35 + Math.sin(this.t * 5) * 4 : 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        text(ctx, pet.icon, x, y, { size: 32 });
      } else text(ctx, '✅', x, y, { size: 28 });
    }
    // helipad and approach marker
    const px = w * 0.12, py = h * 0.78;
    ctx.fillStyle = '#EAF4F7'; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
    ell(ctx, px, py, 62, 24); ctx.fill(); ctx.stroke(); text(ctx, 'H', px, py, { size: 25 });
    // safe flight path
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4; ctx.setLineDash([12, 12]);
    ctx.beginPath(); ctx.moveTo(this.heli.x, this.heli.y + 12); ctx.lineTo(this.target.x * w, this.target.y * h); ctx.stroke(); ctx.restore();
    text(ctx, '🚁', this.heli.x, this.heli.y, { size: 54 });
    text(ctx, this.rescued < 3 ? `Neighbours safe: ${this.rescued} / 3` : 'Tap the H helipad to land safely', w / 2, 96, { size: 21 });
    this.pops.draw(ctx, 1 / 60, text);
  }
}
