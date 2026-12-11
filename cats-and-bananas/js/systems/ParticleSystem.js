import { ell, star, text } from '../core/Renderer.js';

// Bubbles, sparkles, confetti, leaves, floating text…
export class Particles {
  constructor() { this.list = []; }

  add(p) {
    this.list.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, age: 0, size: 4, color: '#fff', type: 'dot', rot: 0, vr: 0, wob: 0, seed: Math.random() * 10, ...p });
    if (this.list.length > 500) this.list.shift();
  }

  burst(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (o.speed ?? 150) * (0.4 + Math.random() * 0.6);
      this.add({
        ...o, x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up || 0),
        size: (o.size || 4) * (0.6 + Math.random() * 0.8),
        color: o.colors ? o.colors[i % o.colors.length] : (o.color || '#fff'),
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10,
      });
    }
  }

  confetti(x, y, n = 60) {
    this.burst(x, y, n, { type: 'confetti', speed: 420, up: 260, g: 520, life: 2.4, size: 7, colors: ['#FF6B6B', '#FFD84D', '#7CE8A3', '#5BC0EB', '#B79CFF', '#FF8FB1'] });
  }

  floatText(x, y, str, color = '#FFE066') {
    this.add({ type: 'text', x, y, vy: -50, life: 1.2, text: str, color });
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt + (p.wob ? Math.sin(p.age * 4 + p.seed) * p.wob * dt : 0);
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    this.list = this.list.filter(p => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      const k = 1 - p.age / p.life;
      ctx.globalAlpha = Math.max(0, Math.min(1, k * 2));
      switch (p.type) {
        case 'bubble':
          ell(ctx, p.x, p.y, p.size, p.size);
          ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
          ctx.fillStyle = '#fff'; ell(ctx, p.x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.22, p.size * 0.22); ctx.fill();
          break;
        case 'sparkle':
          star(ctx, p.x, p.y, p.size * (0.6 + 0.4 * Math.sin(p.age * 20)), p.color, null, 4, 0.35);
          break;
        case 'confetti':
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          ctx.restore();
          break;
        case 'leaf':
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ell(ctx, 0, 0, p.size, p.size * 0.5); ctx.fillStyle = p.color; ctx.fill();
          ctx.restore();
          break;
        case 'drop':
          ell(ctx, p.x, p.y, p.size * 0.6, p.size); ctx.fillStyle = p.color; ctx.fill();
          break;
        case 'text':
          text(ctx, p.text, p.x, p.y, { size: p.size > 4 ? p.size : 20, color: p.color, width: 4 });
          break;
        default:
          ell(ctx, p.x, p.y, p.size, p.size); ctx.fillStyle = p.color; ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
