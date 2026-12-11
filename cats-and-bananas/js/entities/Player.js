import { CONFIG } from '../config.js';
import { stepBody } from '../core/Physics.js';
import { Audio } from '../core/Audio.js';
import { Save } from '../core/Save.js';
import { drawCharacter } from './Character.js';

// The hero the player controls.
export class Player {
  constructor(hero, x) {
    this.hero = hero;
    this.x = x; this.y = CONFIG.GROUND_Y;
    this.vx = 0; this.vy = 0;
    this.onGround = true;
    this.facing = 1;
    this.state = 'idle';
    this.t = 0;
    this.boost = 0;        // onion power seconds left
    this.actionT = 0;      // eat / drink / cast animation
    this.action = null;
    this.dropT = 0;
    this.frozen = false;
    this.napping = false;
  }

  doAction(name, secs = 0.7) { this.action = name; this.actionT = secs; }

  update(dt, input, scene) {
    this.t += dt;
    if (this.boost > 0) this.boost = Math.max(0, this.boost - dt);
    if (this.actionT > 0) this.actionT -= dt;
    if (this.dropT > 0) this.dropT -= dt;

    let dir = 0;
    if (!this.frozen && !this.napping) {
      if (input.dir.left) dir -= 1;
      if (input.dir.right) dir += 1;
    }
    const sprinting = input.sprinting && dir !== 0;
    const speed = CONFIG.WALK_SPEED * (sprinting ? CONFIG.SPRINT_MULT : 1) * (this.boost > 0 ? CONFIG.ONION.speed : 1);
    this.vx = dir * speed;
    if (dir) this.facing = dir;

    const wantJump = input.consume('jump') || input.dir.up;
    if (!this.frozen && !this.napping && wantJump && this.onGround) {
      let h = CONFIG.JUMP_HEIGHT * (scene.level.bouncyJump ? CONFIG.BOUNCY_MULT : 1) * (this.boost > 0 ? CONFIG.ONION.jump : 1);
      h = Math.min(h, CONFIG.MAX_JUMP);
      this.vy = -Math.sqrt(2 * CONFIG.GRAVITY * h);
      this.onGround = false;
      Audio.sfx('jump');
      scene.particles.burst(this.x, this.y, 6, { color: '#E8D2B0', speed: 90, life: 0.4, size: 5, g: 200 });
    }
    if (!this.frozen && input.dir.down && this.onGround && this.y < CONFIG.GROUND_Y - 1) {
      this.dropT = 0.25; this.onGround = false;
    }

    const res = stepBody(this, dt, scene.platforms, scene.worldW);
    if (res.landed && res.impact > 600) {
      scene.particles.burst(this.x, this.y, 8, { color: '#E8D2B0', speed: 120, life: 0.45, size: 6, g: 250 });
    }

    if (this.napping) this.state = 'sleep';
    else if (this.actionT > 0) this.state = this.action;
    else if (!this.onGround) this.state = this.vy < 0 ? 'jump' : 'fall';
    else if (dir) this.state = (sprinting || this.boost > 0) ? 'run' : 'walk';
    else if (input.dir.down) this.state = 'crouch';
    else this.state = 'idle';

    if (this.boost > 0 && dir && Math.random() < dt * 30) {
      scene.particles.add({ type: 'sparkle', x: this.x - this.facing * 20, y: this.y - 20 - Math.random() * 40, vx: -this.facing * 40, vy: -20, life: 0.5, size: 5, color: '#C8F8A0' });
    }
  }

  draw(ctx) {
    drawCharacter(ctx, this.hero, {
      x: this.x, y: this.y, facing: this.facing, anim: this.state, t: this.t,
      cos: Save.data.cosmetics.equipped, sleeping: this.napping, glow: this.boost > 0 ? 1 : 0,
    });
    // little emoji for actions
    const icon = { eat: '🍌', drink: '💧', cast: '✨' }[this.state];
    if (icon) {
      ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(icon, this.x + this.facing * 30, this.y - 62 - (0.7 - this.actionT) * 20);
    }
    if (this.napping) {
      ctx.font = '700 20px Fredoka, sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#4A3B2A'; ctx.lineWidth = 4;
      const z = 'Zzz'.slice(0, 1 + Math.floor(this.t * 2) % 3);
      ctx.strokeText(z, this.x + 26, this.y - 90); ctx.fillText(z, this.x + 26, this.y - 90);
    }
  }
}
