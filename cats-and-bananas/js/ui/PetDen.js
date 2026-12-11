import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Data } from '../core/Assets.js';
import { drawPet } from '../entities/Critters.js';
import { Pets } from '../systems/PetSystem.js';
import { UI, el, esc } from './UIManager.js';
import { previewCanvas } from './Preview.js';

// Choose which pet follows you, pat them, and see which pets are still out there.
export function openPetDen(onClose) {
  const node = el(`<div class="screen overlay"><div class="panel has-close petden"><button class="close-x" aria-label="Close">✕</button><h2>🐾 Pet Den</h2>
    <div class="den"><div class="stage"><canvas></canvas><p class="perk center"></p><div class="row acts"></div></div><div class="grid"></div></div></div></div>`);
  const prev = previewCanvas(node.querySelector('canvas'));
  let sel = Pets.active || Save.data.pets.owned[0] || null;
  let love = 0, running = true, t = 0, last = performance.now();
  const loop = now => {
    if (!running) return;
    t += (now - last) / 1000; last = now;
    love = Math.max(0, love - 0.012);
    prev.draw((ctx, w, h) => {
      ctx.fillStyle = 'rgba(124,232,163,.25)'; ctx.beginPath(); ctx.ellipse(w / 2, h - 18, w * 0.35, 14, 0, 0, Math.PI * 2); ctx.fill();
      if (!sel) { ctx.font = '64px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🥚', w / 2, h / 2 + 20); return; }
      const sc = Math.min(w, h) / 70;
      ctx.save(); ctx.translate(w / 2, h - 20); ctx.scale(sc, sc);
      const fly = Data.pets.find(p => p.id === sel)?.move === 'fly';
      drawPet(ctx, sel, 0, fly ? -20 + Math.sin(t * 2) * 4 : 0, t, { facing: 1, anim: 'idle', love, happy: love > 0, flying: true, glow: sel === 'owl' });
      ctx.restore();
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  const render = () => {
    const d = Data.pets.find(p => p.id === sel);
    node.querySelector('.perk').innerHTML = d ? `<b>${esc(d.name)}</b><br>${esc(d.perkText)}<br><small class="muted">💕 Patted ${Save.data.pets.love[sel] || 0} times</small>` : 'No pets yet! Find them on your adventure 🌲🏖️🌌';
    node.querySelector('.acts').innerHTML = d ? `<button class="btn small pink" data-a="pat">💕 Pat</button>${Pets.active === sel ? '<button class="btn small ghost" data-a="home">🏠 Stay home</button>' : '<button class="btn small green" data-a="take">⭐ Take along</button>'}` : '';
    node.querySelector('.grid').innerHTML = Data.pets.map(p => {
      const own = Pets.owned(p.id);
      return `<button class="petcard ${own ? '' : 'locked'} ${p.id === sel ? 'on' : ''} ${Pets.active === p.id ? 'active' : ''}" data-id="${p.id}" ${own ? '' : 'aria-disabled="true"'}>
        <span class="ico">${own ? p.icon : '❔'}</span><b>${own ? esc(p.name) : '???'}</b><small>${own ? (Pets.active === p.id ? '⭐ Following you' : 'Tap to choose') : esc(p.how)}</small></button>`;
    }).join('');
  };

  node.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close-x')) { running = false; Audio.sfx('boop'); UI.close(node); onClose?.(); return; }
    if (b.dataset.id) {
      if (!Pets.owned(b.dataset.id)) { Audio.sfx('oops'); return; }
      sel = b.dataset.id; Audio.sfx('pop');
    }
    if (b.dataset.a === 'pat') { Pets.pat(sel); love = 1; }
    if (b.dataset.a === 'take') { Pets.setActive(sel); Audio.sfx('chime'); }
    if (b.dataset.a === 'home') { Pets.setActive(null); Audio.sfx('boop'); }
    render();
  });
  render();
  UI.overlay(node);
}
