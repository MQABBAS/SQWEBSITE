// 🏎️ Go-Karts: the kart track on Fun Park. Pick a track and a kart colour, then race three
// friends (Ziggy 🦊, Pip 🐰 and Bongo 🐼) over 3 laps. Gas is automatic, so you only steer:
// hold ◀ ▶ (or tap the left and right of the screen, or use the arrow keys). Stay on the road,
// hit the ⚡ pads and grab 🪙 coins. Finishing in the top three opens the next track.
import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { el, esc, UI } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import * as K from './Karts.js';

export class KartsScene extends Scene {
  get s() { const d = Save.data.games.karts ||= K.newState(); if (this.fixed !== d) { K.fix(d); this.fixed = d; } return d; }
  get mode() { return AgeMode.is('little') ? 'little' : AgeMode.is('pro') ? 'pro' : 'explorer'; }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('karts');
    this.track = Math.max(0, K.TRACKS.findIndex((t, i) => K.isOpen(this.s, i) && !(this.s.best[t.id] > 0)));
    if (!K.isOpen(this.s, this.track)) this.track = 0;
    this.keys = { l: false, r: false }; this.touch = new Map(); this.fx = [];
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.onKey = e => {
      const on = e.type === 'keydown';
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) this.keys.l = on;
      if (['ArrowRight', 'd', 'D'].includes(e.key)) this.keys.r = on;
      if (on && e.key === 'Escape' && !e.repeat) { const ov = document.querySelector('#screens .overlay:not(.closing)'); if (ov) ov.querySelector('[data-x]')?.click(); else this.backBtn(); }
      if (on && e.key === 'Enter' && this.phase === 'menu') this.start();
    };
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKey);
    this.menu();
  }
  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onKey);
    this.hudNode?.remove(); Save.write(); UI.clear();
  }
  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 5 }); }
  backBtn() { if (this.phase === 'menu') return this.back(); Audio.sfx('boop'); this.menu(); }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }

  // ---------- menu ----------
  menu() {
    this.phase = 'menu'; this.setup();
    this.buildHud();
  }
  setup() {
    this.T = K.build(K.TRACKS[this.track]);
    this.karts = K.grid(this.T); this.me = this.karts[0]; this.me.color = this.s.color;
    this.keys = { l: false, r: false }; this.touch?.clear(); this.lap = 0;
    this.got = new Set(); this.coins = 0; this.time = 0; this.count = 0; this.offT = 0; this.endT = 0;
    this.scenery = this.makeScenery();
  }
  pickTrack(i) {
    if (!K.isOpen(this.s, i)) { Audio.sfx('oops'); toast(`🔒 Finish in the top 3 on ${K.TRACKS[i - 1].name} to open this track!`, 'bad'); return; }
    Audio.sfx('pop'); this.track = i; this.menu();
  }
  pickColor(c) { Audio.sfx('colour'); this.s.color = c; this.me.color = c; Save.write(); this.buildHud(); }
  start() {
    if (this.phase !== 'menu') return;
    Audio.unlock(); this.setup(); this.phase = 'count'; this.count = 3.6; this.lastBeep = 4;
    this.buildHud();
  }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    const s = this.s, ph = this.phase, L = this.mode === 'little';
    let bar = '', top = '';
    if (ph === 'menu') {
      bar = K.TRACKS.map((t, i) => { const open = K.isOpen(s, i), b = s.best[t.id] || 0; return `<button class="gd-b bk-b ${i === this.track ? 'on' : ''}" data-t="${i}">${open ? t.icon : '🔒'}<span>${esc(t.name)}${b ? ' ' + '⭐'.repeat(b) : ''}</span></button>`; }).join('')
        + `<button class="gd-b bk-b bk-ok bk-big ${L ? 'bk-glow' : ''}" data-a="go">🏁<span>Race!</span></button>`;
      top = K.COLORS.map(c => `<button class="gd-b round kt-sw ${c === s.color ? 'on' : ''}" data-c="${c}" aria-label="Kart colour"><i class="bk-sw" style="background:${c}"></i></button>`).join('');
    } else {
      top = `<span class="gd-pill kt-lap">🏁 Lap <b>1</b>/${this.T.laps}</span><span class="gd-pill kt-pos"><b>4th</b></span><span class="gd-pill kt-coin">🪙 <b>0</b></span>`;
    }
    this.hudNode = el(`<div class="gd-hud kt-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(ph === 'menu' ? backLabel(this.data.from || 'hub', 'Back to the ') : 'Back to the tracks')}">⬅</button>
        ${ph === 'menu' ? `<span class="gd-pill gd-coins">🪙 <b>${Save.data.coins.toLocaleString('en-GB')}</b></span><span class="gd-pill">🏆 ${s.wins}</span>` : ''}
        ${top}
        <span class="grow"></span>
      </div>
      ${ph === 'menu' ? `<div class="vt-bar bk-bar">${bar}</div><div class="gd-hint vt-hint bk-hint">Pick a track and a kart colour, then race!</div>` :
        `<button class="gd-b kt-steer left" data-steer="l" aria-label="Steer left">◀</button><button class="gd-b kt-steer right" data-steer="r" aria-label="Steer right">▶</button>`}
    </div>`);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t) return this.pickTrack(+b.dataset.t);
      if (b.dataset.c) return this.pickColor(b.dataset.c);
      if (b.dataset.a === 'go') return this.start();
      if (b.dataset.a === 'back') this.backBtn();
    });
    for (const b of this.hudNode.querySelectorAll('[data-steer]')) {
      const k = b.dataset.steer;
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.keys[k] = true; b.classList.add('on'); });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { this.keys[k] = false; b.classList.remove('on'); });
    }
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  // tapping the left or right of the track also steers
  down(e) {
    if (this.blocked() || this.phase === 'menu') return;
    Audio.unlock();
    const r = this.game.canvas.getBoundingClientRect();
    this.touch.set(e.pointerId, e.clientX < r.left + r.width / 2 ? 'l' : 'r');
  }
  up(e) { this.touch.delete(e.pointerId); }
  steer() {
    let l = this.keys.l, r = this.keys.r;
    for (const v of this.touch.values()) { if (v === 'l') l = true; else r = true; }
    return (r ? 1 : 0) - (l ? 1 : 0);
  }

  // ---------- loop ----------
  update(dt) {
    super.update(dt);
    dt = Math.min(dt, 1 / 30);
    for (const f of this.fx) { f.life -= dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; }
    this.fx = this.fx.filter(f => f.life > 0);
    if (this.phase === 'count') {
      this.count -= dt;
      const n = Math.ceil(this.count - 0.6);
      if (n < this.lastBeep && n >= 0) { this.lastBeep = n; Audio.sfx(n === 0 ? 'whoosh' : 'beep'); }
      if (this.count <= 0.6) { this.phase = 'race'; }
      return;
    }
    if (this.phase !== 'race' && this.phase !== 'end') return;
    const T = this.T, tune = K.TUNE[this.mode];
    this.time += dt;
    K.rubber(this.karts, T);
    for (const k of this.karts) {
      if (k.done != null && !k.me) { k.v *= 0.98; k.x += Math.cos(k.ang) * k.v * dt; k.y += Math.sin(k.ang) * k.v * dt; continue; }
      const st = k.me ? (this.phase === 'end' ? K.aiSteer(k, T) : this.steer()) : K.aiSteer(k, T);
      const off = K.step(k, st, dt, T, tune, this.mode);
      if (k.justBoosted) { k.justBoosted = false; if (k.me) { Audio.sfx('boost'); this.flash = 0.3; } }
      if (k.boost > 0 && Math.random() < dt * 30) this.fx.push({ x: k.x - Math.cos(k.ang) * 18, y: k.y - Math.sin(k.ang) * 18, vx: -Math.cos(k.ang) * 60, vy: -Math.sin(k.ang) * 60, life: 0.3, c: '#FFB020' });
      if (k.me && off && k.v > 60 && Math.random() < dt * 20) this.fx.push({ x: k.x, y: k.y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, life: 0.5, c: 'rgba(120,90,50,.6)' });
      // stuck on the grass for a while? pop back onto the road
      if (k.me) {
        this.offT = off ? this.offT + dt : 0;
        if (this.offT > (this.mode === 'little' ? 1.5 : 3)) { const p = K.at(T, T.cum[k.idx]); k.x = p.x; k.y = p.y; k.ang = p.ang; k.v = 60; this.offT = 0; Audio.sfx('magic'); }
      }
      if (k.done == null && k.dist >= T.laps * T.len) {
        k.done = this.time;
        if (k.me) this.finishRace();
      }
    }
    K.bumpAll(this.karts);
    if (this.me.bump > 0.25 && !this.bumpSnd) { Audio.sfx('thunk'); this.bumpSnd = 0.5; }
    this.bumpSnd = Math.max(0, (this.bumpSnd || 0) - dt);
    // coins
    if (this.phase === 'race') for (const c of T.coins) if (!this.got.has(c.i) && Math.hypot(c.x - this.me.x, c.y - this.me.y) < 26) { this.got.add(c.i); this.coins++; Audio.sfx('coin'); this.fx.push({ x: c.x, y: c.y - 10, vy: -40, life: 0.7, txt: '+1' }); }
    // lap sound + HUD
    const lap = K.lapOf(this.me, T);
    if (this.phase === 'race' && lap !== this.lap) { if (this.lap) { Audio.sfx('chime'); toast(lap === T.laps ? '🏁 Last lap!' : `🏁 Lap ${lap}!`, 'good'); } this.lap = lap; }
    this.flash = Math.max(0, (this.flash || 0) - dt);
    this.hudTick = (this.hudTick || 0) - dt;
    if (this.hudTick <= 0 && this.hudNode) {
      this.hudTick = 0.15;
      const q = s => this.hudNode.querySelector(s);
      const lb = q('.kt-lap b'), pb = q('.kt-pos b'), cb = q('.kt-coin b');
      if (lb) lb.textContent = lap; if (pb) pb.textContent = K.ORD[K.placeOf(this.karts) - 1]; if (cb) cb.textContent = this.coins;
    }
    if (this.phase === 'end') { this.endT += dt; if (this.endT > 1.6 && !this.shown) this.showResults(); }
  }
  finishRace() {
    this.phase = 'end'; this.endT = 0; this.shown = false;
    this.place = K.placeOf(this.karts);
    this.result = K.finish(this.s, this.T.t.id, this.place, this.coins);
    Economy.add(this.result.pay); Save.write();
    Audio.sfx(this.place <= 3 ? 'fanfare' : 'chime');
  }
  showResults() {
    this.shown = true;
    const r = this.result, ord = K.order(this.karts), L = this.mode === 'little';
    const rows = ord.map((k, i) => `<div style="display:flex;gap:10px;align-items:center;justify-content:center;font-size:18px;${k.me ? 'font-weight:900' : ''}"><span style="width:44px">${['🥇', '🥈', '🥉', '4️⃣'][i]}</span><span style="width:120px;text-align:left">${k.me ? '🐱 You' : k.face + ' ' + k.name}</span></div>`).join('');
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:440px">
      <h2>${this.place === 1 ? '🏆 You won!' : this.place <= 3 ? `🎉 ${K.ORD[this.place - 1]} place!` : '🏁 Nice race!'}</h2>
      <div style="font-size:34px">${[1, 2, 3].map(i => `<span style="opacity:${this.place <= 3 && i <= r.stars ? 1 : 0.25}">⭐</span>`).join('')}</div>
      ${rows}
      <p>🪙 <b>+${r.pay}</b> coins (${this.coins} picked up on the track)</p>
      ${r.unlocked ? `<p style="font-size:18px">🔓 New track: <b>${r.unlocked.icon} ${esc(r.unlocked.name)}</b>!</p>` : this.place > 3 ? `<p class="muted">Finish in the top 3 to open the next track${L ? '' : ' · ⚡ pads help!'}.</p>` : ''}
      <div class="spacer"></div>
      <div style="display:flex;gap:8px;justify-content:center"><button class="btn" data-a="again">🔁 Race again</button><button class="btn green" data-x>🏎️ Tracks</button></div></div></div>`);
    node.querySelector('[data-a="again"]').onclick = () => { UI.close(node); this.phase = 'menu'; this.start(); };
    node.querySelector('[data-x]').onclick = () => { UI.close(node); Audio.sfx('boop'); if (r.unlocked) this.track = K.TRACKS.indexOf(r.unlocked); this.menu(); };
    UI.overlay(node);
  }

  // ---------- drawing ----------
  makeScenery() {
    const T = this.T, out = []; let seed = this.track * 97 + 13;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const kinds = { oval: ['🌳', '🎈', '🌼'], beach: ['🌴', '⛱️', '🐚'], eight: ['🌳', '🥨', '🌷'], peak: ['🌲', '🪨', '⛰️'] }[T.t.id];
    for (let n = 0; n < 400 && out.length < 34; n++) {
      const x = 20 + rnd() * 960, y = 20 + rnd() * 560;
      if (K.nearest(T, x, y).d > K.HALF + 34 && out.every(o => Math.hypot(o.x - x, o.y - y) > 60)) out.push({ x, y, k: kinds[Math.floor(rnd() * kinds.length)] });
    }
    return out;
  }
  camera() {
    const { w, h } = this.game.view, fit = Math.min(w / K.W, (h - 60) / K.H);
    if (this.phase === 'menu') return { z: fit, cx: K.W / 2, cy: K.H / 2, ox: w / 2, oy: 56 + (h - 60) / 2 - 20 * (h < 500 ? 1 : 0) };
    const z = Math.min(fit * (this.mode === 'little' ? 1.7 : 1.9), Math.max(w, h) / 520);
    const me = this.me, look = Math.min(1, me.v / 250) * 60;
    let cx = me.x + Math.cos(me.ang) * look, cy = me.y + Math.sin(me.ang) * look;
    const hw = w / 2 / z, hh = h / 2 / z;
    cx = hw * 2 >= K.W ? K.W / 2 : Math.max(hw, Math.min(K.W - hw, cx));
    cy = hh * 2 >= K.H ? K.H / 2 : Math.max(hh, Math.min(K.H - hh, cy));
    this.cam = this.cam ? { cx: this.cam.cx + (cx - this.cam.cx) * 0.15, cy: this.cam.cy + (cy - this.cam.cy) * 0.15 } : { cx, cy };
    return { z, cx: this.cam.cx, cy: this.cam.cy, ox: w / 2, oy: h / 2 };
  }
  draw(ctx) {
    const { w, h } = this.game.view, T = this.T, t = T.t;
    ctx.fillStyle = t.grass; ctx.fillRect(0, 0, w, h);
    if (this.phase === 'menu') this.cam = null;
    const C = this.camera();
    ctx.save(); ctx.translate(C.ox, C.oy); ctx.scale(C.z, C.z); ctx.translate(-C.cx, -C.cy);
    this.drawTrack(ctx, T, C.z);
    // coins and karts
    for (const c of T.coins) if (!this.got.has(c.i)) { const b = Math.sin(this.t * 4 + c.i) * 2; ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, c.x, c.y + b, 8, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#F4B400'; ell(ctx, c.x, c.y + b, 4, 4); ctx.fill(); }
    for (const f of this.fx) { ctx.globalAlpha = Math.min(1, f.life * 2); if (f.txt) text(ctx, f.txt, f.x, f.y, { size: 14, color: '#F4B400', stroke: '#fff' }); else { ctx.fillStyle = f.c; ell(ctx, f.x, f.y, 5, 5); ctx.fill(); } ctx.globalAlpha = 1; }
    for (const k of [...this.karts].sort((a, b) => a.y - b.y)) this.drawKart(ctx, k);
    ctx.restore();
    if (this.flash) { ctx.fillStyle = `rgba(255,216,77,${this.flash})`; ctx.fillRect(0, 0, w, h); }
    if (this.phase !== 'menu') this.miniMap(ctx, w, h);
    if (this.phase === 'menu') text(ctx, `${t.icon} ${t.name}${T.laps !== K.LAPS ? ` · ${T.laps} laps` : ''}`, w / 2, 86, { size: Math.min(26, w / 30), color: '#fff', stroke: OUT });
    if (this.phase === 'count') { const n = Math.ceil(this.count - 0.6); text(ctx, n > 0 ? String(n) : 'GO!', w / 2, h * 0.42, { size: 90 + (this.count % 1) * 30, color: n > 0 ? '#FFD84D' : '#7FD17A', stroke: OUT }); }
    if (this.phase === 'end') text(ctx, this.place === 1 ? '🏆 1st!' : `🏁 ${K.ORD[this.place - 1]}`, w / 2, h * 0.4, { size: 64, color: '#FFD84D', stroke: OUT });
  }
  drawTrack(ctx, T, z) {
    const P = T.pts, path = () => { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.closePath(); };
    for (const o of this.scenery) text(ctx, o.k, o.x, o.y, { size: 30, stroke: null });
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    path(); ctx.strokeStyle = OUT; ctx.lineWidth = K.HALF * 2 + 14; ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = K.HALF * 2 + 10; ctx.stroke();
    ctx.setLineDash([16, 16]); ctx.strokeStyle = T.t.edge === '#FFFFFF' ? '#E8584F' : T.t.edge; ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#6E7380'; ctx.lineWidth = K.HALF * 2; ctx.stroke();
    ctx.setLineDash([18, 22]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
    // start / finish line: a checkered strip across the road
    const s0 = K.at(T, 0);
    ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(s0.ang);
    for (let i = -5; i < 5; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#222'; ctx.fillRect(j * 8 - 8, i * 8, 8, 8); }
    ctx.restore();
    // ⚡ boost pads
    for (const p of T.pads) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang);
      ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(ctx, -18, -16, 36, 32, 6); ctx.fill(); ctx.stroke();
      const g = (this.t * 3) % 1;
      ctx.strokeStyle = '#FF8F00'; ctx.lineWidth = 4;
      for (let k = 0; k < 2; k++) { const x = -8 + k * 12 + g * 4; ctx.beginPath(); ctx.moveTo(x - 4, -9); ctx.lineTo(x + 4, 0); ctx.lineTo(x - 4, 9); ctx.stroke(); }
      ctx.restore();
    }
    void z;
  }
  drawKart(ctx, k) {
    ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.ang);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ell(ctx, 2, 3, 20, 13); ctx.fill();
    ctx.fillStyle = '#2B2B33'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.5;
    for (const [x, y] of [[-11, -12], [-11, 8], [8, -12], [8, 8]]) { rr(ctx, x, y, 9, 5, 2); ctx.fill(); }
    ctx.fillStyle = k.me ? k.color : k.color; ctx.lineWidth = 2;
    rr(ctx, -16, -9, 32, 18, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(ctx, 6, -6, 9, 12, 4); ctx.fill();
    // the driver's helmet: the player wears cat ears
    ctx.fillStyle = k.me ? '#fff' : '#F5F5F5'; ell(ctx, -3, 0, 7, 7); ctx.fill(); ctx.stroke();
    if (k.me) { ctx.fillStyle = k.color; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-7, s * 3); ctx.lineTo(-10, s * 9); ctx.lineTo(-3, s * 6); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
    ctx.restore();
    if (!k.me) text(ctx, k.face, k.x, k.y - 20, { size: 16, stroke: null });
    else if (this.phase !== 'menu') { ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(k.x, k.y - 18); ctx.lineTo(k.x - 6, k.y - 28); ctx.lineTo(k.x + 6, k.y - 28); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
  miniMap(ctx, w, h) {
    const mw = Math.min(150, w * 0.18), mh = mw * 0.6, x0 = w - mw - 12, y0 = 60, s = mw / K.W, P = this.T.pts;
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(ctx, x0 - 4, y0 - 4, mw + 8, mh + 8, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(x0 + p[0] * s, y0 + p[1] * s) : ctx.moveTo(x0 + p[0] * s, y0 + p[1] * s)); ctx.closePath();
    ctx.strokeStyle = '#6E7380'; ctx.lineWidth = 4; ctx.stroke();
    for (const k of this.karts) { ctx.fillStyle = k.color; ctx.strokeStyle = k.me ? '#fff' : OUT; ctx.lineWidth = k.me ? 2 : 1; ell(ctx, x0 + k.x * s, y0 + k.y * s, k.me ? 5 : 3.5, k.me ? 5 : 3.5); ctx.fill(); ctx.stroke(); }
  }
}
