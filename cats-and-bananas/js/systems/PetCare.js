// 🍼 Pets grow up. Feed, bath, play with and walk your pets and they grow from a baby to a
// junior to a grown-up. Care for a grown-up pet on 5 different days and it turns ✨ Golden.
// Nothing ever goes down: no hunger meters, no sad pets, no running away. Pure rules plus a
// small Save hook, so it can be tested in Node with a fake state.
//
// state = Save.data.pets.care = { <petId>: { xp, days: ['2026-12-18', …], last: { feed: ms, … }, golden, walk } }

export const STAGES = [
  { id: 'baby', name: 'Baby', icon: '🍼', at: 0, scale: 0.7 },
  { id: 'junior', name: 'Junior', icon: '🌱', at: 40, scale: 0.85 },
  { id: 'grown', name: 'Grown-up', icon: '🌳', at: 120, scale: 1 },
];
export const GOLD_DAYS = 5;     // care days needed after growing up
export const ACTIONS = {
  feed: { name: 'Feed', icon: '🍖', xp: 10, wait: 30, say: 'Nom nom nom!', sfx: 'nom' },
  bath: { name: 'Bath', icon: '🛁', xp: 12, wait: 60, say: 'Splish splash, all clean!', sfx: 'splash' },
  play: { name: 'Play', icon: '🎾', xp: 8, wait: 10, say: 'Again! Again!', sfx: 'boing' },
  brush: { name: 'Brush', icon: '🪮', xp: 6, wait: 20, say: 'So fluffy and shiny!', sfx: 'chime' },
};
export const WALK_STEP = 900;   // world pixels walked together = +1 xp
export const WALK_DAY_CAP = 25; // most xp from walking per day
const MIN = 60 * 1000;

export const dayKey = (now = Date.now()) => { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function rec(care, id) {
  const r = (care[id] ||= { xp: 0, days: [], last: {}, golden: false, walk: { day: '', xp: 0, dist: 0 } });
  r.days ||= []; r.last ||= {}; r.walk ||= { day: '', xp: 0, dist: 0 };
  return r;
}
export function stageOf(xp) { let s = STAGES[0]; for (const st of STAGES) if (xp >= st.at) s = st; return s; }
export function nextStage(xp) { return STAGES.find(st => st.at > xp) || null; }
export function progress(xp) {
  const cur = stageOf(xp), nx = nextStage(xp);
  return nx ? (xp - cur.at) / (nx.at - cur.at) : 1;
}

// pets you had before pets could grow are already grown-ups (nobody's pet shrinks!); new ones start as babies
export function migrate(pets) {
  if (pets.care) return pets.care;
  pets.care = {};
  for (const id of pets.owned || []) rec(pets.care, id).xp = STAGES[2].at;
  return pets.care;
}

// can this care action give xp right now? (it can always be done, just for fun)
export function ready(r, action, now = Date.now()) { return now - (r.last[action] || 0) >= ACTIONS[action].wait * MIN; }
export function minutesLeft(r, action, now = Date.now()) { return Math.max(0, Math.ceil((ACTIONS[action].wait * MIN - (now - (r.last[action] || 0))) / MIN)); }

function gain(r, xp, now) {
  const before = stageOf(r.xp);
  r.xp += xp;
  const day = dayKey(now);
  if (!r.days.includes(day)) { r.days.push(day); if (r.days.length > 40) r.days.splice(0, r.days.length - 40); }
  const after = stageOf(r.xp);
  const out = { xp, grew: after !== before ? after : null, golden: false };
  if (after.id === 'grown' && !r.golden) {
    r.grownDays ||= [];
    if (!r.grownDays.includes(day)) r.grownDays.push(day);
    if (r.grownDays.length >= GOLD_DAYS) { r.golden = true; out.golden = true; }
  }
  return out;
}

// → { xp, grew, golden } (xp 0 = still fun, but no growing points yet)
export function care(careState, id, action, now = Date.now()) {
  const r = rec(careState, id);
  if (!ACTIONS[action]) return { xp: 0 };
  if (!ready(r, action, now)) return { xp: 0, wait: minutesLeft(r, action, now) };
  r.last[action] = now;
  return gain(r, ACTIONS[action].xp, now);
}

// walking around town with your pet following you
export function walk(careState, id, dist, now = Date.now()) {
  const r = rec(careState, id), day = dayKey(now);
  if (r.walk.day !== day) r.walk = { day, xp: 0, dist: 0 };
  if (r.walk.xp >= WALK_DAY_CAP) return { xp: 0 };
  r.walk.dist += dist;
  if (r.walk.dist < WALK_STEP) return { xp: 0 };
  r.walk.dist -= WALK_STEP; r.walk.xp++;
  return gain(r, 1, now);
}

export function look(careState, id) {
  const r = careState?.[id];
  if (!r) return { scale: 1, golden: false, stage: STAGES[2] };
  const st = stageOf(r.xp);
  return { scale: st.scale, golden: !!r.golden, stage: st };
}
