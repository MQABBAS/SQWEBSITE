// 🦊 Fox: pointy ears, a pointy snout and a big bushy tail with a white tip.
// colors: main = fur, second = chest and tail tip, third = paws and ear tips
import { OUT, ell, eye, blinking, quadLegs, body, blush } from './parts.js';

export const ANCH = { hat: [15, -71], eyes: [[9, -56], [22, -56]], cheeks: [[5, -47], [26, -47]], neck: [12, -37] };

export function draw(ctx, h, { phase, moving, t, sleeping }) {
  const { main, second, third } = h.colors;
  // bushy tail
  ctx.save(); ctx.translate(-22, -30); ctx.rotate(-0.3 + Math.sin(t * 3) * 0.15);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-20, 6, -38, -6, -36, -26); ctx.bezierCurveTo(-26, -24, -10, -16, 2, -12); ctx.closePath();
  ctx.fillStyle = main; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  ell(ctx, -34, -24, 7, 6, -0.6); ctx.fillStyle = second; ctx.fill(); ctx.stroke();
  ctx.restore();
  quadLegs(ctx, main, phase, moving, { legColor: third });
  body(ctx, main, { pattern: h.pattern, second, third });
  ctx.save(); ell(ctx, 0, -29, 26, 17); ctx.clip(); ctx.fillStyle = second; ell(ctx, 18, -22, 12, 10); ctx.fill(); ctx.restore();
  // ears
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  for (const ex of [6, 24]) {
    ctx.beginPath(); ctx.moveTo(ex - 9, -63); ctx.lineTo(ex - 1, -88); ctx.lineTo(ex + 8, -63); ctx.closePath(); ctx.fillStyle = main; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex - 4, -79); ctx.lineTo(ex - 1, -88); ctx.lineTo(ex + 3, -79); ctx.closePath(); ctx.fillStyle = third; ctx.fill();
  }
  // head + pointy snout
  ctx.beginPath(); ctx.moveTo(-2, -58); ctx.quadraticCurveTo(0, -74, 16, -72); ctx.quadraticCurveTo(32, -72, 34, -56); ctx.lineTo(44, -48); ctx.quadraticCurveTo(30, -36, 14, -38); ctx.quadraticCurveTo(-2, -42, -2, -58); ctx.closePath();
  ctx.fillStyle = main; ctx.fill(); ctx.stroke();
  ctx.save(); ctx.clip(); ctx.fillStyle = second; ell(ctx, 30, -40, 14, 8); ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.moveTo(-2, -58); ctx.quadraticCurveTo(0, -74, 16, -72); ctx.quadraticCurveTo(32, -72, 34, -56); ctx.lineTo(44, -48); ctx.quadraticCurveTo(30, -36, 14, -38); ctx.quadraticCurveTo(-2, -42, -2, -58); ctx.closePath(); ctx.stroke();
  ell(ctx, 43, -49, 3.5, 3); ctx.fillStyle = '#2A1E14'; ctx.fill();
  const b = blinking(t, sleeping, 3.3);
  eye(ctx, 9, -56, b, 4.5); eye(ctx, 22, -57, b, 4.5);
  blush(ctx, [[5, -47], [26, -47]]);
}
