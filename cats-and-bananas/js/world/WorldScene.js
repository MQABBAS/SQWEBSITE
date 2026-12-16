// 🚶 Banana Island town: the first walkable piece of Banana World.
// The sim (js/sim) runs the world through a LocalHost; this scene only reads it, draws it and
// sends commands (move, walk to, use). Every game building is a real door.
import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Input } from '../core/Input.js';
import { Music } from '../core/Music.js';
import { Ambience } from '../core/Ambience.js';
import { OUTLINE as OUT, ell } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { drawPet } from '../entities/Critters.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { openShop } from '../ui/Shop.js';
import { openPetDen } from '../ui/PetDen.js';
import { Dialogue } from '../systems/DialogueSystem.js';
import { Platform } from '../platform/Platform.js';
import { gameById } from '../hub/GameRegistry.js';
import { World as WorldApp } from '../hub/World.js';
import { openPhone } from '../hub/Phone.js';
import { Nav } from '../hub/nav.js';
import { TOWN, PEOPLE, TALKS } from './data/banana.js';
import { buildTown } from './gen/Town.js';
import { SimWorld } from '../sim/World.js';
import { LocalHost } from '../sim/Host.js';
import { findPath } from '../sim/Path.js';
import { daylight, clockLabel } from '../sim/NPCs.js';
import { Quests } from './QuestLayer.js';
import { GroundCache, drawPlace, drawHouse, drawTree, drawLamp, drawFountain, drawCar, drawItem, label } from './TownArt.js';
import { makeJoystick } from './Joystick.js';
import { openGuideMap } from './GuideMap.js';

let TOWN_BUILT = null;
export const getTown = () => (TOWN_BUILT ||= buildTown(TOWN));
const PEOPLE_BY_ID = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
const KITTEN = { type: 'cat', pattern: 'calico', colors: { main: '#FFFFFF', second: '#F4A340', third: '#2E2A33' } };
const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);

export class WorldScene extends Scene {
  async enter() {
    const s = Save.data;
    if (!s.hero) { this.game.go('select'); return; }
    Nav.origin = 'town'; Nav.returnTo = null;
    this.wantUse = false;
    this._key = e => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement)) this.wantUse = true; };
    window.addEventListener('keydown', this._key);
    UI.hud(false);
    Audio.music('town');
    this.town = getTown();
    const mw = s.myWorld;
    this.world = new SimWorld({ town: this.town, people: PEOPLE, clock: mw.town.clock ?? 540, diff: mw.diff });
    const at = this.town.placeById[this.data.at];
    const pos = at ? { x: at.door.x, y: at.door.y + 34 } : mw.town.pos || { x: this.town.placeById.home.door.x, y: this.town.placeById.home.door.y + 40 };
    this.me = this.world.addPlayer('me', pos);
    this.host = new LocalHost(this.world);
    this.host.on(ev => this.onEvent(ev));
    this.view = new Map();           // smoothed drawing positions
    this.trail = [];                 // for the pet following you
    this.cam = { x: pos.x, y: pos.y };
    this.ground = new GroundCache(this.town, this.game.dpr * this.game.view.scale);
    this.joy = { dx: 0, dy: 0 }; this.sent = { dx: 0, dy: 0 };
    this.gps = null; this.gpsPath = null; this.gpsT = 0;
    this.busy = false; this.pendingUse = null;
    WorldApp.visitIsle?.(1);
    this.render();
    this.unq = Quests.on(() => { this.syncQuestItems(); this.renderTracker(); });
    // 🍌 the welcome tour starts the first time you come to town
    if (!mw.onboard.started) {
      mw.onboard.started = true;
      Quests.start('welcome');
      Save.write();
      if (this.data.first) { this.game.go('interior', { room: 'home', wake: true }); return; }
    }
    this.syncQuestItems();
    this.renderTracker();
    if (this.data.first === undefined && !this.data.at && !this.data.quiet) setTimeout(() => !this.exited && toast('🚶 Walk with the stick, the arrow keys, or tap where you want to go!'), 700);
  }

  exit() {
    window.removeEventListener('keydown', this._key);
    this.saveState();
    this.unq?.();
    Dialogue.cancel();
    Ambience.stop();
    super.exit();
  }

  saveState(pos) {
    const mw = Save.data.myWorld;
    mw.town.pos = pos || { x: Math.round(this.me.x), y: Math.round(this.me.y) };
    mw.town.clock = Math.round(this.world.clock);
    mw.diff = structuredClone(this.world.diff);
    Save.write();
  }

  // ---------- the HTML layer ----------
  render() {
    const s = Save.data;
    const node = el(`<div class="screen town-hud" style="padding:0">
      <div class="map-top">
        <button class="btn small" data-a="island" aria-label="Back to the island map">🗺️ Island map</button>
        <span class="pill town-clock"></span><span class="pill town-coins">🪙 ${s.coins}</span>
        <span class="grow"></span>
        <button class="btn small" data-a="guide" aria-label="Open the town guide map">🧭 Map</button>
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
      else if (a === 'phone') { Audio.sfx('boop'); openPhone(this.game, { isle: 1 }); }
      else if (a === 'use') this.use();
      else if (a === 'skip') { Quests.skipWelcome(); Save.data.myWorld.passport = true; toast('🛂 You got the Banana Passport!', 'gold'); }
    });
    UI.show(node);
  }

  renderTracker() {
    const box = this.hud?.querySelector('.town-quest'); if (!box) return;
    const tr = Quests.tracked();
    box.classList.toggle('hidden', !tr || !tr.step);
    if (!tr?.step) return;
    box.innerHTML = `<span class="tq-ico">${tr.quest.icon}</span><span class="tq-text"><b>${esc(tr.quest.title)}</b>${esc(tr.step.text)}</span>${tr.quest.onboarding ? '<button class="btn small ghost" data-a="skip">⏭ Skip</button>' : ''}`;
    if (!this.gps) this.gps = 'quest';
  }

  // which quest items are out in the world right now
  syncQuestItems() {
    this.host.send({ type: 'quest', player: 'me', id: 'kitten', on: Quests.at('welcome:3') });
    this.host.send({ type: 'quest', player: 'me', id: 'wrench', on: Quests.at('wrench:0') });
  }

  // where the tracked quest wants you to go
  questTarget() {
    const tr = Quests.tracked(); if (!tr?.step) return null;
    const st = tr.step, P = this.town.placeById;
    let pt = null;
    if (st.npc) { const n = this.world.npcs.find(o => o.id === st.npc); if (n) pt = n.inside ? this.town.houses.find(h => h.id === n.home)?.door : n; if (st.where && (!pt || n.inside)) pt = P[st.where].door; }
    else if (st.door) pt = P[st.door]?.door;
    else if (st.do === 'zone') pt = this.town.T.spots[st.id] || P[st.id]?.door;
    else if (st.do === 'take') pt = this.world.items.find(i => i.item === st.item);
    else if (st.do === 'interact') pt = P.home.door;
    return pt ? { x: pt.x, y: pt.y, text: st.text } : null;
  }
  setGps(g) { this.gps = g; this.gpsPath = null; this.gpsT = 0; }

  // ---------- doing things ----------
  use() { if (!this.blocked) this.host.send({ type: 'interact', player: 'me' }); }

  async onEvent(ev) {
    if (ev.player && ev.player !== 'me') return;
    if (ev.type === 'zone') { Quests.event(ev); return; }
    if (ev.type === 'take') return this.onTake(ev);
    if (ev.type === 'talk') return this.onTalk(ev.npc);
    if (ev.type === 'enter') return this.onEnter(ev.door);
  }

  async onTalk(npc) {
    const def = PEOPLE_BY_ID[npc]; if (!def) return;
    this.busy = true;
    const script = Quests.talkFor(npc) || TALKS[npc];
    Platform.haptic('light');
    await Dialogue.talk(script, {
      who: npc, speakers: { [npc]: { name: def.name, face: def.face, voice: def.voice } }, vars: { name: Save.data.hero.name || 'friend' },
      onSet: (k, v) => this.host.send({ type: 'flag', player: 'me', k, v }),
      onStart: id => Quests.start(id),
    });
    this.host.send({ type: 'talkDone', player: 'me', npc });
    const res = Quests.event({ type: 'talk', npc });
    if (res.some(r => r.quest === 'welcome' && r.step === 5)) { Save.data.myWorld.passport = true; Save.write(); Audio.sfx('fanfare'); toast('🛂 You got the Banana Passport!', 'gold'); }
    if (res.some(r => r.quest === 'welcome' && r.step === 2)) toast('🌳 Look up in the Story Tree…');
    this.busy = false;
  }

  async onTake(ev) {
    Audio.sfx('chime'); Platform.haptic('medium');
    if (ev.item === 'kitten') toast('🐱 You rescued Pudding! Nana Plum is so happy!', 'gold');
    else toast(`${this.world.items.find(i => i.id === ev.id)?.icon || '✨'} You found it!`, 'good');
    Save.data.myWorld.diff = structuredClone(this.world.diff);
    const res = Quests.event({ type: 'take', item: ev.item });
    if (res.some(r => r.quest === 'welcome' && r.step === 3)) await this.bananaNews();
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

  onEnter(id) {
    const p = this.town.placeById[id]; if (!p) return;
    Audio.sfx('open'); Platform.haptic('medium');
    const door = { x: p.door.x, y: p.door.y + 34 };
    Quests.event({ type: 'enter', door: id });
    switch (p.kind) {
      case 'game': {
        const g = gameById(p.game);
        WorldApp.played(g.id);
        this.saveState(door);
        this.game.go(g.scene, { from: 'hub' });
        break;
      }
      case 'room': this.saveState(door); this.game.go('interior', { room: p.room }); break;
      case 'shop': openShop(() => this.refreshCoins()); break;
      case 'pets': openPetDen(() => {}); break;
      case 'isle': this.saveState(door); Nav.origin = 'hub'; this.game.go('hub', { isle: p.isle }); break;
      case 'ferry':
        this.saveState(door);
        toast('⛴️ All aboard for Sky Port!');
        this.game.go('airport', { from: 'hub' });
        break;
    }
  }
  refreshCoins() { const c = this.hud?.querySelector('.town-coins'); if (c) c.textContent = `🪙 ${Save.data.coins}`; }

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
    if (overlay) { dx = 0; dy = 0; }
    if (Math.abs(dx - this.sent.dx) > 0.05 || Math.abs(dy - this.sent.dy) > 0.05 || ((dx === 0 && dy === 0) !== (this.sent.dx === 0 && this.sent.dy === 0))) {
      this.host.send({ type: 'move', player: 'me', dx, dy }); this.sent = { dx, dy };
      if (dx || dy) this.pendingUse = null;
    }
    if (!overlay) {
      Input.consume('jump'); Input.consume('eat');
      if (this.wantUse) this.use();
      for (const tp of Input.taps) this.tapAt(tp);
    }
    this.wantUse = false;
    this.host.update(FAST ? dt * 3 : dt);
    // walked up to something you tapped: use it
    if (this.pendingUse) {
      const near = this.world.nearby('me');
      if (near && near.id === this.pendingUse) { this.pendingUse = null; this.use(); }
      else if (!this.me.path && !this.me.moving) this.pendingUse = null;
    }
    this.updateHud(dt);
    this.updateSound(dt);
  }

  tapAt(tp) {
    const { w, h } = this.game.view;
    const x = this.cam.x - w / 2 + tp.x, y = this.cam.y - h / 2 + tp.y;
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
    if (near?.kind === 'door') { const p = this.town.placeById[near.id]; txt = `${p.icon} ${p.kind === 'isle' || p.kind === 'ferry' ? 'Go' : 'Enter'}: ${p.name}`; }
    else if (near?.kind === 'npc') txt = `💬 Talk to ${PEOPLE_BY_ID[near.id].name}`;
    else if (near?.kind === 'item') txt = near.id === 'kitten' ? '🐱 Rescue the kitten!' : '✋ Pick it up';
    if (btn.dataset.txt !== txt) { btn.dataset.txt = txt; btn.textContent = txt; btn.classList.toggle('hidden', !txt); }
    if (this.hudT <= 0) {
      this.hudT = 0.5;
      const dl = daylight(this.world.clock);
      this.hud.querySelector('.town-clock').textContent = `${dl > 0.5 ? '☀️' : '🌙'} ${clockLabel(this.world.clock)}`;
      this.refreshCoins();
    }
  }

  updateSound(dt) {
    const T = this.town.T, p = this.me, L = T.land;
    const k = Math.hypot((p.x - L.cx) / L.rx, (p.y - L.cy) / L.ry);
    const P = T.plaza, dl = daylight(this.world.clock);
    const crowd = this.world.npcs.filter(n => !n.inside && Math.hypot(n.x - p.x, n.y - p.y) < 380).length;
    Ambience.set({ sea: Math.max(0, Math.min(1, (k - 0.6) / 0.35)), fountain: Math.max(0, 1 - Math.hypot(p.x - P.x, p.y - P.y) / 420), crowd: Math.min(1, crowd / 5), birds: dl * 0.8, night: 1 - dl });
    Ambience.update(dt);
    Music.setMood(dl < 0.35 ? 'night' : 'day');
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
    const { w, h } = this.game.view, t = this.t, T = this.town.T, dt = 1 / 60;
    const me = this.smooth('me', this.me.x, this.me.y, dt);
    // camera
    this.cam.x += (me.x - this.cam.x) * 0.12; this.cam.y += (me.y - 40 - this.cam.y) * 0.12;
    this.cam.x = Math.max(w / 2, Math.min(T.W - w / 2, this.cam.x)); this.cam.y = Math.max(h / 2, Math.min(T.H - h / 2, this.cam.y));
    const ox = Math.round(w / 2 - this.cam.x), oy = Math.round(h / 2 - this.cam.y);
    const vx0 = this.cam.x - w / 2, vy0 = this.cam.y - h / 2;
    ctx.fillStyle = '#4FB6EC'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(ox, oy);
    // ground chunks around the camera
    const S = T.chunk, c0 = Math.max(0, Math.floor(vx0 / S)), c1 = Math.min(this.town.ccols - 1, Math.floor((vx0 + w) / S));
    const r0 = Math.max(0, Math.floor(vy0 / S)), r1 = Math.min(this.town.crows - 1, Math.floor((vy0 + h) / S));
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) ctx.drawImage(this.ground.get(cx + cy * this.town.ccols), cx * S, cy * S, S, S);
    this.drawGps(ctx, dt);
    if (this.tapMark && (this.tapMark.t -= dt) > 0) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ell(ctx, this.tapMark.x, this.tapMark.y, 18 * (1.4 - this.tapMark.t), 8 * (1.4 - this.tapMark.t)); ctx.stroke(); }
    // everything that stands up, back to front
    const inView = (x, y, m = 260) => x > vx0 - m && x < vx0 + w + m && y > vy0 - 60 && y < vy0 + h + m + 120;
    const night = daylight(this.world.clock) < 0.4;
    const list = [];
    for (const p of this.town.places) if (inView(p.cx, p.by, 300)) list.push([p.by, () => drawPlace(ctx, p, t, this.town)]);
    for (const hs of this.town.houses) if (inView(hs.cx, hs.by)) list.push([hs.by, () => drawHouse(ctx, hs, t, night)]);
    for (const tr of this.town.trees) if (inView(tr.x, tr.y)) list.push([tr.y, () => drawTree(ctx, tr, t)]);
    for (const l of this.town.lamps) if (inView(l.x, l.y)) list.push([l.y, () => drawLamp(ctx, l, t, night)]);
    if (inView(T.plaza.x, T.plaza.y)) list.push([T.plaza.y, () => drawFountain(ctx, T.plaza, t)]);
    for (const it of this.world.items) if (!it.taken && this.world.itemOut(it)) {
      if (it.item === 'kitten') list.push([this.town.placeById.story.by + 1, () => this.drawKitten(ctx, t)]);
      else if (inView(it.x, it.y)) list.push([it.y, () => drawItem(ctx, it, t)]);
    }
    for (const c of this.world.cars) if (inView(c.x, c.y)) list.push([c.y, () => drawCar(ctx, c, t)]);
    for (const n of this.world.npcs) {
      if (n.inside) continue;
      const v = this.smooth(n.id, n.x, n.y, dt);
      if (!inView(v.x, v.y)) continue;
      list.push([v.y, () => this.drawNpc(ctx, n, v, t)]);
    }
    // you and your pet
    const s = Save.data;
    this.trail.push({ x: me.x, y: me.y }); if (this.trail.length > 40) this.trail.shift();
    if (s.pets.active) { const tp = this.trail[0]; const pf = me.x >= tp.x ? 1 : -1; list.push([tp.y - 1, () => drawPet(ctx, s.pets.active, tp.x - 6 * pf, tp.y, t, { facing: pf, scale: 0.62, anim: this.me.moving ? 'walk' : 'idle' })]); }
    list.push([me.y, () => drawCharacter(ctx, s.hero, { x: me.x, y: me.y, scale: 0.8, t, anim: this.me.moving ? 'walk' : 'idle', facing: this.me.facing, cos: s.cosmetics.equipped })]);
    list.sort((a, b) => a[0] - b[0]);
    for (const [, f] of list) f();
    // labels on what's close
    const near = this.world.nearby('me');
    for (const p of this.town.places) if (Math.hypot(p.door.x - me.x, p.door.y - me.y) < 330) label(ctx, p.door.x, p.by - p.h - (p.sign ? 70 : p.id === 'story' ? 200 : 70), `${p.icon} ${p.name}`);
    if (near?.kind === 'door') { ctx.globalAlpha = 0.5 + Math.sin(t * 6) * 0.3; ctx.fillStyle = '#FFE680'; const p = this.town.placeById[near.id]; ell(ctx, p.door.x, p.door.y - 6, 30, 10); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    this.drawNight(ctx, w, h, ox, oy, night);
    this.drawEdgeArrow(ctx, w, h, ox, oy, t);
  }

  drawNpc(ctx, n, v, t) {
    const def = n.def;
    drawCharacter(ctx, def.look, { x: v.x, y: v.y, scale: 0.72, t: t + def.id.length, anim: n.moving ? 'walk' : 'idle', facing: n.facing });
    const want = Quests.tracked()?.step?.npc === n.id;
    if (want) { ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❗', v.x, v.y - 92 + Math.sin(t * 5) * 4); }
    if (Math.hypot(v.x - this.me.x, v.y - this.me.y) < 160 || want) label(ctx, v.x, v.y - (want ? 112 : 84), `${def.face} ${def.name}`, { size: 12 });
    if (n.talkTo) { ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💬', v.x + 24, v.y - 80); }
  }

  drawKitten(ctx, t) {
    const p = this.town.placeById.story, x = p.cx + 58, y = p.by - 148;
    drawCharacter(ctx, KITTEN, { x, y, scale: 0.42, t, facing: -1, anim: 'idle', shadow: false });
    ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🆘', x, y - 46 + Math.sin(t * 6) * 3);
  }

  drawGps(ctx, dt) {
    if (!this.gps) return;
    const tgt = this.gps === 'quest' ? this.questTarget() : this.gps;
    if (!tgt) return;
    if ((this.gpsT -= dt) <= 0 || !this.gpsPath) { this.gpsT = 0.5; this.gpsPath = findPath(this.town.grid, this.me.x, this.me.y, tgt.x, tgt.y); }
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
    ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('📍', end.x, end.y - 8 + Math.sin(this.t * 4) * 3);
    if (Math.hypot(end.x - this.me.x, end.y - this.me.y) < 50 && this.gps !== 'quest') this.gps = null;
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

  drawNight(ctx, w, h, ox, oy, night) {
    const dl = daylight(this.world.clock);
    if (dl >= 1) return;
    ctx.fillStyle = `rgba(20,28,80,${(1 - dl) * 0.48})`; ctx.fillRect(0, 0, w, h);
    if (!night) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,220,120,${a})`); g.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const l of this.town.lamps) glow(l.x + ox, l.y - 60 + oy, 110, 0.35);
    for (const hs of this.town.houses) glow(hs.cx + ox, hs.by - hs.h + 30 + oy, 70, 0.22);
    glow(this.me.x + ox, this.me.y - 30 + oy, 120, 0.12);
    ctx.restore();
  }
}

