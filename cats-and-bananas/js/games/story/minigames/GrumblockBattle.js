import { FAST } from '../../../config.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, text, rr, heart, ell } from '../../../core/Renderer.js';
import { drawGrumblock } from '../../../entities/BlockFolk.js';
import { blueprintOk, blueprintPick, BLOCKS, TILE } from '../../../systems/Blocks.js';
import { Economy } from '../../../systems/EconomySystem.js';
import { toast } from '../../../ui/Toast.js';
import { G } from '../world/BaseWorld.js';

const S = 0.95;                                     // Grumblock's size
const SPOTS = [[-96, -210], [-98, -150], [-60, -262], [70, -250]];

// 🗿 THE BOSS (Level 13): GRUMBLOCK, the rock giant.
//  1. He throws boulders! BUILD walls to stop them (each wall block stops one boulder).
//  2. He sits down, puffed out. BUILD a tower up his back and tap the 4 purple Grumble Crystals.
//  3. He is sad, not bad. BUILD the Friendship Bridge up to his rock, and go and say hello.
// You have hearts, but you can never lose: you always get back up.
export class GrumblockBattle {
  constructor(scene, task) {
    this.scene = scene;
    this.task = task;
    this.t = 0; this.state = 'intro'; this.stateT = 0;
    this.calm = !!Save.data.settings.calmMode;
    this.maxLives = this.calm ? 5 : 3; this.lives = this.maxLives; this.invuln = 0;
    this.boulders = [];
    this.shake = 0;
    const spot = scene.world.find(task.at) || { x: scene.player.x + 500 };
    this.home = spot.x;
    this.ledge = scene.world.find(task.ledge);
    this.B = { x: spot.x, y: G, facing: -1, throwT: 2.5, arm: 0, stomp: 0, hurt: 0, crystals: 4, mood: 'grumpy', sit: 0 };
    this.blocked = 0;
    this.needBlocked = FAST ? 2 : 6;
    Audio.music(null);
    Audio.sfx('stomp');
    this.shake = 0.8;
    scene.say([
      { who: 'grumblock', text: 'WHO DARES TO BUILD IN MY FORTRESS?! GRUMBLE GRUMBLE!' },
      { who: 'mortar', text: "It's Grumblock! Careful, {name}: his boulders crumble anything in their way!" },
      { who: 'pixel', text: 'BEEP! Strategy: BUILD a wall in front of you. Every block stops one boulder!' },
      { who: 'grumblock', text: 'Walls? WALLS?! Nothing stands in front of GRUMBLOCK! Here come my boulders!' },
    ]).then(() => { if (!scene.exited) this.startPhase1(); });
  }

  set(s) { this.state = s; this.stateT = 0; }

  give(id, n) {
    const inv = (Save.data.blocks ||= {});
    if ((inv[id] || 0) < n) { inv[id] = n; this.scene.builder?.render(true); }
  }

  startPhase1() {
    this.set('walls');
    Audio.music('grumblock'); Audio.sfx('roar');
    this.give('cobble', 16);
    const b = this.scene.builder;
    b.sel = 'cobble'; b.toggle(true);
    toast('🧱 BUILD a wall between you and Grumblock to stop the boulders!', 'gold');
  }

  // ---------- the blueprint helper (Builder reads this) ----------
  blueprint() { return this.state === 'bridge' ? this.scene.world.bps[this.task.blueprint] : null; }

  target() {
    if (this.state === 'crystals') { const c = this.crystalPos().find(c => !c.gone); return c ? { x: c.x, y: c.y + 70, arrowH: 120 } : null; }
    if (this.state === 'bridge') {
      const bp = this.blueprint(), k = bp && this.scene.world.nextBlueprintCell(bp, this.scene.player.x);
      return k ? { x: (k.c + 0.5) * TILE, y: G - k.r * TILE, arrowH: 60 } : this.ledge;
    }
    return null;
  }

  crystalPos() {
    const B = this.B;
    return SPOTS.map(([sx, sy], i) => ({ x: B.x + sx * B.facing * S, y: B.y + B.sit + sy * S, gone: i >= B.crystals, i }));
  }

  // tap a Grumble Crystal (only when you are close enough: build up to it!)
  onTap(wx, wy) {
    if (this.state !== 'crystals') return false;
    const p = this.scene.player, B = this.B;
    const c = this.crystalPos().filter(c => !c.gone).find(c => Math.hypot(wx - c.x, wy - c.y) < 34);
    if (!c) return false;
    if (Math.hypot(c.x - p.x, c.y - (p.y - 60)) > 120) {
      toast('Too high! BUILD a tower 🧱 up to the crystal, then tap it!');
      Audio.sfx('oops');
      return true;
    }
    // pop! the crystal with the biggest frown flies off
    B.crystals--;
    B.hurt = 0.4;
    Audio.sfx('crack'); Audio.sfx('magic');
    this.scene.particles.burst(c.x, c.y, 30, { type: 'sparkle', colors: ['#B79CFF', '#FFFFFF', '#FFF3A6'], speed: 260, life: 0.9, size: 8 });
    this.scene.particles.floatText(c.x, c.y - 30, `Pop! ${4 - B.crystals} / 4`, '#E8C8FF');
    Economy.add(10);
    if (B.crystals > 0) toast(['💜 One grumble gone!', '💜 He looks a little less grumpy…', '💜 Just one more crystal!'][3 - B.crystals] || '💜');
    else this.phase3();
    return true;
  }

  phase2() {
    this.set('crystals');
    const B = this.B;
    for (const b of this.boulders) b.gone = true;
    Audio.sfx('stomp'); this.shake = 1;
    this.scene.say([
      { who: 'grumblock', text: 'Huff… puff… my boulders… all STOPPED?! By little BLOCKS?!' },
      { who: 'grumblock', text: "I'm… so… tired… *sits down with a THUMP*" },
      { who: 'ruby', text: 'Look at his back! Four purple Grumble Crystals! They make him extra grumpy!' },
      { who: 'mortar', text: 'BUILD a tower up to them and tap each crystal to pop it off. Gently now!' },
    ]).then(() => {
      if (this.scene.exited) return;
      B.sit = 50; B.facing = 1;      // turns around and sits: his back faces you
      this.give('cobble', 14); this.give('planks', 10);
      toast('🗼 BUILD a tower 🧱 up Grumblock\'s back and TAP the 💜 crystals!', 'gold');
    });
  }

  phase3() {
    this.set('talk');
    const B = this.B, sc = this.scene;
    B.mood = 'sad';
    Audio.music(null); Audio.sfx('harp');
    sc.say([
      { who: 'grumblock', text: '…' },
      { who: 'grumblock', text: "*sniff* Why does everybody run away from me? I just wanted… to BUILD things. Like you." },
      { who: 'grumblock', text: 'But my hands are too big, and everything I touch goes CRUMBLE. So I got grumpy. And grumpier.' },
      { who: 'hero', text: "Oh, Grumblock… nobody is good at building the first time! I knocked over LOTS of blocks." },
      { who: 'mortar', text: 'Mistakes can be fixed. We rebuild together. That is the first rule of the Order of the Trowel.' },
      { who: 'grumblock', text: 'Together? …Nobody ever built anything TOGETHER with me.' },
      { who: 'hero', text: "Then let's start now! I'll build you a Friendship Bridge, all the way up to your rock!" },
    ]).then(() => {
      if (sc.exited) return;
      B.walkTo = this.ledge ? this.ledge.x : B.x + 200;
      B.sit = 0; B.facing = 1;
      Audio.music('builders');
      this.set('bridge');
      const bp = this.blueprint();
      if (bp) {
        bp.show = true;
        const inv = (Save.data.blocks ||= {}), need = {};
        for (const k of bp.cells) { const id = blueprintPick(k.ch, inv); need[id] = (need[id] || 0) + 1; }
        for (const [id, n] of Object.entries(need)) this.give(id, n + 2);
      }
      toast('🌈 BUILD the Friendship Bridge up to Grumblock\'s rock!', 'gold');
    });
  }

  finish() {
    this.set('done');
    const B = this.B, sc = this.scene;
    B.mood = 'happy';
    Audio.sfx('fanfare');
    sc.particles.confetti(B.x, B.y - 300 * S, 90);
    sc.say([
      { who: 'grumblock', text: 'A bridge… for ME? Nobody ever made me anything before. *happy rumble*' },
      { who: 'grumblock', text: "I'm sorry I crumbled your town. And your caves. And… everything. Can you teach me to build?" },
      { who: 'hero', text: 'YES! Friends forever, Grumblock! 💖' },
    ]).then(() => { if (!sc.exited) sc.endMini(); });
  }

  // ---------- every frame ----------
  update(dt) {
    const sc = this.scene, p = sc.player, B = this.B, g = sc.world.blocks;
    this.t += dt; this.stateT += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.shake = Math.max(0, this.shake - dt * 2);
    B.hurt = Math.max(0, B.hurt - dt);
    B.arm = Math.max(0, B.arm - dt * 2);
    if (B.stomp > 0) B.stomp = Math.max(0, B.stomp - dt * 2);
    if (B.walkTo != null) {
      const d = B.walkTo - B.x;
      if (Math.abs(d) > 4) { B.x += Math.sign(d) * Math.min(Math.abs(d), 90 * dt); B.stomp = B.stomp || 1; if (Math.random() < dt * 2) Audio.sfx('stomp'); }
      else B.walkTo = null;
      B.y += (sc.world.groundY(B.x) - B.y) * Math.min(1, dt * 4);
    }

    if (this.state === 'walls') {
      B.facing = p.x < B.x ? -1 : 1;
      B.throwT -= dt;
      if (B.throwT <= 0) {
        B.throwT = (this.calm ? 3.4 : 2.6) + Math.random() * 1.2;
        B.arm = 1; B.stomp = 1;
        Audio.sfx('stomp'); this.shake = 0.4;
        const big = Math.random() < 0.3;
        this.boulders.push({ x: B.x + B.facing * 90, y: G, r: big ? 26 : 20, vx: B.facing * (big ? 150 : 200) * (this.calm ? 0.8 : 1), rot: 0 });
      }
      if (this.blocked >= this.needBlocked && !this.boulders.some(b => !b.gone)) this.phase2();
    }
    // boulders roll along the ground and smash into the first block they meet
    for (const b of this.boulders) {
      if (b.gone) continue;
      b.x += b.vx * dt; b.rot += b.vx * dt / b.r;
      b.y = g.surfaceY(b.x - Math.sign(b.vx) * b.r * 0.5) < b.y - TILE * 0.5 ? b.y : g.surfaceY(b.x);
      const front = b.x + Math.sign(b.vx) * b.r, c = g.col(front), r = g.row(b.y - 4);
      if (g.solid(c, r)) {
        b.gone = true;
        const id = g.get(c, r);
        if (!BLOCKS[id]?.unbreakable) { g.set(c, r, null); g.placed.delete(r * g.cols + c); }
        this.blocked++;
        Audio.sfx('crumble'); Audio.sfx('bonk');
        sc.particles.burst(front, b.y - b.r, 22, { colors: ['#9A93B3', '#B8B4C8', '#FFF3A6'], speed: 240, life: 0.7, size: 7 });
        sc.particles.floatText(front, b.y - 70, this.blocked < this.needBlocked ? `Blocked! ${this.blocked}/${this.needBlocked}` : 'Blocked them all! 🛡️', '#FFF3A6');
        if (this.blocked < this.needBlocked && !BLOCKS[id]?.unbreakable) toast('🧱 Your wall stopped it! Quick, put a block back!');
        continue;
      }
      if (b.x < 0 || b.x > sc.worldW) { b.gone = true; continue; }
      // rolling into the hero
      if (Math.abs(b.x - p.x) < b.r + 12 && p.y > b.y - b.r * 2 && this.invuln <= 0) {
        b.gone = true;
        this.hurt();
      }
    }
    this.boulders = this.boulders.filter(b => !b.gone);
    if (this.state === 'bridge') {
      const bp = this.blueprint();
      if (bp) {
        const done = bp.cells.every(k => blueprintOk(k.ch, g.get(k.c, k.r)));
        if (done && !this.bridgeDone) {
          this.bridgeDone = true;
          bp.show = false;
          Audio.sfx('fanfare');
          sc.particles.confetti(p.x, p.y - 120, 50);
          toast('🌈 The Friendship Bridge is done! Walk up and say hello!', 'gold');
        }
        if (this.bridgeDone && B.walkTo == null && Math.abs(p.x - B.x) < 200 && Math.abs(p.y - B.y) < 120) this.finish();
      }
    }
  }

  hurt() {
    const sc = this.scene, p = sc.player;
    if (sc.uni?.shieldReady?.()) {
      sc.uni.cool.shield = 4;
      Audio.sfx('shieldBlock');
      toast(`🛡️ ${sc.uni.def.name}'s magic shield bounced the boulder away!`, 'good');
      return;
    }
    this.lives--; this.invuln = 1.6; this.shake = 0.6;
    Audio.sfx('heroHurt');
    p.vy = -380; p.onGround = false; p.vx = 0;
    sc.particles.burst(p.x, p.y - 40, 16, { colors: ['#B8B4C8', '#FFF3A6'], speed: 200, life: 0.6, size: 6 });
    if (this.lives <= 0) {
      this.lives = this.maxLives;
      toast('💫 Oof! You got back up. Build a wall to stop the boulders! 🧱', 'bad');
    } else toast('Ouch! Build a wall 🧱 to stop the boulders!');
  }

  destroy() { this.boulders = []; }

  // ---------- drawing ----------
  drawWorld(ctx) {
    const B = this.B, t = this.t;
    drawGrumblock(ctx, B.x, B.y + B.sit, t, { facing: B.facing, scale: S, hurt: B.hurt, mood: B.mood, shards: this.state === 'crystals' || this.state === 'walls' || this.state === 'intro' ? B.crystals : 0, shardColor: '#B79CFF', stomp: B.stomp, glow: this.state === 'walls' && B.arm > 0 ? B.arm : 0 });
    if (this.state === 'crystals' && B.sit) text(ctx, 'z z z', B.x + 30, B.y - 330 * S + Math.sin(t * 2) * 6, { size: 18, color: '#E8C8FF', width: 4 });
    if (this.state === 'crystals') {
      const p = this.scene.player;
      for (const c of this.crystalPos()) {
        if (c.gone) continue;
        const near = Math.hypot(c.x - p.x, c.y - (p.y - 60)) <= 120;
        ctx.strokeStyle = near ? '#FFE066' : 'rgba(255,255,255,.6)'; ctx.lineWidth = near ? 4 : 2;
        ell(ctx, c.x, c.y, 26 + Math.sin(t * 6 + c.i) * 3, 26 + Math.sin(t * 6 + c.i) * 3); ctx.stroke();
        if (near) text(ctx, 'TAP!', c.x, c.y - 34, { size: 14, color: '#FFE066', width: 4 });
      }
    }
    for (const b of this.boulders) {
      ctx.save(); ctx.translate(b.x, b.y - b.r); ctx.rotate(b.rot);
      ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.fillStyle = '#9A93B3';
      rr(ctx, -b.r, -b.r, b.r * 2, b.r * 2, b.r * 0.45); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#837CA0'; ell(ctx, -b.r * 0.3, -b.r * 0.2, b.r * 0.25, b.r * 0.2); ctx.fill(); ell(ctx, b.r * 0.35, b.r * 0.3, b.r * 0.18, b.r * 0.15); ctx.fill();
      ctx.restore();
    }
  }

  drawScreen(ctx, w) {
    if (this.state === 'intro' || this.state === 'done') return;
    // hearts
    for (let i = 0; i < this.maxLives; i++) heart(ctx, 30 + i * 30, 96, 11, i < this.lives ? '#FF6B8B' : 'rgba(255,255,255,.35)');
    const label = { walls: `🧱 Stop the boulders! ${Math.min(this.blocked, this.needBlocked)} / ${this.needBlocked}`, crystals: `💜 Grumble Crystals: ${4 - this.B.crystals} / 4`, bridge: '🌈 Build the Friendship Bridge', talk: '💬' }[this.state];
    if (label) {
      ctx.font = '700 17px Fredoka, sans-serif';
      const tw = ctx.measureText(label).width + 30;
      rr(ctx, w / 2 - tw / 2, 50, tw, 32, 16); ctx.fillStyle = 'rgba(58,53,80,.85)'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, label, w / 2, 67, { size: 17, color: '#FFF3A6', width: 4 });
    }
  }
}
