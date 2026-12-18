// 🛡️ Your security team. A star gets Bruno and Bella; the mayor gets Rocco and Nina too, and a
// personal secretary (Saima) who walks with you and keeps giving advice. Guards look like people in
// dark suits and sunglasses (or, if you like, the animal guards). You can send up to half of them
// back to base (more than that is "too risky!") and call them back. You can also call police backup:
// two officers arrive by police car and ask what to do: secure this spot, follow you, or go and help
// people. All of it is kind and safe: guards only walk with you, wave crowds back and give tips.
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { toast } from '../ui/Toast.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { OUTLINE as OUT, ell, rr } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { careerSave, careerNow } from './CareerUI.js';
import { addLove } from './Careers.js';

const SUIT = '#23242B';
const person = (skin, hair, extra = {}) => ({ type: 'person', colors: { main: SUIT, second: '#1B1A1F', third: SUIT }, look: { skin, hair, size: 'grown', ...extra } });
export const TEAM = {
  bruno: { name: 'Bruno', face: '🦍', career: 'celebrity', look: person('#8D5524', 'buzz', { beard: '#2A1E14' }) },
  bella: { name: 'Bella', face: '🐻‍❄️', career: 'celebrity', look: person('#F1C27D', 'bun') },
  rocco: { name: 'Rocco', face: '🐘', career: 'mayor', look: person('#C68642', 'short') },
  nina: { name: 'Nina', face: '🐆', career: 'mayor', look: person('#E0AC69', 'long', { headwear: 'hijab', hijabColor: '#2B2C36' }) },
};
export const SECRETARY = { id: 'saima', name: 'Saima (your secretary)', face: '📋',
  look: { type: 'person', colors: { main: '#7A4FB8', second: '#2E2A33', third: '#3A2F55' }, look: { skin: '#E0AC69', hair: 'long', headwear: 'hijab', hijabColor: '#B79CFF', size: 'grown', glasses: true } } };

export function guardSave() { const s = careerSave(); s.guards ||= { look: 'people', away: [] }; s.guards.away ||= []; return s.guards; }
// who is on the team at all (by career progress)
export function teamIds() {
  const s = Save.data?.games?.careers; if (!s) return [];
  const ids = [];
  if ((s.careers?.celebrity?.done || []).length) ids.push('bruno', 'bella');
  if ((s.careers?.mayor?.rank || 0) >= 1) ids.push('rocco', 'nina');
  return ids;
}
export const hasSecretary = () => (Save.data?.games?.careers?.careers?.mayor?.rank || 0) >= 1;
export const maxAway = n => Math.floor(n / 2);
// the guards walking with you right now
export function walking() { const g = guardSave(); return teamIds().filter(id => !g.away.includes(id)); }

// send one back to base. Returns { ok, why }
export function sendBack(id) {
  const g = guardSave(), all = teamIds();
  if (!all.includes(id) || g.away.includes(id)) return { ok: false, why: 'not here' };
  if (g.away.length >= maxAway(all.length)) return { ok: false, why: 'risky' };
  g.away.push(id); Save.write(); return { ok: true };
}
export function callBack(id) { const g = guardSave(); g.away = id ? g.away.filter(o => o !== id) : []; Save.write(); }

// 💬 little things they say now and then (advice changes with what you are doing)
export function adviceFor(who) {
  const c = careerNow(), a = [];
  if (c) a.push(`Next: ${c.step.text}. Follow the dotted line!`, 'I have checked the route. All clear!');
  if (who === 'saima') a.push('Mayor, Banana News is asking about the new park. Shall I set up an interview?', 'Your next meeting is at the Town Hall. I printed the papers!', 'Tip: the 💼 button on the tracker shows all your missions.', 'Mayor, citizens love it when you stop and talk to them!', 'The police chief says they need more help. Maybe a new mission?');
  else a.push('Stay close, boss. Busy street ahead.', 'Crowd on the left. I’ve got it!', 'Wave to the fans! 👋', 'Water break soon? It’s hot today ☀️', 'Tip: tap the 🛡️ button to send one of us back or to call the police.');
  return a[Math.floor(Math.random() * a.length)];
}

// ---------- drawing ----------
export function drawGuardAt(ctx, id, x, y, t, moving, facing = 1) {
  const g = guardSave(), def = id === 'saima' ? SECRETARY : TEAM[id] || id;
  if (g.look === 'pets' && def.face && id !== 'saima') return drawPetGuard(ctx, def, x, y, t, moving);
  drawCharacter(ctx, def.look, { x, y, scale: 0.72, t: t + x * 0.01, anim: moving ? 'walk' : 'idle', facing, cos: id === 'saima' ? {} : { eyes: 'sunglasses' } });
  if (id !== 'saima') { ctx.strokeStyle = '#E8E8E8'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 13 * facing, y - 52); ctx.quadraticCurveTo(x + 15 * facing, y - 44, x + 11 * facing, y - 40); ctx.stroke(); }   // an earpiece
}
function drawPetGuard(ctx, g, x, y, t, moving) {
  const bob = moving ? -Math.abs(Math.sin(t * 10 + x)) * 3 : 0;
  ctx.fillStyle = 'rgba(40,20,0,.16)'; ell(ctx, x, y + 2, 20, 5); ctx.fill();
  ctx.save(); ctx.translate(x, y + bob); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.fillStyle = SUIT; rr(ctx, -15, -40, 30, 38, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-5, -40); ctx.lineTo(0, -28); ctx.lineTo(5, -40); ctx.closePath(); ctx.fill();
  ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(g.face, 0, -58);
  ctx.fillStyle = '#111'; rr(ctx, -13, -64, 11, 6, 2); ctx.fill(); rr(ctx, 2, -64, 11, 6, 2); ctx.fill(); ctx.fillRect(-2, -62, 4, 2);
  ctx.restore();
}
// a small speech bubble drawn in the world (for guards, police and the secretary)
export function worldBubble(ctx, x, y, text) {
  ctx.save(); ctx.font = 'bold 13px Nunito, sans-serif';
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (ctx.measureText(tst).width > 190 && cur) { lines.push(cur); cur = w; } else cur = tst; }
  if (cur) lines.push(cur);
  const bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 20, bh = lines.length * 16 + 12, bx = x - bw / 2, by = y - bh - 12;
  ctx.fillStyle = '#FFF8EA'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; rr(ctx, bx, by, bw, bh, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 7, by + bh - 1); ctx.lineTo(x, y - 2); ctx.lineTo(x + 7, by + bh - 1); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFF8EA'; ctx.fillRect(x - 6, by + bh - 3, 12, 3);
  ctx.fillStyle = '#4A3B2A'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, x, by + 6 + i * 16));
  ctx.restore();
}
// 🚓 a police car (top-down 3/4 view)
export function drawPoliceCar(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.fillStyle = 'rgba(40,20,0,.18)'; ell(ctx, 0, 4, 54, 12); ctx.fill();
  ctx.fillStyle = '#F4F6FA'; rr(ctx, -50, -34, 100, 34, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2F57A8'; ctx.fillRect(-48, -20, 96, 8);
  ctx.fillStyle = '#9ED8FF'; rr(ctx, -30, -52, 60, 20, 7); ctx.fill(); ctx.stroke();
  const on = Math.floor(t * 6) % 2;
  ctx.fillStyle = on ? '#E25C5C' : '#3A86FF'; rr(ctx, -12, -60, 11, 7, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = on ? '#3A86FF' : '#E25C5C'; rr(ctx, 1, -60, 11, 7, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#222'; for (const wx of [-30, 30]) { ell(ctx, wx, 0, 10, 6); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('CITY POLICE', 0, -24);
  ctx.restore();
}
// 🚘 the mayor's official car: long, black and shiny, with a driver in a cap and little flags
export const isMayor = () => (Save.data?.games?.careers?.careers?.mayor?.rank || 0) >= 1;
export function drawOfficialCar(ctx, t, bob = 0) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.fillStyle = 'rgba(40,20,0,.2)'; ell(ctx, 0, 4, 60, 12); ctx.fill();
  ctx.save(); ctx.translate(0, bob);
  ctx.fillStyle = '#17181D'; rr(ctx, -58, -34, 116, 32, 11); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#26282F'; rr(ctx, -36, -54, 66, 22, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(170,215,255,.75)'; rr(ctx, -32, -51, 28, 16, 5); ctx.fill(); rr(ctx, 0, -51, 26, 16, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-52, -30, 98, 3);   // the shine
  ctx.fillStyle = '#C9CED6'; ctx.fillRect(-56, -12, 112, 3);              // chrome trim
  ctx.fillStyle = '#FFF3B0'; ell(ctx, 54, -22, 4, 4); ctx.fill();
  // two little flags on the front wings
  for (const fx of [36, 46]) { ctx.strokeStyle = '#C9CED6'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(fx, -34); ctx.lineTo(fx, -50); ctx.stroke(); ctx.fillStyle = fx === 36 ? '#2E8B57' : '#FFD84D'; ctx.beginPath(); ctx.moveTo(fx, -50); ctx.lineTo(fx + 9 + Math.sin(t * 9 + fx) * 1.5, -46); ctx.lineTo(fx, -42); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#111'; for (const wx of [-36, 36]) { ell(ctx, wx, 0, 11, 7); ctx.fill(); }
  ctx.fillStyle = '#9AA0AA'; for (const wx of [-36, 36]) { ell(ctx, wx, 0, 4, 3); ctx.fill(); }
}
export const DRIVER = { type: 'person', colors: { main: '#1B1C22', second: '#2E2A33', third: '#1B1C22' }, look: { skin: '#C68642', hair: 'short', headwear: 'cap', hijabColor: '#1B1C22', size: 'grown' } };
export const OFFICER = c => ({ type: 'person', colors: { main: '#2F57A8', second: '#2E2A33', third: '#1E2F55' }, look: { skin: c, hair: 'short', headwear: 'cap', hijabColor: '#1E2F55', size: 'grown' } });

// ---------- the guard panel ----------
export function openGuards({ onBackup, backup } = {}) {
  const g = guardSave();
  const render = () => {
    const all = teamIds(), lim = maxAway(all.length);
    return `<div class="panel has-close guard-panel"><button class="close-x" aria-label="Close">✕</button>
      <h2>🛡️ Your security team</h2>
      <p class="muted">${all.length ? `Up to ${lim} of your ${all.length} guards can go back to base. More than that is too risky!` : 'Finish a 🌟 celebrity mission or become 🏛️ mayor to get bodyguards.'}</p>
      <div class="guard-list">${all.map(id => { const d = TEAM[id], away = g.away.includes(id); return `<div class="guard-row ${away ? 'away' : ''}"><span>${g.look === 'pets' ? d.face : '🕴️'}</span><b>${d.name}</b><small>${away ? 'back at base' : 'walking with you'}</small>${away ? `<button class="btn small green" data-call="${id}">📞 Call back</button>` : `<button class="btn small ghost" data-send="${id}">🏠 Send back</button>`}</div>`; }).join('')}
      ${hasSecretary() ? `<div class="guard-row ${g.secAway ? 'away' : ''}"><span>📋</span><b>${SECRETARY.name}</b><small>${g.secAway ? 'at the office' : 'at your side, giving advice'}</small>${g.secAway ? '<button class="btn small green" data-sec="back">📞 Call back</button>' : '<button class="btn small ghost" data-sec="away">🏛️ Office break</button>'}</div>` : ''}</div>
      <p class="muted small">Tip: tap any of them in the street to talk or let them go.</p>
      ${all.length ? `<div class="row"><b>Look:</b> <button class="btn small ${g.look === 'people' ? 'green' : 'ghost'}" data-look="people">🕴️ People</button><button class="btn small ${g.look === 'pets' ? 'green' : 'ghost'}" data-look="pets">🐾 Animal guards</button></div>` : ''}
      <div class="row">${backup ? '<button class="btn small ghost" data-backup="orders">🚓 Give the police new orders</button>' : '<button class="btn small blue" data-backup="call">🚓 Call police backup</button>'}${g.away.length ? '<button class="btn small" data-call="">📞 Call everyone back</button>' : ''}</div></div>`;
  };
  const node = el(`<div class="screen overlay">${render()}</div>`);
  node.addEventListener('click', e => {
    if (e.target === node || e.target.closest('.close-x')) return UI.close(node);
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.send) {
      const r = sendBack(b.dataset.send), d = TEAM[b.dataset.send];
      if (r.ok) { Audio.sfx('boop'); toast(`🏠 ${d.name}: “Okay boss, I’ll wait at base. Call me any time.”`); }
      else { Audio.sfx('oops'); toast(`🛡️ ${d.name}: “Sorry, that’s too risky! At least ${teamIds().length - maxAway(teamIds().length)} of us must stay with you.”`); }
    }
    if (b.dataset.call != null) { callBack(b.dataset.call || null); Audio.sfx('chime'); toast(b.dataset.call ? `📞 ${TEAM[b.dataset.call].name}: “On my way!”` : '📞 “On our way!”', 'good'); }
    if (b.dataset.sec) { g.secAway = b.dataset.sec === 'away'; Save.write(); Audio.sfx('boop'); }
    if (b.dataset.look) { g.look = b.dataset.look; Save.write(); Audio.sfx('pop'); }
    if (b.dataset.backup) { UI.close(node); onBackup?.(b.dataset.backup); return; }
    node.innerHTML = render();
  });
  UI.overlay(node);
  return node;
}

// what the police backup can do
export function backupOrders(onPick) {
  const node = el(`<div class="screen overlay"><div class="panel guard-panel center"><h2>🚓 “Officers reporting! What should we do?”</h2>
    <div class="guard-orders">
      <button class="btn green" data-o="secure">🛡️ Secure this area</button>
      <button class="btn" data-o="follow">🚶 Follow me</button>
      <button class="btn" data-o="help">🤝 Go and help people</button>
      <button class="btn ghost" data-o="leave">👋 Thank you, you can go</button></div></div></div>`);
  node.addEventListener('click', e => { const o = e.target.closest('[data-o]')?.dataset.o; if (!o) return; UI.close(node); Audio.sfx('boop'); onPick(o); });
  UI.overlay(node);
}
export function helpReward() { const s = careerSave(); addLove(s, 'lahore', 3); Save.write(); }
