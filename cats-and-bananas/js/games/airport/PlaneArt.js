// ✈️ Drawing planes from parts. Everything still (body, wings, paint, stickers, tail picture)
// is drawn once onto an offscreen canvas and cached; spinning propellers, rocket flames,
// the hero in the window and blinking lights are drawn live on top.
import { OUTLINE as OUT, ell, rr, star, shade } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { paintStrokes } from '../doodle/DoodleArt.js';
import { ART_W, ART_H } from './Plane.js';

export const BODY = {
  jet:      { x0: -96,  x1: 70, top: -20, bot: 12, win: 8 },
  prop:     { x0: -80,  x1: 52, top: -22, bot: 12, win: 5 },
  jumbo:    { x0: -104, x1: 66, top: -28, bot: 14, win: 9, hump: true },
  glider:   { x0: -112, x1: 62, top: -14, bot: 8,  win: 0 },
  seaplane: { x0: -92,  x1: 66, top: -20, bot: 12, win: 7, floats: true },
  rocket:   { x0: -90,  x1: 58, top: -22, bot: 14, win: 5, rocket: true },
};
const NOSE_LEN = { round: 34, pointy: 50, cat: 34, shark: 46 };
const WING = {
  straight: [[-5, 6], [-37, 38], [-21, 38], [27, 8]],
  swept: [[6, 6], [-50, 40], [-34, 40], [30, 8]],
  delta: [[34, 6], [-52, 36], [-30, 38], [40, 9]],
  giant: [[-8, 6], [-58, 58], [-34, 58], [30, 8]],
};
const BOUNDS = { x: -160, y: -100, w: 340, h: 190 };
const cache = new Map();

export function defaultDesign(color = '#FFD84D') {
  return { id: 'def' + color, v: 0, body: 'jet', wings: 'straight', tail: 'classic', engine: 'jet', nose: 'round',
    paint: { main: '#FFFFFF', stripe: color, wing: color }, pattern: 'none', number: null, stickers: [], art: [], banana: true };
}
// where things are on a plane (plane units, facing right)
export function geometry(P) {
  const b = BODY[P.body] || BODY.jet, L = NOSE_LEN[P.nose] || 34, mid = (b.top + b.bot) / 2;
  const root = (b.x0 + b.x1) / 2 + 4;
  const wins = [];
  for (let i = 0; i < b.win; i++) wins.push([b.x0 + 50 + i * ((b.x1 - 14 - (b.x0 + 50)) / Math.max(1, b.win - 1)), b.top + (mid - b.top) * 0.6]);
  const hero = wins.length ? wins[wins.length - 1] : [b.x1 + L * 0.35, b.top + (mid - b.top) * 0.4];
  return { b, L, mid, root, wins, hero, tip: b.x1 + L, fin: [b.x0 + 26, b.top - 18] };
}

function txt(ctx, s, x, y, size, facing, color = '#fff', stroke = OUT) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
  ctx.font = `700 ${size}px Fredoka, 'Trebuchet MS', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.22; ctx.strokeStyle = stroke; ctx.strokeText(s, 0, 0); }
  ctx.fillStyle = color; ctx.fillText(s, 0, 0); ctx.restore();
}
function poly(ctx, pts, dx = 0, dy = 0) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy))); ctx.closePath(); }

function bodyPath(ctx, g, nose) {
  const { b, mid } = g, { x0, x1, top, bot } = b;
  ctx.beginPath();
  ctx.moveTo(x0, top + 4);
  if (b.rocket) ctx.lineTo(x0, bot - 2); else ctx.quadraticCurveTo(x0 - 6, bot, x0 + 18, bot);
  ctx.lineTo(x1, bot);
  if (nose === 'pointy') { ctx.quadraticCurveTo(x1 + 20, bot, x1 + 50, mid + 3); ctx.quadraticCurveTo(x1 + 20, top, x1, top); }
  else if (nose === 'shark') { ctx.quadraticCurveTo(x1 + 24, bot, x1 + 46, mid + 4); ctx.quadraticCurveTo(x1 + 28, top - 2, x1, top); }
  else { ctx.quadraticCurveTo(x1 + 30, bot, x1 + 34, mid + 2); ctx.quadraticCurveTo(x1 + 30, top, x1, top); }
  if (b.hump) { ctx.quadraticCurveTo(x1 - 8, top - 14, x1 - 40, top - 14); ctx.lineTo(x1 - 80, top - 14); ctx.quadraticCurveTo(x1 - 96, top - 14, x1 - 100, top); }
  ctx.lineTo(x0 + 18, top); ctx.quadraticCurveTo(x0, top, x0, top + 4);
  ctx.closePath();
}
function finPath(ctx, g, tail) {
  const { x0, top } = g.b;
  if (tail === 'banana') {
    ctx.beginPath(); ctx.moveTo(x0 + 50, top + 2); ctx.quadraticCurveTo(x0 + 30, top - 12, x0 + 4, top - 46);
    ctx.quadraticCurveTo(x0 - 2, top - 52, x0 + 6, top - 52); ctx.quadraticCurveTo(x0 + 44, top - 30, x0 + 58, top + 2); ctx.closePath();
  } else if (tail === 'ttail') poly(ctx, [[x0 + 30, top + 2], [x0 + 10, top - 40], [x0 + 28, top - 40], [x0 + 52, top + 2]]);
  else poly(ctx, [[x0 + 30, top + 2], [x0 + 4, top - 38], [x0 + 22, top - 38], [x0 + 50, top + 2]]);
}
const farWing = w => w.map(([x, y]) => [x * 0.9 + 4, -(y - 6) * 0.85 - 2]);

function pattern(ctx, g, P) {
  const { b, mid } = g, c = P.paint.stripe, x0 = b.x0 - 10, x1 = g.tip + 4, y0 = b.top - 16, y1 = b.bot + 2;
  ctx.fillStyle = c; ctx.strokeStyle = c;
  switch (P.pattern) {
    case 'stripes': for (let x = x0; x < x1; x += 26) { poly(ctx, [[x, y1], [x + 10, y1], [x + 26, y0], [x + 16, y0]]); ctx.fill(); } break;
    case 'dots': for (let x = x0, i = 0; x < x1; x += 16, i++) for (let y = y0 + (i % 2) * 8; y < y1; y += 16) { ell(ctx, x, y, 4, 4); ctx.fill(); } break;
    case 'stars': for (let x = x0 + 8, i = 0; x < x1; x += 28, i++) star(ctx, x, i % 2 ? b.bot - 6 : b.top + 8, 6, c, null); break;
    case 'flames': {
      const fx = b.x1 + 6;
      for (let i = 0; i < 4; i++) {
        const y = b.bot - 3 - i * ((b.bot - b.top) / 4.5), len = 40 + (i % 2) * 26;
        ctx.beginPath(); ctx.moveTo(fx + 10, y + 4); ctx.quadraticCurveTo(fx - len * 0.5, y + 6, fx - len, y - 2);
        ctx.quadraticCurveTo(fx - len * 0.5, y - 2, fx + 10, y - 5); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = shade(c.length === 7 ? c : '#FFB347', 0.45);
      for (let i = 0; i < 4; i++) { const y = b.bot - 3 - i * ((b.bot - b.top) / 4.5); ell(ctx, fx - 8, y, 10, 2); ctx.fill(); }
      break;
    }
    case 'zigzag': ctx.lineWidth = 5; ctx.lineJoin = 'miter'; ctx.beginPath(); for (let x = x0, i = 0; x < x1; x += 10, i++) ctx.lineTo(x, mid + (i % 2 ? -5 : 5)); ctx.stroke(); break;
    case 'checks': for (let x = b.x0 + 4, i = 0; x < b.x0 + 64; x += 8, i++) for (let y = b.top - 16, j = 0; y < b.bot; y += 8, j++) if ((i + j) % 2) ctx.fillRect(x, y, 8, 8); break;
  }
}

// draws everything that doesn't move, in plane units, facing right (texts counter-flipped)
function drawStatic(ctx, P, facing) {
  const g = geometry(P), { b, mid, root } = g, pt = P.paint, lw = 3;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
  const W = WING[P.wings];
  // far wing and the twin's back fin
  if (W) { ctx.fillStyle = shade(pt.wing, -0.22); poly(ctx, farWing(W), root, mid); ctx.fill(); ctx.stroke(); }
  if (P.tail === 'twin') { ctx.save(); ctx.translate(-9, -3); finPath(ctx, g, 'classic'); ctx.fillStyle = shade(pt.wing, -0.22); ctx.fill(); ctx.stroke(); ctx.restore(); }
  // tail fin (with the drawn picture on it)
  finPath(ctx, g, P.tail); ctx.fillStyle = P.tail === 'banana' ? '#FFD84D' : pt.wing; ctx.fill();
  if (P.art?.length) {
    ctx.save(); finPath(ctx, g, P.tail); ctx.clip();
    const k = 36 / ART_W; ctx.translate(g.fin[0] - ART_W * k / 2, g.fin[1] - ART_H * k / 2 - 2); ctx.scale(k, k);
    paintStrokes(ctx, P.art); ctx.restore();
  }
  finPath(ctx, g, P.tail); ctx.stroke();
  if (P.tail === 'banana') { ctx.fillStyle = '#6B4A2B'; ell(ctx, b.x0 + 4, b.top - 50, 3, 3); ctx.fill(); }
  if (P.tail === 'ttail') { ctx.fillStyle = pt.wing; rr(ctx, b.x0 + 2, b.top - 46, 46, 8, 4); ctx.fill(); ctx.stroke(); }
  if (P.banana && !P.art?.length) txt(ctx, '🍌', b.x0 + 24, b.top - 22, 15, facing, '#fff', null);
  // seaplane struts go behind the body
  if (b.floats) { ctx.fillStyle = '#D9DEE8'; for (const dx of [-30, 24]) { ctx.fillRect(root + dx, b.bot - 2, 5, 22); ctx.strokeRect(root + dx, b.bot - 2, 5, 22); } }
  // rocket nozzle
  if (P.engine === 'rocket') { ctx.fillStyle = '#8A93A6'; poly(ctx, [[b.x0 + 2, mid - 8], [b.x0 - 14, mid - 12], [b.x0 - 14, mid + 12], [b.x0 + 2, mid + 8]]); ctx.fill(); ctx.stroke(); }
  // body + pattern + belly stripe
  bodyPath(ctx, g, P.nose); ctx.fillStyle = pt.main; ctx.fill();
  ctx.save(); bodyPath(ctx, g, P.nose); ctx.clip();
  pattern(ctx, g, P);
  ctx.fillStyle = pt.stripe; ctx.fillRect(b.x0 - 10, mid + (b.bot - mid) * 0.35, g.tip - b.x0 + 20, 4);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(b.x0 + 10, b.top + 3, b.x1 - b.x0, 3);
  ctx.restore();
  bodyPath(ctx, g, P.nose); ctx.stroke();
  if (b.rocket) { ctx.fillStyle = pt.wing; poly(ctx, [[b.x0 + 2, b.bot - 2], [b.x0 - 10, b.bot + 14], [b.x0 + 18, b.bot + 2]]); ctx.fill(); ctx.stroke(); }
  // windows
  ctx.fillStyle = '#BFE9FF'; ctx.lineWidth = 1.5;
  for (const [x, y] of g.wins) { ell(ctx, x, y, 4, 4.5); ctx.fill(); ctx.stroke(); }
  ctx.lineWidth = lw;
  // nose face
  const t = b.x1, top = b.top;
  if (P.nose === 'cat') {
    ctx.fillStyle = pt.main;
    for (const ex of [t - 2, t + 14]) { poly(ctx, [[ex - 6, top + 2], [ex, top - 13], [ex + 7, top + 2]]); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#FF8FB1'; for (const ex of [t - 2, t + 14]) { poly(ctx, [[ex - 3, top + 1], [ex, top - 7], [ex + 3, top + 1]]); ctx.fill(); }
    ctx.fillStyle = OUT; ell(ctx, t + 10, mid - 3, 2.6, 3.4); ctx.fill(); ell(ctx, t + 22, mid - 3, 2.6, 3.4); ctx.fill();
    ctx.fillStyle = '#FF8FB1'; ell(ctx, t + 33, mid + 2, 3, 2.5); ctx.fill();
    ctx.lineWidth = 1.2; ctx.beginPath(); for (const dy of [-2, 3]) { ctx.moveTo(t + 30, mid + 4); ctx.lineTo(t + 44, mid + 4 + dy * 1.5); } ctx.stroke(); ctx.lineWidth = lw;
  } else if (P.nose === 'shark') {
    ctx.fillStyle = OUT; ell(ctx, t + 18, mid - 5, 3, 3); ctx.fill(); ctx.fillStyle = '#fff'; ell(ctx, t + 19, mid - 6, 1, 1); ctx.fill();
    ctx.fillStyle = '#C0394A'; ctx.beginPath(); ctx.moveTo(t + 42, mid + 4); ctx.quadraticCurveTo(t + 22, mid + 12, t + 6, mid + 5); ctx.quadraticCurveTo(t + 24, mid + 6, t + 42, mid + 4); ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const x = t + 12 + i * 7; poly(ctx, [[x, mid + 5], [x + 3, mid + 9], [x + 6, mid + 5]]); ctx.fill(); }
    ctx.lineWidth = lw;
  } else {
    ctx.fillStyle = '#5BC0FF'; ctx.beginPath(); const cx = t + 6, L = g.L;
    ctx.moveTo(cx, top + 4); ctx.quadraticCurveTo(cx + L * 0.55, top + 4, cx + L * 0.7, mid - 1); ctx.lineTo(cx, mid - 1); ctx.closePath(); ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = lw;
  }
  // tail number
  if (P.number != null) txt(ctx, String(P.number), b.x0 + 32, mid + 3, 11, facing);
  // near wing(s)
  ctx.fillStyle = pt.wing;
  if (P.wings === 'biplane') {
    for (const dx of [-22, 26]) { ctx.fillStyle = '#C9D1DC'; ctx.fillRect(root + dx, b.top - 10, 3, b.bot - b.top + 12); ctx.strokeRect(root + dx, b.top - 10, 3, b.bot - b.top + 12); }
    ctx.fillStyle = pt.wing; rr(ctx, root - 36, b.top - 16, 80, 8, 4); ctx.fill(); ctx.stroke();
    rr(ctx, root - 38, b.bot - 4, 84, 9, 4); ctx.fill(); ctx.stroke();
  } else if (W) { poly(ctx, W, root, mid); ctx.fill(); ctx.stroke(); }
  // horizontal tail
  if (P.tail !== 'ttail') { ctx.fillStyle = pt.wing; poly(ctx, [[b.x0 + 18, mid], [b.x0 - 2, mid + 14], [b.x0 + 10, mid + 14], [b.x0 + 36, mid + 2]]); ctx.fill(); ctx.stroke(); }
  // engines
  const pod = (x, y) => { ctx.fillStyle = '#D9DEE8'; rr(ctx, x, y, 28, 11, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5F6B7A'; ell(ctx, x + 27, y + 5.5, 2.5, 4); ctx.fill(); };
  if (P.engine === 'jet') pod(root - 12, mid + 14);
  if (P.engine === 'twin') { pod(root - 30, mid + 22); pod(root + 2, mid + 14); }
  // floats
  if (b.floats) { ctx.fillStyle = '#fff'; rr(ctx, root - 54, b.bot + 18, 112, 12, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = pt.stripe; ctx.fillRect(root - 46, b.bot + 25, 96, 3); }
  // stickers
  for (const s of P.stickers || []) txt(ctx, s.e, s.x, s.y, 16 * s.s, facing, '#fff', null);
}

function cached(P, facing, k) {
  const res = [0.5, 1, 1.5, 2, 3, 4].find(r => r >= k) || 4;
  const key = `${P.id}:${P.v}:${facing}:${res}`;
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 48) cache.clear();
    c = document.createElement('canvas');
    c.width = Math.ceil(BOUNDS.w * res); c.height = Math.ceil(BOUNDS.h * res);
    const x = c.getContext('2d');
    x.scale(res, res); x.translate(-BOUNDS.x, -BOUNDS.y);
    if (facing < 0) { x.translate(BOUNDS.x * 2 + BOUNDS.w, 0); x.scale(-1, 1); }
    drawStatic(x, P, facing);
    cache.set(key, c);
  }
  return c;
}
export const forgetPlane = id => { for (const k of cache.keys()) if (k.startsWith(id + ':')) cache.delete(k); };

// draw a plane: o.plane is a design from the Hangar; without it, the classic white jet in o.color
export function drawPlane(ctx, x, y, s, o = {}) {
  const { color = '#FFD84D', facing = 1, tilt = 0, t = 0, hero = null, lights = false, live = false } = o;
  const P = o.plane || defaultDesign(color), g = geometry(P);
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  if (live) { ctx.scale(s * facing, s); drawStatic(ctx, P, facing); }
  else {
    const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) * s;
    ctx.scale(s, s);
    // the cache is mirrored around the plane's centre (0), so it lines up for both facings
    const img = cached(P, facing, k);
    ctx.drawImage(img, facing > 0 ? BOUNDS.x : -(BOUNDS.x + BOUNDS.w), BOUNDS.y, BOUNDS.w, BOUNDS.h);
    ctx.scale(facing, 1);
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  // moving bits
  if (P.engine === 'propeller') {
    const px = g.tip + 2, py = g.mid + 2;
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(ctx, px + 3, py, 3, 22); ctx.fill();
    const k = Math.abs(Math.cos(t * 40));
    ctx.fillStyle = '#5F6B7A'; ctx.fillRect(px, py - 22 * k, 4, 44 * k + 0.5);
    ctx.fillStyle = P.paint.stripe; ell(ctx, px + 2, py, 6, 6); ctx.fill(); ctx.stroke();
  }
  if (P.engine === 'rocket') {
    const fl = 16 + Math.sin(t * 30) * 5 + Math.sin(t * 47) * 3, fx = g.b.x0 - 14;
    ctx.fillStyle = '#FF8A3D'; ctx.beginPath(); ctx.moveTo(fx, g.mid - 10); ctx.quadraticCurveTo(fx - fl, g.mid, fx, g.mid + 10); ctx.fill();
    ctx.fillStyle = '#FFE066'; ctx.beginPath(); ctx.moveTo(fx, g.mid - 5); ctx.quadraticCurveTo(fx - fl * 0.6, g.mid, fx, g.mid + 5); ctx.fill();
  }
  if (hero) {
    const [hx, hy] = g.hero;
    ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fillStyle = '#BFE9FF'; ctx.fill(); ctx.stroke(); ctx.clip();
    try { drawCharacter(ctx, hero, { x: hx, y: hy + 15, scale: 0.18, t, shadow: false, cos: hero.cos || {} }); } catch { /* */ }
    ctx.restore();
  }
  if (lights && Math.sin(t * 10) > 0) {
    const W = WING[P.wings] || WING.straight;
    ctx.fillStyle = '#FF4D4D'; ell(ctx, g.root + W[2][0], g.mid + W[2][1], 4, 4); ctx.fill();
    ctx.fillStyle = '#7CFF7C'; ell(ctx, g.b.x0 + 12, g.b.top - 40, 4, 4); ctx.fill();
  }
  ctx.restore();
}
