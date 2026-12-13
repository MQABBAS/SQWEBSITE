import { FAST } from '../../../config.js';
import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { petDef } from '../../../core/Assets.js';
import { text, rr, heart } from '../../../core/Renderer.js';
import { drawAlien, alienBoxes, inBox, drawUFO, drawDrone, drawBubble } from '../../../entities/Alien.js';
import { drawBunny } from '../../../entities/Critters.js';
import { Economy } from '../../../systems/EconomySystem.js';
import { Pets } from '../../../systems/PetSystem.js';
import { AlienInvasion } from '../../../systems/AlienInvasion.js';
import { toast } from '../../../ui/Toast.js';

// 👽 ZORGAX ATTACKS! A surprise boss fight in Level 2 or 3.
// The alien kidnaps your pet (or your buddy). Tap / click the alien to blast it
// with the Banana Blaster, dodge its slime, laser and drones, then pop the bubble
// to save your friend. Losing is never "game over": you just get back up.
//
// It runs as a scene *event* on top of the current task, so no task progress is lost.
export class AlienBattle {
  constructor(scene) {
    this.scene = scene;
    this.t = 0;
    this.state = 'warn'; this.stateT = 0;
    this.calm = !!Save.data.settings.calmMode;
    this.maxLives = this.calm ? 5 : 3;
    this.lives = this.maxLives;
    this.invuln = 0;
    this.shots = []; this.slimes = []; this.drones = []; this.lasers = [];
    this.shake = 0; this.flash = 0; this.dark = 0;
    this.fireCd = 0;
    this.knockouts = 0;
    this.hintT = 0;
    const p = scene.player;
    const maxHp = FAST ? 4 : 30;
    this.alien = { x: p.x + 300, y: 450, hp: maxHp, maxHp, phase: 1, facing: -1, eyeGlow: 0, hurt: 0, shield: 0, alpha: 0, glitch: 0, mouth: 0,
      attackT: 2.5, charge: 0, nextAttack: null, teleportT: 7, shieldT: 9, attackN: 0 };
    this.ufo = { x: (scene.camera.x || 0) + scene.game.view.w + 160, y: 80, beam: 0, smoke: false, tilt: 0 };

    // who gets kidnapped? your pet, else your buddy, else a baby bunny
    if (scene.pet) this.victim = { f: scene.pet, name: petDef(scene.pet.petId)?.name || 'your pet', small: true };
    else if (scene.buddyActive) this.victim = { f: scene.buddy, name: scene.buddyInfo.name, small: false };
    else this.victim = { f: null, name: 'the baby bunny', small: true, x: p.x + 120, y: scene.world.groundY(p.x + 120) };
    if (this.victim.f) { this.victim.x = this.victim.f.x; this.victim.y = this.victim.f.y; }
    this.bubble = null;

    Audio.music(null);
    Audio.sfx('siren');
    toast('⚠️ Something is coming…', 'bad');
    Input.releaseAll();
  }

  get wantsTaps() { return this.state === 'fight' || this.state === 'rescue'; }

  set(s) { this.state = s; this.stateT = 0; }

  groundAt(x) { return this.scene.world.groundY ? this.scene.world.groundY(x) : 450; }

  update(dt) {
    this.t += dt; this.stateT += dt;
    const sc = this.scene, p = sc.player, A = this.alien, U = this.ufo;
    this.shake = Math.max(0, this.shake - dt * 2);
    this.flash = Math.max(0, this.flash - dt * 2);
    this.invuln = Math.max(0, this.invuln - dt);
    this.fireCd = Math.max(0, this.fireCd - dt);
    A.hurt = Math.max(0, A.hurt - dt * 4);
    A.mouth = Math.max(0, A.mouth - dt * 2);
    if (this.hintT > 0) this.hintT -= dt;

    switch (this.state) {
      case 'warn':
        this.dark = Math.min(0.55, this.stateT / 3 * 0.55);
        if (!this.calm && Math.random() < dt * 8) this.flash = 0.35;
        if (Math.floor(this.stateT * 2) !== Math.floor((this.stateT - dt) * 2)) Audio.sfx('heartbeat');
        if (this.stateT > 2.8) { this.set('kidnap'); Audio.sfx('ufo'); }
        break;

      case 'kidnap': {
        const V = this.victim;
        const tx = V.x, ty = Math.max(70, V.y - 330);
        if (this.stateT < 1.6) {
          U.x += (tx - U.x) * Math.min(1, dt * 3); U.y += (ty - U.y) * Math.min(1, dt * 3);
          if (V.f) { V.x = V.f.x; V.y = V.f.y; }
        } else {
          if (!V.captured) {
            V.captured = true; if (V.f) V.f.captured = true;
            U.beam = 1; Audio.sfx('beam');
            V.cry = true;
          }
          V.y += (U.y + 90 - V.y) * Math.min(1, dt * 1.4);
          V.x += (U.x - V.x) * Math.min(1, dt * 2);
          if (this.stateT > 3.6) {
            U.beam = 0.35;
            this.set('talk');
            const who = sc.buddyActive && V.f !== sc.buddy ? 'buddy' : 'hero';
            sc.say([
              { who: 'zorgax', text: 'GRRRAAAH! This cute little creature belongs to ZORGAX now!' },
              { who, text: `NO! It took ${V.name}! We have to save them!` },
              { who: 'zorgax', text: 'Puny banana creature… you cannot stop me. PREPARE TO BE SLIMED!' },
            ]).then(() => { if (!sc.exited && this.state === 'talk') this.land(); });
          }
        }
        break;
      }

      case 'talk':
        U.x += Math.sin(this.t * 1.5) * 10 * dt;
        this.victim.x = U.x; this.victim.y = U.y + 90 + Math.sin(this.t * 3) * 4;
        break;

      case 'land':
        // the alien slides down the beam
        U.x += (this.landX - U.x) * Math.min(1, dt * 3);
        this.victim.x = U.x; this.victim.y = U.y + 90 + Math.sin(this.t * 3) * 4;
        A.x = U.x; A.alpha = Math.min(1, this.stateT / 1.2);
        A.y = this.groundAt(A.x) - Math.max(0, 1 - this.stateT / 1.4) * 260;
        if (this.stateT > 1.5 && !this.roared) {
          this.roared = true; A.mouth = 1; this.shake = 1; Audio.sfx('roar');
          Audio.music('alien');
        }
        if (this.stateT > 2.4) this.startFight();
        break;

      case 'fight':
        // between shots the hero faces the alien and aims at it
        if (p.recoil <= 0) { p.facing = A.x > p.x ? 1 : -1; p.aim = Math.atan2(A.y - 160 - (p.y - 52), A.x - p.x); }
        this.updateHolding(dt);
        this.updateAlien(dt);
        this.updateProjectiles(dt);
        if (this.state === 'fight') this.unicornHelp(dt);
        this.handleFire();
        break;

      case 'down':
        this.dark = Math.min(0.85, this.stateT * 1.2);
        this.updateHolding(dt);
        // 🦄 a unicorn friend's Magic Rescue gets you up faster, and Zorgax does not heal
        if (this.stateT > (this.uniSaved ? 1.4 : 2.2)) {
          this.dark = 0.25; this.lives = this.maxLives; this.invuln = 2;
          const ph = A.phase;
          if (!this.uniSaved) A.hp = Math.max(A.hp, Math.ceil(A.maxHp * (ph === 1 ? 1 : ph === 2 ? 0.66 : 0.33)));
          else {
            const u = sc.uni;
            sc.particles.burst(p.x, p.y - 50, 30, { type: 'sparkle', colors: u?.def.mane || ['#FF8FB1', '#FFF3A6'], speed: 200, life: 1, size: 8 });
            if (u) { u.glow = 1; u.love = 1; }
          }
          this.uniSaved = false;
          this.slimes = []; this.drones = []; this.lasers = [];
          A.x = p.x + (p.x < sc.worldW / 2 ? 300 : -300);
          sc.player.napping = false;
          this.set('fight');
          toast('💪 Back on your paws! You can do it!', 'good');
        }
        break;

      case 'win':
        U.y -= dt * 30; U.x += dt * 60; U.tilt = Math.sin(this.t * 20) * 0.15; U.smoke = true;
        this.dark = Math.max(0, this.dark - dt * 0.3);
        if (this.stateT < 1.2 && Math.random() < dt * 25) sc.particles.burst(A.x + (Math.random() - 0.5) * 120, A.y - 40 - Math.random() * 220, 10, { colors: ['#8CFF78', '#C8FFB8', '#FFF3A6'], speed: 260, life: 0.9, size: 7, g: 300 });
        A.alpha = Math.max(0, 1 - this.stateT / 1.1); A.glitch = 1;
        // the bubble floats down to the hero
        if (this.bubble) {
          const B = this.bubble;
          B.x += (p.x + 70 - B.x) * Math.min(1, dt * 1.2);
          const gy = this.groundAt(B.x) - B.r - 10;
          B.y = Math.min(gy, B.y + 70 * dt);
          this.victim.x = B.x; this.victim.y = B.y + B.r * 0.55;
        }
        if (this.stateT > 2.4) { this.set('rescue'); this.hintT = 6; }
        break;

      case 'rescue': {
        U.y -= dt * 120; U.x += dt * 240;
        const B = this.bubble;
        B.y = this.groundAt(B.x) - B.r - 10 + Math.sin(this.t * 3) * 6;
        this.victim.x = B.x; this.victim.y = B.y + B.r * 0.55;
        const tapped = Input.taps.some(tp => Math.hypot(tp.x + sc.camera.x - B.x, tp.y - B.y) < B.r + 25);
        const touched = Math.abs(p.x - B.x) < B.r + 10 && p.y > B.y - B.r;
        if (tapped || touched) this.free();
        break;
      }

      case 'reunion':
        if (this.stateT > 3) this.end();
        break;
    }

    // a captured friend wiggles in the bubble and cries for help
    if (this.victim.captured && this.victim.cry && Math.random() < dt * 0.5) Audio.sfx(Math.random() < 0.5 ? 'meow' : 'squawk');
    sc.player.weapon = this.state === 'fight' || this.state === 'down';
  }

  land() {
    const sc = this.scene, p = sc.player;
    let x = p.x + 320;
    if (x > sc.worldW - 120) x = p.x - 320;
    this.landX = Math.max(120, Math.min(sc.worldW - 120, x));
    this.ufo.beam = 1; Audio.sfx('beam');
    this.set('land');
  }

  startFight() {
    this.set('fight');
    this.ufo.beam = 0.35;
    this.ufo.homeY = 70;
    this.hintT = 7;
    this.scene.player.weapon = true;
    toast('🍌 The BANANA BLASTER! Tap or click on the alien to blast it!', 'gold');
  }

  // the UFO hovers high up, holding your friend in its beam
  updateHolding(dt) {
    const U = this.ufo, sc = this.scene, w = sc.game.view.w, camX = sc.camera.x;
    // hover on the opposite side of the screen from Zorgax, so you can always see your friend
    const cx = camX + w * (this.alien.x > camX + w / 2 ? 0.25 : 0.75);
    U.x += (cx + Math.sin(this.t * 0.6) * 60 - U.x) * Math.min(1, dt * 0.8);
    U.y += ((U.homeY || 70) - U.y) * Math.min(1, dt * 2);
    this.victim.x = U.x; this.victim.y = U.y + 100 + Math.sin(this.t * 3) * 5;
  }

  updateAlien(dt) {
    const A = this.alien, sc = this.scene, p = sc.player;
    A.phase = A.hp > A.maxHp * 0.66 ? 1 : A.hp > A.maxHp * 0.33 ? 2 : 3;
    if (A.phase !== A.lastPhase) {
      if (A.lastPhase) {
        A.mouth = 1; this.shake = 0.8; Audio.sfx('roar');
        toast(A.phase === 2 ? '👽 Zorgax is getting ANGRY! Watch out for drones!' : '🔥 Zorgax is ENRAGED! Jump over the laser!', 'bad');
        if (A.phase === 3) Audio.setTempo(1.35);
      }
      A.lastPhase = A.phase;
    }
    const speed = [0, 55, 85, 130][A.phase];
    A.facing = p.x < A.x ? -1 : 1;

    // stalk the hero, keeping a scary distance
    if (A.glitch <= 0 && A.charge <= 0) {
      const want = p.x + (A.x > p.x ? 1 : -1) * (A.phase === 3 ? 200 : 270);
      const d = want - A.x;
      if (Math.abs(d) > 10) A.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt);
      A.x = Math.max(80, Math.min(sc.worldW - 80, A.x));
    }
    A.y = this.groundAt(A.x) - Math.abs(Math.sin(this.t * 2.2)) * 6;

    // teleport (phase 2+)
    if (A.phase >= 2) {
      A.teleportT -= dt;
      if (A.teleportT <= 0 && A.charge <= 0 && A.glitch <= 0) { A.glitch = 0.5; A.teleportT = 6 + Math.random() * 3; Audio.sfx('teleport'); A.tpDone = false; }
    }
    if (A.glitch > 0) {
      A.glitch -= dt;
      A.alpha = A.glitch > 0.25 ? (A.glitch - 0.25) * 4 : (0.25 - A.glitch) * 4;
      if (A.glitch <= 0.25 && !A.tpDone) {
        A.tpDone = true;
        const side = Math.random() < 0.5 ? -1 : 1;
        let nx = p.x + side * (230 + Math.random() * 120);
        if (nx < 100 || nx > sc.worldW - 100) nx = p.x - side * (230 + Math.random() * 120);
        A.x = Math.max(100, Math.min(sc.worldW - 100, nx));
        sc.particles.burst(A.x, A.y - 120, 20, { type: 'sparkle', colors: ['#B79CFF', '#8CFF78'], speed: 220, life: 0.6, size: 7 });
      }
      if (A.glitch <= 0) A.alpha = 1;
    }

    // shield (phase 2)
    if (A.phase === 2) {
      A.shieldT -= dt;
      if (A.shieldT <= 0) { A.shield = 2; A.shieldT = 8 + Math.random() * 3; Audio.sfx('shieldBlock'); }
    }
    if (A.shield > 0) A.shield = Math.max(0, A.shield - dt);

    // attacks: eyes glow first (a warning), then fire
    if (A.charge > 0) {
      A.charge -= dt;
      A.eyeGlow = Math.min(1, A.eyeGlow + dt * 2.5);
      if (A.charge <= 0) this.attack(A.nextAttack);
    } else {
      A.eyeGlow = Math.max(0, A.eyeGlow - dt * 2);
      A.attackT -= dt;
      if (A.attackT <= 0 && A.glitch <= 0) {
        A.attackN++;
        const opts = A.phase === 1 ? ['slime'] : A.phase === 2 ? ['slime2', 'drones', 'slime'] : ['laser', 'slime3', 'drones', 'laser'];
        A.nextAttack = opts[A.attackN % opts.length];
        A.charge = A.phase === 3 ? 0.55 : 0.8;
        if (A.nextAttack === 'laser') A.charge += 0.3;
        Audio.sfx('screech');
        const base = [0, 2.6, 2.1, 1.6][A.phase] * (this.calm ? 1.4 : 1);
        A.attackT = base + Math.random() * 0.8;
      }
    }
  }

  attack(kind) {
    const A = this.alien, p = this.scene.player;
    A.mouth = 1;
    const spit = (aimX, lift = 520) => {
      const T = 1.05;
      const sx = A.x + A.facing * 20, sy = A.y - 190;
      this.slimes.push({ x: sx, y: sy, vx: (aimX - sx) / T, vy: -lift, g: (2 * (p.y - 30 - sy + lift * T)) / (T * T), r: 13, life: 3 });
    };
    if (kind === 'slime') { spit(p.x); Audio.sfx('slime'); }
    if (kind === 'slime2') { spit(p.x - 50); spit(p.x + 60, 600); Audio.sfx('slime'); }
    if (kind === 'slime3') { spit(p.x - 90, 480); spit(p.x); spit(p.x + 90, 620); Audio.sfx('slime'); }
    if (kind === 'drones') {
      const n = this.drones.length < 2 ? 2 : 1;
      for (let i = 0; i < n; i++) this.drones.push({ x: A.x, y: A.y - 200, vx: 0, vy: -120, t: Math.random() * 5, hurt: 0 });
      Audio.sfx('ufo');
    }
    if (kind === 'laser') {
      // a red eye-laser that sweeps along the ground toward the hero: JUMP over it!
      const dir = p.x < A.x ? -1 : 1;
      this.lasers.push({ x: A.x + dir * 40, dir, speed: 470, life: 2.2 });
      Audio.sfx('laser'); this.shake = 0.4;
    }
  }

  updateProjectiles(dt) {
    const sc = this.scene, p = sc.player, A = this.alien;
    // hero bolts
    for (const s of this.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0) continue;
      for (const d of this.drones) {
        if (!d.dead && Math.hypot(s.x - d.x, s.y - d.y) < 30) { d.dead = true; s.life = 0; this.popDrone(d); break; }
      }
      if (s.life <= 0 || A.alpha < 0.5) continue;
      const B = alienBoxes(A.x, A.y);
      const hitEyes = inBox(B.eyes, s.x, s.y), hit = hitEyes || inBox(B.head, s.x, s.y) || inBox(B.body, s.x, s.y);
      if (hit) {
        s.life = 0;
        if (A.shield > 0) {
          Audio.sfx('shieldBlock');
          sc.particles.burst(s.x, s.y, 8, { type: 'sparkle', colors: ['#B79CFF', '#fff'], speed: 180, life: 0.4, size: 6 });
          sc.particles.floatText(s.x, s.y - 20, 'BLOCKED!', '#D8C8FF');
        } else this.damage(hitEyes || s.crit ? 2 : 1, s.x, s.y, hitEyes || s.crit);
      }
    }
    this.shots = this.shots.filter(s => s.life > 0);

    // slime balls
    for (const b of this.slimes) {
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (Math.abs(b.x - p.x) < 26 + b.r * 0.5 && b.y > p.y - 80 && b.y < p.y + 4) { b.life = 0; this.hurtHero(b.x < p.x ? 1 : -1, 'slime'); }
      if (b.y > this.groundAt(b.x) - 4 && b.vy > 0) {
        b.life = 0; Audio.sfx('slime');
        sc.particles.burst(b.x, this.groundAt(b.x) - 4, 14, { colors: ['#8CFF78', '#5FD45A'], speed: 160, up: 120, g: 600, life: 0.7, size: 6 });
      }
    }
    this.slimes = this.slimes.filter(b => b.life > 0);

    // drones chase the hero
    for (const d of this.drones) {
      if (d.dead) continue;
      d.t += dt; d.hurt = Math.max(0, d.hurt - dt);
      const tx = p.x, ty = p.y - 60 + Math.sin(d.t * 3) * 30;
      const dx = tx - d.x, dy = ty - d.y, dist = Math.hypot(dx, dy) || 1;
      const sp = this.calm ? 90 : 130;
      d.vx += (dx / dist * sp - d.vx) * Math.min(1, dt * 2); d.vy += (dy / dist * sp - d.vy) * Math.min(1, dt * 2);
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (dist < 34) { d.dead = true; this.hurtHero(d.x < p.x ? 1 : -1, 'drone'); sc.particles.burst(d.x, d.y, 12, { colors: ['#5B4B7A', '#FF3030'], speed: 160, life: 0.5, size: 5 }); }
    }
    this.drones = this.drones.filter(d => !d.dead);

    // ground lasers
    for (const L of this.lasers) {
      L.x += L.dir * L.speed * dt; L.life -= dt;
      const gy = this.groundAt(L.x);
      if (Math.abs(L.x - p.x) < 22 && p.y > gy - 30) { this.hurtHero(L.dir, 'laser'); L.life = Math.min(L.life, 0.2); }
      if (Math.random() < dt * 30) sc.particles.add({ type: 'sparkle', x: L.x, y: gy - 4, vy: -60, life: 0.4, size: 5, color: '#FF7070' });
    }
    this.lasers = this.lasers.filter(L => L.life > 0 && L.x > 0 && L.x < sc.worldW);
  }

  handleFire() {
    const sc = this.scene;
    for (const tp of Input.taps) this.fireAt(tp.x + sc.camera.x, tp.y);
    Input.taps.length = 0;
  }

  // keyboard players: F (or the POWER button) fires at the nearest drone, else the alien's eyes
  fireAuto() {
    if (this.state !== 'fight') return;
    const p = this.scene.player, A = this.alien;
    const d = this.drones.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (d && Math.hypot(d.x - p.x, d.y - p.y) < 260) this.fireAt(d.x, d.y);
    else this.fireAt(A.x, A.y - 150);
  }

  fireAt(wx, wy) {
    if (this.state !== 'fight' || this.fireCd > 0) return;
    this.fireCd = 0.16;
    const p = this.scene.player;
    p.facing = wx >= p.x ? 1 : -1;
    const ox = p.x + p.facing * 22, oy = p.y - 52;
    const ang = Math.atan2(wy - oy, wx - ox);
    p.aim = ang; p.recoil = 1; p.muzzle = 1;
    const tipX = ox + Math.cos(ang) * 50, tipY = oy + Math.sin(ang) * 50;
    const sp = 1100;
    // tapping right on the eyes is a guaranteed critical hit
    const A = this.alien;
    const crit = A.alpha > 0.5 && inBox(alienBoxes(A.x, A.y).eyes, wx, wy);
    this.shots.push({ x: tipX, y: tipY, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0.9, crit, tx: wx, ty: wy });
    Audio.sfx('blaster');
  }

  damage(n, x, y, crit) {
    const A = this.alien, sc = this.scene;
    A.hp = Math.max(0, A.hp - n);
    A.hurt = 1; A.mouth = Math.max(A.mouth, 0.5);
    Audio.sfx(crit ? 'crit' : 'hitAlien');
    sc.particles.burst(x, y, crit ? 18 : 10, { colors: ['#8CFF78', '#C8FFB8', '#5FD45A'], speed: 220, up: 60, g: 500, life: 0.7, size: 6 });
    sc.particles.floatText(x, y - 24, crit ? `CRITICAL! -${n}` : `-${n}`, crit ? '#FF6B6B' : '#FFE066');
    if (crit) this.shake = Math.max(this.shake, 0.3);
    if (A.hp <= 0) this.win();
  }

  popDrone(d) {
    const sc = this.scene;
    Audio.sfx('bubblePop');
    sc.particles.burst(d.x, d.y, 14, { colors: ['#5B4B7A', '#B79CFF', '#FFF3A6'], speed: 200, life: 0.6, size: 6 });
    sc.particles.floatText(d.x, d.y - 20, '+5 🪙');
    Economy.add(5);
  }

  // 🦄 your unicorn friend fights with you: a rainbow Horn Beam every few seconds
  unicornHelp(dt) {
    const sc = this.scene, u = sc.uni, A = this.alien;
    if (!u?.helping) return;
    if (!this.uniHi) { this.uniHi = true; u.say(`I'll help you save ${this.victim.name}! 🌈`, 3); Audio.sfx('neigh'); }
    this.uniT = (this.uniT ?? 3) - dt;
    if (this.uniT > 0 || A.alpha < 0.5 || A.glitch > 0) return;
    this.uniT = 5.5;
    // pop the closest drone first, otherwise zap Zorgax
    const p = sc.player;
    const d = this.drones.filter(d => !d.dead).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (d && Math.hypot(d.x - p.x, d.y - p.y) < 300) { u.hornBeam(sc, d.x, d.y); d.dead = true; this.popDrone(d); return; }
    const tx = A.x, ty = A.y - 170;
    const n = u.hornBeam(sc, tx, ty);
    if (A.shield > 0) { Audio.sfx('shieldBlock'); sc.particles.floatText(tx, ty - 20, 'BLOCKED!', '#D8C8FF'); }
    else { this.damage(n, tx, ty, n > 1); sc.particles.floatText(tx, ty - 50, `🦄 ${u.def.name}!`, '#FFB8E0'); }
  }

  hurtHero(dir, why) {
    if (this.invuln > 0 || this.state !== 'fight') return;
    const u = this.scene.uni;
    if (u?.shieldReady()) { u.useShield(this.scene); this.invuln = 0.8; return; }   // 🌈 Rainbow Shield!
    const p = this.scene.player;
    this.lives--; this.invuln = 1.3; this.flash = this.calm ? 0.15 : 0.5; this.shake = Math.max(this.shake, 0.5);
    Audio.sfx('heroHurt');
    p.hurt?.(dir);
    if (why === 'slime') this.scene.particles.burst(p.x, p.y - 50, 16, { colors: ['#8CFF78', '#5FD45A'], speed: 180, life: 0.7, size: 6, g: 400 });
    if (this.lives <= 0) {
      this.knockouts++;
      this.set('down');
      p.napping = true;
      Audio.sfx('oops');
      const who = this.scene.buddyActive && this.victim.f !== this.scene.buddy ? 'buddy' : 'hero';
      if (u?.helping) {
        this.uniSaved = true;
        u.say('Magic Rescue! Get up! 💖', 2.5);
        toast(`🫧 ${u.def.name}'s Magic Rescue! You're back up, and Zorgax didn't get his energy back!`, 'good');
        return;
      }
      toast(who === 'buddy' ? `😿 ${this.scene.buddyInfo.name}: "Get up! ${this.victim.name} needs you!"` : `😿 Ouch… get up! ${this.victim.name} needs you!`, 'bad');
    }
  }

  win() {
    const A = this.alien, sc = this.scene;
    this.set('win');
    this.shots = []; this.slimes = []; this.drones = []; this.lasers = [];
    A.mouth = 1; this.shake = 1.2; this.flash = this.calm ? 0.2 : 0.8;
    Audio.sfx('screech'); Audio.sfx('explode');
    Audio.setTempo(1); Audio.music(null);
    sc.player.weapon = false;
    sc.particles.confetti(A.x, A.y - 150, 60);
    toast('💥 You beat ZORGAX! He flies home in a puff of slime!', 'gold');
    this.bubble = { x: this.ufo.x, y: this.ufo.y + 100, r: this.victim.small ? 40 : 64 };
    this.ufo.beam = 0;
  }

  free() {
    const sc = this.scene, p = sc.player, V = this.victim, B = this.bubble;
    Audio.sfx('bubblePop'); Audio.sfx('fanfare');
    sc.particles.burst(B.x, B.y, 30, { type: 'bubble', speed: 160, life: 1, size: 6 });
    sc.particles.confetti(B.x, B.y - 40, 80);
    V.captured = false; V.cry = false;
    if (V.f) { V.f.captured = false; V.f.snap(B.x, this.groundAt(B.x)); V.f.love = 1; V.f.say(V.f === sc.buddy ? `You saved me, ${sc.hero.name}! My hero! 💛` : 'Thank you! I love you! 💕', 4); }
    for (let i = 0; i < 8; i++) sc.particles.add({ type: 'text', text: '💕', x: B.x + (Math.random() - 0.5) * 80, y: B.y - Math.random() * 40, vy: -70 - Math.random() * 40, life: 1.6, size: 22 });
    p.vy = -500; p.onGround = false;

    // rewards
    const s = Save.data;
    const first = !s.alien.beaten;
    Economy.add(300);
    let msg = `🏆 ALIEN DEFENDER! You saved ${V.name}! +300 🪙`;
    if (!s.cosmetics.owned.includes('alienAntenna')) { s.cosmetics.owned.push('alienAntenna'); msg += ' · 👾 Alien Antenna hat'; }
    if (!s.friends.includes('zorgax')) s.friends.push('zorgax');
    AlienInvasion.markBeaten(this.knockouts);
    Save.write();
    toast(msg, 'gold');
    if (first && !Pets.owned('blip')) {
      setTimeout(() => {
        if (sc.exited) return;
        if (!s.friends.includes('blip')) s.friends.push('blip');
        Pets.give('blip', { equip: false, quiet: true });
        toast('👾 A tiny baby alien called BLIP was trapped in the UFO too! Blip wants to be your pet. Find Blip in the 🐾 Pet Den!', 'gold');
        Audio.sfx('chime');
      }, 1600);
    }
    this.set('reunion');
  }

  end() {
    this.done = true;
    this.scene.player.weapon = false;
    Audio.setTempo(1);
    this.scene.endEvent();
  }

  destroy() {
    Audio.setTempo(1);
    if (this.victim?.f) this.victim.f.captured = false;
    this.scene.player.weapon = false;
    this.scene.player.napping = false;
  }

  // ---------- drawing ----------
  drawVictim(ctx) {
    const V = this.victim;
    if (!V.captured) return;
    const r = V.small ? 40 : 64, bx = V.x, by = V.y;
    ctx.save();
    ctx.translate(bx, by + r * 0.55);
    const wig = Math.sin(this.t * 14) * 0.08;
    ctx.rotate(wig);
    if (V.f) V.f.drawFn(ctx, 0, 0, this.t, { facing: Math.sin(this.t * 2) > 0 ? 1 : -1, anim: 'walk', flying: true, love: 0 });
    else drawBunny(ctx, 0, 0, this.t, { facing: 1 });
    ctx.restore();
    drawBubble(ctx, bx, by, r, this.t);
    if (Math.sin(this.t * 3) > 0.2) text(ctx, 'HELP! 😿', bx, by - r - 14, { size: 18, color: '#fff', width: 4 });
  }

  drawWorld(ctx) {
    const A = this.alien, U = this.ufo, t = this.t;
    // ground lasers: a beam from the eyes down to a burning spot on the ground
    for (const L of this.lasers) {
      const gy = this.groundAt(L.x), ex = A.x, ey = A.y - 222;
      ctx.strokeStyle = 'rgba(255,60,60,.85)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(L.x, gy - 4); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,90,60,.8)'; ctx.beginPath(); ctx.ellipse(L.x, gy - 4, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (this.state !== 'warn') drawUFO(ctx, U.x, U.y, t, { beam: U.beam, smoke: U.smoke, tilt: U.tilt });
    this.drawVictim(ctx);
    if (['land', 'fight', 'down', 'win'].includes(this.state) && A.alpha > 0) {
      drawAlien(ctx, A.x, A.y, t, { facing: A.facing, eyeGlow: A.eyeGlow, hurt: A.hurt, shield: A.shield, phase: A.phase, alpha: A.alpha, mouthOpen: A.mouth, glitch: A.glitch > 0 ? 1 : 0 });
    }
    for (const d of this.drones) drawDrone(ctx, d.x, d.y, t, { hurt: d.hurt });
    for (const b of this.slimes) {
      ctx.fillStyle = 'rgba(140,255,120,.9)'; ctx.strokeStyle = '#2E6B2A'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r, b.r * 0.85, Math.atan2(b.vy, b.vx), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(b.x - 4, b.y - 4, 3, 0, Math.PI * 2); ctx.fill();
    }
    // banana bolts
    for (const s of this.shots) {
      ctx.strokeStyle = 'rgba(255,240,120,.5)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); ctx.lineTo(s.x, s.y); ctx.stroke();
      ctx.strokeStyle = '#FFF8C8'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill();
    }
    if (this.bubble && (this.state === 'rescue') && Math.sin(t * 6) > 0) text(ctx, '👆 TAP!', this.bubble.x, this.bubble.y - this.bubble.r - 40, { size: 22, color: '#FFE066', width: 5 });
  }

  drawScreen(ctx, w, h) {
    const A = this.alien, t = this.t;
    // darkness + red alert vignette
    if (this.dark > 0) { ctx.fillStyle = `rgba(20,0,30,${this.dark * (this.state === 'down' ? 1 : 0.7)})`; ctx.fillRect(0, 0, w, h); }
    const red = this.state === 'warn' ? 0.35 + Math.sin(t * 10) * 0.25 : (this.state === 'fight' && A.phase === 3 ? 0.25 + Math.sin(t * 6) * 0.12 : 0);
    if (red > 0 && !this.calm) {
      const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7);
      g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(255,0,0,${red})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    if (this.flash > 0) { ctx.fillStyle = `rgba(${this.state === 'warn' ? '140,255,120' : '255,255,255'},${this.flash * 0.5})`; ctx.fillRect(0, 0, w, h); }

    if (this.state === 'warn') {
      const s = 1 + Math.sin(t * 12) * 0.05;
      ctx.save(); ctx.translate(w / 2, h * 0.42); ctx.scale(s, s);
      text(ctx, '⚠️ WARNING ⚠️', 0, 0, { size: 46, color: '#FF4040', width: 8 });
      text(ctx, 'UNKNOWN OBJECT INCOMING', 0, 44, { size: 22, color: '#FFE066', width: 5 });
      ctx.restore();
    }

    if (['fight', 'down', 'land'].includes(this.state)) {
      // boss health bar
      const bw = Math.min(420, w * 0.5), bx = w / 2 - bw / 2, by = 64;
      rr(ctx, bx - 4, by - 4, bw + 8, 26, 13); ctx.fillStyle = 'rgba(20,10,30,.85)'; ctx.fill();
      const k = A.hp / A.maxHp;
      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g.addColorStop(0, A.phase === 3 ? '#FF3030' : '#5FD45A'); g.addColorStop(1, A.phase === 3 ? '#FF9090' : '#B8FF9E');
      if (k > 0) { rr(ctx, bx, by, bw * k, 18, 9); ctx.fillStyle = g; ctx.fill(); }
      text(ctx, `👽 ZORGAX${A.shield > 0 ? ' 🛡️' : ''}`, w / 2, by + 9, { size: 15, width: 4 });
      // hero shields
      for (let i = 0; i < this.maxLives; i++) heart(ctx, 30 + i * 30, 124, 10, i < this.lives ? '#FF6B8B' : 'rgba(255,255,255,.3)');
      text(ctx, 'YOU', 30 + (this.maxLives - 1) * 15, 146, { size: 12, width: 3, align: 'center' });
    }
    if (this.state === 'fight' && this.hintT > 0) {
      const a = Math.min(1, this.hintT);
      ctx.globalAlpha = a;
      text(ctx, '🍌 TAP or CLICK the alien to BLAST it!', w / 2, h - 120, { size: 22, color: '#FFE066', width: 6 });
      text(ctx, '👀 Hit its glowing eyes for a CRITICAL hit! · Jump to dodge!', w / 2, h - 92, { size: 16, width: 4 });
      ctx.globalAlpha = 1;
    }
    if (this.state === 'rescue') text(ctx, `Tap the bubble to free ${this.victim.name}! 🫧`, w / 2, 112, { size: 22, color: '#FFE066', width: 6 });
    if (this.state === 'down') text(ctx, '😵 Knocked over!', w / 2, h / 2, { size: 34, width: 7 });
  }
}
