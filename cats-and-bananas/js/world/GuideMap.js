// 🗺️ The guide map: the whole town from above, with pins for every place, your quest, and you.
// Tap a pin to set your GPS: a dotted trail then leads you there.
import { UI, el, esc } from '../ui/UIManager.js';
import { Audio } from '../core/Audio.js';
import { OUTLINE as OUT, ell } from '../core/Renderer.js';
import { inLand } from './gen/Town.js';
import { inWater } from './gen/City.js';



export function openGuideMap(scene) {
  const { town } = scene, T = town.T;
  const pins = [
    ...town.places.map(p => ({ id: p.id, x: p.door.x, y: p.door.y, icon: p.icon, name: p.name })),
  ];
  const goal = scene.questTarget();
  const node = el(`<div class="screen overlay gmap-wrap"><div class="panel has-close gmap">
    <button class="close-x" aria-label="Close the map">✕</button>
    <h2>🗺️ ${esc(scene.M?.id === 'banana' || !scene.M ? 'Banana Island town' : `${scene.M.name} ${scene.M.flag || ''}`)}</h2>
    <p class="gmap-hint">${goal ? `📍 Your quest: <b>${esc(goal.text)}</b>` : 'Tap a place to set your GPS 🧭'}</p>
    <div class="gmap-box"><canvas></canvas>
      ${pins.map(p => `<button class="gmap-pin ${scene.gps?.id === p.id ? 'on' : ''}" data-id="${p.id}" style="left:${p.x / T.W * 100}%;top:${p.y / T.H * 100}%" aria-label="${esc(p.name)}">${p.icon}<span>${esc(p.name)}</span></button>`).join('')}
      ${goal ? `<span class="gmap-goal" style="left:${goal.x / T.W * 100}%;top:${goal.y / T.H * 100}%">❗</span>` : ''}
      <span class="gmap-me" style="left:${scene.me.x / T.W * 100}%;top:${scene.me.y / T.H * 100}%">🔵</span>
    </div>
    <div class="row"><button class="btn small ghost" data-a="clear">🧭 GPS off</button><button class="btn small" data-a="quest" ${goal ? '' : 'disabled'}>❗ Follow my quest</button></div>
  </div></div>`);
  const cv = node.querySelector('canvas');
  requestAnimationFrame(() => {
    const box = node.querySelector('.gmap-box'), w = box.clientWidth, h = box.clientHeight;
    cv.width = w * 2; cv.height = h * 2; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    const ctx = cv.getContext('2d'); ctx.scale(2 * w / T.W, 2 * h / T.H);
    const s = 32;
    if (T.shape === 'rect') {
      // a city: dusty ground, the river, the park, the old city, the roads
      ctx.fillStyle = '#E6D3A8'; ctx.fillRect(0, 0, T.W, T.H);
      ctx.fillStyle = '#B6DC8A'; ctx.fillRect(0, 2020, T.W, T.H - 2020);
      ctx.fillStyle = '#5AAFD6'; for (let x = 0; x < T.W; x += s) for (let y = 0; y < 400; y += s) if (inWater(T, x + s / 2, y + s / 2)) ctx.fillRect(x, y, s + 1, s + 1);
      if (T.park) { ctx.fillStyle = '#93D46B'; ctx.fillRect(T.park.x, T.park.y, T.park.w, T.park.h); }
      if (T.walled) { ctx.fillStyle = '#D9AF83'; ctx.fillRect(T.walled.x, T.walled.y, T.walled.w, T.walled.h); }
      ctx.fillStyle = '#6A6763'; for (const b of town.roadBoxes) ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = '#B8694A'; for (const b of town.walls) ctx.fillRect(b.x, b.y, b.w, b.h);
    } else {
      ctx.fillStyle = '#4FB6EC'; ctx.fillRect(0, 0, T.W, T.H);
      // land, sampled coarsely
      for (let y = 0; y < T.H; y += s) for (let x = 0; x < T.W; x += s) if (inLand(T, x + s / 2, y + s / 2)) { ctx.fillStyle = inLand(T, x + s / 2, y + s / 2, 70) ? '#8ED66B' : '#F7DE9A'; ctx.fillRect(x, y, s + 1, s + 1); }
      const R = T.ring; ctx.strokeStyle = '#6E7A8A'; ctx.lineWidth = R.width; ctx.beginPath(); ctx.ellipse(R.cx, R.cy, R.rx, R.ry, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#F2E2C0'; ell(ctx, T.plaza.x, T.plaza.y, T.plaza.r, T.plaza.r * 0.8); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = OUT;
    for (const p of town.places) { const b = p.box; ctx.fillStyle = p.color; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeRect(b.x, b.y, b.w, b.h); }
    ctx.fillStyle = '#E3D4FF'; for (const hs of town.houses) ctx.fillRect(hs.box.x, hs.box.y, hs.box.w, hs.box.h);
    ctx.fillStyle = '#3F9A5A'; for (const tr of town.trees) { ell(ctx, tr.x, tr.y - 20, 26, 22); ctx.fill(); }
  });
  const close = () => UI.close(node);
  node.querySelector('.close-x').onclick = close;
  node.addEventListener('click', e => {
    const pin = e.target.closest('[data-id]'), a = e.target.closest('[data-a]')?.dataset.a;
    if (pin) { const p = town.placeById[pin.dataset.id]; scene.setGps({ id: p.id, x: p.door.x, y: p.door.y, name: p.name }); Audio.sfx('chime'); close(); }
    else if (a === 'clear') { scene.setGps(null); close(); }
    else if (a === 'quest') { scene.setGps('quest'); close(); }
  });
  UI.overlay(node);
  return node;
}
