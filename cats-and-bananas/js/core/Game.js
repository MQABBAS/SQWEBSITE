import { CONFIG } from '../config.js';
import { Input } from './Input.js';

// Owns the canvas, the game loop and the current scene.
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scene = null;
    this.scenes = {};
    this.last = performance.now();
    this.view = { w: 960, h: CONFIG.VIEW_H, scale: 1 };
    this.dpr = 1;
    addEventListener('resize', () => this.resize());
    this.resize();
  }

  register(map) { Object.assign(this.scenes, map); }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = innerWidth, h = innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.dpr = dpr;
    // The world is always 540 "virtual pixels" tall; the width follows the screen shape.
    const scale = h / CONFIG.VIEW_H;
    this.view = { w: w / scale, h: CONFIG.VIEW_H, scale };
    this.scene?.resize?.();
  }

  toVirtual(cx, cy) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (cx - r.left) / this.view.scale, y: (cy - r.top) / this.view.scale };
  }

  toScreen(vx, vy) {
    return { x: vx * this.view.scale, y: vy * this.view.scale };
  }

  async go(name, data) {
    const r = this.redirect?.(name, data);   // e.g. "back to the island" while exploring the town
    if (r) [name, data] = r;
    const SceneClass = this.scenes[name];
    if (!SceneClass) throw new Error(`Unknown scene ${name}`);
    const id = (this._goId = (this._goId || 0) + 1);
    if (this.scene) { this.scene.exit(); this.scene.exited = true; }
    this.scene = null;
    Input.releaseAll();
    const s = new SceneClass(this, data);
    s.name = name;
    await s.enter();
    if (id !== this._goId) { s.exited = true; return; } // another scene change happened meanwhile
    this.scene = s;
  }

  start() {
    const loop = (t) => {
      const dt = Math.min((t - this.last) / 1000, 0.05);
      this.last = t;
      const k = this.dpr * this.view.scale;
      this.ctx.setTransform(k, 0, 0, k, 0, 0);
      if (this.scene) {
        try {
          const sc = this.scene;
          if (!this.paused) sc.update(dt);   // paused while a full-screen ad is on top
          if (this.scene === sc) sc.draw(this.ctx);   // the scene may have changed during update
        } catch (e) { console.error(e); }
      }
      Input.endFrame();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
