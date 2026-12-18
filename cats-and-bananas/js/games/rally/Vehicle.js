// 🏁 Drawing the rally cars (all drawn with code in the game's soft, outlined style),
// with your hero in the driver's seat and your pet riding along on the back.
import { drawCharacter } from '../../entities/Character.js';
import { drawPet } from '../../entities/Critters.js';
import { HERO_SCALE } from './Specs.js';
import { drawDoodleCar } from '../doodle/DoodleArt.js';

const OUT = '#3B2A1E';

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function fillStroke(ctx, fill, lw = 3) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke(); }
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.max(0, Math.min(255, Math.round(c + (k < 0 ? c * k : (255 - c) * k))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// one wheel: tyre, tread and a spinning hub
export function drawWheel(ctx, x, y, r, spin, def) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(spin);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); fillStroke(ctx, '#3A3340');
  ctx.strokeStyle = '#5B5363'; ctx.lineWidth = 3;
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4)); ctx.lineTo(Math.cos(a) * (r - 1), Math.sin(a) * (r - 1)); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); fillStroke(ctx, def.trim, 2.5);
  ctx.strokeStyle = shade(def.trim, -0.35); ctx.lineWidth = 2.5;
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); fillStroke(ctx, '#FFF3C4', 2);
  ctx.restore();
}

// the parts of the car drawn BEHIND the driver (roll bars, canopies, rocket nozzles)
function drawBack(ctx, def, w, h, t, o) {
  const c = def.color, tr = def.trim;
  switch (def.id) {
    case 'buggy':
      ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-w * 0.32, -h / 2); ctx.lineTo(-w * 0.28, -h / 2 - 40); ctx.lineTo(-w * 0.05, -h / 2 - 40); ctx.lineTo(-w * 0.02, -h / 2); ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = tr; ctx.stroke();
      break;
    case 'jeep':
      // spare tyre and a windscreen frame
      ctx.beginPath(); ctx.arc(-w / 2 - 6, -h * 0.1, 13, 0, Math.PI * 2); fillStroke(ctx, '#3A3340');
      ctx.beginPath(); ctx.arc(-w / 2 - 6, -h * 0.1, 6, 0, Math.PI * 2); fillStroke(ctx, tr, 2);
      break;
    case 'tuktuk':
      ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-w * 0.42, -h / 2); ctx.lineTo(-w * 0.42, -h / 2 - 50); ctx.moveTo(w * 0.18, -h / 2); ctx.lineTo(w * 0.18, -h / 2 - 50); ctx.stroke();
      break;
    case 'truck':
      for (const x of [-w * 0.4, -w * 0.32]) { rr(ctx, x, -h / 2 - 26, 7, 28, 3); fillStroke(ctx, '#B9B4C4', 2.5); }
      if (o.gas) for (let i = 0; i < 3; i++) { const k = (t * 2 + i / 3) % 1; ctx.fillStyle = `rgba(120,110,130,${0.4 * (1 - k)})`; ctx.beginPath(); ctx.arc(-w * 0.36 - k * 26, -h / 2 - 30 - k * 30, 5 + k * 9, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'rover':
      ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-w * 0.42, -h / 2); ctx.lineTo(-w * 0.46, -h / 2 - 46); ctx.stroke();
      ctx.beginPath(); ctx.arc(-w * 0.46, -h / 2 - 48, 5 + Math.sin(t * 6) * 1, 0, Math.PI * 2); fillStroke(ctx, Math.sin(t * 6) > 0 ? '#FF6B5E' : '#FFD84D', 2);
      // dish
      ctx.save(); ctx.translate(w * 0.3, -h / 2 - 14); ctx.rotate(-0.5 + Math.sin(t) * 0.2);
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI); fillStroke(ctx, '#EDEAF7', 2.5); ctx.restore();
      break;
    case 'moto':
      // handlebars and a little number plate
      ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(w * 0.28, -h / 2); ctx.lineTo(w * 0.36, -h / 2 - 30); ctx.lineTo(w * 0.24, -h / 2 - 34); ctx.stroke();
      break;
    case 'monster':
      // a roll cage
      ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-w * 0.34, -h / 2); ctx.lineTo(-w * 0.3, -h / 2 - 44); ctx.lineTo(w * 0.02, -h / 2 - 44); ctx.lineTo(w * 0.08, -h / 2); ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = tr; ctx.stroke();
      break;
    case 'supercar':
      // a big rear wing
      ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-w * 0.42, -h / 2); ctx.lineTo(-w * 0.44, -h / 2 - 16); ctx.stroke();
      rr(ctx, -w * 0.56, -h / 2 - 22, 34, 8, 3); fillStroke(ctx, tr, 2.5);
      break;
    case 'rocket': {
      rr(ctx, -w / 2 - 14, -h * 0.35, 18, h * 0.7, 6); fillStroke(ctx, '#B9B4C4', 2.5);
      if (o.boost) {
        const L = 40 + Math.sin(t * 50) * 10;
        ctx.beginPath(); ctx.moveTo(-w / 2 - 14, -h * 0.28); ctx.quadraticCurveTo(-w / 2 - 14 - L, 0, -w / 2 - 14, h * 0.28); ctx.fillStyle = '#FFB347'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(-w / 2 - 14, -h * 0.15); ctx.quadraticCurveTo(-w / 2 - 14 - L * 0.6, 0, -w / 2 - 14, h * 0.15); ctx.fillStyle = '#FFF3A6'; ctx.fill();
      }
      break;
    }
  }
}

// the body panel, drawn IN FRONT of the driver's legs
function drawBody(ctx, def, w, h, t) {
  const c = def.color, tr = def.trim;
  switch (def.id) {
    case 'doodle':
      drawDoodleCar(ctx, def);
      break;
    case 'buggy': {
      ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 4); ctx.lineTo(w * 0.18, -h / 2 + 4); ctx.quadraticCurveTo(w / 2 + 6, -h / 2 + 2, w / 2, h / 2 - 4); ctx.lineTo(-w / 2 + 6, h / 2); ctx.quadraticCurveTo(-w / 2 - 4, 0, -w / 2, -h / 2 + 4); ctx.closePath();
      fillStroke(ctx, c);
      // banana stripe
      ctx.save(); ctx.clip(); ctx.fillStyle = tr; ctx.beginPath(); ctx.ellipse(w * 0.12, 4, 30, 6, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.arc(w / 2 - 2, -2, 5, 0, Math.PI * 2); fillStroke(ctx, '#FFF7C9', 2);
      break;
    }
    case 'jeep': {
      rr(ctx, -w / 2, -h / 2, w, h, 9); fillStroke(ctx, c);
      // windscreen
      ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(w * 0.15, -h / 2); ctx.lineTo(w * 0.08, -h / 2 - 28); ctx.stroke();
      ctx.fillStyle = 'rgba(200,235,255,.6)'; ctx.beginPath(); ctx.moveTo(w * 0.15, -h / 2); ctx.lineTo(w * 0.08, -h / 2 - 28); ctx.lineTo(w * 0.13, -h / 2 - 28); ctx.lineTo(w * 0.2, -h / 2); ctx.fill();
      // paw print
      ctx.fillStyle = tr;
      ctx.beginPath(); ctx.ellipse(w * 0.3, 4, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
      for (const [dx, dy] of [[-8, -7], [-2, -10], [5, -10], [10, -6]]) { ctx.beginPath(); ctx.arc(w * 0.3 + dx, 4 + dy, 2.8, 0, Math.PI * 2); ctx.fill(); }
      rr(ctx, -w / 2 + 6, -h / 2 + 4, w - 12, 5, 2); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
      break;
    }
    case 'tuktuk': {
      ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 2); ctx.lineTo(w * 0.25, -h / 2 + 2); ctx.quadraticCurveTo(w / 2 + 4, -h / 2, w / 2, h / 2 - 2); ctx.lineTo(-w / 2 + 4, h / 2); ctx.closePath();
      fillStroke(ctx, c);
      // canopy
      ctx.beginPath(); ctx.moveTo(-w * 0.5, -h / 2 - 50); ctx.quadraticCurveTo(-w * 0.12, -h / 2 - 66, w * 0.26, -h / 2 - 50); ctx.lineTo(w * 0.22, -h / 2 - 44); ctx.lineTo(-w * 0.46, -h / 2 - 44); ctx.closePath();
      fillStroke(ctx, tr);
      ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 0; i < 5; i++) ctx.fillRect(-w * 0.5 + i * 16, -h / 2 - 70, 7, 30); ctx.restore();
      ctx.beginPath(); ctx.arc(w / 2 - 4, -4, 4.5, 0, Math.PI * 2); fillStroke(ctx, '#FFF7C9', 2);
      break;
    }
    case 'truck': {
      rr(ctx, -w / 2, -h / 2, w, h, 8); fillStroke(ctx, c);
      // flames
      ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 8); ctx.clip();
      ctx.fillStyle = '#FFB347';
      ctx.beginPath(); ctx.moveTo(w / 2, -h / 2 + 8);
      for (let i = 0; i < 5; i++) { const x = w / 2 - 20 - i * 18; ctx.quadraticCurveTo(x + 6, -h / 2 + 2, x, -h / 2 + 12 + (i % 2) * 6); }
      ctx.lineTo(w / 2 - 110, h / 2); ctx.lineTo(w / 2, h / 2); ctx.closePath(); ctx.fill();
      ctx.restore(); rr(ctx, -w / 2, -h / 2, w, h, 8); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.beginPath(); ctx.arc(w / 2 - 6, -h / 2 + 9, 5, 0, Math.PI * 2); fillStroke(ctx, '#FFF7C9', 2);
      break;
    }
    case 'rover': {
      rr(ctx, -w / 2, -h / 2 + 4, w, h - 8, 6); fillStroke(ctx, c);
      // solar panel
      ctx.save(); ctx.translate(-w * 0.18, -h / 2 + 2);
      rr(ctx, -26, -6, 34, 6, 1); fillStroke(ctx, '#5B7BD9', 2);
      ctx.restore();
      ctx.fillStyle = tr; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(w * 0.08 + i * 10, 2, 3, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'moto': {
      ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 4); ctx.quadraticCurveTo(-w * 0.1, -h / 2 - 8, w * 0.3, -h / 2 + 2); ctx.lineTo(w / 2, h / 2 - 6); ctx.lineTo(-w * 0.2, h / 2); ctx.closePath();
      fillStroke(ctx, c);
      ctx.fillStyle = tr; ctx.beginPath(); ctx.moveTo(-w * 0.1, -h / 2 + 2); ctx.lineTo(w * 0.15, -h / 2 + 2); ctx.lineTo(w * 0.02, h / 2 - 4); ctx.closePath(); ctx.fill();
      // a little paw on the tank
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-w * 0.18, 0, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w / 2 - 6, -2, 4, 0, Math.PI * 2); fillStroke(ctx, '#FFF7C9', 2);
      break;
    }
    case 'monster': {
      rr(ctx, -w / 2, -h / 2, w, h, 10); fillStroke(ctx, c);
      // cat ears on the roof and whiskers on the nose
      for (const ex of [-w * 0.24, w * 0.0]) { ctx.beginPath(); ctx.moveTo(ex - 12, -h / 2 + 2); ctx.lineTo(ex, -h / 2 - 20); ctx.lineTo(ex + 12, -h / 2 + 2); ctx.closePath(); fillStroke(ctx, c, 3); ctx.beginPath(); ctx.moveTo(ex - 5, -h / 2); ctx.lineTo(ex, -h / 2 - 11); ctx.lineTo(ex + 5, -h / 2); ctx.closePath(); ctx.fillStyle = '#FF8FB1'; ctx.fill(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 2; for (const dy of [-4, 2, 8]) { ctx.beginPath(); ctx.moveTo(w / 2 - 16, dy); ctx.lineTo(w / 2 + 8, dy - 3 + (dy > 0 ? 4 : 0)); ctx.stroke(); }
      ctx.fillStyle = '#FF8FB1'; ctx.beginPath(); ctx.arc(w / 2 - 10, 0, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tr; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-w * 0.3 + i * 22, h * 0.15, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); }   // stripes
      break;
    }
    case 'supercar': {
      ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 2); ctx.lineTo(-w * 0.1, -h / 2); ctx.quadraticCurveTo(w * 0.1, -h / 2 - 14, w * 0.25, -h / 2 + 2); ctx.quadraticCurveTo(w / 2 + 10, -h / 2 + 6, w / 2 + 6, h / 2 - 4); ctx.lineTo(-w / 2 + 4, h / 2); ctx.closePath();
      fillStroke(ctx, c);
      ctx.fillStyle = 'rgba(80,140,200,.65)'; ctx.beginPath(); ctx.moveTo(w * 0.02, -h / 2 - 2); ctx.quadraticCurveTo(w * 0.12, -h / 2 - 11, w * 0.22, -h / 2 + 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = tr; ctx.fillRect(-w / 2 + 6, -2, w - 14, 5);   // racing stripe
      ctx.fillStyle = OUT; ctx.font = 'bold 10px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🍌', -w * 0.2, 6);
      ctx.beginPath(); ctx.arc(w / 2 + 1, -1, 4, 0, Math.PI * 2); fillStroke(ctx, '#FFF7C9', 2);
      break;
    }
    case 'rocket': {
      ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w * 0.2, -h / 2); ctx.quadraticCurveTo(w / 2 + 14, -2, w / 2 + 14, 0); ctx.quadraticCurveTo(w / 2 + 14, 2, w * 0.2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath();
      fillStroke(ctx, c);
      ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(w * 0.25, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.fillStyle = tr; ctx.font = 'bold 11px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('1', w * 0.25, 1);
      // fins
      ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -h / 2); ctx.lineTo(-w / 2 - 4, -h / 2 - 16); ctx.lineTo(-w / 2 + 22, -h / 2); ctx.closePath(); fillStroke(ctx, tr, 2.5);
      break;
    }
  }
}

// draw the whole car. o: { hero, cos, pet, t, gas, boost, dizzy }
export function drawCar(ctx, car, def, o = {}) {
  const S = car.spec, w = S.w, h = S.h, t = o.t || 0;
  // suspension struts (world space, from mount to wheel)
  const cs = Math.cos(car.a), sn = Math.sin(car.a);
  ctx.lineCap = 'round';
  for (const wh of car.wheels) {
    const mx = car.x + wh.lx * cs - wh.ly * sn, my = car.y + wh.lx * sn + wh.ly * cs;
    ctx.lineWidth = 7; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(wh.x, wh.y); ctx.stroke();
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#C9C4D6'; ctx.stroke();
  }
  ctx.save();
  ctx.translate(car.x, car.y); ctx.rotate(car.a);
  ctx.lineJoin = 'round';
  drawBack(ctx, def, w, h, t, o);
  // pet on the back
  if (o.pet) { try { drawPet(ctx, o.pet, -w / 2 + 18, -h / 2 + 4, t, { scale: 0.5, facing: 1 }); } catch { /* unknown pet */ } }
  // the driver
  if (o.hero) drawCharacter(ctx, o.hero, { x: S.seat[0], y: S.seat[1], scale: HERO_SCALE, facing: 1, anim: 'idle', t, cos: o.cos || {}, shadow: false });
  drawBody(ctx, def, w, h, t);
  if (o.dizzy) {
    const hx = S.head.lx, hy = S.head.ly - 20;
    for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; ctx.font = '14px serif'; ctx.textAlign = 'center'; ctx.fillText('⭐', hx + Math.cos(a) * 18, hy + Math.sin(a) * 6); }
  }
  ctx.restore();
  for (const wh of car.wheels) drawWheel(ctx, wh.x, wh.y, wh.r, wh.spin, def);
}

// a parked car for the garage preview, drawn without physics
export function drawCarPreview(ctx, def, x, y, o = {}) {
  const fake = {
    x, y, a: 0, spec: { ...def, seat: o.seat, head: o.head },
    wheels: def.wheels.map(wd => ({ ...wd, x: x + wd.lx, y: y + wd.ly + def.rest, spin: (o.t || 0) * (o.spin || 0) })),
  };
  drawCar(ctx, fake, def, o);
}
