// ✈️ Sky Port: the airport's data and rules. Pure (no DOM), so it can be tested in Node.

import { newHangar, fixHangar } from './Plane.js';
import { newFly, fixFly } from './Fly.js';
import { newTower, fixTower } from './Tower.js';

export const WORLD = 3400, FLOOR = 468;        // the terminal is a long room; the hero walks along the floor

// where you can fly to. Islands you can visit now; the rest open with the 🛫 Fly! game.
export const DESTS = [
  { id: 'banana', name: 'Banana Island', icon: '🏝️', code: 'BAN', isle: 1, color: '#FFD84D' },
  { id: 'sunny', name: 'Sunny Isle', icon: '🌴', code: 'SUN', isle: 2, color: '#9BE36B' },
  { id: 'lahore', name: 'Lahore', icon: '🕌', code: 'LHE', color: '#FFB35A', city: true, flag: '🇵🇰' },   // a World Tour city: 🪙 10,000 return
  { id: 'snow', name: 'Snowy Peak', icon: '🏔️', code: 'SNO', color: '#BFE9FF' },
  { id: 'jungle', name: 'Jungle Falls', icon: '🦜', code: 'JNG', color: '#3DBB5C' },
  { id: 'moon', name: 'The Moon', icon: '🌙', code: 'MUN', color: '#B79CFF' },
];
export const destById = id => DESTS.find(d => d.id === id);
// islands are always open; other places open once you've flown there in 🛫 Fly!
import { FREE_CITIES } from '../../world/Travel.js';
export const canVisit = (d, a) => !!d?.isle || (FREE_CITIES && !!d?.city) || !!a?.fly?.postcards?.includes(d?.id);

// the stations along the terminal (x = where you stand to use it)
export const STATIONS = [
  { id: 'doors', x: 170, name: 'Way out', icon: '🚪', act: '🏝️ Back to the island' },
  { id: 'board', x: 470, name: 'Departures', icon: '🪧', act: '🪧 Read the board' },
  { id: 'checkin', x: 760, name: 'Check-in', icon: '🎫', act: '🎫 Check in' },
  { id: 'security', x: 1110, name: 'Security', icon: '🛂', act: '🛂 Scan the bags' },
  { id: 'dutyfree', x: 1470, name: 'Duty Free', icon: '🛍️', act: '🛍️ Go shopping' },
  { id: 'cafe', x: 1830, name: 'Sky Café', icon: '☕', act: '☕ Work in the café' },
  { id: 'photo', x: 2150, name: 'Photo Booth', icon: '📸', act: '📸 Passport photo' },
  { id: 'carousel', x: 2470, name: 'Baggage', icon: '🧳', act: '🧳 Find your bag' },
  { id: 'gate', x: 2870, name: 'Gate A1', icon: '🛫', act: '🛫 Board the plane' },
  { id: 'tower', x: 3220, name: 'Tower lift', icon: '🗼', act: '🗼 Ride to the tower' },
];
export const stationById = id => STATIONS.find(s => s.id === id);
export function nearStation(x, reach = 90) {
  let best = null, bd = reach;
  for (const s of STATIONS) { const d = Math.abs(s.x - x); if (d <= bd) { bd = d; best = s; } }
  return best;
}

// 📘 passport stamps: one for each thing to do
export const STAMPS = [
  { id: 'board', icon: '🪧', name: 'Read the departures board' },
  { id: 'checkin', icon: '🎫', name: 'Check in for a flight' },
  { id: 'security', icon: '🛂', name: 'Help at security' },
  { id: 'dutyfree', icon: '🛍️', name: 'Buy a souvenir' },
  { id: 'cafe', icon: '☕', name: 'Serve in the Sky Café' },
  { id: 'photo', icon: '📸', name: 'Take a passport photo' },
  { id: 'carousel', icon: '🧳', name: 'Find your bag' },
  { id: 'wave', icon: '👋', name: 'Wave at a plane' },
  { id: 'chat', icon: '💬', name: 'Chat with 5 travellers' },
  { id: 'fly', icon: '✈️', name: 'Fly somewhere' },
];
export const STAMP_COINS = 10, ALL_STAMPS_COINS = 50;

export function newAirport() { return { stamps: {}, pass: null, souvenirs: [], chats: [], photoBg: 'clouds', flights: 0, hangar: newHangar(), fly: newFly(), tower: newTower() }; }
export function fix(a) {
  a.stamps ||= {}; a.souvenirs ||= []; a.chats ||= []; a.photoBg ||= 'clouds'; a.flights ||= 0; a.hangar = fixHangar(a.hangar); a.fly = fixFly(a.fly); a.tower = fixTower(a.tower);
  if (a.pass && !destById(a.pass.dest)) a.pass = null;
  return a;
}
// give a stamp; returns the coins it's worth (0 if you had it already)
export function stamp(a, id) {
  if (!STAMPS.some(s => s.id === id) || a.stamps[id]) return 0;
  a.stamps[id] = 1;
  return STAMP_COINS + (stampCount(a) === STAMPS.length ? ALL_STAMPS_COINS : 0);
}
export const stampCount = a => STAMPS.filter(s => a.stamps?.[s.id]).length;

// ---------- the departures board ----------
// a flight leaves every 3 minutes, taking turns round the destinations; times follow the real clock
export const EVERY = 3 * 60 * 1000;
const FUNNY = ['Pilot finishing a banana 🍌', 'Waiting for a sleepy parrot 🦜', 'Polishing the wings ✨', 'Captain tying shoelaces 👟'];
export function flights(now = Date.now(), n = 6) {
  const slot = Math.floor(now / EVERY), out = [];
  for (let k = -1; k < n - 1; k++) {
    const s = slot + k, d = DESTS[((s % DESTS.length) + DESTS.length) % DESTS.length], at = (s + 1) * EVERY;
    const left = at - now, late = s % 7 === 3;
    const status = left <= 0 ? 'Departed ✈️' : late ? `Delayed: ${FUNNY[Math.abs(s) % FUNNY.length]}` : left <= 60000 ? 'Boarding 🟢' : left <= 120000 ? 'Go to gate' : 'On time';
    out.push({ no: `BN ${100 + (Math.abs(s) % 900)}`, dest: d, at, left, status, gate: `A${(Math.abs(s) % 4) + 1}`, late });
  }
  return out;
}
export const clock = ms => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

// ---------- check-in ----------
export const ROWS = 6, SEATS = ['A', 'B', 'C', 'D'];
export const isWindow = seat => /[AD]$/.test(seat);
export function makePass(dest, seat, name, now = Date.now(), rand = Math.random) {
  return { dest, seat, name: String(name || 'Traveller').slice(0, 14), no: `BN ${100 + Math.floor(rand() * 900)}`, gate: 'A1', at: now, bag: Math.floor(rand() * BAG_COLORS.length) };
}

// ---------- 🛂 security: spot the thing that can't go on a plane ----------
export const OK_ITEMS = ['🧸', '📚', '🧦', '🍌', '🦆', '🎧', '🕶️', '👕', '🪥', '🧩', '🎮', '🧢', '📷', '🖍️', '🍪', '👟', '🩳', '⚽'];
export const NO_ITEMS = [
  { e: '🐈', why: 'A kitten! Cats can\'t travel in suitcases. Go home, Mittens! 🐱' },
  { e: '🔨', why: 'A hammer! Tools go in the hold, not your hand luggage.' },
  { e: '🥤', why: 'A GIANT drink! Big drinks aren\'t allowed through security.' },
  { e: '🎆', why: 'Fireworks! Those are never allowed on planes.' },
  { e: '✂️', why: 'Big scissors! Those can\'t go in your hand luggage.' },
  { e: '🧪', why: 'A jar of mystery slime! Too gloopy for a plane. 🟢' },
];
export function securityBag(rand, size = 6) {
  const items = [], pool = OK_ITEMS.slice();
  for (let i = 0; i < size - 1; i++) items.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  const bad = NO_ITEMS[Math.floor(rand() * NO_ITEMS.length)], at = Math.floor(rand() * size);
  items.splice(at, 0, bad.e);
  return { items, bad: at, why: bad.why };
}

// ---------- ☕ café ----------
export const MENU = [
  { e: '🍵', n: 'chai' }, { e: '☕', n: 'coffee' }, { e: '🧃', n: 'juice' }, { e: '🥐', n: 'croissant' },
  { e: '🍩', n: 'donut' }, { e: '🥪', n: 'sandwich' }, { e: '🍪', n: 'cookie' }, { e: '🧁', n: 'cupcake' }, { e: '🍌', n: 'banana' },
];
export function cafeOrder(rand, mode = 'explorer') {
  const n = mode === 'little' ? 1 + Math.floor(rand() * 2) : mode === 'pro' ? 3 : 2 + Math.floor(rand() * 2);
  const out = [];
  while (out.length < n) { const m = MENU[Math.floor(rand() * MENU.length)].e; if (!out.includes(m)) out.push(m); }
  return out;
}
export const sameOrder = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

// ---------- 🧳 baggage ----------
export const BAG_COLORS = [
  { id: 'red', name: 'red', c: '#E94B4B' }, { id: 'blue', name: 'blue', c: '#3E8EF7' }, { id: 'green', name: 'green', c: '#3DBB5C' },
  { id: 'yellow', name: 'yellow', c: '#F5B52E' }, { id: 'purple', name: 'purple', c: '#B07CFF' }, { id: 'pink', name: 'pink', c: '#FF8FB1' },
];
export const TAGS = ['⭐', '🍌', '❤️', '🌙', '⚡', '🌸'];
export function carouselRound(rand, n = 7) {
  const bags = [];
  const key = b => b.color + b.tag;
  const target = { color: Math.floor(rand() * BAG_COLORS.length), tag: Math.floor(rand() * TAGS.length) };
  bags.push({ ...target, mine: true });
  // some look a bit like yours (same colour or same tag) to make it tricky
  while (bags.length < n) {
    const b = rand() < 0.5 ? { color: target.color, tag: Math.floor(rand() * TAGS.length) } : { color: Math.floor(rand() * BAG_COLORS.length), tag: target.tag };
    if (rand() < 0.3) b.color = Math.floor(rand() * BAG_COLORS.length);
    if (key(b) !== key(target) && !bags.some(x => key(x) === key(b))) bags.push(b);
  }
  for (let i = bags.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [bags[i], bags[j]] = [bags[j], bags[i]]; }
  return { target, bags };
}

// ---------- 🛍️ duty free ----------
export const SOUVENIRS = [
  { id: 'choc', e: '🍫', name: 'Banana chocolate', price: 10 },
  { id: 'kite', e: '🪁', name: 'Basant kite', price: 15 },
  { id: 'globe', e: '🔮', name: 'Snow globe', price: 20 },
  { id: 'case', e: '🧳', name: 'Mini suitcase', price: 20 },
  { id: 'teddy', e: '🧸', name: 'Pilot teddy', price: 25 },
  { id: 'shades', e: '🕶️', name: 'Pilot sunglasses', price: 30 },
  { id: 'plane', e: '✈️', name: 'Toy jumbo jet', price: 35 },
  { id: 'earth', e: '🌍', name: 'Spinning globe', price: 40 },
  { id: 'rocket', e: '🚀', name: 'Moon rocket model', price: 60 },
];

// ---------- 💬 travellers ----------
export const CHATS = [
  'I\'m off to see my grandma on Banana Island! 👵',
  'Did you know planes fly higher than the clouds? ☁️',
  'I packed 12 pairs of socks. Just in case. 🧦',
  'My suitcase has wheels AND a banana sticker! 🍌',
  'I always ask for the window seat. 🪟',
  'The pilot waved at me! 👨‍✈️',
  'One day I want to fly to the Moon! 🌙',
  'Have you tried the chai at the Sky Café? 🍵',
  'Lahore has the best kites in the world! 🪁',
  'My ears go POP when the plane goes up! 👂',
  'Shh… my baby brother is asleep. 😴',
  'I lost my bag once. It went to Snowy Peak without me! 🏔️',
];
// the photo booth backgrounds
export const PHOTO_BG = [
  { id: 'clouds', name: 'Clouds', icon: '☁️' }, { id: 'plane', name: 'Jumbo jet', icon: '✈️' },
  { id: 'sunset', name: 'Sunset', icon: '🌅' }, { id: 'moon', name: 'The Moon', icon: '🌙' },
];
