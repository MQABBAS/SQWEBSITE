// 🍌 Banana World: the bits that tie every game into one world. It remembers where you were
// (Continue), stamps your passport, writes Banana News about the things YOU did, counts play
// time for the parents' break reminder, and lists the places still to come (the World Tour).
import { Save } from '../core/Save.js';
import { GAMES, gameById } from './GameRegistry.js';
import { Stars } from './Stars.js';
import { startTrip, FREE_VISA } from '../world/Travel.js';
import { tick as visaTick, renew as visaRenew } from '../world/Visa.js';

export const ISLANDS = [
  { id: 1, name: 'Banana Island', icon: '🏝️', blurb: 'Your home town: the Story Tree, Dash Track, Hill Road and Builder\'s Yard.' },
  { id: 2, name: 'Sunny Isle', icon: '🌴', blurb: 'Garden, bridges over the gaps, the Obby Park and party games.' },
  { id: 3, name: 'Sky Port', icon: '✈️', blurb: 'The airport: your gateway to the whole world.' },
  { id: 4, name: 'Pony Meadows', icon: '🐴', blurb: 'Horses and ponies: the stables, trail rides and the horse show.' },
  { id: 5, name: 'Fun Park', icon: '🎢', blurb: 'Rescue heroes, go-karts, fishing, a theme park and sports.' },
];

// 🌍 The World Tour: built one city at a time: Lahore is open, Paris comes next
export const CITIES = [
  { id: 'lahore', name: 'Lahore', flag: '🇵🇰', hello: 'Assalam-o-Alaikum!', sights: 'Rickshaws · Badshahi Mosque · kites · cricket · Food Street', open: true },
  { id: 'paris', name: 'Paris', flag: '🇫🇷', hello: 'Bonjour !', sights: 'Eiffel Tower · Métro · croissants · Louvre', next: true },
  { id: 'london', name: 'London', flag: '🇬🇧', hello: 'Hiya!', sights: 'Big Ben · red buses · the Tube · Tower Bridge' },
  { id: 'madrid', name: 'Madrid', flag: '🇪🇸', hello: '¡Hola!', sights: 'Retiro boats · football · churros · flamenco' },
  { id: 'rome', name: 'Rome', flag: '🇮🇹', hello: 'Ciao!', sights: 'Colosseum cats · gelato · Vespas · Trevi' },
  { id: 'moscow', name: 'Moscow', flag: '🇷🇺', hello: 'Privet!', sights: 'Red Square · metro palaces · ballet · snow' },
];

// the four big careers that open in the cities
export const CAREERS = [
  { id: 'police', icon: '👮', name: 'Police Officer', missions: 30, blurb: 'From Cadet to Chief. Drive the lead car, lead the force and catch the Velvet Paw Gang.' },
  { id: 'detective', icon: '🕵️', name: 'Detective', missions: 25, blurb: 'Clue boards, fingerprints and riddles. Become the smartest detective in the world.' },
  { id: 'celebrity', icon: '🌟', name: 'Celebrity', missions: 25, blurb: 'Movies, adverts and red carpets, with 2 bodyguards, a private jet and Banana News everywhere.' },
  { id: 'mayor', icon: '🏛️', name: 'Mayor', missions: 25, blurb: 'Win the city\'s heart, then build parks, plan parades and get the Key to the World.' },
];

export const BREAK_CHOICES = [0, 30, 45, 60];

const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

export function worldSave() {
  const w = (Save.data.games.world ||= {});
  w.visits ||= {}; w.isles ||= {}; w.parent ||= {};
  if (w.parent.breakMin == null) w.parent.breakMin = 45;
  w.time ||= { day: day(), min: 0 };
  if (w.time.day !== day()) w.time = { day: day(), min: 0 };
  return w;
}

export const World = {
  // a game was started from the island or the phone
  played(id) {
    const w = worldSave();
    w.visits[id] = (w.visits[id] || 0) + 1;
    w.last = { id, at: Date.now() };
    Stars.played(id);
    Save.write();
  },
  visitIsle(n) { const w = worldSave(); if (!w.isles[n]) { w.isles[n] = Date.now(); Save.write(); return true; } return false; },
  last() { const id = worldSave().last?.id; return id ? gameById(id) : null; },

  // 📒 passport stamps: one per island visited and one per place played
  stamps() {
    const w = worldSave();
    const isles = ISLANDS.map(i => ({ ...i, got: !!w.isles[i.id] || i.id === 1 }));
    const games = GAMES.map(g => ({ id: g.id, icon: g.icon, name: g.name, got: !!w.visits[g.id] || (Stars.bySource()[g.id] || 0) > 0 }));
    return { isles, games, cities: CITIES.map(c => ({ ...c, got: false })) };
  },

  // 🗞️ Banana News: real headlines from the player's own records (no made-up quotes)
  news() {
    const s = Save.data, name = s.hero?.name || 'Our hero', g = s.games, src = Stars.bySource(), out = [];
    const add = (icon, head, sub) => out.push({ icon, head, sub });
    for (const c of (g.careers?.news || []).slice(-5).reverse()) add(c.icon, c.head, c.sub);   // 💼 career headlines first
    const n = (v) => Number(v || 0).toLocaleString('en-GB');
    if (s.levelsDone?.length) add('📖', `${name} escapes the lab!`, `${s.levelsDone.length} story levels done so far.`);
    if (g.dash?.best) add('🏃', `${name} dashes ${n(g.dash.best)} m!`, 'Runners all over Banana Island are trying to beat it.');
    const rally = Math.max(0, ...Object.values(s.rally?.best || {}));
    if (rally) add('🏁', `Hill Rally record: ${n(rally)} m`, s.rally?.flips ? `${n(s.rally.flips)} flips and counting.` : 'Can anyone drive further?');
    if (g.blockpop?.best) add('🧩', `Block Pop score of ${n(g.blockpop.best)}!`, 'Puzzle fans are amazed.');
    const seeds = Object.values(g.garden?.book || {}).reduce((a, b) => a + b.length, 0);
    if (seeds) add('🌱', `${name}'s garden is blooming`, `${seeds} kinds of fruit found for the garden book.`);
    if (src.bridge) add('✏️', 'New bridges drawn on Sunny Isle', `${src.bridge * 2} bridge stars earned.`);
    const obbies = (g.obby?.mine || []).filter(m => m.ok).length;
    if (obbies) add('🏃', `${name} builds ${obbies} obby course${obbies > 1 ? 's' : ''}`, 'Friends can play them with a share code.');
    const flights = Object.keys(g.airport?.stamps || {}).length;
    if (flights) add('✈️', `${name} flies to ${flights} place${flights > 1 ? 's' : ''}`, 'Passport stamps are piling up at Sky Port.');
    if (src.tower) add('🗼', 'Smooth skies at Sky Port', `${src.tower} control tower stars from calm landings.`);
    if (g.party?.wins) add('🎉', `${name} wins ${g.party.wins} party game${g.party.wins > 1 ? 's' : ''}`, 'Family game night is getting serious.');
    if (s.pets?.active) add('🐾', 'Cutest pet on the island?', `${name}'s pet follows everywhere.`);
    if (!out.length) add('📰', `Welcome to Banana World, ${name}!`, 'Play anything on the island and Banana News will report it.');
    add('🌍', 'Coming soon: Paris! 🇫🇷', 'A whole city to explore, with the Métro, the Eiffel Tower and new friends.');
    return out;
  },

  // ✈️ a trip to a world city (return already paid) and its 🛂 visa
  trip() { return worldSave().trip || null; },
  startTrip(d, now) { const w = worldSave(); w.trip = startTrip(d, now); Save.write(); return w.trip; },
  endTrip() { const w = worldSave(), t = w.trip; if (t) { (w.trips ||= []).push({ dest: t.dest, at: t.at, back: Date.now() }); w.trip = null; Save.write(); } return t; },
  // minutes of city time pass: returns visa events ('warn15', 'warn5', 'deport')
  tickTrip(dtMin = 1) { const t = this.trip(); if (!t || FREE_VISA) return []; const ev = visaTick(t.visa, dtMin); Save.write(); return ev; },
  renewVisa(roll) { const t = this.trip(); if (!t) return null; const r = visaRenew(t.visa, roll); Save.write(); return r; },

  setBreak(min) { const w = worldSave(); w.parent.breakMin = min; w.time.next = w.time.min + min; Save.write(); },

  // ⏱️ called once a minute by main.js while the page is visible; returns true when it's break time
  tick() {
    if (!Save.data?.hero) return false;
    const w = worldSave();
    w.time.min += 1;
    const lim = w.parent.breakMin;
    if (w.time.next == null) w.time.next = lim;
    const due = lim > 0 && w.time.min >= w.time.next;
    if (due) w.time.next = w.time.min + lim; // remind again after another stretch
    Save.write();
    return due;
  },
};
