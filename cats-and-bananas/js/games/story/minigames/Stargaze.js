import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, rng } from '../../../core/Renderer.js';

// Level 4: at the old observatory, tap the stars in order to draw constellations.
// The last one is a big arrow… pointing back home to the lab.
const SHAPES = [
  { name: 'The Great Banana', icon: '🍌', pts: [[0.05, 0.35], [0.2, 0.62], [0.4, 0.78], [0.62, 0.8], [0.82, 0.66], [0.95, 0.42], [0.8, 0.52], [0.6, 0.6], [0.4, 0.56], [0.22, 0.44]], close: true },
  { name: 'The Happy Heart', icon: '💖', pts: [[0.5, 0.9], [0.2, 0.6], [0.12, 0.32], [0.3, 0.12], [0.5, 0.3], [0.7, 0.12], [0.88, 0.32], [0.8, 0.6]], close: true },
  { name: 'The Way Home', icon: '🏠', pts: [[0.05, 0.55], [0.55, 0.55], [0.55, 0.25], [0.95, 0.6], [0.55, 0.95], [0.55, 0.68], [0.05, 0.68]], close: true },
];

export class Stargaze {
  constructor(scene) {
    this.scene = scene;
    this.fullscreen = true;
    this.hud = false;
    this.i = 0;      // which constellation
    this.k = 0;      // next star to tap
    this.t = 0;
    this.glowT = 0;
    this.wrong = null;
    this.done = false;
    const r = rng(9);
    this.bg = Array.from({ length: 120 }, () => ({ x: r(), y: r(), s: 0.5 + r() * 1.5, p: r() * 6 }));
  }

  box() {
    const { w } = this.scene.game.view;
    const bw = Math.min(560, w - 120), bh = 300;
    return { x: w / 2 - bw / 2, y: 140, w: bw, h: bh };
  }
  pos(p) { const b = this.box(); return { x: b.x + p[0] * b.w, y: b.y + p[1] * b.h }; }

  update(dt) {
    this.t += dt;
    if (this.wrong) { this.wrong.t -= dt; if (this.wrong.t <= 0) this.wrong = null; }
    if (this.glowT > 0) {
      this.glowT -= dt;
      if (this.glowT <= 0) {
        this.i++; this.k = 0;
        if (this.i >= SHAPES.length) this.finish();
      }
      return;
    }
    if (this.done) return;
    const S = SHAPES[this.i];
    const taps = [...Input.taps];
    if (Input.consume('jump')) taps.push(this.pos(S.pts[this.k])); // keyboard players can press Space
    for (const tp of taps) {
      const target = this.pos(S.pts[this.k]);
      if (Math.hypot(tp.x - target.x, tp.y - target.y) < 46) {
        this.k++;
        Audio.tone?.(520 + this.k * 70, 0.25, { type: 'triangle', vol: 0.2 });
        this.scene.particles.burst(target.x, target.y, 8, { type: 'sparkle', color: '#FFF3A6', speed: 100, life: 0.5, size: 6 });
        if (this.k >= S.pts.length) { this.glowT = 2.2; Audio.sfx('chime'); this.scene.particles.confetti(target.x, target.y, 30); }
        break;
      } else {
        const other = S.pts.some(p => { const q = this.pos(p); return Math.hypot(tp.x - q.x, tp.y - q.y) < 40; });
        if (other) { this.wrong = { x: tp.x, y: tp.y, t: 0.5 }; Audio.sfx('boop'); }
      }
    }
  }

  async finish() {
    this.done = true;
    Audio.sfx('fanfare');
    await this.scene.say([
      { who: 'hoot', text: 'Hoo-hoo! Look… the last stars make an arrow. It points over the hills… straight to the lab!' },
      { who: 'hero', text: "Home Sweet Lab. That's where all of this started." },
    ]);
    if (this.scene.exited) return;
    this.scene.endMini({ fade: true });
  }

  draw(ctx) {
    const { w, h } = this.scene.game.view;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0E0C2C'); g.addColorStop(1, '#3A2F78');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (const b of this.bg) { ctx.globalAlpha = 0.35 + Math.sin(this.t * 1.5 + b.p) * 0.3; ctx.fillStyle = '#fff'; ell(ctx, b.x * w, b.y * h, b.s, b.s); ctx.fill(); }
    ctx.globalAlpha = 1;
    // telescope silhouette
    ctx.fillStyle = '#1C1A40';
    ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h - 60); ctx.quadraticCurveTo(w / 2, h - 110, w, h - 60); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();

    const S = SHAPES[Math.min(this.i, SHAPES.length - 1)];
    const pts = S.pts.map(p => this.pos(p));
    const complete = this.glowT > 0 || this.done;
    // lines
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = complete ? '#FFE066' : 'rgba(255,243,166,.85)'; ctx.lineWidth = complete ? 6 : 4;
    const upto = complete ? pts.length : this.k;
    if (upto > 1) {
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (let j = 1; j < upto; j++) ctx.lineTo(pts[j].x, pts[j].y);
      if (complete && S.close) ctx.closePath();
      ctx.stroke();
    }
    if (complete) {
      ctx.globalAlpha = 0.25; ctx.fillStyle = '#FFE066'; ctx.fill(); ctx.globalAlpha = 1;
      const b = this.box();
      text(ctx, `${S.icon} ${S.name}!`, w / 2, b.y + b.h + 40, { size: 30, color: '#FFE066', width: 7 });
    }
    // stars
    pts.forEach((p, j) => {
      const lit = j < this.k || complete;
      const next = j === this.k && !complete;
      if (next) { ctx.fillStyle = `rgba(255,243,166,${0.3 + Math.sin(this.t * 6) * 0.2})`; ell(ctx, p.x, p.y, 30, 30); ctx.fill(); }
      star(ctx, p.x, p.y, lit ? 13 : 11, lit ? '#FFE066' : '#FFFFFF', OUT);
      if (!complete) text(ctx, String(j + 1), p.x + 16, p.y - 16, { size: 14, color: '#fff', width: 3 });
    });
    if (this.wrong) text(ctx, '?', this.wrong.x, this.wrong.y - 30, { size: 24, color: '#FF9DB0', width: 4 });

    rr(ctx, w / 2 - 180, 40, 360, 40, 18); ctx.fillStyle = 'rgba(255,246,229,.95)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    text(ctx, `🔭 Tap the stars 1 → ${pts.length} in order (${Math.min(this.i + 1, 3)}/3)`, w / 2, 60, { size: 18, color: OUT, stroke: null });
  }
}
