import { Save } from '../core/Save.js';
import { Data } from '../core/Assets.js';
import { Audio } from '../core/Audio.js';
import { Economy } from '../systems/EconomySystem.js';
import { Powers } from '../systems/PowerSystem.js';
import { Pets } from '../systems/PetSystem.js';
import { UI, el, esc } from './UIManager.js';
import { toast } from './Toast.js';
import { ADS } from '../core/AdsConfig.js';
import { Ads } from '../core/Ads.js';
import { adChip } from './AdOffers.js';

// The Banana Bazaar: snacks, power upgrades and cosmetics.
export function openShop(onClose, { home } = {}) {
  const node = el(`<div class="screen overlay"><div class="panel shop-panel has-close"><button class="close-x" aria-label="Close">✕</button><h2>🛒 Banana Bazaar</h2><div class="wallet"><span class="coins" data-coins></span>${adChip()}<span class="hearts"></span></div><div class="body"></div></div></div>`);
  const body = node.querySelector('.body');

  const row = (icon, name, desc, btn) => `<div class="item"><div class="ico">${icon}</div><div class="info"><b>${esc(name)}</b><small>${esc(desc)}</small></div>${btn}</div>`;

  const render = () => {
    const s = Save.data;
    node.querySelector('.coins').textContent = `🪙 ${s.coins}`;
    node.querySelector('.hearts').textContent = `❤️ ${s.hearts}`;
    let html = '';
    if (Ads.canReward) html += `<div class="shop-list">${row('📺', 'Free coins', `Watch a short video for 🪙 ${ADS.rewardCoins} · ${Ads.rewardsLeft} left today`, '<button class="btn small" data-a="adcoins" style="background:linear-gradient(#FFF3B0,#FFD84D)">📺 Watch</button>')}</div>`;
    html += '<h3>🍽️ Snacks & supplies</h3><div class="shop-list">';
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
    html += home ? '</div><h3>🏠 Furniture for your home</h3><div class="shop-list">' : '';
    if (home) html += row('✏️', 'Home designer', `More than 80 things to choose from in 9 sets, plus walls and floors. Buy them right inside your home while you decorate.`,
      `<button class="btn small green" data-a="home">🏠 Open my home</button>`);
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
    } else if (b.dataset.a === 'adcoins') {
      b.disabled = true;
      Ads.watchForCoins(n => { Economy.add(n); Audio.sfx('coin'); toast(`📺 Thanks for watching! +🪙 ${n}`, 'gold'); }).then(() => render());
      return;
    } else if (b.dataset.a === 'home') {
      Audio.sfx('open'); UI.close(node); home?.(); return;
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
