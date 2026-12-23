// 🎣 Fishing & Aquarium: the rules, with no drawing (tested in Node).
// Cast at the pond, the river or the sea, wait for the big dip, then reel: hold to pull the
// fish in but watch the line's tension, and let go when the fish tugs hard. Every catch is
// gently scooped into a bucket: keep it in your aquarium, or let it swim free.

export const SPOTS = [
  { id: 'pond', name: 'Lily Pond', icon: '🌿', need: 0, water: ['#7CC6B8', '#3E8E86'], sky: ['#BDE8FF', '#F1FBFF'] },
  { id: 'river', name: 'Rushy River', icon: '🏞️', need: 4, water: ['#6FB3E0', '#2F6FA6'], sky: ['#A9DCFF', '#EAF7FF'] },
  { id: 'sea', name: 'Sparkle Sea', icon: '🌊', need: 8, water: ['#4FA3E3', '#174A8C'], sky: ['#9FD4FF', '#FFF1D6'] },
];
// shape: round | long | flat | puff · pattern: none | stripes | spots | rainbow | glow · rarity 1..4
export const FISH = [
  { id: 'guppy', spot: 'pond', name: 'Banana Guppy', shape: 'round', c1: '#FFD84D', c2: '#FF9F43', pattern: 'none', rarity: 1, size: [4, 9] },
  { id: 'minnow', spot: 'pond', name: 'Mud Minnow', shape: 'long', c1: '#B08A5A', c2: '#7A5B36', pattern: 'spots', rarity: 1, size: [5, 12] },
  { id: 'perch', spot: 'pond', name: 'Lily Perch', shape: 'round', c1: '#9BD86A', c2: '#3E7F3A', pattern: 'stripes', rarity: 2, size: [10, 25] },
  { id: 'puff', spot: 'pond', name: 'Bubble Puff', shape: 'puff', c1: '#FFB3D1', c2: '#E86A9A', pattern: 'spots', rarity: 3, size: [8, 16] },
  { id: 'koi', spot: 'pond', name: 'Golden Koi', shape: 'long', c1: '#FFC233', c2: '#FF6B2B', pattern: 'spots', rarity: 4, size: [30, 60] },
  { id: 'trout', spot: 'river', name: 'Speckled Trout', shape: 'long', c1: '#A9C7DA', c2: '#5B7F99', pattern: 'spots', rarity: 1, size: [20, 45] },
  { id: 'carp', spot: 'river', name: 'Pebble Carp', shape: 'round', c1: '#B8B8AE', c2: '#7D7D73', pattern: 'none', rarity: 1, size: [25, 55] },
  { id: 'sunfish', spot: 'river', name: 'Stripy Sunfish', shape: 'round', c1: '#FFB347', c2: '#C0571F', pattern: 'stripes', rarity: 2, size: [10, 22] },
  { id: 'catfish', spot: 'river', name: 'Mossy Whiskers', shape: 'long', c1: '#8C9A55', c2: '#55602E', pattern: 'none', rarity: 2, size: [30, 70], whiskers: true },
  { id: 'darter', spot: 'river', name: 'Rainbow Darter', shape: 'long', c1: '#5BC0FF', c2: '#FF6FA8', pattern: 'rainbow', rarity: 3, size: [6, 12] },
  { id: 'snapper', spot: 'sea', name: 'Coral Snapper', shape: 'round', c1: '#FF7A6B', c2: '#C23B2E', pattern: 'none', rarity: 1, size: [25, 50] },
  { id: 'blue', spot: 'sea', name: 'Ocean Blue', shape: 'round', c1: '#3E8BFF', c2: '#FFD84D', pattern: 'none', rarity: 1, size: [15, 30] },
  { id: 'sunset', spot: 'sea', name: 'Sunset Stripe', shape: 'round', c1: '#FF9F43', c2: '#FFFFFF', pattern: 'stripes', rarity: 2, size: [6, 11] },
  { id: 'ray', spot: 'sea', name: 'Moon Ray', shape: 'flat', c1: '#9B8CE0', c2: '#5A4CA8', pattern: 'spots', rarity: 3, size: [40, 90] },
  { id: 'lantern', spot: 'sea', name: 'Star Lantern', shape: 'round', c1: '#2C3E8C', c2: '#9FF5FF', pattern: 'glow', rarity: 4, size: [12, 24] },
];
export const RARITY = [null, { name: 'Common', w: 55, coins: 8, pull: 0.25 }, { name: 'Uncommon', w: 30, coins: 14, pull: 0.4 }, { name: 'Rare', w: 12, coins: 30, pull: 0.6 }, { name: 'Legendary', w: 3, coins: 80, pull: 0.8 }];
export const DECOR = [
  { id: 'plant', name: 'Swaying weed', icon: '🌿', price: 15 },
  { id: 'coral', name: 'Pink coral', icon: '🪸', price: 25 },
  { id: 'bubbler', name: 'Bubble chest', icon: '🫧', price: 30 },
  { id: 'castle', name: 'Little castle', icon: '🏰', price: 40 },
  { id: 'chest', name: 'Treasure chest', icon: '💰', price: 60 },
  { id: 'ship', name: 'Tiny shipwreck', icon: '⛵', price: 80 },
];
export const TANK_MAX = 12;
export const byId = id => FISH.find(f => f.id === id);

export function newState() { return { v: 1, seed: 7, book: {}, tank: [], decor: [], caught: 0, freed: 0 }; }
export function fix(s) { const d = newState(); for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k]; return s; }
export const species = s => Object.keys(s.book).length;
export const spotOpen = (s, spot) => species(s) >= spot.need;

function rngFrom(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
export function rng(s) { return rngFrom(s.seed++); }

// which fish bites at this spot
export function bite(spotId, r) {
  const list = FISH.filter(f => f.spot === spotId), tot = list.reduce((a, f) => a + RARITY[f.rarity].w, 0);
  let x = r() * tot; for (const f of list) { x -= RARITY[f.rarity].w; if (x <= 0) return f; } return list[0];
}
export function sizeOf(f, r) { const u = Math.pow(r(), 1.6); return Math.round((f.size[0] + (f.size[1] - f.size[0]) * u) * 10) / 10; }

// ---------- waiting for a bite ----------
export const TUNE = {
  little: { wait: [1, 2.5], window: 1.4, gain: 1.35, snap: false, esc: 0.5 },
  explorer: { wait: [1.5, 4], window: 0.9, gain: 1, snap: true, esc: 1 },
  pro: { wait: [2, 5], window: 0.6, gain: 0.85, snap: true, esc: 1.3 },
};
// a schedule: a few little nibbles, then the big dip
export function bitePlan(mode, r) {
  const T = TUNE[mode], at = T.wait[0] + r() * (T.wait[1] - T.wait[0]), n = 1 + Math.floor(r() * 3), nibbles = [];
  for (let i = 0; i < n; i++) nibbles.push(at * (i + 1) / (n + 1));
  return { nibbles, dip: at, until: at + T.window };
}

// ---------- reeling ----------
export function newReel() { return { prog: 0.3, tension: 0, pull: 0, pullT: 0.3 }; }
export function reelStep(R, holding, dt, fish, mode, r) {
  const T = TUNE[mode], str = RARITY[fish.rarity].pull;
  R.pullT -= dt;
  if (R.pullT <= 0) { R.pull = r() < 0.5 ? str * (0.6 + r() * 0.7) : 0.08; R.pullT = 0.35 + r() * 0.8; }
  if (holding) { R.prog += dt * (0.24 - R.pull * 0.16) * T.gain; R.tension += dt * (0.3 + R.pull * 1.5); }
  else { R.prog -= dt * (0.05 + R.pull * 0.14) * T.esc; R.tension -= dt * 0.9; }
  R.tension = Math.max(0, Math.min(T.snap ? 1 : 0.96, R.tension));
  R.prog = Math.min(1, R.prog);
  if (R.prog >= 1) return 'caught';
  if (T.snap && R.tension >= 1) return 'snap';
  if (R.prog <= 0) return 'gone';
  return null;
}

// ---------- after the catch ----------
export function coinsFor(f, size, first) {
  const frac = (size - f.size[0]) / (f.size[1] - f.size[0] || 1);
  return Math.round(RARITY[f.rarity].coins * (0.8 + frac * 0.4)) + (first ? 20 : 0);
}
export function land(s, f, size) {
  const first = !s.book[f.id], record = !first && size > s.book[f.id];
  s.book[f.id] = Math.max(s.book[f.id] || 0, size); s.caught++;
  return { first, record, coins: coinsFor(f, size, first) };
}
export function keep(s, f, size) { if (s.tank.length >= TANK_MAX) return false; s.tank.push({ id: f.id, size, n: s.caught }); return true; }
export function free(s, i) { if (i < 0 || i >= s.tank.length) return false; s.tank.splice(i, 1); s.freed++; return true; }
export function buyDecor(s, id, coins) { const d = DECOR.find(x => x.id === id); if (!d || s.decor.includes(id) || coins < d.price) return 0; s.decor.push(id); return d.price; }
