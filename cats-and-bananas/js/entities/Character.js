import { OUTLINE as OUT, ell, shade, star, heart } from '../core/Renderer.js';
import { drawDoodleHat } from '../games/doodle/DoodleArt.js';
import { findHat } from '../games/doodle/DoodleStore.js';
import { RIGS, kindOf } from './rigs/index.js';
import { sizeOf } from './rigs/person.js';

// Characters are drawn from layered shapes in code, so any fur colour,
// pattern and cosmetic can be combined. Real sprite art can replace this later.

export const DEFAULT_CAT = { type: 'cat', pattern: 'plain', colors: { main: '#F4A340', second: '#B5651D', third: '#2E2A33' }, name: '' };
export const DEFAULT_CHICKEN = { type: 'chicken', pattern: 'plain', colors: { main: '#FFE066', second: '#fff', third: '#fff' }, name: '' };

export const RIVALS = {
  cat: { type: 'cat', pattern: 'tabby', colors: { main: '#A7B3C2', second: '#5E6B7A', third: '#FFFFFF' } },
  chicken: { type: 'chicken', pattern: 'plain', colors: { main: '#FFE066', second: '#fff', third: '#fff' } },
};

export const ANCH = {
  cat: { hat: [16, -71], eyes: [[9, -56], [24, -56]], cheeks: [[5, -47], [29, -47]], neck: [12, -37] },
  chicken: { hat: [13, -80], eyes: [[14, -63]], cheeks: [[8, -54], [19, -46]], neck: [14, -46] },
};
for (const [k, r] of Object.entries(RIGS)) ANCH[k] = r.ANCH;
const anch = type => ANCH[type] || ANCH.cat;

// 🐱🐔🐶… the emoji and sound for any crew member
export const heroIcon = hero => kindOf(hero?.type).icon;
export const heroSound = hero => kindOf(hero?.type).sound;
export const heroKind = hero => kindOf(hero?.type).name;

export function drawCharacter(ctx, hero, o = {}) {
  const { x = 0, y = 0, scale = 1, facing = 1, anim = 'idle', t = 0, cos = {}, sleeping = false, alpha = 1, glow = 0, shadow = true } = o;
  ctx.save();
  ctx.translate(x, y);
  if (alpha < 1) ctx.globalAlpha = alpha;
  if (shadow) {
    ctx.fillStyle = 'rgba(40,20,0,.16)';
    ell(ctx, 0, 0, 24 * scale, 5 * scale); ctx.fill();
  }
  ctx.scale(scale * facing, scale);

  const moving = anim === 'walk' || anim === 'run';
  const phase = moving ? t * (anim === 'run' ? 20 : 12) : 0;
  const bob = moving ? -Math.abs(Math.sin(phase)) * 4 : sleeping ? Math.sin(t * 1.5) : Math.sin(t * 2.2) * 1.2;
  let sx = 1, sy = 1;
  if (anim === 'jump') { sx = 0.9; sy = 1.1; }
  else if (anim === 'fall') { sx = 1.04; sy = 0.97; }
  else if (anim === 'crouch') { sx = 1.12; sy = 0.82; }
  else if (anim === 'eat' || anim === 'drink') { sy = 1 + Math.sin(t * 22) * 0.04; }
  else if (anim === 'cast') { sy = 1.06; sx = 0.96; }
  ctx.translate(0, bob);
  ctx.scale(sx, sy);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = OUT;

  if (cos.aura) drawAura(ctx, cos.aura, t);
  if (glow > 0) {
    ctx.fillStyle = `rgba(150,240,150,${0.18 + Math.sin(t * 10) * 0.08})`;
    ell(ctx, 6, -40, 44, 50); ctx.fill();
  }

  if (hero.type === 'person') { const k = sizeOf(hero); ctx.scale(k, k); }
  if (cos.neck === 'starCape') drawCape(ctx, hero.type, t, moving);
  const rig = RIGS[hero.type];
  if (rig) { ctx.save(); rig.draw(ctx, hero, { phase, moving, t, sleeping }); ctx.restore(); }
  else if (hero.type === 'chicken') drawChicken(ctx, phase, moving, t, sleeping);
  else drawCat(ctx, hero, phase, moving, t, sleeping);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = OUT;
  drawCosmetics(ctx, hero.type, cos, t, sleeping);
  ctx.restore();
}

function eye(ctx, x, y, closed, r = 5) {
  ctx.strokeStyle = OUT;
  if (closed) {
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(x, y - 1, r * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    return;
  }
  ell(ctx, x, y, r, r * 1.15); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
  ell(ctx, x + 1, y + 0.5, r * 0.62, r * 0.85); ctx.fillStyle = '#2A1E14'; ctx.fill();
  ell(ctx, x + 2.2, y - 2, r * 0.26, r * 0.26); ctx.fillStyle = '#fff'; ctx.fill();
}

function bodyPattern(ctx, pat, second, third) {
  if (pat === 'tabby') {
    ctx.strokeStyle = second; ctx.lineWidth = 4.5;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * 8 - 3, -48); ctx.quadraticCurveTo(i * 8 + 4, -30, i * 8 - 2, -12); ctx.stroke();
    }
  } else if (pat === 'calico') {
    ctx.fillStyle = second; ell(ctx, -12, -34, 11, 9); ctx.fill();
    ctx.fillStyle = third; ell(ctx, 9, -21, 10, 7); ctx.fill();
    ctx.fillStyle = second; ell(ctx, 15, -38, 7, 5); ctx.fill();
  }
}

function headPattern(ctx, pat, second, third) {
  if (pat === 'tabby') {
    ctx.strokeStyle = second; ctx.lineWidth = 3.5;
    for (const [a, b, c, d] of [[9, -73, 10, -64], [16, -74, 16, -64], [23, -73, 22, -64], [-4, -55, 3, -54], [-4, -50, 3, -50]]) {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
    }
  } else if (pat === 'calico') {
    ctx.fillStyle = third; ell(ctx, 5, -63, 10, 9); ctx.fill();
    ctx.fillStyle = second; ell(ctx, 31, -61, 7, 7); ctx.fill();
  }
}

function drawCat(ctx, h, phase, moving, t, sleeping) {
  const { main, second, third } = h.colors;
  const pat = h.pattern;

  // tail with a banana-peel tip
  ctx.save();
  ctx.translate(-22, -32);
  ctx.rotate(Math.sin(t * 3) * 0.2);
  const tail = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-16, -2, -22, -22, -12, -36); };
  tail(); ctx.lineWidth = 12; ctx.strokeStyle = OUT; ctx.stroke();
  tail(); ctx.lineWidth = 6; ctx.strokeStyle = main; ctx.stroke();
  ell(ctx, -12, -40, 5, 8, 0.3); ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.fillStyle = '#8A5A2B'; ell(ctx, -14, -47, 2, 2.5); ctx.fill();
  ctx.restore();
  ctx.lineWidth = 3; ctx.strokeStyle = OUT;

  // legs
  for (const [lx, off, back] of [[-17, 0, true], [-7, Math.PI, false], [7, Math.PI, true], [17, 0, false]]) {
    const sw = moving ? Math.sin(phase + off) * 5 : 0;
    ctx.beginPath(); ctx.roundRect(lx + sw - 4.5, -18, 9, 18, 4.5);
    ctx.fillStyle = back ? shade(main, -0.15) : main; ctx.fill(); ctx.stroke();
  }

  // body
  ell(ctx, 0, -29, 26, 17); ctx.fillStyle = main; ctx.fill();
  ctx.save(); ell(ctx, 0, -29, 26, 17); ctx.clip();
  bodyPattern(ctx, pat, second, third);
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ell(ctx, 4, -19, 16, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ell(ctx, 0, -29, 26, 17); ctx.stroke();

  // ears
  for (const ex of [6, 26]) {
    ctx.beginPath(); ctx.moveTo(ex - 9, -64); ctx.lineTo(ex - 1, -83); ctx.lineTo(ex + 8, -63); ctx.closePath();
    ctx.fillStyle = (pat === 'calico' && ex === 6) ? third : main; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex - 5, -66); ctx.lineTo(ex - 1, -77); ctx.lineTo(ex + 4, -65); ctx.closePath();
    ctx.fillStyle = '#FFB3C7'; ctx.fill();
  }

  // head
  ell(ctx, 16, -54, 20, 18); ctx.fillStyle = main; ctx.fill();
  ctx.save(); ell(ctx, 16, -54, 20, 18); ctx.clip();
  headPattern(ctx, pat, second, third);
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ell(ctx, 18, -45, 10, 6); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ell(ctx, 16, -54, 20, 18); ctx.stroke();

  // face
  const blink = sleeping || (t % 3.6) < 0.13;
  eye(ctx, 9, -56, blink); eye(ctx, 24, -56, blink);
  ctx.fillStyle = '#FF8FA3';
  ctx.beginPath(); ctx.moveTo(14.5, -49); ctx.lineTo(21.5, -49); ctx.lineTo(18, -45.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, -45.5); ctx.quadraticCurveTo(16, -41.5, 13, -43.5);
  ctx.moveTo(18, -45.5); ctx.quadraticCurveTo(20, -41.5, 23, -43.5);
  ctx.stroke();
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(28, -47); ctx.lineTo(41, -50); ctx.moveTo(28, -45); ctx.lineTo(41, -44);
  ctx.moveTo(6, -47); ctx.lineTo(-6, -50); ctx.moveTo(6, -45); ctx.lineTo(-6, -44);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,150,.35)';
  ell(ctx, 4, -47, 4, 2.5); ctx.fill();
  ell(ctx, 30, -47, 4, 2.5); ctx.fill();
}

function drawChicken(ctx, phase, moving, t, sleeping) {
  const Y = '#FFE066', Y2 = '#FFF4C2', RED = '#FF6B6B', OR = '#F5A623';

  // tail feathers like a banana bunch
  ctx.save(); ctx.translate(-20, -40); ctx.rotate(Math.sin(t * 3) * 0.12);
  for (const [a, len] of [[-0.5, 16], [-0.95, 14], [-0.1, 12]]) {
    ctx.save(); ctx.rotate(a); ell(ctx, -len * 0.6, 0, len * 0.7, 5);
    ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke(); ctx.restore();
  }
  ctx.restore();

  // legs
  ctx.strokeStyle = '#E07A1F'; ctx.lineWidth = 4;
  for (const [lx, off] of [[-7, 0], [8, Math.PI]]) {
    const sw = moving ? Math.sin(phase + off) * 6 : 0;
    ctx.beginPath();
    ctx.moveTo(lx, -16); ctx.lineTo(lx + sw, -2);
    ctx.moveTo(lx + sw - 6, 0); ctx.lineTo(lx + sw, -2); ctx.lineTo(lx + sw + 7, 0);
    ctx.stroke();
  }
  ctx.strokeStyle = OUT; ctx.lineWidth = 3;

  // comb
  ctx.fillStyle = RED;
  for (const [cx, cy, r] of [[7, -76, 5], [13, -80, 5.5], [19, -77, 5]]) { ell(ctx, cx, cy, r, r); ctx.fill(); ctx.stroke(); }

  // banana-shaped body
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-22, -20);
    ctx.bezierCurveTo(-28, -44, -14, -58, 0, -66);
    ctx.bezierCurveTo(10, -77, 27, -72, 26, -56);
    ctx.bezierCurveTo(25, -44, 30, -32, 22, -19);
    ctx.bezierCurveTo(12, -6, -16, -6, -22, -20);
    ctx.closePath();
  };
  body(); ctx.fillStyle = Y; ctx.fill();
  ctx.save(); body(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(ctx, 8, -30, 12, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(138,90,43,.35)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-14, -14); ctx.quadraticCurveTo(-20, -44, 0, -62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, -10); ctx.quadraticCurveTo(-8, -36, 8, -60); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; body(); ctx.stroke();

  // half-peeled skirt
  for (const [px, a] of [[-15, 0.5], [0, 0], [14, -0.5]]) {
    ctx.save(); ctx.translate(px, -14); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(-9, 10, 0, 13); ctx.quadraticCurveTo(9, 10, 7, 0); ctx.closePath();
    ctx.fillStyle = Y2; ctx.fill(); ctx.stroke(); ctx.restore();
  }

  // wing (a peel flap)
  ctx.save(); ctx.translate(-4, -38);
  ctx.rotate(-0.3 + Math.sin(t * (moving ? 16 : 2.5)) * (moving ? 0.35 : 0.08));
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(18, -4, 2, 14); ctx.quadraticCurveTo(-12, 2, 0, -12); ctx.closePath();
  ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.stroke();
  ctx.restore();

  // beak + wattle
  ctx.beginPath(); ctx.moveTo(23, -64); ctx.lineTo(35, -60); ctx.lineTo(23, -55); ctx.closePath();
  ctx.fillStyle = OR; ctx.fill(); ctx.stroke();
  ell(ctx, 25, -51, 3, 5); ctx.fillStyle = RED; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();

  eye(ctx, 14, -63, sleeping || (t % 3.2) < 0.13, 4.6);
  ctx.fillStyle = 'rgba(255,120,150,.35)'; ell(ctx, 8, -54, 4, 2.5); ctx.fill();
}

function drawAura(ctx, aura, t) {
  if (aura === 'rainbowAura') {
    ['#FF6B6B', '#FFB347', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'].forEach((c, i) => {
      ctx.strokeStyle = c; ctx.globalAlpha = 0.35; ctx.lineWidth = 4;
      ell(ctx, 6, -40, 40 + i * 5 + Math.sin(t * 3) * 2, 48 + i * 5); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  } else if (aura === 'sparkleAura') {
    for (let i = 0; i < 6; i++) {
      const a = t * 1.4 + (i * Math.PI) / 3;
      const s = 3 + Math.sin(t * 6 + i) * 1.5;
      star(ctx, 6 + Math.cos(a) * 42, -40 + Math.sin(a) * 46, s + 2, '#FFF3A6', null, 4, 0.35);
    }
  }
}

function drawCape(ctx, type, t, moving) {
  const [nx, ny] = anch(type).neck;
  const flap = Math.sin(t * (moving ? 12 : 2)) * (moving ? 6 : 2);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(nx - 4, ny - 2);
  ctx.quadraticCurveTo(nx - 30, ny + 4, -34 - flap, -8);
  ctx.quadraticCurveTo(-18, -2 + flap * 0.3, -6, -14);
  ctx.quadraticCurveTo(nx - 8, ny + 10, nx + 4, ny + 2);
  ctx.closePath();
  ctx.fillStyle = '#6B5BD6'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
  star(ctx, -18 - flap * 0.5, -16, 3.5, '#FFE066', null);
  star(ctx, -6, -26, 2.5, '#FFE066', null);
  ctx.restore();
}

// 🧵 the kurta you designed at the Lahore tailor (TailorScene sets the look; the save keeps it)
export const KURTA = { col: '#E25C5C', pat: 'plain', emb: '#FFD84D', preview: null };
let kurtaSrc = () => null;
export const setKurtaSource = f => { kurtaSrc = f; };
export function drawKurtaFront(ctx, x, y, k = KURTA.preview || kurtaSrc() || KURTA) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-11, -2); ctx.lineTo(11, -2); ctx.lineTo(13, 20); ctx.quadraticCurveTo(0, 24, -13, 20); ctx.closePath();
  ctx.fillStyle = k.col; ctx.fill();
  ctx.save(); ctx.clip();
  if (k.pat === 'stripes') { ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = -12; i < 14; i += 6) ctx.fillRect(i, -2, 2.5, 26); }
  else if (k.pat === 'dots') { ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = -9; i < 12; i += 6) for (let j = 2; j < 22; j += 6) { ell(ctx, i + (j % 12 ? 3 : 0), j, 1.3, 1.3); ctx.fill(); } }
  else if (k.pat === 'flowers') { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (const [fx, fy] of [[-7, 6], [6, 12], [-4, 17], [8, 2]]) for (let a = 0; a < 5; a++) { ell(ctx, fx + Math.cos(a * 1.26) * 1.8, fy + Math.sin(a * 1.26) * 1.8, 1.1, 1.1); ctx.fill(); } }
  ctx.restore();
  ctx.stroke();
  // the embroidered neckline and placket with little buttons
  ctx.strokeStyle = k.emb; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-8, -1); ctx.quadraticCurveTo(0, 6, 8, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, 14); ctx.stroke();
  ctx.fillStyle = k.emb; for (const by of [6, 10, 14]) { ell(ctx, 2.6, by, 1.1, 1.1); ctx.fill(); }
  ctx.restore();
}

function drawCosmetics(ctx, type, cos, t, sleeping) {
  const a = anch(type);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (cos.neck === 'tailorKurta') { const [nx, ny] = a.neck; drawKurtaFront(ctx, nx, ny + 2); }
  // 👔 job uniforms (see world/Uniforms.js)
  if (cos.neck === 'policeBadge' || cos.neck === 'detectiveCoat' || cos.neck === 'mayorTie' || cos.neck === 'pressVest') {
    const [nx, ny] = a.neck; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
    if (cos.neck === 'policeBadge') {
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3 : 6.5, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(nx + 6 + Math.cos(an) * r, ny + 8 + Math.sin(an) * r); } ctx.closePath();
      ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E8EEF8'; ctx.beginPath(); ctx.moveTo(nx - 7, ny - 2); ctx.lineTo(nx, ny + 4); ctx.lineTo(nx + 7, ny - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (cos.neck === 'detectiveCoat') {
      ctx.fillStyle = '#9C6F45'; ctx.beginPath(); ctx.moveTo(nx - 10, ny - 3); ctx.lineTo(nx, ny + 8); ctx.lineTo(nx + 10, ny - 3); ctx.lineTo(nx + 12, ny + 4); ctx.lineTo(nx, ny + 14); ctx.lineTo(nx - 12, ny + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4A3B2A'; for (const by of [ny + 12, ny + 19]) { ell(ctx, nx + 3, by, 1.6, 1.6); ctx.fill(); }
    } else if (cos.neck === 'mayorTie') {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(nx - 6, ny - 3); ctx.lineTo(nx, ny + 3); ctx.lineTo(nx + 6, ny - 3); ctx.lineTo(nx, ny + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#C8323C'; ctx.beginPath(); ctx.moveTo(nx - 2.5, ny + 2); ctx.lineTo(nx + 2.5, ny + 2); ctx.lineTo(nx + 3.5, ny + 15); ctx.lineTo(nx, ny + 19); ctx.lineTo(nx - 3.5, ny + 15); ctx.closePath(); ctx.fill(); ctx.stroke();
      // the mayor's gold badge, with a tiny banana
      ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.arc(nx + 9, ny + 9, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#C8323C'; ctx.beginPath(); ctx.arc(nx + 9, ny + 9, 1.6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#3A86FF'; ctx.beginPath(); ctx.roundRect(nx - 10, ny + 2, 20, 13, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PRESS', nx, ny + 11);
    }
  }
  if (cos.neck === 'shellNecklace' || cos.neck === 'starCape' || cos.neck === 'bowTie' || cos.neck === 'heartNecklace') {
    const [nx, ny] = a.neck;
    ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    if (cos.neck === 'shellNecklace') {
      ctx.beginPath(); ctx.arc(nx, ny - 8, 12, 0.2 * Math.PI, 0.8 * Math.PI); ctx.strokeStyle = '#F2E6DA'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
      for (const [dx, c] of [[-6, '#FFC4D6'], [0, '#FFE3A3'], [6, '#BDE6FF']]) { ell(ctx, nx + dx, ny + 3 - Math.abs(dx) * 0.4, 3.5, 3); ctx.fillStyle = c; ctx.fill(); ctx.stroke(); }
    } else if (cos.neck === 'bowTie') {
      ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx - 9, ny - 5); ctx.lineTo(nx - 9, ny + 5); ctx.closePath(); ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx + 9, ny - 5); ctx.lineTo(nx + 9, ny + 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ell(ctx, nx, ny, 2.8, 2.8); ctx.fillStyle = '#8A5A2B'; ctx.fill(); ctx.stroke();
    } else if (cos.neck === 'heartNecklace') {
      // the Builder's Heart: a tiny pink crystal that glows
      ctx.beginPath(); ctx.arc(nx, ny - 8, 12, 0.2 * Math.PI, 0.8 * Math.PI); ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
      ctx.globalAlpha = 0.35 + Math.sin(t * 3) * 0.2; ell(ctx, nx, ny + 4, 8, 8); ctx.fillStyle = '#FF8FC8'; ctx.fill(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.moveTo(nx, ny - 1); ctx.lineTo(nx + 4.5, ny + 4); ctx.lineTo(nx, ny + 10); ctx.lineTo(nx - 4.5, ny + 4); ctx.closePath(); ctx.fillStyle = '#FF8FC8'; ctx.fill(); ctx.stroke();
    } else {
      ell(ctx, nx, ny, 4, 3.5); ctx.fillStyle = '#FFE066'; ctx.fill(); ctx.stroke();
    }
  }

  if (cos.face === 'facePaint') {
    for (const [cx, cy] of a.cheeks) {
      ['#FF6B6B', '#FFD84D', '#5BC0EB'].forEach((c, i) => {
        ctx.strokeStyle = c; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(cx - 4, cy - 3 + i * 2.6); ctx.lineTo(cx + 4, cy - 3 + i * 2.6); ctx.stroke();
      });
    }
  } else if (cos.face === 'heartStarStamps') {
    heart(ctx, a.cheeks[0][0], a.cheeks[0][1], 3.6, '#FF4D7A');
    star(ctx, a.cheeks[1][0], a.cheeks[1][1], 4.6, '#FFC233', null);
  }

  if (cos.eyes === 'heartGlasses') {
    for (const [ex, ey] of a.eyes) heart(ctx, ex, ey + 1, 6.5, 'rgba(255,77,122,.85)');
    ctx.strokeStyle = '#FF4D7A'; ctx.lineWidth = 2;
    ctx.beginPath();
    if (a.eyes.length === 2) { ctx.moveTo(a.eyes[0][0] + 6, a.eyes[0][1] - 1); ctx.lineTo(a.eyes[1][0] - 6, a.eyes[1][1] - 1); }
    else { ctx.moveTo(a.eyes[0][0] - 6, a.eyes[0][1] - 1); ctx.lineTo(a.eyes[0][0] - 16, a.eyes[0][1] - 3); }
    ctx.stroke();
  }

  if (cos.eyes === 'speedyGoggles') {
    ctx.strokeStyle = '#8A5A2B'; ctx.lineWidth = 2.5;
    for (const [ex, ey] of a.eyes) {
      ctx.beginPath(); ctx.arc(ex, ey, 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(140,220,255,.55)'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(ex - 4, ey - 4, 3, 3);
    }
    ctx.beginPath();
    if (a.eyes.length === 2) { ctx.moveTo(a.eyes[0][0] + 7, a.eyes[0][1]); ctx.lineTo(a.eyes[1][0] - 7, a.eyes[1][1]); }
    else { ctx.moveTo(a.eyes[0][0] - 7, a.eyes[0][1]); ctx.lineTo(a.eyes[0][0] - 18, a.eyes[0][1] - 2); }
    ctx.stroke();
  }

  if (cos.eyes === 'sunglasses') {
    ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 2;
    for (const [ex, ey] of a.eyes) {
      ctx.beginPath(); ctx.roundRect(ex - 6.5, ey - 5, 13, 9.5, 3.5);
      ctx.fillStyle = '#2A1E14'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(ex - 4, ey - 3, 3, 2);
    }
    ctx.beginPath();
    if (a.eyes.length === 2) { ctx.moveTo(a.eyes[0][0] + 6, a.eyes[0][1] - 1); ctx.lineTo(a.eyes[1][0] - 6, a.eyes[1][1] - 1); }
    else { ctx.moveTo(a.eyes[0][0] - 6, a.eyes[0][1] - 1); ctx.lineTo(a.eyes[0][0] - 16, a.eyes[0][1] - 3); }
    ctx.stroke();
  }

  if (cos.hat) {
    const [hx, hy] = a.hat;
    ctx.save(); ctx.translate(hx, hy); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    switch (cos.hat) {
      case 'doodleHat':
        drawDoodleHat(ctx, findHat(cos.doodleHat));
        break;
      case 'partyHat':
        ctx.beginPath(); ctx.moveTo(-10, 3); ctx.lineTo(0, -24); ctx.lineTo(10, 3); ctx.closePath();
        ctx.fillStyle = '#B79CFF'; ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(5, -2); ctx.moveTo(-3, -15); ctx.lineTo(4, -12); ctx.stroke();
        ctx.strokeStyle = OUT; ctx.lineWidth = 2;
        ell(ctx, 0, -25, 4.5, 4.5); ctx.fillStyle = '#FF8FB1'; ctx.fill(); ctx.stroke();
        break;
      case 'policeCap':
        ctx.beginPath(); ctx.ellipse(0, 0, 14, 11, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#1E2F55'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(-14, -3, 28, 5, 2); ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(6, 3, 12, 3.5, 0, 0, Math.PI); ctx.fillStyle = '#111A33'; ctx.fill(); ctx.stroke();
        ell(ctx, 0, -6, 3, 3); ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.stroke();
        break;
      case 'detectiveHat':
        ell(ctx, 0, 1, 18, 4.5); ctx.fillStyle = '#7A5A3A'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-11, 0); ctx.quadraticCurveTo(-11, -15, 0, -14); ctx.quadraticCurveTo(11, -15, 11, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3A2A1A'; ctx.fillRect(-11, -5, 22, 4);
        break;
      case 'topHat':
        ctx.beginPath(); ctx.roundRect(-10, -20, 20, 20, 3); ctx.fillStyle = '#3B2F4A'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FF8FB1'; ctx.fillRect(-9, -6, 18, 4);
        ell(ctx, 0, 1, 16, 4); ctx.fillStyle = '#3B2F4A'; ctx.fill(); ctx.stroke();
        break;
      case 'explorerHat':
        ell(ctx, 0, 1, 19, 5); ctx.fillStyle = '#C8A165'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 0, 12, 13, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#D9B47A'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7A5230'; ctx.fillRect(-12, -5, 24, 4);
        break;
      case 'flowerCrown':
        ctx.strokeStyle = '#5DBB63'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 10, 16, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        [['#FF8FB1', -14], ['#FFE066', -7], ['#B79CFF', 0], ['#FFE066', 7], ['#FF8FB1', 14]].forEach(([c, dx]) => {
          const dy = 10 - Math.sqrt(Math.max(0, 256 - dx * dx));
          for (let p = 0; p < 5; p++) {
            const ang = (p / 5) * Math.PI * 2 + t * 0.5;
            ctx.fillStyle = c; ell(ctx, dx + Math.cos(ang) * 2.6, dy + Math.sin(ang) * 2.6, 2.4, 2.4); ctx.fill();
          }
          ctx.fillStyle = '#fff'; ell(ctx, dx, dy, 1.4, 1.4); ctx.fill();
        });
        break;
      case 'leafCrown':
        ctx.strokeStyle = '#8A6142'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 10, 16, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
        [['#FF9F43', -14, -0.8], ['#FFC233', -7, -0.4], ['#E8664B', 0, 0], ['#FFC233', 7, 0.4], ['#FF9F43', 14, 0.8]].forEach(([c, dx, r]) => {
          const dy = 10 - Math.sqrt(Math.max(0, 256 - dx * dx));
          ell(ctx, dx, dy - 4, 3.5, 7, r); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
        });
        break;
      case 'alienAntenna': {
        // a green headband with two wobbly glowing antennae
        ctx.beginPath(); ctx.roundRect(-15, -2, 30, 7, 3.5); ctx.fillStyle = '#7CE8A3'; ctx.fill(); ctx.stroke();
        for (const s of [-1, 1]) {
          const wob = Math.sin(t * 6 + s) * 3;
          ctx.beginPath(); ctx.moveTo(s * 7, -1); ctx.quadraticCurveTo(s * 10, -14, s * 13 + wob, -24); ctx.stroke();
          ell(ctx, s * 13 + wob, -26, 5, 5); ctx.fillStyle = '#8CFF78'; ctx.fill(); ctx.stroke();
          ell(ctx, s * 13 + wob - 1.5, -27.5, 1.6, 1.6); ctx.fillStyle = '#fff'; ctx.fill();
        }
        break;
      }
      case 'spaceHelmet': {
        // a round glass bubble with a little antenna
        ctx.globalAlpha = 0.35; ell(ctx, 0, 14, 30, 30); ctx.fillStyle = '#BDE6FF'; ctx.fill(); ctx.globalAlpha = 1;
        ell(ctx, 0, 14, 30, 30); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 14, 24, 3.6, 4.3); ctx.stroke();
        ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(10, -14); ctx.lineTo(16, -26); ctx.stroke();
        ell(ctx, 16, -28, 3.5, 3.5); ctx.fillStyle = Math.sin(t * 5) > 0 ? '#FF6B8B' : '#FFE066'; ctx.fill(); ctx.stroke();
        break;
      }
      case 'snowHat':
        ctx.beginPath(); ctx.ellipse(0, 2, 14, 15, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#FF8FB1'; ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
        for (const dx of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(dx, -1); ctx.lineTo(dx, -10); ctx.stroke(); }
        ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(-15, -2, 30, 7, 3.5); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke();
        ell(ctx, 0, -14, 5.5, 5.5); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
        break;
      case 'racingHelmet':
        ctx.beginPath(); ctx.ellipse(0, 3, 16, 17, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#FF6B5E'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillRect(-3, -13, 6, 15);
        ctx.beginPath(); ctx.roundRect(-17, -1, 34, 6, 3); ctx.fillStyle = '#FFD84D'; ctx.fill(); ctx.stroke();
        break;
      case 'hardHat':
        ctx.beginPath(); ctx.ellipse(0, 2, 15, 15, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#FFC233'; ctx.fill(); ctx.stroke();
        ell(ctx, 0, 2, 19, 4.5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFE680'; ctx.fillRect(-2.5, -12, 5, 13);
        break;
      case 'minerLamp':
        ctx.beginPath(); ctx.ellipse(0, 2, 15, 14, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#8F8BAD'; ctx.fill(); ctx.stroke();
        ell(ctx, 0, -6, 5.5, 5.5); ctx.fillStyle = '#FFF3A6'; ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 0.3 + Math.sin(t * 4) * 0.1; ell(ctx, 0, -6, 12, 12); ctx.fillStyle = '#FFF3A6'; ctx.fill(); ctx.globalAlpha = 1;
        break;
      case 'aviatorCap':
        ctx.beginPath(); ctx.ellipse(0, 3, 15, 15, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#A9744A'; ctx.fill(); ctx.stroke();
        for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s2 * 7, -4, 6, 5, 0, 0, Math.PI * 2); ctx.fillStyle = '#9ED8FF'; ctx.fill(); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(-1, -4); ctx.lineTo(1, -4); ctx.stroke();
        break;
      case 'goldenCrown':
        ctx.beginPath();
        ctx.moveTo(-12, 2); ctx.lineTo(-12, -12); ctx.lineTo(-6, -5); ctx.lineTo(0, -16); ctx.lineTo(6, -5); ctx.lineTo(12, -12); ctx.lineTo(12, 2); ctx.closePath();
        ctx.fillStyle = '#FFC233'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FF6B6B'; ell(ctx, 0, -4, 2.5, 2.5); ctx.fill();
        if (Math.sin(t * 3) > 0.7) star(ctx, 9, -14, 3, '#fff', null, 4, 0.3);
        break;
    }
    ctx.restore();
  }
}
