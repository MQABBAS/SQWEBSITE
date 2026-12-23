// 🏝️ Island life: the always-on decorations that make each island fun to look at.
// A swimming pool with a water slide, a playground (slide, swings, seesaw), flower beds,
// butterflies, an ice-cream cart, a kite in the park, beach umbrellas, swimmers in the sea
// and a dolphin. Cats and people play everywhere. Pure drawing; positions are fractions of the view.
import { OUTLINE as OUT, ell, rr } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';

const cat = (main, second = '#fff', pattern = 'plain') => ({ type: 'cat', pattern, colors: { main, second, third: '#fff' } });
const kid = (main, skin, hair, extra = {}) => ({ type: 'person', colors: { main, second: '#3B2A1E', third: '#2B5FAF' }, look: { skin, hair, headwear: 'none', glasses: false, size: 'kid', ...extra } });
const FOLK = {
  ginger: cat('#FFB35A'), grey: cat('#A9B0BC'), black: cat('#3B3B46', '#fff'), cream: cat('#F5E1C0'), tabby: cat('#E79A4C', '#fff', 'stripes'), white: cat('#FFFFFF', '#FFD0DC'),
  zara: kid('#FF6B8B', '#C68642', 'long'), sam: kid('#5BC0FF', '#F1C27D', 'curly'), amir: kid('#7FD17A', '#8D5524', 'short'),
  lily: kid('#B79CFF', '#FFDBAC', 'bun'), noor: kid('#FFD84D', '#C68642', 'long', { headwear: 'hijab', hijabColor: '#6BB8FF' }), vendor: { type: 'person', colors: { main: '#fff', second: '#3B2A1E', third: '#FF6B6B' }, look: { skin: '#E0AC69', hair: 'short', headwear: 'cap', glasses: false, size: 'grown' } },
};
const who = (ctx, k, x, y, t, o = {}) => drawCharacter(ctx, FOLK[k], { x, y, t, scale: 0.42, shadow: false, ...o });

// seeded flower positions so they never jump around
function rnd(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

export function tulip(ctx, x, y, col, t, i = 0) {
  const sway = Math.sin(t * 1.6 + i) * 1.5;
  ctx.strokeStyle = '#3F9A45'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sway, y - 6, x + sway, y - 11); ctx.stroke();
  ctx.fillStyle = '#4FB45A'; ell(ctx, x - 3, y - 4, 3, 1.5, -0.6); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + sway - 4, y - 15); ctx.lineTo(x + sway - 2, y - 11); ctx.lineTo(x + sway, y - 15); ctx.lineTo(x + sway + 2, y - 11); ctx.lineTo(x + sway + 4, y - 15); ctx.lineTo(x + sway + 4, y - 11); ctx.quadraticCurveTo(x + sway, y - 7, x + sway - 4, y - 11); ctx.closePath(); ctx.fill();
}
function daisy(ctx, x, y, col) {
  ctx.fillStyle = col; for (let a = 0; a < 5; a++) { ell(ctx, x + Math.cos(a * 1.257) * 3, y + Math.sin(a * 1.257) * 3, 2.4, 2.4); ctx.fill(); }
  ctx.fillStyle = '#FFD84D'; ell(ctx, x, y, 1.8, 1.8); ctx.fill();
}
export function flowerBed(ctx, x, y, bw, seed, t) {
  ctx.fillStyle = '#8A5A2B'; ell(ctx, x, y, bw / 2 + 4, 9); ctx.fill();
  ctx.fillStyle = '#6E4520'; ell(ctx, x, y + 1, bw / 2, 6); ctx.fill();
  const cols = ['#FF6B8B', '#FFD84D', '#B79CFF', '#FF9F43', '#fff', '#FF8FB1'];
  const n = Math.max(3, Math.round(bw / 9));
  for (let i = 0; i < n; i++) { const fx = x - bw / 2 + 4 + (bw - 8) * i / (n - 1 || 1), fy = y + (rnd(seed + i) - 0.5) * 6; tulip(ctx, fx, fy, cols[Math.floor(rnd(seed * 3 + i) * cols.length)], t, seed + i); }
}
function butterfly(ctx, x, y, t, col) {
  const f = Math.abs(Math.sin(t * 14));
  ctx.fillStyle = col; ell(ctx, x - 3 * f - 1, y, 3.5 * f + 0.5, 3); ctx.fill(); ell(ctx, x + 3 * f + 1, y, 3.5 * f + 0.5, 3); ctx.fill();
  ctx.fillStyle = OUT; ctx.fillRect(x - 0.6, y - 3, 1.2, 6);
}

// 🏊 the pool, with a twisty water slide, swimmers and sunbeds
function pool(ctx, cx, cy, pw, ph, t) {
  ctx.fillStyle = '#F4EBDD'; rr(ctx, cx - pw / 2 - 10, cy - ph / 2 - 8, pw + 20, ph + 16, 14); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  const g = ctx.createLinearGradient(0, cy - ph / 2, 0, cy + ph / 2); g.addColorStop(0, '#7FE3FF'); g.addColorStop(1, '#2FA8E0');
  ctx.fillStyle = g; rr(ctx, cx - pw / 2, cy - ph / 2, pw, ph, 10); ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
  // lane rope and sparkles
  ctx.strokeStyle = '#FF6B6B'; ctx.setLineDash([5, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - pw / 2 + 6, cy); ctx.lineTo(cx + pw / 2 - 6, cy); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) { const sx = cx - pw / 2 + 10 + ((i * 37 + t * 9) % (pw - 20)), sy = cy - ph / 2 + 8 + (i * 13 % (ph - 14)); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + 4, sy - 2, sx + 8, sy); ctx.stroke(); }
  // swimmers: only head and shoulders above the water
  const swim = [['ginger', 0.25, 0.3, 1], ['zara', 0.62, 0.72, -1], ['grey', 0.75, 0.28, -1], ['sam', 0.38, 0.7, 1]];
  swim.forEach(([k, fx, fy, dir], i) => {
    const sx = cx - pw / 2 + pw * ((fx + Math.sin(t * 0.4 + i * 2) * 0.12 + 1) % 1), sy = cy - ph / 2 + ph * fy + Math.sin(t * 3 + i) * 1.5;
    ctx.save(); ctx.beginPath(); ctx.rect(sx - 30, sy - 60, 60, 52); ctx.clip();
    who(ctx, k, sx, sy + 6, t, { anim: 'walk', facing: Math.cos(t * 0.4 + i * 2) > 0 ? dir : -dir });
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5; ell(ctx, sx, sy - 8, 12 + Math.sin(t * 4 + i) * 1.5, 3); ctx.stroke();
  });
  // rubber duck
  ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🦆', cx + Math.sin(t * 0.6) * pw * 0.3, cy - ph * 0.22 + Math.sin(t * 2) * 1.5);
  // water slide on the right: a ladder tower and a curly blue chute
  const tx = cx + pw / 2 + 4, ty = cy - ph / 2 - 6;
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.fillStyle = '#FFD84D';
  ctx.fillRect(tx + 8, ty - 46, 4, 50); ctx.strokeRect(tx + 8, ty - 46, 4, 50); ctx.fillRect(tx + 24, ty - 46, 4, 50); ctx.strokeRect(tx + 24, ty - 46, 4, 50);
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(tx + 10, ty - 40 + i * 8); ctx.lineTo(tx + 26, ty - 40 + i * 8); ctx.stroke(); }
  ctx.fillStyle = '#FF6B6B'; rr(ctx, tx + 4, ty - 52, 28, 8, 3); ctx.fill(); ctx.stroke();
  const chute = [[tx + 8, ty - 48], [tx - 20, ty - 44], [tx - 26, ty - 24], [tx - 6, ty - 16], [tx - 18, ty + 4]];
  ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(...chute[0]); ctx.bezierCurveTo(...chute[1], ...chute[2], ...chute[3]); ctx.quadraticCurveTo(tx + 6, ty - 6, chute[4][0], chute[4][1]); ctx.stroke();
  ctx.strokeStyle = '#5BC0FF'; ctx.lineWidth = 8; ctx.stroke(); ctx.lineCap = 'butt';
  // a cat zooming down every few seconds, then a splash
  const k = (t % 4) / 1.2;
  if (k < 1) {
    const p = k < 0.6 ? bez(chute[0], chute[1], chute[2], chute[3], k / 0.6) : quad(chute[3], [tx + 6, ty - 6], chute[4], (k - 0.6) / 0.4);
    who(ctx, 'tabby', p[0], p[1] + 4, t, { anim: 'jump', scale: 0.32 });
  } else if (k < 1.6) {
    const s = (k - 1) / 0.6; ctx.fillStyle = `rgba(255,255,255,${1 - s})`;
    for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI; ell(ctx, chute[4][0] - 6 + Math.cos(a) * 14 * s, chute[4][1] + 6 + Math.sin(a) * 16 * s, 2.5, 2.5); ctx.fill(); }
  }
  // sunbeds with relaxing cats
  for (let i = 0; i < 2; i++) {
    const bx = cx - pw / 2 - 10 + i * 34, by = cy + ph / 2 + 22;
    ctx.fillStyle = ['#FF8FB1', '#6BB8FF'][i]; rr(ctx, bx, by - 5, 28, 9, 3); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '13px sans-serif'; ctx.fillText(i ? '😸' : '😎', bx + 9, by - 7);
  }
}
const bez = (a, b, c, d, s) => { const u = 1 - s; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * s * b[j] + 3 * u * s * s * c[j] + s * s * s * d[j]); };
const quad = (a, b, c, s) => { const u = 1 - s; return [0, 1].map(j => u * u * a[j] + 2 * u * s * b[j] + s * s * c[j]); };

// 🛝 playground: a slide with cats taking turns
function slide(ctx, x, y, t) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.fillStyle = '#B79CFF'; ctx.fillRect(x - 22, y - 44, 4, 44); ctx.strokeRect(x - 22, y - 44, 4, 44); ctx.fillRect(x - 8, y - 44, 4, 44); ctx.strokeRect(x - 8, y - 44, 4, 44);
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x - 20, y - 36 + i * 8); ctx.lineTo(x - 6, y - 36 + i * 8); ctx.stroke(); }
  ctx.fillStyle = '#FFD84D'; rr(ctx, x - 26, y - 50, 26, 7, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FF6B6B'; ctx.beginPath(); ctx.moveTo(x - 2, y - 50); ctx.quadraticCurveTo(x + 14, y - 40, x + 30, y - 4); ctx.lineTo(x + 40, y - 4); ctx.lineTo(x + 40, y + 2); ctx.lineTo(x + 26, y + 2); ctx.quadraticCurveTo(x + 10, y - 34, x - 2, y - 43); ctx.closePath(); ctx.fill(); ctx.stroke();
  const k = (t % 3) / 3, kids = ['white', 'amir', 'black'], k2 = kids[Math.floor(t / 3) % 3];
  if (k < 0.45) who(ctx, k2, x - 14, y - (k / 0.45) * 50, t, { anim: 'walk', scale: 0.32 });
  else if (k < 0.75) { const s = (k - 0.45) / 0.3; who(ctx, k2, x + s * 34, y - 50 + s * 46 - 2, t, { anim: 'jump', scale: 0.32 }); }
  else who(ctx, k2, x + 46 + (k - 0.75) * 40, y + 2, t, { anim: 'run', scale: 0.32 });
}
function swings(ctx, x, y, t) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = '#5BC0FF';
  ctx.beginPath(); ctx.moveTo(x - 34, y); ctx.lineTo(x - 26, y - 54); ctx.lineTo(x - 18, y); ctx.moveTo(x + 18, y); ctx.lineTo(x + 26, y - 54); ctx.lineTo(x + 34, y); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 28, y - 54); ctx.lineTo(x + 28, y - 54); ctx.stroke();
  ['noor', 'ginger'].forEach((k, i) => {
    const a = Math.sin(t * 2.4 + i * 1.7) * 0.55, px = x - 10 + i * 20, py = y - 54, L = 40;
    const sx = px + Math.sin(a) * L, sy = py + Math.cos(a) * L;
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
    who(ctx, k, sx, sy + 4, t, { anim: 'crouch', scale: 0.3, facing: a > 0 ? 1 : -1 });
    ctx.fillStyle = '#A0703C'; rr(ctx, sx - 7, sy - 1, 14, 4, 2); ctx.fill(); ctx.stroke();
  });
}
function seesaw(ctx, x, y, t) {
  const a = Math.sin(t * 1.8) * 0.28;
  ctx.fillStyle = '#FF9F43'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x, y - 12); ctx.lineTo(x + 8, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(x, y - 12); ctx.rotate(a);
  ctx.fillStyle = '#7FD17A'; rr(ctx, -36, -3, 72, 6, 3); ctx.fill(); ctx.stroke();
  ctx.restore();
  who(ctx, 'cream', x - Math.cos(a) * 30, y - 12 - Math.sin(a) * 30 - 3, t, { scale: 0.3, facing: 1, anim: a < 0 ? 'jump' : 'idle' });
  who(ctx, 'lily', x + Math.cos(a) * 30, y - 12 + Math.sin(a) * 30 - 3, t, { scale: 0.3, facing: -1, anim: a > 0 ? 'jump' : 'idle' });
}
// 🍦 ice-cream cart with a queue
function iceCream(ctx, x, y, t) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.fillStyle = '#fff'; rr(ctx, x - 22, y - 24, 44, 22, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FF8FB1'; ctx.fillRect(x - 22, y - 16, 44, 5);
  ctx.fillStyle = OUT; ell(ctx, x - 13, y, 5, 5); ctx.fill(); ell(ctx, x + 13, y, 5, 5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 52); ctx.stroke();
  ['#FF6B8B', '#fff', '#FFD84D', '#fff'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - 62); ctx.arc(x, y - 52, 26, Math.PI + i * Math.PI / 4, Math.PI + (i + 1) * Math.PI / 4); ctx.closePath(); ctx.fill(); ctx.stroke(); });
  ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🍦', x, y - 31);
  who(ctx, 'vendor', x - 4, y - 22, t, { scale: 0.28 });
  who(ctx, 'grey', x + 34, y + 4, t, { scale: 0.32, facing: -1, anim: Math.sin(t * 2) > 0.8 ? 'jump' : 'idle' });
}
// 🏐 two friends passing a beach ball
function ballGame(ctx, x, y, t) {
  const k = (t % 2) / 2, ping = Math.floor(t / 2) % 2, s = ping ? 1 - k : k;
  who(ctx, 'amir', x - 40, y, t, { scale: 0.34, facing: 1, anim: s < 0.15 ? 'jump' : 'idle' });
  who(ctx, 'black', x + 40, y, t, { scale: 0.34, facing: -1, anim: s > 0.85 ? 'jump' : 'idle' });
  const bx = x - 34 + 68 * s, by = y - 26 - Math.sin(s * Math.PI) * 34;
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ell(ctx, bx, y + 2, 6, 2); ctx.fill();
  ['#FF6B6B', '#fff', '#5BC0FF', '#FFD84D'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(bx, by); ctx.arc(bx, by, 7, i * Math.PI / 2 + t * 4, (i + 1) * Math.PI / 2 + t * 4); ctx.closePath(); ctx.fill(); });
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ell(ctx, bx, by, 7, 7); ctx.stroke();
}
// 🪁 a kite on a cotton string in the open park
function kite(ctx, x, y, t) {
  who(ctx, 'sam', x, y, t, { scale: 0.34, facing: 1 });
  const kx = x - 10 + Math.sin(t * 0.9) * 10, ky = y - 130 + Math.cos(t * 1.3) * 8;
  ctx.strokeStyle = 'rgba(74,59,42,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 6, y - 22); ctx.quadraticCurveTo(x + 20, y - 60, kx, ky + 12); ctx.stroke();
  ctx.save(); ctx.translate(kx, ky); ctx.rotate(Math.sin(t * 1.7) * 0.15);
  ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 0); ctx.lineTo(0, 14); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#FF6B6B'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#FF6B8B'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 14); for (let i = 1; i < 5; i++) ctx.lineTo(Math.sin(t * 5 + i) * 4, 14 + i * 6); ctx.stroke();
  ctx.restore();
}
// ⛱️ beach umbrella and towel with a sunbathing cat
function umbrella(ctx, x, y, col, face) {
  ctx.fillStyle = col; rr(ctx, x - 18, y - 4, 30, 10, 3); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(face, x - 8, y + 1);
  ctx.beginPath(); ctx.moveTo(x + 14, y + 6); ctx.lineTo(x + 8, y - 34); ctx.stroke();
  [col, '#fff', col, '#fff'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + 8, y - 34); ctx.arc(x + 8, y - 30, 22, Math.PI + i * Math.PI / 4 - 0.1, Math.PI + (i + 1) * Math.PI / 4 - 0.1); ctx.closePath(); ctx.fill(); ctx.stroke(); });
}
// 🛟 a swimmer in a rubber ring, and a dolphin jumping now and then
function ringSwimmer(ctx, x, y, t, k, col) {
  const by = y + Math.sin(t * 2 + x) * 2;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 30, by - 60, 60, 54); ctx.clip(); who(ctx, k, x, by + 4, t, { scale: 0.34 }); ctx.restore();
  ctx.strokeStyle = col; ctx.lineWidth = 6; ell(ctx, x, by - 6, 14, 5); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.setLineDash([5, 7]); ell(ctx, x, by - 6, 14, 5); ctx.stroke(); ctx.setLineDash([]);
}
function dolphin(ctx, x, y, t) {
  const k = (t % 7) / 1.6; if (k > 1) return;
  const dx = x - 40 + k * 80, dy = y - Math.sin(k * Math.PI) * 40, a = -Math.cos(k * Math.PI) * 0.9;
  ctx.save(); ctx.translate(dx, dy); ctx.rotate(a);
  ctx.fillStyle = '#7FA8C9'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, 0, 0, 18, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(4, -13); ctx.lineTo(6, -5); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-25, -6); ctx.lineTo(-24, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = OUT; ell(ctx, 10, -2, 1.5, 1.5); ctx.fill();
  ctx.restore();
}
// 🐈 a cat chasing a butterfly round and round
function chase(ctx, x, y, t, k) {
  const a = t * 0.9, cx = x + Math.cos(a) * 34, cy = y + Math.sin(a) * 12;
  const bx = x + Math.cos(a + 0.6) * 38, by = y + Math.sin(a + 0.6) * 12 - 26 + Math.sin(t * 5) * 4;
  who(ctx, k, cx, cy, t, { scale: 0.32, anim: 'run', facing: -Math.sin(a) > 0 ? 1 : -1 });
  butterfly(ctx, bx, by, t, '#FF8FB1');
}

// 🏝️ Banana Island (isle 1)
export function drawBananaLife(ctx, w, h, t, back) {
  if (back) {
    // flower beds and scattered daisies on the grass
    [[0.24, 0.57, 70], [0.42, 0.66, 40], [0.58, 0.66, 40], [0.76, 0.57, 70], [0.4, 0.48, 46], [0.6, 0.48, 46], [0.2, 0.92, 60], [0.9, 0.62, 40]].forEach(([fx, fy, bw], i) => flowerBed(ctx, w * fx, h * fy, bw, i * 7 + 1, t));
    for (let i = 0; i < 40; i++) { const a = rnd(i) * Math.PI * 2, r = 0.35 + rnd(i + 50) * 0.6; const fx = 0.5 + Math.cos(a) * 0.42 * r, fy = 0.6 + Math.sin(a) * 0.27 * r; daisy(ctx, w * fx, h * fy, ['#fff', '#FFE06B', '#FF8FB1'][i % 3]); }
    // beach and sea fun
    umbrella(ctx, w * 0.72, h * 0.95, '#FF6B6B', '😎');
    umbrella(ctx, w * 0.27, h * 0.955, '#6BB8FF', '😺');
    ringSwimmer(ctx, w * 0.035, h * 0.27, t, 'white', '#FF6B6B');
    ringSwimmer(ctx, w * 0.9, h * 0.255, t + 1, 'zara', '#FFD84D');
    dolphin(ctx, w * 0.14, h * 0.26, t);
    pool(ctx, w * 0.5, h * 0.565, w * 0.13, h * 0.1, t);
    return;
  }
  slide(ctx, w * 0.22, h * 0.67, t);
  swings(ctx, w * 0.79, h * 0.66, t);
  iceCream(ctx, w * 0.6, h * 0.82, t);
  ballGame(ctx, w * 0.25, h * 0.47, t);
  kite(ctx, w * 0.065, h * 0.5, t);
  chase(ctx, w * 0.77, h * 0.5, t, 'tabby');
  for (let i = 0; i < 4; i++) butterfly(ctx, w * (0.3 + i * 0.13) + Math.sin(t * 0.7 + i * 2) * 30, h * (0.6 + (i % 2) * 0.08) + Math.cos(t * 1.1 + i) * 14, t + i, ['#FFD84D', '#B79CFF', '#7FE3FF', '#FF9F43'][i]);
}

// 🌴 Sunny Isle and ✈️ Sky Port get some life too
export function drawIsleLife(ctx, w, h, t, isle) {
  if (isle === 2) {
    [[0.33, 0.78, 60], [0.6, 0.78, 50], [0.5, 0.56, 50]].forEach(([fx, fy, bw], i) => flowerBed(ctx, w * fx, h * fy, bw, i * 5 + 3, t));
    umbrella(ctx, w * 0.7, h * 0.94, '#FFD84D', '😸');
    ringSwimmer(ctx, w * 0.06, h * 0.38, t, 'ginger', '#7FD17A');
    dolphin(ctx, w * 0.93, h * 0.45, t + 3);
    ballGame(ctx, w * 0.55, h * 0.68, t);
    chase(ctx, w * 0.32, h * 0.47, t, 'white');
    slide(ctx, w * 0.4, h * 0.66, t);
    swings(ctx, w * 0.8, h * 0.84, t);
    for (let i = 0; i < 3; i++) butterfly(ctx, w * (0.3 + i * 0.2) + Math.sin(t * 0.7 + i * 2) * 30, h * 0.6 + Math.cos(t * 1.1 + i) * 14, t + i, ['#FFD84D', '#B79CFF', '#FF8FB1'][i]);
  } else if (isle === 3) {
    [[0.3, 0.9, 50], [0.7, 0.9, 50], [0.86, 0.72, 40]].forEach(([fx, fy, bw], i) => flowerBed(ctx, w * fx, h * fy, bw, i * 9 + 5, t));
    chase(ctx, w * 0.5, h * 0.92, t, 'black');
    ringSwimmer(ctx, w * 0.94, h * 0.38, t, 'grey', '#FF6B6B');
    iceCream(ctx, w * 0.33, h * 0.7, t);
  } else if (isle === 5) {
    miniWheel(ctx, w * 0.5, h * 0.64, Math.min(w, h) * 0.07, t);
    [[0.36, 0.92, 50], [0.64, 0.92, 50]].forEach(([fx, fy, bw], i) => flowerBed(ctx, w * fx, h * fy, bw, i * 5 + 17, t));
    balloons(ctx, w * 0.1, h * 0.66, t); balloons(ctx, w * 0.9, h * 0.68, t + 2);
    chase(ctx, w * 0.5, h * 0.86, t, 'black');
  } else if (isle === 4) {
    paddock(ctx, w * 0.5, h * 0.66, w * 0.16, h * 0.08, t);
    [[0.34, 0.9, 50], [0.66, 0.9, 50]].forEach(([fx, fy, bw], i) => flowerBed(ctx, w * fx, h * fy, bw, i * 7 + 11, t));
    hayBales(ctx, w * 0.12, h * 0.56); hayBales(ctx, w * 0.9, h * 0.58);
    chase(ctx, w * 0.42, h * 0.84, t, 'ginger');
    for (let i = 0; i < 2; i++) butterfly(ctx, w * (0.4 + i * 0.2) + Math.sin(t * 0.7 + i * 2) * 30, h * 0.58 + Math.cos(t * 1.1 + i) * 14, t + i, ['#FFD84D', '#FF8FB1'][i]);
  }
}

// 🎡 a little Ferris wheel turning in the middle of Fun Park
function miniWheel(ctx, x, y, r, t) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r * 0.6, r * 1.2); ctx.lineTo(0, 0); ctx.lineTo(r * 0.6, r * 1.2); ctx.stroke();
  ctx.strokeStyle = '#FF6FA8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  const cols = ['#FFD84D', '#5BC0FF', '#7FD17A', '#FF8F5A', '#B79CFF', '#FF6B8B'];
  for (let i = 0; i < 6; i++) {
    const a = t * 0.5 + i * Math.PI / 3, cx = Math.cos(a) * r, cy = Math.sin(a) * r;
    ctx.strokeStyle = 'rgba(74,59,42,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cx, cy); ctx.stroke();
    ctx.fillStyle = cols[i]; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(ctx, cx - 6, cy, 12, 9, 3); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#FFD84D'; ell(ctx, 0, 0, 4, 4); ctx.fill(); ctx.stroke();
  ctx.restore();
}
// 🎈 a bunch of balloons bobbing on strings
function balloons(ctx, x, y, t) {
  const cols = ['#FF6B8B', '#FFD84D', '#5BC0FF'];
  cols.forEach((c, i) => {
    const bx = x + (i - 1) * 10 + Math.sin(t * 1.3 + i) * 3, by = y - 40 - i % 2 * 8;
    ctx.strokeStyle = 'rgba(74,59,42,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by + 9); ctx.stroke();
    ctx.fillStyle = c; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, bx, by, 8, 10); ctx.fill(); ctx.stroke();
  });
}

// 🐴 a white-fenced paddock with a pony trotting round it
function paddock(ctx, x, y, rx, ry, t) {
  ctx.fillStyle = '#A6DE7E'; ell(ctx, x, y, rx, ry); ctx.fill();
  const a = t * 0.6, px = x + Math.cos(a) * rx * 0.62, py = y + Math.sin(a) * ry * 0.5, dir = -Math.sin(a) >= 0 ? 1 : -1;
  ctx.save(); ctx.translate(px, py); ctx.scale(dir, 1); ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  const b = Math.abs(Math.sin(t * 8)) * 2;
  ctx.fillStyle = '#8A5A3B';
  for (const lx of [-9, -5, 5, 9]) { ctx.fillRect(lx - 1.5, -10 - b, 3, 10 + b * (lx % 2 ? 0 : 0.5)); }
  ell(ctx, 0, -14 - b, 13, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -18 - b); ctx.lineTo(14, -28 - b); ctx.lineTo(20, -24 - b); ctx.lineTo(13, -15 - b); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3B2A20'; ctx.fillRect(-15, -16 - b, 3, 10);
  ctx.restore();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) { const k = i / 18 * Math.PI * 2; if (Math.sin(k) < -0.1) continue; const fx = x + Math.cos(k) * rx, fy = y + Math.sin(k) * ry; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 10); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(x, y - 7, rx, ry, 0, -0.1, Math.PI + 0.1); ctx.stroke();
}
function hayBales(ctx, x, y) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  for (const [dx, dy] of [[-12, 0], [12, 0], [0, -12]]) { ctx.fillStyle = '#F2D58A'; rr(ctx, x + dx - 11, y + dy - 10, 22, 12, 3); ctx.fill(); ctx.stroke(); }
}
