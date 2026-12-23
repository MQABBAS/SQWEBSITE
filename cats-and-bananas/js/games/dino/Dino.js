// 🦕 Dinosaur Dig: the rules, with no drawing (tested in Node).
// A dig site is a grid of dirt. The pick ⛏️ is fast (it removes a whole layer and breaks rocks)
// but cracks a bone if it hits one; the brush 🖌️ is slow and always safe. Bones start to peek
// through when one layer is left. Find every bone, then build the skeleton in the museum.

// Each dinosaur is a list of bones in museum space (ground at y = 0, the head on the right).
// kind picks the drawing; w/h is the size; rot is the angle in the finished skeleton.
export const DINOS = [
  { id: 'rex', name: 'Tyrannosaurus', nick: 'Rexy', color: '#7CC36A', fact: 'Its teeth were as long as bananas!', bones: [
    { id: 'skull', kind: 'skull', v: 'rex', name: 'Skull', x: 112, y: -104, w: 62, h: 38, rot: 0 },
    { id: 'spine', kind: 'spine', name: 'Backbone', x: 22, y: -86, w: 110, h: 16, rot: -0.08 },
    { id: 'tail', kind: 'tail', name: 'Tail', x: -98, y: -74, w: 120, h: 18, rot: 0.1 },
    { id: 'ribs', kind: 'ribs', name: 'Ribs', x: 30, y: -66, w: 60, h: 30, rot: 0 },
    { id: 'leg', kind: 'leg', name: 'Big leg', x: -6, y: -38, w: 34, h: 76, rot: 0 },
    { id: 'arm', kind: 'arm', name: 'Tiny arm', x: 74, y: -70, w: 14, h: 24, rot: 0.3 },
  ] },
  { id: 'trike', name: 'Triceratops', nick: 'Trixie', color: '#F2A65A', fact: 'It had three horns and a big bony frill.', bones: [
    { id: 'skull', kind: 'skull', v: 'horned', name: 'Horned skull', x: 112, y: -54, w: 66, h: 52, rot: 0 },
    { id: 'spine', kind: 'spine', name: 'Backbone', x: 4, y: -70, w: 120, h: 16, rot: 0 },
    { id: 'tail', kind: 'tail', name: 'Tail', x: -112, y: -56, w: 90, h: 16, rot: 0.25 },
    { id: 'ribs', kind: 'ribs', name: 'Ribs', x: 10, y: -50, w: 70, h: 34, rot: 0 },
    { id: 'front', kind: 'leg', name: 'Front leg', x: 52, y: -26, w: 22, h: 50, rot: 0 },
    { id: 'back', kind: 'leg', name: 'Back leg', x: -40, y: -28, w: 26, h: 56, rot: 0 },
  ] },
  { id: 'stego', name: 'Stegosaurus', nick: 'Spike', color: '#6FB7E8', fact: 'The plates on its back could be as big as a door.', bones: [
    { id: 'skull', kind: 'skull', v: 'small', name: 'Small skull', x: 128, y: -30, w: 34, h: 20, rot: 0.2 },
    { id: 'spine', kind: 'spine', name: 'Backbone', x: 0, y: -64, w: 150, h: 16, rot: 0 },
    { id: 'plates', kind: 'plates', name: 'Back plates', x: 0, y: -98, w: 140, h: 40, rot: 0 },
    { id: 'tail', kind: 'tail', v: 'spikes', name: 'Spiky tail', x: -124, y: -46, w: 80, h: 22, rot: 0.3 },
    { id: 'front', kind: 'leg', name: 'Front leg', x: 60, y: -22, w: 20, h: 44, rot: 0 },
    { id: 'back', kind: 'leg', name: 'Back leg', x: -46, y: -30, w: 26, h: 60, rot: 0 },
  ] },
  { id: 'brachio', name: 'Brachiosaurus', nick: 'Big Bea', color: '#B79CFF', fact: 'It was as tall as a four-storey house.', bones: [
    { id: 'skull', kind: 'skull', v: 'small', name: 'Skull', x: 132, y: -176, w: 32, h: 20, rot: 0 },
    { id: 'neck', kind: 'spine', name: 'Long neck', x: 92, y: -128, w: 100, h: 14, rot: -1.0 },
    { id: 'spine', kind: 'spine', name: 'Backbone', x: -6, y: -84, w: 110, h: 16, rot: 0.12 },
    { id: 'tail', kind: 'tail', name: 'Tail', x: -112, y: -66, w: 90, h: 16, rot: 0.2 },
    { id: 'front', kind: 'leg', name: 'Front leg', x: 40, y: -40, w: 24, h: 80, rot: 0 },
    { id: 'back', kind: 'leg', name: 'Back leg', x: -50, y: -34, w: 24, h: 68, rot: 0 },
  ] },
  { id: 'ptero', name: 'Pteranodon', nick: 'Skye', color: '#FF8FB1', fact: 'A flying reptile with wings wider than a car.', bones: [
    { id: 'skull', kind: 'skull', v: 'crest', name: 'Crested skull', x: 70, y: -106, w: 70, h: 28, rot: 0 },
    { id: 'body', kind: 'spine', name: 'Body', x: 4, y: -76, w: 60, h: 16, rot: 0.3 },
    { id: 'wingL', kind: 'wing', name: 'Left wing', x: -78, y: -96, w: 120, h: 40, rot: 0.3 },
    { id: 'wingR', kind: 'wing', name: 'Right wing', x: 76, y: -60, w: 110, h: 34, rot: -0.2 },
    { id: 'legs', kind: 'leg', name: 'Legs', x: -10, y: -30, w: 18, h: 50, rot: 0.1 },
  ] },
  { id: 'ankylo', name: 'Ankylosaurus', nick: 'Clubby', color: '#C9A27E', fact: 'Its tail ended in a heavy bony club.', bones: [
    { id: 'skull', kind: 'skull', v: 'small', name: 'Skull', x: 118, y: -32, w: 40, h: 26, rot: 0 },
    { id: 'armour', kind: 'armour', name: 'Armour', x: 0, y: -64, w: 150, h: 48, rot: 0 },
    { id: 'spine', kind: 'spine', name: 'Backbone', x: 0, y: -46, w: 130, h: 14, rot: 0 },
    { id: 'tail', kind: 'tail', v: 'club', name: 'Club tail', x: -124, y: -36, w: 80, h: 26, rot: 0.1 },
    { id: 'front', kind: 'leg', name: 'Front leg', x: 54, y: -18, w: 20, h: 36, rot: 0 },
    { id: 'back', kind: 'leg', name: 'Back leg', x: -44, y: -20, w: 22, h: 40, rot: 0 },
  ] },
];
export const COLS = 10, ROWS = 5;

export function newState() { return { v: 1, done: {}, digs: 0, cracks: 0, seed: 5 }; }
export function fix(s) { const d = newState(); for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k]; return s; }
export const isOpen = (s, i) => i === 0 || !!s.done[DINOS[i - 1].id];
export const doneCount = s => DINOS.filter(d => s.done[d.id]).length;

function rngFrom(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
export const spanOf = b => b.w >= 100 ? 3 : b.w >= 50 ? 2 : 1;

// a fresh dig site for one dinosaur. depth = layers of dirt (Pro digs deeper)
export function makeSite(dinoId, seed = 1, depth = 2) {
  const r = rngFrom(seed), dino = DINOS.find(d => d.id === dinoId);
  const cells = Array.from({ length: COLS * ROWS }, () => ({ dirt: depth, rock: false, bone: null, brush: 0 }));
  const bones = [];
  for (const b of dino.bones) {
    const span = spanOf(b);
    for (let tries = 0; tries < 200; tries++) {
      const cx = Math.floor(r() * (COLS - span + 1)), cy = Math.floor(r() * ROWS);
      const idx = Array.from({ length: span }, (_, k) => cy * COLS + cx + k);
      if (idx.some(i => cells[i].bone)) continue;
      idx.forEach(i => { cells[i].bone = b.id; });
      bones.push({ id: b.id, cells: idx, found: false, cracked: 0 });
      break;
    }
  }
  // rocks sit on top of some dirt (a few over bones, so the pick is sometimes needed near them)
  for (let k = 0; k < 7; k++) cells[Math.floor(r() * cells.length)].rock = true;
  return { dino: dinoId, depth, cells, bones, cracks: 0 };
}
const cellAt = (site, i) => site.cells[i];

// ⛏️ the pick. returns 'rock' | 'dig' | 'crack' | 'none'
export function pick(site, i, gentle = false) {
  const c = cellAt(site, i); if (!c) return 'none';
  if (c.rock) { c.rock = false; return 'rock'; }
  if (c.dirt <= 0) {
    if (c.bone && !gentle) { const b = site.bones.find(b => b.id === c.bone); b.cracked++; site.cracks++; return 'crack'; }
    return 'none';
  }
  c.dirt--; c.brush = 0;
  if (c.dirt === 0 && c.bone && !gentle) { const b = site.bones.find(b => b.id === c.bone); b.cracked++; site.cracks++; checkFound(site); return 'crack'; }
  checkFound(site);
  return 'dig';
}
// 🖌️ the brush: amount is rub distance in layers (1 = one layer). returns layers removed
export function brush(site, i, amount) {
  const c = cellAt(site, i); if (!c || c.rock || c.dirt <= 0) return 0;
  c.brush += amount; let n = 0;
  while (c.brush >= 1 && c.dirt > 0) { c.brush -= 1; c.dirt--; n++; }
  if (n) checkFound(site);
  return n;
}
function checkFound(site) {
  const fresh = [];
  for (const b of site.bones) if (!b.found && b.cells.every(i => site.cells[i].dirt <= 0 && !site.cells[i].rock)) { b.found = true; fresh.push(b.id); }
  site.fresh = fresh;
  return fresh;
}
export const allFound = site => site.bones.every(b => b.found);
export const peeking = (site, i) => { const c = site.cells[i]; return !!c.bone && !c.rock && c.dirt === 1; };
export const starsFor = cracks => cracks === 0 ? 3 : cracks <= 2 ? 2 : 1;

// 🏛️ building: does a bone dropped at (x,y) (museum space) land on its place?
export function fits(bone, x, y, tol = 40) { return Math.hypot(bone.x - x, bone.y - y) <= tol; }

export function finish(s, site) {
  const stars = starsFor(site.cracks), had = s.done[site.dino] || 0;
  s.done[site.dino] = Math.max(had, stars); s.digs++; s.cracks += site.cracks;
  const coins = 25 + stars * 10 + (had ? 0 : 20);
  const i = DINOS.findIndex(d => d.id === site.dino), next = DINOS[i + 1];
  return { stars, coins, first: !had, unlocked: !had && next ? next.name : null };
}
