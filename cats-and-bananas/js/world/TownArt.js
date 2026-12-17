// 🎨 Drawing the walkable town. Only drawing here: it reads the sim and the generated town,
// never changes them. The ground is painted once per 512 px chunk into a small cache
// (only the chunks near the camera are kept), everything that stands up is drawn y-sorted.
import { OUTLINE as OUT, ell, rr, shade, banana, star } from '../core/Renderer.js';
import { building, palm } from '../hub/HubScene.js';
import { gameById } from '../hub/GameRegistry.js';
import { ringPoint } from './gen/Town.js';

// ---------- ground chunks ----------
export class GroundCache {
  constructor(town, k = 1, paint = paintGround) { this.town = town; this.painter = paint; this.k = Math.min(1.5, Math.max(1, k)); this.map = new Map(); this.max = 14; }
  get(ci) {
    let c = this.map.get(ci);
    if (c) { this.map.delete(ci); this.map.set(ci, c); return c; }   // most recently used goes last
    c = this.paint(ci);
    this.map.set(ci, c);
    while (this.map.size > this.max) this.map.delete(this.map.keys().next().value);
    return c;
  }
  paint(ci) {
    const { town } = this, T = town.T, S = T.chunk, k = this.k;
    const cx = ci % town.ccols, cy = Math.floor(ci / town.ccols);
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(S * k, S * k) : Object.assign(document.createElement('canvas'), { width: S * k, height: S * k });
    const ctx = cv.getContext('2d');
    ctx.scale(k, k); ctx.translate(-cx * S, -cy * S);
    this.painter(ctx, town, cx * S, cy * S, S);
    return cv;
  }
}

function landPath(ctx, T, pad) {
  const L = T.land; ctx.beginPath();
  for (let i = 0; i <= 160; i++) {
    const a = i / 160 * Math.PI * 2, wob = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 7 + 2);
    const x = L.cx + Math.cos(a) * (L.rx * wob - pad), y = L.cy + Math.sin(a) * (L.ry * wob - pad);
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
}

function paintGround(ctx, town, x0, y0, S) {
  const T = town.T;
  // sea
  ctx.fillStyle = '#4FB6EC'; ctx.fillRect(x0, y0, S, S);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
  for (let y = y0 - (y0 % 64); y < y0 + S; y += 64) for (let x = x0 - (x0 % 96); x < x0 + S; x += 96) {
    const ox = ((y / 64) % 2) * 48; ctx.beginPath(); ctx.moveTo(x + ox, y); ctx.quadraticCurveTo(x + ox + 10, y - 5, x + ox + 20, y); ctx.stroke();
  }
  // shallow water, beach, grass
  ctx.fillStyle = '#7FD3F5'; landPath(ctx, T, -46); ctx.fill();
  ctx.fillStyle = '#F7DE9A'; landPath(ctx, T, 0); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#8ED66B'; landPath(ctx, T, 70); ctx.fill();
  // grass texture (seeded by position so every chunk matches its neighbours)
  ctx.fillStyle = '#7CC95A';
  for (let y = y0; y < y0 + S; y += 26) for (let x = x0; x < x0 + S; x += 26) {
    const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, r = h - Math.floor(h);
    if (r < 0.28) { ctx.beginPath(); ctx.moveTo(x + r * 20, y + 6); ctx.lineTo(x + r * 20 + 3, y); ctx.lineTo(x + r * 20 + 6, y + 6); ctx.fill(); }
  }
  // the ferry pier
  const fe = town.placeById.ferry;
  if (fe) { ctx.fillStyle = '#C98B4F'; rr(ctx, fe.cx - 52, fe.by - 70, 104, 160, 6); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = 'rgba(74,59,42,.4)'; ctx.lineWidth = 2; for (let y = fe.by - 60; y < fe.by + 90; y += 14) { ctx.beginPath(); ctx.moveTo(fe.cx - 52, y); ctx.lineTo(fe.cx + 52, y); ctx.stroke(); } }
  // the bridge to Sunny Isle (off the east coast)
  const br = town.placeById.bridge;
  if (br) { ctx.fillStyle = '#C98B4F'; rr(ctx, br.cx - 10, br.by - 44, 400, 70, 6); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = 'rgba(74,59,42,.45)'; ctx.lineWidth = 2; for (let x = br.cx; x < br.cx + 390; x += 14) { ctx.beginPath(); ctx.moveTo(x, br.by - 44); ctx.lineTo(x, br.by + 26); ctx.stroke(); } }
  // footpaths from the plaza to every door
  const P = T.plaza;
  ctx.strokeStyle = '#EED7A0'; ctx.lineCap = 'round'; ctx.lineWidth = 46;
  for (const p of town.places) { ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.quadraticCurveTo((P.x + p.door.x) / 2, p.door.y + 40, p.door.x, p.door.y + 6); ctx.stroke(); }
  ctx.lineWidth = 22;
  for (const h of town.houses) { ctx.beginPath(); ctx.moveTo(h.door.x, h.door.y - 6); ctx.lineTo(h.door.x, h.door.y + 34); ctx.stroke(); }
  ctx.lineCap = 'butt';
  // ring road with a dashed middle line
  const R = T.ring;
  ctx.strokeStyle = '#6E7A8A'; ctx.lineWidth = R.width; ctx.beginPath(); ctx.ellipse(R.cx, R.cy, R.rx, R.ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  for (const off of [-R.width / 2, R.width / 2]) { ctx.beginPath(); ctx.ellipse(R.cx, R.cy, R.rx + off, R.ry + off, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.strokeStyle = '#FFE680'; ctx.lineWidth = 4; ctx.setLineDash([26, 22]); ctx.beginPath(); ctx.ellipse(R.cx, R.cy, R.rx, R.ry, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  // zebra crossings where footpaths cross the road
  ctx.fillStyle = '#fff';
  for (const p of town.places) {
    const a = Math.atan2((p.door.y - R.cy) / R.ry, (p.door.x - R.cx) / R.rx);
    const inside = Math.hypot((p.door.x - R.cx) / R.rx, (p.door.y - R.cy) / R.ry) < 1;
    if (inside) continue;
    const c = ringPoint(T, a), nx = Math.cos(a), ny = Math.sin(a);
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(ny, nx));
    for (let i = -3; i <= 3; i++) ctx.fillRect(-R.width / 2 + 6, i * 10 - 3, R.width - 12, 5);
    ctx.restore();
  }
  // plaza paving
  ctx.fillStyle = '#F2E2C0'; ell(ctx, P.x, P.y, P.r, P.r * 0.8); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(74,59,42,.18)'; ctx.lineWidth = 2;
  for (let r = 40; r < P.r; r += 34) { ell(ctx, P.x, P.y, r, r * 0.8); ctx.stroke(); }
  // flowers in this chunk
  for (const f of town.chunks[town.chunkOf(x0 + 1, y0 + 1)].flowers) {
    ctx.fillStyle = f.c;
    if (f.k === 0) { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ell(ctx, f.x + Math.cos(a) * 3, f.y + Math.sin(a) * 3, 2.5, 2.5); ctx.fill(); } ctx.fillStyle = '#FFE06B'; ell(ctx, f.x, f.y, 2, 2); ctx.fill(); }
    else { ctx.fillStyle = '#5DBB63'; ell(ctx, f.x, f.y, 7, 4); ctx.fill(); ctx.fillStyle = f.c; ell(ctx, f.x - 3, f.y - 2, 2, 2); ctx.fill(); ell(ctx, f.x + 3, f.y - 1, 2, 2); ctx.fill(); }
  }
}

// ---------- things that stand up ----------
export function drawPlace(ctx, p, t, town) {
  const { cx: x, by: y } = p;
  if (p.kind === 'game') {
    if (p.id === 'story') return storyTree(ctx, x, y, t);
    ctx.save(); ctx.translate(x, y); ctx.scale(1.5, 1.5); building(ctx, gameById(p.game), 0, 0, t); ctx.restore();
    return;
  }
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(40,20,0,.18)'; ell(ctx, 0, 0, p.w * 0.55, 14); ctx.fill();
  const box = (bx, by, bw, bh, col, r = 6) => { ctx.fillStyle = col; rr(ctx, bx, by, bw, bh, r); ctx.fill(); ctx.stroke(); };
  const door = (col = '#7A4E2D', w = 30, h = 44) => { ctx.fillStyle = col; rr(ctx, -w / 2, -h, w, h, [w / 2, w / 2, 0, 0]); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFD84D'; ell(ctx, w / 4, -h / 2, 2.5, 2.5); ctx.fill(); };
  const win = (wx, wy, ww = 26, wh = 24) => { ctx.fillStyle = '#BFE9FF'; rr(ctx, wx, wy, ww, wh, 4); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke(); };
  switch (p.id) {
    case 'hall': {
      box(-135, -150, 270, 150, p.color, 4);
      ctx.fillStyle = '#E9D5AE'; ctx.beginPath(); ctx.moveTo(-150, -148); ctx.lineTo(0, -210); ctx.lineTo(150, -148); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 6; i++) { const cx = -110 + i * 44; box(cx - 7, -140, 14, 132, '#FFF8EA', 3); }
      box(-150, -12, 300, 12, '#E9D5AE', 2);
      door('#6B5BD6', 40, 58);
      ell(ctx, 0, -176, 12, 12); ctx.fillStyle = '#FFF8EA'; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -176); ctx.lineTo(0, -184); ctx.moveTo(0, -176); ctx.lineTo(5 * Math.cos(t * 0.1), -176 + 5 * Math.sin(t * 0.1)); ctx.stroke();
      // flag
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -210); ctx.lineTo(0, -250); ctx.stroke();
      ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(0, -250); ctx.quadraticCurveTo(14, -246 + Math.sin(t * 4) * 3, 28, -244); ctx.lineTo(0, -234); ctx.closePath(); ctx.fill(); ctx.stroke();
      banana(ctx, 12, -243, 0.35, 0);
      break;
    }
    case 'home': {
      box(-105, -120, 210, 120, '#FFF0F5', 6);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(-122, -116); ctx.lineTo(0, -190); ctx.lineTo(122, -116); ctx.closePath(); ctx.fill(); ctx.stroke();
      box(50, -196, 24, 40, '#C98B4F', 3);
      for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(255,255,255,${0.5 - i * 0.12})`; ell(ctx, 62 + Math.sin(t + i) * 6, -206 - i * 16 - (t * 12 % 16), 7 + i * 2, 6 + i * 2); ctx.fill(); }
      win(-82, -92, 40, 34); win(42, -92, 40, 34); door('#FF6B8B', 36, 54);
      ctx.fillStyle = '#FFD84D'; rr(ctx, -30, -116, 60, 20, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = OUT; ctx.font = '700 12px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('MY HOME', 0, -106);
      // a little garden fence
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 110, 0); ctx.lineTo(s * 160, 0); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(s * (114 + i * 14), 2); ctx.lineTo(s * (114 + i * 14), -18); ctx.stroke(); } }
      break;
    }
    case 'cafe': case 'shop': case 'pets': {
      const stripe = p.id === 'cafe' ? '#FF8FB1' : p.id === 'shop' ? '#5BC0FF' : '#B79CFF';
      box(-p.w / 2, -p.h, p.w, p.h, '#FFF8EA', 4);
      ctx.save(); rr(ctx, -p.w / 2 - 8, -p.h - 4, p.w + 16, 30, 4); ctx.clip();
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#fff' : stripe; ctx.fillRect(-p.w / 2 - 8 + i * 18, -p.h - 4, 18, 30); }
      ctx.restore(); rr(ctx, -p.w / 2 - 8, -p.h - 4, p.w + 16, 30, 4); ctx.stroke();
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff' : stripe; ell(ctx, -p.w / 2 + 6 + i * (p.w - 12) / 5, -p.h + 26, 9, 7); ctx.fill(); ctx.stroke(); }
      win(-p.w / 2 + 14, -p.h + 44, 40, 32); win(p.w / 2 - 54, -p.h + 44, 40, 32); door('#7A4E2D', 32, 48);
      ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.icon, 0, -p.h - 22);
      if (p.id === 'cafe') { // a table outside
        ctx.fillStyle = '#fff'; ell(ctx, p.w / 2 + 30, -14, 18, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p.w / 2 + 30, -8); ctx.lineTo(p.w / 2 + 30, 0); ctx.stroke();
      }
      break;
    }
    case 'bridge': case 'ferry': {
      // a signpost
      ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-40, -70); ctx.stroke();
      ctx.lineWidth = 3; ctx.fillStyle = '#FFE08A'; ctx.beginPath();
      if (p.id === 'bridge') { ctx.moveTo(-90, -86); ctx.lineTo(10, -86); ctx.lineTo(24, -72); ctx.lineTo(10, -58); ctx.lineTo(-90, -58); }
      else { ctx.moveTo(-100, -86); ctx.lineTo(20, -86); ctx.lineTo(20, -58); ctx.lineTo(-100, -58); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = OUT; ctx.font = '700 13px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.id === 'bridge' ? '🌴 Sunny Isle' : '⛴️ Sky Port', -38, -72);
      if (p.id === 'ferry') ferryBoat(ctx, 0, 110, t);
      break;
    }
    default: {
      // A complete façade for every mapped room, office, station and checkpoint.
      const bw = Math.max(100, p.w || 180), bh = Math.max(78, p.tall || p.h || 120);
      const civic = ['hq', 'gate', 'metro'].includes(p.kind);
      const wall = p.color || '#D8E1E8', trim = p.kind === 'hq' ? '#355B78' : p.kind === 'gate' ? '#D59C43' : '#60758A';
      box(-bw / 2, -bh, bw, bh, wall, 8);
      box(-bw / 2 - 10, -bh, bw + 20, 16, trim, 5);
      box(-bw / 2 - 5, -12, bw + 10, 12, shade(wall, -0.12), 3);
      const floors = Math.max(1, Math.min(5, Math.floor(bh / 66)));
      const cols = Math.max(2, Math.min(8, Math.floor(bw / 62)));
      for (let row = 0; row < floors; row++) for (let col = 0; col < cols; col++) {
        const wx = -bw / 2 + (col + 0.5) * bw / cols - 13, wy = -bh + 34 + row * (bh - 64) / floors;
        win(wx, wy, Math.min(26, bw / cols - 12), 24);
      }
      // Clear front entrance and name plate keep large buildings readable at a glance.
      door(civic ? '#4D6880' : '#8C5E3A', Math.min(42, bw * 0.18), Math.min(58, bh * 0.3));
      box(-Math.min(105, bw * 0.32), -bh + 4, Math.min(210, bw * 0.64), 25, '#FFF8EA', 5);
      ctx.fillStyle = OUT; ctx.font = '700 12px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(p.name || p.icon || 'Welcome').slice(0, 20), 0, -bh + 17);
      if (p.id === 'airport') {
        box(bw * 0.28, -bh - 64, 46, 64, '#DCEAF4', 5);
        win(bw * 0.28 + 9, -bh - 54, 28, 20); win(bw * 0.28 + 9, -bh - 26, 28, 16);
        box(-bw / 2 - 14, -bh + 20, bw + 28, 10, '#5BC0FF', 4);
        ctx.font = '32px sans-serif'; ctx.fillText('✈️', 0, -bh - 20);
      } else if (p.id === 'police' || p.id === 'detective') {
        ctx.font = '28px sans-serif'; ctx.fillText(p.id === 'police' ? '👮' : '🕵️', 0, -bh - 24);
      } else if (p.kind === 'gate') {
        ctx.strokeStyle = '#D54C4C'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(-bw * 0.45, -8); ctx.lineTo(-bw * 0.08, -64); ctx.moveTo(bw * 0.45, -8); ctx.lineTo(bw * 0.08, -64); ctx.stroke();
        ctx.font = '24px sans-serif'; ctx.fillText('🛡️', 0, -bh - 18);
      } else if (civic) {
        ctx.font = '26px sans-serif'; ctx.fillText(p.icon || '🏛️', 0, -bh - 20);
      }
      break;
    }
  }
  ctx.restore();
}

function storyTree(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(40,20,0,.18)'; ell(ctx, 0, 0, 120, 18); ctx.fill();
  // trunk with a round door
  ctx.fillStyle = '#9A6334'; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.quadraticCurveTo(-30, -60, -34, -130); ctx.lineTo(34, -130); ctx.quadraticCurveTo(30, -60, 46, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5E3A1A'; ctx.beginPath(); ctx.ellipse(0, -2, 20, 32, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD84D'; ell(ctx, 10, -18, 3, 3); ctx.fill();
  // canopy
  for (const [cx, cy, r, c] of [[-80, -150, 60, '#4FAE4F'], [80, -150, 60, '#4FAE4F'], [-40, -200, 70, '#5DBB63'], [40, -200, 70, '#5DBB63'], [0, -240, 66, '#6FCB6A']]) {
    ell(ctx, cx, cy, r, r * 0.85); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
  }
  // books on the branches and a sign
  [['#E25C5C', -70, -150], ['#5BC0FF', 60, -170], ['#FFD84D', -10, -230]].forEach(([c, bx, by], i) => { ctx.save(); ctx.translate(bx, by + Math.sin(t * 2 + i) * 3); ctx.rotate(0.2 * (i - 1)); ctx.fillStyle = c; rr(ctx, -12, -8, 24, 16, 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-10, -1, 20, 2); ctx.restore(); });
  ctx.restore();
}

function ferryBoat(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.5) * 3); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-90, -30); ctx.lineTo(90, -30); ctx.lineTo(70, 6); ctx.lineTo(-74, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5BC0FF'; ctx.fillRect(-88, -14, 174, 8);
  ctx.fillStyle = '#FFE08A'; rr(ctx, -50, -66, 90, 36, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#BFE9FF'; for (let i = 0; i < 3; i++) { rr(ctx, -42 + i * 28, -58, 20, 16, 4); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#E25C5C'; rr(ctx, 46, -84, 16, 26, 3); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawHouse(ctx, h, t, lit) {
  ctx.save(); ctx.translate(h.cx, h.by); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(40,20,0,.16)'; ell(ctx, 0, 0, h.w * 0.55, 10); ctx.fill();
  ctx.fillStyle = h.wall; rr(ctx, -h.w / 2, -h.h, h.w, h.h, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = h.roof; ctx.beginPath(); ctx.moveTo(-h.w / 2 - 12, -h.h + 4); ctx.lineTo(0, -h.h - h.w * 0.38); ctx.lineTo(h.w / 2 + 12, -h.h + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7A4E2D'; rr(ctx, -12, -36, 24, 36, [12, 12, 0, 0]); ctx.fill(); ctx.stroke();
  const wc = lit ? '#FFE680' : '#BFE9FF';
  for (const s of h.win > 1 ? [-1, 1] : [1]) { ctx.fillStyle = wc; rr(ctx, s * h.w * 0.3 - 12, -h.h + 18, 24, 22, 3); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

export function drawTree(ctx, tr, t) {
  const { x, y, size: s } = tr;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(40,20,0,.16)'; ell(ctx, 0, 0, 26, 7); ctx.fill();
  const sway = Math.sin(t * 1.2 + x) * 0.04;
  switch (tr.kind) {
    case 'palm': palm(ctx, 0, 0, t + x); break;
    case 'banana': palm(ctx, 0, 0, t + x); banana(ctx, 4, -50, 0.5, 0.4); banana(ctx, -4, -48, 0.45, -0.3); break;
    case 'pine':
      ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-5, -16, 10, 16);
      ctx.save(); ctx.rotate(sway);
      for (const [w, yy] of [[30, -14], [24, -36], [17, -56]]) { ctx.fillStyle = '#3F9A5A'; ctx.beginPath(); ctx.moveTo(-w, yy); ctx.lineTo(0, yy - 34); ctx.lineTo(w, yy); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.restore(); break;
    default:
      ctx.fillStyle = '#8A5A2B'; rr(ctx, -6, -30, 12, 30, 3); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.rotate(sway);
      ell(ctx, 0, -52, 30, 28); ctx.fillStyle = '#5DBB63'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7FD17A'; ell(ctx, -8, -60, 12, 9); ctx.fill();
      ctx.restore();
  }
  ctx.restore();
}

export function drawLamp(ctx, l, t, night) {
  ctx.save(); ctx.translate(l.x, l.y); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = '#3B4A5E'; rr(ctx, -3, -54, 6, 54, 2); ctx.fill();
  ctx.fillStyle = night ? '#FFE680' : '#EAF6FF'; ell(ctx, 0, -60, 8, 8); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawFountain(ctx, P, t) {
  const r = P.fountain;
  ctx.save(); ctx.translate(P.x, P.y); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = '#D9D2C2'; ell(ctx, 0, 0, r, r * 0.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7FD3F5'; ell(ctx, 0, -2, r - 10, r * 0.5 - 8); ctx.fill();
  ctx.fillStyle = '#D9D2C2'; rr(ctx, -8, -46, 16, 44, 4); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(0, -52); banana(ctx, 0, 0, 0.9, -0.4); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 10; i++) { const p = (t * 1.2 + i / 10) % 1, a = i / 10 * Math.PI * 2; ell(ctx, Math.cos(a) * 40 * p, -56 + 60 * p * p - 30 * Math.sin(p * Math.PI) + Math.sin(a) * 8 * p, 3, 3); ctx.fill(); }
  ctx.restore();
}

export function drawCar(ctx, c, t) {
  ctx.save(); ctx.translate(c.x, c.y);
  const f = Math.cos(c.dir ?? 0) >= 0 ? 1 : -1;
  ctx.scale(f, 1); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(40,20,0,.18)'; ell(ctx, 0, 2, 40, 8); ctx.fill();
  const bob = c.stop ? 0 : Math.sin(t * 20) * 0.8;
  ctx.fillStyle = c.color; rr(ctx, -38, -30 + bob, 76, 24, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = shade(c.color, 0.25); rr(ctx, -20, -48 + bob, 40, 22, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#BFE9FF'; rr(ctx, 2, -44 + bob, 14, 14, 4); ctx.fill(); ctx.stroke(); rr(ctx, -16, -44 + bob, 14, 14, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE680'; ell(ctx, 35, -20 + bob, 4, 4); ctx.fill();
  for (const wx of [-22, 22]) { ell(ctx, wx, -6, 10, 10); ctx.fillStyle = '#2B3A55'; ctx.fill(); ctx.stroke(); ell(ctx, wx, -6, 4, 4); ctx.fillStyle = '#C9D3E0'; ctx.fill(); }
  if (c.stop > 20) { ctx.scale(f, 1); ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🙂', 0, -62); }
  ctx.restore();
}

export function drawItem(ctx, it, t) {
  if (it.item === 'kitten') return;   // the kitten is drawn up in the tree by the scene
  ctx.save(); ctx.translate(it.x, it.y);
  ctx.globalAlpha = 0.5 + Math.sin(t * 5) * 0.3; star(ctx, 14, -26, 6, '#FFF3A6', null, 4, 0.35); ctx.globalAlpha = 1;
  ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.icon, 0, -12 + Math.sin(t * 3) * 2);
  ctx.restore();
}

// a name label (drawn in world space)
export function label(ctx, x, y, txt, { bg = 'rgba(255,248,234,.92)', size = 13 } = {}) {
  ctx.save(); ctx.font = `700 ${size}px Fredoka, sans-serif`;
  const w = ctx.measureText(txt).width + 16;
  ctx.fillStyle = bg; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(ctx, x - w / 2, y - size, w, size + 9, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = OUT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y - size / 2 + 4);
  ctx.restore();
}
