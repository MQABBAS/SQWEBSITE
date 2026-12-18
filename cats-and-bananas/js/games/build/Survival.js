// 🍌🧟 My Build World survival rules: the day clock, banana zombies, safe houses, lost pets,
// goals, respawning and saving. Pure logic only (no drawing, no DOM), so it runs in Node tests.
//
// A "grid" is anything with cols, rows and get(c, r) (the BlockGrid). Row 0 sits on the ground;
// rows below 0 are the hard ground. B is the block table (BLOCKS) so this file never draws.

export const TILE = 40;
export const DAY_LEN = 270;          // 4½ minutes of sunshine
export const NIGHT_LEN = 150;        // 2½ minutes of night
export const CYCLE = DAY_LEN + NIGHT_LEN;
export const DUSK_WARN = 30;         // "the sun is setting" this many seconds before night
export const FADE = 18;              // sky fades over this many seconds
export const START_TIME = FADE + 6;  // a brand-new world starts on a sunny morning
export const HOUSE_MAX = 120;        // a room bigger than this is "outdoors"

// ---------- 🌞 the day clock ----------
export function clockAt(time) {
  const t = ((time % CYCLE) + CYCLE) % CYCLE;
  const night = t >= DAY_LEN;
  let dark = 0;
  if (night) dark = 1;
  else if (t > DAY_LEN - FADE) dark = (t - (DAY_LEN - FADE)) / FADE;
  else if (t < FADE) dark = 1 - t / FADE;
  const phase = night ? 'night' : t >= DAY_LEN - DUSK_WARN ? 'dusk' : t < FADE ? 'dawn' : 'day';
  return {
    t, night, phase, dark: Math.max(0, Math.min(1, dark)),
    frac: night ? (t - DAY_LEN) / NIGHT_LEN : t / DAY_LEN,      // how far through the day (or night)
    left: night ? CYCLE - t : DAY_LEN - t,                       // seconds until it flips
  };
}

// move the clock on; tells you what just happened
export function tick(s, dt) {
  const before = clockAt(s.time), events = [];
  s.time += dt;
  if (s.time >= CYCLE) { s.time -= CYCLE; events.push('sunrise'); }
  const now = clockAt(s.time);
  if (!events.length) {
    if (before.phase === 'day' && now.phase === 'dusk') events.push('dusk');
    if (!before.night && now.night) events.push('night');
  }
  return events;
}

// jump the clock (sleeping, or the test hook). Crossing sunrise counts as a new morning.
export function setTime(s, t) {
  const events = [];
  const wasNight = clockAt(s.time).night;
  t = ((t % CYCLE) + CYCLE) % CYCLE;
  if (wasNight && t < DAY_LEN) events.push('sunrise');
  else if (!wasNight && t >= DAY_LEN) events.push('night');
  else if (!wasNight && t >= DAY_LEN - DUSK_WARN && clockAt(s.time).phase !== 'dusk') events.push('dusk');
  s.time = t;
  return events;
}

// ---------- 🧱 block helpers ----------
const key = (c, r) => c * 64 + r;
export function idAt(g, c, r) { return c < 0 || c >= g.cols || r < 0 || r >= g.rows ? null : g.get(c, r); }
// the world's edges act like walls, the ground (row -1) is solid, the sky above is open
export function solidAt(g, B, c, r) {
  if (r < 0 || c < 0 || c >= g.cols) return true;
  if (r >= g.rows) return false;
  const id = g.get(c, r);
  return !!(id && B[id]?.solid);
}
export function floorRowAt(g, B, c, fromRow = 0) {
  // the lowest open spot (2 blocks tall) in this column, at or above fromRow
  for (let r = Math.max(0, fromRow); r < g.rows; r++) if (solidAt(g, B, c, r - 1) && !solidAt(g, B, c, r) && !solidAt(g, B, c, r + 1)) return r;
  return g.rows;
}
export function surfaceRowAt(g, B, c) {
  for (let r = g.rows - 1; r >= 0; r--) if (solidAt(g, B, c, r)) return r + 1;
  return 0;
}
export const rowY = (G, r) => G - r * TILE;

// ---------- 🏮 light ----------
// every glowing block, as circles in world pixels ({ x, y, r }); G is the ground line
export function findLights(g, B, G) {
  const out = [];
  for (let c = 0; c < g.cols; c++) for (let r = 0; r < g.rows; r++) {
    const id = g.get(c, r), lt = id && B[id]?.light;
    if (lt) out.push({ x: (c + 0.5) * TILE, y: G - (r + 0.5) * TILE, r: lt });
  }
  return out;
}
export function litAt(lights, x, y) {
  for (const l of lights) if (Math.abs(l.x - x) < l.r && Math.hypot(l.x - x, l.y - y) < l.r * 0.85) return l;
  return null;
}

// ---------- 🏠 houses ----------
// Flood-fill the air around (c, r). Solid blocks and doors are walls (banana zombies can't open doors).
export function enclosedSpace(g, B, c, r, max = HOUSE_MAX) {
  const out = { enclosed: false, cells: new Set(), doors: [], beds: [], leak: null };
  if (solidAt(g, B, c, r) || idAt(g, c, r) === 'door') return out;
  const stack = [[c, r]], seen = new Set([key(c, r)]);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || x >= g.cols) { out.leak = 'side'; return out; }
    if (y >= g.rows) { out.leak = 'roof'; return out; }
    out.cells.add(key(x, y));
    if (out.cells.size > max) { out.leak = 'big'; return out; }
    if (idAt(g, x, y) === 'bed') out.beds.push({ c: x, r: y });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (ny < 0) continue;                                   // the ground
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      seen.add(k);
      const inWorld = nx >= 0 && nx < g.cols && ny < g.rows;
      if (inWorld && idAt(g, nx, ny) === 'door') { out.doors.push({ c: nx, r: ny }); continue; }
      if (inWorld && solidAt(g, B, nx, ny)) continue;
      stack.push([nx, ny]);
    }
  }
  out.enclosed = true;
  return out;
}

// Is there a proper house around this cell? Walls + roof (enclosed), a door, a bed, and room to stand.
export function houseAt(g, B, c, r) {
  const sp = enclosedSpace(g, B, c, r);
  const missing = [];
  if (!sp.enclosed) {
    // a leak with something overhead is a gap in the walls; nothing overhead = no roof yet
    let roofed = false;
    for (let rr = r + 1; rr < g.rows; rr++) if (solidAt(g, B, c, rr)) { roofed = true; break; }
    missing.push(roofed ? 'walls' : 'roof');
  }
  if (!sp.doors.length) missing.push('door');
  if (!sp.beds.length) missing.push('bed');
  let room = false;
  for (const k of sp.cells) if (sp.cells.has(k + 1)) { room = true; break; }   // two cells stacked = room to stand
  if (!room) missing.push('room');
  return { ok: missing.length === 0, missing, ...sp };
}

// every finished house in the world (one per bed); safe = all their inside cells
export function findHouses(g, B) {
  const houses = [], safe = new Set();
  for (let c = 0; c < g.cols; c++) for (let r = 0; r < g.rows; r++) {
    if (g.get(c, r) !== 'bed' || safe.has(key(c, r))) continue;
    const h = houseAt(g, B, c, r);
    if (h.ok) { houses.push({ bed: { c, r }, cells: h.cells, doors: h.doors }); for (const k of h.cells) safe.add(k); }
  }
  return { houses, safe };
}
export const inSafe = (safe, c, r) => safe.has(key(c, r));
export function insideEnclosure(g, B, c, r) { return enclosedSpace(g, B, c, r).enclosed; }

// ---------- 🧟 banana zombies ----------
export const ZOMBIE = {
  little: { max: 2, speed: 24, hurtGap: 2.6, spawnGap: 14 },
  explorer: { max: 5, speed: 36, hurtGap: 1.6, spawnGap: 8 },
  pro: { max: 8, speed: 48, hurtGap: 1.2, spawnGap: 5 },
};
export const HEARTS = { little: 5, explorer: 4, pro: 3 };
export const GROANS = ['Braaains… I mean BANAAANAS! 🍌', 'Banaaanas…', 'Mmm… smoothie…', 'Peeel… peeel…', 'Who turned off the sun?'];

// zombies never appear in light, inside any closed room, or where there is no floor
export function canSpawn(g, B, c, r, lights, G) {
  if (c < 1 || c >= g.cols - 1 || r < 0 || r >= g.rows - 1) return false;
  if (!solidAt(g, B, c, r - 1) || solidAt(g, B, c, r) || solidAt(g, B, c, r + 1)) return false;
  if (idAt(g, c, r) === 'door' || idAt(g, c, r + 1) === 'door') return false;
  if (litAt(lights, (c + 0.5) * TILE, G - r * TILE - 35)) return false;
  if (insideEnclosure(g, B, c, r)) return false;
  return true;
}

export function makeZombie(x, fr, G, speed) {
  return { x, fr, y: rowY(G, fr), dir: 1, speed, push: 0, slip: 0, slipV: 0, blockedT: 0, wanderT: 0, happy: 0, t: Math.random() * 9, say: 3 + Math.random() * 6, scared: 0 };
}

// One step of shuffling. Zombies step up ONE block, never two; doors stop them; light pushes them back.
// Returns { blocked, slipped, lit }.
export function stepZombie(z, g, B, dt, { lights = [], G = 450 } = {}) {
  const res = { blocked: false, slipped: false, lit: false };
  const bodyY = rowY(G, z.fr) - 35;
  // in the light? back away from it, a bit faster
  const inLight = lights.length ? litAt(lights, z.x, bodyY) : null;
  if (inLight && !z.slip) { z.dir = z.x < inLight.x ? -1 : 1; res.lit = true; }
  let vx = z.slip > 0 ? z.slipV : z.dir * z.speed * (inLight ? 1.6 : 1) + z.push;
  z.push *= Math.max(0, 1 - dt * 2.5);
  if (Math.abs(z.push) < 4) z.push = 0;
  if (z.slip > 0) { z.slip = Math.max(0, z.slip - dt); z.slipV *= Math.max(0, 1 - dt * 1.2); }
  const nx = z.x + vx * dt, side = Math.sign(vx);
  const cc = Math.floor(z.x / TILE), lead = Math.floor((nx + side * 12) / TILE);
  if (side && lead !== cc) {
    const fr = z.fr;
    let ok = true;
    if (lead < 0 || lead >= g.cols) ok = false;
    else if (idAt(g, lead, fr) === 'door' || idAt(g, lead, fr + 1) === 'door') ok = false;
    else if (solidAt(g, B, lead, fr)) {
      // a little step: hop up only if the block above it (and above us) is empty
      if (!solidAt(g, B, lead, fr + 1) && !solidAt(g, B, lead, fr + 2) && !solidAt(g, B, cc, fr + 2) && idAt(g, lead, fr + 1) !== 'door' && idAt(g, lead, fr + 2) !== 'door') z.fr = fr + 1;
      else ok = false;
    } else if (solidAt(g, B, lead, fr + 1)) ok = false;   // too low to fit under
    // walking INTO the light from the dark? stop at the edge
    if (ok && !inLight && lights.length && litAt(lights, nx + side * 12, bodyY)) { ok = false; res.lit = true; }
    if (!ok) {
      res.blocked = true;
      z.x = side > 0 ? lead * TILE - 12.01 : (lead + 1) * TILE + 12.01;
      if (Math.floor(z.x / TILE) !== cc) z.x = side > 0 ? (cc + 1) * TILE - 12.01 : cc * TILE + 12.01;
      z.push = 0; if (z.slip) { z.slip = 0; z.slipV = 0; }
    } else z.x = nx;
  } else z.x = nx;
  // fall down to the floor
  const c = Math.floor(z.x / TILE), cl = Math.floor((z.x - 10) / TILE), cr = Math.floor((z.x + 10) / TILE);
  while (z.fr > 0 && !solidAt(g, B, cl, z.fr - 1) && !solidAt(g, B, cr, z.fr - 1)) z.fr--;
  // 🍌 a banana peel trap: wheee! slide back the way you came
  if (!z.slip && idAt(g, c, z.fr) === 'peelTrap') {
    z.slip = 1.4; z.slipV = -(side || z.dir) * 300; res.slipped = true;
  }
  z.blockedT = res.blocked ? z.blockedT + dt : 0;
  return res;
}

// 🧃 a gentle squirt of juice: pushes zombies in front of you back (not a weapon, just sticky!)
export function squirt(zombies, x, y, dir, range = 210) {
  let n = 0;
  for (const z of zombies) {
    if (z.happy) continue;
    const dx = (z.x - x) * dir;
    if (dx < -14 || dx > range || Math.abs(z.y - y) > 80) continue;
    z.push = dir * 420; z.dir = dir; z.scared = 2.2; n++;
  }
  return n;
}

// 🍌 Banana Strike: a craftable Banana Bat bonks zombies back; a few bonks and they turn happy.
export const BAT = { cooldown: 0.4, hits: { little: 1, explorer: 3, pro: 3 }, knock: 300 };
export const BATS = { bananaBat: { reach: 80, power: 1 }, goldBat: { reach: 115, power: 1 } };
// your best bat (the golden one wins), or null
export function bestBat(tools) { return tools?.goldBat ? 'goldBat' : tools?.bananaBat ? 'bananaBat' : null; }
export function batInRange(px, py, facing, z, reach) {
  const dx = (z.x - px) * facing;
  return !z.happy && dx > -22 && dx < reach && Math.abs(z.y - py) < 60;
}
// one swing. cd = { t } (cooldown left). Returns { swung, hit, happy } — hit is the bonked zombie.
export function batStrike(cd, zombies, { x, y, facing, bat = 'bananaBat', mode = 'explorer' }) {
  if (cd.t > 0) return { swung: false, hit: null, happy: false };
  cd.t = BAT.cooldown;
  const reach = (BATS[bat] || BATS.bananaBat).reach, need = BAT.hits[mode] || 3;
  let hit = null;
  for (const z of zombies) if (batInRange(x, y, facing, z, reach) && (!hit || Math.abs(z.x - x) < Math.abs(hit.x - x))) hit = z;
  if (!hit) return { swung: true, hit: null, happy: false };
  hit.hits = (hit.hits || 0) + 1;
  hit.push = facing * BAT.knock; hit.dir = facing; hit.scared = 1.2;
  const happy = hit.hits >= need;
  if (happy) hit.happy = 0.01;
  return { swung: true, hit, happy };
}
export function batTick(cd, dt) { cd.t = Math.max(0, cd.t - dt); }

export const touching = (ax, ay, bx, by, rx = 28, ry = 46) => Math.abs(ax - bx) < rx && Math.abs(ay - by) < ry;

// ---------- ❤️ hearts, fainting, respawning ----------
export function hurt(s, n = 1) { s.hearts = Math.max(0, s.hearts - n); return s.hearts === 0; }
export function heal(s, n = 1, max = 5) { s.hearts = Math.min(max, s.hearts + n); }
export function faint(s, coins, little = false, max = 5) {
  s.hearts = max;
  s.faints = (s.faints || 0) + 1;
  s.nightFaints = (s.nightFaints || 0) + 1;
  return { drop: little ? 0 : Math.min(coins, 5) };
}
// wake up at your bed (if it is still there), otherwise at the start of the world
export function respawnPoint(s, g, startX) {
  const b = s.bed;
  if (b && g.get(b.c, b.r) === 'bed') return { x: (b.c + 0.5) * TILE, r: b.r, where: 'bed' };
  if (b) s.bed = null;
  return { x: startX, r: null, where: 'start' };
}

// a new morning: you survived the night if the zombies never got you (little players always do)
export function sunrise(s, lenient = false) {
  const ok = lenient || !s.nightFaints;
  if (ok) s.nights++;
  s.nightFaints = 0;
  s.day++;
  return ok;
}

// ---------- 🐾 pets ----------
// lost pets wait around the world. Tap → follow you · tap again → wait here · safe spot → home!
export const LOST_PETS = [
  { id: 'kitten', name: 'Mittens', kind: 'kitten', x: 5080 },
  { id: 'puppy', name: 'Biscuit', kind: 'puppy', x: 7360 },
  { id: 'bunny', name: 'Hop-Hop', kind: 'bunny', x: 10040 },
  { id: 'hamster', name: 'Peanut', kind: 'hamster', x: 11060 },
];
export function petTap(p) {
  if (p.state === 'lost' || p.state === 'wait' || p.state === 'home') { p.state = 'follow'; return 'follow'; }
  if (p.state === 'follow') { p.state = 'wait'; return 'wait'; }
  return null;                                     // a scared pet is too busy running!
}
// called when a following or waiting pet stands somewhere safe; returns 'rescued' the first time
export function petSafe(p, where) {
  if (p.state !== 'wait' && !(p.state === 'follow' && where === 'house')) return null;
  p.state = 'home';
  if (!p.rescued) { p.rescued = true; return 'rescued'; }
  return 'home';
}
// a zombie caught it: it runs off scared (never hurt), then waits somewhere new to be found again
export function petCaught(p, worldW, rnd = Math.random) {
  const dir = rnd() < 0.5 ? -1 : 1, far = 420 + rnd() * 520;
  let to = p.x + dir * far;
  if (to < 200 || to > worldW - 200) to = p.x - dir * far;
  p.state = 'scared'; p.runTo = Math.max(200, Math.min(worldW - 200, to));
  return p.runTo;
}
export function petRun(p, dt, speed = 230) {
  if (p.state !== 'scared') return false;
  const d = p.runTo - p.x;
  if (Math.abs(d) <= speed * dt) { p.x = p.runTo; p.state = 'lost'; return true; }
  p.x += Math.sign(d) * speed * dt; p.facing = Math.sign(d);
  return false;
}
// near a lamp, inside a closed room, or in a fenced pen = safe from banana zombies
export function safeSpot(g, B, x, fr, lights, G) {
  const c = Math.floor(x / TILE);
  if (insideEnclosure(g, B, c, fr)) return 'house';
  if (litAt(lights, x, G - fr * TILE - 20)) return 'light';
  let left = false, right = false;
  for (let d = 1; d <= 8; d++) { if (idAt(g, c - d, fr) === 'fence') left = true; if (idAt(g, c + d, fr) === 'fence') right = true; }
  if (left && right) return 'fence';
  return null;
}
export const petsSafe = s => Object.values(s.pets).filter(p => p.state === 'home' && !p.companion).length;
export const petsRescued = s => Object.values(s.pets).filter(p => p.rescued && !p.companion).length;

// ---------- 🎯 adventure goals ----------
export const CHESTS = ['forest', 'mine', 'temple'];
export const GOALS = [
  { id: 'chests', icon: '🎁', text: 'Find 3 treasure chests', need: CHESTS.length, reward: 100, count: s => s.chests.length },
  { id: 'pets', icon: '🐾', text: 'Rescue the lost pets', need: LOST_PETS.length, reward: 100, count: s => petsRescued(s) },
  { id: 'house', icon: '🏠', text: 'Build a house with a door + bed', need: 1, reward: 75, count: s => (s.house ? 1 : 0) },
  { id: 'nights', icon: '🌙', text: 'Survive 3 nights', need: 3, reward: 150, count: s => s.nights },
];
export function goalList(s) { return GOALS.map(g => ({ ...g, have: Math.min(g.need, g.count(s)), done: s.goals.includes(g.id) })); }
// newly finished goals (each pays out once)
export function checkGoals(s) {
  const out = [];
  for (const g of GOALS) if (!s.goals.includes(g.id) && g.count(s) >= g.need) { s.goals.push(g.id); out.push(g); }
  return out;
}
export function openChest(s, id) {
  if (s.chests.includes(id)) return false;
  s.chests.push(id);
  return true;
}

// ---------- 💾 saving ----------
export function newState() {
  const pets = {};
  for (const p of LOST_PETS) pets[p.id] = { state: 'lost', x: p.x, rescued: false };
  return { v: 2, time: START_TIME, day: 1, nights: 0, nightFaints: 0, faints: 0, hearts: 4, maxHearts: 4, chests: [], pets, bed: null, house: false, goals: [], peaceful: false, plan: true, goalsOpen: null };
}
// old saves (or none) → a full, valid state. Never throws.
export function migrateState(old) {
  const s = newState();
  if (!old || typeof old !== 'object') return s;
  for (const k of Object.keys(s)) if (old[k] !== undefined && k !== 'pets') s[k] = old[k];
  if (!Array.isArray(s.chests)) s.chests = [];
  if (!Array.isArray(s.goals)) s.goals = [];
  if (typeof s.time !== 'number' || !isFinite(s.time)) s.time = START_TIME;
  if (old.pets && typeof old.pets === 'object') for (const id of Object.keys(s.pets)) {
    const p = old.pets[id];
    if (p && typeof p === 'object') s.pets[id] = { state: ['lost', 'home', 'wait'].includes(p.state) ? p.state : 'lost', x: +p.x || s.pets[id].x, fr: p.fr, rescued: !!p.rescued };
  }
  // pets that were following you or running away wait where they were
  s.v = 2;
  return s;
}
export function saveState(s) {
  const pets = {};
  for (const [id, p] of Object.entries(s.pets)) if (!p.companion) pets[id] = { state: p.state === 'follow' || p.state === 'scared' ? (p.state === 'scared' ? 'lost' : 'wait') : p.state, x: Math.round(p.state === 'scared' ? p.runTo : p.x), fr: p.fr, rescued: !!p.rescued };
  return { ...s, pets, time: Math.round(s.time * 10) / 10 };
}

// Blocks are saved as "cols|id*run,…". Old, narrower worlds load into the left side of the new big
// world, and the new lands to the right stay as they were made. Returns 'same' | 'grown' | false.
export function decodeGrid(str, ids) {
  if (!str || typeof str !== 'string') return null;
  const [cols, body] = str.split('|');
  if (!(+cols > 0) || !body) return null;
  const cells = [];
  for (const part of body.split(',')) {
    if (!part) continue;
    const [k, n] = part.split('*').map(Number);
    for (let j = 0; j < n; j++) cells.push(k >= 0 ? ids[k] || null : null);
  }
  return { cols: +cols, cells };
}
export function loadGrid(g, str, ids) {
  const d = decodeGrid(str, ids);
  if (!d || d.cols > g.cols) return false;
  const rows = Math.floor(d.cells.length / d.cols);
  if (rows < 1) return false;
  for (let r = 0; r < Math.min(rows, g.rows); r++) for (let c = 0; c < d.cols; c++) g.cells[r * g.cols + c] = d.cells[r * d.cols + c] || null;
  g.version++;
  return d.cols === g.cols ? 'same' : 'grown';
}
