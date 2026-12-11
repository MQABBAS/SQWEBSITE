import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { OUTLINE as OUT, ell } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { drawPeel, drawHamster, drawTurtle, drawOwl, drawSeagull, drawBunny, drawPuppy, drawFishBowl, drawCrab, drawFox, drawPet } from '../entities/Critters.js';
import { Particles } from '../systems/ParticleSystem.js';
import { BUDDY } from './LevelScene.js';
import { UI, el, esc } from '../ui/UIManager.js';

// The happy ending: the lab becomes Banana Haven, everyone waves, then the credits roll.
export class EndingScene extends Scene {
  async enter() {
    UI.hud(false);
    Audio.music('ending');
    const s = Save.data;
    if (!s.hero) { this.game.go('title'); return; }
    s.endingSeen = true;
    Save.write();
    this.particles = new Particles();
    this.buddy = BUDDY[s.hero.type] || BUDDY.cat;
    const credits = [
      ['🍌 Cats and Bananas 🍌', ''],
      ['Starring', `${esc(s.hero.name)} the ${s.hero.type === 'chicken' ? 'Chicken Banana' : 'Cat'}`],
      ['Best buddy', this.buddy.name],
      ['With', 'Dr. Peel & Pip · Grandma Shell · Professor Hoot · Hootie · Gully · Pinchy · Kit · Clover · Bean · Bubbles · Mrs. Peapod · Zippy'],
      ['Powers', '🌱 Earth · 🌪️ Wind · 🌊 Water · 🌌 Space'],
      ['Lab notes found', `${s.notes.length} / 5 📜`],
      ['Stars earned', `${Object.values(s.stars || {}).reduce((a, b) => a + b, 0)} / 15 ⭐`],
      ['The moral', 'Friends work better than bolts. 💛'],
      ['Thank you for playing!', 'Your house in Banana Haven is ready 🏠'],
    ];
    const node = el(`<div class="screen ending"><div class="ending-title">🌈 Banana Haven 🌈</div>
      <div class="credits"><div class="roll">${credits.map(([a, b]) => `<p><b>${a}</b>${b ? `<br>${b}` : ''}</p>`).join('')}</div></div>
      <div class="row end-btns hidden"><button class="btn green" data-a="house">🏠 My house</button><button class="btn" data-a="map">🗺️ Map</button></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      Audio.sfx('chime');
      this.game.go(a);
    });
    this.node = node;
    UI.show(node);
    setTimeout(() => node.querySelector('.end-btns')?.classList.remove('hidden'), 6000);
  }

  update(dt) {
    super.update(dt);
    this.particles?.update(dt);
    if (this.particles && Math.random() < dt * 3) {
      const { w } = this.game.view;
      this.particles.confetti(Math.random() * w, -10, 6);
    }
  }

  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, G = h - 80;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#FFB3C7'); g.addColorStop(0.55, '#FFE3A3'); g.addColorStop(1, '#FFF6E5');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // rainbow
    ['#FF6B8B', '#FFB36B', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'].forEach((c, i) => {
      ctx.strokeStyle = c; ctx.globalAlpha = 0.55; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(w / 2, G + 40, Math.min(w * 0.42, 420) - i * 14, Math.PI, 0); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // sun
    ctx.fillStyle = '#FFF3A6'; ell(ctx, w * 0.85, 90, 46, 46); ctx.fill();
    // banana trees
    for (let i = 0; i < 6; i++) {
      const x = (i + 0.5) * w / 6 + Math.sin(i * 3) * 30, sw = Math.sin(t + i) * 4;
      ctx.fillStyle = '#B07A4F'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 7, G); ctx.quadraticCurveTo(x + sw, G - 80, x + sw, G - 140); ctx.lineTo(x + 7 + sw, G - 140); ctx.quadraticCurveTo(x + 10 + sw, G - 80, x + 9, G); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5DBB63';
      for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(x + 3 + sw, G - 140); ctx.rotate(-Math.PI / 2 + (k - 2) * 0.6 + Math.sin(t * 1.5 + k) * 0.05); ell(ctx, 30, 0, 32, 10); ctx.fill(); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = '#FFE066';
      for (let k = 0; k < 3; k++) { ell(ctx, x + sw - 4 + k * 6, G - 124 + k * 3, 4, 9); ctx.fill(); ctx.stroke(); }
    }
    // grass
    ctx.fillStyle = '#9EDB95'; ctx.fillRect(0, G, w, h - G);
    ctx.fillStyle = '#7FD17A'; ctx.fillRect(0, G, w, 8);
    for (let x = 10; x < w; x += 46) { ctx.fillStyle = ['#FF8FB1', '#FFE066', '#B79CFF'][(x / 46 | 0) % 3]; ell(ctx, x, G + 24 + (x % 3) * 10, 5, 5); ctx.fill(); }

    // everyone waving
    const s = Save.data, cx = w / 2, sc = Math.min(1, w / 1100), bob = k => Math.abs(Math.sin(t * 3 + k)) * 6;
    const row = [
      k => drawTurtle(ctx, 0, 0, t, { grandma: true, scale: 1 }),
      k => drawOwl(ctx, 0, -bob(k), t, { professor: true, flap: true }),
      k => drawSeagull(ctx, 0, -bob(k), t, { bandana: true }),
      k => drawFox(ctx, 0, -bob(k), t, { anim: 'walk' }),
      k => drawBunny(ctx, 0, -bob(k), t, { happy: true }),
      k => drawPeel(ctx, 0, 0, t, { happy: true }),
      k => drawHamster(ctx, 0, -bob(k) * 2, t, { happy: true }),
      k => drawPuppy(ctx, 0, -bob(k), t, { happy: true, anim: 'walk' }),
      k => drawCrab(ctx, 0, -bob(k), t, { anim: 'walk' }),
      k => drawFishBowl(ctx, 0, 0, t, {}),
    ];
    ctx.save(); ctx.translate(cx, G); ctx.scale(sc, sc);
    const span = 1000;
    row.forEach((f, k) => {
      const x = -span / 2 + (k + 0.5) * span / row.length;
      if (Math.abs(x) < 120) return;
      ctx.save(); ctx.translate(x, 0); f(k); ctx.restore();
    });
    drawCharacter(ctx, s.hero, { x: -40, y: -Math.abs(Math.sin(t * 4)) * 14, scale: 1.1, t, anim: 'jump', facing: 1, cos: s.cosmetics.equipped });
    drawCharacter(ctx, this.buddy.hero, { x: 40, y: -Math.abs(Math.sin(t * 4 + 1)) * 14, scale: 1.1, t, anim: 'jump', facing: -1, cos: this.buddy.cos });
    if (s.pets.active) drawPet(ctx, s.pets.active, 0, -150 + Math.sin(t * 2) * 6, t, { facing: 1, anim: 'walk', flying: true });
    ctx.restore();
    this.particles?.draw(ctx);
  }
}
