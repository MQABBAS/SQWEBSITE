// 💇 Salon & Dress-up: a client brings a wish card. Wash and rinse their hair, pick the style and
// colour, choose their top and one extra, then reveal the new look in the mirror. Clients who
// wear a hijab choose a new scarf colour instead. Free Style mode hangs your looks on the wall.
import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, heart } from '../../core/Renderer.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import { drawCharacter } from '../../entities/Character.js';
import * as N from './Salon.js';

const TITLE = { wash: '🧴 Shampoo', rinse: '🚿 Rinse', style: '💇 Hairstyle', colour: '🎨 Hair colour', scarf: '🧕 Scarf colour', top: '👕 Top', extra: '✨ Something extra', reveal: '🪞 Mirror' };
const colOf = (list, id) => list.find(x => x.id === id)?.c || '#fff';

export class SalonScene extends Scene {
  get s() { const d = Save.data.games.salon ||= N.newState(); if (this.fixed !== d) { N.fix(d); this.fixed = d; } return d; }
  get little() { return AgeMode.is('little'); }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('salon');
    this.fx = [];
    const c = this.game.canvas;
    this.onDown = e => this.down(e); this.onMove = e => this.move(e); this.onUp = () => { this.dragging = false; };
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove);
    addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp);
    this.onKey = e => { if (e.key === 'Escape' && !e.repeat) { const ov = document.querySelector('#screens .overlay:not(.closing)'); if (ov) ov.querySelector('[data-x]')?.click(); else this.back(); } };
    addEventListener('keydown', this.onKey);
    this.free = false;
    this.nextClient();
    setTimeout(() => { if (!this.exited && !this.s.served) toast('💇 Welcome to your salon! Make the look on the wish card.', 'good'); }, 500);
  }
  exit() {
    this.exited = true;
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove);
    removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove(); Save.write(); UI.clear();
  }
  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 4 }); }
  blocked() { return !!document.querySelector('#screens .overlay:not(.closing)'); }
  pt(e) { return this.game.toVirtual(e.clientX, e.clientY); }

  // ---------- layout ----------
  get floor() { return this.game.view.h * 0.86; }
  get PS() { return Math.min(2.8, this.game.view.h / 190); }
  get spot() { const w = this.game.view.w; return { x: w * 0.42, y: this.floor }; }
  get head() { const p = this.spot, S = this.PS; return { x: p.x + 9 * S, y: p.y - 82 * S, r: 22 * S }; }

  // ---------- flow ----------
  nextClient() {
    this.c = this.free ? N.freeClient(Math.floor(Math.random() * 9999)) : N.makeClient(this.s);
    Save.write();
    this.look = { ...this.c.before, extra: 'none' };
    this.steps = this.free ? N.stepsFor(this.c).filter(s => s !== 'wash' && s !== 'rinse') : N.stepsFor(this.c);
    this.i = 0; this.prog = 0; this.react = null; this.flash = 0; this.walkIn = 1;
    Audio.sfx('chime');
    this.buildHud();
  }
  get stage() { return this.steps[this.i]; }
  nextStep() { this.i = Math.min(this.steps.length - 1, this.i + 1); this.prog = 0; Audio.sfx('click'); this.buildHud(); }
  set(key, id) {
    this.look[key] = id;
    Audio.sfx(key === 'style' ? 'chop' : key === 'extra' ? 'magic' : 'colour');
    const H = this.head;
    for (let i = 0; i < 8; i++) this.fx.push({ kind: key === 'style' ? 'snip' : 'spark', x: H.x + (Math.random() - 0.5) * H.r * 2, y: H.y + (Math.random() - 0.5) * H.r * 2, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 60, life: 0.8 });
    this.buildHud();
  }
  reveal() {
    if (this.react) return;
    this.flash = 1; Audio.sfx('fanfare');
    if (this.free) { this.react = { free: true, t: 0 }; this.buildHud(); return; }
    const r = N.serve(this.s, this.c, this.look);
    Economy.add(r.coins); Save.write();
    this.react = { t: 0, r };
    this.fx.push({ kind: 'txt', txt: `${'⭐'.repeat(r.stars)}  +${r.coins} 🪙`, x: this.game.view.w * 0.14, y: this.game.view.h * 0.3 + 120, vy: -14, life: 2, color: '#FFD84D' });
    if (r.stars < 3 && !this.little) setTimeout(() => toast(`${this.c.name}: "I love it! It's a bit different from my card, though."`, 'good'), 700);
    if (r.unlocked.length) setTimeout(() => toast(`🎉 New in the salon: ${r.unlocked.join(', ')}!`, 'good'), 1300);
    this.buildHud();
  }
  hang() { const n = N.hang(this.s, this.c, this.look); Save.write(); Audio.sfx('coin'); toast(`📸 Your look is on the salon wall (${n} of ${N.WALL})`, 'good'); this.nextClient(); }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    const st = this.stage, w = this.c.wish, L = this.little && !this.free, s = this.s;
    const b = (attr, icon, name, good, on, extra = '') => `<button class="gd-b bk-b ${L && good && !on ? 'bk-glow' : ''} ${on ? 'on' : ''} ${extra}" ${attr} aria-label="${esc(name)}">${icon}<span>${esc(name)}</span></button>`;
    const sw = (list, key, wishId) => list.map(x => b(`data-set="${key}:${x.id}"`, `<i class="bk-sw" style="background:${x.c}"></i>`, x.name, x.id === wishId, this.look[key] === x.id)).join('');
    const next = b('data-a="next"', '➡️', 'Next', false, false, 'bk-ok');
    let bar = '';
    if (st === 'wash' || st === 'rinse') bar = `<span class="gd-pill sl-tool">${TITLE[st]}: rub the hair!</span>`;
    if (st === 'style') bar = N.stylesOpen(s).map(x => b(`data-set="style:${x.id}"`, x.icon, x.name, x.id === w.style, this.look.style === x.id)).join('') + next;
    if (st === 'colour') bar = sw(N.hairOpen(s), 'hair', w.hair) + next;
    if (st === 'scarf') bar = sw(N.TOPS, 'scarf', w.scarf) + next;
    if (st === 'top') bar = sw(N.TOPS, 'top', w.top) + next;
    if (st === 'extra') bar = N.extrasOpen(s).filter(x => !(this.c.hijab && x.hat)).map(x => b(`data-set="extra:${x.id}"`, x.icon, x.name, x.id === w.extra, this.look.extra === x.id)).join('') + next;
    if (st === 'reveal') bar = !this.react ? b('data-a="reveal"', '🪞', 'Ta-da!', true, false, 'bk-big bk-ok')
      : this.free ? b('data-a="hang"', '📸', 'Hang on the wall', true, false, 'bk-big') + b('data-a="client"', '🔄', 'New model', false, false)
      : b('data-a="client"', '👋', 'Next client', true, false, 'bk-big');
    this.hudNode = el(`<div class="gd-hud bk-hud sl-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">⬅</button>
        <span class="gd-pill gd-coins">🪙 <b>${Save.data.coins.toLocaleString('en-GB')}</b></span>
        <span class="gd-pill">💇 ${s.served} · ⭐ ${s.stars}</span>
        <span class="grow"></span>
        <button class="gd-b ${this.free ? 'on' : ''}" data-a="free">${this.free ? '💼 <span>Clients</span>' : '🎨 <span>Free style</span>'}</button>
      </div>
      <div class="vt-bar bk-bar">${bar}</div>
      <div class="gd-hint vt-hint bk-hint">${esc(this.hint())}</div>
    </div>`);
    this.hudNode.addEventListener('click', e => {
      const btn = e.target.closest('button'); if (!btn) return;
      if (btn.dataset.set) { const [k, v] = btn.dataset.set.split(':'); return this.set(k, v); }
      ({ back: () => this.back(), next: () => this.nextStep(), reveal: () => this.reveal(), hang: () => this.hang(),
        client: () => { Audio.sfx('click'); this.nextClient(); },
        free: () => { Audio.sfx('click'); this.free = !this.free; this.nextClient(); } })[btn.dataset.a]?.();
    });
    document.getElementById('screens').appendChild(this.hudNode);
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }
  hint() {
    const st = this.stage, n = this.c.name;
    if (this.free) return st === 'reveal' ? (this.react ? 'Hang the photo on the wall, or try a new model' : 'Show the new look in the mirror!') : `🎨 Free style: ${TITLE[st]}. Choose anything you like!`;
    return { wash: `🧴 Rub ${n}'s hair to make bubbles`, rinse: '🚿 Rub again to rinse the bubbles away', style: 'Pick the hairstyle on the wish card', colour: 'Pick the hair colour on the wish card', scarf: `Pick the scarf colour ${n} wished for`,
      top: 'Pick the top colour on the wish card', extra: 'Add the extra from the wish card', reveal: this.react ? '' : '🪞 Ready? Show the mirror!' }[st];
  }

  // ---------- pointer ----------
  down(e) { if (this.blocked()) return; Audio.unlock(); this.last = this.pt(e); this.dragging = true; }
  move(e) {
    if (!this.dragging || (this.stage !== 'wash' && this.stage !== 'rinse')) return;
    const p = this.pt(e), H = this.head, d = Math.hypot(p.x - this.last.x, p.y - this.last.y); this.last = p;
    if (Math.hypot(p.x - H.x, p.y - H.y) > H.r * 2) return;
    this.prog = Math.min(1, this.prog + d / (this.little ? 320 : 520));
    if (Math.random() < 0.35) this.fx.push(this.stage === 'wash'
      ? { kind: 'bubble', x: p.x, y: p.y, vx: (Math.random() - 0.5) * 40, vy: -30, life: 0.9 }
      : { kind: 'drop', x: p.x + (Math.random() - 0.5) * 30, y: p.y, vy: 200, life: 0.6 });
    if (Math.random() < 0.07) Audio.sfx(this.stage === 'wash' ? 'slime' : 'drip');
    if (this.prog >= 1) { Audio.sfx('chime'); this.nextStep(); }
  }

  // ---------- loop ----------
  update(dt) {
    super.update(dt);
    this.walkIn = Math.max(0, this.walkIn - dt * 1.8);
    this.flash = Math.max(0, this.flash - dt * 1.5);
    if (this.react) this.react.t += dt;
    for (const f of this.fx) { f.life -= dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; if (f.kind === 'snip') f.vy += 300 * dt; }
    this.fx = this.fx.filter(f => f.life > 0);
  }

  draw(ctx) {
    const { w, h } = this.game.view, fl = this.floor, S = this.PS, P = this.spot;
    ctx.fillStyle = '#EFE4FF'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#E3D3FF'; for (let x = 0; x < w; x += 64) ctx.fillRect(x, 0, 32, fl);
    ctx.fillStyle = '#F7EBDD'; ctx.fillRect(0, fl, w, h - fl);
    for (let x = 0, i = 0; x < w; x += 46, i++) { ctx.fillStyle = i % 2 ? '#fff' : '#E9DDF7'; ctx.fillRect(x, fl, 46, h - fl); }
    text(ctx, '💇 Banana Salon', w * 0.5, 34, { size: 22, color: '#7B4FCF', stroke: '#fff' });
    // the photo wall
    const wall = this.s.wall;
    for (let i = 0; i < N.WALL; i++) {
      const fx = w * 0.62 + i * Math.min(64, w * 0.055), fy = 58;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#B9773A'; ctx.lineWidth = 3; rr(ctx, fx, fy, 52, 58, 6); ctx.fill(); ctx.stroke();
      const ph = wall[i];
      if (ph) { ctx.save(); ctx.beginPath(); ctx.rect(fx + 3, fy + 3, 46, 52); ctx.clip(); const H = N.heroOf(ph.c, ph.look); drawCharacter(ctx, H.hero, { x: fx + 22, y: fy + 108, scale: 0.85, t: 0, cos: H.cos, shadow: false }); ctx.restore(); }
      else text(ctx, '?', fx + 26, fy + 30, { size: 20, color: '#C9B8E8', stroke: null });
    }
    // the mirror with the reflection
    const mx = w * 0.72, mw = Math.min(w * 0.22, 230), mh = fl * 0.62, my = fl - mh - 40;
    ctx.fillStyle = '#F4C66A'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, mx - mw / 2 - 12, my - 12, mw + 24, mh + 24, mw / 2); ctx.fill(); ctx.stroke();
    ctx.save(); rr(ctx, mx - mw / 2, my, mw, mh, mw / 2 - 10); ctx.fillStyle = '#CFEFFF'; ctx.fill(); ctx.clip();
    const cur = N.heroOf(this.c, this.look);
    ctx.globalAlpha = 0.65; drawCharacter(ctx, cur.hero, { x: mx, y: my + mh + 10, scale: S * 0.75, t: this.t, facing: -1, cos: cur.cos, shadow: false }); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(mx - mw / 2, my + 40); ctx.lineTo(mx - mw / 2 + 50, my); ctx.lineTo(mx - mw / 2 + 80, my); ctx.lineTo(mx - mw / 2, my + 90); ctx.fill();
    ctx.restore();
    // the chair
    ctx.fillStyle = '#B98AF0'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, P.x - 20 * S, fl - 92 * S, 58 * S, 60 * S, 14 * S); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9B6FD8'; rr(ctx, P.x - 26 * S, fl - 36 * S, 70 * S, 12 * S, 6 * S); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9AA4B2'; ctx.fillRect(P.x + 2 * S, fl - 28 * S, 6 * S, 28 * S); ctx.strokeRect(P.x + 2 * S, fl - 28 * S, 6 * S, 28 * S);
    // the client
    const hop = this.react && this.react.t < 1.2 ? Math.abs(Math.sin(this.react.t * 9)) * 16 : 0;
    drawCharacter(ctx, cur.hero, { x: P.x - this.walkIn * w * 0.4, y: P.y - hop, scale: S, t: this.t, facing: 1, cos: cur.cos, anim: this.walkIn > 0 ? 'walk' : 'idle' });
    const H = this.head;
    if (this.stage === 'wash' || this.stage === 'rinse') {
      const n = Math.floor((this.stage === 'wash' ? this.prog : 1 - this.prog) * 14);
      for (let i = 0; i < n; i++) { ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = 'rgba(140,180,230,.9)'; ctx.lineWidth = 2; ell(ctx, H.x + Math.cos(i * 1.9) * H.r * 0.9, H.y - H.r * 0.4 + Math.sin(i * 2.7) * H.r * 0.5, 7 + (i % 3) * 3, 7 + (i % 3) * 3); ctx.fill(); ctx.stroke(); }
      ctx.globalAlpha = 0.4 + Math.sin(this.t * 5) * 0.25; ctx.setLineDash([8, 6]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ell(ctx, H.x, H.y, H.r * 1.3, H.r * 1.1); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(H.x + H.r * 2.2, H.y, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#7CE8A3'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(H.x + H.r * 2.2, H.y, 16, -Math.PI / 2, -Math.PI / 2 + this.prog * Math.PI * 2); ctx.stroke();
      if (this.last && this.dragging) text(ctx, this.stage === 'wash' ? '🧴' : '🚿', this.last.x + 16, this.last.y - 16, { size: 36, stroke: null });
    }
    if (this.react && !this.react.free && this.react.r.stars === 3) for (let i = 0; i < 3; i++) { const k = (this.t * 0.8 + i / 3) % 1; ctx.globalAlpha = 1 - k; heart(ctx, H.x + 30 + i * 14, H.y - H.r * 2 - k * 50, 9, '#FF6FA8'); ctx.globalAlpha = 1; }
    if (!this.free) this.drawWish(ctx, w * 0.14, h * 0.3);
    else text(ctx, '🎨 Free style', w * 0.14, h * 0.3, { size: 22, color: '#7B4FCF', stroke: '#fff' });
    text(ctx, `${TITLE[this.stage]}  ·  ${this.i + 1}/${this.steps.length}`, w * 0.14, h * 0.3 + 74, { size: 15, color: '#5A4A7A', stroke: null });
    for (const f of this.fx) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.5));
      if (f.kind === 'txt') text(ctx, f.txt, f.x, f.y, { size: 26, color: f.color });
      else if (f.kind === 'bubble') { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.strokeStyle = 'rgba(140,180,230,.9)'; ctx.lineWidth = 1.5; ell(ctx, f.x, f.y, 6, 6); ctx.fill(); ctx.stroke(); }
      else if (f.kind === 'drop') { ctx.fillStyle = '#7FC8FF'; ell(ctx, f.x, f.y, 3, 5); ctx.fill(); }
      else if (f.kind === 'snip') { ctx.strokeStyle = colOf(N.HAIR, this.look.hair); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + 6, f.y + 4); ctx.stroke(); }
      else star(ctx, f.x, f.y, 6, '#FFF6A6', null, 4, 0.4);
      ctx.globalAlpha = 1;
    }
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.8})`; ctx.fillRect(0, 0, w, h); }
  }
  drawWish(ctx, x, y) {
    const c = this.c, wsh = c.wish;
    const items = c.hijab ? [['🧕', colOf(N.TOPS, wsh.scarf)], ['👕', colOf(N.TOPS, wsh.top)], [N.EXTRAS.find(e => e.id === wsh.extra).icon]]
      : [[N.STYLES.find(s => s.id === wsh.style).icon], ['', colOf(N.HAIR, wsh.hair)], ['👕', colOf(N.TOPS, wsh.top)], [N.EXTRAS.find(e => e.id === wsh.extra).icon]];
    const wd = 30 + items.length * 46;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, x - wd / 2, y - 32, wd, 64, 16); ctx.fill(); ctx.stroke();
    items.forEach(([ic, col], i) => {
      const ix = x - wd / 2 + 38 + i * 46;
      if (col) { ctx.fillStyle = col; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ell(ctx, ix, y, 17, 17); ctx.fill(); ctx.stroke(); }
      if (ic) text(ctx, ic, ix, y + 1, { size: col ? 18 : 28, stroke: null });
    });
    text(ctx, `${c.name}'s wish`, x, y - 44, { size: 16, color: '#5A3B8A', stroke: '#fff' });
    // a tick for each matching item
    const keys = c.hijab ? ['scarf', 'top', 'extra'] : ['style', 'hair', 'top', 'extra'];
    keys.forEach((k, i) => { if (this.look[k] === wsh[k]) text(ctx, '✅', x - wd / 2 + 52 + i * 46, y + 22, { size: 13, stroke: null }); });
  }
}
