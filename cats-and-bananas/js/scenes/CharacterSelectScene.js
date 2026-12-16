import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { drawMenuBackground, text } from '../core/Renderer.js';
import { drawCharacter, DEFAULT_CAT, DEFAULT_CHICKEN } from '../entities/Character.js';
import { UI, el } from '../ui/UIManager.js';
import { previewCanvas } from '../ui/Preview.js';

// Step 1: choose Cat or Chicken Banana.
// The Chicken Banana starts asleep and wakes up when you tap it.
export class CharacterSelectScene extends Scene {
  async enter() {
    UI.hud(false);
    this.chickenAwake = false;
    this.wakeT = 0;
    const node = el(`<div class="screen"><div class="panel" style="background:rgba(255,246,229,.92)">
      <h2>Choose your hero!</h2><div class="spacer"></div>
      <div class="cards">
        <button class="card" data-pick="cat"><canvas></canvas><h3>🐱 Cat</h3><p>Pick any colour, tabby or calico!</p><span class="tag">Climbs fences</span></button>
        <button class="card" data-pick="chicken"><canvas></canvas><h3>🐔 Chicken Banana</h3><p class="chk">Shh… it's sleeping. Tap to wake it up!</p><span class="tag">Floats over gaps</span></button>
      </div><div class="spacer"></div><button class="btn big" data-studio>🎨 Someone else? Dog 🐶 Bunny 🐰 Panda 🐼 Fox 🦊 Parrot 🦜 or a Person 🧒</button></div></div>`);
    const [c1, c2] = node.querySelectorAll('canvas');
    this.prevCat = previewCanvas(c1);
    this.prevChicken = previewCanvas(c2);
    node.addEventListener('click', e => {
      if (e.target.closest('[data-studio]')) { Audio.unlock(); Audio.sfx('chime'); this.game.go('studio', { from: 'select', new: true, kind: 'dog' }); return; }
      const pick = e.target.closest('[data-pick]')?.dataset.pick;
      if (!pick) return;
      Audio.unlock();
      if (pick === 'cat') {
        Audio.sfx('meow');
        Save.data.hero = structuredClone(DEFAULT_CAT);
        this.game.go('customise');
      } else if (!this.chickenAwake) {
        this.chickenAwake = true; this.wakeT = 0;
        Audio.sfx('bawk');
        node.querySelector('.chk').textContent = 'BAWK! I\'m awake! 🍌';
        setTimeout(() => {
          if (this.exited) return;
          Save.data.hero = structuredClone(DEFAULT_CHICKEN);
          this.game.go('name');
        }, 1300);
      }
    });
    UI.show(node);
  }

  update(dt) {
    super.update(dt);
    if (this.chickenAwake) this.wakeT += dt;
    const draw = (prev, hero, opts) => prev.draw((ctx, w, h) => {
      const sc = Math.min(w / 90, h / 110);
      drawCharacter(ctx, hero, { x: w / 2 - 6 * sc, y: h - 10, scale: sc, t: this.t, ...opts });
      if (opts.label) text(ctx, opts.label, w / 2 + 30, h * 0.18, { size: 22, color: '#FFE066', width: 5 });
    });
    draw(this.prevCat, DEFAULT_CAT, { anim: 'idle' });
    draw(this.prevChicken, DEFAULT_CHICKEN, {
      anim: this.chickenAwake && this.wakeT < 0.5 ? 'jump' : 'idle',
      sleeping: !this.chickenAwake,
      label: this.chickenAwake ? 'BAWK!' : 'z z z',
    });
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    drawMenuBackground(ctx, w, h, this.t);
  }
}
