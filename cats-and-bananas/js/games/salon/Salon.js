// 💇 Salon & Dress-up: the rules, with no drawing (tested in Node).
// A client brings a wish card (hairstyle, hair colour, top colour, one extra). Wash, rinse,
// style, colour, dress and add the extra, then reveal the look in the mirror. Clients who wear a
// hijab choose a scarf colour instead of a hairstyle (no hair washing for them).
// Free Style mode has no wish card: make any look and hang its photo on the salon wall.

export const STYLES = [
  { id: 'short', icon: '💇', name: 'Short', at: 0 }, { id: 'long', icon: '👱', name: 'Long', at: 0 },
  { id: 'curly', icon: '🌀', name: 'Curly', at: 0 }, { id: 'bun', icon: '🍩', name: 'Bun', at: 2 },
  { id: 'puffs', icon: '🎀', name: 'Puffs', at: 4 }, { id: 'buzz', icon: '✂️', name: 'Buzz cut', at: 6 },
];
export const HAIR = [
  { id: 'black', c: '#2B2320', name: 'Black', at: 0 }, { id: 'brown', c: '#6B4226', name: 'Brown', at: 0 },
  { id: 'blonde', c: '#E8C468', name: 'Blonde', at: 0 }, { id: 'ginger', c: '#C8632B', name: 'Ginger', at: 0 },
  { id: 'pink', c: '#FF8FC4', name: 'Fun pink', at: 3 }, { id: 'blue', c: '#5BB8FF', name: 'Fun blue', at: 3 },
  { id: 'purple', c: '#A77BFF', name: 'Fun purple', at: 8 }, { id: 'silver', c: '#D6DCE6', name: 'Silver', at: 12 },
];
export const TOPS = [
  { id: 'red', c: '#FF5E6E', name: 'Red' }, { id: 'orange', c: '#FF9F43', name: 'Orange' }, { id: 'yellow', c: '#FFD84D', name: 'Yellow' },
  { id: 'green', c: '#5FD07A', name: 'Green' }, { id: 'sky', c: '#5BC0FF', name: 'Sky blue' }, { id: 'violet', c: '#9B7BFF', name: 'Violet' },
  { id: 'pink', c: '#FF8FC4', name: 'Pink' }, { id: 'white', c: '#F6F3EE', name: 'White' },
];
// extras map onto the shared cosmetics in Character.js (or the person look's glasses)
export const EXTRAS = [
  { id: 'none', icon: '🚫', name: 'Nothing', at: 0 },
  { id: 'flowerCrown', slot: 'hat', icon: '🌸', name: 'Flower crown', at: 0, hat: true },
  { id: 'bowTie', slot: 'neck', icon: '🎀', name: 'Bow tie', at: 0 },
  { id: 'specs', slot: 'look', icon: '👓', name: 'Glasses', at: 0 },
  { id: 'heartNecklace', slot: 'neck', icon: '💖', name: 'Heart necklace', at: 2 },
  { id: 'sunglasses', slot: 'eyes', icon: '🕶️', name: 'Sunglasses', at: 4 },
  { id: 'facePaint', slot: 'face', icon: '🎨', name: 'Face paint', at: 5 },
  { id: 'heartStarStamps', slot: 'face', icon: '⭐', name: 'Star stickers', at: 7 },
  { id: 'heartGlasses', slot: 'eyes', icon: '😍', name: 'Heart glasses', at: 9 },
  { id: 'partyHat', slot: 'hat', icon: '🥳', name: 'Party hat', at: 10, hat: true },
  { id: 'goldenCrown', slot: 'hat', icon: '👑', name: 'Crown', at: 15, hat: true },
];
export const WALL = 6;

const NAMES = ['Amna', 'Ben', 'Chloe', 'Daniyal', 'Eva', 'Fatima', 'George', 'Hana', 'Ibrahim', 'Jade', 'Kai', 'Layla', 'Musa', 'Nina', 'Oscar', 'Priya', 'Rayan', 'Sofia'];
const SKINS = ['#FFDBAC', '#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#5C3A21'];

export function newState() { return { v: 1, seed: 21, served: 0, stars: 0, perfect: 0, wall: [] }; }
export function fix(s) { const d = newState(); for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k]; if (!Array.isArray(s.wall)) s.wall = []; return s; }
const open = (list, s) => list.filter(x => (x.at || 0) <= s.served);
export const stylesOpen = s => open(STYLES, s);
export const hairOpen = s => open(HAIR, s);
export const extrasOpen = s => open(EXTRAS, s);

function rngFrom(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// the steps of a visit, in order
export const stepsFor = c => c.hijab ? ['scarf', 'top', 'extra', 'reveal'] : ['wash', 'rinse', 'style', 'colour', 'top', 'extra', 'reveal'];

export function makeClient(s) {
  const r = rngFrom(s.seed++);
  const hijab = r() < 0.22;
  const before = { style: pick(r, STYLES.slice(0, 3)).id, hair: pick(r, HAIR.slice(0, 4)).id, top: pick(r, TOPS).id, extra: 'none', scarf: pick(r, TOPS).id };
  const exPool = extrasOpen(s).filter(e => e.id !== 'none' && !(hijab && e.hat));
  let wish;
  do {
    wish = { style: pick(r, stylesOpen(s)).id, hair: pick(r, hairOpen(s)).id, top: pick(r, TOPS).id, extra: pick(r, exPool).id, scarf: pick(r, TOPS).id };
  } while (wish.top === before.top);
  return { id: s.seed, name: pick(r, NAMES), hijab, skin: pick(r, SKINS), size: r() < 0.55 ? 'kid' : 'grown', before, wish };
}

// what the client looks like right now → drawCharacter's hero + cos
export function heroOf(c, look) {
  const L = { ...c.before, ...look }, hairC = HAIR.find(h => h.id === L.hair)?.c || '#2B2320', topC = TOPS.find(t => t.id === L.top)?.c || '#5BC0FF';
  const ex = EXTRAS.find(e => e.id === L.extra) || EXTRAS[0], cos = {};
  if (ex.slot && ex.slot !== 'look') cos[ex.slot] = ex.id;
  return {
    hero: { type: 'person', colors: { main: topC, second: hairC, third: '#3B4A6B' },
      look: { skin: c.skin, hair: L.style, headwear: c.hijab ? 'hijab' : 'none', hijabColor: TOPS.find(t => t.id === L.scarf)?.c, glasses: ex.id === 'specs', size: c.size } },
    cos,
  };
}

// a look matches the wish item by item
export function score(c, look) {
  const keys = c.hijab ? ['scarf', 'top', 'extra'] : ['style', 'hair', 'top', 'extra'];
  const miss = keys.filter(k => look[k] !== c.wish[k]);
  const stars = miss.length === 0 ? 3 : miss.length === 1 ? 2 : 1;
  return { stars, miss };
}
export const payFor = (c, stars, washed = true) => 10 + stars * 5 + (c.hijab ? 0 : washed ? 3 : 0);

export function serve(s, c, look) {
  const r = score(c, look), coins = payFor(c, r.stars);
  const before = s.served;
  s.served++; s.stars += r.stars; if (r.stars === 3) s.perfect++;
  const unlocked = [...STYLES, ...HAIR, ...EXTRAS].filter(x => x.at > before && x.at <= s.served).map(x => x.name);
  return { ...r, coins, unlocked };
}

// Free Style: save the photo on the salon wall (newest first, at most WALL)
export function hang(s, c, look) {
  s.wall.unshift({ c: { skin: c.skin, size: c.size, hijab: c.hijab, before: c.before }, look: { ...look } });
  s.wall.length = Math.min(s.wall.length, WALL);
  return s.wall.length;
}
export function freeClient(seed = 1) { const s = { seed, served: 99 }; const c = makeClient(s); c.free = true; c.name = 'Model'; return c; }
