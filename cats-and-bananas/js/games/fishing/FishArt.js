// 🐟 Drawing the fish, the decorations and little bits shared by the pond, the bucket card,
// the aquarium and the fish book. Everything is drawn in code.
import { OUTLINE as OUT, ell, rr } from '../../core/Renderer.js';

export function bodyPath(ctx, f) {
  ctx.beginPath();
  if (f.shape === 'long') ctx.ellipse(0, 0, 36, 13, 0, 0, Math.PI * 2);
  else if (f.shape === 'flat') { ctx.moveTo(38, 0); ctx.quadraticCurveTo(0, -34, -30, 0); ctx.quadraticCurveTo(0, 34, 38, 0); }
  else if (f.shape === 'puff') ctx.arc(0, 0, 22, 0, Math.PI * 2);
  else ctx.ellipse(0, 0, 28, 20, 0, 0, Math.PI * 2);
  ctx.closePath();
}
const RX = { long: 36, flat: 30, puff: 22, round: 28 };

// f: a FISH entry · dir: 1 faces right, -1 faces left
export function drawFish(ctx, f, x, y, s = 1, t = 0, dir = 1, o = {}) {
  const sil = o.silhouette, wag = Math.sin(t * 8) * 0.25, rx = RX[f.shape] || 28;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); if (o.alpha != null) ctx.globalAlpha = o.alpha;
  ctx.strokeStyle = sil ? 'transparent' : OUT; ctx.lineWidth = 2.5 / s > 3 ? 3 : 2.5; ctx.lineJoin = 'round';
  const c1 = sil ? '#1E2F45' : f.c1, c2 = sil ? '#1E2F45' : f.c2;
  // tail
  ctx.save(); ctx.translate(f.shape === 'flat' ? -28 : -rx + 4, 0); ctx.rotate(wag);
  ctx.fillStyle = c2; ctx.beginPath();
  if (f.shape === 'flat') { ctx.moveTo(0, 0); ctx.lineTo(-40, -3); ctx.lineTo(-40, 3); }
  else { ctx.moveTo(4, 0); ctx.lineTo(-18, -14); ctx.quadraticCurveTo(-12, 0, -18, 14); }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  // top fin
  if (f.shape !== 'flat') { ctx.fillStyle = c2; ctx.beginPath(); const fy = f.shape === 'long' ? -11 : f.shape === 'puff' ? -20 : -18; ctx.moveTo(-10, fy + 2); ctx.quadraticCurveTo(-2, fy - 14, 10, fy + 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // puff spikes
  if (f.shape === 'puff') { ctx.strokeStyle = sil ? c1 : OUT; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 21, Math.sin(a) * 21); ctx.lineTo(Math.cos(a) * 27, Math.sin(a) * 27); ctx.stroke(); } ctx.strokeStyle = sil ? 'transparent' : OUT; }
  // body + pattern
  bodyPath(ctx, f);
  if (!sil && f.pattern === 'rainbow') { const g = ctx.createLinearGradient(-rx, 0, rx, 0); g.addColorStop(0, f.c2); g.addColorStop(0.5, '#FFD84D'); g.addColorStop(1, f.c1); ctx.fillStyle = g; } else ctx.fillStyle = c1;
  ctx.fill();
  if (!sil) {
    ctx.save(); bodyPath(ctx, f); ctx.clip();
    if (f.pattern === 'stripes') { ctx.fillStyle = f.c2; for (const sx of [-14, 0, 14]) ctx.fillRect(sx - 3, -40, 6, 80); }
    if (f.pattern === 'spots') { ctx.fillStyle = f.c2; for (const [px, py, r] of [[-14, -5, 4], [-2, 6, 3.5], [8, -7, 3], [-20, 7, 3], [14, 5, 2.5]]) { ell(ctx, px, py, r, r); ctx.fill(); } }
    if (f.pattern === 'glow') { ctx.shadowColor = f.c2; ctx.shadowBlur = 8; ctx.fillStyle = f.c2; for (const [px, py] of [[-14, -6], [-4, 6], [6, -8], [-20, 5], [12, 4], [0, -2]]) { ell(ctx, px, py, 2.2, 2.2); ctx.fill(); } ctx.shadowBlur = 0; }
    // belly shine
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ell(ctx, 2, (f.shape === 'long' ? 5 : 8), rx * 0.6, f.shape === 'long' ? 4 : 7); ctx.fill();
    ctx.restore();
  }
  bodyPath(ctx, f); ctx.stroke();
  if (!sil) {
    // the lantern's glowing lure
    if (f.pattern === 'glow') { ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(14, -16); ctx.quadraticCurveTo(28, -34, 36, -22); ctx.stroke(); ctx.fillStyle = '#FFF59D'; ctx.shadowColor = '#FFF59D'; ctx.shadowBlur = 12; ell(ctx, 36, -21, 4, 4); ctx.fill(); ctx.shadowBlur = 0; }
    if (f.whiskers) { ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(rx - 4, 3); ctx.quadraticCurveTo(rx + 8, 6 + k * 4, rx + 12, 12 + k * 6); ctx.stroke(); } }
    // eye + smile
    const ex = f.shape === 'flat' ? 16 : rx * 0.55, ey = f.shape === 'long' ? -3 : -5;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ell(ctx, ex, ey, 5, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = OUT; ell(ctx, ex + 1.5, ey, 2.3, 2.3); ctx.fill();
    ctx.beginPath(); ctx.arc(ex + 2, ey + 8, 3.5, 0.2, Math.PI * 0.8); ctx.stroke();
  }
  ctx.restore();
}

// a fish on its own little canvas, for the bucket card and the fish book
export function fishCanvas(f, w = 180, h = 110, o = {}) {
  const c = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px';
  const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
  if (!o.bare) { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#CFEFFF'); g.addColorStop(1, '#7CC6E8'); ctx.fillStyle = g; rr(ctx, 0, 0, w, h, 12); ctx.fill(); }
  const s = Math.min(w / 110, h / 80) * (f.shape === 'flat' ? 0.85 : 1);
  drawFish(ctx, f, w / 2 + 6 * s, h / 2, s, 0.3, 1, o);
  return c;
}

export function drawDecor(ctx, id, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  if (id === 'plant') { for (let i = 0; i < 4; i++) { const sw = Math.sin(t * 1.5 + i) * 8; ctx.strokeStyle = ['#3E9E4A', '#5FB55A', '#2F7F3A', '#6CC06A'][i]; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-12 + i * 8, 0); ctx.quadraticCurveTo(-16 + i * 8 + sw, -40, -10 + i * 8 + sw * 1.4, -80 + i * 6); ctx.stroke(); } }
  if (id === 'coral') { ctx.fillStyle = '#FF8FB1'; for (const [bx, h] of [[-14, 50], [0, 70], [14, 44]]) { rr(ctx, bx - 5, -h, 10, h, 5); ctx.fill(); ctx.stroke(); ell(ctx, bx, -h, 8, 8); ctx.fill(); ctx.stroke(); } }
  if (id === 'castle') { ctx.fillStyle = '#C9B48A'; rr(ctx, -34, -50, 68, 50, 3); ctx.fill(); ctx.stroke(); for (const tx of [-34, 18]) { rr(ctx, tx, -80, 16, 80, 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E8584F'; ctx.beginPath(); ctx.moveTo(tx - 3, -80); ctx.lineTo(tx + 8, -96); ctx.lineTo(tx + 19, -80); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#C9B48A'; } ctx.fillStyle = '#3A3F4A'; ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI, 0); ctx.fill(); }
  if (id === 'chest') { ctx.fillStyle = '#9A6332'; rr(ctx, -26, -26, 52, 26, 4); ctx.fill(); ctx.stroke(); const open = (Math.sin(t * 0.8) + 1) / 2 * 0.5; ctx.save(); ctx.translate(-26, -26); ctx.rotate(-open); ctx.fillStyle = '#B5783E'; rr(ctx, 0, -14, 52, 14, 6); ctx.fill(); ctx.stroke(); ctx.restore(); ctx.fillStyle = '#FFD84D'; for (const cx of [-12, 0, 12]) { ell(ctx, cx, -28, 5, 4); ctx.fill(); } }
  if (id === 'ship') { ctx.fillStyle = '#7A5230'; ctx.beginPath(); ctx.moveTo(-50, -30); ctx.lineTo(44, -20); ctx.lineTo(30, 0); ctx.lineTo(-40, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-6, -26); ctx.lineTo(4, -90); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.moveTo(6, -86); ctx.lineTo(34, -46); ctx.lineTo(2, -40); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (id === 'bubbler') { ctx.fillStyle = '#8B6B4A'; rr(ctx, -18, -18, 36, 18, 4); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { const k = (t * 0.6 + i / 5) % 1; ell(ctx, Math.sin(k * 9 + i) * 6, -20 - k * 160, 3 + k * 4, 3 + k * 4); ctx.stroke(); } }
  ctx.restore();
}
