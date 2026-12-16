// ⛲ Shalimar fountain music. Five fountains in the long pool each sing a note. The gardener,
// Baba Fazal, plays a little tune with them; play it back by tapping the fountains in the same
// order. Three tunes, each a bit longer. In the evening the jets light up in colours.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';

const FAZAL = { pitch: 0.75, speed: 0.9, flavour: 'deep' };
const NOTES = [523.25, 587.33, 659.25, 783.99, 880];      // a bright five-note scale
const COLS = ['#FF6B6B', '#FFD84D', '#7FD17A', '#5BC0FF', '#C58CFF'];

export class FountainScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Shalimar Fountains'; this.icon = '⛲'; this.gameId = 'fountains'; this.sceneName = 'fountains'; this.hint = 'Watch Baba Fazal’s tune, then tap the fountains in the same order!'; }
  async start() {
    this.pops = new Pops(); this.round = 0; this.mistakes = 0; this.jets = NOTES.map(() => 0);
    this.lens = this.little ? [3, 3, 4] : this.pro ? [4, 6, 8] : [3, 5, 6];
    let k = Date.now() % 9973; this.rand = () => { k = (k * 9301 + 49297) % 233280; return k / 233280; };
    Voice.say('Wah! Listen to the fountains sing!', FAZAL); learnPhrase('ur', 'wah', { quiet: true });
    setTimeout(() => this.newTune(), 1400);
  }
  newTune() {
    const n = this.lens[this.round]; this.tune = [];
    for (let i = 0; i < n; i++) { let v; do v = Math.floor(this.rand() * 5); while (i && v === this.tune[i - 1] && this.rand() < 0.7); this.tune.push(v); }
    this.pos = 0; this.say(`Tune ${this.round + 1} of 3: listen…`); this.play();
  }
  play() {
    this.listening = false;
    this.tune.forEach((v, i) => setTimeout(() => { if (!this.done) this.sing(v); }, 300 + i * (this.little ? 750 : 600)));
    setTimeout(() => { if (this.done) return; this.listening = true; this.say(`Your turn! (${this.tune.length} notes)`); }, 300 + this.tune.length * (this.little ? 750 : 600));
  }
  sing(v) { this.jets[v] = 1; Audio.tone(NOTES[v], 0.4, { type: 'triangle', vol: 0.25 }); Audio.tone(NOTES[v] * 2, 0.3, { vol: 0.06 }); }
  get spots() { const { w, h } = this.game.view; return NOTES.map((_, i) => ({ x: w * (0.18 + i * 0.16), y: h * 0.62 })); }
  onDown(p) {
    if (!this.listening || this.done) return;
    const S = this.spots;
    const i = p ? S.findIndex(s => Math.hypot(s.x - p.x, s.y - p.y) < 70) : this.tune[this.pos];
    if (i >= 0) this.press(i);
  }
  press(i) {
    if (!this.listening || this.done) return;
    this.sing(i);
    if (i === this.tune[this.pos]) {
      this.pos++;
      if (this.pos >= this.tune.length) {
        this.listening = false; this.round++;
        this.pops.add(['Wah! 🎶', 'Bohat acha! ✨', 'Beautiful! 🌸'][this.round - 1] || 'Wah!', this.game.view.w / 2, 140, '#FFE06B', 34);
        Audio.sfx('chime');
        if (this.round >= 3) return setTimeout(() => this.end(), 900);
        setTimeout(() => this.newTune(), 1500);
      }
    } else {
      this.mistakes++; this.listening = false; Audio.sfx('oops');
      this.pops.add('Oops! Listen again 👂', this.game.view.w / 2, 140, '#fff', 26);
      this.pos = 0; setTimeout(() => this.play(), 1100);
    }
  }
  end() {
    const stars = this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
    Voice.say('Shabash! The garden is singing!', FAZAL);
    this.finish({ stars, title: '⛲ The fountains sing!', quest: 'fountains', lines: [`3 tunes played · ${this.mistakes} oops`, 'Baba Fazal: “Long ago, these gardens were built for music and water. Wah!”'] });
  }
  update(dt) { super.update(dt); this.jets = this.jets.map(j => Math.max(0, j - dt * 1.6)); }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#FFC9A8'); g.addColorStop(0.5, '#FFE6C7'); g.addColorStop(1, '#BFE3A2'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    // the red-stone pavilion and cypress trees behind
    ctx.fillStyle = '#C9573E'; rr(ctx, w / 2 - 160, h * 0.16, 320, h * 0.26, 8); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#8A3A26'; const ax = w / 2 - 120 + i * 80; ctx.beginPath(); ctx.moveTo(ax - 24, h * 0.42); ctx.lineTo(ax - 24, h * 0.27); ctx.quadraticCurveTo(ax, h * 0.2, ax + 24, h * 0.27); ctx.lineTo(ax + 24, h * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    for (const x of [w * 0.08, w * 0.2, w * 0.8, w * 0.92]) { ctx.fillStyle = '#2F7A3F'; ctx.beginPath(); ctx.moveTo(x, h * 0.12); ctx.quadraticCurveTo(x + 26, h * 0.3, x + 16, h * 0.46); ctx.lineTo(x - 16, h * 0.46); ctx.quadraticCurveTo(x - 26, h * 0.3, x, h * 0.12); ctx.fill(); ctx.stroke(); }
    // the long pool
    ctx.fillStyle = '#F4EFE6'; rr(ctx, w * 0.06, h * 0.5, w * 0.88, h * 0.3, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5BB8E6'; rr(ctx, w * 0.08, h * 0.53, w * 0.84, h * 0.24, 8); ctx.fill();
    // the fountains: a ring you tap, and a jet that leaps when it sings
    this.spots.forEach((s, i) => {
      const j = this.jets[i], hgt = 40 + j * 150;
      ctx.fillStyle = COLS[i]; ctx.globalAlpha = 0.35 + j * 0.5; ell(ctx, s.x, s.y, 50, 18); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = OUT; ell(ctx, s.x, s.y, 50, 18); ctx.stroke();
      ctx.strokeStyle = j > 0.05 ? COLS[i] : 'rgba(255,255,255,.9)'; ctx.lineWidth = 6 + j * 6; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - hgt); ctx.stroke();
      ctx.fillStyle = 'rgba(230,245,255,.9)';
      for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.4, r = (t * 1.5 + k * 0.17) % 1; ell(ctx, s.x + Math.cos(a) * 30 * r, s.y - hgt + r * r * hgt * 0.8, 3, 3); ctx.fill(); }
      ctx.lineWidth = 3; ctx.strokeStyle = OUT;
      text(ctx, '♪', s.x, s.y + 40, { size: 22, color: COLS[i] });
    });
    // progress dots for the tune
    if (this.tune) this.tune.forEach((v, i) => { ctx.fillStyle = i < this.pos ? COLS[v] : 'rgba(255,255,255,.6)'; ell(ctx, w / 2 - (this.tune.length - 1) * 14 + i * 28, h * 0.92, 9, 9); ctx.fill(); ctx.stroke(); });
    this.pops.draw(ctx, 1 / 60, text);
  }
}
