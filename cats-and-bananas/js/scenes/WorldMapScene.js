import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { OUTLINE as OUT, drawMenuBackground, ell } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { openShop } from '../ui/Shop.js';
import { openWardrobe } from '../ui/Wardrobe.js';
import { openSettings } from '../ui/Settings.js';
import { openPetDen } from '../ui/PetDen.js';
import { openJournal } from '../ui/Journal.js';

export const LEVELS = [
  { n: 1, name: 'The Green Capsule', icon: '🧪', pos: [0.13, 0.66], playable: true },
  { n: 2, name: 'Whispering Forest', icon: '🌲', pos: [0.32, 0.42], playable: true },
  { n: 3, name: 'Sunny Shore', icon: '🏖️', pos: [0.5, 0.7], playable: true },
  { n: 4, name: 'Starlight Mountain', icon: '🌌', pos: [0.69, 0.38], playable: true },
  { n: 5, name: 'Home Sweet Lab', icon: '🏡', pos: [0.87, 0.64], playable: true },
];

export class WorldMapScene extends Scene {
  async enter() {
    UI.hud(false);
    Audio.music('map');
    const s = Save.data;
    if (!s.hero) { this.game.go('title'); return; }
    const nodes = LEVELS.map(L => {
      const done = s.levelsDone.includes(L.n);
      const open = L.playable && L.n <= s.levelUnlocked;
      return `<button class="map-node ${done ? 'done' : ''} ${open ? 'open' : 'locked'}" data-n="${L.n}" style="left:${L.pos[0] * 100}%;top:${L.pos[1] * 100}%">
        <span class="bubble" style="position:relative">${open || done ? L.icon : '🔒'}</span><span class="label">${L.n}. ${esc(L.name)}</span><span class="stars">${[1, 2, 3].map(k => `<i class="${(s.stars?.[L.n] || 0) >= k ? '' : 'dim'}">⭐</i>`).join('')}</span></button>`;
    }).join('');
    const node = el(`<div class="screen" style="padding:0">
      <div class="map-top"><span class="hero-name"></span><span class="pill">🪙 ${s.coins}</span><span class="pill">❤️ ${s.hearts}</span><span class="grow"></span>
        <button class="btn small" data-a="shop">🛒 Shop</button><button class="btn small pink" data-a="wardrobe">👗 Wardrobe</button><button class="btn small" data-a="pets">🐾 Pets</button><button class="btn small" data-a="journal">📖 Journal</button>${s.endingSeen || s.house.owned.length ? '<button class="btn small green" data-a="house">🏠 House</button>' : ''}<button class="btn small icon ghost" data-a="settings" aria-label="Settings">⚙️</button></div>
      ${nodes}
      <div class="map-hint">${s.endingSeen ? 'You saved everyone! Replay any level to earn all the ⭐' : 'Tap a level to play! ⭐ = finish · find every coin · find the lab note'}</div></div>`);
    node.querySelector('.hero-name').textContent = `${s.hero.type === 'chicken' ? '🐔' : '🐱'} ${s.hero.name}`;
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a) {
        Audio.sfx('boop');
        if (a === 'shop') openShop(() => this.game.go('map'));
        if (a === 'wardrobe') openWardrobe();
        if (a === 'pets') openPetDen();
        if (a === 'journal') openJournal();
        if (a === 'house') this.game.go('house');
        if (a === 'settings') openSettings({ onReset: () => this.game.go('title') });
        return;
      }
      const n = +e.target.closest('[data-n]')?.dataset.n;
      if (!n) return;
      const L = LEVELS[n - 1];
      if (!L.playable) { Audio.sfx('oops'); toast(`${L.icon} ${L.name} is coming soon!`); return; }
      Audio.sfx('chime');
      this.game.go('level', { level: n });
    });
    UI.show(node);
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    drawMenuBackground(ctx, w, h, this.t, { sky: ['#9ED8FF', '#E8F6FF'], hills: ['#BDE8B5', '#9EDB95', '#7FD17A'] });
    // regions
    const regionCols = ['rgba(124,232,163,.35)', 'rgba(93,187,99,.35)', 'rgba(255,227,163,.6)', 'rgba(183,156,255,.35)', 'rgba(255,179,199,.4)'];
    LEVELS.forEach((L, i) => { ctx.fillStyle = regionCols[i]; ell(ctx, L.pos[0] * w, L.pos[1] * h + 20, 110, 60); ctx.fill(); });
    // dotted path
    ctx.strokeStyle = '#FFF6E5'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath();
    LEVELS.forEach((L, i) => {
      const x = L.pos[0] * w, y = L.pos[1] * h;
      if (!i) ctx.moveTo(x, y); else { const p = LEVELS[i - 1]; ctx.quadraticCurveTo((p.pos[0] * w + x) / 2, Math.min(p.pos[1], L.pos[1]) * h - 40, x, y); }
    });
    ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.setLineDash([2, 18]); ctx.stroke(); ctx.setLineDash([]);
    // hero standing by the next level
    const s = Save.data;
    const L = LEVELS[Math.max(1, Math.min(s.levelUnlocked, 5)) - 1];
    const side = L.n === 5 ? -1 : 1;
    if (s.hero) drawCharacter(ctx, s.hero, { x: L.pos[0] * w + 78 * side, y: L.pos[1] * h + 20, scale: 1.1, t: this.t, anim: 'idle', facing: -side, cos: s.cosmetics.equipped });
  }
}
