import { FAST } from '../../../config.js';
import { Input } from '../../../core/Input.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { text, rr, heart, star, ell } from '../../../core/Renderer.js';
import { drawAlien } from '../../../entities/Alien.js';
import { drawGloomCrown, drawGloomKing, drawGloomBat, drawGlim, drawTwinkle } from '../../../entities/SpaceFolk.js';
import { drawUnicorn } from '../../../entities/Unicorn.js';
import { UNICORNS, Unicorns } from '../../../systems/Unicorns.js';
import { Economy } from '../../../systems/EconomySystem.js';
import { toast } from '../../../ui/Toast.js';

const RAINBOW = ['#FF6B8B', '#FFB347', '#FFE066', '#7CE8A3', '#5BC0EB', '#B79CFF'];
const ZS = 0.8;   // Zorgax's size in this fight

// 👑 THE FINAL BOSS (Level 8): the Gloom Crown.
//  1. It controls Zorgax. Don't hurt Zorgax! Blast the CROWN on his head.
//  2. The crown flies off and becomes the GLOOM KING, a huge storm cloud. Blast it!
//  3. It is weak and sad: tap, tap, TAP to power the Friendship Rainbow with all your friends.
// You have hearts like in the alien fight, but you can never lose: you always get back up.
export class CrownBattle {
  constructor(scene, task) {
    this.scene = scene;
    this.t = 0; this.state = 'intro'; this.stateT = 0;
    this.calm = !!Save.data.settings.calmMode;
    this.maxLives = this.calm ? 5 : 3; this.lives = this.maxLives; this.invuln = 0;
    this.balls = []; this.drops = []; this.bats = []; this.bolts = []; this.zaps = [];
    this.shake = 0; this.flash = 0;
    this.wantsTaps = false;
    const th = scene.world.find(task.at) || { x: scene.player.x + 300 };
    this.home = th.x;
    const cHp = FAST ? 2 : 8, kHp = FAST ? 3 : 16;
    this.Z = { x: th.x, y: 450, facing: -1, hurt: 0, crownHp: cHp, crownMax: cHp, attackT: 2.5, charge: 0, mouth: 0, dizzy: 0 };
    this.K = { x: th.x, y: 205, hp: kHp, max: kHp, hurt: 0, eyeGlow: 0, attackT: 2, n: 0, sad: 0, crack: 0, alpha: 1 };
    this.crown = { x: 0, y: 0, s: 1, hurt: 0 };
    this.meter = 0;
    this.uniT = 4;
    Audio.music(null);
    Audio.sfx('crownLaugh');
    scene.player.weapon = false;
    scene.say([
      { who: 'crown', text: 'MWAH-HA-HA! So, the little banana hero has come to my throne room!' },
      { who: 'zorg', text: 'R-run… I can\'t stop it… the crown is making me do this…' },
      { who: 'crown', text: 'Silence, Zorgax! Every colour in the universe will be MINE! Get them!' },
      { who: 'glim', text: "Don't blast Zorgax, he's under a spell! Aim for the CROWN on his head! 👑" },
    ]).then(() => { if (!scene.exited) this.startFight(); });
  }

  target() { return null; }
  set(s) { this.state = s; this.stateT = 0; }

  startFight() {
    this.set('zorg');
    this.wantsTaps = true;
    this.scene.player.weapon = true;
    Audio.music('crown'); Audio.sfx('roar');
    this.hintT = 6;
    toast('👑 Tap the CROWN on Zorgax\'s head to knock it off!', 'gold');
  }

  get crownPos() { const Z = this.Z; return { x: Z.x + Z.facing * -4, y: Z.y - 292 * ZS + Math.sin(this.t * 3) * 3 }; }

  update(dt) {
    this.t += dt; this.stateT += dt;
    const sc = this.scene, p = sc.player, Z = this.Z, K = this.K;
    this.shake = Math.max(0, this.shake - dt * 2);
    this.flash = Math.max(0, this.flash - dt * 2);
    this.invuln = Math.max(0, this.invuln - dt);
    Z.hurt = Math.max(0, Z.hurt - dt * 3); K.hurt = Math.max(0, K.hurt - dt * 3); Z.mouth = Math.max(0, Z.mouth - dt * 2);
    if (this.hintT > 0) this.hintT -= dt;
    for (const b of this.bolts) b.t -= dt;
    this.bolts = this.bolts.filter(b => b.t > 0);

    if (this.state === 'zorg') {
      p.aim = Math.atan2(this.crownPos.y - (p.y - 52), this.crownPos.x - p.x);
      if (p.recoil <= 0) p.facing = Z.x > p.x ? 1 : -1;
      Z.facing = p.x < Z.x ? -1 : 1;
      const want = p.x + (Z.x > p.x ? 1 : -1) * 260;
      Z.x += Math.sign(want - Z.x) * Math.min(Math.abs(want - Z.x), 60 * dt);
      Z.x = Math.max(this.home - 700, Math.min(sc.worldW - 80, Z.x));
      Z.y = sc.world.groundY(Z.x) - Math.abs(Math.sin(this.t * 2)) * 5;
      this.zorgAttack(dt);
    } else if (this.state === 'pop') {
      // the crown flies up and grows into a storm cloud
      const k = Math.min(1, this.stateT / 2.2);
      const c = this.crown;
      c.x += (this.Z.x - c.x) * dt * 2; c.y = this.popY - k * (this.popY - 205); c.s = 1 + k * 0.6;
      Z.dizzy = 1;
      if (this.stateT > 2.4) {
        this.set('storm'); K.x = c.x;
        Audio.sfx('roar'); this.shake = 1; this.hintT = 6;
        toast('⛈️ The crown became the GLOOM KING! Blast the storm cloud!', 'bad');
        sc.say([{ who: 'crown', text: 'GRRR! Fine! I\'ll do it MYSELF! Behold… the GLOOM KING!' }, { who: 'zorg', text: 'I\'m free! Thank you! Now I will help YOU! 💚' }]);
      }
    } else if (this.state === 'storm') {
      if (p.recoil <= 0) p.facing = K.x > p.x ? 1 : -1;
      p.aim = Math.atan2(K.y - (p.y - 52), K.x - p.x);
      K.x += (p.x + Math.sin(this.t * 0.6) * 200 - K.x) * Math.min(1, dt * 0.6);
      K.x = Math.max(this.home - 800, Math.min(sc.worldW - 120, K.x));
      K.y = 205 + Math.sin(this.t * 1.3) * 14;
      Z.x += ((p.x - 140) - Z.x) * Math.min(1, dt * 0.8);
      Z.y = sc.world.groundY(Z.x); Z.facing = 1; Z.dizzy = Math.max(0, Z.dizzy - dt * 0.4);
      this.kingAttack(dt);
    } else if (this.state === 'down') {
      if (this.stateT > 1.6) { this.lives = this.maxLives; this.invuln = 2; p.napping = false; this.set(this.resume); toast('💪 Back on your paws!', 'good'); }
    } else if (this.state === 'rainbow') {
      K.y = 215 + Math.sin(this.t) * 8; K.sad = 1;
      this.meter = Math.max(0, this.meter - dt * (this.calm ? 0.02 : 0.05));
    } else if (this.state === 'blast') {
      K.crack = Math.min(1, this.stateT / 1.2); K.alpha = Math.max(0, 1 - (this.stateT - 1.4) / 1);
      if (Math.random() < dt * 30) sc.particles.burst(K.x + (Math.random() - 0.5) * 200, K.y + (Math.random() - 0.5) * 120, 8, { type: 'sparkle', colors: RAINBOW, speed: 260, life: 1, size: 8 });
      if (this.stateT > 2.6 && !this.twinkled) {
        this.twinkled = true;
        Audio.sfx('twinkle'); Audio.music('friends');
        this.star = { x: K.x, y: K.y };
      }
      if (this.star) this.star.y += ((sc.world.groundY(this.star.x) - 70) - this.star.y) * Math.min(1, dt * 1.2);
      if (this.stateT > 4.2) { this.set('finale'); this.finale(); }
    } else if (this.state === 'finale') {
      if (this.star) this.star.y = sc.world.groundY(this.star.x) - 70 + Math.sin(this.t * 2) * 6;
    }

    this.updateProjectiles(dt);
    if (this.wantsTaps) {
      for (const tp of Input.taps) this.tap(tp.x + sc.camera.x, tp.y);
      Input.taps.length = 0;
    }
    this.unicornHelp(dt);
    sc.player.weapon = ['zorg', 'storm', 'down', 'pop'].includes(this.state);
  }

  // ---------- attacks ----------
  zorgAttack(dt) {
    const Z = this.Z, p = this.scene.player;
    if (Z.charge > 0) {
      Z.charge -= dt;
      if (Z.charge <= 0) {
        Z.mouth = 1; Audio.sfx('slime');
        const n = this.crownHpFrac() < 0.5 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const T = 1.1, sx = Z.x + Z.facing * 20, sy = Z.y - 190 * ZS, aimX = p.x + (i ? 70 : 0), lift = 520 + i * 80;
          this.balls.push({ x: sx, y: sy, vx: (aimX - sx) / T, vy: -lift, g: (2 * (p.y - 30 - sy + lift * T)) / (T * T), life: 3 });
        }
      }
      return;
    }
    Z.attackT -= dt;
    if (Z.attackT <= 0) { Z.charge = 0.8; Z.attackT = (this.calm ? 3.4 : 2.5) + Math.random(); Audio.sfx('crownLaugh'); }
  }

  crownHpFrac() { return this.Z.crownHp / this.Z.crownMax; }

  kingAttack(dt) {
    const K = this.K, p = this.scene.player, sc = this.scene;
    if (K.charge > 0) {
      K.charge -= dt; K.eyeGlow = Math.min(1, K.eyeGlow + dt * 2);
      if (K.charge <= 0) {
        const kind = K.next;
        if (kind === 'rain') { for (const dx of [-120, 0, 120]) this.drops.push({ x: p.x + dx + (Math.random() - 0.5) * 30, y: K.y + 60, vy: 60, warn: 0 }); Audio.sfx('slime'); }
        if (kind === 'bats') { for (let i = 0; i < 2; i++) this.bats.push({ x: K.x + (i ? 60 : -60), y: K.y + 40, vx: 0, vy: 0, t: Math.random() * 5 }); Audio.sfx('screech'); }
        if (kind === 'zap') { this.zaps.push({ x: p.x, t: 0 }); Audio.sfx('laser'); }
      }
      return;
    }
    K.eyeGlow = Math.max(0, K.eyeGlow - dt * 2);
    K.attackT -= dt;
    if (K.attackT <= 0) {
      K.n++;
      K.next = ['rain', 'bats', 'zap', 'rain', 'zap'][K.n % 5];
      K.charge = 0.8; K.attackT = (this.calm ? 3 : 2.1) + Math.random() * 0.8;
      Audio.sfx('crownLaugh');
    }
  }

  updateProjectiles(dt) {
    const sc = this.scene, p = sc.player;
    for (const b of this.balls) {
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (Math.abs(b.x - p.x) < 30 && b.y > p.y - 80 && b.y < p.y + 4) { b.life = 0; this.hurtHero(b.x < p.x ? 1 : -1); }
      if (b.y > sc.world.groundY(b.x) && b.vy > 0) { b.life = 0; sc.particles.burst(b.x, b.y - 4, 12, { colors: ['#5B2A86', '#C86BFF'], speed: 160, up: 120, g: 600, life: 0.6, size: 6 }); }
    }
    this.balls = this.balls.filter(b => b.life > 0);
    for (const d of this.drops) {
      d.vy += 900 * dt; d.y += d.vy * dt;
      if (Math.abs(d.x - p.x) < 28 && d.y > p.y - 90 && d.y < p.y) { d.done = true; this.hurtHero(d.x < p.x ? 1 : -1); }
      if (d.y > sc.world.groundY(d.x)) { d.done = true; sc.particles.burst(d.x, d.y - 4, 10, { colors: ['#3C2E5E', '#8F7FB0'], speed: 140, up: 100, g: 600, life: 0.5, size: 5 }); }
    }
    this.drops = this.drops.filter(d => !d.done);
    for (const b of this.bats) {
      b.t += dt;
      const dx = p.x - b.x, dy = p.y - 60 + Math.sin(b.t * 3) * 30 - b.y, dist = Math.hypot(dx, dy) || 1, sp = this.calm ? 90 : 130;
      b.vx += (dx / dist * sp - b.vx) * Math.min(1, dt * 2); b.vy += (dy / dist * sp - b.vy) * Math.min(1, dt * 2);
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (dist < 32) { b.dead = true; this.hurtHero(b.x < p.x ? 1 : -1); }
    }
    this.bats = this.bats.filter(b => !b.dead);
    for (const z of this.zaps) {
      z.t += dt;
      if (z.t > 0.9 && !z.hit) {
        z.hit = true; this.shake = Math.max(this.shake, 0.4); Audio.sfx('explode');
        if (Math.abs(p.x - z.x) < 40) this.hurtHero(p.x < z.x ? -1 : 1);
      }
    }
    this.zaps = this.zaps.filter(z => z.t < 1.2);
  }

  hurtHero(dir) {
    if (this.invuln > 0 || (this.state !== 'zorg' && this.state !== 'storm')) return;
    const sc = this.scene, u = sc.uni;
    if (u?.shieldReady()) { u.useShield(sc); this.invuln = 0.8; return; }   // 🌈 unicorn shield
    const p = sc.player;
    this.lives--; this.invuln = 1.3; this.flash = this.calm ? 0.15 : 0.45; this.shake = Math.max(this.shake, 0.4);
    Audio.sfx('heroHurt'); p.hurt?.(dir);
    if (this.lives <= 0) {
      this.resume = this.state;
      this.set('down'); p.napping = true;
      this.balls = []; this.drops = []; this.bats = []; this.zaps = [];
      Audio.sfx('oops');
      toast(`😿 Ouch! Get up, ${sc.hero.name}! Everyone believes in you!`, 'bad');
    }
  }

  // ---------- your taps ----------
  tap(wx, wy) {
    const sc = this.scene, p = sc.player;
    if (this.state === 'rainbow') {
      this.meter = Math.min(1, this.meter + (this.calm ? 0.09 : 0.065));
      Audio.sfx(Math.random() < 0.5 ? 'chime' : 'pop');
      sc.particles.burst(wx, wy, 8, { type: 'sparkle', colors: RAINBOW, speed: 160, life: 0.6, size: 7 });
      if (this.meter >= 1) this.blast();
      return;
    }
    if (this.state !== 'zorg' && this.state !== 'storm') return;
    if (this.fireCd > this.t) return;
    this.fireCd = this.t + 0.15;
    p.facing = wx >= p.x ? 1 : -1;
    const ox = p.x + p.facing * 22, oy = p.y - 52;
    p.aim = Math.atan2(wy - oy, wx - ox); p.recoil = 1; p.muzzle = 1;
    Audio.sfx('blaster');
    this.bolts.push({ x1: ox + Math.cos(p.aim) * 50, y1: oy + Math.sin(p.aim) * 50, x2: wx, y2: wy, t: 0.12 });
    // bats first
    const bat = this.bats.find(b => Math.hypot(b.x - wx, b.y - wy) < 44);
    if (bat) { bat.dead = true; Audio.sfx('batPop'); sc.particles.burst(bat.x, bat.y, 12, { type: 'sparkle', colors: ['#C8B8FF', '#FFE066'], speed: 180, life: 0.6, size: 6 }); Economy.add(5); return; }
    if (this.state === 'zorg') {
      const c = this.crownPos;
      if (Math.hypot(wx - c.x, wy - (c.y - 18)) < 52) this.hitCrown(c.x, c.y - 18);
      else if (Math.abs(wx - this.Z.x) < 70 && wy < this.Z.y && wy > this.Z.y - 280 * ZS) {
        sc.particles.floatText(wx, wy - 20, 'Not Zorgax! Aim for the 👑!', '#FFE066');
        Audio.sfx('boop');
      }
    } else {
      const K = this.K;
      const eye = [-1, 1].some(s => Math.hypot(wx - (K.x + s * 40), wy - (K.y - 4)) < 30);
      if (eye || (Math.abs(wx - K.x) < 140 && Math.abs(wy - K.y) < 90)) this.hitKing(eye ? 2 : 1, wx, wy, eye);
    }
  }

  fireAuto() {
    if (this.state === 'rainbow') { const K = this.K; this.tap(K.x, K.y); return; }
    const b = this.bats[0];
    if (b) return this.tap(b.x, b.y);
    if (this.state === 'zorg') { const c = this.crownPos; this.tap(c.x, c.y - 18); }
    else if (this.state === 'storm') this.tap(this.K.x + 40, this.K.y - 4);
  }

  hitCrown(x, y) {
    const Z = this.Z, sc = this.scene;
    Z.crownHp--; this.crown.hurt = 1;
    Audio.sfx('crit');
    sc.particles.burst(x, y, 14, { type: 'sparkle', colors: ['#C86BFF', '#FFE066', '#fff'], speed: 220, life: 0.6, size: 7 });
    sc.particles.floatText(x, y - 30, `👑 -1`, '#FFE066');
    if (Z.crownHp <= 0) {
      this.balls = [];
      this.set('pop');
      const c = this.crownPos; this.crown.x = c.x; this.crown.y = c.y; this.popY = c.y;
      this.shake = 1; this.flash = this.calm ? 0.2 : 0.6;
      Audio.sfx('crack'); Audio.sfx('roar');
      toast('👑 POP! The crown flew off Zorgax\'s head!', 'gold');
    }
  }

  hitKing(n, x, y, crit) {
    const K = this.K, sc = this.scene;
    K.hp = Math.max(0, K.hp - n); K.hurt = 1;
    Audio.sfx(crit ? 'crit' : 'hitAlien');
    sc.particles.burst(x, y, crit ? 16 : 10, { type: 'sparkle', colors: ['#C8B8FF', '#FFE066', '#fff'], speed: 220, life: 0.6, size: 7 });
    sc.particles.floatText(x, y - 24, crit ? `CRITICAL! -${n}` : `-${n}`, crit ? '#FF6B6B' : '#FFE066');
    if (K.hp <= 0) this.toRainbow();
  }

  toRainbow() {
    const sc = this.scene;
    this.set('rainbow');
    this.drops = []; this.bats = []; this.zaps = []; this.balls = [];
    sc.player.weapon = false;
    Audio.music('friends');
    toast('🌈 Now! TAP TAP TAP to power the FRIENDSHIP RAINBOW!', 'gold');
    const unis = Unicorns.friends.length;
    sc.say([
      { who: 'crown', text: 'No… no… why does nobody ever LIKE me?! 😢' },
      { who: 'glim', text: "Everybody, together! Let's make the FRIENDSHIP RAINBOW!" },
      { who: 'buddy', text: `${sc.hero.name}, all your friends are here! Tap as fast as you can!` },
      ...(unis ? [{ who: 'unicorn', text: 'Unicorn magic, ready! 🦄🌈' }] : []),
    ]);
    if (unis) sc.talkUni = UNICORNS[Unicorns.friends[0]];
  }

  blast() {
    const sc = this.scene;
    this.set('blast');
    this.wantsTaps = false;
    Audio.sfx('wish'); Audio.sfx('crack'); Audio.sfx('explode');
    this.flash = this.calm ? 0.3 : 1; this.shake = 1.2;
    sc.particles.confetti(this.K.x, this.K.y, 120);
    toast('🌈💥 THE FRIENDSHIP RAINBOW! The Gloom Crown cracks open…', 'gold');
  }

  finale() {
    const sc = this.scene;
    sc.say([
      { who: 'twinkle', text: '…h-hello? Please don\'t be cross. I\'m Twinkle. I was the little star stuck inside the crown.' },
      { who: 'twinkle', text: 'I was so lonely in space. Nobody ever played with me. So I took everyone\'s colours… so people would finally LOOK at me.' },
      { who: 'hero', text: 'Oh, Twinkle. You don\'t need to steal colours to make friends. You just have to ASK!' },
      { who: 'twinkle', text: 'R-really? Then… will you be my friend? 🥺' },
      { who: 'hero', text: 'YES! Friends forever! ⭐' },
      { who: 'glim', text: 'Look!! All the colours are flying home to Planet Bloop! 🌈🌈🌈' },
    ]).then(() => {
      if (sc.exited) return;
      Economy.add(500);
      toast('🏆 YOU SAVED THE GALAXY! +500 🪙', 'gold');
      sc.player.weapon = false;
      sc.endMini();
    });
  }

  unicornHelp(dt) {
    const sc = this.scene, u = sc.uni;
    if (!u?.helping || (this.state !== 'zorg' && this.state !== 'storm')) return;
    this.uniT -= dt;
    if (this.uniT > 0) return;
    this.uniT = 6;
    if (this.state === 'zorg') { const c = this.crownPos; u.hornBeam(sc, c.x, c.y - 18); this.hitCrown(c.x, c.y - 18); }
    else { const K = this.K; const n = u.hornBeam(sc, K.x, K.y); this.hitKing(n, K.x, K.y, false); }
    u.say(['Rainbow beam! 🌈', 'Leave our friends alone!', 'Go go go! ✨'][Math.floor(Math.random() * 3)], 1.6);
  }

  destroy() { this.scene.player.weapon = false; this.scene.player.napping = false; }

  // ---------- drawing ----------
  drawWorld(ctx) {
    const t = this.t, Z = this.Z, K = this.K, sc = this.scene;
    // Zorgax: under the spell, then dizzy, then a friend
    if (this.state !== 'intro' || true) {
      const freed = !['intro', 'zorg'].includes(this.state);
      drawAlien(ctx, Z.x, Z.y, t, { facing: Z.facing, scale: ZS, gloom: !freed, nice: freed, hurt: Z.hurt, mouthOpen: Z.mouth, eyeGlow: Z.charge > 0 ? 0.8 : 0, phase: 1 });
      if (Z.dizzy > 0.2) for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; star(ctx, Z.x + Math.cos(a) * 40, Z.y - 270 * ZS + Math.sin(a) * 10, 6, '#FFE066', null, 5, 0.45); }
    }
    if (['intro', 'zorg'].includes(this.state)) { const c = this.crownPos; drawGloomCrown(ctx, c.x, c.y, t, { scale: 0.9, hurt: this.crown.hurt, crack: 1 - this.crownHpFrac() }); this.crown.hurt = Math.max(0, this.crown.hurt - 0.05); }
    if (this.state === 'pop') drawGloomCrown(ctx, this.crown.x, this.crown.y, t, { scale: this.crown.s, angry: 1 });
    if (['storm', 'down', 'rainbow', 'blast'].includes(this.state) && K.alpha > 0) {
      ctx.save(); ctx.globalAlpha = K.alpha;
      drawGloomKing(ctx, K.x, K.y, t, { scale: 0.9, hurt: K.hurt, eyeGlow: K.eyeGlow, sad: K.sad, crack: K.crack });
      ctx.restore();
    }
    // friends gather for the Friendship Rainbow
    if (['rainbow', 'blast', 'finale'].includes(this.state)) this.drawFriends(ctx);
    if (this.star) drawTwinkle(ctx, this.star.x, this.star.y + 40, t, { scale: 1.6, sad: this.state !== 'finale' || false });
    // hazards
    for (const b of this.balls) { ctx.fillStyle = 'rgba(200,107,255,.9)'; ctx.strokeStyle = '#3A1658'; ctx.lineWidth = 3; ell(ctx, b.x, b.y, 13, 11); ctx.fill(); ctx.stroke(); }
    for (const d of this.drops) {
      ctx.fillStyle = 'rgba(60,46,94,.25)'; ell(ctx, d.x, sc.world.groundY(d.x), 22, 6); ctx.fill();   // shadow warning
      ctx.fillStyle = '#5B4B7A'; ctx.strokeStyle = '#2B1F45'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(d.x, d.y - 18); ctx.quadraticCurveTo(d.x + 12, d.y, d.x, d.y + 8); ctx.quadraticCurveTo(d.x - 12, d.y, d.x, d.y - 18); ctx.fill(); ctx.stroke();
    }
    for (const b of this.bats) drawGloomBat(ctx, b.x, b.y, b.t, { scale: 1.2 });
    for (const z of this.zaps) {
      const gy = sc.world.groundY(z.x);
      if (z.t < 0.9) { ctx.fillStyle = `rgba(255,120,255,${0.2 + Math.sin(z.t * 30) * 0.15})`; ell(ctx, z.x, gy, 44, 10); ctx.fill(); text(ctx, '⚡', z.x, gy - 30, { size: 22, stroke: null }); }
      else { ctx.strokeStyle = '#FFF3A6'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(K.x, K.y + 60); ctx.lineTo(z.x - 20, (K.y + gy) / 2); ctx.lineTo(z.x + 14, (K.y + gy) / 2 + 30); ctx.lineTo(z.x, gy); ctx.stroke(); ctx.strokeStyle = '#C86BFF'; ctx.lineWidth = 3; ctx.stroke(); }
    }
    for (const b of this.bolts) {
      ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
    if (this.state === 'blast' && this.stateT < 2.2) {
      // the big rainbow from all the friends to the cloud
      const p = sc.player;
      RAINBOW.forEach((c, i) => {
        ctx.strokeStyle = c; ctx.lineWidth = 12; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(p.x - 80 + i * 30, p.y - 60); ctx.quadraticCurveTo((p.x + K.x) / 2, Math.min(p.y, K.y) - 220 + i * 10, K.x - 20 + i * 8, K.y); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
  }

  drawFriends(ctx) {
    const sc = this.scene, p = sc.player, t = this.t;
    drawGlim(ctx, p.x + 70, sc.world.groundY(p.x + 70), t, { scale: 1.1, happy: true });
    const unis = Unicorns.friends.filter(id => sc.uni?.id !== id).slice(0, 2);
    unis.forEach((id, i) => drawUnicorn(ctx, p.x - 150 - i * 110, sc.world.groundY(p.x - 150), t + i, UNICORNS[id], { facing: 1, glow: 1, anim: 'idle', scale: 0.85 }));
  }

  drawScreen(ctx, w, h) {
    const t = this.t;
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.6})`; ctx.fillRect(0, 0, w, h); }
    const bar = (label, frac, col) => {
      const bw = Math.min(420, w - 200), bx = w / 2 - bw / 2, by = 70;
      rr(ctx, bx, by, bw, 18, 9); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();
      rr(ctx, bx + 2, by + 2, (bw - 4) * frac, 14, 7); ctx.fillStyle = col; ctx.fill();
      text(ctx, label, w / 2, by + 9, { size: 14, width: 4 });
    };
    if (this.state === 'zorg') bar('👑 THE GLOOM CROWN', this.crownHpFrac(), '#C86BFF');
    if (this.state === 'storm' || (this.state === 'down' && this.resume === 'storm')) bar('⛈️ THE GLOOM KING', this.K.hp / this.K.max, '#8F7FB0');
    if (this.state === 'rainbow') {
      const bw = Math.min(460, w - 160), bx = w / 2 - bw / 2, by = 70;
      rr(ctx, bx, by, bw, 24, 12); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill();
      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); RAINBOW.forEach((c, i) => g.addColorStop(i / 5, c));
      rr(ctx, bx + 2, by + 2, (bw - 4) * this.meter, 20, 10); ctx.fillStyle = g; ctx.fill();
      text(ctx, '🌈 FRIENDSHIP RAINBOW', w / 2, by + 12, { size: 15, width: 4 });
      text(ctx, '👆 TAP TAP TAP!', w / 2, by + 50 + Math.sin(t * 8) * 4, { size: 26, color: '#FFE066', width: 6 });
    }
    if (['zorg', 'storm', 'down'].includes(this.state)) {
      for (let i = 0; i < this.maxLives; i++) heart(ctx, 30 + i * 30, 124, 10, i < this.lives ? '#FF6B8B' : 'rgba(255,255,255,.3)');
      text(ctx, 'YOU', 30 + (this.maxLives - 1) * 15, 146, { size: 12, width: 3 });
    }
    if (this.hintT > 0) text(ctx, this.state === 'zorg' ? '👆 Tap the CROWN 👑 (not Zorgax!)' : '👆 Tap the storm cloud! The eyes are extra weak!', w / 2, h - 70, { size: 20, color: '#FFE066', width: 5 });
    if (this.state === 'down') { ctx.fillStyle = 'rgba(20,8,40,.5)'; ctx.fillRect(0, 0, w, h); }
  }
}
