// 🚇 The Orange Line: the first city train you ride INSIDE. Pick a station, sit by the window,
// watch Lahore slide past, hear the announcements in Urdu and English, chat with the passenger
// next to you, then get off at your stop (you come out of that station in the city).
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { Economy } from '../../systems/EconomySystem.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';
import { lahoreSave } from '../../world/FoodUI.js';
import { Nav } from '../../hub/nav.js';

export const STATIONS = [
  { id: 'm_airport', name: 'Airport Road', urdu: 'ایئرپورٹ روڈ' },
  { id: 'm_anarkali', name: 'Anarkali', urdu: 'انارکلی' },
  { id: 'm_minar', name: 'Minar-e-Pakistan', urdu: 'مینارِ پاکستان' },
  { id: 'm_shalimar', name: 'Shalimar', urdu: 'شالامار' },
  { id: 'm_dha', name: 'Garden Heights', urdu: 'گارڈن ہائٹس' },
];
const CHATS = [
  { who: '👵', voice: { pitch: 1.25, speed: 0.9, flavour: 'soft' }, say: 'Assalam-o-Alaikum, beta! Going somewhere nice?', opts: [['Wa-Alaikum-Assalam! 😊', 'Such good manners! Here, a sweet for you. 🍬', 'walaikum'], ['Yes, exploring Lahore!', 'Wah! Visit the Shalimar fountains!']] },
  { who: '👦', voice: { pitch: 1.5, speed: 1.2, flavour: 'squeaky' }, say: 'Did you see the cricket last night? Chakka!', opts: [['Chakka! 🏏', 'Haha, you know cricket words!', 'chakka'], ['I want to play too!', 'Go to the stadium, they let kids bat!']] },
  { who: '👨‍🦳', voice: { pitch: 0.8, speed: 0.95, flavour: 'deep' }, say: 'Kya haal hai, young traveller?', opts: [['Theek hoon, shukriya!', 'Bohat acha! Your Urdu is great!', 'theek'], ['Kiddan? 😄', 'Haha! Punjabi too! Wah!', 'kiddan']] },
];

export class MetroScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Orange Line Metro'; this.icon = '🚇'; this.gameId = 'metro'; this.sceneName = 'metro'; this.hint = 'Where would you like to go?'; this.song = 'lahoreIn'; }
  async start() {
    this.pops = new Pops(); this.at = STATIONS.findIndex(s => s.id === this.data.from); if (this.at < 0) this.at = 1;
    this.speed = 0; this.dist = 0; this.state = 'pick'; this.chatted = false; this.scroll = 0;
    this.chat = CHATS[Math.floor(Math.random() * CHATS.length)];
    this.say(`📍 ${STATIONS[this.at].name} station`);
    this.pickMenu();
  }
  pickMenu() {
    const { w, h } = this.game.view;
    const mayorCar = (Save.data?.games?.careers?.careers?.mayor?.rank || 0) >= 1 && Save.data?.games?.careers?.security?.travel === 'official';
    const hasVisitPass = !!lahoreSave().gardenHeights || mayorCar;
    const list = STATIONS.map((s, i) => ({ s, i })).filter(o => o.i !== this.at && (o.s.id !== 'm_dha' || hasVisitPass));
    const gap = 12, cols = w < 620 ? 2 : list.length, bw = Math.min(220, (w - 32 - gap * (cols - 1)) / cols);
    const total = cols * bw + (cols - 1) * gap, left = (w - total) / 2;
    this.btns = list.map((o, k) => ({ x: left + (k % cols) * (bw + gap), y: h * 0.41 + Math.floor(k / cols) * 76, w: bw, h: 66, label: `🚇 ${o.s.name}`, size: bw < 160 ? 13 : 17, col: '#FFE0C2', fn: () => this.go(o.i) }));
  }
  go(i) {
    this.to = i; this.btns = []; this.state = 'ride'; this.dist = 0; this.need = Math.abs(i - this.at) * 900;
    this.tip(''); this.say(`🚇 To ${STATIONS[i].name}`);
    Audio.sfx('chime'); this.announce(STATIONS[this.at + Math.sign(i - this.at)]);
    setTimeout(() => this.startChat(), 2600);
  }
  announce(s) {
    learnPhrase('ur', 'agla', { quiet: true });
    this.sign = `Agla station: ${s.name} · Next station: ${s.name}`;
    Voice.say(`Agla station, ${s.name}`, { pitch: 1.1, speed: 1, flavour: 'soft' });
  }
  startChat() {
    if (this.chatted || this.done || this.state !== 'ride') return;
    const { w, h } = this.game.view; this.chatted = true; this.bubble = this.chat.say;
    Voice.say(this.chat.say, this.chat.voice);
    this.btns = this.chat.opts.map((o, k) => ({ x: w / 2 - 250 + k * 260, y: h - 90, w: 240, h: 60, label: o[0], size: 17, fn: () => {
      this.bubble = o[1]; Voice.say(o[1], this.chat.voice); this.btns = []; this.friend = true;
      if (o[2]) learnPhrase('ur', o[2], { quiet: true }); Audio.sfx('chime');
      setTimeout(() => { if (!this.done) this.bubble = null; }, 3200);
    } }));
  }
  arrive() {
    this.state = 'stop'; this.btns = []; this.bubble = null;
    const s = STATIONS[this.to]; Audio.sfx('open');
    this.sign = `${s.name} · ${s.urdu}`; Voice.say(`${s.name}! Darwaza khul raha hai.`, { pitch: 1.1, speed: 1, flavour: 'soft' });
    const st = lahoreSave(); (st.metro ||= []); if (!st.metro.includes(s.id)) { st.metro.push(s.id); Save.write(); }
    Economy.add(5); this.pops.add('Doors opening! 🚪', this.game.view.w / 2, 140, '#FFE06B', 28);
    setTimeout(() => this.getOff(), 1600);
  }
  getOff() {
    if (this.done) return; this.done = true;
    Nav.returnTo = null;
    this.game.go('town', { map: 'lahore', at: STATIONS[this.to].id, quiet: true });
  }
  update(dt) {
    super.update(dt);
    if (this.state === 'ride') {
      const left = this.need - this.dist;
      this.speed = left < 300 ? Math.max(60, this.speed - dt * 260) : Math.min(520, this.speed + dt * 180);
      this.dist += this.speed * dt; this.scroll += this.speed * dt;
      const mid = Math.abs(this.to - this.at) > 1 && this.dist > 900 && !this.midSaid; if (mid) { this.midSaid = true; this.announce(STATIONS[this.to]); }
      if (this.dist >= this.need) { this.speed = 0; this.arrive(); }
      if (Math.random() < dt * 3) Audio.noise(0.08, { vol: 0.02, freq: 200 });
    }
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    // outside: sky and the city sliding past at three speeds
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.55); g.addColorStop(0, '#8FD3FF'); g.addColorStop(1, '#FFE9C7'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.6);
    const layer = (k, y, fn, gap) => { const off = (this.scroll * k) % gap; for (let x = -off - gap; x < w + gap; x += gap) fn(x, y, Math.floor((x + this.scroll * k) / gap)); };
    ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    layer(0.15, h * 0.42, (x, y, i) => { ctx.fillStyle = '#E6C7A3'; const hh = 60 + (i * 37 % 50); ctx.fillRect(x, y - hh, 90, hh); if (i % 5 === 0) { ctx.fillStyle = '#F4EFE6'; ell(ctx, x + 45, y - hh, 30, 26); ctx.fill(); } }, 120);
    layer(0.5, h * 0.48, (x, y, i) => { ctx.fillStyle = ['#F2A65A', '#E8D3B0', '#C9573E', '#FFE08A'][i & 3]; const hh = 50 + (i * 53 % 60); ctx.fillRect(x, y - hh, 70, hh); ctx.strokeRect(x, y - hh, 70, hh); ctx.fillStyle = '#8FD3FF'; for (let r = 0; r < 2; r++) ctx.fillRect(x + 12 + r * 28, y - hh + 14, 16, 14); }, 100);
    layer(1.2, h * 0.56, (x, y) => { ctx.fillStyle = '#9AA3AD'; ctx.fillRect(x, y - 6, 12, 40); }, 160);
    // the carriage inside: walls with windows, seats, poles
    ctx.fillStyle = '#F2F4F7';
    ctx.fillRect(0, 0, w, h * 0.14); ctx.fillRect(0, h * 0.58, w, h * 0.42);
    for (let x = 0; x < w; x += w / 3) { ctx.fillRect(x, h * 0.14, 34, h * 0.44); ctx.fillRect(x + w / 3 - 34, h * 0.14, 34, h * 0.44); }
    ctx.strokeStyle = '#B9C2CC'; ctx.lineWidth = 6; for (let x = 0; x < w; x += w / 3) { rr(ctx, x + 34, h * 0.14, w / 3 - 68, h * 0.44, 20); ctx.stroke(); }
    ctx.fillStyle = '#FF8A3D'; ctx.fillRect(0, h * 0.58, w, 12);
    ctx.fillStyle = '#FF9F5A'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; for (let x = 20; x < w; x += 150) { rr(ctx, x, h * 0.72, 120, 26, 8); ctx.fill(); ctx.stroke(); rr(ctx, x + 6, h * 0.64, 108, 16, 6); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#D6DCE2'; for (const x of [w * 0.3, w * 0.7]) { ctx.fillRect(x - 5, 0, 10, h); }
    // you and the passenger
    const sway = Math.sin(t * 6) * (this.speed > 50 ? 1.5 : 0);
    ctx.font = '56px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🧑', w * 0.42, h * 0.66 + sway); ctx.fillText(this.chat.who, w * 0.56, h * 0.66 - sway);
    if (this.bubble) {
      ctx.font = '600 16px Fredoka, sans-serif'; const bw = Math.min(w * 0.7, ctx.measureText(this.bubble).width + 36);
      ctx.fillStyle = '#fff'; rr(ctx, w * 0.56 - bw / 2, h * 0.44, bw, 44, 14); ctx.fill(); ctx.stroke();
      text(ctx, this.bubble, w * 0.56, h * 0.44 + 22, { size: 16, color: '#3A2A1A', stroke: null });
    }
    // the scrolling sign and the line map
    ctx.fillStyle = '#1E2430'; rr(ctx, w / 2 - Math.min(300, w / 2 - 10), 58, Math.min(600, w - 20), 32, 8); ctx.fill();
    text(ctx, this.sign || 'Orange Line · نارنجی لائن', w / 2, 74, { size: 15, color: '#FFB35A', stroke: null });
    const mx0 = w / 2 - 200; ctx.strokeStyle = '#FF8A3D'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(mx0, h * 0.95); ctx.lineTo(mx0 + 400, h * 0.95); ctx.stroke();
    STATIONS.forEach((s, i) => { const x = mx0 + i * 133; ctx.fillStyle = i === this.at ? '#7FD17A' : i === this.to ? '#FFD84D' : '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, x, h * 0.95, 8, 8); ctx.fill(); ctx.stroke(); text(ctx, s.name, x, h * 0.95 - 18, { size: 12, color: '#3A2A1A', stroke: null }); });
    if (this.state === 'ride') { const p = Math.min(1, this.dist / this.need), x = mx0 + (this.at + (this.to - this.at) * p) * 133; text(ctx, '🚇', x, h * 0.95, { size: 18, stroke: null }); }
    if (this.state === 'pick') { text(ctx, 'Choose a destination', w / 2, h * 0.32, { size: 28 }); text(ctx, `${STATIONS[this.at].name} · Tap a station to plan your ride`, w / 2, h * 0.37, { size: 15, color: '#5A6470', stroke: null }); }
    this.drawBtns(ctx, text);
    this.pops.draw(ctx, 1 / 60, text);
  }
}
