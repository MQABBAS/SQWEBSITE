// 🍽️ The food and drink menu (Food Street, the dhaba, the sweet shop, the family dinner) and
// the bangle stall. Pay a few coins, eat, and tick off the "Taste of Lahore" sticker book.
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { Economy } from '../systems/EconomySystem.js';
import { Platform } from '../platform/Platform.js';
import { FOODS, MENU_NAMES, BANGLES, COOK, menu, eat, tastedCount, FOOD_COUNT } from './Food.js';
import { postcardEvent } from './PostcardUI.js';
import { learnPhrase } from './Talk.js';
const FOOD_WORD = { lassi: 'thanda', kulfi: 'thanda', chai: 'garam', jalebi: 'meetha', gulabjamun: 'meetha', kheer: 'meetha', mango: 'meetha', nihari: 'garam' };
const BANGLE_WORD = { red: 'laal', green: 'hara', blue: 'neela', rainbow: 'gulabi' };

export const lahoreSave = () => {
  const g = (Save.data.games.lahore ||= {});
  g.stamps ||= []; g.food ||= { full: 0, tasted: [] }; g.bangles ||= []; g.cricket ||= { best: {}, won: [] };
  return g;
};

export function openFood(place, onDone = () => {}, { free = false, onCook = null } = {}) {
  if (place === 'bangles') return openBangles(onDone);
  const st = lahoreSave();
  const items = menu(place);
  const cooks = Object.keys(COOK).filter(id => COOK[id] === place);
  const draw = () => {
    const full = Math.round(Math.min(100, st.food.full));
    return `<div class="panel has-close food-panel"><button class="close-x" aria-label="Close">✕</button>
      <h2>${MENU_NAMES[place] || '🍽️ Menu'}</h2>
      <div class="food-full"><span>😋 Tummy</span><div><i style="width:${full}%"></i></div><small>${full >= 100 ? 'SO full!' : full > 60 ? 'Nearly full' : 'Hungry'}</small></div>
      <div class="food-list">${items.map(f => `<button class="food-item ${st.food.tasted.includes(f.id) ? 'tasted' : ''}" data-f="${f.id}"><span>${f.icon}</span><b>${esc(f.name)}</b><small>${free || !f.price ? 'free' : `🪙 ${f.price}`}${st.food.tasted.includes(f.id) ? ' · ✓' : ''}</small></button>`).join('')}</div>
      ${onCook && cooks.length ? `<div class="row wrap food-cook">${cooks.map(id => `<button class="btn small" data-cook="${id}">🎮 Make ${esc(FOODS[id].name.toLowerCase())}</button>`).join('')}</div>` : ''}
      ${items.some(f => f.when === 'sunday') ? '<p class="muted">🌞 Sunday breakfast is on! Only until noon.</p>' : ''}${items.some(f => f.when === 'mango') ? '<p class="muted">🥭 It’s mango season!</p>' : ''}
      <p class="muted">📒 Taste of Lahore: ${tastedCount(st.food)} of ${FOOD_COUNT} tasted · 👩‍🍳 made ${(st.made || []).length}</p></div>`;
  };
  const node = el(`<div class="screen overlay">${draw()}</div>`);
  node.addEventListener('click', e => {
    if (e.target.closest('.close-x')) { UI.close(node); onDone(); return; }
    const ck = e.target.closest('[data-cook]')?.dataset.cook; if (ck) { UI.close(node); onCook(ck); return; }
    const id = e.target.closest('[data-f]')?.dataset.f; if (!id) return;
    const f = FOODS[id], cost = free ? 0 : f.price;
    if (cost && Economy.coins < cost) { Audio.sfx('oops'); toast(`🪙 You need ${cost} coins. Play a game to earn some!`); return; }
    const r = eat(st.food, id, Date.now() / 60000);
    if (!r.ok) { Audio.sfx('oops'); toast('😮‍💨 “I’m SO full! Maybe a drink instead?”'); return; }
    if (cost) Economy.spend(cost);
    Audio.sfx(f.drink ? 'gulp' : 'nom'); Platform.haptic('light');
    postcardEvent({ type: 'taste', new: !!r.first });
    if (FOOD_WORD[id]) setTimeout(() => learnPhrase('ur', FOOD_WORD[id]), 1400);
    toast(`${f.icon} “${r.say}”${r.first ? ` 📒 New taste! (${tastedCount(st.food)}/${FOOD_COUNT})` : ''}`, r.first ? 'gold' : 'good');
    if (r.stuffed) setTimeout(() => toast('😮‍💨 “I’m SO full!” *waddle waddle*'), 900);
    Save.write();
    node.innerHTML = draw();
  });
  UI.overlay(node);
}

function openBangles(onDone) {
  const st = lahoreSave();
  const draw = () => `<div class="panel has-close food-panel"><button class="close-x" aria-label="Close">✕</button>
    <h2>💍 Anarkali Bangle Stall</h2><p class="muted">Auntie Rukhsana: “Choorian! Glass bangles that go chhan-chhan!”</p>
    <div class="food-list">${BANGLES.map(b => `<button class="food-item ${st.bangles.includes(b.id) ? 'tasted' : ''}" data-b="${b.id}"><span class="bangle" style="--bc:${b.color}"></span><b>${esc(b.name)}</b><small>${st.bangles.includes(b.id) ? '✓ yours' : `🪙 ${b.price}`}</small></button>`).join('')}</div>
    <p class="muted">You have ${st.bangles.length} of ${BANGLES.length} sets. Give them as gifts later!</p></div>`;
  const node = el(`<div class="screen overlay">${draw()}</div>`);
  node.addEventListener('click', e => {
    if (e.target.closest('.close-x')) { UI.close(node); onDone(); return; }
    const id = e.target.closest('[data-b]')?.dataset.b; if (!id || st.bangles.includes(id)) return;
    const b = BANGLES.find(o => o.id === id);
    if (!Economy.spend(b.price)) { Audio.sfx('oops'); toast(`🪙 You need ${b.price} coins.`); return; }
    st.bangles.push(id); Save.write();
    if (BANGLE_WORD[id]) setTimeout(() => learnPhrase('ur', BANGLE_WORD[id]), 1200);
    Audio.sfx('tink'); Audio.sfx('chime');
    toast(`💍 ${b.name}: chhan-chhan! Shukriya!`, 'good');
    node.innerHTML = draw();
  });
  UI.overlay(node);
}
