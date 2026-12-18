// Turns data/rally.json + your upgrade levels into car and world settings. Pure maths.
import { Terrain } from './Terrain.js';

export const MAX_UP = 5;

// lv: { engine, tyres, springs, tank, boost } each 0..5
export const HERO_SCALE = 0.62;
// where the driver sits, and where their head is (the head must not bonk the ground!)
export function seatOf(v) { return [v.seatX ?? -10, -v.h / 2 + 13]; }

export function buildSpec(v, lv = {}, perks = {}) {
  const L = k => Math.min(MAX_UP, lv[k] || 0);
  const seat = seatOf(v);
  return {
    ...v,
    seat,
    head: { lx: seat[0] + 16 * HERO_SCALE, ly: seat[1] - 54 * HERO_SCALE, r: 12 },
    wheels: v.wheels.map(w => ({ ...w })),
    torque: v.torque * (1 + 0.16 * L('engine')),
    maxW: v.maxW * (1 + 0.05 * L('engine')),
    mu: v.mu * (1 + 0.08 * L('tyres')),
    k: v.k * (1 + 0.07 * L('springs')),
    damp: v.damp * (1 + 0.06 * L('springs')),
    travel: v.travel + 1.2 * L('springs'),
    tank: v.tank * (1 + 0.2 * L('tank')) * (perks.fuel ? 1.1 : 1),
    boost: (v.boost || 0) * (1 + 0.2 * L('boost')),
  };
}

export function terrainFor(world, extra = {}) {
  return new Terrain({ seed: world.seed, hills: world.hills, rise: world.rise, ramp: world.ramp, rampMax: world.rampMax, features: world.features, obstacles: world.obstacles, obstacleRate: world.obstacleRate, ...extra });
}

export const GRIP = { ground: 1, bridge: 1.05, rope: 1.05, ramp: 1.05, mud: 0.62, ice: 0.6, lava: 1 };
export function envFor(world, terrain, onHead) {
  return {
    terrain, g: world.g,
    grip: s => (GRIP[s] ?? 1) * (s === 'ground' ? world.grip ?? 1 : 1),
    bounce: s => (s === 'lava' ? 0.2 : 0.05),
    onHead,
  };
}

// fuel used per second: idling a little, more with gas, lots with boost
export const burnRate = (spec, gas, boost) => (0.35 + 0.95 * gas) * (spec.burn || 1) + (boost ? spec.boostBurn || 0 : 0);
