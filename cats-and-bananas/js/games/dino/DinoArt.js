// 🦴 Fossil bone drawings for Dinosaur Dig. Every bone is drawn centred on (0,0) in its own
// w × h box, so the same drawing works in the dirt, in your hand and on the museum stand.
import { OUTLINE as OUT, ell, rr } from '../../core/Renderer.js';

export const BONE = '#F3E6C8', BONE_D = '#D9C59C';

function vert(ctx, x, y, r) { ell(ctx, x, y, r, r * 0.9); ctx.fill(); ctx.stroke(); }

export function drawBone(ctx, b, { x = 0, y = 0, scale = 1, rot = b.rot || 0, alpha = 1, crack = 0, ghost = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale, scale); ctx.globalAlpha *= alpha;
  ctx.fillStyle = ghost ? 'rgba(255,255,255,.25)' : BONE; ctx.strokeStyle = ghost ? 'rgba(255,255,255,.7)' : OUT;
  ctx.lineWidth = 2.2 / scale * Math.min(1.6, scale); ctx.lineJoin = 'round';
  if (ghost) ctx.setLineDash([5 / scale, 4 / scale]);
  const w = b.w, h = b.h;
  switch (b.kind) {
    case 'skull': {
      const v = b.v;
      if (v === 'horned') { // frill + three horns
        ctx.beginPath(); ctx.ellipse(-w * 0.28, -h * 0.05, w * 0.26, h * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (const [hx, hy, l] of [[w * 0.05, -h * 0.25, 0.34], [w * 0.18, -h * 0.28, 0.3], [w * 0.38, -h * 0.05, 0.16]]) { ctx.beginPath(); ctx.moveTo(hx - 4, hy + 2); ctx.lineTo(hx + w * l * 0.6, hy - h * l); ctx.lineTo(hx + 5, hy + 3); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      }
      if (v === 'crest') { ctx.beginPath(); ctx.moveTo(-w * 0.1, -h * 0.1); ctx.lineTo(-w * 0.5, -h * 0.5); ctx.lineTo(-w * 0.05, -h * 0.35); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      const sw = v === 'crest' ? w * 0.7 : v === 'horned' ? w * 0.55 : w, sx = v === 'crest' ? w * 0.12 : v === 'horned' ? w * 0.2 : 0;
      ctx.beginPath(); ctx.moveTo(sx - sw / 2, -h * 0.35); ctx.quadraticCurveTo(sx - sw * 0.1, -h * 0.6, sx + sw * 0.3, -h * 0.3); ctx.lineTo(sx + sw / 2, -h * 0.05);
      ctx.lineTo(sx + sw / 2, h * 0.1); ctx.lineTo(sx - sw / 2, h * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
      // jaw + teeth
      ctx.beginPath(); ctx.moveTo(sx - sw * 0.45, h * 0.2); ctx.lineTo(sx + sw * 0.48, h * 0.22); ctx.lineTo(sx + sw * 0.4, h * 0.45); ctx.lineTo(sx - sw * 0.3, h * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (!ghost && (v === 'rex' || !v)) { ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const tx = sx - sw * 0.15 + i * sw * 0.13; ctx.beginPath(); ctx.moveTo(tx, h * 0.12); ctx.lineTo(tx + 3, h * 0.24); ctx.lineTo(tx + 6, h * 0.12); ctx.fill(); ctx.stroke(); } ctx.fillStyle = BONE; }
      ctx.fillStyle = ghost ? 'transparent' : '#5A4636'; ell(ctx, sx - sw * 0.12, -h * 0.2, Math.max(2.5, sw * 0.08), Math.max(2.5, h * 0.12)); ctx.fill();
      break;
    }
    case 'spine': { const n = Math.max(4, Math.round(w / 14)); for (let i = 0; i < n; i++) { const vx = -w / 2 + (i + 0.5) * w / n; vert(ctx, vx, Math.sin(i / (n - 1) * Math.PI) * -h * 0.3, h * 0.5); ctx.beginPath(); ctx.moveTo(vx, -h * 0.4); ctx.lineTo(vx, -h * 0.9); ctx.stroke(); } break; }
    case 'tail': {
      const n = Math.max(4, Math.round(w / 13));
      for (let i = 0; i < n; i++) { const k = i / (n - 1), vx = w / 2 - (i + 0.5) * w / n; vert(ctx, vx, k * h * 0.2, h * 0.45 * (1 - k * 0.6)); }
      if (b.v === 'spikes') for (const s of [-1, 1]) for (const k of [0.05, 0.22]) { const sx = -w / 2 + w * k; ctx.beginPath(); ctx.moveTo(sx - 4, 0); ctx.lineTo(sx - 8, s * h * 0.9); ctx.lineTo(sx + 4, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      if (b.v === 'club') { ell(ctx, -w / 2 + 6, h * 0.1, h * 0.55, h * 0.45); ctx.fill(); ctx.stroke(); }
      break;
    }
    case 'ribs': { for (let i = 0; i < 5; i++) { const rx = -w / 2 + 6 + i * (w - 12) / 4; ctx.beginPath(); ctx.moveTo(rx, -h / 2); ctx.quadraticCurveTo(rx + 10, 0, rx + 2, h / 2); ctx.lineWidth = 4.5; ctx.strokeStyle = ghost ? 'rgba(255,255,255,.7)' : OUT; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = ghost ? 'rgba(255,255,255,.3)' : BONE; ctx.stroke(); } ctx.lineWidth = 2.2; ctx.strokeStyle = ghost ? 'rgba(255,255,255,.7)' : OUT; break; }
    case 'leg': case 'arm': {
      const t = Math.max(4, w * 0.32);
      rr(ctx, -t / 2, -h / 2, t, h * 0.52, t / 2); ctx.fill(); ctx.stroke();
      rr(ctx, -t / 2 + 2, h * 0.02, t * 0.85, h * 0.4, t / 2); ctx.fill(); ctx.stroke();
      ell(ctx, 0, -h / 2 + 2, t * 0.7, t * 0.55); ctx.fill(); ctx.stroke();
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(0, h * 0.42); ctx.lineTo(k * w * 0.45 + w * 0.15, h / 2); ctx.lineWidth = 4; ctx.stroke(); } ctx.lineWidth = 2.2;
      break;
    }
    case 'plates': { const n = 6; for (let i = 0; i < n; i++) { const px = -w / 2 + (i + 0.5) * w / n, ph = h * (0.55 + Math.sin(i / (n - 1) * Math.PI) * 0.45); ctx.beginPath(); ctx.moveTo(px - w / n * 0.45, h / 2); ctx.lineTo(px, h / 2 - ph); ctx.lineTo(px + w / n * 0.45, h / 2); ctx.closePath(); ctx.fill(); ctx.stroke(); } break; }
    case 'wing': {
      ctx.fillStyle = ghost ? 'rgba(255,255,255,.15)' : 'rgba(243,230,200,.45)'; ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(-w / 2, -h / 2); ctx.lineTo(-w * 0.2, h / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ghost ? 'rgba(255,255,255,.25)' : BONE; rr(ctx, -w / 2, -h / 2 - 3, w, 7, 3.5); ctx.save(); ctx.translate(0, 0); ctx.restore();
      ctx.beginPath(); ctx.moveTo(w / 2, -2); ctx.lineTo(-w / 2, -h / 2 - 2); ctx.lineTo(-w / 2 + 3, -h / 2 + 4); ctx.lineTo(w / 2, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'armour': { ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); ctx.quadraticCurveTo(0, -h, w / 2, h / 2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = ghost ? 'transparent' : BONE_D; for (let i = 0; i < 9; i++) { const k = (i + 0.5) / 9, ax = -w / 2 + k * w, ay = h / 2 - Math.sin(k * Math.PI) * h * 0.75; ell(ctx, ax, ay + 6, 4, 4); ctx.fill(); ctx.stroke(); } break; }
  }
  if (crack && !ghost) { ctx.setLineDash([]); ctx.strokeStyle = '#7A4E2D'; ctx.lineWidth = 1.6; for (let c = 0; c < Math.min(3, crack); c++) { ctx.beginPath(); ctx.moveTo(-w * 0.2 + c * w * 0.2, -h * 0.3); ctx.lineTo(-w * 0.15 + c * w * 0.2, 0); ctx.lineTo(-w * 0.22 + c * w * 0.2, h * 0.25); ctx.stroke(); } }
  ctx.setLineDash([]);
  ctx.restore();
}

// a cartoon body behind the bones, for the "it's alive!" moment
export function drawBody(ctx, dino, x, y, s, t, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= alpha; ctx.fillStyle = dino.color; ctx.strokeStyle = OUT; ctx.lineWidth = 3 / s;
  const bones = dino.bones;
  for (const b of bones) {
    if (b.kind === 'ribs' || b.kind === 'plates') continue;
    ctx.save(); ctx.translate(b.x, b.y + (b.kind === 'tail' ? Math.sin(t * 4) * 3 : 0)); ctx.rotate(b.rot || 0);
    if (b.kind === 'wing') { ctx.beginPath(); ctx.moveTo(b.w / 2, 0); ctx.lineTo(-b.w / 2, -b.h / 2 - 2); ctx.lineTo(-b.w * 0.2, b.h / 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (b.kind === 'leg' || b.kind === 'arm') { rr(ctx, -b.w * 0.45, -b.h / 2 - 4, b.w * 0.9, b.h + 6, b.w * 0.4); ctx.fill(); ctx.stroke(); }
    else { ell(ctx, 0, 0, b.w * 0.56, b.h * (b.kind === 'skull' ? 0.75 : b.kind === 'armour' ? 0.7 : 1.4)); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}
