// Shared body parts for the crew rigs. Every rig is drawn facing right with its feet on y = 0,
// head near (16, -54) like the cat, so hats, glasses and capes fit everyone through ANCH.
import { OUTLINE as OUT, ell, shade } from '../../core/Renderer.js';

export { OUT, ell, shade };

export function eye(ctx, x, y, closed, r = 5) {
  ctx.strokeStyle = OUT;
  if (closed) { ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(x, y - 1, r * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); return; }
  ell(ctx, x, y, r, r * 1.15); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
  ell(ctx, x + 1, y + 0.5, r * 0.62, r * 0.85); ctx.fillStyle = '#2A1E14'; ctx.fill();
  ell(ctx, x + 2.2, y - 2, r * 0.26, r * 0.26); ctx.fillStyle = '#fff'; ctx.fill();
}

export const blinking = (t, sleeping, every = 3.6) => sleeping || (t % every) < 0.13;

export function fillStroke(ctx, fill, w = 3) { ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = w; ctx.stroke(); }

// four legs and a round body (dogs, bunnies, pandas, foxes)
export function quadLegs(ctx, main, phase, moving, { back, legColor, len = 18, w = 9 } = {}) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  for (const [lx, off, isBack] of [[-17, 0, true], [-7, Math.PI, false], [7, Math.PI, true], [17, 0, false]]) {
    const sw = moving ? Math.sin(phase + off) * 5 : 0, col = legColor || main;
    ctx.beginPath(); ctx.roundRect(lx + sw - w / 2, -len, w, len, w / 2);
    ctx.fillStyle = isBack ? shade(col, -0.15) : (back || col); ctx.fill(); ctx.stroke();
  }
}

export function body(ctx, main, { rx = 26, ry = 17, y = -29, pattern, second, third } = {}) {
  ell(ctx, 0, y, rx, ry); ctx.fillStyle = main; ctx.fill();
  ctx.save(); ell(ctx, 0, y, rx, ry); ctx.clip();
  if (pattern === 'calico') { ctx.fillStyle = second; ell(ctx, -12, y - 5, 11, 9); ctx.fill(); ctx.fillStyle = third; ell(ctx, 9, y + 8, 10, 7); ctx.fill(); }
  else if (pattern === 'tabby') { ctx.strokeStyle = second; ctx.lineWidth = 4.5; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 8 - 3, y - 19); ctx.quadraticCurveTo(i * 8 + 4, y - 1, i * 8 - 2, y + 17); ctx.stroke(); } }
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ell(ctx, 4, y + 10, rx * 0.6, ry * 0.4); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ell(ctx, 0, y, rx, ry); ctx.stroke();
}

export function blush(ctx, pts) { ctx.fillStyle = 'rgba(255,120,150,.35)'; for (const [x, y] of pts) { ell(ctx, x, y, 4, 2.5); ctx.fill(); } }

export function smile(ctx, x, y, w = 4) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - w * 0.5, y + 4, x - w, y + 2);
  ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w * 0.5, y + 4, x + w, y + 2); ctx.stroke();
}
