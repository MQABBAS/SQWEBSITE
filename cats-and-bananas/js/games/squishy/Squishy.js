// 🧸 Squishy Studio rules: pure data + save state (no canvas, no DOM), so it runs in Node tests.
// A squishy is a plain object { shape, color, color2, split, pattern, face, topping, texture, scent, size, fx, sound, name },
// plus optional extras: custom (a drawn outline, packed as a short string), doodle (paint strokes), acc (worn accessories).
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
  // your own drawing: the outline lives in sq.custom (see shapeFromDrawing)
  { id: 'custom', name: 'My drawing', icon: '✏️', cost: 0, r: a => ellR(a, 1.12, 0.92), face: 0.06, custom: true },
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

// a second colour and how it is laid on
export const COLORS2 = [{ id: 'none', c: '#FFFFFF', c2: '#FFFFFF', cost: 0, name: 'One colour' }, ...COLORS];
export const SPLITS = [
  { id: 'half', name: 'Half & half', icon: '◐', cost: 0 }, { id: 'top', name: 'Top & bottom', icon: '◒', cost: 0 },
  { id: 'ombre', name: 'Ombré', icon: '🌅', cost: 30 }, { id: 'swirl', name: 'Swirl', icon: '🍥', cost: 40 },
  { id: 'dots', name: 'Big dots', icon: '🫧', cost: 30 },
];
export const EFFECTS = [
  { id: 'none', name: 'None', icon: '⬜', cost: 0 }, { id: 'hearts', name: 'Heart burst', icon: '💞', blurb: 'Hearts pop out when you squeeze', cost: 0 },
  { id: 'glow', name: 'Glow', icon: '🌟', blurb: 'A soft glow all around', cost: 40 }, { id: 'sparkle', name: 'Sparkle trail', icon: '✨', blurb: 'Sparkles when you stretch it', cost: 50 },
  { id: 'bubbles', name: 'Bubbles', icon: '🫧', blurb: 'Bubbles float up', cost: 50 }, { id: 'rainbow', name: 'Rainbow shine', icon: '🌈', blurb: 'A rainbow shimmer', cost: 80 },
];
export const SOUNDS = [
  { id: 'classic', name: 'Classic', icon: '🫳', cost: 0 }, { id: 'quiet', name: 'Quiet', icon: '🤫', cost: 0 },
  { id: 'squeak', name: 'Squeaky toy', icon: '🐭', cost: 20 }, { id: 'slime', name: 'Slime', icon: '🟢', cost: 30 },
  { id: 'pop', name: 'Bubble pop', icon: '🫧', cost: 30 }, { id: 'boing', name: 'Boing', icon: '🌀', cost: 40 },
];
// worn on the squishy (up to ACC_MAX at once). at: where it starts (face / top / neck / cheek / side)
export const ACCESSORIES = [
  { id: 'glasses', name: 'Glasses', icon: '👓', cost: 0, at: 'face' }, { id: 'bowtie', name: 'Bow tie', icon: '🦋', cost: 0, at: 'neck' },
  { id: 'plaster', name: 'Plaster', icon: '🩹', cost: 0, at: 'cheek' }, { id: 'mustache', name: 'Mustache', icon: '🥸', cost: 20, at: 'lip' },
  { id: 'scarf', name: 'Scarf', icon: '🧣', cost: 30, at: 'neck' }, { id: 'tophat', name: 'Little hat', icon: '🎩', cost: 40, at: 'top' },
  { id: 'cap', name: 'Cap', icon: '🧢', cost: 30, at: 'top' }, { id: 'headphones', name: 'Headphones', icon: '🎧', cost: 50, at: 'top' },
  { id: 'flowers', name: 'Flower crown', icon: '🌼', cost: 50, at: 'top' }, { id: 'clips', name: 'Star clips', icon: '⭐', cost: 20, at: 'clip' },
  { id: 'earrings', name: 'Earrings', icon: '💎', cost: 40, at: 'ears' }, { id: 'backpack', name: 'Backpack', icon: '🎒', cost: 60, at: 'side' },
  { id: 'necklace', name: 'Pearls', icon: '📿', cost: 40, at: 'neck' }, { id: 'monocle', name: 'Monocle', icon: '🧐', cost: 30, at: 'eye' },
];
export const ACC_MAX = 3;
// paint-on colours and brush sizes (as a share of R)
export const INKS = ['#4A3B2A', '#FFFFFF', '#FF4F7B', '#FF9F43', '#FFD84D', '#3FBF6B', '#3FA3FF', '#9B6BFF'];
export const BRUSHES = [0.035, 0.07, 0.13];
export const DOODLE_MAX = 300;     // points of paint per squishy

// the designer's tabs, in order (single-choice parts; accessories, drawing and paint have their own tabs)
export const PARTS = [
  { key: 'shape', name: 'Shape', icon: '🧸', list: SHAPES },
  { key: 'color', name: 'Colour', icon: '🎨', list: COLORS },
  { key: 'pattern', name: 'Pattern', icon: '✨', list: PATTERNS },
  { key: 'face', name: 'Face', icon: '😊', list: FACES },
  { key: 'topping', name: 'Topping', icon: '🎀', list: TOPPINGS },
  { key: 'texture', name: 'Squish', icon: '🫳', list: TEXTURES },
  { key: 'scent', name: 'Scent', icon: '👃', list: SCENTS },
  { key: 'size', name: 'Size', icon: '📏', list: SIZES },
  { key: 'color2', name: 'Two-tone', icon: '🌈', list: COLORS2 },
  { key: 'split', name: 'Split', icon: '◐', list: SPLITS },
  { key: 'fx', name: 'Effect', icon: '✨', list: EFFECTS },
  { key: 'sound', name: 'Sound', icon: '🎵', list: SOUNDS },
];
// a second colour you already own as a first colour is yours for both
const OWN_AS = { color2: 'color' };
export const partList = key => PARTS.find(p => p.key === key)?.list || [];
export const item = (key, id) => { const l = partList(key); return l.find(x => x.id === id) || l[0]; };

export const SHELF_MAX = 30;
export const COIN_CAP = 30;          // coins from squeezing, per day
export const BAG_PRICE = 60;         // an extra mystery bag (the first each day is free)
export const BADGES = [10, 50, 100, 250, 500, 1000, 2500, 5000];
export const RUSH_SECS = 15;

export const DEFAULT = { shape: 'bun', color: 'cream', pattern: 'blush', face: 'kawaii', topping: 'none', texture: 'slow', scent: 'banana', size: 'regular',
  color2: 'none', split: 'half', fx: 'none', sound: 'classic' };

export function newState() {
  return { v: 2, cur: { ...DEFAULT, name: 'Bao the Bun' }, curId: null, shelf: [], owned: [], total: 0, coinDay: '', coinN: 0, bagDay: '', badges: [], rushBest: 0, nextId: 1,
    quest: { day: '', p: {}, got: [] }, album: [], lastCustom: '' };
}
export function fix(s) {
  const d = newState();
  for (const k in d) if (s[k] === undefined) s[k] = d[k];
  if (!s.quest || typeof s.quest !== 'object') s.quest = d.quest;
  if (!s.quest.p || typeof s.quest.p !== 'object') s.quest.p = {};
  if (!Array.isArray(s.quest.got)) s.quest.got = [];
  if (!Array.isArray(s.album)) s.album = [];
  s.album = s.album.filter(ph => ph && typeof ph.code === 'string').slice(0, ALBUM_MAX);
  if (typeof s.lastCustom !== 'string' || s.lastCustom.length !== N * 4 || !unpack(s.lastCustom)) s.lastCustom = '';
  s.cur = clean(s.cur);
  s.shelf = s.shelf.filter(Boolean).map(clean);
  return s;
}
// keep only known parts (old saves, hand-edited saves, friends' codes)
export function clean(sq) {
  const o = { ...DEFAULT, ...(sq && typeof sq === 'object' ? sq : {}) };
  for (const p of PARTS) if (!p.list.some(x => x.id === o[p.key])) o[p.key] = DEFAULT[p.key];
  o.name = String(o.name || nameFor(o, 0)).slice(0, 24);
  // a drawn outline must unpack to N good points, or it's a bun again
  if (o.shape === 'custom') { const c = typeof o.custom === 'string' && unpack(o.custom); if (!c || c.length !== N * 2) { o.shape = 'bun'; delete o.custom; } }
  else delete o.custom;
  // paint strokes: known inks and brushes, well-formed point strings, within the size cap
  if (Array.isArray(o.doodle)) {
    let left = DOODLE_MAX; const out = [];
    for (const st of o.doodle.slice(0, 60)) {
      if (!st || typeof st !== 'object' || typeof st.p !== 'string') continue;
      const v = unpack(st.p); if (!v || v.length < 2) continue;
      const n = Math.min(v.length / 2, left); if (n < 1) break;
      left -= n;
      out.push({ c: Math.max(0, Math.min(INKS.length - 1, st.c | 0)), w: Math.max(0, Math.min(BRUSHES.length - 1, st.w | 0)), p: st.p.slice(0, n * 4) });
    }
    if (out.length) o.doodle = out; else delete o.doodle;
  } else delete o.doodle;
  // accessories: known ones, no repeats, at most ACC_MAX, positions kept near the squishy
  if (Array.isArray(o.acc)) {
    const seen = new Set(), out = [];
    for (const a of o.acc) {
      if (!a || !ACCESSORIES.some(x => x.id === a.id) || seen.has(a.id) || out.length >= ACC_MAX) continue;
      seen.add(a.id);
      const num = v => Math.round(Math.max(-1.9, Math.min(1.9, Number(v) || 0)) * 100) / 100;
      out.push({ id: a.id, x: num(a.x), y: num(a.y) });
    }
    if (out.length) o.acc = out; else delete o.acc;
  } else delete o.acc;
  return o;
}

// ---------- packing numbers into short strings ----------
// each value (in R units, -2..2) becomes 2 base-36 characters, 0.01 apart
const P0 = 2, PK = 100;
export function pack(vals) {
  let out = '';
  for (const v of vals) out += Math.round((Math.max(-P0, Math.min(P0, v)) + P0) * PK).toString(36).padStart(2, '0');
  return out;
}
export function unpack(str) {
  if (typeof str !== 'string' || str.length % 2 || !/^[0-9a-z]*$/.test(str)) return null;
  const out = [];
  for (let i = 0; i < str.length; i += 2) { const q = parseInt(str.slice(i, i + 2), 36); if (q > P0 * 2 * PK) return null; out.push(q / PK - P0); }
  return out;
}

export const dayKey = (now = Date.now()) => { const d = new Date(now); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const priceOf = (key, id, little = false) => { const c = item(key, id).cost || 0; return little ? Math.ceil(c / 2) : c; };
export const accItem = id => ACCESSORIES.find(a => a.id === id);
const costOf = (key, id) => (key === 'acc' ? accItem(id)?.cost : item(key, id).cost) || 0;
export const priceOfAny = (key, id, little = false) => { const c = costOf(key, id); return little ? Math.ceil(c / 2) : c; };
export const isOwned = (s, key, id) => !costOf(key, id) || s.owned.includes(`${OWN_AS[key] || key}:${id}`);
export function unlock(s, key, id) { const k = `${OWN_AS[key] || key}:${id}`; if (!s.owned.includes(k)) s.owned.push(k); }
// every part this squishy uses that you don't own yet
export const lockedParts = (s, sq) => PARTS.filter(p => !isOwned(s, p.key, sq[p.key])).map(p => p.key);
// the same, as { key, id, name, cost } items, accessories included (what the save button charges for)
export function lockedItems(s, sq, little = false) {
  const out = lockedParts(s, sq).map(key => ({ key, id: sq[key], name: item(key, sq[key]).name || sq[key], cost: priceOfAny(key, sq[key], little) }));
  for (const a of sq.acc || []) if (!isOwned(s, 'acc', a.id)) out.push({ key: 'acc', id: a.id, name: accItem(a.id).name, cost: priceOfAny('acc', a.id, little) });
  return out;
}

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
  frog: ['Ribbit', 'Hopper', 'Lily'], cake: ['Cupcake', 'Frosty', 'Slice'], custom: ['Doodle', 'Scribble', 'Blob', 'Squiggle'] };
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
  const pickFrom = (list, minCost) => { const l = list.filter(x => (x.cost || 0) >= minCost && !x.custom); const L = l.length ? l : list; return L[Math.floor(rand() * L.length)].id; };
  const fancy = rarity.id === 'super' ? 80 : rarity.id === 'rare' ? 30 : 0;
  const sq = {
    shape: pickFrom(SHAPES, fancy ? 60 : 0), color: rarity.id === 'super' && rand() < 0.5 ? 'gold' : pickFrom(COLORS, fancy ? 30 : 0),
    pattern: rarity.id === 'super' ? pickFrom(PATTERNS, 100) : pickFrom(PATTERNS, fancy ? 30 : 0),
    face: pickFrom(FACES, 0), topping: pickFrom(TOPPINGS, fancy ? 30 : 0), texture: pickFrom(TEXTURES, 0), scent: pickFrom(SCENTS, 0), size: rarity.id === 'super' ? 'jumbo' : pickFrom(SIZES, 0),
    color2: 'none', split: 'half', fx: rarity.id === 'super' ? pickFrom(EFFECTS, 40) : 'none', sound: 'classic',
  };
  if (rarity.id !== 'common') { sq.color2 = pickFrom(COLORS, 0); sq.split = pickFrom(SPLITS, 0); }
  if (sq.color2 === sq.color) sq.color2 = 'none';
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
// custom: the packed outline of a drawn shape (used when shapeId is 'custom')
export function outline(shapeId, R, n = N, custom = null) {
  if (shapeId === 'custom') {
    const v = typeof custom === 'string' ? unpack(custom) : null;
    if (v && v.length === N * 2) {
      const pts = []; for (let i = 0; i < N; i++) pts.push({ x: v[i * 2] * R, y: v[i * 2 + 1] * R });
      return n === N ? pts : resample(pts, n);
    }
  }
  const sh = SHAPES.find(x => x.id === shapeId && !x.custom) || SHAPES[0];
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

export const outlineOf = (sq, R, n = N) => outline(sq.shape, R, n, sq.custom);

// ---------- draw your own shape ----------
// does any edge of this closed polygon cross another one?
export function selfCrossing(pts) {
  const n = pts.length;
  const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = pts[i], b = pts[(i + 1) % n], c = pts[j], d = pts[(j + 1) % n];
    if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return true;
  }
  return false;
}
// n points spaced evenly along a closed path
export function resample(pts, n) {
  const m = pts.length, L = [0];
  for (let i = 0; i < m; i++) { const p = pts[i], q = pts[(i + 1) % m]; L.push(L[i] + Math.hypot(q.x - p.x, q.y - p.y)); }
  const total = L[m] || 1, out = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const d = (k / n) * total;
    while (j < m - 1 && L[j + 1] < d) j++;
    const p = pts[j], q = pts[(j + 1) % m], seg = (L[j + 1] - L[j]) || 1, f = (d - L[j]) / seg;
    out.push({ x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f });
  }
  return out;
}
// raw finger points (any units, y down) → { ok, custom (packed), fixed } or { ok: false, why }
// why: 'short' (too few points / too small), 'flat' (a line, not a loop)
export function shapeFromDrawing(raw) {
  let pts = (raw || []).filter(p => p && isFinite(p.x) && isFinite(p.y)).map(p => ({ x: +p.x, y: +p.y }));
  // drop points that sit on top of each other
  pts = pts.filter((p, i) => !i || Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) > 0.5);
  if (pts.length < 8) return { ok: false, why: 'short' };
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
  if (Math.max(bw, bh) < 20) return { ok: false, why: 'short' };
  // smooth the wobbles, then space the points evenly
  let p = resample(pts, 96);
  for (let pass = 0; pass < 2; pass++) p = p.map((q, i) => { const a = p[(i + 95) % 96], b = p[(i + 1) % 96]; return { x: (a.x + q.x * 2 + b.x) / 4, y: (a.y + q.y * 2 + b.y) / 4 }; });
  p = resample(p, N);
  let A = area(p);
  if (Math.abs(A) < 0.12 * bw * bh) return { ok: false, why: 'flat' };
  let fixed = false;
  // a loop that crosses itself is tidied into a shape you can see all the way round from the middle
  const mid = () => { let x = 0, y = 0; for (const q of p) { x += q.x; y += q.y; } return { x: x / p.length, y: y / p.length }; };
  if (selfCrossing(p)) {
    const m = mid();
    p = [...p].sort((a, b) => Math.atan2(a.y - m.y, a.x - m.x) - Math.atan2(b.y - m.y, b.x - m.x));
    p = resample(p, N); fixed = true;
    if (selfCrossing(p)) return { ok: false, why: 'flat' };
    A = area(p);
  }
  if (A < 0) p.reverse();               // same turning direction as the built-in shapes
  // centre it, and size it so its area matches a circle of radius 1 (capped so it fits on the table)
  const m = mid();
  p = p.map(q => ({ x: q.x - m.x, y: q.y - m.y }));
  let k = 1 / Math.sqrt(Math.abs(area(p)) / Math.PI);
  const ex = Math.max(...p.map(q => Math.abs(q.x))), ey = Math.max(...p.map(q => Math.abs(q.y)));
  k = Math.min(k, 1.55 / ex, 1.25 / ey);
  p = p.map(q => ({ x: q.x * k, y: q.y * k }));
  // point 0 is the top (toppings sit there)
  let top = 0, best = -1e9;
  p.forEach((q, i) => { const s = -q.y - Math.abs(q.x) * 0.6; if (s > best) { best = s; top = i; } });
  p = [...p.slice(top), ...p.slice(0, top)];
  const custom = pack(p.flatMap(q => [q.x, q.y]));
  // packing rounds to 0.01: make sure the stored shape is still clean
  const back = outline('custom', 1, N, custom);
  if (selfCrossing(back) || area(back) <= 0) return { ok: false, why: 'flat' };
  return { ok: true, custom, fixed };
}

// ---------- paint on your squishy ----------
export const doodlePoints = sq => (sq.doodle || []).reduce((a, st) => a + st.p.length / 4, 0);
// a stroke from points in R units: { c, w, p } (or null if there's no room left)
export function makeStroke(sq, c, w, pts) {
  const room = DOODLE_MAX - doodlePoints(sq);
  if (room < 1 || !pts.length) return null;
  return { c, w, p: pack(pts.slice(0, room).flatMap(q => [q.x, q.y])) };
}

// ---------- accessories ----------
// where an accessory first goes, from the shape's own outline (R = 1 units)
export function accSpot(sq, id) {
  const a = accItem(id), pts = outlineOf(sq, 1), face = item('shape', sq.shape).face || 0.06;
  const ys = pts.map(p => p.y), xs = pts.map(p => p.x);
  const top = Math.min(...ys), bot = Math.max(...ys), right = Math.max(...xs);
  const at = a?.at || 'face';
  const spot = { face: [0, face], eye: [0.28, face], lip: [0, face + 0.2], cheek: [-0.42, face + 0.22], neck: [0, face + (bot - face) * 0.55],
    top: [0, top + 0.06], clip: [-0.42, top * 0.7], ears: [0, face + 0.05], side: [right * 0.82, face + 0.15] }[at] || [0, 0];
  return { x: Math.round(spot[0] * 100) / 100, y: Math.round(spot[1] * 100) / 100 };
}
// tap an accessory on/off. Returns 'on' | 'off' | 'full'
export function toggleAcc(sq, id) {
  if (!accItem(id)) return 'off';
  sq.acc = sq.acc || [];
  const i = sq.acc.findIndex(a => a.id === id);
  if (i >= 0) { sq.acc.splice(i, 1); if (!sq.acc.length) delete sq.acc; return 'off'; }
  if (sq.acc.length >= ACC_MAX) return 'full';
  sq.acc.push({ id, ...accSpot(sq, id) });
  return 'on';
}

// ---------- daily quests ----------
// ev: the event that moves it on; need: how many
export const QUESTS = [
  { id: 'sq20', ev: 'squeeze', need: 20, icon: '🫳', name: 'Squeeze 20 times', coins: 10 },
  { id: 'sq50', ev: 'squeeze', need: 50, icon: '💪', name: 'Squeeze 50 times', coins: 15 },
  { id: 'st5', ev: 'stretch', need: 5, icon: '↔️', name: 'Stretch it 5 times', coins: 10 },
  { id: 'pk5', ev: 'poke', need: 5, icon: '👉', name: 'Poke 5 dents in it', coins: 10 },
  { id: 'rush10', ev: 'rush10', need: 1, icon: '⏱️', name: 'Get 10+ in a Squish Rush', coins: 15 },
  { id: 'jelly', ev: 'saveJelly', need: 1, icon: '🍮', name: 'Save a jelly squishy', coins: 10 },
  { id: 'drawn', ev: 'saveDrawn', need: 1, icon: '✏️', name: 'Save a squishy you drew', coins: 20 },
  { id: 'paint', ev: 'savePaint', need: 1, icon: '🖍️', name: 'Save a squishy you painted on', coins: 15 },
  { id: 'dress', ev: 'saveAcc2', need: 1, icon: '🎀', name: 'Save one wearing 2 accessories', coins: 15 },
  { id: 'two', ev: 'saveTwo', need: 1, icon: '🌈', name: 'Save a two-tone squishy', coins: 10 },
  { id: 'photo', ev: 'photo', need: 2, icon: '📸', name: 'Take 2 photos', coins: 10 },
  { id: 'bounce', ev: 'bounce', need: 15, icon: '🐾', name: 'Bounce friends together 15 times', coins: 15 },
  { id: 'sniff', ev: 'sniff', need: 3, icon: '👃', name: 'Sniff 3 times', coins: 5 },
  { id: 'share', ev: 'share', need: 1, icon: '🔁', name: 'Make a share code', coins: 5 },
];
export const QUESTS_A_DAY = 3;
const hashStr = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// today's quests: the same 3 all day, new ones (and fresh progress) tomorrow
export function todayQuests(s, now = Date.now()) {
  const day = dayKey(now);
  if (s.quest.day !== day) s.quest = { day, p: {}, got: [] };
  let h = hashStr(day);
  const pool = [...QUESTS], out = [];
  while (out.length < QUESTS_A_DAY) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const q = pool.splice(h % pool.length, 1)[0];
    if (out.some(o => o.ev === q.ev)) continue;
    out.push(q);
  }
  return out.map(q => { const have = Math.min(q.need, s.quest.p[q.ev] || 0); return { ...q, have, done: have >= q.need, claimed: s.quest.got.includes(q.id) }; });
}
// something happened: returns today's quests that this event just finished
export function questEvent(s, ev, n = 1, now = Date.now()) {
  const before = todayQuests(s, now);
  if (!before.some(q => q.ev === ev)) return [];
  s.quest.p[ev] = (s.quest.p[ev] || 0) + n;
  const after = todayQuests(s, now);
  return after.filter((q, i) => q.done && !before[i].done);
}
export const questsReady = (s, now = Date.now()) => todayQuests(s, now).filter(q => q.done && !q.claimed).length;
// collect a finished quest: returns the coins (0 if not done or already collected)
export function claimQuest(s, id, now = Date.now()) {
  const q = todayQuests(s, now).find(x => x.id === id);
  if (!q || !q.done || q.claimed) return 0;
  s.quest.got.push(id);
  return q.coins;
}
// the quest events a saved design counts for
export function saveEvents(sq) {
  const ev = ['save'];
  if (sq.texture === 'jelly') ev.push('saveJelly');
  if (sq.shape === 'custom') ev.push('saveDrawn');
  if (sq.doodle?.length) ev.push('savePaint');
  if ((sq.acc || []).length >= 2) ev.push('saveAcc2');
  if (sq.color2 && sq.color2 !== 'none') ev.push('saveTwo');
  return ev;
}

// ---------- share codes ----------
// a squishy as a short code a friend can type or paste in. No network: it's all in the code.
const CODE_KEYS = ['shape', 'color', 'pattern', 'face', 'topping', 'texture', 'scent', 'size', 'color2', 'split', 'fx', 'sound'];
const b64e = str => { const b = typeof btoa === 'function' ? btoa(str) : Buffer.from(str, 'binary').toString('base64'); return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64d = str => { const s = str.replace(/-/g, '+').replace(/_/g, '/'); return typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'); };
export const CODE_MAX = 6000;
export function shareCode(sq) {
  const c = clean(sq);
  const arr = [1, ...CODE_KEYS.map(k => c[k] === DEFAULT[k] ? 0 : c[k]), c.name, c.custom || '', (c.acc || []).map(a => [a.id, a.x, a.y]), (c.doodle || []).map(d => [d.c, d.w, d.p])];
  const body = b64e(unescape(encodeURIComponent(JSON.stringify(arr))));
  return 'SQ1-' + body + '-' + (hashStr(body) % 1296).toString(36).padStart(2, '0');
}
// a friend's code → a clean squishy, or null for anything that isn't one
export function readCode(code) {
  try {
    const m = String(code || '').replace(/\s+/g, '').match(/^SQ1-([A-Za-z0-9_-]+)-([0-9a-z]{2})$/i);
    if (!m || m[0].length > CODE_MAX) return null;
    if ((hashStr(m[1]) % 1296).toString(36).padStart(2, '0') !== m[2].toLowerCase()) return null;
    const arr = JSON.parse(decodeURIComponent(escape(b64d(m[1]))));
    if (!Array.isArray(arr) || arr[0] !== 1 || arr.length !== CODE_KEYS.length + 5) return null;
    const sq = {};
    CODE_KEYS.forEach((k, i) => { const v = arr[i + 1]; if (v === 0) sq[k] = DEFAULT[k]; else if (typeof v === 'string') sq[k] = v; });
    const j = CODE_KEYS.length + 1;
    sq.name = typeof arr[j] === 'string' && arr[j].trim() ? arr[j].trim() : undefined;
    if (arr[j + 1]) sq.custom = arr[j + 1];
    if (Array.isArray(arr[j + 2])) sq.acc = arr[j + 2].filter(Array.isArray).map(a => ({ id: a[0], x: a[1], y: a[2] }));
    if (Array.isArray(arr[j + 3])) sq.doodle = arr[j + 3].filter(Array.isArray).map(d => ({ c: d[0], w: d[1], p: d[2] }));
    if (!SHAPES.some(x => x.id === sq.shape) || !COLORS.some(x => x.id === sq.color)) return null;
    return clean(sq);
  } catch { return null; }
}

// ---------- photo booth album ----------
export const BACKDROPS = [
  { id: 'room', name: 'Bedroom', icon: '🛏️' }, { id: 'beach', name: 'Beach', icon: '🏖️' }, { id: 'space', name: 'Space', icon: '🚀' },
  { id: 'candy', name: 'Candy land', icon: '🍭' }, { id: 'garden', name: 'Garden', icon: '🌷' }, { id: 'snow', name: 'Snow day', icon: '⛄' },
];
export const STICKERS = ['⭐', '💖', '🌈', '☁️', '🍌', '🌸', '✨', '🎈', '🍓', '🐾', '🦋', '🎵'];
export const ALBUM_MAX = 12, ALBUM_BYTES = 40000, PHOTO_STICKERS = 12;
// a photo is the design (as a share code), the backdrop and the stickers, never pixels
export function addPhoto(s, sq, bg, stickers = [], now = Date.now()) {
  const st = stickers.slice(0, PHOTO_STICKERS).filter(x => STICKERS[x[0]] != null).map(([i, x, y]) => [i | 0, Math.round(Math.max(0, Math.min(1, x)) * 100) / 100, Math.round(Math.max(0, Math.min(1, y)) * 100) / 100]);
  let code = shareCode(sq);
  if (code.length > 3000) code = shareCode({ ...sq, doodle: undefined });
  const ph = { code, bg: BACKDROPS.some(b => b.id === bg) ? bg : 'room', st, at: now };
  s.album.unshift(ph);
  s.album.length = Math.min(s.album.length, ALBUM_MAX);
  while (s.album.length > 1 && JSON.stringify(s.album).length > ALBUM_BYTES) s.album.pop();
  return ph;
}
export const photoSquishy = ph => readCode(ph?.code) || clean(null);
