import { CONFIG } from '../config.js';

// Hunger and thirst slowly go down. Empty bar → the hero naps (no scary deaths).
export class NeedsSystem {
  constructor(start = {}) {
    this.hunger = start.hunger ?? 100;
    this.thirst = start.thirst ?? 100;
    this.rate = 100 / (CONFIG.NEEDS_MINUTES * 60); // % per second
    this.onEmpty = null;
    this.fired = false;
  }

  update(dt) {
    this.hunger = Math.max(0, this.hunger - this.rate * dt);
    this.thirst = Math.max(0, this.thirst - this.rate * dt);
    if ((this.hunger === 0 || this.thirst === 0) && !this.fired) {
      this.fired = true;
      this.onEmpty?.(this.hunger === 0 ? 'hungry' : 'thirsty');
    }
  }

  eat(n) { this.hunger = Math.min(100, this.hunger + n); }
  drink(n) { this.thirst = Math.min(100, this.thirst + n); }
  refill() { this.hunger = 100; this.thirst = 100; this.fired = false; }
}
