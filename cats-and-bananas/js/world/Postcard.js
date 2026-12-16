// 📮 The Daily Postcard (Lahore): three small, optional things to do each day, picked from the
// date so everyone gets the same card. Finish all three for a postcard and a few coins. There is
// never a penalty for missing a day: tomorrow simply brings a new card. Pure: tested in Node.
// state = { day: 'YYYY-MM-DD', prog: { <taskId>: n }, done: bool, cards: n }

export const TASKS = [
  { id: 'pigeons', icon: '🕊️', text: 'Feed the pigeons', when: e => e.type === 'pigeons' },
  { id: 'dish', icon: '🍢', text: 'Try a new dish', when: e => e.type === 'taste' && e.new },
  { id: 'eat2', icon: '😋', text: 'Eat or drink 2 things', n: 2, when: e => e.type === 'taste' },
  { id: 'shukriya', icon: '🙏', text: 'Say “Shukriya” 3 times', n: 3, when: e => e.type === 'phrase' && e.id === 'shukriya' },
  { id: 'gold3', icon: '🍌', text: 'Find 3 golden bananas', n: 3, when: e => e.type === 'gold' },
  { id: 'metro', icon: '🚇', text: 'Ride the Orange Line', when: e => e.type === 'game' && e.id === 'metro' },
  { id: 'tonga', icon: '🐴', text: 'Take a tonga ride', when: e => e.type === 'game' && e.id === 'tonga' },
  { id: 'kite', icon: '🪁', text: 'Fly a kite in the park', when: e => e.type === 'game' && (e.id === 'kite' || e.id === 'kitecup') },
  { id: 'chai', icon: '☕', text: 'Make chai at the dhaba', when: e => e.type === 'game' && e.id === 'chai' },
  { id: 'cricket', icon: '🏏', text: 'Play a cricket match', when: e => e.type === 'game' && /^cricket/.test(e.id) },
  { id: 'fountains', icon: '⛲', text: 'Play the Shalimar fountains', when: e => e.type === 'game' && e.id === 'fountains' },
  { id: 'zoo', icon: '🦒', text: 'Spot animals at the zoo', when: e => e.type === 'game' && e.id === 'zoo' },
  { id: 'sport', icon: '🤼', text: 'Play kabaddi, polo or gilli-danda', when: e => e.type === 'game' && ['kabaddi', 'polo', 'gilli'].includes(e.id) },
  { id: 'goat', icon: '🐐', text: 'Take the goat for a walk', when: e => e.type === 'goat' },
  { id: 'talk3', icon: '💬', text: 'Chat with 3 people', n: 3, when: e => e.type === 'talk' },
  { id: 'museum', icon: '🏛️', text: 'Find treasures in the museum', when: e => e.type === 'game' && e.id === 'museum' },
];
export const REWARD = 30;

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// the three tasks for a day: always three different ones, and never both food tasks together
export function tasksFor(day) {
  let h = hash('postcard:' + day); const pool = TASKS.slice(), out = [];
  while (out.length < 3) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const t = pool.splice(h % pool.length, 1)[0];
    if ((t.id === 'dish' && out.some(o => o.id === 'eat2')) || (t.id === 'eat2' && out.some(o => o.id === 'dish'))) continue;
    out.push(t);
  }
  return out;
}

// bring the state up to today (a fresh card each day; old progress just goes away, no penalty)
export function today(state, day = dayKey()) {
  if (state.day !== day) { state.day = day; state.prog = {}; state.done = false; }
  return tasksFor(day).map(t => ({ id: t.id, icon: t.icon, text: t.text, n: t.n || 1, have: Math.min(t.n || 1, state.prog[t.id] || 0) }));
}

// something happened: returns { ticked: [tasks just finished], complete: true the moment all 3 are done }
export function onEvent(state, ev, day = dayKey()) {
  today(state, day);
  if (state.done) return { ticked: [], complete: false };
  const ticked = [];
  for (const t of tasksFor(day)) {
    const need = t.n || 1, have = state.prog[t.id] || 0;
    if (have >= need || !t.when(ev)) continue;
    state.prog[t.id] = have + 1;
    if (have + 1 >= need) ticked.push(t);
  }
  const complete = tasksFor(day).every(t => (state.prog[t.id] || 0) >= (t.n || 1));
  if (complete) { state.done = true; state.cards = (state.cards || 0) + 1; }
  return { ticked, complete };
}
