// 🚒 Rescue Heroes: the rules, with no drawing (tested in Node).
// Calls come in to the Banana Rescue station. Pick the right vehicle, drive there, then do the
// rescue: spray out the fire 🔥 and help the pet down, raise the ladder 🪜 to a kitten in a
// tree, or fly the helicopter 🚁 to lift animals off flooded roofs. Nobody is ever hurt: the
// animals wait happily, and a slow rescue only costs a star.

export const VEHICLES = [
  { id: 'engine', icon: '🚒', name: 'Fire engine', job: 'fire' },
  { id: 'ladder', icon: '🪜', name: 'Ladder truck', job: 'tree' },
  { id: 'heli', icon: '🚁', name: 'Rescue helicopter', job: 'flood' },
];
export const CALLS = {
  fire: { icon: '🔥', vehicle: 'engine', places: ['the bakery', 'the toy shop', 'the old barn', 'the café kitchen', 'the bike shed'], say: p => `Smoke at ${p}! A pet is inside.` },
  tree: { icon: '🐱', vehicle: 'ladder', places: ['the park', 'the school garden', 'Banana Lane', 'the picnic field'], say: p => `A kitten is stuck up a tall tree at ${p}!` },
  flood: { icon: '🌊', vehicle: 'heli', places: ['the river farm', 'Duck Pond Lane', 'the meadow cottages'], say: p => `The river flooded at ${p}. Animals are waiting on the roofs!` },
};
export const PETS = ['🐱', '🐶', '🐰', '🐥', '🐑', '🐷'];
export const RANKS = [
  { at: 0, name: 'Cadet', icon: '🔰' }, { at: 3, name: 'Rescuer', icon: '⛑️' }, { at: 8, name: 'Hero', icon: '🦸' },
  { at: 15, name: 'Captain', icon: '🎖️' }, { at: 25, name: 'Chief', icon: '🏅' },
];

export function newState() { return { v: 1, seed: 31, rescues: 0, stars: 0, saved: 0, calls: { fire: 0, tree: 0, flood: 0 } }; }
export function fix(s) { const d = newState(); for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k]; s.calls = { ...d.calls, ...s.calls }; return s; }
export const rankOf = n => RANKS.filter(r => n >= r.at).pop();
export const nextRank = n => RANKS.find(r => r.at > n) || null;

function rngFrom(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// mode: 'little' | 'explorer' | 'pro'
export function makeCall(s, mode = 'explorer', kind) {
  const r = rngFrom(s.seed++);
  // the first three calls teach one of each kind
  const order = ['fire', 'tree', 'flood'];
  kind ||= s.rescues < 3 ? order[s.rescues] : pick(r, order);
  const C = CALLS[kind], place = pick(r, C.places), pet = pick(r, PETS.slice(0, 4));
  const call = { id: s.seed, kind, place, pet, text: C.say(place), vehicle: C.vehicle };
  if (kind === 'fire') {
    const n = mode === 'little' ? 3 : mode === 'pro' ? 6 : 4, slots = [0, 1, 2, 3, 4, 5].sort(() => r() - 0.5);
    call.flames = slots.slice(0, n); call.petAt = slots[0];
  }
  if (kind === 'tree') call.height = 0.45 + r() * 0.45; // how high up the tree the kitten is (0..1)
  if (kind === 'flood') call.roofs = (mode === 'little' ? [0.45, 0.75] : [0.38, 0.6, 0.82]).map(x => ({ x: x + (r() - 0.5) * 0.06, pet: pick(r, PETS) }));
  return call;
}
export const rightVehicle = (call, id) => CALLS[call.kind].vehicle === id;

// 🔥 fire: each flame has hp 1; water lowers it, and it slowly grows back unless it is out
export function newFire(call) { return call.flames.map(slot => ({ slot, hp: 1, out: false })); }
export function spray(flames, slot, amount) { const f = flames.find(f => f.slot === slot && !f.out); if (!f) return false; f.hp -= amount; if (f.hp <= 0) { f.hp = 0; f.out = true; return true; } return false; }
export function regrow(flames, dt, rate) { for (const f of flames) if (!f.out) f.hp = Math.min(1, f.hp + dt * rate); }
export const fireOut = flames => flames.every(f => f.out);

// 🪜 ladder: does the top of the ladder (0..1) reach the kitten?
export function ladderGrade(top, height, mode = 'explorer') {
  const tol = mode === 'little' ? 0.14 : mode === 'pro' ? 0.05 : 0.08, d = top - height;
  return Math.abs(d) <= tol ? 'reach' : d < 0 ? 'short' : 'tall';
}

// ⭐ stars from mistakes (wrong vehicle, missed ladders, …) and time against a par
export function starsFor(mistakes, secs, par) { let st = 3 - mistakes; if (secs > par * 1.8) st--; return Math.max(1, Math.min(3, st)); }
export const PAR = { fire: 25, tree: 12, flood: 30 };

export function finish(s, call, mistakes, secs, saved = 1) {
  const before = rankOf(s.rescues);
  const stars = starsFor(mistakes, secs, PAR[call.kind]);
  s.rescues++; s.stars += stars; s.saved += saved; s.calls[call.kind]++;
  const coins = 15 + stars * 6 + saved * 3;
  const after = rankOf(s.rescues);
  return { stars, coins, saved, promoted: after.name !== before.name ? after : null };
}
