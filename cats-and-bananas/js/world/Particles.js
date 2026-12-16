// ✨ A small pool of soft particles: steam from chai, smoke from grills, dust behind rickshaws,
// sparks from the tandoor. View only (the sim never sees them). Glowing ones are drawn again
// in the night light pass so they light up the dark.
export class Particles {
  constructor(max = 600) { this.max = max; this.list = []; }
  add(p) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ age: 0, grow: 0, a: 0.5, size: 4, vx: 0, vy: 0, color: '255,255,255', ...p });
  }
  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.age += dt; if (p.age >= p.life) { L.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98;
    }
  }
  // glow = only the glowing ones (for the night pass), with ox/oy = the camera offset
  draw(ctx, glow, ox = 0, oy = 0) {
    for (const p of this.list) {
      if (glow && !p.glow) continue;
      const k = p.age / p.life, r = p.size + p.grow * k;
      ctx.fillStyle = `rgba(${p.color},${p.a * (1 - k) * (glow ? 0.8 : 1)})`;
      ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, glow ? r * 3 : r, 0, Math.PI * 2); ctx.fill();
    }
  }
}
