import { chap } from './WorldMapScene.js';
import { Scene } from '../../core/Scene.js';
import { Audio } from '../../core/Audio.js';
import { drawMenuBackground } from '../../core/Renderer.js';
import { Particles } from '../../systems/ParticleSystem.js';
import { RewardSystem } from '../../systems/RewardSystem.js';
import { UI, el, esc } from '../../ui/UIManager.js';

// Two gift boxes. The FIRST box you tap is the one you get!
export class RewardScene extends Scene {
  async enter() {
    UI.hud(false);
    this.level = this.data.level || 1;
    this.particles = new Particles();
    const boxes = RewardSystem.boxes(this.level, this.data.replay);
    const node = el(`<div class="screen"><div class="panel center" style="background:rgba(255,246,229,.94);width:min(640px,96vw)">
      <h2>🎁 Pick a box!</h2><p class="sub"><b>The first box you tap is the one you get!</b></p>
      <div class="gifts">
        ${boxes.map((b, i) => `<button class="gift ${i ? 'blue' : 'pink'}" data-i="${i}" aria-label="Gift ${i + 1}">
          <span class="lid"></span><span class="box"></span><span class="ribbon-v"></span><span class="bow">🎀</span><span class="lock">🔒</span>
          <span class="prize"><span class="ico">${b.icon}</span><span class="nm">${esc(b.name)}</span></span></button>`).join('')}
      </div>
      <p class="after muted" style="min-height:1.4em"></p>
      <button class="btn green hidden" data-continue>Continue ▶</button></div></div>`);
    let picked = false;
    node.addEventListener('click', e => {
      if (e.target.closest('[data-continue]')) {
        Audio.sfx('boop');
        const fresh = !this.data.replay;
        if (fresh && this.level === 5) this.game.go('ending');
        else if (fresh && this.level === 6) this.game.go('story', { id: 'bloop' });
        else if (fresh && this.level === 7) this.game.go('story', { id: 'ship' });
        else if (fresh && this.level === 8) this.game.go('story', { id: 'finale' });
        else if (fresh && this.level >= 9 && this.level <= 13) this.game.go('story', { id: { 9: 'caves', 10: 'sky', 11: 'ruins', 12: 'fortress', 13: 'ch3finale' }[this.level] });
        else this.game.go('map', { chapter: chap(this.level) });
        return;
      }
      const g = e.target.closest('.gift');
      if (!g || picked) return;
      picked = true;
      const i = +g.dataset.i, other = node.querySelector(`.gift[data-i="${1 - i}"]`);
      g.classList.add('opening');
      Audio.sfx('open');
      setTimeout(() => {
        g.classList.remove('opening'); g.classList.add('opened');
        other.classList.add('faded');
        Audio.sfx('fanfare');
        const r = g.getBoundingClientRect();
        const p = this.game.toVirtual(r.left + r.width / 2, r.top + r.height / 3);
        this.particles.confetti(p.x, p.y, 80);
        RewardSystem.grant(boxes[i], this.level, boxes[1 - i]);
        const after = node.querySelector('.after');
        if (this.level === 1 && !this.data.replay && boxes[1 - i].kind === 'cosmetic') {
          other.classList.add('saved');
          after.textContent = `The ${boxes[1 - i].name} is saved for you — it comes back after Level 2! 🔒`;
        } else after.textContent = { cosmetic: 'You are wearing it now! Change looks in the 👗 Wardrobe.', pet: 'A new pet! It follows you now. Visit them in the 🐾 Pet Den.', coins: 'Spend coins in the 🛒 Shop!' }[boxes[i].kind];
        node.querySelector('[data-continue]').classList.remove('hidden');
      }, 800);
    });
    UI.show(node);
  }

  update(dt) { super.update(dt); this.particles.update(dt); }

  draw(ctx) {
    const { w, h } = this.game.view;
    drawMenuBackground(ctx, w, h, this.t, { sky: ['#FFD1DE', '#FFF1D6'], hills: ['#FFE3A3', '#FFC98A', '#FFB36B'] });
    this.particles.draw(ctx);
  }
}
