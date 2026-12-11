import { OUTLINE as OUT, ell, heart, text } from '../core/Renderer.js';
import { drawCharacter } from './Character.js';

// Mrs. Peapod: a kind grandma bunny who runs the vegetable stall.
export function drawPeapod(ctx, x, y, t, facing = 1, happy = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(40,20,0,.16)'; ell(ctx, 0, 0, 24, 5); ctx.fill();
  ctx.scale(facing, 1);
  ctx.translate(0, Math.sin(t * 2) * 1.5 - (happy ? Math.abs(Math.sin(t * 8)) * 6 : 0));
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;

  for (const [ex, rot] of [[-6, -0.18], [9, 0.15 + Math.sin(t * 1.7) * 0.05]]) {
    ell(ctx, ex, -94, 6.5, 19, rot); ctx.fillStyle = '#F2E6DA'; ctx.fill(); ctx.stroke();
    ell(ctx, ex, -92, 3, 13, rot); ctx.fillStyle = '#FFB3C7'; ctx.fill();
  }
  // dress
  ctx.beginPath(); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(-25, -42, 0, -47); ctx.quadraticCurveTo(25, -42, 22, 0); ctx.closePath();
  ctx.fillStyle = '#8FB3FF'; ctx.fill(); ctx.stroke();
  // apron
  ctx.beginPath(); ctx.roundRect(-12, -36, 24, 31, 7); ctx.fillStyle = '#FFF6E5'; ctx.fill(); ctx.stroke();
  heart(ctx, 0, -20, 4, '#FF8FB1');
  // arms
  for (const ax of [-21, 21]) { ell(ctx, ax, -26, 6, 6); ctx.fillStyle = '#F2E6DA'; ctx.fill(); ctx.stroke(); }
  // head
  ell(ctx, 2, -62, 18, 16); ctx.fillStyle = '#F2E6DA'; ctx.fill(); ctx.stroke();
  // headscarf
  ctx.beginPath(); ctx.ellipse(2, -64, 19.5, 15, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath();
  ctx.fillStyle = '#FF8FB1'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff';
  for (const [dx, dy] of [[-8, -70], [2, -75], [12, -70]]) { ell(ctx, dx, dy, 2, 2); ctx.fill(); }
  // glasses + eyes
  ctx.lineWidth = 2;
  for (const gx of [-4, 9]) { ell(ctx, gx, -58, 5.5, 5.5); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(1.5, -58); ctx.lineTo(3.5, -58); ctx.stroke();
  ctx.fillStyle = '#2A1E14';
  const blink = (t % 4) < 0.12;
  for (const gx of [-4, 9]) { if (blink) { ctx.fillRect(gx - 2.5, -58, 5, 1.5); } else { ell(ctx, gx, -58, 2, 2.4); ctx.fill(); } }
  ell(ctx, 3, -51, 2.5, 2); ctx.fillStyle = '#FF8FA3'; ctx.fill();
  ctx.beginPath(); ctx.arc(3, -50, 4, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,150,.4)'; ell(ctx, -9, -51, 3.5, 2.2); ctx.fill(); ell(ctx, 15, -51, 3.5, 2.2); ctx.fill();
  ctx.restore();
}

// A friendly NPC drawn like a hero (Zippy and future friends).
export class NPC {
  constructor(id, name, hero, cos = {}) {
    this.id = id; this.name = name; this.hero = hero; this.cos = cos;
    this.x = 0; this.y = 450; this.facing = 1; this.anim = 'idle'; this.t = 0; this.visible = false;
  }
  update(dt) { this.t += dt; }
  draw(ctx) {
    if (!this.visible) return;
    drawCharacter(ctx, this.hero, { x: this.x, y: this.y, facing: this.facing, anim: this.anim, t: this.t + 1.3, cos: this.cos });
    text(ctx, this.name, this.x, this.y - 100, { size: 15, width: 4 });
  }
}
