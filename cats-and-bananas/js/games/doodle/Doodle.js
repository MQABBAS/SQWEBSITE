// 🎨 Doodle Lab maths: turns a drawing into a real rally car (or a hat). Pure, no drawing,
// so it can be tested on its own.
//
// A doodle is { strokes: [{ c: '#hex', s: size, p: [x, y, x, y, …] }], wheels: [{ x, y, r: 0|1|2 }] }
// in "lab units". For cars, 1 lab unit = 1 rally pixel, and the road line is at ROAD_Y.

export const CAR_W = 260, CAR_H = 150, ROAD_Y = 128;     // the car drawing board
export const HAT_W = 150, HAT_H = 110;                    // the hat drawing board
export const HAT_SCALE = 0.4;                             // hat units → character units
export const HAT_ANCHOR = [75, 96];                        // where the hat sits on the head, in hat units
export const WHEEL_R = [14, 20, 27];
export const MAX_POINTS = 3000;
export const MAX_WHEELS = 3;

// the Banana Buggy's numbers (data/rally.json), the starting point for every doodle car
const BASE = { w: 112, h: 30, mass: 1, wheelMass: 0.15, rest: 12, travel: 13, k: 62, damp: 6, torque: 24000, maxW: 28.5, mu: 1, air: 7, kick: 0.55, tank: 26, burn: 1, costMul: 1 };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// every point of every stroke as [x, y]
export function points(strokes) {
  const out = [];
  for (const s of strokes || []) for (let i = 0; i + 1 < s.p.length; i += 2) out.push([s.p[i], s.p[i + 1]]);
  return out;
}
export const pointCount = strokes => (strokes || []).reduce((n, s) => n + s.p.length / 2, 0);

// Ramer–Douglas–Peucker: drop points that sit on a nearly straight line
export function simplify(pts, tol = 1.5) {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
    let far = -1, fd = tol;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L;
      if (d > fd) { fd = d; far = i; }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// smooth a wobbly line ("magic tidy"): average each point with its neighbours, then simplify
export function tidy(stroke) {
  const pts = [];
  for (let i = 0; i + 1 < stroke.p.length; i += 2) pts.push([stroke.p[i], stroke.p[i + 1]]);
  if (pts.length < 3) return stroke;
  const sm = pts.map((p, i) => {
    if (i === 0 || i === pts.length - 1) return p;
    let x = 0, y = 0, n = 0;
    for (let j = Math.max(0, i - 2); j <= Math.min(pts.length - 1, i + 2); j++) { x += pts[j][0]; y += pts[j][1]; n++; }
    return [x / n, y / n];
  });
  const s = simplify(sm, 1.2);
  return { ...stroke, p: s.flatMap(([x, y]) => [Math.round(x), Math.round(y)]) };
}

// convex hull (monotone chain), clockwise on screen (y down)
export function hull(pts) {
  const P = [...new Map(pts.map(p => [p[0] + ',' + p[1], p])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (P.length < 3) return P;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// polygon area (absolute)
export function area(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length]; a += x1 * y2 - x2 * y1; }
  return Math.abs(a) / 2;
}

// drop the corners that matter least until there are at most n
export function reduce(poly, n = 10) {
  const p = poly.slice();
  while (p.length > n) {
    let best = 0, bi = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[(i - 1 + p.length) % p.length], b = p[i], c = p[(i + 1) % p.length];
      const t = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
      if (i === 0 || t < best) { best = t; bi = i; }
    }
    p.splice(bi, 1);
  }
  return p;
}

// the box around the drawing, with a fallback block if nothing is drawn yet
function bounds(pts) {
  if (!pts.length) return { x0: 74, x1: 186, y0: 70, y1: 100, empty: true };
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0, x1, y0, y1 };
}

// wheels the kid didn't place: one under each end of the body
export function autoWheels(d) {
  const b = bounds(points((d.strokes || []).filter(s => !s.e)));
  const w = b.x1 - b.x0, r = w < 90 ? 0 : 1, R = WHEEL_R[r];
  const inset = Math.min(w * 0.3, R * 0.8 + 4);
  return [{ x: Math.round(b.x0 + inset), y: Math.round(b.y1), r }, { x: Math.round(b.x1 - inset), y: Math.round(b.y1), r }];
}
// keep 2–3 wheels; if there are fewer than 2, put them on for you
export function fixWheels(d) {
  const ws = (d.wheels || []).filter(w => Number.isFinite(w.x) && Number.isFinite(w.y)).slice(0, MAX_WHEELS)
    .map(w => ({ x: w.x, y: w.y, r: clamp(w.r | 0, 0, 2) }));
  return ws.length >= 2 ? ws : autoWheels(d);
}

// 🚗 the drawing → a rally vehicle definition (the same shape as data/rally.json cars)
export function carSpec(d, extra = {}) {
  const raw = points((d.strokes || []).filter(s => !s.e));
  const b = bounds(raw);
  let pts = raw.length ? raw : [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];
  const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
  // shrink giant drawings, stretch tiny ones, so every car fits on the road
  const scale = clamp(Math.min(190 / bw, 70 / bh, Math.max(1, 60 / bw)), 0.2, 4);
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const L = ([x, y]) => [(x - cx) * scale, (y - cy) * scale];
  const w = clamp(bw * scale, 30, 190), h = clamp(bh * scale, 14, 70);
  // the collision shape: the outline of the drawing, at most 10 corners, never thinner than 14
  let hp = hull(pts.map(L));
  if (hp.length < 3 || area(hp) < 200) hp = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const corners = reduce(hp, 10).map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  const bodyBottom = Math.max(...corners.map(c => c[1]));
  const W = Math.max(w, 60);

  // wheels: lab position → mount point on the body (the spring hangs down by `rest`)
  let wheels = fixWheels(d).map(q => {
    const r = WHEEL_R[q.r];
    let [lx, ly] = L([q.x, q.y]);
    lx = clamp(lx, -W / 2 - 12, W / 2 + 12);
    ly -= BASE.rest;
    // the tyres always poke out below the body, so it can roll instead of scraping
    ly = Math.max(ly, bodyBottom + 14 - BASE.rest - r);
    ly = clamp(ly, -h / 2 - 6, h / 2 + 20);
    return { lx: Math.round(lx), ly: Math.round(ly), r, drive: true };
  }).sort((a, b) => a.lx - b.lx);
  // never squashed together: spread them out to a sensible wheelbase
  const gap = (a, b) => Math.max(36, a.r + b.r + 6);
  for (let i = 1; i < wheels.length; i++) if (wheels[i].lx - wheels[i - 1].lx < gap(wheels[i - 1], wheels[i])) wheels[i].lx = wheels[i - 1].lx + gap(wheels[i - 1], wheels[i]);
  let span = wheels[wheels.length - 1].lx - wheels[0].lx;
  let need = 0; for (let i = 1; i < wheels.length; i++) need += gap(wheels[i - 1], wheels[i]);
  const want = Math.max(need, Math.min(W * 0.55, 70));
  if (span < want) {
    const mid = (wheels[0].lx + wheels[wheels.length - 1].lx) / 2;
    wheels.forEach((q, i) => { q.lx = Math.round(mid - want / 2 + want * i / (wheels.length - 1)); });
    span = want;
  }
  // the wheels hold the body up from underneath: keep their middle near the body's middle
  const mid = (wheels[0].lx + wheels[wheels.length - 1].lx) / 2;
  const lim = Math.min(W * 0.18, span * 0.12);
  const off = mid - clamp(mid, -lim, lim);
  if (off) wheels.forEach(q => { q.lx = Math.round(q.lx - off); });

  // heavier when bigger; more engine to match, so big cars still go
  const ar = clamp(area(corners) / (BASE.w * BASE.h), 0.5, 2.2);
  const mass = clamp(0.7 + 0.3 * ar, 0.75, 1.4);
  const avgR = wheels.reduce((s, q) => s + q.r, 0) / wheels.length;
  const nW = wheels.length;
  // how easily it flips backwards: rear wheel distance ÷ height of the middle above the road.
  // The buggy is ≈ 0.84; taller, shorter cars get a gentler engine so they don't just flip
  const rear = wheels[0];
  const tip = Math.max(0.05, -rear.lx / (rear.ly + BASE.rest + rear.r));
  const tame = clamp(tip / 0.84, 0.4, 1);
  // springs stiff enough to hold the body upright: a tall car on close wheels needs firmer ones
  const midX = (wheels[0].lx + wheels[nW - 1].lx) / 2;
  const hold = wheels.reduce((a, q) => a + (q.lx - midX) ** 2, 0);
  const hcg = Math.max(...wheels.map(q => q.ly + BASE.rest + q.r));
  const k = clamp(2.4 * mass * 1500 * hcg / Math.max(1, hold), BASE.k, 240);
  const seatX = clamp(Math.round((wheels[0].lx + wheels[nW - 1].lx) / 2 - 8), -W / 2 + 14, W / 2 - 24);
  return {
    ...BASE,
    id: 'doodle', name: d.name || 'Doodle Car', icon: '🎨', price: 0, text: 'You drew this car!',
    color: d.color || '#FFD84D', trim: d.trim || '#F49B2C',
    w: Math.round(W), h: Math.round(h), corners, wheels, seatX,
    mass, k, damp: BASE.damp * Math.sqrt(k / BASE.k),
    wheelMass: 0.15 * (avgR / 21) ** 1.5,
    torque: Math.round(BASE.torque * mass * (avgR / 21) * (nW === 3 ? 1.1 : 1) * tame),
    maxW: BASE.maxW * (21 / avgR) ** 0.75,
    mu: BASE.mu * (nW === 3 ? 1.08 : 1) * (avgR > 24 ? 1.06 : 1),
    // tall cars on short wheelbases tip over easily, so their wheelies are gentler
    kick: BASE.kick * clamp(span / (h * 1.5 + 20), 0.25, 1),
    inertiaMul: 1,
    art: { cx, cy, scale },
    ...extra,
  };
}

// 0–5 bars for the lab: ⚡ speed, 🛞 grip, 🤸 balance, 🪶 weight
export function stats(spec) {
  const avgR = spec.wheels.reduce((s, q) => s + q.r, 0) / spec.wheels.length;
  const span = spec.wheels[spec.wheels.length - 1].lx - spec.wheels[0].lx;
  const top = spec.maxW * avgR;                              // buggy ≈ 600
  const s5 = v => Math.round(clamp(v, 0, 5));
  return {
    speed: s5((top / 600) * 2.6 + (spec.torque / spec.mass / 24000 - 0.8) * 3),
    grip: s5(spec.mu * 3 + (spec.wheels.length - 2) * 1),
    balance: s5(span / Math.max(60, spec.h * 2.2) * 2 + (avgR > 18 ? 0.5 : 0)),
    weight: s5(spec.mass * 3.6 - 1.6),
  };
}

// compact saves: whole numbers only, at most MAX_POINTS points per doodle
export function pack(strokes) {
  let left = MAX_POINTS;
  const out = [];
  for (const s of strokes) {
    if (left <= 0) break;
    const p = [];
    for (let i = 0; i + 1 < s.p.length && left > 0; i += 2, left--) p.push(Math.round(s.p[i]), Math.round(s.p[i + 1]));
    if (p.length >= 2) out.push({ c: s.c, s: s.s, p, ...(s.e ? { e: 1 } : {}) });
  }
  return out;
}
export function validDoodle(d) {
  return !!d && Array.isArray(d.strokes) && d.strokes.every(s => typeof s.c === 'string' && Array.isArray(s.p) && s.p.every(Number.isFinite));
}

// 🧽 rub out everything within r of (x, y): points go, and a line rubbed through the middle
// splits in two. Real erasing, so the car's shape gets smaller too.
export function eraseAt(strokes, x, y, r) {
  const out = [];
  let changed = false;
  for (const s of strokes) {
    const rr = (r + s.s / 2) ** 2;
    let cur = [];
    const pieces = [];
    for (let i = 0; i + 1 < s.p.length; i += 2) {
      const px = s.p[i], py = s.p[i + 1];
      if ((px - x) ** 2 + (py - y) ** 2 <= rr) { changed = true; if (cur.length) pieces.push(cur); cur = []; }
      else cur.push(px, py);
    }
    if (cur.length) pieces.push(cur);
    if (pieces.length === 1 && pieces[0].length === s.p.length) out.push(s);
    else for (const p of pieces) out.push({ ...s, p });
  }
  return changed ? out : strokes;
}
