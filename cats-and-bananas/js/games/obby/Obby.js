// 🏃 Obby Maker rules (pure, no DOM, tested in Node): the blocks, how the runner moves,
// course codes for swapping with friends, the starter courses, and a solver that proves a
// course can be finished (used by tests).

export const T = 40, ROWS = 12, MIN_W = 24, MAX_W = 120, START_W = 40, MAX_MINE = 6, NAME_MAX = 16;
export const G = 2000, JUMP = 760, BOUNCE = 1120, MAX_FALL = 900, PW = 24, PH = 34;
export const STEP = 1 / 60;

// the blocks (one character each, so a course is just text)
export const BLOCKS = [
  { ch: 'G', id: 'grass', name: 'Grass', icon: '🟩', solid: true },
  { ch: 'S', id: 'stone', name: 'Stone', icon: '🧱', solid: true },
  { ch: 'I', id: 'ice', name: 'Ice', icon: '🧊', solid: true, tip: 'Slippery!' },
  { ch: 'B', id: 'bounce', name: 'Bouncy', icon: '🟣', solid: true, tip: 'Big bounce!' },
  { ch: '>', id: 'beltR', name: 'Belt →', icon: '⏩', solid: true, tip: 'Pushes you right' },
  { ch: '<', id: 'beltL', name: 'Belt ←', icon: '⏪', solid: true, tip: 'Pushes you left' },
  { ch: 'V', id: 'vanish', name: 'Vanish', icon: '💨', solid: true, tip: 'Disappears after you stand on it' },
  { ch: 'M', id: 'mover', name: 'Slider', icon: '↔️', tip: 'A platform that slides' },
  { ch: 'W', id: 'lift', name: 'Lift', icon: '↕️', tip: 'A platform that goes up and down' },
  { ch: 'L', id: 'lava', name: 'Lava', icon: '🔥', tip: 'Back to the last flag!' },
  { ch: 'b', id: 'banana', name: 'Banana', icon: '🍌' },
  { ch: 'C', id: 'check', name: 'Flag', icon: '🚩', tip: 'A checkpoint' },
  { ch: 'P', id: 'start', name: 'Start', icon: '🟢', one: true },
  { ch: 'F', id: 'finish', name: 'Finish', icon: '🏁', one: true },
];
export const blockByCh = ch => BLOCKS.find(b => b.ch === ch);
const SOLID = new Set(BLOCKS.filter(b => b.solid).map(b => b.ch));
const VALID = new Set(['.', ...BLOCKS.map(b => b.ch)]);
export const THEMES = [
  { id: 'meadow', name: 'Meadow', icon: '🌼', sky: ['#8FD3FF', '#E6F7FF'], hill: '#9BE36B' },
  { id: 'candy', name: 'Candy', icon: '🍭', sky: ['#FFB3D9', '#FFF0F7'], hill: '#FF8FB1' },
  { id: 'snow', name: 'Snow', icon: '❄️', sky: ['#BFE3FF', '#F5FBFF'], hill: '#E6F1FF' },
  { id: 'volcano', name: 'Volcano', icon: '🌋', sky: ['#FF9A62', '#FFE0B8'], hill: '#B0603A' },
  { id: 'space', name: 'Space', icon: '🚀', sky: ['#141A40', '#3A3270'], hill: '#5A4F8E' },
];
export const themeById = id => THEMES.find(t => t.id === id) || THEMES[0];

const MODE = {
  little: { max: 220, double: true, coyote: 0.16 },
  explorer: { max: 260, double: false, coyote: 0.1 },
  pro: { max: 280, double: false, coyote: 0.08 },
};
export const modeOf = m => MODE[m] || MODE.explorer;

// ---------- courses ----------
// a course: { name, theme, w, rows: [ROWS strings of length w] }
export function blank(w = START_W, name = 'My Obby', theme = 'meadow') {
  const rows = Array.from({ length: ROWS }, (_, r) => r === ROWS - 1 ? 'G'.repeat(w) : '.'.repeat(w));
  const c = { name, theme, w, rows };
  put(c, 2, ROWS - 2, 'P'); put(c, w - 3, ROWS - 2, 'F');
  return c;
}
export const get = (c, x, y) => (y < 0 || y >= ROWS || x < 0 || x >= c.w) ? '.' : c.rows[y][x];
export function put(c, x, y, ch) {
  if (x < 0 || x >= c.w || y < 0 || y >= ROWS || !VALID.has(ch)) return false;
  if (blockByCh(ch)?.one) for (let r = 0; r < ROWS; r++) if (c.rows[r].includes(ch)) c.rows[r] = c.rows[r].replaceAll(ch, '.');
  c.rows[y] = c.rows[y].slice(0, x) + ch + c.rows[y].slice(x + 1);
  return true;
}
export function resize(c, w) {
  w = Math.max(MIN_W, Math.min(MAX_W, w | 0));
  c.rows = c.rows.map((row, r) => row.length >= w ? row.slice(0, w) : row + (r === ROWS - 1 ? 'G' : '.').repeat(w - row.length));
  c.w = w;
  return c;
}
export const copyCourse = c => ({ ...c, rows: [...c.rows] });
export function find(c, ch) { for (let r = 0; r < ROWS; r++) { const i = c.rows[r].indexOf(ch); if (i >= 0) return { x: i, y: r }; } return null; }
export const count = (c, ch) => c.rows.reduce((a, row) => a + row.split(ch).length - 1, 0);
export function cleanName(s) { return String(s || '').replace(/[<>&"'`\\|]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) || 'My Obby'; }
// what's missing before you can play it
export function problems(c) {
  const out = [];
  if (!find(c, 'P')) out.push('start'); if (!find(c, 'F')) out.push('finish');
  const p = find(c, 'P');
  if (p && SOLID.has(get(c, p.x, p.y - 1))) out.push('stuck');
  return out;
}
export function fixCourse(c) {
  if (!c || typeof c !== 'object') return null;
  const w = Math.max(MIN_W, Math.min(MAX_W, c.w | 0));
  if (!Array.isArray(c.rows) || c.rows.length !== ROWS) return null;
  const rows = c.rows.map(r => [...String(r).padEnd(w, '.').slice(0, w)].map(ch => VALID.has(ch) ? ch : '.').join(''));
  return { ...c, name: cleanName(c.name), theme: themeById(c.theme).id, w, rows };
}

// ---------- course codes (to swap with friends; nothing goes online) ----------
const b64e = s => { const bytes = new TextEncoder().encode(s); let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64d = s => { const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0))); };
const sum = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 1296; return h.toString(36).padStart(2, '0'); };
export function encode(c) {
  const flat = c.rows.join(''); let rle = '';
  for (let i = 0; i < flat.length;) { let j = i; while (j < flat.length && flat[j] === flat[i]) j++; rle += (j - i > 1 ? j - i : '') + flat[i]; i = j; }
  const body = `1|${c.theme}|${c.w}|${cleanName(c.name)}|${rle}`;
  return 'OBBY-' + b64e(body) + '-' + sum(body);
}
export function decode(code) {
  try {
    const m = String(code || '').trim().replace(/\s+/g, '').match(/^OBBY-([A-Za-z0-9_-]+)-([0-9a-z]{2})$/i);
    if (!m) return null;
    const body = b64d(m[1]);
    if (sum(body) !== m[2].toLowerCase()) return null;
    const [ver, theme, ws, name, rle] = body.split('|');
    const w = +ws;
    if (ver !== '1' || !Number.isInteger(w) || w < MIN_W || w > MAX_W || rle == null) return null;
    let flat = '';
    for (const [, n, ch] of rle.matchAll(/(\d*)(\D)/g)) { if (!VALID.has(ch)) return null; flat += ch.repeat(n ? +n : 1); if (flat.length > w * ROWS) return null; }
    if (flat.length !== w * ROWS) return null;
    const c = fixCourse({ name, theme, w, rows: Array.from({ length: ROWS }, (_, r) => flat.slice(r * w, r * w + w)) });
    return c && !problems(c).length && count(c, 'P') === 1 ? c : null;
  } catch { return null; }
}

// ---------- a run through a course ----------
export function makeRun(c, mode = 'explorer') {
  const s = find(c, 'P') || { x: 1, y: ROWS - 2 };
  const movers = [];
  for (let r = 0; r < ROWS; r++) for (let x = 0; x < c.w; x++) {
    const ch = c.rows[r][x];
    if (ch === 'M' || ch === 'W') movers.push({ kind: ch, x0: x * T, y0: r * T, x: x * T, y: r * T, w: 80, ph: (x * 0.7 + r) % 6.28, dx: 0, dy: 0 });
  }
  const start = { x: s.x * T + T / 2, y: (s.y + 1) * T };
  return {
    c, M: modeOf(mode), mode, t: 0, time: 0, movers, vanish: {}, got: new Set(), bananas: count(c, 'b'),
    cp: { ...start }, cps: new Set(), falls: 0, done: false, events: [],
    p: { x: start.x, y: start.y, vx: 0, vy: 0, ground: false, coyote: 0, buf: 0, jumps: 0, face: 1, held: false, on: null },
  };
}
export const moverPos = (m, t) => m.kind === 'M'
  ? { x: m.x0 + 120 * (1 - Math.cos(t * 1.5 + m.ph)) / 2, y: m.y0 }
  : { x: m.x0, y: m.y0 - 160 * (1 - Math.cos(t * 1.5 + m.ph)) / 2 };
function solidAt(run, x, y) {
  const ch = get(run.c, x, y);
  if (!SOLID.has(ch)) return false;
  if (ch === 'V') { const v = run.vanish[x + ',' + y]; if (v && v.gone) return false; }
  return true;
}
function respawn(run, why) {
  const p = run.p;
  p.x = run.cp.x; p.y = run.cp.y; p.vx = 0; p.vy = 0; p.ground = false; p.jumps = 0; p.on = null;
  run.falls++; run.events.push({ e: 'respawn', why });
}

// input = { dir: -1|0|1, jump: bool (held) }
export function step(run, input, dt = STEP) {
  if (run.done) return;
  const p = run.p, M = run.M, c = run.c;
  run.t += dt; run.time += dt;
  // movers
  for (const m of run.movers) { const q = moverPos(m, run.t); m.dx = q.x - m.x; m.dy = q.y - m.y; m.x = q.x; m.y = q.y; }
  // vanishing blocks
  for (const [k, v] of Object.entries(run.vanish)) {
    v.t -= dt;
    if (v.t <= 0) {
      if (!v.gone) { v.gone = true; v.t = 2.5; run.events.push({ e: 'vanish', k }); }
      else {
        const [x, y] = k.split(',').map(Number), bx = x * T, by = y * T;
        if (!(p.x + PW / 2 > bx && p.x - PW / 2 < bx + T && p.y > by && p.y - PH < by + T)) delete run.vanish[k];
        else v.t = 0.2;
      }
    }
  }
  // carried by a platform
  if (p.on) { p.x += p.on.dx; p.y += p.on.dy; }
  // jumping (buffered, with a little coyote time)
  const pressed = input.jump && !p.held; p.held = !!input.jump;
  if (pressed) p.buf = 0.12; else p.buf = Math.max(0, p.buf - dt);
  p.coyote = p.ground ? M.coyote : Math.max(0, p.coyote - dt);
  if (p.buf > 0 && (p.ground || p.coyote > 0)) { p.vy = -JUMP; p.ground = false; p.coyote = 0; p.buf = 0; p.on = null; run.events.push({ e: 'jump' }); }
  else if (pressed && M.double && !p.ground && p.jumps < 1) { p.vy = -JUMP * 0.85; p.jumps++; p.buf = 0; run.events.push({ e: 'jump', double: true }); }
  if (!input.jump && p.vy < -300) p.vy += G * 1.2 * dt; // let go early for a small hop
  // running
  const under = p.ground ? get(c, Math.floor(p.x / T), Math.floor((p.y + 1) / T)) : '';
  const acc = !p.ground ? 1700 : under === 'I' ? 520 : 2800;
  const target = (input.dir || 0) * M.max;
  if (input.dir) p.face = input.dir;
  p.vx += Math.sign(target - p.vx) * Math.min(Math.abs(target - p.vx), acc * dt);
  const belt = under === '>' ? 120 : under === '<' ? -120 : 0;
  p.vy = Math.min(MAX_FALL, p.vy + G * dt);
  // move x, then y, against the blocks
  const dx = (p.vx + belt) * dt;
  p.x += dx;
  {
    const top = Math.floor((p.y - PH + 1) / T), bot = Math.floor((p.y - 1) / T);
    if (dx > 0) { const cx = Math.floor((p.x + PW / 2) / T); for (let y = top; y <= bot; y++) if (solidAt(run, cx, y)) { p.x = cx * T - PW / 2 - 0.01; p.vx = 0; break; } }
    if (dx < 0) { const cx = Math.floor((p.x - PW / 2) / T); for (let y = top; y <= bot; y++) if (solidAt(run, cx, y)) { p.x = (cx + 1) * T + PW / 2 + 0.01; p.vx = 0; break; } }
    p.x = Math.max(PW / 2, Math.min(c.w * T - PW / 2, p.x));
  }
  const prevY = p.y, dy = p.vy * dt;
  p.y += dy; p.ground = false; p.on = null;
  {
    const l = Math.floor((p.x - PW / 2 + 1) / T), r = Math.floor((p.x + PW / 2 - 1) / T);
    if (dy > 0) {
      const cy = Math.floor(p.y / T);
      for (let x = l; x <= r; x++) if (solidAt(run, x, cy) && prevY <= cy * T + 0.5) {
        p.y = cy * T; p.vy = 0; p.ground = true; p.jumps = 0;
        const ch = get(c, x, cy);
        if (ch === 'B') { p.vy = -BOUNCE; p.ground = false; run.events.push({ e: 'bounce' }); }
        break;
      }
      // standing on vanish blocks starts them going
      if (p.ground) for (let x = l; x <= r; x++) if (get(c, x, cy) === 'V' && !run.vanish[x + ',' + cy]) run.vanish[x + ',' + cy] = { t: 0.5, gone: false };
    } else if (dy < 0) {
      const cy = Math.floor((p.y - PH) / T);
      for (let x = l; x <= r; x++) if (solidAt(run, x, cy)) { p.y = (cy + 1) * T + PH + 0.01; p.vy = 0; run.events.push({ e: 'bonk' }); break; }
    }
  }
  // platforms: land on top only
  if (p.vy >= 0) for (const m of run.movers) {
    const top = m.y;
    if (p.x + PW / 2 > m.x + 2 && p.x - PW / 2 < m.x + m.w - 2 && prevY <= top - m.dy + 0.5 && p.y >= top - 0.5 && p.y <= top + 18) {
      p.y = top; p.vy = 0; p.ground = true; p.jumps = 0; p.on = m; break;
    }
  }
  // things you touch
  const l = Math.floor((p.x - PW / 2 + 5) / T), r = Math.floor((p.x + PW / 2 - 5) / T), t0 = Math.floor((p.y - PH + 5) / T), b0 = Math.floor((p.y - 3) / T);
  for (let y = t0; y <= b0; y++) for (let x = l; x <= r; x++) {
    const ch = get(c, x, y), k = x + ',' + y;
    if (ch === 'L') return respawn(run, 'lava');
    if (ch === 'b' && !run.got.has(k)) { run.got.add(k); run.events.push({ e: 'banana', x: x * T + T / 2, y: y * T + T / 2 }); }
    if (ch === 'C' && !run.cps.has(k)) { run.cps.add(k); run.cp = { x: x * T + T / 2, y: (y + 1) * T }; run.events.push({ e: 'checkpoint', x: x * T + T / 2, y: y * T }); }
    if (ch === 'F') { run.done = true; run.events.push({ e: 'finish' }); return; }
  }
  if (p.y > ROWS * T + 60) respawn(run, 'fall');
}

// ---------- the starter courses ----------
function build(name, theme, w, ops) {
  const c = { name, theme, w, rows: Array.from({ length: ROWS }, () => '.'.repeat(w)) };
  for (const [ch, x0, x1, y0, y1 = y0] of ops) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(c, x, y, ch);
  return c;
}
const B = ROWS - 1; // the bottom row
export const STARTERS = [
  { id: 's1', par: 16, c: build('Banana Hop', 'meadow', 48, [
    ['G', 0, 13, B], ['G', 17, 27, B], ['G', 31, 47, B],
    ['S', 8, 9, B - 1], ['S', 9, 9, B - 2], ['b', 6, 6, B - 1], ['b', 9, 9, B - 3], ['b', 15, 15, B - 2],
    ['C', 21, 21, B - 1], ['S', 24, 25, B - 2], ['b', 24, 25, B - 3], ['b', 29, 29, B - 2],
    ['S', 35, 37, B - 3], ['b', 35, 37, B - 4], ['P', 2, 2, B - 1], ['F', 45, 45, B - 1],
  ]) },
  { id: 's2', par: 18, c: build('Boing Boing', 'candy', 52, [
    ['G', 0, 10, B], ['B', 11, 11, B], ['L', 12, 17, B], ['S', 15, 19, B - 5], ['G', 18, 26, B], ['b', 16, 18, B - 6],
    ['C', 22, 22, B - 1], ['B', 27, 27, B], ['S', 28, 33, B - 5], ['L', 28, 36, B], ['b', 29, 32, B - 6],
    ['G', 37, 51, B], ['B', 40, 40, B - 1], ['S', 43, 45, B - 6], ['b', 44, 44, B - 7], ['b', 12, 14, B - 3],
    ['P', 2, 2, B - 1], ['F', 49, 49, B - 1],
  ]) },
  { id: 's3', par: 18, c: build('Slippy Slide', 'snow', 56, [
    ['G', 0, 6, B], ['I', 7, 20, B], ['I', 24, 30, B], ['b', 10, 12, B - 1], ['b', 22, 22, B - 2],
    ['C', 27, 27, B - 1], ['>', 31, 38, B], ['L', 39, 41, B], ['<', 42, 47, B], ['b', 36, 36, B - 2], ['b', 40, 40, B - 3],
    ['S', 44, 45, B - 3], ['b', 44, 45, B - 4], ['I', 48, 55, B], ['P', 2, 2, B - 1], ['F', 53, 53, B - 1],
  ]) },
  { id: 's4', par: 22, c: build('Vanishing Bridge', 'meadow', 60, [
    ['G', 0, 8, B], ['L', 9, 24, B], ['V', 9, 12, B - 2], ['V', 15, 18, B - 3], ['V', 21, 24, B - 2],
    ['b', 10, 11, B - 3], ['b', 16, 17, B - 4], ['b', 22, 23, B - 3],
    ['G', 25, 31, B], ['C', 27, 27, B - 1], ['L', 32, 49, B], ['M', 33, 33, B - 2], ['V', 40, 42, B - 3], ['M', 44, 44, B - 2],
    ['b', 41, 41, B - 4], ['G', 50, 59, B], ['P', 2, 2, B - 1], ['F', 57, 57, B - 1],
  ]) },
  { id: 's5', par: 24, c: build('Sky Lifts', 'space', 60, [
    ['G', 0, 7, B], ['L', 8, 59, B], ['W', 9, 9, B - 1], ['S', 12, 16, B - 5], ['b', 13, 15, B - 6],
    ['C', 14, 14, B - 6], ['M', 18, 18, B - 5], ['S', 24, 27, B - 5], ['W', 29, 29, B - 1], ['b', 25, 26, B - 6],
    ['S', 32, 36, B - 6], ['C', 34, 34, B - 7], ['M', 38, 38, B - 6], ['S', 44, 47, B - 6], ['b', 45, 46, B - 7],
    ['V', 49, 51, B - 5], ['S', 53, 59, B - 5], ['b', 50, 50, B - 6], ['P', 2, 2, B - 1], ['F', 57, 57, B - 6],
  ]) },
  { id: 's6', par: 28, c: build('Volcano Run', 'volcano', 70, [
    ['S', 0, 6, B], ['L', 7, 69, B], ['S', 8, 9, B - 2], ['S', 12, 13, B - 3], ['B', 16, 16, B - 1], ['S', 18, 22, B - 6],
    ['b', 8, 9, B - 3], ['b', 12, 13, B - 4], ['b', 19, 21, B - 7], ['C', 21, 21, B - 7],
    ['V', 24, 25, B - 5], ['V', 28, 29, B - 4], ['I', 31, 35, B - 4], ['b', 33, 33, B - 5], ['M', 37, 37, B - 4],
    ['S', 43, 45, B - 4], ['C', 44, 44, B - 5], ['>', 46, 50, B - 4], ['W', 53, 53, B - 1], ['b', 49, 49, B - 6],
    ['S', 56, 60, B - 6], ['b', 57, 59, B - 7], ['<', 61, 63, B - 6], ['S', 64, 69, B - 6], ['P', 2, 2, B - 1], ['F', 67, 67, B - 7],
  ]) },
];
export const starterById = id => STARTERS.find(s => s.id === id);

// ⭐ for a starter: 1 for finishing, 1 for every banana, 1 for beating the par time
export function starsFor(run, par) {
  if (!run.done) return 0;
  return 1 + (run.got.size >= run.bananas ? 1 : 0) + (par && run.time <= par ? 1 : 0);
}
export const FIRST_COINS = 10, MADE_COINS = 15;

// ---------- the save ----------
export function newObby() { return { stars: {}, best: {}, mine: [], played: [], verified: 0, made: 0 }; }
export function fixObby(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) v = newObby();
  const okId = k => !!starterById(k);
  const clean = (o, max) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, n]) => okId(k) && Number.isFinite(+n)).map(([k, n]) => [k, Math.max(0, Math.min(max, +n))]));
  v.stars = Object.fromEntries(Object.entries(clean(v.stars, 3)).map(([k, n]) => [k, Math.round(n)]));
  v.best = clean(v.best, 3600);
  const fixMine = m => { const c = fixCourse(m); return c ? { ...c, id: String(m.id || 'o' + Math.random().toString(36).slice(2, 8)).slice(0, 20), ok: !!m.ok, best: Number.isFinite(+m.best) ? +m.best : 0 } : null; };
  v.mine = (Array.isArray(v.mine) ? v.mine : []).map(fixMine).filter(Boolean).slice(0, MAX_MINE);
  v.played = (Array.isArray(v.played) ? v.played : []).map(fixMine).filter(Boolean).slice(0, MAX_MINE);
  v.made = Number.isFinite(+v.made) ? Math.max(0, Math.round(+v.made)) : 0;
  v.verified = v.mine.filter(m => m.ok).length;
  return v;
}
export const obbyStars = v => Math.min(24, Object.values(v?.stars || {}).reduce((a, b) => a + (b || 0), 0) + Math.min(MAX_MINE, (v?.mine || []).filter(m => m.ok).length));

// ---------- solver (tests): can this course be finished? ----------
// a breadth-first search over short bursts of input; returns the list of inputs, or null
export function solve(c, mode = 'explorer', maxNodes = 1500000) {
  const IN = [{ dir: 1, jump: false }, { dir: 1, jump: true }, { dir: 0, jump: false }, { dir: -1, jump: true }, { dir: -1, jump: false }, { dir: 0, jump: true }];
  const clone = r => ({ ...r, p: { ...r.p }, movers: r.movers.map(m => ({ ...m })), vanish: JSON.parse(JSON.stringify(r.vanish)), got: new Set(r.got), cps: new Set(r.cps), cp: { ...r.cp }, events: [] });
  const key = r => { const p = r.p; return [Math.round(p.x / 6), Math.round(p.y / 6), Math.round(p.vx / 60), Math.round(p.vy / 90), p.ground ? 1 : 0, r.movers.length ? Math.round(r.t * 5) % 21 : 0, Object.keys(r.vanish).length].join(); };
  const start = makeRun(c, mode), seen = new Set([key(start)]);
  let q = [{ r: start, path: [] }], n = 0;
  while (q.length && n < maxNodes) {
    const next = [];
    for (const { r, path } of q) {
      for (let i = 0; i < IN.length; i++) {
        const r2 = clone(r);
        for (let k = 0; k < 8; k++) { step(r2, IN[i]); if (r2.done) return [...path, i]; }
        if (r2.falls > r.falls) continue;
        const kk = key(r2); if (seen.has(kk)) continue; seen.add(kk); n++;
        next.push({ r: r2, path: [...path, i] });
      }
    }
    // keep the frontier small but spread out: a few runners at each column, safest (on the ground) first
    next.sort((a, b) => (b.r.p.ground - a.r.p.ground) || (b.r.p.x - a.r.p.x));
    const per = {}; q = [];
    for (const it of next) { const col = Math.floor(it.r.p.x / T) + '|' + Math.floor(it.r.p.y / T); if ((per[col] = (per[col] || 0) + 1) <= 6) q.push(it); }
    q.sort((a, b) => b.r.p.x - a.r.p.x); q = q.slice(0, 1200);
  }
  return null;
}
export const SOLVE_INPUTS = [{ dir: 1, jump: false }, { dir: 1, jump: true }, { dir: 0, jump: false }, { dir: -1, jump: true }, { dir: -1, jump: false }, { dir: 0, jump: true }];
