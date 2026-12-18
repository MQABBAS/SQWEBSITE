// 🇵🇰 Shared bits for Lahore's little games (chai, jalebi, kites, truck art, cricket): a small top
// bar, press-and-hold input, a friendly result panel with stars and coins, and the trip back to
// where you came from (a room or the street), which main.js handles through Nav.
import { Scene } from '../../core/Scene.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { Input } from '../../core/Input.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { Nav, backLabel } from '../../hub/nav.js';
import { Quests } from '../../world/QuestLayer.js';
import { lahoreSave } from '../../world/FoodUI.js';
import { careerEvent } from '../../world/CareerUI.js';
import { OUTLINE as OUT, rr } from '../../core/Renderer.js';
import { resultsOffers } from '../../ui/AdOffers.js';

export class MiniScene extends Scene {
  // override: title, icon, song, hint
  async enter() {
    UI.hud(false);
    Audio.music(this.song || 'lahoreIn');
    this.little = AgeMode.id === 'little'; this.pro = AgeMode.id === 'pro';
    this.down = false; this.ptr = { x: 0, y: 0 }; this.path = [];
    const c = this.game.canvas;
    this.btns = [];
    this._pd = e => { const p = this.game.toVirtual(e.clientX, e.clientY); if (this.hitBtn(p)) return; this.down = true; this.ptr = p; this.path = [this.ptr]; this.onDown?.(this.ptr); };
    this._pm = e => { const p = this.game.toVirtual(e.clientX, e.clientY); this.ptr = p; if (this.down) { this.path.push(p); this.onDrag?.(p); } };
    this._pu = () => { if (!this.down) return; this.down = false; this.onUp?.(this.ptr, this.path); };
    this._kd = e => { if (/^[1-9]$/.test(e.key) && this.btns[+e.key - 1] && !this.done) { this.btns[+e.key - 1].fn(); return; } if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !(e.target instanceof HTMLButtonElement)) { this.down = true; this.onDown?.(null); } };
    this._ku = e => { if (e.key === ' ' || e.key === 'Enter') { this.down = false; this.onUp?.(null, []); } };
    c.addEventListener('pointerdown', this._pd); addEventListener('pointermove', this._pm); addEventListener('pointerup', this._pu);
    addEventListener('keydown', this._kd); addEventListener('keyup', this._ku);
    this.bar();
    await this.start?.();
  }
  exit() {
    const c = this.game.canvas;
    c.removeEventListener('pointerdown', this._pd); removeEventListener('pointermove', this._pm); removeEventListener('pointerup', this._pu);
    removeEventListener('keydown', this._kd); removeEventListener('keyup', this._ku);
    super.exit();
  }
  update(dt) {
    super.update(dt); Input.taps.length = 0; Input.swipes.length = 0;
    // the hint steps aside while big buttons are showing (they share the bottom of the screen)
    const hb = this.hud?.querySelector('.lh-hint'), btns = this.btns?.length > 0;
    if (hb && hb.classList.contains('under-btns') !== btns) { hb.classList.toggle('under-btns', btns); }
  }

  bar(extra = '') {
    const node = el(`<div class="screen lh-hud" style="padding:0"><div class="map-top">
      <button class="btn small" data-a="back" aria-label="${esc(backLabel('hub', 'Back to the '))}">⬅ ${Nav.origin === 'town' ? 'Back' : 'Island'}</button>
      <span class="pill">${this.icon} ${esc(this.title)}</span><span class="pill lh-say"></span><span class="grow"></span>${extra}
      <span class="pill">🪙 <b class="lh-coins">${Save.data.coins}</b></span></div><div class="lh-hint">${esc(this.hint || '')}</div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'back') { Audio.sfx('boop'); this.back(); }
      else this.onButton?.(a, e.target.closest('[data-a]'));
    });
    this.hud = node; UI.show(node);
  }
  // big canvas buttons: set this.btns = [{ x, y, w, h, label, fn, col }]; keys 1–9 press them too
  hitBtn(p) {
    if (this.done) return false;
    const b = this.btns.find(b => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h);
    if (!b) return false; Audio.sfx('boop'); b.fn(); return true;
  }
  drawBtns(ctx, textFn) {
    for (const b of this.btns) {
      ctx.fillStyle = 'rgba(40,20,0,.2)'; rr(ctx, b.x + 3, b.y + 5, b.w, b.h, 16); ctx.fill();
      ctx.fillStyle = b.col || '#FFF8EA'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.fill(); ctx.stroke();
      textFn(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, { size: b.size || 20, color: '#3A2A1A', stroke: null });
    }
  }
  say(txt) { const s = this.hud?.querySelector('.lh-say'); if (s) s.textContent = txt; }
  tip(txt) { const s = this.hud?.querySelector('.lh-hint'); if (s) { s.textContent = txt; s.classList.toggle('hidden', !txt); } }
  back() { this.game.go('hub'); }

  // the end: stars (1–3), coins, a quest event, and Again / Back
  finish({ stars, title, lines = [], coins = 10 + stars * 5, quest = null, again = true, extra = '' }) {
    if (this.done) return; this.done = true;
    stars = Math.max(0, Math.min(3, stars));
    if (coins > 0) Economy.add(coins);
    const st = lahoreSave(); (st.best ||= {})[this.gameId] = Math.max(st.best[this.gameId] || 0, stars); Save.write();
    if (quest) Quests.event({ type: 'game', id: quest });
    if (this.data?.mission && stars > 0) careerEvent({ type: 'mission', ...this.data.mission });   // 💼 a career mission step
    Audio.sfx(stars >= 2 ? 'fanfare' : 'chime'); Platform.haptic('success');
    const node = el(`<div class="screen overlay"><div class="panel center lh-done">
      <h2>${esc(title)}</h2><div class="fl-stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}">⭐</span>`).join('')}</div>
      ${lines.map(l => `<p>${esc(l)}</p>`).join('')}<p><b>+🪙 ${coins}</b></p>${extra}
      <div class="row">${again ? '<button class="btn ghost" data-r="again">🔄 Again</button>' : ''}<button class="btn green" data-r="back">${Nav.origin === 'town' ? '👍 Done' : '🏝️ Island'}</button></div></div></div>`);
    node.addEventListener('click', e => {
      const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return;
      UI.close(node);
      if (r === 'again') this.game.go(this.sceneName, { ...this.data });
      else this.back();
    });
    resultsOffers(node, { coins, sel: '[data-r]', breakAd: !this.data?.mission });   // no full-screen ad in the middle of a career mission
    UI.overlay(node);
  }
}

// a little pop-up word that floats and fades ("Shabash!", "+1")
export class Pops {
  constructor() { this.list = []; }
  add(text, x, y, color = '#fff', size = 30) { this.list.push({ text, x, y, color, size, t: 0 }); }
  draw(ctx, dt, textFn) {
    this.list = this.list.filter(p => (p.t += dt) < 1.2);
    for (const p of this.list) { ctx.globalAlpha = Math.min(1, 2.4 - p.t * 2); textFn(ctx, p.text, p.x, p.y - p.t * 40, { size: p.size, color: p.color }); ctx.globalAlpha = 1; }
  }
}
