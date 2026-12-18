// 👮🕵️ Career mission games for police officers and detectives:
//   🔍 SearchScene: find the things on the list (lost-and-found box, the stadium stands, the
//      storeroom), find little Bilu in the busy bazaar, or spot the differences in a copied painting.
//   🛺 ChaseScene: chase a silly Velvet Paw Gang thief by rickshaw or on foot, dodging carts, goats
//      and puddles, then catch them with a net (no weapons, ever: a net and bubble-cuffs).
//   🗣️ InterviewScene: listen to witnesses and answer the detective's questions (and the press and
//      debate interviews for celebrities and mayors, where every kind answer is right).
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Save } from '../../core/Save.js';
import { Input } from '../../core/Input.js';
import { OUTLINE as OUT, ell, rr, text, shade } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { drawCar, drawGoat } from '../../world/art/lahore.js';
import { PEOPLE_LHR } from '../../world/data/lahore.js';
import { MAYOR_CASES, MAYOR_SEARCH } from '../../world/data/mayorCases.js';

const P = (skin, top, hair, trousers, extra = {}) => ({ type: 'person', colors: { main: top, second: hair, third: trousers }, look: { skin, hair: 'short', headwear: 'none', glasses: false, size: 'grown', outfit: 'kameez', ...extra } });
const lookOf = id => PEOPLE_LHR.find(p => p.id === id)?.look;
export const THIEF = { type: 'cat', colors: { main: '#8E6BC8', second: '#5A3590', third: '#FFD84D' } };
const SKINS = ['#C68642', '#E0AC69', '#8D5524', '#A86B3C', '#F1C27D'];
const TOPS = ['#5BC0FF', '#3FAE5A', '#FF8A3D', '#B57BFF', '#FF8FB1', '#7FE3D3', '#F4E3C3', '#2B5FAF'];

// a tiny seeded random, so a search scene is the same each time you open it
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// wrap a line of text into a box
export function wrapText(ctx, str, x, y, maxW, { size = 18, color = '#3A2A1A', lh = 1.3, align = 'center' } = {}) {
  ctx.font = `600 ${size}px Fredoka, sans-serif`;
  const words = String(str).split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  lines.forEach((l, i) => text(ctx, l, x, y + i * size * lh, { size, color, stroke: null, align, weight: 600 }));
  return lines.length * size * lh;
}
function bubble(ctx, x, y, w, h) { ctx.fillStyle = '#FFF8EA'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 16); ctx.fill(); ctx.stroke(); }

// ───────────────────────────── 🔍 SEARCH ─────────────────────────────
export const SEARCH_SETS = {
  lostfound: { title: 'The lost-and-found box', bg: '#C99A62', find: [['🔑', 'the keys'], ['🧸', 'a teddy'], ['☂️', 'an umbrella'], ['🧢', 'a cap'], ['👓', 'some glasses']],
    clutter: ['📦', '🧦', '📚', '🧤', '🎈', '🥿', '🧣', '📎', '🪀', '🧶', '🍼', '🪁', '🎒', '🧃'], line: 'Every lost thing has someone missing it. Find the five things on the list!' },
  stadium: { title: 'Where is the trophy?', bg: '#5E9E5A', find: [['🏆', 'the trophy'], ['🐾', 'a velvet paw print'], ['🐾', 'another paw print']],
    clutter: ['🧢', '🥤', '🍿', '📣', '🏏', '🧃', '🎌', '🧤', '🪭', '📸', '🎉', '🥨'], line: 'The trophy was right here before the final! Search the stands.' },
  printer: { title: 'The old storeroom', bg: '#8A7058', find: [['🖨️', 'the toy printing press'], ['💵', 'the funny notes'], ['🐾', 'a velvet paw print']],
    clutter: ['📦', '🧺', '🪣', '🥫', '🧹', '🪜', '🧂', '🫖', '🕯️', '🗝️', '🧴', '🪔'], line: 'The pretend money came from somewhere in here…' },
  crowd: { title: 'Find Bilu!', mode: 'crowd', line: 'Bilu has a yellow cap, a red shirt and a green balloon. Tap him!' },
  truckart: { title: 'Spot the copy', mode: 'diff', line: 'The right painting is the copy. Tap the 5 things that are different!' },
};
// the 5 differences in the copied truck-art painting (spots in a 0..1 box)
Object.assign(SEARCH_SETS, MAYOR_SEARCH);
export const DIFFS = [{ k: 'sun', x: 0.78, y: 0.2 }, { k: 'eye', x: 0.5, y: 0.45 }, { k: 'flower', x: 0.2, y: 0.74 }, { k: 'heart', x: 0.8, y: 0.74 }, { k: 'dots', x: 0.5, y: 0.93 }];

export class SearchScene extends MiniScene {
  constructor(g, d) {
    super(g, d); this.set = SEARCH_SETS[d?.set] ? d.set : 'lostfound'; this.S = SEARCH_SETS[this.set];
    this.title = this.S.title; this.icon = this.S.mode === 'diff' ? '🎨' : '🔍'; this.gameId = 'search'; this.sceneName = 'search'; this.song = 'lahoreIn'; this.hint = this.S.line;
  }
  async start() {
    const { w, h } = this.game.view, R = rng(this.set.length * 977 + 13);
    this.pops = new Pops(); this.miss = 0; this.found = 0; this.idle = 0;
    const area = { x: 40, y: 150, w: w - 80, h: h - 190 };
    this.area = area;
    if (this.S.mode === 'crowd') {
      // 26 people drifting about; Bilu is one of them (and three kids look a bit like him)
      this.people = [];
      for (let i = 0; i < 26; i++) {
        const kid = R() < 0.4, bilu = i === 17;
        const near = !bilu && i % 7 === 2;     // look-alikes: a yellow cap but a blue shirt, or a red shirt and no cap
        const top = bilu ? '#E8403A' : near ? (i % 2 ? '#2B5FAF' : '#E8403A') : TOPS[Math.floor(R() * TOPS.length)];
        const cap = bilu || (near && i % 2);
        const look = P(SKINS[Math.floor(R() * SKINS.length)], top, '#2E2A33', '#2E2A33', { size: bilu || kid || near ? 'kid' : 'grown', headwear: cap ? 'cap' : R() < 0.3 ? 'topi' : 'none', hijabColor: cap ? '#FFD84D' : '#fff', hair: R() < 0.4 ? 'long' : 'short', dupatta: !cap && R() < 0.3 ? TOPS[Math.floor(R() * 8)] : undefined });
        this.people.push({ look, bilu, x: area.x + 30 + R() * (area.w - 60), y: area.y + 60 + (i % 5) * (area.h - 70) / 5 + R() * 20, vx: (R() - 0.5) * 30, balloon: bilu ? '#3FAE5A' : R() < 0.25 ? ['#FF6B6B', '#5BC0FF', '#FFD84D'][i % 3] : null });
      }
      this.people.sort((a, b) => a.y - b.y);
      this.need = 1;
      return;
    }
    if (this.S.mode === 'diff') { this.need = DIFFS.length; this.got = new Set(); return; }
    // hidden things: the list, then clutter, scattered without overlapping
    const sz = this.little ? 52 : 44, spots = [];
    const free = (x, y) => spots.every(s => Math.hypot(s.x - x, s.y - y) > sz * 1.05);
    const place = (icon, want, name) => { for (let k = 0; k < 60; k++) { const x = area.x + sz / 2 + R() * (area.w - sz), y = area.y + sz / 2 + R() * (area.h - sz); if (free(x, y)) { spots.push({ x, y, icon, want, name, rot: (R() - 0.5) * 0.8 }); return; } } };
    this.S.find.forEach(([ic, nm]) => place(ic, true, nm));
    const n = this.little ? 16 : this.pro ? 40 : 28;
    for (let i = 0; i < n; i++) place(this.S.clutter[i % this.S.clutter.length], false);
    this.items = spots.sort((a, b) => a.y - b.y); this.sz = sz; this.need = this.S.find.length;
  }
  onDown(p) {
    if (!p || this.done || this.found >= this.need) return; this.idle = 0;
    if (this.S.mode === 'crowd') {
      const hit = [...this.people].reverse().find(o => Math.abs(p.x - o.x) < 26 && p.y < o.y + 6 && p.y > o.y - 70);
      if (hit?.bilu) return this.hit(hit.x, hit.y - 40, '🎈 Bilu!');
      this.miss++; Audio.sfx('boop'); this.pops.add(hit ? 'Not Bilu…' : '?', p.x, p.y, '#fff', 20); return;
    }
    if (this.S.mode === 'diff') {
      const b = this.panels()[1];
      const d = DIFFS.find(d => !this.got.has(d.k) && Math.hypot(p.x - (b.x + d.x * b.w), p.y - (b.y + d.y * b.h)) < b.w * 0.13);
      if (d) { this.got.add(d.k); return this.hit(p.x, p.y, '⭕'); }
      this.miss++; Audio.sfx('boop'); return;
    }
    const it = [...this.items].reverse().find(o => !o.gone && Math.hypot(o.x - p.x, o.y - p.y) < this.sz * 0.55);
    if (it?.want) { it.gone = true; return this.hit(it.x, it.y, `✓ ${it.name}`); }
    this.miss++; Audio.sfx('boop'); if (it) it.wig = 0.4;
  }
  hit(x, y, label) {
    this.found++; Audio.sfx('chime'); this.pops.add(label, x, y - 10, '#FFE06B', 24);
    if (this.found >= this.need) {
      Audio.sfx('fanfare');
      const lines = { lostfound: 'Officer Hina: “Everything sorted! Now we can give it all back.”', stadium: 'A trail of velvet paw prints leads out of the stands… after them!', printer: 'A toy press and toy money! A note says “Velvet Paw Gang, Printing Club”.', crowd: 'Bilu: “I was only looking at the kites!”', truckart: 'Five little changes: this painting is the copy!' }[this.set];
      setTimeout(() => this.finish({ stars: this.miss <= 1 ? 3 : this.miss <= 4 ? 2 : 1, title: this.set === 'crowd' ? '🧒 You found Bilu!' : this.set === 'truckart' ? '🎨 You spotted the copy!' : '🔍 Found them all!', again: false, lines: [lines, `${this.miss} wrong taps`] }), 900);
    }
  }
  update(dt) { super.update(dt); this.idle += dt; if (this.people) for (const o of this.people) { o.x += o.vx * dt * (this.found ? 0 : 1); if (o.x < this.area.x + 20 || o.x > this.area.x + this.area.w - 20) o.vx *= -1; } }
  panels() { const { w, h } = this.game.view, s = Math.min((w - 120) / 2, h - 210); return [{ x: w / 2 - s - 20, y: 140, w: s, h: s }, { x: w / 2 + 20, y: 140, w: s, h: s }]; }
  drawPainting(ctx, b, copy) {
    const X = u => b.x + u * b.w, Y = v => b.y + v * b.h, d = k => copy && !this.got?.has(k) ? true : copy ? 'found' : false;
    ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.fillStyle = '#FFD84D'; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E25C5C'; rr(ctx, b.x + 10, b.y + 10, b.w - 20, b.h - 20, 8); ctx.fill();
    // sun (copy: orange, not yellow)
    ctx.fillStyle = d('sun') ? '#FF8A3D' : '#FFE06B'; ell(ctx, X(0.78), Y(0.2), b.w * 0.08, b.w * 0.08); ctx.fill(); ctx.stroke();
    // the peacock: body, tail fan and the big eye (copy: no eye dot)
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.15 + i * 0.7 / 6) + Math.PI; ctx.fillStyle = i % 2 ? '#3FAE5A' : '#2B7BB9'; ell(ctx, X(0.5) + Math.cos(a) * b.w * 0.2, Y(0.5) + Math.sin(a) * b.w * 0.2, b.w * 0.07, b.w * 0.07); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#2B7BB9'; ell(ctx, X(0.5), Y(0.55), b.w * 0.09, b.w * 0.13); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ell(ctx, X(0.5), Y(0.45), b.w * 0.035, b.w * 0.035); ctx.fill(); ctx.stroke();
    if (!d('eye') || d('eye') === 'found') { ctx.fillStyle = OUT; ell(ctx, X(0.5), Y(0.45), b.w * 0.015, b.w * 0.015); ctx.fill(); }
    // flower (copy: 4 petals, not 6)
    const pet = d('flower') ? 4 : 6; ctx.fillStyle = '#FF8FB1'; for (let i = 0; i < pet; i++) { const a = i * Math.PI * 2 / pet; ell(ctx, X(0.2) + Math.cos(a) * b.w * 0.05, Y(0.74) + Math.sin(a) * b.w * 0.05, b.w * 0.035, b.w * 0.035); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#FFD84D'; ell(ctx, X(0.2), Y(0.74), b.w * 0.03, b.w * 0.03); ctx.fill(); ctx.stroke();
    // heart (copy: missing)
    if (!d('heart') || d('heart') === 'found') { ctx.fillStyle = '#fff'; const hx = X(0.8), hy = Y(0.74), r = b.w * 0.04; ctx.beginPath(); ctx.moveTo(hx, hy + r); ctx.bezierCurveTo(hx - r * 2, hy - r * 0.5, hx - r * 0.6, hy - r * 1.8, hx, hy - r * 0.5); ctx.bezierCurveTo(hx + r * 0.6, hy - r * 1.8, hx + r * 2, hy - r * 0.5, hx, hy + r); ctx.fill(); ctx.stroke(); }
    // the border dots (copy: blue dots, not white)
    for (let i = 0; i < 7; i++) { ctx.fillStyle = d('dots') ? '#5BC0FF' : '#fff'; ell(ctx, X(0.2 + i * 0.1), Y(0.93), b.w * 0.018, b.w * 0.018); ctx.fill(); }
    ctx.restore();
    if (copy) for (const k of this.got) { const D = DIFFS.find(o => o.k === k); ctx.strokeStyle = '#3FAE5A'; ctx.lineWidth = 5; ell(ctx, X(D.x), Y(D.y), b.w * 0.1, b.w * 0.1); ctx.stroke(); }
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    if (this.S.mode === 'diff') {
      ctx.fillStyle = '#F6E2C0'; ctx.fillRect(0, 0, w, h);
      const [a, b] = this.panels(); this.drawPainting(ctx, a, false); this.drawPainting(ctx, b, true);
      text(ctx, 'Sana’s painting', a.x + a.w / 2, a.y + a.h + 22, { size: 18, color: '#3A2A1A', stroke: null }); text(ctx, 'The copy?', b.x + b.w / 2, b.y + b.h + 22, { size: 18, color: '#3A2A1A', stroke: null });
      text(ctx, `${this.got.size} of 5 differences`, w / 2, 110, { size: 22 });
    } else if (this.S.mode === 'crowd') {
      ctx.fillStyle = '#E9CFA0'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#E25C5C', '#3FAE5A', '#5BC0FF', '#FFD84D', '#B57BFF', '#FF8A3D'][i]; ctx.beginPath(); ctx.moveTo(i * w / 6, 70); ctx.lineTo((i + 1) * w / 6, 70); ctx.lineTo((i + 0.5) * w / 6, 120); ctx.closePath(); ctx.fill(); }
      for (const o of this.people) {
        if (o.balloon) { ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(o.x + 12, o.y - 40); ctx.lineTo(o.x + 16, o.y - 86); ctx.stroke(); ctx.fillStyle = o.balloon; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ell(ctx, o.x + 16, o.y - 98, 12, 15); ctx.fill(); ctx.stroke(); }
        drawCharacter(ctx, o.look, { x: o.x, y: o.y, scale: 0.55, t: t + o.x, anim: this.found ? 'idle' : 'walk', facing: o.vx > 0 ? 1 : -1 });
        if (o.bilu && (this.found || (this.little && this.idle > 8))) { ctx.strokeStyle = '#FFE06B'; ctx.lineWidth = 4; ell(ctx, o.x, o.y - 30, 34, 48); ctx.stroke(); }
      }
      text(ctx, '🧢 yellow cap · 👕 red shirt · 🎈 green balloon', w / 2, 110, { size: 20 });
    } else {
      ctx.fillStyle = shade(this.S.bg, 0.2); ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = this.S.bg; ctx.strokeStyle = OUT; ctx.lineWidth = 4; rr(ctx, this.area.x - 14, this.area.y - 14, this.area.w + 28, this.area.h + 28, 18); ctx.fill(); ctx.stroke();
      for (const o of this.items) {
        if (o.gone) continue; o.wig = Math.max(0, (o.wig || 0) - 1 / 60);
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot + Math.sin(t * 30) * o.wig * 0.4);
        if (o.want && this.little && this.idle > 8) { ctx.fillStyle = 'rgba(255,230,107,.6)'; ell(ctx, 0, 0, this.sz * 0.6, this.sz * 0.6); ctx.fill(); }
        ctx.font = `${this.sz}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.icon, 0, 2); ctx.restore();
      }
      // the list
      const L = this.S.find, gw = Math.min(70, (w - 40) / L.length);
      L.forEach(([ic], i) => { const got = this.items.filter(o => o.want && o.icon === ic && o.gone).length, all = L.filter(f => f[0] === ic).length, k = L.slice(0, i).filter(f => f[0] === ic).length; const x = w / 2 - (L.length - 1) * gw / 2 + i * gw;
        ctx.fillStyle = k < got ? '#BFF0B0' : '#FFF8EA'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, x - 28, 84, 56, 50, 10); ctx.fill(); ctx.stroke(); ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ic, x, 110); if (k < got) text(ctx, '✓', x + 20, 92, { size: 22, color: '#3FAE5A' }); void all; });
    }
    this.pops.draw(ctx, 1 / 60, text);
  }
}

// ───────────────────────────── 🛺 CHASE ─────────────────────────────
export class ChaseScene extends MiniScene {
  constructor(g, d) {
    super(g, d); this.by = d?.by === 'foot' ? 'foot' : 'rickshaw'; this.who = d?.who || 'a Velvet Paw Gang thief';
    this.title = this.by === 'foot' ? 'Chase on foot!' : 'Rickshaw chase!'; this.icon = this.by === 'foot' ? '🏃' : '🛺'; this.gameId = 'chase'; this.sceneName = 'chase'; this.song = 'lahoreIn';
    this.hint = 'Tap the top or bottom of the screen (or ⬆⬇) to change lanes. Dodge everything!';
  }
  async start() {
    this.pops = new Pops(); this.lane = 1; this.ly = 1; this.gap = 100; this.hits = 0; this.obs = []; this.spawn = 1; this.scroll = 0; this.caught = false; this.wob = 0;
    Voice.say('Stop, in the name of the city!', { pitch: 1.1, speed: 1.1, flavour: 'bubbly' });
    this._k = e => { if (e.key === 'ArrowUp') this.move(-1); if (e.key === 'ArrowDown') this.move(1); };
    addEventListener('keydown', this._k);
  }
  exit() { removeEventListener('keydown', this._k); super.exit(); }
  laneY(i) { const { h } = this.game.view; return h * 0.42 + i * h * 0.17; }
  move(d) { if (this.caught || this.done) return; const n = Math.max(0, Math.min(2, this.lane + d)); if (n !== this.lane) { this.lane = n; Audio.sfx('tap'); } }
  onDown(p) { if (!p) return; if (this.gap <= 10 && !this.caught) return this.net(); this.move(p.y < this.laneY(this.lane) ? -1 : 1); }
  net() {
    if (this.caught) return; this.caught = true; this.btns = []; Audio.sfx('whoosh'); setTimeout(() => Audio.sfx('pop'), 400);
    this.pops.add('🥅 Caught!', this.game.view.w * 0.62, this.laneY(1) - 80, '#FFE06B', 36);
    setTimeout(() => this.finish({ stars: this.hits <= 1 ? 3 : this.hits <= 4 ? 2 : 1, title: '🥅 Caught in the net!', again: false,
      lines: [`${this.who}: “Sorry, sorry! I’ll give it all back!”`, 'Bubble-cuffs on, then off to the Thinking Room to think about being kind.', `${this.hits} bumps on the way`] }), 1500);
  }
  update(dt) {
    super.update(dt); if (this.done) return;
    const { w } = this.game.view, speed = (this.by === 'foot' ? 300 : 380) * (this.pro ? 1.2 : this.little ? 0.8 : 1);
    this.ly += (this.lane - this.ly) * Math.min(1, dt * 12); this.wob = Math.max(0, this.wob - dt);
    if (this.caught) return;
    this.scroll += speed * dt;
    this.gap = Math.max(0, this.gap - dt * (this.little ? 9 : 7));
    if (this.gap <= 10 && !this.btns.length) { this.tip('You caught up! Throw the net! 🥅'); const { h } = this.game.view; this.btns = [{ x: w / 2 - 110, y: h - 100, w: 220, h: 70, label: '🥅 Throw the net!', col: '#FFE06B', fn: () => this.net() }]; }
    // things in the road (none once you are close: the thief is right there)
    this.spawn -= dt;
    if (this.spawn <= 0 && this.gap > 18) { this.spawn = (this.pro ? 0.55 : this.little ? 1.1 : 0.8) + Math.random() * 0.4; this.obs.push({ x: w + 60, lane: Math.floor(Math.random() * 3), kind: ['cart', 'goat', 'puddle', 'bike', 'cart'][Math.floor(Math.random() * 5)] }); }
    for (const o of this.obs) {
      o.x -= speed * dt * (o.kind === 'bike' ? 1.2 : 1);
      if (!o.hit && o.lane === this.lane && Math.abs(o.x - w * 0.22) < 44) { o.hit = true; this.hits++; this.wob = 0.5; this.gap = Math.min(100, this.gap + (this.little ? 4 : 12)); Audio.sfx('thunk'); this.pops.add(o.kind === 'goat' ? 'Baa!' : o.kind === 'puddle' ? 'Splash!' : 'Oops!', w * 0.22, this.laneY(this.lane) - 50, '#fff', 22); if (o.kind === 'goat') Audio.sfx('baa'); }
    }
    this.obs = this.obs.filter(o => o.x > -80);
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    // shops sliding past, then the road
    ctx.fillStyle = '#F6E2C0'; ctx.fillRect(0, 0, w, h);
    const off = -(this.scroll * 0.5) % 160;
    for (let x = off - 160; x < w + 160; x += 160) { const k = Math.abs(Math.floor((x - off) / 160)) % 5; ctx.fillStyle = ['#E9B6A0', '#F0C89A', '#C9E4B5', '#BFE3FF', '#F4D6E8'][k]; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, x + 6, h * 0.12, 148, h * 0.2, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = ['#E25C5C', '#3FAE5A', '#5BC0FF', '#FFD84D', '#B57BFF'][k]; ctx.fillRect(x + 6, h * 0.12 + h * 0.2 - 18, 148, 14); }
    ctx.fillStyle = '#8A8A8A'; ctx.fillRect(0, this.laneY(0) - h * 0.09, w, h * 0.17 * 3);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.setLineDash([30, 30]); ctx.lineDashOffset = this.scroll % 60;
    for (const i of [0.5, 1.5]) { ctx.beginPath(); ctx.moveTo(0, this.laneY(i)); ctx.lineTo(w, this.laneY(i)); ctx.stroke(); }
    ctx.setLineDash([]);
    // obstacles
    for (const o of this.obs) {
      const y = this.laneY(o.lane);
      if (o.kind === 'goat') drawGoat(ctx, { x: o.x, y: y + 10, f: -1, walk: true }, t);
      else if (o.kind === 'puddle') { ctx.fillStyle = 'rgba(90,150,220,.7)'; ell(ctx, o.x, y + 8, 40, 14); ctx.fill(); }
      else if (o.kind === 'bike') { ctx.strokeStyle = OUT; ctx.lineWidth = 3; for (const dx of [-16, 16]) { ell(ctx, o.x + dx, y + 8, 11, 11); ctx.stroke(); } ctx.fillStyle = '#5BC0FF'; ell(ctx, o.x, y - 20, 9, 9); ctx.fill(); ctx.stroke(); }
      else { ctx.fillStyle = '#C08A4E'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, o.x - 34, y - 22, 68, 30, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FF8A3D'; for (let i = 0; i < 4; i++) { ell(ctx, o.x - 22 + i * 15, y - 26, 7, 7); ctx.fill(); } ell(ctx, o.x - 20, y + 10, 8, 8); ctx.fillStyle = '#555'; ctx.fill(); ctx.stroke(); ell(ctx, o.x + 20, y + 10, 8, 8); ctx.fill(); ctx.stroke(); }
    }
    // the thief ahead (closer as the gap shrinks)
    const tx = w * 0.3 + (this.caught ? 120 : 140 + this.gap * (w * 0.5) / 100), ty = this.laneY(1) + Math.sin(t * 3) * 8;
    if (this.by === 'rickshaw' && !this.caught) drawCar(ctx, { x: tx, y: ty, dir: 0, kind: 'rickshaw', color: '#6B3FA0' }, t);
    drawCharacter(ctx, THIEF, { x: tx + (this.by === 'rickshaw' && !this.caught ? -6 : 0), y: ty + (this.by === 'rickshaw' && !this.caught ? -14 : 10), scale: 0.6, t, anim: this.caught ? 'idle' : 'run', facing: 1, cos: { neck: 'starCape' } });
    if (this.caught) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(tx - 50 + i * 14, ty - 70); ctx.lineTo(tx - 50 + i * 14 + 40, ty + 20); ctx.stroke(); ctx.beginPath(); ctx.moveTo(tx + 50 - i * 14, ty - 70); ctx.lineTo(tx + 10 - i * 14, ty + 20); ctx.stroke(); } text(ctx, '🫧🫧', tx, ty - 90, { size: 30 }); }
    // you
    const my = this.laneY(this.ly) + Math.sin(this.wob * 40) * this.wob * 10, mx = w * 0.22;
    if (this.by === 'rickshaw') { drawCar(ctx, { x: mx, y: my, dir: 0, kind: 'rickshaw', color: '#3FAE5A' }, t); drawCharacter(ctx, Save.data.hero, { x: mx - 6, y: my - 14, scale: 0.55, t, anim: 'idle', facing: 1, cos: Save.data.cosmetics?.equipped }); }
    else drawCharacter(ctx, Save.data.hero, { x: mx, y: my + 10, scale: 0.62, t, anim: 'run', facing: 1, cos: Save.data.cosmetics?.equipped });
    // the gap meter
    ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(ctx, w / 2 - 160, 76, 320, 22, 11); ctx.fill();
    ctx.fillStyle = this.gap <= 10 ? '#3FAE5A' : '#FFD84D'; rr(ctx, w / 2 - 158, 78, 316 * (1 - this.gap / 100), 18, 9); ctx.fill();
    text(ctx, this.gap <= 10 ? 'Right behind them!' : `${Math.round(this.gap)} m behind ${this.who.split(' of ')[0]}`, w / 2, 112, { size: 18 });
    if (Input.dir?.up && !this._u) { this._u = true; this.move(-1); } if (!Input.dir?.up) this._u = false;
    if (Input.dir?.down && !this._dn) { this._dn = true; this.move(1); } if (!Input.dir?.down) this._dn = false;
    this.pops.draw(ctx, 1 / 60, text); this.drawBtns(ctx, text);
  }
}

// ───────────────────────────── 🗣️ INTERVIEW ─────────────────────────────
// people: who speaks ({ id from Lahore, or name + look }), then questions [q, choices, right]
// (right = -1: every answer is fine, it just shapes your star style)
export const CASES = {
  bangle: { title: 'Who saw the bangle thief?', people: [
    { id: 'hafeez', says: 'I was frying jalebi when I heard jingle-jingle-jingle, going towards the rickshaws!' },
    { id: 'zain', says: 'I saw a cat in a purple velvet cape! It had a big box under its arm.' },
    { id: 'fatima', says: 'A purple rickshaw was waiting with its engine running. Putt-putt-putt!' }],
    qs: [['What did the thief wear?', ['A purple velvet cape', 'A cricket helmet', 'A big flower garland'], 0], ['How is the thief getting away?', ['By purple rickshaw', 'On a camel', 'By the Orange Line'], 0]],
    end: 'It’s Mr Whiskers of the Velvet Paw Gang! After that purple rickshaw!' },
  fakes: { title: 'Who paid with funny money?', people: [
    { id: 'farah', says: 'Someone paid for ten kebabs with a note that says “One Banana-Rupee”. It has a cat on it!' },
    { name: 'Tikka Uncle', look: P('#8D5524', '#FFF8EA', '#2E2A33', '#FFF8EA', { headwear: 'topi', beard: '#2E2A33' }), says: 'Same here! The note was still warm, like it came straight from a printer.' },
    { name: 'Lassi Auntie', look: P('#E0AC69', '#FF8FB1', '#2E2A33', '#FF8FB1', { dupatta: '#FFF8EA', hair: 'long' }), says: 'The customer had velvet paws and went into the old storeroom behind the stalls.' }],
    qs: [['Whose picture is on the funny notes?', ['A cat', 'A goat', 'A kite'], 0], ['Where should you look next?', ['The old storeroom', 'The zoo', 'The airport'], 0]],
    end: 'To the storeroom! Let’s find that printer.' },
  fountains: { title: 'Who closed the fountain valve?', people: [
    { name: 'Gardener Rafiq', look: P('#A86B3C', '#3FAE5A', '#2E2A33', '#F4E3C3', { headwear: 'turban', hijabColor: '#FFF8EA' }), says: 'I opened every valve at sunrise, like always. Then I went to water the roses.' },
    { name: 'Gardener Nasreen', look: P('#C68642', '#FFD84D', '#2E2A33', '#3FAE5A', { dupatta: '#3FAE5A', hair: 'long' }), says: 'I saw a peacock pecking at the shiny valve wheel. It loves shiny things!' },
    { name: 'Gardener Iqbal', look: P('#8D5524', '#F4E3C3', '#2E2A33', '#F4E3C3', { beard: '#2E2A33' }), says: 'The valve was turned with something small and pointy… like a beak!' }],
    qs: [['Who closed the valve?', ['A peacock who loves shiny things', 'Gardener Rafiq', 'The rain'], 0], ['How can you stop it happening again?', ['Put a soft cover over the shiny wheel', 'Shout at the peacock', 'Close the garden'], 0]],
    end: 'Case solved! A cosy cover on the wheel, and the fountains sing again.' },
  truckart: { title: 'Which painter is telling the truth?', people: [
    { id: 'sana', says: 'I painted my peacock with white dots on the border and a six-petal flower. I always paint a little white heart.' },
    { name: 'Painter Pervez', look: P('#C68642', '#5BC0FF', '#2E2A33', '#2E2A33', { headwear: 'cap', hijabColor: '#FF8A3D' }), says: 'Copy? No! Er… I always paint FOUR petals and blue dots… and I never paint hearts. Also my sun is orange.' }],
    qs: [['Whose painting came first?', ['Sana’s (the copy changed five little things)', 'Pervez’s', 'Nobody painted it'], 0], ['What should Pervez do?', ['Say sorry and paint his own new design', 'Keep copying', 'Hide the rickshaw'], 0]],
    end: 'Pervez says sorry. Sana offers to teach him to make his OWN design!' },
  biryani: { title: 'Interview the four cooks', people: [
    { name: 'Cook Bashir', look: P('#8D5524', '#FFF8EA', '#2E2A33', '#FFF8EA', { headwear: 'topi' }), says: 'I use cloves and bay leaves. I would never need anyone’s recipe card!' },
    { name: 'Cook Ruby', look: P('#E0AC69', '#FF6B6B', '#2E2A33', '#FF6B6B', { dupatta: '#FFD84D', hair: 'long' }), says: 'My secret is rose water and cardamom… and, um, my grandson is learning to cook!' },
    { name: 'Cook Nadeem', look: P('#C68642', '#3FAE5A', '#2E2A33', '#3FAE5A', { beard: '#2E2A33' }), says: 'Saffron and mint for me. I was at the market all morning.' },
    { id: 'farah', says: 'I make kebabs, not biryani! But Ruby borrowed my pen this morning to copy something.' }],
    qs: [['Which cook smells of rose water?', ['Cook Ruby', 'Cook Bashir', 'Cook Nadeem'], 0], ['Why might she have the card?', ['To copy it for her grandson', 'To sell it to the gang', 'To use as a fan'], 0]],
    end: 'A clue! Let’s ask Chacha Akram what he smelled near the stall.' },
  press: { title: 'Banana News interview', people: [{ name: 'Penny Peel', look: P('#F1C27D', '#FFD84D', '#E8B04A', '#2E2A33', { hair: 'long', glasses: true }), says: 'Welcome to Banana News! Everyone in Lahore is talking about you. Ready for some questions?' }],
    qs: [['🎤 How does it feel to be famous?', ['It’s lovely, but helping people matters most 💛', 'I’m the funniest cat in Lahore! 😂', 'Fame is a mystery… like me 🕶️'], -1], ['🎤 What’s your favourite thing in Lahore?', ['The people, and their kindness 💛', 'Jalebi! All of it! 😂', 'The secret rooftop… shhh 🕶️'], -1], ['🎤 Any message for the kids watching?', ['Be kind and help your neighbours 💛', 'Eat your vegetables and dance! 😂', 'Look closely: there are secrets everywhere 🕶️'], -1]],
    end: 'And that’s the news! Lahore loves its new star!' },
  debate: { title: 'The friendly city quiz', people: [{ name: 'Mr Mango', look: P('#E0AC69', '#FF8A3D', '#2E2A33', '#FFD84D', { headwear: 'topi', beard: '#2E2A33' }), says: 'Hello! I’m Mr Mango, the other candidate. May the best friend of Lahore win! Let’s answer the city quiz.' }],
    qs: [['What keeps Lahore cool in summer?', ['Shady trees and water stations', 'Turning off the sun', 'More cars'], 0], ['Where should kites fly?', ['In the open park, with cotton string', 'Over busy roads', 'From rooftops'], 0], ['What would you do first as mayor?', ['Plant trees along the canal 🌳', 'A night food market 🏮', 'Listen to everyone 👂'], -1]],
    end: 'Mr Mango: “Great answers! Now the city votes!”' },
};

Object.assign(CASES, MAYOR_CASES);

export class InterviewScene extends MiniScene {
  constructor(g, d) {
    super(g, d); this.key = CASES[d?.case] ? d.case : 'bangle'; this.C = CASES[this.key];
    this.title = this.C.title; this.icon = this.key === 'press' ? '🎤' : this.key === 'debate' ? '🗳️' : '🗣️'; this.gameId = 'interview'; this.sceneName = 'interview'; this.song = 'lahoreIn';
    this.hint = 'Listen carefully, then answer.';
  }
  async start() { this.pops = new Pops(); this.i = 0; this.q = -1; this.miss = 0; this.style = {}; this.show(); }
  who(i) { const p = this.C.people[i]; const def = p.id ? PEOPLE_LHR.find(o => o.id === p.id) : null; return { name: def?.name || p.name, look: def?.look || p.look, says: p.says, voice: def?.voice }; }
  show() {
    const { w, h } = this.game.view;
    if (this.q < 0) {
      const W = this.who(this.i); Voice.say(W.says, W.voice || { pitch: 1, speed: 1, flavour: 'soft' });
      this.btns = [{ x: w - 220, y: h - 96, w: 190, h: 64, label: this.i + 1 < this.C.people.length ? 'Next ▶' : 'Questions ▶', fn: () => { if (this.i + 1 < this.C.people.length) this.i++; else this.q = 0; this.show(); } }];
      return;
    }
    const [, ch] = this.C.qs[this.q], bw = Math.min(380, w - 60), bh = 56;
    this.btns = ch.map((c, k) => ({ x: w / 2 - bw / 2 + (w > 900 ? (k - 1) * 0 : 0), y: h * 0.42 + k * (bh + 12), w: bw, h: bh, label: c, size: 17, fn: () => this.answer(k) }));
  }
  answer(k) {
    const [, ch, right] = this.C.qs[this.q], { w } = this.game.view;
    if (right >= 0 && k !== right) { this.miss++; Audio.sfx('oops'); this.pops.add('Hmm… think again!', w / 2, this.game.view.h * 0.36, '#FFB0B0', 24); if (this.little) this.btns[right].col = '#FFF2A8'; return; }
    if (right < 0) { const s = ['kind', 'funny', 'mysterious'][k] || 'kind'; this.style[s] = (this.style[s] || 0) + 1; }
    Audio.sfx('chime'); this.pops.add(right < 0 ? '✨' : '✓', w / 2, this.game.view.h * 0.36, '#BFF0B0', 30);
    if (this.q + 1 < this.C.qs.length) { this.q++; this.show(); return; }
    this.btns = [];
    const style = Object.entries(this.style).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (style) { const g = (Save.data.games ||= {}); (g.careers ||= {}).starStyle = style; Save.write(); }
    setTimeout(() => this.finish({ stars: this.miss === 0 ? 3 : this.miss <= 2 ? 2 : 1, title: this.key === 'press' ? '📺 You’re on TV!' : this.key === 'debate' ? '🗳️ Great debate!' : '🕵️ Good questions!', again: false,
      lines: [this.C.end, style ? `Your star style: ${{ kind: '💛 kind', funny: '😂 funny', mysterious: '🕶️ mysterious' }[style]}` : `${this.miss} wrong answers`] }), 700);
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, this.key === 'press' ? '#2B3A55' : '#F6E2C0'); g.addColorStop(1, this.key === 'press' ? '#5B3A7A' : '#E9C79A'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (this.key === 'press') { text(ctx, '🍌 BANANA NEWS', 120, 96, { size: 22, color: '#FFE06B' }); ctx.fillStyle = '#E25C5C'; ell(ctx, 220, 96, 6, 6); ctx.fill(); }
    if (this.q < 0) {
      const W = this.who(this.i), bx = Math.min(w * 0.36, 330);
      drawCharacter(ctx, W.look, { x: bx * 0.55, y: h * 0.86, scale: 1.25, t, anim: 'idle', facing: 1 });
      text(ctx, W.name, bx * 0.55, h * 0.9 + 12, { size: 20 });
      bubble(ctx, bx, h * 0.26, w - bx - 40, h * 0.34);
      wrapText(ctx, `“${W.says}”`, bx + (w - bx - 40) / 2, h * 0.26 + 34, w - bx - 90, { size: 20 });
      text(ctx, `${this.i + 1} / ${this.C.people.length}`, w - 60, 100, { size: 18 });
    } else {
      const [q] = this.C.qs[this.q];
      bubble(ctx, 40, 90, w - 80, h * 0.2);
      wrapText(ctx, q, w / 2, 90 + h * 0.06, w - 140, { size: 24 });
    }
    this.pops.draw(ctx, 1 / 60, text); this.drawBtns(ctx, text);
  }
}
