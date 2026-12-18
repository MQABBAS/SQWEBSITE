// 🧸 Squishy Studio: design your own squishy toy, then squeeze it, poke it, stretch it.
// Slow-rise ones sink and rise back slowly; jelly ones wobble; mega mush melts in your hand.
// Save your favourites to the shelf, open a free mystery bag every day, and try the
// 15-second Squish Rush. Every squeeze earns a coin (up to 30 a day).
// Extras (SquishyExtras.js): draw your own shape, paint on it, accessories, a play date,
// a photo booth with an album, daily quests and share codes.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, heart } from '../../core/Renderer.js';
import { UI, el, esc, confirmPanel } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import * as Q from './Squishy.js';
import { drawSquishy, drawStill } from './SquishyArt.js';
import * as X from './SquishyExtras.js';
export { drawSquishy, drawStill };

// the designer's tabs: the parts from Squishy.js plus drawing, two-tone, paint and accessories
const TABS = [
  { key: 'shape' }, { key: 'draw', name: 'Draw', icon: '✏️' }, { key: 'color' }, { key: 'two', name: 'Two-tone', icon: '🌈' },
  { key: 'pattern' }, { key: 'paint', name: 'Paint', icon: '🖍️' }, { key: 'face' }, { key: 'acc', name: 'Wear', icon: '🕶️' },
  { key: 'topping' }, { key: 'fx' }, { key: 'texture' }, { key: 'sound' }, { key: 'scent' }, { key: 'size' },
].map(t => ({ ...(Q.PARTS.find(p => p.key === t.key) || {}), ...t }));

const DT = 1 / 120;
const BASE_R = 118;
const TAU = Math.PI * 2;


// ---------- the scene ----------
export class SquishyScene {
  constructor(game, data = {}) {
    this.game = game; this.data = data; this.t = 0;
    this.pointers = new Map(); this.parts = []; this.floats = [];
    this.mode = 'idle'; this.press = 0; this.moodT = 0; this.blinkT = 2;
    this.rush = null; this.drawer = null; this.acc = 0;
  }

  // fixed up once per save (and again after a player switch), not every frame
  get s() { const d = Save.data.games.squishy ||= Q.newState(); if (this.fixed !== d) { Q.fix(d); this.fixed = d; } return d; }
  get little() { return AgeMode.is('little'); }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('garden');
    this.s; Save.write();
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove);
    addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.onKey = e => {
      if (e.target?.tagName === 'INPUT' || e.target?.tagName === 'TEXTAREA') return;
      const ov = document.querySelector('#screens .overlay:not(.closing)');
      if (e.key === 'Escape') {
        if (ov) ov.querySelector('[data-x], [data-no]')?.click();
        else if (this.moreOpen) this.toggleMore(false);
        else if (this.play) this.endPlay();
        else if (this.drawer) this.closeDrawer(); else this.back();
      }
      if (e.key === ' ' && !this.drawer && !ov && !this.play) { e.preventDefault(); this.keySquish(); }
    };
    addEventListener('keydown', this.onKey);
    this.build();
    this.buildHud();
    const s = this.s;
    setTimeout(() => {
      if (this.exited) return;
      if (!s.total) toast('🫳 Press, poke and stretch your squishy! Every squeeze earns a coin.', 'good');
      else if (Q.bagFree(s)) toast('🎁 Your free mystery bag is ready!', 'good');
    }, 500);
  }

  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove);
    removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove(); this.drawer?.remove();
    this.panelStop?.();
    UI.clear();
  }

  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 1 }); }

  // ---------- the soft body ----------
  get sq() { return this.s.cur; }
  get tex() { return Q.item('texture', this.sq.texture); }
  get R() { return BASE_R * Q.item('size', this.sq.size).s * (this.sq.texture === 'mega' ? 1.08 : 1); }

  build() {
    const R = this.R;
    this.rest = Q.outlineOf(this.sq, R);
    // start a little squashed so it "plops" into place
    const old = this.pts;
    this.pts = this.rest.map((p, i) => old && old.length === this.rest.length ? { x: old[i].x, y: old[i].y, vx: 0, vy: 0 } : { x: p.x * 1.15, y: p.y * 0.7 + R * 0.25, vx: 0, vy: 0 });
    this.A0 = Math.abs(Q.area(this.rest));
    this.orient = Math.sign(Q.area(this.rest)) || 1;
    const xs = this.rest.map(p => p.x), ys = this.rest.map(p => p.y);
    this.w0 = Math.max(...xs) - Math.min(...xs); this.h0 = Math.max(...ys) - Math.min(...ys);
  }

  stage() {
    const v = this.game.view;
    const dw = this.drawer ? this.drawer.getBoundingClientRect().width / v.scale : 0;
    return { x: (v.w - dw) / 2, y: v.h * 0.56 };
  }
  local(e) { const p = this.game.toVirtual(e.clientX, e.clientY), st = this.stage(); return { x: p.x - st.x, y: p.y - st.y }; }

  down(e) {
    if (this.moreOpen) { this.toggleMore(false); return; }
    if (this.blocked()) return;
    if (this.play) { this.play.down(e); return; }
    const p = this.local(e);
    // wearing tab open: drag an accessory to move it
    if (this.drawer && this.tab === 'acc' && this.sq.acc) {
      const R = this.R, hit = [...this.sq.acc].reverse().find(a => Math.hypot(a.x * R - p.x, a.y * R - p.y) < Math.max(26, R * 0.3));
      if (hit) { this.accDrag = { id: e.pointerId, a: hit, dx: hit.x * R - p.x, dy: hit.y * R - p.y }; this.game.canvas.setPointerCapture?.(e.pointerId); Audio.sfx('tap'); return; }
    }
    const inBody = Q.inside(this.pts, p.x, p.y);
    const near = !inBody && this.distToBody(p) < 70;
    if (!inBody && !near) { this.wallTap(e); return; }
    this.game.canvas.setPointerCapture?.(e.pointerId);
    this.pointers.set(e.pointerId, { start: p, cur: p, inBody, moved: 0, grab: inBody ? this.nearestIdx(p) : -1, maxD: 0, poke: 0 });
    this.setMode();
    Audio.unlock();
    if (inBody) this.squishSound(0.6);
  }
  move(e) {
    if (this.play) { this.play.move(e); return; }
    if (this.accDrag?.id === e.pointerId) {
      const p = this.local(e), R = this.R, a = this.accDrag.a;
      a.x = Math.round(Math.max(-1.9, Math.min(1.9, (p.x + this.accDrag.dx) / R)) * 100) / 100;
      a.y = Math.round(Math.max(-1.9, Math.min(1.9, (p.y + this.accDrag.dy) / R)) * 100) / 100;
      return;
    }
    const pt = this.pointers.get(e.pointerId); if (!pt) return;
    pt.cur = this.local(e);
    pt.moved = Math.max(pt.moved, Math.hypot(pt.cur.x - pt.start.x, pt.cur.y - pt.start.y));
    this.setMode();
  }
  up(e) {
    if (this.play) { this.play.up(e); return; }
    if (this.accDrag?.id === e.pointerId) { this.accDrag = null; Audio.sfx('pop'); Save.write(); return; }
    const pt = this.pointers.get(e.pointerId); if (!pt) return;
    this.pointers.delete(e.pointerId);
    const was = this.mode;
    const strong = (was === 'press' || was === 'pinch') ? this.press > 0.5 : was === 'stretch' ? pt.maxD > 45 : was === 'poke' ? pt.poke > this.R * 0.22 : false;
    this.setMode();
    if (strong) this.squeezed(was);
    else if (was !== 'idle') this.releaseSound(0.5);
  }
  keySquish() { // keyboard: space gives one big squeeze
    this.mode = 'press'; this.keyPress = 0.35; this.axis = { x: 0, y: 1 };
  }

  setMode() {
    const ps = [...this.pointers.values()];
    const prev = this.mode;
    if (!ps.length) { this.mode = 'idle'; }
    else if (ps.length >= 2) {
      const [a, b] = ps;
      this.mode = 'pinch';
      const d = Math.hypot(b.cur.x - a.cur.x, b.cur.y - a.cur.y), d0 = Math.hypot(b.start.x - a.start.x, b.start.y - a.start.y) || 1;
      const ax = (b.cur.x - a.cur.x) / (d || 1), ay = (b.cur.y - a.cur.y) / (d || 1);
      this.axis = { x: ax, y: ay };
      this.pinchAmt = Math.max(0.35, Math.min(1, 0.35 + (d0 - d) / (d0 * 0.5)));
    } else {
      const p = ps[0];
      if (!p.inBody) this.mode = 'poke';
      else if (p.moved > 18) this.mode = 'stretch';
      else { this.mode = 'press'; this.axis = { x: 0, y: 1 }; }
    }
    if (this.mode !== prev) {
      if (this.mode === 'stretch') { this.moodT = 0; this.stretchSound(); this.stretched = true; }
      if (prev === 'idle' && this.mode !== 'idle') Platform.haptic('light');
    }
  }

  nearestIdx(p) { let bi = 0, bd = 1e9; this.pts.forEach((q, i) => { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; }
  distToBody(p) { let bd = 1e9; for (const q of this.pts) bd = Math.min(bd, Math.hypot(q.x - p.x, q.y - p.y)); return bd; }

  step(dt) {
    const tex = this.tex, R = this.R, n = Q.N, pts = this.pts, rest = this.rest;
    const active = this.mode !== 'idle';
    // press amount
    if (this.mode === 'press') this.press = Math.min(1, this.press + dt * 5);
    else if (this.mode === 'pinch') this.press += (this.pinchAmt - this.press) * Math.min(1, dt * 10);
    else this.press = active ? Math.max(0, this.press - dt * 6) : 0;
    if (this.keyPress != null) { this.keyPress -= dt; if (this.keyPress <= 0) { this.keyPress = null; this.mode = 'idle'; this.squeezed('press'); } }
    const sqz = (tex.squash || 1) * this.press;
    const ax = this.axis?.x ?? 0, ay = this.axis?.y ?? 1;
    const k = active ? Math.max(tex.k, tex.hold) : tex.k;
    const damp = active ? Math.max(tex.damp, 9) : tex.damp;
    // the grabbed bit (stretch)
    let D = null, g = -1;
    if (this.mode === 'stretch') {
      const p = [...this.pointers.values()][0]; g = p.grab;
      D = { x: p.cur.x - p.start.x, y: p.cur.y - p.start.y };
      const L = Math.hypot(D.x, D.y), max = R * 1.25;
      if (L > max) { D.x *= max / L; D.y *= max / L; }
      p.maxD = Math.max(p.maxD, Math.min(L, max));
    }
    // volume: squash it and it bulges out at the sides
    const A = Math.abs(Q.area(pts));
    const pressure = (this.A0 - A) / this.A0 * 900;
    const acc = [];
    for (let i = 0; i < n; i++) {
      const r = rest[i], p = pts[i];
      // squash along the axis, bulge across it
      const along = r.x * ax + r.y * ay;
      let tx = r.x - ax * along * 0.42 * sqz + (r.x - ax * along) * 0.26 * sqz;
      let ty = r.y - ay * along * 0.42 * sqz + (r.y - ay * along) * 0.26 * sqz;
      // a press from the top sits it down on the table rather than shrinking it upwards
      if (this.mode === 'press' || this.keyPress != null) ty += R * 0.3 * sqz;
      if (D) { let di = Math.abs(i - g); di = Math.min(di, n - di); const w = Math.exp(-((di / 3.4) ** 2)); tx += D.x * w; ty += D.y * w; }
      const prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n];
      const lx = (prev.x + next.x) / 2 - p.x, ly = (prev.y + next.y) / 2 - p.y;
      const tnx = next.x - prev.x, tny = next.y - prev.y, tl = Math.hypot(tnx, tny) || 1;
      const nx = tny / tl * this.orient, ny = -tnx / tl * this.orient;
      acc.push({
        x: k * (tx - p.x) - damp * p.vx + 55 * lx + pressure * nx,
        y: k * (ty - p.y) - damp * p.vy + 55 * ly + pressure * ny,
      });
    }
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      p.vx += acc[i].x * dt; p.vy += acc[i].y * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    // poke: a finger from outside pushes the outline in
    if (this.mode === 'poke') {
      const f = [...this.pointers.values()][0];
      let fx = f.cur.x, fy = f.cur.y; const fl = Math.hypot(fx, fy), minL = R * 0.35;
      if (fl < minL) { fx *= minL / (fl || 1); fy *= minL / (fl || 1); }
      const fr = 34;
      for (let i = 0; i < n; i++) {
        const p = pts[i], dx = p.x - fx, dy = p.y - fy, d = Math.hypot(dx, dy);
        if (d < fr) {
          // push towards the middle side of the finger
          const ux = -fx / (Math.hypot(fx, fy) || 1), uy = -fy / (Math.hypot(fx, fy) || 1);
          const along = dx * ux + dy * uy;
          const nx2 = fx + ux * Math.max(along, Math.sqrt(Math.max(0, fr * fr - (dx - ux * along) ** 2 - (dy - uy * along) ** 2)));
          const ny2 = fy + uy * Math.max(along, Math.sqrt(Math.max(0, fr * fr - (dx - ux * along) ** 2 - (dy - uy * along) ** 2)));
          f.poke = Math.max(f.poke, Math.hypot(nx2 - rest[i].x, ny2 - rest[i].y));
          p.x = nx2; p.y = ny2; p.vx *= 0.5; p.vy *= 0.5;
        }
      }
    }
  }

  // ---------- squeezes, sounds, coins ----------
  squishSound(v = 1) { X.sound(this.sq, 'squish', v); }
  releaseSound(v = 1) { X.sound(this.sq, 'release', v); }
  stretchSound() { X.sound(this.sq, 'stretch', 1); }

  squeezed(kind) {
    this.releaseSound(1);
    Platform.haptic('medium');
    this.mood = 'happy'; this.moodT = 0.9;
    const st = this.stage();
    // little hearts and scent puffs
    const scent = Q.item('scent', this.sq.scent).icon;
    for (let i = 0; i < 5; i++) this.parts.push({ x: st.x + (Math.random() - 0.5) * this.R * 1.6, y: st.y - this.R * 0.3, vx: (Math.random() - 0.5) * 120, vy: -120 - Math.random() * 120, life: 1.1, kind: i < 2 ? 'scent' : 'heart', icon: scent });
    this.fxBurst();
    if (this.rush) { if (!this.rush.go) return; this.rush.n++; this.floats.push({ x: st.x, y: st.y - this.R * 1.2, txt: `${this.rush.n}`, life: 0.8 }); return; }
    const s = this.s;
    const r = Q.squeeze(s);
    this.quest('squeeze');
    if (kind === 'stretch' || kind === 'poke') this.quest(kind);
    if (r.coin) { Economy.add(1); this.floats.push({ x: st.x + this.R * 0.9, y: st.y - this.R * 0.9, txt: '+1 🪙', life: 0.9 }); }
    else if (s.coinN === Q.COIN_CAP && !this.capSaid) { this.capSaid = true; toast(`😊 That's all ${Q.COIN_CAP} squeeze coins for today, but squish as much as you like!`); }
    if (r.badge) { Economy.add(20); Audio.sfx('fanfare'); toast(`🏅 ${r.badge} squeezes! Squish badge earned: +20 🪙`, 'good'); }
    Save.write();
    this.updateHud();
  }

  // effects: a burst on every squeeze
  fxBurst() {
    const st = this.stage(), R = this.R, fx = this.sq.fx;
    const n = fx === 'hearts' ? 14 : fx === 'bubbles' ? 9 : fx === 'sparkle' ? 12 : 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.4, sp = 160 + Math.random() * 140;
      this.parts.push({ x: st.x + Math.cos(a) * R * 0.6, y: st.y + Math.sin(a) * R * 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: 1.1,
        kind: fx === 'hearts' ? 'heart' : fx === 'bubbles' ? 'bubble' : 'spark', float: fx === 'bubbles', size: 6 + Math.random() * 8 });
    }
  }
  // a quest moved on: tell them when one is done
  quest(ev, n = 1) {
    const done = Q.questEvent(this.s, ev, n);
    for (const q of done) { Audio.sfx('twinkle'); toast(`🏆 Quest done: ${q.name}! Collect 🪙 ${q.coins} in ☰ More ▸ Quests.`, 'good'); }
    if (done.length) { Save.write(); this.updateHud(); }
  }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    const bag = Q.bagFree(this.s);
    this.hudNode = el(`<div class="gd-hud sq-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">⬅</button>
        <span class="gd-pill gd-coins">🪙 <b></b></span>
        <span class="gd-pill sq-today" title="Squeeze coins today">🫳 <b></b></span>
        <span class="grow"></span>
        <span class="gd-pill sq-name"></span>
      </div>
      <div class="sq-bar">
        <button class="gd-b" data-a="design">🎨 <span>Design</span></button>
        <button class="gd-b" data-a="shelf">🧺 <span>Shelf</span></button>
        <button class="gd-b ${bag ? 'sq-glow' : ''}" data-a="bag">🎁 <span>${bag ? 'Free bag!' : `Bag · ${Q.BAG_PRICE}🪙`}</span></button>
        <button class="gd-b" data-a="rush">⏱️ <span>Rush</span></button>
        <button class="gd-b" data-a="sniff">👃 <span>Sniff</span></button>
        <button class="gd-b sq-morebtn" data-a="more" aria-label="More">☰ <span>More</span><i class="sq-dot" hidden></i></button>
      </div>
      <div class="sq-more" hidden>
        <button class="gd-b" data-a="drawshape">✏️ <span>Draw a squishy</span></button>
        <button class="gd-b" data-a="paint">🖍️ <span>Paint on it</span></button>
        <button class="gd-b" data-a="play">🐾 <span>Play date</span></button>
        <button class="gd-b" data-a="photo">📸 <span>Photo booth</span></button>
        <button class="gd-b" data-a="quests">🏆 <span>Quests</span><i class="sq-dot" hidden></i></button>
        <button class="gd-b" data-a="share">🔁 <span>Share code</span></button>
      </div>
      <div class="sq-playbar">
        <button class="gd-b" data-a="endplay">🧸 <span>Back to the studio</span></button>
        <button class="gd-b" data-a="jump">🎉 <span>Jump!</span></button>
      </div>
      <div class="gd-hint sq-hint">Press · poke the edge · drag to stretch · two fingers to pinch</div>
    </div>`);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (this.rush && b.dataset.a !== 'back') return;
      Audio.sfx('click');
      const a = b.dataset.a;
      if (a !== 'more') this.toggleMore(false);
      if (this.play && !['back', 'endplay', 'jump'].includes(a)) return;
      ({ back: () => this.back(), design: () => this.openDrawer(), shelf: () => this.openShelf(), bag: () => this.openBag(), rush: () => this.startRush(), sniff: () => this.sniff(),
        more: () => this.toggleMore(), drawshape: () => X.openDrawShape(this), paint: () => X.openPaint(this), play: () => this.startPlay(), photo: () => X.openPhoto(this),
        quests: () => X.openQuests(this), share: () => X.openShare(this), endplay: () => this.endPlay(), jump: () => this.play?.jump() })[a]?.();
    });
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
    this.updateHud();
  }
  updateHud() {
    if (!this.hudNode) return;
    const s = this.s;
    this.hudNode.querySelector('.gd-coins b').textContent = Economy.coins;
    this.hudNode.querySelector('.sq-today b').textContent = `${Q.COIN_CAP - Q.coinsLeft(s)}/${Q.COIN_CAP}`;
    this.hudNode.querySelector('.sq-name').textContent = `${Q.item('shape', this.sq.shape).icon} ${this.sq.name}`;
    const ready = Q.questsReady(s);
    this.hudNode.querySelectorAll('.sq-dot').forEach(d => { d.hidden = !ready; d.textContent = ready; });
    const bag = Q.bagFree(s), bb = this.hudNode.querySelector('[data-a="bag"]');
    bb.classList.toggle('sq-glow', bag); bb.querySelector('span').textContent = bag ? 'Free bag!' : `Bag · ${Q.BAG_PRICE}🪙`;
  }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  toggleMore(on = !this.moreOpen) {
    this.moreOpen = on;
    const m = this.hudNode?.querySelector('.sq-more'); if (m) m.hidden = !on;
    this.hudNode?.querySelector('.sq-morebtn')?.classList.toggle('on', on);
  }

  // ---------- play date: your squishies bounce about together ----------
  startPlay() {
    if (this.play) return;
    this.closeDrawer();
    this.play = new X.PlayDate(this);
    this.hudNode?.classList.add('sq-playing');
    toast('🐾 Grab a squishy and throw it! Tap the empty space to make them all jump.');
  }
  endPlay() {
    if (!this.play) return;
    this.play = null; this.hudNode?.classList.remove('sq-playing');
    Save.write(); this.build(); Audio.sfx('boop');
  }

  sniff() {
    const sc = Q.item('scent', this.sq.scent), st = this.stage();
    for (let i = 0; i < 10; i++) this.parts.push({ x: st.x + (Math.random() - 0.5) * this.R, y: st.y - this.R * 0.5, vx: (Math.random() - 0.5) * 80, vy: -60 - Math.random() * 90, life: 1.6, kind: 'scent', icon: sc.icon });
    Audio.noise(0.5, { vol: 0.12, freq: 2500, filter: 'highpass', slide: 0.6 });
    toast(`${sc.icon} Mmm… it smells like ${sc.name.toLowerCase()}!`);
    this.quest('sniff');
  }

  // tapping the little squishies on the wall shelves picks them
  wallTap(e) {
    const p = this.game.toVirtual(e.clientX, e.clientY);
    for (const m of this.minis || []) if (Math.hypot(p.x - m.x, p.y - m.y) < m.r * 1.2) { this.pickShelf(m.id); return; }
  }

  // ---------- designer drawer ----------
  openDrawer(tab = 'shape') {
    if (this.drawer) return;
    this.tab = tab;
    this.drawer = el(`<div class="sq-drawer">
      <div class="sq-dtop"><b>🎨 Design</b><span class="grow"></span><button class="gd-b round" data-x aria-label="Close">✕</button></div>
      <div class="sq-tabs">${TABS.map(p => `<button data-tab="${p.key}" title="${p.name}">${p.icon}<small>${p.name}</small></button>`).join('')}</div>
      <div class="sq-opts"></div>
      <div class="sq-namerow"><input class="sq-nm" maxlength="24" aria-label="Name"><button class="gd-b round" data-dice aria-label="Random name">🎲</button></div>
      <div class="sq-save"></div>
    </div>`);
    document.getElementById('screens').appendChild(this.drawer);
    requestAnimationFrame(() => this.drawer?.classList.add('in'));
    this.hudNode?.classList.add('sq-dopen');   // the bottom buttons move over to stay clear of the drawer
    const nm = this.drawer.querySelector('.sq-nm');
    nm.value = this.sq.name;
    nm.oninput = () => { this.sq.name = nm.value.slice(0, 24) || this.sq.name; this.updateHud(); };
    this.drawer.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.x != null) { Audio.sfx('boop'); this.closeDrawer(); return; }
      if (t.dataset.dice != null) { Audio.sfx('pop'); this.sq.name = Q.nameFor(this.sq); nm.value = this.sq.name; this.updateHud(); Save.write(); return; }
      if (t.dataset.tab) { Audio.sfx('click'); this.tab = t.dataset.tab; this.fillOpts(); return; }
      if (t.dataset.opt) { this.choose(t.dataset.k || this.tab, t.dataset.opt); return; }
      if (t.dataset.acc) { this.wear(t.dataset.acc); return; }
      if (t.dataset.act) { Audio.sfx('click'); ({ draw: () => X.openDrawShape(this), paint: () => X.openPaint(this), wash: () => this.wash(), last: () => this.choose('shape', 'custom') })[t.dataset.act]?.(); return; }
      if (t.dataset.save) { this.saveDesign(t.dataset.save === 'new'); return; }
    });
    this.fillOpts();
  }
  closeDrawer() { const d = this.drawer; this.drawer = null; this.hudNode?.classList.remove('sq-dopen'); if (d) { d.classList.remove('in'); setTimeout(() => d.remove(), 250); } Save.write(); }

  fillOpts() {
    const d = this.drawer; if (!d) return;
    d.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === this.tab));
    const s = this.s, little = this.little, sq = this.sq;
    const opts = (key, list) => list.map(x => {
      const own = Q.isOwned(s, key, x.id), on = sq[key] === x.id;
      const sw = key === 'color' || (key === 'color2' && x.id !== 'none');
      const face = sw ? `<i class="sq-sw" style="background:linear-gradient(135deg, ${x.c}, ${x.c2})"></i>` : `<span class="sq-ic">${x.icon || '⬜'}</span>`;
      const label = sw ? '' : `<small>${esc(x.name)}</small>`;
      return `<button class="sq-opt ${on ? 'on' : ''} ${own ? '' : 'locked'}" data-k="${key}" data-opt="${x.id}" title="${esc(x.name || x.id)}${x.blurb ? ': ' + esc(x.blurb) : ''}">${face}${label}${own ? '' : `<em>🔒${Q.priceOf(key, x.id, little)}</em>`}</button>`;
    }).join('');
    const note = html => `<p class="sq-note">${html}</p>`;
    let html;
    if (this.tab === 'two') html = note('Pick a second colour, then how it goes on.') + opts('color2', Q.COLORS2) + `<h4 class="sq-sub">Style</h4>` + opts('split', Q.SPLITS);
    else if (this.tab === 'acc') html = note(`Wear up to ${Q.ACC_MAX} at once. <b>Drag them</b> on your squishy to move them; tap again to take one off.`) + Q.ACCESSORIES.map(a => {
      const own = Q.isOwned(s, 'acc', a.id), on = (sq.acc || []).some(x => x.id === a.id);
      return `<button class="sq-opt ${on ? 'on' : ''} ${own ? '' : 'locked'}" data-acc="${a.id}" title="${esc(a.name)}"><span class="sq-ic">${a.icon}</span><small>${esc(a.name)}</small>${own ? '' : `<em>🔒${Q.priceOfAny('acc', a.id, little)}</em>`}</button>`;
    }).join('');
    else if (this.tab === 'draw') html = note('Draw any shape with your finger and it turns into a squishy you can squeeze! It\'s free.')
      + `<button class="gd-b sq-big" data-act="draw">✏️ Draw a new shape</button>` + (s.lastCustom && sq.shape !== 'custom' ? `<button class="gd-b sq-big" data-act="last">↩️ Use my last drawing</button>` : '');
    else if (this.tab === 'paint') html = note('Paint stripes, freckles or your own face right onto your squishy. Pick 😶 No face in the Face tab to draw a face of your own!')
      + `<button class="gd-b sq-big" data-act="paint">🖍️ Paint on it</button>` + (sq.doodle?.length ? `<button class="gd-b sq-big" data-act="wash">🧽 Wash the paint off</button>` : '');
    else html = opts(this.tab, Q.partList(this.tab));
    d.querySelector('.sq-opts').innerHTML = html;
    this.fillSave();
  }
  wear(id) {
    const r = Q.toggleAcc(this.sq, id);
    if (r === 'full') { Audio.sfx('oops'); toast(`🎀 ${Q.ACC_MAX} at once is the most! Tap one you're wearing to take it off.`); return; }
    Audio.sfx(r === 'on' ? 'pop' : 'boop'); this.squishSound(0.3);
    if (r === 'on') { this.mood = 'happy'; this.moodT = 0.6; if (!Q.isOwned(this.s, 'acc', id) && !this.tryHint) { this.tryHint = true; toast('🔒 Try it on for free! You only pay coins when you save it.'); } }
    this.fillOpts();
  }
  wash() { delete this.sq.doodle; Audio.sfx('splash'); Save.write(); this.fillOpts(); }
  fillSave() {
    const d = this.drawer; if (!d) return;
    const s = this.s, locked = Q.lockedItems(s, this.sq, this.little);
    const cost = locked.reduce((a, x) => a + x.cost, 0);
    const editing = s.curId && s.shelf.some(x => x.id === s.curId);
    const lab = cost ? `🔓 Unlock & save · ${cost}🪙` : editing ? '💾 Save changes' : '💾 Save to shelf';
    d.querySelector('.sq-save').innerHTML = `<button class="gd-b sq-savebtn" data-save="this">${lab}</button>${editing ? `<button class="gd-b" data-save="new">➕ New</button>` : ''}`;
  }
  choose(key, id) {
    if (key === 'shape' && id === 'custom') {   // your own drawing
      const c = this.sq.shape === 'custom' ? this.sq.custom : this.s.lastCustom;
      if (!c) { X.openDrawShape(this); return; }
      this.sq.custom = c;
    }
    this.sq[key] = id;
    if (key === 'shape' && id !== 'custom') delete this.sq.custom;
    if (key === 'color2' && id !== 'none' && !this.sq.split) this.sq.split = 'half';
    if (key === 'shape' || key === 'size' || key === 'texture') this.build();
    Audio.sfx('pop');
    if (key === 'sound') setTimeout(() => { this.squishSound(1); setTimeout(() => this.releaseSound(1), 260); }, 120); else this.squishSound(0.4);
    if (key === 'fx') this.fxBurst();
    this.mood = 'happy'; this.moodT = 0.6;
    // a little wobble so you see the new look come alive
    for (const p of this.pts) { p.vy -= 90; }
    if (!Q.isOwned(this.s, key, id)) {
      if (!this.tryHint) { this.tryHint = true; toast('🔒 Try it on for free! You only pay coins when you save it.'); }
    }
    this.fillOpts(); this.updateHud();
  }
  saveDesign(asNew) {
    const s = this.s, locked = Q.lockedItems(s, this.sq, this.little);
    const cost = locked.reduce((a, x) => a + x.cost, 0);
    const doSave = () => {
      if (cost) { if (!Economy.spend(cost)) { Audio.sfx('oops'); toast(`🪙 You need ${cost - Economy.coins} more coins. Squeeze to earn some, or open the free bag!`); return; }
        for (const x of locked) Q.unlock(s, x.key, x.id); }
      const r = Q.saveToShelf(s, this.sq, { asNew });
      if (!r.ok) { Audio.sfx('oops'); toast(`🧺 Your shelf is full (${Q.SHELF_MAX}). Give one away to make room.`); return; }
      Save.write(); Audio.sfx('chime');
      toast(r.updated ? `💾 ${this.sq.name} is saved!` : `🧺 ${this.sq.name} is on your shelf!`, 'good');
      this.fillOpts(); this.updateHud();
      for (const ev of Q.saveEvents(this.sq)) this.quest(ev);
    };
    if (cost) confirmPanel(`Unlock ${locked.map(x => x.name).join(', ')} for 🪙 ${cost} and save?`, doSave, { yes: `🔓 ${cost} 🪙`, no: 'Not yet' });
    else doSave();
  }

  // ---------- the shelf ----------
  openShelf() {
    const s = this.s;
    const node = el(`<div class="screen overlay sq-shelfp"><div class="panel">
      <div class="sq-dtop"><h2>🧺 My squishy shelf</h2><span class="grow"></span><small>${s.shelf.length}/${Q.SHELF_MAX} · 🫳 ${s.total} squeezes${s.rushBest ? ` · ⏱️ best ${s.rushBest}` : ''}</small><button class="gd-b round" data-x aria-label="Close">✕</button></div>
      <div class="sq-badges">${Q.BADGES.map(b => `<span class="${s.badges.includes(b) ? 'got' : ''}" title="${b} squeezes">🏅<small>${b}</small></span>`).join('')}</div>
      <div class="sq-grid"></div>
    </div></div>`);
    const fill = () => {
      const g = node.querySelector('.sq-grid');
      const list = Q.sortedShelf(s);
      g.innerHTML = list.length ? list.map(x => `<div class="sq-card ${x.id === s.curId ? 'on' : ''}" data-id="${x.id}">
        <canvas width="150" height="130"></canvas><b>${esc(x.name)}</b><small>${Q.item('texture', x.texture).icon} ${x.squeezes || 0} squeezes</small>
        <div class="sq-acts"><button class="btn small" data-fav aria-label="Favourite">${x.fav ? '⭐' : '☆'}</button><button class="btn small" data-ren aria-label="Rename">✏️</button><button class="btn small" data-del aria-label="Give away">🗑️</button></div>
      </div>`).join('') : `<p class="sq-empty">Nothing here yet! Tap 🎨 Design, make a squishy and save it, or open a 🎁 mystery bag.</p>`;
      g.querySelectorAll('.sq-card').forEach(c => {
        const x = s.shelf.find(y => y.id === c.dataset.id), cv = c.querySelector('canvas'), ctx = cv.getContext('2d');
        const R = 42 * Q.item('size', x.size).s;
        drawStill(ctx, x, 75, 74, R);
      });
    };
    node.addEventListener('click', e => {
      if (e.target.closest('[data-x]')) { Audio.sfx('boop'); UI.close(node); return; }
      const card = e.target.closest('.sq-card'); if (!card) return;
      const id = card.dataset.id, x = s.shelf.find(y => y.id === id);
      if (e.target.closest('[data-fav]')) { Q.toggleFav(s, id); Save.write(); Audio.sfx('pop'); fill(); return; }
      if (e.target.closest('[data-ren]')) { this.renamePanel(x, () => { fill(); this.updateHud(); }); return; }
      if (e.target.closest('[data-del]')) { confirmPanel(`Give ${x.name} away? It leaves your shelf.`, () => { Q.remove(s, id); Save.write(); fill(); }, { yes: '🗑️ Give away', no: 'Keep' }); return; }
      this.pickShelf(id); UI.close(node);
    });
    UI.overlay(node);   // first, so the canvases can draw text once they're in the page
    fill();
  }
  pickShelf(id) {
    if (!Q.pick(this.s, id)) return;
    Save.write(); this.build(); this.updateHud(); this.fillOpts();
    Audio.sfx('pop'); this.mood = 'happy'; this.moodT = 0.8;
    const nm = this.drawer?.querySelector('.sq-nm'); if (nm) nm.value = this.sq.name;
  }
  renamePanel(x, done) {
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:420px"><h2>✏️ Rename</h2>
      <div class="sq-namerow"><input class="sq-nm" maxlength="24" aria-label="New name"><button class="gd-b round" data-dice aria-label="Random name">🎲</button></div>
      <div class="spacer"></div><div class="row"><button class="btn ghost" data-no>Cancel</button><button class="btn green" data-yes>Save</button></div></div></div>`);
    const nm = node.querySelector('input'); nm.value = x.name;
    node.querySelector('[data-dice]').onclick = () => { nm.value = Q.nameFor(x); };
    node.querySelector('[data-no]').onclick = () => UI.close(node);
    node.querySelector('[data-yes]').onclick = () => { if (Q.rename(this.s, x.id, nm.value)) { Save.write(); done(); } UI.close(node); };
    UI.overlay(node);
    setTimeout(() => nm.focus(), 50);
  }

  // ---------- mystery bag ----------
  openBag() {
    const s = this.s, free = Q.bagFree(s);
    if (!free && Economy.coins < Q.BAG_PRICE) { Audio.sfx('oops'); toast(`🎁 A new free bag comes tomorrow. Extra bags are 🪙 ${Q.BAG_PRICE}.`); return; }
    const node = el(`<div class="screen overlay sq-bagp"><div class="panel center" style="max-width:440px">
      <h2>🎁 Mystery bag</h2><p class="msg">${free ? 'Your free bag for today! Tap it to open.' : `An extra bag for 🪙 ${Q.BAG_PRICE}. Tap it to open.`}</p>
      <canvas class="sq-bagc" width="300" height="230"></canvas>
      <div class="row"><button class="btn ghost" data-no>Later</button></div></div></div>`);
    const cv = node.querySelector('canvas'), ctx = cv.getContext('2d');
    let taps = 0, opened = null, t0 = performance.now(), raf;
    const draw = () => {
      const t = (performance.now() - t0) / 1000;
      ctx.clearRect(0, 0, 300, 230);
      if (!opened) {
        const sh = Math.sin(t * 30) * Math.max(0, (this.shakeT || 0) - t) * 40;
        ctx.save(); ctx.translate(150 + sh, 120); ctx.rotate(sh / 120);
        ctx.fillStyle = '#FF8FB1'; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-70, -50); ctx.lineTo(70, -50); ctx.lineTo(82, 80); ctx.quadraticCurveTo(0, 96, -82, 80); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFE06B'; rr(ctx, -74, -62, 148, 22, 8); ctx.fill(); ctx.stroke();
        text(ctx, '?', 0, 18, { size: 70, color: '#fff' });
        for (let i = 0; i < taps; i++) star(ctx, -60 + i * 60, -86, 10, '#FFE06B');
        ctx.restore();
      } else {
        const { sq, rarity } = opened;
        const glow = ctx.createRadialGradient(150, 110, 10, 150, 110, 140);
        glow.addColorStop(0, rarity.id === 'super' ? 'rgba(200,140,255,.7)' : rarity.id === 'rare' ? 'rgba(120,190,255,.6)' : 'rgba(255,240,200,.7)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glow; ctx.fillRect(0, 0, 300, 230);
        const pop = Math.min(1, (t - opened.at) * 3);
        drawStill(ctx, sq, 150, 125, 62 * Q.item('size', sq.size).s * (0.5 + pop * 0.5) * 0.85, t, 'happy');
        for (let i = 0; i < 6; i++) { const a = t * 1.5 + i; star(ctx, 150 + Math.cos(a) * 120, 110 + Math.sin(a) * 85, 7, '#FFE06B'); }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    cv.onclick = () => {
      if (opened) return;
      taps++; this.shakeT = (performance.now() - t0) / 1000 + 0.4; Audio.sfx(taps < 3 ? 'boop' : 'bigpop'); Platform.haptic('light');
      if (taps < 3) return;
      if (!free && !Economy.spend(Q.BAG_PRICE)) { UI.close(node); return; }
      if (free) s.bagDay = Q.dayKey();
      const r = Q.openBag(s);
      opened = { ...r, at: (performance.now() - t0) / 1000 };
      const saved = Q.saveToShelf(s, r.sq, { asNew: true });
      if (!saved.ok) { s.cur = Q.clean(r.sq); s.curId = null; }
      Save.write(); this.build(); this.updateHud();
      Audio.sfx(r.rarity.id === 'common' ? 'chime' : 'magic'); Platform.haptic('heavy');
      node.querySelector('.msg').innerHTML = `${r.rarity.icon} <b>${esc(r.rarity.name)}</b>: ${esc(r.sq.name)}!<br><small>${saved.ok ? 'Added to your shelf.' : 'Your shelf is full, so it is not saved yet.'}${r.newParts.length ? ` New to design with: ${r.newParts.map(k => Q.item(k, r.sq[k]).name || k).join(', ')}.` : ''}</small>`;
      node.querySelector('[data-no]').textContent = '🫳 Squish it!';
    };
    node.querySelector('[data-no]').onclick = () => { cancelAnimationFrame(raf); UI.close(node); };
    UI.overlay(node);
  }

  // ---------- squish rush ----------
  startRush() {
    if (this.rush) return;
    this.closeDrawer();
    this.rush = { left: 3 + Q.RUSH_SECS, n: 0, go: false };
    Audio.sfx('boop');
  }
  endRush() {
    const s = this.s, n = this.rush.n; this.rush = null;
    const best = n > s.rushBest; if (best) s.rushBest = n;
    if (n >= 10) this.quest('rush10');
    const coins = Math.min(15, Math.floor(n / 2));
    if (coins) Economy.add(coins);
    s.total += n; Save.write(); this.updateHud();
    if (n) this.quest('squeeze', n);
    Audio.sfx(best ? 'fanfare' : 'chime');
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:420px"><h2>⏱️ ${n} squeezes!</h2>
      <p>${best ? '🏆 A new best!' : `Your best is ${s.rushBest}.`} ${coins ? `+${coins} 🪙` : ''}</p>
      <div class="spacer"></div><div class="row"><button class="btn ghost" data-no>Done</button><button class="btn green" data-yes>Again!</button></div></div></div>`);
    node.querySelector('[data-no]').onclick = () => UI.close(node);
    node.querySelector('[data-yes]').onclick = () => { UI.close(node); this.startRush(); };
    UI.overlay(node);
  }

  // ---------- loop ----------
  update(dt) {
    this.t += dt;
    this.acc = Math.min(this.acc + dt, 0.05);
    if (this.play) { this.play.update(dt); this.acc = 0; }
    else while (this.acc >= DT) { this.step(DT); this.acc -= DT; }
    this.fxTick(dt);
    if (this.moodT > 0) { this.moodT -= dt; if (this.moodT <= 0) this.mood = null; }
    this.blinkT -= dt; if (this.blinkT < -0.14) this.blinkT = 2 + Math.random() * 3;
    for (const p of this.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.float) { p.vy -= 40 * dt; p.vx *= 1 - dt * 1.5; } else p.vy += 60 * dt; }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const f of this.floats) { f.life -= dt; f.y -= 40 * dt; }
    this.floats = this.floats.filter(f => f.life > 0);
    if (this.rush) {
      this.rush.left -= dt;
      if (!this.rush.go && this.rush.left <= Q.RUSH_SECS) { this.rush.go = true; Audio.sfx('powerup'); }
      if (this.rush.left <= 0) this.endRush();
    }
    if (this.hudNode) this.hudNode.querySelector('.gd-coins b').textContent = Economy.coins;
  }

  // effects that keep going: bubbles float up, sparkles trail off a stretch
  fxTick(dt) {
    const fx = this.sq.fx; if (this.play || (fx !== 'bubbles' && fx !== 'sparkle')) return;
    this.fxT = (this.fxT || 0) - dt; if (this.fxT > 0) return;
    const st = this.stage(), R = this.R;
    if (fx === 'bubbles') { this.fxT = 0.45; this.parts.push({ x: st.x + (Math.random() - 0.5) * R * 1.4, y: st.y - R * 0.2, vx: (Math.random() - 0.5) * 30, vy: -40, life: 2.2, kind: 'bubble', float: true, size: 5 + Math.random() * 7 }); }
    else if (this.mode === 'stretch') {
      this.fxT = 0.03;
      const p = [...this.pointers.values()][0], q = p && this.pts[p.grab];
      if (q) this.parts.push({ x: st.x + q.x + (Math.random() - 0.5) * 16, y: st.y + q.y + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 40, life: 0.7, kind: 'spark', size: 5 + Math.random() * 6 });
    } else this.fxT = 0.1;
  }

  draw(ctx) {
    const v = this.game.view, W = v.w, H = v.h, t = this.t;
    // the craft room: a soft wall, a window, two wall shelves and a table
    const wall = ctx.createLinearGradient(0, 0, 0, H);
    wall.addColorStop(0, '#FFE9F1'); wall.addColorStop(1, '#FFF4DD');
    ctx.fillStyle = wall; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    for (let x = 0; x < W; x += 60) ctx.fillRect(x, 0, 24, H * 0.72);
    const st = this.stage();
    const tableY = st.y + this.R * 0.92;
    ctx.fillStyle = '#E8B27A'; ctx.fillRect(0, tableY, W, H - tableY);
    ctx.fillStyle = '#D79A5E'; ctx.fillRect(0, tableY, W, 10);
    ctx.strokeStyle = 'rgba(74,59,42,.15)'; ctx.lineWidth = 2;
    for (let x = -40; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, tableY + 10); ctx.lineTo(x + 60, H); ctx.stroke(); }
    // a soft mat under the squishy
    ctx.fillStyle = '#B7E4F7'; ell(ctx, st.x, tableY + 26, this.R * 1.7, 30); ctx.fill();
    ctx.strokeStyle = 'rgba(74,59,42,.35)'; ctx.lineWidth = 3; ctx.stroke();
    // play date: the friends instead of the one big squishy
    if (this.play) { this.play.draw(ctx, tableY); this.drawParts(ctx); return; }
    // wall shelves with your favourite squishies (tap one to play with it)
    this.minis = [];
    if (!this.drawer && W > 760) {
      const list = Q.sortedShelf(this.s).slice(0, 6);
      const sides = [[0, list.slice(0, 3)], [1, list.slice(3, 6)]];
      for (const [side, items] of sides) {
        const x0 = side ? W - 190 : 20;
        for (let row = 0; row < 2; row++) {
          const y = 150 + row * 120;
          ctx.fillStyle = '#C98B4F'; rr(ctx, x0, y, 170, 12, 4); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
        }
        items.forEach((sq, i) => {
          const row = i < 2 ? 0 : 1, col = row ? 0.5 : i;
          const x = x0 + 45 + col * 80, y = 150 + row * 120 - 28, r = 24 * Q.item('size', sq.size).s;
          ctx.fillStyle = 'rgba(74,59,42,.15)'; ell(ctx, x, y + r * 0.9, r, 5); ctx.fill();
          drawStill(ctx, sq, x, y + (24 - r) * 0.8, r, t, sq.id === this.s.curId ? 'happy' : 'idle');
          this.minis.push({ x, y, r, id: sq.id });
        });
      }
    }
    // shadow
    const xs = this.pts.map(p => p.x), ys = this.pts.map(p => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    ctx.fillStyle = 'rgba(74,59,42,.18)'; ell(ctx, st.x + (minX + maxX) / 2, st.y + maxY + 6, (maxX - minX) * 0.48, 12); ctx.fill();
    // the squishy itself
    const sx = (maxX - minX) / this.w0, sy = (maxY - minY) / this.h0;
    let cx = 0, cy = 0; for (const p of this.pts) { cx += p.x; cy += p.y; } cx /= Q.N; cy /= Q.N;
    let restCx = 0, restCy = 0; for (const p of this.rest) { restCx += p.x; restCy += p.y; } restCx /= Q.N; restCy /= Q.N;
    const mood = this.mode === 'press' || this.mode === 'pinch' || this.mode === 'poke' || this.keyPress != null ? 'squish' : this.mode === 'stretch' ? 'stretch' : this.mood || 'idle';
    ctx.save(); ctx.translate(st.x, st.y);
    drawSquishy(ctx, this.sq, this.pts, { R: this.R, t, mood, blink: this.blinkT < 0, sx, sy, cx: cx - restCx, cy: cy - restCy, holeColor: '#B7E4F7' });
    ctx.restore();
    // fingers
    for (const p of this.pointers.values()) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(ctx, st.x + p.cur.x, st.y + p.cur.y, 22, 22); ctx.fill(); }
    this.drawParts(ctx);
    // squish rush
    if (this.rush) {
      const r = this.rush;
      if (!r.go) text(ctx, `${Math.ceil(r.left - Q.RUSH_SECS)}`, st.x, 120, { size: 80, color: '#FF8FB1' });
      else {
        text(ctx, `⏱️ ${Math.ceil(r.left)}`, st.x - 90, 110, { size: 38, color: '#fff' });
        text(ctx, `🫳 ${r.n}`, st.x + 90, 110, { size: 38, color: '#FFE06B' });
      }
    }
  }

  drawParts(ctx) {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.min(1, p.life * 1.5);
      if (p.kind === 'heart') heart(ctx, p.x, p.y, p.size || 9, '#FF6B8B');
      else if (p.kind === 'bubble') { ctx.fillStyle = 'rgba(190,235,255,.35)'; ell(ctx, p.x, p.y, p.size, p.size); ctx.fill(); ctx.strokeStyle = 'rgba(80,150,200,.7)'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.9)'; ell(ctx, p.x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.25, p.size * 0.2); ctx.fill(); }
      else if (p.kind === 'spark') star(ctx, p.x, p.y, p.size, ['#FFE06B', '#FFB3D1', '#B7E4F7'][Math.floor(p.size) % 3], null, 4, 0.35);
      else { ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.icon, p.x, p.y); }
      ctx.globalAlpha = 1;
    }
    for (const f of this.floats) { ctx.globalAlpha = Math.min(1, f.life * 2); text(ctx, f.txt, f.x, f.y, { size: 22, color: '#FFE06B' }); ctx.globalAlpha = 1; }
  }

  resize() {}
}
