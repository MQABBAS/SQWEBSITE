// 🏁 Banana Hill Rally: a tiny 2D car physics engine, written for this game.
// A car is a body (a box that can tip and spin) plus wheels on springy suspension.
// Pure maths, no drawing, so it can be tested on its own.
//
// Screen-style axes: x right, y DOWN, angles turn clockwise.
// A wheel spinning with positive ω rolls the car to the RIGHT.

const cross = (ax, ay, bx, by) => ax * by - ay * bx;

// spec (built by Vehicle.js from data/rally.json):
// { w, h, mass, wheels: [{ lx, ly, r, drive }], rest, travel, k, damp, torque, maxW, mu, air,
//   head: { lx, ly, r }, wheelMass }
export function makeCar(spec, x, y) {
  const m = spec.mass || 1;
  const car = {
    spec,
    x, y, a: 0, vx: 0, vy: 0, w: 0,
    m, I: m * (spec.w * spec.w + spec.h * spec.h) / 12 * (spec.inertiaMul || 1),
    wheels: spec.wheels.map(d => {
      const wm = spec.wheelMass || 0.15;
      return { ...d, x: x + d.lx, y: y + d.ly + spec.rest, vx: 0, vy: 0, spin: 0, om: 0, m: wm, I: 0.5 * wm * d.r * d.r, touch: false, surf: null, load: 0, comp: 0 };
    }),
    corners: spec.corners || [[-spec.w / 2, -spec.h / 2], [spec.w / 2, -spec.h / 2], [spec.w / 2, spec.h / 2], [-spec.w / 2, spec.h / 2]],
    touching: 0, bodyTouch: false, headHit: false, slip: 0,
  };
  return car;
}

// local → world point on the body
function toWorld(c, lx, ly) {
  const cs = Math.cos(c.a), sn = Math.sin(c.a);
  return [c.x + lx * cs - ly * sn, c.y + lx * sn + ly * cs];
}

// push the body at world point (px, py) with impulse (jx, jy)
function bodyImpulse(c, px, py, jx, jy) {
  c.vx += jx / c.m; c.vy += jy / c.m;
  c.w += cross(px - c.x, py - c.y, jx, jy) / c.I;
}

// how fast the body moves at a world point
function bodyVel(c, px, py) {
  const rx = px - c.x, ry = py - c.y;
  return [c.vx - c.w * ry, c.vy + c.w * rx];
}

// how many wheels are on the ground right now
export const onGround = c => c.wheels.some(w => w.touch);

// input: { gas: 0..1, brake: 0..1, boost: bool }
// env:   { terrain, g, grip(surf) → multiplier, bounce(surf) → restitution, onHead() }
export function stepCar(c, input, dt, env) {
  const S = c.spec, T = env.terrain, g = env.g;
  const cs = Math.cos(c.a), sn = Math.sin(c.a);
  const ux = -sn, uy = cs;          // suspension axis (car's "down")
  const nx = cs, ny = sn;           // car's "forward"

  // 1. gravity
  c.vy += g * dt;
  for (const w of c.wheels) w.vy += g * dt;

  // 2. springy suspension (spring + damper along the car's down axis)
  for (const w of c.wheels) {
    const [px, py] = toWorld(c, w.lx, w.ly);
    const rx = w.x - px, ry = w.y - py;
    const d = rx * ux + ry * uy;
    const [bvx, bvy] = bodyVel(c, px, py);
    const dvu = (w.vx - bvx) * ux + (w.vy - bvy) * uy;
    const F = -S.k * (d - S.rest) - S.damp * dvu;     // force on the wheel along u
    const jx = F * ux * dt, jy = F * uy * dt;
    w.vx += jx / w.m; w.vy += jy / w.m;
    bodyImpulse(c, px, py, -jx, -jy);
    w.comp = (S.rest - d) / S.travel;
  }

  // 3. keep wheels on their axles: no sideways wobble, and a hard stop at the end of the springs
  for (let it = 0; it < 4; it++) {
    for (const w of c.wheels) {
      const [px, py] = toWorld(c, w.lx, w.ly);
      const rx = px - c.x, ry = py - c.y;
      const ex = w.x - px, ey = w.y - py;
      const [bvx, bvy] = bodyVel(c, px, py);
      const dvx = w.vx - bvx, dvy = w.vy - bvy;
      // sideways (along forward axis): rigid
      {
        const e = ex * nx + ey * ny;
        const rn = cross(rx, ry, nx, ny);
        const K = 1 / w.m + 1 / c.m + rn * rn / c.I;
        const j = -((dvx * nx + dvy * ny) + 0.25 * e / dt) / K;
        w.vx += j * nx / w.m; w.vy += j * ny / w.m;
        bodyImpulse(c, px, py, -j * nx, -j * ny);
      }
      // spring travel limits
      const d = ex * ux + ey * uy;
      const lo = S.rest - S.travel, hi = S.rest + S.travel;
      if (d < lo || d > hi) {
        const [bvx2, bvy2] = bodyVel(c, px, py);
        const dvu = (w.vx - bvx2) * ux + (w.vy - bvy2) * uy;
        const err = d < lo ? d - lo : d - hi;
        if ((d < lo && dvu < 0) || (d > hi && dvu > 0) || Math.abs(err) > 2) {
          const ru = cross(rx, ry, ux, uy);
          const K = 1 / w.m + 1 / c.m + ru * ru / c.I;
          const j = -(dvu + 0.2 * err / dt) / K;
          w.vx += j * ux / w.m; w.vy += j * uy / w.m;
          bodyImpulse(c, px, py, -j * ux, -j * uy);
        }
      }
    }
  }

  // 4. engine, brakes and (in the air) tipping control
  const gas = input.gas || 0, brake = input.brake || 0;
  const driven = c.wheels.filter(w => w.drive);
  const grounded = onGround(c);
  const fwd = c.vx * nx + c.vy * ny;
  // on a steep uphill the engine lifts the nose less, so hills stay climbable; on the flat it lifts a lot
  const rear = c.wheels[0], up = Math.atan2(T.height(rear.x - 8) - T.height(rear.x + 8), 16);
  const hill = Math.max(0.25, Math.min(1, 1 - Math.max(0, up) / 0.55));
  const gScale = Math.max(0.35, Math.min(1, g / 1200));
  // a gentle launch: the engine's push-back starts soft and grows over the first second of gas,
  // so pressing gas from a standstill doesn't flip you straight away (long holds still do!)
  const launch = gas > 0 ? Math.min(1, 0.3 + (c.gasT || 0) * 0.7) : 1;
  for (const w of driven) {
    let tq = 0;
    if (gas > 0) tq = S.torque * gas * Math.max(0, 1 - w.om / S.maxW);
    if (brake > 0) {
      if (w.om > 2 && fwd > 20) tq = -Math.sign(w.om) * S.torque * 2.2 * brake;          // slow down
      else tq = -S.torque * 0.6 * brake * Math.max(0, 1 + w.om / (S.maxW * 0.4));      // reverse, gently
    }
    tq /= driven.length;
    w.om += tq / w.I * dt;
    c.w -= tq / c.I * dt * (S.kick ?? 1) * gScale * hill * (tq > 0 ? launch : 1);   // the engine pushes back on the car: wheelies! (gentler on the Moon)
  }
  // 🏁 THE GAS RULE: hold gas and the car stays level for a while, then the nose starts to climb.
  //   flat ground: about 3.5 s of held gas, then the front wheel lifts more and more (keep holding → flip → bonk!)
  //   uphill: the hill already leans you back, so the steeper it is the sooner it tips (down to about 2 s)
  //   downhill: the nose stays down, no lift at all
  // let go of the gas for a moment and the timer winds back down.
  const sl = slopeAt(T, c.x);
  const limit = holdLimit(sl);
  const downK = sl < 0 ? Math.max(0, Math.min(1, 1 + sl / 0.14)) : 1;
  c.gasT = gas > 0.5 ? (c.gasT || 0) + dt : Math.max(0, (c.gasT || 0) - dt * 10);
  c.holdLimit = limit;
  const over = Math.max(0, c.gasT - limit);
  const build = Math.min(2, over * 0.8) * downK;
  const gripping = driven.some(w => w.touch);
  if (gas > 0 && gripping) c.w -= ((S.tilt ?? 0) * (1 + build) * launch + 6 * build) * gas * dt * gScale * hill;
  // until the time is up, the car hugs the ground: if the nose pokes up it is pulled gently back down
  const steady = (over > 0 ? Math.max(0, 1 - over / 0.5) : 1) * (gas > 0 ? 1 : 0);
  const hug = Math.max(steady, gas > 0 ? 1 - downK : 0);
  if (hug > 0 && rear.touch && !c.lavaT) {
    const front = c.wheels[c.wheels.length - 1];
    const gAng = Math.atan2(T.height(front.x) - T.height(rear.x), Math.max(1, front.x - rear.x));
    const rel = gAng - c.a;                       // > 0 means the nose is above the ground line
    if (rel > 0.1) { c.w += (rel - 0.1) * 55 * hug * dt; if (c.w < 0) c.w *= 1 - 9 * hug * dt; }
  }
  if (!grounded) {
    const air = S.air * (gas - brake);
    c.w -= air * dt;
  }
  // 🚀 boost: a push forward along the car
  if (input.boost) { c.vx += nx * S.boost * dt; c.vy += ny * S.boost * dt; }

  // 5. wheels touching the ground: bounce + grip
  c.slip = 0;
  for (const w of c.wheels) {
    const hit = T.contact(w.x, w.y, w.r);
    w.touch = !!hit;
    w.surf = hit?.surf || null;
    w.load = 0;
    if (!hit) continue;
    const { nx: gx, ny: gy } = hit;
    if (hit.depth > 0) { w.x += gx * hit.depth; w.y += gy * hit.depth; }   // out of the ground
    const vn = w.vx * gx + w.vy * gy;
    let jn = 0;
    if (vn < 0) {
      const e = env.bounce?.(hit.surf) ?? 0.05;
      jn = -(1 + e) * vn * w.m;
      w.vx += jn * gx / w.m; w.vy += jn * gy / w.m;
    }
    if (hit.surf === 'lava' && !(c.lavaT > 0)) {
      // boing! hot hot hot: the lava bounces the whole car up and over the pool
      c.lavaT = 1.1;
      const up = Math.min(-560, c.vy - 560), fx = Math.max(c.vx, 330);
      c.vy = up; c.vx = fx; c.w *= 0.3;
      for (const q of c.wheels) { q.vy = up; q.vx = fx; }
      env.onLava?.();
    }
    w.load = jn;
    // grip: the tyre's contact point wants to move with the ground
    const tx = -gy, ty = gx;                              // along the ground, to the right
    const rcx = -gx * w.r, rcy = -gy * w.r;               // centre → contact point
    const cvx = w.vx - w.om * rcy, cvy = w.vy + w.om * rcx;
    const vt = cvx * tx + cvy * ty;
    const rt = cross(rcx, rcy, tx, ty);
    const K = 1 / w.m + rt * rt / w.I;
    let jt = -vt / K;
    const mu = S.mu * (env.grip?.(hit.surf) ?? 1);
    const lim = mu * Math.max(jn, w.m * g * dt * 0.5);
    if (Math.abs(jt) > lim) { c.slip = Math.max(c.slip, Math.abs(vt)); jt = Math.sign(jt) * lim; }
    w.vx += jt * tx / w.m; w.vy += jt * ty / w.m;
    w.om += rt * jt / w.I;
  }

  // 6. the car's own body (and the driver's head!) bumping the ground
  c.bodyTouch = false; c.headHit = false;
  const pts = c.corners.map(([lx, ly]) => [lx, ly, 3]);
  if (S.head) pts.push([S.head.lx, S.head.ly, S.head.r, true]);
  for (const [lx, ly, r, isHead] of pts) {
    const [px, py] = toWorld(c, lx, ly);
    const hit = T.contact(px, py, r, 0);
    if (!hit) continue;
    if (isHead) c.headHit = true; else c.bodyTouch = true;
    const { nx: gx, ny: gy } = hit;
    c.x += gx * hit.depth * 0.8; c.y += gy * hit.depth * 0.8;
    for (const w of c.wheels) { w.x += gx * hit.depth * 0.8; w.y += gy * hit.depth * 0.8; }
    const [vx, vy] = bodyVel(c, px, py);
    const vn = vx * gx + vy * gy;
    if (vn < 0) {
      const rn = cross(px - c.x, py - c.y, gx, gy);
      const K = 1 / c.m + rn * rn / c.I;
      const jn = -(1.1 * vn) / K;
      bodyImpulse(c, px, py, jn * gx, jn * gy);
      // scrape along the ground
      const tx = -gy, ty = gx;
      const [vx2, vy2] = bodyVel(c, px, py);
      const vt = vx2 * tx + vy2 * ty;
      const rt = cross(px - c.x, py - c.y, tx, ty);
      const Kt = 1 / c.m + rt * rt / c.I;
      let jt = -vt / Kt;
      const lim = 0.5 * jn;
      if (Math.abs(jt) > lim) jt = Math.sign(jt) * lim;
      bodyImpulse(c, px, py, jt * tx, jt * ty);
    }
  }
  if (c.headHit) env.onHead?.();

  // 7. a little air and rolling drag, then move everything
  const drag = 1 - 0.04 * dt;
  c.vx *= drag; c.vy *= drag; c.w *= 1 - (grounded ? 0.6 : 0.25) * dt;
  if (c.w > 7) c.w = 7; else if (c.w < -7) c.w = -7;
  c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt;
  for (const w of c.wheels) {
    w.om *= 1 - (gas || brake ? 0.05 : 0.35) * dt;
    w.x += w.vx * dt; w.y += w.vy * dt; w.spin += w.om * dt;
  }
  if (c.lavaT > 0) { c.lavaT -= dt; c.w += (-c.a * 6 - c.w) * Math.min(1, dt * 8); }   // the lava hop keeps you level, no flips
  c.touching = c.wheels.reduce((n, w) => n + (w.touch ? 1 : 0), 0);
}

// how steep the ground is under the car (radians, > 0 = uphill to the right)
export function slopeAt(T, x) { return Math.atan2(T.height(x - 48) - T.height(x + 48), 96); }
// how long you can hold the gas before the nose starts to lift
export const HOLD_FLAT = 3.5;
export const holdLimit = sl => (sl > 0 ? HOLD_FLAT - 1.5 * Math.min(1, sl / 0.45) : HOLD_FLAT);

// put the car back on its wheels (calm mode, or "flip me!")
export function rightCar(c, terrain) {
  const y = terrain.height(c.x);
  const S = c.spec;
  c.a = Math.atan2(terrain.height(c.x + 30) - terrain.height(c.x - 30), 60);
  c.y = y - S.rest - Math.max(...c.wheels.map(w => w.ly + w.r)) - 10;
  c.vx = c.vy = c.w = 0;
  const cs = Math.cos(c.a), sn = Math.sin(c.a);
  for (const w of c.wheels) {
    const ly = w.ly + S.rest;
    w.x = c.x + w.lx * cs - ly * sn; w.y = c.y + w.lx * sn + ly * cs;
    w.vx = w.vy = w.om = 0;
  }
}

// is anything broken (NaN)? used by the tests and as a safety net
export const carOk = c => [c.x, c.y, c.a, c.vx, c.vy, c.w, ...c.wheels.flatMap(w => [w.x, w.y, w.om])].every(Number.isFinite);
