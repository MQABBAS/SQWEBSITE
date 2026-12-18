// 🏠 My Home: a house designer. Four rooms (living room, bedroom, kitchen, garden yard).
// ✏️ Decorate: pick furniture from the drawer, drag it anywhere, flip it or put it away, change
// walls and floors, and save up to 3 looks per room. Out of decorate mode, tap things to use
// them (sleep in the bed, switch on the TV, play the piano…), tap the floor to walk there, pat
// your pets, and invite a friend round to see your home.
import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Input } from '../core/Input.js';
import { OUTLINE as OUT, ell, rr, text, cloud, star, heart } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { drawPet } from '../entities/Critters.js';
import { Pets } from '../systems/PetSystem.js';
import { Economy } from '../systems/EconomySystem.js';
import { UI, el, esc, confirmPanel } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { openWardrobe } from '../ui/Wardrobe.js';
import { openPetDen } from '../ui/PetDen.js';
import * as F from './Furniture.js';
import { ART, drawItem } from './FurnitureArt.js';
import { openBananaBook } from './BananaBook.js';
import { coinPill } from '../ui/AdOffers.js';

const VISITORS = [
  { name: 'Bea', hero: { type: 'bunny', pattern: 'plain', colors: { main: '#FFFFFF', second: '#FFB3C7', third: '#5A4636' } } },
  { name: 'Pip', hero: { type: 'dog', pattern: 'plain', colors: { main: '#E8B07A', second: '#FFFFFF', third: '#5A4636' } } },
  { name: 'Momo', hero: { type: 'panda', pattern: 'plain', colors: { main: '#FFFFFF', second: '#2B2E3A', third: '#2B2E3A' } } },
  { name: 'Rusty', hero: { type: 'fox', pattern: 'plain', colors: { main: '#FF8A3D', second: '#FFFFFF', third: '#5A4636' } } },
];
const USE_SAY = {
  sleep: ['Zzz… so comfy! 💤', 'yawn'], sit: ['Ahh, comfy! 😌', 'pop'], hug: ['Big squishy hug! 🤗', 'pop'], music: ['🎵 La la laaa!', 'harp'],
  read: ['📖 Once upon a time…', 'boop'], light: ['✨ Click!', 'click'], fish: ['🐠 Hello, fishies!', 'splash'], cuckoo: ['🐦 Cuckoo! Cuckoo!', 'twinkle'],
  eat: ['😋 Yum yum!', 'nom'], tv: ['📺 Cartoon time!', 'beep'], toys: ['🧸 Toy time!', 'boing'], dress: ['👕 Let’s get changed!', 'open'],
  snack: ['🥛 A cold snack!', 'gulp'], cook: ['🍳 Sizzle sizzle!', 'chop'], water: ['💧 Splish splash!', 'splash'], drink: ['☕ Ahh, lovely!', 'gulp'],
  call: ['📞 Ring ring… hello Grandma!', 'beep'], look: ['🔭 I can see a star!', 'twinkle'], dance: ['🤖 Beep boop dance!', 'beep'],
  smell: ['🌸 Mmm, flowers!', 'chime'], play: ['😄 Wheee!', 'boing'], bounce: ['🤸 Boing boing!', 'boing'], pets: ['🐾 A house for my pets!', 'bark'],
  birds: ['🐦 Tweet tweet!', 'twinkle'], apple: ['🍎 A crunchy apple!', 'crunch'], splash: ['💦 SPLASH!', 'splash'], ride: ['🛺 Putt-putt-putt!', 'beep'],
  arcade: ['🕹️ Arcade time!', 'beep'],
};

export class HomeScene extends Scene {
  async enter() {
    UI.hud(false);
    Audio.music('haven');
    const s = Save.data;
    if (!s.hero) { this.game.go('title'); return; }
    this.h = F.migrateHouse(s); Save.write();
    this.roomId = this.data?.room && F.roomById(this.data.room) ? this.data.room : 'living';
    this.deco = false; this.tab = 'cosy'; this.sel = null; this.drag = null; this.using = {}; this.visitor = null; this.fx = [];
    this.me = { x: 0.55, y: 0.55, tx: 0.55, ty: 0.55, facing: -1, say: null, sayT: 0 };
    this.resetPets();
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove);
    addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.render();
    if (!this.h.seenTip) { this.h.seenTip = true; Save.write(); setTimeout(() => !this.exited && toast('✏️ Tap Decorate to place furniture anywhere. Drag things to move them!'), 500); }
  }

  exit() {
    super.exit();
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove);
    removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
  }

  resetPets() {
    const owned = Save.data.pets.owned;
    const here = this.roomId === 'yard' ? owned.slice(0, 6) : owned.slice(0, 4);
    this.pets = here.map((id, i) => ({ id, x: 0.2 + i * 0.13, y: 0.6 + (i % 2) * 0.2, dir: i % 2 ? 1 : -1, love: 0, wait: Math.random() * 2 }));
  }

  get room() { return this.h.rooms[this.roomId]; }
  get out() { return !!F.roomById(this.roomId).out; }

  // ---------- DOM ----------
  render() {
    const s = Save.data, h = this.h;
    const stars = F.cosyStars(h);
    const from = this.data?.from;
    const node = el(`<div class="screen home-ui ${this.deco ? 'deco' : ''}" style="padding:0;pointer-events:none">
      <div class="map-top home-top" style="pointer-events:auto">
        <button class="btn small" data-a="back">${from === 'map' ? '⬅ Map' : '⬅ Back'}</button>
        <div class="home-rooms">${F.ROOMS.map(r => `<button class="room-tab ${r.id === this.roomId ? 'on' : ''}" data-room="${r.id}" aria-label="${esc(r.name)}">${r.icon}<span>${esc(r.name)}</span></button>`).join('')}</div>
        <span class="pill cosy" title="Cosy score">${'⭐'.repeat(stars) || '☆'}</span>
        ${coinPill()}
        <button class="btn small ${this.deco ? 'green' : 'pink'}" data-a="deco">${this.deco ? '✅ Done' : '✏️ Decorate'}</button>
      </div>
      ${this.deco ? this.drawerHTML() : `<div class="home-side" style="pointer-events:auto">
        <button class="btn small" data-a="book">📖 Banana Book</button>
        <button class="btn small" data-a="visit">🔔 Invite a friend</button>
        <button class="btn small" data-a="pets">🐾 Pets</button>
      </div>
      <div class="map-hint">Tap things to use them · tap the floor to walk · tap a pet to pat it</div>`}
    </div>`);
    node.addEventListener('click', e => this.click(e));
    UI.show(node);
    this.node = node;
    if (this.deco) this.paintIcons();
    this.measure();
  }

  // the room fills the space between the top bar and the drawer (both measured, in game units)
  measure() {
    const sc = this.game.view.scale || 1, cv = this.game.canvas.getBoundingClientRect();
    const top = this.node.querySelector('.home-top')?.getBoundingClientRect(), dr = this.node.querySelector('.home-drawer')?.getBoundingClientRect();
    this.topY = top ? (top.bottom - cv.top) / sc + 6 : 58;
    this.botY = dr ? (dr.top - cv.top) / sc - 6 : null;
  }

  drawerHTML() {
    const h = this.h, out = this.out;
    const tabs = Object.entries(F.SETS).map(([id, st]) => `<button class="dr-tab ${this.tab === id ? 'on' : ''}" data-tab="${id}">${st.icon}<span>${esc(st.name)}</span></button>`).join('')
      + `<button class="dr-tab ${this.tab === 'walls' ? 'on' : ''}" data-tab="walls">🎨<span>${out ? 'Ground' : 'Walls and floors'}</span></button>`
      + `<button class="dr-tab ${this.tab === 'layouts' ? 'on' : ''}" data-tab="layouts">📸<span>Saved looks</span></button>`;
    let body = '';
    if (this.tab === 'walls') {
      const looks = [...(out ? [] : F.WALLS.map(w => ['wall', w])), ...F.FLOORS.filter(f => !!f.out === out).map(f => ['floor', f])];
      body = looks.map(([kind, L]) => {
        const have = (kind === 'wall' ? h.walls : h.floors).includes(L.id), on = this.room[kind] === L.id;
        return `<button class="fur-card look ${on ? 'on' : ''}" data-look="${kind}:${L.id}"><span class="swatch ${L.kind}" style="--a:${L.a};--b:${L.b}"></span><b>${esc(L.name)}</b><small>${on ? '✓ On' : have ? (kind === 'wall' ? 'Wall' : 'Floor') : `🪙 ${L.price}`}</small></button>`;
      }).join('');
    } else if (this.tab === 'layouts') {
      const L = h.layouts[this.roomId] || [];
      body = [0, 1, 2].map(i => `<div class="fur-card layout"><b>Look ${i + 1}</b><small>${L[i] ? `${L[i].items.length} things` : 'empty'}</small>
        <span class="row"><button class="btn tiny green" data-save="${i}">💾 Save</button>${L[i] ? `<button class="btn tiny" data-load="${i}">📥 Use</button>` : ''}</span></div>`).join('')
        + `<div class="fur-card layout"><b>Empty the room</b><small>Everything goes back in the box</small><span class="row"><button class="btn tiny pink" data-a="clear">📦 Put all away</button></span></div>`;
    } else {
      const list = F.ITEMS.filter(i => i.set === this.tab);
      body = list.map(it => {
        const n = F.owned(h, it.id), sp = F.spare(h, it.id), ok = F.fits(this.roomId, it.id);
        const tag = !ok ? (it.where === 'out' ? '🌳 Yard only' : '🏠 Indoors only')
          : sp > 0 ? `📦 ${sp} to place` : it.set === 'prize' ? (n ? 'All placed' : '📖 Book prize') : `🪙 ${it.price}${n ? ` · have ${n}` : ''}`;
        return `<button class="fur-card ${ok ? '' : 'nope'} ${sp > 0 && ok ? 'ready' : ''} ${it.set === 'prize' && !n ? 'locked' : ''}" data-item="${it.id}"><canvas width="96" height="96" data-ic="${it.id}"></canvas><b>${esc(it.name)}</b><small>${tag}</small></button>`;
      }).join('');
    }
    return `<div class="home-drawer" style="pointer-events:auto">
      ${this.sel ? `<div class="sel-bar"><b>${esc(F.item(this.sel.id)?.name || '')}</b><button class="btn tiny" data-a="flip">↔️ Flip</button><button class="btn tiny" data-a="front">⬇️ To the front</button><button class="btn tiny pink" data-a="away">📦 Put away</button><button class="btn tiny green" data-a="unsel">✓</button></div>` : '<div class="sel-bar hint">Tap a thing to place it · drag things in the room to move them</div>'}
      <div class="dr-tabs">${tabs}</div><div class="dr-body">${body}</div></div>`;
  }

  paintIcons() {
    for (const cv of this.node.querySelectorAll('canvas[data-ic]')) {
      const it = F.item(cv.dataset.ic), c = cv.getContext('2d');
      const k = Math.min(1.5, 80 / Math.max(it.w, it.h * 1.05));
      c.clearRect(0, 0, 96, 96);
      drawItem(c, it.id, 48, it.place === 'rug' ? 60 : 90, k, { t: 1, lit: true });
    }
  }

  click(e) {
    const b = e.target.closest('button'); if (!b) return;
    const h = this.h, d = b.dataset;
    if (d.room) { if (d.room !== this.roomId) { Audio.sfx('open'); this.roomId = d.room; this.sel = null; this.using = {}; this.me.x = this.me.tx = 0.5; this.resetPets(); if (this.out && ['walls'].includes(this.tab)) this.tab = 'walls'; this.render(); } return; }
    if (d.tab) { Audio.sfx('boop'); this.tab = d.tab; this.render(); return; }
    if (d.item) return this.pickItem(d.item);
    if (d.look) return this.pickLook(...d.look.split(':'));
    if (d.save) { F.saveLayout(h, this.roomId, +d.save); Save.write(); Audio.sfx('chime'); toast(`📸 Look ${+d.save + 1} saved!`, 'good'); this.render(); return; }
    if (d.load) { const n = F.loadLayout(h, this.roomId, +d.load); this.sel = null; Save.write(); Audio.sfx('magic'); toast(`📥 Look ${+d.load + 1}: ${n} things put back`, 'good'); this.render(); return; }
    switch (d.a) {
      case 'back': Audio.sfx('boop'); if (this.data?.from === 'interior') return this.game.go('interior', { room: this.data.room || 'home', x: 960 }); return this.game.go(this.data?.from === 'map' ? 'map' : 'hub');
      case 'deco': Audio.sfx(this.deco ? 'chime' : 'open'); this.deco = !this.deco; this.sel = null; if (!this.deco) this.checkSets(); this.render(); return;
      case 'flip': if (this.sel) { F.flip(h, this.roomId, this.sel.uid); Save.write(); Audio.sfx('pop'); } return;
      case 'front': if (this.sel) { const r = this.room.items, i = r.indexOf(this.sel); r.splice(i, 1); r.push(this.sel); this.sel.y = Math.min(1, this.sel.y + 0.001); Save.write(); Audio.sfx('pop'); } return;
      case 'away': if (this.sel) { F.remove(h, this.roomId, this.sel.uid); this.sel = null; Save.write(); Audio.sfx('boop'); this.render(); } return;
      case 'unsel': this.sel = null; this.checkSets(); this.render(); return;
      case 'clear': confirmPanel('Put everything in this room back in the box?', () => { F.clearRoom(h, this.roomId); this.sel = null; Save.write(); Audio.sfx('whoosh'); this.render(); }, { yes: '📦 Yes', no: 'No' }); return;
      case 'book': Audio.sfx('open'); return openBananaBook(() => this.render());
      case 'pets': Audio.sfx('boop'); return openPetDen(() => { this.resetPets(); this.render(); });
      case 'visit': return this.invite();
    }
  }

  pickItem(id) {
    const h = this.h, it = F.item(id);
    if (!F.fits(this.roomId, id)) { Audio.sfx('oops'); return toast(it.where === 'out' ? '🌳 That one goes outside in the garden yard!' : '🏠 That one belongs indoors!'); }
    if (F.spare(h, id) <= 0) {
      if (it.set === 'prize') { Audio.sfx('oops'); return toast('📖 Finish a page of the Banana Book to win this!'); }
      if (!Economy.spend(it.price)) { Audio.sfx('oops'); return toast(`🪙 You need ${it.price - Save.data.coins} more coins. Play any game to earn some!`); }
      F.add(h, id); Audio.sfx('coin');
    }
    const x = 0.3 + Math.random() * 0.4, y = it.place === 'wall' ? 0.4 + Math.random() * 0.2 : 0.35 + Math.random() * 0.3;
    this.sel = F.place(h, this.roomId, id, x, y);
    Save.write(); Audio.sfx('pop');
    this.puff(this.sel);
    this.render();
  }

  pickLook(kind, id) {
    const h = this.h, L = (kind === 'wall' ? F.WALLS : F.FLOORS).find(x => x.id === id);
    const have = (kind === 'wall' ? h.walls : h.floors).includes(id);
    if (!have) {
      if (!Economy.spend(L.price)) { Audio.sfx('oops'); return toast(`🪙 You need ${L.price - Save.data.coins} more coins.`); }
      F.buyLook(h, kind, id); Audio.sfx('coin');
    }
    F.setLook(h, this.roomId, kind, id); Save.write(); Audio.sfx('colour'); this.render();
  }

  checkSets() {
    for (const set of F.newSetBonuses(this.h, this.roomId)) {
      Economy.add(F.SET_BONUS); Audio.sfx('fanfare');
      toast(`🏅 ${F.SETS[set].icon} ${F.SETS[set].name} set complete in your ${F.roomById(this.roomId).name.toLowerCase()}! +${F.SET_BONUS} 🪙`, 'gold');
      for (let i = 0; i < 24; i++) this.fx.push({ x: 0.5, y: 0.4, vx: (Math.random() - 0.5) * 1.2, vy: -Math.random() * 1.2, life: 1.4, c: ['#FFD23F', '#FF8FB1', '#5BC0FF'][i % 3] });
    }
    Save.write();
  }

  invite() {
    if (this.visitor) return;
    const v = VISITORS[Math.floor(Math.random() * VISITORS.length)], h = this.h, stars = F.cosyStars(h);
    const sets = F.setsIn(h, this.roomId), n = this.room.items.length;
    const lines = n === 0 ? ['It’s a bit empty in here… let’s decorate together! ✏️']
      : [
        sets.length ? `WOW, a whole ${F.SETS[sets[0]].name} set! So stylish! ${F.SETS[sets[0]].icon}` : `I love your ${F.item(this.room.items[n - 1].id).name.toLowerCase()}!`,
        ['Your home is cute! ⭐', 'So cosy in here! ⭐⭐', 'This is the comfiest house! ⭐⭐⭐', 'I want to live here! ⭐⭐⭐⭐', 'The BEST house on Banana Island! ⭐⭐⭐⭐⭐'][Math.max(0, stars - 1)],
      ];
    this.visitor = { ...v, x: -0.1, y: 0.75, lines, i: 0, sayT: 0, state: 'in', t: 0 };
    Audio.sfx('chime'); toast(`🔔 Ding dong! ${v.name} is here!`);
    const today = new Date().toDateString();
    if (n > 0 && h.visitDay !== today) { h.visitDay = today; Save.data.hearts++; Save.write(); setTimeout(() => !this.exited && toast(`❤️ ${v.name} had fun at your house! +1 heart`, 'good'), 4000); }
  }

  // ---------- geometry ----------
  geo() {
    const { w, h } = this.game.view;
    const top = this.topY ?? 58, bottom = Math.min(h - 12, this.botY ?? h - 12);
    const rh = Math.max(180, bottom - top), rw = Math.min(w - 24, rh * 2.4), rx = (w - rw) / 2;
    return { x: rx, y: top, w: rw, h: rh, floorY: top + rh * 0.5, bottom: top + rh, k: rh / 330 };
  }
  itemPos(it, G = this.geo()) {
    const d = F.item(it.id);
    if (d.place === 'wall') return { x: G.x + it.x * G.w, y: G.y + 12 + it.y * (G.floorY - G.y - 12), k: G.k };
    const y = G.floorY + 8 + it.y * (G.bottom - G.floorY - 14);
    return { x: G.x + it.x * G.w, y, k: G.k * (0.8 + 0.3 * it.y) };
  }
  floorPos(fx, fy, G = this.geo()) { return { x: G.x + fx * G.w, y: G.floorY + 8 + fy * (G.bottom - G.floorY - 14), k: G.k * (0.8 + 0.3 * fy) }; }
  toRoom(px, py, kind, G = this.geo()) {
    if (kind === 'wall') return { x: (px - G.x) / G.w, y: (py - G.y - 12) / (G.floorY - G.y - 12) };
    return { x: (px - G.x) / G.w, y: (py - G.floorY - 8) / (G.bottom - G.floorY - 14) };
  }
  hit(px, py, preferSel = false) {
    const G = this.geo();
    const order = F.drawOrder(this.room.items).reverse();
    if (preferSel && this.sel && order.includes(this.sel)) { order.splice(order.indexOf(this.sel), 1); order.unshift(this.sel); }   // the chosen item wins when things overlap
    for (const it of order) {
      const d = F.item(it.id), p = this.itemPos(it, G), hw = d.w * p.k / 2 + 6, hh = d.h * p.k;
      if (d.place === 'rug' ? Math.abs(px - p.x) < hw && Math.abs(py - p.y) < hh / 2 + 6 : Math.abs(px - p.x) < hw && py < p.y + 8 && py > p.y - hh - 6) return it;
    }
    return null;
  }

  // ---------- pointer ----------
  down(e) {
    const v = this.game.toVirtual(e.clientX, e.clientY);
    this.press = { x: v.x, y: v.y, moved: false };
    if (!this.deco) return;
    const it = this.hit(v.x, v.y, true);
    if (it) {
      const p = this.itemPos(it);
      this.drag = { it, dx: p.x - v.x, dy: p.y - v.y, id: e.pointerId };
      if (this.sel !== it) { this.sel = it; this.render(); }
    }
  }
  move(e) {
    if (!this.press) return;
    const v = this.game.toVirtual(e.clientX, e.clientY);
    if (Math.hypot(v.x - this.press.x, v.y - this.press.y) > 6) this.press.moved = true;
    if (!this.drag || e.pointerId !== this.drag.id) return;
    const d = F.item(this.drag.it.id), r = this.toRoom(v.x + this.drag.dx, v.y + this.drag.dy, d.place);
    F.moveTo(this.h, this.roomId, this.drag.it.uid, r.x, r.y);
  }
  up(e) {
    const p = this.press; this.press = null;
    if (this.drag) { if (p?.moved) { Audio.sfx('tap'); Save.write(); } this.drag = null; return; }
    if (!p || p.moved || e.type === 'pointercancel') return;
    const v = this.game.toVirtual(e.clientX, e.clientY), G = this.geo();
    if (v.y < G.y || v.y > G.bottom || v.x < G.x || v.x > G.x + G.w) return;
    if (this.deco) { if (this.sel) { this.sel = null; this.checkSets(); this.render(); } return; }
    this.tapPlay(v.x, v.y);
  }

  tapPlay(x, y) {
    const G = this.geo();
    for (const pet of this.pets) {
      const pp = this.floorPos(pet.x, pet.y, G);
      if (Math.abs(pp.x - x) < 36 * pp.k && y < pp.y + 10 && y > pp.y - 70 * pp.k) { Pets.pat(pet.id); pet.love = 1.5; pet.wait = 1.5; return; }
    }
    const it = this.hit(x, y), d = it && F.item(it.id);
    if (d?.use) return this.useItem(it, d);
    if (y > G.floorY) { const r = this.toRoom(x, y, 'floor', G); this.me.tx = Math.min(0.95, Math.max(0.05, r.x)); this.me.ty = Math.min(1, Math.max(0, r.y)); }
  }

  useItem(it, d) {
    const [say, sfx] = USE_SAY[d.use] || ['😊', 'pop'];
    this.using[it.uid] = 4;
    Audio.sfx(sfx);
    this.me.tx = Math.min(0.95, Math.max(0.05, it.x + (it.x > 0.5 ? -0.08 : 0.08)));
    if (d.place !== 'wall') this.me.ty = Math.min(1, it.y + 0.05);
    this.me.say = say; this.me.sayT = 2.5;
    if (d.use === 'dress') setTimeout(() => !this.exited && openWardrobe(() => this.render()), 500);
    if (d.use === 'pets') setTimeout(() => !this.exited && openPetDen(() => { this.resetPets(); this.render(); }), 500);
    if (d.use === 'arcade') setTimeout(() => !this.exited && this.game.go('arcade', { from: 'hub' }), 700);
    if (d.use === 'light') this.lights = !this.lights;
  }

  puff(it) {
    if (!it) return;
    for (let i = 0; i < 10; i++) this.fx.push({ x: it.x, y: F.item(it.id).place === 'wall' ? 0.3 : 0.6, vx: (Math.random() - 0.5) * 0.5, vy: -Math.random() * 0.5, life: 0.8, c: '#FFFFFF' });
  }

  // ---------- update ----------
  update(dt) {
    super.update(dt);
    if ((this.mT = (this.mT || 0) - dt) <= 0 && this.node) { this.mT = 0.5; this.measure(); }
    Input.taps.length = 0;
    for (const k in this.using) if ((this.using[k] -= dt) <= 0) delete this.using[k];
    const m = this.me, dx = m.tx - m.x, dy = m.ty - m.y, dist = Math.hypot(dx, dy);
    m.walking = dist > 0.01;
    if (m.walking) { const sp = Math.min(dist, dt * 0.35); m.x += dx / dist * sp; m.y += dy / dist * sp; if (Math.abs(dx) > 0.005) m.facing = dx > 0 ? 1 : -1; }
    m.sayT = Math.max(0, m.sayT - dt);
    for (const p of this.pets) {
      p.love = Math.max(0, p.love - dt);
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.x += p.dir * dt * 0.05;
      if (p.x < 0.05 || p.x > 0.95 || Math.random() < dt * 0.25) { p.dir *= -1; p.x = Math.min(0.95, Math.max(0.05, p.x)); p.wait = 1 + Math.random() * 2.5; }
    }
    const v = this.visitor;
    if (v) {
      v.t += dt; v.sayT -= dt;
      if (v.state === 'in') { v.x += dt * 0.25; if (v.x >= 0.3) { v.state = 'talk'; v.sayT = 3; } }
      else if (v.state === 'talk' && v.sayT <= 0) { v.i++; if (v.i >= v.lines.length) v.state = 'out'; else { v.sayT = 3; Audio.sfx('talk'); } }
      else if (v.state === 'out') { v.x -= dt * 0.3; if (v.x < -0.15) this.visitor = null; }
    }
    for (const f of this.fx) { f.x += f.vx * dt * 0.4; f.y += f.vy * dt * 0.4; f.vy += dt * 0.8; f.life -= dt; }
    this.fx = this.fx.filter(f => f.life > 0);
  }

  // ---------- drawing ----------
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, G = this.geo(), room = this.room;
    const hr = new Date().getHours(), night = hr >= 19 || hr < 7;
    ctx.fillStyle = this.out ? '#BDE7FF' : '#FFE3A3'; ctx.fillRect(0, 0, w, h);
    ctx.save(); rr(ctx, G.x, G.y, G.w, G.h, 14); ctx.clip();
    if (this.out) this.drawYard(ctx, G, t, night); else this.drawWalls(ctx, G, room, night);
    this.drawFloor(ctx, G, F.floorById(room.floor));
    // everything on the floor, sorted back to front (furniture, you, pets, visitors)
    const lit = this.lights || night;
    const things = [];
    for (const it of F.drawOrder(room.items)) {
      const d = F.item(it.id), p = this.itemPos(it, G);
      const draw = () => {
        if (d.place !== 'wall' && d.place !== 'rug') { ctx.fillStyle = 'rgba(0,0,0,.12)'; ell(ctx, p.x, p.y + 2, d.w * p.k * 0.45, 6 * p.k); ctx.fill(); }
        drawItem(ctx, it.id, p.x, p.y, p.k, { t: t + it.uid, on: !!this.using[it.uid], lit: lit || !!this.using[it.uid], night, flip: it.flip });
        if (this.deco && this.sel === it) { ctx.strokeStyle = '#FF5E8A'; ctx.setLineDash([7, 6]); ctx.lineWidth = 3; ctx.strokeRect(p.x - d.w * p.k / 2 - 6, p.y - d.h * p.k - 6 - (d.place === 'rug' ? -d.h * p.k / 2 : 0), d.w * p.k + 12, d.h * p.k + 12); ctx.setLineDash([]); }
      };
      if (d.place === 'floor') things.push([p.y, draw]); else draw();
    }
    const me = this.floorPos(this.me.x, this.me.y, G);
    things.push([me.y + 0.5, () => drawCharacter(ctx, Save.data.hero, { x: me.x, y: me.y, scale: 0.62 * me.k, t, anim: this.me.walking ? 'walk' : 'idle', facing: this.me.facing, cos: Save.data.cosmetics.equipped })]);
    for (const p of this.pets) {
      const pp = this.floorPos(p.x, p.y, G);
      things.push([pp.y + 0.4, () => drawPet(ctx, p.id, pp.x, pp.y, t, { facing: p.dir, anim: p.wait > 0 ? 'idle' : 'walk', love: p.love, happy: p.love > 0, scale: pp.k * 0.8 })]);
    }
    const v = this.visitor;
    if (v) { const vp = this.floorPos(v.x, v.y, G); things.push([vp.y + 0.3, () => { drawCharacter(ctx, v.hero, { x: vp.x, y: vp.y, scale: 0.6 * vp.k, t: t + 2, anim: v.state === 'talk' ? 'idle' : 'walk', facing: v.state === 'out' ? -1 : 1, cos: {} }); text(ctx, v.name, vp.x, vp.y - 118 * vp.k, { size: 14, width: 4 }); }]); }
    things.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    if (night && !lit) { ctx.fillStyle = 'rgba(20,20,60,.28)'; ctx.fillRect(G.x, G.y, G.w, G.h); }
    for (const f of this.fx) { ctx.globalAlpha = Math.min(1, f.life); star(ctx, G.x + f.x * G.w, G.y + f.y * G.h, 6, f.c, null); }
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.strokeStyle = OUT; ctx.lineWidth = 5; rr(ctx, G.x, G.y, G.w, G.h, 14); ctx.stroke();
    // speech bubbles on top
    if (this.me.sayT > 0) this.bubble(ctx, me.x, me.y - 120 * me.k, this.me.say);
    if (v?.state === 'talk') { const vp = this.floorPos(v.x, v.y, G); this.bubble(ctx, vp.x, vp.y - 135 * vp.k, v.lines[v.i]); }
    if (!room.items.length && !this.deco) text(ctx, 'Tap ✏️ Decorate to make it yours!', w / 2, G.y + 40, { size: 20 });
  }

  bubble(ctx, x, y, s) {
    ctx.font = '600 15px Fredoka, sans-serif';
    const tw = Math.min(320, ctx.measureText(s).width + 24);
    x = Math.max(tw / 2 + 8, Math.min(this.game.view.w - tw / 2 - 8, x));
    rr(ctx, x - tw / 2, y - 34, tw, 32, 12); ctx.fillStyle = '#FFFDF6'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = OUT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y - 18, tw - 16); ctx.textBaseline = 'alphabetic';
  }

  drawWalls(ctx, G, room, night) {
    const W = F.wallById(room.wall), top = G.y, bot = G.floorY;
    ctx.fillStyle = W.a; ctx.fillRect(G.x, top, G.w, bot - top);
    ctx.fillStyle = W.b; ctx.strokeStyle = W.b;
    switch (W.kind) {
      case 'stripes': for (let x = G.x; x < G.x + G.w; x += 48) ctx.fillRect(x, top, 22, bot - top); break;
      case 'dots': for (let y = top + 20; y < bot; y += 34) for (let x = G.x + ((y / 34) % 2) * 17; x < G.x + G.w; x += 34) { ell(ctx, x, y, 5, 5); ctx.fill(); } break;
      case 'tiles': ctx.lineWidth = 2; for (let x = G.x; x < G.x + G.w; x += 32) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke(); } for (let y = top; y < bot; y += 32) { ctx.beginPath(); ctx.moveTo(G.x, y); ctx.lineTo(G.x + G.w, y); ctx.stroke(); } break;
      case 'hearts': for (let y = top + 24; y < bot; y += 44) for (let x = G.x + 20 + ((y / 44) % 2) * 22; x < G.x + G.w; x += 44) heart(ctx, x, y, 8, W.b); break;
      case 'truck': for (let x = G.x; x < G.x + G.w; x += 40) { ctx.fillStyle = ['#FF5E8A', '#2EC4B6', '#FFD23F'][Math.abs(Math.round((x - G.x) / 40)) % 3]; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + 20, top + 18); ctx.lineTo(x + 40, top); ctx.fill(); for (let y = top + 50; y < bot - 10; y += 50) { ell(ctx, x + 20, y, 8, 8); ctx.fill(); } } break;
      case 'stars': for (let i = 0; i < 40; i++) { const x = G.x + ((i * 97) % 1000) / 1000 * G.w, y = top + ((i * 61) % 100) / 100 * (bot - top); star(ctx, x, y, 3 + (i % 3), W.b, null); } break;
      case 'bricks': ctx.lineWidth = 2; for (let y = top, r = 0; y < bot; y += 22, r++) { ctx.beginPath(); ctx.moveTo(G.x, y); ctx.lineTo(G.x + G.w, y); ctx.stroke(); for (let x = G.x + (r % 2) * 24; x < G.x + G.w; x += 48) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 22); ctx.stroke(); } } break;
      case 'waves': ctx.lineWidth = 3; for (let y = top + 20; y < bot; y += 28) { ctx.beginPath(); for (let x = G.x; x <= G.x + G.w; x += 10) ctx.lineTo(x, y + Math.sin(x / 18) * 5); ctx.stroke(); } break;
    }
    // skirting board
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(G.x, bot - 10, G.w, 10);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(G.x, bot - 10); ctx.lineTo(G.x + G.w, bot - 10); ctx.stroke();
    if (night) { ctx.fillStyle = 'rgba(30,30,80,.08)'; ctx.fillRect(G.x, top, G.w, bot - top); }
  }

  drawYard(ctx, G, t, night) {
    const sky = ctx.createLinearGradient(0, G.y, 0, G.floorY);
    sky.addColorStop(0, night ? '#1E2350' : '#8ED2FF'); sky.addColorStop(1, night ? '#3B3F7A' : '#D6F0FF');
    ctx.fillStyle = sky; ctx.fillRect(G.x, G.y, G.w, G.floorY - G.y);
    if (night) for (let i = 0; i < 30; i++) star(ctx, G.x + ((i * 131) % 997) / 997 * G.w, G.y + ((i * 37) % 100) / 100 * (G.floorY - G.y) * 0.8, 2 + (i % 2), '#FFF6C9', null);
    else { ctx.fillStyle = '#FFE14D'; ell(ctx, G.x + G.w * 0.85, G.y + 40, 24, 24); ctx.fill(); for (let i = 0; i < 3; i++) cloud(ctx, G.x + ((t * 8 + i * 300) % (G.w + 200)) - 100, G.y + 30 + i * 18, 0.7); }
    ctx.fillStyle = night ? '#3E6B4A' : '#9BD98F';
    ctx.beginPath(); ctx.moveTo(G.x, G.floorY); for (let x = 0; x <= G.w; x += 20) ctx.lineTo(G.x + x, G.floorY - 30 - Math.sin(x / 90) * 18); ctx.lineTo(G.x + G.w, G.floorY); ctx.fill();
    // the back of your house on the left
    ctx.fillStyle = '#FFE9F1'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    rr(ctx, G.x - 20, G.y + 40, 150, G.floorY - G.y - 30, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF8FB1'; ctx.beginPath(); ctx.moveTo(G.x - 30, G.y + 46); ctx.lineTo(G.x + 55, G.y + 6); ctx.lineTo(G.x + 140, G.y + 46); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = night ? '#FFE38A' : '#9ED8FF'; rr(ctx, G.x + 30, G.y + 66, 40, 34, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#A86E3F'; rr(ctx, G.x + 86, G.floorY - 60, 30, 50, 4); ctx.fill(); ctx.stroke();
  }

  drawFloor(ctx, G, Fl) {
    const top = G.floorY, bot = G.bottom;
    ctx.fillStyle = Fl.a; ctx.fillRect(G.x, top, G.w, bot - top);
    ctx.strokeStyle = Fl.b; ctx.fillStyle = Fl.b; ctx.lineWidth = 2;
    switch (Fl.kind) {
      case 'planks': for (let y = top + 22; y < bot; y += 22) { ctx.beginPath(); ctx.moveTo(G.x, y); ctx.lineTo(G.x + G.w, y); ctx.stroke(); } break;
      case 'fluff': for (let i = 0; i < 60; i++) { ell(ctx, G.x + ((i * 89) % 997) / 997 * G.w, top + ((i * 53) % 100) / 100 * (bot - top), 6, 3); ctx.fill(); } break;
      case 'check': for (let y = top, r = 0; y < bot; y += 26, r++) for (let x = G.x + (r % 2) * 26; x < G.x + G.w; x += 52) ctx.fillRect(x, y, 26, 26); break;
      case 'marble': ctx.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const x = G.x + ((i * 173) % 997) / 997 * G.w; ctx.beginPath(); ctx.moveTo(x, top); ctx.bezierCurveTo(x + 40, top + 30, x - 30, top + 60, x + 20, bot); ctx.stroke(); } break;
      case 'grass': for (let i = 0; i < 140; i++) { const x = G.x + ((i * 89) % 997) / 997 * G.w, y = top + 6 + ((i * 53) % 100) / 100 * (bot - top - 6); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 7); ctx.lineTo(x + 4, y); ctx.fill(); } break;
      case 'sand': for (let i = 0; i < 90; i++) { ell(ctx, G.x + ((i * 89) % 997) / 997 * G.w, top + ((i * 53) % 100) / 100 * (bot - top), 2, 1.5); ctx.fill(); } break;
      case 'meadow': for (let i = 0; i < 40; i++) { const x = G.x + ((i * 89) % 997) / 997 * G.w, y = top + 8 + ((i * 53) % 100) / 100 * (bot - top - 8); ctx.fillStyle = ['#FF8FB1', '#FFD23F', '#FFFFFF', '#B79CFF'][i % 4]; ell(ctx, x, y, 3, 3); ctx.fill(); } break;
    }
    ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(G.x, top); ctx.lineTo(G.x + G.w, top); ctx.stroke();
  }
}

export { ART };
