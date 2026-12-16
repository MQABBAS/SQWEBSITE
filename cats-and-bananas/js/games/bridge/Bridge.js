// ✏️ Doodle Bridge: the rules and the levels. Your hero walks by themselves; you draw lines
// for them to walk on. Pencil lines are solid, 🩷 bouncy lines spring them up high. Walls turn
// them around. Reach the 🍌, grab the ⭐, and use as little ink as you can.
// Pure maths (no drawing), so every level can be checked in Node with its own solution.

export const W = 960, H = 540, R = 16;          // the level is 960×540; the hero is a circle of radius 16
export const INK_R = 4;                          // drawn lines are this thick (radius)
const WALK = 0.5;
const BOING = 960;                               // 🩷 bounce speed (scaled so every world bounces the same height)
const STEP = 12;                                 // the hero steps up little ledges this high                                // walkable if the ground faces up at least this much

// blocks: [x, y, w, h] (solid), spikes: [x, y, w] (y is their base), worlds set the look + gravity
export const WORLDS = [
  { id: 'meadow', name: 'Banana Meadow', icon: '🌼', g: 1500, speed: 150, sky: ['#8FD3FF', '#E2F5FF'], ground: '#8ED66B', soil: '#B9824E' },
  { id: 'lahore', name: 'Lahore Rooftops', icon: '🕌', g: 1500, speed: 150, sky: ['#FFC48A', '#FFF0D6'], ground: '#E9B872', soil: '#C47A4A' },
  { id: 'moon', name: 'The Moon', icon: '🌙', g: 560, speed: 130, sky: ['#1D2A5A', '#4A4F8A'], ground: '#D9D6E8', soil: '#A9A4C4' },
  { id: 'cube', name: 'Cubehaven', icon: '🧱', g: 1500, speed: 150, sky: ['#9FE3C9', '#EAFBF3'], ground: '#7CC95A', soil: '#9A6738' },
];

// sol: a line drawing that solves the level (used for hints and to test every level)
// solB: bouncy lines in the solution
export const LEVELS = [
  // ---------- 🌼 Banana Meadow ----------
  { id: 'm1', world: 0, name: 'First bridge', start: [60, 404], goal: [880, 390], star: [480, 392], ink: 520, par: 300,
    blocks: [[0, 420, 360, 120], [600, 420, 360, 120]], hint: 'Draw a line across the gap!',
    sol: [[[340, 420], [620, 420]]] },
  { id: 'm2', world: 0, name: 'Up we go', start: [60, 404], goal: [880, 270], star: [430, 338], ink: 520, par: 360,
    blocks: [[0, 420, 300, 120], [560, 300, 400, 240]], hint: 'Make a ramp up to the high ground.',
    sol: [[[280, 420], [580, 300]]] },
  { id: 'm3', world: 0, name: 'Down the slide', start: [60, 204], goal: [880, 410], star: [470, 312], ink: 560, par: 440,
    blocks: [[0, 220, 300, 320], [640, 440, 320, 100]], hint: 'A slide down is fun too!',
    sol: [[[290, 220], [650, 440]]] },
  { id: 'm4', world: 0, name: 'Turn around', start: [620, 424], goal: [120, 230], star: [880, 420], ink: 520, par: 400,
    blocks: [[0, 440, 960, 100], [0, 260, 250, 30], [940, 0, 20, 440]], hint: 'Walls turn you around. Build a ramp on the way back!',
    sol: [[[580, 440], [240, 262]]] },
  { id: 'm5', world: 0, name: 'Two gaps', start: [60, 404], goal: [880, 390], star: [640, 392], ink: 420, par: 360,
    blocks: [[0, 420, 250, 120], [400, 420, 160, 120], [710, 420, 250, 120]], hint: 'Two little bridges!',
    sol: [[[240, 420], [410, 420]], [[550, 420], [720, 420]]] },
  { id: 'm6', world: 0, name: 'Over the hill', start: [60, 424], goal: [880, 410], star: [480, 170], ink: 520, par: 420,
    blocks: [[0, 440, 960, 100], [420, 200, 120, 240]], hint: 'Too tall to climb. Build a ramp over it!',
    sol: [[[100, 440], [430, 202]]] },
  // ---------- 🕌 Lahore Rooftops ----------
  { id: 'l1', world: 1, name: 'Rooftop hop', start: [60, 284], goal: [880, 230], star: [640, 280], ink: 520, par: 400,
    blocks: [[0, 300, 220, 240], [360, 340, 200, 200], [720, 260, 240, 280]], hint: 'Hop from roof to roof.',
    sol: [[[210, 300], [370, 340]], [[550, 340], [730, 260]]] },
  { id: 'l2', world: 1, name: 'Big steps', start: [40, 424], goal: [880, 230], star: [560, 260], ink: 800, par: 640,
    blocks: [[0, 440, 300, 100], [300, 380, 160, 160], [460, 320, 160, 220], [620, 260, 340, 280]], hint: 'The steps are too tall. One long ramp!',
    sol: [[[76, 440], [640, 228]]] },
  { id: 'l3', world: 1, name: 'Low pillar', start: [60, 384], goal: [880, 370], star: [500, 438], ink: 560, par: 470,
    blocks: [[0, 400, 300, 140], [470, 470, 60, 70], [700, 400, 260, 140]], hint: 'Dip down to the pillar and back up.',
    sol: [[[290, 400], [500, 466], [710, 400]]] },
  { id: 'l4', world: 1, name: 'Wrong way!', start: [300, 424], goal: [60, 410], star: [620, 420], ink: 300, par: 90,
    blocks: [[0, 440, 960, 100]], hint: 'Your banana is behind you. Draw a wall!',
    sol: [[[690, 440], [690, 360]]] },
  { id: 'l5', world: 1, name: 'Catch me!', start: [60, 144], goal: [880, 410], star: [400, 280], ink: 720, par: 620,
    blocks: [[0, 160, 200, 380], [700, 440, 260, 100]], hint: 'Catch your hero before they fall!',
    sol: [[[190, 160], [720, 440]]] },
  { id: 'l6', world: 1, name: 'Mind your head', start: [60, 424], goal: [880, 410], star: [480, 290], ink: 520, par: 280,
    blocks: [[0, 440, 960, 100], [450, 320, 60, 120], [300, 0, 400, 240]], hint: 'Squeeze under the arch!',
    sol: [[[250, 440], [452, 322]]] },
  // ---------- 🌙 The Moon ----------
  { id: 'n1', world: 2, name: 'Crater', start: [60, 364], goal: [880, 350], star: [480, 470], ink: 400, par: 220,
    blocks: [[0, 380, 300, 160], [300, 500, 360, 40], [660, 380, 300, 160]], hint: 'Get out of the crater!',
    sol: [[[520, 500], [670, 380]]] },
  { id: 'n2', world: 2, name: 'Floating rocks', start: [60, 384], goal: [880, 230], star: [610, 330], ink: 640, par: 560,
    blocks: [[0, 400, 200, 140], [330, 300, 100, 30], [560, 360, 100, 30], [790, 260, 170, 30]], hint: 'Join the floating rocks.',
    sol: [[[190, 400], [340, 300]], [[420, 300], [570, 360]], [[650, 360], [800, 260]]] },
  { id: 'n3', world: 2, name: 'Moon walk', start: [60, 444], goal: [880, 170], star: [600, 262], ink: 700, par: 580,
    blocks: [[0, 460, 960, 80], [760, 200, 200, 30]], hint: 'A long ramp to the high rock.',
    sol: [[[260, 460], [770, 202]]] },
  { id: 'n4', world: 2, name: 'Space slide', start: [60, 124], goal: [880, 470], star: [560, 360], ink: 760, par: 640,
    blocks: [[0, 140, 160, 400], [480, 340, 60, 200], [720, 500, 240, 40]], hint: 'Slide down, past the moon rock.',
    sol: [[[150, 140], [482, 336]], [[538, 340], [730, 500]]] },
  { id: 'n5', world: 2, name: 'Up and over', start: [60, 444], goal: [880, 430], star: [480, 120], ink: 760, par: 600,
    blocks: [[0, 460, 960, 80], [440, 160, 80, 300]], hint: 'The tallest moon rock!',
    sol: [[[80, 460], [442, 162]]] },
  { id: 'n6', world: 2, name: 'Bounce back', start: [760, 444], goal: [80, 230], star: [880, 440], ink: 600, par: 480,
    blocks: [[0, 460, 960, 80], [0, 260, 220, 30], [940, 0, 20, 460]], hint: 'Go right, turn, and climb on the way back.',
    sol: [[[640, 460], [212, 262]]] },
  // ---------- 🧱 Cubehaven (bouncy lines!) ----------
  { id: 'c1', world: 3, name: 'Boing!', start: [60, 364], goal: [880, 350], star: [470, 170], ink: 140, par: 110, bouncy: true,
    blocks: [[0, 380, 300, 160], [500, 380, 460, 160]], hint: 'Not enough ink for a bridge… try a 🩷 bouncy line in the gap!',
    sol: [], solB: [[[330, 480], [430, 480]]] },
  { id: 'c2', world: 3, name: 'Spiky floor', start: [60, 404], goal: [880, 390], star: [480, 360], ink: 520, par: 380,
    blocks: [[0, 420, 960, 120]], spikes: [[380, 420, 200]], hint: 'Don\'t touch the spikes! Build over them.',
    sol: [[[300, 420], [380, 390], [580, 390], [660, 420]]] },
  { id: 'c3', world: 3, name: 'Spring up', start: [60, 444], goal: [880, 170], star: [540, 150], ink: 260, par: 160, bouncy: true,
    blocks: [[0, 460, 960, 80], [620, 200, 340, 260]], hint: 'Bounce up onto the high block!',
    sol: [], solB: [[[500, 456], [580, 456]]] },
  { id: 'c4', world: 3, name: 'Spike pit', start: [60, 364], goal: [880, 350], star: [480, 350], ink: 560, par: 470,
    blocks: [[0, 380, 260, 160], [260, 500, 440, 40], [700, 380, 260, 160]], spikes: [[260, 500, 440]], hint: 'A long bridge over the spike pit.',
    sol: [[[250, 380], [710, 380]]] },
  { id: 'c5', world: 3, name: 'Bounce & bridge', start: [60, 364], goal: [880, 230], star: [620, 290], ink: 420, par: 380, bouncy: true,
    blocks: [[0, 380, 260, 160], [740, 260, 220, 280]], spikes: [[260, 540, 480]], hint: 'Bounce up, then a bridge to the tall block.',
    sol: [[[480, 300], [750, 262]]], solB: [[[290, 480], [390, 480]]] },
  { id: 'c6', world: 3, name: 'Grand finale', start: [60, 204], goal: [880, 210], star: [480, 470], ink: 900, par: 760, bouncy: true,
    blocks: [[0, 220, 200, 320], [380, 500, 200, 40], [780, 240, 180, 300]], spikes: [[200, 540, 180], [580, 540, 200]], hint: 'Slide down, bounce up, cross over!',
    sol: [[[190, 220], [400, 498]]], solB: [[[578, 500], [680, 526]]] },
];
export const levelById = id => LEVELS.find(l => l.id === id);
export const levelIndex = id => LEVELS.findIndex(l => l.id === id);

// ---------- ink ----------
export const strokeLen = p => { let n = 0; for (let i = 1; i < p.length; i++) n += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return n; };
export const inkUsed = lines => lines.reduce((a, l) => a + strokeLen(l.p), 0);
// tidy a freshly drawn line: drop points closer than 6 px, keep corners
export function tidyLine(p) {
  if (p.length < 2) return p;
  const out = [p[0]];
  for (let i = 1; i < p.length; i++) { const q = out[out.length - 1]; if (Math.hypot(p[i][0] - q[0], p[i][1] - q[1]) >= 6 || i === p.length - 1) out.push(p[i]); }
  if (out.length > 2 && Math.hypot(out[out.length - 1][0] - out[out.length - 2][0], out[out.length - 1][1] - out[out.length - 2][1]) < 3) out.splice(out.length - 2, 1);
  return out;
}

// ---------- the run ----------
// lines: [{ p: [[x, y]…], bouncy }]
export function makeRun(level, lines, mode = 'explorer') {
  const Wd = WORLDS[level.world];
  const segs = [];
  for (const l of lines) for (let i = 1; i < l.p.length; i++) segs.push({ ax: l.p[i - 1][0], ay: l.p[i - 1][1], bx: l.p[i][0], by: l.p[i][1], bouncy: !!l.bouncy });
  return {
    level, segs, g: Wd.g, speed: Wd.speed, boingV: BOING * Math.sqrt(Wd.g / 1500),
    x: level.start[0], y: level.start[1], vx: 0, vy: 0, dir: level.dir || 1, t: 0,
    ground: null, turnCD: 0, star: false, state: 'run', why: null, boing: 0, bounced: 0, airT: 0,
  };
}

function closestOnSeg(px, py, s) {
  const dx = s.bx - s.ax, dy = s.by - s.ay, L2 = dx * dx + dy * dy || 1;
  const k = Math.max(0, Math.min(1, ((px - s.ax) * dx + (py - s.ay) * dy) / L2));
  return [s.ax + dx * k, s.ay + dy * k];
}
function closestOnRect(px, py, [x, y, w, h]) {
  return [Math.max(x, Math.min(x + w, px)), Math.max(y, Math.min(y + h, py))];
}

const DT = 1 / 240;
export function stepRun(r, dt) {
  if (r.state !== 'run') return r;
  let left = Math.min(dt, 0.05);
  while (left > 1e-9 && r.state === 'run') { const h = Math.min(DT, left); sub(r, h); left -= h; }
  return r;
}

function sub(r, dt) {
  const L = r.level;
  r.t += dt; r.turnCD -= dt; r.boing -= dt;
  r.vy += r.g * dt;
  // walking: on the ground, move along it at walking speed
  if (r.ground) {
    const [nx, ny] = r.ground, tx = -ny * r.dir, ty = nx * r.dir;   // along the ground, the way we face
    const vt = r.vx * tx + r.vy * ty, want = r.speed;
    const dv = Math.max(-1800 * dt, Math.min(1800 * dt, want - vt));
    r.vx += tx * dv; r.vy += ty * dv;
  }
  r.x += r.vx * dt; r.y += r.vy * dt;
  // collisions
  let ground = null;
  for (let it = 0; it < 3; it++) {
    const hits = [];
    for (const b of L.blocks) { const c = closestOnRect(r.x, r.y, b); hits.push([c, 0, false]); }
    for (const s of r.segs) hits.push([closestOnSeg(r.x, r.y, s), INK_R, s.bouncy, s]);
    let any = false;
    for (const [[cx, cy], th, bouncy, seg] of hits) {
      let dx = r.x - cx, dy = r.y - cy, d = Math.hypot(dx, dy);
      const pen = R + th - d;
      if (pen <= 0) continue;
      any = true;
      if (d < 1e-6) { dx = 0; dy = -1; d = 1; }
      const nx = dx / d, ny = dy / d;
      let sx = 0, sy = 0;
      if (bouncy) { sx = -(seg.by - seg.ay); sy = seg.bx - seg.ax; const sl = Math.hypot(sx, sy) || 1; sx /= sl; sy /= sl; if (sx * nx + sy * ny < 0) { sx = -sx; sy = -sy; } }
      if (bouncy && sy < 0.2) {
        // 🩷 boing: always the same big spring, pushed the way the line faces (the underside is just solid)
        r.x += nx * pen; r.y += ny * pen;
        if (Math.abs(sx) > 0.8) { r.dir = sx > 0 ? 1 : -1; r.vx = r.dir * r.speed; r.turnCD = 0.25; continue; }
        if (r.boing <= 0) r.bounced++;
        r.vy = sy * r.boingV; r.vx = r.dir * r.speed + sx * r.boingV * 0.5; r.boing = 0.15;
        continue;
      }
      if (ny >= -WALK && cy > r.y + 2 && r.y - (cy - Math.sqrt(Math.max(0, (R + th) ** 2 - dx * dx))) <= STEP && Math.abs(dx) < R + th) {
        r.y = cy - Math.sqrt((R + th) ** 2 - dx * dx) - 0.01; if (r.vy > 0) r.vy = 0; if (!ground) ground = [0, -1];
        continue;
      }
      r.x += nx * pen; r.y += ny * pen;
      const vn = r.vx * nx + r.vy * ny;
      if (vn < 0) { r.vx -= vn * nx; r.vy -= vn * ny; }
      if (ny < -WALK) { if (!ground || ny < ground[1]) ground = [nx, ny]; }
      else if (Math.abs(nx) > 0.75 && nx * r.dir < 0 && r.turnCD <= 0) {
        // walked into a wall: turn around
        r.dir = -r.dir; r.turnCD = 0.25;
      }
    }
    if (!any) break;
  }
  r.ground = r.boing > 0 ? null : ground;
  // pushing against something we can't climb (like the underside of a line): give up and turn around
  if (r.ground && r.vx * r.dir < r.speed * 0.25) { r.stuckT = (r.stuckT || 0) + dt; if (r.stuckT > 0.35 && r.turnCD <= 0) { r.dir = -r.dir; r.turnCD = 0.25; r.stuckT = 0; } } else r.stuckT = 0;
  if (!r.ground) r.airT += dt; else r.airT = 0;
  // ⭐, 🍌, spikes, falling off
  if (L.star && !r.star && Math.hypot(r.x - L.star[0], r.y - L.star[1]) < R + 14) r.star = true;
  if (Math.hypot(r.x - L.goal[0], r.y - L.goal[1]) < R + 22) { r.state = 'win'; return; }
  for (const [sx, sy, sw] of L.spikes || []) if (r.x + R * 0.7 > sx && r.x - R * 0.7 < sx + sw && r.y + R > sy - 18 && r.y - R < sy) { r.state = 'fail'; r.why = 'spikes'; return; }
  if (r.y > H + 40 || r.x < -60 || r.x > W + 60) { r.state = 'fail'; r.why = 'fell'; return; }
  if (r.t > 30) { r.state = 'fail'; r.why = 'stuck'; }
}

// play a whole level without drawing (for tests and the hint check)
export function simulate(level, lines, mode = 'explorer', max = 30) {
  const r = makeRun(level, lines, mode);
  while (r.state === 'run' && r.t < max) stepRun(r, 1 / 60);
  return r;
}
export const solutionLines = level => [...(level.sol || []).map(p => ({ p, bouncy: false })), ...(level.solB || []).map(p => ({ p, bouncy: true }))];

// ⭐ stars for a finished level: 1 for the banana, +1 for the star, +1 for using par ink or less
export const starsFor = (r, ink, level) => (r.state === 'win' ? 1 + (r.star ? 1 : 0) + (ink <= level.par ? 1 : 0) : 0);
// ink allowance by age mode
export const inkFor = (level, mode) => Math.round(level.ink * (mode === 'little' ? 1.5 : 1));
