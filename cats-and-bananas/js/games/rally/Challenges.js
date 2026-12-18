// 🎯 Rally Challenges: three goals at a time. Finish one and the next one slides in.
// Every 3 goals is a new Challenge Level. Pure logic (no drawing), so it can be tested on its own.
//
// A run's stats look like:
// { m, coins, flips, bestFlip, air, wheelie, crates, bridges, jumps, pads, springs, landings, kmh, world }

const C = (id, text, k, n, extra = {}) => ({ id, text, k, n, ...extra });
export const CHALLENGES = [
  // level 1
  C('m150', 'Drive 150 m in one run', 'm', 150),
  C('crate3', 'Smash 3 crates in one run', 'crates', 3),
  C('flip1', 'Do a flip', 'flips', 1),
  // level 2
  C('bridge1', 'Cross a bridge', 'bridges', 1),
  C('air15', 'Fly for 1.5 seconds in one jump', 'air', 1.5),
  C('coins100', 'Collect 100 coins in one run', 'coins', 100),
  // level 3
  C('jump1', 'Fly off a JUMP! ramp', 'jumps', 1),
  C('wheelie2', 'Wheelie for 2 seconds', 'wheelie', 2),
  C('pad3', 'Zoom over 3 speed pads in one run', 'pads', 3),
  // level 4
  C('m400', 'Drive 400 m in one run', 'm', 400),
  C('land3', 'Make 3 perfect landings in one run', 'landings', 3),
  C('spring2', 'Bounce on 2 springs in one run', 'springs', 2),
  // level 5
  C('flip3', 'Do 3 flips in one run', 'flips', 3),
  C('crate10', 'Smash 10 crates in one run', 'crates', 10),
  C('bridge3', 'Cross 3 bridges in one run', 'bridges', 3),
  // level 6
  C('desert300', 'Drive 300 m in Dune Desert', 'm', 300, { world: 'desert' }),
  C('kmh60', 'Go faster than 60 km/h', 'kmh', 60),
  C('air25', 'Fly for 2.5 seconds in one jump', 'air', 2.5),
  // level 7
  C('m800', 'Drive 800 m in one run', 'm', 800),
  C('coins300', 'Collect 300 coins in one run', 'coins', 300),
  C('jump4', 'Fly off 4 JUMP! ramps in one run', 'jumps', 4),
  // level 8
  C('snow500', 'Drive 500 m in Frosty Peaks', 'm', 500, { world: 'snow' }),
  C('wheelie4', 'Wheelie for 4 seconds', 'wheelie', 4),
  C('double', 'Do a DOUBLE flip in one jump', 'bestFlip', 2),
  // level 9
  C('moon600', 'Drive 600 m on Moon Base', 'm', 600, { world: 'moon' }),
  C('flip8', 'Do 8 flips in one run', 'flips', 8),
  C('land8', 'Make 8 perfect landings in one run', 'landings', 8),
  // level 10
  C('jungle600', 'Drive 600 m in Jungle Vines', 'm', 600, { world: 'jungle' }),
  C('bridge6', 'Cross 6 bridges in one run', 'bridges', 6),
  C('crate25', 'Smash 25 crates in one run', 'crates', 25),
  // level 11
  C('volcano700', 'Drive 700 m in Volcano Valley', 'm', 700, { world: 'volcano' }),
  C('kmh90', 'Go faster than 90 km/h', 'kmh', 90),
  C('m1500', 'Drive 1500 m in one run', 'm', 1500),
  // level 12
  C('m2000', 'Drive 2 km in one run', 'm', 2000),
  C('flip15', 'Do 15 flips in one run', 'flips', 15),
  C('coins800', 'Collect 800 coins in one run', 'coins', 800),
];
export const PER_LEVEL = 3;
export const levelOf = i => Math.floor(i / PER_LEVEL) + 1;
export const MAX_LEVEL = Math.ceil(CHALLENGES.length / PER_LEVEL);
export const rewardFor = ch => 40 + levelOf(CHALLENGES.indexOf(ch)) * 30;

// the three goals you are working on now
export function active(done = []) { return CHALLENGES.filter(c => !done.includes(c.id)).slice(0, PER_LEVEL); }
// your Challenge Level: how many full sets of 3 you have finished, plus one
export function level(done = []) {
  let full = 0;
  for (let l = 0; l < MAX_LEVEL; l++) if (CHALLENGES.slice(l * PER_LEVEL, l * PER_LEVEL + PER_LEVEL).every(c => done.includes(c.id))) full++; else break;
  return Math.min(MAX_LEVEL, full + 1);
}
export const allDone = (done = []) => CHALLENGES.every(c => done.includes(c.id));
export const met = (ch, st) => (!ch.world || ch.world === st.world) && (st[ch.k] || 0) >= ch.n;
// how far along a goal is (0..1), for the little progress bars
export const progress = (ch, st) => (ch.world && ch.world !== st.world ? 0 : Math.min(1, (st[ch.k] || 0) / ch.n));

// check the active goals against this run; returns the ones that just got done (and marks them in `done`).
// When one is done the next one becomes active straight away, so a great run can finish several.
export function check(done, st) {
  const out = [];
  for (let guard = 0; guard < CHALLENGES.length; guard++) {
    const hit = active(done).find(c => met(c, st));
    if (!hit) break;
    done.push(hit.id); out.push(hit);
  }
  return out;
}
