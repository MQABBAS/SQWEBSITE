import { CONFIG } from '../config.js';
import { stepBody } from '../core/Physics.js';
import { Audio } from '../core/Audio.js';
import { Save } from '../core/Save.js';
import { drawCharacter } from './Character.js';
import { drawBlaster } from './Alien.js';
import { Pets } from '../systems/PetSystem.js';

// The hero the player controls.
// Species skills: 🐱 cats CLIMB rocky walls (hold ▲ against them),
// 🐔 Chicken Bananas GLIDE (hold ▲ while falling) and ride warm updrafts.
// Everyone can SWIM in deep water.
export class Player {
  constructor(hero, x) {
    this.hero = hero;
    this.x = x; this.y = CONFIG.GROUND_Y;
    this.vx = 0; this.vy = 0;
    this.onGround = true;
    this.facing = 1;
    this.state = 'idle';
    this.t = 0;
    this.boost = 0;        // super-carrot power seconds left
    this.actionT = 0;      // eat / drink / cast animation
    this.action = null;
    this.dropT = 0;
    this.frozen = false;
    this.napping = false;
    this.climbing = false;
    this.gliding = false;
    this.swimming = false;
    this.still = 0;        // seconds without moving (for hiding)
    this.weapon = false;   // 🍌 Banana Blaster out (alien battle)
    this.aim = 0; this.recoil = 0; this.muzzle = 0;
    this.knockT = 0; this.knockVx = 0; this.blinkT = 0;
    this.mount = null;     // 🦄 the unicorn you are riding
  }

  // hit by the alien: a little knock-back and a blink (never any real harm)
  hurt(dir = 1) {
    this.knockT = 0.25; this.knockVx = dir * 380;
    this.vy = -360; this.onGround = false; this.climbing = false;
    this.blinkT = 1.3;
  }

  get isCat() { return this.hero.type !== 'chicken'; }

  doAction(name, secs = 0.7) { this.action = name; this.actionT = secs; }

  jumpHeight(scene) {
    const L = scene.level;
    let h = L.jumpHeight ?? (L.bouncyJump ? CONFIG.JUMP_HEIGHT * CONFIG.BOUNCY_MULT : CONFIG.JUMP_HEIGHT);
    if (this.boost > 0) h *= CONFIG.ONION.jump;
    if (this.mount) h = Math.max(h * 1.3, 120);     // 🦄 unicorns jump high!
    if (Pets.perk === 'moonjump') h *= 1.3;          // 🐰 Mochi's moon magic
    return Math.min(h, CONFIG.MAX_JUMP);
  }

  update(dt, input, scene) {
    this.t += dt;
    if (this.boost > 0) this.boost = Math.max(0, this.boost - dt);
    if (this.actionT > 0) this.actionT -= dt;
    if (this.dropT > 0) this.dropT -= dt;
    const world = scene.world;
    const canMove = !this.frozen && !this.napping;

    let dir = 0;
    if (canMove) {
      if (input.dir.left) dir -= 1;
      if (input.dir.right) dir += 1;
    }
    const sprinting = input.sprinting && dir !== 0;
    const water = world?.waterAt?.(this.x);
    this.swimming = !!water && this.y > water.surface + 18;
    let speed = CONFIG.WALK_SPEED * (sprinting ? CONFIG.SPRINT_MULT : 1) * (this.boost > 0 ? CONFIG.ONION.speed : 1);
    if (this.swimming) speed *= 0.7;
    if (this.mount) speed *= 1.6;
    this.vx = dir * speed;
    if (dir && !this.weapon) this.facing = dir;
    if (this.knockT > 0) { this.knockT -= dt; this.vx = this.knockVx; }
    this.recoil = Math.max(0, this.recoil - dt * 6);
    this.muzzle = Math.max(0, this.muzzle - dt * 8);
    this.blinkT = Math.max(0, this.blinkT - dt);
    const up = canMove && input.dir.up;
    const jumpTap = input.consume('jump');

    // --- climbing (cats only) ---
    const wall = this.isCat && canMove && !this.mount ? this.touchingClimbWall(world) : null;
    if (wall && up) {
      if (!this.climbing) Audio.sfx('pop');
      this.climbing = true;
    } else if (this.climbing && (!wall || !up)) this.climbing = false;

    // 🪜 ladders (block worlds): anyone can climb them
    const onLadder = canMove && !this.mount && world?.blocks?.ladderAt(this.x, this.y - 10);
    if (onLadder && (up || input.dir.down)) this.laddering = true;
    else if (!onLadder) this.laddering = false;

    let gravity = CONFIG.GRAVITY * (scene.level?.gravity || 1);   // the Moon is floaty!
    if (this.laddering) {
      gravity = 0;
      this.vy = up ? -170 : input.dir.down ? 170 : 0;
      this.vx *= 0.6;
      if (jumpTap && !up) { this.laddering = false; this.vy = -Math.sqrt(2 * CONFIG.GRAVITY * this.jumpHeight(scene)); }
    } else if (this.climbing) {
      gravity = 0;
      this.vy = -170;
      this.vx = 0;
      this.x = this.x < wall.x + wall.w / 2 ? wall.x - 14 : wall.x + wall.w + 14;
      if (this.y - 6 <= wall.y) {          // reached the top: hop on
        this.climbing = false;
        this.y = wall.y - 2; this.vy = -200;
        this.x = this.x < wall.x ? wall.x + 14 : wall.x + wall.w - 14;
      }
    } else if (this.swimming) {
      // floaty water: sink slowly, bob at the surface, paddle up with ▲
      gravity = CONFIG.GRAVITY * 0.12;
      const float = water.surface + 46;
      if (this.y > float) this.vy -= 1100 * dt;
      this.vy *= 1 - Math.min(1, 3 * dt);
      if (canMove && input.dir.down) this.vy += 1700 * dt;
      if ((up || jumpTap) && this.y < float + 14) { this.vy = -Math.sqrt(2 * CONFIG.GRAVITY * Math.min(150, this.jumpHeight(scene))); Audio.sfx('splash'); this.splash(scene, water); }
      else if (up) this.vy -= 700 * dt;
      if (Math.random() < dt * 4) scene.particles.add({ type: 'bubble', x: this.x + this.facing * 16, y: this.y - 50, vy: -50, wob: 14, size: 3 + Math.random() * 3, life: 1.2 });
    } else {
      const wantJump = jumpTap || up;
      if (canMove && wantJump && this.onGround) {
        const h = this.jumpHeight(scene);
        this.vy = -Math.sqrt(2 * CONFIG.GRAVITY * h);
        this.onGround = false;
        Audio.sfx('jump');
        scene.particles.burst(this.x, this.y, 6, { color: '#E8D2B0', speed: 90, life: 0.4, size: 5, g: 200 });
      }
      // gliding (Chicken Bananas)
      this.gliding = !this.isCat && !this.mount && canMove && up && !this.onGround && this.vy > 0;
      const draft = world?.updraftAt?.(this.x);
      if (!this.isCat && !this.mount && canMove && up && !this.onGround && draft && this.y > draft.top) {
        this.gliding = true;
        this.vy = Math.max(this.vy - 2600 * dt, -260);
      } else if (this.gliding) {
        this.vy = Math.min(this.vy, 85);
        this.vx = dir * Math.max(speed, CONFIG.WALK_SPEED * 1.2);
      }
      if (this.gliding && Math.random() < dt * 12) scene.particles.add({ type: 'sparkle', x: this.x - this.facing * 22, y: this.y - 40, vx: -this.facing * 40, vy: 20, life: 0.5, size: 4, color: '#FFF3A6' });
    }
    if (canMove && input.dir.down && this.onGround && this.y < (world?.groundY?.(this.x) ?? CONFIG.GROUND_Y) - 1) {
      this.dropT = 0.25; this.onGround = false;
    }

    const wasSwim = this.swimming, prevY = this.y;
    this.hitWall = null;
    const res = stepBody(this, dt, scene.platforms, scene.worldW, world, gravity);
    if (res.plat?.bounce && canMove) {
      this.vy = -Math.sqrt(2 * CONFIG.GRAVITY * res.plat.bounce * (this.boost > 0 ? 1.2 : 1));
      this.onGround = false;
      if (res.plat.obj) res.plat.obj.squish = 0.4;
      Audio.sfx('boing');
      scene.particles.burst(this.x, this.y, 10, { type: 'sparkle', colors: ['#FF8FB1', '#FFF3A6'], speed: 160, life: 0.6, size: 6 });
    } else if (res.landed && res.impact > 600) {
      scene.particles.burst(this.x, this.y, 8, { color: '#E8D2B0', speed: 120, life: 0.45, size: 6, g: 250 });
    }
    if (water && !wasSwim && prevY <= water.surface + 18 && this.y > water.surface + 18) { Audio.sfx('splash'); this.splash(scene, water); scene.onSplash?.(water); }

    const moved = Math.abs(this.vx) > 1 || !this.onGround;
    this.still = moved ? 0 : this.still + dt;

    if (this.napping) this.state = 'sleep';
    else if (this.actionT > 0) this.state = this.action;
    else if (this.climbing || this.laddering) this.state = 'climb';
    else if (this.swimming) this.state = 'swim';
    else if (!this.onGround) this.state = this.gliding ? 'glide' : this.vy < 0 ? 'jump' : 'fall';
    else if (dir) this.state = (sprinting || this.boost > 0) ? 'run' : 'walk';
    else if (input.dir.down) this.state = 'crouch';
    else this.state = 'idle';

    if (this.boost > 0 && dir && Math.random() < dt * 30) {
      scene.particles.add({ type: 'sparkle', x: this.x - this.facing * 20, y: this.y - 20 - Math.random() * 40, vx: -this.facing * 40, vy: -20, life: 0.5, size: 5, color: '#C8F8A0' });
    }
  }

  splash(scene, water) {
    scene.particles.burst(this.x, water.surface + 4, 14, { type: 'drop', color: '#9ED8FF', speed: 220, up: 160, g: 700, life: 0.8, size: 5 });
  }

  // ⛏️ swinging a pickaxe (or paw) at a block
  drawTool(ctx) {
    const sw = Math.sin(this.t * 22) * 0.8;
    ctx.save(); ctx.translate(this.x + this.facing * 18, this.y - 44); ctx.scale(this.facing, 1); ctx.rotate(-0.6 + sw);
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#4A3B2A';
    ctx.fillStyle = '#B07A4F'; ctx.beginPath(); ctx.roundRect(-3, -26, 6, 30, 3); ctx.fill(); ctx.stroke();
    const tier = Save.data.tools?.stonePick ? '#B8B4C8' : Save.data.tools?.woodPick ? '#E7B57A' : null;
    if (tier) { ctx.fillStyle = tier; ctx.beginPath(); ctx.moveTo(-16, -22); ctx.quadraticCurveTo(0, -34, 16, -22); ctx.lineTo(12, -19); ctx.quadraticCurveTo(0, -27, -12, -19); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }

  touchingClimbWall(world) {
    if (!world?.walls) return null;
    for (const w of world.walls) {
      if (!w.climb || w.off) continue;
      if (this.y <= w.y + 2) continue;
      if (Math.abs(this.x - (w.x - 16)) < 8 || Math.abs(this.x - (w.x + w.w + 16)) < 8) return w;
    }
    return null;
  }

  draw(ctx) {
    if (this.blinkT > 0 && Math.floor(this.blinkT * 16) % 2) return;
    const anim = { climb: 'walk', swim: 'walk', glide: 'jump', mine: 'cast', build: 'cast' }[this.state] || this.state;
    if (this.gliding) {
      // little banana-leaf wings
      ctx.save(); ctx.translate(this.x, this.y - 44);
      for (const s of [-1, 1]) {
        ctx.save(); ctx.scale(s, 1); ctx.rotate(-0.4 + Math.sin(this.t * 14) * 0.15);
        ctx.beginPath(); ctx.ellipse(30, 0, 30, 9, -0.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,240,170,.9)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#4A3B2A'; ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.save();
    if (this.swimming) {
      ctx.translate(this.x, this.y); ctx.rotate(this.facing * 0.12 + Math.sin(this.t * 6) * 0.04); ctx.translate(-this.x, -this.y);
    }
    // 🦄 riding: the unicorn underneath, the hero sitting on its back
    const ride = this.mount ? 56 : 0;
    if (this.mount) this.mount.drawMount(ctx);
    drawCharacter(ctx, this.hero, {
      x: this.x - (this.mount ? this.facing * 14 : 0), y: this.y - ride + (this.mount && this.mount.anim !== 'idle' ? -Math.abs(Math.sin(this.t * 9)) * 3 : 0),
      facing: this.facing, anim: this.mount ? (this.onGround ? 'idle' : 'jump') : anim, t: this.t * (this.climbing ? 0.7 : 1),
      cos: Save.data.cosmetics.equipped, sleeping: this.napping, glow: this.boost > 0 ? 1 : 0, shadow: this.onGround && !this.swimming && !this.mount,
    });
    ctx.restore();
    if (this.weapon && !this.napping) {
      const ox = this.x + this.facing * 22, oy = this.y - 52;
      let a = this.aim;
      // keep the blaster pointing to the side the hero faces
      if (this.facing > 0) a = Math.max(-1.4, Math.min(1.2, Math.atan2(Math.sin(a), Math.max(0.05, Math.cos(a)))));
      else a = Math.PI - Math.max(-1.4, Math.min(1.2, Math.atan2(Math.sin(a), Math.max(0.05, -Math.cos(a)))));
      drawBlaster(ctx, ox, oy, a, { recoil: this.recoil, flash: this.muzzle, t: this.t });
    }
    // little emoji for actions
    if (this.state === 'mine') this.drawTool(ctx);
    const icon = { eat: '🍌', drink: '💧', cast: '✨', build: '🧱' }[this.state];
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
