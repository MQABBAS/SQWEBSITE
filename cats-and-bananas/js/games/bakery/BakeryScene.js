// 🍰 Bakery & Café: customers come to the counter with an order card. Pick the base, bake it
// (take it out when the needle is in the golden zone), spread the icing, add toppings, pour a
// drink if they want one, then ring the bell to serve. Six customers make a day.
import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, heart } from '../../core/Renderer.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import { drawCharacter } from '../../entities/Character.js';
import * as B from './Bakery.js';

const STAGES = ['base', 'bake', 'ice', 'top', 'drink', 'serve'];
const SPRINKLE = ['#FF6B8B', '#5BC0FF', '#FFD84D', '#7CE8A3', '#B79CFF'];
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (c1, c2, k) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const a = p(c1), b = p(c2); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`; };
const doughCol = k => k < 0.5 ? mix('#F8EBC8', '#E7A955', k / 0.5) : k < 0.8 ? mix('#E7A955', '#C77F35', (k - 0.5) / 0.3) : mix('#C77F35', '#6E4223', Math.min(1, (k - 0.8) / 0.2));
const icingCol = id => B.ICING.find(i => i.id === id)?.c || '#fff';

export class BakeryScene extends Scene {
  get s() { const d = Save.data.games.bakery ||= B.newState(); if (this.fixed !== d) { B.fix(d); this.fixed = d; } return d; }
  get little() { return AgeMode.is('little'); }
  get pro() { return AgeMode.is('pro'); }
  get ageMode() { return this.little ? 'little' : this.pro ? 'pro' : 'explorer'; }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('bakery');
    this.fx = [];
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove);
    addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.onKey = e => { if (e.key === 'Escape' && !e.repeat) { const ov = document.querySelector('#screens .overlay:not(.closing)'); if (ov) ov.querySelector('[data-x]')?.click(); else this.back(); } };
    addEventListener('keydown', this.onKey);
    this.nextCustomer(true);
    setTimeout(() => { if (!this.exited && !this.s.served) toast('🧁 Welcome to your bakery! Make what the customer shows on their order card.', 'good'); }, 500);
  }
  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove);
    removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove(); Save.write(); UI.clear();
  }
  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 4 }); }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  pt(e) { return this.game.toVirtual(e.clientX, e.clientY); }

  // ---------- layout ----------
  get floor() { return this.game.view.h * 0.86; }
  get plate() { const v = this.game.view; return { x: v.w * 0.5, y: this.floor - 74 }; }
  get S() { return Math.min(1.7, this.game.view.h / 330); }
  topOf() { const P = this.plate, S = this.S, top = { cupcake: -56, cookie: -20, donut: -22, cake: -48, pancakes: -38 }[this.made?.base] ?? -34; return { x: P.x, y: P.y + top * S, r: 40 * S }; }

  // ---------- flow ----------
  nextCustomer(first) {
    this.order = B.makeOrder(this.s, this.ageMode); Save.write();
    this.made = { base: null, bake: null, k: 0, icing: null, ice: 0, tops: [], placed: [], drink: null, fill: 0 };
    this.stage = 'base'; this.walkIn = first ? 0.6 : 1; this.react = null; this.topTool = null; this.pouring = false;
    Audio.sfx('chime');
    this.buildHud();
  }
  go(stage) {
    this.stage = stage;
    if (stage === 'bake') { this.made.k = 0; this.ovenOn = true; Audio.sfx('open'); }
    if (stage === 'drink' && !this.order.drink) return this.go('serve');
    this.buildHud();
  }
  pickBase(id) { if (this.stage !== 'base') return; this.made.base = id; Audio.sfx('pop'); if (id !== this.order.base && !this.little) toast('🤔 Hmm, check the order card!', 'bad'); this.go('bake'); }
  takeOut() {
    if (this.stage !== 'bake') return;
    this.ovenOn = false; this.made.bake = B.bakeGrade(this.made.k, this.ageMode);
    Audio.sfx(this.made.bake === 'golden' ? 'chime' : 'thunk');
    const msg = { golden: '✨ Perfectly golden!', soft: 'A little soft, but OK', pale: 'Still a bit pale…', toasty: '😮 A bit toasty!' }[this.made.bake];
    this.floatTxt(msg, this.plate.x, this.plate.y - 140, this.made.bake === 'golden' ? '#FFD84D' : '#fff');
    if (this.made.bake === 'golden') this.sparkle(this.topOf());
    this.go('ice');
  }
  pickIcing(id) { if (this.stage !== 'ice') return; if (this.made.icing !== id) this.made.ice = 0; this.made.icing = id; Audio.sfx('drip'); this.buildHud(); }
  pickTop(id) { if (this.stage !== 'top') return; this.topTool = id; Audio.sfx('pop'); this.updateHud(); }
  placeTop(p) {
    const T = this.topOf(), id = this.topTool; if (!id) return;
    const dx = (p.x - T.x) / (T.r), dy = (p.y - T.y) / (T.r * 0.6);
    if (dx * dx + dy * dy > 1.4 || this.made.placed.length >= 10) return;
    const P = this.plate; this.made.placed.push({ id, x: (p.x - P.x) / this.S, y: (p.y - P.y) / this.S, r: Math.random() * 6 });
    if (!this.made.tops.includes(id)) this.made.tops.push(id);
    Audio.sfx('tink'); this.updateHud();
  }
  pickDrink(id) { if (this.stage !== 'drink') return; this.made.drink = id; this.made.fill = 0; Audio.sfx('pop'); this.buildHud(); }
  serve() {
    if (this.stage !== 'serve' || this.react) return;
    const r = B.serve(this.s, this.order, { base: this.made.base, bake: this.made.bake, icing: this.made.icing, tops: this.made.tops, drink: this.made.drink, fill: this.made.fill }, this.little);
    Economy.add(r.coins); Save.write();
    Audio.sfx(r.stars === 3 ? 'fanfare' : 'coin');
    this.react = { t: 0, r };
    this.floatTxt(`${'⭐'.repeat(r.stars)}  +${r.coins} 🪙`, this.game.view.w * 0.2, this.floor - 250, '#FFD84D');
    if (r.unlocked.length) setTimeout(() => toast(`🎉 New on the menu: ${r.unlocked.join(', ')}!`, 'good'), 900);
    this.stage = 'done'; this.buildHud();
  }
  endOfDay() {
    const sum = B.newDay(this.s); Save.write();
    Audio.sfx('fanfare');
    const max = sum.served * 3;
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:440px"><h2>🌙 Day ${sum.day} done!</h2>
      <p>You served <b>${sum.served}</b> customers.</p>
      <div style="font-size:30px">⭐ ${sum.stars} / ${max}</div>
      <p>🪙 <b>+${sum.coins}</b> coins today</p>
      <p class="muted">${sum.stars >= max - 1 ? 'A perfect bakery day! 🏆' : 'Tip: read the order card carefully and take treats out in the golden zone.'}</p>
      <div class="spacer"></div><button class="btn green" data-x>🌅 Open the bakery again</button></div></div>`);
    node.querySelector('[data-x]').onclick = () => { UI.close(node); Audio.sfx('boop'); this.nextCustomer(); };
    UI.overlay(node);
  }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    const s = this.s, m = this.made, o = this.order, st = this.stage, L = this.little;
    const btn = (attr, icon, name, good, extra = '') => `<button class="gd-b bk-b ${L && good ? 'bk-glow' : ''} ${extra}" ${attr} aria-label="${esc(name)}">${icon}<span>${esc(name)}</span></button>`;
    let bar = '';
    if (st === 'base') bar = B.basesOpen(s).map(b => btn(`data-base="${b.id}"`, b.icon, b.name, b.id === o.base)).join('');
    if (st === 'bake') bar = btn('data-a="out"', '🧤', 'Take it out!', false, 'bk-big');
    if (st === 'ice') bar = B.ICING.map(i => btn(`data-ice="${i.id}"`, `<i class="bk-sw" style="background:${i.c}"></i>`, i.name, i.id === o.icing && m.icing !== i.id, m.icing === i.id ? 'on' : '')).join('');
    if (st === 'top') bar = B.toppingsOpen(s).map(t => btn(`data-top="${t.id}"`, t.icon, t.name, o.tops.includes(t.id) && !m.tops.includes(t.id), this.topTool === t.id ? 'on' : '')).join('') + btn('data-a="topsdone"', '✅', 'Done', o.tops.every(t => m.tops.includes(t)), 'bk-ok');
    if (st === 'drink') bar = (m.drink ? btn('data-a="pour"', '🫗', 'Hold to pour', true, 'bk-big') + btn('data-a="drinkdone"', '✅', 'Done', false, 'bk-ok') : B.drinksOpen(s).map(d => btn(`data-drink="${d.id}"`, d.icon, d.name, d.id === o.drink)).join(''));
    if (st === 'serve') bar = btn('data-a="serve"', '🛎️', 'Serve!', true, 'bk-big bk-ok');
    if (st === 'done') bar = btn('data-a="next"', '👋', this.s.dayServed >= B.PER_DAY ? 'Close for the day' : 'Next customer', true, 'bk-big');
    this.hudNode = el(`<div class="gd-hud bk-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">⬅</button>
        <span class="gd-pill gd-coins">🪙 <b>${Save.data.coins.toLocaleString('en-GB')}</b></span>
        <span class="gd-pill">📅 Day ${s.day} · 🧁 ${s.dayServed}/${B.PER_DAY}</span>
        <span class="grow"></span>
      </div>
      <div class="vt-bar bk-bar">${bar}</div>
      <div class="gd-hint vt-hint bk-hint"></div>
    </div>`);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if (d.base) return this.pickBase(d.base);
      if (d.ice) return this.pickIcing(d.ice);
      if (d.top) return this.pickTop(d.top);
      if (d.drink) return this.pickDrink(d.drink);
      ({ back: () => this.back(), out: () => this.takeOut(), topsdone: () => { Audio.sfx('click'); this.topTool = null; this.go('drink'); }, drinkdone: () => { Audio.sfx('click'); this.go('serve'); }, serve: () => this.serve(),
        next: () => { Audio.sfx('click'); if (this.s.dayServed >= B.PER_DAY) this.endOfDay(); else this.nextCustomer(); } })[d.a]?.();
    });
    const pour = this.hudNode.querySelector('[data-a="pour"]');
    if (pour) {
      pour.addEventListener('pointerdown', e => { e.preventDefault(); this.pouring = true; Audio.sfx('drip'); });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) pour.addEventListener(ev, () => { if (this.pouring) { this.pouring = false; const g = B.pourGrade(this.made.fill, this.little); this.floatTxt({ perfect: '✨ Perfect pour!', good: '👍 Nice!', spilled: '💦 Oops, too full!', low: 'A bit more?' }[g], this.cup.x, this.cup.y - 90, '#fff'); } });
    }
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
    this.updateHud();
  }
  updateHud() {
    const n = this.hudNode; if (!n) return;
    n.querySelector('.gd-coins b').textContent = Save.data.coins.toLocaleString('en-GB');
    n.querySelectorAll('[data-top]').forEach(b => b.classList.toggle('on', b.dataset.top === this.topTool));
    const hint = {
      base: `${this.order.name} would like… look at the order card! Pick the treat`,
      bake: '🔥 Baking! Take it out when the needle is in the golden zone',
      ice: this.made.icing ? '🖐️ Rub on the treat to spread the icing' : 'Pick the icing flavour',
      top: this.topTool ? 'Tap on the treat to add it · ✅ when done' : 'Pick a topping, then tap on the treat',
      drink: this.made.drink ? 'Hold to pour, let go at the line' : `${this.order.name} wants a drink too!`,
      serve: '🛎️ All ready! Ring the bell to serve',
      done: '',
    }[this.stage];
    n.querySelector('.bk-hint').textContent = hint;
  }

  // ---------- pointer ----------
  down(e) {
    if (this.blocked()) return;
    Audio.unlock();
    const p = this.pt(e); this.last = p; this.dragging = true;
    if (this.stage === 'top') this.placeTop(p);
  }
  move(e) {
    if (!this.dragging || this.stage !== 'ice' || !this.made.icing) return;
    const p = this.pt(e), T = this.topOf(), d = Math.hypot(p.x - this.last.x, p.y - this.last.y); this.last = p;
    if (Math.hypot(p.x - T.x, (p.y - T.y) * 1.4) > T.r * 1.5) return;
    this.made.ice = Math.min(1, this.made.ice + d / (this.little ? 260 : 460));
    if (Math.random() < 0.25) this.fx.push({ kind: 'blob', x: p.x, y: p.y, vy: -30, life: 0.5, color: icingCol(this.made.icing) });
    if (Math.random() < 0.06) Audio.sfx('slime');
    if (this.made.ice >= 1) { Audio.sfx('chime'); this.sparkle(T); if (this.made.icing !== this.order.icing && !this.little) toast('🤔 Hmm, was that the flavour on the card?', 'bad'); this.go('top'); }
  }
  up() { this.dragging = false; }

  floatTxt(txt, x, y, color) { this.fx.push({ kind: 'txt', txt, x, y, vy: -26, life: 1.6, color }); }
  sparkle(q) { for (let i = 0; i < 10; i++) this.fx.push({ kind: 'spark', x: q.x, y: q.y, vx: Math.cos(i * 0.63) * 110, vy: Math.sin(i * 0.63) * 110 - 30, life: 0.8 }); }

  // ---------- loop ----------
  update(dt) {
    super.update(dt);
    this.walkIn = Math.max(0, (this.walkIn || 0) - dt * 1.6);
    if (this.stage === 'bake' && this.ovenOn) {
      this.made.k += dt / (this.little ? 4.2 : this.pro ? 2.6 : 3.4);
      if (Math.random() < dt * 3) this.fx.push({ kind: 'steam', x: this.plate.x + (Math.random() - 0.5) * 60, y: this.plate.y - 150, vy: -40, life: 1 });
      if (this.made.k >= 1.05) { this.made.k = 1.05; this.takeOut(); }
    }
    if (this.stage === 'drink' && this.pouring) {
      this.made.fill = Math.min(1.05, this.made.fill + dt / (this.little ? 2.4 : 1.8));
      if (Math.random() < 0.2) Audio.sfx('drip');
    }
    if (this.react) this.react.t += dt;
    for (const f of this.fx) { f.life -= dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; }
    this.fx = this.fx.filter(f => f.life > 0);
  }

  draw(ctx) {
    const { w, h } = this.game.view, fl = this.floor;
    // café wall, window, shelves
    ctx.fillStyle = '#FFE9F0'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FFD6E5'; for (let x = 0; x < w; x += 56) ctx.fillRect(x, 0, 28, fl);
    ctx.fillStyle = '#B9E3FF'; ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 6; rr(ctx, w * 0.04, h * 0.12, w * 0.16, h * 0.32, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7CC95A'; ell(ctx, w * 0.12, h * 0.44 - 8, w * 0.08, 18); ctx.fill();
    // awning stripes across the top
    for (let x = 0, i = 0; x < w; x += 50, i++) { ctx.fillStyle = i % 2 ? '#fff' : '#FF8FB1'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 50, 0); ctx.lineTo(x + 50, 26); ctx.quadraticCurveTo(x + 25, 42, x, 26); ctx.fill(); }
    // display case on the right
    const cx = w * 0.82;
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, cx - w * 0.13, h * 0.2, w * 0.26, h * 0.3, 12); ctx.fill(); ctx.stroke();
    B.BASES.forEach((b, i) => text(ctx, b.icon, cx - w * 0.1 + (i % 3) * w * 0.1, h * 0.29 + Math.floor(i / 3) * h * 0.12, { size: 30, stroke: null }));
    text(ctx, '🧁 Banana Bakery', w * 0.5, 64, { size: 24, color: '#C2477A', stroke: '#fff' });
    // customer
    const o = this.order, cxp = w * 0.17 - this.walkIn * w * 0.3, R = this.react;
    const hop = R && R.t < 1 ? Math.abs(Math.sin(R.t * 10)) * 18 * (R.r.stars / 3) : 0;
    drawCharacter(ctx, o.look, { x: cxp, y: fl - hop, scale: o.look.type === 'person' ? 1.7 : 2, t: this.t, facing: 1, anim: this.walkIn > 0 ? 'walk' : 'idle' });
    if (R && R.r.stars === 3) for (let i = 0; i < 3; i++) { const k = (this.t * 0.8 + i / 3) % 1; ctx.globalAlpha = 1 - k; heart(ctx, cxp + 20 + i * 14, fl - 180 - k * 50, 9, '#FF6FA8'); ctx.globalAlpha = 1; }
    // counter
    ctx.fillStyle = '#C98B4F'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, w * 0.3, fl - 70, w * 0.75, 90, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E9B07A'; rr(ctx, w * 0.29, fl - 80, w * 0.77, 16, 8); ctx.fill(); ctx.stroke();
    this.drawOrder(ctx, cxp + 10, fl - 300);
    // stage art
    if (this.stage === 'bake') this.drawOven(ctx);
    else {
      const P = this.plate;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; ell(ctx, P.x, P.y + 4, 80 * this.S, 16 * this.S); ctx.fill(); ctx.stroke();
      if (this.made.base) this.drawTreat(ctx, P.x, P.y, this.S, this.made);
      if (this.stage === 'ice' && this.made.icing && this.made.ice < 1) { const T = this.topOf(); ctx.globalAlpha = 0.4 + Math.sin(this.t * 5) * 0.25; ctx.setLineDash([8, 6]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ell(ctx, T.x, T.y, T.r, T.r * 0.6); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; this.ring(ctx, T.x + T.r + 30, T.y - 40, this.made.ice); }
      if (this.made.drink || this.stage === 'drink' && this.order.drink) this.drawCup(ctx);
    }
    if (this.stage === 'top' && this.topTool && this.last) text(ctx, B.TOPPINGS.find(t => t.id === this.topTool).icon, this.last.x + 18, this.last.y - 18, { size: 34, stroke: null });
    for (const f of this.fx) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.5));
      if (f.kind === 'txt') text(ctx, f.txt, f.x, f.y, { size: 24, color: f.color });
      else if (f.kind === 'blob') { ctx.fillStyle = f.color; ell(ctx, f.x, f.y, 6, 5); ctx.fill(); }
      else if (f.kind === 'steam') { ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, f.x, f.y, 10 + (1 - f.life) * 10, 7); ctx.fill(); }
      else star(ctx, f.x, f.y, 6, '#FFF6A6', null, 4, 0.4);
      ctx.globalAlpha = 1;
    }
  }
  ring(ctx, x, y, k) {
    ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#7CE8A3'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 16, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
  }
  drawOrder(ctx, x, y) {
    const o = this.order, items = [B.BASES.find(b => b.id === o.base).icon, null, ...o.tops.map(t => B.TOPPINGS.find(x => x.id === t).icon), ...(o.drink ? [B.DRINKS.find(d => d.id === o.drink).icon] : [])];
    const wd = 36 + items.length * 46;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, x - wd / 2, y - 34, wd, 68, 16); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 12, y + 34); ctx.lineTo(x, y + 50); ctx.lineTo(x + 8, y + 34); ctx.closePath(); ctx.fill(); ctx.stroke();
    items.forEach((ic, i) => {
      const ix = x - wd / 2 + 41 + i * 46;
      if (ic) text(ctx, ic, ix, y + 2, { size: 30, stroke: null });
      else { ctx.fillStyle = icingCol(o.icing); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ell(ctx, ix, y, 15, 15); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ell(ctx, ix - 5, y - 5, 4, 3); ctx.fill(); }
    });
    text(ctx, `${o.name}'s order`, x, y - 46, { size: 16, color: '#7A3B57', stroke: '#fff' });
  }
  drawOven(ctx) {
    const P = this.plate, S = this.S, ow = 150 * S, oh = 120 * S, ox = P.x - ow / 2, oy = P.y - oh + 10;
    ctx.fillStyle = '#D8DEE8'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, ox - 14, oy - 40, ow + 28, oh + 54, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3A2A20'; rr(ctx, ox, oy, ow, oh, 10); ctx.fill(); ctx.stroke();
    const glow = ctx.createRadialGradient(P.x, oy + oh * 0.7, 6, P.x, oy + oh * 0.7, ow * 0.6); glow.addColorStop(0, 'rgba(255,170,60,.9)'); glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow; rr(ctx, ox, oy, ow, oh, 10); ctx.fill();
    this.drawTreat(ctx, P.x, oy + oh - 14, S * 0.8, this.made);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#9AA4B2'; ell(ctx, ox + 20 + i * 24, oy - 22, 7, 7); ctx.fill(); ctx.stroke(); }
    // the gauge
    const gw = Math.min(360, this.game.view.w * 0.4), gx = P.x - gw / 2, gy = oy - 84, [a, b] = B.bakeZone(this.ageMode);
    ctx.fillStyle = '#fff'; ctx.lineWidth = 3; rr(ctx, gx - 6, gy - 6, gw + 12, 32, 12); ctx.fill(); ctx.stroke();
    const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0); grad.addColorStop(0, '#F8EBC8'); grad.addColorStop(0.55, '#E7A955'); grad.addColorStop(1, '#6E4223');
    ctx.fillStyle = grad; rr(ctx, gx, gy, gw, 20, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,216,77,.9)'; ctx.strokeStyle = '#E0A000'; ctx.lineWidth = 2; rr(ctx, gx + a * gw, gy - 3, (b - a) * gw, 26, 6); ctx.fill(); ctx.stroke();
    text(ctx, '✨', gx + (a + b) / 2 * gw, gy + 10, { size: 16, stroke: null });
    const nx = gx + Math.min(1, this.made.k) * gw;
    ctx.fillStyle = '#E2445C'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(nx, gy + 24); ctx.lineTo(nx - 9, gy + 40); ctx.lineTo(nx + 9, gy + 40); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillRect(nx - 2, gy - 4, 4, 28);
  }
  get cup() { const P = this.plate; return { x: P.x + 140 * this.S, y: P.y + 4 }; }
  drawCup(ctx) {
    const { x, y } = this.cup, S = this.S, d = B.DRINKS.find(d => d.id === this.made.drink), cw = 34 * S, ch = 62 * S;
    ctx.save(); ctx.beginPath(); ctx.moveTo(x - cw, y - ch); ctx.lineTo(x + cw, y - ch); ctx.lineTo(x + cw * 0.75, y); ctx.lineTo(x - cw * 0.75, y); ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); ctx.clip();
    if (d) { const f = Math.min(1, this.made.fill); ctx.fillStyle = d.c; ctx.fillRect(x - cw, y - ch * f, cw * 2, ch * f + 2); }
    ctx.restore();
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - cw, y - ch); ctx.lineTo(x - cw * 0.75, y); ctx.lineTo(x + cw * 0.75, y); ctx.lineTo(x + cw, y - ch); ctx.stroke();
    // the fill line
    const ly = y - ch * B.FILL.target; ctx.setLineDash([6, 4]); ctx.strokeStyle = '#E2445C'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - cw - 6, ly); ctx.lineTo(x + cw + 6, ly); ctx.stroke(); ctx.setLineDash([]);
    if (this.made.fill > 1) { ctx.fillStyle = d.c; ell(ctx, x + cw * 0.9, y - 4, 16, 5); ctx.fill(); }
    if (this.pouring && d) { ctx.fillStyle = d.c; ctx.fillRect(x - 4, y - ch - 70, 8, 70 + ch * (1 - Math.min(1, this.made.fill))); text(ctx, '🫗', x + 10, y - ch - 86, { size: 40, stroke: null }); }
    if (d) text(ctx, d.icon, x, y + 24, { size: 22, stroke: null });
  }
  drawTreat(ctx, x, y, S, m) {
    const dough = doughCol(m.base && m.bake ? { pale: 0.15, soft: 0.42, golden: 0.66, toasty: 0.95 }[m.bake] : m.k * 0.95);
    const ice = m.icing ? icingCol(m.icing) : null, c = m.ice || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(S, S); ctx.lineWidth = 2.5 / S * 1.2; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
    const T = [0, -34];
    if (m.base === 'cupcake') {
      ctx.fillStyle = '#7FC8FF'; ctx.beginPath(); ctx.moveTo(-34, -30); ctx.lineTo(34, -30); ctx.lineTo(24, 0); ctx.lineTo(-24, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 12, -29); ctx.lineTo(i * 9, -1); ctx.stroke(); } ctx.strokeStyle = OUT;
      ctx.fillStyle = dough; ell(ctx, 0, -32, 38, 18); ctx.fill(); ctx.stroke();
      if (ice && c > 0) { ctx.fillStyle = ice; ctx.globalAlpha = Math.min(1, 0.3 + c); for (let i = 0; i < 3; i++) { const k = Math.min(1, c * 3 - i); if (k <= 0) break; ell(ctx, 0, -40 - i * 12, (36 - i * 10) * k, (14 - i * 2) * k); ctx.fill(); ctx.stroke(); } ctx.globalAlpha = 1; }
    } else if (m.base === 'cookie') {
      ctx.fillStyle = dough; ell(ctx, 0, -10, 48, 16); ctx.fill(); ctx.stroke(); ctx.fillRect(-48, -10, 96, 6); ell(ctx, 0, -18, 48, 16); ctx.fill(); ctx.stroke();
      if (ice && c > 0) { ctx.fillStyle = ice; ctx.globalAlpha = Math.min(1, 0.3 + c); ell(ctx, 0, -19, 40 * c, 12 * c); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
      T[1] = -20;
    } else if (m.base === 'donut') {
      ctx.fillStyle = dough; ell(ctx, 0, -16, 50, 22); ctx.fill(); ctx.stroke();
      if (ice && c > 0) { ctx.fillStyle = ice; ctx.globalAlpha = Math.min(1, 0.3 + c); ell(ctx, 0, -20, 44 * Math.max(0.5, c), 17 * Math.max(0.5, c)); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.fillStyle = '#fff'; ell(ctx, 0, -20, 12, 6); ctx.fill(); ctx.stroke();
      T[1] = -22;
    } else if (m.base === 'cake') {
      ctx.fillStyle = dough; ctx.beginPath(); ctx.moveTo(-46, -6); ctx.lineTo(42, -6); ctx.lineTo(42, -50); ctx.lineTo(-46, -36); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF4E0'; ctx.fillRect(-45, -24, 86, 6);
      if (ice && c > 0) { ctx.fillStyle = ice; ctx.globalAlpha = Math.min(1, 0.3 + c); ctx.beginPath(); ctx.moveTo(-46, -36); ctx.lineTo(-46 + 88 * c, -36 - 14 * c); ctx.lineTo(-46 + 88 * c, -44 - 14 * c); ctx.lineTo(-46, -44); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
      T[1] = -48;
    } else if (m.base === 'pancakes') {
      for (let i = 0; i < 3; i++) { ctx.fillStyle = dough; ell(ctx, 0, -8 - i * 12, 46, 12); ctx.fill(); ctx.stroke(); }
      if (ice && c > 0) { ctx.fillStyle = ice; ctx.globalAlpha = Math.min(1, 0.3 + c); ell(ctx, 0, -34, 34 * c, 8 * c); ctx.fill(); for (let i = 0; i < Math.floor(c * 4); i++) { ctx.beginPath(); ctx.ellipse(-30 + i * 20, -26, 4, 10, 0, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; }
      T[1] = -36;
    }
    for (const p of m.placed || []) {
      if (p.id === 'sprinkles') SPRINKLE.forEach((col, i) => { ctx.fillStyle = col; ctx.save(); ctx.translate(p.x + Math.cos(i * 1.3 + p.r) * 9, p.y + Math.sin(i * 2.1 + p.r) * 5); ctx.rotate(i + p.r); ctx.fillRect(-3, -1, 6, 2.4); ctx.restore(); });
      else if (p.id === 'candle') { ctx.fillStyle = '#7FC8FF'; ctx.fillRect(p.x - 2.5, p.y - 22, 5, 22); ctx.strokeRect(p.x - 2.5, p.y - 22, 5, 22); ctx.fillStyle = '#FFB020'; ell(ctx, p.x, p.y - 27 + Math.sin(this.t * 12) * 0.6, 3, 5); ctx.fill(); }
      else text(ctx, B.TOPPINGS.find(t => t.id === p.id).icon, p.x, p.y, { size: 16, stroke: null });
    }
    ctx.restore();
  }
}
