// 🚒 Rescue Heroes: the Banana Rescue station on Fun Park. A call comes in on the radio; pick
// the right vehicle, race there with the lights on, then do the rescue: spray out a fire and help
// the pet down, raise the ladder to a kitten up a tree, or fly the helicopter over a flood and
// lift the animals off the roofs. Every rescue earns stars, coins and a step towards Chief.
import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, heart } from '../../core/Renderer.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import * as R from './Rescue.js';

export class RescueScene extends Scene {
  get s() { const d = Save.data.games.rescue ||= R.newState(); if (this.fixed !== d) { R.fix(d); this.fixed = d; } return d; }
  get mode() { return AgeMode.is('little') ? 'little' : AgeMode.is('pro') ? 'pro' : 'explorer'; }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('rescue');
    this.fx = [];
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove);
    addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.onKey = e => { if (e.key === 'Escape' && !e.repeat) { const ov = document.querySelector('#screens .overlay:not(.closing)'); if (ov) ov.querySelector('[data-x]')?.click(); else this.backBtn(); } };
    addEventListener('keydown', this.onKey);
    this.newCall();
    setTimeout(() => { if (!this.exited && !this.s.rescues) toast('📻 Welcome to Banana Rescue! Read the call, then pick the right vehicle.', 'good'); }, 500);
  }
  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove);
    removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove(); Save.write(); UI.clear();
  }
  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 5 }); }
  backBtn() { if (this.scene === 'station') return this.back(); Audio.sfx('boop'); this.scene = 'station'; this.buildHud(); }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  pt(e) { return this.game.toVirtual(e.clientX, e.clientY); }
  get ground() { return this.game.view.h * 0.84; }

  // ---------- flow ----------
  newCall() {
    this.call = R.makeCall(this.s, this.mode); Save.write();
    this.scene = 'station'; this.mistakes = 0; this.ring = 1.2;
    Audio.sfx('beep');
    this.buildHud();
  }
  chooseVehicle(id) {
    if (this.scene !== 'station') return;
    if (!R.rightVehicle(this.call, id)) {
      Audio.sfx('oops'); if (this.mode !== 'little') this.mistakes++;
      const need = R.VEHICLES.find(v => v.id === this.call.vehicle);
      toast(`🤔 Hmm… for this call we need the ${this.mode === 'little' ? need.icon + ' ' : ''}${R.CALLS[this.call.kind].icon === '🔥' ? 'water hose' : this.call.kind === 'tree' ? 'tall ladder' : 'one that can fly'}!`, 'bad');
      return;
    }
    this.vehicle = id; this.scene = 'drive'; this.driveT = 0; Audio.sfx('siren');
    this.buildHud();
  }
  arrive() {
    const c = this.call; this.scene = c.kind; this.t0 = this.t; this.won = false;
    if (c.kind === 'fire') { this.flames = R.newFire(c); this.ladderK = 0; this.petDown = 0; }
    if (c.kind === 'tree') { this.ladder = 0; this.raising = false; this.kitDown = 0; }
    if (c.kind === 'flood') { const w = this.game.view.w; this.heli = { x: w * 0.3, tx: w * 0.3 }; this.rope = 0; this.lowering = false; this.carry = null; this.saved = 0; c.roofs.forEach(r => { r.safe = false; }); }
    Audio.sfx('landing');
    this.buildHud();
  }
  win(saved = 1) {
    if (this.won) return; this.won = true;
    const secs = this.t - this.t0, r = R.finish(this.s, this.call, this.mistakes, secs, saved);
    Economy.add(r.coins); Save.write();
    Audio.sfx('fanfare');
    setTimeout(() => {
      if (this.exited) return;
      const row = [1, 2, 3].map(i => `<span style="opacity:${i <= r.stars ? 1 : 0.25}">⭐</span>`).join(''), rk = R.rankOf(this.s.rescues), nx = R.nextRank(this.s.rescues);
      const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:440px"><h2>🦸 Rescue complete!</h2>
        <div style="font-size:38px">${row}</div>
        <p>${this.call.pet} is safe and happy. Thank you, hero!</p>
        <p>🪙 <b>+${r.coins}</b> coins · ⏱️ ${Math.round(secs)}s</p>
        ${r.promoted ? `<p style="font-size:20px">🎉 Promoted to <b>${r.promoted.icon} ${r.promoted.name}</b>!</p>` : `<p class="muted">${rk.icon} ${rk.name}${nx ? ` · ${nx.at - this.s.rescues} more rescue${nx.at - this.s.rescues > 1 ? 's' : ''} to ${nx.icon} ${nx.name}` : ''}</p>`}
        <div class="spacer"></div><button class="btn green" data-x>📻 Next call</button></div></div>`);
      node.querySelector('[data-x]').onclick = () => { UI.close(node); Audio.sfx('boop'); this.newCall(); };
      UI.overlay(node);
    }, 1100);
  }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    const sc = this.scene, s = this.s, rk = R.rankOf(s.rescues), L = this.mode === 'little';
    let bar = '';
    if (sc === 'station') bar = R.VEHICLES.map(v => `<button class="gd-b bk-b ${L && v.id === this.call.vehicle ? 'bk-glow' : ''}" data-v="${v.id}">${v.icon}<span>${v.name}</span></button>`).join('');
    if (sc === 'tree') bar = '<button class="gd-b bk-b bk-big" data-hold="raise">⬆️<span>Hold to raise the ladder</span></button>';
    if (sc === 'flood') bar = '<button class="gd-b bk-b bk-big" data-hold="rope">🪢<span>Hold to lower the rope</span></button>';
    this.hudNode = el(`<div class="gd-hud bk-hud rs-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(sc === 'station' ? backLabel(this.data.from || 'hub', 'Back to the ') : 'Back to the station')}">⬅</button>
        <span class="gd-pill gd-coins">🪙 <b>${Save.data.coins.toLocaleString('en-GB')}</b></span>
        <span class="gd-pill">${rk.icon} ${rk.name} · 🦸 ${s.rescues}</span>
        <span class="grow"></span>
      </div>
      <div class="vt-bar bk-bar">${bar}</div>
      <div class="gd-hint vt-hint bk-hint">${esc(this.hint())}</div>
    </div>`);
    this.hudNode.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) return this.chooseVehicle(b.dataset.v); if (b.dataset.a === 'back') this.backBtn(); });
    const hold = this.hudNode.querySelector('[data-hold]');
    if (hold) {
      const k = hold.dataset.hold;
      hold.addEventListener('pointerdown', e => { e.preventDefault(); if (k === 'raise') this.startRaise(); else this.lowering = true; });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) hold.addEventListener(ev, () => { if (k === 'raise') this.stopRaise(); else this.lowering = false; });
    }
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  hint() {
    return { station: 'Which vehicle do we need? Pick one below', drive: '🚨 On our way!', fire: '💦 Hold your finger on the flames to spray water', tree: 'Hold the button and let go when the ladder reaches the kitten', flood: '🚁 Drag to fly · hold 🪢 to lower the rope onto an animal' }[this.scene] || '';
  }

  // ---------- pointer ----------
  down(e) {
    if (this.blocked()) return;
    Audio.unlock();
    const p = this.pt(e); this.aim = p; this.pressing = true;
    if (this.scene === 'fire' && R.fireOut(this.flames) && !this.won && this.ladderK >= 1) {
      const w = this.win_(this.call.petAt); if (Math.hypot(p.x - w.x - w.w / 2, p.y - w.y - w.h / 2) < Math.max(w.w, 60)) { this.petDown = 0.01; Audio.sfx('meow'); }
    }
    if (this.scene === 'tree' && this.ladderReached && !this.kitDown) { const k = this.kitten(); if (Math.hypot(p.x - k.x, p.y - k.y) < 60) { this.kitDown = 0.01; Audio.sfx('meow'); } }
    if (this.scene === 'flood') this.heli.tx = p.x;
  }
  move(e) { const p = this.pt(e); this.aim = p; if (this.pressing && this.scene === 'flood') this.heli.tx = p.x; }
  up() { this.pressing = false; }

  // ---------- tree ----------
  startRaise() { if (this.scene !== 'tree' || this.ladderReached || this.retract) return; this.raising = true; Audio.sfx('rattle'); }
  stopRaise() {
    if (!this.raising) return; this.raising = false;
    const g = R.ladderGrade(this.ladder, this.call.height, this.mode);
    if (g === 'reach') { this.ladderReached = true; Audio.sfx('chime'); toast('🪜 Perfect! Now tap the kitten to help it down.', 'good'); this.setHint('Tap the kitten!'); }
    else { if (this.mode !== 'little') this.mistakes++; Audio.sfx('boop'); toast(g === 'short' ? '⬆️ A little higher next time!' : '⬇️ Too tall! A little lower next time.', 'bad'); this.retract = true; }
  }
  setHint(t) { const h = this.hudNode?.querySelector('.bk-hint'); if (h) h.textContent = t; }

  // ---------- geometry ----------
  get house() { const { w } = this.game.view, g = this.ground, hw = Math.min(w * 0.36, 360), hh = Math.min(g - 110, hw * 0.95); return { x: w * 0.56, y: g - hh, w: hw, h: hh }; }
  win_(slot) { const H = this.house, col = slot % 3, row = Math.floor(slot / 3), ww = H.w * 0.2, wh = H.h * 0.22; return { x: H.x + H.w * 0.1 + col * H.w * 0.3, y: H.y + H.h * 0.14 + row * H.h * 0.36, w: ww, h: wh }; }
  get nozzle() { const g = this.ground, w = this.game.view.w; return { x: w * 0.25, y: g - 62 }; }
  get tree() { const { w } = this.game.view, g = this.ground; return { x: w * 0.62, base: g, top: 96, h: g - 120 }; }
  kitten() { const T = this.tree; return { x: T.x - 30, y: T.base - this.call.height * T.h }; }
  ladderTop() { const T = this.tree; return { x: T.x - 46, y: T.base - 40 - this.ladder * (T.h - 40) }; }

  // ---------- loop ----------
  update(dt) {
    super.update(dt);
    this.ring = Math.max(0, (this.ring || 0) - dt);
    const sc = this.scene;
    if (sc === 'drive') { this.driveT += dt; if (this.driveT > 2.2) this.arrive(); }
    if (sc === 'fire' && !this.won) {
      const rate = this.mode === 'little' ? 0 : this.mode === 'pro' ? 0.16 : 0.07;
      R.regrow(this.flames, dt, rate);
      if (this.pressing && this.aim) {
        for (const f of this.flames) { if (f.out) continue; const W = this.win_(f.slot); if (this.aim.x > W.x - 20 && this.aim.x < W.x + W.w + 20 && this.aim.y > W.y - 20 && this.aim.y < W.y + W.h + 20) { if (R.spray(this.flames, f.slot, dt * (this.mode === 'little' ? 1.6 : 1.1))) { Audio.sfx('splash'); this.puff(W.x + W.w / 2, W.y + W.h / 2); } } }
        if (Math.random() < dt * 4) Audio.sfx('drip');
        const N = this.nozzle; this.fx.push({ kind: 'drop', x: this.aim.x + (Math.random() - 0.5) * 20, y: this.aim.y, vx: (Math.random() - 0.5) * 60, vy: 120, life: 0.4 });
        void N;
      }
      if (R.fireOut(this.flames)) { if (this.ladderK === 0) { Audio.sfx('chime'); toast(`💦 Fire's out! Tap ${this.call.pet} in the window to help them down.`, 'good'); this.setHint(`Tap ${this.call.pet} in the window`); } this.ladderK = Math.min(1, this.ladderK + dt * 1.2); }
      if (this.petDown) { this.petDown += dt; if (this.petDown > 1.2) this.win(1); }
    }
    if (sc === 'tree' && !this.won) {
      if (this.raising) { this.ladder = Math.min(1.02, this.ladder + dt / (this.mode === 'little' ? 3.2 : 2.3)); if (this.ladder >= 1.02) this.stopRaise(); }
      if (this.retract) { this.ladder = Math.max(0, this.ladder - dt * 1.4); if (this.ladder <= 0) this.retract = false; }
      if (this.kitDown) { this.kitDown += dt; if (this.kitDown > 1.4) this.win(1); }
    }
    if (sc === 'flood' && !this.won) {
      const H = this.heli, w = this.game.view.w;
      H.x += Math.max(-1, Math.min(1, (H.tx - H.x) / 60)) * dt * 300;
      const maxRope = this.ground - this.game.view.h * 0.22 - this.roofH() - 34;
      this.rope = this.lowering && !this.carry ? Math.min(maxRope, this.rope + dt * 260) : Math.max(0, this.rope - dt * 320);
      if (!this.carry && this.rope > maxRope - 30) {
        const end = this.ropeEnd();
        for (const r of this.call.roofs) if (!r.safe && Math.abs(r.x * w - end.x) < (this.mode === 'little' ? 50 : 34)) { this.carry = r; this.lowering = false; Audio.sfx(['🐶'].includes(r.pet) ? 'bark' : 'pop'); break; }
      }
      if (this.carry && H.x < w * 0.17 && this.rope < 10) { this.carry.safe = true; this.saved++; Audio.sfx('chime'); this.puff(w * 0.1, this.ground - 90, '#FFD84D'); this.carry = null; if (this.call.roofs.every(r => r.safe)) this.win(this.saved); }
    }
    for (const f of this.fx) { f.life -= dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; }
    this.fx = this.fx.filter(f => f.life > 0);
  }
  roofH() { return Math.min(110, this.game.view.h * 0.2); }
  ropeEnd() { const H = this.heli, sway = this.mode === 'pro' ? Math.sin(this.t * 2.2) * 16 : this.mode === 'explorer' ? Math.sin(this.t * 1.6) * 6 : 0; return { x: H.x + sway, y: this.game.view.h * 0.22 + 20 + this.rope }; }
  puff(x, y, color = '#FFFFFF') { for (let i = 0; i < 10; i++) this.fx.push({ kind: 'puff', x, y, vx: Math.cos(i * 0.63) * 80, vy: Math.sin(i * 0.63) * 60 - 40, life: 0.8, color }); }

  // ---------- drawing ----------
  draw(ctx) {
    const { w, h } = this.game.view, g = this.ground, sc = this.scene;
    const sky = ctx.createLinearGradient(0, 0, 0, g); sky.addColorStop(0, sc === 'flood' ? '#9FB8D0' : '#9ED8FF'); sky.addColorStop(1, '#E4F5FF');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = sc === 'drive' ? '#7B8494' : '#7CC95A'; ctx.fillRect(0, g, w, h - g);
    if (sc === 'station') this.drawStation(ctx, w, h, g);
    if (sc === 'drive') this.drawDrive(ctx, w, h, g);
    if (sc === 'fire') this.drawFire(ctx, w, h, g);
    if (sc === 'tree') this.drawTree(ctx, w, h, g);
    if (sc === 'flood') this.drawFlood(ctx, w, h, g);
    for (const f of this.fx) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.6));
      if (f.kind === 'drop') { ctx.fillStyle = '#7FC8FF'; ell(ctx, f.x, f.y, 3, 5); ctx.fill(); }
      else if (f.kind === 'puff') { ctx.fillStyle = f.color; ell(ctx, f.x, f.y, 9, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  }
  drawStation(ctx, w, h, g) {
    // the station: three bays with roller doors open
    const bw = Math.min(w * 0.22, 220), bh = Math.min(g - 150, bw * 0.85), x0 = w / 2 - bw * 1.5;
    ctx.fillStyle = '#E8584F'; ctx.strokeStyle = OUT; ctx.lineWidth = 4; rr(ctx, x0 - 16, g - bh - 56, bw * 3 + 32, bh + 56, 10); ctx.fill(); ctx.stroke();
    text(ctx, '🍌 BANANA RESCUE', w / 2, g - bh - 30, { size: 22, color: '#fff', stroke: OUT });
    R.VEHICLES.forEach((v, i) => {
      const bx = x0 + i * bw;
      ctx.fillStyle = '#3A3F4A'; rr(ctx, bx + 8, g - bh, bw - 16, bh, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#C9CED8'; for (let k = 0; k < 3; k++) ctx.fillRect(bx + 8, g - bh + k * 8, bw - 16, 4);
      const s = Math.min(1.2, bw / 190);
      if (v.id === 'heli') this.heliArt(ctx, bx + bw / 2, g - 40 * s, s, this.t, false);
      else this.truck(ctx, bx + bw / 2 - 70 * s, g, s, this.t, v.id === 'ladder', false);
    });
    // the radio call bubble
    const c = this.call, shake = this.ring > 0 ? Math.sin(this.t * 60) * 3 : 0, bw2 = Math.min(w * 0.7, 560);
    ctx.fillStyle = '#FFF8E0'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, w / 2 - bw2 / 2 + shake, 64, bw2, 58, 16); ctx.fill(); ctx.stroke();
    text(ctx, `📻 ${R.CALLS[c.kind].icon} ${c.text}`, w / 2 + shake, 94, { size: Math.min(20, bw2 / 28), color: '#4A3B2A', stroke: null });
  }
  drawDrive(ctx, w, h, g) {
    const k = this.driveT / 2.2;
    ctx.fillStyle = '#fff'; for (let x = -((this.t * 600) % 120); x < w; x += 120) ctx.fillRect(x, g + (h - g) / 2 - 3, 60, 6);
    for (let i = 0; i < 6; i++) { const hx = ((i * 260 - this.t * 300) % (w + 300) + w + 300) % (w + 300) - 150; ctx.fillStyle = ['#FFB3C7', '#B9E3FF', '#FFE08A'][i % 3]; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, hx, g - 120, 110, 120, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E8584F'; ctx.beginPath(); ctx.moveTo(hx - 8, g - 120); ctx.lineTo(hx + 55, g - 160); ctx.lineTo(hx + 118, g - 120); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    const x = -200 + k * (w + 200) * 0.7;
    if (this.vehicle === 'heli') this.heliArt(ctx, x + 100, h * 0.3, 1.2, this.t, true);
    else this.truck(ctx, x, g + 30, 1.1, this.t, this.vehicle === 'ladder', true);
    text(ctx, `🚨 To ${this.call.place}!`, w / 2, 90, { size: 26, color: '#E8584F', stroke: '#fff' });
  }
  drawFire(ctx, w, h, g) {
    const H = this.house;
    ctx.fillStyle = '#F4D19B'; ctx.strokeStyle = OUT; ctx.lineWidth = 4; rr(ctx, H.x, H.y, H.w, H.h, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#B5523B'; ctx.beginPath(); ctx.moveTo(H.x - 14, H.y); ctx.lineTo(H.x + H.w / 2, H.y - H.h * 0.3); ctx.lineTo(H.x + H.w + 14, H.y); ctx.closePath(); ctx.fill(); ctx.stroke();
    text(ctx, this.call.place.replace('the ', '').toUpperCase(), H.x + H.w / 2, H.y - H.h * 0.08, { size: 14, color: '#fff', stroke: OUT });
    for (let s = 0; s < 6; s++) {
      const W = this.win_(s), f = this.flames.find(f => f.slot === s);
      ctx.fillStyle = f && !f.out ? '#4A2A1A' : '#9ED8FF'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, W.x, W.y, W.w, W.h, 4); ctx.fill(); ctx.stroke();
      if (f && !f.out) {
        const k = f.hp, fl = Math.sin(this.t * 12 + s) * 3;
        for (const [c, sz] of [['#FF6B2B', 1], ['#FFB020', 0.7], ['#FFE680', 0.4]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(W.x + W.w * (0.5 - 0.45 * sz), W.y + W.h); ctx.quadraticCurveTo(W.x + W.w * 0.5 + fl, W.y + W.h - W.h * 1.5 * k * sz, W.x + W.w * (0.5 + 0.45 * sz), W.y + W.h); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = `rgba(90,90,100,${0.35 * k})`; ell(ctx, W.x + W.w / 2 + Math.sin(this.t + s) * 8, W.y - 20 - (this.t * 20 % 30), 16 * k + 6, 10 * k + 4); ctx.fill();
      }
      if (f && f.out && s === this.call.petAt && !this.petDown) text(ctx, this.call.pet, W.x + W.w / 2, W.y + W.h / 2 + Math.sin(this.t * 6) * 2, { size: Math.min(34, W.h * 0.8), stroke: null });
    }
    ctx.fillStyle = '#8B5A2B'; rr(ctx, H.x + H.w * 0.42, H.y + H.h * 0.72, H.w * 0.16, H.h * 0.28, 4); ctx.fill(); ctx.stroke();
    // the fire engine with its hose and a ladder that swings up when the fire is out
    this.truck(ctx, w * 0.06, g + 6, 1, this.t, false, true);
    if (this.ladderK > 0) {
      const W = this.win_(this.call.petAt), bx = w * 0.06 + 120, by = g - 50, tx = W.x - 4, ty = W.y + W.h, k = this.ladderK;
      ctx.strokeStyle = '#C9CED8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + (tx - bx) * k, by + (ty - by) * k); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    }
    if (this.petDown) { const W = this.win_(this.call.petAt), k = Math.min(1, this.petDown), x = W.x + (w * 0.2 - W.x) * k, y = W.y + (g - 30 - W.y) * k; text(ctx, this.call.pet, x, y, { size: 34, stroke: null }); if (k >= 1) heart(ctx, x + 20, y - 30 - this.petDown * 10, 10, '#FF6FA8'); }
    // the water jet
    if (this.pressing && this.aim && !R.fireOut(this.flames)) {
      const N = this.nozzle, mx = (N.x + this.aim.x) / 2, my = Math.min(N.y, this.aim.y) - 60;
      ctx.strokeStyle = 'rgba(127,200,255,.9)'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(N.x, N.y); ctx.quadraticCurveTo(mx, my, this.aim.x, this.aim.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineCap = 'butt';
    }
    const left = this.flames.filter(f => !f.out).length;
    text(ctx, left ? `🔥 ${left} flame${left > 1 ? 's' : ''} left` : '✅ Fire out!', w * 0.2, 96, { size: 20, color: left ? '#E8584F' : '#2E8B57', stroke: '#fff' });
  }
  drawTree(ctx, w, h, g) {
    const T = this.tree, K = this.kitten();
    ctx.fillStyle = '#8B5A2B'; ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(T.x - 26, g); ctx.lineTo(T.x - 16, T.top + 80); ctx.lineTo(T.x + 16, T.top + 80); ctx.lineTo(T.x + 26, g); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const [dx, dy, r] of [[0, 40, 90], [-70, 110, 70], [70, 100, 74], [-40, 0, 64], [50, 10, 60]]) { ctx.fillStyle = '#5FB55A'; ell(ctx, T.x + dx, T.top + dy, r, r * 0.8); ctx.fill(); ctx.stroke(); }
    for (let i = 0; i < 4; i++) { const by = T.base - (0.3 + i * 0.18) * T.h; ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(T.x, by); ctx.lineTo(T.x - 60 + (i % 2) * 120, by - 20); ctx.stroke(); }
    // the ladder truck and its ladder
    this.truck(ctx, T.x - 260, g + 6, 1, this.t, true, true, true);
    const base = { x: T.x - 46, y: T.base - 40 }, top = this.ladderTop();
    ctx.strokeStyle = '#C9CED8'; ctx.lineWidth = 3;
    for (const off of [-8, 8]) { ctx.beginPath(); ctx.moveTo(base.x + off, base.y); ctx.lineTo(top.x + off, top.y); ctx.stroke(); }
    for (let y = base.y; y > top.y; y -= 14) { ctx.beginPath(); ctx.moveTo(base.x - 8, y); ctx.lineTo(base.x + 8, y); ctx.stroke(); }
    // the kitten's branch target (a soft ring) and the kitten
    if (!this.kitDown) {
      ctx.globalAlpha = 0.4 + Math.sin(this.t * 4) * 0.2; ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(base.x - 40, K.y); ctx.lineTo(base.x + 40, K.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      text(ctx, '🐱', K.x, K.y - 6 + Math.sin(this.t * 3) * 2, { size: 38, stroke: null });
      if (this.t % 2 < 1) text(ctx, '"Meow!"', K.x + 50, K.y - 30, { size: 16, color: '#fff', stroke: OUT });
    } else { const k = Math.min(1, this.kitDown), y = K.y + (g - 20 - K.y) * k; text(ctx, '🐱', base.x, y, { size: 38, stroke: null }); if (k >= 1) heart(ctx, base.x + 20, y - 40, 10, '#FF6FA8'); }
  }
  drawFlood(ctx, w, h, g) {
    const RH = this.roofH(), wl = g - RH * 0.55;
    // the safe hill on the left
    ctx.fillStyle = '#7CC95A'; ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, g - 110); ctx.quadraticCurveTo(w * 0.12, g - 130, w * 0.2, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill(); ctx.stroke();
    text(ctx, '⛺ Safe', w * 0.08, g - 150, { size: 16, color: '#2E6B2E', stroke: '#fff' });
    this.call.roofs.forEach((r, i) => { if (r.safe) text(ctx, r.pet, w * (0.04 + i * 0.045), g - 110, { size: 26, stroke: null }); });
    // houses with roofs above the water
    this.call.roofs.forEach(r => {
      const x = r.x * w;
      ctx.fillStyle = '#FFE08A'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, x - 50, g - RH, 100, RH, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E8584F'; ctx.beginPath(); ctx.moveTo(x - 60, g - RH); ctx.lineTo(x, g - RH - 40); ctx.lineTo(x + 60, g - RH); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (!r.safe && this.carry !== r) text(ctx, r.pet, x, g - RH - 44 + Math.sin(this.t * 3 + x) * 2, { size: 32, stroke: null });
    });
    ctx.fillStyle = 'rgba(90,150,210,.85)'; ctx.beginPath(); ctx.moveTo(w * 0.17, wl);
    for (let x = w * 0.17; x <= w; x += 20) ctx.lineTo(x, wl + Math.sin(x * 0.05 + this.t * 2) * 4); ctx.lineTo(w, h); ctx.lineTo(w * 0.17, h); ctx.closePath(); ctx.fill();
    const left = this.call.roofs.filter(r => !r.safe).length;
    text(ctx, left ? `🐾 ${left} to rescue · fly them to the ⛺ hill` : '✅ Everyone is safe!', w * 0.6, g - RH - 90, { size: 18, color: '#2E4A6B', stroke: '#fff' });
    // helicopter + rope
    const H = this.heli, hy = h * 0.22, end = this.ropeEnd();
    ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(H.x, hy + 20); ctx.lineTo(end.x, end.y); ctx.stroke();
    if (this.rope > 4 || this.carry) { ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, end.x, end.y, 8, 6); ctx.fill(); ctx.stroke(); }
    if (this.carry) text(ctx, this.carry.pet, end.x, end.y + 20, { size: 30, stroke: null });
    this.heliArt(ctx, H.x, hy, 1, this.t, true);
  }
  truck(ctx, x, y, s, t, ladder, lights, noLadderOnTop) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.fillStyle = '#E8584F'; rr(ctx, 0, -78, 150, 52, 8); ctx.fill(); ctx.stroke();
    rr(ctx, 150, -70, 46, 44, [14, 10, 4, 4]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#B9E3FF'; rr(ctx, 160, -64, 28, 18, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(4, -48, 142, 6);
    ctx.fillStyle = '#FFD84D'; ell(ctx, 75, -60, 12, 7, -0.5); ctx.fill(); ctx.stroke(); // a banana badge
    if (ladder && !noLadderOnTop) { ctx.strokeStyle = '#C9CED8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(10, -86); ctx.lineTo(170, -86); ctx.moveTo(10, -94); ctx.lineTo(170, -94); ctx.stroke(); for (let k = 14; k < 170; k += 14) { ctx.beginPath(); ctx.moveTo(k, -86); ctx.lineTo(k, -94); ctx.stroke(); } ctx.strokeStyle = OUT; ctx.lineWidth = 3; }
    if (!ladder) { ctx.fillStyle = '#C9CED8'; ell(ctx, 30, -60, 13, 13); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#8B5A2B'; ell(ctx, 30, -60, 6, 6); ctx.fill(); }
    if (lights) { const on = Math.floor(t * 6) % 2; ctx.fillStyle = on ? '#5BC0FF' : '#FFD84D'; rr(ctx, 160, -80, 12, 8, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = on ? '#FFD84D' : '#5BC0FF'; rr(ctx, 176, -80, 12, 8, 3); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#3A3F4A'; for (const wx of [36, 156]) { ell(ctx, wx, -24, 16, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#C9CED8'; ell(ctx, wx, -24, 6, 6); ctx.fill(); ctx.fillStyle = '#3A3F4A'; }
    ctx.restore();
  }
  heliArt(ctx, x, y, s, t, spin) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.fillStyle = '#2E8B77'; ctx.beginPath(); ctx.moveTo(-30, -4); ctx.lineTo(-90, -14); ctx.lineTo(-92, 0); ctx.lineTo(-30, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ell(ctx, 0, 0, 44, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#B9E3FF'; ctx.beginPath(); ctx.ellipse(20, -4, 20, 16, 0, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD84D'; ell(ctx, -12, 4, 9, 6, -0.5); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-26, 30); ctx.lineTo(26, 30); ctx.moveTo(-14, 24); ctx.lineTo(-16, 30); ctx.moveTo(14, 24); ctx.lineTo(16, 30); ctx.stroke();
    const r = spin ? Math.cos(t * 30) * 70 : 60; ctx.fillStyle = '#3A3F4A'; rr(ctx, -Math.abs(r), -34, Math.abs(r) * 2, 6, 3); ctx.fill(); ctx.stroke(); ctx.fillRect(-3, -30, 6, 6);
    ctx.restore();
  }
}
