import { OUTLINE as OUT, ell, banana, star } from '../core/Renderer.js';

// Things the hero can collect: bananas, apples, coins.
export const PICKUP_TYPES = new Set(['banana', 'apple', 'coin']);

export function drawPickup(ctx, o, t) {
  const bob = Math.sin(t * 3 + o.x * 0.01) * 4;
  const x = o.x, y = o.y - 14 + bob;
  ctx.save();
  ctx.fillStyle = 'rgba(40,20,0,.12)'; ell(ctx, x, o.y, 10, 3); ctx.fill();
  ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  if (o.type === 'banana') {
    banana(ctx, x, y, 1.1, Math.sin(t * 2) * 0.2);
  } else if (o.type === 'apple') {
    ell(ctx, x, y, 11, 10); ctx.fillStyle = '#FF5E5E'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ell(ctx, x - 4, y - 4, 3, 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 1, y - 15); ctx.stroke();
    ell(ctx, x + 5, y - 14, 5, 2.5, -0.5); ctx.fillStyle = '#5DBB63'; ctx.fill(); ctx.stroke();
    // glow ring so kids can spot it
    ctx.strokeStyle = `rgba(255,255,255,${0.4 + Math.sin(t * 5) * 0.3})`; ctx.lineWidth = 3;
    ell(ctx, x, y, 18, 17); ctx.stroke();
  } else if (o.type === 'coin') {
    const w = Math.abs(Math.cos(t * 3)) * 11 + 2;
    ell(ctx, x, y, w, 12); ctx.fillStyle = '#FFC233'; ctx.fill(); ctx.stroke();
    ell(ctx, x, y, w * 0.55, 7); ctx.strokeStyle = '#E39B12'; ctx.lineWidth = 2; ctx.stroke();
    if (Math.sin(t * 4 + x) > 0.8) star(ctx, x + 8, y - 9, 4, '#fff', null, 4, 0.3);
  }
  ctx.restore();
}
