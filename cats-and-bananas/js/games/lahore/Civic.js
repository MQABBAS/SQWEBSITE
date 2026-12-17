// 🏙️ The rules behind two career puzzles, kept pure so Node can test them:
// the Shalimar fountain pipes (turn tiles until water flows) and the night-market layout.

// openings as bits: N=1 E=2 S=4 W=8; a tile turns clockwise
const BASE = { I: 1 | 4, L: 1 | 2, T: 1 | 2 | 4, X: 15 };
export const openings = (type, rot) => { let m = BASE[type] || 0; for (let i = 0; i < (rot & 3); i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
// the old pipes under Shalimar: water comes in on the left of row `in`, the fountain is right of row `out`
export const PIPE_LEVEL = { cols: 5, rows: 4, in: 1, out: 2,
  tiles: [['L', 'I', 'T', 'L', 'I'], ['I', 'L', 'I', 'L', 'T'], ['T', 'L', 'I', 'T', 'I'], ['L', 'I', 'L', 'I', 'L']],
  solve: [[0, 1, 0, 0, 0], [1, 2, 0, 0, 0], [0, 0, 1, 1, 1], [0, 0, 0, 0, 0]] };   // the turns that make the path
// follow the water from the inlet; returns { wet: Set('x,y'), ok }
export function pipeFlow(L, rot) {
  const wet = new Set(), stack = [];
  if (openings(L.tiles[L.in][0], rot[L.in][0]) & 8) stack.push([0, L.in]);
  const D = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
  while (stack.length) {
    const [x, y] = stack.pop(), k = `${x},${y}`; if (wet.has(k)) continue; wet.add(k);
    const m = openings(L.tiles[y][x], rot[y][x]);
    for (const [dx, dy, out, inn] of D) { const nx = x + dx, ny = y + dy; if (!(m & out) || nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) continue; if (openings(L.tiles[ny][nx], rot[ny][nx]) & inn) stack.push([nx, ny]); }
  }
  const ok = wet.has(`${L.cols - 1},${L.out}`) && !!(openings(L.tiles[L.out][L.cols - 1], rot[L.out][L.cols - 1]) & 2);
  return { wet, ok };
}
export function scramble(L, seed = 7) {
  let s = seed; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  return L.solve.map((row, y) => row.map((v, x) => (v + 1 + Math.floor(r() * 3)) & 3));
}

export const MARKET = { cols: 6, rows: 3, need: { stall: 4, light: 3, bin: 2 } };
// a stall is happy when a light is next to it (8 neighbours) and a bin is within 2 squares
export function marketScore(cells) {
  const at = (x, y) => cells[`${x},${y}`], stalls = Object.entries(cells).filter(([, v]) => v === 'stall').map(([k]) => k.split(',').map(Number));
  const near = ([x, y], what, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((dx || dy) && at(x + dx, y + dy) === what) return true; return false; };
  const happy = stalls.filter(s => near(s, 'light', 1) && near(s, 'bin', 2));
  return { stalls: stalls.length, happy: happy.length, sad: stalls.filter(s => !happy.includes(s)).map(s => s.join(',')) };
}
