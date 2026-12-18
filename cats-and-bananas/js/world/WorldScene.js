// 🚶 The walkable world: Banana Island town and the World Tour cities (Lahore first).
// The sim (js/sim) runs the world through a LocalHost; this scene only reads it, draws it and
// sends commands (move, walk to, use, ride). Every building is a real door.
// data: { map: 'banana' | 'lahore', at: door id to stand at, first, quiet }
import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Input } from '../core/Input.js';
import { Music } from '../core/Music.js';
import { Voice } from '../core/Voice.js';
import { Ambience } from '../core/Ambience.js';
import { OUTLINE as OUT, ell } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { drawPet } from '../entities/Critters.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { openShop } from '../ui/Shop.js';
import { openPetDen } from '../ui/PetDen.js';
import { Pets } from '../systems/PetSystem.js';
import { Dialogue } from '../systems/DialogueSystem.js';
import { Economy } from '../systems/EconomySystem.js';
import { Platform } from '../platform/Platform.js';
import { gameById } from '../hub/GameRegistry.js';
import { World as WorldApp } from '../hub/World.js';
import { openPhone } from '../hub/Phone.js';
import { dressed } from './Uniforms.js';
import { isMayor, drawOfficialCar, DRIVER, TEAM, SECRETARY, guardSave, sendBack, walking, hasSecretary, drawGuardAt, worldBubble, drawPoliceCar, OFFICER, openGuards, backupOrders, adviceFor, helpReward } from './Guards.js';
import { Nav } from '../hub/nav.js';
import { AgeMode } from '../hub/AgeMode.js';
import { MAPS, getMap } from './maps.js';
import { SimWorld } from '../sim/World.js';
import { LocalHost } from '../sim/Host.js';
import { findPath } from '../sim/Path.js';
import { daylight, clockLabel } from '../sim/NPCs.js';
import { Quests } from './QuestLayer.js';
import * as BananaArt from './TownArt.js';
import * as LahoreArt from './art/lahore.js';
import { fencePieces, drawFencePiece } from './art/enclave.js';
import { openCityDesk } from './CityDesk.js';
import { PressCrew } from './PressCrew.js';
import { placeKittens, checkKittens, drawKitten } from './Kittens.js';
import { postcardEvent, postcardHello } from './PostcardUI.js';
import { makeJoystick } from './Joystick.js';
import { openGuideMap } from './GuideMap.js';
import { talkTo, learnPhrase } from './Talk.js';
import { openFood, lahoreSave } from './FoodUI.js';
import { Particles } from './Particles.js';
import { timeLeft } from './Visa.js';
import { FREE_CITIES, FREE_VISA } from './Travel.js';
import { gfx, atLeast, FrameWatch, LABEL as GFX_LABEL } from './Gfx.js';
import { WeatherFx, drawUmbrella } from './WeatherFx.js';
import { ICON as WX_ICON, NAME as WX_NAME } from './Weather.js';
import { openPhoto } from './PhotoMode.js';
import { phraseById } from './Phrases.js';
import { STAMP_FACTS, LAHORE_STAMPS } from './data/lahore.js';
import { drawPanel } from '../games/lahore/TruckArtScene.js';
import { careerEvent, careerNow, careerTalk, careerHere, careerTarget, missionGame, onCareer, flushNews, paparazzi, guardsFor, drawGuard, openCareers, PLAY_KINDS } from './CareerUI.js';
import { Dialogue as Dlg } from '../systems/DialogueSystem.js';
import { coinPill } from '../ui/AdOffers.js';

export const getTown = (id = 'banana') => getMap(id).town;
const KITTEN = { type: 'cat', pattern: 'calico', colors: { main: '#FFFFFF', second: '#F4A340', third: '#2E2A33' } };
const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);
const ART = { banana: BananaArt, lahore: LahoreArt };
// minigames that live in a city (their scene names)
const CITY_GAMES = { funpark: 'funpark', hockey: 'hockey', garland: 'garland', school: 'school', talent: 'talent', mirrors: 'mirrors', funrun: 'dash', kabaddi: 'kabaddi', polo: 'polo', gilli: 'gilli', lantern: 'lantern', kite: 'kite', cricket: 'cricket', truckart: 'truckart', chai: 'chai', jalebi: 'jalebi',
  museum: 'museum', fountains: 'fountains', zoo: 'zoo', bargain: 'bargain', boats: 'boats', tonga: 'tonga', metro: 'metro', cook: 'cook' };

const UMBRELLAS = ['#E84A5F', '#4FB6EC', '#7BC86C', '#B57BFF', '#FF9F43'];

export class WorldScene extends Scene {
  async enter() {
    const s = Save.data;
    if (!s.hero) { this.game.go('select'); return; }
    this.mapId = MAPS[this.data.map] ? this.data.map : 'banana';
    const { M, town } = getMap(this.mapId);
    this.M = M; this.town = town; this.art = ART[M.art];
    // a city needs a trip (a ticket and a visa)
    if (M.city && WorldApp.trip()?.dest !== M.id && FREE_CITIES) WorldApp.startTrip({ id: M.id, name: M.name, flag: M.flag });   // 🆓 free city: walk straight in
    if (M.city && WorldApp.trip()?.dest !== M.id && !this.data.dev) { toast(`🛂 You need a ticket to ${M.name} first! Fly from ✈️ Sky Port.`); Nav.map = 'banana'; this.game.go('airport', { from: 'hub' }); return; }
    Nav.origin = 'town'; Nav.returnTo = null; Nav.map = this.mapId;
    if (this.mapId === 'lahore' && !this.data.quiet) postcardHello();
    this.wantUse = false;
    // speech shows as a bubble over the person talking (the bar only for questions with answers)
    Dialogue.anchor = who => this.speakerAt(who);
    this._key = e => { if (Dialogue.active || Dialogue.justClosed || this.blocked) return; if (!e.repeat && (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement)) this.wantUse = true; };
    window.addEventListener('keydown', this._key);
    UI.hud(false);
    Audio.music(M.song);
    const st = this.mapState();
    this.world = new SimWorld({ town, people: M.people, clock: st.clock ?? M.startClock, diff: st.diff });
    const at = town.placeById[this.data.at];
    const home = town.placeById[town.T.home || 'home'];
    const pos = at ? { x: at.door.x, y: at.door.y + 34 } : st.pos || { x: home.door.x, y: home.door.y + 40 };
    this.me = this.world.addPlayer('me', pos);
    this.host = new LocalHost(this.world);
    this.host.on(ev => this.onEvent(ev));
    this.view = new Map(); this.trail = [];
    this.cam = { x: pos.x, y: pos.y };
    this.ground = new BananaArt.GroundCache(town, this.game.dpr * this.game.view.scale, this.art.paintGround);
    this.joy = { dx: 0, dy: 0 }; this.sent = { dx: 0, dy: 0 };
    this.gps = null; this.gpsPath = null; this.gpsT = 0;
    this.busy = false; this.pendingUse = null;
    this.fx = new Particles({ low: 120, high: 600, max: 1600 }[gfx()]);
    this.weather = new WeatherFx(this.mapId, !!M.city); this.watch = new FrameWatch(); this.zoom = 1; this.paused = false;
    if (this.data.weather) this.weather.set(this.data.weather);
    this.pigeons = this.makePigeons(); this.peacocks = this.makePeacocks();
    this.walls = M.art === 'lahore' ? [...LahoreArt.wallPieces(town), ...LahoreArt.gatePieces(town)] : [];
    this.fences = M.art === 'lahore' ? fencePieces(town) : []; this.gateOpen = {};
    this.press = M.city ? new PressCrew(this) : null;
    this.kittens = this.mapId === 'lahore' ? placeKittens(town) : [];
    if (this.mapId === 'banana') WorldApp.visitIsle?.(1);
    this.render();
    this.unq = Quests.on(() => { this.syncQuestItems(); this.renderTracker(); });
    this.guards = guardsFor();
    this.unc = onCareer(() => { this.guards = guardsFor(); this.renderTracker(); this.setGps('quest'); this.newsSoon(); });
    if (M.city) setTimeout(async () => { if (this.exited) return; await flushNews(); if ((this.data.at || this.data.quiet) && !this.exited) await (isMayor() && this.press ? this.press.stepOut() : paparazzi()); if (!this.exited) this.careerContinue(); }, 900);
    // 🍌 the welcome tour starts the first time you come to Banana Island town
    if (this.mapId === 'banana' && !s.myWorld.onboard.started) {
      s.myWorld.onboard.started = true;
      Quests.start('welcome');
      Save.write();
      if (this.data.first) { this.game.go('interior', { room: 'home', wake: true }); return; }
    }
    if (M.city) Quests.start(M.id);         // a city's welcome tour (does nothing once started)
    this.syncQuestItems();
    this.renderTracker();
    if (this.data.first === undefined && !this.data.at && !this.data.quiet) setTimeout(() => !this.exited && toast(M.city ? `🛺 Tap “Rickshaw” to ride anywhere in ${M.name}, or walk!` : '🚶 Walk with the stick, the arrow keys, or tap where you want to go!'), 700);
  }

  exit() {
    if (this._key) window.removeEventListener('keydown', this._key);
    Dialogue.anchor = null;
    if (this.world) this.saveState();
    this.unq?.(); this.unc?.();
    Dialogue.cancel();
    Ambience.set({ rain: 0 });
    Ambience.stop();
    if (this.game.canvas) this.game.canvas.style.filter = '';
    super.exit();
  }

  // where this map's progress is saved: Banana Island keeps its W0 place, cities live in myWorld.maps
  mapState() {
    const mw = Save.data.myWorld;
    if (this.mapId === 'banana') return { pos: mw.town.pos, clock: mw.town.clock, diff: mw.diff };
    return (mw.maps ||= {})[this.mapId] ||= { pos: null, clock: null, diff: {} };
  }
  saveState(pos) {
    const mw = Save.data.myWorld, p = pos || { x: Math.round(this.me.x), y: Math.round(this.me.y) };
    if (this.mapId === 'banana') { mw.town.pos = p; mw.town.clock = Math.round(this.world.clock); mw.diff = structuredClone(this.world.diff); }
    else { const st = this.mapState(); st.pos = p; st.clock = Math.round(this.world.clock); st.diff = structuredClone(this.world.diff); }
    Save.write();
  }

  // ---------- the HTML layer ----------
  render() {
    const s = Save.data, city = this.M.city;
    const node = el(`<div class="screen town-hud" style="padding:0">
      <div class="map-top">
        ${city ? (isMayor() ? '<button class="btn small gold" data-a="ride" aria-label="Call your official car">🚘 My car</button>' : '<button class="btn small gold" data-a="ride" aria-label="Call a rickshaw">🛺 Rickshaw</button>') : '<button class="btn small" data-a="island" aria-label="Back to the island map">🗺️ Island map</button>'}
        <span class="pill town-clock"></span>${coinPill('town-coins')}
        ${city ? `<span class="pill town-visa">📍 ${esc(this.M.name)} ${this.M.flag || ''}</span>` : ''}
        <span class="grow"></span>
        ${city ? '<button class="btn small" data-a="guards" aria-label="Security team">🛡️</button>' : ''}
        <button class="btn small" data-a="photo" aria-label="Take a photo">📷</button>
        <button class="btn small" data-a="guide" aria-label="Open the guide map">🧭 Map</button>
        <button class="btn small phone-btn" data-a="phone" aria-label="Open your phone">📱 Phone</button>
      </div>
      <div class="town-quest hidden"></div>
      <div class="joy" aria-label="Walk stick"><div class="joy-knob"></div></div>
      <button class="act-btn hidden" data-a="use"></button>
    </div>`);
    this.hud = node;
    this.joyCtl = makeJoystick(node.querySelector('.joy'), (dx, dy) => { this.joy = { dx, dy }; });
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      if (a === 'island') { Audio.sfx('boop'); Nav.origin = 'hub'; this.game.go('hub', { isle: 1 }); }
      else if (a === 'guide') { Audio.sfx('boop'); openGuideMap(this); }
      else if (a === 'photo') { Audio.sfx('boop'); openPhoto(this); }
      else if (a === 'phone') { Audio.sfx('boop'); openPhone(this.game, { isle: 1 }); }
      else if (a === 'ride') this.openRide();
      else if (a === 'use') { if (this.me.ride) this.host.send({ type: 'rideSkip', player: 'me' }); else this.use(); }
      else if (a === 'guards') { Audio.sfx('boop'); openGuards({ backup: this.backup, onBackup: k => k === 'call' ? this.callBackup() : this.backupMenu() }); }
      else if (a === 'gotask') this.rideToTask();
      else if (a === 'careers') { Audio.sfx('boop'); openCareers({ onStart: () => this.renderTracker() }); }
      else if (a === 'skip') { Quests.skipWelcome(); Save.data.myWorld.passport = true; toast('🛂 You got the Banana Passport!', 'gold'); }
    });
    UI.show(node);
  }

  renderTracker() {
    const box = this.hud?.querySelector('.town-quest'); if (!box) return;
    const c = this.M.city ? careerNow() : null;
    if (c) { box.classList.remove('hidden'); box.innerHTML = `<span class="tq-ico">${c.m.icon}</span><span class="tq-text"><b>${esc(c.m.title)} · ${c.n + 1}/${c.m.steps.length}</b>${esc(c.step.text)}</span>${careerTarget()?.place && !this.me.ride ? `<button class="btn small gold" data-a="gotask" aria-label="Ride to the next task">${isMayor() ? '🚘' : '🛺'} Go</button>` : ''}<button class="btn small ghost" data-a="careers">💼</button>`; if (!this.gps) this.gps = 'quest'; return; }
    const tr = Quests.tracked(this.mapId);
    box.classList.toggle('hidden', !tr || !tr.step);
    if (!tr?.step) return;
    box.innerHTML = `<span class="tq-ico">${tr.quest.icon}</span><span class="tq-text"><b>${esc(tr.quest.title)}</b>${esc(tr.step.text)}</span>${tr.quest.onboarding ? '<button class="btn small ghost" data-a="skip">⏭ Skip</button>' : ''}`;
    if (!this.gps) this.gps = 'quest';
  }

  // which quest items are out in the world right now
  syncQuestItems() {
    for (const [id, key] of Object.entries(this.M.questItems || {})) this.host.send({ type: 'quest', player: 'me', id, on: Quests.at(key) });
  }

  // where the tracked quest wants you to go
  questTarget() {
    const ct = this.M.city && careerTarget(), P0 = this.town.placeById;
    if (ct) {
      const n = ct.npc && this.world.npcs.find(o => o.id === ct.npc && !o.inside);
      const pt = n && (!ct.place || Math.hypot(n.x - this.me.x, n.y - this.me.y) < Math.hypot(P0[ct.place]?.door.x - this.me.x, P0[ct.place]?.door.y - this.me.y)) ? n : P0[ct.place]?.door;
      if (pt) return { x: pt.x, y: pt.y, text: careerNow().step.text };
    }
    const tr = Quests.tracked(this.mapId); if (!tr?.step) return null;
    const st = tr.step, P = this.town.placeById;
    let pt = null;
    if (st.npc) { const n = this.world.npcs.find(o => o.id === st.npc); if (n) pt = n.inside ? this.town.houses.find(h => h.id === n.home)?.door : n; if (st.where && (!pt || n.inside)) pt = P[st.where].door; }
    else if (st.door) pt = P[st.door]?.door;
    else if (st.do === 'zone') pt = this.town.T.spots[st.id] || P[st.id]?.door;
    else if (st.do === 'take') pt = this.world.items.find(i => i.item === st.item);
    else if (st.where) pt = P[st.where]?.door;
    else if (st.do === 'interact') pt = P.home?.door;
    return pt ? { x: pt.x, y: pt.y, text: st.text } : null;
  }
  setGps(g) { this.gps = g; this.gpsPath = null; this.gpsT = 0; }

  // ---------- doing things ----------
  use() {
    if (this.blocked) return;
    if (this.knock && !this.world.nearby('me')) {   // knock knock! they open the door and chat
      const id = this.knock; this.knock = null;
      const hs = this.town.houses.find(h => h.id === this.world.npcs.find(n => n.id === id)?.home); if (hs) this.doorTalk = { id, x: hs.door.x, y: hs.door.y };
      Audio.sfx('thunk'); setTimeout(() => Audio.sfx('thunk'), 180);
      toast('🚪 Knock knock!');
      setTimeout(() => !this.exited && this.onTalk(id), 650);
      return;
    }
    const near = this.world.nearby('me');
    if (near?.kind === 'npc' && this.crowd?.length >= 2) return this.openCrowd(this.crowd);
    this.host.send({ type: 'interact', player: 'me' });
  }
  // 👥 pick who to talk to (people nearest you first; the one you need for a mission is starred)
  openCrowd(ids) {
    Audio.sfx('boop');
    const want = careerTarget()?.npc || Quests.tracked(this.mapId)?.step?.npc;
    const ppl = ids.map(id => ({ id, n: this.world.npcs.find(o => o.id === id), def: this.M.people.find(o => o.id === id) })).filter(o => o.def)
      .sort((a, b) => (b.id === want) - (a.id === want) || Math.hypot(a.n.x - this.me.x, a.n.y - this.me.y) - Math.hypot(b.n.x - this.me.x, b.n.y - this.me.y));
    const node = el(`<div class="screen overlay"><div class="panel has-close crowd-panel"><button class="close-x" aria-label="Close">✕</button>
      <h2>👥 Who do you want to talk to?</h2>
      <div class="crowd-list">${ppl.map(o => `<button class="btn crowd-go ${o.id === want ? 'gold' : ''}" data-p="${o.id}"><span>${o.def.face || '🙂'}</span><b>${esc(o.def.name)}</b>${o.id === want ? '<small>⭐ for your mission</small>' : o.def.job ? `<small>${esc(o.def.job)}</small>` : ''}</button>`).join('')}</div></div></div>`);
    node.addEventListener('click', e => {
      if (e.target === node || e.target.closest('.close-x')) return UI.close(node);
      const b = e.target.closest('[data-p]'); if (!b) return;
      UI.close(node); setTimeout(() => !this.exited && this.onTalk(b.dataset.p), 200);
    });
    UI.overlay(node);
  }

  async onEvent(ev) {
    if (ev.player && ev.player !== 'me') return;
    if (ev.type === 'zone') { Quests.event(ev); return; }
    if (ev.type === 'take') return this.onTake(ev);
    if (ev.type === 'talk') return this.onTalk(ev.npc);
    if (ev.type === 'enter') return this.onEnter(ev.door);
    if (ev.type === 'rideStart') { Audio.sfx('whoosh'); return; }
    if (ev.type === 'rideEnd') return this.onRideEnd(ev);
  }

  async onTalk(npc) {
    if (this.M.city && careerTalk(npc)) return this.careerSay(npc);
    this.busy = true;
    const { res = [], play } = await talkTo(npc, this.mapId, { host: this.host });
    if (res.some(r => r.quest === 'welcome' && r.step === 5)) { Save.data.myWorld.passport = true; Save.write(); Audio.sfx('fanfare'); toast('🛂 You got the Banana Passport!', 'gold'); }
    if (res.some(r => r.quest === 'welcome' && r.step === 2)) toast('🌳 Look up in the Story Tree…');
    if (res.some(r => r.quest === 'lahore' && r.completed)) toast(`🏡 ${this.town.placeById.ayesha?.name || 'A new home'} is open to you now!`, 'gold');
    this.busy = false; this.doorTalk = null;
    if (play) this.playGame(play.game, { level: play.level });
  }

  async onTake(ev) {
    if (ev.gold) return this.onGold();
    Audio.sfx('chime'); Platform.haptic('medium');
    if (ev.item === 'kitten') toast('🐱 You rescued Pudding! Nana Plum is so happy!', 'gold');
    else if (ev.item === 'kite') toast('🪁 You caught Bilal’s runaway kite!', 'gold');
    else if (ev.item === 'bazaarkitten') { Audio.sfx('meow'); const st = lahoreSave(); st.kitten = true; Economy.add(10); Save.write(); this.refreshCoins(); toast('🐱 You lifted the kitten down from the awning! The stall uncle gives you 🪙 10. “Shabash!”', 'gold'); }
    else toast(`${this.world.items.find(i => i.id === ev.id)?.icon || '✨'} You found it!`, 'good');
    this.saveState();
    const res = Quests.event({ type: 'take', item: ev.item });
    if (res.some(r => r.quest === 'welcome' && r.step === 3)) await this.bananaNews();
  }

  // 🍌 a golden banana: a sparkle, a coin, and the count
  onGold() {
    const all = this.world.golds.length, got = this.world.golds.filter(i => i.taken).length;
    Audio.tone(880 + (got % 5) * 120, 0.12, { type: 'triangle', vol: 0.08 }); Platform.haptic('light');
    Economy.add(1); this.refreshCoins(); postcardEvent({ type: 'gold' });
    for (let i = 0; i < 10; i++) this.fx.add({ x: this.me.x, y: this.me.y - 30, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 60, life: 0.7, size: 3, grow: 0, color: '255,216,77', a: 1, glow: true });
    const st = lahoreSave(); st.golden = got; Save.write();
    if (got === all) { Audio.sfx('fanfare'); toast(`🍌 ALL ${all} golden bananas! You know every corner of ${this.M.name}!`, 'gold'); }
    else if (got % 10 === 0 || got <= 3) toast(`🍌 Golden banana ${got} of ${all}!`, 'gold');
    this.saveState();
  }
  // 🦚 peacocks strut about Shalimar and open their tails when you stand still close by
  makePeacocks() {
    const G = this.town.T.shalimar; if (!G) return [];
    return [[0.2, 0.3], [0.78, 0.28], [0.25, 0.72], [0.8, 0.7], [0.5, 0.88]].map(([a, b], i) => { const hx = G.x + G.w * a, hy = G.y + G.h * b; return { x: hx, y: hy, hx, hy, f: i % 2 ? 1 : -1, open: 0, walk: false, tx: hx, ty: hy, wait: i }; });
  }
  updatePeacocks(dt) {
    const still = !this.me.moving;
    for (const b of this.peacocks) {
      const d = Math.hypot(b.x - this.me.x, b.y - this.me.y);
      const show = still && d < 220;
      b.open += ((show ? 1 : 0) - b.open) * Math.min(1, dt * (show ? 1.5 : 4));
      if (show && b.open > 0.6 && !b.cried) { b.cried = true; Audio.tone(620, 0.25, { type: 'sawtooth', vol: 0.03 }); if (!lahoreSave().peacock) { lahoreSave().peacock = 1; Save.write(); toast('🦚 You stood so still… the peacock opened its tail!', 'gold'); } }
      if (!show) b.cried = false;
      if (b.open > 0.1) { b.walk = false; continue; }
      b.wait -= dt;
      if (b.wait <= 0) { b.tx = b.hx + (Math.random() - 0.5) * 220; b.ty = b.hy + (Math.random() - 0.5) * 120; b.wait = 3 + Math.random() * 4; }
      const dx = b.tx - b.x, dy = b.ty - b.y, m = Math.hypot(dx, dy);
      b.walk = m > 4; if (b.walk) { b.x += dx / m * 30 * dt; b.y += dy / m * 30 * dt; b.f = dx > 0 ? 1 : -1; }
    }
  }

  // 📺 Banana News: your first time on TV
  bananaNews() {
    this.busy = true;
    return new Promise(resolve => {
      const name = Save.data.hero.name || 'A brave hero';
      const node = el(`<div class="screen overlay"><div class="panel news-tv">
        <div class="news-bar">🍌 BANANA NEWS <span class="live">● LIVE</span></div>
        <h2>LOCAL HERO!</h2><p class="news-head">${esc(name)} rescues a kitten from the Story Tree!</p>
        <p class="news-q">🎤 Penny Peel: “How did it feel to save Pudding?”</p>
        <div class="row wrap"><button class="btn green" data-c="kind">Happy to help! 💛</button><button class="btn" data-c="brave">Scary, but I was brave! 🦁</button><button class="btn pink" data-c="funny">Pudding is SO cute! 🐱</button></div>
      </div></div>`);
      Audio.sfx('fanfare');
      node.addEventListener('click', e => {
        const c = e.target.closest('[data-c]')?.dataset.c; if (!c) return;
        this.host.send({ type: 'flag', player: 'me', k: 'starStyle', v: c });
        node.querySelector('.news-q').textContent = '🎤 “What a star! Everyone in the café is watching you on TV!”';
        node.querySelector('.row').innerHTML = '<button class="btn green" data-done>📺 Yay!</button>';
        node.querySelector('[data-done]').onclick = () => {
          UI.close(node); this.busy = false;
          Quests.event({ type: 'cutscene', id: 'news' });
          resolve();
        };
      });
      UI.overlay(node);
    });
  }

  // start a minigame or a game, coming back to this spot afterwards
  playGame(id, data = {}) {
    const scene = CITY_GAMES[id] || gameById(id)?.scene;
    if (!scene) return;
    this.saveState();
    Audio.sfx('chime');
    if (gameById(id)) WorldApp.played(id);
    this.game.go(scene, { from: 'hub', ...data });
  }

  onEnter(id) {
    const p = this.town.placeById[id]; if (!p) return;
    Audio.sfx('open'); Platform.haptic('medium');
    const door = { x: p.door.x, y: p.door.y + 34 };
    if (p.locked && !Quests.done(p.locked)) { Audio.sfx('oops'); toast('🚪 Knock knock… nobody is home yet. Maybe after the Welcome to Lahore tour?'); return; }
    Quests.event({ type: 'enter', door: id });
    this.stampFor(p.kind === 'metro' ? 'metro' : id);
    if (this.M.city && this.careerAt(id, door)) return;
    if (p.kind === 'hq') { openCareers({ hq: id, onStart: () => { this.renderTracker(); this.careerAt(id, door); } }); return; }
    switch (p.kind) {
      case 'metro': this.saveState(door); this.game.go('metro', { from: id }); break;
      case 'game': this.saveState(door); this.playGame(p.game, p.data); break;
      case 'secret': if (!(lahoreSave().pigeons > 0)) { Audio.sfx('boop'); toast('🪜 A tall old ladder… but where does it go? (Mithu the parrot says: “Follow the pigeons!”)'); break; } this.saveState(door); toast('🕊️ The pigeon with the blue ribbon flutters up the ladder… you follow her!', 'good'); this.game.go('interior', { room: p.room }); break;
      case 'room': this.saveState(door); this.game.go('interior', { room: p.room }); break;
      case 'shop': if (p.shop) openFood(p.shop, () => this.refreshCoins()); else openShop(() => this.refreshCoins()); break;
      case 'food': openFood('food', () => this.refreshCoins(), { onCook: dish => { this.saveState(door); this.playGame('cook', { dish }); } }); break;
      case 'pigeons': this.feedPigeons(); break;
      case 'books': this.bookBazaar(); break;
      case 'story': this.storyPanel(p.story); break;
      case 'raja': this.metRaja(); break;
      case 'parrot': this.parrotFortune(); break;
      case 'goat': this.goatFriend(); break;
      case 'pets': openPetDen(() => {}); break;
      case 'stand': this.openRide(); break;
      case 'look': this.lookAt(p); break;
      case 'desk': openCityDesk({ place: p, onStart: () => { this.renderTracker(); this.setGps?.('quest'); } }); break;
      case 'isle': this.saveState(door); Nav.origin = 'hub'; this.game.go('hub', { isle: p.isle }); break;
      case 'ferry':
        this.saveState(door);
        toast('⛴️ All aboard for Sky Port!');
        this.game.go('airport', { from: 'hub' });
        break;
    }
  }
  // 🕊️ scatter seeds: every pigeon in the square swoops down around you
  // 📺 show a waiting Banana News flash once nothing else is on screen
  newsSoon(n = 0) { setTimeout(() => { if (this.exited || n > 20) return; if (this.busy || Dialogue.active || document.querySelector('#screens .overlay')) return this.newsSoon(n + 1); flushNews(); }, 1400); }
  // 💼 a mission step that happens here: someone to report to, a place to reach, or a game to play
  careerAt(id, door) {
    const c = careerNow(); if (!c) return false;
    const st = c.step;
    if (st.kind === 'talk' && st.at === id) { this.careerSay(st.npc, door); return true; }
    if (st.kind === 'goto' && st.place === id) { careerEvent({ type: 'enter', door: id }); this.careerPlay(id, door); return true; }
    return this.careerPlay(id, door);
  }
  // back from a mission game: if the next step is at the same place, carry straight on
  // (no walking out and back in again to get the next part)
  careerContinue() {
    const id = Nav.careerPlace; Nav.careerPlace = null;
    if (!id || this.busy || Dialogue.active) return;
    const c = careerNow(); if (!c) return;
    const st = c.step, p = this.town.placeById[id]; if (!p) return;
    const door = { x: p.door.x, y: p.door.y + 34 };
    if ((st.kind === 'talk' && st.at === id) || careerHere(id)) { toast(`💼 Next: ${st.text}`, 'good'); setTimeout(() => !this.exited && this.careerAt(id, door), 1200); }
  }
  careerPlay(id, door) {
    const st = careerHere(id); if (!st) return false;
    Nav.careerPlace = id;
    if (this.launching) return true;
    const { scene, data } = missionGame(st);
    this.busy = true; this.launching = true;
    setTimeout(() => { this.busy = false; this.launching = false; if (this.exited) return; this.saveState(door); Audio.sfx('chime'); this.game.go(scene, { from: 'hub', ...data }); }, 900);
    return true;
  }
  async careerSay(npc, door) {
    const st = careerTalk(npc); if (!st) return;
    const def = this.M.people.find(o => o.id === npc); this.busy = true;
    if (st.say) await Dlg.say([{ who: npc, text: st.say }], { [npc]: { name: def.name, face: def.face, voice: def.voice } });
    this.busy = false;
    careerEvent({ type: 'talk', npc });
    const here = careerHere(st.at); if (here && st.at) setTimeout(() => !this.exited && this.careerPlay(st.at, door || this.town.placeById[st.at] && { x: this.town.placeById[st.at].door.x, y: this.town.placeById[st.at].door.y + 34 }), 600);
  }

  feedPigeons() {
    Audio.sfx('whoosh'); Platform.haptic('light');
    const near = this.pigeons.filter(b => Math.hypot(b.hx - this.me.x, b.hy - this.me.y) < 700);
    near.forEach((b, i) => { const a = i * 2.4, r = 40 + (i % 5) * 14; b.hx = this.me.x + Math.cos(a) * r; b.hy = this.me.y + Math.sin(a) * r * 0.6; b.vz = 120; b.vx = (b.hx - b.x) * 0.8; b.vy = (b.hy - b.y) * 0.8; b.z = Math.max(b.z, 1); b.wait = 6; });
    for (let i = 0; i < 16; i++) this.fx.add({ x: this.me.x + (Math.random() - 0.5) * 80, y: this.me.y - 10, vx: (Math.random() - 0.5) * 60, vy: -40, life: 0.6, size: 2, grow: 0, color: '230,200,120', a: 1 });
    const st = lahoreSave(); st.pigeons = (st.pigeons || 0) + 1; Save.write(); postcardEvent({ type: 'pigeons' });
    toast(st.pigeons === 1 ? `🕊️ You scatter seeds… ${near.length} pigeons swoop down! “Gutar-goo!”` : `🕊️ ${near.length} hungry pigeons! Gutar-goo!`, 'good');
    if (st.pigeons === 1) setTimeout(() => toast('🕊️ One pigeon wears a blue ribbon… she flies off to a tall ladder near Ayesha’s lane. Follow her!', 'gold'), 2200);
  }
  // 📚 the old book bazaar: read a page of a few friendly books (each one is a sticker)
  bookBazaar() {
    const st = lahoreSave(); st.books ||= [];
    const BOOKS = [['kites', '🪁', 'The Kite Who Wanted the Moon', 'A little red kite tugged and tugged at its string… until it saw the moon was just a big round kite too!'],
      ['tiger', '🐯', 'Tiger and the Mango Tree', 'Tiger wanted all the mangoes, but they tasted best shared with Monkey and Parrot.'],
      ['rickshaw', '🛺', 'Ricky the Rickshaw', 'Ricky the rickshaw was painted with a hundred flowers and beeped a happy tune at every corner.'],
      ['comic', '🦸', 'Captain Chai (a comic!)', 'POW! Captain Chai pours a hot cup from VERY high and saves the sleepy city!']];
    const draw = () => `<div class="panel has-close food-panel"><button class="close-x" aria-label="Close">✕</button><h2>📚 The old book bazaar</h2>
      <p class="muted">Piles of old books and comics. The bookseller lets you read a page for free!</p>
      <div class="food-list">${BOOKS.map(([id, ic, nm]) => `<button class="food-item ${st.books.includes(id) ? 'tasted' : ''}" data-bk="${id}"><span>${ic}</span><b>${esc(nm)}</b><small>${st.books.includes(id) ? '✓ read' : 'read a page'}</small></button>`).join('')}</div>
      <p class="book-page muted"></p><p class="muted">Books read: ${st.books.length} of ${BOOKS.length}</p></div>`;
    const node = el(`<div class="screen overlay">${draw()}</div>`);
    node.addEventListener('click', e => {
      if (e.target.closest('.close-x')) return UI.close(node);
      const id = e.target.closest('[data-bk]')?.dataset.bk; if (!id) return;
      const b = BOOKS.find(x => x[0] === id); if (!st.books.includes(id)) { st.books.push(id); Save.write(); Audio.sfx('chime'); } else Audio.sfx('boop');
      node.innerHTML = draw(); node.querySelector('.book-page').textContent = `${b[1]} “${b[3]}”`; learnPhrase('ur', 'kahani', { quiet: true });
    });
    UI.overlay(node);
  }
  // 🐘 / 💡 little picture stories told in steps
  storyPanel(id) {
    const night = (this.world.clock % 1440) >= 18 * 60 || (this.world.clock % 1440) < 5 * 60;
    const STORIES = {
      elephant: ['🐘 These wide, low steps were built so that elephants could climb right up into the Fort!', '🐘 “Thump… thump… thump,” go the big feet. A royal elephant carries a tiny golden seat on its back.', '🐘 At the top, the elephant gets a huge bundle of sugar cane as a thank-you. Crunch crunch!', '🐘 Today people walk up the Elephant Steps. Can you take the big slow elephant steps too? Thump!'],
      lightshow: ['💡 The lights go down… and coloured light paints the old Fort wall!', '💙 Blue for the river Ravi, flowing past the city for thousands of years.', '💚 Green for the gardens: Shalimar, with its long pools and fountains.', '💛 Gold for the people of Lahore: cooks, kite makers, painters, children like you!', '✨ The wall sparkles, and everyone claps. Wah!'],
    };
    if (id === 'lightshow' && !night) { Audio.sfx('boop'); return toast('💡 The light show starts in the evening, when it gets dark. Come back after sunset! (Nap at your hotel or haveli to skip ahead.)'); }
    const steps = STORIES[id] || []; let k = 0;
    const node = el(`<div class="screen overlay"><div class="panel look-panel story-panel"><p class="owl-txt"></p><div class="row"><button class="btn green" data-ok>▶ Next</button></div></div></div>`);
    const show = () => { node.querySelector('.owl-txt').textContent = steps[k]; Audio.tone(440 + k * 80, 0.2, { type: 'triangle', vol: 0.08 }); if (k === steps.length - 1) node.querySelector('[data-ok]').textContent = '👏 Wah!'; };
    node.querySelector('[data-ok]').onclick = () => { if (++k >= steps.length) { UI.close(node); const st = lahoreSave(); (st.stories2 ||= []).includes(id) || st.stories2.push(id); Save.write(); learnPhrase('ur', 'wah', { quiet: true }); return; } show(); };
    show(); UI.overlay(node);
  }
  // 🦚 Raja, the wise old peacock who guards Lahore's piece of the Golden Banana Map
  metRaja() {
    const st = lahoreSave(); Audio.sfx('squawk');
    if (st.mapPiece) return toast('🦚 Raja spreads his tail and bows. “Keep the map piece safe, friend. Five more cities to go!”', 'good');
    if (!Quests.at('mappiece:3')) return toast('🦚 An old peacock with a shimmering tail looks at you wisely… (Bilal the kite maker knows a story about him.)');
    const deeds = [[st.pigeons > 0, 'feed the pigeons'], [st.kitten, 'rescue the kitten on the bazaar awning'], [(st.family || []).length > 0, 'help Ayesha’s family']];
    const left = deeds.filter(d => !d[0]).map(d => d[1]);
    if (left.length) return toast(`🦚 Raja: “A map piece is for kind hearts. Show me three kind deeds… still to do: ${left.join(', ')}.”`);
    st.mapPiece = true; Save.write();
    Quests.event({ type: 'interact', id: 'raja' });
    const node = el(`<div class="screen overlay"><div class="panel look-panel"><h2>🗺️ A piece of the Golden Banana Map!</h2><p>Raja spreads his beautiful tail. Hidden in the feathers is a corner of old paper with a golden banana drawn on it!</p><p>“You were kind to the pigeons, the kitten and the family. This piece is yours. Five more are hidden in the world’s great cities…”</p><p class="stamp-new">🗺️ Golden Banana Map: piece 1 of 6</p><div class="row"><button class="btn green" data-ok>🦚 Shukriya, Raja!</button></div></div></div>`);
    node.querySelector('[data-ok]').onclick = () => { UI.close(node); learnPhrase('ur', 'shukriya', { quiet: true }); };
    Audio.sfx('fanfare'); UI.overlay(node);
  }
  // 🦜 Mithu the parrot picks a card: a riddle that hints at a secret
  parrotFortune() {
    if (!Economy.spend(2)) { Audio.sfx('oops'); toast('🪙 Mithu’s fortune costs 2 coins.'); return; }
    Audio.sfx('squawk'); this.refreshCoins();
    const cards = [
      '“Where water sings in three long rows, a blue bird’s tail in silence shows.” (Stand still in Shalimar!)',
      '“A hundred bananas, golden and bright, hide by the canal, the zoo, and the fort’s old height.”',
      '“Tap the fountains as the gardener plays, and the old garden sings for days.”',
      '“Help the family three times or two, and a starry rooftop waits for you.”',
      '“Feed the pigeons, then follow the ribbon blue: a secret roof is waiting for you.”',
      '“A little door glows by the old Fort wall: take a lantern, and find the coins of the hall.”',
      '“A kitten cries on a bazaar roof… listen near the bangles, here’s the proof!”',
      '“Feed the goat in the park a leaf, and he’ll follow you, good grief!”',
      '“Say Kitnay ka hai? and Bohat mehenga! too, and Liberty Market prices drop for you.”',
    ];
    const c = cards[Math.floor(Math.random() * cards.length)];
    const node = el(`<div class="screen overlay"><div class="panel look-panel"><h2>🦜 Mithu picks a card…</h2><p class="fortune">${esc(c)}</p><div class="row"><button class="btn green" data-ok>🦜 Shukriya, Mithu!</button></div></div></div>`);
    node.querySelector('[data-ok]').onclick = () => UI.close(node);
    UI.overlay(node);
  }
  // 🐐 give the goat in the park a leaf and he follows you around
  goatFriend() {
    Audio.sfx('baa');
    if (this.goat) { this.goat = null; toast('🐐 The goat trots back to his patch of grass. “Meh-eh!”'); return; }
    const p = this.town.placeById.goat; this.goat = { x: p.door.x, y: p.door.y + 10, f: 1 };
    const st = lahoreSave(); st.goatFriend = (st.goatFriend || 0) + 1; Save.write(); postcardEvent({ type: 'goat' }); learnPhrase('ur', 'dost', { quiet: true });
    toast('🐐 You give the goat a leaf… now he follows you everywhere! (Bring him back here to say goodbye.)', 'good');
  }
  stampFor(id) {
    if (this.mapId !== 'lahore' || !LAHORE_STAMPS.some(s => s[0] === id)) return;
    const st = lahoreSave(); if (st.stamps.includes(id)) return;
    st.stamps.push(id); Save.write(); toast(`📮 New passport stamp: ${LAHORE_STAMPS.find(s => s[0] === id).slice(1).join(' ')}! (${st.stamps.filter(s => LAHORE_STAMPS.some(l => l[0] === s)).length} of 10)`, 'gold');
    const fact = STAMP_FACTS[id]; if (fact) { setTimeout(() => !this.exited && toast(`💡 ${fact}`, 'good'), 1800); if (Save.data.settings.readAloud || AgeMode.id === 'little') Voice.read(fact); }
  }
  refreshCoins() { const c = this.hud?.querySelector('.town-coins'); if (c) c.textContent = `🪙 ${Save.data.coins}`; }

  // 🕌 visiting a landmark from outside: calm words, a passport stamp the first time
  lookAt(p) {
    const info = {
      badshahi: ['🕌 Badshahi Mosque', 'A place of prayer, built more than 300 years ago from red sandstone with white marble domes. We visit quietly from outside, walk calmly and speak softly.', '🤫 You walk around the courtyard calmly. The pigeons coo and the domes shine.'],
      fort: ['🏰 Lahore Fort', 'A huge old fort with gardens, halls and the Sheesh Mahal, the Palace of Mirrors, where thousands of tiny mirrors sparkle.', '✨ Inside one day: the Sheesh Mahal light riddle!'],
      minar: ['🗼 Minar-e-Pakistan', 'A tall white tower in Iqbal Park. Its base is shaped like a flower. Families picnic here and fly kites in the park.', '🪁 Look up: kites everywhere!'],
      jgate: ['🌴 Jasmine Hills', 'The newest, poshest part of Lahore: wide palm boulevards, villas with pools, tall glass towers and a lake. Guard Sultan says everyone may walk in and enjoy the gardens.', '💂 “Welcome! Please walk on the paths.”'],
      clubhouse: ['🎾 Jasmine Club', 'Tennis courts, a big blue pool and the best mango smoothies in town. Members wave at you from the sunbeds.', '🏊 Splash! Somebody did a cannonball.'],
      convention: ['🎪 Lahore Convention Centre', 'Big meetings, summits, book fairs and science shows happen under this wavy white roof. Banana News loves it here!', '📸 Cameras everywhere on summit days.'],
      museum: ['🏛️ Lahore Museum', 'Treasures from long ago, and the giant old green cannon outside. The doors open in a later update: a treasure hunt inside!', '🔜 Coming soon'],
    }[p.id] || [p.name, '', ''];
    const st = lahoreSave();
    const first = !st.stamps.includes(p.id);
    if (first) { st.stamps.push(p.id); Save.write(); }
    if (p.quiet) Music.setMood('night');
    const node = el(`<div class="screen overlay"><div class="panel look-panel ${p.quiet ? 'quiet' : ''}"><h2>${info[0]}</h2><p>${esc(info[1])}</p><p class="muted">${esc(info[2])}</p>
      ${first ? `<p class="stamp-new">📮 New passport stamp: <b>${esc(p.name)}</b>!</p>` : ''}<div class="row"><button class="btn green" data-ok>👍 OK</button></div></div></div>`);
    if (first) Audio.sfx('chime');
    node.querySelector('[data-ok]').onclick = () => UI.close(node);
    UI.overlay(node);
  }

  // every rickshaw stop: the popular ones, then every place on the map (dropped at its door)
  rideList() {
    const T = this.town.T;
    const main = (T.rides || []).filter(r => r.id !== 'ayesha' || Quests.done('lahore')).map(r => ({ ...r, main: true }));
    const all = this.town.places.filter(p => p.door && p.kind !== 'isle' && p.kind !== 'ferry' && (p.id !== 'ayesha' || Quests.done('lahore')) && !main.some(r => r.id === p.id))
      .map(p => ({ id: p.id, name: p.name, icon: p.icon || '📍', x: p.door.x, y: p.door.y + 50, ox: p.door.x, oy: p.door.y + 34 }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return [...main, ...all];
  }
  // 🛺 call a rickshaw: pick where to go, pay a small fare (free in Little mode), off you go
  openRide() {
    if (this.me.ride || this.blocked) return;
    Audio.sfx('boop');
    const T = this.town.T, little = AgeMode.id === 'little';
    const st = lahoreSave();
    const knows = !!Save.data.mine.phrases?.ur?.kitnay;
    const official = isMayor();
    const fare = r => little || st.freeRides || official ? 0 : Math.max(5, Math.min(15, 5 + Math.round(Math.hypot(r.x - this.me.x, r.y - this.me.y) / 500))) - (this.haggled ? 3 : 0);
    const rides = this.rideList();
    const btn = r => `<button class="btn ride-go" data-r="${r.id}" data-n="${esc(r.name.toLowerCase())}">${r.icon} ${esc(r.name)}<small>${little || fare(r) <= 0 ? 'free' : `🪙 ${fare(r)}`}</small></button>`;
    const draw = () => `<div class="panel has-close ride-panel"><button class="close-x" aria-label="Close">✕</button>
      ${official ? `<h2>🚘 Your official car</h2><p class="muted">Your driver opens the door: “Where to, Mayor?” Your guards follow in the police escort car. 🚓</p>` : `<h2>🛺 Where to?</h2><p class="muted">The driver smiles: “Kahan jana hai?” (Where to?) Every place in ${esc(this.M.name)} is on the list.</p>`}
      <input class="ride-find" type="search" placeholder="🔎 Find a place…" aria-label="Find a place">
      <h3 class="ride-h">⭐ Popular stops</h3><div class="ride-list">${rides.filter(r => r.main).map(btn).join('')}</div>
      <h3 class="ride-h">🗺️ Every place, A to Z</h3><div class="ride-list">${rides.filter(r => !r.main).map(btn).join('')}</div>
      ${little || official ? '' : `<div class="row"><button class="btn small ghost" data-a="haggle" ${this.haggled ? 'disabled' : ''}>🗣️ “Kitnay ka hai?” (How much?)</button></div>`}
      ${st.rides ? `<p class="muted">Rides so far: ${st.rides}</p>` : ''}</div>`;
    const node = el(`<div class="screen overlay">${draw()}</div>`);
    node.addEventListener('input', e => {
      if (!e.target.matches('.ride-find')) return;
      const q = e.target.value.trim().toLowerCase();
      node.querySelectorAll('.ride-go').forEach(b => { b.style.display = !q || b.dataset.n.includes(q) ? '' : 'none'; });
    });
    node.addEventListener('click', e => {
      if (e.target.closest('.close-x')) return UI.close(node);
      const a = e.target.closest('[data-a]')?.dataset.a, rid = e.target.closest('[data-r]')?.dataset.r;
      if (a === 'haggle') {
        this.haggled = true; learnPhrase('ur', 'kitnay', { quiet: knows });
        Voice.say('Kitnay ka hai?', Save.data.hero.voice || { pitch: 1.2, speed: 1, flavour: 'bubbly' });
        toast(knows ? '🛺 “For you, friend, a special price!” (3 coins off)' : '🛺 The driver laughs: “Your Urdu is good! 3 coins off!”', 'good');
        node.innerHTML = draw(); return;
      }
      if (!rid) return;
      const r = rides.find(o => o.id === rid), cost = fare(r);
      if (cost > 0 && !Economy.spend(cost)) { Audio.sfx('oops'); toast(`🪙 You need ${cost} coins for the ride. Play a game to earn some!`); return; }
      UI.close(node);
      this.haggled = false;
      this.startRide(r, cost, official);
    });
    UI.overlay(node);
  }
  startRide(r, cost, official = isMayor()) {
    const st = lahoreSave();
    st.rides = (st.rides || 0) + 1; Save.write(); this.refreshCoins();
    this.host.send({ type: 'ride', player: 'me', id: r.id, x: r.x, y: r.y, ox: r.ox, oy: r.oy });
    this.rideColor = ['#3FAE5A', '#FFD84D'][st.rides % 2];
    this.rideKind = official ? 'official' : 'rickshaw';
    if (official) { toast(`🚘 Off to ${r.name}, Mayor! 🚓 The escort follows.`); Voice.say('Right away, Mayor!', { pitch: 0.8, speed: 1, flavour: 'deep' }); Audio.tone(880, 0.2, { type: 'square', vol: 0.04 }); Audio.tone(660, 0.2, { type: 'square', vol: 0.04, delay: 0.22 }); }
    else { toast(`🛺 Chalo! Off to ${r.name}${cost > 0 ? ` (🪙 ${cost})` : ''}`); Voice.say('Chalo chalo!', { pitch: 0.85, speed: 1.1, flavour: 'deep' }); }
  }
  // 🚘 one tap from the mission tracker: the car (or a rickshaw) takes you to your next task
  rideToTask() {
    if (this.me.ride || this.blocked) return;
    const tg = careerTarget(); const id = tg?.place; if (!id) return;
    const p = this.town.placeById[id]; if (!p?.door) return;
    if (Math.hypot(p.door.x - this.me.x, p.door.y - this.me.y) < 260) { toast('📍 You’re already here!'); return; }
    const r = this.rideList().find(o => o.id === id) || { id, name: p.name, icon: p.icon || '📍', x: p.door.x, y: p.door.y + 50, ox: p.door.x, oy: p.door.y + 34 };
    const official = isMayor(), cost = official || AgeMode.id === 'little' || lahoreSave().freeRides ? 0 : 10;
    if (cost > 0 && !Economy.spend(cost)) { Audio.sfx('oops'); toast(`🪙 You need ${cost} coins for a rickshaw. Or follow the dotted line on foot!`); return; }
    Audio.sfx('boop'); this.startRide(r, cost, official); this.renderTracker();
  }
  onRideEnd(ev) {
    Audio.sfx('pop'); Platform.haptic('light');
    const r = this.rideList().find(o => o.id === ev.id);
    if (this.rideKind === 'official') {
      toast(`🚘 “We’re here, Mayor!” ${r ? `${r.icon} ${r.name}` : ''} The guards step out and salute ✋`, 'good');
      Voice.say('We are here, Mayor!', { pitch: 0.8, speed: 1, flavour: 'deep' });
      // the guards climb out of the escort car behind you
      const e = this.escortAt; if (e) for (const g of Object.values(this.guardPos || {})) { g.x = e.x + (Math.random() - 0.5) * 40; g.y = e.y + 10; }
      this.salute = 2.5;
    } else {
      toast(`🛺 “Chalo! We’re here!” ${r ? `${r.icon} ${r.name}` : ''}`, 'good');
      Voice.say('Chalo! Pohanch gaye!', { pitch: 0.85, speed: 1.05, flavour: 'deep' });
    }
    this.rideKind = null; this.renderTracker();
    Quests.event({ type: 'ride', id: ev.id });
    this.saveState();
  }

  // ---------- each frame ----------
  update(dt) {
    super.update(dt);
    if (!this.world) return;
    const overlay = !!document.querySelector('#screens .overlay:not(.closing)') || Dialogue.active || this.busy;
    this.blocked = overlay;
    // input → commands
    const d = Input.dir;
    let dx = (d.right ? 1 : 0) - (d.left ? 1 : 0) + this.joy.dx, dy = (d.down ? 1 : 0) - (d.up ? 1 : 0) + this.joy.dy;
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    if (overlay || this.me.ride) { dx = 0; dy = 0; }
    if (Math.abs(dx - this.sent.dx) > 0.05 || Math.abs(dy - this.sent.dy) > 0.05 || ((dx === 0 && dy === 0) !== (this.sent.dx === 0 && this.sent.dy === 0))) {
      this.host.send({ type: 'move', player: 'me', dx, dy }); this.sent = { dx, dy };
      if (dx || dy) this.pendingUse = null;
    }
    if (!overlay && Dialogue.justClosed) { this.wantUse = false; Input.taps.length = 0; }   // the tap/key that closed a chat must not start it again
    if (!overlay) {
      Input.consume('jump'); Input.consume('eat');
      if (this.wantUse) { if (this.me.ride) this.host.send({ type: 'rideSkip', player: 'me' }); else this.use(); }
      if (!this.me.ride) for (const tp of Input.taps) this.tapAt(tp);
    }
    this.wantUse = false;
    if (!this.paused) this.host.update(FAST ? dt * 3 : dt);
    this.weather.update(this.paused ? 0 : dt, this.game.view.w, this.game.view.h, gfx());
    const down = this.watch.feed(dt * 1000); if (down) toast(`🎨 Graphics set to ${GFX_LABEL[down]} so walking stays smooth. Change it in ⚙️ Settings.`);
    // walked up to something you tapped: use it
    if (this.pendingUse) {
      const near = this.world.nearby('me');
      if (near && near.id === this.pendingUse) { this.pendingUse = null; if (near.kind === 'npc' && !this.blocked) this.host.send({ type: 'interact', player: 'me' }); else this.use(); }   // you tapped that person: talk to them
      else if (!this.me.path && !this.me.moving) this.pendingUse = null;
    }
    this.updateHud(dt);
    this.updateSound(dt);
    this.updateLife(dt);
    this.updateGuards(dt);
    this.press?.update(dt);
    // 🐾 walking together helps your pet grow (only on foot, not in a car or rickshaw)
    if (!this.me.ride && this.me.x != null) {
      if (this.lastStep) { const d = Math.hypot(this.me.x - this.lastStep.x, this.me.y - this.lastStep.y); if (d > 0 && d < 200) this.walkSum = (this.walkSum || 0) + d; }
      this.lastStep = { x: this.me.x, y: this.me.y };
      if (this.walkSum > 300) { Pets.walked(this.walkSum); this.walkSum = 0; }
    } else this.lastStep = null;
    if (this.kittens.length && !this.me.ride && ((this.kitT = (this.kitT || 0) - dt) <= 0)) { this.kitT = 0.3; checkKittens(this.kittens, this.me); }
  }

  // where a speaker's head is on screen (CSS px), for speech bubbles
  speakerAt(who) {
    if (!this.world || this.exited) return null;
    let n = who === 'hero' || who === 'me' ? this.me : this.world.npcs.find(o => o.id === who && !o.inside);
    if (!n && this.doorTalk?.id === who) n = this.doorTalk;   // answering the door
    if (!n) return null;
    const { w, h, scale } = this.game.view;
    const x = (n.x - this.cam.x + w / 2) * scale, y = (n.y - 62 - this.cam.y + h / 2) * scale;
    if (x < 0 || y < 0 || x > w * scale || y > h * scale) return null;
    return { x, y };
  }

  tapAt(tp) {
    const { w, h } = this.game.view;
    const x = this.cam.x - w / 2 + tp.x, y = this.cam.y - h / 2 + tp.y;
    // tapped the Banana News crew? give them an interview
    if (this.press?.tap(x, y)) return;
    // tapped one of your team? ask them what to do
    for (const [id, g] of Object.entries(this.guardPos || {})) if (Math.hypot(g.x - x, g.y - 34 - y) < 32) { Audio.sfx('boop'); this.teamTap(id); return; }
    // tapped a person or a door? walk there and use it
    let best = null, bd = 70;
    for (const n of this.world.npcs) if (!n.inside) { const dd = Math.hypot(n.x - x, n.y - 30 - y); if (dd < bd) { bd = dd; best = { id: n.id, x: n.x, y: n.y + 20 }; } }
    for (const p of this.town.places) { const b = p.box; if (x > b.x && x < b.x + b.w && y > b.y - 60 && y < p.by + 40) best = { id: p.id, x: p.door.x, y: p.door.y + 10 }; }
    this.host.send({ type: 'walkTo', player: 'me', x: best ? best.x : x, y: best ? best.y : y });
    this.pendingUse = best?.id || null;
    this.tapMark = { x, y, t: 0.6 };
  }

  updateHud(dt) {
    if (!this.hud) return;
    this.hudT = (this.hudT || 0) - dt;
    const near = this.blocked ? null : this.world.nearby('me');
    const btn = this.hud.querySelector('.act-btn');
    let txt = '';
    if (this.me.ride) txt = '⏩ Hurry, please!';
    else if (near?.kind === 'door') { const p = this.town.placeById[near.id]; txt = `${p.icon} ${{ isle: 'Go', ferry: 'Go', look: 'Visit', stand: 'Ride', food: 'Eat', shop: 'Shop', metro: '🚇 Ride' }[p.kind] || 'Enter'}: ${p.name}`; }
    else if (near?.kind === 'npc') {
      // 👥 in a crowd: one button opens a list of everyone close by, so you can pick who to talk to
      this.crowd = this.world.npcs.filter(n => !n.inside && Math.hypot(n.x - this.me.x, n.y - this.me.y) < 120).map(n => n.id);
      txt = this.crowd.length >= 2 ? `💬 Talk… (${this.crowd.length} people here)` : `💬 Talk to ${this.M.people.find(o => o.id === near.id).name}`;
    }
    else if (near?.kind === 'item') txt = near.id === 'kitten' ? '🐱 Rescue the kitten!' : near.id === 'kite' ? '🪁 Catch the kite!' : '✋ Pick it up';
    // 🚪 standing at a house door with someone at home: knock and they come to the door
    this.knock = null; if (near?.kind !== 'npc') this.crowd = null;
    if (!txt && !this.blocked && !this.me.ride) {
      const hs = this.town.houses.find(h => h.door && Math.hypot(h.door.x - this.me.x, h.door.y - this.me.y) < 70);
      const who = hs && this.world.npcs.find(n => n.inside && n.home === hs.id);
      const def = who && this.M.people.find(o => o.id === who.id);
      if (def) { this.knock = who.id; txt = `🚪 Knock: ${def.name}`; }
    }
    if (btn.dataset.txt !== txt) { btn.dataset.txt = txt; btn.textContent = txt; btn.classList.toggle('hidden', !txt); }
    if (this.hudT <= 0) {
      this.hudT = 0.5;
      const dl = daylight(this.world.clock);
      const wk = this.weather.kind; this.hud.querySelector('.town-clock').textContent = `${wk !== 'clear' ? WX_ICON[wk] : dl > 0.5 ? '☀️' : '🌙'} ${clockLabel(this.world.clock)}`; this.hud.querySelector('.town-clock').title = WX_NAME[wk];
      this.refreshCoins();
      const v = this.hud.querySelector('.town-visa'), tr = WorldApp.trip();
      if (v && tr) v.textContent = `📍 ${this.M.name} ${this.M.flag || ''} · 🛂 ${FREE_VISA ? 'Stay as long as you like' : timeLeft(tr.visa)}`;
    }
  }

  updateSound(dt) {
    const T = this.town.T, p = this.me, dl = daylight(this.world.clock);
    const crowd = this.world.npcs.filter(n => !n.inside && Math.hypot(n.x - p.x, n.y - p.y) < 380).length;
    if (T.shape === 'rect') {
      const near = (x, y, r) => Math.max(0, 1 - Math.hypot(p.x - x, p.y - y) / r);
      const cars = this.world.cars.reduce((a, c) => a + near(c.x, c.y, 500), 0);
      const mosque = near(770, 600, 520);
      Ambience.set({ sea: Math.max(0, Math.min(0.5, (520 - p.y) / 500)), fountain: 0, crowd: Math.min(1, crowd / 5 + near(2370, 1420, 600) * 0.6 + near(1400, 760, 400) * 0.5) * (1 - mosque * 0.8), birds: dl * 0.7, night: 1 - dl, traffic: Math.min(1, cars * 0.6 + (p.ride ? 0.8 : 0)) * (1 - mosque * 0.8), sizzle: near(1400, 740, 380) });
      Music.setMood(dl < 0.35 || mosque > 0.15 ? 'night' : 'day');
    } else {
      const L = T.land, k = Math.hypot((p.x - L.cx) / L.rx, (p.y - L.cy) / L.ry), P = T.plaza;
      Ambience.set({ sea: Math.max(0, Math.min(1, (k - 0.6) / 0.35)), fountain: Math.max(0, 1 - Math.hypot(p.x - P.x, p.y - P.y) / 420), crowd: Math.min(1, crowd / 5), birds: dl * 0.8, night: 1 - dl, traffic: 0, sizzle: 0 });
      Music.setMood(dl < 0.35 ? 'night' : 'day');
    }
    Ambience.set({ rain: this.weather.rain });
    Ambience.update(dt);
  }

  // ✨ little life: steam, smoke, dust, and pigeons that flutter up when you come close
  // 💬 now and then a guard or the secretary says something useful (a bubble over their head)
  // 🛡️ the team really walks: each one heads for their own spot around you and walks there at
  // walking pace. The secretary stays at your elbow; the guards keep a calm ring a few steps away
  // (ahead and behind, left and right), so they protect you without crowding you.
  teamIds() { return [...(this.M.city ? walking() : []), ...(this.M.city && hasSecretary() && !guardSave().secAway ? ['saima'] : [])]; }
  moveTeam(dt) {
    const me = this.me, ids = this.me.ride ? [] : this.teamIds(), old = this.guardPos || {}, next = {};
    if (me.moving) this.teamFace = me.facing || 1;
    const f = this.teamFace || 1, guards = ids.filter(id => id !== 'saima');
    // slots: [ahead/behind along your walking direction, sideways]
    const SLOTS = [[110, -70], [110, 70], [-120, -70], [-120, 70]];
    const blk = this.press?.blockAt();
    ids.forEach(id => {
      const sec = id === 'saima', k = guards.indexOf(id), sl = sec ? [-30, 46] : SLOTS[k % 4];
      let tx = me.x + sl[0] * f, ty = me.y + sl[1] * 0.55 + (sec ? 6 : 0);
      // 📸 Banana News is coming: the two nearest guards step in between the crew and you
      if (blk && !sec && k < 2) { const bx = blk.x - me.x, by = blk.y - me.y, bl = Math.hypot(bx, by) || 1, r = Math.min(110, bl * 0.55); tx = me.x + bx / bl * r - by / bl * (k ? 28 : -28); ty = me.y + by / bl * r + bx / bl * (k ? 28 : -28); }
      const g = old[id] || { x: me.x - 140 * f + (k * 30), y: me.y + 30, moving: false, facing: f };
      const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy);
      const sp = (d > 260 || (blk && k < 2) ? 420 : 175) * dt;            // jog to catch up (or to block the press), else walk
      if (d > 10) { const st = Math.min(d, sp); g.x += dx / d * st; g.y += dy / d * st; g.moving = true; if (Math.abs(dx) > 3) g.facing = dx > 0 ? 1 : -1; }
      else { g.moving = false; g.facing = me.x >= g.x ? 1 : -1; }
      if (d > 900) { g.x = tx; g.y = ty; }             // after a ride or a door: just be there
      next[id] = g;
    });
    this.guardPos = next;
  }
  // tapped one of the team: let them go, call them back, or ask the secretary
  teamTap(id) {
    const def = id === 'saima' ? SECRETARY : TEAM[id];
    const sec = id === 'saima';
    const node = el(`<div class="screen overlay"><div class="panel has-close center guard-pick"><button class="close-x" aria-label="Close">✕</button>
      <h3>${sec ? '📋' : '🛡️'} ${esc(def.name)}</h3><p class="muted">${sec ? 'Your secretary walks with you and keeps you on time.' : 'Your security guard keeps a few steps away and watches the crowd.'}</p>
      <div class="col">${sec ? '<button class="btn" data-k="advice">💡 Any advice?</button><button class="btn ghost" data-k="away">🏛️ Take a break at the office</button>'
        : '<button class="btn" data-k="talk">💬 Status report</button><button class="btn ghost" data-k="away">🏠 Let go: back to base</button>'}
      <button class="btn small ghost" data-k="team">🛡️ Whole team…</button></div></div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      UI.close(node); const k = b.dataset.k;
      if (k === 'advice' || k === 'talk') this.guardSay = { id, text: adviceFor(id), t: 6 };
      if (k === 'away' && sec) { guardSave().secAway = true; Save.write(); toast('📋 Saima: “I’ll be at the office, Mayor. Call me from the 🛡️ button!”'); }
      if (k === 'away' && !sec) { const r = sendBack(id); if (r.ok) toast(`🏠 ${def.name} goes back to base.`); else { Audio.sfx('oops'); toast(`⚠️ ${def.name}: “Too risky, boss! At least half of us must stay with you.”`); } }
      if (k === 'team') openGuards({ backup: this.backup, onBackup: kk => kk === 'call' ? this.callBackup() : this.backupMenu() });
    });
    UI.overlay(node);
  }
  updateGuards(dt) {
    if (this.salute > 0) this.salute -= dt;
    this.moveTeam(dt);
    if (this.guardSay && (this.guardSay.t -= dt) <= 0) this.guardSay = null;
    this.guardT = (this.guardT ?? 12) - dt;
    if (this.guardT <= 0 && !this.blocked) {
      this.guardT = 16 + Math.random() * 14;
      const ids = Object.keys(this.guardPos || {});
      if (ids.length) { const id = ids[Math.floor(Math.random() * ids.length)]; this.guardSay = { id, text: adviceFor(id), t: 5 }; }
    }
    const B = this.backup; if (!B) return;
    B.t += dt;
    if (B.stage === 'arrive') { const k = Math.min(1, B.t / 1.6); B.cx = B.fx + (B.tx - B.fx) * k; B.cy = B.fy + (B.ty - B.fy) * k; if (k >= 1) { B.stage = 'out'; B.t = 0; Audio.sfx('open'); } }
    else if (B.stage === 'out' && B.t > 0.6) { B.stage = 'ask'; this.backupMenu(); }
    else if (B.mode === 'help' && B.t > 18) { helpReward(); toast('🤝 The officers helped 3 people across the road and found a lost cat! 💛 Lahore love +3', 'good'); this.backupLeave(); }
    else if (B.stage === 'leave') { B.cx += 260 * dt; if (B.t > 2.5) this.backup = null; }
  }
  callBackup() {
    if (this.backup) return this.backupMenu();
    const ang = Math.random() * Math.PI * 2;
    this.backup = { stage: 'arrive', t: 0, fx: this.me.x + Math.cos(ang) * 420, fy: this.me.y + Math.sin(ang) * 260, tx: this.me.x + 90, ty: this.me.y + 50, mode: null };
    Object.assign(this.backup, { cx: this.backup.fx, cy: this.backup.fy });
    Audio.tone(880, 0.25, { type: 'square', vol: 0.05 }); Audio.tone(660, 0.25, { type: 'square', vol: 0.05, delay: 0.25 }); Audio.tone(880, 0.25, { type: 'square', vol: 0.05, delay: 0.5 });
    toast('🚓 Police backup is on the way!');
  }
  backupMenu() {
    const B = this.backup; if (!B) return;
    const mayor = (Save.data.games?.careers?.careers?.mayor?.rank || 0) >= 1;
    B.say = mayor ? 'Salute, Mayor! 🫡 What are your orders?' : 'Officers reporting! How can we help?'; B.sayT = 4;
    backupOrders(o => {
      if (o === 'leave') return this.backupLeave();
      B.mode = o; B.stage = 'on'; B.t = 0; B.sx = this.me.x; B.sy = this.me.y;
      B.say = { secure: 'Area secured! Nobody gets past us. 🛡️', follow: 'Right behind you!', help: 'On it! We’ll help people nearby.' }[o]; B.sayT = 4;
      if (o === 'help') B.hx = this.me.x + 260;
    });
  }
  backupLeave() { const B = this.backup; if (!B) return; B.stage = 'leave'; B.mode = null; B.t = 0; B.say = 'Stay safe! 👋'; B.sayT = 2.5; }
  drawBackup(ctx, list, t) {
    const B = this.backup, me = this.me;
    if (B.sayT > 0) B.sayT -= 1 / 60;
    list.push([B.cy, () => drawPoliceCar(ctx, B.cx, B.cy, t)]);
    if (B.stage === 'arrive' || B.stage === 'leave') return;
    let pts;
    if (B.mode === 'secure') pts = [[B.sx - 50, B.sy + 20], [B.sx + 50, B.sy + 20]];
    else if (B.mode === 'follow') { const tp = this.trail[0] || me; pts = [[tp.x - 60, tp.y - 10], [tp.x + 60, tp.y - 10]]; }
    else if (B.mode === 'help') { const k = Math.min(1, B.t / 4); pts = [[B.cx - 30 + (B.hx - B.cx) * k, B.cy + 30], [B.cx + 30 + (B.hx - B.cx) * k, B.cy + 50]]; }
    else pts = [[B.cx - 30, B.cy + 30], [B.cx + 30, B.cy + 30]];
    pts.forEach(([x, y], i) => list.push([y, () => {
      drawCharacter(ctx, OFFICER(i ? '#8D5524' : '#F1C27D'), { x, y, scale: 0.72, t: t + i, anim: B.mode === 'help' || B.mode === 'follow' ? 'walk' : 'idle', facing: me.x >= x ? 1 : -1, cos: { hat: null, neck: 'policeBadge' } });
      if (i === 0 && B.say && B.sayT > 0) worldBubble(ctx, x, y - 70, B.say);
    }]));
  }

  updateLife(dt) {
    const fx = this.fx, t = this.t, P = this.town.placeById;
    if (this.M.art === 'lahore') {
      const near = (x, y) => Math.abs(x - this.cam.x) < 900 && Math.abs(y - this.cam.y) < 600;
      if (P.dhaba && near(P.dhaba.cx, P.dhaba.by) && Math.random() < dt * 8) fx.add({ x: P.dhaba.cx - 95 + Math.random() * 8, y: P.dhaba.by - 66, vx: (Math.random() - 0.5) * 8, vy: -26, life: 2.2, size: 7, grow: 10, color: '255,255,255', a: 0.5 });
      if (P.food && near(P.food.cx, P.food.by)) {
        if (Math.random() < dt * 10) fx.add({ x: P.food.cx - 162 + Math.random() * 30, y: P.food.by - 34, vx: (Math.random() - 0.5) * 10, vy: -30, life: 2.4, size: 8, grow: 14, color: '120,120,120', a: 0.35 });
        if (Math.random() < dt * 6) fx.add({ x: P.food.cx + 150, y: P.food.by - 50, vx: (Math.random() - 0.5) * 30, vy: -60, life: 0.8, size: 2, grow: 0, color: '255,170,60', a: 0.9, glow: true });
      }
      for (const c of this.world.cars) if (!c.stop && near(c.x, c.y) && Math.random() < dt * 4) fx.add({ x: c.x - Math.cos(c.dir || 0) * 36, y: c.y - 4, vx: -Math.cos(c.dir || 0) * 12, vy: -6, life: 0.9, size: 5, grow: 8, color: '200,180,140', a: 0.3 });
      if (this.me.ride && Math.random() < dt * 14) fx.add({ x: this.me.x - Math.cos(this.me.ride.dir || 0) * 34, y: this.me.y - 4, vx: -Math.cos(this.me.ride.dir || 0) * 20, vy: -8, life: 0.8, size: 6, grow: 10, color: '200,180,140', a: 0.4 });
    }
    fx.update(dt);
    if (this.peacocks.length) this.updatePeacocks(dt);
    if (this.goat) { const tp = this.trail[Math.max(0, this.trail.length - 14)] || this.me, g = this.goat, dx = tp.x - 44 - g.x, dy = tp.y + 6 - g.y, d = Math.hypot(dx, dy); if (d > 20) { const k = Math.min(1, dt * 4); g.x += dx * k; g.y += dy * k; g.f = dx > 0 ? 1 : -1; g.walk = true; } else g.walk = false; }
    for (const b of this.pigeons) {
      const d = Math.hypot(b.x - this.me.x, b.y - this.me.y);
      if (b.z <= 0 && d < 90 && b.wait <= 0) { b.vz = 160 + Math.random() * 80; b.vx = (b.x - this.me.x) / (d || 1) * 120 + (Math.random() - 0.5) * 60; b.vy = (Math.random() - 0.5) * 60; b.wait = 3 + Math.random() * 3; if (b.lead) Audio.sfx('whoosh'); }
      if (b.z > 0 || b.vz > 0) {
        b.vz -= 120 * dt; b.z = Math.max(0, b.z + b.vz * dt); b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.vx) b.f = b.vx > 0 ? 1 : -1;
        if (b.z <= 0) { b.vz = 0; b.vx = 0; b.vy = 0; }
        // drift back home after a fright
        if (b.z <= 0) { b.x += (b.hx - b.x) * 0.02; b.y += (b.hy - b.y) * 0.02; }
      } else { b.wait -= dt; if (Math.random() < dt * 0.4) { b.x += (Math.random() - 0.5) * 14; b.f = Math.random() < 0.5 ? 1 : -1; } b.x += (b.hx - b.x) * dt * 0.2; b.y += (b.hy - b.y) * dt * 0.2; }
    }
  }
  drawGold(ctx, it, t) {
    const b = Math.sin(t * 3 + it.x) * 3, s = 1 + Math.sin(t * 5 + it.y) * 0.08;
    ctx.fillStyle = 'rgba(40,20,0,.15)'; ell(ctx, it.x, it.y + 2, 12, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,80,.35)'; ell(ctx, it.x, it.y - 16 + b, 18 * s, 18 * s); ctx.fill();
    ctx.save(); ctx.translate(it.x, it.y - 16 + b); ctx.rotate(-0.4); ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = '#B8860B'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-11, -4); ctx.quadraticCurveTo(0, 12, 12, -6); ctx.quadraticCurveTo(0, 4, -11, -4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF6C0'; if (Math.sin(t * 4 + it.x) > 0.7) { ell(ctx, 8, -10, 2.5, 2.5); ctx.fill(); }
    ctx.restore();
  }
  makePigeons() {
    if (this.M.art !== 'lahore') return [];
    const out = [], spots = [[this.town.T.plaza.x, this.town.T.plaza.y, 16], [770, 740, 10], [3300, 1430, 8]];
    let k = 1;
    for (const [x, y, n] of spots) for (let i = 0; i < n; i++) { const r = () => { k = (k * 9301 + 49297) % 233280; return k / 233280; }; const hx = x + (r() - 0.5) * 220, hy = y + (r() - 0.5) * 120; out.push({ x: hx, y: hy, hx, hy, z: 0, vz: 0, vx: 0, vy: 0, f: r() < 0.5 ? 1 : -1, p: r() * 10, wait: 0, lead: i === 0 }); }
    return out;
  }

  // ---------- drawing ----------
  smooth(id, x, y, dt) {
    let v = this.view.get(id);
    if (!v) { v = { x, y }; this.view.set(id, v); }
    const k = Math.min(1, dt * 18);
    if (Math.hypot(x - v.x, y - v.y) > 200) { v.x = x; v.y = y; } else { v.x += (x - v.x) * k; v.y += (y - v.y) * k; }
    return v;
  }

  draw(ctx) {
    if (!this.world) return;
    if (this.zoom === 1) return this.drawScene(ctx);
    const { w, h } = this.game.view;
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(this.zoom, this.zoom); ctx.translate(-w / 2, -h / 2);
    this.drawScene(ctx); ctx.restore();
  }
  drawScene(ctx) {
    const { w, h } = this.game.view, t = this.t, T = this.town.T, dt = 1 / 60, A = this.art;
    const me = this.smooth('me', this.me.x, this.me.y, dt);
    // camera
    this.cam.x += (me.x - this.cam.x) * 0.12; this.cam.y += (me.y - 40 - this.cam.y) * 0.12;
    this.cam.x = Math.max(w / 2, Math.min(T.W - w / 2, this.cam.x)); this.cam.y = Math.max(h / 2, Math.min(T.H - h / 2, this.cam.y));
    const ox = Math.round(w / 2 - this.cam.x), oy = Math.round(h / 2 - this.cam.y);
    const vx0 = this.cam.x - w / 2, vy0 = this.cam.y - h / 2;
    ctx.fillStyle = T.shape === 'rect' ? '#E6D3A8' : '#4FB6EC'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(ox, oy);
    // ground chunks around the camera
    const S = T.chunk, c0 = Math.max(0, Math.floor(vx0 / S)), c1 = Math.min(this.town.ccols - 1, Math.floor((vx0 + w) / S));
    const r0 = Math.max(0, Math.floor(vy0 / S)), r1 = Math.min(this.town.crows - 1, Math.floor((vy0 + h) / S));
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) ctx.drawImage(this.ground.get(cx + cy * this.town.ccols), cx * S, cy * S, S, S);
    if (T.river && vy0 < 300) this.drawRiver(ctx, t, vx0, w);
    const lv = gfx();
    this.weather.drawGround(ctx, vx0, vy0, w, h, t, lv);
    if (lv !== 'low') this.drawShadows(ctx, vx0, vy0, w, h, me, lv);
    this.drawGps(ctx, dt);
    if (this.tapMark && (this.tapMark.t -= dt) > 0) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ell(ctx, this.tapMark.x, this.tapMark.y, 18 * (1.4 - this.tapMark.t), 8 * (1.4 - this.tapMark.t)); ctx.stroke(); }
    // everything that stands up, back to front
    const inView = (x, y, m = 260) => x > vx0 - m && x < vx0 + w + m && y > vy0 - 60 && y < vy0 + h + m + 120;
    const night = daylight(this.world.clock) < 0.4;
    const list = [];
    for (const p of this.town.places) if (inView(p.cx, p.by, Math.max(300, p.w * 0.6 + 60))) list.push([p.by, () => A.drawPlace(ctx, p, t, this.town)]);
    for (const hs of this.town.houses) if (inView(hs.cx, hs.by)) list.push([hs.by, () => A.drawHouse(ctx, hs, t, night)]);
    for (const tr of this.town.trees) if (inView(tr.x, tr.y)) list.push([tr.y, () => A.drawTree(ctx, tr, t)]);
    for (const l of this.town.lamps) if (inView(l.x, l.y)) list.push([l.y, () => A.drawLamp(ctx, l, t, night)]);
    if (this.town.stalls) for (const s of this.town.stalls) if (inView(s.cx, s.by)) list.push([s.by, () => A.drawStall(ctx, s, t)]);
    for (const wp of this.walls) {
      if (wp.g) { const gx = wp.g.x; if (inView(gx, wp.y, 300)) list.push([wp.y, () => A.drawGatePiece(ctx, wp, t)]); }
      else if (wp.x + wp.w > vx0 - 40 && wp.x < vx0 + w + 40 && wp.y > vy0 - 40 && wp.y - 120 < vy0 + h) list.push([wp.y, () => A.drawWallPiece(ctx, wp)]);
    }
    for (const fp of this.fences) {
      if (fp.fgate) { const g = fp.fgate; if (!inView(g.x, g.y, 300)) continue;
        const near = [this.me, ...this.world.cars].some(c => Math.hypot(c.x - g.x, c.y - g.y) < 230);
        const o = this.gateOpen[g.id] = (this.gateOpen[g.id] || 0) + ((near ? 1 : 0) - (this.gateOpen[g.id] || 0)) * 0.08;
        list.push([fp.y, () => drawFencePiece(ctx, fp, t, o)]); }
      else if (fp.x + fp.w > vx0 - 40 && fp.x < vx0 + w + 40 && fp.y > vy0 - 40 && fp.y - 80 < vy0 + h) list.push([fp.y, () => drawFencePiece(ctx, fp, t)]);
    }
    if (this.press) this.press.draw(ctx, list, t, inView);
    for (const k of this.kittens) if (inView(k.x, k.y)) list.push([k.y + 1, () => drawKitten(ctx, k, t)]);
    if (T.plaza.fountain && inView(T.plaza.x, T.plaza.y)) list.push([T.plaza.y, () => BananaArt.drawFountain(ctx, T.plaza, t)]);
    for (const it of this.world.items) if (!it.taken && this.world.itemOut(it)) {
      if (it.item === 'kitten') list.push([this.town.placeById.story.by + 1, () => this.drawKitten(ctx, t)]);
      else if (it.gold) { if (inView(it.x, it.y)) list.push([it.y, () => this.drawGold(ctx, it, t)]); }
      else if (inView(it.x, it.y)) list.push([it.y, () => BananaArt.drawItem(ctx, it, t)]);
    }
    for (const c of this.world.cars) if (inView(c.x, c.y)) list.push([c.y, () => A.drawCar(ctx, c, t)]);
    for (const b of this.pigeons) if (inView(b.x, b.y)) list.push([b.y, () => LahoreArt.drawPigeon(ctx, b, t)]);
    for (const b of this.peacocks) if (inView(b.x, b.y)) list.push([b.y, () => LahoreArt.drawPeacock(ctx, b, t)]);
    const goat = this.goat || (this.town.placeById.goat && { x: this.town.placeById.goat.door.x + 50, y: this.town.placeById.goat.door.y - 10, f: -1 });
    if (goat && inView(goat.x, goat.y)) list.push([goat.y, () => LahoreArt.drawGoat(ctx, goat, t)]);
    if (T.shalimar && inView(T.shalimar.x + T.shalimar.w / 2, T.shalimar.y + T.shalimar.h / 2, 900)) { const G = T.shalimar, mx = G.x + G.w / 2, th = G.h / 3;
      for (let i = 0; i < 3; i++) for (const dx of [-60, -20, 20, 60]) { const jy = G.y + th * i + th / 2 + 10; list.push([jy, () => LahoreArt.drawJet(ctx, mx + dx, jy, t, i * 4 + dx)]); } }
    for (const n of this.world.npcs) {
      if (n.inside) continue;
      const v = this.smooth(n.id, n.x, n.y, dt);
      if (!inView(v.x, v.y)) continue;
      list.push([v.y, () => this.drawNpc(ctx, n, v, t)]);
    }
    // you and your pet (or you in a rickshaw)
    const s = Save.data;
    this.trail.push({ x: me.x, y: me.y }); if (this.trail.length > 40) this.trail.shift();
    if (this.me.ride) list.push([me.y, () => this.drawRiding(ctx, me, t)]);
    else {
      if (s.pets.active) { const tp = this.trail[0]; const pf = me.x >= tp.x ? 1 : -1; list.push([tp.y - 1, () => drawPet(ctx, s.pets.active, tp.x - 6 * pf, tp.y, t, { facing: pf, scale: 0.62, anim: this.me.moving ? 'walk' : 'idle' })]); }
      // 🛡️ the team: guards in pairs behind you, the secretary at your side, police backup behind them
      for (const [id, g] of Object.entries(this.guardPos || {})) list.push([g.y, () => { drawGuardAt(ctx, id, g.x, g.y, t, g.moving, g.facing); if (this.salute > 0 && id !== 'saima') { ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✋', g.x + 10 * g.facing, g.y - 58); } }]);
      if (this.backup) this.drawBackup(ctx, list, t);
      list.push([me.y, () => { const D = dressed(s.hero, s.cosmetics.equipped); drawCharacter(ctx, D.hero, { x: me.x, y: me.y, scale: 0.8, t, anim: this.me.moving ? 'walk' : 'idle', facing: this.me.facing, cos: D.cos }); if (this.weather.rain > 0.45) drawUmbrella(ctx, me.x, me.y, '#FFD84D', 92); }]);
    }
    list.sort((a, b) => a[0] - b[0]);
    for (const [, f] of list) f();
    if (this.guardSay && this.guardPos?.[this.guardSay.id]) { const g = this.guardPos[this.guardSay.id]; worldBubble(ctx, g.x, g.y - 66, this.guardSay.text); }
    this.fx.draw(ctx, false);
    if (this.M.art === 'lahore') { LahoreArt.drawSkyKites(ctx, t, vx0, vy0, w, h); this.drawStrings(ctx, t, vx0, w, night); }
    // labels on what's close
    const near = this.world.nearby('me');
    for (const p of this.town.places) if (Math.hypot(p.door.x - me.x, p.door.y - me.y) < 330) BananaArt.label(ctx, p.door.x, p.by - (p.tall || p.h) - (p.sign ? 70 : p.id === 'story' ? 200 : p.kind === 'look' ? 110 : 70), `${p.icon} ${p.name}`);
    if (near?.kind === 'door') { ctx.globalAlpha = 0.5 + Math.sin(t * 6) * 0.3; ctx.fillStyle = '#FFE680'; const p = this.town.placeById[near.id]; ell(ctx, p.door.x, p.door.y - 6, 30, 10); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    this.weather.drawScreen(ctx, w, h, t, lv);
    this.drawLight(ctx, w, h, ox, oy, night);
    this.drawEdgeArrow(ctx, w, h, ox, oy, t);
  }

  drawRiver(ctx, t, vx0, w) {
    // shimmering ripples and a little wooden boat on the Ravi
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) { const x = vx0 + ((i * 237 + t * 30) % (w + 200)) - 100, y = 60 + (i * 53) % 150; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10, y - 4 + Math.sin(t * 2 + i) * 2, x + 20, y); ctx.stroke(); }
    const bx = ((t * 18) % 4600) - 250, by = 150 + Math.sin(t) * 3;
    if (bx > vx0 - 100 && bx < vx0 + w + 100) {
      ctx.save(); ctx.translate(bx, by); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      ctx.fillStyle = '#9A6334'; ctx.beginPath(); ctx.moveTo(-50, -12); ctx.quadraticCurveTo(0, 14, 50, -12); ctx.lineTo(40, -4); ctx.lineTo(-40, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD84D'; ctx.fillRect(-20, -26, 30, 14); ctx.strokeRect(-20, -26, 30, 14);
      ctx.beginPath(); ctx.moveTo(30, -10); ctx.lineTo(50, -40); ctx.stroke();
      ctx.restore();
    }
  }

  // strings of little lights over the bazaar and Food Street (they glow at night)
  drawStrings(ctx, t, vx0, w, night) {
    const lines = [[2060, 1080, 2680, 1100], [2060, 1320, 2680, 1300], [2060, 1560, 2680, 1580], [1220, 640, 1580, 650]];
    for (const [x1, y1, x2, y2] of lines) {
      if (x2 < vx0 - 50 || x1 > vx0 + w + 50) continue;
      ctx.strokeStyle = 'rgba(60,40,20,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x1, y1 - 120); ctx.quadraticCurveTo((x1 + x2) / 2, y1 - 80, x2, y2 - 120); ctx.stroke();
      for (let i = 1; i < 20; i++) {
        const k = i / 20, x = x1 + (x2 - x1) * k, y = (1 - k) * (1 - k) * (y1 - 120) + 2 * (1 - k) * k * ((y1 + y2) / 2 - 80) + k * k * (y2 - 120);
        ctx.fillStyle = ['#FF6B6B', '#FFD84D', '#5BC0FF', '#7FE3D3', '#FF8FB1'][i % 5];
        ctx.globalAlpha = night ? 0.7 + Math.sin(t * 3 + i) * 0.3 : 0.9; ell(ctx, x, y + 4, 3.5, 4); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
  }

  drawRiding(ctx, me, t) {
    if (this.rideKind === 'official') return this.drawOfficialRide(ctx, me, t);
    const r = this.me.ride, f = Math.cos(r.dir || 0) >= -0.01 ? 1 : -1;
    ctx.save(); ctx.translate(me.x, me.y); ctx.scale(f, 1);
    ctx.fillStyle = 'rgba(40,20,0,.2)'; ell(ctx, 0, 2, 38, 8); ctx.fill();
    const bob = r.wait > 0 ? 0 : Math.sin(t * 24) * 0.9;
    LahoreArt.rickshaw(ctx, this.rideColor || '#3FAE5A', bob, t, r.wait > 0);
    ctx.restore();
    // you, sitting in the back, peeking out
    const D = dressed(Save.data.hero, Save.data.cosmetics.equipped); drawCharacter(ctx, D.hero, { x: me.x - 8 * f, y: me.y - 16, scale: 0.55, t, anim: 'idle', facing: f, cos: D.cos, shadow: false });
    ctx.save(); ctx.translate(me.x, me.y); ctx.scale(f, 1); ctx.fillStyle = this.rideColor || '#3FAE5A'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-36, -10 + bob); ctx.lineTo(-36, -24 + bob); ctx.lineTo(10, -24 + bob); ctx.lineTo(10, -10 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD84D'; ctx.fillRect(-35, -22 + bob, 44, 4);
    // your own truck art from Sana's workshop, on the back of the rickshaw
    const art = lahoreSave().art; if (art) drawPanel(ctx, art, -46, -44 + bob, 20, 22, t);
    ctx.restore();
  }

  // 🚘 the mayor rides in the back of the black car; the 🚓 escort with the guards follows behind
  drawOfficialRide(ctx, me, t) {
    const r = this.me.ride, f = Math.cos(r.dir || 0) >= -0.01 ? 1 : -1, bob = r.wait > 0 ? 0 : Math.sin(t * 20) * 0.6;
    const k = Math.max(0, this.trail.length - 34), tp = this.trail[k] || me;
    const ex = tp.x - (Math.hypot(tp.x - me.x, tp.y - me.y) < 90 ? 120 * f : 0), ey = tp.y;
    this.escortAt = { x: ex, y: ey };
    const escort = () => { const ef = me.x >= ex ? 1 : -1; ctx.save(); ctx.scale(1, 1); drawPoliceCar(ctx, ex, ey, t); ctx.restore(); const n = Object.keys(this.guardPos || {}).filter(id => id !== 'saima').length || walking().length; ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; for (let i = 0; i < Math.min(2, n); i++) ctx.fillText('🕶️', ex - 12 * ef + i * 18 * ef, ey - 38); };
    if (ey < me.y) escort();
    ctx.save(); ctx.translate(me.x, me.y); ctx.scale(f, 1); drawOfficialCar(ctx, t, bob); ctx.restore();
    // the driver in front, you in the back
    drawCharacter(ctx, DRIVER, { x: me.x + 14 * f, y: me.y - 18 + bob, scale: 0.42, t, anim: 'idle', facing: f, shadow: false });
    const D = dressed(Save.data.hero, Save.data.cosmetics.equipped); drawCharacter(ctx, D.hero, { x: me.x - 16 * f, y: me.y - 18 + bob, scale: 0.44, t, anim: 'idle', facing: f, cos: D.cos, shadow: false });
    if (ey >= me.y) escort();
  }

  drawNpc(ctx, n, v, t) {
    const def = n.def;
    drawCharacter(ctx, def.look, { x: v.x, y: v.y, scale: 0.72, t: t + def.id.length, anim: n.moving ? 'walk' : 'idle', facing: n.facing });
    if (this.weather.rain > 0.45 && def.id.length % 4 !== 0) drawUmbrella(ctx, v.x, v.y, UMBRELLAS[def.id.length % UMBRELLAS.length], 84);
    const want = Quests.tracked(this.mapId)?.step?.npc === n.id;
    const asks = !want && this.M.givers?.[n.id] && !Quests.active(this.M.givers[n.id]) && !Quests.done(this.M.givers[n.id]);
    if (want || asks) { ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(want ? '❗' : '❔', v.x, v.y - 92 + Math.sin(t * 5) * 4); }
    if (Math.hypot(v.x - this.me.x, v.y - this.me.y) < 160 || want) BananaArt.label(ctx, v.x, v.y - (want || asks ? 112 : 84), `${def.face} ${def.name}`, { size: 12 });
    if (n.talkTo) { ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💬', v.x + 24, v.y - 80); }
  }

  drawKitten(ctx, t) {
    const p = this.town.placeById.story, x = p.cx + 58, y = p.by - 148;
    drawCharacter(ctx, KITTEN, { x, y, scale: 0.42, t, facing: -1, anim: 'idle', shadow: false });
    ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🆘', x, y - 46 + Math.sin(t * 6) * 3);
  }

  drawGps(ctx, dt) {
    if (!this.gps || this.me.ride) return;
    const tgt = this.gps === 'quest' ? this.questTarget() : this.gps;
    if (!tgt) return;
    if ((this.gpsT -= dt) <= 0 || !this.gpsPath) { this.gpsT = 0.5; this.gpsPath = findPath(this.town.grid, this.me.x, this.me.y, tgt.x, tgt.y, { maxNodes: 40000 }); }
    this.drawCheckpoint(ctx, tgt);
    if (!this.gpsPath?.length) return;
    // dots along the path
    const pts = [{ x: this.me.x, y: this.me.y }, ...this.gpsPath];
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.strokeStyle = 'rgba(74,59,42,.5)'; ctx.lineWidth = 1.5;
    let carry = (this.t * 40) % 26;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = carry; d < L; d += 26) { ell(ctx, a.x + (b.x - a.x) * d / L, a.y + (b.y - a.y) * d / L, 4.5, 3); ctx.fill(); ctx.stroke(); }
      carry = (carry - L) % 26; if (carry < 0) carry += 26;
    }
    const end = pts[pts.length - 1];
    if (Math.hypot(end.x - this.me.x, end.y - this.me.y) < 50 && this.gps !== 'quest') this.gps = null;
  }

  // 🎯 a big, easy-to-see checkpoint where you need to go: a glowing ring, a light beam and a pin
  drawCheckpoint(ctx, tgt) {
    const t = this.t, k = (t * 0.9) % 1;
    ctx.save();
    const g = ctx.createLinearGradient(0, tgt.y - 150, 0, tgt.y);
    g.addColorStop(0, 'rgba(255,216,77,0)'); g.addColorStop(1, 'rgba(255,216,77,.45)');
    ctx.fillStyle = g; ctx.fillRect(tgt.x - 14, tgt.y - 150, 28, 150);
    ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,216,77,${0.9 - k * 0.8})`;
    ell(ctx, tgt.x, tgt.y, 22 + k * 30, (22 + k * 30) * 0.45); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#FFD84D'; ctx.fillStyle = 'rgba(255,216,77,.25)';
    ell(ctx, tgt.x, tgt.y, 24, 11); ctx.fill(); ctx.stroke();
    ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('📍', tgt.x, tgt.y - 24 + Math.sin(t * 4) * 4);
    ctx.restore();
  }

  drawEdgeArrow(ctx, w, h, ox, oy, t) {
    const tgt = this.gps === 'quest' ? this.questTarget() : this.gps;
    if (!tgt) return;
    const sx = tgt.x + ox, sy = tgt.y + oy;
    if (sx > 30 && sx < w - 30 && sy > 60 && sy < h - 30) return;
    const a = Math.atan2(sy - h / 2, sx - w / 2), r = Math.min(w, h) * 0.42;
    const x = w / 2 + Math.cos(a) * r * (w / h > 1.4 ? 1.6 : 1), y = h / 2 + Math.sin(a) * r;
    ctx.save(); ctx.translate(Math.max(40, Math.min(w - 40, x)), Math.max(70, Math.min(h - 40, y))); ctx.rotate(a);
    ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(18 + Math.sin(t * 6) * 3, 0); ctx.lineTo(-10, -14); ctx.lineTo(-4, 0); ctx.lineTo(-10, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 🌑 soft shadows that turn and stretch with the sun: long and sideways in the morning and
  // evening, short at noon, gone at night and faint in rain or fog. All in one path, so where
  // two shadows overlap they don't get darker.
  drawShadows(ctx, vx0, vy0, w, h, me, lv) {
    const hr = this.world.clock / 60, dl = daylight(this.world.clock);
    const a = 0.22 * dl * (1 - this.weather.fog * 0.75) * (1 - this.weather.rain * 0.6);
    if (a < 0.02) return;
    const sx = Math.max(-1, Math.min(1, (hr - 12.5) / 6.5)), L = 0.35 + Math.abs(sx) * 1.4, k = (sx < 0 ? -1 : 1) * L;
    const inV = (x, y, m) => x > vx0 - m && x < vx0 + w + m && y > vy0 - 40 && y < vy0 + h + 300;
    ctx.beginPath();
    const slab = (cx, by, bw, H) => {
      H = Math.min(H, 240); const dx = k * H * 0.6, dy = H * 0.08 * L;
      ctx.moveTo(cx - bw / 2, by); ctx.lineTo(cx + bw / 2, by); ctx.lineTo(cx + bw / 2 + dx, by + dy); ctx.lineTo(cx - bw / 2 + dx, by + dy); ctx.closePath();
    };
    // a standing thing: a long soft oval from its feet, pointing away from the sun
    const blob = (x, y, r, H) => { const dx = k * H, cx = x + dx / 2, rx = Math.abs(dx) / 2 + r * 0.8; ctx.moveTo(cx + rx, y + 1); ctx.ellipse(cx, y + 1, rx, r * 0.4, 0, 0, Math.PI * 2); };
    for (const p of this.town.places) if (inV(p.cx, p.by, p.w + 300)) slab(p.cx, p.by, (p.w || 200) * 0.9, (p.tall || p.h || 120) * 0.8);
    for (const hs of this.town.houses) if (inV(hs.cx, hs.by, 300)) slab(hs.cx, hs.by, hs.w * 0.95, hs.h * (hs.floors || 1) * 0.9);
    if (this.town.stalls) for (const st of this.town.stalls) if (inV(st.cx, st.by, 200)) slab(st.cx, st.by, (st.w || 90) * 0.95, (st.h || 70) * 0.9);
    for (const tr of this.town.trees) if (inV(tr.x, tr.y, 200)) blob(tr.x, tr.y, 26 * (tr.size || 1), 110 * (tr.size || 1));
    for (const c of this.world.cars) if (inV(c.x, c.y, 100)) blob(c.x, c.y, 34, 40);
    for (const n of this.world.npcs) if (!n.inside) { const v = this.view.get(n.id) || n; if (inV(v.x, v.y, 80)) blob(v.x, v.y, 13, 60); }
    if (!this.me.ride) blob(me.x, me.y, 15, 66);
    if (lv === 'max') for (const l of this.town.lamps) if (inV(l.x, l.y, 120)) slab(l.x, l.y, 6, 90);
    ctx.fillStyle = `rgba(35,25,55,${a})`; ctx.fill();
  }

  // 💡 light and colour: golden mornings, orange sunsets, blue nights with glowing lamps,
  // windows, stall lights and the floodlit domes. (Low quality keeps it simple.)
  drawLight(ctx, w, h, ox, oy, night) {
    const clock = this.world.clock, hr = clock / 60, dl = daylight(clock), hi = gfx() !== 'low';
    if (hi) {
      const gold = Math.max(0, 1 - Math.abs(hr - 7) / 1.5) * 0.18, dusk = Math.max(0, 1 - Math.abs(hr - 18.5) / 1.6) * 0.26;
      if (gold > 0.01) { ctx.fillStyle = `rgba(255,200,90,${gold})`; ctx.fillRect(0, 0, w, h); }
      if (dusk > 0.01) { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(255,120,60,${dusk})`); g.addColorStop(1, `rgba(255,170,90,${dusk * 0.5})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    }
    if (dl < 1) { ctx.fillStyle = `rgba(20,28,80,${(1 - dl) * 0.5})`; ctx.fillRect(0, 0, w, h); }
    const fog = this.weather.fog;
    if (!night && fog < 0.3) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (!night) {                          // 🌫️ a foggy day: the lamps are lit and glow through the mist
      for (const l of this.town.lamps) { const x = l.x + (this.M.art === 'lahore' ? 18 : 0) + ox, y = l.y - 60 + oy; if (x > -90 && x < w + 90 && y > -90 && y < h + 90) { const g = ctx.createRadialGradient(x, y, 0, x, y, 90); g.addColorStop(0, `rgba(255,215,140,${0.16 * fog})`); g.addColorStop(1, 'rgba(255,225,150,0)'); ctx.fillStyle = g; ctx.fillRect(x - 90, y - 90, 180, 180); } }
      ctx.restore(); return;
    }
    const vis = (x, y, r) => x + r > 0 && x - r < w && y + r > 0 && y - r < h;
    const glow = (x, y, r, a, c = '255,220,120') => { if (!vis(x, y, r)) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
    const lahore = this.M.art === 'lahore';
    for (const l of this.town.lamps) glow(l.x + (lahore ? 18 : 0) + ox, l.y - 60 + oy, 110, 0.35);
    for (const hs of this.town.houses) glow(hs.cx + ox, hs.by - hs.h + 30 + oy, 70, 0.22);
    if (hi && this.town.stalls) for (const s of this.town.stalls) glow(s.cx + ox, s.by - s.h + oy, 70, 0.2, '255,190,120');
    if (lahore && hi) {
      const P = this.town.placeById;
      glow(P.food.cx + ox, P.food.by - 80 + oy, 260, 0.35, '255,200,120');
      glow(P.badshahi.cx + ox, P.badshahi.by - 300 + oy, 280, 0.22, '230,235,255');     // the domes, softly floodlit
      glow(P.minar.cx + ox, P.minar.by - 260 + oy, 160, 0.25, '200,255,210');
      glow(P.fort.cx + ox, P.fort.by - 150 + oy, 260, 0.14, '255,210,150');
      for (const c of this.world.cars) glow(c.x + Math.cos(c.dir || 0) * 40 + ox, c.y - 20 + oy, 60, 0.3, '255,240,200');
      this.fx.draw(ctx, true, ox, oy);
    }
    glow(this.me.x + ox, this.me.y - 30 + oy, 120, 0.12);
    ctx.restore();
  }
}
