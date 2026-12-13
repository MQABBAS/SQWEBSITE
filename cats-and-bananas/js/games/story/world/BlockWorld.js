import { FAST } from '../../../config.js';
import { Audio } from '../../../core/Audio.js';
import { Events } from '../../../core/EventBus.js';
import { Save } from '../../../core/Save.js';
import { OUTLINE as OUT, rng, ell, rr, text, star, cloud } from '../../../core/Renderer.js';
import { BLOCKS, BlockGrid, TILE, ROWS, blockSprite, blueprintOk, blueprintWants, LEGEND } from '../../../systems/Blocks.js';
import { Economy } from '../../../systems/EconomySystem.js';
import { Pets } from '../../../systems/PetSystem.js';
import { drawCrumbler, drawPuffsheep, drawRuby, drawWorkbench, drawShard, drawBalloon } from '../../../entities/BlockFolk.js';
import { toast } from '../../../ui/Toast.js';
import { drawPickup, PICKUP_TYPES } from '../../../entities/Pickup.js';
import { BaseWorld, G } from './BaseWorld.js';

// 🧱 Chapter 3: Cubehaven. Everything is made of blocks you can break and build.
// level.theme: meadow | caves | sky | ruins | fortress
// level.terrain: [{ from, to, h, top, fill }] columns filled from the ground up
// level.art: [{ col, row, lines: [...] }] block pictures (row = row of the top line)
// level.trees: [{ col, h }] · level.blueprints: [{ id, name, col, row, lines }]
export class BlockWorld extends BaseWorld {
  constructor(scene, level) {
    super(scene, level);
    this.theme = level.theme || 'meadow';
    const cols = Math.ceil(level.worldWidth / TILE);
    const g = this.blocks = new BlockGrid(cols);
    for (const T of level.terrain || []) {
      for (let c = T.from; c < Math.min(cols, T.to); c++) for (let r = 0; r < T.h; r++) g.set(c, r, r === T.h - 1 ? (T.top || 'grass') : (T.fill || 'dirt'));
    }
    for (const tr of level.trees || []) this.plantTree(tr.col, tr.h || 3, tr.base);
    for (const a of level.art || []) g.stamp(a.col, a.row, a.lines);
    this.bps = {};
    for (const b of level.blueprints || []) {
      const cells = [];
      b.lines.forEach((line, i) => { for (let k = 0; k < line.length; k++) if (line[k] !== '.' && line[k] !== ' ') cells.push({ c: b.col + k, r: b.row - i, ch: line[k] }); });
      this.bps[b.id] = { ...b, cells };
    }
    g.version++;
    // stand everything on top of the blocks
    level.objects.forEach((src, i) => {
      const o = this.objects[i];
      if (src.row != null) o.y = G - src.row * TILE;
      else if (src.y == null) o.y = this.theme === 'caves' ? g.lowFloor(o.x) : g.surfaceY(o.x);
      o.home = o.x;
    });
    this.pushStart = [];
    for (let c = 0; c < cols; c++) for (let r = 0; r < ROWS; r++) if (g.get(c, r) === 'push') this.pushStart.push({ c, r });
    this.night = level.startNight ? 1 : 0; this.nightOn = !!level.startNight;
    this.crumblers = []; this.crumbleT = 3;
    this.safeX = level.playerStart;
    this.pushT = 0;
    const r = rng(level.id * 31 + 7);
    this.bg = Array.from({ length: 40 }, () => ({ x: r(), y: r(), s: r(), k: Math.floor(r() * 4) }));
    this.stars = Array.from({ length: 90 }, () => ({ x: r(), y: r() * 0.6, s: 0.6 + r() * 1.4, p: r() * 6 }));
    this.lightCv = document.createElement('canvas');
  }

  plantTree(col, h, base) {
    const g = this.blocks;
    let r0 = base;
    if (r0 == null) { r0 = 0; while (g.solid(col, r0)) r0++; }
    for (let i = 0; i < h; i++) g.set(col, r0 + i, 'log');
    const top = r0 + h;
    for (let dc = -2; dc <= 2; dc++) for (let dr = -1; dr <= 1; dr++) {
      if (Math.abs(dc) === 2 && dr !== 0) continue;
      if (dr === -1 && dc === 0) continue;
      if (!g.get(col + dc, top + dr)) g.set(col + dc, top + dr, 'leaves');
    }
    if (!g.get(col, top + 1)) g.set(col, top + 1, 'leaves');
  }

  // the hard floor under everything (the sky islands have none: fall and a cloud catches you)
  floorY() { return this.theme === 'sky' ? 5000 : G; }
  groundY(x, y) {
    if (y != null) return this.blocks.floorNear(x, y);
    if (this.theme === 'caves') return this.blocks.lowFloor(x);
    return this.theme === 'sky' && this.blocks.surfaceY(x) >= G ? this.blocks.surfaceY(this.safeX) : this.blocks.surfaceY(x);
  }

  get dark() {
    const base = this.level.dark ?? { caves: 0.88, fortress: 0.22 }[this.theme] ?? 0;
    return Math.max(base, this.night * 0.72);
  }

  // ---------- blueprints ----------
  blueprintProgress(id) {
    const b = this.bps[id];
    if (!b) return { done: 0, total: 0 };
    let done = 0;
    for (const k of b.cells) if (blueprintOk(k.ch, this.blocks.get(k.c, k.r))) done++;
    return { done, total: b.cells.length };
  }
  blueprintDone(id) { const p = this.blueprintProgress(id); return p.total > 0 && p.done >= p.total; }
  activeBlueprint() {
    const m = this.scene.mini?.blueprint?.();
    if (m) return m;
    const t = this.scene.tasks?.current;
    if (!t || this.scene.tasks.busy || t.type !== 'build') return null;
    return this.bps[t.blueprint] || null;
  }
  nextBlueprintCell(b, px) {
    const g = this.blocks;
    let best = null, bs = Infinity;
    for (const k of b.cells) {
      if (blueprintOk(k.ch, g.get(k.c, k.r))) continue;
      const support = k.r === 0 || g.get(k.c, k.r - 1) || g.get(k.c - 1, k.r) || g.get(k.c + 1, k.r);
      const score = k.r * 1000 + Math.abs((k.c + 0.5) * TILE - px) + (support ? 0 : 500);
      if (score < bs) { bs = score; best = k; }
    }
    return best;
  }

  // ---------- things you can tap ----------
  onTap(wx, wy) {
    const p = this.scene.player;
    for (const cr of this.crumblers) {
      if (cr.poof || Math.hypot(wx - cr.x, wy - (cr.y - 18)) > 36) continue;
      cr.poof = 0.01;
      Audio.sfx('batPop');
      Economy.add(3);
      this.scene.particles.burst(cr.x, cr.y - 18, 16, { colors: ['#A79D93', '#FFF3A6'], speed: 200, life: 0.6, size: 6 });
      this.scene.particles.floatText(cr.x, cr.y - 46, 'Shoo! +3 🪙');
      Events.emit('item:collected', { item: 'crumbler' });
      return true;
    }
    for (const o of this.objects) {
      if (!this.visible(o)) continue;
      if (o.type === 'sheep' && Math.hypot(wx - o.x, wy - (o.y - 24)) < 34) {
        if (Math.abs(o.x - p.x) > 260) { toast('Walk closer to the Puffsheep 🐑'); return true; }
        if (o.sheared) { toast('Its fluff is growing back… 🐑💤'); Audio.sfx('baa'); return true; }
        o.sheared = true; o.regrow = FAST ? 3 : 14;
        const id = o.wool || 'woolWhite', n = Pets.perk === 'wool' ? 3 : 2;
        Save.data.blocks ||= {};
        Save.data.blocks[id] = (Save.data.blocks[id] || 0) + n;
        Audio.sfx('baa'); Audio.sfx('pop');
        this.scene.particles.burst(o.x, o.y - 24, 18, { colors: [BLOCKS[id].wool, '#FFFFFF'], speed: 160, life: 0.7, size: 8 });
        this.scene.particles.floatText(o.x, o.y - 56, `+${n} 🧶`);
        for (let i = 0; i < n; i++) Events.emit('block:gathered', { id });
        this.scene.builder?.render(true);
        Save.write();
        return true;
      }
      if (o.type === 'lever' && Math.hypot(wx - o.x, wy - (o.y - 30)) < 40) { this.resetPush(); return true; }
    }
    const c = this.blocks.col(wx), r = this.blocks.row(wy);
    if (this.blocks.get(c, r) === 'bed' && !this.scene.builder?.on) { this.sleep(); return true; }
    return false;
  }

  nearWorkbench(p) { return this.objects.some(o => o.type === 'workbench' && this.visible(o) && Math.abs(o.x - p.x) < 90 && Math.abs(o.y - p.y) < 80); }
  nearBed(p) {
    const g = this.blocks, c = g.col(p.x), r = g.row(p.y - 2);
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 0; dr++) if (g.get(c + dc, r + dr) === 'bed') return true;
    return false;
  }

  sleep() {
    const sc = this.scene, t = sc.tasks.current;
    if (!this.nightOn) {
      toast("It's not bedtime yet! 🌞 But a little rest is nice.", 'good');
      Audio.sfx('yawn');
      return;
    }
    if (t?.type !== 'action' || t.action !== 'sleep' || sc.tasks.busy) { toast('😳 Too excited to sleep! Shoo the Crumblers first (tap them!)'); return; }
    sc.player.napping = true;
    Audio.sfx('yawn'); Audio.sfx('snore');
    toast('😴 Zzz… goodnight!', 'good');
    sc.fadeTo(() => {
      sc.player.napping = false;
      this.crumblers = [];
      Events.emit('player:action', { action: 'sleep' });
    });
  }

  // ---------- building hooks ----------
  onBlockPlaced(c, r, id) {
    if (id !== 'lamp') return;
    for (const o of this.objects) {
      if (o.type !== 'dark' || o.lit || !this.visible(o)) continue;
      if (Math.abs((c + 0.5) * TILE - o.x) < (o.range || 140)) {
        o.lit = true;
        Audio.sfx('magic');
        this.scene.particles.burst((c + 0.5) * TILE, G - (r + 0.5) * TILE, 24, { type: 'sparkle', colors: ['#FFF3A6', '#FFC233'], speed: 180, life: 0.9, size: 7 });
        toast('🏮 The dark tunnel is bright again!', 'good');
        Events.emit('item:collected', { item: 'darkspot' });
      }
    }
  }
  onBlockBroken() {}

  resetPush() {
    const g = this.blocks;
    Audio.sfx('clank');
    for (let c = 0; c < g.cols; c++) for (let r = 0; r < ROWS; r++) if (g.get(c, r) === 'push') g.set(c, r, null);
    const done = this.objects.filter(o => o.type === 'plate' && o.pressed).length;
    for (const s of this.pushStart) if (!g.get(s.c, s.r)) g.set(s.c, s.r, 'push');
    void done;
    toast('🔄 The push stones are back where they started!');
  }

  // ---------- tasks ----------
  onTaskStart(t) {
    if (t.night && !this.nightOn) { this.nightOn = true; this.crumbleT = 1; Audio.music('night'); toast('🌙 Night is falling… the Crumblers are coming out!', 'gold'); }
  }
  onTaskEnd(t) {
    if (t.wake) for (const id of [].concat(t.wake)) { const o = this.find(id); if (o) { o.off = false; o.happy = 3; } }
    if (t.morning) { this.nightOn = false; this.crumblers = []; Audio.music(this.level.music); toast('🌅 Good morning, Cubehaven!', 'good'); }
    if (t.openGate) {
      const g = this.blocks;
      for (let c = 0; c < g.cols; c++) for (let r = 0; r < ROWS; r++) if (g.get(c, r) === 'gate') {
        g.set(c, r, null);
        this.scene.particles.burst((c + 0.5) * TILE, G - (r + 0.5) * TILE, 10, { type: 'sparkle', colors: ['#FFE066', '#F7C873'], speed: 160, life: 0.8, size: 6 });
      }
      Audio.sfx('crumble'); Audio.sfx('fanfare');
      toast('☀️ The Sun Gate opens!', 'gold');
    }
    if (t.clearArt) this.blocks.stamp(t.clearArt.col, t.clearArt.row, t.clearArt.lines.map(l => l.replace(/[^.]/g, '_')));
  }

  // ---------- every frame ----------
  interact(p) {
    super.interact(p);
    for (const o of this.objects) {
      if (o.taken || !this.visible(o)) continue;
      if (o.type === 'mole' && Math.abs(p.x - o.x) < 50 && Math.abs(p.y - o.y) < 60) {
        o.taken = true;
        Audio.sfx('chime'); Audio.sfx('pop');
        for (let i = 0; i < 5; i++) this.scene.particles.add({ type: 'text', text: '💕', x: o.x + (Math.random() - 0.5) * 30, y: o.y - 30, vy: -60, life: 1, size: 18 });
        toast('🐹 You rescued a baby mole! "Thank you!"', 'good');
        Events.emit('item:collected', { item: 'mole' });
      }
      if (o.type === 'shard' && Math.abs(p.x - o.x) < 50 && Math.abs(p.y - 50 - (o.y - 50)) < 90) {
        o.taken = true;
        Save.data.shards ||= [];
        if (!Save.data.shards.includes(this.scene.levelNum)) Save.data.shards.push(this.scene.levelNum);
        Save.write();
        Audio.sfx('harp'); Audio.sfx('fanfare');
        this.scene.particles.burst(o.x, o.y - 50, 40, { type: 'sparkle', colors: ['#FF8FC8', '#FFF3A6', '#FFFFFF'], speed: 260, life: 1.1, size: 8 });
        toast(`💖 A shard of the Builder's Heart! (${Save.data.shards.length} / 4)`, 'gold');
        Events.emit('item:collected', { item: 'shard' });
      }
    }
  }

  update(dt) {
    super.update(dt);
    const sc = this.scene, p = sc.player, g = this.blocks;
    this.night += ((this.nightOn ? 1 : 0) - this.night) * Math.min(1, dt * 0.8);
    // safe spot (for the sky islands)
    if (p.onGround && p.y < G + 5 && !p.napping) this.safeX = p.x;
    if (p.y > 700 && !sc.fade.dir) {
      Audio.sfx('whoosh');
      toast('☁️ Whoops! A friendly cloud caught you.', 'good');
      const x = this.safeX;
      sc.fadeTo(() => sc.teleport(x));
      p.vy = 0;
    }
    // night: little Crumblers come out (tap them to shoo them away)
    if (this.night > 0.6 && !sc.event) {
      this.crumbleT -= dt;
      if (this.crumbleT <= 0 && this.crumblers.length < 4) {
        this.crumbleT = 5 + Math.random() * 4;
        const side = Math.random() < 0.5 ? -1 : 1, x = Math.max(40, Math.min(this.worldW - 40, p.x + side * (sc.game.view.w * 0.55)));
        this.crumblers.push({ x, y: g.floorNear(x, p.y), dir: -side, t: Math.random() * 5, poof: 0, say: 0 });
      }
    }
    for (const cr of this.crumblers) {
      cr.t += dt;
      if (cr.poof) { cr.poof += dt * 2.5; continue; }
      const nx = cr.x + cr.dir * 45 * dt;
      const ahead = g.get(g.col(nx + cr.dir * 12), g.row(cr.y - 10));
      // a wall or a door: they can't climb walls or open doors, so homes keep you safe
      if (ahead === 'door' || (ahead && BLOCKS[ahead].solid) || nx < 30 || nx > this.worldW - 30) cr.dir *= -1;
      else { cr.x = nx; const ny = g.floorNear(nx, cr.y); cr.y = ny > cr.y ? Math.min(ny, cr.y + 300 * dt) : ny; }
      if (Math.abs(cr.x - p.x) < 40 && Math.abs(cr.y - p.y) < 50 && cr.say <= 0) {
        cr.say = 4; cr.dir *= -1;
        Audio.sfx('crumble');
        sc.particles.floatText(cr.x, cr.y - 50, 'Grr! Nibble nibble!', '#E8C8FF');
      }
      cr.say -= dt;
    }
    this.crumblers = this.crumblers.filter(c => c.poof < 1);
    // Puffsheep wander and regrow
    for (const o of this.objects) {
      if (o.type === 'sheep') {
        o.t = (o.t || Math.random() * 9) + dt;
        o.walk = Math.sin(o.t * 0.5 + o.home) > 0.3;
        if (o.walk) {
          const dir = Math.sin(o.t * 0.13 + o.home) > 0 ? 1 : -1;
          const nx = o.x + dir * 18 * dt;
          if (Math.abs(nx - o.home) < (o.roam || 70) && Math.abs(g.surfaceY(nx) - o.y) < 2) { o.x = nx; o.facing = dir; }
        }
        if (o.sheared && (o.regrow -= dt) <= 0) { o.sheared = false; this.scene.particles.burst(o.x, o.y - 24, 10, { type: 'sparkle', color: '#FFFFFF', speed: 100, life: 0.5, size: 5 }); }
      }
      if (o.type === 'plate' && !o.pressed && g.get(this.blocks.col(o.x), o.slot ?? 0)?.startsWith('push')) {
        o.pressed = true;
        g.set(this.blocks.col(o.x), o.slot ?? 0, 'pushDone');
        Audio.sfx('chime'); Audio.sfx('clank');
        this.scene.particles.burst(o.x, o.y - 4, 20, { type: 'sparkle', colors: ['#FFE066', '#7CE8A3'], speed: 180, life: 0.8, size: 7 });
        toast('✅ Click! A pressure plate is pressed!', 'good');
        Events.emit('item:collected', { item: 'plate' });
      }
    }
    // pushing the heavy stones (walk into them)
    const hc = p.hitCell;
    if (hc && g.get(hc.c, hc.r) === 'push' && p.onGround && hc.r === g.row(p.y - 2)) {
      this.pushT += dt;
      if (this.pushT > 0.22) {
        this.pushT = 0;
        const dir = (hc.c + 0.5) * TILE > p.x ? 1 : -1, nc = hc.c + dir;
        if (g.inside(nc, hc.r) && !g.get(nc, hc.r) && !g.get(hc.c, hc.r + 1)?.startsWith?.('push')) {
          let r = hc.r;
          g.set(hc.c, hc.r, null);
          while (r > 0 && !g.get(nc, r - 1)) r--;
          g.set(nc, r, 'push');
          Audio.sfx('thunk');
          this.scene.particles.burst((nc + 0.5) * TILE, G - r * TILE, 8, { color: '#E8D2B0', speed: 90, life: 0.4, size: 5 });
        } else if (!this.bonked) { this.bonked = true; Audio.sfx('bonk'); setTimeout(() => (this.bonked = false), 600); }
      }
    } else this.pushT = 0;
  }

  // ---------- drawing ----------
  drawBackground(ctx, camX, w, h) {
    const n = this.night, th = this.theme;
    const sky = {
      meadow: [['#8FD3FF', '#E8F7FF'], ['#1B1850', '#4B3B8A']],
      caves: [['#2A2038', '#4A3A5A'], ['#2A2038', '#4A3A5A']],
      sky: [['#6EC6FF', '#D8F1FF'], ['#1B1850', '#4B3B8A']],
      ruins: [['#FFB36B', '#FFE3A3'], ['#3B2A5C', '#8F5B8A']],
      fortress: [['#4B3B7A', '#B48AC8'], ['#1B1850', '#4B3B8A']],
    }[th] || [['#8FD3FF', '#E8F7FF'], ['#1B1850', '#4B3B8A']];
    const mix = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const ch = s => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k); return `rgb(${ch(16)},${ch(8)},${ch(0)})`; };
    const grd = ctx.createLinearGradient(0, 0, 0, G);
    grd.addColorStop(0, mix(sky[0][0], sky[1][0], n)); grd.addColorStop(1, mix(sky[0][1], sky[1][1], n));
    ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
    if (th === 'caves') return this.drawCaveBack(ctx, camX, w, h);
    // stars at night
    if (n > 0.05 || th === 'fortress') {
      ctx.fillStyle = '#fff';
      for (const s of this.stars) { ctx.globalAlpha = Math.max(n, th === 'fortress' ? 0.4 : 0) * (0.5 + Math.sin(this.t * 2 + s.p) * 0.4); ell(ctx, s.x * w, s.y * h, s.s, s.s); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    // sun / moon (a square sun: everything is blocky here!)
    const sx = w * 0.8 - camX * 0.02, sy = 90 + n * 10;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(this.t * 0.1);
    ctx.fillStyle = n > 0.5 ? '#F3F0FF' : th === 'ruins' ? '#FFF3A6' : '#FFE680';
    ctx.globalAlpha = 0.35; rr(ctx, -46, -46, 92, 92, 18); ctx.fill(); ctx.globalAlpha = 1;
    rr(ctx, -30, -30, 60, 60, 12); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(74,59,42,.25)'; ctx.stroke();
    ctx.restore();
    // far blocky scenery
    for (const layer of [0, 1]) {
      const k = layer ? 0.35 : 0.15, off = -camX * k;
      for (let i = -1; i < w / 160 + 2; i++) {
        const seed = Math.floor((i * 160 - off) / 160), sx2 = ((off % 160) + 160) % 160 + i * 160 - 160;
        const hh = 60 + ((seed * 73 + layer * 17) % 7) * 18 + layer * 30;
        ctx.globalAlpha = 1;
        if (th === 'sky') { if ((seed + layer) % 3 === 0) { cloud(ctx, sx2 + 40, 200 + layer * 70 + (seed % 3) * 20, 1.2 + layer * 0.4, 0.8); } continue; }
        const col = th === 'ruins' ? (layer ? '#F5C978' : '#FBDDA0') : th === 'fortress' ? (layer ? '#5B4B8A' : '#6E5D9E') : (layer ? '#8ED987' : '#B5E8A8');
        ctx.fillStyle = n > 0 ? mix(col, layer ? '#2E2A5C' : '#3A3570', n * 0.8) : col;
        if (th === 'ruins' && seed % 3 === 0) { for (let st = 0; st < 5; st++) ctx.fillRect(sx2 + st * 14, G - 40 - hh + st * 26 + 40, 160 - st * 28, 26); }
        else if (th === 'fortress' && seed % 2 === 0) { ctx.fillRect(sx2 + 20, G - hh - 80, 70, hh + 80); for (let b = 0; b < 4; b++) ctx.fillRect(sx2 + 20 + b * 20, G - hh - 96, 12, 16); }
        else { for (let st = 0; st < 4; st++) ctx.fillRect(sx2 + st * 10, G - hh + st * 18, 160 - st * 10, hh); }
      }
    }
    // drifting clouds (blocky)
    ctx.fillStyle = n > 0.5 ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.85)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 330 + this.t * 10 - camX * 0.05) % (w + 300)) - 150, cy = 60 + (i % 3) * 40;
      rr(ctx, cx, cy, 120, 26, 10); ctx.fill(); rr(ctx, cx + 26, cy - 18, 60, 24, 10); ctx.fill();
    }
  }

  drawCaveBack(ctx, camX, w, h) {
    const off = -camX * 0.3;
    for (let i = -1; i < w / 80 + 2; i++) for (let j = 0; j < 6; j++) {
      const x = ((off % 80) + 80) % 80 + i * 80 - 80, y = j * 80;
      const seed = (Math.floor((i * 80 - off) / 80) * 7 + j * 13) & 15;
      ctx.fillStyle = seed % 3 ? 'rgba(80,64,100,.5)' : 'rgba(100,84,124,.5)';
      rr(ctx, x + 3, y + 3, 74, 74, 10); ctx.fill();
      if (seed === 5) { ctx.fillStyle = `rgba(140,240,255,${0.4 + Math.sin(this.t * 2 + i) * 0.3})`; ell(ctx, x + 40, y + 40, 4, 4); ctx.fill(); }
    }
  }

  drawGround(ctx, camX, w) {
    const x0 = camX - 40, x1 = camX + w + 40;
    if (this.theme === 'sky') {
      // a soft sea of clouds far below
      for (let i = 0; i < 14; i++) {
        const x = x0 + ((i * 140 - camX * 0.2) % (w + 280) + w + 280) % (w + 280) - 140;
        cloud(ctx, x, G + 70 + Math.sin(this.t + i) * 6, 1.6, 0.9);
      }
      return;
    }
    const top = this.theme === 'ruins' ? 'sand' : this.theme === 'meadow' ? 'grass' : 'rootstone';
    const spr = blockSprite(top), deep = blockSprite('rootstone');
    for (let c = Math.floor(x0 / TILE); c * TILE < x1; c++) {
      ctx.drawImage(spr, c * TILE, G, TILE, TILE);
      ctx.drawImage(deep, c * TILE, G + TILE, TILE, TILE);
      ctx.drawImage(deep, c * TILE, G + TILE * 2, TILE, TILE);
    }
  }

  drawWorld(ctx, camX, w) {
    this.drawGround(ctx, camX, w);
    const g = this.blocks;
    const c0 = Math.max(0, Math.floor(camX / TILE) - 1), c1 = Math.min(g.cols - 1, Math.ceil((camX + w) / TILE) + 1);
    for (let c = c0; c <= c1; c++) for (let r = 0; r < ROWS; r++) {
      const id = g.get(c, r);
      if (!id) continue;
      ctx.drawImage(blockSprite(id), c * TILE, G - (r + 1) * TILE, TILE, TILE);
      if (BLOCKS[id].light && id !== 'lamp') {
        ctx.globalAlpha = 0.25 + Math.sin(this.t * 3 + c) * 0.15; ctx.fillStyle = '#E8FDFF';
        ell(ctx, c * TILE + 20, G - (r + 1) * TILE + 20, 6, 6); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    this.drawBlueprints(ctx);
    // the ordinary world things (signs, people, coins)
    for (const o of this.objects) {
      if (o.x < camX - 200 || o.x > camX + w + 200) continue;
      if ((o.from || o.until || o.task) && o.type !== 'npc' && !this.visible(o)) continue;
      this.drawObject(ctx, o);
    }
    this.drawFlowers(ctx);
    for (const o of this.objects) {
      if (o.taken || !this.visible(o) || o.x < camX - 80 || o.x > camX + w + 80) continue;
      if (o.type === 'npc' && !o.hiddenNow) this.drawNPC(ctx, o);
    }
    this.drawPickups(ctx, camX, w);
    for (const cr of this.crumblers) drawCrumbler(ctx, cr.x, cr.y, cr.t, { facing: cr.dir, poof: cr.poof });
    this.drawEffects(ctx);
  }

  drawPickups(ctx, camX, w) {
    for (const o of this.objects) if (!o.taken && PICKUP_TYPES.has(o.type) && this.visible(o) && o.x > camX - 60 && o.x < camX + w + 60) drawPickup(ctx, o, this.t);
  }

  drawBlueprints(ctx) {
    const act = this.activeBlueprint();
    for (const b of Object.values(this.bps)) {
      if (b !== act && !b.show) continue;
      const g = this.blocks;
      const next = b === act ? this.nextBlueprintCell(b, this.scene.player.x) : null;
      let done = 0;
      for (const k of b.cells) {
        const R = g.rect(k.c, k.r);
        if (blueprintOk(k.ch, g.get(k.c, k.r))) { done++; continue; }
        const want = blueprintWants(k.ch) || (k.ch === 'A' ? 'woolWhite' : k.ch === '*' ? 'planks' : LEGEND[k.ch]);
        ctx.globalAlpha = 0.3 + (k === next ? Math.sin(this.t * 6) * 0.2 + 0.2 : 0);
        if (want) ctx.drawImage(blockSprite(want), R.x, R.y, TILE, TILE);
        ctx.globalAlpha = 1;
        ctx.save(); ctx.setLineDash([5, 5]); ctx.lineDashOffset = -this.t * 20;
        ctx.strokeStyle = k === next ? '#FFE066' : 'rgba(255,255,255,.85)'; ctx.lineWidth = k === next ? 3.5 : 2;
        rr(ctx, R.x + 3, R.y + 3, TILE - 6, TILE - 6, 6); ctx.stroke(); ctx.restore();
      }
      if (b === act) {
        const top = Math.max(...b.cells.map(k => k.r)), mid = b.cells.reduce((a, k) => a + k.c, 0) / b.cells.length;
        text(ctx, `${b.icon || '📐'} ${b.name || 'Blueprint'}  ${done}/${b.cells.length}`, (mid + 0.5) * TILE, G - (top + 1) * TILE - 22, { size: 16, color: '#FFE066', width: 5 });
      }
    }
  }

  drawObject(ctx, o) {
    const t = this.t;
    switch (o.type) {
      case 'workbench': drawWorkbench(ctx, o.x, o.y, t); if (!this.scene.builder?.on) text(ctx, '🔨', o.x, o.y - 66 + Math.sin(t * 3) * 3, { size: 18, stroke: null }); break;
      case 'sheep': drawPuffsheep(ctx, o.x, o.y, t, { facing: o.facing || 1, color: BLOCKS[o.wool || 'woolWhite'].wool, sheared: o.sheared, anim: o.walk ? 'walk' : 'idle', scale: 1.15 }); break;
      case 'mole':
        if (o.taken) break;
        drawRuby(ctx, o.x, o.y, t, { baby: true, facing: -1 });
        text(ctx, 'Help! 🆘', o.x, o.y - 52 + Math.sin(t * 4) * 3, { size: 13, width: 3 });
        break;
      case 'shard': if (!o.taken) drawShard(ctx, o.x, o.y - 50, t, { scale: 1.2 }); break;
      case 'plate':
        ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.fillStyle = o.pressed ? '#7CE8A3' : '#FFC233';
        rr(ctx, o.x - 18, G - (o.slot ?? 0) * TILE - 6, 36, 6, 3); ctx.fill(); ctx.stroke();
        if (!o.pressed) text(ctx, '⬇', o.x, G - ((o.slot ?? 0) + 1) * TILE - 6 + Math.sin(t * 4) * 4, { size: 18, color: '#FFE066', width: 4 });
        break;
      case 'lever':
        ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.fillStyle = '#8F8BAD'; rr(ctx, o.x - 14, o.y - 12, 28, 12, 4); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(o.x, o.y - 10); ctx.lineTo(o.x + 12, o.y - 42); ctx.stroke();
        ctx.fillStyle = '#FF6B6B'; ell(ctx, o.x + 12, o.y - 44, 7, 7); ctx.fill(); ctx.stroke();
        text(ctx, '🔄 reset', o.x, o.y - 62, { size: 12, width: 3 });
        break;
      case 'dark':
        if (!o.lit) { ctx.fillStyle = '#FFF3A6'; for (const s of [-1, 1]) { ell(ctx, o.x + s * 8, o.y - 50 + Math.sin(t * 2) * 2, 3, (t % 3) > 2.9 ? 0.5 : 3); ctx.fill(); } text(ctx, '🏮?', o.x, o.y - 80, { size: 14, width: 3 }); }
        break;
      case 'cart':
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        ctx.fillStyle = '#8F8BAD'; rr(ctx, o.x - 120, o.y - 6, 300, 6, 2); ctx.fill();
        ctx.fillStyle = '#C98E5B'; rr(ctx, o.x - 30, o.y - 42, 60, 30, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4A3B2A'; ell(ctx, o.x - 16, o.y - 10, 7, 7); ctx.fill(); ell(ctx, o.x + 16, o.y - 10, 7, 7); ctx.fill();
        break;
      case 'balloonSpot': if (this.taskI > this.taskIndex(o.after)) drawBalloon(ctx, o.x, o.y, t, { scale: 0.8 }); break;
      case 'marker': break;
      case 'well': {
        ctx.lineWidth = 3; ctx.strokeStyle = OUT;
        ctx.drawImage(blockSprite('cobble'), o.x - 40, o.y - 40, 40, 40); ctx.drawImage(blockSprite('cobble'), o.x, o.y - 40, 40, 40);
        ctx.fillStyle = '#5BC0EB'; rr(ctx, o.x - 34, o.y - 44, 68, 8, 4); ctx.fill();
        ctx.fillStyle = '#B07A4F'; rr(ctx, o.x - 38, o.y - 100, 7, 60, 3); ctx.fill(); ctx.stroke(); rr(ctx, o.x + 31, o.y - 100, 7, 60, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FF8F6B'; ctx.beginPath(); ctx.moveTo(o.x - 50, o.y - 96); ctx.lineTo(o.x, o.y - 124); ctx.lineTo(o.x + 50, o.y - 96); ctx.closePath(); ctx.fill(); ctx.stroke();
        text(ctx, '💧', o.x, o.y - 140 + Math.sin(this.t * 3) * 3, { size: 16, stroke: null });
        break;
      }
      case 'flag': {
        ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.fillStyle = '#8A6142'; rr(ctx, o.x - 3, o.y - 110, 6, 110, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = o.color || '#FF6B8B'; ctx.beginPath(); ctx.moveTo(o.x + 3, o.y - 108); ctx.lineTo(o.x + 44 + Math.sin(this.t * 5) * 4, o.y - 96); ctx.lineTo(o.x + 3, o.y - 82); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (o.label) text(ctx, o.label, o.x, o.y - 124, { size: 14, width: 4 });
        break;
      }
      default: super.drawObject(ctx, o);
    }
  }

  // the dark: caves are dark except near lamps, crystals and you · night darkens the meadow
  drawOverlay(ctx, camX, w, h) {
    const d = this.dark;
    if (d < 0.02) return;
    const cv = this.lightCv;
    if (cv.width !== Math.ceil(w) || cv.height !== Math.ceil(h)) { cv.width = Math.ceil(w); cv.height = Math.ceil(h); }
    const L = cv.getContext('2d');
    L.globalCompositeOperation = 'source-over';
    L.clearRect(0, 0, cv.width, cv.height);
    L.fillStyle = this.theme === 'caves' ? `rgba(14,8,26,${d})` : `rgba(16,14,48,${d})`;
    L.fillRect(0, 0, cv.width, cv.height);
    L.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, k = 1) => {
      const g = L.createRadialGradient(x, y, r * 0.15, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      L.fillStyle = g; L.beginPath(); L.arc(x, y, r, 0, Math.PI * 2); L.fill();
    };
    const p = this.scene.player;
    const glow = Pets.perk === 'light' ? 230 : 140;
    hole(p.x - camX, p.y - 40, glow);
    const grid = this.blocks;
    const c0 = Math.max(0, Math.floor(camX / TILE) - 4), c1 = Math.min(grid.cols - 1, Math.ceil((camX + w) / TILE) + 4);
    for (let c = c0; c <= c1; c++) for (let r = 0; r < ROWS; r++) {
      const id = grid.get(c, r);
      const lt = id && BLOCKS[id].light;
      if (lt) hole(c * TILE + 20 - camX, G - (r + 0.5) * TILE, lt * (0.95 + Math.sin(this.t * 3 + c) * 0.05));
    }
    for (const o of this.objects) if ((o.light || o.type === 'shard') && !o.taken && this.visible(o)) hole(o.x - camX, o.y - 50, o.light || 120);
    if (this.scene.mini?.lights) for (const l of this.scene.mini.lights()) hole(l.x - camX, l.y, l.r);
    L.globalCompositeOperation = 'source-over';
    ctx.drawImage(cv, 0, 0, w, h);
    void star; void Save;
  }
}
