import { CONFIG } from '../../../config.js';
import { Events } from '../../../core/EventBus.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text, star, shade } from '../../../core/Renderer.js';
import { drawPickup, PICKUP_TYPES } from '../../../entities/Pickup.js';
import { drawPeapod } from '../../../entities/NPC.js';
import { drawCharacter } from '../../../entities/Character.js';
import { drawTurtle, drawSeagull, drawOwl, drawPeel, drawHamster, drawBunny, drawFishBowl, drawPuppy, drawFox, drawCrab } from '../../../entities/Critters.js';
import { drawGlim, drawWobbler, drawMoonBunny, drawTwinkle } from '../../../entities/SpaceFolk.js';
import { drawAlien } from '../../../entities/Alien.js';
import { drawMortar, drawPixel, drawRuby, drawGust, drawSandy, drawGrumblock } from '../../../entities/BlockFolk.js';
import { Economy } from '../../../systems/EconomySystem.js';
import { Pets } from '../../../systems/PetSystem.js';
import { toast } from '../../../ui/Toast.js';

export const G = CONFIG.GROUND_Y;

// Shared logic for every level world: objects from JSON, platforms, walls,
// water, pickups, friends you can talk to, power effects and flowers.
// Each level's world (street, forest, beach…) extends this and paints its own scenery.
export class BaseWorld {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    this.worldW = level.worldWidth;
    this.objects = level.objects.map((o, i) => ({ ...o, y: o.y ?? G, taken: false, uid: i }));
    this.platforms = []; this.walls = []; this.water = []; this.updrafts = [];
    for (const o of this.objects) this.addSolid(o);
    this.flowers = [];
    this.effects = [];
    this.t = 0;
    this.coinTotal = this.objects.filter(o => o.type === 'coin').length;
    this.coinsTaken = 0;
    this.noteFound = false;
    this.tideLow = false;
  }

  addSolid(o) {
    switch (o.type) {
      case 'crate': this.platforms.push({ x: o.x, y: G - o.h, w: o.w, obj: o }); break;
      case 'building': this.platforms.push({ x: o.x, y: o.roofY, w: o.w, obj: o }); break;
      case 'ledge': this.platforms.push({ x: o.x, y: o.y, w: o.w, obj: o, off: !!o.hidden }); break;
      case 'mushroom': this.platforms.push({ x: o.x - 42, y: G - (o.h || 60), w: 84, bounce: o.bounce || 330, obj: o }); break;
      case 'wall':
        o.wall = { x: o.x, w: o.w, y: o.y, climb: !!o.climb, obj: o };
        this.walls.push(o.wall);
        o.top = { x: o.x, y: o.y, w: o.w, obj: o };
        this.platforms.push(o.top);
        break;
      case 'water': this.water.push({ x: o.x, w: o.w, surface: o.y, floor: o.floor || G, river: !!o.river, bankX: o.bankX, obj: o }); break;
      case 'updraft': this.updrafts.push({ x: o.x, w: o.w, top: o.top || 140 }); break;
    }
  }

  // ---------- queries ----------
  find(id) { return this.objects.find(o => o.id === id); }
  taskIndex(id) { return this.scene.level.tasks.findIndex(t => t.id === id); }
  get taskI() { return this.scene.tasks?.i ?? 0; }

  visible(o) {
    const ti = this.taskI;
    if (o.task && this.scene.tasks.current?.id !== o.task) return false;
    if (o.from && ti < this.taskIndex(o.from)) return false;
    if (o.until && ti >= this.taskIndex(o.until)) return false;
    if (o.type === 'dig' && Pets.perk !== 'dig') return false;
    if (o.lowTide && !this.tideLow) return false;
    return true;
  }

  groundY(x) {
    for (const w of this.water) if (x > w.x && x < w.x + w.w) return w.floor;
    return G;
  }

  waterAt(x) { return this.water.find(w => x > w.x && x < w.x + w.w) || null; }

  updraftAt(x) { return this.updrafts.find(u => x > u.x && x < u.x + u.w) || null; }

  nearWater(x) {
    const o = this.objects.find(o => (o.drink || o.type === 'drain' || o.type === 'fountain') && this.visible(o) && Math.abs(o.x - x) < (o.drinkR || 85));
    if (o) return o;
    const w = this.water.find(w => x > w.x - 60 && x < w.x + w.w + 60 && !w.salty);
    return w ? { id: w.obj?.id || 'water', type: 'water' } : null;
  }

  // ---------- interaction ----------
  interact(p) {
    const s = Save.data;
    const magnet = Pets.perk === 'magnet';
    for (const o of this.objects) {
      if (o.taken || !this.visible(o)) continue;
      if (PICKUP_TYPES.has(o.type)) {
        if (magnet && o.type !== 'note' && o.type !== 'dig') {
          const dx = p.x - o.x, dy = (p.y - 30) - (o.y - 14), d = Math.hypot(dx, dy);
          if (d < 190 && d > 1) { const k = Math.min(1, 320 / d * (1 / 60)); o.x += dx * k; o.y += dy * k; }
        }
        if (Math.abs(p.x - o.x) < 34 && Math.abs((p.y - 30) - (o.y - 14)) < 48) this.collect(o, s);
      }
      if (o.type === 'lantern' && !o.lit && Math.abs(p.x - o.x) < 40 && Math.abs(p.y - o.y) < 60) {
        o.lit = true;
        Audio.sfx('magic');
        this.scene.particles.burst(o.x, o.y - 60, 24, { type: 'sparkle', colors: ['#FFF3A6', '#FFC233'], speed: 160, life: 0.9, size: 7 });
        Events.emit('item:collected', { item: 'lantern' });
      }
      if (o.type === 'npc') {
        const t = this.scene.tasks.current;
        if (t?.type === 'talk' && t.npc === o.id && !this.scene.tasks.busy && Math.abs(p.x - o.x) < 90 && Math.abs(p.y - o.y) < 80) {
          o.happy = 3;
          Events.emit('npc:talked', { id: o.id });
        }
      }
    }
  }

  collect(o, s) {
    o.taken = true;
    Audio.sfx(o.type === 'coin' || o.type === 'dig' ? 'coin' : 'pop');
    this.scene.particles.burst(o.x, o.y - 14, 10, { type: 'sparkle', color: '#FFF3A6', speed: 120, life: 0.6, size: 6 });
    switch (o.type) {
      case 'banana': s.inventory.banana++; Save.write(); toast('+1 🍌 Banana! Tap EAT when hungry'); break;
      case 'coin': this.coinsTaken++; Economy.add(10); this.scene.particles.floatText(o.x, o.y - 30, '+10 🪙'); break;
      case 'dig': Economy.add(25); this.scene.particles.floatText(o.x, o.y - 30, '+25 🪙'); toast('🦀 Pinchy dug up buried treasure!', 'gold'); break;
      case 'shell': Economy.add(5); this.scene.particles.floatText(o.x, o.y - 30, '+5 🪙'); break;
      case 'berry': this.scene.needs.eat(4); Events.emit('item:collected', { item: 'berry' }); break;
      case 'note':
        this.noteFound = true;
        if (!s.notes.includes(this.scene.levelNum)) s.notes.push(this.scene.levelNum);
        Save.write();
        Audio.sfx('chime');
        toast(this.scene.levelNum > 8 ? "📐 You found one of Master Mortar's Builder Notes! Read it in the 📖 Journal." : this.scene.levelNum > 5 ? "💗 You found a page of Glim's diary! Read it in the 📖 Journal." : '📜 You found a secret lab note! Read it in the 📖 Journal.', 'gold');
        break;
      default: Events.emit('item:collected', { item: o.type });
    }
  }

  // Nearest object that reacts to this power (tagged "power" in the level JSON).
  powerTarget(id, x) {
    let best = null, bd = Infinity;
    for (const o of this.objects) {
      if (o.power !== id || o.powered || !this.visible(o)) continue;
      const d = Math.abs(o.x - x);
      if (d < (o.range || 190) && d < bd) { bd = d; best = o; }
    }
    return best;
  }

  // Worlds override this to make special things happen. Return true if handled.
  onPower(id, o) { return false; }

  // What a power does when there is nothing special nearby.
  powerFallback(id, p) {
    const lvl = Math.max(1, Save.data.powers[id] || 1);
    const ps = this.scene.particles;
    if (id === 'earth') this.growFlowers(p.x, lvl);
    if (id === 'wind') {
      Audio.sfx('whoosh');
      for (let i = 0; i < 26; i++) ps.add({ type: 'leaf', x: p.x - p.facing * 40, y: p.y - 10 - Math.random() * 90, vx: p.facing * (300 + Math.random() * 250), vy: -40 + Math.random() * 60, life: 1.3, size: 6, color: ['#7CE8A3', '#FFC233', '#FF9F43'][i % 3], vr: 8 });
      this.effects.push({ type: 'gust', x: p.x, y: p.y - 50, dir: p.facing, t: 0, life: 1 });
    }
    if (id === 'water') {
      Audio.sfx('splash');
      this.effects.push({ type: 'wave', x: p.x + p.facing * 30, y: this.groundY(p.x), dir: p.facing, t: 0, life: 1.4, lvl });
      for (const f of this.flowers) if (Math.abs(f.x - p.x) < 220) f.big = Math.min(1.8, (f.big || 1) + 0.3);
    }
    if (id === 'space') {
      Audio.sfx('portal');
      this.effects.push({ type: 'portal', x: p.x, y: p.y - 40, t: 0, life: 1.4 });
      p.vy = -560; p.onGround = false;
    }
  }

  growFlowers(x, lvl = 1) {
    const n = 3 + lvl * 2;
    for (let i = 0; i < n; i++) {
      const fx = x + (Math.random() - 0.5) * 140;
      this.flowers.push({ x: fx, y: this.groundY(fx), grow: 0, color: ['#FF8FB1', '#FFE066', '#B79CFF', '#FFFFFF', '#FF9F43'][i % 5], delay: i * 0.06 });
    }
    if (this.flowers.length > 90) this.flowers.splice(0, this.flowers.length - 90);
    Audio.sfx('magic');
  }

  update(dt) {
    this.t += dt;
    for (const f of this.flowers) { if (f.delay > 0) f.delay -= dt; else f.grow = Math.min(1, f.grow + dt * 2.5); }
    for (const o of this.objects) if (o.happy > 0) o.happy -= dt;
    for (const e of this.effects) e.t += dt;
    this.effects = this.effects.filter(e => e.t < e.life);
  }

  // ---------- drawing ----------
  drawBackground(ctx, camX, w, h) {}
  drawGround(ctx, camX, w) {}
  drawObject(ctx, o) { this.drawCommon(ctx, o); }
  drawFront(ctx, camX, w) {}
  drawOverlay(ctx, camX, w, h) {}

  drawWorld(ctx, camX, w) {
    const x1 = camX + w + 60;
    this.drawGround(ctx, camX, w);
    for (const o of this.objects) {
      if (o.x + (o.w || 0) < camX - 400 || o.x > x1 + 200) continue;
      if ((o.from || o.until || o.task) && o.type !== 'npc' && !PICKUP_TYPES.has(o.type) && !this.visible(o)) continue;
      this.drawObject(ctx, o);
    }
    this.drawFlowers(ctx);
    for (const o of this.objects) {
      if (o.taken || !this.visible(o) || o.x < camX - 80 || o.x > x1 + 20) continue;
      if (PICKUP_TYPES.has(o.type)) drawPickup(ctx, o, this.t);
      if (o.type === 'npc' && !o.hiddenNow) this.drawNPC(ctx, o);
    }
    this.drawEffects(ctx);
  }

  drawFlowers(ctx) {
    for (const f of this.flowers) {
      if (f.grow <= 0) continue;
      const k = f.grow * (f.big || 1), gy = f.y ?? G;
      const hgt = 16 * k;
      ctx.strokeStyle = '#5DBB63'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(f.x, gy); ctx.lineTo(f.x, gy - hgt); ctx.stroke();
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.fillStyle = f.color; ell(ctx, f.x + Math.cos(a) * 4 * k, gy - hgt + Math.sin(a) * 4 * k, 3.2 * k, 3.2 * k); ctx.fill();
      }
      ctx.fillStyle = '#FFC233'; ell(ctx, f.x, gy - hgt, 2.4 * k, 2.4 * k); ctx.fill();
    }
  }

  drawEffects(ctx) {
    for (const e of this.effects) {
      const k = e.t / e.life;
      if (e.type === 'wave') {
        const x = e.x + e.dir * k * 320, hgt = (30 + e.lvl * 8) * Math.sin(Math.min(1, k * 3) * Math.PI / 2) * (1 - k * 0.6);
        ctx.globalAlpha = 1 - k;
        ctx.beginPath(); ctx.moveTo(x - 70 * e.dir, e.y);
        ctx.quadraticCurveTo(x - 20 * e.dir, e.y - hgt * 1.2, x + 10 * e.dir, e.y - hgt);
        ctx.quadraticCurveTo(x + 30 * e.dir, e.y - hgt * 0.7, x + 20 * e.dir, e.y - hgt * 0.4);
        ctx.quadraticCurveTo(x + 40 * e.dir, e.y, x + 60 * e.dir, e.y);
        ctx.closePath(); ctx.fillStyle = 'rgba(91,192,235,.75)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (e.type === 'portal') {
        ctx.save(); ctx.translate(e.x, e.y); ctx.globalAlpha = 1 - k;
        for (let i = 0; i < 4; i++) {
          ctx.rotate(e.t * 4 + i);
          ell(ctx, 0, 0, 40 - i * 8 + k * 30, 16 - i * 3 + k * 10);
          ctx.strokeStyle = ['#B79CFF', '#7B68D9', '#FFF3A6', '#5BC0EB'][i]; ctx.lineWidth = 4; ctx.stroke();
        }
        star(ctx, 0, 0, 10, '#FFF3A6', null, 4, 0.35);
        ctx.restore(); ctx.globalAlpha = 1;
      } else if (e.type === 'gust') {
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
        for (let i = 0; i < 3; i++) {
          const x = e.x + e.dir * (k * 300 + i * 30), y = e.y - 30 + i * 28;
          ctx.beginPath(); ctx.moveTo(x - e.dir * 60, y); ctx.quadraticCurveTo(x, y - 10, x + e.dir * 10, y + 6);
          ctx.arc(x + e.dir * 2, y + 6, 8, 0, Math.PI * 1.4, e.dir < 0); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (e.type === 'ring') {
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = e.color || '#FFF3A6'; ctx.lineWidth = 5;
        ell(ctx, e.x, e.y, 20 + k * 120, 10 + k * 50); ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
  }

  // Talkable friends are drawn here so every world can host anyone.
  drawNPC(ctx, o) {
    const sc = this.scene;
    const facing = sc.player.x < o.x ? -1 : 1;
    const t = this.t, happy = o.happy > 0;
    let labelH = 128;
    switch (o.look || o.id) {
      case 'peapod': drawPeapod(ctx, o.x, o.y, t, facing, happy); break;
      case 'buddy': drawCharacter(ctx, sc.buddyHero, { x: o.x, y: o.y, facing, anim: o.sit ? 'crouch' : 'idle', t: t + 2, cos: sc.buddyCos }); labelH = 104; break;
      case 'zippy': drawCharacter(ctx, sc.zippyHero, { x: o.x, y: o.y, facing, t: t + 1.3, cos: { eyes: 'sunglasses' } }); labelH = 104; break;
      case 'shell': drawTurtle(ctx, o.x, o.y, t, { facing, scale: 1.5, grandma: true }); labelH = 70; break;
      case 'gully': drawSeagull(ctx, o.x, o.y, t, { facing, scale: 1.6, bandana: true }); labelH = 82; break;
      case 'hoot': drawOwl(ctx, o.x, o.y, t, { facing, scale: 2, professor: true }); labelH = 100; break;
      case 'peel': drawPeel(ctx, o.x, o.y, t, { facing, happy: happy || o.cheer, sleepy: o.sleepy }); labelH = 150; break;
      case 'pip': drawHamster(ctx, o.x, o.y, t, { facing, scale: 1.3, sick: !o.cured, happy: o.cured }); labelH = 56; break;
      case 'bunny': drawBunny(ctx, o.x, o.y, t, { facing, scale: 1.2, happy }); labelH = 68; break;
      case 'bean': drawPuppy(ctx, o.x, o.y, t, { facing, scale: 1.2, happy }); labelH = 58; break;
      case 'fish': drawFishBowl(ctx, o.x, o.y, t, { scale: 1.2 }); labelH = 64; break;
      case 'kit': drawFox(ctx, o.x, o.y, t, { facing, scale: 1.2, sleeping: o.sleeping }); labelH = 58; break;
      case 'pinchy': drawCrab(ctx, o.x, o.y, t, { facing, scale: 1.3 }); labelH = 50; break;
      // 🚀 chapter 2 friends
      case 'glim': drawGlim(ctx, o.x, o.y, t, { facing, scale: 1.25, happy: happy || o.cheer, sad: o.sad }); labelH = 112; break;
      case 'nana': drawMoonBunny(ctx, o.x, o.y, t, { facing, scale: 1.5, grandma: true, happy }); labelH = 80; break;
      case 'moonkid': drawMoonBunny(ctx, o.x, o.y, t, { facing, scale: 1.1, happy: true }); labelH = 60; break;
      case 'wobbler': drawWobbler(ctx, o.x, o.y, t, { facing, scale: 1.3, color: o.color, grey: o.grey && (this.colour ?? 1) < 0.3, happy: happy || o.cheer, chief: o.chief, king: o.king }); labelH = o.king || o.chief ? 96 : 80; break;
      case 'zorgax': drawAlien(ctx, o.x, o.y, t, { facing: -facing, scale: 0.5, nice: o.nice, gloom: !o.nice }); labelH = 160; break;
      case 'twinkle': drawTwinkle(ctx, o.x, o.y - 40 + Math.sin(t * 2) * 6, t, { scale: 1.4 }); labelH = 110; break;
      // 🧱 chapter 3 builders
      case 'mortar': drawMortar(ctx, o.x, o.y, t, { facing, scale: 1.1, happy: happy || o.cheer }); labelH = 112; break;
      case 'pixel': drawPixel(ctx, o.x, o.y, t, { facing, scale: 1.1, happy: happy || o.cheer, off: o.off }); labelH = 92; break;
      case 'ruby': drawRuby(ctx, o.x, o.y, t, { facing, scale: 1.1, happy }); labelH = 96; break;
      case 'molekid': drawRuby(ctx, o.x, o.y, t, { facing, baby: true, happy: true }); labelH = 56; break;
      case 'gust': drawGust(ctx, o.x, o.y, t, { facing, scale: 1.1, happy }); labelH = 112; break;
      case 'sandy': drawSandy(ctx, o.x, o.y, t, { facing, scale: 1.1, happy }); labelH = 140; break;
      case 'grumblock': drawGrumblock(ctx, o.x, o.y, t, { facing: -facing, scale: o.scale || 0.6, mood: o.mood || 'happy', shards: 4 }); labelH = 340 * (o.scale || 0.6) + 20; break;
    }
    const name = o.name || sc.speakers[o.id]?.name;
    if (name) text(ctx, name, o.x, o.y - labelH, { size: 15, width: 4 });
  }

  // Things that look the same in every world.
  drawCommon(ctx, o) {
    switch (o.type) {
      case 'crate': {
        const x = o.x, y = G - o.h;
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        rr(ctx, x, y, o.w, o.h, 6); ctx.fillStyle = o.color || '#D9A066'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + o.w - 6, y + o.h - 6); ctx.moveTo(x + o.w - 6, y + 6); ctx.lineTo(x + 6, y + o.h - 6); ctx.stroke();
        break;
      }
      case 'mushroom': {
        const h = o.h || 60, squish = o.squish > 0 ? Math.sin(o.squish * 20) * o.squish * 6 : 0;
        if (o.squish > 0) o.squish -= 1 / 60;
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        rr(ctx, o.x - 13, G - h + 10, 26, h - 10, 8); ctx.fillStyle = '#FFF1DC'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(o.x, G - h + 8 + squish, 46 - squish, 30 + squish, 0, Math.PI, 0); ctx.closePath();
        ctx.fillStyle = o.color || '#FF6B8B'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFF6E5';
        for (const [dx, dy, r] of [[-22, -6, 6], [0, -20, 7], [20, -8, 5], [-6, -6, 3.5]]) { ell(ctx, o.x + dx, G - h + 8 + dy + squish, r, r); ctx.fill(); }
        break;
      }
      case 'sign': {
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        const sy = o.y ?? G;
        rr(ctx, o.x - 4, sy - 90, 8, 90, 3); ctx.fillStyle = '#A9744A'; ctx.fill(); ctx.stroke();
        const lines = o.text.split('\n');
        ctx.font = "700 15px Fredoka, sans-serif";
        const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 24;
        rr(ctx, o.x - w / 2, sy - 126, w, 22 + lines.length * 18, 8); ctx.fillStyle = '#E0B27A'; ctx.fill(); ctx.stroke();
        lines.forEach((l, i) => text(ctx, l, o.x, sy - 106 + i * 18, { size: 15, color: OUT, stroke: null }));
        break;
      }
      case 'lantern': {
        const y = o.y;
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        rr(ctx, o.x - 4, y - 70, 8, 70, 3); ctx.fillStyle = '#6B5B4A'; ctx.fill(); ctx.stroke();
        if (o.lit) {
          const g = ctx.createRadialGradient(o.x, y - 84, 4, o.x, y - 84, 60);
          g.addColorStop(0, 'rgba(255,230,120,.7)'); g.addColorStop(1, 'rgba(255,230,120,0)');
          ctx.fillStyle = g; ell(ctx, o.x, y - 84, 60, 60); ctx.fill();
        }
        rr(ctx, o.x - 13, y - 100, 26, 30, 7); ctx.fillStyle = o.lit ? '#FFE680' : '#8D8FA8'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(o.x - 16, y - 100); ctx.lineTo(o.x, y - 112); ctx.lineTo(o.x + 16, y - 100); ctx.closePath(); ctx.fillStyle = '#6B5B4A'; ctx.fill(); ctx.stroke();
        if (o.lit) star(ctx, o.x, y - 85, 6, '#fff', null, 4, 0.35);
        else if (this.scene.tasks.current?.item === 'lantern') { ctx.strokeStyle = `rgba(255,243,166,${0.4 + Math.sin(this.t * 5) * 0.3})`; ell(ctx, o.x, y - 85, 24, 24); ctx.stroke(); }
        break;
      }
      case 'ledge': {
        if (o.hidden && !o.shown) return;
        const c = o.color || '#B9A58E';
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        rr(ctx, o.x, o.y, o.w, 18, 9); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
        ctx.fillStyle = shade(c, 0.25); rr(ctx, o.x + 6, o.y + 3, o.w - 12, 4, 2); ctx.fill();
        break;
      }
      case 'wall': {
        if (o.off) return;
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        rr(ctx, o.x, o.y, o.w, G - o.y + 4, [10, 10, 0, 0]); ctx.fillStyle = o.color || '#9C8E80'; ctx.fill(); ctx.stroke();
        if (o.climb) {
          ctx.fillStyle = 'rgba(74,59,42,.35)';
          for (let y = o.y + 20; y < G; y += 26) for (const dx of [8, o.w - 12]) { ell(ctx, o.x + dx + ((y / 26) % 2) * 4, y, 4, 3); ctx.fill(); }
        }
        break;
      }
    }
  }
}
