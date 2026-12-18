// 📖 The Banana Book: one collection book for everything you find across the whole game.
// Each page fills in by itself as you play (pets, kittens, landmarks, food, garden, words,
// games, unicorns, rally worlds, your home…). A finished page wins a special thing for your
// home that can't be bought anywhere, plus coins.
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Data } from '../core/Assets.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { Economy } from '../systems/EconomySystem.js';
import { GAMES } from '../hub/GameRegistry.js';
import { World } from '../hub/World.js';
import { LAHORE_STAMPS } from '../world/data/lahore.js';
import { KITTEN_NAMES } from '../world/Kittens.js';
import { FOODS } from '../world/Food.js';
import { PHRASES } from '../world/Phrases.js';
import { UNICORNS } from '../systems/Unicorns.js';
import { SEEDS, MUTS, MUT_ORDER } from '../games/garden/Garden.js';
import * as F from './Furniture.js';
import * as Care from '../systems/PetCare.js';

export const PAGE_COINS = 200;
const RALLY_WORLDS = [['meadow', '🍌', 'Banana Meadow'], ['desert', '🏜️', 'Dune Desert'], ['snow', '❄️', 'Frosty Peaks'], ['moon', '🌙', 'Moon Base'], ['jungle', '🌴', 'Jungle Vines'], ['volcano', '🌋', 'Volcano Valley']];

// every page: { id, icon, name, hint, prize, items: [{ icon, name, got }] }
export function pages(s = Save.data) {
  const g = s.games || {}, L = g.lahore || {}, gd = g.garden || {}, home = s.home || F.newHome();
  const tasted = L.food?.tasted || [], stamps = L.stamps || [], kits = L.kittens || [], words = s.mine?.phrases?.ur || {};
  const seen = new Set(Object.values(gd.book || {}).flat());
  const care = s.pets?.care || {};
  let played = [];
  try { played = World.stamps().games; } catch { played = GAMES.map(x => ({ icon: x.icon, name: x.name, got: false })); }
  return [
    { id: 'pets', icon: '🐾', name: 'Pet pals', hint: 'Find pets on the Story Adventure and in the 🛒 Shop.', prize: 'goldKennel',
      items: Data.pets.map(p => ({ icon: p.icon, name: p.name, got: s.pets.owned.includes(p.id), extra: care[p.id]?.golden ? '✨' : '' })) },
    { id: 'grown', icon: '🍼', name: 'Growing up', hint: 'Feed, bath, play with and walk your pets in the 🐾 Pet Den.', prize: 'starBed',
      items: [['🍼', 'A baby pet', r => r], ['🌱', 'A junior pet', r => r.xp >= Care.STAGES[1].at], ['🌳', 'A grown-up pet', r => r.xp >= Care.STAGES[2].at], ['✨', 'A golden pet', r => r.golden]]
        .map(([icon, name, test]) => ({ icon, name, got: Object.values(care).some(r => r && test(r)) })) },
    { id: 'kittens', icon: '🐱', name: 'Hidden kittens of Lahore', hint: 'Walk close to trees all over Lahore.', prize: 'catTower',
      items: KITTEN_NAMES.map((n, i) => ({ icon: '🐱', name: n, got: kits.includes(i) })) },
    { id: 'stamps', icon: '📮', name: 'Lahore landmarks', hint: 'Visit the famous places of Lahore.', prize: 'rickshaw',
      items: LAHORE_STAMPS.map(([id, icon, name]) => ({ icon, name, got: stamps.includes(id) })) },
    { id: 'food', icon: '🍛', name: 'Taste of Lahore', hint: 'Order food at Food Street, the dhaba and the sweet shop.', prize: 'tandoor',
      items: Object.entries(FOODS).map(([id, f]) => ({ icon: f.icon, name: f.name, got: tasted.includes(id) })) },
    { id: 'words', icon: '🗣️', name: 'Urdu words', hint: 'Learn phrases by talking to people in Lahore.', prize: 'globe',
      items: (PHRASES.ur || []).map(p => ({ icon: '💬', name: p.roman, got: !!words[p.id] })) },
    { id: 'garden', icon: '🌱', name: 'Garden harvest', hint: 'Grow and pick every kind of plant in Banana Garden.', prize: 'gnome',
      items: SEEDS.map(x => ({ icon: x.icon, name: x.name, got: !!gd.book?.[x.id] })) },
    { id: 'surprise', icon: '🌈', name: 'Garden surprises', hint: 'Weather makes fruit Big, Wet, Frozen, Glowing, Golden… or Rainbow!', prize: 'rainbowArch',
      items: MUT_ORDER.map(k => ({ icon: MUTS[k].icon, name: MUTS[k].name, got: seen.has(k) })) },
    { id: 'games', icon: '🎮', name: 'Games played', hint: 'Try every game on the islands.', prize: 'arcade',
      items: played.map(x => ({ icon: x.icon, name: x.name, got: x.got })) },
    { id: 'unicorns', icon: '🦄', name: 'Unicorn friends', hint: 'Find the shy unicorns in the Story Adventure.', prize: 'unicornRocker',
      items: Object.values(UNICORNS).map(u => ({ icon: u.icon, name: u.name, got: (s.unicorns?.friends || []).includes(u.id) })) },
    { id: 'rally', icon: '🏁', name: 'Hill Rally worlds', hint: 'Drive in every Hill Rally world.', prize: 'trophy',
      items: RALLY_WORLDS.map(([id, icon, name]) => ({ icon, name, got: (s.rally?.best?.[id] || 0) > 0 })) },
    { id: 'home', icon: '🏠', name: 'Home sets', hint: 'Put 4 different things from one set in the same room.', prize: 'chandelier',
      items: Object.entries(F.SETS).filter(([id]) => id !== 'prize').map(([id, st]) => ({ icon: st.icon, name: st.name, got: (home.sets || []).some(x => x.endsWith(':' + id)) })) },
  ].map(p => ({ ...p, got: p.items.filter(i => i.got).length, done: p.items.length > 0 && p.items.every(i => i.got) }));
}

// a page you finished, but haven't collected the prize for yet
export const claimable = (s = Save.data) => pages(s).filter(p => p.done && !(s.book?.claimed || []).includes(p.id));

export function claim(s, id) {
  const p = pages(s).find(x => x.id === id);
  s.book ||= { claimed: [] };
  if (!p?.done || s.book.claimed.includes(id)) return null;
  s.book.claimed.push(id);
  const home = F.migrateHouse(s);
  const prize = p.prize && F.item(p.prize) ? p.prize : null;
  if (prize) F.givePrize(home, prize);
  return { prize, coins: PAGE_COINS * (p.items.length >= 10 ? 2 : 1) };
}

export function openBananaBook(onClose) {
  let pageId = null;
  const node = el(`<div class="screen overlay"><div class="panel has-close book-panel"><button class="close-x" aria-label="Close">✕</button><div class="book-body"></div></div></div>`);
  const render = () => {
    const s = Save.data, all = pages(s), claimed = s.book?.claimed || [];
    const total = all.reduce((n, p) => n + p.got, 0), max = all.reduce((n, p) => n + p.items.length, 0);
    const body = node.querySelector('.book-body');
    if (!pageId) {
      body.innerHTML = `<h2>📖 Banana Book</h2><p class="center muted">Everything you find in the whole game. Finish a page to win something special for your home! · <b>${total} of ${max}</b></p>
        <div class="book-grid">${all.map(p => {
          const ready = p.done && !claimed.includes(p.id);
          return `<button class="book-page ${p.done ? 'done' : ''} ${ready ? 'ready' : ''}" data-page="${p.id}"><span class="bp-ic">${p.icon}</span><b>${esc(p.name)}</b>
            <i><b style="width:${Math.round(p.got / Math.max(1, p.items.length) * 100)}%"></b></i><small>${ready ? '🎁 Prize waiting!' : p.done ? '✅ Complete' : `${p.got} of ${p.items.length}`}</small></button>`;
        }).join('')}</div>`;
    } else {
      const p = all.find(x => x.id === pageId), ready = p.done && !claimed.includes(p.id), prize = p.prize && F.item(p.prize);
      body.innerHTML = `<div class="row"><button class="btn small" data-a="pages">⬅ All pages</button><h2 style="margin:0 auto 0 8px">${p.icon} ${esc(p.name)}</h2></div>
        <p class="muted">${esc(p.hint)}</p>
        <div class="book-stickers">${p.items.map(i => `<div class="sticker ${i.got ? 'got' : ''}"><span>${i.got ? i.icon : '❔'}${i.extra || ''}</span><small>${i.got ? esc(i.name) : '???'}</small></div>`).join('')}</div>
        <div class="book-prize">${prize ? `🎁 Prize: <b>${esc(prize.name)}</b> for your home + coins` : `🎁 Prize: coins`}
        ${ready ? '<button class="btn green" data-a="claim">🎉 Collect prize!</button>' : p.done ? ' · ✅ Collected' : ` · ${p.items.length - p.got} to go`}</div>`;
    }
  };
  node.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('close-x')) { Audio.sfx('boop'); UI.close(node); onClose?.(); return; }
    if (b.dataset.page) { Audio.sfx('open'); pageId = b.dataset.page; }
    if (b.dataset.a === 'pages') { Audio.sfx('boop'); pageId = null; }
    if (b.dataset.a === 'claim') {
      const r = claim(Save.data, pageId);
      if (r) {
        Economy.add(r.coins); Save.write(); Audio.sfx('fanfare');
        toast(r.prize ? `🎁 ${F.item(r.prize).name} is waiting in your home! +${r.coins} 🪙` : `🎁 +${r.coins} 🪙`, 'gold');
      }
    }
    render();
  });
  render();
  UI.overlay(node);
}
