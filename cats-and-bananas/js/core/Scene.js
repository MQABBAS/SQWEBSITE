import { UI } from '../ui/UIManager.js';

// Base class for every screen and level.
export class Scene {
  constructor(game, data) {
    this.game = game;
    this.data = data || {};
    this.t = 0;
    this.exited = false;
  }
  async enter() {}
  exit() { UI.clear(); }
  update(dt) { this.t += dt; }
  draw(ctx) {}
}
