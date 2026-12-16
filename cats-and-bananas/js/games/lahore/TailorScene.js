// 🧵 Master Saleem's tailor shop: design your own kurta (colour, pattern, embroidery), stand still
// while he measures you (a cute little tape-measure moment), and it's stitched! You can then wear
// it from the 👕 Wardrobe in every game (the "Lahore Kurta" in the neck slot).
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { drawCharacter, KURTA, drawKurtaFront } from '../../entities/Character.js';
import { learnPhrase } from '../../world/Talk.js';
import { lahoreSave } from '../../world/FoodUI.js';

const SALEEM = { pitch: 0.85, speed: 1, flavour: 'soft' };
export const KURTA_COLS = ['#E25C5C', '#FFB02E', '#FFD84D', '#3FAE5A', '#2E9E9E', '#5BC0FF', '#7A5CFF', '#FF8FB1', '#FFFFFF', '#2B2D42'];
export const PATTERNS = ['plain', 'stripes', 'dots', 'flowers'];
export const EMB = ['#FFD84D', '#FFFFFF', '#E25C5C', '#3FAE5A', '#5BC0FF'];

export class TailorScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Master Saleem, Tailor'; this.icon = '🧵'; this.gameId = 'tailor'; this.sceneName = 'tailor'; this.hint = 'Pick a colour, a pattern and the embroidery!'; }
  async start() {
    this.pops = new Pops();
    const st = lahoreSave(); this.look = { col: KURTA_COLS[0], pat: 'plain', emb: EMB[0], ...(st.outfit || {}) };
    this.step = 'design'; this.measure = 0;
    Voice.say('Aaiye! What shall I stitch for you?', SALEEM);
    this.menu();
  }
  menu() {
    const { w, h } = this.game.view, bx = Math.min(w * 0.55, w - 330);
    const B = [];
    KURTA_COLS.forEach((c, i) => B.push({ x: bx + (i % 5) * 58, y: 74 + Math.floor(i / 5) * 50, w: 50, h: 44, label: this.look.col === c ? '✓' : '', col: c, fn: () => { this.look.col = c; const word = { 0: 'laal', 2: 'peela', 3: 'hara', 5: 'neela', 7: 'gulabi' }[i]; if (word) learnPhrase('ur', word, { quiet: true }); this.menu(); } }));
    PATTERNS.forEach((p, i) => B.push({ x: bx + i * 72, y: 180, w: 66, h: 42, label: { plain: '▫️', stripes: '〰️', dots: '⚬', flowers: '✿' }[p] + (this.look.pat === p ? '✓' : ''), size: 18, fn: () => { this.look.pat = p; this.menu(); } }));
    EMB.forEach((c, i) => B.push({ x: bx + i * 58, y: 238, w: 50, h: 38, label: this.look.emb === c ? '✓' : '🧵', size: 16, col: c, fn: () => { this.look.emb = c; this.menu(); } }));
    B.push({ x: bx, y: 290, w: 270, h: 50, label: '✂️ Stitch it!', size: 20, col: '#7FD17A', fn: () => this.stitch() });
    this.btns = B;
  }
  stitch() {
    this.btns = []; this.step = 'measure'; this.measure = 0; this.tip('Stand still while Master Saleem measures you…');
    Voice.say('Stand still… measuring…', SALEEM); Audio.sfx('boop');
  }
  update(dt) {
    super.update(dt);
    if (this.step === 'measure') {
      this.measure += dt / 2.6;
      if (Math.random() < dt * 8) Audio.tone(1200, 0.03, { type: 'square', vol: 0.03 });
      if (this.measure >= 1) { this.step = 'sew'; this.sew = 0; this.tip('Tak-tak-tak! The sewing machine is going!'); }
    } else if (this.step === 'sew') {
      this.sew += dt / 1.8; if (Math.random() < dt * 30) Audio.tone(220, 0.02, { type: 'square', vol: 0.04 });
      if (this.sew >= 1) this.done_();
    }
  }
  done_() {
    this.step = 'done';
    const st = lahoreSave(); st.outfit = { ...this.look };
    const c = Save.data.cosmetics; if (!c.owned.includes('tailorKurta')) c.owned.push('tailorKurta'); c.equipped.neck = 'tailorKurta';
    Save.write();
    Voice.say('Mashallah! It fits perfectly!', SALEEM);
    this.finish({ stars: 3, coins: 10, title: '🧵 Your kurta is ready!', quest: 'tailor', again: true, lines: ['You are wearing it now. Change it any time in the 👕 Wardrobe (neck slot).', 'Master Saleem: “Mashallah! It fits perfectly!”'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    ctx.fillStyle = '#F7E6CF'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    // cloth rolls on the wall
    KURTA_COLS.forEach((c, i) => { ctx.fillStyle = c; rr(ctx, 16 + i * 26, 60, 22, 70, 6); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = '#B5835A'; ctx.fillRect(0, h * 0.8, w, h * 0.2);
    // you, wearing the design, big
    const cx = Math.min(w * 0.27, w * 0.5 - 130), cy = h * 0.8;
    KURTA.preview = this.look;
    drawCharacter(ctx, Save.data.hero, { x: cx, y: cy, scale: 2.2, t, anim: 'idle', cos: { ...Save.data.cosmetics.equipped, neck: 'tailorKurta' } });
    KURTA.preview = null;
    // a big preview of the front panel
    ctx.save(); ctx.translate(cx + 150, h * 0.45); ctx.scale(3, 3); drawKurtaFront(ctx, 0, 0, this.look); ctx.restore();
    if (this.step === 'measure') {
      const k = this.measure; ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx - 60, cy - 30 - k * 120); ctx.lineTo(cx + 60, cy - 30 - k * 120); ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = OUT; text(ctx, `📏 ${Math.round(20 + k * 30)} cm…`, cx, cy - 210, { size: 22 });
    }
    if (this.step === 'sew') text(ctx, '🧵 tak-tak-tak…', w / 2, h * 0.3, { size: 30 });
    if (this.step === 'design') { const bx = Math.min(w * 0.55, w - 330); text(ctx, 'Colour', bx + 140, 64, { size: 15, color: '#7A3B2A', stroke: null }); text(ctx, 'Pattern', bx + 140, 170, { size: 15, color: '#7A3B2A', stroke: null }); text(ctx, 'Embroidery', bx + 140, 228, { size: 15, color: '#7A3B2A', stroke: null }); }
    this.drawBtns(ctx, text);
    this.pops.draw(ctx, 1 / 60, text);
  }
}
