// 🧭 A* on the walk grid. grid = { cols, rows, cell, blocked: Uint8Array }.
// Paths are lists of world points (cell centres), smoothed so people walk in straight lines.
export function cellOf(grid, x, y) {
  return [Math.max(0, Math.min(grid.cols - 1, Math.floor(x / grid.cell))), Math.max(0, Math.min(grid.rows - 1, Math.floor(y / grid.cell)))];
}
export function isFree(grid, cx, cy) {
  return cx >= 0 && cy >= 0 && cx < grid.cols && cy < grid.rows && !grid.blocked[cy * grid.cols + cx];
}
export function freeAt(grid, x, y) { const [cx, cy] = cellOf(grid, x, y); return isFree(grid, cx, cy); }

// the nearest free cell to (cx, cy), searching outwards in rings
export function nearestFree(grid, cx, cy, maxR = 12) {
  if (isFree(grid, cx, cy)) return [cx, cy];
  for (let r = 1; r <= maxR; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (isFree(grid, cx + dx, cy + dy)) return [cx + dx, cy + dy];
    }
  }
  return null;
}

// a tiny binary heap keyed by f
class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(n) { const a = this.a; a.push(n); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last; let i = 0;
      for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < a.length && a[l].f < a[m].f) m = l; if (r < a.length && a[r].f < a[m].f) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; }
    }
    return top;
  }
}

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

export function findPath(grid, sx, sy, tx, ty, { maxNodes = 20000 } = {}) {
  const s0 = cellOf(grid, sx, sy), t0 = cellOf(grid, tx, ty);
  const s = nearestFree(grid, s0[0], s0[1]), t = nearestFree(grid, t0[0], t0[1]);
  if (!s || !t) return null;
  const C = grid.cols, idx = (x, y) => y * C + x;
  const g = new Float32Array(C * grid.rows).fill(Infinity), from = new Int32Array(C * grid.rows).fill(-1);
  const h = (x, y) => { const dx = Math.abs(x - t[0]), dy = Math.abs(y - t[1]); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  const open = new Heap();
  g[idx(s[0], s[1])] = 0; open.push({ x: s[0], y: s[1], f: h(s[0], s[1]) });
  const closed = new Uint8Array(C * grid.rows);
  let seen = 0, found = false;
  while (open.size && seen++ < maxNodes) {
    const n = open.pop(), ni = idx(n.x, n.y);
    if (closed[ni]) { seen--; continue; }   // an old, longer copy of a cell we already finished
    closed[ni] = 1;
    if (n.x === t[0] && n.y === t[1]) { found = true; break; }
    for (const [dx, dy, cost] of DIRS) {
      const x = n.x + dx, y = n.y + dy;
      if (!isFree(grid, x, y)) continue;
      if (dx && dy && (!isFree(grid, n.x + dx, n.y) || !isFree(grid, n.x, n.y + dy))) continue; // no corner cutting
      const i = idx(x, y), ng = g[ni] + cost;
      if (ng < g[i]) { g[i] = ng; from[i] = ni; open.push({ x, y, f: ng + h(x, y) }); }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let i = idx(t[0], t[1]); i !== -1; i = from[i]) cells.push([i % C, Math.floor(i / C)]);
  cells.reverse();
  const pts = smooth(grid, cells).map(([x, y]) => ({ x: (x + 0.5) * grid.cell, y: (y + 0.5) * grid.cell }));
  if (pts.length) pts[pts.length - 1] = freeAt(grid, tx, ty) ? { x: tx, y: ty } : pts[pts.length - 1];
  return pts;
}

// is the straight line between two cells clear? (walk the line in small steps)
export function lineClear(grid, ax, ay, bx, by) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3);
  for (let i = 0; i <= n; i++) {
    const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n;
    if (!isFree(grid, Math.round(x), Math.round(y))) return false;
    // keep a little elbow room so people don't brush corners
    if (!isFree(grid, Math.round(x + 0.3), Math.round(y)) || !isFree(grid, Math.round(x - 0.3), Math.round(y))) return false;
  }
  return true;
}

function smooth(grid, cells) {
  if (cells.length < 3) return cells.slice(1);
  const out = []; let a = 0;
  while (a < cells.length - 1) {
    let b = cells.length - 1;
    while (b > a + 1 && !lineClear(grid, cells[a][0], cells[a][1], cells[b][0], cells[b][1])) b--;
    out.push(cells[b]); a = b;
  }
  return out;
}

// can you walk from A to B at all? (used by tests and the town generator)
export function reachable(grid, ax, ay, bx, by) { return !!findPath(grid, ax, ay, bx, by, { maxNodes: 200000 }); }
