// ✈️ Sky Port Terminal: a big toy airport to explore. Check in, scan bags at security, shop,
// serve in the café, take a passport photo, find your bag, wave at the planes outside, chat
// with travellers, then board a real flight to another island. Every job earns a 📘 stamp.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, cloud } from '../../core/Renderer.js';
import { drawCharacter, DEFAULT_CAT, DEFAULT_CHICKEN } from '../../entities/Character.js';
import { drawPet } from '../../entities/Critters.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { previewCanvas } from '../../ui/Preview.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import * as A from './Airport.js';
import * as T from '../../world/Travel.js';
import { World } from '../../hub/World.js';
import * as P from './Plane.js';
import { drawPlane } from './PlaneArt.js';

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);
const FLOOR = A.FLOOR, WIN_TOP = 92, WIN_BOT = 300;
const LIVERY = ['#FFD84D', '#3E8EF7', '#FF8FB1', '#3DBB5C', '#B07CFF', '#FF8A3D'];

export function airportSave() { return A.fix(Save.data.games.airport ||= A.newAirport()); }

export { drawPlane };
const myPlane = () => P.activePlane(airportSave().hangar);

export class AirportScene {
  constructor(game, data = {}) {
    this.game = game; this.data = data; this.t = 0;
    this.hero = { x: 260, tx: null, facing: 1, then: null };
    this.cam = 0; this.fx = []; this.bubbles = []; this.bagRide = null;
    this.phase = 'walk';
  }
  get a() { return airportSave(); }
  get mode() { return AgeMode.id; }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('airport');
    const a = this.a; Save.write();
    const c = this.game.canvas;
    this.onDown = e => this.tap(e);
    c.addEventListener('pointerdown', this.onDown);
    this.keys = {};
    this.onKey = e => {
      if (e.target?.tagName === 'INPUT') return;
      if (e.type === 'keydown') {
        if (e.key === 'Escape') { if (!document.querySelector('#screens .overlay:not(.closing)')) this.back(); }
        else if (e.key === 'Enter' || e.key === ' ') { const s = this.near(); if (s && !this.blocked()) this.use(s); }
      }
      this.keys[e.key] = e.type === 'keydown';
    };
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKey);
    // travellers walking about
    const rnd = mulberry(7);
    this.npcs = Array.from({ length: 9 }, (_, i) => {
      const base = i % 2 ? DEFAULT_CHICKEN : DEFAULT_CAT, c1 = LIVERY[i % LIVERY.length];
      return { x: 400 + i * 330 + rnd() * 120, dir: rnd() < 0.5 ? -1 : 1, speed: 40 + rnd() * 30, wait: rnd() * 3, bag: A.BAG_COLORS[i % A.BAG_COLORS.length].c, line: i % A.CHATS.length,
        hero: { ...base, colors: { ...base.colors, main: i % 2 ? '#fff' : c1, second: i % 2 ? c1 : base.colors.second } }, scale: 0.62 + (i % 3) * 0.06 };
    });
    // planes outside the big windows (x in the outside world, which scrolls at half speed)
    this.planes = [
      { x: 300, y: 262, vx: 0, state: 'parked', color: LIVERY[0], wait: 4 },
      { x: 1100, y: 262, vx: -60, state: 'taxi', color: LIVERY[1], wait: 0 },
      { x: 1500, y: 150, vx: -170, state: 'land', color: LIVERY[2], wait: 0, vy: 40 },
    ];
    this.buildHud();
    if (this.data.atTower) this.hero.x = A.stationById('tower').x - 120;
    if (this.data.atGate) { this.hero.x = A.stationById('gate').x - 140; setTimeout(() => !this.exited && toast(myPlane() ? `✈️ Look out of the window: ${myPlane().name} is waiting for you!` : '✈️ Welcome to Sky Port!', 'good'), 300); }
    else if (this.data.arrive) { this.hero.x = A.stationById('gate').x - 40; this.hero.facing = -1; setTimeout(() => !this.exited && toast('🛬 Welcome to Sky Port!', 'good'), 300); }
    else if (!A.stampCount(a)) setTimeout(() => !this.exited && toast('✈️ Welcome to Sky Port! Tap where you want to walk. Collect 📘 passport stamps!'), 400);
    this.cam = this.camFor(this.hero.x);
  }

  exit() {
    this.exited = true;
    this.game.canvas.removeEventListener('pointerdown', this.onDown);
    removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onKey);
    cancelAnimationFrame(this.panelRaf);
    this.hudNode?.remove();
    UI.clear();
  }

  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 3 }); }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  camFor(x) { const W = this.game.view.w; return Math.max(0, Math.min(A.WORLD - W, x - W / 2)); }
  near() { return this.hero.tx == null ? A.nearStation(this.hero.x) : null; }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    this.hudNode = el(`<div class="gd-hud ap-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">⬅</button>
        <span class="gd-pill">✈️ Sky Port</span>
        <button class="gd-b ap-help" data-a="help" aria-label="How to play">❔</button>
        <span class="gd-pill gd-coins">🪙 <b></b></span>
        <div class="ap-map"></div>
        <button class="gd-b ap-pass-b" data-a="ticket" hidden>🎫 <b></b></button>
        <button class="gd-b" data-a="passport">📘 <b class="ap-st"></b></button>
      </div>
      <button class="gd-b ap-act" data-a="act" hidden></button>
    </div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'back') return this.back();
      if (a === 'passport') return this.openPassport();
      if (a === 'ticket') return this.showPass();
      if (a === 'help') return this.openHelp();
      if (a === 'act') { const s = this.near(); if (s) this.use(s); }
      if (b.dataset.go) this.walkTo(+b.dataset.go, A.stationById(b.dataset.s));
    });
    const map = this.hudNode.querySelector('.ap-map');
    map.innerHTML = A.STATIONS.map(s => `<button class="ap-dot" data-go="${s.x}" data-s="${s.id}" style="left:${(s.x / A.WORLD) * 100}%" aria-label="${esc(s.name)}">${s.icon}</button>`).join('') + '<i class="ap-you"></i>';
    this.$ = { coins: this.hudNode.querySelector('.gd-coins b'), st: this.hudNode.querySelector('.ap-st'), act: this.hudNode.querySelector('.ap-act'), you: map.querySelector('.ap-you'), passB: this.hudNode.querySelector('.ap-pass-b') };
    this.refreshHud();
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  openHelp() {
    const node = el(`<div class="screen overlay"><div class="panel center" style="width:min(520px,94vw);max-height:88vh;overflow:auto">
      <h2>✈️ Your Airport Adventure</h2>
      <p>Tap a place on the little map to walk there, or tap anywhere in the airport to explore.</p>
      <div class="ph-row static"><span>🎫</span><div><b>Check in</b><small>Choose a destination and seat to get your boarding pass.</small></div></div>
      <div class="ph-row static"><span>🧳</span><div><b>Security and bags</b><small>Sort the bags carefully, then collect your suitcase at arrivals.</small></div></div>
      <div class="ph-row static"><span>☕</span><div><b>Explore and help</b><small>Visit the café, shops, passport photo desk and friendly travellers.</small></div></div>
      <div class="ph-row static"><span>🛫</span><div><b>Board your flight</b><small>Follow the map to your gate. You need a boarding pass before you can board.</small></div></div>
      <p class="muted">Keyboard: use the arrow keys to walk, Enter to use a nearby place, and Esc to go back.</p>
      <button class="btn big green" data-close>Got it! Let’s explore</button>
    </div></div>`);
    node.querySelector('[data-close]').onclick = () => { Audio.sfx('boop'); UI.close(node); };
    UI.overlay(node);
  }

  refreshHud() {
    if (!this.$) return;
    const a = this.a;
    this.$.coins.textContent = Save.data.coins;
    this.$.st.textContent = `${A.stampCount(a)}/${A.STAMPS.length}`;
    this.$.passB.hidden = !a.pass;
    if (a.pass) this.$.passB.querySelector('b').textContent = A.destById(a.pass.dest).code;
    const s = this.near();
    this.$.act.hidden = !s;
    if (s && this.$.act.dataset.s !== s.id) { this.$.act.dataset.s = s.id; this.$.act.textContent = s.id === 'gate' && !a.pass ? '🎫 Check in first!' : s.act; }
    this.$.you.style.left = `${(this.hero.x / A.WORLD) * 100}%`;
  }

  // ---------- walking + tapping ----------
  walkTo(x, then = null) {
    this.hero.tx = Math.max(60, Math.min(A.WORLD - 60, x)); this.hero.then = then;
    this.hero.facing = this.hero.tx >= this.hero.x ? 1 : -1;
    if (FAST) { this.hero.x = this.hero.tx; this.arrive(); }
  }
  arrive() {
    const then = this.hero.then; this.hero.tx = null; this.hero.then = null;
    this.cam = this.camFor(this.hero.x);
    if (then?.id && A.stationById(then.id)) this.use(then);
    else if (then?.npc) this.chat(then.npc);
  }
  tap(e) {
    if (this.blocked() || this.phase !== 'walk') return;
    const v = this.game.toVirtual(e.clientX, e.clientY), wx = v.x + this.cam;
    // a plane outside the window?
    if (v.y > WIN_TOP && v.y < WIN_BOT) {
      for (const p of this.planes) { if (Math.abs(this.outX(p) - v.x) < 60 && Math.abs(p.y - v.y) < 36) return this.wave(p); }
    }
    // a traveller?
    for (const n of this.npcs) if (Math.abs(n.x - wx) < 26 && v.y > FLOOR - 90 && v.y < FLOOR + 10) return this.walkTo(n.x - 50 * Math.sign(n.x - this.hero.x || 1), { npc: n });
    // a station?
    for (const s of A.STATIONS) if (Math.abs(s.x - wx) < 70 && v.y > 120) return this.walkTo(s.x, s);
    if (v.y > 200) this.walkTo(wx);
  }
  outX(p) { return p.x - this.cam * 0.5; }

  // ---------- giving stamps ----------
  give(id) {
    const a = this.a, coins = A.stamp(a, id);
    if (!coins) return;
    Economy.add(coins); Save.write();
    const s = A.STAMPS.find(x => x.id === id);
    Audio.sfx('chime'); Platform.haptic('success');
    this.say(`📘 New stamp: ${s.icon} ${s.name}! +🪙 ${coins}`, 'gold');
    if (A.stampCount(a) === A.STAMPS.length) this.say('🏆 Your passport is FULL! You\'re a Sky Port superstar!', 'gold');
    this.burst(this.hero.x, FLOOR - 80, ['#FFD84D', '#fff', '#5BC0FF'], 16);
    this.refreshHud();
  }

  use(s) {
    if (this.blocked()) return;
    Audio.sfx('click');
    switch (s.id) {
      case 'doors': return this.back();
      case 'board': return this.openBoard();
      case 'checkin': return this.openCheckin();
      case 'security': return this.openSecurity();
      case 'dutyfree': return this.openShop();
      case 'cafe': return this.openCafe();
      case 'photo': return this.openPhoto();
      case 'carousel': return this.openCarousel();
      case 'gate': return this.openGate();
      case 'tower': Audio.sfx('whoosh'); return this.game.go('tower', { from: 'airport' });
    }
  }

  wave(p) {
    p.wave = 1.2; Audio.sfx('boing'); Platform.haptic('light');
    this.hero.waveT = 1;
    this.bubble(this.hero.x, FLOOR - 120, ['👋 Hello, plane!', '✈️ Have a good flight!', '👋 Bye bye!'][Math.floor(Math.random() * 3)]);
    this.give('wave');
  }
  chat(n) {
    n.wait = 3; n.dir = this.hero.x < n.x ? -1 : 1;
    const line = A.CHATS[n.line]; n.line = (n.line + 3) % A.CHATS.length;
    this.bubble(n.x, FLOOR - 110, line, 3.5);
    Audio.sfx('pop');
    const a = this.a;
    if (!a.chats.includes(line)) { a.chats.push(line); Save.write(); }
    const met = a.chats.length;
    if (met >= 5) this.give('chat');
    else if (!a.stamps.chat) this.say(`💬 ${met}/5 travellers met`);
  }
  // messages wait until any open panel is closed, so they never cover what you're doing
  say(msg, kind) { (this.said ||= []).push([msg, kind]); if (!this.blocked()) this.flushSay(); }
  flushSay() {
    const q = this.said || []; this.said = [];
    q.forEach(([m, k], i) => setTimeout(() => !this.exited && toast(m, k), 350 + i * 900));
  }
  bubble(x, y, txt, t = 2.5) { this.bubbles = this.bubbles.filter(b => Math.abs(b.x - x) > 60); this.bubbles.push({ x, y, txt, t }); }
  burst(x, y, cols, n) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 160; this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 100, t: 0.9, c: cols[i % cols.length] }); } }

  panel(html, cls = '') {
    const node = el(`<div class="screen overlay"><div class="panel has-close ap-panel ${cls}"><button class="close-x" aria-label="Close">✕</button>${html}</div></div>`);
    node.querySelector('.close-x').addEventListener('click', () => { Audio.sfx('boop'); this.closePanel(node); });
    UI.overlay(node);
    return node;
  }
  closePanel(node) { cancelAnimationFrame(this.panelRaf); clearInterval(this.panelTick); UI.close(node); this.refreshHud(); setTimeout(() => { if (!this.exited && !this.blocked()) this.flushSay(); }, 50); }

  // ---------- 🪧 departures ----------
  openBoard() {
    Audio.sfx('open');
    const node = this.panel(`<h2>🪧 Departures</h2><div class="ap-board"></div><p class="center muted">A flight leaves every 3 minutes. Check in to fly to an island!</p>`, 'ap-wide');
    const fill = () => {
      node.querySelector('.ap-board').innerHTML = `<table><thead><tr><th>Time</th><th>Flight</th><th>To</th><th>Gate</th><th>Status</th></tr></thead><tbody>${A.flights().map(f => `<tr class="${f.left <= 0 ? 'gone' : ''}"><td>${A.clock(f.at)}</td><td>${f.no}</td><td>${f.dest.icon} ${esc(f.dest.name)}</td><td>${f.gate}</td><td class="${f.late ? 'late' : f.status.startsWith('Boarding') ? 'go' : ''}">${esc(f.status)}</td></tr>`).join('')}</tbody></table>`;
    };
    fill(); this.panelTick = setInterval(fill, 1000);
    this.give('board');
  }

  // ---------- 🎫 check-in ----------
  openCheckin(step = 'dest', pick = {}) {
    const a = this.a;
    if (step === 'dest') {
      Audio.sfx('open');
      const node = this.panel(`<h2>🎫 Check-in</h2><p class="center muted">Where are you flying today, ${esc(Save.data.hero?.name || 'traveller')}?</p>
        <p class="center ap-wallet">You have <b>🪙 ${T.fmt(Save.data.coins)}</b>. ${T.FREE_CITIES ? 'World cities are 🆓 FREE right now: fly to Lahore!' : 'Island hops are cheap; world cities cost 🪙 10,000 (return ticket included).'}</p>
        <div class="ap-dests">${A.DESTS.map(d => {
          const ok = A.canVisit(d, this.a), rich = T.canAfford(Save.data.coins + (a.ticket && !a.ticket.used ? a.ticket.paid : 0), d);
          const sub = !ok ? '🛫 Fly there first!' : rich ? T.priceLabel(d) : `🔒 🪙 ${T.fmt(T.short(Save.data.coins + (a.ticket && !a.ticket.used ? a.ticket.paid : 0), d))} more`;
          return `<button class="ap-dest ${ok ? '' : 'soon'} ${ok && !rich ? 'poor' : ''} ${d.city ? 'city' : ''}" data-d="${d.id}" style="--dc:${d.color}" ${ok ? '' : 'disabled'}><span>${d.icon}</span><b>${esc(d.name)}</b><small class="ap-price">${sub}</small></button>`; }).join('')}</div>`);
      node.addEventListener('click', e => {
        const b = e.target.closest('[data-d]'); if (!b || b.disabled) return;
        const d = A.destById(b.dataset.d), have = Save.data.coins + (a.ticket && !a.ticket.used ? a.ticket.paid : 0);
        if (!T.canAfford(have, d)) { Audio.sfx('oops'); toast(`🪙 ${d.name} costs ${T.priceLabel(d)}. You need ${T.fmt(T.short(have, d))} more: earn coins in any game (rally, dash, garden, tower…)!`); return; }
        Audio.sfx('click'); this.closePanel(node); this.openCheckin('seat', { dest: b.dataset.d });
      });
    } else if (step === 'seat') {
      const node = this.panel(`<h2>💺 Pick your seat</h2><p class="center muted">🪟 = window seat</p>
        <div class="ap-seats">${Array.from({ length: A.ROWS }, (_, r) => `<div class="ap-row"><i>${r + 1}</i>${A.SEATS.map((c, k) => `${k === 2 ? '<span class="ap-aisle"></span>' : ''}<button class="ap-seat ${A.isWindow(c) ? 'win' : ''}" data-seat="${r + 1}${c}">${A.isWindow(c) ? '🪟' : ''}${r + 1}${c}</button>`).join('')}</div>`).join('')}</div>`);
      node.addEventListener('click', e => { const b = e.target.closest('[data-seat]'); if (!b) return; Audio.sfx('click'); this.closePanel(node); this.openCheckin('done', { ...pick, seat: b.dataset.seat }); });
    } else {
      const paid = T.buy({ coins: Save.data.coins, ticket: a.ticket }, A.destById(pick.dest));
      if (!paid.ok) { Audio.sfx('oops'); toast(paid.why); return; }
      Save.data.coins = paid.coins; a.ticket = paid.ticket;
      if (paid.refund) toast(`🎫 Old ticket refunded: +🪙 ${T.fmt(paid.refund)}`, 'good');
      a.pass = A.makePass(pick.dest, pick.seat, Save.data.hero?.name);
      Save.write();
      if (this.$?.coins) this.$.coins.textContent = Save.data.coins;
      Audio.sfx('coin'); Platform.haptic('medium');
      // your bag rides away on the belt
      const desk = A.stationById('checkin').x;
      this.bagRide = { x: desk - 30, t: 0, c: A.BAG_COLORS[a.pass.bag].c, from: desk - 30 };
      this.give('checkin');
      this.showPass(true);
    }
  }
  showPass(fresh = false) {
    const p = this.a.pass; if (!p) return;
    const d = A.destById(p.dest), bag = A.BAG_COLORS[p.bag];
    const node = this.panel(`<h2>${fresh ? '🎉 You\'re checked in!' : '🎫 Your boarding pass'}</h2>
      <div class="ap-ticket" style="--dc:${d.color}">
        <div class="ap-t-top"><b>✈️ BANANA AIR</b><span>${p.no}</span></div>
        <div class="ap-t-route"><div><small>FROM</small><b>SKY</b><span>Sky Port</span></div><div class="ap-t-plane">✈️</div><div><small>TO</small><b>${d.code}</b><span>${d.icon} ${esc(d.name)}</span></div></div>
        <div class="ap-t-info"><div><small>PASSENGER</small><b>${esc(p.name)}</b></div><div><small>SEAT</small><b>${esc(p.seat)}</b></div><div><small>GATE</small><b>${p.gate}</b></div><div><small>BAG</small><b><span class="ap-bagdot" style="background:${bag.c}"></span>${bag.name}</b></div></div>
        <div class="ap-barcode"></div>
      </div>
      <p class="center">Walk to <b>🛫 Gate A1</b> at the end of the terminal to board!</p>
      <div class="row"><button class="btn green" data-a="go">🛫 Go to the gate</button></div>`);
    node.querySelector('[data-a=go]').addEventListener('click', () => { this.closePanel(node); this.walkTo(A.stationById('gate').x, A.stationById('gate')); });
  }

  // ---------- 🛂 security ----------
  openSecurity() {
    Audio.sfx('open');
    const rand = Math.random, rounds = this.mode === 'little' ? 2 : 3;
    let round = 0, bag = A.securityBag(rand, this.mode === 'pro' ? 8 : 6), hintT;
    const node = this.panel(`<h2>🛂 Security</h2><p class="center ap-say">Tap the thing that <b>can't</b> go on a plane!</p><div class="ap-xray"></div><p class="center muted ap-prog"></p>`, 'ap-wide');
    const draw = () => {
      clearTimeout(hintT);
      node.querySelector('.ap-prog').textContent = `Bag ${round + 1} of ${rounds}`;
      node.querySelector('.ap-xray').innerHTML = `<div class="ap-belt">${bag.items.map((e, i) => `<button class="ap-item" data-i="${i}" style="--r:${(i * 37) % 30 - 15}deg">${e}</button>`).join('')}</div>`;
      if (this.mode === 'little') hintT = setTimeout(() => node.querySelector(`.ap-item[data-i="${bag.bad}"]`)?.classList.add('hint'), 4000);
    };
    draw();
    node.addEventListener('click', e => {
      const b = e.target.closest('.ap-item'); if (!b || b.disabled) return;
      if (+b.dataset.i === bag.bad) {
        Audio.sfx('fanfare'); Platform.haptic('success');
        b.classList.add('caught'); node.querySelectorAll('.ap-item').forEach(x => { x.disabled = true; });
        node.querySelector('.ap-say').textContent = bag.why;
        setTimeout(() => {
          if (!node.isConnected) return;
          round++;
          if (round >= rounds) { node.querySelector('.ap-say').innerHTML = '🎉 <b>Great job!</b> Every bag is safe to fly.'; node.querySelector('.ap-xray').innerHTML = '<div class="ap-big">✅🧳✅</div>'; node.querySelector('.ap-prog').textContent = ''; this.give('security'); return; }
          bag = A.securityBag(rand, this.mode === 'pro' ? 8 : 6);
          node.querySelector('.ap-say').innerHTML = 'Next bag! Tap the thing that <b>can\'t</b> go on a plane!';
          draw();
        }, 1700);
      } else { Audio.sfx('oops'); b.classList.add('ok'); node.querySelector('.ap-say').textContent = `${b.textContent} is fine to fly! Look again… 🔎`; }
    });
  }

  // ---------- 🛍️ duty free ----------
  openShop() {
    Audio.sfx('open');
    const a = this.a;
    const node = this.panel(`<h2>🛍️ Duty Free</h2><p class="center muted">Souvenirs go on the shelf in your 📘 passport.</p><div class="ap-shop"></div>`);
    const fill = () => {
      node.querySelector('.ap-shop').innerHTML = A.SOUVENIRS.map(s => {
        const have = a.souvenirs.includes(s.id);
        return `<button class="ap-sv ${have ? 'have' : ''}" data-id="${s.id}" ${have ? 'disabled' : ''}><span>${s.e}</span><b>${esc(s.name)}</b><small>${have ? '✅ Yours!' : `🪙 ${s.price}`}</small></button>`;
      }).join('');
    };
    fill();
    node.addEventListener('click', e => {
      const b = e.target.closest('.ap-sv'); if (!b || b.disabled) return;
      const s = A.SOUVENIRS.find(x => x.id === b.dataset.id);
      if (!Economy.spend(s.price)) { Audio.sfx('oops'); toast('Not enough coins yet! Work in the ☕ café to earn some.'); return; }
      a.souvenirs.push(s.id); Save.write(); Audio.sfx('coin'); Platform.haptic('medium');
      this.say(`🛍️ You bought a ${s.name}! ${s.e}`, 'good');
      fill(); this.give('dutyfree'); this.refreshHud();
    });
  }

  // ---------- ☕ café ----------
  openCafe() {
    Audio.sfx('open');
    const rand = Math.random, need = this.mode === 'little' ? 3 : 4;
    let served = 0, earned = 0, tray = [], order = A.cafeOrder(rand, this.mode), who = Math.floor(rand() * 9);
    const faces = ['🐱', '🐔', '👵', '👨‍✈️', '👩‍✈️', '🧒', '👴', '🐶', '🦜'];
    const node = this.panel(`<h2>☕ Sky Café</h2>
      <div class="ap-cafe"><div class="ap-cust"><span class="ap-face"></span><div class="ap-order"></div></div>
      <div class="ap-tray"><small>Your tray</small><div></div></div></div>
      <div class="ap-menu">${A.MENU.map(m => `<button class="ap-m" data-e="${m.e}" aria-label="${m.n}">${m.e}</button>`).join('')}</div>
      <div class="row"><button class="btn ghost small" data-a="empty">🗑️ Empty tray</button><button class="btn green" data-a="serve">🛎️ Serve!</button></div>
      <p class="center muted ap-prog"></p>`);
    const draw = () => {
      node.querySelector('.ap-face').textContent = faces[who];
      node.querySelector('.ap-order').innerHTML = `<small>"Can I have…"</small> ${order.map(e => `<span>${e}</span>`).join('')}`;
      node.querySelector('.ap-tray div').innerHTML = tray.map(e => `<span>${e}</span>`).join('') || '<i>empty</i>';
      node.querySelector('.ap-prog').textContent = `Customer ${Math.min(served + 1, need)} of ${need} · tips 🪙 ${earned}`;
    };
    draw();
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.e) { if (tray.length < 4) { tray.push(b.dataset.e); Audio.sfx('tap'); } draw(); return; }
      if (b.dataset.a === 'empty') { tray = []; Audio.sfx('boop'); draw(); return; }
      if (b.dataset.a === 'serve') {
        if (!tray.length) { Audio.sfx('oops'); return; }
        if (A.sameOrder(tray, order)) {
          served++; earned += 3; Economy.add(3); Save.write(); Audio.sfx('coin'); Platform.haptic('light');
          toast(`${faces[who]} "Yum, thank you!" +🪙 3`, 'good');
          if (served >= need) { node.querySelector('.ap-cafe').innerHTML = `<div class="ap-big">☕🎉</div><p class="center"><b>Shift done!</b> You served ${served} happy travellers and earned 🪙 ${earned}.</p>`; node.querySelector('.ap-menu').remove(); node.querySelector('.row').remove(); node.querySelector('.ap-prog').remove(); this.give('cafe'); this.refreshHud(); return; }
          tray = []; order = A.cafeOrder(rand, this.mode); who = (who + 1 + Math.floor(rand() * 7)) % faces.length;
        } else { Audio.sfx('oops'); toast(`${faces[who]} "Hmm, that's not what I asked for!" Check the order 🧐`); }
        draw();
      }
    });
  }

  // ---------- 📸 photo booth ----------
  openPhoto() {
    Audio.sfx('open');
    const a = this.a;
    const node = this.panel(`<h2>📸 Passport Photo</h2><canvas class="ap-photo"></canvas>
      <div class="gs-opts ap-bgs">${A.PHOTO_BG.map(b => `<button class="gs-o ${a.photoBg === b.id ? 'on' : ''}" data-bg="${b.id}">${b.icon} ${b.name}</button>`).join('')}</div>
      <div class="row"><button class="btn big pink" data-a="snap">📸 Say cheese!</button></div>`);
    const pv = previewCanvas(node.querySelector('.ap-photo'));
    let flash = 0, last = performance.now(), tt = 0;
    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; tt += dt; flash = Math.max(0, flash - dt * 2);
      pv.draw((ctx, w, h) => { photoBg(ctx, w, h, a.photoBg, tt); const s = Save.data; if (s.hero) drawCharacter(ctx, s.hero, { x: w / 2, y: h * 0.95, scale: h / 150, t: tt, anim: 'idle', cos: s.cosmetics.equipped }); if (flash) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.fillRect(0, 0, w, h); } });
      if (node.isConnected) this.panelRaf = requestAnimationFrame(loop);
    };
    this.panelRaf = requestAnimationFrame(loop);
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.bg) { a.photoBg = b.dataset.bg; Save.write(); Audio.sfx('click'); node.querySelectorAll('[data-bg]').forEach(x => x.classList.toggle('on', x === b)); }
      if (b.dataset.a === 'snap') { flash = 1; Audio.sfx('click'); Platform.haptic('medium'); a.photo = 1; Save.write(); this.say('📸 Lovely! Your photo is in your 📘 passport.', 'good'); this.give('photo'); }
    });
  }

  // ---------- 🧳 baggage carousel ----------
  openCarousel() {
    Audio.sfx('open');
    const rand = Math.random, rounds = this.mode === 'little' ? 2 : 3;
    let round = 0, R = A.carouselRound(rand, this.mode === 'little' ? 5 : this.mode === 'pro' ? 9 : 7);
    const node = this.panel(`<h2>🧳 Find your bag!</h2><p class="center ap-say"></p><div class="ap-car"><div class="ap-car-in"></div></div><p class="center muted ap-prog"></p>`, 'ap-wide');
    const bagHtml = (b, i) => `<button class="ap-bag" data-i="${i}" style="--bc:${A.BAG_COLORS[b.color].c}"><span class="ap-tag">${A.TAGS[b.tag]}</span></button>`;
    const draw = () => {
      const T = R.target;
      node.querySelector('.ap-say').innerHTML = `Yours is the <b style="color:${A.BAG_COLORS[T.color].c}">${A.BAG_COLORS[T.color].name}</b> bag with the ${A.TAGS[T.tag]} tag. Tap it!`;
      // the belt is twice as long so it can loop
      const inner = node.querySelector('.ap-car-in');
      inner.innerHTML = R.bags.map(bagHtml).join('') + R.bags.map(bagHtml).join('');
      inner.style.animationDuration = `${(this.mode === 'pro' ? 1.2 : this.mode === 'little' ? 2.6 : 1.8) * R.bags.length}s`;
      node.querySelector('.ap-prog').textContent = `Bag ${round + 1} of ${rounds}`;
    };
    draw();
    node.addEventListener('click', e => {
      const b = e.target.closest('.ap-bag'); if (!b) return;
      const bag = R.bags[+b.dataset.i];
      if (bag.mine) {
        Audio.sfx('fanfare'); Platform.haptic('success'); b.classList.add('got');
        round++;
        if (round >= rounds) { node.querySelector('.ap-car').innerHTML = '<div class="ap-big">🧳✨</div>'; node.querySelector('.ap-say').innerHTML = '🎉 <b>Found them all!</b> Nothing got lost today.'; node.querySelector('.ap-prog').textContent = ''; this.give('carousel'); return; }
        setTimeout(() => { if (node.isConnected) { R = A.carouselRound(rand, this.mode === 'little' ? 5 : this.mode === 'pro' ? 9 : 7); draw(); } }, 700);
      } else { Audio.sfx('oops'); b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 400); }
    });
  }

  // ---------- 🛫 the gate ----------
  openGate() {
    const p = this.a.pass;
    if (!p) { Audio.sfx('oops'); toast('🎫 You need a boarding pass first! Check in at the 🎫 Check-in desk.'); return this.walkTo(A.stationById('checkin').x); }
    const d = A.destById(p.dest);
    Audio.sfx('open');
    const node = this.panel(`<h2>🛫 Gate A1</h2><p class="center">Flight <b>${p.no}</b> to <b>${d.icon} ${esc(d.name)}</b> is boarding now!</p>
      <p class="center muted">Seat ${esc(p.seat)}${A.isWindow(p.seat) ? ' · 🪟 window seat!' : ''}</p>
      <div class="row"><button class="btn ghost" data-a="change">🎫 Change flight</button><button class="btn big green" data-a="board">✈️ Board the plane</button></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      this.closePanel(node);
      if (a === 'change') this.openCheckin();
      if (a === 'board') this.takeOff(d);
    });
  }
  takeOff(d) {
    this.phase = 'flight'; this.flight = { d, t: 0 };
    this.hudNode?.classList.remove('in');
    Audio.sfx('whoosh'); Platform.haptic('heavy');
    const a = this.a; a.flights++; a.pass = null; if (a.ticket) a.ticket.used = true; a.ticket = null; Save.write();
    this.give('fly');
  }
  land() {
    const d = this.flight.d; this.phase = 'done';
    if (d.city) { World.startTrip(d); toast(`🛂 Welcome to ${d.flag || d.icon} ${d.name}! ${T.FREE_CITIES ? 'Stay as long as you like!' : 'Your visa lasts 3 days. Keep an eye on 📱 Phone.'}`, 'good'); }
    if (!d.isle) return this.game.go('fly', { route: d.id, from: 'airport' });   // fly the real route there
    toast(`🛬 Welcome to ${d.icon} ${d.name}!`, 'good');
    this.game.go('hub', { isle: d.isle });
  }

  // ---------- 📘 passport ----------
  openPassport() {
    Audio.sfx('open');
    const a = this.a, s = Save.data;
    const node = this.panel(`<h2>📘 My Passport</h2>
      <div class="ap-pp"><div class="ap-pp-id"><canvas class="ap-pp-photo"></canvas><div><small>NAME</small><b>${esc(s.hero?.name || 'Traveller')}</b><small>FROM</small><b>🏝️ Banana Island</b><small>FLIGHTS</small><b>✈️ ${a.flights}</b></div></div>
      <div class="ap-stamps">${A.STAMPS.map((st, i) => `<div class="ap-stamp ${a.stamps[st.id] ? 'got' : ''}" style="--r:${(i * 23) % 24 - 12}deg"><span>${a.stamps[st.id] ? st.icon : '?'}</span><small>${esc(st.name)}</small></div>`).join('')}</div>
      <p class="center muted">${A.stampCount(a)} of ${A.STAMPS.length} stamps · each new stamp 🪙 ${A.STAMP_COINS} · a full passport 🪙 ${A.ALL_STAMPS_COINS} more</p>
      <h3>📮 Postcards</h3><div class="ap-shelf ap-cards">${a.fly.postcards.length ? a.fly.postcards.map(id => { const d = A.destById(id); return d ? `<span class="ap-pc" style="--dc:${d.color}" title="${esc(d.name)}">${d.icon}<small>${esc(d.name)}</small></span>` : ''; }).join('') : '<i>None yet! Fly somewhere in 🛫 Fly!</i>'}</div>
      <p class="ap-badge">${a.tower?.badge ? `🏅 <b>Controller badge</b> · 🗼 ${Object.values(a.tower.stars).reduce((x, y) => x + y, 0)}/24 tower stars` : '🗼 <i>Run a shift in the Control Tower to earn the Controller badge!</i>'}</p>
      <h3>🧸 Souvenir shelf</h3><div class="ap-shelf">${a.souvenirs.length ? a.souvenirs.map(id => { const v = A.SOUVENIRS.find(x => x.id === id); return v ? `<span title="${esc(v.name)}">${v.e}</span>` : ''; }).join('') : '<i>Empty! Visit 🛍️ Duty Free.</i>'}</div></div>`, 'ap-wide');
    const pv = previewCanvas(node.querySelector('.ap-pp-photo'));
    requestAnimationFrame(() => pv.draw((ctx, w, h) => { if (a.photo) { photoBg(ctx, w, h, a.photoBg, 0); if (s.hero) drawCharacter(ctx, s.hero, { x: w / 2, y: h * 0.95, scale: h / 150, t: 0, cos: s.cosmetics.equipped }); } else { ctx.fillStyle = '#E8E1D4'; ctx.fillRect(0, 0, w, h); ctx.font = `${w * 0.35}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('📸', w / 2, h / 2); } }));
  }

  // ---------- update ----------
  update(dt) {
    this.t += dt;
    const h = this.hero;
    if (this.phase === 'flight') {
      this.flight.t += dt;
      if (this.flight.t > (FAST ? 0.6 : 4.2)) this.land();
      return;
    }
    // walking
    const kx = (this.keys.ArrowRight || this.keys.d ? 1 : 0) - (this.keys.ArrowLeft || this.keys.a ? 1 : 0);
    if (kx && !this.blocked()) { h.tx = null; h.then = null; h.x = Math.max(60, Math.min(A.WORLD - 60, h.x + kx * 260 * dt)); h.facing = kx; h.moving = true; }
    else if (h.tx != null) {
      const d = h.tx - h.x, sp = 300 * dt;
      if (Math.abs(d) <= sp) { h.x = h.tx; this.arrive(); } else { h.x += Math.sign(d) * sp; h.facing = Math.sign(d); }
      h.moving = true;
    } else h.moving = false;
    if (h.waveT) h.waveT = Math.max(0, h.waveT - dt);
    // camera eases after the hero
    const want = this.camFor(h.x); this.cam += (want - this.cam) * Math.min(1, dt * 6);
    // travellers
    for (const n of this.npcs) {
      if (n.wait > 0) { n.wait -= dt; continue; }
      n.x += n.dir * n.speed * dt;
      if (n.x < 300 || n.x > A.WORLD - 120 || Math.random() < dt * 0.08) { n.dir *= -1; n.x = Math.max(300, Math.min(A.WORLD - 120, n.x)); if (Math.random() < 0.5) n.wait = 1 + Math.random() * 3; }
    }
    // planes outside: taxi → take off → (gone) → land → taxi → park
    for (const p of this.planes) {
      if (p.wave) p.wave = Math.max(0, p.wave - dt);
      if (p.state === 'parked') { p.wait -= dt; if (p.wait <= 0) { p.state = 'taxi'; p.vx = -60; } }
      else if (p.state === 'taxi') { p.x += p.vx * dt; if (p.x < 300) { p.state = 'roll'; } }
      else if (p.state === 'roll') { p.vx -= 120 * dt; p.x += p.vx * dt; if (p.vx < -200) { p.vy = -60; p.state = 'climb'; } }
      else if (p.state === 'climb') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 20 * dt; if (p.x < -400) { p.state = 'land'; p.x = A.WORLD * 0.5 + 700; p.y = 130; p.vx = -170; p.vy = 40; } }
      else if (p.state === 'land') { p.x += p.vx * dt; p.y = Math.min(262, p.y + p.vy * dt); if (p.y >= 262) { p.state = 'brake'; } }
      else if (p.state === 'brake') { p.vx = Math.min(-30, p.vx + 90 * dt); p.x += p.vx * dt; if (p.vx >= -30) { p.state = 'parked'; p.wait = 6 + Math.random() * 6; p.vx = 0; } }
    }
    if (this.bagRide) { this.bagRide.t += dt; this.bagRide.x += 70 * dt; if (this.bagRide.t > 3) this.bagRide = null; }
    for (const f of this.fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 400 * dt; }
    this.fx = this.fx.filter(f => f.t > 0);
    for (const b of this.bubbles) b.t -= dt;
    this.bubbles = this.bubbles.filter(b => b.t > 0);
    this.hudT = (this.hudT || 0) - dt;
    if (this.hudT <= 0) { this.hudT = 0.2; this.refreshHud(); }
  }

  // ---------- drawing ----------
  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h, t = this.t;
    if (this.phase === 'flight' || this.phase === 'done') return this.drawFlight(ctx, W, H, t);
    const cam = this.cam;
    // the back wall
    ctx.fillStyle = '#EAF2FA'; ctx.fillRect(0, 0, W, H);
    // the outside, seen through the windows (scrolls slower, so it feels far away)
    ctx.save(); ctx.beginPath();
    for (let wx = 280; wx < A.WORLD - 200; wx += 330) { const x = wx - cam; if (x > -320 && x < W + 20) ctx.rect(x, WIN_TOP, 300, WIN_BOT - WIN_TOP); }
    ctx.clip();
    this.drawOutside(ctx, W, t, cam);
    ctx.restore();
    // window frames
    ctx.strokeStyle = '#7B8BA0'; ctx.lineWidth = 6;
    for (let wx = 280; wx < A.WORLD - 200; wx += 330) {
      const x = wx - cam; if (x < -320 || x > W + 20) continue;
      ctx.strokeRect(x, WIN_TOP, 300, WIN_BOT - WIN_TOP);
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 100, WIN_TOP); ctx.lineTo(x + 100, WIN_BOT); ctx.moveTo(x + 200, WIN_TOP); ctx.lineTo(x + 200, WIN_BOT); ctx.stroke(); ctx.lineWidth = 6;
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(x + 20, WIN_TOP); ctx.lineTo(x + 70, WIN_TOP); ctx.lineTo(x + 20, WIN_TOP + 80); ctx.fill();
    }
    // ceiling with lights
    ctx.fillStyle = '#D5E1EE'; ctx.fillRect(0, 0, W, 60);
    ctx.fillStyle = '#B8C8DA'; ctx.fillRect(0, 56, W, 8);
    for (let lx = 100; lx < A.WORLD; lx += 220) { const x = lx - cam; if (x < -40 || x > W + 40) continue; ctx.fillStyle = '#FFF9D6'; rr(ctx, x - 24, 58, 48, 8, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,249,214,.18)'; ctx.beginPath(); ctx.moveTo(x - 24, 66); ctx.lineTo(x + 24, 66); ctx.lineTo(x + 70, 200); ctx.lineTo(x - 70, 200); ctx.fill(); }
    // wall under the windows
    ctx.fillStyle = '#C9D6E4'; ctx.fillRect(0, WIN_BOT, W, FLOOR - 70 - WIN_BOT);
    // shiny floor
    const fg = ctx.createLinearGradient(0, FLOOR - 70, 0, H); fg.addColorStop(0, '#F4EBDD'); fg.addColorStop(1, '#E2D3BC');
    ctx.fillStyle = fg; ctx.fillRect(0, FLOOR - 70, W, H);
    ctx.strokeStyle = 'rgba(160,130,90,.18)'; ctx.lineWidth = 2;
    for (let fx = 0; fx < A.WORLD; fx += 80) { const x = fx - cam; if (x < -100 || x > W + 100) continue; ctx.beginPath(); ctx.moveTo(x, FLOOR - 70); ctx.lineTo(x - 40, H); ctx.stroke(); }
    for (const y of [FLOOR - 30, FLOOR + 20]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // signs
    for (let sx = 600; sx < A.WORLD; sx += 900) { const x = sx - cam; if (x < -200 || x > W + 200) continue; ctx.fillStyle = '#2B3A55'; rr(ctx, x - 90, 68, 180, 22, 6); ctx.fill(); text(ctx, sx < 1500 ? '🛂 Security · Gates ➜' : sx < 2500 ? '☕ Café · 🧳 Baggage ➜' : '🛫 Gate A1 ➜', x, 79, { size: 12, color: '#FFE06B', stroke: null }); }
    // stations
    for (const s of A.STATIONS) { const x = s.x - cam; if (x > -260 && x < W + 260) this.drawStation(ctx, s, x, t); }
    // the bag you checked in, riding the belt
    if (this.bagRide) { const x = this.bagRide.x - cam; ctx.save(); ctx.globalAlpha = Math.min(1, 3 - this.bagRide.t); suitcase(ctx, x, FLOOR - 92, this.bagRide.c, 0.8); ctx.restore(); }
    // travellers + hero, back to front
    const people = [...this.npcs.map(n => ({ n, x: n.x })), { me: true, x: this.hero.x }];
    for (const p of people) {
      const x = p.x - cam; if (x < -60 || x > W + 60) continue;
      if (p.me) {
        const s = Save.data, hh = this.hero;
        if (s.pets.active) { try { drawPet(ctx, s.pets.active, x - 44 * hh.facing, FLOOR, t, { facing: hh.facing, scale: 0.6, anim: hh.moving ? 'walk' : 'idle' }); } catch { /* */ } }
        if (s.hero) drawCharacter(ctx, s.hero, { x, y: FLOOR + 2, scale: 0.85, t, anim: hh.moving ? 'walk' : hh.waveT ? 'jump' : 'idle', facing: hh.facing, cos: s.cosmetics.equipped });
        if (this.a.pass) suitcase(ctx, x - 30 * hh.facing, FLOOR - 4, A.BAG_COLORS[this.a.pass.bag].c, 0.45, true);
      } else {
        const n = p.n;
        suitcase(ctx, x + 22 * n.dir, FLOOR - 2, n.bag, 0.42, true);
        drawCharacter(ctx, n.hero, { x, y: FLOOR - 8, scale: n.scale, t: t + n.x * 0.01, anim: n.wait > 0 ? 'idle' : 'walk', facing: n.dir, cos: {} });
      }
    }
    // the action marker over the nearest station
    const s = this.near();
    if (s) { const x = s.x - cam, y = FLOOR - 170 + Math.sin(t * 4) * 5; ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.lineTo(x, y + 12); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); }
    // speech bubbles + sparkles
    for (const b of this.bubbles) this.drawBubble(ctx, b.x - cam, b.y, b.txt, Math.min(1, b.t * 3));
    for (const f of this.fx) { ctx.globalAlpha = Math.max(0, f.t / 0.9); ctx.fillStyle = f.c; ell(ctx, f.x - cam, f.y, 5, 5); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  drawOutside(ctx, W, t, cam) {
    const off = cam * 0.5;
    const g = ctx.createLinearGradient(0, WIN_TOP, 0, WIN_BOT); g.addColorStop(0, '#7CC8FF'); g.addColorStop(1, '#D9F1FF');
    ctx.fillStyle = g; ctx.fillRect(0, WIN_TOP, W, WIN_BOT - WIN_TOP);
    for (let i = 0; i < 6; i++) cloud(ctx, ((i * 420 - off * 0.4 + t * 6) % (W + 400) + W + 400) % (W + 400) - 200, WIN_TOP + 30 + (i % 3) * 22, 0.7);
    // hills, grass, runway
    ctx.fillStyle = '#A6DB8A'; for (let i = -1; i < 8; i++) { ell(ctx, i * 360 - (off * 0.7 % 360), 240, 220, 40); ctx.fill(); }
    ctx.fillStyle = '#8ED66B'; ctx.fillRect(0, 238, W, WIN_BOT - 238);
    ctx.fillStyle = '#5F6B7A'; ctx.fillRect(0, 252, W, 30);
    ctx.fillStyle = '#fff'; for (let x = -(off % 80); x < W; x += 80) ctx.fillRect(x, 265, 40, 4);
    // control tower in the distance
    const tx = A.WORLD * 0.5 - off + 300;
    ctx.fillStyle = '#E9EEF5'; ctx.fillRect(tx - 10, 150, 20, 90); ctx.fillStyle = '#5BC0FF'; rr(ctx, tx - 24, 128, 48, 26, 6); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    if (Math.sin(t * 4) > 0) { ctx.fillStyle = '#FF4D4D'; ell(ctx, tx, 124, 4, 4); ctx.fill(); }
    // planes
    for (const [i, p] of this.planes.entries()) {
      const x = this.outX(p);
      if (x < -200 || x > W + 200) continue;
      const tilt = p.state === 'climb' ? 0.18 : p.state === 'land' ? -0.06 : 0;
      drawPlane(ctx, x, p.y - 10 - (p.wave ? Math.abs(Math.sin(t * 12)) * 4 : 0), 0.42, { color: p.color, plane: i === 0 ? myPlane() : null, facing: -1, tilt, t, lights: true });
      if (p.wave) text(ctx, '👋', x + 30, p.y - 50, { size: 20, stroke: null });
    }
    // a little baggage train
    const bx = ((t * 40 - off) % (W + 300) + W + 300) % (W + 300) - 150;
    ctx.fillStyle = '#FFB35A'; rr(ctx, bx, 280, 26, 12, 3); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    for (let k = 1; k <= 3; k++) { ctx.fillStyle = A.BAG_COLORS[k].c; rr(ctx, bx - k * 24, 282, 20, 10, 2); ctx.fill(); ctx.stroke(); }
  }

  drawStation(ctx, s, x, t) {
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    const box = (bx, by, bw, bh, col, r = 6) => { ctx.fillStyle = col; rr(ctx, x + bx, by, bw, bh, r); ctx.fill(); ctx.stroke(); };
    const sign = (label, col = '#2B3A55') => { ctx.fillStyle = col; rr(ctx, x - 70, 112, 140, 26, 8); ctx.fill(); ctx.stroke(); text(ctx, label, x, 125, { size: 14, color: '#fff', stroke: null }); };
    const F = FLOOR;
    switch (s.id) {
      case 'doors': {
        const open = Math.abs(this.hero.x - s.x) < 120 ? 1 : 0;
        box(-80, 150, 160, F - 150 - 30, '#9FB3C8', 4);
        ctx.fillStyle = 'rgba(190,230,255,.85)'; ctx.fillRect(x - 74 - open * 30, 158, 72, F - 196); ctx.fillRect(x + 2 + open * 30, 158, 72, F - 196);
        ctx.strokeRect(x - 74 - open * 30, 158, 72, F - 196); ctx.strokeRect(x + 2 + open * 30, 158, 72, F - 196);
        sign('🏝️ EXIT', '#3DBB5C'); break;
      }
      case 'board': {
        box(-110, 150, 220, 120, '#1E2638', 8);
        const fl = A.flights(Date.now(), 5);
        fl.forEach((f, i) => { text(ctx, `${A.clock(f.at)} ${f.dest.code}`, x - 96, 166 + i * 21, { size: 13, color: '#FFE06B', stroke: null, align: 'left', font: 'monospace' }); text(ctx, f.left <= 0 ? 'GONE' : f.late ? 'LATE' : f.left <= 60000 ? 'BOARD' : 'OK', x + 96, 166 + i * 21, { size: 13, color: f.late ? '#FF8A8A' : f.left <= 60000 ? '#7CFF7C' : '#fff', stroke: null, align: 'right', font: 'monospace' }); });
        ctx.fillStyle = '#7B8BA0'; ctx.fillRect(x - 4, 270, 8, F - 300);
        sign('🪧 DEPARTURES'); break;
      }
      case 'checkin': {
        box(-120, F - 120, 240, 80, '#3E8EF7', 10);
        box(-100, F - 150, 60, 34, '#2B3A55', 4); box(40, F - 150, 60, 34, '#2B3A55', 4);
        ctx.fillStyle = '#7CFF7C'; ctx.fillRect(x - 94, F - 144, 20, 4); ctx.fillRect(x + 46, F - 144, 26, 4);
        // the bag belt
        ctx.fillStyle = '#5F6B7A'; rr(ctx, x - 30, F - 76, 160, 12, 6); ctx.fill(); ctx.stroke();
        for (let k = 0; k < 8; k++) { ctx.fillStyle = '#3A4350'; ell(ctx, x - 22 + ((k * 20 + t * 40) % 160), F - 70, 3, 3); ctx.fill(); }
        // the clerk
        drawCharacter(ctx, { ...DEFAULT_CAT, colors: { ...DEFAULT_CAT.colors, main: '#9FD3FF' } }, { x: x - 60, y: F - 112, scale: 0.55, t, shadow: false, cos: {} });
        sign('🎫 CHECK-IN', '#3E8EF7'); break;
      }
      case 'security': {
        // the walk-through arch + x-ray machine
        box(-110, F - 160, 18, 150, '#9FB3C8', 4); box(-30, F - 160, 18, 150, '#9FB3C8', 4); box(-110, F - 176, 98, 22, '#9FB3C8', 6);
        const beep = Math.abs(this.hero.x - (s.x - 61)) < 30 && this.hero.moving;
        ctx.fillStyle = beep && Math.sin(t * 20) > 0 ? '#FF4D4D' : '#7CFF7C'; ell(ctx, x - 61, F - 166, 5, 5); ctx.fill();
        box(10, F - 110, 130, 70, '#D9DEE8', 8); box(30, F - 98, 90, 40, '#123', 4);
        ctx.fillStyle = 'rgba(80,200,255,.8)'; ctx.font = '22px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(['🧸', '🍌', '🧦', '🦆'][Math.floor(t) % 4], x + 75 + Math.sin(t * 2) * 20, F - 78);
        ctx.fillStyle = '#5F6B7A'; rr(ctx, x, F - 44, 160, 10, 5); ctx.fill(); ctx.stroke();
        sign('🛂 SECURITY', '#E94B4B'); break;
      }
      case 'dutyfree': {
        box(-130, 160, 260, F - 200, '#FFF3E0', 10);
        ctx.fillStyle = '#FF8FB1'; ctx.fillRect(x - 130, 160, 260, 26); ctx.strokeRect(x - 130, 160, 260, 26);
        for (let k = 0; k < 9; k++) { ctx.fillStyle = k % 2 ? '#fff' : '#FF8FB1'; ctx.beginPath(); ctx.arc(x - 115 + k * 29, 186, 14, 0, Math.PI); ctx.fill(); }
        ctx.font = '26px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        A.SOUVENIRS.slice(0, 8).forEach((v, k) => ctx.fillText(v.e, x - 96 + (k % 4) * 64, 240 + Math.floor(k / 4) * 70 + Math.sin(t * 2 + k) * 2));
        ctx.fillStyle = '#C98B4F'; ctx.fillRect(x - 120, 262, 240, 6); ctx.fillRect(x - 120, 332, 240, 6);
        sign('🛍️ DUTY FREE', '#FF8FB1'); break;
      }
      case 'cafe': {
        box(-130, F - 110, 260, 70, '#C98B4F', 10);
        box(-140, 150, 280, 34, '#7A4E2D', 10);
        for (let k = 0; k < 7; k++) { ctx.fillStyle = k % 2 ? '#fff' : '#3DBB5C'; ctx.beginPath(); ctx.moveTo(x - 140 + k * 40, 184); ctx.lineTo(x - 100 + k * 40, 184); ctx.lineTo(x - 120 + k * 40, 208); ctx.closePath(); ctx.fill(); }
        ctx.font = '24px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ['☕', '🥐', '🍩', '🧁', '🍵'].forEach((e, k) => ctx.fillText(e, x - 100 + k * 50, F - 126));
        for (let k = 0; k < 3; k++) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); const sx = x - 100 + Math.sin(t + k) * 3; ctx.moveTo(sx, F - 142 - k * 8); ctx.quadraticCurveTo(sx + 6, F - 150 - k * 8, sx, F - 158 - k * 8); ctx.stroke(); }
        ctx.strokeStyle = OUT; sign('☕ SKY CAFÉ', '#7A4E2D'); break;
      }
      case 'photo': {
        box(-60, 170, 120, F - 200, '#B07CFF', 12);
        ctx.fillStyle = '#FFE06B'; ctx.fillRect(x - 46, 190, 92, 110); ctx.strokeRect(x - 46, 190, 92, 110);
        ctx.fillStyle = '#B07CFF'; ell(ctx, x, 245, 22, 22); ctx.fill();
        if (Math.sin(t * 1.3) > 0.97) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x - 60, 170, 120, F - 200); }
        ctx.fillStyle = '#E94B4B'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(x - 50 + k * 20, 310, 10, 0, Math.PI); ctx.fill(); }
        sign('📸 PHOTOS', '#B07CFF'); break;
      }
      case 'carousel': {
        ctx.fillStyle = '#7B8BA0'; rr(ctx, x - 150, F - 70, 300, 30, 15); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#5F6B7A'; rr(ctx, x - 140, F - 66, 280, 16, 8); ctx.fill();
        for (let k = 0; k < 6; k++) { const bx = x - 130 + ((k * 52 + t * 30) % 270); suitcase(ctx, bx, F - 70, A.BAG_COLORS[k].c, 0.5); }
        box(-40, 160, 80, 60, '#D9DEE8', 6); ctx.fillStyle = '#2B3A55'; ctx.fillRect(x - 30, 170, 60, 30);
        sign('🧳 BAGGAGE', '#F5B52E'); break;
      }
      case 'gate': {
        // the jet bridge out to a real plane
        box(-70, 150, 140, F - 190, '#D9DEE8', 10);
        ctx.fillStyle = '#2B3A55'; rr(ctx, x - 40, 180, 80, F - 220, [30, 30, 0, 0]); ctx.fill();
        text(ctx, 'A1', x, 210, { size: 28, color: '#FFE06B', stroke: null });
        if (this.a.pass) text(ctx, `→ ${A.destById(this.a.pass.dest).code}`, x, 245, { size: 16, color: '#fff', stroke: null });
        box(80, F - 100, 60, 60, '#3E8EF7', 8);
        sign('🛫 GATE A1', '#3DBB5C'); break;
      }
      case 'tower': {
        box(-60, 150, 120, F - 190, '#9FB3C8', 8);
        ctx.fillStyle = '#D9DEE8'; ctx.fillRect(x - 46, 170, 44, F - 220); ctx.fillRect(x + 2, 170, 44, F - 220); ctx.strokeRect(x - 46, 170, 44, F - 220); ctx.strokeRect(x + 2, 170, 44, F - 220);
        text(ctx, '▲', x, 160, { size: 12, color: '#7CFF7C', stroke: null });
        sign('🗼 TOWER', '#2B3A55'); break;
      }
    }
  }

  drawBubble(ctx, x, y, txt, a) {
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = '700 15px Fredoka, sans-serif';
    const w = Math.min(320, ctx.measureText(txt).width + 24), cx = Math.max(w / 2 + 6, Math.min(this.game.view.w - w / 2 - 6, x));
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    rr(ctx, cx - w / 2, y - 30, w, 34, 14); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, y + 4); ctx.lineTo(x, y + 14); ctx.lineTo(x + 6, y + 4); ctx.fill();
    text(ctx, txt, cx, y - 13, { size: 15, color: '#4A3B2A', stroke: null });
    ctx.restore();
  }

  // the little flight between islands
  drawFlight(ctx, W, H, t) {
    const f = this.flight, k = Math.min(1, f.t / (FAST ? 0.6 : 4.2));
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, k > 0.5 ? '#5AA8F0' : '#8FD3FF'); g.addColorStop(1, '#E2F5FF');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) cloud(ctx, ((i * 260 - t * 220) % (W + 300) + W + 300) % (W + 300) - 150, 80 + (i % 4) * 100, 1 + (i % 2) * 0.4);
    // the ground drops away as you climb
    const gy = H * 0.8 + k * H * 0.8;
    ctx.fillStyle = '#8ED66B'; ctx.fillRect(0, gy, W, H);
    ctx.fillStyle = '#5F6B7A'; ctx.fillRect(0, gy + 10, W, 30);
    const s = Save.data, px = W * 0.2 + k * W * 0.6, py = H * 0.7 - Math.sin(k * Math.PI) * H * 0.35 - k * 40;
    drawPlane(ctx, px, py, 1.1, { color: f.d.color, plane: myPlane(), tilt: -0.25 * Math.cos(k * Math.PI), t, hero: s.hero ? { ...s.hero, cos: s.cosmetics.equipped } : null, lights: true });
    text(ctx, `✈️ Flying to ${f.d.icon} ${f.d.name}…`, W / 2, 50, { size: 30, color: '#fff' });
  }
}

function suitcase(ctx, x, y, c, s = 1, handle = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  if (handle) { ctx.beginPath(); ctx.moveTo(-8, -52); ctx.lineTo(-8, -66); ctx.lineTo(8, -66); ctx.lineTo(8, -52); ctx.stroke(); }
  ctx.fillStyle = c; rr(ctx, -22, -52, 44, 46, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-14, -48, 4, 38); ctx.fillRect(10, -48, 4, 38);
  ctx.fillStyle = OUT; ell(ctx, -14, -3, 4, 4); ctx.fill(); ell(ctx, 14, -3, 4, 4); ctx.fill();
  ctx.restore();
}
function photoBg(ctx, w, h, id, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  const cols = { clouds: ['#8FD3FF', '#E2F5FF'], plane: ['#5AA8F0', '#CDEBFF'], sunset: ['#FF9A62', '#FFE3A3'], moon: ['#1D2A5A', '#4A4F8A'] }[id] || ['#8FD3FF', '#E2F5FF'];
  g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (id === 'clouds') { cloud(ctx, w * 0.2, h * 0.25, 0.7); cloud(ctx, w * 0.8, h * 0.4, 0.6); }
  if (id === 'plane') drawPlane(ctx, w * 0.7 + Math.sin(t) * 4, h * 0.25, w / 600, { color: '#FFD84D', t });
  if (id === 'sunset') { ctx.fillStyle = '#FFD84D'; ell(ctx, w / 2, h * 0.75, w * 0.25, w * 0.25); ctx.fill(); }
  if (id === 'moon') { ctx.fillStyle = '#fff'; for (let i = 0; i < 20; i++) { ell(ctx, (i * 53) % w, (i * 31) % (h * 0.6), 1.5, 1.5); ctx.fill(); } ctx.fillStyle = '#F4F1DE'; ell(ctx, w * 0.8, h * 0.2, w * 0.1, w * 0.1); ctx.fill(); }
  // passport photo frame
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4; ctx.strokeRect(6, 6, w - 12, h - 12);
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
