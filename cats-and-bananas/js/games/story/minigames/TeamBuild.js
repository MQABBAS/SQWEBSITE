import { FAST } from '../../../config.js';
import { Audio } from '../../../core/Audio.js';
import { Save } from '../../../core/Save.js';
import { text } from '../../../core/Renderer.js';
import { blueprintOk, blueprintPick, blueprintWants, blockSprite, LEGEND, TILE } from '../../../systems/Blocks.js';
import { toast } from '../../../ui/Toast.js';
import { G } from '../world/BaseWorld.js';

// 🏗️ The Great Team Build! Everyone rebuilds Cubehaven's town square together.
// Your friends walk around placing blocks from the big blueprint, and you build too.
export class TeamBuild {
  constructor(scene, task) {
    this.scene = scene;
    this.task = task;
    this.t = 0;
    const W = scene.world;
    this.bp = W.bps[task.blueprint];
    this.flying = [];
    this.helpers = (task.helpers || []).map((id, i) => {
      const o = W.find(id);
      return o && { o, id, cell: null, wait: 0.6 + i * 0.35, speed: id === 'grumblockNpc' ? 70 : 130, oops: 0 };
    }).filter(Boolean);
    this.taken = new Set();
    this.gave = false;
    Audio.music('builders');
    toast('🏗️ The Great Team Build! Build the town square together with ALL your friends!', 'gold');
    // everybody clears the old rubble first
    const g = W.blocks;
    for (const k of this.bp.cells) {
      const id = g.get(k.c, k.r);
      if (id && !blueprintOk(k.ch, id)) { g.set(k.c, k.r, null); const R = g.rect(k.c, k.r); scene.particles.burst(R.x + 20, R.y + 20, 10, { colors: ['#B8B4C8', '#FFFFFF'], speed: 140, life: 0.5, size: 5 }); }
    }
    Audio.sfx('crumble');
    // friends who stood on that rubble hop down (else they float in the air, in the way of the build)
    for (const h of this.helpers) h.o.y = Math.max(h.o.y, g.surfaceY(h.o.x));
    this.topUp();
    const b = scene.builder;
    if (b && !b.on) b.toggle(true);
  }

  blueprint() { return this.done ? null : this.bp; }
  target() {
    const k = this.bp && this.scene.world.nextBlueprintCell(this.bp, this.scene.player.x);
    return k ? { x: (k.c + 0.5) * TILE, y: G - k.r * TILE, arrowH: 60 } : null;
  }

  topUp() {
    const inv = (Save.data.blocks ||= {}), need = {}, g = this.scene.world.blocks;
    for (const k of this.bp.cells) if (!blueprintOk(k.ch, g.get(k.c, k.r))) { const id = blueprintPick(k.ch, inv); need[id] = (need[id] || 0) + 1; }
    for (const [id, n] of Object.entries(need)) if ((inv[id] || 0) < n) inv[id] = n;
    this.scene.builder?.render(true);
  }

  // the next cell a helper should build: low rows first, far from where you are building
  pickCell(h) {
    const g = this.scene.world.blocks, px = this.scene.player.x;
    let best = null, bs = Infinity;
    for (const k of this.bp.cells) {
      const key = k.r * g.cols + k.c;
      if (this.taken.has(key) || blueprintOk(k.ch, g.get(k.c, k.r))) continue;
      const support = k.r === 0 || g.get(k.c, k.r - 1);
      if (!support) continue;
      const cx = (k.c + 0.5) * TILE;
      if (Math.abs(cx - px) < TILE * 2.5) continue;       // leave the spot near you for you
      const score = k.r * 400 + Math.abs(cx - h.o.x);
      if (score < bs) { bs = score; best = k; }
    }
    if (best) this.taken.add(best.r * g.cols + best.c);
    return best;
  }

  update(dt) {
    this.t += dt;
    if (this.done) return;
    const sc = this.scene, g = sc.world.blocks;
    for (const h of this.helpers) {
      const o = h.o;
      o.cheer = true;
      if (!h.cell) {
        h.wait -= dt;
        if (h.wait <= 0) { h.cell = this.pickCell(h); h.wait = 0.4; }
        // 🙈 nothing to do? don't stand where a block still has to go, or you can't build there
        const inWay = !h.cell && this.bp.cells.find(k => !blueprintOk(k.ch, g.get(k.c, k.r)) && g.overlaps(k.c, k.r, o));
        if (inWay) o.x += (o.x < (inWay.c + 0.5) * TILE ? -1 : 1) * h.speed * dt;
        continue;
      }
      const k = h.cell, cx = (k.c + 0.5) * TILE;
      if (blueprintOk(k.ch, g.get(k.c, k.r))) { this.taken.delete(k.r * g.cols + k.c); h.cell = null; continue; }   // you built it first!
      const want = cx + (o.x < cx ? -46 : 46), d = want - o.x;
      if (Math.abs(d) > 6) { o.x += Math.sign(d) * Math.min(Math.abs(d), h.speed * dt); continue; }
      h.wait -= dt;
      if (h.wait > 0) continue;
      h.wait = (FAST ? 0.15 : 0.9) + Math.random() * 0.5;
      const id = blueprintWants(k.ch) || (k.ch === 'A' ? 'woolPink' : LEGEND[k.ch] || 'planks');
      this.flying.push({ id, x0: o.x, y0: o.y - 70, c: k.c, r: k.r, t: 0, h, wobble: h.id === 'grumblockNpc' && Math.random() < 0.25 && !h.oops });
      h.cell = null;
      Audio.sfx('pop');
    }
    for (const f of this.flying) {
      f.t += dt * 2.5;
      if (f.t >= 1 && !f.landed) {
        f.landed = true;
        const key = f.r * g.cols + f.c;
        this.taken.delete(key);
        if (g.get(f.c, f.r)) continue;
        const R = g.rect(f.c, f.r);
        if (f.wobble) {
          // Grumblock's big hands… CRUMBLE. Mistakes can be fixed!
          f.h.oops = 1;
          Audio.sfx('crumble');
          sc.particles.burst(R.x + 20, R.y + 20, 14, { colors: ['#B8B4C8', '#FFFFFF'], speed: 160, life: 0.5, size: 5 });
          f.h.o.say = 'Oops! Crumbled it…';
          sc.particles.floatText(f.h.o.x, f.h.o.y - 200, 'Oops! 😅 I\'ll try again!', '#FFF3A6');
          if (!this.oopsToast) { this.oopsToast = true; setTimeout(() => !sc.exited && toast('🗿 "Oops!" Grumblock dropped one. That\'s OK: mistakes can be fixed! He tries again.', 'good'), 300); }
          continue;
        }
        if (f.h.oops) { f.h.oops = 0; sc.particles.floatText(f.h.o.x, f.h.o.y - 200, 'I DID IT! 🥹', '#FFE066'); Audio.sfx('chime'); }
        g.set(f.c, f.r, f.id);
        Audio.sfx('thunk');
        sc.particles.burst(R.x + 20, R.y + 20, 8, { type: 'sparkle', colors: ['#FFF3A6', '#FFFFFF'], speed: 120, life: 0.4, size: 5 });
      }
    }
    this.flying = this.flying.filter(f => !f.landed);
    this.topT = (this.topT || 0) + dt;
    if (this.topT > 2) { this.topT = 0; this.topUp(); }
    if (this.bp.cells.every(k => blueprintOk(k.ch, g.get(k.c, k.r)))) {
      this.done = true;
      Audio.sfx('fanfare');
      const p = sc.player;
      sc.particles.confetti(p.x, p.y - 160, 120);
      toast('🎉 The new town square is DONE! Cubehaven is rebuilt!', 'gold');
      setTimeout(() => { if (!sc.exited) sc.endMini(); }, 1500);
    }
  }

  drawWorld(ctx) {
    for (const f of this.flying) {
      const R = this.scene.world.blocks.rect(f.c, f.r);
      const k = Math.min(1, f.t), x = f.x0 + (R.x - f.x0) * k, y = f.y0 + (R.y - f.y0) * k - Math.sin(k * Math.PI) * 80;
      ctx.drawImage(blockSprite(f.id), x, y, TILE, TILE);
    }
    const left = this.bp.cells.filter(k => !blueprintOk(k.ch, this.scene.world.blocks.get(k.c, k.r))).length;
    if (!this.done && this.helpers[0]) text(ctx, '🔨', this.helpers[0].o.x, this.helpers[0].o.y - 150 + Math.sin(this.t * 6) * 4, { size: 16, stroke: null });
    void left;
  }

  destroy() { for (const h of this.helpers) h.o.cheer = false; }
}
