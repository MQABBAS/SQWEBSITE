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
import { drawGlim } from '../entities/SpaceFolk.js';

let SKY;
function drawSpaceMap(ctx, w, h, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0B0A2E'); g.addColorStop(1, '#3A2A78');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  SKY = SKY || Array.from({ length: 140 }, (_, i) => ({ x: (Math.sin(i * 91.7) + 1) / 2, y: (Math.sin(i * 47.3) + 1) / 2, s: 0.6 + (i % 3) * 0.6, p: i }));
  ctx.fillStyle = '#fff';
  for (const s of SKY) { ctx.globalAlpha = 0.45 + Math.sin(t * 2 + s.p) * 0.35; ell(ctx, s.x * w, s.y * h, s.s, s.s); ctx.fill(); }
  ctx.globalAlpha = 1;
  // home (Earth) at the bottom left, the planets as islands in the sky
  ctx.fillStyle = '#4FA8E8'; ell(ctx, w * 0.04, h * 1.02, 120, 120); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#7FD17A'; ell(ctx, w * 0.06, h * 0.95, 40, 20); ctx.fill();
  const P = [[0.18, 0.62, 70, '#D8D5EA'], [0.5, 0.42, 86, '#FF8FC8'], [0.82, 0.64, 76, '#6A4A9E']];
  P.forEach(([x, y, r, c]) => { ctx.fillStyle = c; ell(ctx, x * w, y * h + 34, r, r * 0.55); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); });
  drawGlim(ctx, w * 0.62, h * 0.86 + Math.sin(t * 2) * 6, t, { scale: 1, happy: true });
}

export const LEVELS = [
  { n: 1, name: 'The Green Capsule', icon: '🧪', pos: [0.13, 0.66], playable: true },
  { n: 2, name: 'Whispering Forest', icon: '🌲', pos: [0.32, 0.42], playable: true },
  { n: 3, name: 'Sunny Shore', icon: '🏖️', pos: [0.5, 0.7], playable: true },
  { n: 4, name: 'Starlight Mountain', icon: '🌌', pos: [0.69, 0.38], playable: true },
  { n: 5, name: 'Home Sweet Lab', icon: '🏡', pos: [0.87, 0.64], playable: true },
  { n: 6, name: 'The Moon', icon: '🌙', pos: [0.18, 0.62], playable: true, ch: 2 },
  { n: 7, name: 'Planet Bloop', icon: '🪐', pos: [0.5, 0.42], playable: true, ch: 2 },
  { n: 8, name: 'Gloom Mothership', icon: '👑', pos: [0.82, 0.64], playable: true, ch: 2 },
];
const chap = n => (n > 5 ? 2 : 1);

export class WorldMapScene extends Scene {
  async enter() {
    UI.hud(false);
    Audio.music('map');
    const s = Save.data;
    if (!s.hero) { this.game.go('title'); return; }
    if (s.levelsDone.includes(5) && s.levelUnlocked < 6) { s.levelUnlocked = 6; Save.write(); }
    const ch2 = s.levelUnlocked >= 6;
    this.ch = ch2 ? (this.data.chapter || (s.mapChapter ?? 2)) : 1;
    s.mapChapter = this.ch;
    this.levels = LEVELS.filter(L => chap(L.n) === this.ch);
    if (this.ch === 2) Audio.music('space');
    const nodes = this.levels.map(L => {
      const done = s.levelsDone.includes(L.n);
      const open = L.playable && L.n <= s.levelUnlocked;
      return `<button class="map-node ${done ? 'done' : ''} ${open ? 'open' : 'locked'}" data-n="${L.n}" style="left:${L.pos[0] * 100}%;top:${L.pos[1] * 100}%">
        <span class="bubble" style="position:relative">${open || done ? L.icon : '🔒'}</span><span class="label">${L.n}. ${esc(L.name)}</span><span class="stars">${[1, 2, 3].map(k => `<i class="${(s.stars?.[L.n] || 0) >= k ? '' : 'dim'}">⭐</i>`).join('')}</span></button>`;
    }).join('');
    const node = el(`<div class="screen" style="padding:0">
      <div class="map-top"><span class="hero-name"></span><span class="pill">🪙 ${s.coins}</span><span class="pill">❤️ ${s.hearts}</span><span class="grow"></span>
        <button class="btn small" data-a="shop">🛒 Shop</button><button class="btn small pink" data-a="wardrobe">👗 Wardrobe</button><button class="btn small" data-a="pets">🐾 Pets</button><button class="btn small" data-a="journal">📖 Journal</button>${s.endingSeen || s.house.owned.length ? '<button class="btn small green" data-a="house">🏠 House</button>' : ''}<button class="btn small icon ghost" data-a="settings" aria-label="Settings">⚙️</button></div>
      ${ch2 ? `<div class="chapter-tabs"><button class="btn small ${this.ch === 1 ? 'sel' : 'ghost'}" data-a="ch1">🍌 Chapter 1</button><button class="btn small ${this.ch === 2 ? 'sel' : 'ghost'}" data-a="ch2">🚀 Chapter 2</button>${this.ch === 2 && s.story?.intro ? '<button class="btn small ghost" data-a="story">📖 Story</button>' : ''}</div>` : ''}
      ${nodes}
      <div class="map-hint">${this.ch === 2 ? (s.chapter2Done ? 'The colours are home! Replay any level to earn all the ⭐' : '🚀 Chapter 2: The Gloom Crown · help Princess Glim save Planet Bloop!') : s.endingSeen ? (ch2 ? 'A new adventure is waiting in 🚀 Chapter 2!' : 'You saved everyone! Replay any level to earn all the ⭐') : 'Tap a level to play! ⭐ = finish · find every coin · find the lab note'}</div></div>`);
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
        if (a === 'ch1' || a === 'ch2') this.game.go('map', { chapter: a === 'ch1' ? 1 : 2 });
        if (a === 'story') this.game.go('story', { id: 'intro' });
        return;
      }
      const n = +e.target.closest('[data-n]')?.dataset.n;
      if (!n) return;
      const L = LEVELS[n - 1];
      if (!L.playable) { Audio.sfx('oops'); toast(`${L.icon} ${L.name} is coming soon!`); return; }
      Audio.sfx('chime');
      if (n === 6 && !s.story?.intro) { this.game.go('story', { id: 'intro' }); return; }
      this.game.go('level', { level: n });
    });
    UI.show(node);
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    const LV = this.levels || LEVELS.slice(0, 5);
    if (this.ch === 2) drawSpaceMap(ctx, w, h, this.t);
    else drawMenuBackground(ctx, w, h, this.t, { sky: ['#9ED8FF', '#E8F6FF'], hills: ['#BDE8B5', '#9EDB95', '#7FD17A'] });
    // regions
    const regionCols = this.ch === 2 ? ['rgba(216,213,234,.35)', 'rgba(255,143,200,.35)', 'rgba(155,89,230,.4)'] : ['rgba(124,232,163,.35)', 'rgba(93,187,99,.35)', 'rgba(255,227,163,.6)', 'rgba(183,156,255,.35)', 'rgba(255,179,199,.4)'];
    LV.forEach((L, i) => { ctx.fillStyle = regionCols[i]; ell(ctx, L.pos[0] * w, L.pos[1] * h + 20, 110, 60); ctx.fill(); });
    // dotted path
    ctx.strokeStyle = '#FFF6E5'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath();
    LV.forEach((L, i) => {
      const x = L.pos[0] * w, y = L.pos[1] * h;
      if (!i) ctx.moveTo(x, y); else { const p = LV[i - 1]; ctx.quadraticCurveTo((p.pos[0] * w + x) / 2, Math.min(p.pos[1], L.pos[1]) * h - 40, x, y); }
    });
    ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.setLineDash([2, 18]); ctx.stroke(); ctx.setLineDash([]);
    // hero standing by the next level
    const s = Save.data;
    const L = LV.find(l => l.n === s.levelUnlocked) || (s.levelUnlocked > LV[LV.length - 1].n ? LV[LV.length - 1] : LV[0]);
    const side = L === LV[LV.length - 1] ? -1 : 1;
    if (s.hero) drawCharacter(ctx, s.hero, { x: L.pos[0] * w + 78 * side, y: L.pos[1] * h + 20, scale: 1.1, t: this.t, anim: 'idle', facing: -side, cos: s.cosmetics.equipped });
  }
}
