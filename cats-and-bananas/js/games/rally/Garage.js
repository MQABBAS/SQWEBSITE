// 🏁 The Rally Garage: pick a world and a car, upgrade it with your coins, then DRIVE!
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { previewCanvas } from '../../ui/Preview.js';
import { toast } from '../../ui/Toast.js';
import { active as activeChallenges, level as chalLevel, allDone, MAX_LEVEL, CHALLENGES } from './Challenges.js';
import { RALLY, R, vehicles, vehicleDef, upLevels, owns, worldOpen, upgradeCost, buyUpgrade, buyVehicle, worldUnlockInfo, buyWorld, dailyChallenge } from './Progress.js';
import { MAX_UP, seatOf, HERO_SCALE } from './Specs.js';
import { drawCarPreview } from './Vehicle.js';
import { adChip, needCoins } from '../../ui/AdOffers.js';
import { Ads } from '../../core/Ads.js';

export function openGarage({ onDrive, onExit, onDoodle }) {
  const S = R();
  let vi = Math.max(0, vehicles().findIndex(v => v.id === S.vehicle));
  const node = el(`<div class="screen overlay rally-garage"><div class="panel has-close garage">
    <button class="close-x" aria-label="Back to the map">✕</button>
    <div class="g-head"><h2>🏁 Banana Hill Rally</h2><span class="g-coins" data-coins></span>${adChip()}</div>
    <div class="g-body">
      <div class="g-car">
        <div class="g-pick"><button class="btn small icon ghost" data-a="prev" aria-label="Previous car">◀</button><canvas></canvas><button class="btn small icon ghost" data-a="next" aria-label="Next car">▶</button></div>
        <div class="g-name"></div>
        <div class="g-ups"></div>
      </div>
      <div class="g-side">
        <h3>🌍 Worlds</h3>
        <div class="g-worlds"></div>
        <div class="g-daily"></div>
        <div class="g-chal"></div>
        <button class="btn big green g-go" data-a="go">🏁 DRIVE!</button>
      </div>
    </div></div></div>`);
  const prev = previewCanvas(node.querySelector('canvas'));
  let running = true, t = 0, last = performance.now();
  const hero = Save.data.hero, cos = Save.data.cosmetics.equipped, pet = Save.data.pets.active;
  const loop = now => {
    if (!running) return;
    t += (now - last) / 1000; last = now;
    const def = vehicles()[vi];
    prev.draw((ctx, w, h) => {
      ctx.fillStyle = 'rgba(124,232,163,.3)'; ctx.beginPath(); ctx.ellipse(w / 2, h - 12, w * 0.4, 9, 0, 0, Math.PI * 2); ctx.fill();
      const sc = Math.min(w / 190, h / 120);
      ctx.save(); ctx.translate(w / 2, h - 12); ctx.scale(sc, sc);
      const seat = seatOf(def);
      const groundY = -(def.wheels[0].ly + def.rest + def.wheels[0].r);
      drawCarPreview(ctx, def, 0, groundY + Math.sin(t * 3) * 1.2, { hero, cos, pet, t, seat, head: { lx: seat[0] + 16 * HERO_SCALE, ly: seat[1] - 54 * HERO_SCALE }, spin: 0 });
      if (!owns(def.id)) { ctx.font = '34px serif'; ctx.textAlign = 'center'; ctx.fillText('🔒', 0, groundY - 40); }
      ctx.restore();
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  const pips = n => Array.from({ length: MAX_UP }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
  const render = () => {
    const def = vehicles()[vi], own = owns(def.id);
    node.querySelector('.g-coins').textContent = `🪙 ${Save.data.coins}`;
    node.querySelector('.g-name').innerHTML = `<b>${def.icon} ${esc(def.name)}</b><small>${esc(def.text)}</small>` +
      (own ? (S.vehicle === def.id ? '<span class="tag">⭐ Driving this one</span>' : '<button class="btn small green" data-a="use">Drive this car</button>')
        : `<button class="btn small" data-a="buy" ${Save.data.coins < def.price && !Ads.offer() ? 'disabled' : ''}>Buy for 🪙 ${def.price}</button>`) +
      (def.id === 'doodle' && onDoodle ? '<button class="btn small ghost" data-a="doodle">🎨 Edit in Doodle Lab</button>' : '');
    const lv = upLevels(def.id);
    node.querySelector('.g-ups').innerHTML = own ? RALLY.upgrades.filter(u => !u.only || u.only === def.id).map(u => {
      const n = lv[u.id] || 0, cost = upgradeCost(def.id, u.id, n);
      return `<button class="g-up" data-up="${u.id}" ${cost == null || Save.data.coins < cost ? 'aria-disabled="true"' : ''}>
        <span class="ico">${u.icon}</span><b>${esc(u.name)}</b><span class="pips">${pips(n)}</span><small>${cost == null ? 'MAX ⭐' : `🪙 ${cost}`}</small></button>`;
    }).join('') : '<p class="muted center">Buy this car to upgrade it!</p>';
    node.querySelector('.g-worlds').innerHTML = RALLY.worlds.map(w => {
      const open = worldOpen(w.id), info = worldUnlockInfo(w), best = S.best[w.id] || 0;
      return `<button class="g-world ${open ? '' : 'locked'} ${S.world === w.id ? 'on' : ''}" data-w="${w.id}">
        <span class="ico">${open ? w.icon : '🔒'}</span><span class="txt"><b>${esc(w.name)}</b>
        <small>${open ? (best ? `Best: ${best} m` : 'Not driven yet') : `Drive ${info.m} m in ${info.from.icon} (best ${info.best} m) or 🪙 ${info.coins}`}</small></span></button>`;
    }).join('');
    const dc = dailyChallenge();
    node.querySelector('.g-daily').innerHTML = `📅 <b>Today:</b> ${dc.done ? '✅ Done! Come back tomorrow' : `drive ${dc.m} m in ${RALLY.worlds.find(w => w.id === dc.world).icon} with the ${vehicleDef(dc.vehicle).icon} for 🪙 ${dc.coins}`}`;
    const done = (S.chal ||= { done: [] }).done;
    node.querySelector('.g-chal').innerHTML = allDone(done) ? '🎯 <b>All challenges done!</b> You are a Rally Legend 🏆'
      : `🎯 <b>Challenge Level ${chalLevel(done)}/${MAX_LEVEL}</b> <small>(${done.length}/${CHALLENGES.length} done)</small><ul>${activeChallenges(done).map(c => `<li>${esc(c.text)}</li>`).join('')}</ul>`;
    node.querySelector('.g-go').disabled = !owns(S.vehicle) || !worldOpen(S.world);
    // the big button always says which car you will really drive (no surprises)
    const cur = vehicleDef(S.vehicle);
    node.querySelector('.g-go').innerHTML = `🏁 DRIVE the ${cur.icon} ${esc(cur.name)}!` + (def.id !== S.vehicle ? `<small style="display:block;font-size:12px">${own ? 'Tap “Drive this car” to switch' : `The ${esc(def.name)} isn’t yours yet`}</small>` : '');
  };

  node.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const def = vehicles()[vi];
    if (b.classList.contains('close-x')) { running = false; Audio.sfx('boop'); UI.close(node); onExit?.(); return; }
    const a = b.dataset.a;
    if (a === 'prev' || a === 'next') { const V = vehicles(); vi = (vi + (a === 'next' ? 1 : -1) + V.length) % V.length; Audio.sfx('pop'); if (owns(V[vi].id)) S.vehicle = V[vi].id; Save.write(); }
    if (a === 'doodle') { running = false; Audio.sfx('boop'); UI.close(node); onDoodle(); return; }
    if (a === 'use') { S.vehicle = def.id; Save.write(); Audio.sfx('chime'); }
    if (a === 'buy') { if (buyVehicle(def.id)) { Audio.sfx('fanfare'); toast(`🎉 You got the ${def.name}!`, 'gold'); } else { Audio.sfx('oops'); if (!needCoins(def.price - Save.data.coins, `the ${def.name}`)) toast('Not enough coins yet! 🪙'); } }
    if (b.dataset.up) {
      const n = upLevels(def.id)[b.dataset.up] || 0, cost = upgradeCost(def.id, b.dataset.up, n);
      if (cost == null) { toast('Already the best it can be! ⭐'); }
      else if (buyUpgrade(def.id, b.dataset.up)) { Audio.sfx('powerup'); toast(`${RALLY.upgrades.find(u => u.id === b.dataset.up).icon} Upgraded! Level ${n + 1}`, 'good'); }
      else { Audio.sfx('oops'); toast(`You need 🪙 ${cost}. Drive more to earn coins!`); }
    }
    if (b.dataset.w) {
      const w = RALLY.worlds.find(o => o.id === b.dataset.w);
      if (worldOpen(w.id)) { S.world = w.id; Audio.sfx('pop'); Save.write(); }
      else {
        const info = worldUnlockInfo(w);
        if (Save.data.coins >= info.coins) {
          if (buyWorld(w.id)) { S.world = w.id; Save.write(); Audio.sfx('fanfare'); toast(`${w.icon} ${w.name} is open!`, 'gold'); }
        } else { Audio.sfx('oops'); toast(`Drive ${info.m} m in ${info.from.name} to open it! (or 🪙 ${info.coins})`); }
      }
    }
    if (a === 'go') {
      if (!owns(S.vehicle)) { toast('Pick a car you own first!'); return; }
      running = false; Audio.sfx('chime'); UI.close(node);
      onDrive?.({ world: S.world, vehicle: S.vehicle });
      return;
    }
    render();
  });
  render();
  UI.overlay(node);
  return { close() { running = false; UI.close(node); } };
}
