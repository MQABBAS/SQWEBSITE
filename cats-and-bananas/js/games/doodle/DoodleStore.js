// 🎨 Where doodles live: Save.data.games.doodle (each player profile has their own).
// Also builds the rally car for the doodle you're driving, and finds drawn hats for any player.
import { Save } from '../../core/Save.js';
import { carSpec, pack } from './Doodle.js';

export const SLOTS = 3;             // doodles of each kind (the Banana Island Pass can add more)
export const COLORS = ['#FF6B5E', '#FFB347', '#FFD84D', '#7CE8A3', '#5BC0FF', '#B79CFF', '#FF8FB1', '#8A6A4F', '#FFFFFF', '#3A3340'];

export const store = (data = Save.data) => {
  const d = (data.games.doodle ||= {});
  d.cars ||= []; d.hats ||= [];
  if (d.car === undefined) d.car = null;
  d.made ||= 0; d.rewarded ||= {};
  return d;
};
export const newId = kind => kind[0] + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);

// the doodle car you'd drive in the Rally (null if you haven't made one)
export function activeCar(data = Save.data) {
  const d = store(data);
  return d.cars.find(c => c.id === d.car) || d.cars[0] || null;
}

const specCache = new Map();
export function carDef(doodle) {
  if (!doodle) return null;
  const key = doodle.id + ':' + (doodle.v || 0);
  let def = specCache.get(key);
  if (!def) {
    def = carSpec(doodle, { key, name: doodle.name || 'Doodle Car' });
    def.art.strokes = doodle.strokes;
    if (specCache.size > 20) specCache.clear();
    specCache.set(key, def);
  }
  return def;
}
// the rally vehicle for the active doodle car
export const doodleVehicle = () => carDef(activeCar());

// a hat by id, from whichever player drew it (so party heroes from other profiles show theirs)
export function findHat(id) {
  if (!id) return null;
  const root = Save.root;
  for (const p of root ? Object.values(root.profiles) : [Save.data]) {
    const h = p?.games?.doodle?.hats?.find(x => x.id === id);
    if (h) return h;
  }
  return null;
}

// save a doodle (new or edited). Returns it.
export function saveDoodle(kind, doodle) {
  const d = store(), list = kind === 'car' ? d.cars : d.hats;
  const item = { ...doodle, strokes: pack(doodle.strokes), v: (doodle.v || 0) + 1 };
  const i = list.findIndex(x => x.id === item.id);
  if (i >= 0) list[i] = item; else { list.push(item); d.made++; }
  if (kind === 'car') d.car = item.id;
  else wearHat(item.id);
  Save.write();
  return item;
}
export function removeDoodle(kind, id) {
  const d = store(), list = kind === 'car' ? d.cars : d.hats;
  const i = list.findIndex(x => x.id === id);
  if (i < 0) return;
  list.splice(i, 1);
  if (kind === 'car' && d.car === id) {
    d.car = d.cars[0]?.id || null;
    if (!d.car && Save.data.rally?.vehicle === 'doodle') Save.data.rally.vehicle = 'buggy';
  }
  if (kind === 'hat') {
    const eq = Save.data.cosmetics.equipped;
    if (eq.doodleHat === id) {
      eq.doodleHat = d.hats[0]?.id || null;
      if (!eq.doodleHat && eq.hat === 'doodleHat') eq.hat = null;
    }
    if (!d.hats.length) Save.data.cosmetics.owned = Save.data.cosmetics.owned.filter(c => c !== 'doodleHat');
  }
  Save.write();
}
export function wearHat(id) {
  const c = Save.data.cosmetics;
  if (!c.owned.includes('doodleHat')) c.owned.push('doodleHat');
  c.equipped.hat = 'doodleHat'; c.equipped.doodleHat = id;
}
