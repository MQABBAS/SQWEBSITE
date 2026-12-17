// 🏏 Banana Cricket: the rules, with no drawing (tested in Node). Short matches: a few balls,
// a few wickets. Batting is about timing (tap when the ball reaches you) and aim (swipe);
// bowling is about line and length. 10 levels on 4 grounds, made-up teams only.

export const GROUNDS = {
  lane: { name: 'Lane cricket', icon: '🧱', sky: ['#FFD9A0', '#FFF3DC'], grass: '#C9A77A', pitch: '#B88A5A', crowd: 6 },
  park: { name: 'Iqbal Park', icon: '🗼', sky: ['#8FD3FF', '#E6F7FF'], grass: '#7FD17A', pitch: '#D8C08A', crowd: 14 },
  club: { name: 'Club ground', icon: '🏟️', sky: ['#9ED8FF', '#F2FBFF'], grass: '#5DBB63', pitch: '#D9C79A', crowd: 22 },
  stadium: { name: 'Stadium final', icon: '🏆', sky: ['#1D2A55', '#3B4E8C'], grass: '#3FA34D', pitch: '#D9C79A', crowd: 60, night: true },
};
export const TEAMS = ['Walled City Wonders', 'Mall Road Mangoes', 'Anarkali Tigers', 'Shalimar Stars'];

// bat: you bat (balls, wickets). bowl: you bowl. goal: what wins the level.
// bowler: how the other side bowls (pace 1 = normal, spin/swing 0..1). batter: their skill 0..1.
export const LEVELS = [
  { n: 1, ground: 'lane', title: 'Tape ball in the lane', vs: 1, bat: { balls: 6, wkts: 3 }, goal: { type: 'score', runs: 6 }, bowler: { pace: 0.8 }, note: 'Hit Auntie’s window = out!' },
  { n: 2, ground: 'lane', title: 'Hit a four!', vs: 1, bat: { balls: 6, wkts: 3 }, goal: { type: 'fours', n: 1 }, bowler: { pace: 0.85 } },
  { n: 3, ground: 'lane', title: 'Bowl them out: defend 10', vs: 2, bowl: { balls: 6, wkts: 2 }, goal: { type: 'defend', runs: 10 }, batter: { skill: 0.3 } },
  { n: 4, ground: 'park', title: 'Chase 14 off 12', vs: 2, bat: { balls: 12, wkts: 3 }, goal: { type: 'score', runs: 14 }, bowler: { pace: 1 } },
  { n: 5, ground: 'park', title: 'Hit two sixes', vs: 3, bat: { balls: 12, wkts: 3 }, goal: { type: 'sixes', n: 2 }, bowler: { pace: 1, spin: 0.2 } },
  { n: 6, ground: 'park', title: 'Defend 15 off 12', vs: 3, bowl: { balls: 12, wkts: 3 }, goal: { type: 'defend', runs: 15 }, batter: { skill: 0.45 } },
  { n: 7, ground: 'club', title: 'A full match', vs: 1, bat: { balls: 12, wkts: 3 }, bowl: { balls: 12, wkts: 3 }, goal: { type: 'match' }, bowler: { pace: 1.1, spin: 0.3 }, batter: { skill: 0.5 } },
  { n: 8, ground: 'club', title: 'Spin chase: 18 off 12', vs: 2, bat: { balls: 12, wkts: 3 }, goal: { type: 'score', runs: 18 }, bowler: { pace: 0.9, spin: 0.8 } },
  { n: 9, ground: 'club', title: 'Swing: defend 16', vs: 3, bowl: { balls: 12, wkts: 3 }, goal: { type: 'defend', runs: 16 }, batter: { skill: 0.6 } },
  { n: 10, ground: 'stadium', title: 'The Lahore Cup Final', vs: 3, bat: { balls: 12, wkts: 3 }, bowl: { balls: 12, wkts: 3 }, goal: { type: 'match' }, bowler: { pace: 1.25, spin: 0.4, swing: 0.4 }, batter: { skill: 0.65 } },
];

// Little mode: 1 over each and smaller goals; Pro: quicker bowling
export function levelFor(n, mode = 'explorer') {
  const L = structuredClone(LEVELS[n - 1]); if (!L) return null;
  L.bowler = { pace: 1, spin: 0, swing: 0, ...(L.bowler || {}) }; L.batter = { skill: 0.4, ...(L.batter || {}) };
  if (mode === 'little') {
    for (const k of ['bat', 'bowl']) if (L[k]) L[k].balls = 6;
    if (L.goal.runs) L.goal.runs = Math.max(4, Math.round(L.goal.runs * 0.55));
    if (L.goal.n) L.goal.n = 1;
    L.bowler.pace *= 0.8; L.batter.skill *= 0.6;
  }
  if (mode === 'pro') { L.bowler.pace *= 1.15; L.bowler.swing = Math.max(L.bowler.swing, 0.3); L.batter.skill = Math.min(0.9, L.batter.skill + 0.1); }
  return L;
}

export const WINDOWS = { little: [0.1, 0.2, 0.3], explorer: [0.065, 0.13, 0.21], pro: [0.045, 0.095, 0.16] };

// a ball to bat against: line -1 (leg side), 0 (at the stumps), 1 (off side); length 0..1 (where it bounces)
export function makeBall(bowler, rnd = Math.random) {
  const line = rnd() < 0.5 ? 0 : rnd() < 0.5 ? -1 : 1;
  const spin = bowler.spin ? (rnd() - 0.5) * 2 * bowler.spin : 0, swing = bowler.swing ? (rnd() - 0.5) * 2 * bowler.swing : 0;
  return { line, length: 0.55 + rnd() * 0.25, spin, swing, time: 1.15 / bowler.pace * (0.9 + rnd() * 0.2), straight: line === 0 || Math.abs(line + spin + swing) < 0.5 };
}

// you swing the bat. err = seconds early (<0) or late (>0); null = you didn't swing.
// aim -1/0/1 (left, straight, right), loft = swiped up. safe = can't be out (Little, first balls).
export function shot({ err, aim = 0, loft = false, ball, mode = 'explorer', rnd = Math.random, safe = false }) {
  const [p, g, e] = WINDOWS[mode] || WINDOWS.explorer;
  const out = kind => safe ? { runs: 0, out: false, kind: 'saved', word: 'Phew! Not out!' } : { runs: 0, out: true, kind, word: kind === 'bowled' ? 'BOWLED!' : 'OUT! Caught!' };
  if (err == null || Math.abs(err) > e) {
    if (ball.straight) return out('bowled');
    return { runs: 0, out: false, kind: err == null ? 'left' : 'miss', word: err == null ? 'Well left.' : 'Missed it!' };
  }
  const a = Math.abs(err);
  // aiming the wrong way (pull a wide off-side ball to leg) makes a perfect shot only good
  const wrong = mode !== 'little' && Math.abs(aim - ball.line) >= 2;
  if (a <= p && !wrong) return loft ? { runs: 6, out: false, kind: 'six', word: 'CHAKKA! SIX!' } : { runs: 4, out: false, kind: 'four', word: 'CHAUKA! FOUR!' };
  if (a <= g || (a <= p && wrong)) {
    if (loft && mode !== 'little' && rnd() < (mode === 'pro' ? 0.4 : 0.25)) return { ...out('caught'), catch: true };
    const runs = rnd() < 0.5 ? 1 : 2;
    return { runs, out: false, kind: 'runs', word: runs === 1 ? 'One run!' : 'Two runs!' };
  }
  // an edge
  if (mode !== 'little' && rnd() < (mode === 'pro' ? 0.5 : 0.33)) return { ...out('caught'), catch: true, edge: true };
  return rnd() < 0.5 ? { runs: 1, out: false, kind: 'edge', word: 'An edge… one run!' } : { runs: 0, out: false, kind: 'dot', word: 'Dot ball.' };
}

// you bowl. acc 0..1 (line and length), type fast | spin | slow, last = your last ball type
export const TYPES = { fast: { icon: '💨', name: 'Fast', out: 0.06, runs: 0.6 }, spin: { icon: '🌀', name: 'Spin', out: 0.02, runs: 0 }, slow: { icon: '🐢', name: 'Slow', out: 0.03, runs: -0.3 } };
export function bowl({ acc, type = 'fast', last = null, batter = { skill: 0.4 }, rnd = Math.random }) {
  const T = TYPES[type] || TYPES.fast;
  const pOut = Math.max(0.02, Math.min(0.6, 0.04 + acc * acc * 0.42 + T.out + (last && last !== type ? 0.05 : 0) - batter.skill * 0.18));
  if (rnd() < pOut) return rnd() < 0.55 ? { runs: 0, out: true, kind: 'bowled', word: 'BOWLED HIM!' } : { runs: 0, out: false, kind: 'catch', catch: true, word: 'It’s in the air!' };
  // runs: a good ball goes for little; a bad one gets hit
  const bad = Math.max(0, Math.min(1, (1 - acc) * 0.9 + batter.skill * 0.35 + T.runs * 0.15 + (rnd() - 0.5) * 0.3));
  const runs = bad > 0.85 ? 6 : bad > 0.68 ? 4 : bad > 0.5 ? 2 : bad > 0.3 ? 1 : 0;
  return { runs, out: false, kind: runs >= 4 ? (runs === 6 ? 'six' : 'four') : runs ? 'runs' : 'dot', word: runs === 6 ? 'Six! Ouch.' : runs === 4 ? 'Four runs…' : runs ? `${runs} run${runs > 1 ? 's' : ''}.` : 'Dot ball! Shabash!' };
}
// a catch chance (when you bowl and they hit it up): did you tap in time?
export const caught = (tapped, mode) => tapped || mode === 'little';

// line marker x -1..1 (0 = at the stumps), length 0..1 along the pitch (from you to them)
export const GOOD_LENGTH = [0.62, 0.78];
export function accuracy(line, length) {
  const la = Math.max(0, 1 - Math.abs(line) * 1.4);
  const mid = (GOOD_LENGTH[0] + GOOD_LENGTH[1]) / 2, half = (GOOD_LENGTH[1] - GOOD_LENGTH[0]) / 2;
  const d = Math.max(0, Math.abs(length - mid) - half), le = Math.max(0, 1 - d * 4);
  return Math.round((la * 0.5 + le * 0.5) * 100) / 100;
}

export function innings({ balls, wkts, target = null }) { return { runs: 0, wkts: 0, balls: 0, maxBalls: balls, maxWkts: wkts, target, fours: 0, sixes: 0, log: [] }; }
export function addBall(inn, r) {
  inn.balls++; inn.runs += r.runs || 0;
  if (r.out) inn.wkts++;
  if (r.runs === 4) inn.fours++; if (r.runs === 6) inn.sixes++;
  inn.log.push(r.out ? 'W' : String(r.runs || 0));
  return inn;
}
export const over = inn => inn.balls >= inn.maxBalls || inn.wkts >= inn.maxWkts || (inn.target != null && inn.runs >= inn.target);
export const oversText = inn => `${Math.floor(inn.balls / 6)}.${inn.balls % 6}`;

// did your batting reach the goal already? (ends the innings early)
export function batGoalMet(L, inn) {
  const g = L.goal;
  if (g.type === 'score') return inn.runs >= g.runs;
  if (g.type === 'fours') return inn.fours >= g.n;
  if (g.type === 'sixes') return inn.sixes >= g.n;
  return false;
}
// the target the other side chases when you bowl
export const bowlTarget = (L, myRuns) => L.goal.type === 'defend' ? L.goal.runs : myRuns + 1;

// the result: { won, tie, stars }
export function result(L, bat, bowled) {
  const g = L.goal;
  let won = false, tie = false, stars = 0;
  if (g.type === 'score') { won = bat.runs >= g.runs; stars = !won ? 0 : bat.wkts === 0 || bat.runs >= g.runs * 1.4 ? 3 : bat.balls < bat.maxBalls || bat.runs >= g.runs * 1.15 ? 2 : 1; }
  else if (g.type === 'fours' || g.type === 'sixes') { const n = g.type === 'fours' ? bat.fours : bat.sixes; won = n >= g.n; stars = !won ? 0 : n >= g.n + 1 || bat.wkts === 0 ? 3 : 2; }
  else if (g.type === 'defend') { won = bowled.runs < g.runs; stars = !won ? 0 : bowled.runs <= g.runs * 0.5 || bowled.wkts >= bowled.maxWkts ? 3 : bowled.runs <= g.runs * 0.75 ? 2 : 1; }
  else { tie = bowled.runs === bat.runs; won = bowled.runs < bat.runs; const m = bat.runs - bowled.runs; stars = !won ? 0 : m >= 8 || bowled.wkts >= bowled.maxWkts ? 3 : m >= 4 ? 2 : 1; }
  return { won, tie, stars };
}
export const unlocked = (won, n) => n === 1 || won.includes(n - 1);

// ⚡ a quick match on any ground: 'match' (a full match, you pick bat or bowl first),
// 'bat' (batting practice: score 12) or 'bowl' (bowling practice: defend 12)
export function quickLevel(kind = 'match', ground = 'park', mode = 'explorer') {
  const L = { n: 0, quick: kind, ground, title: { match: 'Quick match', bat: 'Batting practice', bowl: 'Bowling practice' }[kind], vs: 1 + Math.floor(Math.random() * 3),
    bowler: { pace: 1, spin: 0.3 }, batter: { skill: 0.45 } };
  if (kind !== 'bowl') L.bat = { balls: mode === 'little' ? 6 : 12, wkts: 3 };
  if (kind !== 'bat') L.bowl = { balls: mode === 'little' ? 6 : 12, wkts: 3 };
  L.goal = kind === 'bat' ? { type: 'score', runs: mode === 'little' ? 6 : 12 } : kind === 'bowl' ? { type: 'defend', runs: mode === 'little' ? 8 : 12 } : { type: 'match' };
  if (mode === 'pro') L.bowler = { pace: 1.2, spin: 0.4, swing: 0.3 };
  return L;
}
// the target for an innings, given what is already played (you can bat first OR bowl first)
export function targetFor(L, phase, bat, bowled) {
  if (phase === 'bat') return L.goal.type === 'score' ? L.goal.runs : bowled ? bowled.runs + 1 : null;
  return L.goal.type === 'defend' ? L.goal.runs : bat ? bat.runs + 1 : null;
}
