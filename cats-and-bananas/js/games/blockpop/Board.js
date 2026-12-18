// 🧩 Block Pop board: pure logic (no drawing), tested in Node.
// An N×N grid. Drop pieces in; every full row or column pops. Some piece cells carry a
// 🍌 banana: popping one is worth extra points and a coin.
import { rng } from '../../core/Renderer.js';

export const N = 8;

// shapes as [col, row] cells; size = how many cells
const S = (name, cells, color) => ({ name, cells, color, size: cells.length, w: Math.max(...cells.map(c => c[0])) + 1, h: Math.max(...cells.map(c => c[1])) + 1 });
export const SHAPES = [
  S('dot', [[0, 0]], '#FFB35A'),
  S('duoH', [[0, 0], [1, 0]], '#7FD17A'), S('duoV', [[0, 0], [0, 1]], '#7FD17A'),
  S('triH', [[0, 0], [1, 0], [2, 0]], '#6BB8FF'), S('triV', [[0, 0], [0, 1], [0, 2]], '#6BB8FF'),
  S('crnA', [[0, 0], [1, 0], [0, 1]], '#FF8FB1'), S('crnB', [[0, 0], [1, 0], [1, 1]], '#FF8FB1'),
  S('crnC', [[0, 0], [0, 1], [1, 1]], '#FF8FB1'), S('crnD', [[1, 0], [0, 1], [1, 1]], '#FF8FB1'),
  S('sq2', [[0, 0], [1, 0], [0, 1], [1, 1]], '#FFD84D'),
  S('quadH', [[0, 0], [1, 0], [2, 0], [3, 0]], '#4FC3F7'), S('quadV', [[0, 0], [0, 1], [0, 2], [0, 3]], '#4FC3F7'),
  S('tee', [[0, 0], [1, 0], [2, 0], [1, 1]], '#B48CFF'), S('teeU', [[1, 0], [0, 1], [1, 1], [2, 1]], '#B48CFF'),
  S('ellA', [[0, 0], [0, 1], [0, 2], [1, 2]], '#FF7A5C'), S('ellB', [[0, 0], [1, 0], [2, 0], [0, 1]], '#FF7A5C'),
  S('zig', [[0, 0], [1, 0], [1, 1], [2, 1]], '#2BB5A9'), S('zag', [[1, 0], [2, 0], [0, 1], [1, 1]], '#2BB5A9'),
  S('fiveH', [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], '#E25C5C'), S('fiveV', [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], '#E25C5C'),
  S('bigL', [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], '#8E6CD8'),
  S('sq3', [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]], '#F2A93B'),
];
// which shapes each age mode gets
export const SETS = {
  little: SHAPES.filter(s => s.size <= 3),
  explorer: SHAPES.filter(s => s.size <= 5 && s.name !== 'bigL'),
  pro: SHAPES,
};

export class Board {
  constructor(seed = 1, mode = 'explorer') {
    this.grid = Array.from({ length: N }, () => Array(N).fill(null)); // null or { color, banana }
    this.r = rng(seed);
    this.set = SETS[mode] || SETS.explorer;
    this.mode = mode;
    this.score = 0; this.bananas = 0; this.streak = 0; this.moves = 0;
    this.tray = [];
    this.deal();
  }

  makePiece() {
    const s = this.set[Math.floor(this.r() * this.set.length)];
    const banana = this.r() < 0.22 ? Math.floor(this.r() * s.size) : -1;
    return { ...s, banana };
  }

  // three new pieces; outside Pro, make sure at least one of them fits
  deal() {
    // outside Pro, try hard for a tray where every piece fits; else at least one
    let fallback = null;
    for (let tries = 0; tries < 60; tries++) {
      const tray = [this.makePiece(), this.makePiece(), this.makePiece()];
      if (this.mode === 'pro' || tray.every(p => this.fitsAnywhere(p))) { this.tray = tray; return; }
      if (!fallback && tray.some(p => this.fitsAnywhere(p))) fallback = tray;
    }
    this.tray = fallback || [this.makePiece(), this.makePiece(), this.makePiece()];
    if (!fallback && this.mode !== 'pro' && !this.anyMove()) this.tray[0] = { ...SHAPES[0], banana: -1 }; // a single block always fits somewhere
  }

  // ↩️ undo support: a copy of everything a move can change
  snapshot() { return JSON.stringify({ grid: this.grid, tray: this.tray, score: this.score, bananas: this.bananas, streak: this.streak, moves: this.moves }); }
  restore(snap) { Object.assign(this, JSON.parse(snap)); }

  // nearest spot to (cx, cy) where piece i fits (snaps a sloppy drop by up to one cell)
  snap(i, cx, cy) {
    const p = this.tray[i]; if (!p) return null;
    const tries = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    for (const [dx, dy] of tries) if (this.canPlace(p, cx + dx, cy + dy)) return { cx: cx + dx, cy: cy + dy };
    return null;
  }

  canPlace(p, cx, cy) {
    for (const [x, y] of p.cells) {
      const gx = cx + x, gy = cy + y;
      if (gx < 0 || gy < 0 || gx >= N || gy >= N || this.grid[gy][gx]) return false;
    }
    return true;
  }
  fitsAnywhere(p) {
    for (let y = 0; y <= N - p.h; y++) for (let x = 0; x <= N - p.w; x++) if (this.canPlace(p, x, y)) return true;
    return false;
  }
  anyMove() { return this.tray.some(p => p && this.fitsAnywhere(p)); }

  // rows and columns that would be full if p went at (cx, cy)
  wouldClear(p, cx, cy) {
    const filled = (x, y) => !!this.grid[y][x] || p.cells.some(([a, b]) => cx + a === x && cy + b === y);
    const rows = [], cols = [];
    for (let i = 0; i < N; i++) {
      let r = true, c = true;
      for (let j = 0; j < N; j++) { if (!filled(j, i)) r = false; if (!filled(i, j)) c = false; }
      if (r) rows.push(i); if (c) cols.push(i);
    }
    return { rows, cols };
  }

  // put tray piece i at (cx, cy). Returns what happened, or null if it doesn't fit.
  place(i, cx, cy) {
    const p = this.tray[i];
    if (!p || !this.canPlace(p, cx, cy)) return null;
    const { rows, cols } = this.wouldClear(p, cx, cy);
    p.cells.forEach(([x, y], k) => { this.grid[cy + y][cx + x] = { color: p.color, banana: k === p.banana }; });
    this.tray[i] = null; this.moves++;
    const popped = [];
    const seen = new Set();
    const pop = (x, y) => { const k = y * N + x; if (seen.has(k)) return; seen.add(k); popped.push({ x, y, ...this.grid[y][x] }); };
    for (const y of rows) for (let x = 0; x < N; x++) pop(x, y);
    for (const x of cols) for (let y = 0; y < N; y++) pop(x, y);
    for (const c of popped) this.grid[c.y][c.x] = null;
    const lines = rows.length + cols.length;
    const bananas = popped.filter(c => c.banana).length;
    this.streak = lines ? this.streak + 1 : 0;
    const gained = p.size + (lines ? lines * lines * 10 * Math.min(this.streak, 5) : 0) + bananas * 15;
    this.score += gained; this.bananas += bananas;
    if (this.tray.every(t => !t)) this.deal();
    return { gained, lines, rows, cols, popped, bananas, streak: this.streak, cleared: this.grid.every(r => r.every(c => !c)) && this.moves > 1 };
  }

  // a fresh tray (the "shuffle" help)
  reshuffle() { this.deal(); }
}
