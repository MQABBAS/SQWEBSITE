import { Audio } from '../../../core/Audio.js';
import { OUTLINE as OUT, rr, text } from '../../../core/Renderer.js';
import { heroIcon, heroSound } from '../../../entities/Character.js';

// Friendly race against Zippy to the fountain. Win or lose, you become friends.
const ZIPPY_SPEED = 275; // sprinting (342) beats Zippy; walking (190) doesn't

export class Race {
  constructor(scene) {
    this.scene = scene;
    this.state = 'intro';
    this.t = 0;
    const p = scene.player;
    this.zippy = scene.zippy;
    this.finishX = scene.world.find('fountain').x;
    this.startX = p.x;
    this.zippy.visible = true;
    this.zippy.x = Math.min(p.x + 70, this.finishX - 200);
    this.zippy.y = 450;
    this.zippy.facing = -1;
    this.start();
  }

  async start() {
    Audio.sfx(heroSound(this.scene.hero));
    await this.scene.say([
      { who: 'zippy', text: "Hey! You're new around here! I'm Zippy, the fastest paws on this street!" },
      { who: 'zippy', text: 'Bet you can\'t beat me to the fountain! Tip: tap 🏃 SPRINT to run super fast. Ready?' },
    ]);
    this.zippy.facing = 1;
    this.zippy.x = this.scene.player.x + 40;
    this.startX = this.scene.player.x;
    this.scene.player.frozen = true;
    this.state = 'countdown';
    this.t = 3;
    Audio.sfx('boop');
  }

  update(dt) {
    this.zippy.t += dt;
    if (this.state === 'countdown') {
      const prev = Math.ceil(this.t);
      this.t -= dt;
      if (Math.ceil(this.t) !== prev && this.t > 0) Audio.sfx('boop');
      if (this.t <= 0) { this.state = 'go'; this.goT = 0.8; this.runT = 0; this.scene.player.frozen = false; Audio.sfx('chime'); }
    } else if (this.state === 'go') {
      this.goT -= dt;
      this.runT += dt;
      this.zippy.anim = 'run';
      const warmUp = Math.min(1, 0.35 + this.runT / 1.5); // Zippy speeds up slowly, so late starters still have a chance
      this.zippy.x += ZIPPY_SPEED * warmUp * dt * (1 + 0.08 * Math.sin(this.zippy.t * 2));
      if (Math.random() < dt * 10) this.scene.particles.add({ x: this.zippy.x - 20, y: 445, vx: -60, vy: -20, life: 0.4, size: 4, color: '#E8D2B0' });
      if (this.scene.player.x >= this.finishX) this.finish(true);
      else if (this.zippy.x >= this.finishX) this.finish(false);
    }
  }

  async finish(won) {
    this.state = 'done';
    this.zippy.anim = 'idle';
    this.zippy.facing = -1;
    this.scene.particles.confetti(this.finishX, 300, 60);
    Audio.sfx('fanfare');
    await this.scene.say(won
      ? [{ who: 'zippy', text: 'WHOA! You beat me! You\'re super speedy, {name}!' }, { who: 'zippy', text: "That was so fun. Let's be friends! 🤝" }]
      : [{ who: 'zippy', text: 'Ha! I won this time, but you were SO close!' }, { who: 'zippy', text: "That was fun, {name}. Let's be friends! 🤝" }]);
    this.scene.endMini();
  }

  target() { return this.state === 'go' ? this.scene.world.find('fountain') : null; }

  drawScreen(ctx, w, h) {
    if (this.state === 'countdown') {
      const n = Math.ceil(this.t);
      const k = this.t - Math.floor(this.t);
      text(ctx, String(n), w / 2, h * 0.4, { size: 90 + k * 40, color: '#FFE066', width: 10 });
    } else if (this.state === 'go' && this.goT > 0) {
      text(ctx, 'GO!', w / 2, h * 0.4, { size: 100, color: '#7CE8A3', width: 10 });
    }
    if (this.state === 'go') {
      const bw = Math.min(360, w - 60), x0 = w / 2 - bw / 2, y = 112;
      rr(ctx, x0, y - 12, bw, 24, 12); ctx.fillStyle = 'rgba(255,246,229,.95)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
      const span = this.finishX - this.startX;
      const pk = Math.max(0, Math.min(1, (this.scene.player.x - this.startX) / span));
      const zk = Math.max(0, Math.min(1, (this.zippy.x - this.startX) / span));
      text(ctx, '🏁', x0 + bw + 14, y, { size: 22, stroke: null });
      text(ctx, this.scene.hero.type === 'chicken' ? '🐥' : '😼', x0 + 12 + zk * (bw - 24), y - 2, { size: 20, stroke: null });
      text(ctx, heroIcon(this.scene.hero), x0 + 12 + pk * (bw - 24), y + 2, { size: 22, stroke: null });
    }
  }
}
