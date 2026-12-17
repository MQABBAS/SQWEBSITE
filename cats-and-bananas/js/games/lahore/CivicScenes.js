// 🏙️ Career mission games for keeping a city happy:
//   👮 TrafficScene: blow the whistle to let one road go at a time while the kites come down.
//   🕵️ PipesScene: turn the old Shalimar pipes so the water reaches the fountains again.
//   🌟 DanceScene: a dhol dance number for the film; SignScene: autographs for the fans.
//   🏛️ VotesScene: count the election votes; PlantScene: shady trees along the canal;
//      MarketScene: lay out the night food market (every stall wants a light and a bin nearby).
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { drawCar } from '../../world/art/lahore.js';
import { PIPE_LEVEL, openings, pipeFlow, scramble, MARKET, marketScore } from './Civic.js';
export { PIPE_LEVEL, pipeFlow, MARKET, marketScore };

const emo = (ctx, s, x, y, size) => { ctx.font = `${size}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); };

// ───────────────────────────── 👮 TRAFFIC ─────────────────────────────
export class TrafficScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Whistle for the traffic'; this.icon = '🚦'; this.gameId = 'traffic'; this.sceneName = 'traffic'; this.song = 'lahoreIn'; this.hint = 'Tap (or Space) to blow your whistle and swap which road can go. Don’t let cars meet in the middle!'; }
  async start() {
    this.pops = new Pops(); this.go = 'h'; this.cars = []; this.spawnH = 0.5; this.spawnV = 1.6; this.passed = 0; this.bumps = 0; this.need = this.little ? 10 : this.pro ? 22 : 16; this.kites = [];
    for (let i = 0; i < 5; i++) this.kites.push({ x: 100 + i * 170, y: -40 - i * 60, c: ['#E25C5C', '#FFD84D', '#3FAE5A', '#5BC0FF', '#B57BFF'][i] });
  }
  centre() { const { w, h } = this.game.view; return { cx: w / 2, cy: h * 0.58, b: 70 }; }
  onDown() { if (this.done) return; this.go = this.go === 'h' ? 'v' : 'h'; Audio.tone(2200, 0.12, { type: 'square', vol: 0.05 }); setTimeout(() => Audio.tone(2600, 0.1, { type: 'square', vol: 0.05 }), 120); this.pops.add('🎵 Tweeet!', this.centre().cx, this.centre().cy - 120, '#fff', 22); }
  update(dt) {
    super.update(dt); if (this.done) return;
    const { w, h } = this.game.view, { cx, cy, b } = this.centre(), sp = this.pro ? 190 : 150;
    this.spawnH -= dt; this.spawnV -= dt;
    const kinds = ['rickshaw', 'car', 'rickshaw', 'qingqi', 'bus'], cols = ['#3FAE5A', '#FFD84D', '#F4F4F4', '#5BC0FF', '#FF6B6B'];
    if (this.spawnH <= 0) { this.spawnH = 1.4 + Math.random() * 1.4; this.cars.push({ d: 'h', p: -60, k: kinds[Math.floor(Math.random() * 5)], c: cols[Math.floor(Math.random() * 5)], wait: 0 }); }
    if (this.spawnV <= 0) { this.spawnV = 1.6 + Math.random() * 1.6; this.cars.push({ d: 'v', p: -60, k: kinds[Math.floor(Math.random() * 4)], c: cols[Math.floor(Math.random() * 5)], wait: 0 }); }
    // p = distance travelled along the road; the box sits at stop..stop+2b
    for (const d of ['h', 'v']) {
      const stop = (d === 'h' ? cx : cy) - b - 34, list = this.cars.filter(c => c.d === d).sort((a, c) => c.p - a.p);
      list.forEach((c, i) => {
        let max = c.p + sp * dt;
        if (this.go !== d && c.p <= stop) max = Math.min(max, stop);        // red: wait at the line
        if (i > 0) max = Math.min(max, list[i - 1].p - 76);                  // don't bump the car ahead
        c.wait = max - c.p < sp * dt * 0.5 ? c.wait + dt : 0;
        if (c.wait > 4 && !c.honk) { c.honk = true; Audio.tone(380, 0.18, { type: 'square', vol: 0.04 }); this.pops.add('Beep!', d === 'h' ? c.p : cx - 30, d === 'h' ? cy + 30 : c.p, '#FFE06B', 18); }
        if (c.wait < 1) c.honk = false;
        c.p = Math.max(c.p, max);
      });
    }
    const inBox = c => c.p > (c.d === 'h' ? cx : cy) - b - 30 && c.p < (c.d === 'h' ? cx : cy) + b + 30;
    const H = this.cars.filter(c => c.d === 'h' && inBox(c)), V = this.cars.filter(c => c.d === 'v' && inBox(c));
    if (H.length && V.length && !H.some(c => c.bump) && !V.some(c => c.bump)) { this.bumps++; H.forEach(c => c.bump = true); V.forEach(c => c.bump = true); Audio.sfx('oops'); this.pops.add('Whoa! Nearly bumped!', cx, cy - 90, '#FFB0B0', 24); }
    const before = this.cars.length;
    this.cars = this.cars.filter(c => c.p < (c.d === 'h' ? w : h) + 80);
    this.passed += before - this.cars.length;
    for (const k of this.kites) if (k.y < h * 0.25) k.y += dt * 12;
    if (this.passed >= this.need) this.finish({ stars: this.bumps === 0 ? 3 : this.bumps <= 2 ? 2 : 1, title: '🚦 Traffic is flowing!', again: false, lines: [`${this.passed} cars and rickshaws safely through`, this.bumps ? `${this.bumps} near-bumps` : 'Not a single near-bump. Shabash, Officer!', 'The tangled kites came down safely too.'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, { cx, cy, b } = this.centre();
    ctx.fillStyle = '#8ED66B'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#8A8A8A'; ctx.fillRect(0, cy - b, w, b * 2); ctx.fillRect(cx - b, 0, b * 2, h);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.setLineDash([20, 18]);
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(cx - b, cy); ctx.moveTo(cx + b, cy); ctx.lineTo(w, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, cy - b); ctx.moveTo(cx, cy + b); ctx.lineTo(cx, h); ctx.stroke(); ctx.setLineDash([]);
    // zebra stop lines show who can go
    ctx.fillStyle = this.go === 'h' ? '#3FAE5A' : '#E25C5C'; ctx.fillRect(cx - b - 12, cy, 8, b);
    ctx.fillStyle = this.go === 'v' ? '#3FAE5A' : '#E25C5C'; ctx.fillRect(cx - b, cy - b - 12, b, 8);
    for (const c of this.cars) {
      const x = c.d === 'h' ? c.p : cx - b / 2, y = c.d === 'h' ? cy + b / 2 : c.p;
      drawCar(ctx, { x, y: y + (c.d === 'v' ? 0 : 0), dir: c.d === 'h' ? 0 : Math.PI / 2, kind: c.k, color: c.c, stop: c.wait > 0.2 }, t);
    }
    // the officer on a little box in the corner
    ctx.fillStyle = '#FFF8EA'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, cx + b + 20, cy - b - 60, 60, 40, 6); ctx.fill(); ctx.stroke();
    drawCharacter(ctx, Save.data.hero, { x: cx + b + 50, y: cy - b - 58, scale: 0.6, t, anim: 'idle', facing: this.go === 'h' ? 1 : -1, cos: Save.data.cosmetics?.equipped });
    for (const k of this.kites) { ctx.fillStyle = k.c; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(k.x, k.y - 16); ctx.lineTo(k.x + 12, k.y); ctx.lineTo(k.x, k.y + 16); ctx.lineTo(k.x - 12, k.y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    text(ctx, `${this.passed} / ${this.need} through · ${this.go === 'h' ? '➡ cars across can go' : '⬇ cars down can go'}`, w / 2, 96, { size: 20 });
    this.pops.draw(ctx, 1 / 60, text);
  }
}

// ───────────────────────────── 🕵️ PIPES ─────────────────────────────
export class PipesScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'The old fountain pipes'; this.icon = '⛲'; this.gameId = 'pipes'; this.sceneName = 'pipes'; this.song = 'lahoreIn'; this.hint = 'Tap a pipe to turn it. Join the water (left) to the fountain (right)!'; }
  async start() { this.pops = new Pops(); this.L = PIPE_LEVEL; this.rot = scramble(this.L); this.taps = 0; this.flow = pipeFlow(this.L, this.rot); if (this.flow.ok) this.rot[0][0] = (this.rot[0][0] + 1) & 3; this.flow = pipeFlow(this.L, this.rot); }
  grid() { const { w, h } = this.game.view, s = Math.min((w - 260) / this.L.cols, (h - 170) / this.L.rows, 96); return { s, x: w / 2 - s * this.L.cols / 2, y: 130 }; }
  onDown(p) {
    if (!p || this.done || this.flow.ok) return;
    const G = this.grid(), x = Math.floor((p.x - G.x) / G.s), y = Math.floor((p.y - G.y) / G.s);
    if (x < 0 || y < 0 || x >= this.L.cols || y >= this.L.rows) return;
    this.rot[y][x] = (this.rot[y][x] + 1) & 3; this.taps++; Audio.sfx('click');
    this.flow = pipeFlow(this.L, this.rot);
    if (this.flow.ok) { Audio.sfx('fanfare'); setTimeout(() => this.finish({ stars: this.taps <= 14 ? 3 : this.taps <= 26 ? 2 : 1, title: '⛲ The fountains are back!', again: false, lines: ['Splash! Water rushes through the old pipes and the fountains dance again.', 'But wait… who closed the valve in the first place?'] }), 1200); }
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, G = this.grid(), L = this.L;
    ctx.fillStyle = '#B98B5E'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#A27650'; for (let i = 0; i < 40; i++) ell(ctx, (i * 137) % w, (i * 89) % h, 14, 8), ctx.fill();
    for (let y = 0; y < L.rows; y++) for (let x = 0; x < L.cols; x++) {
      const px = G.x + x * G.s, py = G.y + y * G.s, m = openings(L.tiles[y][x], this.rot[y][x]), wet = this.flow.wet.has(`${x},${y}`);
      ctx.fillStyle = '#8A6644'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(ctx, px + 3, py + 3, G.s - 6, G.s - 6, 10); ctx.fill(); ctx.stroke();
      const c = G.s / 2, pw = G.s * 0.26;
      ctx.fillStyle = wet ? '#5BC0FF' : '#9BA5AE';
      ctx.fillRect(px + c - pw / 2, py + c - pw / 2, pw, pw);
      if (m & 1) ctx.fillRect(px + c - pw / 2, py, pw, c); if (m & 4) ctx.fillRect(px + c - pw / 2, py + c, pw, c);
      if (m & 8) ctx.fillRect(px, py + c - pw / 2, c, pw); if (m & 2) ctx.fillRect(px + c, py + c - pw / 2, c, pw);
    }
    // inlet tank and the fountain
    const iy = G.y + L.in * G.s + G.s / 2, oy = G.y + L.out * G.s + G.s / 2;
    ctx.fillStyle = '#5BC0FF'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, G.x - 90, iy - 40, 80, 80, 12); ctx.fill(); ctx.stroke(); text(ctx, '💧', G.x - 50, iy, { size: 30 });
    const fx = G.x + L.cols * G.s + 60; ctx.fillStyle = '#E9E3F5'; rr(ctx, fx - 40, oy + 10, 80, 30, 8); ctx.fill(); ctx.stroke();
    if (this.flow.ok) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(fx + i * 18, oy + 10); ctx.quadraticCurveTo(fx + i * 30, oy - 70 - Math.sin(t * 8 + i) * 8, fx + i * 46, oy + 4); ctx.stroke(); } }
    text(ctx, this.flow.ok ? 'Whoosh! It works!' : `Turns: ${this.taps}`, w / 2, 100, { size: 20 });
    this.pops.draw(ctx, 1 / 60, text);
  }
}

// ───────────────────────────── 🌟 DANCE ─────────────────────────────
export class DanceScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Film City dance number'; this.icon = '💃'; this.gameId = 'dance'; this.sceneName = 'dance'; this.song = 'lahoreIn'; this.hint = 'Tap the move (or press 1, 2, 3) when its note reaches the gold line!'; }
  async start() {
    const { w, h } = this.game.view; this.pops = new Pops(); this.hits = 0; this.n = this.little ? 12 : 18;
    const beat = this.little ? 0.75 : this.pro ? 0.45 : 0.6, pat = [0, 1, 2, 1, 0, 2, 1, 1, 0, 2, 0, 1, 2, 2, 1, 0, 1, 2];
    this.notes = Array.from({ length: this.n }, (_, i) => ({ at: 2 + i * beat, lane: pat[i % pat.length], hit: null }));
    this.t0 = this.t; this.lineY = h - 150; this.move = -1; this.beat = beat;
    const bw = Math.min(170, (w - 80) / 3);
    this.lx = i => w / 2 + (i - 1) * (bw + 20);
    this.btns = ['⬅ Spin', '⬆ Jump', '➡ Clap'].map((l, i) => ({ x: this.lx(i) - bw / 2, y: h - 92, w: bw, h: 70, label: l, fn: () => this.tap(i) }));
    Voice.say('Lights! Camera! Dhol!', { pitch: 1.1, speed: 1.1, flavour: 'bubbly' });
  }
  tap(i) {
    if (this.done || this.ended) return; const now = this.t - this.t0, win = this.little ? 0.3 : 0.2;
    const n = this.notes.find(n => n.hit === null && n.lane === i && Math.abs(n.at - now) < win);
    this.move = i; this.moveT = 0.4;
    if (n) { n.hit = true; this.hits++; Audio.tone([294, 392, 494][i], 0.15, { type: 'triangle', vol: 0.18 }); this.pops.add(Math.abs(n.at - now) < win / 2 ? 'Perfect!' : 'Good!', this.lx(i), this.lineY - 40, '#FFE06B', 22); }
    else Audio.sfx('tap');
  }
  update(dt) {
    super.update(dt); if (this.done || this.ended) return;
    const now = this.t - this.t0; this.moveT = Math.max(0, (this.moveT || 0) - dt);
    if (Math.floor(now / this.beat) !== this.lastBeat) { this.lastBeat = Math.floor(now / this.beat); Audio.tone(this.lastBeat % 2 ? 110 : 82, 0.1, { type: 'sine', vol: 0.25 }); }
    for (const n of this.notes) if (n.hit === null && now - n.at > 0.35) n.hit = false;
    if (now > this.notes[this.notes.length - 1].at + 1) {
      this.ended = true; this.btns = []; const r = this.hits / this.n;
      this.finish({ stars: r >= 0.85 ? 3 : r >= 0.55 ? 2 : 1, title: '🎬 That’s a wrap!', again: true, lines: [`${this.hits} of ${this.n} moves on the beat`, 'The director: “Wonderful! Print it!”'] });
    }
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, now = t - this.t0;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4A2A6A'); g.addColorStop(1, '#C2477A'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = `hsla(${(i * 45 + t * 60) % 360},90%,70%,.25)`; ctx.beginPath(); ctx.moveTo(w * i / 7, 0); ctx.lineTo(w * i / 7 - 60, h); ctx.lineTo(w * i / 7 + 60, h); ctx.closePath(); ctx.fill(); }
    const anim = this.moveT > 0 ? (this.move === 1 ? 'jump' : 'walk') : 'idle';
    drawCharacter(ctx, Save.data.hero, { x: w / 2, y: this.lineY - 30 - (this.move === 1 && this.moveT > 0 ? Math.sin(this.moveT / 0.4 * Math.PI) * 40 : 0), scale: 1.1, t, anim, facing: this.move === 0 && this.moveT > 0 ? (Math.sin(t * 30) > 0 ? 1 : -1) : 1, cos: Save.data.cosmetics?.equipped });
    for (const dx of [-1, 1]) drawCharacter(ctx, { type: 'person', colors: { main: dx < 0 ? '#FFD84D' : '#3FAE5A', second: '#2E2A33', third: '#2E2A33' }, look: { skin: dx < 0 ? '#C68642' : '#E0AC69', hair: dx < 0 ? 'long' : 'short', headwear: 'none', size: 'grown', outfit: 'kameez', dupatta: dx < 0 ? '#FF6B6B' : undefined } }, { x: w / 2 + dx * 170, y: this.lineY - 40, scale: 0.8, t: t + dx, anim: Math.floor(now / this.beat) % 2 ? 'jump' : 'idle', facing: -dx });
    ctx.strokeStyle = '#FFE06B'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(this.lx(0) - 80, this.lineY); ctx.lineTo(this.lx(2) + 80, this.lineY); ctx.stroke();
    for (const n of this.notes) { const y = this.lineY - (n.at - now) * 260; if (y < 70 || y > h) continue; ctx.fillStyle = n.hit ? '#BFF0B0' : n.hit === false ? '#999' : ['#5BC0FF', '#FF8FB1', '#FFD84D'][n.lane]; ctx.strokeStyle = OUT; ctx.lineWidth = 3; ell(ctx, this.lx(n.lane), y, 22, 22); ctx.fill(); ctx.stroke(); text(ctx, ['⬅', '⬆', '➡'][n.lane], this.lx(n.lane), y, { size: 18, color: '#3A2A1A', stroke: null }); }
    text(ctx, `🎬 ${this.hits} moves`, 100, 100, { size: 20 });
    this.pops.draw(ctx, 1 / 60, text); this.drawBtns(ctx, text);
  }
}

// ───────────────────────────── 🌟 AUTOGRAPHS ─────────────────────────────
export class SignScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Autographs for the fans'; this.icon = '✍️'; this.gameId = 'sign'; this.sceneName = 'sign'; this.song = 'lahoreIn'; this.hint = 'Drag across the page to sign your name!'; }
  async start() {
    this.pops = new Pops(); this.fan = 0; this.n = this.little ? 3 : 5; this.ink = []; this.len = 0;
    const tops = ['#FF8FB1', '#5BC0FF', '#3FAE5A', '#FFD84D', '#B57BFF'];
    this.fans = Array.from({ length: this.n }, (_, i) => ({ type: 'person', colors: { main: tops[i], second: '#2E2A33', third: '#2E2A33' }, look: { skin: ['#C68642', '#E0AC69', '#8D5524', '#A86B3C', '#F1C27D'][i], hair: i % 2 ? 'long' : 'short', headwear: i === 2 ? 'cap' : 'none', hijabColor: '#FF6B6B', size: i % 3 ? 'kid' : 'teen', outfit: 'kameez' } }));
    this.says = ['You’re my favourite!', 'Can you sign it “to Zara”?', 'I saw you on Banana News!', 'Shukriya! I’ll keep it forever!', 'Wah! A real star!'];
  }
  page() { const { w, h } = this.game.view; return { x: w / 2 - 150, y: h * 0.3, w: 300, h: 190 }; }
  onDown(p) { if (p && !this.done) this.ink.push([p]); }
  onDrag(p) {
    const P = this.page(); if (!p || !this.ink.length || p.x < P.x || p.x > P.x + P.w || p.y < P.y || p.y > P.y + P.h) return;
    const s = this.ink[this.ink.length - 1], q = s[s.length - 1]; this.len += Math.hypot(p.x - q.x, p.y - q.y); s.push(p);
    if (this.len > 260 && !this.signing) { this.signing = true; Audio.sfx('chime'); this.pops.add(`“${this.says[this.fan]}”`, this.game.view.w / 2, P.y - 40, '#FFE06B', 20);
      setTimeout(() => { this.fan++; this.ink = []; this.len = 0; this.signing = false; if (this.fan >= this.n) this.finish({ stars: 3, title: '✍️ Every fan is smiling!', again: false, lines: [`You signed ${this.n} autographs.`, 'Bruno 🦍 and Bella 🐻‍❄️ kept the queue nice and calm.'] }); }, 900); }
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, P = this.page();
    ctx.fillStyle = '#2E7D4F'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#3B9A62'; for (let i = 0; i < 12; i++) ctx.fillRect(i * w / 12, 0, w / 24, h);
    for (let i = this.n - 1; i >= this.fan; i--) drawCharacter(ctx, this.fans[i], { x: w / 2 + (i - this.fan) * 70, y: h * 0.9 - (i - this.fan) * 8, scale: i === this.fan ? 1 : 0.7, t: t + i, anim: 'idle', facing: -1 });
    emo(ctx, '🦍', 80, h * 0.75, 70); emo(ctx, '🐻‍❄️', w - 80, h * 0.75, 70);
    text(ctx, 'Bruno', 80, h * 0.75 + 50, { size: 16 }); text(ctx, 'Bella', w - 80, h * 0.75 + 50, { size: 16 });
    if (this.fan < this.n) {
      ctx.fillStyle = '#FFF8EA'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, P.x, P.y, P.w, P.h, 10); ctx.fill(); ctx.stroke();
      text(ctx, 'My autograph book ⭐', P.x + P.w / 2, P.y + 20, { size: 15, color: '#8A6644', stroke: null });
      ctx.strokeStyle = '#2B5FAF'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (const s of this.ink) { ctx.beginPath(); s.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); } ctx.lineCap = 'butt';
      text(ctx, `Fan ${this.fan + 1} of ${this.n}`, w / 2, 100, { size: 20 });
    }
    this.pops.draw(ctx, 1 / 60, text);
  }
}

// ───────────────────────────── 🏛️ VOTES ─────────────────────────────
export class VotesScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Count the votes!'; this.icon = '🗳️'; this.gameId = 'votes'; this.sceneName = 'votes'; this.song = 'lahoreIn'; this.hint = 'Put each vote in the right box: 🍌 for you, 🥭 for Mr Mango. (Keys 1 and 2 work too.)'; }
  async start() {
    const { w, h } = this.game.view; this.pops = new Pops();
    this.list = [0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1].slice(0, this.little ? 8 : 14); this.i = 0; this.tally = [0, 0]; this.wrong = 0; this.y = 0;
    const bw = Math.min(240, w / 2 - 60);
    this.btns = [{ x: w / 2 - bw - 20, y: h - 110, w: bw, h: 80, label: '🍌 You', col: '#FFF2A8', fn: () => this.drop(0) }, { x: w / 2 + 20, y: h - 110, w: bw, h: 80, label: '🥭 Mr Mango', col: '#FFD8A8', fn: () => this.drop(1) }];
  }
  drop(k) {
    if (this.i >= this.list.length || this.done) return;
    const right = this.list[this.i]; if (k !== right) { this.wrong++; Audio.sfx('oops'); this.pops.add('Oops! Look again', this.game.view.w / 2, this.game.view.h * 0.3, '#FFB0B0', 22); return; }
    this.tally[k]++; this.i++; this.y = 0; Audio.sfx('pop');
    if (this.i >= this.list.length) { this.btns = []; Audio.sfx('fanfare'); setTimeout(() => this.finish({ stars: this.wrong === 0 ? 3 : this.wrong <= 2 ? 2 : 1, title: '🎉 You are the new Mayor of Lahore!', again: false, lines: [`🍌 You: ${this.tally[0]} votes · 🥭 Mr Mango: ${this.tally[1]} votes`, 'Mr Mango shakes your hand: “Mubarak ho! I’ll help you make Lahore even happier.”'] }), 900); }
  }
  update(dt) { super.update(dt); this.y = Math.min(1, this.y + dt * 2); }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    ctx.fillStyle = '#F6E2C0'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#E9B6A0'; ctx.fillRect(0, 0, w, h * 0.18);
    for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#3FAE5A' : '#fff'; ctx.fillRect(i * w / 10, h * 0.18, w / 10, 10); }
    if (this.i < this.list.length) {
      const v = this.list[this.i], y = h * 0.22 + this.y * h * 0.12;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, w / 2 - 80, y, 160, 110, 8); ctx.fill(); ctx.stroke();
      text(ctx, 'VOTE', w / 2, y + 20, { size: 16, color: '#8A6644', stroke: null }); emo(ctx, v ? '🥭' : '🍌', w / 2, y + 66, 50);
      ctx.strokeStyle = '#E25C5C'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w / 2 + 30, y + 50); ctx.lineTo(w / 2 + 44, y + 70); ctx.lineTo(w / 2 + 70, y + 36); ctx.stroke();
    }
    text(ctx, `🍌 ${this.tally[0]}   ·   🥭 ${this.tally[1]}`, w / 2, 100, { size: 26 });
    text(ctx, `${this.list.length - this.i} votes left`, w / 2, h * 0.62, { size: 18, color: '#3A2A1A', stroke: null });
    void t; this.pops.draw(ctx, 1 / 60, text); this.drawBtns(ctx, text);
  }
}

// ───────────────────────────── 🏛️ PLANT ─────────────────────────────
export class PlantScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Green Lahore'; this.icon = '🌳'; this.gameId = 'plant'; this.sceneName = 'plant'; this.song = 'lahoreIn'; this.hint = 'Tap a hole to plant a sapling, then tap it again to water it!'; }
  async start() { this.pops = new Pops(); this.n = this.little ? 5 : 8; this.trees = Array.from({ length: this.n }, () => ({ s: 0, g: 0 })); }
  spot(i) { const { w, h } = this.game.view; return { x: 80 + i * (w - 160) / (this.n - 1), y: h * 0.62 }; }
  onDown(p) {
    if (!p || this.done) return;
    const i = this.trees.findIndex((tr, k) => Math.abs(this.spot(k).x - p.x) < 46 && Math.abs(this.spot(k).y - 40 - p.y) < 90); if (i < 0) return;
    const tr = this.trees[i];
    if (tr.s === 0) { tr.s = 1; Audio.sfx('pop'); this.pops.add('🌱 Planted!', this.spot(i).x, this.spot(i).y - 60, '#BFF0B0', 18); }
    else if (tr.s === 1) { tr.s = 2; Audio.sfx('gulp'); this.pops.add('💧 Glug glug', this.spot(i).x, this.spot(i).y - 60, '#BFE9FF', 18); }
    if (this.trees.every(t => t.s === 2) && !this.fin) { this.fin = true; setTimeout(() => this.finish({ stars: 3, title: '🌳 Green Lahore!', again: false, lines: [`${this.n} shady trees along the canal.`, `The path is ${this.n * 2}° cooler. Families have a shady picnic spot!`] }), 1600); }
  }
  update(dt) { super.update(dt); for (const tr of this.trees) if (tr.s === 2) tr.g = Math.min(1, tr.g + dt * 0.8); }
  draw(ctx) {
    const { w, h } = this.game.view, grown = this.trees.filter(t => t.s === 2).length, temp = 44 - grown * 2;
    ctx.fillStyle = `rgb(${255 - grown * 8},${200 + grown * 4},${140 + grown * 8})`; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FFE06B'; ell(ctx, w - 90, 130, 40, 40); ctx.fill();
    ctx.fillStyle = '#5BA0D8'; ctx.fillRect(0, h * 0.72, w, h * 0.28); ctx.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 12; i++) ctx.fillRect(((i * 97 + this.t * 30) % (w + 60)) - 60, h * 0.78 + (i % 3) * 24, 40, 4);
    ctx.fillStyle = '#C9A36A'; ctx.fillRect(0, h * 0.6, w, h * 0.12);
    this.trees.forEach((tr, i) => {
      const { x, y } = this.spot(i);
      ctx.fillStyle = '#7A4E2D'; ell(ctx, x, y + 6, 22, 8); ctx.fill();
      if (tr.s >= 1) { const k = tr.s === 2 ? 0.3 + tr.g * 0.7 : 0.25; ctx.fillStyle = '#7A4E2D'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(ctx, x - 5 * k, y - 80 * k, 10 * k, 80 * k, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3FAE5A'; ell(ctx, x, y - 90 * k, 46 * k, 40 * k); ctx.fill(); ctx.stroke(); if (tr.s === 2 && tr.g > 0.8) { ctx.fillStyle = 'rgba(40,80,40,.18)'; ell(ctx, x + 20, y + 10, 50, 12); ctx.fill(); } }
      else text(ctx, '⬇', x, y - 30, { size: 22, color: '#fff' });
    });
    text(ctx, `🌡️ ${temp}°C`, 110, 100, { size: 24, color: temp > 38 ? '#FFB0B0' : '#BFF0B0' }); text(ctx, `${grown} / ${this.n} trees`, w / 2, 100, { size: 22 });
    this.pops.draw(ctx, 1 / 60, text);
  }
}

// ───────────────────────────── 🏛️ MARKET ─────────────────────────────
export class MarketScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Plan the night market'; this.icon = '🏮'; this.gameId = 'market'; this.sceneName = 'market'; this.song = 'lahoreIn'; this.hint = 'Pick a thing below, then tap a square. Every stall wants a light next to it and a bin close by!'; }
  async start() { this.pops = new Pops(); this.cells = {}; this.pick = 'stall'; this.tries = 0; this.mkBtns(); }
  left(k) { return MARKET.need[k] - Object.values(this.cells).filter(v => v === k).length; }
  mkBtns() {
    const { w, h } = this.game.view, bw = Math.min(150, (w - 100) / 4);
    const items = [['stall', '🍢 Stall'], ['light', '💡 Light'], ['bin', '🗑️ Bin']];
    this.btns = items.map(([k, l], i) => ({ x: w / 2 - (bw * 4 + 30) / 2 + i * (bw + 10), y: h - 86, w: bw, h: 64, size: 17, label: `${l} ×${this.left(k)}`, col: this.pick === k ? '#FFE06B' : '#FFF8EA', fn: () => { this.pick = k; this.mkBtns(); } }));
    const all = Object.keys(MARKET.need).every(k => this.left(k) === 0);
    this.btns.push({ x: w / 2 - (bw * 4 + 30) / 2 + 3 * (bw + 10), y: h - 86, w: bw, h: 64, size: 17, label: all ? '✅ Open!' : '…', col: all ? '#BFF0B0' : '#ddd', fn: () => all && this.open() });
  }
  grid() { const { w, h } = this.game.view, s = Math.min((w - 80) / MARKET.cols, (h - 230) / MARKET.rows, 100); return { s, x: w / 2 - s * MARKET.cols / 2, y: 120 }; }
  onDown(p) {
    if (!p || this.done) return; const G = this.grid(), x = Math.floor((p.x - G.x) / G.s), y = Math.floor((p.y - G.y) / G.s);
    if (x < 0 || y < 0 || x >= MARKET.cols || y >= MARKET.rows) return;
    const k = `${x},${y}`;
    if (this.cells[k]) { delete this.cells[k]; Audio.sfx('boop'); }
    else if (this.left(this.pick) > 0) { this.cells[k] = this.pick; Audio.sfx('pop'); }
    else { Audio.sfx('oops'); this.tip(`No more ${this.pick}s! Tap a placed one to pick it up again.`); }
    this.mkBtns();
  }
  open() {
    const r = marketScore(this.cells); this.tries++;
    if (r.happy < r.stalls && this.tries < 3) { Audio.sfx('oops'); this.tip(`😟 ${r.stalls - r.happy} stall${r.stalls - r.happy > 1 ? 's' : ''} still need a light next door or a bin nearby. Move things and try again!`); this.sad = new Set(r.sad); return; }
    this.sad = new Set(r.sad); this.btns = []; Audio.sfx('fanfare');
    setTimeout(() => this.finish({ stars: r.happy === r.stalls ? (this.tries === 1 ? 3 : 2) : 1, title: '🏮 The night market is open!', again: false, lines: [`${r.happy} of ${r.stalls} stallholders are happy.`, 'Lights twinkle, bins stay tidy, and Food Street smells of kebabs and chai.'] }), 900);
  }
  draw(ctx) {
    const { w, h } = this.game.view, G = this.grid(), t = this.t;
    ctx.fillStyle = '#2B2A44'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < MARKET.rows; y++) for (let x = 0; x < MARKET.cols; x++) {
      const k = `${x},${y}`, v = this.cells[k], px = G.x + x * G.s, py = G.y + y * G.s;
      ctx.fillStyle = (x + y) % 2 ? '#8A7A68' : '#9A8A76'; ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2; ctx.fillRect(px, py, G.s, G.s); ctx.strokeRect(px, py, G.s, G.s);
      if (v === 'light') { const g = ctx.createRadialGradient(px + G.s / 2, py + G.s / 2, 4, px + G.s / 2, py + G.s / 2, G.s * 1.3); g.addColorStop(0, 'rgba(255,220,120,.45)'); g.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = g; ctx.fillRect(px - G.s, py - G.s, G.s * 3, G.s * 3); }
      if (v) emo(ctx, { stall: '🍢', light: '🏮', bin: '🗑️' }[v], px + G.s / 2, py + G.s / 2 + Math.sin(t * 3 + x) * (v === 'light' ? 2 : 0), G.s * 0.55);
      if (v === 'stall' && this.sad?.has(k)) emo(ctx, '😟', px + G.s - 14, py + 14, 20);
    }
    text(ctx, 'Food Street at night', w / 2, 96, { size: 20 });
    this.pops.draw(ctx, 1 / 60, text); this.drawBtns(ctx, text);
  }
}
