// 🎨 Doodle Lab: draw it and it comes alive. Draw a car body, tap on wheels, and it really
// drives (on the little test track here, and in 🏁 Hill Rally). Draw a hat and your hero
// wears it in every game. Each player keeps 3 cars and 3 hats.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star } from '../../core/Renderer.js';
import { drawCharacter, ANCH } from '../../entities/Character.js';
import { UI, el, esc, confirmPanel } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import { Terrain } from '../rally/Terrain.js';
import { makeCar, stepCar, carOk } from '../rally/Physics.js';
import { buildSpec, envFor } from '../rally/Specs.js';
import { drawCar, drawWheel } from '../rally/Vehicle.js';
import { R as rallySave } from '../rally/Progress.js';
import { CAR_W, CAR_H, ROAD_Y, HAT_W, HAT_H, HAT_ANCHOR, HAT_SCALE, WHEEL_R, MAX_WHEELS, MAX_POINTS, carSpec, stats, tidy, fixWheels, pointCount, eraseAt, points } from './Doodle.js';
import { paintStrokes, drawDoodleHat, forget } from './DoodleArt.js';
import { store, activeCar, saveDoodle, removeDoodle, wearHat, newId, SLOTS, COLORS } from './DoodleStore.js';

const PAPER = '#FFFDF6';
const SIZES = { little: [10, 16, 24], explorer: [6, 10, 16], pro: [4, 8, 14] };
const NAMES = {
  car: ['Zoom Banana', 'Speedy Doodle', 'Bumpy Bus', 'Rocket Box', 'Wobble Wagon', 'Turbo Toast', 'Mango Racer', 'Hill Hopper'],
  hat: ['Super Hat', 'Wiggly Crown', 'Cloud Cap', 'Party Top', 'Magic Lid', 'Banana Bonnet', 'Star Helmet', 'Doodle Dome'],
};
const DT = 1 / 120;

export class DoodleScene {
  constructor(game, data = {}) {
    this.game = game; this.data = data; this.t = 0;
    this.state = 'home'; this.kind = 'car';
    this.liveN = 0; this.floats = [];
  }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('doodle');
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.moveP(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp); c.addEventListener('pointercancel', this.onUp);
    this.onKey = e => {
      if (this.state !== 'draw' || e.target?.tagName === 'INPUT') return;
      if (e.key === 'Escape') this.leaveEditor();
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); this.undo(); }
    };
    addEventListener('keydown', this.onKey);
    if (this.data.edit && activeCar()) this.edit('car', activeCar());
    else this.home();
  }

  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp); c.removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove();
    forget('live');
    UI.clear();
  }

  back() { this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub'); }

  // ================= the Lab: your doodles =================
  home() {
    this.state = 'home'; this.hudNode?.remove(); this.hudNode = null; this.drawing = null;
    UI.clear();
    const d = store();
    const card = (kind, x) => {
      const isCar = kind === 'car';
      const on = isCar ? d.car === x.id || (!d.car && d.cars[0] === x) : Save.data.cosmetics.equipped.hat === 'doodleHat' && Save.data.cosmetics.equipped.doodleHat === x.id;
      return `<div class="dl-card ${on ? 'on' : ''}" data-id="${x.id}" data-k="${kind}">
        <canvas width="150" height="96"></canvas><b>${esc(x.name || 'Doodle')}</b>${isCar && x.best ? `<small>Best ${x.best} m</small>` : ''}
        <div class="dl-acts">
          <button class="btn small" data-a="edit" aria-label="Edit">✏️</button>
          ${isCar ? '<button class="btn small green" data-a="drive" aria-label="Drive in Hill Rally">🏁</button>'
          : `<button class="btn small ${on ? 'gold' : 'green'}" data-a="wear" aria-label="${on ? 'Take off' : 'Wear it'}">${on ? '✓' : '😺'}</button>`}
          ${(isCar ? d.cars : d.hats).length < SLOTS ? '<button class="btn small ghost" data-a="copy" aria-label="Copy">📄</button>' : ''}
          <button class="btn small ghost" data-a="del" aria-label="Rub out">🗑️</button>
        </div></div>`;
    };
    const shelf = (kind, list) => list.map(x => card(kind, x)).join('') +
      (list.length < SLOTS ? `<button class="dl-card dl-new" data-a="new" data-k="${kind}"><span>➕</span><b>Draw a new ${kind}</b></button>` : '') +
      Array.from({ length: Math.max(0, SLOTS - list.length - 1) }, () => '<div class="dl-card dl-empty"></div>').join('');
    const node = el(`<div class="screen overlay"><div class="panel has-close doodle-home">
      <button class="close-x" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">✕</button>
      <h2>🎨 Doodle Lab</h2>
      <p class="center dl-sub">Draw it, and it comes alive!</p>
      <h3>🚗 Doodle Cars <small>· drive them in 🏁 Hill Rally</small></h3>
      <div class="dl-shelf">${shelf('car', d.cars)}</div>
      <h3>🎩 Doodle Hats <small>· your hero wears them everywhere</small></h3>
      <div class="dl-shelf">${shelf('hat', d.hats)}</div>
    </div></div>`);
    node.querySelectorAll('.dl-card[data-id]').forEach(cv => {
      const kind = cv.dataset.k, x = (kind === 'car' ? d.cars : d.hats).find(o => o.id === cv.dataset.id);
      thumb(cv.querySelector('canvas'), kind, x);
    });
    node.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('close-x')) { Audio.sfx('boop'); UI.close(node); this.back(); return; }
      const cardEl = b.closest('[data-k]'), kind = cardEl?.dataset.k, a = b.dataset.a;
      const list = kind === 'car' ? d.cars : d.hats, x = list?.find(o => o.id === cardEl.dataset.id);
      if (a === 'new') { Audio.sfx('pop'); UI.close(node); this.edit(kind, null); }
      if (a === 'edit') { Audio.sfx('pop'); UI.close(node); this.edit(kind, x); }
      if (a === 'copy' && list.length < SLOTS) {
        Audio.sfx('pop');
        saveDoodle(kind, { ...structuredClone(x), id: newId(kind), name: (x.name || 'Doodle').slice(0, 13) + ' 2', best: 0, v: 0 });
        if (kind === 'car') { d.car = x.id; Save.write(); }
        UI.close(node); this.home();
      }
      if (a === 'del') {
        confirmPanel(`Rub out "${x.name || 'this doodle'}" for ever?`, () => { removeDoodle(kind, x.id); Audio.sfx('boop'); UI.close(node); this.home(); }, { yes: '🗑️ Rub it out', no: 'Keep it' });
      }
      if (a === 'wear') {
        const eq = Save.data.cosmetics.equipped;
        if (eq.hat === 'doodleHat' && eq.doodleHat === x.id) { eq.hat = null; toast('Hat off! 👋'); }
        else { wearHat(x.id); toast(`😺 Wearing ${x.name || 'your hat'}!`, 'good'); }
        Audio.sfx('chime'); Save.write(); UI.close(node); this.home();
      }
      if (a === 'drive') { d.car = x.id; Save.write(); UI.close(node); this.drive(); }
    });
    UI.overlay(node);
    this.homeNode = node;
  }

  drive() {
    const r = rallySave(); r.vehicle = 'doodle'; Save.write();
    Audio.sfx('chime');
    this.game.go('rally', { from: 'doodle', hubFrom: this.data.from || 'hub' });
  }

  // ================= the drawing board =================
  edit(kind, doodle) {
    this.kind = kind;
    const isNew = !doodle;
    this.drawing = isNew
      ? { id: newId(kind), name: '', strokes: [], wheels: [], v: 0 }
      : { ...structuredClone(doodle) };
    this.drawing.wheels ||= [];
    this.isNew = isNew;
    this.history = []; this.changed = false;
    this.tool = 'pen'; this.color = kind === 'hat' ? COLORS[5] : COLORS[0];
    this.sizeI = 1; this.wheelI = 1;
    this.stroke = null; this.grab = null;
    this.state = 'draw';
    this.dirty = true; this.rebuildT = 0;
    this.testCar = null;
    this.buildHud();
  }

  sizes() { return SIZES[AgeMode.id] || SIZES.explorer; }

  buildHud() {
    this.hudNode?.remove();
    const car = this.kind === 'car';
    this.hudNode = el(`<div class="dl-hud"><div class="dl-top">
        <button class="dl-b dl-back" aria-label="Back to the Lab">⬅</button>
        <span class="dl-title">${car ? '🚗 Doodle Car' : '🎩 Doodle Hat'}<small class="dl-hint"></small></span>
        <span class="grow"></span>
        ${car ? '<button class="dl-b wide dl-try" data-a="drive">🏁 Drive!</button>' : ''}
        <button class="dl-b wide green" data-a="save">💾 Save</button>
      </div>
      <div class="dl-tools">
        ${car ? `<button class="dl-b" data-tool="pen" aria-label="Draw">✏️</button><button class="dl-b" data-tool="wheel" aria-label="Wheels">🛞</button>` : '<button class="dl-b" data-tool="pen" aria-label="Draw">✏️</button><span></span>'}
        <button class="dl-b" data-tool="erase" aria-label="Rubber">🧽</button>
        ${COLORS.map((c, i) => `<button class="dl-c" data-color="${i}" style="--c:${c}" aria-label="Colour ${i + 1}"></button>`).join('')}
        <span class="dl-sep"></span>
        ${[0, 1, 2].map(i => `<button class="dl-b dl-size" data-size="${i}" aria-label="Size ${i + 1}"><i style="--s:${8 + i * 6}px"></i></button>`).join('')}
        <button class="dl-b" data-a="undo" aria-label="Undo">↩️</button>
        <button class="dl-b" data-a="tidy" aria-label="Magic tidy">✨</button>
        <button class="dl-b" data-a="clear" aria-label="Start again">🗑️</button>
      </div></div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('dl-back')) return this.leaveEditor();
      if (b.dataset.tool) { this.tool = b.dataset.tool; Audio.sfx('click'); }
      if (b.dataset.color) { this.color = COLORS[+b.dataset.color]; if (this.tool !== 'pen') this.tool = 'pen'; Audio.sfx('click'); }
      if (b.dataset.size) { if (this.tool === 'wheel') this.wheelI = +b.dataset.size; else this.sizeI = +b.dataset.size; Audio.sfx('click'); }
      const a = b.dataset.a;
      if (a === 'undo') this.undo();
      if (a === 'tidy') this.tidyAll();
      if (a === 'clear') this.clearAll();
      if (a === 'save') this.savePanel();
      if (a === 'drive') this.savePanel(true);
      this.refreshHud();
    });
    this.refreshHud();
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }

  refreshHud() {
    const n = this.hudNode; if (!n) return;
    n.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === this.tool));
    n.querySelectorAll('[data-color]').forEach(b => b.classList.toggle('on', this.tool === 'pen' && COLORS[+b.dataset.color] === this.color));
    const si = this.tool === 'wheel' ? this.wheelI : this.sizeI;
    n.querySelectorAll('[data-size]').forEach(b => b.classList.toggle('on', +b.dataset.size === si));
    const empty = !this.drawing.strokes.length;
    let hint;
    if (this.kind === 'hat') hint = empty ? 'Draw a hat on your head!' : 'Looking good! Tap 💾 Save to wear it';
    else if (this.tool === 'wheel') hint = this.drawing.wheels.length < 2 ? 'Tap under your car to add wheels' : this.drawing.wheels.length < MAX_WHEELS ? 'Drag wheels to move · tap one to take it off' : '3 wheels! Drag to move · tap to take off';
    else hint = empty ? 'Draw the body of your car!' : this.drawing.wheels.length < 2 ? 'Now tap 🛞 to add wheels' : 'Watch it drive on the test track ⬇';
    n.querySelector('.dl-hint').textContent = hint;
    n.querySelector('[data-a="undo"]').disabled = !this.history.length;
  }

  // ---------- layout (virtual pixels) ----------
  layout() {
    const W = this.game.view.w, H = this.game.view.h;
    const tools = this.hudNode?.querySelector('.dl-tools');
    const tw = tools ? (tools.getBoundingClientRect().right) / this.game.view.scale : 120;
    const car = this.kind === 'car';
    const bw = car ? CAR_W : HAT_W, bh = car ? CAR_H : HAT_H;
    const left = tw + 14, top = 70, right = W - (car ? 230 : 260), bottom = car ? 400 : H - 16;
    const Z = Math.min((right - left) / bw, (bottom - top) / bh);
    const bx = left + Math.max(0, (right - left - bw * Z) / 2), by = top;
    return { W, H, Z, bx, by, bw, bh, side: bx + bw * Z + 18, track: { x: left, y: 412, w: W - left - 14, h: H - 412 - 10 } };
  }
  pt(e) { return this.game.toVirtual(e.clientX, e.clientY); }
  toLab(x, y) { const L = this.layout(); return [(x - L.bx) / L.Z, (y - L.by) / L.Z]; }
  onBoard(lx, ly) { const car = this.kind === 'car'; return lx >= -6 && ly >= -6 && lx <= (car ? CAR_W : HAT_W) + 6 && ly <= (car ? CAR_H : HAT_H) + 6; }

  snapshot() {
    this.history.push(JSON.stringify({ s: this.drawing.strokes, w: this.drawing.wheels }));
    if (this.history.length > 40) this.history.shift();
  }
  changedNow() { this.changed = true; this.dirty = true; this.rebuildT = 0.25; this.refreshHud(); }

  down(e) {
    if (this.state !== 'draw' || this.active != null) return;
    const { x, y } = this.pt(e);
    const [lx, ly] = this.toLab(x, y);
    if (!this.onBoard(lx, ly)) return;
    const cx = Math.round(Math.max(0, Math.min(this.kind === 'car' ? CAR_W : HAT_W, lx)));
    const cy = Math.round(Math.max(0, Math.min(this.kind === 'car' ? CAR_H : HAT_H, ly)));
    this.active = e.pointerId;
    try { this.game.canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
    if (this.tool === 'wheel') {
      const ws = this.drawing.wheels;
      const hit = ws.findIndex(w => Math.hypot(w.x - lx, w.y - ly) < this.wheelR(w) + 6);
      this.snapshot();
      if (hit >= 0) this.grab = { i: hit, moved: false, ox: ws[hit].x - lx, oy: ws[hit].y - ly, sx: x, sy: y };
      else if (ws.length < MAX_WHEELS) {
        ws.push({ x: cx, y: cy, r: this.wheelI });
        this.grab = { i: ws.length - 1, moved: true, ox: 0, oy: 0, sx: x, sy: y };
        Audio.sfx('pop'); Platform.haptic('light');
        this.changedNow();
      } else { this.history.pop(); this.active = null; toast('3 wheels is the most! Drag one, or tap it to take it off.'); }
      return;
    }
    if (pointCount(this.drawing.strokes) >= MAX_POINTS) { this.active = null; toast('This drawing is full! ✨ Tidy it or rub some out.'); return; }
    this.snapshot();
    if (this.tool === 'erase') { this.stroke = { erase: true }; this.eraseHere(lx, ly); return; }
    this.stroke = { c: this.color, s: this.sizes()[this.sizeI], p: [cx, cy] };
    this.drawing.strokes.push(this.stroke);
    Audio.sfx('click');
  }
  moveP(e) {
    if (this.state !== 'draw' || e.pointerId !== this.active) return;
    const { x, y } = this.pt(e);
    const [lx, ly] = this.toLab(x, y);
    const car = this.kind === 'car', BW = car ? CAR_W : HAT_W, BH = car ? CAR_H : HAT_H;
    const cx = Math.max(0, Math.min(BW, lx)), cy = Math.max(0, Math.min(BH, ly));
    if (this.grab) {
      const w = this.drawing.wheels[this.grab.i];
      if (!this.grab.moved && Math.hypot(x - this.grab.sx, y - this.grab.sy) < 8) return;
      this.grab.moved = true;
      w.x = Math.round(Math.max(0, Math.min(BW, lx + this.grab.ox))); w.y = Math.round(Math.max(0, Math.min(BH, ly + this.grab.oy)));
      this.changedNow();
      return;
    }
    if (!this.stroke) return;
    if (this.stroke.erase) { this.eraseHere(cx, cy); return; }
    const p = this.stroke.p, n = p.length;
    if (Math.hypot(cx - p[n - 2], cy - p[n - 1]) < 1.6) return;
    if (pointCount(this.drawing.strokes) >= MAX_POINTS) return;
    p.push(Math.round(cx), Math.round(cy));
    this.changed = true;
  }
  up(e) {
    if (e.pointerId !== this.active) return;
    this.active = null;
    if (this.grab) {
      if (!this.grab.moved) { this.drawing.wheels.splice(this.grab.i, 1); Audio.sfx('boop'); }
      this.grab = null; this.changedNow();
      return;
    }
    if (this.stroke) { this.stroke = null; this.changedNow(); }
  }
  eraseHere(x, y) {
    const r = this.sizes()[this.sizeI] * 0.9 + 4;
    const s = eraseAt(this.drawing.strokes, x, y, r);
    if (s !== this.drawing.strokes) { this.drawing.strokes = s; this.dirty = true; this.rebuildT = 0.25; this.changed = true; }
    this.eraser = { x, y, r, t: 0.4 };
  }
  wheelR(w) { return WHEEL_R[w.r] / (this.live?.art.scale || 1); }

  undo() {
    const h = this.history.pop();
    if (!h) return;
    const o = JSON.parse(h);
    this.drawing.strokes = o.s; this.drawing.wheels = o.w;
    Audio.sfx('boop'); this.changedNow();
  }
  tidyAll() {
    if (!this.drawing.strokes.length) return;
    this.snapshot();
    this.drawing.strokes = this.drawing.strokes.map(tidy);
    Audio.sfx('twinkle'); this.sparkle(); this.changedNow();
  }
  clearAll() {
    if (!this.drawing.strokes.length && !this.drawing.wheels.length) return;
    confirmPanel('Start again with a clean page?', () => {
      this.snapshot(); this.drawing.strokes = []; this.drawing.wheels = [];
      Audio.sfx('boop'); this.changedNow();
    }, { yes: '🗑️ Clean page', no: 'Keep drawing' });
  }
  sparkle() {
    const L = this.layout();
    for (let i = 0; i < 14; i++) this.floats.push({ x: L.bx + Math.random() * L.bw * L.Z, y: L.by + Math.random() * L.bh * L.Z, t: 0.8, star: true });
  }

  leaveEditor() {
    if (!this.changed) { Audio.sfx('boop'); this.home(); return; }
    confirmPanel('Leave without saving your drawing?', () => this.home(), { yes: 'Leave it', no: 'Keep drawing' });
  }

  savePanel(thenDrive = false) {
    if (!this.drawing.strokes.length) { Audio.sfx('oops'); toast(this.kind === 'car' ? 'Draw your car first! ✏️' : 'Draw your hat first! ✏️'); return; }
    if (!this.changed && !this.isNew && thenDrive) { this.saveNow(thenDrive); return; }
    const names = NAMES[this.kind];
    const sug = this.drawing.name || names[Math.floor(Math.random() * names.length)];
    const node = el(`<div class="screen overlay"><div class="panel center dl-save">
      <h2>${this.kind === 'car' ? '🚗 Name your car!' : '🎩 Name your hat!'}</h2>
      <input class="dl-name" maxlength="16" aria-label="Name" value="${esc(sug)}">
      <div class="chips">${names.slice(0, 4).map(n => `<button class="chip" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>
      <div class="row"><button class="btn ghost" data-a="no">Keep drawing</button><button class="btn green" data-a="yes">${thenDrive ? '🏁 Save & drive!' : '💾 Save'}</button></div>
    </div></div>`);
    const inp = node.querySelector('input');
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.n) { inp.value = b.dataset.n; Audio.sfx('click'); return; }
      UI.close(node);
      if (b.dataset.a === 'yes') { this.drawing.name = (inp.value.trim() || sug).slice(0, 16); this.saveNow(thenDrive); }
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') node.querySelector('[data-a="yes"]').click(); });
    UI.overlay(node);
  }

  saveNow(thenDrive) {
    const d = store(), kind = this.kind;
    const list = kind === 'car' ? d.cars : d.hats;
    if (this.isNew && list.length >= SLOTS) { toast(`You have ${SLOTS} ${kind}s already! Rub one out first.`); return; }
    if (kind === 'car' && this.drawing.wheels.length < 2) this.drawing.wheels = fixWheels(this.drawing);
    const item = saveDoodle(kind, this.drawing);
    this.drawing = structuredClone(item); this.isNew = false; this.changed = false;
    Audio.sfx('fanfare'); Platform.haptic('success');
    if (!d.rewarded[kind]) {
      d.rewarded[kind] = true; Economy.add(20); Save.write();
      toast(kind === 'car' ? '🎉 Your first doodle car! +20 🪙' : '🎉 Your first doodle hat! +20 🪙', 'gold');
    } else toast(kind === 'car' ? `🚗 ${item.name} saved!` : `😺 Wearing ${item.name}!`, 'good');
    if (kind === 'car' && thenDrive) return this.drive();
    if (kind === 'car') this.afterCar(item); else this.home();
  }
  afterCar(item) {
    const node = el(`<div class="screen overlay"><div class="panel center dl-save">
      <h2>🚗 ${esc(item.name)} is ready!</h2><p>Take it for a spin over the hills!</p>
      <div class="row col"><button class="btn big green" data-a="drive">🏁 Drive in Hill Rally!</button>
      <button class="btn" data-a="draw">✏️ Keep drawing</button><button class="btn ghost" data-a="lab">🎨 Back to the Lab</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      UI.close(node);
      if (a === 'drive') this.drive();
      if (a === 'lab') this.home();
    });
    UI.overlay(node);
  }

  // ---------- the live car + test track ----------
  rebuild() {
    this.dirty = false;
    forget('live');
    const def = carSpec(this.drawing, { key: 'live:' + (++this.liveN) });
    def.art.strokes = this.drawing.strokes;
    this.live = def;
    this.stats = stats(def);
    if (this.kind !== 'car') return;
    this.spec = buildSpec(def);
    this.resetTest();
  }
  resetTest() {
    this.terrain ||= new Terrain({ seed: 11, base: 0, flat: 260, rise: 0, hills: [{ len: 320, amp: 30 }, { len: 90, amp: 5 }], ramp: 40, rampMax: 1.4 });
    const w0 = this.spec.wheels[0];
    this.testCar = makeCar(this.spec, 120, this.terrain.height(120) - (w0.ly + this.spec.rest + w0.r) - 2);
    this.env = envFor({ g: 1500 }, this.terrain, () => {});
    this.upsideT = 0; this.acc = 0; this.stillT = 0;
    this.cam = { x: 120, y: this.testCar.y };
  }
  stepTest(dt) {
    const c = this.testCar; if (!c) return;
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= DT) {
      this.acc -= DT;
      stepCar(c, { gas: c.a < -0.8 ? 0 : 0.85 }, DT, this.env);
    }
    if (!carOk(c)) { this.resetTest(); return; }
    const up = Math.abs(Math.atan2(Math.sin(c.a), Math.cos(c.a))) > 1.9;
    this.upsideT = up ? this.upsideT + dt : 0;
    this.stillT = Math.abs(c.vx) < 15 ? this.stillT + dt : 0;
    if (this.upsideT > 1.4 || this.stillT > 3 || c.x > 4200) {
      if (this.upsideT > 1.4) this.floats.push({ x: this.trackPt?.x || 300, y: this.trackPt?.y || 440, t: 1.2, txt: '🙃 Oops! Wider wheels help' });
      this.resetTest();
    }
    this.cam.x += (c.x + 120 - this.cam.x) * Math.min(1, dt * 4);
    this.cam.y += (c.y - this.cam.y) * Math.min(1, dt * 3);
  }

  update(dt) {
    this.t += dt;
    for (const f of this.floats) f.t -= dt;
    this.floats = this.floats.filter(f => f.t > 0);
    if (this.eraser) { this.eraser.t -= dt; if (this.eraser.t <= 0) this.eraser = null; }
    if (this.state !== 'draw') return;
    if (this.dirty && this.active == null) { this.rebuildT -= dt; if (this.rebuildT <= 0 || !this.live) this.rebuild(); }
    if (this.kind === 'car') this.stepTest(dt);
  }

  // ================= drawing the screen =================
  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h;
    // the lab: sunny wall, paint splats, a wooden floor
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#FFF1C9'); g.addColorStop(1, '#FFE0A3');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const splat = [['#FF8FB1', 0.08, 0.2], ['#5BC0FF', 0.92, 0.16], ['#7CE8A3', 0.86, 0.7], ['#B79CFF', 0.05, 0.8], ['#FFB347', 0.5, 0.06]];
    for (const [c, fx, fy] of splat) {
      ctx.fillStyle = c; ctx.globalAlpha = 0.25;
      for (let i = 0; i < 6; i++) { ell(ctx, fx * W + Math.cos(i * 1.7) * 26, fy * H + Math.sin(i * 2.3) * 20, 22 - i * 2.5, 18 - i * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#E0B07A'; ctx.fillRect(0, H - 40, W, 40);
    ctx.fillStyle = 'rgba(120,70,30,.15)'; for (let x = 0; x < W; x += 80) ctx.fillRect(x, H - 40, 3, 40);

    if (this.state === 'home') { this.drawHomeScene(ctx, W, H); this.drawFloats(ctx); return; }
    if (!this.drawing) return;
    const L = this.layout();
    this.drawBoard(ctx, L);
    if (this.kind === 'car') { this.drawStats(ctx, L); this.drawTrack(ctx, L); }
    else this.drawHatPreview(ctx, L);
    this.drawFloats(ctx);
  }

  drawHomeScene(ctx, W, H) {
    // an easel with a car doodle, and your hero holding a paint brush
    const ex = W * 0.5, ey = H - 40;
    ctx.lineWidth = 8; ctx.strokeStyle = OUT; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex - 60, ey); ctx.lineTo(ex, ey - 300); ctx.lineTo(ex + 60, ey); ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = '#B5651D'; ctx.stroke();
    drawCharacter(ctx, Save.data.hero, { x: W * 0.2, y: H - 30, scale: 1.4, t: this.t, cos: Save.data.cosmetics.equipped, anim: 'idle' });
  }

  drawBoard(ctx, L) {
    const { Z, bx, by, bw, bh } = L, car = this.kind === 'car';
    ctx.save();
    ctx.shadowColor = 'rgba(74,59,42,.25)'; ctx.shadowOffsetY = 5;
    rr(ctx, bx - 8, by - 8, bw * Z + 16, bh * Z + 16, 16); ctx.fillStyle = '#B5651D'; ctx.fill();
    ctx.restore();
    rr(ctx, bx, by, bw * Z, bh * Z, 10); ctx.fillStyle = PAPER; ctx.fill();
    ctx.save();
    rr(ctx, bx, by, bw * Z, bh * Z, 10); ctx.clip();
    ctx.translate(bx, by); ctx.scale(Z, Z);
    // dotty paper
    ctx.fillStyle = 'rgba(91,192,255,.25)';
    for (let x = 10; x < bw; x += 10) for (let y = 10; y < bh; y += 10) ctx.fillRect(x - 0.5, y - 0.5, 1, 1);
    if (car) this.drawCarGuides(ctx);
    else this.drawHatGuides(ctx);
    paintStrokes(ctx, this.drawing.strokes, { paper: PAPER });
    if (car) this.drawLabWheels(ctx);
    if (this.eraser) { ctx.lineWidth = 1.5 / Z * 2; ctx.strokeStyle = 'rgba(74,59,42,.6)'; ctx.setLineDash([3, 3]); ell(ctx, this.eraser.x, this.eraser.y, this.eraser.r, this.eraser.r); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
  }

  drawCarGuides(ctx) {
    // the road line, and a faint Banana Buggy so you know how big to draw
    ctx.setLineDash([8, 6]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(60,140,70,.5)';
    ctx.beginPath(); ctx.moveTo(0, ROAD_Y); ctx.lineTo(CAR_W, ROAD_Y); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(60,140,70,.12)'; ctx.fillRect(0, ROAD_Y, CAR_W, CAR_H - ROAD_Y);
    if (!this.drawing.strokes.length) {
      ctx.globalAlpha = 0.14; ctx.lineWidth = 3; ctx.strokeStyle = OUT;
      rr(ctx, CAR_W / 2 - 56, ROAD_Y - 66, 112, 30, 8); ctx.stroke();
      for (const dx of [-38, 40]) { ell(ctx, CAR_W / 2 + dx, ROAD_Y - 21, 21, 21); ctx.stroke(); }
      ctx.globalAlpha = 1;
      text(ctx, 'draw here!', CAR_W / 2, ROAD_Y - 90, { size: 14, color: 'rgba(74,59,42,.35)', stroke: null });
    }
    // the driver: where your hero will sit
    const d = this.live;
    if (d && this.drawing.strokes.length) {
      const S = d.art.scale, sx = d.art.cx + d.seatX / S, sy = d.art.cy + (-d.h / 2 + 13) / S;
      drawCharacter(ctx, Save.data.hero, { x: sx, y: sy, scale: 0.62 / S, t: this.t, cos: Save.data.cosmetics.equipped, alpha: 0.35, shadow: false });
    }
  }
  drawLabWheels(ctx) {
    const ws = this.drawing.wheels;
    const S = this.live?.art.scale || 1;
    const def = { trim: '#F49B2C' };
    for (const w of ws) drawWheel(ctx, w.x, w.y, WHEEL_R[w.r] / S, this.t * 2, def);
    if (ws.length < 2 && this.drawing.strokes.length) {
      // the wheels you'll get if you don't add any (dashed)
      ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(74,59,42,.45)';
      for (const w of fixWheels({ ...this.drawing, wheels: [] })) { ell(ctx, w.x, w.y, WHEEL_R[w.r] / S, WHEEL_R[w.r] / S); ctx.stroke(); }
      ctx.setLineDash([]);
    }
  }
  drawHatGuides(ctx) {
    // the top of your hero's head, so you can draw the hat to fit
    const hero = Save.data.hero, a = (ANCH[hero.type] || ANCH.cat).hat, k = 1 / HAT_SCALE;
    drawCharacter(ctx, hero, { x: HAT_ANCHOR[0] - a[0] * k, y: HAT_ANCHOR[1] - a[1] * k, scale: k, t: 0, cos: { ...Save.data.cosmetics.equipped, hat: null }, alpha: 0.3, shadow: false });
    ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,107,94,.5)';
    ctx.beginPath(); ctx.moveTo(10, HAT_ANCHOR[1]); ctx.lineTo(HAT_W - 10, HAT_ANCHOR[1]); ctx.stroke(); ctx.setLineDash([]);
    if (!this.drawing.strokes.length) text(ctx, 'draw a hat here!', HAT_W / 2, 26, { size: 11, color: 'rgba(74,59,42,.35)', stroke: null });
  }

  drawStats(ctx, L) {
    const st = this.stats; if (!st) return;
    const x = L.side, w = L.W - x - 16;
    if (w < 120) return;
    rr(ctx, x, L.by, w, 186, 14); ctx.fillStyle = 'rgba(255,246,229,.92)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    text(ctx, this.live?.name && this.drawing.name ? this.drawing.name : 'Your car', x + w / 2, L.by + 22, { size: 17, color: '#4A3B2A', stroke: null, weight: 800 });
    const rows = [['⚡', 'Speed', st.speed, '#FFB347'], ['🛞', 'Grip', st.grip, '#7CE8A3'], ['🤸', 'Balance', st.balance, '#5BC0FF'], ['🪶', 'Weight', st.weight, '#B79CFF']];
    rows.forEach(([ic, name, v, col], i) => {
      const y = L.by + 50 + i * 32;
      ctx.font = '16px serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(ic, x + 10, y);
      ctx.font = '800 13px Nunito, sans-serif'; ctx.fillStyle = '#4A3B2A'; ctx.fillText(name, x + 32, y);
      const bx = x + 96, bw = Math.max(40, w - 106), seg = bw / 5;
      for (let j = 0; j < 5; j++) { rr(ctx, bx + j * seg, y - 7, seg - 3, 14, 4); ctx.fillStyle = j < v ? col : 'rgba(74,59,42,.12)'; ctx.fill(); }
    });
    if (AgeMode.id === 'pro' && this.live) {
      ctx.font = '700 11px Nunito, sans-serif'; ctx.fillStyle = 'rgba(74,59,42,.75)'; ctx.textAlign = 'center';
      ctx.fillText(`mass ${this.live.mass.toFixed(2)} · torque ${(this.live.torque / 1000).toFixed(1)}k · ${this.live.wheels.length} wheels`, x + w / 2, L.by + 176);
    }
  }

  drawTrack(ctx, L) {
    const T = L.track, c = this.testCar;
    if (!c || T.h < 40) return;
    rr(ctx, T.x, T.y, T.w, T.h, 14); ctx.fillStyle = '#BFE9FF'; ctx.fill();
    ctx.save();
    rr(ctx, T.x, T.y, T.w, T.h, 14); ctx.clip();
    const s = Math.min(0.6, T.h / 200);
    // the camera keeps the car a third of the way along
    const ox = T.x + T.w * 0.32 - this.cam.x * s, oy = T.y + T.h * 0.62 - this.cam.y * s;
    ctx.translate(ox, oy); ctx.scale(s, s);
    const x0 = (T.x - ox) / s - 20, x1 = (T.x + T.w - ox) / s + 20;
    ctx.beginPath(); ctx.moveTo(x0, 4000);
    for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, this.terrain.height(x));
    ctx.lineTo(x1, 4000); ctx.closePath();
    ctx.fillStyle = '#8FD46A'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#5AA642'; ctx.stroke();
    // start flags every 10 m
    for (let m = Math.ceil(x0 / 400) * 400; m < x1; m += 400) {
      const gy = this.terrain.height(m);
      ctx.fillStyle = '#4A3B2A'; ctx.fillRect(m - 2, gy - 50, 4, 50);
      ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(m + 2, gy - 50); ctx.lineTo(m + 30, gy - 42); ctx.lineTo(m + 2, gy - 34); ctx.fill();
      ctx.font = 'bold 20px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#2E5E20'; ctx.fillText(`${Math.round((m - 120) / 40)} m`, m, gy + 30);
    }
    drawCar(ctx, c, this.live, { hero: Save.data.hero, cos: Save.data.cosmetics.equipped, pet: null, t: this.t, gas: 1 });
    ctx.restore();
    this.trackPt = { x: T.x + T.w * 0.32, y: T.y + 20 };
    ctx.font = '800 12px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(46,94,32,.8)';
    ctx.fillText(`🧪 Test track · ${Math.max(0, Math.round((c.x - 120) / 40))} m`, T.x + 12, T.y + 16);
  }

  drawHatPreview(ctx, L) {
    const x = L.side + (L.W - L.side) / 2, y = L.H - 60;
    if (L.W - L.side < 140) return;
    const hero = Save.data.hero, sc = 2.1;
    drawCharacter(ctx, hero, { x, y, scale: sc, t: this.t, cos: { ...Save.data.cosmetics.equipped, hat: null }, anim: 'idle' });
    // the hat goes on top, bobbing with the head
    const a = (ANCH[hero.type] || ANCH.cat).hat, bob = Math.sin(this.t * 2.2) * 1.2;
    ctx.save(); ctx.translate(x + a[0] * sc, y + (a[1] + bob) * sc); ctx.scale(sc, sc);
    drawDoodleHat(ctx, { id: 'live', v: this.liveN, strokes: this.drawing.strokes });
    ctx.restore();
    text(ctx, 'Looking good!', x, L.by + 20, { size: 18, color: '#FFD84D' });
  }

  drawFloats(ctx) {
    for (const f of this.floats) {
      ctx.globalAlpha = Math.min(1, f.t * 2);
      if (f.star) star(ctx, f.x, f.y - (0.8 - f.t) * 30, 7, '#FFE066');
      else text(ctx, f.txt, f.x, f.y - (1.2 - f.t) * 20, { size: 16, color: '#fff' });
      ctx.globalAlpha = 1;
    }
  }
}

// a little picture of a saved doodle for the Lab shelves
function thumb(cv, kind, d) {
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  const pts = points(d.strokes);
  const wheels = kind === 'car' ? fixWheels(d) : [];
  for (const w of wheels) pts.push([w.x - WHEEL_R[w.r], w.y + WHEEL_R[w.r]], [w.x + WHEEL_R[w.r], w.y + WHEEL_R[w.r]]);
  if (!pts.length) return;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const pad = 10, k = Math.min((W - pad * 2) / Math.max(20, x1 - x0), (H - pad * 2) / Math.max(20, y1 - y0));
  ctx.save();
  ctx.translate(W / 2 - (x0 + x1) / 2 * k, H / 2 - (y0 + y1) / 2 * k); ctx.scale(k, k);
  paintStrokes(ctx, d.strokes, { paper: PAPER });
  for (const w of wheels) drawWheel(ctx, w.x, w.y, WHEEL_R[w.r], 0, { trim: '#F49B2C' });
  ctx.restore();
}
