// 🎣 Fishing & Aquarium on Fun Park. Sit at the end of the dock, tap the water to cast, wait
// for the big dip and tap, then reel: hold to pull the fish in, let go when the line gets
// tight. Keep your catch in your own aquarium (feed them, decorate the tank) or let it swim
// free. The fish book fills up as you find all 15 kinds, and new spots open as it does.
import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, heart } from '../../core/Renderer.js';
import { el, esc, UI } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import { drawCharacter } from '../../entities/Character.js';
import * as F from './Fishing.js';
import { drawFish, fishCanvas, drawDecor } from './FishArt.js';

export class FishingScene extends Scene {
  get s() { const d = Save.data.games.fishing ||= F.newState(); if (this.fixed !== d) { F.fix(d); this.fixed = d; } return d; }
  get mode() { return AgeMode.is('little') ? 'little' : AgeMode.is('pro') ? 'pro' : 'explorer'; }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('fishing');
    this.spot = F.SPOTS[0]; this.view = 'spot'; this.phase = 'idle';
    this.fx = []; this.food = []; this.swim = [];
    this.makeAmbient();
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onUp = () => { this.holding = false; };
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.onKey = e => {
      if (e.key === ' ') { e.preventDefault(); if (e.type === 'keydown') { if (!e.repeat) this.action(); this.holding = true; } else this.holding = false; }
      if (e.type === 'keydown' && e.key === 'Escape' && !e.repeat) { const ov = document.querySelector('#screens .overlay:not(.closing)'); if (ov) ov.querySelector('[data-x]')?.click(); else this.backBtn(); }
    };
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKey);
    this.buildHud();
    setTimeout(() => { if (!this.exited && !this.s.caught) toast('🎣 Tap the water to cast your line!', 'good'); }, 500);
  }
  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onKey);
    this.hudNode?.remove(); Save.write(); UI.clear();
  }
  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 5 }); }
  backBtn() { if (this.view === 'tank') return this.goSpot(this.spot.id); if (this.phase !== 'idle') { this.reset('idle'); return; } this.back(); }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  pt(e) { return this.game.toVirtual(e.clientX, e.clientY); }
  get wy() { return this.game.view.h * 0.42; }
  get rod() { const { w } = this.game.view, S = this.heroS; return { x: w * 0.17 + 70 * S, y: this.wy - 120 * S }; }
  get heroS() { return Math.min(1.3, this.game.view.h / 420); }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    const s = this.s, L = this.mode === 'little';
    let bar = '';
    if (this.view === 'tank') bar = `<button class="gd-b bk-b" data-a="shop">🛒<span>Decorations</span></button><button class="gd-b bk-b" data-a="book">📖<span>Fish book</span></button><button class="gd-b bk-b bk-ok" data-a="fish">🎣<span>Go fishing</span></button>`;
    else if (this.phase === 'reel') bar = `<button class="gd-b bk-b bk-big ${L ? 'bk-glow' : ''}" data-hold="1">🎣<span>Hold to reel</span></button>`;
    else bar = F.SPOTS.map(sp => { const open = F.spotOpen(s, sp); return `<button class="gd-b bk-b ${sp === this.spot ? 'on' : ''}" data-spot="${sp.id}">${open ? sp.icon : '🔒'}<span>${esc(sp.name)}</span></button>`; }).join('')
      + `<button class="gd-b bk-b" data-a="tank">🐠<span>Aquarium</span></button><button class="gd-b bk-b" data-a="book">📖<span>Book</span></button>`;
    this.hudNode = el(`<div class="gd-hud fs-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(this.view === 'tank' ? 'Back to fishing' : backLabel(this.data.from || 'hub', 'Back to the '))}">⬅</button>
        <span class="gd-pill gd-coins">🪙 <b>${Save.data.coins.toLocaleString('en-GB')}</b></span>
        <span class="gd-pill">📖 ${F.species(s)}/${F.FISH.length}</span>
        <span class="gd-pill">🐠 ${s.tank.length}/${F.TANK_MAX}</span>
        <span class="grow"></span>
      </div>
      <div class="vt-bar bk-bar">${bar}</div>
      <div class="gd-hint vt-hint bk-hint">${esc(this.hint())}</div>
    </div>`);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.spot) return this.goSpot(b.dataset.spot);
      const a = b.dataset.a;
      if (a === 'back') this.backBtn();
      if (a === 'tank') this.goTank();
      if (a === 'fish') this.goSpot(this.spot.id);
      if (a === 'book') this.openBook();
      if (a === 'shop') this.openShop();
    });
    const hb = this.hudNode.querySelector('[data-hold]');
    if (hb) {
      hb.addEventListener('pointerdown', e => { e.preventDefault(); this.holding = true; });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) hb.addEventListener(ev, () => { this.holding = false; });
    }
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  hint() {
    if (this.view === 'tank') return this.s.tank.length ? 'Tap the water to sprinkle food · tap a fish to meet it' : 'Your tank is empty. Go fishing!';
    return { idle: 'Tap the water to cast', cast: '…', wait: 'Wait for the big dip…', dip: 'NOW! Tap!', reel: 'Hold to reel · let go when the line is tight' }[this.phase] || '';
  }
  setHint() { const h = this.hudNode?.querySelector('.bk-hint'); if (h) h.textContent = this.hint(); }

  // ---------- views ----------
  goSpot(id) {
    const sp = F.SPOTS.find(x => x.id === id);
    if (!F.spotOpen(this.s, sp)) { Audio.sfx('oops'); toast(`🔒 Find ${sp.need} kinds of fish to open ${sp.name}! (${F.species(this.s)} so far)`, 'bad'); return; }
    Audio.sfx('pop'); this.spot = sp; this.view = 'spot'; this.makeAmbient(); this.reset('idle');
  }
  goTank() { Audio.sfx('splash'); this.view = 'tank'; this.phase = 'idle'; this.food = []; this.makeSwimmers(); this.buildHud(); }
  reset(phase) { this.phase = phase; this.fish = null; this.bob = null; this.reel = null; this.holding = false; this.buildHud(); }
  makeAmbient() {
    const list = F.FISH.filter(f => f.spot === this.spot.id);
    this.amb = Array.from({ length: 5 }, (_, i) => ({ f: list[i % list.length], x: Math.random(), y: 0.25 + Math.random() * 0.6, v: (0.03 + Math.random() * 0.04) * (Math.random() < 0.5 ? -1 : 1), p: Math.random() * 9 }));
  }

  // ---------- fishing ----------
  down(e) {
    if (this.blocked()) return;
    Audio.unlock();
    const p = this.pt(e);
    if (this.view === 'tank') return this.tankTap(p);
    this.holding = true;
    if (this.phase === 'idle' && p.y > this.wy - 20) return this.cast(p.x);
    this.action();
  }
  action() {
    if (this.view !== 'spot') return;
    if (this.phase === 'idle') return this.cast(this.game.view.w * 0.65);
    if (this.phase === 'wait') {
      if (this.mode === 'pro') { Audio.sfx('oops'); toast('🐟 Too soon! The fish got a fright.', 'bad'); this.reset('idle'); }
      else toast('⏳ Not yet! Wait for the big dip.', 'info');
      return;
    }
    if (this.phase === 'dip') this.hook();
  }
  cast(x) {
    const { w } = this.game.view; x = Math.max(w * 0.38, Math.min(w * 0.92, x));
    const r = F.rng(this.s);
    this.fish = F.bite(this.spot.id, r); this.size = F.sizeOf(this.fish, r); this.r = r;
    this.plan = F.bitePlan(this.mode, r);
    this.bob = { x, y: this.wy, t: 0, from: this.rod, k: 0, nib: 0 };
    this.phase = 'cast'; this.waitT = 0; Audio.sfx('whoosh'); this.buildHud();
  }
  hook() {
    Audio.sfx('splash'); this.phase = 'reel'; this.reel = F.newReel(); this.holding = false; this.splash(this.bob.x, this.wy);
    this.buildHud();
  }
  landed() {
    const f = this.fish, size = this.size, res = F.land(this.s, f, size);
    Economy.add(res.coins); Save.write(); Audio.sfx('fanfare');
    this.phase = 'show'; this.buildHud();
    const full = this.s.tank.length >= F.TANK_MAX, rar = F.RARITY[f.rarity];
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:420px">
      <h2>${res.first ? '✨ New fish!' : res.record ? '📏 New record!' : '🎉 You caught it!'}</h2>
      <div class="fs-card"></div>
      <h3 style="margin:6px 0 2px">${esc(f.name)}</h3>
      <p style="margin:0"><b style="color:${['', '#6C8A5A', '#3E8BFF', '#B05AE0', '#E0A000'][f.rarity]}">${rar.name}</b> · 📏 ${size} cm · 🪙 +${res.coins}</p>
      ${full ? '<p class="muted">Your aquarium is full (12). Let one go from the tank to make room.</p>' : ''}
      <div class="spacer"></div>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn" data-a="free">🌊 Let it swim free</button><button class="btn green" data-a="keep" ${full ? 'disabled' : ''}>🐠 Keep in aquarium</button></div>
      <button data-x hidden></button></div></div>`);
    node.querySelector('.fs-card').appendChild(fishCanvas(f, 220, 130));
    const done = kept => { UI.close(node); if (kept) { F.keep(this.s, f, size); Audio.sfx('chime'); toast(`🐠 ${f.name} is swimming in your aquarium!`, 'good'); } else { this.s.freed++; Audio.sfx('splash'); toast(`🌊 Bye bye, ${f.name}!`, 'good'); } Save.write(); this.checkOpen(); this.reset('idle'); };
    node.querySelector('[data-a="keep"]').onclick = () => done(true);
    node.querySelector('[data-a="free"]').onclick = () => done(false);
    node.querySelector('[data-x]').onclick = () => done(false);
    UI.overlay(node);
  }
  checkOpen() {
    for (const sp of F.SPOTS) { if (sp.need && F.species(this.s) === sp.need && !this.s['told_' + sp.id]) { this.s['told_' + sp.id] = true; Audio.sfx('magic'); toast(`🔓 ${sp.icon} ${sp.name} is open! New fish to find there.`, 'good'); } }
  }
  lost(why) {
    Audio.sfx('oops');
    toast(why === 'snap' ? '💥 Snap! The line was too tight. Let go when it turns red!' : why === 'late' ? '💨 Too slow, it swam off. Tap at the big dip!' : '🐟 It wriggled away! Hold the button to reel it in.', 'bad');
    this.reset('idle');
  }
  splash(x, y) { for (let i = 0; i < 12; i++) this.fx.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, g: 400, life: 0.7, c: 'rgba(255,255,255,.9)', r: 3 + Math.random() * 3 }); }

  // ---------- aquarium ----------
  makeSwimmers() {
    const { w, h } = this.game.view;
    this.swim = this.s.tank.map((t, i) => ({ t, f: F.byId(t.id), x: w * (0.2 + Math.random() * 0.6), y: h * (0.3 + Math.random() * 0.4), tx: 0, ty: 0, dir: 1, p: i * 1.7, next: 0, love: 0 }));
  }
  tank() { const { w, h } = this.game.view; return { x: 16, y: 64, w: w - 32, h: h - 64 - 78 }; }
  sizeScale(t) { const f = F.byId(t.id), k = (t.size - f.size[0]) / (f.size[1] - f.size[0] || 1); return (0.55 + F.RARITY[f.rarity].coins / 200 + k * 0.35) * Math.min(1.3, this.game.view.h / 500); }
  tankTap(p) {
    const T = this.tank();
    if (p.x < T.x || p.x > T.x + T.w || p.y < T.y || p.y > T.y + T.h) return;
    const hit = this.swim.find(sw => Math.hypot(sw.x - p.x, sw.y - p.y) < 40 * this.sizeScale(sw.t));
    if (hit) return this.meet(hit);
    for (let i = 0; i < 5; i++) this.food.push({ x: p.x + (Math.random() - 0.5) * 30, y: Math.max(T.y + 6, p.y - 30) + Math.random() * 10, life: 8 });
    Audio.sfx('drip');
  }
  meet(sw) {
    Audio.sfx('pop');
    const i = this.swim.indexOf(sw), f = sw.f;
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:380px"><div class="fs-card"></div><h3 style="margin:6px 0 2px">${esc(f.name)}</h3><p>📏 ${sw.t.size} cm · ${F.RARITY[f.rarity].name}</p><div style="display:flex;gap:8px;justify-content:center"><button class="btn" data-a="free">🌊 Set free</button><button class="btn green" data-x>👋 Keep swimming</button></div></div></div>`);
    node.querySelector('.fs-card').appendChild(fishCanvas(f, 200, 120));
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    node.querySelector('[data-a="free"]').onclick = () => { UI.close(node); F.free(this.s, i); this.swim.splice(i, 1); Save.write(); Audio.sfx('splash'); toast(`🌊 ${f.name} swims back home. Bye!`, 'good'); this.buildHud(); };
    UI.overlay(node);
  }
  openShop() {
    Audio.sfx('pop');
    const s = this.s;
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:460px"><h2>🛒 Tank decorations</h2><div class="fs-shop">${F.DECOR.map(d => `<button class="btn ${s.decor.includes(d.id) ? '' : 'green'}" data-d="${d.id}" ${s.decor.includes(d.id) ? 'disabled' : ''}>${d.icon} ${esc(d.name)} · ${s.decor.includes(d.id) ? '✅' : '🪙 ' + d.price}</button>`).join('')}</div><div class="spacer"></div><button class="btn" data-x>Done</button></div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('[data-d]'); if (!b) return;
      const price = F.buyDecor(s, b.dataset.d, Save.data.coins);
      if (!price) { Audio.sfx('oops'); toast('🪙 Not enough coins yet. Catch more fish!', 'bad'); return; }
      Economy.spend(price); Save.write(); Audio.sfx('coin'); b.disabled = true; b.classList.remove('green'); b.textContent = b.textContent.replace(/🪙 \d+/, '✅'); this.buildHud();
    });
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    UI.overlay(node);
  }
  openBook() {
    Audio.sfx('pop');
    const s = this.s;
    const node = el(`<div class="screen overlay"><div class="panel center fs-bookp"><h2>📖 Fish book · ${F.species(s)}/${F.FISH.length}</h2><div class="fs-book"></div><div class="spacer"></div><button class="btn green" data-x>Close</button></div></div>`);
    const grid = node.querySelector('.fs-book');
    for (const sp of F.SPOTS) {
      const head = document.createElement('h4'); head.textContent = `${sp.icon} ${sp.name}`; grid.appendChild(head);
      const row = document.createElement('div'); row.className = 'fs-row';
      for (const f of F.FISH.filter(x => x.spot === sp.id)) {
        const got = s.book[f.id], cell = document.createElement('div'); cell.className = 'fs-cell';
        cell.appendChild(fishCanvas(f, 96, 60, { silhouette: !got }));
        const cap = document.createElement('small'); cap.textContent = got ? `${f.name} · ${got} cm` : '???'; cell.appendChild(cap);
        row.appendChild(cell);
      }
      grid.appendChild(row);
    }
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    UI.overlay(node);
  }

  // ---------- loop ----------
  update(dt) {
    super.update(dt);
    const { w, h } = this.game.view;
    for (const f of this.fx) { f.life -= dt; f.vy += (f.g || 0) * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
    this.fx = this.fx.filter(f => f.life > 0);
    for (const a of this.amb || []) { a.x += a.v * dt; if (a.x > 1.1) a.x = -0.1; if (a.x < -0.1) a.x = 1.1; }
    if (this.view === 'tank') return this.updateTank(dt, w, h);
    const B = this.bob;
    if (this.phase === 'cast') { B.k = Math.min(1, B.k + dt * 1.8); if (B.k >= 1) { this.phase = 'wait'; Audio.sfx('drip'); this.splash(B.x, this.wy); this.setHint(); } }
    if (this.phase === 'wait') {
      this.waitT += dt;
      const P = this.plan;
      while (P.nibbles.length && this.waitT >= P.nibbles[0]) { P.nibbles.shift(); B.nib = 0.25; Audio.sfx('tink'); }
      if (this.waitT >= P.dip) { this.phase = 'dip'; B.nib = 0; Audio.sfx('splash'); this.splash(B.x, this.wy); this.setHint(); }
    }
    if (this.phase === 'dip' && this.waitT + 0 >= 0) { this.waitT += dt; if (this.waitT >= this.plan.until) this.lost('late'); }
    if (B) B.nib = Math.max(0, B.nib - dt);
    if (this.phase === 'reel') {
      const out = F.reelStep(this.reel, this.holding, dt, this.fish, this.mode, this.r);
      if (this.holding && Math.random() < dt * 8) Audio.sfx('tap');
      if (out === 'caught') this.landed(); else if (out) this.lost(out);
    }
  }
  updateTank(dt, w, h) {
    const T = this.tank();
    for (const f of this.food) { f.y = Math.min(T.y + T.h - 30, f.y + dt * 22); f.life -= dt; }
    this.food = this.food.filter(f => f.life > 0);
    for (const sw of this.swim) {
      const S = this.sizeScale(sw.t), near = this.food.reduce((b, f) => { const d = Math.hypot(f.x - sw.x, f.y - sw.y); return d < (b?.d ?? 1e9) ? { f, d } : b; }, null);
      if (near && near.d < 400) { sw.tx = near.f.x; sw.ty = near.f.y; if (near.d < 16 * S + 6) { near.f.life = 0; sw.love = 1; Audio.sfx('pop'); } }
      else if ((sw.next -= dt) <= 0 || Math.hypot(sw.tx - sw.x, sw.ty - sw.y) < 10) { sw.tx = T.x + 60 + Math.random() * (T.w - 120); sw.ty = T.y + 40 + Math.random() * (T.h - 110); sw.next = 3 + Math.random() * 4; }
      const dx = sw.tx - sw.x, dy = sw.ty - sw.y, d = Math.hypot(dx, dy) || 1, sp = near ? 90 : 40;
      sw.x += dx / d * Math.min(d, sp * dt); sw.y += dy / d * Math.min(d, sp * dt * 0.7);
      if (Math.abs(dx) > 4) sw.dir = dx > 0 ? 1 : -1;
      sw.love = Math.max(0, sw.love - dt * 0.6);
    }
  }

  // ---------- drawing ----------
  draw(ctx) {
    if (this.view === 'tank') return this.drawTank(ctx);
    const { w, h } = this.game.view, wy = this.wy, sp = this.spot;
    let g = ctx.createLinearGradient(0, 0, 0, wy); g.addColorStop(0, sp.sky[0]); g.addColorStop(1, sp.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, w, wy);
    // far shore
    ctx.fillStyle = sp.id === 'sea' ? '#F4D9A0' : '#7CC95A'; ctx.beginPath(); ctx.moveTo(w * 0.3, wy); for (let x = w * 0.3; x <= w; x += 40) ctx.lineTo(x, wy - 18 - Math.sin(x * 0.01) * 10); ctx.lineTo(w, wy); ctx.closePath(); ctx.fill();
    if (sp.id === 'sea') { text(ctx, '⛵', w * 0.78 + Math.sin(this.t * 0.3) * 20, wy - 26, { size: 28, stroke: null }); }
    else for (const tx of [0.45, 0.62, 0.86]) text(ctx, sp.id === 'pond' ? '🌳' : '🌲', w * tx, wy - 30, { size: 34, stroke: null });
    // water
    g = ctx.createLinearGradient(0, wy, 0, h); g.addColorStop(0, sp.water[0]); g.addColorStop(1, sp.water[1]); ctx.fillStyle = g; ctx.fillRect(0, wy, w, h - wy);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const y = wy + 14 + i * 26, o = (this.t * 30 + i * 70) % 120; ctx.beginPath(); for (let x = -o; x < w; x += 120) { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 15, y - 4, x + 30, y); } ctx.stroke(); }
    // bottom
    ctx.fillStyle = sp.id === 'sea' ? '#E8CF96' : '#8A7A55'; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 30) ctx.lineTo(x, h - 16 - Math.sin(x * 0.03) * 6); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    if (sp.id === 'pond') for (const lx of [0.5, 0.7, 0.88]) { ctx.fillStyle = '#5FB55A'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(w * lx, wy + 3, 22, 7, 0, 0.3, Math.PI * 2 - 0.3); ctx.lineTo(w * lx, wy + 3); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    if (sp.id === 'sea') drawDecor(ctx, 'coral', w * 0.82, h - 14, 0.8, this.t);
    else drawDecor(ctx, 'plant', w * 0.7, h - 14, 0.9, this.t);
    // shadowy fish swimming below
    for (const a of this.amb) drawFish(ctx, a.f, a.x * w, wy + a.y * (h - wy - 30), 0.6, this.t + a.p, a.v > 0 ? 1 : -1, { silhouette: true, alpha: 0.28 });
    // the dock and you
    const dx = w * 0.24;
    ctx.fillStyle = '#9A6B3E'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    for (const px of [0.05, 0.14, 0.22]) { rr(ctx, w * px, wy - 14, 12, 70, 3); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#C08A55'; rr(ctx, -10, wy - 24, dx + 10, 14, 3); ctx.fill(); ctx.stroke();
    const hero = Save.data.hero, S = this.heroS;
    if (hero) drawCharacter(ctx, hero, { x: w * 0.17, y: wy - 24, scale: S, t: this.t, facing: 1, cos: Save.data.cosmetics?.equipped, shadow: false });
    // rod
    const R = this.rod, bend = this.phase === 'reel' ? 18 + this.reel.tension * 30 : this.phase === 'dip' ? 14 : 0;
    ctx.strokeStyle = '#6B4423'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(w * 0.17 + 18 * S, wy - 50 * S); ctx.quadraticCurveTo(R.x - 20, R.y - 10 + bend * 0.3, R.x, R.y + bend); ctx.stroke(); ctx.lineCap = 'butt';
    const tip = { x: R.x, y: R.y + bend };
    // line, bobber, hooked fish
    const B = this.bob;
    if (B) {
      let bx = B.x, by = this.wy;
      if (this.phase === 'cast') { const k = B.k; bx = tip.x + (B.x - tip.x) * k; by = tip.y + (this.wy - tip.y) * k - Math.sin(k * Math.PI) * 120; }
      if (this.phase === 'wait' || this.phase === 'dip') by += Math.sin(this.t * 3) * 2 + B.nib * 30 + (this.phase === 'dip' ? 14 + Math.sin(this.t * 30) * 3 : 0);
      if (this.phase === 'reel') { const R2 = this.reel; bx = B.x + (tip.x + 30 - B.x) * (R2.prog - 0.3) / 0.7 + Math.sin(this.t * 7) * 14 * R2.pull; by = this.wy + 6; }
      ctx.strokeStyle = this.phase === 'reel' && this.reel.tension > 0.75 ? '#E8584F' : 'rgba(60,60,60,.8)'; ctx.lineWidth = this.phase === 'reel' && this.reel.tension > 0.75 ? 2.5 : 1.5;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo((tip.x + bx) / 2, Math.max(tip.y, by) - (this.phase === 'reel' ? -20 * (1 - this.reel.tension) : 30), bx, by); ctx.stroke();
      if (this.phase === 'reel') {
        const fx = bx + Math.sin(this.t * 5) * 10, fy = by + 50 + Math.sin(this.t * 3) * 6;
        ctx.strokeStyle = 'rgba(60,60,60,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(fx + 30, fy); ctx.stroke();
        drawFish(ctx, this.fish, fx, fy, 0.9, this.t * 2, this.reel.pull > 0.3 ? 1 : -1, { silhouette: true, alpha: 0.7 });
      } else {
        ctx.fillStyle = '#E8584F'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, bx, by - 4, 7, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(bx, by - 4, 7, 7, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
      }
      if (this.phase === 'dip') { text(ctx, '❗', bx, by - 44 + Math.sin(this.t * 20) * 3, { size: 40, stroke: null }); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for (const r of [18, 30]) { ell(ctx, bx, by, r + (this.t * 40) % 12, (r + (this.t * 40) % 12) * 0.3); ctx.stroke(); } }
      if (B.nib > 0) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ell(ctx, bx, this.wy, 14, 4); ctx.stroke(); }
    }
    for (const f of this.fx) { ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillStyle = f.c; ell(ctx, f.x, f.y, f.r, f.r); ctx.fill(); ctx.globalAlpha = 1; }
    if (this.phase === 'reel') this.drawMeter(ctx, w);
    if (this.phase !== 'reel') text(ctx, `${sp.icon} ${sp.name}`, w * 0.62, 90, { size: Math.min(24, w / 32), color: '#fff', stroke: OUT });
  }
  drawMeter(ctx, w) {
    const R = this.reel, mw = Math.min(360, w * 0.5), x = w / 2 - mw / 2, y = 108;
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, x - 10, y - 8, mw + 20, 64, 14); ctx.fill(); ctx.stroke();
    // reel-in progress
    ctx.fillStyle = '#DDE7EE'; rr(ctx, x, y, mw, 16, 8); ctx.fill();
    ctx.fillStyle = '#5BC0FF'; rr(ctx, x, y, Math.max(16, mw * R.prog), 16, 8); ctx.fill();
    text(ctx, '🐟', x + mw * R.prog, y + 8, { size: 16, stroke: null }); text(ctx, '🪣', x + mw + 2, y + 8, { size: 16, stroke: null });
    // tension
    const ty = y + 28, col = R.tension > 0.75 ? '#E8584F' : R.tension > 0.5 ? '#FFB020' : '#7FD17A';
    ctx.fillStyle = '#DDE7EE'; rr(ctx, x, ty, mw, 16, 8); ctx.fill();
    ctx.fillStyle = col; rr(ctx, x, ty, Math.max(16, mw * R.tension), 16, 8); ctx.fill();
    if (this.mode !== 'little') { ctx.strokeStyle = '#E8584F'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + mw - 2, ty - 2); ctx.lineTo(x + mw - 2, ty + 18); ctx.stroke(); }
    text(ctx, R.tension > 0.75 ? 'Let go!' : 'Line', x + 28, ty + 8, { size: 12, color: '#4A3B2A', stroke: null });
  }
  drawTank(ctx) {
    const { w, h } = this.game.view, T = this.tank();
    ctx.fillStyle = '#F5E6CC'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#E2CDA8'; for (let x = 0; x < w; x += 60) ctx.fillRect(x, 0, 30, h);
    ctx.fillStyle = '#8B5A2B'; rr(ctx, T.x - 10, T.y + T.h - 4, T.w + 20, 40, 6); ctx.fill();
    const g = ctx.createLinearGradient(0, T.y, 0, T.y + T.h); g.addColorStop(0, '#9FDCF5'); g.addColorStop(1, '#3E8EC9');
    ctx.fillStyle = g; ctx.strokeStyle = OUT; ctx.lineWidth = 5; rr(ctx, T.x, T.y, T.w, T.h, 14); ctx.fill();
    ctx.save(); rr(ctx, T.x, T.y, T.w, T.h, 14); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); const x = T.x + ((this.t * 20 + i * 200) % (T.w + 200)) - 100; ctx.moveTo(x, T.y); ctx.lineTo(x + 40, T.y); ctx.lineTo(x - 60, T.y + T.h); ctx.lineTo(x - 100, T.y + T.h); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#F2DCA6'; ctx.beginPath(); ctx.moveTo(T.x, T.y + T.h); for (let x = T.x; x <= T.x + T.w; x += 30) ctx.lineTo(x, T.y + T.h - 26 - Math.sin(x * 0.02) * 6); ctx.lineTo(T.x + T.w, T.y + T.h); ctx.closePath(); ctx.fill();
    const slots = [0.12, 0.88, 0.32, 0.7, 0.5, 0.22], ds = Math.min(1.2, T.h / 300);
    this.s.decor.forEach((id, i) => drawDecor(ctx, id, T.x + T.w * slots[i % slots.length], T.y + T.h - 22, ds, this.t + i));
    if (!this.s.decor.length) drawDecor(ctx, 'plant', T.x + T.w * 0.12, T.y + T.h - 22, ds * 0.8, this.t);
    for (const f of this.food) { ctx.fillStyle = '#C97A3B'; ell(ctx, f.x, f.y, 3, 2); ctx.fill(); }
    for (const sw of this.swim) {
      drawFish(ctx, sw.f, sw.x, sw.y, this.sizeScale(sw.t), this.t + sw.p, sw.dir);
      if (sw.love > 0) heart(ctx, sw.x, sw.y - 30 - (1 - sw.love) * 20, 8, '#FF6FA8');
    }
    // bubbles
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { const k = (this.t * 0.2 + i / 8) % 1; ell(ctx, T.x + T.w * (0.1 + (i * 0.37) % 0.8), T.y + T.h - k * T.h, 3, 3); ctx.stroke(); }
    if (!this.swim.length) text(ctx, '🎣 Catch fish to fill your tank!', w / 2, T.y + T.h / 2, { size: 22, color: '#fff', stroke: OUT });
    ctx.restore();
    ctx.strokeStyle = OUT; ctx.lineWidth = 5; rr(ctx, T.x, T.y, T.w, T.h, 14); ctx.stroke();
  }
}
