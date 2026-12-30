// 🖌️ Paint Studio: draw anything you like. 14 brushes, a paint bucket, stamps, stickers, shapes
// and words; any colour you want; 16 papers in 4 sizes; colouring pages; mirror and kaleidoscope
// drawing; undo and redo; pinch to zoom. Then save it to your gallery, share it, bring it to
// life or turn it into a jigsaw.
import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { el, esc, UI } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import * as P from './PaintTools.js';
import { Gallery, blobOf, loadImage, shareOrDownload, MAX } from './Gallery.js';
import { bringToLife, jigsaw } from './PaintFun.js';

const TOOLS = [
  ...P.BRUSHES.map(b => ({ id: 'brush:' + b.id, icon: b.icon, name: b.name })),
  { id: 'fill', icon: '🪣', name: 'Paint bucket' }, { id: 'stamp', icon: '⭐', name: 'Stamps' }, { id: 'sticker', icon: '🦄', name: 'Stickers' },
  { id: 'shape', icon: '🔷', name: 'Shapes' }, { id: 'text', icon: '🔤', name: 'Words' }, { id: 'picker', icon: '💉', name: 'Colour picker' }, { id: 'hand', icon: '✋', name: 'Move around' },
];
const SYM = [['off', '🪞', 'Mirror: off'], ['mirror', '🦋', 'Mirror'], ['quad', '❄️', '4-way mirror'], ['kaleido', '🔆', 'Kaleidoscope']];
const UNDO_MAX = 40;

export class ArtStudioScene extends Scene {
  get s() {
    const d = Save.data.games.artstudio ||= {};
    const L = AgeMode.is('little');
    d.tool ||= 'brush:pen'; d.color ||= '#E53935'; d.size ??= L ? 22 : 12; d.alpha ??= 1; d.paper ||= 'white'; d.page ||= 'none'; d.sizeKey ||= 'landscape';
    d.stamp ||= 'star'; d.sticker ||= '🐱'; d.shape ||= 'rect'; d.filled ??= false; d.font ||= 'round'; d.sym ||= 'off'; d.saved ??= 0; d.recent ||= [];
    return d;
  }
  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('artstudio');
    this.undo = []; this.redo = []; this.zoom = 1; this.pan = { x: 0, y: 0 }; this.pointers = new Map(); this.currentId = null;
    this.build();
    this.newCanvas(this.s.sizeKey, false);
    await this.loadDraft();
    this.onKey = e => {
      if (document.activeElement?.tagName === 'INPUT') return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? this.doRedo() : this.doUndo(); }
      else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); this.doRedo(); }
      else if (e.key === '[') this.setSize(this.s.size - 2); else if (e.key === ']') this.setSize(this.s.size + 2);
      else if (e.key === 'Escape' && !e.repeat) { const ov = document.querySelector('#screens .overlay:not(.closing)'); if (ov) ov.querySelector('[data-x]')?.click(); else this.back(); }
    };
    addEventListener('keydown', this.onKey);
    this.onResize = () => this.layout(); addEventListener('resize', this.onResize);
    if (!this.s.welcomed) { this.s.welcomed = true; setTimeout(() => !this.exited && toast('🖌️ Pick a brush and a colour, and draw anything you like!', 'good'), 400); }
  }
  exit() {
    this.exited = true;
    removeEventListener('keydown', this.onKey); removeEventListener('resize', this.onResize);
    this.saveDraft();
    this.root?.remove(); Save.write(); UI.clear();
  }
  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 2 }); }
  draw(ctx) { ctx.fillStyle = '#EFE3CF'; ctx.fillRect(0, 0, this.game.view.w, this.game.view.h); }

  // ---------- the studio ----------
  build() {
    const s = this.s, L = AgeMode.is('little');
    this.root = el(`<div class="pt-studio">
      <div class="pt-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">⬅</button>
        <button class="gd-b round" data-a="undo" aria-label="Undo">↩️</button>
        <button class="gd-b round" data-a="redo" aria-label="Redo">↪️</button>
        <span class="pt-sep"></span>
        <button class="gd-b pt-tb" data-a="canvas">📄<span>Paper</span></button>
        <button class="gd-b pt-tb" data-a="sym"><b class="pt-symi">🪞</b><span>Mirror</span></button>
        <button class="gd-b round" data-a="zout" aria-label="Zoom out">➖</button>
        <button class="gd-b round" data-a="zin" aria-label="Zoom in">➕</button>
        <span class="grow"></span>
        <button class="gd-b pt-tb" data-a="fun">✨<span>Play with it</span></button>
        <button class="gd-b pt-tb" data-a="gallery">🖼️<span>Gallery</span></button>
        <button class="gd-b pt-tb bk-ok" data-a="save">💾<span>Save</span></button>
        <button class="gd-b round" data-a="clear" aria-label="Clear the picture">🗑️</button>
      </div>
      <div class="pt-tools">${TOOLS.map(t => `<button class="pt-tool" data-tool="${t.id}" title="${esc(t.name)}" aria-label="${esc(t.name)}">${t.icon}</button>`).join('')}</div>
      <div class="pt-stage">
        <div class="pt-stack"><canvas class="pt-bg"></canvas><canvas class="pt-paint"></canvas><canvas class="pt-temp"></canvas><canvas class="pt-lines"></canvas><canvas class="pt-guide"></canvas></div>
        <div class="pt-opts"></div>
        <div class="pt-name"></div>
      </div>
      <div class="pt-bottom">
        <span class="pt-dot"></span>
        <label class="pt-sl">↔️<input type="range" min="1" max="120" data-k="size" aria-label="Brush size"></label>
        ${L ? '' : '<label class="pt-sl">👻<input type="range" min="5" max="100" data-k="alpha" aria-label="See-through"></label>'}
        <label class="pt-custom" title="Any colour">🎨<input type="color" aria-label="Choose any colour"></label>
        <div class="pt-swatches">${P.PALETTE.map(c => `<button class="pt-sw" data-c="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}<button class="pt-sw pt-rb" data-c="rainbow" aria-label="Surprise colour"></button></div>
      </div>
    </div>`);
    document.getElementById('screens').appendChild(this.root);
    const q = sel => this.root.querySelector(sel);
    this.stage = q('.pt-stage'); this.stack = q('.pt-stack');
    [this.cBg, this.cPaint, this.cTemp, this.cLines, this.cGuide] = ['.pt-bg', '.pt-paint', '.pt-temp', '.pt-lines', '.pt-guide'].map(q);
    this.bg = this.cBg.getContext('2d'); this.paint = this.cPaint.getContext('2d', { willReadFrequently: true }); this.temp = this.cTemp.getContext('2d');
    this.lines = this.cLines.getContext('2d', { willReadFrequently: true }); this.guide = this.cGuide.getContext('2d');
    this.committed = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    this.root.addEventListener('click', e => this.click(e));
    const sz = q('[data-k="size"]'), al = q('[data-k="alpha"]');
    sz.value = s.size; sz.oninput = () => this.setSize(+sz.value);
    if (al) { al.value = Math.round(s.alpha * 100); al.oninput = () => { s.alpha = +al.value / 100; this.refreshDot(); }; }
    const cp = q('.pt-custom input'); cp.value = s.color; cp.oninput = () => this.setColor(cp.value, true);
    this.stage.addEventListener('pointerdown', e => this.down(e));
    this.stage.addEventListener('pointermove', e => this.move(e));
    for (const ev of ['pointerup', 'pointercancel']) this.stage.addEventListener(ev, e => this.up(e));
    this.stage.addEventListener('wheel', e => { e.preventDefault(); this.setZoom(this.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e); }, { passive: false });
    this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(this.stage);
    this.refreshTool(); this.refreshDot(); this.refreshSym();
    requestAnimationFrame(() => this.root?.classList.add('in'));
  }
  click(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) return this.setTool(b.dataset.tool);
    if (b.dataset.c) return this.setColor(b.dataset.c === 'rainbow' ? P.rgbToHex(...hslRgb(Math.random() * 360, 0.8, 0.58)) : b.dataset.c);
    if (b.dataset.opt) return this.setOpt(b.dataset.opt, b.dataset.v);
    switch (b.dataset.a) {
      case 'back': return this.back();
      case 'undo': return this.doUndo();
      case 'redo': return this.doRedo();
      case 'canvas': return this.openCanvas();
      case 'sym': { const i = SYM.findIndex(x => x[0] === this.s.sym); this.s.sym = SYM[(i + 1) % SYM.length][0]; Audio.sfx('twinkle'); this.refreshSym(); toast(SYM.find(x => x[0] === this.s.sym)[1] + ' ' + SYM.find(x => x[0] === this.s.sym)[2], 'info'); return; }
      case 'zin': return this.setZoom(this.zoom * 1.4);
      case 'zout': return this.setZoom(this.zoom / 1.4);
      case 'fun': return this.openFun();
      case 'gallery': return this.openGallery();
      case 'save': return this.save();
      case 'clear': return this.askClear();
    }
  }

  // ---------- canvas setup ----------
  newCanvas(sizeKey, wipe = true) {
    const [W, H] = P.SIZES[sizeKey] || P.SIZES.landscape;
    this.W = W; this.H = H; this.s.sizeKey = sizeKey;
    for (const c of [this.cBg, this.cPaint, this.cTemp, this.cLines, this.cGuide, this.committed.canvas]) { c.width = W; c.height = H; }
    P.drawPaper(this.bg, this.s.paper, W, H);
    this.drawLines();
    this.undo = []; this.redo = []; this.zoom = 1; this.pan = { x: 0, y: 0 };
    if (wipe) this.currentId = null;
    this.refreshSym(); this.layout(); this.refreshUndo();
  }
  drawLines() { P.drawPage(this.lines, this.s.page, this.W, this.H, P.DARK_PAPERS.has(this.s.paper) ? '#F5F5F5' : '#222222'); }
  layout() {
    if (!this.stage) return;
    const sw = this.stage.clientWidth, H0 = this.stage.clientHeight; if (!sw || !H0) return;
    // leave room at the top for the options bar (stamps, shapes…) so it never covers the picture
    const ob = this.root.querySelector('.pt-opts'), top = ob && !ob.hidden ? ob.offsetHeight + 12 : 0, sh = H0 - top;
    const fit = Math.min(sw / this.W, sh / this.H) * 0.94, k = fit * this.zoom, cw = this.W * k, ch = this.H * k;
    const mx = Math.max(0, (cw - sw) / 2 + 40), my = Math.max(0, (ch - sh) / 2 + 40);
    this.pan.x = Math.max(-mx, Math.min(mx, this.pan.x)); this.pan.y = Math.max(-my, Math.min(my, this.pan.y));
    Object.assign(this.stack.style, { width: cw + 'px', height: ch + 'px', left: (sw - cw) / 2 + this.pan.x + 'px', top: top + (sh - ch) / 2 + this.pan.y + 'px' });
  }
  setZoom(z, e) { this.zoom = Math.max(1, Math.min(6, z)); if (this.zoom === 1) this.pan = { x: 0, y: 0 }; this.layout(); void e; }
  toLogical(e) { const r = this.cBg.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * this.W, y: (e.clientY - r.top) / r.height * this.H, p: e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5 }; }
  get mirrorList() { return P.mirrors(this.s.sym, this.W, this.H); }
  refreshSym() {
    const g = this.guide, W = this.W, H = this.H, m = this.s.sym; if (!g || !W) return;
    g.clearRect(0, 0, W, H); g.save(); g.strokeStyle = 'rgba(91,192,255,.7)'; g.lineWidth = Math.max(2, W / 500); g.setLineDash([16, 12]);
    const ln = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    if (m === 'mirror' || m === 'quad') ln(W / 2, 0, W / 2, H);
    if (m === 'quad') ln(0, H / 2, W, H / 2);
    if (m === 'kaleido') for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, R = Math.hypot(W, H); ln(W / 2, H / 2, W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R); }
    g.restore();
    const ic = this.root?.querySelector('.pt-symi'); if (ic) ic.textContent = SYM.find(x => x[0] === m)[1];
    this.root?.querySelector('[data-a="sym"]')?.classList.toggle('on', m !== 'off');
  }

  // ---------- tools, colours, options ----------
  setTool(id) {
    if (id === 'picker' && !this.s.tool.startsWith('picker')) this.prevTool = this.s.tool;
    this.s.tool = id; Audio.sfx('tap'); this.refreshTool();
  }
  get brush() { return this.s.tool.startsWith('brush:') ? P.BRUSHES.find(b => 'brush:' + b.id === this.s.tool) : null; }
  refreshTool() {
    const t = this.s.tool;
    this.root.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
    const T = TOOLS.find(x => x.id === t); this.root.querySelector('.pt-name').textContent = T ? `${T.icon} ${T.name}` : '';
    const opts = this.root.querySelector('.pt-opts'), s = this.s;
    let h = '';
    if (t === 'stamp' || t === 'brush:pattern') h = P.STAMPS.map(k => `<button class="pt-o ${s.stamp === k ? 'on' : ''}" data-opt="stamp" data-v="${k}">${P.STAMP_ICONS[k]}</button>`).join('') + (t === 'brush:pattern' ? `<button class="pt-o ${s.patRainbow ? 'on' : ''}" data-opt="patrb" data-v="1">🌈</button>` : '');
    if (t === 'sticker') h = P.STICKERS.map(k => `<button class="pt-o ${s.sticker === k ? 'on' : ''}" data-opt="sticker" data-v="${k}">${k}</button>`).join('');
    if (t === 'shape') h = P.SHAPES.map(k => `<button class="pt-o ${s.shape === k.id ? 'on' : ''}" data-opt="shape" data-v="${k.id}">${k.icon}</button>`).join('') + `<button class="pt-o pt-wide ${s.filled ? 'on' : ''}" data-opt="filled" data-v="1">${s.filled ? '🟦 Filled' : '🔲 Outline'}</button>`;
    if (t === 'text') h = P.FONTS.map(f => `<button class="pt-o pt-wide ${s.font === f.id ? 'on' : ''}" data-opt="font" data-v="${f.id}" style="font:${f.css.replace('{s}', 15)}">${f.name}</button>`).join('');
    opts.innerHTML = h; opts.hidden = !h;
    this.stage.dataset.tool = t.split(':')[0];
    this.layout();
  }
  setOpt(k, v) {
    const s = this.s; Audio.sfx('pop');
    if (k === 'filled') s.filled = !s.filled; else if (k === 'patrb') s.patRainbow = !s.patRainbow; else s[k] = v;
    this.refreshTool();
  }
  setColor(c, quiet) {
    this.s.color = c; if (!quiet) Audio.sfx('colour');
    const cp = this.root.querySelector('.pt-custom input'); if (cp && cp.value !== c) cp.value = c;
    this.refreshDot();
    if (this.s.tool === 'picker' || this.s.tool.startsWith('brush:eraser')) { this.s.tool = this.prevTool && !this.prevTool.startsWith('brush:eraser') ? this.prevTool : 'brush:pen'; this.refreshTool(); }
  }
  setSize(v) { this.s.size = Math.max(1, Math.min(120, Math.round(v))); const sz = this.root.querySelector('[data-k="size"]'); if (sz) sz.value = this.s.size; this.refreshDot(); }
  refreshDot() {
    const d = this.root.querySelector('.pt-dot'), s = this.s, px = Math.max(4, Math.min(34, s.size * 0.45));
    Object.assign(d.style, { width: px + 'px', height: px + 'px', background: s.color, opacity: Math.max(0.15, s.alpha) });
    this.root.querySelectorAll('.pt-sw').forEach(b => b.classList.toggle('on', b.dataset.c === s.color));
  }
  opts() { const s = this.s; return { color: s.color, size: s.size, alpha: s.alpha, stamp: s.stamp, patternRainbow: s.patRainbow }; }

  // ---------- drawing ----------
  down(e) {
    if (e.target.closest('button') || document.querySelector('#screens .overlay:not(.closing)')) return;
    Audio.unlock();
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { this.stage.setPointerCapture(e.pointerId); } catch { /* ok */ }
    if (this.pointers.size === 2) { this.cancelStroke(); this.startPinch(); return; }
    if (this.pointers.size > 2) return;
    const t = this.s.tool, p = this.toLogical(e);
    if (t === 'hand') { this.panning = { x: e.clientX, y: e.clientY, px: this.pan.x, py: this.pan.y }; return; }
    if (t === 'picker') return this.pick(p);
    if (t === 'fill') return this.fill(p);
    if (t === 'stamp' || t === 'sticker') return this.place(p);
    if (t === 'text') return this.askText(p);
    if (t === 'shape') { this.shape = { a: p, b: p }; this.cTemp.style.opacity = this.s.alpha; return; }
    const b = this.brush; if (!b) return;
    const seed = (Math.random() * 1e9) | 0, o = this.opts();
    this.stroke = { b, pts: [p], seed, mirrors: this.mirrorList, os: null, box: null };
    this.grow(p);
    if (b.smooth) { this.cTemp.style.opacity = o.alpha * (b.alpha || 1); this.stroke.o = o; this.redrawSmooth(); }
    else { this.stroke.os = this.stroke.mirrors.map(() => ({ ...o, rand: P.rnd(seed), carry: 0 })); this.dab(p, p); }
  }
  move(e) {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pinch) return this.doPinch();
    if (this.panning) { this.pan.x = this.panning.px + e.clientX - this.panning.x; this.pan.y = this.panning.py + e.clientY - this.panning.y; this.layout(); return; }
    if (this.shape) { this.shape.b = this.toLogical(e); this.temp.clearRect(0, 0, this.W, this.H); for (const M of this.mirrorList) P.drawShape(this.temp, this.s.shape, M(this.shape.a), M(this.shape.b), { ...this.opts(), filled: this.s.filled }); return; }
    const S = this.stroke; if (!S) return;
    const evs = e.getCoalescedEvents?.() || [e];
    for (const ev of (evs.length ? evs : [e])) {
      const p = this.toLogical(ev), last = S.pts[S.pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 1.5 * this.W / 1600) continue;
      S.pts.push(p); this.grow(p);
      if (!S.b.smooth) this.dab(last, p);
    }
    if (S.b.smooth) this.redrawSmooth();
  }
  up(e) {
    this.pointers.delete(e.pointerId);
    if (this.pinch) { if (this.pointers.size < 2) this.pinch = null; return; }
    if (this.panning) { this.panning = null; return; }
    if (this.shape) {
      const { a, b } = this.shape; this.shape = null;
      if (Math.hypot(b.x - a.x, b.y - a.y) > 4) {
        const box = this.boxOf(this.mirrorList.flatMap(M => [M(a), M(b)]), this.s.size * 2 + 20);
        this.paint.save(); this.paint.globalAlpha = this.s.alpha; this.paint.drawImage(this.cTemp, 0, 0); this.paint.restore();
        this.commit(box); Audio.sfx('pop');
      }
      this.temp.clearRect(0, 0, this.W, this.H); return;
    }
    const S = this.stroke; if (!S) return; this.stroke = null;
    if (S.b.smooth) { this.paint.save(); this.paint.globalAlpha = S.o.alpha * (S.b.alpha || 1); this.paint.drawImage(this.cTemp, 0, 0); this.paint.restore(); this.temp.clearRect(0, 0, this.W, this.H); }
    this.commit(S.box);
  }
  grow(p) {
    const S = this.stroke, pad = this.s.size * (S.b.id === 'neon' ? 3 : S.b.id === 'spray' ? 1.3 : S.b.id === 'pattern' ? 1.4 : 1) + 8;
    for (const M of S.mirrors) { const q = M(p); S.box = this.extend(S.box, q.x - pad, q.y - pad, q.x + pad, q.y + pad); }
  }
  extend(b, x0, y0, x1, y1) { return b ? { x0: Math.min(b.x0, x0), y0: Math.min(b.y0, y0), x1: Math.max(b.x1, x1), y1: Math.max(b.y1, y1) } : { x0, y0, x1, y1 }; }
  boxOf(pts, pad) { let b = null; for (const p of pts) b = this.extend(b, p.x - pad, p.y - pad, p.x + pad, p.y + pad); return b; }
  redrawSmooth() { const S = this.stroke; this.temp.clearRect(0, 0, this.W, this.H); for (const M of S.mirrors) P.smoothStroke(this.temp, S.b, S.pts.map(M), S.o); }
  dab(a, c) { const S = this.stroke; S.mirrors.forEach((M, i) => P.dabSegment(this.paint, S.b, M(a), M(c), S.os[i])); }
  cancelStroke() {
    if (this.stroke) { this.temp.clearRect(0, 0, this.W, this.H); if (!this.stroke.b.smooth && this.stroke.box) { const r = this.rect(this.stroke.box); if (r) this.paint.putImageData(this.committed.getImageData(r.x, r.y, r.w, r.h), r.x, r.y); } this.stroke = null; }
    if (this.shape) { this.shape = null; this.temp.clearRect(0, 0, this.W, this.H); }
  }
  startPinch() { const [a, b] = [...this.pointers.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: this.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, px: this.pan.x, py: this.pan.y }; }
  doPinch() {
    const [a, b] = [...this.pointers.values()], P0 = this.pinch; if (!b) return;
    this.zoom = Math.max(1, Math.min(6, P0.z * Math.hypot(a.x - b.x, a.y - b.y) / P0.d));
    this.pan.x = P0.px + (a.x + b.x) / 2 - P0.mx; this.pan.y = P0.py + (a.y + b.y) / 2 - P0.my;
    if (this.zoom === 1) this.pan = { x: 0, y: 0 };
    this.layout();
  }

  // ---------- one-tap tools ----------
  fill(p) {
    let box = null;
    for (const M of this.mirrorList) { const q = M(p), r = P.floodFill(this.paint, this.s.page !== 'none' ? this.lines : null, q.x, q.y, this.s.color); if (r) box = this.extend(box, r.x, r.y, r.x + r.w, r.y + r.h); }
    if (box) { this.commit(box); Audio.sfx('drip'); }
  }
  place(p) {
    const s = this.s, size = Math.max(24, s.size * 3), r = P.rnd((Math.random() * 1e9) | 0), rot = (r() - 0.5) * 0.4;
    this.paint.save(); this.paint.globalAlpha = s.alpha;
    for (const M of this.mirrorList) { const q = M(p); if (s.tool === 'sticker') P.drawSticker(this.paint, s.sticker, q.x, q.y, size, rot); else P.drawStamp(this.paint, s.stamp, q.x, q.y, size, rot, s.color); }
    this.paint.restore();
    this.commit(this.boxOf(this.mirrorList.map(M => M(p)), size)); Audio.sfx('pop');
  }
  pick(p) {
    const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true });
    for (const L of [this.cBg, this.cPaint, this.cLines]) x.drawImage(L, Math.floor(p.x), Math.floor(p.y), 1, 1, 0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data; this.setColor(P.rgbToHex(d[0], d[1], d[2]));
    toast('💉 Got that colour!', 'good');
  }
  askText(p) {
    const s = this.s;
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:420px"><h2>🔤 Write something</h2>
      <input class="pt-text" maxlength="40" placeholder="Type here…" autocomplete="off">
      <div class="pt-row">${P.FONTS.map(f => `<button class="gd-b bk-b ${s.font === f.id ? 'on' : ''}" data-f="${f.id}" style="font:${f.css.replace('{s}', 15)}">${f.name}</button>`).join('')}</div>
      <div class="pt-row"><button class="btn" data-x>Cancel</button><button class="btn green" data-a="ok">✅ Put it on</button></div></div></div>`);
    const inp = node.querySelector('input');
    node.addEventListener('click', e => {
      const f = e.target.closest('[data-f]'); if (f) { s.font = f.dataset.f; node.querySelectorAll('[data-f]').forEach(b => b.classList.toggle('on', b === f)); }
      if (e.target.closest('[data-x]')) UI.close(node);
      if (e.target.closest('[data-a="ok"]')) {
        const t = inp.value.trim(); UI.close(node); if (!t) return;
        const font = P.FONTS.find(f => f.id === s.font), px = Math.max(20, s.size * 3);
        this.paint.save(); this.paint.globalAlpha = s.alpha; this.paint.fillStyle = s.color; this.paint.font = font.css.replace('{s}', px); this.paint.textAlign = 'center'; this.paint.textBaseline = 'middle';
        this.paint.fillText(t, p.x, p.y); const w = this.paint.measureText(t).width; this.paint.restore();
        this.commit({ x0: p.x - w / 2 - 10, y0: p.y - px, x1: p.x + w / 2 + 10, y1: p.y + px }); Audio.sfx('pop');
      }
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') node.querySelector('[data-a="ok"]').click(); });
    UI.overlay(node); setTimeout(() => inp.focus(), 60);
  }

  // ---------- undo / redo (only the changed part of the picture is remembered) ----------
  rect(b) { const x = Math.max(0, Math.floor(b.x0)), y = Math.max(0, Math.floor(b.y0)), x1 = Math.min(this.W, Math.ceil(b.x1)), y1 = Math.min(this.H, Math.ceil(b.y1)); return x1 > x && y1 > y ? { x, y, w: x1 - x, h: y1 - y } : null; }
  commit(box) {
    const r = box && this.rect(box); if (!r) return;
    const before = this.committed.getImageData(r.x, r.y, r.w, r.h), after = this.paint.getImageData(r.x, r.y, r.w, r.h);
    this.committed.putImageData(after, r.x, r.y);
    this.undo.push({ ...r, before, after }); if (this.undo.length > UNDO_MAX) this.undo.shift();
    this.redo = []; this.dirty = true; this.refreshUndo();
  }
  doUndo() { const op = this.undo.pop(); if (!op) return; this.cancelStroke(); this.paint.putImageData(op.before, op.x, op.y); this.committed.putImageData(op.before, op.x, op.y); this.redo.push(op); Audio.sfx('boop'); this.dirty = true; this.refreshUndo(); }
  doRedo() { const op = this.redo.pop(); if (!op) return; this.paint.putImageData(op.after, op.x, op.y); this.committed.putImageData(op.after, op.x, op.y); this.undo.push(op); Audio.sfx('boop'); this.dirty = true; this.refreshUndo(); }
  refreshUndo() { const u = this.root?.querySelector('[data-a="undo"]'), r = this.root?.querySelector('[data-a="redo"]'); if (u) u.disabled = !this.undo.length; if (r) r.disabled = !this.redo.length; }
  isBlank() { const d = this.paint.getImageData(0, 0, this.W, this.H).data; for (let i = 3; i < d.length; i += 64) if (d[i]) return false; return true; }
  askClear() {
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:380px"><h2>🗑️ Clear the picture?</h2><p>You can still press ↩️ undo afterwards.</p><div class="pt-row"><button class="btn" data-x>Keep it</button><button class="btn green" data-a="go">Clear</button></div></div></div>`);
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    node.querySelector('[data-a="go"]').onclick = () => { UI.close(node); this.paint.clearRect(0, 0, this.W, this.H); this.commit({ x0: 0, y0: 0, x1: this.W, y1: this.H }); Audio.sfx('whoosh'); };
    UI.overlay(node);
  }

  // ---------- paper, size, colouring pages ----------
  openCanvas() {
    Audio.sfx('pop');
    const s = this.s;
    const node = el(`<div class="screen overlay"><div class="panel center pt-panel"><h2>📄 Paper & pages</h2>
      <h4>Paper</h4><div class="pt-grid">${P.PAPERS.map(p => `<button class="pt-card ${s.paper === p.id ? 'on' : ''}" data-paper="${p.id}"><canvas width="96" height="60"></canvas><small>${p.icon} ${esc(p.name)}</small></button>`).join('')}</div>
      <h4>Colouring pages <small class="muted">(the lines stay on top while you colour)</small></h4><div class="pt-grid">${P.PAGES.map(p => `<button class="pt-card ${s.page === p.id ? 'on' : ''}" data-page="${p.id}"><canvas width="96" height="60"></canvas><small>${p.icon} ${esc(p.name)}</small></button>`).join('')}</div>
      <h4>New picture</h4><div class="pt-row">${Object.keys(P.SIZES).map(k => `<button class="gd-b bk-b" data-size="${k}">${P.SIZE_NAMES[k]}</button>`).join('')}</div>
      <div class="spacer"></div><button class="btn green" data-x>Done</button></div></div>`);
    node.querySelectorAll('[data-paper] canvas').forEach(c => { const x = c.getContext('2d'), id = c.parentNode.dataset.paper; x.save(); x.scale(96 / 480, 60 / 300); P.drawPaper(x, id, 480, 300); x.restore(); });
    node.querySelectorAll('[data-page] canvas').forEach(c => { const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 96, 60); const tmp = document.createElement('canvas'); tmp.width = 480; tmp.height = 300; P.drawPage(tmp.getContext('2d'), c.parentNode.dataset.page, 480, 300); x.drawImage(tmp, 0, 0, 96, 60); });
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.paper) { s.paper = b.dataset.paper; P.drawPaper(this.bg, s.paper, this.W, this.H); this.drawLines(); Audio.sfx('colour'); node.querySelectorAll('[data-paper]').forEach(x => x.classList.toggle('on', x === b)); this.dirty = true; }
      if (b.dataset.page) { s.page = b.dataset.page; this.drawLines(); Audio.sfx('colour'); node.querySelectorAll('[data-page]').forEach(x => x.classList.toggle('on', x === b)); this.dirty = true; if (s.page !== 'none' && s.tool !== 'fill') toast('🪣 Tip: use the paint bucket to fill in the shapes!', 'info'); }
      if (b.dataset.size) { const go = () => { UI.close(node); this.newCanvas(b.dataset.size); Audio.sfx('whoosh'); toast('📄 A fresh new picture!', 'good'); }; if (this.isBlank()) go(); else this.confirmNew(go); }
      if (b.hasAttribute('data-x')) UI.close(node);
    });
    UI.overlay(node);
  }
  confirmNew(go) {
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:400px"><h2>📄 Start a new picture?</h2><p>Save this one to your gallery first if you want to keep it.</p><div class="pt-row"><button class="btn" data-a="save">💾 Save, then start</button><button class="btn green" data-a="go">Start new</button></div><button class="btn" data-x>Cancel</button></div></div>`);
    node.querySelector('[data-x]').onclick = () => UI.close(node);
    node.querySelector('[data-a="go"]').onclick = () => { UI.close(node); go(); };
    node.querySelector('[data-a="save"]').onclick = async () => { UI.close(node); await this.save(); go(); };
    UI.overlay(node);
  }

  // ---------- pictures out ----------
  compose(paper = true, scale = 1) {
    const c = document.createElement('canvas'); c.width = Math.round(this.W * scale); c.height = Math.round(this.H * scale);
    const x = c.getContext('2d');
    if (paper && this.s.paper !== 'clear') x.drawImage(this.cBg, 0, 0, c.width, c.height);
    x.drawImage(this.cPaint, 0, 0, c.width, c.height); x.drawImage(this.cLines, 0, 0, c.width, c.height);
    return c;
  }
  async save() {
    if (this.isBlank() && this.s.page === 'none') { Audio.sfx('oops'); toast('🖌️ Draw something first!', 'bad'); return; }
    const list = await Gallery.list();
    if (!this.currentId && list.length >= MAX) { Audio.sfx('oops'); toast(`🖼️ Your gallery is full (${MAX}). Delete one to make room.`, 'bad'); return; }
    const isNew = !this.currentId; this.currentId ||= 'a' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    const thumb = this.compose(true, Math.min(1, 360 / this.W));
    const item = { id: this.currentId, kind: 'art', at: Date.now(), sizeKey: this.s.sizeKey, paper: this.s.paper, page: this.s.page, full: await blobOf(this.compose(true)), paint: await blobOf(this.cPaint), thumb: thumb.toDataURL('image/jpeg', 0.8) };
    if (!(await Gallery.put(item))) { Audio.sfx('oops'); toast('😿 Could not save on this device.', 'bad'); return; }
    this.dirty = false; Audio.sfx('chime');
    if (isNew) { const s = this.s; s.saved++; const coins = s.saved === 1 ? 20 : 5; Economy.add(coins); Save.write(); toast(`🖼️ Saved to your gallery! 🪙 +${coins}`, 'good'); }
    else toast('🖼️ Saved!', 'good');
  }
  async saveDraft() {
    try { const d = { id: Gallery.draftId(), kind: 'draft', at: Date.now(), sizeKey: this.s.sizeKey, paper: this.s.paper, page: this.s.page, currentId: this.currentId, paint: await blobOf(this.cPaint) }; await Gallery.put(d); } catch { /* fine */ }
  }
  async loadDraft() {
    const d = await Gallery.get(Gallery.draftId()); if (!d || this.exited) return;
    await this.openItem(d, true); this.currentId = d.currentId || null;
  }
  async openItem(item, quiet) {
    this.s.paper = item.paper || 'white'; this.s.page = item.page || 'none';
    this.newCanvas(item.sizeKey || 'landscape');
    if (item.paint) { try { const img = await loadImage(item.paint); this.paint.drawImage(img, 0, 0); this.committed.drawImage(img, 0, 0); } catch { /* blank */ } }
    this.currentId = item.kind === 'art' ? item.id : null; this.dirty = false;
    if (!quiet) { Audio.sfx('whoosh'); toast('✏️ Keep painting! Save again to update it.', 'good'); }
  }
  openFun() {
    Audio.sfx('pop');
    const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:420px"><h2>✨ Play with your picture</h2>
      <div class="pt-fun">
        <button class="btn green" data-f="life">✨ Bring it to life</button>
        <button class="btn green" data-f="jig">🧩 Make a jigsaw</button>
        <button class="btn" data-f="share">📤 Share or download</button>
        <button class="btn" data-f="save">💾 Save to gallery</button>
      </div><div class="spacer"></div><button class="btn" data-x>Close</button></div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) return UI.close(node);
      UI.close(node);
      const f = b.dataset.f;
      if (f === 'life') bringToLife(this.compose(true, 0.6), this.compose(false, 0.6));
      if (f === 'jig') jigsaw(this.compose(true, 0.6), { little: AgeMode.is('little'), onWin: n => this.jigWin(n) });
      if (f === 'share') blobOf(this.compose(true)).then(bl => shareOrDownload(bl, 'my-painting.png')).then(r => r === 'downloaded' && toast('📥 Downloaded!', 'good'));
      if (f === 'save') this.save();
    });
    UI.overlay(node);
  }
  jigWin(n) { const c = Math.min(15, Math.round(n / 2)); Economy.add(c); toast(`🧩 Puzzle done! 🪙 +${c}`, 'good'); }
  async openGallery() {
    Audio.sfx('pop');
    const list = await Gallery.list(); if (this.exited) return;
    const node = el(`<div class="screen overlay"><div class="panel center pt-panel"><h2>🖼️ My gallery · ${list.length}/${MAX}</h2>
      ${list.length ? `<div class="pt-gal">${list.map(a => `<div class="pt-art" data-id="${a.id}"><img src="${a.thumb}" alt="A painting"><div class="pt-acts"><button class="pt-o" data-g="open" title="Keep painting">✏️</button><button class="pt-o" data-g="life" title="Bring to life">✨</button><button class="pt-o" data-g="jig" title="Jigsaw">🧩</button><button class="pt-o" data-g="share" title="Share or download">📤</button><button class="pt-o" data-g="del" title="Delete">🗑️</button></div></div>`).join('')}</div>`
        : '<p>No paintings yet! Draw something and press 💾 Save.</p>'}
      <div class="spacer"></div><button class="btn green" data-x>Close</button></div></div>`);
    node.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) return UI.close(node);
      const card = b.closest('[data-id]'), item = list.find(a => a.id === card?.dataset.id); if (!item) return;
      const g = b.dataset.g;
      if (g === 'open') { UI.close(node); const go = () => this.openItem(item); if (this.isBlank() || !this.dirty) go(); else this.confirmNew(go); }
      if (g === 'life' || g === 'jig') {
        const img = await loadImage(item.full), c = document.createElement('canvas'), k = Math.min(1, 1000 / img.width); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        if (g === 'life') bringToLife(c, null); else jigsaw(c, { little: AgeMode.is('little'), onWin: n => this.jigWin(n) });
      }
      if (g === 'share') shareOrDownload(item.full, 'my-painting.png');
      if (g === 'del') { if (b.dataset.sure) { await Gallery.remove(item.id); if (this.currentId === item.id) this.currentId = null; card.remove(); Audio.sfx('whoosh'); } else { b.dataset.sure = 1; b.textContent = '❓'; toast('🗑️ Tap again to delete it', 'info'); } }
    });
    UI.overlay(node);
  }
}
function hslRgb(h, s, l) { const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0) * 255, f(8) * 255, f(4) * 255]; }
