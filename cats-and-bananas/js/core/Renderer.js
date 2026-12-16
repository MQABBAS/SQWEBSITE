// Shared drawing helpers for the soft "storybook" look.
export const OUTLINE = '#4A3B2A';

export function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function ell(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function fillStroke(ctx, fill, stroke = OUTLINE, width = 3) {
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

export function text(ctx, str, x, y, { size = 24, color = '#fff', stroke = OUTLINE, width = 5, align = 'center', weight = 700, font = 'Fredoka' } = {}) {
  ctx.font = `${weight} ${size}px ${font}, 'Trebuchet MS', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.strokeText(str, x, y); }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function shade(hex, amt) {
  let h = String(hex || '#888').slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h.slice(0, 6), 16) || 0;
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1);
}

export function star(ctx, x, y, r, color, stroke = OUTLINE, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const rad = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  if (stroke) { ctx.lineWidth = Math.max(1, r * 0.2); ctx.strokeStyle = stroke; ctx.stroke(); }
}

export function heart(ctx, x, y, s, color) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.3, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
  ctx.fillStyle = color; ctx.fill();
}

export function cloud(ctx, x, y, s, alpha = 0.95) {
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  for (const [dx, dy, r] of [[0, 0, 22], [24, -10, 26], [52, 0, 20], [26, 8, 22]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
}

export function banana(ctx, x, y, s = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.quadraticCurveTo(0, 14, 16, -8);
  ctx.quadraticCurveTo(2, 4, -14, -6);
  ctx.closePath();
  ctx.fillStyle = '#FFD84D'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUTLINE; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = '#8A5A2B';
  ctx.beginPath(); ctx.arc(-14, -6, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, -8, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Sky, sun, hills: shared by menu screens.
export function drawMenuBackground(ctx, w, h, t, { sky = ['#9ED8FF', '#FFE3B8'], hills = ['#A8E6A1', '#7FD17A', '#5DBB63'] } = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  // sun with slow rays
  ctx.save();
  ctx.translate(w * 0.82, h * 0.2);
  ctx.rotate(t * 0.1);
  ctx.fillStyle = 'rgba(255,240,170,.35)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -150); ctx.lineTo(14, -150); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#FFF3A6'; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.2, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFE066'; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.2, 36, 0, Math.PI * 2); ctx.fill();

  for (let i = 0; i < 5; i++) {
    const cx = ((i * 260 + t * (8 + i * 2)) % (w + 300)) - 150;
    cloud(ctx, cx, 60 + (i % 3) * 45, 0.8 + (i % 2) * 0.3, 0.85);
  }

  hills.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    const base = h * (0.62 + i * 0.12);
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 20; x += 20) {
      ctx.lineTo(x, base + Math.sin(x * 0.006 + i * 2) * 28 + Math.sin(x * 0.013 + i) * 12);
    }
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  });
}
