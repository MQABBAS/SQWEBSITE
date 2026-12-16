// 🐼 Panda: round and fluffy with black patches. colors.second = the patches.
import { OUT, ell, eye, blinking, quadLegs, blush, smile } from './parts.js';

export const ANCH = { hat: [16, -74], eyes: [[9, -56], [24, -56]], cheeks: [[5, -46], [29, -46]], neck: [13, -37] };

export function draw(ctx, h, { phase, moving, t, sleeping }) {
  const { main, second } = h.colors;
  ell(ctx, -26, -32, 6, 5); ctx.fillStyle = main; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
  quadLegs(ctx, second, phase, moving, { w: 11 });
  ell(ctx, 0, -30, 28, 19); ctx.fillStyle = main; ctx.fill();
  ctx.save(); ell(ctx, 0, -30, 28, 19); ctx.clip(); ctx.fillStyle = second; ctx.fillRect(2, -52, 16, 44); ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ell(ctx, 0, -30, 28, 19); ctx.stroke();
  for (const ex of [4, 28]) { ell(ctx, ex, -70, 8, 8); ctx.fillStyle = second; ctx.fill(); ctx.stroke(); }
  ell(ctx, 16, -54, 21, 19); ctx.fillStyle = main; ctx.fill(); ctx.stroke();
  // eye patches
  for (const [ex, r] of [[9, 0.5], [24, -0.5]]) { ell(ctx, ex, -55, 7, 9, r); ctx.fillStyle = second; ctx.fill(); }
  const b = blinking(t, sleeping, 4.2);
  eye(ctx, 9, -56, b, 4.4); eye(ctx, 24, -56, b, 4.4);
  ell(ctx, 17, -46, 4, 3); ctx.fillStyle = second; ctx.fill();
  smile(ctx, 17, -43, 4);
  blush(ctx, [[4, -45], [30, -45]]);
}
