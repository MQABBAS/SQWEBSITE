// 🐾 Pet Vet & Grooming: pets wait with their owners, you pick one, find the right tool for
// each step (look, listen, thermometer, tweezers, cream, plaster, bath…), then groom them
// with a bow or a hat and send them home happy. Nobody fails: wrong tools only cost a star.
import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, heart } from '../../core/Renderer.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import { drawCharacter, ANCH, heroSound } from '../../entities/Character.js';
import * as V from './Vet.js';

const PS = 2.6; // patient size on the exam table

// where things are on a patient, in character space (feet at 0,0, facing right)
function spotsOf(type) {
  const a = ANCH[type] || ANCH.cat, eyes = a.eyes, ex = eyes.reduce((s, e) => s + e[0], 0) / eyes.length, ey = eyes.reduce((s, e) => s + e[1], 0) / eyes.length;
  const ch = a.cheeks, mx = (ch[0][0] + ch[1][0]) / 2, my = (ch[0][1] + ch[1][1]) / 2;
  const bird = type === 'chicken' || type === 'parrot';
  return {
    head: [ex, ey - 6], nose: [mx + 2, my - 4], mouth: [mx + 3, my + 2], cheek: ch[1], chest: [a.neck[0], a.neck[1] + 13],
    body: [a.neck[0] - 4, a.neck[1] + 12], paw: bird ? [a.neck[0] + 4, -4] : [a.neck[0] + 9, -5],
    paws: bird ? [[a.neck[0] - 4, -3], [a.neck[0] + 6, -3]] : [[-8, -4], [2, -4], [a.neck[0] + 4, -4], [a.neck[0] + 13, -4]],
    bodyR: bird ? 18 : 24,
  };
}

export class VetScene extends Scene {
  get s() { const d = Save.data.games.vet ||= V.newState(); if (this.fixed !== d) { V.fix(d); this.fixed = d; } return d; }
  get little() { return AgeMode.is('little'); }
  get pro() { return AgeMode.is('pro'); }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('vet');
    V.fillQueue(this.s); Save.write();
    this.fx = []; this.mode = 'wait'; this.visit = null;
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove);
    addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.onKey = e => { if (e.key === 'Escape' && !e.repeat) { const ov = document.querySelector('#screens .overlay:not(.closing)'); if (ov) ov.querySelector('[data-x]')?.click(); else this.backBtn(); } };
    addEventListener('keydown', this.onKey);
    this.buildHud();
    setTimeout(() => { if (!this.exited && !this.s.treated) toast('🐾 Welcome, Doctor! Tap a pet in the waiting room to help it.', 'good'); }, 500);
  }
  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove);
    removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove();
    Save.write(); UI.clear();
  }
  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 4 }); }
  backBtn() {
    if (this.mode === 'wait') return this.back();
    Audio.sfx('boop');
    // the patient waits for you: back to the waiting room, same place in the queue
    this.mode = 'wait'; this.visit = null; this.tool = null; this.buildHud();
  }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  pt(e) { return this.game.toVirtual(e.clientX, e.clientY); }

  // ---------- layout ----------
  get floor() { return this.game.view.h * 0.8; }
  slot(i) { const w = this.game.view.w; return { x: w * (0.27 + i * 0.23), y: this.floor }; }
  get table() { const v = this.game.view; return { x: v.w * 0.47, y: v.h * 0.64 }; }
  toScreen([x, y]) { const t = this.table; return { x: t.x + x * PS, y: t.y + y * PS }; }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    const s = this.s, v = this.visit, wait = this.mode === 'wait';
    let bar = '';
    if (this.mode === 'exam') {
      bar = `<div class="vt-bar">${this.tray.map(t => `<button class="gd-b vt-tool" data-tool="${t}" aria-label="${V.TOOLS[t].name}">${V.TOOLS[t].icon}<span>${V.TOOLS[t].name}</span></button>`).join('')}</div>`;
    } else if (this.mode === 'groom') {
      bar = `<div class="vt-bar">${V.STYLE.map(st => { const open = V.styleOpen(s, st.id), on = v.cos[st.slot] === st.id; return `<button class="gd-b vt-style ${on ? 'on' : ''} ${open ? '' : 'locked'}" data-style="${st.id}" aria-label="${st.name}">${open ? st.icon : '🔒'}<span>${open ? st.name : `${st.at} pets`}</span></button>`; }).join('')}
        <button class="gd-b vt-home" data-a="home">🏠 <span>Go home!</span></button></div>`;
    }
    this.hudNode = el(`<div class="gd-hud vt-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(wait ? backLabel(this.data.from || 'hub', 'Back to the ') : 'Back to the waiting room')}">⬅</button>
        <span class="gd-pill gd-coins">🪙 <b>${Save.data.coins.toLocaleString('en-GB')}</b></span>
        <span class="gd-pill">🐾 ${s.treated} · ⭐ ${s.stars}</span>
        <span class="grow"></span>
        ${wait ? '<button class="gd-b" data-a="book">📒 <span>Patient book</span></button>' : ''}
      </div>
      ${bar}
      <div class="gd-hint vt-hint"></div>
    </div>`);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tool) return this.pickTool(b.dataset.tool);
      if (b.dataset.style) return this.pickStyle(b.dataset.style);
      Audio.sfx('click');
      ({ back: () => this.backBtn(), book: () => this.openBook(), home: () => this.goHome() })[b.dataset.a]?.();
    });
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
    this.updateHud();
  }
  updateHud() {
    const n = this.hudNode; if (!n) return;
    n.querySelector('.gd-coins b').textContent = Save.data.coins.toLocaleString('en-GB');
    const v = this.visit, st = v && V.stepsFor(v.p.ail)[v.step];
    let hint = 'Tap a pet to bring it to the exam table 🩺';
    if (this.mode === 'exam' && st) hint = `${st.say} ${this.tool === st.tool ? '' : '· pick a tool below'}`;
    if (this.mode === 'groom') hint = `✨ ${v.p.name} is all better! Add something pretty, then send them home`;
    n.querySelector('.vt-hint').textContent = hint;
    n.querySelectorAll('.vt-tool').forEach(b => {
      b.classList.toggle('on', b.dataset.tool === this.tool);
      b.classList.toggle('vt-glow', !!st && b.dataset.tool === st.tool && this.tool !== st.tool && (this.little || this.showHint));
    });
  }

  // ---------- the waiting room ----------
  pickPatient(i) {
    const p = this.s.queue[i]; if (!p) return;
    Audio.sfx(heroSound(p.look) || 'pop');
    const v = this.visit = V.newVisit(p);
    v.cos = {}; v.fleas = []; v.mud = 1; v.wet = 0; v.idle = 0;
    const steps = V.stepsFor(p.ail);
    const need = [...new Set(steps.map(s => s.tool))];
    const decoys = Object.keys(V.TOOLS).filter(t => !need.includes(t)).sort(() => Math.random() - 0.5).slice(0, this.little ? 0 : this.pro ? 4 : 2);
    this.tray = [...need, ...decoys].sort(() => Math.random() - 0.5);
    this.mode = 'exam'; this.tool = null; this.showHint = false; this.held = 0;
    if (steps[0].act === 'fleas') this.makeFleas();
    this.buildHud();
    this.say(`${p.name}: "${V.AILMENTS[p.ail].say}"`, 3);
  }
  say(txt, t = 2) { this.bubble = { txt, t }; }

  // ---------- tools ----------
  pickTool(id) {
    const v = this.visit; if (!v || this.mode !== 'exam') return;
    const r = V.tryTool(v, id, this.little);
    if (r === 'ok') { this.tool = id; Audio.sfx('pop'); v.idle = 0; }
    else { this.tool = null; Audio.sfx('oops'); this.showHint = true; toast(`🤔 Not the ${V.TOOLS[id].name.toLowerCase()} yet. ${V.stepsFor(v.p.ail)[v.step].say}!`, 'bad'); }
    this.updateHud();
  }
  get step() { const v = this.visit; return v && V.stepsFor(v.p.ail)[v.step]; }
  spot(name) { return spotsOf(this.visit.p.type)[name]; }
  pawsList() { return spotsOf(this.visit.p.type).paws; }

  down(e) {
    if (this.blocked()) return;
    Audio.unlock();
    const p = this.pt(e); this.hover = p;
    if (this.mode === 'wait') {
      for (let i = 0; i < this.s.queue.length; i++) { const q = this.slot(i); if (Math.abs(p.x - q.x) < 80 && p.y > q.y - 170 && p.y < q.y + 20) return this.pickPatient(i); }
      return;
    }
    if (this.mode === 'groom') { const sp = this.toScreen(this.spot('head')); if (Math.hypot(sp.x - p.x, sp.y - p.y) < 70) { this.love = 1.5; Audio.sfx(heroSound(this.visit.p.look) || 'pop'); } return; }
    const st = this.step; if (!st) return;
    this.ptr = { id: e.pointerId, start: p, last: p };
    this.game.canvas.setPointerCapture?.(e.pointerId);
    if (this.tool !== st.tool) { if (this.near(p, st.at, 1.6)) { this.showHint = true; this.updateHud(); toast(`${V.TOOLS[st.tool].icon} Pick the ${V.TOOLS[st.tool].name.toLowerCase()} first!`, 'good'); } return; }
    const v = this.visit;
    if (st.act === 'tap' && this.near(p, st.at)) this.doneStep();
    else if (st.act === 'paws') {
      const i = spotsOf(v.p.type).paws.findIndex((q, k) => !v.hits.includes(k) && Math.hypot(this.toScreen(q).x - p.x, this.toScreen(q).y - p.y) < 34);
      if (i >= 0) { v.hits.push(i); Audio.sfx('tink'); this.sparkAt(this.toScreen(spotsOf(v.p.type).paws[i]), '#fff'); if (v.hits.length >= spotsOf(v.p.type).paws.length) this.doneStep(); }
    } else if (st.act === 'fleas') {
      const f = v.fleas.find(f => !f.got && Math.hypot(this.toScreen([f.x, f.y]).x - p.x, this.toScreen([f.x, f.y]).y - p.y) < 30);
      if (f) { f.got = true; Audio.sfx('pop'); this.sparkAt(this.toScreen([f.x, f.y]), '#FFD84D'); if (v.fleas.every(f => f.got)) this.doneStep(); }
    } else if (st.act === 'hold' && this.near(p, st.at)) { this.holding = true; if (st.tool === 'steth') Audio.sfx('heartbeat'); }
  }
  near(p, at, k = 1) {
    const q = this.toScreen(this.spot(at)), r = (at === 'body' ? spotsOf(this.visit.p.type).bodyR * PS : 34) * k;
    return Math.hypot(q.x - p.x, q.y - p.y) < r;
  }
  move(e) {
    const p = this.pt(e); this.hover = p;
    if (!this.ptr || this.ptr.id !== e.pointerId || this.mode !== 'exam') return;
    const d = Math.hypot(p.x - this.ptr.last.x, p.y - this.ptr.last.y); this.ptr.last = p;
    const st = this.step, v = this.visit; if (!st || this.tool !== st.tool) return;
    if (st.act === 'rub' && this.near(p, st.at, 1.4)) {
      v.progress = Math.min(1, v.progress + d / (this.little ? 380 : 620));
      if (Math.random() < 0.3) this.fx.push({ kind: st.tool === 'shower' ? 'drop' : st.tool === 'sponge' ? 'bubble' : st.tool === 'cuddle' ? 'heart' : st.tool === 'dryer' ? 'puff' : 'spark', x: p.x, y: p.y, vx: (Math.random() - 0.5) * 60, vy: st.tool === 'shower' ? 180 : -40 - Math.random() * 40, life: 0.8 });
      if (Math.random() < 0.08) Audio.sfx({ sponge: 'slime', shower: 'drip', dryer: 'whoosh', cuddle: heroSound(v.p.look) || 'pop', toothbrush: 'tap', brush: 'tap', cream: 'tap' }[st.tool] || 'tap');
      if (v.progress >= 1) this.doneStep();
    }
    if (st.act === 'pull' && this.near(this.ptr.start, st.at, 1.2)) {
      v.pull = Math.min(1, Math.hypot(p.x - this.ptr.start.x, p.y - this.ptr.start.y) / 90);
      if (v.pull >= 1) { this.ptr = null; Audio.sfx('pop'); this.doneStep(); }
    }
    if (st.act === 'hold' && this.holding && !this.near(p, st.at, 1.4)) this.holding = false;
  }
  up(e) { if (this.ptr && this.ptr.id === e.pointerId) { this.ptr = null; this.holding = false; if (this.visit) this.visit.pull = 0; } }

  sparkAt(q, color = '#FFF6A6') { for (let i = 0; i < 8; i++) this.fx.push({ kind: 'spark', x: q.x, y: q.y, vx: Math.cos(i) * 90, vy: Math.sin(i) * 90 - 30, life: 0.7, color }); }
  doneStep() {
    const v = this.visit, st = this.step;
    this.holding = false; this.ptr = null;
    const q = this.toScreen(this.spot(st.at));
    this.sparkAt(q);
    Audio.sfx({ medicine: 'gulp', treat: 'nom', tissue: 'boop', thermo: 'beep', plaster: 'tap', look: 'twinkle' }[st.tool] || 'chime');
    if (st.tool === 'plaster') (v.plasters ||= []).push(st.at);
    if (st.tool === 'thermo') this.fx.push({ kind: 'txt', txt: '🌡️ 38.5° a bit warm', x: q.x + 60, y: q.y - 40, vy: -20, life: 1.8, color: '#fff' });
    if (st.tool === 'look' && st.at === 'mouth') this.fx.push({ kind: 'txt', txt: '"Aaah!"', x: q.x + 40, y: q.y - 40, vy: -20, life: 1.4, color: '#fff' });
    if (st.tool === 'sponge') v.mud = 0;
    if (st.tool === 'shower') v.wet = 1;
    if (st.tool === 'dryer') v.wet = 0;
    const done = V.finishStep(v);
    this.tool = null; this.showHint = false; v.idle = 0;
    if (V.stepsFor(v.p.ail)[v.step]?.act === 'fleas') this.makeFleas();
    if (done) this.cured(); else { Audio.sfx('chime'); this.updateHud(); }
  }
  makeFleas() { const v = this.visit, r = spotsOf(v.p.type).bodyR, b = spotsOf(v.p.type).body; v.fleas = Array.from({ length: this.little ? 4 : 6 }, (_, i) => ({ x: b[0] + Math.cos(i * 2.1) * r * 0.6, y: b[1] + Math.sin(i * 1.7) * r * 0.5, ph: i, got: false })); }
  cured() {
    const v = this.visit;
    Audio.sfx('fanfare'); this.love = 2; this.jumpT = 0.8;
    this.say(`${v.p.name}: "I feel much better! Thank you, Doctor!"`, 2.6);
    this.mode = 'groom'; this.buildHud();
  }

  // ---------- grooming + going home ----------
  pickStyle(id) {
    const st = V.STYLE.find(x => x.id === id), v = this.visit; if (!st || !v) return;
    if (!V.styleOpen(this.s, id)) { Audio.sfx('oops'); toast(`🔒 Help ${st.at} pets to unlock the ${st.name.toLowerCase()}!`, 'bad'); return; }
    v.cos[st.slot] = v.cos[st.slot] === id ? undefined : id;
    Audio.sfx('magic'); this.sparkAt(this.toScreen(this.spot('head')), '#FFB3D1');
    this.buildHud();
  }
  goHome() {
    const v = this.visit; if (!v) return;
    const r = V.discharge(this.s, v);
    const extra = Object.values(v.cos).filter(Boolean).length ? 2 : 0;
    Economy.add(r.coins + extra);
    V.fillQueue(this.s); Save.write();
    Audio.sfx('coin');
    const p = v.p, starsRow = [1, 2, 3].map(i => `<span style="opacity:${i <= r.stars ? 1 : 0.25}">⭐</span>`).join('');
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:440px"><h2>🏠 ${esc(p.name)} is going home!</h2>
      <div style="font-size:40px">${starsRow}</div>
      <p>${esc(p.owner.name)} says: "Thank you so much, Doctor! ${esc(p.name)} looks wonderful!"</p>
      <p>🪙 <b>+${r.coins + extra}</b> coins${extra ? ' (with a grooming tip!)' : ''}</p>
      ${r.stars < 3 ? '<p class="muted">Tip: pick the right tool first time for 3 stars.</p>' : ''}
      ${r.unlocked.length ? `<p>🎉 New: <b>${r.unlocked.map(esc).join(', ')}</b></p>` : ''}
      <div class="spacer"></div><button class="btn green" data-x>Next patient 🐾</button></div></div>`);
    node.querySelector('[data-x]').onclick = () => { UI.close(node); Audio.sfx('boop'); };
    UI.overlay(node);
    this.leaving = { p, cos: { ...v.cos }, t: 0 };
    this.mode = 'wait'; this.visit = null; this.tool = null;
    this.buildHud();
  }
  openBook() {
    const s = this.s;
    const rows = V.SPECIES.map(sp => {
      const open = s.treated >= sp.at, got = s.book[sp.type] || {};
      return `<div class="vt-brow"><b>${open ? esc(sp.name) : '🔒 ' + sp.at + ' pets'}</b><span>${Object.entries(V.AILMENTS).map(([k, a]) => `<i class="${got[k] ? 'got' : ''}" title="${esc(a.name)}">${got[k] ? a.icon : '·'}</i>`).join('')}</span></div>`;
    }).join('');
    const node = el(`<div class="screen overlay"><div class="panel has-close" style="max-width:560px"><button class="close-x" data-x aria-label="Close">✕</button><h2>📒 Patient book</h2>
      <p class="muted" style="margin:0 0 8px">${V.bookCount(s)} of ${V.BOOK_SIZE} patients helped · 🐾 ${s.treated} visits · best day ${s.best}</p><div class="vt-book">${rows}</div></div></div>`);
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    UI.overlay(node);
  }

  // ---------- loop ----------
  update(dt) {
    super.update(dt);
    const v = this.visit, st = this.step;
    if (this.bubble) { this.bubble.t -= dt; if (this.bubble.t <= 0) this.bubble = null; }
    this.love = Math.max(0, (this.love || 0) - dt); this.jumpT = Math.max(0, (this.jumpT || 0) - dt);
    if (v && this.mode === 'exam' && st) {
      v.idle += dt;
      if (!this.showHint && !this.pro && v.idle > 6) { this.showHint = true; this.updateHud(); }
      if (st.act === 'hold' && this.holding && this.tool === st.tool) {
        v.progress = Math.min(1, v.progress + dt / (this.little ? 0.8 : 1.6));
        if (st.tool === 'steth' && Math.floor(this.t * 1.6) !== this.beat) { this.beat = Math.floor(this.t * 1.6); Audio.sfx('heartbeat'); }
        if (v.progress >= 1) this.doneStep();
      }
      for (const f of v.fleas || []) if (!f.got) { f.ph += dt * 3; }
    }
    if (this.leaving) { this.leaving.t += dt; if (this.leaving.t > 3) this.leaving = null; }
    for (const f of this.fx) { f.life -= dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; }
    this.fx = this.fx.filter(f => f.life > 0);
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    this.drawRoom(ctx, w, h);
    if (this.mode === 'wait') this.drawWaiting(ctx, w, h); else this.drawExam(ctx, w, h);
    for (const f of this.fx) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.5));
      if (f.kind === 'txt') text(ctx, f.txt, f.x, f.y, { size: 20, color: f.color });
      else if (f.kind === 'heart') heart(ctx, f.x, f.y, 6, '#FF6FA8');
      else if (f.kind === 'bubble') { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.strokeStyle = 'rgba(120,170,220,.9)'; ctx.lineWidth = 1.5; ell(ctx, f.x, f.y, 7, 7); ctx.fill(); ctx.stroke(); }
      else if (f.kind === 'drop') { ctx.fillStyle = '#7FC8FF'; ell(ctx, f.x, f.y, 3, 5); ctx.fill(); }
      else if (f.kind === 'puff') { ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, f.x, f.y, 9, 6); ctx.fill(); }
      else star(ctx, f.x, f.y, 5, f.color || '#FFF6A6', null, 4, 0.4);
      ctx.globalAlpha = 1;
    }
    if (this.bubble) this.drawBubble(ctx, this.bubble.txt, w / 2, h * 0.13);
  }
  drawRoom(ctx, w, h) {
    const fl = this.floor;
    ctx.fillStyle = '#CFEFE6'; ctx.fillRect(0, 0, w, fl);
    ctx.fillStyle = '#B7E3D7'; for (let x = 0; x < w; x += 60) ctx.fillRect(x, 0, 30, fl);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, fl - 70, w, 70); ctx.fillStyle = '#9ED8C8'; ctx.fillRect(0, fl - 74, w, 6);
    ctx.fillStyle = '#F4E3C3'; ctx.fillRect(0, fl, w, h - fl);
    ctx.strokeStyle = 'rgba(160,120,70,.25)'; ctx.lineWidth = 2; for (let x = 0; x < w; x += 70) { ctx.beginPath(); ctx.moveTo(x, fl); ctx.lineTo(x - 30, h); ctx.stroke(); }
    // 🐾 sign: a big paw in a heart (a pet clinic sign, no medical cross)
    ctx.save(); ctx.translate(w * 0.5, 64);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, -120, -22, 240, 44, 14); ctx.fill(); ctx.stroke();
    ctx.restore();
    text(ctx, '🐾 Banana Pet Clinic', w * 0.5, 64, { size: 22, color: '#2E8B77', stroke: null });
    // shelves with bottles and a window
    ctx.fillStyle = '#C98B4F'; ctx.fillRect(w * 0.82, fl * 0.42, w * 0.15, 8);
    ['#FF8FB1', '#7FC8FF', '#FFD84D', '#7CE8A3'].forEach((c, i) => { ctx.fillStyle = c; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(ctx, w * 0.835 + i * w * 0.035, fl * 0.42 - 28, 18, 28, 5); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = '#9ED8FF'; ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 6; rr(ctx, w * 0.04, fl * 0.2, w * 0.13, fl * 0.3, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7CC95A'; ell(ctx, w * 0.105, fl * 0.5 - 6, w * 0.06, 16); ctx.fill();
  }
  drawWaiting(ctx, w, h) {
    const q = this.s.queue;
    // a long bench
    ctx.fillStyle = '#E9A35B'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, w * 0.14, this.floor - 40, w * 0.72, 14, 6); ctx.fill(); ctx.stroke();
    for (const x of [0.17, 0.83]) { ctx.fillStyle = '#B9773A'; ctx.fillRect(w * x - 5, this.floor - 26, 10, 26); }
    q.forEach((p, i) => {
      const s = this.slot(i), bob = Math.sin(this.t * 2 + i) * 2;
      drawCharacter(ctx, p.owner.look, { x: s.x - 52, y: s.y, scale: 1.05, t: this.t + i, facing: 1 });
      drawCharacter(ctx, p.look, { x: s.x + 22, y: s.y - 40, scale: 1.35, t: this.t + i, facing: -1 });
      const a = V.AILMENTS[p.ail];
      this.drawBubble(ctx, `${a.icon} ${p.name}`, s.x + 20, s.y - 160 + bob, 16);
      text(ctx, a.name, s.x, s.y + 26, { size: 14, color: '#4A3B2A', stroke: null });
    });
    if (this.leaving) {
      const L = this.leaving, x = this.slot(1).x + L.t * 260;
      drawCharacter(ctx, L.p.owner.look, { x: x - 40, y: this.floor + 40, scale: 1.05, t: this.t, anim: 'walk' });
      drawCharacter(ctx, L.p.look, { x, y: this.floor + 40, scale: 1.2, t: this.t, anim: 'walk', cos: L.cos });
      heart(ctx, x + 10, this.floor - 60 - L.t * 20, 8, '#FF6FA8');
    }
  }
  drawExam(ctx, w, h) {
    const v = this.visit, p = v.p, T = this.table, S = spotsOf(p.type), st = this.step;
    // owner + you
    drawCharacter(ctx, p.owner.look, { x: w * 0.15, y: this.floor + 30, scale: 1.4, t: this.t, facing: 1 });
    const hero = Save.data.hero; if (hero) drawCharacter(ctx, hero, { x: w * 0.82, y: this.floor + 30, scale: 1.5, t: this.t, facing: -1, cos: Save.data.cosmetics.equipped });
    // the table
    ctx.fillStyle = '#9FB3C8'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.fillRect(T.x - 8, T.y + 10, 16, this.floor + 30 - T.y - 10); ctx.strokeRect(T.x - 8, T.y + 10, 16, this.floor + 30 - T.y - 10);
    ctx.fillStyle = '#E6EEF6'; rr(ctx, T.x - 150, T.y - 4, 300, 20, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7FD4C1'; rr(ctx, T.x - 110, T.y - 10, 220, 10, 5); ctx.fill(); ctx.stroke();
    // the patient
    const happy = this.mode === 'groom';
    drawCharacter(ctx, p.look, { x: T.x, y: T.y - (this.jumpT ? Math.sin(this.jumpT * 8) * 18 : 0), scale: PS, t: this.t, anim: this.jumpT ? 'jump' : st?.tool === 'treat' ? 'idle' : 'idle', cos: v.cos, shadow: false });
    // what's wrong, drawn on top (in character space)
    ctx.save(); ctx.translate(T.x, T.y); ctx.scale(PS, PS); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT;
    const ail = p.ail, at = n => S[n], sd = v.step;
    if (ail === 'thorn' && sd < 2) { const [x, y] = at('paw'); const pull = v.pull || 0; ctx.fillStyle = '#3F9A45'; ctx.beginPath(); ctx.moveTo(x - 2 + pull * 8, y - 2 - pull * 8); ctx.lineTo(x + 6 + pull * 14, y - 9 - pull * 14); ctx.lineTo(x + 2 + pull * 8, y + 1 - pull * 8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    if ((ail === 'thorn' || ail === 'scratch') && !happy && sd < (ail === 'thorn' ? 3 : 2)) { const [x, y] = at(ail === 'thorn' ? 'paw' : 'body'); ctx.strokeStyle = '#E25C5C'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 6, y - 2); ctx.lineTo(x - 2, y + 2); ctx.lineTo(x + 2, y - 2); ctx.lineTo(x + 6, y + 2); ctx.stroke(); }
    for (const pl of v.plasters || []) { const [x, y] = at(pl); ctx.save(); ctx.translate(x, y); ctx.rotate(-0.4); ctx.fillStyle = '#F7C99B'; ctx.strokeStyle = OUT; ctx.lineWidth = 1; rr(ctx, -8, -3, 16, 6, 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E9B07A'; ctx.fillRect(-3, -2, 6, 4); ctx.restore(); }
    if (ail === 'sniffles' && sd < 3) { const [x, y] = at('nose'); ctx.fillStyle = '#9FD8FF'; ell(ctx, x + 1, y + 3 + Math.abs(Math.sin(this.t * 2)) * 2, 1.6, 2.4); ctx.fill(); ctx.fillStyle = 'rgba(255,100,120,.35)'; for (const c of (ANCH[p.type] || ANCH.cat).cheeks) { ell(ctx, c[0], c[1], 4, 2.5); ctx.fill(); } }
    if (ail === 'muddy') {
      const [bx, by] = at('body'), r = S.bodyR, k = sd === 0 ? 1 - v.progress : 0;
      if (k > 0) { ctx.fillStyle = `rgba(122,82,51,${0.85 * k})`; for (let i = 0; i < 7; i++) { ell(ctx, bx + Math.cos(i * 2.3) * r * 0.6, by + Math.sin(i * 1.9) * r * 0.45, 3.5, 2.6); ctx.fill(); } }
      if (sd === 1 || (sd === 0 && v.progress > 0)) { const n = sd === 0 ? Math.floor(v.progress * 12) : Math.ceil((1 - v.progress) * 12); ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < n; i++) { ell(ctx, bx + Math.cos(i * 1.3) * r * 0.75, by + Math.sin(i * 2.1) * r * 0.55 - 4, 3, 3); ctx.fill(); ctx.strokeStyle = 'rgba(120,170,220,.9)'; ctx.stroke(); } }
      if (sd === 2) { ctx.fillStyle = `rgba(127,200,255,${0.8 * (1 - v.progress)})`; for (let i = 0; i < 6; i++) { ell(ctx, bx + Math.cos(i * 2.7) * r * 0.7, by + Math.sin(i * 1.5) * r * 0.5, 1.4, 2); ctx.fill(); } }
    }
    if (ail === 'fleas' && sd === 0) for (const f of v.fleas) if (!f.got) { const hop = Math.abs(Math.sin(f.ph * 2)) * 4; ctx.fillStyle = '#2A1E14'; ell(ctx, f.x + Math.sin(f.ph) * 4, f.y - hop, 1.8, 1.4); ctx.fill(); }
    if (ail === 'fleas' && sd === 1) { const [bx, by] = at('body'); ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < Math.floor(v.progress * 10); i++) { ell(ctx, bx + Math.cos(i * 1.3) * 14, by + Math.sin(i * 2.1) * 9 - 4, 3, 3); ctx.fill(); } }
    if (ail === 'tooth' && sd < 3) { const [x, y] = at('cheek'); ctx.fillStyle = 'rgba(255,90,90,.4)'; ell(ctx, x, y, 5 + Math.sin(this.t * 4), 4); ctx.fill(); }
    if (ail === 'tummy' && sd < 2) { const [x, y] = at('chest'); ctx.strokeStyle = 'rgba(120,180,90,.9)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let a = 0; a < 12; a += 0.4) ctx.lineTo(x + Math.cos(a + this.t * 3) * a * 0.6, y + 4 + Math.sin(a + this.t * 3) * a * 0.6); ctx.stroke(); }
    if (ail === 'claws' && sd === 0) S.paws.forEach((q, i) => { if (v.hits.includes(i)) return; ctx.fillStyle = '#fff'; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(q[0] + k * 2.5, q[1] + 2); ctx.lineTo(q[0] + k * 2.5 + 2, q[1] + 6); ctx.lineTo(q[0] + k * 2.5 + 1.2, q[1] + 1.5); ctx.fill(); } });
    if (ail === 'tangles' && sd < 2) { const [bx, by] = at('body'); ctx.strokeStyle = 'rgba(80,60,40,.6)'; ctx.lineWidth = 1; const n = sd === 0 ? Math.ceil((1 - v.progress) * 5) + 1 : 1; for (let i = 0; i < n; i++) { const cx = bx + Math.cos(i * 2.2) * 12, cy = by + Math.sin(i * 1.7) * 8; ctx.beginPath(); for (let a = 0; a < 9; a += 0.5) ctx.lineTo(cx + Math.cos(a * 2) * 3.5, cy + Math.sin(a * 3) * 2.5); ctx.stroke(); } }
    if (ail === 'sad' && sd < 1) { const [x, y] = at('head'); ctx.fillStyle = '#B8C4D6'; ell(ctx, x, y - 30, 12, 5); ctx.fill(); ell(ctx, x - 6, y - 33, 6, 5); ctx.fill(); ctx.fillStyle = '#7FC8FF'; for (let i = 0; i < 3; i++) { ell(ctx, x - 6 + i * 6, y - 22 + ((this.t * 20 + i * 5) % 10), 0.8, 1.6); ctx.fill(); } }
    ctx.restore();
    // target glow + progress for the current step
    if (st && this.mode === 'exam') {
      const pts = st.act === 'paws' ? S.paws.filter((_, i) => !v.hits.includes(i)) : st.act === 'fleas' ? [] : [S[st.at]];
      for (const q of pts) {
        const sp = this.toScreen(q), r = st.at === 'body' && st.act !== 'tap' ? S.bodyR * PS : 30;
        ctx.globalAlpha = 0.35 + Math.sin(this.t * 5) * 0.25; ctx.strokeStyle = this.tool === st.tool ? '#FFD84D' : '#FFFFFF'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ell(ctx, sp.x, sp.y, r, r * (st.at === 'body' ? 0.75 : 1)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      if (['rub', 'hold'].includes(st.act) && v.progress > 0) {
        const sp = this.toScreen(S[st.at]); ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(sp.x, sp.y - 70, 16, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#7CE8A3'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(sp.x, sp.y - 70, 16, -Math.PI / 2, -Math.PI / 2 + v.progress * Math.PI * 2); ctx.stroke();
      }
      // checklist
      const steps = V.stepsFor(p.ail), x0 = 14, y0 = 100;
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; rr(ctx, x0, y0, 200, 30 + steps.length * 24, 12); ctx.fill(); ctx.stroke();
      text(ctx, `${V.AILMENTS[p.ail].icon} ${p.name} the ${p.kind.toLowerCase()}`, x0 + 100, y0 + 16, { size: 14, color: '#4A3B2A', stroke: null });
      steps.forEach((s2, i) => text(ctx, `${i < v.step ? '✅' : i === v.step ? '👉' : '⬜'} ${this.pro && i > v.step ? '???' : V.TOOLS[s2.tool].icon + ' ' + V.TOOLS[s2.tool].name}`, x0 + 14, y0 + 40 + i * 24, { size: 14, color: i < v.step ? '#2E8B57' : '#4A3B2A', stroke: null, align: 'left' }));
    }
    if (this.love > 0) for (let i = 0; i < 4; i++) { const k = (this.t + i / 4) % 1; ctx.globalAlpha = 1 - k; heart(ctx, T.x + 30 + i * 10, T.y - 200 - k * 50, 8, '#FF6FA8'); ctx.globalAlpha = 1; }
    // the tool under your finger
    if (this.tool && this.hover && !this.blocked()) text(ctx, V.TOOLS[this.tool].icon, this.hover.x + 14, this.hover.y - 14, { size: 40, stroke: null });
  }
  drawBubble(ctx, txt, x, y, size = 18) {
    ctx.font = `700 ${size}px Fredoka, sans-serif`;
    const tw = Math.min(this.game.view.w - 40, ctx.measureText(txt).width + 28);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, x - tw / 2, y - size, tw, size * 2, size); ctx.fill(); ctx.stroke();
    text(ctx, txt, x, y + 1, { size, color: '#4A3B2A', stroke: null });
  }
}
