// 🍌 Banana Bumpers physics: round boats on a round island. Pure maths, tested in Node.

// move, slow down by water friction
export function stepBoat(b, dt, friction = 1.6) {
  b.x += b.vx * dt; b.y += b.vy * dt;
  const k = Math.exp(-friction * dt);
  b.vx *= k; b.vy *= k;
}

// bouncy bump between two boats; returns the impact speed (0 = no touch)
export function collide(a, b, rest = 1.1) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
  if (d >= min || d === 0) return 0;
  const nx = dx / d, ny = dy / d;
  // push apart so they don't overlap
  const push = (min - d) / 2;
  a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; // closing speed
  if (rel <= 0) return 0;
  const ma = a.m || 1, mb = b.m || 1;
  const j = ((1 + rest) * rel) / (1 / ma + 1 / mb);
  a.vx -= (j / ma) * nx; a.vy -= (j / ma) * ny;
  b.vx += (j / mb) * nx; b.vy += (j / mb) * ny;
  return rel;
}

// has the boat's middle gone past the island's edge?
export function isOut(b, cx, cy, R) { return Math.hypot(b.x - cx, b.y - cy) > R; }

// angle difference in -PI..PI
export function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
