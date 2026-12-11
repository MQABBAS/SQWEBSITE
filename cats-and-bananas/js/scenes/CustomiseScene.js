import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { drawMenuBackground } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { UI, el } from '../ui/UIManager.js';
import { previewCanvas } from '../ui/Preview.js';

const PRESETS = ['#F4A340', '#2E2A33', '#FFFFFF', '#9AA0A6', '#C68B59', '#F7D9A8', '#FFB3C7', '#8EC5FF', '#B79CFF', '#7CE8A3'];

// Step 2 (cats only): pattern + any colours.
export class CustomiseScene extends Scene {
  async enter() {
    UI.hud(false);
    this.hero = Save.data.hero;
    const node = el(`<div class="screen"><div class="customise">
      <div class="panel preview-panel"><canvas></canvas><button class="btn small ghost" data-rand>🎲 Surprise me!</button>
        <div class="row"><button class="btn ghost" data-back>◀ Back</button><button class="btn green" data-next>Next ▶</button></div></div>
      <div class="panel options-panel"><h2>Design your cat</h2><div class="opts"></div></div>
    </div></div>`);
    this.prev = previewCanvas(node.querySelector('canvas'));
    this.opts = node.querySelector('.opts');
    node.addEventListener('click', e => this.onClick(e));
    node.addEventListener('input', e => {
      const k = e.target.dataset.color;
      if (k) { this.hero.colors[k] = e.target.value; this.renderOpts(false); }
    });
    this.renderOpts();
    UI.show(node);
  }

  colorRow(key, label) {
    const cur = this.hero.colors[key].toLowerCase();
    return `<h3>${label}</h3><div class="swatches">` +
      PRESETS.map(c => `<button class="swatch ${c.toLowerCase() === cur ? 'sel' : ''}" style="background:${c}" data-key="${key}" data-c="${c}" aria-label="${c}"></button>`).join('') +
      `<label class="color-pick" title="Any colour!"><input type="color" data-color="${key}" value="${cur}"></label></div>`;
  }

  renderOpts(full = true) {
    const p = this.hero.pattern;
    let html = `<h3>Pattern</h3><div class="seg">` +
      [['plain', 'Plain'], ['tabby', 'Tabby'], ['calico', 'Calico']].map(([k, l]) => `<button class="${p === k ? 'sel' : ''}" data-pat="${k}">${l}</button>`).join('') + '</div>';
    html += this.colorRow('main', '🎨 Fur colour');
    if (p === 'tabby') html += this.colorRow('second', '〰️ Stripe colour');
    if (p === 'calico') html += this.colorRow('second', '🟠 Patch colour 1') + this.colorRow('third', '⚫ Patch colour 2');
    if (full) this.opts.innerHTML = html;
    else {
      // keep the native colour picker open while dragging: only update swatch highlights
      this.opts.querySelectorAll('.swatch').forEach(s => s.classList.toggle('sel', s.dataset.c.toLowerCase() === this.hero.colors[s.dataset.key].toLowerCase()));
    }
  }

  onClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.pat) { this.hero.pattern = b.dataset.pat; Audio.sfx('boop'); this.renderOpts(); }
    else if (b.dataset.c) { this.hero.colors[b.dataset.key] = b.dataset.c; Audio.sfx('pop'); this.renderOpts(); }
    else if (b.hasAttribute('data-rand')) {
      const r = () => PRESETS[Math.floor(Math.random() * PRESETS.length)];
      this.hero.pattern = ['plain', 'tabby', 'calico'][Math.floor(Math.random() * 3)];
      this.hero.colors = { main: r(), second: r(), third: r() };
      Audio.sfx('meow'); this.renderOpts();
    }
    else if (b.hasAttribute('data-back')) { Audio.sfx('boop'); this.game.go('select'); }
    else if (b.hasAttribute('data-next')) { Audio.sfx('chime'); Save.write(); this.game.go('name'); }
  }

  update(dt) {
    super.update(dt);
    this.prev.draw((ctx, w, h) => {
      const sc = Math.min(w / 90, h / 110);
      drawCharacter(ctx, this.hero, { x: w / 2 - 6 * sc, y: h - 12, scale: sc, t: this.t, anim: 'idle' });
    });
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    drawMenuBackground(ctx, w, h, this.t, { sky: ['#FFD1DE', '#FFF1D6'] });
  }
}
