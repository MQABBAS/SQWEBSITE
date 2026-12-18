// 🌍 The world simulation. Pure JS: numbers and plain objects only, no canvas, no DOM, no audio.
// It runs at a fixed 20 ticks a second. The same file will later run on a friend's device
// (PeerHost) or on our server (ServerHost) so everyone sees the same world.
import { makeRng, hashString } from './Rng.js';
import { findPath, freeAt } from './Path.js';
import { NPC_RULES, hourOf, placeFor } from './NPCs.js';
import { ringPoint } from '../world/gen/Town.js';
import { loopPoint } from '../world/gen/City.js';

export const TICK = 1 / 20;
export const SPEED = { player: 175, npc: 70, ride: 300 };
const R = 11;            // body radius for bumping into things
export const NEAR = { door: 62, npc: 66, item: 90 };

export class SimWorld {
  // town = buildTown(...) output, people = PEOPLE list, diff = saved changes from the seed
  constructor({ town, people = [], clock = 9 * 60, diff = {}, seed } = {}) {
    this.town = town;
    this.tick = 0;
    this.clock = clock;                 // minutes since midnight (1 real minute = 1 game hour)
    this.rng = makeRng(seed ?? hashString(town.T.seed + ':life'));
    this.players = {};
    this.diff = { taken: {}, flags: {}, ...structuredClone(diff) };
    this.events = [];
    this.npcs = people.map((p, i) => {
      // posh neighbours live in their own villas and towers; everyone else round the city
      const own = p.homeKind ? town.houses.filter(h => h.kind === p.homeKind) : null;
      const home = own?.length ? own[i % own.length] : town.houses[i % Math.max(1, town.houses.length)];
      const at = home ? home.door : { x: town.T.plaza.x, y: town.T.plaza.y + 120 };
      return { id: p.id, def: p, home: home?.id || null, x: at.x, y: at.y, path: null, goal: null, inside: false, facing: 1, moving: false, talkTo: null, talkT: 0, waitT: 0 };
    });
    this.cars = (town.T.cars || []).map(c => ({ ...c, stop: 0, ...this.carPoint(c) }));
    this.items = town.items.map(it => ({ ...it, taken: !!this.diff.taken[it.id] }));
    this.golds = this.items.filter(it => it.gold);
    this.active = {};                  // which quests' items are out (set by the quest layer)
    for (const n of this.npcs) this.thinkNpc(n, true);
  }

  addPlayer(id, { x, y, facing = 1 } = {}) {
    const d = this.town.placeById[this.town.T.home || 'home'].door;
    this.players[id] = { id, x: x ?? d.x, y: y ?? d.y + 30, facing, intent: { dx: 0, dy: 0 }, path: null, moving: false, zone: null, ride: null };
    return this.players[id];
  }
  removePlayer(id) { delete this.players[id]; }

  get hour() { return hourOf(this.clock); }

  // ---------- one tick ----------
  step() {
    this.tick++;
    this.clock = (this.clock + TICK) % (24 * 60);       // 1 real second = 1 game minute
    for (const p of Object.values(this.players)) { this.stepPlayer(p); if (this.golds) this.pickGold(p); }
    if (this.tick % 10 === 0) for (const n of this.npcs) this.thinkNpc(n);
    for (const n of this.npcs) this.stepNpc(n);
    for (const c of this.cars) this.stepCar(c);
  }

  move(e, dx, dy) {
    const g = this.town.grid;
    const ok = (x, y) => freeAt(g, x - R, y) && freeAt(g, x + R, y) && freeAt(g, x, y - R * 0.6) && freeAt(g, x, y + R * 0.6);
    let moved = false;
    if (dx && ok(e.x + dx, e.y)) { e.x += dx; moved = true; }
    if (dy && ok(e.x, e.y + dy)) { e.y += dy; moved = true; }
    if (dx) e.facing = dx > 0 ? 1 : -1;
    return moved;
  }

  followPath(e, speed) {
    if (!e.path?.length) { e.path = null; return false; }
    const wp = e.path[0], dx = wp.x - e.x, dy = wp.y - e.y, d = Math.hypot(dx, dy), s = speed * TICK;
    if (d <= s) { e.x = wp.x; e.y = wp.y; e.path.shift(); if (!e.path.length) e.path = null; if (dx) e.facing = dx > 0 ? 1 : -1; return true; }
    const mx = dx / d * s, my = dy / d * s;
    if (!this.move(e, mx, my)) { e.x += mx; e.y += my; }   // the path is known to be clear; slide along it
    return true;
  }

  stepPlayer(p) {
    if (p.ride) return this.stepRide(p);
    const { dx, dy } = p.intent;
    if (dx || dy) {
      const m = Math.min(1, Math.hypot(dx, dy)), k = SPEED.player * TICK * m / (Math.hypot(dx, dy) || 1);
      p.moving = this.move(p, dx * k, dy * k) || m > 0;
      p.path = null;
    } else p.moving = this.followPath(p, SPEED.player);
    // zones: tell the quest layer when you arrive somewhere
    const z = this.zoneAt(p.x, p.y);
    if (z !== p.zone) { p.zone = z; if (z) this.emit({ type: 'zone', id: z, player: p.id }); }
  }

  // 🛺 riding a rickshaw: it follows the roads (no bumping into things), then you hop out
  stepRide(p) {
    const r = p.ride;
    if (r.wait > 0) { r.wait--; p.moving = false; return; }
    let left = SPEED.ride * TICK;
    while (left > 0 && r.path.length) {
      const wp = r.path[0], dx = wp.x - p.x, dy = wp.y - p.y, d = Math.hypot(dx, dy);
      if (d <= left) { p.x = wp.x; p.y = wp.y; r.path.shift(); left -= d; } else { p.x += dx / d * left; p.y += dy / d * left; left = 0; }
      if (Math.abs(dx) > 0.5) p.facing = dx > 0 ? 1 : -1;
      r.dir = Math.atan2(dy, dx);
    }
    p.moving = true;
    if (!r.path.length) this.endRide(p);
  }
  endRide(p) {
    const r = p.ride; if (!r) return;
    p.x = r.to.x; p.y = r.to.y; p.ride = null; p.moving = false; p.path = null; p.intent = { dx: 0, dy: 0 };
    p.zone = this.zoneAt(p.x, p.y);
    this.emit({ type: 'rideEnd', id: r.id, player: p.id });
  }

  zoneAt(x, y) {
    for (const [id, s] of Object.entries(this.town.T.spots)) if (Math.hypot(x - s.x, y - s.y) < s.r) return id;
    for (const p of this.town.places) if (Math.hypot(x - p.door.x, y - p.door.y) < NEAR.door) return p.id;
    return null;
  }

  // ---------- townsfolk ----------
  thinkNpc(n, now = false) {
    if (n.talkTo) return;
    const want = placeFor(n.def, this.hour);
    if (want !== n.goal || now) {
      n.goal = want;
      const target = this.spotFor(n, want);
      if (now) { // at the start of the day, put everyone where they should be
        n.x = target.x; n.y = target.y; n.path = null; n.inside = want === 'home';
        return;
      }
      n.inside = false;
      n.path = findPath(this.town.grid, n.x, n.y, target.x, target.y) || null;
      n.waitT = 0;
    } else if (!n.path && !n.inside && want !== 'home') {
      // pottering about: a few steps now and then
      if ((n.waitT -= 10) <= 0) {
        n.waitT = NPC_RULES.wanderEvery * (0.5 + this.rng.next());
        const base = this.spotFor(n, want), a = this.rng.next() * Math.PI * 2, r = this.rng.range(10, NPC_RULES.wanderR);
        const tx = base.x + Math.cos(a) * r, ty = base.y + Math.sin(a) * r * 0.6;
        if (freeAt(this.town.grid, tx, ty)) n.path = [{ x: tx, y: ty }];
      }
    }
  }

  spotFor(n, where) {
    const T = this.town.T;
    if (where === 'home') { const h = this.town.houses.find(o => o.id === n.home); if (h) return h.door; }
    const s = T.spots[where];
    const base = s ? { x: s.x, y: s.y } : this.town.placeById[where]?.door || { x: T.plaza.x, y: T.plaza.y + 120 };
    // spread people out a little so they don't stand on each other
    const i = this.npcs.indexOf(n), a = i * 2.39996;
    return { x: base.x + Math.cos(a) * 34, y: base.y + 26 + Math.abs(Math.sin(a)) * 20 };
  }

  stepNpc(n) {
    if (n.talkTo) {
      const p = this.players[n.talkTo];
      if (!p || --n.talkT <= 0) { n.talkTo = null; } else { n.facing = p.x > n.x ? 1 : -1; n.moving = false; return; }
    }
    n.moving = this.followPath(n, SPEED.npc);
    if (!n.path && n.goal === 'home' && !n.inside) {
      const h = this.town.houses.find(o => o.id === n.home);
      if (h && Math.hypot(n.x - h.door.x, n.y - h.door.y) < 8) n.inside = true;
    }
  }

  // ---------- traffic: cars go round the ring road (Banana Island) or a loop of city roads.
  // They wait politely for anyone in front. ----------
  carPoint(c, ahead = 0) {
    const T = this.town.T;
    if (c.loop != null) return loopPoint(T.loops[c.loop], c.s + ahead, c.lane);
    return ringPoint(T, c.a + ahead, c.lane);
  }
  stepCar(c) {
    const ahead = this.carPoint(c, c.loop != null ? Math.sign(c.speed) * 60 : Math.sign(c.speed) * 0.07);
    const blockers = [...Object.values(this.players).filter(p => !p.ride), ...this.npcs.filter(n => !n.inside)];
    const wait = blockers.some(b => Math.hypot(b.x - ahead.x, b.y - ahead.y) < 58);
    if (wait) { c.stop++; return; }
    c.stop = 0;
    if (c.loop != null) c.s = (c.s + c.speed * TICK) % 1e7;
    else c.a = (c.a + c.speed * TICK + Math.PI * 2) % (Math.PI * 2);
    const pt = this.carPoint(c);
    c.dir = Math.atan2(pt.y - c.y, pt.x - c.x);
    c.x = pt.x; c.y = pt.y;
  }

  // ---------- what's close enough to use ----------
  nearby(pid) {
    const p = this.players[pid];
    if (!p) return null;
    let best = null;
    const consider = (kind, id, x, y, r, extra) => { const d = Math.hypot(p.x - x, p.y - y); if (d < r && (!best || d < best.d)) best = { kind, id, d, x, y, ...extra }; };
    if (p.ride) return null;
    for (const n of this.npcs) if (!n.inside) consider('npc', n.id, n.x, n.y, NEAR.npc);
    for (const it of this.items) if (!it.taken && !it.gold && this.itemOut(it)) consider('item', it.id, it.x, it.y, NEAR.item);
    for (const pl of this.town.places) consider('door', pl.id, pl.door.x, pl.door.y, NEAR.door);
    return best;
  }
  // 🍌 golden bananas: just walk over one to pick it up
  pickGold(p) {
    if (p.ride) return;
    for (const it of this.golds) if (!it.taken && Math.abs(it.x - p.x) < 44 && Math.abs(it.y - p.y) < 44 && Math.hypot(it.x - p.x, it.y - p.y) < 44) {
      it.taken = true; this.diff.taken[it.id] = true;
      this.emit({ type: 'take', item: it.item, id: it.id, player: p.id, gold: true });
    }
  }
  itemOut(it) { return !it.quest || !!this.active[it.quest]; }

  emit(ev) { this.events.push({ ...ev, tick: this.tick }); }
  drain() { const e = this.events; this.events = []; return e; }

  // a fingerprint of everything that matters (for replay tests and, later, desync checks)
  hash() {
    const r = v => Math.round(v * 10);
    const parts = [this.tick, r(this.clock)];
    for (const p of Object.values(this.players).sort((a, b) => a.id < b.id ? -1 : 1)) parts.push(p.id, r(p.x), r(p.y));
    for (const n of this.npcs) parts.push(n.id, r(n.x), r(n.y), n.inside ? 1 : 0);
    for (const c of this.cars) parts.push(c.loop != null ? r(c.s) : r(c.a * 100));
    for (const it of this.items) parts.push(it.taken ? 1 : 0);
    return hashString(parts.join(','));
  }
}
