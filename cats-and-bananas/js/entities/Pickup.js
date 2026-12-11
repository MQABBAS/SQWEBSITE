import { OUTLINE as OUT, ell, banana, star } from '../core/Renderer.js';

// Things the hero can collect: bananas, apples, coins, berries, shells, lab notes, dig spots.
export const PICKUP_TYPES = new Set(['banana', 'apple', 'coin', 'berry', 'shell', 'note', 'dig']);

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
  } else if (o.type === 'berry') {
    ctx.strokeStyle = '#3E9A48'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 2, y - 14); ctx.stroke();
    ctx.strokeStyle = OUT;
    for (const [bx, by] of [[-5, 0], [5, 0], [0, -6], [0, 5]]) { ell(ctx, x + bx, y + by, 5, 5); ctx.fillStyle = '#B04BD6'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ell(ctx, x - 6, y - 2, 1.6, 1.6); ctx.fill(); ell(ctx, x + 3, y - 3, 1.6, 1.6); ctx.fill();
    ell(ctx, x + 6, y - 14, 5, 2.5, -0.4); ctx.fillStyle = '#5DBB63'; ctx.fill(); ctx.stroke();
  } else if (o.type === 'shell') {
    ctx.beginPath(); ctx.moveTo(x, y + 8);
    for (let i = 0; i <= 6; i++) { const a = Math.PI + (i / 6) * Math.PI; ctx.lineTo(x + Math.cos(a) * 12, y + 2 + Math.sin(a) * 12); }
    ctx.closePath(); ctx.fillStyle = '#FFC4D6'; ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) { const a = Math.PI + (i / 6) * Math.PI; ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x + Math.cos(a) * 11, y + 2 + Math.sin(a) * 11); ctx.stroke(); }
  } else if (o.type === 'note') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2) * 0.12);
    ctx.beginPath(); ctx.roundRect(-11, -13, 22, 26, 3); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(74,59,42,.45)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-7, -7 + i * 5); ctx.lineTo(7, -7 + i * 5); ctx.stroke(); }
    ell(ctx, 6, 9, 4, 4); ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = `rgba(255,243,166,${0.5 + Math.sin(t * 5) * 0.35})`; ctx.lineWidth = 3; ell(ctx, x, y, 22, 22); ctx.stroke();
  } else if (o.type === 'dig') {
    ctx.fillStyle = 'rgba(160,120,70,.5)'; ell(ctx, x, o.y - 2, 16, 4); ctx.fill();
    for (let i = 0; i < 3; i++) if (Math.sin(t * 6 + i * 2) > 0) star(ctx, x - 10 + i * 10, o.y - 10 - i % 2 * 6, 4, '#FFF3A6', null, 4, 0.35);
  }
  ctx.restore();
}
