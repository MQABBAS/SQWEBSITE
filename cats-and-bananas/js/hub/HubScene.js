// 🏝️ Banana Island: the home of Party World. Every building is a game. Your hero and pet
// live here, and the island grows (palms, fountain, lighthouse…) as you earn ⭐ Banana Stars.
import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { OUTLINE as OUT, ell, rr, star, cloud, banana, shade } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { drawPet } from '../entities/Critters.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { openShop } from '../ui/Shop.js';
import { openWardrobe } from '../ui/Wardrobe.js';
import { openSettings } from '../ui/Settings.js';
import { openPetDen } from '../ui/PetDen.js';
import { openJournal } from '../ui/Journal.js';
import { Platform } from '../platform/Platform.js';
import { GAMES, gameById, isleOf } from './GameRegistry.js';
import { Stars, DECOR } from './Stars.js';
import { AgeMode } from './AgeMode.js';
import { openProfiles } from './Profiles.js';

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);

// where each game's building stands (fractions of the screen; y = the building's base)
const SPOTS = {
  story: [0.19, 0.5], rally: [0.37, 0.4], build: [0.63, 0.4], dash: [0.81, 0.5],
  blockpop: [0.13, 0.78], arcade: [0.32, 0.7], doodle: [0.68, 0.7], party: [0.87, 0.78],
  // 🌴 Sunny Isle
  garden: [0.22, 0.6], bridge: [0.44, 0.42], obby: [0.68, 0.42], guess: [0.84, 0.66],
};
const ISLES = { 1: { name: 'Banana Island', icon: '🏝️' }, 2: { name: 'Sunny Isle', icon: '🌴' } };
const hubSave = () => (Save.data.games.hub ||= { bonus: 0, seen: 0, daily: {} });
const HOME = [0.5, 0.86];

export class HubScene extends Scene {
  async enter() {
    UI.hud(false);
    Audio.music('map');
    const s = Save.data;
    if (!s.hero) { this.game.go('select'); return; }
    this.sync = Stars.sync();
    this.decor = Stars.decor();
    this.isle = ISLES[this.data?.isle] ? this.data.isle : ISLES[hubSave().isle] ? hubSave().isle : 1;
    if (hubSave().isle !== this.isle) { hubSave().isle = this.isle; Save.write(); }
    this.hx = HOME[0]; this.hy = HOME[1]; this.target = null; this.facing = 1;
    this.render();
    if (this.sync.gained > 0 && !this.sync.firstVisit) setTimeout(() => !this.exited && toast(`⭐ +${this.sync.gained} Banana Stars!`, 'gold'), 500);
    for (const d of this.sync.fresh) setTimeout(() => !this.exited && toast(`🏝️ New on your island: ${d.name}!`, 'good'), 1300);
  }

  render() {
    const s = Save.data, mode = AgeMode.mode, daily = Stars.daily(), next = Stars.next();
    const here = GAMES.filter(g => isleOf(g) === this.isle);
    const other = this.isle === 1 ? 2 : 1;
    const nodes = here.map(g => {
      const [x, y] = SPOTS[g.id] || [0.5, 0.5];
      const newbie = g.id === 'story' && !s.levelsDone.length;
      return `<button class="hub-node ${g.scene ? '' : 'soon'} ${newbie ? 'start' : ''}" data-g="${g.id}" style="left:${x * 100}%;top:${y * 100}%" aria-label="${esc(g.name)}${g.scene ? '' : ' (coming soon)'}">
        <span class="label">${g.icon} ${esc(g.name)}${newbie ? ' · start here!' : ''}</span></button>`;
    }).join('');
    const dg = daily.games.map(id => gameById(id));
    const done = daily.games.every(id => daily.played.includes(id));
    const dailyHtml = daily.claimed ? '📅 Daily island challenge done! Come back tomorrow'
      : `📅 Today: play ${dg.map(g => `${daily.played.includes(g.id) ? '✅' : g.icon} ${esc(g.name)}`).join(' + ')} ${done ? '<button class="btn small gold" data-a="claim">Claim ⭐ +' + daily.reward + '</button>' : `for ⭐ +${daily.reward}`}`;
    const node = el(`<div class="screen hub" style="padding:0">
      <div class="map-top">
        <button class="hero-name who" data-a="players" aria-label="Change player"></button>
        <span class="pill">🪙 ${s.coins}</span><span class="pill stars" title="Banana Stars">⭐ ${Save.data.bananaStars}</span><span class="grow"></span>
        <button class="btn small" data-a="shop">🛒 Shop</button><button class="btn small pink" data-a="wardrobe">👗 Wardrobe</button><button class="btn small" data-a="pets">🐾 Pets</button><button class="btn small" data-a="journal">📖 Journal</button><button class="btn small icon ghost" data-a="settings" aria-label="Settings">⚙️</button>
      </div>
      ${nodes}
      <button class="isle-go ${this.isle === 1 ? 'right' : 'left'}" data-a="isle" aria-label="Go to ${ISLES[other].name}">${this.isle === 1 ? `🌉 ${ISLES[2].icon} ${ISLES[2].name} ▶` : `◀ ${ISLES[1].icon} ${ISLES[1].name} 🌉`}</button>
      <div class="hub-bottom"><div class="hub-daily">${dailyHtml}</div>${next ? `<div class="hub-next">Next on your island: <b>${esc(next.name)}</b> at ⭐ ${next.at}</div>` : ''}</div>
    </div>`);
    node.querySelector('.who').textContent = `${s.hero.type === 'chicken' ? '🐔' : '🐱'} ${s.hero.name} · ${mode.icon} ${mode.name} ▾`;
    node.addEventListener('click', e => this.onClick(e));
    UI.show(node);
  }

  onClick(e) {
    const b = e.target.closest('[data-a],[data-g]');
    if (!b) return;
    Audio.sfx('boop');
    const a = b.dataset.a;
    if (a === 'players') openProfiles({ onSwitch: () => this.game.go(Save.data.hero ? 'hub' : 'select'), onNewPlayer: () => this.game.go('select') });
    if (a === 'shop') openShop(() => this.game.go('hub'));
    if (a === 'wardrobe') openWardrobe();
    if (a === 'pets') openPetDen();
    if (a === 'journal') openJournal();
    if (a === 'settings') openSettings({ onReset: () => this.game.go('title') });
    if (a === 'claim') { const n = Stars.claim(); if (n) { Audio.sfx('fanfare'); Platform.haptic('success'); this.game.go('hub'); } }
    if (a === 'isle') this.goIsle(this.isle === 1 ? 2 : 1);
    if (b.dataset.g) this.walkTo(gameById(b.dataset.g));
  }

  goIsle(n) {
    hubSave().isle = n; Save.write();
    Audio.sfx('whoosh');
    this.isle = n; this.target = null;
    this.hx = n === 2 ? 0.08 : 0.92; this.hy = HOME[1] - 0.04; this.facing = n === 2 ? 1 : -1;
    this.walkHome = true;
    this.render();
  }

  walkTo(g) {
    if (!g) return;
    const [x, y] = SPOTS[g.id];
    this.target = { x, y: y + 0.05, g };
    this.facing = x >= this.hx ? 1 : -1;
    if (FAST) this.arrive();
  }

  arrive() {
    const g = this.target?.g; this.target = null;
    if (g) this.openCard(g);
  }

  openCard(g) {
    const players = g.players[1] > 1 ? `👫 1–${g.players[1]} players on one device` : '👤 1 player';
    const node = el(`<div class="screen overlay"><div class="panel has-close center game-card" style="--gc:${g.color}">
      <button class="close-x" aria-label="Close">✕</button>
      <div class="gc-icon">${g.icon}</div><h2>${esc(g.name)}</h2>
      <p>${esc(g.blurb)}</p>
      <p class="muted">${players}${g.freeText ? ' · ' + esc(g.freeText) : ''}</p>
      ${g.scene ? '<button class="btn big green" data-play>▶ Play</button>' : '<p class="tag">🚧 Coming soon! The builders are working on it.</p>'}
    </div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('close-x')) { Audio.sfx('boop'); UI.close(node); return; }
      if (b.hasAttribute('data-play')) {
        Audio.sfx('chime'); Platform.haptic('medium');
        Stars.played(g.id);
        UI.close(node);
        this.game.go(g.scene, { from: 'hub' });
      }
    });
    UI.overlay(node);
  }

  update(dt) {
    super.update(dt);
    if (this.target) {
      const dx = this.target.x - this.hx, dy = this.target.y - this.hy, d = Math.hypot(dx, dy), sp = 0.55 * dt;
      if (d <= sp) { this.hx = this.target.x; this.hy = this.target.y; this.arrive(); }
      else { this.hx += dx / d * sp; this.hy += dy / d * sp; }
    } else if (this.walkHome) {
      // just crossed the bridge: stroll in to the middle
      const dx = HOME[0] - this.hx, dy = HOME[1] - this.hy, d = Math.hypot(dx, dy), sp = 0.45 * dt;
      if (d <= sp || FAST) { this.hx = HOME[0]; this.hy = HOME[1]; this.walkHome = false; }
      else { this.hx += dx / d * sp; this.hy += dy / d * sp; this.facing = dx > 0 ? 1 : -1; }
    }
  }

  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, D = this.decor || new Set();
    // sky and sea
    let g = ctx.createLinearGradient(0, 0, 0, h * 0.3); g.addColorStop(0, '#8FD3FF'); g.addColorStop(1, '#D8F2FF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FFE680'; ell(ctx, w * 0.9, h * 0.09, 34, 34); ctx.fill();
    for (let i = 0; i < 5; i++) cloud(ctx, ((i * 300 + t * 10) % (w + 300)) - 150, 34 + (i % 2) * 34, 0.8);
    if (D.has('rainbow')) {
      ctx.lineWidth = 10;
      ['#FF6B6B', '#FFB35A', '#FFE06B', '#7FD17A', '#6BB8FF', '#B48CFF'].forEach((c, i) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.36, w * 0.36 - i * 10, Math.PI, 0); ctx.stroke(); });
      ctx.globalAlpha = 1;
    }
    g = ctx.createLinearGradient(0, h * 0.24, 0, h); g.addColorStop(0, '#5EC8F2'); g.addColorStop(1, '#2E8FD6');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.24, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const x = ((i * 137 + t * 18) % (w + 80)) - 40, y = h * 0.3 + (i % 5) * h * 0.15;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12, y - 6, x + 24, y); ctx.stroke();
    }
    // the island (Sunny Isle is sandier, with flowers)
    const sunny = this.isle === 2;
    // the bridge to the other side
    bridge(ctx, sunny ? 0 : w * 0.9, h * 0.8, w * 0.1, sunny);
    ctx.fillStyle = sunny ? '#FFE7A8' : '#F7DE9A'; ell(ctx, w * 0.5, h * 0.63, w * 0.49, h * 0.36); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = sunny ? '#A6E07A' : '#8ED66B'; ell(ctx, w * 0.5, h * 0.6, w * 0.45, h * 0.3); ctx.fill();
    ctx.fillStyle = sunny ? '#93D66A' : '#7CC95A'; ell(ctx, w * 0.5, h * 0.56, w * 0.36, h * 0.2); ctx.fill();
    if (sunny) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.2 + (i % 7) * 0.035; ctx.fillStyle = ['#FF8FB1', '#FFE06B', '#fff', '#B79CFF'][i % 4]; ell(ctx, w * (0.5 + Math.cos(a) * r * 1.9), h * (0.6 + Math.sin(a) * r * 1.05), 4, 4); ctx.fill(); }
    // paths from home to each building
    ctx.strokeStyle = '#EED7A0'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    for (const [x, y] of GAMES.filter(gm => isleOf(gm) === this.isle).map(gm => SPOTS[gm.id]).filter(Boolean)) { ctx.beginPath(); ctx.moveTo(w * HOME[0], h * HOME[1]); ctx.quadraticCurveTo(w * 0.5, h * 0.62, w * x, h * (y + 0.02)); ctx.stroke(); }
    ctx.lineCap = 'butt';
    // decorations (unlocked with stars)
    if (D.has('palms') || sunny) [[0.05, 0.62], [0.95, 0.62], [0.27, 0.9], [0.74, 0.9]].forEach(([x, y]) => palm(ctx, w * x, h * y, t));
    if (sunny) { /* Sunny Isle keeps its own decorations simple */ }
    else if (D.has('lighthouse')) lighthouse(ctx, w * 0.965, h * 0.42, t);
    if (!sunny && D.has('fountain')) fountain(ctx, w * 0.5, h * 0.6, t);
    if (!sunny && D.has('statue')) { ctx.save(); ctx.translate(w * 0.5, h * 0.47); banana(ctx, 0, -18, 2.2, -0.4); ctx.restore(); }
    if (D.has('balloon')) balloon(ctx, w * 0.2, h * 0.16 + Math.sin(t) * 6);
    // buildings, back to front
    const list = GAMES.filter(gm => isleOf(gm) === this.isle).map(gm => ({ gm, xy: SPOTS[gm.id] })).filter(o => o.xy).sort((a, b) => a.xy[1] - b.xy[1]);
    for (const { gm, xy } of list) building(ctx, gm, w * xy[0], h * xy[1], t);
    // hero + pet
    const s = Save.data, walking = !!this.target;
    if (s.hero) {
      if (s.pets.active) drawPet(ctx, s.pets.active, w * this.hx - 44 * this.facing, h * this.hy, t, { facing: this.facing, scale: 0.7, anim: walking ? 'walk' : 'idle' });
      drawCharacter(ctx, s.hero, { x: w * this.hx, y: h * this.hy, scale: 0.9, t, anim: walking ? 'walk' : 'idle', facing: this.facing, cos: s.cosmetics.equipped });
    }
    if (D.has('fireworks') && Math.sin(t * 0.7) > 0.3) {
      for (let k = 0; k < 2; k++) {
        const fx = w * (0.3 + 0.4 * k), fy = h * 0.14, r = ((t * 60 + k * 30) % 60);
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ctx.fillStyle = ['#FF6B8B', '#FFE06B', '#7FE3FF'][i % 3]; ell(ctx, fx + Math.cos(a) * r, fy + Math.sin(a) * r, 3, 3); ctx.fill(); }
      }
    }
  }
}

// ---------- island art ----------
function palm(ctx, x, y, t) {
  ctx.strokeStyle = '#8A5A2B'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 30, x + 2, y - 56); ctx.stroke();
  ctx.fillStyle = '#3FAE5A';
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.6 + Math.sin(t + i) * 0.05; ell(ctx, x + 2 + Math.cos(a) * 18, y - 56 + Math.sin(a) * 10, 20, 6, a); ctx.fill(); }
}
function lighthouse(ctx, x, y, t) {
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x - 9, y - 80); ctx.lineTo(x + 9, y - 80); ctx.lineTo(x + 14, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#E94B4B'; ctx.fillRect(x - 12, y - 30, 24, 12); ctx.fillRect(x - 10, y - 60, 20, 10);
  ctx.fillStyle = '#FFE680'; ctx.fillRect(x - 9, y - 94, 18, 14);
  ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 3); ctx.beginPath(); ctx.moveTo(x, y - 87); ctx.lineTo(x - 90, y - 110); ctx.lineTo(x - 90, y - 70); ctx.fill(); ctx.globalAlpha = 1;
}
function fountain(ctx, x, y, t) {
  ctx.fillStyle = '#BFE9FF'; ell(ctx, x, y, 40, 12); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 6; i++) { const p = (t * 1.5 + i / 6) % 1; ell(ctx, x + (i - 2.5) * 6 * p, y - 40 * Math.sin(p * Math.PI), 3, 3); ctx.fill(); }
}
function balloon(ctx, x, y) {
  ctx.fillStyle = '#FF8FB1'; ell(ctx, x, y, 22, 26); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#FFE06B'; ctx.fillRect(x - 3, y - 26, 6, 52);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 10, y + 22); ctx.lineTo(x - 7, y + 38); ctx.moveTo(x + 10, y + 22); ctx.lineTo(x + 7, y + 38); ctx.stroke();
  ctx.fillStyle = '#A0703C'; rr(ctx, x - 9, y + 36, 18, 12, 3); ctx.fill(); ctx.stroke();
}

function bridge(ctx, x, y, bw, flip) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#C98B4F'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.rect(0, -10, bw, 20); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(74,59,42,.5)'; ctx.lineWidth = 2;
  for (let i = 8; i < bw; i += 12) { ctx.beginPath(); ctx.moveTo(i, -10); ctx.lineTo(i, 10); ctx.stroke(); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  for (const yy of [-10, 10]) { ctx.beginPath(); ctx.moveTo(0, yy - 14); ctx.lineTo(bw, yy - 14); ctx.stroke(); }
  ctx.restore();
}

// each game gets its own little building
function building(ctx, g, x, y, t) {
  const c = g.color, soon = !g.scene;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(40,20,0,.18)'; ell(ctx, 0, 0, 52, 10); ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  const box = (bx, by, bw, bh, col, r = 6) => { ctx.fillStyle = col; rr(ctx, bx, by, bw, bh, r); ctx.fill(); ctx.stroke(); };
  const door = () => { ctx.fillStyle = '#7A4E2D'; rr(ctx, -9, -26, 18, 26, [9, 9, 0, 0]); ctx.fill(); ctx.stroke(); };
  switch (g.id) {
    case 'story': // a tall book tower
      box(-34, -78, 68, 78, '#F4E3C3'); box(-40, -96, 80, 20, c); ctx.fillStyle = '#E25C5C'; ctx.fillRect(-34, -60, 68, 8); door();
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-26, -96); ctx.lineTo(0, -124); ctx.lineTo(26, -96); ctx.fill(); ctx.stroke(); break;
    case 'rally': // a garage with a checkered flag
      box(-44, -58, 88, 58, '#E9EEF5'); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-50, -56); ctx.lineTo(0, -82); ctx.lineTo(50, -56); ctx.fill(); ctx.stroke();
      box(-30, -38, 60, 38, '#B9C3D1', 3); for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-30, -38 + i * 7.6); ctx.lineTo(30, -38 + i * 7.6); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(40, -70); ctx.lineTo(40, -110); ctx.stroke();
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { ctx.fillStyle = (i + j) % 2 ? '#222' : '#fff'; ctx.fillRect(40 + i * 6, -110 + j * 6 + Math.sin(t * 5 + i) * 1.5, 6, 6); }
      break;
    case 'build': // a stack of blocks
      [['#8B5A2B', -36, -24], ['#9BE36B', -12, -24], ['#8B8B8B', 12, -24], ['#C9874A', -24, -48], ['#E0C878', 0, -48], ['#9BE36B', -12, -72]].forEach(([col, bx, by]) => box(bx, by, 24, 24, col, 2));
      ctx.fillStyle = '#6B4426'; ctx.fillRect(20, -70, 5, 46); ctx.fillStyle = '#A9A9A9'; ctx.fillRect(14, -76, 18, 8); break;
    case 'dash': // a running-track arch
      ctx.lineWidth = 14; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, -6, 40, Math.PI, 0); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(0, -6, 47, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -6, 33, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(-36, -12, 72, 6); break;
    case 'blockpop': // a puzzle cube house
      box(-34, -64, 68, 64, '#fff');
      [[-30, -60, '#FF8FB1'], [-8, -60, c], [14, -60, '#7FE3D3'], [-30, -38, c], [-8, -38, '#FFE06B'], [14, -38, '#FF8FB1']].forEach(([bx, by, col]) => box(bx, by, 18, 18, col, 3));
      ctx.fillStyle = '#7A4E2D'; rr(ctx, -9, -18, 18, 18, 3); ctx.fill(); ctx.stroke(); break;
    case 'party': // a striped circus tent
      for (let i = -3; i < 3; i++) { ctx.fillStyle = i % 2 ? '#fff' : c; ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(i * 16, 0); ctx.lineTo((i + 1) * 16, 0); ctx.closePath(); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(-48, 0); ctx.lineTo(48, 0); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#FFE06B'; ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(0, -116); ctx.lineTo(16, -110); ctx.lineTo(0, -104); ctx.fill(); ctx.stroke(); break;
    case 'arcade': // an arcade cabinet
      box(-26, -86, 52, 86, c); box(-18, -74, 36, 28, '#1D2A44', 3); ctx.fillStyle = '#7FFFD4'; ctx.fillRect(-12 + (Math.floor(t * 4) % 4) * 6, -66, 6, 6);
      ctx.fillStyle = '#E25C5C'; ell(ctx, -8, -34, 5, 5); ctx.fill(); ctx.fillStyle = '#FFE06B'; ell(ctx, 8, -34, 5, 5); ctx.fill(); break;
    case 'doodle': // a paint pot studio
      box(-36, -56, 72, 56, '#fff'); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-42, -54); ctx.quadraticCurveTo(0, -96, 42, -54); ctx.fill(); ctx.stroke();
      ['#FF6B6B', '#6BB8FF', '#7FD17A', '#FFE06B'].forEach((col, i) => { ctx.fillStyle = col; ell(ctx, -22 + i * 15, -64 + Math.sin(t * 2 + i) * 2, 6, 6); ctx.fill(); });
      door(); break;
    case 'garden': // a little greenhouse with a veggie patch
      ctx.fillStyle = 'rgba(200,240,255,.75)'; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-40, -50); ctx.quadraticCurveTo(0, -92, 40, -50); ctx.lineTo(40, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -71); ctx.lineTo(0, 0); ctx.moveTo(-40, -32); ctx.lineTo(40, -32); ctx.stroke();
      [['#FF9F43', -26], ['#FF5E6C', -10], ['#FFD23F', 10], ['#3FA34D', 26]].forEach(([col, px], i) => {
        ctx.fillStyle = '#5BB84A'; ell(ctx, px, -14 - Math.sin(t * 2 + i) * 1.5, 5, 8); ctx.fill();
        ctx.fillStyle = col; ell(ctx, px, -8, 6, 6); ctx.fill(); ctx.stroke();
      });
      break;
    case 'bridge': // a pencil bridge over a gap
      box(-46, -22, 22, 22, '#C98B4F', 3); box(24, -22, 22, 22, '#C98B4F', 3);
      ctx.save(); ctx.translate(0, -34 + Math.sin(t * 2) * 2); ctx.rotate(-0.08);
      ctx.fillStyle = c; rr(ctx, -44, -7, 76, 14, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F4D7A8'; ctx.beginPath(); ctx.moveTo(32, -7); ctx.lineTo(48, 0); ctx.lineTo(32, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = OUT; ctx.beginPath(); ctx.moveTo(43, -2.5); ctx.lineTo(48, 0); ctx.lineTo(43, 2.5); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#5BC0FF'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-24, -11); ctx.quadraticCurveTo(0, -2, 24, -11); ctx.stroke();
      break;
    case 'guess': // an easel with a big question mark
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-4, -88); ctx.moveTo(26, 0); ctx.lineTo(4, -88); ctx.stroke();
      ctx.lineWidth = 3; box(-34, -84, 68, 54, '#fff', 4);
      ctx.fillStyle = c; ctx.font = '900 38px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, -56 + Math.sin(t * 3) * 2);
      break;
    case 'obby': // an obstacle tower: stairs, a lava strip and a flag
      box(-42, -20, 30, 20, '#9BE36B', 3); box(-12, -44, 26, 44, '#8EC9FF', 3); box(14, -70, 28, 70, c, 3);
      ctx.fillStyle = '#FF5A3C'; ctx.fillRect(-12, -48, 26, 5);
      ctx.beginPath(); ctx.moveTo(30, -70); ctx.lineTo(30, -104); ctx.stroke();
      ctx.fillStyle = '#7FD17A'; ctx.beginPath(); ctx.moveTo(30, -104); ctx.lineTo(48, -98 + Math.sin(t * 4) * 2); ctx.lineTo(30, -92); ctx.fill(); ctx.stroke();
      break;
    default:
      box(-36, -60, 72, 60, c); door();
  }
  if (soon) { // scaffolding and a sign
    ctx.strokeStyle = '#B5864B'; ctx.lineWidth = 3;
    for (const sx of [-48, 48]) { ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, -80); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-48, -40); ctx.lineTo(48, -40); ctx.moveTo(-48, -78); ctx.lineTo(48, -78); ctx.stroke();
    ctx.fillStyle = '#FFD84D'; rr(ctx, -30, -20, 60, 18, 4); ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = OUT; ctx.font = '700 12px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SOON!', 0, -7);
  }
  ctx.restore();
}
