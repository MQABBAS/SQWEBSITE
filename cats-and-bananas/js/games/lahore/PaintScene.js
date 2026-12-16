// 🎨 Two make-your-own painters with a mirror brush (whatever you draw on one side appears on the
// other, so every design comes out beautifully balanced):
//   mehndi: draw a henna pattern on a hand; the other hand copies it. Saved as a sticker.
//   kite:   paint your own paper kite at Bilal's. Then fly it in the park!
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { lahoreSave } from '../../world/FoodUI.js';

const INKS = { mehndi: ['#7A3B12', '#A0522D', '#5A2A0A'], kite: ['#E25C5C', '#FFD84D', '#3FAE5A', '#5BC0FF', '#7A5CFF', '#FF8FB1', '#FFFFFF', '#2B2D42'] };
const TOOLS = [['line', '〰️'], ['dots', '⚬'], ['flower', '✿'], ['leaf', '🍃']];

export class PaintScene extends MiniScene {
  constructor(g, d) {
    super(g, d); this.mode = d?.mode === 'kite' ? 'kite' : 'mehndi';
    this.title = this.mode === 'kite' ? 'Paint a Kite' : 'Mehndi Designer'; this.icon = this.mode === 'kite' ? '🪁' : '✋';
    this.gameId = 'paint_' + this.mode; this.sceneName = 'paint'; this.hint = 'Draw on the left: the mirror copies it on the right!';
  }
  async start() {
    this.pops = new Pops(); this.strokes = []; this.cur = null; this.ink = INKS[this.mode][0]; this.tool = 'line'; this.bg = this.mode === 'kite' ? '#FFD84D' : null;
    Voice.say(this.mode === 'kite' ? 'Paint it, then fly it!' : 'Mehndi time! So pretty!', { pitch: 1.2, speed: 1, flavour: 'soft' });
    this.menu();
  }
  get area() { const { w, h } = this.game.view; const s = Math.min(h * 0.62, w * 0.3); return { x: w / 2, y: h * 0.5, s }; }
  menu() {
    const { w, h } = this.game.view, B = [];
    TOOLS.forEach(([id, ic], i) => B.push({ x: 14, y: 70 + i * 54, w: 70, h: 46, label: ic + (this.tool === id ? '✓' : ''), size: 18, col: this.tool === id ? '#FFE08A' : '#FFF8EA', fn: () => { this.tool = id; this.menu(); } }));
    INKS[this.mode].forEach((c, i) => B.push({ x: w - 70 - (i % 2) * 56, y: 70 + Math.floor(i / 2) * 50, w: 48, h: 42, label: this.ink === c ? '✓' : '', col: c, fn: () => { this.ink = c; this.menu(); } }));
    if (this.mode === 'kite') B.push({ x: w - 126, y: 70 + Math.ceil(INKS.kite.length / 2) * 50, w: 104, h: 40, label: '🪣 Fill', size: 15, fn: () => { this.bg = this.ink; } });
    B.push({ x: 14, y: h - 70, w: 100, h: 50, label: '↩️ Undo', size: 15, fn: () => { this.strokes.pop(); } });
    B.push({ x: w - 160, y: h - 70, w: 146, h: 50, label: '✅ Done!', size: 18, col: '#7FD17A', fn: () => this.save() });
    this.btns = B;
  }
  // only the left half of the template takes paint; the right half is its mirror
  inLeft(p) { const A = this.area; return p.x < A.x + 4 && p.x > A.x - A.s * 0.95 && Math.abs(p.y - A.y) < A.s * 0.95; }
  onDown(p) {
    if (!p || this.done || !this.inLeft(p)) return;
    const A = this.area, q = { x: (p.x - A.x) / A.s, y: (p.y - A.y) / A.s };
    if (this.tool === 'line') { this.cur = { tool: 'line', ink: this.ink, pts: [q] }; this.strokes.push(this.cur); }
    else { this.strokes.push({ tool: this.tool, ink: this.ink, pts: [q] }); Audio.sfx('pop'); }
  }
  onDrag(p) { if (this.cur && this.inLeft(p)) { const A = this.area; this.cur.pts.push({ x: (p.x - A.x) / A.s, y: (p.y - A.y) / A.s }); } }
  onUp() { this.cur = null; }
  // the paint itself, in -1..1 units (s = scale)
  paint(ctx, s) {
    for (const st of this.strokes) for (const m of [1, -1]) {
      ctx.strokeStyle = st.ink; ctx.fillStyle = st.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const P = st.pts.map(q => ({ x: q.x * s * m, y: q.y * s }));
      if (st.tool === 'line') { ctx.lineWidth = s * 0.03; ctx.beginPath(); P.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); }
      else if (st.tool === 'dots') { for (let k = 0; k < 5; k++) { ell(ctx, P[0].x + Math.cos(k * 1.26) * s * 0.05, P[0].y + Math.sin(k * 1.26) * s * 0.05, s * 0.014, s * 0.014); ctx.fill(); } }
      else if (st.tool === 'flower') { for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(P[0].x + Math.cos(k * 1.05) * s * 0.035, P[0].y + Math.sin(k * 1.05) * s * 0.035, s * 0.03, s * 0.016, k * 1.05, 0, Math.PI * 2); ctx.fill(); } ell(ctx, P[0].x, P[0].y, s * 0.015, s * 0.015); ctx.fillStyle = '#FFF'; ctx.fill(); }
      else if (st.tool === 'leaf') { ctx.beginPath(); ctx.ellipse(P[0].x, P[0].y, s * 0.06, s * 0.022, m * 0.6, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.lineCap = 'butt';
  }
  shape(ctx, s) {   // the template outline
    ctx.beginPath();
    if (this.mode === 'kite') { ctx.moveTo(0, -s * 0.95); ctx.lineTo(s * 0.75, 0); ctx.lineTo(0, s * 0.95); ctx.lineTo(-s * 0.75, 0); ctx.closePath(); }
    else for (const m of [-1, 1]) {   // two hands, palms up, mirrored
      ctx.save(); ctx.scale(m, 1); const cx = s * 0.48;
      ctx.moveTo(cx - s * 0.28, s * 0.9); ctx.lineTo(cx - s * 0.3, s * 0.1);
      for (let f = 0; f < 4; f++) { const fx = cx - s * 0.27 + f * s * 0.17, top = -s * (0.55 + (f === 1 || f === 2 ? 0.25 : 0.12)); ctx.lineTo(fx, -s * 0.1); ctx.lineTo(fx, top); ctx.arc(fx + s * 0.07, top, s * 0.07, Math.PI, 0); ctx.lineTo(fx + s * 0.14, -s * 0.1); }
      ctx.lineTo(cx + s * 0.38, s * 0.05); ctx.lineTo(cx + s * 0.5, -s * 0.2); ctx.arc(cx + s * 0.55, -s * 0.15, s * 0.07, -Math.PI * 0.8, Math.PI * 0.3); ctx.lineTo(cx + s * 0.3, s * 0.4); ctx.lineTo(cx + s * 0.28, s * 0.9); ctx.closePath();
      ctx.restore();
    }
  }
  render(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y);
    this.shape(ctx, s); ctx.fillStyle = this.mode === 'kite' ? this.bg : '#F2C9A0'; ctx.fill();
    ctx.save(); this.shape(ctx, s); ctx.clip(); this.paint(ctx, s); ctx.restore();
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; this.shape(ctx, s); ctx.stroke();
    if (this.mode === 'kite') { ctx.beginPath(); ctx.moveTo(0, -s * 0.95); ctx.lineTo(0, s * 0.95); ctx.moveTo(-s * 0.75, 0); ctx.lineTo(s * 0.75, 0); ctx.strokeStyle = 'rgba(90,60,30,.5)'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  }
  save() {
    if (!this.strokes.length) { Audio.sfx('oops'); this.pops.add('Draw something first! 🎨', this.area.x, 120, '#fff', 24); return; }
    const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d');
    this.render(g, 80, 80, 76);
    const st = lahoreSave(), url = c.toDataURL('image/png');
    if (this.mode === 'kite') { st.kiteArt = url; st.kite = 'mine'; }
    else { (st.mehndi ||= []).unshift(url); st.mehndi = st.mehndi.slice(0, 6); }
    Save.write(); this.btns = [];
    const n = this.strokes.length, stars = n >= 8 ? 3 : n >= 4 ? 2 : 1;
    this.finish({ stars, title: this.mode === 'kite' ? '🪁 Your own kite!' : '✋ Beautiful mehndi!', quest: 'paint_' + this.mode, lines: this.mode === 'kite' ? ['Bilal: “Wah! Fly it in the park: it’s ready!”', 'Your kite flies in 🪁 Kite Flying now.'] : ['Saved as a sticker in your 📒 Passport.', 'Auntie: “Bohat khoobsurat! Very beautiful!”'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, A = this.area;
    ctx.fillStyle = this.mode === 'kite' ? '#DFF3FF' : '#FFF1E0'; ctx.fillRect(0, 0, w, h);
    this.render(ctx, A.x, A.y, A.s);
    ctx.strokeStyle = 'rgba(122,59,42,.35)'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(A.x, A.y - A.s); ctx.lineTo(A.x, A.y + A.s); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, '✏️ draw here', A.x - A.s * 0.5, A.y + A.s + 14, { size: 14, color: '#7A3B2A', stroke: null });
    text(ctx, '🪞 mirror', A.x + A.s * 0.5, A.y + A.s + 14, { size: 14, color: '#7A3B2A', stroke: null });
    this.drawBtns(ctx, text);
    this.pops.draw(ctx, 1 / 60, text);
  }
}
