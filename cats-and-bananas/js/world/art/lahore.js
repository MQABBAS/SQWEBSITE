// 🎨 Lahore, drawn. Only drawing here: it reads the generated city, never changes it.
// Big things that don't move (the mosque, the fort, the Minar, havelis, stalls) are painted once
// into a small picture cache and stamped each frame, so the busy city stays smooth.
// Culture care: the mosque is drawn with love and detail and is only ever visited outside.
import { OUTLINE as OUT, ell, rr, shade, star } from '../../core/Renderer.js';
import { palm } from '../../hub/HubScene.js';
import { riverEdge } from '../gen/City.js';
import { paintEnclaveGround, ENCLAVE_ART, drawPoshHouse } from './enclave.js';

const K = 1.5;          // cache resolution
const cache = new Map();
const mk = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(Math.ceil(w * K), Math.ceil(h * K)) : Object.assign(document.createElement('canvas'), { width: Math.ceil(w * K), height: Math.ceil(h * K) });
// paint fn(ctx) once with (0,0) at the object's base point; box = {l, t, w, h} around it
export function stamp(ctx, key, x, y, box, fn) {
  let c = cache.get(key);
  if (!c) {
    const cv = mk(box.w, box.h), g = cv.getContext('2d');
    g.scale(K, K); g.translate(-box.l, -box.t); g.lineJoin = 'round'; g.lineCap = 'round';
    fn(g);
    c = { cv, box }; cache.set(key, c);
    if (cache.size > 220) cache.delete(cache.keys().next().value);
  }
  ctx.drawImage(c.cv, x + c.box.l, y + c.box.t, c.box.w, c.box.h);
}

// little helpers
export const S = (ctx, c, w = 3) => { ctx.strokeStyle = c; ctx.lineWidth = w; };
export function box(ctx, x, y, w, h, col, r = 4) { ctx.fillStyle = col; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.stroke(); }
export function arch(ctx, x, y, w, h, col) {   // a pointed Mughal arch, base at y
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h * 0.6);
  ctx.quadraticCurveTo(x - w / 2, y - h * 0.92, x, y - h); ctx.quadraticCurveTo(x + w / 2, y - h * 0.92, x + w / 2, y - h * 0.6);
  ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill(); ctx.stroke();
}
export function onion(ctx, x, y, r, col, tip = '#FFD84D') {   // an onion dome sitting on y
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - r * 0.75, y);
  ctx.bezierCurveTo(x - r * 1.25, y - r * 0.9, x - r * 0.35, y - r * 1.35, x, y - r * 1.75);
  ctx.bezierCurveTo(x + r * 0.35, y - r * 1.35, x + r * 1.25, y - r * 0.9, x + r * 0.75, y);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.75, r * 0.14, r * 0.42, 0.2, 0, Math.PI * 2); ctx.fill();
  S(ctx, OUT, 2.5); ctx.beginPath(); ctx.moveTo(x, y - r * 1.75); ctx.lineTo(x, y - r * 2.15); ctx.stroke();
  ctx.fillStyle = tip; ell(ctx, x, y - r * 2.0, r * 0.1, r * 0.1); ctx.fill(); S(ctx, OUT, 3);
}
function chhatri(ctx, x, y, w, col = '#F4EDE0') {     // a little domed pavilion on a tower top
  box(ctx, x - w / 2, y - w * 0.5, w, w * 0.5, col, 2);
  ctx.fillStyle = shade(col, -0.25); for (const k of [-0.25, 0.25]) { rr(ctx, x + k * w - w * 0.08, y - w * 0.44, w * 0.16, w * 0.38, [w * 0.08, w * 0.08, 0, 0]); ctx.fill(); }
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - w * 0.5, w * 0.62, w * 0.42, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  S(ctx, OUT, 2); ctx.beginPath(); ctx.moveTo(x, y - w * 0.92); ctx.lineTo(x, y - w * 1.15); ctx.stroke(); S(ctx, OUT, 3);
}
function crenels(ctx, x, y, w, col, n = 0) {           // the wavy merlons along a wall top
  n = n || Math.max(2, Math.round(w / 22));
  const s = w / n; ctx.fillStyle = col;
  for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(x + i * s + 2, y); ctx.lineTo(x + i * s + 2, y - 8); ctx.quadraticCurveTo(x + i * s + s / 2, y - 18, x + (i + 1) * s - 2, y - 8); ctx.lineTo(x + (i + 1) * s - 2, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
}
function tiles(ctx, x, y, w, h) {                       // a band of blue kashi flower tiles
  ctx.fillStyle = '#2B7BB9'; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < w / h; i++) {
    const cx = x + h / 2 + i * h, cy = y + h / 2;
    ctx.fillStyle = i % 2 ? '#FFD84D' : '#7FE3D3';
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; ell(ctx, cx + Math.cos(a) * h * 0.2, cy + Math.sin(a) * h * 0.2, h * 0.14, h * 0.14); ctx.fill(); }
    ctx.fillStyle = '#fff'; ell(ctx, cx, cy, h * 0.1, h * 0.1); ctx.fill();
  }
  S(ctx, OUT, 2); ctx.strokeRect(x, y, w, h); S(ctx, OUT, 3);
}
function urdu(ctx, txt, x, y, size = 14, col = OUT) { ctx.fillStyle = col; ctx.font = `700 ${size}px "Noto Nastaliq Urdu", "Noto Naskh Arabic", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y); }
export function sign(ctx, txt, x, y, w, bg = '#FFE08A', size = 12) {
  box(ctx, x - w / 2, y - 11, w, 22, bg, 5);
  ctx.fillStyle = OUT; ctx.font = `700 ${size}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 1);
}

// ---------- the ground (painted once per 512 px chunk) ----------
const hashN = (x, y) => { const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return h - Math.floor(h); };
const R = (ctx, r, c) => { ctx.fillStyle = c; ctx.fillRect(r.x, r.y, r.w, r.h); };

export function paintGround(ctx, town, x0, y0, S0) {
  const T = town.T;
  // dusty city ground
  ctx.fillStyle = '#E6D3A8'; ctx.fillRect(x0, y0, S0, S0);
  for (let y = y0; y < y0 + S0; y += 22) for (let x = x0; x < x0 + S0; x += 22) { const r = hashN(x, y); if (r < 0.18) { ctx.fillStyle = r < 0.09 ? 'rgba(160,120,70,.12)' : 'rgba(255,255,255,.18)'; ctx.fillRect(x + r * 30, y + r * 50 % 20, 4, 3); } }
  // south: green lawns of the garden town
  R(ctx, { x: 0, y: 2020, w: T.W, h: 1052 }, '#B6DC8A');
  for (let y = Math.max(y0, 2020); y < y0 + S0; y += 26) for (let x = x0; x < x0 + S0; x += 26) { const r = hashN(x, y); if (r < 0.25) { ctx.fillStyle = '#A2CF74'; ctx.beginPath(); ctx.moveTo(x + r * 20, y + 6); ctx.lineTo(x + r * 20 + 3, y); ctx.lineTo(x + r * 20 + 6, y + 6); ctx.fill(); } }
  // the airport apron
  R(ctx, { x: 1700, y: 2700, w: 700, h: 372 }, '#D8D8D8');
  ctx.strokeStyle = '#FFE680'; ctx.lineWidth = 4; ctx.setLineDash([24, 18]); ctx.beginPath(); ctx.moveTo(1700, 3040); ctx.lineTo(2400, 3040); ctx.stroke(); ctx.setLineDash([]);
  // the gardens north of Fort Road (Hazuri Bagh) and round the monuments
  R(ctx, { x: 300, y: 260, w: 3600, h: 515 }, '#A9D67E');
  ctx.fillStyle = '#D98C6A'; rr(ctx, 440, 380, 660, 380, 10); ctx.fill();       // the mosque's red stone courtyard
  ctx.strokeStyle = 'rgba(120,50,30,.25)'; ctx.lineWidth = 2; for (let x = 460; x < 1090; x += 40) { ctx.beginPath(); ctx.moveTo(x, 390); ctx.lineTo(x, 750); ctx.stroke(); } for (let y = 400; y < 760; y += 40) { ctx.beginPath(); ctx.moveTo(445, y); ctx.lineTo(1095, y); ctx.stroke(); }
  ctx.fillStyle = '#E7C9A0'; rr(ctx, 1160, 420, 120, 330, 8); ctx.fill();        // garden path to the fort
  ctx.fillStyle = '#7FD3F5'; rr(ctx, 1190, 470, 60, 60, 8); ctx.fill(); S(ctx, OUT, 3); ctx.stroke();   // a little pool
  // 🌊 the River Ravi along the top
  ctx.fillStyle = '#5AAFD6'; ctx.beginPath(); ctx.moveTo(x0 - 2, y0 - 2);
  for (let x = x0 - 2; x <= x0 + S0 + 2; x += 8) ctx.lineTo(x, riverEdge(T, x));
  ctx.lineTo(x0 + S0 + 2, y0 - 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#C9A46A'; ctx.lineWidth = 16; ctx.beginPath(); for (let x = x0 - 2; x <= x0 + S0 + 2; x += 8) { const yy = riverEdge(T, x) + 6; if (x === x0 - 2) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); } ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
  for (let y = y0 - (y0 % 50) + 20; y < Math.min(y0 + S0, 240); y += 50) for (let x = x0 - (x0 % 110); x < x0 + S0; x += 110) { const ox = ((y / 50) % 2) * 55; ctx.beginPath(); ctx.moveTo(x + ox, y); ctx.quadraticCurveTo(x + ox + 12, y - 6, x + ox + 24, y); ctx.stroke(); }
  // 🧱 the old city: brick paving in a herringbone, and the bazaar's stone
  const V = T.walled;
  if (V) {
    R(ctx, V, '#D9AF83');
    ctx.strokeStyle = 'rgba(140,80,40,.18)'; ctx.lineWidth = 1.5;
    for (let y = Math.max(V.y, y0 - (y0 % 16)); y < Math.min(V.y + V.h, y0 + S0); y += 16) for (let x = Math.max(V.x, x0 - (x0 % 32)); x < Math.min(V.x + V.w, x0 + S0); x += 32) { const o = (y / 16) % 2 ? 16 : 0; ctx.beginPath(); ctx.moveTo(x + o, y); ctx.lineTo(x + o + 14, y + 14); ctx.stroke(); }
  }
  if (T.bazaar) { R(ctx, T.bazaar, '#E4CBA0'); ctx.strokeStyle = 'rgba(140,100,60,.15)'; ctx.lineWidth = 2; const B = T.bazaar; for (let y = Math.max(B.y, y0 - (y0 % 40)); y < Math.min(B.y + B.h, y0 + S0); y += 40) { ctx.beginPath(); ctx.moveTo(Math.max(B.x, x0), y); ctx.lineTo(Math.min(B.x + B.w, x0 + S0), y); ctx.stroke(); } }
  // the Chowk: a round stone square for the pigeons
  const P = T.plaza; ctx.fillStyle = '#EAD7B5'; ell(ctx, P.x, P.y, P.r, P.r * 0.78); ctx.fill(); S(ctx, OUT, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,80,40,.2)'; ctx.lineWidth = 2; for (let r = 36; r < P.r; r += 30) { ell(ctx, P.x, P.y, r, r * 0.78); ctx.stroke(); }
  // 🌳 Iqbal Park: green, with a big round path to the Minar
  if (T.park) {
    const K2 = T.park; ctx.fillStyle = '#93D46B'; rr(ctx, K2.x, K2.y, K2.w, K2.h, 30); ctx.fill(); S(ctx, OUT, 3); ctx.stroke();
    for (let y = Math.max(K2.y, y0); y < Math.min(K2.y + K2.h, y0 + S0); y += 24) for (let x = Math.max(K2.x, x0); x < Math.min(K2.x + K2.w, x0 + S0); x += 24) { const r = hashN(x, y); if (r < 0.3) { ctx.fillStyle = '#7FC75A'; ctx.beginPath(); ctx.moveTo(x + r * 20, y + 6); ctx.lineTo(x + r * 20 + 3, y); ctx.lineTo(x + r * 20 + 6, y + 6); ctx.fill(); } }
    ctx.strokeStyle = '#EED7A0'; ctx.lineWidth = 34; ctx.beginPath(); ctx.ellipse(3300, 1330, 300, 200, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(3300, 880); ctx.lineTo(3300, 1240); ctx.moveTo(2820, 1330); ctx.lineTo(3000, 1330); ctx.moveTo(3600, 1330); ctx.lineTo(3780, 1330); ctx.stroke();
    // the star-shaped platform under the Minar
    ctx.fillStyle = '#F4EFE6'; S(ctx, OUT, 3); ctx.beginPath();
    for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rad = i % 2 ? 110 : 150; const px = 3300 + Math.cos(a) * rad, py = 1270 + Math.sin(a) * rad * 0.6; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // the cricket pitch
    ctx.fillStyle = '#C9A46A'; rr(ctx, 2990, 1640, 120, 34, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(3000, 1646, 3, 22); ctx.fillRect(3097, 1646, 3, 22);
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(3050, 1660, 170, 110, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // 🌸 Shalimar Gardens: red-stone border, three green terraces, a long marble water channel with
  // square pools, and flower beds on each side
  if (T.shalimar) {
    const G = T.shalimar, mx = G.x + G.w / 2;
    ctx.fillStyle = '#C9573E'; rr(ctx, G.x - 16, G.y - 16, G.w + 32, G.h + 32, 14); ctx.fill(); S(ctx, OUT, 3); ctx.stroke();
    const th = G.h / 3;
    ['#8FD16A', '#9ED977', '#AEE287'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(G.x, G.y + i * th, G.w, th - (i < 2 ? 10 : 0)); if (i < 2) { ctx.fillStyle = '#E8D3B0'; ctx.fillRect(G.x, G.y + (i + 1) * th - 10, G.w, 10); ctx.fillStyle = 'rgba(120,80,40,.3)'; for (let x = G.x; x < G.x + G.w; x += 22) ctx.fillRect(x, G.y + (i + 1) * th - 10, 2, 10); } });
    // paths along the edges and across the middle
    ctx.fillStyle = '#EAD9B6';
    ctx.fillRect(G.x + 30, G.y + 150, G.w - 60, 34); ctx.fillRect(G.x + 30, G.y + G.h - 110, G.w - 60, 34);
    ctx.fillRect(mx - 120, G.y + 30, 240, G.h - 30);
    // the water channel (white marble edge, blue water) with square pools on each terrace
    ctx.fillStyle = '#F4EFE6'; ctx.fillRect(mx - 46, G.y + 40, 92, G.h - 40);
    ctx.fillStyle = '#5BB8E6'; ctx.fillRect(mx - 34, G.y + 50, 68, G.h - 50);
    for (let i = 0; i < 3; i++) { const py = G.y + th * i + th / 2; ctx.fillStyle = '#F4EFE6'; ctx.fillRect(mx - 110, py - 70, 220, 140); ctx.fillStyle = '#5BB8E6'; ctx.fillRect(mx - 96, py - 58, 192, 116); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(mx - 80 + k * 44, py - 30 + k * 12); ctx.quadraticCurveTo(mx - 60 + k * 44, py - 38 + k * 12, mx - 40 + k * 44, py - 30 + k * 12); ctx.stroke(); } }
    // flower beds in squares
    for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) {
      const bx = mx + sx * (190 + j * 140) - 50, by2 = G.y + th * i + th / 2 - 50;
      ctx.fillStyle = '#7FC35A'; rr(ctx, bx, by2, 100, 100, 8); ctx.fill(); S(ctx, '#5D9E43', 3); ctx.stroke();
      for (let k = 0; k < 14; k++) { const r = hashN(bx + k * 7, by2 + k * 13); ctx.fillStyle = ['#FF8FB1', '#FFD84D', '#FF6B6B', '#FFFFFF'][k % 4]; ell(ctx, bx + 12 + r * 76, by2 + 12 + hashN(by2 + k, bx) * 76, 4, 4); ctx.fill(); }
    }
    S(ctx, OUT, 3);
  }
  // 🌊 the canal beside Canal Road
  if (town.canal) for (const b of town.canal) {
    ctx.fillStyle = '#C9B48E'; ctx.fillRect(b.x - 8, b.y, b.w + 16, b.h);
    ctx.fillStyle = '#4FA9D6'; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2;
    for (let y = b.y + 20; y < b.y + b.h; y += 46) { ctx.beginPath(); ctx.moveTo(b.x + 8, y); ctx.quadraticCurveTo(b.x + b.w / 2, y - 6, b.x + b.w - 8, y); ctx.stroke(); }
  }
  // 🦒 the zoo: a green park with sandy paddocks and a pond
  if (T.zoo) {
    const Z = T.zoo; ctx.fillStyle = '#9BD46F'; rr(ctx, Z.x, Z.y, Z.w, Z.h, 24); ctx.fill(); S(ctx, OUT, 3); ctx.stroke();
    ctx.fillStyle = '#E6C98F'; rr(ctx, Z.x + 30, Z.y + 30, 200, 150, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E6C98F'; rr(ctx, Z.x + 290, Z.y + 30, 200, 150, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6FC3EA'; ell(ctx, Z.x + 400, Z.y + 420, 90, 50); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#8A6A44'; ctx.lineWidth = 3; for (const px of [Z.x + 30, Z.x + 290]) { for (let x = px; x <= px + 200; x += 20) { ctx.beginPath(); ctx.moveTo(x, Z.y + 180); ctx.lineTo(x, Z.y + 166); ctx.stroke(); } }
    S(ctx, OUT, 3);
  }
  if (T.enclave) paintEnclaveGround(ctx, town, x0, y0, S0);
  // footpaths from the road to every door
  ctx.strokeStyle = '#EAD9B6'; ctx.lineCap = 'round';
  for (const p of town.places) { if (p.sign) continue; ctx.lineWidth = Math.min(60, p.w * 0.25); ctx.beginPath(); ctx.moveTo(p.door.x, p.door.y - 6); ctx.lineTo(p.door.x, p.door.y + 34); ctx.stroke(); }
  ctx.lineCap = 'butt';
  // 🛣️ roads: kerbs, tarmac, dashed lines
  for (const b of town.roadBoxes) { ctx.fillStyle = '#C9B48E'; ctx.fillRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16); }
  for (const b of town.roadBoxes) { ctx.fillStyle = '#6A6763'; ctx.fillRect(b.x, b.y, b.w, b.h); }
  for (const r of T.roads) {
    const horiz = r.y1 === r.y2, b = town.roadBoxes[T.roads.indexOf(r)];
    ctx.strokeStyle = r.id === 'mall' ? '#FFD84D' : '#F4F4F4'; ctx.lineWidth = 3; ctx.setLineDash([22, 20]);
    ctx.beginPath(); if (horiz) { ctx.moveTo(b.x + 50, r.y1); ctx.lineTo(b.x + b.w - 50, r.y1); } else { ctx.moveTo(r.x1, b.y + 50); ctx.lineTo(r.x1, b.y + b.h - 50); } ctx.stroke(); ctx.setLineDash([]);
    // kerb stones painted black and yellow on Mall Road
    if (r.id === 'mall') for (let x = b.x; x < b.x + b.w; x += 24) for (const yy of [b.y - 6, b.y + b.h]) { ctx.fillStyle = (x / 24) % 2 ? '#FFD84D' : '#2E2A33'; ctx.fillRect(x, yy, 24, 6); }
  }
  // junction boxes (clear the dashes)
  for (const a of T.roads) for (const b of T.roads) if (a.y1 === a.y2 && b.x1 === b.x2 && b.x1 >= Math.min(a.x1, a.x2) && b.x1 <= Math.max(a.x1, a.x2) && a.y1 >= Math.min(b.y1, b.y2) && a.y1 <= Math.max(b.y1, b.y2)) { ctx.fillStyle = '#6A6763'; ctx.fillRect(b.x1 - b.w / 2, a.y1 - a.w / 2, b.w, a.w); }
  // zebra crossings in front of the gates and the big doors
  const zebra = (x, y, horizRoad, w) => { ctx.fillStyle = '#fff'; for (let i = -3; i <= 3; i++) { if (horizRoad) ctx.fillRect(x + i * 11 - 3, y - w / 2 + 6, 6, w - 12); else ctx.fillRect(x - w / 2 + 6, y + i * 11 - 3, w - 12, 6); } };
  zebra(1210, 820, true, 90); zebra(1400, 820, true, 90); zebra(920, 1960, true, 110); zebra(1980, 1360, false, 90); zebra(2420, 1960, true, 110); zebra(3300, 820, true, 90); zebra(2048, 2620, true, 90);
  // flowers
  for (const f of town.chunks[town.chunkOf(x0 + 1, y0 + 1)].flowers) {
    ctx.fillStyle = f.c;
    if (f.k === 0) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ell(ctx, f.x + Math.cos(a) * 3.2, f.y + Math.sin(a) * 2.6, 2.6, 2.6); ctx.fill(); } ctx.fillStyle = '#C2410C'; ell(ctx, f.x, f.y, 2, 2); ctx.fill(); }
    else { ctx.fillStyle = '#5DBB63'; ell(ctx, f.x, f.y, 7, 4); ctx.fill(); ctx.fillStyle = f.c; ell(ctx, f.x - 3, f.y - 2, 2.4, 2.4); ctx.fill(); ell(ctx, f.x + 3, f.y - 1, 2.4, 2.4); ctx.fill(); }
  }
}

// ---------- landmarks and shops ----------
export function drawPlace(ctx, p, t) {
  const fn = PLACES[p.id] || ENCLAVE_ART[p.id];
  if (fn) fn(ctx, p, t);
}

const PLACES = {
  // 🕌 the Badshahi Mosque: red sandstone, white marble domes, four tall minarets
  badshahi(ctx, p, t) {
    stamp(ctx, 'badshahi', p.cx, p.by, { l: -330, t: -470, w: 660, h: 490 }, g => {
      S(g, OUT, 3);
      g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 320, 18); g.fill();
      // the courtyard wall in front, with a big gateway
      box(g, -300, -90, 600, 90, '#C9573E', 3);
      for (let x = -280; x < 280; x += 40) { g.fillStyle = '#B04A33'; arch(g, x + 20, -14, 22, 50, '#B04A33'); }
      crenels(g, -300, -90, 600, '#D0634A', 26);
      // the prayer hall behind
      box(g, -220, -250, 440, 160, '#C9573E', 3);
      g.fillStyle = '#F4EDE0'; for (let i = 0; i < 7; i++) { const x = -180 + i * 60; arch(g, x, -110, 34, 90, i === 3 ? '#F4EDE0' : '#E7D8C4'); }
      S(g, '#F4EDE0', 3); g.strokeRect(-216, -246, 432, 152); S(g, OUT, 3);
      arch(g, 0, -110, 90, 140, '#B04A33'); arch(g, 0, -116, 66, 116, '#F4EDE0');
      g.fillStyle = '#FFE08A'; for (let i = 0; i < 5; i++) { ell(g, -24 + i * 12, -238, 3, 3); g.fill(); }
      // three white marble domes
      onion(g, -120, -250, 38, '#FBF7EF'); onion(g, 120, -250, 38, '#FBF7EF'); onion(g, 0, -250, 56, '#FFFFFF');
      for (const x of [-120, 0, 120]) { g.strokeStyle = 'rgba(120,100,80,.35)'; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * 9, -252); g.quadraticCurveTo(x + k * 12, -300, x, (x ? -310 : -340)); g.stroke(); } }
      S(g, OUT, 3);
      // four minarets at the corners
      for (const [x, h] of [[-300, 400], [300, 400], [-230, 310], [230, 310]]) {
        g.fillStyle = '#C9573E'; g.beginPath(); g.moveTo(x - 17, 0); g.lineTo(x - 13, -h); g.lineTo(x + 13, -h); g.lineTo(x + 17, 0); g.closePath(); g.fill(); g.stroke();
        for (const k of [0.35, 0.62, 0.86]) { box(g, x - 22, -h * k - 6, 44, 10, '#F4EDE0', 3); }
        g.strokeStyle = 'rgba(244,237,224,.7)'; g.lineWidth = 2; for (let y = -20; y > -h; y -= 26) { g.beginPath(); g.moveTo(x - 15, y); g.lineTo(x + 15, y); g.stroke(); } S(g, OUT, 3);
        chhatri(g, x, -h, 34, '#FBF7EF');
      }
    });
    // a calm sign by the gate
    sign(ctx, '🤫 Please walk calmly', p.cx, p.by - 104, 168, '#FFF8EA', 11);
  },

  // 🏰 Lahore Fort: a long ochre wall, the Alamgiri Gate with its two round bastions
  fort(ctx, p) {
    stamp(ctx, 'fort', p.cx, p.by, { l: -400, t: -300, w: 800, h: 320 }, g => {
      S(g, OUT, 3);
      g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 390, 16); g.fill();
      box(g, -390, -150, 780, 150, '#C47A50', 3);
      for (let x = -380; x < 380; x += 26) { g.strokeStyle = 'rgba(110,50,20,.25)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, -146); g.lineTo(x, -4); g.stroke(); }
      S(g, OUT, 3); crenels(g, -390, -150, 780, '#D08C62', 32);
      tiles(g, -380, -120, 760, 14);
      // the round bastions and the gate
      for (const x of [-90, 90]) {
        g.fillStyle = '#C47A50'; g.beginPath(); g.moveTo(x - 50, 0); g.lineTo(x - 46, -220); g.quadraticCurveTo(x, -236, x + 46, -220); g.lineTo(x + 50, 0); g.closePath(); g.fill(); g.stroke();
        tiles(g, x - 44, -190, 88, 16); tiles(g, x - 46, -110, 92, 14);
        crenels(g, x - 46, -220, 92, '#D08C62', 4);
        chhatri(g, x, -232, 44, '#F4EDE0');
      }
      box(g, -40, -200, 80, 200, '#B86C44', 3);
      arch(g, 0, 0, 62, 150, '#5E3A1A');
      g.fillStyle = '#7A4E2D'; for (let y = -10; y > -90; y -= 16) { g.fillRect(-26, y - 2, 52, 3); }
      for (const x of [-330, -230, 230, 330]) { arch(g, x, -40, 26, 50, '#8B4A2C'); }
    });
  },

  // 🗼 Minar-e-Pakistan: a tall white tower that gets thinner as it rises
  minar(ctx, p) {
    stamp(ctx, 'minar', p.cx, p.by, { l: -110, t: -430, w: 220, h: 450 }, g => {
      S(g, OUT, 3);
      g.fillStyle = 'rgba(40,20,0,.16)'; ell(g, 0, 2, 100, 14); g.fill();
      // the flower-petal base
      g.fillStyle = '#FBF7EF'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.ellipse(i * 26, -20, 18, 30, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); }
      box(g, -96, -20, 192, 20, '#EDE5D6', 3);
      // the tower
      g.fillStyle = '#F7F3EA'; g.beginPath(); g.moveTo(-36, -40); g.lineTo(-16, -360); g.lineTo(16, -360); g.lineTo(36, -40); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(120,110,90,.3)'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 13, -40); g.lineTo(i * 5.5, -360); g.stroke(); } S(g, OUT, 3);
      for (const [y, w] of [[-130, 70], [-230, 52], [-330, 40]]) { box(g, -w / 2, y - 6, w, 12, '#EDE5D6', 4); }
      // the little dome on top
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(0, -360, 22, 26, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -386); g.lineTo(0, -410); g.stroke();
      g.fillStyle = '#FFD84D'; ell(g, 0, -412, 4, 4); g.fill(); g.stroke();
    });
  },

  // ✈️ the airport terminal
  airport(ctx, p, t) {
    stamp(ctx, 'airport', p.cx, p.by, { l: -250, t: -260, w: 500, h: 280 }, g => {
      S(g, OUT, 3);
      g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 240, 14); g.fill();
      box(g, -230, -130, 460, 130, '#E9F3FF', 6);
      g.fillStyle = '#9ED8FF'; for (let i = 0; i < 9; i++) { rr(g, -214 + i * 48, -112, 40, 70, 4); g.fill(); g.stroke(); }
      g.fillStyle = '#F4F4F4'; g.beginPath(); g.moveTo(-246, -128); g.quadraticCurveTo(0, -190, 246, -128); g.lineTo(246, -118); g.quadraticCurveTo(0, -176, -246, -118); g.closePath(); g.fill(); g.stroke();
      box(g, -40, -60, 80, 60, '#BFE9FF', 4); g.beginPath(); g.moveTo(0, -60); g.lineTo(0, 0); g.stroke();
      // control tower
      box(g, 170, -230, 22, 100, '#F4F4F4', 3); box(g, 156, -262, 50, 34, '#9ED8FF', 8);
      sign(g, '✈ LAHORE AIRPORT', -60, -150, 170, '#FFFFFF', 12); urdu(g, 'لاہور', 80, -150, 16, '#2B5FAF');
    });
    // flags flutter (drawn live)
    for (const x of [-200, -170]) { ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(p.cx + x, p.by); ctx.lineTo(p.cx + x, p.by - 70); ctx.stroke(); ctx.fillStyle = '#01411C'; const w = Math.sin(t * 4 + x) * 3; ctx.beginPath(); ctx.moveTo(p.cx + x, p.by - 70); ctx.quadraticCurveTo(p.cx + x + 14, p.by - 66 + w, p.cx + x + 28, p.by - 68); ctx.lineTo(p.cx + x + 28, p.by - 52); ctx.quadraticCurveTo(p.cx + x + 14, p.by - 50 + w, p.cx + x, p.by - 54); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(p.cx + x + 1, p.by - 69, 6, 15); ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('☪', p.cx + x + 18, p.by - 60); }
  },

  stand(ctx, p, t) {
    ctx.save(); ctx.translate(p.cx, p.by); S(ctx, OUT, 3);
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-40, -76); ctx.stroke(); ctx.lineWidth = 3;
    sign(ctx, '🛺 RICKSHAW', -40, -82, 110, '#3FAE5A', 12);
    ctx.restore();
    drawCar(ctx, { x: p.cx + 40, y: p.by + 4, dir: Math.PI, kind: 'rickshaw', color: '#3FAE5A', stop: 1 }, t);
  },

  // 🏨 a red-brick colonial hotel with white arches
  hotel(ctx, p) {
    stamp(ctx, 'hotel', p.cx, p.by, { l: -140, t: -240, w: 280, h: 260 }, g => {
      S(g, OUT, 3);
      g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 135, 12); g.fill();
      box(g, -125, -200, 250, 200, '#C0583E', 4);
      for (let f = 0; f < 3; f++) for (let i = 0; i < 5; i++) { const x = -96 + i * 48, y = -40 - f * 54; arch(g, x, y, 26, 38, '#FFF8EA'); g.fillStyle = '#9ED8FF'; rr(g, x - 9, y - 26, 18, 24, [9, 9, 0, 0]); g.fill(); }
      for (let f = 0; f < 4; f++) { g.fillStyle = '#FFF8EA'; g.fillRect(-125, -200 + f * 54 - 4, 250, 6); }
      g.fillStyle = '#FFF8EA'; g.beginPath(); g.moveTo(-135, -198); g.lineTo(0, -232); g.lineTo(135, -198); g.closePath(); g.fill(); g.stroke();
      box(g, -40, -36, 80, 36, '#7A4E2D', [16, 16, 0, 0]);
      sign(g, 'MALL ROAD HOTEL', 0, -212, 140, '#FFD84D', 11);
      g.fillStyle = '#E25C5C'; rr(g, -56, -52, 112, 12, 4); g.fill(); g.stroke();
    });
  },

  // 🏛️ the museum (opening soon) with the big old green cannon outside
  museum(ctx, p) {
    stamp(ctx, 'museum', p.cx, p.by, { l: -170, t: -260, w: 340, h: 280 }, g => {
      S(g, OUT, 3);
      g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 160, 14); g.fill();
      box(g, -150, -150, 300, 150, '#C0583E', 4);
      for (let i = 0; i < 6; i++) arch(g, -125 + i * 50, -20, 30, 70, '#FFF8EA');
      onion(g, 0, -150, 40, '#FFF8EA', '#FFD84D'); onion(g, -110, -150, 22, '#FFF8EA'); onion(g, 110, -150, 22, '#FFF8EA');
      sign(g, '🏛️ LAHORE MUSEUM · open!', 0, -170, 190, '#FFF8EA', 11);
      // the cannon
      g.save(); g.translate(150, -6); box(g, -10, -20, 70, 18, '#3E7D4F', 9); box(g, -16, -24, 18, 26, '#3E7D4F', 6);
      for (const wx of [0, 44]) { ell(g, wx, 0, 13, 13); g.fillStyle = '#7A4E2D'; g.fill(); g.stroke(); }
      g.restore();
    });
  },

  // ☕ Chacha Akram's chai dhaba: tin awning, benches, a big steaming pot
  dhaba(ctx, p) {
    stamp(ctx, 'dhaba', p.cx, p.by, { l: -110, t: -170, w: 220, h: 190 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 100, 10); g.fill();
      box(g, -90, -100, 180, 100, '#F0C89A', 4);
      g.fillStyle = '#8FA3B5'; g.beginPath(); g.moveTo(-104, -96); g.lineTo(104, -96); g.lineTo(96, -70); g.lineTo(-96, -70); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(40,50,70,.3)'; g.lineWidth = 2; for (let x = -96; x < 100; x += 12) { g.beginPath(); g.moveTo(x, -95); g.lineTo(x - 2, -71); g.stroke(); } S(g, OUT, 3);
      box(g, -28, -64, 56, 64, '#5E3A1A', [6, 6, 0, 0]);
      box(g, -82, -62, 44, 34, '#9ED8FF', 3); box(g, 38, -62, 44, 34, '#9ED8FF', 3);
      box(g, -60, -140, 120, 34, '#FFB35A', 6); urdu(g, 'چائے', -26, -123, 18); g.fillStyle = OUT; g.font = '700 12px Fredoka, sans-serif'; g.fillText('CHAI', 30, -122);
      // charpai bench outside, and the big pot on a stove
      box(g, 52, -14, 58, 12, '#C98B4F', 3); for (const x of [56, 104]) box(g, x - 3, -4, 6, 10, '#9A6334', 2);
      box(g, -110, -40, 30, 40, '#5A5550', 4); g.fillStyle = '#B9C2CC'; rr(g, -112, -64, 34, 26, 8); g.fill(); g.stroke();
    });
  },

  // 🍯 the jalebi sweet house: pink, with orange spirals in the window
  sweets(ctx, p) {
    stamp(ctx, 'sweets', p.cx, p.by, { l: -110, t: -160, w: 220, h: 180 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 100, 10); g.fill();
      box(g, -90, -100, 180, 100, '#FFD1E3', 4);
      g.save(); rr(g, -98, -104, 196, 28, 4); g.clip(); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#fff' : '#FF8FB1'; g.fillRect(-98 + i * 18, -104, 18, 28); } g.restore(); rr(g, -98, -104, 196, 28, 4); g.stroke();
      box(g, -26, -62, 52, 62, '#7A4E2D', [6, 6, 0, 0]);
      box(g, -84, -66, 50, 44, '#FFF4D6', 4); box(g, 34, -66, 50, 44, '#FFF4D6', 4);
      for (const x of [-59, 59]) for (const [dx, dy] of [[-10, -50], [8, -50], [0, -36]]) { g.strokeStyle = '#FF9F1C'; g.lineWidth = 3; g.beginPath(); for (let a = 0; a < 12; a += 0.5) g.lineTo(x + dx + Math.cos(a) * a * 0.6, dy + Math.sin(a) * a * 0.6); g.stroke(); }
      S(g, OUT, 3); box(g, -60, -136, 120, 30, '#FF8FB1', 6); urdu(g, 'مٹھائی', -24, -121, 16); g.fillStyle = OUT; g.font = '700 11px Fredoka, sans-serif'; g.fillText('JALEBI', 30, -120);
    });
  },

  // 🪁 Bilal's kite shop: kites of every colour hanging out front
  kites(ctx, p, t) {
    stamp(ctx, 'kites', p.cx, p.by, { l: -100, t: -150, w: 200, h: 170 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 95, 10); g.fill();
      box(g, -85, -100, 170, 100, '#C9F2EA', 4);
      box(g, -26, -60, 52, 60, '#2B5FAF', [6, 6, 0, 0]);
      box(g, -94, -108, 188, 18, '#7FE3D3', 4);
      sign(g, '🪁 BILAL KITES', 0, -126, 130, '#FFF8EA', 11);
    });
    const cols = ['#E25C5C', '#FFD84D', '#3FAE5A', '#5BC0FF', '#FF8FB1', '#B79CFF'];
    for (let i = 0; i < 6; i++) {
      const x = p.cx - 74 + i * 29 + (i > 2 ? 30 : 0) - (i > 2 ? 0 : 6), y = p.by - 76 + Math.sin(t * 2 + i) * 2;
      if (Math.abs(x - p.cx) < 30) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.5 + i) * 0.08); ctx.fillStyle = cols[i]; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(9, 0); ctx.lineTo(0, 12); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.stroke(); ctx.restore();
    }
  },

  // 🏡 Ayesha's family haveli: big carved wooden door and balcony
  ayesha(ctx, p) {
    stamp(ctx, 'ayesha', p.cx, p.by, { l: -120, t: -210, w: 240, h: 230 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 115, 12); g.fill();
      box(g, -105, -150, 210, 150, '#EBCBA8', 4);
      crenels(g, -105, -150, 210, '#F0D9B5', 9);
      jharokha(g, -50, -84, 56); jharokha(g, 50, -84, 56);
      arch(g, 0, 0, 56, 84, '#7A4E2D'); g.fillStyle = '#FFD84D'; for (let y = -64; y < 0; y += 14) for (const x of [-14, 14]) { ell(g, x, y, 2.5, 2.5); g.fill(); }
      g.fillStyle = '#3FAE5A'; for (const x of [-80, 80]) { box(g, x - 10, -16, 20, 16, '#C2410C', 3); ell(g, x, -24, 14, 12); g.fill(); g.stroke(); }
      // the roof terrace: a washing line and a little water tank
      box(g, 50, -180, 40, 28, '#5BC0FF', 4);
      S(g, OUT, 1.5); g.beginPath(); g.moveTo(-90, -176); g.lineTo(20, -168); g.stroke(); S(g, OUT, 3);
      for (const [x, c] of [[-70, '#FF8FB1'], [-40, '#FFD84D'], [-10, '#5BC0FF']]) { g.fillStyle = c; rr(g, x - 8, -174, 16, 18, 3); g.fill(); g.stroke(); }
    });
  },

  // 🎨 Sana's truck-art workshop, with a painted truck parked outside
  truckart(ctx, p, t) {
    stamp(ctx, 'truckart', p.cx, p.by, { l: -120, t: -150, w: 240, h: 170 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 115, 12); g.fill();
      box(g, -105, -110, 210, 110, '#FFF4D6', 4);
      g.save(); rr(g, -105, -110, 210, 26, 4); g.clip(); for (let i = 0; i < 14; i++) { g.fillStyle = ['#E25C5C', '#FFD84D', '#3FAE5A', '#5BC0FF', '#FF8FB1'][i % 5]; g.fillRect(-105 + i * 15, -110, 15, 26); } g.restore(); rr(g, -105, -110, 210, 26, 4); g.stroke();
      box(g, -40, -78, 80, 78, '#6A6763', 4); g.strokeStyle = 'rgba(255,255,255,.3)'; for (let y = -70; y < 0; y += 10) { g.beginPath(); g.moveTo(-38, y); g.lineTo(38, y); g.stroke(); } S(g, OUT, 3);
      truckPanel(g, -92, -76, 42, 60); truckPanel(g, 50, -76, 42, 60);
      sign(g, '🎨 TRUCK ART', 0, -128, 120, '#FFD84D', 11);
    });
  },

  // 💍 the bangle stall: rows and rows of glass bangles
  bangles(ctx, p, t) {
    stamp(ctx, 'bangles', p.cx, p.by, { l: -100, t: -140, w: 200, h: 160 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 90, 10); g.fill();
      box(g, -85, -60, 170, 60, '#C98B4F', 4);
      for (const x of [-80, 80]) box(g, x - 4, -110, 8, 110, '#9A6334', 2);
      g.fillStyle = '#C9A7FF'; g.beginPath(); g.moveTo(-96, -108); g.lineTo(96, -108); g.lineTo(86, -86); g.lineTo(-86, -86); g.closePath(); g.fill(); g.stroke();
      const cols = ['#E25C5C', '#FFD84D', '#3FAE5A', '#5BC0FF', '#FF8FB1', '#B79CFF', '#FF9F1C'];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { g.strokeStyle = cols[(i + r * 2) % 7]; g.lineWidth = 3; g.beginPath(); g.ellipse(-64 + i * 16, -50 + r * 16, 6, 4, 0, 0, Math.PI * 2); g.stroke(); }
      S(g, OUT, 3); sign(g, '💍 CHOORIAN', 0, -120, 110, '#FFF8EA', 11);
    });
  },

  // 🍢 Food Street: a row of stalls under fairy lights
  food(ctx, p, t) {
    stamp(ctx, 'food', p.cx, p.by, { l: -200, t: -160, w: 400, h: 180 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.16)'; ell(g, 0, 4, 190, 12); g.fill();
      const st = [['#E25C5C', 'KEBAB'], ['#FFD84D', 'CHAAT'], ['#3FAE5A', 'LASSI'], ['#FF8FB1', 'NAAN']];
      st.forEach(([c, n], i) => {
        const x = -150 + i * 100;
        box(g, x - 42, -54, 84, 54, '#F0C89A', 3);
        g.fillStyle = c; g.beginPath(); g.moveTo(x - 48, -92); g.lineTo(x + 48, -92); g.lineTo(x + 42, -70); g.lineTo(x - 42, -70); g.closePath(); g.fill(); g.stroke();
        for (const k of [-46, 42]) box(g, x + k - 2, -92, 5, 92, '#9A6334', 2);
        sign(g, n, x, -108, 64, '#FFF8EA', 10);
      });
      // a tandoor and a kebab grill
      g.fillStyle = '#C47A50'; g.beginPath(); g.ellipse(150, -24, 22, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#5E3A1A'; ell(g, 150, -44, 12, 5); g.fill();
      box(g, -184, -30, 44, 20, '#3B3B3B', 3); g.fillStyle = '#FF6B3D'; g.fillRect(-180, -28, 36, 4);
      sign(g, '🍢 FOOD STREET', 0, -140, 150, '#FFE08A', 13);
    });
  },

  // 💼 the career buildings on the south side of Mall Road
  police(ctx, p, t) {
    stamp(ctx, 'police', p.cx, p.by, { l: -145, t: -220, w: 290, h: 240 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 140, 12); g.fill();
      box(g, -130, -150, 260, 150, '#E9EEF5', 4);
      g.fillStyle = '#2B5FAF'; g.fillRect(-130, -150, 260, 22); g.strokeRect(-130, -150, 260, 22);
      for (let i = 0; i < 4; i++) { if (i === 1 || i === 2) continue; g.fillStyle = '#9ED8FF'; rr(g, -110 + i * 62, -110, 40, 40, 4); g.fill(); g.stroke(); }
      box(g, -34, -70, 68, 70, '#2B5FAF', [10, 10, 0, 0]);
      sign(g, '👮 CITY POLICE · پولیس', 0, -170, 170, '#FFF8EA', 11);
      g.fillStyle = '#7A4E2D'; g.fillRect(118, -190, 4, 60); g.fillStyle = '#3FAE5A'; g.fillRect(122, -190, 30, 18); g.strokeRect(122, -190, 30, 18);
    });
    ctx.fillStyle = Math.sin(t * 6) > 0 ? '#E25C5C' : '#5BC0FF'; ell(ctx, p.cx, p.by - 158, 7, 7); ctx.fill();
  },
  detective(ctx, p) {
    stamp(ctx, 'detective', p.cx, p.by, { l: -115, t: -200, w: 230, h: 220 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 105, 10); g.fill();
      box(g, -100, -130, 200, 130, '#C9A878', 4);
      g.fillStyle = '#6B4A2E'; g.beginPath(); g.moveTo(-110, -128); g.lineTo(0, -170); g.lineTo(110, -128); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#FFE9A8'; rr(g, -80, -100, 44, 40, 4); g.fill(); g.stroke(); rr(g, 36, -100, 44, 40, 4); g.fill(); g.stroke();
      box(g, -26, -64, 52, 64, '#5E3A1A', [8, 8, 0, 0]);
      g.lineWidth = 4; g.beginPath(); g.arc(58, -80, 12, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(66, -72); g.lineTo(78, -60); g.stroke(); S(g, OUT, 3);
      sign(g, '🕵️ DETECTIVE OFFICE', 0, -140, 150, '#FFF8EA', 11);
    });
  },
  studio(ctx, p, t) {
    stamp(ctx, 'studio', p.cx, p.by, { l: -135, t: -210, w: 270, h: 230 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 125, 12); g.fill();
      box(g, -120, -140, 240, 140, '#5B3A7A', 6);
      g.fillStyle = '#FFD84D'; for (let i = 0; i < 9; i++) { ell(g, -105 + i * 26, -132, 5, 5); g.fill(); }
      box(g, -40, -76, 80, 76, '#E25C5C', [12, 12, 0, 0]);
      sign(g, '📺 BANANA TV STUDIO', 0, -156, 160, '#FFD84D', 11);
      g.fillStyle = '#C2477A'; g.fillRect(-60, -6, 120, 8);
    });
    for (const dx of [-90, 90]) { ctx.fillStyle = `rgba(255,240,180,${0.25 + Math.sin(t * 3 + dx) * 0.1})`; ctx.beginPath(); ctx.moveTo(p.cx + dx, p.by - 140); ctx.lineTo(p.cx + dx - 30, p.by - 260); ctx.lineTo(p.cx + dx + 30, p.by - 260); ctx.closePath(); ctx.fill(); }
  },
  townhall(ctx, p) {
    stamp(ctx, 'townhall', p.cx, p.by, { l: -150, t: -260, w: 300, h: 280 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 140, 12); g.fill();
      box(g, -130, -160, 260, 160, '#F6E2C0', 4);
      for (let i = 0; i < 5; i++) arch(g, -100 + i * 50, -14, 30, 80, '#E9C79A');
      g.fillStyle = '#FFF8EA'; for (let i = 0; i < 6; i++) { g.fillRect(-115 + i * 46, -150, 10, 130); g.strokeRect(-115 + i * 46, -150, 10, 130); }
      onion(g, 0, -160, 36, '#FFF8EA', '#FFD84D');
      sign(g, '🏛️ TOWN HALL', 0, -178, 120, '#3FAE5A', 11);
    });
  },
  kitefield(ctx, p) { signpost(ctx, p, '🪁 Kite Field', '#FFE08A'); },
  kabaddi(ctx, p) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ell(ctx, p.cx, p.by + 40, 90, 34); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p.cx, p.by + 6); ctx.lineTo(p.cx, p.by + 74); ctx.stroke(); signpost(ctx, p, '🤼 Kabaddi', '#E6C48E'); },
  kitecup(ctx, p, t) { for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#E25C5C', '#FFD84D', '#3FAE5A', '#5BC0FF', '#FF8A3D'][i]; ctx.fillRect(p.cx - 70 + i * 30, p.by - 96 + Math.sin(t * 2 + i) * 3, 22, 14); } signpost(ctx, p, '🏆 Kite Cup', '#FFD84D'); },
  polo(ctx, p) { ctx.fillStyle = '#FFF8EA'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; for (const dx of [-60, 60]) { rr(ctx, p.cx + dx - 4, p.by - 50, 8, 52, 3); ctx.fill(); ctx.stroke(); } signpost(ctx, p, '🐎 Polo', '#8ED66B'); },
  gilli(ctx, p) { signpost(ctx, p, '🥢 Gilli-danda', '#D9A066'); },
  fortgate(ctx, p, t) {
    S(ctx, OUT, 3); ctx.fillStyle = '#B86B45'; rr(ctx, p.cx - 30, p.by - 64, 60, 66, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5A3A26'; ctx.beginPath(); ctx.moveTo(p.cx - 18, p.by); ctx.lineTo(p.cx - 18, p.by - 34); ctx.quadraticCurveTo(p.cx, p.by - 56, p.cx + 18, p.by - 34); ctx.lineTo(p.cx + 18, p.by); ctx.closePath(); ctx.fill(); ctx.stroke();
    const f = 0.6 + Math.sin(t * 6) * 0.2; ctx.fillStyle = `rgba(255,170,80,${f})`; ell(ctx, p.cx + 26, p.by - 44, 7, 9); ctx.fill(); ctx.stroke();
  },
  secretroof(ctx, p, t) {
    S(ctx, OUT, 3); ctx.strokeStyle = '#8A5A3A'; ctx.lineWidth = 5; for (const dx of [-14, 14]) { ctx.beginPath(); ctx.moveTo(p.cx + dx, p.by); ctx.lineTo(p.cx + dx * 0.7, p.by - 110); ctx.stroke(); }
    ctx.lineWidth = 4; for (let y = 14; y < 110; y += 20) { ctx.beginPath(); ctx.moveTo(p.cx - 13 + y * 0.04, p.by - y); ctx.lineTo(p.cx + 13 - y * 0.04, p.by - y); ctx.stroke(); }
    const by = p.by - 118 + Math.sin(t * 3) * 2; ctx.fillStyle = '#C9C9D6'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, p.cx, by, 10, 7); ctx.fill(); ctx.stroke(); ell(ctx, p.cx + 8, by - 6, 5, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3F7FE0'; ctx.fillRect(p.cx + 2, by - 3, 6, 3);
  },
  canal(ctx, p) { signpost(ctx, p, '⛵ Paper-Boat Races', '#BFE9FF'); },
  tonga(ctx, p, t) {
    signpost(ctx, p, '🐴 Tonga Rides', '#F4E3C3');
    // a little horse cart waiting by the sign
    ctx.save(); ctx.translate(p.cx + 70, p.by); S(ctx, OUT, 3);
    ctx.fillStyle = 'rgba(40,20,0,.16)'; ell(ctx, 0, 2, 60, 8); ctx.fill();
    ctx.fillStyle = '#FFD84D'; rr(ctx, -40, -40, 46, 26, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E25C5C'; rr(ctx, -44, -58, 54, 10, 5); ctx.fill(); ctx.stroke();
    for (const wx of [-24]) { ctx.fillStyle = '#7A4E2D'; ell(ctx, wx, -12, 14, 14); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#A0703F'; const bob = Math.sin(t * 2) * 1.5; rr(ctx, 14, -40 + bob, 40, 20, 9); ctx.fill(); ctx.stroke();
    rr(ctx, 44, -58 + bob, 12, 26, 5); ctx.fill(); ctx.stroke(); ell(ctx, 56, -60 + bob, 10, 7); ctx.fill(); ctx.stroke();
    for (const lx of [20, 46]) { ctx.beginPath(); ctx.moveTo(lx, -22 + bob); ctx.lineTo(lx, 0); ctx.stroke(); }
    ctx.restore();
  },
  // 🌸 the Shalimar gateway: red stone, a big arch, two little domed kiosks
  shalimar(ctx, p) {
    stamp(ctx, 'shalimar', p.cx, p.by, { l: -150, t: -210, w: 300, h: 230 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 140, 12); g.fill();
      box(g, -130, -130, 260, 130, '#C9573E', 4);
      tiles(g, -126, -126, 252, 14);
      arch(g, 0, 0, 80, 110, '#8A3A26'); arch(g, 0, 0, 60, 92, '#FFF1D6');
      for (const x of [-90, 90]) arch(g, x, -20, 34, 60, '#B04A33');
      chhatri(g, -112, -130, 40); chhatri(g, 112, -130, 40);
      sign(g, '🌸 SHALIMAR GARDENS', 0, -150, 180, '#FFF8EA', 11);
    });
  },
  // 🦒 the zoo gate: an arch with a giraffe peeking over
  zoo(ctx, p, t) {
    stamp(ctx, 'zoo', p.cx, p.by, { l: -150, t: -200, w: 300, h: 220 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 140, 12); g.fill();
      box(g, -140, -110, 50, 110, '#C99B5C', 4); box(g, 90, -110, 50, 110, '#C99B5C', 4);
      box(g, -140, -130, 280, 30, '#7FC35A', 8);
      sign(g, '🦒 LAHORE ZOO 🐘', 0, -115, 170, '#FFF8EA', 12);
      g.fillStyle = '#7A4E2D'; for (let x = -86; x < 90; x += 16) { g.fillRect(x, -70, 4, 70); } g.fillRect(-90, -72, 180, 5);
    });
    // the giraffe (moves, so not cached)
    ctx.save(); ctx.translate(p.cx + 110, p.by - 130); S(ctx, OUT, 3); const nod = Math.sin(t * 1.4) * 4;
    ctx.fillStyle = '#F2C14E'; rr(ctx, -8, -70 + nod, 16, 80, 6); ctx.fill(); ctx.stroke();
    ell(ctx, 6, -78 + nod, 20, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#A0662C'; ell(ctx, -2, -40 + nod, 4, 4); ctx.fill(); ell(ctx, 2, -20 + nod, 4, 3); ctx.fill(); ell(ctx, 12, -80 + nod, 2.5, 2.5); ctx.fill();
    ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-4, -88 + nod); ctx.lineTo(-6, -98 + nod); ctx.moveTo(4, -88 + nod); ctx.lineTo(4, -98 + nod); ctx.stroke();
    ctx.restore();
  },
  // 🏟️ the cricket stadium: a big bowl with floodlights
  stadium(ctx, p) {
    stamp(ctx, 'stadium', p.cx, p.by, { l: -240, t: -270, w: 480, h: 290 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 220, 16); g.fill();
      g.fillStyle = '#E9F3FF'; g.beginPath(); g.ellipse(0, -80, 220, 90, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#7FC35A'; g.beginPath(); g.ellipse(0, -96, 160, 56, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#C9A46A'; g.fillRect(-12, -116, 24, 40);
      for (let k = 0; k < 40; k++) { const a = Math.PI * (k / 40); g.fillStyle = ['#FF6B6B', '#FFD84D', '#5BC0FF', '#7FD17A'][k % 4]; ell(g, Math.cos(a) * 196, -80 - Math.sin(a) * 76, 4, 3); g.fill(); }
      box(g, -220, -80, 440, 80, '#DCE7F5', 6);
      for (let i = 0; i < 8; i++) arch(g, -180 + i * 52, 0, 30, 46, '#9FB4CE');
      for (const x of [-210, 210]) { g.fillStyle = '#8A8F98'; g.fillRect(x - 4, -250, 8, 170); g.strokeRect(x - 4, -250, 8, 170); box(g, x - 22, -266, 44, 20, '#FFF8C4', 4); }
      sign(g, '🏟️ CRICKET STADIUM', 0, -10, 170, '#FFD84D', 12);
    });
  },
  // 🛍️ Liberty Market: a busy arcade of shops with bright signs
  liberty(ctx, p) {
    stamp(ctx, 'liberty', p.cx, p.by, { l: -160, t: -170, w: 320, h: 190 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 150, 12); g.fill();
      box(g, -150, -120, 300, 120, '#FFF1D6', 6);
      const cols = ['#FF6B6B', '#5BC0FF', '#FFD84D', '#7FD17A', '#FF8FB1'];
      for (let i = 0; i < 5; i++) { const x = -150 + i * 60; box(g, x + 6, -64, 48, 64, '#FFF8EA', 3); g.fillStyle = cols[i]; g.beginPath(); g.moveTo(x + 2, -64); g.lineTo(x + 58, -64); g.lineTo(x + 54, -84); g.lineTo(x + 6, -84); g.closePath(); g.fill(); g.stroke(); }
      for (let i = 0; i < 5; i++) { g.font = '18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['👗', '👟', '🧸', '📚', '💍'][i], -120 + i * 60, -36); }
      sign(g, '🛍️ LIBERTY MARKET', 0, -130, 170, '#FFB35A', 12);
    });
  },
  // 🚇 an Orange Line station: an orange kiosk with stairs up to the train
  m_anarkali(ctx, p) { station(ctx, p); }, m_minar(ctx, p) { station(ctx, p); }, m_shalimar(ctx, p) { station(ctx, p); }, m_airport(ctx, p) { station(ctx, p); },
  cricket(ctx, p, t) {
    signpost(ctx, p, '🏏 Cricket', '#8ED66B');
    // stumps at the pitch
    for (const x of [3001, 3098]) { ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { ctx.fillRect(x + i * 4 - 1, 1630, 3, 20); ctx.strokeRect(x + i * 4 - 1, 1630, 3, 20); } }
  },
};

function station(ctx, p) {
  stamp(ctx, 'station:' + p.id, p.cx, p.by, { l: -90, t: -150, w: 180, h: 170 }, g => {
    S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 80, 10); g.fill();
    g.fillStyle = '#B9C2CC'; g.fillRect(-80, -120, 160, 14); g.strokeRect(-80, -120, 160, 14);       // the line above
    for (const x of [-60, 60]) { g.fillStyle = '#9AA3AD'; g.fillRect(x - 6, -106, 12, 106); g.strokeRect(x - 6, -106, 12, 106); }
    box(g, -44, -76, 88, 76, '#FF8A3D', 6);
    g.fillStyle = '#FFF8EA'; rr(g, -26, -56, 52, 56, 4); g.fill(); g.stroke();
    for (let i = 0; i < 5; i++) { g.fillStyle = '#D6DCE2'; g.fillRect(-22, -12 - i * 9, 44, 5); }
    g.fillStyle = '#FFFFFF'; ell(g, 0, -92, 13, 13); g.fill(); g.stroke(); g.fillStyle = '#FF8A3D'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', 0, -91);
    sign(g, p.name.replace(' Station', ''), 0, -134, 120, '#FFE0C2', 11);
  });
}
// 🦚 a peacock: walks about, and opens its tail when you stand still nearby
export function drawPeacock(ctx, b, t) {
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.f, 1); S(ctx, OUT, 2.5);
  ctx.fillStyle = 'rgba(40,20,0,.16)'; ell(ctx, 0, 1, 20, 5); ctx.fill();
  const open = b.open || 0;
  if (open > 0.05) {
    ctx.save(); ctx.translate(-6, -20);
    for (let i = -6; i <= 6; i++) {
      const a = -Math.PI / 2 + i * 0.22 * open, L = 34 + open * 30;
      ctx.save(); ctx.rotate(a + Math.PI / 2 - Math.PI / 2);
      ctx.fillStyle = '#2E9E6B'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.5, L * 0.55, 7, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2B5FAF'; ell(ctx, Math.cos(a) * L * 0.92, Math.sin(a) * L * 0.92, 5, 5); ctx.fill(); ctx.fillStyle = '#FFD84D'; ell(ctx, Math.cos(a) * L * 0.92, Math.sin(a) * L * 0.92, 2, 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else { ctx.fillStyle = '#2E9E6B'; ctx.beginPath(); ctx.moveTo(-6, -14); ctx.quadraticCurveTo(-34, -10, -40, -2); ctx.quadraticCurveTo(-20, -4, -2, -8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  const step = Math.sin(t * 8 + b.x) * (b.walk ? 3 : 0);
  ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(-4 + step, 0); ctx.moveTo(4, -6); ctx.lineTo(6 - step, 0); ctx.stroke();
  ctx.fillStyle = '#2B5FAF'; ell(ctx, 0, -14, 12, 9); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -18); ctx.quadraticCurveTo(12, -28, 10, -34); ctx.lineWidth = 6; ctx.strokeStyle = '#2B5FAF'; ctx.stroke(); S(ctx, OUT, 2.5);
  ell(ctx, 11, -36, 5, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(15, -36); ctx.lineTo(20, -35); ctx.lineTo(15, -33); ctx.fill();
  ctx.fillStyle = OUT; ell(ctx, 12, -37, 1.2, 1.2); ctx.fill();
  ctx.strokeStyle = '#2B5FAF'; ctx.lineWidth = 1.5; for (const dx of [-3, 0, 3]) { ctx.beginPath(); ctx.moveTo(10 + dx * 0.5, -41); ctx.lineTo(10 + dx, -47); ctx.stroke(); }
  ctx.restore();
}
// ⛲ a little fountain jet in the Shalimar channel
export function drawJet(ctx, x, y, t, k) {
  const hgt = 26 + Math.sin(t * 3 + k) * 5;
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - hgt); ctx.stroke();
  ctx.fillStyle = 'rgba(220,240,255,.8)'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5, r = ((t * 1.6 + i * 0.2 + k) % 1); ell(ctx, x + Math.cos(a) * 12 * r, y - hgt + 4 + r * r * hgt * 0.9, 2.2, 2.2); ctx.fill(); }
}
export function signpost(ctx, p, txt, col) {
  ctx.save(); ctx.translate(p.cx, p.by); S(ctx, OUT, 5);
  ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-40, -70); ctx.stroke(); S(ctx, OUT, 3);
  sign(ctx, txt, -40, -78, 112, col, 12);
  ctx.restore();
}

function jharokha(g, x, y, w) {   // a carved wooden bay window that sticks out
  S(g, OUT, 3);
  box(g, x - w / 2, y - 4, w, 10, '#7A4E2D', 3);
  box(g, x - w / 2 + 4, y - w * 0.8, w - 8, w * 0.8 - 4, '#9A6334', 4);
  g.fillStyle = '#5E3A1A'; for (let i = 0; i < 3; i++) { rr(g, x - w / 2 + 9 + i * (w - 18) / 3, y - w * 0.7, (w - 26) / 3, w * 0.55, [6, 6, 0, 0]); g.fill(); }
  g.fillStyle = '#9A6334'; g.beginPath(); g.ellipse(x, y - w * 0.8, w * 0.55, w * 0.25, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
  for (let i = 0; i < 4; i++) { g.fillStyle = '#5E3A1A'; ell(g, x - w / 2 + 8 + i * (w - 16) / 3, y + 10, 3, 4); g.fill(); }
}

function truckPanel(g, x, y, w, h) {   // a little truck-art painting: a flower, a peacock eye and a border
  box(g, x, y, w, h, '#FFD84D', 4);
  g.fillStyle = '#E25C5C'; rr(g, x + 4, y + 4, w - 8, h - 8, 3); g.fill();
  g.fillStyle = '#3FAE5A'; ell(g, x + w / 2, y + h / 2, w * 0.3, h * 0.24); g.fill();
  g.fillStyle = '#5BC0FF'; ell(g, x + w / 2, y + h / 2, w * 0.18, h * 0.14); g.fill();
  g.fillStyle = '#fff'; ell(g, x + w / 2, y + h / 2, w * 0.07, w * 0.07); g.fill();
  for (let i = 0; i < 4; i++) { g.fillStyle = ['#fff', '#FFD84D', '#FF8FB1', '#7FE3D3'][i]; ell(g, x + 8 + i * (w - 16) / 3, y + h - 8, 3, 3); g.fill(); }
  S(g, OUT, 3);
}

// ---------- houses, stalls, walls and gates ----------
export function drawHouse(ctx, h, t, lit) {
  const up = h.kind === 'tower' ? 240 : 70;
  stamp(ctx, (lit ? 'L' : 'D') + h.id + h.cx, h.cx, h.by, { l: -h.w / 2 - (h.kind === 'villa' ? 60 : 14), t: -h.h - up, w: h.w + (h.kind === 'villa' ? 120 : 28), h: h.h + up + 10 }, g => {
    S(g, OUT, 3);
    g.fillStyle = 'rgba(40,20,0,.16)'; ell(g, 0, 3, h.w * 0.55, 9); g.fill();
    if (h.kind === 'bungalow') return bungalow(g, h, lit);
    if (h.kind === 'villa' || h.kind === 'tower') return drawPoshHouse(g, h, lit);
    // a haveli: tall plaster walls, a parapet, coloured window frames, a wooden balcony
    box(g, -h.w / 2, -h.h, h.w, h.h, h.wall, 3);
    g.fillStyle = shade(h.wall, -0.12); g.fillRect(-h.w / 2 + 2, -h.h + 2, h.w - 4, 8);
    crenels(g, -h.w / 2, -h.h, h.w, shade(h.wall, 0.08), Math.max(3, Math.round(h.w / 26)));
    const wc = lit ? '#FFE680' : '#2E5470';
    const floors = h.floors || 2, fh = (h.h - 40) / floors;
    for (let f = 0; f < floors; f++) {
      const y = -46 - f * fh;
      if (f === floors - 1 && h.balcony) { jharokha(g, h.w * 0.18, y - 4, Math.min(48, h.w * 0.4)); }
      else for (const s of h.win > 1 ? [-1, 1] : [1]) { const x = s * h.w * 0.27; g.fillStyle = h.trim; rr(g, x - 13, y - 32, 26, 30, [13, 13, 2, 2]); g.fill(); g.stroke(); g.fillStyle = wc; rr(g, x - 8, y - 27, 16, 22, [8, 8, 1, 1]); g.fill(); }
    }
    arch(g, -h.w * 0.12, 0, 26, 40, '#7A4E2D');
    g.fillStyle = h.trim; g.fillRect(-h.w / 2 + 3, -h.h + 30, h.w - 6, 4);
    // rooftop bits: a water tank or a washing line
    if (h.win === 2) box(g, -h.w / 2 + 10, -h.h - 22, 24, 18, '#5BC0FF', 3);
    if (h.win === 3) { S(g, OUT, 1.5); g.beginPath(); g.moveTo(-h.w / 2 + 6, -h.h - 22); g.lineTo(h.w / 2 - 20, -h.h - 18); g.stroke(); S(g, OUT, 2); for (let i = 0; i < 3; i++) { g.fillStyle = ['#FF8FB1', '#FFD84D', '#7FE3D3'][i]; rr(g, -h.w / 2 + 16 + i * 22, -h.h - 21, 12, 14, 2); g.fill(); g.stroke(); } S(g, OUT, 3); }
  });
}
function bungalow(g, h, lit) {
  box(g, -h.w / 2, -h.h, h.w, h.h, h.wall, 4);
  g.fillStyle = '#C0583E'; g.beginPath(); g.moveTo(-h.w / 2 - 10, -h.h + 4); g.lineTo(-h.w / 2 + 16, -h.h - 34); g.lineTo(h.w / 2 - 16, -h.h - 34); g.lineTo(h.w / 2 + 10, -h.h + 4); g.closePath(); g.fill(); g.stroke();
  box(g, -12, -38, 24, 38, '#7A4E2D', [12, 12, 0, 0]);
  const wc = lit ? '#FFE680' : '#BFE9FF';
  for (const s of [-1, 1]) { g.fillStyle = wc; rr(g, s * h.w * 0.3 - 13, -h.h + 22, 26, 24, 3); g.fill(); g.stroke(); }
  g.fillStyle = '#E25C5C'; for (const s of [-1, 1]) { rr(g, s * h.w * 0.3 - 15, -h.h + 48, 30, 6, 2); g.fill(); }
  // a boundary wall with a little gate
  S(g, '#fff', 4); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * (h.w / 2 + 4), 0); g.lineTo(s * 26, 0); g.stroke(); } S(g, OUT, 3);
}

export function drawStall(ctx, s, t) {
  stamp(ctx, 'st' + s.cx + ':' + s.by, s.cx, s.by, { l: -s.w / 2 - 12, t: -s.h - 50, w: s.w + 24, h: s.h + 60 }, g => {
    S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.16)'; ell(g, 0, 3, s.w * 0.5, 7); g.fill();
    box(g, -s.w / 2, -s.h * 0.55, s.w, s.h * 0.55, '#C98B4F', 3);
    for (const x of [-s.w / 2 + 3, s.w / 2 - 3]) box(g, x - 3, -s.h - 26, 6, s.h + 26, '#9A6334', 2);
    g.save(); g.beginPath(); g.moveTo(-s.w / 2 - 8, -s.h - 28); g.lineTo(s.w / 2 + 8, -s.h - 28); g.lineTo(s.w / 2, -s.h - 6); g.lineTo(-s.w / 2, -s.h - 6); g.closePath(); g.clip();
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#fff' : s.awning; g.fillRect(-s.w / 2 - 8 + i * 14, -s.h - 28, 14, 24); } g.restore();
    g.beginPath(); g.moveTo(-s.w / 2 - 8, -s.h - 28); g.lineTo(s.w / 2 + 8, -s.h - 28); g.lineTo(s.w / 2, -s.h - 6); g.lineTo(-s.w / 2, -s.h - 6); g.closePath(); g.stroke();
    goods(g, s.goods, s.w, -s.h * 0.55);
  });
}
function goods(g, kind, w, y) {
  const n = Math.floor(w / 18), x0 = -w / 2 + 10;
  const C = ['#E25C5C', '#FFD84D', '#3FAE5A', '#5BC0FF', '#FF8FB1', '#B79CFF', '#FF9F1C'];
  S(g, OUT, 2);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 18, c = C[i % 7];
    switch (kind) {
      case 'cloth': g.fillStyle = c; rr(g, x - 7, y - 16, 14, 16, 3); g.fill(); g.stroke(); break;
      case 'bangles': g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y - 7, 6, 4, 0, 0, Math.PI * 2); g.stroke(); S(g, OUT, 2); break;
      case 'shoes': g.fillStyle = i % 2 ? '#FFD84D' : '#7A4E2D'; g.beginPath(); g.ellipse(x, y - 4, 8, 4, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); break;
      case 'fruit': g.fillStyle = ['#FF9F1C', '#E25C5C', '#FFD84D', '#3FAE5A'][i % 4]; ell(g, x - 3, y - 5, 5, 5); g.fill(); g.stroke(); ell(g, x + 3, y - 5, 5, 5); g.fill(); g.stroke(); ell(g, x, y - 12, 5, 5); g.fill(); g.stroke(); break;
      case 'spices': g.fillStyle = ['#E25C5C', '#FF9F1C', '#FFD84D', '#7A4E2D'][i % 4]; g.beginPath(); g.moveTo(x - 7, y); g.quadraticCurveTo(x, y - 18, x + 7, y); g.closePath(); g.fill(); g.stroke(); break;
      case 'toys': g.fillStyle = c; if (i % 2) { ell(g, x, y - 7, 6, 6); g.fill(); g.stroke(); } else { rr(g, x - 6, y - 12, 12, 12, 2); g.fill(); g.stroke(); } break;
      case 'lamps': g.fillStyle = c; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x - 4, y - 12); g.lineTo(x + 4, y - 12); g.lineTo(x + 6, y); g.closePath(); g.fill(); g.stroke(); break;
      case 'books': g.fillStyle = c; rr(g, x - 6, y - 14, 5, 14, 1); g.fill(); g.stroke(); rr(g, x, y - 12, 5, 12, 1); g.fill(); g.stroke(); break;
    }
  }
  S(g, OUT, 3);
}

// the old city wall: drawn in short pieces so people walk in front of and behind it properly
export function wallPieces(town) {
  const out = [];
  for (const b of town.walls) {
    if (b.w >= b.h) out.push({ x: b.x, y: b.y + b.h, w: b.w, horiz: true });
    else for (let y = b.y; y < b.y + b.h; y += 64) out.push({ x: b.x, y: Math.min(b.y + b.h, y + 64), w: b.w, h: Math.min(64, b.y + b.h - y), horiz: false });
  }
  return out;
}
export function drawWallPiece(ctx, w) {
  S(ctx, OUT, 3);
  if (w.horiz) {
    ctx.fillStyle = 'rgba(40,20,0,.14)'; ctx.fillRect(w.x, w.y, w.w, 8);
    box(ctx, w.x, w.y - 54, w.w, 54, '#B8694A', 2);
    ctx.strokeStyle = 'rgba(90,40,20,.22)'; ctx.lineWidth = 1.5; for (let y = w.y - 44; y < w.y; y += 11) { ctx.beginPath(); ctx.moveTo(w.x + 2, y); ctx.lineTo(w.x + w.w - 2, y); ctx.stroke(); }
    S(ctx, OUT, 3); crenels(ctx, w.x, w.y - 54, w.w, '#C97A58');
  } else {
    box(ctx, w.x, w.y - w.h - 54, w.w, w.h + 54, '#B8694A', 2);
    ctx.fillStyle = '#C97A58'; ctx.fillRect(w.x + 3, w.y - w.h - 52, w.w - 6, w.h);
    ctx.strokeStyle = 'rgba(90,40,20,.22)'; ctx.lineWidth = 1.5; for (let y = w.y - 44; y < w.y; y += 11) { ctx.beginPath(); ctx.moveTo(w.x + 2, y); ctx.lineTo(w.x + w.w - 2, y); ctx.stroke(); }
    S(ctx, OUT, 3);
  }
}
// a city gate: two towers and an arch over the way through (the name is on a sign)
export function gatePieces(town) {
  const out = [];
  for (const g of town.gates) {
    if (g.horiz) out.push({ g, y: g.y + 18, part: 'arch' });
    else { out.push({ g, y: g.y - g.w / 2 + 4, part: 'towerN' }); out.push({ g, y: g.y + g.w / 2 + 40, part: 'towerS' }); }
  }
  return out;
}
export function drawGatePiece(ctx, pc, t) {
  const g = pc.g; S(ctx, OUT, 3);
  if (pc.part === 'arch') {
    const x = g.x, y = g.y + 18, w = g.w + 40;
    stamp(ctx, 'gate' + g.id, x, y, { l: -w / 2 - 30, t: -170, w: w + 60, h: 180 }, c => {
      S(c, OUT, 3);
      for (const s of [-1, 1]) { box(c, s * (w / 2) - 22, -120, 44, 120, '#C47A50', 3); chhatri(c, s * (w / 2), -120, 36, '#F4EDE0'); tiles(c, s * (w / 2) - 20, -96, 40, 12); }
      c.fillStyle = '#C47A50'; c.beginPath(); c.moveTo(-w / 2 + 20, -60); c.lineTo(-w / 2 + 20, -120); c.lineTo(w / 2 - 20, -120); c.lineTo(w / 2 - 20, -60); c.quadraticCurveTo(w / 2 - 20, -104, 0, -108); c.quadraticCurveTo(-w / 2 + 20, -104, -w / 2 + 20, -60); c.closePath(); c.fill(); c.stroke();
      crenels(c, -w / 2 + 20, -120, w - 40, '#D08C62', 6);
      sign(c, `🧱 ${g.name}`, 0, -138, 120, '#FFF8EA', 11);
    });
  } else {
    const x = g.x, y = pc.part === 'towerN' ? g.y - g.w / 2 : g.y + g.w / 2 + 36;
    box(ctx, x - 30, y - 140, 60, 140, '#C47A50', 3); tiles(ctx, x - 28, y - 110, 56, 12); crenels(ctx, x - 30, y - 140, 60, '#D08C62', 3);
    chhatri(ctx, x, y - 140, 44, '#F4EDE0');
    if (pc.part === 'towerS') { ctx.save(); ctx.translate(0, 0); sign(ctx, `🧱 ${g.name}`, x, y - 196, 112, '#FFF8EA', 11); ctx.restore(); }
  }
}

// ---------- trees, lamps, traffic ----------
export function drawTree(ctx, tr, t) {
  const { x, y, size: s } = tr;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); S(ctx, OUT, 3);
  ctx.fillStyle = 'rgba(40,20,0,.16)'; ell(ctx, 4, 0, 30, 8); ctx.fill();
  const sway = Math.sin(t * 1.1 + x * 0.01) * 0.035;
  if (tr.kind === 'palm') palm(ctx, 0, 0, t + x);
  else if (tr.kind === 'cypress') {                 // the tall, thin Mughal-garden cypress
    ctx.fillStyle = '#7A4E2D'; rr(ctx, -4, -16, 8, 16, 2); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.rotate(sway * 0.6);
    ctx.fillStyle = '#2F7A3F'; ctx.beginPath(); ctx.moveTo(0, -112); ctx.quadraticCurveTo(20, -60, 14, -14); ctx.quadraticCurveTo(0, -8, -14, -14); ctx.quadraticCurveTo(-20, -60, 0, -112); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3F9150'; ctx.beginPath(); ctx.moveTo(-2, -100); ctx.quadraticCurveTo(-12, -60, -8, -22); ctx.lineTo(-2, -22); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#7A4E2D'; rr(ctx, -6, -34, 12, 34, 3); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.rotate(sway);
    const c = tr.kind === 'neem' ? ['#3F8F45', '#4FA352', '#64B865'] : ['#4FAE4F', '#5DBB63', '#7FD17A'];
    ell(ctx, -14, -50, 22, 18); ctx.fillStyle = c[0]; ctx.fill(); ctx.stroke();
    ell(ctx, 14, -52, 22, 18); ctx.fill(); ctx.stroke();
    ell(ctx, 0, -66, 26, 22); ctx.fillStyle = c[1]; ctx.fill(); ctx.stroke();
    ctx.fillStyle = c[2]; ell(ctx, -6, -72, 10, 7); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawLamp(ctx, l, t, night) {
  ctx.save(); ctx.translate(l.x, l.y); S(ctx, OUT, 3);
  ctx.fillStyle = '#2E2A33'; rr(ctx, -3, -62, 6, 62, 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -60); ctx.quadraticCurveTo(10, -72, 18, -66); ctx.strokeStyle = '#2E2A33'; ctx.stroke(); S(ctx, OUT, 2.5);
  ctx.fillStyle = night ? '#FFE680' : '#F4F4F4'; ctx.beginPath(); ctx.moveTo(12, -66); ctx.lineTo(24, -66); ctx.lineTo(22, -54); ctx.lineTo(14, -54); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// 🛺 rickshaws, qingqis, truck-art buses and cars (side view, facing the way they go)
export function drawCar(ctx, c, t) {
  ctx.save(); ctx.translate(c.x, c.y);
  const f = Math.cos(c.dir ?? 0) >= -0.01 ? 1 : -1;
  ctx.scale(f, 1); S(ctx, OUT, 3);
  const bob = c.stop ? 0 : Math.sin(t * 24 + (c.x || 0)) * 0.9;
  ctx.fillStyle = 'rgba(40,20,0,.2)'; ell(ctx, 0, 2, c.kind === 'bus' ? 70 : 38, 8); ctx.fill();
  switch (c.kind) {
    case 'rickshaw': rickshaw(ctx, c.color, bob, t, c.stop); break;
    case 'qingqi':
      ctx.fillStyle = c.color; rr(ctx, -40, -34 + bob, 58, 26, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2E2A33'; rr(ctx, -44, -60 + bob, 64, 10, 4); ctx.fill(); ctx.stroke();
      for (const x of [-38, 14]) { ctx.beginPath(); ctx.moveTo(x, -50 + bob); ctx.lineTo(x, -34 + bob); ctx.stroke(); }
      ctx.fillStyle = '#E25C5C'; rr(ctx, 18, -30 + bob, 22, 10, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(34, -30 + bob); ctx.lineTo(40, -48 + bob); ctx.stroke();
      for (const wx of [-30, 0, 34]) wheel(ctx, wx, -7, 8, t, c.stop);
      break;
    case 'bus':
      ctx.fillStyle = c.color; rr(ctx, -72, -62 + bob, 144, 54, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD84D'; ctx.fillRect(-70, -26 + bob, 140, 8);
      ctx.fillStyle = '#3FAE5A'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-66 + i * 16, -18 + bob); ctx.lineTo(-60 + i * 16, -10 + bob); ctx.lineTo(-54 + i * 16, -18 + bob); ctx.fill(); }
      ctx.fillStyle = '#BFE9FF'; for (let i = 0; i < 6; i++) { rr(ctx, -64 + i * 20, -54 + bob, 16, 18, 3); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#BFE9FF'; rr(ctx, 56, -54 + bob, 14, 26, 3); ctx.fill(); ctx.stroke();
      // tassels and a little peacock eye on the back
      for (let i = 0; i < 7; i++) { ctx.strokeStyle = ['#E25C5C', '#FFD84D', '#5BC0FF'][i % 3]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-68 + i * 22, -8 + bob); ctx.lineTo(-68 + i * 22 + Math.sin(t * 8 + i) * 2, -1 + bob); ctx.stroke(); }
      S(ctx, OUT, 3); ctx.fillStyle = '#5BC0FF'; ell(ctx, -60, -40 + bob, 6, 8); ctx.fill(); ctx.stroke();
      for (const wx of [-46, 46]) wheel(ctx, wx, -7, 11, t, c.stop);
      break;
    default:
      ctx.fillStyle = c.color; rr(ctx, -38, -30 + bob, 76, 24, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shade(c.color, -0.1); rr(ctx, -22, -48 + bob, 42, 22, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#BFE9FF'; rr(ctx, 2, -44 + bob, 14, 14, 4); ctx.fill(); ctx.stroke(); rr(ctx, -18, -44 + bob, 16, 14, 4); ctx.fill(); ctx.stroke();
      for (const wx of [-22, 22]) wheel(ctx, wx, -6, 10, t, c.stop);
  }
  if (c.stop > 20 && c.kind !== 'bus') { ctx.scale(f, 1); ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('📯', 0, -70); }
  ctx.restore();
}
function wheel(ctx, x, y, r, t, stop) {
  ell(ctx, x, y, r, r); ctx.fillStyle = '#2B3A55'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#C9D3E0'; ell(ctx, x, y, r * 0.4, r * 0.4); ctx.fill();
  if (!stop) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; const a = t * 14; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); ctx.lineTo(x - Math.cos(a) * r * 0.8, y - Math.sin(a) * r * 0.8); ctx.stroke(); S(ctx, OUT, 3); }
}
// an auto-rickshaw: the classic green-and-yellow three-wheeler with a black canopy and stripes
export function rickshaw(ctx, color, bob, t, stop, rider) {
  S(ctx, OUT, 3);
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-36, -10 + bob); ctx.lineTo(-36, -36 + bob); ctx.quadraticCurveTo(-30, -42 + bob, -20, -42 + bob); ctx.lineTo(18, -42 + bob); ctx.quadraticCurveTo(36, -40 + bob, 40, -18 + bob); ctx.lineTo(40, -10 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2E2A33'; ctx.beginPath(); ctx.moveTo(-40, -40 + bob); ctx.quadraticCurveTo(-38, -68 + bob, -10, -68 + bob); ctx.lineTo(22, -68 + bob); ctx.quadraticCurveTo(34, -66 + bob, 36, -42 + bob); ctx.lineTo(-40, -40 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#BFE9FF'; rr(ctx, 22, -64 + bob, 12, 20, 3); ctx.fill(); ctx.stroke();
  // truck-art stripes and little flowers
  ctx.fillStyle = '#FFD84D'; ctx.fillRect(-35, -24 + bob, 74, 5); ctx.fillStyle = '#E25C5C'; ctx.fillRect(-35, -19 + bob, 74, 3);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#fff', '#FF8FB1', '#5BC0FF', '#FFD84D'][i]; ell(ctx, -26 + i * 16, -31 + bob, 3, 3); ctx.fill(); }
  ctx.fillStyle = '#FFE680'; ell(ctx, 38, -28 + bob, 4, 4); ctx.fill();
  wheel(ctx, -24, -7, 9, t, stop); wheel(ctx, 28, -7, 9, t, stop);
}

// ---------- a quiet hint over the mosque area, kites in the park sky, pigeons ----------
export function drawSkyKites(ctx, t, vx0, vy0, w, h) {
  const K2 = [[3200, 1000], [3450, 1150], [3650, 980], [3020, 1250], [3560, 1420], [3350, 860]];
  K2.forEach(([kx, ky], i) => {
    const x = kx + Math.sin(t * 0.5 + i) * 40, y = ky - 140 + Math.cos(t * 0.7 + i * 2) * 26;
    if (x < vx0 - 80 || x > vx0 + w + 80 || y < vy0 - 120 || y > vy0 + h + 80) return;
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + 14); ctx.quadraticCurveTo(x + 40, y + 120, x + 20, y + 260); ctx.stroke();
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + i) * 0.2);
    ctx.fillStyle = ['#E25C5C', '#FFD84D', '#3FAE5A', '#5BC0FF', '#FF8FB1', '#B79CFF'][i]; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(12, 0); ctx.lineTo(0, 16); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 16); for (let k = 1; k < 6; k++) ctx.lineTo(Math.sin(t * 5 + k + i) * 4, 16 + k * 6); ctx.stroke();
    ctx.restore();
  });
}

export function drawPigeon(ctx, b, t) {
  ctx.save(); ctx.translate(b.x, b.y - b.z); ctx.scale(b.f, 1); S(ctx, OUT, 1.5);
  if (b.z <= 0) { ctx.fillStyle = 'rgba(40,20,0,.15)'; ell(ctx, 0, b.z + 2, 7, 2.5); ctx.fill(); }
  const flap = b.z > 0 ? Math.sin(t * 30 + b.p) * 6 : 0, peck = b.z <= 0 && Math.sin(t * 3 + b.p) > 0.7 ? 3 : 0;
  ctx.fillStyle = '#9AA3AE'; ell(ctx, 0, -6, 8, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7B8591'; ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(-10, -12 - flap); ctx.lineTo(-6, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6E8A8C'; ell(ctx, 7, -10 + peck, 3.5, 3.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FF9F1C'; ctx.fillRect(10, -10 + peck, 3, 1.5);
  ctx.restore();
}

export { star };

// 🐐 Badal-style goat, drawn in code (emoji fonts differ between devices)
export function drawGoat(ctx, g, t) {
  const bob = g.walk ? Math.abs(Math.sin(t * 10)) * 3 : 0, leg = g.walk ? Math.sin(t * 12) * 4 : 0;
  ctx.fillStyle = 'rgba(40,20,0,.15)'; ell(ctx, g.x, g.y + 1, 26, 6); ctx.fill();
  ctx.save(); ctx.translate(g.x, g.y - bob); ctx.scale(g.f > 0 ? 1.3 : -1.3, 1.3);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  // legs
  ctx.fillStyle = '#d9cfc2';
  for (const [lx, s] of [[-12, 1], [-6, -1], [7, 1], [12, -1]]) { rr(ctx, lx - 2 + leg * s * 0.5, -12, 4, 12, 2); ctx.fill(); ctx.stroke(); }
  // body
  ctx.fillStyle = '#f4efe6'; ell(ctx, 0, -18, 17, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b8a48c'; ell(ctx, -5, -20, 6, 4); ctx.fill();
  // tail
  ctx.fillStyle = '#f4efe6'; ctx.beginPath(); ctx.moveTo(-16, -22); ctx.lineTo(-22, -28); ctx.lineTo(-17, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  // neck + head
  ctx.beginPath(); ctx.moveTo(10, -22); ctx.lineTo(17, -34); ctx.lineTo(22, -30); ctx.lineTo(15, -17); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f4efe6'; ell(ctx, 22, -34, 7, 6); ctx.fill(); ctx.stroke();
  // horns, ear, beard, eye
  ctx.strokeStyle = '#8a7258'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(19, -39); ctx.quadraticCurveTo(14, -47, 11, -43); ctx.stroke();
  ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  ctx.fillStyle = '#d9cfc2'; ctx.beginPath(); ctx.ellipse(16, -35, 6, 2.5, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8e0d4'; ctx.beginPath(); ctx.moveTo(23, -29); ctx.lineTo(25, -22); ctx.lineTo(27, -29); ctx.closePath(); ctx.fill();
  ctx.fillStyle = OUT; ell(ctx, 24, -35, 1.4, 1.6); ctx.fill();
  ctx.fillStyle = '#f2a0a0'; ell(ctx, 28, -32, 1.5, 1.2); ctx.fill();
  ctx.restore();
}
