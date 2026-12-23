// 🐴 Horse Stables: look after your horse, dress it up, then ride!
// Stable: 🪮 brush off the mud, 🧽 wash (soap, then rinse), 🍎 feed (drag food to its mouth),
// 💧 water, 🦶 pick out the hooves, pat its head. 🎀 Style: saddle, pad, bridle, bows, hats, rugs, braids.
// 🏇 Ride: trail rides (jump logs, grab apples), 🏅 Shows: show jumping and "Best turned out",
// and a 🏁 Pony Race against three friends. Little = can't fall behind or knock a fence.
import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star } from '../../core/Renderer.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import * as S from './Stables.js';
import { drawHorse, drawStall, drawRosette, PARTS } from './HorseArt.js';

const SC = 1.75;          // horse size in the stable
const G = 2000, JUMP = 820;
const AIR = 2 * JUMP / G;
const PX = 12;            // world pixels per metre when riding

const TOOLS = [
  { id: 'brush', icon: '🪮', name: 'Brush', hint: 'Rub the brush over the mud until your horse shines ✨' },
  { id: 'wash', icon: '🧽', name: 'Wash', hint: 'Scrub on lots of bubbles, then rinse them off 🚿' },
  { id: 'feed', icon: '🍎', name: 'Feed', hint: 'Drag food to your horse\'s mouth (or tap it)' },
  { id: 'water', icon: '💧', name: 'Water', hint: 'Tap the bucket to fill it up' },
  { id: 'hooves', icon: '🦶', name: 'Hooves', hint: 'Tap each hoof to pick out the little stones' },
];

export class StablesScene extends Scene {
  get s() { const d = Save.data.games.stables ||= S.newState(); if (this.fixed !== d) { S.fix(d); this.fixed = d; } return d; }
  get horse() { return this.s.horses[this.s.cur]; }
  get little() { return AgeMode.is('little'); }
  get pro() { return AgeMode.is('pro'); }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('stables');
    for (const h of this.s.horses) S.settle(h);
    Save.write();
    this.fx = []; this.tool = null; this.anim = 'idle'; this.animT = 0; this.love = 0; this.sparkle = 0;
    this.makeSpots();
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove);
    addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.onKey = e => this.key(e, true); this.onKeyUp = e => this.key(e, false);
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKeyUp);
    this.buildHud();
    setTimeout(() => { if (!this.exited && !this.s.total) toast(`🐴 Meet ${this.horse.name}! Brush, feed and water your pony, then go for a ride.`, 'good'); }, 500);
  }

  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove);
    removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onKeyUp);
    this.hudNode?.remove(); this.drawer?.remove();
    for (const h of this.s.horses) h.at = Date.now();
    Save.write();
    UI.clear();
  }

  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 4 }); }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }

  // ---------- layout ----------
  get groundY() { return this.game.view.h * 0.84; }
  get hx() { const v = this.game.view, dw = this.drawer ? (this.dw ||= this.drawer.getBoundingClientRect().width / v.scale) : 0; return (v.w - dw) * (this.drawer ? 0.42 : 0.44); }
  toLocal(p) { return { x: (p.x - this.hx) / SC, y: (p.y - this.groundY) / SC }; }
  toScreen(q) { return { x: this.hx + q.x * SC, y: this.groundY + q.y * SC }; }
  pt(e) { return this.game.toVirtual(e.clientX, e.clientY); }
  get bucket() { return { x: Math.min(this.game.view.w - 70, this.hx + 260), y: this.groundY }; }
  get tray() { const v = this.game.view; return S.FOODS.map((f, i) => ({ ...f, x: Math.max(60, this.hx - 300) + (i % 2) * 74, y: v.h * 0.44 + Math.floor(i / 2) * 78 })); }

  // mud spots: more mud when the horse is less clean
  makeSpots() {
    const h = this.horse, n = Math.max(0, Math.round((100 - h.clean) / 7));
    let seed = (h.rides + 1) * 97 + h.id.length * 13;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    this.spots = [];
    for (let i = 0; i < n; i++) {
      const leg = i % 4 === 3;
      if (leg) { const hv = PARTS.hooves[i % 4]; this.spots.push({ x: hv.x + (rnd() - 0.5) * 6, y: -16 - rnd() * 34, r: 5 + rnd() * 3, gone: 0, c: '#6B4528' }); continue; }
      const a = rnd() * Math.PI * 2, rr2 = Math.sqrt(rnd()) * 0.8;
      this.spots.push({ x: Math.cos(a) * 46 * rr2, y: -80 + Math.sin(a) * 21 * rr2, r: 6 + rnd() * 5, gone: 0, c: rnd() < 0.5 ? '#7A5233' : '#8C6A45' });
    }
  }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    this.hudNode = el(`<div class="gd-hud hs-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">⬅</button>
        <span class="gd-pill gd-coins">🪙 <b></b></span>
        <span class="gd-pill hs-name"></span>
        <span class="grow"></span>
        <button class="gd-b" data-a="horses">🐴 <span>Horses</span></button>
        <button class="gd-b" data-a="style">🎀 <span>Style</span></button>
      </div>
      <div class="hs-bar">
        ${TOOLS.map(t => `<button class="gd-b hs-tool" data-a="tool" data-t="${t.id}" aria-label="${t.name}">${t.icon} <span>${t.name}</span></button>`).join('')}
        <button class="gd-b hs-go" data-a="ride">🏇 <span>Ride</span></button>
        <button class="gd-b hs-go" data-a="shows">🏅 <span>Shows</span></button>
      </div>
      <div class="gd-hint hs-hint"></div>
    </div>`);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      Audio.sfx('click');
      const a = b.dataset.a;
      if (a === 'back') return this.ride ? this.endRide(true) : this.back();
      if (this.ride) return;
      ({ tool: () => this.setTool(b.dataset.t), horses: () => this.openHorses(), style: () => this.toggleStyle(), ride: () => this.openRides(), shows: () => this.openShows() })[a]?.();
    });
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
    this.updateHud();
  }
  updateHud() {
    const n = this.hudNode; if (!n) return;
    n.querySelector('.gd-coins b').textContent = Save.data.coins.toLocaleString('en-GB');
    n.querySelector('.hs-name').textContent = `${S.moodFace(this.horse)} ${this.horse.name}`;
    n.querySelectorAll('.hs-tool').forEach(b => b.classList.toggle('on', b.dataset.t === this.tool));
    const t = TOOLS.find(x => x.id === this.tool);
    n.querySelector('.hs-hint').textContent = this.ride ? '' : t ? t.hint : `Tap ${this.horse.name}'s head for a pat 💕 · pick a tool below`;
    n.classList.toggle('riding', !!this.ride);
  }
  setTool(id) {
    this.tool = this.tool === id ? null : id;
    this.wash = this.tool === 'wash' ? { phase: 'soap', bubbles: [] } : null;
    this.updateHud();
    if (this.tool === 'brush' && !this.spots.some(d => d.gone < 1)) toast(`✨ ${this.horse.name} is already sparkly clean!`, 'good');
    if (this.tool === 'feed' && this.horse.full >= 100) toast(`😋 ${this.horse.name} is full right now`, 'good');
    if (this.tool === 'hooves' && this.horse.hooves) toast('🦶 The hooves are already clean today', 'good');
  }
  reward(task, coins, x, y) {
    const c = S.careReward(this.s, task, coins);
    this.s.total++;
    if (c) { Economy.add(c); this.float(`+${c} 🪙`, x, y, '#FFD84D'); }
    Save.write(); this.updateHud();
  }
  float(txt, x, y, color = '#fff') { this.fx.push({ kind: 'txt', txt, x, y, vy: -50, life: 1.4, color }); }

  // ---------- input ----------
  key(e, down) {
    if (e.target?.tagName === 'INPUT') return;
    if (this.ride) {
      if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); if (down && !e.repeat) this.jump(); }
      if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); this.gallop(down, e.repeat); }
      if (down && e.key === 'Escape') { const ov = document.querySelector('#screens .overlay:not(.closing)'); if (!ov) this.endRide(true); }
      return;
    }
    if (!down) return;
    if (e.key === 'Escape') {
      const ov = document.querySelector('#screens .overlay:not(.closing)');
      if (ov) ov.querySelector('[data-x]')?.click(); else if (this.drawer) this.toggleStyle(false); else this.back();
    }
  }
  down(e) {
    if (this.blocked()) return;
    Audio.unlock();
    const p = this.pt(e);
    if (this.ride) { if (!e.target.closest?.('button')) this.jump(); return; }
    this.ptr = { id: e.pointerId, last: p, moved: 0 };
    this.game.canvas.setPointerCapture?.(e.pointerId);
    const h = this.horse;
    if (this.tool === 'feed') {
      const f = this.tray.find(f => Math.hypot(f.x - p.x, f.y - p.y) < 36);
      if (f) { this.drag = { food: f, x: p.x, y: p.y }; Audio.sfx('tap'); return; }
    }
    if (this.tool === 'water') {
      const b = this.bucket;
      if (p.x > b.x - 50 && p.x < b.x + 50 && p.y > b.y - 90 && p.y < b.y + 10) { this.drink(); return; }
    }
    if (this.tool === 'hooves') {
      let i = -1, best = 34;
      PARTS.hooves.forEach((hv, k) => { if (this.picked?.has(k)) return; const q = this.toScreen(hv), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < best) { best = d; i = k; } });
      if (i >= 0) { this.pickHoof(i); return; }
    }
    // a pat on the head
    const hd = this.toScreen(PARTS.head);
    if (!this.tool || ['feed', 'water', 'hooves'].includes(this.tool)) {
      if (Math.hypot(hd.x - p.x, hd.y - p.y) < 60) { this.pat(); return; }
    }
    this.scrub(p, 0);
  }
  move(e) {
    if (!this.ptr || this.ptr.id !== e.pointerId) { this.hover = this.pt(e); return; }
    const p = this.pt(e), d = Math.hypot(p.x - this.ptr.last.x, p.y - this.ptr.last.y);
    this.ptr.moved += d; this.ptr.last = p; this.hover = p;
    if (this.drag) { this.drag.x = p.x; this.drag.y = p.y; return; }
    this.scrub(p, d);
  }
  up(e) {
    if (this.ride) { return; }
    if (!this.ptr || this.ptr.id !== e.pointerId) return;
    if (this.drag) {
      const m = this.toScreen(PARTS.mouth), f = this.drag.food;
      if (Math.hypot(this.drag.x - m.x, this.drag.y - m.y) < 80 || this.ptr.moved < 10) this.feed(f);
      this.drag = null;
    }
    this.ptr = null;
  }

  // ---------- care ----------
  scrub(p, d) {
    const q = this.toLocal(p), h = this.horse;
    if (this.tool === 'brush') {
      const live = this.spots.filter(s => s.gone < 1);
      if (!live.length) { if (d > 0 && Math.random() < 0.05) { this.love = Math.max(this.love, 0.6); } return; }
      for (const s of live) if (Math.hypot(s.x - q.x, s.y - q.y) < s.r + 16) {
        s.gone = Math.min(1, s.gone + Math.max(0.12, d / 40));
        if (Math.random() < 0.5) this.fx.push({ kind: 'dust', x: p.x, y: p.y, vx: (Math.random() - 0.5) * 80, vy: -30 - Math.random() * 40, life: 0.6, color: s.c });
        if (s.gone >= 1) Audio.sfx('pop');
      }
      if (d > 0 && Math.random() < 0.25) Audio.sfx('tap');
      if (!this.spots.some(s => s.gone < 1)) this.allClean('brush', 8);
    } else if (this.tool === 'wash' && this.wash) {
      const inBody = ((q.x) / 56) ** 2 + ((q.y + 80) / 29) ** 2 < 1;
      const W = this.wash;
      if (W.phase === 'soap') {
        if (!inBody) return;
        const last = W.bubbles[W.bubbles.length - 1];
        if (!last || Math.hypot(last.x - q.x, last.y - q.y) > 10) {
          W.bubbles.push({ x: q.x, y: q.y, r: 5 + Math.random() * 6, life: 1 });
          if (W.bubbles.length % 3 === 0) Audio.sfx('slime');
        }
        for (const s of this.spots) if (Math.hypot(s.x - q.x, s.y - q.y) < s.r + 12) s.gone = Math.max(s.gone, 0.6);
        if (W.bubbles.length >= 22) { W.phase = 'rinse'; Audio.sfx('chime'); toast('🚿 So bubbly! Now rinse the bubbles off', 'good'); }
      } else {
        for (let i = 0; i < 2; i++) this.fx.push({ kind: 'drop', x: p.x + (Math.random() - 0.5) * 20, y: p.y - 30, vx: (Math.random() - 0.5) * 40, vy: 160 + Math.random() * 80, life: 0.5, color: '#7FC8FF' });
        for (const b of W.bubbles) if (Math.hypot(b.x - q.x, b.y - q.y) < 26) b.pop = true;
        const before = W.bubbles.length;
        W.bubbles = W.bubbles.filter(b => !b.pop);
        if (W.bubbles.length < before && Math.random() < 0.5) Audio.sfx('drip');
        if (!W.bubbles.length) { this.wash = null; this.allClean('wash', 10); this.tool = null; this.updateHud(); }
      }
    }
  }
  allClean(task, coins) {
    const h = this.horse;
    for (const s of this.spots) s.gone = 1;
    S.clean(h, 100); h.love = Math.min(100, h.love + 2);
    this.sparkle = 2.2; this.love = 2;
    Audio.sfx('twinkle'); setTimeout(() => !this.exited && Audio.sfx('neigh'), 400);
    toast(`✨ ${h.name} is sparkly clean!`, 'gold');
    const hd = this.toScreen(PARTS.head);
    this.reward(task, coins, hd.x, hd.y - 40);
  }
  feed(f) {
    const h = this.horse, r = S.feed(h, f.id), m = this.toScreen(PARTS.mouth);
    if (!r.ok) { toast(`😋 ${h.name} is full! Try again after a ride`, 'good'); Audio.sfx('oops'); return; }
    this.anim = 'eat'; this.animT = 1.6;
    Audio.sfx('crunch'); setTimeout(() => !this.exited && Audio.sfx('nom'), 300);
    if (r.fav) { this.love = 1.6; this.float(`${f.icon} Favourite!`, m.x, m.y - 30, '#FF8FB1'); }
    this.reward('feed', 6, m.x, m.y - 60);
  }
  drink() {
    const h = this.horse, b = this.bucket;
    if (!S.water(h)) { toast(`💧 ${h.name} isn't thirsty right now`, 'good'); return; }
    this.anim = 'eat'; this.animT = 1.8; this.bucketFill = 1;
    Audio.sfx('splash'); setTimeout(() => !this.exited && Audio.sfx('gulp'), 500);
    this.reward('water', 6, b.x, b.y - 100);
  }
  pickHoof(i) {
    const h = this.horse; this.picked ||= new Set();
    if (h.hooves || this.picked.has(i)) return;
    this.picked.add(i);
    const q = this.toScreen(PARTS.hooves[i]);
    Audio.sfx('tink');
    for (let k = 0; k < 5; k++) this.fx.push({ kind: 'dust', x: q.x, y: q.y - 8, vx: (Math.random() - 0.5) * 140, vy: -80 - Math.random() * 60, life: 0.7, color: '#9A9AA2' });
    if (this.picked.size >= 4) { h.hooves = true; this.picked = null; Audio.sfx('chime'); toast('🦶 All four hooves are clean!', 'good'); this.reward('hooves', 6, q.x, q.y - 60); }
  }
  pat() {
    const hd = this.toScreen(PARTS.head);
    this.love = 1.5; this.horse.love = Math.min(100, this.horse.love + 1);
    Audio.sfx(Math.random() < 0.5 ? 'neigh' : 'snort');
    this.reward('pat', 2, hd.x, hd.y - 50);
  }

  // ---------- 🎀 style drawer ----------
  toggleStyle(open = !this.drawer, slot = this.styleSlot || 'saddle') {
    this.drawer?.remove(); this.drawer = null; this.dw = 0;
    if (!open) return;
    this.styleSlot = slot;
    const h = this.horse, s = this.s;
    const items = S.TACK[slot].map(t => {
      const own = s.owned[slot].includes(t.id), on = h.tack[slot] === t.id;
      const sw = t.c ? `<i class="hs-sw" style="background:${t.c === 'rainbow' ? 'linear-gradient(90deg,#FF6B6B,#FFE066,#7CE8A3,#7FC8FF,#B79CFF)' : t.c}"></i>` : '';
      return `<button class="hs-item ${on ? 'on' : ''}" data-id="${t.id}">${sw}<b>${esc(t.name)}</b><small>${on ? '✓ On' : own ? 'Wear' : `🪙 ${t.price}`}</small></button>`;
    }).join('');
    this.drawer = el(`<div class="sq-drawer hs-drawer">
      <div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">🎀 Style ${esc(h.name)}</h3><button class="gd-b round" data-a="close" aria-label="Close">✕</button></div>
      <div class="hs-tabs">${S.TACK_SLOTS.map(t => `<button class="hs-tab ${t.key === slot ? 'on' : ''}" data-slot="${t.key}">${t.icon} ${t.name}</button>`).join('')}</div>
      <div class="hs-items">${items}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn small ${h.braids ? 'green' : 'ghost'}" data-a="braids">🪢 Braids ${h.braids ? 'on' : 'off'}</button><button class="btn small ghost" data-a="rename">✏️ Rename</button></div>
    </div>`);
    this.drawer.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      Audio.sfx('click');
      if (b.dataset.a === 'close') return this.toggleStyle(false);
      if (b.dataset.a === 'braids') { h.braids = !h.braids; Save.write(); Audio.sfx('magic'); return this.toggleStyle(true, slot); }
      if (b.dataset.a === 'rename') return this.rename();
      if (b.dataset.slot) return this.toggleStyle(true, b.dataset.slot);
      if (b.dataset.id) {
        const r = S.buyTack(s, slot, b.dataset.id, Save.data.coins);
        if (!r.ok) { Audio.sfx('oops'); toast(`🪙 You need ${r.need} more coins. Ride and look after ${h.name} to earn them!`, 'bad'); return; }
        if (r.cost) { Economy.spend(r.cost); Audio.sfx('coin'); toast(`🎀 New ${S.TACK_SLOTS.find(x => x.key === slot).name.toLowerCase()}!`, 'gold'); }
        h.tack[slot] = b.dataset.id; this.sparkle = 1; Audio.sfx('magic'); Save.write(); this.updateHud();
        this.toggleStyle(true, slot);
      }
    });
    document.getElementById('screens').appendChild(this.drawer);
    this.drawer.classList.add('in');
  }
  rename() {
    const h = this.horse;
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:420px"><h2>✏️ Name your horse</h2>
      <input class="hs-input" maxlength="14" value="${esc(h.name)}" aria-label="Horse name"><div class="spacer"></div>
      <div class="row"><button class="btn ghost" data-x>Cancel</button><button class="btn green" data-ok>Save</button></div></div></div>`);
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    node.querySelector('[data-ok]').onclick = () => {
      const v = node.querySelector('input').value.replace(/[<>]/g, '').trim().slice(0, 14);
      if (v) { h.name = v; Save.write(); this.updateHud(); }
      UI.close(node); this.toggleStyle(true);
    };
    UI.overlay(node);
    setTimeout(() => node.querySelector('input')?.focus(), 50);
  }

  // ---------- 🐴 horses ----------
  openHorses() {
    this.toggleStyle(false);
    const s = this.s;
    const cards = S.BREEDS.map(b => {
      const i = s.horses.findIndex(h => h.id === b.id), own = i >= 0, cur = i === s.cur;
      const price = this.little && b.horn ? 300 : b.price;
      return `<div class="hs-card ${cur ? 'on' : ''}"><canvas width="180" height="150" data-h="${b.id}"></canvas><b>${esc(own ? s.horses[i].name : b.name)}</b><small>${esc(b.kind)}</small>
        ${cur ? '<span class="hs-tag">✓ Riding</span>' : own ? `<button class="btn small green" data-pick="${i}">Choose</button>` : `<button class="btn small" data-buy="${b.id}">🪙 ${price}</button>`}</div>`;
    }).join('');
    const node = el(`<div class="screen overlay"><div class="panel has-close hs-panel"><button class="close-x" data-x aria-label="Close">✕</button><h2>🐴 Your horses</h2>
      <p class="muted" style="margin:0 0 8px">Choose a horse to look after and ride, or welcome a new one to the stable.</p><div class="hs-cards">${cards}</div></div></div>`);
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pick) { s.cur = +b.dataset.pick; Save.write(); Audio.sfx('neigh'); UI.close(node); this.afterSwap(); }
      if (b.dataset.buy) {
        const br = S.breed(b.dataset.buy), price = this.little && br.horn ? 300 : br.price;
        if (Save.data.coins < price) { Audio.sfx('oops'); toast(`🪙 ${br.name} costs ${price}. You need ${price - Save.data.coins} more!`, 'bad'); return; }
        const r = S.buyHorse(s, br.id, Infinity);
        if (r.ok) { Economy.spend(price); Audio.sfx('fanfare'); toast(`🎉 Welcome to the stable, ${br.name}!`, 'gold'); Save.write(); UI.close(node); this.afterSwap(); }
      }
    });
    UI.overlay(node);
    requestAnimationFrame(() => node.querySelectorAll('canvas[data-h]').forEach(cv => {
      const x = cv.getContext('2d'), own = s.horses.find(h => h.id === cv.dataset.h);
      drawHorse(x, 84, 140, 1, own || S.newHorse(cv.dataset.h), { scale: 0.85, tack: !!own });
    }));
  }
  afterSwap() { this.picked = null; this.wash = null; this.tool = null; this.makeSpots(); this.updateHud(); this.sparkle = 1.2; }

  // ---------- 🏇 rides & 🏅 shows menus ----------
  openRides() {
    this.toggleStyle(false);
    const s = this.s;
    const rows = S.TRAILS.map((tr, i) => {
      const open = S.trailOpen(s, i), best = s.best['trail-' + tr.id];
      return `<button class="hs-row ${open ? '' : 'locked'}" data-trail="${i}"><span class="hs-ic">${open ? tr.icon : '🔒'}</span><span><b>${esc(tr.name)}</b><small>${open ? `${tr.len} m trail${best ? ` · best 🍎 ${best}` : ''}` : `Finish ${tr.need} trail${tr.need > 1 ? 's' : ''} to open`}</small></span></button>`;
    }).join('');
    const node = el(`<div class="screen overlay"><div class="panel has-close hs-panel"><button class="close-x" data-x aria-label="Close">✕</button><h2>🏇 Go for a ride</h2>
      <p class="muted" style="margin:0 0 8px">Tap (or Space) to jump the logs, hold 🏇 GALLOP to go faster, grab the apples!</p>
      <div class="hs-rows">${rows}<button class="hs-row" data-race="1"><span class="hs-ic">🏁</span><span><b>Pony Race</b><small>Race 3 friends · tap GALLOP, but save some puff! ${s.racesWon ? `· 🏆 ${s.racesWon} wins` : ''}</small></span></button></div></div></div>`);
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.dataset.x !== undefined) return;
      if (b.dataset.trail) { const i = +b.dataset.trail; if (!S.trailOpen(s, i)) { Audio.sfx('oops'); toast('🔒 Finish more trail rides to open this one!', 'bad'); return; } UI.close(node); this.startRide('trail', S.TRAILS[i]); }
      if (b.dataset.race) { UI.close(node); this.startRide('race', { id: 'race', name: 'Pony Race', len: S.RACE_LEN }); }
    });
    UI.overlay(node);
  }
  openShows() {
    this.toggleStyle(false);
    const s = this.s, h = this.horse;
    const rows = S.SHOWS.map((sh, i) => {
      const open = S.showOpen(s, i), best = s.best['show-' + sh.id];
      return `<button class="hs-row ${open ? '' : 'locked'}" data-show="${i}"><span class="hs-ic">${open ? sh.icon : '🔒'}</span><span><b>${esc(sh.name)}</b><small>${open ? `Show jumping · ${sh.fences} fences${best ? ` · best ${S.ROSETTE[best].icon}` : ''}` : `Win a rosette in ${sh.need} class${sh.need > 1 ? 'es' : ''} first`}</small></span></button>`;
    }).join('');
    const r = s.rosettes;
    const node = el(`<div class="screen overlay"><div class="panel has-close hs-panel"><button class="close-x" data-x aria-label="Close">✕</button><h2>🏅 Horse Show</h2>
      <p class="muted" style="margin:0 0 8px">Your rosettes: 🥇 ${r.gold} · 🥈 ${r.silver} · 🥉 ${r.bronze} · 🎗️ ${r.blue}</p>
      <div class="hs-rows"><button class="hs-row" data-turnout="1"><span class="hs-ic">✨</span><span><b>Best Turned Out</b><small>The judge checks how clean, happy and smart ${esc(h.name)} looks${s.turnoutDay === S.today() ? ' · judged today' : ''}</small></span></button>${rows}</div></div></div>`);
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.dataset.x !== undefined) return;
      if (b.dataset.turnout) { UI.close(node); this.judge(); }
      if (b.dataset.show) { const i = +b.dataset.show; if (!S.showOpen(s, i)) { Audio.sfx('oops'); toast('🔒 Win a rosette in an easier class first!', 'bad'); return; } UI.close(node); this.startRide('show', S.SHOWS[i]); }
    });
    UI.overlay(node);
  }
  judge() {
    const s = this.s, h = this.horse, score = S.turnout(h), kind = S.turnoutRosette(score), R = S.ROSETTE[kind];
    const first = s.turnoutDay !== S.today();
    const coins = first ? R.coins : 0;
    if (first) { s.turnoutDay = S.today(); s.rosettes[kind]++; Economy.add(coins); }
    Save.write(); this.updateHud();
    Audio.sfx('fanfare');
    const tips = [];
    if (h.clean < 90) tips.push('🪮 a good brush or 🧽 wash');
    if (!h.hooves) tips.push('🦶 clean hooves');
    if (!h.braids) tips.push('🪢 braids');
    if (h.tack.ribbon === 'none') tips.push('🎀 mane bows');
    if (h.full < 70 || h.drink < 70) tips.push('🍎 food and 💧 water');
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:440px"><h2>✨ Best Turned Out</h2>
      <div style="font-size:54px;line-height:1.1">${R.icon}</div><p><b>${esc(R.name)}</b> · the judge gave ${esc(h.name)} <b>${score}/100</b></p>
      ${coins ? `<p>🪙 +${coins} coins</p>` : '<p class="muted">You can win coins here once a day.</p>'}
      ${tips.length && kind !== 'gold' ? `<p class="muted">Judge's tip: try ${tips.slice(0, 2).join(' and ')}!</p>` : '<p>"What a beautiful horse!" 🌟</p>'}
      <div class="spacer"></div><button class="btn green" data-x>Yay!</button></div></div>`);
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    UI.overlay(node);
  }

  // ---------- 🏇 riding ----------
  startRide(kind, def) {
    this.tool = null; this.wash = null; this.drag = null;
    const v = this.game.view, len = def.len ? def.len * PX : (def.fences + 1) * def.gap + 500;
    const r = this.ride = { kind, def, x: 0, len, y: 0, vy: 0, speed: 0, t: 0, faults: 0, apples: 0, coins: 0, stop: 0, gal: false, boost: 0, stamina: 100, obs: [], items: [], rivals: [], perfect: 0, msg: null, finished: 0 };
    let seed = 7 + def.id.length * 31 + Math.floor(Math.random() * 1000);
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    if (kind === 'trail') {
      for (let x = 900; x < len - 600; x += 520 + rnd() * 420) {
        const k = rnd();
        r.obs.push(k < 0.45 ? { x, type: 'log', w: 60, h: 30 } : k < 0.75 ? { x, type: 'bale', w: 54, h: 42 } : { x, type: 'puddle', w: 110, h: 0 });
        r.items.push({ x: x + 220 + rnd() * 80, y: rnd() < 0.5 ? 20 : 90 + rnd() * 40, type: rnd() < 0.6 ? 'apple' : 'coin' });
        if (rnd() < 0.5) for (let k2 = 0; k2 < 3; k2++) r.items.push({ x: x - 40 + k2 * 40, y: 120 + Math.sin(k2 / 2 * Math.PI) * 30, type: 'coin' });
      }
    } else if (kind === 'show') {
      def.h.forEach((hh, i) => r.obs.push({ x: 700 + i * def.gap, type: 'fence', w: 30, h: 30 + hh * 14, lvl: hh, n: i + 1 }));
    } else {
      for (let x = 1100; x < len - 500; x += 780 + rnd() * 260) r.obs.push({ x, type: 'hurdle', w: 26, h: 34 });
      const base = this.little ? 255 : this.pro ? 345 : 305;
      r.rivals = S.RIVALS.map((rv, i) => ({ ...rv, x: -40 - i * 30, speed: base + i * 12, seed: rnd() * 10, y: 0, vy: 0, done: 0, lane: i }));
    }
    r.speed = kind === 'show' ? (this.little ? 290 : 330) : kind === 'race' ? 240 : 300;
    this.buildRideHud();
    this.updateHud();
    Audio.music('stables'); Audio.sfx('neigh');
    setTimeout(() => !this.exited && this.ride === r && Audio.sfx('gallop'), 300);
    const tip = kind === 'show' ? (this.little ? '🐴 Your horse jumps by itself. Enjoy the ride!' : 'Tap JUMP just before each fence. Too early or late knocks a pole!')
      : kind === 'race' ? 'Tap 🏇 GALLOP to speed up. Keep an eye on the puff bar! Jump the hurdles.' : 'Jump the logs and bales, splash through puddles, grab apples 🍎';
    r.msg = { txt: tip, t: 3.2 };
  }
  buildRideHud() {
    this.rideNode?.remove();
    const r = this.ride;
    this.rideNode = el(`<div class="hs-ride">
      <button class="hs-big jump" data-r="jump" aria-label="Jump">⬆<small>JUMP</small></button>
      ${r.kind !== 'show' ? `<button class="hs-big gal" data-r="gal" aria-label="Gallop">🏇<small>GALLOP</small></button>` : ''}
    </div>`);
    const gal = this.rideNode.querySelector('[data-r="gal"]');
    this.rideNode.querySelector('[data-r="jump"]').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.unlock(); this.jump(); });
    if (gal) {
      gal.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); gal.classList.add('down'); this.gallop(true, false); });
      const off = () => { gal.classList.remove('down'); this.gallop(false); };
      gal.addEventListener('pointerup', off); gal.addEventListener('pointerleave', off); gal.addEventListener('pointercancel', off);
    }
    this.hudNode.appendChild(this.rideNode);
  }
  jump() {
    const r = this.ride; if (!r || r.done || r.y > 0.5 || r.stop > 0) return;
    if (r.kind === 'show') this.gradeJump();
    r.vy = JUMP; r.y = 0.6; Audio.sfx('jump');
  }
  gallop(down, repeat) {
    const r = this.ride; if (!r || r.done) return;
    if (r.kind === 'race') {
      if (!down || repeat) return;
      if (r.stamina >= 8) { r.boost = Math.min(240, r.boost + 52); r.stamina -= 8; } else { r.boost = Math.min(240, r.boost + 10); r.msg = { txt: '😮‍💨 Out of puff! Slow down for a moment', t: 1.2 }; }
      if (Math.random() < 0.4) Audio.sfx('gallop');
    } else r.gal = down;
  }
  // show jumping: was the take-off in the right spot?
  gradeJump() {
    const r = this.ride, ideal0 = r.speed * AIR / 2, f = r.obs.find(o => o.type === 'fence' && !o.judged && o.x - r.x > -10 && o.x - r.x < ideal0 + 160);
    if (!f) return;
    const ideal = r.speed * AIR / 2, dist = (f.x - r.x) - ideal;
    const win = this.little ? 9999 : this.pro ? 45 : 70;
    const g = S.jumpGrade(dist, win);
    f.judged = true;
    if (g === 'knock') { f.knock = true; } else if (g === 'perfect') { r.perfect++; r.msg = { txt: '🌟 Perfect take-off!', t: 0.9 }; }
    else r.msg = { txt: '👍 Good jump!', t: 0.7 };
  }

  updateRide(dt) {
    const r = this.ride, v = this.game.view;
    r.t += dt;
    if (r.msg) { r.msg.t -= dt; if (r.msg.t <= 0) r.msg = null; }
    if (r.done) { r.speed *= 0.96; r.x += r.speed * dt; return; }
    // speed
    let sp = r.speed;
    if (r.kind === 'trail') sp = r.gal ? 440 : 300;
    if (r.kind === 'race') { r.boost = Math.max(0, r.boost - 95 * dt); r.stamina = Math.min(100, r.stamina + 15 * dt); sp = 235 + r.boost; }
    if (r.stop > 0) { r.stop -= dt; sp = r.stop > 0.25 ? 0 : 120; }
    r.cur = sp;
    r.x += sp * dt;
    // jump arc
    if (r.y > 0 || r.vy > 0) { r.y += r.vy * dt; r.vy -= G * dt; if (r.y <= 0) { r.y = 0; r.vy = 0; Audio.sfx('thunk'); } }
    // obstacles
    const hx0 = r.x - 20, hx1 = r.x + 30;
    for (const o of r.obs) {
      if (o.passed) continue;
      if (r.kind === 'show') {
        if (!o.judged && this.little && o.x - r.x <= r.speed * AIR / 2 && r.y === 0) this.jump();
        if (!o.judged && o.x - r.x < 14 && r.y === 0) { // refusal
          o.judged = true; o.refused = true; r.faults += 4; r.stop = 0.9; r.x = o.x - 60; Audio.sfx('snort');
          r.msg = { txt: `😮 Refusal at fence ${o.n}! Jump a bit earlier`, t: 1.4 };
          setTimeout(() => { if (this.ride === r && !r.done) { r.vy = JUMP; r.y = 0.6; } }, 900);
        }
        if (o.x < r.x - 30) {
          o.passed = true;
          if (o.knock) { r.faults += 4; o.fallT = 0; Audio.sfx('clank'); r.msg = { txt: `💥 Pole down at fence ${o.n}`, t: 1 }; }
          else if (!o.refused) Audio.sfx('pop');
        }
        continue;
      }
      if (this.little && r.y === 0 && o.type !== 'puddle' && !o.hit && o.x - r.x < 112 && o.x - r.x > 60) this.jump();
      if (o.x + o.w / 2 < hx0) { o.passed = true; continue; }
      if (o.x - o.w / 2 > hx1) continue;
      if (o.type === 'puddle') { if (r.y < 4 && !o.splash) { o.splash = true; Audio.sfx('splash'); for (let k = 0; k < 10; k++) this.fx.push({ kind: 'drop', ride: true, x: v.w * 0.3 + (Math.random() - 0.5) * 60, y: v.h * 0.78 - 4, vx: (Math.random() - 0.5) * 200, vy: -160 - Math.random() * 120, g: 600, life: 0.7, color: '#8C6A45' }); r.muddy = (r.muddy || 0) + 1; } continue; }
      if (r.y < o.h && !o.hit) {
        o.hit = true; r.stop = 0.55; r.boost = 0; Audio.sfx('bonk');
        r.msg = { txt: o.type === 'hurdle' ? '😵 Stumbled! Jump the hurdles' : '✋ Whoa! Jump over it next time', t: 1.2 };
        if (r.kind === 'trail') r.x = o.x - o.w / 2 - 60;
      }
    }
    // items
    for (const it of r.items) {
      if (it.got || Math.abs(it.x - (r.x + 20)) > 40) continue;
      const hy = r.y + 40;
      if (Math.abs(it.y - hy) < 52) {
        it.got = true;
        if (it.type === 'apple') { r.apples++; Audio.sfx('crunch'); } else { r.coins++; Audio.sfx('coin'); }
      }
    }
    // rivals
    for (const rv of r.rivals) {
      if (rv.done) { rv.x += 120 * dt; continue; }
      const gap = rv.x - r.x;
      let s2 = rv.speed + Math.sin(r.t * 0.7 + rv.seed) * 28;
      if (gap > 320) s2 *= 0.86; if (gap < -420) s2 *= 1.12;
      rv.x += s2 * dt;
      const hd = r.obs.find(o => !o.rvPast?.[rv.lane] && o.x - rv.x < 150 && o.x - rv.x > 100);
      if (hd && rv.y === 0) { rv.vy = JUMP; rv.y = 0.5; (hd.rvPast ||= {})[rv.lane] = true; }
      if (rv.y > 0) { rv.y += rv.vy * dt; rv.vy -= G * dt; if (rv.y <= 0) { rv.y = 0; rv.vy = 0; } }
      if (rv.x >= r.len) rv.done = ++r.finished;
    }
    if (r.x >= r.len) this.finishRide();
  }

  finishRide() {
    const r = this.ride; r.done = true;
    const s = this.s, h = this.horse;
    let coins = 0, title = '', lines = [], rose = null;
    if (r.kind === 'trail') {
      coins = S.trailCoins(r.apples, r.coins, r.def.len);
      const key = 'trail-' + r.def.id; s.best[key] = Math.max(s.best[key] || 0, r.apples);
      if (!s.trailsDone.includes(r.def.id)) s.trailsDone.push(r.def.id);
      title = `🏁 ${r.def.name} done!`; lines = [`🍎 Apples: <b>${r.apples}</b>`, `🪙 Trail coins: <b>${r.coins}</b>`];
      h.full = Math.min(100, h.full + r.apples * 2);
    } else if (r.kind === 'show') {
      rose = S.rosetteFor(r.faults); coins = S.ROSETTE[rose].coins + r.perfect * 2;
      const key = 'show-' + r.def.id, order = ['blue', 'bronze', 'silver', 'gold'];
      if (!s.best[key] || order.indexOf(rose) > order.indexOf(s.best[key])) s.best[key] = rose;
      if (rose !== 'blue' && !s.showsDone.includes(r.def.id)) s.showsDone.push(r.def.id);
      title = `${S.ROSETTE[rose].icon} ${S.ROSETTE[rose].name}!`;
      lines = [r.faults ? `Faults: <b>${r.faults}</b> (4 for each pole or refusal)` : '🌟 <b>A clear round!</b> No faults at all!', `⏱️ Time: <b>${r.t.toFixed(1)} s</b>`, r.perfect ? `✨ Perfect take-offs: <b>${r.perfect}</b>` : ''];
    } else {
      const place = 1 + r.rivals.filter(rv => rv.done).length;
      rose = S.placeRosette(place); coins = S.placeCoins(place);
      if (place === 1) s.racesWon++;
      title = place === 1 ? '🏆 You won the race!' : `${['', '🥇', '🥈', '🥉', '🎗️'][place]} You came ${['', '1st', '2nd', '3rd', '4th'][place]}!`;
      lines = [place === 1 ? `${esc(h.name)} is the fastest pony on the island!` : 'Tip: tap GALLOP in bursts, so you never run out of puff.'];
    }
    if (rose) s.rosettes[rose]++;
    // a ride makes your horse muddy, hungry and thirsty (gently)
    h.clean = Math.max(20, h.clean - 16 - (r.muddy || 0) * 4); h.full = Math.max(25, h.full - 10); h.drink = Math.max(25, h.drink - 16); h.rides++;
    coins += r.coins;
    Economy.add(coins); s.total++;
    Save.write();
    Audio.sfx('fanfare');
    setTimeout(() => {
      if (this.exited || this.ride !== r) return;
      const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:460px"><h2>${title}</h2>
        ${rose ? `<canvas width="90" height="110" class="hs-rose"></canvas>` : ''}
        ${lines.filter(Boolean).map(l => `<p style="margin:4px 0">${l}</p>`).join('')}
        <p style="margin:6px 0">🪙 <b>+${coins}</b> coins</p>
        <p class="muted" style="margin:4px 0">${esc(h.name)} is a bit muddy and hungry now. Time for some care! 🪮🍎💧</p>
        <div class="spacer"></div><div class="row"><button class="btn ghost" data-again>🔁 Again</button><button class="btn green" data-x>🐴 Stable</button></div></div></div>`);
      node.querySelector('[data-x]').onclick = () => { UI.close(node); this.endRide(); };
      node.querySelector('[data-again]').onclick = () => { UI.close(node); const k = r.kind, d = r.def; this.endRide(); this.startRide(k, d); };
      UI.overlay(node);
      const cv = node.querySelector('.hs-rose'); if (cv) drawRosette(cv.getContext('2d'), 45, 34, rose, 26);
    }, 1200);
  }
  endRide(quit) {
    this.rideNode?.remove(); this.rideNode = null; this.ride = null;
    this.makeSpots(); this.picked = null; this.updateHud();
    if (quit) Audio.sfx('boop');
  }

  // ---------- loop ----------
  update(dt) {
    super.update(dt);
    if (this.ride) this.updateRide(dt);
    if (this.animT > 0) { this.animT -= dt; if (this.animT <= 0) this.anim = 'idle'; }
    this.love = Math.max(0, this.love - dt); this.sparkle = Math.max(0, this.sparkle - dt);
    if (this.bucketFill) this.bucketFill = Math.max(0, this.bucketFill - dt * 0.2);
    for (const f of this.fx) { f.life -= dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; if (f.g) f.vy += f.g * dt; }
    this.fx = this.fx.filter(f => f.life > 0);
    if (this.wash) for (const b of this.wash.bubbles) b.r += Math.sin(this.t * 4 + b.x) * 0.02;
    if (Math.floor(this.t) !== this.lastSec) { this.lastSec = Math.floor(this.t); if (!this.ride) this.updateHud(); }
  }

  draw(ctx) {
    if (this.ride) return this.drawRide(ctx);
    const v = this.game.view, w = v.w, h = v.h, gy = this.groundY, hr = this.horse;
    drawStall(ctx, w, h, this.t, gy);
    // bucket
    const b = this.bucket;
    ctx.save(); ctx.translate(b.x, b.y); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.fillStyle = '#9FB3C8'; ctx.beginPath(); ctx.moveTo(-34, -70); ctx.lineTo(34, -70); ctx.lineTo(26, 0); ctx.lineTo(-26, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = this.bucketFill || hr.drink >= 60 ? '#5EC8F2' : '#8FA9BF'; ell(ctx, 0, -70, 34, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -70, 30, Math.PI, 0); ctx.stroke();
    if (this.tool === 'water') { ctx.globalAlpha = 0.5 + Math.sin(this.t * 5) * 0.3; ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 5; rr(ctx, -46, -86, 92, 96, 14); ctx.stroke(); ctx.globalAlpha = 1; }
    ctx.restore();
    // horse
    drawHorse(ctx, this.hx, gy, this.t, hr, { scale: SC, anim: this.anim, dirt: this.spots, bubbles: this.wash?.bubbles, love: this.love, sparkle: this.sparkle });
    // hoof stones
    if (this.tool === 'hooves' && !hr.horse?.hooves && !hr.hooves) PARTS.hooves.forEach((hv, i) => {
      if (this.picked?.has(i)) return;
      const q = this.toScreen(hv);
      ctx.globalAlpha = 0.5 + Math.sin(this.t * 5 + i) * 0.3; ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 4; ell(ctx, q.x, q.y, 22, 12); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#8D8D96'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, q.x + 8, q.y - 6, 5, 4); ctx.fill(); ctx.stroke();
    });
    // food tray
    if (this.tool === 'feed') for (const f of this.tray) {
      if (this.drag?.food.id === f.id) continue;
      ctx.fillStyle = 'rgba(255,246,229,.95)'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; ell(ctx, f.x, f.y, 32, 32); ctx.fill(); ctx.stroke();
      text(ctx, f.icon, f.x, f.y + 2, { size: 34, stroke: null });
    }
    if (this.drag) text(ctx, this.drag.food.icon, this.drag.x, this.drag.y, { size: 46, stroke: null });
    // tool cursor
    if (this.hover && (this.tool === 'brush' || this.tool === 'wash') && !this.blocked()) {
      const icon = this.tool === 'brush' ? '🪮' : this.wash?.phase === 'rinse' ? '🚿' : '🧽';
      text(ctx, icon, this.hover.x + 10, this.hover.y - 10, { size: 40, stroke: null });
    }
    if (this.wash) {
      const k = this.wash.phase === 'soap' ? this.wash.bubbles.length / 22 : 1 - this.wash.bubbles.length / 22;
      this.meter(ctx, w / 2 - 110, 64, 220, k, this.wash.phase === 'soap' ? '🧽 Bubbles' : '🚿 Rinse', '#7FC8FF');
    }
    // needs
    const bars = [['🫧', hr.clean, '#7FD4FF'], ['🍎', hr.full, '#7CE8A3'], ['💧', hr.drink, '#5BA8FF']];
    bars.forEach(([ic, val, col], i) => this.meter(ctx, 14, 64 + i * 30, 120, val / 100, ic, col));
    text(ctx, hr.hooves ? '🦶 ✓' : '🦶 …', 30, 64 + 3 * 30 + 10, { size: 16, color: '#4A3B2A', stroke: null, align: 'left' });
    // effects
    for (const f of this.fx) {
      if (f.kind === 'txt') { ctx.globalAlpha = Math.min(1, f.life); text(ctx, f.txt, f.x, f.y, { size: 24, color: f.color }); ctx.globalAlpha = 1; }
      else { ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillStyle = f.color; ell(ctx, f.x, f.y, f.kind === 'drop' ? 3 : 4, f.kind === 'drop' ? 5 : 4); ctx.fill(); ctx.globalAlpha = 1; }
    }
  }
  meter(ctx, x, y, w, k, label, col) {
    ctx.fillStyle = 'rgba(255,246,229,.92)'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; rr(ctx, x, y, w, 22, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; rr(ctx, x + 30, y + 5, Math.max(0, (w - 38) * Math.max(0, Math.min(1, k))), 12, 6); ctx.fill();
    text(ctx, label, x + 15, y + 12, { size: 14, stroke: null });
  }

  drawRide(ctx) {
    const r = this.ride, v = this.game.view, w = v.w, h = v.h, gy = h * 0.78, px = w * 0.3;
    const def = r.kind === 'trail' ? r.def : r.kind === 'race' ? { sky: ['#9ED8FF', '#F0FAFF'], ground: '#8ED66B', far: '#BDE8B5', props: ['flag', 'tree', 'fence'] } : { sky: ['#A9DBFF', '#EEF8FF'], ground: '#E7C48A', far: '#7CC95A', props: ['flag'] };
    const g = ctx.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, def.sky[0]); g.addColorStop(1, def.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, gy);
    // far hills / sea
    ctx.fillStyle = def.far;
    if (r.kind === 'trail' && r.def.id === 'beach') ctx.fillRect(0, gy - 60, w, 60);
    else { ctx.beginPath(); ctx.moveTo(0, gy); for (let x = 0; x <= w + 40; x += 40) { const wx = x + r.x * 0.15; ctx.lineTo(x, gy - 70 - Math.sin(wx * 0.006) * 34 - Math.sin(wx * 0.017) * 12); } ctx.lineTo(w, gy); ctx.closePath(); ctx.fill(); }
    for (let i = 0; i < 4; i++) { const cx = ((i * 330 - r.x * 0.05) % (w + 300) + w + 300) % (w + 300) - 150; ctx.fillStyle = 'rgba(255,255,255,.9)'; ell(ctx, cx, 60 + (i % 2) * 34, 50, 16); ctx.fill(); ell(ctx, cx + 30, 52 + (i % 2) * 34, 30, 14); ctx.fill(); }
    // show arena: grandstand with a cheering crowd
    if (r.kind === 'show') {
      ctx.fillStyle = '#C9D4E3'; ctx.fillRect(0, gy - 120, w, 70); ctx.fillStyle = '#E25C5C'; ctx.fillRect(0, gy - 128, w, 10);
      for (let i = 0; i < w / 18; i++) { const cx = ((i * 18 - r.x * 0.3) % w + w) % w; ctx.fillStyle = ['#FF8FB1', '#FFD84D', '#7FC8FF', '#7CE8A3', '#B79CFF'][i % 5]; ell(ctx, cx, gy - 90 - (i % 3) * 12 - Math.abs(Math.sin(this.t * 6 + i)) * 3, 6, 6); ctx.fill(); }
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, gy - 50, w, 6);
    }
    // mid props
    const props = def.props;
    for (let k = -1; k < w / 160 + 2; k++) {
      const wx = Math.floor(r.x * 0.6 / 160) * 160 + k * 160, sx = wx - r.x * 0.6 + px - 100;
      const n = Math.abs(Math.floor(wx / 160)) % 7, type = props[n % props.length];
      if (n % 2) this.prop(ctx, type, sx, gy, n);
    }
    // ground
    ctx.fillStyle = def.ground; ctx.fillRect(0, gy, w, h - gy);
    ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let x = -((r.x) % 60); x < w; x += 60) ctx.fillRect(x, gy + 14, 30, 4);
    const sxOf = wx => px + (wx - r.x);
    // finish line
    const fx = sxOf(r.len);
    if (fx < w + 40) { for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#222' : '#fff'; ctx.fillRect(fx - 6, gy - 120 + i * 15, 12, 15); } text(ctx, '🏁', fx, gy - 140, { size: 34, stroke: null }); }
    // obstacles
    for (const o of r.obs) {
      const sx = sxOf(o.x); if (sx < -100 || sx > w + 100) continue;
      this.obstacle(ctx, o, sx, gy);
    }
    // items
    for (const it of r.items) {
      if (it.got) continue; const sx = sxOf(it.x); if (sx < -40 || sx > w + 40) continue;
      const y = gy - it.y - 10 + Math.sin(this.t * 4 + it.x) * 4;
      if (it.type === 'apple') text(ctx, '🍎', sx, y, { size: 28, stroke: null });
      else { ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ell(ctx, sx, y, 11 * Math.abs(Math.cos(this.t * 3 + it.x)) + 2, 11); ctx.fill(); ctx.stroke(); }
    }
    // rivals behind the player
    const hero = Save.data.hero ? { hero: Save.data.hero, cos: Save.data.cosmetics.equipped } : null;
    for (const rv of r.rivals) {
      const sx = sxOf(rv.x); if (sx < -150 || sx > w + 150) continue;
      drawHorse(ctx, sx, gy - 14 - rv.lane * 8 - rv.y, this.t + rv.seed, { id: ['toffee', 'misty', 'sultan'][rv.lane], tack: { saddle: 'black', pad: ['red', 'purple', 'green'][rv.lane], bridle: 'brown', ribbon: 'none', hat: 'none', blanket: 'none' } }, { scale: 0.85, anim: rv.y > 0 ? 'jump' : 'gallop', shadow: false });
      text(ctx, rv.name, sx, gy - 175 - rv.lane * 8 - rv.y, { size: 15, color: '#fff', width: 4 });
    }
    // player
    const anim = r.done ? 'walk' : r.y > 0 ? 'jump' : (r.cur || 0) > 30 ? 'gallop' : 'idle';
    drawHorse(ctx, px, gy - r.y, this.t, this.horse, { scale: 0.95, anim, rider: hero });
    // effects
    for (const f of this.fx) if (f.ride) { ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillStyle = f.color; ell(ctx, f.x, f.y, 4, 4); ctx.fill(); ctx.globalAlpha = 1; }
    // progress bar + info
    const bw = Math.min(420, w * 0.4), bx = w / 2 - bw / 2, by = 66;
    ctx.fillStyle = 'rgba(255,246,229,.92)'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; rr(ctx, bx, by, bw, 16, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7CE8A3'; rr(ctx, bx + 3, by + 3, (bw - 6) * Math.min(1, r.x / r.len), 10, 5); ctx.fill();
    for (const rv of r.rivals) { ctx.fillStyle = ['#E25C5C', '#9B6BE0', '#5DBB63'][rv.lane]; ell(ctx, bx + bw * Math.min(1, rv.x / r.len), by + 8, 5, 5); ctx.fill(); }
    text(ctx, '🐴', bx + bw * Math.min(1, r.x / r.len), by - 6, { size: 18, stroke: null });
    const info = r.kind === 'trail' ? `🍎 ${r.apples}   🪙 ${r.coins}` : r.kind === 'show' ? `Faults ${r.faults}   ⏱️ ${r.t.toFixed(1)}s` : `Puff`;
    text(ctx, info, w / 2, by + 34, { size: 18, color: '#fff', width: 4 });
    if (r.kind === 'race') { ctx.fillStyle = 'rgba(255,246,229,.92)'; rr(ctx, w / 2 + 30, by + 26, 120, 14, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = r.stamina > 30 ? '#FFB35A' : '#E25C5C'; rr(ctx, w / 2 + 32, by + 28, 116 * r.stamina / 100, 10, 5); ctx.fill(); }
    if (r.msg) { ctx.globalAlpha = Math.min(1, r.msg.t * 2); text(ctx, r.msg.txt, w / 2, h * 0.36, { size: 24, color: '#FFF6A6', width: 5 }); ctx.globalAlpha = 1; }
  }
  obstacle(ctx, o, sx, gy) {
    ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    if (o.type === 'log') { ctx.fillStyle = '#8B5A2B'; rr(ctx, sx - 30, gy - 30, 60, 28, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#D9A066'; ell(ctx, sx + 24, gy - 16, 8, 12); ctx.fill(); ctx.stroke(); }
    else if (o.type === 'bale') { ctx.fillStyle = '#F2D58A'; rr(ctx, sx - 27, gy - 42, 54, 42, 6); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#C79B3B'; ctx.beginPath(); ctx.moveTo(sx - 27, gy - 28); ctx.lineTo(sx + 27, gy - 28); ctx.moveTo(sx - 27, gy - 14); ctx.lineTo(sx + 27, gy - 14); ctx.stroke(); }
    else if (o.type === 'puddle') { ctx.fillStyle = '#7A5A3A'; ell(ctx, sx, gy + 6, 56, 10); ctx.fill(); ctx.fillStyle = 'rgba(160,210,255,.6)'; ell(ctx, sx - 8, gy + 4, 30, 4); ctx.fill(); }
    else if (o.type === 'hurdle') { ctx.fillStyle = '#fff'; ctx.fillRect(sx - 14, gy - 34, 5, 34); ctx.fillRect(sx + 9, gy - 34, 5, 34); ctx.fillStyle = '#E25C5C'; rr(ctx, sx - 18, gy - 32, 36, 8, 3); ctx.fill(); ctx.stroke(); }
    else if (o.type === 'fence') {
      const hh = o.h;
      for (const dx of [-24, 24]) { ctx.fillStyle = '#FFFFFF'; rr(ctx, sx + dx - 5, gy - hh - 20, 10, hh + 20, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3C7BD8'; ctx.fillRect(sx + dx - 5, gy - hh - 20, 10, 6); }
      const fall = o.knock && o.passed ? Math.min(1, (o.fallT = (o.fallT || 0) + 1 / 60)) : 0;
      for (let i = 0; i < o.lvl + 1; i++) {
        const py = gy - hh + i * (hh / (o.lvl + 1)) * 0.9;
        ctx.save(); if (i === 0 && fall) { ctx.translate(sx, py + fall * (hh - 6)); ctx.rotate(fall * 0.4); ctx.translate(-sx, -py); }
        ctx.fillStyle = i % 2 ? '#FFFFFF' : '#E25C5C'; rr(ctx, sx - 30, py - 4, 60, 8, 3); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      text(ctx, String(o.n), sx, gy - hh - 34, { size: 16, color: '#fff', width: 4 });
    }
    ctx.restore();
  }
  prop(ctx, type, x, gy, n) {
    ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    if (type === 'tree' || type === 'pine') { ctx.fillStyle = '#8B5A2B'; ctx.fillRect(x - 6, gy - 60, 12, 60); ctx.fillStyle = type === 'pine' ? '#3E8E5A' : '#5DBB63'; if (type === 'pine') { ctx.beginPath(); ctx.moveTo(x, gy - 140); ctx.lineTo(x - 40, gy - 50); ctx.lineTo(x + 40, gy - 50); ctx.closePath(); ctx.fill(); ctx.stroke(); } else { ell(ctx, x, gy - 86, 44, 38); ctx.fill(); ctx.stroke(); } }
    else if (type === 'palm') { ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, gy); ctx.quadraticCurveTo(x + 10, gy - 60, x + 4, gy - 110); ctx.stroke(); ctx.fillStyle = '#5DBB63'; for (let i = 0; i < 5; i++) { ell(ctx, x + 4 + Math.cos(i * 1.3) * 30, gy - 112 + Math.sin(i * 1.3) * 10, 30, 9, i * 1.3); ctx.fill(); } }
    else if (type === 'fence') { ctx.fillStyle = '#FFF6E5'; for (let i = 0; i < 3; i++) { ctx.fillRect(x - 50 + i * 40, gy - 44, 8, 44); } ctx.fillRect(x - 54, gy - 36, 100, 7); ctx.fillRect(x - 54, gy - 20, 100, 7); }
    else if (type === 'flower') { for (let i = 0; i < 4; i++) { ctx.strokeStyle = '#5DBB63'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + i * 14, gy); ctx.lineTo(x + i * 14, gy - 20); ctx.stroke(); ctx.fillStyle = ['#FF8FB1', '#FFE066', '#fff', '#B79CFF'][(i + n) % 4]; ell(ctx, x + i * 14, gy - 22, 6, 6); ctx.fill(); } }
    else if (type === 'wheat') { ctx.strokeStyle = '#D9B35A'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x + i * 8, gy); ctx.lineTo(x + i * 8 + 3, gy - 36); ctx.stroke(); ctx.fillStyle = '#E8C35A'; ell(ctx, x + i * 8 + 3, gy - 40, 3, 7); ctx.fill(); } }
    else if (type === 'snowman') { ctx.fillStyle = '#fff'; ell(ctx, x, gy - 20, 20, 20); ctx.fill(); ctx.stroke(); ell(ctx, x, gy - 52, 14, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FF8A3D'; ctx.beginPath(); ctx.moveTo(x, gy - 52); ctx.lineTo(x + 14, gy - 50); ctx.lineTo(x, gy - 48); ctx.fill(); }
    else if (type === 'umbrella') { ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy - 70); ctx.stroke(); ctx.fillStyle = ['#FF8FB1', '#FFD84D', '#7FC8FF'][n % 3]; ctx.beginPath(); ctx.arc(x, gy - 70, 40, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (type === 'flag') { ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy - 90); ctx.stroke(); ctx.fillStyle = ['#FF6B6B', '#FFD84D', '#7FC8FF'][n % 3]; ctx.beginPath(); ctx.moveTo(x, gy - 90); ctx.lineTo(x + 34, gy - 80 + Math.sin(this.t * 4 + n) * 3); ctx.lineTo(x, gy - 70); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (type === 'pot') { ctx.fillStyle = '#C8612E'; ell(ctx, x, gy - 18, 18, 18); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E8A060'; ctx.fillRect(x - 10, gy - 40, 20, 8); ctx.strokeRect(x - 10, gy - 40, 20, 8); }
    else if (type === 'shell' || type === 'rock') { ctx.fillStyle = type === 'shell' ? '#FFD1E3' : '#9AA3AE'; ell(ctx, x, gy - 6, 14, 9); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
}
