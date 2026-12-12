import { Audio } from '../core/Audio.js';
import { UNICORNS, UNICORN_POWERS, Unicorns } from '../systems/Unicorns.js';
import { drawUnicorn } from '../entities/Unicorn.js';
import { UI, el, esc } from './UIManager.js';
import { previewCanvas } from './Preview.js';

// 🦄 Ask your unicorn friend to walk with you, carry you, wait, or grant a wish.
// `scene` describes what is possible right now (see LevelScene.unicornState).
export function openUnicornMenu(scene, sel, onDone, { welcome = false } = {}) {
  const friends = Unicorns.friends;
  sel = sel && Unicorns.isFriend(sel) ? sel : (Unicorns.companion || friends[0]);
  const node = el(`<div class="screen overlay"><div class="panel has-close petden unimenu"><button class="close-x" aria-label="Close">✕</button><h2>🦄 Unicorn Friends</h2><p class="uni-welcome hidden"></p>
    <div class="den"><div class="stage"><canvas></canvas><p class="perk center"></p><div class="uni-powers"></div></div>
    <div class="uni-side"><div class="uni-acts"></div><div class="grid uni-grid"></div></div></div></div></div>`);
  const prev = previewCanvas(node.querySelector('canvas'));
  let running = true, t = 0, last = performance.now(), love = 0;
  const loop = now => {
    if (!running) return;
    t += (now - last) / 1000; last = now;
    love = Math.max(0, love - 0.01);
    prev.draw((ctx, w, h) => {
      ctx.fillStyle = 'rgba(183,156,255,.25)'; ctx.beginPath(); ctx.ellipse(w / 2, h - 14, w * 0.35, 12, 0, 0, Math.PI * 2); ctx.fill();
      const sc = Math.min(w / 200, h / 190);
      ctx.save(); ctx.translate(w / 2 - 6 * sc, h - 16); ctx.scale(sc, sc);
      drawUnicorn(ctx, 0, 0, t, UNICORNS[sel], { facing: 1, anim: 'idle', love, happy: love > 0.4, shadow: false });
      ctx.restore();
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  const close = (action = null) => {
    running = false;
    UI.close(node);
    onDone?.(action, sel);
  };

  const render = () => {
    const d = UNICORNS[sel];
    const st = scene.unicornState(sel);
    node.querySelector('.perk').innerHTML = `<b>${d.icon} ${esc(d.name)}</b><br><small>${esc(st.label)}</small>`;
    const btn = (a, cls, label, ok = true, why = '') =>
      `<button class="btn ${cls} ${ok ? '' : 'off'}" data-a="${a}" ${ok ? '' : `data-why="${esc(why)}"`}>${label}</button>`;
    node.querySelector('.uni-acts').innerHTML = [
      st.mode !== 'walk' ? btn('walk', 'green big', '🚶 Walk with me!') : '',
      st.mode !== 'ride' ? btn('ride', 'purple', '🏇 Let me ride you!', st.canRide, st.rideWhy) : btn('walk', 'blue', '⬇️ Hop off (walk)'),
      st.withYou ? btn('wait', 'blue', '🌳 Wait here for me') : '',
      st.present && st.mode !== 'home' ? btn('home', 'ghost', '🏠 Go home and rest') : '',
      btn('wish', 'pink', st.wished ? '🌟 Wish used (1 per level)' : '🌟 Make a wish!', !st.wished, 'You already made a wish in this level. Try again in the next level! 🌟'),
      btn('pat', 'ghost small', '💕 Pat'),
    ].join('');
    node.querySelector('.uni-grid').innerHTML = friends.length > 1 ? friends.map(id => {
      const u = UNICORNS[id], s2 = scene.unicornState(id);
      return `<button class="petcard ${id === sel ? 'on' : ''}" data-id="${id}"><span class="ico">🦄</span><b>${u.icon} ${esc(u.name)}</b><small>${esc(s2.short)}</small></button>`;
    }).join('') : '';
    node.querySelector('.uni-powers').innerHTML = `<h3>✨ ${esc(d.name)}'s magic powers</h3><div class="uni-plist">` + UNICORN_POWERS.map(p =>
      `<div class="uni-power ${p.id === d.fav ? 'fav' : ''}"><span>${p.icon}</span><div><b>${esc(p.name)}${p.id === d.fav ? ' ⭐' : ''}</b><small>${esc(p.id === d.fav ? d.favText : p.text)}</small></div></div>`).join('') +
      `</div><p class="muted center"><small>Magic works when your unicorn walks with you, or when you ride it.</small></p>`;
  };

  node.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close-x')) { Audio.sfx('boop'); close(); return; }
    if (b.dataset.id) { sel = b.dataset.id; Audio.sfx('pop'); render(); return; }
    const a = b.dataset.a;
    if (!a) return;
    if (b.classList.contains('off')) { Audio.sfx('oops'); b.textContent = b.dataset.why || b.textContent; return; }
    if (a === 'pat') { love = 1; Audio.sfx('neigh'); return; }
    close(a);
  });
  if (welcome) {
    const w = node.querySelector('.uni-welcome');
    w.textContent = `💖 ${UNICORNS[sel].name} is your friend forever! What should ${UNICORNS[sel].name} do?`;
    w.classList.remove('hidden');
  }
  render();
  UI.overlay(node);
  Audio.sfx('harp');
}
