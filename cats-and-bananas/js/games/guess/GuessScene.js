// 🖍️ Draw & Guess Party: 2–8 players, one device. The artist peeks at a secret word and
// draws it; everyone else shouts out guesses. When someone gets it, the artist taps their
// name. No typing, no chat, no internet: just a lot of noise and laughing.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, rr, text, star } from '../../core/Renderer.js';
import { DEFAULT_CAT, DEFAULT_CHICKEN, drawCharacter } from '../../entities/Character.js';
import { UI, el, esc, confirmPanel } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import { paintStrokes } from '../doodle/DoodleArt.js';
import { COLORS } from '../doodle/DoodleStore.js';
import * as G from './Words.js';

export const PW = 800, PH = 480;                       // the drawing paper
const SIZES = [6, 12, 24], MAX_PTS = 24000;
export const SEATS = ['#E94B4B', '#3E8EF7', '#3DBB5C', '#F5B52E', '#B07CFF', '#FF8FB1', '#2EC4C4', '#FF8A3D'];
const FUN = ['Mango', 'Biscuit', 'Pickle', 'Noodle', 'Sprinkles', 'Peanut', 'Bubbles', 'Waffles', 'Jellybean', 'Coco'];
const PASTEL = '#FFFFFF';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

export function guessSave() {
  const g = (Save.data.games.guess ||= { played: 0, lastDay: '', names: [] });
  g.played ||= 0; g.names ||= []; g.lastDay ||= '';
  return g;
}

// a small picture of a drawing (for the reveal card and the gallery)
export function thumb(strokes, w = 240) {
  const c = document.createElement('canvas'), k = w / PW;
  c.width = w; c.height = Math.round(PH * k);
  const x = c.getContext('2d');
  x.fillStyle = PASTEL; x.fillRect(0, 0, c.width, c.height);
  x.scale(k, k); paintStrokes(x, strokes, { paper: PASTEL });
  return c.toDataURL('image/png');
}

export class GuessScene {
  constructor(game, data = {}) {
    this.game = game; this.data = data; this.t = 0;
    this.phase = 'setup'; this.strokes = []; this.cur = null;
    this.color = COLORS[4]; this.size = 1; this.eraser = false; this.confetti = [];
  }

  get g() { return guessSave(); }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('guess');
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp); c.addEventListener('pointercancel', this.onUp);
    this.onKey = e => {
      if (e.target?.tagName === 'INPUT') return;
      if (e.key === 'Escape') this.leave();
      else if ((e.key === 'z' && (e.ctrlKey || e.metaKey))) this.undo();
    };
    addEventListener('keydown', this.onKey);
    this.settings = { pack: G.defaultPack(AgeMode.id), time: AgeMode.id === 'little' ? 90 : 60, turns: 1 };
    this.players = this.startPlayers();
    this.setup();
  }

  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp); c.removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove();
    UI.clear();
  }

  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 2 }); }
  leave() {
    if (this.phase === 'setup' || this.phase === 'podium') return this.back();
    if (document.querySelector('#screens .overlay:not(.closing) [data-yes]')) return;
    confirmPanel('Stop this game and go back to the island?', () => this.back(), { yes: '🏝️ Leave', no: 'Keep playing' });
  }

  // ---------- players ----------
  heroFor(i) {
    if (i === 0 && Save.data.hero) return { ...Save.data.hero, cos: Save.data.cosmetics.equipped };
    const others = Save.profiles().filter(p => !p.active && p.hero);
    if (i > 0 && others[i - 1]) return { ...others[i - 1].hero, cos: Save.root.profiles[others[i - 1].id]?.cosmetics?.equipped || {} };
    const base = i % 2 ? DEFAULT_CHICKEN : DEFAULT_CAT, c = SEATS[i % SEATS.length];
    return { ...base, colors: { ...base.colors, main: i % 2 ? '#FFFFFF' : c, second: i % 2 ? c : base.colors.second }, cos: {} };
  }
  defaultName(i) {
    if (i === 0) return Save.data.hero?.name || 'Player 1';
    const others = Save.profiles().filter(p => !p.active && p.hero);
    if (others[i - 1]) return others[i - 1].name;
    const used = new Set(this.players?.map(p => p.name) || []);
    return FUN.find(n => !used.has(n)) || `Player ${i + 1}`;
  }
  makePlayer(i, name) { return { name: (name || this.defaultName(i)).slice(0, 12), color: SEATS[i % SEATS.length], hero: this.heroFor(i) }; }
  startPlayers() {
    const saved = this.g.names;
    const n = Math.max(2, Math.min(8, saved.length || 2));
    this.players = [];
    for (let i = 0; i < n; i++) this.players.push(this.makePlayer(i, saved[i]));
    return this.players;
  }

  // ---------- 1. setup ----------
  setup() {
    this.phase = 'setup'; this.hudNode?.remove(); this.hudNode = null;
    UI.clear();
    const S = this.settings, P = this.players;
    const node = el(`<div class="screen overlay"><div class="panel has-close gs-panel gs-setup"><button class="close-x" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">✕</button>
      <h2>🖍️ Draw &amp; Guess</h2>
      <p class="center muted">One player draws a secret word. Everyone else <b>shouts out</b> what it is!</p>
      <h3>Who's playing? <small class="muted">(${P.length} of 8)</small></h3>
      <div class="gs-players">${P.map((p, i) => `<div class="gs-pl" style="--pc:${p.color}">
        <span class="gs-face">${p.hero.type === 'chicken' ? '🐔' : '🐱'}</span>
        <input class="gs-name" data-i="${i}" maxlength="12" value="${esc(p.name)}" aria-label="Player ${i + 1} name" autocomplete="off" spellcheck="false">
        ${P.length > 2 ? `<button class="gs-x" data-rm="${i}" aria-label="Remove ${esc(p.name)}">✕</button>` : ''}</div>`).join('')}
        ${P.length < 8 ? '<button class="gs-add" data-a="add">＋ Add player</button>' : ''}</div>
      <h3>Words</h3><div class="gs-opts">${G.PACKS.map(p => `<button class="gs-o ${S.pack === p.id ? 'on' : ''}" data-pack="${p.id}">${p.icon} ${esc(p.name)}</button>`).join('')}</div>
      <div class="gs-row2"><div><h3>Timer</h3><div class="gs-opts">${[45, 60, 90].map(t => `<button class="gs-o ${S.time === t ? 'on' : ''}" data-time="${t}">⏱️ ${t}s</button>`).join('')}</div></div>
      <div><h3>Turns each</h3><div class="gs-opts">${[1, 2].map(t => `<button class="gs-o ${S.turns === t ? 'on' : ''}" data-turns="${t}">✏️ ${t}</button>`).join('')}</div></div></div>
      <div class="row"><button class="btn big green" data-a="start">▶ Start!</button></div>
    </div></div>`);
    const sync = () => node.querySelectorAll('.gs-name').forEach(inp => { const p = this.players[+inp.dataset.i]; if (p) p.name = inp.value.trim().slice(0, 12) || this.defaultName(+inp.dataset.i); });
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      sync();
      if (b.classList.contains('close-x')) { UI.close(node); return this.back(); }
      if (b.dataset.a === 'add') { this.players.push(this.makePlayer(this.players.length)); Audio.sfx('pop'); }
      else if (b.dataset.rm != null) { this.players.splice(+b.dataset.rm, 1); this.players.forEach((p, i) => { p.color = SEATS[i]; }); Audio.sfx('boop'); }
      else if (b.dataset.pack) { S.pack = b.dataset.pack; Audio.sfx('click'); }
      else if (b.dataset.time) { S.time = +b.dataset.time; Audio.sfx('click'); }
      else if (b.dataset.turns) { S.turns = +b.dataset.turns; Audio.sfx('click'); }
      else if (b.dataset.a === 'start') { UI.close(node); return this.startGame(); }
      else return;
      UI.close(node); this.setup();
    });
    node.addEventListener('change', sync);
    UI.overlay(node);
  }

  // ---------- 2. the game ----------
  startGame() {
    const P = this.players;
    P.forEach((p, i) => { p.name = p.name.trim().slice(0, 12) || this.defaultName(i); });
    this.g.names = P.map(p => p.name); Save.write();
    this.order = G.turnOrder(P.length, this.settings.turns);
    this.turn = 0; this.totals = P.map(() => 0); this.used = new Set(); this.gallery = [];
    this.rand = G.rng((Date.now() & 0xffffff) + 1);
    Audio.sfx('fanfare');
    this.passTo();
  }
  get artist() { return this.order[this.turn]; }

  passTo() {
    this.phase = 'pass'; this.strokes = []; this.cur = null; this.swapped = false; this.word = null;
    this.hudNode?.remove(); this.hudNode = null;
    const p = this.players[this.artist];
    const node = el(`<div class="screen overlay gs-pass" style="--pc:${p.color}"><div class="gs-card">
      <div class="gs-turn">Turn ${this.turn + 1} of ${this.order.length}</div>
      <h2>🤫 Pass to <b>${esc(p.name)}</b>!</h2>
      <p>Everyone else: no peeking! 🙈</p>
      <button class="btn big" data-a="peek">I'm ${esc(p.name)}! 👀 Show my word</button>
      <button class="btn ghost small" data-a="quit">Stop game</button></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      if (a === 'quit') return this.leave();
      UI.close(node); Audio.sfx('open'); this.peek();
    });
    UI.overlay(node);
  }

  peek() {
    this.phase = 'peek';
    const S = this.settings, easy = S.pack === 'easy';
    const words = G.deal(S.pack, this.used, this.rand, easy ? 1 : 2);
    const p = this.players[this.artist];
    const node = el(`<div class="screen overlay gs-pass" style="--pc:${p.color}"><div class="gs-card">
      <h2>${easy ? 'Your word is…' : 'Pick a word to draw'}</h2>
      <div class="gs-words">${words.map((w, i) => `<button class="gs-word" data-i="${i}">${w.e ? `<span class="gs-emo">${w.e}</span>` : ''}<b>${esc(w.w)}</b><small>${esc(w.cat)}</small></button>`).join('')}</div>
      ${easy ? '<p class="muted">Tap the card to start drawing!</p>' : ''}
      ${this.swapped ? '' : `<button class="btn ghost small" data-a="swap">🔄 New ${easy ? 'word' : 'words'}</button>`}
      </div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'swap') { this.swapped = true; UI.close(node); Audio.sfx('whoosh'); return this.peek(); }
      if (b.dataset.i != null) { UI.close(node); this.startDrawing(words[+b.dataset.i]); }
    });
    UI.overlay(node);
  }

  startDrawing(word) {
    this.word = word; this.used.add(word.w);
    this.tTotal = this.settings.time; this.tLeft = this.tTotal; this.lastTick = Math.ceil(this.tLeft);
    this.reveal = G.revealOrder(word.w, this.rand);
    this.phase = 'draw'; this.strokes = []; this.eraser = false;
    Audio.sfx('whoosh'); Platform.haptic('light');
    this.buildHud();
  }

  // ---------- drawing HUD ----------
  buildHud() {
    this.hudNode?.remove();
    const A = this.artist;
    this.hudNode = el(`<div class="gd-hud gs-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="Stop game">⬅</button>
        <span class="gd-pill gs-hint"><small class="gs-cat"></small> <b class="gs-blanks"></b></span>
        <span class="grow"></span>
        <span class="gd-pill gs-time">⏱️ <b></b></span>
        <button class="gd-b gs-peek" data-a="peek" aria-label="Hold to see your word">👀 <span>Word</span></button>
      </div>
      <div class="gs-who"><div class="gs-who-h">Who got it? 🎉</div>
        ${this.players.map((p, i) => i === A ? '' : `<button class="gs-chip" data-who="${i}" style="--pc:${p.color}"><span>${p.hero.type === 'chicken' ? '🐔' : '🐱'}</span><b>${esc(p.name)}</b><em>${this.totals[i]}</em></button>`).join('')}
        <button class="gs-chip none" data-a="nobody">😅 Nobody</button></div>
      <div class="gd-tray gs-tray">
        ${COLORS.map(c => `<button class="gs-col" data-c="${c}" style="--c:${c}" aria-label="Colour ${c}"></button>`).join('')}
        <span class="gs-sep"></span>
        ${SIZES.map((s, i) => `<button class="gd-tool gs-size" data-s="${i}" aria-label="Brush size ${i + 1}"><i style="--d:${6 + i * 6}px"></i></button>`).join('')}
        <button class="gd-tool" data-a="eraser" aria-label="Eraser">🧽</button>
        <button class="gd-tool" data-a="undo" aria-label="Undo">↩️</button>
        <button class="gd-tool" data-a="clear" aria-label="Clear">🗑️</button>
      </div></div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    const q = s => this.hudNode.querySelector(s);
    this.$ = { top: q('.gd-top'), tray: q('.gs-tray'), who: q('.gs-who'), cat: q('.gs-cat'), blanks: q('.gs-blanks'), time: q('.gs-time b'), timePill: q('.gs-time'), peek: q('.gs-peek span') };
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || this.phase !== 'draw') return;
      if (b.dataset.a === 'back') return this.leave();
      if (b.dataset.c) { this.color = b.dataset.c; this.eraser = false; Audio.sfx('click'); }
      else if (b.dataset.s != null) { this.size = +b.dataset.s; Audio.sfx('click'); }
      else if (b.dataset.a === 'eraser') { this.eraser = !this.eraser; Audio.sfx('click'); }
      else if (b.dataset.a === 'undo') this.undo();
      else if (b.dataset.a === 'clear') { if (this.strokes.length) { this.strokes = []; Audio.sfx('crunch'); } }
      else if (b.dataset.who != null) return this.correct(+b.dataset.who);
      else if (b.dataset.a === 'nobody') return this.nobody();
      this.refreshTools();
    });
    // hold 👀 to see your word again
    const pk = q('.gs-peek');
    const show = on => { if (this.word) this.$.peek.textContent = on ? `${this.word.e || ''} ${this.word.w}` : 'Word'; };
    pk.addEventListener('pointerdown', () => show(true));
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) pk.addEventListener(ev, () => show(false));
    this.refreshTools(); this.refreshHint();
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  refreshTools() {
    if (!this.$) return;
    this.$.tray.querySelectorAll('.gs-col').forEach(b => b.classList.toggle('on', !this.eraser && b.dataset.c === this.color));
    this.$.tray.querySelectorAll('.gs-size').forEach(b => b.classList.toggle('on', +b.dataset.s === this.size));
    this.$.tray.querySelector('[data-a=eraser]').classList.toggle('on', this.eraser);
  }
  refreshHint() {
    if (!this.$ || !this.word) return;
    const n = G.cluesAt(this.word.w, this.tLeft, this.tTotal, this.settings.pack);
    this.$.cat.textContent = this.word.cat;
    this.$.blanks.textContent = this.settings.pack === 'easy' ? '' : G.blanks(this.word.w, new Set(this.reveal.slice(0, n)));
    this.$.time.textContent = Math.max(0, Math.ceil(this.tLeft));
    this.$.timePill.classList.toggle('low', this.tLeft <= 10);
  }

  // ---------- where the paper sits ----------
  fit() {
    const W = this.game.view.w, H = this.game.view.h, k = this.game.view.scale || 1;
    let top = 0, bot = H, right = W;
    if (this.$ && this.hudNode) {
      const c = this.game.canvas.getBoundingClientRect();
      const tb = this.$.top.getBoundingClientRect(), tr = this.$.tray.getBoundingClientRect(), wh = this.$.who.getBoundingClientRect();
      if (tb.height) top = (tb.bottom - c.top) / k + 6;
      if (tr.height) bot = (tr.top - c.top) / k - 6;
      if (wh.width) right = (wh.left - c.left) / k - 8;
    }
    const s = Math.max(0.1, Math.min((right - 16) / PW, (bot - top) / PH));
    return { s, ox: Math.max(8, (right - PW * s) / 2), oy: top + (bot - top - PH * s) / 2 };
  }
  toPaper(e) {
    const v = this.game.toVirtual(e.clientX, e.clientY), f = this.fit();
    return [(v.x - f.ox) / f.s, (v.y - f.oy) / f.s];
  }
  pts() { return this.strokes.reduce((n, s) => n + s.p.length / 2, 0); }

  down(e) {
    if (this.phase !== 'draw' || document.querySelector('#screens .overlay:not(.closing)')) return;
    const [x, y] = this.toPaper(e);
    if (x < -10 || y < -10 || x > PW + 10 || y > PH + 10) return;
    if (this.pts() > MAX_PTS) { toast('That\'s a LOT of drawing! 🎨 Try ↩️ Undo.'); return; }
    this.cur = { p: [clamp(x, 0, PW), clamp(y, 0, PH)], c: this.color, s: SIZES[this.size] + (this.eraser ? 10 : 0), e: this.eraser || undefined };
    this.strokes.push(this.cur);
    try { this.game.canvas.setPointerCapture(e.pointerId); } catch { /* */ }
  }
  move(e) {
    if (!this.cur) return;
    const [x, y] = this.toPaper(e), p = this.cur.p;
    const px = clamp(x, 0, PW), py = clamp(y, 0, PH);
    if (Math.hypot(px - p[p.length - 2], py - p[p.length - 1]) < 2.5) return;
    p.push(Math.round(px * 10) / 10, Math.round(py * 10) / 10);
  }
  up() { if (this.cur) { this.cur = null; Audio.sfx('tap'); } }
  undo() { if (this.phase === 'draw' && this.strokes.length) { this.strokes.pop(); Audio.sfx('boop'); } }

  // ---------- someone got it (or nobody did) ----------
  correct(i) {
    if (this.phase !== 'draw') return;
    const pts = G.score(this.totals, this.artist, i, this.tLeft, this.tTotal);
    Audio.sfx('fanfare'); Platform.haptic('success');
    this.party(30);
    this.endTurn({ who: i, pts });
  }
  nobody(timeUp = false) {
    if (this.phase !== 'draw') return;
    Audio.sfx(timeUp ? 'oops' : 'boop');
    this.endTurn({ who: null, timeUp });
  }
  endTurn(res) {
    this.phase = 'reveal'; this.cur = null;
    const A = this.artist, P = this.players, w = this.word;
    const img = thumb(this.strokes);
    this.gallery.push({ img, word: w, artist: A, who: res.who });
    this.hudNode?.remove(); this.hudNode = null; this.$ = null;
    const last = this.turn + 1 >= this.order.length, next = last ? null : P[this.order[this.turn + 1]];
    const msg = res.who != null
      ? `🎉 <b>${esc(P[res.who].name)}</b> got it! <em>+${res.pts.guesser}</em> · ✏️ ${esc(P[A].name)} <em>+${res.pts.artist}</em>`
      : res.timeUp ? '⏰ Time\'s up! Nobody got it this time.' : '😅 Nobody got it this time.';
    const node = el(`<div class="screen overlay"><div class="panel gs-panel gs-reveal">
      <p class="center muted">It was…</p>
      <h2 class="gs-answer">${w.e ? w.e + ' ' : ''}${esc(w.w)}</h2>
      <img class="gs-thumb" src="${img}" alt="${esc(P[A].name)}'s drawing of ${esc(w.w)}">
      <p class="center">${msg}</p>
      <div class="gs-score">${G.podium(this.totals).map(o => `<span style="--pc:${P[o.i].color}">${esc(P[o.i].name)} <b>${o.pts}</b></span>`).join('')}</div>
      <div class="row"><button class="btn big green" data-a="next">${last ? '🏆 See who won!' : `Next: ${esc(next.name)} draws ▶`}</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      if (!e.target.closest('[data-a=next]')) return;
      UI.close(node); Audio.sfx('click');
      if (last) this.podium(); else { this.turn++; this.passTo(); }
    });
    UI.overlay(node);
  }

  // ---------- 3. the winner ----------
  podium() {
    this.phase = 'podium';
    const P = this.players, ranks = G.podium(this.totals), g = this.g;
    g.played++;
    let coins = 0;
    if (g.lastDay !== today()) { g.lastDay = today(); coins = 10; Economy.add(coins); }
    Save.write();
    const top = ranks.filter(o => o.place === 1);
    Audio.sfx('fanfare'); Platform.haptic('success'); this.party(60);
    const medal = pl => ['👑', '🥈', '🥉'][pl - 1] || '🎈';
    const node = el(`<div class="screen overlay"><div class="panel gs-panel gs-podium">
      <h2>${top.length > 1 ? '🤝 It\'s a tie!' : `👑 ${esc(P[top[0].i].name)} wins!`}</h2>
      <ol class="pr-list">${ranks.map(o => `<li style="--pc:${P[o.i].color}"><span>${medal(o.place)}</span><b>${esc(P[o.i].name)}</b><small>${o.pts} pts</small></li>`).join('')}</ol>
      ${coins ? `<p class="center">First party of the day: <b>+🪙 ${coins}</b></p>` : ''}
      <h3>🖼️ The gallery</h3>
      <div class="gs-gallery">${this.gallery.map(d => `<figure><img src="${d.img}" alt="${esc(d.word.w)}"><figcaption>${d.word.e || '🖍️'} ${esc(d.word.w)}<small>by ${esc(P[d.artist].name)}</small></figcaption></figure>`).join('')}</div>
      <div class="row"><button class="btn green" data-a="again">🔁 Play again</button><button class="btn" data-a="setup">👥 Change players</button><button class="btn ghost" data-a="back">${esc(backLabel(this.data.from || 'hub'))}</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      UI.close(node); Audio.sfx('click');
      if (a === 'again') this.startGame(); else if (a === 'setup') this.setup(); else this.back();
    });
    UI.overlay(node);
  }

  party(n) {
    const W = this.game.view.w;
    for (let i = 0; i < n; i++) this.confetti.push({ x: Math.random() * W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 160, r: Math.random() * 6, c: SEATS[i % SEATS.length], t: 4 });
  }

  update(dt) {
    this.t += dt;
    for (const c of this.confetti) { c.t -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 4; }
    this.confetti = this.confetti.filter(c => c.t > 0 && c.y < this.game.view.h + 20);
    if (this.phase === 'draw') {
      this.tLeft -= dt;
      const s = Math.ceil(this.tLeft);
      if (s !== this.lastTick) { this.lastTick = s; if (s <= 5 && s > 0) Audio.sfx('tap'); this.refreshHint(); }
      if (this.tLeft <= 0) this.nobody(true);
    }
  }

  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h, t = this.t;
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#FFD6E8'); gr.addColorStop(1, '#FFF3D6');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // floating crayons and stars in the background
    for (let i = 0; i < 12; i++) {
      const x = (i * 157 + t * 12) % (W + 80) - 40, y = 60 + ((i * 89) % (H - 120)) + Math.sin(t + i) * 8;
      ctx.globalAlpha = 0.25;
      if (i % 3) star(ctx, x, y, 8 + (i % 4) * 2, SEATS[i % SEATS.length], null);
      else { ctx.save(); ctx.translate(x, y); ctx.rotate(i); ctx.fillStyle = SEATS[i % SEATS.length]; rr(ctx, -16, -5, 32, 10, 4); ctx.fill(); ctx.restore(); }
      ctx.globalAlpha = 1;
    }
    if (this.phase === 'draw' || this.phase === 'reveal') {
      const f = this.fit();
      ctx.save(); ctx.translate(f.ox, f.oy); ctx.scale(f.s, f.s);
      ctx.fillStyle = 'rgba(74,59,42,.18)'; rr(ctx, 6, 10, PW, PH, 16); ctx.fill();
      ctx.fillStyle = PASTEL; ctx.strokeStyle = OUT; ctx.lineWidth = 4; rr(ctx, 0, 0, PW, PH, 16); ctx.fill(); ctx.stroke();
      ctx.save(); rr(ctx, 0, 0, PW, PH, 16); ctx.clip();
      paintStrokes(ctx, this.strokes, { paper: PASTEL });
      ctx.restore();
      // the artist, peeking over the paper
      const A = this.players[this.artist];
      if (A) { try { drawCharacter(ctx, A.hero, { x: 46, y: PH + 4, scale: 0.6, t, anim: this.cur ? 'walk' : 'idle', cos: A.hero.cos || {}, shadow: false }); } catch { /* */ } }
      if (A && !this.strokes.length && this.phase === 'draw') text(ctx, `✏️ ${A.name}, draw here!`, PW / 2, PH / 2, { size: 30, color: '#C9B8A6', stroke: null, width: 0 });
      // the timer ring
      if (this.phase === 'draw') {
        const k = Math.max(0, this.tLeft / this.tTotal);
        ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(74,59,42,.15)'; ctx.beginPath(); ctx.arc(PW - 34, 34, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = this.tLeft <= 10 ? '#FF6B6B' : '#5FC44A'; ctx.beginPath(); ctx.arc(PW - 34, 34, 22, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
    for (const c of this.confetti) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.fillStyle = c.c; ctx.fillRect(-5, -3, 10, 6); ctx.restore(); }
  }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
