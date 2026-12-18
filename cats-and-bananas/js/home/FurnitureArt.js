// 🎨 Home designer: every piece of furniture, drawn in code. Each drawer draws with its
// bottom-centre at (0, 0) at scale 1 (sizes match the w and h in Furniture.js).
// o.t = time, o.on = it's being used right now (lamps glow, the TV plays, the swing swings…)
import { OUTLINE as OUT, ell, rr, fillStroke, star, heart, shade } from '../core/Renderer.js';

const B = (c, x, y, w, h, r, fill, lw = 3) => { rr(c, x, y, w, h, r); fillStroke(c, fill, OUT, lw); };
const E = (c, x, y, rx, ry, fill, lw = 3) => { ell(c, x, y, rx, ry); fillStroke(c, fill, OUT, lw); };
const leg = (c, x, h, col = '#8A5A3B', w = 8) => B(c, x - w / 2, -h, w, h, 3, col);
const glow = (c, x, y, r, col = 'rgba(255,230,120,') => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col + '0.55)'); g.addColorStop(1, col + '0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
};
const flower = (c, x, y, r, col) => {
  c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i * 1.2566; ell(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.8, r * 0.8); c.fill(); }
  c.fillStyle = '#FFE14D'; ell(c, x, y, r * 0.7, r * 0.7); c.fill();
};
// little truck-art border of triangles and dots
const truckTrim = (c, x, y, w, cols = ['#FF5E8A', '#2EC4B6', '#FFD23F']) => {
  for (let i = 0; i * 12 < w; i++) { c.fillStyle = cols[i % 3]; c.beginPath(); c.moveTo(x + i * 12, y); c.lineTo(x + i * 12 + 6, y + 8); c.lineTo(x + i * 12 + 12, y); c.fill(); }
};

export const ART = {
  // ---------- 🧸 cosy ----------
  bed(c, o) {
    B(c, -75, -75, 16, 75, 6, '#B97A4B'); B(c, 59, -55, 16, 55, 6, '#B97A4B');
    B(c, -64, -42, 128, 30, 8, '#FFFFFF'); B(c, -20, -46, 84, 34, 10, '#7FC8FF');
    c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 4; i++) { ell(c, -6 + i * 20, -30, 4, 4); c.fill(); }
    B(c, -60, -56, 38, 18, 9, '#FFF6E8');
    leg(c, -64, 12); leg(c, 64, 12);
    if (o.on) zzz(c, -40, -70, o.t);
  },
  sofa(c) {
    B(c, -72, -72, 144, 44, 16, '#FF8FB1'); B(c, -76, -46, 26, 40, 10, '#FF6F9A'); B(c, 50, -46, 26, 40, 10, '#FF6F9A');
    B(c, -52, -40, 50, 24, 8, '#FFB3C7'); B(c, 2, -40, 50, 24, 8, '#FFB3C7');
    leg(c, -60, 8, '#6B4A30', 7); leg(c, 60, 8, '#6B4A30', 7);
  },
  plant(c, o) {
    c.save(); c.translate(0, -30); c.rotate(Math.sin(o.t * 1.5) * 0.04);
    for (const [a, l] of [[-0.9, 40], [-0.4, 52], [0.1, 48], [0.6, 44], [1.0, 34]]) {
      c.save(); c.rotate(a); ell(c, 0, -l / 2, 8, l / 2); fillStroke(c, '#5BB84A', OUT, 2.5); c.restore();
    }
    c.restore();
    B(c, -20, -32, 40, 32, 6, '#E8784A');
  },
  painting(c) {
    B(c, -40, -62, 80, 62, 4, '#C98B3F', 4);
    c.fillStyle = '#9ED8FF'; c.fillRect(-32, -54, 64, 46);
    c.fillStyle = '#7FD17A'; c.beginPath(); c.moveTo(-32, -8); c.quadraticCurveTo(-6, -34, 32, -14); c.lineTo(32, -8); c.fill();
    c.fillStyle = '#FFD23F'; ell(c, 16, -40, 7, 7); c.fill();
  },
  teddy(c, o) {
    const s = o.on ? 1 + Math.sin(o.t * 12) * 0.05 : 1;
    c.save(); c.scale(s, 1 / s);
    E(c, -16, -46, 9, 9, '#C68A55'); E(c, 16, -46, 9, 9, '#C68A55');
    E(c, 0, -20, 22, 20, '#C68A55'); E(c, 0, -42, 18, 16, '#C68A55');
    E(c, 0, -37, 8, 6, '#F2D3A8', 2); c.fillStyle = OUT; ell(c, -6, -45, 2.5, 2.5); c.fill(); ell(c, 6, -45, 2.5, 2.5); c.fill(); ell(c, 0, -39, 2.5, 2, 0); c.fill();
    E(c, 0, -18, 10, 9, '#F2D3A8', 2);
    c.restore();
    if (o.on) heart(c, 18, -62 - (o.t * 30) % 20, 8, '#FF5E8A');
  },
  piano(c, o) {
    B(c, -60, -95, 120, 72, 8, '#3B2F4A');
    B(c, -56, -48, 112, 16, 3, '#FFFFFF', 2);
    c.fillStyle = OUT; for (let i = 0; i < 9; i++) if (i % 7 !== 2 && i % 7 !== 6) c.fillRect(-48 + i * 12, -48, 6, 9);
    leg(c, -50, 25, '#3B2F4A'); leg(c, 50, 25, '#3B2F4A');
    if (o.on) { c.font = '20px sans-serif'; c.textAlign = 'center'; c.fillText('🎵', 30 + Math.sin(o.t * 5) * 8, -104 - (o.t * 40) % 25); }
  },
  books(c) {
    B(c, -40, -125, 80, 125, 5, '#A86E3F');
    const cols = ['#FF5E6C', '#5BC0FF', '#FFD23F', '#7FD17A', '#B79CFF', '#FF9F43'];
    for (let s = 0; s < 3; s++) {
      const y = -118 + s * 38;
      c.fillStyle = '#8A5A2B'; c.fillRect(-34, y + 32, 68, 5);
      for (let i = 0; i < 6; i++) { B(c, -32 + i * 11, y + 6 + (i % 2) * 4, 9, 26 - (i % 2) * 4, 2, cols[(i + s * 2) % 6], 1.5); }
    }
  },
  balloons(c, o) {
    const cols = ['#FF5E6C', '#5BC0FF', '#FFD23F'];
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 18, y = -100 - (i === 1 ? 18 : 0) + Math.sin(o.t * 2 + i) * 4;
      c.strokeStyle = OUT; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(x * 0.5, y * 0.5, x, y + 20); c.stroke();
      E(c, x, y, 15, 19, cols[i]);
      c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, x - 5, y - 6, 4, 6); c.fill();
    }
    E(c, 0, -3, 6, 3, '#B97A4B', 2);
  },
  lamp(c, o) {
    if (o.lit) glow(c, 0, -95, 70);
    B(c, -3, -86, 6, 80, 3, '#8A8FA0'); E(c, 0, -4, 18, 5, '#8A8FA0');
    star(c, 0, -98, 18, o.lit ? '#FFF27A' : '#FFD23F');
  },
  aquarium(c, o) {
    B(c, -48, -85, 96, 64, 8, 'rgba(150,220,255,.8)');
    c.fillStyle = '#F2D08A'; c.fillRect(-44, -32, 88, 8);
    for (let i = 0; i < 2; i++) {
      const fx = Math.sin(o.t * 0.8 + i * 3) * 30, fy = -62 + i * 14, d = Math.cos(o.t * 0.8 + i * 3) > 0 ? 1 : -1;
      c.save(); c.translate(fx, fy); c.scale(d, 1); E(c, 0, 0, 9, 6, i ? '#FF9F43' : '#FFD23F', 2);
      c.fillStyle = i ? '#FF9F43' : '#FFD23F'; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-15, -5); c.lineTo(-15, 5); c.fill(); c.restore();
    }
    c.fillStyle = '#5BB84A'; ell(c, -30, -38, 4, 12); c.fill(); ell(c, 34, -36, 3, 9); c.fill();
    B(c, -50, -24, 100, 24, 5, '#A86E3F');
  },
  clock(c, o) {
    c.fillStyle = '#8A5A2B'; c.beginPath(); c.moveTo(-28, -50); c.lineTo(0, -75); c.lineTo(28, -50); c.closePath(); fillStroke(c, '#8A5A2B');
    B(c, -22, -52, 44, 44, 4, '#C98B3F');
    E(c, 0, -30, 14, 14, '#FFF6E8', 2);
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -40); c.moveTo(0, -30); c.lineTo(7, -30); c.stroke();
    const sw = Math.sin(o.t * 3) * 0.3; c.save(); c.translate(0, -8); c.rotate(sw); c.fillStyle = '#FFD23F'; c.fillRect(-1, 0, 2, 16); E(c, 0, 18, 5, 5, '#FFD23F', 2); c.restore();
    if (o.on) { E(c, 0, -60, 7, 6, '#FFE14D', 2); c.fillStyle = '#FF9F43'; c.beginPath(); c.moveTo(6, -60); c.lineTo(12, -58); c.lineTo(6, -56); c.fill(); }
  },
  cake(c) {
    B(c, -24, -22, 48, 20, 5, '#FFB3C7'); B(c, -18, -38, 36, 17, 5, '#FFF6E8');
    c.fillStyle = '#FF5E6C'; ell(c, 0, -42, 4, 4); c.fill();
    E(c, 0, -2, 28, 4, '#FFFFFF', 2);
  },
  armchair(c) {
    B(c, -34, -75, 68, 50, 14, '#5BC0FF'); B(c, -38, -44, 16, 36, 7, '#3FA8E8'); B(c, 22, -44, 16, 36, 7, '#3FA8E8');
    B(c, -24, -38, 48, 22, 7, '#8FD6FF'); leg(c, -28, 9, '#6B4A30', 7); leg(c, 28, 9, '#6B4A30', 7);
  },
  rugRound(c) { E(c, 0, 0, 84, 20, '#FF8FB1'); c.strokeStyle = '#FFE3EE'; c.lineWidth = 3; ell(c, 0, 0, 62, 14); c.stroke(); ell(c, 0, 0, 36, 8); c.stroke(); },
  tv(c, o) {
    B(c, -50, -40, 100, 40, 6, '#A86E3F');
    B(c, -54, -95, 108, 58, 8, '#2B2E3A');
    if (o.on) {
      const hue = (o.t * 60) % 360; c.fillStyle = `hsl(${hue},80%,70%)`; c.fillRect(-46, -87, 92, 42);
      c.font = '24px sans-serif'; c.textAlign = 'center'; c.fillText(['🐱', '🍌', '🚀', '🦄'][Math.floor(o.t) % 4], 0, -58);
    } else { c.fillStyle = '#3E4A5E'; c.fillRect(-46, -87, 92, 42); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(-40, -84, 30, 36); }
  },
  beanbag(c) { E(c, 0, -20, 32, 22, '#FFD23F'); c.fillStyle = 'rgba(255,255,255,.35)'; ell(c, -10, -30, 10, 5); c.fill(); },
  toybox(c, o) {
    if (o.on) { c.font = '20px sans-serif'; c.textAlign = 'center'; c.fillText('🧸', -14, -60 - Math.abs(Math.sin(o.t * 4)) * 10); c.fillText('🚂', 14, -56); }
    B(c, -37, -48, 74, 48, 6, '#7FD17A'); B(c, -40, -56, 80, 12, 5, '#5BB84A');
    star(c, 0, -26, 10, '#FFD23F');
  },
  wardrobe(c) {
    B(c, -42, -145, 84, 140, 6, '#C98B3F');
    c.strokeStyle = OUT; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -140); c.lineTo(0, -10); c.stroke();
    E(c, -6, -75, 3, 3, '#FFD23F', 2); E(c, 6, -75, 3, 3, '#FFD23F', 2);
    leg(c, -34, 6, '#8A5A2B'); leg(c, 34, 6, '#8A5A2B');
  },
  window(c, o) {
    E(c, 0, -36, 36, 36, '#C98B3F', 4); ell(c, 0, -36, 28, 28);
    const sky = o.night ? '#2B2E5A' : '#9ED8FF'; c.fillStyle = sky; c.fill();
    if (o.night) { star(c, 10, -46, 5, '#FFE14D', null); c.fillStyle = '#FFF6C9'; ell(c, -10, -30, 7, 7); c.fill(); }
    else { c.fillStyle = '#fff'; ell(c, -8, -32, 10, 5); c.fill(); ell(c, 2, -35, 8, 5); c.fill(); }
    c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(-28, -36); c.lineTo(28, -36); c.moveTo(0, -64); c.lineTo(0, -8); c.stroke();
  },
  fairy(c, o) {
    c.strokeStyle = '#5A6B4A'; c.lineWidth = 2; c.beginPath(); c.moveTo(-85, -30);
    for (let i = 1; i <= 4; i++) c.quadraticCurveTo(-85 + i * 42.5 - 21, -6, -85 + i * 42.5, -30);
    c.stroke();
    const cols = ['#FF5E6C', '#FFD23F', '#5BC0FF', '#7FD17A'];
    for (let i = 0; i < 12; i++) {
      const x = -80 + i * 14.5, seg = ((x + 85) % 42.5) / 42.5, y = -30 + Math.sin(seg * Math.PI) * 18;
      const on = o.lit && Math.sin(o.t * 4 + i) > -0.3;
      if (on) glow(c, x, y + 4, 12, 'rgba(255,240,150,');
      E(c, x, y + 4, 3.5, 5, on ? cols[i % 4] : shade(cols[i % 4], -0.3), 1.5);
    }
  },
  // ---------- 🍳 kitchen ----------
  fridge(c) {
    B(c, -36, -145, 72, 145, 10, '#E8F4FF');
    c.strokeStyle = OUT; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-36, -95); c.lineTo(36, -95); c.stroke();
    B(c, 22, -135, 6, 26, 3, '#B9C6D6', 2); B(c, 22, -85, 6, 30, 3, '#B9C6D6', 2);
    c.font = '14px sans-serif'; c.textAlign = 'center'; c.fillText('🍌', -16, -112); c.fillText('⭐', -6, -70);
  },
  stove(c, o) {
    B(c, -41, -92, 82, 92, 6, '#F4F4F4');
    B(c, -32, -60, 64, 44, 5, '#3E4A5E');
    for (const x of [-20, 20]) E(c, x, -86, 12, 4, o.on ? '#FF7A3D' : '#3E4A5E', 2);
    if (o.on) { c.font = '18px sans-serif'; c.textAlign = 'center'; c.fillText('🍳', 20, -92); c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, -20, -100 - (o.t * 20) % 20, 6, 4); c.fill(); }
    for (let i = 0; i < 3; i++) E(c, -20 + i * 20, -70, 3, 3, '#FFD23F', 1.5);
  },
  kTable(c) { B(c, -62, -62, 124, 12, 5, '#E8B07A'); leg(c, -52, 52, '#A86E3F'); leg(c, 52, 52, '#A86E3F'); c.fillStyle = '#FF5E6C'; for (let i = 0; i < 6; i++) c.fillRect(-58 + i * 20, -58, 10, 4); },
  kChair(c) { B(c, -18, -75, 8, 75, 3, '#A86E3F'); B(c, -20, -38, 40, 9, 4, '#E8B07A'); leg(c, 15, 30, '#A86E3F', 6); B(c, -18, -75, 30, 9, 3, '#E8B07A'); },
  sink(c, o) {
    B(c, -41, -70, 82, 70, 6, '#FFFFFF'); B(c, -44, -78, 88, 12, 4, '#9ED8C8');
    c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(14, -78); c.lineTo(14, -92); c.lineTo(0, -92); c.stroke();
    c.strokeStyle = '#B9C6D6'; c.lineWidth = 3; c.stroke();
    if (o.on) { c.fillStyle = '#7FD6FF'; c.fillRect(-2, -90, 4, 12); for (let i = 0; i < 3; i++) { ell(c, -10 + i * 10, -82 - ((o.t * 30 + i * 7) % 12), 3, 3); c.fill(); } }
    B(c, -16, -48, 32, 24, 4, '#E8F4FF', 2);
  },
  fruitBowl(c) {
    c.font = '20px sans-serif'; c.textAlign = 'center'; c.fillText('🍎', -12, -18); c.fillText('🍌', 10, -20); c.fillText('🍊', 0, -26);
    c.beginPath(); c.moveTo(-25, -18); c.quadraticCurveTo(0, 8, 25, -18); c.closePath(); fillStroke(c, '#7FC8FF');
  },
  pans(c) {
    c.fillStyle = '#8A5A2B'; c.fillRect(-52, -52, 104, 6); c.strokeStyle = OUT; c.lineWidth = 2; c.strokeRect(-52, -52, 104, 6);
    for (const [x, r, col] of [[-30, 14, '#3E4A5E'], [0, 18, '#C98B3F'], [32, 12, '#FF5E6C']]) {
      c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(x, -46); c.lineTo(x, -40 + 0); c.stroke();
      B(c, x - 3, -40, 6, 14, 2, '#8A5A2B', 2); E(c, x, -26 + r * 0.6, r, r, col);
    }
  },
  // ---------- 🛺 Lahore ----------
  charpai(c) {
    B(c, -78, -42, 156, 12, 4, '#C98B3F');
    c.strokeStyle = '#FFE9B8'; c.lineWidth = 2; for (let i = -70; i < 72; i += 9) { c.beginPath(); c.moveTo(i, -40); c.lineTo(i + 6, -32); c.stroke(); }
    for (const x of [-70, 70]) B(c, x - 6, -48, 12, 48, 4, '#E8784A');
    truckTrim(c, -64, -30, 128);
  },
  truckChest(c) {
    B(c, -46, -62, 92, 62, 6, '#2EC4B6');
    truckTrim(c, -42, -58, 84);
    flower(c, -20, -26, 6, '#FF5E8A'); flower(c, 20, -26, 6, '#FFD23F');
    c.fillStyle = '#FF5E8A'; for (let i = 0; i < 5; i++) { ell(c, -32 + i * 16, -8, 3, 3); c.fill(); }
    B(c, -6, -46, 12, 10, 2, '#FFD23F', 2);
  },
  lantern(c, o) {
    if (o.lit) glow(c, 0, -34, 55, 'rgba(255,190,90,');
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -75); c.lineTo(0, -60); c.stroke();
    c.beginPath(); c.moveTo(-14, -60); c.lineTo(14, -60); c.lineTo(20, -30); c.lineTo(0, -6); c.lineTo(-20, -30); c.closePath(); fillStroke(c, '#D9A441');
    c.fillStyle = o.lit ? '#FFE38A' : '#A87A2E'; for (let i = -1; i <= 1; i++) { ell(c, i * 9, -34, 3, 6); c.fill(); }
  },
  jharokha(c) {
    c.beginPath(); c.moveTo(-41, 0); c.lineTo(-41, -60); c.quadraticCurveTo(-41, -95, 0, -95); c.quadraticCurveTo(41, -95, 41, -60); c.lineTo(41, 0); c.closePath(); fillStroke(c, '#A86E3F', OUT, 4);
    c.beginPath(); c.moveTo(-30, -8); c.lineTo(-30, -58); c.quadraticCurveTo(-30, -84, 0, -84); c.quadraticCurveTo(30, -84, 30, -58); c.lineTo(30, -8); c.closePath(); fillStroke(c, '#CDEBFF', OUT, 2);
    c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-20, -70, 6, 40);
    c.fillStyle = '#FFD23F'; for (let i = 0; i < 7; i++) { ell(c, -36 + i * 12, -2, 3, 3); c.fill(); }
  },
  kiteWall(c, o) {
    c.save(); c.translate(0, -50); c.rotate(Math.sin(o.t) * 0.05);
    c.beginPath(); c.moveTo(0, -30); c.lineTo(26, 0); c.lineTo(0, 30); c.lineTo(-26, 0); c.closePath(); fillStroke(c, '#FF5E8A');
    c.fillStyle = '#FFD23F'; c.beginPath(); c.moveTo(0, -30); c.lineTo(26, 0); c.lineTo(0, 0); c.fill();
    c.fillStyle = '#2EC4B6'; c.beginPath(); c.moveTo(0, 30); c.lineTo(-26, 0); c.lineTo(0, 0); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 30); c.quadraticCurveTo(10, 40, 0, 48); c.stroke();
    c.restore();
  },
  gaoTakia(c) {
    B(c, -58, -18, 116, 18, 8, '#FF5E8A');
    for (const x of [-34, 0, 34]) { B(c, x - 17, -42, 34, 26, 12, ['#FFD23F', '#2EC4B6', '#FF9F43'][(x / 34 + 1) | 0]); }
    truckTrim(c, -54, -14, 108, ['#FFD23F', '#FFFFFF', '#2EC4B6']);
  },
  chaiSet(c, o) {
    B(c, -27, -10, 54, 8, 3, '#D9A441', 2);
    c.beginPath(); c.moveTo(-14, -10); c.lineTo(-10, -32); c.lineTo(6, -32); c.lineTo(10, -10); c.closePath(); fillStroke(c, '#2EC4B6');
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(10, -26); c.quadraticCurveTo(20, -30, 18, -20); c.stroke();
    B(c, 14, -20, 10, 10, 3, '#FFFFFF', 2);
    if (o.on || Math.sin(o.t) > 0.7) { c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, -2, -38 - (o.t * 12) % 10, 4, 3); c.fill(); }
  },
  rickToy(c, o) {
    const b = o.on ? Math.abs(Math.sin(o.t * 8)) * 3 : 0;
    c.save(); c.translate(0, -b);
    B(c, -30, -42, 50, 32, 10, '#3FAE5A'); B(c, -30, -46, 54, 10, 5, '#FFD23F');
    B(c, 16, -30, 16, 18, 4, '#3FAE5A'); truckTrim(c, -26, -18, 40);
    c.restore();
    for (const x of [-20, 24, 10]) E(c, x, -8, 7, 7, '#3E4A5E', 2);
  },
  // ---------- 🥐 Paris ----------
  bistro(c) { E(c, 0, -70, 34, 8, '#FFFFFF'); c.strokeStyle = '#3E4A5E'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -64); c.lineTo(0, -4); c.stroke(); E(c, 0, -3, 18, 4, '#3E4A5E', 2); c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText('☕', -10, -76); },
  bistroChair(c) {
    c.strokeStyle = '#3E4A5E'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-16, 0); c.lineTo(-14, -36); c.moveTo(16, 0); c.lineTo(14, -36); c.moveTo(-14, -36); c.lineTo(-16, -74); c.stroke();
    B(c, -18, -40, 36, 7, 3, '#E8B07A', 2);
    c.beginPath(); c.arc(-4, -62, 12, Math.PI * 0.9, Math.PI * 2.1); c.stroke();
  },
  eiffel(c) {
    c.strokeStyle = OUT; c.lineWidth = 3; c.fillStyle = '#A88B6A';
    c.beginPath(); c.moveTo(-24, 0); c.quadraticCurveTo(-8, -50, -3, -125); c.lineTo(3, -125); c.quadraticCurveTo(8, -50, 24, 0); c.lineTo(14, 0); c.quadraticCurveTo(0, -24, -14, 0); c.closePath(); c.fill(); c.stroke();
    c.fillRect(-14, -50, 28, 5); c.strokeRect(-14, -50, 28, 5); c.fillRect(-8, -88, 16, 4);
    B(c, -26, -4, 52, 6, 2, '#5A4636', 2);
  },
  poster(c) {
    B(c, -31, -82, 62, 82, 3, '#FFF6E8');
    c.fillStyle = '#5BC0FF'; c.fillRect(-25, -76, 50, 50);
    c.fillStyle = '#3E4A5E'; c.beginPath(); c.moveTo(-10, -28); c.lineTo(0, -70); c.lineTo(10, -28); c.fill();
    c.fillStyle = '#FF5E6C'; c.font = '700 11px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('PARIS', 0, -10);
  },
  croissant(c, o) {
    B(c, -32, -50, 64, 50, 5, '#FFE3B8');
    c.fillStyle = '#FF5E6C'; for (let i = 0; i < 4; i++) c.fillRect(-36 + i * 18, -85, 9, 14);
    c.fillStyle = '#FFFFFF'; for (let i = 0; i < 4; i++) c.fillRect(-27 + i * 18, -85, 9, 14);
    c.strokeStyle = OUT; c.lineWidth = 2.5; c.strokeRect(-36, -85, 72, 14);
    c.font = '18px sans-serif'; c.textAlign = 'center'; c.fillText('🥐', -12, -54 + (o.on ? -4 : 0)); c.fillText('🥖', 12, -54);
  },
  accordion(c, o) {
    const sq = o.on ? Math.sin(o.t * 6) * 6 : 0;
    B(c, -27, -46, 14, 44, 3, '#FF5E6C'); B(c, 13, -46, 14, 44, 3, '#FF5E6C');
    c.fillStyle = '#FFF6E8'; c.strokeStyle = OUT; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const x = -13 + i * (26 + sq) / 4; c.beginPath(); c.moveTo(x, -44); c.lineTo(x + 3, -24); c.lineTo(x, -4); c.stroke(); }
    if (o.on) { c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText('🎶', 0, -58 - (o.t * 30) % 15); }
  },
  // ---------- 🚌 London ----------
  phoneBox(c, o) {
    B(c, -31, -150, 62, 150, 5, '#E8362C'); B(c, -34, -156, 68, 12, 4, '#C82A22');
    c.fillStyle = '#CDEBFF'; for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) c.fillRect(-22 + k * 23, -132 + r * 22, 20, 18);
    c.fillStyle = '#FFFFFF'; c.font = '700 9px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('PHONE', 0, -146);
    if (o.on) { c.font = '18px sans-serif'; c.fillText('📞', 0, -168 - Math.abs(Math.sin(o.t * 10)) * 4); }
  },
  busToy(c) {
    B(c, -42, -48, 84, 40, 8, '#E8362C');
    c.fillStyle = '#CDEBFF'; for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) c.fillRect(-34 + k * 18, -44 + r * 16, 13, 10);
    for (const x of [-26, 26]) E(c, x, -8, 7, 7, '#3E4A5E', 2);
  },
  bigClock(c, o) {
    B(c, -36, -72, 72, 72, 6, '#D9B98A', 4); E(c, 0, -36, 26, 26, '#FFF6E8');
    c.strokeStyle = OUT; c.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(Math.cos(a) * 20, -36 + Math.sin(a) * 20); c.lineTo(Math.cos(a) * 24, -36 + Math.sin(a) * 24); c.stroke(); }
    const m = o.t * 0.5; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -36); c.lineTo(Math.sin(m) * 18, -36 - Math.cos(m) * 18); c.moveTo(0, -36); c.lineTo(Math.sin(m / 12) * 11, -36 - Math.cos(m / 12) * 11); c.stroke();
  },
  umbrella(c) {
    B(c, -17, -40, 34, 40, 6, '#3E4A5E');
    for (const [x, col] of [[-6, '#FF5E6C'], [6, '#FFD23F']]) { c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(x, -38); c.lineTo(x, -80); c.stroke(); c.beginPath(); c.moveTo(x, -84); c.quadraticCurveTo(x + 10, -80, x + 4, -66); c.lineTo(x - 4, -66); c.closePath(); fillStroke(c, col, OUT, 2); }
  },
  teaSet(c) {
    E(c, -10, -18, 16, 14, '#FFFFFF'); c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(6, -20); c.lineTo(16, -28); c.stroke();
    E(c, -10, -33, 6, 3, '#5BC0FF', 2); flower(c, -10, -18, 3, '#5BC0FF');
    B(c, 14, -14, 12, 12, 3, '#FFFFFF', 2); E(c, 0, -3, 28, 4, '#FFFFFF', 2);
  },
  guardBear(c) {
    B(c, -14, -88, 28, 34, 8, '#2B2E3A');
    E(c, 0, -50, 15, 12, '#C68A55'); E(c, 0, -26, 17, 22, '#E8362C'); c.fillStyle = '#FFD23F'; for (let i = 0; i < 3; i++) { ell(c, 0, -38 + i * 9, 2.5, 2.5); c.fill(); }
    c.fillStyle = OUT; ell(c, -5, -52, 2, 2); c.fill(); ell(c, 5, -52, 2, 2); c.fill();
    B(c, -14, -6, 10, 6, 2, '#2B2E3A', 2); B(c, 4, -6, 10, 6, 2, '#2B2E3A', 2);
  },
  // ---------- 🏖️ beach ----------
  deckChair(c) {
    c.strokeStyle = '#A86E3F'; c.lineWidth = 5; c.beginPath(); c.moveTo(-30, 0); c.lineTo(20, -58); c.moveTo(30, 0); c.lineTo(-10, -28); c.stroke();
    c.save(); c.beginPath(); c.moveTo(-26, -6); c.lineTo(22, -56); c.lineTo(32, -48); c.lineTo(-8, -6); c.closePath(); c.clip();
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#FFFFFF' : '#5BC0FF'; c.fillRect(-30 + i * 8, -60, 8, 60); }
    c.restore(); c.strokeStyle = OUT; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-26, -6); c.lineTo(22, -56); c.lineTo(32, -48); c.lineTo(-8, -6); c.closePath(); c.stroke();
  },
  surfboard(c) {
    c.beginPath(); c.ellipse(0, -72, 18, 72, 0.08, 0, Math.PI * 2); fillStroke(c, '#FF9F43');
    c.fillStyle = '#FFFFFF'; c.fillRect(-3, -140, 6, 136); c.fillStyle = '#2EC4B6'; ell(c, 0, -100, 8, 8); c.fill();
  },
  palmPot(c, o) {
    c.strokeStyle = '#A86E3F'; c.lineWidth = 8; c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(8, -80, -2, -120); c.stroke();
    c.save(); c.translate(-2, -120); c.rotate(Math.sin(o.t) * 0.05);
    for (let i = 0; i < 6; i++) { c.save(); c.rotate(-1.4 + i * 0.55); ell(c, 24, 0, 26, 7); fillStroke(c, '#3FAE5A', OUT, 2); c.restore(); }
    c.restore();
    B(c, -24, -32, 48, 32, 6, '#E8784A');
  },
  shellLamp(c, o) {
    if (o.lit) glow(c, 0, -40, 50, 'rgba(255,200,220,');
    B(c, -3, -30, 6, 26, 2, '#F2D3A8', 2); E(c, 0, -4, 16, 4, '#F2D3A8', 2);
    c.beginPath(); c.moveTo(-22, -32); c.quadraticCurveTo(0, -80, 22, -32); c.closePath(); fillStroke(c, o.lit ? '#FFE3EE' : '#FFC2D4');
    c.strokeStyle = OUT; c.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 4, -34); c.lineTo(i * 8, -58); c.stroke(); }
  },
  hammock(c, o) {
    for (const x of [-72, 72]) B(c, x - 5, -85, 10, 85, 4, '#A86E3F');
    const sw = Math.sin(o.t * 1.5) * (o.on ? 6 : 2);
    c.beginPath(); c.moveTo(-68, -70); c.quadraticCurveTo(sw, -10, 68, -70); c.quadraticCurveTo(sw, -26, -68, -70); fillStroke(c, '#FFD23F');
    c.strokeStyle = '#FF5E8A'; c.lineWidth = 3; c.beginPath(); c.moveTo(-50, -56); c.quadraticCurveTo(sw, -18, 50, -56); c.stroke();
    if (o.on) zzz(c, 0, -60, o.t);
  },
  // ---------- 🚀 space ----------
  rocketBed(c, o) {
    c.beginPath(); c.moveTo(-82, -12); c.lineTo(-82, -80); c.quadraticCurveTo(-82, -112, -60, -112); c.lineTo(48, -112); c.quadraticCurveTo(84, -100, 84, -56); c.quadraticCurveTo(84, -12, 48, -12); c.closePath(); fillStroke(c, '#E8F4FF');
    B(c, -70, -58, 132, 26, 8, '#5BC0FF'); B(c, -66, -72, 36, 16, 8, '#FFFFFF');
    E(c, 46, -88, 12, 12, '#7FD6FF'); c.fillStyle = '#FF5E6C'; c.beginPath(); c.moveTo(-82, -30); c.lineTo(-100, -6); c.lineTo(-82, -12); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    c.fillStyle = o.on ? '#FFB13D' : '#FF7A3D'; ell(c, -92, -60, 8 + Math.sin(o.t * 20) * 2, 6); c.fill();
    leg(c, -60, 12, '#8A8FA0'); leg(c, 60, 12, '#8A8FA0');
    if (o.on) zzz(c, -40, -96, o.t);
  },
  planetLamp(c, o) {
    if (o.lit) glow(c, 0, -70, 60, 'rgba(180,160,255,');
    B(c, -3, -54, 6, 50, 3, '#8A8FA0'); E(c, 0, -4, 16, 5, '#8A8FA0', 2);
    E(c, 0, -72, 18, 18, o.lit ? '#D4C4FF' : '#B79CFF');
    c.save(); c.translate(0, -72); c.rotate(-0.3); c.strokeStyle = '#FFD23F'; c.lineWidth = 4; ell(c, 0, 0, 28, 6); c.stroke(); c.restore();
  },
  telescope(c, o) {
    c.strokeStyle = '#3E4A5E'; c.lineWidth = 4; c.beginPath(); c.moveTo(-20, 0); c.lineTo(0, -50); c.lineTo(20, 0); c.moveTo(0, -50); c.lineTo(0, 0); c.stroke();
    c.save(); c.translate(0, -60); c.rotate(-0.6 + (o.on ? Math.sin(o.t) * 0.15 : 0)); B(c, -30, -10, 66, 20, 6, '#5BC0FF'); B(c, 32, -13, 10, 26, 3, '#3E4A5E'); c.restore();
    if (o.on) star(c, 28, -100, 7, '#FFE14D');
  },
  robot(c, o) {
    const d = o.on ? Math.sin(o.t * 10) * 0.2 : 0;
    c.save(); c.rotate(d);
    B(c, -20, -50, 40, 40, 8, '#B9C6D6'); B(c, -16, -82, 32, 28, 8, '#D6E2EF');
    c.fillStyle = o.on && Math.sin(o.t * 6) > 0 ? '#7FFFD4' : '#5BC0FF'; ell(c, -7, -68, 4, 4); c.fill(); ell(c, 7, -68, 4, 4); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -82); c.lineTo(0, -92); c.stroke(); E(c, 0, -94, 4, 4, '#FF5E6C', 2);
    B(c, -8, -40, 16, 10, 3, '#FFD23F', 2);
    c.restore();
    B(c, -16, -12, 12, 12, 3, '#8A8FA0', 2); B(c, 4, -12, 12, 12, 3, '#8A8FA0', 2);
  },
  starRug(c) { E(c, 0, 0, 87, 20, '#2B2E5A'); for (let i = 0; i < 7; i++) star(c, -66 + i * 22, (i % 2 ? -6 : 6), 5, '#FFE14D', null); },
  moonPoster(c) { B(c, -31, -82, 62, 82, 3, '#2B2E5A'); E(c, 0, -46, 18, 18, '#FFF6C9', 2); c.fillStyle = '#E6DDB0'; ell(c, -6, -50, 4, 4); c.fill(); ell(c, 6, -40, 3, 3); c.fill(); star(c, -18, -70, 4, '#FFE14D', null); star(c, 20, -20, 3, '#FFE14D', null); },
  // ---------- 🌳 yard ----------
  fence(c) {
    c.fillStyle = '#FFFFFF'; c.strokeStyle = OUT; c.lineWidth = 2.5;
    c.fillRect(-62, -36, 124, 8); c.strokeRect(-62, -36, 124, 8); c.fillRect(-62, -18, 124, 8); c.strokeRect(-62, -18, 124, 8);
    for (let i = 0; i < 6; i++) { const x = -58 + i * 23; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -44); c.lineTo(x + 7, -52); c.lineTo(x + 14, -44); c.lineTo(x + 14, 0); c.closePath(); c.fill(); c.stroke(); }
  },
  flowerBed(c, o) {
    B(c, -52, -16, 104, 16, 6, '#8A5A2B');
    const cols = ['#FF5E8A', '#FFD23F', '#B79CFF', '#FF9F43', '#5BC0FF'];
    for (let i = 0; i < 6; i++) { const x = -42 + i * 17, sw = Math.sin(o.t * 2 + i) * 2; c.strokeStyle = '#3FAE5A'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, -14); c.lineTo(x + sw, -30); c.stroke(); flower(c, x + sw, -32, 4.5, cols[i % 5]); }
  },
  swing(c, o) {
    c.strokeStyle = '#A86E3F'; c.lineWidth = 7; c.beginPath(); c.moveTo(-60, 0); c.lineTo(-48, -130); c.lineTo(48, -130); c.lineTo(60, 0); c.stroke();
    const a = Math.sin(o.t * (o.on ? 3 : 1)) * (o.on ? 0.5 : 0.08);
    c.save(); c.translate(0, -128); c.rotate(a); c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(-16, 0); c.lineTo(-16, 95); c.moveTo(16, 0); c.lineTo(16, 95); c.stroke(); B(c, -22, 92, 44, 8, 3, '#FF5E6C'); c.restore();
  },
  slide(c) {
    B(c, -70, -110, 10, 110, 3, '#5BC0FF'); B(c, -40, -110, 10, 110, 3, '#5BC0FF');
    c.strokeStyle = OUT; c.lineWidth = 2.5; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-60, -20 - i * 20); c.lineTo(-40, -20 - i * 20); c.stroke(); }
    B(c, -72, -116, 44, 10, 3, '#FFD23F');
    c.beginPath(); c.moveTo(-30, -112); c.quadraticCurveTo(20, -90, 40, -20); c.quadraticCurveTo(50, -4, 78, -4); c.lineTo(78, 6); c.quadraticCurveTo(44, 6, 30, -18); c.quadraticCurveTo(14, -80, -30, -98); c.closePath(); fillStroke(c, '#FF5E6C');
  },
  trampoline(c, o) {
    const b = o.on ? Math.abs(Math.sin(o.t * 6)) * 5 : 0;
    for (const x of [-56, -20, 20, 56]) B(c, x - 4, -40, 8, 40, 3, '#3E4A5E');
    E(c, 0, -40 + b, 66, 12, '#2B2E3A'); c.strokeStyle = '#5BC0FF'; c.lineWidth = 6; ell(c, 0, -40, 66, 12); c.stroke();
  },
  kennel(c) {
    c.beginPath(); c.moveTo(-50, -55); c.lineTo(0, -88); c.lineTo(50, -55); c.closePath(); fillStroke(c, '#E8362C');
    B(c, -42, -58, 84, 58, 4, '#FFD23F');
    c.beginPath(); c.moveTo(-16, 0); c.lineTo(-16, -26); c.arc(0, -26, 16, Math.PI, 0); c.lineTo(16, 0); c.closePath(); fillStroke(c, '#5A4636');
    c.fillStyle = '#FFFFFF'; c.font = '700 10px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('PETS', 0, -66);
  },
  birdBath(c, o) {
    B(c, -8, -46, 16, 44, 4, '#C9C4D6'); E(c, 0, -3, 18, 5, '#C9C4D6', 2);
    c.beginPath(); c.moveTo(-28, -56); c.quadraticCurveTo(0, -36, 28, -56); c.closePath(); fillStroke(c, '#C9C4D6');
    c.fillStyle = '#7FD6FF'; ell(c, 0, -54, 22, 3); c.fill();
    if (o.on || Math.sin(o.t * 0.7) > 0.4) { c.font = '18px sans-serif'; c.textAlign = 'center'; c.fillText('🐦', 18, -60 - Math.abs(Math.sin(o.t * 5)) * 3); }
  },
  fountain(c, o) {
    E(c, 0, -14, 56, 14, '#C9C4D6'); c.fillStyle = '#7FD6FF'; ell(c, 0, -16, 46, 9); c.fill();
    B(c, -8, -70, 16, 56, 4, '#C9C4D6'); E(c, 0, -72, 22, 6, '#C9C4D6', 2);
    c.strokeStyle = 'rgba(127,214,255,.9)'; c.lineWidth = 3;
    for (let i = -1; i <= 1; i += 2) { c.beginPath(); c.moveTo(0, -80); c.quadraticCurveTo(i * 30, -110 - Math.sin(o.t * 4) * 4, i * 40, -20); c.stroke(); }
    c.fillStyle = '#BDEBFF'; for (let i = 0; i < 4; i++) { ell(c, -30 + i * 20, -18 - ((o.t * 20 + i * 5) % 8), 2.5, 2.5); c.fill(); }
  },
  tree(c, o) {
    B(c, -12, -90, 24, 90, 6, '#A86E3F');
    c.save(); c.translate(0, -125); c.rotate(Math.sin(o.t * 0.8) * 0.02);
    for (const [x, y, r] of [[-30, 10, 40], [30, 10, 40], [0, -20, 48], [0, 22, 40]]) E(c, x, y, r, r * 0.85, '#5BB84A');
    c.fillStyle = '#E8362C'; for (const [x, y] of [[-26, 0], [20, 20], [8, -30], [-6, 30], [34, -6]]) { ell(c, x, y, 6, 6); c.fill(); }
    c.restore();
  },
  bench(c) {
    B(c, -56, -58, 112, 12, 4, '#E8B07A'); B(c, -56, -30, 112, 10, 4, '#E8B07A');
    for (const x of [-46, 46]) B(c, x - 4, -58, 8, 58, 3, '#3E4A5E');
  },
  pool(c, o) {
    E(c, 0, 0, 80, 22, '#5BC0FF'); c.fillStyle = '#9EE5FF'; ell(c, 0, 1, 64, 15); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(-30 + i * 28, Math.sin(o.t * 2 + i) * 2, 10, 3, 0, 0, Math.PI); c.stroke(); }
    if (o.on) { c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText('💦', 0, -16 - (o.t * 30) % 12); }
    c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText('🦆', 30 + Math.sin(o.t) * 10, 4);
  },
  grill(c, o) {
    for (const x of [-20, 20]) B(c, x - 3, -50, 6, 50, 2, '#3E4A5E');
    c.beginPath(); c.moveTo(-30, -56); c.quadraticCurveTo(0, -30, 30, -56); c.closePath(); fillStroke(c, '#2B2E3A');
    c.strokeStyle = '#8A8FA0'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-26 + i * 13, -58); c.lineTo(-26 + i * 13, -54); c.stroke(); }
    if (o.on) { c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText('🌽', -8, -60); c.fillStyle = 'rgba(200,200,200,.6)'; ell(c, 8, -72 - (o.t * 20) % 16, 7, 5); c.fill(); }
  },
  tent(c) {
    c.beginPath(); c.moveTo(-62, 0); c.lineTo(0, -105); c.lineTo(62, 0); c.closePath(); fillStroke(c, '#FF9F43');
    c.fillStyle = '#FFD23F'; c.beginPath(); c.moveTo(-31, -52); c.lineTo(0, -105); c.lineTo(31, -52); c.fill();
    c.beginPath(); c.moveTo(-18, 0); c.lineTo(0, -46); c.lineTo(18, 0); c.closePath(); fillStroke(c, '#5A4636', OUT, 2);
    c.fillStyle = '#FF5E6C'; c.beginPath(); c.moveTo(0, -105); c.lineTo(0, -125); c.lineTo(18, -118); c.lineTo(0, -112); c.fill();
  },
  // ---------- 📖 prizes ----------
  goldKennel(c, o) {
    glow(c, 0, -60, 70, 'rgba(255,220,90,');
    c.beginPath(); c.moveTo(-58, -70); c.lineTo(0, -112); c.lineTo(58, -70); c.closePath(); fillStroke(c, '#FFC83D');
    B(c, -50, -72, 100, 72, 6, '#FFE38A');
    c.beginPath(); c.moveTo(-20, 0); c.lineTo(-20, -30); c.arc(0, -30, 20, Math.PI, 0); c.lineTo(20, 0); c.closePath(); fillStroke(c, '#B98A2E');
    star(c, 0, -88, 9, '#FFFFFF'); for (let i = 0; i < 3; i++) star(c, -40 + i * 40, -120 + Math.sin(o.t * 3 + i) * 4, 5, '#FFF6C9', null);
  },
  catTower(c, o) {
    B(c, -8, -140, 16, 140, 4, '#E8D2B0');
    c.strokeStyle = 'rgba(90,70,54,.35)'; c.lineWidth = 2; for (let y = -134; y < 0; y += 8) { c.beginPath(); c.moveTo(-8, y); c.lineTo(8, y + 4); c.stroke(); }
    B(c, -36, -18, 72, 18, 6, '#B79CFF'); B(c, -32, -78, 46, 12, 5, '#B79CFF'); B(c, -22, -150, 56, 14, 6, '#B79CFF');
    c.strokeStyle = OUT; c.lineWidth = 1.5; c.beginPath(); c.moveTo(26, -78); c.lineTo(26, -56); c.stroke(); E(c, 26, -52 + Math.sin(o.t * 3) * 2, 5, 5, '#FF5E8A', 2);
    c.font = '20px sans-serif'; c.textAlign = 'center'; c.fillText('🐱', 6, -152);
  },
  arcade(c, o) {
    B(c, -36, -150, 72, 150, 6, '#7A4FD6'); B(c, -28, -130, 56, 46, 4, '#1B1E33');
    c.fillStyle = `hsl(${(o.t * 80) % 360},90%,65%)`; c.font = '18px sans-serif'; c.textAlign = 'center'; c.fillText(['🍌', '👾', '⭐'][Math.floor(o.t * 2) % 3], 0, -98);
    B(c, -32, -78, 64, 18, 4, '#FFD23F'); E(c, -14, -69, 4, 4, '#FF5E6C', 2); E(c, 2, -69, 4, 4, '#5BC0FF', 2); E(c, 16, -69, 4, 4, '#7FD17A', 2);
    c.fillStyle = '#FFFFFF'; c.font = '700 11px Fredoka, sans-serif'; c.fillText('ARCADE', 0, -138);
  },
  chandelier(c, o) {
    glow(c, 0, -40, 90, 'rgba(255,245,200,');
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -95); c.lineTo(0, -70); c.stroke();
    c.beginPath(); c.moveTo(-50, -46); c.quadraticCurveTo(0, -20, 50, -46); c.stroke();
    E(c, 0, -60, 14, 10, '#FFD23F', 2);
    for (let i = -2; i <= 2; i++) { const x = i * 24, y = -44 + Math.abs(i) * -4 + 8; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 14); c.lineTo(x, y + 22); c.lineTo(x + 5, y + 14); c.closePath(); fillStroke(c, Math.sin(o.t * 3 + i) > 0.5 ? '#FFFFFF' : '#CDEBFF', OUT, 1.5); }
  },
  gnome(c) {
    E(c, 0, -14, 16, 14, '#5BC0FF'); E(c, 0, -30, 11, 10, '#FFD9B8', 2);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(-11, -28); c.quadraticCurveTo(0, -2, 11, -28); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(-13, -36); c.lineTo(2, -62); c.lineTo(13, -36); c.closePath(); fillStroke(c, '#E8362C');
    c.fillStyle = OUT; ell(c, -4, -32, 1.8, 1.8); c.fill(); ell(c, 4, -32, 1.8, 1.8); c.fill();
  },
  rainbowArch(c) {
    const cols = ['#FF5E6C', '#FF9F43', '#FFD23F', '#7FD17A', '#5BC0FF', '#B79CFF'];
    cols.forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 80 - i * 9, Math.PI, 0); c.stroke(); });
    for (const x of [-72, 72]) { c.fillStyle = '#FFFFFF'; ell(c, x, -6, 18, 10); c.fill(); ell(c, x + 10, -12, 12, 9); c.fill(); }
  },
  rickshaw(c, o) {
    const b = o.on ? Math.abs(Math.sin(o.t * 10)) * 2 : 0;
    c.save(); c.translate(0, -b);
    B(c, -60, -100, 100, 70, 18, '#3FAE5A'); B(c, -64, -108, 108, 16, 8, '#FFD23F');
    B(c, 30, -70, 44, 44, 10, '#3FAE5A'); B(c, 44, -66, 22, 22, 4, '#CDEBFF', 2);
    truckTrim(c, -56, -40, 92); flower(c, -40, -70, 7, '#FF5E8A'); flower(c, -12, -70, 7, '#FFD23F');
    c.fillStyle = '#FFFFFF'; c.font = '700 10px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('LAHORE', -10, -98);
    c.restore();
    for (const x of [-44, 20, 58]) E(c, x, -14, 14, 14, '#3E4A5E');
  },
  unicornRocker(c, o) {
    const r = Math.sin(o.t * (o.on ? 4 : 1)) * (o.on ? 0.15 : 0.03);
    c.save(); c.rotate(r);
    c.beginPath(); c.moveTo(-46, -6); c.quadraticCurveTo(0, 14, 46, -6); c.strokeStyle = '#FF8FB1'; c.lineWidth = 7; c.stroke();
    for (const x of [-24, 18]) B(c, x - 4, -36, 8, 32, 3, '#FFFFFF', 2);
    E(c, 0, -42, 32, 16, '#FFFFFF'); E(c, 32, -62, 13, 12, '#FFFFFF');
    c.beginPath(); c.moveTo(34, -74); c.lineTo(40, -96); c.lineTo(42, -72); c.closePath(); fillStroke(c, '#FFD23F', OUT, 2);
    c.fillStyle = '#FF8FB1'; ell(c, 20, -62, 6, 12); c.fill(); c.fillStyle = '#B79CFF'; ell(c, -30, -46, 6, 12); c.fill();
    c.fillStyle = OUT; ell(c, 36, -64, 2, 2); c.fill();
    c.restore();
  },
  trophy(c, o) {
    glow(c, 0, -50, 50);
    B(c, -18, -16, 36, 16, 3, '#8A5A2B');
    B(c, -4, -34, 8, 18, 2, '#FFC83D', 2);
    c.beginPath(); c.moveTo(-22, -78); c.lineTo(22, -78); c.quadraticCurveTo(20, -36, 0, -34); c.quadraticCurveTo(-20, -36, -22, -78); c.closePath(); fillStroke(c, '#FFC83D');
    c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.arc(-22, -64, 9, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(22, -64, 9, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
    star(c, 0, -62, 8, '#FFFFFF', null); if (Math.sin(o.t * 3) > 0.8) star(c, 16, -80, 4, '#FFFFFF', null);
  },
  starBed(c, o) {
    E(c, 0, -14, 45, 16, '#5BC0FF'); c.fillStyle = '#8FD6FF'; ell(c, 0, -18, 34, 10); c.fill();
    for (let i = 0; i < 5; i++) star(c, -32 + i * 16, -6 + (i % 2) * 4, 4, '#FFE14D', null);
    if (Math.sin(o.t * 0.8) > 0) { c.font = '700 13px Fredoka, sans-serif'; c.fillStyle = '#5BC0FF'; c.textAlign = 'center'; c.fillText('z', 18, -34 - (o.t * 10) % 10); }
  },
  tandoor(c, o) {
    c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-42, -60, -22, -82); c.lineTo(22, -82); c.quadraticCurveTo(42, -60, 34, 0); c.closePath(); fillStroke(c, '#D98A55');
    E(c, 0, -82, 22, 6, '#5A3B26', 2);
    c.strokeStyle = 'rgba(90,50,30,.35)'; c.lineWidth = 2; for (let y = -66; y < 0; y += 14) { c.beginPath(); c.moveTo(-34, y); c.quadraticCurveTo(0, y + 6, 34, y); c.stroke(); }
    c.fillStyle = 'rgba(255,140,60,.8)'; ell(c, 0, -84, 12 + Math.sin(o.t * 8) * 2, 3); c.fill();
    if (o.on) { c.font = '18px sans-serif'; c.textAlign = 'center'; c.fillText('🫓', 0, -96 - (o.t * 20) % 10); }
  },
  globe(c, o) {
    c.strokeStyle = '#C98B3F'; c.lineWidth = 4; c.beginPath(); c.arc(0, -56, 34, -0.5, Math.PI + 0.5); c.stroke();
    B(c, -4, -22, 8, 18, 2, '#C98B3F', 2); E(c, 0, -4, 20, 5, '#C98B3F', 2);
    E(c, 0, -56, 28, 28, '#5BC0FF');
    c.save(); c.beginPath(); c.arc(0, -56, 27, 0, Math.PI * 2); c.clip();
    const s = (o.t * (o.on ? 30 : 6)) % 60; c.fillStyle = '#7FD17A';
    for (const k of [-60, 0]) { ell(c, -14 + s + k, -64, 10, 8); c.fill(); ell(c, 10 + s + k, -48, 12, 7); c.fill(); ell(c, 26 + s + k, -70, 6, 5); c.fill(); }
    c.restore();
  },
};

function zzz(c, x, y, t) {
  c.font = '700 16px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#5BC0FF';
  for (let i = 0; i < 3; i++) { const k = ((t * 0.8 + i / 3) % 1); c.globalAlpha = 1 - k; c.fillText('z', x + k * 20 + i * 4, y - k * 34); }
  c.globalAlpha = 1;
}

// one item at (x, y) (its bottom-centre) at scale k
export function drawItem(c, id, x, y, k, o = {}) {
  const f = ART[id]; if (!f) return;
  c.save(); c.translate(x, y); c.scale(o.flip ? -k : k, k);
  c.lineJoin = 'round'; c.lineCap = 'round';
  try { f(c, { t: 0, ...o }); } finally { c.restore(); }
}

// a little picture for the shop buttons (fits the item into a w × h canvas)
export function itemIcon(id, size = 64) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size * 2;
  const c = cv.getContext('2d');
  return { cv, draw(it, t = 1) { c.clearRect(0, 0, cv.width, cv.height); const k = Math.min(1.6, (size * 2 - 16) / Math.max(it.w, it.h)); drawItem(c, id, size, size * 2 - 8 - (it.place === 'rug' ? it.h * k * 0.5 : 0), k, { t }); } };
}
