import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Data } from '../core/Assets.js';
import { drawPet } from '../entities/Critters.js';
import { Pets } from '../systems/PetSystem.js';
import { UI, el, esc } from './UIManager.js';
import { previewCanvas } from './Preview.js';
import { toast } from './Toast.js';
import * as Care from '../systems/PetCare.js';
import { star } from '../core/Renderer.js';

// Choose which pet follows you, pat them, and see which pets are still out there.
export function openPetDen(onClose) {
  const node = el(`<div class="screen overlay"><div class="panel has-close petden"><button class="close-x" aria-label="Close">✕</button><h2>🐾 Pet Den</h2>
    <div class="den"><div class="stage"><canvas></canvas><p class="perk center"></p><div class="row acts"></div></div><div class="grid"></div></div></div></div>`);
  const prev = previewCanvas(node.querySelector('canvas'));
  let sel = Pets.active || Save.data.pets.owned[0] || null;
  let love = 0, running = true, t = 0, last = performance.now(), act = null, actT = 0;
  Care.migrate(Save.data.pets);
  const loop = now => {
    if (!running) return;
    t += (now - last) / 1000; last = now;
    love = Math.max(0, love - 0.012); actT = Math.max(0, actT - 0.016);
    prev.draw((ctx, w, h) => {
      ctx.fillStyle = 'rgba(124,232,163,.25)'; ctx.beginPath(); ctx.ellipse(w / 2, h - 18, w * 0.35, 14, 0, 0, Math.PI * 2); ctx.fill();
      if (!sel) { ctx.font = '64px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🥚', w / 2, h / 2 + 20); return; }
      const sc = Math.min(w, h) / 70;
      ctx.save(); ctx.translate(w / 2, h - 20); ctx.scale(sc, sc);
      const fly = Data.pets.find(p => p.id === sel)?.move === 'fly';
      drawPet(ctx, sel, 0, fly ? -20 + Math.sin(t * 2) * 4 : 0, t, { facing: 1, anim: 'idle', love, happy: love > 0, flying: true, glow: sel === 'owl' });
      ctx.restore();
      // the care action playing out
      if (actT > 0 && act) {
        const cx = w / 2, cy = h - 20 - 30 * sc;
        ctx.font = `${Math.round(18 * sc / 2 + 14)}px sans-serif`; ctx.textAlign = 'center';
        if (act === 'feed') ctx.fillText('🍖', cx + 30 * sc / 2, cy + 10 - (1 - actT / 2) * 10);
        if (act === 'bath') for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(190,235,255,.8)'; ctx.beginPath(); ctx.arc(cx + Math.sin(t * 3 + i) * 50, cy - ((t * 40 + i * 17) % 80), 5 + (i % 3) * 2, 0, Math.PI * 2); ctx.fill(); }
        if (act === 'play') ctx.fillText('🎾', cx + Math.sin(t * 6) * 60, cy - Math.abs(Math.sin(t * 6)) * 50);
        if (act === 'brush') for (let i = 0; i < 4; i++) star(ctx, cx + Math.cos(t * 4 + i * 1.6) * 40, cy + Math.sin(t * 4 + i * 1.6) * 24, 5, '#FFF3A6', null);
      }
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  const render = () => {
    const d = Data.pets.find(p => p.id === sel);
    const r = d && Care.rec(Save.data.pets.care, sel), st = r && Care.stageOf(r.xp), nx = r && Care.nextStage(r.xp);
    const grow = !r ? '' : r.golden ? '<div class="grow gold">✨ Golden! The most loved pet ever.</div>'
      : nx ? `<div class="grow"><span>${st.icon} ${st.name}</span><i><b style="width:${Math.round(Care.progress(r.xp) * 100)}%"></b></i><span>${nx.icon} ${nx.name}</span></div>`
      : `<div class="grow"><span>🌳 Grown-up</span><i><b style="width:${Math.round(Math.min(1, (r.grownDays?.length || 0) / Care.GOLD_DAYS) * 100)}%"></b></i><span>✨ Golden</span></div><small class="muted">Care for ${esc(d.name)} on ${Care.GOLD_DAYS - (r.grownDays?.length || 0)} more day${Care.GOLD_DAYS - (r.grownDays?.length || 0) === 1 ? '' : 's'} to make it golden</small>`;
    node.querySelector('.perk').innerHTML = d ? `<b>${esc(d.name)}</b><br>${esc(d.perkText)}${grow}<small class="muted">💕 Patted ${Save.data.pets.love[sel] || 0} times · 🐾 Walks in town help too</small>` : 'No pets yet! Find them on your adventure 🌲🏖️🌌';
    node.querySelector('.acts').innerHTML = d ? `${Object.entries(Care.ACTIONS).map(([id, a]) => `<button class="btn small ${Care.ready(r, id) ? 'blue' : 'ghost'}" data-care="${id}">${a.icon} ${a.name}</button>`).join('')}<button class="btn small pink" data-a="pat">💕 Pat</button>${Pets.active === sel ? '<button class="btn small ghost" data-a="home">🏠 Stay home</button>' : '<button class="btn small green" data-a="take">⭐ Take along</button>'}` : '';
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
    if (b.dataset.care) {
      const a = Care.ACTIONS[b.dataset.care], res = Pets.care(sel, b.dataset.care);
      act = b.dataset.care; actT = 2; love = 1; Audio.sfx(a.sfx);
      if (res.xp) toast(`${a.icon} ${a.say} +${res.xp} growing points`, 'good');
      else if (res.wait) toast(`${a.icon} ${a.say} (More growing points in ${res.wait} min.)`);
    }
    if (b.dataset.a === 'take') { Pets.setActive(sel); Audio.sfx('chime'); }
    if (b.dataset.a === 'home') { Pets.setActive(null); Audio.sfx('boop'); }
    render();
  });
  render();
  UI.overlay(node);
}
