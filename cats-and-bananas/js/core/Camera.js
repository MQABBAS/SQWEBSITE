// Smoothly follows the hero and can shake.
export class Camera {
  constructor() { this.x = 0; this.shake = 0; }

  follow(targetX, dt, viewW, worldW) {
    const max = Math.max(0, worldW - viewW);
    const goal = Math.max(0, Math.min(max, targetX - viewW * 0.4));
    this.x += (goal - this.x) * Math.min(1, dt * 5);
    this.shake = Math.max(0, this.shake - dt * 2);
  }

  snap(targetX, viewW, worldW) {
    const max = Math.max(0, worldW - viewW);
    this.x = Math.max(0, Math.min(max, targetX - viewW * 0.4));
  }

  apply(ctx) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('reduce-motion');
    const s = reduce ? 0 : this.shake * 8;
    ctx.translate(-Math.round(this.x) + (Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
}
