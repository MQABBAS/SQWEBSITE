// 🏁 Banana Hill Rally: endless bumpy hills, the same every time for the same seed.
// Pure maths (no drawing), so it can be tested on its own.
// y grows DOWN the screen, like the rest of the game. 40 px = 1 metre.

export const STEP = 20;          // one ground point every 20 px
export const PX_PER_M = 40;
const CHUNK = 1600;               // features (bridges, ice, lava) are planned per chunk

// tiny seeded random helpers
export function hash(n, seed) {
  let x = (Math.imul(n | 0, 374761393) + Math.imul(seed | 0, 668265263)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
function noise(x, seed) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return hash(i, seed) * (1 - u) + hash(i + 1, seed) * u - 0.5;   // -0.5 .. 0.5
}
// how long each kind of special ground is (from a 0..1 random number)
const FEATURE_LEN = {
  bridge: r => 360 + r * 300,
  rope: r => 300 + r * 160,
  ramp: r => 520 + r * 140,
  lava: r => 160 + r * 120,
  mud: r => 260 + r * 200,
};
// the jump: up a wooden kicker (first 30%), then a long smooth landing slope down past a little creek
export function rampShape(t) {
  if (t < 0.3) { const k = t / 0.3; return -64 * k * (2 - k) * 0.5 - 32 * k; }
  const k = (t - 0.3) / 0.7; return -64 * (1 - k * k * (3 - 2 * k));
}
// sizes of the bumps (px): width and height ranges
export const OBSTACLE = {
  rock: { w: [110, 150], h: [20, 30] },
  log: { w: [70, 84], h: [16, 20] },
  hay: { w: [90, 110], h: [20, 26] },
  snowball: { w: [96, 120], h: [20, 28] },
  moonrock: { w: [120, 160], h: [24, 34] },
}
const smooth = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export class Terrain {
  // opts: { seed, base, flat, rise, hills: [{len, amp}], ramp, rampMax, features: {bridge, ice, lava} }
  constructor(opts = {}) {
    this.seed = opts.seed ?? 1;
    this.base = opts.base ?? 420;
    this.flat = opts.flat ?? 520;          // a flat start to get going
    this.rise = opts.rise ?? 0.04;         // slowly climbs up
    this.hills = opts.hills ?? [{ len: 900, amp: 170 }, { len: 330, amp: 50 }, { len: 120, amp: 9 }];
    this.ramp = opts.ramp ?? 2400;         // metres until the hills are at their biggest
    this.rampMax = opts.rampMax ?? 1.9;
    this.featureOdds = opts.features ?? {};
    this.obstacleKinds = opts.obstacles ?? [];     // e.g. ['rock', 'log']: bumps you bounce over
    this.obstacleRate = opts.obstacleRate ?? 0.6;
    this.cache = new Map();
    this.featCache = new Map();
    this.obsCache = new Map();
  }

  // how hilly it gets further away (1 → rampMax)
  difficulty(x) { return 1 + (this.rampMax - 1) * smooth(Math.max(0, x - this.flat) / (this.ramp * PX_PER_M)); }

  raw(x) {
    const d = Math.max(0, x - this.flat);
    const k = smooth(d / 500) * this.difficulty(x);
    let y = this.base - this.rise * d;
    this.hills.forEach((h, i) => { y += noise(x / h.len, this.seed * 7 + i * 101) * h.amp * k * 2; });
    return y;
  }

  // the features in one chunk: [{ type, x0, x1 }]
  features(ci) {
    let f = this.featCache.get(ci);
    if (f) return f;
    f = [];
    const x0 = ci * CHUNK;
    if (x0 > this.flat + 400) {
      let n = 0;
      for (const [type, odds] of Object.entries(this.featureOdds)) {
        if (hash(ci * 13 + n * 5, this.seed + 999) < odds) {
          const len = FEATURE_LEN[type] ? FEATURE_LEN[type](hash(ci + n * 17, this.seed + 3)) : 300 + hash(ci, this.seed + 5) * 400;
          const start = x0 + 200 + hash(ci * 3 + n, this.seed + 7) * (CHUNK - len - 400);
          const s = Math.round(start / STEP) * STEP, e = Math.round((start + len) / STEP) * STEP;
          if (!f.some(o => s < o.x1 + 100 && e > o.x0 - 100)) f.push({ type, x0: s, x1: e });
        }
        n++;
      }
    }
    this.featCache.set(ci, f);
    return f;
  }
  // 🪨 bumps on the road (rocks, logs, hay bales…), never on a bridge, ramp or pond
  obstacles(ci) {
    let o = this.obsCache.get(ci);
    if (o) return o;
    o = [];
    const x0 = ci * CHUNK;
    if (this.obstacleKinds.length && x0 > this.flat + 300) {
      for (let k = 0; k < 3; k++) {
        if (hash(ci * 11 + k, this.seed + 401) > this.obstacleRate * 0.7) continue;
        const kind = this.obstacleKinds[Math.floor(hash(ci * 5 + k, this.seed + 402) * this.obstacleKinds.length)];
        const S = OBSTACLE[kind] || OBSTACLE.rock;
        const w = S.w[0] + hash(ci + k * 3, this.seed + 403) * (S.w[1] - S.w[0]);
        const h = S.h[0] + hash(ci + k * 7, this.seed + 404) * (S.h[1] - S.h[0]);
        const x = Math.round(x0 + 160 + k * 500 + hash(ci * 7 + k, this.seed + 405) * 300);
        let clear = true;
        for (let d = -w; d <= w; d += 40) if (this.featureAt(x + d)) clear = false;
        if (Math.abs(this.raw(x + w / 2) - this.raw(x - w / 2)) > w * 0.6) clear = false;   // not on a cliff
        if (clear) o.push({ kind, x, w, h });
      }
    }
    this.obsCache.set(ci, o);
    if (this.obsCache.size > 200) this.obsCache.delete(this.obsCache.keys().next().value);
    return o;
  }
  obstacleAt(x) {
    const ci = Math.floor(x / CHUNK);
    for (let c = ci - 1; c <= ci + 1; c++) for (const o of this.obstacles(c)) if (Math.abs(x - o.x) <= o.w / 2) return o;
    return null;
  }
  bump(x) {
    const o = this.obstacleAt(x);
    if (!o) return 0;
    const u = (x - o.x) / (o.w / 2);              // -1 .. 1
    return o.h * (Math.cos(u * Math.PI) + 1) / 2;
  }

  featureAt(x) {
    for (const o of this.features(Math.floor(x / CHUNK))) if (x >= o.x0 && x <= o.x1) return o;
    return null;
  }

  // ground height at point index i (cached)
  hi(i) {
    let y = this.cache.get(i);
    if (y !== undefined) return y;
    const x = i * STEP;
    const f = this.featureAt(x);
    if (f && f.type === 'ice') {
      // a frozen pond: smooth and gentle (never a steep icy wall you can't climb)
      const a = this.raw(f.x0), b = this.raw(f.x1), t = (x - f.x0) / (f.x1 - f.x0), ss = t * t * (3 - 2 * t);
      y = a + (b - a) * ss;
    } else if (f && f.type === 'bridge') {
      // a straight plank bridge from one end to the other
      const a = this.raw(f.x0), b = this.raw(f.x1);
      y = a + (b - a) * (x - f.x0) / (f.x1 - f.x0);
    } else if (f && f.type === 'rope') {
      // 🌉 a wobbly rope bridge over a deep chasm: it sags a little in the middle
      const a = this.raw(f.x0), b = this.raw(f.x1), t = (x - f.x0) / (f.x1 - f.x0);
      y = a + (b - a) * t + Math.sin(t * Math.PI) * 24;
    } else if (f && f.type === 'ramp') {
      // 🦘 a wooden ramp, then a little creek to jump over, then a gentle climb out
      y = this.raw(f.x0) + (this.raw(f.x1) - this.raw(f.x0)) * ((x - f.x0) / (f.x1 - f.x0)) + rampShape((x - f.x0) / (f.x1 - f.x0));
    } else if (f && f.type === 'lava') {
      // a little dip with a bouncy lava pool in it
      const a = this.raw(f.x0), b = this.raw(f.x1), t = (x - f.x0) / (f.x1 - f.x0);
      y = a + (b - a) * t + Math.sin(t * Math.PI) * 46;
    } else y = this.raw(x) - this.bump(x);
    if (this.cache.size > 60000) this.cache.clear();
    this.cache.set(i, y);
    return y;
  }

  height(x) {
    const i = Math.floor(x / STEP), t = x / STEP - i;
    return this.hi(i) * (1 - t) + this.hi(i + 1) * t;
  }
  slope(x) { const i = Math.floor(x / STEP); return Math.atan2(this.hi(i + 1) - this.hi(i), STEP); }

  // what the ground is made of here: 'ground' | 'bridge' | 'rope' | 'ramp' | 'mud' | 'ice' | 'lava'
  surface(x) { return this.featureAt(x)?.type || 'ground'; }

  // nearest ground point to a circle (cx, cy, r). Returns null if it doesn't touch.
  // depth > 0 means it is pushed into the ground; (nx, ny) points up out of the ground.
  contact(cx, cy, r, slop = 2) {
    const i0 = Math.floor((cx - r) / STEP) - 1, i1 = Math.floor((cx + r) / STEP) + 1;
    let best = null, bd = Infinity;
    for (let i = i0; i <= i1; i++) {
      const ax = i * STEP, ay = this.hi(i), bx = ax + STEP, by = this.hi(i + 1);
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
      let t = ((cx - ax) * dx + (cy - ay) * dy) / L2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = ax + dx * t, py = ay + dy * t;
      const d2 = (cx - px) ** 2 + (cy - py) ** 2;
      if (d2 < bd) { bd = d2; best = { px, py, dx, dy }; }
    }
    const under = cy > this.height(cx);           // fell through? push back up
    const dist = Math.sqrt(bd);
    if (!under && dist >= r + slop) return null;
    let nx, ny;
    if (under || dist < 1e-6) {
      const L = Math.hypot(best.dx, best.dy);
      nx = best.dy / L; ny = -best.dx / L;          // the segment's "up" side
    } else { nx = (cx - best.px) / dist; ny = (cy - best.py) / dist; }
    const depth = under ? r + dist : r - dist;
    return { x: best.px, y: best.py, nx, ny, depth, surf: this.surface(best.px) };
  }
}
