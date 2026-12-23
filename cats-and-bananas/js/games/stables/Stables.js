// 🐴 Horse Stables: the rules, with no drawing (tested in Node).
// Look after your horses (brush, wash, feed, water, hooves), dress them up, then ride:
// trail rides, show jumping and races. Care never punishes: needs drift down slowly while
// you're away, but never below a calm floor, and a horse is never sick or sad for long.

export const BREEDS = [
  { id: 'biscuit', name: 'Biscuit', kind: 'Pony', price: 0, coat: '#E8B866', mane: '#FFF3D6', marks: 'blaze', fav: 'apple' },
  { id: 'pip', name: 'Pip', kind: 'Shetland pony', price: 250, coat: '#8A5A3B', mane: '#3B2A20', marks: 'none', fav: 'carrot', small: true },
  { id: 'toffee', name: 'Toffee', kind: 'Bay horse', price: 350, coat: '#A0522D', mane: '#2B1D16', marks: 'socks', fav: 'oats' },
  { id: 'misty', name: 'Misty', kind: 'Dapple grey', price: 500, coat: '#C9CCD3', mane: '#F4F5F8', marks: 'dapple', fav: 'apple' },
  { id: 'patches', name: 'Patches', kind: 'Paint horse', price: 650, coat: '#FFFFFF', mane: '#4A3324', marks: 'paint', spot: '#8B5A3C', fav: 'carrot' },
  { id: 'midnight', name: 'Midnight', kind: 'Black horse', price: 800, coat: '#2E2A33', mane: '#141218', marks: 'star', fav: 'hay' },
  { id: 'sultan', name: 'Sultan', kind: 'Arabian', price: 1000, coat: '#C8612E', mane: '#F1D7A8', marks: 'blaze', fav: 'oats', arab: true },
  { id: 'sparkle', name: 'Sparkle', kind: 'Unicorn', price: 1500, coat: '#FFF7FF', mane: ['#FF8FC8', '#FFE066', '#7FD4FF', '#B79CFF'], marks: 'none', fav: 'apple', horn: true },
];
export const breed = id => BREEDS.find(b => b.id === id) || BREEDS[0];

export const FOODS = [
  { id: 'apple', icon: '🍎', name: 'Apple', fill: 18 },
  { id: 'carrot', icon: '🥕', name: 'Carrot', fill: 16 },
  { id: 'hay', icon: '🌾', name: 'Hay', fill: 30 },
  { id: 'oats', icon: '🥣', name: 'Oats', fill: 24 },
];

// 🎀 things to wear. price 0 = everyone has it
export const TACK = {
  saddle: [
    { id: 'brown', name: 'Brown', price: 0, c: '#7A4E2D' }, { id: 'black', name: 'Black', price: 60, c: '#2A2426' },
    { id: 'pink', name: 'Pink', price: 80, c: '#FF8FB1' }, { id: 'blue', name: 'Blue', price: 80, c: '#4F8FE0' },
    { id: 'gold', name: 'Gold', price: 200, c: '#E9B931' },
  ],
  pad: [
    { id: 'white', name: 'White', price: 0, c: '#FFFFFF' }, { id: 'red', name: 'Red', price: 40, c: '#E25C5C' },
    { id: 'purple', name: 'Purple', price: 40, c: '#9B6BE0' }, { id: 'green', name: 'Green', price: 40, c: '#5DBB63' },
    { id: 'stars', name: 'Stars', price: 120, c: '#26375E', star: true }, { id: 'hearts', name: 'Hearts', price: 120, c: '#FFD1E3', heart: true },
  ],
  bridle: [
    { id: 'brown', name: 'Brown', price: 0, c: '#5A3A22' }, { id: 'red', name: 'Red', price: 40, c: '#D84040' },
    { id: 'blue', name: 'Blue', price: 40, c: '#3C7BD8' }, { id: 'sparkly', name: 'Sparkly', price: 150, c: '#E9B931', shine: true },
  ],
  ribbon: [
    { id: 'none', name: 'None', price: 0 }, { id: 'pink', name: 'Pink bows', price: 30, c: '#FF6FA8' },
    { id: 'blue', name: 'Blue bows', price: 30, c: '#4FA3FF' }, { id: 'yellow', name: 'Yellow bows', price: 30, c: '#FFD84D' },
    { id: 'rainbow', name: 'Rainbow bows', price: 100, c: 'rainbow' },
  ],
  hat: [
    { id: 'none', name: 'None', price: 0 }, { id: 'flowers', name: 'Flower crown', price: 90 },
    { id: 'fly', name: 'Ear bonnet', price: 70 }, { id: 'rosette', name: 'Big rosette', price: 120 },
  ],
  blanket: [
    { id: 'none', name: 'None', price: 0 }, { id: 'tartan', name: 'Check rug', price: 110, c: '#C0392B' },
    { id: 'sky', name: 'Sky rug', price: 110, c: '#7FC8FF' },
  ],
};
export const TACK_SLOTS = [
  { key: 'saddle', name: 'Saddle', icon: '🐎' }, { key: 'pad', name: 'Saddle pad', icon: '🟥' }, { key: 'bridle', name: 'Bridle', icon: '🪢' },
  { key: 'ribbon', name: 'Mane bows', icon: '🎀' }, { key: 'hat', name: 'Head', icon: '🌸' }, { key: 'blanket', name: 'Rug', icon: '🧣' },
];
export const tackItem = (slot, id) => TACK[slot].find(t => t.id === id) || TACK[slot][0];

export const TRAILS = [
  { id: 'meadow', name: 'Banana Meadow', icon: '🌼', len: 900, sky: ['#9ED8FF', '#E6F6FF'], ground: '#7CC95A', far: '#BDE8B5', props: ['flower', 'tree', 'fence'] },
  { id: 'beach', name: 'Sunny Beach', icon: '🏖️', len: 1100, sky: ['#8FD3FF', '#FFF1D2'], ground: '#F2D58A', far: '#5EC8F2', props: ['palm', 'shell', 'umbrella'], need: 1 },
  { id: 'canal', name: 'Punjab Canal Fields', icon: '🌾', len: 1300, sky: ['#FFD9A0', '#FFF3DD'], ground: '#9BC46A', far: '#E8C35A', props: ['wheat', 'tree', 'pot'], need: 2 },
  { id: 'snow', name: 'Snowy Peak Path', icon: '🏔️', len: 1400, sky: ['#B9D7F2', '#F2F8FF'], ground: '#F4F8FF', far: '#C6D3E6', props: ['pine', 'snowman', 'rock'], need: 3 },
];
export const SHOWS = [
  { id: 'novice', name: 'Little Jumpers', icon: '🟢', fences: 6, gap: 560, h: [1, 1, 1, 1, 1, 1] },
  { id: 'club', name: 'Club Class', icon: '🔵', fences: 8, gap: 500, h: [1, 2, 1, 2, 2, 1, 2, 2], need: 1 },
  { id: 'champ', name: 'Champion Cup', icon: '🏆', fences: 10, gap: 450, h: [2, 2, 3, 2, 3, 2, 3, 3, 2, 3], need: 2 },
];
export const RACE_LEN = 900;
export const RIVALS = [
  { name: 'Clover', coat: '#6B4430', mane: '#2B1D16' }, { name: 'Dash', coat: '#D9D2C5', mane: '#8C847A' }, { name: 'Ginger', coat: '#C8612E', mane: '#7A3418' },
];

export const DAY_CARE_CAP = 60;        // coins from care per day
const FLOOR = 25;                      // needs never drop below this
const DECAY = { clean: 4, full: 6, drink: 8 }; // points lost per real hour away

export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export function newHorse(id, name) {
  const b = breed(id);
  return { id: b.id, name: name || b.name, clean: 70, full: 70, drink: 70, hooves: false, love: 0,
    tack: { saddle: 'brown', pad: 'white', bridle: 'brown', ribbon: 'none', hat: 'none', blanket: 'none' }, braids: false, rides: 0, at: Date.now() };
}
export function newState() {
  return { v: 1, horses: [newHorse('biscuit')], cur: 0, owned: { saddle: ['brown'], pad: ['white'], bridle: ['brown'], ribbon: ['none'], hat: ['none'], blanket: ['none'] },
    rosettes: { gold: 0, silver: 0, bronze: 0, blue: 0 }, best: {}, trailsDone: [], showsDone: [], racesWon: 0, careDay: '', careCoins: 0, careDone: [], total: 0 };
}
// repair an old or partial save
export function fix(s) {
  const d = newState();
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  if (!Array.isArray(s.horses) || !s.horses.length) s.horses = [newHorse('biscuit')];
  for (const h of s.horses) { const n = newHorse(h.id); for (const k of Object.keys(n)) if (h[k] === undefined) h[k] = n[k]; for (const k of Object.keys(n.tack)) if (!h.tack[k]) h.tack[k] = n.tack[k]; }
  for (const k of Object.keys(d.owned)) if (!Array.isArray(s.owned[k])) s.owned[k] = d.owned[k];
  s.cur = Math.max(0, Math.min(s.horses.length - 1, s.cur | 0));
  return s;
}

// time passing while you're away: gentle, with a floor
export function settle(h, now = Date.now()) {
  const hrs = Math.max(0, Math.min(72, (now - (h.at || now)) / 3.6e6));
  for (const k of Object.keys(DECAY)) h[k] = Math.max(Math.min(h[k], FLOOR), h[k] - DECAY[k] * hrs);
  if (hrs > 8) h.hooves = false;
  h.at = now;
  return h;
}
export const mood = h => Math.round((h.clean + h.full + h.drink) / 3 + (h.hooves ? 8 : 0));
export const moodFace = h => { const m = mood(h); return m >= 85 ? '😍' : m >= 65 ? '😊' : m >= 45 ? '🙂' : '😐'; };

// a care task gives a few coins the first time each day (up to the cap)
export function careReward(s, task, coins = 6, day = today()) {
  if (s.careDay !== day) { s.careDay = day; s.careCoins = 0; s.careDone = []; }
  if (s.careDone.includes(task) || s.careCoins >= DAY_CARE_CAP) return 0;
  s.careDone.push(task);
  const c = Math.min(coins, DAY_CARE_CAP - s.careCoins);
  s.careCoins += c;
  return c;
}

export function feed(h, foodId) {
  const f = FOODS.find(x => x.id === foodId); if (!f) return { ok: false };
  if (h.full >= 100) return { ok: false, why: 'full' };
  h.full = Math.min(100, h.full + f.fill);
  const fav = breed(h.id).fav === foodId;
  if (fav) h.love = Math.min(100, h.love + 3);
  return { ok: true, fav };
}
export const water = h => { const was = h.drink; h.drink = 100; return was < 100; };
export const clean = (h, amt) => { h.clean = Math.max(0, Math.min(100, h.clean + amt)); return h.clean; };

// buying
export function buyHorse(s, id, coins) {
  const b = breed(id);
  if (s.horses.some(h => h.id === id)) return { ok: false, why: 'owned' };
  if (coins < b.price) return { ok: false, why: 'coins', need: b.price - coins };
  s.horses.push(newHorse(id)); s.cur = s.horses.length - 1;
  return { ok: true, cost: b.price };
}
export function buyTack(s, slot, id, coins) {
  const t = TACK[slot]?.find(x => x.id === id); if (!t) return { ok: false };
  if (s.owned[slot].includes(id)) return { ok: true, cost: 0 };
  if (coins < t.price) return { ok: false, why: 'coins', need: t.price - coins };
  s.owned[slot].push(id);
  return { ok: true, cost: t.price };
}

// 🏇 riding results
export function trailOpen(s, i) { return !TRAILS[i].need || s.trailsDone.length >= TRAILS[i].need; }
export function showOpen(s, i) { return !SHOWS[i].need || s.showsDone.length >= SHOWS[i].need; }
export function trailCoins(apples, coins, len) { return 20 + Math.round(len / 60) + apples * 2 + coins; }

// show jumping: a clear round is gold; every knocked rail is 4 faults
export function rosetteFor(faults) { return faults === 0 ? 'gold' : faults <= 4 ? 'silver' : faults <= 8 ? 'bronze' : 'blue'; }
export const ROSETTE = { gold: { icon: '🥇', name: '1st place', coins: 80 }, silver: { icon: '🥈', name: '2nd place', coins: 50 }, bronze: { icon: '🥉', name: '3rd place', coins: 35 }, blue: { icon: '🎗️', name: 'Well done', coins: 20 } };
// race places pay out too
export const placeCoins = p => [0, 70, 45, 30, 20][p] || 20;
export const placeRosette = p => ['gold', 'gold', 'silver', 'bronze', 'blue'][p] || 'blue';

// timing a jump in show jumping: how far from the ideal take-off spot (px), and the age window
export function jumpGrade(dist, window = 60) {
  const d = Math.abs(dist);
  return d <= window * 0.35 ? 'perfect' : d <= window ? 'good' : 'knock';
}

// "Best turned out" judging: clean, happy, groomed today, and dressed up
export function turnout(h) {
  let pts = h.clean * 0.4 + (h.full + h.drink) * 0.15 + (h.hooves ? 10 : 0) + (h.braids ? 8 : 0);
  for (const k of ['ribbon', 'hat', 'pad']) if (h.tack[k] && !['none', 'white'].includes(h.tack[k])) pts += 4;
  return Math.round(Math.min(100, pts));
}
export const turnoutRosette = score => (score >= 85 ? 'gold' : score >= 70 ? 'silver' : score >= 50 ? 'bronze' : 'blue');
