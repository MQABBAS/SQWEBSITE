import { CONFIG } from '../config.js';

// Simple platformer physics: gravity, the ground, one-way platforms
// (you land on them from above and can drop through with ▼) and solid walls.
// `world` (optional) can give a ground height per x (e.g. a deep sea floor) and walls.
export function stepBody(body, dt, platforms, worldW, world = null, gravity = CONFIG.GRAVITY) {
  const prevY = body.y;
  const prevX = body.x;
  body.vy += gravity * dt;
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  body.x = Math.max(30, Math.min(worldW - 30, body.x));

  // solid walls (boulders, cliffs): you can't walk through them, only stand on top
  if (world?.walls) {
    for (const w of world.walls) {
      if (w.off) continue;
      if (body.y <= w.y + 2) continue;
      const L = w.x - 16, R = w.x + w.w + 16;
      if (body.x > L && body.x < R) {
        if (prevX <= L + 1) body.x = L;
        else if (prevX >= R - 1) body.x = R;
        else body.x = (body.x - L < R - body.x) ? L : R;
        body.hitWall = w;
      }
    }
  }

  // 🧱 block worlds (Chapter 3): bump into blocks, stand on them, hop up little steps
  if (world?.blocks && body.blocky !== false) {
    const r = world.blocks.resolve(body, prevX, prevY);
    if (r.landed) {
      const impact = body.vy, was = body.onGround;
      body.vy = 0; body.onGround = true;
      return { landed: !was, impact, plat: null };
    }
  }

  // soft ceiling so the hero never leaves the screen
  const ceiling = 100;
  if (body.y < ceiling) { body.y = ceiling; if (body.vy < 0) body.vy = 0; }

  const ground = world?.floorY ? world.floorY(body.x) : world?.groundY ? world.groundY(body.x) : CONFIG.GROUND_Y;
  const wasOnGround = body.onGround;
  body.onGround = false;
  let landed = false, plat = null;
  if (body.vy >= 0) {
    if (body.y >= ground) {
      body.y = ground; landed = true;
    } else if (!(body.dropT > 0)) {
      for (const p of platforms) {
        if (p.off) continue;
        if (body.x > p.x - 6 && body.x < p.x + p.w + 6 && prevY <= p.y + 1 && body.y >= p.y) {
          body.y = p.y; landed = true; plat = p; break;
        }
      }
    }
  }
  if (landed) {
    const impact = body.vy;
    body.vy = 0;
    body.onGround = true;
    return { landed: !wasOnGround, impact, plat };
  }
  return { landed: false, impact: 0, plat: null };
}
