// 🍰 Bakery & Café: the rules, with no drawing (tested in Node).
// Customers come to the counter with an order. Pick the base, bake it (take it out when the
// needle is in the golden zone), spread the icing, add toppings, pour a drink and serve.
// Nobody leaves upset: a wrong detail only costs a star.

export const BASES = [
  { id: 'cupcake', icon: '🧁', name: 'Cupcake', at: 0 },
  { id: 'cookie', icon: '🍪', name: 'Cookie', at: 0 },
  { id: 'donut', icon: '🍩', name: 'Doughnut', at: 3 },
  { id: 'cake', icon: '🍰', name: 'Cake slice', at: 8 },
  { id: 'pancakes', icon: '🥞', name: 'Pancakes', at: 14 },
];
export const ICING = [
  { id: 'pink', name: 'Strawberry', c: '#FF9EC4' }, { id: 'white', name: 'Vanilla', c: '#FFF8EC' },
  { id: 'choc', name: 'Chocolate', c: '#7A4A2E' }, { id: 'lemon', name: 'Lemon', c: '#FFE36B' },
  { id: 'blue', name: 'Blueberry', c: '#8FC3FF' }, { id: 'mint', name: 'Mint', c: '#9DE8C2' },
];
export const TOPPINGS = [
  { id: 'sprinkles', icon: '🌈', name: 'Sprinkles', at: 0 },
  { id: 'cherry', icon: '🍒', name: 'Cherry', at: 0 },
  { id: 'chips', icon: '🍫', name: 'Choc chips', at: 0 },
  { id: 'strawberry', icon: '🍓', name: 'Strawberry', at: 5 },
  { id: 'banana', icon: '🍌', name: 'Banana slice', at: 10 },
  { id: 'candle', icon: '🕯️', name: 'Candle', at: 18 },
];
export const DRINKS = [
  { id: 'cocoa', icon: '☕', name: 'Hot chocolate', c: '#8B5A3C', at: 2 },
  { id: 'lemonade', icon: '🍋', name: 'Lemonade', c: '#FFF07A', at: 2 },
  { id: 'shake', icon: '🥤', name: 'Milkshake', c: '#FFB3D1', at: 6 },
];
export const PER_DAY = 6;
export const FILL = { target: 0.8, ok: 0.08 };

const NAMES = ['Ayesha', 'Leo', 'Mia', 'Omar', 'Ruby', 'Sam', 'Noor', 'Finn', 'Zara', 'Ali', 'Isla', 'Hamza', 'Ella', 'Yusuf', 'Lily', 'Max', 'Sana', 'Theo'];
const KINDS = ['person', 'person', 'person', 'cat', 'dog', 'bunny', 'panda'];
const SKINS = ['#FFDBAC', '#F1C27D', '#E0AC69', '#C68642', '#8D5524'];
const SHIRTS = ['#FF6B8B', '#5BC0FF', '#7FD17A', '#B79CFF', '#FFD84D', '#FF9F43'];
const FUR = { cat: ['#FFB35A', '#A9B0BC', '#F5E1C0'], dog: ['#C98B4F', '#F4E3C3'], bunny: ['#FFFFFF', '#C9A27E'], panda: ['#FFFFFF'] };

export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export function newState() { return { v: 1, seed: 11, served: 0, stars: 0, day: 1, dayServed: 0, dayCoins: 0, dayStars: 0, best: 0, perfect: 0, menu: {} }; }
export function fix(s) { const d = newState(); for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k]; return s; }

const open = (list, s) => list.filter(x => s.served >= x.at);
export const basesOpen = s => open(BASES, s);
export const toppingsOpen = s => open(TOPPINGS, s);
export const drinksOpen = s => open(DRINKS, s);

function rngFrom(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// mode: 'little' | 'explorer' | 'pro'
export function makeOrder(s, mode = 'explorer') {
  const r = rngFrom(s.seed++);
  const base = pick(r, basesOpen(s)).id, icing = pick(r, ICING).id;
  const nTop = mode === 'little' ? 1 : mode === 'pro' ? 2 : (s.served >= 10 && r() < 0.5 ? 2 : 1);
  const pool = toppingsOpen(s).map(t => t.id), tops = [];
  while (tops.length < nTop && pool.length) tops.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  const dr = drinksOpen(s), drinkChance = mode === 'little' ? 0.2 : mode === 'pro' ? 0.6 : 0.4;
  const drink = dr.length && r() < drinkChance ? pick(r, dr).id : null;
  const kind = pick(r, KINDS);
  const look = kind === 'person'
    ? { type: 'person', colors: { main: pick(r, SHIRTS), second: '#3B2A1E', third: '#2B5FAF' }, look: { skin: pick(r, SKINS), hair: pick(r, ['short', 'long', 'curly', 'bun']), headwear: r() < 0.2 ? 'hijab' : r() < 0.15 ? 'cap' : 'none', hijabColor: pick(r, SHIRTS), glasses: r() < 0.25, size: r() < 0.5 ? 'kid' : 'grown' } }
    : { type: kind, pattern: 'plain', colors: { main: pick(r, FUR[kind]), second: '#7A4E2D', third: '#fff' } };
  return { id: s.seed, name: pick(r, NAMES), base, icing, tops, drink, look };
}

// 🔥 the oven needle goes 0 → 1; the golden zone depends on age mode
export function bakeZone(mode = 'explorer') { return mode === 'little' ? [0.35, 0.9] : mode === 'pro' ? [0.62, 0.78] : [0.55, 0.82]; }
export function bakeGrade(k, mode = 'explorer') {
  const [a, b] = bakeZone(mode);
  if (k < a - 0.15) return 'pale';
  if (k < a) return 'soft';
  if (k <= b) return 'golden';
  return 'toasty';
}
export function pourGrade(fill, little = false) {
  const d = Math.abs(fill - FILL.target), ok = little ? FILL.ok * 2 : FILL.ok;
  return d <= ok * 0.5 ? 'perfect' : d <= ok ? 'good' : fill > FILL.target ? 'spilled' : 'low';
}

// made: { base, bake, icing, tops:[], drink, fill }
export function score(order, made, little = false) {
  const notes = [];
  if (made.base !== order.base) return { stars: 1, notes: ['That isn\'t what I ordered… but it looks yummy!'] };
  let miss = 0;
  if (made.icing !== order.icing) { miss++; notes.push('Different icing'); }
  const missing = order.tops.filter(t => !made.tops.includes(t));
  if (missing.length) { miss++; notes.push('A topping is missing'); }
  if (made.bake !== 'golden') { miss += made.bake === 'soft' ? 0.5 : 1; notes.push(made.bake === 'toasty' ? 'A bit toasty' : 'A little pale'); }
  if (order.drink) {
    if (made.drink !== order.drink) { miss++; notes.push('A different drink'); }
    else { const g = pourGrade(made.fill || 0, little); if (g === 'spilled' || g === 'low') { miss += 0.5; notes.push(g === 'spilled' ? 'The cup was too full' : 'The cup was a bit empty'); } }
  }
  const stars = Math.max(1, 3 - Math.round(miss));
  return { stars, notes };
}
export const payFor = (order, stars) => 8 + stars * 4 + (order.drink ? 6 : 0) + order.tops.length * 2;

// serving: returns { stars, coins, notes, dayDone, unlocked }
export function serve(s, order, made, little = false) {
  const r = score(order, made, little), coins = payFor(order, r.stars);
  s.served++; s.stars += r.stars; s.dayServed++; s.dayCoins += coins; s.dayStars += r.stars;
  if (r.stars === 3) s.perfect++;
  s.menu[order.base] = (s.menu[order.base] || 0) + 1;
  const unlocked = [...BASES, ...TOPPINGS, ...DRINKS].filter(x => x.at === s.served).map(x => x.name);
  const dayDone = s.dayServed >= PER_DAY;
  return { ...r, coins, dayDone, unlocked };
}
export function newDay(s) {
  const sum = { day: s.day, coins: s.dayCoins, stars: s.dayStars, served: s.dayServed };
  s.best = Math.max(s.best, s.dayStars);
  s.day++; s.dayServed = 0; s.dayCoins = 0; s.dayStars = 0;
  return sum;
}
