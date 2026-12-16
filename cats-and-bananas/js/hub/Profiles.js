// 👫 Who's playing? Up to 4 players share a device, each with their own hero, progress and age mode.
import { Save, MAX_PROFILES } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { UI, el, esc, confirmPanel } from '../ui/UIManager.js';
import { MODES, AgeMode } from './AgeMode.js';
import { heroIcon } from '../entities/Character.js';

const modeButtons = (sel, attr) => Object.values(MODES).map(m =>
  `<button class="age ${sel === m.id ? 'on' : ''}" ${attr}="${m.id}" aria-pressed="${sel === m.id}"><span class="ico">${m.icon}</span><b>${m.name}</b><small>${m.ages}</small></button>`).join('');

export function openProfiles({ onSwitch, onNewPlayer } = {}) {
  const node = el(`<div class="screen overlay"><div class="panel has-close players"><button class="close-x" aria-label="Close">✕</button>
    <h2>👫 Who's playing?</h2><div class="p-list"></div>
    <h3>Age mode for <span class="p-me"></span></h3><div class="ages"></div><p class="muted center p-text"></p></div></div>`);
  const render = () => {
    const list = Save.profiles();
    node.querySelector('.p-list').innerHTML = list.map(p => `
      <div class="p-card ${p.active ? 'on' : ''}">
        <button class="p-pick" data-id="${p.id}" aria-label="Play as ${esc(p.name)}"><span class="ico">${p.hero ? (heroIcon(p.hero)) : '❔'}</span>
          <b>${esc(p.name)}</b><small>${MODES[p.ageMode]?.icon || ''} ${MODES[p.ageMode]?.name || ''} · ⭐ ${p.stars || 0}</small>${p.active ? '<span class="tag">Playing</span>' : ''}</button>
        ${!p.active && list.length > 1 ? `<button class="p-del" data-del="${p.id}" aria-label="Remove ${esc(p.name)}">🗑️</button>` : ''}
      </div>`).join('') +
      (list.length < MAX_PROFILES ? '<button class="p-card p-add" data-a="add"><span class="ico">＋</span><b>Add a player</b><small>For a brother, sister or friend</small></button>' : '');
    node.querySelector('.p-me').textContent = Save.data.hero?.name || 'this player';
    node.querySelector('.ages').innerHTML = modeButtons(AgeMode.id, 'data-mode');
    node.querySelector('.p-text').textContent = AgeMode.mode.text;
  };
  node.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close-x')) { Audio.sfx('boop'); UI.close(node); return; }
    if (b.dataset.id) {
      if (b.dataset.id !== Save.activeId) { Save.switchTo(b.dataset.id); Audio.sfx('chime'); UI.close(node); onSwitch?.(); }
      return;
    }
    if (b.dataset.mode) { AgeMode.set(b.dataset.mode); Audio.sfx('pop'); render(); return; }
    if (b.dataset.del) {
      const p = Save.profiles().find(o => o.id === b.dataset.del);
      confirmPanel(`Remove ${esc(p?.name || 'this player')}? Their progress will be erased.`, () => { Save.removeProfile(b.dataset.del); render(); }, { yes: 'Remove', no: 'Keep' });
      return;
    }
    if (b.dataset.a === 'add') {
      // pick an age mode first, then make the hero
      const box = node.querySelector('.ages');
      node.querySelector('h3').textContent = 'How old is the new player?';
      box.innerHTML = modeButtons(null, 'data-new');
      node.querySelector('.p-text').textContent = 'You can change this later.';
      return;
    }
    if (b.dataset.new) {
      if (Save.addProfile(b.dataset.new)) { AgeMode.set(b.dataset.new); Audio.sfx('chime'); UI.close(node); onNewPlayer?.(); }
    }
  });
  render();
  UI.overlay(node);
  return node;
}
