// 🛫 Fly! rules (pure, no DOM): routes, how a route is laid out, plane flying physics,
// landing grades and stars. The plane's Hangar parts (via flightSpec) change how it flies.
import { ALL_OPEN } from '../../core/Open.js';
import { FREE_CITIES } from '../../world/Travel.js';

export const H = 540, CEIL = 40, GROUND = 480, PLANE_R = 20;
export const RUNWAY_LEN = 1500, APPROACH = 1300;

export const ROUTES = [
  { id: 'banana', name: 'Banana Island', icon: '🏝️', theme: 'banana', len: 14000, g: 1, wind: 0, amp: 70, hills: 30, obs: ['gull'], needs: 0 },
  { id: 'sunny', name: 'Sunny Isle', icon: '🌴', theme: 'sunny', len: 15000, g: 1, wind: 0, amp: 90, hills: 45, obs: ['balloon', 'gull'], needs: 0 },
  { id: 'lahore', name: 'Lahore', icon: '🕌', theme: 'lahore', len: 16000, g: 1, wind: 0, amp: 80, hills: 10, obs: ['kite', 'pigeon', 'minaret'], needs: 3, city: true },
  { id: 'snow', name: 'Snowy Peak', icon: '🏔️', theme: 'snow', len: 16500, g: 1.1, wind: 45, amp: 60, hills: 0, mountains: true, obs: ['storm', 'gull'], needs: 6 },
  { id: 'jungle', name: 'Jungle Falls', icon: '🦜', theme: 'jungle', len: 17000, g: 1, wind: 0, amp: 110, hills: 70, obs: ['parrot', 'storm', 'balloon'], needs: 9 },
  { id: 'moon', name: 'The Moon', icon: '🌙', theme: 'moon', len: 17000, g: 0.35, wind: 0, amp: 140, hills: 25, obs: ['asteroid'], needs: 12, engine: 'rocket' },
];
export const routeById = id => ROUTES.find(r => r.id === id);
export const FIRST_VISIT_COINS = 25;
const OBS = {
  gull: { r: 18, amp: 30, w: 2.2 }, pigeon: { r: 16, amp: 24, w: 3 }, parrot: { r: 18, amp: 40, w: 2.5 },
  balloon: { r: 26, amp: 50, w: 0.8 }, kite: { r: 22, amp: 46, w: 1.4 }, storm: { r: 40, amp: 16, w: 0.6 },
  asteroid: { r: 24, amp: 60, w: 0.9 },
};
const MODE = {
  little: { speed: 0.78, obs: 0.45, ring: 46, hearts: Infinity },
  explorer: { speed: 1, obs: 1, ring: 36, hearts: 3 },
  pro: { speed: 1.15, obs: 1.45, ring: 30, hearts: 3 },
};
export const modeOf = m => MODE[m] || MODE.explorer;

export function rng(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- laying out a route ----------
export function buildRoute(id, mode = 'explorer', seed = 1) {
  const R = routeById(id) || ROUTES[0], M = modeOf(mode), rand = rng(seed * 7919 + id.length);
  const end = R.len, rx0 = end - RUNWAY_LEN, flatFrom = rx0 - APPROACH;
  // ground: a point every 200 px (gentle hills, or big mountains on Snowy Peak), flat near the runway
  const step = 200, ground = [];
  const ph = rand() * 10;
  for (let x = 0; x <= end + step; x += step) {
    let y = GROUND - R.hills * (0.5 + 0.5 * Math.sin(x / 900 + ph)) - R.hills * 0.4 * Math.sin(x / 340 + ph * 2);
    if (R.mountains) { const k = Math.sin(x / 1300 + ph); y = GROUND - Math.max(0, k) ** 2 * 240 - 20; }
    if (x > flatFrom - 600) y += (GROUND - y) * clamp((x - (flatFrom - 600)) / 600, 0, 1);
    if (x < 700) y = GROUND;
    ground.push(Math.round(Math.min(GROUND, y)));
  }
  const groundAt = x => { const i = clamp(Math.floor(x / step), 0, ground.length - 2), k = clamp(x / step - i, 0, 1); return ground[i] + (ground[i + 1] - ground[i]) * k; };
  // the easy path: a gentle wave the plane can follow (slope ≤ 0.4), always clear of the ground
  const lam = Math.max(1200, (2 * Math.PI * R.amp) / 0.4), mid = 250, p2 = rand() * 6;
  const pathRaw = x => mid + R.amp * Math.sin((2 * Math.PI * x) / lam + p2);
  const pathAt = x => {
    let y = pathRaw(x);
    // stay above hills/mountains (look a little ahead and behind, so the path climbs early)
    let lowest = Infinity; for (let dx = -350; dx <= 350; dx += 50) lowest = Math.min(lowest, groundAt(x + dx));
    y = Math.min(y, lowest - 95);
    if (x > flatFrom) y += (GROUND - 30 - y) * clamp((x - flatFrom) / APPROACH, 0, 1) ** 1.5;
    return clamp(y, CEIL + 60, GROUND - 30);
  };
  const rings = [], bananas = [], stars = [], obstacles = [];
  let n = 0;
  for (let x = 900; x < flatFrom - 200; x += 430) {
    const gold = Math.floor(n / 4) % 3 === 2;
    rings.push({ x, y: Math.round(pathAt(x)), r: M.ring, gold, got: false }); n++;
    for (let k = 1; k <= 2; k++) { const bx = x + k * 143; bananas.push({ x: bx, y: Math.round(pathAt(bx) + (k === 1 ? -26 : 26)), got: false }); }
  }
  // 3 star coins off the easy path (up high or down low)
  for (let i = 0; i < 3; i++) {
    const x = Math.round(flatFrom * (0.25 + i * 0.25) + 215), p = pathAt(x);
    const y = p - 150 > CEIL + 30 ? p - 150 : Math.min(groundAt(x) - 60, p + 140);
    stars.push({ x, y: Math.round(y), got: false });
  }
  // obstacles: never on the path, never on the approach
  const count = Math.round((R.len / 1100) * M.obs);
  for (let i = 0, tries = 0; i < count && tries < 400; tries++) {
    const type = R.obs[Math.floor(rand() * R.obs.length)], x = Math.round(1300 + rand() * (flatFrom - 1700));
    if (type === 'minaret') {
      const top = Math.round(Math.max(pathAt(x) + 100, groundAt(x) - 230));
      if (groundAt(x) - top < 70) continue;
      obstacles.push({ type, x, y: top, w: 34, h: groundAt(x) - top, rect: true }); i++; continue;
    }
    const o = OBS[type], p = pathAt(x), side = rand() < 0.5 ? -1 : 1;
    let y = p + side * (o.r + o.amp + 85 + rand() * 50);
    if (y < CEIL + o.r + 10 || y > groundAt(x) - o.r - o.amp - 10) y = p - side * (o.r + o.amp + 85 + rand() * 50);
    if (y < CEIL + o.r + 10 || y > groundAt(x) - o.r - o.amp - 10) continue;
    if (obstacles.some(q => Math.abs(q.x - x) < 160)) continue;
    obstacles.push({ type, x, y0: Math.round(y), y: Math.round(y), r: o.r, amp: o.amp, w: o.w, ph: rand() * 6 }); i++;
  }
  return { id: R.id, R, mode, seed, end, runway: { x0: rx0, x1: end }, flatFrom, ground, step, groundAt, pathAt, rings, bananas, stars, obstacles };
}
export function obstacleY(o, t) { return o.rect ? o.y : o.y0 + o.amp * Math.sin(t * o.w + o.ph); }

// ---------- flying ----------
export function makeFlight(spec, route, mode = 'explorer') {
  const M = modeOf(mode);
  return { spec, route, mode, M, x: 160, y: GROUND - 16, ang: 0, spd: 120, vy: 0, t: 0, state: 'takeoff',
    hearts: M.hearts, lost: 0, hurt: 0, boost: 1, boosting: false, rings: 0, chain: 0, bestChain: 0, bananas: 0, stars: 0,
    landing: 0, goArounds: 0, events: [] };
}
const UP = -0.55, DOWN = 0.34, LITTLE_DOWN = 0.12;
// input: { up, boost }
export function stepFlight(f, input, dt) {
  if (f.state === 'landed' || f.state === 'crashed') return f;
  const S = f.spec, R = f.route, rt = R.R, little = f.mode === 'little';
  f.t += dt; f.hurt = Math.max(0, f.hurt - dt);
  const over = f.x > R.runway.x0 - 250;
  // pitch
  let target = input.up ? UP : (little && over ? LITTLE_DOWN : DOWN);
  if (f.state === 'takeoff') target = f.spd > 200 * f.M.speed ? (input.up || little ? UP * 0.7 : 0) : 0;
  if (f.state === 'rolling') target = 0;
  const d = target - f.ang, turn = S.turn * (f.hurt > 0.9 ? 0.4 : 1);
  f.ang += clamp(d, -turn * dt, turn * dt);
  if (f.hurt > 0.9) f.ang += Math.sin(f.t * 40) * 0.02;
  // speed + boost
  f.boosting = !!input.boost && f.boost > 0.02 && f.state === 'flying';
  if (f.boosting) f.boost = Math.max(0, f.boost - dt / S.boostTime); else f.boost = Math.min(1, f.boost + dt * 0.1);
  const top = (f.state === 'rolling' ? 0 : S.topSpeed * f.M.speed * 0.8) * (f.boosting ? 1.55 : 1);
  f.spd += (top - f.spd) * Math.min(1, (f.state === 'rolling' ? 1.4 : 1.2) * dt);
  // move
  const sag = 26 * rt.g * (1 - S.glide * 0.6);
  let vy = f.state === 'takeoff' && f.ang > -0.05 ? 0 : Math.sin(f.ang) * (f.ang < 0 ? S.climb * 0.5 + f.spd * 0.6 : S.climb * 0.85) + (f.state === 'flying' ? sag : 0);
  if (rt.wind && f.state === 'flying') vy += rt.wind * Math.sin(f.x / 650) * Math.sin(f.t * 0.7);
  f.vy = vy;
  f.x += Math.max(f.state === 'rolling' ? 0 : 120, Math.cos(f.ang) * f.spd) * dt;
  f.y += vy * dt;
  if (f.y < CEIL) { f.y = CEIL; f.ang = Math.max(f.ang, 0); }
  const gy = R.groundAt(f.x) - 16;
  if (f.state === 'takeoff') { if (f.y < gy - 30) f.state = 'flying'; f.y = Math.min(f.y, gy); }
  else if (f.state === 'flying' && f.y >= gy) {
    if (f.x >= R.runway.x0 && f.x <= R.runway.x1 - 150) {
      f.landing = landingGrade(vy, f.x, R.runway); f.state = 'rolling'; f.y = gy; f.ang = 0;
      f.events.push({ e: 'land', grade: f.landing });
    } else { f.y = gy - 2; f.ang = -0.35; f.spd *= 0.7; hurt(f, 'ground'); }
  }
  if (f.state === 'rolling') { f.y = R.groundAt(f.x) - 16; if (f.spd < 8 || f.x > R.runway.x1 - 40) { f.state = 'landed'; f.events.push({ e: 'stop' }); } }
  // missed the runway: go around
  if (f.state === 'flying' && f.x > R.runway.x1 - 150) { f.x = R.runway.x0 - APPROACH; f.y = 220; f.ang = 0; f.goArounds++; f.events.push({ e: 'goaround' }); }
  if (f.state !== 'flying') return f;
  // things to catch
  for (const r of R.rings) if (!r.got && Math.abs(r.x - f.x) < 14 && Math.abs(r.y - f.y) < r.r) {
    r.got = true; f.rings++; f.chain = r.gold ? f.chain + 1 : 0; f.bestChain = Math.max(f.bestChain, f.chain);
    f.events.push({ e: 'ring', gold: r.gold, chain: f.chain, x: r.x, y: r.y });
  } else if (!r.got && f.x - r.x > 14 && !r.missed) { r.missed = true; if (r.gold) f.chain = 0; }
  for (const b of R.bananas) if (!b.got && Math.hypot(b.x - f.x, b.y - f.y) < PLANE_R + 16) { b.got = true; f.bananas++; f.events.push({ e: 'banana', x: b.x, y: b.y }); }
  for (const s of R.stars) if (!s.got && Math.hypot(s.x - f.x, s.y - f.y) < PLANE_R + 22) { s.got = true; f.stars++; f.events.push({ e: 'star', x: s.x, y: s.y }); }
  if (f.hurt <= 0) for (const o of R.obstacles) {
    if (Math.abs(o.x - f.x) > 80) continue;
    const hit = o.rect ? (f.x > o.x - o.w / 2 - PLANE_R && f.x < o.x + o.w / 2 + PLANE_R && f.y > o.y - PLANE_R) : Math.hypot(o.x - f.x, obstacleY(o, f.t) - f.y) < o.r + PLANE_R - 4;
    if (hit) { hurt(f, o.type); if (o.rect) f.y = Math.min(f.y, o.y - PLANE_R - 2), f.ang = -0.4; break; }
  }
  return f;
}
function hurt(f, why) {
  if (f.hurt > 0) return;
  f.hurt = 1.3; f.spd *= 0.6; f.lost++;
  if (f.hearts !== Infinity) f.hearts--;
  f.events.push({ e: 'bump', why });
  if (f.hearts <= 0) { f.state = 'crashed'; f.events.push({ e: 'out' }); }
}
// touch-down: gentle and early on the runway is best
export function landingGrade(vy, x, runway) {
  let g = vy < 60 ? 3 : vy < 125 ? 2 : 1;
  if (x > runway.x0 + (runway.x1 - runway.x0) * 0.55) g = Math.max(1, g - 1);
  return g;
}
export const LANDING_WORDS = ['', 'Phew! Landed!', 'Bumpy landing!', 'Butter landing!'];
export function routeStars(f) {
  if (f.state !== 'landed') return 0;
  const total = f.route.rings.length;
  return 1 + (total && f.rings / total >= 0.8 ? 1 : 0) + (f.landing >= 2 && f.lost === 0 ? 1 : 0);
}

// ---------- the save (inside the airport save) ----------
export function newFly() { return { stars: {}, best: {}, postcards: [] }; }
export function fixFly(v) {
  if (!v || typeof v !== 'object') v = newFly();
  const ok = id => !!routeById(id);
  const clean = (o, max) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, n]) => ok(k) && Number.isFinite(+n)).map(([k, n]) => [k, Math.max(0, Math.min(max, Math.round(+n)))]));
  v.stars = clean(v.stars, 3); v.best = clean(v.best, 1e6);
  v.postcards = [...new Set((Array.isArray(v.postcards) ? v.postcards : []).filter(ok))];
  return v;
}
export const totalStars = v => Object.values(v?.stars || {}).reduce((a, b) => a + b, 0);
// is a route open? { ok, why: 'stars' | 'engine', need }
export function isOpen(id, v, plane) {
  const R = routeById(id); if (!R) return { ok: false, why: 'none' };
  if (ALL_OPEN) return { ok: true };
  if (totalStars(v) < R.needs && !(FREE_CITIES && R.city)) return { ok: false, why: 'stars', need: R.needs };
  if (R.engine && plane?.engine !== R.engine) return { ok: false, why: 'engine' };
  return { ok: true };
}
// a score for leaderboards: rings, bananas, stars, landing, minus bumps
export const score = f => f.rings * 10 + f.bananas * 2 + f.stars * 25 + f.landing * 30 + f.bestChain * 5 - f.lost * 15;

// ---------- autopilot (for tests and the demo) ----------
export function autopilot(f) {
  const R = f.route;
  let ty;
  if (f.x > R.runway.x0 - 400) ty = R.groundAt(f.x) - 16 - Math.max(0, R.runway.x0 + 200 - f.x) * 0.12 + 6;
  else ty = R.pathAt(f.x + f.spd * 0.3);
  // look ahead for obstacles near the target line
  return { up: f.y > ty + (f.x > R.runway.x0 - 400 ? 2 : 6), boost: false };
}
