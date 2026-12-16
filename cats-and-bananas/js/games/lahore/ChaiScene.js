// ☕ Make chai with Chacha Akram: 1) boil the water (tap when the bubbles are just right),
// 2) add things in the order he calls (tea leaves, milk, sugar, cardamom), 3) pour from up high
// for the froth: hold to pour, let go at the line. Three steps, up to three stars.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';

const INGR = [
  { id: 'patti', name: 'Tea leaves', icon: '🍃', urdu: 'Patti', color: '#5A3B1E' },
  { id: 'doodh', name: 'Milk', icon: '🥛', urdu: 'Doodh', color: '#FFFFFF' },
  { id: 'cheeni', name: 'Sugar', icon: '🍚', urdu: 'Cheeni', color: '#F4F4F4' },
  { id: 'elaichi', name: 'Cardamom', icon: '🌿', urdu: 'Elaichi', color: '#7FB24A' },
];
const AKRAM = { pitch: 0.75, speed: 0.85, flavour: 'deep' };

export class ChaiScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Chai with Chacha Akram'; this.icon = '☕'; this.gameId = 'chai'; this.sceneName = 'chai'; this.hint = 'Tap when the bubbles fill the green part!'; }
  async start() {
    this.step = 'boil'; this.heat = 0; this.score = 0; this.pops = new Pops();
    this.order = [...INGR].sort(() => Math.random() - 0.5).slice(0, this.little ? 2 : this.pro ? 4 : 3);
    this.got = []; this.fill = 0; this.froth = 0; this.potY = 0; this.pouring = false; this.color = '#BFE9FF';
    this.say('Step 1 of 3: boil the water');
    Voice.say('Pehle pani ubalo!', AKRAM);
  }
  onDown(p) {
    if (this.done) return;
    if (this.step === 'boil') {
      const zone = this.little ? [0.45, 0.95] : this.pro ? [0.68, 0.84] : [0.6, 0.9];
      const ok = this.heat >= zone[0] && this.heat <= zone[1];
      if (ok) { this.score++; Audio.sfx('chime'); this.pops.add('Shabash! 🔥', 480, 200, '#FFE06B'); } else { Audio.sfx('splash'); this.pops.add(this.heat < zone[0] ? 'Not hot yet…' : 'Too bubbly!', 480, 200); }
      return this.toAdd();
    }
    if (this.step === 'add' && p) {
      const { w } = this.game.view, i = INGR.findIndex((_, k) => Math.abs(p.x - (w / 2 - 210 + k * 140)) < 60 && p.y > 400);
      if (i < 0) return;
      const want = this.order[this.got.length], ing = INGR[i];
      if (ing.id === want.id) {
        this.got.push(ing); Audio.sfx('drip'); this.pops.add(`${ing.icon} ${ing.urdu}!`, w / 2, 220, '#fff');
        this.color = this.got.some(g => g.id === 'patti') ? (this.got.some(g => g.id === 'doodh') ? '#C8935A' : '#7A4E2D') : this.got.some(g => g.id === 'doodh') ? '#F4EDE0' : this.color;
        if (this.got.length === this.order.length) { if (!this.miss) this.score++; this.toPour(); }
      } else { this.miss = true; Audio.sfx('oops'); this.pops.add(`Not yet! First: ${want.icon}`, w / 2, 220, '#FFB3B3', 24); }
      return;
    }
    if (this.step === 'pour') { this.pouring = true; Audio.sfx('drip'); }
  }
  onUp() {
    if (this.step !== 'pour' || !this.pouring) return;
    this.pouring = false;
    const line = [0.78, this.little ? 1.02 : 0.95];
    const good = this.fill >= line[0] && this.fill <= line[1];
    if (good) this.score++;
    this.step = 'end';
    const stars = Math.max(1, this.score), froth = this.froth > 0.5;
    learnPhrase('ur', 'mazaydar');
    Voice.say(stars === 3 ? 'Wah! Bohat acha!' : 'Shabash!', AKRAM);
    setTimeout(() => this.finish({ stars, title: stars === 3 ? '☕ Perfect chai! Wah!' : '☕ A cup of chai!', quest: 'chai',
      lines: [good ? `Filled just right${froth ? ', with lovely froth from pouring high!' : '!'}` : this.fill > line[1] ? 'Oops, it spilled a little! Chacha Akram laughs.' : 'A little more next time!',
        'Chacha Akram: “Mazaydar! (Delicious!) You are a real chai-wala now.”'] }), 900);
  }
  toAdd() {
    this.step = 'add'; this.say('Step 2 of 3: add in order');
    this.tip(`Chacha Akram says: ${this.order.map(o => `${o.icon} ${o.urdu}`).join(', then ')}!`);
    Voice.say(this.order.map(o => o.urdu).join(', '), AKRAM);
  }
  toPour() {
    this.step = 'pour'; this.say('Step 3 of 3: pour from high!');
    this.tip('Hold to pour, let go at the line. Pour while the pot is HIGH for froth!');
  }

  update(dt) {
    super.update(dt);
    if (this.step === 'boil') { this.heat += dt * (this.little ? 0.22 : this.pro ? 0.38 : 0.3); if (this.heat > 1.15) { Audio.sfx('splash'); this.pops.add('Boiled over! Again…', 480, 200); this.heat = 0; } }
    if (this.step === 'pour') {
      this.potY = (Math.sin(this.t * 2.2) + 1) / 2;       // 0 = low, 1 = high
      if (this.pouring) { this.fill += dt * 0.45; this.froth += dt * this.potY * 0.9; if (Math.random() < dt * 8) Audio.tone(900 + Math.random() * 400, 0.04, { vol: 0.03 }); }
      if (this.fill > 1.15) this.onUp();
    }
  }

  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, cx = w / 2;
    // the dhaba: warm wall, a shelf of glasses, the counter
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#F5E1C0'); g.addColorStop(1, '#E2BE8E'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#9A6334'; ctx.fillRect(0, h * 0.72, w, h * 0.28); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, h * 0.72); ctx.lineTo(w, h * 0.72); ctx.stroke();
    for (let i = 0; i < 9; i++) { ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(ctx, 40 + i * 50, 60, 26, 36, 4); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#7A4E2D'; ctx.fillRect(30, 98, 460, 10);
    // stove and pot
    const px = this.step === 'pour' ? cx - 120 : cx, py = this.step === 'pour' ? h * 0.3 - this.potY * 110 : h * 0.55;
    if (this.step !== 'pour') { ctx.fillStyle = '#6B6F78'; rr(ctx, cx - 90, h * 0.6, 180, 90, 8); ctx.fill(); ctx.stroke(); for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#FF9F1C' : '#FFD84D'; ell(ctx, cx - 50 + i * 25, h * 0.6 - 4 + Math.sin(t * 14 + i) * 3, 8, 13); ctx.fill(); } }
    ctx.save(); ctx.translate(px, py); if (this.step === 'pour') ctx.rotate(this.pouring ? 0.9 : 0.3);
    ctx.fillStyle = '#C0C6CE'; rr(ctx, -70, -80, 140, 90, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = this.color; ell(ctx, 0, -78, 62, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9A6334'; rr(ctx, 66, -60, 60, 12, 5); ctx.fill(); ctx.stroke();
    if (this.step === 'boil' || this.step === 'add') { const n = Math.floor(this.heat * 12); for (let i = 0; i < n; i++) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ell(ctx, -50 + ((i * 37) % 100), -80 - ((t * 60 + i * 13) % 20), 4 + (i % 3), 4 + (i % 3)); ctx.fill(); } }
    ctx.restore();
    // steam
    ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; ell(ctx, px + Math.sin(t + i) * 20, py - 100 - k * 90, 10 + k * 14, 8 + k * 10); ctx.fill(); }
    if (this.step === 'boil') this.meter(ctx, w - 90, 120, this.heat, this.little ? [0.45, 0.95] : this.pro ? [0.68, 0.84] : [0.6, 0.9], '🔥');
    if (this.step === 'add') {
      INGR.forEach((ing, k) => {
        const x = cx - 210 + k * 140, y = h - 70, used = this.got.includes(ing);
        ctx.globalAlpha = used ? 0.35 : 1; ctx.fillStyle = '#FFF8EA'; rr(ctx, x - 55, y - 50, 110, 96, 14); ctx.fill(); ctx.stroke();
        ctx.font = '40px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ing.icon, x, y + 4);
        text(ctx, ing.urdu, x, y + 34, { size: 16, color: '#4A3B2A', stroke: null, width: 0 }); ctx.globalAlpha = 1;
      });
      text(ctx, `${this.got.length} / ${this.order.length}`, cx, 150, { size: 26 });
    }
    if (this.step === 'pour' || this.step === 'end') {
      // the glass on the counter, filling
      const gx = cx + 120, gy = h * 0.72;
      if (this.pouring) { ctx.strokeStyle = '#C8935A'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(px + 70, py - 30); ctx.quadraticCurveTo(gx, py, gx, gy - 20); ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; }
      ctx.fillStyle = 'rgba(220,240,255,.7)'; ctx.beginPath(); ctx.moveTo(gx - 36, gy - 130); ctx.lineTo(gx + 36, gy - 130); ctx.lineTo(gx + 28, gy); ctx.lineTo(gx - 28, gy); ctx.closePath(); ctx.fill();
      const f = Math.min(1.1, this.fill), top = gy - 126 * Math.min(1, f);
      ctx.save(); ctx.clip(); ctx.fillStyle = '#C8935A'; ctx.fillRect(gx - 40, top, 80, gy - top); ctx.fillStyle = '#F4E3C3'; ctx.fillRect(gx - 40, top - 2, 80, Math.min(26, this.froth * 18)); ctx.restore();
      ctx.beginPath(); ctx.moveTo(gx - 36, gy - 130); ctx.lineTo(gx - 28, gy); ctx.lineTo(gx + 28, gy); ctx.lineTo(gx + 36, gy - 130); ctx.stroke();
      ctx.setLineDash([6, 5]); ctx.strokeStyle = '#3FAE5A'; ctx.beginPath(); ctx.moveTo(gx - 50, gy - 126 * 0.78); ctx.lineTo(gx + 50, gy - 126 * 0.78); ctx.stroke(); ctx.setLineDash([]);
      if (this.fill > 1) { ctx.fillStyle = '#C8935A'; ell(ctx, gx + 50, gy + 6, 30, 6); ctx.fill(); }
      text(ctx, this.potY > 0.6 ? '⬆️ HIGH = froth!' : '', px, py - 140, { size: 18 });
    }
    this.pops.draw(ctx, 1 / 60, text);
  }
  meter(ctx, x, y, v, zone, icon) {
    const H = 260; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.fillStyle = '#FFF8EA'; rr(ctx, x - 22, y, 44, H, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(63,174,90,.45)'; ctx.fillRect(x - 18, y + H - H * zone[1], 36, H * (zone[1] - zone[0]));
    ctx.fillStyle = '#FF6B6B'; ctx.fillRect(x - 12, y + H - H * Math.min(1, v), 24, H * Math.min(1, v));
    ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(icon, x, y + H + 32);
  }
}
