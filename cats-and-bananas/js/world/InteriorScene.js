// 🏠 Side-view rooms: My Home (pet corner, bedroom, games room, art studio, garden door),
// the Banana Café and the Town Hall, and the city rooms (Lahore's airport, hotel, chai dhaba,
// sweet house, kite shop and Ayesha's home). Walk left and right, walk up to things and use them.
import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Input } from '../core/Input.js';
import { OUTLINE as OUT, ell, rr, shade, heart, banana } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { drawPet } from '../entities/Critters.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { openWardrobe } from '../ui/Wardrobe.js';
import { openPetDen } from '../ui/PetDen.js';
import { Dialogue } from '../systems/DialogueSystem.js';
import { Pets } from '../systems/PetSystem.js';
import { Economy } from '../systems/EconomySystem.js';
import { Platform } from '../platform/Platform.js';
import { gameById } from '../hub/GameRegistry.js';
import { World as WorldApp } from '../hub/World.js';
import { openPhone } from '../hub/Phone.js';
import { Nav } from '../hub/nav.js';
import { ROOMS as HOME_ROOMS } from './data/rooms.js';
import { ROOMS_LHR } from './data/rooms-lahore.js';
import { MAPS } from './maps.js';
import { FREE_CITIES } from './Travel.js';
import { talkTo, learnPhrase } from './Talk.js';
import { openFood, lahoreSave } from './FoodUI.js';
import { openPhrasebook } from './PhraseUI.js';
import { flyHome } from '../hub/Phone.js';
import { Voice } from '../core/Voice.js';
import { QUESTS } from './data/banana.js';
import { Quests } from './QuestLayer.js';
import { makeJoystick } from './Joystick.js';
import { ROOF_NEEDS } from '../games/lahore/FamilyScenes.js';

const SPEED = 230, NEAR = 70;
export const ROOMS = { ...HOME_ROOMS, ...ROOMS_LHR };
// the minigames that live in city rooms
const ROOM_GAMES = { chai: 'chai', jalebi: 'jalebi', kite: 'kite', cricket: 'cricket', truckart: 'truckart' };
const KITES = [{ id: 'red', name: 'Red patang', color: '#E25C5C' }, { id: 'yellow', name: 'Sunny yellow', color: '#FFD84D' }, { id: 'green', name: 'Green and white', color: '#2E8B57' }, { id: 'rainbow', name: 'Rainbow guddi', color: '#B79CFF' }];

export class InteriorScene extends Scene {
  async enter() {
    const s = Save.data;
    if (!s.hero) { this.game.go('select'); return; }
    this.room = ROOMS[this.data.room] || ROOMS.home;
    // decorations you haven't bought yet stay hidden
    if (this.room.spots.some(sp => sp.decor)) { const own = lahoreSave().haveli || []; this.room = { ...this.room, spots: this.room.spots.filter(sp => !sp.decor || own.includes(sp.decor)) }; }
    this.roomId = ROOMS[this.data.room] ? this.data.room : 'home';
    this.mapId = this.room.map || 'banana'; this.M = MAPS[this.mapId];
    Nav.origin = 'town'; Nav.map = this.mapId;
    Nav.returnTo = { scene: 'interior', data: { room: this.roomId, x: 0 } };
    if (this.room.map && this.room.map !== 'banana' && WorldApp.trip()?.dest !== this.room.map && FREE_CITIES && MAPS[this.room.map]) { const m = MAPS[this.room.map]; WorldApp.startTrip({ id: m.id, name: m.name, flag: m.flag }); }   // 🆓 free city
    if (this.room.map && this.room.map !== 'banana' && WorldApp.trip()?.dest !== this.room.map) { toast('🛂 Your trip has ended. Back to Sky Port!'); Nav.map = 'banana'; Nav.origin = 'hub'; this.game.go('airport', { from: 'hub' }); return; }
    UI.hud(false);
    Audio.music(this.room.music || 'home');
    const start = this.data.x ?? (this.data.wake ? 640 : (this.room.spots.find(p => p.id === 'exit') || this.room.spots[0]).x + 60);
    this.p = { x: start, facing: 1, moving: false, target: null, use: null };
    this.cam = start; this.joy = 0; this.trail = []; this.love = 0;
    this.render();
    this.unq = Quests.on(() => this.renderTracker());
    this.renderTracker();
    if (this.data.wake) setTimeout(() => !this.exited && this.wakeUp(), 400);
  }
  exit() { this.unq?.(); Dialogue.cancel(); super.exit(); }

  async wakeUp() {
    const name = Save.data.hero.name || 'friend';
    if (!Save.data.pets.active) Pets.give('puppy', { quiet: true });
    await Dialogue.say([
      { who: 'narrator', text: `☀️ Good morning, ${name}! Welcome to your new home on Banana Island.` },
      { who: 'narrator', text: 'Your pet is hungry! Walk to the 🥣 bowl and feed them.' },
    ], { narrator: { name: 'Banana World', face: '🍌', voice: { pitch: 1.1, speed: 1, flavour: 'soft' } } });
  }

  render() {
    const node = el(`<div class="screen town-hud room-hud" style="padding:0">
      <div class="map-top">
        <button class="btn small" data-a="out" aria-label="Go outside">🚪 Outside</button>
        <span class="pill">${this.room.icon} ${esc(this.room.name)}</span><span class="pill room-zone"></span>
        <span class="grow"></span><span class="pill town-coins">🪙 ${Save.data.coins}</span>
        <button class="btn small" data-a="help" aria-label="Room controls help">❔ Help</button><button class="btn small" data-a="help" aria-label="Help exploring this place">❔ Help</button><button class="btn small phone-btn" data-a="phone" aria-label="Open your phone">📱 Phone</button>
      </div>
      <div class="town-quest hidden"></div>
      <div class="joy" aria-label="Walk stick"><div class="joy-knob"></div></div>
      <button class="act-btn hidden" data-a="use"></button>
    </div>`);
    this.hud = node;
    makeJoystick(node.querySelector('.joy'), dx => { this.joy = dx; });
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'out') this.leave();
      else if (a === 'phone') openPhone(this.game, { isle: 1 });
      else if (a === 'help') this.roomHelp();
      else if (a === 'help') this.roomHelp();
      else if (a === 'use') this.use();
      else if (a === 'skip') { Quests.skipWelcome(); Save.data.myWorld.passport = true; toast('🛂 You got the Banana Passport!', 'gold'); }
    });
    UI.show(node);
  }
  roomHelp() {
    const node = el(`<div class="screen overlay"><div class="panel"><button class="close-x" data-x aria-label="Close">✕</button><h2>🏠 Exploring this place</h2><p>Tap an open spot to walk there, or use the joystick. When you are close to something, tap the action button to talk, play or look around.</p><p>Your location is shown at the top. Use <b>Outside</b> whenever you are ready to return to the city.</p><div class="row"><button class="btn green" data-ok>Got it!</button></div></div></div>`);
    node.addEventListener('click', e => { if (e.target.closest('[data-ok], [data-x]')) UI.close(node); }); UI.overlay(node);
  }
  roomHelp() {
    const node = el(`<div class="screen overlay"><div class="panel"><button class="close-x" data-x aria-label="Close">✕</button><h2>🏠 Exploring this place</h2><p>Tap an open spot to walk there, or use the joystick. When you are close to something, tap the action button to talk, play or look around.</p><p>Your location is shown at the top. Use <b>Outside</b> whenever you are ready to return to the city.</p><div class="row"><button class="btn green" data-ok>Got it!</button></div></div></div>`);
    node.addEventListener('click', e => { if (e.target.closest('[data-ok], [data-x]')) UI.close(node); }); UI.overlay(node);
  }
  renderTracker() {
    const box = this.hud?.querySelector('.town-quest'); if (!box) return;
    const tr = Quests.tracked(this.mapId);
    box.classList.toggle('hidden', !tr?.step);
    if (tr?.step) box.innerHTML = `<span class="tq-ico">${tr.quest.icon}</span><span class="tq-text"><b>${esc(tr.quest.title)}</b>${esc(tr.step.text)}</span>${tr.quest.onboarding ? '<button class="btn small ghost" data-a="skip">⏭ Skip</button>' : ''}`;
  }

  leave() { Audio.sfx('open'); Nav.returnTo = null; this.game.go('town', { at: this.room.door || this.roomId, quiet: true, map: this.mapId }); }
  nearSpot() { let best = null; for (const sp of this.room.spots) { const d = Math.abs(sp.x - this.p.x); if (d < NEAR && (!best || d < Math.abs(best.x - this.p.x))) best = sp; } return best; }
  use(sp = this.nearSpot()) {
    if (!sp || this.blocked) return;
    Platform.haptic('light');
    const go = (scene, data) => { Nav.returnTo = { scene: 'interior', data: { room: this.roomId, x: sp.x } }; this.game.go(scene, data); };
    switch (sp.do) {
      case 'exit': return this.leave();
      case 'feed':
        if (!Save.data.pets.active) Pets.give('puppy');
        Audio.sfx('nom'); this.love = 2;
        toast('🥣 Yum yum! Your pet is happy and full.', 'good');
        Quests.event({ type: 'interact', id: 'petbowl' });
        return;
      case 'pets': Audio.sfx('boop'); return openPetDen(() => {});
      case 'wardrobe': Audio.sfx('boop'); return openWardrobe(() => {});
      case 'studio': Audio.sfx('chime'); return go('studio', { from: 'interior' });
      case 'decorate': Audio.sfx('chime'); return go('house', { from: 'hub' });
      case 'nap': {
        Audio.sfx('yawn');
        if (this.mapId === 'banana') Save.data.myWorld.town.clock = 8 * 60;
        else ((Save.data.myWorld.maps ||= {})[this.mapId] ||= { pos: null, clock: null, diff: {} }).clock = 8 * 60;
        Save.write(); return toast('💤 Zzz… Good morning! It’s 8 o’clock.', 'good');
      }
      case 'talk': return this.talk(sp);
      case 'play': Audio.sfx('chime'); return go(ROOM_GAMES[sp.game] || sp.game, { from: 'hub', ...(sp.data || {}) });
      case 'room': {
        const fam = (lahoreSave().family || []).length;
        if (sp.needs === 'family' && fam < ROOF_NEEDS) { Audio.sfx('oops'); return toast(`🌙 Ayesha: “Help the family ${ROOF_NEEDS - fam} more time${ROOF_NEEDS - fam > 1 ? 's' : ''} (kheer, marbles or Abbu’s rickshaw), then sleep over on our roof!”`); }
        Audio.sfx('open'); Nav.returnTo = null; return this.game.go('interior', { room: sp.room, x: sp.room === 'ayeshaHome' ? 2400 : undefined });
      }
      case 'story': return this.naniStory();
      case 'stars': { Audio.sfx('twinkle'); const n = 40 + Math.floor(Math.random() * 60); return toast(`✨ Ayesha: “${n}… ${n + 1}… there are too many to count! Look, the Big Dipper!”`, 'good'); }
      case 'owl': return this.owlStory();
      case 'coop': Audio.sfx('whoosh'); learnPhrase('ur', 'shab'); return toast('🕊️ “Gutar-goo,” say the pigeons. Shab bakhair (goodnight)!', 'good');
      case 'view': { Audio.sfx('twinkle'); const st = lahoreSave(); (st.roofViews ||= []).includes(sp.id) || st.roofViews.push(sp.id); Save.write(); if (sp.id !== 'pigeon') learnPhrase('ur', 'khoobsurat', { quiet: st.roofViews.length > 1 }); return toast(`✨ ${sp.say}`, 'good'); }
      case 'decor': return this.decorShop();
      case 'photowall': return this.photoWall();
      case 'neighbour': {
        const st = lahoreSave(), n = (st.haveli || []).length;
        if (n < 2) { Audio.sfx('boop'); return toast('🚪 Nobody yet… Decorate your room a little (2 things) and the neighbours will come to say hello!'); }
        const visits = [['Auntie Shazia', 'samosa', '🥟 Auntie Shazia brings hot samosas: “Welcome to the lane, beta!”'], ['Dada Ji', 'jalebi', '🍯 Dada Ji brings sticky jalebi and tells you about the old gates.'], ['Ayesha', 'kheer', '🍮 Ayesha brings Nani’s kheer in a little bowl. “Your room is so pretty!”']];
        const [, food, say] = visits[(st.neighbours = (st.neighbours || 0) + 1) % visits.length];
        if (!st.food.tasted.includes(food)) st.food.tasted.push(food); Save.write(); Audio.sfx('nom');
        return toast(`${say} 😋`, 'good');
      }
      case 'listen': { Audio.sfx('chime'); const st = lahoreSave(); st.roofListen = (st.roofListen || 0) + 1; Save.write(); return toast('🎵 You sit and listen. Far away: a rickshaw putt-putts, a dog barks, someone laughs on another roof. The city is sleepy and soft.', 'good'); }
      case 'sleepover': return this.sleepover();
      case 'food': Audio.sfx('boop'); return openFood(sp.menu, () => this.refreshCoins(), { free: sp.free });
      case 'quiz': Audio.sfx('boop'); return openPhrasebook(this.M.lang || 'ur');
      case 'stamp': return this.stamp(sp);
      case 'flyhome': return this.flyHomeAsk();
      case 'bags': Audio.sfx('thunk'); return toast('🧳 Your bag! It has a banana sticker on it, so it’s easy to spot.');
      case 'trophy': return this.trophies();
      case 'kiteshop': return this.kiteShop();
      case 'goat': {
        Audio.sfx('baa'); this.love = 2; const st = lahoreSave(); st.badal = (st.badal || 0) + 1; Save.write();
        return toast(st.badal === 1 ? '🐐 You give Badal a fresh leaf. “Meh-eh-eh!” He likes you!' : `🐐 Badal munches happily. (${st.badal} leaves!)`, 'good');
      }
      case 'game': {
        const g = gameById(sp.game); if (!g?.scene) return;
        Audio.sfx('chime'); WorldApp.played(g.id);
        return go(g.scene, { from: 'hub' });
      }
      case 'snack':
        if (!Economy.spend(5)) { Audio.sfx('oops'); return toast('🪙 You need 5 coins. Play a game to earn some!'); }
        Audio.sfx('nom'); Save.data.hearts = (Save.data.hearts || 0) + 1; Save.write(); this.refreshCoins();
        return toast('🍌 Delicious banana bread! ❤️ +1', 'good');
      case 'news': Audio.sfx('boop'); return openPhone(this.game, { app: 'news' });
      case 'sit': Audio.sfx('boop'); return toast('☕ Ahh. A cosy moment in the café.');
      case 'look': return toast('🖼️ Mayor Mango, the friendliest mayor on Banana Island.');
      case 'passport':
        if (Save.data.myWorld.passport) { Audio.sfx('chime'); return openPhone(this.game, { app: 'passport' }); }
        return toast('🛂 Finish the welcome tour to get your Banana Passport!');
      case 'board': return this.openBoard();
    }
  }
  async talk(sp) {
    this.busy = true;
    const { play } = await talkTo(sp.npc, this.mapId, {});
    this.busy = false; this.refreshCoins();
    if (play) { Nav.returnTo = { scene: 'interior', data: { room: this.roomId, x: sp.x } }; this.game.go(ROOM_GAMES[play.game] || play.game, { from: 'hub', level: play.level }); }
  }
  // 🛂 passport control: Officer Hina stamps your passport and says welcome
  async stamp(sp) {
    const st = lahoreSave(), first = !st.stamps.includes('passport');
    this.busy = true;
    const def = this.M.people.find(p => p.id === sp.npc), who = { [sp.npc]: { name: def.name, face: def.face, voice: def.voice } };
    if (first) {
      await Dialogue.say([
        { who: sp.npc, text: `Assalam-o-Alaikum! Welcome to Lahore, ${Save.data.hero.name || 'traveller'}. Passport, please?` },
        { who: sp.npc, text: '*KA-CHUNK!* 🛂 Stamped! Your visa lasts 3 days. Khush aamdeed: welcome!' },
      ], who);
      st.stamps.push('passport'); Save.write();
      Audio.sfx('stomp'); Audio.sfx('fanfare'); Platform.haptic('success');
      learnPhrase('ur', 'salaam'); setTimeout(() => learnPhrase('ur', 'khushamdeed'), 1800);
    } else await Dialogue.say([{ who: sp.npc, text: 'Your passport is already stamped. Enjoy Lahore!' }], who);
    Quests.start('lahore');
    Quests.event({ type: 'interact', id: 'stamp' });
    this.busy = false;
  }
  flyHomeAsk() {
    const node = el(`<div class="screen overlay"><div class="panel center"><h2>✈️ Fly home?</h2><p>Your return ticket is already paid. Your trip ends and you fly back to Sky Port. You keep everything you earned, and Lahore will remember where you were.</p>
      <div class="row"><button class="btn ghost" data-no>Stay in Lahore</button><button class="btn green" data-yes>✈️ Fly home</button></div></div></div>`);
    node.addEventListener('click', e => { if (e.target.closest('[data-no]')) UI.close(node); if (e.target.closest('[data-yes]')) { UI.close(node); learnPhrase('ur', 'phirmilenge', { quiet: true }); toast('👋 Officer Hina: “Phir milenge! See you again!”', 'good'); flyHome(this.game); } });
    UI.overlay(node);
  }
  trophies() {
    const st = lahoreSave(), c = st.cricket, won = (c.won || []).length;
    const cup = c.won?.includes(10);
    Audio.sfx('boop');
    toast(cup ? '🏆 The Lahore Cup! “LOCAL STAR WINS LAHORE CUP!” said Banana News.' : `🏏 Cricket levels won: ${won} of 10. Win the Stadium Final for the 🏆 Lahore Cup!`, cup ? 'gold' : '');
  }
  // 📖 Nani's stories about old Lahore (a new one each time)
  naniStory() {
    const S = [
      ['The Kite Festival', 'When I was a little girl, the whole sky turned yellow in spring. Every family flew kites in the big open fields, and we ate yellow rice. We shouted “Bo kata!” when a kite floated free!'],
      ['The Old Gates', 'Long ago, the old city had thirteen gates, and at night the guards closed them all. Your Nana used to say the Roshnai Gate glowed with lamps like a thousand fireflies.'],
      ['The Mango Tree', 'Our house had a mango tree. Every summer we climbed it, and your Abbu fell out of it once, right into a basket of mangoes! He was fine, and very sticky.'],
      ['The Rainy Day', 'In the monsoon, the lanes filled with water. We made paper boats from old newspapers and raced them all the way to the corner shop. Mine always won!'],
    ];
    const st = lahoreSave(), i = (st.stories = (st.stories || 0) + 1) % S.length; Save.write();
    Voice.say(S[i][1], { pitch: 1.15, speed: 0.85, flavour: 'soft' });
    const node = el(`<div class="screen overlay"><div class="panel look-panel"><h2>📖 ${esc(S[i][0])}</h2><p>👵 ${esc(S[i][1])}</p><div class="row"><button class="btn green" data-ok>🥰 Shukriya, Nani!</button></div></div></div>`);
    node.querySelector('[data-ok]').onclick = () => { UI.close(node); learnPhrase('ur', 'shukriya', { quiet: true }); };
    UI.overlay(node);
  }
  // 👻 the rooftop ghost story… which turns out to be a friendly owl
  owlStory() {
    const steps = ['🌙 Ayesha whispers: “Every night, something goes WHOOO on the water tank…”', '👀 Two big round eyes glow in the dark…', '😱 It flaps its wings! WHOOOO!', '🦉 It’s Ullu the owl! He lives on the roof and eats the mice. “Whooo-hooo!” Everyone laughs!'];
    let k = 0;
    const node = el(`<div class="screen overlay"><div class="panel look-panel quiet"><h2>👻 Ghost story</h2><p class="owl-txt"></p><div class="row"><button class="btn green" data-ok>…and then?</button></div></div></div>`);
    const show = () => { node.querySelector('.owl-txt').textContent = steps[k]; Audio.tone(k === 2 ? 300 : 500, 0.4, { type: 'sine', vol: 0.08, slide: 0.7 }); if (k === steps.length - 1) node.querySelector('[data-ok]').textContent = '😄 Haha, Ullu!'; };
    node.querySelector('[data-ok]').onclick = () => { if (++k >= steps.length) { UI.close(node); const st = lahoreSave(); st.owl = true; Save.write(); return; } show(); };
    show(); UI.overlay(node);
  }
  // 😴 the sleepover: sleep under the stars, wake up to breakfast with the family
  sleepover() {
    Audio.sfx('yawn');
    const node = el(`<div class="screen overlay sleep-fade"><div class="panel look-panel"><h2>😴 Shab bakhair!</h2><p>You lie on the charpai under the stars. The city hums softly. Zzz…</p></div></div>`);
    UI.overlay(node);
    setTimeout(() => {
      node.querySelector('.panel').innerHTML = `<h2>🌅 Subah bakhair! Good morning!</h2><p>Nani made paratha and chai for everyone. Ali has a sleepy face. Badal the goat is eating your slipper!</p><p class="stamp-new">⭐ Rooftop Sleepover sticker!</p><div class="row"><button class="btn green" data-ok>☕ Breakfast!</button></div>`;
      Audio.sfx('fanfare');
      learnPhrase('ur', 'subah', { quiet: true });
      const st = lahoreSave(); st.sleepover = (st.sleepover || 0) + 1; ['paratha', 'chai'].forEach(f => { if (!st.food.tasted.includes(f)) st.food.tasted.push(f); }); Save.write();
      const ms = Save.data.myWorld.maps?.lahore; if (ms) ms.clock = 7 * 60;
      node.querySelector('[data-ok]').onclick = () => UI.close(node);
    }, 1800);
  }
  // 🏠 buy decorations for your haveli room (they appear in the room)
  decorShop() {
    const st = lahoreSave(); st.haveli ||= [];
    const ITEMS = [['lights', '💡', 'Fairy lights', 15], ['chest', '🧰', 'Truck-art chest', 25], ['cushions', '🛋️', 'Embroidered cushions', 15], ['plant', '🪴', 'A plant', 10], ['lantern', '🏮', 'Brass lantern', 20]];
    const draw = () => `<div class="panel has-close food-panel"><button class="close-x" aria-label="Close">✕</button><h2>🏠 Decorate your room</h2>
      <div class="food-list">${ITEMS.map(([id, ic, nm, pr]) => `<button class="food-item ${st.haveli.includes(id) ? 'tasted' : ''}" data-d="${id}"><span>${ic}</span><b>${esc(nm)}</b><small>${st.haveli.includes(id) ? '✓ in your room' : `🪙 ${pr}`}</small></button>`).join('')}</div>
      <p class="muted">Things you buy appear in your room. Decorate 2 and the neighbours visit!</p></div>`;
    const node = el(`<div class="screen overlay">${draw()}</div>`);
    node.addEventListener('click', e => {
      if (e.target.closest('.close-x')) { UI.close(node); this.game.go('interior', { room: this.roomId, x: this.p.x }); return; }
      const id = e.target.closest('[data-d]')?.dataset.d; if (!id || st.haveli.includes(id)) return;
      const it = ITEMS.find(i => i[0] === id); if (!Economy.spend(it[3])) { Audio.sfx('oops'); toast(`🪙 You need ${it[3]} coins.`); return; }
      st.haveli.push(id); Save.write(); Audio.sfx('chime'); this.refreshCoins?.(); toast(`${it[1]} ${it[2]} is in your room now!`, 'good'); node.innerHTML = draw();
    });
    UI.overlay(node);
  }
  photoWall() {
    const st = lahoreSave(), got = [
      st.cricket?.won?.includes(10) && '🏆 Lahore Cup (cricket)', st.kiteCupWon && '🪁 Park Kite Cup', st.sleepover && '🌙 Rooftop sleepover', st.wheelPhoto && '🎡 Top of the Ferris wheel',
      st.mapPiece && '🗺️ Golden Banana Map piece', (st.oldCoins || []).length >= 8 && '🏮 All 8 old coins', st.mirrors && '✨ Sheesh Mahal sparkles', st.school && '🏫 School day with Ayesha',
      (st.talent || []).length && '🎤 Talent night', st.roofViews?.length && '🕊️ The secret rooftop',
    ].filter(Boolean);
    Audio.sfx('twinkle');
    const node = el(`<div class="screen overlay"><div class="panel look-panel"><h2>🖼️ Your photo wall</h2>${got.length ? `<ul class="photo-wall">${got.map(g => `<li>${esc(g)}</li>`).join('')}</ul>` : '<p>Empty frames… for now! Win cups, find secrets and make friends to fill them.</p>'}<div class="row"><button class="btn green" data-ok>👍 Nice!</button></div></div></div>`);
    node.querySelector('[data-ok]').onclick = () => UI.close(node); UI.overlay(node);
  }
  kiteShop() {
    const st = lahoreSave(); st.kites ||= ['red']; st.kite ||= 'red';
    const draw = () => `<div class="panel has-close food-panel"><button class="close-x" aria-label="Close">✕</button><h2>🪁 Bilal’s kites</h2>
      <p class="muted">Paper kites and soft cotton string. We fly them in the open park, never from roofs!</p>
      <div class="food-list">${st.kiteArt ? `<button class="food-item ${st.kite === 'mine' ? 'tasted' : ''}" data-k="mine"><span><img src="${st.kiteArt}" alt="" width="40" height="40"></span><b>Your painted kite</b><small>${st.kite === 'mine' ? '✓ flying this one' : 'yours: tap to pick'}</small></button>` : ''}${KITES.map(k => `<button class="food-item ${st.kite === k.id ? 'tasted' : ''}" data-k="${k.id}"><span class="kite-ico" style="--kc:${k.color}"></span><b>${esc(k.name)}</b><small>${st.kite === k.id ? '✓ flying this one' : st.kites.includes(k.id) ? 'yours: tap to pick' : '🪙 8'}</small></button>`).join('')}</div></div>`;
    const node = el(`<div class="screen overlay">${draw()}</div>`);
    node.addEventListener('click', e => {
      if (e.target.closest('.close-x')) return UI.close(node);
      const id = e.target.closest('[data-k]')?.dataset.k; if (!id) return;
      if (id !== 'mine' && !st.kites.includes(id)) { if (!Economy.spend(8)) { Audio.sfx('oops'); return toast('🪙 A kite costs 8 coins.'); } st.kites.push(id); Audio.sfx('chime'); toast('🪁 A new kite! Shukriya, Bilal!', 'good'); }
      st.kite = id; Save.write(); this.refreshCoins(); node.innerHTML = draw();
    });
    UI.overlay(node);
  }
  refreshCoins() { const c = this.hud?.querySelector('.town-coins'); if (c) c.textContent = `🪙 ${Save.data.coins}`; }

  openBoard() {
    const st = Quests.state;
    const rows = Object.entries(QUESTS).map(([id, q]) => {
      const state = st.done.includes(id) ? '✅ Done' : id in st.active ? `▶ ${esc(q.steps[st.active[id]].text)}` : id === 'wrench' ? '💬 Ask Rusty at Hill Road Garage' : '';
      return `<li><b>${q.icon} ${esc(q.title)}</b><br><small>${state}</small></li>`;
    }).join('');
    const node = el(`<div class="screen overlay"><div class="panel has-close" style="max-width:460px"><button class="close-x" aria-label="Close">✕</button><h2>📋 Help board</h2><ul class="board-list">${rows}</ul><p><small>More people in town need help soon!</small></p></div></div>`);
    node.querySelector('.close-x').onclick = () => UI.close(node);
    UI.overlay(node);
  }

  update(dt) {
    super.update(dt);
    if (!this.p) return;
    this.blocked = !!document.querySelector('#screens .overlay:not(.closing)') || Dialogue.active || this.busy;
    const d = Input.dir, p = this.p;
    let dir = this.blocked ? 0 : (d.right ? 1 : 0) - (d.left ? 1 : 0) + this.joy;
    if (!this.blocked) {
      if (Input.consume('jump') || Input.consume('eat')) this.use();
      for (const tp of Input.taps) {
        const x = this.cam - this.game.view.w / 2 + tp.x;
        const sp = this.room.spots.find(o => Math.abs(o.x - x) < 60);
        p.target = sp ? sp.x : x; p.use = sp || null;
      }
    }
    if (dir) { p.target = null; p.use = null; }
    else if (p.target != null) {
      const dx = p.target - p.x;
      if (Math.abs(dx) < 6) { p.target = null; if (p.use) { const u = p.use; p.use = null; this.use(u); } }
      else dir = Math.sign(dx);
    }
    dir = Math.max(-1, Math.min(1, dir));
    p.x = Math.max(40, Math.min(this.room.width - 40, p.x + dir * SPEED * dt));
    p.moving = Math.abs(dir) > 0.1; if (p.moving) p.facing = dir > 0 ? 1 : -1;
    this.love = Math.max(0, this.love - dt);
    // HUD
    const sp = this.blocked ? null : this.nearSpot(), btn = this.hud.querySelector('.act-btn'), txt = sp ? `${sp.icon} ${sp.label}` : '';
    if (btn.dataset.txt !== txt) { btn.dataset.txt = txt; btn.textContent = txt; btn.classList.toggle('hidden', !txt); }
    const z = this.room.zones.find(o => p.x >= o.x && p.x < o.x + o.w);
    const zn = this.hud.querySelector('.room-zone'); if (z && zn.textContent !== z.name) zn.textContent = z.name;
  }

  draw(ctx) {
    if (!this.p) return;
    const { w, h } = this.game.view, t = this.t, R = this.room, floorY = h * 0.8;
    this.cam += (this.p.x - this.cam) * 0.12;
    this.cam = Math.max(w / 2, Math.min(R.width - w / 2, this.cam));
    if (R.width < w) this.cam = R.width / 2;
    ctx.fillStyle = '#4A3B2A'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(Math.round(w / 2 - this.cam), 0);
    // walls per zone, with windows and a picture rail
    for (const z of R.zones) {
      ctx.fillStyle = z.wall; ctx.fillRect(z.x, 0, z.w, floorY);
      ctx.fillStyle = 'rgba(0,0,0,.04)'; for (let x = z.x + 20; x < z.x + z.w; x += 40) ctx.fillRect(x, 0, 14, floorY);
      ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(z.x, 0); ctx.lineTo(z.x, floorY); ctx.stroke();
      const wx = z.x + z.w / 2 - 60;
      if (R.night) continue;
      if (R.style === 'lahore') { lahoreWall(ctx, z, floorY, t); continue; }
      ctx.fillStyle = '#9ED8FF'; rr(ctx, wx, floorY * 0.16, 120, 90, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, wx + 40 + Math.sin(t * 0.3) * 20, floorY * 0.16 + 30, 18, 8); ctx.fill();
      ctx.beginPath(); ctx.moveTo(wx + 60, floorY * 0.16); ctx.lineTo(wx + 60, floorY * 0.16 + 90); ctx.moveTo(wx, floorY * 0.16 + 45); ctx.lineTo(wx + 120, floorY * 0.16 + 45); ctx.stroke();
    }
    if (R.night) {   // stars and the moon over the rooftop
      for (let i = 0; i < 90; i++) { const sx = (i * 137.5) % R.width, sy = (i * 61) % (floorY * 0.8); ctx.globalAlpha = 0.5 + Math.sin(t * 2 + i) * 0.4; ctx.fillStyle = '#FFF6C0'; ell(ctx, sx, sy, 1.6, 1.6); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.fillStyle = '#FFF4C4'; ell(ctx, R.width * 0.7, floorY * 0.18, 34, 34); ctx.fill(); ctx.fillStyle = '#1E2350'; ell(ctx, R.width * 0.7 + 14, floorY * 0.16, 30, 30); ctx.fill();
      if (R.skyline) skyline(ctx, R.width, floorY, t);
      else for (let x = 0; x < R.width; x += 160) { const bh = 60 + (x * 7 % 50); ctx.fillStyle = '#2A2F63'; ctx.fillRect(x, floorY - 14 - bh, 130, bh); ctx.fillStyle = '#FFD84D'; ctx.fillRect(x + 30, floorY - bh, 10, 10); ctx.fillStyle = '#2A2F63'; }
    }
    ctx.fillStyle = R.trim; ctx.fillRect(0, floorY - 14, R.width, 14);
    if (R.style === 'lahore') for (let x = 10; x < R.width; x += 28) { ctx.fillStyle = ['#FFD84D', '#E25C5C', '#5BC0FF', '#fff'][(x / 28 | 0) % 4]; ell(ctx, x, floorY - 7, 4, 4); ctx.fill(); }
    // floor
    ctx.fillStyle = R.floor; ctx.fillRect(0, floorY, R.width, h - floorY);
    ctx.strokeStyle = shade(R.floor, -0.2); ctx.lineWidth = 2;
    for (let y = floorY + 18; y < h; y += 18) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(R.width, y); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(R.width, floorY); ctx.stroke();
    // things
    const near = this.nearSpot();
    const want = Quests.at('welcome:0') ? 'petbowl' : Quests.at('lahore:0') ? 'stamp' : Quests.at('lahore:2') ? 'akram' : Quests.at('lahore:3') ? 'stove' : null;
    const lahore = R.style === 'lahore';
    for (const sp of R.spots) {
      if (sp.npc) drawCharacter(ctx, this.M.people.find(p => p.id === sp.npc).look, { x: sp.x + (sp.art === 'desk' ? 0 : 0), y: floorY + (sp.art === 'desk' ? -40 : 26), scale: 0.95, t: t + sp.x, anim: 'idle', facing: this.p.x < sp.x ? -1 : 1 });
      drawSpot(ctx, sp, floorY, t);
      if (sp === near) { ctx.globalAlpha = 0.45 + Math.sin(t * 6) * 0.25; ctx.fillStyle = '#FFE680'; ell(ctx, sp.x, floorY + 10, 46, 10); ctx.fill(); ctx.globalAlpha = 1; }
      if (sp.id === want) { ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⬇️', sp.x, floorY - 90 + Math.sin(t * 5) * 6); }
      ctx.font = '700 13px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = OUT;
      if (Math.abs(sp.x - this.p.x) < 220) ctx.fillText(sp.label, sp.x, floorY + 34);
    }
    // you and your pet
    const s = Save.data, p = this.p;
    this.trail.push(p.x); if (this.trail.length > 24) this.trail.shift();
    if (s.pets.active) {
      const px = this.trail[0] - 30 * p.facing;
      drawPet(ctx, s.pets.active, px, floorY + 26, t, { facing: p.x >= px ? 1 : -1, scale: 0.8, anim: p.moving ? 'walk' : 'idle' });
      if (this.love > 0) heart(ctx, px + Math.sin(t * 5) * 6, floorY - 20 - (2 - this.love) * 30, 8, '#FF6B8B');
    }
    drawCharacter(ctx, s.hero, { x: p.x, y: floorY + 30, scale: 1.05, t, anim: p.moving ? 'walk' : 'idle', facing: p.facing, cos: s.cosmetics.equipped });
    ctx.restore();
  }
}

// ---------- room furniture ----------
function drawSpot(ctx, sp, fy, t) {
  ctx.save(); ctx.translate(sp.x, fy); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  const box = (x, y, w, h, c, r = 6) => { ctx.fillStyle = c; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.stroke(); };
  switch (sp.art) {
    case 'door': box(-40, -150, 80, 150, '#9A6334', [30, 30, 0, 0]); ctx.fillStyle = '#FFD84D'; ell(ctx, 22, -72, 5, 5); ctx.fill(); ctx.stroke(); box(-24, -130, 48, 40, '#BFE9FF', 16); break;
    case 'bowl': ctx.fillStyle = '#FF6B6B'; ctx.beginPath(); ctx.ellipse(0, -4, 34, 16, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#C98B4F'; ell(ctx, 0, -6, 28, 6); ctx.fill(); break;
    case 'petbed': ell(ctx, 0, -12, 52, 18); ctx.fillStyle = '#B79CFF'; ctx.fill(); ctx.stroke(); ell(ctx, 0, -16, 38, 10); ctx.fillStyle = '#E3D4FF'; ctx.fill(); break;
    case 'bed': box(-80, -60, 160, 50, '#5BC0FF', 10); box(-86, -96, 20, 96, '#9A6334', 4); box(-62, -78, 50, 22, '#fff', 10); box(-20, -64, 100, 30, '#FF8FB1', 10); break;
    case 'wardrobe': box(-55, -190, 110, 190, '#C98B4F', 6); ctx.beginPath(); ctx.moveTo(0, -186); ctx.lineTo(0, -4); ctx.stroke(); ctx.fillStyle = '#FFD84D'; ell(ctx, -8, -100, 4, 4); ctx.fill(); ell(ctx, 8, -100, 4, 4); ctx.fill(); break;
    case 'mirror': box(-36, -170, 72, 120, '#FFD84D', 36); ctx.fillStyle = '#DFF4FF'; rr(ctx, -28, -162, 56, 104, 28); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(-14, -150, 6, 60); box(-6, -50, 12, 50, '#C98B4F', 3); ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✨', 0, -108 + Math.sin(t * 3) * 3); break;
    case 'sofa': box(-90, -70, 180, 40, '#7FD17A', 14); box(-96, -50, 26, 50, '#5DBB63', 10); box(70, -50, 26, 50, '#5DBB63', 10); box(-76, -40, 152, 30, '#9BE36B', 8); break;
    case 'cabinet': box(-34, -170, 68, 170, sp.color, 8); box(-24, -150, 48, 44, '#1D2A44', 4); ctx.fillStyle = '#7FFFD4'; ctx.fillRect(-18 + (Math.floor(t * 4) % 5) * 7, -134, 7, 7); ctx.fillStyle = '#E25C5C'; ell(ctx, -10, -84, 6, 6); ctx.fill(); ctx.fillStyle = '#FFE06B'; ell(ctx, 10, -84, 6, 6); ctx.fill(); ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(sp.icon, 0, -40); break;
    case 'table': box(-70, -70, 140, 14, '#C98B4F', 5); box(-60, -56, 10, 56, '#9A6334', 3); box(50, -56, 10, 56, '#9A6334', 3); ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(sp.icon, 0, -78); break;
    case 'easel': ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-6, -170); ctx.moveTo(36, 0); ctx.lineTo(6, -170); ctx.stroke(); ctx.lineWidth = 3; box(-50, -160, 100, 80, '#fff', 4); ctx.font = '36px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(sp.icon, 0, -106); break;
    case 'gardendoor': box(-50, -160, 100, 160, '#7FD17A', [40, 40, 0, 0]); ctx.fillStyle = '#BFF2A6'; rr(ctx, -36, -146, 72, 70, 30); ctx.fill(); ctx.stroke(); ctx.font = '28px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🌻', 0, -100); break;
    case 'counter': box(-130, -90, 260, 90, '#FFD84D', 8); box(-140, -100, 280, 16, '#C98B4F', 4); for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-70 + i * 70, -118); banana(ctx, 0, 0, 0.6, -0.3); ctx.restore(); } break;
    case 'tv': box(-80, -230, 160, 100, '#2B3A55', 10); ctx.fillStyle = '#5BC0FF'; rr(ctx, -70, -220, 140, 80, 6); ctx.fill(); ctx.fillStyle = '#FFE06B'; ctx.fillRect(-70, -158, 140, 18); ctx.fillStyle = OUT; ctx.font = '700 11px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🍌 BANANA NEWS', 0, -145); ctx.font = '30px sans-serif'; ctx.fillText('🎤', Math.sin(t) * 20, -176); break;
    case 'desk': box(-110, -80, 220, 80, '#9A6334', 6); box(-50, -110, 100, 30, '#fff', 4); ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🛂', 0, -116); break;
    case 'board': box(-90, -220, 180, 130, '#C98B4F', 6); for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#FFF6A6', '#FFD1E3', '#D6F0FF', '#E3FFD6'][i]; ctx.save(); ctx.translate(-50 + (i % 2) * 90, -190 + Math.floor(i / 2) * 56); ctx.rotate((i - 1.5) * 0.06); rr(ctx, -30, -18, 60, 44, 3); ctx.fill(); ctx.stroke(); ctx.restore(); } box(-6, -90, 12, 90, '#9A6334', 3); break;
    case 'npc': break;   // the person is drawn by the scene
    case 'stove': {   // a chai stove with a big pot and steam
      box(-60, -70, 120, 70, '#6B6F78', 6); ctx.fillStyle = '#FF9F1C'; for (let i = 0; i < 4; i++) { ell(ctx, -30 + i * 20, -74 + Math.sin(t * 12 + i) * 2, 6, 9); ctx.fill(); }
      box(-46, -130, 92, 56, '#C0C6CE', 14); ctx.fillStyle = '#E8D3B0'; ell(ctx, 0, -128, 40, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; ell(ctx, -16 + i * 16 + Math.sin(t * 2 + i) * 6, -140 - k * 70, 8 + k * 10, 6 + k * 8); ctx.fill(); }
      ctx.strokeStyle = OUT; box(60, -96, 40, 10, '#9A6334', 3);
      ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('☕', 82, -104); break;
    }
    case 'pan': {    // a wide karahi of hot oil and a tray of jalebi
      box(-70, -60, 140, 60, '#6B6F78', 6); ctx.fillStyle = '#FF9F1C'; for (let i = 0; i < 4; i++) { ell(ctx, -36 + i * 24, -64 + Math.sin(t * 12 + i) * 2, 6, 9); ctx.fill(); }
      ctx.fillStyle = '#3B3F47'; ctx.beginPath(); ctx.ellipse(0, -76, 70, 22, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F2B84B'; ell(ctx, 0, -78, 62, 8); ctx.fill();
      ctx.strokeStyle = '#FF8A1C'; ctx.lineWidth = 4; for (let i = 0; i < 3; i++) { ctx.beginPath(); for (let a = 0; a < 12; a += 0.4) ctx.lineTo(-34 + i * 34 + Math.cos(a) * a * 1.2, -80 + Math.sin(a) * a * 0.4); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 3; box(80, -100, 60, 14, '#C0C6CE', 4); ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🍥🍥', 110, -102); break;
    }
    case 'charpai': {   // a woven charpai bed to sit on, and a little table with chai cups
      box(-100, -46, 200, 14, '#C98B4F', 4); ctx.strokeStyle = '#E9C98E'; ctx.lineWidth = 2; for (let x = -92; x < 96; x += 10) { ctx.beginPath(); ctx.moveTo(x, -44); ctx.lineTo(x + 8, -34); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 3; box(-96, -34, 12, 34, '#9A6334', 3); box(84, -34, 12, 34, '#9A6334', 3);
      ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🍵', -30, -52); ctx.fillText('🥞', 30, -52); break;
    }
    case 'sweetcase': {   // a glass sweet case full of colourful mithai
      box(-120, -110, 240, 110, '#FFF4D6', 8); ctx.fillStyle = 'rgba(190,233,255,.6)'; rr(ctx, -110, -102, 220, 60, 6); ctx.fill(); ctx.stroke();
      const sw = ['🍥', '🟠', '🟨', '🟤', '🍥', '🟠']; ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; sw.forEach((e, i) => ctx.fillText(e, -88 + i * 35, -66));
      box(-130, -124, 260, 16, '#FF8FB1', 4); break;
    }
    case 'kiterack': {   // a wall of kites in every colour
      box(-110, -260, 220, 220, '#C98B4F', 6);
      ['#E25C5C', '#FFD84D', '#3FAE5A', '#5BC0FF', '#FF8FB1', '#B79CFF', '#FF8A3D', '#2E8B57', '#fff'].forEach((c, i) => {
        const x = -70 + (i % 3) * 70, y = -220 + Math.floor(i / 3) * 64 + Math.sin(t * 2 + i) * 2;
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x + 20, y); ctx.lineTo(x, y + 24); ctx.lineTo(x - 20, y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x, y + 24); ctx.stroke();
      });
      box(-6, -40, 12, 40, '#9A6334', 3); break;
    }
    case 'dastar': {   // the dastarkhwan: a cloth on the floor with dishes, and cushions around
      ctx.fillStyle = '#E25C5C'; ctx.beginPath(); ctx.moveTo(-150, -4); ctx.lineTo(150, -4); ctx.lineTo(130, -24); ctx.lineTo(-130, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD84D'; ctx.fillRect(-128, -20, 256, 4);
      ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ['🍛', '🫓', '🍮', '🥗', '🍵'].forEach((e, i) => ctx.fillText(e, -96 + i * 48, -28));
      for (const x of [-170, 170]) { box(x - 22, -24, 44, 24, '#7FD17A', 10); } break;
    }
    case 'trophy': {   // a shelf with your cricket trophy (once you win it)
      box(-80, -150, 160, 14, '#9A6334', 4); box(-80, -80, 160, 14, '#9A6334', 4);
      ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(lahoreSave().cricket.won?.includes(10) ? '🏆' : '🏏', -30, -156); ctx.fillText('🪁', 30, -156); ctx.fillText('📮', 0, -86); break;
    }
    case 'book': box(-60, -80, 120, 80, '#9A6334', 6); box(-44, -110, 88, 34, '#3FAE5A', 4); ctx.fillStyle = '#fff'; ctx.fillRect(-2, -108, 4, 30); ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('📗', 0, -118); break;
    case 'poster': box(-70, -260, 140, 150, '#FFF8EA', 6); ctx.fillStyle = OUT; ctx.font = '700 16px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Learn Urdu!', 0, -232); ctx.font = '15px sans-serif'; ctx.fillText('Salaam 👋', 0, -204); ctx.fillText('Shukriya 🙏', 0, -180); ctx.fillText('Chalo! 🛺', 0, -156); ctx.fillText('Mazaydar! 😋', 0, -132); break;
    case 'gate': box(-70, -200, 140, 200, '#BFE9FF', 8); ctx.fillStyle = '#2E8B57'; rr(ctx, -70, -236, 140, 34, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = '700 14px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✈️ DEPARTURES', 0, -214); ctx.font = '40px sans-serif'; ctx.fillText('🛫', Math.sin(t) * 30, -110); break;
    case 'bags': { box(-120, -40, 240, 40, '#4A4F58', 6); const k = (t * 40) % 80; ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) ctx.fillText(['🧳', '🎒', '💼'][i], -90 + ((i * 80 + k) % 240), -46); break; }
    case 'emoji': { ctx.fillStyle = 'rgba(40,20,0,.15)'; ell(ctx, 0, -2, 40, 7); ctx.fill(); ctx.font = '64px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(sp.big || sp.icon, 0, -14 + Math.sin(t * 2 + sp.x) * 2); break; }
    case 'goat': { ctx.fillStyle = 'rgba(40,20,0,.15)'; ell(ctx, 0, -2, 34, 6); ctx.fill(); ctx.font = '56px sans-serif'; ctx.textAlign = 'center'; ctx.save(); ctx.scale(-1, 1); ctx.fillText('🐐', 0, -10 + Math.abs(Math.sin(t * 2)) * -3); ctx.restore(); break; }
    case 'portrait': box(-60, -250, 120, 140, '#FFD84D', 6); ctx.fillStyle = '#DFF4FF'; rr(ctx, -48, -238, 96, 116, 4); ctx.fill(); ctx.font = '56px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🎩', 0, -160); break;
  }
  ctx.restore();
}

// a Lahore wall: a Mughal arch window with a jali screen, little kashi tiles and a hanging lamp
function lahoreWall(ctx, z, fy, t) {
  const cx = z.x + z.w / 2, top = fy * 0.12, w = 130, h = 170;
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = '#9ED8FF'; ctx.beginPath(); ctx.moveTo(cx - w / 2, top + h); ctx.lineTo(cx - w / 2, top + 60); ctx.quadraticCurveTo(cx - w / 2, top + 6, cx, top); ctx.quadraticCurveTo(cx + w / 2, top + 6, cx + w / 2, top + 60); ctx.lineTo(cx + w / 2, top + h); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(122,78,45,.8)'; ctx.lineWidth = 2;
  for (let x = cx - w; x < cx + w; x += 18) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + h, top + h); ctx.moveTo(x + h, top); ctx.lineTo(x, top + h); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#2E7FB8' : '#7FD3E3'; rr(ctx, z.x + 20 + i * 26, fy - 60, 24, 24, 3); ctx.fill(); ctx.stroke(); rr(ctx, z.x + z.w - 176 + i * 26, fy - 60, 24, 24, 3); ctx.fill(); ctx.stroke(); }
  const lx = z.x + 90, ly = top + 40 + Math.sin(t * 1.5) * 2;
  ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, ly); ctx.stroke();
  ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(lx - 14, ly); ctx.lineTo(lx + 14, ly); ctx.lineTo(lx + 8, ly + 26); ctx.lineTo(lx - 8, ly + 26); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,220,120,.25)'; ell(ctx, lx, ly + 20, 40, 30); ctx.fill();
}

// 🌃 the old city at night from the secret rooftop: domes, minarets, the Fort wall and the Minar, all lit up
function skyline(ctx, W, fy, t) {
  const base = fy - 14;
  ctx.fillStyle = '#262B5E'; for (let x = 0; x < W; x += 90) { const bh = 40 + (x * 13 % 45); ctx.fillRect(x, base - bh, 80, bh); }
  ctx.fillStyle = '#FFD84D'; for (let x = 10; x < W; x += 45) { if ((x * 7) % 3) continue; ctx.globalAlpha = 0.6 + Math.sin(t * 1.5 + x) * 0.3; ctx.fillRect(x, base - 20 - (x * 11 % 25), 6, 8); } ctx.globalAlpha = 1;
  const glow = (x, y, r) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,220,140,.45)'); g.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  // the mosque: three white domes and four minarets
  const mx = 380; glow(mx, base - 90, 190);
  ctx.fillStyle = '#F4EAD8'; ctx.fillRect(mx - 130, base - 70, 260, 70);
  for (const [dx, r] of [[-70, 28], [0, 42], [70, 28]]) { ctx.beginPath(); ctx.arc(mx + dx, base - 70, r, Math.PI, 0); ctx.fill(); ctx.fillRect(mx + dx - 1.5, base - 70 - r - 16, 3, 16); }
  for (const dx of [-150, -120, 120, 150]) { ctx.fillRect(mx + dx - 6, base - 150, 12, 150); ctx.beginPath(); ctx.arc(mx + dx, base - 150, 9, Math.PI, 0); ctx.fill(); }
  // the Fort: a long gold-lit wall with towers
  const fx = 660; glow(fx, base - 50, 170);
  ctx.fillStyle = '#E3B27A'; ctx.fillRect(fx - 140, base - 55, 280, 55); for (let i = -140; i < 140; i += 22) ctx.fillRect(fx + i, base - 63, 12, 8);
  for (const dx of [-140, -40, 60, 140]) { ctx.beginPath(); ctx.arc(fx + dx, base - 55, 18, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(fx + dx - 18, base - 55, 36, 55); }
  // the Minar
  const nx = 1220; glow(nx, base - 120, 160);
  ctx.fillStyle = '#F7F4EE'; ctx.beginPath(); ctx.moveTo(nx - 14, base); ctx.lineTo(nx - 6, base - 190); ctx.lineTo(nx + 6, base - 190); ctx.lineTo(nx + 14, base); ctx.fill();
  ctx.beginPath(); ctx.moveTo(nx - 9, base - 190); ctx.quadraticCurveTo(nx, base - 222, nx + 9, base - 190); ctx.fill();
  ctx.beginPath(); ctx.moveTo(nx - 50, base); ctx.lineTo(nx - 25, base - 30); ctx.lineTo(nx + 25, base - 30); ctx.lineTo(nx + 50, base); ctx.fill();
  // a few late kites drifting (just paper and cotton string, asleep in the sky)
  for (let i = 0; i < 3; i++) { const kx = 200 + i * 520 + Math.sin(t * 0.3 + i) * 20, ky = 70 + i * 25; ctx.fillStyle = ['#E25C5C', '#FFD84D', '#7FD17A'][i]; ctx.beginPath(); ctx.moveTo(kx, ky - 10); ctx.lineTo(kx + 8, ky); ctx.lineTo(kx, ky + 10); ctx.lineTo(kx - 8, ky); ctx.fill(); }
}
