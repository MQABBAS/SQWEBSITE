// 📱 The phone: ONE menu for all of Banana World. Map, Games, Passport, Banana News, Missions,
// Friends (play together), Wardrobe, Pets, Shop, Journal, Settings and a Parents corner.
import { Reminders, HOURS } from '../core/Reminders.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { openShop } from '../ui/Shop.js';
import { openWardrobe } from '../ui/Wardrobe.js';
import { openSettings } from '../ui/Settings.js';
import { openPetDen } from '../ui/PetDen.js';
import { openJournal } from '../ui/Journal.js';
import { Platform } from '../platform/Platform.js';
import { GAMES, gameById, isleOf } from './GameRegistry.js';
import { Stars } from './Stars.js';
import { AgeMode } from './AgeMode.js';
import { openProfiles } from './Profiles.js';
import { World, worldSave, ISLANDS, CITIES, CAREERS, BREAK_CHOICES } from './World.js';
import { toast } from '../ui/Toast.js';
import { PRICE, fmt, FREE_CITIES as FREE, FREE_VISA } from '../world/Travel.js';
import { jarBox, adChip } from '../ui/AdOffers.js';
import { photosHtml, deletePhoto } from '../world/PhotoMode.js';
import { VISA, timeLeft } from '../world/Visa.js';
import { Nav } from './nav.js';
import { postcardToday, postcardDone } from '../world/PostcardUI.js';
import { LAHORE_STAMPS } from '../world/data/lahore.js';
import { careersPhoneHtml, openCareers } from '../world/CareerUI.js';
import { openBananaBook } from '../home/BananaBook.js';
import { Ads } from '../core/Ads.js';

// 🛂 the trip card: where you are, how long your visa lasts, renew it, or fly home
function tripCard() {
  const t = World.trip(); if (!t) return '';
  if (FREE_VISA) return `<div class="ph-trip"><b>📍 In ${esc(t.name)} ${t.flag || ''}</b><small>🎫 Your ticket is good: stay as long as you like!</small>
    <div class="ph-trip-b"><button class="btn small ghost" data-home>✈️ Fly home</button></div></div>`;
  const v = t.visa, low = v.left <= VISA.warnAt[0];
  return `<div class="ph-trip ${low ? 'low' : ''}"><b>📍 In ${esc(t.name)} ${t.flag || ''}</b>
    <small>🛂 Visa: ${timeLeft(v)} left${v.wait > 0 ? ` · try again in ${Math.ceil(v.wait)} min` : ''}</small>
    <div class="ph-trip-b"><button class="btn small ${low ? 'gold' : ''}" data-visa ${v.wait > 0 ? 'disabled' : ''}>🛂 Renew visa</button><button class="btn small ghost" data-home>✈️ Fly home (paid)</button></div></div>`;
}

// a visa decision, with a stamp
export function visaDecision(game, roll) {
  const r = World.renewVisa(roll); if (!r) return null;
  if (r.ok) { Audio.sfx('chime'); Platform.haptic('success'); toast(`🛂 APPROVED ✅ Your visa now lasts ${timeLeft(World.trip().visa)}.`, 'good'); }
  else if (r.why === 'rejected') { Audio.sfx('oops'); toast(`🛂 REJECTED ❌ Sorry! You can apply again in ${VISA.retryMin} minutes.`); }
  else toast(`🛂 Please wait ${Math.ceil(r.wait)} min before applying again.`);
  return r;
}

// fly home: the return ticket is already paid
export function flyHome(game, deported = false) {
  const t = World.endTrip(); if (!t) return;
  Nav.map = 'banana'; Nav.origin = 'hub'; Nav.returnTo = null;
  Audio.sfx('whoosh');
  game.go('airport', { from: 'hub', arrive: true });
  if (!deported) setTimeout(() => toast(`🛬 Home from ${t.name}! Your return ticket was already paid.`, 'good'), 600);
}

// called every minute by main.js with the visa events that happened
export function onVisaEvents(game, events) {
  for (const ev of events) {
    if (ev === 'warn15' || ev === 'warn5') {
      const t = World.trip(); if (!t) continue;
      Audio.sfx('chime');
      const node = el(`<div class="screen overlay"><div class="panel center visa-msg"><h2>📱 New message</h2>
        <p>🛂 <b>${esc(t.name)} Immigration:</b> your visa ends in ${ev === 'warn5' ? '5' : '15'} minutes. Renew it now, or you will be sent home!</p>
        <div class="row"><button class="btn ghost" data-later>Later</button><button class="btn green" data-renew>🛂 Renew visa</button></div></div></div>`);
      node.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        UI.close(node);
        if (b.hasAttribute('data-renew')) visaDecision(game);
      });
      UI.overlay(node);
    }
    if (ev === 'deport') {
      const t = World.trip();
      const node = el(`<div class="screen overlay"><div class="panel center visa-msg"><h2>🛂 Visa ran out!</h2>
        <p>Your visa for ${esc(t?.name || 'the city')} has ended, so it's time to fly home. Don't worry: your return ticket was already paid and you keep everything you earned.</p>
        <button class="btn big green" data-ok>✈️ Fly home</button></div></div>`);
      node.querySelector('[data-ok]').onclick = () => { UI.close(node); flyHome(game, true); };
      UI.overlay(node);
    }
  }
}

const APPS = [
  ['map', '🗺️', 'Map'], ['games', '🎮', 'Games'], ['news', '🗞️', 'Banana News'], ['passport', '📒', 'Passport'],
  ['missions', '📋', 'Missions'], ['friends', '👫', 'Friends'], ['wardrobe', '👗', 'Wardrobe'], ['pets', '🐾', 'Pets'],
  ['shop', '🛒', 'Shop'], ['journal', '📖', 'Journal'], ['photos', '📷', 'Photos'], ['settings', '⚙️', 'Settings'], ['parents', '👪', 'Parents'],
];

// game: the running Game; opts.isle = the island you're standing on
// 🇵🇰 the Lahore pages of the passport: 10 landmark stamps, golden bananas and sticker books
// 💬 ready-written messages from Lahore friends (no typing, no strangers): they change as you play
function lahoreMessages() {
  const g = Save.data.games?.lahore; if (!g) return '';
  const m = [];
  if (!(g.family || []).length) m.push(['🧕', 'Ayesha', 'Nani made kheer! Come over? 🍮 (Ayesha’s home, in the Walled City)']);
  else if (!g.sleepover) m.push(['🧕', 'Ayesha', 'Abbu says you can sleep over on our roof! Help us once more and come up 🌙']);
  else m.push(['🧕', 'Ayesha', 'Last night was SO fun. Ullu the owl says hooo! 🦉']);
  if (!g.kiteCupWon) m.push(['🪁', 'Bilal', 'The Park Kite Cup is on! Cotton string only, see you in the park 🏆']);
  if (!g.mapPiece) m.push(['🪁', 'Bilal', 'Dadi Jaan keeps talking about a golden banana map… come and ask me about it! 🗺️']);
  else m.push(['🦚', 'Raja', '(A feather arrives in the post.) Five more pieces, friend. 🗺️']);
  if (!(g.haveli || []).length) m.push(['👳', 'Dada Ji', 'There is a room for you in the old haveli by the dhaba. Make it yours! 🏠']);
  if (!g.school) m.push(['👩‍🏫', 'Miss Farah', 'Ayesha says you’d like to visit our school. Alif, bay, pay! 🏫']);
  return `<h4>💬 Messages from Lahore</h4>${m.map(([f, n, t]) => `<div class="ph-row static"><span>${f}</span><div><b>${esc(n)}</b><small>${esc(t)}</small></div></div>`).join('')}`;
}
function lahorePostcard() {
  if (!Save.data.games?.lahore) return '';
  const list = postcardToday(), done = postcardDone(), n = Save.data.games.lahore.postcard?.cards || 0;
  return `<h4>📮 Lahore postcard</h4><div class="ph-card lh-postcard">${done ? '✅ Today’s Lahore postcard is done. A new one comes tomorrow!' : list.map(t => `<div class="ph-row static"><span>${t.have >= t.n ? '✅' : t.icon}</span><div><b>${esc(t.text)}</b><small>${t.n > 1 ? `${t.have} of ${t.n}` : t.have ? 'done' : 'in Lahore, any time today'}</small></div></div>`).join('')}
    <small>All three = 🪙 30 and a postcard · you have ${n} · never a penalty for missing a day</small></div>`;
}
function lahoreStamps() {
  const g = Save.data.games?.lahore; if (!g) return '';
  const st = g.stamps || [], got = LAHORE_STAMPS.filter(s => st.includes(s[0])).length;
  return `<h4>🇵🇰 Lahore · ${got} of ${LAHORE_STAMPS.length} stamps</h4><div class="ph-stamps">${LAHORE_STAMPS.map(([id, icon, name]) => `<div class="ph-stamp ${st.includes(id) ? 'got' : ''}"><span>${st.includes(id) ? icon : '❔'}</span><small>${esc(name)}</small></div>`).join('')}</div>
    <p class="ph-note">🍌 Golden bananas: <b>${g.golden || 0} of 100</b> · 🐱 Hidden kittens: <b>${(g.kittens || []).length} of 12</b> · 🏛️ Museum stickers: <b>${g.museum?.length || 0}</b> · 🦒 Zoo stickers: <b>${g.zoo?.length || 0}</b> · 🛍️ Bag: ${(g.bag || []).length ? (g.bag || []).length + ' things' : 'empty'} · 👩‍🍳 Made: <b>${(g.made || []).length} of 5</b> · ❤️ Family helps: <b>${(g.family || []).length}</b>${g.sleepover ? ' · 🌙 Rooftop sleepover ⭐' : ''} · 🏮 Old coins: <b>${(g.oldCoins || []).length} of 8</b>${g.kiteCupWon ? ' · 🏆 Park Kite Cup' : ''}${g.roofViews?.length ? ' · 🕊️ Secret rooftop found' : ''} · 📮 Postcards: <b>${g.postcard?.cards || 0}</b> · 🗺️ Golden Banana Map: <b>${g.mapPiece ? 1 : 0} of 6</b> · 📚 Books: ${(g.books || []).length} · 🏠 Haveli things: ${(g.haveli || []).length}</p>
    ${(g.mehndi || []).length ? `<h4>✋ Your mehndi designs</h4><div class="ph-stamps">${g.mehndi.map(u => `<div class="ph-stamp got"><img src="${u}" alt="Mehndi design" width="56" height="56"></div>`).join('')}</div>` : ''}`;
}

function adCheckRow() {
  const st = Ads.status(), t = Ads.testMode;
  const line = st.video ? '✅ A video is ready.' : `⏳ No video yet${st.why.reward ? ': ' + esc(st.why.reward) : ''}`;
  return `<h4>📺 Ad check</h4>
    <p class="ph-note">${t ? '🧪 Showing Google\'s <b>test ads</b> (safe to tap, no money).' : 'Real ads. New AdMob accounts can take a day or two before ads appear.'} ${line}</p>
    <div class="ph-gate"><button class="btn small ${t ? 'green' : 'ghost'}" data-adtest="1">Test ads</button><button class="btn small ${t ? 'ghost' : 'green'}" data-adtest="0">Real ads</button><button class="btn small ghost" data-adtest="r">↻ Check again</button></div>`;
}

function remindersRow() {
  const r = Reminders.settings();
  if (!Reminders.available) return `<div class="ph-row static"><span>🔔</span><div><b>Reminders: in the app only</b><small>In the iPhone and iPad app you can turn on a gentle "come and play" message, at most once a day.</small></div></div>`;
  const label = h => `${h - 12} pm`;
  return `<p class="ph-note">A gentle message like "🐾 Your pet misses you!", only on days nobody has played. It fades out after a week. Never about ads or buying.</p>
    <div class="ph-gate"><button class="btn small ${r.on ? 'green' : 'ghost'}" data-remind="on">On</button><button class="btn small ${r.on ? 'ghost' : 'green'}" data-remind="off">Off</button></div>
    ${r.on ? `<p class="ph-note">Time:</p><div class="ph-gate">${HOURS.map(h => `<button class="btn small ${r.hour === h ? 'green' : 'ghost'}" data-remind="${h}">${label(h)}</button>`).join('')}</div>` : ''}`;
}

export function openPhone(game, { isle = 1, app = null } = {}) {
  const node = el(`<div class="screen overlay phone-wrap"><div class="cb-phone" role="dialog" aria-label="Phone">
    <div class="ph-bar"><button class="ph-back" aria-label="Back">◀</button><b class="ph-title"></b><button class="ph-x close-x" aria-label="Close phone">✕</button></div>
    <div class="ph-body"></div></div></div>`);
  const body = node.querySelector('.ph-body'), title = node.querySelector('.ph-title'), back = node.querySelector('.ph-back');
  let cur = null, gateAns = null;
  const close = () => UI.close(node);
  const go = (scene, data) => { close(); game.go(scene, data); };
  const play = g => { if (!g?.scene) return; Audio.sfx('chime'); Platform.haptic('medium'); World.played(g.id); go(g.scene, { from: 'hub' }); };

  const views = {
    home() {
      const last = World.last(), s = Save.data;
      return `<div class="ph-hello">Hi ${esc(s.hero?.name || '')}! <span><i data-coins>🪙 ${s.coins}</i> · ⭐ ${s.bananaStars || 0}</span>${adChip()}</div>
        ${tripCard()}
        ${last ? `<button class="ph-continue" data-play="${last.id}">▶ Keep playing: ${last.icon} ${esc(last.name)}</button>` : ''}
        <div class="ph-grid">${APPS.map(([id, ic, nm]) => `<button class="ph-app" data-app="${id}"><span>${ic}</span>${nm}</button>`).join('')}</div>`;
    },
    map() {
      const w = worldSave();
      return `<p class="ph-note">Banana World has three rings: your home, your islands, and the big world.</p>
        <h4>🚶 Walk around</h4><button class="ph-row" data-go="town"><span>🚶</span><div><b>Banana Island town</b><small>Walk the streets, meet the townsfolk, go through any door.${Save.data.myWorld?.passport ? ' 🛂 Passport ✓' : ''}</small></div></button>
        <button class="ph-row" data-go="studio"><span>🎨</span><div><b>Character Studio</b><small>Your crew: ${(Save.data.crew || []).length}/4. Make a dog, bunny, panda, fox, parrot or a person!</small></div></button>
        <h4>🏠 My Home</h4><button class="ph-row" data-go="house"><span>🏠</span><div><b>${esc(Save.data.hero?.name || 'My')}'s house</b><small>Design 4 rooms and a garden yard: drag furniture anywhere.</small></div></button>
        <button class="ph-row" data-book="1"><span>📖</span><div><b>Banana Book</b><small>Everything you've found. Finish a page to win a prize!</small></div></button>
        <h4>🏝️ My islands</h4>${ISLANDS.map(i => `<button class="ph-row ${i.id === isle ? 'here' : ''}" data-isle="${i.id}"><span>${i.icon}</span><div><b>${i.name}${i.id === isle ? ' · you are here' : ''}</b><small>${esc(i.blurb)}</small></div></button>`).join('')}
        <h4>🌍 The World Tour</h4>${tripCard()}${World.trip()?.dest === 'lahore' || FREE ? '<button class="ph-row" data-go="lahore"><span>🛺</span><div><b>Walk around Lahore 🇵🇰</b><small>Rickshaws, chai, kites, cricket and Food Street. Your friends are waiting!</small></div></button>' : ''}<p class="ph-note">${FREE ? 'World cities are <b>🆓 FREE</b> right now: walk straight into Lahore!' : `A city trip costs <b>🪙 ${fmt(PRICE.city)}</b> with the return ticket: buy it at ✈️ Sky Port check-in. Island hops cost 🪙 ${PRICE.island}.`}</p>
        ${FREE ? '' : jarBox()}
        <div class="ph-cities">${CITIES.map(c => `<div class="ph-city ${c.next ? 'next' : ''}"><span>${c.flag}</span><b>${c.name}</b><small>${esc(c.sights)}</small><em>${c.id === 'lahore' ? (World.trip()?.dest === 'lahore' ? '📍 You are here!' : (FREE ? '🆓 Open now! Tap Walk around Lahore' : '✈️ Open now! Get a ticket at Sky Port')) : c.next ? '🚧 In development · coming next!' : '🚧 Coming soon'}${c.id === 'lahore' && FREE ? '' : ` · 🪙 ${fmt(PRICE.city)}`}</em></div>`).join('')}</div>
        <p class="ph-note">Fly from ✈️ Sky Port when a city opens. ${w.isles[3] ? '' : 'Visit Sky Port to get ready!'}</p>`;
    },
    games() {
      const groups = [['🏠 My Home', g => g.place?.startsWith('🏠')], ['🏝️ Banana Island', g => isleOf(g) === 1 && !g.place?.startsWith('🏠')],
        ['🌴 Sunny Isle', g => isleOf(g) === 2 && !g.place?.startsWith('🏠')], ['✈️ Sky Port', g => isleOf(g) === 3], ['🐴 Pony Meadows', g => isleOf(g) === 4], ['🎢 Fun Park', g => isleOf(g) === 5]];
      return `<p class="ph-note">Tap a game to play it straight away.</p>` + groups.map(([h, f]) => {
        const list = GAMES.filter(f); if (!list.length) return '';
        return `<h4>${h}</h4><div class="ph-games">${list.map(g => `<button class="ph-game" data-play="${g.id}" style="--gc:${g.color}"><span>${g.icon}</span><b>${esc(g.name)}</b><small>${g.players[1] > 1 ? `👫 ${g.players[0]}–${g.players[1]}` : '👤 1'}</small></button>`).join('')}</div>`;
      }).join('');
    },
    news() {
      return `<div class="ph-news-top">🍌 <b>BANANA NEWS</b> <small>with Penny Peel</small></div>` +
        World.news().map(n => `<div class="ph-story"><span>${n.icon}</span><div><b>${esc(n.head)}</b><small>${esc(n.sub)}</small></div></div>`).join('');
    },
    photos() { return photosHtml(); },
    passport() {
      const p = World.stamps(), got = [...p.isles, ...p.games].filter(x => x.got).length, all = p.isles.length + p.games.length + p.cities.length;
      const stamp = x => `<div class="ph-stamp ${x.got ? 'got' : ''}" title="${esc(x.name)}"><span>${x.got ? (x.icon || x.flag) : '❔'}</span><small>${esc(x.name)}</small></div>`;
      return `<div class="ph-pass"><b>📒 Banana Passport</b><small>${esc(Save.data.hero?.name || '')} · ${got} of ${all} stamps</small></div>
        <h4>Islands</h4><div class="ph-stamps">${p.isles.map(stamp).join('')}</div>
        <h4>Places played</h4><div class="ph-stamps">${p.games.map(stamp).join('')}</div>
        <h4>World cities</h4><div class="ph-stamps">${p.cities.map(c => `<div class="ph-stamp"><span>${c.flag}</span><small>${c.name}</small></div>`).join('')}</div>
        ${lahoreStamps()}
        <p class="ph-note">City stamps come with the World Tour. You'll learn to say hello in each language, like "${esc(CITIES[0].hello)}"</p>`;
    },
    missions() {
      const d = Stars.daily(), done = d.games.every(id => d.played.includes(id));
      return `<h4>📮 Today's postcard</h4><div class="ph-card">
          ${d.claimed ? '✅ All done for today. Come back tomorrow (no rush!)' : d.games.map(id => { const g = gameById(id); return `<button class="ph-row" data-play="${id}"><span>${d.played.includes(id) ? '✅' : g.icon}</span><div><b>Play ${esc(g.name)}</b><small>${esc(g.place || '')}</small></div></button>`; }).join('')
            + (done ? `<button class="btn small gold" data-claim>Claim ⭐ +${d.reward}</button>` : `<small>Both done = ⭐ +${d.reward}</small>`)}
        </div>
        ${lahorePostcard()}
        ${careersPhoneHtml()}
        <h4>🌍 Coming with the next cities</h4>
        ${CAREERS.map(c => `<div class="ph-row static"><span>${c.icon}</span><div><b>${c.name} · ${c.missions} missions in all</b><small>${esc(c.blurb)}</small></div><em>🌍</em></div>`).join('')}`;
    },
    friends() {
      const profiles = Save.profiles();
      return `${lahoreMessages()}<h4>🛋️ Play together on this device</h4>
        <button class="ph-row" data-play="party"><span>🎉</span><div><b>Party Pack · 1–4 players</b><small>Sumo, surfing, star catching and more, all on one screen.</small></div></button>
        <button class="ph-row" data-play="guess"><span>🖍️</span><div><b>Draw & Guess · 2–8 players</b><small>One draws, everyone shouts guesses.</small></div></button>
        <h4>👫 Who plays on this device</h4>
        <button class="ph-row" data-who><span>${profiles.length}/4</span><div><b>${profiles.map(p => esc(p.name)).join(', ')}</b><small>Switch player or add a brother, sister or friend.</small></div></button>
        <h4>🌐 Online friends</h4>
        <div class="ph-card soon"><b>Coming later: play with up to 4 friends in one world</b>
          <small>Visit each other's houses, do missions as a squad and play as different characters. Only friends you really know, and a parent approves every friend. No strangers, no typing chat: just safe quick-chat and emotes.</small>
          <span class="tag">Online play: OFF</span></div>`;
    },
    parents() {
      if (gateAns !== true) {
        const a = 3 + Math.floor(Math.random() * 6), b = 4 + Math.floor(Math.random() * 6);
        gateAns = a * b;
        return `<p class="ph-note">For grown-ups. Please answer:</p><p class="ph-q">What is ${a} × ${b}?</p>
          <div class="ph-gate">${[gateAns, gateAns + a, gateAns - b, gateAns + 2].sort((x, y) => x - y).map(n => `<button class="btn small" data-gate="${n}">${n}</button>`).join('')}</div>`;
      }
      const w = worldSave();
      return `<h4>⏱️ Play time today: ${w.time.min} min</h4>
        <p class="ph-note">Break reminder (a gentle "your pet is sleepy" message):</p>
        <div class="ph-gate">${BREAK_CHOICES.map(m => `<button class="btn small ${w.parent.breakMin === m ? 'green' : 'ghost'}" data-break="${m}">${m ? m + ' min' : 'Off'}</button>`).join('')}</div>
        <h4>🔔 Play reminders</h4>
        ${remindersRow()}
        ${Ads.inApp ? adCheckRow() : ''}
        <h4>🔒 Safety</h4>
        <div class="ph-row static"><span>🌐</span><div><b>Online play: Off</b><small>Not in this version. When it arrives you'll approve every friend, and there will be no strangers and no free chat.</small></div></div>
        <div class="ph-row static"><span>📢</span><div><b>${Ads.inApp ? 'Ads: kind ones only' : 'Ads: none'}</b><small>${Ads.inApp ? 'A short ad sometimes shows when a game ends, and you can choose to watch videos for coins or the 🎟️ Ticket Jar (never in Little mode). Ads are family-rated and not personalised, with no trackers.' : 'No ads and no trackers in this version.'}</small></div></div>
        <div class="ph-row static"><span>${AgeMode.mode.icon}</span><div><b>Age mode: ${AgeMode.mode.name} (${AgeMode.mode.ages})</b><small>Change it under 👫 Friends › Who plays.</small></div></div>`;
    },
  };

  const show = app => {
    cur = app || 'home';
    const info = APPS.find(a => a[0] === cur);
    title.textContent = info ? `${info[1]} ${info[2]}` : '📱 Phone';
    back.style.visibility = cur === 'home' ? 'hidden' : 'visible';
    body.innerHTML = views[cur]();
    body.scrollTop = 0;
    node.dataset.app = cur;
  };

  node.addEventListener('click', e => {
    if (e.target === node) { close(); return; }
    const b = e.target.closest('button');
    if (!b) return;
    Audio.sfx('boop');
    if (b.classList.contains('ph-x')) { close(); return; }
    if (b === back) { show('home'); return; }
    const d = b.dataset;
    if (d.del) { deletePhoto(d.del); show('photos'); return; }
    if (d.app) {
      const ext = { wardrobe: openWardrobe, pets: openPetDen, journal: openJournal,
        shop: () => openShop(() => game.go('hub'), { home: () => game.go('house', { from: 'hub' }) }), settings: () => openSettings({ onReset: () => game.go('title') }) }[d.app];
      if (ext) { close(); ext(); } else show(d.app);
      return;
    }
    if (d.careers != null) { close(); openCareers(); return; }
    if (d.book) { close(); openBananaBook(); return; }
    if (d.play) { play(gameById(d.play)); return; }
    if (d.go === 'lahore') { go('town', { map: 'lahore' }); return; }
    if (d.go === 'town') { go('town', { map: 'banana' }); return; }
    if (d.go) { go(d.go, { from: d.go === 'studio' && Nav.origin === 'town' ? 'town' : 'hub' }); return; }
    if (d.isle) { Nav.origin = 'hub'; go('hub', { isle: +d.isle }); return; }
    if (d.claim != null) { if (Stars.claim()) { Audio.sfx('fanfare'); Platform.haptic('success'); } go('hub', { isle }); return; }
    if (d.who != null) { close(); openProfiles({ onSwitch: () => game.go(Save.data.hero ? 'hub' : 'select'), onNewPlayer: () => game.go('select') }); return; }
    if (d.gate) { if (+d.gate === gateAns) { gateAns = true; Audio.sfx('chime'); } else { gateAns = null; Audio.sfx('oops'); } show('parents'); return; }
    if (d.break) { World.setBreak(+d.break); show('parents'); }
    if (d.adtest) { if (d.adtest === 'r') Ads.reload(); else Ads.setTestMode(d.adtest === '1'); setTimeout(() => cur === 'parents' && show('parents'), 2500); show('parents'); return; }
    if (d.remind) {
      const v = d.remind;
      const done = r => { if (r && !r.ok) toast(r.why === 'denied' ? '🔔 Notifications are off for this app. Turn them on in the iPhone Settings app › Cats and Bananas › Notifications, then try again.' : '🔔 Reminders only work in the iPhone and iPad app.', 'info'); else if (v === 'on') toast('🔔 Reminders are on. At most one a day, only on days nobody has played.', 'good'); show('parents'); };
      (v === 'on' ? Reminders.turnOn() : v === 'off' ? Reminders.turnOff() : Reminders.setHour(+v)).then(done);
      return;
    }
    if (d.visa != null) { visaDecision(game); show(cur); return; }
    if (d.home != null) { close(); flyHome(game); return; }
  });
  show(app);
  UI.overlay(node);
  return node;
}
