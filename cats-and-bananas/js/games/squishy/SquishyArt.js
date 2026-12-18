// 🧸 Squishy Studio pictures: the squishy body, its face, topping, two-tone colours, paint and
// accessories, plus the photo booth backdrops. Shared by the stage, the shelves, the bag and the panels.
import { OUTLINE as OUT, ell, rr, text, star, heart, rng, shade } from '../../core/Renderer.js';
import * as Q from './Squishy.js';

const TAU = Math.PI * 2;

export function smoothPath(ctx, pts, ox = 0, oy = 0) {
  const n = pts.length;
  ctx.beginPath();
  const m0x = (pts[n - 1].x + pts[0].x) / 2 + ox, m0y = (pts[n - 1].y + pts[0].y) / 2 + oy;
  ctx.moveTo(m0x, m0y);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    ctx.quadraticCurveTo(p.x + ox, p.y + oy, (p.x + q.x) / 2 + ox, (p.y + q.y) / 2 + oy);
  }
  ctx.closePath();
}
export const idxAt = a => ((Math.round(((a + Math.PI / 2) / TAU) * Q.N) % Q.N) + Q.N) % Q.N;

// st: { t, R, mood: 'idle'|'squish'|'stretch'|'happy', blink, sx, sy, cx, cy (centroid) }
export function drawSquishy(ctx, sq, pts, st) {
  const shape = Q.item('shape', sq.shape), col = Q.item('color', sq.color);
  const R = st.R, t = st.t || 0;
  const cx = st.cx ?? 0, cy = st.cy ?? 0, sx = st.sx ?? 1, sy = st.sy ?? 1;
  const galaxy = sq.pattern === 'galaxy';
  const donut = shape.id === 'donut';
  // body
  ctx.save();
  ctx.lineJoin = 'round';
  smoothPath(ctx, pts);
  const g = ctx.createRadialGradient(cx - R * 0.35 * sx, cy - R * 0.4 * sy, R * 0.1, cx, cy, R * 1.35);
  if (galaxy) { g.addColorStop(0, '#6D5BD0'); g.addColorStop(0.6, '#3B2A7A'); g.addColorStop(1, '#1D1640'); }
  else if (donut) { g.addColorStop(0, '#F3C995'); g.addColorStop(1, '#C98B4F'); }
  else { g.addColorStop(0, col.c); g.addColorStop(0.75, col.c); g.addColorStop(1, col.c2); }
  ctx.fillStyle = g;
  if (sq.fx === 'glow' && !st.plain) { ctx.shadowColor = col.c2; ctx.shadowBlur = R * (0.3 + 0.08 * Math.sin(t * 3)); }
  ctx.fill(); ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)';
  ctx.lineWidth = Math.max(2, R / 30); ctx.strokeStyle = OUT; ctx.stroke();
  // inside the body: icing, patterns, extras
  ctx.save(); smoothPath(ctx, pts); ctx.clip();
  if (donut) {   // icing: a wavy smaller copy of the outline
    const ic = pts.map((p, i) => { const k = 0.86 + 0.04 * Math.sin(i * 1.7); return { x: cx + (p.x - cx) * k, y: cy + (p.y - cy) * k }; });
    smoothPath(ctx, ic); const gi = ctx.createLinearGradient(0, cy - R, 0, cy + R); gi.addColorStop(0, col.c); gi.addColorStop(1, col.c2);
    ctx.fillStyle = gi; ctx.fill(); ctx.save(); smoothPath(ctx, ic); ctx.clip();
    drawTwoTone(ctx, sq, st); drawPattern(ctx, sq, st, galaxy); ctx.restore();
  } else { drawTwoTone(ctx, sq, st); drawPattern(ctx, sq, st, galaxy); }
  drawDoodle(ctx, sq, st);
  if (shape.drip) {    // cake: a frosting top with drips
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath();
    const top = cy - R * 0.9 * sy, w = R * 1.2 * sx;
    ctx.moveTo(cx - w, top - R);
    ctx.lineTo(cx - w, top + R * 0.25 * sy);
    for (let i = 0; i <= 8; i++) { const x = cx - w + (i / 8) * 2 * w; const d = (i % 2 ? 0.42 : 0.2) * R * sy; ctx.quadraticCurveTo(x - w / 16, top + d, x, top + R * 0.25 * sy); }
    ctx.lineTo(cx + w, top - R); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col.c2; for (let i = 0; i < 5; i++) { ell(ctx, cx - w * 0.6 + i * w * 0.3, top + R * 0.12 * sy, R * 0.05, R * 0.05); ctx.fill(); }
  }
  // soft shading at the bottom + a shiny highlight
  const sh = ctx.createLinearGradient(0, cy, 0, cy + R * 1.1 * sy);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(74,59,42,.18)');
  ctx.fillStyle = sh; ctx.fillRect(cx - R * 2, cy, R * 4, R * 2);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ell(ctx, cx - R * 0.42 * sx, cy - R * 0.5 * sy, R * 0.22 * sx, R * 0.12 * sy, -0.5); ctx.fill();
  ell(ctx, cx - R * 0.16 * sx, cy - R * 0.64 * sy, R * 0.06 * sx, R * 0.05 * sy); ctx.fill();
  if (sq.fx === 'rainbow') {   // a rainbow shimmer that slides across
    const k = ((t * 0.35) % 1.6) - 0.3, gr = ctx.createLinearGradient(cx - R * 1.4, cy - R, cx + R * 1.4, cy + R);
    const hues = ['255,90,110', '255,170,60', '255,230,80', '90,220,120', '80,170,255', '170,110,255'];
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    hues.forEach((h, i) => gr.addColorStop(Math.max(0.01, Math.min(0.99, k + (i - 2.5) * 0.06)), `rgba(${h},.38)`));
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr; ctx.fillRect(cx - R * 2, cy - R * 2, R * 4, R * 4);
  }
  ctx.restore();
  // donut hole (drawn on top, in the table colour, with an outline)
  if (donut) {
    ctx.fillStyle = st.holeColor || '#F7E3C6';
    ell(ctx, cx, cy - R * 0.05 * sy, R * 0.3 * sx, R * 0.24 * sy); ctx.fill(); ctx.stroke();
  }
  // ears: inner colour / banana tips / peach line
  const ears = shape.ears;
  if (ears === 'cat' || ears === 'bear' || ears === 'bunny') {
    const as = ears === 'cat' ? [-0.62, 0.62] : ears === 'bear' ? [-0.78, 0.78] : [-0.3, 0.3];
    for (const d of as) {
      const p = pts[idxAt(-Math.PI / 2 + d)], k = ears === 'bunny' ? 0.78 : 0.8;
      const x = cx + (p.x - cx) * k, y = cy + (p.y - cy) * k;
      ctx.fillStyle = 'rgba(255,143,177,.75)';
      if (ears === 'bunny') ell(ctx, x, y + R * 0.08, R * 0.08 * sx, R * 0.2 * sy); else ell(ctx, x, y, R * 0.11 * sx, R * 0.1 * sy);
      ctx.fill();
    }
  }
  if (shape.bend) {   // banana: brown tips
    for (const a of [0, Math.PI]) { const p = pts[idxAt(a)]; ctx.fillStyle = '#6B4A2B'; ell(ctx, p.x, p.y, R * 0.07, R * 0.07); ctx.fill(); }
  }
  if (shape.id === 'peach') {
    const p = pts[0]; ctx.strokeStyle = 'rgba(200,90,90,.5)'; ctx.lineWidth = R / 40;
    ctx.beginPath(); ctx.moveTo(p.x, p.y + R * 0.04); ctx.quadraticCurveTo(p.x - R * 0.12, cy - R * 0.3 * sy, p.x - R * 0.05, cy); ctx.stroke();
  }
  // face
  drawFace(ctx, sq, st, shape, pts);
  // topping, sat on the top point and turned with it
  drawTopping(ctx, sq, st, pts);
  // accessories, worn on top of everything
  drawAccs(ctx, sq, st);
  ctx.restore();
}

// ---------- two-tone colours ----------
function drawTwoTone(ctx, sq, st) {
  if (!sq.color2 || sq.color2 === 'none') return;
  const R = st.R, cx = st.cx ?? 0, cy = st.cy ?? 0, sx = st.sx ?? 1, sy = st.sy ?? 1, t = st.t || 0;
  const c = Q.item('color2', sq.color2);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sx, sy);
  const g = ctx.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.1, 0, 0, R * 1.35);
  g.addColorStop(0, c.c); g.addColorStop(0.75, c.c); g.addColorStop(1, c.c2);
  ctx.fillStyle = g;
  switch (sq.split) {
    case 'half': ctx.beginPath(); ctx.moveTo(0, -R * 2);
      for (let y = -R * 2; y <= R * 2; y += R * 0.1) ctx.lineTo(Math.sin(y / R * 5) * R * 0.04, y);
      ctx.lineTo(R * 3, R * 2); ctx.lineTo(R * 3, -R * 2); ctx.closePath(); ctx.fill(); break;
    case 'top': ctx.beginPath(); ctx.moveTo(-R * 3, R * 0.1);
      for (let x = -R * 3; x <= R * 3; x += R * 0.1) ctx.lineTo(x, R * 0.1 + Math.sin(x / R * 6) * R * 0.06);
      ctx.lineTo(R * 3, R * 3); ctx.lineTo(-R * 3, R * 3); ctx.closePath(); ctx.fill(); break;
    case 'ombre': { const o = ctx.createLinearGradient(0, -R, 0, R); o.addColorStop(0, c.c + '00'); o.addColorStop(0.45, c.c + '66'); o.addColorStop(1, c.c2);
      ctx.fillStyle = o; ctx.fillRect(-R * 3, -R * 3, R * 6, R * 6); break; }
    case 'swirl': ctx.strokeStyle = c.c; ctx.lineWidth = R * 0.2; ctx.lineCap = 'round'; ctx.beginPath();
      for (let a = 0.4; a < 16; a += 0.12) { const rad = a * R * 0.085, x = Math.cos(a + t * 0.2) * rad, y = Math.sin(a + t * 0.2) * rad; a > 0.4 ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); break;
    case 'dots': { const r = rng(11 + sq.color2.length);
      for (let i = 0; i < 7; i++) { ell(ctx, (r() - 0.5) * R * 2.1, (r() - 0.5) * R * 2.1, R * (0.16 + r() * 0.14), R * (0.16 + r() * 0.14)); ctx.fill(); } break; }
  }
  ctx.restore();
}

// ---------- paint on the body ----------
const UNP = new Map();
const unp = str => { let v = UNP.get(str); if (!v) { if (UNP.size > 800) UNP.clear(); v = Q.unpack(str) || []; UNP.set(str, v); } return v; };
export function drawStrokes(ctx, doodle, R) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const d of doodle || []) {
    const v = unp(d.p), col = Q.INKS[d.c] || Q.INKS[0], w = (Q.BRUSHES[d.w] || Q.BRUSHES[0]) * R;
    if (v.length < 2) continue;
    if (v.length === 2) { ctx.fillStyle = col; ell(ctx, v[0] * R, v[1] * R, w / 2, w / 2); ctx.fill(); continue; }
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(v[0] * R, v[1] * R);
    for (let i = 2; i < v.length; i += 2) ctx.lineTo(v[i] * R, v[i + 1] * R);
    ctx.stroke();
  }
}
function drawDoodle(ctx, sq, st) {
  if (!sq.doodle?.length) return;
  ctx.save(); ctx.translate(st.cx ?? 0, st.cy ?? 0); ctx.scale(st.sx ?? 1, st.sy ?? 1);
  drawStrokes(ctx, sq.doodle, st.R);
  ctx.restore();
}

// ---------- accessories ----------
// each is drawn in a 100-unit box (100 = R) around its spot
function drawAccs(ctx, sq, st) {
  if (!sq.acc?.length) return;
  const R = st.R, cx = st.cx ?? 0, cy = st.cy ?? 0, sx = st.sx ?? 1, sy = st.sy ?? 1;
  for (const a of sq.acc) {
    ctx.save(); ctx.translate(cx + a.x * R * sx, cy + a.y * R * sy); ctx.scale(R / 100 * sx, R / 100 * sy);
    ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    drawAcc(ctx, a.id, st.t || 0, st.mood);
    ctx.restore();
  }
}
export function drawAcc(ctx, id, t = 0, mood = 'idle') {
  const fs = (f) => { ctx.fillStyle = f; ctx.fill(); ctx.stroke(); };
  switch (id) {
    case 'glasses': ctx.lineWidth = 4;
      for (const x of [-28, 28]) { ctx.beginPath(); ctx.arc(x, 0, 16, 0, TAU); fs('rgba(190,230,255,.35)'); }
      ctx.beginPath(); ctx.moveTo(-12, -3); ctx.quadraticCurveTo(0, -10, 12, -3); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, -34, -6, 4, 2.5, -0.5); ctx.fill(); ell(ctx, 22, -6, 4, 2.5, -0.5); ctx.fill(); break;
    case 'monocle': ctx.lineWidth = 4; ctx.strokeStyle = '#C9962E'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fillStyle = 'rgba(190,230,255,.35)'; ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(12, 12); ctx.quadraticCurveTo(24, 40, 10, 58); ctx.stroke(); break;
    case 'bowtie': ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, -15); ctx.lineTo(-26, 15); ctx.closePath(); fs('#E2456B');
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, -15); ctx.lineTo(26, 15); ctx.closePath(); fs('#E2456B');
      ctx.fillStyle = '#fff'; for (const [x, y] of [[-16, -4], [-12, 7], [16, -4], [12, 7]]) { ell(ctx, x, y, 2.5, 2.5); ctx.fill(); }
      ctx.beginPath(); rr(ctx, -7, -8, 14, 16, 4); fs('#C2304F'); break;
    case 'scarf': {
      ctx.beginPath(); ctx.moveTo(-78, -10); ctx.quadraticCurveTo(0, 16, 78, -10); ctx.lineTo(78, 10); ctx.quadraticCurveTo(0, 36, -78, 10); ctx.closePath(); fs('#E2456B');
      ctx.save(); ctx.clip(); ctx.fillStyle = '#fff'; for (let x = -80; x < 80; x += 24) ctx.fillRect(x, -20, 9, 60); ctx.restore();
      ctx.beginPath(); ctx.moveTo(-78, -10); ctx.quadraticCurveTo(0, 16, 78, -10); ctx.lineTo(78, 10); ctx.quadraticCurveTo(0, 36, -78, 10); ctx.closePath(); ctx.stroke();
      const sw = Math.sin(t * 2) * 3;
      ctx.beginPath(); ctx.moveTo(28, 16); ctx.lineTo(46 + sw, 62); ctx.lineTo(28 + sw, 66); ctx.lineTo(14, 20); ctx.closePath(); fs('#E2456B');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(32 + sw, 60); ctx.lineTo(42 + sw, 56); ctx.stroke(); break; }
    case 'necklace': for (let i = 0; i <= 10; i++) { const x = -56 + i * 11.2, y = 22 * (1 - (x / 56) ** 2); ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); fs('#FFF8EE'); } break;
    case 'tophat': ctx.beginPath(); ell(ctx, 0, 0, 38, 9); fs('#3B3147');
      ctx.beginPath(); rr(ctx, -24, -44, 48, 44, 5); fs('#3B3147');
      ctx.fillStyle = '#FF6B8B'; ctx.fillRect(-23, -14, 46, 9); ctx.strokeRect(-23, -14, 46, 9);
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-18, -40, 6, 24); break;
    case 'cap': ctx.beginPath(); ctx.moveTo(-40, 2); ctx.quadraticCurveTo(-40, -42, 0, -42); ctx.quadraticCurveTo(40, -42, 40, 2); ctx.closePath(); fs('#3FA3FF');
      ctx.beginPath(); ctx.moveTo(20, 2); ctx.quadraticCurveTo(60, -6, 72, 4); ctx.quadraticCurveTo(50, 12, 20, 8); ctx.closePath(); fs('#2F7FD0');
      ctx.fillStyle = '#FFE06B'; ell(ctx, 0, -42, 6, 4); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, 0); ctx.stroke(); break;
    case 'headphones': ctx.lineWidth = 9; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(0, 52, 74, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = '#9B6BFF'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = OUT;
      for (const x of [-72, 72]) { ctx.beginPath(); rr(ctx, x - 12, 30, 24, 36, 10); fs('#9B6BFF'); ctx.fillStyle = '#FFD1F0'; ell(ctx, x, 48, 6, 10); ctx.fill(); }
      if (mood !== 'squish') for (let i = 0; i < 2; i++) text(ctx, '♪', 92 + i * 14, 12 - i * 16 - ((t * 20 + i * 9) % 18), { size: 18, color: '#9B6BFF', width: 3 });
      break;
    case 'flowers': for (let i = 0; i < 5; i++) { const x = -48 + i * 24, y = 0.006 * x * x - 4, col = ['#FFB3D1', '#FFE06B', '#B7E4F7', '#FFB3D1', '#C8F5DE'][i];
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + i) * 0.1);
      for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; ctx.beginPath(); ell(ctx, Math.cos(q) * 7, Math.sin(q) * 7, 6, 6); fs(col); }
      ctx.beginPath(); ell(ctx, 0, 0, 5, 5); fs('#FF9F43'); ctx.restore(); } break;
    case 'clips': star(ctx, 0, 0, 12, '#FFD23F', OUT); star(ctx, 22, 10, 9, '#FF8FB1', OUT); break;
    case 'earrings': for (const x of [-92, 92]) { ctx.beginPath(); ctx.moveTo(x, -4); ctx.lineTo(x, 8); ctx.stroke();
      ctx.save(); ctx.translate(x, 8); ctx.rotate(Math.sin(t * 3 + x) * 0.25); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-8, 12); ctx.lineTo(0, 24); ctx.lineTo(8, 12); ctx.closePath(); fs('#7FE0FF');
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ell(ctx, -2, 9, 2, 3); ctx.fill(); ctx.restore(); } break;
    case 'backpack': ctx.beginPath(); rr(ctx, -20, -30, 40, 58, 12); fs('#FF9F43');
      ctx.beginPath(); rr(ctx, -14, 2, 28, 20, 6); fs('#FFC07A'); ctx.beginPath(); ctx.moveTo(-14, -30); ctx.quadraticCurveTo(-30, -10, -22, 16); ctx.stroke();
      ctx.fillStyle = OUT; ell(ctx, 0, 6, 3, 3); ctx.fill(); break;
    case 'plaster': ctx.rotate(-0.5); ctx.beginPath(); rr(ctx, -20, -8, 40, 16, 7); fs('#F5CFA6');
      ctx.fillStyle = '#FBE6CF'; ctx.fillRect(-7, -7, 14, 14); ctx.fillStyle = 'rgba(160,110,70,.5)'; for (const [x, y] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { ell(ctx, x, y, 1.2, 1.2); ctx.fill(); } break;
    case 'mustache': ctx.fillStyle = '#5A3E2B'; ctx.beginPath(); ctx.moveTo(0, -2);
      ctx.bezierCurveTo(-10, -12, -30, -10, -34, 2); ctx.bezierCurveTo(-40, 10, -46, 4, -44, -4); ctx.bezierCurveTo(-46, 14, -24, 16, -12, 8); ctx.quadraticCurveTo(-4, 4, 0, 6);
      ctx.quadraticCurveTo(4, 4, 12, 8); ctx.bezierCurveTo(24, 16, 46, 14, 44, -4); ctx.bezierCurveTo(46, 4, 40, 10, 34, 2); ctx.bezierCurveTo(30, -10, 10, -12, 0, -2);
      ctx.fill(); ctx.stroke(); break;
  }
}

function drawPattern(ctx, sq, st, galaxy) {
  const R = st.R, cx = st.cx ?? 0, cy = st.cy ?? 0, sx = st.sx ?? 1, sy = st.sy ?? 1, t = st.t || 0;
  const col = Q.item('color', sq.color);
  const r = rng(7 + sq.shape.length * 13 + sq.color.length);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sx, sy);
  const dot = (x, y, rad, c) => { ctx.fillStyle = c; ell(ctx, x, y, rad, rad); ctx.fill(); };
  switch (galaxy ? 'galaxy' : sq.pattern) {
    case 'spots': for (let i = 0; i < 9; i++) dot((r() - 0.5) * R * 2, (r() - 0.5) * R * 2, R * (0.06 + r() * 0.07), shade(col.c2, -10) + 'aa'); break;
    case 'stripes': ctx.strokeStyle = col.c2 + '99'; ctx.lineWidth = R * 0.1;
      for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(i * R * 0.32 - R, -R * 2); ctx.lineTo(i * R * 0.32 + R, R * 2); ctx.stroke(); } break;
    case 'hearts': for (let i = 0; i < 8; i++) heart(ctx, (r() - 0.5) * R * 1.8, (r() - 0.5) * R * 1.8, R * 0.09, '#FF6B8B'); break;
    case 'stars': for (let i = 0; i < 8; i++) star(ctx, (r() - 0.5) * R * 1.8, (r() - 0.5) * R * 1.8, R * 0.09, '#FFE06B', 'rgba(74,59,42,.6)'); break;
    case 'sprinkles': { const cs = ['#FF6B8B', '#6BB8FF', '#7FD17A', '#FFE06B', '#B79CFF', '#fff'];
      for (let i = 0; i < 34; i++) { ctx.save(); ctx.translate((r() - 0.5) * R * 2, (r() - 0.5) * R * 2); ctx.rotate(r() * 6); ctx.fillStyle = cs[i % cs.length]; rr(ctx, -R * 0.05, -R * 0.015, R * 0.1, R * 0.03, R * 0.015); ctx.fill(); ctx.restore(); } break; }
    case 'checks': ctx.fillStyle = col.c2 + '55'; const s = R * 0.3;
      for (let y = -5; y < 5; y++) for (let x = -5; x < 5; x++) if ((x + y) & 1) ctx.fillRect(x * s, y * s, s, s); break;
    case 'swirl': ctx.strokeStyle = col.c2 + 'aa'; ctx.lineWidth = R * 0.07; ctx.beginPath();
      for (let a = 0; a < 18; a += 0.15) { const rad = a * R * 0.045; const x = Math.cos(a) * rad, y = Math.sin(a) * rad; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); break;
    case 'galaxy': for (let i = 0; i < 30; i++) { const x = (r() - 0.5) * R * 2, y = (r() - 0.5) * R * 2, tw = 0.5 + 0.5 * Math.sin(t * 3 + i);
      dot(x, y, R * (0.012 + r() * 0.02) * (0.6 + tw * 0.6), `rgba(255,255,255,${0.5 + tw * 0.5})`); }
      dot(R * 0.3, -R * 0.2, R * 0.09, 'rgba(255,190,240,.35)'); dot(-R * 0.4, R * 0.3, R * 0.14, 'rgba(160,200,255,.25)'); break;
    case 'glitter': for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * R * 2, y = (r() - 0.5) * R * 2, tw = Math.max(0, Math.sin(t * 4 + i * 1.3));
      dot(x, y, R * 0.018, i % 3 ? 'rgba(255,255,255,.8)' : 'rgba(255,215,90,.9)'); if (tw > 0.85) star(ctx, x, y, R * 0.05, '#fff', null, 4, 0.3); } break;
  }
  ctx.restore();
}

function drawFace(ctx, sq, st, shape, pts) {
  if (sq.face === 'none') return;
  const R = st.R, cx = st.cx ?? 0, cy = st.cy ?? 0, sx = st.sx ?? 1, sy = st.sy ?? 1;
  const mood = st.mood || 'idle', blink = st.blink;
  const fy = cy + R * shape.face * sy;
  const ex = R * 0.28, es = R * 0.075;
  ctx.save();
  ctx.translate(cx, fy); ctx.scale(sx, sy);
  ctx.strokeStyle = OUT; ctx.fillStyle = OUT; ctx.lineWidth = Math.max(2, R * 0.035); ctx.lineCap = 'round';
  const eyePts = shape.ears === 'frog' ? null : [[-ex, 0], [ex, 0]];
  // frog eyes live on its two bumps
  if (shape.ears === 'frog') {
    ctx.restore(); ctx.save();
    for (const d of [-0.55, 0.55]) {
      const p = pts[idxAt(-Math.PI / 2 + d)], x = cx + (p.x - cx) * 0.8, y = cy + (p.y - cy) * 0.8;
      ctx.fillStyle = '#fff'; ell(ctx, x, y, R * 0.14 * sx, R * 0.14 * sy); ctx.fill(); ctx.lineWidth = Math.max(2, R * 0.03); ctx.strokeStyle = OUT; ctx.stroke();
      ctx.fillStyle = OUT;
      if (mood === 'squish' || blink) { ctx.beginPath(); ctx.moveTo(x - R * 0.07, y); ctx.lineTo(x + R * 0.07, y); ctx.stroke(); }
      else { ell(ctx, x, y + R * 0.02, R * 0.06, R * 0.07); ctx.fill(); }
    }
    ctx.restore(); ctx.save(); ctx.translate(cx, fy); ctx.scale(sx, sy);
    ctx.strokeStyle = OUT; ctx.fillStyle = OUT; ctx.lineWidth = Math.max(2, R * 0.035); ctx.lineCap = 'round';
  }
  const face = sq.face;
  const eye = (x, y, kind) => {
    ctx.beginPath();
    if (kind === 'closed') { ctx.moveTo(x - es, y); ctx.quadraticCurveTo(x, y + es * 0.9, x + es, y); ctx.stroke(); }
    else if (kind === 'happy') { ctx.moveTo(x - es, y + es * 0.4); ctx.quadraticCurveTo(x, y - es * 1.1, x + es, y + es * 0.4); ctx.stroke(); }
    else if (kind === 'squeeze') { const d = x < 0 ? 1 : -1; ctx.moveTo(x - es * d, y - es); ctx.lineTo(x + es * d, y); ctx.lineTo(x - es * d, y + es); ctx.stroke(); }
    else if (kind === 'heart') heart(ctx, x, y - es * 0.4, es * 1.2, '#FF4F7B');
    else if (kind === 'wow') { ell(ctx, x, y, es * 1.05, es * 1.25); ctx.fill(); ctx.fillStyle = '#fff'; ell(ctx, x - es * 0.35, y - es * 0.45, es * 0.35, es * 0.35); ctx.fill(); ctx.fillStyle = OUT; }
    else { ell(ctx, x, y, es * 0.85, es * 1.05); ctx.fill(); ctx.fillStyle = '#fff'; ell(ctx, x - es * 0.3, y - es * 0.4, es * 0.3, es * 0.3); ctx.fill(); ctx.fillStyle = OUT; }
  };
  let ek = 'dot';
  if (face === 'kawaii') ek = 'happy';
  if (face === 'sleepy') ek = 'closed';
  if (face === 'love') ek = 'heart';
  if (face === 'wow') ek = 'wow';
  if (blink && ek === 'dot') ek = 'closed';
  if (mood === 'squish') ek = 'squeeze';
  if (mood === 'stretch') ek = 'wow';
  if (mood === 'happy' && ek !== 'heart') ek = 'happy';
  if (eyePts) {
    if (face === 'cool' && mood !== 'squish') {   // sunglasses
      ctx.fillStyle = '#2B2B3A'; rr(ctx, -ex - es * 2, -es * 1.3, es * 3.6, es * 2.4, es * 0.8); ctx.fill(); rr(ctx, ex - es * 1.6, -es * 1.3, es * 3.6, es * 2.4, es * 0.8); ctx.fill();
      ctx.fillRect(-ex + es * 1.4, -es * 0.6, 2 * ex - es * 2.8, es * 0.5); ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, -ex - es * 1.4, -es * 0.9, es, es * 0.5, 2); ctx.fill(); ctx.fillStyle = OUT;
    } else if (face === 'wink' && mood !== 'squish') { eye(-ex, 0, ek === 'dot' ? 'dot' : ek); eye(ex, 0, 'happy'); }
    else { eye(-ex, 0, ek); eye(ex, 0, ek); }
  }
  // cheeks
  if (sq.pattern === 'blush' || face === 'kawaii' || face === 'love' || mood === 'squish') {
    ctx.fillStyle = 'rgba(255,110,140,.45)'; ell(ctx, -ex * 1.55, es * 1.8, es * 1.4, es * 0.8); ctx.fill(); ell(ctx, ex * 1.55, es * 1.8, es * 1.4, es * 0.8); ctx.fill(); ctx.fillStyle = OUT;
  }
  // mouth
  const my = es * 1.9;
  ctx.beginPath();
  if (mood === 'stretch' || face === 'wow') { ell(ctx, 0, my + es * 0.3, es * 0.7, es * (mood === 'stretch' ? 1.1 : 0.8)); ctx.fill(); }
  else if (mood === 'squish') { ctx.moveTo(-es * 1.3, my); for (let i = 1; i <= 4; i++) ctx.lineTo(-es * 1.3 + i * es * 0.65, my + (i % 2 ? -es * 0.5 : 0)); ctx.stroke(); }
  else if (face === 'cat') { ctx.moveTo(-es * 1.2, my - es * 0.2); ctx.quadraticCurveTo(-es * 0.6, my + es * 0.8, 0, my - es * 0.1); ctx.quadraticCurveTo(es * 0.6, my + es * 0.8, es * 1.2, my - es * 0.2); ctx.stroke(); }
  else if (face === 'sleepy') { ell(ctx, 0, my + es * 0.2, es * 0.35, es * 0.3); ctx.stroke(); }
  else if (face === 'cheeky') { ctx.moveTo(-es, my); ctx.quadraticCurveTo(0, my + es, es, my); ctx.stroke(); ctx.fillStyle = '#FF6B8B'; ell(ctx, es * 0.2, my + es * 0.75, es * 0.45, es * 0.55); ctx.fill(); ctx.stroke(); }
  else { ctx.moveTo(-es * 0.9, my); ctx.quadraticCurveTo(0, my + es * (mood === 'happy' ? 1.4 : 1), es * 0.9, my); ctx.stroke(); }
  ctx.restore();
  // sleepy: a little z
  if (face === 'sleepy' && mood === 'idle') text(ctx, 'z', cx + R * 0.7 * sx, cy - R * 0.6 * sy - Math.sin((st.t || 0) * 2) * 4, { size: R * 0.2, color: '#fff', width: 3 });
}

function drawTopping(ctx, sq, st, pts) {
  if (sq.topping === 'none') return;
  const R = st.R, top = pts[0], a = pts[1], b = pts[Q.N - 1];
  const ang = Math.atan2(a.y - b.y, a.x - b.x);
  ctx.save(); ctx.translate(top.x, top.y); ctx.rotate(ang);
  const s = R / 100;
  ctx.scale(s, s); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
  const tw = Math.sin((st.t || 0) * 2) * 0.08;
  switch (sq.topping) {
    case 'bow': ctx.fillStyle = '#FF6B8B';
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(-26, -26, -28, -2); ctx.quadraticCurveTo(-26, 18, 0, -2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(26, -26, 28, -2); ctx.quadraticCurveTo(26, 18, 0, -2); ctx.fill(); ctx.stroke();
      ell(ctx, 0, -2, 7, 7); ctx.fill(); ctx.stroke(); break;
    case 'leaf': ctx.rotate(-0.4 + tw); ctx.fillStyle = '#5BB84A'; ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(-20, -18, 0, -40); ctx.quadraticCurveTo(20, -18, 0, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke(); break;
    case 'cherry': ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(6, -40, 18, -46); ctx.stroke(); ctx.fillStyle = '#E2304A'; ell(ctx, 0, -10, 15, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, -5, -15, 4, 3); ctx.fill(); break;
    case 'flower': ctx.rotate(tw); ctx.fillStyle = '#FFB3D1'; for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; ell(ctx, Math.cos(q) * 13, -16 + Math.sin(q) * 13, 10, 10); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#FFE06B'; ell(ctx, 0, -16, 8, 8); ctx.fill(); ctx.stroke(); break;
    case 'cream': ctx.fillStyle = '#FFFFFF';
      for (const [x, y, r] of [[-16, -4, 14], [16, -4, 14], [0, -10, 16], [0, -28, 12], [0, -42, 7]]) { ell(ctx, x, y, r, r * 0.85); ctx.fill(); ctx.stroke(); } break;
    case 'strawberry': ctx.fillStyle = '#FF4F6A'; ctx.beginPath(); ctx.moveTo(-18, -14); ctx.quadraticCurveTo(0, 30, 18, -14); ctx.quadraticCurveTo(0, -26, -18, -14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE9A8'; for (const [x, y] of [[-7, -6], [6, -4], [0, 4], [-3, -14], [9, -14]]) { ell(ctx, x, y, 1.8, 2.4); ctx.fill(); }
      ctx.fillStyle = '#5BB84A'; ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(0, -26); ctx.lineTo(14, -18); ctx.lineTo(0, -14); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'crown': ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.moveTo(-24, 2); ctx.lineTo(-26, -26); ctx.lineTo(-12, -12); ctx.lineTo(0, -32); ctx.lineTo(12, -12); ctx.lineTo(26, -26); ctx.lineTo(24, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF5E6C'; ell(ctx, 0, -8, 4, 4); ctx.fill(); ctx.fillStyle = '#5BC0FF'; ell(ctx, -14, -6, 3, 3); ctx.fill(); ell(ctx, 14, -6, 3, 3); ctx.fill(); break;
    case 'halo': ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 7; ell(ctx, 0, -30 + Math.sin((st.t || 0) * 3) * 3, 26, 8); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.stroke(); break;
    case 'antenna': ctx.rotate(tw * 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -24, 0, -40); ctx.stroke(); ctx.fillStyle = '#FF6B8B'; ell(ctx, 0, -44, 9, 9); ctx.fill(); ctx.stroke(); break;
  }
  ctx.restore();
}

// a squishy at rest, for little pictures (wall shelves, shelf panel, bag reveal)
export function drawStill(ctx, sq, x, y, R, t = 0, mood = 'idle', holeColor = '#F7E3C6') {
  const pts = Q.outlineOf(sq, R).map(p => ({ x: p.x + x, y: p.y + y }));
  drawSquishy(ctx, sq, pts, { R, t, cx: x, cy: y, mood, holeColor });
}

// ---------- photo booth ----------
const BG_HOLE = { room: '#E8B27A', beach: '#F6DDA0', space: '#3B2A7A', candy: '#FFC4DA', garden: '#8ED081', snow: '#F2F7FF' };
export function drawBackdrop(ctx, id, W, H, t = 0) {
  const r = rng(5), sky = (a, b) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
  const floorY = H * 0.74;
  switch (id) {
    case 'beach': sky('#8ED8FF', '#DFF4FF');
      ctx.fillStyle = '#FFE06B'; ell(ctx, W * 0.82, H * 0.18, H * 0.09, H * 0.09); ctx.fill();
      ctx.fillStyle = '#3FB4C9'; ctx.fillRect(0, H * 0.55, W, H * 0.2);
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; for (let x = 0; x < W; x += 50) { ctx.beginPath(); ctx.arc(x + ((t * 20) % 50), H * 0.6, 12, Math.PI, 0); ctx.stroke(); }
      ctx.fillStyle = '#F6DDA0'; ctx.fillRect(0, floorY - H * 0.04, W, H); break;
    case 'space': sky('#1D1640', '#3B2A7A');
      for (let i = 0; i < 60; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 2 + i); ctx.fillStyle = `rgba(255,255,255,${0.4 + tw * 0.6})`; ell(ctx, r() * W, r() * H * 0.7, 1.5, 1.5); ctx.fill(); }
      ctx.fillStyle = '#FFB36B'; ell(ctx, W * 0.15, H * 0.2, H * 0.08, H * 0.08); ctx.fill(); ctx.strokeStyle = '#FFE0B0'; ctx.lineWidth = 4; ell(ctx, W * 0.15, H * 0.2, H * 0.14, H * 0.03, -0.3); ctx.stroke();
      ctx.fillStyle = '#B9B3D6'; ell(ctx, W / 2, H * 1.1, W * 0.8, H * 0.38); ctx.fill();
      ctx.fillStyle = 'rgba(80,70,120,.3)'; for (const [x, y, s] of [[0.2, 0.86, 30], [0.7, 0.9, 22], [0.45, 0.95, 16]]) { ell(ctx, W * x, H * y, s, s * 0.4); ctx.fill(); } break;
    case 'candy': sky('#FFE3F1', '#FFF4DD');
      for (let i = 0; i < 6; i++) { const x = W * (0.08 + i * 0.17), h = H * (0.3 + r() * 0.2);
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, floorY - h, 6, h); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(x - 3, floorY - h, 6, h);
        ctx.fillStyle = ['#FF8FB1', '#8EC9FF', '#C7A2F0', '#FFD36B', '#7FD9AE', '#FF9F7A'][i]; ell(ctx, x, floorY - h, 24, 24); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, floorY - h, 13, 0, 4.5); ctx.stroke(); }
      ctx.fillStyle = '#FFC4DA'; ctx.fillRect(0, floorY, W, H); ctx.fillStyle = '#FF8FB1'; for (let x = 0; x < W; x += 30) { ell(ctx, x + 15, floorY, 15, 8); ctx.fill(); } break;
    case 'garden': sky('#BDE8FF', '#EAF8FF');
      ctx.fillStyle = '#fff'; for (const [x, y] of [[0.2, 0.18], [0.7, 0.12]]) { ell(ctx, W * x, H * y, 40, 14); ctx.fill(); ell(ctx, W * x + 22, H * y - 8, 24, 14); ctx.fill(); }
      ctx.fillStyle = '#8ED081'; ctx.fillRect(0, floorY - 10, W, H);
      for (let i = 0; i < 14; i++) { const x = r() * W, y = floorY + r() * (H - floorY) * 0.8, c = ['#FF8FB1', '#FFE06B', '#fff', '#C7A2F0'][i % 4];
        ctx.fillStyle = c; for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; ell(ctx, x + Math.cos(q) * 5, y + Math.sin(q) * 5, 4, 4); ctx.fill(); } ctx.fillStyle = '#FF9F43'; ell(ctx, x, y, 3, 3); ctx.fill(); } break;
    case 'snow': sky('#C9DDF5', '#F2F7FF');
      ctx.fillStyle = '#fff'; ell(ctx, W * 0.25, floorY + 20, W * 0.4, 60); ctx.fill(); ell(ctx, W * 0.8, floorY + 10, W * 0.35, 50); ctx.fill(); ctx.fillRect(0, floorY, W, H);
      for (let i = 0; i < 50; i++) { const x = (r() * W + Math.sin(t + i) * 8) % W, y = (r() * H + t * 30 * (0.5 + r())) % H; ctx.fillStyle = 'rgba(255,255,255,.9)'; ell(ctx, x, y, 2.5, 2.5); ctx.fill(); } break;
    default: { // bedroom
      sky('#FFE9F1', '#FFF4DD'); ctx.fillStyle = 'rgba(255,255,255,.45)'; for (let x = 0; x < W; x += 40) ctx.fillRect(x, 0, 16, floorY);
      ctx.fillStyle = '#BDE8FF'; rr(ctx, W * 0.66, H * 0.1, W * 0.22, H * 0.3, 8); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W * 0.77, H * 0.1); ctx.lineTo(W * 0.77, H * 0.4); ctx.moveTo(W * 0.66, H * 0.25); ctx.lineTo(W * 0.88, H * 0.25); ctx.stroke();
      for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#FF8FB1', '#FFE06B', '#8EC9FF', '#7FD9AE', '#C7A2F0'][i]; ctx.beginPath(); ctx.moveTo(W * 0.05 + i * 40, H * 0.08); ctx.lineTo(W * 0.05 + i * 40 + 30, H * 0.08); ctx.lineTo(W * 0.05 + i * 40 + 15, H * 0.16); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = '#E8B27A'; ctx.fillRect(0, floorY, W, H); ctx.fillStyle = '#D79A5E'; ctx.fillRect(0, floorY, W, 6);
    }
  }
}
// a whole photo: backdrop, the squishy and its stickers. ph: { code, bg, st }
export function drawPhoto(ctx, W, H, ph, t = 0, sqOverride = null) {
  const sq = sqOverride || Q.photoSquishy(ph);
  ctx.save(); drawBackdrop(ctx, ph.bg, W, H, t);
  const R = H * 0.24 * Q.item('size', sq.size).s;
  ctx.fillStyle = 'rgba(74,59,42,.2)'; ell(ctx, W / 2, H * 0.74 + R * 0.12, R * 1.1, R * 0.16); ctx.fill();
  drawStill(ctx, sq, W / 2, H * 0.74 - R * 0.85, R, t, 'happy', BG_HOLE[ph.bg] || '#F7E3C6');
  const fs = Math.round(H * 0.11);
  ctx.font = `${fs}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
  for (const [i, x, y] of ph.st || []) ctx.fillText(Q.STICKERS[i] || '', x * W, y * H);
  ctx.restore();
}
