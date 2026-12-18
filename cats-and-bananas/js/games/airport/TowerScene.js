// 🗼 Control Tower: you run Sky Port from above. Tap a plane in the sky to let it land, tap a
// free gate to send it there, tap 🧳 and ⛽ to load bags and fuel, tap the ready plane to push
// back, then tap it at the runway to take off. 8 shifts, from a calm first day to The Big Day.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, cloud } from '../../core/Renderer.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import * as T from './Tower.js';
import * as P from './Plane.js';
import { airportSave } from './AirportScene.js';
import { resultsOffers } from '../../ui/AdOffers.js';

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);
const GRASS = '#8ED66B', GRASS2 = '#7FCB5F', APRON = '#C9CFD8', TARMAC = '#5F6B7A';
const HINT = {
  land: '👆 Tap the plane in the sky to let it land',
  gate: '👆 Now tap a glowing gate to park it',
  service: '👆 Tap 🧳 for bags and ⛽ for fuel',
  push: '👆 It\'s ready! Tap the plane to push back',
  takeoff: '👆 Tap the plane at the runway to take off',
};

export class TowerScene {
  constructor(game, data = {}) { this.game = game; this.data = data; this.t = 0; this.state = 'board'; this.fx = []; this.sel = null; this.idle = 0; this.speed = 1; }
  get tv() { return airportSave().tower; }

  enter() {
    UI.hud(false); UI.clear();
    Audio.music('tower');
    const c = this.game.canvas;
    this.onDown = e => {
      if (this.state !== 'play' || this.blocked()) return;
      const v = this.game.toVirtual(e.clientX, e.clientY);
      this.tap((v.x - this.ox) / this.k, (v.y - this.oy) / this.k);
    };
    c.addEventListener('pointerdown', this.onDown);
    this.onKey = e => { if (e.key === 'Escape' && this.state === 'play') this.pause(); };
    addEventListener('keydown', this.onKey);
    if (this.data.shift && T.shiftOpen(this.data.shift, this.tv)) this.start(this.data.shift);
    else this.board();
  }
  exit() {
    this.exited = true;
    this.game.canvas.removeEventListener('pointerdown', this.onDown);
    removeEventListener('keydown', this.onKey);
    clearTimeout(this.tipT);
    this.hudNode?.remove(); UI.clear();
  }
  back() {
    Audio.sfx('boop');
    if (this.data.from === 'airport') return this.game.go('airport', { from: 'hub', atTower: true });
    this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 3 });
  }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  panel(html, cls = '') {
    const node = el(`<div class="screen overlay"><div class="panel ${cls}">${html}</div></div>`);
    UI.overlay(node); return node;
  }

  // ================= 📋 the shift board =================
  board() {
    this.state = 'board'; this.s = null; this.hudNode?.remove(); this.hudNode = null; UI.clear();
    const v = this.tv;
    const cards = T.SHIFTS.map(S => {
      const open = T.shiftOpen(S.n, v), st = v.stars[S.n] || 0;
      return `<button class="tw-card ${open ? '' : 'locked'}" data-n="${S.n}">
        <span class="tw-ic">${open ? S.icon : '🔒'}</span><b>${S.n}. ${esc(S.name)}</b>
        <small>${open ? '⭐'.repeat(st) + '☆'.repeat(3 - st) : 'Finish the last shift'}</small>
        <em>${S.gates} gates · ${S.runways} runway${S.runways > 1 ? 's' : ''}${S.storms ? ' · ⛈️' : ''}${S.rush ? ' · ✨' : ''}</em></button>`;
    }).join('');
    const node = this.panel(`<button class="close-x" aria-label="Back">✕</button>
      <h2>🗼 Control Tower</h2>
      <p class="center muted">You're the controller! ⭐ ${T.towerStars(v)}/24${v.badge ? ' · 🏅 Controller badge' : ''}</p>
      <div class="tw-cards">${cards}</div>
      <div class="row"><button class="btn ghost small" data-a="how">❓ How to play</button></div>`, 'has-close tw-board');
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('close-x')) { UI.close(node); return this.back(); }
      if (b.dataset.a === 'how') return this.how();
      const n = +b.dataset.n; if (!n) return;
      if (!T.shiftOpen(n, v)) { Audio.sfx('oops'); return toast(`🔒 Get a ⭐ on shift ${n - 1} first!`); }
      UI.close(node); this.start(n);
    });
  }
  how() {
    Audio.sfx('click');
    const node = this.panel(`<h2>❓ How to run the airport</h2>
      <ol class="tw-how">
        <li>✈️ <b>Tap a plane in the sky</b> to let it land. Only one plane on a runway at a time!</li>
        <li>🚪 <b>Tap a glowing gate</b> to send the landed plane there.</li>
        <li>🧳 ⛽ <b>Tap the bags and fuel</b>. Passengers 👥 get on by themselves.</li>
        <li>✅ <b>Tap the ready plane</b> to push it back to the runway.</li>
        <li>🛫 <b>Tap it at the runway</b> to take off. +🪙 3 each!</li>
      </ol>
      <p class="center muted">Planes in the sky can't wait forever 🟢🟡🔴. Keep everyone 😀 happy!</p>
      <div class="row"><button class="btn green" data-a="ok">👍 Got it</button></div>`, 'center');
    node.addEventListener('click', e => { if (e.target.closest('[data-a=ok]')) UI.close(node); });
  }

  // ================= 🛫 a shift =================
  start(n) {
    UI.clear();
    const pl = P.activePlane(airportSave().hangar);
    this.myPlane = pl;
    this.s = T.makeShift(n, AgeMode.id, (Date.now() / 1000) | 0, pl ? { mine: { name: pl.name } } : {});
    this.state = 'play'; this.fx = []; this.sel = null; this.idle = 0; this.storm = 0;
    this.showHand = AgeMode.id === 'little' || n === 1;
    this.buildHud();
    this.tip(`${this.s.S.icon} Shift ${n}: send ${this.s.goal} planes off!`);
    Audio.sfx('chime');
  }
  buildHud() {
    this.hudNode?.remove();
    this.hudNode = el(`<div class="gd-hud tw-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="pause" aria-label="Pause">⏸</button>
        <span class="gd-pill tw-clock">⏱ <b></b></span>
        <span class="gd-pill">🛫 <b class="tw-goal">0</b>/${this.s.goal}</span>
        <span class="gd-pill tw-happy">😀 <b></b></span>
        <span class="gd-pill">🪙 <b class="tw-coins">0</b></span>
      </div>
      <div class="gd-hint tw-tip" hidden></div>
    </div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    const $ = q => this.hudNode.querySelector(q);
    this.$ = { clock: $('.tw-clock b'), goal: $('.tw-goal'), happy: $('.tw-happy b'), happyPill: $('.tw-happy'), coins: $('.tw-coins'), tip: $('.tw-tip') };
    $('[data-a=pause]').addEventListener('click', () => this.pause());
    this.refresh();
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  refresh() {
    const s = this.s; if (!this.$ || !s) return;
    const l = Math.ceil(s.left);
    this.$.clock.textContent = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`;
    this.$.clock.parentNode.classList.toggle('low', l <= 20);
    this.$.goal.textContent = s.departed;
    const h = T.happiness(s);
    this.$.happy.textContent = `${h}%`;
    this.$.happyPill.firstChild.textContent = h >= 80 ? '😀 ' : h >= 50 ? '🙂 ' : '😟 ';
    this.$.coins.textContent = s.coins;
  }
  tip(msg, secs = 3.5) {
    if (!this.$) return;
    this.$.tip.textContent = msg; this.$.tip.hidden = false; this.tipUntil = this.t + secs;
    clearTimeout(this.tipT); this.tipT = setTimeout(() => { if (this.$) this.$.tip.hidden = true; }, FAST ? 600 : secs * 1000);
  }
  pause() {
    if (this.state !== 'play') return;
    this.state = 'paused'; Audio.sfx('boop');
    const node = this.panel(`<h2>⏸ Paused</h2><div class="row"><button class="btn green big" data-a="go">▶ Keep going</button></div>
      <div class="row"><button class="btn ghost" data-a="again">🔄 Start again</button><button class="btn ghost" data-a="board">📋 Shifts</button></div>`, 'center');
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      UI.close(node);
      if (a === 'go') this.state = 'play';
      if (a === 'again') this.start(this.s.n);
      if (a === 'board') this.board();
    });
    resultsOffers(node, { coins: s.coins + bonus });
  }

  // ---------- taps ----------
  find(x, y) {
    const s = this.s; let best = null, bd = Infinity;
    for (const p of s.planes) {
      if (p.state === 'gone' || p.state === 'diverted' || p.state === 'takeoff') continue;
      const q = T.posOf(p, s), r = q.alt > 0.5 ? 46 : 38, d = Math.hypot(q.x - x, q.y - y) - (q.alt > 0.5 ? 6 : 0);
      if (d < r && d < bd) { bd = d; best = p; }
    }
    return best;
  }
  tap(x, y) {
    const s = this.s; this.idle = 0;
    // 1. the service buttons under a parked plane
    for (const p of s.planes) if (p.state === 'gate') {
      const gx = s.L.gx[p.gate];
      for (const [k, dx] of [['bags', -34], ['fuel', 34]]) if (p[k].st === 'none' && Math.hypot(x - (gx + dx), y - (T.GY + 58)) < 22) return this.cmd(T.service(s, p.id, k), p);
    }
    // 2. a plane
    const p = this.find(x, y);
    if (p) {
      switch (p.state) {
        case 'sky': return this.cmd(T.clearLand(s, p.id), p);
        case 'exit': {
          const fg = T.freeGates(s);
          if (!fg.length) { Audio.sfx('oops'); return this.tip('🚪 All gates are full! Push a ready plane back first.', 2.5); }
          if (fg.length === 1 || this.sel === p.id) return this.cmd(T.toGate(s, p.id, fg[0] ?? -1), p, 'gate');
          this.sel = p.id; Audio.sfx('tap'); return this.tip(HINT.gate, 2.5);
        }
        case 'gate': return this.cmd(T.service(s, p.id), p);
        case 'ready': return this.cmd(T.pushBack(s, p.id), p);
        case 'hold': case 'taxiOut': return this.cmd(T.clearTakeoff(s, p.id), p);
        case 'landing': return this.tip('🛬 Landing… then pick a gate!', 2);
        case 'taxiIn': return this.tip('🚕 Taxiing to the gate…', 2);
      }
      return;
    }
    // 3. a gate
    for (let g = 0; g < s.L.gx.length; g++) {
      if (Math.abs(x - s.L.gx[g]) < 52 && y > 110 && y < T.GY + 42) {
        const at = s.planes.find(q => q.gate === g && ['gate', 'ready'].includes(q.state));
        if (at) return this.cmd(at.state === 'ready' ? T.pushBack(s, at.id) : T.service(s, at.id), at);
        const ex = s.planes.find(q => q.id === this.sel && q.state === 'exit') || s.planes.find(q => q.state === 'exit');
        if (!ex) { Audio.sfx('tap'); return this.tip('🚪 Gates are for planes that have landed.', 2); }
        return this.cmd(T.toGate(s, ex.id, g), ex, 'gate');
      }
    }
    this.sel = null;
  }
  cmd(r, p, what) {
    if (r.ok) { Audio.sfx('click'); Platform.haptic('light'); if (what === 'gate') this.sel = null; return; }
    if (!T.WHY[r.why]) return;
    Audio.sfx('oops'); Platform.haptic('medium');
    this.tip(T.WHY[r.why], 2.5);
    if (p) this.pop(p, r.why === 'storm' ? '⛈️' : '✋');
  }
  pop(p, txt, color = '#fff') { const q = typeof p === 'object' && 'x' in p ? p : T.posOf(p, this.s); this.fx.push({ x: q.x, y: q.y - 30, s: txt, c: color, t: 0 }); }

  handle(ev) {
    const s = this.s, p = s.planes.find(q => q.id === ev.id);
    switch (ev.e) {
      case 'arrive':
        Audio.sfx('boop');
        if (ev.mine) { Audio.sfx('magic'); this.tip(`✨ VIP: your own ${p.name} is arriving! Double coins!`, 4); }
        else this.tip(ev.vip ? `✨ VIP flight ${p.no} wants to land! Double coins!` : `✈️ ${p.no} from ${p.from} wants to land!`, 2.6);
        break;
      case 'land': Audio.sfx('thunk'); Platform.haptic('light'); if (this.showHand || T.freeGates(s).length === 0) this.tip(T.freeGates(s).length ? HINT.gate : '🚪 All gates are full! Push a ready plane back.', 2.5); break;
      case 'atgate': Audio.sfx('clank'); break;
      case 'truck': Audio.sfx(ev.kind === 'bags' ? 'pop' : 'drip'); break;
      case 'serviced': Audio.sfx('tap'); break;
      case 'ready': Audio.sfx('chime'); this.pop(p, '✅'); break;
      case 'takeoff': Audio.sfx('whoosh'); break;
      case 'depart':
        Audio.sfx('coin'); Platform.haptic('success');
        Economy.add(ev.coins);
        this.fx.push({ x: 930, y: 330, s: `+🪙${ev.coins}`, c: '#FFD84D', t: 0 });
        if (ev.mine) this.tip(`✨ ${this.myPlane?.name || 'Your plane'} is off! Bye bye! 👋`, 2.5);
        break;
      case 'divert': Audio.sfx('oops'); this.tip(`😟 ${p?.no || 'A plane'} waited too long and flew to another airport.`, 3); break;
      case 'stormWarn': Audio.sfx('drip'); this.tip('⛈️ Storm coming! Land and take off quickly!', 3); break;
      case 'storm': Audio.sfx('thunk'); Platform.haptic('heavy'); this.tip('⛈️ Storm! The runways are closed for a moment.', 3); break;
      case 'stormEnd': Audio.sfx('chime'); this.tip('☀️ The storm has passed. Runways open!', 2.5); break;
      case 'over': this.finish(); break;
    }
  }

  finish() {
    this.state = 'done';
    const s = this.s, v = this.tv, n = s.n, stars = T.starsFor(s), before = v.stars[n] || 0, sc = T.score(s);
    v.stars[n] = Math.max(before, stars); v.best[n] = Math.max(v.best[n] || 0, sc);
    const bonus = stars * T.BONUS, badge = stars > 0 && !v.badge;
    if (stars > 0) v.shifts++;
    if (badge) v.badge = true;
    if (bonus) Economy.add(bonus);
    Save.write();
    if (AgeMode.id === 'pro') Platform.gameCenter.submitScore('cab.tower.best', Object.values(v.best).reduce((a, b) => a + b, 0));
    setTimeout(() => !this.exited && this.report({ s, stars, bonus, badge, newStars: Math.max(0, stars - before) }), FAST ? 50 : 1000);
  }
  report({ s, stars, bonus, badge, newStars }) {
    this.hudNode?.classList.remove('in');
    Audio.sfx(stars ? 'fanfare' : 'oops');
    const next = T.SHIFTS[s.n], nextOpen = next && T.shiftOpen(next.n, this.tv), h = T.happiness(s);
    const tipTxt = !stars ? 'Tip: land planes as soon as the runway is free!' : s.diverted ? 'Tip: no planes flying away gives a ⭐' : stars < 3 ? 'Tip: finish faster or keep everyone happy for a ⭐' : 'Perfect shift, Controller! 🏆';
    const node = this.panel(`<h2>${stars ? '🗼 Shift complete!' : '⏰ Time\'s up!'}</h2>
      <div class="fl-stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}">⭐</span>`).join('')}</div>
      <div class="fl-res">
        <span>🛫 ${s.departed}/${s.goal} planes</span><span>${s.diverted ? `😟 ${s.diverted} flew away` : '✈️ Nobody flew away!'}</span>
        <span>${h >= 80 ? '😀' : h >= 50 ? '🙂' : '😟'} ${h}% happy</span><span>⏱ ${Math.floor(s.left)} s left</span>
      </div>
      <p class="center"><b>+🪙 ${s.coins + bonus}</b>${newStars ? ` · +${newStars} ⭐` : ''}${badge ? ' · 🏅 You earned the Controller badge!' : ''}</p>
      <p class="center muted">${tipTxt}</p>
      <div class="row">
        <button class="btn ghost" data-a="again">🔄 Again</button>
        <button class="btn ghost" data-a="board">📋 Shifts</button>
        ${nextOpen ? `<button class="btn green" data-a="next">${next.icon} Next shift</button>` : ''}
      </div>`, 'center tw-done');
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      UI.close(node);
      if (a === 'again') this.start(s.n);
      if (a === 'next') this.start(next.n);
      if (a === 'board') this.board();
    });
  }

  // ================= loop =================
  update(dt) {
    this.t += dt;
    for (const p of this.fx) { p.t += dt; p.y -= 30 * dt; }
    this.fx = this.fx.filter(p => p.t < 1.2);
    const s = this.s;
    if (!s || this.state !== 'play') return;
    this.idle += dt;
    let left = Math.min(dt, 0.1) * this.speed;
    while (left > 0 && !s.over) {
      const h = Math.min(left, 0.05);
      if (this.auto) T.bot(s);
      T.step(s, h); left -= h;
      for (const ev of s.events.splice(0)) this.handle(ev);
    }
    this.storm += ((s.storm.on ? 1 : 0) - this.storm) * Math.min(1, dt * 2);
    this.refresh();
  }

  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h, t = this.t;
    const k = this.k = Math.min(W / T.MAP_W, H / T.MAP_H), ox = this.ox = (W - T.MAP_W * k) / 2, oy = this.oy = (H - T.MAP_H * k) / 2;
    ctx.fillStyle = GRASS; ctx.fillRect(0, 0, W, H);
    const s = this.s || this.demo();
    ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k);
    drawGround(ctx, s, t);
    const hand = this.state === 'play' && (this.showHand || (AgeMode.id !== 'pro' && this.idle > 7)) ? T.hint(s) : null;
    // gates glow when a plane is waiting by the runway
    const waiting = s.planes.some(p => p.state === 'exit');
    for (let g = 0; g < s.L.gx.length; g++) if (waiting && T.gateFree(s, g)) {
      ctx.strokeStyle = `rgba(124,232,163,${0.55 + Math.sin(t * 6) * 0.35})`; ctx.lineWidth = 6; rr(ctx, s.L.gx[g] - 46, T.GY - 46, 92, 90, 14); ctx.stroke();
    }
    // trucks and service buttons
    for (const p of s.planes) if (p.state === 'gate' || p.state === 'ready') drawService(ctx, s, p, t);
    // planes on the ground, then in the air
    const list = s.planes.filter(p => p.state !== 'gone').map(p => ({ p, q: T.posOf(p, s) })).sort((a, b) => a.q.alt - b.q.alt);
    for (const { p, q } of list) {
      const sc = 0.9 + q.alt * 0.35;
      if (q.alt > 0.02) { ctx.fillStyle = 'rgba(40,50,40,.22)'; ctx.save(); ctx.translate(q.x + 18 * q.alt, q.y + 30 * q.alt); ctx.rotate(q.ang); ell(ctx, 0, 0, 34 * sc, 9 * sc); ctx.fill(); ctx.restore(); }
      const glow = p.id === this.sel || p.state === 'exit' || p.state === 'ready' || (p.state === 'hold' && p.q === 0 && T.runwayFree(s, p.rw));
      if (glow) { ctx.fillStyle = p.state === 'ready' || p.state === 'hold' ? `rgba(124,232,163,${0.35 + Math.sin(t * 6) * 0.2})` : `rgba(255,216,77,${0.4 + Math.sin(t * 6) * 0.2})`; ell(ctx, q.x, q.y, 44, 44); ctx.fill(); }
      if (p.state === 'sky' && p.pat !== Infinity) patienceRing(ctx, q.x, q.y, p.pat / p.patMax);
      const cols = p.mine && this.myPlane ? [this.myPlane.paint.main, this.myPlane.paint.stripe, this.myPlane.paint.wing] : [p.color, p.color2, p.color];
      drawPlaneTop(ctx, q.x, q.y, q.ang, sc, cols, { vip: p.vip, t, prop: p.state !== 'gate' && p.state !== 'ready' });
      if (p.mine && q.alt > 0.5) text(ctx, p.name, q.x, q.y - 42, { size: 13, color: '#FFD84D' });
      const badge = p.state === 'ready' ? '✅' : p.state === 'exit' ? '🚪' : p.state === 'hold' && p.q === 0 && !s.storm.on && T.runwayFree(s, p.rw) ? '🛫' : '';
      if (badge) text(ctx, badge, q.x + 30, q.y - 26 + Math.sin(t * 5) * 3, { size: 20, stroke: null });
    }
    // ⛈️ storm clouds and rain
    if (this.storm > 0.01) {
      ctx.fillStyle = `rgba(40,50,80,${0.28 * this.storm})`; ctx.fillRect(-ox / k, -oy / k, W / k, H / k);
      ctx.globalAlpha = this.storm;
      for (let i = 0; i < 4; i++) cloud(ctx, ((i * 300 + t * 40) % 1300) - 150, 300 + (i % 2) * 120, 1.2, 0.9);
      ctx.fillStyle = 'rgba(170,200,255,.7)'; for (let i = 0; i < 70; i++) ctx.fillRect(((i * 137 + t * 60) % 1000), ((i * 71 + t * 420) % 540), 2, 12);
      if (Math.sin(t * 7) > 0.97) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, 0, 1000, 540); }
      ctx.globalAlpha = 1;
      for (const R of s.L.rw) text(ctx, '⛈️ CLOSED', (R.x0 + R.x1) / 2, R.y + 6, { size: 20, color: '#FFD84D' });
    }
    // 🧭 pointing hand
    if (hand) {
      let hx, hy;
      if (hand.act === 'gate') { hx = s.L.gx[hand.gate]; hy = T.GY; }
      else if (hand.act === 'service') { const p = s.planes.find(q => q.id === hand.id); hx = s.L.gx[p.gate] + (hand.kind === 'bags' ? -34 : 34); hy = T.GY + 58; }
      else { const q = T.posOf(s.planes.find(p => p.id === hand.id), s); hx = q.x; hy = q.y; }
      const b = Math.abs(Math.sin(t * 5)) * 10;
      text(ctx, '👆', hx + 8, hy + 34 + b, { size: 34, stroke: null });
      if (this.state === 'play' && hand.act !== this.lastHand) { this.lastHand = hand.act; this.tip(HINT[hand.act], 3); }
    }
    for (const f of this.fx) { ctx.globalAlpha = Math.max(0, 1 - f.t); text(ctx, f.s, f.x, f.y, { size: 22, color: f.c }); }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  // a calm airport behind the shift board
  demo() {
    if (!this._demo) { this._demo = T.makeShift(5, 'explorer', 7); }
    const d = this._demo;
    if (this.state === 'board') { T.bot(d); T.step(d, 1 / 60); d.events.length = 0; if (d.over) this._demo = null; }
    return d;
  }
}

// ---------- drawing helpers (all in map units) ----------
function drawGround(ctx, s, t) {
  const L = s.L;
  ctx.fillStyle = GRASS2; for (let x = 0; x < T.MAP_W; x += 80) for (let y = 0; y < T.MAP_H; y += 80) if (((x + y) / 80) % 2 === 0) ctx.fillRect(x, y, 80, 80);
  // apron in front of the terminal
  ctx.fillStyle = APRON; rr(ctx, L.taxi[0] - 40, 120, L.taxi[1] - L.taxi[0] + 80, 166, 18); ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  // taxiway + connectors
  ctx.lineCap = 'round';
  const lane = (pts, w = 34) => {
    ctx.strokeStyle = '#8A94A3'; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 2.5; ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]);
  };
  lane([[L.taxi[0], T.TY], [L.taxi[1], T.TY]]);
  for (const R of L.rw) { lane([[R.exitX, T.TY], [R.exitX, R.y]]); lane([[R.holdX, T.TY], [R.holdX, R.y]]); }
  for (const g of L.gx) lane([[g, T.TY], [g, T.GY]], 28);
  ctx.lineCap = 'butt';
  // runways
  L.rw.forEach((R, i) => {
    ctx.fillStyle = TARMAC; ctx.fillRect(R.x0, R.y - 26, R.x1 - R.x0, 52); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.strokeRect(R.x0, R.y - 26, R.x1 - R.x0, 52);
    ctx.fillStyle = '#fff'; for (let x = R.x0 + 70; x < R.x1 - 50; x += 70) ctx.fillRect(x, R.y - 2, 36, 4);
    for (let j = 0; j < 5; j++) ctx.fillRect(R.x0 + 10, R.y - 20 + j * 9, 26, 4);
    text(ctx, String(i + 1), R.x0 + 54, R.y, { size: 18, color: '#fff', stroke: null });
    // edge lights
    for (let x = R.x0 + 10; x < R.x1; x += 40) { ctx.fillStyle = Math.sin(t * 4 - x * 0.02) > 0.6 ? '#FFF3B0' : '#FFD84D'; ell(ctx, x, R.y - 29, 2.5, 2.5); ctx.fill(); ell(ctx, x, R.y + 29, 2.5, 2.5); ctx.fill(); }
    // the hold line
    ctx.fillStyle = '#FFD84D'; ctx.fillRect(R.holdX - 18, R.y - 32, 36, 4);
    const busy = !T.runwayFree(s, i);
    ctx.fillStyle = busy ? '#FF6B5E' : '#7CE8A3'; ell(ctx, R.holdX - 30, R.y - 46, 7, 7); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
  });
  // terminal
  ctx.fillStyle = '#E9EEF5'; rr(ctx, 120, 62, 760, 62, 14); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#9ED8FF'; for (let x = 140; x < 870; x += 34) { rr(ctx, x, 74, 24, 14, 4); ctx.fill(); }
  text(ctx, '🛄 SKY PORT', 500, 108, { size: 16, color: '#4A3B2A', stroke: null });
  L.gx.forEach((g, i) => {
    // jet bridge
    ctx.fillStyle = '#D7DCE4'; ctx.fillRect(g - 8, 122, 16, T.GY - 152); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(g - 8, 122, 16, T.GY - 152);
    ctx.fillStyle = '#5BC0FF'; rr(ctx, g - 46, 126, 26, 18, 5); ctx.fill(); ctx.stroke();
    text(ctx, `A${i + 1}`, g - 33, 135, { size: 11, color: '#fff', stroke: null });
  });
  // the control tower itself, top right
  ctx.fillStyle = '#E9EEF5'; ctx.fillRect(915, 40, 22, 82); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.strokeRect(915, 40, 22, 82);
  ctx.fillStyle = '#5BC0FF'; rr(ctx, 900, 22, 52, 26, 8); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(926, 18); ctx.rotate(t * 2); ctx.fillStyle = '#FF6B5E'; ctx.fillRect(-12, -2, 24, 4); ctx.restore();
  // depots
  const [bx, by] = L.depot.bags, [fx, fy] = L.depot.fuel;
  text(ctx, '🧳', bx, by - 20, { size: 18, stroke: null }); text(ctx, '⛽', fx, fy - 20, { size: 18, stroke: null });
  // trees
  for (const [x, y] of [[30, 40], [70, 20], [980, 520], [30, 520], [600, 520], [300, 330], [700, 330]]) if (!L.rw.some(R => Math.abs(R.y - y) < 40)) text(ctx, '🌳', x, y, { size: 24, stroke: null });
}
function drawService(ctx, s, p, t) {
  const gx = s.L.gx[p.gate], y = T.GY + 58;
  const ring = (x, frac, icon, col) => {
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ell(ctx, x, y, 15, 15); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    if (frac > 0) { ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke(); }
    text(ctx, frac >= 1 ? '✅' : icon, x, y + 1, { size: 15, stroke: null });
  };
  ring(gx, p.pax, '👥', '#5BC0FF');
  for (const [k, dx, icon, col] of [['bags', -34, '🧳', '#FFB347'], ['fuel', 34, '⛽', '#FF6B5E']]) {
    const v = p[k];
    if (v.st === 'none') {
      const b = 1 + Math.sin(t * 6) * 0.08;
      ctx.save(); ctx.translate(gx + dx, y); ctx.scale(b, b);
      ctx.fillStyle = '#FFD84D'; ell(ctx, 0, 0, 18, 18); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, icon, 0, 1, { size: 18, stroke: null }); ctx.restore();
    } else ring(gx + dx, v.st === 'done' ? 1 : v.st === 'work' ? v.p : 0, icon, col);
    // the truck driving over / parked beside the plane
    if (v.st === 'drive' || v.st === 'work') {
      const [sx, sy] = s.L.depot[k], tx = gx + dx * 1.25, ty = T.GY + 14, f = v.st === 'drive' ? v.p : 1;
      const x = sx + (tx - sx) * f, yy = sy + (ty - sy) * f;
      ctx.fillStyle = k === 'bags' ? '#FFB347' : '#FF6B5E'; rr(ctx, x - 11, yy - 7, 22, 14, 4); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, icon, x, yy - 12, { size: 12, stroke: null });
    }
  }
}
function patienceRing(ctx, x, y, f) {
  f = Math.max(0, Math.min(1, f));
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(x, y, 44, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = f > 0.6 ? '#7CE8A3' : f > 0.3 ? '#FFD84D' : '#FF6B5E';
  ctx.beginPath(); ctx.arc(x, y, 44, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
}
// a plane seen from above, nose along +x after rotating by ang
export function drawPlaneTop(ctx, x, y, ang, sc, [main, stripe, wing], o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  // wings
  ctx.fillStyle = wing; ctx.beginPath(); ctx.moveTo(8, -5); ctx.lineTo(-10, -34); ctx.lineTo(-20, -34); ctx.lineTo(-10, -5); ctx.lineTo(-10, 5); ctx.lineTo(-20, 34); ctx.lineTo(-10, 34); ctx.lineTo(8, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  // tail
  ctx.beginPath(); ctx.moveTo(-24, -3); ctx.lineTo(-34, -14); ctx.lineTo(-38, -14); ctx.lineTo(-34, 0); ctx.lineTo(-38, 14); ctx.lineTo(-34, 14); ctx.lineTo(-24, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  // engines
  ctx.fillStyle = '#C9D1DC'; rr(ctx, -4, -24, 12, 6, 3); ctx.fill(); ctx.stroke(); rr(ctx, -4, 18, 12, 6, 3); ctx.fill(); ctx.stroke();
  // body
  ctx.fillStyle = main; ell(ctx, 0, 0, 34, 7.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = stripe; ctx.fillRect(-28, -2, 50, 4);
  ctx.fillStyle = '#3A5A7A'; ell(ctx, 25, 0, 5, 4); ctx.fill();
  if (o.vip) { ctx.fillStyle = '#FFD84D'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✨', -14 + Math.sin((o.t || 0) * 6) * 3, -14); }
  ctx.restore();
}
