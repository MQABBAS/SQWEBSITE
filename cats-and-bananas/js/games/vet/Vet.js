// 🐾 Pet Vet & Grooming: the rules, with no drawing (tested in Node).
// Patients wait with their owners. Each has one little problem, fixed in a few steps with the
// right tool (look, listen, take a temperature, pull a thorn, cream, plaster, bath…). Every
// patient goes home happy: there is no failing, mistakes only cost a star.

export const TOOLS = {
  look: { icon: '🔍', name: 'Look' },
  steth: { icon: '🩺', name: 'Listen' },
  thermo: { icon: '🌡️', name: 'Thermometer' },
  tweezers: { icon: '🥢', name: 'Tweezers' },
  cream: { icon: '🧴', name: 'Cream' },
  plaster: { icon: '🩹', name: 'Plaster' },
  medicine: { icon: '💊', name: 'Medicine' },
  tissue: { icon: '🧻', name: 'Tissue' },
  sponge: { icon: '🧽', name: 'Sponge' },
  shower: { icon: '🚿', name: 'Shower' },
  dryer: { icon: '💨', name: 'Dryer' },
  brush: { icon: '🪮', name: 'Brush' },
  clippers: { icon: '✂️', name: 'Clippers' },
  toothbrush: { icon: '🪥', name: 'Toothbrush' },
  cuddle: { icon: '💕', name: 'Cuddle' },
  treat: { icon: '🍪', name: 'Treat' },
};

// act: tap (tap the spot) · rub (rub over it) · hold (press and hold) · pull (press and drag away)
//      fleas (tap the hopping fleas) · paws (tap all 4 paws)
// at: a body spot the scene knows how to find (paw, mouth, nose, chest, body, head, cheek)
export const AILMENTS = {
  thorn: { name: 'Thorn in a paw', icon: '🌵', say: 'Ow! A prickle is stuck in my paw!', steps: [
    { tool: 'look', act: 'tap', at: 'paw', say: 'Look at the sore paw' },
    { tool: 'tweezers', act: 'pull', at: 'paw', say: 'Pull the thorn out gently' },
    { tool: 'cream', act: 'rub', at: 'paw', say: 'Rub on some soothing cream' },
    { tool: 'plaster', act: 'tap', at: 'paw', say: 'Put a plaster on it' }] },
  sniffles: { name: 'The sniffles', icon: '🤧', say: 'Achoo! I feel all sniffly.', steps: [
    { tool: 'thermo', act: 'hold', at: 'mouth', say: 'Take a temperature' },
    { tool: 'steth', act: 'hold', at: 'chest', say: 'Listen to the chest' },
    { tool: 'tissue', act: 'tap', at: 'nose', say: 'Wipe that runny nose' },
    { tool: 'medicine', act: 'tap', at: 'mouth', say: 'A spoon of medicine' }] },
  muddy: { name: 'Very muddy', icon: '🟤', say: 'I jumped in ALL the puddles!', steps: [
    { tool: 'sponge', act: 'rub', at: 'body', say: 'Scrub on lots of bubbles' },
    { tool: 'shower', act: 'rub', at: 'body', say: 'Rinse the bubbles off' },
    { tool: 'dryer', act: 'rub', at: 'body', say: 'Blow-dry the fur' },
    { tool: 'brush', act: 'rub', at: 'body', say: 'Brush until it shines' }] },
  fleas: { name: 'Itchy fleas', icon: '🐜', say: 'Scratch scratch! I am SO itchy!', steps: [
    { tool: 'look', act: 'fleas', at: 'body', say: 'Find and tap the hopping fleas' },
    { tool: 'sponge', act: 'rub', at: 'body', say: 'Wash with flea shampoo' },
    { tool: 'shower', act: 'rub', at: 'body', say: 'Rinse it all away' }] },
  tooth: { name: 'Sore tooth', icon: '🦷', say: 'Ooh, my tooth hurts when I chew.', steps: [
    { tool: 'look', act: 'tap', at: 'mouth', say: 'Say "aah": look inside' },
    { tool: 'toothbrush', act: 'rub', at: 'mouth', say: 'Brush the teeth clean' },
    { tool: 'cream', act: 'rub', at: 'cheek', say: 'Soothing gel on the sore cheek' }] },
  tummy: { name: 'Tummy ache', icon: '🤢', say: 'I ate a whole birthday cake…', steps: [
    { tool: 'steth', act: 'hold', at: 'chest', say: 'Listen to the tummy' },
    { tool: 'cuddle', act: 'rub', at: 'chest', say: 'A gentle tummy rub' },
    { tool: 'medicine', act: 'tap', at: 'mouth', say: 'Some tummy medicine' }] },
  claws: { name: 'Long claws', icon: '💅', say: 'My claws click on the floor!', steps: [
    { tool: 'clippers', act: 'paws', at: 'paw', say: 'Trim the claws on all 4 paws' },
    { tool: 'brush', act: 'rub', at: 'paw', say: 'Smooth them with the brush' }] },
  scratch: { name: 'A little scratch', icon: '🩸', say: 'I ran through a bramble bush.', steps: [
    { tool: 'look', act: 'tap', at: 'body', say: 'Find the scratch' },
    { tool: 'cream', act: 'rub', at: 'body', say: 'Clean it with cream' },
    { tool: 'plaster', act: 'tap', at: 'body', say: 'Cover it with a plaster' }] },
  tangles: { name: 'Tangled fur', icon: '🌀', say: 'My fur is all in knots!', steps: [
    { tool: 'brush', act: 'rub', at: 'body', say: 'Gently brush out the knots' },
    { tool: 'clippers', act: 'tap', at: 'body', say: 'Snip the last tricky knot' }] },
  sad: { name: 'Feeling sad', icon: '🌧️', say: 'I miss my best friend…', steps: [
    { tool: 'cuddle', act: 'rub', at: 'head', say: 'Give lots of gentle pats' },
    { tool: 'look', act: 'tap', at: 'head', say: 'Check those eyes are smiling' }] },
};
// every visit ends with a treat
export const TREAT = { tool: 'treat', act: 'tap', at: 'mouth', say: 'Give a yummy treat!' };

export const SPECIES = [
  { type: 'cat', name: 'Kitten', at: 0 }, { type: 'dog', name: 'Puppy', at: 0 }, { type: 'bunny', name: 'Bunny', at: 0 },
  { type: 'fox', name: 'Fox cub', at: 4 }, { type: 'chicken', name: 'Chick', at: 4 },
  { type: 'panda', name: 'Panda cub', at: 9 }, { type: 'parrot', name: 'Parrot', at: 9 },
];
// which problems turn up as the clinic gets busier
const AIL_AT = { thorn: 0, muddy: 0, sniffles: 0, sad: 0, tummy: 2, scratch: 2, fleas: 5, claws: 5, tooth: 8, tangles: 8 };

const NAMES = ['Biscuit', 'Pickle', 'Mochi', 'Pepper', 'Nugget', 'Waffles', 'Bean', 'Coco', 'Ziggy', 'Toffee', 'Pip', 'Luna', 'Noodle', 'Muffin', 'Olive', 'Sprout', 'Bubbles', 'Peanut', 'Daisy', 'Pebble', 'Maple', 'Ginger', 'Button', 'Socks'];
const OWNERS = ['Amir', 'Zara', 'Sam', 'Lily', 'Noor', 'Leo', 'Maya', 'Omar', 'Ruby', 'Hamza', 'Isla', 'Ayaan', 'Ella', 'Bilal', 'Mia', 'Yusuf'];
const COATS = {
  cat: [['#FFB35A', '#fff', 'stripes'], ['#A9B0BC', '#fff', 'plain'], ['#3B3B46', '#fff', 'plain'], ['#fff', '#F4A340', 'calico'], ['#F5E1C0', '#C98B4F', 'plain']],
  dog: [['#C98B4F', '#7A4E2D', 'plain'], ['#F4E3C3', '#7A4E2D', 'calico'], ['#3B3B46', '#C98B4F', 'plain'], ['#FFFFFF', '#2E2A33', 'calico']],
  bunny: [['#FFFFFF', '#FFB3C7', 'plain'], ['#C9A27E', '#fff', 'plain'], ['#E9E3F5', '#B79CFF', 'plain'], ['#8A7F78', '#fff', 'plain']],
  fox: [['#F08A3C', '#fff', 'plain'], ['#E8E4DC', '#fff', 'plain']],
  chicken: [['#FFE066', '#FF8A3D', 'plain'], ['#fff', '#E25C5C', 'plain']],
  panda: [['#FFFFFF', '#2E2A33', 'plain']],
  parrot: [['#5DBB63', '#E25C5C', 'plain'], ['#4F8FE0', '#FFD84D', 'plain'], ['#E25C5C', '#FFD84D', 'plain']],
};
const SKINS = ['#FFDBAC', '#F1C27D', '#E0AC69', '#C68642', '#8D5524'];
const HAIR = ['short', 'long', 'curly', 'bun'];
const SHIRTS = ['#FF6B8B', '#5BC0FF', '#7FD17A', '#B79CFF', '#FFD84D', '#FF9F43'];

// 🎀 grooming extras (pets wear them home). Character cosmetics: neck / hat
export const STYLE = [
  { id: 'bowTie', slot: 'neck', icon: '🎀', name: 'Bow tie', at: 0 },
  { id: 'heartNecklace', slot: 'neck', icon: '💖', name: 'Heart necklace', at: 0 },
  { id: 'flowerCrown', slot: 'hat', icon: '🌸', name: 'Flower crown', at: 0 },
  { id: 'partyHat', slot: 'hat', icon: '🥳', name: 'Party hat', at: 3 },
  { id: 'topHat', slot: 'hat', icon: '🎩', name: 'Top hat', at: 6 },
  { id: 'snowHat', slot: 'hat', icon: '🧶', name: 'Woolly hat', at: 10 },
  { id: 'goldenCrown', slot: 'hat', icon: '👑', name: 'Crown', at: 15 },
];

export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export function newState() { return { v: 1, seed: 7, treated: 0, stars: 0, book: {}, queue: [], best: 0, day: '', dayCount: 0 }; }
export function fix(s) {
  const d = newState();
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  if (!Array.isArray(s.queue)) s.queue = [];
  return s;
}

function rngFrom(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

export const speciesOpen = s => SPECIES.filter(sp => s.treated >= sp.at);
export const ailmentsOpen = s => Object.keys(AIL_AT).filter(k => s.treated >= AIL_AT[k]);
export const styleOpen = (s, id) => s.treated >= (STYLE.find(x => x.id === id)?.at ?? 99);

// a new patient (deterministic from the save's seed, so tests can rely on it)
export function makePatient(s) {
  const r = rngFrom(s.seed++);
  const sp = pick(r, speciesOpen(s));
  const [main, second, pattern] = pick(r, COATS[sp.type]);
  const used = new Set(s.queue.map(p => p.ail));
  const ails = ailmentsOpen(s).filter(a => !used.has(a));
  const ail = pick(r, ails.length ? ails : ailmentsOpen(s));
  return {
    id: s.seed, name: pick(r, NAMES), type: sp.type, kind: sp.name, ail,
    look: { type: sp.type, pattern, colors: { main, second, third: '#fff' } },
    owner: { name: pick(r, OWNERS), look: { type: 'person', colors: { main: pick(r, SHIRTS), second: '#3B2A1E', third: '#2B5FAF' }, look: { skin: pick(r, SKINS), hair: pick(r, HAIR), headwear: r() < 0.2 ? 'hijab' : 'none', hijabColor: pick(r, SHIRTS), glasses: r() < 0.25, size: r() < 0.5 ? 'kid' : 'grown' } } },
  };
}
// the waiting room always has 3 patients
export function fillQueue(s, n = 3) { while (s.queue.length < n) s.queue.push(makePatient(s)); return s.queue; }

export const stepsFor = ail => [...AILMENTS[ail].steps, TREAT];

// a visit: which step you're on and how many wrong tools you tried
export function newVisit(p) { return { p, step: 0, mistakes: 0, done: false, progress: 0, hits: [] }; }
// choosing a tool for the current step → ok / wrong
export function tryTool(v, tool, little = false) {
  const st = stepsFor(v.p.ail)[v.step];
  if (!st) return 'done';
  if (st.tool === tool) return 'ok';
  if (!little) v.mistakes++;
  return 'wrong';
}
export function finishStep(v) {
  v.step++; v.progress = 0; v.hits = [];
  if (v.step >= stepsFor(v.p.ail).length) v.done = true;
  return v.done;
}
export const starsFor = mistakes => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);
export const payFor = (stars, type) => 10 + stars * 3 + (['panda', 'parrot'].includes(type) ? 4 : ['fox', 'chicken'].includes(type) ? 2 : 0);

// the patient goes home: book, stars, coins
export function discharge(s, v, day = today()) {
  const stars = starsFor(v.mistakes), coins = payFor(stars, v.p.type);
  s.treated++; s.stars += stars;
  const k = v.p.type; (s.book[k] ||= {}); s.book[k][v.p.ail] = Math.max(s.book[k][v.p.ail] || 0, stars);
  if (s.day !== day) { s.day = day; s.dayCount = 0; }
  s.dayCount++; s.best = Math.max(s.best, s.dayCount);
  s.queue = s.queue.filter(p => p.id !== v.p.id);
  const unlocked = [...SPECIES.filter(sp => sp.at === s.treated).map(sp => sp.name), ...STYLE.filter(x => x.at === s.treated).map(x => x.name)];
  return { stars, coins, unlocked };
}
// how full the 📒 patient book is
export function bookCount(s) { return Object.values(s.book).reduce((a, o) => a + Object.keys(o).length, 0); }
export const BOOK_SIZE = SPECIES.length * Object.keys(AILMENTS).length;
