// 💼 Careers, wired to the game: the HQ desk where you pick a mission, the tracker's step,
// talking and walking events from the streets, the mission games, rewards and promotions,
// 🍌 Banana News headlines, and the bodyguards who walk with a star or a mayor.
// The rules live in Careers.js (pure); this file only shows things and keeps the save.
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Voice } from '../core/Voice.js';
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
export const HQ = { police: 'police', detective: 'detective', celebrity: 'studio', journalist: 'pressroom', mayor: 'townhall', citizen: 'townhall' };
const HQ_NAME = { police: '👮 Police Station', detective: '🕵️ Detective Office', celebrity: '📺 TV Studio', journalist: '🗞️ Banana News Pressroom', mayor: '🏛️ Town Hall', citizen: '🏛️ Town Hall' };
export const PLAY_KINDS = ['game', 'chase', 'interview', 'search'];
const CITY_ARCS = [
  { title: 'Act 1 · A city for everyone', icon: '🌱', missions: ['p_first', 'j_first', 'm_election', 'c_safejourney'], note: 'Meet the community, choose your first role, and learn how to keep journeys safe.' },
  { title: 'Act 2 · Follow the facts', icon: '🔎', missions: ['d_councilledger', 'j_correction', 'm_publicrecords', 'm_kindmessages'], note: 'Police, reporters, auditors and the Mayor compare public information and correct mistakes fairly.' },
  { title: 'Act 3 · Build a better Lahore', icon: '🏙️', missions: ['p_community', 'm_schoolroads', 'c_rooftoprescue', 'm_citybudget', 'm_parliament', 'c_news'], note: 'City teams and public voices work together on safer streets, rescue support and community priorities.' },
];
function cityStoryHtml(s) {
  const done = new Set(Object.values(s.careers || {}).flatMap(c => c.done || []));
  const total = CITY_ARCS.reduce((n, a) => n + a.missions.length, 0);
  const count = CITY_ARCS.reduce((n, a) => n + a.missions.filter(id => done.has(id)).length, 0);
  const arcs = CITY_ARCS.map(a => { const n = a.missions.filter(id => done.has(id)).length; return '<section><b>' + a.icon + ' ' + esc(a.title) + '</b><small>' + n + '/' + a.missions.length + ' missions</small><p>' + esc(a.note) + '</p></section>'; }).join('');
  return '<details class="cr-story"><summary>📖 Shared Lahore story <small>' + count + '/' + total + ' linked missions</small></summary><p class="ph-note">The careers share one city story. Play the roles in any order; completed missions stay saved.</p><div class="cr-story-arcs">' + arcs + '</div></details>';
}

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

// Public-place camera simulator: fixed landmarks only, fictional snapshots, never homes or players.
const PUBLIC_CAMERAS = [
  { id: 'chowk', name: 'Old City Chowk', icon: '🕊️', note: 'The square is busy; the pigeons are having a meeting.' },
  { id: 'fort', name: 'Fort Road plaza', icon: '🏰', note: 'Visitors are enjoying the public courtyard.' },
  { id: 'minar', name: 'Minar Park paths', icon: '🗼', note: 'Families are walking beneath the trees.' },
  { id: 'anarkali', name: 'Anarkali Bazaar', icon: '🛍️', note: 'Stallholders are setting up for the afternoon.' },
  { id: 'airport', name: 'Airport arrivals', icon: '✈️', note: 'Travellers are finding their signs and baggage.' },
  { id: 'canal', name: 'Canal Road crossing', icon: '🚸', note: 'Traffic is moving slowly near the school route.' },
  { id: 'garden-gate', name: 'Garden Heights gate', icon: '🚧', note: 'The visitor lane is open and the welcome team is ready.' },
  { id: 'station', name: 'Orange Line station', icon: '🚇', note: 'The next train is arriving. Please keep the walkway clear.' },
  { id: 'stadium', name: 'Stadium entrance', icon: '🏟️', note: 'The welcome desk is ready for today’s friendly match.' },
  { id: 'police', name: 'Police station entrance', icon: '👮', note: 'The public help desk is open.' },
  { id: 'shalimar', name: 'Shalimar Gardens path', icon: '🌸', note: 'Garden visitors are strolling beside the fountains.' },
  { id: 'museum', name: 'Museum public entrance', icon: '🏛️', note: 'The museum team is welcoming visitors.' },
];
function cameraCards() {
  return `<p class="ph-note">Illustrated public-place camera previews. They are fictional, not recorded, and do not show homes or individual players.</p>
    <div class="mayor-camera-grid">${PUBLIC_CAMERAS.map(cam => `<button class="mayor-camera" data-cam="${cam.id}"><span>${cam.icon}</span><b>${esc(cam.name)}</b><small>Open public view</small></button>`).join('')}</div>`;
}
export function openPublicCameras() {
  const node = el(`<div class="screen overlay"><div class="panel mayor-office"><button class="close-x" data-x aria-label="Close">✕</button><h2>📹 Public Place Cameras</h2>${cameraCards()}</div></div>`);
  node.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) { UI.close(node); return; }
    const id = e.target.closest('[data-cam]')?.dataset.cam, cam = PUBLIC_CAMERAS.find(c => c.id === id); if (!cam) return;
    const view = el(`<div class="screen overlay"><div class="panel center"><button class="close-x" data-x aria-label="Close">✕</button><h2>${cam.icon} ${esc(cam.name)}</h2><div class="mayor-camera-view"><span>${cam.icon}</span><b>PUBLIC PLACE VIEW</b><small>${esc(cam.note)}</small></div><p class="ph-note">Fictional illustration · no recording · no private areas</p><button class="btn green" data-ok>Back to cameras</button></div></div>`);
    view.addEventListener('click', ev => { if (ev.target.closest('[data-x], [data-ok]')) UI.close(view); }); UI.overlay(view);
  });
  UI.overlay(node); return node;
}
const ROLE_UNIFORMS = {
  police: { name: 'Community Police', colors: { main: '#2B5FAF', third: '#243246' }, look: { outfit: 'uniform', jacket: '#2B5FAF', shirt: '#EAF4FF', tie: '#FFD84D', badge: true, badgeColor: '#FFD84D', headwear: 'cap', hijabColor: '#2B3A55', trim: '#FFD84D' } },
  detective: { name: 'Detective', colors: { main: '#665548', third: '#343039' }, look: { outfit: 'blazer', jacket: '#665548', shirt: '#F4E7D4', tie: '#B07A38', headwear: 'none' } },
  celebrity: { name: 'Stage Style', colors: { main: '#6B4CC5', third: '#382955' }, look: { outfit: 'stage', jacket: '#6B4CC5', shirt: '#FFF8EA', tie: '#FFD84D', headwear: 'none' } },
  journalist: { name: 'Pressroom Reporter', colors: { main: '#277A82', third: '#304A54' }, look: { outfit: 'press', jacket: '#277A82', shirt: '#F5FAF7', badge: true, badgeColor: '#FFD84D', headwear: 'none' } },
  mayor: { name: 'Mayor’s Suit', colors: { main: '#303849', third: '#202734' }, look: { outfit: 'blazer', jacket: '#303849', shirt: '#FFF8EA', tie: '#D7B55A', sash: true, headwear: 'none' } },
};
export function openRoleUniform(role = 'mayor') {
  const preset = ROLE_UNIFORMS[role]; if (!preset) return null;
  if (Save.data.hero?.type !== 'person') {
    const node=el(`<div class="screen overlay"><div class="panel"><button class="close-x" data-x aria-label="Close">✕</button><h2>🎖️ Career badge</h2><p>Your pet keeps its own look and can wear a small role badge. Person characters can choose the full uniform outfit.</p><div class="row"><button class="btn green" data-badge>Wear ${CAREERS[role].icon} badge</button><button class="btn ghost" data-remove>Remove badge</button></div></div></div>`);
    node.addEventListener('click',e=>{if(e.target.closest('[data-x]')){UI.close(node);return;}if(e.target.closest('[data-badge]')){Save.data.hero.roleUniform=role;Save.write();Audio.sfx('chime');toast('🎖️ Career badge equipped!','good');UI.close(node);}if(e.target.closest('[data-remove]')){delete Save.data.hero.roleUniform;Save.write();UI.close(node);}});UI.overlay(node);return node;
  }
  const s=careerSave(), uniforms=s.uniforms ||= {};
  const node=el(`<div class="screen overlay"><div class="panel"><button class="close-x" data-x aria-label="Close">✕</button><h2>${CAREERS[role].icon} Choose your ${esc(CAREERS[role].name)} outfit</h2><p>Pick a role look for your person character. Hair, skin tone and identity stay yours.</p><div class="row wrap"><button class="btn green" data-wear>${esc(preset.name)}</button><button class="btn ghost" data-everyday>Restore everyday look</button></div></div></div>`);
  node.addEventListener('click',e=>{
    if(e.target.closest('[data-x]')){UI.close(node);return;}
    if(e.target.closest('[data-wear]')){
      if(!uniforms.original)uniforms.original={colors:{...Save.data.hero.colors},look:{...(Save.data.hero.look||{})}};
      Save.data.hero.colors={...Save.data.hero.colors,...preset.colors};
      Save.data.hero.look={...Save.data.hero.look,...preset.look};
      uniforms.active=role; Save.data.hero.roleUniform=role; Save.write(); Audio.sfx('chime'); toast(`👔 ${CAREERS[role].name} outfit ready!`,'good'); UI.close(node); return;
    }
    if(e.target.closest('[data-everyday]')){
      if(uniforms.original){Save.data.hero.colors={...uniforms.original.colors};Save.data.hero.look={...uniforms.original.look};delete uniforms.active;}delete Save.data.hero.roleUniform;Save.write();
      Audio.sfx('boop');UI.close(node);
    }
  });
  UI.overlay(node);return node;
}

export function openMayorOffice({ onTask, onCareers } = {}) {
  const s = careerSave();
  if ((s.careers?.mayor?.rank || 0) < 1) { toast('🏛️ Complete the friendly election to open the Mayor’s Office.'); return null; }
  let tab = 'overview';
  const advice = () => {
    const a = careerNow();
    if (a) return `Samira says: “Your next step is ${a.step.text} Let’s listen, check the facts, and help people fairly.”`;
    return 'Samira says: “Start with the neighbourhood’s most urgent need, hear more than one view, and share your decision clearly.”';
  };
  const tasks = () => missionsFor('mayor', 'lahore').map(m => {
    const st = s.careers.mayor, active = st.active?.id === m.id, done = st.done.includes(m.id);
    return `<div class="ph-row static"><span>${m.icon}</span><div><b>${esc(m.title)}</b><small>${done ? 'Completed' : active ? 'In progress' : `${m.steps.length} steps · ${m.steps[0].text}`}</small></div><em>${done ? '✅' : active ? '▶' : '📋'}</em></div>`;
  }).join('');
  const news = () => {
    const headlines = (s.news || []).slice(-4).reverse();
    const latest = headlines[0] || { icon: '🎤', head: 'Banana News is live', sub: 'Penny Peel is reporting on community projects and city events.' };
    return `<div class="ph-news-top">🍌 <b>BANANA NEWS</b> <small>fictional city bulletin</small></div><div class="mayor-camera-view"><span>🎤</span><b>LIVE WITH PENNY PEEL</b><small>${esc(latest.head)} · ${esc(latest.sub)}</small><button class="btn small" data-readnews>▶ Hear the report</button></div>${headlines.length ? headlines.map(n => `<div class="ph-story"><span>${n.icon}</span><div><b>${esc(n.head)}</b><small>${esc(n.sub)}</small></div></div>`).join('') : ''}`;
  };
  const render = () => {
    const tabs = [['overview','🏛️ Briefing'],['cameras','📹 Cameras'],['news','🍌 News'],['computer','💻 Computer'],['tasks','📋 Tasks']];
    let page = '';
    if (tab === 'overview') page = `<div class="mayor-advice"><b>👩‍💼 Samira, your secretary</b><p>${esc(advice())}</p><small>🛡️ Your safety team is waiting just outside. They’ll join you when you ask.</small><div class="row"><button class="btn small" data-uniform="mayor">👔 Choose mayor outfit</button></div></div><div class="mayor-office-grid"><button class="mayor-office-tile" data-tab="cameras"><span>📹</span><b>Public cameras</b><small>Public landmark views</small></button><button class="mayor-office-tile" data-tab="news"><span>🍌</span><b>Banana News</b><small>City updates and headlines</small></button><button class="mayor-office-tile" data-tab="computer"><span>💻</span><b>Mayor’s computer</b><small>Public project briefs</small></button><button class="mayor-office-tile" data-tab="tasks"><span>📋</span><b>Important tasks</b><small>Mission progress and next steps</small></button></div><div class="mayor-advice"><b>🎯 Current priority</b><p>${esc(s.policyPriority || 'Choose a public project on the computer, or ask Samira for advice.')}</p></div>`;
    if (tab === 'cameras') page = cameraCards();
    if (tab === 'news') page = `${news()}<p class="ph-note">Journalists may ask the Mayor a question in public. Choose a kind, clear answer; corrections are welcome.</p>`;
    if (tab === 'computer') page = `<div class="mayor-advice"><b>💻 City project briefs</b><p>These are fictional public service summaries, not private minister or citizen files.</p></div><div class="mayor-docs"><button class="ph-row" data-priority="Safer school crossings"><span>🚸</span><div><b>Safer school crossings</b><small>Review routes with families and the police team.</small></div></button><button class="ph-row" data-priority="Cooler streets and trees"><span>🌳</span><div><b>Cooler streets and trees</b><small>Plan shade and water stops with neighbourhoods.</small></div></button><button class="ph-row" data-priority="Police community support"><span>👮</span><div><b>Police community support</b><small>Set fair priorities and give officers time to help.</small></div></button><button class="ph-row" data-priority="Clear public records"><span>🧾</span><div><b>Clear public records</b><small>Publish budgets and invite an independent review.</small></div></button></div><p class="ph-note">Selected: <b>${esc(s.policyPriority || 'No priority chosen')}</b></p>`;
    if (tab === 'tasks') page = `<div class="mayor-advice"><b>Samira’s advice</b><p>${esc(advice())}</p></div><div class="mayor-task-list">${tasks()}</div><div class="row"><button class="btn green" data-careers>Open mission desk</button>${careerNow() ? '<button class="btn" data-task>Go to current step</button>' : ''}</div>`;
    return `<div class="panel mayor-office"><button class="close-x" data-x aria-label="Close">✕</button><h2>🏛️ Mayor’s Office</h2><p class="ph-note">City briefing · Public information · Community first</p><div class="mayor-tabs">${tabs.map(([id,label]) => `<button class="btn small ${tab===id?'green':''}" data-tab="${id}">${label}</button>`).join('')}</div><div class="mayor-page">${page}</div><p class="ph-note">🔒 Camera previews are fictional and limited to public landmarks. No home feeds, recordings, or player tracking.</p></div>`;
  };
  const node=el(`<div class="screen overlay">${render()}</div>`);
  const refresh=()=>{node.innerHTML=render();};
  node.addEventListener('click',e=>{
    if(e.target.closest('[data-x]')){UI.close(node);return;}
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.tab){Audio.sfx('click');tab=b.dataset.tab;refresh();return;}
    if(b.dataset.uniform){openRoleUniform(b.dataset.uniform);return;}
    if(b.dataset.cam){Audio.sfx('click');const cam=PUBLIC_CAMERAS.find(c=>c.id===b.dataset.cam);if(cam){const view=el(`<div class="screen overlay"><div class="panel center"><button class="close-x" data-x aria-label="Close">✕</button><h2>${cam.icon} ${esc(cam.name)}</h2><div class="mayor-camera-view"><span>${cam.icon}</span><b>PUBLIC PLACE VIEW</b><small>${esc(cam.note)}</small></div><p class="ph-note">Fictional illustration · no recording · no private areas</p><button class="btn green" data-ok>Back to office</button></div></div>`);view.addEventListener('click',ev=>{if(ev.target.closest('[data-x], [data-ok]'))UI.close(view);});UI.overlay(view);}return;}
    if(b.hasAttribute('data-readnews')){const n=(s.news||[]).slice(-1)[0];Voice.say(n ? `${n.head}. ${n.sub}` : 'Hello, this is Penny Peel with Banana News. Today we are reporting on helpful community projects around the city.',{pitch:1.2,speed:1,flavour:'bubbly'});Audio.sfx('click');return;}
    if(b.dataset.priority){s.policyPriority=b.dataset.priority;Save.write();Audio.sfx('chime');toast('✅ Priority saved to the public plan.','good');refresh();return;}
    if(b.hasAttribute('data-careers')){UI.close(node);onCareers?.();return;}
    if(b.hasAttribute('data-task')){Audio.sfx('whoosh');UI.close(node);onTask?.();return;}
  });
  UI.overlay(node);return node;
}

// 🏢 the career desk: at an HQ (hq = 'police' | 'detective' | 'studio' | 'townhall') or from the phone
export function openCareers({ hq = null, onStart, onClose } = {}) {
  const s = careerSave(), focus = Object.keys(HQ).find(k => HQ[k] === hq), security = securitySettings();
  const lock = id => ({ detective: 'Finish 2 police missions (become a Constable) or solve 3 mysteries to open the Detective Office.',
    celebrity: `Fame ⭐ ${s.fame} of ${FAME_STAR}. Help people and finish missions, and Banana News will notice you!`,
    journalist: `Fame ⭐ ${s.fame} of 80. Build trust by helping people and checking facts.`,
    mayor: `Lahore love 💛 ${s.love.lahore || 0} of ${LOVE_MAYOR}. Help the people of Lahore and you can stand for mayor.` }[id] || '');
  const row = (id, mid) => {
    const m = MISSIONS[mid], c = s.careers[id], done = c.done.includes(mid), act = c.active?.id === mid;
    const st = done ? '<em>✅</em>' : act ? '<em>▶ on it</em>' : canStart(s, mid) ? `<button class="btn small green" data-start="${mid}">▶ Start</button>` : `<em>${c.rank < m.rank ? `🔒 ${esc(CAREERS[id].ranks[m.rank])}` : activeMission(s) ? '⏳' : '🔒'}</em>`;
    return `<div class="ph-row static cr-row"><span>${m.icon}</span><div><b>${esc(m.title)}</b><small>${m.steps.length} steps · 🪙 ${m.coins} · ⭐ ${m.fame}</small></div>${st}</div>`;
  };
  const card = id => {
    const C = CAREERS[id], c = s.careers[id], open = isOpen(s, id, 'lahore'), list = missionsFor(id, 'lahore');
    return `<div class="cr-card ${focus === id ? 'focus' : ''} ${open ? '' : 'locked'}"><h3>${C.icon} ${C.name} <small>${open ? `${esc(C.ranks[c.rank])} · ${c.done.length}/${list.length} in Lahore` : '🔒'}</small></h3>
      <p class="ph-note">${esc(open ? C.blurb : lock(id))}</p>${open ? list.map(m => row(id, m.id)).join('') + (ROLE_UNIFORMS[id] ? `<button class="btn small" data-uniform="${id}">👔 Choose role outfit</button>` : '') : ''}</div>`;
  };
  const render = () => {
    const a = careerNow(), order = focus ? [focus, ...Object.keys(CAREERS).filter(k => k !== focus)] : Object.keys(CAREERS);
    return `<div class="panel career-panel"><button class="close-x" data-x aria-label="Close">✕</button>
      <h2>${focus ? HQ_NAME[focus] : '💼 Careers in Lahore'}</h2>
      <p class="cr-stats">⭐ Fame ${s.fame} · 💛 Lahore love ${s.love.lahore || 0}${s.starStyle ? ` · star style: ${{ kind: '💛 kind', funny: '😂 funny', mysterious: '🕶️ mysterious' }[s.starStyle]}` : ''}</p>
       ${focus === 'police' ? '<button class="btn small" data-cameras>📹 Open public camera desk</button>' : ''}
      ${cityStoryHtml(s)}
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
      const handover = s.previousRole && s.previousRole !== m.career ? ` Power handover: ${CAREERS[s.previousRole]?.name || 'the previous team'} wraps up; Mayor Mango Bot keeps routine council work moving. You’re starting ${CAREERS[m.career].name} from the beginning.` : '';
      toast(`${m.icon} Mission: ${m.title}${handover}`, 'gold');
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
