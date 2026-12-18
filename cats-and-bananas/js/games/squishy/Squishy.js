// 🧸 Squishy Studio rules: pure data + save state (no canvas, no DOM), so it runs in Node tests.
// A squishy is a plain object { shape, color, color2, pattern, face, topping, texture, scent, size, name }.
// Shapes are outlines in polar form: radius(angle), 1 = a plain circle. Angle 0 = right, +π/2 = down.

const TAU = Math.PI * 2;
const bump = (a, at, w, amp) => { let d = Math.atan2(Math.sin(a - at), Math.cos(a - at)); return amp * Math.exp(-((d / w) ** 2)); };
const superR = (a, n, rx = 1, ry = 1) => (Math.abs(Math.cos(a) / rx) ** n + Math.abs(Math.sin(a) / ry) ** n) ** (-1 / n);
const ellR = (a, rx, ry) => 1 / Math.sqrt((Math.cos(a) / rx) ** 2 + (Math.sin(a) / ry) ** 2);
const UP = -Math.PI / 2;

// r(a): radius at angle a. bend: optional curve applied after (banana). face: where the face sits (y, as a share of R).
export const SHAPES = [
  { id: 'bun', name: 'Bun', icon: '🍞', cost: 0, r: a => ellR(a, 1.12, 0.92) - bump(a, Math.PI / 2, 0.9, 0.08), face: 0.05 },
  { id: 'mochi', name: 'Mochi', icon: '🍡', cost: 0, r: a => ellR(a, 1.22, 0.8), face: 0.08 },
  { id: 'cat', name: 'Kitty', icon: '🐱', cost: 0, r: a => ellR(a, 1.08, 0.94) + bump(a, UP - 0.62, 0.2, 0.42) + bump(a, UP + 0.62, 0.2, 0.42), face: 0.1, ears: 'cat' },
  { id: 'heart', name: 'Heart', icon: '💗', cost: 0, r: a => heartR(a), face: -0.02 },
  { id: 'bear', name: 'Bear', icon: '🐻', cost: 60, r: a => 1 + bump(a, UP - 0.78, 0.24, 0.3) + bump(a, UP + 0.78, 0.24, 0.3), face: 0.1, ears: 'bear' },
  { id: 'bunny', name: 'Bunny', icon: '🐰', cost: 60, r: a => ellR(a, 1, 0.92) + bump(a, UP - 0.3, 0.12, 0.78) + bump(a, UP + 0.3, 0.12, 0.78), face: 0.14, ears: 'bunny' },
  { id: 'star', name: 'Star', icon: '⭐', cost: 80, r: a => 0.86 + 0.26 * Math.cos(5 * (a - UP)) ** 3 * (Math.cos(5 * (a - UP)) > 0 ? 1 : 0.4), face: 0.06 },
  { id: 'cloud', name: 'Cloud', icon: '☁️', cost: 80, r: a => ellR(a, 1.25, 0.78) + (Math.sin(a) < 0.2 ? 0.1 * Math.abs(Math.cos(3.5 * a)) : 0), face: 0.06 },
  { id: 'banana', name: 'Banana', icon: '🍌', cost: 100, r: a => ellR(a, 1.55, 0.5), bend: 0.38, face: 0.02 },
  { id: 'toast', name: 'Toast', icon: '🍞', cost: 100, r: a => superR(a, 4.5, 1.02, 0.92) + bump(a, UP - 0.55, 0.45, 0.16) + bump(a, UP + 0.55, 0.45, 0.16), face: 0.1 },
  { id: 'donut', name: 'Donut', icon: '🍩', cost: 120, r: a => 1.02, face: 0.36, hole: 0.3 },
  { id: 'peach', name: 'Peach', icon: '🍑', cost: 120, r: a => 1 - bump(a, UP, 0.16, 0.13) + bump(a, Math.PI / 2, 0.8, 0.04), face: 0.12 },
  { id: 'frog', name: 'Froggy', icon: '🐸', cost: 150, r: a => ellR(a, 1.2, 0.82) + bump(a, UP - 0.55, 0.22, 0.32) + bump(a, UP + 0.55, 0.22, 0.32), face: 0.18, ears: 'frog' },
  { id: 'cake', name: 'Cake', icon: '🍰', cost: 150, r: a => superR(a, 5, 1.08, 0.86), face: 0.2, drip: true },
];
function heartR(a) {
  // a heart drawn as r(θ): two round lobes on top, a soft point at the bottom
  const t = a - UP;            // 0 = straight up
  const c = Math.cos(t);
  return 0.78 + 0.22 * Math.abs(Math.sin(t)) ** 0.7 - 0.2 * Math.max(0, c) ** 6 + 0.34 * Math.max(0, -c) ** 5 - 0.05;
}

export const COLORS = [
  { id: 'cream', c: '#FFF1D6', c2: '#FFD9A8', cost: 0 }, { id: 'pink', c: '#FFC4DA', c2: '#FF8FB1', cost: 0 },
  { id: 'mint', c: '#C8F5DE', c2: '#7FD9AE', cost: 0 }, { id: 'sky', c: '#CDE8FF', c2: '#8EC9FF', cost: 0 },
  { id: 'lemon', c: '#FFF4A3', c2: '#FFD84D', cost: 0 }, { id: 'lilac', c: '#E6D7FF', c2: '#B79CFF', cost: 0 },
  { id: 'peach', c: '#FFD8C2', c2: '#FF9F7A', cost: 0 }, { id: 'white', c: '#FFFFFF', c2: '#E3E8F0', cost: 0 },
  { id: 'choc', c: '#C9936A', c2: '#8A5A3B', cost: 30 }, { id: 'matcha', c: '#C9E39A', c2: '#86B649', cost: 30 },
  { id: 'berry', c: '#FF8FA3', c2: '#E2456B', cost: 30 }, { id: 'ocean', c: '#9BE7F0', c2: '#3FB4C9', cost: 30 },
  { id: 'grape', c: '#C7A2F0', c2: '#8456C9', cost: 40 }, { id: 'sunset', c: '#FFD36B', c2: '#FF6B8B', cost: 60 },
  { id: 'unicorn', c: '#FFD1F0', c2: '#A7D8FF', cost: 80 }, { id: 'gold', c: '#FFE58A', c2: '#E0A82E', cost: 150 },
];
export const PATTERNS = [
  { id: 'none', name: 'Plain', icon: '⚪', cost: 0 }, { id: 'spots', name: 'Spots', icon: '🔴', cost: 0 },
  { id: 'blush', name: 'Rosy', icon: '😊', cost: 0 }, { id: 'stripes', name: 'Stripes', icon: '〰️', cost: 30 },
  { id: 'hearts', name: 'Hearts', icon: '💕', cost: 40 }, { id: 'stars', name: 'Stars', icon: '✨', cost: 40 },
  { id: 'sprinkles', name: 'Sprinkles', icon: '🧁', cost: 50 }, { id: 'checks', name: 'Checks', icon: '🏁', cost: 50 },
  { id: 'swirl', name: 'Swirl', icon: '🌀', cost: 60 }, { id: 'galaxy', name: 'Galaxy', icon: '🌌', cost: 100 },
  { id: 'glitter', name: 'Glitter', icon: '💎', cost: 120 },
];
export const FACES = [
  { id: 'happy', name: 'Happy', icon: '🙂', cost: 0 }, { id: 'kawaii', name: 'Kawaii', icon: '😊', cost: 0 },
  { id: 'cat', name: 'Kitty mouth', icon: '😺', cost: 0 }, { id: 'sleepy', name: 'Sleepy', icon: '😴', cost: 0 },
  { id: 'wink', name: 'Wink', icon: '😉', cost: 20 }, { id: 'cheeky', name: 'Cheeky', icon: '😛', cost: 20 },
  { id: 'wow', name: 'Wow', icon: '😮', cost: 20 }, { id: 'love', name: 'In love', icon: '😍', cost: 40 },
  { id: 'cool', name: 'Cool', icon: '😎', cost: 60 }, { id: 'none', name: 'No face', icon: '⬜', cost: 0 },
];
export const TOPPINGS = [
  { id: 'none', name: 'None', icon: '⬜', cost: 0 }, { id: 'bow', name: 'Bow', icon: '🎀', cost: 0 },
  { id: 'leaf', name: 'Leaf', icon: '🍃', cost: 0 }, { id: 'cherry', name: 'Cherry', icon: '🍒', cost: 30 },
  { id: 'flower', name: 'Flower', icon: '🌸', cost: 30 }, { id: 'cream', name: 'Whipped cream', icon: '🍦', cost: 40 },
  { id: 'strawberry', name: 'Strawberry', icon: '🍓', cost: 40 }, { id: 'crown', name: 'Crown', icon: '👑', cost: 80 },
  { id: 'halo', name: 'Halo', icon: '😇', cost: 80 }, { id: 'antenna', name: 'Antenna', icon: '📡', cost: 60 },
];
// k = how hard it springs back, damp = how quickly the wobble stops, hold = how fast it squashes when pressed
export const TEXTURES = [
  { id: 'soft', name: 'Soft', icon: '☁️', blurb: 'Springy and soft', k: 70, damp: 11, hold: 140, cost: 0 },
  { id: 'slow', name: 'Slow rise', icon: '🐌', blurb: 'Squash it, watch it rise… slowly', k: 3.2, damp: 13, hold: 140, cost: 0 },
  { id: 'jelly', name: 'Jelly', icon: '🍮', blurb: 'Wibbly wobbly boing', k: 190, damp: 3.2, hold: 170, cost: 40 },
  { id: 'mega', name: 'Mega mush', icon: '🫠', blurb: 'Extra squishy, melts in your hand', k: 1.8, damp: 15, hold: 90, cost: 80, squash: 1.25 },
];
export const SCENTS = [
  { id: 'banana', name: 'Banana', icon: '🍌', cost: 0 }, { id: 'strawberry', name: 'Strawberry', icon: '🍓', cost: 0 },
  { id: 'vanilla', name: 'Vanilla', icon: '🍦', cost: 0 }, { id: 'mango', name: 'Mango', icon: '🥭', cost: 20 },
  { id: 'bubblegum', name: 'Bubblegum', icon: '🫧', cost: 20 }, { id: 'mint', name: 'Mint', icon: '🌿', cost: 20 },
  { id: 'choc', name: 'Chocolate', icon: '🍫', cost: 30 }, { id: 'candyfloss', name: 'Candyfloss', icon: '🍭', cost: 40 },
];
export const SIZES = [
  { id: 'mini', name: 'Mini', icon: '🤏', s: 0.72, cost: 0 }, { id: 'regular', name: 'Regular', icon: '🖐️', s: 1, cost: 0 },
  { id: 'jumbo', name: 'Jumbo', icon: '🙌', s: 1.24, cost: 50 },
];

// the designer's tabs, in order
export const PARTS = [
  { key: 'shape', name: 'Shape', icon: '🧸', list: SHAPES },
  { key: 'color', name: 'Colour', icon: '🎨', list: COLORS },
  { key: 'pattern', name: 'Pattern', icon: '✨', list: PATTERNS },
  { key: 'face', name: 'Face', icon: '😊', list: FACES },
  { key: 'topping', name: 'Topping', icon: '🎀', list: TOPPINGS },
  { key: 'texture', name: 'Squish', icon: '🫳', list: TEXTURES },
  { key: 'scent', name: 'Scent', icon: '👃', list: SCENTS },
  { key: 'size', name: 'Size', icon: '📏', list: SIZES },
];
export const partList = key => PARTS.find(p => p.key === key)?.list || [];
export const item = (key, id) => { const l = partList(key); return l.find(x => x.id === id) || l[0]; };

export const SHELF_MAX = 30;
export const COIN_CAP = 30;          // coins from squeezing, per day
export const BAG_PRICE = 60;         // an extra mystery bag (the first each day is free)
export const BADGES = [10, 50, 100, 250, 500, 1000, 2500, 5000];
export const RUSH_SECS = 15;

export const DEFAULT = { shape: 'bun', color: 'cream', pattern: 'blush', face: 'kawaii', topping: 'none', texture: 'slow', scent: 'banana', size: 'regular' };

export function newState() {
  return { v: 1, cur: { ...DEFAULT, name: 'Bao the Bun' }, curId: null, shelf: [], owned: [], total: 0, coinDay: '', coinN: 0, bagDay: '', badges: [], rushBest: 0, nextId: 1 };
}
export function fix(s) {
  const d = newState();
  for (const k in d) if (s[k] === undefined) s[k] = d[k];
  s.cur = clean(s.cur);
  s.shelf = s.shelf.filter(Boolean).map(clean);
  return s;
}
// keep only known parts (old saves, hand-edited saves)
export function clean(sq) {
  const o = { ...DEFAULT, ...(sq || {}) };
  for (const p of PARTS) if (!p.list.some(x => x.id === o[p.key])) o[p.key] = DEFAULT[p.key];
  o.name = String(o.name || nameFor(o, 0)).slice(0, 24);
  return o;
}

export const dayKey = (now = Date.now()) => { const d = new Date(now); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const priceOf = (key, id, little = false) => { const c = item(key, id).cost || 0; return little ? Math.ceil(c / 2) : c; };
export const isOwned = (s, key, id) => !item(key, id).cost || s.owned.includes(`${key}:${id}`);
export function unlock(s, key, id) { const k = `${key}:${id}`; if (!s.owned.includes(k)) s.owned.push(k); }
// every part this squishy uses that you don't own yet
export const lockedParts = (s, sq) => PARTS.filter(p => !isOwned(s, p.key, sq[p.key])).map(p => p.key);

// one squeeze: counts towards badges, pays a coin until today's cap. Returns { coin, badge }
export function squeeze(s, now = Date.now()) {
  const day = dayKey(now);
  if (s.coinDay !== day) { s.coinDay = day; s.coinN = 0; }
  s.total++;
  let coin = 0;
  if (s.coinN < COIN_CAP) { s.coinN++; coin = 1; }
  let badge = null;
  for (const b of BADGES) if (s.total >= b && !s.badges.includes(b)) { s.badges.push(b); badge = b; }
  if (s.curId) { const sh = s.shelf.find(x => x.id === s.curId); if (sh) sh.squeezes = (sh.squeezes || 0) + 1; }
  return { coin, badge };
}
export const coinsLeft = (s, now = Date.now()) => s.coinDay === dayKey(now) ? COIN_CAP - s.coinN : COIN_CAP;

// ---------- the shelf ----------
export function saveToShelf(s, sq, { asNew = false } = {}) {
  const c = clean(sq);
  if (!asNew && s.curId) {
    const i = s.shelf.findIndex(x => x.id === s.curId);
    if (i >= 0) { s.shelf[i] = { ...s.shelf[i], ...c, id: s.curId }; s.cur = { ...c }; return { ok: true, id: s.curId, updated: true }; }
  }
  if (s.shelf.length >= SHELF_MAX) return { ok: false, why: 'full' };
  const id = 'q' + (s.nextId++);
  s.shelf.push({ ...c, id, fav: false, made: Date.now(), squeezes: 0 });
  s.curId = id; s.cur = { ...c };
  return { ok: true, id };
}
export function pick(s, id) {
  const sh = s.shelf.find(x => x.id === id); if (!sh) return false;
  s.curId = id; s.cur = clean(sh); return true;
}
export function remove(s, id) {
  const i = s.shelf.findIndex(x => x.id === id); if (i < 0) return false;
  s.shelf.splice(i, 1); if (s.curId === id) s.curId = null; return true;
}
export function rename(s, id, name) {
  const sh = s.shelf.find(x => x.id === id); const n = String(name || '').trim().slice(0, 24);
  if (!sh || !n) return false;
  sh.name = n; if (s.curId === id) s.cur.name = n; return true;
}
export function toggleFav(s, id) { const sh = s.shelf.find(x => x.id === id); if (sh) sh.fav = !sh.fav; return !!sh?.fav; }
export const sortedShelf = s => [...s.shelf].sort((a, b) => (b.fav - a.fav) || (a.made - b.made));

// ---------- names ----------
const ADJ = ['Squishy', 'Snuggly', 'Wobbly', 'Puffy', 'Sleepy', 'Jolly', 'Bouncy', 'Fluffy', 'Mushy', 'Sugar', 'Little', 'Dreamy', 'Giggly', 'Cosy', 'Marshmallow', 'Sunny'];
const NOUN = { bun: ['Bao', 'Bun', 'Muffin'], mochi: ['Mochi', 'Dango', 'Pillow'], cat: ['Kitty', 'Whiskers', 'Mittens'], heart: ['Lovebug', 'Sweetheart', 'Hug'],
  bear: ['Teddy', 'Bruin', 'Honey'], bunny: ['Bun-Bun', 'Hops', 'Clover'], star: ['Twinkle', 'Comet', 'Starry'], cloud: ['Nimbus', 'Puff', 'Cotton'],
  banana: ['Nana', 'Bananito', 'Peel'], toast: ['Toasty', 'Crumb', 'Butter'], donut: ['Donny', 'Sprinkle', 'Glaze'], peach: ['Peachy', 'Fuzz', 'Blossom'],
  frog: ['Ribbit', 'Hopper', 'Lily'], cake: ['Cupcake', 'Frosty', 'Slice'] };
export function nameFor(sq, roll = Math.random()) {
  const ns = NOUN[sq.shape] || NOUN.bun;
  const i = Math.floor(roll * 1e6);
  return `${ADJ[i % ADJ.length]} ${ns[Math.floor(i / ADJ.length) % ns.length]}`;
}

// ---------- mystery bag ----------
export const RARITY = [
  { id: 'common', name: 'Common', icon: '🤍', p: 0.7 },
  { id: 'rare', name: 'Rare', icon: '💙', p: 0.24 },
  { id: 'super', name: 'Super rare', icon: '💜', p: 0.06 },
];
export const bagFree = (s, now = Date.now()) => s.bagDay !== dayKey(now);
// rand(): a 0..1 function, so tests can pass a seeded one
export function openBag(s, rand = Math.random, now = Date.now()) {
  const r = rand();
  const rarity = r < 0.06 ? RARITY[2] : r < 0.3 ? RARITY[1] : RARITY[0];
  const pickFrom = (list, minCost) => { const l = list.filter(x => (x.cost || 0) >= minCost); const L = l.length ? l : list; return L[Math.floor(rand() * L.length)].id; };
  const fancy = rarity.id === 'super' ? 80 : rarity.id === 'rare' ? 30 : 0;
  const sq = {
    shape: pickFrom(SHAPES, fancy ? 60 : 0), color: rarity.id === 'super' && rand() < 0.5 ? 'gold' : pickFrom(COLORS, fancy ? 30 : 0),
    pattern: rarity.id === 'super' ? pickFrom(PATTERNS, 100) : pickFrom(PATTERNS, fancy ? 30 : 0),
    face: pickFrom(FACES, 0), topping: pickFrom(TOPPINGS, fancy ? 30 : 0), texture: pickFrom(TEXTURES, 0), scent: pickFrom(SCENTS, 0), size: rarity.id === 'super' ? 'jumbo' : pickFrom(SIZES, 0),
  };
  if (sq.face === 'none') sq.face = 'kawaii';
  sq.name = nameFor(sq, rand());
  sq.rarity = rarity.id;
  // everything in a bag is yours to design with from now on
  const newParts = [];
  for (const p of PARTS) if (!isOwned(s, p.key, sq[p.key])) { unlock(s, p.key, sq[p.key]); newParts.push(p.key); }
  return { sq, rarity, newParts };
}

// ---------- outline maths (shared by the scene and the shelf pictures) ----------
export const N = 48;
// the rest outline for a shape at size R: N points relative to the middle
export function outline(shapeId, R, n = N) {
  const sh = SHAPES.find(x => x.id === shapeId) || SHAPES[0];
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU - Math.PI / 2;
    const r = sh.r(a) * R;
    let x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (sh.bend) y += sh.bend * (x * x) / R - sh.bend * R * 0.55;
    pts.push({ x, y });
  }
  return pts;
}
export function area(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; }
  return a / 2;
}
// is (x, y) inside the polygon?
export function inside(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
