// 🛠️ Plane Hangar: build your own plane from parts, paint it, stick stickers on it, draw a
// picture for the tail, then take it for a test flight. The plane you pick flies everywhere.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, cloud } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { UI, el, esc, confirmPanel } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import { paintStrokes } from '../doodle/DoodleArt.js';
import * as A from './Airport.js';
import * as P from './Plane.js';
import { drawPlane, forgetPlane } from './PlaneArt.js';
import { airportSave } from './AirportScene.js';
import { needCoins } from '../../ui/AdOffers.js';

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);
const TABS = [['build', '🔧', 'Build'], ['paint', '🎨', 'Paint'], ['stickers', '⭐', 'Stickers'], ['draw', '✏️', 'Draw']];
const STAT_INFO = [['speed', '⚡', 'Speed'], ['lift', '🪽', 'Lift'], ['turn', '🔄', 'Turning'], ['boost', '🚀', 'Boost']];

export class HangarScene {
  constructor(game, data = {}) {
    this.game = game; this.data = data; this.t = 0;
    this.state = 'shelf'; this.tab = 'build'; this.fx = [];
    this.px = 300; this.py = 270; this.ps = 1.6;
  }
  get h() { return airportSave().hangar; }
  get stamps() { return A.stampCount(airportSave()); }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('hangar');
    Save.write();
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp); c.addEventListener('pointercancel', this.onUp);
    this.onKey = e => { if (e.key === 'Escape' && this.state === 'edit' && !this.blocked()) this.leaveEditor(); };
    addEventListener('keydown', this.onKey);
    if (!this.h.planes.length) {
      this.edit(P.newPlane(), true);
      setTimeout(() => !this.exited && toast('🛠️ Welcome to the Hangar! Pick parts, paint it, then ✅ save your very own plane.'), 400);
    } else this.shelf();
  }
  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp); c.removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove(); UI.clear();
  }
  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 3 }); }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }

  // ================= ✈️ my planes =================
  shelf() {
    this.state = 'shelf'; this.hudNode?.remove(); this.hudNode = null; this.p = P.activePlane(this.h);
    UI.clear();
    const h = this.h, money = Save.data.coins;
    const cards = h.planes.map(p => {
      const on = p.id === h.active;
      return `<div class="hg-card ${on ? 'on' : ''}" data-id="${p.id}">
        <canvas class="hg-mini"></canvas><b>${esc(p.name)}</b>
        <div class="hg-acts">
          ${on ? '<span class="hg-flying">✓ Flying</span>' : '<button class="btn small green" data-a="fly">✈️ Fly this one</button>'}
          <button class="btn small" data-a="edit" aria-label="Edit">✏️</button>
          ${h.planes.length < P.MAX_PLANES ? '<button class="btn small ghost" data-a="copy" aria-label="Copy">📄</button>' : ''}
          <button class="btn small ghost" data-a="del" aria-label="Scrap">🗑️</button>
        </div></div>`;
    }).join('') + (h.planes.length < P.MAX_PLANES ? '<button class="hg-card hg-new" data-a="new"><span>➕</span><b>Build a new plane</b></button>' : '');
    const node = el(`<div class="screen overlay"><div class="panel has-close hg-home">
      <button class="close-x" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">✕</button>
      <h2>🛠️ My Planes</h2>
      <p class="center muted">The plane with ✓ is the one you fly at the 🛄 Terminal. 🪙 ${money}</p>
      <div class="hg-shelf">${cards}</div>
      <div class="row"><button class="btn ghost" data-a="terminal">🛄 Go to the Terminal</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('close-x')) { UI.close(node); return this.back(); }
      const a = b.dataset.a, id = b.closest('.hg-card')?.dataset.id, p = h.planes.find(x => x.id === id);
      if (a === 'terminal') { Audio.sfx('whoosh'); UI.close(node); return this.game.go('airport', { from: 'hub', atGate: true }); }
      if (a === 'new') { Audio.sfx('craft'); UI.close(node); return this.edit(P.newPlane(P.NAMES[h.made % P.NAMES.length]), true); }
      if (!p) return;
      if (a === 'fly') { h.active = p.id; Save.write(); Audio.sfx('chime'); Platform.haptic('light'); toast(`✈️ You'll fly ${p.name}!`, 'good'); UI.close(node); return this.shelf(); }
      if (a === 'edit') { Audio.sfx('craft'); UI.close(node); return this.edit(p); }
      if (a === 'copy') { const c = P.copyPlane(p); h.planes.push(c); h.made++; Save.write(); Audio.sfx('pop'); UI.close(node); return this.shelf(); }
      if (a === 'del') {
        confirmPanel(`Scrap ${p.name}? It's gone for good.`, () => {
          h.planes = h.planes.filter(x => x.id !== p.id); forgetPlane(p.id);
          if (h.active === p.id) h.active = h.planes[0]?.id ?? null;
          Save.write(); Audio.sfx('crunch'); UI.close(node);
          if (h.planes.length) this.shelf(); else this.edit(P.newPlane(), true);
        }, { yes: '🗑️ Scrap it', no: 'Keep it' });
      }
    });
    UI.overlay(node);
    requestAnimationFrame(() => node.querySelectorAll('.hg-card[data-id]').forEach(card => {
      const p = h.planes.find(x => x.id === card.dataset.id), cv = card.querySelector('canvas');
      const w = cv.clientWidth, ht = cv.clientHeight; if (!w) return;
      const dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = ht * dpr;
      const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
      drawPlane(ctx, w / 2 - 6, ht / 2 + 4, Math.min(w / 300, ht / 150), { plane: p, live: true });
    }));
  }

  // ================= 🔧 the editor =================
  edit(p, isNew = false) {
    this.state = 'edit'; this.isNew = isNew; this.dirty = isNew; this.sel = null; this.tab = 'build';
    this.p = P.fixPlane(JSON.parse(JSON.stringify(p))); this.origId = isNew ? null : p.id;
    UI.clear(); this.buildHud();
  }
  buildHud() {
    this.hudNode?.remove();
    this.hudNode = el(`<div class="gd-hud hg-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="Back to my planes">⬅</button>
        <span class="gd-pill hg-title">🛠️ Hangar</span>
        <input class="hg-name" maxlength="16" aria-label="Plane name" value="${esc(this.p.name)}">
        <span class="gd-pill gd-coins">🪙 <b></b></span>
        <span class="grow"></span>
      </div>
      <div class="hg-side">
        <div class="hg-tabs">${TABS.map(([id, i, n]) => `<button class="hg-tab" data-tab="${id}">${i}<small>${n}</small></button>`).join('')}</div>
        <div class="hg-body"></div>
      </div>
      <div class="hg-bottom">
        <div class="hg-stats"></div>
        <button class="gd-b" data-a="test">🧪 Test flight</button>
        <button class="gd-b hg-save" data-a="save">✅ Save</button>
      </div>
    </div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    const $ = s => this.hudNode.querySelector(s);
    this.$ = { body: $('.hg-body'), stats: $('.hg-stats'), coins: $('.gd-coins b'), name: $('.hg-name'), side: $('.hg-side') };
    this.$.name.addEventListener('input', () => { this.p.name = this.$.name.value.slice(0, 16); this.dirty = true; });
    this.$.name.addEventListener('keydown', e => { if (e.key === 'Enter') this.$.name.blur(); });
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || this.state !== 'edit') return;
      if (b.dataset.tab) { Audio.sfx('tap'); this.tab = b.dataset.tab; return this.fillTab(); }
      const a = b.dataset.a;
      if (a === 'back') return this.leaveEditor();
      if (a === 'test') return this.testFlight();
      if (a === 'save') return this.save();
      this.tabClick(b);
    });
    this.fillTab(); this.refresh();
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  refresh() {
    if (!this.$) return;
    this.$.coins.textContent = Save.data.coins;
    const s = P.stats(this.p), little = AgeMode.id === 'little';
    this.$.stats.innerHTML = STAT_INFO.map(([k, i, n]) => `<div class="hg-stat" title="${n}"><span>${i}</span><i><u style="width:${s[k] * 20}%"></u></i>${little ? `<em>${s[k] >= 4 ? '🤩' : '😀'}</em>` : `<em>${s[k]}</em>`}</div>`).join('');
  }
  changed(sfx = 'clank') {
    this.p.v++; this.dirty = true; Audio.sfx(sfx); Platform.haptic('light'); this.refresh();
    for (let i = 0; i < 10; i++) this.fx.push({ x: this.px + (Math.random() - 0.5) * 200 * this.ps, y: this.py + (Math.random() - 0.5) * 60 * this.ps, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 120, t: 0, e: ['✨', '⭐', '🔧'][i % 3] });
  }

  fillTab() {
    const b = this.$.body, p = this.p, h = this.h;
    this.hudNode.querySelectorAll('.hg-tab').forEach(t => t.classList.toggle('on', t.dataset.tab === this.tab));
    if (this.tab === 'build') {
      b.innerHTML = P.SLOTS.map(slot => `<div class="hg-row"><h4>${P.SLOT_NAMES[slot]}</h4><div class="hg-chips">${P.PARTS[slot].map(part => {
        const u = P.canUse(slot, part.id, h, this.stamps);
        return `<button class="hg-chip ${p[slot] === part.id ? 'on' : ''} ${u.ok ? '' : 'locked'}" data-slot="${slot}" data-id="${part.id}"><span>${part.icon}</span><small>${esc(part.name)}</small>${u.why === 'buy' ? `<em>🪙${u.price}</em>` : u.why === 'passport' ? '<em>📘🔒</em>' : ''}</button>`;
      }).join('')}</div></div>`).join('');
    } else if (this.tab === 'paint') {
      const sw = key => `<div class="hg-sws">${P.PAINT.map(c => `<button class="hg-sw ${p.paint[key] === c ? 'on' : ''}" data-paint="${key}" data-c="${c}" style="--c:${c}" aria-label="${key} ${c}"></button>`).join('')}</div>`;
      b.innerHTML = `<div class="hg-row"><h4>Body</h4>${sw('main')}</div><div class="hg-row"><h4>Stripe</h4>${sw('stripe')}</div><div class="hg-row"><h4>Wings &amp; tail</h4>${sw('wing')}</div>
        <div class="hg-row"><h4>Pattern</h4><div class="hg-chips">${P.PATTERNS.map(x => `<button class="hg-chip ${p.pattern === x.id ? 'on' : ''}" data-pattern="${x.id}"><span>${x.icon}</span><small>${x.name}</small></button>`).join('')}</div></div>
        <div class="hg-row hg-num"><h4>Tail number</h4><button class="gd-b round" data-a="num-">−</button><b>${String(p.number).padStart(2, '0')}</b><button class="gd-b round" data-a="num+">＋</button><button class="gd-b" data-a="random">🎲 Surprise me</button></div>`;
    } else if (this.tab === 'stickers') {
      b.innerHTML = `<p class="hg-tip">Tap a sticker to stick it on. Drag it on the plane to move it; drag it off to peel it off.</p>
        <div class="hg-stk">${P.STICKERS.map(e => `<button class="hg-chip" data-stk="${e}"><span>${e}</span></button>`).join('')}</div>
        <div class="hg-row hg-num"><h4>${p.stickers.length}/${P.MAX_STICKERS} stuck on</h4>
        <button class="gd-b round" data-a="smaller" ${this.sel ? '' : 'disabled'}>−</button><button class="gd-b round" data-a="bigger" ${this.sel ? '' : 'disabled'}>＋</button><button class="gd-b round" data-a="peel" ${this.sel ? '' : 'disabled'} aria-label="Peel off">🗑️</button></div>`;
    } else {
      b.innerHTML = `<p class="hg-tip">Draw a picture for your tail fin!</p><canvas class="hg-art"></canvas>
        <div class="hg-sws">${P.PAINT.slice(0, 10).map(c => `<button class="hg-sw ${this.ink === c ? 'on' : ''}" data-ink="${c}" style="--c:${c}" aria-label="ink ${c}"></button>`).join('')}</div>
        <div class="hg-row hg-num"><button class="gd-b" data-a="undo">↩️ Undo</button><button class="gd-b" data-a="clear">🗑️ Clear</button></div>`;
      this.ink ||= '#FF6B5E';
      if (!b.querySelector('.hg-sw.on')) b.querySelector(`[data-ink="${this.ink}"]`)?.classList.add('on');
      this.artPad(b.querySelector('.hg-art'));
    }
  }
  tabClick(b) {
    const p = this.p, d = b.dataset;
    if (d.slot) {
      const part = P.partOf(d.slot, d.id), u = P.canUse(d.slot, d.id, this.h, this.stamps);
      if (u.why === 'passport') { Audio.sfx('oops'); return toast('📘 Collect all 10 passport stamps at the 🛄 Terminal to unlock rocket parts!'); }
      if (u.why === 'buy') {
        return confirmPanel(`Buy the ${part.name} ${P.SLOT_NAMES[d.slot].toLowerCase()} for 🪙 ${part.price}? You keep it for every plane.`, () => {
          if (!Economy.spend(part.price)) { Audio.sfx('oops'); if (!needCoins(part.price - Save.data.coins, `the ${part.name}`)) toast('Not enough coins yet! Earn some in the ☕ café or other games.'); return; }
          this.h.owned.push(P.partKey(d.slot, d.id)); Save.write(); Audio.sfx('coin');
          toast(`🛠️ You got the ${part.name} ${P.SLOT_NAMES[d.slot].toLowerCase()}!`, 'gold');
          p[d.slot] = d.id; this.changed('magic'); this.fillTab();
        }, { yes: `🪙 ${part.price}`, no: 'Not now' });
      }
      if (p[d.slot] === d.id) return;
      p[d.slot] = d.id; this.changed(); return this.fillTab();
    }
    if (d.paint) { p.paint[d.paint] = d.c; this.changed('drip'); return this.fillTab(); }
    if (d.pattern) { p.pattern = d.pattern; this.changed('drip'); return this.fillTab(); }
    if (d.ink) { this.ink = d.ink; Audio.sfx('tap'); return this.fillTab(); }
    if (d.stk) {
      if (p.stickers.length >= P.MAX_STICKERS) { Audio.sfx('oops'); return toast(`That's ${P.MAX_STICKERS} stickers already! Peel one off first.`); }
      const i = p.stickers.length, s = { e: d.stk, x: -50 + (i % 4) * 34, y: -6 + Math.floor(i / 4) * 12, s: 1 };
      p.stickers.push(s); this.sel = s; this.changed('pop'); return this.fillTab();
    }
    switch (d.a) {
      case 'num-': case 'num+': p.number = (p.number + (d.a === 'num+' ? 1 : 99)) % 100; this.changed('tap'); return this.fillTab();
      case 'random': Object.assign(p, P.randomPaint()); this.changed('magic'); return this.fillTab();
      case 'smaller': case 'bigger': if (this.sel) { this.sel.s = Math.max(0.6, Math.min(2.4, this.sel.s + (d.a === 'bigger' ? 0.3 : -0.3))); this.changed('tap'); } return;
      case 'peel': if (this.sel) { p.stickers = p.stickers.filter(s => s !== this.sel); this.sel = null; this.changed('pop'); this.fillTab(); } return;
      case 'undo': p.art.pop(); this.changed('tap'); return this.paintArt();
      case 'clear': if (p.art.length) { p.art = []; this.changed('crunch'); this.paintArt(); } return;
    }
  }

  // ----- the tail picture pad -----
  artPad(cv) {
    this.art = cv;
    const pt = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * P.ART_W), Math.round((e.clientY - r.top) / r.height * P.ART_H)]; };
    let cur = null;
    cv.addEventListener('pointerdown', e => {
      if (this.p.art.reduce((n, s) => n + s.p.length / 2, 0) >= P.MAX_ART_POINTS) { Audio.sfx('oops'); return toast('Your tail picture is full! Undo or clear to draw more.'); }
      cv.setPointerCapture(e.pointerId); cur = { p: pt(e), c: this.ink, s: AgeMode.id === 'little' ? 10 : 7 }; this.p.art.push(cur); this.paintArt();
    });
    cv.addEventListener('pointermove', e => {
      if (!cur) return; const [x, y] = pt(e), n = cur.p.length;
      if (Math.hypot(x - cur.p[n - 2], y - cur.p[n - 1]) < 3) return;
      if (this.p.art.reduce((k, s) => k + s.p.length / 2, 0) >= P.MAX_ART_POINTS) return;
      cur.p.push(x, y); this.paintArt();
    });
    const end = () => { if (cur) { cur = null; this.changed('drip'); } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    requestAnimationFrame(() => this.paintArt());
  }
  paintArt() {
    const cv = this.art; if (!cv?.isConnected) return;
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr * w / P.ART_W, 0, 0, dpr * h / P.ART_H, 0, 0);
    ctx.fillStyle = this.p.tail === 'banana' ? '#FFD84D' : this.p.paint.wing; ctx.fillRect(0, 0, P.ART_W, P.ART_H);
    paintStrokes(ctx, this.p.art, { paper: this.p.tail === 'banana' ? '#FFD84D' : this.p.paint.wing });
    this.p.v++;
  }

  save() {
    const h = this.h, p = this.p;
    p.name = (this.$.name.value.trim() || P.NAMES[0]).slice(0, 16);
    const i = h.planes.findIndex(x => x.id === p.id);
    if (i >= 0) h.planes[i] = P.fixPlane(p);
    else {
      if (h.planes.length >= P.MAX_PLANES) { Audio.sfx('oops'); return toast('Your hangar is full! Scrap a plane first.'); }
      h.planes.push(P.fixPlane(p)); h.made++;
    }
    if (!h.active || !h.planes.some(x => x.id === h.active)) h.active = p.id;
    forgetPlane(p.id);
    Audio.sfx('fanfare'); Platform.haptic('success');
    if (!h.paid) { h.paid = true; Economy.add(P.FIRST_PLANE_COINS); setTimeout(() => toast(`🎉 Your first plane! +🪙 ${P.FIRST_PLANE_COINS}`, 'gold'), 300); }
    else toast(`✅ ${p.name} is saved!`, 'good');
    Save.write();
    this.dirty = false;
    this.shelf();
  }
  leaveEditor() {
    if (!this.dirty) { Audio.sfx('boop'); return this.h.planes.length ? this.shelf() : this.back(); }
    confirmPanel('Leave without saving your changes?', () => (this.h.planes.length ? this.shelf() : this.back()), { yes: 'Leave', no: 'Keep building' });
  }

  // ================= 🧪 test flight =================
  testFlight() {
    this.state = 'test'; this.test = { t: 0, s: P.stats(this.p) };
    this.test.T = FAST ? 0.8 : 6.8 - this.test.s.speed * 0.45;
    this.hudNode.classList.remove('in');
    Audio.sfx('whoosh'); Platform.haptic('medium');
  }
  endTest() {
    const s = this.test.s; this.state = 'edit'; this.hudNode?.classList.add('in');
    const best = STAT_INFO.reduce((a, b) => (s[b[0]] > s[a[0]] ? b : a));
    toast(`🧪 What a flight! Its best thing: ${best[1]} ${best[2]} (${s[best[0]]}/5)`, 'good');
  }
  testPos(u, W, H) {
    const s = this.test.s, ground = H * 0.78, climb = H * (0.18 + s.lift * 0.04), R = 150 - s.turn * 14;
    const cx = W * 0.52, cy = ground - climb - R;
    if (u < 0.18) { const k = u / 0.18; return [W * (0.1 + 0.2 * k * k), ground]; }
    if (u < 0.36) { const k = (u - 0.18) / 0.18; return [W * (0.3 + 0.22 * k), ground - climb * (k * k * (3 - 2 * k))]; }
    if (u < 0.7) { const a = ((u - 0.36) / 0.34) * Math.PI * 2; return [cx + R * Math.sin(a), cy + R * Math.cos(a)]; }
    if (u < 0.88) { const k = (u - 0.7) / 0.18; return [W * (0.52 + 0.26 * k), ground - climb * (1 - k * k * (3 - 2 * k))]; }
    const k = (u - 0.88) / 0.12; return [W * (0.78 + 0.1 * (1 - (1 - k) * (1 - k))), ground];
  }

  // ================= pointer: drag stickers =================
  local(e) { const v = this.game.toVirtual(e.clientX, e.clientY); return [(v.x - this.px) / this.ps, (v.y - this.py) / this.ps, v]; }
  down(e) {
    if (this.state !== 'edit' || this.blocked()) return;
    const [lx, ly] = this.local(e);
    const hit = [...this.p.stickers].reverse().find(s => Math.hypot(s.x - lx, s.y - ly) < 12 * s.s + 4);
    if (hit) { this.drag = hit; this.sel = hit; this.game.canvas.setPointerCapture?.(e.pointerId); Audio.sfx('tap'); if (this.tab !== 'stickers') this.tab = 'stickers'; this.fillTab(); }
  }
  move(e) {
    if (!this.drag) return;
    const [lx, ly] = this.local(e);
    this.drag.x = lx; this.drag.y = ly; this.drag.off = lx < -140 || lx > 150 || ly < -75 || ly > 60; this.p.v++;
  }
  up() {
    const d = this.drag; if (!d) return; this.drag = null;
    if (d.off) { this.p.stickers = this.p.stickers.filter(s => s !== d); this.sel = null; this.changed('pop'); this.fillTab(); return; }
    d.x = Math.max(-110, Math.min(120, d.x)); d.y = Math.max(-50, Math.min(40, d.y)); this.changed('tap');
  }

  // ================= loop =================
  update(dt) {
    this.t += dt;
    for (const f of this.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; }
    this.fx = this.fx.filter(f => f.t < 1);
    if (this.state === 'test') { this.test.t += dt; if (this.test.t >= this.test.T) this.endTest(); }
    if (this.state === 'edit' && (this.$coinT = (this.$coinT || 0) + dt) > 0.5) { this.$coinT = 0; if (this.$) this.$.coins.textContent = Save.data.coins; }
  }
  layout(W, H) {
    let right = W;
    if (this.state === 'edit' && this.$?.side) {
      const r = this.$.side.getBoundingClientRect();
      if (r.width) right = this.game.toVirtual(r.left, r.top).x;
    }
    const area = Math.max(300, right - 20), top = 70, bot = H - 70;
    this.ps = Math.max(0.8, Math.min(2.3, (area * 0.86) / 290, (bot - top) / 175));
    this.px = area / 2 + 10; this.py = (top + bot) / 2 + 6;
  }
  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h, t = this.t;
    if (this.state === 'test') return this.drawTest(ctx, W, H, t);
    this.layout(W, H);
    // the hangar: wall, big door with sky, floor with lines
    let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#9FB4CC'); g.addColorStop(1, '#D9E2EC');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(74,59,42,.18)'; ctx.lineWidth = 3;
    for (let x = 0; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 45, H * 0.62); ctx.stroke(); }
    const dx = this.px, dw = Math.min(W * 0.7, 640);
    ctx.fillStyle = '#7FCBFF'; ctx.beginPath(); ctx.moveTo(dx - dw / 2, H * 0.66); ctx.lineTo(dx - dw / 2, 120); ctx.quadraticCurveTo(dx, 20, dx + dw / 2, 120); ctx.lineTo(dx + dw / 2, H * 0.66); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); cloud(ctx, dx - dw * 0.25 + Math.sin(t * 0.2) * 20, 130, 0.9); cloud(ctx, dx + dw * 0.3, 170, 0.6);
    ctx.fillStyle = '#8ED66B'; ctx.fillRect(dx - dw, H * 0.56, dw * 2, 60); ctx.restore();
    ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(dx - dw / 2, H * 0.66); ctx.lineTo(dx - dw / 2, 120); ctx.quadraticCurveTo(dx, 20, dx + dw / 2, 120); ctx.lineTo(dx + dw / 2, H * 0.66); ctx.stroke();
    ctx.fillStyle = '#B8C2CE'; ctx.fillRect(0, H * 0.66, W, H); ctx.fillStyle = '#FFD84D';
    for (let x = -((t * 0) % 60); x < W; x += 70) ctx.fillRect(x, H * 0.82, 40, 6);
    // tools on the wall
    text(ctx, '🔧 🪛 🔩 🪚', 90, 60, { size: 26, stroke: null });
    ctx.fillStyle = '#FF6B5E'; rr(ctx, 30, H * 0.66 - 50, 70, 50, 6); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); text(ctx, '🧰', 65, H * 0.66 - 64, { size: 26, stroke: null });
    // the plane on its stand
    const bob = Math.sin(t * 2) * 3, py = this.py + bob;
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ell(ctx, this.px, this.py + 60 * this.ps, 150 * this.ps, 12 * this.ps); ctx.fill();
    ctx.fillStyle = '#5F6B7A'; for (const sx of [-40, 50]) { rr(ctx, this.px + sx * this.ps - 5, py + 14 * this.ps, 10, 46 * this.ps - bob, 3); ctx.fill(); }
    const P0 = this.p || P.activePlane(this.h);
    if (P0) drawPlane(ctx, this.px, py, this.ps, { plane: P0, t, live: this.state === 'edit' });
    // the selected sticker and dragging
    if (this.state === 'edit' && this.sel && this.p.stickers.includes(this.sel)) {
      const s = this.sel; ctx.strokeStyle = s.off ? '#FF4D4D' : '#fff'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
      ell(ctx, this.px + s.x * this.ps, py + s.y * this.ps, (12 * s.s + 4) * this.ps, (12 * s.s + 4) * this.ps); ctx.stroke(); ctx.setLineDash([]);
    }
    // you, the engineer
    const s = Save.data;
    if (s.hero) drawCharacter(ctx, s.hero, { x: Math.max(60, this.px - 180 * this.ps), y: H * 0.86, scale: 0.9, t, anim: 'idle', facing: 1, cos: s.cosmetics.equipped });
    for (const f of this.fx) { ctx.globalAlpha = 1 - f.t; text(ctx, f.e, f.x, f.y, { size: 20, stroke: null }); }
    ctx.globalAlpha = 1;
  }
  drawTest(ctx, W, H, t) {
    const T = this.test, u = Math.min(1, T.t / T.T);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5AA8F0'); g.addColorStop(1, '#DFF3FF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) cloud(ctx, ((i * 230 - t * 40) % (W + 200) + W + 200) % (W + 200) - 100, 70 + (i % 3) * 70, 0.9);
    ctx.fillStyle = '#8ED66B'; ctx.fillRect(0, H * 0.78 + 26, W, H); ctx.fillStyle = '#5F6B7A'; ctx.fillRect(0, H * 0.78 + 20, W, 26);
    ctx.fillStyle = '#fff'; for (let x = 20; x < W; x += 80) ctx.fillRect(x, H * 0.78 + 31, 40, 4);
    // the hangar you rolled out of
    ctx.fillStyle = '#C9D3E0'; ctx.beginPath(); ctx.moveTo(-20, H * 0.78 + 20); ctx.lineTo(-20, H * 0.5); ctx.quadraticCurveTo(W * 0.06, H * 0.36, W * 0.14, H * 0.5); ctx.lineTo(W * 0.14, H * 0.78 + 20); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    const [x, y] = this.testPos(u, W, H), [x2, y2] = this.testPos(Math.min(1, u + 0.004), W, H);
    const tilt = u >= 1 ? 0 : Math.atan2(y2 - y, x2 - x), s = Save.data;
    // smoke trail
    for (let i = 1; i < 12; i++) { const [sx, sy] = this.testPos(Math.max(0, u - i * 0.012), W, H); ctx.fillStyle = `rgba(255,255,255,${0.5 - i * 0.04})`; ell(ctx, sx, sy, 10 - i * 0.5, 10 - i * 0.5); ctx.fill(); }
    drawPlane(ctx, x, y - 22, 0.8, { plane: this.p, tilt, t, lights: true, hero: s.hero ? { ...s.hero, cos: s.cosmetics.equipped } : null });
    text(ctx, u > 0.36 && u < 0.7 ? '🔄 Loop-the-loop!' : '🧪 Test flight!', W / 2, 50, { size: 30 });
  }
}
