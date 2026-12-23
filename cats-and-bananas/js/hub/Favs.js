// ⭐ Your favourite games and the 🎮 All Games grid. Favourites go first everywhere (the title
// screen's quick row, the grid, the island's quick bar), and you can pick your own with the ⭐.
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { Platform } from '../platform/Platform.js';
import { GAMES, gameById, isleOf } from './GameRegistry.js';
import { World, CITIES } from './World.js';

export const DEFAULT_FAVS = ['rally', 'dash', 'arcade', 'airport', 'blockpop', 'fly'];
const hub = () => ((Save.data.games ||= {}).hub ||= { bonus: 0, seen: 0, daily: {} });
export function favs() { const h = hub(); if (!Array.isArray(h.favs)) h.favs = DEFAULT_FAVS.slice(); return h.favs.filter(id => gameById(id)?.scene); }
export const isFav = id => favs().includes(id);
export function toggleFav(id) {
  const h = hub(); favs();
  h.favs = h.favs.includes(id) ? h.favs.filter(x => x !== id) : [...h.favs, id];
  Save.write(); return h.favs.includes(id);
}
// favourites first (in your order), then the rest in the island order
export function ordered() { const f = favs(); return [...f.map(gameById), ...GAMES.filter(g => !f.includes(g.id))]; }

const ISLE = { 1: '🏝️ Banana Island', 2: '🌴 Sunny Isle', 3: '✈️ Sky Port', 4: '🐴 Pony Meadows', 5: '🎢 Fun Park' };
export function play(game, g, from) {
  if (!g?.scene) return;
  if (!Save.data.hero?.type) { Save.data.afterHero = g.scene; Save.write(); toast('First, make your hero! 🐱🐔', 'gold'); game.go('select'); return; }
  Audio.sfx('chime'); Platform.haptic('medium');
  World.played(g.id);
  game.go(g.scene, { from: from || 'hub' });
}

// 🎮 the All Games grid: favourites at the top, then every island, then the World Tour cities
export function openGameGrid(game, { from = 'hub' } = {}) {
  const card = g => `<div class="gg-card" style="--gc:${g.color}">
      <button class="gg-play" data-play="${g.id}" aria-label="Play ${esc(g.name)}"><span class="gg-ico">${g.icon}</span><b>${esc(g.name)}</b><small>${g.players[1] > 1 ? `👫 ${g.players[0]}–${g.players[1]}` : '👤 1 player'}</small></button>
      <button class="gg-star ${isFav(g.id) ? 'on' : ''}" data-fav="${g.id}" aria-label="${isFav(g.id) ? 'Remove from' : 'Add to'} favourites">${isFav(g.id) ? '⭐' : '☆'}</button></div>`;
  const render = () => {
    const f = favs();
    const groups = [1, 2, 3, 4, 5].map(n => `<h4>${ISLE[n]}</h4><div class="gg-grid">${GAMES.filter(g => isleOf(g) === n && !f.includes(g.id)).map(card).join('')}</div>`).join('');
    return `<div class="panel has-close game-grid"><button class="close-x" aria-label="Close">✕</button>
      <h2>🎮 All games</h2><p class="muted center">Everything is open. Tap ☆ to put a game in your ⭐ favourites, they go first everywhere.</p>
      <div class="gg-scroll">
        <h4>⭐ My favourites</h4><div class="gg-grid">${f.length ? f.map(gameById).map(card).join('') : '<p class="muted">No favourites yet. Tap ☆ on any game!</p>'}</div>
        ${groups}
        <h4>🌍 World Tour</h4><div class="gg-grid">${CITIES.map(c => `<div class="gg-card city ${c.open ? '' : 'dev'}"><button class="gg-play" ${c.open ? `data-city="${c.id}"` : 'disabled'}><span class="gg-ico">${c.flag}</span><b>${esc(c.name)}</b><small>${c.open ? '🚶 Walk around now!' : '🚧 In development · coming soon'}</small></button></div>`).join('')}</div>
      </div></div>`;
  };
  const node = el(`<div class="screen overlay">${render()}</div>`);
  node.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('close-x')) { Audio.sfx('boop'); UI.close(node); return; }
    if (b.dataset.fav) { const on = toggleFav(b.dataset.fav); Audio.sfx(on ? 'pop' : 'boop'); if (on) toast(`⭐ ${gameById(b.dataset.fav).name} is a favourite!`, 'good'); const y = node.querySelector('.gg-scroll')?.scrollTop; node.innerHTML = render(); node.querySelector('.gg-scroll').scrollTop = y || 0; return; }
    if (b.dataset.play) { UI.close(node); play(game, gameById(b.dataset.play), from); return; }
    if (b.dataset.city) { UI.close(node); Audio.sfx('chime'); game.go('town', { map: b.dataset.city }); }
  });
  UI.overlay(node);
  return node;
}
