// 🏁 Rally progress: your cars, upgrades, best distances, unlocks, daily challenge and milestones.
import { SHOP_LOCKS } from '../../core/Open.js';
import { Save } from '../../core/Save.js';
import { Economy } from '../../systems/EconomySystem.js';
import { hash } from './Terrain.js';
import { MAX_UP } from './Specs.js';
import { doodleVehicle, activeCar } from '../doodle/DoodleStore.js';

export let RALLY = null;
export async function loadRally() {
  if (!RALLY) { const r = await fetch('data/rally.json'); RALLY = await r.json(); }
  return RALLY;
}

export const R = () => {
  const r = (Save.data.rally ||= { vehicle: 'buggy', owned: ['buggy'], upgrades: {}, worlds: ['meadow'], world: 'meadow', best: {}, daily: {}, totalM: 0, flips: 0, runs: 0, milestones: [] });
  if (r.vehicle === 'doodle' && !activeCar()) r.vehicle = 'buggy';   // the doodle car was rubbed out
  // 🪙 the car and world you were already using stay yours when coins started unlocking them
  if (r.vehicle !== 'doodle' && !r.owned.includes(r.vehicle)) r.owned.push(r.vehicle);
  if (!r.worlds.includes(r.world)) r.worlds.push(r.world);
  return r;
};
// every car in the garage: the shop cars, plus your 🎨 doodle car if you've drawn one
export const vehicles = () => { const d = doodleVehicle(); return d ? [...RALLY.vehicles, d] : RALLY.vehicles; };
export const vehicleDef = id => (id === 'doodle' && doodleVehicle()) || RALLY.vehicles.find(v => v.id === id) || RALLY.vehicles[0];
export const worldDef = id => RALLY.worlds.find(w => w.id === id);
export const upLevels = id => (R().upgrades[id] ||= {});
export const owns = id => (id === 'doodle' ? !!activeCar() : !SHOP_LOCKS || R().owned.includes(id));
export const worldOpen = id => !SHOP_LOCKS || R().worlds.includes(id);

export function upgradeCost(vid, up, lvl) {
  if (lvl >= MAX_UP) return null;
  const v = vehicleDef(vid);
  return Math.round(RALLY.upgradeCosts[lvl] * (v.costMul || 1) / 10) * 10;
}
export function buyUpgrade(vid, up) {
  const lv = upLevels(vid), cur = lv[up] || 0, cost = upgradeCost(vid, up, cur);
  if (cost == null || !Economy.spend(cost)) return false;
  lv[up] = cur + 1; Save.write();
  return true;
}
export function buyVehicle(vid) {
  const v = vehicleDef(vid);
  if (owns(vid) || !Economy.spend(v.price)) return false;
  R().owned.push(vid); R().vehicle = vid; Save.write();
  return true;
}
// a locked world can be opened by driving far enough in the one before it, or with coins
export function worldUnlockInfo(w) {
  if (!w.unlock) return null;
  const best = R().best[w.unlock.from] || 0;
  return { from: worldDef(w.unlock.from), m: w.unlock.m, best, coins: w.unlock.coins };
}
export function buyWorld(wid) {
  const w = worldDef(wid);
  if (worldOpen(wid) || !Economy.spend(w.unlock.coins)) return false;
  R().worlds.push(wid); Save.write();
  return true;
}

// 📅 today's challenge (the same all day, different tomorrow)
export function today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
export function dailyChallenge() {
  const key = today();
  // once picked, today's challenge stays the same (even if you set a new best or buy a car)
  const D = R().daily;
  if (D?.date === key && D.world && worldOpen(D.world) && owns(D.vehicle)) return { key, world: D.world, vehicle: D.vehicle, m: D.m, coins: D.coins, done: !!D.done };
  let seed = 0; for (const ch of key) seed = seed * 31 + ch.charCodeAt(0) | 0;
  const worlds = R().worlds, cars = R().owned;
  const world = worlds[Math.floor(hash(seed, 1) * worlds.length)];
  const vehicle = cars[Math.floor(hash(seed, 2) * cars.length)];
  const best = R().best[world] || 0;
  const m = Math.max(150, Math.round((Math.min(best * 0.8, 900) + 150 + hash(seed, 3) * 150) / 50) * 50);
  const coins = 300 + Math.round(m / 2 / 10) * 10;
  const done = D?.date === key && !!D.done;
  R().daily = { date: key, world, vehicle, m, coins, done };
  return { key, world, vehicle, m, coins, done };
}

// after a run: save records, check unlocks, the daily challenge and milestones.
// returns a list of nice messages + rewards for the results screen
export function finishRun(run) {
  const S = R(), out = { lines: [], newBest: false, unlocked: [], rewards: [] };
  // run.counted = { m, flips } already counted before a "📺 Keep going" (so nothing counts twice)
  const was = run.counted || { m: 0, flips: 0 };
  if (!run.counted) S.runs = (S.runs || 0) + 1;
  S.totalM = (S.totalM || 0) + Math.max(0, run.m - was.m);
  S.flips = (S.flips || 0) + Math.max(0, run.flips - was.flips);
  if (run.m > (S.best[run.world] || 0)) { S.best[run.world] = run.m; out.newBest = true; }
  // your own drawn car keeps its own record
  const dc0 = run.vehicle === 'doodle' && activeCar();
  if (dc0 && run.m > (dc0.best || 0)) {
    if (dc0.best) out.rewards.push(`🎨 Your ${dc0.name || 'Doodle Car'} drove ${run.m} m! Its best ever!`);
    else out.rewards.push(`🎨 Your ${dc0.name || 'Doodle Car'} drove ${run.m} m on its first run!`);
    dc0.best = run.m;
  }
  // unlocks
  for (const w of RALLY.worlds) {
    if (!w.unlock || worldOpen(w.id)) continue;
    if ((S.best[w.unlock.from] || 0) >= w.unlock.m) { S.worlds.push(w.id); out.unlocked.push(w); }
  }
  // daily challenge
  const dc = dailyChallenge();
  if (!dc.done && run.world === dc.world && run.vehicle === dc.vehicle && run.m >= dc.m) {
    S.daily = { ...S.daily, date: dc.key, done: true };
    Economy.add(dc.coins);
    out.rewards.push(`📅 Daily Challenge done! +${dc.coins} 🪙`);
  }
  // milestones
  for (const ms of RALLY.milestones) {
    if (S.milestones.includes(ms.id)) continue;
    const hit = (ms.best && Math.max(...Object.values(S.best), 0) >= ms.best) || (ms.total && S.totalM >= ms.total) || (ms.flips && S.flips >= ms.flips);
    if (!hit) continue;
    S.milestones.push(ms.id);
    if (ms.coins) { Economy.add(ms.coins); out.rewards.push(`🏅 ${ms.text}! +${ms.coins} 🪙`); }
    if (ms.cosmetic && !Save.data.cosmetics.owned.includes(ms.cosmetic)) { Save.data.cosmetics.owned.push(ms.cosmetic); out.rewards.push(`🏅 ${ms.text}! New hat/glasses in your 👗 Wardrobe!`); }
    if (ms.pet && !Save.data.pets.owned.includes(ms.pet)) { Save.data.pets.owned.push(ms.pet); out.rewards.push(`🏅 ${ms.text}! 🐢 Turbo the Racing Turtle joined you!`); }
  }
  Save.write();
  return out;
}
