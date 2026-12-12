import { OUTLINE as OUT, ell, rr, star, heart } from '../core/Renderer.js';
import { drawCharacter } from './Character.js';

// 🚀 Chapter 2 characters: Princess Glim, the jelly Wobblers of Planet Bloop,
// the moon bunnies, Twinkle the star, the Banana Rocket and the grumpy Gloom Crown.
// All draw functions take the FEET position (x, y), like the other critters.

function begin(ctx, x, y, facing = 1, scale = 1, shadow = true, sw = 16) {
  ctx.save();
  ctx.translate(x, y);
  if (shadow) { ctx.fillStyle = 'rgba(40,20,0,.15)'; ell(ctx, 0, 0, sw * scale, 4 * scale); ctx.fill(); }
  ctx.scale(scale * facing, scale);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
}

function cuteEye(ctx, x, y, r, closed = false, col = '#2A1E14') {
  if (closed) { ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 1, r * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); return; }
  ell(ctx, x, y, r, r * 1.15); ctx.fillStyle = col; ctx.fill();
  ell(ctx, x + r * 0.35, y - r * 0.4, r * 0.38, r * 0.38); ctx.fillStyle = '#fff'; ctx.fill();
}

// 👽💗 Princess Glim: a tiny pink alien with three eyes and a star-flower crown
export function drawGlim(ctx, x, y, t, { facing = 1, scale = 1, happy = false, sad = false, anim = 'idle' } = {}) {
  begin(ctx, x, y, facing, scale, true, 16);
  const bob = happy ? -Math.abs(Math.sin(t * 7)) * 8 : anim !== 'idle' ? -Math.abs(Math.sin(t * 10)) * 3 : Math.sin(t * 2) * 1.5;
  ctx.translate(0, bob);
  // little dress
  ctx.beginPath(); ctx.moveTo(-14, -4); ctx.quadraticCurveTo(0, -36, 14, -4); ctx.closePath(); ctx.fillStyle = '#B79CFF'; ctx.fill(); ctx.stroke();
  for (const dx of [-6, 5]) { rr(ctx, dx - 3, -6, 6, 7, 3); ctx.fillStyle = '#FF9FC6'; ctx.fill(); ctx.stroke(); }
  star(ctx, 0, -14, 4, '#FFE066', null, 5, 0.45);
  // arms
  const wave = happy ? Math.sin(t * 12) * 0.6 : 0;
  ctx.save(); ctx.translate(-10, -22); ctx.rotate(0.6 + wave); rr(ctx, -2.5, 0, 5, 12, 2.5); ctx.fillStyle = '#FF9FC6'; ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.translate(10, -22); ctx.rotate(-0.6 - (happy ? 0.8 : 0)); rr(ctx, -2.5, 0, 5, 12, 2.5); ctx.fillStyle = '#FF9FC6'; ctx.fill(); ctx.stroke(); ctx.restore();
  // big round head
  ell(ctx, 0, -46, 19, 17); ctx.fillStyle = '#FF9FC6'; ctx.fill(); ctx.stroke();
  // antenna with a glowing ball
  ctx.beginPath(); ctx.moveTo(0, -62); ctx.quadraticCurveTo(4, -72, 0 + Math.sin(t * 3) * 3, -80); ctx.stroke();
  ell(ctx, Math.sin(t * 3) * 3, -82, 4, 4); ctx.fillStyle = '#FFF3A6'; ctx.fill(); ctx.stroke();
  // star-flower crown
  for (const dx of [-11, 11]) star(ctx, dx, -61, 5, '#FFE066', OUT, 5, 0.5);
  // three eyes
  const blink = (t % 3.7) < 0.12;
  cuteEye(ctx, -8, -46, 3.4, blink); cuteEye(ctx, 8, -46, 3.4, blink); cuteEye(ctx, 0, -55, 2.8, blink);
  // mouth
  ctx.lineWidth = 2; ctx.beginPath();
  if (sad) ctx.arc(0, -33, 4, 1.15 * Math.PI, 1.85 * Math.PI); else ctx.arc(0, -39, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  if (sad) { ctx.fillStyle = '#9ED8FF'; ell(ctx, -10, -38 + (t * 20) % 10, 2, 3); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,90,140,.45)'; ell(ctx, -13, -40, 3.5, 2.2); ctx.fill(); ell(ctx, 13, -40, 3.5, 2.2); ctx.fill();
  ctx.restore();
}

// 🟣 a Wobbler: a jelly-bean person from Planet Bloop. grey = drained by the gloom
export function drawWobbler(ctx, x, y, t, { facing = 1, scale = 1, color = '#7CE8A3', grey = false, happy = false, chief = false, king = false } = {}) {
  begin(ctx, x, y, facing, scale, true, 20);
  const c = grey ? '#A9A6B5' : color;
  const sq = 1 + Math.sin(t * (happy ? 9 : 3)) * (happy ? 0.08 : 0.03);
  ctx.translate(0, happy ? -Math.abs(Math.sin(t * 9)) * 6 : 0);
  ctx.save(); ctx.scale(1 / sq, sq);
  ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(-24, -44, 0, -48); ctx.quadraticCurveTo(24, -44, 20, 0); ctx.closePath();
  ctx.globalAlpha = grey ? 1 : 0.92; ctx.fillStyle = c; ctx.fill(); ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ell(ctx, -9, -34, 5, 8, -0.4); ctx.fill();
  ctx.restore();
  // face
  const blink = (t % 4.2) < 0.12;
  cuteEye(ctx, -6, -26, 3.2, blink || grey && Math.sin(t) > 0.9); cuteEye(ctx, 7, -26, 3.2, blink);
  ctx.lineWidth = 2; ctx.beginPath();
  if (grey) ctx.arc(1, -12, 4, 1.15 * Math.PI, 1.85 * Math.PI); else ctx.arc(1, -18, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  if (chief || king) {
    // a jelly crown (king) or a feathery chief hat
    ctx.beginPath(); ctx.moveTo(-12, -46); ctx.lineTo(-12, -58); ctx.lineTo(-6, -52); ctx.lineTo(0, -62); ctx.lineTo(6, -52); ctx.lineTo(12, -58); ctx.lineTo(12, -46); ctx.closePath();
    ctx.fillStyle = king ? '#FFC233' : '#FF9FC6'; ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// 🐰🌙 a moon bunny: silver-white with a crescent on its forehead
export function drawMoonBunny(ctx, x, y, t, { facing = 1, scale = 1, happy = false, grandma = false, anim = 'idle', flying } = {}) {
  begin(ctx, x, y, facing, scale, true, 14);
  ctx.translate(0, happy || anim !== 'idle' ? -Math.abs(Math.sin(t * (happy ? 8 : 6))) * 9 : 0);
  for (const [ex, r] of [[-3, -0.25], [5, 0.25 + Math.sin(t * 2) * 0.08]]) {
    ell(ctx, ex, -36, 4.5, 13, r); ctx.fillStyle = '#EEF1FF'; ctx.fill(); ctx.stroke();
    ell(ctx, ex, -35, 2, 8, r); ctx.fillStyle = '#C8B8FF'; ctx.fill();
  }
  ell(ctx, -10, -10, 5, 5); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
  ell(ctx, 0, -11, 12, 11); ctx.fillStyle = '#EEF1FF'; ctx.fill(); ctx.stroke();
  ell(ctx, 3, -22, 10, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE066'; ctx.beginPath(); ctx.arc(3, -28, 3.5, 0.6, Math.PI * 1.6); ctx.arc(4.5, -28.5, 2.6, Math.PI * 1.6, 0.6, true); ctx.fill();
  cuteEye(ctx, 0, -22, 2, (t % 3.4) < 0.12); cuteEye(ctx, 7, -22, 2, (t % 3.4) < 0.12);
  ell(ctx, 4, -17, 1.8, 1.4); ctx.fillStyle = '#FF8FA3'; ctx.fill();
  if (grandma) {
    ctx.lineWidth = 1.5; ell(ctx, 0, -22, 3.5, 3); ctx.stroke(); ell(ctx, 7, -22, 3.5, 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.quadraticCurveTo(0, 6, 10, -4); ctx.fillStyle = '#FF9FC6'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

// ⭐ Twinkle: the lonely little star who lived inside the Gloom Crown
export function drawTwinkle(ctx, x, y, t, { scale = 1, sad = false, love = 0, flying } = {}) {
  ctx.save(); ctx.translate(x, y - 22 * scale); ctx.scale(scale, scale);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  g.addColorStop(0, 'rgba(255,243,166,.8)'); g.addColorStop(1, 'rgba(255,243,166,0)');
  ctx.fillStyle = g; ell(ctx, 0, 0, 34, 34); ctx.fill();
  ctx.rotate(Math.sin(t * 2) * 0.15);
  star(ctx, 0, 0, 16, '#FFE066', OUT, 5, 0.5);
  cuteEye(ctx, -4, -2, 2, (t % 3) < 0.12); cuteEye(ctx, 4, -2, 2, (t % 3) < 0.12);
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.beginPath();
  if (sad) ctx.arc(0, 6, 2.5, 1.15 * Math.PI, 1.85 * Math.PI); else ctx.arc(0, 2, 3, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

// 🚀 the Banana Rocket Dr. Peel built
export function drawRocket(ctx, x, y, t, { scale = 1, flame = 0, rider = null, tilt = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.rotate(tilt);
  ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  if (flame > 0) {
    for (const [c, w, l] of [['#FF6B3D', 22, 70], ['#FFC233', 14, 50], ['#FFF6C8', 7, 30]]) {
      const fl = l * flame * (0.85 + Math.random() * 0.3);
      ctx.beginPath(); ctx.moveTo(-w, 0); ctx.quadraticCurveTo(0, fl * 1.4, w, 0); ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    }
  }
  // fins
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * 26, -60); ctx.lineTo(s * 50, -4); ctx.lineTo(s * 26, -16); ctx.closePath(); ctx.fillStyle = '#FF6B8B'; ctx.fill(); ctx.stroke();
  }
  // banana-shaped body
  ctx.beginPath(); ctx.moveTo(-28, -8); ctx.quadraticCurveTo(-36, -120, 0, -176); ctx.quadraticCurveTo(36, -120, 28, -8); ctx.closePath();
  ctx.fillStyle = '#FFE066'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(230,160,40,.35)'; ctx.beginPath(); ctx.moveTo(10, -14); ctx.quadraticCurveTo(26, -110, 0, -170); ctx.quadraticCurveTo(18, -110, 2, -14); ctx.closePath(); ctx.fill();
  ell(ctx, 0, -176, 6, 5); ctx.fillStyle = '#6B4A2A'; ctx.fill(); ctx.stroke();
  rr(ctx, -30, -18, 60, 14, 6); ctx.fillStyle = '#B79CFF'; ctx.fill(); ctx.stroke();
  // window with whoever is riding
  ell(ctx, 0, -100, 20, 20); ctx.fillStyle = '#BDE6FF'; ctx.fill(); ctx.stroke();
  if (rider) {
    ctx.save(); ctx.beginPath(); ctx.arc(0, -100, 18, 0, Math.PI * 2); ctx.clip();
    drawCharacter(ctx, rider.hero, { x: 0, y: -62, scale: 0.55, t, anim: 'idle', facing: 1, cos: rider.cos });
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ell(ctx, -7, -108, 5, 3, -0.5); ctx.fill();
  star(ctx, 0, -140, 6, '#FF6B8B', null, 5, 0.45);
  ctx.restore();
}

// 👑 the Gloom Crown: a grumpy, spiky purple crown with angry little eyes
export function drawGloomCrown(ctx, x, y, t, { scale = 1, angry = 1, hurt = 0, crack = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.rotate(Math.sin(t * 3) * 0.06 + (hurt > 0 ? Math.sin(t * 50) * 0.2 * hurt : 0));
  const aura = ctx.createRadialGradient(0, -12, 4, 0, -12, 60);
  aura.addColorStop(0, 'rgba(120,40,180,.5)'); aura.addColorStop(1, 'rgba(60,0,90,0)');
  ctx.fillStyle = aura; ell(ctx, 0, -12, 60, 60); ctx.fill();
  ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-34, 0); ctx.lineTo(-38, -34); ctx.lineTo(-20, -16); ctx.lineTo(-10, -44); ctx.lineTo(0, -20); ctx.lineTo(10, -44); ctx.lineTo(20, -16); ctx.lineTo(38, -34); ctx.lineTo(34, 0); ctx.closePath();
  ctx.fillStyle = hurt > 0.5 ? '#E8C8FF' : '#5B2A86'; ctx.fill(); ctx.stroke();
  rr(ctx, -36, -6, 72, 12, 5); ctx.fillStyle = '#3A1658'; ctx.fill(); ctx.stroke();
  for (const [dx, dy] of [[-38, -36], [-10, -46], [10, -46], [38, -36]]) { ell(ctx, dx, dy, 4, 4); ctx.fillStyle = '#C86BFF'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
  // angry eyes
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * 12, -24);
    ell(ctx, 0, 0, 6, 5); ctx.fillStyle = '#FFF3A6'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
    ell(ctx, s * -1, 1, 2.2, 2.8); ctx.fillStyle = '#2A1E14'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(s * 7, -6 - angry * 2); ctx.lineTo(s * -6, -3); ctx.stroke();
    ctx.restore();
  }
  // cracks (it is breaking!)
  if (crack > 0) {
    ctx.strokeStyle = '#FFF3A6'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-4, -40); ctx.lineTo(2, -26); ctx.lineTo(-6, -14); ctx.lineTo(4, -2);
    if (crack > 0.5) { ctx.moveTo(22, -14); ctx.lineTo(14, -6); ctx.lineTo(20, 4); }
    ctx.stroke();
  }
  ctx.restore();
}

// 🦇 a gloom bat (a fluffy shadow puff with wings)
export function drawGloomBat(ctx, x, y, t, { scale = 1, hurt = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  const flap = Math.sin(t * 18) * 0.6;
  for (const s of [-1, 1]) {
    ctx.save(); ctx.scale(s, 1); ctx.rotate(flap * 0.6);
    ctx.beginPath(); ctx.moveTo(8, -2); ctx.quadraticCurveTo(26, -20, 34, -4); ctx.quadraticCurveTo(26, -6, 24, 2); ctx.quadraticCurveTo(18, -2, 14, 6); ctx.closePath();
    ctx.fillStyle = '#5B4B7A'; ctx.fill(); ctx.stroke(); ctx.restore();
  }
  ell(ctx, 0, 0, 14, 13); ctx.fillStyle = hurt > 0 ? '#C8B8FF' : '#3A2D55'; ctx.fill(); ctx.stroke();
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 5, -11); ctx.lineTo(s * 9, -19); ctx.lineTo(s * 11, -9); ctx.closePath(); ctx.fillStyle = '#3A2D55'; ctx.fill(); ctx.stroke(); }
  ell(ctx, -5, -2, 3.5, 3); ctx.fillStyle = '#FFE066'; ctx.fill(); ell(ctx, 5, -2, 3.5, 3); ctx.fill();
  ctx.fillStyle = '#2A1E14'; ell(ctx, -5, -1.5, 1.4, 2); ctx.fill(); ell(ctx, 5, -1.5, 1.4, 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-3, 5); ctx.lineTo(-1.5, 9); ctx.lineTo(0, 5); ctx.moveTo(1, 5); ctx.lineTo(2.5, 9); ctx.lineTo(4, 5); ctx.fill();
  ctx.restore();
}

// ⚫ a gloom blob: a grey goo that slurps up colour
export function drawGloomBlob(ctx, x, y, t, { scale = 1, hurt = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  const w = Math.sin(t * 6) * 2;
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2, r = 16 + Math.sin(a * 3 + t * 5) * 3;
    ctx.lineTo(Math.cos(a) * (r + w), Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fillStyle = hurt > 0 ? '#D8D0F0' : '#55506A'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ell(ctx, -5, -3, 4, 4.5); ctx.fill(); ell(ctx, 5, -3, 4, 4.5); ctx.fill();
  ctx.fillStyle = '#2A1E14'; ell(ctx, -4.5, -2, 2, 2.5); ctx.fill(); ell(ctx, 5.5, -2, 2, 2.5); ctx.fill();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-5, 7); ctx.quadraticCurveTo(0, 4, 5, 7); ctx.stroke();
  ctx.restore();
}

// ⛈️ the Gloom King: the crown's storm-cloud form, with a frown and the crown on top
export function drawGloomKing(ctx, x, y, t, { scale = 1, hurt = 0, eyeGlow = 0, sad = 0, crack = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
  const aura = ctx.createRadialGradient(0, 0, 20, 0, 0, 200);
  aura.addColorStop(0, sad ? 'rgba(150,170,255,.3)' : 'rgba(90,20,140,.45)'); aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura; ell(ctx, 0, 0, 200, 170); ctx.fill();
  const puffs = [[-90, 10, 56], [-40, -30, 66], [30, -34, 70], [92, 6, 58], [0, 26, 74], [-60, 40, 46], [64, 42, 46]];
  for (const [px, py, r] of puffs) { ell(ctx, px + Math.sin(t * 2 + px) * 3, py, r, r * 0.86); ctx.fillStyle = hurt > 0.5 ? '#B8A8E0' : sad ? '#7C7AA8' : '#3C2E5E'; ctx.fill(); ctx.stroke(); }
  for (const [px, py, r] of puffs) { ell(ctx, px + Math.sin(t * 2 + px) * 3, py + 2, r - 4, r * 0.86 - 4); ctx.fillStyle = hurt > 0.5 ? '#B8A8E0' : sad ? '#7C7AA8' : '#3C2E5E'; ctx.fill(); }
  // eyes (the weak spot!)
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * 40, -4);
    ell(ctx, 0, 0, 20, sad ? 18 : 14); ctx.fillStyle = '#FFF3A6'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    if (eyeGlow > 0) { ctx.fillStyle = `rgba(255,120,255,${eyeGlow * 0.6})`; ell(ctx, 0, 0, 26, 20); ctx.fill(); }
    ell(ctx, s * -3, 3, 7, 8); ctx.fillStyle = '#2A1E14'; ctx.fill();
    ell(ctx, s * -1, 0, 2.5, 2.5); ctx.fillStyle = '#fff'; ctx.fill();
    if (!sad) { ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(s * 24, -20); ctx.lineTo(s * -16, -10); ctx.stroke(); }
    else { ctx.fillStyle = '#9ED8FF'; ell(ctx, s * 10, 22 + (t * 30) % 20, 4, 6); ctx.fill(); }
    ctx.restore();
  }
  ctx.lineWidth = 5; ctx.beginPath();
  if (sad) ctx.arc(0, 52, 18, 1.15 * Math.PI, 1.85 * Math.PI); else ctx.arc(0, 60, 24, 1.2 * Math.PI, 1.8 * Math.PI);
  ctx.stroke();
  ctx.restore();
  drawGloomCrown(ctx, x, y - 82 * scale, t, { scale: scale * 1.3, hurt, crack, angry: sad ? 0 : 1 });
}

// little hearts for happy moments
export function hearts(ctx, x, y, t, n = 3) {
  for (let i = 0; i < n; i++) heart(ctx, x + (i - (n - 1) / 2) * 16, y - ((t * 30 + i * 12) % 30), 6, '#FF6B8B');
}
