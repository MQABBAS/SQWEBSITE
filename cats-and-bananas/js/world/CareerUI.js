// 💼 Careers, wired to the game: the HQ desk where you pick a mission, the tracker's step,
// talking and walking events from the streets, the mission games, rewards and promotions,
// 🍌 Banana News headlines, and the bodyguards who walk with a star or a mayor.
// The rules live in Careers.js (pure); this file only shows things and keeps the save.
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { toast } from '../ui/Toast.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { Economy } from '../systems/EconomySystem.js';
import { Platform } from '../platform/Platform.js';
import { OUTLINE as OUT, ell, rr } from '../core/Renderer.js';
import { CAREERS, MISSIONS, FAME_STAR, LOVE_MAYOR, careerState, isOpen, canStart, activeMission, start, quit, onEvent, missionsFor, addFame, addLove } from './Careers.js';

const listeners = new Set();
export const onCareer = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const careerSave = () => careerState(((Save.data.games ||= {}).careers ||= {}));
// the running mission right now: { id, m, step, n } or null
export function careerNow() {
  if (!Save.data?.games) return null;
  const a = activeMission(careerSave()); if (!a) return null;
  const m = MISSIONS[a.id]; return { id: a.id, m, step: m.steps[a.step], n: a.step };
}
export const HQ = { police: 'police', detective: 'detective', celebrity: 'studio', mayor: 'townhall' };
const HQ_NAME = { police: '👮 Police Station', detective: '🕵️ Detective Office', celebrity: '📺 TV Studio', mayor: '🏛️ Town Hall' };
export const PLAY_KINDS = ['game', 'chase', 'interview', 'search'];

// 🗞️ what Banana News says when a mission is done ({name} = your hero)
const NEWS = {
  p_first: ['👮', 'NEW CADET JOINS LAHORE POLICE!', '{name} sorted the whole lost-and-found box on day one.'],
  p_bangle: ['💍', 'BANGLE THIEF CAUGHT IN ANARKALI!', 'Cadet {name} chased a velvet-caped cat by rickshaw. Every bangle returned!'],
  p_lost: ['🧒', 'LITTLE BILU FOUND SAFE!', '{name} spotted his green balloon in the busy bazaar.'],
  p_kites: ['🪁', 'KITE CHAOS OVER MALL ROAD, SORTED!', '{name} whistled the traffic safe. Remember: open parks and cotton string!'],
  p_stadium: ['🏆', 'TROPHY SAVED BEFORE THE FINAL!', 'The Velvet Paw Gang tried to sneak it out. {name} was faster.'],
  p_fakes: ['💵', 'TOY MONEY PRINTER FOUND!', '“Banana-Rupees” are not real money, says Officer {name}.'],
  d_fountains: ['⛲', 'SHALIMAR FOUNTAINS DANCE AGAIN!', 'Detective {name} found the culprit: a peacock who loves shiny things.'],
  d_truckart: ['🎨', 'TRUCK-ART COPY SPOTTED!', '{name} found five little changes. The copier is now learning his own style.'],
  d_biryani: ['🍛', 'BIRYANI RECIPE MYSTERY SOLVED!', 'It was only borrowed for a grandson. Sniffed out by {name}.'],
  d_mirrors: ['✨', 'RIDDLE IN THE MIRROR PALACE!', '{name} read a message from someone called “Professor Puzzlepaws”…'],
  c_news: ['🌟', 'LAHORE HAS A NEW STAR!', 'Everyone is talking about {name}’s first TV interview.'],
  c_dance: ['💃', '{name} DANCES IN A FILM!', 'The dhol number is the talk of Film City.'],
  c_cooking: ['📺', 'CHAAT ON LIVE TV!', 'Viewers say {name}’s chaat looked mazaydar!'],
  c_cricket: ['🏏', 'STARS PLAY CRICKET FOR CHARITY!', '{name} signed autographs for every single fan.'],
  m_election: ['🏛️', '{name} IS THE NEW MAYOR OF LAHORE!', 'Mr Mango says: “Mubarak ho! Let’s make Lahore happier together.”'],
  m_green: ['🌳', 'SHADY TREES ALONG THE CANAL!', 'Mayor {name} plants a greener, cooler Lahore.'],
  m_market: ['🏮', 'NIGHT MARKET OPENS ON FOOD STREET!', 'Lights, bins and happy stallholders, planned by Mayor {name}.'],
  m_parliament: ['🏛️', 'LAHORE SHARES ITS IDEAS!', 'Mayor {name} joined a friendly round-table and let the community choose what comes next.'],
  m_schoolroads: ['🚸', 'SAFER SCHOOL JOURNEYS!', 'Families and Mayor {name} planned a calmer crossing together.'],
  m_kindmessages: ['📱', 'A KINDER, SAFER PHONE CAMPAIGN!', 'Mayor {name} shared a simple reminder to pause and ask a trusted grown-up.'],
};
export const careerNews = () => (Save.data?.games?.careers?.news || []).slice().reverse();

// something happened: { type: 'talk', npc } | { type: 'enter', door } | { type: 'mission', kind, scene }
export function careerEvent(ev) {
  if (!Save.data?.games) return null;
  const s = careerSave(), was = Object.keys(CAREERS).filter(id => isOpen(s, id, 'lahore'));
  const r = onEvent(s, ev); if (!r) return null;
  const m = MISSIONS[r.mission];
  if (r.done) {
    Economy.add(r.coins); Audio.sfx('fanfare'); Platform.haptic('success');
    toast(`${m.icon} ${m.title}: mission complete! 🪙 +${r.coins} · ⭐ +${r.fame} fame`, 'gold');
    if (r.rankUp) setTimeout(() => toast(`${CAREERS[m.career].icon} Promoted! You are now: ${r.rankUp}!`, 'gold'), 1600);
    Object.keys(CAREERS).filter(id => !was.includes(id) && isOpen(s, id, 'lahore')).forEach((id, i) =>
      setTimeout(() => toast(`${CAREERS[id].icon} A new career is open: ${CAREERS[id].name}! Visit the ${HQ_NAME[id]}.`, 'gold'), 3200 + i * 1800));
    const n = NEWS[r.mission];
    if (n) { const name = Save.data.hero?.name || 'Our hero'; (s.news ||= []).push({ icon: n[0], head: n[1].replace('{name}', name.toUpperCase()), sub: n[2].replace('{name}', name) }); s.news = s.news.slice(-12); s.flash = s.news.length - 1; }
  } else { Audio.sfx('pop'); toast(`${m.icon} Next: ${r.next.text}`); }
  Save.write();
  for (const fn of listeners) fn(r);
  return r;
}
// helping anyone (a quest done) makes you a little more famous and loved
export function careerBoost(city, fame = 5, love = 6) { if (!Save.data?.games) return; const s = careerSave(), was = isOpen(s, 'celebrity'); addFame(s, fame); if (city) addLove(s, city, love); if (!was && isOpen(s, 'celebrity')) setTimeout(() => toast('🌟 You are famous enough to be a Celebrity! Visit the 📺 TV Studio.', 'gold'), 2500); Save.write(); }

// is someone waiting to talk to you for the mission? returns the step
export function careerTalk(npc) { const c = careerNow(); return c?.step.kind === 'talk' && c.step.npc === npc ? c.step : null; }
// the mission game to play at this place (or null)
export function careerHere(place) { const c = careerNow(); return c && PLAY_KINDS.includes(c.step.kind) && c.step.where === place ? c.step : null; }
export function missionGame(step) { return { scene: step.kind === 'game' ? step.scene : step.kind, data: { ...(step.data || {}), mission: { kind: step.kind, scene: step.scene } } }; }
// where the tracker's arrow points: a place id or an npc id
export function careerTarget() { const c = careerNow(); if (!c) return null; const st = c.step; return st.kind === 'goto' ? { place: st.place } : st.kind === 'talk' ? { npc: st.npc, place: st.at } : { place: st.where }; }

// 📺 a Banana News flash for the newest headline (shown once, back in the streets)
export function flushNews() {
  const s = Save.data?.games?.careers; if (s?.flash == null) return Promise.resolve();
  const n = s.news[s.flash]; s.flash = null; Save.write(); if (!n) return Promise.resolve();
  return new Promise(res => {
    const node = el(`<div class="screen overlay"><div class="panel news-tv"><div class="news-bar">🍌 BANANA NEWS <span class="live">● LIVE</span></div>
      <h2>${n.icon} ${esc(n.head)}</h2><p class="news-head">${esc(n.sub)}</p><div class="row"><button class="btn green" data-ok>📺 Yay!</button></div></div></div>`);
    Audio.sfx('fanfare');
    node.querySelector('[data-ok]').onclick = () => { UI.close(node); res(); };
    UI.overlay(node);
  });
}

// 🎤 Penny Peel pops up when a star steps out (not too often)
export function paparazzi(force = false) {
  const s = Save.data?.games?.careers; if (!s) return Promise.resolve(false);
  const star = (s.careers?.celebrity?.done || []).length > 0, mayor = (s.careers?.mayor?.rank || 0) >= 1;
  if (!star && !mayor) return Promise.resolve(false);
  const now = Date.now(); if (!force && (now - (s.pap || 0) < 180000 || Math.random() > 0.35)) return Promise.resolve(false);
  s.pap = now; Save.write();
  const Q = mayor && (!star || Math.random() < 0.5)
    ? ['Mayor! Will the city get more shady trees?', ['Yes! A tree for every street 🌳', 'Shady trees AND cold water stations 💧', 'You’ll have to wait and see 🕶️']]
    : ['Superstar! What’s your next film about?', ['Helping a lost kitten find home 💛', 'A dancing goat! 😂', 'That’s top secret 🕶️']];
  return new Promise(res => {
    const node = el(`<div class="screen overlay"><div class="panel news-tv"><div class="news-bar">🍌 BANANA NEWS <span class="live">● LIVE</span></div>
      <p class="news-q">📸 Flash! Penny Peel jumps out from behind a rickshaw: “${esc(Q[0])}”</p>
      <div class="row wrap">${Q[1].map((a, i) => `<button class="btn ${['green', '', 'pink'][i]}" data-c="${i}">${esc(a)}</button>`).join('')}</div></div></div>`);
    Audio.sfx('click');
    node.addEventListener('click', e => {
      const c = e.target.closest('[data-c]'); if (!c) return;
      addFame(careerSave(), 2); Save.write();
      node.querySelector('.news-q').textContent = `🎤 “Wonderful!” ${star ? 'Alex 🧑‍💼 and Samira 👩‍💼' : 'Rafi 🧑‍✈️ and Noor 👩‍✈️'} politely say “That’s all for today!” and clear the way. (⭐ +2 fame)`;
      node.querySelector('.row').innerHTML = '<button class="btn green" data-ok>😎 Thanks, team!</button>';
      node.querySelector('[data-ok]').onclick = () => { UI.close(node); res(true); };
    });
    UI.overlay(node);
  });
}

// Human safety team: four named people, with at most two following at once.
export function securitySettings() {
  const s = careerSave();
  s.security ||= { followers: 2, travel: 'walking' };
  s.security.followers = Math.max(0, Math.min(2, Number(s.security.followers) || 0));
  if (!['walking', 'official'].includes(s.security.travel)) s.security.travel = 'walking';
  return s.security;
}
export function setSecurity(key, value) {
  const settings = securitySettings();
  if (key === 'followers') settings.followers = Math.max(0, Math.min(2, Number(value) || 0));
  if (key === 'travel' && ['walking', 'official'].includes(value)) settings.travel = value;
  Save.write(); for (const fn of listeners) fn({ security: true });
}
export function guardsFor() {
  const s = Save.data?.games?.careers; if (!s) return [];
  const star = (s.careers?.celebrity?.done || []).length > 0, mayor = (s.careers?.mayor?.rank || 0) >= 1;
  if (!star && !mayor) return [];
  const team = mayor
    ? [{ face: '🧑‍💼', name: 'Samira, secretary', suit: '#34445F' }, { face: '👩‍💼', name: 'Noor', suit: '#355B78' }, { face: '🧑‍✈️', name: 'Rafi', suit: '#2B5FAF' }, { face: '👩‍✈️', name: 'Alex', suit: '#2B5FAF' }]
    : [{ face: '🧑‍💼', name: 'Alex', suit: '#2E2A33' }, { face: '👩‍💼', name: 'Samira', suit: '#2E2A33' }, { face: '🧑‍✈️', name: 'Rafi', suit: '#39475C' }, { face: '👩‍✈️', name: 'Noor', suit: '#39475C' }];
  const followers = securitySettings().followers;
  return team.slice(0, followers);
}
export function officialCarActive() { const s = Save.data?.games?.careers; return (s?.careers?.mayor?.rank || 0) >= 1 && securitySettings().travel === 'official'; }
export function drawOfficialCar(ctx, x, y, t) {
  const bob = Math.sin(t * 3) * 1.2; ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(20,20,25,.18)'; ell(ctx, 0, 2, 34, 7); ctx.fill();
  ctx.fillStyle = '#171B22'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(ctx, -34, -22, 68, 21, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#B8D8E8'; ctx.beginPath(); ctx.moveTo(-18,-21); ctx.lineTo(-11,-32); ctx.lineTo(12,-32); ctx.lineTo(22,-21); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#222'; for (const wx of [-20,20]) { ell(ctx, wx,-1,7,7); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#FFD84D'; ctx.fillRect(27,-17,5,4); ctx.fillRect(-32,-17,5,4); ctx.restore();
}
export function drawGuard(ctx, g, x, y, t, moving) {
  const bob = moving ? -Math.abs(Math.sin(t * 10 + x)) * 3 : 0;
  ctx.fillStyle = 'rgba(40,20,0,.16)'; ell(ctx, x, y + 2, 20, 5); ctx.fill();
  ctx.save(); ctx.translate(x, y + bob); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.fillStyle = g.suit; rr(ctx, -15, -40, 30, 38, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-5, -40); ctx.lineTo(0, -28); ctx.lineTo(5, -40); ctx.closePath(); ctx.fill();
  ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(g.face, 0, -58);
  ctx.restore();
}

// 🏢 the career desk: at an HQ (hq = 'police' | 'detective' | 'studio' | 'townhall') or from the phone
export function openCareers({ hq = null, onStart, onClose } = {}) {
  const s = careerSave(), focus = Object.keys(HQ).find(k => HQ[k] === hq), security = securitySettings();
  const lock = id => ({ detective: 'Finish 2 police missions (become a Constable) or solve 3 mysteries to open the Detective Office.',
    celebrity: `Fame ⭐ ${s.fame} of ${FAME_STAR}. Help people and finish missions, and Banana News will notice you!`,
    mayor: `Lahore love 💛 ${s.love.lahore || 0} of ${LOVE_MAYOR}. Help the people of Lahore and you can stand for mayor.` }[id] || '');
  const row = (id, mid) => {
    const m = MISSIONS[mid], c = s.careers[id], done = c.done.includes(mid), act = c.active?.id === mid;
    const st = done ? '<em>✅</em>' : act ? '<em>▶ on it</em>' : canStart(s, mid) ? `<button class="btn small green" data-start="${mid}">▶ Start</button>` : `<em>${c.rank < m.rank ? `🔒 ${esc(CAREERS[id].ranks[m.rank])}` : activeMission(s) ? '⏳' : '🔒'}</em>`;
    return `<div class="ph-row static cr-row"><span>${m.icon}</span><div><b>${esc(m.title)}</b><small>${m.steps.length} steps · 🪙 ${m.coins} · ⭐ ${m.fame}</small></div>${st}</div>`;
  };
  const card = id => {
    const C = CAREERS[id], c = s.careers[id], open = isOpen(s, id, 'lahore'), list = missionsFor(id, 'lahore');
    return `<div class="cr-card ${focus === id ? 'focus' : ''} ${open ? '' : 'locked'}"><h3>${C.icon} ${C.name} <small>${open ? `${esc(C.ranks[c.rank])} · ${c.done.length}/${list.length} in Lahore` : '🔒'}</small></h3>
      <p class="ph-note">${esc(open ? C.blurb : lock(id))}</p>${open ? list.map(m => row(id, m.id)).join('') : ''}</div>`;
  };
  const render = () => {
    const a = careerNow(), order = focus ? [focus, ...Object.keys(CAREERS).filter(k => k !== focus)] : Object.keys(CAREERS);
    return `<div class="panel career-panel"><button class="close-x" data-x aria-label="Close">✕</button>
      <h2>${focus ? HQ_NAME[focus] : '💼 Careers in Lahore'}</h2>
      <p class="cr-stats">⭐ Fame ${s.fame} · 💛 Lahore love ${s.love.lahore || 0}${s.starStyle ? ` · star style: ${{ kind: '💛 kind', funny: '😂 funny', mysterious: '🕶️ mysterious' }[s.starStyle]}` : ''}</p>
      ${a ? `<div class="cr-active"><b>${a.m.icon} ${esc(a.m.title)}</b><small>Step ${a.n + 1} of ${a.m.steps.length}: ${esc(a.step.text)}</small><button class="btn small ghost" data-quit>✖ Stop</button></div>` : ''}
      ${order.map(card).join('')}
       ${isOpen(s, 'mayor', 'lahore') ? `<div class="cr-card"><h3>🛡️ Mayor’s safety team</h3><p class="ph-note">Samira is your personal secretary and part of a four-person safety team. Choose up to two people to walk with you.</p><div class="row wrap"><button class="btn small ${security.followers === 0 ? 'pink' : ''}" data-follow="0">No followers</button><button class="btn small ${security.followers === 1 ? 'green' : ''}" data-follow="1">1 follows</button><button class="btn small ${security.followers === 2 ? 'green' : ''}" data-follow="2">2 follow</button><button class="btn small" data-recall>📞 Call the team back</button></div><p class="ph-note">${security.followers === 0 ? 'The team says: “We recommend keeping someone nearby. You can call us back any time.”' : 'Choose how to travel to the Parliament round-table.'}</p><div class="row wrap"><button class="btn small ${security.travel === 'official' ? 'green' : ''}" data-travel="official">🚘 Official black car</button><button class="btn small ${security.travel === 'walking' ? 'green' : ''}" data-travel="walking">🚶 Walk with neighbours</button></div></div>` : ''}
      <p class="ph-note">No weapons, ever: officers use a whistle, a net and bubble-cuffs. The Velvet Paw Gang are silly, and always say sorry.</p></div>`;
  };
  const node = el(`<div class="screen overlay">${render()}</div>`);
  const refresh = () => { node.innerHTML = render(); };
  node.addEventListener('click', e => {
    if (e.target === node || e.target.closest('[data-x]')) { Audio.sfx('boop'); UI.close(node); onClose?.(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.start) {
      if (!start(s, b.dataset.start)) return;
      const m = MISSIONS[b.dataset.start]; Save.write(); Audio.sfx('chime'); Platform.haptic('medium');
      toast(`${m.icon} Mission: ${m.title}`, 'gold');
      UI.close(node); for (const fn of listeners) fn({ started: b.dataset.start });
      onStart?.(b.dataset.start);
      return;
    }
    if (b.dataset.follow != null) { setSecurity('followers', b.dataset.follow); Audio.sfx('boop'); refresh(); return; }
    if (b.dataset.recall != null) { setSecurity('followers', 2); Audio.sfx('chime'); toast('📞 Your safety team is back with you.'); refresh(); return; }
    if (b.dataset.travel) { setSecurity('travel', b.dataset.travel); Audio.sfx('boop'); refresh(); return; }
    if (b.dataset.quit != null) { quit(s); Save.write(); Audio.sfx('boop'); for (const fn of listeners) fn({ quit: true }); refresh(); }
  });
  UI.overlay(node);
  return node;
}

// 📱 a short summary for the phone's Missions app
export function careersPhoneHtml() {
  const s = careerSave(), a = careerNow();
  return `<h4>💼 Careers in Lahore</h4>${a ? `<div class="ph-card"><b>${a.m.icon} ${esc(a.m.title)}</b><br><small>Next: ${esc(a.step.text)}</small></div>` : ''}
    ${Object.entries(CAREERS).map(([id, C]) => { const c = s.careers[id], open = isOpen(s, id, 'lahore'); return `<div class="ph-row static"><span>${C.icon}</span><div><b>${C.name}${open ? ` · ${esc(C.ranks[c.rank])}` : ''}</b><small>${open ? `${c.done.length} of ${missionsFor(id, 'lahore').length} Lahore missions done · start them at the ${HQ_NAME[id]}` : esc(C.blurb)}</small></div><em>${open ? '✅' : '🔒'}</em></div>`; }).join('')}
    <button class="ph-row" data-careers><span>💼</span><div><b>Open the career desk</b><small>⭐ Fame ${s.fame} · 💛 Lahore love ${s.love.lahore || 0}</small></div></button>`;
}
