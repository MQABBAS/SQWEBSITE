// 🐴 A tonga (horse cart) ride round the old Walled City with Chacha Bashir. Hold to trot, let go
// to slow down. Stop gently at each old gate (inside the glowing zone) and Chacha tells you a
// little story about it. Clip-clop, clip-clop.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';

const BASHIR = { pitch: 0.7, speed: 0.95, flavour: 'deep' };
export const GATES = [
  { name: 'Delhi Gate', story: 'Long ago, the road from here went all the way to Delhi. Traders came with spices and cloth!' },
  { name: 'Lohari Gate', story: 'Lohar means blacksmith. Clang clang! Metal workers lived here, making pots and tools.' },
  { name: 'Bhati Gate', story: 'Poets and singers loved this corner. People still gather here for food and stories.' },
  { name: 'Kashmiri Gate', story: 'This gate faces the far mountains of Kashmir. Look at the old carved wood balconies!' },
  { name: 'Roshnai Gate', story: 'Roshni means light! Long ago, lamps glowed here all night. It was the Gate of Lights.' },
];
const GAP = 1400;

export class TongaScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Tonga Ride'; this.icon = '🐴'; this.gameId = 'tonga'; this.sceneName = 'tonga'; this.hint = 'Hold to trot. Let go to stop gently at each gate!'; }
  async start() {
    this.pops = new Pops(); this.x = 0; this.v = 0; this.gate = 0; this.good = 0; this.stopped = false; this.listen = 0;
    this.n = this.little ? 3 : 5;
    Voice.say('Chalo! Bait jao, let’s go!', BASHIR); learnPhrase('ur', 'chalo', { quiet: true });
    this.say(`Next: ${GATES[0].name}`);
  }
  gx(i) { return (i + 1) * GAP; }
  update(dt) {
    super.update(dt);
    if (this.done) return;
    if (this.listen > 0) { this.listen -= dt; this.v = 0; if (this.listen <= 0) this.nextGate(); return; }
    const go = this.down;
    this.v = go ? Math.min(this.little ? 260 : 340, this.v + dt * 220) : Math.max(0, this.v - dt * (this.little ? 320 : 240));
    this.x += this.v * dt;
    // clip-clop, faster when trotting
    this.hoof = (this.hoof || 0) + dt * (this.v / 60);
    if (this.v > 10 && this.hoof > 1) { this.hoof = 0; Audio.tone(this.clip ? 900 : 700, 0.04, { type: 'square', vol: 0.06 }); this.clip = !this.clip; }
    const gx = this.gx(this.gate), d = this.x - gx;
    if (this.v === 0 && Math.abs(d) < (this.little ? 220 : 140)) this.arrive(Math.abs(d) < 60);
    else if (d > 260) { this.pops.add('Whoa, we passed it! 🐴', this.game.view.w / 2, 140, '#fff', 24); Audio.sfx('oops'); this.arrive(false, true); }
  }
  arrive(perfect, missed) {
    const g = GATES[this.gate];
    if (!missed) { this.good += perfect ? 2 : 1; Audio.sfx('chime'); this.pops.add(perfect ? 'Perfect stop! ⭐' : 'Nice stop!', this.game.view.w / 2, 140, '#FFE06B', 26); }
    this.story = `${g.name}: ${g.story}`; Voice.say(g.story, BASHIR);
    this.listen = missed ? 2.5 : 4.5; this.v = 0;
  }
  nextGate() {
    this.story = null; this.gate++;
    if (this.gate >= this.n) return this.end();
    this.x = Math.max(this.x, this.gx(this.gate - 1)); this.say(`Next: ${GATES[this.gate].name}`);
  }
  end() {
    const max = this.n * 2, stars = this.good >= max - 1 ? 3 : this.good >= this.n ? 2 : 1;
    Voice.say('Shukriya! Khuda Hafiz!', BASHIR); learnPhrase('ur', 'khudahafiz', { quiet: true });
    this.finish({ stars, title: '🐴 What a ride!', quest: 'tonga', lines: [`${this.n} old gates visited`, 'Chacha Bashir: “Shukriya! My horse Badshah liked you. Khuda Hafiz!”'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, cam = this.x - w * 0.35, gy = h * 0.74;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#FFD9A8'); g.addColorStop(0.7, '#FFF1D6'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    // old city houses far behind
    const off = (cam * 0.4) % 140;
    for (let x = -off - 140; x < w + 140; x += 140) { const k = Math.floor((x + cam * 0.4) / 140); ctx.fillStyle = ['#E3B98A', '#D9A574', '#EBC79C'][((k % 3) + 3) % 3]; const hh = 120 + (((k * 47) % 60) + 60) % 60; ctx.fillRect(x, gy - 40 - hh, 120, hh); ctx.strokeRect(x, gy - 40 - hh, 120, hh); ctx.fillStyle = '#8A5A35'; rr(ctx, x + 30, gy - 40 - hh + 26, 60, 26, 4); ctx.fill(); ctx.stroke(); }
    // the gates
    for (let i = 0; i < this.n; i++) {
      const x = this.gx(i) - cam; if (x < -300 || x > w + 300) continue;
      if (i === this.gate) { ctx.fillStyle = 'rgba(255,220,80,.35)'; ctx.fillRect(x - (this.little ? 220 : 140), gy - 4, (this.little ? 440 : 280), 30); }
      ctx.fillStyle = '#C9573E'; ctx.fillRect(x - 110, gy - 220, 220, 220); ctx.strokeRect(x - 110, gy - 220, 220, 220);
      ctx.fillStyle = '#5A2A1E'; ctx.beginPath(); ctx.moveTo(x - 50, gy); ctx.lineTo(x - 50, gy - 120); ctx.quadraticCurveTo(x, gy - 190, x + 50, gy - 120); ctx.lineTo(x + 50, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF1D6'; rr(ctx, x - 90, gy - 250, 180, 30, 8); ctx.fill(); ctx.stroke();
      text(ctx, GATES[i].name, x, gy - 235, { size: 16, color: '#7A3B2A', stroke: null });
    }
    // the road
    ctx.fillStyle = '#C9A46A'; ctx.fillRect(0, gy, w, h - gy);
    ctx.fillStyle = '#B8915A'; for (let x = -(cam % 60); x < w; x += 60) ctx.fillRect(x, gy + 30, 30, 6);
    // the tonga: cart, wheel, horse
    const tx = w * 0.35, bob = this.v > 10 ? Math.abs(Math.sin(t * 10)) * 4 : 0, leg = this.v > 10 ? Math.sin(t * 12) * 10 : 0;
    ctx.fillStyle = '#7A4E2D'; ell(ctx, tx - 40, gy - 30, 30, 30); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(tx - 40, gy - 30); ctx.rotate(this.x / 30); for (let k = 0; k < 6; k++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 0); ctx.stroke(); } ctx.restore();
    ctx.fillStyle = '#FFD84D'; rr(ctx, tx - 90, gy - 90 - bob, 110, 50, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E25C5C'; rr(ctx, tx - 96, gy - 130 - bob, 122, 14, 6); ctx.fill(); ctx.stroke();
    ctx.font = '40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🧑', tx - 50, gy - 108 - bob); ctx.fillText('👴', tx + 4, gy - 108 - bob);
    ctx.beginPath(); ctx.moveTo(tx + 20, gy - 60); ctx.lineTo(tx + 80, gy - 70); ctx.stroke();
    const hx = tx + 120;
    ctx.fillStyle = '#A0703F'; ctx.lineWidth = 6; ctx.strokeStyle = '#7A5230';
    for (const [dx, s] of [[-28, 1], [-16, -1], [24, -1], [36, 1]]) { ctx.beginPath(); ctx.moveTo(hx + dx, gy - 56); ctx.lineTo(hx + dx + leg * s * 0.6, gy - 4); ctx.stroke(); }
    ctx.lineWidth = 3; ctx.strokeStyle = OUT; rr(ctx, hx - 44, gy - 96 - bob, 96, 44, 20); ctx.fill(); ctx.stroke();
    rr(ctx, hx + 36, gy - 138 - bob, 22, 52, 8); ctx.fill(); ctx.stroke(); ell(ctx, hx + 58, gy - 138 - bob, 22, 13); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E25C5C'; ell(ctx, hx + 44, gy - 152 - bob, 6, 6); ctx.fill();
    ctx.fillStyle = OUT; ell(ctx, hx + 62, gy - 142 - bob, 2.5, 2.5); ctx.fill();
    // the speedometer and the story card
    text(ctx, this.v > 200 ? '🐴💨 Trotting!' : this.v > 10 ? '🐴 Walking' : '🐴 Stopped', 90, h - 30, { size: 18 });
    if (this.story) {
      ctx.font = '600 16px Fredoka, sans-serif'; const bw = Math.min(w - 40, ctx.measureText(this.story).width + 40);
      ctx.fillStyle = 'rgba(255,248,234,.96)'; rr(ctx, w / 2 - bw / 2, 64, bw, 48, 14); ctx.fill(); ctx.stroke();
      text(ctx, this.story, w / 2, 88, { size: 16, color: '#3A2A1A', stroke: null });
    }
    this.pops.draw(ctx, 1 / 60, text);
  }
}
