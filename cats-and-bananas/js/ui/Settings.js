import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { UI, el, confirmPanel } from './UIManager.js';
import { gfx, setGfx, LABEL as GFX } from '../world/Gfx.js';

const OPTIONS = [
  ['music', '🎵 Music'],
  ['sfx', '🔊 Sound effects'],
  ['vibration', '📳 Vibration'],
  ['bigButtons', '🔘 Big buttons'],
  ['depthView', '🌄 Depth view (2.5D layered map)'],
  ['calmMode', '🌙 Calm mode (slower hunger & thirst, gentler alien)'],
  ['aliens', '👽 Alien invasions (Levels 2–3)'],
];

export function applySettings() {
  document.body.classList.toggle('big-buttons', !!Save.data.settings.bigButtons);
  document.body.classList.toggle('depth-view', !!Save.data.settings.depthView);
  Audio.apply();
}

export function openSettings({ onReset } = {}) {
  const node = el(`<div class="screen overlay"><div class="panel settings has-close"><button class="close-x" aria-label="Close">✕</button><h2>⚙️ Settings</h2><div class="list"></div><div class="spacer"></div><div class="row"><button class="btn small pink" data-reset>Reset game</button></div></div></div>`);
  const list = node.querySelector('.list');
  const render = () => {
    const mode = Save.data.settings.gfxMode || 'auto';
    list.innerHTML = OPTIONS.map(([k, label]) => `<div class="toggle-row"><span>${label}</span><button class="switch ${Save.data.settings[k] ? 'on' : ''}" data-k="${k}" aria-label="${label}"></button></div>`).join('') +
      `<div class="toggle-row gfx-row"><span>🎨 Graphics${mode === 'auto' ? ` <small>(now ${GFX[gfx()]})</small>` : ''}</span><div class="seg">${['auto', 'low', 'high', 'max'].map(m => `<button class="seg-b ${mode === m ? 'on' : ''}" data-gfx="${m}">${m === 'auto' ? '🤖 Auto' : GFX[m]}</button>`).join('')}</div></div>`;
  };
  node.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close-x')) { UI.close(node); return; }
    if (b.dataset.gfx) { setGfx(b.dataset.gfx); Audio.sfx('boop'); render(); return; }
    if (b.dataset.k) {
      Save.data.settings[b.dataset.k] = !Save.data.settings[b.dataset.k];
      Save.write(); applySettings(); Audio.sfx('boop'); render();
    }
    if (b.hasAttribute('data-reset')) {
      confirmPanel('This erases your hero, coins and cosmetics.', () => { Save.reset(); UI.close(node); onReset?.(); }, { yes: 'Erase', no: 'Keep' });
    }
  });
  render();
  UI.overlay(node);
}
