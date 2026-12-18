// 🪙 Coins, 🧃 Banana Juice cans and 🏁 distance flags along the road.
// Everything is placed from the world's seed, so each world always looks the same.
import { hash, PX_PER_M } from './Terrain.js';

const CHUNK = 1600;
export const FUEL_FIRST_M = 160;
// juice cans get a little further apart the further you drive
// (a full tank gets a car about 220–330 m, so a can is never more than ~200 m away: tense, but fair)
export const fuelGapM = m => Math.min(205, 150 + m * 0.03);

export class Pickups {
  constructor(terrain, startX, opts = {}) {
    this.T = terrain; this.startX = startX; this.seed = terrain.seed;
    this.boostStars = !!opts.boostStars;
    this.chunks = new Map();
    this.taken = new Set();
    // juice cans, worked out ahead of time as you go
    this.fuelX = [];
    let m = FUEL_FIRST_M;
    for (let i = 0; i < 400; i++) { this.fuelX.push(startX + m * PX_PER_M); m += fuelGapM(m); }
  }

  chunk(ci) {
    let c = this.chunks.get(ci);
    if (c) return c;
    c = [];
    const x0 = ci * CHUNK, s = this.seed;
    if (x0 >= this.startX + 400) {
      // two little coin trails per chunk, in an arc over the hill
      for (let g = 0; g < 2; g++) {
        if (hash(ci * 7 + g, s + 50) < 0.2) continue;
        const gx = x0 + 150 + g * 760 + hash(ci * 3 + g, s + 51) * 300;
        if (this.T.featureAt(gx)?.type === 'lava') continue;
        const n = 5 + Math.floor(hash(ci + g, s + 52) * 4);
        const big = hash(ci * 5 + g, s + 53) < 0.18;
        for (let k = 0; k < n; k++) {
          const x = gx + k * 34;
          const arc = Math.sin((k / (n - 1)) * Math.PI) * 26;
          c.push({ id: `c${Math.round(x)}`, kind: 'coin', x, y: this.T.height(x) - 46 - arc, v: big && k === Math.floor(n / 2) ? 25 : 5 });
        }
      }
      if (this.boostStars && hash(ci, s + 60) < 0.5) { const x = x0 + 600 + hash(ci, s + 61) * 400; c.push({ id: `b${Math.round(x)}`, kind: 'boost', x, y: this.T.height(x) - 60 }); }
    }
    this.chunks.set(ci, c);
    if (this.chunks.size > 40) this.chunks.delete(this.chunks.keys().next().value);
    return c;
  }

  // everything you can see between x0 and x1
  visible(x0, x1) {
    const out = [];
    for (let ci = Math.floor(x0 / CHUNK); ci <= Math.floor(x1 / CHUNK); ci++) for (const p of this.chunk(ci)) if (p.x >= x0 && p.x <= x1 && !this.taken.has(p.id)) out.push(p);
    for (const x of this.fuelX) if (x >= x0 && x <= x1 && !this.taken.has('f' + x)) out.push({ id: 'f' + x, kind: 'fuel', x, y: this.T.height(x) - 34 });
    for (let m = Math.ceil((x0 - this.startX) / PX_PER_M / 100) * 100; this.startX + m * PX_PER_M <= x1; m += 100) {
      if (m > 0) { const x = this.startX + m * PX_PER_M; out.push({ id: 'm' + m, kind: 'flag', x, y: this.T.height(x), m }); }
    }
    return out;
  }

  // the next juice can after x (for the little "next juice in…" hint)
  nextFuel(x) { return this.fuelX.find(f => f > x && !this.taken.has('f' + f)); }
}

const OUT = '#3B2A1E';
export function drawPickup(ctx, p, t) {
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
  if (p.kind === 'coin') {
    const sx = Math.abs(Math.cos(t * 3 + p.x * 0.01));
    const r = p.v > 5 ? 15 : 11;
    ctx.scale(Math.max(0.2, sx), 1);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = p.v > 5 ? '#FF9A3D' : '#FFD84D'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2); ctx.strokeStyle = p.v > 5 ? '#FFE066' : '#F2B630'; ctx.stroke();
    if (p.v > 5) { ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('25', 0, 1); }
  } else if (p.kind === 'fuel') {
    const b = Math.sin(t * 4) * 3;
    ctx.translate(0, b);
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#FFF3A6'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.roundRect(-14, -18, 28, 34, 6); ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-6, -25, 12, 8, 2); ctx.fillStyle = '#FF6B5E'; ctx.fill(); ctx.stroke();
    // a little banana on the label
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-10, -8, 20, 16, 4); ctx.fill();
    ctx.strokeStyle = '#F2B630'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -6, 8, 0.4, Math.PI - 0.4); ctx.stroke();
    ctx.fillStyle = OUT; ctx.font = 'bold 9px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('JUICE', 0, 13);
  } else if (p.kind === 'boost') {
    ctx.rotate(t * 2);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 7 : 16; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fillStyle = '#FF8A3D'; ctx.fill(); ctx.stroke();
  } else if (p.kind === 'flag') {
    ctx.fillStyle = '#fff'; ctx.fillRect(-2, -70, 4, 70); ctx.strokeRect(-2, -70, 4, 70);
    ctx.beginPath(); ctx.moveTo(2, -70); ctx.lineTo(44 + Math.sin(t * 5) * 3, -62); ctx.lineTo(2, -50); ctx.closePath();
    ctx.fillStyle = p.m % 500 === 0 ? '#FF6B8B' : '#7FD17A'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = OUT; ctx.font = 'bold 12px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`${p.m} m`, 6, -40);
  }
  ctx.restore();
}
