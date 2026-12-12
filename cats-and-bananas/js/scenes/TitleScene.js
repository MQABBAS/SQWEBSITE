import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { drawMenuBackground, banana } from '../core/Renderer.js';
import { drawCharacter, DEFAULT_CAT, DEFAULT_CHICKEN } from '../entities/Character.js';
import { UI, el, confirmPanel } from '../ui/UIManager.js';
import { openSettings } from '../ui/Settings.js';
import { toast } from '../ui/Toast.js';

export class TitleScene extends Scene {
  async enter() {
    UI.hud(false);
    const has = !!Save.data.hero?.type;
    const node = el(`<div class="screen"><div class="title-wrap">
      <h1 class="logo"><span class="w1">Cats</span><span class="amp">and</span><span class="w2">Bananas</span></h1>
      <p class="tagline">A cosy escape adventure 🍌</p>
      <div class="row">
        ${has ? '<button class="btn big green pulse" data-a="continue">▶ Continue</button><button class="btn ghost" data-a="new">New game</button>'
              : '<button class="btn big green pulse" data-a="play">▶ Tap to Play</button>'}
        <button class="btn icon" data-a="settings" aria-label="Settings">⚙️</button>
      </div>
      <div class="games-row"><span class="games-chip">🎮 More games</span>
        <button class="btn blue" data-a="rally">🏁 Hill Rally</button>
        <button class="btn green" data-a="build">🧱 My Build World</button>
      </div></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      Audio.unlock(); Audio.sfx('boop'); Audio.music('title');
      if (a === 'play') this.game.go('select');
      if (a === 'continue') this.game.go('map');
      if (a === 'new') confirmPanel('Start a brand new game? Your old progress will be erased.', () => { Save.reset(); this.game.go('select'); });
      if (a === 'settings') openSettings({ onReset: () => this.game.go('title') });
      if (a === 'rally' || a === 'build') {
        if (Save.data.hero?.type) { this.game.go(a, { from: 'title' }); return; }
        // no hero yet: make one first, then go straight to the game they picked
        Save.data.afterHero = a; Save.write();
        toast('First, make your hero! 🐱🐔', 'gold');
        this.game.go('select');
      }
    });
    UI.show(node);
    this.bananas = Array.from({ length: 14 }, () => this.newBanana(true));
  }

  newBanana(any) {
    const w = this.game.view.w;
    return { x: Math.random() * w, y: any ? Math.random() * 540 : -30, vy: 40 + Math.random() * 50, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 2, s: 0.8 + Math.random() * 0.7 };
  }

  update(dt) {
    super.update(dt);
    for (const b of this.bananas) {
      b.y += b.vy * dt; b.rot += b.vr * dt;
      if (b.y > 580) Object.assign(b, this.newBanana(false));
    }
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    drawMenuBackground(ctx, w, h, this.t);
    for (const b of this.bananas) banana(ctx, b.x, b.y, b.s, b.rot);
    const hero = Save.data.hero;
    drawCharacter(ctx, hero?.type === 'cat' ? hero : DEFAULT_CAT, { x: w * 0.13, y: h - 40, scale: 1.7, t: this.t, anim: 'idle', cos: hero?.type === 'cat' ? Save.data.cosmetics.equipped : {} });
    drawCharacter(ctx, DEFAULT_CHICKEN, { x: w * 0.87, y: h - 40, scale: 1.7, facing: -1, t: this.t + 1, anim: 'idle', cos: hero?.type === 'chicken' ? Save.data.cosmetics.equipped : {} });
  }
}
