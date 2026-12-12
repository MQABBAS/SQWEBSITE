import { OUTLINE as OUT, ell, rr, star, heart } from '../core/Renderer.js';

// 🧱 Chapter 3 characters, drawn in code. x, y = feet. All look the way the rest of the game does:
// soft shapes, thick brown outlines, big friendly eyes.

function eyes(ctx, x, y, gap, r = 4.5, { blink = 0, look = 0, happy = false } = {}) {
  for (const s of [-1, 1]) {
    if (happy) { ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(x + s * gap, y + 1, r * 0.8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); continue; }
    ctx.fillStyle = OUT; ell(ctx, x + s * gap + look, y, r * 0.85, r * (blink ? 0.15 : 1)); ctx.fill();
    if (!blink) { ctx.fillStyle = '#fff'; ell(ctx, x + s * gap + look + 1.4, y - 1.6, r * 0.32, r * 0.32); ctx.fill(); }
  }
}
const blinkAt = t => (t % 4) > 3.86 ? 1 : 0;
function cheeks(ctx, x, y, gap) { ctx.fillStyle = 'rgba(255,120,140,.35)'; ell(ctx, x - gap, y, 5, 3); ctx.fill(); ell(ctx, x + gap, y, 5, 3); ctx.fill(); }
function smile(ctx, x, y, w = 6, open = false) {
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
  if (open) { ctx.fillStyle = '#C94761'; ctx.beginPath(); ctx.arc(x, y, w * 0.8, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke(); return; }
  ctx.beginPath(); ctx.arc(x, y - 2, w, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
}

// 🦫 Master Mortar: an old beaver builder with a hard hat and a trowel
export function drawMortar(ctx, x, y, t, { facing = 1, scale = 1, happy = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale, scale);
  const bob = Math.sin(t * 2) * 1.5;
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  // flat tail
  ctx.fillStyle = '#7A5236'; ell(ctx, -30, -10, 20, 9, -0.3); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(74,59,42,.4)'; ctx.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-42, -12 + i * 4); ctx.lineTo(-20, -8 + i * 4); ctx.stroke(); }
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  // body + overalls
  ctx.fillStyle = '#A8754C'; ell(ctx, 0, -34 + bob, 24, 30); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5B8FD6'; rr(ctx, -18, -36 + bob, 36, 30, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE066'; ell(ctx, -9, -30 + bob, 2.5, 2.5); ctx.fill(); ell(ctx, 9, -30 + bob, 2.5, 2.5); ctx.fill();
  // feet
  ctx.fillStyle = '#7A5236'; ell(ctx, -10, -3, 9, 5); ctx.fill(); ctx.stroke(); ell(ctx, 12, -3, 9, 5); ctx.fill(); ctx.stroke();
  // trowel in paw
  ctx.save(); ctx.translate(22, -42 + bob); ctx.rotate(-0.5 + Math.sin(t * 3) * 0.15);
  ctx.fillStyle = '#B07A4F'; rr(ctx, -2, -4, 4, 14, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#D9D5E6'; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-8, -18); ctx.lineTo(8, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  // head
  ctx.fillStyle = '#B98257'; ell(ctx, 2, -72 + bob, 21, 19); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#E8C9A0'; ell(ctx, 10, -64 + bob, 11, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; rr(ctx, 7, -60 + bob, 8, 7, 2); ctx.fill(); ctx.stroke();      // big front teeth
  ctx.beginPath(); ctx.moveTo(11, -60 + bob); ctx.lineTo(11, -53 + bob); ctx.stroke();
  ctx.fillStyle = OUT; ell(ctx, 16, -69 + bob, 3.5, 2.8); ctx.fill();               // nose
  eyes(ctx, 4, -77 + bob, 7, 3.6, { blink: blinkAt(t), happy });
  // bushy white eyebrows (he's old!)
  ctx.fillStyle = '#FFF6E5'; ell(ctx, -3, -84 + bob, 6, 3); ctx.fill(); ell(ctx, 11, -84 + bob, 6, 3); ctx.fill();
  // hard hat
  ctx.fillStyle = '#FFC233'; ctx.beginPath(); ctx.arc(2, -84 + bob, 19, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  rr(ctx, -22, -86 + bob, 46, 6, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE680'; rr(ctx, -2, -102 + bob, 6, 16, 3); ctx.fill();
  ctx.restore();
}

// 🤖 Pixel: a small square robot with a screen face
export function drawPixel(ctx, x, y, t, { facing = 1, scale = 1, happy = false, off = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale, scale);
  const hov = off ? 0 : Math.sin(t * 4) * 3;
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  // hover jet
  if (!off) { ctx.fillStyle = `rgba(140,240,255,${0.5 + Math.sin(t * 20) * 0.2})`; ell(ctx, 0, -6, 9, 5 + Math.sin(t * 20) * 2); ctx.fill(); }
  ctx.fillStyle = '#C4C0D2'; rr(ctx, -14, -30 + hov, 28, 20, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7FC8FF'; rr(ctx, -20, -70 + hov, 40, 38, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = off ? '#3A3550' : '#20304A'; rr(ctx, -14, -64 + hov, 28, 24, 5); ctx.fill();
  if (off) { ctx.fillStyle = '#8F8BAD'; ctx.font = '700 10px Fredoka'; ctx.textAlign = 'center'; ctx.fillText('zzz', 0, -48 + hov); }
  else if (happy) { ctx.strokeStyle = '#8CF0FF'; ctx.lineWidth = 2.5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 7 - 4, -52 + hov); ctx.lineTo(s * 7, -56 + hov); ctx.lineTo(s * 7 + 4, -52 + hov); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, -48 + hov, 5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke(); }
  else { ctx.fillStyle = '#8CF0FF'; const bl = blinkAt(t) ? 1 : 6; rr(ctx, -10, -56 + hov, 6, bl, 2); ctx.fill(); rr(ctx, 4, -56 + hov, 6, bl, 2); ctx.fill(); rr(ctx, -5, -46 + hov, 10, 2.5, 1); ctx.fill(); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -70 + hov); ctx.lineTo(0, -80 + hov); ctx.stroke();
  ctx.fillStyle = off ? '#8F8BAD' : `hsl(${(t * 120) % 360},90%,65%)`; ell(ctx, 0, -83 + hov, 4.5, 4.5); ctx.fill(); ctx.stroke();
  // little arms
  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, -24 + hov); ctx.lineTo(-22, -16 + hov + Math.sin(t * 5) * 3); ctx.moveTo(14, -24 + hov); ctx.lineTo(22, -30 + hov - Math.sin(t * 5) * 3); ctx.stroke();
  ctx.restore();
}

// 🐹 Ruby: a miner mole with a lamp helmet
export function drawRuby(ctx, x, y, t, { facing = 1, scale = 1, happy = false, baby = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale * (baby ? 0.55 : 1), scale * (baby ? 0.55 : 1));
  const bob = Math.abs(Math.sin(t * 3)) * -2;
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  ctx.fillStyle = '#6E5A7E'; ell(ctx, 0, -30 + bob, 24, 28); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#9C88AC'; ell(ctx, 2, -24 + bob, 14, 16); ctx.fill();
  // digging claws
  ctx.fillStyle = '#FFB3C7'; for (const s of [-1, 1]) { ell(ctx, s * 20, -16 + bob, 8, 6); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#FFB3C7'; ell(ctx, 20, -42 + bob, 7, 5); ctx.fill(); ctx.stroke();   // pink nose
  eyes(ctx, 2, -46 + bob, 7, 2.8, { blink: blinkAt(t + 1), happy });
  cheeks(ctx, 2, -38 + bob, 12);
  if (!baby) {
    ctx.fillStyle = '#E85D75'; ctx.beginPath(); ctx.arc(0, -54 + bob, 19, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF3A6'; ell(ctx, 8, -64 + bob, 6, 5); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 0.25 + Math.sin(t * 3) * 0.05; ctx.fillStyle = '#FFF3A6';
    ctx.beginPath(); ctx.moveTo(12, -64 + bob); ctx.lineTo(80, -90 + bob); ctx.lineTo(80, -40 + bob); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  } else { ctx.fillStyle = '#FFB3C7'; ell(ctx, -8, -56 + bob, 5, 6); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

// 🐧 Captain Gust: a puffin sky-pilot with goggles and a scarf
export function drawGust(ctx, x, y, t, { facing = 1, scale = 1, happy = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale, scale);
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  ctx.fillStyle = '#FF9F43'; ell(ctx, -8, -3, 8, 4); ctx.fill(); ctx.stroke(); ell(ctx, 8, -3, 8, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2F2F45'; ell(ctx, 0, -34, 22, 30); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ell(ctx, 5, -30, 14, 22); ctx.fill();
  // wing flap
  ctx.fillStyle = '#2F2F45'; ctx.save(); ctx.translate(-16, -38); ctx.rotate(0.4 + Math.sin(t * 6) * 0.25); ell(ctx, 0, 10, 7, 16); ctx.fill(); ctx.stroke(); ctx.restore();
  // scarf
  ctx.fillStyle = '#E85D75'; rr(ctx, -16, -60, 32, 8, 4); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(-14, -56); ctx.rotate(0.9 + Math.sin(t * 7) * 0.2); rr(ctx, -4, 0, 8, 20, 3); ctx.fill(); ctx.stroke(); ctx.restore();
  // head
  ctx.fillStyle = '#2F2F45'; ell(ctx, 2, -76, 18, 17); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ell(ctx, 7, -76, 11, 11); ctx.fill();
  ctx.fillStyle = '#FF7A45'; ctx.beginPath(); ctx.moveTo(14, -82); ctx.quadraticCurveTo(34, -76, 14, -68); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(14, -80); ctx.lineTo(24, -76); ctx.lineTo(14, -74); ctx.closePath(); ctx.fill();
  eyes(ctx, 6, -79, 0.01, 3.2, { blink: blinkAt(t + 2), happy });
  // aviator cap + goggles
  ctx.fillStyle = '#8C5A34'; ctx.beginPath(); ctx.arc(0, -84, 17, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#9ED8FF'; ell(ctx, -6, -92, 6, 5); ctx.fill(); ctx.stroke(); ell(ctx, 7, -92, 6, 5); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// 🐪 Sandy: a kind camel with a sun hat
export function drawSandy(ctx, x, y, t, { facing = 1, scale = 1, happy = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale, scale);
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  ctx.fillStyle = '#E3B778';
  for (const lx of [-26, -14, 14, 26]) { rr(ctx, lx - 4, -36, 8, 36, 4); ctx.fill(); ctx.stroke(); }
  ell(ctx, 0, -46, 36, 18); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(-8, -58, 14, Math.PI, 0); ctx.fill(); ctx.stroke();           // hump
  ctx.fillStyle = '#FF8FB1'; rr(ctx, -20, -52, 30, 10, 4); ctx.fill(); ctx.stroke();    // saddle blanket
  ctx.fillStyle = '#E3B778';
  ctx.beginPath(); ctx.moveTo(26, -52); ctx.quadraticCurveTo(46, -64, 40, -92); ctx.lineTo(52, -92); ctx.quadraticCurveTo(56, -64, 34, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
  ell(ctx, 50, -96, 15, 11); ctx.fill(); ctx.stroke();
  eyes(ctx, 50, -100, 0.01, 3, { blink: blinkAt(t + 3), happy });
  ctx.fillStyle = OUT; ell(ctx, 62, -96, 2, 1.5); ctx.fill();
  smile(ctx, 58, -88, 4);
  ctx.fillStyle = '#FFE066'; ell(ctx, 48, -108, 17, 5); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(48, -108, 9, Math.PI, 0); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FF6B8B'; ell(ctx, 56, -112, 3.5, 3.5); ctx.fill();
  ctx.restore();
}

// 💨 a Crumbler: a little grumpy dust-blob that nibbles blocks (never scary, just naughty)
export function drawCrumbler(ctx, x, y, t, { facing = 1, scale = 1, poof = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale * (1 + poof), scale * (1 + poof)); ctx.globalAlpha = 1 - poof;
  const sq = Math.sin(t * 8) * 2;
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  ctx.fillStyle = '#A79D93';
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; const r = 18 + (i % 2) * 4; ctx.lineTo(Math.cos(a) * (r + sq), -18 + Math.sin(a) * (r - sq)); }
  ctx.lineTo(20, 0); ctx.lineTo(-20, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8A8076'; ell(ctx, -6, -10, 3, 3); ctx.fill(); ell(ctx, 8, -20, 2.5, 2.5); ctx.fill();
  // grumpy eyebrows + eyes
  ctx.fillStyle = '#fff'; ell(ctx, -6, -22, 5, 5); ctx.fill(); ell(ctx, 7, -22, 5, 5); ctx.fill();
  ctx.fillStyle = OUT; ell(ctx, -5, -21, 2.4, 2.8); ctx.fill(); ell(ctx, 8, -21, 2.4, 2.8); ctx.fill();
  ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-11, -30); ctx.lineTo(-2, -27); ctx.moveTo(12, -30); ctx.lineTo(3, -27); ctx.stroke();
  ctx.beginPath(); ctx.arc(1, -10, 4, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  ctx.restore();
}

// 🗿 GRUMBLOCK: a huge rock giant made of blocks. `shards`: how many glowing shards still sit in his back.
export function drawGrumblock(ctx, x, y, t, { facing = -1, scale = 1, hurt = 0, mood = 'grumpy', shards = 0, crack = 0, stomp = 0, glow = 0, shardColor = '#FF8FC8', sit = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale, scale);
  const breath = Math.sin(t * 1.6) * 3;
  const S = 40;
  ctx.lineWidth = 3.5; ctx.strokeStyle = OUT;
  const blk = (bx, by, c = '#9A93B3') => { rr(ctx, bx, by, S - 2, S - 2, 7); ctx.fillStyle = c; ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.22)'; rr(ctx, bx + 5, by + 4, S - 16, 5, 3); ctx.fill(); };
  const tint = hurt > 0 ? '#E8C8FF' : mood === 'happy' ? '#B9B3D2' : '#9A93B3';
  const dark = hurt > 0 ? '#D9B8F0' : mood === 'happy' ? '#A8A2C4' : '#837CA0';
  // legs
  const lift = stomp > 0 ? Math.sin(stomp * Math.PI) * 24 : 0;
  blk(-80, -80 - lift, dark); blk(-80, -40 - lift, dark);
  blk(40, -80, dark); blk(40, -40, dark);
  // body: a big stack of blocks
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) blk(-80 + c * S, -240 + r * S + breath * (r / 4), (r + c) % 3 ? tint : dark);
  // the shards in his back (glowing, pulsing)
  const spots = [[-96, -210], [-98, -150], [-60, -262], [70, -250]];
  for (let i = 0; i < shards; i++) {
    const [sx, sy] = spots[i]; const p = 0.7 + Math.sin(t * 5 + i) * 0.3;
    ctx.save(); ctx.translate(sx, sy + breath); ctx.rotate(0.3 * (i % 2 ? 1 : -1));
    ctx.globalAlpha = 0.35 * p; ctx.fillStyle = shardColor; ell(ctx, 0, 0, 26 * p, 26 * p); ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(10, 0); ctx.lineTo(0, 16); ctx.lineTo(-10, 0); ctx.closePath();
    ctx.fillStyle = shardColor; ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // arms
  const sw = Math.sin(t * 1.2) * 0.12;
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s > 0 ? 82 : -82, -228 + breath); ctx.rotate(sw * s);
    blk(-20, 0, dark); blk(-20, 40, tint); blk(-24, 80, dark);
    ctx.restore();
  }
  // head
  ctx.save(); ctx.translate(0, -300 + breath);
  blk(-60, 0, tint); blk(-20, 0, tint); blk(20, 0, tint); blk(-60, -40, dark); blk(-20, -40, tint); blk(20, -40, dark);
  // face
  const happy = mood === 'happy', sad = mood === 'sad';
  ctx.fillStyle = glow > 0 ? `rgba(255,143,200,${glow})` : '#3A3550';
  for (const s of [-1, 1]) {
    if (happy) { ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(s * 22, -14, 9, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); continue; }
    ell(ctx, s * 22, -12, 9, sad ? 7 : 10); ctx.fill();
    ctx.fillStyle = sad ? '#9ED8FF' : '#FFF3A6'; ell(ctx, s * 22 + 2, -15, 3, 3); ctx.fill(); ctx.fillStyle = glow > 0 ? `rgba(255,143,200,${glow})` : '#3A3550';
  }
  ctx.lineWidth = 4; ctx.strokeStyle = OUT;
  if (!happy && !sad) { ctx.beginPath(); ctx.moveTo(-36, -30); ctx.lineTo(-12, -22); ctx.moveTo(36, -30); ctx.lineTo(12, -22); ctx.stroke(); }
  if (sad) { ctx.fillStyle = '#9ED8FF'; ell(ctx, -22, 2 + (t * 20) % 16, 3, 5); ctx.fill(); }
  ctx.beginPath();
  if (happy) ctx.arc(0, 8, 14, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (sad) ctx.arc(0, 22, 12, 1.2 * Math.PI, 1.8 * Math.PI);
  else { ctx.moveTo(-16, 14); ctx.lineTo(-6, 9); ctx.lineTo(4, 14); ctx.lineTo(16, 9); }
  ctx.stroke();
  if (happy) { ctx.fillStyle = 'rgba(255,120,140,.4)'; ell(ctx, -40, 4, 8, 5); ctx.fill(); ell(ctx, 40, 4, 8, 5); ctx.fill(); }
  ctx.restore();
  // cracks as he weakens
  if (crack > 0) {
    ctx.strokeStyle = '#FFF3A6'; ctx.lineWidth = 3; ctx.globalAlpha = Math.min(1, crack);
    ctx.beginPath(); ctx.moveTo(-40, -240); ctx.lineTo(-20, -200); ctx.lineTo(-34, -170); ctx.lineTo(-10, -130); ctx.moveTo(30, -230); ctx.lineTo(14, -190); ctx.lineTo(36, -150); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// 🐑 a Puffsheep: a cloud-fluffy sheep. Tap to get wool (it grows back!)
export function drawPuffsheep(ctx, x, y, t, { facing = 1, scale = 1, color = '#FFFFFF', sheared = false, anim = 'idle' } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale, scale);
  const step = anim === 'walk' ? Math.sin(t * 10) * 3 : 0;
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  ctx.fillStyle = '#4A3B2A';
  for (const lx of [-12, -4, 6, 14]) { rr(ctx, lx - 2.5, -14 + (lx % 2 ? step : -step) * 0.3, 5, 14, 2); ctx.fill(); }
  if (sheared) { ctx.fillStyle = '#FFE8F0'; ell(ctx, 0, -22, 18, 12); ctx.fill(); ctx.stroke(); }
  else {
    ctx.fillStyle = color;
    for (const [a, b, s] of [[-12, -24, 11], [0, -30, 13], [12, -24, 11], [-4, -18, 11], [8, -18, 10]]) { ell(ctx, a, b, s, s); ctx.fill(); ctx.stroke(); }
    for (const [a, b, s] of [[-12, -24, 10], [0, -30, 12], [12, -24, 10], [-4, -18, 10], [8, -18, 9]]) { ell(ctx, a, b, s, s); ctx.fill(); }
  }
  ctx.fillStyle = '#5A4636'; ell(ctx, 20, -28, 9, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ell(ctx, 22, -30, 3, 3.4); ctx.fill(); ctx.fillStyle = OUT; ell(ctx, 23, -30, 1.6, 2); ctx.fill();
  ctx.fillStyle = sheared ? '#FFE8F0' : color; ell(ctx, 18, -37, 7, 5); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// 🪨 Pebble: a tiny rock pup (pet) · Grum Jr: a baby rock friend (pet)
export function drawPebble(ctx, x, y, t, { facing = 1, scale = 1, anim = 'idle', love = 0, jr = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale, scale);
  const hop = anim !== 'idle' ? -Math.abs(Math.sin(t * 10)) * 4 : 0;
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  const c = jr ? '#B9B3D2' : '#C4C0D2';
  rr(ctx, -16, -26 + hop, 32, 26, 8); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
  rr(ctx, -2, -40 + hop, 22, 20, 7); ctx.fill(); ctx.stroke();
  if (!jr) { ctx.fillStyle = '#9792AD'; ctx.beginPath(); ctx.moveTo(2, -38 + hop); ctx.lineTo(-2, -48 + hop); ctx.lineTo(8, -40 + hop); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else { ctx.fillStyle = '#FF8FC8'; ctx.beginPath(); ctx.moveTo(9, -42 + hop); ctx.lineTo(13, -50 + hop); ctx.lineTo(17, -42 + hop); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = OUT; ell(ctx, 8, -31 + hop, 2.4, 2.8); ctx.fill(); ell(ctx, 15, -31 + hop, 2.4, 2.8); ctx.fill();
  ctx.fillStyle = 'rgba(255,120,140,.4)'; ell(ctx, 6, -26 + hop, 3, 2); ctx.fill();
  // little tail wag
  ctx.save(); ctx.translate(-16, -18 + hop); ctx.rotate(Math.sin(t * 12) * 0.5); rr(ctx, -10, -3, 10, 6, 3); ctx.fillStyle = c; ctx.fill(); ctx.stroke(); ctx.restore();
  if (love > 0) heart(ctx, 0, -54 - (1 - love) * 20, 6, '#FF6B8B');
  ctx.restore();
}

// 🔨 the Workbench
export function drawWorkbench(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  ctx.fillStyle = '#B07A4F'; rr(ctx, -34, -30, 8, 30, 3); ctx.fill(); ctx.stroke(); rr(ctx, 26, -30, 8, 30, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#E7B57A'; rr(ctx, -40, -40, 80, 14, 4); ctx.fill(); ctx.stroke();
  // a saw and a hammer on top
  ctx.fillStyle = '#D9D5E6'; ctx.beginPath(); ctx.moveTo(-30, -42); ctx.lineTo(-4, -42); ctx.lineTo(-4, -50); ctx.lineTo(-30, -46); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(18, -48); ctx.rotate(-0.3 + Math.sin(t * 2) * 0.05);
  ctx.fillStyle = '#B07A4F'; rr(ctx, -2, -6, 4, 16, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8F8BAD'; rr(ctx, -9, -10, 18, 7, 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// 💖 a Builder's Heart shard
export function drawShard(ctx, x, y, t, { scale = 1, glow = 1 } = {}) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * 5); ctx.scale(scale, scale);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 40); g.addColorStop(0, `rgba(255,170,220,${0.7 * glow})`); g.addColorStop(1, 'rgba(255,170,220,0)');
  ctx.fillStyle = g; ell(ctx, 0, 0, 40, 40); ctx.fill();
  ctx.rotate(Math.sin(t * 2) * 0.2);
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(13, -4); ctx.lineTo(6, 18); ctx.lineTo(-8, 14); ctx.lineTo(-13, -6); ctx.closePath();
  ctx.fillStyle = '#FF8FC8'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(3, -12); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill();
  star(ctx, 14, -16, 4 + Math.sin(t * 6) * 1.5, '#FFF3A6', null, 4, 0.4);
  ctx.restore();
}

// 🎈 the hot-air balloon basket marker / finished balloon (drawn by the Balloon minigame too)
export function drawBalloon(ctx, x, y, t, { scale = 1, colors = ['#FF8FC8', '#FFE066', '#7FC8FF', '#7CE8A3'], rider = null } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  ctx.beginPath(); ctx.moveTo(-26, -40); ctx.lineTo(-40, -120); ctx.moveTo(26, -40); ctx.lineTo(40, -120); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.save(); ctx.beginPath(); ell(ctx, 0, -170, 74, 80); ctx.clip();
    ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(-74 + i * 25, -250, 25, 170); ctx.restore();
  }
  ell(ctx, 0, -170, 74, 80); ctx.stroke();
  ctx.fillStyle = '#E7B57A'; rr(ctx, -30, -40, 60, 40, 6); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#B9864C'; ctx.lineWidth = 2; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 15, -40); ctx.lineTo(-30 + i * 15, 0); ctx.stroke(); }
  if (rider) rider(ctx);
  ctx.restore();
}
