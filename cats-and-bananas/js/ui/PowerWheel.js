import { Data } from '../core/Assets.js';
import { Audio } from '../core/Audio.js';
import { Powers } from '../systems/PowerSystem.js';
import { UI, el } from './UIManager.js';

// Radial menu for choosing a power. Calls back with the power id, or null if closed.
export function openPowerWheel(onPick) {
  const pos = { earth: [50, 12], wind: [88, 50], water: [50, 88], space: [12, 50] };
  const opts = Powers.ids.map(id => {
    const p = Data.powers[id], lvl = Powers.level(id), cd = Powers.cooldownLeft(id);
    return `<button class="opt ${id} ${lvl ? '' : 'locked'}" data-id="${id}" style="left:${pos[id][0]}%;top:${pos[id][1]}%">${lvl ? p.icon : '🔒'}<small>${p.name}${lvl ? '' : ` · Lv${p.unlockLevel}`}</small>${lvl && cd > 0 ? `<span class="cd">${cd.toFixed(1)}</span>` : ''}</button>`;
  }).join('');
  const node = el(`<div class="screen overlay"><div class="wheel">${opts}<div class="hub">Choose a power ✨</div></div></div>`);
  let done = false;
  const finish = id => { if (done) return; done = true; UI.close(node); onPick(id); };
  node.addEventListener('click', e => {
    const b = e.target.closest('.opt');
    if (!b) { finish(null); return; }
    const id = b.dataset.id;
    if (!Powers.unlocked(id)) { Audio.sfx('oops'); b.animate([{ transform: 'translate(-50%,-50%) rotate(-8deg)' }, { transform: 'translate(-50%,-50%) rotate(8deg)' }, { transform: 'translate(-50%,-50%)' }], { duration: 300 }); return; }
    Audio.sfx('boop');
    finish(id);
  });
  UI.overlay(node);
}
