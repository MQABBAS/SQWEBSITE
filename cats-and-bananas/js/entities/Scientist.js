import { CONFIG } from '../config.js';
import { Audio } from '../core/Audio.js';
import { Save } from '../core/Save.js';
import { OUTLINE as OUT, ell, rr, text } from '../core/Renderer.js';

// Dr. Peel: sleepy scientist. Cycle: sleep (5 s) → snort warning (1 s) → looking (2 s).
export class Scientist {
  constructor() {
    this.state = 'sleep';
    this.timer = 0;
    this.t = 0;
    this.mumble = 0;
  }

  get looking() { return this.state === 'look'; }

  update(dt) {
    this.t += dt; this.timer += dt;
    const S = CONFIG.SCIENTIST;
    const sleep = S.sleep * (Save.data.settings.calmMode ? 1.5 : 1);
    if (this.state === 'sleep' && this.timer >= sleep) { this.state = 'warn'; this.timer = 0; Audio.sfx('snort'); }
    else if (this.state === 'warn' && this.timer >= S.warn) { this.state = 'look'; this.timer = 0; }
    else if (this.state === 'look' && this.timer >= S.look) { this.state = 'sleep'; this.timer = 0; }
    if (this.mumble > 0) this.mumble -= dt;
  }

  // Seconds until Dr. Peel looks next (used for the status chip).
  get timeToLook() {
    const S = CONFIG.SCIENTIST;
    const sleep = S.sleep * (Save.data.settings.calmMode ? 1.5 : 1);
    if (this.state === 'sleep') return sleep - this.timer + S.warn;
    if (this.state === 'warn') return S.warn - this.timer;
    return 0;
  }

  draw(ctx, x, floorY) {
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    const deskTop = floorY - 95;

    // chair
    rr(ctx, x + 30, deskTop - 40, 14, 110, 6); ctx.fillStyle = '#6B5BD6'; ctx.fill(); ctx.stroke();

    // body (behind desk)
    const lift = this.state === 'sleep' ? 0 : this.state === 'warn' ? Math.min(1, this.timer * 3) * 0.6 : 1;
    const headX = x + 10 - lift * 4;
    const headY = deskTop - 22 - lift * 34;
    rr(ctx, x - 14, deskTop - 58, 52, 70, 20); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#C9D6DD'; ctx.beginPath(); ctx.moveTo(x + 12, deskTop - 50); ctx.lineTo(x + 12, deskTop + 8); ctx.stroke();
    ctx.strokeStyle = OUT;

    // head
    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(this.state === 'sleep' ? 0.5 + Math.sin(this.t * 1.5) * 0.05 : -0.05);
    ctx.fillStyle = '#D9DDE3';
    for (const [hx, hy, r] of [[-16, -6, 9], [-10, -16, 10], [2, -20, 10], [14, -14, 9], [18, -2, 8]]) { ell(ctx, hx, hy, r, r); ctx.fill(); ctx.stroke(); }
    ell(ctx, 0, 0, 19, 18); ctx.fillStyle = '#FFD9B8'; ctx.fill(); ctx.stroke();
    // goggles on forehead
    ctx.fillStyle = '#7CE8A3';
    for (const gx of [-8, 7]) { ell(ctx, gx, -12, 6, 4.5); ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
    ctx.lineWidth = 2.4;
    if (this.state === 'sleep') {
      for (const ex of [-7, 6]) { ctx.beginPath(); ctx.arc(ex, 0, 3.5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke(); }
      ell(ctx, 0, 9, 3, 2 + Math.sin(this.t * 3)); ctx.fillStyle = '#B5655A'; ctx.fill();
    } else {
      const big = this.state === 'look' ? 5 : 3.5;
      for (const ex of [-7, 6]) {
        ell(ctx, ex, 0, big, big + 1); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
        ell(ctx, ex - (this.state === 'look' ? 2 : 0), 0.5, big * 0.5, big * 0.6); ctx.fillStyle = '#2A1E14'; ctx.fill();
      }
      ell(ctx, 0, 10, 3, this.state === 'look' ? 3.5 : 2); ctx.fillStyle = '#B5655A'; ctx.fill();
    }
    ctx.restore();

    // arms on desk
    ell(ctx, x - 20, deskTop - 6, 14, 8); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();

    // desk
    rr(ctx, x - 90, deskTop, 175, 14, 6); ctx.fillStyle = '#C98B55'; ctx.fill(); ctx.stroke();
    rr(ctx, x - 80, deskTop + 14, 14, floorY - deskTop - 14, 4); ctx.fill(); ctx.stroke();
    rr(ctx, x + 60, deskTop + 14, 14, floorY - deskTop - 14, 4); ctx.fill(); ctx.stroke();
    // beaker + coffee
    ctx.beginPath(); ctx.moveTo(x - 70, deskTop); ctx.lineTo(x - 66, deskTop - 26); ctx.lineTo(x - 54, deskTop - 26); ctx.lineTo(x - 50, deskTop); ctx.closePath();
    ctx.fillStyle = 'rgba(255,143,177,.8)'; ctx.fill(); ctx.stroke();
    rr(ctx, x + 50, deskTop - 18, 16, 18, 4); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();

    // bubbles above head
    if (this.state === 'sleep') {
      for (let i = 0; i < 3; i++) {
        const k = (this.t * 0.6 + i / 3) % 1;
        text(ctx, 'z', headX + 22 + k * 30, headY - 24 - k * 50, { size: 14 + k * 14, color: '#fff', width: 4 });
      }
    } else if (this.state === 'warn') {
      text(ctx, 'SNORT!', headX + 40, headY - 50, { size: 20, color: '#FFE066', width: 5 });
      text(ctx, '!', headX, headY - 58, { size: 40, color: '#FFC233', width: 6 });
    } else {
      text(ctx, '👀', headX, headY - 56, { size: 30, stroke: null });
    }
    if (this.mumble > 0) {
      rr(ctx, headX - 150, headY - 100, 140, 40, 18); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
      text(ctx, 'Silly dream…', headX - 80, headY - 80, { size: 17, color: OUT, stroke: null });
    }
    ctx.restore();
  }
}
