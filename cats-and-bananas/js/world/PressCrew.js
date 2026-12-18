// 📸 Banana News on the street: Penny Peel (microphone) and Cam the camera operator.
// They come out for the Mayor's big moments: a mission step marked press, meeting a politician,
// or now and then in posh Jasmine Hills. They follow the Mayor calling out questions.
// If the Mayor's guards are walking with them, the guards step in between and politely ease the
// crew back ("Please give the Mayor some space!"); nobody is ever hurt, the crew just stumbles back
// a few steps. Without guards they catch the Mayor for a quick interview. Tap Penny to answer.
import { Audio } from '../core/Audio.js';
import { OUTLINE as OUT, ell, rr } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { isMayor, walking, worldBubble } from './Guards.js';
import { careerNow, paparazzi } from './CareerUI.js';

const P = (skin, top, hair, trousers, extra = {}) => ({ type: 'person', colors: { main: top, second: hair, third: trousers }, look: { skin, hair: 'short', headwear: 'none', glasses: false, size: 'grown', outfit: 'kameez', ...extra } });
export const PENNY = P('#F1C27D', '#FFD84D', '#E8B04A', '#2E2A33', { hair: 'long', glasses: true });
export const CAM = P('#8D5524', '#2E2A33', '#2E2A33', '#5B6B7A', { headwear: 'cap', hijabColor: '#FFD84D' });
const POLITICIANS = ['mango', 'rubina', 'qadir', 'jamal'];
const SHOUTS = ['Mayor! One question!', 'Mayor! Over here! 📸', 'Is it true about the budget?', 'Mayor! A smile for Banana News!', 'What did the Minister say?', 'Just ONE question, Mayor!', 'Live on Banana News! 🍌'];
const SAY_GUARD = ['Please give the Mayor some space!', 'Not now, thank you! The Mayor is busy.', 'A few steps back, please. Thank you!', 'Questions at the press conference, please!'];
const SAY_BACK = ['Oof! Okay, okay!', 'We’ll catch you later, Mayor!', 'Keep rolling, Cam!', 'Just one quick… no? Fine!'];

export class PressCrew {
  constructor(scene) { this.s = scene; this.state = 'off'; this.cool = 20; this.t = 0; this.say = null; this.reason = null; }
  get me() { return this.s.me; }
  inEnclave() { const E = this.s.M?.enclave, m = this.me; return E && m.x > E.x && m.x < E.x + E.w && m.y > E.y && m.y < E.y + E.h; }
  // why Banana News would come out right now (or null)
  wanted() {
    if (!isMayor() || this.me.ride || this.s.blocked) return null;
    if (careerNow()?.step?.press) return 'mission';
    const m = this.me;
    for (const n of this.s.world?.npcs || []) if (!n.inside && POLITICIANS.includes(n.id) && Math.hypot(n.x - m.x, n.y - m.y) < 260) return 'politician';
    return null;
  }
  spawn(reason) {
    const m = this.me, side = Math.random() < 0.5 ? -1 : 1, w = this.s.game.view.w;
    this.reason = reason; this.state = 'chase'; this.t = 0; this.caught = false; this.pushes = 0;
    this.x = m.x + side * (w / 2 + 80); this.y = m.y + 40 * (Math.random() - 0.5); this.vx = 0; this.vy = 0;
    this.cx = this.x + side * 40; this.cy = this.y + 18; this.f = -side; this.flash = 0; this.shoutT = 1;
    this.say = { who: 'penny', text: reason === 'mission' ? 'Banana News! Mayor, what’s happening?' : reason === 'politician' ? 'A secret meeting?! Roll the camera, Cam!' : 'It’s the Mayor! Quick, Cam!', t: 3 };
    Audio.sfx('click');
  }
  // the Mayor steps out of a door or the car: sometimes the crew is waiting
  stepOut() { if (this.state === 'off' && isMayor() && Math.random() < 0.35) { this.spawn('out'); this.reason = 'posh'; } return Promise.resolve(false); }
  leave() { if (this.state === 'off' || this.state === 'leave') return; this.state = 'leave'; this.t = 0; this.cool = 50 + Math.random() * 40; }
  // the point guards should stand between (or null)
  blockAt() { return this.state === 'chase' ? { x: this.x, y: this.y } : null; }
  update(dt) {
    this.flash = Math.max(0, (this.flash || 0) - dt);
    if (this.say && (this.say.t -= dt) <= 0) this.say = null;
    if (this.state === 'off') {
      this.cool -= dt; if (this.cool > 0) return;
      const why = this.wanted() || (isMayor() && this.inEnclave() && Math.random() < 0.002 ? 'posh' : null);
      if (why) this.spawn(why); return;
    }
    const m = this.me; this.t += dt;
    if (this.state === 'leave') {
      const dir = this.x >= m.x ? 1 : -1; this.x += dir * 220 * dt; this.f = dir; this.cx += dir * 220 * dt; this.cy += (this.y + 18 - this.cy) * 0.1;
      if (this.t > 4 || Math.abs(this.x - m.x) > this.s.game.view.w) this.state = 'off';
      return;
    }
    // chasing: give up after a while, or when the big moment is over
    if (this.t > 45 || (this.reason !== 'posh' && !this.wanted() && this.t > 12) || m.ride || !isMayor()) { this.say = { who: 'penny', text: 'That’s all for now. Back to the studio!', t: 2.5 }; this.leave(); return; }
    const dx = m.x - this.x, dy = m.y - this.y, d = Math.hypot(dx, dy) || 1;
    const guards = this.s.guardPos ? Object.entries(this.s.guardPos).filter(([id]) => id !== 'saima') : [];
    // knocked back by a guard: slide back a little, then walk on
    if (this.vx || this.vy) { this.x += this.vx * dt; this.y += this.vy * dt; this.vx *= 0.88; this.vy *= 0.88; if (Math.hypot(this.vx, this.vy) < 8) this.vx = this.vy = 0; }
    else if (d > 95) { const sp = (d > 500 ? 300 : 165) * dt; this.x += dx / d * sp; this.y += dy / d * sp; }
    this.f = dx >= 0 ? 1 : -1; this.moving = d > 95 && !this.vx;
    // the camera operator walks a step behind Penny, filming
    const tx = this.x - this.f * 46, ty = this.y + 14; this.cx += (tx - this.cx) * Math.min(1, dt * 4); this.cy += (ty - this.cy) * Math.min(1, dt * 4);
    if (Math.random() < dt * 0.7 && !document.body.classList.contains('reduce-motion')) this.flash = 0.18;
    if ((this.shoutT -= dt) <= 0) { this.shoutT = 3.5 + Math.random() * 2; if (!this.say) this.say = { who: 'penny', text: SHOUTS[Math.floor(Math.random() * SHOUTS.length)], t: 2.4 }; }
    // a guard close to the crew steps in and eases them back
    if (guards.length && d < 190) {
      let best = null, bd = 1e9; for (const [id, g] of guards) { const gd = Math.hypot(g.x - this.x, g.y - this.y); if (gd < bd) { bd = gd; best = [id, g]; } }
      if (best && bd < 70) {
        const ax = this.x - m.x, ay = this.y - m.y, al = Math.hypot(ax, ay) || 1;
        this.vx = ax / al * 420; this.vy = ay / al * 420; this.pushes++;
        this.s.guardSay = { id: best[0], text: SAY_GUARD[this.pushes % SAY_GUARD.length], t: 2.6 };
        this.say = { who: 'penny', text: SAY_BACK[this.pushes % SAY_BACK.length], t: 2.2 }; Audio.sfx('boop');
        if (this.pushes >= 4) this.leave();
      }
    }
    // no guards walking: Penny catches the Mayor for a quick interview
    if (!guards.length && d < 110 && !this.caught) { this.caught = true; this.interview(); }
  }
  interview() { paparazzi(true).then(() => this.leave()); }
  // tapped somewhere in the world (world coords): was it the crew?
  tap(x, y) {
    if (this.state !== 'chase') return false;
    if (Math.hypot(this.x - x, this.y - 34 - y) < 40 || Math.hypot(this.cx - x, this.cy - 34 - y) < 40) { Audio.sfx('pop'); this.caught = true; this.interview(); return true; }
    return false;
  }
  draw(ctx, list, t, inView) {
    if (this.state === 'off' || !inView(this.x, this.y, 200)) return;
    const f = this.f, mv = this.state === 'leave' || this.moving || !!this.vx;
    list.push([this.cy, () => {
      drawCharacter(ctx, CAM, { x: this.cx, y: this.cy, scale: 0.7, t: t + 1.3, anim: mv ? 'walk' : 'idle', facing: f });
      // a big shoulder camera with a red REC light
      ctx.save(); ctx.translate(this.cx + 8 * f, this.cy - 58); ctx.scale(f, 1); ctx.strokeStyle = OUT; ctx.lineWidth = 2;
      ctx.fillStyle = '#3A3F4A'; rr(ctx, -16, -10, 34, 20, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#20242C'; rr(ctx, 18, -7, 10, 14, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7FC8FF'; ell(ctx, 28, 0, 3, 5); ctx.fill();
      ctx.fillStyle = '#FFD84D'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🍌', -4, 3);
      ctx.fillStyle = Math.sin(t * 6) > 0 ? '#FF3B3B' : '#7A2020'; ell(ctx, -12, -6, 2.5, 2.5); ctx.fill();
      ctx.restore();
      if (this.flash > 0) { ctx.save(); ctx.globalAlpha = this.flash * 4; ctx.fillStyle = '#FFFBEA'; ctx.beginPath(); ctx.arc(this.cx + 38 * f, this.cy - 58, 26, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    }]);
    list.push([this.y, () => {
      drawCharacter(ctx, PENNY, { x: this.x, y: this.y, scale: 0.72, t, anim: mv ? 'walk' : 'idle', facing: f });
      // the microphone held out towards the Mayor
      ctx.save(); ctx.translate(this.x + 22 * f, this.y - 46); ctx.rotate(-0.5 * f); ctx.strokeStyle = OUT; ctx.lineWidth = 2;
      ctx.fillStyle = '#2E2A33'; rr(ctx, -3, -2, 6, 22, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9AA3AE'; ell(ctx, 0, -6, 7, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD84D'; rr(ctx, -6, 4, 12, 7, 2); ctx.fill(); ctx.restore();
      ctx.font = 'bold 11px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#FFE06B'; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 3;
      ctx.strokeText('🍌 BANANA NEWS', this.x, this.y + 16); ctx.fillText('🍌 BANANA NEWS', this.x, this.y + 16);
      if (this.say) worldBubble(ctx, this.x, this.y - 70, this.say.text);
    }]);
  }
}
