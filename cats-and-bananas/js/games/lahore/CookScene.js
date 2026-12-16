// 👩‍🍳 Make Lahore street food yourself (one scene, five dishes; data.dish picks which):
//   golgappay: hold to pour the tangy water, let go at the line, don't spill! (5 puris)
//   paratha:   flip it when the bottom turns golden, both sides (3 parathas)
//   lassi:     shake to the beat of the dhol (tap when the ring reaches the glass)
//   kulfi:     the customer wants flavours in order: remember and tap them
//   chaat:     add exactly the toppings the customer asks for
// Each one you make goes in your "made it myself" list and ticks the Taste of Lahore book.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';
import { lahoreSave } from '../../world/FoodUI.js';
import { FOODS } from '../../world/Food.js';

const COOK = { pitch: 0.95, speed: 1.1, flavour: 'bubbly' };
const KULFI = [['pista', '🟢', '#8BC34A'], ['mango', '🟠', '#FFB02E'], ['malai', '⚪', '#FFF4DC'], ['badam', '🟤', '#C98B4F'], ['strawberry', '🩷', '#FF8FB1']];
const TOPS = [['yoghurt', '🥛'], ['chickpeas', '🫘'], ['potato', '🥔'], ['chutney', '🍅'], ['sev', '✨'], ['onion', '🧅']];
const INFO = {
  golgappay: { title: 'Golgappay Cart', icon: '🥟', hint: 'Hold to pour the water. Let go at the line!' },
  paratha: { title: 'Paratha Pan', icon: '🥞', hint: 'Tap to flip when the bottom is golden!' },
  lassi: { title: 'Lassi Shake', icon: '🥭', hint: 'Tap when the ring hits the glass: shake to the dhol beat!' },
  kulfi: { title: 'Kulfi Wala', icon: '🍦', hint: 'Remember the flavours, then tap them in order!' },
  chaat: { title: 'Chaat Corner', icon: '🥗', hint: 'Add only the toppings the customer wants!' },
};

export class CookScene extends MiniScene {
  constructor(g, d) {
    super(g, d); this.dish = INFO[d?.dish] ? d.dish : 'golgappay';
    const I = INFO[this.dish]; this.title = I.title; this.icon = I.icon; this.hint = I.hint; this.gameId = 'cook_' + this.dish; this.sceneName = 'cook';
  }
  async start() {
    this.pops = new Pops(); this.pts = 0; this.max = 0; this.n = 0;
    this['start_' + this.dish]();
  }
  get mid() { const { w, h } = this.game.view; return { x: w / 2, y: h * 0.58 }; }
  good(msg, p = 1) { this.pts += p; Audio.sfx('chime'); this.pops.add(msg, this.mid.x, 120, '#FFE06B', 28); }
  meh(msg) { Audio.sfx('oops'); this.pops.add(msg, this.mid.x, 120, '#fff', 24); }

  // ---------- golgappay ----------
  start_golgappay() { this.N = 5; this.max = 5; this.fill = 0; this.line = 0.7; this.say(`Puri 1 of ${this.N}`); Voice.say('Golgappay! Khatta paani!', COOK); }
  up_golgappay(dt) { if (this.down && !this.wait) { this.fill += dt * (this.little ? 0.35 : 0.55); if (Math.random() < dt * 20) Audio.tone(500 + this.fill * 400, 0.04, { vol: 0.03 }); if (this.fill > 1.05) this.pour(); } }
  onUp_golgappay() { if (this.fill > 0.05 && !this.wait) this.pour(); }
  pour() {
    const d = Math.abs(this.fill - this.line), tol = this.little ? 0.2 : this.pro ? 0.07 : 0.12;
    if (this.fill > 1) this.meh('Splash! It spilled! 💦'); else if (d < tol) this.good('Perfect! Crunch! 😋'); else this.meh(this.fill < this.line ? 'More water next time!' : 'Nearly too full!');
    this.wait = true; this.n++;
    setTimeout(() => { this.wait = false; this.fill = 0; this.line = 0.5 + Math.random() * 0.35; if (this.n >= this.N) this.end(); else this.say(`Puri ${this.n + 1} of ${this.N}`); }, 800);
  }
  draw_golgappay(ctx) {
    const { x, y } = this.mid;
    ctx.fillStyle = '#E8B866'; ctx.beginPath(); ctx.arc(x, y, 90, Math.PI * 0.05, Math.PI * 0.95); ctx.quadraticCurveTo(x, y - 160, x + 90 * Math.cos(Math.PI * 0.05), y + 90 * Math.sin(Math.PI * 0.05)); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, 80, 0, Math.PI * 2); ctx.clip();
    const top = y + 80 - Math.min(1.05, this.fill) * 160; ctx.fillStyle = '#8BC34A'; ctx.fillRect(x - 90, top, 180, 200); ctx.restore();
    ctx.strokeStyle = '#E25C5C'; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(x - 100, y + 80 - this.line * 160); ctx.lineTo(x + 100, y + 80 - this.line * 160); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = OUT;
    ctx.fillStyle = '#C9A46A'; rr(ctx, x + 70, y - 180, 60, 50, 10); ctx.fill(); ctx.stroke();
    if (this.down && !this.wait) { ctx.strokeStyle = '#8BC34A'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x + 80, y - 130); ctx.quadraticCurveTo(x + 40, y - 120, x + 10, top); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; }
  }

  // ---------- paratha ----------
  start_paratha() { this.N = 3; this.max = 6; this.side = 0; this.cook = 0; this.flipA = 0; this.say('Paratha 1 of 3'); Voice.say('Garam paratha with butter!', COOK); }
  up_paratha(dt) { if (!this.wait) { this.cook += dt * (this.little ? 0.18 : this.pro ? 0.32 : 0.24); if (Math.random() < dt * 15) Audio.noise(0.05, { vol: 0.015, freq: 4000, filter: 'highpass' }); if (this.cook > 1.25) this.flip(); } this.flipA = Math.max(0, this.flipA - dt * 3); }
  onDown_paratha() { if (!this.wait) this.flip(); }
  flip() {
    const k = this.cook, ok = this.little ? k > 0.4 && k < 1 : this.pro ? k > 0.6 && k < 0.82 : k > 0.52 && k < 0.9;
    if (ok) this.good('Golden! ✨'); else this.meh(k < 0.52 ? 'Still pale!' : 'A bit too crispy!');
    this.flipA = 1; Audio.sfx('whoosh'); this.cook = 0; this.side++;
    if (this.side >= 2) { this.side = 0; this.n++; this.wait = true; setTimeout(() => { this.wait = false; if (this.n >= this.N) this.end(); else this.say(`Paratha ${this.n + 1} of 3`); }, 700); }
  }
  draw_paratha(ctx) {
    const { x, y } = this.mid, k = Math.min(1.25, this.cook);
    for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#FF9F1C' : '#FFD84D'; ell(ctx, x - 100 + i * 33, y + 90 + Math.sin(this.t * 14 + i) * 3, 10, 16); ctx.fill(); }
    ctx.fillStyle = '#3B3F47'; ell(ctx, x, y + 40, 150, 50); ctx.fill(); ctx.stroke();
    const col = k < 0.52 ? '#F6E3B4' : k < 0.9 ? '#E3A64A' : '#8E5620';
    ctx.save(); ctx.translate(x, y + 30 - Math.sin(this.flipA * Math.PI) * 120); ctx.scale(1, Math.cos(this.flipA * Math.PI * 2) * 0.5 + 0.5 || 0.05);
    ctx.fillStyle = col; ell(ctx, 0, 0, 110, 38); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(120,70,20,.3)'; for (let i = 0; i < 9; i++) { ell(ctx, Math.cos(i * 2.3) * 70, Math.sin(i * 1.7) * 22, 8, 4); ctx.fill(); }
    ctx.restore();
    const x0 = x - 120, y0 = 76; ['#F6E3B4', '#E3A64A', '#8E5620'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x0 + i * 80, y0, 80, 16); }); ctx.strokeRect(x0, y0, 240, 16);
    ctx.fillStyle = OUT; const mx = x0 + k / 1.25 * 240; ctx.beginPath(); ctx.moveTo(mx, y0 - 2); ctx.lineTo(mx - 7, y0 - 13); ctx.lineTo(mx + 7, y0 - 13); ctx.fill();
    text(ctx, `Side ${this.side + 1}`, x, y + 120, { size: 18 });
  }

  // ---------- lassi ----------
  start_lassi() { this.beats = this.little ? 8 : 12; this.max = this.beats; this.bpm = this.pro ? 120 : 96; this.clock = -1.2; this.next = 0; this.hit = []; this.say('Shake to the beat!'); Voice.say('Thandi thandi lassi!', COOK); }
  up_lassi(dt) {
    this.clock += dt; const per = 60 / this.bpm;
    if (this.clock > this.next * per + 0.25 && this.next < this.beats) { if (!this.hit[this.next]) this.meh('Missed one!'); this.next++; }
    const b = Math.floor(this.clock / per); if (b !== this.lastB && this.clock > 0) { this.lastB = b; Audio.tone(b % 2 ? 160 : 110, 0.12, { type: 'triangle', vol: 0.2 }); }
    if (this.next >= this.beats && !this.ended) { this.ended = true; setTimeout(() => this.end(), 600); }
  }
  onDown_lassi() {
    const per = 60 / this.bpm, i = Math.round(this.clock / per); if (i < 0 || i >= this.beats || this.hit[i]) return;
    const d = Math.abs(this.clock - i * per), tol = this.little ? 0.2 : this.pro ? 0.09 : 0.14;
    this.shake = 1; Audio.sfx('pop');
    if (d < tol) { this.hit[i] = true; this.pts++; if (i === this.next) this.next++; this.pops.add('Shake! 🥭', this.mid.x, 140, '#FFE06B', 24); }
  }
  draw_lassi(ctx) {
    const { x, y } = this.mid, per = 60 / this.bpm; this.shake = Math.max(0, (this.shake || 0) - 0.08);
    ctx.save(); ctx.translate(x + Math.sin(this.t * 60) * this.shake * 6, y); ctx.rotate(Math.sin(this.t * 40) * this.shake * 0.1);
    ctx.fillStyle = '#C9B48E'; rr(ctx, -50, -150, 100, 30, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(220,240,255,.6)'; ctx.beginPath(); ctx.moveTo(-55, -120); ctx.lineTo(55, -120); ctx.lineTo(42, 60); ctx.lineTo(-42, 60); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFC24D'; ctx.beginPath(); const lv = -100 + (1 - this.pts / this.max) * 60; ctx.moveTo(-52, lv); ctx.lineTo(52, lv); ctx.lineTo(42, 58); ctx.lineTo(-42, 58); ctx.closePath(); ctx.fill();
    ctx.restore();
    // incoming beat rings
    for (let i = 0; i < this.beats; i++) { const dt = i * per - this.clock; if (dt < -0.2 || dt > 2) continue; const r = 40 + dt * 90; ctx.strokeStyle = this.hit[i] ? '#7FD17A' : '#E25C5C'; ctx.lineWidth = 4; ell(ctx, x, y - 40, r, r * 0.9); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    text(ctx, `${this.pts} of ${this.max}`, x, y + 110, { size: 20 });
  }

  // ---------- kulfi ----------
  start_kulfi() { this.N = 3; this.max = 3; this.newKulfi(); Voice.say('Kulfi! Thandi kulfi!', COOK); }
  newKulfi() {
    const len = (this.little ? 2 : 3) + (this.pro ? this.n : Math.floor(this.n / 2));
    this.order = Array.from({ length: len }, () => Math.floor(Math.random() * KULFI.length)); this.got = []; this.show = this.little ? 3.5 : 2.5; this.btns = [];
    this.say(`Customer ${this.n + 1} of ${this.N}: remember!`);
  }
  up_kulfi(dt) {
    if (this.show > 0) { this.show -= dt; if (this.show <= 0) this.kulfiBtns(); }
  }
  kulfiBtns() {
    const { w, h } = this.game.view, bw = Math.min(110, (w - 60) / KULFI.length - 10);
    this.say('Your turn: tap the flavours in order!');
    this.btns = KULFI.map(([name, icon, col], i) => ({ x: w / 2 - KULFI.length * (bw + 10) / 2 + i * (bw + 10), y: h - 92, w: bw, h: 64, label: `${icon} ${name}`, size: bw < 100 ? 12 : 15, col, fn: () => this.scoop(i) }));
  }
  scoop(i) {
    this.got.push(i);
    if (this.order[this.got.length - 1] !== i) { this.meh(`Oops! It was ${this.order.map(o => KULFI[o][1]).join(' ')}`); this.btns = []; return this.nextKulfi(); }
    Audio.tone(600 + this.got.length * 120, 0.12, { type: 'triangle', vol: 0.15 });
    if (this.got.length === this.order.length) { this.good('Mazaydar! 🍦'); this.btns = []; this.nextKulfi(); }
  }
  nextKulfi() { this.n++; setTimeout(() => { if (this.n >= this.N) this.end(); else this.newKulfi(); }, 1100); }
  draw_kulfi(ctx) {
    const { x, y } = this.mid;
    // the customer's thought bubble
    ctx.fillStyle = '#fff'; rr(ctx, x - 150, 70, 300, 70, 20); ctx.fill(); ctx.stroke();
    if (this.show > 0) this.order.forEach((o, i) => { ctx.font = '40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(KULFI[o][1], x - (this.order.length - 1) * 26 + i * 52, 106); });
    else text(ctx, '🤔 …', x, 106, { size: 30, stroke: null, color: '#3A2A1A' });
    // the kulfi on a stick
    ctx.fillStyle = '#C9A46A'; rr(ctx, x - 6, y + 20, 12, 70, 4); ctx.fill(); ctx.stroke();
    this.got.forEach((o, i) => { ctx.fillStyle = KULFI[o][2]; rr(ctx, x - 34, y - i * 40 - 20, 68, 44, 18); ctx.fill(); ctx.stroke(); });
    if (!this.got.length) { ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, x - 34, y - 20, 68, 44, 18); ctx.fill(); ctx.stroke(); }
    this.drawBtns(ctx, text);
  }

  // ---------- chaat ----------
  start_chaat() { this.N = 3; this.max = 3; this.newChaat(); Voice.say('Chatpata chaat!', COOK); }
  newChaat() {
    const k = (this.little ? 2 : 3) + (this.pro ? 1 : 0), pool = [...TOPS.keys()].sort(() => Math.random() - 0.5);
    this.want = pool.slice(0, k); this.added = [];
    const { w, h } = this.game.view, bw = Math.min(120, (w - 60) / (TOPS.length + 1) - 10);
    const list = [...TOPS.map(([name, icon], i) => ({ label: `${icon} ${name}`, fn: () => this.top(i) })), { label: '✅ Serve!', fn: () => this.serve(), col: '#7FD17A' }];
    this.btns = list.map((b, i) => ({ ...b, x: w / 2 - list.length * (bw + 10) / 2 + i * (bw + 10), y: h - 92, w: bw, h: 64, size: bw < 100 ? 12 : 15 }));
    this.say(`Customer ${this.n + 1} of ${this.N}`);
  }
  top(i) { if (this.added.includes(i)) return; this.added.push(i); Audio.sfx('pop'); }
  serve() {
    const ok = this.want.length === this.added.length && this.want.every(i => this.added.includes(i));
    if (ok) this.good('Chatpata! Just right! 😋'); else this.meh(`They wanted ${this.want.map(i => TOPS[i][1]).join(' ')}`);
    this.n++; this.btns = [];
    setTimeout(() => { if (this.n >= this.N) this.end(); else this.newChaat(); }, 1200);
  }
  draw_chaat(ctx) {
    const { x, y } = this.mid;
    ctx.fillStyle = '#fff'; rr(ctx, x - 170, 70, 340, 70, 20); ctx.fill(); ctx.stroke();
    text(ctx, `Please: ${this.want.map(i => TOPS[i][1]).join(' ')}`, x, 106, { size: 28, stroke: null, color: '#3A2A1A' });
    ctx.fillStyle = '#E9F3FF'; ctx.beginPath(); ctx.ellipse(x, y, 120, 40, 0, 0, Math.PI); ctx.lineTo(x - 120, y); ctx.fill(); ctx.stroke();
    this.added.forEach((i, k) => { ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(TOPS[i][1], x - 70 + (k % 4) * 46, y - 8 - Math.floor(k / 4) * 24); });
    this.drawBtns(ctx, text);
  }

  // ---------- shared ----------
  onDown(p) { if (!this.done) this['onDown_' + this.dish]?.(p); }
  onUp(p) { if (!this.done) this['onUp_' + this.dish]?.(p); }
  update(dt) { super.update(dt); if (!this.done && this.pops) this['up_' + this.dish]?.(dt); }
  end() {
    if (this.done) return;
    const r = this.pts / this.max, stars = r >= 0.85 ? 3 : r >= 0.5 ? 2 : 1;
    const st = lahoreSave(); (st.made ||= []); if (!st.made.includes(this.dish)) st.made.push(this.dish);
    if (!st.food.tasted.includes(this.dish)) st.food.tasted.push(this.dish);
    Save.write(); learnPhrase('ur', 'mazaydar', { quiet: true });
    Voice.say(stars === 3 ? 'Wah! Mazaydar!' : 'Shabash!', COOK);
    this.finish({ stars, title: `${FOODS[this.dish].icon} You made ${FOODS[this.dish].name.toLowerCase()}!`, quest: 'cook', lines: [`${this.pts} of ${this.max} just right`, `👩‍🍳 Dishes you made yourself: ${st.made.length} of 5`] });
  }
  draw(ctx) {
    const { w, h } = this.game.view;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#FFE7C2'); g.addColorStop(1, '#F7C98E'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? '#FF6B6B' : '#FFF8EA'; ctx.fillRect(i * w / 14, 40, w / 14, 20); }
    ctx.fillStyle = '#B5835A'; ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    this['draw_' + this.dish]?.(ctx);
    this.pops.draw(ctx, 1 / 60, text);
  }
}
