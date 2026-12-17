// 🏏 Banana Cricket (the drawing and the controls; the rules are in Cricket.js).
// Batting: the ball comes down the pitch; tap when it reaches you, and swipe to aim
// (swipe up for a six!). A shadow and a ring show where it will bounce.
// Bowling: pick fast, spin or slow, then tap twice: once for the line, once for the length.
// When they hit it up in the air, tap quickly to catch it: Howzat!
import { MiniScene, Pops } from './Mini.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { Voice } from '../../core/Voice.js';
import { OUTLINE as OUT, ell, rr, text, star } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Quests } from '../../world/QuestLayer.js';
import { lahoreSave } from '../../world/FoodUI.js';
import { learnPhrase } from '../../world/Talk.js';
import * as C from './Cricket.js';

const TEAM_COL = ['#3FAE5A', '#FF9F1C', '#E25C5C', '#5B7BD6'];
const CALLER = { pitch: 0.9, speed: 1.15, flavour: 'deep' };
const player = c => ({ type: 'person', colors: { main: c, second: '#2E2A33', third: '#FFFFFF' }, look: { skin: '#C68642', hair: 'short', headwear: 'cap', hijabColor: c, size: 'teen', glasses: false } });

export class CricketScene extends MiniScene {
  constructor(g, d) { super(g, d); this.title = 'Banana Cricket'; this.icon = '🏏'; this.gameId = 'cricket'; this.sceneName = 'cricket'; this.song = 'lahore'; this.hint = ''; }
  async start() {
    this.pops = new Pops(); this.mode = this.little ? 'little' : this.pro ? 'pro' : 'explorer';
    this.st = lahoreSave().cricket; this.st.best ||= {}; this.st.won ||= [];
    this.hud.querySelector('.map-top').insertAdjacentHTML('beforeend', '<span class="pill ck-score"></span>');
    this.hud.insertAdjacentHTML('beforeend', `<div class="ck-types hidden">${Object.entries(C.TYPES).map(([id, T]) => `<button class="btn" data-a="type" data-t="${id}">${T.icon} ${T.name}</button>`).join('')}</div>`);
    const lv = this.data.level;
    const n = lv >= 0 && lv < 10 ? lv + 1 : null;
    if (n) this.begin(n);   // a career mission (or a chosen level) plays its match straight away
    else this.picker();
  }
  picker() {
    this.phase = 'pick';
    const node = el(`<div class="screen overlay"><div class="panel has-close ck-pick"><button class="close-x" aria-label="Close">✕</button>
      <h2>🏏 Banana Cricket</h2><p class="muted">You play for the <b>Walled City Wonders</b>! Every level is open: play any one you like.</p>
      <div class="ck-quick"><b>⚡ Quick play</b>
        <button class="btn green" data-q="match">🪙 Match (you choose bat or bowl)</button>
        <button class="btn" data-q="bat">🏏 Just bat</button><button class="btn" data-q="bowl">🎯 Just bowl</button></div>
      <h3>🏆 Road to the Lahore Cup</h3>
      <div class="ck-levels">${C.LEVELS.map(L => { const b = this.st.best[L.n] || 0; return `<button class="ck-lv ${L.ground}" data-n="${L.n}"><span>${C.GROUNDS[L.ground].icon}</span><b>${L.n}. ${esc(L.title)}</b><small>${'⭐'.repeat(b) + '☆'.repeat(3 - b)}</small></button>`; }).join('')}</div></div></div>`);
    node.addEventListener('click', e => {
      if (e.target.closest('.close-x')) { UI.close(node); return this.back(); }
      const q = e.target.closest('[data-q]')?.dataset.q;
      if (q) { UI.close(node); Audio.sfx('chime'); const grounds = Object.keys(C.GROUNDS); return this.begin(0, C.quickLevel(q, grounds[Math.floor(Math.random() * grounds.length)], this.mode)); }
      const n = +e.target.closest('[data-n]')?.dataset.n; if (!n) return;
      UI.close(node); this.begin(n);
    });
    UI.overlay(node);
  }
  begin(n, quick = null) {
    this.n = n; this.L = quick || C.levelFor(n, this.mode); this.G = C.GROUNDS[this.L.ground];
    this.them = C.TEAMS[this.L.vs]; this.themLook = player(TEAM_COL[this.L.vs]);
    this.phases = [this.L.bat && 'bat', this.L.bowl && 'bowl'].filter(Boolean);
    this.bat = null; this.bowled = null; this.done = false; this.b = null;
    this.title = n ? `Level ${n}: ${this.L.title}` : this.L.title;
    const goal = { score: `Score ${this.L.goal.runs} runs`, fours: `Hit ${this.L.goal.n} four${this.L.goal.n > 1 ? 's' : ''}`, sixes: `Hit ${this.L.goal.n} sixes`, defend: `Stop them scoring ${this.L.goal.runs}`, match: 'Score more runs than them!' }[this.L.goal.type];
    const go = () => this.intro(`${this.G.icon} ${this.G.name}`, `Walled City Wonders vs ${this.them}`, `🎯 ${goal}${this.L.note ? ` · ${this.L.note}` : ''}`, () => this.nextPhase());
    if (this.phases.length < 2) return go();
    // 🪙 the toss: you call it, and you choose to bat or bowl first
    this.phase = 'toss';
    const node = el(`<div class="screen overlay"><div class="panel center ck-intro"><h2>🪙 The toss!</h2><p>The captain of the ${esc(this.them)} flips a coin… <b>you won the toss!</b></p><p>What do you want to do first?</p>
      <div class="row" style="justify-content:center;gap:10px"><button class="btn big green" data-f="bat">🏏 Bat first</button><button class="btn big" data-f="bowl">🎯 Bowl first</button></div></div></div>`);
    node.addEventListener('click', e => {
      const f = e.target.closest('[data-f]')?.dataset.f; if (!f) return;
      UI.close(node); Audio.sfx('coin'); this.phases = f === 'bat' ? ['bat', 'bowl'] : ['bowl', 'bat'];
      toast(f === 'bat' ? '🏏 You bat first. Set a big score!' : '🎯 You bowl first. Keep their score low!', 'good'); go();
    });
    UI.overlay(node);
  }
  intro(a, b, c, then) {
    this.phase = 'intro';
    const node = el(`<div class="screen overlay"><div class="panel center ck-intro"><h2>${esc(a)}</h2><p><b>${esc(b)}</b></p><p>${esc(c)}</p><button class="btn big green" data-go>▶ Play!</button></div></div>`);
    node.querySelector('[data-go]').onclick = () => { UI.close(node); then(); };
    UI.overlay(node);
  }
  nextPhase() {
    const ph = this.phases.shift();
    if (!ph) return this.end();
    const target = C.targetFor(this.L, ph, this.bat, this.bowled), second = !!(this.bat || this.bowled);
    if (ph === 'bat') {
      this.inn = this.bat = C.innings({ ...this.L.bat, target }); this.phase = 'bat';
      if (second) { this.phase = 'wait'; return this.intro('🏏 Now you bat!', `You need ${target} to win`, 'Tap when the ball reaches you. Swipe to aim, swipe UP for a six!', () => { this.phase = 'bat'; this.newBall(); }); }
      this.tip(this.little ? 'Tap when the ball reaches you!' : 'Tap when the ball reaches you. Swipe to aim, swipe UP for a six!');
    } else {
      this.inn = this.bowled = C.innings({ ...this.L.bowl, target }); this.phase = 'bowl'; this.lastType = null;
      if (second) { this.phase = 'wait'; return this.intro('🎯 Now you bowl!', `${this.them} need ${target} to win`, 'Pick a ball, then tap for the line and tap for the length. Hit the glowing zone!', () => { this.phase = 'bowl'; this.newBall(); }); }
      this.tip('Pick a ball type, then tap twice: line, then length!');
    }
    this.newBall();
  }
  newBall() {
    this.hud.querySelector('.ck-types').classList.add('hidden');
    if (C.over(this.inn) || (this.phase === 'bat' && C.batGoalMet(this.L, this.inn))) return this.nextPhase();
    this.score();
    if (this.phase === 'bat') this.b = { stage: 'runup', t: 0, ball: C.makeBall(this.L.bowler), swing: null };
    else { this.b = { stage: 'type', t: 0 }; this.hud.querySelector('.ck-types').classList.remove('hidden'); if (this.little) this.tip('Pick a ball: 💨 fast, 🌀 spin or 🐢 slow'); }
  }
  score() {
    const i = this.inn, s = this.hud.querySelector('.ck-score'); if (!s || !i) return;
    const need = i.target != null ? ` · need ${Math.max(0, i.target - i.runs)} off ${i.maxBalls - i.balls}` : '';
    s.textContent = `${this.phase === 'bat' ? '🏏 You' : `🎯 ${this.them}`} ${i.runs}/${i.wkts} (${C.oversText(i)})${need}`;
    this.say(i.log.slice(-6).join(' ') || '–');
  }
  onButton(a, b) {
    if (a !== 'type' || this.b?.stage !== 'type') return;
    this.b = { stage: 'line', t: 0, type: b.dataset.t, line: 0, len: 0 };
    this.hud.querySelector('.ck-types').classList.add('hidden');
    Audio.sfx('boop'); this.tip('Tap to set the LINE (aim at the stumps)');
  }

  // batting: touch down = the swing (timing), lift = the aim (from your swipe)
  onDown() {
    const b = this.b; if (!b || this.done) return;
    if (this.phase === 'bat' && b.stage === 'flight' && b.swing == null) { b.swing = b.t - b.ball.time; Audio.sfx('whoosh'); }
    else if (this.phase === 'bowl') {
      if (b.stage === 'line') { b.lineV = b.line; b.stage = 'length'; b.t = 0; Audio.sfx('tap'); this.tip('Tap to set the LENGTH (the glowing zone is best)'); }
      else if (b.stage === 'length') { b.lenV = b.len; this.release(); }
      else if (b.stage === 'catch' && !b.tapped) { b.tapped = b.t < b.window; }
    }
  }
  onUp(p, path) {
    const b = this.b;
    if (this.phase !== 'bat' || !b || b.stage !== 'flight' || b.swing == null || b.res) return;
    let aim = 0, loft = false;
    if (path && path.length > 1) { const dx = path[path.length - 1].x - path[0].x, dy = path[path.length - 1].y - path[0].y; aim = Math.abs(dx) > 40 ? Math.sign(dx) : 0; loft = dy < -40; }
    this.resolveBat(aim, loft);
  }
  resolveBat(aim, loft) {
    const b = this.b, safe = this.mode === 'little' && this.inn.balls < 6;
    b.res = C.shot({ err: b.swing, aim, loft, ball: b.ball, mode: this.mode, safe });
    b.aim = aim; b.loft = loft; b.stage = 'after'; b.t = 0;
    this.react(b.res, true);
  }
  release() {
    const b = this.b, acc = C.accuracy(b.lineV, b.lenV);
    b.res = C.bowl({ acc, type: b.type, last: this.lastType, batter: this.L.batter });
    this.lastType = b.type; b.acc = acc; b.stage = 'flight'; b.t = 0;
    Audio.sfx('whoosh'); this.tip(acc > 0.8 ? 'Great ball!' : acc > 0.5 ? 'Good ball.' : 'Hmm, a loose one…');
  }
  react(r, batting) {
    this.pops.add(r.word, this.game.view.w / 2, this.game.view.h * 0.32, r.out ? '#FFB3B3' : r.runs >= 4 ? '#FFE06B' : '#fff', r.runs >= 4 || r.out ? 44 : 30);
    if (r.runs === 6) { Audio.sfx('fanfare'); this.crowd(1); Voice.say('Chakka!', CALLER); if (batting) learnPhrase('ur', 'chakka'); }
    else if (r.runs === 4) { Audio.sfx('chime'); this.crowd(0.7); Voice.say('Chauka!', CALLER); }
    else if (r.out) { Audio.sfx(batting ? 'oops' : 'fanfare'); Voice.say(batting ? 'Out!' : 'Howzat! Out!', CALLER); if (!batting) { this.crowd(0.8); learnPhrase('ur', 'shabash'); } }
    else if (r.runs) Audio.sfx('pop');
    else if (r.kind === 'dot' && !batting) Voice.say('Shabash!', CALLER);
    // 💪 a friendly word after every ball, so you always know how you are doing
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const good = batting ? r.runs >= 4 || (r.runs > 0 && Math.random() < 0.5) : r.out || r.kind === 'dot';
    this.tip(batting
      ? (r.out ? pick(['Unlucky! Watch the white ring: swing when the ball reaches the green circle.', 'Out! Shake it off, the next one is yours! 💪', 'So close! Tap a tiny bit earlier.']) : r.runs >= 4 ? pick(['WOW! What a shot! 🔥', 'Shabash! You are a natural! 🌟', 'The crowd LOVES you! 📣']) : r.runs ? pick(['Nice and steady! 👍', 'Good running! Keep going!']) : pick(['Watch it all the way onto the bat 👀', 'Try swiping UP for a big six!']))
      : (good ? pick(['Brilliant bowling! 🎯', 'Shabash! They can’t touch you!', 'Great line and length! 🔥']) : pick(['Aim for the glowing green zone 💚', 'Try a 🌀 spin ball to trick them!', 'Keep going, you’ve got this! 💪'])));
    if (good) this.streak = (this.streak || 0) + 1; else this.streak = 0;
    if (this.streak === 3) { this.pops.add('🔥 ON FIRE! 🔥', this.game.view.w / 2, this.game.view.h * 0.2, '#FFB36B', 36); this.crowd(0.6); }
  }
  crowd(v) { Audio.noise(1.4, { vol: 0.25 * v, freq: 900, q: 0.6, filter: 'bandpass' }); for (let i = 0; i < 6; i++) Audio.tone(95, 0.18, { vol: 0.3 * v, slide: 0.6, delay: i * 0.16 }); }

  update(dt) {
    super.update(dt);
    const b = this.b; if (!b || this.done || (this.phase !== 'bat' && this.phase !== 'bowl')) return;
    b.t += dt;
    if (this.phase === 'bat') {
      if (b.stage === 'runup' && b.t > 0.9) { b.stage = 'flight'; b.t = 0; }
      else if (b.stage === 'flight') {
        if (b.swing != null && !b.res && b.t - b.ball.time - b.swing > 0.25) this.resolveBat(0, false);    // a tap with no swipe
        else if (b.swing == null && b.t > b.ball.time + C.WINDOWS[this.mode][2] + 0.05) { b.swing = null; this.resolveBat(0, false); }
      } else if (b.stage === 'after' && b.t > 1.5) { C.addBall(this.inn, b.res); this.newBall(); }
    } else {
      const slow = this.little ? 0.6 : this.pro ? 1.4 : 1;
      if (b.stage === 'line') b.line = Math.sin(b.t * 2.6 * slow);
      if (b.stage === 'length') b.len = 0.25 + (Math.sin(b.t * 2.2 * slow - Math.PI / 2) + 1) / 2 * 0.7;
      if (b.stage === 'flight' && b.t > 0.8) {
        if (b.res.catch) { b.stage = 'catch'; b.t = 0; b.window = this.little ? 9 : this.pro ? 0.7 : 0.95; b.tapped = false; this.pops.add('TAP TO CATCH! 🧤', this.game.view.w / 2, this.game.view.h * 0.45, '#FFE06B', 34); Audio.sfx('boing'); }
        else { b.stage = 'after'; b.t = 0; this.react(b.res, false); }
      }
      if (b.stage === 'catch' && (b.tapped || b.t > b.window)) {
        const got = C.caught(b.tapped, this.mode);
        b.res = got ? { runs: 0, out: true, kind: 'caught', word: 'CAUGHT! HOWZAT!' } : { runs: 1, out: false, kind: 'drop', word: 'Dropped! One run.' };
        b.stage = 'after'; b.t = 0; this.react(b.res, false);
      }
      if (b.stage === 'after' && b.t > 1.5) { C.addBall(this.inn, b.res); this.newBall(); }
    }
  }

  end() {
    this.phase = 'end';
    const r = C.result(this.L, this.bat, this.bowled);
    const st = this.st;
    if (r.won && this.n) { st.best[this.n] = Math.max(st.best[this.n] || 0, r.stars); if (!st.won.includes(this.n)) st.won.push(this.n); }
    Save.write();
    Quests.event({ type: 'game', id: 'cricket' });
    if (r.won && st.won.length >= 3) Quests.event({ type: 'game', id: 'cricket3' });
    if (r.won && this.n === 10 && !this.L.quick) { Quests.event({ type: 'game', id: 'cricket10' }); setTimeout(() => toast('🗞️ Banana News: “LOCAL STAR WINS LAHORE CUP!” 🏆', 'gold'), 1200); }
    const lines = [];
    if (this.bat) lines.push(`🏏 You scored ${this.bat.runs}/${this.bat.wkts} (${this.bat.fours} fours, ${this.bat.sixes} sixes)`);
    if (this.bowled) lines.push(`🎯 ${this.them} scored ${this.bowled.runs}/${this.bowled.wkts}`);
    lines.push(r.won ? (this.n === 10 ? '🏆 The Lahore Cup is yours! It goes on your hotel trophy shelf.' : this.n && this.n < 10 ? `Next up: level ${this.n + 1}!` : '') : r.tie ? 'A tie! So close. Try again!' : 'Not this time. Shabash for trying: play again!');
    this.finish({ stars: r.won ? r.stars : 0, coins: r.won ? 10 + r.stars * 5 + (this.n === 10 ? 50 : 0) : 3, title: r.won ? (this.n === 10 ? '🏆 CHAMPIONS!' : '🏏 You won!') : r.tie ? '🤝 A tie!' : '🏏 Good game!', lines,
      extra: '<p><button class="btn small ghost" data-lv>📋 All levels</button></p>' });
    const panel = document.querySelector('.lh-done [data-lv]');
    if (panel) panel.onclick = () => { UI.close(panel.closest('.overlay')); this.done = false; this.picker(); };
  }

  // ---------- drawing ----------
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, G = this.G || C.GROUNDS.lane;
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.4); sky.addColorStop(0, G.sky[0]); sky.addColorStop(1, G.sky[1]); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    this.scenery(ctx, w, h, t, G);
    ctx.fillStyle = G.grass; ctx.fillRect(0, h * 0.27, w, h); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    if (G === C.GROUNDS.club || G === C.GROUNDS.stadium) { ctx.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 8; i++) ctx.fillRect(0, h * 0.27 + i * 40, w, 20); }
    // the pitch
    const P = this.pitch();
    ctx.fillStyle = G.pitch; ctx.beginPath(); ctx.moveTo(P.cx - P.fw, P.fy); ctx.lineTo(P.cx + P.fw, P.fy); ctx.lineTo(P.cx + P.nw, P.ny); ctx.lineTo(P.cx - P.nw, P.ny); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; for (const v of [0.06, 0.94]) { const a = this.proj(-1.5, v), b2 = this.proj(1.5, v); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b2.x, b2.y); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    const b = this.b, bowling = this.phase === 'bowl';
    // the good-length glow when bowling
    if (bowling && b && (b.stage === 'length' || b.stage === 'line')) {
      const v0 = 1 - C.GOOD_LENGTH[1], v1 = 1 - C.GOOD_LENGTH[0], q = [this.proj(-1, v0), this.proj(1, v0), this.proj(1, v1), this.proj(-1, v1)];
      ctx.fillStyle = `rgba(127,255,170,${0.3 + Math.sin(t * 5) * 0.12})`; ctx.beginPath(); q.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill();
    }
    // far end: the bowler (when you bat) or the batter (when you bowl)
    this.stumps(ctx, 0, bowling && b?.res?.out && b.res.kind === 'bowled' && b.stage === 'after' ? b.t : 0);
    const far = this.proj(bowling ? -0.6 : 0.2, bowling ? 0.03 : -0.02 - (b?.stage === 'runup' ? (0.9 - b.t) * 0.15 : 0));
    drawCharacter(ctx, this.themLook || player('#FF9F1C'), { x: far.x, y: far.y, scale: 0.42, t, anim: b?.stage === 'runup' ? 'walk' : 'idle', facing: bowling ? 1 : -1 });
    if (bowling) this.bat2(ctx, far.x + 12, far.y - 20, 0.45, b?.stage === 'after' && b.res?.runs ? Math.min(1, b.t * 4) : 0);
    // the ball
    if (b) this.ball(ctx, b, t, bowling);
    // near end: you
    this.stumps(ctx, 1, !bowling && b?.res?.kind === 'bowled' && b.stage === 'after' ? b.t : 0);
    const me = this.proj(bowling ? 0.75 : -0.62, 0.97), hs = Math.min(0.9, h / 600);
    drawCharacter(ctx, Save.data.hero, { x: me.x, y: me.y, scale: hs, t, anim: bowling && b?.stage === 'flight' ? 'walk' : 'idle', facing: 1, cos: Save.data.cosmetics.equipped });
    if (!bowling) this.bat2(ctx, me.x + 30 * hs, me.y - 38 * hs, hs, b?.swing != null ? Math.min(1, (b.t - b.ball.time - b.swing + 0.05) * 6) : 0);
    // bowling markers
    if (bowling && b && (b.stage === 'line' || b.stage === 'length')) {
      const lx = b.stage === 'line' ? b.line : b.lineV, len = b.stage === 'length' ? b.len : null;
      const pt = this.proj(lx, 0.06); ctx.fillStyle = 'rgba(255,224,107,.9)'; ell(ctx, pt.x, pt.y, 14, 6); ctx.fill(); ctx.stroke();
      text(ctx, b.stage === 'line' ? '⬆ LINE' : '', pt.x, pt.y - 26, { size: 16 });
      if (len != null) { const lp = this.proj(lx, 1 - len); ctx.fillStyle = 'rgba(255,107,107,.9)'; ell(ctx, lp.x, lp.y, 18 * lp.s, 8 * lp.s); ctx.fill(); ctx.stroke(); text(ctx, 'LENGTH', lp.x, lp.y - 20, { size: 15 }); }
    }
    if (bowling && b?.stage === 'type') text(ctx, 'Pick a ball!', w / 2, h * 0.5, { size: 30 });
    this.pops.draw(ctx, 1 / 60, text);
  }
  pitch() { const { w, h } = this.game.view; return { cx: w / 2, fy: h * 0.31, ny: h * 0.9, fw: 34, nw: 120 }; }
  // u: across the pitch (-1..1 = edges), v: 0 far end .. 1 near end, z: height
  proj(u, v, z = 0) { const P = this.pitch(), s = 0.35 + 0.65 * v; return { x: P.cx + u * (P.fw + (P.nw - P.fw) * v), y: P.fy + (P.ny - P.fy) * v - z * s, s }; }
  stumps(ctx, v, hit) {
    const p = this.proj(0, v === 0 ? 0.05 : 0.95), s = p.s * 1.2;
    for (let i = -1; i <= 1; i++) {
      ctx.save(); ctx.translate(p.x + i * 7 * s, p.y); if (hit) { ctx.rotate(i * hit * 2.5); ctx.translate(i * hit * 40, -hit * 60); }
      ctx.fillStyle = '#F4E3C3'; ctx.fillRect(-2.5 * s, -46 * s, 5 * s, 46 * s); ctx.strokeRect(-2.5 * s, -46 * s, 5 * s, 46 * s); ctx.restore();
    }
    if (!hit) { ctx.fillStyle = '#C98B4F'; ctx.fillRect(p.x - 10 * s, p.y - 48 * s, 20 * s, 3 * s); }
  }
  bat2(ctx, x, y, s, swing) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(0.9 - swing * 2.2);
    ctx.fillStyle = '#E9C98E'; rr(ctx, -6, 0, 12, 60, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2E2A33'; ctx.fillRect(-3, -24, 6, 24); ctx.strokeRect(-3, -24, 6, 24);
    ctx.fillStyle = '#E25C5C'; ctx.fillRect(-6, 30, 12, 5); ctx.restore();
  }
  ball(ctx, b, t, bowling) {
    let u, v, z, show = true;
    if (!bowling) {
      const B = b.ball;
      if (b.stage === 'runup') { show = false; }
      else if (b.stage === 'flight') {
        v = Math.min(1.1, b.t / B.time); const L = B.length;
        z = v < L ? 70 * (1 - (v / L) ** 2) * (1 - v) + 4 : 36 * Math.sin(Math.min(1, (v - L) / (1 - L)) * Math.PI / 2);
        u = B.line * 0.5 + B.swing * v * 0.4 + (v > L ? B.spin * (v - L) * 1.5 : 0);
        // the landing ring and shadow (they help you time it)
        if (this.mode !== 'pro') { const lp = this.proj(B.line * 0.5 + B.swing * L * 0.4, L); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ell(ctx, lp.x, lp.y, 16 * lp.s, 6 * lp.s); ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; }
        const hit = this.proj(0, 0.98); ctx.strokeStyle = Math.abs(b.t - B.time) < C.WINDOWS[this.mode][0] * 1.5 ? 'rgba(127,255,170,.95)' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ell(ctx, hit.x, hit.y - 26, 46, 18); ctx.stroke(); ctx.strokeStyle = OUT;
      } else if (b.stage === 'after') {
        const r = b.res, k = Math.min(1, b.t / 1.1);
        if (r.runs > 0 || r.catch) { u = (b.aim || (r.runs % 2 ? 0.6 : -0.4)) * (1 + k * 6); v = 1 - k * 1.25; z = (r.runs === 6 || r.catch ? 260 : 30) * Math.sin(k * Math.PI * (r.runs === 6 ? 0.6 : 1)); }
        else show = false;
      }
    } else {
      if (b.stage === 'flight') {
        const k = Math.min(1, b.t / 0.8), L = 1 - b.lenV; v = 1 - k; u = b.lineV * (0.4 + 0.6 * k);
        z = v > L ? 60 * ((v - L) / (1 - L)) + 4 : 30 * Math.sin(Math.min(1, (L - v) / L) * Math.PI / 2);
      } else if (b.stage === 'catch') { const k = Math.min(1, b.t / Math.min(1.2, b.window)); u = 1.6; v = 0.35 + k * 0.3; z = 240 * Math.sin((0.25 + k * 0.75) * Math.PI);
        const p = this.proj(1.6, 0.65); ctx.strokeStyle = '#FFE06B'; ctx.lineWidth = 4; ell(ctx, p.x, p.y, 40 * (1.2 - k), 16 * (1.2 - k)); ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
        drawCharacter(ctx, player('#3FAE5A'), { x: p.x, y: p.y, scale: 0.6, t, anim: 'idle', facing: -1 }); }
      else if (b.stage === 'after' && b.res.runs > 0) { const k = Math.min(1, b.t / 1.1); u = -0.3 - k * 5; v = 0.05 - k * 0.2; z = (b.res.runs === 6 ? 200 : 30) * Math.sin(k * Math.PI * 0.7); }
      else show = false;
    }
    if (!show || v == null) return;
    const g = this.proj(u, v), p = this.proj(u, v, z);
    ctx.fillStyle = 'rgba(40,20,0,.28)'; ell(ctx, g.x, g.y, 7 * g.s, 3 * g.s); ctx.fill();
    ctx.fillStyle = '#FFE06B'; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(3, 8 * p.s), 0, Math.PI * 2); ctx.fill(); ctx.stroke();   // a yellow tape ball
  }
  scenery(ctx, w, h, t, G) {
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    const hz = h * 0.27;
    if (G === C.GROUNDS.lane) {
      // old brick houses on both sides, Auntie's window, washing lines, pigeons
      for (const side of [-1, 1]) {
        const x0 = side < 0 ? 0 : w * 0.72; ctx.fillStyle = '#C47A50'; ctx.fillRect(x0, 0, w * 0.28, h); ctx.strokeRect(x0, -4, w * 0.28, h + 8);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { ctx.fillStyle = r === 1 && c === 0 && side > 0 ? '#9ED8FF' : '#6B4426'; rr(ctx, x0 + 30 + c * 120, 40 + r * 120, 70, 80, [30, 30, 4, 4]); ctx.fill(); ctx.stroke(); }
      }
      text(ctx, 'Auntie’s window! 🙅', w * 0.72 + 65, 150, { size: 13 });
      ctx.strokeStyle = 'rgba(60,40,20,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(w * 0.28, 70); ctx.quadraticCurveTo(w / 2, 100, w * 0.72, 70); ctx.stroke();
      ['#E25C5C', '#5BC0FF', '#FFD84D'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(w * 0.38 + i * 70, 84 + i * 3, 30, 36); });
      for (let i = 0; i < 4; i++) { ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('🐦', w * 0.45 + i * 30, 88 + Math.sin(t * 2 + i)); }
      ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    } else {
      // crowd along the boundary
      const n = G.crowd;
      for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n, y = hz - 8 + Math.sin(t * 6 + i) * (this.cheer ? 3 : 1); ctx.fillStyle = ['#E25C5C', '#3FAE5A', '#FFD84D', '#5BC0FF', '#FF8FB1'][i % 5]; ell(ctx, x, y, w / n * 0.4, 10); ctx.fill(); ctx.fillStyle = '#C68642'; ell(ctx, x, y - 12, 6, 6); ctx.fill(); }
      if (G === C.GROUNDS.park) {   // the Minar and kites
        const mx = w * 0.82; ctx.fillStyle = '#F4F1EA'; ctx.beginPath(); ctx.moveTo(mx - 12, hz - 20); ctx.lineTo(mx - 6, hz - 190); ctx.lineTo(mx + 6, hz - 190); ctx.lineTo(mx + 12, hz - 20); ctx.closePath(); ctx.fill(); ctx.stroke();
        for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(w * (0.15 + i * 0.2), 50 + Math.sin(t + i) * 10); ctx.fillStyle = ['#E25C5C', '#FFD84D', '#3FAE5A', '#B79CFF'][i]; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(9, 0); ctx.lineTo(0, 12); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
      }
      if (G === C.GROUNDS.club) { ctx.fillStyle = '#FFF8EA'; ctx.fillRect(w * 0.06, hz - 90, 200, 70); ctx.strokeRect(w * 0.06, hz - 90, 200, 70); ctx.fillStyle = '#3FAE5A'; ctx.beginPath(); ctx.moveTo(w * 0.06 - 10, hz - 90); ctx.lineTo(w * 0.06 + 100, hz - 130); ctx.lineTo(w * 0.06 + 210, hz - 90); ctx.closePath(); ctx.fill(); ctx.stroke(); text(ctx, 'PAVILION', w * 0.06 + 100, hz - 55, { size: 14 }); }
      if (G === C.GROUNDS.stadium) {   // floodlights and stars
        for (let i = 0; i < 30; i++) star(ctx, (i * 97) % w, (i * 53) % (hz - 60), 2, '#FFF6C8', null, 4);
        for (const x of [w * 0.1, w * 0.9]) { ctx.fillStyle = '#6B6F78'; ctx.fillRect(x - 4, hz - 160, 8, 150); ctx.fillStyle = '#FFF6C8'; rr(ctx, x - 30, hz - 190, 60, 34, 4); ctx.fill(); ctx.stroke(); const g = ctx.createRadialGradient(x, hz - 170, 0, x, hz - 170, 160); g.addColorStop(0, 'rgba(255,250,200,.5)'); g.addColorStop(1, 'rgba(255,250,200,0)'); ctx.fillStyle = g; ctx.fillRect(x - 160, hz - 330, 320, 320); }
        text(ctx, '🏆 LAHORE CUP FINAL 🏆', w / 2, 40, { size: 22, color: '#FFE06B' });
      }
    }
  }
}
