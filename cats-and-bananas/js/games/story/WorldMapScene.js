import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, drawMenuBackground, ell } from '../../core/Renderer.js';
import { drawCharacter, heroIcon } from '../../entities/Character.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { openShop } from '../../ui/Shop.js';
import { openWardrobe } from '../../ui/Wardrobe.js';
import { openSettings } from '../../ui/Settings.js';
import { openPetDen } from '../../ui/PetDen.js';
import { openJournal } from '../../ui/Journal.js';
import { drawGlim } from '../../entities/SpaceFolk.js';
import { blockSprite } from '../../systems/Blocks.js';
import { drawMortar, drawGrumblock } from '../../entities/BlockFolk.js';
import { backLabel } from '../../hub/nav.js';
import { coinPill } from '../../ui/AdOffers.js';

let backTo = 'hub';   // where the map's back button goes (the menu or the island), kept while you play levels

// 🧱 Chapter 3 map: floating blocky islands over the sea
function drawBlockMap(ctx, w, h, t, done) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8FD3FF'); g.addColorStop(1, '#E8F7FF');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.translate(w * 0.88, 70); ctx.rotate(t * 0.1); ctx.fillStyle = '#FFE680'; ctx.fillRect(-26, -26, 52, 52); ctx.restore();
  for (let i = 0; i < 6; i++) { const cx = ((i * 260 + t * 12) % (w + 300)) - 150, cy = 50 + (i % 3) * 36; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(cx, cy, 110, 22); ctx.fillRect(cx + 24, cy - 16, 56, 18); }
  ctx.fillStyle = '#7FC8FF'; ctx.fillRect(0, h * 0.84, w, h * 0.16);
  const T = 26;
  for (const L of LEVELS.filter(L => L.ch === 3)) {
    const x = L.pos[0] * w, y = L.pos[1] * h + 34;
    const top = { 9: 'grass', 10: 'stone', 11: 'cloud', 12: 'sand', 13: 'brick' }[L.n], fill = { 9: 'dirt', 10: 'stone', 11: 'dirt', 12: 'sandstone', 13: 'cobble' }[L.n];
    for (let k = -3; k < 3; k++) ctx.drawImage(blockSprite(top), x + k * T, y, T, T);
    for (let k = -2; k < 2; k++) ctx.drawImage(blockSprite(fill), x + k * T, y + T, T, T);
    ctx.drawImage(blockSprite(fill), x - T / 2, y + T * 2, T, T);
  }
  drawMortar(ctx, w * 0.05, h * 0.9, t, { scale: 0.8, happy: true });
  drawGrumblock(ctx, w * 0.95, h * 0.95, t, { scale: 0.32, facing: -1, mood: done ? 'happy' : 'grumpy', shards: 0 });
}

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
  { n: 9, name: 'Cubehaven Meadow', icon: '🌳', pos: [0.12, 0.62], playable: true, ch: 3 },
  { n: 10, name: 'Glimmer Caves', icon: '💎', pos: [0.31, 0.4], playable: true, ch: 3 },
  { n: 11, name: 'Sky Islands', icon: '☁️', pos: [0.5, 0.62], playable: true, ch: 3 },
  { n: 12, name: 'Sunstone Ruins', icon: '🏜️', pos: [0.69, 0.4], playable: true, ch: 3 },
  { n: 13, name: "Grumblock's Fortress", icon: '🗿', pos: [0.86, 0.6], playable: true, ch: 3 },
  // ⭐ bonus levels: on a chapter's map, off the main path, playable any time
  { n: 14, name: 'Za Nin', icon: '🏮', pos: [0.5, 0.36], playable: true, ch: 1, bonus: true },
];
export const chap = n => LEVELS[n - 1]?.ch || (n > 8 ? 3 : n > 5 ? 2 : 1);

export class WorldMapScene extends Scene {
  async enter() {
    UI.hud(false);
    Audio.music('map');
    const s = Save.data;
    if (!s.hero) { this.game.go('title'); return; }
    if (this.data.from === 'title' || this.data.from === 'hub') backTo = this.data.from;
    if (s.levelsDone.includes(5) && s.levelUnlocked < 6) { s.levelUnlocked = 6; Save.write(); }
    if (s.levelsDone.includes(8) && s.levelUnlocked < 9) { s.levelUnlocked = 9; Save.write(); }
    // 🔓 for now every chapter and every level is open to everyone (play in any order)
    const ALL_OPEN = true;
    const ch2 = ALL_OPEN || s.levelUnlocked >= 6, ch3 = ALL_OPEN || s.levelUnlocked >= 9;
    const maxCh = ch3 ? 3 : ch2 ? 2 : 1;
    this.ch = Math.min(maxCh, this.data.chapter || (s.mapChapter ?? maxCh));
    s.mapChapter = this.ch;
    this.levels = LEVELS.filter(L => chap(L.n) === this.ch);
    if (this.ch === 2) Audio.music('space');
    if (this.ch === 3) Audio.music('cubehaven');
    const storyId = { 1: 'ch1intro', 2: 'intro', 3: 'ch3intro' }[this.ch];
    const nodes = this.levels.map(L => {
      const done = s.levelsDone.includes(L.n);
      const open = L.playable && (ALL_OPEN || L.bonus || L.n <= s.levelUnlocked);
      return `<button class="map-node ${done ? 'done' : ''} ${open ? 'open' : 'locked'}${L.bonus ? ' bonus' : ''}" data-n="${L.n}" style="left:${L.pos[0] * 100}%;top:${L.pos[1] * 100}%">
        <span class="bubble" style="position:relative">${open || done ? L.icon : '🔒'}</span><span class="label">${L.bonus ? '⭐ Bonus' : L.n + '.'} ${esc(L.name)}</span><span class="stars">${[1, 2, 3].map(k => `<i class="${(s.stars?.[L.n] || 0) >= k ? '' : 'dim'}">⭐</i>`).join('')}</span></button>`;
    }).join('');
    const node = el(`<div class="screen" style="padding:0">
      <div class="map-top"><span class="hero-name"></span>${coinPill()}<span class="pill">❤️ ${s.hearts}</span><span class="grow"></span>
        <button class="btn small" data-a="shop">🛒 Shop</button><button class="btn small pink" data-a="wardrobe">👗 Wardrobe</button><button class="btn small" data-a="pets">🐾 Pets</button><button class="btn small" data-a="journal">📖 Journal</button><button class="btn small blue" data-a="island">${backLabel(backTo)}</button>${s.endingSeen || s.house.owned.length ? '<button class="btn small green" data-a="house">🏠 House</button>' : ''}<button class="btn small icon ghost" data-a="settings" aria-label="Settings">⚙️</button></div>
      ${ch2 ? `<div class="chapter-tabs"><button class="btn small ${this.ch === 1 ? 'sel' : 'ghost'}" data-a="ch1">🍌 Chapter 1</button><button class="btn small ${this.ch === 2 ? 'sel' : 'ghost'}" data-a="ch2">🚀 Chapter 2</button>${ch3 ? `<button class="btn small ${this.ch === 3 ? 'sel' : 'ghost'}" data-a="ch3">🧱 Chapter 3</button>` : ''}${storyId && s.story?.[storyId] ? '<button class="btn small ghost" data-a="story">📖 Story</button>' : ''}${this.ch === 3 && s.levelsDone.includes(9) ? '<button class="btn small green" data-a="build">🧱 My Build World</button>' : ''}</div>` : ''}
      ${nodes}
      <div class="map-hint">${this.ch === 3 ? (s.chapter3Done ? 'Cubehaven is rebuilt! Build anything you like in 🧱 My Build World' : s.levelsDone.includes(9) ? '🧱 Chapter 3: The Builder\'s Heart · find all 4 shards! Try 🧱 My Build World too' : "🧱 Chapter 3: The Builder's Heart · build, mine and craft to save Cubehaven!") : this.ch === 2 ? (s.chapter2Done ? 'The colours are home! Replay any level to earn all the ⭐' : '🚀 Chapter 2: The Gloom Crown · help Princess Glim save Planet Bloop!') : s.endingSeen ? (ch2 ? 'A new adventure is waiting in 🚀 Chapter 2!' : 'You saved everyone! Replay any level to earn all the ⭐') : 'Tap a level to play! ⭐ = finish · find every coin · find the lab note'}</div></div>`);
    node.querySelector('.hero-name').textContent = `${heroIcon(s.hero)} ${s.hero.name}`;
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
        if (a === 'ch1' || a === 'ch2' || a === 'ch3') this.game.go('map', { chapter: +a[2] });
        if (a === 'story') this.game.go('story', { id: storyId, replay: true });
        if (a === 'build') this.game.go('build');
        if (a === 'island') this.game.go(backTo);
        return;
      }
      const n = +e.target.closest('[data-n]')?.dataset.n;
      if (!n) return;
      const L = LEVELS[n - 1];
      if (!L.playable) { Audio.sfx('oops'); toast(`${L.icon} ${L.name} is coming soon!`); return; }
      Audio.sfx('chime');
      if (n === 1 && !s.story?.ch1intro) { this.game.go('story', { id: 'ch1intro' }); return; }
      if (n === 6 && !s.story?.intro) { this.game.go('story', { id: 'intro' }); return; }
      if (n === 9 && !s.story?.ch3intro) { this.game.go('story', { id: 'ch3intro' }); return; }
      this.game.go('level', { level: n });
    });
    UI.show(node);
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    const LV = (this.levels || LEVELS.slice(0, 5)).filter(L => !L.bonus);
    if (this.ch === 3) drawBlockMap(ctx, w, h, this.t, Save.data.chapter3Done);
    else if (this.ch === 2) drawSpaceMap(ctx, w, h, this.t);
    else drawMenuBackground(ctx, w, h, this.t, { sky: ['#9ED8FF', '#E8F6FF'], hills: ['#BDE8B5', '#9EDB95', '#7FD17A'] });
    // regions
    const regionCols = this.ch === 3 ? ['rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)'] : this.ch === 2 ? ['rgba(216,213,234,.35)', 'rgba(255,143,200,.35)', 'rgba(155,89,230,.4)'] : ['rgba(124,232,163,.35)', 'rgba(93,187,99,.35)', 'rgba(255,227,163,.6)', 'rgba(183,156,255,.35)', 'rgba(255,179,199,.4)'];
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
