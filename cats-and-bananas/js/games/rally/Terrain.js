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
    this.cache = new Map();
    this.featCache = new Map();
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
          const len = type === 'bridge' ? 360 + hash(ci, this.seed + 3) * 300 : type === 'lava' ? 160 + hash(ci, this.seed + 4) * 120 : 300 + hash(ci, this.seed + 5) * 400;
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
    } else if (f && f.type === 'lava') {
      // a little dip with a bouncy lava pool in it
      const a = this.raw(f.x0), b = this.raw(f.x1), t = (x - f.x0) / (f.x1 - f.x0);
      y = a + (b - a) * t + Math.sin(t * Math.PI) * 46;
    } else y = this.raw(x);
    if (this.cache.size > 60000) this.cache.clear();
    this.cache.set(i, y);
    return y;
  }

  height(x) {
    const i = Math.floor(x / STEP), t = x / STEP - i;
    return this.hi(i) * (1 - t) + this.hi(i + 1) * t;
  }
  slope(x) { const i = Math.floor(x / STEP); return Math.atan2(this.hi(i + 1) - this.hi(i), STEP); }

  // what the ground is made of here: 'ground' | 'bridge' | 'ice' | 'lava'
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
