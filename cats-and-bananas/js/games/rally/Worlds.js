// 🏁 How each rally world looks: sky, faraway hills, the ground, little decorations and weather.
import { hash, STEP } from './Terrain.js';

export const LOOK = {
  meadow: { sky: ['#8FD3FF', '#E4F6FF'], far: '#B9E3B0', near: '#8DCC84', dirt: '#B07A4F', dirt2: '#94613D', top: '#6CC36A', edge: '#4E9E4C', dust: '#C9A27A', sun: '#FFE680', props: 'banana', cloud: true },
  desert: { sky: ['#FFBE7A', '#FFF1CF'], far: '#F4CF8E', near: '#EAB86B', dirt: '#E0AE68', dirt2: '#C99550', top: '#F7D896', edge: '#D7A85E', dust: '#F2D49A', sun: '#FFF3B0', props: 'cactus', weather: 'sand' },
  snow: { sky: ['#B9DFFF', '#F2FAFF'], far: '#E3EEF9', near: '#CADDF0', dirt: '#97AFC6', dirt2: '#7F98B1', top: '#FFFFFF', edge: '#C9DDEE', dust: '#FFFFFF', sun: '#FFFBE0', props: 'pine', weather: 'snow', cloud: true },
  moon: { sky: ['#100D2B', '#2E2A5E'], far: '#3D3A66', near: '#524E80', dirt: '#77739A', dirt2: '#625E86', top: '#B9B5D6', edge: '#8F8AB5', dust: '#D9D5F0', props: 'crater', stars: true, planet: true },
  jungle: { sky: ['#93DEC2', '#E9FFF3'], far: '#62B67D', near: '#3E9A5C', dirt: '#73502F', dirt2: '#5C3E22', top: '#46AC52', edge: '#2F8A3E', dust: '#9C7A52', sun: '#FFF3A6', props: 'palm', cloud: true },
  volcano: { sky: ['#4B2433', '#FF9A6B'], far: '#5A3341', near: '#3E2630', dirt: '#4A3636', dirt2: '#3A2A2A', top: '#7A5A55', edge: '#5B403C', dust: '#8E6F6A', props: 'rock', weather: 'embers', volcano: true },
};

const OUT = '#3B2A1E';

// smooth bumpy line for faraway hills
function wave(x, seed, len) {
  const i = Math.floor(x / len), f = x / len - i, u = f * f * (3 - 2 * f);
  return hash(i, seed) * (1 - u) + hash(i + 1, seed) * u;
}

export function drawSky(ctx, look, W, H, t, camX) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, look.sky[0]); g.addColorStop(1, look.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (look.stars) {
    for (let i = 0; i < 70; i++) {
      const x = ((hash(i, 5) * W * 2 - camX * 0.02) % W + W) % W, y = hash(i, 9) * H * 0.7;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i);
      ctx.fillStyle = '#FFF7D6'; ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  if (look.sun) {
    ctx.fillStyle = look.sun; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(W * 0.8, 90, 70, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(W * 0.8, 90, 42, 0, Math.PI * 2); ctx.fill();
  }
  if (look.planet) {
    // a little blue-green planet far away
    ctx.beginPath(); ctx.arc(W * 0.78, 100, 40, 0, Math.PI * 2); ctx.fillStyle = '#5FA8FF'; ctx.fill();
    ctx.fillStyle = '#7FD17A'; ctx.beginPath(); ctx.ellipse(W * 0.78 - 10, 92, 16, 10, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(W * 0.78 + 16, 114, 10, 7, -0.3, 0, Math.PI * 2); ctx.fill();
    // a friendly alien saucer zooming by
    const sx = ((t * 40 - camX * 0.05) % (W + 300) + W + 300) % (W + 300) - 150, sy = 70 + Math.sin(t * 1.3) * 12;
    ctx.fillStyle = '#9BE36B'; ctx.beginPath(); ctx.ellipse(sx, sy - 8, 14, 11, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#C9C4D6'; ctx.beginPath(); ctx.ellipse(sx, sy, 32, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
  }
  if (look.volcano) {
    const vx = W * 0.65 - (camX * 0.03 % 400);
    ctx.fillStyle = '#2F1C24'; ctx.beginPath(); ctx.moveTo(vx - 260, H * 0.62); ctx.lineTo(vx - 50, H * 0.2); ctx.lineTo(vx + 50, H * 0.2); ctx.lineTo(vx + 260, H * 0.62); ctx.fill();
    ctx.fillStyle = '#FF7A3D'; ctx.beginPath(); ctx.ellipse(vx, H * 0.2, 50, 10, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) { const k = (t * 0.15 + i / 5) % 1; ctx.fillStyle = `rgba(90,70,80,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(vx + Math.sin(i * 3 + t) * 20 * k, H * 0.18 - k * 150, 20 + k * 40, 0, Math.PI * 2); ctx.fill(); }
  }
  if (look.cloud) {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 6; i++) {
      const span = W + 400;
      const x = ((hash(i, 21) * span - camX * 0.08 - t * 6) % span + span) % span - 200, y = 50 + hash(i, 33) * 120, s = 0.6 + hash(i, 44) * 0.7;
      ctx.beginPath(); ctx.arc(x, y, 26 * s, 0, Math.PI * 2); ctx.arc(x + 28 * s, y - 10 * s, 30 * s, 0, Math.PI * 2); ctx.arc(x + 58 * s, y, 24 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// two layers of faraway hills that slide slower than you (parallax)
export function drawHills(ctx, look, W, H, camX, camY, seed) {
  const layers = [[look.far, 0.15, 0.62, 140, 520], [look.near, 0.35, 0.72, 110, 340]];
  layers.forEach(([col, f, base, amp, len], li) => {
    const off = camX * f, yoff = Math.max(-80, Math.min(80, -camY * 0.04 * (li + 1)));
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 24; x += 24) ctx.lineTo(x, H * base + yoff - wave(x + off, seed + li * 17, len) * amp);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    // decorations on the near layer
    if (li === 1) {
      const sp = 260;
      for (let k = Math.floor(off / sp) - 1; k < (off + W) / sp + 1; k++) {
        if (hash(k, seed + 77) < 0.55) continue;
        const x = k * sp - off + hash(k, seed + 78) * 120;
        const y = H * base + yoff - wave(x + off, seed + li * 17, len) * amp + 4;
        drawProp(ctx, look.props, x, y, 0.8 + hash(k, seed + 79) * 0.4, k);
      }
    }
  });
}

function drawProp(ctx, kind, x, y, s, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(59,42,30,.55)';
  switch (kind) {
    case 'banana': {
      ctx.fillStyle = '#9C6B45'; ctx.fillRect(-4, -60, 8, 60);
      ctx.fillStyle = '#5DBB63';
      for (const a of [-1.1, -0.4, 0.4, 1.1]) { ctx.beginPath(); ctx.ellipse(Math.sin(a) * 22, -62 - Math.cos(a) * 6, 26, 9, a, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.ellipse(6, -52, 4, 9, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(-4, -52, 4, 9, -0.3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'cactus':
      ctx.fillStyle = '#6DBE6D';
      ctx.beginPath(); ctx.roundRect(-8, -56, 16, 56, 8); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-24, -40, 10, 22, 5); ctx.fill(); ctx.beginPath(); ctx.roundRect(14, -46, 10, 22, 5); ctx.fill();
      ctx.fillRect(-18, -24, 12, 7); ctx.fillRect(6, -30, 12, 7);
      if (k % 3 === 0) { ctx.fillStyle = '#FF8FB1'; ctx.beginPath(); ctx.arc(0, -58, 5, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'pine':
      ctx.fillStyle = '#8E6B4E'; ctx.fillRect(-4, -14, 8, 14);
      for (let i = 0; i < 3; i++) { ctx.fillStyle = '#5FA37A'; ctx.beginPath(); ctx.moveTo(-26 + i * 5, -12 - i * 18); ctx.lineTo(0, -44 - i * 18); ctx.lineTo(26 - i * 5, -12 - i * 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-10 + i * 2, -36 - i * 18); ctx.lineTo(0, -44 - i * 18); ctx.lineTo(10 - i * 2, -36 - i * 18); ctx.fill(); }
      if (k % 4 === 0) { // a snowman friend
        ctx.translate(46, 0); ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(0, -14, 14, 0, Math.PI * 2); ctx.arc(0, -38, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FF9A3D'; ctx.beginPath(); ctx.moveTo(3, -38); ctx.lineTo(14, -36); ctx.lineTo(3, -35); ctx.fill();
        ctx.fillStyle = OUT; ctx.fillRect(-4, -42, 2, 2); ctx.fillRect(2, -42, 2, 2);
      }
      break;
    case 'crater':
      ctx.fillStyle = 'rgba(40,36,80,.5)'; ctx.beginPath(); ctx.ellipse(0, -4, 36, 8, 0, 0, Math.PI * 2); ctx.fill();
      if (k % 3 === 0) { ctx.fillStyle = '#C9C4D6'; ctx.fillRect(-2, -50, 4, 46); ctx.fillStyle = '#FF6B8B'; ctx.beginPath(); ctx.moveTo(2, -50); ctx.lineTo(26, -44); ctx.lineTo(2, -38); ctx.fill(); }
      break;
    case 'palm':
      ctx.strokeStyle = '#8E6B4E'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -40, 0, -80); ctx.stroke();
      ctx.fillStyle = '#2F8A3E';
      for (const a of [-2.5, -1.8, -1.2, -0.5, 0.2]) { ctx.beginPath(); ctx.ellipse(Math.cos(a) * 24, -80 + Math.sin(a) * 10, 28, 8, a, 0, Math.PI * 2); ctx.fill(); }
      if (k % 3 === 0) { ctx.fillStyle = '#FF6B5E'; ctx.beginPath(); ctx.arc(-18, -60, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(-12, -61); ctx.lineTo(-7, -59); ctx.lineTo(-12, -57); ctx.fill(); }
      break;
    case 'rock':
      ctx.fillStyle = '#2F1C24'; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-18, -30); ctx.lineTo(4, -38); ctx.lineTo(26, -16); ctx.lineTo(30, 0); ctx.fill();
      ctx.strokeStyle = '#FF7A3D'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -26); ctx.lineTo(-2, -14); ctx.lineTo(8, -20); ctx.stroke();
      break;
  }
  ctx.restore();
}

// the ground you drive on (drawn in world space)
export function drawGround(ctx, look, terrain, x0, x1, yBottom, t) {
  const i0 = Math.floor(x0 / STEP) - 1, i1 = Math.ceil(x1 / STEP) + 1;
  // the visible ground shape (under bridges the ground dips into a river)
  const vis = i => {
    const x = i * STEP, f = terrain.featureAt(x);
    if (f?.type === 'bridge') { const k = (x - f.x0) / (f.x1 - f.x0); return terrain.hi(i) + Math.sin(k * Math.PI) * 120; }
    return terrain.hi(i);
  };
  ctx.beginPath(); ctx.moveTo(i0 * STEP, yBottom);
  for (let i = i0; i <= i1; i++) ctx.lineTo(i * STEP, vis(i));
  ctx.lineTo(i1 * STEP, yBottom); ctx.closePath();
  ctx.fillStyle = look.dirt; ctx.fill();
  // pebbles in the dirt
  ctx.fillStyle = look.dirt2;
  for (let i = i0; i <= i1; i += 1) {
    if (hash(i, 3) < 0.6) continue;
    const y = vis(i) + 30 + hash(i, 4) * 120;
    ctx.beginPath(); ctx.ellipse(i * STEP, y, 5 + hash(i, 6) * 6, 3 + hash(i, 7) * 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  // the top layer (grass, sand, snow…)
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const topPath = () => { ctx.beginPath(); for (let i = i0; i <= i1; i++) { const y = vis(i) + 6; i === i0 ? ctx.moveTo(i * STEP, y) : ctx.lineTo(i * STEP, y); } };
  topPath(); ctx.lineWidth = 18; ctx.strokeStyle = look.edge; ctx.stroke();
  topPath(); ctx.lineWidth = 12; ctx.strokeStyle = look.top; ctx.stroke();

  // special ground: rivers + bridges, ice, lava
  const seen = new Set();
  for (let x = Math.floor(x0 / 1600) * 1600; x <= x1 + 1600; x += 1600) {
    for (const f of terrain.features(Math.floor(x / 1600))) {
      const key = f.x0;
      if (seen.has(key) || f.x1 < x0 - 100 || f.x0 > x1 + 100) continue;
      seen.add(key);
      if (f.type === 'bridge') drawBridge(ctx, terrain, f, t);
      if (f.type === 'ice') drawIce(ctx, terrain, f);
      if (f.type === 'lava') drawLava(ctx, terrain, f, t);
    }
  }
}

function drawBridge(ctx, T, f, t) {
  // water in the dip
  const ya = T.height(f.x0), yb = T.height(f.x1);
  const wl = Math.max(ya, yb) + 50;
  ctx.fillStyle = '#5FC8F0';
  ctx.beginPath(); ctx.moveTo(f.x0 + 20, wl);
  for (let x = f.x0 + 20; x <= f.x1 - 20; x += 20) ctx.lineTo(x, wl + Math.sin(x * 0.05 + t * 3) * 3);
  ctx.lineTo(f.x1 - 20, wl + 80); ctx.lineTo(f.x0 + 20, wl + 80); ctx.fill();
  // posts and planks
  ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
  for (let x = f.x0; x <= f.x1; x += 120) { const y = T.height(x); ctx.fillStyle = '#8E6B4E'; ctx.fillRect(x - 4, y - 22, 8, 22 + 70); }
  for (let x = f.x0; x < f.x1; x += 22) {
    const y = T.height(x + 11), a = T.slope(x + 11);
    ctx.save(); ctx.translate(x + 11, y + 5); ctx.rotate(a);
    ctx.beginPath(); ctx.roundRect(-10, -5, 20, 10, 2); ctx.fillStyle = x % 44 ? '#C98E5B' : '#B07A4F'; ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // rope rails
  ctx.strokeStyle = '#D9B98C'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = f.x0; x <= f.x1; x += 20) { const y = T.height(x) - 22 + Math.sin(((x - f.x0) % 120) / 120 * Math.PI) * 8; x === f.x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
}

function drawIce(ctx, T, f) {
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = f.x0; x <= f.x1; x += 20) { const y = T.height(x) + 4; x === f.x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.lineWidth = 14; ctx.strokeStyle = '#A9E4FF'; ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
}

function drawLava(ctx, T, f, t) {
  ctx.beginPath();
  for (let x = f.x0; x <= f.x1; x += 10) { const y = T.height(x) + 4; x === f.x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.lineCap = 'round';
  ctx.lineWidth = 22; ctx.strokeStyle = `rgba(255,120,40,${0.35 + Math.sin(t * 4) * 0.1})`; ctx.stroke();
  ctx.lineWidth = 12; ctx.strokeStyle = '#FF8A3D'; ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = '#FFE066'; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.8 + i / 4) % 1, x = f.x0 + (f.x1 - f.x0) * (0.2 + 0.6 * hash(i, f.x0)), y = T.height(x) - k * 40;
    ctx.fillStyle = `rgba(255,200,80,${1 - k})`; ctx.beginPath(); ctx.arc(x, y, 4 + k * 3, 0, Math.PI * 2); ctx.fill();
  }
}

// weather in screen space
export function drawWeather(ctx, look, W, H, t, camX) {
  if (!look.weather) return;
  const n = look.weather === 'snow' ? 70 : 40;
  for (let i = 0; i < n; i++) {
    const sp = look.weather === 'snow' ? 40 : look.weather === 'sand' ? 220 : 30;
    let x = hash(i, 1) * W * 1.5 - camX * 0.6 + (look.weather === 'sand' ? -t * sp : Math.sin(t + i) * 20);
    x = ((x % W) + W) % W;
    let y = hash(i, 2) * H + (look.weather === 'embers' ? -t * sp : t * sp);
    y = ((y % H) + H) % H;
    if (look.weather === 'snow') { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(x, y, 1.5 + hash(i, 3) * 2.5, 0, Math.PI * 2); ctx.fill(); }
    else if (look.weather === 'sand') { ctx.fillStyle = 'rgba(255,230,180,.6)'; ctx.fillRect(x, y, 6, 1.5); }
    else { ctx.fillStyle = `rgba(255,${120 + hash(i, 4) * 100},60,.8)`; ctx.fillRect(x, y, 2.5, 2.5); }
  }
}
