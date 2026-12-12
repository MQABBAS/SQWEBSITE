import { Events } from './EventBus.js';

// Keyboard + touch + canvas taps/swipes in one place.
// Scenes read Input.dir / Input.sprinting and consume one-frame actions.
export const Input = {
  dir: { up: false, down: false, left: false, right: false },
  sprint: false,      // touch toggle
  keySprint: false,   // held Shift
  pressed: new Set(), // 'jump', 'eat', 'drink', 'power', 'pause', 'shop'
  taps: [],
  swipes: [],
  _down: null,

  init(game) {
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
    addEventListener('keydown', e => {
      if (e.target instanceof HTMLInputElement) return;
      const d = map[e.key];
      if (d) {
        if (d === 'up' && !this.dir.up) this.pressed.add('jump');
        this.dir[d] = true;
        e.preventDefault();
      }
      if (e.key === ' ') { this.pressed.add('jump'); e.preventDefault(); }
      if (e.key === 'Shift') this.keySprint = true;
      const k = e.key.toLowerCase();
      if (k === 'e') this.pressed.add('eat');
      if (k === 'q') this.pressed.add('drink');
      if (k === 'f') this.pressed.add('power');
      if (k === 'u') this.pressed.add('unicorn');
      if (k === 'b') this.pressed.add('build');
      if (k === 'x') this.pressed.add('slot0');
      if (/^[1-9]$/.test(e.key)) this.pressed.add('slot' + e.key);
      if (e.key === 'Escape') this.pressed.add('pause');
    });
    addEventListener('keyup', e => {
      const d = map[e.key];
      if (d) this.dir[d] = false;
      if (e.key === 'Shift') this.keySprint = false;
    });
    addEventListener('blur', () => this.releaseAll());

    const c = game.canvas;
    c.addEventListener('pointerdown', e => { this._down = { x: e.clientX, y: e.clientY, id: e.pointerId, alt: e.button === 2 }; });
    c.addEventListener('contextmenu', e => e.preventDefault());   // right-click breaks blocks
    c.addEventListener('pointerup', e => {
      const s = this._down;
      if (!s || s.id !== e.pointerId) return;
      this._down = null;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      const start = game.toVirtual(s.x, s.y);
      if (Math.hypot(dx, dy) > 40) this.swipes.push({ x: start.x, y: start.y, dx, dy });
      else this.taps.push({ ...start, alt: s.alt });
    });
    c.addEventListener('pointercancel', () => { this._down = null; });
  },

  get sprinting() { return this.sprint || this.keySprint; },

  setSprint(v) {
    this.sprint = v;
    Events.emit('sprint:changed', v);
  },

  consume(action) {
    const had = this.pressed.has(action);
    this.pressed.delete(action);
    return had;
  },

  releaseAll() {
    for (const k in this.dir) this.dir[k] = false;
    this.keySprint = false;
    Events.emit('input:released');
  },

  endFrame() {
    this.pressed.clear();
    this.taps.length = 0;
    this.swipes.length = 0;
  },
};

// Used while the hero is napping or frozen.
export const NO_INPUT = {
  dir: { up: false, down: false, left: false, right: false },
  sprinting: false,
  consume: () => false,
};
