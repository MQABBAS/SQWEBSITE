// 🍥 Make jalebi with Hafeez Sahib: swirl the batter into the hot oil (draw a spiral with your
// finger: about two and a half turns), then lift each one out when it turns golden and dip it in
// the syrup. Three jalebi, up to three stars.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';

const HAFEEZ = { pitch: 0.9, speed: 1.05, flavour: 'bubbly' };
const N = 3;

export class JalebiScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Jalebi at Hafeez Sweets'; this.icon = '🍥'; this.gameId = 'jalebi'; this.sceneName = 'jalebi'; this.hint = 'Draw a spiral in the oil: round and round!'; }
  async start() {
    this.pops = new Pops(); this.made = []; this.cur = null; this.step = 'swirl'; this.points = 0;
    this.say(`Jalebi 1 of ${N}: swirl!`);
    Voice.say('Garam garam jalebi!', HAFEEZ);
  }
  get pan() { const { w, h } = this.game.view; return { x: w / 2, y: h * 0.56, r: Math.min(200, h * 0.32) }; }
  onDown(p) {
    if (this.done) return;
    if (this.step === 'swirl') {
      const P = this.pan;
      if (!p) {   // keyboard: Hafeez Sahib helps you swirl a neat one
        const pts = []; for (let a = 0; a < 2.5 * 2 * Math.PI; a += 0.25) { const r = 12 + a * 9; pts.push({ x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r }); }
        this.cur = { pts, turns: 2.5, last: 0, cook: 0 }; return this.onUp();
      } if (Math.hypot(p.x - P.x, p.y - P.y) > P.r) return;
      this.cur = { pts: [p], turns: 0, last: Math.atan2(p.y - P.y, p.x - P.x), cook: 0 };
      return;
    }
    if (this.step === 'fry') this.lift();
  }
  onDrag(p) {
    if (this.step !== 'swirl' || !this.cur) return;
    const P = this.pan, a = Math.atan2(p.y - P.y, p.x - P.x);
    let d = a - this.cur.last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    this.cur.turns += d / (2 * Math.PI); this.cur.last = a;
    if (Math.hypot(p.x - P.x, p.y - P.y) < P.r) this.cur.pts.push(p);
    if (Math.random() < 0.3) Audio.tone(300 + Math.random() * 100, 0.05, { type: 'triangle', vol: 0.03 });
  }
  onUp() {
    if (this.step !== 'swirl' || !this.cur) return;
    const turns = Math.abs(this.cur.turns), c = this.cur; this.cur = null;
    if (c.pts.length < 8) return;
    const good = this.little ? turns > 1 : turns > 1.7 && turns < 3.6;
    c.shape = good ? 1 : 0; c.turns = turns;
    this.pops.add(good ? 'A perfect swirl! 🌀' : turns < 1.7 ? 'More circles next time!' : 'Wow, lots of circles!', this.pan.x, 120, good ? '#FFE06B' : '#fff');
    Audio.sfx('splash');
    this.made.push(c);
    this.step = 'fry'; this.say('Lift it out when it’s GOLDEN!'); this.tip('Tap when the jalebi is golden (not pale, not dark)!');
  }
  lift() {
    const c = this.made[this.made.length - 1]; if (!c || c.lifted) return;
    const k = c.cook, good = this.little ? k > 0.35 && k < 0.95 : this.pro ? k > 0.52 && k < 0.72 : k > 0.45 && k < 0.8;
    c.lifted = true; c.gold = good ? 1 : 0;
    this.points += c.shape + c.gold;
    Audio.sfx(good ? 'chime' : 'oops');
    this.pops.add(good ? 'Golden! Into the syrup… 🍯' : k < 0.45 ? 'A bit pale!' : 'A bit crispy!', this.pan.x, 120, good ? '#FFE06B' : '#fff');
    if (this.made.length >= N) return setTimeout(() => this.end(), 900);
    setTimeout(() => { this.step = 'swirl'; this.say(`Jalebi ${this.made.length + 1} of ${N}: swirl!`); this.tip('Draw a spiral in the oil: round and round!'); }, 700);
  }
  end() {
    const max = N * 2, stars = this.points >= max - 1 ? 3 : this.points >= max / 2 ? 2 : 1;
    learnPhrase('ur', 'mazaydar');
    Voice.say(stars === 3 ? 'Mazaydar! Wah wah!' : 'Shabash!', HAFEEZ);
    this.finish({ stars, title: stars === 3 ? '🍥 Perfect jalebi!' : '🍥 Sticky, sweet jalebi!', quest: 'jalebi',
      lines: [`${this.made.filter(m => m.shape).length} perfect swirls · ${this.made.filter(m => m.gold).length} golden`, 'Hafeez Sahib: “Mazaydar! These are as good as mine!”'] });
  }
  update(dt) {
    super.update(dt);
    const c = this.made[this.made.length - 1];
    if (this.step === 'fry' && c && !c.lifted) { c.cook += dt * (this.little ? 0.16 : this.pro ? 0.3 : 0.22); if (Math.random() < dt * 20) Audio.noise(0.05, { vol: 0.02, freq: 5000, filter: 'highpass' }); if (c.cook > 1.2) this.lift(); }
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, P = this.pan;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#FFEFF4'); g.addColorStop(1, '#F4C9D6'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // the sweet shop shelves behind
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    for (let r = 0; r < 2; r++) { ctx.fillStyle = '#C98B4F'; ctx.fillRect(20, 80 + r * 70, 240, 10); ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ['🍥', '🟠', '🟨', '🟤', '🍥'].forEach((e, i) => ctx.fillText(e, 44 + i * 48, 76 + r * 70)); }
    // the karahi of hot oil on a flame
    for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#FF9F1C' : '#FFD84D'; ell(ctx, P.x - P.r * 0.7 + i * P.r * 0.23, P.y + P.r * 0.95 + Math.sin(t * 14 + i) * 3, 10, 16); ctx.fill(); }
    ctx.fillStyle = '#3B3F47'; ell(ctx, P.x, P.y, P.r + 14, (P.r + 14) * 0.62); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E9B44C'; ell(ctx, P.x, P.y, P.r, P.r * 0.58); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 14; i++) { const a = i * 2.4 + t * 0.6, rr2 = (i * 37 % 100) / 100 * P.r * 0.9; ell(ctx, P.x + Math.cos(a) * rr2, P.y + Math.sin(a) * rr2 * 0.58, 3, 2); ctx.fill(); }
    // jalebi being drawn and frying (squashed into the pan's perspective)
    const draw = (c, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); c.pts.forEach((p, i) => { const y = P.y + (p.y - P.y) * 0.58; if (i) ctx.lineTo(p.x, y); else ctx.moveTo(p.x, y); }); ctx.stroke(); };
    const last = this.made[this.made.length - 1];
    if (last && !last.lifted) { const k = Math.min(1.2, last.cook), col = k < 0.45 ? '#FFE8A8' : k < 0.8 ? '#F28C1C' : '#9A4A12'; draw(last, OUT, 13); draw(last, col, 8); }
    if (this.cur) { draw(this.cur, OUT, 13); draw(this.cur, '#FFF4C8', 8); text(ctx, `${Math.abs(this.cur.turns).toFixed(1)} turns`, P.x, P.y - P.r - 30, { size: 20 }); }
    ctx.lineCap = 'butt'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    // the finished plate
    ctx.fillStyle = '#fff'; ell(ctx, w - 120, h - 80, 90, 26); ctx.fill(); ctx.stroke();
    this.made.filter(m => m.lifted).forEach((m, i) => { ctx.save(); ctx.translate(w - 170 + i * 50, h - 90); ctx.strokeStyle = OUT; ctx.lineWidth = 9; ctx.beginPath(); for (let a = 0; a < 14; a += 0.3) ctx.lineTo(Math.cos(a) * a * 1.4, Math.sin(a) * a * 0.7); ctx.stroke(); ctx.strokeStyle = m.gold ? '#F28C1C' : '#E9C26B'; ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); });
    if (this.step === 'fry' && last && !last.lifted) {   // a colour guide: pale → golden → dark
      const x0 = w / 2 - 120, y0 = 70; ['#FFE8A8', '#F28C1C', '#9A4A12'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x0 + i * 80, y0, 80, 18); }); ctx.strokeRect(x0, y0, 240, 18);
      ctx.fillStyle = OUT; ctx.beginPath(); const mx = x0 + Math.min(1.2, last.cook) / 1.2 * 240; ctx.moveTo(mx, y0 - 2); ctx.lineTo(mx - 8, y0 - 14); ctx.lineTo(mx + 8, y0 - 14); ctx.fill();
    }
    this.pops.draw(ctx, 1 / 60, text);
  }
}
