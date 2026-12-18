// 🏃 Banana Dash: run through three lanes, jump the little things, dodge the big ones,
// grab coins and power-ups. The run passes through Banana Meadow, Lahore Bazaar, Moon Base
// and Cubehaven. Swipe up/down (or ▲ ▼) to change lanes, tap (or JUMP) to jump.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { Input } from '../../core/Input.js';
import { OUTLINE as OUT, ell, rr, text, cloud, star } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { drawPet } from '../../entities/Critters.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import { Track, PX_PER_M, themeAt, touching, LEVELS, starsFor } from './Track.js';
import { Quests } from '../../world/QuestLayer.js';
import { resultsOffers } from '../../ui/AdOffers.js';

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);
const LANE_Y = [322, 398, 474];
const DEPTH = [0.84, 0.92, 1];
const HX = 230; // where the hero runs on screen
const PLACE = {
  meadow: { name: 'Banana Meadow', icon: '🌼' }, lahore: { name: 'Lahore Bazaar', icon: '🪁' },
  moon: { name: 'Moon Base', icon: '🌙' }, cubehaven: { name: 'Cubehaven', icon: '🧱' },
  beach: { name: 'Banana Beach', icon: '🏖️' }, snow: { name: 'Frosty Town', icon: '❄️' },
};
const WORLDS = ['tour', 'meadow', 'lahore', 'beach', 'snow', 'moon', 'cubehaven'];
const POWER = { magnet: { icon: '🧲', name: 'Coin magnet', time: 8 }, bubble: { icon: '🫧', name: 'Bubble shield', time: 0 }, jet: { icon: '🚀', name: 'Banana jet', time: 4 }, double: { icon: '✨', name: 'Double coins', time: 8 } };

// 🔤 the daily letter hunt: find B-A-N-A-N-A on the track, a letter or two per run (no rush, it waits for you all day)
const WORD = 'BANANA';
const today = () => new Date().toISOString().slice(0, 10);
const hunt = () => { const d = D(); if (d.hunt?.day !== today()) d.hunt = { day: today(), got: 0 }; return d.hunt; };
const huntStr = h => WORD.split('').map((c, i) => i < h.got ? c : '_').join(' ');
const D = () => { const d = (Save.data.games.dash ||= { best: 0, runs: 0, coins: 0 }); d.levels ||= {}; d.level ||= 1; d.world ||= 'tour'; d.mode ||= 'level'; return d; };

export class DashScene {
  constructor(game, data = {}) { this.game = game; this.data = data; this.t = 0; this.state = 'idle'; this.parts = []; this.floats = []; }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('dash');
    this.onKey = e => this.key(e);
    addEventListener('keydown', this.onKey);
    if (this.data?.funrun) this.start({ mode: 'endless', world: 'lahore' });
    else this.menu();
  }

  // ---------- the start menu: levels or endless, and pick your world ----------
  menu() {
    this.state = 'menu'; this.hudNode?.remove(); this.hudNode = null; this.track = null;
    this.place = D().mode === 'level' ? LEVELS[Math.min(LEVELS.length, D().level) - 1].world : D().world === 'tour' ? 'meadow' : D().world;
    const d = D();
    const total = Object.values(d.levels).reduce((a, b) => a + b, 0);
    const lvCard = lv => { const st = d.levels[lv.n] || 0; return `<button class="dl-lv ${lv.n === d.level ? 'cur' : ''} ${st ? 'done' : ''}" data-lv="${lv.n}"><b>${lv.n}</b><span>${PLACE[lv.world].icon}</span><small>${lv.goal} m</small><i>${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</i></button>`; };
    const wCard = w => `<button class="dl-w ${d.world === w ? 'on' : ''}" data-w="${w}"><span>${w === 'tour' ? '🌍' : PLACE[w].icon}</span><small>${w === 'tour' ? 'World Tour' : esc(PLACE[w].name)}</small></button>`;
    const cur = LEVELS[Math.min(LEVELS.length, d.level) - 1];
    const node = el(`<div class="screen overlay"><div class="panel has-close dash-menu">
      <button class="close-x" aria-label="Close">✕</button>
      <h2>🏃 Banana Dash</h2>
      <p class="muted">Best run ${d.best} m · ⭐ ${total}/${LEVELS.length * 3} level stars</p>
      <div class="dm-tabs"><button class="${d.mode === 'level' ? 'on' : ''}" data-mode="level">🏁 Levels</button><button class="${d.mode === 'endless' ? 'on' : ''}" data-mode="endless">♾️ Endless run</button></div>
      ${d.mode === 'level' ? `<div class="dl-grid">${LEVELS.map(lvCard).join('')}</div>
        <p class="dm-goal">Level ${cur.n}: reach the 🏁 at <b>${cur.goal} m</b> in ${PLACE[cur.world].icon} ${esc(PLACE[cur.world].name)}. ⭐ finish · ⭐ ${cur.coins} coins · ⭐ no bumps</p>
        <button class="btn big green" data-a="go">▶ ${d.levels[cur.n] ? 'Play' : d.level > 1 ? 'Continue' : 'Start'} level ${cur.n}</button>`
      : `<p class="dm-goal">Pick your world (World Tour visits them all):</p><div class="dl-worlds">${WORLDS.map(wCard).join('')}</div>
        <button class="btn big green" data-a="go">▶ Run!</button>`}
      <p class="dm-hunt">🔤 Today’s letter hunt: <b>${huntStr(hunt())}</b>${hunt().got >= 6 ? ' ✅' : ' (grab the floating letters!)'}</p>
    </div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      Audio.sfx('boop');
      if (b.classList.contains('close-x')) { UI.close(node); this.game.go(['title', 'hub', 'town'].includes(this.data.from) ? this.data.from : 'hub'); return; }
      if (b.dataset.mode) { d.mode = b.dataset.mode; Save.write(); UI.close(node); this.menu(); return; }
      if (b.dataset.lv) { d.level = +b.dataset.lv; Save.write(); UI.close(node); this.menu(); return; }
      if (b.dataset.w) { d.world = b.dataset.w; Save.write(); UI.close(node); this.menu(); return; }
      if (b.dataset.a === 'go') { UI.close(node); Audio.sfx('chime'); this.start(d.mode === 'level' ? { mode: 'level', level: d.level } : { mode: 'endless', world: d.world }); }
    });
    UI.overlay(node);
  }

  exit() {
    this.exited = true;
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove();
    UI.clear();
  }

  start(cfg = this.cfg || { mode: 'endless', world: 'tour' }) {
    this.cfg = cfg;
    this.lv = cfg.mode === 'level' ? LEVELS[cfg.level - 1] : null;
    const fixed = this.lv ? this.lv.world : cfg.world !== 'tour' ? cfg.world : null;
    this.fixed = fixed;
    this.hits = 0; this.combo = 0; this.comboT = 0;
    const tune = AgeMode.tune('dash');
    this.tune = { speed: tune.speed || 1, lives: tune.lives || 1 };
    this.little = AgeMode.id === 'little';
    this.track = new Track((Date.now() & 0xffff) + 1, { gapMul: this.little ? 1.35 : AgeMode.id === 'pro' ? 0.88 : 1, little: this.little, theme: fixed, goalM: this.lv?.goal || 0 });
    this.v = 330 * this.tune.speed; this.vMax = 780 * this.tune.speed;
    this.dist = 0; this.lane = 1; this.laneF = 1; this.z = 0; this.vz = 0;
    this.lives = this.tune.lives; this.invuln = 0; this.stumble = 0;
    this.coins = 0; this.paid = 0; this.revived = false; this.power = {}; this.bubble = false; this.letterAt = 60 + Math.random() * 60; this.letter = null;
    this.funrun = !!this.data?.funrun;
    this.place = this.funrun ? 'lahore' : fixed || 'meadow'; this.parts = []; this.floats = [];
    this.count = FAST ? 0 : 2.4; this.state = 'count';
    this.buildHud();
    this.hint(this.lv ? `🏁 Level ${this.lv.n}: run ${this.lv.goal} m!` : this.little ? '▲ ▼ to change lanes · JUMP over little things!' : 'Swipe ↑ ↓ to change lanes · tap to jump', 3.5);
  }

  // ---------- controls ----------
  key(e) {
    if (e.target instanceof HTMLInputElement) return;
    const k = e.key;
    if (k === 'Escape' || k === 'p' || k === 'P') { this.pause(); return; }
    if (this.state !== 'run' && this.state !== 'count') return;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') { this.move(-1); e.preventDefault(); }
    if (k === 'ArrowDown' || k === 's' || k === 'S') { this.move(1); e.preventDefault(); }
    if (k === ' ' || k === 'ArrowRight' || k === 'd' || k === 'D') { this.jump(); e.preventDefault(); }
  }
  move(d) {
    const n = Math.max(0, Math.min(2, this.lane + d));
    if (n !== this.lane) { this.lane = n; Audio.sfx('whoosh'); }
  }
  jump() {
    if (this.state !== 'run' || this.z > 2 || this.power.jet > 0) return;
    this.vz = this.place === 'moon' ? 640 : 720; Audio.sfx('jump');
  }

  buildHud() {
    this.hudNode?.remove();
    const big = Save.data.settings.bigButtons || this.little;
    this.hudNode = el(`<div class="dash-hud ${big ? 'big' : ''}">
      <div class="d-top"><span class="d-lives ${this.tune.lives > 5 ? 'hidden' : ''}"></span><span class="d-m"><b>0 m</b><small>${D().best ? `Best ${D().best} m` : 'Go go go!'}</small></span><span class="d-coins">🪙 <b>0</b></span><span class="d-power hidden"></span><span class="grow"></span><button class="d-pause" aria-label="Pause">⏸</button></div>
      ${this.lv ? '<div class="d-prog"><i></i><span>🏁</span></div>' : ''}
      <div class="d-combo"></div>
      <div class="d-msg"></div>
      <button class="d-btn up" data-b="up" aria-label="Lane up">▲</button><button class="d-btn down" data-b="down" aria-label="Lane down">▼</button>
      <button class="d-btn jump" data-b="jump" aria-label="Jump">⤴<small>JUMP</small></button>
    </div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    this.hudNode.querySelector('.d-pause').onclick = () => this.pause();
    for (const b of this.hudNode.querySelectorAll('.d-btn')) {
      b.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (Save.data.settings.vibration) Platform.haptic('light');
        if (b.dataset.b === 'up') this.move(-1); else if (b.dataset.b === 'down') this.move(1); else this.jump();
      });
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
    this.$ = { lives: this.hudNode.querySelector('.d-lives'), m: this.hudNode.querySelector('.d-m b'), coins: this.hudNode.querySelector('.d-coins b'), power: this.hudNode.querySelector('.d-power'), msg: this.hudNode.querySelector('.d-msg'), prog: this.hudNode.querySelector('.d-prog i'), combo: this.hudNode.querySelector('.d-combo') };
    this.refreshHud(true);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  refreshHud(all) {
    const $ = this.$; if (!$) return;
    const m = this.metres();
    if (all || this._m !== m) { this._m = m; $.m.textContent = this.lv ? `${m} / ${this.lv.goal} m` : `${m} m`; if ($.prog) $.prog.style.width = Math.min(100, m / this.lv.goal * 100) + '%'; }
    const cb = this.combo >= 5 ? `🔥 x${this.combo}` : '';
    if (all || this._cb !== cb) { this._cb = cb; $.combo.textContent = cb; $.combo.classList.toggle('on', !!cb); }
    if (all || this._c !== this.coins) { this._c = this.coins; $.coins.textContent = this.coins; }
    const lv = '❤️'.repeat(Math.max(0, this.lives)) + (this.bubble ? '🫧' : '');
    if (all || this._l !== lv) { this._l = lv; $.lives.textContent = lv || '💔'; }
    const p = Object.entries(this.power).filter(([, v]) => v > 0).map(([k, v]) => `${POWER[k].icon} ${Math.ceil(v)}`).join(' ');
    if (all || this._p !== p) { this._p = p; $.power.textContent = p; $.power.classList.toggle('hidden', !p); }
  }
  hint(msg, secs = 2.2) {
    if (!this.$) return;
    this.$.msg.textContent = msg; this.$.msg.classList.add('on');
    clearTimeout(this._hintT); this._hintT = setTimeout(() => this.$?.msg.classList.remove('on'), secs * 1000);
  }

  metres() { return Math.floor(this.dist / PX_PER_M); }

  // ---------- the run ----------
  update(dt) {
    this.t += dt;
    dt = Math.min(dt, 1 / 30);
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.life -= dt; }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const f of this.floats) { f.y -= 40 * dt; f.life -= dt; }
    this.floats = this.floats.filter(f => f.life > 0);
    if (this.state === 'count') { this.count -= dt; if (this.count <= 0) { this.state = 'run'; Audio.sfx('chime'); } this.handleTouch(); return; }
    if (this.state !== 'run') return;
    this.handleTouch();

    this.v = Math.min(this.vMax, this.v + 6 * this.tune.speed * dt);
    const speed = this.v * (this.stumble > 0 ? 0.55 : 1) * (this.power.jet > 0 ? 1.35 : 1);
    this.dist += speed * dt;
    this.stumble -= dt; this.invuln -= dt;
    for (const k in this.power) this.power[k] = Math.max(0, this.power[k] - dt);
    // lanes and jumping
    this.laneF += Math.sign(this.lane - this.laneF) * Math.min(Math.abs(this.lane - this.laneF), 9 * dt);
    const g = this.place === 'moon' ? 1700 : 2600;
    if (this.power.jet > 0) { this.z += (100 - this.z) * Math.min(1, 6 * dt); this.vz = 0; }
    else if (this.z > 0 || this.vz > 0) { this.vz -= g * dt; this.z = Math.max(0, this.z + this.vz * dt); if (this.z === 0) this.vz = 0; }
    // new place?
    const pl = this.funrun ? 'lahore' : this.fixed || themeAt(this.metres());
    if (pl !== this.place) { this.place = pl; this.hint(`${PLACE[pl].icon} Welcome to ${PLACE[pl].name}!`); Audio.sfx('twinkle'); }
    // 🏁 level finish line
    if (this.lv && this.metres() >= this.lv.goal) { this.win(); return; }
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    // build the track ahead, forget what's behind
    const hx = this.dist + HX;
    this.track.fill(this.dist + this.game.view.w + 300, this.v);
    this.track.prune(this.dist - 200);
    // 🔤 now and then, the next letter of today's hunt floats on the track
    if (this.letter?.gone || (this.letter && this.letter.x < this.dist - 100)) this.letter = null;
    if (!this.letter && hunt().got < WORD.length && this.metres() >= this.letterAt) {
      const lx = this.dist + this.game.view.w + 260, free = [0, 1, 2].filter(l => !this.track.items.some(o => !o.gone && o.kind !== 'coin' && o.lane === l && Math.abs(o.x - lx) < 120));
      if (free.length) { this.letter = { kind: 'letter', ch: WORD[hunt().got], lane: free[Math.floor(Math.random() * free.length)], x: lx, w: 30, theme: this.place }; this.track.items.push(this.letter); }
      this.letterAt = this.metres() + 140 + Math.random() * 120;
    }
    // what did we touch?
    const hero = { x: hx, lane: Math.round(this.laneF), z: this.z };
    if (this.power.magnet > 0 || this.power.jet > 0) for (const o of touching(this.track.items, hero, 150)) if (o.kind === 'coin') this.grab(o);
    for (const o of touching(this.track.items, hero)) {
      if (o.kind === 'coin') this.grab(o);
      else if (o.kind === 'power') this.powerUp(o);
      else if (o.kind === 'letter') this.grabLetter(o);
      else this.hit(o);
    }
    this.refreshHud();
  }

  handleTouch() {
    for (const s of Input.swipes) {
      if (Math.abs(s.dy) > Math.abs(s.dx)) this.move(s.dy < 0 ? -1 : 1);
      else if (s.dx > 0) this.jump();
    }
    if (Input.taps.length) this.jump();
  }

  grab(o) {
    o.gone = true; this.coins += this.power.double > 0 ? 2 : 1;
    this.combo++; this.comboT = 0.9;
    if (this.combo % 10 === 0) { this.coins += 5; this.floats.push({ x: HX + 30, y: 210, txt: `🔥 Combo x${this.combo}! +5`, life: 1.1 }); Audio.sfx('twinkle'); }
    if (this.t - (this._coinT || 0) > 0.06) { Audio.sfx('coin'); this._coinT = this.t; }
    const s = DEPTH[o.lane];
    this.burst(o.x - this.dist, LANE_Y[o.lane] - (o.z || 0) * s - 20 * s, 5, ['#FFE066', '#FFFFFF'], 120);
  }

  grabLetter(o) {
    o.gone = true; const h = hunt(); h.got = Math.min(WORD.length, h.got + 1);
    Audio.sfx('twinkle'); Platform.haptic('light');
    this.floats.push({ x: HX + 40, y: 190, txt: `🔤 ${huntStr(h)}`, life: 1.6 });
    if (h.got === WORD.length) { const d = D(); d.words = (d.words || 0) + 1; Economy.add(60); Audio.sfx('fanfare'); this.floats.push({ x: HX + 40, y: 150, txt: '🍌 B-A-N-A-N-A! +60 🪙', life: 2.2 }); }
    Save.write();
  }

  powerUp(o) {
    o.gone = true; Audio.sfx('powerup'); Platform.haptic('light');
    const P = POWER[o.power];
    if (o.power === 'bubble') this.bubble = true; else this.power[o.power] = P.time;
    this.hint(`${P.icon} ${P.name}!`);
  }

  hit(o) {
    const sx = o.x - this.dist, y = LANE_Y[o.lane];
    if (this.power.jet > 0) { o.gone = true; Audio.sfx('crunch'); this.burst(sx, y - 30, 14, ['#FFB35A', '#FFE066', '#8B5A2B'], 300); return; }
    if (this.invuln > 0) return;
    if (this.bubble) { this.bubble = false; this.invuln = 1; Audio.sfx('pop'); this.burst(HX, y - 40, 14, ['#BFEFFF', '#FFFFFF'], 260); this.hint('🫧 Pop! The bubble saved you'); return; }
    Audio.sfx('bonk'); Platform.haptic('medium'); this.hits++; this.combo = 0;
    this.burst(HX + 10, y - 40, 10, ['#FFFFFF', '#FFD84D'], 220);
    this.stumble = 0.8; this.invuln = 1.6;
    if (this.tune.lives > 5) { this.floats.push({ x: HX, y: y - 90, txt: 'Oops! 💫', life: 1 }); return; } // Little mode never ends
    this.lives--;
    if (this.lives <= 0) this.end('bonk');
    else this.hint('💫 Ouch! Careful!');
  }

  burst(x, y, n, cols, sp) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = sp * (0.4 + Math.random() * 0.6); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: 0.5 + Math.random() * 0.3, c: cols[i % cols.length] }); }
  }

  pause() {
    if (this.state !== 'run' && this.state !== 'count') return;
    const was = this.state; this.state = 'pause';
    const node = el(`<div class="screen overlay"><div class="panel center"><h2>⏸ Paused</h2>
      <div class="row col"><button class="btn green" data-a="resume">▶ Keep running</button><button class="btn" data-a="restart">🔁 Start again</button><button class="btn" data-a="menu">🗺️ Dash menu</button><button class="btn ghost" data-a="end">🏁 End run</button></div></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      UI.close(node); Audio.sfx('boop');
      if (a === 'resume') this.state = was;
      if (a === 'restart') this.start();
      if (a === 'menu') { this.state = 'over'; this.menu(); }
      if (a === 'end') { this.state = 'run'; this.end('quit'); }
    });
    UI.overlay(node);
  }

  end(reason) {
    if (this.state === 'over') return;
    this.state = 'over';
    const m = this.metres(), d = D();
    const newBest = m > d.best;
    const fresh = this.coins - this.paid; this.paid = this.coins;   // after a "📺 Keep going", only the new coins
    if (!this.revived) d.runs++; d.coins += fresh; if (newBest) d.best = m;
    if (fresh) Economy.add(fresh);
    if (this.funrun) { const L = ((Save.data.games ||= {}).lahore ||= {}); L.funrun = Math.max(L.funrun || 0, m); Quests.event({ type: 'game', id: 'funrun' }); }
    Save.write();
    if (newBest && AgeMode.id === 'pro') Platform.gameCenter.submitScore('cab.dash.best', m);
    Audio.sfx(newBest ? 'fanfare' : 'chime');
    const node = el(`<div class="screen overlay"><div class="panel center rally-results dash-results">
      <h2>${this.funrun ? '🏃 Lahore Fun Run!' : reason === 'bonk' ? '💫 Bonk!' : '🏁 Run over'}</h2>${this.funrun ? '<p>The crowd cheers and a volunteer hands you a cup of pani (water). Shabash!</p>' : ''}
      <div class="r-big">${m} m</div>
      ${newBest ? '<div class="tag best">⭐ NEW BEST! ⭐</div>' : `<p class="muted">Your best: ${d.best} m</p>`}
      <p class="r-stats">🪙 +${this.coins} &nbsp; ${PLACE[this.place].icon} reached ${esc(PLACE[this.place].name)}</p>
      <div class="row"><button class="btn green" data-a="again">🔁 ${this.lv ? 'Try again' : 'Run again'}</button><button class="btn" data-a="menu">🗺️ Dash menu</button><button class="btn ghost" data-a="back">${backLabel(this.data.from)}</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      UI.close(node); Audio.sfx('boop');
      if (a === 'again') this.start();
      if (a === 'menu') this.menu();
      if (a === 'back') this.game.go(['title', 'hub', 'town'].includes(this.data.from) ? this.data.from : 'hub');
    });
    resultsOffers(node, { coins: fresh, revive: reason === 'bonk' && !this.revived && !this.funrun ? { label: 'Keep running! One more life', go: () => this.revive() } : null });
    setTimeout(() => !this.exited && UI.overlay(node), FAST ? 50 : 700);
  }

  // 📺 a watched video: one more life, a moment to get ready, and off you go again
  revive() {
    this.revived = true; this.lives = 1; this.invuln = 2.5; this.stumble = 0; this.state = 'run';
    Audio.sfx('powerup'); this.hint('💪 One more life! Go go go!');
  }

  // 🏁 level complete: stars, coins, and the next level is saved
  win() {
    if (this.state === 'over') return;
    this.state = 'over';
    const lv = this.lv, d = D(), st = starsFor(lv, this.coins, this.hits), before = d.levels[lv.n] || 0;
    d.levels[lv.n] = Math.max(before, st);
    if (lv.n === d.level && lv.n < LEVELS.length) d.level = lv.n + 1;
    d.runs++; d.coins += this.coins - this.paid; const m = this.metres(); if (m > d.best) d.best = m;
    const bonus = 10 * st; Economy.add(this.coins - this.paid + bonus); this.paid = this.coins;
    Save.write();
    Audio.sfx('fanfare'); Platform.haptic('success');
    this.burst(HX + 40, 200, 30, ['#FFE066', '#FF6B8B', '#7FE3FF', '#7FD17A'], 420);
    const next = LEVELS[lv.n];
    const node = el(`<div class="screen overlay"><div class="panel center rally-results dash-results">
      <h2>🏁 Level ${lv.n} complete!</h2>
      <div class="r-big dash-stars">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</div>
      <p class="r-stats">🪙 +${this.coins} · 🎁 star bonus +${bonus}${st > before && before ? ' · new record!' : ''}</p>
      <p class="muted">${this.coins >= lv.coins ? '✅' : '◻️'} ${lv.coins} coins · ${this.hits === 0 ? '✅' : '◻️'} no bumps</p>
      <div class="row">${next ? `<button class="btn green" data-a="next">▶ Level ${next.n}</button>` : '<p class="tag best">🏆 You finished every level!</p>'}<button class="btn" data-a="again">🔁 Again</button><button class="btn ghost" data-a="menu">🗺️ Dash menu</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      UI.close(node); Audio.sfx('boop');
      if (a === 'next') this.start({ mode: 'level', level: next.n });
      if (a === 'again') this.start();
      if (a === 'menu') this.menu();
    });
    setTimeout(() => !this.exited && UI.overlay(node), FAST ? 50 : 600);
  }

  // ---------- drawing ----------
  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h, t = this.t, d = this.dist || 0;
    drawBackdrop(ctx, this.place || 'meadow', W, H, d, t);
    if (!this.track) return;
    const hl = Math.round(this.laneF);
    for (let lane = 0; lane < 3; lane++) {
      for (const o of this.track.items) {
        if (o.gone || o.lane !== lane) continue;
        const sx = o.x - d;
        if (sx < -120 || sx > W + 120) continue;
        drawItem(ctx, o, sx, LANE_Y[lane], DEPTH[lane], t);
      }
      if (lane === hl) this.drawHero(ctx);
    }
    if (this.lv) { const fx = this.lv.goal * PX_PER_M + HX - d; if (fx > -60 && fx < W + 60) drawFinish(ctx, fx, t); }
    for (const p of this.parts) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.c; ell(ctx, p.x, p.y, 4, 4); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (const f of this.floats) text(ctx, f.txt, f.x, f.y, { size: 22 });
    if (this.state === 'count') text(ctx, this.count > 1.6 ? '3' : this.count > 0.8 ? '2' : '1', W / 2, H * 0.4, { size: 90, color: '#FFE066', width: 8 });
  }

  drawHero(ctx) {
    const s = Save.data, t = this.t;
    const i = Math.floor(this.laneF), f = this.laneF - i;
    const y = LANE_Y[i] + ((LANE_Y[i + 1] ?? LANE_Y[i]) - LANE_Y[i]) * f;
    const k = DEPTH[i] + ((DEPTH[i + 1] ?? DEPTH[i]) - DEPTH[i]) * f;
    ctx.fillStyle = 'rgba(40,20,0,.2)'; ell(ctx, HX, y, 22 * k * (1 - Math.min(0.5, this.z / 250)), 5 * k); ctx.fill();
    if (s.pets.active) drawPet(ctx, s.pets.active, HX - 62 * k, y - Math.abs(Math.sin(t * 9)) * 6, t, { facing: 1, scale: 0.6 * k, anim: 'walk' });
    if (this.power.jet > 0) { for (let j = 0; j < 3; j++) { ctx.fillStyle = ['#FF8A3D', '#FFE066', '#FFFFFF'][j]; ell(ctx, HX - 4, y - this.z * k + 8 + j * 6 + Math.random() * 4, 9 - j * 2, 14 - j * 3); ctx.fill(); } }
    const blink = this.invuln > 0 && Math.floor(this.t * 12) % 2 === 0;
    if (s.hero) drawCharacter(ctx, s.hero, { x: HX, y: y - this.z * k, scale: 0.72 * k, t, anim: this.state === 'count' ? 'idle' : this.z > 2 ? 'jump' : 'run', facing: 1, cos: s.cosmetics.equipped, shadow: false, alpha: blink ? 0.35 : 1 });
    if (this.bubble) { ctx.strokeStyle = 'rgba(150,220,255,.9)'; ctx.fillStyle = 'rgba(190,240,255,.25)'; ctx.lineWidth = 3; ell(ctx, HX, y - this.z * k - 40 * k, 46 * k, 52 * k); ctx.fill(); ctx.stroke(); }
    if (this.power.magnet > 0) { ctx.strokeStyle = `rgba(255,90,90,${0.3 + 0.2 * Math.sin(this.t * 8)})`; ctx.lineWidth = 2; ell(ctx, HX, y - 40 * k, 70, 70); ctx.stroke(); }
  }
}

// ---------- places ----------
function drawFinish(ctx, x, t) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  // a checkered strip across all three lanes
  for (let l = 0; l < 3; l++) for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#fff' : '#3B2A1E'; ctx.fillRect(x - 8 + (Math.floor(k / 2) % 2) * 0, LANE_Y[l] - 36 + k * 13, 8, 13); ctx.fillStyle = k % 2 ? '#3B2A1E' : '#fff'; ctx.fillRect(x, LANE_Y[l] - 36 + k * 13, 8, 13); }
  // a banner on two poles
  const top = LANE_Y[0] - 150;
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 70, top, 8, 116); ctx.strokeRect(x - 70, top, 8, 116); ctx.fillRect(x + 62, top, 8, 116); ctx.strokeRect(x + 62, top, 8, 116);
  const wave = Math.sin(t * 4) * 3;
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#3B2A1E'; ctx.fillRect(x - 62 + i * 9, top + 2 + j * 9 + Math.sin(t * 4 + i * 0.5) * 2, 9, 9); }
  ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.font = '900 24px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeText('FINISH', x + 4, top - 16 + wave); ctx.fillText('FINISH', x + 4, top - 16 + wave);
}

const SKY = {
  beach: ['#6FD0FF', '#E6F8FF'], snow: ['#A9CBEA', '#EEF6FF'],
  meadow: ['#8FD3FF', '#E3F6FF'], lahore: ['#FFB877', '#FFE7C2'], moon: ['#0E1433', '#2B2F5E'], cubehaven: ['#7EC8FF', '#CDEBFF'],
};
const ROAD = {
  beach: ['#F2D58A', '#F7E3A8', '#EED39A'], snow: ['#FFFFFF', '#EEF4FB', '#DFEAF5'],
  meadow: ['#8ED66B', '#E9C88A', '#DDB877'], lahore: ['#C98A5A', '#E7B48A', '#D9A27A'],
  moon: ['#9AA0B8', '#C9CCDB', '#B5B9CC'], cubehaven: ['#6FBF4A', '#A7794A', '#946A40'],
};

function drawBackdrop(ctx, place, W, H, d, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, SKY[place][0]); g.addColorStop(1, SKY[place][1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (place === 'moon') {
    for (let i = 0; i < 40; i++) { const x = ((i * 97 - d * 0.03) % W + W) % W, y = (i * 53) % 240; ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.5 * Math.abs(Math.sin(t + i))})`; ctx.fillRect(x, y, 2, 2); }
    ctx.fillStyle = '#5EA8FF'; ell(ctx, W * 0.82, 70, 34, 34); ctx.fill(); ctx.fillStyle = '#7FD17A'; ell(ctx, W * 0.82 - 8, 64, 14, 10); ctx.fill(); ell(ctx, W * 0.82 + 12, 80, 9, 7); ctx.fill();
  } else {
    ctx.fillStyle = '#FFE680'; ell(ctx, W * 0.86, 62, 30, 30); ctx.fill();
    for (let i = 0; i < 4; i++) { const x = ((i * 290 - d * 0.08) % (W + 300) + W + 300) % (W + 300) - 150; if (place === 'cubehaven') { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(x, 40 + (i % 2) * 40, 90, 22); ctx.fillRect(x + 20, 26 + (i % 2) * 40, 50, 16); } else cloud(ctx, x, 50 + (i % 2) * 36, 0.8); }
  }
  // far layer
  const far = d * 0.2;
  ctx.fillStyle = { meadow: '#A8E6A1', lahore: '#D99A72', moon: '#3E4475', cubehaven: '#8FD16B', beach: '#3FB3E8', snow: '#FFFFFF' }[place];
  if (place === 'beach') {
    ctx.fillRect(0, 200, W, 90);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const x = ((i * 120 - far * 0.6 + t * 20) % (W + 120) + W + 120) % (W + 120) - 60, y = 215 + (i % 3) * 22; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10, y - 5, x + 20, y); ctx.stroke(); }
    // a little sailing boat and a jumping fish
    const bx = ((W * 0.7 - far * 0.3) % (W + 200) + W + 200) % (W + 200) - 100;
    ctx.fillStyle = '#A0703C'; ctx.beginPath(); ctx.moveTo(bx - 22, 222); ctx.lineTo(bx + 22, 222); ctx.lineTo(bx + 14, 232); ctx.lineTo(bx - 16, 232); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(bx, 220); ctx.lineTo(bx, 186); ctx.lineTo(bx + 18, 218); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#F2D58A'; ctx.fillRect(0, 270, W, 20);
  } else if (place === 'snow') {
    ctx.fillStyle = '#C9DDF0';
    ctx.beginPath(); ctx.moveTo(0, 290); for (let x = -(far % 260) - 260; x < W + 260; x += 260) { ctx.lineTo(x + 130, 150 + Math.abs(Math.sin((x + far) * 0.003)) * 40); ctx.lineTo(x + 260, 290); } ctx.lineTo(W, 290); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let x = -(far % 260) - 260; x < W + 260; x += 260) { const py = 150 + Math.abs(Math.sin((x + far) * 0.003)) * 40; ctx.beginPath(); ctx.moveTo(x + 130, py); ctx.lineTo(x + 100, py + 40); ctx.lineTo(x + 160, py + 40); ctx.closePath(); ctx.fill(); }
  } else if (place === 'lahore') {
    // a skyline of domes and minarets
    for (let i = -1; i < W / 180 + 2; i++) {
      const x = i * 180 - (far % 180), k = ((i + Math.floor(far / 180)) % 3 + 3) % 3;
      ctx.fillRect(x + 20, 200, 140, 90);
      ctx.beginPath(); ctx.arc(x + 90, 200, 38 + k * 6, Math.PI, 0); ctx.fill();
      ctx.fillRect(x + 8, 150 - k * 10, 12, 140); ctx.fillRect(x + 160, 150 - k * 10, 12, 140);
      ctx.beginPath(); ctx.arc(x + 14, 150 - k * 10, 9, Math.PI, 0); ctx.arc(x + 166, 150 - k * 10, 9, Math.PI, 0); ctx.fill();
    }
    // kites!
    ['#FF5D8F', '#4FC3F7', '#FFD84D', '#7FD17A'].forEach((c, i) => {
      const x = ((i * 260 + 80 - d * 0.05) % (W + 200) + W + 200) % (W + 200) - 100, y = 70 + (i % 2) * 50 + Math.sin(t * 1.5 + i) * 10;
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x + 12, y); ctx.lineTo(x, y + 16); ctx.lineTo(x - 12, y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(80,60,40,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + 16); ctx.quadraticCurveTo(x - 20, y + 60, x - 40, y + 140); ctx.stroke();
    });
  } else if (place === 'cubehaven') {
    for (let x = -(far % 40) - 40; x < W + 40; x += 40) { const k = Math.floor((x + far) / 40); const h = 3 + Math.abs(Math.sin(k * 0.7)) * 4 | 0; ctx.fillRect(x, 290 - h * 22, 41, h * 22); }
  } else {
    ctx.beginPath(); ctx.moveTo(0, 290);
    for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, 230 - Math.sin((x + far) * 0.008) * 30 - Math.sin((x + far) * 0.021) * 12);
    ctx.lineTo(W, 290); ctx.fill();
  }
  // mid layer: trees / awnings / domes / block trees
  const mid = d * 0.5;
  for (let i = -1; i < W / 150 + 2; i++) {
    const x = i * 150 - (mid % 150), k = ((i + Math.floor(mid / 150)) % 4 + 4) % 4;
    if (place === 'beach') {
      if (k % 2 === 0) { ctx.strokeStyle = '#8A5A2B'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + 50, 290); ctx.quadraticCurveTo(x + 58, 260, x + 52, 232); ctx.stroke(); ctx.fillStyle = '#3FAE5A'; for (let j = 0; j < 5; j++) { const a = -Math.PI / 2 + (j - 2) * 0.6; ell(ctx, x + 52 + Math.cos(a) * 18, 232 + Math.sin(a) * 10, 20, 6, a); ctx.fill(); } }
      else { const c = ['#FF6B6B', '#6BB8FF', '#FFD84D', '#B79CFF'][k]; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 70, 290); ctx.lineTo(x + 70, 252); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 70, 256, 28, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 70, 228); ctx.lineTo(x + 56, 256); ctx.lineTo(x + 84, 256); ctx.fill(); }
    }
    else if (place === 'snow') { ctx.fillStyle = '#2F7D4A'; ctx.beginPath(); ctx.moveTo(x + 70, 210); ctx.lineTo(x + 44, 290); ctx.lineTo(x + 96, 290); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 70, 210); ctx.lineTo(x + 60, 238); ctx.lineTo(x + 80, 238); ctx.closePath(); ctx.fill(); if (k === 2) { ctx.fillStyle = '#E25C5C'; ctx.fillRect(x + 100, 250, 46, 40); ctx.fillStyle = '#fff'; ctx.fillRect(x + 96, 244, 54, 8); ctx.fillStyle = '#FFE680'; ctx.fillRect(x + 114, 262, 14, 12); } }
    else if (place === 'meadow') { ctx.fillStyle = '#8A5A2B'; ctx.fillRect(x + 40, 240, 10, 50); ctx.fillStyle = k % 2 ? '#5DBB63' : '#7FD17A'; ell(ctx, x + 45, 232, 30, 26); ctx.fill(); }
    else if (place === 'lahore') { const c = ['#E25C5C', '#2BB5A9', '#F2A93B', '#8E6CD8'][k]; ctx.fillStyle = '#F4E3C3'; ctx.fillRect(x + 10, 236, 120, 54); for (let j = 0; j < 6; j++) { ctx.fillStyle = j % 2 ? '#fff' : c; ctx.fillRect(x + 10 + j * 20, 228, 20, 14); } }
    else if (place === 'moon') { ctx.fillStyle = '#C9CCDB'; ell(ctx, x + 70, 288, 50, 22, 0); ctx.fill(); if (k === 1) { ctx.fillStyle = '#E8EAF4'; ctx.beginPath(); ctx.arc(x + 70, 270, 26, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#7FE3FF'; ctx.fillRect(x + 62, 254, 16, 8); } }
    else { ctx.fillStyle = '#8B5A2B'; ctx.fillRect(x + 60, 246, 14, 44); ctx.fillStyle = '#4FA33A'; ctx.fillRect(x + 40, 206, 54, 44); }
  }
  // the three lanes
  const [top, a, b] = ROAD[place];
  ctx.fillStyle = top; ctx.fillRect(0, 286, W, 10);
  for (let l = 0; l < 3; l++) { ctx.fillStyle = l % 2 ? b : a; ctx.fillRect(0, LANE_Y[l] - 36, W, 78); }
  ctx.fillStyle = top; ctx.fillRect(0, LANE_Y[2] + 42, W, H);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let l = 0; l < 2; l++) for (let x = -(d % 80); x < W; x += 80) ctx.fillRect(x, LANE_Y[l] + 40, 40, 4);
  if (place === 'moon') for (let x = -(d % 230); x < W; x += 230) { ctx.fillStyle = 'rgba(80,85,120,.25)'; ell(ctx, x + 60, LANE_Y[1] + 30, 24, 7); ctx.fill(); }
  if (place === 'snow') { ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 50; i++) { const x = ((i * 89 - d * 0.3 + Math.sin(t + i) * 20) % W + W) % W, y = ((i * 61 + t * 50) % H); ell(ctx, x, y, 2.5, 2.5); ctx.fill(); } }
  if (place === 'cubehaven') { ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2; for (let x = -(d % 40); x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 286); ctx.lineTo(x, LANE_Y[2] + 42); ctx.stroke(); } }
}

// ---------- things on the track ----------
function drawItem(ctx, o, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  if (o.kind === 'coin') {
    const z = o.z || 0, w = Math.abs(Math.cos(t * 5 + o.x * 0.01));
    ctx.fillStyle = '#FFC233'; ell(ctx, 0, -20 - z, 11 * Math.max(0.2, w), 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE680'; ell(ctx, -2 * w, -22 - z, 4 * w, 5); ctx.fill();
  } else if (o.kind === 'power') {
    const b = Math.sin(t * 4) * 5;
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ell(ctx, 0, -40 + b, 22, 22); ctx.fill(); ctx.strokeStyle = '#FFB35A'; ctx.stroke();
    ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(POWER[o.power].icon, 0, -39 + b);
  } else if (o.kind === 'letter') {
    const b = Math.sin(t * 4 + 1) * 5;
    ctx.fillStyle = '#FFE06B'; ell(ctx, 0, -42 + b, 22, 22); ctx.fill(); ctx.strokeStyle = '#E8A21A'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#7A4A10'; ctx.font = '800 26px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.ch, 0, -40 + b);
  } else if (o.kind === 'low') LOW[o.theme](ctx, t);
  else TALL[o.theme](ctx, t);
  ctx.restore();
}

const box = (ctx, x, y, w, h, c, r = 4) => { ctx.fillStyle = c; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.stroke(); };
const wheel = (ctx, x, y, r) => { ctx.fillStyle = '#3B2A1E'; ell(ctx, x, y, r, r); ctx.fill(); ctx.fillStyle = '#B9C3D1'; ell(ctx, x, y, r * 0.4, r * 0.4); ctx.fill(); };

const LOW = {
  beach(ctx) { // a sandcastle with a flag
    box(ctx, -22, -20, 44, 20, '#F0CF7E', 2); box(ctx, -12, -34, 24, 14, '#F0CF7E', 2);
    ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -46); ctx.stroke(); ctx.fillStyle = '#FF6B6B'; ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(10, -42); ctx.lineTo(0, -38); ctx.fill();
  },
  snow(ctx) { // a friendly snowman
    ctx.fillStyle = '#fff'; ell(ctx, 0, -12, 16, 13); ctx.fill(); ctx.stroke(); ell(ctx, 0, -32, 11, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = OUT; ell(ctx, -4, -34, 1.5, 1.5); ctx.fill(); ell(ctx, 4, -34, 1.5, 1.5); ctx.fill();
    ctx.fillStyle = '#FF9F43'; ctx.beginPath(); ctx.moveTo(0, -31); ctx.lineTo(9, -30); ctx.lineTo(0, -29); ctx.fill();
    ctx.fillStyle = '#E25C5C'; ctx.fillRect(-10, -24, 20, 4);
  },
  meadow(ctx) { box(ctx, -20, -30, 40, 30, '#F2D16B', 8); ctx.strokeStyle = '#C9A23A'; ctx.beginPath(); ctx.moveTo(-14, -22); ctx.lineTo(14, -22); ctx.moveTo(-14, -12); ctx.lineTo(14, -12); ctx.stroke(); },
  lahore(ctx) { box(ctx, -21, -26, 42, 26, '#B07A45', 2); ['#FFB627', '#FF8A3D', '#FFD84D'].forEach((c, i) => { ctx.fillStyle = c; ell(ctx, -12 + i * 12, -30, 7, 6); ctx.fill(); }); },
  moon(ctx) { ctx.fillStyle = '#8D92AA'; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(-20, -30, 0, -32); ctx.quadraticCurveTo(22, -28, 22, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#767B94'; ell(ctx, -6, -16, 5, 4); ctx.fill(); },
  cubehaven(ctx) { box(ctx, -18, -32, 36, 32, '#946A40', 0); ctx.fillStyle = '#6FBF4A'; ctx.fillRect(-18, -32, 36, 9); ctx.strokeRect(-18, -32, 36, 32); },
};
const TALL = {
  beach(ctx, t) { // a stripy beach hut
    box(ctx, -28, -62, 56, 62, '#fff', 4);
    ['#6BB8FF', '#6BB8FF', '#6BB8FF'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-28 + 4 + i * 18, -60, 9, 58); });
    ctx.fillStyle = '#FF6B6B'; ctx.beginPath(); ctx.moveTo(-34, -60); ctx.lineTo(0, -84); ctx.lineTo(34, -60); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#A0703C'; rr(ctx, -9, -34, 18, 34, 3); ctx.fill(); ctx.stroke();
  },
  snow(ctx, t) { // a sledge piled with presents
    box(ctx, -32, -26, 64, 14, '#C9874A', 4); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-34, -4); ctx.lineTo(30, -4); ctx.quadraticCurveTo(42, -4, 40, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-24, -12); ctx.lineTo(-24, -4); ctx.moveTo(20, -12); ctx.lineTo(20, -4); ctx.stroke();
    [[-28, -54, 26, 28, '#E25C5C'], [0, -48, 24, 22, '#7FD17A'], [-14, -76, 22, 22, '#6BB8FF']].forEach(([x, y, w, h, c]) => { box(ctx, x, y, w, h, c, 2); ctx.fillStyle = '#FFD84D'; ctx.fillRect(x + w / 2 - 2, y, 4, h); });
  },
  meadow(ctx) { // a wooden fruit cart
    box(ctx, -30, -66, 60, 44, '#C9874A'); ctx.fillStyle = '#FFD84D'; for (let i = 0; i < 4; i++) { ell(ctx, -20 + i * 13, -70, 7, 6); ctx.fill(); }
    ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-30, -40); ctx.lineTo(30, -40); ctx.stroke(); wheel(ctx, -16, -12, 12); wheel(ctx, 16, -12, 12);
  },
  lahore(ctx, t) { // a bright little three-wheeler
    box(ctx, -32, -60, 64, 46, '#2BB5A9', 12); ctx.fillStyle = '#FFD84D'; rr(ctx, -36, -76, 72, 18, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E25C5C'; ctx.fillRect(-30, -36, 60, 6); ctx.fillStyle = '#BFEFFF'; rr(ctx, -24, -54, 22, 16, 4); ctx.fill(); ctx.stroke();
    wheel(ctx, -20, -12, 11); wheel(ctx, 22, -12, 11);
    ctx.fillStyle = '#FF5D8F'; ctx.beginPath(); ctx.moveTo(30, -76); ctx.lineTo(42, -86 + Math.sin(t * 6) * 3); ctx.lineTo(30, -70); ctx.fill();
  },
  moon(ctx, t) { // a parked moon rover with a dish
    box(ctx, -32, -44, 64, 26, '#E8EAF4', 8); wheel(ctx, -20, -12, 11); wheel(ctx, 20, -12, 11);
    ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, -70); ctx.stroke();
    ctx.fillStyle = '#C9CCDB'; ctx.beginPath(); ctx.arc(0, -72, 16, Math.PI * 0.1, Math.PI * 0.9, true); ctx.fill(); ctx.stroke();
    ctx.fillStyle = Math.sin(t * 6) > 0 ? '#FF5D5D' : '#7FE3FF'; ell(ctx, 18, -36, 4, 4); ctx.fill();
  },
  cubehaven(ctx) { // a stack of stone blocks
    for (const [x, y] of [[-30, -32], [0, -32], [-15, -64]]) { box(ctx, x, y, 30, 32, '#A3A8AE', 0); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x + 6, y + 8, 8, 6); ctx.fillRect(x + 16, y + 18, 9, 6); }
  },
};
