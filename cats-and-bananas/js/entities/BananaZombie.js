import { OUTLINE as OUT, ell, rr } from '../core/Renderer.js';

// 🍌🧟 A banana zombie: a sleepy, droopy, green-ish banana that shuffles about at night going
// "braaains… I mean BANAAANAS". Silly, never scary. At sunrise it turns back into a happy yellow banana.
// (x, y) = feet. o.happy: 0…1 turns it yellow and smiley · o.slip: spinning on a banana peel.
export function drawBananaZombie(ctx, x, y, t, { facing = 1, scale = 1, happy = 0, slip = 0, push = 0, blocked = false } = {}) {
  const h = happy > 0.5;
  const skin = h ? '#FFE066' : '#C5DC6E', dark = h ? '#F2B731' : '#97B84E', spot = h ? '#B5823C' : '#7E9A3E', peel = h ? '#FFD23F' : '#AECB5A';
  ctx.save();
  ctx.translate(x, y);
  // shadow
  ctx.fillStyle = 'rgba(40,20,0,.16)'; ell(ctx, 0, 0, 20 * scale, 5 * scale); ctx.fill();
  ctx.scale(scale * facing, scale);
  const walk = t * 5;
  const bob = h ? -Math.abs(Math.sin(t * 9)) * 10 : Math.abs(Math.sin(walk)) * 2;
  const lean = slip ? Math.sin(t * 14) * 0.5 : push ? -0.25 : blocked ? 0.08 + Math.sin(t * 10) * 0.04 : 0.12;
  ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // stubby shuffling legs
  for (const [lx, ph] of [[-7, 0], [7, Math.PI]]) {
    const step = h ? 0 : Math.sin(walk + ph) * 4;
    ctx.fillStyle = dark; rr(ctx, lx - 4 + step, -12 + bob * 0.3, 8, 12, 4); ctx.fill(); ctx.stroke();
  }
  ctx.translate(0, -10 + bob);
  ctx.rotate(lean);
  // the banana body (a fat, bendy crescent)
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.bezierCurveTo(-20, -22, -16, -48, -4, -58);
  ctx.bezierCurveTo(4, -64, 12, -60, 14, -52);
  ctx.bezierCurveTo(18, -36, 18, -14, 12, 0);
  ctx.closePath();
  ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
  // a soft stripe and some spots
  ctx.strokeStyle = dark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-8, -6); ctx.bezierCurveTo(-12, -24, -8, -44, 2, -54); ctx.stroke();
  ctx.fillStyle = spot;
  for (const [sx, sy, r] of [[8, -10, 2.4], [-10, -18, 1.8], [11, -30, 1.6], [-4, -8, 1.4]]) { ell(ctx, sx, sy, r, r); ctx.fill(); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  // the stem on top
  ctx.fillStyle = '#8A6142'; rr(ctx, 1, -70, 7, 10, 3); ctx.fill(); ctx.stroke();
  // droopy peel flaps hanging from the top
  const flop = Math.sin(t * 3) * 0.12;
  for (const [px, ang, len] of [[-8, 0.75 + flop, 28], [12, -0.8 - flop, 26]]) {
    ctx.save(); ctx.translate(px, -56); ctx.rotate(ang + (h ? -0.85 * Math.sign(px) : 0));
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(-7, len * 0.6, -1, len); ctx.quadraticCurveTo(5, len * 0.6, 5, 0); ctx.closePath();
    ctx.fillStyle = peel; ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // arms: out in front, wobbly (zombie style) · up in the air when happy
  for (const [ay, ph] of [[-30, 0], [-24, 1.4]]) {
    const wob = Math.sin(t * 4 + ph) * 3;
    ctx.beginPath(); ctx.moveTo(8, ay);
    if (h) ctx.lineTo(32 + wob, ay - 10); else ctx.lineTo(28, ay + wob);
    ctx.lineWidth = 7; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = dark; ctx.stroke();
  }
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
  // the face
  if (h) {
    for (const ex of [0, 9]) { ctx.beginPath(); ctx.arc(ex, -40, 3, Math.PI, 0); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(5, -32, 5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,143,177,.7)'; ell(ctx, -4, -33, 3, 2); ctx.fill(); ell(ctx, 13, -33, 3, 2); ctx.fill();
  } else {
    // one big sleepy eye, one small one, heavy eyelids
    ctx.fillStyle = '#fff'; ell(ctx, -1, -41, 5.5, 6); ctx.fill(); ctx.stroke(); ell(ctx, 10, -42, 4, 4.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = OUT; ell(ctx, 0, -39.5, 2, 2); ctx.fill(); ell(ctx, 10.5, -41, 1.6, 1.6); ctx.fill();
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-1, -43.5, 6, 4, 0, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.ellipse(10, -44, 4.5, 3, 0, Math.PI, 0); ctx.fill();
    // a big "ooooh" groaning mouth
    const o = 3 + Math.abs(Math.sin(t * 2)) * 2.5;
    ctx.fillStyle = '#6B3A3A'; ell(ctx, 5, -29, 4, o); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (slip) {
    // little "whee" swirls
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - facing * (18 + i * 10), y - 8 - i * 4, 5 + i * 2, 0, Math.PI); ctx.stroke(); }
    ctx.restore();
  }
}
