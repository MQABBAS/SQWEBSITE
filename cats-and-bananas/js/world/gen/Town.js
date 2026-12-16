// 🏘️ The city kit, first edition: builds a whole walkable town from the hand-made layout plus a
// seed. Same seed → same town, everywhere (so friends see the same streets, and the save only
// keeps what changed). Pure JS: no canvas, runs in Node.
import { makeRng, hashString } from '../../sim/Rng.js';
import { reachable } from '../../sim/Path.js';

const HOUSE_COLS = ['#FFB3C7', '#BDE6FF', '#FFE08A', '#C9F2B8', '#E3D4FF', '#FFD1A8', '#F4E3C3'];
const ROOF_COLS = ['#E25C5C', '#5B7BD6', '#3FAE5A', '#B5651D', '#8E5BD6', '#E0913C'];

export function inLand(T, x, y, pad = 0) {
  const L = T.land, a = Math.atan2(y - L.cy, x - L.cx);
  const wob = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 7 + 2);
  return ((x - L.cx) / (L.rx * wob - pad)) ** 2 + ((y - L.cy) / (L.ry * wob - pad)) ** 2 <= 1;
}
// distance (in "ellipse units") from the ring road's centre line; 1 = on it
export function ringK(T, x, y) { const R = T.ring; return Math.hypot((x - R.cx) / R.rx, (y - R.cy) / R.ry); }
export function onRoad(T, x, y) { const R = T.ring; return Math.abs(ringK(T, x, y) - 1) * Math.min(R.rx, R.ry) < R.width / 2; }
export function ringPoint(T, a, lane = 0) {
  const R = T.ring, off = lane ? -R.width * 0.22 : R.width * 0.22;
  return { x: R.cx + Math.cos(a) * (R.rx + off), y: R.cy + Math.sin(a) * (R.ry + off) };
}

export const footprint = p => ({ x: p.cx - p.w / 2, y: p.by - p.h, w: p.w, h: p.h });
export const doorOf = p => ({ x: p.cx, y: p.by + 22 });
const hit = (a, b, m = 0) => a.x - m < b.x + b.w && a.x + a.w + m > b.x && a.y - m < b.y + b.h && a.y + a.h + m > b.y;

export function buildTown(T) {
  const rng = makeRng(hashString(T.seed));
  const cols = Math.ceil(T.W / T.cell), rows = Math.ceil(T.H / T.cell);
  const places = T.places.map(p => ({ ...p, box: footprint(p), door: doorOf(p) }));
  // spaces to keep clear: buildings, the walk-up in front of each door, the plaza, the road
  const keep = [];
  for (const p of places) {
    keep.push({ ...p.box, m: 50 });
    keep.push({ x: p.cx - 70, y: p.by, w: 140, h: 120, m: 0 });
  }
  const P = T.plaza;
  keep.push({ x: P.x - P.r, y: P.y - P.r, w: P.r * 2, h: P.r * 2, m: 0 });
  for (const s of Object.values(T.spots)) keep.push({ x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2, m: 0 });

  // 🏠 filler houses (where the townsfolk live)
  const houses = [];
  for (let tries = 0; tries < 900 && houses.length < 26; tries++) {
    const w = rng.int(110, 150), h = rng.int(70, 90);
    const cx = Math.round(rng.range(200, T.W - 200)), by = Math.round(rng.range(260, T.H - 200));
    const box = { x: cx - w / 2, y: by - h, w, h };
    const corners = [[box.x, box.y], [box.x + w, box.y], [box.x, by + 130], [box.x + w, by + 130]];
    if (!corners.every(([x, y]) => inLand(T, x, y, 40))) continue;
    if (corners.some(([x, y]) => Math.abs(ringK(T, x, y) - 1) * Math.min(T.ring.rx, T.ring.ry) < T.ring.width / 2 + 40)) continue;
    if (keep.some(k => hit(box, k, k.m + 10))) continue;
    if (houses.some(o => hit(box, o.box, 70))) continue;
    houses.push({ id: 'h' + houses.length, cx, by, w, h, box, door: doorOf({ cx, by }), wall: rng.pick(HOUSE_COLS), roof: rng.pick(ROOF_COLS), win: rng.int(1, 3) });
  }
  for (const h of houses) keep.push({ ...h.box, m: 30 }, { x: h.cx - 40, y: h.by, w: 80, h: 70, m: 0 });

  // 🌳 trees, 🌸 flowers and 🪨 bits (trees block a little where the trunk is)
  const trees = [], flowers = [];
  for (let tries = 0; tries < 2400 && trees.length < 130; tries++) {
    const x = Math.round(rng.range(60, T.W - 60)), y = Math.round(rng.range(80, T.H - 60));
    if (!inLand(T, x, y, 90) || onRoad(T, x, y) || Math.abs(ringK(T, x, y) - 1) < 0.09) continue;
    const box = { x: x - 14, y: y - 10, w: 28, h: 14 };
    if (keep.some(k => hit(box, k, k.m))) continue;
    if (trees.some(t => Math.hypot(t.x - x, t.y - y) < 70)) continue;
    trees.push({ x, y, kind: rng.pick(['round', 'round', 'palm', 'pine', 'banana']), size: rng.range(0.85, 1.25), box });
  }
  for (let i = 0; i < 420; i++) {
    const x = Math.round(rng.range(60, T.W - 60)), y = Math.round(rng.range(60, T.H - 60));
    if (!inLand(T, x, y, 30) || onRoad(T, x, y)) continue;
    flowers.push({ x, y, c: rng.pick(['#FF8FB1', '#FFE06B', '#fff', '#B79CFF', '#FF6B6B']), k: rng.int(0, 2) });
  }
  // lamp posts and benches along the plaza
  const lamps = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; lamps.push({ x: Math.round(P.x + Math.cos(a) * (P.r - 18)), y: Math.round(P.y + Math.sin(a) * (P.r - 18) * 0.8) }); }

  // 🔒 the walk grid: water and solid things are blocked
  const blocked = new Uint8Array(cols * rows);
  const grid = { cols, rows, cell: T.cell, blocked };
  const block = (b, pad = 0) => {
    const x0 = Math.floor((b.x + pad) / T.cell), x1 = Math.floor((b.x + b.w - pad - 1) / T.cell);
    const y0 = Math.floor((b.y + pad) / T.cell), y1 = Math.floor((b.y + b.h - pad - 1) / T.cell);
    for (let y = Math.max(0, y0); y <= Math.min(rows - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(cols - 1, x1); x++) blocked[y * cols + x] = 1;
  };
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!inLand(T, (x + 0.5) * T.cell, (y + 0.5) * T.cell, 8)) blocked[y * cols + x] = 1;
  }
  // the ferry pier sticks out into the sea
  const ferry = places.find(p => p.id === 'ferry');
  if (ferry) for (let y = Math.floor((ferry.by - 80) / T.cell); y <= Math.floor((ferry.door.y + 40) / T.cell); y++) for (let x = Math.floor((ferry.cx - 60) / T.cell); x <= Math.floor((ferry.cx + 60) / T.cell); x++) if (y < rows && x < cols) blocked[y * cols + x] = 0;
  for (const p of places) if (!p.sign) block(p.box, 4);
  for (const h of houses) block(h.box, 4);
  for (const t of trees) block(t.box);
  const fr = P.fountain; block({ x: P.x - fr, y: P.y - fr * 0.6, w: fr * 2, h: fr * 1.2 });

  // ✅ every door must be reachable from home; drop a tree or house that gets in the way
  const home = places.find(p => p.id === 'home').door;
  const doors = [...places.map(p => p.door), ...houses.map(h => h.door)];
  const unblockNear = (d) => {
    let best = null, bd = 1e9;
    for (const list of [trees, houses]) for (const o of list) { const ox = o.x ?? o.cx, oy = o.y ?? o.by; const dd = Math.hypot(ox - d.x, oy - d.y); if (dd < bd) { bd = dd; best = [list, o]; } }
    if (!best) return false;
    const [list, o] = best; list.splice(list.indexOf(o), 1);
    // re-open its cells (the land and buildings stay blocked)
    const b = o.box;
    for (let y = Math.floor(b.y / T.cell); y <= Math.floor((b.y + b.h) / T.cell); y++) for (let x = Math.floor(b.x / T.cell); x <= Math.floor((b.x + b.w) / T.cell); x++) {
      const cxp = (x + 0.5) * T.cell, cyp = (y + 0.5) * T.cell;
      if (inLand(T, cxp, cyp, 8) && !places.some(p => !p.sign && hit({ x: cxp - 1, y: cyp - 1, w: 2, h: 2 }, p.box, -4)) && !houses.some(h => hit({ x: cxp - 1, y: cyp - 1, w: 2, h: 2 }, h.box, -4))) blocked[y * cols + x] = 0;
    }
    return true;
  };
  for (const d of doors) {
    let guard = 0;
    while (!reachable(grid, home.x, home.y, d.x, d.y) && guard++ < 6) if (!unblockNear(d)) break;
  }

  // 📦 things to find: items placed "in the filler" pick a seeded spot near a tree
  const items = T.items.map(it => {
    if (it.at) return { ...it, x: it.at.x, y: it.at.y };
    const t = trees.length ? trees[rng.int(0, trees.length - 1)] : { x: P.x, y: P.y + 200 };
    return { ...it, x: t.x + 26, y: t.y + 24 };
  });

  // 🧩 chunks: which things sit in which 512 px square (for streaming the drawing)
  const ccols = Math.ceil(T.W / T.chunk), crows = Math.ceil(T.H / T.chunk);
  const chunkOf = (x, y) => Math.min(ccols - 1, Math.max(0, Math.floor(x / T.chunk))) + Math.min(crows - 1, Math.max(0, Math.floor(y / T.chunk))) * ccols;
  const chunks = Array.from({ length: ccols * crows }, () => ({ flowers: [] }));
  for (const f of flowers) chunks[chunkOf(f.x, f.y)].flowers.push(f);

  return { T, places, houses, trees, flowers, lamps, items, grid, chunks, ccols, crows, chunkOf, placeById: Object.fromEntries(places.map(p => [p.id, p])) };
}
