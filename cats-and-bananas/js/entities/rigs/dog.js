// 🐶 Dog: floppy ears, a waggy tail and a shiny nose.
import { OUT, ell, eye, blinking, quadLegs, body, blush, smile } from './parts.js';

export const ANCH = { hat: [16, -71], eyes: [[10, -57], [23, -57]], cheeks: [[6, -47], [28, -47]], neck: [12, -37] };

export function draw(ctx, h, { phase, moving, t, sleeping }) {
  const { main, second, third } = h.colors;
  // tail: wags fast when walking
  ctx.save(); ctx.translate(-24, -36); ctx.rotate(-0.6 + Math.sin(t * (moving ? 18 : 6)) * 0.35);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-6, -14, -2, -26);
  ctx.lineWidth = 11; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = main; ctx.stroke();
  ctx.restore();
  quadLegs(ctx, main, phase, moving);
  body(ctx, main, { pattern: h.pattern, second, third });
  // head
  ell(ctx, 16, -54, 19, 17); ctx.fillStyle = main; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  if (h.pattern === 'calico') { ctx.save(); ell(ctx, 16, -54, 19, 17); ctx.clip(); ctx.fillStyle = second; ell(ctx, 8, -60, 9, 8); ctx.fill(); ctx.restore(); ell(ctx, 16, -54, 19, 17); ctx.stroke(); }
  // snout
  ell(ctx, 30, -47, 11, 8); ctx.fillStyle = third === '#2E2A33' ? '#fff' : third; ctx.fill(); ctx.stroke();
  ell(ctx, 39, -50, 4.5, 3.5); ctx.fillStyle = '#2A1E14'; ctx.fill();
  smile(ctx, 34, -45, 4);
  if (moving || Math.sin(t * 1.3) > 0.6) { ctx.fillStyle = '#FF8FA3'; ell(ctx, 33, -39, 3.5, 4.5); ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke(); }
  // floppy ears (they bounce)
  const flop = moving ? Math.sin(phase * 2) * 0.15 : 0;
  for (const [ex, ey, r] of [[4, -64, 0.5], [24, -66, -0.1]]) {
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(r + flop);
    ell(ctx, -2, 10, 7, 13); ctx.fillStyle = second; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  const b = blinking(t, sleeping);
  eye(ctx, 12, -57, b); eye(ctx, 24, -58, b, 4.6);
  blush(ctx, [[8, -47], [26, -50]]);
}
