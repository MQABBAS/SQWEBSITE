// 🌴 Jasmine Hills, drawn: striped lawns, a lake with a fountain, the smart white boundary wall
// with guard booths and red-and-white barriers, villas with pools, glass towers, the domed City
// Assembly Hall, the Mayor's Residence, the mall, the convention centre and the club.
// Only drawing: it reads the generated city and never changes it.
import { OUTLINE as OUT, ell, rr, shade } from '../../core/Renderer.js';
import { stamp, S, box, arch, onion, sign, signpost } from './lahore.js';

const hashN = (x, y) => { const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return h - Math.floor(h); };

// ---------- the ground ----------
export function paintEnclaveGround(ctx, town, x0, y0, S0) {
  const T = town.T, E = T.enclave;
  if (x0 + S0 < E.x - 40 || x0 > E.x + E.w + 40 || y0 + S0 < E.y - 40 || y0 > E.y + E.h + 40) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, S0, S0); ctx.clip();
  // neat striped lawns
  ctx.fillStyle = '#8FD16A'; ctx.fillRect(E.x, E.y, E.w, E.h);
  ctx.fillStyle = '#9ADA74'; for (let x = E.x; x < E.x + E.w; x += 80) ctx.fillRect(x, E.y, 40, E.h);
  // a pale stone pavement along the inside of the wall
  ctx.fillStyle = '#EDE6DA'; ctx.fillRect(E.x, E.y, E.w, 30); ctx.fillRect(E.x, E.y + E.h - 30, E.w, 30); ctx.fillRect(E.x, E.y, 30, E.h); ctx.fillRect(E.x + E.w - 30, E.y, 30, E.h);
  // the boulevard's flowery middle strip is drawn over the road later; here, wide pavements
  ctx.fillStyle = '#EDE6DA'; ctx.fillRect(6530 - 100, E.y, 200, E.h); ctx.fillRect(E.x, 1960 - 95, E.w, 190);
  // 🏛️ the Assembly's marble plaza and the convention square
  const plaza = (x, y, w, h) => { ctx.fillStyle = '#F4F1EA'; rr(ctx, x, y, w, h, 16); ctx.fill(); S(ctx, 'rgba(0,0,0,.08)', 2); for (let i = x + 40; i < x + w; i += 40) { ctx.beginPath(); ctx.moveTo(i, y + 4); ctx.lineTo(i, y + h - 4); ctx.stroke(); } };
  plaza(5980, 1330, 300, 210); plaza(6740, 2280, 280, 210); plaza(5920, 2330, 280, 180);
  // a round fountain in front of the Assembly
  ctx.fillStyle = '#F4F1EA'; ell(ctx, 6130, 1470, 70, 34); ctx.fill(); S(ctx, OUT, 3); ctx.stroke();
  ctx.fillStyle = '#6FC9F2'; ell(ctx, 6130, 1470, 56, 25); ctx.fill();
  // 🌊 the lake, with a little island and a wooden jetty
  const L = T.jlake;
  if (L) {
    ctx.fillStyle = '#C9B48E'; ell(ctx, L.x + L.w / 2, L.y + L.h / 2, L.w / 2 + 14, L.h / 2 + 14); ctx.fill();
    ctx.fillStyle = '#4FA9D6'; ell(ctx, L.x + L.w / 2, L.y + L.h / 2, L.w / 2, L.h / 2); ctx.fill(); S(ctx, OUT, 3); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) { const x = L.x + 70 + (i % 3) * 160, y = L.y + 70 + Math.floor(i / 3) * 80; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 7, x + 28, y); ctx.stroke(); }
    ctx.fillStyle = '#8FD16A'; ell(ctx, L.x + L.w * 0.7, L.y + L.h * 0.4, 50, 26); ctx.fill(); S(ctx, OUT, 3); ctx.stroke();
    ctx.fillStyle = '#A0703F'; ctx.fillRect(6960, L.y + L.h - 20, 40, 110); S(ctx, OUT, 2); ctx.strokeRect(6960, L.y + L.h - 20, 40, 110);
  }
  // 🏊 villa pools, 🎾 the club's tennis court and big pool
  for (const h of town.houses) if (h.pool && h.cx > x0 - 200 && h.cx < x0 + S0 + 200) {
    const px = h.cx + h.w / 2 + 6, py = h.by - 50; ctx.fillStyle = '#FFFFFF'; rr(ctx, px, py, 46, 34, 6); ctx.fill(); S(ctx, OUT, 2); ctx.stroke();
    ctx.fillStyle = '#5FD3F5'; rr(ctx, px + 4, py + 4, 38, 26, 4); ctx.fill();
  }
  const C = town.placeById.clubhouse;
  if (C) {
    ctx.fillStyle = '#3F8E5A'; rr(ctx, C.cx - 250, C.by + 50, 180, 100, 4); ctx.fill(); S(ctx, '#fff', 3); ctx.strokeRect(C.cx - 240, C.by + 60, 160, 80); ctx.beginPath(); ctx.moveTo(C.cx - 160, C.by + 60); ctx.lineTo(C.cx - 160, C.by + 140); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; rr(ctx, C.cx + 50, C.by + 50, 130, 90, 10); ctx.fill(); S(ctx, OUT, 3); ctx.stroke(); ctx.fillStyle = '#5FD3F5'; rr(ctx, C.cx + 58, C.by + 58, 114, 74, 8); ctx.fill();
  }
  // tidy flower beds by the main gate
  for (const [fx, fy] of [[5720, 1830], [5720, 2090], [7340, 1830], [7340, 2090]]) {
    ctx.fillStyle = '#7FC35A'; rr(ctx, fx - 40, fy - 20, 80, 40, 10); ctx.fill(); S(ctx, '#5D9E43', 3); ctx.stroke();
    for (let k = 0; k < 12; k++) { ctx.fillStyle = ['#FF8FB1', '#FFFFFF', '#FFD84D', '#E25C5C'][k % 4]; ell(ctx, fx - 32 + hashN(fx + k, fy) * 64, fy - 12 + hashN(fy + k, fx) * 24, 4, 4); ctx.fill(); }
  }
  S(ctx, OUT, 3);
  ctx.restore();
}

// ---------- villas and towers ----------
export function drawPoshHouse(g, h, lit) {
  const wc = lit ? '#FFE680' : '#BFE9FF';
  if (h.kind === 'tower') {
    const H = h.h + 170, w = h.w;
    box(g, -w / 2, -H, w, H, h.wall, 4);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-w / 2 + 4, -H + 4, 12, H - 8);
    for (let y = -H + 16; y < -30; y += 18) for (let x = -w / 2 + 12; x < w / 2 - 12; x += 20) { g.fillStyle = lit && hashN(x + h.cx, y) > 0.45 ? '#FFE680' : 'rgba(30,60,100,.45)'; g.fillRect(x, y, 14, 11); }
    box(g, -18, -30, 36, 30, '#2E2A33', [6, 6, 0, 0]); g.fillStyle = '#BFE9FF'; g.fillRect(-14, -26, 28, 22);
    box(g, -w / 2 - 4, -H - 10, w + 8, 12, shade(h.wall, -0.2), 2);
    g.fillStyle = '#E25C5C'; ell(g, w / 2 - 12, -H - 16, 4, 4); g.fill();      // a little red light on the roof
    return;
  }
  // 🏡 a modern two-floor villa: flat roofs, big windows, a balcony with a glass rail, a car porch
  const w = h.w, H = h.h;
  g.fillStyle = '#E9F3FF'; S(g, OUT, 2.5);
  box(g, -w / 2, -H, w, H, h.wall, 4);
  box(g, -w / 2 - 6, -H - 10, w * 0.62, 12, h.roof, 3);
  box(g, -w / 2 + w * 0.46, -H * 0.55 - 8, w * 0.58, 10, h.roof, 3);
  for (const x of [-w * 0.32, -w * 0.08]) { g.fillStyle = wc; rr(g, x - 14, -H + 18, 28, 26, 2); g.fill(); g.stroke(); }
  g.fillStyle = 'rgba(190,233,255,.7)'; g.fillRect(-w / 2 + 8, -H * 0.48 + 6, w * 0.4, H * 0.4); g.strokeRect(-w / 2 + 8, -H * 0.48 + 6, w * 0.4, H * 0.4);
  if (h.balcony) { S(g, OUT, 2); g.beginPath(); g.moveTo(-w / 2 + 4, -H * 0.55); g.lineTo(-w / 2 + w * 0.5, -H * 0.55); g.stroke(); for (let x = -w / 2 + 8; x < -w / 2 + w * 0.5; x += 10) { g.beginPath(); g.moveTo(x, -H * 0.55); g.lineTo(x, -H * 0.55 - 12); g.stroke(); } S(g, OUT, 2.5); }
  box(g, w * 0.08, -40, 26, 40, '#7A4E2D', [6, 6, 0, 0]);
  g.fillStyle = h.trim; g.fillRect(w * 0.08 + 18, -24, 4, 4);
  // the car porch with a shiny car under it
  box(g, w * 0.26, -54, w * 0.24, 8, h.roof, 2);
  g.fillStyle = ['#2E2A33', '#F4F4F4', '#C0392B', '#2B5FAF'][h.win % 4]; rr(g, w * 0.28, -22, w * 0.2, 16, 6); g.fill(); g.stroke();
  // a low white wall with a hedge at the front
  g.fillStyle = '#5FAF4A'; rr(g, -w / 2 - 50, -10, 44, 12, 6); g.fill(); g.stroke(); rr(g, w / 2 + 6, -10, 44, 12, 6); g.fill(); g.stroke();
}

// ---------- the boundary wall, its gates and booths ----------
export function fencePieces(town) {
  const out = [];
  for (const b of town.fences || []) {
    if (b.w >= b.h) out.push({ fence: true, x: b.x, y: b.y + b.h, w: b.w, horiz: true });
    else for (let y = b.y; y < b.y + b.h; y += 64) out.push({ fence: true, x: b.x, y: Math.min(b.y + b.h, y + 64), w: b.w, h: Math.min(64, b.y + b.h - y), horiz: false });
  }
  for (const g of town.fenceGates || []) out.push({ fgate: g, x: g.x, y: g.horiz ? g.y + 30 : g.y + g.w / 2 + 30 });
  return out;
}
export function drawFencePiece(ctx, w, t, open = 0) {
  S(ctx, OUT, 3);
  if (w.fgate) return gateBooth(ctx, w.fgate, t, open);
  if (w.horiz) {
    ctx.fillStyle = 'rgba(40,20,0,.12)'; ctx.fillRect(w.x, w.y, w.w, 6);
    box(ctx, w.x, w.y - 30, w.w, 30, '#F7F4EE', 2);
    ctx.fillStyle = '#2E2A33'; for (let x = w.x + 6; x < w.x + w.w - 4; x += 14) ctx.fillRect(x, w.y - 46, 3, 16);   // black railings on top
    ctx.fillRect(w.x, w.y - 48, w.w, 3);
    ctx.fillStyle = '#5FAF4A'; for (let x = w.x + 10; x < w.x + w.w; x += 26) { ell(ctx, x, w.y - 2, 15, 9); ctx.fill(); }   // the hedge in front
  } else {
    box(ctx, w.x, w.y - w.h - 30, w.w, w.h + 30, '#F7F4EE', 2);
    ctx.fillStyle = '#2E2A33'; ctx.fillRect(w.x + w.w / 2 - 1.5, w.y - w.h - 48, 3, w.h + 18);
  }
}
// a guard booth beside each gate, a red-and-white barrier that lifts when someone comes, and a sign
function gateBooth(ctx, g, t, open) {
  const horiz = g.horiz;
  // where the barrier pivots: at the side of the way through
  const px = horiz ? g.x - g.w / 2 + 6 : g.x + 40, py = horiz ? g.y + 22 : g.y - g.w / 2 + 10;
  const bx = horiz ? g.x - g.w / 2 - 50 : g.x + 60, by = horiz ? g.y + 30 : g.y - g.w / 2 - 6;
  // the booth
  box(ctx, bx - 26, by - 62, 52, 62, '#F7F4EE', 4);
  ctx.fillStyle = '#BFE9FF'; rr(ctx, bx - 18, by - 52, 36, 22, 3); ctx.fill(); ctx.stroke();
  box(ctx, bx - 30, by - 72, 60, 12, '#2E5A3D', 3);
  sign(ctx, `🌴 ${g.name.replace('Jasmine Hills ', '')}`, bx, by - 90, 110, '#E9F7E9', 10);
  // the barrier arm
  const len = horiz ? g.w - 12 : g.w - 20, a = open * Math.PI * 0.45;
  ctx.save(); ctx.translate(px, py - 20);
  ctx.rotate(horiz ? -a : 0);
  const dirX = horiz ? 1 : 0, dirY = horiz ? 0 : 1;
  if (!horiz) { ctx.scale(1, 1); }
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#FFFFFF' : '#E25C5C';
    if (horiz) ctx.fillRect(i * len / 8, -4, len / 8 + 1, 8);
    else { const k = 1 - open * 0.85; ctx.fillRect(-4, i * len * k / 8, 8, len * k / 8 + 1); }
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  if (horiz) ctx.strokeRect(0, -4, len, 8); else ctx.strokeRect(-4, 0, 8, len * (1 - open * 0.85));
  ctx.restore();
  box(ctx, px - 6, py - 30, 12, 30, '#555', 3);
  void dirX; void dirY;
}

// ---------- the big buildings ----------
export const ENCLAVE_ART = {
  // 🏛️ the City Assembly Hall: white columns, steps, a big green dome and flags
  assembly(ctx, p, t) {
    stamp(ctx, 'assembly', p.cx, p.by, { l: -230, t: -330, w: 460, h: 350 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 220, 14); g.fill();
      box(g, -200, -170, 400, 170, '#F4F1EA', 4);
      for (let i = 0; i < 3; i++) box(g, -210 + i * 10, -14 + i * -0 + i * 5 - 10, 420 - i * 20, 10, '#E6E0D4', 2);    // the steps
      for (let i = 0; i < 8; i++) { const x = -170 + i * 48; box(g, x - 9, -160, 18, 140, '#FFFFFF', 3); }
      g.fillStyle = '#E6E0D4'; g.beginPath(); g.moveTo(-210, -170); g.lineTo(0, -230); g.lineTo(210, -170); g.closePath(); g.fill(); g.stroke();
      box(g, -60, -262, 120, 36, '#F4F1EA', 3);
      g.fillStyle = '#3FAE5A'; g.beginPath(); g.arc(0, -262, 58, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#FFD84D'; ell(g, 0, -322, 6, 6); g.fill(); g.stroke();
      arch(g, 0, -20, 60, 100, '#7A4E2D');
      sign(g, '🏛️ CITY ASSEMBLY', 0, -196, 150, '#FFF8EA', 12);
    });
    // flags that flap
    for (const s of [-1, 1]) {
      const x = p.cx + s * 190, y = p.by - 170; S(ctx, OUT, 3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 90); ctx.stroke();
      ctx.fillStyle = '#3FAE5A'; ctx.beginPath(); ctx.moveTo(x, y - 90); for (let i = 0; i <= 6; i++) ctx.lineTo(x + s * i * 7, y - 90 + Math.sin(t * 6 + i) * 3); ctx.lineTo(x + s * 42, y - 66); for (let i = 6; i >= 0; i--) ctx.lineTo(x + s * i * 7, y - 66 + Math.sin(t * 6 + i) * 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  },
  // 🏡 the Mayor's Residence: a white house with a green door, lamps and a little flag
  mayorhouse(ctx, p, t) {
    stamp(ctx, 'mayorhouse', p.cx, p.by, { l: -170, t: -250, w: 340, h: 270 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 160, 12); g.fill();
      box(g, -140, -150, 280, 150, '#FFFFFF', 4);
      g.fillStyle = '#C0583E'; g.beginPath(); g.moveTo(-156, -146); g.lineTo(0, -214); g.lineTo(156, -146); g.closePath(); g.fill(); g.stroke();
      for (const x of [-100, -55, 55, 100]) { g.fillStyle = '#BFE9FF'; rr(g, x - 16, -126, 32, 34, 3); g.fill(); g.stroke(); g.fillStyle = '#3FAE5A'; g.fillRect(x - 20, -126, 4, 34); g.fillRect(x + 16, -126, 4, 34); }
      for (const x of [-100, 100]) { g.fillStyle = '#BFE9FF'; rr(g, x - 16, -70, 32, 34, 3); g.fill(); g.stroke(); }
      box(g, -40, -96, 80, 8, '#E6E0D4', 2);
      for (const x of [-34, 34]) box(g, x - 5, -88, 10, 88, '#FFFFFF', 3);
      box(g, -16, -50, 32, 50, '#2E7D4A', [12, 12, 0, 0]);
      sign(g, "🏡 MAYOR'S RESIDENCE", 0, -230, 160, '#FFF8EA', 11);
    });
    const x = p.cx + 150, y = p.by - 10; S(ctx, OUT, 3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 120); ctx.stroke();
    ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(x, y - 120); ctx.lineTo(x + 34, y - 112 + Math.sin(t * 5) * 3); ctx.lineTo(x, y - 100); ctx.closePath(); ctx.fill(); ctx.stroke();
  },
  // 🛍️ the mall: glass front, coloured banners, a big sign
  jmall(ctx, p, t) {
    stamp(ctx, 'jmall', p.cx, p.by, { l: -240, t: -230, w: 480, h: 250 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 220, 12); g.fill();
      box(g, -220, -180, 440, 180, '#F4F4F4', 6);
      g.fillStyle = 'rgba(150,210,240,.8)'; g.fillRect(-200, -150, 400, 110); g.strokeRect(-200, -150, 400, 110);
      for (let x = -200; x < 200; x += 50) { g.beginPath(); g.moveTo(x, -150); g.lineTo(x, -40); g.stroke(); }
      ['#E25C5C', '#FFD84D', '#3FAE5A', '#5BC0FF', '#B79CFF', '#FF8FB1', '#FF9F1C'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(-190 + i * 58, -178); g.lineTo(-166 + i * 58, -178); g.lineTo(-178 + i * 58, -156); g.closePath(); g.fill(); g.stroke(); });
      box(g, -50, -40, 100, 40, 'rgba(190,233,255,.9)', 3);
      sign(g, '🛍️ JASMINE MALL', 0, -200, 160, '#FFE08A', 13);
    });
  },
  // 🎪 the convention centre: a wavy white roof like a tent and lots of glass
  convention(ctx, p, t) {
    stamp(ctx, 'convention', p.cx, p.by, { l: -230, t: -220, w: 460, h: 240 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 210, 12); g.fill();
      g.fillStyle = 'rgba(150,210,240,.85)'; g.fillRect(-200, -120, 400, 120); g.strokeRect(-200, -120, 400, 120);
      for (let x = -200; x <= 200; x += 40) { g.beginPath(); g.moveTo(x, -120); g.lineTo(x, 0); g.stroke(); }
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(-220, -116);
      for (let i = 0; i <= 4; i++) g.quadraticCurveTo(-220 + i * 110 - 55, -190, -220 + i * 110, -116);
      g.closePath(); g.fill(); g.stroke();
      box(g, -40, -54, 80, 54, '#2E2A33', 3);
      sign(g, '🎪 CONVENTION CENTRE', 0, -200, 170, '#E9F3FF', 11);
    });
  },
  // 🎾 the club house
  clubhouse(ctx, p) {
    stamp(ctx, 'clubhouse', p.cx, p.by, { l: -150, t: -190, w: 300, h: 210 }, g => {
      S(g, OUT, 3); g.fillStyle = 'rgba(40,20,0,.18)'; ell(g, 0, 4, 140, 10); g.fill();
      box(g, -130, -120, 260, 120, '#FFFFFF', 6);
      g.fillStyle = '#2E5A3D'; g.beginPath(); g.moveTo(-146, -116); g.lineTo(-110, -150); g.lineTo(110, -150); g.lineTo(146, -116); g.closePath(); g.fill(); g.stroke();
      for (const x of [-90, -40, 40, 90]) { g.fillStyle = '#BFE9FF'; rr(g, x - 16, -96, 32, 40, 3); g.fill(); g.stroke(); }
      box(g, -18, -50, 36, 50, '#7A4E2D', [10, 10, 0, 0]);
      sign(g, '🎾 JASMINE CLUB', 0, -168, 130, '#E9F7E9', 11);
    });
  },
  jgate(ctx, p) { signpost(ctx, p, '🌴 Jasmine Hills', '#E9F7E9'); },
  jboats(ctx, p, t) {
    for (const [dx, c] of [[-60, '#FFFFFF'], [40, '#FFD84D']]) { const x = p.cx + dx, y = p.by - 150 + Math.sin(t * 2 + dx) * 2; ctx.fillStyle = c; S(ctx, OUT, 2.5); ctx.beginPath(); ctx.moveTo(x - 24, y); ctx.lineTo(x + 24, y); ctx.lineTo(x + 16, y + 12); ctx.lineTo(x - 16, y + 12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 34); ctx.lineTo(x + 18, y - 6); ctx.closePath(); ctx.fillStyle = '#E25C5C'; ctx.fill(); ctx.stroke(); }
    signpost(ctx, p, '⛵ Boat Club', '#BFE3FF');
  },
};
