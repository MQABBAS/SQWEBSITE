// 🏫 A school day with Ayesha (trace the first Urdu letters, a Lahore quiz, lunch-box swaps),
// 🎤 talent night at the community hall, and ✨ the Sheesh Mahal mirror puzzle: turn the little
// mirrors so a beam of light bounces all the way to the lamp, and the whole palace sparkles.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { OUTLINE as OUT, ell, rr, text, star } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';
import { lahoreSave } from '../../world/FoodUI.js';

const AYESHA = { pitch: 1.3, speed: 1.05, flavour: 'bubbly' };
const TEACHER = { pitch: 1.0, speed: 0.95, flavour: 'soft' };

// the first three letters of the Urdu alphabet, as dots to trace (in a 0..1 box), right to left
export const LETTERS = [
  { name: 'Alif', glyph: 'ا', sound: '“a”, like in apple', dots: [[0.5, 0.05], [0.5, 0.3], [0.5, 0.55], [0.5, 0.8], [0.5, 0.95]] },
  { name: 'Bay', glyph: 'ب', sound: '“b”, like in banana!', dots: [[0.95, 0.45], [0.85, 0.62], [0.65, 0.7], [0.45, 0.7], [0.25, 0.68], [0.08, 0.5]], extra: [[0.5, 0.92]] },
  { name: 'Pay', glyph: 'پ', sound: '“p”, like in Pakistan', dots: [[0.95, 0.45], [0.85, 0.62], [0.65, 0.7], [0.45, 0.7], [0.25, 0.68], [0.08, 0.5]], extra: [[0.38, 0.92], [0.5, 0.82], [0.62, 0.92]] },
];
export const QUIZ = [
  ['Which garden has three terraces of fountains?', ['Shalimar Gardens', 'The zoo', 'The bus stop'], 0],
  ['What is Pakistan’s national game?', ['Field hockey', 'Snowboarding', 'Bowling'], 0],
  ['How do you say “thank you” in Urdu?', ['Chalo', 'Shukriya', 'Theek hai'], 1],
  ['Which tall white tower stands in Iqbal Park?', ['Big Ben', 'Minar-e-Pakistan', 'A lighthouse'], 1],
  ['What do you use to fly kites safely?', ['Cotton string, in an open park', 'Wire, on a roof', 'Glass string'], 0],
  ['What is “ek, do, teen”?', ['Colours', 'One, two, three', 'Days of the week'], 1],
];

export class SchoolScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'A school day with Ayesha'; this.icon = '🏫'; this.gameId = 'school'; this.sceneName = 'school'; this.song = 'lahoreIn'; this.hint = 'Trace the letter: drag through the dots in order (start at the big one).'; }
  async start() {
    this.pops = new Pops(); this.part = 'trace'; this.li = 0; this.di = 0; this.score = 0; this.wrong = 0;
    Voice.say('Assalam-o-Alaikum, class! Today: alif, bay, pay!', TEACHER);
  }
  box() { const { w, h } = this.game.view, s = Math.min(h * 0.55, 300); return { x: w / 2 - s / 2, y: h * 0.22, s }; }
  dot(i) { const L = LETTERS[this.li], B = this.box(), [x, y] = L.dots[i]; return { x: B.x + x * B.s, y: B.y + y * B.s }; }
  onDown(p) { this.onDrag(p); }
  onDrag(p) {
    if (this.part !== 'trace' || this.done || !p) return;
    const L = LETTERS[this.li]; if (this.di >= L.dots.length) return;
    const d = this.dot(this.di);
    if (Math.hypot(p.x - d.x, p.y - d.y) < (this.little ? 44 : 32)) { this.di++; Audio.tone(500 + this.di * 60, 0.08, { type: 'triangle', vol: 0.12 }); if (this.di >= L.dots.length) this.letterDone(); }
  }
  letterDone() {
    const L = LETTERS[this.li]; Audio.sfx('chime'); this.score++;
    this.pops.add(`${L.name}! ${L.glyph}  Shabash!`, this.game.view.w / 2, 120, '#FFE06B', 32); Voice.say(`${L.name}! Shabash!`, TEACHER);
    setTimeout(() => { if (this.done) return; this.li++; this.di = 0; if (this.li >= LETTERS.length) this.toQuiz(); }, 1200);
  }
  toQuiz() {
    this.part = 'quiz'; this.qi = 0; this.tip('Quiz time! Tap the right answer.');
    let s = (Date.now() / 86400000) | 0; this.qs = QUIZ.map((q, i) => [q, (i * 7 + s) % 11]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(a => a[0]);
    this.askQ();
  }
  askQ() {
    const { w, h } = this.game.view, [, opts] = this.qs[this.qi], bw = Math.min(300, (w - 80) / 3);
    this.btns = opts.map((o, i) => ({ x: w / 2 - (bw * 3 + 40) / 2 + i * (bw + 20), y: h * 0.55, w: bw, h: 80, label: o, size: 17, fn: () => this.answer(i) }));
  }
  answer(i) {
    const [, , right] = this.qs[this.qi];
    if (i === right) { this.score++; Audio.sfx('chime'); this.pops.add('Correct! ⭐', this.game.view.w / 2, 140, '#FFE06B', 30); }
    else { this.wrong++; Audio.sfx('oops'); this.pops.add(`It was: ${this.qs[this.qi][1][right]}`, this.game.view.w / 2, 140, '#fff', 22); }
    this.btns = []; this.qi++;
    setTimeout(() => { if (this.done) return; if (this.qi >= this.qs.length) this.toLunch(); else this.askQ(); }, 1100);
  }
  toLunch() {
    const { w, h } = this.game.view; this.part = 'lunch'; this.tip('Break time! Swap lunch boxes with a friend?');
    const opts = [['🌯 Ayesha’s paratha roll', 'Ayesha: “Nani made it! Take half!”'], ['🥟 Ali’s samosa', 'Ali: “It’s a bit squashed, but yummy!”'], ['🍎 Zainab’s apple', 'Zainab: “Crunch! Healthy power!”']];
    const bw = Math.min(300, (w - 80) / 3);
    this.btns = opts.map(([l, say], i) => ({ x: w / 2 - (bw * 3 + 40) / 2 + i * (bw + 20), y: h * 0.55, w: bw, h: 80, label: l, size: 16, fn: () => { this.btns = []; this.lunch = say; Audio.sfx('nom'); Voice.say('Mazaydar!', AYESHA); setTimeout(() => this.end(), 1200); } }));
  }
  end() {
    const st = lahoreSave(); st.school = (st.school || 0) + 1; st.letters = Math.max(st.letters || 0, LETTERS.length); Save.write();
    learnPhrase('ur', 'shukriya', { quiet: true });
    this.finish({ stars: this.wrong === 0 ? 3 : this.wrong === 1 ? 2 : 1, title: '🏫 What a school day!', quest: 'school', lines: ['You traced alif ا, bay ب and pay پ: the first letters of Urdu!', `Quiz: ${3 - this.wrong} of 3 right`, this.lunch || ''] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    ctx.fillStyle = '#F6E7C8'; ctx.fillRect(0, 0, w, h);
    // blackboard
    ctx.fillStyle = '#2F5D48'; ctx.strokeStyle = '#8A5A3A'; ctx.lineWidth = 10; rr(ctx, w * 0.12, 56, w * 0.76, h * 0.62, 10); ctx.fill(); ctx.stroke();
    if (this.part === 'trace' && this.li < LETTERS.length) {
      const L = LETTERS[this.li], B = this.box();
      text(ctx, `${L.name}  ${L.glyph}`, w / 2, 90, { size: 30, color: '#fff' });
      text(ctx, L.sound, w / 2, B.y + B.s + 30, { size: 18, color: '#DFF5E5' });
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); L.dots.forEach((_, i) => { const d = this.dot(i); i ? ctx.lineTo(d.x, d.y) : ctx.moveTo(d.x, d.y); }); ctx.stroke();
      ctx.strokeStyle = '#FFE06B'; ctx.lineWidth = 10; ctx.beginPath(); for (let i = 0; i < this.di; i++) { const d = this.dot(i); i ? ctx.lineTo(d.x, d.y) : ctx.moveTo(d.x, d.y); } ctx.stroke(); ctx.lineCap = 'butt';
      L.dots.forEach((_, i) => { const d = this.dot(i); ctx.fillStyle = i < this.di ? '#FFE06B' : i === this.di ? '#fff' : 'rgba(255,255,255,.6)'; ell(ctx, d.x, d.y, i === this.di ? 12 + Math.sin(t * 6) * 2 : 7, i === this.di ? 12 + Math.sin(t * 6) * 2 : 7); ctx.fill(); });
      if (this.di >= L.dots.length && L.extra) for (const [x, y] of L.extra) { ctx.fillStyle = '#FFE06B'; ell(ctx, B.x + x * B.s, B.y + y * B.s, 9, 9); ctx.fill(); }
    }
    if (this.part === 'quiz' && this.qs?.[this.qi]) text(ctx, this.qs[this.qi][0], w / 2, h * 0.3, { size: 24, color: '#fff' });
    if (this.part === 'lunch') text(ctx, '🔔 Break time! Swap lunch with a friend?', w / 2, h * 0.3, { size: 24, color: '#fff' });
    // little desks
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#B07A4A'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(ctx, w * 0.1 + i * w * 0.17, h * 0.86, w * 0.12, 22, 5); ctx.fill(); ctx.stroke(); }
    this.pops.draw(ctx, 1 / 60, text); this.drawBtns(ctx, text);
  }
}

// ───────────────────────────── 🎤 TALENT NIGHT ─────────────────────────────
const JOKES = [
  ['Why did the banana go to the doctor?', 'Because it wasn’t peeling well!'],
  ['What do you call a sleeping kite?', 'A kite-nap!'],
  ['Why did the chai cup stay calm?', 'It was a cup of chill-ai!'],
];
export class TalentScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Talent night'; this.icon = '🎤'; this.gameId = 'talent'; this.sceneName = 'talent'; this.song = 'lahoreIn'; this.hint = 'Pick your act!'; }
  async start() {
    const { w, h } = this.game.view, bw = Math.min(260, (w - 80) / 3); this.pops = new Pops(); this.act = null;
    this.btns = [['🎤 Sing a song', 'sing'], ['😂 Tell a joke', 'joke'], ['🖼️ Show a drawing', 'draw']].map(([l, a], i) => ({ x: w / 2 - (bw * 3 + 40) / 2 + i * (bw + 20), y: h * 0.62, w: bw, h: 72, label: l, fn: () => this.pick(a) }));
  }
  pick(a) {
    const { w, h } = this.game.view; this.act = a; this.btns = [];
    if (a === 'sing') { this.notes = Array.from({ length: 10 }, (_, i) => ({ at: 1.6 + i * (this.little ? 0.9 : 0.7), hit: null })); this.t0 = this.t; this.hits = 0; this.tip('Tap when each note reaches the line! 🎵'); }
    if (a === 'joke') { this.tip('Pick a joke to tell!'); const bw = Math.min(320, (w - 80) / 3); this.btns = JOKES.map((j, i) => ({ x: w / 2 - (bw * 3 + 40) / 2 + i * (bw + 20), y: h * 0.6, w: bw, h: 80, label: j[0], size: 15, fn: () => { this.btns = []; this.joke = j; Audio.sfx('boop'); setTimeout(() => { Audio.sfx('fanfare'); this.pops.add('😂 HAHAHA!', w / 2, 160, '#FFE06B', 40); }, 1400); setTimeout(() => this.judge(3), 3200); } })); }
    if (a === 'draw') {
      const st = lahoreSave(); this.art = st.kiteArt || st.mehndi?.[0] || null;
      if (this.art) { this.img = new Image(); this.img.src = this.art; setTimeout(() => this.judge(3), 2500); }
      else { this.strokes = []; this.tip('Draw a quick picture with your finger, then tap ✅ Done!'); this.btns = [{ x: w - 170, y: h - 110, w: 140, h: 60, label: '✅ Done', fn: () => { this.btns = []; this.judge(this.strokes.length > 2 ? 3 : 2); } }]; }
    }
  }
  onDown(p) {
    if (this.act === 'draw' && this.strokes && p) this.strokes.push([p]);
    if (this.act === 'sing' && this.notes) {
      const now = this.t - this.t0, n = this.notes.find(n => n.hit === null && Math.abs(n.at - now) < (this.little ? 0.35 : 0.25));
      if (n) { n.hit = true; this.hits++; Audio.tone(440 * 2 ** ([0, 2, 4, 7, 9][this.hits % 5] / 12), 0.25, { type: 'triangle', vol: 0.2 }); } else Audio.sfx('tap');
    }
  }
  onDrag(p) { if (this.act === 'draw' && this.strokes?.length && p) this.strokes[this.strokes.length - 1].push(p); }
  update(dt) {
    super.update(dt);
    if (this.act === 'sing' && this.notes && !this.judged) { const now = this.t - this.t0; for (const n of this.notes) if (n.hit === null && now - n.at > 0.4) n.hit = false; if (now > this.notes[this.notes.length - 1].at + 0.8) this.judge(this.hits >= 8 ? 3 : this.hits >= 5 ? 2 : 1); }
  }
  judge(stars) {
    if (this.judged) return; this.judged = true; this.stars = stars; Audio.sfx('fanfare');
    setTimeout(() => {
      const st = lahoreSave(); (st.talent ||= []).includes(this.act) || st.talent.push(this.act); Save.write();
      this.finish({ stars, title: '🎤 The judges love it!', quest: 'talent', lines: [{ sing: `You sang ${this.hits} of 10 notes in time.`, joke: this.joke ? `“${this.joke[0]}” … “${this.joke[1]}”` : '', draw: 'The judges hold your picture up for everyone to see!' }[this.act], 'Judge Nani: “Wah wah! Ten out of ten!”'] });
    }, 1600);
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    ctx.fillStyle = '#3B2A4A'; ctx.fillRect(0, 0, w, h);
    // curtains and the stage
    ctx.fillStyle = '#B8324A'; for (const x of [0, w - w * 0.12]) { ctx.fillRect(x, 0, w * 0.12, h); }
    ctx.fillStyle = '#8A5A3A'; ctx.fillRect(0, h * 0.78, w, h * 0.22);
    const sp = ctx.createRadialGradient(w / 2, h * 0.7, 10, w / 2, h * 0.7, 260); sp.addColorStop(0, 'rgba(255,240,180,.55)'); sp.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = sp; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { ctx.fillStyle = '#1E1528'; ell(ctx, w * 0.12 + i * w * 0.05, h - 20 + Math.abs(Math.sin(t * 3 + i)) * (this.judged ? 6 : 1), 18, 22); ctx.fill(); }
    if (this.act === 'sing' && this.notes) {
      const now = this.t - this.t0, lx = w * 0.25;
      ctx.strokeStyle = '#FFE06B'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(lx, h * 0.3); ctx.lineTo(lx, h * 0.55); ctx.stroke();
      for (const n of this.notes) { const x = lx + (n.at - now) * 260; if (x < 0 || x > w) continue; text(ctx, n.hit ? '✨' : '♪', x, h * 0.43, { size: 40, color: n.hit === false ? '#888' : '#fff' }); }
    }
    if (this.act === 'joke' && this.joke) { text(ctx, this.joke[0], w / 2, h * 0.3, { size: 22, color: '#fff' }); if (this.t % 10 > 0) text(ctx, this.joke[1], w / 2, h * 0.4, { size: 26, color: '#FFE06B' }); }
    if (this.act === 'draw') {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#C9A050'; ctx.lineWidth = 8; rr(ctx, w / 2 - 130, h * 0.18, 260, 260, 8); ctx.fill(); ctx.stroke();
      if (this.img?.complete && this.img.naturalWidth) ctx.drawImage(this.img, w / 2 - 120, h * 0.18 + 10, 240, 240);
      if (this.strokes) { ctx.strokeStyle = '#E8504F'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (const s of this.strokes) { ctx.beginPath(); s.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); } ctx.lineCap = 'butt'; }
    }
    if (!this.act) text(ctx, '🎤 Talent night at the community hall!', w / 2, h * 0.3, { size: 28, color: '#fff' });
    if (this.judged) for (let i = 0; i < 3; i++) { const x = w * 0.3 + i * w * 0.2; ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, x - 40, h * 0.62, 80, 56, 8); ctx.fill(); ctx.stroke(); text(ctx, `${this.stars >= 3 ? 10 : this.stars === 2 ? 9 : 8}`, x, h * 0.62 + 30, { size: 30, color: '#3A2A1A', stroke: null }); }
    this.pops.draw(ctx, 1 / 60, text); this.drawBtns(ctx, text);
  }
}

// ───────────────────────────── ✨ SHEESH MAHAL MIRRORS ─────────────────────────────
// levels: a grid, the row the light enters from the left, mirrors { x, y, want }, the lamp, decoys
export const MIRROR_LEVELS = [
  { cols: 5, rows: 3, row: 0, lamp: [4, 2], mirrors: [[2, 0, '\\'], [2, 2, '\\']], decoys: [[0, 2], [4, 0]] },
  { cols: 6, rows: 4, row: 1, lamp: [5, 0], mirrors: [[1, 1, '\\'], [1, 3, '\\'], [4, 3, '/'], [4, 0, '/']], decoys: [[3, 0], [5, 2]] },
  { cols: 7, rows: 5, row: 4, lamp: [3, 0], mirrors: [[2, 4, '/'], [2, 1, '/'], [5, 1, '\\'], [5, 3, '/'], [3, 3, '\\']], decoys: [[6, 4], [0, 2]] },
];
const BOUNCE = { '/': { '1,0': [0, -1], '0,-1': [1, 0], '-1,0': [0, 1], '0,1': [-1, 0] }, '\\': { '1,0': [0, 1], '0,1': [1, 0], '-1,0': [0, -1], '0,-1': [-1, 0] } };
// follow the beam; returns { cells: [[x,y]...], lit: true if it reaches the lamp }
export function trace(L, state) {
  let x = -1, y = L.row, dx = 1, dy = 0; const cells = [];
  for (let i = 0; i < 200; i++) {
    x += dx; y += dy;
    if (x < 0 || y < 0 || x >= L.cols || y >= L.rows) return { cells, lit: false };
    cells.push([x, y]);
    if (x === L.lamp[0] && y === L.lamp[1]) return { cells, lit: true };
    const m = state[`${x},${y}`]; if (m) [dx, dy] = BOUNCE[m][`${dx},${dy}`];
  }
  return { cells, lit: false };
}
export class MirrorScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Sheesh Mahal mirrors'; this.icon = '✨'; this.gameId = 'mirrors'; this.sceneName = 'mirrors'; this.song = 'lahoreIn'; this.hint = 'Tap a mirror to turn it. Bounce the light all the way to the lamp!'; }
  async start() { this.pops = new Pops(); this.lv = 0; this.taps = 0; this.load(); }
  load() {
    const L = MIRROR_LEVELS[this.lv]; this.L = L; this.state = {}; this.solved = false;
    for (const [x, y, want] of L.mirrors) this.state[`${x},${y}`] = want === '/' ? '\\' : '/';
    for (const [x, y] of L.decoys) this.state[`${x},${y}`] = (x + y) % 2 ? '/' : '\\';
    this.say(`Room ${this.lv + 1} of ${MIRROR_LEVELS.length}`);
  }
  geo() { const { w, h } = this.game.view, L = this.L, S = Math.floor(Math.min((w - 160) / L.cols, (h - 170) / L.rows)); return { S, ox: Math.floor((w - S * L.cols) / 2) + 20, oy: 90 }; }
  onDown(p) {
    if (this.done || this.solved || !p) return;
    const { S, ox, oy } = this.geo(), x = Math.floor((p.x - ox) / S), y = Math.floor((p.y - oy) / S), k = `${x},${y}`;
    if (!this.state[k]) return;
    this.state[k] = this.state[k] === '/' ? '\\' : '/'; this.taps++; Audio.sfx('tink');
    if (trace(this.L, this.state).lit) {
      this.solved = true; Audio.sfx('magic'); this.pops.add(['Sparkle! ✨', 'Wah! ✨✨', 'The whole palace shines! ✨✨✨'][this.lv], this.game.view.w / 2, 70, '#FFE06B', 30);
      setTimeout(() => { if (this.done) return; this.lv++; if (this.lv >= MIRROR_LEVELS.length) this.end(); else this.load(); }, 1500);
    }
  }
  end() {
    const st = lahoreSave(); st.mirrors = true; Save.write();
    const min = MIRROR_LEVELS.reduce((n, L) => n + L.mirrors.length, 0);
    this.finish({ stars: this.taps <= min + 2 ? 3 : this.taps <= min + 8 ? 2 : 1, title: '✨ The mirror palace sparkles!', quest: 'mirrors', lines: ['The Sheesh Mahal is covered in tiny mirrors. Long ago, one candle could make the whole room twinkle like stars!', `${this.taps} turns`] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, L = this.L; if (!L) return;
    ctx.fillStyle = this.solved ? '#5A3F7A' : '#3A2A55'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = (i * 97) % w, y = (i * 53) % h; ctx.globalAlpha = (this.solved ? 0.8 : 0.25) * (0.5 + Math.sin(t * 3 + i) * 0.5); star(ctx, x, y, 5, '#FFF4C4'); } ctx.globalAlpha = 1;
    const { S, ox, oy } = this.geo();
    for (let y = 0; y < L.rows; y++) for (let x = 0; x < L.cols; x++) { ctx.fillStyle = (x + y) % 2 ? '#F1E3C8' : '#E6D3B0'; ctx.fillRect(ox + x * S, oy + y * S, S, S); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.strokeRect(ox, oy, S * L.cols, S * L.rows);
    // the candle on the left and the lamp to light
    text(ctx, '🕯️', ox - 30, oy + L.row * S + S / 2, { size: 30, stroke: null });
    const [lx, ly] = L.lamp, lit = this.solved; ctx.fillStyle = lit ? '#FFE06B' : '#C9B07A'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; ell(ctx, ox + lx * S + S / 2, oy + ly * S + S / 2, S * 0.28, S * 0.28); ctx.fill(); ctx.stroke();
    if (lit) { const g = ctx.createRadialGradient(ox + lx * S + S / 2, oy + ly * S + S / 2, 0, ox + lx * S + S / 2, oy + ly * S + S / 2, S * 2); g.addColorStop(0, 'rgba(255,230,120,.7)'); g.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = g; ctx.fillRect(ox + lx * S - S * 2, oy + ly * S - S * 2, S * 5, S * 5); }
    // mirrors
    for (const [k, m] of Object.entries(this.state)) {
      const [x, y] = k.split(',').map(Number), cx = ox + x * S + S / 2, cy = oy + y * S + S / 2, r = S * 0.38;
      ctx.strokeStyle = '#7FD7FF'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath();
      if (m === '/') { ctx.moveTo(cx - r, cy + r); ctx.lineTo(cx + r, cy - r); } else { ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r); } ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineCap = 'butt';
    }
    // the beam
    const tr = trace(L, this.state); ctx.strokeStyle = 'rgba(255,224,107,.9)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(ox - 10, oy + L.row * S + S / 2);
    for (const [x, y] of tr.cells) ctx.lineTo(ox + x * S + S / 2, oy + y * S + S / 2);
    if (!tr.lit && tr.cells.length) { const [x, y] = tr.cells[tr.cells.length - 1], p = tr.cells[tr.cells.length - 2] || [-1, L.row]; ctx.lineTo(ox + x * S + S / 2 + (x - p[0]) * S * 0.6, oy + y * S + S / 2 + (y - p[1]) * S * 0.6); }
    ctx.stroke();
    this.pops.draw(ctx, 1 / 60, text);
  }
}
