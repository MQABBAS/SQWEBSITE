// 🏙️ The city kit, second edition: builds a big rectangular city (Lahore first) from the
// hand-made layout plus a seed: a river edge, a road grid the traffic drives on, an old walled
// city with gates, dense haveli lanes, bazaar stalls, park trees and street lamps.
// Same seed → same city, everywhere. Pure JS: no canvas, runs in Node (and later on a server).
// It returns the same shape as buildTown(), plus roads, walls, gates, stalls and a road grid.
import { makeRng, hashString } from '../../sim/Rng.js';
import { reachable } from '../../sim/Path.js';
import { footprint, doorOf } from './Town.js';

const HAVELI_COLS = ['#E9C9A0', '#E3B98F', '#F0D9B5', '#D9A982', '#EBCBA8', '#F4E3C3', '#E6BFA0'];
const TRIM_COLS = ['#5BC0FF', '#3FAE5A', '#E25C5C', '#FFD84D', '#7FE3D3', '#FF8FB1', '#2B5FAF'];
const BUNGALOW_COLS = ['#FFF4D6', '#F6E2C0', '#E9F3FF', '#F2E6FF', '#E8FFE3'];
const GOODS = ['cloth', 'bangles', 'shoes', 'fruit', 'spices', 'toys', 'lamps', 'books'];
const VILLA_COLS = ['#FFFFFF', '#F4F1EA', '#EDE6DA', '#F2F6FA', '#FFF6E8'];
const TOWER_COLS = ['#9CC9E8', '#A9D8D8', '#B9C7E8', '#8FB8D8'];
const AWNINGS = ['#E25C5C', '#3FAE5A', '#FFD84D', '#5BC0FF', '#FF8FB1', '#FF8A3D', '#B79CFF'];

const hit = (a, b, m = 0) => a.x - m < b.x + b.w && a.x + a.w + m > b.x && a.y - m < b.y + b.h && a.y + a.h + m > b.y;
const inside = (x, y, r, pad = 0) => x >= r.x + pad && x <= r.x + r.w - pad && y >= r.y + pad && y <= r.y + r.h - pad;

// the river bank wobbles a little
export const riverEdge = (T, x) => T.river ? T.river.y + Math.sin(x * 0.004) * 18 + Math.sin(x * 0.011 + 1) * 8 : -1;
export const inWater = (T, x, y) => !!T.river && y < riverEdge(T, x);

// a road piece as a box
export const roadBox = r => r.y1 === r.y2
  ? { x: Math.min(r.x1, r.x2) - r.w / 2, y: r.y1 - r.w / 2, w: Math.abs(r.x2 - r.x1) + r.w, h: r.w }
  : { x: r.x1 - r.w / 2, y: Math.min(r.y1, r.y2) - r.w / 2, w: r.w, h: Math.abs(r.y2 - r.y1) + r.w };
export const onCityRoad = (town, x, y) => town.roadBoxes.some(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);

// the wall round the old city, as boxes, leaving a gap at every gate
export function wallBoxes(V) {
  const out = [], gates = [];
  const side = (s, x0, y0, len, horiz) => {
    const gs = V.gates.filter(g => g.side === s).sort((a, b) => a.at - b.at);
    let from = horiz ? x0 : y0;
    const end = from + len;
    for (const g of gs) {
      const a = g.at - g.w / 2, b = g.at + g.w / 2;
      if (a > from) out.push(horiz ? { x: from, y: y0, w: a - from, h: V.t } : { x: x0, y: from, w: V.t, h: a - from });
      gates.push({ ...g, x: horiz ? g.at : x0 + V.t / 2, y: horiz ? y0 + V.t / 2 : g.at, horiz });
      from = b;
    }
    if (end > from) out.push(horiz ? { x: from, y: y0, w: end - from, h: V.t } : { x: x0, y: from, w: V.t, h: end - from });
  };
  side('n', V.x, V.y, V.w, true);
  side('s', V.x, V.y + V.h - V.t, V.w, true);
  side('w', V.x, V.y, V.h, false);
  side('e', V.x + V.w - V.t, V.y, V.h, false);
  return { boxes: out, gates };
}

// a point along a closed loop of corners, `s` px from the start, pushed sideways for the lane
export function loopPoint(loop, s, lane = 0) {
  let total = 0;
  const segs = loop.map((a, i) => { const b = loop[(i + 1) % loop.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); total += L; return { a, b, L }; });
  s = ((s % total) + total) % total;
  for (const g of segs) {
    if (s <= g.L) {
      const k = s / g.L, dx = (g.b[0] - g.a[0]) / g.L, dy = (g.b[1] - g.a[1]) / g.L, off = lane ? -16 : 16;
      return { x: g.a[0] + dx * s + -dy * off, y: g.a[1] + dy * s + dx * off, dir: Math.atan2(dy, dx), total, k };
    }
    s -= g.L;
  }
  return { x: loop[0][0], y: loop[0][1], dir: 0, total };
}

// the canal beside Canal Road, in pieces between the roads that cross it (the roads are bridges)
export function canalPieces(T, roadBoxes) {
  const K = T.canal; if (!K) return [];
  const cuts = roadBoxes.filter(b => b.w > b.h && b.x <= K.x + K.w && b.x + b.w >= K.x).map(b => [b.y - 14, b.y + b.h + 14]).sort((a, b) => a[0] - b[0]);
  const out = []; let y = K.y1;
  for (const [a, b] of cuts) { if (b < K.y1 || a > K.y2) continue; if (a > y) out.push({ x: K.x, y, w: K.w, h: a - y }); y = Math.max(y, b); }
  if (K.y2 > y) out.push({ x: K.x, y, w: K.w, h: K.y2 - y });
  return out;
}

export function buildCity(T) {
  const rng = makeRng(hashString(T.seed));
  const cols = Math.ceil(T.W / T.cell), rows = Math.ceil(T.H / T.cell);
  const places = T.places.map(p => ({ ...p, box: footprint(p), door: doorOf(p) }));
  const roadBoxes = T.roads.map(roadBox);
  const V = T.walled, wall = V ? wallBoxes(V) : { boxes: [], gates: [] };
  const E = T.enclave, fence = E ? wallBoxes(E) : { boxes: [], gates: [] };   // 🌴 Jasmine Hills' smart white wall
  const lake = T.jlake || null;

  // spaces to keep clear
  const keep = [];
  for (const p of places) {
    // a wide, clear path to every door (stations, the police and the town hall get the widest)
    const big = ['hq', 'metro', 'stand', 'room', 'game'].includes(p.kind);
    keep.push({ ...p.box, m: big ? 70 : 40 }); keep.push({ x: p.cx - (big ? 120 : 80), y: p.by, w: big ? 240 : 160, h: big ? 200 : 130, m: 0 });
  }
  for (const b of roadBoxes) keep.push({ ...b, m: 26 });
  for (const b of wall.boxes) keep.push({ ...b, m: 34 });
  for (const b of fence.boxes) keep.push({ ...b, m: 30 });
  for (const g of fence.gates) keep.push(g.horiz ? { x: g.x - g.w / 2 - 10, y: g.y - 130, w: g.w + 20, h: 260, m: 0 } : { x: g.x - 130, y: g.y - g.w / 2 - 10, w: 260, h: g.w + 20, m: 0 });
  if (lake) keep.push({ ...lake, m: 40 });
  for (const g of wall.gates) keep.push(g.horiz ? { x: g.x - g.w / 2 - 10, y: g.y - 130, w: g.w + 20, h: 260, m: 0 } : { x: g.x - 130, y: g.y - g.w / 2 - 10, w: 260, h: g.w + 20, m: 0 });
  for (const s of Object.values(T.spots)) keep.push({ x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2, m: 0 });
  // L1.5: the gardens, the zoo and the canal stay clear of filler buildings
  const canalBoxes = canalPieces(T, roadBoxes);
  for (const b of canalBoxes) keep.push({ ...b, m: 30 });
  if (T.shalimar) keep.push({ ...T.shalimar, m: 20 });
  if (T.zoo) keep.push({ ...T.zoo, m: 20 });
  const blockedArea = (box, m) => keep.some(k => hit(box, k, k.m + m)) || [box.x, box.x + box.w].some(x => inWater(T, x, box.y - 30));

  // 🏠 houses: havelis packed into the old city (narrow lanes between), bungalows south of Mall Road
  const houses = [];
  const addHouses = (area, n, { wmin, wmax, hmin, hmax, gap, kind, cols: palette, grid: lattice }) => {
    // grid: try neat plots row by row (posh streets), else random spots
    const plots = [];
    if (lattice) for (let by = area.y + hmax + 10; by <= area.y + area.h; by += lattice[1]) for (let cx = area.x + wmax / 2 + 10; cx <= area.x + area.w - wmax / 2; cx += lattice[0]) plots.push([cx, by]);
    for (let tries = 0, got = 0; tries < (lattice ? plots.length : n * 60) && got < n; tries++) {
      const w = rng.int(wmin, wmax), h = rng.int(hmin, hmax);
      const cx = lattice ? plots[tries][0] + rng.int(-8, 8) : Math.round(rng.range(area.x + w / 2, area.x + area.w - w / 2)), by = lattice ? plots[tries][1] + rng.int(-6, 6) : Math.round(rng.range(area.y + h, area.y + area.h));
      const box = { x: cx - w / 2, y: by - h, w, h };
      const tight = kind === 'haveli' ? 14 : lattice ? 26 : 0;   // packed old city, neat posh plots
      if (tight ? keep.some(k => hit(box, k, k.m ? Math.min(k.m, tight) : 0)) : blockedArea(box, 10)) continue;
      if (houses.some(o => hit(box, o.box, gap)) || places.some(p => hit(box, p.box, 40))) continue;
      if (keep.some(k => hit({ x: cx - 30, y: by, w: 60, h: 60 }, k, 0) && k.m)) continue;   // the front step stays clear
      houses.push({ id: 'h' + houses.length, kind, cx, by, w, h, box, door: doorOf({ cx, by }), wall: rng.pick(palette), roof: rng.pick(TRIM_COLS), trim: rng.pick(TRIM_COLS), win: rng.int(1, 3), floors: kind === 'haveli' ? rng.int(2, 3) : 1, balcony: rng.chance(0.6) });
      got++;
    }
  };
  // the old city is packed: rows of havelis with narrow lanes (about one person wide) between
  if (V) {
    for (let by = V.y + V.t + 140; by < V.y + V.h - V.t - 20; by += rng.int(176, 188)) {
      for (let x = V.x + V.t + 24; x < V.x + V.w - V.t - 110;) {
        const w = rng.int(104, 140), h = rng.int(96, 120), cx = x + w / 2, b = by + rng.int(-6, 6);
        const box = { x: cx - w / 2, y: b - h, w, h };
        x += w + rng.int(42, 56);
        if (keep.some(k => hit(box, k, k.m ? Math.min(k.m, 14) : 0)) || houses.some(o => hit(box, o.box, 30)) || places.some(p => hit(box, p.box, 24))) continue;
        if (keep.some(k => k.m && hit({ x: cx - 30, y: b, w: 60, h: 50 }, k, 0))) continue;
        houses.push({ id: 'h' + houses.length, kind: 'haveli', cx, by: b, w, h, box, door: doorOf({ cx, by: b }), wall: rng.pick(HAVELI_COLS), roof: rng.pick(TRIM_COLS), trim: rng.pick(TRIM_COLS), win: rng.int(1, 3), floors: rng.int(2, 3), balcony: rng.chance(0.6) });
      }
    }
  }
  // …then smaller ones squeezed into the gaps
  if (V) addHouses({ x: V.x + V.t + 16, y: V.y + V.t + 16, w: V.w - V.t * 2 - 32, h: V.h - V.t * 2 - 70 }, 14, { wmin: 84, wmax: 110, hmin: 80, hmax: 100, gap: 34, kind: 'haveli', cols: HAVELI_COLS });
  addHouses({ x: 440, y: 2040, w: 3340, h: 520 }, 22, { wmin: 130, wmax: 170, hmin: 80, hmax: 100, gap: 80, kind: 'bungalow', cols: BUNGALOW_COLS });
  addHouses({ x: 2740, y: 300, w: 1120, h: 440 }, 6, { wmin: 120, wmax: 160, hmin: 90, hmax: 110, gap: 70, kind: 'haveli', cols: HAVELI_COLS });
  // the east (L1.5) with its own random stream, so the older parts of the city stay as they were
  const east = makeRng(hashString(T.seed + ':east'));
  { const save = rng.int; rng.int = east.int; const sr = rng.range, sp = rng.pick; rng.range = east.range; rng.pick = east.pick;
    addHouses({ x: 4000, y: 300, w: 1500, h: 440 }, 8, { wmin: 120, wmax: 160, hmin: 90, hmax: 110, gap: 70, kind: 'haveli', cols: HAVELI_COLS });
    addHouses({ x: 4620, y: 2040, w: 860, h: 280 }, 4, { wmin: 130, wmax: 170, hmin: 80, hmax: 100, gap: 80, kind: 'bungalow', cols: BUNGALOW_COLS });
    addHouses({ x: 3960, y: 2680, w: 1500, h: 330 }, 7, { wmin: 130, wmax: 170, hmin: 80, hmax: 100, gap: 80, kind: 'bungalow', cols: BUNGALOW_COLS });
    rng.int = save; rng.range = sr; rng.pick = sp; }
  // 🌴 Jasmine Hills: big villas with lawns, and a row of tall glass towers (its own random stream)
  if (E) { const posh = makeRng(hashString(T.seed + ':posh'));
    const save = rng.int, sr = rng.range, sp = rng.pick; rng.int = posh.int; rng.range = posh.range; rng.pick = posh.pick;
    for (const [cx, by, w, h, kind] of T.plots || []) {
      const box = { x: cx - w / 2, y: by - h, w, h };
      if (keep.some(k => hit(box, k, k.m ? Math.min(k.m, 20) : 0)) || houses.some(o => hit(box, o.box, 10)) || places.some(p => hit(box, p.box, 20))) continue;
      houses.push({ id: 'h' + houses.length, kind, cx, by, w, h, box, door: doorOf({ cx, by }), wall: rng.pick(kind === 'tower' ? TOWER_COLS : VILLA_COLS), roof: rng.pick(['#2E2A33', '#5A5A66', '#8A6A4A', '#3B5A7A']), trim: rng.pick(['#C9A227', '#2E2A33', '#3FAE5A', '#2B5FAF']), win: rng.int(1, 3), floors: kind === 'tower' ? rng.int(8, 12) : 2, balcony: rng.chance(0.6), pool: kind === 'villa' && rng.chance(0.5) });
    }
    rng.int = save; rng.range = sr; rng.pick = sp; }
  for (const h of houses) keep.push({ ...h.box, m: 24 }, { x: h.cx - 34, y: h.by, w: 68, h: 56, m: 0 });

  // 🛍️ bazaar stalls in rows along the lanes, and a few in the old city
  const stalls = [];
  const addStall = (cx, by, w = 92, h = 46) => {
    const box = { x: cx - w / 2, y: by - h, w, h };
    if (keep.some(k => hit(box, k, k.m ? 12 : 0)) || stalls.some(s => hit(box, s.box, 18))) return;
    stalls.push({ cx, by, w, h, box, goods: rng.pick(GOODS), awning: rng.pick(AWNINGS) });
  };
  if (T.bazaar) { const B = T.bazaar; for (let y = B.y + 130; y < B.y + B.h - 10; y += 120) for (let x = B.x + 80; x < B.x + B.w - 50; x += 112) addStall(x + rng.int(-6, 6), y); }
  if (V) for (let i = 0; i < 10; i++) addStall(Math.round(rng.range(V.x + 120, V.x + V.w - 120)), Math.round(rng.range(V.y + 140, V.y + V.h - 80)));
  for (const s of stalls) keep.push({ ...s.box, m: 14 });

  // 🌳 trees: lots in the park, rows of palms on Mall Road, some by the river and in the south
  const trees = [];
  const addTree = (x, y, kind, size) => {
    const box = { x: x - 14, y: y - 10, w: 28, h: 14 };
    if (inWater(T, x, y - 40) || keep.some(k => hit(box, k, k.m ? Math.min(k.m, 20) : 0))) return false;
    if (trees.some(t => Math.hypot(t.x - x, t.y - y) < 64)) return false;
    trees.push({ x, y, kind, size, box }); return true;
  };
  if (T.park) { const K = T.park; for (let i = 0, n = 0; i < 1400 && n < 70; i++) if (addTree(Math.round(rng.range(K.x + 30, K.x + K.w - 30)), Math.round(rng.range(K.y + 40, K.y + K.h - 20)), rng.pick(['round', 'round', 'neem', 'palm']), rng.range(0.9, 1.3))) n++; }
  for (let x = 460; x < 3800; x += 170) { addTree(x, 1890, 'palm', 1); addTree(x + 85, 2050, 'palm', 1); }
  for (let x = 380; x < 3900; x += 210) addTree(x + rng.int(-30, 30), Math.round(riverEdge(T, x) + 70 + rng.int(0, 40)), rng.pick(['neem', 'round']), rng.range(0.9, 1.2));
  for (let i = 0, n = 0; i < 900 && n < 40; i++) if (addTree(Math.round(rng.range(420, 3800)), Math.round(rng.range(2060, 2560)), rng.pick(['round', 'neem', 'palm']), rng.range(0.85, 1.15))) n++;
  // 🌲 Shalimar: rows of tall cypress trees along the paths, fruit trees on the terraces; trees in the zoo
  if (T.shalimar) { const G = T.shalimar;
    for (let x = G.x + 70; x < G.x + G.w - 40; x += 120) for (const y of [G.y + 120, G.y + G.h - 60]) addTree(x, y, 'cypress', 1);
    for (let y = G.y + 220; y < G.y + G.h - 120; y += 130) for (const x of [G.x + 60, G.x + G.w - 60]) addTree(x, y, 'cypress', 1);
    for (let i = 0, n = 0; i < 400 && n < 16; i++) { const x = Math.round(east.range(G.x + 90, G.x + G.w - 90)), y = Math.round(east.range(G.y + 160, G.y + G.h - 100)); if (Math.abs(x - G.gate) < 140) continue; if (addTree(x, y, east.pick(['round', 'neem']), east.range(0.8, 1.05))) n++; } }
  if (T.zoo) { const Z = T.zoo; for (let i = 0, n = 0; i < 300 && n < 9; i++) if (addTree(Math.round(east.range(Z.x + 30, Z.x + Z.w - 30)), Math.round(east.range(Z.y + 30, Z.y + 200)), east.pick(['palm', 'round']), east.range(0.9, 1.2))) n++; }
  for (let x = 3980; x < 5420; x += 170) { addTree(x, 1890, 'palm', 1); addTree(x + 85, 2050, 'palm', 1); }
  if (E) {
    for (let y = E.y + 60; y < E.y + E.h - 40; y += 140) { addTree(6450, y, 'palm', 1.1); addTree(6612, y, 'palm', 1.1); }   // palms down the boulevard
    for (let x = E.x + 80; x < E.x + E.w - 60; x += 150) { addTree(x, 1890, 'palm', 1.05); addTree(x + 75, 2052, 'palm', 1.05); }
    if (lake) for (let a = 0; a < Math.PI * 2; a += 0.5) addTree(Math.round(lake.x + lake.w / 2 + Math.cos(a) * (lake.w / 2 + 50)), Math.round(lake.y + lake.h / 2 + Math.sin(a) * (lake.h / 2 + 50)), 'round', 0.95);
    const pr = makeRng(hashString(T.seed + ':poshtrees'));
    for (let i = 0, n = 0; i < 600 && n < 26; i++) if (addTree(Math.round(pr.range(E.x + 60, E.x + E.w - 60)), Math.round(pr.range(E.y + 60, E.y + E.h - 40)), pr.pick(['round', 'cypress', 'palm']), pr.range(0.85, 1.1))) n++;
  }
  if (V) for (let i = 0, n = 0; i < 300 && n < 6; i++) if (addTree(Math.round(rng.range(V.x + 80, V.x + V.w - 80)), Math.round(rng.range(V.y + 80, V.y + V.h - 60)), 'neem', 1.1)) n++;

  // 🌼 marigolds and roses in the park, little weeds elsewhere
  const flowers = [];
  if (T.park) { const K = T.park; for (let i = 0; i < 360; i++) { const x = Math.round(rng.range(K.x + 20, K.x + K.w - 20)), y = Math.round(rng.range(K.y + 20, K.y + K.h - 20)); if (!keep.some(k => k.m && hit({ x, y, w: 1, h: 1 }, k, 0))) flowers.push({ x, y, c: rng.pick(['#FF9F1C', '#FFD84D', '#FF6B6B', '#fff', '#FF8FB1']), k: rng.int(0, 1) }); } }

  if (E) { const fr = makeRng(hashString(T.seed + ':poshflowers')); for (let i = 0; i < 420; i++) { const x = Math.round(fr.range(E.x + 30, E.x + E.w - 30)), y = Math.round(fr.range(E.y + 30, E.y + E.h - 30)); if (!keep.some(k => k.m && hit({ x, y, w: 1, h: 1 }, k, 0))) flowers.push({ x, y, c: fr.pick(['#FF8FB1', '#FFFFFF', '#FFD84D', '#E25C5C', '#B79CFF']), k: fr.int(0, 1) }); } }
  // 💡 street lamps along the big roads (not in junctions or doorways)
  const lamps = [];
  for (const r of T.roads) {
    const horiz = r.y1 === r.y2, len = Math.abs(horiz ? r.x2 - r.x1 : r.y2 - r.y1);
    for (let d = 140; d < len - 100; d += 260) {
      const x = horiz ? Math.min(r.x1, r.x2) + d : r.x1 + r.w / 2 + 16, y = horiz ? r.y1 + r.w / 2 + 16 : Math.min(r.y1, r.y2) + d;
      const box = { x: x - 6, y: y - 6, w: 12, h: 12 };
      if (roadBoxes.some(b => hit(box, b, 4)) || places.some(p => hit(box, p.box, 30)) || houses.some(h => hit(box, h.box, 10)) || stalls.some(s => hit(box, s.box, 10)) || wall.boxes.some(b => hit(box, b, 20)) || fence.boxes.some(b => hit(box, b, 20))) continue;
      if (lamps.some(l => Math.hypot(l.x - x, l.y - y) < 120)) continue;
      lamps.push({ x, y });
    }
  }

  // 🔒 the walk grid (water, walls and solid things blocked) and the road grid (only roads open)
  const blocked = new Uint8Array(cols * rows), roadOpen = new Uint8Array(cols * rows).fill(1);
  const grid = { cols, rows, cell: T.cell, blocked };
  const roadGrid = { cols, rows, cell: T.cell, blocked: roadOpen };
  const cellsOf = (b, pad = 0, fn) => {
    const x0 = Math.floor((b.x + pad) / T.cell), x1 = Math.floor((b.x + b.w - pad - 1) / T.cell);
    const y0 = Math.floor((b.y + pad) / T.cell), y1 = Math.floor((b.y + b.h - pad - 1) / T.cell);
    for (let y = Math.max(0, y0); y <= Math.min(rows - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(cols - 1, x1); x++) fn(y * cols + x);
  };
  const block = (b, pad = 0) => cellsOf(b, pad, i => { blocked[i] = 1; });
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (inWater(T, (x + 0.5) * T.cell, (y + 0.5) * T.cell + 10)) blocked[y * cols + x] = 1;
  for (const b of roadBoxes) cellsOf(b, 12, i => { roadOpen[i] = 0; });
  for (const b of wall.boxes) block(b, 2);
  for (const b of fence.boxes) block(b, 2);
  if (lake) block(lake, 10);
  for (const b of canalBoxes) block(b, 0);
  for (const p of places) if (!p.sign) block(p.box, 4);
  for (const h of houses) block(h.box, 4);
  for (const s of stalls) block(s.box, 4);
  for (const t of trees) block(t.box);

  // ✅ every door and spot reachable from the start; move a tree, stall or house that's in the way
  const home = places.find(p => p.id === (T.home || 'home')).door;
  const targets = [...places.map(p => p.door), ...houses.map(h => h.door), ...Object.values(T.spots), ...(T.rides || [])];
  const solid = () => [...trees.map(o => ['t', o]), ...stalls.map(o => ['s', o]), ...houses.map(o => ['h', o])];
  const reopen = b => cellsOf(b, 0, i => {
    const x = (i % cols + 0.5) * T.cell, y = (Math.floor(i / cols) + 0.5) * T.cell, pt = { x: x - 1, y: y - 1, w: 2, h: 2 };
    if (inWater(T, x, y + 10) || wall.boxes.some(w => hit(pt, w, -2)) || fence.boxes.some(w => hit(pt, w, -2)) || (lake && hit(pt, lake, -10)) || places.some(p => !p.sign && hit(pt, p.box, -4)) || houses.some(h => hit(pt, h.box, -4)) || stalls.some(s => hit(pt, s.box, -4))) return;
    blocked[i] = 0;
  });
  for (const d of targets) {
    for (let guard = 0; guard < 8 && !reachable(grid, home.x, home.y, d.x, d.y); guard++) {
      let best = null, bd = 1e9;
      for (const [k, o] of solid()) { const dd = Math.hypot((o.x ?? o.cx) - d.x, (o.y ?? o.by) - d.y); if (dd < bd) { bd = dd; best = [k, o]; } }
      if (!best) break;
      const [k, o] = best, list = k === 't' ? trees : k === 's' ? stalls : houses;
      list.splice(list.indexOf(o), 1); reopen(o.box);
    }
  }

  const items = (T.items || []).map(it => ({ ...it, x: it.at.x, y: it.at.y }));
  // 🍌 golden bananas hidden all over the city: in lanes, gardens, behind stalls, by the river
  if (T.goldenBananas) {
    const gr = makeRng(hashString(T.seed + ':gold')), gb = [], n = T.goldenBananas;
    const sx = 10, sy = Math.ceil(n / sx), cw = ((T.goldW || T.W) - 400) / sx, ch = (T.H - 500) / sy;
    for (let k = 0; k < sx * sy && gb.length < n; k++) {
      const cx0 = 200 + (k % sx) * cw, cy0 = 360 + Math.floor(k / sx) * ch;
      for (let tries = 0; tries < 40; tries++) {
        const x = Math.round(gr.range(cx0 + 20, cx0 + cw - 20)), y = Math.round(gr.range(cy0 + 20, cy0 + ch - 20));
        const c = Math.floor(x / T.cell) + Math.floor(y / T.cell) * cols;
        if (blocked[c] || onCityRoad({ roadBoxes }, x, y) || inWater(T, x, y + 20)) continue;
        if (places.some(p => Math.hypot(p.door.x - x, p.door.y - y) < 70) || gb.some(o => Math.hypot(o.x - x, o.y - y) < 120)) continue;
        if (!reachable(grid, home.x, home.y, x, y)) continue;
        gb.push({ id: 'gb' + gb.length, item: 'gbanana', icon: '🍌', x, y, gold: true }); break;
      }
    }
    items.push(...gb);
  }

  // 🧩 chunks (for streaming the ground drawing)
  const ccols = Math.ceil(T.W / T.chunk), crows = Math.ceil(T.H / T.chunk);
  const chunkOf = (x, y) => Math.min(ccols - 1, Math.max(0, Math.floor(x / T.chunk))) + Math.min(crows - 1, Math.max(0, Math.floor(y / T.chunk))) * ccols;
  const chunks = Array.from({ length: ccols * crows }, () => ({ flowers: [] }));
  for (const f of flowers) chunks[chunkOf(f.x, f.y)].flowers.push(f);

  return { T, places, houses, trees, flowers, lamps, items, stalls, canal: canalBoxes, walls: wall.boxes, gates: wall.gates, fences: fence.boxes, fenceGates: fence.gates, lake, roadBoxes, grid, roadGrid, chunks, ccols, crows, chunkOf, placeById: Object.fromEntries(places.map(p => [p.id, p])) };
}
