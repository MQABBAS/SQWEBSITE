// 🛫 Fly!: take off in the plane you built in the Hangar and fly to 6 places. Hold to climb,
// let go to glide, fly through rings, grab bananas and stars, dodge birds and kites, then
// land gently on the runway. Each place you reach opens for flights at the Terminal.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, cloud, banana } from '../../core/Renderer.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import * as F from './Fly.js';
import * as P from './Plane.js';
import { drawPlane } from './PlaneArt.js';
import { airportSave } from './AirportScene.js';
import { World } from '../../hub/World.js';
import { resultsOffers } from '../../ui/AdOffers.js';
// the arrivals hall of each walkable city
const CITY_ROOMS = { lahore: 'lhe' };

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);
const THEME = {
  banana: { sky: ['#7FCBFF', '#DFF4FF'], ground: '#7FD17A', dirt: '#5DBB63', far: '#4FB3E8' },
  sunny: { sky: ['#FFB86B', '#FFF0C2'], ground: '#9BE36B', dirt: '#6CC04A', far: '#FF9A62' },
  lahore: { sky: ['#FF9A62', '#FFE3A3'], ground: '#E8C27A', dirt: '#C99A55', far: '#B0603A' },
  snow: { sky: ['#9FD3FF', '#F2FAFF'], ground: '#F4F8FF', dirt: '#C9D7E8', far: '#B9CCE3' },
  jungle: { sky: ['#6CC9B6', '#D8F7E8'], ground: '#3DBB5C', dirt: '#2E8B3A', far: '#2E8B5A' },
  moon: { sky: ['#0E1433', '#2B2F5A'], ground: '#C9C6BD', dirt: '#9E9B92', far: '#6E6B88' },
};

export class FlyScene {
  constructor(game, data = {}) { this.game = game; this.data = data; this.t = 0; this.state = 'map'; this.fx = []; this.trail = []; this.input = { up: false, boost: false }; }
  get a() { return airportSave(); }
  get fly() { return this.a.fly; }
  plane() { return P.activePlane(this.a.hangar) || P.newPlane(); }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('fly');
    const c = this.game.canvas;
    this.onDown = e => { if (this.state === 'fly' && !this.blocked()) { this.input.up = true; c.setPointerCapture?.(e.pointerId); } };
    this.onUp = () => { this.input.up = false; };
    c.addEventListener('pointerdown', this.onDown); c.addEventListener('pointerup', this.onUp); c.addEventListener('pointercancel', this.onUp);
    this.onKey = e => {
      if (e.target?.tagName === 'INPUT') return;
      const down = e.type === 'keydown';
      if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { this.input.up = down; e.preventDefault(); }
      if (['b', 'B', 'Shift', 'ArrowRight'].includes(e.key)) this.input.boost = down;
      if (down && e.key === 'Escape' && this.state === 'fly') this.pause();
    };
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKey);
    if (this.data.route && F.routeById(this.data.route)) this.start(this.data.route);
    else this.map();
  }
  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); c.removeEventListener('pointerup', this.onUp); c.removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onKey);
    this.hudNode?.remove(); UI.clear();
  }
  back() {
    Audio.sfx('boop');
    if (this.data.from === 'airport') return this.game.go('airport', { from: 'hub', atGate: true });
    this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 3 });
  }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  panel(html, cls = '') {
    const node = el(`<div class="screen overlay"><div class="panel ${cls}">${html}</div></div>`);
    UI.overlay(node); return node;
  }

  // ================= 🗺️ the route map =================
  map() {
    this.state = 'map'; this.hudNode?.remove(); this.hudNode = null; UI.clear();
    const v = this.fly, pl = this.plane(), s = P.stats(pl), hasPlane = !!P.activePlane(this.a.hangar);
    const cards = F.ROUTES.map(R => {
      const o = F.isOpen(R.id, v, pl), st = v.stars[R.id] || 0;
      const lock = o.why === 'stars' ? `🔒 ${o.need} ⭐` : o.why === 'engine' ? '🔒 needs a 🚀 rocket engine' : '';
      return `<button class="fl-card ${o.ok ? '' : 'locked'} ${v.postcards.includes(R.id) ? 'been' : ''}" data-r="${R.id}" style="--th:${THEME[R.theme].sky[0]};--th2:${THEME[R.theme].far}">
        <span class="fl-ic">${R.icon}</span><b>${esc(R.name)}</b>
        <small>${o.ok ? '⭐'.repeat(st) + '☆'.repeat(3 - st) : lock}</small>${v.postcards.includes(R.id) ? '<i>📮</i>' : ''}</button>`;
    }).join('');
    const node = this.panel(`<button class="close-x" aria-label="Back">✕</button>
      <h2>🛫 Where shall we fly?</h2>
      <p class="center muted">You have ⭐ ${F.totalStars(v)} flying stars. Reach a place to open it at the 🛄 Terminal!</p>
      <div class="fl-cards">${cards}</div>
      <div class="fl-me"><canvas class="fl-pv"></canvas><div><b>${esc(pl.name)}</b>${hasPlane ? '' : '<small>A starter plane. Build your own!</small>'}
      <div class="fl-bars">${[['speed', '⚡'], ['lift', '🪽'], ['turn', '🔄'], ['boost', '🚀']].map(([k, i]) => `<span>${i}<i><u style="width:${s[k] * 20}%"></u></i></span>`).join('')}</div></div>
      <button class="btn small" data-a="hangar">🛠️ Hangar</button></div>`, 'has-close fl-map');
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('close-x')) { UI.close(node); return this.back(); }
      if (b.dataset.a === 'hangar') { UI.close(node); Audio.sfx('clank'); return this.game.go('hangar', { from: 'hub' }); }
      const id = b.dataset.r; if (!id) return;
      const o = F.isOpen(id, v, pl);
      if (!o.ok) { Audio.sfx('oops'); return toast(o.why === 'engine' ? '🚀 The Moon is too far for wings! Fit a Rocket engine in the 🛠️ Hangar (needs a full 📘 passport).' : `🔒 Earn ${o.need} ⭐ flying stars to open ${F.routeById(id).name}.`); }
      UI.close(node); this.start(id);
    });
    requestAnimationFrame(() => {
      const cv = node.querySelector('.fl-pv'); if (!cv?.clientWidth) return;
      const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d;
      const x = cv.getContext('2d'); x.scale(d, d); drawPlane(x, w / 2, h / 2 + 2, Math.min(w / 300, h / 140), { plane: pl, live: true });
    });
  }

  // ================= ✈️ flying =================
  start(id) {
    UI.clear();
    const mode = AgeMode.id, pl = this.plane();
    this.routeId = id; this.myPlane = pl;
    this.route = F.buildRoute(id, mode, (Date.now() / 1000) | 0);
    this.f = F.makeFlight(P.flightSpec(pl), this.route, mode);
    this.state = 'fly'; this.fx = []; this.trail = []; this.input.up = false; this.input.boost = false; this.cam = 0; this.landT = 0;
    this.buildHud();
    this.tip(mode === 'little' ? '✈️ Here we go! Hold to climb, let go to glide down.' : '⬆️ Hold anywhere (or Space) to take off and climb. Let go to glide down.');
    Audio.sfx('whoosh');
  }
  buildHud() {
    this.hudNode?.remove();
    const little = this.f.hearts === Infinity, R = this.route.R;
    this.hudNode = el(`<div class="gd-hud fl-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="pause" aria-label="Pause">⏸</button>
        <span class="gd-pill">${R.icon} ${esc(R.name)}</span>
        ${little ? '' : '<span class="gd-pill fl-hearts"></span>'}
        <span class="gd-pill">🍌 <b class="fl-ban">0</b></span>
        <span class="gd-pill">⭕ <b class="fl-ring">0</b>/${this.route.rings.length}</span>
        <span class="fl-prog"><i></i><em>${R.icon}</em></span>
      </div>
      <div class="gd-hint fl-tip" hidden></div>
      <button class="fl-boost" data-a="boost" aria-label="Boost">🚀<i></i></button>
      ${this.cityWalk() ? `<button class="btn small fl-skip" data-a="skip">🚶 Skip to ${esc(R.name)}</button>` : ''}
    </div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    const $ = s => this.hudNode.querySelector(s);
    this.$ = { hearts: $('.fl-hearts'), ban: $('.fl-ban'), ring: $('.fl-ring'), prog: $('.fl-prog i'), tip: $('.fl-tip'), boost: $('.fl-boost'), meter: $('.fl-boost i') };
    this.hudNode.querySelector('[data-a=pause]').addEventListener('click', () => this.pause());
    this.hudNode.querySelector('[data-a=skip]')?.addEventListener('click', () => this.walkIn());
    const bst = this.$.boost;
    bst.addEventListener('pointerdown', e => { e.preventDefault(); this.input.boost = true; bst.setPointerCapture?.(e.pointerId); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) bst.addEventListener(ev, () => { this.input.boost = false; });
    this.refresh();
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  refresh() {
    const f = this.f; if (!this.$ || !f) return;
    if (this.$.hearts) this.$.hearts.textContent = '❤️'.repeat(Math.max(0, f.hearts)) + '🤍'.repeat(Math.max(0, 3 - f.hearts));
    this.$.ban.textContent = f.bananas; this.$.ring.textContent = f.rings;
    this.$.prog.style.width = `${Math.min(100, (f.x / this.route.end) * 100)}%`;
    this.$.meter.style.height = `${f.boost * 100}%`;
    this.$.boost.classList.toggle('on', f.boosting);
  }
  tip(msg, secs = 3.5) {
    if (!this.$) return;
    this.$.tip.textContent = msg; this.$.tip.hidden = false;
    clearTimeout(this.tipT); this.tipT = setTimeout(() => { if (this.$) this.$.tip.hidden = true; }, FAST ? 500 : secs * 1000);
  }
  // 🇵🇰 you hold a ticket for this city: you can always land and walk in (even after a crash)
  cityWalk() { return World.trip()?.dest === this.routeId && this.routeId in CITY_ROOMS; }
  walkIn() { Audio.sfx('click'); this.state = 'done'; this.game.go('interior', { room: CITY_ROOMS[this.routeId] }); }
  pause() {
    if (this.state !== 'fly') return;
    this.state = 'paused'; this.input.up = false; Audio.sfx('boop');
    const node = this.panel(`<h2>⏸ Paused</h2><div class="row"><button class="btn green big" data-a="go">▶ Keep flying</button></div>
      <div class="row"><button class="btn ghost" data-a="again">🔄 Start again</button><button class="btn ghost" data-a="map">🗺️ Map</button></div>`, 'center');
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      UI.close(node);
      if (a === 'go') this.state = 'fly';
      if (a === 'again') this.start(this.routeId);
      if (a === 'map') this.map();
    });
  }

  handle(ev) {
    const f = this.f;
    switch (ev.e) {
      case 'ring':
        Audio.sfx(ev.gold ? 'twinkle' : 'chime'); Platform.haptic('light');
        this.pop(ev.x, ev.y, ev.gold && ev.chain > 1 ? `🔥 x${ev.chain}` : '+10', ev.gold ? '#FFD84D' : '#fff'); break;
      case 'banana': Audio.sfx('coin'); this.pop(ev.x, ev.y, '🍌', '#fff', 18); break;
      case 'star': Audio.sfx('magic'); Platform.haptic('medium'); this.pop(ev.x, ev.y, '⭐ Star coin!', '#FFD84D'); break;
      case 'bump':
        Audio.sfx('boing'); Platform.haptic('heavy');
        this.tip(ev.why === 'ground' ? '⬆️ Too low! Hold to climb.' : f.hearts === Infinity ? '😵 Bonk! Fly around them!' : `😵 Bonk! ${f.hearts} ❤️ left`, 2);
        break;
      case 'goaround': Audio.sfx('whoosh'); this.tip('🔄 Missed the runway! Go around and come down gently.'); break;
      case 'land': Audio.sfx(ev.grade === 3 ? 'fanfare' : 'thunk'); Platform.haptic(ev.grade === 3 ? 'success' : 'medium'); this.tip(`🛬 ${F.LANDING_WORDS[ev.grade]} ${'⭐'.repeat(ev.grade)}`); break;
      case 'stop': this.finish(); break;
      case 'out': this.crashed(); break;
    }
  }
  pop(x, y, s, c = '#fff', size = 22) { this.fx.push({ x, y, s, c, size, t: 0 }); }

  finish() {
    this.state = 'done'; this.input.up = false;
    const f = this.f, id = this.routeId, R = F.routeById(id), v = this.fly;
    const stars = F.routeStars(f), sc = F.score(f), first = !v.postcards.includes(id), before = v.stars[id] || 0;
    v.stars[id] = Math.max(before, stars); v.best[id] = Math.max(v.best[id] || 0, sc);
    let coins = f.bananas;
    if (first) { v.postcards.push(id); coins += F.FIRST_VISIT_COINS; }
    Economy.add(coins); Save.write();
    if (AgeMode.id === 'pro') Platform.gameCenter.submitScore('cab.fly.best', Object.values(v.best).reduce((a, b) => a + b, 0));
    setTimeout(() => !this.exited && this.arrival({ f, R, stars, first, coins, sc, newStars: Math.max(0, stars - before) }), FAST ? 50 : 900);
  }
  arrival({ f, R, stars, first, coins, newStars }) {
    this.hudNode?.classList.remove('in');
    Audio.sfx('fanfare');
    const next = F.ROUTES[F.ROUTES.indexOf(R) + 1], nextOpen = next && F.isOpen(next.id, this.fly, this.plane()).ok;
    // 🇵🇰 you hold a ticket for this city: walk out of the plane into it
    const walkIn = World.trip()?.dest === R.id && R.id in CITY_ROOMS;
    const node = this.panel(`<h2>🛬 Welcome to ${R.icon} ${esc(R.name)}!</h2>
      <canvas class="fl-postcard"></canvas>
      <div class="fl-stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}">⭐</span>`).join('')}</div>
      <div class="fl-res">
        <span>⭕ ${f.rings}/${f.route.rings.length} rings</span><span>🍌 ${f.bananas}</span><span>⭐ ${f.stars}/3 star coins</span>
        <span>🛬 ${F.LANDING_WORDS[f.landing]}</span>${f.hearts === Infinity ? '' : `<span>${f.lost ? `😵 ${f.lost} bump${f.lost > 1 ? 's' : ''}` : '❤️ No bumps!'}</span>`}
      </div>
      <p class="center"><b>+🪙 ${coins}</b>${first ? ` · 📮 New postcard!${['banana', 'sunny'].includes(R.id) ? '' : ` ${esc(R.name)} is now open at the 🛄 Terminal.`}` : ''}${newStars ? ` · +${newStars} ⭐` : ''}</p>
      <p class="center muted fl-why">${stars < 3 ? (f.rings / f.route.rings.length < 0.8 ? 'Tip: fly through more rings for a star!' : 'Tip: no bumps and a gentle landing for a star!') : 'Perfect flight! 🏆'}</p>
      <div class="row">
        <button class="btn ghost" data-a="again">🔄 Fly again</button>
        ${this.data.from === 'airport' ? '<button class="btn ghost" data-a="sky">🛄 Back to Sky Port</button>' : '<button class="btn ghost" data-a="map">🗺️ Map</button>'}
        ${walkIn ? `<button class="btn big green" data-a="walk">🚶 Walk into ${esc(R.name)}</button>` : nextOpen ? `<button class="btn green" data-a="next">${next.icon} Next: ${esc(next.name)}</button>` : ''}
      </div>`, 'center fl-done');
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      UI.close(node);
      if (a === 'again') this.start(this.routeId);
      if (a === 'next') this.start(next.id);
      if (a === 'map') this.map();
      if (a === 'sky') this.game.go('airport', { from: 'hub', atGate: true });
      if (a === 'walk') this.game.go('interior', { room: CITY_ROOMS[R.id] });
    });
    resultsOffers(node, { coins });
    requestAnimationFrame(() => {
      const cv = node.querySelector('.fl-postcard'); if (!cv?.clientWidth) return;
      const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d;
      postcard(cv.getContext('2d'), w, h, R, d, this.myPlane);
    });
  }
  crashed() {
    this.state = 'done'; this.input.up = false;
    setTimeout(() => {
      if (this.exited) return;
      Audio.sfx('oops');
      const node = this.panel(`<h2>😵 Out of hearts!</h2><p class="center">Your plane needs a rest. Dodge the ${this.route.R.obs.map(o => ({ gull: '🐦', pigeon: '🕊️', parrot: '🦜', balloon: '🎈', kite: '🪁', storm: '⛈️', asteroid: '☄️', minaret: '🕌' }[o])).join(' ')} and try again!</p>
        <div class="row"><button class="btn green big" data-a="again">🔄 Try again</button><button class="btn ghost" data-a="map">🗺️ Map</button></div>
        ${this.cityWalk() ? `<div class="row"><button class="btn big gold" data-a="walk">🚶 Land and walk into ${esc(this.route.R.name)}</button></div>` : ''}`, 'center');
      node.addEventListener('click', e => {
        const a = e.target.closest('button')?.dataset.a; if (!a) return;
        UI.close(node); if (a === 'walk') return this.walkIn(); if (a === 'again') this.start(this.routeId); else this.map();
      });
    }, FAST ? 50 : 800);
  }

  // ================= loop =================
  update(dt) {
    this.t += dt;
    for (const p of this.fx) { p.t += dt; p.y -= 40 * dt; }
    this.fx = this.fx.filter(p => p.t < 1.1);
    const f = this.f;
    if (!f || (this.state !== 'fly' && this.state !== 'done')) return;
    if (this.state === 'fly') {
      const inp = this.auto ? F.autopilot(f) : this.input;
      let left = Math.min(dt, 0.1);
      while (left > 0) { const h = Math.min(left, 1 / 60); F.stepFlight(f, inp, h); left -= h; }
      for (const ev of f.events.splice(0)) this.handle(ev);
      if (Math.random() < 0.6) this.trail.push({ x: f.x - 30 * Math.cos(f.ang), y: f.y - 30 * Math.sin(f.ang) + 6, t: 0, b: f.boosting });
      this.refresh();
    }
    for (const p of this.trail) p.t += dt;
    this.trail = this.trail.filter(p => p.t < 0.9);
    const W = this.game.view.w;
    this.cam = Math.max(0, Math.min(this.route.end - W, f.x - W * 0.3));
  }

  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h, t = this.t;
    if (!this.f || this.state === 'map') return drawSky(ctx, W, H, 'banana', t * 30, t);
    const f = this.f, R = this.route, th = R.R.theme, cam = this.cam;
    drawSky(ctx, W, H, th, cam, t);
    // ground
    const T = THEME[th];
    ctx.fillStyle = T.ground; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = Math.floor(cam / R.step) * R.step - R.step; x < cam + W + R.step; x += R.step / 2) ctx.lineTo(x - cam, R.groundAt(x));
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = T.dirt; ctx.fillRect(0, F.GROUND + 18, W, H);
    if (th === 'snow') { ctx.fillStyle = '#fff'; for (let x = Math.floor(cam / R.step) * R.step; x < cam + W + R.step; x += R.step) { const gy = R.groundAt(x); if (gy < F.GROUND - 120) { ctx.beginPath(); ctx.moveTo(x - cam - 40, gy + 28); ctx.lineTo(x - cam, gy - 2); ctx.lineTo(x - cam + 40, gy + 28); ctx.fill(); } } }
    // start strip + runway
    for (const [x0, x1, lab] of [[40, 900, ''], [R.runway.x0, R.runway.x1, R.R.icon]]) {
      if (x1 < cam || x0 > cam + W) continue;
      ctx.fillStyle = '#5F6B7A'; ctx.fillRect(x0 - cam, F.GROUND - 4, x1 - x0, 14); ctx.strokeRect(x0 - cam, F.GROUND - 4, x1 - x0, 14);
      ctx.fillStyle = '#fff'; for (let x = x0 + 20; x < x1 - 40; x += 90) ctx.fillRect(x - cam, F.GROUND + 1, 46, 4);
      if (lab) {
        ctx.fillStyle = '#FFD84D'; for (let i = 0; i < 6; i++) ctx.fillRect(x0 - cam + 10, F.GROUND - 2 + i * 0, 4, 10);
        text(ctx, `${lab} Land here!`, x0 - cam + 120, F.GROUND - 40, { size: 20 });
        // a little welcome tower
        ctx.fillStyle = '#E9EEF5'; ctx.fillRect(x1 - cam - 120, F.GROUND - 110, 20, 106); ctx.strokeRect(x1 - cam - 120, F.GROUND - 110, 20, 106);
        ctx.fillStyle = '#5BC0FF'; rr(ctx, x1 - cam - 136, F.GROUND - 132, 52, 26, 6); ctx.fill(); ctx.stroke();
      }
    }
    // landing guide: dotted glide slope
    if (f.x > R.flatFrom - 300 && f.state === 'flying') {
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.setLineDash([8, 10]); ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(R.runway.x0 - 900 - cam, F.GROUND - 16 - 900 * 0.12); ctx.lineTo(R.runway.x0 + 200 - cam, F.GROUND - 16); ctx.stroke(); ctx.setLineDash([]);
    }
    // rings (back halves), bananas, stars, obstacles
    const vis = o => o.x > cam - 80 && o.x < cam + W + 80;
    for (const r of R.rings) if (vis(r) && !r.got) ringHalf(ctx, r.x - cam, r.y, r.r, r.gold, -1, t);
    for (const b of R.bananas) if (vis(b) && !b.got) banana(ctx, b.x - cam, b.y + Math.sin(t * 3 + b.x) * 3, 1, Math.sin(t * 2 + b.x) * 0.3);
    for (const s of R.stars) if (vis(s) && !s.got) star(ctx, s.x - cam, s.y + Math.sin(t * 4) * 4, 15 + Math.sin(t * 6) * 2, '#FFD84D');
    for (const o of R.obstacles) if (vis(o)) drawObstacle(ctx, o, o.x - cam, F.obstacleY(o, f.t), t);
    // trail
    for (const p of this.trail) { ctx.fillStyle = p.b ? `rgba(255,180,80,${0.7 - p.t * 0.7})` : `rgba(255,255,255,${0.6 - p.t * 0.6})`; ell(ctx, p.x - cam, p.y, 6 + p.t * 10, 6 + p.t * 10); ctx.fill(); }
    // the plane (blinks while hurt)
    const s = Save.data;
    if (!(f.hurt > 0 && Math.sin(t * 30) > 0.3)) drawPlane(ctx, f.x - cam, f.y - 4, 0.42, { plane: this.myPlane, tilt: f.ang, t, lights: true, hero: s.hero ? { ...s.hero, cos: s.cosmetics.equipped } : null });
    // ring front halves
    for (const r of R.rings) if (vis(r) && !r.got) ringHalf(ctx, r.x - cam, r.y, r.r, r.gold, 1, t);
    for (const p of this.fx) { ctx.globalAlpha = Math.max(0, 1 - p.t); text(ctx, p.s, p.x - cam, p.y - 20, { size: p.size, color: p.c }); }
    ctx.globalAlpha = 1;
    if (th === 'snow' || th === 'jungle') weather(ctx, W, H, t, th);
  }
}

// ---------- drawing helpers ----------
function ringHalf(ctx, x, y, r, gold, side, t) {
  ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = OUT;
  const a0 = side < 0 ? Math.PI / 2 : -Math.PI / 2, a1 = a0 + Math.PI;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.32, r, 0, a0, a1); ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = gold ? (Math.sin(t * 8) > 0 ? '#FFD84D' : '#FFF3B0') : '#FF6B9D';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.32, r, 0, a0, a1); ctx.stroke(); ctx.restore();
}
function drawObstacle(ctx, o, x, y, t) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  switch (o.type) {
    case 'minaret': {
      ctx.fillStyle = '#F2E3C6'; ctx.fillRect(x - o.w / 2, o.y, o.w, o.h); ctx.strokeRect(x - o.w / 2, o.y, o.w, o.h);
      ctx.fillStyle = '#E8C27A'; rr(ctx, x - o.w / 2 - 6, o.y + 30, o.w + 12, 8, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7CC8A3'; ctx.beginPath(); ctx.arc(x, o.y, o.w / 2 + 2, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, o.y - o.w / 2 - 2); ctx.lineTo(x, o.y - o.w / 2 - 16); ctx.stroke(); return;
    }
    case 'kite': {
      ctx.strokeStyle = 'rgba(74,59,42,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + o.r); ctx.quadraticCurveTo(x + 40, y + 160, x + 10, 540); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.fillStyle = ['#FF6B5E', '#5BC0FF', '#B79CFF'][Math.floor(o.x) % 3];
      ctx.beginPath(); ctx.moveTo(x, y - o.r); ctx.lineTo(x + o.r * 0.8, y); ctx.lineTo(x, y + o.r); ctx.lineTo(x - o.r * 0.8, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - o.r); ctx.lineTo(x, y + o.r); ctx.moveTo(x - o.r * 0.8, y); ctx.lineTo(x + o.r * 0.8, y); ctx.lineWidth = 1.5; ctx.stroke(); return;
    }
    case 'storm': {
      ctx.fillStyle = '#6E7891'; for (const [dx, dy, r] of [[-22, 6, 22], [0, -8, 28], [24, 4, 22]]) { ell(ctx, x + dx, y + dy, r, r * 0.85); ctx.fill(); }
      if (Math.sin(t * 5 + o.x) > 0.6) text(ctx, '⚡', x, y + 30, { size: 26, stroke: null });
      ctx.fillStyle = 'rgba(120,170,255,.6)'; for (let i = 0; i < 5; i++) ctx.fillRect(x - 24 + i * 12, y + 24 + ((t * 120 + i * 17) % 40), 2, 8); return;
    }
    case 'asteroid': {
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.8 + o.ph);
      ctx.fillStyle = '#8A8494'; ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, rr2 = o.r * (0.82 + ((i * 37) % 5) * 0.05); ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6E6878'; ell(ctx, -6, -4, 6, 5); ctx.fill(); ell(ctx, 8, 7, 4, 3); ctx.fill(); ctx.restore(); return;
    }
    default: {
      const e = { gull: '🐦', pigeon: '🕊️', parrot: '🦜', balloon: '🎈' }[o.type] || '🐦';
      ctx.save(); ctx.translate(x, y); if (o.type !== 'balloon') ctx.scale(-1, 1);
      text(ctx, e, 0, 0, { size: o.r * 2, stroke: null });
      if (o.type === 'balloon') { ctx.strokeStyle = 'rgba(74,59,42,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, o.r); ctx.lineTo(Math.sin(t * 2) * 4, o.r + 30); ctx.stroke(); }
      ctx.restore();
    }
  }
}
function drawSky(ctx, W, H, th, cam, t) {
  const T = THEME[th];
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const far = cam * 0.15, mid = cam * 0.35;
  ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  switch (th) {
    case 'moon': {
      ctx.fillStyle = '#fff'; for (let i = 0; i < 80; i++) { const x = ((Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * W * 1.3 - far % (W * 1.3) + W * 1.3) % (W * 1.3), y = ((Math.sin(i * 78.233) * 12345.678 % 1 + 1) % 1) * H * 0.7; ell(ctx, x, y, i % 7 ? 1.2 : 2.2, i % 7 ? 1.2 : 2.2); ctx.fill(); }
      const ex = W * 0.8 - far * 0.2; ctx.fillStyle = '#4FB3E8'; ell(ctx, ex, 110, 46, 46); ctx.fill(); ctx.fillStyle = '#7FD17A'; ell(ctx, ex - 12, 100, 16, 12); ctx.fill(); ell(ctx, ex + 16, 124, 12, 9); ctx.fill(); break;
    }
    case 'snow':
      ctx.fillStyle = T.far; for (let i = -1; i < W / 260 + 2; i++) { const x = i * 260 - (far % 260); ctx.beginPath(); ctx.moveTo(x - 160, 420); ctx.lineTo(x, 190 + (i % 2) * 50); ctx.lineTo(x + 160, 420); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 40, 190 + (i % 2) * 50 + 60); ctx.lineTo(x, 190 + (i % 2) * 50); ctx.lineTo(x + 40, 190 + (i % 2) * 50 + 60); ctx.fill(); ctx.fillStyle = T.far; }
      break;
    case 'lahore': {
      ctx.fillStyle = '#FFE3A3'; ell(ctx, W * 0.75, 150, 50, 50); ctx.fill();
      ctx.fillStyle = T.far;
      for (let i = -1; i < W / 300 + 2; i++) {
        const x = i * 300 - (far % 300);
        ctx.fillRect(x - 90, 360, 180, 80); ctx.beginPath(); ctx.arc(x, 360, 50, Math.PI, 0); ctx.fill();
        for (const dx of [-80, 80]) { ctx.fillRect(x + dx - 7, 270, 14, 100); ctx.beginPath(); ctx.arc(x + dx, 270, 9, Math.PI, 0); ctx.fill(); }
      }
      break;
    }
    case 'jungle':
      ctx.fillStyle = T.far;
      for (let i = -1; i < W / 160 + 2; i++) { const x = i * 160 - (mid % 160); ell(ctx, x, 380, 90, 70); ctx.fill(); }
      ctx.fillStyle = 'rgba(200,240,255,.8)'; for (let i = -1; i < W / 700 + 2; i++) { const x = i * 700 - (far % 700) + 200; ctx.fillRect(x, 250, 30, 200); }
      break;
    case 'sunny':
      ctx.lineWidth = 12; ['#FF6B5E', '#FFB347', '#FFD84D', '#7CE8A3', '#5BC0FF'].forEach((c, i) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(W * 0.6 - far * 0.3, 470, 300 - i * 12, Math.PI, 0); ctx.stroke(); });
      ctx.globalAlpha = 1; ctx.lineWidth = 2; ctx.strokeStyle = OUT;
      break;
    default:
      ctx.fillStyle = T.far; ctx.fillRect(0, 400, W, 80);
      for (let i = -1; i < W / 500 + 2; i++) { const x = i * 500 - (far % 500); ctx.fillStyle = '#8ED66B'; ell(ctx, x + 200, 405, 70, 18); ctx.fill(); text(ctx, '🌴', x + 200, 380, { size: 30, stroke: null }); }
  }
  if (th !== 'moon') for (let i = 0; i < 6; i++) cloud(ctx, ((i * 260 - mid - t * 10) % (W + 300) + W + 300) % (W + 300) - 150, 70 + (i % 3) * 60, 0.8 + (i % 2) * 0.3, th === 'snow' ? 0.9 : 0.85);
}
function weather(ctx, W, H, t, th) {
  ctx.fillStyle = th === 'snow' ? 'rgba(255,255,255,.85)' : 'rgba(160,200,255,.45)';
  for (let i = 0; i < 50; i++) {
    const x = ((i * 97 + t * (th === 'snow' ? 30 : -60)) % W + W) % W, y = ((i * 61 + t * (th === 'snow' ? 60 : 380)) % H + H) % H;
    if (th === 'snow') { ell(ctx, x, y, 2.4, 2.4); ctx.fill(); } else ctx.fillRect(x, y, 2, 10);
  }
}
// a postcard of the place you reached
export function postcard(ctx, w, h, R, dpr = 1, plane = null) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const k = h / 540; ctx.save(); ctx.scale(k, k);
  const W = w / k; drawSky(ctx, W, 540, R.theme, 0, 2);
  ctx.fillStyle = THEME[R.theme].ground; ctx.fillRect(0, 440, W, 100);
  if (plane) drawPlane(ctx, W * 0.65, 200, 1.1, { plane, tilt: -0.15, t: 1 });
  ctx.restore();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, w - 10, h - 10);
  text(ctx, `Greetings from ${R.name}! ${R.icon}`, w / 2, h - 22, { size: Math.max(14, h * 0.1), color: '#fff' });
}
