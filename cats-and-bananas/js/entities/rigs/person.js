// 🧒 Person: skin tone, hair, headwear (hijab, turban, cap), glasses, a wheelchair option.
// colors: main = top, second = hair, third = trousers. look: { skin, hair, headwear, hijabColor,
// glasses, size: kid | teen | grown, wheelchair, sash, outfit: 'kameez' (a long shirt over shalwar),
// dupatta (scarf colour), waistcoat (colour), beard (colour) }
import { OUT, ell, eye, blinking, shade, blush, smile } from './parts.js';

export const ANCH = { hat: [9, -92], eyes: [[4, -76], [15, -76]], cheeks: [[1, -69], [18, -69]], neck: [8, -56] };
export const SKINS = ['#FFDBB4', '#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#5C3A1E'];
export const HAIRS = ['short', 'long', 'curly', 'bun', 'buzz', 'puffs'];
export const HEADWEAR = ['none', 'hijab', 'turban', 'cap', 'topi'];
export const OUTFITS = ['tee', 'kameez', 'blazer', 'uniform', 'press', 'stage'];
export const sizeOf = h => ({ kid: 1, teen: 1.06, grown: 1.14 }[h.look?.size] || 1);

export function draw(ctx, h, { phase, moving, t, sleeping }) {
  const L = h.look || {}, { main, second, third } = h.colors;
  const skin = L.skin || SKINS[1], chair = !!L.wheelchair;
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  if (chair) drawChair(ctx, t, moving, phase);
  // legs (sitting in the chair, or walking)
  if (chair) {
    ctx.fillStyle = third; ctx.beginPath(); ctx.roundRect(-4, -34, 24, 10, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(14, -32, 9, 22, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4A3B2A'; ctx.beginPath(); ctx.roundRect(14, -12, 14, 6, 3); ctx.fill();
  } else {
    for (const [lx, off, back] of [[-1, 0, true], [9, Math.PI, false]]) {
      const sw = moving ? Math.sin(phase + off) * 6 : 0;
      ctx.save(); ctx.translate(lx, -30); ctx.rotate(-sw * 0.05);
      ctx.fillStyle = back ? shade(third, -0.15) : third; ctx.beginPath(); ctx.roundRect(-5, 0, 10, 26, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4A3B2A'; ctx.beginPath(); ctx.roundRect(-5, 24, 15, 7, 3); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  const by = chair ? -8 : 0;   // sitting is a bit lower
  ctx.save(); ctx.translate(0, by);
  // back arm
  armAt(ctx, -2, -52, moving ? Math.sin(phase) * 0.5 : 0.1, main, skin);
  // body / top
  ctx.fillStyle = main; ctx.beginPath(); ctx.roundRect(-8, -58, 32, 32, [12, 12, 6, 6]); ctx.fill(); ctx.stroke();
  // 👘 a kameez: the long shirt reaches the knees, with side slits and a little embroidery
  if (L.outfit === 'kameez' && !chair) {
    ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(-8, -40); ctx.lineTo(-11, -14); ctx.lineTo(27, -14); ctx.lineTo(24, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = shade(main, -0.25); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, -56); ctx.lineTo(8, -42); ctx.stroke();
    ctx.fillStyle = L.trim || '#FFD84D'; for (let i = 0; i < 4; i++) { ell(ctx, -6 + i * 10.5, -17, 2, 2); ctx.fill(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  }
  if (['blazer', 'uniform', 'press', 'stage'].includes(L.outfit)) {
    const jacket = L.jacket || '#34445F';
    ctx.fillStyle = jacket; ctx.beginPath(); ctx.moveTo(-8, -56); ctx.lineTo(-13, -38); ctx.lineTo(-10, -25); ctx.lineTo(8, -34); ctx.lineTo(24, -25); ctx.lineTo(28, -38); ctx.lineTo(24, -56); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = L.shirt || '#FFF8EA'; ctx.beginPath(); ctx.moveTo(2, -55); ctx.lineTo(9, -48); ctx.lineTo(16, -55); ctx.lineTo(12, -35); ctx.lineTo(7, -35); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (L.tie) { ctx.fillStyle = L.tie; ctx.beginPath(); ctx.moveTo(7, -49); ctx.lineTo(12, -49); ctx.lineTo(13, -35); ctx.lineTo(9, -31); ctx.lineTo(6, -35); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    if (L.badge) { ctx.fillStyle = L.badgeColor || '#FFD84D'; ctx.beginPath(); ctx.moveTo(-5, -49); ctx.lineTo(-2, -45); ctx.lineTo(2, -44); ctx.lineTo(-1, -41); ctx.lineTo(-2, -37); ctx.lineTo(-5, -40); ctx.lineTo(-9, -39); ctx.lineTo(-8, -43); ctx.lineTo(-10, -47); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    if (L.outfit === 'stage') { ctx.fillStyle = '#FFE06B'; ell(ctx, 21, -52, 2.5, 2.5); ctx.fill(); ell(ctx, -5, -32, 2.5, 2.5); ctx.fill(); }
  }
  if (L.waistcoat) { ctx.fillStyle = L.waistcoat; ctx.beginPath(); ctx.moveTo(-7, -55); ctx.lineTo(4, -55); ctx.lineTo(8, -30); ctx.lineTo(-7, -30); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(23, -55); ctx.lineTo(13, -55); ctx.lineTo(9, -30); ctx.lineTo(23, -30); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (L.sash) { ctx.save(); ctx.beginPath(); ctx.roundRect(-8, -58, 32, 32, [12, 12, 6, 6]); ctx.clip(); ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-8, -58); ctx.lineTo(24, -26); ctx.stroke(); ctx.restore(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; }
  // long hair behind the head
  if (L.headwear !== 'hijab' && L.headwear !== 'turban' && (L.hair === 'long')) { ctx.fillStyle = second; ctx.beginPath(); ctx.roundRect(-10, -86, 22, 36, 9); ctx.fill(); ctx.stroke(); }
  if (L.headwear === 'hijab') { ctx.fillStyle = L.hijabColor || '#6B5BD6'; ctx.beginPath(); ctx.moveTo(-10, -60); ctx.quadraticCurveTo(-14, -96, 9, -96); ctx.quadraticCurveTo(30, -96, 28, -66); ctx.quadraticCurveTo(26, -50, 8, -48); ctx.quadraticCurveTo(-8, -48, -10, -60); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (L.dupatta && L.headwear !== 'hijab') {
    const sw = moving ? Math.sin(phase * 0.5) * 3 : Math.sin(t * 1.5) * 1.5;   // the scarf flutters a little
    ctx.fillStyle = L.dupatta; ctx.beginPath(); ctx.moveTo(-10, -58); ctx.quadraticCurveTo(8, -46, 26, -58); ctx.lineTo(26, -50); ctx.quadraticCurveTo(8, -38, -10, -50); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -56); ctx.quadraticCurveTo(-16 - sw, -40, -14 - sw, -24); ctx.lineTo(-6 - sw, -26); ctx.quadraticCurveTo(-6, -42, -2, -52); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // head
  ell(ctx, 9, -75, 15, 15); ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
  if (L.beard) { ctx.fillStyle = L.beard; ctx.beginPath(); ctx.moveTo(-3, -72); ctx.quadraticCurveTo(-2, -56, 11, -56); ctx.quadraticCurveTo(24, -57, 24, -70); ctx.quadraticCurveTo(14, -63, 10, -64); ctx.quadraticCurveTo(2, -64, -3, -72); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // hair / headwear on top
  ctx.fillStyle = second;
  if (L.headwear === 'hijab') {
    ctx.fillStyle = L.hijabColor || '#6B5BD6'; ctx.beginPath(); ctx.ellipse(9, -78, 16, 15, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (L.headwear === 'turban') {
    ctx.fillStyle = L.hijabColor || '#FF8A3D'; ctx.beginPath(); ctx.ellipse(9, -84, 17, 13, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(74,59,42,.45)'; ctx.lineWidth = 2; for (const k of [-2, 4]) { ctx.beginPath(); ctx.moveTo(-6, -84 + k); ctx.quadraticCurveTo(9, -96 + k, 25, -86 + k); ctx.stroke(); } ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  } else {
    hair(ctx, L.hair || 'short', second);
    if (L.headwear === 'topi') {
      ctx.fillStyle = L.hijabColor || '#FFF8EA'; ctx.beginPath(); ctx.moveTo(-5, -84); ctx.lineTo(-4, -93); ctx.quadraticCurveTo(9, -97, 22, -93); ctx.lineTo(23, -84); ctx.quadraticCurveTo(9, -88, -5, -84); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(74,59,42,.35)'; ctx.lineWidth = 1.5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-2 + i * 7, -86); ctx.lineTo(-1 + i * 7, -93); ctx.stroke(); } ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    }
    if (L.headwear === 'cap') {
      ctx.fillStyle = L.hijabColor || '#5BC0FF'; ctx.beginPath(); ctx.ellipse(9, -82, 15.5, 11, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(14, -85, 20, 5, 2.5); ctx.fill(); ctx.stroke();
    }
  }
  // face
  const b = blinking(t, sleeping, 3.8);
  eye(ctx, 5, -76, b, 3.8); eye(ctx, 15, -76, b, 3.8);
  if (L.glasses) {
    ctx.strokeStyle = '#2B3A55'; ctx.lineWidth = 2;
    for (const ex of [5, 15]) { ctx.beginPath(); ctx.arc(ex, -76, 5.5, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(10.5, -76); ctx.lineTo(9.5, -76); ctx.stroke(); ctx.strokeStyle = OUT;
  }
  ell(ctx, 21, -71, 2.2, 2.8); ctx.fillStyle = shade(skin, -0.12); ctx.fill();
  smile(ctx, 12, -67, 4);
  blush(ctx, [[1, -69], [19, -69]]);
  // front arm
  armAt(ctx, 14, -52, moving && !chair ? Math.sin(phase + Math.PI) * 0.5 : chair ? -0.9 : -0.1, main, skin);
  ctx.restore();
}

function armAt(ctx, x, y, a, top, skin) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = top; ctx.beginPath(); ctx.roundRect(-4.5, 0, 9, 20, 4.5); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
  ell(ctx, 0, 22, 4.5, 4.5); ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
  ctx.restore();
}

function hair(ctx, style, c) {
  ctx.fillStyle = c; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  switch (style) {
    case 'buzz': ctx.beginPath(); ctx.ellipse(9, -79, 15, 12, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill(); break;
    case 'curly': for (let i = 0; i < 6; i++) { ell(ctx, -3 + i * 5, -88 + Math.abs(i - 2.5) * 1.6, 6, 6); ctx.fill(); ctx.stroke(); } break;
    case 'bun': ell(ctx, 6, -93, 7, 6); ctx.fill(); ctx.stroke(); // falls through to the top of the hair
    // eslint-disable-next-line no-fallthrough
    case 'long': case 'short': default:
      ctx.beginPath(); ctx.moveTo(-6, -74); ctx.quadraticCurveTo(-8, -93, 10, -92); ctx.quadraticCurveTo(26, -92, 25, -78); ctx.quadraticCurveTo(14, -86, 4, -80); ctx.quadraticCurveTo(-2, -78, -6, -74); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'puffs': for (const px of [-6, 24]) { ell(ctx, px, -86, 8, 8); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.ellipse(9, -80, 15, 11, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
  }
}

function drawChair(ctx, t, moving, phase) {
  const spin = moving ? phase * 0.6 : 0;
  ctx.save();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.fillStyle = '#5BC0FF'; ctx.beginPath(); ctx.roundRect(-14, -48, 8, 30, 3); ctx.fill(); ctx.stroke();       // back rest
  ctx.beginPath(); ctx.roundRect(-10, -26, 32, 6, 3); ctx.fill(); ctx.stroke();                                   // seat
  // big wheel
  ell(ctx, -2, -16, 16, 16); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
  ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { const a = spin + i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(-2 + Math.cos(a) * 14, -16 + Math.sin(a) * 14); ctx.lineTo(-2 - Math.cos(a) * 14, -16 - Math.sin(a) * 14); ctx.stroke(); }
  ell(ctx, 24, -4, 4, 4); ctx.fillStyle = '#2B3A55'; ctx.fill(); ctx.stroke();                                     // front caster
  ctx.restore();
}
