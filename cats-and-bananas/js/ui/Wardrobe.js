import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { cosmetic } from '../core/Assets.js';
import { drawCharacter } from '../entities/Character.js';
import { UI, el, esc } from './UIManager.js';
import { previewCanvas } from './Preview.js';

const SLOTS = [['hat', '🎩 Hats'], ['face', '🎨 Face'], ['eyes', '😎 Eyes'], ['neck', '🎀 Neck & capes'], ['aura', '✨ Aura']];

// Mix and match unlocked cosmetics.
export function openWardrobe(onClose) {
  const node = el(`<div class="screen overlay"><div class="panel has-close"><button class="close-x" aria-label="Close">✕</button><h2>👗 Wardrobe</h2><div class="wardrobe"><canvas></canvas><div class="slots"></div></div></div></div>`);
  const slots = node.querySelector('.slots');
  const prev = previewCanvas(node.querySelector('canvas'));
  let running = true, t = 0, last = performance.now();
  const loop = now => {
    if (!running) return;
    t += (now - last) / 1000; last = now;
    prev.draw((ctx, w, h) => {
      const sc = Math.min(w / 80, h / 120);
      drawCharacter(ctx, Save.data.hero, { x: w / 2 - 6 * sc, y: h - 14, scale: sc, t, cos: Save.data.cosmetics.equipped, anim: 'idle' });
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  const render = () => {
    const { owned, equipped } = Save.data.cosmetics;
    if (!owned.length) {
      slots.innerHTML = `<p class="center" style="margin-top:30px"><b>No cosmetics yet!</b><br>Win reward boxes after levels, or buy some in the 🛒 shop.</p>`;
      return;
    }
    let html = '';
    for (const [slot, label] of SLOTS) {
      const items = owned.map(cosmetic).filter(c => c && c.slot === slot);
      if (!items.length) continue;
      html += `<h3>${label}</h3><div class="chips">` + items.map(c => `<button class="chip ${equipped[slot] === c.id ? 'on' : ''}" data-id="${c.id}"><span class="ico">${c.icon}</span>${esc(c.name)}</button>`).join('') + '</div>';
    }
    html += '<p class="muted">Tap to wear, tap again to take off.</p>';
    slots.innerHTML = html;
  };

  node.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close-x')) { running = false; Audio.sfx('boop'); UI.close(node); onClose?.(); return; }
    const c = cosmetic(b.dataset.id);
    if (!c) return;
    const eq = Save.data.cosmetics.equipped;
    eq[c.slot] = eq[c.slot] === c.id ? null : c.id;
    Save.write();
    Audio.sfx('pop');
    render();
  });

  render();
  UI.overlay(node);
}
