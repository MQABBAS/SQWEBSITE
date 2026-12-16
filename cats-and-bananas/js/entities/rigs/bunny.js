// 🐰 Bunny: tall ears, a pom-pom tail and a hop instead of a walk.
import { OUT, ell, eye, blinking, body, blush, shade } from './parts.js';

export const ANCH = { hat: [16, -70], eyes: [[10, -55], [23, -55]], cheeks: [[6, -46], [27, -46]], neck: [12, -37] };

export function draw(ctx, h, { phase, moving, t, sleeping }) {
  const { main, second } = h.colors;
  const hop = moving ? -Math.abs(Math.sin(phase * 0.8)) * 6 : 0;
  ctx.translate(0, hop);
  // pom tail
  ell(ctx, -25, -30, 8, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
  // big back foot + little front paws
  ell(ctx, -10, -6, 14, 7); ctx.fillStyle = shade(main, -0.1); ctx.fill(); ctx.stroke();
  for (const fx of [12, 20]) { ctx.beginPath(); ctx.roundRect(fx - 4, -16, 8, 16, 4); ctx.fillStyle = main; ctx.fill(); ctx.stroke(); }
  body(ctx, main, { rx: 23, ry: 18, y: -27, pattern: h.pattern, second, third: h.colors.third });
  // ears (they flop back when hopping)
  const sway = Math.sin(t * 2) * 0.06 - (moving ? 0.25 : 0);
  for (const [ex, a] of [[9, -0.18], [22, 0.1]]) {
    ctx.save(); ctx.translate(ex, -66); ctx.rotate(a + sway);
    ell(ctx, 0, -18, 6.5, 20); ctx.fillStyle = main; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    ell(ctx, 0, -16, 3, 14); ctx.fillStyle = second; ctx.fill();
    ctx.restore();
  }
  ell(ctx, 16, -52, 18, 17); ctx.fillStyle = main; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  const b = blinking(t, sleeping, 4);
  eye(ctx, 10, -55, b); eye(ctx, 23, -55, b);
  // nose, whiskers and two little teeth
  ctx.fillStyle = '#FF8FA3'; ell(ctx, 29, -47, 3, 2.4); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(26, -43, 5, 4); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(28.5, -43); ctx.lineTo(28.5, -39); ctx.stroke();
  ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(30, -47); ctx.lineTo(40, -49); ctx.moveTo(30, -46); ctx.lineTo(40, -44); ctx.stroke();
  blush(ctx, [[6, -46], [24, -45]]);
}
