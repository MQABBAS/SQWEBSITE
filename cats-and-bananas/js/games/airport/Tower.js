// 🗼 Control Tower rules (pure, no DOM, tested in Node). You are the controller: clear planes
// to land, send them to gates, get the bags and fuel done, push them back and clear them for
// take-off. Planes never crash: the runway just says "busy" until it's free.
//
// A plane's life:  sky → landing → exit → taxiIn → gate → ready → taxiOut → hold → takeoff → gone
//                  sky → diverted (when its patience runs out)
// Everything is in a fixed 1000 × 540 map; the scene scales it to the screen.
import { ALL_OPEN } from '../../core/Open.js';

export const MAP_W = 1000, MAP_H = 540, TY = 262, GY = 190;
export const LAND = 3.4, TAKEOFF = 3, TAXI = 190, PAX = 4, DRIVE = 0.8, WORK = 2.4, MAX_SKY = 5, QUEUE = 2;
export const COINS = 3, VIP_COINS = 6, GRACE = 6;

// the 8 shifts. gap = seconds between arrivals, pat = how long a plane will circle before it
// goes to another airport, goal = planes to send off, time = shift length in seconds.
export const SHIFTS = [
  { n: 1, name: 'First day', icon: '🐣', gates: 2, runways: 1, gap: 13, pat: 55, goal: 4, time: 160, tutorial: true },
  { n: 2, name: 'Busy morning', icon: '☀️', gates: 3, runways: 1, gap: 11, pat: 48, goal: 6, time: 180 },
  { n: 3, name: 'Lunch rush', icon: '🍌', gates: 3, runways: 1, gap: 9, pat: 44, goal: 7, time: 180, vip: true },
  { n: 4, name: 'Stormy skies', icon: '⛈️', gates: 3, runways: 1, gap: 10, pat: 44, goal: 7, time: 200, storms: true, vip: true },
  { n: 5, name: 'Two runways!', icon: '🛬', gates: 4, runways: 2, gap: 7, pat: 40, goal: 9, time: 200, vip: true },
  { n: 6, name: 'Holiday crowds', icon: '🧳', gates: 4, runways: 2, gap: 6, pat: 38, goal: 10, time: 200, vip: true },
  { n: 7, name: 'VIP rush', icon: '✨', gates: 4, runways: 2, gap: 6.5, pat: 38, goal: 10, time: 210, vip: true, rush: true },
  { n: 8, name: 'The Big Day', icon: '🏆', gates: 4, runways: 2, gap: 5.5, pat: 36, goal: 12, time: 240, vip: true, rush: true, storms: true },
];
export const shiftByN = n => SHIFTS[Math.max(0, Math.min(SHIFTS.length - 1, (n | 0) - 1))];
const MODE = {
  little: { gap: 1.4, pat: Infinity, time: 1.6, auto: true, extra: 0 },
  explorer: { gap: 1, pat: 1, time: 1, auto: false, extra: 1 },
  pro: { gap: 0.8, pat: 0.7, time: 0.85, auto: false, extra: 3 },
};
export const modeOf = m => MODE[m] || MODE.explorer;

export const LIVERY = [['#5BC0FF', '#FFFFFF'], ['#FF6B5E', '#FFFFFF'], ['#7CE8A3', '#2E8B5A'], ['#B79CFF', '#FFFFFF'], ['#FFB347', '#8A4A1F'], ['#FF8FB1', '#FFFFFF'], ['#FFFFFF', '#5BC0FF'], ['#FFD84D', '#3A3340']];
const FROM = ['Banana Island', 'Sunny Isle', 'Lahore', 'Snowy Peak', 'Jungle Falls', 'Cloud City', 'Coconut Bay', 'Kitty Town'];

export function rng(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- the map ----------
export function layout(gates = 2, runways = 1) {
  const span = gates >= 4 ? 140 : gates === 3 ? 180 : 200;
  const gx = Array.from({ length: gates }, (_, i) => 500 + (i - (gates - 1) / 2) * span);
  const rw = runways > 1
    ? [{ y: 378, x0: 120, x1: 905, exitX: 840, holdX: 160 }, { y: 482, x0: 25, x1: 990, exitX: 955, holdX: 62 }]
    : [{ y: 430, x0: 120, x1: 905, exitX: 840, holdX: 160 }];
  const sky = [[70, 150], [930, 150], [70, 300], [930, 300], [500, 330]];
  return { gx, rw, sky, depot: { bags: [190, 214], fuel: [810, 214] }, taxi: [Math.min(...rw.map(r => r.holdX)), Math.max(...rw.map(r => r.exitX))] };
}
export const exitSpot = r => [r.exitX, r.y - 36];
export const holdSpot = (r, q) => q === 0 ? [r.holdX, r.y - 36] : [r.holdX, Math.round((TY + r.y - 36) / 2)];

// ---------- a shift ----------
// opts.mine = { name } puts your own Hangar plane in the sky as a ✨ VIP (shift 3 on)
export function makeShift(n = 1, mode = 'explorer', seed = 1, opts = {}) {
  const S = shiftByN(n), M = modeOf(mode);
  return {
    S, n: S.n, mode, M, L: layout(S.gates, S.runways), rand: rng(seed * 9301 + S.n * 49297),
    t: 0, left: Math.round(S.time * M.time), time: Math.round(S.time * M.time), goal: S.goal,
    gap: S.gap * M.gap, pat: S.pat * M.pat, next: 1.5, spawned: 0, seq: 0,
    planes: [], departed: 0, diverted: 0, happy: 100, coins: 0, vips: 0,
    storm: { on: 0, warn: 0, next: S.storms ? 30 : Infinity }, over: null, events: [],
    mine: S.vip && opts.mine ? opts.mine : null,
  };
}

const alive = p => p.state !== 'gone';
const len = path => path.reduce((a, q, i) => i ? a + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0, 0);
function go(p, state, path, speed) { p.state = state; p.path = path; p.len = len(path); p.d = 0; p.speed = speed || TAXI; p.wait = 0; }
const moving = p => p.path && p.d < p.len;

// where a plane is: { x, y, ang, alt } (alt 0 on the ground … 1 in the sky)
export function posOf(p, s) {
  if (p.state === 'sky' && !moving(p)) {
    const [cx, cy] = s.L.sky[p.slot], a = (s.t - (p.t0 || 0)) * 0.9 + p.ph;
    return { x: cx + Math.cos(a) * 34, y: cy + Math.sin(a) * 22, ang: a + Math.PI / 2, alt: 1 };
  }
  if (!p.path) return { x: 0, y: 0, ang: 0, alt: 0 };
  let d = Math.min(p.d, p.len), i = 1, pt = p.path;
  for (; i < pt.length; i++) {
    const sl = Math.hypot(pt[i][0] - pt[i - 1][0], pt[i][1] - pt[i - 1][1]);
    if (d <= sl || i === pt.length - 1) {
      const k = sl ? Math.min(1, d / sl) : 1, x = pt[i - 1][0] + (pt[i][0] - pt[i - 1][0]) * k, y = pt[i - 1][1] + (pt[i][1] - pt[i - 1][1]) * k;
      let ang = Math.atan2(pt[i][1] - pt[i - 1][1], pt[i][0] - pt[i - 1][0]);
      if (!sl) ang = p.ang0 ?? -Math.PI / 2;
      let alt = 0;
      if (p.state === 'sky' || p.state === 'diverted') alt = 1;
      else if (p.state === 'landing' && i === 1) alt = 1 - k;
      else if (p.state === 'takeoff') alt = Math.max(0, (p.d / p.len - 0.45) / 0.55);
      if (p.state === 'gate' || p.state === 'ready' || (p.state === 'taxiIn' && !moving(p))) ang = -Math.PI / 2;
      return { x, y, ang, alt };
    }
    d -= sl;
  }
  return { x: pt[pt.length - 1][0], y: pt[pt.length - 1][1], ang: 0, alt: 0 };
}

export const skyPlanes = s => s.planes.filter(p => p.state === 'sky');
export const runwayFree = (s, r) => !s.storm.on && !s.planes.some(p => p.rw === r && (p.state === 'landing' || p.state === 'takeoff'));
export const exitFree = (s, r) => !s.planes.some(p => p.rw === r && (p.state === 'landing' || p.state === 'exit'));
export const gateFree = (s, g) => g >= 0 && g < s.L.gx.length && !s.planes.some(p => p.gate === g && ['taxiIn', 'gate', 'ready'].includes(p.state));
export const freeGates = s => s.L.gx.map((_, g) => g).filter(g => gateFree(s, g));
const queueOn = (s, r) => s.planes.filter(p => p.rw === r && (p.state === 'taxiOut' || p.state === 'hold'));
export const happiness = s => Math.round(s.happy);

function spawn(s) {
  const used = new Set(skyPlanes(s).map(p => p.slot)), slot = s.L.sky.findIndex((_, i) => !used.has(i));
  if (slot < 0) return false;
  const r = s.rand, k = s.spawned++;
  const mine = s.mine && k === 2, vip = mine || (s.S.rush && k % 3 === 1);
  const liv = LIVERY[Math.floor(r() * LIVERY.length)], [cx, cy] = s.L.sky[slot];
  const p = {
    id: ++s.seq, no: `BN ${100 + Math.floor(r() * 899)}`, from: FROM[Math.floor(r() * FROM.length)], color: vip && !mine ? '#FFD84D' : liv[0], color2: vip && !mine ? '#FFFFFF' : liv[1],
    vip, mine, name: mine ? s.mine.name : '', ph: r() * Math.PI * 2, slot, rw: -1, gate: -1, q: -1,
    pat: s.pat * (vip ? 0.8 : 1), patMax: s.pat * (vip ? 0.8 : 1), wait: 0, pax: 0, bags: { st: 'none', p: 0 }, fuel: { st: 'none', p: 0 },
  };
  const a = p.ph, edge = cx < 500 ? -60 : MAP_W + 60;
  go(p, 'sky', [[edge, cy - 40], [cx + Math.cos(a) * 34, cy + Math.sin(a) * 22]], 260);
  p.t0 = s.t + p.len / p.speed;
  s.planes.push(p);
  if (vip) s.vips++;
  s.events.push({ e: 'arrive', id: p.id, vip, mine });
  return true;
}

// ---------- commands (each returns { ok, why }) ----------
const find = (s, id) => s.planes.find(p => p.id === id);
export function clearLand(s, id) {
  const p = find(s, id);
  if (!p || p.state !== 'sky') return { ok: false, why: 'not' };
  const rws = s.L.rw.map((_, i) => i);
  if (s.storm.on) return { ok: false, why: 'storm' };
  const r = rws.find(i => runwayFree(s, i) && exitFree(s, i));
  if (r === undefined) return { ok: false, why: rws.some(i => runwayFree(s, i)) ? 'exit' : 'runway' };
  const R = s.L.rw[r], at = posOf(p, s);
  p.rw = r;
  go(p, 'landing', [[at.x, at.y], [R.x0 - 10, R.y], [R.exitX, R.y], exitSpot(R)], 1);
  p.speed = p.len / LAND;
  s.events.push({ e: 'cleared', id });
  return { ok: true };
}
export function toGate(s, id, g) {
  const p = id == null ? s.planes.find(q => q.state === 'exit') : find(s, id);
  if (!p || p.state !== 'exit') return { ok: false, why: 'not' };
  if (g == null) g = freeGates(s)[0] ?? -1;
  if (!gateFree(s, g)) return { ok: false, why: 'gate' };
  const R = s.L.rw[p.rw], x = s.L.gx[g];
  p.gate = g;
  go(p, 'taxiIn', [exitSpot(R), [R.exitX, TY], [x, TY], [x, GY]]);
  return { ok: true, id: p.id };
}
export function service(s, id, kind) {
  const p = find(s, id);
  if (!p || p.state !== 'gate') return { ok: false, why: 'not' };
  if (!kind) kind = p.bags.st === 'none' ? 'bags' : p.fuel.st === 'none' ? 'fuel' : null;
  if (!kind || !p[kind] || p[kind].st !== 'none') return { ok: false, why: 'done' };
  p[kind] = { st: 'drive', p: 0 };
  s.events.push({ e: 'truck', id, kind });
  return { ok: true, kind };
}
export function pushBack(s, id) {
  const p = find(s, id);
  if (!p || p.state !== 'ready') return { ok: false, why: p?.state === 'gate' ? 'notready' : 'not' };
  const rws = s.L.rw.map((_, i) => i).filter(i => queueOn(s, i).length < QUEUE).sort((a, b) => queueOn(s, a).length - queueOn(s, b).length);
  if (!rws.length) return { ok: false, why: 'queue' };
  const r = rws[0], R = s.L.rw[r], q = queueOn(s, r).length, x = s.L.gx[p.gate];
  p.rw = r; p.q = q; p.gate = -1;
  go(p, 'taxiOut', [[x, GY], [x, TY], [R.holdX, TY], holdSpot(R, q)]);
  s.events.push({ e: 'push', id });
  return { ok: true };
}
export function clearTakeoff(s, id) {
  const p = find(s, id);
  if (!p || (p.state !== 'hold' && p.state !== 'taxiOut')) return { ok: false, why: 'not' };
  if (p.q !== 0 || p.state !== 'hold' || moving(p)) return { ok: false, why: 'line' };
  if (s.storm.on) return { ok: false, why: 'storm' };
  if (!runwayFree(s, p.rw)) return { ok: false, why: 'runway' };
  const R = s.L.rw[p.rw], at = posOf(p, s);
  go(p, 'takeoff', [[at.x, at.y], [R.holdX + 20, R.y], [MAP_W + 90, R.y - 40]], 1);
  p.speed = p.len / TAKEOFF;
  for (const o of queueOn(s, p.rw)) if (o !== p && o.q > 0) {
    o.q--;
    const to = holdSpot(R, o.q);
    if (o.state === 'taxiOut') { o.path[o.path.length - 1] = to; o.len = len(o.path); }
    else { const a = posOf(o, s); go(o, 'hold', [[a.x, a.y], to], 90); }
  }
  s.events.push({ e: 'takeoff', id });
  return { ok: true };
}
export const WHY = {
  runway: '🛑 Runway busy! Wait for it to clear.',
  exit: '🅿️ A plane is still waiting by the runway. Send it to a gate first!',
  storm: '⛈️ Storm! The runway is closed for a moment.',
  gate: '🚪 That gate is busy. Pick a free one!',
  queue: '🚦 The runway line is full. Clear a plane for take-off first!',
  notready: '⏳ Not ready yet: finish the bags, fuel and passengers.',
  line: '🚦 That plane is still in the line. Clear the front one first!',
  done: '👍 That\'s already on its way.',
  not: '',
};

// ---------- the clock ----------
export function step(s, dt) {
  if (s.over) return;
  s.t += dt;
  s.left = Math.max(0, s.left - dt);
  // ⛈️ storms close the runways for a few seconds, with a warning first
  const st = s.storm;
  if (st.on > 0) { st.on -= dt; if (st.on <= 0) { st.on = 0; st.next = 32 + s.rand() * 10; s.events.push({ e: 'stormEnd' }); } }
  else if (st.next !== Infinity) {
    st.next -= dt;
    if (st.next <= 4 && !st.warn) { st.warn = 1; s.events.push({ e: 'stormWarn' }); }
    if (st.next <= 0) { st.on = 6; st.warn = 0; s.events.push({ e: 'storm' }); }
  }
  // new arrivals, until there are enough planes to meet the goal (a few more in harder modes, to keep you busy)
  s.next -= dt;
  const active = s.planes.filter(p => alive(p) && p.state !== 'diverted').length;
  if (s.next <= 0 && s.departed + active < s.goal + s.M.extra) { if (spawn(s)) s.next = s.gap * (0.8 + s.rand() * 0.4); else s.next = 1; }
  for (const p of s.planes) {
    if (!alive(p)) continue;
    if (p.path && p.d < p.len) p.d = Math.min(p.len, p.d + p.speed * dt);
    const arrived = !moving(p);
    p.wait += dt;
    switch (p.state) {
      case 'sky':
        if (p.pat !== Infinity) {
          p.pat -= dt * (st.on ? 0.5 : 1);
          if (p.pat < p.patMax * 0.4) s.happy -= 0.35 * dt;
          if (p.pat <= 0) {
            const a = posOf(p, s);
            go(p, 'diverted', [[a.x, a.y], [a.x < 500 ? -90 : MAP_W + 90, a.y - 60]], 160);
            s.diverted++; s.happy -= 12;
            s.events.push({ e: 'divert', id: p.id });
          }
        } else if (p.wait > 25) s.happy -= 0.15 * dt;
        break;
      case 'landing': if (arrived) { p.state = 'exit'; p.wait = 0; s.events.push({ e: 'land', id: p.id }); } break;
      case 'exit': if (p.wait > GRACE) s.happy -= 0.4 * dt; break;
      case 'taxiIn':
        if (arrived) {
          p.state = 'gate'; p.wait = 0; s.events.push({ e: 'atgate', id: p.id });
          if (s.M.auto) { service(s, p.id, 'bags'); service(s, p.id, 'fuel'); }
        }
        break;
      case 'gate':
        p.pax = Math.min(1, p.pax + dt / PAX);
        for (const k of ['bags', 'fuel']) {
          const v = p[k];
          if (v.st === 'drive') { v.p += dt / DRIVE; if (v.p >= 1) { v.st = 'work'; v.p = 0; } }
          else if (v.st === 'work') { v.p += dt / WORK; if (v.p >= 1) { v.st = 'done'; v.p = 1; s.events.push({ e: 'serviced', id: p.id, kind: k }); } }
        }
        if (p.wait > 12 && (p.bags.st === 'none' || p.fuel.st === 'none')) s.happy -= 0.3 * dt;
        if (p.pax >= 1 && p.bags.st === 'done' && p.fuel.st === 'done') { p.state = 'ready'; p.wait = 0; s.events.push({ e: 'ready', id: p.id }); }
        break;
      case 'ready': if (p.wait > GRACE) s.happy -= 0.4 * dt; break;
      case 'taxiOut': if (arrived) { p.state = 'hold'; p.wait = 0; } break;
      case 'hold': if (p.q === 0 && p.wait > GRACE && runwayFree(s, p.rw)) s.happy -= 0.4 * dt; break;
      case 'takeoff':
        if (arrived) {
          p.state = 'gone'; s.departed++; const c = p.vip ? VIP_COINS : COINS; s.coins += c; s.happy += 1;
          s.events.push({ e: 'depart', id: p.id, coins: c, vip: p.vip, mine: p.mine });
        }
        break;
      case 'diverted': if (arrived) p.state = 'gone'; break;
    }
  }
  s.happy = Math.max(0, Math.min(100, s.happy));
  s.planes = s.planes.filter(p => alive(p) || s.t - (p.goneAt ??= s.t) < 1);
  if (s.departed >= s.goal) { s.over = 'goal'; s.events.push({ e: 'over', why: 'goal' }); }
  else if (s.left <= 0) { s.over = 'time'; s.events.push({ e: 'over', why: 'time' }); }
}

// ---------- results ----------
export function starsFor(s) {
  if (s.departed < s.goal) return 0;
  return 1 + (s.diverted === 0 ? 1 : 0) + (s.left >= 30 || s.happy >= 80 ? 1 : 0);
}
export const score = s => s.departed * 100 + Math.round(s.happy) * 3 + Math.floor(s.left) * 2 - s.diverted * 50;
export const BONUS = 5; // coins per star at the end of a shift

// ---------- what to do next (the 🧭 pointing hand, and the bot used by tests) ----------
export function hint(s) {
  if (s.over) return null;
  const P = s.planes;
  for (const p of P) if (p.state === 'hold' && p.q === 0 && !moving(p) && runwayFree(s, p.rw)) return { act: 'takeoff', id: p.id };
  const ex = P.find(p => p.state === 'exit'), fg = freeGates(s);
  if (ex && fg.length) return { act: 'gate', id: ex.id, gate: fg[0] };
  for (const p of P) if (p.state === 'ready' && s.L.rw.some((_, i) => queueOn(s, i).length < QUEUE)) return { act: 'push', id: p.id };
  for (const p of P) if (p.state === 'gate') { const k = p.bags.st === 'none' ? 'bags' : p.fuel.st === 'none' ? 'fuel' : null; if (k) return { act: 'service', id: p.id, kind: k }; }
  const sky = skyPlanes(s).filter(p => !moving(p) || p.d > p.len * 0.5).sort((a, b) => a.pat - b.pat || a.id - b.id);
  if (sky.length && !s.storm.on && s.L.rw.some((_, i) => runwayFree(s, i) && exitFree(s, i))) return { act: 'land', id: sky[0].id };
  return null;
}
export function bot(s) {
  const h = hint(s); if (!h) return null;
  const r = h.act === 'takeoff' ? clearTakeoff(s, h.id) : h.act === 'gate' ? toGate(s, h.id, h.gate) : h.act === 'push' ? pushBack(s, h.id)
    : h.act === 'service' ? service(s, h.id, h.kind) : clearLand(s, h.id);
  return { ...h, ...r };
}

// ---------- the save (inside the airport save) ----------
export function newTower() { return { stars: {}, best: {}, shifts: 0, badge: false }; }
export function fixTower(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) v = newTower();
  const ok = k => SHIFTS.some(S => String(S.n) === String(k));
  const clean = (o, max) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, n]) => ok(k) && Number.isFinite(+n)).map(([k, n]) => [k, Math.max(0, Math.min(max, Math.round(+n)))]));
  v.stars = clean(v.stars, 3); v.best = clean(v.best, 1e6);
  v.shifts = Number.isFinite(+v.shifts) ? Math.max(0, Math.round(+v.shifts)) : 0;
  v.badge = !!v.badge;
  return v;
}
export const towerStars = v => Math.min(24, Object.values(v?.stars || {}).reduce((a, b) => a + (b || 0), 0));
export const shiftOpen = (n, v) => ALL_OPEN || n === 1 || (v?.stars?.[n - 1] || 0) >= 1;
