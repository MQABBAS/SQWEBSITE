import { OUTLINE as OUT, ell, star } from '../core/Renderer.js';

// 👽 Zorgax, the scary alien boss, plus his UFO, his drones and the hero's Banana Blaster.
// Everything is drawn in code at the feet position (x, y), like the other characters.

const SKIN = '#7E9077', SKIN_D = '#55654F', SKIN_L = '#A9BC9E';

export function drawAlien(ctx, x, y, t, o = {}) {
  const { facing = -1, scale = 1, eyeGlow = 0, hurt = 0, shield = 0, phase = 1, alpha = 1, mouthOpen = 0, glitch = 0, nice = false, gloom = false } = o;
  // nice: Zorgax after he is freed (kind green eyes, a smile). gloom: under the Gloom Crown's spell (purple eyes)
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + (glitch ? (Math.random() - 0.5) * 18 * glitch : 0), y);
  ctx.scale(scale * facing * -1, scale);   // art faces left (toward the hero) by default

  // dark aura (red when enraged)
  const aura = ctx.createRadialGradient(0, -110, 10, 0, -110, 170);
  aura.addColorStop(0, phase >= 3 ? 'rgba(255,40,40,.35)' : 'rgba(60,20,80,.35)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura; ctx.fillRect(-180, -290, 360, 300);

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(ctx, 0, 2, 70, 10); ctx.fill();

  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // tentacle legs
  for (let i = 0; i < 4; i++) {
    const bx = -24 + i * 16, sw = Math.sin(t * 4 + i * 1.7) * 12;
    ctx.strokeStyle = OUT; ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(bx, -78); ctx.bezierCurveTo(bx + sw, -50, bx - sw * 1.5 - 10 + i * 8, -20, bx * 1.8 + sw, -2); ctx.stroke();
    ctx.strokeStyle = SKIN_D; ctx.lineWidth = 10; ctx.stroke();
    // suckers
    ctx.fillStyle = SKIN_L;
    for (let k = 1; k < 4; k++) ell(ctx, bx + sw * (k / 4) * 0.4 + (bx * 0.8 + sw) * (k / 4) * 0.3, -78 + k * 18, 2.2, 2.2), ctx.fill();
  }

  // body (thin, tall, ribbed)
  ctx.beginPath();
  ctx.moveTo(-26, -80); ctx.quadraticCurveTo(-34, -130, -20, -160); ctx.lineTo(20, -160); ctx.quadraticCurveTo(34, -130, 26, -80); ctx.closePath();
  ctx.fillStyle = SKIN; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = SKIN_D; ctx.lineWidth = 3;
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-18, -100 - k * 14); ctx.quadraticCurveTo(0, -94 - k * 14, 18, -100 - k * 14); ctx.stroke(); }
  // glowing core
  const pulse = 0.5 + Math.sin(t * 6) * 0.5;
  ctx.fillStyle = `rgba(${phase >= 3 ? '255,60,60' : '120,255,140'},${0.5 + pulse * 0.4})`; ell(ctx, 0, -118, 7, 9); ctx.fill();

  // long arms with claws, reaching forward
  for (const side of [-1, 1]) {
    const reach = side === -1 ? 1 : 0.6, sw = Math.sin(t * 3 + side) * 0.25;
    ctx.save(); ctx.translate(side * 22, -150); ctx.rotate(side === -1 ? 0.9 + sw : -0.5 + sw);
    ctx.strokeStyle = OUT; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-10 * side, 45, 0, 80 * reach + 10); ctx.stroke();
    ctx.strokeStyle = SKIN; ctx.lineWidth = 8; ctx.stroke();
    ctx.translate(0, 80 * reach + 10);
    for (let c = -1; c <= 1; c++) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(c * 10, 12, c * 14 - 4, 24);
      ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#E8E2CC'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
  }

  // neck + huge head
  ctx.fillStyle = SKIN; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
  ctx.fillRect(-8, -175, 16, 20); ctx.strokeRect(-8, -175, 16, 20);
  ctx.beginPath();
  ctx.moveTo(0, -170);
  ctx.bezierCurveTo(-30, -172, -62, -205, -58, -240);
  ctx.bezierCurveTo(-54, -280, 54, -280, 58, -240);
  ctx.bezierCurveTo(62, -205, 30, -172, 0, -170);
  ctx.fillStyle = SKIN; ctx.fill(); ctx.stroke();
  // veins on the skull
  ctx.strokeStyle = 'rgba(85,101,79,.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-20, -265); ctx.quadraticCurveTo(-10, -250, -22, -238); ctx.moveTo(14, -268); ctx.quadraticCurveTo(26, -255, 16, -244); ctx.stroke();

  // eyes: huge, black, slanted, with glowing red pupils
  const glow = Math.min(1, 0.4 + eyeGlow + (phase >= 3 ? 0.3 : 0));
  if (nice) {
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 24, -222); ctx.rotate(s * 0.25);
      ell(ctx, 0, 0, 18, 14); ctx.fillStyle = '#0B0B12'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#8CFF78'; ell(ctx, s * -3, 2, 7, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ell(ctx, s * -6, -3, 3.5, 3.5); ctx.fill(); ell(ctx, s * 1, 5, 1.6, 1.6); ctx.fill();
      ctx.restore();
    }
    ctx.beginPath(); ctx.moveTo(-20, -194); ctx.quadraticCurveTo(0, -176 - mouthOpen * 8, 20, -194);
    ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,140,170,.5)'; ell(ctx, -38, -200, 8, 5); ctx.fill(); ell(ctx, 38, -200, 8, 5); ctx.fill();
  }
  for (const s of nice ? [] : [-1, 1]) {
    ctx.save(); ctx.translate(s * 24, -222); ctx.rotate(s * 0.45);
    ell(ctx, 0, 0, 22, 12); ctx.fillStyle = '#0B0B12'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    const g = ctx.createRadialGradient(s * -4, 1, 0, s * -4, 1, 14);
    g.addColorStop(0, gloom ? `rgba(190,90,255,${glow})` : `rgba(255,${eyeGlow > 0.5 ? 255 : 60},40,${glow})`); g.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = g; ell(ctx, s * -4, 1, 14, 9); ctx.fill();
    ctx.fillStyle = gloom ? '#C86BFF' : '#FF3030'; ell(ctx, s * -4, 1, 3.5, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, s * 6, -4, 3, 2); ctx.fill();
    ctx.restore();
  }
  // eye laser warning glow
  if (eyeGlow > 0.2) {
    ctx.fillStyle = `rgba(255,40,40,${eyeGlow * 0.35})`; ell(ctx, 0, -222, 70, 26); ctx.fill();
  }

  // mouth: wide jagged grin full of teeth
  const mo = 6 + mouthOpen * 16;
  if (!nice) {
  ctx.beginPath(); ctx.moveTo(-26, -192); ctx.quadraticCurveTo(0, -192 + mo * 1.6, 26, -192); ctx.quadraticCurveTo(0, -186, -26, -192);
  ctx.fillStyle = '#4A0A16'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#F4F1E4';
  for (let k = -3; k <= 3; k++) {
    const tx = k * 7;
    ctx.beginPath(); ctx.moveTo(tx - 3, -191); ctx.lineTo(tx, -191 + 6 + mo * 0.3); ctx.lineTo(tx + 3, -191); ctx.fill();
    if (mouthOpen > 0.3) { ctx.beginPath(); ctx.moveTo(tx - 3, -192 + mo * 1.3); ctx.lineTo(tx, -192 + mo * 1.3 - 6); ctx.lineTo(tx + 3, -192 + mo * 1.3); ctx.fill(); }
  }
  }
  // dripping slime
  for (let k = 0; k < (nice ? 0 : 3); k++) {
    const ph = (t * 0.7 + k * 0.37) % 1, dx = -14 + k * 14;
    ctx.fillStyle = 'rgba(140,255,120,.85)';
    ell(ctx, dx, -188 + ph * 26, 2.5, 3 + ph * 4); ctx.fill();
  }

  // antenna-like spikes on the skull
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * 30, -262); ctx.quadraticCurveTo(s * 50, -290, s * 44 + Math.sin(t * 5 + s) * 4, -300); ctx.stroke();
    ctx.fillStyle = phase >= 3 ? '#FF4040' : '#8CFF78'; ell(ctx, s * 44 + Math.sin(t * 5 + s) * 4, -302, 5, 5); ctx.fill(); ctx.stroke();
  }

  // hurt flash
  if (hurt > 0) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(255,255,255,${hurt})`; ctx.fillRect(-120, -320, 240, 330);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();

  // shield bubble (drawn unflipped)
  if (shield > 0) {
    ctx.save(); ctx.globalAlpha = alpha;
    const r = 130 * scale;
    const g = ctx.createRadialGradient(x, y - 130 * scale, r * 0.6, x, y - 130 * scale, r);
    g.addColorStop(0, 'rgba(183,156,255,0.05)'); g.addColorStop(1, `rgba(150,110,255,${0.35 + Math.sin(t * 10) * 0.1})`);
    ctx.fillStyle = g; ell(ctx, x, y - 130 * scale, r * 0.8, r); ctx.fill();
    ctx.strokeStyle = 'rgba(220,200,255,.8)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
}

// hit boxes in world space (scale 1): the head (eyes = critical) and the body
export function alienBoxes(x, y, scale = 1) {
  return {
    eyes: { x, y: y - 222 * scale, rx: 52 * scale, ry: 22 * scale },
    head: { x, y: y - 230 * scale, rx: 62 * scale, ry: 50 * scale },
    body: { x, y: y - 110 * scale, rx: 48 * scale, ry: 100 * scale },
  };
}

export function inBox(b, px, py) { return ((px - b.x) / b.rx) ** 2 + ((py - b.y) / b.ry) ** 2 <= 1; }

export function drawUFO(ctx, x, y, t, { beam = 0, smoke = false, tilt = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt + Math.sin(t * 2) * 0.04);
  if (beam > 0) {
    const g = ctx.createLinearGradient(0, 10, 0, 420);
    g.addColorStop(0, `rgba(140,255,160,${0.55 * beam})`); g.addColorStop(1, `rgba(140,255,160,${0.08 * beam})`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-30, 14); ctx.lineTo(30, 14); ctx.lineTo(110, 440); ctx.lineTo(-110, 440); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(200,255,210,${0.4 * beam})`; ctx.lineWidth = 2;
    for (let k = 0; k < 5; k++) { const yy = 30 + ((t * 120 + k * 80) % 400); const w = 30 + yy * 0.19; ctx.beginPath(); ctx.ellipse(0, yy, w, 6, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
  // dome with a shadowy pilot
  ctx.fillStyle = 'rgba(160,240,255,.55)'; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, -14, 40, 34, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(30,40,30,.6)'; ell(ctx, 0, -22, 14, 16); ctx.fill();
  ctx.fillStyle = '#FF3030'; ell(ctx, -6, -24, 3, 2); ell(ctx, 6, -24, 3, 2); ctx.fill();
  // saucer
  const g2 = ctx.createLinearGradient(0, -14, 0, 18);
  g2.addColorStop(0, '#C9D2DA'); g2.addColorStop(1, '#6B7682');
  ctx.fillStyle = g2; ell(ctx, 0, 0, 96, 20); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4C5560'; ell(ctx, 0, 10, 50, 9); ctx.fill(); ctx.stroke();
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * Math.PI * 2 + t * 3, lx = Math.cos(a) * 78;
    if (Math.sin(a) < 0) continue;
    ctx.fillStyle = ['#FF4040', '#FFE066', '#8CFF78'][k % 3]; ell(ctx, lx, 4, 5, 4); ctx.fill();
  }
  ctx.restore();
  if (smoke) for (let k = 0; k < 4; k++) { ctx.fillStyle = `rgba(80,80,80,${0.3 - k * 0.06})`; ell(ctx, x + 60 + k * 26, y - 10 - k * 8 + Math.sin(t * 6 + k) * 4, 14 + k * 6, 12 + k * 5); ctx.fill(); }
}

export function drawDrone(ctx, x, y, t, { hurt = 0 } = {}) {
  ctx.save(); ctx.translate(x, y);
  // propeller
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  const w = Math.abs(Math.cos(t * 40)) * 22;
  ctx.beginPath(); ctx.moveTo(-w, -24); ctx.lineTo(w, -24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, -16); ctx.stroke();
  // spiky ball
  ctx.fillStyle = hurt ? '#fff' : '#5B4B7A';
  ctx.beginPath();
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = k % 2 ? 13 : 19; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ell(ctx, 0, 0, 8, 8); ctx.fillStyle = '#0B0B12'; ctx.fill();
  ell(ctx, 1, 0, 4, 4); ctx.fillStyle = '#FF3030'; ctx.fill();
  ctx.restore();
}

// Banana Blaster: drawn pointing along +x from the origin (the paw)
export function drawBlaster(ctx, x, y, angle, { recoil = 0, flash = 0, t = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.translate(-recoil * 10, 0);
  ctx.lineJoin = 'round';
  // handle
  ctx.fillStyle = '#7A4E2D'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.lineTo(0, 16); ctx.lineTo(-9, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
  // curved banana body
  ctx.fillStyle = '#FFD84D';
  ctx.beginPath(); ctx.moveTo(-14, -2); ctx.quadraticCurveTo(10, -20, 40, -8); ctx.lineTo(42, 2); ctx.quadraticCurveTo(12, -6, -12, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,150,30,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(14, -12, 36, -4); ctx.stroke();
  // glowing barrel tip
  const g = 0.6 + Math.sin(t * 8) * 0.3;
  ctx.fillStyle = `rgba(140,255,120,${g})`; ell(ctx, 44, -3, 6, 6); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
  if (flash > 0) { star(ctx, 52, -3, 16 * flash + 8, '#FFF3A6', null, 6, 0.4); star(ctx, 52, -3, 8 * flash + 4, '#fff', null, 6, 0.4); }
  ctx.restore();
}

// a soap-bubble prison for a kidnapped friend
export function drawBubble(ctx, x, y, r, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(170,255,190,.18)'; ell(ctx, x, y, r, r * 0.95 + Math.sin(t * 4) * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(140,255,160,.9)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, x - r * 0.4, y - r * 0.45, r * 0.18, r * 0.1, -0.6); ctx.fill();
  ctx.restore();
}
