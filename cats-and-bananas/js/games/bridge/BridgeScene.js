// ✏️ Doodle Bridge: draw lines, press GO, and your hero walks along whatever you drew.
// Pencil lines are solid, 🩷 bouncy lines spring your hero up high. Reach the 🍌, grab the ⭐,
// and save ink for the third star. 24 levels across 4 worlds.
import { ALL_OPEN } from '../../core/Open.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, cloud, banana as drawBanana } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import * as B from './Bridge.js';
import { resultsOffers } from '../../ui/AdOffers.js';

const PENCIL = '#4A3B2A', PINK = '#FF5FA8';

export function bridgeSave() {
  const g = (Save.data.games.bridge ||= { stars: {}, lastLevel: 'm1', wins: 0 });
  g.stars ||= {}; g.wins ||= 0; g.lastLevel ||= 'm1';
  return g;
}
export const totalStars = (g = bridgeSave()) => Object.values(g.stars).reduce((a, b) => a + (b || 0), 0);
// a level is open once the one before it is finished (Little mode: everything is open)
export function isOpen(i, g = bridgeSave(), mode = AgeMode.id) {
  if (ALL_OPEN || mode === 'little' || i <= 0) return true;
  return (g.stars[B.LEVELS[i - 1].id] || 0) > 0;
}

export class BridgeScene {
  constructor(game, data = {}) {
    this.game = game; this.data = data; this.t = 0;
    this.lines = []; this.cur = null; this.pen = 'pencil'; this.phase = 'draw';
    this.run = null; this.fx = []; this.hint = false; this.fails = 0;
  }

  get g() { return bridgeSave(); }
  get mode() { return AgeMode.id; }
  get level() { return this.L; }
  get inkMax() { return B.inkFor(this.L, this.mode); }
  get inkLeft() { const v = this.inkMax - B.inkUsed(this.lines) - (this.cur ? B.strokeLen(this.cur.p) : 0); return v < 0.5 ? 0 : v; }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('bridge');
    const g = this.g; Save.write();
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = e => this.up(e);
    c.addEventListener('pointerdown', this.onDown); c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp); c.addEventListener('pointercancel', this.onUp);
    this.onKey = e => {
      if (e.key === 'Escape') { if (this.phase === 'run') this.stop(); else this.back(); }
      else if (e.key === 'Enter' || e.key === ' ') this.phase === 'run' ? this.stop() : this.go();
      else if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) || e.key === 'Backspace') this.undo();
    };
    addEventListener('keydown', this.onKey);
    const first = B.levelIndex(this.data.level || g.lastLevel);
    this.load(first >= 0 && isOpen(first) ? first : 0);
    this.buildHud();
    if (!g.wins) setTimeout(() => !this.exited && this.openMap(true), 50);
  }

  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp); c.removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove();
    UI.clear();
  }

  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 2 }); }

  load(i) {
    this.idx = i; this.L = B.LEVELS[i]; this.lines = []; this.cur = null; this.run = null;
    this.phase = 'draw'; this.hint = false; this.fails = 0; this.fx = []; this.pen = 'pencil';
    this.g.lastLevel = this.L.id; Save.write();
    this.refresh();
  }

  // ---------- where the level sits on screen ----------
  // the level fits between the top bar and the tool tray (its top 50 px of sky may sit under the bar)
  fit() {
    const W = this.game.view.w, H = this.game.view.h, k = this.game.view.scale || 1;
    let top = 0, bot = H;
    if (this.$) {
      const c = this.game.canvas.getBoundingClientRect();
      const tb = this.$.top.getBoundingClientRect(), tr = this.$.tray.getBoundingClientRect();
      if (tb.height) top = (tb.bottom - c.top) / k + 4;
      if (tr.height) bot = (tr.top - c.top) / k - 4;
    }
    const SKY = 50, s = Math.min(W / B.W, (bot - top) / (B.H - SKY), H / B.H);
    return { s, ox: (W - B.W * s) / 2, oy: Math.max(0, Math.min(bot - B.H * s, top - SKY * s)) };
  }
  toLevel(e) {
    const v = this.game.toVirtual(e.clientX, e.clientY), f = this.fit();
    return [(v.x - f.ox) / f.s, (v.y - f.oy) / f.s];
  }

  // ---------- drawing lines ----------
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  down(e) {
    if (this.blocked() || this.phase !== 'draw') return;
    if (this.inkLeft < 4) { Audio.sfx('oops'); this.flashInk(); toast('Out of ink! ↩️ Undo a line or press ▶ GO.'); return; }
    const p = this.toLevel(e);
    this.cur = { p: [p], bouncy: this.pen === 'bouncy' };
    try { this.game.canvas.setPointerCapture(e.pointerId); } catch { /* */ }
    Audio.sfx('tap');
  }
  move(e) {
    if (!this.cur) return;
    const p = this.toLevel(e), q = this.cur.p[this.cur.p.length - 1];
    let d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < 4) return;
    const left = this.inkLeft;
    if (left <= 0) return;
    if (d > left) { const k = left / d; p[0] = q[0] + (p[0] - q[0]) * k; p[1] = q[1] + (p[1] - q[1]) * k; d = left; }
    this.cur.p.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
    if (this.inkLeft <= 0) this.flashInk();
    this.refreshInk();
  }
  up() {
    if (!this.cur) return;
    const l = { p: B.tidyLine(this.cur.p), bouncy: this.cur.bouncy };
    this.cur = null;
    if (l.p.length >= 2 && B.strokeLen(l.p) >= 10) { this.lines.push(l); Audio.sfx(l.bouncy ? 'boing' : 'click'); }
    this.refresh();
  }
  undo() { if (this.phase !== 'draw' || !this.lines.length) return; this.lines.pop(); Audio.sfx('boop'); this.refresh(); }
  clear() { if (this.phase !== 'draw' || !this.lines.length) return; this.lines = []; Audio.sfx('crunch'); this.refresh(); }
  flashInk() { this.$?.ink.classList.remove('flash'); void this.$?.ink.offsetWidth; this.$?.ink.classList.add('flash'); }

  // ---------- playing ----------
  go() {
    if (this.phase !== 'draw' || this.blocked()) return;
    this.run = B.makeRun(this.L, this.lines, this.mode);
    this.phase = 'run'; this.lastBounce = 0;
    Audio.sfx('whoosh'); Platform.haptic('light');
    this.refresh();
  }
  stop() {
    if (this.phase !== 'run') return;
    this.phase = 'draw'; this.run = null; Audio.sfx('boop'); this.refresh();
  }
  fail(r) {
    this.phase = 'oops'; this.fails++;
    Audio.sfx('oops'); Platform.haptic('warning');
    this.burst(r.x, r.y, ['#FFD84D', '#fff', '#FF8FB1'], 14);
    const msg = { spikes: 'Ouch, spikes! 🌵 Try going over them.', fell: 'Whoops, you fell! ✏️ Draw something to walk on.', stuck: 'Hmm, you got stuck. Try a different line!' }[r.why] || 'Try again!';
    toast(msg);
    if (this.fails >= (this.mode === 'little' ? 1 : 3) && !this.hint) setTimeout(() => !this.exited && toast('💡 Need help? Tap the light bulb for a hint!'), 1400);
    setTimeout(() => { if (!this.exited && this.phase === 'oops') { this.phase = 'draw'; this.run = null; this.refresh(); } }, 1100);
  }
  win(r) {
    this.phase = 'won';
    const ink = Math.round(B.inkUsed(this.lines)), stars = B.starsFor(r, ink, this.L);
    const g = this.g, before = g.stars[this.L.id] || 0, first = !before;
    g.stars[this.L.id] = Math.max(before, stars); g.wins++;
    const coins = (first ? 10 : 0) + Math.max(0, stars - before) * 5;
    if (coins) Economy.add(coins);
    Save.write();
    if (AgeMode.id === 'pro') Platform.gameCenter.submitScore('cab.bridge.stars', totalStars(g));
    Audio.sfx('fanfare'); Platform.haptic('success');
    for (let i = 0; i < 5; i++) setTimeout(() => !this.exited && this.burst(this.L.goal[0], this.L.goal[1], ['#FFD84D', '#FF8FB1', '#8EC9FF', '#9BE36B'], 12), i * 160);
    setTimeout(() => !this.exited && this.winPanel(stars, before, coins, ink, r), 700);
  }

  winPanel(stars, before, coins, ink, r) {
    const next = this.idx + 1 < B.LEVELS.length ? this.idx + 1 : -1;
    const worldDone = next < 0 || B.LEVELS[next].world !== this.L.world;
    const tips = [];
    if (!r.star) tips.push('⭐ Grab the star for another star!');
    if (ink > this.L.par) tips.push(`✏️ Use ${this.L.par} ink or less for another star (you used ${ink}).`);
    const node = el(`<div class="screen overlay"><div class="panel bd-panel bd-win">
      <h2>${stars === 3 ? '🏆 Perfect!' : '🍌 You made it!'}</h2>
      <div class="bd-stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="--d:${i * 0.18}s">⭐</span>`).join('')}</div>
      <p class="center muted">🍌 Banana ${r.star ? '· ⭐ Star' : ''} ${ink <= this.L.par ? '· ✏️ Ink saver' : ''}</p>
      ${tips.length ? `<p class="center muted small">${tips.join('<br>')}</p>` : ''}
      ${coins ? `<p class="center"><b>+🪙 ${coins}</b></p>` : ''}
      ${worldDone && next >= 0 ? `<p class="center"><b>🎉 New world: ${esc(B.WORLDS[B.LEVELS[next].world].icon + ' ' + B.WORLDS[B.LEVELS[next].world].name)}!</b></p>` : ''}
      ${next < 0 ? '<p class="center"><b>🎉 You finished every level! Can you get all ⭐ 72?</b></p>' : ''}
      <div class="row center">
        <button class="btn" data-a="again">🔁 Again</button>
        <button class="btn" data-a="map">🗺️ Levels</button>
        ${next >= 0 ? '<button class="btn big" data-a="next">Next ▶</button>' : ''}
      </div></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      UI.close(node); Audio.sfx('click');
      if (a === 'again') { this.phase = 'draw'; this.run = null; this.refresh(); }
      else if (a === 'next') this.load(next);
      else if (a === 'map') { this.phase = 'draw'; this.run = null; this.refresh(); this.openMap(); }
    });
    resultsOffers(node, { coins });
    UI.overlay(node);
  }

  // ---------- the level map ----------
  openMap(welcome = false) {
    Audio.sfx('open');
    const g = this.g;
    const node = el(`<div class="screen overlay"><div class="panel has-close bd-map"><button class="close-x" aria-label="Close">✕</button>
      <h2>✏️ Doodle Bridge</h2>
      ${welcome ? '<p class="center">Draw lines for your hero to walk on, then press <b>▶ GO</b>. Get to the 🍌!</p>' : ''}
      <p class="center muted">⭐ ${totalStars(g)} / ${B.LEVELS.length * 3}</p>
      ${B.WORLDS.map((w, wi) => `<div class="bd-world"><h3>${w.icon} ${esc(w.name)}</h3><div class="bd-levels">
        ${B.LEVELS.map((l, i) => [l, i]).filter(([l]) => l.world === wi).map(([l, i]) => {
          const open = isOpen(i, g), s = g.stars[l.id] || 0;
          return `<button class="bd-lv ${open ? '' : 'locked'} ${l.id === this.L.id ? 'cur' : ''}" data-i="${i}" ${open ? '' : 'disabled'} style="--wc:${w.sky[0]}">
            <b>${open ? i + 1 : '🔒'}</b><small>${open ? '⭐'.repeat(s) + '<i>☆</i>'.repeat(3 - s) : ''}</small></button>`;
        }).join('')}</div></div>`).join('')}
      </div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('close-x')) { UI.close(node); return; }
      if (b.dataset.i != null && !b.disabled) { UI.close(node); Audio.sfx('click'); this.load(+b.dataset.i); }
    });
    UI.overlay(node);
  }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    this.hudNode = el(`<div class="gd-hud bd-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">⬅</button>
        <button class="gd-b" data-a="map" aria-label="Levels">🗺️ <b class="bd-name"></b></button>
        <span class="grow"></span>
        <span class="gd-pill bd-ink"><span class="bd-bar"><i></i><u></u></span> <b></b></span>
        <span class="gd-pill bd-best"></span>
      </div>
      <div class="gd-hint bd-tip"></div>
      <div class="gd-tray bd-tray">
        <button class="gd-tool" data-a="pencil" aria-label="Pencil">✏️<small>Pencil</small></button>
        <button class="gd-tool" data-a="bouncy" aria-label="Bouncy line">🩷<small>Bouncy</small></button>
        <button class="gd-tool" data-a="undo" aria-label="Undo">↩️<small>Undo</small></button>
        <button class="gd-tool" data-a="clear" aria-label="Clear all">🗑️<small>Clear</small></button>
        <button class="gd-tool" data-a="hint" aria-label="Hint">💡<small>Hint</small></button>
        <button class="gd-tool bd-go" data-a="go" aria-label="Go">▶<small>GO</small></button>
      </div>
    </div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'back') return this.back();
      if (a === 'map') return this.openMap();
      if (a === 'pencil' || a === 'bouncy') { this.pen = a; Audio.sfx('click'); return this.refresh(); }
      if (a === 'undo') return this.undo();
      if (a === 'clear') return this.clear();
      if (a === 'hint') { this.hint = !this.hint; Audio.sfx(this.hint ? 'twinkle' : 'boop'); return this.refresh(); }
      if (a === 'go') return this.phase === 'run' ? this.stop() : this.go();
    });
    const q = s => this.hudNode.querySelector(s);
    this.$ = { top: q('.gd-top'), name: q('.bd-name'), ink: q('.bd-ink'), bar: q('.bd-bar i'), par: q('.bd-bar u'), inkN: q('.bd-ink b'), best: q('.bd-best'), tip: q('.bd-tip'), tray: q('.bd-tray') };
    this.refresh();
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }

  refreshInk() {
    if (!this.$) return;
    const max = this.inkMax, left = this.inkLeft;
    this.$.bar.style.width = `${(left / max) * 100}%`;
    this.$.par.style.left = `${Math.max(0, (1 - this.L.par / max)) * 100}%`;
    this.$.inkN.textContent = Math.round(left);
    this.$.ink.classList.toggle('low', left < max * 0.15);
  }
  refresh() {
    if (!this.$) return;
    const L = this.L, s = this.g.stars[L.id] || 0, run = this.phase === 'run';
    this.$.name.textContent = `${this.idx + 1}. ${L.name}`;
    this.$.best.textContent = '⭐'.repeat(s) + '☆'.repeat(3 - s);
    this.refreshInk();
    const t = this.$.tray;
    t.querySelector('[data-a=pencil]').classList.toggle('on', this.pen === 'pencil');
    const bb = t.querySelector('[data-a=bouncy]');
    bb.hidden = !L.bouncy; bb.classList.toggle('on', this.pen === 'bouncy');
    t.querySelector('[data-a=hint]').classList.toggle('on', this.hint);
    for (const a of ['pencil', 'bouncy', 'undo', 'clear', 'hint']) t.querySelector(`[data-a=${a}]`).disabled = run;
    const go = t.querySelector('[data-a=go]');
    go.innerHTML = run ? '⏹<small>Stop</small>' : '▶<small>GO</small>';
    go.classList.toggle('stop', run);
    this.$.tip.textContent = run ? '' : (this.lines.length ? (L.bouncy && this.pen === 'bouncy' ? '🩷 Bouncy lines spring you up high!' : 'Ready? Press ▶ GO!') : '💡 ' + L.hint);
    this.$.tip.hidden = run;
  }

  burst(x, y, cols, n) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 180; this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, t: 0.8, c: cols[i % cols.length] }); } }

  update(dt) {
    this.t += dt;
    for (const f of this.fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 500 * dt; }
    this.fx = this.fx.filter(f => f.t > 0);
    const r = this.run;
    if (this.phase === 'run' && r) {
      const hadStar = r.star, b = r.bounced;
      B.stepRun(r, dt);
      if (r.star && !hadStar) { Audio.sfx('twinkle'); Platform.haptic('light'); this.burst(this.L.star[0], this.L.star[1], ['#FFE06B', '#fff'], 10); }
      if (r.bounced > b) { Audio.sfx('boing'); Platform.haptic('light'); }
      if (r.state === 'win') this.win(r);
      else if (r.state === 'fail') this.fail(r);
    }
  }

  // ---------- drawing ----------
  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h, t = this.t, L = this.L, w = B.WORLDS[L.world];
    // sky fills the whole screen
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, w.sky[0]); gr.addColorStop(1, w.sky[1]);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const f = this.fit();
    ctx.save(); ctx.translate(f.ox, f.oy); ctx.scale(f.s, f.s);
    this.backdrop(ctx, w, t);
    // paper grid where you can draw
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1;
    for (let x = 40; x < B.W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, B.H); ctx.stroke(); }
    for (let y = 40; y < B.H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(B.W, y); ctx.stroke(); }
    // ground, spikes
    for (const b of L.blocks) this.block(ctx, b, w);
    for (const s of L.spikes || []) this.spikes(ctx, s);
    // the start flag
    const [sx, sy] = L.start;
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - 26, sy + B.R); ctx.lineTo(sx - 26, sy - 34); ctx.stroke();
    ctx.fillStyle = '#7FD17A'; ctx.beginPath(); ctx.moveTo(sx - 26, sy - 34); ctx.lineTo(sx - 4, sy - 27); ctx.lineTo(sx - 26, sy - 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    // hint ghost
    if (this.hint && this.phase !== 'run') {
      ctx.save(); ctx.setLineDash([10, 10]); ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.globalAlpha = 0.45 + Math.sin(t * 4) * 0.15;
      for (const l of B.solutionLines(L)) { ctx.strokeStyle = l.bouncy ? PINK : '#fff'; this.path(ctx, l.p); ctx.stroke(); }
      ctx.restore();
    }
    // star + banana
    const r = this.run;
    if (L.star && !(r && r.star)) { const k = Math.sin(t * 3) * 3; star(ctx, L.star[0], L.star[1] + k, 14, '#FFE06B'); }
    const [gx, gy] = L.goal;
    ctx.fillStyle = 'rgba(255,240,150,.35)'; ell(ctx, gx, gy, 30 + Math.sin(t * 3) * 3, 30 + Math.sin(t * 3) * 3); ctx.fill();
    drawBanana(ctx, gx, gy + Math.sin(t * 2.5) * 3, 1.6, -0.3);
    // your lines
    for (const l of this.lines) this.line(ctx, l, t);
    if (this.cur) this.line(ctx, this.cur, t);
    // hero
    const s = Save.data;
    let hx = sx, hy = sy, facing = 1, anim = 'idle', alpha = 1;
    if (r) { hx = r.x; hy = r.y; facing = r.dir; anim = r.ground ? 'walk' : 'jump'; if (this.phase === 'oops') alpha = 0.3; if (this.phase === 'won') anim = 'jump'; }
    if (s.hero) { try { drawCharacter(ctx, s.hero, { x: hx, y: hy + B.R, scale: 0.5, t, anim, facing, cos: s.cosmetics.equipped, alpha }); } catch { /* */ } }
    else { ctx.fillStyle = '#FFD84D'; ell(ctx, hx, hy, B.R, B.R); ctx.fill(); }
    // sparkles
    for (const p of this.fx) { ctx.globalAlpha = Math.max(0, p.t / 0.8); ctx.fillStyle = p.c; ell(ctx, p.x, p.y, 5, 5); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  path(ctx, p) { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); }
  line(ctx, l, t) {
    if (l.p.length < 2) { ctx.fillStyle = l.bouncy ? PINK : PENCIL; ell(ctx, l.p[0][0], l.p[0][1], B.INK_R, B.INK_R); ctx.fill(); return; }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (l.bouncy) {
      ctx.strokeStyle = OUT; ctx.lineWidth = B.INK_R * 2 + 4; this.path(ctx, l.p); ctx.stroke();
      ctx.strokeStyle = PINK; ctx.lineWidth = B.INK_R * 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 20; ctx.stroke(); ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = PENCIL; ctx.lineWidth = B.INK_R * 2; this.path(ctx, l.p); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  block(ctx, [x, y, w, h], world) {
    if (y + h >= B.H) h += 400;   // ground at the bottom carries on down past the tray
    ctx.fillStyle = world.soil; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    rr(ctx, x, y, w, h + 6, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = world.ground; rr(ctx, x, y, w, Math.min(14, h), [8, 8, 4, 4]); ctx.fill(); ctx.stroke();
    if (world.id === 'cube') { ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2; for (let yy = y + 30; yy < y + h; yy += 30) { ctx.beginPath(); ctx.moveTo(x + 4, yy); ctx.lineTo(x + w - 4, yy); ctx.stroke(); } }
    if (world.id === 'lahore' && h > 60) { ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let wx = x + 22; wx < x + w - 20; wx += 44) { rr(ctx, wx, y + 34, 18, 24, [9, 9, 2, 2]); ctx.fill(); } }
    if (world.id === 'moon') { ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let cx = x + 30; cx < x + w - 10; cx += 70) { ell(ctx, cx, y + 40 + (cx % 3) * 12, 12, 7); ctx.fill(); } }
  }
  spikes(ctx, [x, y, w]) {
    ctx.fillStyle = '#C9D3E0'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let sx = x; sx < x + w - 1; sx += 20) { ctx.lineTo(sx + 10, y - 18); ctx.lineTo(Math.min(x + w, sx + 20), y); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  backdrop(ctx, w, t) {
    if (w.id === 'moon') {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 40; i++) { ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 2 + i); ell(ctx, (i * 211) % B.W, (i * 97) % 300, 1.8, 1.8); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.fillStyle = '#6FB8FF'; ell(ctx, 820, 90, 34, 34); ctx.fill(); ctx.fillStyle = '#7FD17A'; ell(ctx, 810, 82, 14, 10); ctx.fill();
      return;
    }
    for (let i = 0; i < 3; i++) cloud(ctx, ((i * 360 + t * 10) % (B.W + 300)) - 150, 50 + (i % 2) * 40, 0.8);
    if (w.id === 'lahore') {
      ctx.fillStyle = 'rgba(200,120,80,.25)';
      ell(ctx, 480, 300, 70, 60); ctx.fill(); ctx.fillRect(410, 300, 140, 120);
      ctx.fillRect(330, 200, 18, 220); ctx.fillRect(612, 200, 18, 220); ell(ctx, 339, 196, 14, 14); ctx.fill(); ell(ctx, 621, 196, 14, 14); ctx.fill();
    } else if (w.id === 'cube') {
      ctx.fillStyle = 'rgba(80,160,90,.25)'; for (let i = 0; i < 8; i++) ctx.fillRect(i * 130, 300 - (i % 3) * 40, 90, 300);
    } else {
      ctx.fillStyle = 'rgba(120,200,90,.35)'; ell(ctx, 200, 420, 320, 120); ctx.fill(); ell(ctx, 760, 430, 360, 130); ctx.fill();
    }
  }
}
