// 📋 The Mayor's City Desk, at the City Assembly and the Mayor's Residence in Jasmine Hills.
// Three small city problems every day (repeatable), and the Mayor's story missions, so the Mayor
// is never left without something to do.
import { Audio } from '../core/Audio.js';
import { Save } from '../core/Save.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { MISSIONS, canStart, activeMission, quit, missionsFor, CAREERS } from './Careers.js';
import { careerSave, careerNow, beginMission, openCareers } from './CareerUI.js';
import { deskToday, dayNumber } from './MayorMissions.js';
import { isMayor } from './Guards.js';

const TITLE = { assembly: '🏛️ City Assembly · Mayor’s desk', mayorhouse: '🏡 Mayor’s Residence · study' };

export function openCityDesk({ place, onStart, onClose } = {}) {
  const s = careerSave();
  const render = () => {
    const head = `<button class="close-x" data-x aria-label="Close">✕</button><h2>${TITLE[place?.id] || '📋 City Desk'}</h2>`;
    if (!isMayor()) return `<div class="panel career-panel city-desk">${head}
      <p class="ph-note">This desk is for the Mayor of Lahore. Help the people of Lahore until they love you, then win the friendly election at the 🏛️ Town Hall in the old city.</p>
      <p class="cr-stats">💛 Lahore love ${s.love?.lahore || 0}</p>
      <div class="row"><button class="btn green" data-careers>💼 Careers</button></div></div>`;
    const day = dayNumber(), today = s.deskLog?.day === day ? s.deskLog.ids : [], a = careerNow();
    const story = missionsFor('mayor', 'lahore').filter(m => m.id !== 'm_election'), sDone = story.filter(m => s.careers.mayor.done.includes(m.id));
    const btn = mid => canStart(s, mid) ? `<button class="btn small green" data-start="${mid}">▶ ${today.includes(mid) ? 'Again' : 'Start'}</button>` : `<em>${activeMission(s)?.id === mid ? '▶ on it' : '⏳'}</em>`;
    const row = (mid, extra = '') => { const m = MISSIONS[mid]; return `<div class="ph-row static cr-row"><span>${m.icon}</span><div><b>${esc(m.title)}</b><small>${m.steps.length} steps · 🪙 ${m.coins} · 💛 ${m.love}${extra}</small></div>${btn(mid)}</div>`; };
    const next = story.filter(m => !s.careers.mayor.done.includes(m.id));
    const open = next.filter(m => canStart(s, m.id) || activeMission(s)?.id === m.id), locked = next.filter(m => !open.includes(m));
    return `<div class="panel career-panel city-desk">${head}
      <p class="cr-stats">🏛️ ${esc(CAREERS.mayor.ranks[s.careers.mayor.rank])} · 📖 story ${sDone.length}/${story.length} · 📋 desk jobs done ${s.deskDone || 0}</p>
      ${a ? `<div class="cr-active"><b>${a.m.icon} ${esc(a.m.title)}</b><small>Step ${a.n + 1} of ${a.m.steps.length}: ${esc(a.step.text)}</small><button class="btn small ghost" data-quit>✖ Stop</button></div>` : ''}
      <div class="cr-card focus"><h3>📋 Today’s City Desk <small>${today.length ? `✅ ${Math.min(3, new Set(today).size)}/3 today` : 'new every day'}</small></h3>
        ${deskToday(day).map(mid => row(mid, today.includes(mid) ? ' · ✅ done today' : '')).join('')}</div>
      <div class="cr-card"><h3>📖 The Mayor’s story <small>${sDone.length === story.length ? '🏆 all done!' : `${next.length} to go`}</small></h3>
        ${open.length ? open.map(m => row(m.id)).join('') : '<p class="ph-note">Finish the mission you are on to unlock the next part of the story.</p>'}
        ${locked.slice(0, 3).map(m => `<div class="ph-row static cr-row locked"><span>🔒</span><div><b>${esc(m.title)}</b><small>after “${esc(MISSIONS[m.after]?.title || '…')}”</small></div></div>`).join('')}
        ${sDone.length === story.length ? '<p class="ph-note">You did it all, Mayor! The City Desk still has new jobs every day.</p>' : ''}</div>
      <p class="ph-note">📸 Big meetings bring Banana News. Your guards Rocco 🐘 and Nina 🐆 keep them at a polite distance. Tap Penny Peel if you’d like to answer a question.</p>
      <div class="row"><button class="btn small ghost" data-careers>💼 All careers</button></div></div>`;
  };
  const node = el(`<div class="screen overlay">${render()}</div>`);
  const close = () => { UI.close(node); onClose?.(); };
  node.addEventListener('click', e => {
    if (e.target === node || e.target.closest('[data-x]')) { Audio.sfx('boop'); close(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.start) { if (beginMission(b.dataset.start)) { UI.close(node); onStart?.(b.dataset.start); } return; }
    if (b.dataset.quit != null) { quit(s); Save.write(); Audio.sfx('boop'); node.innerHTML = render(); return; }
    if (b.dataset.careers != null) { UI.close(node); openCareers({ hq: 'townhall', onStart }); }
  });
  UI.overlay(node);
  return node;
}
