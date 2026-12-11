import { Save } from '../core/Save.js';
import { Data } from '../core/Assets.js';
import { Audio } from '../core/Audio.js';
import { Economy } from '../systems/EconomySystem.js';
import { Powers } from '../systems/PowerSystem.js';
import { Pets } from '../systems/PetSystem.js';
import { UI, el, esc } from './UIManager.js';
import { toast } from './Toast.js';

// The Banana Bazaar: snacks, power upgrades and cosmetics.
export function openShop(onClose) {
  const node = el(`<div class="screen overlay"><div class="panel shop-panel has-close"><button class="close-x" aria-label="Close">✕</button><h2>🛒 Banana Bazaar</h2><div class="wallet"><span class="coins"></span><span class="hearts"></span></div><div class="body"></div></div></div>`);
  const body = node.querySelector('.body');

  const row = (icon, name, desc, btn) => `<div class="item"><div class="ico">${icon}</div><div class="info"><b>${esc(name)}</b><small>${esc(desc)}</small></div>${btn}</div>`;

  const render = () => {
    const s = Save.data;
    node.querySelector('.coins').textContent = `🪙 ${s.coins}`;
    node.querySelector('.hearts').textContent = `❤️ ${s.hearts}`;
    let html = '<h3>🍽️ Snacks & supplies</h3><div class="shop-list">';
    for (const it of Data.shop.items) {
      html += row(it.icon, it.name, `${it.desc} · you have ${s.inventory[it.id] || 0}`,
        `<button class="btn small green" data-buy="${it.id}" ${s.coins < it.price ? 'disabled' : ''}>${it.price} 🪙</button>`);
    }
    html += '</div><h3>✨ Power upgrades</h3><div class="shop-list">';
    for (const id of Powers.ids) {
      const p = Data.powers[id], lvl = Powers.level(id), cost = Powers.upgradeCost(id);
      let btn;
      if (!lvl) btn = `<button class="btn small ghost" disabled>🔒 Level ${p.unlockLevel}</button>`;
      else if (cost == null) btn = `<button class="btn small ghost" disabled>MAX ⭐</button>`;
      else btn = `<button class="btn small purple" data-up="${id}" ${s.coins < cost ? 'disabled' : ''}>${cost} 🪙</button>`;
      html += row(p.icon, `${p.name}${lvl ? ` · Lv ${lvl}` : ''}`, lvl ? (cost ? `Upgrade to Lv ${lvl + 1}: bigger & faster` : p.desc) : p.desc, btn);
    }
    html += '</div><h3>🎀 Cosmetics</h3><div class="shop-list">';
    for (const c of Data.cosmetics.filter(c => c.price)) {
      const owned = s.cosmetics.owned.includes(c.id);
      html += row(c.icon, c.name, `Wear it in the 👗 Wardrobe · ${c.slot}`,
        owned ? `<button class="btn small ghost" disabled>Owned ✓</button>` : `<button class="btn small pink" data-cos="${c.id}" ${s.coins < c.price ? 'disabled' : ''}>${c.price} 🪙</button>`);
    }
    html += '</div><h3>🐾 Pets</h3><div class="shop-list">';
    for (const p of Data.pets.filter(p => p.price)) {
      const owned = Pets.owned(p.id);
      html += row(p.icon, p.name, p.perkText,
        owned ? `<button class="btn small ghost" disabled>Yours ✓</button>` : `<button class="btn small blue" data-pet="${p.id}" ${s.coins < p.price ? 'disabled' : ''}>${p.price} 🪙</button>`);
    }
    html += '</div><h3>🏠 Furniture for your house</h3><div class="shop-list">';
    for (const f of Data.shop.furniture) {
      const n = s.house.owned.filter(id => id === f.id).length;
      html += row(f.icon, f.name, n ? `You have ${n} · place it in your 🏠 House` : 'Decorate your house after the big adventure!',
        `<button class="btn small green" data-fur="${f.id}" ${s.coins < f.price ? 'disabled' : ''}>${f.price} 🪙</button>`);
    }
    html += '</div><p class="muted center">Earn Mew Coins by finishing tasks and finding hidden coins!</p>';
    body.innerHTML = html;
  };

  node.addEventListener('click', e => {
    const s = Save.data;
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close-x')) { Audio.sfx('boop'); UI.close(node); onClose?.(); return; }
    if (b.dataset.buy) {
      const it = Data.shop.items.find(i => i.id === b.dataset.buy);
      if (Economy.spend(it.price)) { s.inventory[it.id] = (s.inventory[it.id] || 0) + 1; Save.write(); Audio.sfx('coin'); toast(`Bought ${it.icon} ${it.name}!`, 'good'); }
    } else if (b.dataset.up) {
      const id = b.dataset.up, cost = Powers.upgradeCost(id);
      if (cost && Economy.spend(cost)) { Powers.upgrade(id); Audio.sfx('powerup'); toast(`${Data.powers[id].icon} ${Data.powers[id].name} is now Lv ${Powers.level(id)}!`, 'gold'); }
    } else if (b.dataset.pet) {
      const p = Data.pets.find(p => p.id === b.dataset.pet);
      if (!Pets.owned(p.id) && Economy.spend(p.price)) Pets.give(p.id);
    } else if (b.dataset.fur) {
      const f = Data.shop.furniture.find(f => f.id === b.dataset.fur);
      if (Economy.spend(f.price)) { s.house.owned.push(f.id); Save.write(); Audio.sfx('coin'); toast(`${f.icon} ${f.name} is waiting in your house!`, 'good'); }
    } else if (b.dataset.cos) {
      const c = Data.cosmetics.find(c => c.id === b.dataset.cos);
      if (Economy.spend(c.price)) { s.cosmetics.owned.push(c.id); s.cosmetics.equipped[c.slot] = c.id; Save.write(); Audio.sfx('magic'); toast(`${c.icon} ${c.name} — now wearing it!`, 'gold'); }
    }
    render();
  });

  render();
  UI.overlay(node);
  return node;
}
