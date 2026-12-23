// 🏎️ Go-Karts: the rules, with no drawing (tested in Node).
// Top-down kart races on Fun Park's tracks against three friends. The world is 1000×600 units,
// and every track is a closed curve through a few control points. Gas is automatic, so you only
// steer. Grass slows you down, ⚡ pads give a boost, and 🪙 coins sit along the racing line.

export const W = 1000, H = 600, HALF = 40, LAPS = 3;
export const COLORS = ['#E8584F', '#5BC0FF', '#7FD17A', '#FFD84D', '#B98AF0', '#FF8FB1', '#FF9F43', '#3A3F4A'];
export const RIVALS = [
  { id: 'ziggy', name: 'Ziggy', face: '🦊', color: '#FF9F43', pace: 1.0 },
  { id: 'pip', name: 'Pip', face: '🐰', color: '#FF8FB1', pace: 0.96 },
  { id: 'bongo', name: 'Bongo', face: '🐼', color: '#3A3F4A', pace: 0.93 },
];
export const TRACKS = [
  { id: 'oval', name: 'Fun Park Loop', icon: '🎡', grass: '#8FD46A', edge: '#FFFFFF',
    pts: [[150, 300], [200, 140], [500, 100], [800, 140], [860, 300], [800, 460], [500, 500], [200, 460]], pads: [0.2, 0.7], coins: 10 },
  { id: 'beach', name: 'Sandy Wiggle', icon: '🏖️', grass: '#F4D9A0', edge: '#FFFFFF',
    pts: [[120, 470], [130, 160], [330, 110], [430, 260], [560, 120], [800, 110], [880, 300], [760, 480], [560, 380], [400, 500]], pads: [0.08, 0.45, 0.82], coins: 12 },
  { id: 'eight', name: 'Pretzel Twist', icon: '🥨', grass: '#A8E08A', edge: '#FFD84D',
    pts: [[500, 300], [700, 140], [880, 220], [860, 420], [700, 470], [500, 300], [300, 140], [130, 200], [140, 420], [300, 470]], pads: [0.25, 0.75], coins: 12 },
  { id: 'peak', name: 'Mountain Zigzag', icon: '🏔️', grass: '#BFE3C0', edge: '#E8584F',
    laps: 2, pts: [[90, 550], [90, 120], [240, 90], [260, 380], [400, 390], [420, 110], [560, 90], [580, 380], [720, 390], [740, 110], [880, 90], [910, 300], [880, 550], [500, 555]], pads: [0.15, 0.5, 0.86], coins: 14 },
];

export function newState() { return { v: 1, color: '#E8584F', best: {}, wins: 0, races: 0 }; }
export function fix(s) { const d = newState(); for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k]; return s; }
export const isOpen = (s, i) => i === 0 || (s.best[TRACKS[i - 1].id] || 0) > 0;

// ---------- the track: a closed Catmull-Rom curve sampled every few units ----------
const cache = new Map();
export function build(t) {
  if (cache.has(t.id)) return cache.get(t.id);
  const P = t.pts, n = P.length, pts = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let k = 0; k < 40; k++) {
      const u = k / 40, u2 = u * u, u3 = u2 * u;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const T = { t, pts, cum, len: cum[pts.length], n: pts.length, laps: t.laps || LAPS };
  T.pads = t.pads.map(f => at(T, f * T.len));
  T.coins = Array.from({ length: t.coins }, (_, i) => { const p = at(T, ((i + 0.5) / t.coins) * T.len), off = ((i % 3) - 1) * HALF * 0.45; return { x: p.x + p.nx * off, y: p.y + p.ny * off, i }; });
  cache.set(t.id, T); return T;
}
// the point at distance s along the centre line, with its direction and normal
export function at(T, s) {
  s = ((s % T.len) + T.len) % T.len;
  let lo = 0, hi = T.n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.cum[m] <= s) lo = m; else hi = m; }
  const a = T.pts[lo], b = T.pts[(lo + 1) % T.n], seg = T.cum[lo + 1] - T.cum[lo] || 1, u = (s - T.cum[lo]) / seg;
  const dx = (b[0] - a[0]) / seg, dy = (b[1] - a[1]) / seg;
  return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, ang: Math.atan2(dy, dx), nx: -dy, ny: dx, i: lo };
}
// nearest sample to (x,y), searching near the last one so crossings (the figure eight) stay right
export function nearest(T, x, y, hint) {
  let best = 0, bd = Infinity;
  const look = hint == null ? T.n : 24;
  for (let k = -look; k <= look; k++) {
    const i = hint == null ? (k + look) % T.n : (hint + k + T.n) % T.n;
    const p = T.pts[i], d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return { i: best, d: Math.sqrt(bd) };
}

// ---------- karts ----------
export const TUNE = {
  little: { vmax: 230, ai: 0.8, assist: 0.9, turn: 3.4 },
  explorer: { vmax: 250, ai: 0.9, assist: 0.35, turn: 3.7 },
  pro: { vmax: 270, ai: 1.0, assist: 0, turn: 4.0 },
};
export function grid(T, rivals = RIVALS) {
  const all = [{ id: 'me', me: true }, ...rivals.map(r => ({ ...r }))];
  return all.map((k, j) => {
    const back = 30 + Math.floor(j / 2) * 46, side = (j % 2 ? 1 : -1) * HALF * 0.45, p = at(T, -back);
    return { ...k, x: p.x + p.nx * side, y: p.y + p.ny * side, ang: p.ang, v: 0, boost: 0, idx: p.i, dist: -back, lane: side, done: null, bump: 0 };
  });
}
export function step(k, steer, dt, T, tune, mode) {
  const nr = nearest(T, k.x, k.y, k.idx); k.idx = nr.i;
  const off = nr.d > HALF;
  // a gentle hand on the wheel for little drivers: lean back towards the middle of the road
  if (k.me && tune.assist) {
    const p = at(T, T.cum[k.idx] + 60), want = Math.atan2(p.y - k.y, p.x - k.x);
    const d = angDiff(want, k.ang); steer = Math.max(-1, Math.min(1, steer + d * tune.assist * (steer ? 0.4 : 2)));
  }
  const vmax = (k.me ? tune.vmax : tune.vmax * tune.ai * (k.pace || 1) * (k.rubber || 1)) * (off ? 0.5 : 1) * (k.boost > 0 ? 1.45 : 1);
  k.v += (vmax - k.v) * Math.min(1, dt * (k.v < vmax ? 1.6 : 3));
  k.ang += steer * tune.turn * dt * Math.min(1, k.v / 90);
  k.x = Math.max(10, Math.min(W - 10, k.x + Math.cos(k.ang) * k.v * dt));
  k.y = Math.max(10, Math.min(H - 10, k.y + Math.sin(k.ang) * k.v * dt));
  k.boost = Math.max(0, k.boost - dt);
  k.bump = Math.max(0, k.bump - dt);
  // progress along the track (handles crossing the start line both ways)
  const s = T.cum[k.idx], prev = ((k.dist % T.len) + T.len) % T.len;
  let ds = s - prev; if (ds < -T.len / 2) ds += T.len; if (ds > T.len / 2) ds -= T.len;
  k.dist += ds;
  for (const p of T.pads) if (Math.hypot(p.x - k.x, p.y - k.y) < 34 && k.boost < 0.6) { k.boost = 1.2; k.justBoosted = true; }
  return off;
}
export const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
export function aiSteer(k, T) {
  const p = at(T, T.cum[k.idx] + 70), tx = p.x + p.nx * k.lane, ty = p.y + p.ny * k.lane;
  return Math.max(-1, Math.min(1, angDiff(Math.atan2(ty - k.y, tx - k.x), k.ang) * 2.6));
}
// keep it close and friendly: rivals far ahead ease off, rivals far behind speed up a little
export function rubber(karts, T) {
  const me = karts.find(k => k.me);
  for (const k of karts) if (!k.me) { const gap = (k.dist - me.dist) / T.len; k.rubber = Math.max(0.82, Math.min(1.12, 1 - gap * 0.5)); }
}
export function bumpAll(karts) {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 26) { const push = (26 - d) / 2, ux = dx / d, uy = dy / d; a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push; a.v *= 0.97; b.v *= 0.97; a.bump = b.bump = 0.3; }
  }
}
export const lapOf = (k, T) => Math.max(1, Math.min(T.laps, Math.floor(k.dist / T.len) + 1));
export function order(karts) {
  return [...karts].sort((a, b) => (a.done != null && b.done != null) ? a.done - b.done : a.done != null ? -1 : b.done != null ? 1 : b.dist - a.dist);
}
export const placeOf = (karts, id = 'me') => order(karts).findIndex(k => k.id === id) + 1;
export const ORD = ['1st', '2nd', '3rd', '4th'];

export const starsFor = place => place === 1 ? 3 : place === 2 ? 2 : 1;
export function finish(s, trackId, place, coins) {
  const stars = starsFor(place), first = !(s.best[trackId] > 0) && place <= 3;
  s.races++; if (place === 1) s.wins++;
  const before = s.best[trackId] || 0;
  if (place <= 3) s.best[trackId] = Math.max(before, stars);
  const pay = [40, 25, 15, 10][place - 1] + coins + (first ? 30 : 0);
  const idx = TRACKS.findIndex(t => t.id === trackId), next = TRACKS[idx + 1];
  return { stars, pay, unlocked: first && next ? next : null, podium: place <= 3 };
}
