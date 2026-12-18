import { drawMoonBunny, drawTwinkle } from './SpaceFolk.js';
import { drawPebble, drawPuffsheep } from './BlockFolk.js';
import { OUTLINE as OUT, ell, rr, heart, star, shade } from '../core/Renderer.js';

// Every animal friend and pet, drawn from soft shapes like the heroes.
// All draw functions take the FEET position (x, y) so they stand on the ground.

function begin(ctx, x, y, facing = 1, scale = 1, shadow = true, sw = 18) {
  ctx.save();
  ctx.translate(x, y);
  if (shadow) { ctx.fillStyle = 'rgba(40,20,0,.15)'; ell(ctx, 0, 0, sw * scale, 4 * scale); ctx.fill(); }
  ctx.scale(scale * facing, scale);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
}

function eyes(ctx, pts, r = 3, closed = false) {
  for (const [ex, ey] of pts) {
    if (closed) { ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ex, ey - 1, r * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); continue; }
    ell(ctx, ex, ey, r, r * 1.1); ctx.fillStyle = '#2A1E14'; ctx.fill();
    ell(ctx, ex + r * 0.35, ey - r * 0.4, r * 0.35, r * 0.35); ctx.fillStyle = '#fff'; ctx.fill();
  }
}

function blush(ctx, pts) {
  ctx.fillStyle = 'rgba(255,120,150,.4)';
  for (const [bx, by] of pts) { ell(ctx, bx, by, 3, 2); ctx.fill(); }
}

// 🦊 Kit the fox cub
export function drawFox(ctx, x, y, t, { facing = 1, anim = 'idle', scale = 1, sleeping = false } = {}) {
  begin(ctx, x, y, facing, scale);
  const moving = anim === 'walk' || anim === 'run';
  const ph = t * (anim === 'run' ? 18 : 11);
  ctx.translate(0, moving ? -Math.abs(Math.sin(ph)) * 3 : 0);
  // tail
  ctx.save(); ctx.translate(-14, -14); ctx.rotate(-0.5 + Math.sin(t * 4) * 0.25);
  ell(ctx, -10, 0, 13, 7); ctx.fillStyle = '#FF9F43'; ctx.fill(); ctx.stroke();
  ell(ctx, -19, 0, 5, 4.5); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.restore();
  // legs
  ctx.fillStyle = '#5A3B2A';
  for (const [lx, o] of [[-9, 0], [-3, Math.PI], [5, 0], [11, Math.PI]]) {
    const s = moving ? Math.sin(ph + o) * 3 : 0;
    rr(ctx, lx + s - 2.5, -10, 5, 10, 2.5); ctx.fill();
  }
  // body
  ell(ctx, 0, -14, 15, 9); ctx.fillStyle = '#FF9F43'; ctx.fill(); ctx.stroke();
  ell(ctx, 4, -10, 8, 4); ctx.fillStyle = '#FFF6E5'; ctx.fill();
  // head
  ctx.save(); ctx.translate(13, -24);
  for (const ex of [-6, 5]) {
    ctx.beginPath(); ctx.moveTo(ex - 5, -6); ctx.lineTo(ex, -19); ctx.lineTo(ex + 5, -6); ctx.closePath();
    ctx.fillStyle = '#FF9F43'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex - 2.5, -8); ctx.lineTo(ex, -15); ctx.lineTo(ex + 2.5, -8); ctx.closePath(); ctx.fillStyle = '#5A3B2A'; ctx.fill();
  }
  ell(ctx, 0, 0, 11, 10); ctx.fillStyle = '#FF9F43'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, 3); ctx.quadraticCurveTo(6, 2, 15, 3); ctx.quadraticCurveTo(6, 11, -2, 8); ctx.closePath();
  ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke();
  ell(ctx, 15, 3, 2.2, 2); ctx.fillStyle = '#2A1E14'; ctx.fill();
  eyes(ctx, [[1, -2], [8, -2]], 2.2, sleeping || (t % 3.3) < 0.12);
  blush(ctx, [[-3, 4]]);
  ctx.restore();
  ctx.restore();
}

// 🦀 Pinchy the crab
export function drawCrab(ctx, x, y, t, { facing = 1, anim = 'idle', scale = 1 } = {}) {
  begin(ctx, x, y, 1, scale, true, 16);
  const moving = anim === 'walk' || anim === 'run';
  const ph = t * 16;
  ctx.translate(0, moving ? -Math.abs(Math.sin(ph)) * 2 : 0);
  ctx.strokeStyle = '#D9453B'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const k = moving ? Math.sin(ph + i * 2) * 3 : 0;
    ctx.beginPath(); ctx.moveTo(s * 8, -7); ctx.lineTo(s * (16 + i * 2), -5 + i * 2 + k); ctx.lineTo(s * (18 + i * 2), 0); ctx.stroke();
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  // claws
  for (const s of [-1, 1]) {
    const wave = Math.sin(t * 5 + s) * 0.3;
    ctx.save(); ctx.translate(s * 15, -16); ctx.rotate(s * (0.5 + wave));
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -2); ctx.strokeStyle = '#D9453B'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -7, 6, 0.3 * Math.PI, 2.2 * Math.PI); ctx.lineTo(0, -7); ctx.closePath(); ctx.fillStyle = '#FF6B5E'; ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ell(ctx, 0, -10, 14, 9); ctx.fillStyle = '#FF6B5E'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(ctx, -4, -13, 5, 2.5); ctx.fill();
  // eye stalks
  for (const ex of [-5, 5]) {
    ctx.beginPath(); ctx.moveTo(ex, -16); ctx.lineTo(ex, -23); ctx.stroke();
    ell(ctx, ex, -25, 3.6, 3.6); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
    ell(ctx, ex + facing, -25, 1.8, 2); ctx.fillStyle = '#2A1E14'; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, -9, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  blush(ctx, [[-8, -8], [8, -8]]);
  ctx.restore();
}

// 🦉 Owls: little Hootie (pet) and big Professor Hoot (scale ~2, with glasses + cap)
export function drawOwl(ctx, x, y, t, { facing = 1, scale = 1, flap = false, professor = false, sleeping = false, glow = false } = {}) {
  begin(ctx, x, y, facing, scale, !flap, 13);
  if (glow) {
    const g = ctx.createRadialGradient(0, -16, 4, 0, -16, 46);
    g.addColorStop(0, 'rgba(255,240,160,.55)'); g.addColorStop(1, 'rgba(255,240,160,0)');
    ctx.fillStyle = g; ell(ctx, 0, -16, 46, 46); ctx.fill();
  }
  const body = professor ? '#A98467' : '#B79CFF';
  const belly = professor ? '#F1DEC0' : '#EDE6FF';
  // wings
  const wa = flap ? Math.sin(t * 22) * 0.9 : 0.15;
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * 11, -18); ctx.rotate(s * (0.3 + wa));
    ell(ctx, s * 4, 4, 6, 11); ctx.fillStyle = shade(body, -0.15); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // feet
  ctx.fillStyle = '#F5A623';
  for (const fx of [-5, 5]) { ell(ctx, fx, -1, 3.5, 2); ctx.fill(); }
  ell(ctx, 0, -17, 13, 16); ctx.fillStyle = body; ctx.fill(); ctx.stroke();
  ell(ctx, 0, -12, 8, 9); ctx.fillStyle = belly; ctx.fill();
  ctx.strokeStyle = 'rgba(74,59,42,.3)'; ctx.lineWidth = 1.5;
  for (const [vx, vy] of [[-3, -14], [3, -14], [0, -9], [-4, -7], [4, -7]]) { ctx.beginPath(); ctx.arc(vx, vy, 2, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke(); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  // ear tufts
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 5, -30); ctx.lineTo(s * 11, -38); ctx.lineTo(s * 12, -28); ctx.closePath(); ctx.fillStyle = body; ctx.fill(); ctx.stroke(); }
  // eye discs
  for (const ex of [-5, 5]) { ell(ctx, ex, -23, 6, 6); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke(); }
  eyes(ctx, [[-5, -23], [5, -23]], 2.8, sleeping || (t % 4) < 0.14);
  ctx.beginPath(); ctx.moveTo(-2.5, -19); ctx.lineTo(2.5, -19); ctx.lineTo(0, -15); ctx.closePath(); ctx.fillStyle = '#F5A623'; ctx.fill(); ctx.lineWidth = 1.8; ctx.stroke();
  if (professor) {
    ctx.lineWidth = 1.8;
    for (const ex of [-5, 5]) { ell(ctx, ex, -23, 7.5, 7.5); ctx.stroke(); }
    // graduation cap
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-14, -36); ctx.lineTo(0, -42); ctx.lineTo(14, -36); ctx.lineTo(0, -30); ctx.closePath(); ctx.fillStyle = '#3B2F4A'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#FFC233'; ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(10, -32); ctx.lineTo(10, -25); ctx.stroke();
  }
  ctx.restore();
}

// 🐞 Banana Bug: a yellow ladybug with brown spots
export function drawBug(ctx, x, y, t, { facing = 1, scale = 1 } = {}) {
  begin(ctx, x, y, facing, scale, false);
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  const f = Math.sin(t * 40) * 3;
  ell(ctx, -4, -14 - f, 6, 3.5, -0.4); ctx.fill(); ell(ctx, 4, -14 - f, 6, 3.5, 0.4); ctx.fill();
  ell(ctx, 0, -8, 8, 7); ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, -1); ctx.stroke();
  ctx.fillStyle = '#8A5A2B';
  for (const [sx, sy] of [[-4, -10], [4, -10], [-3, -5], [3, -5]]) { ell(ctx, sx, sy, 1.6, 1.6); ctx.fill(); }
  ell(ctx, 8, -9, 4, 4); ctx.fillStyle = '#4A3B2A'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(9, -12); ctx.lineTo(12, -17); ctx.moveTo(10, -11); ctx.lineTo(14, -14); ctx.stroke();
  ctx.restore();
}

// 🦋 Butterfly
export function drawButterfly(ctx, x, y, t, { facing = 1, scale = 1, color = '#FF8FB1' } = {}) {
  begin(ctx, x, y, facing, scale, false);
  const f = 0.35 + Math.abs(Math.sin(t * 9)) * 0.65;
  for (const s of [-1, 1]) {
    ctx.save(); ctx.scale(s * f, 1);
    ell(ctx, 7, -14, 7, 6, -0.4); ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 1.8; ctx.stroke();
    ell(ctx, 6, -6, 5, 4, 0.4); ctx.fillStyle = '#B79CFF'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ell(ctx, 8, -15, 2, 2); ctx.fill();
    ctx.restore();
  }
  rr(ctx, -1.5, -17, 3, 14, 1.5); ctx.fillStyle = '#4A3B2A'; ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(-3, -23); ctx.moveTo(0, -17); ctx.lineTo(3, -23); ctx.stroke();
  ctx.restore();
}

// 🐶 Bean the puppy
export function drawPuppy(ctx, x, y, t, { facing = 1, anim = 'idle', scale = 1, happy = false } = {}) {
  begin(ctx, x, y, facing, scale);
  const moving = anim === 'walk' || anim === 'run';
  const ph = t * 14;
  ctx.translate(0, moving ? -Math.abs(Math.sin(ph)) * 4 : happy ? -Math.abs(Math.sin(t * 9)) * 5 : 0);
  ctx.save(); ctx.translate(-13, -16); ctx.rotate(-0.8 + Math.sin(t * 14) * 0.4);
  rr(ctx, -2, -10, 4, 11, 2); ctx.fillStyle = '#F4E3C9'; ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#E9D3B0';
  for (const [lx, o] of [[-8, 0], [-2, Math.PI], [5, 0], [10, Math.PI]]) {
    const s = moving ? Math.sin(ph + o) * 3 : 0;
    rr(ctx, lx + s - 3, -10, 6, 10, 3); ctx.fill(); ctx.stroke();
  }
  ell(ctx, 0, -15, 14, 9); ctx.fillStyle = '#F4E3C9'; ctx.fill(); ctx.stroke();
  ell(ctx, -5, -17, 5, 4); ctx.fillStyle = '#B5835A'; ctx.fill();
  ctx.save(); ctx.translate(12, -26);
  ell(ctx, 0, 0, 11, 10); ctx.fillStyle = '#F4E3C9'; ctx.fill(); ctx.stroke();
  ell(ctx, -8, 2, 4.5, 9, 0.3); ctx.fillStyle = '#B5835A'; ctx.fill(); ctx.stroke();
  ell(ctx, 7, 3, 5, 4); ctx.fillStyle = '#FFF6E5'; ctx.fill();
  ell(ctx, 10, 1, 2.4, 2); ctx.fillStyle = '#2A1E14'; ctx.fill();
  eyes(ctx, [[1, -2], [7, -3]], 2.2, (t % 3) < 0.12);
  if (happy) { ctx.fillStyle = '#FF8FA3'; ell(ctx, 7, 7, 2.5, 3); ctx.fill(); }
  blush(ctx, [[-1, 4]]);
  ctx.restore();
  ctx.restore();
}

// 🐹 Pip, Dr. Peel's old hamster (sleepy until cured)
export function drawHamster(ctx, x, y, t, { facing = 1, scale = 1, sick = false, happy = false } = {}) {
  begin(ctx, x, y, facing, scale);
  ctx.translate(0, happy ? -Math.abs(Math.sin(t * 8)) * 8 : 0);
  const fur = sick ? '#E2D2BE' : '#F2B66D';
  ell(ctx, 0, -12, 15, 12); ctx.fillStyle = fur; ctx.fill(); ctx.stroke();
  ell(ctx, 2, -8, 9, 6); ctx.fillStyle = '#FFF6E5'; ctx.fill();
  for (const ex of [-7, 7]) { ell(ctx, ex, -24, 4.5, 4.5); ctx.fillStyle = fur; ctx.fill(); ctx.stroke(); ell(ctx, ex, -24, 2, 2); ctx.fillStyle = '#FFB3C7'; ctx.fill(); }
  eyes(ctx, [[-4, -15], [6, -15]], 2.3, sick || (t % 3.5) < 0.12);
  ell(ctx, 1, -10, 2, 1.6); ctx.fillStyle = '#FF8FA3'; ctx.fill();
  blush(ctx, [[-8, -10], [10, -10]]);
  if (sick) {
    ctx.fillStyle = '#9ED8FF';
    rr(ctx, -16, -8, 32, 9, 4); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// 🐢 Turtles: babies (scale .45) and Grandma Shell (scale 1.3, sun hat + glasses)
export function drawTurtle(ctx, x, y, t, { facing = 1, scale = 1, anim = 'idle', hide = false, grandma = false, swim = false } = {}) {
  begin(ctx, x, y, facing, scale, !swim, 22);
  const moving = anim === 'walk' || anim === 'run' || swim;
  const ph = t * (swim ? 6 : 10);
  if (!hide) {
    ctx.fillStyle = '#8FD694';
    for (const [lx, o] of [[-12, 0], [10, Math.PI]]) {
      const s = moving ? Math.sin(ph + o) * 3 : 0;
      ell(ctx, lx + s, -3, 5, 4); ctx.fill(); ctx.stroke();
    }
    // head
    const hb = moving ? Math.sin(ph) * 1 : Math.sin(t * 2) * 1;
    ell(ctx, 22, -12 + hb, 8, 7); ctx.fillStyle = '#8FD694'; ctx.fill(); ctx.stroke();
    eyes(ctx, [[24, -14 + hb]], 2.2, (t % 3.8) < 0.13);
    ctx.beginPath(); ctx.arc(25, -10 + hb, 3, 0.1 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    blush(ctx, [[20, -9 + hb]]);
  }
  // shell
  ctx.beginPath(); ctx.ellipse(0, -8, 19, 15, 0, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = grandma ? '#5E9C6A' : '#6FC47A'; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(74,59,42,.45)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(-5, -18); ctx.lineTo(5, -18); ctx.lineTo(8, -8); ctx.moveTo(-5, -18); ctx.lineTo(-12, -14); ctx.moveTo(5, -18); ctx.lineTo(12, -14); ctx.stroke();
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  rr(ctx, -20, -9, 40, 5, 2.5); ctx.fillStyle = '#E9E2B8'; ctx.fill(); ctx.stroke();
  if (grandma && !hide) {
    ctx.lineWidth = 1.6; ell(ctx, 24, -14, 3.8, 3.8); ctx.stroke(); ctx.lineWidth = 2.5;
    // sun hat
    ell(ctx, 22, -19, 12, 3.5); ctx.fillStyle = '#FFE3A3'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(22, -19, 7, 7, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF8FB1'; ctx.fillRect(15, -22, 14, 3);
  }
  ctx.restore();
}

// 🐦 Seagulls (Gully surfs with a bandana)
export function drawSeagull(ctx, x, y, t, { facing = 1, scale = 1, flying = false, bandana = false } = {}) {
  begin(ctx, x, y, facing, scale, !flying, 14);
  if (!flying) {
    ctx.strokeStyle = '#F5A623'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-3, -12); ctx.lineTo(-3, 0); ctx.moveTo(3, -12); ctx.lineTo(3, 0); ctx.stroke();
    ctx.strokeStyle = OUT;
  }
  ell(ctx, 0, -18, 14, 9); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-12, -20); ctx.lineTo(-22, -24); ctx.lineTo(-13, -14); ctx.closePath(); ctx.fillStyle = '#C9D6DD'; ctx.fill(); ctx.stroke();
  const wa = flying ? Math.sin(t * 10) * 0.8 : 0.1;
  ctx.save(); ctx.translate(-2, -20); ctx.rotate(-wa);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-10, -14 - (flying ? 6 : 0), -18, -4); ctx.quadraticCurveTo(-8, 2, 0, 0); ctx.closePath();
  ctx.fillStyle = '#DDE6EC'; ctx.fill(); ctx.stroke(); ctx.restore();
  ell(ctx, 12, -29, 8, 7.5); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, -30); ctx.lineTo(27, -28); ctx.lineTo(18, -25); ctx.closePath(); ctx.fillStyle = '#FFC233'; ctx.fill(); ctx.stroke();
  eyes(ctx, [[14, -31]], 2, (t % 3) < 0.12);
  if (bandana) {
    ctx.beginPath(); ctx.ellipse(12, -32, 8.5, 5, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#5BC0EB'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ell(ctx, 9, -34, 1.2, 1.2); ctx.fill(); ell(ctx, 14, -35, 1.2, 1.2); ctx.fill();
  }
  ctx.restore();
}

// 🐠 A goldfish in a round bowl
export function drawFishBowl(ctx, x, y, t, { scale = 1, bowl = true } = {}) {
  begin(ctx, x, y, 1, scale, bowl, 20);
  if (bowl) { ell(ctx, 0, -22, 22, 20); ctx.fillStyle = 'rgba(190,230,255,.55)'; ctx.fill(); ctx.stroke(); }
  const fx = Math.sin(t * 1.4) * 8, fac = Math.cos(t * 1.4) > 0 ? 1 : -1;
  ctx.save(); ctx.translate(fx, -22 + Math.sin(t * 3) * 2); ctx.scale(fac, 1);
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-13, -5); ctx.lineTo(-13, 5); ctx.closePath(); ctx.fillStyle = '#FF9F43'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
  ell(ctx, 0, 0, 8, 6); ctx.fill(); ctx.stroke();
  eyes(ctx, [[4, -1]], 1.6);
  ctx.restore();
  if (bowl) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ell(ctx, -10, -30, 3, 6, 0.4); ctx.fill(); }
  ctx.restore();
}

// 🐰 a little bunny friend (rescued in Level 5)
export function drawBunny(ctx, x, y, t, { facing = 1, scale = 1, happy = false } = {}) {
  begin(ctx, x, y, facing, scale, true, 14);
  ctx.translate(0, happy ? -Math.abs(Math.sin(t * 8)) * 7 : 0);
  for (const [ex, r] of [[-3, -0.2], [5, 0.2 + Math.sin(t * 2) * 0.08]]) {
    ell(ctx, ex, -36, 4.5, 12, r); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
    ell(ctx, ex, -35, 2, 8, r); ctx.fillStyle = '#FFB3C7'; ctx.fill();
  }
  ell(ctx, -10, -10, 5, 5); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
  ell(ctx, 0, -11, 12, 11); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
  ell(ctx, 3, -22, 10, 9); ctx.fill(); ctx.stroke();
  eyes(ctx, [[0, -23], [7, -23]], 2, (t % 3.4) < 0.12);
  ell(ctx, 4, -18, 1.8, 1.4); ctx.fillStyle = '#FF8FA3'; ctx.fill();
  blush(ctx, [[-3, -19], [10, -19]]);
  ctx.restore();
}

// 🧑‍🔬 Dr. Peel standing up (Level 5)
export function drawPeel(ctx, x, y, t, { facing = 1, scale = 1, happy = false, sleepy = false } = {}) {
  begin(ctx, x, y, facing, scale, true, 22);
  ctx.translate(0, happy ? -Math.abs(Math.sin(t * 6)) * 4 : Math.sin(t * 2) * 1);
  ctx.lineWidth = 3;
  for (const lx of [-8, 6]) { rr(ctx, lx - 4, -34, 9, 34, 4); ctx.fillStyle = '#5A6B7A'; ctx.fill(); ctx.stroke(); }
  for (const lx of [-8, 6]) { ell(ctx, lx + 3, -2, 8, 4); ctx.fillStyle = '#4A3B2A'; ctx.fill(); }
  // coat
  ctx.beginPath(); ctx.moveTo(-20, -28); ctx.quadraticCurveTo(-22, -76, 0, -80); ctx.quadraticCurveTo(22, -76, 20, -28); ctx.closePath();
  ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#C9D6DD'; ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(0, -30); ctx.stroke(); ctx.strokeStyle = OUT;
  rr(ctx, 6, -60, 9, 10, 2); ctx.fillStyle = '#7CE8A3'; ctx.fill(); ctx.stroke();
  const wave = happy ? Math.sin(t * 10) * 0.5 : 0;
  ctx.save(); ctx.translate(18, -70); ctx.rotate(0.3 - wave); rr(ctx, -4, 0, 9, 26, 4); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.translate(-18, -70); ctx.rotate(-0.3); rr(ctx, -5, 0, 9, 26, 4); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.restore();
  // head
  ctx.translate(2, -96);
  ctx.fillStyle = '#D9DDE3';
  for (const [hx, hy, r] of [[-16, -6, 9], [-10, -16, 10], [2, -20, 10], [14, -14, 9], [18, -2, 8]]) { ell(ctx, hx, hy, r, r); ctx.fill(); ctx.stroke(); }
  ell(ctx, 0, 0, 18, 17); ctx.fillStyle = '#FFD9B8'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7CE8A3';
  for (const gx of [-8, 7]) { ell(ctx, gx, -12, 6, 4.5); ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
  eyes(ctx, [[-6, 0], [7, 0]], 2.6, sleepy || (t % 3.7) < 0.12);
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(1, 7, happy ? 5 : 3.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  blush(ctx, [[-11, 5], [13, 5]]);
  ctx.restore();
}

// 🪁 a kite on a string
export function drawKite(ctx, x, y, t, { scale = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.rotate(Math.sin(t * 2) * 0.12);
  ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(16, 0); ctx.lineTo(0, 28); ctx.lineTo(-16, 0); ctx.closePath();
  ctx.fillStyle = '#FF8FB1'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 28); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke();
  ctx.fillStyle = '#FFE066'; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(16, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(74,59,42,.7)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 28);
  for (let i = 1; i <= 5; i++) ctx.lineTo(Math.sin(t * 4 + i) * 6, 28 + i * 9);
  ctx.stroke();
  ['#7CE8A3', '#5BC0EB', '#B79CFF'].forEach((c, i) => { ctx.fillStyle = c; ell(ctx, Math.sin(t * 4 + i * 2 + 2) * 6, 40 + i * 13, 3.5, 2.5); ctx.fill(); });
  ctx.restore();
}

// 👾 Blip, the friendly baby alien (Zorgax's runaway nephew)
export function drawBlip(ctx, x, y, t, { facing = 1, scale = 1, happy = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale * facing, scale);
  const bob = Math.sin(t * 4) * 2;
  ctx.fillStyle = 'rgba(0,0,0,.15)'; ell(ctx, 0, 2, 14, 4); ctx.fill();
  ctx.translate(0, bob);
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
  // little feet
  ctx.fillStyle = '#5FD45A';
  ell(ctx, -6, -2, 5, 3); ctx.fill(); ctx.stroke(); ell(ctx, 6, -2, 5, 3); ctx.fill(); ctx.stroke();
  // round body/head
  ctx.fillStyle = '#8CFF78'; ell(ctx, 0, -18, 15, 16); ctx.fill(); ctx.stroke();
  // antenna
  ctx.beginPath(); ctx.moveTo(0, -33); ctx.quadraticCurveTo(4, -42, 2 + Math.sin(t * 6) * 3, -46); ctx.stroke();
  ctx.fillStyle = '#FFE066'; ell(ctx, 2 + Math.sin(t * 6) * 3, -48, 4, 4); ctx.fill(); ctx.stroke();
  // one big cute eye
  ctx.fillStyle = '#fff'; ell(ctx, 3, -21, 8, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2B2140'; ell(ctx, 5, -21, 4.5, 5); ctx.fill();
  ctx.fillStyle = '#fff'; ell(ctx, 6.5, -23, 1.5, 1.5); ctx.fill();
  // smile + blush
  ctx.beginPath(); ctx.arc(3, -11, happy ? 5 : 3.5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(255,143,177,.6)'; ell(ctx, -8, -13, 3, 2); ctx.fill();
  ctx.restore();
}

// One place that draws any pet by id (used in levels, the Pet Den and the house).
export const PET_DRAW = {
  bug: (ctx, x, y, t, o) => drawBug(ctx, x, y, t, o),
  fox: (ctx, x, y, t, o) => drawFox(ctx, x, y, t, o),
  crab: (ctx, x, y, t, o) => drawCrab(ctx, x, y, t, o),
  owl: (ctx, x, y, t, o) => drawOwl(ctx, x, y, t, { ...o, flap: o.flying }),
  puppy: (ctx, x, y, t, o) => drawPuppy(ctx, x, y, t, o),
  butterfly: (ctx, x, y, t, o) => drawButterfly(ctx, x, y, t, o),
  blip: (ctx, x, y, t, o) => drawBlip(ctx, x, y, t, o),
  mochi: (ctx, x, y, t, o) => drawMoonBunny(ctx, x, y, t, o),
  twinkle: (ctx, x, y, t, o) => drawTwinkle(ctx, x, y, t, o),
  pebble: (ctx, x, y, t, o) => drawPebble(ctx, x, y, t, o),
  puff: (ctx, x, y, t, o) => drawPuffsheep(ctx, x, y, t, { ...o, scale: (o.scale || 1) * 0.6, color: '#FFE3F0' }),
  grumjr: (ctx, x, y, t, o) => drawPebble(ctx, x, y, t, { ...o, jr: true }),
  turbo: (ctx, x, y, t, o) => drawTurtle(ctx, x, y, t, { ...o, scale: (o.scale || 1) * 0.75, racer: true }),
};

// 🍼 pets grow up (baby → junior → grown) and can turn ✨ Golden: PetCare tells us how each one looks
let lookOf = () => null;
export function setPetLooks(fn) { lookOf = fn; }

export function drawPet(ctx, id, x, y, t, o = {}) {
  const f = PET_DRAW[id];
  const look = o.look === false ? null : lookOf(id);
  if (look && !o.sized) o = { ...o, scale: (o.scale || 1) * look.scale, golden: o.golden ?? look.golden };
  if (o.golden) {
    const g = ctx.createRadialGradient(x, y - 22 * (o.scale || 1), 2, x, y - 22 * (o.scale || 1), 46 * (o.scale || 1));
    g.addColorStop(0, 'rgba(255,215,80,.55)'); g.addColorStop(1, 'rgba(255,215,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 22 * (o.scale || 1), 46 * (o.scale || 1), 0, Math.PI * 2); ctx.fill();
  }
  if (f) f(ctx, x, y, t, o);
  if (o.golden) {
    const s = o.scale || 1;
    for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; star(ctx, x + Math.cos(a) * 26 * s, y - 24 * s + Math.sin(a) * 14 * s, 4 * s + 1, '#FFE066', null); }
  }
  if (o.love > 0) heart(ctx, x + Math.sin(t * 5) * 6, y - 40 - (1 - o.love) * 30, 6, '#FF6B8B');
}

export function sparkleAt(ctx, x, y, t) {
  if (Math.sin(t * 5 + x) > 0.4) star(ctx, x, y, 5, '#FFF3A6', null, 4, 0.35);
}
