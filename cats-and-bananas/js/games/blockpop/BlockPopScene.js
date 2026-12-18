// 🧩 Block Pop: drag pieces onto the board; full rows and columns pop. 🍌 banana blocks are
// worth extra and give coins. Endless mode, plus a 📅 daily puzzle where everyone gets the
// same pieces. Calm: no timer. Little mode gets small pieces and endless help.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, banana, shade } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { UI, el, esc, confirmPanel } from '../../ui/UIManager.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import { Board, N } from './Board.js';
import { resultsOffers } from '../../ui/AdOffers.js';

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);
const CELL = 52, BOARD = CELL * N, TRAY_W = 190, GAP = 50, TOP = 78, LIFT = 64;
const G = () => (Save.data.games.blockpop ||= { best: 0, games: 0, daily: {} });
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

export class BlockPopScene {
  constructor(game, data = {}) { this.game = game; this.data = data; this.t = 0; this.state = 'menu'; this.fx = []; this.floats = []; }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('blockpop');
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.moveP(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp); c.addEventListener('pointercancel', this.onUp);
    this.onKey = e => { if (e.key === 'Escape') this.pause(); };
    addEventListener('keydown', this.onKey);
    this.menu();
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

  back() { this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub'); }

  menu() {
    this.state = 'menu'; this.hudNode?.remove(); this.hudNode = null;
    const g = G(), d = g.daily[today()];
    const node = el(`<div class="screen overlay"><div class="panel center bp-menu">
      <h2>🧩 Block Pop</h2>
      <p>Drag the pieces onto the board. Fill a row or a column to <b>pop</b> it!<br>🍌 Pop banana blocks for extra points and coins.</p>
      <div class="row col"><button class="btn big green" data-a="endless">▶ Play${g.best ? ` <small>· best ${g.best}</small>` : ''}</button>
      <button class="btn gold" data-a="daily">📅 Today's puzzle${d ? ` <small>· your best ${d}</small>` : ''}</button>
      <button class="btn ghost" data-a="back">${backLabel(this.data.from || 'hub')}</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      Audio.sfx('boop'); UI.close(node);
      if (a === 'back') this.back(); else this.start(a === 'daily');
    });
    UI.overlay(node);
  }

  start(daily = false) {
    this.daily = daily;
    const mode = AgeMode.id;
    this.board = new Board(daily ? today() : (Date.now() & 0xffffff) + 1, mode);
    this.helps = mode === 'little' ? Infinity : mode === 'explorer' ? 2 : 0; this.earned = 0;
    this.undos = mode === 'little' ? Infinity : mode === 'explorer' ? 3 : 1;
    this.history = []; this.sel = -1;
    this.drag = null; this.fx = []; this.floats = []; this.cheer = 0;
    this.state = 'play';
    this.buildHud();
  }

  buildHud() {
    this.hudNode?.remove();
    this.hudNode = el(`<div class="bp-hud"><div class="d-top">
      <button class="bp-back" aria-label="Pause">⏸</button>
      <span class="bp-mode">${this.daily ? '📅 Today\'s puzzle' : '🧩 Block Pop'}</span>
      <span class="bp-score"><b>0</b><small>${this.bestNow() ? `Best ${this.bestNow()}` : 'Score'}</small></span>
      <span class="bp-ban">🍌 <b>0</b></span><span class="grow"></span>
      <button class="bp-undo" aria-label="Undo">↩️ <small></small></button>
    </div></div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    this.hudNode.querySelector('.bp-back').onclick = () => this.pause();
    this.hudNode.querySelector('.bp-undo').onclick = () => this.undo();
    this.$ = { score: this.hudNode.querySelector('.bp-score b'), ban: this.hudNode.querySelector('.bp-ban b'), undo: this.hudNode.querySelector('.bp-undo'), undoN: this.hudNode.querySelector('.bp-undo small') };
    this.refreshHud();
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  bestNow() { return this.daily ? G().daily[today()] || 0 : G().best; }
  refreshHud() {
    if (!this.$) return; this.$.score.textContent = this.board.score; this.$.ban.textContent = this.board.bananas;
    this.$.undo.disabled = !this.history.length || this.undos <= 0;
    this.$.undoN.textContent = this.undos === Infinity ? '' : this.undos;
  }
  undo() {
    if (this.state !== 'play' || !this.history.length || this.undos <= 0) return;
    this.board.restore(this.history.pop()); this.undos--; this.sel = -1;
    Audio.sfx('whoosh'); this.refreshHud();
  }

  // ---------- layout ----------
  layout() {
    const W = this.game.view.w;
    const bx = Math.round((W - (BOARD + GAP + TRAY_W)) / 2);
    return { bx, by: TOP, tx: bx + BOARD + GAP, slotY: i => TOP + 70 + i * 140 };
  }
  slotAt(x, y) {
    const L = this.layout();
    for (let i = 0; i < 3; i++) if (x > L.tx - 10 && x < L.tx + TRAY_W + 10 && Math.abs(y - L.slotY(i)) < 70) return i;
    return -1;
  }
  // board cell under the dragged piece's top-left
  dropCell() {
    const d = this.drag, L = this.layout(), p = this.board.tray[d.i];
    const left = d.x - (p.w * CELL) / 2, top = d.y - d.lift - (p.h * CELL) / 2;
    return { cx: Math.round((left - L.bx) / CELL), cy: Math.round((top - L.by) / CELL) };
  }

  // ---------- dragging ----------
  pt(e) { return this.game.toVirtual(e.clientX, e.clientY); }
  down(e) {
    if (this.state !== 'play') return;
    const { x, y } = this.pt(e), i = this.slotAt(x, y);
    // a piece is picked (tapped): tapping the board puts it there
    if (i < 0 && this.sel >= 0 && this.board.tray[this.sel]) {
      const L = this.layout(), p = this.board.tray[this.sel];
      const gx = Math.floor((x - L.bx) / CELL), gy = Math.floor((y - L.by) / CELL);
      if (gx >= 0 && gy >= 0 && gx < N && gy < N) {
        const spot = this.board.snap(this.sel, gx - Math.floor((p.w - 1) / 2), gy - Math.floor((p.h - 1) / 2));
        if (spot) { const k = this.sel; this.sel = -1; this.drop(k, spot.cx, spot.cy); } else Audio.sfx('oops');
      }
      return;
    }
    if (i < 0 || !this.board.tray[i]) return;
    this.drag = { i, x, y, x0: x, y0: y, lift: e.pointerType === 'mouse' ? 0 : LIFT, id: e.pointerId };
    this.game.canvas.setPointerCapture?.(e.pointerId);
    Audio.sfx('click');
  }
  moveP(e) {
    if (!this.drag || e.pointerId !== this.drag.id) return;
    const { x, y } = this.pt(e); this.drag.x = x; this.drag.y = y;
  }
  up(e) {
    if (!this.drag || e.pointerId !== this.drag.id) return;
    const d = this.drag, i = d.i, { cx, cy } = this.dropCell();
    this.drag = null;
    // a tap (no real drag) picks the piece; tap the board to place it
    if (Math.hypot(d.x - d.x0, d.y - d.y0) < 12) { this.sel = this.sel === i ? -1 : i; Audio.sfx('click'); return; }
    this.sel = -1;
    const p = this.board.tray[i];
    // dropped back on the tray or well away from the board: just put it back
    if (cx + p.w <= 0 || cy + p.h <= 0 || cx >= N || cy >= N) return;
    const spot = this.board.snap(i, cx, cy);
    if (!spot) { Audio.sfx('oops'); return; }
    this.drop(i, spot.cx, spot.cy);
  }

  // place tray piece i at board cell (cx, cy): used by dragging and by tests
  drop(i, cx, cy) {
    if (this.state !== 'play') return null;
    const L = this.layout(), b = this.board;
    const snap = b.snapshot();
    const res = b.place(i, cx, cy);
    if (!res) { Audio.sfx('oops'); return null; }
    this.history.push(snap); if (this.history.length > 5) this.history.shift();
    Audio.sfx('thunk'); Platform.haptic('light');
    if (res.lines) {
      Audio.sfx(res.lines > 1 ? 'magic' : 'pop'); Platform.haptic(res.lines > 1 ? 'medium' : 'light');
      for (const c of res.popped) this.fx.push({ x: L.bx + c.x * CELL + CELL / 2, y: L.by + c.y * CELL + CELL / 2, color: c.color, banana: c.banana, life: 0.45 + (c.x + c.y) * 0.015 });
      const mx = L.bx + (cx + 1) * CELL, my = L.by + cy * CELL;
      this.floats.push({ x: mx, y: my, txt: `+${res.gained}`, life: 1.1, size: 30 });
      if (res.streak > 1) this.floats.push({ x: mx, y: my - 36, txt: `Combo ×${Math.min(res.streak, 5)}!`, life: 1.2, size: 24, color: '#FF8FB1' });
      if (res.bananas) { Audio.sfx('coin'); this.floats.push({ x: mx, y: my + 36, txt: `🍌 +${res.bananas}`, life: 1.2, size: 22 }); }
      if (res.lines > 1) this.floats.push({ x: L.bx + BOARD / 2, y: L.by + BOARD / 2 - 40, txt: ['', '', '👍 Great!', '🌟 Perfect!', '🤩 Amazing!', '🍌 BANANAS!'][Math.min(5, res.lines)], life: 1.3, size: 36, color: '#7FE3D3' });
      this.cheer = 0.8;
    }
    // 🔀 a free shuffle every 1000 points, so a tricky board is never the end
    if (this.helps !== Infinity && Math.floor(b.score / 1000) > (this.earned || 0)) { this.earned = Math.floor(b.score / 1000); this.helps++; this.floats.push({ x: L.bx + BOARD / 2, y: L.by - 10, txt: '🔀 +1 free shuffle!', life: 1.6, size: 24, color: '#FFE066' }); }
    if (res.cleared) { b.score += 100; Audio.sfx('fanfare'); this.floats.push({ x: L.bx + BOARD / 2, y: L.by + BOARD / 2, txt: '✨ All clear! +100', life: 1.8, size: 34, color: '#FFE066' }); }
    this.refreshHud();
    if (!b.anyMove()) this.stuck();
    return res;
  }

  stuck() {
    if (this.helps === Infinity) { this.board.reshuffle(); this.floats.push({ x: this.layout().tx + TRAY_W / 2, y: TOP + 20, txt: '🔀 New pieces!', life: 1.4, size: 24 }); Audio.sfx('twinkle'); if (!this.board.anyMove()) this.board.tray[0] = { name: 'dot', cells: [[0, 0]], size: 1, w: 1, h: 1, color: '#FFB35A', banana: -1 }; return; }
    if (this.helps > 0 || (this.undos > 0 && this.history.length)) {
      this.state = 'stuck';
      const node = el(`<div class="screen overlay"><div class="panel center"><h2>😮 No room!</h2>
        <p>None of these pieces fit.${this.helps > 0 ? ` You have <b>${this.helps}</b> shuffle${this.helps === 1 ? '' : 's'} left.` : ''}${this.undos > 0 && this.history.length ? ' Or undo your last move.' : ''}</p>
        <div class="row">${this.helps > 0 ? '<button class="btn green" data-a="shuffle">🔀 New pieces</button>' : ''}${this.undos > 0 && this.history.length ? '<button class="btn" data-a="undo">↩️ Undo</button>' : ''}<button class="btn ghost" data-a="end">🏁 Finish</button></div></div></div>`);
      node.addEventListener('click', e => {
        const a = e.target.closest('[data-a]')?.dataset.a;
        if (!a) return;
        UI.close(node); Audio.sfx('boop');
        this.state = 'play';
        if (a === 'shuffle') { this.helps--; this.board.reshuffle(); if (!this.board.anyMove()) this.stuck(); }
        else if (a === 'undo') this.undo();
        else this.end();
      });
      UI.overlay(node);
    } else this.end();
  }

  pause() {
    if (this.state !== 'play') return;
    this.state = 'pause';
    const node = el(`<div class="screen overlay"><div class="panel center"><h2>⏸ Paused</h2>
      <div class="row col"><button class="btn green" data-a="resume">▶ Keep playing</button><button class="btn" data-a="restart">🔁 Start again</button><button class="btn ghost" data-a="end">🏁 Finish game</button></div></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      UI.close(node); Audio.sfx('boop');
      this.state = 'play';
      if (a === 'restart') this.start(this.daily);
      if (a === 'end') this.end();
    });
    UI.overlay(node);
  }

  end() {
    if (this.state === 'over') return;
    this.state = 'over';
    const b = this.board, g = G();
    g.games++;
    let newBest = false;
    if (this.daily) { const k = today(); if (b.score > (g.daily[k] || 0)) { g.daily[k] = b.score; newBest = true; } const keys = Object.keys(g.daily).sort(); while (keys.length > 14) delete g.daily[keys.shift()]; }
    if (b.score > g.best) { g.best = b.score; newBest = true; }
    if (b.bananas) Economy.add(b.bananas);
    Save.write();
    if (newBest && AgeMode.id === 'pro' && !this.daily) Platform.gameCenter.submitScore('cab.blockpop.best', b.score);
    Audio.sfx(newBest ? 'fanfare' : 'chime');
    const node = el(`<div class="screen overlay"><div class="panel center rally-results bp-results">
      <h2>${this.daily ? '📅 Puzzle done!' : '🧩 Game over'}</h2>
      <div class="r-big">${b.score}</div>
      ${newBest ? '<div class="tag best">⭐ NEW BEST! ⭐</div>' : `<p class="muted">Your best: ${this.bestNow()}</p>`}
      <p class="r-stats">🍌 ${b.bananas} banana${b.bananas === 1 ? '' : 's'} popped${b.bananas ? ` · 🪙 +${b.bananas}` : ''}</p>
      <div class="row"><button class="btn green" data-a="again">🔁 Play again</button><button class="btn" data-a="menu">🧩 Menu</button><button class="btn ghost" data-a="back">${backLabel(this.data.from || 'hub')}</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      UI.close(node); Audio.sfx('boop');
      if (a === 'again') this.start(this.daily);
      if (a === 'menu') this.menu();
      if (a === 'back') this.back();
    });
    resultsOffers(node, { coins: b.bananas });
    setTimeout(() => !this.exited && UI.overlay(node), FAST ? 50 : 600);
  }

  update(dt) {
    this.t += dt;
    for (const f of this.fx) f.life -= dt;
    this.fx = this.fx.filter(f => f.life > 0);
    for (const f of this.floats) { f.y -= 36 * dt; f.life -= dt; }
    this.floats = this.floats.filter(f => f.life > 0);
    this.cheer = Math.max(0, this.cheer - dt);
  }

  // ---------- drawing ----------
  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h, t = this.t;
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#E9E1FF'); g.addColorStop(1, '#FFE3D1');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { ctx.fillStyle = ['rgba(255,255,255,.35)', 'rgba(255,216,77,.18)', 'rgba(255,143,177,.15)'][i % 3]; const s = 30 + (i % 4) * 14; rr(ctx, (i * 173 + t * 8 * (i % 2 ? 1 : -1)) % (W + 100) - 50, (i * 97) % H, s, s, 10); ctx.fill(); }
    if (!this.board) return;
    const L = this.layout(), b = this.board;
    // board
    ctx.fillStyle = '#FFF6E5'; rr(ctx, L.bx - 12, L.by - 12, BOARD + 24, BOARD + 24, 18); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
    // where the dragged piece would land
    let ghost = null, clear = { rows: [], cols: [] };
    let bad = null;
    if (this.drag) {
      const { cx, cy } = this.dropCell(), p = b.tray[this.drag.i];
      const over = p && !(cx + p.w <= 0 || cy + p.h <= 0 || cx >= N || cy >= N);
      const spot = over ? b.snap(this.drag.i, cx, cy) : null;
      if (spot) { ghost = { p, cx: spot.cx, cy: spot.cy }; clear = b.wouldClear(p, spot.cx, spot.cy); } else if (over) bad = { p, cx, cy };
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const px = L.bx + x * CELL, py = L.by + y * CELL, c = b.grid[y][x];
      const lit = clear.rows.includes(y) || clear.cols.includes(x);
      ctx.fillStyle = lit ? '#FFF1A8' : (x + y) % 2 ? '#EFE4D2' : '#F5ECDD'; rr(ctx, px + 2, py + 2, CELL - 4, CELL - 4, 8); ctx.fill();
      if (c) block(ctx, px, py, CELL, lit ? shade(c.color, 0.15) : c.color, c.banana, t);
    }
    if (bad) { ctx.fillStyle = 'rgba(255,80,80,.35)'; for (const [x, y] of bad.p.cells) { const gx = bad.cx + x, gy = bad.cy + y; if (gx >= 0 && gy >= 0 && gx < N && gy < N) { rr(ctx, L.bx + gx * CELL + 2, L.by + gy * CELL + 2, CELL - 4, CELL - 4, 8); ctx.fill(); } } }
    if (ghost) { ctx.globalAlpha = 0.4; for (const [x, y] of ghost.p.cells) block(ctx, L.bx + (ghost.cx + x) * CELL, L.by + (ghost.cy + y) * CELL, CELL, ghost.p.color, false, t); ctx.globalAlpha = 1; }
    // popping cells
    for (const f of this.fx) { const k = Math.max(0, Math.min(1, f.life / 0.45)); ctx.save(); ctx.translate(f.x, f.y); ctx.scale(0.4 + k * 0.7, 0.4 + k * 0.7); ctx.globalAlpha = k; block(ctx, -CELL / 2, -CELL / 2, CELL, f.color, f.banana, t); ctx.restore(); ctx.globalAlpha = 1; }
    // tray
    for (let i = 0; i < 3; i++) {
      const cy = L.slotY(i), p = b.tray[i];
      ctx.fillStyle = this.sel === i ? 'rgba(255,241,168,.95)' : 'rgba(255,255,255,.55)'; rr(ctx, L.tx, cy - 64, TRAY_W, 128, 18); ctx.fill();
      if (this.sel === i) { ctx.strokeStyle = '#6FCB4A'; ctx.lineWidth = 4; ctx.stroke(); text(ctx, 'Tap the board!', L.tx + TRAY_W / 2, cy + 54, { size: 15 }); }
      if (!p || this.drag?.i === i) continue;
      const k = Math.min(0.62, 108 / (Math.max(p.w, p.h) * CELL)), s = CELL * k;
      const fits = b.fitsAnywhere(p);
      ctx.globalAlpha = fits ? 1 : 0.35;
      for (const [x, y] of p.cells) block(ctx, L.tx + TRAY_W / 2 - (p.w * s) / 2 + x * s, cy - (p.h * s) / 2 + y * s, s, p.color, p.cells.findIndex(c => c[0] === x && c[1] === y) === p.banana, t);
      ctx.globalAlpha = 1;
    }
    // the dragged piece
    if (this.drag) {
      const p = b.tray[this.drag.i];
      if (p) { const left = this.drag.x - (p.w * CELL) / 2, top = this.drag.y - this.drag.lift - (p.h * CELL) / 2; p.cells.forEach(([x, y], k) => block(ctx, left + x * CELL, top + y * CELL, CELL, p.color, k === p.banana, t)); }
    }
    // the hero cheers you on
    const s = Save.data;
    if (s.hero && L.bx > 110) drawCharacter(ctx, s.hero, { x: L.bx - 66, y: L.by + BOARD - 4 - (this.cheer > 0 ? Math.sin((0.8 - this.cheer) * Math.PI / 0.8) * 30 : 0), scale: 0.62, t, anim: this.cheer > 0 ? 'jump' : 'idle', facing: 1, cos: s.cosmetics.equipped });
    for (const f of this.floats) { ctx.globalAlpha = Math.min(1, f.life * 2); text(ctx, f.txt, f.x, f.y, { size: f.size, color: f.color || '#fff' }); }
    ctx.globalAlpha = 1;
  }
}

function block(ctx, x, y, s, color, isBanana, t) {
  const p = Math.max(1, s * 0.05);
  ctx.fillStyle = shade(color, -0.2); rr(ctx, x + p, y + p, s - 2 * p, s - 2 * p, s * 0.18); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x + p, y + p, s - 2 * p, s - 2 * p - s * 0.1, s * 0.18); ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.5, s * 0.05); rr(ctx, x + p, y + p, s - 2 * p, s - 2 * p, s * 0.18); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(ctx, x + s * 0.2, y + s * 0.16, s * 0.34, s * 0.12, s * 0.06); ctx.fill();
  if (isBanana) { ctx.save(); ctx.translate(x + s / 2, y + s / 2 + Math.sin(t * 3) * s * 0.03); banana(ctx, 0, 0, s / 40, -0.4); ctx.restore(); }
}
