// 🌱 Banana Garden: the rules. Plants grow in REAL time (even while the game is closed),
// the weather changes every few minutes, and ripe fruit can come out Big, Wet, Frozen,
// Glowing, Golden or (very rarely) Rainbow. Pure logic with an injectable clock, so it can
// be tested in Node.
//
// Everything that "happens by chance" is worked out from a seeded hash, so reopening the
// game never changes what already grew.

export const MIN = 60 * 1000;

// grow: minutes to ripen · regrow: minutes for the next fruit (multi-harvest plants) ·
// price: seed cost · value: coins per normal fruit · rarity drives the seed shop
export const SEEDS = [
  { id: 'carrot',     name: 'Carrot',        icon: '🥕', grow: 1,   price: 10,   value: 15,   rarity: 'common',    color: '#FF9F43', leaf: '#5BB84A' },
  { id: 'strawberry', name: 'Strawberry',    icon: '🍓', grow: 2,   regrow: 1.5, price: 30, value: 14, rarity: 'common', color: '#FF5E6C', leaf: '#4FAF4A' },
  { id: 'sunflower',  name: 'Sunflower',     icon: '🌻', grow: 3,   price: 45,   value: 75,   rarity: 'common',    color: '#FFD23F', leaf: '#4E9E3F' },
  { id: 'chilli',     name: 'Chilli',        icon: '🌶️', grow: 2.5, regrow: 2, price: 70,  value: 26, rarity: 'uncommon', color: '#E8362C', leaf: '#3F9A45' },
  { id: 'pumpkin',    name: 'Pumpkin',       icon: '🎃', grow: 5,   price: 90,   value: 160,  rarity: 'uncommon',  color: '#FF8A1F', leaf: '#5A9E3A' },
  { id: 'grapes',     name: 'Grapes',        icon: '🍇', grow: 6,   regrow: 4, price: 160, value: 60, rarity: 'uncommon', color: '#9B5DE5', leaf: '#4C9A40' },
  { id: 'watermelon', name: 'Watermelon',    icon: '🍉', grow: 8,   price: 220,  value: 380,  rarity: 'rare',      color: '#3FA34D', leaf: '#4E9E3F' },
  { id: 'mushroom',   name: 'Glow Mushroom', icon: '🍄', grow: 6,   regrow: 5, price: 300, value: 110, rarity: 'rare', color: '#7FE3FF', leaf: '#B79CFF', night: true },
  { id: 'banana',     name: 'Banana Tree',   icon: '🍌', grow: 12,  regrow: 6, price: 500, value: 150, rarity: 'epic', color: '#FFE14D', leaf: '#3E9B47', tree: true },
  { id: 'rose',       name: 'Rainbow Rose',  icon: '🌹', grow: 15,  price: 900,  value: 1700, rarity: 'epic',      color: '#FF5FA2', leaf: '#3F9A45' },
  { id: 'coconut',    name: 'Coconut Palm',  icon: '🥥', grow: 20,  regrow: 10, price: 1500, value: 620, rarity: 'legendary', color: '#8A5A2B', leaf: '#3FAE5A', tree: true },
  { id: 'starfruit',  name: 'Star Fruit',    icon: '⭐', grow: 30,  regrow: 12, price: 3000, value: 1300, rarity: 'legendary', color: '#FFE14D', leaf: '#56B870', tree: true },
  // 🗓️ seasonal seeds: the shop only sells them in their season (real months). Once planted they
  // never die, so you can keep a mango tree all year.
  { id: 'marigold',   name: 'Basant Marigold', icon: '🌼', grow: 3, regrow: 2,  price: 120, value: 70,  rarity: 'uncommon', color: '#FFB627', leaf: '#4FAF4A', season: 'spring' },
  { id: 'mango',      name: 'Mango Tree',    icon: '🥭', grow: 10,  regrow: 5, price: 400, value: 170, rarity: 'rare', color: '#FFB03B', leaf: '#3E9B47', tree: true, season: 'summer' },
  { id: 'apple',      name: 'Apple Tree',    icon: '🍎', grow: 9,   regrow: 5, price: 350, value: 150, rarity: 'rare', color: '#E5383B', leaf: '#5A9E3A', tree: true, season: 'autumn' },
  { id: 'kinnow',     name: 'Kinnow Orange', icon: '🍊', grow: 9,   regrow: 5, price: 350, value: 150, rarity: 'rare', color: '#FF8C1A', leaf: '#3F8F45', tree: true, season: 'winter' },
];
export const seedById = id => SEEDS.find(s => s.id === id);
export const RARITY = {
  common: { name: 'Common', color: '#9AA5B1', odds: 1 },
  uncommon: { name: 'Uncommon', color: '#5CC45A', odds: 0.75 },
  rare: { name: 'Rare', color: '#5BC0FF', odds: 0.45 },
  epic: { name: 'Epic', color: '#B79CFF', odds: 0.22 },
  legendary: { name: 'Legendary', color: '#FFB300', odds: 0.08 },
};

// surprise kinds a fruit can have (they stack, values multiply)
export const MUTS = {
  big:     { name: 'Big',     icon: '💪', mul: 2,  color: '#5CC45A' },
  wet:     { name: 'Wet',     icon: '💧', mul: 2,  color: '#5BC0FF' },
  frozen:  { name: 'Frozen',  icon: '❄️', mul: 3,  color: '#BDEBFF' },
  glowing: { name: 'Glowing', icon: '✨', mul: 4,  color: '#7FFFD4' },
  golden:  { name: 'Golden',  icon: '🌟', mul: 8,  color: '#FFC83D' },
  rainbow: { name: 'Rainbow', icon: '🌈', mul: 20, color: '#FF8FB1' },
  // seasonal surprises
  blossom: { name: 'Blossom', icon: '🌸', mul: 3,  color: '#FFB7D5' },
  monsoon: { name: 'Monsoon', icon: '💦', mul: 5,  color: '#3FA9F5' },
  moonlit: { name: 'Harvest Moon', icon: '🌕', mul: 4, color: '#FFD98A' },
  snowman: { name: 'Snowman', icon: '⛄', mul: 5,  color: '#E6F4FF' },
};
export const MUT_ORDER = ['big', 'wet', 'frozen', 'glowing', 'golden', 'rainbow', 'blossom', 'monsoon', 'moonlit', 'snowman'];

// ---------- seasons (real calendar months) ----------
export const SEASONS = {
  spring: { name: 'Spring', icon: '🌸', mut: 'blossom', tip: 'Blossom season! Any fruit can come out 🌸 Blossom. Basant marigolds are in the shop.' },
  summer: { name: 'Summer', icon: '☀️', mut: 'monsoon', tip: 'Mango season! In the monsoon (July and August) rainy fruit can turn 💦 Monsoon.' },
  autumn: { name: 'Autumn', icon: '🍂', mut: 'moonlit', tip: 'Harvest time! Fruit picked at night can glow 🌕 Harvest Moon. Apple trees are in the shop.' },
  winter: { name: 'Winter', icon: '⛄', mut: 'snowman', tip: 'Cosy winter! Snowy fruit can turn ⛄ Snowman. Kinnow oranges are in the shop.' },
};
const seasonCache = new Map();   // hour → season (the garden asks this many times a frame)
export function seasonAt(now = Date.now()) {
  const hr = Math.floor(now / 3600000);
  let se = seasonCache.get(hr);
  if (se) return se;
  const m = new Date(now).getMonth();                       // 0 = January
  const id = m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter';
  se = { id, ...SEASONS[id], monsoon: m === 6 || m === 7 };
  if (seasonCache.size > 2000) seasonCache.clear();
  seasonCache.set(hr, se);
  return se;
}
export const inSeason = (seed, now = Date.now()) => !seed.season || seed.season === seasonAt(now).id;

// ---------- seeded random ----------
export function hash(...n) {
  let x = 0x9E3779B1;
  for (const v of n) {
    x = Math.imul(x ^ (v | 0), 0x85EBCA6B); x ^= x >>> 13;
    x = Math.imul(x, 0xC2B2AE35); x ^= x >>> 16;
  }
  return (x >>> 0) / 4294967296;
}
const strHash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };

// ---------- weather & day/night ----------
export const WEATHER_MIN = 4;             // the weather changes every 4 minutes
export const DAY_MIN = 12;                // a garden day lasts 12 minutes: 8 day, 4 night
export const WEATHERS = {
  sunny:   { name: 'Sunny',          icon: '☀️', speed: 1 },
  rain:    { name: 'Rain',           icon: '🌧️', speed: 1.5 },
  snow:    { name: 'Snow',           icon: '❄️', speed: 0.8 },
  golden:  { name: 'Golden Sun',     icon: '🌟', speed: 1.2 },
  rainbow: { name: 'Rainbow Shower', icon: '🌈', speed: 1.3 },
};
const weatherCache = new Map();
export function weatherAt(now) {
  const slot = Math.floor(now / (WEATHER_MIN * MIN));
  const hit = weatherCache.get(slot); if (hit) return hit;
  const w = weatherOfSlot(slot);
  if (weatherCache.size > 5000) weatherCache.clear();
  weatherCache.set(slot, w);
  return w;
}
function weatherOfSlot(slot) {
  const r = hash(slot, 4242), se = seasonAt(slot * WEATHER_MIN * MIN);
  // [sunny, rain, snow] cut-offs per season; golden and rainbow stay rare all year
  const [a, b, c] = se.id === 'winter' ? [0.48, 0.66, 0.91] : se.monsoon ? [0.42, 0.91, 0.91] : se.id === 'summer' ? [0.66, 0.91, 0.91] : [0.55, 0.78, 0.91];
  const kind = r < a ? 'sunny' : r < b ? 'rain' : r < c ? 'snow' : r < 0.975 ? 'golden' : 'rainbow';
  return { kind, ...WEATHERS[kind], slot, endsAt: (slot + 1) * WEATHER_MIN * MIN };
}
export function isNight(now) { return (now / MIN) % DAY_MIN >= DAY_MIN * 2 / 3; }
export function nightAmount(now) {
  // 0 = day, 1 = deep night, with a gentle dusk and dawn
  const m = (now / MIN) % DAY_MIN, n0 = DAY_MIN * 2 / 3;
  if (m < n0 - 0.5) return 0;
  if (m < n0) return (m - (n0 - 0.5)) / 0.5;
  if (m > DAY_MIN - 0.5) return (DAY_MIN - m) / 0.5;
  return 1;
}

// ---------- the garden ----------
export const PLOTS = 12, START_PLOTS = 6;
export const plotCost = n => [0, 0, 0, 0, 0, 0, 150, 300, 600, 1000, 1600, 2500][n] ?? null; // cost to open plot n
export const BASKET_MAX = 60;

export function newGarden(now = Date.now()) {
  return {
    plots: Array.from({ length: PLOTS }, () => null),
    open: START_PLOTS,
    seeds: { carrot: 3, strawberry: 1 },
    basket: [], book: {}, sold: 0, bestSale: 0, harvested: 0,
    shop: { slot: -1, bought: {} },
    started: now, nextId: 1,
  };
}
// fill in anything missing from an older save
export function fix(g, now = Date.now()) {
  const d = newGarden(now);
  for (const k of Object.keys(d)) if (g[k] === undefined) g[k] = d[k];
  while (g.plots.length < PLOTS) g.plots.push(null);
  return g;
}

// grow speed for an age mode: Little gardens grow twice as fast
export const speedFor = mode => (mode === 'little' ? 2 : 1);

export function plant(g, i, seedId, now = Date.now()) {
  if (i < 0 || i >= g.open || g.plots[i]) return false;
  if (!(g.seeds[seedId] > 0)) return false;
  g.seeds[seedId]--;
  if (!g.seeds[seedId]) delete g.seeds[seedId];
  g.plots[i] = { seed: seedId, at: now, boost: 0, n: 0, id: g.nextId++ };
  return true;
}

// how much growing time a plant has had (weather speeds it up or slows it down; watering adds a boost)
export function grownMs(p, now, mode, cap = Infinity) {
  let t = p.at, ms = 0;
  const k = speedFor(mode), capMs = cap / k - p.boost;
  const end = Math.max(t, now);
  // walk weather slots (at most ~a day's worth: plants never need more)
  let guard = 0;
  while (t < end && guard++ < 400) {
    const w = weatherAt(t), stop = Math.min(end, w.endsAt);
    ms += (stop - t) * w.speed;
    t = stop;
    if (ms >= capMs) break;               // already ripe: no need to keep counting
  }
  if (t < end) ms += end - t;
  return (ms + p.boost) * speedFor(mode);
}
const needMs = (s, n) => (n === 0 ? s.grow : s.regrow) * MIN;

// 0..1 how ripe the plant (or its next fruit) is
export function progress(p, now, mode) {
  const s = seedById(p.seed);
  const need = needMs(s, p.n);
  return Math.min(1, grownMs(p, now, mode, need) / need);
}
export const isRipe = (p, now, mode) => !!p && progress(p, now, mode) >= 1;
export function msLeft(p, now, mode) {
  const s = seedById(p.seed), left = needMs(s, p.n) - grownMs(p, now, mode);
  return Math.max(0, left / (weatherAt(now).speed * speedFor(mode)));
}
// when it turned ripe (for working out its surprises from the weather at that moment)
export function ripeAt(p, now, mode) {
  const s = seedById(p.seed), need = needMs(s, p.n);
  let lo = p.at, hi = now;
  for (let k = 0; k < 30 && hi - lo > 1000; k++) { const m = (lo + hi) / 2; if (grownMs(p, m, mode) >= need) hi = m; else lo = m; }
  return hi;
}

// 💧 watering: each splash adds growing time, up to a third of the plant's total
export function water(p, now, mode) {
  if (!p || isRipe(p, now, mode)) return 0;
  const s = seedById(p.seed), need = needMs(s, p.n);
  const cap = need / 3, add = Math.min(Math.max(4000, need * 0.06), cap - (p.water || 0));
  if (add <= 0) return 0;
  p.water = (p.water || 0) + add; p.boost += add;
  return add;
}

// what a ripe fruit turned out like. Deterministic: the same plant + fruit number + ripe time
// always gives the same answer. luck: 0..1 extra (pets, age mode)
export function rollFruit(p, when, luck = 0) {
  const s = seedById(p.seed), w = weatherAt(when);
  const r = k => hash(p.id, p.n, k, strHash(p.seed));
  const muts = [];
  const size = 0.8 + r(1) * 0.6 + (r(2) < 0.12 + luck * 0.1 ? 0.6 : 0);
  if (size >= 1.4) muts.push('big');
  if (w.kind === 'rain' && r(3) < 0.5 + luck * 0.2) muts.push('wet');
  if (w.kind === 'snow' && r(4) < 0.45 + luck * 0.2) muts.push('frozen');
  if ((isNight(when) || s.night) && r(5) < (s.night ? 0.5 : 0.18) + luck * 0.1) muts.push('glowing');
  if (r(6) < (w.kind === 'golden' ? 0.3 : 0.015) + luck * 0.02) muts.push('golden');
  if (r(7) < (w.kind === 'rainbow' ? 0.22 : 0.002) + luck * 0.01) muts.push('rainbow');
  const se = seasonAt(when);
  if (se.id === 'spring' && r(8) < 0.16 + luck * 0.1) muts.push('blossom');
  if (se.monsoon && w.kind === 'rain' && r(9) < 0.35 + luck * 0.1) muts.push('monsoon');
  if (se.id === 'autumn' && isNight(when) && r(10) < 0.3 + luck * 0.1) muts.push('moonlit');
  if (se.id === 'winter' && w.kind === 'snow' && r(11) < 0.3 + luck * 0.1) muts.push('snowman');
  return { seed: s.id, muts, size: Math.round(size * 100) / 100, value: fruitValue(s, muts, size) };
}
export function fruitValue(s, muts, size) {
  let v = s.value * (0.6 + size * 0.4);
  for (const m of muts) v *= MUTS[m].mul;
  return Math.round(v);
}

// pick the fruit: into the basket. Multi-harvest plants start growing the next one.
export function harvest(g, i, now = Date.now(), mode = 'explorer', luck = 0) {
  const p = g.plots[i];
  if (!p || !isRipe(p, now, mode)) return null;
  if (g.basket.length >= BASKET_MAX) return { full: true };
  const when = ripeAt(p, now, mode);
  const fruit = { ...rollFruit(p, when, luck), id: g.nextId++ };
  g.basket.push(fruit);
  g.harvested++;
  // the garden book: which surprises you've found for each plant
  const b = (g.book[fruit.seed] ||= []);
  const fresh = [];
  if (!b.includes('plain')) { b.push('plain'); fresh.push('plain'); }
  for (const m of fruit.muts) if (!b.includes(m)) { b.push(m); fresh.push(m); }
  const s = seedById(p.seed);
  if (s.regrow) { p.n++; p.at = now; p.boost = 0; p.water = 0; }
  else g.plots[i] = null;
  return { fruit, fresh };
}

// dig up a plant you don't want (you get nothing back)
export function dig(g, i) { if (!g.plots[i]) return false; g.plots[i] = null; return true; }

// sell fruit (all, or a list of ids) → coins
export function sell(g, ids = null) {
  const keep = [], gone = [];
  for (const f of g.basket) (ids && !ids.includes(f.id) ? keep : gone).push(f);
  const coins = gone.reduce((a, f) => a + f.value, 0);
  g.basket = keep;
  g.sold += coins;
  if (coins > g.bestSale) g.bestSale = coins;
  return { coins, n: gone.length };
}

export function openPlot(g) {
  const cost = plotCost(g.open);
  if (cost == null || g.open >= PLOTS) return null;
  g.open++;
  return cost;
}

// ---------- the seed shop: new stock every 5 minutes ----------
export const SHOP_MIN = 5;
export function shopStock(now = Date.now()) {
  const slot = Math.floor(now / (SHOP_MIN * MIN));
  const stock = {};
  SEEDS.forEach((s, i) => {
    if (s.season) { if (inSeason(s, now)) stock[s.id] = 2 + Math.floor(hash(slot, i, 13) * 3); return; }   // always some in season
    const odds = RARITY[s.rarity].odds;
    if (hash(slot, i, 77) < odds) stock[s.id] = s.rarity === 'common' ? 5 + Math.floor(hash(slot, i, 5) * 6) : Math.max(1, Math.round(1 + hash(slot, i, 9) * 3 * odds));
  });
  return { slot, stock, restockAt: (slot + 1) * SHOP_MIN * MIN };
}
export function left(g, now, id) {
  const st = shopStock(now);
  if (g.shop.slot !== st.slot) { g.shop = { slot: st.slot, bought: {} }; }
  return Math.max(0, (st.stock[id] || 0) - (g.shop.bought[id] || 0));
}
// returns the price paid (the caller takes the coins), or null if sold out
export function buySeed(g, id, now = Date.now()) {
  if (left(g, now, id) <= 0) return null;
  g.shop.bought[id] = (g.shop.bought[id] || 0) + 1;
  g.seeds[id] = (g.seeds[id] || 0) + 1;
  return seedById(id).price;
}

// ⭐ Banana Stars from the garden: discoveries in the garden book
export const bookCount = g => Object.values(g?.book || {}).reduce((a, b) => a + b.length, 0);
export const bookTotal = () => SEEDS.length * (1 + MUT_ORDER.length);
