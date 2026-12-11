import { CONFIG } from '../config.js';

// Simple platformer physics: gravity, the ground, and one-way platforms
// (you land on them from above and can drop through with ▼).
export function stepBody(body, dt, platforms, worldW) {
  const prevY = body.y;
  body.vy += CONFIG.GRAVITY * dt;
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  body.x = Math.max(30, Math.min(worldW - 30, body.x));

  // soft ceiling so the hero never leaves the screen
  const ceiling = 100;
  if (body.y < ceiling) { body.y = ceiling; if (body.vy < 0) body.vy = 0; }

  const wasOnGround = body.onGround;
  body.onGround = false;
  let landed = false;
  if (body.vy >= 0) {
    if (body.y >= CONFIG.GROUND_Y) {
      body.y = CONFIG.GROUND_Y; landed = true;
    } else if (!(body.dropT > 0)) {
      for (const p of platforms) {
        if (body.x > p.x - 6 && body.x < p.x + p.w + 6 && prevY <= p.y + 1 && body.y >= p.y) {
          body.y = p.y; landed = true; break;
        }
      }
    }
  }
  if (landed) {
    const impact = body.vy;
    body.vy = 0;
    body.onGround = true;
    return { landed: !wasOnGround, impact };
  }
  return { landed: false, impact: 0 };
}
