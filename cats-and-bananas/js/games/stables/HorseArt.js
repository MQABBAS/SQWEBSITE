// 🐴 Draws a horse side-on, standing with its hooves at (x, y), facing right when facing = 1.
// Everything is in "horse space" (about 150 × 140 at scale 1) so the scene can hit-test
// the body, the mouth and the hooves with PARTS.
import { OUTLINE as OUT, ell, rr, star, heart } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { breed, tackItem } from './Stables.js';

export const PARTS = {
  body: { x: 0, y: -80, rx: 54, ry: 27 },
  head: { x: 74, y: -128, r: 20 },
  mouth: { x: 92, y: -112 },
  hooves: [{ x: -36, y: -4 }, { x: -22, y: -4 }, { x: 26, y: -4 }, { x: 40, y: -4 }],
  saddle: { x: -6, y: -106 },
};

const RAINBOW = ['#FF6B6B', '#FFB35A', '#FFE066', '#7CE8A3', '#7FC8FF', '#B79CFF'];
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r * k))); g = Math.max(0, Math.min(255, Math.round(g * k))); b = Math.max(0, Math.min(255, Math.round(b * k)));
  return `rgb(${r},${g},${b})`;
};

// h: a horse from Stables.newHorse (or { id }), o: { anim, facing, scale, tack, rider, dirt, bubbles, wet, love, t0 }
export function drawHorse(ctx, x, y, t, h, o = {}) {
  const b = breed(h.id);
  const { anim = 'idle', facing = 1, scale = 1, tack = true, rider = null, dirt = null, bubbles = null, shadow = true, love = 0, sparkle = 0 } = o;
  const sc = scale * (b.small ? 0.84 : 1);
  const coat = b.coat, dark = shade(b.coat, 0.82), manes = Array.isArray(b.mane) ? b.mane : [b.mane, shade(b.mane, 0.85)];
  ctx.save();
  ctx.translate(x, y);
  if (shadow) { ctx.fillStyle = 'rgba(40,20,0,.18)'; ell(ctx, 0, 0, 58 * sc, 8 * sc); ctx.fill(); }
  ctx.scale(sc * facing, sc);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;

  const run = anim === 'gallop', walk = anim === 'walk', jump = anim === 'jump', eat = anim === 'eat';
  const ph = t * (run ? 15 : 8);
  const bob = run ? -Math.abs(Math.sin(ph)) * 7 : walk ? -Math.abs(Math.sin(ph)) * 2.5 : jump ? -6 : Math.sin(t * 1.8) * 1;
  ctx.translate(0, bob);
  if (jump) ctx.rotate(-0.16);

  // tail
  ctx.save(); ctx.translate(-50, -92);
  const sw = Math.sin(t * 2.4) * 0.22 + (run ? Math.sin(ph) * 0.25 : 0) + (jump ? -0.5 : 0);
  manes.forEach((c, i) => {
    ctx.strokeStyle = c; ctx.lineWidth = 8;
    const k = i - manes.length / 2;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-18 + k * 2, 12 + sw * 18, -10 + k * 3 + sw * 22, 52 + k);
    ctx.stroke();
  });
  ctx.restore();

  // legs: far pair darker, near pair in the coat colour
  const legs = [[-34, 0, true], [-20, Math.PI, false], [26, Math.PI, true], [40, 0, false]];
  const socks = b.marks === 'socks';
  for (const [lx, o2, far] of legs) {
    let a = run ? Math.sin(ph + o2) * 0.55 : walk ? Math.sin(ph + o2) * 0.3 : 0;
    if (jump) a = lx < 0 ? 0.75 : -0.95;
    ctx.save(); ctx.translate(lx, -64); ctx.rotate(a);
    const len = jump ? 44 : 58;
    rr(ctx, -6, 0, 12, len, 5); ctx.fillStyle = far ? dark : coat; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    if (socks) { ctx.fillStyle = '#FFFFFF'; rr(ctx, -6, len - 16, 12, 14, 4); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#3A2B22'; rr(ctx, -6.5, len - 3, 13, 9, 3); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // rug under everything on the back
  const blanket = tack && h.tack?.blanket && h.tack.blanket !== 'none' ? tackItem('blanket', h.tack.blanket) : null;

  // body
  ell(ctx, 0, -80, 54, 27); ctx.fillStyle = coat; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.save(); ell(ctx, 0, -80, 53, 26); ctx.clip(); ctx.translate(0, -18);
  if (b.marks === 'dapple') { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 14; i++) { ell(ctx, -38 + (i * 37) % 80, -76 + (i * 23) % 30, 5, 4); ctx.fill(); } ctx.fillStyle = 'rgba(80,85,95,.25)'; ell(ctx, -30, -60, 16, 14); ctx.fill(); }
  if (b.marks === 'paint') { ctx.fillStyle = b.spot; ell(ctx, -26, -70, 20, 16); ctx.fill(); ell(ctx, 22, -52, 16, 13); ctx.fill(); ell(ctx, 4, -82, 10, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ell(ctx, -6, -78, 34, 8); ctx.fill();
  if (blanket) {
    ctx.fillStyle = blanket.c; ctx.fillRect(-52, -90, 92, 44);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
    if (blanket.id === 'tartan') for (let i = -50; i < 44; i += 14) { ctx.beginPath(); ctx.moveTo(i, -90); ctx.lineTo(i, -46); ctx.moveTo(-52, -86 + ((i + 50) % 40)); ctx.lineTo(40, -86 + ((i + 50) % 40)); ctx.stroke(); }
    else { for (let i = 0; i < 5; i++) star(ctx, -40 + i * 18, -70 + (i % 2) * 10, 4, '#FFFFFF', null, 5, 0.45); }
  }
  ctx.restore();
  if (blanket) { ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(40, -104); ctx.lineTo(40, -60); ctx.stroke(); }

  // 🫧 mud and bubbles live on the body/legs, in horse space
  if (dirt) for (const d of dirt) { if (d.gone >= 1) continue; ctx.globalAlpha = 1 - (d.gone || 0); ctx.fillStyle = d.c || '#7A5233'; ell(ctx, d.x, d.y, d.r, d.r * 0.75); ctx.fill(); ctx.fillStyle = 'rgba(60,35,20,.5)'; ell(ctx, d.x + d.r * 0.3, d.y + d.r * 0.2, d.r * 0.4, d.r * 0.3); ctx.fill(); ctx.globalAlpha = 1; }

  // neck + head (bends down to eat)
  ctx.save();
  ctx.translate(36, -90);
  ctx.rotate(eat ? 0.75 + Math.sin(t * 6) * 0.05 : jump ? -0.2 : run ? Math.sin(ph) * 0.06 : Math.sin(t * 1.2) * 0.03);
  ctx.beginPath(); ctx.moveTo(-14, 12); ctx.quadraticCurveTo(-4, -20, 16, -46); ctx.lineTo(38, -38); ctx.quadraticCurveTo(22, -12, 20, 14); ctx.closePath();
  ctx.fillStyle = coat; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  if (b.marks === 'paint') { ctx.save(); ctx.clip(); ctx.fillStyle = b.spot; ell(ctx, 8, -16, 12, 16); ctx.fill(); ctx.restore(); }
  // mane down the back of the neck (or braided)
  const braids = h.braids;
  const rib = tack && h.tack?.ribbon && h.tack.ribbon !== 'none' ? tackItem('ribbon', h.tack.ribbon) : null;
  for (let i = 0; i < 6; i++) {
    const k = i / 5, mx = -10 + k * 26, my = 8 - k * 52;
    const c = manes[i % manes.length];
    if (braids) {
      ctx.fillStyle = c; ell(ctx, mx - 6, my - 2, 6, 5); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    } else {
      ctx.strokeStyle = c; ctx.lineWidth = 7;
      const sway = Math.sin(t * 3 + i) * 2 + (run ? -6 : 0);
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx - 12 + sway, my + 4, mx - 14 + sway, my + 16); ctx.stroke();
    }
    if (rib && i % 2 === 0) {
      ctx.fillStyle = rib.c === 'rainbow' ? RAINBOW[i % RAINBOW.length] : rib.c; ctx.strokeStyle = OUT; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(mx - 6, my - 2); ctx.lineTo(mx - 13, my - 7); ctx.lineTo(mx - 13, my + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx - 6, my - 2); ctx.lineTo(mx + 1, my - 7); ctx.lineTo(mx + 1, my + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  // head
  ctx.save(); ctx.translate(30, -42); ctx.rotate(0.62);
  ctx.beginPath(); ctx.moveTo(-14, -10); ctx.quadraticCurveTo(-2, -16, 30, -10); ctx.quadraticCurveTo(42, -6, 40, 6); ctx.quadraticCurveTo(36, 16, 20, 14); ctx.quadraticCurveTo(-6, 14, -14, 6); ctx.closePath();
  ctx.fillStyle = coat; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  // muzzle
  ell(ctx, 32, 2, 10, 10); ctx.fillStyle = shade(coat, 0.78); ctx.fill();
  if (b.marks === 'blaze') { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(-4, -12); ctx.quadraticCurveTo(14, -12, 30, -8); ctx.lineTo(30, -2); ctx.quadraticCurveTo(14, -6, -4, -6); ctx.closePath(); ctx.fill(); }
  if (b.marks === 'star') star(ctx, 0, -8, 5, '#FFFFFF', null, 5, 0.45);
  ctx.fillStyle = OUT; ell(ctx, 36, 0, 2, 2.6); ctx.fill();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(30, 8, 5, 0.3, Math.PI - 0.6); ctx.stroke();
  // eye (closes in a happy curve when loved)
  const blink = (t % 4.3) < 0.13;
  if (love > 0.5 || blink) { ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(4, -2, 4.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  else { ctx.fillStyle = '#fff'; ell(ctx, 4, -3, 5, 5.5); ctx.fill(); ctx.fillStyle = OUT; ell(ctx, 5, -3, 3.4, 4); ctx.fill(); ctx.fillStyle = '#fff'; ell(ctx, 6, -5, 1.2, 1.2); ctx.fill(); }
  // ears
  ctx.fillStyle = coat; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, -9); ctx.lineTo(-14, -28); ctx.lineTo(-2, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 🦄 horn
  if (b.horn) { ctx.beginPath(); ctx.moveTo(6, -13); ctx.lineTo(4, -52); ctx.lineTo(16, -12); ctx.closePath(); ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke(); ctx.lineWidth = 2; for (let k = 1; k < 4; k++) { const yy = -13 - k * 9, hw = 5 * (1 - k / 4.2); ctx.beginPath(); ctx.moveTo(10 - hw - k * 0.5, yy + 3); ctx.lineTo(10 + hw - k * 0.5, yy - 2); ctx.stroke(); } if (Math.sin(t * 2.5) > 0.6) star(ctx, 4, -54, 4, '#FFFFFF', null, 4, 0.35); }
  // bridle
  if (tack) {
    const br = tackItem('bridle', h.tack?.bridle);
    ctx.strokeStyle = br.c; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-6, -11); ctx.lineTo(-8, 10); ctx.moveTo(22, -9); ctx.lineTo(22, 13); ctx.moveTo(-7, 0); ctx.lineTo(22, 2); ctx.stroke();
    if (br.shine && Math.sin(t * 3) > 0.4) star(ctx, 10, 1, 3, '#FFFFFF', null, 4, 0.35);
  }
  // hats
  const hat = tack && h.tack?.hat;
  if (hat === 'flowers') { ['#FF8FB1', '#FFE066', '#7FC8FF', '#FFFFFF'].forEach((c, i) => { ctx.fillStyle = c; ell(ctx, -16 + i * 6, -14 - (i % 2) * 3, 4.5, 4.5); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke(); }); }
  if (hat === 'fly') { ctx.fillStyle = '#7FD4FF'; ctx.beginPath(); ctx.moveTo(-16, -8); ctx.lineTo(-16, -30); ctx.lineTo(0, -12); ctx.closePath(); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke(); ctx.fillStyle = '#fff'; ell(ctx, -11, -18, 2, 2); ctx.fill(); }
  if (hat === 'rosette') { ctx.save(); ctx.translate(-4, 6); for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.fillStyle = i % 2 ? '#3C7BD8' : '#FFD84D'; ell(ctx, 0, -6, 3, 5); ctx.fill(); } ctx.fillStyle = '#E25C5C'; ell(ctx, 0, 0, 5, 5); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke(); ctx.restore(); }
  ctx.restore(); // head
  ctx.restore(); // neck

  // saddle pad + saddle + reins
  if (tack) {
    const pad = tackItem('pad', h.tack?.pad), sd = tackItem('saddle', h.tack?.saddle);
    ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    ctx.fillStyle = pad.c; rr(ctx, -30, -108, 42, 28, 8); ctx.fill(); ctx.stroke();
    if (pad.star) for (let i = 0; i < 3; i++) star(ctx, -22 + i * 13, -89, 3.5, '#FFE066', null, 5, 0.45);
    if (pad.heart) for (let i = 0; i < 3; i++) heart(ctx, -22 + i * 13, -91, 4, '#FF6FA8');
    ctx.fillStyle = sd.c;
    ctx.beginPath(); ctx.moveTo(-28, -104); ctx.quadraticCurveTo(-24, -118, -16, -113); ctx.quadraticCurveTo(-6, -107, 2, -113); ctx.quadraticCurveTo(10, -118, 12, -104); ctx.quadraticCurveTo(-8, -97, -28, -104); ctx.closePath(); ctx.fill(); ctx.stroke();
    // girth + stirrup
    ctx.strokeStyle = shade(sd.c.startsWith('#') ? sd.c : '#7A4E2D', 0.7); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-8, -100); ctx.lineTo(-8, -56); ctx.stroke();
    ctx.strokeStyle = '#9FA6B0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-14, -100); ctx.lineTo(-14, -74); ctx.stroke(); rr(ctx, -19, -74, 10, 6, 2); ctx.stroke();
  }

  // the rider sits in the saddle
  if (rider) {
    ctx.save(); ctx.scale(facing, 1);
    drawCharacter(ctx, rider.hero, { x: -8 * facing, y: -98 + (run ? Math.abs(Math.sin(ph)) * 3 : 0), scale: 0.74, t, anim: jump ? 'jump' : 'idle', facing, cos: rider.cos, shadow: false });
    ctx.restore();
  }
  if (bubbles) for (const q of bubbles) { ctx.globalAlpha = Math.max(0, Math.min(1, q.life)); ctx.strokeStyle = 'rgba(120,170,220,.9)'; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5; ell(ctx, q.x, q.y, q.r, q.r); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
  if (sparkle > 0) for (let i = 0; i < 6; i++) { const a = t * 2 + i; star(ctx, Math.cos(a) * 60, -90 + Math.sin(a * 1.3) * 40, 4 + sparkle * 3, '#FFF6A6', null, 4, 0.4); }
  ctx.restore();
  if (love > 0) for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; ctx.globalAlpha = 1 - k; heart(ctx, x + (70 + i * 8) * scale * facing, y - (160 + k * 50) * scale, 7, '#FF6FA8'); ctx.globalAlpha = 1; }
}

// 🏠 the stable stall behind the horse in the care screen
export function drawStall(ctx, w, h, t, groundY) {
  const g = ctx.createLinearGradient(0, 0, 0, groundY); g.addColorStop(0, '#E7C08A'); g.addColorStop(1, '#D3A066');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, groundY);
  // planks
  ctx.strokeStyle = 'rgba(120,70,30,.25)'; ctx.lineWidth = 2;
  for (let y = 30; y < groundY; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  for (let x = 0; x < w; x += 140) for (let y = 30; y < groundY; y += 72) { ctx.beginPath(); ctx.moveTo(x + (y % 144 ? 70 : 0), y); ctx.lineTo(x + (y % 144 ? 70 : 0), y + 36); ctx.stroke(); }
  // window with sky and a swaying tree
  const wx = w * 0.72, wy = groundY * 0.18, ww = Math.min(200, w * 0.2), wh = ww * 0.7;
  ctx.save(); rr(ctx, wx, wy, ww, wh, 8); ctx.clip(); ctx.fillStyle = '#9ED8FF'; ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = '#7CC95A'; ell(ctx, wx + ww * 0.7, wy + wh + 10, ww * 0.6, wh * 0.4); ctx.fill();
  ctx.fillStyle = '#5DBB63'; ell(ctx, wx + ww * 0.3 + Math.sin(t) * 3, wy + wh * 0.6, ww * 0.18, wh * 0.28); ctx.fill();
  ctx.fillStyle = '#fff'; ell(ctx, wx + ww * 0.3 + ((t * 8) % ww), wy + wh * 0.25, 14, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 8; rr(ctx, wx, wy, ww, wh, 8); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
  // horseshoe over the door for luck
  ctx.strokeStyle = '#9FA6B0'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(wx + ww / 2, wy - 22, 16, Math.PI * 0.1, Math.PI * 0.9, true); ctx.stroke();
  // floor: straw
  ctx.fillStyle = '#F2D58A'; ctx.fillRect(0, groundY, w, h - groundY);
  ctx.strokeStyle = '#D9B35A'; ctx.lineWidth = 2;
  for (let i = 0; i < 90; i++) { const sx = (i * 97) % w, sy = groundY + 8 + ((i * 53) % Math.max(10, h - groundY - 10)); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 12 - (i % 5) * 5, sy - 4); ctx.stroke(); }
}

// 🌳 rosette icon drawn on canvas (for results)
export function drawRosette(ctx, x, y, kind, r = 26) {
  const col = { gold: '#FFD84D', silver: '#D6DCE4', bronze: '#E0A070', blue: '#5BA8FF' }[kind] || '#5BA8FF';
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.fillStyle = col; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 6, r * 0.6); ctx.lineTo(s * 14, r * 2); ctx.lineTo(s * 4, r * 1.7); ctx.lineTo(0, r * 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI / 7); ell(ctx, 0, -r * 0.75, r * 0.22, r * 0.38); ctx.fill(); ctx.stroke(); }
  ell(ctx, 0, 0, r * 0.55, r * 0.55); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
  ctx.restore();
}
