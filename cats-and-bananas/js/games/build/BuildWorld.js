import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { TILE, ROWS } from '../../systems/Blocks.js';
import { BlockWorld } from '../story/world/BlockWorld.js';
import { G } from '../story/world/BaseWorld.js';

// 🧱 The My Build World map: BlockWorld plus forest trees you can walk past, a lake, treasure chests,
// a day/night sky run by the survival clock, and banana zombies + lost pets (drawn by scene.survival).
// Only the build sandbox uses this class, so Story mode's BlockWorld is untouched.
export class BuildWorld extends BlockWorld {
  constructor(scene, level) {
    super(scene, level);
    this.trunks();
    this.creativeHelper = true;          // the 📐 Starter House plan picks the right block for you
    this.lakes = this.objects.filter(o => o.type === 'lake');
  }

  // forest trees get see-through trunks so the woods are easy to walk through
  trunks() {
    const g = this.blocks;
    for (const tr of this.level.trees || []) {
      if (!tr.trunk) continue;
      for (let r = 0; r < ROWS; r++) if (g.get(tr.col, r) === 'log') g.set(tr.col, r, 'trunk');
    }
  }

  // build the whole map again from scratch (🧹 Clear my world)
  generate() {
    const g = this.blocks, L = this.level;
    g.cells.fill(null); g.version++;
    for (const T of L.terrain) for (let c = T.from; c < Math.min(g.cols, T.to); c++) for (let r = 0; r < T.h; r++) g.set(c, r, r === T.h - 1 ? T.top : T.fill);
    for (const tr of L.trees) this.plantTree(tr.col, tr.h, tr.base);
    for (const a of L.art || []) g.stamp(a.col, a.row, a.lines);
    this.trunks();
  }

  get sv() { return this.scene.survival; }

  // ---------- the 📐 Starter House plan ----------
  activeBlueprint() {
    const b = this.bps.starter, s = this.sv?.s;
    if (!b || !s?.plan || this.blueprintDone('starter')) return null;
    return b;
  }

  // ---------- taps, beds, chests ----------
  onTap(wx, wy) {
    if (this.sv?.onTap(wx, wy)) return true;
    return super.onTap(wx, wy);
  }
  sleep() { this.sv?.sleep(); }
  onBlockPlaced(c, r, id) {
    super.onBlockPlaced(c, r, id);
    if (id === 'bed') this.sv?.bedPlaced(c, r);
  }
  interact(p) {
    super.interact(p);
    for (const o of this.objects) {
      if (o.type !== 'chest' || o.open || Math.abs(p.x - o.x) > 46 || Math.abs(p.y - o.y) > 60) continue;
      o.open = true; o.openT = 0;
      this.sv?.chestOpened(o);
    }
  }

  update(dt) {
    this.crumbleT = 1e9;                 // no Crumblers here: the night has banana zombies instead
    super.update(dt);
    const sv = this.sv;
    this.night = sv ? sv.clock.dark : 0;
    for (const o of this.objects) if (o.type === 'chest' && o.open) o.openT = (o.openT || 0) + dt;
  }

  // ---------- drawing ----------
  drawWorld(ctx, camX, w) {
    super.drawWorld(ctx, camX, w);
    for (const L of this.lakes) if (L.x + L.w / 2 > camX - 40 && L.x - L.w / 2 < camX + w + 40) this.drawLake(ctx, L);
    // the starter plan's name tag
    const b = this.activeBlueprint();
    if (b) text(ctx, '📐 Starter House plan: tap the ghost blocks!', (b.col + 3.5) * TILE, G - 4 * TILE - 50, { size: 13, color: '#FFE066', width: 4 });
    this.sv?.drawWorld(ctx, camX, w);
  }

  drawFront(ctx, camX, w) {
    super.drawFront?.(ctx, camX, w);
    this.sv?.drawFront(ctx);
  }

  drawLake(ctx, L) {
    const x0 = L.x - L.w / 2, x1 = L.x + L.w / 2, t = this.t;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, G - 8);
    for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, G - 10 + Math.sin(t * 2 + x * 0.05) * 3);
    ctx.lineTo(x1, G + 6); ctx.quadraticCurveTo(L.x, G + 70, x0, G + 6); ctx.closePath();
    const gr = ctx.createLinearGradient(0, G - 12, 0, G + 60);
    gr.addColorStop(0, '#8FDBFF'); gr.addColorStop(1, '#3F8FD8');
    ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.globalAlpha = 0.7; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) { const x = x0 + 60 + ((i * 113 + t * 14) % (L.w - 120)); ctx.beginPath(); ctx.moveTo(x, G + 8 + (i % 3) * 10); ctx.lineTo(x + 26, G + 8 + (i % 3) * 10); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // a little duck 🦆
    const dx = L.x + Math.sin(t * 0.3) * (L.w * 0.35), dy = G - 6 + Math.sin(t * 2) * 2;
    ctx.fillStyle = '#FFE066'; ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
    ell(ctx, dx, dy - 6, 13, 8); ctx.fill(); ctx.stroke(); ell(ctx, dx + 9, dy - 18, 7, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF9F43'; ctx.beginPath(); ctx.moveTo(dx + 15, dy - 19); ctx.lineTo(dx + 22, dy - 17); ctx.lineTo(dx + 15, dy - 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = OUT; ell(ctx, dx + 11, dy - 20, 1.5, 1.5); ctx.fill();
    ctx.restore();
  }

  drawObject(ctx, o) {
    if (o.type === 'lake') return;
    if (o.type === 'chest') return this.drawChest(ctx, o);
    super.drawObject(ctx, o);
  }

  drawChest(ctx, o) {
    const x = o.x, y = o.y, t = this.t, open = o.open;
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = OUT;
    if (open) {
      // a golden glow out of the open lid
      const k = Math.max(0, 1 - (o.openT || 0) / 3);
      if (k > 0) { const g = ctx.createRadialGradient(x, y - 30, 4, x, y - 30, 70); g.addColorStop(0, `rgba(255,230,120,${0.8 * k})`); g.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = g; ell(ctx, x, y - 30, 70, 70); ctx.fill(); }
    }
    ctx.fillStyle = '#B9783F'; rr(ctx, x - 24, y - 30, 48, 30, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFC233'; rr(ctx, x - 24, y - 20, 48, 5, 2); ctx.fill();
    if (open) { ctx.fillStyle = '#8A5A2E'; rr(ctx, x - 24, y - 52, 48, 16, 6); ctx.fill(); ctx.stroke(); }
    else {
      ctx.fillStyle = '#C98E5B'; ctx.beginPath(); ctx.moveTo(x - 24, y - 30); ctx.quadraticCurveTo(x, y - 52, x + 24, y - 30); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFC233'; rr(ctx, x - 5, y - 34, 10, 12, 3); ctx.fill(); ctx.stroke();
      text(ctx, '🎁', x, y - 66 + Math.sin(t * 3) * 4, { size: 18, stroke: null });
    }
    ctx.restore();
  }
}
