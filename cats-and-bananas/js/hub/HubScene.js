// 🏝️ Banana Island: the home of Party World. Every building is a game. Your hero and pet
// live here, and the island grows (palms, fountain, lighthouse…) as you earn ⭐ Banana Stars.
import { checkPost, postButton } from './Gifts.js';
import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { OUTLINE as OUT, ell, rr, star, cloud, banana, shade } from '../core/Renderer.js';
import { drawCharacter, heroIcon } from '../entities/Character.js';
import { drawPet } from '../entities/Critters.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { openShop } from '../ui/Shop.js';
import { openWardrobe } from '../ui/Wardrobe.js';
import { openSettings } from '../ui/Settings.js';
import { openPetDen } from '../ui/PetDen.js';
import { openJournal } from '../ui/Journal.js';
import { openPhone } from './Phone.js';
import { Nav } from './nav.js';
import { World } from './World.js';
import { timeLeft } from '../world/Visa.js';
import { FREE_VISA } from '../world/Travel.js';
import { Platform } from '../platform/Platform.js';
import { GAMES, gameById, isleOf } from './GameRegistry.js';
import { Stars, DECOR } from './Stars.js';
import { AgeMode } from './AgeMode.js';
import { openProfiles } from './Profiles.js';
import { drawPlane } from '../games/airport/PlaneArt.js';
import { activePlane } from '../games/airport/Plane.js';
import { drawBananaLife, drawIsleLife } from './IsleDecor.js';
import { favs, openGameGrid, play, isFav, toggleFav } from './Favs.js';
import { coinPill } from '../ui/AdOffers.js';

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);

// where each game's building stands (fractions of the screen; y = the building's base)
const SPOTS = {
  // 🏝️ Banana Island: the favourites along the back, the airport in the middle
  rally: [0.15, 0.5], dash: [0.32, 0.42], airport1: [0.5, 0.39], arcade: [0.68, 0.42], blockpop: [0.85, 0.5],
  story: [0.13, 0.8], build: [0.31, 0.72], doodle: [0.69, 0.72], party: [0.87, 0.8], squishy: [0.5, 0.69],
  // 🌴 Sunny Isle
  garden: [0.22, 0.6], bridge: [0.44, 0.42], obby: [0.68, 0.42], guess: [0.84, 0.66], artstudio: [0.64, 0.8],
  // ✈️ Sky Port
  airport: [0.5, 0.44], hangar: [0.2, 0.62], fly: [0.8, 0.62], tower: [0.83, 0.38],
  // 🐴 Pony Meadows
  stables: [0.3, 0.5], vet: [0.7, 0.5], bakery: [0.17, 0.74], salon: [0.83, 0.74], dino: [0.5, 0.42],
  // 🎢 Fun Park
  rescue: [0.2, 0.5], karts: [0.5, 0.4], fishing: [0.8, 0.5], park: [0.31, 0.78], sports: [0.69, 0.78],
};
const ISLES = { 1: { name: 'Banana Island', icon: '🏝️' }, 2: { name: 'Sunny Isle', icon: '🌴' }, 3: { name: 'Sky Port', icon: '✈️' }, 4: { name: 'Pony Meadows', icon: '🐴' }, 5: { name: 'Fun Park', icon: '🎢' } };
const LAST = 5;
const hubSave = () => (Save.data.games.hub ||= { bonus: 0, seen: 0, daily: {} });
const HOME = [0.5, 0.86];
// the games on an island (Banana Island has a door to the airport too)
const onIsle = n => [...GAMES.filter(g => isleOf(g) === n), ...(n === 1 ? [gameById('airport')] : [])];
const spotOf = (id, n) => SPOTS[n === 1 && id === 'airport' ? 'airport1' : id];
const BANNERS = ['🍌 Fly to Lahore! World Tour ✈️', '🐱 Cats and Bananas Air Show!', '🏁 Hill Rally: new cars!', '🌍 Paris and London coming soon!', '🏃 Banana Dash: beat your best!'];

export class HubScene extends Scene {
  async enter() {
    Nav.origin = 'hub'; Nav.returnTo = null;
    UI.hud(false);
    Audio.music('map');
    const s = Save.data;
    if (!s.hero) { this.game.go('select'); return; }
    this.sync = Stars.sync();
    this.decor = new Set(DECOR.map(d => d.id)); // everything is open now
    this.isle = ISLES[this.data?.isle] ? this.data.isle : ISLES[hubSave().isle] ? hubSave().isle : 1;
    if (hubSave().isle !== this.isle) { hubSave().isle = this.isle; Save.write(); }
    this.stamp(this.isle);
    this.hx = HOME[0]; this.hy = HOME[1]; this.target = null; this.facing = 1;
    this.render();
    if (this.sync.gained > 0 && !this.sync.firstVisit) setTimeout(() => !this.exited && toast(`⭐ +${this.sync.gained} Banana Stars!`, 'gold'), 500);
    for (const d of this.sync.fresh) setTimeout(() => !this.exited && toast(`🏝️ New on your island: ${d.name}!`, 'good'), 1300);
  }

  render() {
    const s = Save.data, mode = AgeMode.mode, daily = Stars.daily(), next = null;
    const here = onIsle(this.isle);
    const nodes = here.map(g => {
      const [x, y] = spotOf(g.id, this.isle) || [0.5, 0.5];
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
        ${coinPill()}<span class="pill stars" title="Banana Stars">⭐ ${Save.data.bananaStars}</span>${World.trip() ? `<button class="pill trip-pill" data-a="phone">📍 ${esc(World.trip().name)} ${World.trip().flag || ''} · ${FREE_VISA ? '🎫' : `🛂 ${timeLeft(World.trip().visa)}`}</button>` : ''}<span class="grow"></span>
        <button class="btn small blue" data-a="games" aria-label="All games">🎮 All games</button>
        <button class="btn small phone-btn" data-a="phone" aria-label="Open your phone">📱 Phone</button>
        <button class="btn icon small" data-a="settings" aria-label="Settings">⚙️</button>
      </div>
      ${nodes}
      ${this.isle > 1 ? `<button class="isle-go left" data-a="isle" data-n="${this.isle - 1}" aria-label="Go to ${ISLES[this.isle - 1].name}">◀ ${ISLES[this.isle - 1].icon} ${ISLES[this.isle - 1].name} 🌉</button>` : ''}
      ${this.isle < LAST ? `<button class="isle-go right" data-a="isle" data-n="${this.isle + 1}" aria-label="Go to ${ISLES[this.isle + 1].name}">🌉 ${ISLES[this.isle + 1].icon} ${ISLES[this.isle + 1].name} ▶</button>` : ''}
      <button class="walk-big" data-a="walk" aria-label="Walk around town"><span class="wb-ico">🚶</span><span class="wb-txt"><b>Walk around town</b><small>Explore on foot, meet people!</small></span></button>
      <div class="hub-bottom"><div class="hub-daily">${dailyHtml}</div>${next ? `<div class="hub-next">Next on your island: <b>${esc(next.name)}</b> at ⭐ ${next.at}</div>` : ''}</div>
    </div>`);
    node.querySelector('.who').textContent = `${heroIcon(s.hero)} ${s.hero.name} · ${mode.icon} ${mode.name} ▾`;
    node.addEventListener('click', e => this.onClick(e));
    UI.show(node);
    checkPost(); postButton(node);
  }

  onClick(e) {
    const b = e.target.closest('[data-a],[data-g],[data-q]');
    if (!b) return;
    Audio.sfx('boop');
    const a = b.dataset.a;
    if (a === 'players') openProfiles({ onSwitch: () => this.game.go(Save.data.hero ? 'hub' : 'select'), onNewPlayer: () => this.game.go('select') });
    if (a === 'phone') openPhone(this.game, { isle: this.isle });
    if (a === 'walk') { Audio.sfx('chime'); this.game.go('town'); }
    if (a === 'games') openGameGrid(this.game, { from: 'hub' });
    if (b.dataset.q) { play(this.game, gameById(b.dataset.q), 'hub'); return; }
    if (a === 'shop') openShop(() => this.game.go('hub'), { home: () => this.game.go('house', { from: 'hub' }) });
    if (a === 'wardrobe') openWardrobe();
    if (a === 'pets') openPetDen();
    if (a === 'journal') openJournal();
    if (a === 'settings') openSettings({ onReset: () => this.game.go('title') });
    if (a === 'claim') { const n = Stars.claim(); if (n) { Audio.sfx('fanfare'); Platform.haptic('success'); this.game.go('hub'); } }
    if (a === 'isle') this.goIsle(+b.dataset.n);
    if (b.dataset.g) this.walkTo(gameById(b.dataset.g));
  }

  goIsle(n) {
    hubSave().isle = n; Save.write();
    Audio.sfx('whoosh');
    const fromLeft = n > this.isle;
    this.isle = n; this.target = null;
    this.stamp(n);
    this.hx = fromLeft ? 0.08 : 0.92; this.hy = HOME[1] - 0.04; this.facing = fromLeft ? 1 : -1;
    this.walkHome = true;
    this.render();
  }

  // 📒 first visit to an island stamps the passport
  stamp(n) {
    if (World.visitIsle(n) && n > 1) setTimeout(() => !this.exited && toast('📒 New passport stamp!', 'gold'), 700);
  }

  walkTo(g) {
    if (!g) return;
    const [x, y] = spotOf(g.id, this.isle);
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
      ${g.place ? `<p class="gc-place">📍 ${esc(g.place)}</p>` : ''}
      <p class="muted">${players}${g.freeText ? ' · ' + esc(g.freeText) : ''}</p>
      <div class="row">${g.scene ? '<button class="btn big green" data-play>▶ Play</button>' : '<p class="tag">🚧 Coming soon! The builders are working on it.</p>'}
      <button class="btn small ghost" data-fav>${isFav(g.id) ? '⭐ Favourite' : '☆ Add to favourites'}</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('close-x')) { Audio.sfx('boop'); UI.close(node); if (this.favDirty) { this.favDirty = false; this.render(); } return; }
      if (b.hasAttribute('data-fav')) { const on = toggleFav(g.id); Audio.sfx(on ? 'pop' : 'boop'); b.textContent = on ? '⭐ Favourite' : '☆ Add to favourites'; this.favDirty = true; return; }
      if (b.hasAttribute('data-play')) {
        Audio.sfx('chime'); Platform.haptic('medium');
        World.played(g.id);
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
    // ⛵ boats sailing past
    for (let i = 0; i < 3; i++) { const dir = i % 2 ? -1 : 1, bx = dir > 0 ? ((t * (14 + i * 5) + i * 400) % (w + 200)) - 100 : w + 100 - ((t * (12 + i * 4) + i * 300) % (w + 200)), by = h * [0.255, 0.97, 0.265][i]; boat(ctx, bx, by + Math.sin(t * 2 + i) * 2, dir, ['#FF6B6B', '#FFD84D', '#6BB8FF'][i], t); }
    // the island (Sunny Isle is sandier, with flowers)
    const sunny = this.isle === 2, sky = this.isle === 3, pony = this.isle === 4, fun = this.isle === 5;
    // bridges to the islands either side
    if (this.isle > 1) bridge(ctx, 0, h * 0.8, w * 0.1);
    if (this.isle < LAST) bridge(ctx, w * 0.9, h * 0.8, w * 0.1);
    ctx.fillStyle = sunny ? '#FFE7A8' : sky ? '#E9E2D0' : pony ? '#EFD9A8' : fun ? '#FFE0B8' : '#F7DE9A'; ell(ctx, w * 0.5, h * 0.64, w * 0.52, h * 0.42); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = sunny ? '#A6E07A' : sky ? '#9ED68A' : pony ? '#9CDB74' : fun ? '#A8E08A' : '#8ED66B'; ell(ctx, w * 0.5, h * 0.615, w * 0.475, h * 0.355); ctx.fill();
    ctx.fillStyle = sunny ? '#93D66A' : sky ? '#8CCB78' : pony ? '#86CF60' : fun ? '#92D472' : '#7CC95A'; ell(ctx, w * 0.5, h * 0.58, w * 0.38, h * 0.24); ctx.fill();
    if (sky) skyPort(ctx, w, h, t);
    if (sunny) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.2 + (i % 7) * 0.035; ctx.fillStyle = ['#FF8FB1', '#FFE06B', '#fff', '#B79CFF'][i % 4]; ell(ctx, w * (0.5 + Math.cos(a) * r * 1.9), h * (0.6 + Math.sin(a) * r * 1.05), 4, 4); ctx.fill(); }
    // paths from home to each building
    ctx.strokeStyle = '#EED7A0'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    for (const [x, y] of onIsle(this.isle).map(gm => spotOf(gm.id, this.isle)).filter(Boolean)) { ctx.beginPath(); ctx.moveTo(w * HOME[0], h * HOME[1]); ctx.quadraticCurveTo(w * 0.5, h * 0.62, w * x, h * (y + 0.02)); ctx.stroke(); }
    ctx.lineCap = 'butt';
    // decorations (unlocked with stars)
    if ((D.has('palms') || sunny) && !sky && !pony && !fun) [[0.05, 0.62], [0.95, 0.62], [0.27, 0.9], [0.74, 0.9]].forEach(([x, y]) => palm(ctx, w * x, h * y, t));
    if (sunny || sky || pony) { /* the other islands keep their own decorations */ }
    else if (D.has('lighthouse')) lighthouse(ctx, w * 0.965, h * 0.42, t);
    if (this.isle === 1) drawBananaLife(ctx, w, h, t, true);
    if (this.isle === 2 && D.has('fountain')) fountain(ctx, w * 0.5, h * 0.82, t);
    if (this.isle !== 1 && D.has('statue')) { ctx.save(); ctx.translate(w * 0.5, h * 0.47); banana(ctx, 0, -18, 2.2, -0.4); ctx.restore(); }
    if (D.has('balloon')) balloon(ctx, w * 0.2, h * 0.16 + Math.sin(t) * 6);
    // buildings, back to front
    const list = onIsle(this.isle).map(gm => ({ gm, xy: spotOf(gm.id, this.isle) })).filter(o => o.xy).sort((a, b) => a.xy[1] - b.xy[1]);
    for (const { gm, xy } of list) building(ctx, gm, w * xy[0], h * xy[1], t);
    if (this.isle === 1) drawBananaLife(ctx, w, h, t, false); else drawIsleLife(ctx, w, h, t, this.isle);
    // hero + pet
    const s = Save.data, walking = !!this.target;
    if (s.hero) {
      if (s.pets.active) drawPet(ctx, s.pets.active, w * this.hx - 44 * this.facing, h * this.hy, t, { facing: this.facing, scale: 0.7, anim: walking ? 'walk' : 'idle' });
      drawCharacter(ctx, s.hero, { x: w * this.hx, y: h * this.hy, scale: 0.9, t, anim: walking ? 'walk' : 'idle', facing: this.facing, cos: s.cosmetics.equipped });
    }
    // ✈️ planes towing banners across the sky
    for (let i = 0; i < 2; i++) { const per = 26 + i * 9, k = ((t + i * 13) % per) / per, dir = i ? -1 : 1; bannerPlane(ctx, dir > 0 ? -260 + k * (w + 520) : w + 260 - k * (w + 520), h * (0.08 + i * 0.07), dir, BANNERS[(Math.floor((t + i * 13) / per) * 2 + i) % BANNERS.length], t); }
    if (false) {
      for (let k = 0; k < 2; k++) {
        const fx = w * (0.3 + 0.4 * k), fy = h * 0.14, r = ((t * 60 + k * 30) % 60);
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ctx.fillStyle = ['#FF6B8B', '#FFE06B', '#7FE3FF'][i % 3]; ell(ctx, fx + Math.cos(a) * r, fy + Math.sin(a) * r, 3, 3); ctx.fill(); }
      }
    }
  }
}

// ---------- island art ----------
function boat(ctx, x, y, dir, col, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ell(ctx, -30, 6, 16, 3); ctx.fill();
  ctx.fillStyle = '#A0703C'; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.lineTo(18, 12); ctx.lineTo(-20, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(2, -38); ctx.quadraticCurveTo(24 + Math.sin(t * 2) * 2, -20, 2, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-2, -34); ctx.lineTo(-18, -6); ctx.lineTo(-2, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🐱', 12, -1);
  ctx.restore();
}
function bannerPlane(ctx, x, y, dir, msg, t) {
  ctx.save(); ctx.font = '800 13px Fredoka, Nunito, sans-serif';
  const bw = ctx.measureText(msg).width + 24, bx = x - dir * (58 + bw / 2);
  ctx.strokeStyle = 'rgba(74,59,42,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - dir * 34, y + 2); ctx.lineTo(bx + dir * bw / 2, y + 2); ctx.stroke();
  ctx.fillStyle = '#FFF6E5'; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  ctx.beginPath(); for (let i = 0; i <= 8; i++) { const xx = bx - bw / 2 + bw * i / 8; ctx.lineTo(xx, y - 9 + Math.sin(t * 6 + i) * 2); } for (let i = 8; i >= 0; i--) { const xx = bx - bw / 2 + bw * i / 8; ctx.lineTo(xx, y + 11 + Math.sin(t * 6 + i) * 2); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4A3B2A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(msg, bx, y + 1 + Math.sin(t * 6 + 4) * 2);
  ctx.translate(x, y); ctx.scale(dir * 0.42, 0.42); ctx.lineWidth = 5;
  ctx.fillStyle = '#fff'; rr(ctx, -50, -12, 100, 22, 11); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-24, 26); ctx.lineTo(-12, 26); ctx.lineTo(14, 0); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-40, -10); ctx.lineTo(-52, -34); ctx.lineTo(-42, -34); ctx.lineTo(-28, -10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8FD3FF'; ell(ctx, 32, -4, 8, 5); ctx.fill();
  ctx.restore();
}
export function palm(ctx, x, y, t) {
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

// ✈️ Sky Port: a runway across the island, with a plane taking off now and then
function skyPort(ctx, w, h, t) {
  ctx.save();
  ctx.fillStyle = '#5F6B7A'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.8); ctx.lineTo(w * 0.9, h * 0.72); ctx.lineTo(w * 0.9, h * 0.77); ctx.lineTo(w * 0.1, h * 0.86); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.moveTo(w * 0.12, h * 0.83); ctx.lineTo(w * 0.88, h * 0.745); ctx.stroke(); ctx.setLineDash([]);
  // a plane rolling down the runway and lifting off, every 9 seconds
  const k = (t % 9) / 9;
  if (k < 0.7) {
    const q = k / 0.7, x = w * (0.12 + q * 0.9), y = h * (0.82 - q * 0.09) - Math.max(0, q - 0.55) * h * 0.6;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12 - Math.max(0, q - 0.55) * 0.8); ctx.scale(0.5, 0.5);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 5; rr(ctx, -50, -12, 100, 20, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-24, 26); ctx.lineTo(-12, 26); ctx.lineTo(14, 0); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-40, -10); ctx.lineTo(-52, -34); ctx.lineTo(-42, -34); ctx.lineTo(-28, -10); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // windsock
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w * 0.07, h * 0.72); ctx.lineTo(w * 0.07, h * 0.6); ctx.stroke();
  ctx.fillStyle = '#FF8A3D'; ctx.beginPath(); ctx.moveTo(w * 0.07, h * 0.6); ctx.lineTo(w * 0.07 + 26, h * 0.61 + Math.sin(t * 3) * 3); ctx.lineTo(w * 0.07 + 26, h * 0.63 + Math.sin(t * 3) * 3); ctx.lineTo(w * 0.07, h * 0.64); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function bridge(ctx, x, y, bw) {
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
export function building(ctx, g, x, y, t) {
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
    case 'airport': // the terminal: a long glass building with a curved roof
      box(-62, -52, 124, 52, '#E9EEF5', 8);
      ctx.fillStyle = 'rgba(140,210,255,.85)'; for (let i = 0; i < 5; i++) { rr(ctx, -54 + i * 22, -44, 18, 26, 3); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-70, -50); ctx.quadraticCurveTo(0, -86, 70, -50); ctx.closePath(); ctx.fill(); ctx.stroke();
      door(); ctx.fillStyle = '#2B3A55'; rr(ctx, -30, -80, 60, 14, 4); ctx.fill(); ctx.fillStyle = '#FFE06B'; ctx.font = '700 10px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('SKY PORT', 0, -73);
      break;
    case 'hangar': // a big round-roof hangar with its doors open
      ctx.fillStyle = '#C9D3E0'; ctx.beginPath(); ctx.moveTo(-56, 0); ctx.lineTo(-56, -40); ctx.quadraticCurveTo(0, -96, 56, -40); ctx.lineTo(56, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2B3A55'; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-36, -36); ctx.quadraticCurveTo(0, -66, 36, -36); ctx.lineTo(36, 0); ctx.closePath(); ctx.fill();
      { const mine = activePlane(Save.data.games.airport?.hangar);
        if (mine) drawPlane(ctx, 4, -14, 0.3, { plane: mine });
        else { ctx.fillStyle = c; rr(ctx, -22, -18, 44, 10, 5); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(-14, -2); ctx.lineTo(4, -2); ctx.lineTo(8, -14); ctx.fill(); ctx.stroke(); } }
      break;
    case 'fly': // a runway start with a plane ready to go
      ctx.fillStyle = '#5F6B7A'; rr(ctx, -56, -12, 112, 12, 3); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(0, -30 - Math.abs(Math.sin(t * 2)) * 6); ctx.rotate(-0.15);
      ctx.fillStyle = '#fff'; rr(ctx, -34, -8, 68, 16, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-16, 20); ctx.lineTo(-6, 20); ctx.lineTo(12, 0); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-28, -6); ctx.lineTo(-36, -24); ctx.lineTo(-28, -24); ctx.lineTo(-18, -6); ctx.fill(); ctx.stroke();
      ctx.restore(); break;
    case 'tower': // the control tower with a spinning radar
      box(-10, -96, 20, 96, '#E9EEF5', 3); box(-28, -124, 56, 30, '#5BC0FF', 8); box(-32, -128, 64, 8, c, 3);
      ctx.save(); ctx.translate(0, -136); ctx.scale(Math.cos(t * 2), 1); ctx.fillStyle = '#9FB3C8'; rr(ctx, -14, -4, 28, 8, 4); ctx.fill(); ctx.stroke(); ctx.restore();
      break;
    case 'squishy': { // a soft pink studio with a giant squishy bun on the roof
      box(-40, -54, 80, 54, '#FFF1D6', 10); door();
      ctx.fillStyle = 'rgba(140,210,255,.85)'; rr(ctx, -32, -44, 16, 16, 4); ctx.fill(); ctx.stroke(); rr(ctx, 16, -44, 16, 16, 4); ctx.fill(); ctx.stroke();
      const sq = 1 + Math.sin(t * 3) * 0.08;
      ctx.save(); ctx.translate(0, -54); ctx.scale(1 / sq, sq);
      ctx.fillStyle = c; ell(ctx, 0, -20, 34, 22); ctx.fill(); ctx.stroke();
      ctx.fillStyle = OUT; ell(ctx, -10, -22, 3, 4); ctx.fill(); ell(ctx, 10, -22, 3, 4); ctx.fill();
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-5, -14); ctx.quadraticCurveTo(0, -10, 5, -14); ctx.stroke();
      ctx.fillStyle = 'rgba(255,90,130,.45)'; ell(ctx, -18, -15, 6, 3.5); ctx.fill(); ell(ctx, 18, -15, 6, 3.5); ctx.fill();
      ctx.restore(); break; }
    case 'stables': { // a red barn with a hay loft and a horse looking out of the stable door
      box(-44, -56, 88, 56, '#C0392B', 4);
      ctx.fillStyle = '#A93226'; ctx.beginPath(); ctx.moveTo(-50, -54); ctx.lineTo(-30, -84); ctx.lineTo(30, -84); ctx.lineTo(50, -54); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F2D58A'; rr(ctx, -10, -78, 20, 16, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FFF6E5'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-36, -48); ctx.lineTo(-36, -4); ctx.moveTo(36, -48); ctx.lineTo(36, -4); ctx.stroke(); ctx.strokeStyle = OUT;
      ctx.fillStyle = '#5A3A22'; rr(ctx, -16, -40, 32, 40, [4, 4, 0, 0]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7A4E2D'; ctx.fillRect(-16, -18, 32, 18); ctx.strokeRect(-16, -18, 32, 18);
      const nod = Math.sin(t * 2) * 2;
      ctx.save(); ctx.translate(0, -22 + nod);
      ctx.fillStyle = '#E8B866'; ell(ctx, 0, -6, 11, 13); ctx.fill(); ctx.stroke(); ell(ctx, 0, 4, 8, 6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, -16); ctx.lineTo(-10, -26); ctx.lineTo(-3, -18); ctx.moveTo(8, -16); ctx.lineTo(10, -26); ctx.lineTo(3, -18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF3D6'; ell(ctx, 0, -18, 6, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-2, -12, 4, 10);
      ctx.fillStyle = OUT; ell(ctx, -5, -8, 1.8, 2.2); ctx.fill(); ell(ctx, 5, -8, 1.8, 2.2); ctx.fill();
      ctx.restore(); break; }
    case 'artstudio': { // a pink art studio with a big round window, an easel out front and a paint-splat roof
      box(-38, -42, 64, 42, c, 4);
      ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(-44, -42); ctx.quadraticCurveTo(-6, -64, 32, -42); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (const [x, y, col] of [[-26, -48, '#5BC0FF'], [-8, -54, '#E53935'], [12, -49, '#7CE8A3']]) { ctx.fillStyle = col; ell(ctx, x, y, 4, 3); ctx.fill(); }
      ctx.fillStyle = '#BDE8FF'; ell(ctx, -18, -24, 9, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; rr(ctx, 0, -26, 16, 26, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8A5A33'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(36, 2); ctx.lineTo(44, -32); ctx.lineTo(52, 2); ctx.moveTo(44, -32); ctx.lineTo(44, 2); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.fillStyle = '#fff'; rr(ctx, 33, -30, 22, 18, 2); ctx.fill(); ctx.stroke();
      const hue = (t * 60) % 360; ctx.strokeStyle = `hsl(${hue},85%,55%)`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(37, -18); ctx.quadraticCurveTo(44, -28 + Math.sin(t * 2) * 3, 51, -18); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      break; }
    case 'fishing': { // a blue boathouse on stilts with a little dock, a bobbing float and a jumping fish
      ctx.fillStyle = '#5BA8E0'; ell(ctx, 6, 2, 54, 10); ctx.fill(); ctx.stroke();
      box(-40, -44, 56, 40, c, 4);
      ctx.fillStyle = '#fff'; rr(ctx, -30, -32, 16, 14, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#C08A55'; rr(ctx, 16, -8, 34, 7, 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#6B4423'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(40, -8); ctx.quadraticCurveTo(52, -40, 62, -42); ctx.stroke();
      ctx.strokeStyle = 'rgba(60,60,60,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(62, -42); ctx.lineTo(56, 2); ctx.stroke();
      ctx.fillStyle = '#E8584F'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ell(ctx, 56, 2 + Math.sin(t * 3) * 1.5, 3.5, 3.5); ctx.fill(); ctx.stroke();
      const jp = (t * 0.6) % 1; if (jp < 0.4) { const a = jp / 0.4; ctx.fillStyle = '#FFD84D'; ell(ctx, -14 + a * 20, 2 - Math.sin(a * Math.PI) * 22, 6, 3.5); ctx.fill(); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      break; }
    case 'karts': { // a garage with a checkered flag waving on the roof and a kart out front
      box(-42, -40, 84, 40, c, 4);
      ctx.fillStyle = '#3A3F4A'; rr(ctx, -32, -30, 36, 30, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(30, -40); ctx.lineTo(30, -78); ctx.stroke();
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const wv = Math.sin(t * 6 + i * 0.8) * 2; ctx.fillStyle = (i + j) % 2 ? '#fff' : '#222'; ctx.fillRect(30 + i * 6, -78 + j * 6 + wv, 6, 6); }
      const kx = 14 + Math.sin(t * 1.5) * 4; ctx.fillStyle = '#E8584F'; ctx.lineWidth = 2; rr(ctx, kx - 2, -12, 26, 10, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2B2B33'; ell(ctx, kx + 3, -2, 4, 4); ctx.fill(); ell(ctx, kx + 18, -2, 4, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ell(ctx, kx + 9, -15, 4, 4); ctx.fill(); ctx.stroke();
      break; }
    case 'rescue': { // a red rescue station with a big door, a lookout tower and flashing lights
      box(-44, -50, 70, 50, c, 4);
      ctx.fillStyle = '#3A3F4A'; rr(ctx, -36, -36, 40, 36, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#C9CED8'; for (let k = 0; k < 3; k++) ctx.fillRect(-36, -36 + k * 6, 40, 3);
      ctx.fillStyle = '#F4D19B'; rr(ctx, 26, -76, 20, 76, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#B5523B'; ctx.beginPath(); ctx.moveTo(22, -76); ctx.lineTo(36, -90); ctx.lineTo(50, -76); ctx.closePath(); ctx.fill(); ctx.stroke();
      const on = Math.floor(t * 4) % 2; ctx.fillStyle = on ? '#5BC0FF' : '#FFD84D'; ell(ctx, -30, -56, 5, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = on ? '#FFD84D' : '#5BC0FF'; ell(ctx, -10, -56, 5, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD84D'; ell(ctx, 36, -60, 5, 3, -0.5); ctx.fill(); ctx.stroke();
      break; }
    case 'dino': { // a stone museum with columns and a long-necked dinosaur peeking over
      box(-44, -48, 88, 48, '#EDE4D3', 4); door();
      ctx.fillStyle = '#D9CBB0'; ctx.beginPath(); ctx.moveTo(-50, -48); ctx.lineTo(0, -66); ctx.lineTo(50, -48); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (const px of [-34, -20, 20, 34]) { ctx.fillStyle = '#FFF8E6'; ctx.fillRect(px - 3, -46, 6, 38); ctx.strokeRect(px - 3, -46, 6, 38); }
      const nod = Math.sin(t * 2) * 3;
      ctx.fillStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(30, -60); ctx.quadraticCurveTo(44, -86, 52 + nod, -96); ctx.lineTo(60 + nod, -92); ctx.quadraticCurveTo(50, -80, 40, -56); ctx.closePath(); ctx.fill(); ctx.stroke();
      ell(ctx, 58 + nod, -96, 9, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = OUT; ell(ctx, 61 + nod, -98, 1.5, 1.5); ctx.fill();
      break; }
    case 'salon': { // a lilac salon with a big mirror sign and a pair of scissors
      box(-38, -52, 76, 52, '#F3EAFF', 6); door();
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-44, -50); ctx.lineTo(44, -50); ctx.lineTo(38, -62); ctx.lineTo(-38, -62); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(140,210,255,.85)'; rr(ctx, -32, -42, 16, 14, 4); ctx.fill(); ctx.stroke(); rr(ctx, 16, -42, 16, 14, 4); ctx.fill(); ctx.stroke();
      const sw = Math.sin(t * 4) * 0.25;
      ctx.fillStyle = '#F4C66A'; ell(ctx, 0, -80, 13, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#CFEFFF'; ell(ctx, 0, -80, 9, 12); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(22, -76); ctx.lineWidth = 2.5;
      for (const a of [sw, -sw]) { ctx.save(); ctx.rotate(a); ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12, -6); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = c; ell(ctx, -4, 3, 3.5, 3.5); ctx.fill(); ctx.stroke(); ell(ctx, -4, -3, 3.5, 3.5); ctx.fill(); ctx.stroke(); ctx.restore();
      break; }
    case 'bakery': { // a pink bakery with a striped awning and a big cupcake on the roof
      box(-40, -50, 80, 50, '#FFE3EE', 6); door();
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#fff' : c; ctx.beginPath(); ctx.moveTo(-46 + i * 18.4, -50); ctx.lineTo(-46 + (i + 1) * 18.4, -50); ctx.lineTo(-46 + (i + 1) * 18.4, -40); ctx.quadraticCurveTo(-46 + (i + 0.5) * 18.4, -34, -46 + i * 18.4, -40); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = 'rgba(140,210,255,.85)'; rr(ctx, -34, -30, 16, 14, 4); ctx.fill(); ctx.stroke(); rr(ctx, 18, -30, 16, 14, 4); ctx.fill(); ctx.stroke();
      const b = Math.sin(t * 3) * 2;
      ctx.fillStyle = '#7FC8FF'; ctx.beginPath(); ctx.moveTo(-14, -58 + b); ctx.lineTo(14, -58 + b); ctx.lineTo(10, -48 + b); ctx.lineTo(-10, -48 + b); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF4F8'; ell(ctx, 0, -64 + b, 16, 9); ctx.fill(); ctx.stroke(); ell(ctx, 0, -72 + b, 10, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E2445C'; ell(ctx, 0, -80 + b, 4, 4); ctx.fill(); ctx.stroke();
      break; }
    case 'vet': { // a mint pet clinic with a big paw-in-a-heart sign
      box(-42, -54, 84, 54, '#FFFFFF', 8); door();
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-48, -52); ctx.quadraticCurveTo(0, -78, 48, -52); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(140,210,255,.85)'; rr(ctx, -34, -44, 16, 14, 4); ctx.fill(); ctx.stroke(); rr(ctx, 18, -44, 16, 14, 4); ctx.fill(); ctx.stroke();
      const pul = 1 + Math.sin(t * 3) * 0.06;
      ctx.save(); ctx.translate(0, -84); ctx.scale(pul, pul);
      ctx.fillStyle = '#FF8FB1'; ctx.beginPath(); ctx.moveTo(0, 14); ctx.bezierCurveTo(-24, 0, -16, -18, 0, -8); ctx.bezierCurveTo(16, -18, 24, 0, 0, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ell(ctx, 0, 2, 5, 4); ctx.fill(); [[-6, -4], [-2, -7], [2, -7], [6, -4]].forEach(([px, py]) => { ell(ctx, px, py, 1.8, 2.2); ctx.fill(); });
      ctx.restore(); break; }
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
