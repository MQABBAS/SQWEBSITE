// 🏠 Home designer: the rules. What furniture exists, what you own, where it stands in each room,
// set bonuses and saved layouts. Pure logic (no drawing, no DOM), so it can be tested in Node.
//
// A room item is { uid, id, x, y, flip } where x is 0..1 across the room and y is 0..1:
//   floor and rug items: 0 = against the back wall, 1 = right at the front
//   wall items: 0 = top of the wall, 1 = just above the floor

export const ROOMS = [
  { id: 'living', name: 'Living room', icon: '🛋️' },
  { id: 'bedroom', name: 'Bedroom', icon: '🛏️' },
  { id: 'kitchen', name: 'Kitchen', icon: '🍳' },
  { id: 'yard', name: 'Garden yard', icon: '🌳', out: true },
];
export const roomById = id => ROOMS.find(r => r.id === id);

export const SETS = {
  cosy: { name: 'Cosy home', icon: '🧸' },
  kitchen: { name: 'Kitchen', icon: '🍳' },
  lahore: { name: 'Lahore truck-art', icon: '🛺' },
  paris: { name: 'Paris café', icon: '🥐' },
  london: { name: 'London', icon: '🚌' },
  beach: { name: 'Beach house', icon: '🏖️' },
  space: { name: 'Space room', icon: '🚀' },
  yard: { name: 'Garden and yard', icon: '🌳' },
  prize: { name: 'Banana Book prizes', icon: '📖' },
};
export const SET_SIZE = 4;          // 4 different things from one set in one room = a set bonus
export const SET_BONUS = 150;       // coins for each new set bonus

// place: floor | wall | rug · where: in (indoors) | out (yard only) | both · w,h: size at scale 1
// use: what happens when you tap it while not decorating
const I = (id, name, set, price, place, w, h, use, where = 'in') => ({ id, name, set, price, place, w, h, use, where });
export const ITEMS = [
  // 🧸 cosy (the first 12 keep their old shop ids, so old saves move straight in)
  I('bed', 'Comfy bed', 'cosy', 150, 'floor', 150, 75, 'sleep'),
  I('sofa', 'Squishy sofa', 'cosy', 200, 'floor', 150, 75, 'sit'),
  I('plant', 'Pot plant', 'cosy', 80, 'floor', 45, 80),
  I('painting', 'Sunny painting', 'cosy', 120, 'wall', 80, 62),
  I('teddy', 'Big teddy', 'cosy', 100, 'floor', 55, 62, 'hug'),
  I('piano', 'Piano', 'cosy', 300, 'floor', 120, 95, 'music'),
  I('books', 'Bookshelf', 'cosy', 90, 'floor', 80, 125, 'read'),
  I('balloons', 'Balloons', 'cosy', 60, 'floor', 55, 130, null, 'both'),
  I('lamp', 'Star lamp', 'cosy', 140, 'floor', 40, 115, 'light'),
  I('aquarium', 'Fish tank', 'cosy', 250, 'floor', 95, 85, 'fish'),
  I('clock', 'Cuckoo clock', 'cosy', 110, 'wall', 50, 75, 'cuckoo'),
  I('cake', 'Party cake', 'cosy', 70, 'floor', 50, 50, 'eat', 'both'),
  I('armchair', 'Armchair', 'cosy', 120, 'floor', 75, 75, 'sit'),
  I('rugRound', 'Round rug', 'cosy', 60, 'rug', 170, 44),
  I('tv', 'Big TV', 'cosy', 260, 'floor', 115, 95, 'tv'),
  I('beanbag', 'Beanbag', 'cosy', 70, 'floor', 65, 45, 'sit'),
  I('toybox', 'Toy box', 'cosy', 80, 'floor', 75, 55, 'toys'),
  I('wardrobe', 'Wardrobe', 'cosy', 180, 'floor', 85, 145, 'dress'),
  I('window', 'Round window', 'cosy', 90, 'wall', 72, 72),
  I('fairy', 'Fairy lights', 'cosy', 80, 'wall', 170, 34, 'light'),
  // 🍳 kitchen
  I('fridge', 'Fridge', 'kitchen', 180, 'floor', 72, 145, 'snack'),
  I('stove', 'Cooker', 'kitchen', 200, 'floor', 82, 92, 'cook'),
  I('kTable', 'Kitchen table', 'kitchen', 120, 'floor', 125, 62),
  I('kChair', 'Kitchen chair', 'kitchen', 40, 'floor', 42, 75, 'sit'),
  I('sink', 'Sink', 'kitchen', 120, 'floor', 82, 92, 'water'),
  I('fruitBowl', 'Fruit bowl', 'kitchen', 50, 'floor', 50, 32, 'eat'),
  I('pans', 'Hanging pans', 'kitchen', 60, 'wall', 105, 52),
  // 🛺 Lahore truck-art
  I('charpai', 'Charpai bed', 'lahore', 160, 'floor', 155, 48, 'sleep', 'both'),
  I('truckChest', 'Truck-art chest', 'lahore', 140, 'floor', 92, 62),
  I('lantern', 'Brass lantern', 'lahore', 90, 'wall', 42, 75, 'light'),
  I('jharokha', 'Jharokha mirror', 'lahore', 150, 'wall', 82, 95),
  I('kiteWall', 'Wall kite', 'lahore', 50, 'wall', 62, 82),
  I('gaoTakia', 'Floor cushions', 'lahore', 80, 'floor', 115, 42, 'sit'),
  I('chaiSet', 'Chai set', 'lahore', 70, 'floor', 55, 36, 'drink', 'both'),
  I('rickToy', 'Toy rickshaw', 'lahore', 90, 'floor', 65, 48, 'toys'),
  // 🥐 Paris café
  I('bistro', 'Café table', 'paris', 120, 'floor', 72, 72, null, 'both'),
  I('bistroChair', 'Bistro chair', 'paris', 50, 'floor', 42, 75, 'sit', 'both'),
  I('eiffel', 'Tower model', 'paris', 150, 'floor', 52, 135),
  I('poster', 'Paris poster', 'paris', 70, 'wall', 62, 82),
  I('croissant', 'Croissant stand', 'paris', 110, 'floor', 72, 85, 'eat'),
  I('accordion', 'Accordion', 'paris', 120, 'floor', 55, 48, 'music'),
  // 🚌 London
  I('phoneBox', 'Red phone box', 'london', 220, 'floor', 62, 155, 'call', 'both'),
  I('busToy', 'Red bus', 'london', 100, 'floor', 85, 52, 'toys'),
  I('bigClock', 'Tower clock', 'london', 140, 'wall', 72, 72, 'cuckoo'),
  I('umbrella', 'Umbrella stand', 'london', 50, 'floor', 38, 85),
  I('teaSet', 'Tea set', 'london', 60, 'floor', 55, 36, 'drink'),
  I('guardBear', 'Guard teddy', 'london', 130, 'floor', 48, 88, 'hug'),
  // 🏖️ beach house
  I('deckChair', 'Deck chair', 'beach', 70, 'floor', 72, 62, 'sit', 'both'),
  I('surfboard', 'Surfboard', 'beach', 100, 'floor', 42, 145, null, 'both'),
  I('palmPot', 'Palm in a pot', 'beach', 90, 'floor', 75, 135, null, 'both'),
  I('shellLamp', 'Shell lamp', 'beach', 80, 'floor', 45, 62, 'light'),
  I('hammock', 'Hammock', 'beach', 160, 'floor', 155, 85, 'sleep', 'both'),
  // 🚀 space room
  I('rocketBed', 'Rocket bed', 'space', 280, 'floor', 165, 115, 'sleep'),
  I('planetLamp', 'Planet lamp', 'space', 120, 'floor', 55, 95, 'light'),
  I('telescope', 'Telescope', 'space', 160, 'floor', 65, 105, 'look', 'both'),
  I('robot', 'Robot pal', 'space', 200, 'floor', 52, 85, 'dance'),
  I('starRug', 'Star rug', 'space', 80, 'rug', 175, 44),
  I('moonPoster', 'Moon poster', 'space', 70, 'wall', 62, 82),
  // 🌳 garden and yard (outside only)
  I('fence', 'Picket fence', 'yard', 30, 'floor', 125, 52, null, 'out'),
  I('flowerBed', 'Flower bed', 'yard', 60, 'floor', 105, 38, 'smell', 'out'),
  I('swing', 'Swing', 'yard', 200, 'floor', 125, 135, 'play', 'out'),
  I('slide', 'Slide', 'yard', 240, 'floor', 155, 115, 'play', 'out'),
  I('trampoline', 'Trampoline', 'yard', 220, 'floor', 135, 55, 'bounce', 'out'),
  I('kennel', 'Pet house', 'yard', 150, 'floor', 92, 85, 'pets', 'out'),
  I('birdBath', 'Bird bath', 'yard', 90, 'floor', 55, 65, 'birds', 'out'),
  I('fountain', 'Fountain', 'yard', 300, 'floor', 115, 105, 'water', 'out'),
  I('tree', 'Apple tree', 'yard', 120, 'floor', 125, 190, 'apple', 'out'),
  I('bench', 'Garden bench', 'yard', 90, 'floor', 115, 58, 'sit', 'out'),
  I('pool', 'Paddling pool', 'yard', 180, 'rug', 160, 46, 'splash', 'out'),
  I('grill', 'Barbecue', 'yard', 140, 'floor', 62, 85, 'cook', 'out'),
  I('tent', 'Play tent', 'yard', 160, 'floor', 125, 105, 'toys', 'out'),
  // 📖 Banana Book prizes: can't be bought, only won by finishing a page of the Banana Book
  I('goldKennel', 'Golden pet palace', 'prize', 0, 'floor', 110, 115, 'pets', 'out'),
  I('catTower', 'Cat tower', 'prize', 0, 'floor', 75, 150, 'play'),
  I('arcade', 'Arcade machine', 'prize', 0, 'floor', 72, 150, 'arcade'),
  I('chandelier', 'Crystal chandelier', 'prize', 0, 'wall', 110, 95, 'light'),
  I('gnome', 'Garden gnome', 'prize', 0, 'floor', 42, 62, 'hug', 'out'),
  I('rainbowArch', 'Rainbow arch', 'prize', 0, 'floor', 165, 120, null, 'out'),
  I('rickshaw', 'Real rickshaw', 'prize', 0, 'floor', 150, 115, 'ride', 'out'),
  I('unicornRocker', 'Unicorn rocker', 'prize', 0, 'floor', 95, 85, 'play'),
  I('trophy', 'Golden trophy', 'prize', 0, 'floor', 55, 80),
  I('globe', 'Big globe', 'prize', 0, 'floor', 60, 95, 'look'),
  I('starBed', 'Star pet bed', 'prize', 0, 'floor', 90, 45, 'pets', 'both'),
  I('tandoor', 'Clay tandoor', 'prize', 0, 'floor', 75, 85, 'cook', 'both'),
];
export const item = id => ITEMS.find(i => i.id === id);
export const forSale = () => ITEMS.filter(i => i.set !== 'prize');

export const WALLS = [
  { id: 'peach', name: 'Peach stripes', price: 0, a: '#FFF1D6', b: 'rgba(255,179,199,.35)', kind: 'stripes' },
  { id: 'sky', name: 'Sky dots', price: 0, a: '#E3F4FF', b: 'rgba(120,190,255,.35)', kind: 'dots' },
  { id: 'mint', name: 'Mint tiles', price: 0, a: '#E8FFF1', b: 'rgba(80,200,140,.25)', kind: 'tiles' },
  { id: 'lilac', name: 'Lilac hearts', price: 60, a: '#F3E8FF', b: 'rgba(183,156,255,.45)', kind: 'hearts' },
  { id: 'sun', name: 'Sunshine', price: 60, a: '#FFF6C9', b: 'rgba(255,200,60,.35)', kind: 'stripes' },
  { id: 'truck', name: 'Truck-art flowers', price: 120, a: '#FFE3EE', b: '#FF5E8A', kind: 'truck' },
  { id: 'stars', name: 'Night stars', price: 120, a: '#2B2E5A', b: '#FFE14D', kind: 'stars' },
  { id: 'bricks', name: 'Red bricks', price: 90, a: '#F2B49B', b: 'rgba(160,70,50,.35)', kind: 'bricks' },
  { id: 'waves', name: 'Sea waves', price: 90, a: '#DDF6FF', b: 'rgba(60,170,220,.35)', kind: 'waves' },
];
export const FLOORS = [
  { id: 'wood', name: 'Honey wood', price: 0, a: '#D9A06B', b: 'rgba(90,70,54,.25)', kind: 'planks' },
  { id: 'carpet', name: 'Soft carpet', price: 0, a: '#B8D9FF', b: 'rgba(255,255,255,.25)', kind: 'fluff' },
  { id: 'tiles', name: 'Kitchen tiles', price: 0, a: '#F4F4F4', b: '#9ED8C8', kind: 'check' },
  { id: 'pink', name: 'Bubblegum', price: 50, a: '#FFC2D4', b: 'rgba(255,255,255,.35)', kind: 'fluff' },
  { id: 'marble', name: 'Marble', price: 120, a: '#EDEBF5', b: 'rgba(150,140,180,.35)', kind: 'marble' },
  { id: 'dark', name: 'Dark wood', price: 80, a: '#9A6640', b: 'rgba(40,25,10,.3)', kind: 'planks' },
  { id: 'grass', name: 'Green grass', price: 0, a: '#7FD17A', b: '#5DBB63', kind: 'grass', out: true },
  { id: 'sand', name: 'Beach sand', price: 60, a: '#FCE3A8', b: '#EFC77E', kind: 'sand', out: true },
  { id: 'meadow', name: 'Flower meadow', price: 90, a: '#8EDB86', b: '#FF8FB1', kind: 'meadow', out: true },
];
export const wallById = id => WALLS.find(w => w.id === id) || WALLS[0];
export const floorById = id => FLOORS.find(f => f.id === id) || FLOORS[0];

export function newHome() {
  return {
    rooms: {
      living: { wall: 'peach', floor: 'wood', items: [] },
      bedroom: { wall: 'sky', floor: 'carpet', items: [] },
      kitchen: { wall: 'mint', floor: 'tiles', items: [] },
      yard: { wall: 'peach', floor: 'grass', items: [] },
    },
    owned: {},                                    // { id: how many }
    walls: WALLS.filter(w => !w.price).map(w => w.id),
    floors: FLOORS.filter(f => !f.price).map(f => f.id),
    layouts: {},                                  // { living: [ [items], [items], [items] ] }
    sets: [],                                     // set bonuses already paid ('living:cosy')
    prizes: [],                                   // Banana Book prizes collected
    uid: 1,
  };
}

// fill in anything missing (old saves, new rooms)
export function fix(h) {
  const d = newHome();
  if (!h || typeof h !== 'object') return d;
  h.rooms ||= {};
  for (const r of ROOMS) {
    const room = (h.rooms[r.id] ||= structuredClone(d.rooms[r.id]));
    room.items = (room.items || []).filter(it => item(it.id));
    room.wall ||= d.rooms[r.id].wall; room.floor ||= d.rooms[r.id].floor;
  }
  h.owned ||= {}; h.walls ||= d.walls; h.floors ||= d.floors; h.layouts ||= {}; h.sets ||= []; h.prizes ||= [];
  h.uid = Math.max(h.uid | 0, 1, ...ROOMS.flatMap(r => h.rooms[r.id].items.map(i => (i.uid | 0) + 1)));
  return h;
}

// old 6-slot house → the new living room (slots become spread-out spots)
const OLD_SLOTS = [[0.16, 0.36, 'wall'], [0.5, 0.3, 'wall'], [0.84, 0.36, 'wall'], [0.12, 0.5], [0.4, 0.7], [0.88, 0.5]];
export function migrateHouse(s) {
  if (s.home) { s.home = fix(s.home); return s.home; }
  const h = newHome();
  for (const id of s.house?.owned || []) if (item(id)) h.owned[id] = (h.owned[id] || 0) + 1;
  (s.house?.slots || []).forEach((id, i) => {
    if (!id || !item(id) || !OLD_SLOTS[i]) return;
    const it = item(id), [x, y] = OLD_SLOTS[i];
    if (spare(h, id) > 0) h.rooms.living.items.push({ uid: h.uid++, id, x, y: it.place === 'wall' ? 0.45 : y, flip: false });
  });
  s.home = h;
  return h;
}

export const owned = (h, id) => h.owned[id] | 0;
export const placed = (h, id) => ROOMS.reduce((n, r) => n + h.rooms[r.id].items.filter(i => i.id === id).length, 0);
export const spare = (h, id) => owned(h, id) - placed(h, id);
export const fits = (roomId, id) => { const it = item(id), out = !!roomById(roomId)?.out; return !!it && (it.where === 'both' || (it.where === 'out') === out); };

// pay first (Economy.spend), then call add()
export const canBuy = (id, coins) => { const it = item(id); return !!it && it.set !== 'prize' && coins >= it.price; };
export function add(h, id, n = 1) { if (!item(id)) return false; h.owned[id] = owned(h, id) + n; return true; }

export function clampPos(id, x, y) {
  const it = item(id);
  return { x: Math.min(0.97, Math.max(0.03, x)), y: Math.min(it?.place === 'wall' ? 0.92 : 1, Math.max(it?.place === 'wall' ? 0.18 : 0, y)) };
}

export function place(h, roomId, id, x = 0.5, y = 0.5) {
  if (spare(h, id) <= 0 || !fits(roomId, id)) return null;
  const p = clampPos(id, x, y);
  const it = { uid: h.uid++, id, x: p.x, y: p.y, flip: false };
  h.rooms[roomId].items.push(it);
  return it;
}
export function moveTo(h, roomId, uid, x, y) {
  const it = h.rooms[roomId].items.find(i => i.uid === uid); if (!it) return null;
  Object.assign(it, clampPos(it.id, x, y)); return it;
}
export function remove(h, roomId, uid) {
  const r = h.rooms[roomId], i = r.items.findIndex(t => t.uid === uid);
  if (i < 0) return false; r.items.splice(i, 1); return true;
}
export function flip(h, roomId, uid) { const it = h.rooms[roomId].items.find(i => i.uid === uid); if (it) it.flip = !it.flip; return it; }
export function clearRoom(h, roomId) { h.rooms[roomId].items = []; }

// drawing order: wall things, then rugs, then floor things from back to front
export function drawOrder(items) {
  const rank = it => ({ wall: 0, rug: 1, floor: 2 })[item(it.id)?.place] ?? 2;
  return [...items].sort((a, b) => rank(a) - rank(b) || a.y - b.y || a.uid - b.uid);
}

// 🏅 set bonuses: SET_SIZE different things from one set standing in the same room
export function setsIn(h, roomId) {
  const per = {};
  for (const it of h.rooms[roomId].items) { const s = item(it.id)?.set; if (s && s !== 'prize') (per[s] ||= new Set()).add(it.id); }
  return Object.entries(per).filter(([, ids]) => ids.size >= SET_SIZE).map(([s]) => s);
}
export function newSetBonuses(h, roomId) {
  const fresh = setsIn(h, roomId).filter(s => !h.sets.includes(`${roomId}:${s}`));
  for (const s of fresh) h.sets.push(`${roomId}:${s}`);
  return fresh;
}

// ✨ cosy score: different things placed, more for full sets and a chosen wall and floor
export function cosy(h) {
  let n = 0;
  for (const r of ROOMS) {
    const room = h.rooms[r.id];
    n += new Set(room.items.map(i => i.id)).size * 10 + room.items.length * 2 + setsIn(h, r.id).length * 40;
  }
  return n;
}
export const cosyStars = h => { const c = cosy(h); return c >= 600 ? 5 : c >= 380 ? 4 : c >= 220 ? 3 : c >= 100 ? 2 : c >= 30 ? 1 : 0; };

// 📸 layouts: 3 saved looks per room. Loading puts back what you still have spare.
export const LAYOUTS = 3;
export function saveLayout(h, roomId, slot) {
  const room = h.rooms[roomId];
  (h.layouts[roomId] ||= [])[slot] = { wall: room.wall, floor: room.floor, items: room.items.map(({ id, x, y, flip }) => ({ id, x, y, flip })) };
}
export function loadLayout(h, roomId, slot) {
  const L = h.layouts[roomId]?.[slot]; if (!L) return 0;
  const room = h.rooms[roomId];
  room.items = [];
  if (h.walls.includes(L.wall)) room.wall = L.wall;
  if (h.floors.includes(L.floor)) room.floor = L.floor;
  let n = 0;
  for (const t of L.items) { const it = place(h, roomId, t.id, t.x, t.y); if (it) { it.flip = !!t.flip; n++; } }
  return n;
}

// 🎨 walls and floors
export function buyLook(h, kind, id) {
  const list = kind === 'wall' ? h.walls : h.floors;
  if (!list.includes(id)) list.push(id);
}
export function setLook(h, roomId, kind, id) {
  const list = kind === 'wall' ? h.walls : h.floors;
  if (!list.includes(id)) return false;
  const out = !!roomById(roomId)?.out, f = kind === 'floor' && floorById(id);
  if (f && !!f.out !== out) return false;
  h.rooms[roomId][kind] = id; return true;
}

// 📖 a Banana Book prize goes straight into your home
export function givePrize(h, id) {
  if (h.prizes.includes(id) || item(id)?.set !== 'prize') return false;
  h.prizes.push(id); add(h, id); return true;
}
