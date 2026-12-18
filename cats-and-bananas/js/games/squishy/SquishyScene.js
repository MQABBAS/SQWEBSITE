// 🧸 Squishy Studio: design your own squishy toy, then squeeze it, poke it, stretch it.
// Slow-rise ones sink and rise back slowly; jelly ones wobble; mega mush melts in your hand.
// Save your favourites to the shelf, open a free mystery bag every day, and try the
// 15-second Squish Rush. Every squeeze earns a coin (up to 30 a day).
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, heart, rng, shade } from '../../core/Renderer.js';
import { UI, el, esc, confirmPanel } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import * as Q from './Squishy.js';

const DT = 1 / 120;
const BASE_R = 118;
const TAU = Math.PI * 2;

// ---------- drawing (shared by the stage, the wall shelves and the shelf panel) ----------
function smoothPath(ctx, pts, ox = 0, oy = 0) {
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
const idxAt = a => ((Math.round(((a + Math.PI / 2) / TAU) * Q.N) % Q.N) + Q.N) % Q.N;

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
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = Math.max(2, R / 30); ctx.strokeStyle = OUT; ctx.stroke();
  // inside the body: icing, patterns, extras
  ctx.save(); smoothPath(ctx, pts); ctx.clip();
  if (donut) {   // icing: a wavy smaller copy of the outline
    const ic = pts.map((p, i) => { const k = 0.86 + 0.04 * Math.sin(i * 1.7); return { x: cx + (p.x - cx) * k, y: cy + (p.y - cy) * k }; });
    smoothPath(ctx, ic); const gi = ctx.createLinearGradient(0, cy - R, 0, cy + R); gi.addColorStop(0, col.c); gi.addColorStop(1, col.c2);
    ctx.fillStyle = gi; ctx.fill(); ctx.save(); smoothPath(ctx, ic); ctx.clip();
    drawPattern(ctx, sq, st, galaxy); ctx.restore();
  } else drawPattern(ctx, sq, st, galaxy);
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
  ctx.restore();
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
export function drawStill(ctx, sq, x, y, R, t = 0, mood = 'idle') {
  const pts = Q.outline(sq.shape, R).map(p => ({ x: p.x + x, y: p.y + y }));
  drawSquishy(ctx, sq, pts, { R, t, cx: x, cy: y, mood, holeColor: '#F7E3C6' });
}

// ---------- the scene ----------
export class SquishyScene {
  constructor(game, data = {}) {
    this.game = game; this.data = data; this.t = 0;
    this.pointers = new Map(); this.parts = []; this.floats = [];
    this.mode = 'idle'; this.press = 0; this.moodT = 0; this.blinkT = 2;
    this.rush = null; this.drawer = null; this.acc = 0;
  }

  get s() { return Q.fix(Save.data.games.squishy ||= Q.newState()); }
  get little() { return AgeMode.is('little'); }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('garden');
    this.s; Save.write();
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove);
    addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.onKey = e => {
      if (e.target?.tagName === 'INPUT') return;
      if (e.key === 'Escape') { if (this.drawer) this.closeDrawer(); else this.back(); }
      if (e.key === ' ' && !this.drawer) { e.preventDefault(); this.keySquish(); }
    };
    addEventListener('keydown', this.onKey);
    this.build();
    this.buildHud();
    const s = this.s;
    setTimeout(() => {
      if (this.exited) return;
      if (!s.total) toast('🫳 Press, poke and stretch your squishy! Every squeeze earns a coin.', 'good');
      else if (Q.bagFree(s)) toast('🎁 Your free mystery bag is ready!', 'good');
    }, 500);
  }

  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove);
    removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove(); this.drawer?.remove();
    UI.clear();
  }

  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 1 }); }

  // ---------- the soft body ----------
  get sq() { return this.s.cur; }
  get tex() { return Q.item('texture', this.sq.texture); }
  get R() { return BASE_R * Q.item('size', this.sq.size).s * (this.sq.texture === 'mega' ? 1.08 : 1); }

  build() {
    const R = this.R;
    this.rest = Q.outline(this.sq.shape, R);
    // start a little squashed so it "plops" into place
    const old = this.pts;
    this.pts = this.rest.map((p, i) => old && old.length === this.rest.length ? { x: old[i].x, y: old[i].y, vx: 0, vy: 0 } : { x: p.x * 1.15, y: p.y * 0.7 + R * 0.25, vx: 0, vy: 0 });
    this.A0 = Math.abs(Q.area(this.rest));
    this.orient = Math.sign(Q.area(this.rest)) || 1;
    const xs = this.rest.map(p => p.x), ys = this.rest.map(p => p.y);
    this.w0 = Math.max(...xs) - Math.min(...xs); this.h0 = Math.max(...ys) - Math.min(...ys);
  }

  stage() {
    const v = this.game.view;
    const dw = this.drawer ? this.drawer.getBoundingClientRect().width / v.scale : 0;
    return { x: (v.w - dw) / 2, y: v.h * 0.56 };
  }
  local(e) { const p = this.game.toVirtual(e.clientX, e.clientY), st = this.stage(); return { x: p.x - st.x, y: p.y - st.y }; }

  down(e) {
    if (this.blocked()) return;
    const p = this.local(e);
    const inBody = Q.inside(this.pts, p.x, p.y);
    const near = !inBody && this.distToBody(p) < 70;
    if (!inBody && !near) { this.wallTap(e); return; }
    this.game.canvas.setPointerCapture?.(e.pointerId);
    this.pointers.set(e.pointerId, { start: p, cur: p, inBody, moved: 0, grab: inBody ? this.nearestIdx(p) : -1, maxD: 0, poke: 0 });
    this.setMode();
    Audio.unlock();
    if (inBody) this.squishSound(0.6);
  }
  move(e) {
    const pt = this.pointers.get(e.pointerId); if (!pt) return;
    pt.cur = this.local(e);
    pt.moved = Math.max(pt.moved, Math.hypot(pt.cur.x - pt.start.x, pt.cur.y - pt.start.y));
    this.setMode();
  }
  up(e) {
    const pt = this.pointers.get(e.pointerId); if (!pt) return;
    this.pointers.delete(e.pointerId);
    const was = this.mode;
    const strong = (was === 'press' || was === 'pinch') ? this.press > 0.5 : was === 'stretch' ? pt.maxD > 45 : was === 'poke' ? pt.poke > this.R * 0.22 : false;
    this.setMode();
    if (strong) this.squeezed(was);
    else if (was !== 'idle') this.releaseSound(0.5);
  }
  keySquish() { // keyboard: space gives one big squeeze
    this.mode = 'press'; this.keyPress = 0.35; this.axis = { x: 0, y: 1 };
  }

  setMode() {
    const ps = [...this.pointers.values()];
    const prev = this.mode;
    if (!ps.length) { this.mode = 'idle'; }
    else if (ps.length >= 2) {
      const [a, b] = ps;
      this.mode = 'pinch';
      const d = Math.hypot(b.cur.x - a.cur.x, b.cur.y - a.cur.y), d0 = Math.hypot(b.start.x - a.start.x, b.start.y - a.start.y) || 1;
      const ax = (b.cur.x - a.cur.x) / (d || 1), ay = (b.cur.y - a.cur.y) / (d || 1);
      this.axis = { x: ax, y: ay };
      this.pinchAmt = Math.max(0.35, Math.min(1, 0.35 + (d0 - d) / (d0 * 0.5)));
    } else {
      const p = ps[0];
      if (!p.inBody) this.mode = 'poke';
      else if (p.moved > 18) this.mode = 'stretch';
      else { this.mode = 'press'; this.axis = { x: 0, y: 1 }; }
    }
    if (this.mode !== prev) {
      if (this.mode === 'stretch') { this.moodT = 0; this.stretchSound(); }
      if (prev === 'idle' && this.mode !== 'idle') Platform.haptic('light');
    }
  }

  nearestIdx(p) { let bi = 0, bd = 1e9; this.pts.forEach((q, i) => { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; }
  distToBody(p) { let bd = 1e9; for (const q of this.pts) bd = Math.min(bd, Math.hypot(q.x - p.x, q.y - p.y)); return bd; }

  step(dt) {
    const tex = this.tex, R = this.R, n = Q.N, pts = this.pts, rest = this.rest;
    const active = this.mode !== 'idle';
    // press amount
    if (this.mode === 'press') this.press = Math.min(1, this.press + dt * 5);
    else if (this.mode === 'pinch') this.press += (this.pinchAmt - this.press) * Math.min(1, dt * 10);
    else this.press = active ? Math.max(0, this.press - dt * 6) : 0;
    if (this.keyPress != null) { this.keyPress -= dt; if (this.keyPress <= 0) { this.keyPress = null; this.mode = 'idle'; this.squeezed('press'); } }
    const sqz = (tex.squash || 1) * this.press;
    const ax = this.axis?.x ?? 0, ay = this.axis?.y ?? 1;
    const k = active ? Math.max(tex.k, tex.hold) : tex.k;
    const damp = active ? Math.max(tex.damp, 9) : tex.damp;
    // the grabbed bit (stretch)
    let D = null, g = -1;
    if (this.mode === 'stretch') {
      const p = [...this.pointers.values()][0]; g = p.grab;
      D = { x: p.cur.x - p.start.x, y: p.cur.y - p.start.y };
      const L = Math.hypot(D.x, D.y), max = R * 1.25;
      if (L > max) { D.x *= max / L; D.y *= max / L; }
      p.maxD = Math.max(p.maxD, Math.min(L, max));
    }
    // volume: squash it and it bulges out at the sides
    const A = Math.abs(Q.area(pts));
    const pressure = (this.A0 - A) / this.A0 * 900;
    const acc = [];
    for (let i = 0; i < n; i++) {
      const r = rest[i], p = pts[i];
      // squash along the axis, bulge across it
      const along = r.x * ax + r.y * ay;
      let tx = r.x - ax * along * 0.42 * sqz + (r.x - ax * along) * 0.26 * sqz;
      let ty = r.y - ay * along * 0.42 * sqz + (r.y - ay * along) * 0.26 * sqz;
      // a press from the top sits it down on the table rather than shrinking it upwards
      if (this.mode === 'press' || this.keyPress != null) ty += R * 0.3 * sqz;
      if (D) { let di = Math.abs(i - g); di = Math.min(di, n - di); const w = Math.exp(-((di / 3.4) ** 2)); tx += D.x * w; ty += D.y * w; }
      const prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n];
      const lx = (prev.x + next.x) / 2 - p.x, ly = (prev.y + next.y) / 2 - p.y;
      const tnx = next.x - prev.x, tny = next.y - prev.y, tl = Math.hypot(tnx, tny) || 1;
      const nx = tny / tl * this.orient, ny = -tnx / tl * this.orient;
      acc.push({
        x: k * (tx - p.x) - damp * p.vx + 55 * lx + pressure * nx,
        y: k * (ty - p.y) - damp * p.vy + 55 * ly + pressure * ny,
      });
    }
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      p.vx += acc[i].x * dt; p.vy += acc[i].y * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    // poke: a finger from outside pushes the outline in
    if (this.mode === 'poke') {
      const f = [...this.pointers.values()][0];
      let fx = f.cur.x, fy = f.cur.y; const fl = Math.hypot(fx, fy), minL = R * 0.35;
      if (fl < minL) { fx *= minL / (fl || 1); fy *= minL / (fl || 1); }
      const fr = 34;
      for (let i = 0; i < n; i++) {
        const p = pts[i], dx = p.x - fx, dy = p.y - fy, d = Math.hypot(dx, dy);
        if (d < fr) {
          // push towards the middle side of the finger
          const ux = -fx / (Math.hypot(fx, fy) || 1), uy = -fy / (Math.hypot(fx, fy) || 1);
          const along = dx * ux + dy * uy;
          const nx2 = fx + ux * Math.max(along, Math.sqrt(Math.max(0, fr * fr - (dx - ux * along) ** 2 - (dy - uy * along) ** 2)));
          const ny2 = fy + uy * Math.max(along, Math.sqrt(Math.max(0, fr * fr - (dx - ux * along) ** 2 - (dy - uy * along) ** 2)));
          f.poke = Math.max(f.poke, Math.hypot(nx2 - rest[i].x, ny2 - rest[i].y));
          p.x = nx2; p.y = ny2; p.vx *= 0.5; p.vy *= 0.5;
        }
      }
    }
  }

  // ---------- squeezes, sounds, coins ----------
  squishSound(v = 1) {
    const t = this.sq.texture;
    Audio.noise(0.22, { vol: 0.22 * v, freq: t === 'jelly' ? 900 : 500, q: 1.2, slide: 0.5 });
    if (t === 'jelly') Audio.tone(320, 0.18, { type: 'sine', vol: 0.12 * v, slide: 0.6 });
  }
  releaseSound(v = 1) {
    const t = this.sq.texture;
    if (t === 'jelly') Audio.tone(200, 0.35, { type: 'triangle', vol: 0.22 * v, slide: 2.6 });
    else if (t === 'slow' || t === 'mega') Audio.noise(0.6, { vol: 0.08 * v, freq: 380, slide: 1.6 });
    else { Audio.noise(0.14, { vol: 0.14 * v, freq: 700, slide: 1.5 }); Audio.tone(260, 0.15, { vol: 0.1 * v, slide: 1.8 }); }
  }
  stretchSound() { Audio.tone(300, 0.3, { type: 'triangle', vol: 0.1, slide: 1.8 }); }

  squeezed(kind) {
    this.releaseSound(1);
    Platform.haptic('medium');
    this.mood = 'happy'; this.moodT = 0.9;
    const st = this.stage();
    // little hearts and scent puffs
    const scent = Q.item('scent', this.sq.scent).icon;
    for (let i = 0; i < 5; i++) this.parts.push({ x: st.x + (Math.random() - 0.5) * this.R * 1.6, y: st.y - this.R * 0.3, vx: (Math.random() - 0.5) * 120, vy: -120 - Math.random() * 120, life: 1.1, kind: i < 2 ? 'scent' : 'heart', icon: scent });
    if (this.rush) { if (!this.rush.go) return; this.rush.n++; this.floats.push({ x: st.x, y: st.y - this.R * 1.2, txt: `${this.rush.n}`, life: 0.8 }); return; }
    const s = this.s;
    const r = Q.squeeze(s);
    if (r.coin) { Economy.add(1); this.floats.push({ x: st.x + this.R * 0.9, y: st.y - this.R * 0.9, txt: '+1 🪙', life: 0.9 }); }
    else if (s.coinN === Q.COIN_CAP && !this.capSaid) { this.capSaid = true; toast(`😊 That's all ${Q.COIN_CAP} squeeze coins for today, but squish as much as you like!`); }
    if (r.badge) { Economy.add(20); Audio.sfx('fanfare'); toast(`🏅 ${r.badge} squeezes! Squish badge earned: +20 🪙`, 'good'); }
    Save.write();
    this.updateHud();
  }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    const bag = Q.bagFree(this.s);
    this.hudNode = el(`<div class="gd-hud sq-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">⬅</button>
        <span class="gd-pill gd-coins">🪙 <b></b></span>
        <span class="gd-pill sq-today" title="Squeeze coins today">🫳 <b></b></span>
        <span class="grow"></span>
        <span class="gd-pill sq-name"></span>
      </div>
      <div class="sq-bar">
        <button class="gd-b" data-a="design">🎨 <span>Design</span></button>
        <button class="gd-b" data-a="shelf">🧺 <span>Shelf</span></button>
        <button class="gd-b ${bag ? 'sq-glow' : ''}" data-a="bag">🎁 <span>${bag ? 'Free bag!' : `Bag · ${Q.BAG_PRICE}🪙`}</span></button>
        <button class="gd-b" data-a="rush">⏱️ <span>Rush</span></button>
        <button class="gd-b" data-a="sniff">👃 <span>Sniff</span></button>
      </div>
      <div class="gd-hint sq-hint">Press · poke the edge · drag to stretch · two fingers to pinch</div>
    </div>`);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (this.rush && b.dataset.a !== 'back') return;
      Audio.sfx('click');
      ({ back: () => this.back(), design: () => this.openDrawer(), shelf: () => this.openShelf(), bag: () => this.openBag(), rush: () => this.startRush(), sniff: () => this.sniff() })[b.dataset.a]?.();
    });
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
    this.updateHud();
  }
  updateHud() {
    if (!this.hudNode) return;
    const s = this.s;
    this.hudNode.querySelector('.gd-coins b').textContent = Economy.coins;
    this.hudNode.querySelector('.sq-today b').textContent = `${Q.COIN_CAP - Q.coinsLeft(s)}/${Q.COIN_CAP}`;
    this.hudNode.querySelector('.sq-name').textContent = `${Q.item('shape', this.sq.shape).icon} ${this.sq.name}`;
    const bag = Q.bagFree(s), bb = this.hudNode.querySelector('[data-a="bag"]');
    bb.classList.toggle('sq-glow', bag); bb.querySelector('span').textContent = bag ? 'Free bag!' : `Bag · ${Q.BAG_PRICE}🪙`;
  }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }

  sniff() {
    const sc = Q.item('scent', this.sq.scent), st = this.stage();
    for (let i = 0; i < 10; i++) this.parts.push({ x: st.x + (Math.random() - 0.5) * this.R, y: st.y - this.R * 0.5, vx: (Math.random() - 0.5) * 80, vy: -60 - Math.random() * 90, life: 1.6, kind: 'scent', icon: sc.icon });
    Audio.noise(0.5, { vol: 0.12, freq: 2500, filter: 'highpass', slide: 0.6 });
    toast(`${sc.icon} Mmm… it smells like ${sc.name.toLowerCase()}!`);
  }

  // tapping the little squishies on the wall shelves picks them
  wallTap(e) {
    const p = this.game.toVirtual(e.clientX, e.clientY);
    for (const m of this.minis || []) if (Math.hypot(p.x - m.x, p.y - m.y) < m.r * 1.2) { this.pickShelf(m.id); return; }
  }

  // ---------- designer drawer ----------
  openDrawer(tab = 'shape') {
    if (this.drawer) return;
    this.tab = tab;
    this.drawer = el(`<div class="sq-drawer">
      <div class="sq-dtop"><b>🎨 Design</b><span class="grow"></span><button class="gd-b round" data-x aria-label="Close">✕</button></div>
      <div class="sq-tabs">${Q.PARTS.map(p => `<button data-tab="${p.key}" title="${p.name}">${p.icon}<small>${p.name}</small></button>`).join('')}</div>
      <div class="sq-opts"></div>
      <div class="sq-namerow"><input class="sq-nm" maxlength="24" aria-label="Name"><button class="gd-b round" data-dice aria-label="Random name">🎲</button></div>
      <div class="sq-save"></div>
    </div>`);
    document.getElementById('screens').appendChild(this.drawer);
    requestAnimationFrame(() => this.drawer?.classList.add('in'));
    const nm = this.drawer.querySelector('.sq-nm');
    nm.value = this.sq.name;
    nm.oninput = () => { this.sq.name = nm.value.slice(0, 24) || this.sq.name; this.updateHud(); };
    this.drawer.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.x != null) { Audio.sfx('boop'); this.closeDrawer(); return; }
      if (t.dataset.dice != null) { Audio.sfx('pop'); this.sq.name = Q.nameFor(this.sq); nm.value = this.sq.name; this.updateHud(); Save.write(); return; }
      if (t.dataset.tab) { Audio.sfx('click'); this.tab = t.dataset.tab; this.fillOpts(); return; }
      if (t.dataset.opt) { this.choose(this.tab, t.dataset.opt); return; }
      if (t.dataset.save) { this.saveDesign(t.dataset.save === 'new'); return; }
    });
    this.fillOpts();
  }
  closeDrawer() { const d = this.drawer; this.drawer = null; if (d) { d.classList.remove('in'); setTimeout(() => d.remove(), 250); } Save.write(); }

  fillOpts() {
    const d = this.drawer; if (!d) return;
    d.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === this.tab));
    const s = this.s, list = Q.partList(this.tab), little = this.little;
    d.querySelector('.sq-opts').innerHTML = list.map(x => {
      const own = Q.isOwned(s, this.tab, x.id), on = this.sq[this.tab] === x.id;
      const face = this.tab === 'color' ? `<i class="sq-sw" style="background:linear-gradient(135deg, ${x.c}, ${x.c2})"></i>` : `<span class="sq-ic">${x.icon}</span>`;
      const label = this.tab === 'color' ? '' : `<small>${esc(x.name)}</small>`;
      return `<button class="sq-opt ${on ? 'on' : ''} ${own ? '' : 'locked'}" data-opt="${x.id}" title="${esc(x.name || x.id)}${x.blurb ? ': ' + esc(x.blurb) : ''}">${face}${label}${own ? '' : `<em>🔒${Q.priceOf(this.tab, x.id, little)}</em>`}</button>`;
    }).join('');
    this.fillSave();
  }
  fillSave() {
    const d = this.drawer; if (!d) return;
    const s = this.s, locked = Q.lockedParts(s, this.sq);
    const cost = locked.reduce((a, k) => a + Q.priceOf(k, this.sq[k], this.little), 0);
    const editing = s.curId && s.shelf.some(x => x.id === s.curId);
    const lab = cost ? `🔓 Unlock & save · ${cost}🪙` : editing ? '💾 Save changes' : '💾 Save to shelf';
    d.querySelector('.sq-save').innerHTML = `<button class="gd-b sq-savebtn" data-save="this">${lab}</button>${editing ? `<button class="gd-b" data-save="new">➕ New</button>` : ''}`;
  }
  choose(key, id) {
    this.sq[key] = id;
    if (key === 'shape' || key === 'size' || key === 'texture') this.build();
    Audio.sfx('pop'); this.squishSound(0.4);
    this.mood = 'happy'; this.moodT = 0.6;
    // a little wobble so you see the new look come alive
    for (const p of this.pts) { p.vy -= 90; }
    if (!Q.isOwned(this.s, key, id)) {
      if (!this.tryHint) { this.tryHint = true; toast('🔒 Try it on for free! You only pay coins when you save it.'); }
    }
    this.fillOpts(); this.updateHud();
  }
  saveDesign(asNew) {
    const s = this.s, locked = Q.lockedParts(s, this.sq);
    const cost = locked.reduce((a, k) => a + Q.priceOf(k, this.sq[k], this.little), 0);
    const doSave = () => {
      if (cost) { if (!Economy.spend(cost)) { Audio.sfx('oops'); toast(`🪙 You need ${cost - Economy.coins} more coins. Squeeze to earn some, or open the free bag!`); return; }
        for (const k of locked) Q.unlock(s, k, this.sq[k]); }
      const r = Q.saveToShelf(s, this.sq, { asNew });
      if (!r.ok) { Audio.sfx('oops'); toast(`🧺 Your shelf is full (${Q.SHELF_MAX}). Give one away to make room.`); return; }
      Save.write(); Audio.sfx('chime');
      toast(r.updated ? `💾 ${this.sq.name} is saved!` : `🧺 ${this.sq.name} is on your shelf!`, 'good');
      this.fillOpts(); this.updateHud();
    };
    if (cost) confirmPanel(`Unlock ${locked.map(k => Q.item(k, this.sq[k]).name || k).join(', ')} for 🪙 ${cost} and save?`, doSave, { yes: `🔓 ${cost} 🪙`, no: 'Not yet' });
    else doSave();
  }

  // ---------- the shelf ----------
  openShelf() {
    const s = this.s;
    const node = el(`<div class="screen overlay sq-shelfp"><div class="panel">
      <div class="sq-dtop"><h2>🧺 My squishy shelf</h2><span class="grow"></span><small>${s.shelf.length}/${Q.SHELF_MAX} · 🫳 ${s.total} squeezes${s.rushBest ? ` · ⏱️ best ${s.rushBest}` : ''}</small><button class="gd-b round" data-x aria-label="Close">✕</button></div>
      <div class="sq-badges">${Q.BADGES.map(b => `<span class="${s.badges.includes(b) ? 'got' : ''}" title="${b} squeezes">🏅<small>${b}</small></span>`).join('')}</div>
      <div class="sq-grid"></div>
    </div></div>`);
    const fill = () => {
      const g = node.querySelector('.sq-grid');
      const list = Q.sortedShelf(s);
      g.innerHTML = list.length ? list.map(x => `<div class="sq-card ${x.id === s.curId ? 'on' : ''}" data-id="${x.id}">
        <canvas width="150" height="130"></canvas><b>${esc(x.name)}</b><small>${Q.item('texture', x.texture).icon} ${x.squeezes || 0} squeezes</small>
        <div class="sq-acts"><button class="btn small" data-fav aria-label="Favourite">${x.fav ? '⭐' : '☆'}</button><button class="btn small" data-ren aria-label="Rename">✏️</button><button class="btn small" data-del aria-label="Give away">🗑️</button></div>
      </div>`).join('') : `<p class="sq-empty">Nothing here yet! Tap 🎨 Design, make a squishy and save it, or open a 🎁 mystery bag.</p>`;
      g.querySelectorAll('.sq-card').forEach(c => {
        const x = s.shelf.find(y => y.id === c.dataset.id), cv = c.querySelector('canvas'), ctx = cv.getContext('2d');
        const R = 42 * Q.item('size', x.size).s;
        drawStill(ctx, x, 75, 74, R);
      });
    };
    node.addEventListener('click', e => {
      if (e.target.closest('[data-x]')) { Audio.sfx('boop'); UI.close(node); return; }
      const card = e.target.closest('.sq-card'); if (!card) return;
      const id = card.dataset.id, x = s.shelf.find(y => y.id === id);
      if (e.target.closest('[data-fav]')) { Q.toggleFav(s, id); Save.write(); Audio.sfx('pop'); fill(); return; }
      if (e.target.closest('[data-ren]')) { this.renamePanel(x, () => { fill(); this.updateHud(); }); return; }
      if (e.target.closest('[data-del]')) { confirmPanel(`Give ${x.name} away? It leaves your shelf.`, () => { Q.remove(s, id); Save.write(); fill(); }, { yes: '🗑️ Give away', no: 'Keep' }); return; }
      this.pickShelf(id); UI.close(node);
    });
    fill();
    UI.overlay(node);
  }
  pickShelf(id) {
    if (!Q.pick(this.s, id)) return;
    Save.write(); this.build(); this.updateHud(); this.fillOpts();
    Audio.sfx('pop'); this.mood = 'happy'; this.moodT = 0.8;
    const nm = this.drawer?.querySelector('.sq-nm'); if (nm) nm.value = this.sq.name;
  }
  renamePanel(x, done) {
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:420px"><h2>✏️ Rename</h2>
      <div class="sq-namerow"><input class="sq-nm" maxlength="24" aria-label="New name"><button class="gd-b round" data-dice aria-label="Random name">🎲</button></div>
      <div class="spacer"></div><div class="row"><button class="btn ghost" data-no>Cancel</button><button class="btn green" data-yes>Save</button></div></div></div>`);
    const nm = node.querySelector('input'); nm.value = x.name;
    node.querySelector('[data-dice]').onclick = () => { nm.value = Q.nameFor(x); };
    node.querySelector('[data-no]').onclick = () => UI.close(node);
    node.querySelector('[data-yes]').onclick = () => { if (Q.rename(this.s, x.id, nm.value)) { Save.write(); done(); } UI.close(node); };
    UI.overlay(node);
    setTimeout(() => nm.focus(), 50);
  }

  // ---------- mystery bag ----------
  openBag() {
    const s = this.s, free = Q.bagFree(s);
    if (!free && Economy.coins < Q.BAG_PRICE) { Audio.sfx('oops'); toast(`🎁 A new free bag comes tomorrow. Extra bags are 🪙 ${Q.BAG_PRICE}.`); return; }
    const node = el(`<div class="screen overlay sq-bagp"><div class="panel center" style="max-width:440px">
      <h2>🎁 Mystery bag</h2><p class="msg">${free ? 'Your free bag for today! Tap it to open.' : `An extra bag for 🪙 ${Q.BAG_PRICE}. Tap it to open.`}</p>
      <canvas class="sq-bagc" width="300" height="230"></canvas>
      <div class="row"><button class="btn ghost" data-no>Later</button></div></div></div>`);
    const cv = node.querySelector('canvas'), ctx = cv.getContext('2d');
    let taps = 0, opened = null, t0 = performance.now(), raf;
    const draw = () => {
      const t = (performance.now() - t0) / 1000;
      ctx.clearRect(0, 0, 300, 230);
      if (!opened) {
        const sh = Math.sin(t * 30) * Math.max(0, (this.shakeT || 0) - t) * 40;
        ctx.save(); ctx.translate(150 + sh, 120); ctx.rotate(sh / 120);
        ctx.fillStyle = '#FF8FB1'; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-70, -50); ctx.lineTo(70, -50); ctx.lineTo(82, 80); ctx.quadraticCurveTo(0, 96, -82, 80); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFE06B'; rr(ctx, -74, -62, 148, 22, 8); ctx.fill(); ctx.stroke();
        text(ctx, '?', 0, 18, { size: 70, color: '#fff' });
        for (let i = 0; i < taps; i++) star(ctx, -60 + i * 60, -86, 10, '#FFE06B');
        ctx.restore();
      } else {
        const { sq, rarity } = opened;
        const glow = ctx.createRadialGradient(150, 110, 10, 150, 110, 140);
        glow.addColorStop(0, rarity.id === 'super' ? 'rgba(200,140,255,.7)' : rarity.id === 'rare' ? 'rgba(120,190,255,.6)' : 'rgba(255,240,200,.7)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glow; ctx.fillRect(0, 0, 300, 230);
        const pop = Math.min(1, (t - opened.at) * 3);
        drawStill(ctx, sq, 150, 125, 62 * Q.item('size', sq.size).s * (0.5 + pop * 0.5) * 0.85, t, 'happy');
        for (let i = 0; i < 6; i++) { const a = t * 1.5 + i; star(ctx, 150 + Math.cos(a) * 120, 110 + Math.sin(a) * 85, 7, '#FFE06B'); }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    cv.onclick = () => {
      if (opened) return;
      taps++; this.shakeT = (performance.now() - t0) / 1000 + 0.4; Audio.sfx(taps < 3 ? 'boop' : 'bigpop'); Platform.haptic('light');
      if (taps < 3) return;
      if (!free && !Economy.spend(Q.BAG_PRICE)) { UI.close(node); return; }
      if (free) s.bagDay = Q.dayKey();
      const r = Q.openBag(s);
      opened = { ...r, at: (performance.now() - t0) / 1000 };
      const saved = Q.saveToShelf(s, r.sq, { asNew: true });
      if (!saved.ok) { s.cur = Q.clean(r.sq); s.curId = null; }
      Save.write(); this.build(); this.updateHud();
      Audio.sfx(r.rarity.id === 'common' ? 'chime' : 'magic'); Platform.haptic('heavy');
      node.querySelector('.msg').innerHTML = `${r.rarity.icon} <b>${esc(r.rarity.name)}</b>: ${esc(r.sq.name)}!<br><small>${saved.ok ? 'Added to your shelf.' : 'Your shelf is full, so it is not saved yet.'}${r.newParts.length ? ` New to design with: ${r.newParts.map(k => Q.item(k, r.sq[k]).name || k).join(', ')}.` : ''}</small>`;
      node.querySelector('[data-no]').textContent = '🫳 Squish it!';
    };
    node.querySelector('[data-no]').onclick = () => { cancelAnimationFrame(raf); UI.close(node); };
    UI.overlay(node);
  }

  // ---------- squish rush ----------
  startRush() {
    if (this.rush) return;
    this.closeDrawer();
    this.rush = { left: 3 + Q.RUSH_SECS, n: 0, go: false };
    Audio.sfx('boop');
  }
  endRush() {
    const s = this.s, n = this.rush.n; this.rush = null;
    const best = n > s.rushBest; if (best) s.rushBest = n;
    const coins = Math.min(15, Math.floor(n / 2));
    if (coins) Economy.add(coins);
    s.total += n; Save.write(); this.updateHud();
    Audio.sfx(best ? 'fanfare' : 'chime');
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:420px"><h2>⏱️ ${n} squeezes!</h2>
      <p>${best ? '🏆 A new best!' : `Your best is ${s.rushBest}.`} ${coins ? `+${coins} 🪙` : ''}</p>
      <div class="spacer"></div><div class="row"><button class="btn ghost" data-no>Done</button><button class="btn green" data-yes>Again!</button></div></div></div>`);
    node.querySelector('[data-no]').onclick = () => UI.close(node);
    node.querySelector('[data-yes]').onclick = () => { UI.close(node); this.startRush(); };
    UI.overlay(node);
  }

  // ---------- loop ----------
  update(dt) {
    this.t += dt;
    this.acc = Math.min(this.acc + dt, 0.05);
    while (this.acc >= DT) { this.step(DT); this.acc -= DT; }
    if (this.moodT > 0) { this.moodT -= dt; if (this.moodT <= 0) this.mood = null; }
    this.blinkT -= dt; if (this.blinkT < -0.14) this.blinkT = 2 + Math.random() * 3;
    for (const p of this.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const f of this.floats) { f.life -= dt; f.y -= 40 * dt; }
    this.floats = this.floats.filter(f => f.life > 0);
    if (this.rush) {
      this.rush.left -= dt;
      if (!this.rush.go && this.rush.left <= Q.RUSH_SECS) { this.rush.go = true; Audio.sfx('powerup'); }
      if (this.rush.left <= 0) this.endRush();
    }
    if (this.hudNode) this.hudNode.querySelector('.gd-coins b').textContent = Economy.coins;
  }

  draw(ctx) {
    const v = this.game.view, W = v.w, H = v.h, t = this.t;
    // the craft room: a soft wall, a window, two wall shelves and a table
    const wall = ctx.createLinearGradient(0, 0, 0, H);
    wall.addColorStop(0, '#FFE9F1'); wall.addColorStop(1, '#FFF4DD');
    ctx.fillStyle = wall; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    for (let x = 0; x < W; x += 60) ctx.fillRect(x, 0, 24, H * 0.72);
    const st = this.stage();
    const tableY = st.y + this.R * 0.92;
    ctx.fillStyle = '#E8B27A'; ctx.fillRect(0, tableY, W, H - tableY);
    ctx.fillStyle = '#D79A5E'; ctx.fillRect(0, tableY, W, 10);
    ctx.strokeStyle = 'rgba(74,59,42,.15)'; ctx.lineWidth = 2;
    for (let x = -40; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, tableY + 10); ctx.lineTo(x + 60, H); ctx.stroke(); }
    // a soft mat under the squishy
    ctx.fillStyle = '#B7E4F7'; ell(ctx, st.x, tableY + 26, this.R * 1.7, 30); ctx.fill();
    ctx.strokeStyle = 'rgba(74,59,42,.35)'; ctx.lineWidth = 3; ctx.stroke();
    // wall shelves with your favourite squishies (tap one to play with it)
    this.minis = [];
    if (!this.drawer && W > 760) {
      const list = Q.sortedShelf(this.s).slice(0, 6);
      const sides = [[0, list.slice(0, 3)], [1, list.slice(3, 6)]];
      for (const [side, items] of sides) {
        const x0 = side ? W - 190 : 20;
        for (let row = 0; row < 2; row++) {
          const y = 150 + row * 120;
          ctx.fillStyle = '#C98B4F'; rr(ctx, x0, y, 170, 12, 4); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
        }
        items.forEach((sq, i) => {
          const row = i < 2 ? 0 : 1, col = row ? 0.5 : i;
          const x = x0 + 45 + col * 80, y = 150 + row * 120 - 28, r = 24 * Q.item('size', sq.size).s;
          ctx.fillStyle = 'rgba(74,59,42,.15)'; ell(ctx, x, y + r * 0.9, r, 5); ctx.fill();
          drawStill(ctx, sq, x, y + (24 - r) * 0.8, r, t, sq.id === this.s.curId ? 'happy' : 'idle');
          this.minis.push({ x, y, r, id: sq.id });
        });
      }
    }
    // shadow
    const xs = this.pts.map(p => p.x), ys = this.pts.map(p => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    ctx.fillStyle = 'rgba(74,59,42,.18)'; ell(ctx, st.x + (minX + maxX) / 2, st.y + maxY + 6, (maxX - minX) * 0.48, 12); ctx.fill();
    // the squishy itself
    const sx = (maxX - minX) / this.w0, sy = (maxY - minY) / this.h0;
    let cx = 0, cy = 0; for (const p of this.pts) { cx += p.x; cy += p.y; } cx /= Q.N; cy /= Q.N;
    let restCx = 0, restCy = 0; for (const p of this.rest) { restCx += p.x; restCy += p.y; } restCx /= Q.N; restCy /= Q.N;
    const mood = this.mode === 'press' || this.mode === 'pinch' || this.mode === 'poke' || this.keyPress != null ? 'squish' : this.mode === 'stretch' ? 'stretch' : this.mood || 'idle';
    ctx.save(); ctx.translate(st.x, st.y);
    drawSquishy(ctx, this.sq, this.pts, { R: this.R, t, mood, blink: this.blinkT < 0, sx, sy, cx: cx - restCx, cy: cy - restCy, holeColor: '#B7E4F7' });
    ctx.restore();
    // fingers
    for (const p of this.pointers.values()) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(ctx, st.x + p.cur.x, st.y + p.cur.y, 22, 22); ctx.fill(); }
    // particles
    for (const p of this.parts) {
      ctx.globalAlpha = Math.min(1, p.life * 1.5);
      if (p.kind === 'heart') heart(ctx, p.x, p.y, 9, '#FF6B8B');
      else { ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.icon, p.x, p.y); }
      ctx.globalAlpha = 1;
    }
    for (const f of this.floats) { ctx.globalAlpha = Math.min(1, f.life * 2); text(ctx, f.txt, f.x, f.y, { size: 22, color: '#FFE06B' }); ctx.globalAlpha = 1; }
    // squish rush
    if (this.rush) {
      const r = this.rush;
      if (!r.go) text(ctx, `${Math.ceil(r.left - Q.RUSH_SECS)}`, st.x, 120, { size: 80, color: '#FF8FB1' });
      else {
        text(ctx, `⏱️ ${Math.ceil(r.left)}`, st.x - 90, 110, { size: 38, color: '#fff' });
        text(ctx, `🫳 ${r.n}`, st.x + 90, 110, { size: 38, color: '#FFE06B' });
      }
    }
  }

  resize() {}
}
