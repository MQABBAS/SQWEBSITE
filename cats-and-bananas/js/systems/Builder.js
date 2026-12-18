import { FAST } from '../config.js';
import { Input } from '../core/Input.js';
import { Audio } from '../core/Audio.js';
import { Events } from '../core/EventBus.js';
import { Save } from '../core/Save.js';
import { OUTLINE as OUT, text } from '../core/Renderer.js';
import { BLOCKS, BLOCK_ORDER, TILE, TOOLS, blockSprite, blueprintPick, blueprintOk } from './Blocks.js';
import { Economy } from './EconomySystem.js';
import { Pets } from './PetSystem.js';
import { el } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { openWorkbench } from '../ui/Workbench.js';

const REACH = TILE * 5.5;

// 🧱 Build mode: tap a spot to place the block you picked, or pick ⛏️ and tap a block to break it.
// Used by the Chapter 3 levels and by "My Build World" (creative = endless blocks).
export class Builder {
  constructor(scene, { creative = false } = {}) {
    this.scene = scene;
    this.creative = creative;
    this.on = false;
    this.sel = 'pick';
    this.breaking = null;          // { c, r, id, t, need }
    this.hover = null;
    this.key = '';
    this.mount();
  }

  get grid() { return this.scene.world.blocks; }
  inv() { return (Save.data.blocks ||= {}); }
  count(id) { return this.creative ? 99 : (this.inv()[id] || 0); }
  give(id, n = 1) { if (this.creative) return; this.inv()[id] = (this.inv()[id] || 0) + n; }
  take(id) { if (this.creative) return; this.inv()[id] = Math.max(0, (this.inv()[id] || 0) - 1); }
  toolSpeed() {
    const t = Save.data.tools || {};
    return t.stonePick ? TOOLS.stonePick.speed : t.woodPick ? TOOLS.woodPick.speed : 1;
  }
  tier() { const t = Save.data.tools || {}; return t.stonePick ? 2 : t.woodPick ? 1 : 0; }
  // 🍌 the Banana Bat (My Build World only): your best one, or null
  bat() { const t = Save.data.tools || {}; return this.scene.survival ? (t.goldBat ? 'goldBat' : t.bananaBat ? 'bananaBat' : null) : null; }

  // ---------- the bar at the bottom ----------
  mount() {
    const hud = document.getElementById('hud');
    this.node = el(`<div id="buildbar"><button id="btn-build" class="act build" aria-label="Build mode">🧱<small>BUILD</small></button>
      <button id="btn-blocks" class="blk-chip hidden" aria-label="Choose a block" aria-expanded="false"><canvas width="56" height="56"></canvas><span class="tool"></span><small>blocks ▸</small></button>
      <div class="hotbar hidden" role="dialog" aria-label="Blocks"></div>
      <button id="btn-craft" class="ctx hidden">🔨 Craft</button><button id="btn-sleep" class="ctx hidden">🛏️ Sleep</button></div>`);
    hud.appendChild(this.node);
    this.bar = this.node.querySelector('.hotbar');
    this.chip = this.node.querySelector('#btn-blocks');
    this.node.querySelector('#btn-build').onclick = e => { e.stopPropagation(); this.toggle(); };
    this.chip.onclick = e => { e.stopPropagation(); Audio.sfx('click'); this.openDrawer(!this.drawerOpen); };
    this.node.querySelector('#btn-craft').onclick = e => { e.stopPropagation(); this.craft(); };
    this.node.querySelector('#btn-sleep').onclick = e => { e.stopPropagation(); this.scene.world.sleep?.(); };
    this.bar.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target.closest('[data-close]')) { Audio.sfx('boop'); this.openDrawer(false); return; }
      if (e.target.closest('[data-pin]')) { Save.data.buildPin = !Save.data.buildPin; Save.write(); Audio.sfx('click'); this.render(true); return; }
      const b = e.target.closest('[data-id]');
      if (b) this.select(b.dataset.id);
    });
    this.bar.addEventListener('pointerdown', e => e.stopPropagation());
    this.render(true);
  }

  destroy() { this.node?.remove(); }

  toggle(v = !this.on) {
    this.on = v;
    this.breaking = null;
    Audio.sfx(v ? 'pop' : 'boop');
    this.node.querySelector('#btn-build').classList.toggle('on', v);
    this.chip.classList.toggle('hidden', !v);
    // the block drawer opens by itself the first time, or always if you pinned it open
    const first = v && !Save.data.buildTip;
    this.openDrawer(v && (first || !!Save.data.buildPin), true);
    this.scene.onBuildToggle?.(v);
    if (first) { Save.data.buildTip = true; Save.write(); toast('🧱 Pick a block, then tap a spot to build! The drawer folds away: tap the block button to open it again.', 'gold'); }
    this.render(true);
  }

  // 🎨 the block drawer: slides in from the right, folds away so it never covers the ground
  openDrawer(v, quiet = false) {
    this.drawerOpen = v;
    this.bar.classList.toggle('hidden', !v);
    this.chip.classList.toggle('open', v);
    this.chip.setAttribute('aria-expanded', String(v));
    if (!quiet && v) Audio.sfx('pop');
    this.render(true);
  }

  select(id) {
    this.sel = id;
    this.userPicked = true;
    this.breaking = null;
    Audio.sfx('click');
    if (!this.on) this.toggle(true);
    if (this.drawerOpen && !Save.data.buildPin) this.openDrawer(false, true);
    this.render(true);
  }

  items() {
    const list = BLOCK_ORDER.filter(id => this.creative || this.count(id) > 0);
    for (const id of Object.keys(this.inv())) if (!list.includes(id) && BLOCKS[id] && this.count(id) > 0) list.push(id);
    return list;
  }

  render(force) {
    const list = this.items();
    const bat = this.bat();
    if (this.sel === 'bat' && !bat) this.sel = 'pick';
    const key = this.sel + '|' + bat + '|' + !!Save.data.buildPin + '|' + list.map(id => id + (this.creative ? '' : this.count(id))).join(',');
    if (!force && key === this.key) return;
    this.key = key;
    if (this.sel !== 'pick' && this.sel !== 'bat' && !list.includes(this.sel)) this.sel = list[0] || 'pick';
    const pickIcon = this.tier() ? '⛏️' : '✊';
    const pin = !!Save.data.buildPin;
    this.bar.innerHTML = `<div class="blk-head"><b>Blocks</b><button class="blk-hb ${pin ? 'on' : ''}" data-pin aria-pressed="${pin}" title="${pin ? 'Pinned open' : 'Pin it open'}" aria-label="Keep the drawer open">📌</button><button class="blk-hb" data-close aria-label="Close the drawer">✕</button></div><div class="blk-grid"><button class="slot ${this.sel === 'pick' ? 'sel' : ''}" data-id="pick" aria-label="Break"><span class="tool">${pickIcon}</span><small>break</small></button>` +
      (bat ? `<button class="slot ${this.sel === 'bat' ? 'sel' : ''}" data-id="bat" aria-label="${TOOLS[bat].name}"><span class="tool">${TOOLS[bat].icon}</span><small>bat</small></button>` : '') +
      list.map(id => `<button class="slot ${this.sel === id ? 'sel' : ''}" data-id="${id}" aria-label="${BLOCKS[id].name}"><canvas width="56" height="56"></canvas>${this.creative ? '' : `<b>${this.count(id)}</b>`}</button>`).join('') + '</div>';
    this.bar.querySelectorAll('canvas').forEach((c, i) => c.getContext('2d').drawImage(blockSprite(list[i]), 0, 0, 56, 56));
    if (this.drawerOpen) this.bar.querySelector('.sel')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    // the button shows what you are holding
    const cc = this.chip.querySelector('canvas'), ct = this.chip.querySelector('.tool'), c2 = cc.getContext('2d');
    c2.clearRect(0, 0, 56, 56);
    if (this.sel === 'pick' || this.sel === 'bat') { cc.style.display = 'none'; ct.textContent = this.sel === 'bat' ? TOOLS[bat].icon : pickIcon; }
    else { cc.style.display = ''; ct.textContent = ''; c2.drawImage(blockSprite(this.sel), 0, 0, 56, 56); }
    this.chip.title = this.sel === 'pick' ? 'Break' : this.sel === 'bat' ? TOOLS[bat].name : BLOCKS[this.sel].name;
    this.scene.survival?.renderHud(true);
  }

  // ---------- taps ----------
  tap(wx, wy, alt = false) {
    const g = this.grid, p = this.scene.player;
    if (this.sel === 'bat' && !alt) { this.scene.survival?.strike(); return true; }   // 🍌 Banana Strike!
    const c = g.col(wx), r = g.row(wy);
    if (!g.inside(c, r)) return false;
    const cx = (c + 0.5) * TILE, cy = g.rect(c, r).y + TILE / 2;
    if (Math.hypot(cx - p.x, cy - (p.y - 40)) > REACH && !this.creativeFar) {
      toast('Too far away! Walk a bit closer 👣');
      Audio.sfx('oops');
      return true;
    }
    const id = g.get(c, r);
    if (alt || this.sel === 'pick') {
      if (id) this.startBreak(c, r, id);
      return true;
    }
    // ✨ blueprint helper: tapping a ghost spot uses the right block for THAT spot,
    // and tapping a wrong block in the blueprint swaps it for the right one
    const bp = (!this.creative || this.scene.world.creativeHelper) && this.scene.world.activeBlueprint?.();
    const cell = bp && bp.cells.find(k => k.c === c && k.r === r);
    if (cell && !blueprintOk(cell.ch, id)) {
      const want = blueprintPick(cell.ch, this.inv());
      if (!blueprintOk(cell.ch, this.sel) && want && this.count(want) > 0) { this.sel = want; this.userPicked = false; this.render(true); }
      if (id && blueprintOk(cell.ch, this.sel) && !BLOCKS[id]?.unbreakable && !BLOCKS[id]?.push) {
        g.set(c, r, null);
        this.place(c, r);
        if (g.get(c, r)) { this.give(BLOCKS[id]?.drop || id); toast('🔁 Swapped for the right block!', 'good'); }
        else g.set(c, r, id);
        return true;
      }
    }
    if (id) {
      // tapped a block while holding a block: build on top of it instead (handy for towers)
      if (!g.get(c, r + 1) && g.inside(c, r + 1)) return this.place(c, r + 1), true;
      toast('That spot is full. Pick ⛏️ to break it.');
      return true;
    }
    this.place(c, r);
    return true;
  }

  place(c, r) {
    const g = this.grid, sc = this.scene, id = this.sel;
    if (id === 'pick' || !BLOCKS[id]) return;
    if (this.count(id) <= 0) { toast(`No ${BLOCKS[id].name} left!`, 'bad'); Audio.sfx('oops'); return; }
    if (BLOCKS[id].solid) {
      const bodies = [sc.player, ...(sc.blockBodies?.() || [])];
      if (bodies.some(b => g.overlaps(c, r, b))) { toast("Can't build inside someone! 🙈"); Audio.sfx('oops'); return; }
    }
    if (sc.world.canPlace && !sc.world.canPlace(c, r, id)) return;
    g.set(c, r, id);
    g.placed.add(r * g.cols + c);
    this.userPicked = false;
    if (!(Pets.perk === 'builder' && Math.random() < 0.25)) this.take(id);
    else sc.particles.floatText((c + 0.5) * TILE, g.rect(c, r).y - 8, 'Free! 🪨', '#FFE066');
    sc.player.doAction('build', 0.25);
    sc.player.facing = (c + 0.5) * TILE >= sc.player.x ? 1 : -1;
    Audio.sfx('thunk');
    const R = g.rect(c, r);
    sc.particles.burst(R.x + TILE / 2, R.y + TILE / 2, 8, { type: 'sparkle', colors: ['#FFF3A6', '#FFFFFF'], speed: 120, life: 0.4, size: 5 });
    sc.world.onBlockPlaced?.(c, r, id);
    Events.emit('block:placed', { id, c, r });
    if (!this.creative) Save.write();
    this.render();
  }

  startBreak(c, r, id) {
    const B = BLOCKS[id];
    if (!B) return;
    if (B.unbreakable) { toast(B.push ? 'Too heavy to break. Walk into it to PUSH it! 💪' : 'This one is unbreakable!'); Audio.sfx('bonk'); return; }
    const need = B.pick === 'stone' ? 2 : B.pick === 'wood' ? 1 : 0;
    if (this.tier() < need && !this.creative) {
      toast(need === 2 ? '⛏️ You need a STONE pickaxe for this! Craft one at a 🔨 Workbench.' : '⛏️ You need a pickaxe to break stone! Craft one at a 🔨 Workbench.', 'bad');
      Audio.sfx('bonk');
      return;
    }
    let t = (B.hard || 0.3) / (B.pick || id === 'log' ? this.toolSpeed() : 1);
    if (Pets.perk === 'mine') t /= 1.6;
    if (this.creative) t = 0.08;
    if (FAST) t *= 0.4;
    this.breaking = { c, r, id, t: 0, need: Math.max(0.06, t) };
  }

  finishBreak() {
    const b = this.breaking, g = this.grid, sc = this.scene;
    this.breaking = null;
    if (g.get(b.c, b.r) !== b.id) return;
    const B = BLOCKS[b.id];
    g.set(b.c, b.r, null);
    g.placed.delete(b.r * g.cols + b.c);
    const R = g.rect(b.c, b.r);
    const drop = B.drop || b.id;
    this.give(drop);
    Audio.sfx(B.pick ? 'tink' : b.id === 'log' ? 'chop' : 'crunch');
    const col = B.wool || { grass: '#7FD17A', dirt: '#C98E5B', log: '#B07A4F', leaves: '#5DBB63', planks: '#E7B57A', sand: '#FFE3A3', crystalOre: '#8CF0FF', bananaOre: '#FFE066' }[b.id] || '#B8B4C8';
    sc.particles.burst(R.x + TILE / 2, R.y + TILE / 2, 14, { colors: [col, '#FFFFFF'], speed: 180, up: 80, g: 600, life: 0.6, size: 6 });
    if (!this.creative) sc.particles.floatText(R.x + TILE / 2, R.y, `+1 ${BLOCKS[drop]?.icon || ''}`, '#FFF3A6');
    if (B.coins && !this.creative) { Economy.add(B.coins); sc.particles.floatText(R.x + TILE / 2, R.y - 22, `+${B.coins} 🪙`, '#FFE066'); Audio.sfx('coin'); }
    if (b.id === 'leaves' && !this.creative && Math.random() < 0.15) { Save.data.inventory.banana++; toast('🍌 A banana fell out of the leaves!', 'good'); }
    sc.world.onBlockBroken?.(b.c, b.r, b.id);
    Events.emit('block:broken', { id: b.id, c: b.c, r: b.r });
    if (!this.creative) Events.emit('block:gathered', { id: drop, from: b.id });
    if (!this.creative) Save.write();
    this.render();
  }

  craft() {
    const sc = this.scene;
    sc.paused = true; Input.releaseAll();
    openWorkbench(() => { sc.paused = false; this.render(true); }, { creative: this.creative });
  }

  // ---------- every frame ----------
  update(dt) {
    const sc = this.scene, p = sc.player;
    if (Input.consume('build')) this.toggle();
    if (Input.consume('slot0')) this.select('pick');
    for (let k = 1; k <= 9; k++) if (Input.consume('slot' + k)) { const id = this.items()[k - 1]; if (id) this.select(id); }
    // the blueprint helper picks the right block for you
    const bp = sc.world.activeBlueprint?.();
    if (bp && this.on && (this.sel !== 'pick' || !this.userPicked) && !this.creative) {
      const next = sc.world.nextBlueprintCell?.(bp, p.x);
      if (next) {
        const want = blueprintPick(next.ch, this.inv());
        if (want && this.count(want) > 0 && this.sel !== want && !this.userPicked) { this.sel = want; this.render(true); }
      }
    }
    const b = this.breaking;
    if (b) {
      const R = this.grid.rect(b.c, b.r);
      if (Math.hypot(R.x + TILE / 2 - p.x, R.y + TILE / 2 - (p.y - 40)) > REACH + 20 && !this.creativeFar) this.breaking = null;
      else {
        b.t += dt;
        p.facing = R.x + TILE / 2 >= p.x ? 1 : -1;
        p.doAction('mine', 0.15);
        if (Math.random() < dt * 14) sc.particles.add({ type: 'dot', x: R.x + Math.random() * TILE, y: R.y + Math.random() * TILE, vx: (Math.random() - 0.5) * 80, vy: -40, life: 0.4, size: 3, color: 'rgba(255,255,255,.8)' });
        if (Math.random() < dt * 5) Audio.sfx('tap');
        if (b.t >= b.need) this.finishBreak();
      }
    }
    // the little context buttons
    const W = sc.world;
    this.node.querySelector('#btn-craft').classList.toggle('hidden', !W.nearWorkbench?.(p));
    this.node.querySelector('#btn-sleep').classList.toggle('hidden', !W.nearBed?.(p));
    this.render();
  }

  drawWorld(ctx) {
    const b = this.breaking;
    if (b) {
      const R = this.grid.rect(b.c, b.r), k = b.t / b.need;
      ctx.save(); ctx.strokeStyle = 'rgba(74,59,42,.85)'; ctx.lineWidth = 2.5;
      const cx = R.x + TILE / 2, cy = R.y + TILE / 2;
      const n = 2 + Math.floor(k * 6);
      for (let i = 0; i < n; i++) {
        const a = i * 2.39;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 9 * (1 + k), cy + Math.sin(a) * 9 * (1 + k)); ctx.lineTo(cx + Math.cos(a + 0.4) * 17 * (0.6 + k), cy + Math.sin(a + 0.4) * 17 * (0.6 + k)); ctx.stroke();
      }
      ctx.restore();
    }
    if (!this.on) return;
    // show how far you can reach
    const p = this.scene.player;
    ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = '#FFFFFF'; ctx.setLineDash([6, 10]); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y - 40, REACH, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    const sel = this.sel === 'pick' ? null : this.sel;
    const bat = sel === 'bat' && this.bat();
    if (bat) { text(ctx, `${TOOLS[bat].icon} ${TOOLS[bat].name}`, p.x, p.y - 108, { size: 13, color: '#FFF3A6', width: 4 }); return; }
    text(ctx, sel ? `${BLOCKS[sel].icon} ${BLOCKS[sel].name}` : (this.tier() ? '⛏️ Break' : '✊ Break'), p.x, p.y - 108, { size: 13, color: '#FFF3A6', width: 4 });
    void OUT;
  }
}
