// 🛍️ Liberty Market bargaining with Uncle Tariq. Pick something you like, ask "Kitnay ka hai?"
// (how much?), say "Bohat mehenga!" (too expensive!) and meet in the middle. Ask too low too
// often and he gets grumpy; be friendly and he gives a good price. The better your Urdu, the
// better the deal. You shop with 🧾 market money (pretend rupees), never your real coins.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';
import { lahoreSave } from '../../world/FoodUI.js';

const TARIQ = { pitch: 0.85, speed: 1.1, flavour: 'bubbly' };
export const GOODS = [
  { id: 'khussa', icon: '🥿', name: 'embroidered khussa shoes', ask: 900, fair: 600 },
  { id: 'kurta', icon: '👕', name: 'a bright kurta', ask: 1500, fair: 1000 },
  { id: 'bangles', icon: '📿', name: 'a box of glass bangles', ask: 400, fair: 250 },
  { id: 'toy', icon: '🧸', name: 'a cuddly teddy', ask: 700, fair: 450 },
  { id: 'cap', icon: '🧢', name: 'a cool cap', ask: 500, fair: 320 },
  { id: 'kite', icon: '🪁', name: 'a painted kite', ask: 300, fair: 180 },
];

// pure: what the shopkeeper says to an offer. mood 0..1 (1 = happy)
export function reply(price, fair, offer, mood) {
  if (offer >= price) return { ok: true, price };
  const floor = Math.round(fair * (0.92 - mood * 0.08));
  if (offer >= floor) return { ok: true, price: offer };
  if (offer < fair * 0.5) return { ok: false, mood: mood - 0.35, price, say: 'Arey! That’s too little, beta!' };
  const meet = Math.round((price + offer) / 2 / 10) * 10;
  return { ok: false, mood: mood - 0.12, price: Math.max(floor, meet), say: `Hmm… for you, ${Math.max(floor, meet)}.` };
}

export class BargainScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Liberty Market'; this.icon = '🛍️'; this.gameId = 'bargain'; this.sceneName = 'bargain'; this.hint = 'Pick something you like!'; }
  async start() {
    this.pops = new Pops(); this.bought = []; this.saved = 0; this.rounds = this.little ? 1 : 2;
    const k = Math.floor(Date.now() / 86400000);
    this.stock = [0, 1, 2].map(i => GOODS[(k + i * 2) % GOODS.length]);
    this.bubble = 'Aao aao! Come, see!'; Voice.say('Aao aao! Dekho!', TARIQ);
    this.pickMenu();
  }
  pickMenu() {
    const { w, h } = this.game.view; this.item = null; this.step = 'pick';
    this.say(`🛍️ Pick ${this.bought.length + 1} of ${this.rounds}`); this.tip('Tap something on the stall to ask about it.');
    this.btns = this.stock.filter(s => !this.bought.includes(s.id)).map((s, i, a) => ({ x: w / 2 - a.length * 85 + i * 170 + 10, y: h * 0.5, w: 150, h: 110, label: s.icon, size: 54, fn: () => this.choose(s) }));
  }
  choose(s) {
    this.item = s; this.step = 'ask'; this.mood = 1; this.price = null; this.tries = 0;
    this.bubble = `Ah, ${s.name}! Very nice!`;
    this.tip('Ask the price in Urdu!');
    this.setBtns([['🗣️ “Kitnay ka hai?”', () => this.ask()]]);
  }
  setBtns(list) {
    const { w, h } = this.game.view, n = list.length, gap = 10, bw = Math.min(240, (w - 30 - gap * (n - 1)) / n), x0 = (w - (bw * n + gap * (n - 1))) / 2;
    this.btns = list.map(([label, fn], i) => ({ x: x0 + i * (bw + gap), y: h - 86, w: bw, h: 60, label, size: bw < 170 ? 14 : 17, fn }));
  }
  ask() {
    learnPhrase('ur', 'kitnay', { quiet: true });
    const urdu = Object.keys(Save.data.mine.phrases?.ur || {}).length;
    this.price = this.item.ask - (urdu >= 10 ? 100 : 0);
    this.bubble = `Only ${this.price} rupees${urdu >= 10 ? ' (your Urdu is so good, a special price!)' : ''}!`;
    Voice.say(`${this.price}!`, TARIQ);
    this.step = 'haggle'; this.offerMenu();
  }
  offerMenu() {
    const p = this.price, f = this.item.fair;
    const offers = [Math.round(f * 0.4 / 10) * 10, Math.round(f * 0.85 / 10) * 10, Math.round((p + f) / 2 / 10) * 10];
    this.tip('Say it’s too expensive, then make an offer. Meet in the middle!');
    this.setBtns([['😮 “Bohat mehenga!”', () => this.tooMuch()], ...offers.filter((v, i, a) => v < p && a.indexOf(v) === i).map(v => [`💬 ${v}?`, () => this.offer(v)]), [`🤝 OK, ${p}`, () => this.offer(p)]]);
  }
  tooMuch() {
    learnPhrase('ur', 'mehenga', { quiet: true });
    if (this.said) { this.bubble = 'Arey, you said that already! 😄'; this.mood -= 0.1; return; }
    this.said = true; this.price = Math.round(this.price * 0.85 / 10) * 10; this.bubble = `Okay okay… ${this.price}, final! 😅`; Voice.say('Acha acha!', TARIQ);
    this.offerMenu();
  }
  offer(v) {
    this.tries++;
    const r = reply(this.price, this.item.fair, v, this.mood);
    if (r.ok) return this.deal(r.price);
    this.mood = r.mood; this.price = r.price; this.bubble = r.say; Audio.sfx('boop');
    if (this.mood <= 0.1) { this.bubble = 'Hmph! Fine, fine, take it for ' + this.price + '.'; return this.deal(this.price); }
    this.offerMenu();
  }
  deal(price) {
    Audio.sfx('coin'); learnPhrase('ur', 'theekhai', { quiet: true });
    const saved = this.item.ask - price; this.saved += saved;
    this.bubble = `Theek hai! ${this.item.icon} is yours for ${price}. Shukriya!`; Voice.say('Theek hai! Shukriya!', TARIQ);
    this.pops.add(`Saved ${saved} rupees!`, this.game.view.w / 2, 150, '#FFE06B', 28);
    this.bought.push(this.item.id); this.said = false; this.btns = [];
    const st = lahoreSave(); (st.bag ||= []); if (!st.bag.includes(this.item.id)) st.bag.push(this.item.id); Save.write();
    if (this.bought.length >= this.rounds) setTimeout(() => this.end(), 1100); else setTimeout(() => this.pickMenu(), 1300);
  }
  end() {
    const full = this.bought.reduce((a, id) => a + GOODS.find(g => g.id === id).ask, 0), pct = this.saved / full;
    const stars = pct >= 0.3 ? 3 : pct >= 0.15 ? 2 : 1;
    this.finish({ stars, title: '🛍️ Great bargain!', quest: 'bargain', lines: [`You saved ${this.saved} rupees (${Math.round(pct * 100)}%).`, `In your bag: ${this.bought.map(id => GOODS.find(g => g.id === id).icon).join(' ')}`, 'Uncle Tariq: “You bargain like a real Lahori!”'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    ctx.fillStyle = '#FFE9C7'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    // stripy awning and hanging goods
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#FF6B6B' : '#FFF8EA'; ctx.beginPath(); const x = i * w / 12; ctx.moveTo(x, 40); ctx.lineTo(x + w / 12, 40); ctx.lineTo(x + w / 12, 92); ctx.quadraticCurveTo(x + w / 24, 108, x, 92); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ['👗', '🧣', '👟', '🎒', '🧸', '👒'].forEach((e, i) => { ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(e, 60 + i * (w - 120) / 5, 140 + Math.sin(t * 1.5 + i) * 3); });
    // Uncle Tariq
    const ux = w * 0.82, uy = h * 0.5;
    ctx.fillStyle = '#5BC0FF'; rr(ctx, ux - 40, uy, 80, 90, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C98B5E'; ell(ctx, ux, uy - 22, 30, 30); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#EDEDED'; ctx.beginPath(); ctx.arc(ux, uy - 8, 22, 0.1, Math.PI - 0.1); ctx.fill();
    ctx.fillStyle = OUT; ell(ctx, ux - 9, uy - 26, 3, 3); ctx.fill(); ell(ctx, ux + 9, uy - 26, 3, 3); ctx.fill();
    const mood = this.mood ?? 1; ctx.beginPath(); ctx.arc(ux, uy - 14, 9, mood > 0.5 ? 0.2 : Math.PI + 0.3, mood > 0.5 ? Math.PI - 0.2 : -0.3, mood <= 0.5); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ell(ctx, ux, uy - 50, 26, 10); ctx.fill(); ctx.stroke();
    // speech bubble
    ctx.font = '600 17px Fredoka, sans-serif'; const bw = Math.min(w * 0.6, ctx.measureText(this.bubble).width + 36);
    ctx.fillStyle = '#FFFFFF'; rr(ctx, ux - bw - 30, uy - 110, bw, 50, 16); ctx.fill(); ctx.stroke();
    text(ctx, this.bubble, ux - bw / 2 - 30, uy - 85, { size: 17, color: '#3A2A1A', stroke: null });
    // the item being haggled and the price tag
    if (this.item) {
      ctx.font = '90px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(this.item.icon, w * 0.35, h * 0.48);
      if (this.price) { ctx.fillStyle = '#FFE08A'; rr(ctx, w * 0.35 - 70, h * 0.62, 140, 40, 10); ctx.fill(); ctx.stroke(); text(ctx, `🏷️ ${this.price}`, w * 0.35, h * 0.62 + 20, { size: 22, color: '#3A2A1A', stroke: null }); }
      // patience hearts
      for (let i = 0; i < 3; i++) text(ctx, i < Math.ceil(this.mood * 3) ? '😊' : '😤', ux - 30 + i * 30, uy + 110, { size: 20, stroke: null });
    }
    this.drawBtns(ctx, text);
    this.pops.draw(ctx, 1 / 60, text);
  }
}
