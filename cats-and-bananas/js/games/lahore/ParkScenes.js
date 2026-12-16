// 🎠 More Lahore fun: the fun park (Ferris wheel and bumper cars), a field-hockey penalty
// shoot-out (Pakistan's national game), and the flower market, where you thread a garland by
// following a colour pattern. All drawn in code, all gentle.
import { MiniScene, Pops } from './Mini.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { Input } from '../../core/Input.js';
import { Save } from '../../core/Save.js';
import { Economy } from '../../systems/EconomySystem.js';
import { toast } from '../../ui/Toast.js';
import { OUTLINE as OUT, ell, rr, text, cloud } from '../../core/Renderer.js';
import { learnPhrase } from '../../world/Talk.js';
import { lahoreSave } from '../../world/FoodUI.js';

const KID = { pitch: 1.35, speed: 1.15, flavour: 'bubbly' };
const keyDir = () => ({ x: (Input.dir.right ? 1 : 0) - (Input.dir.left ? 1 : 0), y: (Input.dir.down ? 1 : 0) - (Input.dir.up ? 1 : 0) });
const CAR_COLS = ['#E8504F', '#4F8FE8', '#3FAE5A', '#FFB02E', '#B57BFF'];

// ───────────────────────────── 🎡 FUN PARK ─────────────────────────────
export class FunParkScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Fun park'; this.icon = '🎡'; this.gameId = 'funpark'; this.sceneName = 'funpark'; this.song = 'lahore'; this.hint = 'Pick a ride!'; }
  async start() { this.pops = new Pops(); this.mode = null; this.menu(); }
  menu() {
    const { w, h } = this.game.view, bw = Math.min(260, (w - 80) / 3);
    this.btns = [
      { x: w / 2 - bw * 1.5 - 20, y: h * 0.62, w: bw, h: 70, label: '🎡 Ferris wheel', col: '#FFE08A', fn: () => this.go('wheel') },
      { x: w / 2 - bw / 2, y: h * 0.62, w: bw, h: 70, label: '🚗 Bumper cars', col: '#BFE3FF', fn: () => this.go('bumper') },
      { x: w / 2 + bw / 2 + 20, y: h * 0.62, w: bw, h: 70, label: '🍭 Candyfloss 🪙3', col: '#FFC6DD', fn: () => this.candy() },
    ];
  }
  candy() {
    if (!Economy.spend(3)) { Audio.sfx('oops'); toast('🪙 Candyfloss costs 3 coins.'); return; }
    Audio.sfx('nom'); const st = lahoreSave(); st.candyfloss = (st.candyfloss || 0) + 1; Save.write();
    this.hud.querySelector('.lh-coins').textContent = Save.data.coins;
    this.pops.add('Pink and fluffy! Meetha! 🍭', this.game.view.w / 2, 160, '#FF8FB1', 30); learnPhrase('ur', 'meetha', { quiet: true });
  }
  go(mode) {
    const { w, h } = this.game.view;
    this.mode = mode; this.btns = []; this.t0 = this.t;
    if (mode === 'wheel') { this.ang = Math.PI / 2; this.photo = false; this.tip('Up you go! Tap 📸 when you are right at the top.'); this.btns = [{ x: w - 170, y: h - 120, w: 140, h: 60, label: '📸 Photo', col: '#FFF8EA', fn: () => this.snap() }]; }
    if (mode === 'bumper') {
      this.left = this.little ? 40 : 35; this.bumps = 0; this.tip('Hold where you want to drive (or arrow keys). Bump the other cars: boing!');
      this.me = { x: w * 0.3, y: h * 0.6, vx: 0, vy: 0, c: CAR_COLS[0] };
      this.bots = [1, 2, 3, 4].map(i => ({ x: w * (0.3 + i * 0.12), y: h * (0.35 + (i % 2) * 0.25), vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160, c: CAR_COLS[i], cool: 0 }));
    }
  }
  snap() {
    if (this.photo || this.mode !== 'wheel') return;
    const top = Math.cos(this.ang - Math.PI * 1.5) > 0.95; this.photo = top ? 'great' : 'ok';
    Audio.sfx('click'); this.pops.add(top ? '📸 The whole city! Wah!' : '📸 Click!', this.game.view.w / 2, 140, '#FFE06B', 28);
    if (top) { learnPhrase('ur', 'wah', { quiet: true }); }
  }
  update(dt) {
    super.update(dt); if (this.done || !this.mode) return;
    const { w, h } = this.game.view;
    if (this.mode === 'wheel') {
      this.ang += dt * 0.45;
      if (this.ang > Math.PI / 2 + Math.PI * 4) {
        const st = lahoreSave(); st.wheel = (st.wheel || 0) + 1; if (this.photo === 'great') st.wheelPhoto = true; Save.write();
        this.finish({ stars: this.photo === 'great' ? 3 : this.photo ? 2 : 1, title: '🎡 What a view!', quest: 'funpark', lines: ['Two big turns over Lahore. You could see the Minar, the domes and a hundred kites!', this.photo === 'great' ? '📸 Your top-of-the-wheel photo is a new sticker!' : 'Tip: tap 📸 right at the very top.'] });
      }
    }
    if (this.mode === 'bumper') {
      this.left -= dt; this.say(`⏱️ ${Math.max(0, Math.ceil(this.left))}s · boings ${this.bumps}`);
      if (this.left <= 0) {
        const st = lahoreSave(); st.bumper = Math.max(st.bumper || 0, this.bumps); Save.write();
        return this.finish({ stars: this.bumps >= 12 ? 3 : this.bumps >= 5 ? 2 : 1, title: '🚗 Boing boing!', quest: 'funpark', lines: [`${this.bumps} friendly bumps. Everyone is laughing!`] });
      }
      const me = this.me, k = keyDir(); let ax = k.x, ay = k.y;
      if (!ax && !ay && this.down && this.ptr) { const dx = this.ptr.x - me.x, dy = this.ptr.y - me.y, d = Math.hypot(dx, dy); if (d > 20) { ax = dx / d; ay = dy / d; } }
      me.vx += ax * 520 * dt; me.vy += ay * 520 * dt;
      const A = { x: 60, y: 90, w: w - 120, h: h - 170 };
      for (const c of [me, ...this.bots]) {
        if (c !== me) { c.cool -= dt; if (Math.random() < dt * 0.8) { c.vx += (Math.random() - 0.5) * 200; c.vy += (Math.random() - 0.5) * 200; } }
        c.vx *= 1 - dt * 1.2; c.vy *= 1 - dt * 1.2; const sp = Math.hypot(c.vx, c.vy), max = c === me ? 300 : 200; if (sp > max) { c.vx *= max / sp; c.vy *= max / sp; }
        c.x += c.vx * dt; c.y += c.vy * dt;
        if (c.x < A.x + 30 || c.x > A.x + A.w - 30) { c.vx *= -0.8; c.x = Math.max(A.x + 30, Math.min(A.x + A.w - 30, c.x)); }
        if (c.y < A.y + 24 || c.y > A.y + A.h - 24) { c.vy *= -0.8; c.y = Math.max(A.y + 24, Math.min(A.y + A.h - 24, c.y)); }
      }
      for (const b of this.bots) {
        const dx = b.x - me.x, dy = b.y - me.y, d = Math.hypot(dx, dy);
        if (d < 56 && d > 0) {
          const nx = dx / d, ny = dy / d, push = 220; b.vx += nx * push; b.vy += ny * push; me.vx -= nx * push * 0.5; me.vy -= ny * push * 0.5;
          b.x = me.x + nx * 56; b.y = me.y + ny * 56;
          if (b.cool <= 0) { b.cool = 0.6; this.bumps++; Audio.sfx('boing'); this.pops.add('Boing!', b.x, b.y - 30, '#fff', 22); }
        }
      }
    }
  }
  car(ctx, c) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(c.vy, c.vx) * 0.15);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.fillStyle = '#2B2D42'; rr(ctx, -32, -24, 64, 48, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.c; rr(ctx, -26, -18, 52, 36, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C98E62'; ell(ctx, 0, -2, 9, 9); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#888'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, -60); ctx.stroke();
    ctx.restore();
  }
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    if (this.mode === 'bumper') {
      ctx.fillStyle = '#3A3550'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#5A5478'; ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 6; rr(ctx, 60, 90, w - 120, h - 170, 20); ctx.fill(); ctx.stroke();
      for (let x = 70; x < w - 70; x += 40) { ctx.fillStyle = ['#FF5E5E', '#FFD84D', '#5BC0FF'][(x / 40 | 0) % 3]; ctx.globalAlpha = 0.5 + Math.sin(t * 6 + x) * 0.5; ell(ctx, x, 82, 4, 4); ctx.fill(); } ctx.globalAlpha = 1;
      for (const c of [...this.bots, this.me].sort((a, b) => a.y - b.y)) this.car(ctx, c);
      this.pops.draw(ctx, 1 / 60, text); this.drawBtns(ctx, text); return;
    }
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#FFB98A'); sky.addColorStop(1, '#FFE8C4'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) cloud(ctx, ((i * 300 - t * 10) % (w + 300) + w + 300) % (w + 300) - 150, 50 + i * 30, 0.8);
    // the city far away (it rises into view as your cabin climbs)
    const lift = this.mode === 'wheel' ? Math.max(0, -Math.sin(this.ang)) * 120 : 0, hy = h * 0.78 + 60 - lift;
    ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    ctx.fillStyle = '#C9A0B8'; for (let x = 0; x < w; x += 70) { const bh = 30 + (x * 13 % 40); ctx.fillRect(x, hy - bh, 62, bh + 200); }
    ctx.fillStyle = '#F4EFE6'; ctx.beginPath(); ctx.moveTo(w * 0.2 - 8, hy); ctx.lineTo(w * 0.2 - 4, hy - 110); ctx.lineTo(w * 0.2 + 4, hy - 110); ctx.lineTo(w * 0.2 + 8, hy); ctx.fill(); ctx.stroke();
    for (const [dx, r] of [[-30, 14], [0, 22], [30, 14]]) { ctx.beginPath(); ctx.arc(w * 0.75 + dx, hy - 30, r, Math.PI, 0); ctx.fill(); ctx.stroke(); }
    if (lift > 80) { text(ctx, 'Minar-e-Pakistan', w * 0.2, hy - 130, { size: 14 }); text(ctx, 'Badshahi Mosque', w * 0.75, hy - 70, { size: 14 }); }
    ctx.fillStyle = '#7FCB5F'; ctx.fillRect(0, h * 0.86, w, h * 0.14);
    // the big wheel
    const cx = w / 2, cy = h * 0.5, R = Math.min(h * 0.36, w * 0.3), n = 10, a0 = this.mode === 'wheel' ? this.ang : t * 0.2;
    ctx.strokeStyle = '#8A5A9A'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx - R * 0.5, h * 0.86); ctx.lineTo(cx, cy); ctx.lineTo(cx + R * 0.5, h * 0.86); ctx.stroke();
    ctx.lineWidth = 4; ell(ctx, cx, cy, R, R); ctx.stroke();
    for (let i = 0; i < n; i++) {
      const a = a0 + i * Math.PI * 2 / n, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      ctx.strokeStyle = '#B07FBF'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = i === 0 && this.mode === 'wheel' ? '#FFD84D' : CAR_COLS[i % 5]; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; rr(ctx, x - 16, y, 32, 26, 8); ctx.fill(); ctx.stroke();
      if (i === 0 && this.mode === 'wheel') { ctx.fillStyle = '#C98E62'; ell(ctx, x, y + 10, 7, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = ['#FF5E5E', '#FFD84D', '#5BC0FF'][i % 3]; ctx.globalAlpha = 0.6 + Math.sin(t * 5 + i) * 0.4; ell(ctx, x, y, 4, 4); ctx.fill(); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = OUT; ell(ctx, cx, cy, 14, 14); ctx.fill(); ctx.stroke();
    if (!this.mode) text(ctx, '🎠 Welcome to the fun park!', w / 2, 110, { size: 30, color: '#fff' });
    this.pops.draw(ctx, 1 / 60, text); this.drawBtns(ctx, text);
  }
}

// ───────────────────────────── 🏑 HOCKEY ─────────────────────────────
// Five penalty strokes. Drag back from the ball and let go to shoot (like a slingshot), or
// tap a spot in the goal. The keeper slides from side to side: aim for the gap!
export class HockeyScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Hockey shoot-out'; this.icon = '🏑'; this.gameId = 'hockey'; this.sceneName = 'hockey'; this.song = 'lahore'; this.hint = 'Tap where you want to shoot in the goal. The keeper slides: aim for the gap!'; }
  async start() { this.pops = new Pops(); this.shots = 0; this.goals = 0; this.reset(); }
  reset() { const { w, h } = this.game.view; this.ball = { x: w / 2, y: h * 0.82, vx: 0, vy: 0, moving: false }; this.kx = w / 2; this.kdir = 1; this.say(`Shot ${this.shots + 1} of 5 · ⚽ ${this.goals}`); }
  get goal() { const { w, h } = this.game.view; return { x: w / 2 - 170, y: h * 0.18, w: 340, h: 100 }; }
  onDown(p) {
    if (this.done || this.ball.moving || this.ball.y < this.game.view.h * 0.7) return; const G = this.goal;   // wait for the ball to come back
    const tx = p ? Math.max(G.x + 10, Math.min(G.x + G.w - 10, p.x)) : this.kx + (this.kx > this.game.view.w / 2 ? -120 : 120), ty = G.y + G.h * 0.6;
    const dx = tx - this.ball.x, dy = ty - this.ball.y, d = Math.hypot(dx, dy); this.ball.vx = dx / d * 700; this.ball.vy = dy / d * 700; this.ball.moving = true; Audio.sfx('whoosh');
  }
  update(dt) {
    super.update(dt); if (this.done) return;
    const G = this.goal, sp = this.little ? 90 : this.pro ? 230 : 160;
    this.kx += this.kdir * sp * dt; if (this.kx < G.x + 40 || this.kx > G.x + G.w - 40) this.kdir *= -1;
    const b = this.ball; if (!b.moving) return;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y <= G.y + G.h * 0.6) {
      b.moving = false; this.shots++;
      const saved = Math.abs(b.x - this.kx) < (this.little ? 34 : 46);
      if (saved) { Audio.sfx('thunk'); this.pops.add('Saved! 🧤', b.x, b.y - 30, '#fff', 26); }
      else { this.goals++; Audio.sfx('fanfare'); Voice.say('Goal! Shabash!', KID); this.pops.add('GOAL! 🏑', b.x, b.y - 30, '#FFE06B', 34); }
      setTimeout(() => { if (this.done) return; if (this.shots >= 5) this.end(); else this.reset(); }, 1000);
    }
  }
  end() {
    const st = lahoreSave(); st.hockey = Math.max(st.hockey || 0, this.goals); Save.write();
    this.finish({ stars: this.goals >= 4 ? 3 : this.goals >= 2 ? 2 : 1, title: '🏑 Hockey star!', quest: 'hockey', lines: [`${this.goals} goals from 5 shots`, 'Field hockey is Pakistan’s national game. The green shirts have won lots of big cups!'] });
  }
  draw(ctx) {
    const { w, h } = this.game.view, G = this.goal, t = this.t;
    ctx.fillStyle = '#2F8F5B'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#2B8554' : '#329A61'; ctx.fillRect(0, i * h / 8, w, h / 8); }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(w / 2, G.y + G.h, 260, 0, Math.PI); ctx.stroke(); ell(ctx, w / 2, h * 0.62, 5, 5); ctx.fillStyle = '#fff'; ctx.fill();
    // crowd
    for (let i = 0; i < 40; i++) { ctx.fillStyle = ['#3FAE5A', '#fff', '#FFD84D'][i % 3]; ell(ctx, (i * 53) % w, 16 + (i % 3) * 10 + Math.abs(Math.sin(t * 4 + i)) * 3, 8, 8); ctx.fill(); }
    // goal
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(G.x, G.y, G.w, G.h); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    for (let x = G.x; x <= G.x + G.w; x += 20) { ctx.beginPath(); ctx.moveTo(x, G.y); ctx.lineTo(x, G.y + G.h); ctx.stroke(); }
    for (let y = G.y; y <= G.y + G.h; y += 20) { ctx.beginPath(); ctx.moveTo(G.x, y); ctx.lineTo(G.x + G.w, y); ctx.stroke(); }
    ctx.lineWidth = 6; ctx.strokeRect(G.x, G.y, G.w, G.h);
    // keeper (big padded friend)
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.fillStyle = '#FFB02E'; rr(ctx, this.kx - 40, G.y + G.h * 0.25, 80, 60, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C98E62'; ell(ctx, this.kx, G.y + G.h * 0.2, 16, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4F8FE8'; ctx.beginPath(); ctx.arc(this.kx, G.y + G.h * 0.18, 17, Math.PI, 0); ctx.fill(); ctx.stroke();
    // you, the stick and the ball
    const b = this.ball; ctx.fillStyle = '#fff'; ell(ctx, b.x, b.y, 10, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3FAE5A'; rr(ctx, w / 2 - 20, h * 0.86, 40, 50, 12); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#6B4A2A'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(w / 2 + 10, h * 0.88); ctx.lineTo(w / 2 + 6, h * 0.8); ctx.quadraticCurveTo(w / 2, h * 0.79, w / 2 - 8, h * 0.8); ctx.stroke();
    this.pops.draw(ctx, 1 / 60, text);
  }
}

// ───────────────────────────── 🌺 GARLANDS ─────────────────────────────
// Thread a flower garland for a wedding or a gift: follow the colour pattern shown on the card.
const FLOWERS = { m: ['#FF9F1C', 'marigold'], r: ['#E23B5A', 'rose'], j: ['#FFFFFF', 'jasmine'], y: ['#FFD84D', 'yellow marigold'] };
const PATTERNS = [['m', 'r'], ['m', 'm', 'j'], ['r', 'j', 'm', 'j']];
export class GarlandScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'The flower market'; this.icon = '🌺'; this.gameId = 'garland'; this.sceneName = 'garland'; this.song = 'lahoreIn'; this.hint = 'Follow the pattern on the card: tap the next flower to thread it!'; }
  async start() { this.pops = new Pops(); this.round = 0; this.oops = 0; this.newGarland(); }
  newGarland() {
    const { w, h } = this.game.view; this.pat = PATTERNS[this.round]; this.beads = []; this.need = this.little ? 8 : 12;
    const ids = [...new Set([...this.pat, ...(this.round > 0 ? ['y'] : [])])];
    const bw = 130, x0 = w / 2 - (ids.length * (bw + 16) - 16) / 2;
    this.btns = ids.map((id, i) => ({ x: x0 + i * (bw + 16), y: h - 130, w: bw, h: 70, label: FLOWERS[id][1], col: FLOWERS[id][0], size: 16, fn: () => this.add(id) }));
    this.say(`Garland ${this.round + 1} of 3`);
  }
  add(id) {
    if (this.done || this.beads.length >= this.need) return;
    const want = this.pat[this.beads.length % this.pat.length];
    if (id !== want) { this.oops++; Audio.sfx('oops'); this.pops.add('Look at the card! 👀', this.game.view.w / 2, 200, '#fff', 24); return; }
    this.beads.push(id); Audio.tone(520 + this.beads.length * 30, 0.1, { type: 'triangle', vol: 0.12 });
    if (this.beads.length >= this.need) {
      Audio.sfx('chime'); this.pops.add(['So pretty! 🌺', 'Bohat khoobsurat!', 'A garland for a wedding! 💛'][this.round], this.game.view.w / 2, 180, '#FFE06B', 30);
      this.round++;
      if (this.round >= 3) setTimeout(() => this.end(), 900); else setTimeout(() => this.newGarland(), 1100);
    }
  }
  end() {
    const st = lahoreSave(); st.garlands = (st.garlands || 0) + 3; Save.write(); learnPhrase('ur', 'khoobsurat', { quiet: true });
    this.finish({ stars: this.oops === 0 ? 3 : this.oops <= 3 ? 2 : 1, title: '🌺 Three garlands!', quest: 'garland', lines: ['Marigolds, roses and jasmine: the flower seller smiles. “Bohat khoobsurat!”', `You have made ${st.garlands} garlands.`] });
  }
  flower(ctx, x, y, id, r = 16) {
    const c = FLOWERS[id][0]; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.fillStyle = c; ell(ctx, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.5); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = id === 'j' ? '#FFE06B' : '#FFF4C4'; ell(ctx, x, y, r * 0.35, r * 0.35); ctx.fill();
  }
  draw(ctx) {
    const { w, h } = this.game.view;
    ctx.fillStyle = '#FFF1DC'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = ['#FFDDE4', '#FFE9C7'][i % 2]; ctx.fillRect(i * w / 12, 0, w / 12, 60); }
    // the pattern card
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, w / 2 - 170, 70, 340, 74, 14); ctx.fill(); ctx.stroke();
    text(ctx, 'Pattern:', w / 2 - 120, 107, { size: 18, color: '#3A2A1A', stroke: null });
    if (this.pat) this.pat.forEach((id, i) => this.flower(ctx, w / 2 - 50 + i * 44, 107, id, 16));
    // the string and the beads so far
    const y0 = h * 0.48, x0 = w / 2 - (this.need - 1) * 26;
    ctx.strokeStyle = '#7A5A3A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 - 30, y0); ctx.quadraticCurveTo(w / 2, y0 + 60, x0 + (this.need - 1) * 52 + 30, y0); ctx.stroke();
    for (let i = 0; i < (this.need || 0); i++) {
      const x = x0 + i * 52, y = y0 + Math.sin((i / Math.max(1, this.need - 1)) * Math.PI) * 30;
      if (this.beads?.[i]) this.flower(ctx, x, y, this.beads[i], 20);
      else { ctx.strokeStyle = 'rgba(122,90,58,.4)'; ctx.setLineDash([4, 4]); ell(ctx, x, y, 14, 14); ctx.stroke(); ctx.setLineDash([]); }
    }
    this.pops.draw(ctx, 1 / 60, text); this.drawBtns(ctx, text);
  }
}
