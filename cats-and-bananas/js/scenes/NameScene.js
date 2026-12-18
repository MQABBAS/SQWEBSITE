import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { drawMenuBackground } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { UI, el } from '../ui/UIManager.js';

const NAMES = {
  cat: ['Whiskers', 'Mango', 'Biscuit', 'Luna', 'Tiger', 'Pebbles', 'Nimbus', 'Pickle', 'Mochi', 'Sunny'],
  chicken: ['Nugget', 'Peely', 'Sunny', 'Clucky', 'Banjo', 'Puddin', 'Yolko', 'Split'],
};

// Step 3: name your hero, then start Level 1.
export class NameScene extends Scene {
  async enter() {
    UI.hud(false);
    this.hero = Save.data.hero;
    const node = el(`<div class="screen"><div class="panel center" style="width:min(520px,94vw);background:rgba(255,246,229,.95)">
      <h2>What's your hero's name?</h2><div class="spacer"></div>
      <input class="name-input" maxlength="14" placeholder="Type a name…" autocomplete="off">
      <div class="spacer"></div>
      <div class="row"><button class="btn ghost" data-rand>🎲 Random name</button><button class="btn big green" data-go>Let's go! ▶</button></div>
    </div></div>`);
    const input = node.querySelector('input');
    input.value = this.hero.name || '';
    const list = NAMES[this.hero.type] || NAMES.cat;
    node.querySelector('[data-rand]').onclick = () => { input.value = list[Math.floor(Math.random() * list.length)]; Audio.sfx('pop'); };
    const go = () => {
      const name = input.value.trim().replace(/\s+/g, ' ').slice(0, 14) || list[Math.floor(Math.random() * list.length)];
      this.hero.name = name;
      Save.write();
      Audio.sfx('chime');
      const dest = Save.data.afterHero;
      if (dest && dest !== 'town') { delete Save.data.afterHero; Save.write(); this.game.go(dest, { from: 'title' }); return; }
      if (dest) { delete Save.data.afterHero; Save.write(); }
      // a brand-new player starts the welcome tour in their new home
      this.game.go(Save.data.myWorld?.onboard?.started ? 'hub' : 'town', { first: true });
    };
    node.querySelector('[data-go]').onclick = go;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    UI.show(node);
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    drawMenuBackground(ctx, w, h, this.t, { sky: ['#CDEBFF', '#FFF1D6'] });
    drawCharacter(ctx, this.hero, { x: w * 0.12, y: h - 30, scale: 1.8, t: this.t, anim: 'idle' });
  }
}
