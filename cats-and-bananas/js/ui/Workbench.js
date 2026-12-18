import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Events } from '../core/EventBus.js';
import { RECIPES, TOOLS, BLOCKS, itemInfo } from '../systems/Blocks.js';
import { UI, el, esc } from './UIManager.js';
import { toast } from './Toast.js';

// 🔨 The Workbench: turn what you gathered into new blocks and tools. Recipes are shown as pictures.
export function openWorkbench(onClose, { creative = false } = {}) {
  const s = Save.data;
  s.blocks ||= {}; s.tools ||= {};
  const node = el(`<div class="screen overlay"><div class="panel has-close workbench"><button class="close-x" aria-label="Close">✕</button>
    <h2>🔨 Workbench</h2><p class="sub muted">Tap <b>Make</b> to craft. Green = you have enough!</p><div class="recipes"></div></div></div>`);
  const list = node.querySelector('.recipes');
  const have = id => creative ? 99 : (s.blocks[id] || 0);

  const render = () => {
    list.innerHTML = RECIPES.filter(R => !R.sandbox || creative).map(R => {
      const out = itemInfo(R.id);
      const owned = R.tool && s.tools[R.id];
      const ok = !owned && Object.entries(R.needs).every(([id, n]) => have(id) >= n);
      const needs = Object.entries(R.needs).map(([id, n]) => `<span class="need ${have(id) >= n ? 'ok' : 'no'}">${itemInfo(id).icon} ${n}<small>${esc(itemInfo(id).name)} (${creative ? '∞' : have(id)})</small></span>`).join('<i>+</i>');
      return `<div class="recipe ${ok ? 'can' : ''} ${owned ? 'owned' : ''}" data-r="${R.id}">
        <div class="needs">${needs}</div><i class="arrow">➜</i>
        <div class="out"><span class="big">${out.icon}</span><b>${esc(out.name)}${R.makes > 1 ? ` ×${R.makes}` : ''}</b>${R.text ? `<small>${esc(R.text)}</small>` : ''}</div>
        <button class="btn small ${ok ? 'green' : 'ghost'}" data-make="${R.id}" ${ok ? '' : 'disabled'}>${owned ? '✅ Got it' : 'Make'}</button></div>`;
    }).join('');
  };

  node.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close-x')) { Audio.sfx('boop'); UI.close(node); onClose?.(); return; }
    const id = b.dataset.make;
    if (!id) return;
    const R = RECIPES.find(r => r.id === id);
    if (!R || (R.tool && s.tools[id])) return;
    if (!Object.entries(R.needs).every(([k, n]) => have(k) >= n)) { Audio.sfx('oops'); return; }
    if (!creative) for (const [k, n] of Object.entries(R.needs)) s.blocks[k] -= n;
    if (R.tool) { s.tools[id] = true; toast(`${TOOLS[id].icon} You made a ${TOOLS[id].name}!`, 'gold'); }
    else { s.blocks[id] = (s.blocks[id] || 0) + (R.makes || 1); toast(`${BLOCKS[id].icon} +${R.makes || 1} ${BLOCKS[id].name}!`, 'good'); }
    Audio.sfx('craft');
    Save.write();
    Events.emit('item:crafted', { id });
    render();
    const card = list.querySelector(`[data-r="${id}"]`);
    card?.classList.add('made'); setTimeout(() => card?.classList.remove('made'), 500);
  });
  render();
  UI.overlay(node);
  return node;
}
