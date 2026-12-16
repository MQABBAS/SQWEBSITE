// 🦜 Parrot: a bright bird with a hooked beak and long tail feathers.
// colors: main = body, second = wings and tail, third = beak and chest
import { OUT, ell, eye, blinking, blush } from './parts.js';

export const ANCH = { hat: [13, -82], eyes: [[16, -67]], cheeks: [[10, -60], [20, -58]], neck: [12, -50] };

export function draw(ctx, h, { phase, moving, t, sleeping }) {
  const { main, second, third } = h.colors;
  // tail feathers
  ctx.save(); ctx.translate(-8, -26); ctx.rotate(0.5 + Math.sin(t * 2.5) * 0.06);
  for (const [c, len, a] of [[second, 34, -0.15], [third, 30, 0.05], [main, 26, 0.2]]) {
    ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-6, len); ctx.lineTo(2, len - 4); ctx.lineTo(4, 0); ctx.closePath();
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
  }
  ctx.restore();
  // feet
  ctx.strokeStyle = '#8F8BAD'; ctx.lineWidth = 4;
  for (const [lx, off] of [[-2, 0], [10, Math.PI]]) {
    const sw = moving ? Math.sin(phase + off) * 4 : 0;
    ctx.beginPath(); ctx.moveTo(lx, -14); ctx.lineTo(lx + sw, -2); ctx.moveTo(lx + sw - 5, 0); ctx.lineTo(lx + sw + 5, 0); ctx.stroke();
  }
  // body
  ell(ctx, 4, -36, 18, 24, 0.15); ctx.fillStyle = main; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  ctx.save(); ell(ctx, 4, -36, 18, 24, 0.15); ctx.clip(); ctx.fillStyle = third; ell(ctx, 14, -28, 9, 14); ctx.globalAlpha = 0.6; ctx.fill(); ctx.restore();
  // wing flaps
  ctx.save(); ctx.translate(-2, -42); ctx.rotate(0.2 + Math.sin(t * (moving ? 14 : 2)) * (moving ? 0.3 : 0.06));
  ell(ctx, -2, 10, 9, 17, 0.2); ctx.fillStyle = second; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  // head
  ell(ctx, 14, -64, 14, 13); ctx.fillStyle = main; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ell(ctx, 19, -64, 7, 6); ctx.fill();
  // hooked beak
  ctx.beginPath(); ctx.moveTo(24, -68); ctx.quadraticCurveTo(38, -68, 34, -54); ctx.quadraticCurveTo(30, -58, 24, -57); ctx.closePath();
  ctx.fillStyle = third; ctx.fill(); ctx.stroke();
  // crest
  ctx.fillStyle = second; for (const [cx, a] of [[6, -0.5], [11, -0.2]]) { ell(ctx, cx, -78, 3, 7, a); ctx.fill(); ctx.stroke(); }
  eye(ctx, 17, -66, blinking(t, sleeping, 2.9), 4.2);
  blush(ctx, [[12, -58]]);
}
