// 🦕 Dinosaur Dig: a museum with six empty stands. Pick a dig site, clear the dirt with the pick
// (fast, but it cracks bones) and the brush (slow and safe), find every fossil bone, then build
// the skeleton on its stand. Finish one dinosaur to open the next dig.
import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star } from '../../core/Renderer.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import * as D from './Dino.js';
import { drawBone, drawBody } from './DinoArt.js';

const DIRT = ['#E9C98F', '#C9955A', '#9C6B3F', '#7A4E2D'];

export class DinoScene extends Scene {
  get s() { const d = Save.data.games.dino ||= D.newState(); if (this.fixed !== d) { D.fix(d); this.fixed = d; } return d; }
  get little() { return AgeMode.is('little'); }
  get pro() { return AgeMode.is('pro'); }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('dino');
    this.fx = []; this.mode = 'hall'; this.tool = 'brush';
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove);
    addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.onKey = e => { if (e.key === 'Escape' && !e.repeat) { const ov = document.querySelector('#screens .overlay:not(.closing)'); if (ov) ov.querySelector('[data-x]')?.click(); else this.backBtn(); } };
    addEventListener('keydown', this.onKey);
    this.buildHud();
    setTimeout(() => { if (!this.exited && !this.s.digs) toast('🦕 Welcome to the Dino Museum! Tap the first stand to start digging.', 'good'); }, 500);
  }
  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove);
    removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove(); Save.write(); UI.clear();
  }
  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 4 }); }
  backBtn() { if (this.mode === 'hall') return this.back(); Audio.sfx('boop'); this.mode = 'hall'; this.site = null; this.buildHud(); }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  pt(e) { return this.game.toVirtual(e.clientX, e.clientY); }
  get dino() { return D.DINOS.find(d => d.id === this.site?.dino); }

  // ---------- layout ----------
  stand(i) { const { w, h } = this.game.view, cw = w * 0.29, ch = (h - 150) / 2; return { x: w * 0.06 + (i % 3) * (cw + w * 0.03), y: 92 + Math.floor(i / 3) * (ch + 8), w: cw, h: ch - 8 }; }
  get grid() { const { w, h } = this.game.view, cell = Math.floor(Math.min(w * 0.86 / D.COLS, (h - 190) / D.ROWS)); return { x: (w - cell * D.COLS) / 2, y: 96, cell }; }
  cellAt(p) { const G = this.grid, cx = Math.floor((p.x - G.x) / G.cell), cy = Math.floor((p.y - G.y) / G.cell); return cx < 0 || cy < 0 || cx >= D.COLS || cy >= D.ROWS ? -1 : cy * D.COLS + cx; }
  get B() { const { w, h } = this.game.view; return Math.min(1.7, w / 560, (h - 170) / 230); }
  get C() { const { w, h } = this.game.view; return { x: w * 0.5, y: h - 96 }; }

  // ---------- flow ----------
  startDig(i) {
    if (!D.isOpen(this.s, i)) { Audio.sfx('oops'); toast(`🔒 Finish the ${D.DINOS[i - 1].name} first!`, 'bad'); return; }
    this.site = D.makeSite(D.DINOS[i].id, (this.s.seed++) * 7 + i, this.pro ? 3 : 2); Save.write();
    this.mode = 'dig'; this.tool = 'pick'; Audio.sfx('crunch');
    this.buildHud();
    toast(`⛏️ Dig for the ${D.DINOS[i].name}! The pick is fast, but use the brush when bones peek through.`, 'good');
  }
  startBuild() {
    this.mode = 'build'; Audio.sfx('open');
    const { w, h } = this.game.view, bones = this.dino.bones;
    this.loose = bones.map((b, k) => { const side = k % 2, row = Math.floor(k / 2); return { b, x: side ? w * 0.9 : w * 0.1, y: 120 + row * Math.min(90, (h - 210) / 3), home: null, placed: false, crack: this.site.bones.find(x => x.id === b.id).cracked }; });
    this.loose.forEach(l => { l.home = { x: l.x, y: l.y }; });
    this.alive = 0; this.buildHud();
  }
  done() {
    const r = D.finish(this.s, this.site); Economy.add(r.coins); Save.write();
    Audio.sfx('fanfare');
    const d = this.dino, row = [1, 2, 3].map(i => `<span style="opacity:${i <= r.stars ? 1 : 0.25}">⭐</span>`).join('');
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:440px"><h2>🦕 Meet ${esc(d.nick)} the ${esc(d.name)}!</h2>
      <div style="font-size:38px">${row}</div>
      <p>💡 ${esc(d.fact)}</p>
      <p>🪙 <b>+${r.coins}</b> coins</p>
      ${this.site.cracks ? `<p class="muted">${this.site.cracks} crack${this.site.cracks > 1 ? 's' : ''}. Tip: when a bone peeks through, use the brush 🖌️ instead of the pick.</p>` : '<p>Not a single crack, careful digger! 🏆</p>'}
      ${r.unlocked ? `<p>🎉 New dig site: <b>${esc(r.unlocked)}</b></p>` : ''}
      <div class="spacer"></div><button class="btn green" data-x>🏛️ Back to the museum</button></div></div>`);
    node.querySelector('[data-x]').onclick = () => { UI.close(node); Audio.sfx('boop'); this.mode = 'hall'; this.site = null; this.buildHud(); };
    UI.overlay(node);
  }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    const s = this.s, m = this.mode;
    let bar = '';
    if (m === 'dig') bar = `<button class="gd-b bk-b ${this.tool === 'pick' ? 'on' : ''}" data-tool="pick">⛏️<span>Pick</span></button><button class="gd-b bk-b ${this.tool === 'brush' ? 'on' : ''}" data-tool="brush">🖌️<span>Brush</span></button>`
      + (D.allFound(this.site) ? '<button class="gd-b bk-b bk-big bk-ok bk-glow" data-a="build">🏛️<span>Build it!</span></button>' : '');
    this.hudNode = el(`<div class="gd-hud bk-hud dn-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(m === 'hall' ? backLabel(this.data.from || 'hub', 'Back to the ') : 'Back to the museum')}">⬅</button>
        <span class="gd-pill gd-coins">🪙 <b>${Save.data.coins.toLocaleString('en-GB')}</b></span>
        <span class="gd-pill dn-count">${m === 'hall' ? `🦕 ${D.doneCount(s)}/${D.DINOS.length}` : `🦴 ${this.site.bones.filter(b => b.found).length}/${this.site.bones.length}`}</span>
        ${m !== 'hall' ? `<span class="gd-pill">💥 ${this.site.cracks}</span>` : ''}
        <span class="grow"></span>
      </div>
      <div class="vt-bar bk-bar">${bar}</div>
      <div class="gd-hint vt-hint bk-hint">${esc(this.hint())}</div>
    </div>`);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tool) { this.tool = b.dataset.tool; Audio.sfx('click'); return this.buildHud(); }
      ({ back: () => this.backBtn(), build: () => this.startBuild() })[b.dataset.a]?.();
    });
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  hint() {
    if (this.mode === 'hall') return 'Tap a stand to dig up its dinosaur 🦴';
    if (this.mode === 'dig') return D.allFound(this.site) ? '🎉 All the bones are out! Build the skeleton' : this.tool === 'pick' ? '⛏️ Tap to dig and smash rocks. Careful near bones!' : '🖌️ Rub the dirt away gently';
    return 'Drag each bone to its place on the stand';
  }
  refresh() { const n = this.hudNode; if (!n) return; const c = n.querySelector('.dn-count'); if (c && this.site) c.textContent = `🦴 ${this.site.bones.filter(b => b.found).length}/${this.site.bones.length}`; }

  // ---------- pointer ----------
  down(e) {
    if (this.blocked()) return;
    Audio.unlock();
    const p = this.pt(e); this.last = p; this.dragging = true;
    if (this.mode === 'hall') { for (let i = 0; i < D.DINOS.length; i++) { const r = this.stand(i); if (p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h) return this.startDig(i); } return; }
    if (this.mode === 'dig') {
      const i = this.cellAt(p); if (i < 0) return;
      if (this.tool === 'pick') this.doPick(i);
      else this.doBrush(i, 0.2);
      return;
    }
    if (this.mode === 'build' && !this.alive) {
      const B = this.B; let best = null, bd = 1e9;
      for (const l of this.loose) { if (l.placed) continue; const d = Math.hypot(l.x - p.x, l.y - p.y); if (d < Math.max(40, l.b.w * B * 0.35) && d < bd) { bd = d; best = l; } }
      if (best) { this.held = best; Audio.sfx('pop'); }
    }
  }
  move(e) {
    const p = this.pt(e), prev = this.last || p; this.last = p;
    if (!this.dragging) return;
    if (this.mode === 'dig' && this.tool === 'brush') {
      const i = this.cellAt(p), d = Math.hypot(p.x - prev.x, p.y - prev.y);
      if (i >= 0) this.doBrush(i, d / (this.grid.cell * (this.little ? 1.4 : 2.4)));
    }
    if (this.mode === 'build' && this.held) { this.held.x = p.x; this.held.y = p.y; }
  }
  up() {
    this.dragging = false;
    const l = this.held; if (!l) return; this.held = null;
    const C = this.C, B = this.B, tol = this.little ? 70 : this.pro ? 28 : 44;
    if (D.fits(l.b, (l.x - C.x) / B, (l.y - C.y) / B, tol)) {
      l.placed = true; l.x = C.x + l.b.x * B; l.y = C.y + l.b.y * B; Audio.sfx('thunk'); this.spark(l.x, l.y, '#FFF6A6');
      if (this.loose.every(x => x.placed)) { this.alive = 0.01; Audio.sfx('roar'); setTimeout(() => !this.exited && this.done(), 2600); }
    } else { Audio.sfx('boop'); l.x = l.home.x; l.y = l.home.y; if (!this.little) toast('🤔 Not quite there. Look for its shape on the stand!', 'bad'); }
  }
  cellCentre(i) { const G = this.grid; return { x: G.x + (i % D.COLS + 0.5) * G.cell, y: G.y + (Math.floor(i / D.COLS) + 0.5) * G.cell }; }
  doPick(i) {
    const r = D.pick(this.site, i, this.little), q = this.cellCentre(i);
    if (r === 'rock') { Audio.sfx('crack'); this.dust(q, '#9AA4B2'); }
    if (r === 'dig') { Audio.sfx('crunch'); this.dust(q, DIRT[1]); }
    if (r === 'crack') { Audio.sfx('oops'); this.fx.push({ kind: 'txt', txt: '💥 Crack!', x: q.x, y: q.y - 20, vy: -30, life: 1.2, color: '#FF6B6B' }); toast('💥 Oops, the pick cracked a bone! Use the brush near bones.', 'bad'); this.buildHud(); }
    this.found();
  }
  doBrush(i, amount) {
    const n = D.brush(this.site, i, amount), q = this.cellCentre(i);
    if (Math.random() < 0.3) this.fx.push({ kind: 'dust', x: q.x + (Math.random() - 0.5) * 30, y: q.y, vx: (Math.random() - 0.5) * 80, vy: -40, life: 0.6, color: DIRT[Math.min(3, this.site.cells[i].dirt)] });
    if (n) { Audio.sfx('tap'); this.found(); }
  }
  found() {
    const f = this.site.fresh || []; this.site.fresh = [];
    for (const id of f) { const b = this.dino.bones.find(x => x.id === id), sb = this.site.bones.find(x => x.id === id); const q = this.cellCentre(sb.cells[Math.floor(sb.cells.length / 2)]); Audio.sfx('twinkle'); this.spark(q.x, q.y, '#FFD84D'); this.fx.push({ kind: 'txt', txt: `🦴 ${b.name}!`, x: q.x, y: q.y - 30, vy: -26, life: 1.5, color: '#FFF' }); }
    if (f.length) { this.refresh(); if (D.allFound(this.site)) { Audio.sfx('fanfare'); this.buildHud(); } }
  }
  dust(q, color) { for (let i = 0; i < 8; i++) this.fx.push({ kind: 'dust', x: q.x, y: q.y, vx: Math.cos(i) * 90, vy: Math.sin(i) * 60 - 50, life: 0.6, color }); }
  spark(x, y, color) { for (let i = 0; i < 10; i++) this.fx.push({ kind: 'spark', x, y, vx: Math.cos(i * 0.63) * 110, vy: Math.sin(i * 0.63) * 110 - 30, life: 0.8, color }); }

  // ---------- loop ----------
  update(dt) {
    super.update(dt);
    if (this.alive) this.alive += dt;
    for (const f of this.fx) { f.life -= dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; if (f.kind === 'dust') f.vy += 200 * dt; }
    this.fx = this.fx.filter(f => f.life > 0);
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    if (this.mode === 'dig') this.drawDig(ctx, w, h);
    else { this.drawMuseum(ctx, w, h); if (this.mode === 'hall') this.drawHall(ctx); else this.drawBuild(ctx, w, h); }
    for (const f of this.fx) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.5));
      if (f.kind === 'txt') text(ctx, f.txt, f.x, f.y, { size: 20, color: f.color });
      else if (f.kind === 'dust') { ctx.fillStyle = f.color; ell(ctx, f.x, f.y, 4, 3); ctx.fill(); }
      else star(ctx, f.x, f.y, 6, f.color || '#FFF6A6', null, 4, 0.4);
      ctx.globalAlpha = 1;
    }
  }
  drawMuseum(ctx, w, h) {
    ctx.fillStyle = '#EDE4D3'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#E3D6BD'; for (let x = 0; x < w; x += 90) ctx.fillRect(x, 0, 12, h * 0.86);
    ctx.fillStyle = '#B88B5E'; ctx.fillRect(0, h * 0.86, w, h * 0.14);
    text(ctx, '🦕 Dino Museum', w / 2, 36, { size: 22, color: '#6B4A2B', stroke: '#fff' });
  }
  drawHall(ctx) {
    D.DINOS.forEach((d, i) => {
      const r = this.stand(i), open = D.isOpen(this.s, i), stars = this.s.done[d.id];
      ctx.fillStyle = stars ? '#FFF8E6' : open ? '#FFFFFF' : '#E2DACB'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#C9B48E'; rr(ctx, r.x + r.w * 0.15, r.y + r.h - 22, r.w * 0.7, 12, 4); ctx.fill(); ctx.stroke();
      const sc = Math.min(r.w / 330, (r.h - 40) / 200);
      if (stars) {
        ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h - 22);
        for (const b of d.bones) drawBone(ctx, b, { x: b.x * sc, y: b.y * sc, scale: sc });
        ctx.restore();
        text(ctx, `${d.name} ${'⭐'.repeat(stars)}`, r.x + r.w / 2, r.y + 16, { size: 14, color: '#4A3B2A', stroke: null });
      } else if (open) {
        ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h - 22); ctx.globalAlpha = 0.25 + Math.sin(this.t * 3) * 0.1;
        for (const b of d.bones) drawBone(ctx, b, { x: b.x * sc, y: b.y * sc, scale: sc, ghost: true }); ctx.restore(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#7CE8A3'; ctx.strokeStyle = OUT; rr(ctx, r.x + r.w / 2 - 56, r.y + r.h / 2 - 20, 112, 34, 17); ctx.fill(); ctx.stroke();
        text(ctx, '⛏️ Dig!', r.x + r.w / 2, r.y + r.h / 2 - 2, { size: 18, color: '#1F5A36', stroke: null });
        text(ctx, d.name, r.x + r.w / 2, r.y + 16, { size: 14, color: '#4A3B2A', stroke: null });
      } else { text(ctx, '🔒', r.x + r.w / 2, r.y + r.h / 2 - 4, { size: 30, stroke: null }); text(ctx, '???', r.x + r.w / 2, r.y + 16, { size: 14, color: '#8A7B66', stroke: null }); }
    });
  }
  drawDig(ctx, w, h) {
    ctx.fillStyle = '#9ED8FF'; ctx.fillRect(0, 0, w, 90);
    ctx.fillStyle = '#7CC95A'; ctx.fillRect(0, 70, w, 24);
    ctx.fillStyle = '#8B5A2B'; ctx.fillRect(0, 90, w, h - 90);
    text(ctx, `⛏️ ${this.dino.name} dig site`, w / 2, 40, { size: 20, color: '#2E4A6B', stroke: '#fff' });
    const G = this.grid, site = this.site, c = G.cell;
    // bones under the dirt
    for (const sb of site.bones) {
      const b = this.dino.bones.find(x => x.id === sb.id), i0 = sb.cells[0], span = sb.cells.length;
      const x0 = G.x + (i0 % D.COLS) * c, y0 = G.y + Math.floor(i0 / D.COLS) * c;
      ctx.fillStyle = '#5E3B1F'; ctx.fillRect(x0, y0, span * c, c);
      const sc = Math.min(span * c * 0.9 / b.w, c * 0.85 / Math.max(b.h, b.kind === 'leg' ? b.h : 1));
      const vertical = b.kind === 'leg' || b.kind === 'arm';
      drawBone(ctx, b, { x: x0 + span * c / 2, y: y0 + c / 2, scale: vertical ? Math.min(c * 0.85 / b.h, c * 0.6 / b.w) : sc, rot: 0, crack: sb.cracked });
      if (sb.found) { ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 3; ctx.strokeRect(x0 + 2, y0 + 2, span * c - 4, c - 4); }
    }
    // dirt + rocks on top
    site.cells.forEach((cell, i) => {
      const x = G.x + (i % D.COLS) * c, y = G.y + Math.floor(i / D.COLS) * c;
      if (cell.dirt > 0) {
        const peek = D.peeking(site, i);
        ctx.fillStyle = DIRT[Math.min(3, site.depth - cell.dirt)]; ctx.globalAlpha = peek ? 0.72 : 1; ctx.fillRect(x, y, c + 0.5, c + 0.5); ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 4; k++) { ell(ctx, x + ((i * 37 + k * 23) % 100) / 100 * c, y + ((i * 53 + k * 41) % 100) / 100 * c, 3, 2); ctx.fill(); }
        if (cell.brush > 0) { ctx.fillStyle = `rgba(255,255,255,${cell.brush * 0.25})`; ctx.fillRect(x, y, c, c); }
      }
      if (cell.rock) { ctx.fillStyle = '#9AA4B2'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ell(ctx, x + c / 2, y + c / 2 + 2, c * 0.38, c * 0.3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#C4CCD8'; ell(ctx, x + c * 0.42, y + c * 0.42, c * 0.12, c * 0.07); ctx.fill(); }
    });
    ctx.strokeStyle = 'rgba(60,35,15,.25)'; ctx.lineWidth = 1;
    for (let k = 0; k <= D.COLS; k++) { ctx.beginPath(); ctx.moveTo(G.x + k * c, G.y); ctx.lineTo(G.x + k * c, G.y + D.ROWS * c); ctx.stroke(); }
    for (let k = 0; k <= D.ROWS; k++) { ctx.beginPath(); ctx.moveTo(G.x, G.y + k * c); ctx.lineTo(G.x + D.COLS * c, G.y + k * c); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.strokeRect(G.x, G.y, D.COLS * c, D.ROWS * c);
    if (this.last && this.last.y > G.y) text(ctx, this.tool === 'pick' ? '⛏️' : '🖌️', this.last.x + 16, this.last.y - 16, { size: 34, stroke: null });
  }
  drawBuild(ctx, w, h) {
    const C = this.C, B = this.B, d = this.dino, a = this.alive;
    // the stand
    ctx.fillStyle = '#C9B48E'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, C.x - 170 * B, C.y, 340 * B, 14, 6); ctx.fill(); ctx.stroke();
    if (a) drawBody(ctx, d, C.x, C.y - Math.abs(Math.sin(a * 6)) * 10 * Math.min(1, a), B, this.t, Math.min(0.85, a));
    ctx.save(); ctx.translate(C.x, C.y - (a ? Math.abs(Math.sin(a * 6)) * 10 * Math.min(1, a) : 0));
    for (const l of this.loose) if (!l.placed) { ctx.globalAlpha = this.pro ? 0.35 : 0.7; drawBone(ctx, l.b, { x: l.b.x * B, y: l.b.y * B, scale: B, ghost: true }); ctx.globalAlpha = 1; }
    for (const l of this.loose) if (l.placed) drawBone(ctx, l.b, { x: l.b.x * B, y: l.b.y * B, scale: B, crack: l.crack, alpha: a ? 1 - Math.min(0.6, a * 0.5) : 1 });
    ctx.restore();
    for (const l of this.loose) if (!l.placed) {
      const big = l === this.held, sc = big ? B : Math.min(B * 0.6, 60 / Math.max(l.b.w, l.b.h));
      if (!big) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, l.x, l.y, 44, 34); ctx.fill(); ctx.stroke(); }
      drawBone(ctx, l.b, { x: l.x, y: l.y, scale: sc, crack: l.crack });
    }
    if (a) text(ctx, `🦖 ${d.nick} says ROAR!`, w / 2, 70, { size: 26, color: d.color, stroke: '#fff' });
  }
}
