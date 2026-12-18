// 🛠️ Plane Hangar rules (pure, no DOM): plane parts, paint, stats and the numbers Fly! uses.
// A plane is a plain object, so it saves as JSON and every old or broken save can be repaired.
import { ALL_OPEN, SHOP_LOCKS } from '../../core/Open.js';

export const SLOTS = ['body', 'wings', 'tail', 'engine', 'nose'];
export const SLOT_NAMES = { body: 'Body', wings: 'Wings', tail: 'Tail', engine: 'Engine', nose: 'Nose' };
export const MAX_PLANES = 3, MAX_STICKERS = 8, ART_W = 160, ART_H = 130, MAX_ART_POINTS = 600;
export const FIRST_PLANE_COINS = 20, STAR_CAP = 6, PASSPORT = 10;

// stats are nudges on top of a base plane: speed / lift / turn / boost
const S = (speed = 0, lift = 0, turn = 0, boost = 0) => ({ speed, lift, turn, boost });
export const PARTS = {
  body: [
    { id: 'jet', name: 'Jet', icon: '✈️', stats: S(1, 0, 0, 0) },
    { id: 'prop', name: 'Prop plane', icon: '🛩️', stats: S(0, 1, 1, 0) },
    { id: 'jumbo', name: 'Jumbo', icon: '🐘', stats: S(0, -1, -1, 1) },
    { id: 'glider', name: 'Glider', icon: '🪁', stats: S(-1, 2, 1, -1) },
    { id: 'seaplane', name: 'Seaplane', icon: '🌊', stats: S(0, 1, 0, 0) },
    { id: 'rocket', name: 'Rocket', icon: '🚀', needs: 'passport', stats: S(2, -1, -1, 2) },
  ],
  wings: [
    { id: 'straight', name: 'Straight', icon: '➖', stats: S(0, 1, 0, 0) },
    { id: 'swept', name: 'Swept', icon: '〽️', stats: S(1, 0, 0, 0) },
    { id: 'delta', name: 'Delta', icon: '🔺', stats: S(1, -1, 1, 0) },
    { id: 'biplane', name: 'Biplane', icon: '🟰', price: 180, stats: S(-1, 2, 2, 0) },
    { id: 'giant', name: 'Giant', icon: '🦅', price: 240, stats: S(0, 2, -1, 0) },
  ],
  tail: [
    { id: 'classic', name: 'Classic', icon: '⛵', stats: S(0, 0, 1, 0) },
    { id: 'ttail', name: 'T-tail', icon: '🔨', stats: S(0, 1, 0, 0) },
    { id: 'twin', name: 'Twin', icon: '✌️', stats: S(0, 0, 2, 0) },
    { id: 'banana', name: 'Banana', icon: '🍌', stats: S(0, 0, 1, 1) },
  ],
  engine: [
    { id: 'propeller', name: 'Propeller', icon: '🌀', stats: S(0, 1, 1, 0) },
    { id: 'jet', name: 'Jet', icon: '💨', stats: S(1, 0, 0, 1) },
    { id: 'twin', name: 'Twin jets', icon: '⚡', price: 300, stats: S(2, 0, 0, 1) },
    { id: 'rocket', name: 'Rocket', icon: '🔥', needs: 'passport', stats: S(2, 0, -1, 3) },
  ],
  nose: [
    { id: 'round', name: 'Round', icon: '⚪', stats: S(0, 0, 0, 0) },
    { id: 'pointy', name: 'Pointy', icon: '📐', stats: S(1, 0, 0, 0) },
    { id: 'cat', name: 'Cat face', icon: '😺', stats: S(0, 0, 1, 0) },
    { id: 'shark', name: 'Shark', icon: '🦈', price: 120, stats: S(1, 0, 0, 1) },
  ],
};
const BASE = S(2, 2, 2, 1);
export const partOf = (slot, id) => PARTS[slot]?.find(p => p.id === id);
export const partKey = (slot, id) => `${slot}:${id}`;

// paint: the doodle colours plus metallic gold and silver
export const PAINT = ['#FF6B5E', '#FFB347', '#FFD84D', '#7CE8A3', '#5BC0FF', '#B79CFF', '#FF8FB1', '#8A6A4F', '#FFFFFF', '#3A3340', '#E8B923', '#C9D1DC'];
export const PATTERNS = [
  { id: 'none', name: 'Plain', icon: '⬜' }, { id: 'stripes', name: 'Stripes', icon: '🦓' }, { id: 'dots', name: 'Dots', icon: '🔴' },
  { id: 'stars', name: 'Stars', icon: '⭐' }, { id: 'flames', name: 'Flames', icon: '🔥' }, { id: 'zigzag', name: 'Zigzag', icon: '⚡' },
  { id: 'checks', name: 'Checks', icon: '🏁' },
];
export const STICKERS = ['🍌', '⭐', '❤️', '😺', '🐔', '🌈', '⚡', '🌸', '🔥', '👑', '🌙', '🎉'];
export const NAMES = ['Banana Jet', 'Sky Zoomer', 'Cloud Hopper', 'Captain Purr', 'Sunny Flyer', 'Star Glider', 'Wiggle Wing', 'Moon Racer'];

let seq = 0;
export const newId = () => 'p' + Date.now().toString(36) + (seq++).toString(36);
export function newPlane(name = 'Banana Jet') {
  return { id: newId(), name, body: 'jet', wings: 'straight', tail: 'classic', engine: 'jet', nose: 'round',
    paint: { main: '#FFD84D', stripe: '#5BC0FF', wing: '#FFB347' }, pattern: 'none', number: 7, stickers: [{ e: '🍌', x: -30, y: -2, s: 1 }], art: [], v: 1 };
}
const isColor = c => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : d);
// repair anything: unknown parts, bad colours, too many stickers, too much drawing
export function fixPlane(p) {
  const d = newPlane();
  if (!p || typeof p !== 'object') return d;
  const out = { id: typeof p.id === 'string' && p.id ? p.id.slice(0, 24) : d.id, name: String(p.name ?? d.name).slice(0, 16).trim() || d.name };
  for (const s of SLOTS) out[s] = partOf(s, p[s]) ? p[s] : d[s];
  const pt = p.paint || {};
  out.paint = { main: isColor(pt.main) ? pt.main : d.paint.main, stripe: isColor(pt.stripe) ? pt.stripe : d.paint.stripe, wing: isColor(pt.wing) ? pt.wing : d.paint.wing };
  out.pattern = PATTERNS.some(x => x.id === p.pattern) ? p.pattern : 'none';
  out.number = Math.round(num(p.number, 0, 99, 7));
  out.stickers = (Array.isArray(p.stickers) ? p.stickers : []).filter(s => s && STICKERS.includes(s.e)).slice(0, MAX_STICKERS)
    .map(s => ({ e: s.e, x: num(s.x, -110, 120, 0), y: num(s.y, -50, 40, 0), s: num(s.s, 0.5, 2.5, 1) }));
  let pts = 0;
  out.art = (Array.isArray(p.art) ? p.art : []).filter(s => s && Array.isArray(s.p) && s.p.length >= 2).filter(s => (pts += s.p.length / 2) <= MAX_ART_POINTS)
    .map(s => ({ p: s.p.map(v => num(v, -10, 200, 0)), c: isColor(s.c) ? s.c : '#3A3340', s: num(s.s, 2, 14, 6), ...(s.e ? { e: 1 } : {}) }));
  out.v = Math.max(1, Math.round(num(p.v, 1, 1e9, 1)));
  return out;
}
export const copyPlane = p => ({ ...fixPlane(JSON.parse(JSON.stringify(p))), id: newId(), name: (p.name + ' 2').slice(0, 16) });

// the 1–5 stat bars
export function stats(p) {
  const o = { ...BASE };
  for (const s of SLOTS) { const part = partOf(s, p?.[s]); if (part) for (const k in o) o[k] += part.stats[k]; }
  for (const k in o) o[k] = Math.max(1, Math.min(5, Math.round(o[k])));
  return o;
}
// what Fly! uses: speeds in virtual px/s, turn in rad/s, boost in seconds
export function flightSpec(p) {
  const s = stats(p);
  return {
    topSpeed: 230 + s.speed * 45, climb: 150 + s.lift * 45, turn: 1.3 + s.turn * 0.35, boostTime: 0.6 + s.boost * 0.5,
    glide: 0.4 + s.lift * 0.1, space: p?.engine === 'rocket', float: p?.body === 'seaplane',
  };
}

// hangar save (inside the airport save): planes, the one you fly, parts bought, planes ever finished
export function newHangar() { return { planes: [], active: null, owned: [], made: 0, paid: false }; }
export function fixHangar(h) {
  if (!h || typeof h !== 'object') h = newHangar();
  h.planes = (Array.isArray(h.planes) ? h.planes : []).slice(0, MAX_PLANES).map(fixPlane);
  const ids = new Set(); h.planes = h.planes.filter(p => !ids.has(p.id) && ids.add(p.id));
  if (!h.planes.some(p => p.id === h.active)) h.active = h.planes[0]?.id ?? null;
  h.owned = (Array.isArray(h.owned) ? h.owned : []).filter(k => typeof k === 'string' && SLOTS.some(s => k.startsWith(s + ':') && partOf(s, k.slice(s.length + 1))?.price));
  // 🪙 parts already on your planes stay yours when coins started unlocking them
  for (const p of h.planes) for (const s of SLOTS) { const k = partKey(s, p[s]); if (partOf(s, p[s])?.price && !h.owned.includes(k)) h.owned.push(k); }
  h.made = Math.round(num(h.made, 0, 99, 0)); h.paid = !!h.paid;
  return h;
}
export const activePlane = h => h?.planes?.find(p => p.id === h.active) || null;
// can this part be used? { ok, why: 'buy' | 'passport', price }
export function canUse(slot, id, h, stamps = 0) {
  const part = partOf(slot, id);
  if (!part) return { ok: false, why: 'none' };
  if (ALL_OPEN && !SHOP_LOCKS) return { ok: true };
  if (part.needs === 'passport' && !ALL_OPEN && stamps < PASSPORT) return { ok: false, why: 'passport' };
  if (part.price && !h.owned.includes(partKey(slot, id))) return { ok: false, why: 'buy', price: part.price };
  return { ok: true };
}
export const hangarStars = h => Math.min(STAR_CAP, Math.min(MAX_PLANES, h?.made || 0) + (h?.owned?.length || 0));

export function randomPaint(rand = Math.random) {
  const pick = a => a[Math.floor(rand() * a.length)];
  const main = pick(PAINT);
  let stripe = pick(PAINT); while (stripe === main) stripe = pick(PAINT);
  return { paint: { main, stripe, wing: rand() < 0.5 ? stripe : pick(PAINT) }, pattern: pick(PATTERNS).id };
}
